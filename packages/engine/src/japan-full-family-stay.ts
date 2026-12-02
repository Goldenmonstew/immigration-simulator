import {
  japanFamilyStay2027_04,
  japanFamilyStayIntendedOptions,
  japanFamilyStaySponsorOptions,
} from '@uk-immigration/policy-data';
import {
  assemblePathway,
  check,
  filingContext,
  type JpFullContext,
} from './japan-full-shared';
import type { IsoDate } from './types';

export interface JpFamilyStayEvidence {
  selected?: boolean;
  simultaneousCoe?: boolean;
  sponsorStatus?: (typeof japanFamilyStaySponsorOptions)[number];
  sponsorStatusOn?: IsoDate;
  intendedStatus?: (typeof japanFamilyStayIntendedOptions)[number];
  intendedStatusOn?: IsoDate;
  pending?: boolean;
  pendingOn?: IsoDate;
  pendingForFilingOn?: IsoDate;
}

type FamilyStayRequest = Pick<
  JpFullContext,
  'applicationDate' | 'simulationDate'
> & {
  familyStay?: JpFamilyStayEvidence;
};

export function japanFamilyStaySelected(
  req: Pick<FamilyStayRequest, 'familyStay'>,
) {
  return req.familyStay?.selected === true;
}

export function japanFamilyStaySponsorFields(
  req: Pick<FamilyStayRequest, 'familyStay'>,
) {
  if (!japanFamilyStaySelected(req)) return undefined;
  return req.familyStay?.simultaneousCoe === true
    ? ({ status: 'intendedStatus', on: 'intendedStatusOn' } as const)
    : ({ status: 'sponsorStatus', on: 'sponsorStatusOn' } as const);
}

export function japanFamilyStaySponsorOn(req: FamilyStayRequest) {
  const fields = japanFamilyStaySponsorFields(req);
  const date = req.applicationDate ?? req.simulationDate;
  return fields && req.familyStay?.[fields.on] === date
    ? req.familyStay?.[fields.status]
    : undefined;
}

export function japanFamilyStayPendingWindow(req: FamilyStayRequest) {
  const { applicationDate, simulationDate } = req;
  const from = japanFamilyStay2027_04.effectiveFrom.value;
  if (
    japanFamilyStaySelected(req) &&
    applicationDate &&
    applicationDate < from &&
    simulationDate >= from
  )
    return { applicationDate, simulationDate };
}

export function japanFamilyStayPendingOn(req: FamilyStayRequest) {
  const window = japanFamilyStayPendingWindow(req);
  const evidence = req.familyStay;
  return window &&
    evidence?.pendingOn === window.simulationDate &&
    evidence.pendingForFilingOn === window.applicationDate
    ? evidence.pending
    : undefined;
}

export function assessJapanFamilyStay(req: JpFullContext & FamilyStayRequest) {
  const { date, L } = filingContext(req);
  const { effectiveFrom, sponsorScope, simultaneousCoeSource } =
    japanFamilyStay2027_04;
  const { qualifyingOptions, excludedBefore, excludedFrom, introducedFrom } =
    sponsorScope.value;
  const amended = date >= effectiveFrom.value;
  const simultaneous =
    japanFamilyStaySponsorFields(req)?.status === 'intendedStatus';
  const sponsor = japanFamilyStaySponsorOn(req);
  const notYetAvailable =
    !amended && introducedFrom.some((status) => status === sponsor);
  const allowed =
    notYetAvailable ||
    sponsor === 'familyStayNoQualifyingStatus' ||
    sponsor === 'familyStayOtherExcluded' ||
    (amended ? excludedFrom : excludedBefore).some(
      (status) => status === sponsor,
    )
      ? false
      : qualifyingOptions.some((status) => status === sponsor)
        ? true
        : undefined;
  const scope = amended
    ? L(
        '企業内転勤第2号、特定技能1号及育成就労不属于担保资格。特定技能1号在修法前已经排除。施行时仍持旧企業内転勤者在原期限内视为第1号。',
        'Intra-company Transferee (ii), Specified Skilled Worker (i) and Employment for Skill Development are excluded. Specified Skilled Worker (i) was already excluded before the amendment. Existing Intra-company Transferees at commencement are treated as holding category (i) until their original period expires.',
      )
    : L(
        `按施行前条文核对，特定技能1号与技能実習已排除。企業内転勤第2号及育成就労自 ${effectiveFrom.value} 起才可持有。`,
        `Under the pre-amendment provision, Specified Skilled Worker (i) and Technical Intern Training are already excluded. Intra-company Transferee (ii) and Employment for Skill Development can only be held from ${effectiveFrom.value}.`,
      );
  let evidenceNote = '';
  if (simultaneous && allowed === undefined)
    evidenceNote = L(
      `请确认本次同时申请中担保人在 ${date} 拟申请的在留资格。`,
      `Confirm the status of residence the sponsor is applying for in the simultaneous COE application on ${date}.`,
    );
  else if (allowed === undefined)
    evidenceNote = L(
      `请确认担保人在 ${date} 当天实际持有的在留资格。`,
      `Confirm the status of residence held by the sponsor on ${date}.`,
    );
  else if (!simultaneous && notYetAvailable)
    evidenceNote = L(
      '所选资格在评估日尚未设立。',
      'The selected status did not yet exist on the assessment date.',
    );
  else if (
    !simultaneous &&
    amended &&
    (sponsor === 'technicalIntern1' || sponsor === 'technicalIntern2or3')
  )
    evidenceNote = L(
      '附则第8条保留符合过渡条件的技能実習资格及在留期间。仍持该资格者沿用旧法的担保资格排除。',
      'Supplementary Article 8 preserves transitional Technical Intern Training status and its period of stay. A sponsor still holding that status remains excluded under the former provision.',
    );
  const checks = [
    check(
      'jp.family-stay.sponsor-status',
      simultaneous
        ? L(
            '同时申请 COE 时，担保人拟取得的资格属于法定范围',
            'Proposed sponsor status for simultaneous COE applications falls within the statutory scope',
          )
        : req.applicationDate
          ? L(
              '递交日的担保资格属于法定范围',
              'Sponsor’s status on the filing date falls within the statutory scope',
            )
          : L(
              '担保资格属于法定范围',
              'Sponsor’s status falls within the statutory scope',
            ),
      allowed,
      [
        ...(simultaneous ? [simultaneousCoeSource] : []),
        sponsorScope.sources[amended ? 1 : 0],
        sponsorScope.sources[2],
        ...effectiveFrom.sources,
      ],
      [
        simultaneous &&
          L(
            '入管庁指引要求同时申请时填写担保人拟取得的在留资格。此项评估以担保人最终获发所填资格为前提。',
            'ISA guidance calls for the sponsor’s proposed status in simultaneous applications. This check assumes the sponsor is granted that status.',
          ),
        scope,
        evidenceNote,
      ]
        .filter(Boolean)
        .join(' '),
      ['PD-540'],
    ),
  ];
  const window = japanFamilyStayPendingWindow(req);
  const pending = japanFamilyStayPendingOn(req);
  if (window && pending !== false)
    checks.push(
      check(
        'jp.family-stay.pending-transition',
        L(
          '跨施行日在审申请适用规则',
          'Rules for an application still pending after commencement',
        ),
        undefined,
        [sponsorScope.sources[2], ...effectiveFrom.sources],
        pending === true
          ? L(
              `申请于 ${window.applicationDate} 递交，至 ${window.simulationDate} 仍在审。过渡条款没有明确这类申请在施行后按哪一套规则作出处分，须个案确认。`,
              `The application was filed on ${window.applicationDate} and was still pending on ${window.simulationDate}. The transitional provisions do not specify which rules govern a decision on this application after commencement. Confirm the rules for the individual case.`,
            )
          : L(
              `请确认 ${window.applicationDate} 递交的申请在 ${window.simulationDate} 是否仍在审。若仍在审，须确认施行后处分适用的规则。`,
              `Confirm whether the application filed on ${window.applicationDate} was still pending on ${window.simulationDate}. If it was, confirm which rules govern the decision after commencement.`,
            ),
        ['PD-540'],
      ),
    );
  const pathway = assemblePathway(
    'jp.family-stay',
    L('家族滞在 · 担保人在留资格', 'Dependent (家族滞在) · sponsor’s status'),
    undefined,
    checks,
    L,
  );
  pathway.summary +=
    ' ' +
    (simultaneous
      ? L(
          `担保人与家属同时申请 COE 时，按 ${date} 生效的条文核对拟取得的担保资格。`,
          `For simultaneous COE applications, the proposed sponsor status is checked under the provision in force on ${date}.`,
        )
      : L(
          `受扶养配偶或子女的担保人在留资格按 ${date} 当天生效的条文核对。`,
          `The sponsor’s status for a dependent spouse or child is checked under the provision in force on ${date}.`,
        ));
  return pathway;
}
