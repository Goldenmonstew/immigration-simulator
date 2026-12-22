import type { Locale } from '@uk-immigration/engine';
import { spain2026_11, spainFull2026_11 } from '@uk-immigration/policy-data';
import { t, type TranslationKey } from '../i18n';
import {
  spainFromYear,
  spainParameterLabels,
  spainYearLabel,
  spainYearlyAmounts,
} from '../i18n/countries/spain-module';
import {
  withPolicySources,
  type PolicyParameterValue,
  type PolicyRuleSet,
} from './policy';
import { spainRules } from './spain-policy-rules';

function title(key: TranslationKey) {
  return { 'zh-CN': t(key), en: t(key, 'en') };
}

const full = spainFull2026_11;
const values = { ...spain2026_11.values, ...full.values };
const set: PolicyRuleSet = {
  id: full.ruleSetId,
  title: title('es.policy.title'),
  kind: 'LAW',
  status: 'CURRENT_LAW',
  sources: [
    { srcId: 'SRC-083', locator: 'arts. 176–203' },
    { srcId: 'SRC-084', locator: 'arts. 15, 20–24' },
    { srcId: 'SRC-320', locator: 'arts. 30 bis, 32–33, 41, 45–47' },
    { srcId: 'SRC-327', locator: 'arts. 1–3, 7–15' },
  ],
};

export const spainPathways = [
  { id: 'ES-NATIONALITY', target: 'N', title: title('es.target.N') },
  { id: 'ES-LONG-TERM', target: 'L', title: title('es.target.L') },
  { id: 'ES-LONG-TERM-EU', target: 'E', title: title('es.target.E') },
  { id: 'ES-M', target: 'M', title: title('es.target.M') },
  { id: 'ES-F', target: 'F', title: title('es.target.F') },
  { id: 'ES-R-N', target: 'R-N', title: title('es.target.R-N') },
  { id: 'ES-R-E', target: 'R-E', title: title('es.target.R-E') },
  { id: 'ES-U', target: 'U', title: title('es.target.U') },
] as const;

// Nested fields and the DELE-exempt country codes are shown by name.
function displayParameter(
  name: string,
  locale: Locale,
): PolicyParameterValue | undefined {
  if (name === 'nationalityDeleExemptCountries')
    return full.values.nationalityDeleExemptCountries.value.map((code) =>
      t(`es.option.${code}` as TranslationKey, locale),
    );
  const say = ([zh, en]: readonly [string, string]) =>
    locale === 'en' ? en : zh;
  const amount = spainYearlyAmounts[name];
  if (amount)
    return Object.entries(
      values[name as keyof typeof values].value as Record<string, number>,
    ).map(([year, euros]) => ({
      [say(spainYearLabel)]: year,
      [say(amount)]: euros,
    }));
  const labels = spainParameterLabels[name];
  if (!labels) return undefined;
  type Row = Record<string, number>;
  const value = values[name as keyof typeof values].value as Row | Row[];
  const show = (row: Row) =>
    Object.fromEntries(
      Object.entries(labels).map(([key, label]) => [say(label), row[key]]),
    );
  if (!Array.isArray(value)) return show(value);
  // The retirement table: its last row has no end.
  return value.map((row, i) => ({
    ...show(row),
    [say(labels.year)]:
      i < value.length - 1
        ? String(row.year)
        : say(spainFromYear).replace('{year}', String(row.year)),
  }));
}

export const spainPolicy = withPolicySources({
  ruleSets: [set],
  displayedRuleSets: [set],
  pathways: spainPathways.map(({ id, title }) => ({ id, title })),
  parameters: { [set.id]: { ...full, values } },
  rules: { [set.id]: spainRules },
  displayParameter,
  changelog: [
    {
      date: full.values.nationalityFrenchTreatyFrom.value,
      title: t('es.policy.frenchChange'),
      titleEn: t('es.policy.frenchChange', 'en'),
      summary: t('es.policy.frenchSummary'),
      summaryEn: t('es.policy.frenchSummary', 'en'),
      sources: full.values.nationalityFrenchTreatyFrom.sources,
    },
    {
      date: full.values.residenceLawFrom.value,
      title: t('es.policy.regulationChange'),
      titleEn: t('es.policy.regulationChange', 'en'),
      summary: t('es.policy.regulationSummary'),
      summaryEn: t('es.policy.regulationSummary', 'en'),
      sources: full.values.residenceLawFrom.sources,
    },
    {
      date: full.values.feeScheduleFrom.value,
      title: t('es.policy.feeChange'),
      titleEn: t('es.policy.feeChange', 'en'),
      summary: t('es.policy.feeSummary'),
      summaryEn: t('es.policy.feeSummary', 'en'),
      sources: full.values.feeScheduleFrom.sources,
    },
    {
      date: full.values.temporaryProtectionLongTermFrom.value,
      title: t('es.policy.temporaryProtectionChange'),
      titleEn: t('es.policy.temporaryProtectionChange', 'en'),
      summary: t('es.policy.temporaryProtectionSummary'),
      summaryEn: t('es.policy.temporaryProtectionSummary', 'en'),
      sources: [
        ...full.values.temporaryProtectionLongTermFrom.sources,
        { srcId: 'SRC-331', locator: 'Directiva 2003/109/CE art. 3.2.b' },
      ],
    },
    {
      date: full.values.amounts2027From.value,
      title: t('es.policy.amounts2027Change'),
      titleEn: t('es.policy.amounts2027Change', 'en'),
      summary: t('es.policy.amounts2027Summary'),
      summaryEn: t('es.policy.amounts2027Summary', 'en'),
      sources: [
        ...full.values.amounts2027From.sources,
        { srcId: 'SRC-326', locator: 'Ley 31/2022 DA 90.a–c' },
        ...full.values.retirementTable.sources,
      ],
    },
  ],
});
