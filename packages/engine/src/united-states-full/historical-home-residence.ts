import type { IsoDate } from '../types';
import { all, any, not, s, v, type Answer } from './check';
import type { UsHistoricalExchange, UsHistoricalHomeResidence } from './types';

const law = v.historicalHomeResidence.value;

export function historicalHomeResidenceGrounds(
  on: IsoDate,
  exchange?: UsHistoricalExchange,
) {
  const jStatusOn = exchange?.jStatusOn;
  return {
    listedSkill:
      on >= law.firstSkillsListFrom &&
      (!jStatusOn || jStatusOn >= law.firstSkillsListFrom),
    // The separate §212(j) admissions conditions starting in January 1978
    // do not postpone the §212(e)(iii) medical ground.
    graduateMedicalTraining:
      on >= law.medicalScopeFrom &&
      (!jStatusOn || jStatusOn >= law.medicalScopeFrom),
  };
}

function medicalGround(on: IsoDate, exchange?: UsHistoricalExchange): Answer {
  if (!historicalHomeResidenceGrounds(on, exchange).graduateMedicalTraining)
    return false;
  return exchange?.graduateMedicalTraining === false
    ? false
    : exchange?.jStatusOn
      ? exchange.graduateMedicalTraining
      : undefined;
}

export function historicalHomeResidenceUses(
  evidence?: UsHistoricalHomeResidence,
  exchange?: UsHistoricalExchange,
) {
  const grant =
    evidence?.finding === 'historical-waiver'
      ? evidence.waiverGrantedOn
      : undefined;
  return {
    waiver: evidence?.finding === 'historical-waiver',
    service:
      !!grant &&
      (evidence?.waiverBasis === 'state-health-agency' ||
        (evidence?.waiverBasis === 'federal-agency' &&
          grant >= law.federalMedicalServiceFrom &&
          medicalGround(grant, exchange) !== false)),
  };
}

function waiverAt(
  on: IsoDate,
  evidence: UsHistoricalHomeResidence,
  exchange?: UsHistoricalExchange,
): Answer {
  const grant = evidence.waiverGrantedOn;
  if (!grant || !evidence.waiverAuthority || !evidence.waiverBasis)
    return undefined;
  if (grant > on) return false;
  if (exchange?.jStatusOn && grant < exchange.jStatusOn) return undefined;
  // HSA transfer and savings provisions apply even while 22 CFR 40.202(b)
  // still named the Attorney General. Test the authority when the order was issued.
  const authority =
    grant < law.dhsFrom ? 'attorney-general' : 'homeland-security';
  if (evidence.waiverAuthority !== authority) return undefined;
  const medical = medicalGround(grant, exchange);
  switch (evidence.waiverBasis) {
    case 'exceptional-hardship':
      return true;
    case 'persecution':
      return grant >= law.limitedScopeFrom;
    case 'home-government-no-objection':
      if (grant < law.limitedScopeFrom) return false;
      return not(medical);
    case 'state-health-agency': {
      const version = law.stateWaiverVersions.find(({ from }) => grant >= from);
      if (!version) return false;
      if (!exchange?.jStatusOn) return undefined;
      if (exchange.jStatusOn >= version.acquiredBefore) return false;
      return all(medical, evidence.waiverServiceCompleted);
    }
    case 'federal-agency':
      if (grant < law.federalMedicalServiceFrom || medical === false)
        return true;
      return medical === true ? evidence.waiverServiceCompleted : undefined;
  }
}

function historicalSubject(
  on: IsoDate,
  exchange?: UsHistoricalExchange,
): Answer {
  return (
    on < law.limitedScopeFrom ||
    any(
      exchange?.governmentFunding,
      historicalHomeResidenceGrounds(on, exchange).listedSkill
        ? exchange?.jStatusOn
          ? exchange.listedSkill
          : undefined
        : false,
      medicalGround(on, exchange),
    )
  );
}

export function usesHistoricalHomeResidenceFinding(
  on: IsoDate,
  exchange?: UsHistoricalExchange,
) {
  return (
    !(exchange?.jStatusOn && exchange.jStatusOn > on) &&
    historicalSubject(on, exchange) !== false
  );
}

function historicFinding(
  on: IsoDate,
  exchange?: UsHistoricalExchange,
  evidence?: UsHistoricalHomeResidence,
): Answer {
  if (exchange?.jStatusOn && exchange.jStatusOn > on) return undefined;
  const subject = historicalSubject(on, exchange);
  if (subject === false) return true;
  if (evidence?.confirmedOn !== on) return undefined;
  switch (evidence.finding) {
    case 'historical-home-country':
      return true;
    case 'historical-approved-third-country':
      return on < law.limitedScopeFrom ? true : undefined;
    case 'historical-waiver':
      return any(not(subject), waiverAt(on, evidence, exchange));
    case 'historical-unapproved-third-country':
    case 'unmet':
      return not(subject);
    default:
      return undefined;
  }
}

export function historicalHomeResidence(
  on: IsoDate,
  consular: boolean,
  exchange?: UsHistoricalExchange,
  evidence?: UsHistoricalHomeResidence,
) {
  const original = on < law.limitedScopeFrom;
  const consularRule = consular && on >= law.consularReorganizationFrom;
  const classes = (
    original
      ? law.originalNonimmigrantVisas
      : consularRule
        ? law.consularNonimmigrantVisas
        : law.amendedNonimmigrantVisas
  ).join(', ');
  const years = v.homeResidence.value.years;
  const approver =
    on >= law.dhsFrom
      ? [
          '国土安全部长／DHS 受委托机关',
          'Secretary of Homeland Security / DHS delegate',
        ]
      : ['司法部长／INS', 'Attorney General / INS'];
  const recommender =
    on >= law.stateDepartmentFrom || on < law.icaFrom
      ? ['国务卿', 'the Secretary of State']
      : on >= law.usiaFrom
        ? [
            '美国新闻署署长',
            'the Director of the United States Information Agency',
          ]
        : [
            '国际交流署署长',
            'the Director of the International Communication Agency',
          ];
  const sources = s.historicalHomeResidence.filter(({ srcId, locator }) => {
    if (srcId === 'SRC-653') return original;
    if (srcId === 'SRC-796') return !original;
    if (srcId === 'SRC-797') return on >= law.medicalScopeFrom;
    if (srcId === 'SRC-798') return on >= law.icaFrom;
    if (srcId === 'SRC-799')
      return law.stateWaiverVersions.some(({ from }) => on >= from);
    if (srcId === 'SRC-800') return on >= law.federalMedicalServiceFrom;
    if (srcId === 'SRC-801') return on >= law.dhsFrom;
    if (srcId === 'SRC-802') {
      if (locator.startsWith('37 FR 8099') || locator.startsWith('37 FR 8117'))
        return on >= law.firstSkillsListFrom;
      if (locator.startsWith('37 FR 17470'))
        return on >= law.consularCountryRuleClarifiedFrom;
      return on >= law.consularCountryRuleFrom;
    }
    if (srcId === 'SRC-803') return on >= law.consularReorganizationFrom;
    return srcId === 'SRC-804' && consular && on >= law.formerVisitorRuleFrom;
  });
  const scope = original
    ? [
        `当时适用于 J 类交流访问者及随行配偶、子女，也涵盖符合当时入境、取得或延长身份条件的 ${law.legacyExchangeActYear} 年交流法访问者。`,
        `The original rule covered J exchange visitors and accompanying spouses and children, including visitors covered by the admission, acquisition or extension provisions for the ${law.legacyExchangeActYear} exchange act.`,
      ]
    : on >= law.medicalScopeFrom
      ? [
          '按当时的政府资助、技能清单及医学培训条款核对主申请人及相关 J-2。',
          'Check government funding, the applicable Skills List and the medical training rule for the principal visitor and any affected J-2.',
        ]
      : [
          '按当时的政府资助和技能清单条款核对主申请人及相关 J-2。',
          'Check government funding and the applicable Skills List for the principal visitor and any affected J-2.',
        ];
  const thirdCountry = original
    ? [
        '当时也可计入经国务卿认定的第三国居住。',
        'Residence in another country also counted if the Secretary of State made the required determination.',
      ]
    : ['', ''];
  const regulation = !consularRule
    ? 'INA 212(e)'
    : on < law.formerVisitorRuleFrom
      ? '22 CFR 40.7(c)'
      : on < law.formerVisitorRenumberedFrom
        ? '22 CFR 40.102'
        : '22 CFR 40.202';
  const country =
    consular && on >= law.consularCountryRuleClarifiedFrom
      ? [
          '领事规则采用认定的国籍兼居住国，或非国籍国的合法永久居住地（或同等身份）。',
          'The consular rule looks to the designated country of nationality and residence, or a country of legal permanent residence or equivalent status for a non-national.',
        ]
      : ['', ''];
  return {
    answer: historicFinding(on, exchange, evidence),
    sources,
    detail: [
      `${scope[0]}须在离美后于适用的国籍国或最后居住国累计居住并实际在场满 ${years} 年，或获有效豁免。${thirdCountry[0]}${country[0]}当时由${recommender[0]}推荐、${approver[0]}审批。${regulation} 同时列明的非移民签证类别为 ${classes}。`,
      `${scope[1]} The requirement was ${years} years of residence and physical presence in the applicable country of nationality or last residence after leaving the United States, or an effective waiver. ${thirdCountry[1]} ${country[1]} The recommending authority was ${recommender[1]} and the granting authority was the ${approver[1]}. ${regulation} also listed nonimmigrant visa classes ${classes}.`,
    ] as [string, string],
  };
}
