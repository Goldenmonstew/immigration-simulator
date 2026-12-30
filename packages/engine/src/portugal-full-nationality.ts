import { portugalTimeCertificateSources } from '@uk-immigration/policy-data/portugal';
import { addDays, addMonths, addYears } from './dates';
import {
  all,
  any,
  compare,
  fullContext,
  householdReference,
  nationalityLaw,
  p,
  permitCancelled,
  ptAdultOn,
  ptAmendedNationalityRegulation,
  reviewed,
  src,
  time,
} from './portugal-full-common';
import type { PtFullContext, Verdict } from './portugal-full-common';
import type {
  PtNationalityCrime,
  PtNationalityEvidence,
} from './portugal-full-types';
import { evaluatePortugal, ptWithRenewal } from './portugal';
import type { PtPathway } from './portugal';
import type { CountryPathway } from './country-result';
import type { IsoDate } from './types';

const newLaw = (locator: string) => src('SRC-120', locator);
const oldLaw = (locator: string) => src('SRC-121', locator);
// The nationality regulation (RNP) as republished in 2022, and DL 234/2026,
// which amends it.
const regulation = (locator: string) => src('SRC-470', locator);
const amendment = (locator: string) => src('SRC-820', locator);
const transition = p.nationalityRegulationFrom.sources;

// The titles naturalisation and nationality by partnership share.
const seriousConviction = [
  '重罪刑期没有超过国籍法上限',
  'No conviction that reaches the nationality law’s threshold',
] as const;
const securityThreat = [
  '不构成国家安全或国防威胁',
  'No threat to national security or defence',
] as const;
const restrictiveMeasures = [
  '不受联合国或欧盟限制措施',
  'Not subject to UN or EU restrictive measures',
] as const;

/**
 * The last arguments of a check the amended regulation changes. Once it
 * applies, its rule is the explanation. Until then the result and explanation
 * stay as they are, and a note announces the rule.
 */
function wording({ L }: PtFullContext, amended: boolean) {
  const from = p.nationalityRegulationFrom.value;
  return (rule: string, before?: string): [string | undefined, string?] =>
    amended
      ? [rule]
      : [
          before,
          L(
            `自 ${from} 起适用修订后的国籍条例。`,
            ` From ${from} the amended nationality regulation applies. `,
          ) + rule,
        ];
}

/** What happens while the implementing rules are missing (DL 234/2026 art. 11). */
const awaitingRules = ({ L }: PtFullContext) =>
  L(
    '只因配套规定还没公布而无法核实的，不会直接驳回，申请保持待审（DL 234/2026 第 11 条）。',
    ' An application is not rejected outright only because missing rules make a requirement impossible to verify; it stays pending (DL 234/2026, article 11).',
  );

export function basicPortugueseLevel(level: string | undefined): Verdict {
  const levels = ['A1', p.basicPortuguese.value, 'B1', 'B2', 'C1', 'C2'];
  return compare(
    level,
    (value) => levels.indexOf(value) >= levels.indexOf(p.basicPortuguese.value),
  );
}

function oldPortuguese(
  e: PtNationalityEvidence | undefined,
  portugueseNational: Verdict,
): Verdict {
  const presumption = all(
    portugueseNational,
    e?.bornInOfficialPortugueseCountry,
  );
  return any(presumption, portugueseProof(e?.language));
}

/**
 * The evidence of Portuguese listed in RNP art. 25(2) and, for schooling in a
 * Portuguese-speaking country, old art. 25(7), now 25(9). DL 234/2026 keeps
 * the list and rewrites only the test in 25(2)(b).
 */
function portugueseProof(proof: PtNationalityEvidence['language']): Verdict {
  if (proof?.kind === 'none')
    return proof.accommodationRequested ? undefined : false;
  switch (proof?.kind) {
    case 'accepted':
    case 'ciple':
    case 'pan':
      return true;
    case 'recognized-ple-test':
    case 'foreign-portuguese-school':
      return proof.recognized;
    case 'portuguese-school':
      return all(
        proof.recognized,
        compare(
          proof.schoolYears,
          (n) => n >= p.oldPortugueseEvidence.value.schoolYears,
        ),
      );
    case 'pla':
    case 'basic-course':
      return all(proof.recognized, basicPortugueseLevel(proof.level));
    case 'dual-certificate':
      return all(
        proof.recognized,
        compare(
          proof.courseHours,
          (n) => n >= p.oldPortugueseEvidence.value.dualCertificateHours,
        ),
      );
    default:
      return undefined;
  }
}

/** Under the old law, sentences that suspend the procedure short of the bar. */
const suspendsOldProcedure = ({
  years = 0,
  totalYears = 0,
}: PtNationalityCrime) =>
  years < p.oldNationalityPrisonYears.value &&
  Math.max(years, totalYears) > p.oldSuspensionPrisonYears.value;

function nationalityCrime(
  crime: PtNationalityCrime | undefined,
  old: boolean,
): Verdict {
  if (!crime) return undefined;
  if (crime.review) return reviewed(crime.review);
  if (crime.record === 'none') return true;
  if (crime.record !== 'conviction' || crime.suspendedOrRehabilitationUnclear)
    return undefined;
  if (
    crime.final === false ||
    crime.imprisonment === false ||
    crime.punishableInPortugal === false
  )
    return true;
  if (old) {
    // The questionnaire does not ask when the suspension ends (PD-703).
    if (suspendsOldProcedure(crime)) return undefined;
    if (
      crime.years !== undefined &&
      crime.years < p.oldNationalityPrisonYears.value
    )
      return true;
    return crime.final &&
      crime.imprisonment &&
      crime.punishableInPortugal &&
      crime.years !== undefined
      ? false
      : undefined;
  }
  if (
    crime.effective === false ||
    crime.category === 'other' ||
    (crime.years !== undefined && crime.years <= p.nationalityPrisonYears.value)
  )
    return true;
  // A conviction within the new statute creates a rebuttable presumption.
  return undefined;
}

/**
 * A conviction the current law presumes to be a bar, with every fact stated:
 * final, for one of the serious offences listed and punishable in Portugal,
 * with more than the years of prison actually served. The presumption can be
 * rebutted before the public prosecutor or a court, so PT-A07 stays open
 * (Lei 37/81 art. 6(1)(f), (14)–(16), SRC-120), unless they have cleared it.
 */
export function ptPresumedCrimeBar(crime?: PtNationalityCrime): boolean {
  return (
    crime?.record === 'conviction' &&
    crime.review !== 'clear' &&
    crime.final === true &&
    crime.imprisonment === true &&
    crime.effective === true &&
    crime.punishableInPortugal === true &&
    crime.category === 'specified-serious-offence' &&
    crime.suspendedOrRehabilitationUnclear !== true &&
    crime.years !== undefined &&
    crime.years > p.nationalityPrisonYears.value
  );
}

/** What a conviction under the old law adds to its check. */
function oldSuspension(
  { L }: PtFullContext,
  crime: PtNationalityCrime | undefined,
) {
  const applies =
    crime !== undefined &&
    nationalityCrime(crime, true) === undefined &&
    suspendsOldProcedure(crime);
  return {
    sources: p.oldSuspensionYears.sources,
    pending: applies ? ['PD-382', 'PD-703'] : ['PD-382'],
    text: applies
      ? L(
          `按旧国籍法，监禁刑期单次或合计超过 ${p.oldSuspensionPrisonYears.value} 年的，申请程序中止到判决确定后 ${p.oldSuspensionYears.value} 年（第 13(1) 条）。请按判决确定的日期核对中止是否已经结束。`,
          `With prison sentences of more than ${p.oldSuspensionPrisonYears.value} year, alone or together, the procedure under the earlier nationality law is suspended until ${p.oldSuspensionYears.value} years after the judgment became final (article 13(1)). Check the date of the final judgment to see whether the suspension has ended.`,
        )
      : '',
  };
}

function nationalityFee(
  ctx: PtFullContext,
  id: string,
  at: IsoDate,
  stateless: Verdict,
  old: boolean,
) {
  const { check, L } = ctx;
  const adult = p.adultNationalityFee.value;
  const isMinor =
    ctx.req.birthDate && at < addYears(ctx.req.birthDate, p.adulthood.value);
  const fee =
    stateless === undefined ||
    (stateless === false && isMinor) ||
    at < adult.from
      ? undefined
      : stateless
        ? p.statelessNationalityFee.value
        : adult.eur;
  const proof = ctx.req.nationality?.language;
  const exam =
    id === 'A11' && old && proof?.kind === 'ciple'
      ? L(
          ` CIPLE 公布价 EUR ${p.cipleFee.value}。`,
          ` Published CIPLE price: EUR ${p.cipleFee.value}.`,
        )
      : id === 'A11' &&
          old &&
          proof?.kind === 'pan' &&
          at >= p.panFees.value.from
        ? L(
            ` PaN 报名 EUR ${p.panFees.value.registration}，另有查阅及复核费，开放情况需核实。`,
            ` PaN registration is EUR ${p.panFees.value.registration}, with separate inspection and review fees; confirm availability.`,
          )
        : '';
  const detail =
    fee === undefined
      ? L(
          '尚无可确定的程序费。请核对申请版本、代表手续或无国籍资格。',
          'Confirm the law, any representation procedure and stateless recognition to identify the fee.',
        )
      : L(
          `国籍程序费 EUR ${fee}。考试、翻译及其他外部证明费用另计。`,
          `Nationality procedure fee: EUR ${fee}. Exams, translations and other external evidence may cost extra.`,
        );
  const feeDetail = detail + exam;
  return check(
    `${id}-FEE`,
    fee === undefined ? undefined : true,
    '国籍程序费参考',
    'Nationality procedure fee',
    [
      ...(stateless === true
        ? p.statelessNationalityFee.sources
        : p.adultNationalityFee.sources),
      ...(exam
        ? proof?.kind === 'pan'
          ? p.panFees.sources
          : p.cipleFee.sources
        : []),
    ],
    ['PD-384'],
    feeDetail,
  );
}

/** Language, culture, civics and the declaration under the current law. */
function knowledgeChecks(
  ctx: PtFullContext,
  amended: boolean,
  portugueseNational: boolean,
) {
  const { check, L } = ctx;
  const e = ctx.req.nationality;
  const explain = wording(ctx, amended);
  const awaiting = awaitingRules(ctx);
  const { schoolYears, dualCertificateHours, accommodatedAge } =
    p.oldPortugueseEvidence.value;
  const level = p.basicPortuguese.value;
  const notice = p.languageProofNoticeDays.value;
  const proof = e?.language;

  const presumed = portugueseNational && !e?.languagePresumptionDisputed;
  // PaN was the test of the earlier order; art. 25(2)(b) now awaits its own.
  const listed =
    amended && proof?.kind !== 'pan' ? portugueseProof(proof) : undefined;
  const openProof = !presumed && !e?.newLanguageAccepted;
  const adapted = L(
    `重病、经证明的残障，或满 ${accommodatedAge} 岁且不会读写的，葡语和文化考试须按本人能力调整（第 25(7) 条）。`,
    ` For people with serious health problems or a certified disability, and people aged ${accommodatedAge} or over who cannot read or write, the Portuguese and culture tests must be adapted to their ability (article 25(7)).`,
  );
  const language = presumed
    ? explain(
        (amended
          ? L(
              '官方语言为葡语的国家的国民推定会葡语（国籍法第 6(10) 条）。',
              'Nationals of countries whose official language is Portuguese are presumed to know it (nationality law, article 6(10)). ',
            )
          : '') +
          L(
            `办理中明显无法用葡语沟通的，登记处会书面通知，须在最长 ${notice} 天内补交葡语证明；口音、葡语变体或不妨碍沟通的错误，不能单独作为理由（国籍条例第 25(11)–(14) 条）。`,
            `If you plainly cannot communicate in Portuguese during the procedure, the registry notifies you in writing and you have at most ${notice} days to prove it; an accent, a variety of Portuguese or mistakes that do not prevent communication are not enough on their own (regulation, article 25(11)–(14)).`,
          ),
      )
    : explain(
        (openProof && proof?.kind === 'pan'
          ? L(
              'PaN 证书能否用于修订后的条例没有写明。PaN 是旧部令的考试；修订后的第 25(2)(b) 条把葡语考试交由部令规定，新部令还没公布。',
              'Nothing says whether PaN certificates count under the amended regulation. PaN is the test under the earlier order; the amended article 25(2)(b) leaves the Portuguese test to a ministerial order, and no new one has been published. ',
            )
          : openProof && proof?.accommodationRequested
            ? L(
                '特殊安排还要由登记处确认。',
                'The registry still has to confirm the special arrangements.',
              ) +
              adapted +
              L('', ' ')
            : '') +
          (portugueseNational
            ? L(
                `登记处认为你明显无法用葡语沟通时，须在其书面通知后最长 ${notice} 天内证明葡语（国籍条例第 25(12)–(14) 条）。`,
                `Once the registry finds that you plainly cannot communicate in Portuguese, you have at most ${notice} days from its written notice to prove it (regulation, article 25(12)–(14)). `,
              )
            : '') +
          L(
            `葡语须有一项国籍条例第 25(2)、(9) 条所列的证明。包括：认可学校至少 ${schoolYears} 个学年及格的葡语课、认可中心的葡语外语考试（如 CIPLE）、${level} 或以上的葡语课程证书（如 PLA）、至少 ${dualCertificateHours} 学时的双重认证葡语课程、葡语国家认可学校的学历，以及公立学校或 Camões 认可地点的葡语考试。`,
            `Portuguese needs one of the proofs listed in article 25(2) and (9) of the regulation. They include at least ${schoolYears} school years passed in Portuguese at a recognised school, a test of Portuguese as a foreign language at a recognised centre (such as CIPLE), a Portuguese course certificate at ${level} or above (such as PLA), at least ${dualCertificateHours} hours of dual-certification Portuguese training, schooling at a recognised school in a Portuguese-speaking country, and the Portuguese test at a public school or a place accredited by Camões.`,
          ),
        !portugueseNational && proof && e?.newLanguageAccepted === undefined
          ? L(
              '旧制葡语证明能否用于新制仍待确认。',
              'Acceptance of this earlier language evidence under the current law needs confirmation.',
            )
          : undefined,
      );

  // Under the amended regulation "not yet accepted" fails nothing by itself:
  // the listed evidence decides on the language, and no other test can be sat
  // before its rules are published (DL 234/2026 art. 11).
  const tested = (accepted: Verdict) =>
    amended ? accepted || undefined : accepted;
  // A signed declaration counts as made only once read aloud, or excused.
  const declared: Verdict =
    e?.declaration === 'refused'
      ? false
      : (e?.declaration === 'completed' &&
          (!amended || e.declarationReadAloud)) ||
        undefined;
  return [
    check(
      'A03',
      presumed ? true : (tested(e?.newLanguageAccepted) ?? listed),
      '新制葡语能力',
      'Portuguese language under the current law',
      [
        newLaw('art. 6(1)(c), (10), pp2–3'),
        amendment('RNP art. 25(2), (7), (9), (11)–(14), pp10–11'),
        regulation('RNP art. 25(2)(a), (c)–(f), pp40–41'),
        ...p.basicPortuguese.sources,
      ],
      ['PD-380'],
      ...language,
    ),
    check(
      'A04',
      tested(e?.cultureAccepted),
      '文化、历史与国家象征',
      'Culture, history and national symbols',
      [
        newLaw('art. 6(1)(c), p2'),
        amendment('RNP art. 25(3)–(7), p11'),
        ...transition,
      ],
      ['PD-380'],
      ...explain(
        L(
          '须通过文化、历史与国家象征考试，考试规则和费用还没公布。可与葡语考试一起考；证书由公立学校（在葡萄牙考）或 Camões 认可机构（在境外考）出具（国籍条例第 25(3)–(6) 条）。',
          'You must pass a test on culture, history and national symbols; its rules and fee have not been published. It can be taken together with the Portuguese test, and the certificate comes from a public school (test in Portugal) or an institution accredited by Camões (test abroad) (regulation, article 25(3)–(6)).',
        ) +
          adapted +
          awaiting,
      ),
    ),
    check(
      'A05',
      tested(e?.civicsAccepted),
      '公民权利、义务与政治组织',
      'Civic rights, duties and political institutions',
      [
        newLaw('art. 6(1)(d), p2'),
        amendment('RNP art. 25-A, p24'),
        ...transition,
      ],
      ['PD-380'],
      ...explain(
        L(
          '须通过公民权利义务与国家政治组织考试，考试规则和费用还没公布。内容是宪法与民主秩序、基本权利义务和国家政治组织；证书由公立学校（在葡萄牙考）或 Camões 认可机构（在境外考）出具（国籍条例第 25-A 条）。',
          'You must pass a test on civic rights, duties and political institutions; its rules and fee have not been published. It covers the Constitution and the democratic order, fundamental rights and duties, and the political organisation of the State; the certificate comes from a public school (test in Portugal) or an institution accredited by Camões (test abroad) (regulation, article 25-A).',
        ) + awaiting,
      ),
    ),
    check(
      'A06',
      declared,
      '民主法治庄严声明',
      'Solemn declaration on democratic rule of law',
      [
        newLaw('art. 6(1)(e), p2'),
        amendment('RNP art. 25-B, pp24–25'),
        ...transition,
      ],
      ['PD-381'],
      ...explain(
        (amended &&
        e?.declaration === 'completed' &&
        e.declarationReadAloud === undefined
          ? L(
              '请在问卷里补答声明是否已当面朗读。',
              'Please answer in the questionnaire whether the declaration was read aloud in person. ',
            )
          : '') +
          L(
            '声明须签署并当面朗读，声明样本还没公布。朗读要当着登记机关（IRN）、领馆或其指定机构人员的面，否则不算作出；因残障或疾病不能朗读并有证明的，书面即可，但须在声明中写明原因（国籍条例第 25-B(1)–(3)、(5) 条）。',
            'The declaration must be signed and read aloud in person; its form has not been published. It counts as made only once read aloud before staff of the registry (IRN), a consulate or another body they designate; if a proven disability or illness prevents this, the written declaration is enough and must state the reason (regulation, article 25-B(1)–(3), (5)).',
          ) +
          awaiting,
      ),
    ),
  ];
}

/**
 * Means under RNP art. 25-C: documented income of the months before filing
 * against the standard of the means order for foreign nationals (SRC-473).
 */
function subsistence(ctx: PtFullContext, filing: IsoDate, amended: boolean) {
  const { req, check, L } = ctx;
  const e = req.nationality;
  const months = p.nationalityMeansMonths.value;
  const start = addMonths(filing, -months);
  const household = { ...req.residence?.means, ...e?.means };
  const income = household.incomeBeforeFilingEur;
  // Zero is no standard, so it counts as unanswered.
  const standard = household.monthlyStandardEur || undefined;
  const documented = e?.meansEvidenceAvailable;
  const current = householdReference(household, filing);
  const cents = (amount: number) => Math.round(amount * 100);
  const covers = (monthly: number) =>
    compare(income, (total) => cents(total) >= cents(monthly) * months);
  // The standard is net of social security, so income at the gross reference
  // reaches it whichever share is deducted.
  const reached =
    income === 0
      ? false
      : standard === undefined
        ? (current && covers(current.gross)) || undefined
        : covers(standard);
  // Below the standard, own assets are for the registrar to weigh.
  const assets = compare(
    e?.meansSources,
    (sources) => sources.includes('savings') || sources.includes('other'),
  );
  // Solidarity benefits and support from others are not own income.
  const own = compare(e?.meansSources, (sources) =>
    sources.some(
      (source) => source !== 'solidarity-benefit' && source !== 'support',
    ),
  );
  const result = any(
    all(reached, documented, own === false ? undefined : true),
    assets === false ? false : undefined,
  );

  const reference = current ?? householdReference(household, start);
  const eur = (amount: number) => `EUR ${amount.toFixed(2)}`;
  const percent = (share: number) => `${share * 100}%`;
  const weights = p.householdWeights.value;
  const wageFrom = p.minimumWage2026.value.from;
  const reason =
    documented === false
      ? L('收入须有书面证明。', 'Income must be documented. ')
      : reached === false
        ? L(
            '所填收入达不到标准，不能推定满足。',
            'The income entered is below the standard, so nothing is presumed. ',
          )
        : own === false
          ? L(
              '所选的收入来源都不计入，请核对有没有自有收入。',
              'None of the income sources you chose counts, so check for income of your own. ',
            )
          : income === undefined
            ? L('请填写递交前的收入。', 'Enter your income before filing. ')
            : reached === undefined
              ? L(
                  '请填写适用于你家庭的每月生计标准。',
                  'Enter the monthly means standard for your household. ',
                )
              : documented
                ? ''
                : L(
                    '请确认收入有没有书面证明。',
                    'Confirm whether the income is documented. ',
                  );
  const rule = L(
    `看递交前 ${months} 个月有证明的收入是否达到外国人法的生计标准（Portaria 1563/2007）。达到的推定满足，登记官仍会综合判断（国籍条例第 25-C(2)、(4)、(6)、(9) 条）。只算自有的收入和资源，失业、经济困难或社会排斥类的临时或救助性补助不计；没有书面证明的声明、看不出资金来源的单独流水或存款不接受（第 25-C(7)–(8) 条）。`,
    `Documented income in the ${months} months before filing is compared with the means standard for foreign nationals (Portaria 1563/2007). Reaching it gives a presumption, subject to the registrar’s overall assessment (regulation, article 25-C(2), (4), (6), (9)). Only your own income and resources count, without temporary or assistance benefits for unemployment, low income or social exclusion; statements without documents, and isolated statements or deposits that do not show where the money came from, are not accepted (article 25-C(7)–(8)).`,
  );
  const amounts =
    L(
      `这份申请看 ${start} 至 ${filing}。`,
      ` For this application that is ${start} to ${filing}.`,
    ) +
    (income === undefined
      ? ''
      : L(`所填收入 ${eur(income)}。`, ` Income entered: ${eur(income)}.`)) +
    (standard === undefined
      ? ''
      : L(
          `所填标准每月 ${eur(standard)}，${months} 个月 ${eur(standard * months)}。`,
          ` Standard entered: ${eur(standard)} a month, ${eur(standard * months)} over ${months} months.`,
        )) +
    (reference === undefined
      ? ''
      : L(
          `按 ${wageFrom} 起的最低工资，所填家庭的参考为每月 ${eur(reference.gross)}、${months} 个月 ${eur(reference.gross * months)}；扣除普通雇员社保份额后为 ${eur(reference.net)}、${eur(reference.net * months)}。`,
          ` With the minimum wage from ${wageFrom}, the reference for your household is ${eur(reference.gross)} a month and ${eur(reference.gross * months)} over ${months} months; after an ordinary employee’s social security share, ${eur(reference.net)} and ${eur(reference.net * months)}.`,
        )) +
    (standard !== undefined || current
      ? ''
      : L(
          `每月标准按递交时的最低工资扣除社保份额后算：第一名成年人 ${percent(weights.firstAdult)}、其他成年人每人 ${percent(weights.otherAdult)}、受扶养子女每人 ${percent(weights.dependant)}（Portaria 1563/2007 第 2 条）。`,
          ` The monthly standard is the minimum wage at filing less social security contributions, counted at ${percent(weights.firstAdult)} for the first adult, ${percent(weights.otherAdult)} for each other adult and ${percent(weights.dependant)} for each dependent child (Portaria 1563/2007, article 2).`,
        )) +
    (reached === false
      ? L(
          '有储蓄等自有资源的，由登记官综合判断（第 25-C(3)、(6) 条）。',
          ' Own resources such as savings are for the registrar to assess (article 25-C(3), (6)).',
        )
      : '');
  return check(
    'A10',
    amended ? result : undefined,
    '新制生计能力',
    'Ability to support oneself under the current law',
    [
      newLaw('art. 6(1)(i), p2'),
      amendment('RNP art. 25-C, pp25–26'),
      ...p.householdWeights.sources,
      ...((amended && reference?.sources) || []),
    ],
    amended ? ['PD-383', 'PD-385'] : ['PD-383'],
    ...wording(ctx, amended)(
      amended ? reason + rule + amounts : rule,
      L(
        '公布法律未给出适用的金额、期间、扣除方式或证据标准。',
        'The published statute leaves amounts, duration, deductions and acceptable evidence unresolved.',
      ) +
        (e?.meansSources?.length && documented
          ? L(
              ' 已记录收入来源和现有证明。',
              ' Income sources and available evidence have been recorded.',
            )
          : ''),
    ),
  );
}

/** Current-law applications filed before the amended regulation and still pending. */
function earlierFiling(
  { L }: PtFullContext,
  filing: IsoDate,
  amended: boolean,
) {
  const from = p.nationalityRegulationFrom.value;
  return amended && filing < from
    ? {
        text: L(
          `申请在 ${from} 前递交、之后仍在审。DL 234/2026 第 10 条只让旧国籍法过渡内的申请沿用旧条例，第 11 条让新国籍法下的申请等配套规定施行后再核实，所以这里按修订后的条例判断；怎样补交新要求的证明、期限多久，条文没有写（PD-670）。`,
          `The application was filed before ${from} and is still pending. Article 10 of DL 234/2026 keeps the earlier regulation only for applications under the earlier nationality law, and under article 11 applications under the current law wait until the implementing rules allow the checks, so the amended regulation is applied here. How to add evidence for the new requirements, and by when, is not stated (PD-670).`,
        ),
        pendingDetail: 'PD-670',
      }
    : undefined;
}

export function naturalisation(
  ctx: PtFullContext,
  pilot: PtPathway,
): CountryPathway {
  const { req, at, L, check, titleCheck, pathway, pilotChecks } = ctx;
  const law = nationalityLaw(at, req.pendingApplication);
  const filing =
    req.pendingApplication && req.pendingApplication <= at
      ? req.pendingApplication
      : at;
  const e = req.nationality;
  const old = law === 'old';
  const suspension = oldSuspension(ctx, e?.crime);
  const amended = ptAmendedNationalityRegulation(at, req.pendingApplication);
  const stateless = !old && req.route === 'stateless';
  // From Lei 47/2026's start, recognition comes from its procedure (run by
  // AIMA, decided by the minister or AIMA's board by delegation, arts. 3,
  // 13(1)); the amended regulation asks every applicant for that decision or
  // the means of a binding convention. Other bases stay open (PD-440).
  const procedure = amended || filing >= p.statelessProcedureFrom.value;
  const recognised =
    procedure && e?.statelessRecognized
      ? e.statelessRecognitionBasis === 'lei-47-2026'
        ? true
        : undefined
      : e?.statelessRecognized;
  const portugueseNational =
    e?.officialPortugueseCountryNational ?? req.route === 'cplp';
  const reached = (age: number) =>
    compare(req.birthDate, (date) => filing >= addYears(date, age));
  const adult = reached(p.adulthood.value);
  const adultOn = ptAdultOn(req);
  // Emancipation does as well under the earlier law, and the current one does
  // not ask a stateless person to be of age.
  const ofAge = old
    ? any(
        adult,
        req.emancipation === 'recognized'
          ? req.emancipationFrom === undefined
            ? true
            : req.emancipationFrom <= filing &&
              req.emancipationFrom < p.emancipationReform.value
          : req.emancipation === 'none'
            ? false
            : undefined,
      )
    : stateless || adult;
  /** The day a minor can first apply. */
  const waitsUntil =
    law !== 'uncertain' && ofAge === false && !req.pendingApplication
      ? adultOn
      : undefined;
  const timed: PtPathway =
    waitsUntil && pilot.onceAdult
      ? {
          ...pilot.onceAdult,
          summary:
            L(
              `你还没有成年，最早 ${adultOn} 才能递交，所以合法居留的年限按那天算：到时许可可能已经到期，计算期间里的居留和出境也会不同。`,
              `You are a minor and can apply from ${adultOn} at the earliest, so your years of legal residence are counted as of that day: by then a permit may have ended, and the period counted holds other residence and trips. `,
            ) + pilot.onceAdult.summary,
        }
      : pilot;
  const timeChecks = pilotChecks(timed, ['A02', 'A02-CURRENT-ALTERNATIVE']);
  if (!timeChecks.length)
    timeChecks.push(
      check(
        'A02',
        undefined,
        '合法居留时间',
        'Qualifying legal residence',
        [newLaw('arts. 6, 15; LO 1/2026 art. 7'), oldLaw('arts. 6, 15')],
        ['PD-143'],
        pilot.summary,
      ),
    );
  const title = pilot.title;
  if (law === 'uncertain') {
    return pathway(
      pilot.id,
      title,
      [
        check(
          'A-VERSION',
          undefined,
          '递交时适用的国籍法',
          'Nationality law applicable at filing',
          [newLaw('LO 1/2026 arts. 7–8'), oldLaw('LO 1/2024 art. 9')],
          ['PD-143'],
        ),
      ],
      { pilot, timing: { status: 'UNKNOWN' }, timeChecks },
    );
  }
  // The amended regulation frees stateless minors from the knowledge tests and
  // the declaration, and from the other three below criminal responsibility.
  const statelessMinor = amended && stateless && adult === false;
  const statelessChild =
    statelessMinor && reached(p.criminalResponsibilityAge.value) === false;
  const explain = wording(ctx, amended);
  const notes = [
    check(
      'A11',
      e?.documentsReady,
      '出生登记、身份、居留与刑事记录材料',
      'Birth, identity, residence and criminal-record documents',
      [
        regulation('arts. 18–19, 25, 27, 37, 44'),
        ...(old
          ? []
          : [
              amendment(
                'RNP arts. 19(2), 25(15), 27(2)–(3), 27-A(1), 37(1), (9), 42-A, pp7, 12–13, 17, 26, 29–30',
              ),
              ...portugalTimeCertificateSources,
            ]),
        src('SRC-485', 'art. 26'),
        newLaw('art. 6(11)–(12)'),
      ],
      ['PD-384', 'PD-382'],
      ...(old
        ? []
        : explain(
            L(
              '除出生登记与刑事记录外，还须有效身份证件和外国国籍证明（或无国籍认定），并采集面部图像、指纹和身高。合法居留年限由 AIMA 出具证明，只能在葡萄牙境内上网申请（certidao.aima.gov.pt）。登记处凭你提供的资料能以电子方式取得的文件，不用自己交；欧盟公民也可以用其他材料证明合法居留（国籍条例第 19(2)、25(15)、27-A(1)、37(1)、(9)、42-A 条）。材料不齐的会被直接驳回，驳回前会先听取你的意见（第 27(2)–(3) 条）。',
              'Besides birth and criminal records you need a valid identity document and proof of your foreign nationality (or stateless recognition), and your facial image, fingerprints and height are recorded. AIMA certifies the years of legal residence; its certificate can only be requested online, from within Portugal, at certidao.aima.gov.pt. You need not hand in a document the registry can obtain electronically from the details you give, and EU citizens can also prove legal residence with other documents (regulation, articles 19(2), 25(15), 27-A(1), 37(1), (9), 42-A). An incomplete application is rejected outright, after you have had a chance to respond (article 27(2)–(3)).',
            ),
          )),
    ),
    nationalityFee(
      ctx,
      'A11',
      filing,
      stateless ? (recognised === true ? true : undefined) : false,
      old,
    ),
    ...(old || statelessMinor
      ? []
      : [
          check(
            'A11-EXAM-FEE',
            undefined,
            '新制考试费用',
            'New examination costs',
            [
              newLaw('art. 6(1)(c)–(d)'),
              amendment('RNP arts. 25(6), 25-A(5), pp11, 24'),
            ],
            ['PD-380'],
            ...explain(
              L(
                '葡语、文化历史和公民知识考试都要缴费，数额由部令规定，还没公布（国籍条例第 25(6)、25-A(5) 条）。',
                'The Portuguese, culture and history, and civic knowledge tests all carry a fee, set by a ministerial order that has not been published (regulation, articles 25(6), 25-A(5)).',
              ),
              L(
                '新制考试的收费和可能的等效证明待公布。',
                'The examination fees and any accepted equivalent evidence still require published rules.',
              ),
            ),
          ),
        ]),
  ];

  const recognition = L(
    `自 ${p.statelessProcedureFrom.value} 起无国籍身份按 Lei 47/2026 程序认定：AIMA 主管程序，由主管移民事务的政府成员决定，可授权 AIMA 理事会（art. 3、art. 13(1)）；以其他方式取得的认定能否用于入籍待确认。`,
    `From ${p.statelessProcedureFrom.value} stateless status is recognised under the Lei 47/2026 procedure: AIMA runs it and the minister responsible for migration decides, possibly through AIMA’s board by delegation (art. 3, art. 13(1)); whether a recognition made otherwise is accepted for nationality is to be confirmed.`,
  );
  // Legal residence is held on a permit under the foreigners law, which a
  // cancellation ends; EU citizens hold theirs without one.
  const permitHeld =
    (req.residence?.statusCancellation || permitCancelled(req)) &&
    !req.pendingApplication &&
    req.route !== 'eu' &&
    req.route !== 'eea'
      ? [
          titleCheck('A02-TITLE', [
            newLaw('arts. 6(1)(b), (3), 15(1), pp2–3, 14'),
            src('SRC-123', 'art. 85(1)–(2), p69'),
          ]),
        ]
      : [];
  const threshold = L(
    `法律筛查符合指定罪类的终局实刑超过 ${p.nationalityPrisonYears.value} 年；达到门槛仍可进入反驳推定程序。`,
    `The law screens for final, effective imprisonment exceeding ${p.nationalityPrisonYears.value} years for specified offences. The presumption can be challenged.`,
  );
  const checks = old
    ? [
        check(
          'A12',
          ofAge,
          '成年或当时有效的 emancipação',
          'Adult or valid emancipation at filing',
          [
            oldLaw('art. 6(1)(a), p7'),
            ...p.adulthood.sources,
            ...p.emancipationReform.sources,
          ],
          ['PD-143'],
        ),
        check(
          'A13',
          oldPortuguese(e, portugueseNational),
          '旧制葡语证明',
          'Portuguese evidence under the earlier law',
          [
            oldLaw('art. 6(1)(c), p8'),
            ...p.oldPortugueseEvidence.sources,
            ...p.basicPortuguese.sources,
            regulation('art. 25(9), p41'),
          ],
          ['PD-380'],
          portugueseNational &&
            e?.bornInOfficialPortugueseCountry === undefined &&
            e?.language?.kind === 'none'
            ? L(
                '请确认申请人是否出生于以葡萄牙语为官方语言的国家。',
                'Confirm whether the applicant was born in a country where Portuguese is an official language.',
              )
            : undefined,
        ),
        check(
          'A14',
          nationalityCrime(e?.crime, true),
          '旧制终局刑事判决',
          'Final convictions under the earlier law',
          [...p.oldNationalityPrisonYears.sources, ...suspension.sources],
          suspension.pending,
          suspension.text ||
            (e?.crime?.years !== undefined
              ? L(
                  `旧制门槛为符合条文的单次监禁刑至少 ${p.oldNationalityPrisonYears.value} 年。`,
                  `The earlier threshold is a single qualifying prison sentence of at least ${p.oldNationalityPrisonYears.value} years.`,
                )
              : undefined),
        ),
        check(
          'A15',
          reviewed(e?.security),
          '国家安全与国防审查',
          'National security and defence review',
          [oldLaw('art. 6(1)(e), p8')],
          ['PD-382'],
        ),
        check(
          'A15-SUSPENSION',
          e?.sanctions === 'clear' ? true : undefined,
          '旧制限制措施程序中止',
          'Suspension of the earlier procedure for restrictive measures',
          [oldLaw('art. 13(2)–(4), p12')],
          ['PD-382'],
          e?.sanctions === 'barred'
            ? L(
                '正式适用限制措施期间，程序中止。',
                'The procedure is suspended while the restrictive measure applies.',
              )
            : undefined,
        ),
      ]
    : [
        ...(stateless
          ? [
              check(
                'A-STATELESS',
                recognised,
                '已获无国籍人认定',
                'Recognised as stateless',
                [
                  newLaw('art. 6(3), (12), p3'),
                  ...p.statelessProcedureFrom.sources,
                  amendment('RNP arts. 20-A, 36(1), pp8, 17'),
                ],
                ['PD-384', 'PD-440'],
                ...explain(
                  L(
                    '须有 AIMA 的无国籍认定决定，或以对葡萄牙有约束力的国际公约规定的方式证明（国籍条例第 36(1) 条）。',
                    'You need AIMA’s decision recognising stateless status, or proof by the means set in an international convention binding on Portugal (regulation, article 36(1)).',
                  ) +
                    (adult === false
                      ? L(
                          `未满 ${p.adulthood.value} 岁的无国籍人免语言、文化、公民知识和声明要求；满 ${p.criminalResponsibilityAge.value} 岁的仍须符合刑事、安全和限制措施要求（第 20-A(2) 条）。`,
                          ` Stateless people under ${p.adulthood.value} are exempt from the language, culture, civic knowledge and declaration requirements; from age ${p.criminalResponsibilityAge.value} the criminal, security and restrictive measures requirements still apply (article 20-A(2)).`,
                        )
                      : '') +
                    (amended ? L('', ' ') + recognition : ''),
                  procedure ? recognition : undefined,
                ),
              ),
            ]
          : [
              check(
                'A01',
                adult,
                '成年',
                'Adult status',
                [newLaw('art. 6(1)(a), pp2, 9–10'), ...p.adulthood.sources],
                [],
                adult === false
                  ? L(
                      `${adultOn} 满 ${p.adulthood.value} 岁，在那之前不能递交。`,
                      `You turn ${p.adulthood.value} on ${adultOn}; you cannot apply before then.`,
                    )
                  : undefined,
              ),
            ]),
        ...permitHeld,
        ...(statelessMinor
          ? []
          : knowledgeChecks(ctx, amended, portugueseNational)),
        ...(statelessChild
          ? []
          : [
              check(
                'A07',
                nationalityCrime(e?.crime, false),
                ...seriousConviction,
                [
                  ...p.nationalityPrisonYears.sources,
                  amendment('RNP art. 40-B, pp27–28'),
                ],
                ['PD-382'],
                ...(e?.crime?.years === undefined
                  ? []
                  : explain(
                      (amended ? threshold + L('', ' ') : '') +
                        L(
                          '达到门槛的，登记处移送检察院表态，期间暂停办理；检察院认为应构成障碍的，你可以起诉（国籍条例第 40-B 条）。',
                          'Above the threshold the registry refers the case to the public prosecutor and pauses the application; if the prosecutor finds the bar applies, you can challenge it in court (regulation, article 40-B).',
                        ),
                      threshold,
                    )),
              ),
              check(
                'A08',
                reviewed(e?.security),
                ...securityThreat,
                [newLaw('art. 6(1)(g), p2')],
                ['PD-382'],
              ),
              check(
                'A09',
                reviewed(e?.sanctions),
                ...restrictiveMeasures,
                [newLaw('art. 6(1)(h), p2')],
                ['PD-382'],
              ),
            ]),
        ...(stateless ? [] : [subsistence(ctx, filing, amended)]),
      ];
  // The time-only result can also report a fresh-law projection when the
  // earlier application was short. Keep that projection on its own check.
  const timing =
    old && timeChecks.length > 1 ? { status: 'NOT_MET' as const } : undefined;
  const [qualifyingTime, alternative] = timeChecks;
  const current = pathway(
    pilot.id,
    title,
    // The check on age comes first.
    waitsUntil ? checks.slice(1) : checks,
    {
      pilot: timed,
      timing,
      timeChecks: [qualifyingTime],
      waits: waitsUntil ? [{ check: checks[0], until: waitsUntil }] : [],
      notes: alternative ? [alternative, ...notes] : notes,
      reading: earlierFiling(ctx, filing, amended),
    },
  );
  const projectedAt = current.earliestDate;
  if (
    old &&
    waitsUntil &&
    current.status === 'FUTURE' &&
    projectedAt &&
    projectedAt >= time.lawInForce.value
  ) {
    const projectionRequest = {
      ...req,
      simulationDate: projectedAt,
      permits: ptWithRenewal(req),
    };
    const projected = naturalisation(
      fullContext(projectionRequest),
      evaluatePortugal(projectionRequest).pathways[0],
    );
    return {
      ...projected,
      status: projected.status === 'MET' ? 'FUTURE' : projected.status,
      earliestDate:
        projected.status === 'MET' ? projectedAt : projected.earliestDate,
      summary:
        L(
          `尚未递交。预计成年日 ${projectedAt} 将适用新国籍法，下列条件按该日复算（SRC-120 第 7–8 条）。`,
          `No application is on file. The new nationality law will apply on the projected adulthood date of ${projectedAt}. The checks below use that date (SRC-120, arts. 7–8).`,
        ) +
        ' ' +
        projected.summary,
    };
  }
  // The years above are the earlier law's: a day the current law governs
  // cannot rest on them.
  if (
    old &&
    current.timeEarliestDate &&
    current.timeEarliestDate >= time.lawInForce.value
  )
    return { ...current, timeStatus: undefined, timeEarliestDate: undefined };
  return current;
}

export function partnerNationality(ctx: PtFullContext) {
  const { req, at, L, check, pathway } = ctx;
  const e = req.partner;
  const n = req.nationality;
  const law = nationalityLaw(at, e?.pendingApplication);
  const old = law === 'old';
  const amended = ptAmendedNationalityRegulation(at, e?.pendingApplication);
  const explain = wording(ctx, amended);
  const filing = e?.pendingApplication ?? at;
  const title = L(
    '与葡萄牙公民结婚或为事实伴侣取得国籍',
    'Nationality by marriage or de facto partnership',
  );
  const id = 'PT-PARTNER-NATIONALITY';
  if (law === 'uncertain')
    return pathway(id, title, [
      check(
        'G-VERSION',
        undefined,
        '声明时适用的国籍法',
        'Nationality law applicable at declaration',
        [newLaw('LO 1/2026 arts. 7–8'), oldLaw('LO 1/2024 art. 9')],
        ['PD-143'],
      ),
    ]);
  const lawSrc = old ? oldLaw : newLaw;
  const since = e?.relationshipFrom;
  const eligibleOn =
    since && addDays(addYears(since, p.relationshipYears.value), 1);
  const duration = compare(eligibleOn, (date) => filing >= date);
  const portugueseSince = e?.partnerPortugueseSince;
  const citizen =
    e?.portuguesePartner === false
      ? false
      : (compare(portugueseSince, (date) => date <= filing) ??
        e?.portuguesePartner);
  const citizenshipTiming = all(
    citizen,
    portugueseSince &&
      since &&
      (portugueseSince <= since ||
        filing > addYears(portugueseSince, p.relationshipYears.value))
      ? true
      : undefined,
  );
  const relationship = all(e?.current, duration, citizenshipTiming);
  const civil = e?.kind === 'civil-partnership';
  const noRelationship = e?.kind === 'none';
  const marriage = e?.kind === 'marriage';
  const knownRelationship = civil || marriage;
  // The amended regulation asks for a marriage registered in Portugal, or a
  // final decision of a Portuguese court, by the time of the declaration.
  const formality = civil
    ? amended
      ? e?.courtDecisionFinal
      : e?.courtRecognition
    : amended
      ? e?.marriageRegistered
      : e?.registrationAccepted;
  const exemptionByTime = compare(since, (from) =>
    old
      ? filing >= addYears(from, p.oldOppositionYears.value.relationship)
      : filing > addYears(from, p.oppositionYears.value.relationship),
  );
  const exception =
    e?.current === true && citizen === true
      ? any(e.commonPortugueseChild, exemptionByTime)
      : undefined;
  const connection = exception === true ? true : reviewed(e?.connectionReview);
  const service =
    !old && exception === true
      ? true
      : e?.serviceReview
        ? reviewed(e.serviceReview)
        : e?.foreignService === 'none' ||
            e?.foreignService === 'technical-or-compulsory'
          ? true
          : undefined;
  const conviction = nationalityCrime(n?.crime, old);
  const suspension = oldSuspension(ctx, n?.crime);
  const oppositionPeriod = old
    ? p.oldOppositionYears.value.period
    : p.oppositionYears.value.period;
  const opposition =
    L(
      `检察院异议期自国籍取得登记起 ${oppositionPeriod} 年。异议例外及联系依所选法律版本判断。`,
      `The opposition period is ${oppositionPeriod} year(s) from registration of acquisition. The applicable law governs effective links and exceptions.`,
    ) +
    (e?.effectiveLinksEvidence && connection === undefined
      ? L(
          ' 已有联系证明，仍待个案判断。',
          ' Evidence of links is available for individual assessment.',
        )
      : '');
  const lasting = L(
    `声明时关系须仍持续且超过 ${p.relationshipYears.value} 年；声明以中央登记处收到之日为准。登记、法院认定或伴侣后取得葡籍的个案须核对。`,
    `The relationship must still subsist at declaration and exceed ${p.relationshipYears.value} years; a declaration is made on the day the Central Registry Office receives it. Check registration, judicial recognition or later acquisition of Portuguese nationality where relevant.`,
  );
  const registered = marriage
    ? L(
        '声明时婚姻须已登记在葡萄牙民事登记（registo civil，国籍条例第 14(1) 条）。',
        'The marriage must already be registered in the Portuguese civil registry (registo civil) at declaration (regulation, article 14(1)).',
      )
    : civil
      ? L(
          '声明前须已有葡萄牙法院认定事实伴侣关系的确定判决（国籍条例第 14(2) 条）。',
          'Before the declaration a final decision of a Portuguese court must have recognised the partnership (regulation, article 14(2)).',
        )
      : L(
          '声明时婚姻须已登记在葡萄牙民事登记，事实伴侣关系须已由葡萄牙法院的确定判决认定（国籍条例第 14(1)–(2) 条）。',
          'At declaration a marriage must already be registered in the Portuguese civil registry, and a de facto partnership recognised by a final decision of a Portuguese court (regulation, article 14(1)–(2)).',
        );
  const main = check(
    civil ? 'G02' : 'G01',
    noRelationship
      ? false
      : !knownRelationship
        ? undefined
        : all(relationship, formality),
    civil ? '事实伴侣年限与法院认定' : '婚姻或事实伴侣资格与年限',
    civil
      ? 'De facto partnership duration and judicial recognition'
      : 'Qualifying relationship and duration',
    [
      lawSrc(civil ? 'art. 3(3)' : 'art. 3(1)–(2)'),
      regulation('art. 14'),
      regulation('art. 32(3), p45'),
      ...(old
        ? []
        : [
            amendment('RNP art. 14(1)–(2), p4'),
            amendment('RNP art. 32(4), p15'),
          ]),
    ],
    ['PD-399'],
    ...(old
      ? [lasting]
      : explain(
          amended && formality
            ? lasting + L('', ' ') + registered
            : registered + (amended ? L('', ' ') + lasting : ''),
          lasting,
        )),
  );
  const waitingForRelationship =
    !e?.pendingApplication &&
    eligibleOn &&
    eligibleOn > at &&
    knownRelationship &&
    all(e?.current, citizenshipTiming, formality) === true;
  return pathway(
    id,
    title,
    [
      ...(waitingForRelationship ? [] : [main]),
      check(
        'G03-CRIME',
        conviction,
        old ? '旧制刑事异议' : seriousConviction[0],
        old
          ? 'Criminal grounds for opposition under the earlier law'
          : seriousConviction[1],
        [
          lawSrc(
            old ? 'art. 9(1)(b), (4), p10' : 'arts. 3(4), 6(1)(f), (14)–(16)',
          ),
          ...(old ? suspension.sources : [amendment('RNP art. 40-B, pp27–28')]),
        ],
        old ? suspension.pending : ['PD-382'],
        (old && suspension.text) || undefined,
      ),
      check(
        'G03-SECURITY',
        reviewed(n?.security),
        ...securityThreat,
        [lawSrc(old ? 'art. 9(1)(d)' : 'arts. 3(4), 6(1)(g)')],
        ['PD-382'],
      ),
      check(
        'G03-SANCTIONS',
        old
          ? n?.sanctions === 'clear'
            ? true
            : undefined
          : reviewed(n?.sanctions),
        ...restrictiveMeasures,
        [lawSrc(old ? 'art. 13(2)–(4)' : 'arts. 3(4), 6(1)(h)')],
        ['PD-382'],
      ),
      check(
        'G04',
        connection,
        '实际联系及异议例外',
        'Effective links and the exception to opposition',
        [
          lawSrc(
            old ? 'arts. 9(1)(a), (2)–(3), 10(1)' : 'arts. 9(1)(a), (2), 10(1)',
          ),
          regulation('art. 56'),
          ...(old
            ? []
            : [amendment('RNP arts. 56, 57(1), (3), pp20–22'), ...transition]),
        ],
        ['PD-399'],
        ...(old
          ? [opposition]
          : explain(
              L(
                `不属例外的，须在声明时附上葡语与文化、公民知识、庄严声明和生计能力的证明（国籍条例第 57(3)(c) 条）。实际联系按这些要求，连同刑事、安全和限制措施衡量（第 56(2)(a) 条）；婚姻或事实伴侣超过 ${p.oppositionYears.value.relationship} 年，或有共同的葡籍子女的，只看刑事、安全和限制措施（第 56(3) 条）。`,
                `Unless an exception applies, attach evidence of Portuguese and culture, civic knowledge, the solemn declaration and means to the declaration of nationality (regulation, article 57(3)(c)). Effective links are measured by these requirements together with crime, security and restrictive measures (article 56(2)(a)); after more than ${p.oppositionYears.value.relationship} years of marriage or partnership, or with a Portuguese child together, only crime, security and restrictive measures count (article 56(3)).`,
              ) +
                (connection ? '' : awaitingRules(ctx)) +
                (amended ? L('', ' ') + opposition : ''),
              opposition,
            )),
      ),
      check(
        'G05',
        service,
        '外国公职或非义务军役异议',
        'Opposition based on foreign public service or voluntary military service',
        [lawSrc('art. 9(1)(c), (2)')],
        ['PD-399'],
      ),
    ],
    {
      waits: waitingForRelationship ? [{ check: main, until: eligibleOn }] : [],
      notes: [
        check(
          'G06',
          e?.documentsReady,
          '声明、出生、关系和刑事记录材料',
          'Declaration, birth, relationship and criminal-record documents',
          [
            regulation(
              'arts. 14(3)–(4), 37(1), 44, 50(1), 57(3)–(4), pp32, 47, 52–53, 55',
            ),
            ...(old
              ? []
              : [
                  amendment(
                    'RNP arts. 14(4)–(6), 32(4), 37(1), 41(1), 42-A, 57(3)–(4), pp4–5, 15, 17–18, 21–22, 29–30',
                  ),
                ]),
          ],
          ['PD-399'],
          ...(old
            ? []
            : explain(
                L(
                  '除出生、关系与刑事记录外，还须有效身份证件，并采集面部图像、指纹和身高（国籍条例第 14(6)、42-A 条）。材料不齐的会被直接驳回，驳回前会先听取你的意见（第 32(4)、41(1) 条）。',
                  'Besides birth, relationship and criminal records you need a valid identity document, and your facial image, fingerprints and height are recorded (regulation, articles 14(6), 42-A). An incomplete declaration is rejected outright, after you have had a chance to respond (articles 32(4), 41(1)).',
                ),
              )),
        ),
        ...(civil
          ? [
              check(
                'G06-PARTNER-STATEMENT',
                compare(
                  e?.partnerStatementDate,
                  (date) =>
                    date <= filing &&
                    date >= addMonths(filing, -p.partnerStatementMonths.value),
                ),
                '事实伴侣近期声明',
                'Recent statement from the Portuguese partner',
                [
                  ...p.partnerStatementMonths.sources,
                  ...(amended ? [amendment('RNP art. 14(5), p5')] : []),
                ],
                ['PD-399'],
              ),
            ]
          : []),
        nationalityFee(ctx, 'G06', filing, false, old),
      ],
      reading: earlierFiling(ctx, filing, amended),
    },
  );
}
