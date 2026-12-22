// Migration Amendment (Points Test Reform) Regulations 2026 (F2026L01742,
// SRC-680): reg 2.31, skills assessment validity and the partner discretion,
// in force from 16 December 2026.
import { expect, test } from 'vitest';
import type { AuFullRequest } from '../src/australia-full';
import { skilledChecks } from '../src/australia-skilled';

type PathId = 'AU-189-PT' | 'AU-190';
type Skills = NonNullable<AuFullRequest['skills']>;
const paths = ['AU-189-PT', 'AU-190'] as const;

const get = (id: PathId, suffix: string, r: AuFullRequest) =>
  skilledChecks(id, r).find((check) => check.id === `${id}-${suffix}`)!;

// 32 at invitation (30), proficient (10) and a bachelor degree (15): 55
// points before any for a partner.
const base: AuFullRequest = {
  simulationDate: '2026-11-23',
  dateOfBirth: '1994-11-20',
  locale: 'en',
  english: {
    passport: 'other',
    test: {
      name: 'ielts',
      date: '2026-09-01',
      format: 'approved',
      components: [7, 7, 7, 7],
    },
  },
  skills: {
    nomination: 'withdrawn',
    points: {
      overseasMonths: 0,
      australianMonths: 0,
      professionalMonths: 0,
      education: 'bachelor',
      specialistStudyYears: 0,
      australianStudy: { qualifying: false },
      communityLanguageCredential: false,
      partner: 'none',
    },
  },
};

test('a shortfall from a change of relationship leaves the invited score to the Minister', () => {
  const r = (
    id: PathId,
    required: number,
    partnerPointsLost: boolean | undefined,
    partner: NonNullable<Skills['points']>['partner'] = 'none',
  ): AuFullRequest => ({
    ...base,
    skills: {
      ...base.skills,
      invitations: {
        [id]: {
          issued: '2026-11-20',
          deadline: '2027-01-19',
          score: required,
          partnerPointsLost,
        },
      },
      points: { ...base.skills?.points, partner },
    },
  });
  for (const id of paths) {
    const check = (...answers: [number, boolean?]) =>
      get(id, 'invited-score', r(id, answers[0], answers[1]));
    // Unanswered or no: as before.
    for (const lost of [undefined, false]) {
      const unchanged = check(56, lost);
      expect(unchanged.status).toBe('NOT_MET');
      expect(unchanged.explanation).not.toContain('Minister');
    }
    // Yes: open up to the 10 points a partner can give, not beyond.
    for (const required of [56, 65]) {
      const excusable = check(required, true);
      expect([excusable.status, excusable.pendingDetails]).toEqual([
        'UNKNOWN',
        ['PD-669'],
      ]);
      expect(excusable.explanation).toContain(
        '(up to 10), so the Minister may waive the invited score but does not have to consider it',
      );
      expect(excusable.sources.at(-1)?.srcId).toBe('SRC-680');
    }
    const beyond = check(66, true);
    expect(beyond.status).toBe('NOT_MET');
    expect(beyond.explanation).toContain('so the invited score must still');
    // 5 points still count for a partner with competent English: 5 are lost.
    const competent = (required: number) =>
      get(id, 'invited-score', r(id, required, true, 'competent')).status;
    expect([competent(65), competent(66)]).toEqual(['UNKNOWN', 'NOT_MET']);
    // Nothing to excuse when the score is reached, or for the pass mark.
    expect(check(55, true).status).toBe('MET');
    expect(get(id, 'points', r(id, 56, true)).status).toBe('NOT_MET');
    const zh = get(id, 'invited-score', {
      ...r(id, 65, true),
      locale: 'zh-CN',
    });
    expect(zh.explanation).toContain(
      '伴侣加分（最多 10 分），部长可以不要求达到邀请分数，但没有义务考虑',
    );
  }
});

test.each(paths)(
  '%s: from 16 December 2026 the skills assessment must exist on the invitation day',
  (id) => {
    const assessed = (
      simulationDate: string,
      assessment: Skills['assessment'],
      issued: string | 'awaiting' = '2026-12-10',
      locale: 'en' | 'zh-CN' = 'en',
    ) =>
      get(id, 'assessment', {
        ...base,
        locale,
        simulationDate,
        skills: {
          ...base.skills,
          invitations: {
            [id]:
              issued === 'awaiting'
                ? issued
                : { issued, deadline: '2027-02-08', score: 65 },
          },
          assessment,
        },
      });
    // Obtained the day after the invitation: accepted before the change only.
    const after = { kind: 'positive', issued: '2026-12-11' } as const;
    expect(assessed('2026-12-15', after).status).toBe('MET');
    const late = assessed('2026-12-16', after);
    expect(late.status).toBe('NOT_MET');
    expect(late.explanation).toMatch(
      /^The invitation was issued on 2026-12-10, but the skills assessment was only obtained on 2026-12-11,/,
    );
    expect(late.explanation).toContain('from 2026-12-16');
    expect(late.sources.map(({ locator }) => locator)).toContain(
      'F2026L01742 Sch 1 items 6, 31 (reg 2.31; Sch 13 cl 17401(1))',
    );
    expect(
      assessed('2026-12-16', after, undefined, 'zh-CN').explanation,
    ).toMatch(/^获邀日是 2026-12-10，职评到 2026-12-11 才取得，/);
    // Obtained on the invitation day itself, or before it.
    for (const issued of ['2026-12-10', '2026-01-01'])
      expect(assessed('2026-12-16', { kind: 'positive', issued }).status).toBe(
        'MET',
      );
    // Still outstanding: open before the change (Thapa), too late after it.
    const awaiting = { kind: 'awaiting' } as const;
    expect(assessed('2026-12-15', awaiting)).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-210'],
    });
    const outstanding = assessed('2026-12-16', awaiting);
    expect(outstanding.status).toBe('NOT_MET');
    expect(outstanding.explanation).toContain(
      'still outstanding on 2026-12-16',
    );
    // The invitation day has not ended, or there is no invitation yet.
    for (const issued of ['2026-12-16', 'awaiting']) {
      const open = assessed('2026-12-16', awaiting, issued);
      expect(open.status).toBe('UNKNOWN');
      expect(open).not.toHaveProperty('pendingDetails');
    }
    // Validity is read on the invitation day too.
    const expired = {
      kind: 'positive',
      issued: '2025-01-01',
      expires: '2026-12-12',
    } as const;
    expect(assessed('2026-12-16', expired).status).toBe('MET');
    expect(
      assessed('2026-12-16', { ...expired, expires: '2026-12-09' }).status,
    ).toBe('NOT_MET');
    // Without an instrument the 3 years stand, and the explanation says one
    // may change them, before and after the change.
    for (const date of ['2026-11-23', '2026-12-16']) {
      const old = (locale?: 'zh-CN') =>
        assessed(
          date,
          { kind: 'positive', issued: '2023-12-09' },
          undefined,
          locale,
        );
      expect(old().status).toBe('NOT_MET');
      expect(old().explanation).toContain(
        'The Minister may set another validity period for specified occupations by instrument; none has been made yet (PD-668).',
      );
      expect(old('zh-CN').explanation).toContain(
        '部长可以用文书为个别职业另定职评有效期，目前还没有这样的文书（PD-668）。',
      );
    }
  },
);
