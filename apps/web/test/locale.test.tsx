import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test, vi } from 'vitest';
import * as engine from '@uk-immigration/engine';
import * as policyData from '@uk-immigration/policy-data';
import { esP31IndividualAPartnerArrivesTogether as together } from '../../../packages/policy-data/fixtures/es-p31-individual-a-partner-arrives-together';
import Home from '../app/uk/page';
import { PrincipalAssessment, ResultView } from './uk-result-views';
import { SiteShell } from '../components/site-shell';
import { WhatIfView } from './uk-whatif';
import { t, withCount, type TranslationKey } from '../i18n';
import { LocaleContext } from '../i18n/locale';
import { routeNames, routeGroupNames, routeLabel } from '../i18n/routes';
import {
  createDraft,
  runPrincipalSimulation,
  runSimulation,
  shortCircuitKeys,
} from './uk-scenarios';
import { getRememberedResult, rememberResult } from './uk-scenarios';

const familyDraft = () => ({
  ...createDraft(),
  ...structuredClone(together.request),
  completed: true,
});
const cjk = /[\u3400-\u9fff]/;

test('all route and group labels preserve bilingual Chinese and English-only English', () => {
  expect(routeNames).toBe(policyData.routeNames);
  expect(routeGroupNames).toBe(policyData.routeGroupNames);
  for (const names of [
    ...Object.values(routeNames),
    ...Object.values(routeGroupNames),
  ]) {
    expect(names['zh-CN']).toMatch(cjk);
    expect(routeLabel(names, 'zh-CN')).toBe(`${names['zh-CN']} · ${names.en}`);
    expect(routeLabel(names, 'en')).toBe(names.en);
    expect(routeLabel(names, 'zh-CN', true)).toBe(names['zh-CN']);
    expect(routeLabel(names, 'en', true)).toBe(names.en);
    expect(names.en).not.toMatch(cjk);
  }
  expect(
    routeLabel({ 'zh-CN': '中文 · English', en: 'English' }, 'zh-CN'),
  ).toBe('中文 · English');
  expect(
    routeLabel({ 'zh-CN': '中文 · English', en: 'English' }, 'zh-CN', true),
  ).toBe('中文');
  const render = (locale: 'zh-CN' | 'en') =>
    renderToStaticMarkup(
      <LocaleContext value={{ locale, setLocale: () => {} }}>
        <ResultView result={runSimulation(familyDraft(), locale)} />
      </LocaleContext>,
    );
  expect(render('zh-CN')).toContain(routeGroupNames.CORE_PERMISSION['zh-CN']);
  expect(render('en')).toContain(
    `<dd>${routeGroupNames.CORE_PERMISSION.en}</dd>`,
  );
  expect(render('en')).not.toContain(routeGroupNames.CORE_PERMISSION['zh-CN']);
});

function expectEnglish(result: engine.SimulationResult) {
  expect(Object.values(result.byRuleSet).length).toBeGreaterThan(0);
  for (const assessment of Object.values(result.byRuleSet)) {
    expect(assessment.rules.length).toBeGreaterThan(0);
    for (const rule of assessment.rules) {
      expect(rule.title).not.toMatch(cjk);
      expect(rule.explanation).not.toMatch(cjk);
    }
    for (const assumption of assessment.assumptions)
      expect(assumption).not.toMatch(cjk);
  }
  if (result.shortCircuit) expect(result.shortCircuit.message).not.toMatch(cjk);
}

test('English reaches evaluate for the applicant and separate principal assessment', () => {
  const draft = familyDraft();
  const evaluate = vi.spyOn(engine, 'evaluate');
  try {
    expectEnglish(runSimulation(draft, 'en'));
    expect(evaluate).toHaveBeenLastCalledWith(
      expect.objectContaining({
        locale: 'en',
        principal: expect.objectContaining({
          episodes: draft.principal!.episodes,
        }),
      }),
    );
    expectEnglish(runPrincipalSimulation(draft, 'en')!);
    expect(evaluate).toHaveBeenLastCalledWith(
      expect.objectContaining({ locale: 'en' }),
    );
    expect(evaluate.mock.lastCall![0].principal).toBeUndefined();
  } finally {
    evaluate.mockRestore();
  }
});

test('locale renders the shell title, engine result, principal and What-if explanations in the selected language', () => {
  const draft = familyDraft();
  const render = (locale: 'zh-CN' | 'en') =>
    renderToStaticMarkup(
      <LocaleContext value={{ locale, setLocale: () => {} }}>
        <SiteShell>
          <Home />
          <ResultView result={runSimulation(draft, locale)} />
          <PrincipalAssessment
            result={runPrincipalSimulation(draft, locale)!}
          />
          <WhatIfView draft={draft} />
        </SiteShell>
      </LocaleContext>,
    );
  const chinese = render('zh-CN');
  const english = render('en');
  expect(english).not.toMatch(cjk);
  expect(english).not.toMatch(/[：、（）]/);
  for (const key of [
    'site.name',
    'home.title',
    'result.title',
    'whatif.controls',
    'form.unknown',
  ] as const) {
    expect(chinese).toContain(t(key));
    expect(english).toContain(t(key, 'en'));
    expect(english).not.toContain(t(key));
  }
  expect(english).toContain(`<title>${t('site.name', 'en')}</title>`);
  expect(chinese).toContain(`<title>${t('site.name')}</title>`);
  for (const html of [chinese, english])
    expect(html).not.toContain('My Immigration Path');
  expect(english).toContain('lang="en" aria-pressed="true"');
  expect(chinese).toContain('lang="zh-CN" aria-pressed="true"');
  for (const [html, chineseName] of [
    [chinese, '中文 中'],
    [english, 'Chinese ZH'],
  ]) {
    const buttons =
      html.match(/<button\b[^>]* lang="(?:zh-CN|en)"[^>]*>.*?<\/button>/g) ??
      [];
    expect(buttons.map((button) => button.replace(/<[^>]+>/g, ''))).toEqual([
      chineseName,
      'English EN',
    ]);
    for (const button of buttons) expect(button).not.toContain('aria-label=');
    expect(buttons[1]).toMatch(/<span[^>]* aria-hidden="true">EN<\/span>/);
    if (html === chinese) {
      expect(buttons[0]).toMatch(/<span[^>]* aria-hidden="true">中<\/span>/);
    } else {
      expect(buttons[0]).not.toContain('aria-hidden="true"');
    }
  }
  for (const result of [
    runSimulation(draft, 'en'),
    runPrincipalSimulation(draft, 'en')!,
  ]) {
    for (const assessment of Object.values(result.byRuleSet)) {
      for (const rule of assessment.rules) {
        expect(english).toContain(
          renderToStaticMarkup(<strong>{rule.title}</strong>),
        );
        expect(english).toContain(
          renderToStaticMarkup(<p>{rule.explanation}</p>),
        );
      }
    }
  }
  const whatIf = renderToStaticMarkup(
    <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
      <WhatIfView
        draft={{
          ...draft,
          timeline: { ...draft.timeline, english: undefined },
        }}
      />
    </LocaleContext>,
  );
  expect(whatIf).toContain('ES-ENGLISH');
  expect(whatIf).not.toMatch(cjk);
  expect(whatIf).not.toMatch(/[：、（）]/);
});

test('a remembered result is only reused for its original locale', () => {
  const draft = familyDraft();
  const chinese = runSimulation(draft, 'zh-CN');
  rememberResult(draft, chinese, 'zh-CN');
  expect(getRememberedResult(draft, 'zh-CN')).toBe(chinese);
  expect(getRememberedResult(draft, 'en')).toBeUndefined();
  const english = runSimulation(draft, 'en');
  rememberResult(draft, english, 'en');
  expect(getRememberedResult(draft, 'en')).toBe(english);
  expect(getRememberedResult(draft, 'zh-CN')).toBeUndefined();
});

test.each(shortCircuitKeys)(
  'frontend %s screening and principal prefix use the selected locale',
  (key) => {
    const draft = familyDraft();
    draft.screening[key] = 'yes';
    expect(runSimulation(draft, 'en').shortCircuit?.message).toBe(
      t('screening.message', 'en'),
    );
    draft.screening[key] = 'no';
    const principalScreening = { ...draft.screening, [key]: 'yes' as const };
    const screened = { ...draft, principalScreening };
    expect(runSimulation(screened, 'en').shortCircuit?.message).toBe(
      `Principal applicant: ${t('screening.message', 'en')}`,
    );
    expect(runPrincipalSimulation(screened, 'en')?.shortCircuit?.message).toBe(
      t('screening.message', 'en'),
    );
  },
);

test('engine short circuit messages are also English', () => {
  const draft = familyDraft();
  draft.timeline.episodes = [
    {
      route: 'HONG_KONG_BNO',
      role: 'MAIN',
      validFrom: '2021-04-06',
      validTo: '2027-04-05',
    },
  ];
  const result = runSimulation(draft, 'en');
  expect(result.shortCircuit?.reason).toBe('OUTSIDE_FRAMEWORK');
  expectEnglish(result);
});

test('task 34 / A8 #18: English counts switch between singular and plural', () => {
  expect(withCount(t('game.mailCount', 'en'), 'count', 1)).toBe(
    '1 letter in your mailbox',
  );
  expect(withCount(t('game.mailCount', 'en'), 'count', 2)).toBe(
    '2 letters in your mailbox',
  );
  expect(withCount(t('game.visa', 'en'), 'count', 1)).toBe(
    'Permission: 1 month left',
  );
  expect(
    withCount(withCount(t('gap.wait', 'en'), 'years', 1), 'months', 0),
  ).toBe(
    ', approximately 1 year and 0 months after the simulation date (rounded up to the next month).',
  );
  expect(withCount(t('whatif.tripDays', 'en'), 'days', 1)).toMatch(
    /^1 whole day away\./,
  );
  // Chinese has no plural ending to fill.
  expect(withCount(t('game.mailCount'), 'count', 1)).toBe('信箱里有 1 封信');
});

// The button that confirms there is nothing to list, the line shown once it is
// pressed, the button that takes the answer back, and the hints that point to
// the first. The app has one switch for this, so every country gives them the
// same names (tasks 276 and 282).
const confirmNone: TranslationKey[][] = [
  ['au.form.noRecords', 'au.form.emptyConfirmed', 'au.form.resetRecords'],
  ['ca.form.noRecords', 'ca.form.emptyConfirmed', 'ca.form.resetRecords'],
  ['de.form.noRecords', 'de.form.emptyConfirmed', 'de.form.resetRecords'],
  [
    'es.form.noRecords',
    'es.form.emptyConfirmed',
    'es.form.resetRecords',
    'es.form.historyHint',
    'es.field.children',
  ],
  [
    'gr.form.noRecords',
    'gr.form.emptyConfirmed',
    'gr.form.resetRecords',
    'gr.hint.permits',
    'gr.hint.trips',
    'gr.hint.backlogRenewals',
    'gr.hint.changes',
  ],
  [
    'ie.form.confirmNone',
    'ie.form.noneConfirmed',
    'ie.form.resetNone',
    'ie.form.intro1',
    'ie.error.list',
  ],
  ['jp.form.noRecords', 'jp.form.emptyConfirmed', 'jp.form.resetRecords'],
  [
    'my.form.noRecords',
    'my.form.emptyConfirmed',
    'my.form.resetRecords',
    'my.form.listRequired',
  ],
  [
    'nz.form.noRecords',
    'nz.form.emptyConfirmed',
    'nz.form.resetRecords',
    'nz.h.dependants',
    'nz.h.dependentChildrenUnlawfullyInNz',
    'nz.h.convictions',
  ],
  [
    'pt.form.noRecords',
    'pt.form.emptyConfirmed',
    'pt.form.resetRecords',
    'pt.form.listRequired',
    'pt.hint.absences',
  ],
  ['us.form.noRecords', 'us.form.noneConfirmed', 'us.form.reset'],
];
test.each(confirmNone)(
  '%s has the name every country uses, and the hints give it',
  (button, confirmed, undo, ...hints) => {
    expect(t(button)).toBe('确认没有记录');
    expect(t(button, 'en')).toBe('Confirm there are none');
    expect(t(confirmed)).toBe('已确认没有记录。');
    expect(t(confirmed, 'en')).toBe('Confirmed: none.');
    expect(t(undo)).toBe('撤销“没有记录”');
    expect(t(undo, 'en')).toBe('Undo “none”');
    for (const hint of hints) {
      expect(t(hint)).toContain(t(button));
      // The English Greek hints describe the step without naming the button.
      if (!hint.startsWith('gr.'))
        expect(t(hint, 'en')).toContain(t(button, 'en'));
    }
  },
);
