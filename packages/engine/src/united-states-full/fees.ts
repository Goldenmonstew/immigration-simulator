import { addDays } from '../dates';
import { afterYears } from '../pilot';
import type { IsoDate } from '../types';
import { nextUsBusinessDay } from '../united-states';
import {
  all,
  any,
  atMost,
  checksFor,
  poverty,
  reviewed,
  s,
  v,
  withNotice,
} from './check';
import type { Answer } from './check';
import { supportExemption } from './immigration';
import {
  isFamilyCategory,
  isUsImmigrantPathway,
  usApplicationMethod,
} from './petition';
import type { AdjustmentCategory } from './petition';
import type { UsFeeAnswers, UsFullRequest } from './types';

type Eb5FeeRequest = Pick<
  Partial<UsFullRequest>,
  'pathway' | 'conditional' | 'employment' | 'fees'
> & {
  admission?: Pick<NonNullable<UsFullRequest['admission']>, 'adjustmentBasis'>;
};

export function isUsEb5Petition(request: Eb5FeeRequest) {
  return (
    request.pathway === 'US-EMPLOYMENT' &&
    request.admission?.adjustmentBasis !== 'sij' &&
    request.employment?.category === 'eb5'
  );
}

export function usesUsEb5Postmark(request: Eb5FeeRequest) {
  if (request.fees?.channel === 'online') return false;
  if (request.pathway === 'US-CONDITIONS')
    return request.conditional === 'investor';
  if (!isUsEb5Petition(request)) return false;
  const regional = request.employment?.investment?.regionalCenter;
  return (
    regional === false ||
    (regional === true && request.fees?.eb5Amendment !== undefined)
  );
}

export function usesUsHr1FilingOn(
  pathway?: UsFullRequest['pathway'],
  fees?: UsFeeAnswers,
) {
  return (
    isUsImmigrantPathway(pathway) &&
    (fees?.hr1 === 'work-initial' || fees?.hr1 === 'tps')
  );
}

type ParoleFeeRequest = Pick<
  Partial<UsFullRequest>,
  'pathway' | 'conditional' | 'fees'
>;

export function usesUsParoleFee({
  pathway,
  conditional,
  fees,
}: ParoleFeeRequest) {
  return (
    !!pathway &&
    !(pathway === 'US-CONDITIONS' && conditional === 'none') &&
    fees?.hr1 === 'parole'
  );
}

function usParoleFeeAppliesOn(grantedOn?: IsoDate) {
  return grantedOn ? grantedOn >= v.hr1ParoleEffective.value : undefined;
}

export const usesUsParoleAdjustmentReturn = (request: ParoleFeeRequest) =>
  usesUsParoleFee(request) &&
  usParoleFeeAppliesOn(request.fees?.paroleGrantedOn) === true;

export function usParoleAdjustmentReturnAnswer(request: ParoleFeeRequest) {
  const { fees } = request;
  if (
    usesUsParoleAdjustmentReturn(request) &&
    fees?.paroleAdjustmentReturnOn === fees?.paroleGrantedOn
  )
    return fees?.paroleAdjustmentReturn;
}

export function feeChecks(
  request: UsFullRequest,
  category: AdjustmentCategory,
  receipt: IsoDate,
  filingOn?: IsoDate,
  filedI485On?: IsoDate,
) {
  const check = checksFor(request);
  const a = request.fees;
  const date = filingOn ?? receipt;
  const channel = a?.channel;
  const law = v.fees.value;
  const consular = v.consularFees.value;
  const eb5 = v.eb5Fees.value;
  const immigration = usApplicationMethod(
    request.pathway,
    request.admission?.process,
  );
  const eb5Petition = isUsEb5Petition(request);
  const eb5Postmark = usesUsEb5Postmark(request)
    ? eb5Petition
      ? a?.eb5FilingOn
      : a?.filingOn
    : undefined;
  const eb5Receipt = eb5Petition
    ? nextUsBusinessDay(request.simulationDate)
    : receipt;
  const eb5CrossesSwitch =
    !eb5Postmark &&
    (request.simulationDate >= eb5.effective || eb5Receipt >= eb5.effective);
  const eb5BeforeSwitch = (eb5Postmark ?? eb5Receipt) < eb5.effective;
  const military = request.pathway === 'US-MILITARY';
  const refugee =
    request.pathway === 'US-HUMANITARIAN' &&
    request.humanitarian?.status === 'refugee';

  const fee = (
    id: string,
    form: string,
    cost: number | undefined,
    sources = s.fee,
    pending = 'PD-276',
    detail?: [string, string],
  ) =>
    check(
      `C44-${id}`,
      `${form} 费用`,
      `${form} fee`,
      cost === undefined ? undefined : true,
      sources,
      pending,
      detail ??
        (cost === undefined
          ? [
              '金额取决于所选类别、递交渠道或减免，尚待确认。',
              'The amount depends on the category, filing channel or fee relief and is still to be confirmed.',
            ]
          : [`应计表格费用 USD ${cost}。`, `Scheduled form fee: USD ${cost}.`]),
    );
  const paperOnly = (amount: number) =>
    channel === 'online' ? undefined : amount;
  const eb5Sources = [...s.fee, ...s.eb5Fee];
  const eb5Fee = (
    id: string,
    form: string,
    old: number | undefined,
    current: number,
    sources = eb5Sources,
  ) => {
    if (channel === 'online')
      return fee(id, form, undefined, sources, 'PD-265');

    const amount = eb5BeforeSwitch ? old : current;
    const detail: [string, string] | undefined =
      old !== undefined && old !== current && eb5CrossesSwitch
        ? [
            `金额待确认，取决于邮戳日。邮戳早于 ${eb5.effective} 为 USD ${old}，自该日起为 USD ${current}。`,
            `Confirm the postmark date to determine the fee. A postmark before ${eb5.effective} costs USD ${old} and a postmark on or after that date costs USD ${current}.`,
          ]
        : old === undefined && (eb5CrossesSwitch || amount === undefined)
          ? [
              `请确认邮戳日。${form} 自 ${eb5.effective} 起适用 USD ${current}，此前无该表费率。`,
              `Confirm the postmark date. The ${form} fee of USD ${current} applies from ${eb5.effective}; this form has no earlier fee rate.`,
            ]
          : undefined;
    return fee(
      id,
      form,
      detail ? undefined : amount,
      sources,
      'PD-265',
      detail,
    );
  };
  const lookup = (amounts: { online: number; paper: number }) =>
    channel
      ? amounts[channel]
      : amounts.online === amounts.paper
        ? amounts.paper
        : undefined;
  const baseline = poverty(a?.household);
  const povertyLaw = v.poverty.value;
  const currentPoverty =
    date >= povertyLaw.effective && date <= povertyLaw.feeReliefThrough;
  const income = a?.household?.incomeUsd;
  const waiverQualified = any(
    a?.receivesMeansTestedBenefit,
    reviewed(a?.extremeFinancialHardship),
    currentPoverty && baseline !== undefined
      ? atMost(income, baseline * law.waiverRatio)
      : undefined,
  );
  const reducedQualified =
    currentPoverty && baseline !== undefined
      ? atMost(income, baseline * law.reducedRatio)
      : undefined;

  const relief = (allowsWaiver: boolean, allowsReduction = false): Answer => {
    if (a?.relief === undefined)
      return allowsWaiver || allowsReduction ? undefined : true;
    if (a.relief === 'none') return true;
    if (a.relief === 'reduced')
      return all(
        allowsReduction,
        channel === undefined ? undefined : channel === 'paper',
        reducedQualified,
      );
    return all(
      allowsWaiver,
      channel === undefined ? undefined : channel === 'paper',
      waiverQualified,
    );
  };
  const relievedFee = (
    base: number | undefined,
    allowed: Answer,
    reduced: number | undefined = undefined,
  ) => {
    if (!a?.relief || a.relief === 'none') return base;
    if (allowed === false) return base;
    if (allowed === undefined) return undefined;
    return a.relief === 'waiver' ? law.none : reduced;
  };

  const checks = [];
  let reliefStatus: Answer = true;
  switch (request.pathway) {
    case 'US-NATURALIZATION':
    case 'US-SPOUSE':
    case 'US-MILITARY':
      reliefStatus = military ? true : relief(true, true);
      checks.push(
        fee(
          'N400',
          'N-400',
          military
            ? law.none
            : relievedFee(lookup(law.n400), reliefStatus, law.n400Reduced),
        ),
      );
      checks.push(
        fee(
          'N336',
          'N-336',
          military ? law.none : relievedFee(lookup(law.n336), relief(true)),
          s.n336Fee,
        ),
      );
      break;
    case 'US-CONDITIONS':
      if (request.conditional === 'investor') {
        reliefStatus = relief(false);
        checks.push(eb5Fee('I829', 'I-829', eb5.old.i829, eb5.current.i829));
      } else if (request.conditional === 'marriage') {
        const abuse = request.conditions?.marriage?.filing === 'abuse';
        const exemption = reviewed(request.conditions?.marriage?.waiverBasis);
        reliefStatus = abuse && exemption === true ? true : relief(true);
        checks.push(
          fee(
            'I751',
            'I-751',
            abuse && exemption !== false
              ? exemption === true
                ? law.none
                : undefined
              : relievedFee(lookup(law.i751), reliefStatus),
          ),
        );
      }
      break;
    case 'US-TRAVEL': {
      const travel = request.travel;
      switch (travel?.feeForm) {
        case 'i90': {
          const birth = request.dateOfBirth;
          const birthday = birth
            ? afterYears(birth, v.registration.value.renewAge)
            : undefined;
          const ageExempt = !!(
            birthday &&
            birth &&
            travel.cardExpiresOn &&
            travel.cardExpiresOn >
              afterYears(birth, v.address.value.expiresBeforeAge) &&
            date >= birthday &&
            date <= addDays(birthday, v.registration.value.reRegisterDays)
          );
          const exempt =
            travel.replacementReason === 'error-or-not-delivered' ||
            (travel.replacementReason === 'age-14' && ageExempt);
          reliefStatus = exempt ? true : relief(true);
          checks.push(
            fee(
              'I90',
              'I-90',
              exempt ? law.none : relievedFee(lookup(law.i90), reliefStatus),
            ),
          );
          break;
        }
        case 'i131':
          reliefStatus = relief(false);
          checks.push(fee('I131', 'I-131', paperOnly(law.reentryPermit)));
          break;
        case 'ds117':
          checks.push(fee('DS117', 'DS-117', consular.ds117, s.ds117Fee));
          checks.push(fee('SB1-IV', 'SB-1', consular.other, s.consularFee));
          break;
        case 'i131a':
          checks.push(fee('I131A', 'I-131A', law.i131a));
          break;
        case 'ar11':
          checks.push(fee('AR11', 'AR-11', law.address, s.address));
          break;
        case 'g325r':
          checks.push(
            fee(
              'G325R',
              'G-325R',
              channel === 'paper' ? undefined : law.registration,
              s.registration,
              'PD-268',
            ),
          );
          break;
        case undefined:
          checks.push(
            fee(
              'TRAVEL-FORM',
              'I-90 / I-131 / DS-117 / I-131A / AR-11 / G-325R',
              undefined,
            ),
          );
          break;
      }
      break;
    }
    case 'US-FAMILY': {
      if (!isFamilyCategory(category)) break;
      reliefStatus = relief(false);
      checks.push(fee('I130', 'I-130', lookup(law.i130)));
      break;
    }
    case 'US-EMPLOYMENT': {
      if (category !== 'employment') break;
      reliefStatus = relief(false);
      const e = request.employment;
      if (eb5Petition) {
        const regional = e?.investment?.regionalCenter;
        const amendment = a?.eb5Amendment;
        const id = 'EB5-PETITION';
        if (regional === false) {
          checks.push(eb5Fee(id, 'I-526', eb5.old.i526, eb5.current.i526));
        } else if (regional && amendment === false) {
          checks.push(
            eb5Fee(
              id,
              'I-526E',
              eb5.old.i526e + eb5.old.integrity,
              eb5.current.i526e + eb5.current.integrity,
            ),
          );
        } else if (regional && amendment === true) {
          const form = a?.eb5AmendmentForm;
          if (form === 'i527') {
            checks.push(
              eb5Fee(id, 'I-527', undefined, eb5.current.i527, s.i527Fee),
            );
          } else if (
            form === 'i526e' ||
            (!eb5CrossesSwitch && eb5BeforeSwitch)
          ) {
            checks.push(
              eb5Fee(id, 'I-526E', eb5.old.amendment, eb5.current.amendment),
            );
          } else {
            const detail: [string, string] = [
              `请确认所递交的表格。邮戳自 ${eb5.effective} 起，I-526E 修订为 USD ${eb5.current.amendment}，I-527 为 USD ${eb5.current.i527}。`,
              `Confirm which form you are filing. For postmarks from ${eb5.effective}, an I-526E amendment costs USD ${eb5.current.amendment} and Form I-527 costs USD ${eb5.current.i527}.`,
            ];
            if (eb5CrossesSwitch) {
              detail[0] += ` 邮戳早于该日的 I-526E 修订为 USD ${eb5.old.amendment}。`;
              detail[1] += ` An I-526E amendment postmarked before that date costs USD ${eb5.old.amendment}.`;
            }
            checks.push(
              fee(
                id,
                'I-526E / I-527',
                undefined,
                [...eb5Sources, ...s.i527Fee],
                'PD-265',
                detail,
              ),
            );
          }
        } else {
          checks.push(
            fee(
              id,
              regional ? 'I-526E' : 'I-526 / I-526E',
              undefined,
              eb5Sources,
              'PD-265',
            ),
          );
        }
      } else if (e?.category === 'gold-card') {
        const people = e.gold?.includedPeople;
        checks.push(
          fee(
            'I140G',
            'I-140G',
            people && channel !== 'paper'
              ? people * v.gold.value.feePerPersonUsd
              : undefined,
            s.gold,
            'PD-276',
          ),
        );
      } else {
        const base = lookup(law.i140);
        const self =
          e?.i140SelfPetition ??
          (e?.category === 'eb1a' || e?.category === 'eb2-niw');
        const surcharge = self
          ? law.i140AsylumProgram.small
          : e?.employerNonprofit
            ? law.i140AsylumProgram.nonprofit
            : e?.employerEmployees === undefined ||
                e.employerNonprofit === undefined
              ? undefined
              : e.employerEmployees <= law.smallEmployerMax
                ? law.i140AsylumProgram.small
                : law.i140AsylumProgram.regular;
        checks.push(
          fee(
            'I140',
            'I-140',
            e?.category && base !== undefined && surcharge !== undefined
              ? base + surcharge
              : undefined,
          ),
        );
        if (a?.premiumProcessing) checks.push(fee('I907', 'I-907', law.i907));
      }
      break;
    }
    case 'US-ADJUSTMENT':
    case 'US-HUMANITARIAN':
      break;
  }
  if (isFamilyCategory(category) || category === 'employment') {
    const exempt = supportExemption(request, category);
    if (exempt !== true)
      checks.push(
        fee(
          'I864',
          'I-864',
          immigration === 'consular' && exempt === false
            ? consular.i864
            : immigration === 'adjustment'
              ? law.i864
              : undefined,
          [...s.fee, ...s.consularFee],
        ),
      );
  }
  if (!filedI485On && immigration === 'adjustment') {
    const child =
      request.dateOfBirth !== undefined &&
      receipt < afterYears(request.dateOfBirth, law.i485ChildAge);
    const fees = !request.dateOfBirth
      ? undefined
      : child && a?.applyingWithParent
        ? law.i485Child
        : child && a?.applyingWithParent === undefined
          ? undefined
          : law.i485;
    const free = refugee || a?.specialFeeExemption === true;
    const onlineAvailable =
      channel !== 'online' || reviewed(a?.onlineCategoryAvailable) === true;
    const amount = free
      ? law.none
      : fees && onlineAvailable
        ? lookup(fees)
        : undefined;
    reliefStatus = free
      ? true
      : relief(request.humanitarian?.status === 'asylee');
    checks.push(
      fee(
        'I485',
        'I-485',
        relievedFee(amount, reliefStatus),
        s.fee,
        'PD-267',
        amount === undefined && channel === 'online'
          ? [
              `参考网申 USD ${law.i485.online}／纸申 USD ${law.i485.paper}，请核实该类别网申是否开放及儿童费率。`,
              `Listed general fees are USD ${law.i485.online} online or USD ${law.i485.paper} on paper. Confirm online access for the category and any child rate.`,
            ]
          : undefined,
      ),
    );
    if (a?.adjustmentSupplementA)
      checks.push(fee('I485A', 'I-485 Supplement A', law.supplementAUsd));
  } else if (immigration === 'consular') {
    const amount = isFamilyCategory(category)
      ? consular.family
      : category === 'employment'
        ? consular.employment
        : a?.consularFeeCategory
          ? consular[a.consularFeeCategory]
          : undefined;
    checks.push(fee('IMMIGRANT-VISA', 'DS-260 / IV', amount, s.consularFee));
    checks.push(
      fee(
        'IMMIGRANT-FEE',
        'USCIS Immigrant Fee',
        a?.specialFeeExemption ? law.none : law.immigrantFee,
      ),
    );
  }
  if (a?.travelForm === 'advance-parole') {
    checks.push(
      fee('ADVANCE-PAROLE', 'I-131 Advance Parole', lookup(law.advanceParole)),
    );
  }
  if (a?.travelForm === 'refugee-document') {
    const adult = request.dateOfBirth
      ? date >= afterYears(request.dateOfBirth, law.refugeeTravel.adultAge)
      : undefined;
    checks.push(
      fee(
        'REFUGEE-TRAVEL',
        'I-131 Refugee Travel Document',
        refugee
          ? law.none
          : adult === undefined
            ? undefined
            : adult
              ? law.refugeeTravel.adult
              : law.refugeeTravel.minor,
      ),
    );
  }

  const hr1 = v.hr1Fees.value;
  const hr1FilingOn = usesUsHr1FilingOn(request.pathway, a)
    ? a?.hr1FilingOn
    : undefined;
  const hr1Date = isUsImmigrantPathway(request.pathway)
    ? (hr1FilingOn ?? request.simulationDate)
    : date;
  const period = hr1Date < hr1.effective ? 0 : 1;
  const feesByType = {
    'asylum-initial': hr1.asylumInitial,
    'work-initial': hr1.workInitial[period],
    'work-renewal-asylum': hr1.asylumWorkRenewal,
    'work-renewal-other': hr1.otherWorkRenewal,
    tps: hr1.tps[period],
    sij: hr1.sij,
    i94: hr1.i94[period],
  };
  const hr1Item = a?.hr1;
  if (hr1Item === 'asylum-annual') {
    checks.push(
      fee('HR1', 'H.R. 1', undefined, s.hr1AsylumAnnualFee, 'PD-276', [
        '庇护待决年费须在 USCIS 发出个别缴费通知后缴纳，金额和期限以该通知为准。',
        'Wait for the individual USCIS notice, which gives the amount and due date for the annual asylum fee.',
      ]),
    );
  } else if (
    hr1Item === 'parole' &&
    usParoleFeeAppliesOn(a?.paroleGrantedOn) === false
  ) {
    const { value: effective, sources } = v.hr1ParoleEffective;
    checks.push({
      ...fee('HR1', 'H.R. 1', law.none, sources, 'PD-276', [
        `本次假释在 ${effective} 前已实际获准，H.R. 1 假释费不适用。`,
        `This parole was granted before ${effective}. The H.R. 1 parole fee does not apply.`,
      ]),
      applicable: false,
    });
  } else if (hr1Item === 'parole') {
    const exception = usParoleAdjustmentReturnAnswer(request);
    const detail: [string, string] =
      exception === false
        ? [
            '按所填答案，本次假释不适用 INA §245 调整身份申请人临时旅行返美例外。假释费取决于实际获准假释的时间和其他法定例外。收到有条件批准或缴费通知后，请按主管机关指示核对金额。',
            'On your answer, the temporary-return exception for an INA §245 adjustment applicant does not apply to this grant. The amount depends on the actual grant of parole and any other exceptions. Follow the agency’s instructions if it notifies you of conditional approval or requests payment.',
          ]
        : [
            '假释费在实际获准假释时触发。请按本次获准假释的日期重新确认：你是否在临时旅行后返美时获准此次假释，并在当时是依据 INA §245 合法提出调整身份申请的人？其他法定例外及金额以主管机关认定和通知为准。',
            'The fee is triggered by the actual grant of parole. For the grant date being assessed, confirm whether you were granted parole on return from temporary travel abroad and were a lawful applicant for adjustment of status under INA §245 at the time. The agency determines any other exceptions and gives payment instructions.',
          ];
    checks.push(
      fee(
        'HR1',
        'H.R. 1',
        exception === true ? law.none : undefined,
        s.hr1ParoleFee,
        'PD-276',
        exception === true ? undefined : detail,
      ),
    );
  } else if (hr1Item) {
    checks.push(fee('HR1', 'H.R. 1', feesByType[hr1Item], s.hr1Fee));
  }
  if (!filedI485On) {
    const feeRelief = check(
      'C45-FEE-RELIEF',
      '费用减免及 H.R. 1 附加费',
      'Fee relief and H.R. 1 additional fees',
      reliefStatus,
      [...s.feeRelief, ...s.hr1Fee],
      'PD-276',
      [
        `适用表格的 I-912 可按资检福利、家庭收入不超过贫困线 ${law.waiverRatio * 100}% 或极端经济困难申请。N-400 纸申减费门槛为 ${law.reducedRatio * 100}%。H.R. 1 费用另核对法定豁免。`,
        `For eligible forms, I-912 can use means-tested benefits, household income at or below ${law.waiverRatio * 100}% of the poverty guideline, or extreme financial hardship. The paper N-400 reduced fee uses ${law.reducedRatio * 100}%. Check statutory exceptions separately for H.R. 1 fees.`,
      ],
    );
    checks.push(
      a?.relief && a.relief !== 'none'
        ? withNotice(
            request,
            feeRelief,
            [
              `贫困线按递交时有效的指引，${povertyLaw.year} 年表只确认用到 ${povertyLaw.feeReliefThrough}；之后递交的，先看 ${povertyLaw.year + 1} 年新表是否已公布。`,
              `The guideline in effect at filing applies. The ${povertyLaw.year} table is confirmed only through ${povertyLaw.feeReliefThrough}. For later filings, check whether the ${povertyLaw.year + 1} table has been published.`,
            ],
            s.feeReliefGuideline,
          )
        : feeRelief,
    );
  }
  return checks;
}
