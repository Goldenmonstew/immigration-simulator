import {
  japan2026_11,
  japanFamilyStay2027_04,
  japanFull2026_11,
  japanRevocation2027_04,
} from '@uk-immigration/policy-data/japan';
import { t, type TranslationKey } from '../i18n';
import {
  prRouteFields,
  natRouteFields,
  travelRouteFields,
} from './japan-fields';
import { japanRevocationRules, japanRules } from './japan-policy-rules';
import { withPolicySources, type PolicyRuleSet } from './policy';

function title(key: TranslationKey) {
  return { 'zh-CN': t(key), en: t(key, 'en') };
}

const time = japan2026_11.values;
const full = japanFull2026_11;
const set: PolicyRuleSet = {
  id: full.ruleSetId,
  title: title('jp.policy.title'),
  kind: 'LAW',
  status: 'CURRENT_LAW',
  sources: [
    { srcId: 'SRC-110', locator: '第22条、第26条、第26条の2、第61条の2の15' },
    { srcId: 'SRC-111', locator: '第5–10条' },
    ...time.prStayYears.sources,
  ],
};

const revocation = japanRevocation2027_04;
const reformSet: PolicyRuleSet = {
  id: revocation.ruleSetId,
  title: title('jp.policy.revocationTitle'),
  kind: 'LAW',
  status: 'IN_FORCE_FUTURE_VERSION',
  effectiveFrom: revocation.values.effectiveFrom.value,
  effectiveFromStatus: title('jp.policy.enactedFrom'),
  sources: [
    {
      srcId: 'SRC-441',
      locator: '第22条第2項、第22条の4第1項第8・9号、第22条の6、附則第25条',
    },
    ...revocation.values.effectiveFrom.sources,
    { srcId: 'SRC-630', locator: '第1–第4 (p2–p11)' },
    { srcId: 'SRC-631', locator: 'Q1–Q17' },
  ],
};

const longest = full.values.longestPeriod;
const statusSummary = (locale: 'zh-CN' | 'en') =>
  t('jp.policy.statusSummary', locale)
    .replaceAll('{transfer2}', String(longest.value.maximumMonths.transfer2))
    .replaceAll('{ikusei}', String(longest.value.maximumMonths.ikuseiShuro));

export const japanPolicy = withPolicySources({
  ruleSets: [set, reformSet],
  displayedRuleSets: [set, reformSet],
  useResultRuleSets: true,
  pathways: [
    { id: 'jp.pr.retention', title: title('jp.pr.retention') },
    { id: 'jp.family-stay', title: title('jp.family-stay') },
    ...Object.keys(prRouteFields).map((name) => ({
      id: `jp.pr.${name}`,
      title: title(`jp.pr.${name}` as TranslationKey),
    })),
    ...Object.keys(natRouteFields).map((name) => ({
      id: `jp.nat.${name}`,
      title: title(`jp.nat.${name}` as TranslationKey),
    })),
    ...Object.keys(travelRouteFields).map((name) => ({
      id: `jp.reentry.${name}`,
      title: title(`jp.travel.${name}` as TranslationKey),
    })),
  ],
  parameters: {
    [set.id]: { ...full, values: { ...time, ...full.values } },
    [reformSet.id]: { ...revocation, asOf: japanFamilyStay2027_04.asOf },
  },
  rules: { [set.id]: japanRules, [reformSet.id]: japanRevocationRules },
  changelog: [
    {
      date: time.naturalisationPracticeFrom.value,
      title: t('jp.policy.naturalisationChange'),
      titleEn: t('jp.policy.naturalisationChange', 'en'),
      summary: t('jp.policy.naturalisationSummary'),
      summaryEn: t('jp.policy.naturalisationSummary', 'en'),
      sources: time.naturalisationPracticeFrom.sources,
    },
    {
      date: full.values.fees.value.reform,
      title: t('jp.policy.feeChange'),
      titleEn: t('jp.policy.feeChange', 'en'),
      summary: t('jp.policy.feeSummary'),
      summaryEn: t('jp.policy.feeSummary', 'en'),
      sources: [...full.values.fees.sources],
    },
    {
      date: time.newGuidelineFrom.value,
      title: t('jp.policy.guidelineChange'),
      titleEn: t('jp.policy.guidelineChange', 'en'),
      summary: t('jp.policy.guidelineSummary'),
      summaryEn: t('jp.policy.guidelineSummary', 'en'),
      sources: time.newGuidelineFrom.sources,
    },
    {
      date: longest.value.newStatusesFrom,
      title: t('jp.policy.statusChange'),
      titleEn: t('jp.policy.statusChange', 'en'),
      summary: statusSummary('zh-CN'),
      summaryEn: statusSummary('en'),
      sources: [...longest.sources],
    },
    {
      date: japanFamilyStay2027_04.effectiveFrom.value,
      title: t('jp.policy.familyStayChange'),
      titleEn: t('jp.policy.familyStayChange', 'en'),
      summary: t('jp.policy.familyStaySummary'),
      summaryEn: t('jp.policy.familyStaySummary', 'en'),
      sources: [
        ...japanFamilyStay2027_04.sponsorScope.sources,
        ...japanFamilyStay2027_04.effectiveFrom.sources,
      ],
    },
    {
      date: revocation.values.effectiveFrom.value,
      title: t('jp.policy.revocationChange'),
      titleEn: t('jp.policy.revocationChange', 'en'),
      summary: t('jp.policy.revocationSummary'),
      summaryEn: t('jp.policy.revocationSummary', 'en'),
      sources: [...reformSet.sources],
    },
  ],
});
