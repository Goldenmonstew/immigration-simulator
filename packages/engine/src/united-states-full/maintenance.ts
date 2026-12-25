import type { SourceRef } from '@uk-immigration/policy-data';
import { unitedStates2026_11 } from '@uk-immigration/policy-data/united-states';
import { addDays, addMonths, daysBetween } from '../dates';
import { afterYears } from '../pilot';
import type { IsoDate } from '../types';
import type { UsTrip } from '../united-states';
import { withCdcEntryOrder } from './admission';
import {
  all,
  any,
  atLeast,
  atMost,
  checksFor,
  checkStatus,
  not,
  physicalPresenceAtReceipt,
  reviewed,
  s,
  v,
} from './check';
import type { Answer } from './check';
import type {
  UsConditionsAnswers,
  UsFullRequest,
  UsInvestmentAnswers,
  UsTravelAnswers,
} from './types';

const legacy = unitedStates2026_11.values;

export function jobsCheck(a?: UsInvestmentAnswers) {
  const law = v.eb5.value;
  const hours = atLeast(a?.minimumWeeklyHours, law.weeklyHours);
  const count = atLeast(a?.qualifyingJobs, law.jobs);
  const regional =
    a?.regionalCenter === false
      ? true
      : a?.regionalCenter === true
        ? all(
            atMost(a.indirectJobsPct, law.indirectMaxPct),
            atMost(
              a.shortConstructionIndirectJobsPct,
              law.shortConstructionIndirectMaxPct,
            ),
          )
        : undefined;
  return all(count, hours, regional);
}

const { photos, fingerprintCards, fingerprintMinAge, fingerprintMaxAge } =
  v.i751OverseasItems.value;
/** What people living abroad on orders add to Form I-751. */
const overseasItems = [
  `请愿人和随同家属每人须附 ${photos} 张护照照片；${fingerprintMinAge} 至 ${fingerprintMaxAge} 岁的，每人另附 ${fingerprintCards} 张 FD-258 指纹卡。`,
  `include ${photos} passport-style photos for the petitioner and each dependent, and ${fingerprintCards} fingerprint cards (Form FD-258) for each of them aged ${fingerprintMinAge} to ${fingerprintMaxAge}.`,
];

/**
 * Whether orders abroad keep a joint I-751 on time after its usual period.
 * They suspend the period (INA 216(g)(1)), and USCIS starts it on the return
 * (USCIS-PM 6.I.3(D)). Orders that began before the period give the same last
 * day either way. Orders that began inside it leave the days in between open.
 * People who live abroad on the orders when they file add the form's items.
 */
export function overseasFiling(
  a: NonNullable<UsConditionsAnswers['marriage']>,
  period: { opens: IsoDate; closes: IsoDate; receipt: IsoDate },
  lastDay: (day: IsoDate) => IsoDate,
): {
  onTime: Answer;
  detail?: [zh: string, en: string];
  sources?: SourceRef[];
} {
  const { opens, closes, receipt } = period;
  const { overseasFrom: from, overseasUntil: until } = a;
  const days = legacy.conditionsWindowDays.value;
  if (a.overseasOrders === false) return { onTime: false };
  if (a.overseasOrders === undefined)
    return {
      onTime: undefined,
      detail: [
        `请确认在递交期（${opens} 至 ${closes}）内，你、一起递交的配偶或继父母是否奉美军或联邦政府命令驻外。驻外期间，I-751 的 ${days} 天递交期暂停计算（INA 216(g)(1)）。`,
        `Confirm whether you, the spouse filing with you or a stepparent was abroad on U.S. military or federal government orders during the filing period (${opens} to ${closes}). The ${days}-day period for Form I-751 is suspended during such a posting (INA 216(g)(1)).`,
      ],
    };
  if (
    (from && from > closes) ||
    (until && until !== 'still-posted' && until < opens)
  )
    return {
      onTime: false,
      detail: [
        `所填驻外时间没有落在递交期（${opens} 至 ${closes}）内，期限不变。逾期递交须证明有正当理由。`,
        `The posting dates fall outside the filing period (${opens} to ${closes}), so the deadline does not change. A late petition needs good cause.`,
      ],
    };
  const posted = until && (until === 'still-posted' || receipt <= until);
  const items = posted
    ? [
        `奉令住在境外的，递交时${overseasItems[0]}`,
        ` If you live abroad on the orders when you file, ${overseasItems[1]}`,
      ]
    : ['', ''];
  const sources = posted ? v.i751OverseasItems.sources : undefined;
  if (from && until === 'still-posted')
    return {
      onTime: true,
      detail: [
        `驻外期间 ${days} 天的递交期暂停计算，也可以在驻外期间递交（INA 216(g)(1)）。${items[0]}`,
        `The ${days}-day filing period is suspended during the posting, and the petition can be filed during it (INA 216(g)(1)).${items[1]}`,
      ],
      sources,
    };
  const latest =
    until && until !== 'still-posted' ? addDays(until, days) : undefined;
  if (latest && receipt > lastDay(latest))
    return {
      onTime: false,
      detail: [
        `算上驻外期间的暂停，递交期也已在 ${lastDay(latest)} 结束。逾期递交须证明有正当理由。`,
        `Even allowing for the posting, the filing period ended on ${lastDay(latest)}. A late petition needs good cause.`,
      ],
    };
  if (!latest || !from)
    return {
      onTime: undefined,
      detail: [
        `请补齐驻外的开始日和结束日，才能算出最后递交日。驻外期间，I-751 的 ${days} 天递交期暂停计算（INA 216(g)(1)）。`,
        `Enter when the posting started and ended so that the last filing day can be worked out. The ${days}-day period for Form I-751 is suspended during the posting (INA 216(g)(1)).`,
      ],
    };
  // Days of the period that had run before the orders.
  const used = Math.max(0, daysBetween(opens, from));
  const last = lastDay(addDays(latest, -used));
  return receipt <= last
    ? {
        onTime: true,
        detail: [
          `递交期在驻外期间暂停，返美或离职后继续计算，最晚到 ${last}（INA 216(g)(1)）。${items[0]}`,
          `The filing period was suspended during the posting and runs again after the return or the end of service, until ${last} (INA 216(g)(1)).${items[1]}`,
        ],
        sources,
      }
    : {
        onTime: undefined,
        detail: [
          `请向 USCIS 确认最后递交日是 ${last} 还是 ${lastDay(latest)}。驻外前递交期已过了 ${used} 天：法条从那里接着算，得出前一个日子（INA 216(g)(1)）；USCIS 政策手册从返美或离职后才开始算，得出后一个。`,
          `Confirm with USCIS whether the last filing day is ${last} or ${lastDay(latest)}. ${used} days of the period had run before the posting. The statute counts on from there, which gives the earlier date (INA 216(g)(1)). The USCIS Policy Manual starts the period after the return or the end of service, which gives the later one.`,
        ],
      };
}

/** The interview first. Gap lists show one sentence, so the rest joins it. */
function withInterview(
  interview: Answer,
  other?: [zh: string, en: string],
): [zh: string, en: string] {
  const [zh, en] =
    interview === false
      ? [
          '面谈要求没有满足，也没有获免',
          'The interview requirement has not been met or waived',
        ]
      : [
          '请确认面谈要求已满足或获免',
          'Confirm that the interview requirement has been met or waived',
        ];
  return other
    ? [
        `${zh}；${other[0]}`,
        `${en}; ${other[1][0].toLowerCase()}${other[1].slice(1)}`,
      ]
    : [`${zh}。`, `${en}.`];
}

export function conditionChecks(
  request: UsFullRequest,
  decision: IsoDate,
  /** The filing period check already lists what to add abroad. */
  itemsListed: boolean,
) {
  const check = checksFor(request);
  if (request.conditional === 'investor') {
    const a = request.conditions?.investor;
    const law = v.eb5.value;
    const edition = v.i829FormEdition.value;
    const residentSince =
      request.principalConditional ?? request.permanentResident;
    const originalReceipt = a?.originalPetitionFiledOn;
    const documentedPetition =
      originalReceipt &&
      originalReceipt <= decision &&
      (!residentSince || originalReceipt <= residentSince);
    const preRia = documentedPetition && originalReceipt < law.rulesFrom;
    const sustained = documentedPetition
      ? preRia
        ? reviewed(a?.continuousInvestmentDuringConditionalResidence)
        : atLeast(a?.sustainmentYears, law.sustainmentYears)
      : undefined;
    const capitalEvidence = all(
      sustained,
      a?.atRisk,
      reviewed(a?.requiredCapitalFullyInvested),
      reviewed(a?.lawfullySourcedFunds),
    );
    const anniversary =
      preRia && residentSince
        ? afterYears(residentSince, legacy.conditionalYears.value)
        : undefined;
    const approvalRequirementDate =
      capitalEvidence === true && anniversary && decision < anniversary
        ? anniversary
        : undefined;
    return [
      {
        ...check(
          'C17-CAPITAL',
          '投资本金及持续在险',
          'Capital invested and sustained at risk',
          approvalRequirementDate ? false : capitalEvidence,
          [...s.i829, ...s.eb5],
          'PD-278',
          approvalRequirementDate
            ? [
                `如资金继续在险，旧法规定的条件居留投资期在 ${approvalRequirementDate} 届满。`,
                `If the capital remains at risk, the pre-RIA sustainment period ends on ${approvalRequirementDate}.`,
              ]
            : undefined,
          approvalRequirementDate ? 'MET' : undefined,
        ),
        ...(approvalRequirementDate ? { approvalRequirementDate } : {}),
      },
      check(
        'C17-I829-PAPER',
        'I-829 纸质递交',
        'Paper filing for I-829',
        request.fees?.channel !== 'online',
        [...s.i829, ...v.i829FormEdition.sources],
        'PD-094',
        [
          `I-829 须纸质递交。USCIS 自 ${edition.requiredFrom} 起只接受新版 ${edition.current}；过渡期间也可使用 ${edition.previous} 版。`,
          `File Form I-829 on paper. From ${edition.requiredFrom}, USCIS accepts only the new ${edition.current} edition. The ${edition.previous} edition is also accepted during the transition.`,
        ],
      ),
      check(
        'C17-JOBS',
        'EB-5 合资格就业与合理期限',
        'EB-5 qualifying employment and reasonable time',
        any(jobsCheck(a), reviewed(a?.jobsAccepted)),
        [...s.i829, ...s.eb5],
        'PD-278',
        [
          `通常须创造至少 ${law.jobs} 个每周至少 ${law.weeklyHours} 小时的合资格岗位。合理期限、保留岗位或例外由 USCIS 审定。`,
          `Generally, create at least ${law.jobs} qualifying jobs of at least ${law.weeklyHours} hours weekly. USCIS assesses reasonable time, retained jobs and exceptions.`,
        ],
      ),
    ];
  }
  const a = request.conditions?.marriage;
  const lpr = request.principalConditional ?? request.permanentResident;
  const married = a?.marriedOn ?? request.marriage?.married;
  const applies =
    married && lpr
      ? married <= lpr &&
        lpr < afterYears(married, legacy.conditionalYears.value)
      : undefined;
  const unsigned = a?.filing === 'joint' && a.spouseJoins === false;
  const basis =
    a?.filing === 'joint'
      ? unsigned
        ? a.petitionerDeployed
        : a.spouseJoins
      : a?.filing === 'separate-child'
        ? any(
            request.separatePetition,
            request.principalConditional && request.permanentResident
              ? daysBetween(
                  request.principalConditional,
                  request.permanentResident,
                ) > legacy.childConcurrentDays.value
              : undefined,
          )
        : a?.filing
          ? reviewed(a.waiverBasis)
          : undefined;
  const filing = all(not(a?.finalRemovalOrder), basis);
  const interview = reviewed(a?.interviewRequirement);
  const petition = all(filing, interview);
  const deployed: [zh: string, en: string] | undefined =
    !unsigned || petition === false
      ? undefined
      : a.petitionerDeployed
        ? [
            '须附上配偶派驻境外的证明，以及表格说明要求的证据。请愿配偶是美国公民、随美军现役派驻境外的，没有其签名的 I-751 也会受理。',
            'Include evidence of your spouse’s assignment abroad and the evidence the form instructions require. USCIS accepts Form I-751 without the signature of a U.S. citizen petitioner deployed on active duty with the U.S. armed forces.',
          ]
        : [
            '请确认没有签名的配偶是不是美国公民、随美军现役派驻境外。是的话，附上派驻证明，没有其签名的 I-751 也会受理；不是的话，联名递交须有配偶签名。',
            'Confirm whether the spouse who has not signed is a U.S. citizen deployed abroad on active duty with the U.S. armed forces. If so, USCIS accepts Form I-751 without that signature, with evidence of the assignment. If not, a joint petition needs the spouse’s signature.',
          ];
  const waivers: [zh: string, en: string] = [
    '死亡、最终离婚或撤销、家暴或极端残忍、以及条件居留期间出现的极端困难各有不同举证条件。',
    'Death, final divorce or annulment, battery or extreme cruelty, and extreme hardship arising during conditional residence have distinct evidence requirements.',
  ];
  // What the petition lacks besides the interview.
  const other: [zh: string, en: string] | undefined =
    deployed ??
    (filing
      ? undefined
      : a?.finalRemovalOrder
        ? ['已有最终递解令。', 'There is a final removal order.']
        : !basis
          ? a?.filing === 'joint'
            ? [
                '联名递交须有配偶签名。',
                'A joint petition needs the spouse’s signature.',
              ]
            : [
                `单独递交或申请豁免的，须证明依据成立。${waivers[0]}`,
                `A separate petition or waiver needs evidence of its basis. ${waivers[1]}`,
              ]
          : interview === false
            ? undefined
            : [
                '请确认没有最终递解令。',
                'Confirm that there is no final removal order.',
              ]);
  const [zh, en] = interview
    ? (other ?? waivers)
    : withInterview(interview, other);
  return [
    check(
      'C15-BONA-FIDE-MARRIAGE',
      '条件身份与善意婚姻',
      'Conditional residence and bona fide marriage',
      all(
        applies,
        a?.filing === 'hardship'
          ? true
          : all(reviewed(a?.bonaFide), not(a?.improperConsideration)),
      ),
      s.marriage,
      'PD-274',
    ),
    check(
      'C16-I751-FILING',
      'I-751 联名、单独递交或豁免',
      'I-751 joint filing, separate child petition or waiver',
      petition,
      [
        ...s.marriageWaiver,
        ...(deployed ? s.deployedPetitioner : []),
        ...(itemsListed ? [] : v.i751OverseasItems.sources),
      ],
      'PD-274',
      // Only a late joint petition is asked about orders abroad.
      itemsListed
        ? [zh, en]
        : [
            `${zh}只有奉美军或联邦政府命令住在境外的人，递交时要多交两样：${overseasItems[0]}`,
            `${en} Only if you live abroad on U.S. military or federal government orders when you file, ${overseasItems[1]}`,
          ],
      checkStatus(filing),
    ),
  ];
}

type ReturnFacts = Pick<
  UsFullRequest,
  'permanentResident' | 'trips' | 'travel'
>;
const residentTrips = ({ permanentResident, trips }: ReturnFacts) =>
  trips?.filter(
    (trip) => !permanentResident || trip.returned > permanentResident,
  );
const latestReturn = (trips: UsTrip[] = []) =>
  trips.reduce<UsTrip | undefined>(
    (latest, trip) =>
      !latest || trip.returned > latest.returned ? trip : latest,
    undefined,
  );
const yearAway = (trip: UsTrip) =>
  trip.returned >= afterYears(trip.departed, legacy.greenCardReturnYears.value);

/**
 * Whether the green card had expired or the latest absence reached a year, so
 * that it serves for the return only under 8 CFR 211.1(a)(6).
 */
export function usesUsOfficialOrders(request: ReturnFacts) {
  const trips = residentTrips(request);
  const latest = latestReturn(trips);
  return (
    request.travel?.returnDocument === 'green-card' &&
    trips?.length !== 0 &&
    (request.travel.documentValidAtReturn === false ||
      (latest !== undefined && yearAway(latest)))
  );
}

/**
 * Whether the latest absence was under a year or excepted by official orders.
 * The documents used for earlier returns are not known.
 */
export function absenceLimit(request: ReturnFacts): {
  met: Answer;
  detail?: [zh: string, en: string];
  sources?: SourceRef[];
} {
  const trips = residentTrips(request) ?? [];
  const latest = latestReturn(trips);
  const years = legacy.greenCardReturnYears.value;
  if (!latest || !yearAway(latest))
    return {
      met: true,
      detail: trips.some(yearAway)
        ? [
            `最近一次离境不满 ${years} 年，持有效、未过期的绿卡可凭卡返美。更早的离境要看当时用什么证件返美，这里不判断。`,
            `The latest trip was under ${years} year, so a valid, unexpired green card can be used to return. Earlier trips depend on the document used at the time and are not assessed here.`,
          ]
        : undefined,
    };
  const met = usesUsOfficialOrders(request)
    ? request.travel?.officialOrders
    : false;
  if (met === false) return { met };
  return {
    met,
    sources: s.officialOrders,
    detail: met
      ? [
          `最近一次离境属于美国政府派驻的例外（8 CFR 211.1(a)(6)），满 ${years} 年也可凭绿卡返美。`,
          `The latest absence falls under the exception for U.S. government postings (8 CFR 211.1(a)(6)), so the green card still works after ${years} year or more.`,
        ]
      : [
          `请确认最近一次离境是否属于美国政府派驻的例外（8 CFR 211.1(a)(6)）。不属于的，离境满 ${years} 年后，通常不能只凭绿卡返美。`,
          `Confirm whether the latest absence falls under the exception for U.S. government postings (8 CFR 211.1(a)(6)). If not, a green card alone generally cannot be used after ${years} year away.`,
        ],
  };
}

// Without a valid conditional card, the status behind it may have ended. A
// card whose type is not given may be conditional.
const conditionalStatusOpen = ({ conditional, travel }: UsFullRequest) =>
  conditional !== 'none' && travel?.documentValidAtReturn !== true;

function officialOrdersFinding(request: UsFullRequest): {
  detail: [zh: string, en: string];
  sources: SourceRef[];
} {
  const years = legacy.greenCardReturnYears.value;
  const months = v.officialOrders.value.followingMonths;
  if (!request.travel?.officialOrders)
    return {
      sources: s.officialOrders,
      detail: [
        `请确认是否属于美国政府派驻的例外：本人奉令驻外；或在配偶、父母奉令驻外期间住在境外，并先于他们返美、与他们同行，或在他们返美后 ${months} 个月内返美。不属于的，绿卡过期或离境满 ${years} 年后，通常不能只凭它返美。`,
        `Confirm whether the exception for U.S. government postings applies: you were abroad on official orders, or you lived abroad during your spouse’s or parent’s posting and return before them, with them or within ${months} months after them. If not, a green card alone generally cannot be used once it has expired or after ${years} year away.`,
      ],
    };
  if (conditionalStatusOpen(request))
    return {
      sources: [...s.officialOrders, ...s.conditionalStatus],
      detail: !request.conditional
        ? [
            `请先选择绿卡类型：属于美国政府派驻的例外，一般绿卡过期或离境满 ${years} 年仍可用来返美；条件绿卡还要确认条件居留身份没有终止，即 I-751 或 I-829 已按时递交，或 I-751 的递交期在驻外期间暂停计算。`,
            `Choose the green card type first: under the exception for U.S. government postings, a regular green card works even if it has expired or you were away for ${years} year or more, while a conditional one also needs conditional residence not to have ended (Form I-751 or I-829 filed on time, or the I-751 filing period suspended during the posting).`,
          ]
        : [
            '请确认条件居留身份没有终止：I-751 或 I-829 已按时递交；或者你、配偶或继父母奉美军或联邦政府命令驻外，I-751 的递交期在驻外期间暂停计算。属于美国政府派驻的例外，条件绿卡过期本身不妨碍返美。',
            'Confirm that conditional residence has not ended: Form I-751 or I-829 was filed on time, or the I-751 filing period is suspended while you, your spouse or a stepparent is abroad on U.S. military or federal government orders. The exception for U.S. government postings applies, so the expired card itself does not prevent the return.',
          ],
    };
  return {
    sources: s.officialOrders,
    detail: [
      `属于美国政府派驻的例外，绿卡过期或离境满 ${years} 年仍可用来返美。前提是没有放弃永久居民身份，另行核对。`,
      `The exception for U.S. government postings applies, so the green card works even if it has expired or you were away for ${years} year or more. You must also not have given up permanent residence, which is checked separately.`,
    ],
  };
}

function deportabilityCheck(date: IsoDate, a?: UsTravelAnswers) {
  const facts = a?.deportabilityFacts;
  if (!facts) return reviewed(a?.deportability);
  const law = v.deportability.value;
  const cimt = facts.singleCimt;
  const first = cimt
    ? all(
        cimt.committedOn <= date,
        cimt.possibleSentenceMonths >= law.cimtSentenceMonths,
        cimt.committedOn >= cimt.admittedOn,
        any(
          cimt.committedOn <= afterYears(cimt.admittedOn, law.cimtYears),
          all(
            cimt.sWitness,
            cimt.committedOn <= afterYears(cimt.admittedOn, law.witnessYears),
          ),
        ),
      )
    : facts.independentCimtCount === 0
      ? false
      : undefined;
  const drug =
    facts.controlledSubstance === 'none'
      ? true
      : facts.controlledSubstance === 'single-simple-cannabis'
        ? atMost(facts.cannabisGrams, v.crime.value.cannabisGrams)
        : facts.controlledSubstance === 'other'
          ? false
          : undefined;
  return all(
    not(first),
    atMost(facts.independentCimtCount, v.crime.value.multipleConvictions - 1),
    not(facts.aggravatedFelony),
    drug,
    reviewed(facts.earlyMarriageTermination),
    reviewed(facts.otherGround),
    facts.unclassified === false ? true : undefined,
  );
}

export function travelChecks(request: UsFullRequest) {
  const check = checksFor(request);
  const obligation = (...args: Parameters<typeof check>) => ({
    ...check(...args),
    informational: true as const,
  });
  const a = request.travel;
  const date = request.simulationDate;
  const birth = request.dateOfBirth;
  const reg = v.registration.value;
  const address = v.address.value;
  const carrying =
    birth && date < afterYears(birth, reg.carryAge)
      ? true
      : a?.carryingEvidence === false && !birth
        ? undefined
        : a?.carryingEvidence;
  const moved = a?.movedOn;
  const reported = a?.addressReportedOn;
  const addressMet =
    moved === 'no-move' || (moved !== undefined && moved > date)
      ? true
      : moved && reported && reported !== 'not-reported' && reported <= date
        ? reported >= moved && reported <= addDays(moved, address.days)
        : moved && reported
          ? date <= addDays(moved, address.days)
          : undefined;
  const birthday = birth ? afterYears(birth, reg.renewAge) : undefined;
  const expiry = a?.cardExpiresOn;
  const filed = a?.replacementFiledOn;
  const needsAgeReplacement = all(
    birthday ? birthday <= date : undefined,
    birthday && request.permanentResident
      ? request.permanentResident < birthday
      : undefined,
    expiry && birth
      ? expiry >= afterYears(birth, address.expiresBeforeAge)
      : undefined,
  );
  const ageReplacement =
    needsAgeReplacement && birthday
      ? filed === 'not-filed' || (filed && filed > date)
        ? date <= addDays(birthday, reg.reRegisterDays)
        : filed
          ? filed >= birthday && filed <= addDays(birthday, reg.reRegisterDays)
          : undefined
      : not(needsAgeReplacement);
  // Conditional cards are not renewed.
  const expiryReplacement = all(
    request.conditional && request.conditional === 'none',
    expiry ? date >= addMonths(expiry, -address.renewalMonths) : undefined,
  );
  const renewalNeeded = any(expiryReplacement, a?.otherReplacementGround);
  const renewal =
    renewalNeeded === false
      ? true
      : renewalNeeded === true && filed === 'not-filed'
        ? false
        : filed && filed !== 'not-filed'
          ? filed <= date
          : undefined;

  const trips = residentTrips(request);
  const trip = latestReturn(trips);
  const oneYear = trip ? yearAway(trip) : undefined;
  const longTrip = trip
    ? daysBetween(trip.departed, trip.returned) - 1 >
      legacy.seekingAdmissionDays.value
    : undefined;
  const seekingAdmission =
    trips?.length === 0
      ? false
      : any(
          longTrip,
          a?.admissionTriggers === 'none'
            ? false
            : a?.admissionTriggers === 'triggered'
              ? true
              : undefined,
        );
  const noTravel = trips?.length === 0;
  const needsOrders = usesUsOfficialOrders(request);
  let document: Answer;
  if (noTravel) {
    document = true;
  } else if (needsOrders) {
    document = all(
      a?.officialOrders,
      conditionalStatusOpen(request) ? undefined : true,
    );
  } else if (a?.returnDocument === 'reentry-permit') {
    const issuance = a.permitIssuedOn;
    const filedOn = a.permitFiledOn;
    const permitFiledInUs =
      filedOn &&
      ((issuance && filedOn > issuance) || (trip && filedOn > trip.returned))
        ? undefined
        : filedOn && request.trips
          ? all(
              physicalPresenceAtReceipt(request.trips, filedOn) ??
                a.permitAppliedInUs,
              a.permitAppliedInUs !== false,
            )
          : a.permitAppliedInUs;
    const permitLaw = v.reentryPermit.value;
    const permitTerm =
      a.permitRestrictedToOneYear === undefined
        ? undefined
        : a.permitRestrictedToOneYear
          ? permitLaw.restrictedYears
          : permitLaw.years;
    const permitExpiry =
      a.permitExpiresOn ??
      (issuance && permitTerm !== undefined
        ? afterYears(issuance, permitTerm)
        : undefined);
    const permitValid =
      trip && issuance && permitExpiry
        ? issuance <= trip.returned && trip.returned < permitExpiry
        : undefined;
    document = all(
      a.documentValidAtReturn ?? permitValid,
      permitValid ?? true,
      permitFiledInUs,
      a.permitBiometricsInUs,
    );
  } else {
    const route = a?.returnDocument;
    document = all(
      a?.documentValidAtReturn,
      route === 'green-card'
        ? not(oneYear)
        : route === 'sb1'
          ? reviewed(a?.sb1OutsideControl)
          : route === 'continuous-journey'
            ? a?.continuousJourneyStartedInTime
            : route === 'none'
              ? false
              : undefined,
    );
  }
  const orders =
    needsOrders && document !== false
      ? officialOrdersFinding(request)
      : undefined;
  return {
    seekingAdmission,
    returnedOn: trip?.returned,
    checks: [
      obligation(
        'C18-REGISTRATION',
        '登记与随身携证',
        'Registration and carrying evidence',
        all(
          a?.registration === 'registered'
            ? true
            : a?.registration === 'unregistered'
              ? false
              : undefined,
          carrying,
        ),
        s.registration,
        'PD-268',
        [
          `已登记绿卡持有人年满 ${reg.carryAge} 岁应随身携带登记证明。外交豁免子女登记需另行核对。`,
          `Registered green card holders must carry their registration evidence from age ${reg.carryAge}. Registration of children with diplomatic immunity requires separate confirmation.`,
        ],
      ),
      obligation(
        'C19-ADDRESS',
        '地址变更申报',
        'Change-of-address reporting',
        addressMet,
        [...s.address, ...s.addressNotice],
        'PD-274',
        [
          `搬家后 ${address.days} 天内直接向 USCIS 报备，可在网上办理或邮寄 AR-11，尚在期限内的可及时提交。自 ${address.directNoticeFrom} 起的 USCIS 政策手册写明，只在邮局（USPS）改地址不算通知 USCIS。`,
          `Report a move directly to USCIS within ${address.days} days, online or by mailing Form AR-11. A report can still be timely while the deadline is open. The USCIS Policy Manual from ${address.directNoticeFrom} says that changing your address only with the Postal Service (USPS) does not notify USCIS.`,
        ],
      ),
      obligation(
        'C19-REPLACEMENT',
        '绿卡证件更新',
        'Green card replacement and renewal',
        all(ageReplacement, renewal),
        s.address,
        'PD-274',
        [
          `通常在离到期不足 ${address.renewalMonths} 个月时申领续卡，年满 ${reg.renewAge} 岁后换卡适用例外。条件卡续期走取消条件程序。`,
          `Normally apply when an expiring card is within ${address.renewalMonths} months of expiry. Exceptions apply to replacement at age ${reg.renewAge}. Conditional cards use removal of conditions.`,
        ],
      ),
      withCdcEntryOrder(
        request,
        check(
          'C20-SEEKING-ADMISSION',
          '返美是否进入不予入境审查',
          'Whether return triggers a new admission examination',
          seekingAdmission === undefined ? undefined : true,
          s.seekingAdmission,
          'PD-269',
          seekingAdmission
            ? [
                '本次返美须按寻求入境审查，下方列出相关准入条件。',
                'This return requires inspection as an applicant for admission. Admission checks follow.',
              ]
            : seekingAdmission === false
              ? [
                  '所填资料未触发寻求入境。',
                  'The facts entered do not trigger a new admission examination.',
                ]
              : [
                  '需核对离境时间、放弃永居、离境后违法、程序中离境、刑事记录及入境口岸。',
                  'Confirm trip length, abandonment, illegal activity abroad, pending proceedings, criminal grounds and the port of entry.',
                ],
        ),
        trip && trip.returned > date ? trip.returned : date,
      ),
      check(
        'C21-DEPORTABILITY',
        '境内递解事由',
        'Grounds of deportability',
        deportabilityCheck(date, a),
        s.removal,
        'PD-269',
      ),
      check(
        'C22-RETURN-DOCUMENT',
        '返美证件及适用例外',
        'Return documents and applicable exceptions',
        document,
        [...s.return, ...(orders?.sources ?? [])],
        ['PD-095', 'PD-274'],
        orders?.detail,
      ),
      check(
        'C22-RESIDENCE-INTENT',
        '保有美国永久居留意图',
        'Intent to retain U.S. permanent residence',
        all(
          request.permanentResident
            ? request.permanentResident <= date
            : undefined,
          noTravel ? true : reviewed(a?.abandonment),
        ),
        s.return,
        'PD-274',
        [
          '回美证与 SB-1 不替代对离境目的、在美联系及非自愿滞留证据的审核。',
          'A reentry permit or SB-1 does not replace review of travel purpose, U.S. ties and evidence of a stay outside your control.',
        ],
      ),
    ],
  };
}
