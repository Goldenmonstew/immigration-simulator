import { policyChangelog } from '@uk-immigration/policy-data';
import { fixtures } from '@uk-immigration/policy-data/fixtures';
import { describe, expect, test } from 'vitest';
import { adaptUkResult, type CountryResult } from '../src/country-result';
import { evaluate } from '../src/evaluate';
import { runRule } from '../src/rule';
import { RULES } from '../src/rules';
import type { Locale, RuleOutcome, SimulationResult } from '../src/types';
import { goldenCases } from './golden/cases';
import { expectSameFigures, SAMPLES, SIMULATION_DATE } from './helpers';

// Review changes to the default-locale results against the engine fixtures.
test.each(fixtures.map((f) => [f.id, f]))(
  '%s default-locale output is unchanged',
  (_, fixture) => {
    expect(
      JSON.stringify(evaluate(fixture.request), null, 2),
      'UK default-locale engine baseline changed. Review the difference and run pnpm baselines:update.',
    ).toMatchSnapshot();
  },
);

// CJK punctuation, ideographs and full-width forms.
const CJK = /[\u3000-\u303f\u4e00-\u9fff\uff00-\uffef]/;

function expectEnglish(text: string | undefined) {
  expect(text).toBeTruthy();
  expect(text).not.toMatch(CJK);
}

function expectEnglishOutcome(r: RuleOutcome) {
  expectEnglish(r.title);
  expectEnglish(r.explanation);
  for (const a of r.assumptions ?? []) expectEnglish(a);
}

function expectEnglishResult(result: SimulationResult) {
  for (const assessment of Object.values(result.byRuleSet)) {
    assessment.rules.forEach(expectEnglishOutcome);
    assessment.assumptions.forEach(expectEnglish);
  }
  if (result.shortCircuit) expectEnglish(result.shortCircuit.message);
}

const RULE_LIST = Object.values(RULES).flat();

// Ids, statuses, kinds, fees and dates do not depend on the language.
const shape = ({ columns }: CountryResult) =>
  columns.map(({ pathways }) =>
    pathways.map((p) => [
      p.id,
      p.status,
      p.earliestDate,
      p.checks.map((c) => [c.id, c.status, c.kind, c.fee]),
    ]),
  );

test.each([...goldenCases, ...fixtures].map((c) => [c.id, c.request]))(
  '%s has the same structure, dates and figures in both locales',
  (_, request) => {
    const run = (locale: Locale) =>
      adaptUkResult(evaluate({ ...request, locale }), locale);
    const [zh, en] = [run('zh-CN'), run('en')];
    expect(shape(en)).toEqual(shape(zh));
    expectSameFigures(zh, en);
  },
);

describe("locale: 'en'", () => {
  test.each(fixtures.map((f) => [f.id, f]))('%s', (_, fixture) => {
    expectEnglishResult(evaluate({ ...fixture.request, locale: 'en' }));
  });

  test.each(Object.entries(SAMPLES))('sample %s', (_, sample) => {
    const ctx = { timeline: sample, simulationDate: SIMULATION_DATE };
    for (const rule of RULE_LIST) {
      expectEnglishOutcome(runRule(rule, { ...ctx, locale: 'en' }));
    }
    expectEnglishResult(evaluate({ ...ctx, locale: 'en' }));
  });

  // Both titles take their numbers from the same parameters, so a parameter
  // change cannot leave one language behind.
  test.each(RULE_LIST.map((r) => [r.meta.id, r]))(
    '%s has an English title with the same numbers',
    (_, rule) => {
      expectEnglish(rule.meta.titleEn);
      const numbers = (title: string) => title.match(/\d+/g)?.sort();
      expect(numbers(rule.meta.titleEn!)).toEqual(numbers(rule.meta.title));
    },
  );

  test.each(policyChangelog.map((c) => [c.date, c]))(
    'changelog %s has English title and summary',
    (_, change) => {
      expectEnglish(change.titleEn);
      expectEnglish(change.summaryEn);
    },
  );
});
