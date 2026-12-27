import type { SourceRef } from '@uk-immigration/policy-data';
import {
  unitedStates2026_11,
  unitedStatesFull2026_11,
} from '@uk-immigration/policy-data/united-states';
import { addDays, addMonths } from '../dates';
import { afterYears } from '../pilot';
import type { PilotStatus } from '../pilot';
import { textFor } from '../rule';
import type { IsoDate } from '../types';
import {
  evaluateUnitedStatesTiming,
  nextUsBusinessDay,
} from '../united-states';
import type { UsPathway } from '../united-states';
import {
  admissionChecks,
  adjustmentChecks,
  futureNvcOpening,
  homeResidenceStages,
  humanitarianChecks,
} from './admission';
import {
  all,
  checksFor,
  checkStatus,
  returnFromTrip,
  reviewed,
  s,
  v,
} from './check';
import { feeChecks } from './fees';
import { historicalHomeResidenceGrounds } from './historical-home-residence';
import { familyChecks, employmentChecks, supportChecks } from './immigration';
import {
  absenceLimit,
  conditionChecks,
  overseasFiling,
  travelChecks,
  usesUsOfficialOrders,
} from './maintenance';
import {
  militaryChecks,
  naturalizationChecks,
  partyQuestion,
  partySources,
  partyWait,
} from './naturalization';
import { i485PendencyChecks } from './pendency';
import {
  adjustmentCategory,
  isFamilyCategory,
  isUsImmigrantPathway,
  preapprovedFacts,
  usApplicationMethod,
} from './petition';
import type { AdjustmentCategory } from './petition';
import type {
  UsFullCheck,
  UsFullPathway,
  UsFullPathwayId,
  UsFullRequest,
  UsFullResult,
} from './types';

export type * from './types';
export { historicalHomeResidenceUses } from './historical-home-residence';
export {
  entrySuspensionDate,
  entrySuspensionVersions,
  usesUsAuthorizedTravel,
  usesUsNvcFilingOpening,
} from './admission';
export {
  isUsEb5Petition,
  usParoleAdjustmentReturnAnswer,
  usesUsParoleAdjustmentReturn,
  usesUsParoleFee,
  usesUsEb5Postmark,
  usesUsHr1FilingOn,
} from './fees';
export { usesUsOfficialOrders };
export { isUsImmigrantPathway, usApplicationMethod } from './petition';

const titles: Record<UsFullPathwayId, [string, string]> = {
  'US-NATURALIZATION': ['一般入籍', 'General naturalization'],
  'US-SPOUSE': [
    '美国公民配偶入籍',
    'Naturalization as a U.S. citizen’s spouse',
  ],
  'US-CONDITIONS': ['取消条件绿卡条件', 'Removal of conditions on residence'],
  'US-TRAVEL': [
    '永久居民身份维持与返美',
    'Retention of permanent residence and return travel',
  ],
  'US-FAMILY': ['亲属移民绿卡', 'Family-based immigration'],
  'US-EMPLOYMENT': [
    '职业、投资与 Gold Card 移民',
    'Employment, investor and Gold Card immigration',
  ],
  'US-ADJUSTMENT': [
    '调整身份或领馆移民签证',
    'Adjustment of status or consular immigrant visa',
  ],
  'US-HUMANITARIAN': [
    '难民与受庇护者转永居',
    'Refugee and asylee adjustment of status',
  ],
  'US-MILITARY': ['军人入籍', 'Military naturalization'],
};

const time = unitedStates2026_11.values;
const naturalizationTime = [
  [
    'TIME-LPR',
    '永久居民年限',
    'Minimum permanent residence',
    time.naturalizationYears.sources,
    'PD-092',
  ],
  [
    'TIME-CONTINUOUS-RESIDENCE',
    '递交前连续居住',
    'Continuous residence before filing',
    time.presumptionDays.sources,
    'PD-093',
  ],
  [
    'TIME-PHYSICAL-PRESENCE',
    '递交前实际在美天数',
    'Physical presence before filing',
    time.physicalPresenceDays.sources,
    'PD-092',
  ],
  [
    'C01-AGE',
    '入籍最低年龄',
    'Minimum age for naturalization',
    s.age,
    'PD-274',
  ],
  [
    'C14-DISTRICT',
    '州或 USCIS 辖区居住',
    'Residence in the state or USCIS district',
    s.district,
    'PD-096',
  ],
  [
    'TIME-MARRIAGE',
    '婚姻年限',
    'Length of marriage',
    time.spouseYears.sources,
    'PD-274',
  ],
  [
    'TIME-SPOUSE-CITIZENSHIP',
    '配偶美国公民身份年限',
    'Years of spouse’s U.S. citizenship',
    time.spouseYears.sources,
    'PD-274',
  ],
] as const;

function legacyPathway(
  req: UsFullRequest,
  receiptOn: (candidate: IsoDate) => IsoDate,
  partyFrom?: IsoDate,
) {
  if (
    req.pathway !== 'US-NATURALIZATION' &&
    req.pathway !== 'US-SPOUSE' &&
    req.pathway !== 'US-CONDITIONS' &&
    req.pathway !== 'US-TRAVEL'
  )
    return undefined;
  const { permanentResident, dateOfBirth, conditional, trips } = req;
  if (!permanentResident) return undefined;
  const naturalization =
    req.pathway === 'US-NATURALIZATION' || req.pathway === 'US-SPOUSE';
  if (naturalization && (!dateOfBirth || !trips)) return undefined;
  if (
    (req.pathway === 'US-TRAVEL' && !trips) ||
    (req.pathway === 'US-CONDITIONS' && !conditional)
  )
    return undefined;
  // The pilot takes a common request. Select only the calculation that uses the supplied inputs.
  return evaluateUnitedStatesTiming(
    {
      ...req,
      permanentResident,
      dateOfBirth: dateOfBirth ?? req.simulationDate,
      conditional: conditional ?? 'none',
      trips: trips ?? [],
    },
    naturalization ? receiptOn : undefined,
    usesUsOfficialOrders(req) && req.travel?.officialOrders !== false,
    partyFrom,
  ).pathways.find((path) => path.id === req.pathway);
}

function timeChecks(
  req: UsFullRequest,
  legacy: UsPathway | undefined,
): UsFullCheck[] {
  const check = checksFor(req);
  if (req.pathway === 'US-TRAVEL') {
    const trip = legacy?.checks[0];
    const { met, detail, sources = [] } = absenceLimit(req);
    // A reentry permit, SB-1 visa or continuous journey has its own terms in C22.
    const otherDocument =
      (req.travel?.returnDocument ?? 'green-card') !== 'green-card';
    return [
      {
        ...check(
          'TIME-TRAVEL',
          '绿卡作为返美证件的离境时限',
          'Absence limit for relying on the green card alone',
          otherDocument || (trip && met),
          trip ? [...trip.sources, ...sources] : s.return,
          'PD-095',
          otherDocument
            ? [
                '不是只凭绿卡返美，这项时限不适用。所选证件能否使用，见“返美证件及适用例外”。',
                'You are not relying on the green card alone, so this limit does not apply. See “Return documents and applicable exceptions” for the document chosen.',
              ]
            : trip
              ? (detail ?? [trip.text, trip.text])
              : undefined,
        ),
        ...(otherDocument ? { applicable: false } : {}),
      },
    ];
  }
  const spouse = req.pathway === 'US-SPOUSE';
  if (req.pathway !== 'US-NATURALIZATION' && !spouse) return [];
  return naturalizationTime.flatMap(([id, zh, en, sources, pd], index) => {
    // Age is calculated in the full assessment, including the military exception.
    if (id === 'C01-AGE' || id === 'C14-DISTRICT' || (!spouse && index >= 5))
      return [];
    const prior = legacy?.checks[index];
    const missingCitizenshipDate =
      id === 'TIME-SPOUSE-CITIZENSHIP'
        ? req.naturalization?.spouse?.spouseCitizenRequiredPeriod
        : undefined;
    const routeSources =
      spouse && id === 'TIME-LPR'
        ? time.spouseYears.sources
        : spouse && id === 'TIME-PHYSICAL-PRESENCE'
          ? time.spousePresenceDays.sources
          : sources;
    return [
      check(
        id,
        zh,
        en,
        prior?.met ?? missingCitizenshipDate,
        prior?.sources ?? routeSources,
        pd,
        prior ? [prior.text, prior.text] : undefined,
      ),
    ];
  });
}

type FilingTiming = Pick<UsFullPathway, 'status' | 'earliestDate'>;
type ConditionsTiming = FilingTiming & {
  special?: boolean;
  /** The effect of orders abroad on a joint I-751 after its usual period. */
  detail?: [zh: string, en: string];
  sources?: SourceRef[];
};

/** Filing dates to remove conditions. A single I-751 can be filed at any time. */
function conditionsPeriod(req: UsFullRequest, lpr: IsoDate) {
  const marriage = req.conditions?.marriage;
  const single =
    req.conditional === 'marriage' &&
    ((marriage?.filing && marriage.filing !== 'joint') ||
      req.separatePetition ||
      (req.principalConditional &&
        lpr >
          addDays(req.principalConditional, time.childConcurrentDays.value)));
  const anniversary = afterYears(
    req.principalConditional ?? lpr,
    time.conditionalYears.value,
  );
  const opens = single
    ? lpr
    : addDays(anniversary, -time.conditionsWindowDays.value);
  return {
    single: !!single,
    opens,
    closes: addDays(anniversary, -1),
    candidate: req.simulationDate < opens ? opens : req.simulationDate,
  };
}

/** USCIS takes paper filings on business days only. */
const receivedOn = (paper: boolean) => (day: IsoDate) =>
  paper ? nextUsBusinessDay(day) : day;

/** Whether a joint I-751 misses its usual period, which orders abroad suspend. */
export function usesUsOverseasOrders(request: UsFullRequest) {
  const lpr = request.permanentResident;
  if (request.conditional !== 'marriage' || !lpr) return false;
  const { single, closes, candidate } = conditionsPeriod(request, lpr);
  const { paper } = applicationTiming(request, adjustmentCategory(request));
  const received = receivedOn(paper);
  return !single && received(candidate) > received(closes);
}

function conditionsTiming(
  req: UsFullRequest,
  legacy: UsPathway | undefined,
  paper: boolean,
): ConditionsTiming {
  const marriage = req.conditions?.marriage;
  const lpr = req.permanentResident;
  if (req.conditional === 'none') return { status: 'NOT_APPLICABLE' };
  if (!lpr || !req.conditional || !legacy?.checks.length)
    return { status: 'UNKNOWN' };

  const investor = req.conditional === 'investor';
  const { single, opens, closes, candidate } = conditionsPeriod(req, lpr);
  const excuse = reviewed(
    investor
      ? req.conditions?.investor?.lateFilingExcuse
      : marriage?.lateFilingExcuse,
  );
  const onChannel = (paper: boolean): ConditionsTiming => {
    const received = receivedOn(paper);
    const receipt = received(candidate);
    const late = !single && receipt > received(closes);
    // INA 216A has no such rule for Form I-829.
    const { onTime, detail, sources } = !late
      ? { onTime: true }
      : investor
        ? { onTime: false }
        : overseasFiling(marriage ?? {}, { opens, closes, receipt }, received);
    if (onTime !== true && excuse !== true)
      return {
        status:
          onTime === false &&
          excuse === false &&
          (investor || marriage?.filing === 'joint')
            ? 'NOT_MET'
            : 'UNKNOWN',
        special: true,
        detail,
      };
    return {
      status: receipt === req.simulationDate ? 'MET' : 'FUTURE',
      earliestDate: receipt,
      special: single || onTime !== true,
      detail: onTime ? detail : undefined,
      sources,
    };
  };
  if (paper) return onChannel(true);
  const online = onChannel(false);
  if (req.fees?.channel === 'online' || online.earliestDate) return online;
  const paperTiming = onChannel(true);
  return paperTiming.status === online.status
    ? online
    : {
        status: 'UNKNOWN',
        special: online.special || paperTiming.special,
        detail: online.detail,
      };
}

function onlineFilingAvailability(
  request: UsFullRequest,
  basis: AdjustmentCategory,
) {
  const category = request.fees?.onlineCategoryAvailable;
  const available = reviewed(category);
  const admission = request.admission;
  if (
    available === false ||
    request.pathway === 'US-HUMANITARIAN' ||
    (request.pathway === 'US-CONDITIONS' &&
      request.conditional === 'investor') ||
    ((request.pathway === 'US-NATURALIZATION' ||
      request.pathway === 'US-SPOUSE') &&
      (request.fees?.relief === 'waiver' || request.fees?.relief === 'reduced'))
  )
    return false;
  if (
    admission?.process === 'adjustment' &&
    (request.pathway === 'US-FAMILY' ||
      request.pathway === 'US-EMPLOYMENT' ||
      request.pathway === 'US-ADJUSTMENT')
  ) {
    const concurrent = admission.petitionStatus === 'filed-with-i485';
    const employment = request.employment?.category;
    if (
      basis === 'sij' ||
      (basis === 'vawa' && concurrent) ||
      (employment === 'eb5' && basis === 'employment')
    )
      return false;
    // Concurrent I-130 packages need a representative to use USCIS online filing.
    if (concurrent && !request.fees?.channel && isFamilyCategory(basis))
      return available === true;
    return available;
  }
  return category === 'pending' ? undefined : true;
}

function filingChannelCheck(
  request: UsFullRequest,
  available: boolean | undefined,
) {
  const check = checksFor(request);
  return check(
    'FILING-CHANNEL',
    'USCIS 网申渠道',
    'USCIS online filing channel',
    available,
    s.onlineFiling,
    'PD-267',
    available === false
      ? [
          '所选网申渠道不可用。请选择适用的递交渠道。',
          'The selected online channel is unavailable. Use a channel that accepts this application.',
        ]
      : available === undefined
        ? [
            '请确认该表格、类别与提交方式可网申，或选择纸质递交。',
            'Confirm online filing for the form, category and submission method, or select paper filing.',
          ]
        : undefined,
  );
}

function districtCheck(
  request: UsFullRequest,
  receipt: IsoDate,
  anniversary?: IsoDate,
) {
  const check = checksFor(request);
  const started = request.stateResidenceFrom;
  const months = time.stateResidenceMonths.value;
  const complete = started ? addMonths(started, months) : undefined;
  const early =
    started !== undefined &&
    complete !== undefined &&
    anniversary !== undefined &&
    receipt >= started &&
    receipt < complete &&
    receipt < anniversary &&
    complete <= anniversary;
  const interview = request.naturalization?.interviewOn;
  const met =
    complete === undefined
      ? undefined
      : early
        ? interview
          ? interview >= complete
          : undefined
        : receipt >= complete;
  const filingStatus = early ? 'MET' : checkStatus(met);
  const due =
    early && met && interview && interview > request.simulationDate
      ? interview
      : undefined;
  return {
    ...check(
      'C14-DISTRICT',
      '州或 USCIS 辖区居住',
      'Residence in the state or USCIS district',
      due ? false : met,
      s.earlyDistrict,
      'PD-096',
      early && complete
        ? [
            `法规允许提前递交的人到面谈前才住满 ${months} 个日历月（最早 ${complete} 住满），但 N-400 填表说明要求递交时就住满，否则会被退件或拒批。想稳妥，等到 ${complete} 再递交；面谈日须另行确认。`,
            `The regulations let early filers complete the ${months} calendar months by the examination (on ${complete} at the earliest), but the Form N-400 instructions require them when you file, or the application will be rejected or denied. To be safe, file from ${complete}; confirm the examination date separately.`,
          ]
        : complete
          ? [
              `截至递交日须在本辖区住满 ${months} 个日历月（${complete}）。`,
              `Complete ${months} calendar months of district residence by filing (${complete}).`,
            ]
          : undefined,
      filingStatus,
    ),
    ...(due ? { approvalRequirementDate: due } : {}),
  };
}

function applicationTiming(
  request: UsFullRequest,
  category: AdjustmentCategory,
) {
  const date = request.simulationDate;
  const immigrantApplication = isUsImmigrantPathway(request.pathway);
  const admission = request.admission;
  const method = usApplicationMethod(request.pathway, admission?.process);
  const consularApplication = method === 'consular';
  const i485 = method === 'adjustment';
  const recordedI485Receipt = i485
    ? (admission?.i485FiledOn ??
      (category === 'employment' && !admission?.i485BasisTransfer
        ? request.employment?.jobPortability?.i485PendingSince
        : undefined))
    : undefined;
  const filedI485On =
    recordedI485Receipt && recordedI485Receipt <= date
      ? recordedI485Receipt
      : undefined;
  const planningI485 = i485 && !filedI485On;
  const usesUscisReceipt =
    !filedI485On &&
    !consularApplication &&
    request.pathway !== 'US-TRAVEL' &&
    (request.pathway !== 'US-CONDITIONS' ||
      request.conditional === 'marriage' ||
      request.conditional === 'investor');
  const channel = request.fees?.channel;
  const onlineAvailable = usesUscisReceipt
    ? onlineFilingAvailability(request, category)
    : true;
  const paperDefault = !channel && onlineAvailable === false;
  const paper = usesUscisReceipt && (channel === 'paper' || paperDefault);
  const receiptOn = (candidate: IsoDate) =>
    paper && request.pathway !== 'US-CONDITIONS'
      ? nextUsBusinessDay(candidate)
      : candidate;
  const nvcFilingDate = consularApplication
    ? futureNvcOpening(request)
    : undefined;
  let filingCandidate = nvcFilingDate ?? date;
  let applicationReceipt = filedI485On ? date : receiptOn(filingCandidate);
  if (planningI485) {
    let returnOn =
      returnFromTrip(request.trips, applicationReceipt) ??
      returnFromTrip(request.trips, filingCandidate);
    while (returnOn) {
      filingCandidate = returnOn;
      applicationReceipt = receiptOn(filingCandidate);
      returnOn = returnFromTrip(request.trips, applicationReceipt);
    }
  }
  const filingReceipt = filedI485On ?? applicationReceipt;
  const interviewOn = admission?.interviewOn;
  const decisionOn = admission?.decisionOn;
  const invalidInterview =
    interviewOn &&
    ((decisionOn && interviewOn > decisionOn) ||
      (nvcFilingDate && interviewOn <= nvcFilingDate));
  let decision: IsoDate | undefined = applicationReceipt;
  if (consularApplication) {
    // A confirmed future opening still precedes NVC review and the interview.
    decision =
      decisionOn &&
      decisionOn >= applicationReceipt &&
      decisionOn !== nvcFilingDate &&
      !invalidInterview
        ? decisionOn
        : undefined;
  } else if (i485 && decisionOn) {
    decision = decisionOn >= filingReceipt ? decisionOn : undefined;
  }
  // Preserve the existing timing used by I-864 and other admission checks.
  // The INA 212(e) checks resolve their own stages in homeResidenceStages.
  const beforeNvcOpening =
    nvcFilingDate && interviewOn && interviewOn <= nvcFilingDate;
  const formalApplicationOn = consularApplication
    ? !decisionOn && !beforeNvcOpening && interviewOn
      ? interviewOn
      : decision && (interviewOn ?? decision)
    : filingReceipt;
  const filingOn = request.fees?.filingOn;
  const postmark =
    i485 && filingCandidate > date && filingOn && filingOn < filingCandidate
      ? undefined
      : filingOn;
  const admissionTiming = {
    receipt: filingReceipt,
    filedI485On,
    decision,
    formalApplicationOn,
    postmark,
  };
  return {
    immigrantApplication,
    i485,
    planningI485,
    paper,
    paperDefault,
    receiptOn,
    onlineAvailable,
    usesUscisReceipt,
    applicationReceipt,
    filingCandidate,
    admissionTiming,
  };
}

export function usHomeResidenceFields(request: UsFullRequest) {
  const { immigrantApplication, admissionTiming } = applicationTiming(
    request,
    adjustmentCategory(request),
  );
  const process = request.admission?.process;
  const stages =
    immigrantApplication && (process === 'adjustment' || process === 'consular')
      ? homeResidenceStages(request, process === 'consular', admissionTiming)
      : [];
  return {
    exchangeVisitor: stages.length > 0,
    legacyExchangeVisitor: stages.some(({ legacyExchange }) => legacyExchange),
    historicalExchange: stages.some(
      ({ historicalExchange }) => historicalExchange,
    ),
    historicalListedSkill: stages.some(
      ({ historicalExchange, stageDate }) =>
        historicalExchange &&
        historicalHomeResidenceGrounds(
          stageDate,
          request.admission?.historicalExchange,
        ).listedSkill,
    ),
    historicalGraduateMedicalTraining: stages.some(
      ({ historicalExchange, stageDate }) =>
        historicalExchange &&
        historicalHomeResidenceGrounds(
          stageDate,
          request.admission?.historicalExchange,
        ).graduateMedicalTraining,
    ),
    historicalHomeResidence: stages.some(
      ({ historicalField, usesHistoricalFinding }) =>
        usesHistoricalFinding && historicalField === 'historicalHomeResidence',
    ),
    historicalHomeResidenceAtFiling: stages.some(
      ({ historicalField, usesHistoricalFinding }) =>
        usesHistoricalFinding &&
        historicalField === 'historicalHomeResidenceAtFiling',
    ),
    historicalHomeResidenceAtApplication: stages.some(
      ({ historicalField, usesHistoricalFinding }) =>
        usesHistoricalFinding &&
        historicalField === 'historicalHomeResidenceAtApplication',
    ),
    homeResidence: stages.some(
      ({ answerField }) => answerField === 'homeResidence',
    ),
    homeResidenceAtFiling: stages.some(
      ({ answerField }) => answerField === 'homeResidenceAtFiling',
    ),
    homeResidenceAtApplication: stages.some(
      ({ answerField }) => answerField === 'homeResidenceAtApplication',
    ),
  };
}

export function evaluateUnitedStatesFull(request: UsFullRequest): UsFullResult {
  const L = textFor(request);
  const check = checksFor(request);
  const date = request.simulationDate;
  const category = adjustmentCategory(request);
  const {
    immigrantApplication,
    i485,
    planningI485,
    paper,
    paperDefault,
    receiptOn,
    onlineAvailable,
    usesUscisReceipt,
    applicationReceipt,
    filingCandidate,
    admissionTiming,
  } = applicationTiming(request, category);
  const {
    receipt: filingReceipt,
    filedI485On,
    decision,
    formalApplicationOn,
    postmark,
  } = admissionTiming;
  const channel = request.fees?.channel;
  const decisionOn = request.admission?.decisionOn;
  const naturalizing =
    request.pathway === 'US-NATURALIZATION' || request.pathway === 'US-SPOUSE';
  const wait = partyWait(request, applicationReceipt);
  const legacy = legacyPathway(
    request,
    receiptOn,
    wait?.met === false ? wait.from : undefined,
  );
  // While party membership is still to be confirmed, a date rests on what is
  // missing and timing is left open. A date past the years since leaving does
  // not, nor does finding none within reach.
  const ask =
    naturalizing && legacy?.status !== 'NOT_MET'
      ? partyQuestion(request, applicationReceipt)
      : undefined;
  const partyOpen =
    !!ask &&
    !!legacy?.earliestDate &&
    (!wait || receiptOn(legacy.earliestDate) < wait.from);
  // The timing for a former member without an exemption.
  const waited =
    ask && wait ? legacyPathway(request, receiptOn, wait.from) : undefined;
  const partyYears = v.party.value.naturalizationYears;
  const timingChecks = timeChecks(request, legacy);
  const filingChannel =
    usesUscisReceipt &&
    (channel === 'online' || (!channel && onlineAvailable === undefined))
      ? filingChannelCheck(request, onlineAvailable)
      : undefined;
  const naturalizationAt = (candidate: IsoDate) => {
    const receipt = receiptOn(candidate);
    return naturalizationChecks(
      request,
      receipt,
      filingChannel?.status === 'UNKNOWN'
        ? nextUsBusinessDay(receipt)
        : receipt,
    );
  };
  if (planningI485) {
    if (filingCandidate > date || returnFromTrip(request.trips, date)) {
      timingChecks.push(
        check(
          'TIME-I485-PRESENCE',
          'I-485 收件时身处美国',
          'Physical presence in the U.S. when filing I-485',
          false,
          s.adjustmentFilingPresence,
          undefined,
          [
            `须在返美后递交。按所填行程和递交渠道，最早可于 ${applicationReceipt} 在境内收件。`,
            `File after returning to the United States. Based on the reported trips and filing method, the earliest in-country receipt is ${applicationReceipt}.`,
          ],
        ),
      );
    } else if (!request.trips) {
      timingChecks.push(
        check(
          'TIME-I485-PRESENCE',
          'I-485 收件时身处美国',
          'Physical presence in the U.S. when filing I-485',
          undefined,
          s.adjustmentFilingPresence,
          request.pathway === 'US-HUMANITARIAN' ? 'PD-274' : 'PD-272',
          [
            '请填写出境和返美日期，或确认没有相关行程。',
            'Provide departure and return dates, or confirm there are no relevant trips.',
          ],
        ),
      );
    }
  }
  let eligibility: FilingTiming = {
    status: 'MET',
    earliestDate: filingCandidate > date ? filingCandidate : undefined,
  };
  let requirements: UsFullCheck[];
  const facts = preapprovedFacts(request, category);
  switch (request.pathway) {
    case 'US-NATURALIZATION':
    case 'US-SPOUSE': {
      eligibility = {
        status:
          partyOpen || legacy?.status === 'NOT_APPLICABLE'
            ? 'UNKNOWN'
            : (legacy?.status ?? 'UNKNOWN'),
        // Also the date the other requirements are assessed on while party
        // membership is open.
        earliestDate: legacy?.earliestDate,
      };
      if (wait)
        timingChecks.push(
          check(
            'TIME-PARTY',
            `退党满 ${partyYears} 年`,
            `${partyYears} years since party membership ended`,
            wait.met,
            partySources(request.naturalization?.party),
            'PD-275',
            wait.detail,
          ),
        );
      const naturalizationCandidate = eligibility.earliestDate ?? date;
      const naturalizationReceipt = receiptOn(naturalizationCandidate);
      requirements = naturalizationAt(naturalizationCandidate);
      const years =
        request.pathway === 'US-SPOUSE'
          ? time.spouseYears
          : time.naturalizationYears;
      const anniversary = request.permanentResident
        ? afterYears(request.permanentResident, years.value)
        : undefined;
      requirements.push(
        districtCheck(request, naturalizationReceipt, anniversary),
      );
      if (anniversary) {
        requirements.push({
          ...check(
            'TIME-LPR-APPROVAL',
            '入籍核准所需完整居住年限',
            'Full residence period required for naturalization approval',
            naturalizationReceipt >= anniversary,
            [...years.sources, ...time.earlyFilingDays.sources],
            undefined,
            [
              `完整法定居住年限的周年日为 ${anniversary}。`,
              `The full statutory residence period reaches its anniversary on ${anniversary}.`,
            ],
            'NOT_APPLICABLE',
          ),
          ...(naturalizationReceipt < anniversary
            ? { approvalRequirementDate: anniversary }
            : {}),
        });
      }
      break;
    }
    case 'US-CONDITIONS': {
      const conditionFiling = conditionsTiming(request, legacy, paper);
      const separateRule = time.i829SeparateFilingFrom;
      const separateInvestor =
        request.conditional === 'investor' &&
        request.separatePetition &&
        date >= separateRule.value;
      eligibility = conditionFiling;
      requirements =
        eligibility.status === 'NOT_APPLICABLE'
          ? []
          : conditionChecks(
              request,
              eligibility.earliestDate ?? date,
              !!conditionFiling.sources,
            );
      const filingAnswer =
        eligibility.status === 'UNKNOWN'
          ? undefined
          : eligibility.status === 'MET';
      const filingDetail: [string, string] | undefined =
        eligibility.earliestDate
          ? [
              `按所选渠道，最早收件日为 ${eligibility.earliestDate}。`,
              `Earliest receipt through the selected channel: ${eligibility.earliestDate}.`,
            ]
          : separateInvestor && !request.principalConditional
            ? [
                '家属单独递交 I-829 时沿用投资人的窗口。请补填投资人取得条件居留的日期。',
                'Dependents filing a separate I-829 use the investor’s filing period. Enter the date the investor became a conditional resident.',
              ]
            : undefined;
      const overseas = conditionFiling.detail;
      if (eligibility.status !== 'NOT_APPLICABLE') {
        timingChecks.push(
          check(
            'TIME-CONDITIONS-FILING',
            '取消条件递交时间',
            'Removal of conditions filing period',
            filingAnswer,
            [
              ...(legacy?.checks[0]?.sources ?? [
                ...time.conditionsWindowDays.sources,
                ...s.paperReceipt,
                ...(separateInvestor ? separateRule.sources : []),
              ]),
              ...(overseas ? s.overseasFiling : []),
              ...(conditionFiling.sources ?? []),
            ],
            ['PD-094', 'PD-274'],
            overseas && filingDetail
              ? [
                  filingDetail[0] + overseas[0],
                  `${filingDetail[1]} ${overseas[1]}`,
                ]
              : (overseas ?? filingDetail),
          ),
        );
      }
      if (request.conditional === undefined) {
        requirements = [
          check(
            'CONDITIONS-TYPE',
            '条件绿卡类型',
            'Type of conditional residence',
            undefined,
            [...s.marriage, ...s.i829],
            'PD-274',
          ),
        ];
      }
      if (conditionFiling.special) {
        timingChecks.push(
          check(
            'CONDITIONS-SPECIAL-TIMING',
            '单独、豁免或获准逾期递交',
            'Separate, waiver or excused late filing',
            filingAnswer,
            request.conditional === 'investor'
              ? [...s.i829, ...(separateInvestor ? separateRule.sources : [])]
              : s.marriageWaiver,
            ['PD-094', 'PD-274'],
            filingDetail,
          ),
        );
      }
      break;
    }
    case 'US-TRAVEL': {
      const travel = travelChecks(request);
      if (travel.returnedOn && travel.returnedOn > date)
        eligibility.earliestDate = travel.returnedOn;
      requirements = [
        ...travel.checks,
        ...(travel.seekingAdmission === true
          ? admissionChecks(request, 'return', {
              receipt: travel.returnedOn ?? date,
            })
          : []),
      ];
      break;
    }
    case 'US-FAMILY':
    case 'US-EMPLOYMENT':
    case 'US-ADJUSTMENT': {
      requirements = [
        ...(category === 'family'
          ? familyChecks(request, filingReceipt, facts)
          : []),
        ...(category === 'employment'
          ? employmentChecks(request, {
              receipt: filingReceipt,
              decision,
              facts,
              filedI485On,
            })
          : []),
        ...supportChecks(
          request,
          category,
          filingReceipt,
          formalApplicationOn ?? filingReceipt,
        ),
        ...adjustmentChecks(request, category, admissionTiming, facts),
      ];
      break;
    }
    case 'US-HUMANITARIAN':
      requirements = humanitarianChecks(request, admissionTiming);
      break;
    case 'US-MILITARY':
      requirements = [
        ...militaryChecks(request, applicationReceipt),
        ...naturalizationAt(date),
      ];
      break;
  }
  if (filingChannel) requirements.push(filingChannel);
  const { status: timing } = eligibility;
  const candidate = eligibility.earliestDate ?? date;
  const receipt = filedI485On ? date : receiptOn(candidate);
  if (receipt !== candidate && !partyOpen) {
    timingChecks.push(
      check(
        'TIME-PAPER-RECEIPT',
        'USCIS 纸质收件日',
        'USCIS paper receipt date',
        false,
        paperDefault ? [...s.paperReceipt, ...s.onlineFiling] : s.paperReceipt,
        undefined,
        [
          `纸质件最早可在 ${receipt} 收件。`,
          `The earliest paper receipt date is ${receipt}.`,
        ],
      ),
    );
  }
  const approvalDate = requirements.reduce(
    (earliest, item) =>
      item.approvalRequirementDate && item.approvalRequirementDate > earliest
        ? item.approvalRequirementDate
        : earliest,
    immigrantApplication || i485 ? (decision ?? receipt) : receipt,
  );
  if (i485 && decision) {
    requirements.push(
      ...i485PendencyChecks(
        request,
        filingReceipt,
        decisionOn ? decision : approvalDate,
        category,
        facts,
        filedI485On !== undefined,
      ),
    );
  }
  // Age, district residence and the years since the spouse became a citizen
  // are time requirements. With no date to assess them on they are only not
  // met yet, and the timing is open already. The marital union lacks those
  // years alone when no answer rules it out.
  const union = request.naturalization?.spouse;
  const unionBarred =
    all(
      union?.validMarriage,
      reviewed(union?.livedTogetherRequiredPeriod),
      union?.spouseCitizenRequiredPeriod,
      union?.marriageAndCitizenshipThroughOath,
    ) === false;
  const notYet = (item: UsFullCheck) =>
    naturalizing &&
    timing === 'UNKNOWN' &&
    (item.id === 'US-C01-AGE' ||
      item.id === 'US-C14-DISTRICT' ||
      (item.id === 'US-C13-MARITAL-UNION' && !unionBarred)) &&
    (item.filingStatus ?? item.status) === 'NOT_MET';
  const combine = (filing: boolean): PilotStatus => {
    if (timing === 'NOT_APPLICABLE') return timing;
    const statuses = requirements.flatMap((item) =>
      item.applicable === false ||
      item.informational ||
      notYet(item) ||
      (!filing && item.approvalRequirementDate)
        ? []
        : [filing ? (item.filingStatus ?? item.status) : item.status],
    );
    if (timing === 'NOT_MET' || statuses.includes('NOT_MET')) return 'NOT_MET';
    if (
      timing === 'UNKNOWN' ||
      statuses.includes('UNKNOWN') ||
      (!filing && i485 && !decision)
    )
      return 'UNKNOWN';
    return (filing ? receipt : approvalDate) > date ? 'FUTURE' : 'MET';
  };
  const status = combine(true);
  const approvalStatus =
    request.pathway === 'US-TRAVEL' ? undefined : combine(false);
  const notes =
    status === 'NOT_APPLICABLE'
      ? []
      : feeChecks(
          request,
          category,
          request.pathway === 'US-TRAVEL' ? date : (filedI485On ?? receipt),
          postmark,
          filedI485On,
        );
  const checks = [...timingChecks, ...requirements, ...notes];
  const pendingDetails = [
    ...new Set([
      ...(legacy?.pendingDetails ?? []),
      ...checks.flatMap((item) =>
        item.applicable === false ? [] : (item.pendingDetails ?? []),
      ),
    ]),
  ];
  const earliestDate =
    status === 'MET' || status === 'FUTURE' ? receipt : undefined;
  const approvalEarliestDate =
    approvalStatus === 'MET' || approvalStatus === 'FUTURE'
      ? approvalDate
      : undefined;
  // Timing alone, when other requirements keep the pathway from a filing date.
  const timeOnly =
    naturalizing && !earliestDate && (timing === 'MET' || timing === 'FUTURE');
  const summary = {
    MET: L(
      request.pathway === 'US-TRAVEL'
        ? '所填资料满足已评估的返美条件。'
        : '所填资料满足已评估的递交条件。',
      request.pathway === 'US-TRAVEL'
        ? 'The information entered meets the assessed requirements for return.'
        : 'The information entered meets the assessed filing requirements.',
    ),
    NOT_MET: L(
      '至少一项适用条件未满足。',
      'At least one applicable requirement is unmet.',
    ),
    UNKNOWN: L(
      '补齐缺失资料或取得个案结论后，再确认本路径条件。',
      'Complete the missing information or obtain the individual findings before confirming this pathway.',
    ),
    FUTURE: L(
      request.pathway === 'US-TRAVEL'
        ? '所填资料满足计划返美日的已评估条件。'
        : '已评估的递交条件须等到最早递交日。',
      request.pathway === 'US-TRAVEL'
        ? 'The information entered meets the assessed requirements on the planned return date.'
        : 'The assessed filing requirements can be met on the earliest filing date shown.',
    ),
    NOT_APPLICABLE: L(
      '该类绿卡无需取消条件。',
      'This type of green card does not require removal of conditions.',
    ),
  };
  const timingNotes =
    request.pathway !== 'US-CONDITIONS' &&
    legacy?.status !== 'NOT_APPLICABLE' &&
    legacy?.summary
      ? [
          !ask || waited?.summary === legacy.summary
            ? L(
                `仅时间评估：${legacy.summary}`,
                `Timing assessment: ${legacy.summary}`,
              )
            : waited
              ? L(
                  `仅时间评估（没有适用的党籍例外时）：${waited.summary}有例外的不用等满 ${partyYears} 年，${ask[0]}。`,
                  `Timing assessment if no party membership exception applies: ${waited.summary} With an exception there is no ${partyYears}-year wait; ${ask[1]}.`,
                )
              : L(
                  `仅时间评估：党籍一项待确认，还不能推算递交日期；${ask[0]}。`,
                  `Timing assessment: Party membership is still to be confirmed, so no filing date is worked out yet; ${ask[1]}.`,
                ),
        ]
      : [];
  return {
    policyAsOf: unitedStatesFull2026_11.asOf,
    columns: [
      {
        id: 'us.current-law-2026-11',
        title: L('美国现行规则', 'Current U.S. rules'),
        pathways: [
          {
            id: request.pathway,
            title: L(...titles[request.pathway]),
            status,
            ...(approvalStatus ? { approvalStatus } : {}),
            ...(earliestDate ? { earliestDate } : {}),
            ...(approvalEarliestDate ? { approvalEarliestDate } : {}),
            ...(timeOnly
              ? receipt > date
                ? { timeStatus: 'FUTURE', timeEarliestDate: receipt }
                : { timeStatus: 'MET' }
              : {}),
            summary: summary[status],
            checks,
            assumptions: [...(legacy?.assumptions ?? []), ...timingNotes],
            pendingDetails,
          },
        ],
      },
    ],
  };
}
