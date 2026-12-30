import {
  canadaFull2026_11 as ca,
  canadaSourcePages as pages,
} from '@uk-immigration/policy-data/canada';
import { addMonths, addYears, fullYears } from '../dates';
import type { IsoDate } from '../types';
import {
  accompanyingChildrenEligible,
  all,
  any,
  currentTableAmount,
  dependentChildEligible,
  filingDatesForRoute,
  minorRelocationConsent,
  quebecAdjustment,
  quebecYear,
  receivedBy,
  ref,
  type Context,
  type DependentChildAnswers,
  type Item,
} from './shared';

const v = ca.values;
// Last receipt date under the R117(9)(d)/R125(1)(d) public policy (SRC-570).
const policyLastReceipt = v.undeclaredMemberPolicyLastReceipt.value;
type Relationship = 'spouse' | 'common-law' | 'conjugal' | 'child';
type QuebecGroup = {
  adults: number;
  children: number;
  /** Undertaken before this application; absent = not answered. */
  earlierUndertaking?: boolean;
};

export interface FamilyAnswers {
  relationship?: Relationship;
  quebec?: boolean;
  filingDate?: IsoDate;
  permanentResidenceDate?: IsoDate;
  /** Date the qualifying TRP started the federal undertaking under s.132(1)(a). */
  qualifyingTrpStart?: IsoDate;
  completeApplicationReceived?: IsoDate;
  sponsorBirthDate?: IsoDate;
  sponsorStatus?: 'citizen' | 'pr' | 'registered-indian' | 'other';
  registeredSponsorAccepted?: boolean;
  sponsorInCanada?: boolean;
  returnToCanadaConfirmed?: boolean;
  noDuplicateSponsorship?: boolean;
  sponsorshipFiled?: boolean;
  sponsorPreviouslySponsoredAsPartner?: boolean;
  sponsorContinuousPrOrCitizenSince?: IsoDate;
  noActivePartnerUndertaking?: boolean;
  sponsor?: {
    notWithdrawn?: boolean;
    noRemovalOrder?: boolean;
    notDetained?: boolean;
    /** Confirmed absence or disposition of a designated s.133 offence. */
    criminalBarCleared?: boolean;
    conviction?: {
      jurisdiction: 'canada' | 'foreign';
      sentenceCompletedOn?: IsoDate;
      finalAcquittal?: boolean;
      effectiveCanadianPardon?: boolean;
      foreignRehabilitationConfirmed?: boolean;
    };
    noProceedingSuspension?: boolean;
    noUndertakingOrSupportDefault?: boolean;
    immigrationDebtClear?: boolean;
    bankruptcyDischargedOrAbsent?: boolean;
    socialAssistancePermittedOrAbsent?: boolean;
  };
  genuineAndContinuingRelationship?: boolean;
  marriageRecognizedAndEligible?: boolean;
  cohabitationSince?: IsoDate;
  deemedCommonLawAccepted?: boolean;
  partnershipSince?: IsoDate;
  legalOrPracticalBarriersConfirmed?: boolean;
  sponsoredOutsideCanada?: boolean;
  /**
   * The sponsor did not become a permanent resident through a prior
   * application; or the partner accompanied them, was examined or was never
   * a family member from filing to becoming a permanent resident; or an
   * exception is confirmed (IRPR ss.117(9)(d), 125(1)(d); SRC-662 p.5).
   */
  partnerPriorExamOrExceptionConfirmed?: boolean;
  /** For the sponsored child, or for a partner's sole accompanying child. */
  child?: DependentChildAnswers & {
    parentageConfirmed?: boolean;
    priorDisclosureExamOrExceptionConfirmed?: boolean;
  };
  applicationClass?: 'family' | 'inland';
  cohabitingInCanada?: boolean;
  temporaryStatusValid?: boolean;
  lackOfStatusPolicy?: 'not-applicable' | 'requested' | 'accepted' | 'refused';
  // For a partner: their dependent child has a dependent. For a directly
  // sponsored child: that child has a dependent.
  multigenerationalDependants?: boolean;
  federalUndertakingAndAgreementSigned?: boolean;
  federalIncome?: {
    unduplicatedHouseholdSize?: number;
    // Each figure is net of the exclusions under s.134; include only an eligible co-signer.
    eligibleNoaIncome?: number;
    eligibleLastYearIncome?: number;
  };
  province?: {
    /** The required IRCC letter or qualifying inland acknowledgment for this undertaking. */
    eligibilityLetterOrQualifyingInlandAor?: boolean;
    letterDate?: IsoDate;
    submissionDate?: IsoDate;
    sponsorResidenceOrReturnConfirmed?: boolean;
    provincialFinancialAndConductBarsClear?: boolean;
    custodyConsentIfRequired?: boolean;
    undertakingAndAdultDeclarationsSigned?: boolean;
    integrationPlanIfRequiredSigned?: boolean;
    additionalSponsoredBirthDates?: IsoDate[];
    mifiDecision?: 'approved' | 'pending' | 'refused';
    ownHouseholdSize?: number;
    sponsoredGroups?: QuebecGroup[];
    eligibleCanadianIncome?: number;
    eligibleCanadianAssets?: number;
    resourcesSustainable?: boolean;
    intakeExemptionConfirmed?: boolean;
    intakeCapacityConfirmed?: boolean;
    applications?: number;
    additionalPersons?: number;
    feesPaid?: boolean;
  };
}

function scale(size: number | undefined, rows: number[], extra: number) {
  if (size === undefined || size < 1) return undefined;
  return (
    rows[Math.min(size, rows.length) - 1] +
    Math.max(0, size - rows.length) * extra
  );
}

function quebecGroupIncome(
  { adults, children }: QuebecGroup,
  {
    groups,
    extraChild,
    extraAdult,
  }: (typeof v.familyQuebecIncome.value)[number],
) {
  const row = Math.min(adults, groups.length - 1);
  const col = Math.min(children, groups[row].length - 1);
  return (
    groups[row][col] +
    (adults - row) * extraAdult +
    (children - col) * extraChild[row]
  );
}

export function familyChecks({ req, L, check }: Context): Item[] {
  const f = req.family ?? {};
  const q = f.province;
  const qc = f.quebec;
  const filing = filingDatesForRoute(req, 'CA-FAMILY');
  const date = filing.federal ?? req.simulationDate;
  const childDocumentDate =
    filing.childAgeLockIn ??
    receivedBy(filing.federal, req.simulationDate) ??
    req.simulationDate;
  const provDate = filing.provincial ?? req.simulationDate;
  const incomeTables = v.familyQuebecIncome.value;
  // Earlier undertakings count at the amounts in force when the application is
  // examined, and which year's amounts apply to the rest is open (PD-682): one
  // still undecided in a later year than its filing is checked against both.
  const examinedLater =
    q?.mifiDecision !== 'approved' &&
    q?.mifiDecision !== 'refused' &&
    req.simulationDate.slice(0, 4) > provDate.slice(0, 4);
  const adult = v.familyAdultAge.value;
  const partner =
    f.relationship === undefined ? undefined : f.relationship !== 'child';
  const sponsoredChildren = req.federal?.members?.some(
    (m) =>
      (m.relationship === 'child' || m.relationship === 'grandchild') &&
      m.accompanying !== false,
  );
  const sponsorAge = f.sponsorBirthDate
    ? fullYears(f.sponsorBirthDate, date)
    : undefined;
  const registered = f.sponsorStatus === 'registered-indian';
  const sponsorEligible = registered
    ? f.registeredSponsorAccepted
    : f.sponsorStatus === undefined
      ? undefined
      : f.sponsorStatus !== 'other';
  const res = any(
    f.sponsorInCanada,
    all(
      f.sponsorStatus === undefined ? undefined : f.sponsorStatus === 'citizen',
      f.returnToCanadaConfirmed,
      any(
        partner,
        f.multigenerationalDependants === undefined
          ? undefined
          : !f.multigenerationalDependants,
      ),
    ),
  );
  const fiveYears = f.sponsorContinuousPrOrCitizenSince
    ? addYears(
        f.sponsorContinuousPrOrCitizenSince,
        v.familyPartnerBarYears.value,
      ) <= date
    : undefined;
  const repeatOk =
    partner === false ||
    any(
      f.sponsorPreviouslySponsoredAsPartner === undefined
        ? undefined
        : !f.sponsorPreviouslySponsoredAsPartner,
      fiveYears,
    );
  const s = f.sponsor;
  const conviction = s?.conviction;
  const sentencePeriodMet = conviction?.sentenceCompletedOn
    ? addYears(conviction.sentenceCompletedOn, v.familyConvictionYears.value) <=
      date
    : undefined;
  const crimeClear = conviction
    ? any(
        conviction.finalAcquittal,
        conviction.jurisdiction === 'canada' &&
          conviction.effectiveCanadianPardon,
        all(
          sentencePeriodMet,
          conviction.jurisdiction === 'canada' ||
            conviction.foreignRehabilitationConfirmed,
        ),
      )
    : s?.criminalBarCleared;
  const fedBars = all(
    s?.noUndertakingOrSupportDefault,
    s?.bankruptcyDischargedOrAbsent,
  );
  const age = req.dateOfBirth ? fullYears(req.dateOfBirth, date) : undefined;
  const longEnough = (start?: IsoDate) =>
    start === undefined
      ? undefined
      : addMonths(start, v.familyPartnerMonths.value) <= date;
  const relOk =
    f.relationship === 'spouse'
      ? f.marriageRecognizedAndEligible
      : f.relationship === 'common-law'
        ? any(longEnough(f.cohabitationSince), f.deemedCommonLawAccepted)
        : f.relationship === 'conjugal'
          ? all(
              longEnough(f.partnershipSince),
              f.legalOrPracticalBarriersConfirmed,
              f.sponsoredOutsideCanada,
            )
          : undefined;
  const child = f.child;
  const childBirth = req.dateOfBirth ?? req.federal?.principal?.dateOfBirth;
  const isFamilyClass =
    f.applicationClass === undefined
      ? undefined
      : f.applicationClass === 'family';
  const inlandRel =
    f.relationship === undefined
      ? undefined
      : f.relationship === 'spouse' || f.relationship === 'common-law';
  const statusWaiver =
    f.lackOfStatusPolicy === 'accepted'
      ? true
      : f.lackOfStatusPolicy === 'refused' ||
          f.lackOfStatusPolicy === 'not-applicable'
        ? false
        : undefined;
  const classOk = any(
    isFamilyClass,
    all(
      f.applicationClass === undefined
        ? undefined
        : f.applicationClass === 'inland',
      inlandRel,
      f.cohabitingInCanada,
      any(f.temporaryStatusValid, statusWaiver),
    ),
  );
  const needIncome = f.multigenerationalDependants;
  const household = f.federalIncome;
  const fedThreshold =
    date >= v.familyIncomePublished.value
      ? scale(
          household?.unduplicatedHouseholdSize,
          v.familyIncomeTable.value,
          v.familyIncomeExtra.value,
        )
      : undefined;
  const matches = (income: number | undefined, min: number | undefined) =>
    min === undefined || income === undefined ? undefined : income >= min;
  const fedIncome = any(
    matches(household?.eligibleNoaIncome, fedThreshold),
    matches(household?.eligibleLastYearIncome, fedThreshold),
  );
  const incomeOk = (met: boolean | undefined) =>
    needIncome === undefined ? undefined : !needIncome || met;
  const prDate = f.permanentResidenceDate;
  const fed = v.familyUndertaking.value;
  const provincial = v.familyQcUndertaking.value;
  // GPI 3.1 §6.3.4 (p.28) divides assets by the years the undertaking lasts,
  // but does not say which years when the people sponsored have different terms
  // (PD-683). A child's term is set by the age at landing, so a later landing
  // only shortens it; without every date of birth it can reach the longest one.
  const earliestLanding = prDate ?? [provDate, req.simulationDate].sort()[1];
  const childTerm = (birth: IsoDate) => {
    const age = fullYears(birth, earliestLanding);
    return age < provincial.youngAge
      ? Math.max(provincial.youngYears, provincial.youngEndAge - age)
      : Math.max(provincial.olderYears, provincial.olderEndAge - age);
  };
  const otherPeople =
    q?.applications !== undefined && q.additionalPersons !== undefined
      ? q.applications - 1 + q.additionalPersons
      : undefined;
  const otherBirths = q?.additionalSponsoredBirthDates ?? [];
  const shortestTerm = provincial.olderYears;
  const longestTerm = Math.max(
    partner
      ? fed.partnerYears
      : partner === false && req.dateOfBirth
        ? childTerm(req.dateOfBirth)
        : provincial.youngEndAge,
    ...(otherPeople === otherBirths.length
      ? otherBirths.map(childTerm)
      : [provincial.youngEndAge]),
  );
  const income = q?.eligibleCanadianIncome;
  const assets = q?.eligibleCanadianAssets;
  const sum = (amounts: number[]) => amounts.reduce((a, b) => a + b, 0);
  const examinedTable =
    examinedLater && quebecYear(incomeTables, req.simulationDate);
  // The amounts of the year `on` falls in, and whether the means reach them.
  const incomeFor = (on: IsoDate) => {
    const table = quebecYear(incomeTables, on);
    const own = table && scale(q?.ownHouseholdSize, table.own, table.ownExtra);
    const groups = q?.sponsoredGroups;
    // Earlier undertakings take the amounts in force at the examination,
    // whatever the year of the rest (GPI 3.1 §6.3.4, p.29). For the rows that
    // do not say whether they are, only the applications tell how many are
    // new, so the total is the lowest there can be.
    const rise = (group: QuebecGroup) =>
      table && examinedTable
        ? quebecGroupIncome(group, examinedTable) -
          quebecGroupIncome(group, table)
        : 0;
    const said = (answer?: boolean) =>
      (groups ?? []).filter((group) => group.earlierUndertaking === answer);
    const rises = said(undefined)
      .map(rise)
      .sort((a, b) => b - a);
    const added =
      q?.applications === undefined
        ? rises.length
        : Math.max(0, q.applications - said(false).length);
    const before = Math.max(0, rises.length - added);
    const least = sum(rises.slice(rises.length - before));
    const earlier = sum(said(true).map(rise)) + least;
    const total =
      table && own !== undefined && groups
        ? own + sum(groups.map((g) => quebecGroupIncome(g, table))) + earlier
        : undefined;
    const withAssets = (years: number) =>
      matches(
        income === undefined || assets === undefined
          ? undefined
          : income + assets / years,
        total,
      );
    const termDecides =
      matches(income, own) === true &&
      withAssets(shortestTerm) !== withAssets(longestTerm);
    return {
      year: on.slice(0, 4),
      published: on <= incomeTables.at(-1)!.to,
      own,
      total,
      // It has earlier undertakings at the later amounts, and would be higher
      // if they were other rows.
      mixed: earlier > 0,
      lowest: least < sum(rises.slice(0, before)),
      termDecides,
      enough: all(
        matches(income, own),
        any(
          matches(income, total),
          termDecides ? undefined : withAssets(longestTerm),
        ),
      ),
    };
  };
  const filed = incomeFor(provDate);
  const examined = examinedLater ? incomeFor(req.simulationDate) : filed;
  // The amounts only go up, so means short of the filing year's are short of
  // both.
  const enough =
    filed.enough === false || filed.enough === examined.enough
      ? filed.enough
      : undefined;
  const years = examinedLater ? [filed, examined] : [filed];
  const open = enough === undefined ? years : [];
  const unpublished = open.find(({ published }) => !published)?.year;
  const termDecides = open.some((year) => year.termDecides);
  const qcIncome =
    quebecYear(incomeTables, provDate) && income !== undefined
      ? all(enough, q?.resourcesSustainable)
      : undefined;
  const earlierAt = filed.mixed
    ? L(
        `（以前的承诺按 ${examined.year} 年的）`,
        ` (with earlier undertakings at those of ${examined.year})`,
      )
    : '';
  const incomeYears = () => {
    const later = L(
      '审查看的是审查前 12 个月的收入，到时也要达到。',
      ' The examination looks at income in the 12 months before it, which must reach them too.',
    );
    if (enough)
      return (
        L(
          '按你填的收入和资产，两年的数额都够。',
          ' The income and assets you entered reach the amounts of both years.',
        ) + later
      );
    if (enough === false && !examined.published)
      return L(
        `按你填的收入和资产，连 ${filed.year} 年的数额都不够。${examined.year} 年的收入表还没有公布，这里按数额逐年上调推断，也不会够。`,
        ` The income and assets you entered fall short even of the ${filed.year} amounts. The ${examined.year} tables are not published yet: this result assumes that the amounts keep going up every year.`,
      );
    if (enough === false)
      return L(
        `按你填的收入和资产，连 ${filed.year} 年的数额${earlierAt}都不够，而数额逐年上调。`,
        ` The income and assets you entered fall short even of the ${filed.year} amounts${earlierAt}, and the amounts go up every year.`,
      );
    if (filed.enough && examined.enough === false)
      return L(
        `按你填的收入和资产，够 ${filed.year} 年的数额${earlierAt}，不够 ${examined.year} 年的：须向 MII 确认按哪一年（PD-682）。`,
        ` The income and assets you entered reach the ${filed.year} amounts${earlierAt} but not those of ${examined.year}: confirm with the MII which year applies (PD-682).`,
      );
    return L(
      '须向 MII 确认按哪一年（PD-682）。',
      ' Confirm with the MII which year applies (PD-682).',
    );
  };
  let fedEnd: IsoDate | undefined, provEnd: IsoDate | undefined;
  if (prDate && partner === true) {
    fedEnd = provEnd = addYears(prDate, fed.partnerYears);
  } else if (prDate && req.dateOfBirth && partner === false) {
    const prAge = fullYears(req.dateOfBirth, prDate);
    fedEnd =
      prAge < v.familyChildAge.value
        ? [
            addYears(prDate, fed.childYears),
            addYears(req.dateOfBirth, fed.childEndAge),
          ].sort()[0]
        : addYears(prDate, fed.partnerYears);
    provEnd =
      prAge < provincial.youngAge
        ? [
            addYears(prDate, provincial.youngYears),
            addYears(req.dateOfBirth, provincial.youngEndAge),
          ].sort()[1]
        : [
            addYears(prDate, provincial.olderYears),
            addYears(req.dateOfBirth, provincial.olderEndAge),
          ].sort()[1];
  }
  const requiresPlan = (dob: IsoDate) => {
    const age = fullYears(dob, provDate);
    return age >= provincial.integrationMin && age <= provincial.integrationMax;
  };
  const anyIntegrationRequired = any(
    req.dateOfBirth ? requiresPlan(req.dateOfBirth) : undefined,
    q?.additionalSponsoredBirthDates?.some(requiresPlan),
  );
  const integration = any(
    q?.integrationPlanIfRequiredSigned,
    anyIntegrationRequired === undefined ? undefined : !anyIntegrationRequired,
  );
  const mifi =
    q?.mifiDecision === 'approved'
      ? true
      : q?.mifiDecision === 'refused'
        ? false
        : undefined;
  const exemptIntake = any(
    partner === undefined ? undefined : !partner,
    q?.intakeExemptionConfirmed,
  );
  const schedule = v.familyQcIntakeSchedule.value;
  const received = receivedBy(filing.provincial, req.simulationDate);
  const applicable =
    received && received <= v.familyQcIntakeThrough.value
      ? schedule.filter((x) => x.opens <= received).at(-1)
      : undefined;
  const letter = q?.letterDate;
  const scheduled =
    letter && applicable
      ? letter <= applicable.lettersThrough
        ? true
        : letter <= schedule[schedule.length - 1].lettersThrough
          ? false
          : undefined
      : undefined;
  const entry = any(
    exemptIntake,
    received
      ? all(
          scheduled,
          q?.eligibilityLetterOrQualifyingInlandAor,
          q?.intakeCapacityConfirmed,
        )
      : undefined,
  );
  const fees = quebecYear(v.familyQcFees.value, provDate);
  const amount =
    fees && q?.applications !== undefined && q.additionalPersons !== undefined
      ? q.applications * fees.first + q.additionalPersons * fees.other
      : undefined;
  const qcOnly = (value: boolean | undefined) =>
    qc === undefined ? undefined : !qc || value;
  // The regulatory exclusion, SRC-662 timing and SRC-570 guidance apply to both checks.
  const policyFrom = v.undeclaredMemberPolicyFrom.value;
  const pilotInstructions = v.undeclaredMemberPilotInstructionsFrom.value;
  const exclusion =
    L(
      '按 IRPR s.117(9)(d)（家庭类）与 s.125(1)(d)（SCLPC 类），担保人以往申请并成为永久居民的，应核对从递交 PR 申请到成为永久居民的整个期间。被担保人在这段期间曾是担保人的不随行家庭成员且未接受检查的，会被排除。是否申报不改变这一条的适用条件。IRPR s.1(3) 的家庭成员包括配偶、同居伴侣、本人或其配偶或同居伴侣的受抚养子女，以及这些受抚养子女的受抚养子女。期间结婚的，须核对配偶关系。整个期间仅为婚姻性伴侣的，不因该关系属于这里的家庭成员。',
      ' Under IRPR s.117(9)(d) (family class) and s.125(1)(d) (SCLPC class), if the sponsor previously applied for and became a permanent resident, check the entire period from filing the PR application to becoming a permanent resident. The exclusion applies if the applicant was the sponsor’s non-accompanying family member at any point in that period and was never examined in that application. The test applies regardless of declaration. Under IRPR s.1(3), family members are the person’s spouse or common-law partner, any dependent child of the person or of that spouse or partner, and any dependent child of those children. A marriage during that period must be considered. A person who was solely a conjugal partner throughout that period does not qualify as a family member through that relationship.',
    ) +
    L(
      '官员认定被担保人当时根据 IRPA 或适用的旧法无须受检，因此未受检的，可适用 s.117(10) 或 s.125(2)。但如果官员认定在那次申请时，担保人已获告知可以安排被担保人接受检查、也有能力安排，却未作安排或被担保人未到场，或者被担保人是担保人的配偶、当时分居且未受检，则 s.117(11) 或 s.125(3) 恢复排除。',
      ' Under s.117(10) or s.125(2), the exception applies when the applicant went unexamined because an officer determined that examination was not required under the IRPA or the applicable former Act. Under s.117(11) or s.125(3), the exclusion still applies if an officer determines that, at the time of the prior application, the sponsor was told that the applicant could be examined and was able to make them available, but failed to do so or the applicant did not attend. It also applies if the officer determines that the applicant was the sponsor’s spouse, was living separately from them and went unexamined.',
    ) +
    L(
      `若受排除，${policyLastReceipt} 以后收件的申请按上述法定例外或人道理由处理。${policyLastReceipt} 及以前收件的申请适用豁免这一排除的公共政策，须同时满足三个条件。被担保人须是家庭类的配偶、同居伴侣、婚姻性伴侣或受抚养子女，或 SCLPC 类的配偶或同居伴侣。担保人须以重新安置难民、受保护人、家庭类被担保的配偶、同居伴侣、婚姻性伴侣或受抚养子女，或 SCLPC 类被担保的配偶或同居伴侣身份取得 PR。该家庭成员若当时申报并受检，不会使担保人失去原移民类别的资格。担保人以私人担保难民身份来加的，不能仅因当时申报该家庭成员会提高原担保方的财务要求而排除该家庭成员适用公共政策。`,
      ` Where the exclusion applies, applications received after ${policyLastReceipt} rely on the statutory exception above or humanitarian and compassionate considerations. The exempting public policy for applications received on or before ${policyLastReceipt} has three requirements. The applicant must be a family-class spouse, common-law partner, conjugal partner or dependent child, or an SCLPC spouse or common-law partner. The sponsor must have become a permanent resident as a resettled refugee, a protected person, a sponsored family-class spouse, common-law partner, conjugal partner or dependent child, or a sponsored SCLPC spouse or common-law partner. Declaring and examining the family member must not have made the sponsor ineligible in their original immigration class. For sponsors who came as privately sponsored refugees, higher financial requirements for their original sponsors are not, by themselves, a reason to exclude the family member from this public policy.`,
    ) +
    L(
      `${policyFrom} 前收件、且在该日前尚无最终决定的申请，符合时间条件。${policyFrom} 至 ${policyLastReceipt} 收件的申请，符合时间条件，包括上诉或司法复核后在 ${policyLastReceipt} 之后发回重审的申请。该期间内待重新考虑，或上诉或司法复核获准后在该期间内发回 IRCC 作新决定的申请，也符合时间条件。自 ${policyFrom} 起、在 ${pilotInstructions} 试点指引发布前，仅因 s.117(9)(d) 或 s.125(1)(d) 被拒、且遭拒申请人已要求重新评估的，官员应重新考虑该申请。`,
      ` An application received before ${policyFrom} with no final decision made before that date meets the time condition. An application received from ${policyFrom} to ${policyLastReceipt} meets it, including one sent back for redetermination after ${policyLastReceipt} following litigation or appeal. An application pending reconsideration in that period, or sent back to IRCC for a new decision during that period after an appeal or judicial review was allowed, also meets it. For refusals from ${policyFrom} up to the release of the pilot instructions on ${pilotInstructions} (excluding that date), officers should reconsider if s.117(9)(d) or s.125(1)(d) was the only refusal ground and the refused applicant requested reassessment.`,
    );
  const ex = L(
    '此分支免除此项。',
    'This requirement does not apply to this branch.',
  );
  return [
    check(
      'CA-R71',
      L(
        '担保人身份、居住与既有担保',
        'Sponsor status, residence and earlier sponsorships',
      ),
      all(
        sponsorAge === undefined ? undefined : sponsorAge >= adult,
        sponsorEligible,
        res,
        repeatOk,
        partner === false || f.noActivePartnerUndertaking,
        f.noDuplicateSponsorship,
        f.sponsorshipFiled,
      ),
      L(
        `担保人至少 ${adult} 岁，核对身份与居住、正式递交、未决重复担保、仍有效的承诺。曾由伴侣担保获 PR 后再担保伴侣须满 ${v.familyPartnerBarYears.value} 年。`,
        `The sponsor must be at least ${adult}. Check status, residence, filing, duplicate sponsorship and active undertakings. A previously partner-sponsored PR must wait ${v.familyPartnerBarYears.value} years before sponsoring another partner.`,
      ),
      [
        ref('SRC-261', 'IRPA s.13; IRPR s.130'),
        ref('SRC-274', 'Sponsor eligibility: Who can sponsor'),
      ],
      ['PD-250', 'PD-255'],
    ),
    check(
      'CA-R72',
      L(
        '持续担保资格、债务及禁项',
        'Continuing eligibility, debts and sponsor bars',
      ),
      all(
        s?.notWithdrawn,
        s?.noRemovalOrder,
        s?.notDetained,
        crimeClear,
        // A stay of processing leaves the eventual decision unresolved.
        s?.noProceedingSuspension === true ? true : undefined,
        s?.immigrationDebtClear,
        s?.socialAssistancePermittedOrAbsent,
        qc === undefined ? undefined : qc || fedBars,
      ),
      L(
        '核对担保仍有效、移除或羁押、指定犯罪及例外、审理暂停、移民债务和社会救济；魁省以外另核破产、旧承诺和抚养费。',
        'Check continuing sponsorship, removal, detention, designated offences and exceptions, suspension, immigration debts and social assistance. Outside Québec also check bankruptcy, prior commitments and maintenance.',
      ),
      [
        ref('SRC-261', 'IRPR ss.133, 135–137'),
        ref('SRC-274', 'Sponsor eligibility: Who cannot sponsor'),
      ],
      ['PD-243', 'PD-255'],
    ),
    check(
      'CA-R73',
      L(
        '伴侣关系、年龄、真实性及先前检查',
        'Partner relationship, age, genuineness and prior examination',
      ),
      partner === undefined
        ? undefined
        : !partner ||
            all(
              age === undefined ? undefined : age >= adult,
              f.genuineAndContinuingRelationship,
              relOk,
              // IRPR s.117(9)(d), s.125(1)(d) apply to a partner as to a child.
              f.partnerPriorExamOrExceptionConfirmed,
            ),
      partner === false
        ? ex
        : L(
            `双方关系须持续真实。核对有效婚姻、连续同住 ${v.familyPartnerMonths.value} 个月或已确认的法定例外，或境外伴侣关系及婚姻/同住障碍。`,
            `Confirm a continuing genuine relationship: a recognized marriage, ${v.familyPartnerMonths.value} consecutive months of cohabitation or a confirmed legal exception, or a conjugal relationship abroad with proven barriers.`,
          ) + exclusion,
      [
        ref(
          'SRC-261',
          'IRPR (SRC-261b) ss.1(3), 2, 4–5, 117(9)(d), 117(10)–(11), 121, 124, 125(1)(d), 125(2)–(3)',
          pages.irpr,
        ),
        ref(
          'SRC-274',
          'Guide 5289: Sponsoring your spouse, common-law partner or conjugal partner',
        ),
        ref('SRC-662', 'Sponsorship Appeals, ch. 7, p. 5 and n. 29'),
        ...v.undeclaredMemberPolicyFrom.sources,
        ...v.undeclaredMemberPilotInstructionsFrom.sources,
        ...v.undeclaredMemberPolicyLastReceipt.sources,
      ],
      ['PD-255'],
    ),
    check(
      'CA-R74',
      L('受抚养子女与先前申报', 'Dependent child and prior declaration'),
      partner === undefined
        ? undefined
        : all(
            // IRPR s.117(9)(d) excludes a sponsored family member who was a
            // non-accompanying, unexamined family member when the sponsor
            // applied for PR (SRC-261b; SRC-274b/c). A partner with no
            // accompanying child brings no child under this check.
            partner && sponsoredChildren === false
              ? true
              : child?.priorDisclosureExamOrExceptionConfirmed,
            accompanyingChildrenEligible(
              req.federal?.members,
              filing.childAgeLockIn,
              childDocumentDate,
              partner ? child : undefined,
            ),
            partner ||
              all(
                dependentChildEligible(
                  childBirth,
                  filing.childAgeLockIn,
                  child,
                ),
                child?.parentageConfirmed,
                minorRelocationConsent(
                  childBirth,
                  filing.childAgeLockIn,
                  child,
                ),
              ),
          ),
      L(
        `核对被担保子女的先前申报、移民检查及适用例外；配偶或伴侣担保已确认无随行子女时无需此项。直接担保和随行的子女均在完整申请收件日锁龄。当日未满 ${v.familyChildAge.value} 岁者，审理期间须持续无配偶或同居伴侣。已达该年龄者，须自该年龄前持续经济依赖父母，且因身心状况无法自立。联邦申请中每名未满 ${v.childConsentAgeLimit.value} 岁、需要另一位法定家长同意的子女，须有其同意或准许迁居的法院文件。仅提供缺件说明时，等待审查。`,
        `Check the sponsored child's prior declaration, examination and applicable exceptions; a partner sponsorship confirmed to have no accompanying child needs none. Age locks at complete receipt for both directly sponsored and accompanying children. A child under ${v.familyChildAge.value} on that date must remain unmarried and without a common-law partner throughout processing. Older children must have depended on parental financial support since before that age and remain unable to support themselves due to a physical or mental condition. For each immigrating child under ${v.childConsentAgeLimit.value} on the federal application who needs the other legal parent's consent, check that consent or a court document permitting relocation. An explanation for missing documents awaits review.`,
      ) + exclusion,
      [
        ref('SRC-261', 'IRPR ss.2, 25.1, 117(9)–(11), 125'),
        ref(
          'SRC-274',
          'Guide 5289: Definitions of dependent children; Step 5, incomplete applications and “If you’re sponsoring dependent children”, bullet 3 (274c)',
        ),
        ref('SRC-662', 'Sponsorship Appeals, ch. 7, p. 5 and n. 29'),
        ...v.childConsentAgeLimit.sources,
        ...v.undeclaredMemberPolicyFrom.sources,
        ...v.undeclaredMemberPilotInstructionsFrom.sources,
        ...v.undeclaredMemberPolicyLastReceipt.sources,
      ],
      ['PD-245', 'PD-255'],
    ),
    check(
      'CA-R75',
      L('担保类别与境内身份', 'Sponsorship class and inland status'),
      classOk,
      L(
        '境内类别限在加拿大与担保人同住的配偶或同居伴侣，须有有效临时身份或适用的已准豁免。其他类别按 Family Class 核对。无一般性语言、考试、住房或私人医疗保险门槛。',
        'The inland class requires a spouse or common-law partner living with the sponsor in Canada, with valid temporary status or an accepted exemption. Family Class is assessed separately. There is no general language, test, housing or private insurance threshold.',
      ),
      [
        ref('SRC-261', 'IRPR ss.117, 123–128'),
        ref(
          'SRC-274',
          'Guide 5289: class of application; inland public policy §§2–4',
        ),
      ],
      ['PD-255'],
    ),
    check(
      'CA-R76',
      L('联邦担保承诺与收入', 'Federal undertaking and income'),
      qc === undefined
        ? undefined
        : qc ||
            all(f.federalUndertakingAndAgreementSigned, incomeOk(fedIncome)),
      qc
        ? ex
        : L(
            '核对已签承诺及适用协议。出现跨代受抚养人时，以合资格 NOA 或过去十二个月收入较高者比较 IMM 1283 的家庭金额。',
            'Check the signed undertaking and applicable agreement. With multigenerational dependants, compare the higher eligible NOA or preceding twelve-month income against the IMM 1283 household amount.',
          ) +
            (needIncome && fedThreshold !== undefined
              ? currentTableAmount(
                  L,
                  v.familyIncomePublished.value,
                  fedThreshold,
                )
              : '') +
            (fedEnd
              ? L(
                  ` 承诺自 ${f.qualifyingTrpStart ?? prDate} 至 ${fedEnd}。`,
                  ` Undertaking from ${f.qualifyingTrpStart ?? prDate} ends ${fedEnd}.`,
                )
              : ''),
      [
        ref('SRC-261', 'IRPR ss.131–134'),
        ref('SRC-274', 'IMM 1283: Federal Income Table, 2025'),
      ],
      ['PD-248', 'PD-255'],
    ),
    check(
      'CA-R77',
      L('魁省担保资格与承诺', 'Québec sponsorship and undertaking'),
      qcOnly(
        all(
          q?.eligibilityLetterOrQualifyingInlandAor,
          received ? !letter || letter <= received : undefined,
          q?.sponsorResidenceOrReturnConfirmed,
          q?.provincialFinancialAndConductBarsClear,
          q?.custodyConsentIfRequired,
          q?.undertakingAndAdultDeclarationsSigned,
          integration,
          mifi,
        ),
      ),
      qc === false
        ? ex
        : L(
            '核对联邦通知、返魁或居魁、既有债务及犯罪和救济记录、监护同意、承诺书、适用的欢迎融入计划，以及省决定。',
            'Check federal notice, Québec residence or return, defaults, conduct and assistance, custody consent, signed undertaking, applicable integration plan and provincial decision.',
          ) +
            (provEnd
              ? L(` 承诺至 ${provEnd}。`, ` Undertaking ends ${provEnd}.`)
              : ''),
      [
        ref('SRC-261', 'IRPR ss.131–134, 137'),
        ref(
          'SRC-275',
          'Eligibility: Positive Decision; Application Admissibility Rules; submitting the undertaking, responsibilities; form A-0546-GF: Durée',
        ),
      ],
      ['PD-255'],
    ),
    check(
      'CA-R78',
      L('魁省收入与在加资产', 'Québec income and Canadian assets'),
      qcOnly(incomeOk(qcIncome)),
      qc === false || needIncome === false
        ? ex
        : (unpublished
            ? L(
                `魁省 ${unpublished} 年的担保收入表还没有公布，暂时不能核对金额。这些金额每年 1 月 1 日调整。`,
                `Québec has not published its sponsor income tables for ${unpublished}, so the amounts cannot be checked yet. They change every January 1. `,
              )
            : '') +
            L(
              '表 A 须用加拿大收入；表 B 按每组现有及新增承诺分别计算，余额可用在加资产，资产总额要按承诺年数平摊到每年。须证明承诺期间持续有能力负担。',
              'Table A requires Canadian income. Add a separate table B amount for each existing and new group. Canadian assets, divided by the years of the undertaking, may cover the remaining table B amount, with proof of sustainable means.',
            ) +
            (assets
              ? shortestTerm === longestTerm
                ? L(
                    `你的资产总额按承诺的 ${longestTerm} 年平摊，每年 CAD ${Math.floor(assets / longestTerm)}。`,
                    ` Your assets over ${longestTerm} years give CAD ${Math.floor(assets / longestTerm)} a year.`,
                  )
                : L(
                    `你的资产总额按承诺年数平摊：最短 ${shortestTerm} 年，每年 CAD ${Math.floor(assets / shortestTerm)}；最长 ${longestTerm} 年，每年 CAD ${Math.floor(assets / longestTerm)}。`,
                    ` Your assets divided by the years of the undertaking give CAD ${Math.floor(assets / shortestTerm)} a year for the shortest possible term, ${shortestTerm} years, and CAD ${Math.floor(assets / longestTerm)} a year for the longest, ${longestTerm} years.`,
                  )
              : '') +
            (termDecides
              ? L(
                  '两种年数的结论不同：请填齐其他被担保人的人数和出生日期，仍不同的向 MII 确认按几年平摊（PD-683）。',
                  ' The two terms give different results: enter the number and dates of birth of the other people sponsored, and if they still differ, confirm with the MII which term applies (PD-683).',
                )
              : '') +
            (examinedLater
              ? L(
                  `${filed.year} 年递交、到 ${examined.year} 年还没有决定的，既有承诺按审查时有效的表 B 计算；本户和本次担保的人按哪年的数额，官方文件说法不一。`,
                  ` If an application filed in ${filed.year} is still undecided in ${examined.year}, earlier undertakings count at the table B amounts in force at the examination. Official documents differ on which year’s amounts apply to your household and the people sponsored this time.`,
                ) + incomeYears()
              : L(
                  '既有承诺按审查申请时有效的表 B 计算，审查跨年的，数额会变。',
                  ' Earlier undertakings count at the table B amounts in force when the application is examined, so they change if that runs into another year.',
                )) +
            years
              .filter(({ total }) => total !== undefined)
              .map(({ year, own, total, mixed, lowest }) =>
                L(
                  ` ${year} 年的数额${mixed ? earlierAt : ''} A: CAD ${own}; A+B: CAD ${total}${lowest ? '（没有标明哪一组是以前的承诺，按总额最低的算）' : ''}.`,
                  ` ${year} amounts${mixed ? earlierAt : ''} A: CAD ${own}; A+B: CAD ${total}${lowest ? ' (the lowest it can be, as the groups do not say which undertakings are the earlier ones)' : ''}.`,
                ),
              )
              .join(''),
      [
        ref('SRC-261', 'IRPR ss.133(1)(j)(ii), 137'),
        ...v.familyQuebecIncome.sources,
        ref('SRC-834', 'GPI 3.1 §6.3.4: Engagements antérieurs (p.29)'),
        ref(
          'SRC-834',
          'GPI 3.1 §6.3.4: assets divided by the years of the undertaking (p.28), set in §5.8 (pp.18–19)',
        ),
        ...v.familyQcAssets.sources,
        ...(years.every(({ published }) => published)
          ? []
          : [quebecAdjustment]),
        ...(examinedLater
          ? [
              ref(
                'SRC-834',
                'Règlement, art. 77: income in the 12 months before the examination (PDF p.25)',
              ),
            ]
          : []),
      ],
      [
        'PD-255',
        ...(unpublished ? ['PD-680'] : []),
        ...(examinedLater && enough === undefined ? ['PD-682'] : []),
        ...(termDecides ? ['PD-683'] : []),
      ],
    ),
    check(
      'CA-R79',
      L('魁省排期、限额及例外', 'Québec intake schedule, cap and exemptions'),
      qcOnly(entry),
      qc === false
        ? ex
        : L(
            `伴侣受理期上限 ${v.familyQcIntakeCap.value} 份。按魁省实际收件日核对批次、联邦通知种类与签发日，以及当时余量。合资格子女免受批次限制。`,
            `The partner intake cap is ${v.familyQcIntakeCap.value}. Use the date Québec received the undertaking to check the intake schedule, federal letter type and issue date, and capacity at receipt. Qualifying children are exempt from the intake schedule.`,
          ) +
            (applicable
              ? L(
                  ` 此档信件截止 ${applicable.lettersThrough}。`,
                  ` Letter cutoff for this batch: ${applicable.lettersThrough}.`,
                )
              : ''),
      [
        ref(
          'SRC-275',
          'Reception period, Application Intake Schedule and Exemptions',
        ),
        ref('SRC-276', 'Québec family reception rules'),
      ],
      ['PD-256'],
    ),
    check(
      'CA-R80',
      L('魁省家庭担保费用', 'Québec sponsorship fees'),
      qcOnly(amount !== undefined ? q?.feesPaid : undefined),
      qc === false
        ? ex
        : !fees
          ? L(
              '请核对该受理年度的魁省收费公告。',
              'Check the Québec fee schedule for this intake year.',
            )
          : L(
              `按递交日的费率，每份申请 CAD ${fees.first}，每名附加人员 CAD ${fees.other}。单独担保多名子女时逐份收费。`,
              `At the rates on the filing date, each application costs CAD ${fees.first}, plus CAD ${fees.other} per additional person. Separately sponsored children each require an application.`,
            ) +
            (amount !== undefined
              ? L(` 合计 CAD ${amount}。`, ` Total CAD ${amount}.`)
              : ''),
      v.familyQcFees.sources,
      fees ? undefined : ['PD-258'],
      true,
    ),
  ];
}
