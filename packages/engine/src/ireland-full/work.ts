import {
  iePermitPayConfirmedThrough,
  ireland2026_11 as pilot,
  irelandFull2026_11 as full,
} from '@uk-immigration/policy-data/ireland';
import { addDays, addMonths } from '../dates';
import type { IePathway } from '../ireland';
import { afterYears } from '../pilot';
import type { IsoDate } from '../types';
import { all, character } from './common';
import type { IrelandAssessment, IrelandCharacter } from './common';

const p = full.work;

export interface IrelandBurden {
  benefit?: 'none' | 'prsi-only' | 'non-insurance' | 'means-tested' | 'other';
  officialUndueBurden?: boolean;
}

export function undueBurden(
  facts: IrelandBurden | undefined,
  acceptsPrsi: boolean,
) {
  if (facts?.officialUndueBurden !== undefined)
    return !facts.officialUndueBurden;
  return facts?.benefit === 'none' ||
    (acceptsPrsi && facts?.benefit === 'prsi-only')
    ? true
    : undefined;
}

export interface IrelandWorkPermit {
  applicationDate?: IsoDate;
  termMonths?: number;
  renewal?: boolean;
  feePrepared?: boolean;
  tier?:
    | 'csep'
    | 'csepGraduate'
    | 'csepHigh'
    | 'gep'
    | 'gepLower'
    | 'gepGraduate'
    | 'ict'
    | 'ictTrainee';
  occupationEligible?: boolean;
  recognisedQualifications?: boolean;
  employerEligible?: boolean;
  /** Share of EEA, Swiss and UK employees; for ICT, use the connected person. */
  eeaStaffShare?: number;
  staffShareExemption?: boolean;
  graduateNfqLevel?: number;
  graduateAwardOn?: IsoDate;
  irishRegisteredQualification?: boolean;
  offerFrom?: IsoDate;
  offerEnd?: IsoDate;
  labourMarketTestOrExemption?: boolean;
  foreignEmploymentFrom?: IsoDate;
  transferOn?: IsoDate;
  associatedEmployersAndAssignment?: boolean;
  hoursPerWeek?: number;
  /** Only statutory components, excluding bonuses. */
  eligibleAnnualRemuneration?: number;
  eligibleHourlyRemuneration?: number;
  baseWageLawMet?: boolean;
  /** Use only if the applicable public pay agreement has been verified. */
  publicPayAgreement?: { annual: number; hourly: number };
  publicPayAgreementUnconfirmed?: boolean;
}

export interface IrelandWorkUpgrade {
  basis?: 'csep' | 'hosting' | 'multi-site-doctor' | 'gep' | 'ict';
  validCorrespondingPermission?: boolean;
  employedInState?: boolean;
  passportIrpAndPermits?: boolean;
  payslipAndRevenueEvidence?: boolean;
  employerLetterOn?: IsoDate;
  recordsConsistent?: boolean;
  termsComplied?: boolean;
  character?: IrelandCharacter;
  permissionRevoked?: boolean;
  isdApproved?: boolean;
  hostingAgreementValid?: boolean;
  doctorPermitAndQualificationsValid?: boolean;
  /** Omit when assessing an existing permission without a new permit application. */
  permitApplication?: IrelandWorkPermit;
}

export interface IrelandWcatt {
  nonEea?: boolean;
  validPermissionWhileProcessing?: boolean;
  termsComplied?: boolean;
  character?: IrelandCharacter;
  burden?: IrelandBurden;
  employmentEfforts?: boolean;
  passportAndIrpEvidence?: boolean;
  bankEvidenceMonths?: number;
  exceptionalTravelConfirmed?: boolean;
  /** Maximum time abroad in an applicable grant year, on a confirmed calendar-month reading. */
  longestAnnualAbsenceMonths?: number;
  grantReceived?: boolean;
  passportExpiresOn?: IsoDate;
  renewWithPassport?: boolean;
}

export function employmentPermit(
  a: IrelandAssessment,
  data: IrelandWorkPermit,
  basis: IrelandWorkUpgrade['basis'],
) {
  const { add, L } = a;
  const values = p.permit.value;
  const category =
    basis === 'csep'
      ? 'B07'
      : basis === 'gep' || basis === 'multi-site-doctor'
        ? 'B08'
        : 'B09';
  const date = data.applicationDate;
  const tier = data.tier;
  const matches =
    tier && basis
      ? tier
          .toLowerCase()
          .startsWith(basis === 'multi-site-doctor' ? 'gep' : basis)
      : undefined;
  const rate =
    data.publicPayAgreement ?? (matches && tier ? values[tier] : undefined);
  const hours = data.hoursPerWeek;
  const annual =
    rate && hours !== undefined
      ? rate.annual +
        Math.max(0, hours - values.standardHours) * rate.hourly * values.weeks
      : undefined;
  const pay =
    !date ||
    date < values.from ||
    date > iePermitPayConfirmedThrough ||
    data.publicPayAgreementUnconfirmed ||
    !rate ||
    annual === undefined ||
    data.eligibleAnnualRemuneration === undefined ||
    data.eligibleHourlyRemuneration === undefined
      ? undefined
      : all(
          data.eligibleAnnualRemuneration >= annual,
          data.eligibleHourlyRemuneration >= rate.hourly,
          data.baseWageLawMet,
        );
  const graduate = tier === 'csepGraduate' || tier === 'gepGraduate';
  const awardedOver = (months: number) =>
    data.graduateAwardOn && date
      ? date > addMonths(data.graduateAwardOn, months)
      : undefined;
  const graduatedLongAgo = awardedOver(values.graduateMonths);
  // The roadmap keeps the graduate GEP rate when renewing a GEP issued within
  // those months (SRC-404 p33); the Regulations only look at the application
  // (SRC-393, S.I. 643/2025 Schedule 8 Part 3) (PD-725). By
  // `lastRenewalMonths` such a GEP has ended and can no longer be renewed.
  const lastRenewalMonths =
    values.graduateMonths + values.gepFirstMonths + values.renewalLateMonths;
  const gepRenewal = tier === 'gepGraduate' && data.renewal !== false;
  const renewalTooLate = gepRenewal && awardedOver(lastRenewalMonths);
  const renewalOpen = gepRenewal && graduatedLongAgo && !renewalTooLate;
  const degree = !graduate
    ? true
    : all(
        data.graduateNfqLevel === undefined
          ? undefined
          : data.graduateNfqLevel >= values.graduateLevel,
        data.graduateAwardOn && date && !renewalOpen
          ? data.graduateAwardOn <= date && !graduatedLongAgo
          : undefined,
        tier === 'gepGraduate' ? data.irishRegisteredQualification : true,
      );
  const ratio =
    data.staffShareExemption === true ||
    (data.eeaStaffShare !== undefined && data.eeaStaffShare >= values.eeaShare)
      ? true
      : data.eeaStaffShare === undefined ||
          data.staffShareExemption === undefined
        ? undefined
        : false;
  const offer =
    data.offerFrom && data.offerEnd
      ? addDays(data.offerEnd, 1) >=
        afterYears(data.offerFrom, values.csepOfferYears)
      : undefined;
  const ict = basis === 'ict';
  const trainee = tier === 'ictTrainee';
  const prior =
    data.foreignEmploymentFrom && data.transferOn
      ? data.transferOn >=
        addMonths(
          data.foreignEmploymentFrom,
          trainee ? values.ictTraineePriorMonths : values.ictPriorMonths,
        )
      : undefined;
  const ictTerms = all(
    prior,
    data.associatedEmployersAndAssignment,
    hours === undefined ? undefined : hours >= values.ictMinimumHours,
    !trainee
      ? true
      : data.termMonths === undefined
        ? undefined
        : data.termMonths <= values.ictTraineeMaxMonths,
  );
  const ictStaffRule =
    ict && data.renewal !== true
      ? L(
          `新办 ICT 时，关联实体的 EEA、瑞士及英国籍雇员须占至少 ${values.eeaShare * 100}%，或满足法定豁免。`,
          `For a new ICT permit, at least ${values.eeaShare * 100}% of the connected entity's employees must be EEA, Swiss or UK nationals unless a statutory exemption applies.`,
        )
      : '';
  const met = all(
    matches,
    pay,
    degree,
    data.occupationEligible,
    data.recognisedQualifications,
    data.employerEligible,
    ict ? ictTerms : true,
    ict && data.renewal !== false
      ? data.renewal === true || ratio === true
        ? true
        : undefined
      : ratio,
    basis === 'csep'
      ? offer
      : basis === 'gep' || basis === 'multi-site-doctor'
        ? data.labourMarketTestOrExemption
        : true,
  );
  const renewalNote = renewalOpen
    ? L(
        `续签能不能用毕业生档，两份官方文件写法不一致，请向就业部确认（PD-725）。条例要求学历在申请前 ${values.graduateMonths} 个月内取得；就业部的路线图说，续签毕业后 ${values.graduateMonths} 个月内签发的 GEP 也可以用。`,
        `Two official documents differ on using the graduate tier at renewal, so confirm with the Department (PD-725). The Regulations require the qualification to be awarded within ${values.graduateMonths} months before the application, while the Department’s roadmap also allows it when renewing a GEP issued within ${values.graduateMonths} months of graduating. `,
      )
    : '';
  // The gap summary shows the first sentence, so the reason comes first.
  const noteFirst = renewalTooLate
    ? L(
        `毕业已超过 ${lastRenewalMonths} 个月，续签也不能用毕业生档。就业部的路线图只说到续签毕业后 ${values.graduateMonths} 个月内签发的 GEP，首张 GEP 最长 ${values.gepFirstMonths} 个月，到期后 ${values.renewalLateMonths} 个月内还可以申请续签。`,
        `More than ${lastRenewalMonths} months after graduating, a renewal cannot use the graduate tier either. The Department’s roadmap only covers renewing a GEP issued within ${values.graduateMonths} months of graduating; a first GEP lasts at most ${values.gepFirstMonths} months, and a renewal can be applied for up to ${values.renewalLateMonths} month after it ends. `,
      )
    : met === undefined
      ? renewalNote
      : '';
  const noteAfter = noteFirst ? '' : renewalNote;
  add(
    category,
    met,
    noteFirst +
      L(
        `需核对雇主、职业、资格及适用报酬。${annual === undefined || !rate ? '' : `本档年薪门槛 €${annual.toFixed(2)}、时薪 €${rate.hourly}。`}${ictStaffRule}${noteAfter}门槛按条例，达到即可；属哪一档要另核职业限制和行业例外。数额只核实了 ${values.from} 至 ${iePermitPayConfirmedThrough} 的申请，之后何时调整、调到多少尚未公布。`,
        `Check the employer, occupation, qualifications and applicable remuneration. ${annual === undefined || !rate ? '' : `This tier uses €${annual.toFixed(2)} annually and €${rate.hourly} hourly. `}${ictStaffRule ? `${ictStaffRule} ` : ''}${noteAfter}Under the Regulations, reaching the threshold is enough; the tier depends on occupation limits and sector exceptions, to be checked separately. The amounts are confirmed only for applications from ${values.from} to ${iePermitPayConfirmedThrough}; when they next change, and to what, has not been published.`,
      ),
    ['PD-328', ...(renewalOpen ? ['PD-725'] : [])],
  );
  const fee = p.fees.value;
  const term = data.termMonths;
  const csepRenewal = basis === 'csep' && data.renewal === true;
  const amount =
    csepRenewal || !date || date < fee.from || data.renewal === undefined
      ? undefined
      : basis === 'csep'
        ? fee.csep
        : term === undefined || !basis
          ? undefined
          : !data.renewal
            ? term <= fee.shortMonths
              ? fee.newShort
              : term <= fee.middleMonths
                ? fee.newMiddle
                : undefined
            : ict
              ? term <= fee.shortMonths
                ? fee.ictRenewShort
                : term <= fee.middleMonths
                  ? fee.ictRenewMiddle
                  : term <= fee.longMonths
                    ? fee.ictRenewLong
                    : undefined
              : term <= fee.shortMonths
                ? fee.gepRenewShort
                : term <= fee.longMonths
                  ? fee.gepRenewLong
                  : undefined;
  add(
    'B10',
    csepRenewal ? false : amount === undefined ? undefined : data.feePrepared,
    csepRenewal
      ? L(
          'CSEP 不能续期，续期费用不适用。IRP 登记另行核对。',
          'A CSEP is not renewable, so no renewal fee applies. IRP registration is assessed separately.',
        )
      : amount === undefined
        ? L(
            '需确认许可期限、收费日期及签发或续期类别（PD-339）。',
            'Confirm the term, date and whether this is a new permit or renewal (PD-339).',
          )
        : L(
            `基础就业许可费 €${amount}，另核 IRP 登记。`,
            `Underlying employment permit fee €${amount}. IRP registration is assessed separately.`,
          ),
    ['PD-339'],
    false,
  );
}

export function workUpgrade(
  a: IrelandAssessment,
  route: 'csep' | 'gep',
  clock: IePathway,
  input: IrelandWorkUpgrade,
) {
  const { add, L, day } = a;
  a.time(clock, ['STAMP4-WORK-TIME'], [['PD-116', 'PD-326']]);
  const basis = input.basis;
  const qualifying =
    basis === undefined
      ? undefined
      : route === 'csep'
        ? basis === 'csep' ||
          basis === 'hosting' ||
          basis === 'multi-site-doctor'
        : basis === 'gep' || basis === 'ict';
  add(
    'B03',
    all(qualifying, input.employedInState, input.validCorrespondingPermission),
    L(
      '须在境内实际工作且当前 Stamp 与就业许可或 Hosting Agreement 对应。',
      'The employee must be working in the State and hold a Stamp matching the permit or Hosting Agreement.',
    ),
    ['PD-326'],
  );
  const n = p.upgrade.value;
  const letter = input.employerLetterOn
    ? input.employerLetterOn <= day &&
      day <= addMonths(input.employerLetterOn, n.employerLetterMonths)
    : undefined;
  add(
    'B04',
    all(
      input.passportIrpAndPermits,
      input.payslipAndRevenueEvidence,
      letter,
      input.recordsConsistent === false ? undefined : input.recordsConsistent,
    ),
    L(
      `核对护照、IRP、许可、工资单、Revenue 记录及最近 ${n.employerLetterMonths} 个月雇主信。ISD 的材料清单没有列 ICT，各份记录对不上时怎样处理也没有写明。`,
      `Check passport, IRP, permits, payslip, Revenue records and an employer letter within ${n.employerLetterMonths} months. ISD’s document list does not cover ICT permits or say what happens where the records conflict.`,
    ),
    ['PD-326'],
  );
  add(
    'B05',
    all(
      input.termsComplied,
      input.permissionRevoked === undefined
        ? undefined
        : !input.permissionRevoked,
      basis === 'csep' || input.character
        ? character(input.character)
        : basis === undefined
          ? undefined
          : true,
    ),
    L(
      '核对历次许可合规、撤销及适用的品格评估。CSEP 指南明示品格要求（PD-327）。',
      'Check compliance, any revocation and applicable character review. CSEP guidance explicitly requires good character (PD-327).',
    ),
    ['PD-327'],
  );
  const renewal =
    route === 'csep' ? n.shortGroupRenewYears : n.longGroupRenewYears;
  add(
    'B06',
    input.isdApproved,
    L(
      `线上升级，通常每 ${renewal} 年续期。登记费见「登记费及法定豁免」一项；升级流程未另列考试、私保或固定个人收入门槛。`,
      `Apply online. Renewal is generally every ${renewal} year(s). See "Registration fee and statutory exemptions" for registration fees. The upgrade procedure lists no separate test, private insurance or personal income threshold.`,
    ),
    ['PD-326'],
    false,
  );
  if (basis === 'hosting' || basis === 'multi-site-doctor') {
    add(
      'B09',
      basis === 'hosting'
        ? input.hostingAgreementValid
        : input.doctorPermitAndQualificationsValid,
      L(
        '核对正式 Hosting Agreement，或 NCHD 多地点许可及执业资格。',
        'Check the formal Hosting Agreement or the NCHD multi-site permit and professional qualifications.',
      ),
    );
  }
  if (input.permitApplication && basis !== 'hosting')
    employmentPermit(a, input.permitApplication, basis);
}

export function wcatt(
  a: IrelandAssessment,
  clock: IePathway | undefined,
  data: IrelandWcatt,
  inState: boolean | undefined,
  renewalChecklistComplete: boolean | undefined,
  validStamp5: boolean | undefined,
) {
  const { add, L } = a;
  const limit = pilot.values.wcattAbsenceMonths.value;
  const travel =
    data.longestAnnualAbsenceMonths === undefined
      ? undefined
      : data.longestAnnualAbsenceMonths <= limit
        ? true
        : data.exceptionalTravelConfirmed;
  if (!clock) {
    add(
      'B28',
      all(
        validStamp5,
        renewalChecklistComplete,
        data.grantReceived ?? true,
        data.passportAndIrpEvidence ?? true,
        data.termsComplied ?? true,
        data.character ? character(data.character) : true,
        data.burden ? undueBurden(data.burden, false) : true,
        data.employmentEfforts ?? true,
        data.longestAnnualAbsenceMonths === undefined ? true : travel,
      ),
      L(
        '确认目前持有有效 Stamp 5，并按续期清单核对护照、IRP、批准信和许可条件。',
        'Confirm that the current Stamp 5 permission is valid and check the passport, IRP, approval letter and permission conditions under the renewal checklist.',
      ),
      ['PD-321', 'PD-333', 'PD-334'],
    );
    return;
  }
  // The details the clock names (PD-114, PD-460, PD-463) and the gap.
  a.time(
    clock,
    ['WCATT-TIME'],
    [
      [
        ...(clock.pendingDetails ?? []).filter((id) =>
          ['PD-114', 'PD-460', 'PD-463'].includes(id),
        ),
        'PD-118',
        'PD-321',
      ],
    ],
  );
  add(
    'B24',
    all(data.nonEea, inState, data.validPermissionWhileProcessing),
    L(
      '非 EEA 申请人须在共和国境内合法递交，等候期间维持有效许可。',
      'A non-EEA applicant must file while lawfully in the State and keep permission valid during processing.',
    ),
    ['PD-321'],
  );
  add(
    'B25',
    all(data.termsComplied, character(data.character)),
    L(
      '须守原许可条件并披露定罪。等待庭审会搁置，已披露定罪由 ISD 个案评估。',
      'Comply with previous permissions and disclose convictions. A pending trial puts the application on hold. ISD reviews disclosed convictions individually.',
    ),
  );
  add(
    'B26',
    undueBurden(data.burden, false),
    L(
      '不得造成 undue burden。没有固定工资下限，获批后须尽力就业（PD-333）。',
      'The applicant must avoid undue burden. There is no fixed wage threshold, and employment efforts are a condition after grant (PD-333).',
    ),
    ['PD-333'],
  );
  const months = full.wcatt.value.bankMonths;
  add(
    'B27',
    all(
      data.passportAndIrpEvidence,
      data.bankEvidenceMonths === undefined
        ? undefined
        : data.bankEvidenceMonths >= months,
      data.grantReceived ? travel : true,
    ),
    L(
      `护照、IRP、近 ${months} 个月银行记录。获批后每年出境一般不超过 ${limit} 个月（PD-117、PD-334）。`,
      `Passport, IRP and ${months} months of bank statements. After grant, absences generally must not exceed ${limit} months per year (PD-117, PD-334).`,
    ),
    ['PD-117', 'PD-334'],
  );
  add(
    'B28',
    data.grantReceived
      ? all(
          data.passportExpiresOn
            ? a.day <= data.passportExpiresOn
            : data.renewWithPassport,
          data.employmentEfforts,
        )
      : data.grantReceived,
    L(
      `Stamp 5 通常至当前护照到期${data.passportExpiresOn ? `（${data.passportExpiresOn}）` : ''}。获批后线上登记，换护照须续办。现行流程未列独立考试、体检、私保或专项申请费。`,
      `Stamp 5 normally lasts until the current passport expires${data.passportExpiresOn ? ` (${data.passportExpiresOn})` : ''}. Register online after grant and renew after changing passport. The procedure lists no separate test, medical exam, private insurance or application fee.`,
    ),
    undefined,
    false,
  );
}
