import {
  japanFamilyStay2027_04,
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
  sponsorStatus?: (typeof japanFamilyStaySponsorOptions)[number];
  sponsorStatusOn?: IsoDate;
}

export function japanFamilyStaySelected(req: {
  familyStay?: JpFamilyStayEvidence;
}) {
  return req.familyStay?.selected === true;
}

export function japanFamilyStaySponsorOn(
  req: Pick<JpFullContext, 'applicationDate' | 'simulationDate'>,
  evidence?: JpFamilyStayEvidence,
) {
  const date = req.applicationDate ?? req.simulationDate;
  return evidence?.sponsorStatusOn === date
    ? evidence.sponsorStatus
    : undefined;
}

export function assessJapanFamilyStay(
  req: JpFullContext,
  evidence: JpFamilyStayEvidence | undefined,
) {
  const { date, L } = filingContext(req);
  const { effectiveFrom, sponsorScope } = japanFamilyStay2027_04;
  const { qualifyingOptions, excludedBefore, excludedFrom, introducedFrom } =
    sponsorScope.value;
  const amended = date >= effectiveFrom.value;
  const sponsor = japanFamilyStaySponsorOn(req, evidence);
  const notYetAvailable =
    !amended && introducedFrom.some((status) => status === sponsor);
  const allowed =
    notYetAvailable ||
    sponsor === 'familyStayNoQualifyingStatus' ||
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
  const evidenceNote =
    allowed === undefined
      ? L(
          `请确认担保人在 ${date} 当天实际持有的在留资格。`,
          `Confirm the status of residence held by the sponsor on ${date}.`,
        )
      : notYetAvailable
        ? L(
            '所选资格在评估日尚未设立。',
            'The selected status did not yet exist on the assessment date.',
          )
        : '';
  const pathway = assemblePathway(
    'jp.family-stay',
    L('家族滞在 · 担保人在留资格', 'Dependent (家族滞在) · sponsor’s status'),
    undefined,
    [
      check(
        'jp.family-stay.sponsor-status',
        L(
          '担保资格属于法定范围',
          'Sponsor’s status falls within the statutory scope',
        ),
        allowed,
        [
          sponsorScope.sources[amended ? 1 : 0],
          sponsorScope.sources[2],
          ...effectiveFrom.sources,
        ],
        [scope, evidenceNote].filter(Boolean).join(' '),
        ['PD-540'],
      ),
    ],
    L,
  );
  pathway.summary +=
    ' ' +
    L(
      `按 ${date} 当天生效的条文，仅核对受扶养配偶或子女的担保人在留资格。`,
      `Uses the provision in force on ${date} to check the sponsor’s status for a dependent spouse or child.`,
    );
  return pathway;
}
