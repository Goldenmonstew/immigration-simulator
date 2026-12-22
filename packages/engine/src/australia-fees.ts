import {
  auCharges as charges,
  auFeesFirstCheckedOn,
  auPublicCriteria,
} from '@uk-immigration/policy-data/australia';
import { australiaNamedPathways, checker } from './australia-check';
import type { AuFullPathId, AuFullRequest } from './australia-full';
import { functionalEnglish } from './australia-skilled';
import type { CountryCheck } from './country-result';
import { fullYears } from './dates';
import { textFor } from './rule';
import type { IsoDate } from './types';

export interface AuFeeAnswers {
  pacificRegionalPassport?: boolean;
  additionalAdults?: number;
  additionalMinors?: number;
  /** Home Affairs' determination that the non-exempt adult 186 primary applicant owes the second instalment. */
  chargeablePrimaryApplicant?: boolean;
  /** Non-exempt additional adults assessed as lacking functional English. */
  chargeableAdditionalAdults?: number;
  /** Payment before grant for every chargeable secondary applicant. */
  additionalInstalmentsPaid?: boolean;
  /** Item 1114B(2)(b) religious nomination exemption. */
  religiousNominationExemption?: boolean;
  employerAnnualTurnover?: number;
  regionalPosition?: boolean;
  paperReturnApplication?: boolean;
  /** IMMI 16/099 Schedule exemption status at the proposed paper lodgement. */
  paperReturnChargeExemption?: {
    paperReturnChargeExempt?: boolean;
    paperReturnChargeEvidenceDate?: IsoDate;
  };
  /** Confirm the actual Schedule 1 fee category at combined lodgement. */
  partnerCategory?:
    'ordinary' | 'qualifying-current-300' | 'qualifying-former-300';
  /** Confirmed standard Schedule 1 category at this combined lodgement. */
  partnerOnshoreStandardFeeConfirmedOn?: IsoDate;
  partnerOffshoreStandardFeeConfirmedOn?: IsoDate;
  citizenship?: {
    concessionCard?: 'none' | 'holder' | 'listed-dependant';
    includedWithResponsibleParent?: boolean;
    qualifyingPermanentForcesDays?: number;
    /** Qualifying historical child migrant or section 21(8) statelessness application. */
    otherExemption?: boolean;
    previousApplicationWithTest?: IsoDate | 'none';
  };
}

const money = (n: number) => 'AUD ' + n.toLocaleString('en-AU');
const budgetId = 'AU-FEES-APPLICATION';

function citizenshipBudget(r: AuFullRequest) {
  const params = charges.citizenship.value;
  const a = r.fees?.citizenship;
  const age = r.dateOfBirth
    ? fullYears(r.dateOfBirth, r.simulationDate)
    : undefined;
  const branch = r.citizenship?.medicalBranch;
  const minor =
    age === undefined ? undefined : age < auPublicCriteria.adult.value;
  const withParent =
    age !== undefined &&
    age < params.childWithParentAge &&
    a?.includedWithResponsibleParent;
  const exempt =
    withParent ||
    a?.otherExemption ||
    (a?.qualifyingPermanentForcesDays !== undefined &&
      a.qualifyingPermanentForcesDays >= params.defenceDays);
  const ordinary =
    age !== undefined &&
    age >= auPublicCriteria.adult.value &&
    age < params.seniorAge &&
    branch === 'none';
  const other =
    minor ||
    (age !== undefined && age >= params.seniorAge) ||
    branch === 'incapacity-confirmed' ||
    branch === 'sensory-confirmed';
  const retest =
    a?.previousApplicationWithTest &&
    a.previousApplicationWithTest !== 'none' &&
    a.previousApplicationWithTest >= params.priorApplicationFrom;
  const concession =
    a?.concessionCard === 'holder' ||
    (a?.concessionCard === 'listed-dependant' && minor);
  let total: number | undefined;
  if (exempt) total = 0;
  else if (
    (ordinary || other) &&
    a?.concessionCard !== undefined &&
    a.otherExemption === false &&
    a.qualifyingPermanentForcesDays !== undefined &&
    age !== undefined &&
    (age >= params.childWithParentAge ||
      a.includedWithResponsibleParent !== undefined) &&
    (other || a.previousApplicationWithTest !== undefined)
  ) {
    if (other || retest)
      total = concession ? params.otherConcession : params.other;
    else total = concession ? params.generalConcession : params.general;
  }
  // Items 7–8 can apply even without a prior test. The questionnaire does
  // not establish the refusal ground or either of the reapplication deadlines.
  const possibleFreeReapplication =
    r.simulationDate > auFeesFirstCheckedOn &&
    total !== undefined &&
    total !== 0;
  const adviceZh = possibleFreeReapplication
    ? ' 此前仅因居住要求被拒且在法定期限内重申时可能免缴（Sch 3 items 7–8，PD-551）。'
    : '';
  const adviceEn = possibleFreeReapplication
    ? ' A timely reapplication after a refusal solely on residence grounds may be free (Sch 3 items 7–8, PD-551).'
    : '';
  const amountZh =
    total === undefined
      ? '请补充年龄、申请类别、优惠卡、免收费及重申情况。'
      : possibleFreeReapplication
        ? `未适用重申免缴时，暂估 ${money(total)}。`
        : `本次申请 ${money(total)}。`;
  const amountEn =
    total === undefined
      ? 'Confirm age, eligibility category, concession, exemption and prior application.'
      : possibleFreeReapplication
        ? `Estimated fee before any reapplication exemption: ${money(total)}.`
        : `This application costs ${money(total)}.`;
  const result = checker(r.locale)(
    budgetId,
    total === undefined || possibleFreeReapplication ? undefined : true,
    '入籍申请费用',
    'Citizenship application fee',
    `${amountZh} 普通申请 ${money(params.general)}，优惠 ${money(params.generalConcession)}；其他类别 ${money(params.other)}，优惠 ${money(params.otherConcession)}。符合条件且随家长同表的未满 ${params.childWithParentAge} 岁子女免费，入籍考试及重考免费。${adviceZh}`,
    `${amountEn} General eligibility ${money(params.general)} (concession ${money(params.generalConcession)}); other situations ${money(params.other)} (concession ${money(params.otherConcession)}). Eligible children under ${params.childWithParentAge} on their parent's form and citizenship tests or resits are free.${adviceEn}`,
    'SRC-209',
    'Sch 3 items 5–18',
    possibleFreeReapplication ? 'PD-551' : undefined,
  );
  result.sources.push(
    ...charges.citizenship.sources.filter((s) => s.srcId !== 'SRC-209'),
    {
      srcId: 'SRC-215',
      locator: 'Citizenship test; After the test → If you fail the test',
    },
  );
  return result;
}

export function australiaPaperReturnFeeFields(
  r: Pick<
    AuFullRequest,
    'pathway' | 'pathways' | 'fees' | 'rrv' | 'simulationDate'
  >,
) {
  const named = australiaNamedPathways(r);
  const method =
    (!named || named.includes('AU-RRV')) && r.rrv?.status !== 'former-citizen';
  const exemption = method && r.fees?.paperReturnApplication === true;
  return {
    method,
    exemption,
    evidenceAtLodgement:
      exemption &&
      r.fees?.paperReturnChargeExemption?.paperReturnChargeEvidenceDate ===
        r.simulationDate,
  };
}

function returnBudget(r: AuFullRequest) {
  const rate = charges.returnVisa.value;
  const f = r.fees;
  const fields = australiaPaperReturnFeeFields(r);
  const paper = fields.method ? f?.paperReturnApplication : undefined;
  const exempt =
    r.rrv?.status === 'former-citizen'
      ? true
      : fields.evidenceAtLodgement
        ? f?.paperReturnChargeExemption?.paperReturnChargeExempt
        : undefined;
  const surcharge =
    paper === false || exempt === true
      ? 0
      : paper === true && exempt === false
        ? rate.nonInternet
        : undefined;
  const base =
    f?.pacificRegionalPassport === undefined
      ? undefined
      : f.pacificRegionalPassport
        ? rate.pacific
        : rate.standard;
  const total =
    base === undefined || surcharge === undefined
      ? undefined
      : base + surcharge;
  const unresolvedExemption = paper === true && exempt === undefined;
  const result = checker(r.locale)(
    budgetId,
    total === undefined ? undefined : true,
    '返程签证申请费用',
    'Resident Return visa application fee',
    `${unresolvedExemption ? '请核对拟递交日的纸质附加费豁免资格（PD-552）。' : total === undefined ? (exempt === true ? '请确认护照。' : '请确认护照及递交方式。') : `每份申请 ${money(total)}。`} 每人单独申请，标准 ${money(rate.standard)}，太平洋地区护照 ${money(rate.pacific)}。纸质递交且不符合 IMMI 16/099 豁免时加收 ${money(rate.nonInternet)}，该文书 ${rate.paperInstrumentLapses} 失效。`,
    `${unresolvedExemption ? 'Confirm the paper surcharge exemption at the proposed lodgement date (PD-552).' : total === undefined ? (exempt === true ? 'Confirm the passport.' : 'Confirm passport and lodgement method.') : `Each application costs ${money(total)}.`} Each person applies separately. Standard ${money(rate.standard)}, Pacific-regional passport ${money(rate.pacific)}. Paper lodgement adds ${money(rate.nonInternet)} when no IMMI 16/099 exemption applies; that instrument lapses on ${rate.paperInstrumentLapses}.`,
    'SRC-200',
    charges.returnVisa.sources[0].locator,
    unresolvedExemption ? 'PD-552' : undefined,
  );
  result.sources.push({
    srcId: 'SRC-066',
    locator: 'Step by step → Apply for the visa',
  });
  result.sources.push(...charges.returnVisa.sources.slice(1));
  return result;
}

function employerBudget(id: AuFullPathId, r: AuFullRequest) {
  const f = r.fees;
  const levy = charges.trainingLevy.value;
  const training =
    f?.employerAnnualTurnover === undefined
      ? undefined
      : f.employerAnnualTurnover < levy.turnover
        ? levy.small
        : levy.other;
  const nomination =
    id === 'AU-186-DE' || f?.regionalPosition === false
      ? charges.nomination.value
      : f?.regionalPosition
        ? 0
        : undefined;
  const total =
    training === undefined || nomination === undefined
      ? undefined
      : training + nomination;
  const nominationText =
    nomination === undefined
      ? `AUD 0 / ${money(charges.nomination.value)}`
      : money(nomination);
  const levyText =
    training === undefined
      ? `${money(levy.small)} / ${money(levy.other)}`
      : money(training);
  const result = checker(r.locale)(
    'AU-FEES-EMPLOYER',
    total === undefined ? undefined : true,
    '雇主承担的费用',
    'Employer charges',
    `雇主提名费 ${nominationText}，SAF 培训税 ${levyText}。${total === undefined ? '确认岗位地区及雇主营业额后计算。' : `雇主合计 ${money(total)}。`}`,
    `Employer nomination ${nominationText}, SAF levy ${levyText}. ${total === undefined ? 'Confirm position location and annual turnover to calculate the total.' : `Employer total ${money(total)}.`}`,
    'SRC-200',
    'reg 5.37(2)–(3)',
  );
  result.sources.push(...charges.trainingLevy.sources);
  return result;
}

const tariffs = {
  'AU-186-TRT': charges.employer,
  'AU-186-DE': charges.employer,
  'AU-189-PT': charges.independent,
  'AU-189-HK': charges.independent,
  'AU-190': charges.nominated,
  'AU-191': charges.regional,
  'AU-191-HK': charges.regionalHk,
  'AU-PARTNER': charges.partner,
  'AU-858': charges.innovation,
};

function primarySecondInstalment(
  id: keyof typeof tariffs,
  r: AuFullRequest,
  confirmBudget = false,
): number | undefined {
  const employer = id === 'AU-186-TRT' || id === 'AU-186-DE';
  if (
    !employer &&
    id !== 'AU-189-HK' &&
    id !== 'AU-191-HK' &&
    id !== 'AU-858' &&
    (!confirmBudget || (id !== 'AU-189-PT' && id !== 'AU-190'))
  )
    return 0;
  const date = confirmBudget
    ? r.simulationDate
    : (r.english?.functionalApplicationDate ?? r.simulationDate);
  const age = r.dateOfBirth ? fullYears(r.dateOfBirth, date) : undefined;
  if (age !== undefined && age < auPublicCriteria.adult.value) return 0;
  if (employer) {
    if (r.fees?.religiousNominationExemption) return 0;
    if (r.fees?.chargeablePrimaryApplicant === true)
      return charges.employerPrimarySecond.value;
    if (!confirmBudget && r.fees?.chargeablePrimaryApplicant === false)
      return 0;
  }
  const functional = functionalEnglish(
    confirmBudget && r.english
      ? { ...r, english: { ...r.english, functionalApplicationDate: date } }
      : r,
  );
  if (functional === true) return 0;
  if (!confirmBudget && !employer && functional === false && age !== undefined)
    return tariffs[id].value.second;
  return undefined;
}

export function australiaPartnerStandardFeeField(
  r: Pick<
    AuFullRequest,
    | 'pathway'
    | 'pathways'
    | 'fees'
    | 'partner'
    | 'partnerApplication'
    | 'simulationDate'
  >,
) {
  const date = r.partnerApplication?.lodged ?? r.simulationDate;
  const stream = r.partnerApplication?.stream ?? r.partner?.stream;
  const named = australiaNamedPathways(r);
  const field =
    !named || named.includes('AU-PARTNER')
      ? stream === 'offshore'
        ? 'partnerOffshoreStandardFeeConfirmedOn'
        : stream === 'onshore' && r.fees?.partnerCategory === 'ordinary'
          ? 'partnerOnshoreStandardFeeConfirmedOn'
          : undefined
      : undefined;
  const evidenceDate = field && r.fees?.[field];
  return {
    field: inFeeVerificationExtension(date) ? field : undefined,
    evidenceField:
      evidenceDate && inFeeVerificationExtension(evidenceDate)
        ? field
        : undefined,
    confirmed: inFeeVerificationExtension(date) && evidenceDate === date,
  };
}

function inFeeVerificationExtension(date: IsoDate) {
  return date > auFeesFirstCheckedOn && date < charges.nextIndexation.value;
}

function currentBudget(
  id: AuFullPathId,
  r: AuFullRequest,
  date: IsoDate,
): CountryCheck[] {
  if (id === 'AU-CITIZENSHIP') return [citizenshipBudget(r)];
  if (id === 'AU-RRV') return [returnBudget(r)];
  const f = r.fees;
  const employer = id === 'AU-186-TRT' || id === 'AU-186-DE';
  const partner = id === 'AU-PARTNER';
  const stream = r.partnerApplication?.stream ?? r.partner?.stream;
  const offshore = stream === 'offshore';
  // The family estimate assumes a single combined lodgement (SRC-600,
  // reg 2.12C(10) table item 4 and reg 2.12C(11)).
  const onshoreRate = charges.onshoreApplication.value;
  const onshoreApplies = partner && date >= onshoreRate.from && !offshore;
  const onshoreCharge = onshoreApplies
    ? f?.pacificRegionalPassport
      ? 0
      : f?.pacificRegionalPassport === undefined ||
          stream === undefined ||
          f.additionalAdults === undefined ||
          f.additionalMinors === undefined
        ? undefined
        : onshoreRate.amount * (1 + f.additionalAdults + f.additionalMinors)
    : 0;
  let tariff = tariffs[id];
  if (partner && !offshore) {
    if (f?.partnerCategory === 'qualifying-current-300')
      tariff = charges.currentProspectiveMarriage;
    if (f?.partnerCategory === 'qualifying-former-300')
      tariff = charges.formerProspectiveMarriage;
  }
  const rate = tariff.value;
  const chosen = f?.pacificRegionalPassport ? rate.pacific : rate.standard;
  const first =
    f?.pacificRegionalPassport !== undefined &&
    f.additionalAdults !== undefined &&
    f.additionalMinors !== undefined &&
    (!partner || offshore || f.partnerCategory !== undefined) &&
    onshoreCharge !== undefined
      ? chosen[0] +
        chosen[1] * f.additionalAdults +
        chosen[2] * f.additionalMinors +
        onshoreCharge
      : undefined;

  const confirmBudget = inFeeVerificationExtension(date);
  const primarySecond = primarySecondInstalment(id, r, confirmBudget);
  const additional =
    f?.additionalAdults === 0 || (employer && f?.religiousNominationExemption)
      ? 0
      : confirmBudget &&
          f?.additionalAdults !== undefined &&
          f.chargeableAdditionalAdults !== undefined &&
          f.chargeableAdditionalAdults > f.additionalAdults
        ? undefined
        : f?.chargeableAdditionalAdults;
  const second =
    rate.second === 0
      ? 0
      : primarySecond === undefined || additional === undefined
        ? undefined
        : primarySecond + additional * rate.second;
  const total =
    first !== undefined && second !== undefined ? first + second : undefined;
  const standardPartner = australiaPartnerStandardFeeField(r);
  const unconfirmedPartnerTariff =
    partner &&
    total !== undefined &&
    standardPartner.field &&
    !standardPartner.confirmed;
  const unconfirmedPrimaryFee =
    confirmBudget && first !== undefined && primarySecond === undefined;
  const partnerTariffNote = textFor(r)(
    ' 此金额按一般费档估算。请确认申请在合并递交日属于一般费档，某些类别可减免（PD-553）。',
    ' This estimate assumes the standard tariff. Confirm that it applies at combined lodgement, as some categories qualify for a reduction or exemption (PD-553).',
  );
  const firstText = first === undefined ? undefined : money(first);
  const std = rate.standard.map(money).join(' / ');
  const concession = rate.pacific.map(money).join(' / ');
  const secondText = second === undefined ? undefined : money(second);
  const secondRatesZh = employer
    ? `经正式评定须缴费的主申 ${money(charges.employerPrimarySecond.value)}，成年副申每人 ${money(rate.second)}。`
    : `适用者每人 ${money(rate.second)}。`;
  const secondRatesEn = employer
    ? `For applicants assessed as chargeable, ${money(charges.employerPrimarySecond.value)} for the primary applicant and ${money(rate.second)} for each additional adult.`
    : `${money(rate.second)} per chargeable person.`;
  const passportOpen =
    onshoreApplies && f?.pacificRegionalPassport === undefined;
  const onshoreZh = passportOpen
    ? '是否加收 onshore application charge 取决于主申请人的护照。'
    : onshoreCharge
      ? `第一期含 onshore application charge ${money(onshoreCharge)}。`
      : '';
  const onshoreEn = passportOpen
    ? " Whether the onshore application charge applies depends on the primary applicant's passport."
    : onshoreCharge
      ? ` First instalment includes onshore application charge ${money(onshoreCharge)}.`
      : '';
  // SRC-600 reg 2.12C(10)(a)(ii), (b)–(c) and Sch 13 cl 16901 govern
  // the charge. SRC-200 Sch 1 item 1124B(3)(b) governs valid lodgement.
  const extraPartnerZh = partner
    ? `费用在合并申请时缴纳，已合并递交的永久阶段另收 AUD 0。符合条件的现持或曾持 300 签证者适用不同的境内费率。${onshoreRate.from} 起在澳境内递交，每位申请人的第一期含 onshore application charge ${money(onshoreRate.amount)}，主申请人持太平洋地区护照的除外。${onshoreZh}家庭预算按所有申请人同时递交估算。自上述生效日起另行递交的副申请，若已与主申请合并或拟合并，签证类别在表中、第一期含对应分项，且副申请人或主申请人在副申请递交时位于澳大利亚，则该副申请人须在第一期缴纳这笔附加费。有效递交 Class BS（801）申请时，每位申请人均须在澳大利亚境内且不处于入境检查中。`
    : '';
  const extraPartnerEn = partner
    ? ` Pay once at combined lodgement. Additional permanent-stage charge AUD 0. Different onshore tariffs apply to qualifying current and former 300 holders. From ${onshoreRate.from}, the first instalment of each applicant in an application lodged in Australia includes an onshore application charge of ${money(onshoreRate.amount)}, unless the primary applicant holds a Pacific-regional passport.${onshoreEn} This estimate assumes every applicant lodges at the same time. If an additional applicant lodges on or after that date and their application is combined or sought to be combined with the primary application, they must pay the charge in the first instalment if the visa class is listed, the first instalment includes the corresponding component, and either the additional or the primary applicant is in Australia when the additional application is lodged. For a valid Class BS (subclass 801) application, each applicant must be in Australia and outside immigration clearance when they lodge their application.`
    : '';
  const result = checker(r.locale)(
    budgetId,
    total === undefined || unconfirmedPartnerTariff ? undefined : true,
    '申请人家庭签证费预算',
    'Applicant family visa budget',
    `${total === undefined ? '总额待确认。' : `家庭合计 ${money(total)}。`} 第一期${firstText ? '合计 ' + firstText : '待确认'}。主申／成年副申／未成年副申标准费率 ${std}；太平洋地区护照费率 ${concession}。第二期${secondText ?? '待确认'}。${secondRatesZh}${extraPartnerZh}`,
    `${total === undefined ? 'Total awaits your answers.' : `Family total ${money(total)}.`} First instalment ${firstText ?? 'pending'}. Primary / additional adult / additional minor rates: standard ${std}; Pacific-regional passport ${concession}. Second instalment ${secondText ?? 'pending'}. ${secondRatesEn}${extraPartnerEn}`,
    'SRC-200',
    tariff.sources[0].locator,
    unconfirmedPartnerTariff
      ? 'PD-553'
      : unconfirmedPrimaryFee
        ? 'PD-554'
        : undefined,
  );
  if (unconfirmedPartnerTariff) result.explanation += partnerTariffNote;
  if (unconfirmedPrimaryFee) {
    result.explanation += textFor(r)(
      ' 请核对主申请人递交时的年龄、Functional English 及适用的收费评定（PD-554）。',
      ' Confirm the primary applicant’s age at lodgement, functional English and any applicable fee assessment (PD-554).',
    );
  }
  if (partner) {
    result.sources.push(...charges.onshoreApplication.sources, {
      srcId: 'SRC-200',
      locator: 'Sch 1 item 1124B(3)(b)',
    });
  }
  return employer ? [result, employerBudget(id, r)] : [result];
}

/** The second instalment is a grant condition, separate from the household budget. */
export function instalmentChecks(
  id: AuFullPathId,
  r: AuFullRequest,
): CountryCheck[] {
  if (id === 'AU-RRV' || id === 'AU-CITIZENSHIP') return [];
  const tariff = tariffs[id];
  if (tariff.value.second === 0) return [];
  const f = r.fees;
  const exempt =
    (id === 'AU-186-DE' || id === 'AU-186-TRT') &&
    f?.religiousNominationExemption;
  const met =
    exempt ||
    f?.additionalAdults === 0 ||
    f?.chargeableAdditionalAdults === 0 ||
    f?.additionalInstalmentsPaid === true
      ? true
      : f?.chargeableAdditionalAdults === undefined
        ? undefined
        : f.additionalInstalmentsPaid;
  const checks = [
    checker(r.locale)(
      'AU-additional-english',
      met,
      '成年副申请人的英语或第二期费用',
      'Functional English or payment for additional adults',
      '确认所有适用的成年副申请人具备 Functional English、属于免费类别，或已在批签前缴清其第二期费用。',
      'Confirm each additional adult has functional English, is exempt, or has paid the required second instalment before grant.',
      'SRC-200',
      tariff.sources[0].locator,
    ),
  ];
  if (id === 'AU-186-DE' || id === 'AU-186-TRT') {
    const amount = primarySecondInstalment(id, r);
    checks.push(
      checker(r.locale)(
        'AU-186-primary-instalment',
        amount === 0 || r.secondInstalmentPaid === true
          ? true
          : amount === undefined
            ? undefined
            : r.secondInstalmentPaid,
        '主申请人批签前第二期费用',
        'Primary applicant second instalment before grant',
        '成年主申请人如经内政部正式评定缺少 Functional English，须在批签前缴清适用的第二期费用。符合免费类别或已证明 Functional English 时，此项满足。',
        'An adult primary applicant assessed by Home Affairs as lacking functional English must pay any applicable second instalment before grant. An exemption or evidence of functional English also satisfies this check.',
        'SRC-200',
        'Sch 1 item 1114B(2)(b) rows 1, 3–4',
      ),
    );
  }
  return checks;
}

export function feeChecks(id: AuFullPathId, r: AuFullRequest): CountryCheck[] {
  const date =
    id === 'AU-PARTNER'
      ? (r.partnerApplication?.lodged ?? r.simulationDate)
      : r.simulationDate;
  const from = charges.effectiveFrom.value;
  const asOf = charges.verifiedThrough.value;
  const historical = date < from;
  const projected =
    date >=
    (id === 'AU-RRV' && r.fees?.paperReturnApplication !== false
      ? charges.returnVisa.value.paperInstrumentLapses
      : charges.nextIndexation.value);
  const afterOriginalCutoff = date > auFeesFirstCheckedOn;
  return currentBudget(id, r, date).map((check) => {
    const en = r.locale === 'en';
    const timing = historical
      ? en
        ? `The fee at lodgement on ${date} requires the historical tariff or receipt. Illustrative budget for a new application at the ${from} rates.`
        : `${date} 递交时的金额须按当时费表或收据核实。以下按 ${from} 费率估算重新递交的金额。`
      : projected
        ? en
          ? `Estimate for ${date} using the ${from} rates checked on ${asOf}. The charge at future lodgement may change.`
          : `依 ${asOf} 核实的 ${from} 费率估算 ${date} 的预算，实际金额以届时费表为准。`
        : date > asOf
          ? en
            ? `Current rates (effective ${from}), checked on ${asOf}; new rates apply once they change.`
            : `现行费率（${from} 生效），${asOf} 核对，调整后按新费率。`
          : en
            ? `Rates effective ${from}.`
            : `采用 ${from} 生效的费率。`;
    const missingPartnerStream =
      afterOriginalCutoff &&
      id === 'AU-PARTNER' &&
      !r.partnerApplication?.stream &&
      !r.partner?.stream;
    const qualification =
      missingPartnerStream && check.status === 'MET'
        ? textFor(r)(
            ' 请确认合并申请是境内还是境外递交，以选定适用费率。',
            ' Confirm the onshore or offshore stream at combined lodgement to identify the applicable tariff.',
          )
        : '';
    return {
      ...check,
      status:
        historical || projected || missingPartnerStream
          ? 'UNKNOWN'
          : check.status,
      explanation: timing + ' ' + check.explanation + qualification,
      sources: afterOriginalCutoff
        ? [
            ...check.sources,
            ...charges.verifiedThrough.sources.filter(
              (source) =>
                !check.sources.some(
                  ({ srcId, locator }) =>
                    srcId === source.srcId && locator === source.locator,
                ),
            ),
          ]
        : check.sources,
    };
  });
}
