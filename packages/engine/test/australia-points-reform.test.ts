// Migration Amendment (Points Test Reform) Regulations 2026 (F2026L01742,
// SRC-680): reg 2.31 and the partner discretion from 16 December 2026, and
// the new Schedule 6D for applications lodged from 1 July 2027.
import { expect, test } from 'vitest';
import {
  evaluateAustraliaFull,
  type AuFullRequest,
} from '../src/australia-full';
import { skilledChecks } from '../src/australia-skilled';

type PathId = 'AU-189-PT' | 'AU-190';
type Skills = NonNullable<AuFullRequest['skills']>;
type Points = NonNullable<Skills['points']>;
const paths = ['AU-189-PT', 'AU-190'] as const;

const get = (id: PathId, suffix: string, r: AuFullRequest) =>
  skilledChecks(id, r).find((check) => check.id === `${id}-${suffix}`)!;
const score = (id: PathId, r: AuFullRequest) =>
  Number(/confirms (\d+) points/.exec(get(id, 'points', r).explanation)?.[1]);

const ielts = (band: number): AuFullRequest['english'] => ({
  passport: 'other',
  test: {
    name: 'ielts',
    date: '2026-09-01',
    format: 'approved',
    components: [band, band, band, band],
  },
});

// Invited on the first day of the new test: 30 years old (32), Competent
// English (0), no employment (0), a diploma (10) and a partner who does not
// apply (0), so 42 points.
const invited = '2027-07-01';
const newPoints: Points = {
  skillLevel1Months: 0,
  skillLevel2Months: 0,
  priorityOccupation: false,
  education: 'diplomaTradeOrAssessed',
  australianStudy: { qualifying: false },
  communityLanguageCredential: false,
  partnerAtInvitation: 'notIncluded',
};
const skills: Skills = {
  invitations: {
    'AU-189-PT': { issued: invited, deadline: '2027-08-30', score: 65 },
    'AU-190': { issued: invited, deadline: '2027-08-30', score: 65 },
  },
  occupationList: 'MLTSSL',
  occupationInInvitation: { 'AU-189-PT': true, 'AU-190': true },
  assessment: { kind: 'positive', issued: '2026-10-01' },
  nomination: 'withdrawn',
  points: newPoints,
};
const base: AuFullRequest = {
  simulationDate: '2027-07-02',
  dateOfBirth: '1997-07-01',
  locale: 'en',
  english: ielts(6),
  skills,
};
const withPoints = (points: Points, r = base): AuFullRequest => ({
  ...r,
  skills: { ...r.skills, points: { ...r.skills?.points, ...points } },
});
const completedStudy = {
  qualifying: true,
  academicYears: 2,
  calendarMonths: 16,
};

test('the lodgement day decides which Schedule 6D applies to the same person', () => {
  // Current test: 30–32 (30), bachelor (15), proficient (10), single (10).
  // New test: 32 + 20 + 20 + 20.
  const lodged = (simulationDate: string): AuFullRequest => ({
    ...base,
    simulationDate,
    dateOfBirth: '1997-06-01',
    english: ielts(7),
    skills: {
      ...skills,
      invitations: {
        'AU-189-PT': {
          issued: '2027-06-01',
          deadline: '2027-07-31',
          score: 65,
        },
        'AU-190': { issued: '2027-06-01', deadline: '2027-07-31', score: 65 },
      },
      nomination: 'active',
      points: {
        ...newPoints,
        overseasMonths: 0,
        australianMonths: 0,
        professionalMonths: 0,
        specialistStudyYears: 0,
        partner: 'singleOrAustralian',
        education: 'bachelor',
        partnerAtInvitation: 'singleOrAustralian',
      },
    },
  });
  for (const [id, current] of [
    ['AU-189-PT', 65],
    ['AU-190', 70],
  ] as const) {
    const last = get(id, 'points', lodged('2027-06-30'));
    expect(last.status).toBe('MET');
    expect(last.explanation).toContain(`awards ${current} points`);
    const first = get(id, 'points', lodged('2027-07-01'));
    expect(first.status).toBe('UNKNOWN');
    expect(first.explanation).toContain('confirms 92 points');
    // The invitation came before the change: both limits are given.
    expect(first.explanation).toContain(
      'within 60 days of the invitation and by 2027-06-30',
    );
    const zh = get(id, 'points', { ...lodged('2027-07-01'), locale: 'zh-CN' });
    expect(zh.status).toBe('UNKNOWN');
    expect(zh.explanation).toContain('按新打分表已确认 92 分');
    expect(zh.explanation).toContain('获邀后 60 天内且不晚于 2027-06-30 递交');
    // An invitation under the new test needs no such note.
    expect(get(id, 'points', base).explanation).not.toContain('2027-06-30');
  }
});

test.each([
  // Items 6D11–6D17, on the last and first day of each band. No item covers
  // 17 or 44.
  [17, 0],
  [18, 35],
  [20, 35],
  [21, 40],
  [29, 40],
  [30, 32],
  [33, 32],
  [34, 24],
  [36, 24],
  [37, 16],
  [39, 16],
  [40, 8],
  [41, 8],
  [42, 4],
  [43, 4],
  [44, 0],
])('new test: age %i at invitation gives %i points', (age, points) => {
  const year = Number(invited.slice(0, 4)) - age;
  for (const id of paths) {
    // Turning this age on the invitation day, and turning a year older the
    // day after it.
    expect(score(id, { ...base, dateOfBirth: `${year}-07-01` })).toBe(
      points + 10,
    );
    expect(score(id, { ...base, dateOfBirth: `${year - 1}-07-02` })).toBe(
      points + 10,
    );
  }
});

test.each<[string, Points, number]>([
  // 6D31 and 6D32: 24 months at one skill level; one Part, so the higher only.
  ['23 months at Skill Level 1', { skillLevel1Months: 23 }, 0],
  ['24 months at Skill Level 1', { skillLevel1Months: 24 }, 20],
  ['23 months at Skill Level 2', { skillLevel2Months: 23 }, 0],
  ['24 months at Skill Level 2', { skillLevel2Months: 24 }, 10],
  ['both skill levels', { skillLevel1Months: 60, skillLevel2Months: 60 }, 20],
  [
    'months split between the skill levels',
    { skillLevel1Months: 12, skillLevel2Months: 12 },
    0,
  ],
  [
    'Skill Level 2 beside a shorter Skill Level 1',
    { skillLevel1Months: 23, skillLevel2Months: 24 },
    10,
  ],
  // The current test’s employment, professional year and specialist answers.
  [
    'answers only the current test reads',
    {
      overseasMonths: 96,
      australianMonths: 96,
      professionalMonths: 12,
      specialistStudyYears: 2,
      partner: 'singleOrAustralian',
      regionalCampusAndResidenceNoDistanceStudy: true,
    },
    0,
  ],
  // 6D42 to 6D46, from the 10 points already counted.
  ['no qualification', { education: 'none' }, -10],
  ['a bachelor degree', { education: 'bachelor' }, 10],
  ['a doctorate', { education: 'doctorate' }, 40],
  // 6D51 and 6D61.
  ['Australian study', { australianStudy: completedStudy }, 5],
  [
    'Australian study short of 16 months',
    { australianStudy: { ...completedStudy, calendarMonths: 15 } },
    0,
  ],
  ['a community language', { communityLanguageCredential: true }, 5],
  // 6D81 to 6D89.
  ['no partner', { partnerAtInvitation: 'singleOrAustralian' }, 20],
  ...(
    [
      ['doctorate', 'superior', 20],
      ['doctorate', 'proficient', 15],
      ['doctorate', 'other', 10],
      ['bachelor', 'superior', 15],
      ['bachelor', 'proficient', 10],
      ['bachelor', 'other', 5],
      ['other', 'superior', 10],
      ['other', 'proficient', 5],
      ['other', 'other', 0],
    ] as const
  ).flatMap(([education, english, points]): [string, Points, number][] => [
    [
      `a partner under 45 with ${education} education and ${english} English`,
      { partnerAtInvitation: { under45: true, education, english } },
      points,
    ],
    [
      `a partner of 45 with ${education} education and ${english} English`,
      { partnerAtInvitation: { under45: false, education, english } },
      0,
    ],
  ]),
])('new test: %s', (_, points, extra) => {
  // The regional answer completes the 190 score; without it, nothing changes.
  const r = withPoints({ ...points, regionalCampusAndResidence: false });
  for (const id of paths) expect(score(id, r)).toBe(42 + extra);
});

test('new test: English levels, and regional study for subclass 190 only', () => {
  for (const id of paths) {
    expect(score(id, { ...base, english: ielts(7) })).toBe(42 + 20);
    expect(score(id, { ...base, english: ielts(8) })).toBe(42 + 40);
  }
  const regional = withPoints({
    australianStudy: completedStudy,
    regionalCampusAndResidence: true,
  });
  expect(score('AU-189-PT', regional)).toBe(42 + 5);
  expect(score('AU-190', regional)).toBe(42 + 10);
  // Without the qualifying study, the campus alone gives nothing.
  expect(
    score('AU-190', withPoints({ regionalCampusAndResidence: true })),
  ).toBe(42);
  // 190 waits for the regional answer; 189 does not read it.
  const unanswered = withPoints({ australianStudy: completedStudy });
  expect(score('AU-189-PT', unanswered)).toBe(42 + 5);
  expect(score('AU-190', unanswered)).toBeNaN();
});

test('new test: the outcome stays open unless every possible point falls short of 65', () => {
  const outcome = (id: PathId, r: AuFullRequest) => {
    const { status, pendingDetails } = get(id, 'points', r);
    return [status, pendingDetails];
  };
  // 42 points and nothing to add; 62 and 67 either side of the current mark.
  expect(outcome('AU-189-PT', base)).toEqual(['NOT_MET', undefined]);
  expect(get('AU-189-PT', 'points', base).explanation).toMatch(
    /^The new points test confirms 42 points, below the current pass mark of 65 /,
  );
  const single = withPoints({ partnerAtInvitation: 'singleOrAustralian' });
  expect(outcome('AU-189-PT', single)).toEqual(['NOT_MET', undefined]);
  expect(
    outcome(
      'AU-189-PT',
      withPoints({ communityLanguageCredential: true }, single),
    ),
  ).toEqual(['UNKNOWN', ['PD-665']]);

  // One point either side: 24 + 40, and 35 + 20 + 10.
  expect(
    outcome(
      'AU-189-PT',
      withPoints(
        { education: 'none' },
        { ...base, dateOfBirth: '1993-07-01', english: ielts(8) },
      ),
    ),
  ).toEqual(['NOT_MET', undefined]);
  expect(
    outcome(
      'AU-189-PT',
      withPoints(
        { education: 'bachelor', skillLevel2Months: 24 },
        { ...base, dateOfBirth: '2007-07-01' },
      ),
    ),
  ).toEqual(['UNKNOWN', ['PD-665']]);

  // State nomination: up to 25 more for 190, unless withdrawn.
  const nominated = (nomination: Skills['nomination']): AuFullRequest => ({
    ...base,
    skills: { ...skills, nomination },
  });
  for (const nomination of ['active', 'awaiting', undefined] as const) {
    expect(outcome('AU-190', nominated(nomination))).toEqual([
      'UNKNOWN',
      ['PD-665', 'PD-666'],
    ]);
    expect(outcome('AU-189-PT', nominated(nomination))[0]).toBe('NOT_MET');
  }
  expect(outcome('AU-190', nominated('withdrawn'))[0]).toBe('NOT_MET');
  expect(get('AU-190', 'points', nominated('active')).explanation).toContain(
    '42 points, or up to 67 with possible extra points',
  );
  // 38 + 25 is still short.
  const older = { ...nominated('active'), dateOfBirth: '1987-07-01' };
  expect(outcome('AU-190', older)).toEqual(['NOT_MET', undefined]);

  // Priority skills replace the education points, up to 50.
  for (const possible of [true, undefined])
    expect(
      outcome('AU-189-PT', withPoints({ priorityOccupation: possible })),
    ).toEqual(['UNKNOWN', ['PD-665', 'PD-667']]);
  const top = (education: Points['education']) =>
    get(
      'AU-189-PT',
      'points',
      withPoints({ priorityOccupation: true, education }),
    ).explanation;
  expect(top('none')).toContain('32 points, or up to 82');
  expect(top('diplomaTradeOrAssessed')).toContain('42 points, or up to 82');
  expect(top('bachelor')).toContain('52 points, or up to 82');
  expect(top('doctorate')).toContain('confirms 82 points;');

  // An English test still to be confirmed: up to 40.
  const untested: AuFullRequest = { ...base, english: { passport: 'GB' } };
  expect(outcome('AU-189-PT', untested)).toEqual(['UNKNOWN', ['PD-665']]);
  expect(get('AU-189-PT', 'points', untested).explanation).toContain(
    '42 points, or up to 82',
  );
  expect(
    outcome('AU-189-PT', { ...untested, dateOfBirth: '1984-07-01' })[0],
  ).toBe('NOT_MET');

  // Missing answers leave it open whatever the rest.
  for (const missing of [
    'skillLevel1Months',
    'skillLevel2Months',
    'education',
    'australianStudy',
    'communityLanguageCredential',
    'partnerAtInvitation',
  ] as const) {
    const check = get(
      'AU-189-PT',
      'points',
      withPoints({ [missing]: undefined }),
    );
    expect([check.status, check.pendingDetails], missing).toEqual([
      'UNKNOWN',
      ['PD-665'],
    ]);
    expect(check.explanation).toMatch(
      /^Some answers the new points test needs/,
    );
  }
  expect(
    outcome(
      'AU-189-PT',
      withPoints({ partnerAtInvitation: { under45: true } }),
    ),
  ).toEqual(['UNKNOWN', ['PD-665']]);
});

test('new test: the invited score counts the same possible points', () => {
  const invitedScore = (id: PathId, required: number, r = base) =>
    get(id, 'invited-score', {
      ...r,
      skills: {
        ...r.skills,
        invitations: {
          [id]: { issued: invited, deadline: '2027-08-30', score: required },
        },
      },
    });
  expect(invitedScore('AU-189-PT', 42).status).toBe('MET');
  expect(invitedScore('AU-189-PT', 43).status).toBe('NOT_MET');
  const nominated = { ...base, skills: { ...skills, nomination: 'active' } };
  const open = invitedScore('AU-190', 67, nominated as AuFullRequest);
  expect([open.status, open.pendingDetails]).toEqual(['UNKNOWN', ['PD-666']]);
  expect(open.explanation).toContain('the invitation requires 67');
  expect(invitedScore('AU-190', 68, nominated as AuFullRequest).status).toBe(
    'NOT_MET',
  );
});

// 189.224(1A)–(1B) and 190.214(1A)–(1B) take subclause (1) away as a whole;
// only the Explanatory Statement ties it to the shortfall the change caused.
test.each([
  // Current test: 30 + 10 + 15 without partner points.
  ['2026-11-20', '2026-11-23', 55, 10],
  // New test: 32 + 20 + 10 without partner points.
  [invited, '2027-07-02', 62, 20],
  // Invited under the current test and lodged under the new one: 40 + 20 + 10,
  // while the invited score counted up to 10 partner points. Item 29 and cl
  // 17401(3): (1A)(a) then names Part 6D.8 alone, not the Part 6D.11 used.
  ['2027-06-15', '2027-07-02', 70, 10],
])(
  'a change of relationship leaves the invited score to the Minister, whatever the shortfall (invited %s, lodged %s)',
  (issued, simulationDate, confirmed, most) => {
    const current = simulationDate < '2027-07-01';
    const formerPart = !current && issued < '2027-07-01';
    const r = (
      id: PathId,
      required: number,
      partnerPointsLost: boolean | undefined,
    ): AuFullRequest => ({
      ...base,
      simulationDate,
      dateOfBirth: current ? '1994-11-20' : base.dateOfBirth,
      english: { ...ielts(7) },
      skills: {
        ...skills,
        invitations: {
          [id]: {
            issued,
            deadline: '2027-08-30',
            score: required,
            partnerPointsLost,
          },
        },
        points: {
          ...newPoints,
          overseasMonths: 0,
          australianMonths: 0,
          professionalMonths: 0,
          specialistStudyYears: 0,
          partner: 'none',
          ...(current && { education: 'bachelor' as const }),
        },
      },
    });
    const within = (lost: number) =>
      formerPart
        ? `there is no duty to consider it. The shortfall is within the partner points that no longer apply after the invitation (up to ${lost}).`
        : `(up to ${lost}), so the Minister may waive the invited score but does not have to consider it`;
    const beyond = (lost: number) =>
      `${formerPart ? 'there is no duty to consider it' : 'the regulations set no limit on the shortfall'}. The Explanatory Statement speaks only of a shortfall caused by the change of relationship, and this one exceeds those points (up to ${lost}).`;
    for (const id of paths) {
      const check = (required: number, lost?: boolean) =>
        get(id, 'invited-score', r(id, required, lost));
      // Unanswered or no: the score must be met.
      for (const lost of [undefined, false]) {
        const unchanged = check(confirmed + 1, lost);
        expect(unchanged.status).toBe('NOT_MET');
        expect(unchanged.explanation).not.toContain('Minister');
      }
      // Yes: open, with the text saying on which side of the lost partner
      // points the shortfall is.
      const open = (required: number, points: Points, text: string) => {
        const excusable = get(
          id,
          'invited-score',
          withPoints(points, r(id, required, true)),
        );
        expect([excusable.status, excusable.pendingDetails]).toEqual([
          'UNKNOWN',
          ['PD-669'],
        ]);
        expect(excusable.explanation).toContain(text);
        expect(excusable.explanation).toContain('The pass mark must still');
        // The reason comes first: the gap list shows only that sentence.
        const uncertain = `It is uncertain whether the Minister can waive the invited score: its partner points were given under Part 6D.11 of the previous test, but for applications lodged from 2027-07-01, ${id === 'AU-190' ? '190.214' : '189.224'}(1A)(a) refers only to Part 6D.8 of the new one. `;
        expect(excusable.explanation.startsWith(uncertain)).toBe(formerPart);
      };
      open(confirmed + 1, {}, within(most));
      open(confirmed + most, {}, within(most));
      open(confirmed + most + 1, {}, beyond(most));
      open(confirmed + most + 100, {}, beyond(most));
      // Partner points that still count are not lost: 5 for one with Competent
      // English, or under the new test with a bachelor degree alone.
      const five: Points = {
        partner: 'competent',
        partnerAtInvitation: {
          under45: true,
          education: 'bachelor',
          english: 'other',
        },
      };
      open(confirmed + most, five, within(most - 5));
      open(confirmed + most + 1, five, beyond(most - 5));
      // Separated from a skilled partner and single since: nothing is lost,
      // but the points of the invitation no longer apply all the same.
      const single = {
        partner: 'singleOrAustralian',
        partnerAtInvitation: 'singleOrAustralian',
      } as const;
      open(
        confirmed + 21,
        single,
        'speaks only of a shortfall caused by the change of relationship, but the partner points have not gone down, so this one comes from other items.',
      );
      const nothingLost = get(id, 'invited-score', {
        ...withPoints(single, r(id, confirmed + 21, true)),
        locale: 'zh-CN',
      }).explanation;
      expect(nothingLost).toContain(
        '只说针对关系变化造成的差额，而现在的伴侣加分没有减少，差额来自别的项目。',
      );
      expect(nothingLost).not.toContain('最多 0 分');
      const locators = check(confirmed + 1, true).sources.map(
        ({ locator }) => locator,
      );
      expect(locators).toEqual(
        expect.arrayContaining([
          id === 'AU-190'
            ? 'F2026L01742 Sch 1 item 18 (190.214(1)–(1B))'
            : 'F2026L01742 Sch 1 item 13 (189.224(1)–(1B))',
          'F2026L01742 ES, Background; Items 13, 18',
        ]),
      );
      expect(
        locators.includes(
          'F2026L01742 Sch 1 items 29, 31 (Part 6D.8 in place of Part 6D.11; Sch 13 cl 17401(3))',
        ),
      ).toBe(formerPart);
      // The score reached anyway: nothing to excuse. The pass mark is judged
      // as it is without the change.
      expect(check(confirmed, true).status).toBe('MET');
      expect(get(id, 'points', r(id, confirmed + 1, true))).toEqual(
        get(id, 'points', r(id, confirmed + 1, false)),
      );
      const zh = (required: number) =>
        get(id, 'invited-score', {
          ...r(id, required, true),
          locale: 'zh-CN',
        }).explanation;
      expect(zh(confirmed + most)).toContain(
        formerPart
          ? `部长也没有义务考虑。与邀请分数的差额没有超过获邀后不再适用的伴侣加分（最多 ${most} 分）。`
          : `伴侣加分（最多 ${most} 分），部长可以不要求达到邀请分数，但没有义务考虑`,
      );
      expect(zh(confirmed + most + 1)).toContain(
        `${formerPart ? '部长也没有义务考虑' : '条文没有限定差额'}。Explanatory Statement 只说针对关系变化造成的差额，而这里的差额超过了这些加分（最多 ${most} 分）。`,
      );
      expect(
        zh(confirmed + most).startsWith(
          `部长能不能不要求达到邀请分数还不确定：邀请分数里的伴侣加分按旧表 Part 6D.11 计，而 2027-07-01 起递交的申请，${id === 'AU-190' ? '190.214' : '189.224'}(1A)(a) 只提新表的 Part 6D.8。`,
        ),
      ).toBe(formerPart);
    }
  },
);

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

test('people waiting for an invitation are told to update the EOI, whatever the lodgement date', () => {
  for (const simulationDate of ['2026-11-23', '2027-07-02'])
    for (const id of paths) {
      const invitation = (locale: 'en' | 'zh-CN') =>
        get(id, 'invitation', {
          ...base,
          locale,
          simulationDate,
          skills: { ...skills, invitations: { [id]: 'awaiting' } },
        });
      expect(invitation('en')).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: ['PD-209'],
      });
      expect(invitation('en').explanation).toContain(
        'not been invited by 2027-04-02, update your EOI in SkillSelect',
      );
      expect(invitation('zh-CN').explanation).toContain(
        '到 2027-04-02 仍未获邀的，请在 SkillSelect 按新表更新 EOI',
      );
    }
  // Not once invited, nor for the National Innovation visa, which has no
  // points test.
  expect(get('AU-190', 'invitation', base).explanation).not.toContain('EOI');
  expect(
    skilledChecks('AU-858', {
      ...base,
      innovation: { invitation: 'awaiting' },
    }).find(({ id }) => id === 'AU-858-invitation')?.explanation,
  ).not.toContain('SkillSelect');
});

test('a date projected past the change is assessed under the new test', () => {
  // A 491 lock that ends on 2027-06-30 or a day later. Everything else is met.
  const locked = (from: string): AuFullRequest => ({
    ...base,
    simulationDate: '2027-06-01',
    pathway: 'AU-189-PT',
    visas: [{ subclass: '491', from }],
    regionalLockException: 'none',
    firstArrival: '2024-06-01',
    trips: [],
    locationAtApplication: 'offshore',
    locationAtDecision: 'offshore',
    noFurtherStay: 'clear',
    fees: { additionalAdults: 0, additionalMinors: 0 },
    english: ielts(8),
    skills: {
      ...skills,
      invitations: {
        'AU-189-PT': {
          issued: '2027-06-01',
          deadline: '2027-07-31',
          score: 65,
        },
      },
      points: {
        ...newPoints,
        overseasMonths: 0,
        australianMonths: 0,
        professionalMonths: 0,
        specialistStudyYears: 0,
        partner: 'singleOrAustralian',
        partnerAtInvitation: 'singleOrAustralian',
      },
    },
    publicInterest: {
      officialPassport: true,
      character: 'clear-history',
      health: 'cleared',
      policeDocuments: 'supplied',
      securityAndForeignPolicy: 'cleared',
      criticalTechnology: 'cleared',
      commonwealthDebt: 'none',
      valuesSigned: true,
      integrity: {
        identityEstablished: true,
        accurateDocuments: true,
        lastIdentityRefusal: null,
        lastDocumentRefusal: null,
      },
      returnBan5001: false,
      removedOn: null,
      sponsoredStudy: { applies: false },
      settlementWithoutUndueDifficulty: true,
    },
  });
  const run = (from: string) =>
    evaluateAustraliaFull(locked(from)).columns[0].pathways[0];
  const before = run('2024-06-30');
  expect(before).toMatchObject({
    status: 'FUTURE',
    earliestDate: '2027-06-30',
  });
  expect(before.assumptions.join()).not.toContain('new points test');
  const after = run('2024-07-01');
  expect(after).toMatchObject({
    status: 'UNKNOWN',
    timeStatus: 'FUTURE',
    timeEarliestDate: '2027-07-01',
    pendingDetails: ['PD-665'],
  });
  expect(after.assumptions.join()).toContain(
    'An application lodged on 2027-07-01 is scored under the new points test',
  );
});

test('every check under the new test is bilingual and sourced', () => {
  const requests: AuFullRequest[] = [
    base,
    {
      ...base,
      english: { passport: 'GB' },
      skills: {
        ...skills,
        nomination: 'active',
        points: { ...newPoints, priorityOccupation: true },
      },
    },
    { simulationDate: base.simulationDate },
  ];
  for (const r of requests)
    for (const id of paths) {
      const en = skilledChecks(id, { ...r, locale: 'en' });
      const zh = skilledChecks(id, { ...r, locale: 'zh-CN' });
      expect(zh.map(({ id, status }) => [id, status])).toEqual(
        en.map(({ id, status }) => [id, status]),
      );
      for (const [index, check] of en.entries()) {
        expect(check.explanation).not.toMatch(/[一-鿿]|undefined|NaN/);
        expect(zh[index].explanation).not.toMatch(/undefined|NaN/);
        expect(check.sources.every((s) => s.srcId && s.locator)).toBe(true);
      }
    }
});
