import { unitedStates2026_11 } from '@uk-immigration/policy-data/united-states';
import { addDays, addMonths } from '../dates';
import { afterYears } from '../pilot';
import {
  all,
  any,
  atLeast,
  atMost,
  checksFor,
  checkStatus,
  not,
  reviewed,
  s,
  v,
} from './check';
import type { Answer } from './check';
import type { UsCrime, UsFullRequest, UsPartyMembership } from './types';
import type { IsoDate } from '../types';

const legacy = unitedStates2026_11.values;

export function pettyOffense(crime?: UsCrime): Answer {
  const law = v.crime.value;
  return all(
    atMost(crime?.cimtCount, 1),
    atMost(crime?.cimtMaximumMonths, law.pettyMaxMonths),
    atMost(crime?.cimtSentenceMonths, law.pettySentenceMonths),
  );
}

export function multipleConvictionBar(crime?: UsCrime): Answer {
  return all(
    atLeast(crime?.convictionCount, v.crime.value.multipleConvictions),
    atLeast(
      crime?.combinedSentenceMonths,
      v.crime.value.combinedSentenceMonths,
    ),
  );
}

// Operation of law and essentials of living, which do not exempt a party
// functionary (8 CFR 313.3(c)(2)).
const barsFunctionary = (party?: UsPartyMembership) =>
  party?.exception === 'law' || party?.exception === 'necessities';

export const partySources = (party?: UsPartyMembership) => [
  ...s.attachment,
  ...(barsFunctionary(party) ? s.partyFunctionary : []),
];

/** Whether an exemption for naturalization applies (8 CFR 313.3(b)). */
const partyExemption = (party: UsPartyMembership): Answer =>
  barsFunctionary(party)
    ? not(party.functionary)
    : party.exception && party.exception !== 'none';

export function partyCheck(
  party: UsPartyMembership | undefined,
  date: IsoDate | undefined,
  naturalizing: boolean,
  birth?: IsoDate,
): Answer {
  if (!party?.membership) return undefined;
  if (party.membership === 'none') return true;
  const law = v.party.value;
  // One exemption is enough for naturalization, and age or the years since
  // leaving are exemptions too.
  const exempt = naturalizing
    ? partyExemption(party)
    : party.exception === 'involuntary' || barsFunctionary(party);
  if (exempt) return true;
  if (party.membership === 'former') {
    const endedAsMinor =
      party.ageEnded !== undefined
        ? party.ageEnded < law.minimumAge
        : birth && party.endedOn
          ? party.endedOn < afterYears(birth, law.minimumAge)
          : undefined;
    if (endedAsMinor) return true;
    if (!party.endedOn || (!naturalizing && party.rulingParty === undefined))
      return undefined;
    if (!date) return any(undefined, reviewed(party.waiver));
    const years = naturalizing
      ? law.naturalizationYears
      : party.rulingParty
        ? law.formerRulingYears
        : law.formerYears;
    const anniversary = afterYears(party.endedOn, years);
    if (naturalizing ? date > anniversary : date >= anniversary) {
      return naturalizing
        ? true
        : any(party.noSecurityThreat, reviewed(party.waiver));
    }
    if (endedAsMinor === undefined) return undefined;
  }
  return naturalizing ? exempt : reviewed(party.waiver);
}

/** Whether the party bar applies on a date unless another exemption does. */
const partyBars = (
  { naturalization, dateOfBirth }: UsFullRequest,
  date: IsoDate,
) =>
  partyCheck(
    { ...naturalization?.party, exception: 'none' },
    date,
    true,
    dateOfBirth,
  ) === false;

/**
 * What to answer first while party membership is still to be confirmed for an
 * application received on `receipt`.
 */
export function partyQuestion(
  { naturalization, dateOfBirth }: UsFullRequest,
  receipt: IsoDate,
): [zh: string, en: string] | undefined {
  const party = naturalization?.party;
  if (
    !party?.membership ||
    partyCheck(party, receipt, true, dateOfBirth) !== undefined
  )
    return undefined;
  if (party.membership === 'former' && !party.endedOn)
    return ['请先补填退党日期', 'first enter the date membership ended'];
  return party.exception
    ? [
        '请先回答有没有任过党内职务',
        'first say whether you held a party position',
      ]
    : ['请先回答有没有例外', 'first say whether an exception applies'];
}

/**
 * The years since leaving a party, for an application received on `receipt`:
 * `from` is the first day they no longer bar it. They matter to a former
 * member whom no other exemption is known to cover. `met` is undefined while
 * one is still to be confirmed and would make the difference.
 */
export function partyWait(
  request: UsFullRequest,
  receipt: IsoDate,
):
  { from: IsoDate; met: Answer; detail: [zh: string, en: string] } | undefined {
  const party = request.naturalization?.party;
  if (!party?.endedOn || partyExemption(party)) return undefined;
  const { endedOn } = party;
  const years = v.party.value.naturalizationYears;
  const from = addDays(afterYears(endedOn, years), 1);
  if (!partyBars(request, endedOn) || partyBars(request, from))
    return undefined;
  const ask = partyQuestion(request, receipt);
  return {
    from,
    met: partyCheck(party, receipt, true, request.dateOfBirth),
    detail: [
      `递交前 ${years} 年内有过党籍的不能入籍（INA 313(c)）；退党日期是 ${endedOn}，${ask ? `没有适用例外的，从 ${from} 起满足；有例外的不用等，${ask[0]}` : `这一条从 ${from} 起满足`}。`,
      `Party membership in the ${years} years before filing bars naturalization (INA 313(c)); yours ended on ${endedOn}, so ${ask ? `without an exception this is met from ${from}, and with one there is no wait; ${ask[1]}` : `this is met from ${from}`}.`,
    ],
  };
}

/**
 * The answer on the spouse's citizenship for the whole statutory period (INA
 * 319(a)), or undefined where the date the spouse became a citizen decides.
 * The answer is about the period before the assessment date: while the years
 * still run then, a "no" says just that. A "no" the date does not explain,
 * such as citizenship lost, stands.
 */
export function usSpouseCitizenAnswer({
  marriage,
  naturalization,
  simulationDate,
}: Pick<
  UsFullRequest,
  'marriage' | 'naturalization' | 'simulationDate'
>): Answer {
  const answer = naturalization?.spouse?.spouseCitizenRequiredPeriod;
  const since = marriage?.spouseCitizenSince;
  return answer === false &&
    since &&
    simulationDate < afterYears(since, legacy.spouseYears.value)
    ? undefined
    : answer;
}

/**
 * The first day the spouse has been a citizen for the statutory years, while
 * those years are all the marital union lacks for an application received on
 * `receipt`.
 */
export function spouseWait(
  { marriage, naturalization }: UsFullRequest,
  receipt: IsoDate,
): IsoDate | undefined {
  const union = naturalization?.spouse;
  if (
    !marriage?.spouseCitizenSince ||
    all(
      union?.validMarriage,
      reviewed(union?.livedTogetherRequiredPeriod),
      union?.marriageAndCitizenshipThroughOath,
    ) === false
  )
    return undefined;
  const from = afterYears(
    marriage.spouseCitizenSince,
    legacy.spouseYears.value,
  );
  return receipt < from ? from : undefined;
}

function disabilityClaim(request: UsFullRequest) {
  const claim = request.naturalization?.disability;
  if (claim?.requested !== true)
    return claim?.requested === false ? true : undefined;
  const evidence = all(
    atLeast(claim.months, v.disabilityMonths.value),
    not(claim.illegalDrugCause),
    claim.clinicianCertified,
  );
  return all(
    evidence,
    any(reviewed(claim.englishWaived), reviewed(claim.civicsWaived)),
  );
}

function exemption(
  request: UsFullRequest,
  age: number,
  residence: number,
  date: IsoDate,
): Answer {
  const oldEnough = request.dateOfBirth && afterYears(request.dateOfBirth, age);
  return all(
    oldEnough ? date >= oldEnough : undefined,
    atLeast(request.naturalization?.lprResidenceYears, residence),
  );
}

function statutoryGmc(request: UsFullRequest): Answer {
  const answer = request.naturalization;
  const crime = answer?.statutoryPeriodCrime;
  const law = v.crime.value;
  const cimt = crime?.cimtCount === 0 ? true : pettyOffense(crime);
  const drug =
    crime?.controlledSubstance === 'none'
      ? true
      : crime?.controlledSubstance === 'single-simple-cannabis'
        ? atMost(crime.cannabisGrams, law.cannabisGrams)
        : crime?.controlledSubstance === 'other'
          ? false
          : undefined;
  const benefit = answer?.benefitsAndSupport;
  const benefitsClear =
    benefit === 'clear'
      ? true
      : benefit === 'fraud' || benefit === 'wilful-nonsupport'
        ? false
        : undefined;
  const duiClear = atMost(crime?.duiCount, law.duiPresumptionCount - 1);
  const record = all(
    crime?.unclassifiedRecord === false ? true : undefined,
    duiClear === true ? true : reviewed(answer?.duiPresumptionRebutted),
  );
  return all(
    cimt,
    drug,
    not(atLeast(crime?.confinementDays, law.imprisonmentDays)),
    not(multipleConvictionBar(crime)),
    not(answer?.falseOralTestimony),
    reviewed(answer?.otherGmcBar),
    benefitsClear,
    record,
  );
}

// Pub. L. 119-60 § 535 (SRC-295): from automaticFrom the Director registers
// men under endAge automatically, so a man who turns endAge on or after
// automaticFrom should have been registered. How USCIS treats such a man
// recorded as unregistered is not published (PD-663). Filings decided by
// age alone (under startAge, or at endAge plus the GMC period) are not
// affected.
function automaticRegistration(
  request: UsFullRequest,
  gmcYears: number,
  date: IsoDate,
) {
  const { startAge, endAge, automaticFrom } = v.selective.value;
  const birth = request.dateOfBirth;
  return (
    request.naturalization?.selectiveService === 'required-unregistered' &&
    !!birth &&
    date >= automaticFrom &&
    afterYears(birth, endAge) >= automaticFrom &&
    date >= afterYears(birth, startAge) &&
    date < afterYears(birth, endAge + gmcYears)
  );
}

function selectiveService(
  request: UsFullRequest,
  gmcYears: number,
  date: IsoDate,
): Answer {
  const answer = request.naturalization;
  const { startAge, endAge } = v.selective.value;
  const birth = request.dateOfBirth;
  if (
    answer?.selectiveService === 'registered' ||
    answer?.selectiveService === 'not-required'
  )
    return true;
  if (birth && date < afterYears(birth, startAge)) return true;
  if (birth && date >= afterYears(birth, endAge + gmcYears)) return true;
  if (!birth || answer?.selectiveService !== 'required-unregistered')
    return undefined;
  if (date < afterYears(birth, endAge))
    return automaticRegistration(request, gmcYears, date) ? undefined : false;
  return reviewed(answer.selectiveNonWillful);
}

export function naturalizationChecks(
  request: UsFullRequest,
  receipt: IsoDate,
  possiblePaperReceipt: IsoDate,
) {
  const check = checksFor(request);
  const a = request.naturalization;
  const date = receipt;
  const military = request.pathway === 'US-MILITARY';
  const hostilities = military && request.military?.basis === 'hostilities';
  const spouse = request.pathway === 'US-SPOUSE';
  const gmcYears = military
    ? hostilities
      ? v.military.value.hostilitiesGmcYears
      : v.military.value.peacetimeGmcYears
    : spouse
      ? legacy.spouseYears.value
      : legacy.naturalizationYears.value;
  const age = hostilities
    ? true
    : request.dateOfBirth
      ? date >= afterYears(request.dateOfBirth, legacy.minAge.value)
      : undefined;
  const languageAt = (on: IsoDate) =>
    any(
      ...v.englishExemptions.value.map((rule) =>
        exemption(request, rule.age, rule.lprYears, on),
      ),
    );
  const languageAtReceipt = languageAt(receipt);
  const uncertainLanguage =
    languageAtReceipt !== languageAt(possiblePaperReceipt);
  const englishWaived =
    a?.disability?.requested === true
      ? all(disabilityClaim(request), reviewed(a.disability.englishWaived))
      : a?.disability?.requested === false
        ? false
        : undefined;
  const civicsWaived =
    a?.disability?.requested === true
      ? all(disabilityClaim(request), reviewed(a.disability.civicsWaived))
      : a?.disability?.requested === false
        ? false
        : undefined;
  const english = any(
    a?.english === 'passed'
      ? true
      : a?.english === 'failed'
        ? false
        : undefined,
    uncertainLanguage ? undefined : languageAtReceipt,
    englishWaived,
  );
  const civics = v.civicsTest.value;
  const specialAt = (on: IsoDate) =>
    exemption(request, civics.special.age, civics.special.lprYears, on);
  const specialAtReceipt = specialAt(receipt);
  const uncertainSpecial = specialAtReceipt !== specialAt(possiblePaperReceipt);
  const special = uncertainSpecial ? undefined : specialAtReceipt;
  const currentVersion = receipt >= civics.switchDate;
  const paperCurrentVersion = possiblePaperReceipt >= civics.switchDate;
  const version =
    currentVersion === paperCurrentVersion
      ? currentVersion
        ? civics.current
        : civics.old
      : undefined;
  const test = special ? civics.special : version;
  const score = a?.civicsCorrect;
  const scored = !test
    ? undefined
    : special === undefined && score !== undefined
      ? score >= test.correct
        ? true
        : score < civics.special.correct
          ? false
          : undefined
      : atLeast(score, test.correct);
  const civicsResult = any(
    civicsWaived,
    a?.civics === 'passed'
      ? true
      : a?.civics === 'failed'
        ? false
        : a?.civics === 'retest' || a?.civics === 'preparing'
          ? undefined
          : scored,
  );
  const felony = a?.aggravatedFelonyConvictedOn;
  const laterFelony =
    felony &&
    felony !== 'none' &&
    felony !== 'unclassified' &&
    felony > receipt;
  const noFelony =
    !felony || felony === 'unclassified' || laterFelony
      ? undefined
      : felony === 'none' || felony < v.aggravatedFelony.value.from;
  const lpr =
    hostilities && request.military?.qualifyingLocationAtEnlistment === true
      ? true
      : reviewed(a?.lawfulAdmission);
  const noFinalOrder =
    a?.removalProcess === 'final' || a?.removalProcess === 'pending'
      ? military
        ? undefined
        : false
      : a?.removalProcess === 'none'
        ? true
        : undefined;
  // Outside military naturalization the years since leaving a party are a time
  // requirement (US-TIME-PARTY), so they are not held against this one.
  const wait = partyWait(request, date);
  const party =
    !military && wait?.met === false
      ? true
      : partyCheck(a?.party, date, true, request.dateOfBirth);
  const attachment = all(a?.constitutionalAttachment, party);
  const oath =
    a?.oath === 'willing' || a?.oath === 'affirmation'
      ? true
      : a?.oath === 'refuses'
        ? false
        : a?.oath
          ? reviewed(a.oathApproval)
          : undefined;
  const conditionsExempt = request.conditional === 'none' || hostilities;
  const filingLpr = all(
    military && !hostilities ? true : lpr,
    noFinalOrder,
    conditionsExempt || a?.conditionalStatusResolved !== undefined || undefined,
  );
  const marital = spouse ? a?.spouse : undefined;
  const citizenshipSince = spouse
    ? request.marriage?.spouseCitizenSince
    : undefined;
  const spouseAtFiling = all(
    marital?.validMarriage,
    reviewed(marital?.livedTogetherRequiredPeriod),
    usSpouseCitizenAnswer(request) ??
      (citizenshipSince
        ? receipt >= afterYears(citizenshipSince, legacy.spouseYears.value)
        : undefined),
  );
  const spouseYearsOn =
    spouseAtFiling === false ? spouseWait(request, receipt) : undefined;
  const selective = v.selective.value;
  const automatic = automaticRegistration(request, gmcYears, receipt);
  const edition = v.n400FormEdition.value;
  return [
    check(
      'C01-AGE',
      '入籍最低年龄',
      'Minimum age for naturalization',
      age,
      [...s.age, ...(military ? s.military : [])],
      'PD-279',
      hostilities
        ? [
            '敌对时期军人入籍免最低年龄。',
            'Hostilities-based military naturalization has no minimum age.',
          ]
        : [
            `递交日须年满 ${legacy.minAge.value} 岁。`,
            `You must be at least ${legacy.minAge.value} on the filing date.`,
          ],
    ),
    check(
      'C02-LAWFUL-LPR',
      '合法取得永居及递解程序',
      'Lawful permanent residence and removal proceedings',
      all(
        lpr,
        noFinalOrder,
        conditionsExempt || a?.conditionalStatusResolved === true
          ? true
          : undefined,
      ),
      s.lpr,
      'PD-274',
      [
        '核对合法取得永居及递解记录。条件身份仍有效且移除条件申请待决时，可以递交 N-400。除适用例外外，USCIS 须在核准 N-400 前处理移除条件。',
        'Check lawful permanent residence and removal proceedings. A pending petition to remove conditions with status maintained permits N-400 filing. Unless an exception applies, USCIS must resolve the conditions before approving N-400.',
      ],
      checkStatus(filingLpr),
    ),
    check(
      'C03-ENGLISH',
      '英语读写与口语',
      'English reading, writing and speaking',
      english,
      [...s.english, ...s.paperReceipt],
      uncertainLanguage ? 'PD-271' : 'PD-275',
      uncertainLanguage && english === undefined
        ? [
            '纸质与网上收件日跨越英语豁免的年龄门槛。请确认实际收件日。',
            'The paper and online receipt dates straddle the age threshold for an English exemption. Confirm the actual receipt date.',
          ]
        : [
            `需要通过现场评估，或符合年龄／居美年限或医学例外。读、写各最多 ${v.englishTest.value.sentences} 句，分别答对 ${v.englishTest.value.correct} 句。`,
            `Meet the interview standard or an age/residence or medical exception. Reading and writing each require ${v.englishTest.value.correct} correct sentence out of up to ${v.englishTest.value.sentences}.`,
          ],
      'NOT_APPLICABLE',
    ),
    check(
      'C04-CIVICS',
      '美国历史与政府公民考试',
      'U.S. history and government civics test',
      civicsResult,
      s.civics,
      'PD-271',
      a?.civics === 'retest'
        ? [
            `重考通常在首次面谈后 ${civics.retestDays.earliest}–${civics.retestDays.latest} 天安排，具体日期待通知。`,
            `A retest is usually scheduled ${civics.retestDays.earliest}–${civics.retestDays.latest} days after the first interview. Await the notice.`,
          ]
        : uncertainSpecial
          ? [
              '纸质与网上收件日跨越简版考试的年龄门槛。请确认实际收件日。',
              'Paper and online receipt dates straddle the age threshold for special consideration. Confirm the actual receipt date.',
            ]
          : test
            ? [
                `适用题库 ${test.bank} 题，最多问 ${test.asked} 题，答对 ${test.correct} 题。简版资格按 N-400 收件日的年龄与累计在美永居年限核对。`,
                `The indicated bank has ${test.bank} questions, with up to ${test.asked} asked and ${test.correct} correct required. Special consideration uses age and cumulative U.S. residence as an LPR on the N-400 receipt date.`,
              ]
            : [
                '纸质与网上收件日跨越题库切换日。请先确认实际收件日。',
                'Paper and online receipt dates straddle the civics test change. Confirm the receipt date first.',
              ],
      'NOT_APPLICABLE',
    ),
    {
      ...check(
        'C05-N648',
        '医学残障考试例外',
        'Medical disability exception for testing',
        a?.disability?.requested === true ? disabilityClaim(request) : true,
        s.disability,
        'PD-275',
        [
          `申请 N-648 须由合资格医师或临床心理学家证明障碍持续或预计持续至少 ${v.disabilityMonths.value} 个月，并由 USCIS 确定免试范围。`,
          `For N-648, a qualified physician or clinical psychologist must certify a qualifying impairment lasting or expected to last at least ${v.disabilityMonths.value} months. USCIS decides which tests are excused.`,
        ],
      ),
      ...(a?.disability?.requested !== true ? { applicable: false } : {}),
      informational: true as const,
    },
    check(
      'C06-GMC',
      '良好品格全貌审查',
      'Good moral character in the totality of circumstances',
      reviewed(a?.goodMoralCharacter),
      s.gmc,
      'PD-263',
      [
        `审查递交前 ${gmcYears} 年至宣誓的品格，兼顾期外行为及正面证据。`,
        `The review covers the ${gmcYears} years before filing through the oath and considers earlier conduct and positive evidence.`,
      ],
    ),
    check(
      'C07-PERMANENT-GMC-BARS',
      '永久性品格禁令',
      'Permanent good-moral-character bars',
      all(not(a?.murderConviction), noFelony, not(a?.persecutionBar)),
      s.gmcPermanent,
      'PD-269',
      [
        '核对谋杀、法定日期起定罪的加重重罪、迫害及其他永久禁令。罪名未经移民法律分类时待复核。',
        'Check murder, aggravated felony convictions from the statutory date and persecution-related permanent bars. Unclassified offenses require review.',
      ],
      laterFelony
        ? checkStatus(all(not(a?.murderConviction), not(a?.persecutionBar)))
        : undefined,
    ),
    check(
      'C08-STATUTORY-GMC-BARS',
      '期间品格禁令、福利与扶养',
      'Statutory-period GMC bars, benefits and support',
      statutoryGmc(request),
      s.gmcConditional,
      ['PD-262', 'PD-263', 'PD-269'],
      [
        `核对监禁、CIMT、毒品、虚假口头证言、扶养与福利欺诈。多次酒驾须个案判断。${date >= v.gmcBenefitsFrom.value ? '有意减工保留福利按新版备忘录评估。' : ''}`,
        `Check confinement, CIMTs, controlled substances, false oral testimony, support and benefit fraud. Repeated DUI requires individual review.${date >= v.gmcBenefitsFrom.value ? ' The new memorandum addresses reducing work to keep benefits.' : ''}`,
      ],
    ),
    check(
      'C09-ATTACHMENT',
      '宪法依附与极权党籍',
      'Constitutional attachment and totalitarian-party membership',
      attachment,
      partySources(a?.party),
      'PD-275',
      attachment === undefined && party === undefined
        ? a?.party?.membership === 'former' && !a.party.endedOn
          ? [
              `请补填退党日期，才能核对递交时退党是否已满 ${v.party.value.naturalizationYears} 年。不满的，要有适用的例外才能入籍（8 CFR 313.3）。`,
              `Enter the date membership ended, so that the ${v.party.value.naturalizationYears} years before filing can be checked. If it ended within them, you need an exception to naturalize (8 CFR 313.3).`,
            ]
          : partyBars(request, date)
            ? [
                `请确认有没有适用的例外（8 CFR 313.3）：没有的，现党员和递交前 ${v.party.value.naturalizationYears} 年内退党的都不能入籍；例外是依法律自动成为党员或为获取生活必需的，还要确认有没有任过党内职务。`,
                `Confirm whether an exception applies (8 CFR 313.3): without one, current members and anyone who left in the ${v.party.value.naturalizationYears} years before filing cannot naturalize; for membership by operation of law or for necessities of life, also confirm whether you held a party position.`,
              ]
            : undefined
        : party === false && a?.constitutionalAttachment !== false
          ? wait?.detail
          : undefined,
    ),
    check(
      'C10-SELECTIVE-SERVICE',
      'Selective Service 兵役登记',
      'Selective Service registration',
      selectiveService(request, gmcYears, receipt),
      s.selective,
      automatic ? 'PD-663' : 'PD-275',
      automatic
        ? [
            `${selective.automaticFrom} 起，年满 ${selective.startAge} 岁、未满 ${selective.endAge} 岁的男性由 Selective Service 自动登记，到 ${selective.automaticFrom} 当天或之后才满 ${selective.endAge} 岁的男性本应已被登记。这些人记录为未登记时，USCIS 怎样认定尚未公布；已满 ${selective.endAge} 岁的另按未登记是否明知或故意核对。`,
            `From ${selective.automaticFrom}, the Selective Service System registers men aged at least ${selective.startAge} and under ${selective.endAge} automatically, so a man who turns ${selective.endAge} on or after ${selective.automaticFrom} should have been registered. USCIS has not said how it treats such a man recorded as unregistered; for one already ${selective.endAge} or older, whether the failure to register was knowing and willful is also checked.`,
          ]
        : [
            '曾须登记者应核对是否已登记、是否仍可补登、以及明知或故意不登记是否落在本路径的品格期间。',
            'If registration was required, check enrollment, whether late registration is still possible, and whether a knowing or willful failure falls within this route’s GMC period.',
          ],
    ),
    check(
      'C11-MILITARY-BARS',
      '战时逃兵与外国人身份免役禁令',
      'Wartime desertion and alienage-based service exemption bars',
      reviewed(a?.warDesertionOrAlienageExemption),
      s.militaryBars,
      'PD-275',
    ),
    check(
      'C12-OATH',
      '宣誓效忠及放弃贵族头衔',
      'Oath of Allegiance and renunciation of titles',
      all(oath, a?.titlesRenounced),
      s.oath,
      'PD-275',
      [
        '可用郑重声明。持械或非战斗军役誓词的修正、医学免誓须审定；文职国家工作誓词不可单独删去。',
        'An affirmation is allowed. Modifications for arms or noncombatant service and a disability waiver require approval. The civilian national service clause cannot be removed on its own.',
      ],
      'NOT_APPLICABLE',
    ),
    ...(spouse
      ? [
          check(
            'C13-MARITAL-UNION',
            '有效婚姻、配偶公民身份和共同生活',
            'Valid marriage, spouse’s citizenship and marital union',
            all(spouseAtFiling, marital?.marriageAndCitizenshipThroughOath),
            s.spouse,
            'PD-274',
            [
              `${spouseYearsOn ? `配偶 ${citizenshipSince} 成为美国公民，到 ${spouseYearsOn} 才满 ${legacy.spouseYears.value} 年。` : ''}同住期算到递交日。婚姻和配偶公民身份须持续至宣誓。`,
              `${spouseYearsOn ? `Your spouse is a U.S. citizen from ${citizenshipSince} and reaches the required ${legacy.spouseYears.value} years on ${spouseYearsOn}. ` : ''}The marital-union period runs to filing. The marriage and the spouse’s U.S. citizenship must continue through the oath.`,
            ],
            checkStatus(spouseAtFiling),
          ),
        ]
      : []),
    check(
      'C14-TRUTHFULNESS',
      '申请披露与归化撤销风险',
      'Application disclosure and denaturalization',
      a?.truthfulApplication,
      s.district,
      'PD-274',
    ),
    {
      ...check(
        'N400-EDITION',
        'N-400 表格版次',
        'Form N-400 edition',
        true,
        s.n400FormEdition,
        undefined,
        [
          `USCIS 自 ${edition.requiredFrom} 起只收 ${edition.current} 版 N-400，此前也可用 ${edition.previous} 版。纸质件看邮戳日期，网上递交看提交日期。`,
          `From ${edition.requiredFrom}, USCIS accepts only the ${edition.current} edition of Form N-400. Until then the ${edition.previous} edition is also accepted. The postmark date counts for paper filings and the submission date for online filings.`,
        ],
      ),
      informational: true as const,
    },
    ...(!military ||
    (!hostilities && lateMilitaryFiling(request, receipt) !== false)
      ? [
          check(
            'C14-RESIDENCE-THROUGH-OATH',
            '持续居住至宣誓',
            'Continuous residence through the oath',
            a?.residenceThroughOath,
            s.gmc,
            'PD-274',
            undefined,
            'NOT_APPLICABLE',
          ),
        ]
      : []),
  ];
}

function lateMilitaryFiling(request: UsFullRequest, date: IsoDate): Answer {
  const separated = request.military?.separatedOn;
  return separated === 'serving'
    ? false
    : separated
      ? date > addMonths(separated, v.military.value.lateFilingMonths)
      : undefined;
}

export function militaryChecks(request: UsFullRequest, date: IsoDate) {
  const check = checksFor(request);
  const a = request.military;
  const law = v.military.value;
  const overlap = a?.service?.some(
    ({ from, to }) =>
      from <= date &&
      law.hostilities.some(
        ([began, ended]) =>
          !!began &&
          began <= date &&
          (!ended || from <= ended) &&
          (!to || to >= began),
      ),
  );
  const service =
    a?.basis === 'hostilities'
      ? overlap
      : a?.basis === 'peacetime'
        ? atLeast(a.honorableServiceYears, law.serviceYears)
        : undefined;
  const location =
    a?.basis === 'hostilities'
      ? any(
          reviewed(request.naturalization?.lawfulAdmission),
          a.qualifyingLocationAtEnlistment,
        )
      : a?.basis === 'peacetime'
        ? a.lprAtInterview
        : undefined;
  const certification =
    a?.evidence === 'none'
      ? false
      : a?.evidence && a.separatedOn
        ? a.separatedOn === 'serving' || a.separatedOn > date
          ? a.evidence === 'n426'
          : a.evidence === 'dd214-or-ngb22'
        : undefined;
  const late = lateMilitaryFiling(request, date);
  return [
    check(
      'C43-SERVICE',
      '适用服役期、军种与荣誉服役',
      'Qualifying period, component and honorable military service',
      all(service, a?.eligibleServiceComponent, a?.honorableService),
      s.military,
      'PD-279',
    ),
    check(
      'C43-LPR-OR-ENLISTMENT',
      '面谈时永居或合资格入伍地点',
      'LPR status at examination or qualifying enlistment location',
      location,
      s.military,
      'PD-279',
      undefined,
      a?.basis === 'peacetime' ? 'NOT_APPLICABLE' : undefined,
    ),
    check(
      'C43-CERTIFICATION',
      '军方服役认证与背景核查',
      'Military certification and background checks',
      all(certification, reviewed(a?.backgroundCheck)),
      s.military,
      'PD-279',
      undefined,
      checkStatus(certification),
    ),
    check(
      'C43-FILING-BASIS',
      '在役或退役后递交的居住规则',
      'Residence rules when filing in service or after separation',
      a?.basis === 'hostilities'
        ? true
        : a?.basis === 'peacetime' && late !== undefined
          ? true
          : undefined,
      s.military,
      'PD-279',
      [
        '敌对时期免连续居住和实际居住。和平时期退役逾期递交须核对通常的居住条件与合资格服役期间抵算。',
        'Hostilities cases are exempt from continuous residence and physical presence. A late peacetime filing requires the ordinary residence assessment and credit for qualifying service.',
      ],
    ),
    ...(a?.basis === 'peacetime' && late === true
      ? [
          check(
            'C43-LATE-RESIDENCE',
            '退役逾期递交的服役期间抵算',
            'Residence credit for a late filing after separation',
            a.lateResidenceMet,
            s.military,
            'PD-279',
          ),
        ]
      : []),
  ];
}
