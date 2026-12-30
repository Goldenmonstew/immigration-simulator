import { renderToStaticMarkup } from 'react-dom/server';
import * as React from 'react';
import { expect, test, vi } from 'vitest';
import * as engine from '@uk-immigration/engine';
import { routeNames } from '@uk-immigration/policy-data';
import SimulatePage from '../app/uk/simulate/page';
import { useFormKit, type FormKit } from '../app/uk/simulate/form-kit';
import { useQuestionKit } from '../app/uk/simulate/question-kit';
import { BasicStep } from '../app/uk/simulate/steps/basic';
import { BenefitsStep } from '../app/uk/simulate/steps/benefits';
import { DatedFields, DateStep } from '../app/uk/simulate/steps/date';
import { EpisodesStep } from '../app/uk/simulate/steps/episodes';
import { FamilyMaintenanceFields } from '../app/uk/simulate/steps/family-maintenance';
import { IncomeStep } from '../app/uk/simulate/steps/income';
import { RelationshipsStep } from '../app/uk/simulate/steps/relationships';
import { Field } from '../app/simulate/field';
import { ResultView } from './uk-result-views';
import { en } from '../i18n/en';
import { t } from '../i18n';
import { LocaleContext } from '../i18n/locale';
import { punct } from '../i18n/punctuation';
import {
  activePersonDraft,
  activeUkAnswers,
  createDraft,
  draftReducer,
  needsPrincipal,
  runPrincipalSimulation,
  runSimulation,
  validateStep,
} from '../lib/questionnaire';
import * as questionnaire from '../lib/questionnaire';
import { readPageResult } from '../lib/page-result';
import { ukModule } from '../lib/uk-module';
import { decodeDraft, draftStorage, encodeDraft } from './uk-scenarios';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('react', { spy: true });

const episodes: engine.ImmigrationEpisode[] = [
  {
    route: 'GLOBAL_TALENT',
    role: 'MAIN',
    validFrom: '2023-11-04',
    validTo: '2035-11-04',
    globalTalentEndorsement: 'ARTS_COUNCIL_ENGLAND',
    globalTalentCriteria: 'EXCEPTIONAL_TALENT',
  },
  {
    route: 'FAMILY_PARTNER_OR_PARENT',
    role: 'MAIN',
    validFrom: '2024-11-04',
    validTo: '2035-11-04',
    familyPermission: 'PARTNER_FIVE_YEAR',
  },
  {
    route: 'HONG_KONG_BNO',
    role: 'MAIN',
    validFrom: '2021-11-04',
    validTo: '2035-11-04',
  },
  {
    route: 'INNOVATOR_FOUNDER',
    role: 'MAIN',
    validFrom: '2023-11-04',
    validTo: '2035-11-04',
    innovatorSettlementCriteria: ['INVESTMENT', 'JOBS'],
    innovatorSettlementEndorser: 'NON_LEGACY',
  },
  {
    route: 'FAMILY_AND_PRIVATE_LIFE',
    role: 'MAIN',
    validFrom: '2021-11-04',
    validTo: '2035-11-04',
    privateLifeRoute: 'YOUNG_ADULT',
  },
  {
    route: 'CORE_PROTECTION',
    role: 'MAIN',
    validFrom: '2021-11-04',
    validTo: '2035-11-04',
  },
];

function currentLawDraft(episode: engine.ImmigrationEpisode) {
  const draft = createDraft();
  draft.simulationDate = '2026-11-04';
  draft.screening = { criminality: 'no', breach: 'no', debt: 'no' };
  draft.timeline = {
    ...draft.timeline,
    dateOfBirth: '1990-01-01',
    nationality: 'CHN',
    episodes: [{ ...episode }],
    // SRC-024 E-LTRP.3.1(a): combined income meets the non-transitional threshold.
    incomeYears: [
      { taxYear: '2025-26', earnings: 20000, partnerEarnings: 9000 },
    ],
    relationships: [{ type: 'PARTNER', otherPartyStatus: 'BRITISH_CITIZEN' }],
    english: { cefrLevel: 'B2' },
    lifeInTheUk: { passed: true },
  };
  return draft;
}

test.each([false, true])(
  'current law episode inputs reach evaluate when editing principal = %s',
  (principal) => {
    for (const episode of episodes) {
      let draft = currentLawDraft(episode);
      if (principal) {
        draft.timeline.episodes = [
          { ...episode, role: 'DEPENDANT', dependantOf: 'PARTNER' },
        ];
        draft = draftReducer(draft, { type: 'principal-start' });
      }
      draft = draftReducer(draft, {
        type: 'timeline',
        patch: currentLawDraft(episode).timeline,
      });
      const timeline = activePersonDraft(draft).timeline;
      const evaluate = vi.spyOn(engine, 'evaluate');
      try {
        runSimulation(draft, 'en');
        expect(evaluate).toHaveBeenCalledExactlyOnceWith(
          expect.objectContaining({
            locale: 'en',
            [principal ? 'principal' : 'timeline']: expect.objectContaining({
              episodes: timeline.episodes,
              relationships: timeline.relationships,
              incomeYears: expect.arrayContaining(timeline.incomeYears),
            }),
          }),
        );
        if (principal) {
          runPrincipalSimulation(draft, 'en');
          expect(evaluate).toHaveBeenLastCalledWith(
            expect.objectContaining({
              locale: 'en',
              timeline: expect.objectContaining({
                episodes: timeline.episodes,
              }),
            }),
          );
        }
      } finally {
        evaluate.mockRestore();
      }
    }
  },
);

test('new route inputs produce the contracted current law years and English results', () => {
  // SRC-021 GT 11.1; SRC-024 E-ILRP.1.3; SRC-020 HK 62.1(b);
  // SRC-027 INNF 18.1; SRC-028 PL 14.1; SRC-023 STP 3.1.
  for (const [index, years] of [3, 5, 5, 3, 5, 5].entries()) {
    const draft = currentLawDraft(episodes[index]);
    const result = runSimulation(draft, 'en');
    expect(result.byRuleSet['current-law-2026-11']?.pathwayYears).toBe(years);
    const html = renderToStaticMarkup(
      <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
        <ResultView result={result} draft={draft} />
      </LocaleContext>,
    );
    expect(html).toContain('id="current-law-2026-11-heading"');
    expect(html).not.toMatch(/[\u3400-\u9fff]/);
  }
  for (const [key, label] of Object.entries(en)) {
    if (
      key.startsWith('episodes.') ||
      key === 'home.scope' ||
      key === 'about.currentLawScope'
    )
      expect(label).not.toMatch(/[\u3400-\u9fff]/);
  }
});

test.each(['zh-CN', 'en'] as const)(
  'above the visa periods a closed note says once which option to choose for an older visa (%s)',
  (locale) => {
    const lasted = (route: engine.ImmigrationEpisode['route']) => ({
      ...currentLawDraft({
        route,
        role: 'MAIN',
        validFrom: '2019-01-01',
        validTo: '2019-06-30',
      }),
      completed: true,
    });
    const draft = lasted('VISIT');
    draft.timeline.settled = { date: '2026-01-01', route: 'SKILLED_WORKER' };
    draft.timeline.episodes.push(...lasted('STUDENT').timeline.episodes);
    const show = (Step: typeof EpisodesStep, editingPrincipal: boolean) => {
      const Shown = () => {
        const kit = useQuestionKit(draft, () => {}, {});
        const form = { ...kit, remove: () => null, editingPrincipal };
        return <Step form={form as unknown as FormKit} />;
      };
      return renderToStaticMarkup(
        <LocaleContext value={{ locale, setLocale: () => {} }}>
          <Shown />
        </LocaleContext>,
      );
    };
    // The options are named as in the list.
    const name = (route: engine.ImmigrationEpisode['route']) =>
      routeNames[route][locale];
    const choose = (route: engine.ImmigrationEpisode['route']) =>
      locale === 'en' ? `: choose ${name(route)}.` : `：选“${name(route)}”`;
    // In English two options have the very name of the visa.
    const ownOption = (route: engine.ImmigrationEpisode['route']) =>
      locale === 'en'
        ? `${name(route)}: it has an option of its own.`
        : choose(route);
    // The applicant's own form and the principal's.
    for (const principal of [false, true]) {
      const html = show(EpisodesStep, principal);
      const [before, note, ...others] = html.split(/<details[^>]*>/);
      expect(others).toEqual([]);
      expect(html).not.toMatch(/<details[^>]* open/);
      expect(before).not.toContain('<fieldset');
      // The box above it has its words beside it, as every box here does; as a
      // text field it was drawn in the middle of the line.
      if (!principal)
        expect(before).toMatch(
          /<div class="[^"]*checkboxes[^"]*"><label><input id="sw-settled-child" aria-describedby="sw-settled-child-hint" type="checkbox"\/><span>[^<]+<\/span><\/label><p id="sw-settled-child-hint"/,
        );
      const [content, periods] = note.split('</details>');
      expect(content).toContain(
        `<summary>${t('episodes.olderVisas', locale)}</summary>`,
      );
      // It names those it is for.
      expect(t('episodes.olderVisas', locale)).toMatch(
        /Tier 1.*Tier 2.*Innovator/,
      );
      const items = [...content.matchAll(/<li>(.*?)<\/li>/g)].map((m) => m[1]);
      expect(items).toHaveLength(6);
      for (const [index, [visa, said]] of [
        ['Tier 2 (General)', choose('SKILLED_WORKER')],
        ['Tier 1 (Exceptional Talent)', choose('GLOBAL_TALENT')],
        ['Innovator', choose('INNOVATOR_FOUNDER')],
        ['Tier 1 (Entrepreneur', ownOption('TIER_1')],
        [
          'Representative of an Overseas Business',
          ownOption('OVERSEAS_BUSINESS_REPRESENTATIVE'),
        ],
        ['Short-term Student (English language)', choose('VISIT')],
      ].entries()) {
        expect(items[index]).toContain(visa);
        expect(items[index]).toContain(said);
      }
      // The rules leave that one out (SW 21.2(g), GT 11.3(f)).
      expect(items[3]).toContain(
        locale === 'en'
          ? `For Tier 1 (Graduate Entrepreneur), choose ${name('OTHER')}.`
          : `Tier 1 (Graduate Entrepreneur) 选“${name('OTHER')}”。`,
      );
      expect(items[5]).toContain(
        locale === 'en'
          ? `${name('STUDENT')} or ${name('OTHER')} would`
          : `选成“${name('STUDENT')}”或“${name('OTHER')}”`,
      );
      // Each period has the list alone.
      expect(periods.match(/<fieldset/g)).toHaveLength(2);
      expect(periods).toMatch(/<select id="episode-1-route">/);
      expect(periods).not.toContain('episode-0-route-hint');
      expect(periods).not.toContain('Tier 2 (General)');
    }
    const held = show(BasicStep, true).match(
      /<p id="principal-settled-route-hint"[^>]*>(.*?)<\/p>/,
    )![1];
    expect(held).toContain('Tier 2 (General)');
    if (locale === 'zh-CN')
      expect(held).toContain(`选“${name('OVERSEAS_BUSINESS_REPRESENTATIVE')}”`);
    expect(held).not.toContain(name('OTHER'));
    const fiveYears = (first: engine.ImmigrationEpisode['route']) => {
      const applicant = lasted(first);
      applicant.timeline.episodes.push({
        route: 'SKILLED_WORKER',
        role: 'MAIN',
        validFrom: '2019-07-01',
        validTo: '2024-06-30',
      });
      return runSimulation({ ...applicant, simulationDate: '2020-01-01' })
        .byRuleSet['current-law-2026-11']!.earliestDate!;
    };
    // Why it matters: they count towards the five years, Other does not.
    for (const older of ['TIER_1', 'OVERSEAS_BUSINESS_REPRESENTATIVE'] as const)
      expect(fiveYears(older)).toBe(fiveYears('GLOBAL_TALENT'));
    expect(fiveYears('OTHER') > fiveYears('GLOBAL_TALENT')).toBe(true);
    // Why: with another option the ten years start too early (LR 11.1(a)).
    const tenYears = (first: engine.ImmigrationEpisode['route']) => {
      const applicant = lasted(first);
      applicant.timeline.episodes.push(
        {
          route: 'STUDENT',
          role: 'MAIN',
          validFrom: '2019-07-01',
          validTo: '2025-06-30',
        },
        {
          route: 'SKILLED_WORKER',
          role: 'MAIN',
          validFrom: '2025-07-01',
          validTo: '2030-06-30',
        },
      );
      return runSimulation(applicant).byRuleSet['current-law-2026-11']!
        .earliestDate!;
    };
    expect(tenYears('VISIT') > tenYears('STUDENT')).toBe(true);
    expect(tenYears('OTHER')).toBe(tenYears('STUDENT'));
  },
);

test('the older visas with an option of their own ask what other earlier visas do', () => {
  const asked = (route: engine.ImmigrationEpisode['route']) => {
    const draft = currentLawDraft({
      route,
      role: 'MAIN',
      validFrom: '2019-01-01',
      validTo: '2019-06-30',
    });
    const Shown = () => {
      const kit = useQuestionKit(draft, () => {}, {});
      return (
        <EpisodesStep
          form={{ ...kit, remove: () => null } as unknown as FormKit}
        />
      );
    };
    return [
      ...renderToStaticMarkup(<Shown />).matchAll(/ id="(episode-0-[^"]*)"/g),
    ].map((m) => m[1]);
  };
  const others = asked('MINISTER_OF_RELIGION');
  expect(others).toContain('episode-0-role');
  for (const route of ['TIER_1', 'OVERSEAS_BUSINESS_REPRESENTATIVE'] as const)
    expect(asked(route)).toEqual(others);
});

test('the result page names the permissions entered as Other that would bring the date forward as one of those, and no others', () => {
  type Episode = engine.ImmigrationEpisode;
  const earlier = (
    route: Episode['route'],
    role: Episode['role'] = 'MAIN',
  ): Episode => ({
    route,
    role,
    ...(role === 'DEPENDANT' && { dependantOf: 'PARTNER' }),
    validFrom: '2022-06-01',
    validTo: '2024-05-31',
  });
  const now = (route: Episode['route'], patch = {}): Episode => ({
    route,
    role: 'MAIN',
    validFrom: '2024-06-01',
    validTo: '2029-05-31',
    ...patch,
  });
  const other = (validFrom: string, validTo: string): Episode => ({
    ...earlier('OTHER'),
    validFrom,
    validTo,
  });
  const worker = now('SKILLED_WORKER', { socCode: '2136', salary: 60000 });
  const base = createDraft();
  const person = (episodes: Episode[]): engine.PersonTimeline => ({
    ...base.timeline,
    dateOfBirth: '1990-01-01',
    nationality: 'CHN',
    english: { cefrLevel: 'B2' },
    lifeInTheUk: { passed: true },
    episodes,
  });
  const screening = { criminality: 'no', breach: 'no', debt: 'no' } as const;
  /** The start of the notice as shown, or nothing. */
  const said = (
    episodes: Episode[],
    principal?: Episode[],
    locale: engine.Locale = 'en',
  ) => {
    const relationships = principal && [
      { type: 'PARTNER', otherPartyStatus: 'OTHER' } as const,
    ];
    const draft = {
      ...base,
      completed: true,
      simulationDate: '2026-12-29',
      screening,
      timeline: {
        ...person(episodes),
        ...(relationships && { relationships }),
      },
      ...(principal && {
        principal: { ...person(principal), relationships: relationships! },
        principalScreening: screening,
        principalCompleted: true,
      }),
    };
    const html = renderToStaticMarkup(
      <LocaleContext value={{ locale, setLocale: () => {} }}>
        <ResultView
          result={runSimulation(activeUkAnswers(draft), locale)}
          draft={draft}
        />
      </LocaleContext>,
    );
    return html.match(
      locale === 'en'
        ? /<p class="[^"]*">Permission ([^<]*) is entered in the questionnaire as “Other”/
        : /<p class="[^"]*">([^<]*) 的许可在问卷里选的是“其他”/,
    )?.[1];
  };
  const last = 'from 2022-06-01 to 2024-05-31';
  expect(said([earlier('OTHER'), worker])).toBe(last);
  // The rules on Skilled Workers count a main applicant's time alone.
  expect(said([earlier('OTHER', 'DEPENDANT'), worker])).toBeUndefined();
  expect(said([earlier('OTHER', 'DEPENDANT'), now('HONG_KONG_BNO')])).toBe(
    last,
  );
  // Entered as what it was, not next to the rest, or with nothing left to wait.
  expect(said([earlier('TIER_1'), worker])).toBeUndefined();
  expect(
    said([
      other('2022-06-01', '2023-05-31'),
      { ...earlier('STUDENT'), validFrom: '2023-06-01' },
      worker,
    ]),
  ).toBeUndefined();
  expect(
    said([
      other('2022-06-01', '2022-12-31'),
      { ...worker, validFrom: '2021-06-01' },
    ]),
  ).toBeUndefined();
  // Nor where the date would be a later one.
  expect(
    said([
      other('2016-04-06', '2026-12-18'),
      other('2026-12-19', '2027-02-19'),
    ]),
  ).toBeUndefined();
  // Of two, one with a gap after it would still not count.
  const old = other('2018-01-01', '2020-12-31');
  expect(said([old, earlier('OTHER'), worker])).toBe(last);
  // One right after the other, both do.
  const two = [
    other('2022-01-01', '2023-05-31'),
    other('2023-06-01', '2024-05-31'),
    worker,
  ];
  expect(said(two)).toBe(
    'from 2022-01-01 to 2023-05-31, from 2023-06-01 to 2024-05-31',
  );
  expect(said(two, undefined, 'zh-CN')).toBe(
    '2022-01-01 至 2023-05-31、2023-06-01 至 2024-05-31',
  );
  // One still to start is named where the date waits for it, and not where it
  // comes after.
  expect(
    said([
      { ...worker, validTo: '2027-05-31' },
      other('2027-06-01', '2028-05-31'),
      { ...worker, validFrom: '2028-06-01', validTo: '2033-05-31' },
    ]),
  ).toBe('from 2027-06-01 to 2028-05-31');
  expect(
    said([earlier('OTHER'), worker, other('2029-06-01', '2031-05-31')]),
  ).toBe(last);
  // However many there are.
  const months = [
    ['2023-12-01', '2023-12-31'],
    ['2024-01-01', '2024-01-31'],
    ['2024-02-01', '2024-02-29'],
    ['2024-03-01', '2024-03-31'],
    ['2024-04-01', '2024-04-30'],
    ['2024-05-01', '2024-05-31'],
  ];
  expect(said([...months.map(([from, to]) => other(from, to)), worker])).toBe(
    months.map(([from, to]) => `from ${from} to ${to}`).join(', '),
  );
  // With both, the five years are up and the job is asked for: no date at all.
  expect(
    said([
      other('2017-08-23', '2022-06-16'),
      other('2022-06-17', '2025-12-10'),
      now('SKILLED_WORKER', { validFrom: '2025-12-11' }),
    ]),
  ).toBe('from 2022-06-17 to 2025-12-10');
  // A dependant's date waits for the principal's.
  const partner = { role: 'DEPENDANT', dependantOf: 'PARTNER' } as const;
  const wife = [{ ...now('SKILLED_WORKER', partner), validFrom: '2022-01-01' }];
  expect(said(wife, [old, earlier('OTHER'), worker])).toBe(
    `held by the principal applicant ${last}`,
  );
  expect(said(wife, [earlier('OTHER'), worker], 'zh-CN')).toBe(
    '主申请人 2022-06-01 至 2024-05-31',
  );
  expect(said(wife, [earlier('TIER_1'), worker])).toBeUndefined();
});

test.each([false, true])(
  'family financial inputs reach the engine and change the result, principal = %s',
  (principal) => {
    let draft = currentLawDraft({ ...episodes[1], validFrom: '2024-06-01' });
    draft = draftReducer(draft, { type: 'date', date: '2029-06-01' });
    draft.timeline.incomeYears = [{ taxYear: '2028-29', earnings: 20000 }];
    if (principal) {
      const timeline = draft.timeline;
      draft = draftReducer(draft, { type: 'principal-start' });
      draft = draftReducer(draft, { type: 'timeline', patch: timeline });
    }
    const evaluate = vi.spyOn(engine, 'evaluate');
    try {
      // SRC-024 E-LTRP.3.1(b), E-ILRP.1.3(1A): £16,000 + £9,000 shortfall.
      for (const cashSavings of [undefined, 0, 25000]) {
        for (const partnerSpecifiedBenefit of [undefined, true, undefined]) {
          draft = draftReducer(draft, {
            type: 'timeline',
            patch: { cashSavings, partnerSpecifiedBenefit },
          });
          runSimulation(draft, 'en');
          const sent =
            evaluate.mock.lastCall![0][principal ? 'principal' : 'timeline']!;
          expect(sent.cashSavings).toBe(cashSavings);
          expect(sent.partnerSpecifiedBenefit).toBe(partnerSpecifiedBenefit);
          const result = principal
            ? runPrincipalSimulation(draft, 'en')!
            : runSimulation(draft, 'en');
          const current = result.byRuleSet['current-law-2026-11']!;
          const financial = current.rules.find(
            (rule) => rule.id === 'CL-FAMILY-FINANCIAL',
          )!;
          expect(financial.status).toBe(
            cashSavings === 25000
              ? 'PASS'
              : partnerSpecifiedBenefit || cashSavings === undefined
                ? 'UNKNOWN'
                : 'FAIL',
          );
          expect(current.outcome).toBe(
            cashSavings === 25000
              ? 'LIKELY_ELIGIBLE'
              : partnerSpecifiedBenefit
                ? 'POTENTIALLY_ELIGIBLE'
                : cashSavings === undefined
                  ? 'INSUFFICIENT_INFORMATION'
                  : 'LIKELY_NOT_ELIGIBLE',
          );
          expect(financial.pendingDetails ?? []).toEqual(
            partnerSpecifiedBenefit && cashSavings !== 25000 ? ['PD-075'] : [],
          );
        }
      }
    } finally {
      evaluate.mockRestore();
    }
  },
);

test.each([false, true])(
  'family financial inputs clear when the last eligible episode is changed or removed, principal = %s',
  (principal) => {
    let draft = currentLawDraft(episodes[1]);
    if (principal) {
      draft = draftReducer(draft, { type: 'principal-start' });
      draft = draftReducer(draft, {
        type: 'timeline',
        patch: currentLawDraft(episodes[1]).timeline,
      });
    }
    draft = draftReducer(draft, {
      type: 'timeline',
      patch: { cashSavings: 25000, partnerSpecifiedBenefit: true },
    });
    const actions = [
      { type: 'episode', index: 0, patch: { route: 'SKILLED_WORKER' } },
      { type: 'episode', index: 0, patch: { role: 'DEPENDANT' } },
      ...(['PARTNER_TEN_YEAR', 'PARENT', undefined] as const).map(
        (familyPermission) => ({
          type: 'episode' as const,
          index: 0,
          patch: { familyPermission },
        }),
      ),
      { type: 'timeline', patch: { episodes: [] } },
    ] satisfies Parameters<typeof draftReducer>[1][];
    for (const action of actions) {
      const changed = draftReducer(draft, action);
      const timeline = activePersonDraft(changed).timeline;
      expect(timeline.cashSavings).toBeUndefined();
      expect(timeline.partnerSpecifiedBenefit).toBeUndefined();
      expect(principal ? changed.timeline : changed.principal).toEqual(
        principal ? draft.timeline : draft.principal,
      );
      const restored = draftReducer(changed, {
        type: 'timeline',
        patch: { episodes: [episodes[1]] },
      });
      expect(activePersonDraft(restored).timeline.cashSavings).toBeUndefined();
      expect(
        activePersonDraft(restored).timeline.partnerSpecifiedBenefit,
      ).toBeUndefined();
    }
    const multiple = draftReducer(draft, {
      type: 'timeline',
      patch: { episodes: [episodes[1], episodes[1]] },
    });
    const oneRemaining = draftReducer(multiple, {
      type: 'episode',
      index: 0,
      patch: { route: 'SKILLED_WORKER' },
    });
    expect(activePersonDraft(oneRemaining).timeline).toMatchObject({
      cashSavings: 25000,
      partnerSpecifiedBenefit: true,
    });
    expect(activePersonDraft(draft).timeline).toMatchObject({
      cashSavings: 25000,
      partnerSpecifiedBenefit: true,
    });
  },
);

test.each(['zh-CN', 'en'] as const)(
  'family financial controls follow eligible episodes on either timeline in %s',
  (locale) => {
    const cases = [
      [episodes[1]],
      [{ ...episodes[1], validTo: '2025-01-01' }],
      [{ ...episodes[1], validTo: '2025-01-01' }, episodes[0]],
      [episodes[1], { ...episodes[0], validFrom: '2025-01-01' }],
      [
        episodes[1],
        { ...episodes[0], validFrom: '2025-01-01', validTo: '2025-12-31' },
      ],
      [{ ...episodes[1], route: 'SKILLED_WORKER' as const }],
      [{ ...episodes[1], role: 'DEPENDANT' as const }],
      ...(['PARTNER_TEN_YEAR', 'PARENT', undefined] as const).map(
        (familyPermission) => [{ ...episodes[1], familyPermission }],
      ),
    ];
    for (const principal of [false, true]) {
      for (const [index, permissions] of cases.entries()) {
        for (const step of [4, 5]) {
          const person = currentLawDraft(permissions[0]);
          person.timeline.episodes = permissions;
          let draft = person;
          if (principal) {
            draft = draftReducer(draft, { type: 'principal-start' });
            draft = draftReducer(draft, {
              type: 'timeline',
              patch: person.timeline,
            });
          }
          draft = draftReducer(draft, {
            type: 'timeline',
            patch: {
              incomeYears: [],
              cashSavings: 0,
              partnerSpecifiedBenefit: true,
            },
          });
          draft = draftReducer(draft, { type: 'step', step });
          const applicable = index < 5;
          const evaluate = vi.spyOn(engine, 'evaluate');
          const create = vi
            .spyOn(questionnaire, 'createDraft')
            .mockReturnValue(draft);
          const state = vi
            .spyOn(React, 'useState')
            .mockReturnValueOnce([true, vi.fn()]);
          try {
            const html = renderToStaticMarkup(
              <LocaleContext value={{ locale, setLocale: () => {} }}>
                <SimulatePage />
              </LocaleContext>,
            );
            expect(html.includes('id="cash-savings"')).toBe(
              applicable && step === 4,
            );
            expect(html.includes('id="partner-specified-benefit"')).toBe(
              applicable && step === 5,
            );
            expect(html.includes('id="family-maintenance-decisionDate"')).toBe(
              index === 0 && step === 5,
            );
            if (applicable && step === 4) {
              expect(html).toContain('£16,000');
              expect(html).toContain('E-ILRP.1.3(1A)');
            }
            if (locale === 'en') expect(html).not.toMatch(/[\u3400-\u9fff]/);
            runSimulation(draft);
            const sent =
              evaluate.mock.lastCall![0][principal ? 'principal' : 'timeline']!;
            expect(sent.cashSavings).toBe(applicable ? 0 : undefined);
            expect(sent.partnerSpecifiedBenefit).toBe(
              applicable ? true : undefined,
            );
          } finally {
            create.mockRestore();
            state.mockRestore();
            evaluate.mockRestore();
          }
        }
      }
    }
  },
);

test.each(['zh-CN', 'en'] as const)(
  'family maintenance always asks for amounts and translates evidence and premium guidance in %s',
  (locale) => {
    const draft = { ...currentLawDraft(episodes[1]), step: 5 };
    draft.timeline.partnerSpecifiedBenefit = true;
    draft.timeline.familyMaintenance = {
      applicationDate: draft.simulationDate,
      adultCoupleWithOnlyChildDependants: true,
      premiumCounts: { severeDisabilityLower: 1, severeDisabilityHigher: 1 },
    };
    const create = vi
      .spyOn(questionnaire, 'createDraft')
      .mockReturnValue(draft);
    const state = vi.spyOn(React, 'useState');
    const render = () => {
      state
        .mockReturnValueOnce([true, vi.fn()])
        .mockReturnValueOnce([true, vi.fn()])
        .mockReturnValueOnce([validateStep(draft), vi.fn()]);
      return renderToStaticMarkup(
        <LocaleContext value={{ locale, setLocale: () => {} }}>
          <SimulatePage />
        </LocaleContext>,
      );
    };
    try {
      const maintenance = render();
      expect(maintenance).toContain('id="family-maintenance-accommodation"');
      expect(maintenance).not.toContain(
        'id="family-maintenance-applicationDate"',
      );
      expect(maintenance).toContain('id="family-maintenance-weeklyNetIncome"');
      expect(maintenance).toContain(
        locale === 'en' ? 'eligible child maintenance' : '合规的子女抚养费',
      );
      expect(maintenance).toContain(
        locale === 'en' ? 'paragraphs 10(g) and 20(f)' : '第 10(g) 和 20(f) 段',
      );
      expect(maintenance).toContain(
        locale === 'en' ? 'within 3 months of applying' : '递交后 3 个月内',
      );
      expect(maintenance).toContain(
        locale === 'en'
          ? 'personal bank statements covering the part of the 12 months before applying'
          : '递交前 12 个月内已收款期间的个人银行流水',
      );
      expect(maintenance).not.toMatch(/\{\w+Months\}/);
      // Task 194: the hint follows the calculation, which applies SRC-811
      // Sch. 2 paras. 5–6, and leaves only the para. 6(2) question (PD-640).
      const premiumsHint = t('benefits.maintenance.premiumsHint', locale);
      expect(premiumsHint).toContain(
        locale === 'en'
          ? 'Schedule 2 paragraphs 5–6, so you do not need to decide'
          : '附表 2 第 5–6 段处理叠加，无需自行判断',
      );
      expect(premiumsHint).toContain(
        locale === 'en' ? 'paragraph 6(2)' : '第 6(2) 段',
      );
      expect(premiumsHint).toContain('PD-640');
      expect(maintenance).toContain(premiumsHint);
      // Task 194: the partner's earnings meet the ordinary financial
      // requirement, so the engine does not read the premiums and both
      // severe disability rates no longer block either step.
      expect(validateStep(draft)).toEqual({});
      expect(validateStep({ ...draft, step: 8 })).toEqual({});
      draft.timeline.incomeYears = [
        { taxYear: '2025-26', earnings: 20000, partnerEarnings: 0 },
      ];
      for (const tier of ['severeDisabilityLower', 'severeDisabilityHigher'])
        expect(validateStep(draft)[`family-maintenance-premium-${tier}`]).toBe(
          'benefits.maintenance.severeDisabilityError',
        );
      expect(render()).toContain(
        t('benefits.maintenance.severeDisabilityError', locale),
      );
      draft.timeline.familyMaintenance.premiumCounts!.severeDisabilityHigher = 0;
      expect(validateStep(draft)).toEqual({});
    } finally {
      create.mockRestore();
      state.mockRestore();
    }
  },
);

// Task 194: SRC-811 Sch. 2 paras. 3(1), 14ZA(1) and SRC-781/782 Sch. 3
// para. 15 limit each premium. review194-1: the limits apply only while the
// maintenance basis decides the result, as in the engine and share filter.
test.each(['zh-CN', 'en'] as const)(
  'family maintenance limits premium counts to the equivalent household in %s',
  (locale) => {
    const draft = { ...currentLawDraft(episodes[1]), step: 5 };
    draft.timeline.partnerSpecifiedBenefit = true;
    draft.timeline.familyMaintenance = {
      applicationDate: draft.simulationDate,
      adultCoupleWithOnlyChildDependants: true,
      dependentChildren: 1,
      premiumCounts: {
        family: 2,
        disabledChild: 2,
        enhancedDisabledChild: 1,
        carer: 3,
      },
    };
    const create = vi
      .spyOn(questionnaire, 'createDraft')
      .mockReturnValue(draft);
    const state = vi.spyOn(React, 'useState');
    const render = () => {
      state
        .mockReturnValueOnce([true, vi.fn()])
        .mockReturnValueOnce([true, vi.fn()])
        .mockReturnValueOnce([validateStep(draft), vi.fn()]);
      return renderToStaticMarkup(
        <LocaleContext value={{ locale, setLocale: () => {} }}>
          <SimulatePage />
        </LocaleContext>,
      );
    };
    const premiumErrors = () =>
      Object.fromEntries(
        Object.entries(validateStep(draft)).filter(([id]) =>
          id.startsWith('family-maintenance-premium-'),
        ),
      );
    try {
      // The partner's earnings meet the ordinary financial requirement, so
      // the maintenance counts are not read: neither step blocks.
      expect(validateStep(draft)).toEqual({});
      expect(validateStep({ ...draft, step: 8 })).toEqual({});
      expect(render()).toContain('id="family-maintenance-premium-carer"');

      draft.timeline.incomeYears = [
        { taxYear: '2025-26', earnings: 20000, partnerEarnings: 0 },
      ];
      expect(validateStep(draft)).toEqual({
        'family-maintenance-premium-family':
          'benefits.maintenance.premiumFamilyError',
        'family-maintenance-premium-disabledChild':
          'benefits.maintenance.premiumChildError',
        'family-maintenance-premium-carer':
          'benefits.maintenance.premiumCarerError',
      });
      draft.step = 8;
      expect(premiumErrors()).toEqual({
        'family-maintenance-premium-family':
          'benefits.maintenance.premiumFamilyError',
        'family-maintenance-premium-disabledChild':
          'benefits.maintenance.premiumChildError',
        'family-maintenance-premium-carer':
          'benefits.maintenance.premiumCarerError',
      });
      draft.step = 5;
      const markup = render();
      const family = t('benefits.maintenance.premiumFamilyError', locale);
      const child = t('benefits.maintenance.premiumChildError', locale);
      const carer = t('benefits.maintenance.premiumCarerError', locale);
      expect(family).toContain(
        locale === 'en'
          ? 'at least one qualifying dependent child'
          : '至少一名符合条件的受抚养子女',
      );
      expect(child).toContain(
        locale === 'en' ? 'number of dependent children' : '受抚养子女数',
      );
      expect(carer).toContain(
        locale === 'en' ? 'applicant and partner' : '申请人和伴侣',
      );
      for (const error of [family, child, carer])
        expect(markup).toContain(error);
      if (locale === 'en') expect(markup).not.toMatch(/[\u3400-\u9fff]/);

      draft.timeline.familyMaintenance.dependentChildren = 2;
      expect(Object.keys(validateStep(draft))).toEqual([
        'family-maintenance-premium-family',
        'family-maintenance-premium-carer',
      ]);
      draft.timeline.familyMaintenance.premiumCounts = {
        family: 1,
        disabledChild: 2,
        enhancedDisabledChild: 1,
        carer: 2,
      };
      expect(validateStep(draft)).toEqual({});
      draft.timeline.familyMaintenance.dependentChildren = 0;
      expect(validateStep(draft)).toEqual({
        'family-maintenance-premium-family':
          'benefits.maintenance.premiumFamilyError',
        'family-maintenance-premium-disabledChild':
          'benefits.maintenance.premiumChildError',
        'family-maintenance-premium-enhancedDisabledChild':
          'benefits.maintenance.premiumChildError',
      });
      draft.timeline.familyMaintenance.premiumCounts = { pensioner: 1 };
      expect(validateStep(draft)).toEqual({});
      draft.timeline.familyMaintenance.premiumCounts = { pensioner: 2 };
      expect(validateStep(draft)).toEqual({
        'family-maintenance-premium-pensioner':
          'benefits.maintenance.premiumOnceError',
      });
      expect(t('benefits.maintenance.premiumOnceError', locale)).toContain(
        locale === 'en' ? 'only once' : '只能计一次',
      );
    } finally {
      create.mockRestore();
      state.mockRestore();
    }
  },
);

const maintenanceAnswers = [
  ['adultCoupleWithOnlyChildDependants', 'yes'],
  ['dependentChildren', '1'],
  ['premiumsConfirmed', 'yes'],
  ['weeklyNetIncome', '250'],
  ['cashSavings', '0'],
  ['weeklyHousing', '0'],
  ['weeklyCouncilTax', '0'],
  ['evidence', 'yes'],
  ['accommodation', 'yes'],
] as const;

test.each<{
  scenario: string;
  principal: boolean;
  expired: boolean;
  stale: boolean;
  child: boolean;
  income: number;
  expected: string;
  backdatedFiling?: string;
  ordinaryReview?: 'unusedDecision' | 'unknownAccommodation';
}>([
  {
    scenario: 'the final date enters the route',
    principal: false,
    expired: true,
    stale: false,
    child: false,
    income: 10000,
    expected: 'PASS',
  },
  {
    scenario: 'the final date needs reconfirmation',
    principal: false,
    expired: false,
    stale: true,
    child: false,
    income: 10000,
    expected: 'PASS',
  },
  {
    scenario: 'the final date needs principal applicant reconfirmation',
    principal: true,
    expired: false,
    stale: true,
    child: false,
    income: 10000,
    expected: 'PASS',
  },
  {
    scenario: 'a child added after benefits raises the threshold',
    principal: false,
    expired: false,
    stale: false,
    child: true,
    income: 19000,
    expected: 'PASS',
  },
  {
    scenario: 'ordinary income cannot override accommodation no',
    principal: false,
    expired: false,
    stale: false,
    child: false,
    income: 40000,
    expected: 'FAIL',
  },
  {
    scenario: 'ordinary income allows filing after an unused decision date',
    principal: false,
    expired: false,
    stale: true,
    child: false,
    income: 40000,
    expected: 'PASS',
    ordinaryReview: 'unusedDecision',
  },
  {
    scenario: 'ordinary income leaves unconfirmed accommodation unknown',
    principal: false,
    expired: false,
    stale: false,
    child: false,
    income: 40000,
    expected: 'UNKNOWN',
    ordinaryReview: 'unknownAccommodation',
  },
  ...[false, true].flatMap((principal) =>
    ['2026-11-05', '2026-11-25'].map((backdatedFiling) => ({
      scenario: `the ${principal ? 'principal' : 'applicant'} decision entered in benefits precedes the default date, final filing ${backdatedFiling}`,
      principal,
      expired: false,
      stale: true,
      child: false,
      income: 10000,
      expected: 'PASS',
      backdatedFiling,
    })),
  ),
])(
  'family maintenance in questionnaire order: $scenario',
  ({
    principal,
    expired,
    stale,
    child,
    income,
    expected,
    backdatedFiling,
    ordinaryReview,
  }) => {
    let draft = currentLawDraft({
      ...episodes[1],
      validFrom: '2021-10-01',
      validTo: expired ? '2026-10-02' : episodes[1].validTo,
    });
    if (principal) {
      const main = draft.timeline;
      draft = currentLawDraft({
        ...episodes[0],
        role: 'DEPENDANT',
        dependantOf: 'PARTNER',
      });
      draft = {
        ...draft,
        principal: main,
        principalScreening: draft.screening,
        principalStep: 0,
      };
    }
    const person = () => (principal ? draft.principal! : draft.timeline);
    const prefix = (step: 'benefits' | 'date') =>
      principal && step === 'date'
        ? 'principal-family-maintenance'
        : 'family-maintenance';
    const dispatch: FormKit['dispatch'] = (action) => {
      draft = draftReducer(draft, action);
    };
    if (backdatedFiling || ordinaryReview)
      dispatch({ type: 'date', date: '2026-12-04' });
    const originalDate = draft.simulationDate;
    const filingDate =
      backdatedFiling ??
      (ordinaryReview === 'unusedDecision'
        ? '2026-12-20'
        : expired || stale
          ? '2026-10-01'
          : originalDate);
    const decisionDate = ordinaryReview
      ? '2026-12-18'
      : backdatedFiling
        ? '2026-11-20'
        : '2026-12-01';
    const update: FormKit['update'] = (patch) =>
      dispatch({ type: 'timeline', patch });
    type Control = {
      id?: string;
      children?: React.ReactNode;
      onClick?: () => void;
      onChange?: (event: {
        target: {
          value: string;
          valueAsNumber: number;
          checked: boolean;
          validity: { badInput: boolean };
        };
      }) => void;
    };
    const controls = new Map<string, Control>();
    let reviewedOn: string | undefined;
    const reviewState = vi.spyOn(React, 'useState');
    const render = (
      step: 'income' | 'benefits' | 'relationships' | 'date',
      locale: FormKit['locale'] = 'en',
    ) => {
      const active = activePersonDraft(draft);
      const errors = validateStep(active);
      const form = {
        t: (key: keyof typeof en) => t(key, locale),
        locale,
        p: punct(locale),
        draft,
        active,
        timeline: active.timeline,
        familyPartnerFiveYear: true,
        dispatch,
        update,
        errors,
        fieldProps: (id: string) => ({
          id,
          'aria-invalid': undefined,
          'aria-describedby': undefined,
        }),
        dateField: (id, label, value, onChange) => (
          <Field id={id} label={label} error={errors[id]}>
            <input
              id={id}
              value={value}
              onChange={(event) => onChange(event.target.value)}
            />
          </Field>
        ),
        amount: (value) => Number(value),
        remove: () => <></>,
      } satisfies Partial<FormKit> as unknown as FormKit;
      controls.clear();
      const collect = (node: React.ReactNode): React.ReactNode =>
        React.Children.map(node, (item) => {
          if (!React.isValidElement<Control>(item)) return item;
          if (item.type === DatedFields) return collect(DatedFields({ form }));
          if (item.type === FamilyMaintenanceFields) {
            reviewState.mockReturnValueOnce([
              reviewedOn,
              (next: unknown) => {
                reviewedOn = next as string;
              },
            ]);
            return collect(
              FamilyMaintenanceFields(
                item.props as Parameters<typeof FamilyMaintenanceFields>[0],
              ),
            );
          }
          if (item.props.id && item.props.onChange)
            controls.set(item.props.id, item.props);
          if (
            item.type === 'button' &&
            item.props.children === t('relationships.add', locale)
          )
            controls.set('add-relationship', item.props);
          return React.cloneElement(item, {}, collect(item.props.children));
        });
      function Probe() {
        const Step = {
          income: IncomeStep,
          benefits: BenefitsStep,
          relationships: RelationshipsStep,
          date: DateStep,
        }[step];
        return collect(Step({ form }));
      }
      return renderToStaticMarkup(
        <LocaleContext value={{ locale, setLocale: () => {} }}>
          <Probe />
        </LocaleContext>,
      );
    };
    const enter = (
      step: Parameters<typeof render>[0],
      id: string,
      value: string,
    ) => {
      render(step);
      const change = controls.get(id)?.onChange;
      expect(change, id).toBeDefined();
      change!({
        target: {
          value,
          valueAsNumber: Number(value),
          checked: value === 'yes',
          validity: { badInput: false },
        },
      });
    };
    const fill = (
      step: 'benefits' | 'date',
      decision = decisionDate,
      accommodation = 'yes',
    ) => {
      enter(step, `${prefix(step)}-decisionDate`, decision);
      for (const [field, value] of maintenanceAnswers)
        enter(
          step,
          `${prefix(step)}-${field}`,
          field === 'accommodation' ? accommodation : value,
        );
    };
    const financial = () =>
      (principal
        ? runPrincipalSimulation(draft, 'en')
        : runSimulation(draft, 'en')
      )?.byRuleSet['current-law-2026-11']?.rules.find(
        ({ id }) => id === 'CL-FAMILY-FINANCIAL',
      );
    try {
      dispatch({ type: 'step', step: 4 });
      enter('income', '2025-26-earnings', String(income));
      enter('income', '2025-26-partner', '');
      expect(validateStep(activePersonDraft(draft))).toEqual({});
      dispatch({ type: 'step', step: 5 });
      enter('benefits', 'partner-specified-benefit', 'yes');
      expect(
        render('benefits').includes('id="family-maintenance-weeklyNetIncome"'),
      ).toBe(!expired);
      if (ordinaryReview) {
        fill(
          'benefits',
          decisionDate,
          ordinaryReview === 'unknownAccommodation' ? '' : 'yes',
        );
      } else if (income === 40000) {
        expect(financial()?.status).toBe('PASS');
        enter('benefits', 'family-maintenance-accommodation', 'no');
      } else if (!expired) {
        fill('benefits');
        expect(financial()?.status).toBe(backdatedFiling ? 'UNKNOWN' : 'PASS');
        if (child) expect(financial()?.explanation).toContain('tax year');
      }
      expect(validateStep(activePersonDraft(draft))).toEqual({});
      dispatch({ type: 'step', step: 6 });
      if (child) {
        render('relationships');
        controls.get('add-relationship')!.onClick!();
        enter('relationships', 'relationship-1-type', 'CHILD');
        enter('relationships', 'relationship-1-status', 'OTHER');
        expect(financial()?.explanation).toContain('Income Support');
      }
      dispatch({ type: 'step', step: 7 });
      expect(validateStep(activePersonDraft(draft))).toEqual({});
      if (principal) dispatch({ type: 'principal-return', completed: true });
      dispatch({ type: 'step', step: 8 });
      const saved = person().familyMaintenance;
      const decisionId = `${prefix('date')}-decisionDate`;
      const decisionTooEarly = backdatedFiling && filingDate > decisionDate;
      const expectDecisionError = () => {
        for (const [locale, message] of [
          ['en', 'The decision date cannot be before the application date.'],
          ['zh-CN', '决定日不能早于递交日。'],
        ] as const) {
          const html = render('date', locale);
          expect(html).toContain(`id="${decisionId}-error"`);
          expect(html).toContain(`>${message}</p>`);
        }
        expect(validateStep(draft)).toEqual({
          [decisionId]: 'benefits.maintenance.decisionBeforeApplication',
        });
      };
      enter('date', 'simulationDate', filingDate);
      expect(person().familyMaintenance).toBe(saved);
      if (ordinaryReview) expect(validateStep(draft)).toEqual({});
      if (ordinaryReview === 'unusedDecision') {
        const shared = decodeDraft(encodeDraft(draft))!;
        expect(shared.timeline.familyMaintenance).toEqual(saved);
        expect(validateStep(shared)).toEqual({});
        expect(runSimulation(shared, 'en')).toEqual(runSimulation(draft, 'en'));
        const restoreDate = { type: 'date', date: originalDate } as const;
        expect(runSimulation(draftReducer(shared, restoreDate), 'en')).toEqual(
          runSimulation(draftReducer(draft, restoreDate), 'en'),
        );
      }
      if (decisionTooEarly) expectDecisionError();
      expect(
        render('date').includes(`id="${prefix('date')}-accommodation"`),
      ).toBe(expired || stale);
      if (expired || stale) {
        expect(financial()?.status).toBe('UNKNOWN');
        if (stale) {
          expect(render('date')).toContain(
            `The saved answers cover ${originalDate}`,
          );
          enter('date', `${prefix('date')}-accommodation`, 'yes');
          expect(person().familyMaintenance).toMatchObject({
            applicationDate: filingDate,
            decisionDate,
            weeklyNetIncome: 250,
            evidence: undefined,
            accommodation: true,
          });
          expect(financial()?.status).toBe(ordinaryReview ? 'PASS' : 'UNKNOWN');
          if (!ordinaryReview)
            enter('date', `${prefix('date')}-evidence`, 'yes');
          if (decisionTooEarly) {
            expectDecisionError();
            expect(financial()?.status).toBe('UNKNOWN');
            fill('date', filingDate);
          }
        } else {
          enter('date', 'family-maintenance-decisionDate', '2026-09-30');
          expectDecisionError();
          fill('date');
        }
        expect(render('date')).toContain(
          `These answers cover the application on ${filingDate}`,
        );
      }
      expect(person().familyMaintenance?.applicationDate).toBe(filingDate);
      expect(validateStep(activePersonDraft(draft))).toEqual({});
      expect(financial()?.status).toBe(expected);
      if (ordinaryReview) {
        expect(person().familyMaintenance?.decisionDate).toBe(decisionDate);
        const completed = { ...draft, completed: true };
        const shared = decodeDraft(encodeDraft(completed))!;
        expect(shared.timeline.familyMaintenance).toEqual({
          applicationDate: filingDate,
          ...(ordinaryReview === 'unusedDecision'
            ? { accommodation: true }
            : { evidence: true }),
        });
        expect(validateStep(shared)).toEqual({});
        for (const locale of ['en', 'zh-CN'] as const) {
          const assessed = runSimulation(completed, locale);
          expect(runSimulation(shared, locale)).toEqual(assessed);
          const currentLaw = assessed.byRuleSet['current-law-2026-11'];
          if (ordinaryReview === 'unknownAccommodation') {
            expect(currentLaw?.outcome).not.toBe('LIKELY_ELIGIBLE');
          } else {
            expect(currentLaw?.outcome).toBe('LIKELY_ELIGIBLE');
          }
        }
      }
      if (principal) {
        expect(draft.principalCompleted).toBe(true);
        expect(draft.timeline.familyMaintenance).toBeUndefined();
      }
    } finally {
      reviewState.mockRestore();
    }
  },
);

test.each([
  { basis: 'income', earnings: 40000, benefitsVisible: true },
  {
    basis: 'savings',
    savings: 50000,
    benefitsVisible: true,
    date: '2026-12-05',
  },
  { basis: 'maintenance', earnings: 10000, benefitsVisible: true },
  {
    basis: 'entered route',
    earnings: 40000,
    benefitsVisible: false,
    date: '2026-10-01',
  },
  { basis: 'expired route', earnings: 40000, benefitsVisible: false },
])(
  'submitting untouched maintenance questions and reopening results with $basis',
  ({ basis, earnings, savings, benefitsVisible, date }) => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 4, 12));
    const originalDate = '2026-12-04';
    let draft = createDraft();
    const initial = currentLawDraft({
      ...episodes[1],
      validFrom: '2021-10-01',
      validTo: benefitsVisible ? episodes[1].validTo : '2026-10-02',
    });
    draft = {
      ...draft,
      step: 4,
      screening: initial.screening,
      timeline: {
        ...initial.timeline,
        incomeYears: draft.timeline.incomeYears,
      },
    };
    const saved = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => saved.set(key, value),
    });
    const reducer = vi.spyOn(React, 'useReducer').mockImplementation(() => [
      draft,
      (action?: unknown) => {
        draft = draftReducer(
          draft,
          action as Parameters<typeof draftReducer>[1],
        );
      },
    ]);
    let form: FormKit;
    type Input = React.InputHTMLAttributes<HTMLInputElement>;
    const inputs = new Map<string, Input>();
    const collectInputs = (node: React.ReactNode) =>
      React.Children.forEach(node, (child) => {
        if (!React.isValidElement<Input>(child)) return;
        if (child.type === 'input' && child.props.id)
          inputs.set(child.props.id, child.props);
        collectInputs(child.props.children);
      });
    const steps: Partial<Record<number, typeof IncomeStep>> = {
      4: IncomeStep,
      5: BenefitsStep,
      8: DateStep,
    };
    function Probe() {
      form = useFormKit();
      const Step = steps[form.active.step];
      const contents = Step?.({ form });
      collectInputs(contents);
      return contents;
    }
    const render = () => {
      inputs.clear();
      return renderToStaticMarkup(
        <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
          <Probe />
        </LocaleContext>,
      );
    };
    const enter = (id: string, value: string, checked = false) => {
      render();
      inputs.get(id)!.onChange!({
        target: { value, checked, validity: { badInput: false } },
      } as React.ChangeEvent<HTMLInputElement>);
    };
    const submit = (step: number) => {
      render();
      expect(form.active.step).toBe(step);
      form.submit({ preventDefault: vi.fn() } as unknown as React.FormEvent);
    };
    const onlyDate = (applicationDate: string) => ({ applicationDate });
    const rules = (input: questionnaire.Draft, locale: engine.Locale) =>
      runSimulation(input, locale).byRuleSet['current-law-2026-11'];
    const accommodationControl = 'id="family-maintenance-accommodation"';
    try {
      expect(draft.simulationDate).toBe(originalDate);
      if (earnings !== undefined) enter('2025-26-earnings', String(earnings));
      if (savings !== undefined) enter('cash-savings', String(savings));
      submit(4);
      enter('partner-specified-benefit', '', true);
      expect(render().includes(accommodationControl)).toBe(benefitsVisible);
      expect(draft.timeline.familyMaintenance).toBeUndefined();
      if (basis === 'income')
        expect(rules(draft, 'en')?.outcome).toBe('LIKELY_ELIGIBLE');
      submit(5);
      expect(draft.timeline.familyMaintenance).toEqual(
        benefitsVisible ? onlyDate(originalDate) : undefined,
      );
      submit(6);
      submit(7);
      if (date) enter('simulationDate', date);
      expect(render().includes(accommodationControl)).toBe(date !== undefined);
      submit(8);

      const stored = draftStorage().draft!;
      const binding = benefitsVisible ? originalDate : date;
      const expected = binding ? onlyDate(binding) : undefined;
      expect(stored.completed).toBe(true);
      expect(stored.timeline.familyMaintenance).toEqual(expected);
      const link = encodeDraft(stored);
      const shared = decodeDraft(link)!;
      expect(shared.timeline.familyMaintenance).toEqual(expected);
      for (const locale of ['en', 'zh-CN'] as const) {
        const local = rules(stored, locale);
        expect(rules(shared, locale)).toEqual(local);
        expect(readPageResult(ukModule, locale, link).result).toEqual(
          ukModule.run(stored, locale),
        );
        if (basis !== 'expired route') {
          expect(
            local?.rules.find(({ id }) => id === 'CL-FAMILY-FINANCIAL'),
          ).toMatchObject({ status: 'UNKNOWN' });
          expect(local?.outcome).toBe('POTENTIALLY_ELIGIBLE');
        }
        if (benefitsVisible && date) {
          const back = { type: 'date', date: originalDate } as const;
          expect(rules(draftReducer(shared, back), locale)).toEqual(
            rules(draftReducer(stored, back), locale),
          );
        }
      }
    } finally {
      reducer.mockRestore();
      vi.unstubAllGlobals();
      vi.useRealTimers();
    }
  },
);

test('savings questionnaire validation accepts omitted or non-negative integers', () => {
  const draft = { ...currentLawDraft(episodes[1]), step: 4 };
  for (const cashSavings of [undefined, 0, 25000]) {
    draft.timeline.cashSavings = cashSavings;
    expect(validateStep(draft)).toEqual({});
  }
  for (const cashSavings of [-1, 0.5, NaN, Infinity]) {
    draft.timeline.cashSavings = cashSavings;
    expect(validateStep(draft)).toEqual({ 'cash-savings': 'error.savings' });
  }
});

test.each([false, true])(
  'financial control changes omit invalid savings and unchecked benefits, principal = %s',
  (principal) => {
    let draft = currentLawDraft(episodes[1]);
    if (principal) {
      draft = draftReducer(draft, { type: 'principal-start' });
      draft = draftReducer(draft, {
        type: 'timeline',
        patch: currentLawDraft(episodes[1]).timeline,
      });
    }
    const dispatch = (action: Parameters<typeof draftReducer>[1]) => {
      draft = draftReducer(draft, action);
    };
    let errors: questionnaire.Errors = {};
    const reducer = vi
      .spyOn(React, 'useReducer')
      .mockImplementation(() => [
        draft,
        (action?: unknown) =>
          dispatch(action as Parameters<typeof draftReducer>[1]),
      ]);
    const state = vi.spyOn(React, 'useState');
    let input: React.InputHTMLAttributes<HTMLInputElement>;
    const capture = (node: React.ReactNode) => {
      React.Children.forEach(node, (child) => {
        if (
          !React.isValidElement<{ children?: React.ReactNode; id?: string }>(
            child,
          )
        )
          return;
        if (
          child.type === 'input' &&
          ['cash-savings', 'partner-specified-benefit'].includes(
            child.props.id ?? '',
          )
        )
          input = child.props;
        // Questionnaire steps are hook-free components: expand them in place.
        if (
          typeof child.type === 'function' &&
          child.type.name.endsWith('Step')
        )
          capture(
            (child.type as (props: object) => React.ReactNode)(child.props),
          );
        capture(child.props.children);
      });
    };
    const render = () => {
      state
        .mockReturnValueOnce([true, vi.fn()])
        .mockReturnValueOnce([true, vi.fn()])
        .mockReturnValueOnce([
          errors,
          (update: unknown) => {
            const next = update as React.SetStateAction<questionnaire.Errors>;
            errors = typeof next === 'function' ? next(errors) : next;
          },
        ]);
      function Probe() {
        const page = SimulatePage();
        capture(page);
        return page;
      }
      return renderToStaticMarkup(
        <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
          <Probe />
        </LocaleContext>,
      );
    };
    try {
      dispatch({ type: 'step', step: 4 });
      for (const [value, badInput, expected] of [
        ['25000', false, 25000],
        ['-1', false, undefined],
        ['0.5', false, undefined],
        ['', true, undefined],
        ['', false, undefined],
        ['0', false, 0],
      ] as const) {
        render();
        input!.onChange!({
          target: { value, validity: { badInput } },
        } as React.ChangeEvent<HTMLInputElement>);
        expect(activePersonDraft(draft).timeline.cashSavings).toBe(expected);
        const invalid = badInput || (value !== '' && expected === undefined);
        expect(errors['cash-savings']).toBe(
          invalid ? 'error.savings' : undefined,
        );
        const html = render();
        expect(html.includes('id="cash-savings-error"')).toBe(invalid);
        expect(html).not.toMatch(/[\u3400-\u9fff]/);
      }
      dispatch({ type: 'step', step: 5 });
      for (const checked of [true, false]) {
        render();
        input!.onChange!({
          target: { checked },
        } as React.ChangeEvent<HTMLInputElement>);
        expect(activePersonDraft(draft).timeline.partnerSpecifiedBenefit).toBe(
          checked ? true : undefined,
        );
      }
    } finally {
      reducer.mockRestore();
      state.mockRestore();
    }
  },
);

test('unspecified Global Talent and family permission inputs leave that route open', () => {
  const [talent, family] = episodes.slice(0, 2).map(
    (episode) =>
      runSimulation(
        currentLawDraft({
          ...episode,
          globalTalentEndorsement: undefined,
          globalTalentCriteria: undefined,
          familyPermission: undefined,
        }),
      ).byRuleSet['current-law-2026-11']!,
  );
  const status = ({ rules }: typeof talent, id: string) =>
    rules.find((rule) => rule.id === id)?.status;
  // Complete at the shortest, three years: only that answer is missing.
  expect(talent.outcome).toBe('INSUFFICIENT_INFORMATION');
  expect(status(talent, 'CL-GT-RESIDENCE')).toBe('UNKNOWN');
  // Not by any period yet: the date is by Long Residence.
  expect(family).toMatchObject({
    outcome: 'LIKELY_NOT_ELIGIBLE',
    earliestDate: '2034-10-07',
    decidedBy: ['CL-ENGLISH', 'CL-KOL', 'CL-LR-RESIDENCE-10Y'],
  });
  expect(status(family, 'CL-FAMILY-RESIDENCE')).toBe('UNKNOWN');
});

test('HK adult dependant relative reaches the engine with the principal and renders English rules', () => {
  let draft = currentLawDraft({ ...episodes[2], role: 'DEPENDANT' });
  draft = draftReducer(draft, {
    type: 'episode',
    index: 0,
    patch: { dependantOf: 'RELATIVE' },
  });
  expect(needsPrincipal(draft)).toBe(true);
  draft = draftReducer(draft, { type: 'principal-start' });
  draft = draftReducer(draft, {
    type: 'timeline',
    patch: currentLawDraft(episodes[2]).timeline,
  });
  draft = draftReducer(draft, { type: 'principal-return', completed: true });
  const evaluate = vi.spyOn(engine, 'evaluate');
  try {
    const result = runSimulation(draft, 'en');
    expect(evaluate).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        timeline: expect.objectContaining({
          episodes: [expect.objectContaining({ dependantOf: 'RELATIVE' })],
        }),
        principal: expect.objectContaining({ episodes: [episodes[2]] }),
      }),
    );
    const current = result.byRuleSet['current-law-2026-11']!;
    // SRC-020 HK 59.1(a), HK 62.1(b): both applicants have completed the qualifying period.
    expect(current.outcome).toBe('LIKELY_ELIGIBLE');
    expect(
      current.rules.find((rule) => rule.id === 'CL-HKBNO-DEPENDANT'),
    ).toMatchObject({
      status: 'PASS',
      explanation: expect.stringContaining('HK 59.1(a)'),
    });
    const html = renderToStaticMarkup(
      <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
        <ResultView result={result} draft={draft} />
      </LocaleContext>,
    );
    expect(html).toContain('adult dependant relative');
    expect(html).not.toMatch(/[\u3400-\u9fff]/);
  } finally {
    evaluate.mockRestore();
  }
});

test.each([false, true])(
  'leaving HK clears only RELATIVE on the edited episode, principal = %s',
  (principal) => {
    for (const dependantOf of ['RELATIVE', 'PARTNER', 'PARENT'] as const) {
      const episode = {
        ...episodes[2],
        role: 'DEPENDANT' as const,
        dependantOf,
      };
      let draft = currentLawDraft(episode);
      if (principal) {
        draft = draftReducer(draft, { type: 'principal-start' });
        draft = draftReducer(draft, {
          type: 'timeline',
          patch: currentLawDraft(episode).timeline,
        });
      }
      activePersonDraft(draft).timeline.episodes.push({ ...episode });
      const unchanged = draftReducer(draft, {
        type: 'episode',
        index: 0,
        patch: { validTo: '2036-11-04' },
      });
      expect(
        activePersonDraft(unchanged).timeline.episodes[0].dependantOf,
      ).toBe(dependantOf);
      const changed = draftReducer(draft, {
        type: 'episode',
        index: 0,
        patch: { route: 'GLOBAL_TALENT' },
      });
      const expected = dependantOf === 'RELATIVE' ? undefined : dependantOf;
      expect(activePersonDraft(changed).timeline.episodes[0].dependantOf).toBe(
        expected,
      );
      expect(activePersonDraft(changed).timeline.episodes[1]).toEqual(episode);
      expect(principal ? changed.timeline : changed.principal).toEqual(
        principal ? draft.timeline : draft.principal,
      );
      const returned = draftReducer(changed, {
        type: 'episode',
        index: 0,
        patch: { route: 'HONG_KONG_BNO' },
      });
      expect(activePersonDraft(returned).timeline.episodes[0].dependantOf).toBe(
        expected,
      );
      const main = draftReducer(draft, {
        type: 'episode',
        index: 0,
        patch: { role: 'MAIN' },
      });
      expect(
        activePersonDraft(main).timeline.episodes[0].dependantOf,
      ).toBeUndefined();
      expect(activePersonDraft(draft).timeline.episodes[0]).toEqual(episode);
    }
  },
);

test.each([false, true])(
  'changing route or role clears route inputs only on the edited episode, principal = %s',
  (principal) => {
    for (const episode of [
      episodes[0],
      episodes[1],
      episodes[3],
      episodes[4],
    ]) {
      let draft = currentLawDraft(episode);
      draft.timeline.episodes.push({ ...episode });
      if (principal) {
        draft = draftReducer(draft, { type: 'principal-start' });
        draft = draftReducer(draft, {
          type: 'timeline',
          patch: currentLawDraft(episode).timeline,
        });
        draft.principal!.episodes.push({ ...episode });
      }
      const before = activePersonDraft(draft).timeline.episodes;
      const updated = draftReducer(draft, {
        type: 'episode',
        index: 0,
        patch: { validTo: '2036-11-04' },
      });
      expect(activePersonDraft(updated).timeline.episodes[0]).toEqual({
        ...episode,
        validTo: '2036-11-04',
      });
      for (const patch of [
        { route: 'HONG_KONG_BNO' },
        { role: 'DEPENDANT' },
      ] as const) {
        const changed = draftReducer(draft, {
          type: 'episode',
          index: 0,
          patch,
        });
        const after = activePersonDraft(changed).timeline.episodes;
        expect(after[0]).toMatchObject(patch);
        expect(after[0].globalTalentEndorsement).toBeUndefined();
        expect(after[0].globalTalentCriteria).toBeUndefined();
        expect(after[0].familyPermission).toBeUndefined();
        expect(after[0].innovatorSettlementCriteria).toBeUndefined();
        expect(after[0].innovatorSettlementEndorser).toBeUndefined();
        expect(after[0].privateLifeRoute).toBeUndefined();
        expect(after[1]).toEqual(before[1]);
        expect(principal ? changed.timeline : changed.principal).toEqual(
          principal ? draft.timeline : draft.principal,
        );
        expect(activePersonDraft(draft).timeline.episodes).toEqual(before);
        const returned = draftReducer(changed, {
          type: 'episode',
          index: 0,
          patch: { route: episode.route, role: episode.role },
        });
        const evaluate = vi.spyOn(engine, 'evaluate');
        try {
          runSimulation(returned);
          const sent =
            evaluate.mock.lastCall![0][principal ? 'principal' : 'timeline']!
              .episodes[0];
          expect(sent.globalTalentEndorsement).toBeUndefined();
          expect(sent.globalTalentCriteria).toBeUndefined();
          expect(sent.familyPermission).toBeUndefined();
          expect(sent.innovatorSettlementCriteria).toBeUndefined();
          expect(sent.innovatorSettlementEndorser).toBeUndefined();
          expect(sent.privateLifeRoute).toBeUndefined();
        } finally {
          evaluate.mockRestore();
        }
      }
    }
  },
);

test.each(['zh-CN', 'en'] as const)(
  'route inputs and hints render only for applicable main applicants in %s',
  (locale) => {
    const cases: engine.ImmigrationEpisode[] = [
      ...episodes,
      { ...episodes[2], route: 'SKILLED_WORKER', role: 'DEPENDANT' },
      ...([undefined, []] as const).map((criteria) => ({
        ...episodes[3],
        innovatorSettlementCriteria: criteria === undefined ? undefined : [],
      })),
      ...(['RESEARCH_BODY', 'TECH_NATION', 'PRIZE', undefined] as const).map(
        (globalTalentEndorsement) => ({
          ...episodes[0],
          globalTalentEndorsement,
        }),
      ),
      ...(['PARTNER_TEN_YEAR', 'PARENT', undefined] as const).map(
        (familyPermission) => ({ ...episodes[1], familyPermission }),
      ),
      ...episodes.map((episode) => ({
        ...episode,
        role: 'DEPENDANT' as const,
      })),
    ];
    for (const episode of cases) {
      const draft = { ...currentLawDraft(episode), step: 2 };
      const create = vi
        .spyOn(questionnaire, 'createDraft')
        .mockReturnValue(draft);
      // Server rendering does not run the effect that marks the questionnaire ready.
      const state = vi
        .spyOn(React, 'useState')
        .mockReturnValueOnce([true, vi.fn()]);
      try {
        const html = renderToStaticMarkup(
          <LocaleContext value={{ locale, setLocale: () => {} }}>
            <SimulatePage />
          </LocaleContext>,
        );
        const talent =
          episode.route === 'GLOBAL_TALENT' && episode.role === 'MAIN';
        const family =
          episode.route === 'FAMILY_PARTNER_OR_PARENT' &&
          episode.role === 'MAIN';
        expect(html.includes('id="episode-0-endorsement"')).toBe(talent);
        expect(html.includes('id="episode-0-criteria"')).toBe(
          talent &&
            (episode.globalTalentEndorsement === 'ARTS_COUNCIL_ENGLAND' ||
              episode.globalTalentEndorsement === 'TECH_NATION'),
        );
        expect(html.includes('id="episode-0-familyPermission"')).toBe(family);
        const relative =
          episode.route === 'HONG_KONG_BNO' && episode.role === 'DEPENDANT';
        expect(html.includes('<option value="RELATIVE">')).toBe(relative);
        if (relative)
          expect(html).toContain(t('episodes.relativeDependant', locale));
        const innovator =
          episode.route === 'INNOVATOR_FOUNDER' && episode.role === 'MAIN';
        expect(html.includes('id="episode-0-settlement-endorser"')).toBe(
          innovator,
        );
        if (innovator) {
          expect(html).toContain(
            t('episodes.innovatorSettlementEndorser', locale),
          );
          expect(html).toContain(
            t('episodes.innovatorSettlementEndorserHint', locale),
          );
          expect(html).toContain(
            t('episodes.innovatorEndorser.LEGACY_DIFFERENT', locale),
          );
        }
        expect(html.includes('id="episode-0-innovator-unknown"')).toBe(
          innovator,
        );
        expect(
          (html.match(/id="episode-0-innovator-(?!unknown)/g) ?? []).length,
        ).toBe(
          innovator && episode.innovatorSettlementCriteria !== undefined
            ? 7
            : 0,
        );
        expect(html.includes('id="episode-0-privateLifeRoute"')).toBe(
          episode.route === 'FAMILY_AND_PRIVATE_LIFE' &&
            episode.role === 'MAIN',
        );
        expect(html.includes(t('episodes.familyPermissionHint', locale))).toBe(
          family &&
            (episode.familyPermission === 'PARTNER_FIVE_YEAR' ||
              episode.familyPermission === 'PARTNER_TEN_YEAR'),
        );
        if (talent)
          expect(html).toContain(
            t('episodes.globalTalentEndorsementHint', locale),
          );
        if (locale === 'en') expect(html).not.toMatch(/[\u3400-\u9fff]/);
      } finally {
        create.mockRestore();
        state.mockRestore();
      }
    }
  },
);

test.each([false, true])(
  'extension inputs preserve none, unknown and revoked states in engine requests, principal = %s',
  (principal) => {
    let draft = currentLawDraft(episodes[3]);
    if (principal) {
      draft = draftReducer(draft, { type: 'principal-start' });
      draft = draftReducer(draft, {
        type: 'timeline',
        patch: currentLawDraft(episodes[3]).timeline,
      });
    }
    const evaluate = vi.spyOn(engine, 'evaluate');
    try {
      for (const criteria of [[], undefined] as const) {
        draft = draftReducer(draft, {
          type: 'episode',
          index: 0,
          patch: {
            innovatorSettlementCriteria:
              criteria === undefined ? undefined : [],
          },
        });
        runSimulation(draft);
        const sent =
          evaluate.mock.lastCall![0][principal ? 'principal' : 'timeline']!;
        expect(sent.episodes[0].innovatorSettlementCriteria).toEqual(criteria);
        const result = principal
          ? runPrincipalSimulation(draft)!
          : runSimulation(draft);
        expect(
          result.byRuleSet['current-law-2026-11']?.rules.find(
            (rule) => rule.id === 'CL-INNOVATOR-ENDORSEMENT',
          )?.status,
        ).toBe(criteria === undefined ? 'UNKNOWN' : 'FAIL');
      }
      draft = draftReducer(draft, {
        type: 'timeline',
        patch: { episodes: [episodes[5]] },
      });
      for (const revoked of [undefined, true, undefined]) {
        draft = draftReducer(draft, {
          type: 'timeline',
          patch: { protectionStatusRevoked: revoked },
        });
        runSimulation(draft);
        expect(
          evaluate.mock.lastCall![0][principal ? 'principal' : 'timeline']!
            .protectionStatusRevoked,
        ).toBe(revoked);
        const result = principal
          ? runPrincipalSimulation(draft)!
          : runSimulation(draft);
        const current = result.byRuleSet['current-law-2026-11']!;
        expect(
          current.rules.find((rule) => rule.id === 'CL-PROTECTION-STATUS')
            ?.status,
        ).toBe(revoked ? 'FAIL' : 'PASS');
        if (revoked) expect(current.pathwayYears).not.toBe(5);
        else expect(current.pathwayYears).toBe(5);
      }
    } finally {
      evaluate.mockRestore();
    }
  },
);

test('unspecified Private Life permission remains insufficient information', () => {
  const draft = currentLawDraft({
    ...episodes[4],
    privateLifeRoute: undefined,
  });
  expect(runSimulation(draft).byRuleSet['current-law-2026-11']?.outcome).toBe(
    'INSUFFICIENT_INFORMATION',
  );
});

test.each(['zh-CN', 'en'] as const)(
  'A3#14: revocation input follows the current or last protection grant in %s',
  (locale) => {
    for (const route of [
      'CORE_PROTECTION',
      'PROTECTION_WORK_AND_STUDY',
      'SAFE_AND_LEGAL',
      'LEGACY_SAFE_AND_LEGAL',
      'UK_ANCESTRY',
    ] as const) {
      for (const role of ['MAIN', 'DEPENDANT'] as const) {
        for (const grant of ['CURRENT', 'EXPIRED', 'REPLACED'] as const) {
          const draft = currentLawDraft({
            ...episodes[5],
            route,
            role,
            validTo: grant === 'CURRENT' ? '2035-11-04' : '2025-11-04',
          });
          if (grant === 'REPLACED') {
            draft.timeline.episodes.push({
              route: 'GRADUATE',
              role: 'MAIN',
              validFrom: '2025-11-05',
              validTo: '2027-11-05',
            });
          }
          draft.step = 5;
          const create = vi
            .spyOn(questionnaire, 'createDraft')
            .mockReturnValue(draft);
          const state = vi
            .spyOn(React, 'useState')
            .mockReturnValueOnce([true, vi.fn()]);
          try {
            const html = renderToStaticMarkup(
              <LocaleContext value={{ locale, setLocale: () => {} }}>
                <SimulatePage />
              </LocaleContext>,
            );
            expect(html.includes('id="protection-status-revoked"')).toBe(
              grant !== 'REPLACED' &&
                role === 'MAIN' &&
                route !== 'UK_ANCESTRY',
            );
            if (locale === 'en') expect(html).not.toMatch(/[\u3400-\u9fff]/);
          } finally {
            create.mockRestore();
            state.mockRestore();
          }
        }
      }
    }
  },
);
