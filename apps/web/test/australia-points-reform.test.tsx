// The points test changes in force from 16 December 2026 (F2026L01742) on the
// site: the relationship question, old links and the policy page.
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import AustraliaPolicyPage from '../app/australia/policy/page';
import { t } from '../i18n';
import { LocaleContext } from '../i18n/locale';
import type { AustraliaDraft } from '../lib/australia-draft';
import { australiaMachine as machine } from '../lib/australia-machine';
import { australiaModule as au } from '../lib/australia-module';
import type { Question } from '../lib/machine';
import { encodeDraft, linkedResultDraft } from '../lib/share';

const today = '2026-12-22';
const render = (node: React.ReactNode, locale: 'zh-CN' | 'en') =>
  renderToStaticMarkup(
    <LocaleContext value={{ locale, setLocale: () => {} }}>
      {node}
    </LocaleContext>,
  );

const walk = (questions: Question[]): Question[] =>
  questions.flatMap((question) => [
    question,
    ...walk(
      question.type === 'group' || question.type === 'set'
        ? question.children
        : question.type === 'list'
          ? question.rows
          : [],
    ),
  ]);
const find = (draft: AustraliaDraft, id: string, locale?: 'zh-CN') =>
  walk(
    machine
      .getQuestions(draft, 3, locale ?? 'en', today)
      .flatMap(({ questions }) => questions),
  ).find((question) => question.id === id);
const switchTo = (draft: AustraliaDraft, id: string, option: string) =>
  machine.applyEdit(draft, { type: 'switchGroup', id, option }, today);
const invitedScore = (draft: AustraliaDraft) =>
  au
    .run(draft, 'en')
    .columns[0].pathways[0].checks.find(
      ({ id }) => id === 'AU-189-PT-invited-score',
    )!;

test('the relationship question belongs to a written points invitation', () => {
  const id = 'au-skills-invitations-AU-189-PT';
  const question = `${id}-partnerPointsLost`;
  const draft: AustraliaDraft = {
    ...machine.createDraft({ today }),
    pathway: 'AU-189-PT',
    step: 3,
  };
  expect(find(draft, question)).toBeUndefined();
  expect(find(switchTo(draft, id, 'awaiting'), question)).toBeUndefined();
  const invited = switchTo(draft, id, 'details');
  for (const locale of [undefined, 'zh-CN'] as const)
    expect(find(invited, question, locale)).toMatchObject({
      type: 'boolean',
      label: t('au.field.partnerPointsLost', locale ?? 'en'),
      hint: t('au.form.partnerPointsLostHint', locale ?? 'en'),
      state: 'unanswered',
    });
  expect(
    machine.applyEdit(
      invited,
      { type: 'set', id: question, value: 'yes' },
      today,
    ).skills?.invitations,
  ).toEqual({ 'AU-189-PT': { partnerPointsLost: true } });
  // The National Innovation visa has no points test.
  const innovation = switchTo(
    { ...draft, pathway: 'AU-858' },
    'au-innovation-invitation',
    'details',
  );
  expect(find(innovation, 'au-innovation-invitation-deadline')).toBeDefined();
  expect(
    find(innovation, 'au-innovation-invitation-partnerPointsLost'),
  ).toBeUndefined();
});

test('an old link opens as before, and the new answer travels in links', () => {
  // The payload a link held before the question: 55 points, 65 invited.
  const old = {
    version: 1,
    step: 6,
    completed: true,
    simulationDate: '2026-12-16',
    pathway: 'AU-189-PT',
    dateOfBirth: '1995-01-01',
    english: { passport: 'GB', test: 'none' },
    skills: {
      invitations: {
        'AU-189-PT': {
          issued: '2026-12-01',
          deadline: '2027-01-30',
          score: 65,
        },
      },
      points: {
        overseasMonths: 60,
        australianMonths: 0,
        professionalMonths: 0,
        education: 'bachelor',
        specialistStudyYears: 0,
        australianStudy: { qualifying: false },
        communityLanguageCredential: false,
        partner: 'none',
      },
    },
  } satisfies AustraliaDraft;
  const link = Buffer.from(
    JSON.stringify({ country: 'au', v: 1, draft: old }),
  ).toString('base64url');
  const opened = linkedResultDraft(au, '#s=' + link)!.draft!;
  expect(opened).toEqual(old);
  expect(invitedScore(opened).status).toBe('NOT_MET');
  const answered: AustraliaDraft = {
    ...old,
    skills: {
      ...old.skills,
      invitations: {
        'AU-189-PT': {
          ...old.skills.invitations['AU-189-PT'],
          partnerPointsLost: true,
        },
      },
    },
  };
  const shared = linkedResultDraft(au, '#s=' + encodeDraft(au, answered))!;
  expect(shared.draft).toEqual(answered);
  expect(invitedScore(shared.draft!)).toMatchObject({
    status: 'UNKNOWN',
    pendingDetails: ['PD-669'],
  });
});

test('the policy page dates the change and lists its pending details', () => {
  for (const locale of ['en', 'zh-CN'] as const) {
    const html = render(<AustraliaPolicyPage />, locale);
    const [change] = html
      .split('data-policy-change="2026-12-16"')[1]
      .split('</li><li data-');
    expect(change).toContain(t('au.policy.invitationDayChange', locale));
    expect(change).toContain('F2026L01742');
    expect(change).not.toContain('{');
    expect(html.split('data-parameter="skilledPointsReform"')[1]).toMatch(
      /^[^]*?2026-12-16/,
    );
  }
  const rules = Object.values(au.policy.rules).flat();
  for (const id of ['AU-189-PT', 'AU-190']) {
    const rule = (suffix: string) =>
      rules.find((item) => item.id === `${id}-${suffix}`)!;
    expect(rule('invited-score').pendingDetails).toContain('PD-669');
    expect(
      rule('assessment').sources.some(({ locator }) =>
        locator.includes('reg 2.31'),
      ),
    ).toBe(true);
  }
});
