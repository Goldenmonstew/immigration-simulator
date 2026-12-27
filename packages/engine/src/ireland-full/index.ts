import {
  irelandBill2026,
  irelandFull2026_11,
} from '@uk-immigration/policy-data/ireland';
import type { CountryResult } from '../country-result';
import {
  IE_DRAFT_BILL_CLOCK,
  evaluateIreland,
  evaluateIrelandTimeline,
  withPermissionRenewal,
} from '../ireland';
import type { IeRequest, IeStamp4Route } from '../ireland';
import { renewedCard, renewedCards } from '../pilot';
import { textFor } from '../rule';
import type { IsoDate } from '../types';
import {
  activePermissions,
  all,
  assessment,
  currentPermissionMatches,
  permissionValidity,
  registration,
  renewalWindow,
} from './common';
import type { IrelandRegistration } from './common';
import {
  directFamily,
  independentFamily,
  isFirstFamilyRegistration,
} from './family';
import type { IrelandFamily } from './family';
import { longTermResidence, ltrCardToRenew } from './ltr';
import type { IrelandLtr } from './ltr';
import { naturalisation } from './naturalisation';
import type { IrelandCitizenship } from './naturalisation';
import { treatyResidence } from './treaty';
import type { IrelandTreatyResidence } from './treaty';
import { wcatt, workUpgrade } from './work';
import type { IrelandWcatt, IrelandWorkUpgrade } from './work';

const titles = {
  'IE-NATURALISATION': ['一般入籍', 'Ordinary naturalisation'],
  'IE-SPOUSE': [
    '爱尔兰公民配偶／民事伴侣入籍',
    'Naturalisation as an Irish citizen’s spouse or civil partner',
  ],
  'IE-MINOR-BORN-IN-STATE': [
    '在共和国出生的未成年人入籍',
    'Naturalisation of a minor born in the State',
  ],
  'IE-MINOR-NATURALISED-PARENT': [
    '已入籍父母为子女申请入籍',
    'Naturalisation of a child of a naturalised parent',
  ],
  'IE-IRISH-ASSOCIATIONS': [
    'Irish descent／Irish associations 入籍',
    'Naturalisation by Irish descent or Irish associations',
  ],
  'IE-PROTECTION': [
    '难民或无国籍人入籍',
    'Naturalisation for refugees or stateless people',
  ],
  'IE-PUBLIC-SERVICE': [
    '境外爱尔兰公共服务人员入籍',
    'Naturalisation for Irish public servants abroad',
  ],
  'IE-STAMP4-21': [
    '就业类 Stamp 4（CSEP、研究员、多地点 GEP 医师）',
    'Work Stamp 4 (CSEP, researchers and multi-site GEP doctors)',
  ],
  'IE-STAMP4-57': ['就业类 Stamp 4（GEP、ICT）', 'Work Stamp 4 (GEP and ICT)'],
  'IE-STAMP4-INDEPENDENT-FAMILY': [
    '家庭团聚转独立 Stamp 4',
    'Independent Stamp 4 after family reunification',
  ],
  'IE-STAMP5': [
    'Stamp 5（Without Condition As To Time）',
    'Stamp 5 (Without Condition As To Time)',
  ],
  'IE-STAMP4-IRISH-FAMILY': [
    '爱尔兰公民伴侣直接家庭 Stamp 4',
    'Direct family Stamp 4 for Irish citizens’ partners',
  ],
  'IE-LTR-PRINCIPAL': [
    'Long Term Residency 主申请人',
    'Long Term Residency for principal applicants',
  ],
  'IE-LTR-FAMILY': [
    'Long Term Residency 家属',
    'Long Term Residency for dependants',
  ],
  'IE-EU-PERMANENT': [
    'EU Treaty Rights 永久居留',
    'EU Treaty Rights permanent residence',
  ],
  'IE-WA-PERMANENT': [
    'Withdrawal Agreement 永久居留',
    'Withdrawal Agreement permanent residence',
  ],
} as const;

const workRenewalKinds = [
  'stamp1',
  'stamp1-csep',
  'stamp1-gep',
  'stamp1-ict',
  'stamp1g-graduate',
  'stamp4',
] as const;

export type IrelandFullPathwayId = keyof typeof titles;
/** Pathway titles in Chinese and English, in assessment order. */
export const IRELAND_FULL_PATHWAY_TITLES = titles;

export interface IrelandFullRequest
  extends Omit<
    IeRequest,
    'stamp4Route' | 'dependentYoungAdultBorn' | 'naturalisationClock'
  > {
  pathways?: readonly IrelandFullPathwayId[];
  dateOfBirth?: IsoDate;
  birthplace?: 'state' | 'northern-ireland' | 'elsewhere';
  currentLocation?: 'state' | 'northern-ireland' | 'elsewhere';
  registration?: IrelandRegistration;
  citizenship?: IrelandCitizenship;
  work?: IrelandWorkUpgrade;
  family?: IrelandFamily;
  stamp5?: IrelandWcatt;
  ltr?: IrelandLtr;
  eu?: IrelandTreatyResidence;
  wa?: IrelandTreatyResidence;
}

/** Selected pathways are independent. Omit pathways to show the full route inventory. */
export function evaluateIrelandFull(
  request: IrelandFullRequest,
): CountryResult {
  return evaluate(request, false);
}

/** The pathways the 2026 Bill (SRC-826) column assesses. */
export const IRELAND_DRAFT_BILL_PATHWAYS = [
  'IE-NATURALISATION',
  'IE-SPOUSE',
] as const satisfies readonly IrelandFullPathwayId[];
// Citizenship routes the Bill reaches only indirectly: s15B by the s16A
// exclusions, and the s16 routes, which may dispense with s15 conditions.
const otherCitizenship: readonly IrelandFullPathwayId[] = [
  'IE-MINOR-BORN-IN-STATE',
  'IE-MINOR-NATURALISED-PARENT',
  'IE-IRISH-ASSOCIATIONS',
  'IE-PROTECTION',
  'IE-PUBLIC-SERVICE',
];

/**
 * The Bill column: ordinary and spouse naturalisation under its periods and
 * added conditions, as if enacted by the simulation date (PD-490). Other
 * selected pathways are listed as not assessed in this column.
 */
export function evaluateIrelandDraftBill(
  request: IrelandFullRequest,
): CountryResult {
  return evaluate(request, true);
}

function evaluate(request: IrelandFullRequest, draftBill: boolean): CountryResult {
  const L = textFor(request);
  const {
    simulationDate: day,
    dateOfBirth: dob,
    birthplace,
    currentLocation,
    locale,
  } = request;
  const requested =
    request.pathways ?? (Object.keys(titles) as IrelandFullPathwayId[]);
  const options = draftBill
    ? requested.filter((id) =>
        (IRELAND_DRAFT_BILL_PATHWAYS as readonly string[]).includes(id),
      )
    : requested;
  const family = request.family;
  const renewal = family?.application?.registrationStage === 'renewal';
  const inState =
    currentLocation === undefined ? undefined : currentLocation === 'state';
  const returnOn = request.trips
    .filter(({ departed, returned }) => departed <= day && (
      inState === false ? day < returned : inState === true && day === returned
    ))
    .map(({ returned }) => returned)
    .sort()
    .at(-1);
  const confirmedPermission = permissionValidity(request.registration);
  const registrationValidity = request.registration?.validPermission === undefined
    ? true : confirmedPermission;
  const currentPermissions = activePermissions(request.permissions, day);
  const irpExpiresOn = request.registration?.irpExpiresOn;
  const familyReturn = returnOn
    ? {
        date: returnOn,
        currentPermissionCoversReturn:
          registrationValidity === true &&
          (!irpExpiresOn || returnOn <= irpExpiresOn) &&
          (currentPermissions.length > 0
            ? currentPermissions.every(({ to }) => !to || returnOn <= to)
            : irpExpiresOn !== undefined &&
              !request.permissions.some(({ kind, from }) => kind !== 'ni-residence' && from <= day)),
      }
    : undefined;
  const app = family?.application;
  const returnEvidence = app?.entryOrConversionOnReturn;
  const confirmedReturn = familyReturn && returnEvidence?.date === familyReturn.date && returnEvidence.valid;
  const permissionCoversToday = irpExpiresOn
    ? day <= irpExpiresOn
    : confirmedPermission === true || currentPermissions.some(({ kind }) => kind !== 'protection-applicant');
  const inStateSpouseEntry = app?.channel === 'spouse-in-state'
    ? app.spouseInStateEntry ?? (
        confirmedReturn ? 'with-permission'
          : familyReturn && !familyReturn.currentPermissionCoversReturn ? undefined
          : request.registration?.renewalPending && confirmedPermission !== true ? undefined
          : confirmedPermission === false ? 'spouse-unit'
          : permissionCoversToday ? 'with-permission' : undefined
      )
    : undefined;
  const spousePermissionInvalid = request.registration?.validPermission === false ||
    (irpExpiresOn !== undefined && irpExpiresOn < day);
  const familyFiling = {
    returning: familyReturn,
    spouseEntry: inStateSpouseEntry,
    spousePermissionValid: spousePermissionInvalid
      ? request.registration?.renewalPending ? undefined : false
      : true,
  };
  const timeline = (stamp4Route: IeStamp4Route) =>
    evaluateIreland({ ...request, stamp4Route });
  // Ordinary naturalisation reads the dependent young adult answer (PD-462).
  const clockRequest: IeRequest = {
    ...request,
    stamp4Route: 'none',
    dependentYoungAdultBorn: request.citizenship?.dependentYoungAdult
      ? dob
      : undefined,
    ...(draftBill && { naturalisationClock: IE_DRAFT_BILL_CLOCK }),
  };
  const legacyCounts: NonNullable<Parameters<typeof evaluateIrelandTimeline>[2]> = {};
  const legacyNaturalisation = options.some(
    (id) => id === 'IE-NATURALISATION' || id === 'IE-SPOUSE',
  )
    ? evaluateIrelandTimeline(clockRequest, undefined, legacyCounts)
    : undefined;
  const pathways = options.map((id) => {
    const a = assessment(day, locale);
    const directFamilyPath = id === 'IE-STAMP4-IRISH-FAMILY';
    const familyPath = directFamilyPath || id === 'IE-STAMP4-INDEPENDENT-FAMILY';
    const familyRenewal = familyPath && renewal;
    const familyFirst = familyPath && isFirstFamilyRegistration(family);
    const spouseConversion = familyPath && !familyRenewal && !familyFirst &&
      inStateSpouseEntry === 'with-permission';
    const workPath = id === 'IE-STAMP4-21' || id === 'IE-STAMP4-57';
    const workRegistration = workPath ? request.registration?.stage : undefined;
    const ltrPath = id === 'IE-LTR-PRINCIPAL' || id === 'IE-LTR-FAMILY';
    const euPath = id === 'IE-EU-PERMANENT';
    const waPath = id === 'IE-WA-PERMANENT';
    const treatyDocument = euPath ? request.eu?.document : waPath ? request.wa?.document : undefined;
    const stage = request.registration?.stage;
    const irpRenewal = stage === 'renewal';
    const ltrRenewal = ltrPath && (irpRenewal ||
      (stage === undefined && request.ltr?.maintenance?.renewal === true));
    const stamp5Renewal = id === 'IE-STAMP5' && (irpRenewal ||
      (stage === undefined && request.stamp5?.renewWithPassport === true));
    const treatyRenewal = (euPath || waPath) && irpRenewal;
    const treatyInState = inState ?? treatyDocument?.inState;
    let applicable: boolean | undefined = true;
    const isRenewal =
      familyRenewal ||
      spouseConversion ||
      (id === 'IE-STAMP4-INDEPENDENT-FAMILY' && !familyFirst &&
        !family?.change && family?.nextRenewalOn !== undefined) ||
      (workPath && workRegistration !== 'first') ||
      stamp5Renewal ||
      ltrRenewal ||
      treatyRenewal;
    const renewalDates = isRenewal
      ? renewalWindow(
          a,
          // The conversion checks account for presence on the confirmed return date.
          spouseConversion ? (inState === true || familyReturn ? true : undefined)
            : treatyRenewal ? treatyInState : inState,
          (treatyRenewal ? treatyDocument?.currentCardExpiresOn : undefined) ?? irpExpiresOn,
          treatyRenewal ? [] : currentPermissions,
        )
      : undefined;
    switch (id) {
      case 'IE-STAMP4-21':
      case 'IE-STAMP4-57': {
        if (workRegistration) {
          a.add(
            'IRP-CHECKLIST',
            all(
              workRegistration === 'first'
                ? inState
                : currentPermissionMatches(currentPermissions, workRenewalKinds),
              request.registration?.checklistComplete,
            ),
            undefined,
            workRegistration === 'renewal' ? ['PD-321'] : undefined,
          );
          break;
        }
        const group = id === 'IE-STAMP4-21' ? 'csep' : 'gep';
        workUpgrade(a, group, timeline(group).pathways[2], request.work ?? {});
        break;
      }
      case 'IE-STAMP4-INDEPENDENT-FAMILY':
        independentFamily(
          a,
          timeline('spouse-1g').pathways[2],
          family ?? {},
          dob,
          inState,
          renewalDates?.opens,
          familyFiling,
        );
        break;
      case 'IE-STAMP5':
        wcatt(
          a,
          stamp5Renewal ? undefined : timeline('wcatt').pathways[2],
          request.stamp5 ?? {},
          inState,
          request.registration?.checklistComplete,
          stamp5Renewal ? all(
            registrationValidity,
            currentPermissionMatches(currentPermissions, ['stamp5']),
          ) : undefined,
        );
        break;
      case 'IE-STAMP4-IRISH-FAMILY':
        directFamily(a, family ?? {}, dob, inState, familyFiling);
        break;
      case 'IE-LTR-PRINCIPAL':
      case 'IE-LTR-FAMILY':
        longTermResidence(
          a,
          id === 'IE-LTR-FAMILY',
          request.ltr ?? {},
          inState,
          ltrRenewal,
          request.registration,
        );
        break;
      case 'IE-EU-PERMANENT':
      case 'IE-WA-PERMANENT':
        treatyResidence(
          a,
          (id === 'IE-EU-PERMANENT' ? request.eu : request.wa) ?? {},
          id === 'IE-WA-PERMANENT',
          dob,
          treatyRenewal,
          treatyInState,
          registrationValidity,
        );
        break;
      default:
        applicable = naturalisation(
          a,
          id,
          clockRequest,
          request.citizenship ?? {},
          dob,
          birthplace,
          currentLocation,
          request.registration,
          legacyNaturalisation && { result: legacyNaturalisation, counted: legacyCounts },
        );
    }
    if (id.startsWith('IE-STAMP') || id.startsWith('IE-LTR')) {
      const irishSpouseExemption =
        (directFamilyPath || familyRenewal || familyFirst) &&
        family?.sponsorIrish === true &&
        (family.relationship === 'spouse' || family.relationship === 'civil-partner') &&
        (familyRenewal || familyFirst
          ? family.application?.familyEvidenceComplete === true
          : family.relationshipValidAndGenuine === true);
      registration(
        a,
        request.registration,
        dob,
        birthplace === 'state',
        irishSpouseExemption,
        !directFamilyPath || familyRenewal,
        familyFirst || ltrRenewal || stamp5Renewal,
      );
    }
    const title = familyRenewal
      ? L('现有家庭许可续期', 'Renewal of existing family permission')
      : familyFirst || workRegistration === 'first'
        ? L('首次登记', 'First registration')
        : workRegistration === 'renewal'
          ? L('现有许可续期', 'Renewal of existing permission')
          : L(titles[id][0], titles[id][1]);
    const result = a.finish(id, title, applicable);
    const timing = a.timing();
    if (draftBill && timing) {
      // The Bill's added conditions cannot all be met yet, so its residence
      // timing is shown on its own (PD-493 to PD-495).
      result.timeStatus = timing.status;
      if (timing.earliestDate) result.timeEarliestDate = timing.earliestDate;
    } else if (
      timing &&
      result.status !== 'MET' &&
      result.status !== 'NOT_APPLICABLE'
    ) {
      // Under current law, as for Canada, the timing alone is shown where
      // other requirements change the outcome. An unknown timing is already
      // listed as a gap, and only a day still ahead is dated.
      const date = timing.status === 'FUTURE' ? timing.earliestDate : undefined;
      if (
        timing.status !== 'UNKNOWN' &&
        (timing.status !== result.status || date !== result.earliestDate)
      ) {
        result.timeStatus = timing.status;
        if (date) result.timeEarliestDate = date;
      }
    }
    const expiry = renewalDates?.expires;
    if (
      result.status === 'FUTURE' &&
      result.earliestDate &&
      expiry &&
      result.earliestDate > expiry
    ) {
      const note = L(
        `预测递交日晚于本次计算使用的到期日 ${expiry}，届时须持有有效许可或正式延续证明（PD-321）。`,
        `The projected filing date is after the expiry date used for this assessment (${expiry}). You must hold valid permission or official proof of extension on the filing date (PD-321).`,
      );
      result.summary = result.summary ? `${result.summary} ${note}` : note;
    }
    return result;
  });
  const registered =
    options.includes('IE-LTR-PRINCIPAL') &&
    request.ltr &&
    ltrCardToRenew(request.ltr, day);
  // EU and WA residence ask for the date on the card held, not for permissions.
  // A non-EU family member applies before it (D06, E03).
  const treatyCards = [
    options.includes('IE-EU-PERMANENT') && request.eu,
    options.includes('IE-WA-PERMANENT') && request.wa,
  ].map((residence) => {
    const { currentCardExpiresOn: to, filedOn } =
      (residence && residence.nonEuFamily && residence.document) || {};
    return to && to >= day && !filedOn ? { to } : undefined;
  });
  const renewed = renewedCards([
    renewedCard(withPermissionRenewal(request.permissions, day)),
    registered ? { to: registered.to } : undefined,
    ...treatyCards,
  ]);
  if (!draftBill)
    return {
      policyAsOf: irelandFull2026_11.asOf,
      columns: [
        {
          id: 'ie.current-law-2026-11',
          title: L('现行法律与政策', 'Current law and policy'),
          pathways,
        },
      ],
      ...renewed,
    };
  const draftPathways = pathways.map((pathway) => ({
    ...pathway,
    notChecked: [
      L(
        '法案第 9 条还把这些居住期排除在外：按 EU Treaty Rights 申请被拒，没有复核或复核后维持原决定的；复核期间，而原决定被维持的；部长认定以欺诈或滥用权利取得或主张这项权利的；以及部长另行规定的临时或有限期许可（PD-496）。',
        'Section 9 of the Bill also excludes residence after an EU Treaty Rights application that was refused, with no review or the refusal upheld on review; residence during a review that upheld the decision; residence on a right the Minister finds was claimed or obtained by fraud or abuse of rights; and residence on temporary or limited-duration permissions the Minister prescribes (PD-496).',
      ),
    ],
    pendingDetails: [
      ...new Set([...(pathway.pendingDetails ?? []), 'PD-490', 'PD-496']),
    ],
  }));
  const names = (ids: IrelandFullPathwayId[]) =>
    ids.map((id) => L(titles[id][0], titles[id][1])).join(L('、', '; '));
  const citizenship = requested.filter((id) => otherCitizenship.includes(id));
  const permissions = requested.filter(
    (id) =>
      !otherCitizenship.includes(id) &&
      !(IRELAND_DRAFT_BILL_PATHWAYS as readonly string[]).includes(id),
  );
  const notCovered = (
    id: string,
    ids: IrelandFullPathwayId[],
    title: string,
    summary: string,
  ) => ({
    id,
    title,
    status: 'NOT_APPLICABLE' as const,
    summary: `${summary}${names(ids)}`,
    checks: [],
    assumptions: [],
  });
  return {
    policyAsOf: irelandFull2026_11.asOf,
    columns: [
      {
        id: irelandBill2026.ruleSetId,
        title: L(
          '入籍法案（2026 年第 122 号，尚未立法）',
          'Citizenship Bill (No. 122 of 2026, not law)',
        ),
        pathways: [
          ...draftPathways,
          ...(citizenship.length
            ? [
                notCovered(
                  'IE-DRAFT-OTHER-CITIZENSHIP',
                  citizenship,
                  L('本栏未评估的入籍路径', 'Citizenship routes not assessed here'),
                  L(
                    '法案给 s15 加的条件和 s16A 不计入的期间也会影响这些路径，本栏没有评估，请看现行法律一栏：',
                    'The conditions the Bill adds to s15 and the residence s16A would exclude also reach these routes, which this column does not assess; see the current law column: ',
                  ),
                ),
              ]
            : []),
          ...(permissions.length
            ? [
                notCovered(
                  'IE-DRAFT-NOT-COVERED',
                  permissions,
                  L('法案未涉及的路径', 'Routes the Bill does not cover'),
                  L(
                    '法案不修改这些许可与居留的条件，沿用现行法律一栏的结论：',
                    'The Bill does not change these permissions; the current law column applies: ',
                  ),
                ),
              ]
            : []),
        ],
      },
    ],
    ...renewed,
  };
}

// The per-country entry (@uk-immigration/engine/ireland) also gives the
// permission kinds, the LTR evidence helpers and the reading of a first
// family registration the questionnaire uses.
export { IE_PERMISSION_KINDS } from '../ireland';
export { isFirstFamilyRegistration } from './family';
export type { IePermission, IePermissionKind, IeTrip } from '../ireland';
export {
  LTR_RENEWAL_GAP_ANSWERS,
  ltrCovidCoverage,
  ltrDependentResidenceStart,
  ltrEvidenceScopes,
  ltrRenewalGapEvidence,
} from './ltr';
export { IRELAND_CONDITION_IDS, irelandCondition } from './conditions';
export type { IrelandConditionId } from './conditions';
export type {
  IrelandCharacter,
  IrelandRegistration,
  IrelandResidencePeriod,
} from './common';
export type { IrelandFamily } from './family';
export type { IrelandLtr } from './ltr';
export type { IrelandCitizenship } from './naturalisation';
export type { IrelandTreatyActivity, IrelandTreatyResidence } from './treaty';
export type {
  IrelandBurden,
  IrelandWcatt,
  IrelandWorkPermit,
  IrelandWorkUpgrade,
} from './work';
