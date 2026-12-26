import { addDays, addMonths, addYears, daysBetween, fullYears } from './dates';
import { monthSpan } from './pilot';
import { all, any, compare, p, reviewed, src } from './portugal-full-common';
import type { PtFullContext, Verdict } from './portugal-full-common';
import type { PtFreeMovementEvidence } from './portugal-full-types';
import type { IsoDate } from './types';

const law = (locator: string) => src('SRC-478', locator);

function familyEligibility({ req }: PtFullContext, join = true): Verdict {
  const e = req.freeMovement;
  const kind = e?.relationship;
  const derivedFrom = e?.derivedResidenceFrom ?? e?.continuousResidenceFrom;
  const relation =
    kind === 'descendant'
      ? any(
          derivedFrom
            ? compare(
                req.birthDate,
                (date) =>
                  derivedFrom <
                  addYears(date, p.freeMovementDescendantAge.value),
              )
            : undefined,
          e?.dependant,
        )
      : kind === 'ascendant'
        ? e?.dependant
        : kind === 'spouse' || kind === 'partner'
          ? true
          : kind === 'other-family'
            ? reviewed(e?.otherFamilyPermission)
            : undefined;
  return all(
    relation,
    e?.relationshipVerified,
    e?.sponsorEligible,
    join ? e?.accompaniesOrJoins : true,
  );
}

type FreeMovementAbsence = NonNullable<
  PtFreeMovementEvidence['absences']
>[number];

function ordinaryAbsencesFit(
  trips: FreeMovementAbsence[],
  from: IsoDate,
  at: IsoDate,
): Verdict {
  const { ordinaryMonths, ordinaryWindowYears } = p.freeMovementAbsence.value;
  let uncertain = false;
  // Section 9.2 of the Commission guidance counts absences by residence anniversary.
  const [minimumDays, maximumDays] = monthSpan(ordinaryMonths);
  for (
    let offset = 0, start = from;
    start < at;
    start = addYears(from, offset)
  ) {
    offset += ordinaryWindowYears;
    const end = addYears(from, offset);
    const segments = trips.filter(
      (trip) => trip.departed < end && trip.returned > start,
    );
    let total = 0;
    for (const trip of segments) {
      const a = trip.departed < start ? start : trip.departed;
      const b = trip.returned > end ? end : trip.returned;
      if (b > addMonths(a, ordinaryMonths)) return false;
      total += daysBetween(a, b);
    }
    if (segments.length > 1) {
      if (total > maximumDays) return false;
      if (total > minimumDays) uncertain = true;
    }
  }
  return uncertain ? undefined : true;
}

function freeMovementAbsencesFit(
  trips: FreeMovementAbsence[],
  from: IsoDate,
  at: IsoDate,
  allowUnconfirmed: boolean,
): Verdict {
  const limits = p.freeMovementAbsence.value;
  const canExcuse = (trip: FreeMovementAbsence) =>
    trip.accepted === true || (allowUnconfirmed && trip.accepted !== false);
  // An unclassified trip could be compulsory military service pending evidence.
  const ordinary = trips.filter(
    (trip) =>
      !(
        (trip.reason === 'military' ||
          (allowUnconfirmed && trip.reason === undefined)) &&
        canExcuse(trip)
      ),
  );
  let fit = ordinaryAbsencesFit(ordinary, from, at);
  if (fit === true || limits.maxJustifiedAbsences === 0) return fit;

  // Test each candidate as the sole justified exception across all residence years.
  for (const trip of ordinary) {
    if (
      trip.reason !== 'justified' ||
      !canExcuse(trip) ||
      trip.returned > addMonths(trip.departed, limits.justifiedMonths)
    )
      continue;
    fit = any(
      fit,
      ordinaryAbsencesFit(ordinary.filter((other) => other !== trip), from, at),
    );
    if (fit === true) return true;
  }
  return fit;
}

function freeMovementContinuity(
  { req }: PtFullContext,
  from: IsoDate | undefined,
  at: IsoDate,
): Verdict {
  const e = req.freeMovement;
  if (e?.expulsionExecuted === true) return false;
  if (!e || !from) return undefined;

  const trips: FreeMovementAbsence[] = (e.absences ?? req.trips)
    .filter((trip) => trip.departed < at && trip.returned > from)
    .map((trip) => ({
      ...trip,
      departed: trip.departed < from ? from : trip.departed,
      returned: trip.returned > at ? at : trip.returned,
    }));
  let absencesFit = freeMovementAbsencesFit(trips, from, at, false);
  if (
    absencesFit === false &&
    freeMovementAbsencesFit(trips, from, at, true) !== false
  )
    absencesFit = undefined;

  const needsSponsor =
    e.applicant === 'third-country-family' && e.basis !== 'retained-family';
  const sharedPeriod =
    e.qualifyingResidenceWithSponsor ??
    (e.historicalBasisReview === 'clear' ||
    e.sponsorResidenceBasisEstablished === true
      ? true
      : undefined);
  return all(
    absencesFit,
    needsSponsor ? sharedPeriod : true,
    compare(e.expulsionExecuted, (value) => !value),
  );
}

function historicalBasis(ctx: PtFullContext, individualPermission: Verdict) {
  const e = ctx.req.freeMovement;
  if (e?.historicalBasisReview)
    return all(reviewed(e.historicalBasisReview), individualPermission);
  if (e?.identityAtEntryValid === false) return undefined; // Arts. 4(4), 21 allow other proof.
  const insurance =
    e?.healthInsuranceRequired === false
      ? true
      : e?.healthInsuranceRequired
        ? e.healthInsuranceCovered
        : undefined;
  const basis = e?.residenceBasis;
  const facts =
    basis === 'worker' || basis === 'self-employed'
      ? true
      : basis === 'student'
        ? all(e?.enrolledInRecognizedSchool, e?.sufficientResources, insurance)
        : basis === 'self-sufficient'
          ? all(e?.sufficientResources, insurance)
          : basis === 'retained-worker'
            ? e?.workerStatusRetained
            : basis === 'family'
              ? all(e?.sponsorResidenceBasisEstablished, familyEligibility(ctx))
              : undefined;
  return all(e?.identityAtEntryValid, facts, individualPermission);
}

function retentionCheck(
  ctx: PtFullContext,
  acquired: IsoDate | undefined,
  applicant: PtFreeMovementEvidence['applicant'],
) {
  const { req, at, check, L } = ctx;
  const e = req.freeMovement;
  const years = p.freeMovementAbsence.value.lossYears;
  const familyMonths = p.freeMovementFamilyCardAbsenceMonths.value;
  let retained: Verdict;
  if (acquired && acquired <= at) {
    retained = true;
    for (const trip of e?.absences ?? req.trips) {
      const start = trip.departed < acquired ? acquired : trip.departed;
      const end = trip.returned > at ? at : trip.returned;
      if (end <= addYears(start, years)) continue;
      if (
        applicant === 'eu-eea-swiss' ||
        end > addMonths(start, familyMonths)
      ) {
        retained = false;
        break;
      }
      retained = undefined;
    }
  }
  return check(
    'F02-RETENTION',
    all(
      compare(acquired, (date) => date <= at),
      retained,
      e?.expulsionExecuted === true ? false : true,
    ),
    '已取得永久权及取得后离境',
    'Existing permanent right and subsequent absence',
    [
      ...p.freeMovementAbsence.sources,
      ...p.freeMovementFamilyCardAbsenceMonths.sources,
    ],
    ['PD-396'],
    L(
      `取得后的一般丧失门槛为连续离境超过 ${years} 年。第三国家属离境超过该门槛且未超过 ${familyMonths} 个月时，两条规定的适用待确认。`,
      `The general loss threshold is more than ${years} continuous years abroad after acquisition. For third-country family members, the rules overlap above that threshold through ${familyMonths} months and need confirmation.`,
    ),
  );
}

function retainFamily(
  e: PtFreeMovementEvidence | undefined,
  historical: Verdict,
): Verdict {
  if (!e?.retentionEvent) return undefined;
  if (
    (e.retentionEvent === 'death' || e.retentionEvent === 'departure') &&
    e.retainedAsSchoolChildOrCarer
  )
    return true;
  if (e.applicant === 'eu-eea-swiss') return historical;
  switch (e.retainedBasis) {
    case 'worker':
    case 'self-employed':
    case 'qualifying-household':
      return true;
    case 'resources-and-insurance':
      return all(e.sufficientResources, e.healthInsuranceCovered);
    case 'none':
      return false;
    default:
      return undefined;
  }
}

function earlyWorker(ctx: PtFullContext) {
  const { at, req } = ctx;
  const e = req.freeMovement?.earlyWorker;
  if (!e?.reason) return undefined;

  const rule = p.workerEarlyResidence.value;
  const residence = e.continuousResidenceFrom;
  const work = e.creditedWorkFrom;
  let triggerOn: IsoDate | undefined;
  let residenceMetOn: IsoDate | undefined;
  let workMetOn: IsoDate | undefined;
  let waiver: Verdict = false;
  let eventQualifies: Verdict = true;
  switch (e.reason) {
    case 'retirement': {
      const { retiredOn } = e;
      triggerOn = retiredOn;
      residenceMetOn =
        residence &&
        addDays(addYears(residence, rule.retirementResidenceYears), 1);
      workMetOn = work && addMonths(work, rule.workMonths);
      waiver = e.portuguesePartnerException;
      if (e.selfEmployedWithoutPension) {
        const pensionAgeOn =
          req.birthDate && addYears(req.birthDate, rule.selfEmployedAge);
        eventQualifies = retiredOn
          ? compare(pensionAgeOn, (date) => date <= retiredOn)
          : undefined;
      } else {
        eventQualifies = e.retirementQualifies;
      }
      break;
    }
    case 'permanent-disability':
      triggerOn = e.ceasedWorkOn;
      residenceMetOn =
        residence &&
        addDays(addYears(residence, rule.disabilityResidenceYears), 1);
      waiver = any(e.portuguesePartnerException, e.occupationalBenefit);
      break;
    case 'cross-border':
      triggerOn = e.otherMemberStateWorkFrom;
      residenceMetOn = residence && addYears(residence, rule.crossBorderYears);
      workMetOn = work && addYears(work, rule.crossBorderYears);
      eventQualifies = all(e.otherMemberStateWork, e.returnsWeekly);
      break;
  }

  const durations = triggerOn
    ? all(
        compare(residenceMetOn, (date) => date <= triggerOn),
        e.reason === 'permanent-disability' ||
          compare(workMetOn, (date) => date <= triggerOn),
      )
    : undefined;
  const continuity = triggerOn
    ? freeMovementContinuity(ctx, residence, triggerOn > at ? at : triggerOn)
    : undefined;

  return {
    triggerOn,
    qualifies: all(
      compare(triggerOn, (date) => date <= at),
      eventQualifies,
      any(waiver, durations),
    ),
    continuity: all(
      compare(req.freeMovement?.expulsionExecuted, (value) => !value),
      any(waiver, continuity),
    ),
  };
}

function earlyFamily(e: PtFreeMovementEvidence | undefined): Verdict {
  const worker = e?.earlyFamily;
  const death = worker?.deathDate;
  const priorResidence = death
    ? compare(
        worker?.workerResidenceFrom,
        (date) => death >= addYears(date, p.workerFamilyResidenceYears.value),
      )
    : undefined;
  return all(
    worker?.residedInPortugalWithWorker ??
      (worker?.livedWithWorker === true ? true : undefined),
    any(
      worker?.workerEarlyRight,
      all(
        worker?.workerDiedWhileWorking,
        any(
          priorResidence,
          worker?.occupationalDeath,
          worker?.survivorLostPortugueseNationality,
        ),
      ),
    ),
  );
}

function freeMovementFee(ctx: PtFullContext) {
  const { req, at, L, check } = ctx;
  const e = req.freeMovement;
  const f = p.freeMovementFees.value;
  const age = req.birthDate ? fullYears(req.birthDate, at) : undefined;
  const mode = e?.feeMode;
  let amount: number | undefined;
  if (at >= f.from && mode === 'address-only') amount = f.addressOnly;
  else if (at >= f.from && age !== undefined && age !== f.age) {
    if (mode === 'digital')
      amount = age > f.age ? f.olderDigital : f.youngerDigital;
    if (mode === 'in-person')
      amount =
        age <= f.infantAge
          ? f.infantInPerson
          : age > f.age
            ? f.olderInPerson
            : f.youngerInPerson;
    if (mode === 'urgent')
      amount = age > f.age ? f.urgentOlder : f.urgentYounger;
  }
  return check(
    'F09',
    amount === undefined
      ? undefined
      : amount === f.infantInPerson
        ? true
        : e?.feePaid,
    '自由流动永久证明费用',
    'Charges for permanent free-movement documentation',
    [law('art. 29, p5723'), ...p.freeMovementFees.sources],
    ['PD-398'],
    amount === undefined
      ? L(
          '请核对年龄、办理方式和适用费表；该费表没有明确列出正好处于年龄分界者的费用。',
          'Confirm the age, procedure and applicable table. This table leaves the boundary age unpriced.',
        )
      : L(
          `所选费目 EUR ${amount.toFixed(2)}。`,
          `Selected charge: EUR ${amount.toFixed(2)}.`,
        ),
  );
}

export function freeMovementResidence(ctx: PtFullContext) {
  const { req, at, L, check, pathway } = ctx;
  const e = req.freeMovement;
  const applicant =
    e?.applicant ??
    (req.route === 'eu' || req.route === 'eea' ? 'eu-eea-swiss' : undefined);
  const basis = e?.basis ?? 'ordinary';
  const title = L(
    '自由流动永久居留权',
    'Permanent residence under free movement',
  );
  const id = 'PT-FREE-MOVEMENT-PERMANENT';
  const f = p.freeMovementRegistration.value;
  const restrictions = check(
    'F08',
    reviewed(e?.publicRestrictions),
    '正式公序、安全与公共卫生限制',
    'Formal public order, security and public health restrictions',
    [law('arts. 22–24, pp5721–5722'), ...p.freeMovementProtectionYears.sources],
    ['PD-396'],
    L(
      `主管机关须审查实际而严重的风险及比例。已获永久权、此前在葡 ${p.freeMovementProtectionYears.value} 年或未成年人可能享有强化保护。`,
      `The authority reviews a real and sufficiently serious risk and proportionality. Enhanced safeguards may apply to permanent residents, residents of the preceding ${p.freeMovementProtectionYears.value} years or minors.`,
    ),
  );
  const notes = [
    check(
      'F07',
      e?.documents === 'standard' || e?.documents === 'accepted-alternative'
        ? true
        : undefined,
      '登记、身份、关系与住址证明',
      'Registration, identity, relationship and address evidence',
      [
        ...p.freeMovementRegistration.sources,
        law('arts. 16–17, 21'),
        src('SRC-485', 'DL 41/2023 art. 25'),
        src('SRC-484', 'Quem pode requerer / Documentos necessários'),
      ],
      ['PD-396'],
      L(
        `最初 ${f.initialMonths} 个月后通常有 ${f.registrationDays} 天办理登记或家属卡。永久权也可用其他获接受的证据证明。`,
        `Registration or a family card is normally required within ${f.registrationDays} days after the first ${f.initialMonths} months. Other accepted evidence may prove permanent residence rights.`,
      ),
    ),
    freeMovementFee(ctx),
  ];
  if (e?.operation === 'retain' || e?.permanentRightAcquiredOn) {
    const prior = e.permanentRightAcquiredOn;
    const retained = retentionCheck(ctx, prior, applicant);
    return pathway(id, title, [retained, restrictions], {
      applicable: applicant !== 'other',
      timing:
        prior && prior <= at && retained.status === 'MET'
          ? { status: 'MET', earliestDate: prior }
          : undefined,
      notes,
    });
  }
  const early = basis === 'early-worker' || basis === 'early-family';
  const worker = basis === 'early-worker' ? earlyWorker(ctx) : undefined;
  const from = e?.continuousResidenceFrom;
  const eligibleOn =
    !early && from
      ? addYears(from, p.freeMovementYears.value)
      : undefined;
  const qualifyingAt = eligibleOn ?? at;
  const continuity = early
    ? undefined
    : freeMovementContinuity(ctx, from, qualifyingAt > at ? at : qualifyingAt);
  const waiting =
    eligibleOn &&
    eligibleOn > at &&
    continuity === true &&
    freeMovementContinuity(ctx, from, eligibleOn) === true;
  const familyBasis =
    applicant === 'third-country-family' ||
    basis === 'early-family' ||
    basis === 'retained-family';
  const identity =
    applicant === 'other'
      ? false
      : applicant === 'andorra'
        ? undefined
        : familyBasis
          ? familyEligibility(ctx, basis === 'ordinary')
          : applicant === 'eu-eea-swiss'
            ? true
            : undefined;
  const otherFamilyInScope =
    e?.relationship === 'other-family' &&
    (familyBasis || e.residenceBasis === 'family');
  const historical = historicalBasis(
    ctx,
    otherFamilyInScope ? reviewed(e.otherFamilyPermission) : true,
  );
  const ordinaryTime = check(
    'F02',
    all(
      continuity,
      compare(eligibleOn, (date) => date <= at),
    ),
    '连续合法居留与出境',
    'Continuous lawful residence and absences',
    [
      ...p.freeMovementYears.sources,
      ...p.freeMovementAbsence.sources,
      law('art. 10(7)'),
      src('SRC-493', 'C-244/13, paras. 36–38, 47 and operative part (1)'),
      src('SRC-494', 'ss. 2.2.2.1, 9.1–9.2 and n. 236'),
    ],
    ['PD-396'],
    L(
      `通常须连续 ${p.freeMovementYears.value} 年。除获认可的必要兵役外，先按合法居留起始日的周年累计离境，每年度最多 ${p.freeMovementAbsence.value.ordinaryMonths} 个月。需要例外时，可豁免一次不超过 ${p.freeMovementAbsence.value.justifiedMonths} 个连续月的获认可正当离境。普通家属路径需核对双方在葡萄牙的合资格居留期是否重叠，配偶可分址居住。`,
      `The ordinary period is ${p.freeMovementYears.value} continuous years. Exclude accepted compulsory military service, then count absences toward the ${p.freeMovementAbsence.value.ordinaryMonths}-month allowance for each year measured from the anniversary of lawful residence. If an exception is needed, one accepted justified absence of up to ${p.freeMovementAbsence.value.justifiedMonths} consecutive months can be excluded. For the ordinary family route, verify overlapping qualifying residence in Portugal. Spouses may live at different addresses.`,
    ),
  );
  const checks = [
    check(
      'F01',
      identity,
      '自由流动身份与合资格家属关系',
      'Free-movement status and qualifying family relationship',
      [
        law('arts. 1(2), 2(e), 3, 10(1)–(2)'),
        ...p.freeMovementDescendantAge.sources,
        src('SRC-484', 'Quem pode requerer'),
        src('SRC-494', 'ss. 2.2.2.3–2.2.2.4, pp13–15'),
      ],
      ['PD-396'],
      familyBasis && otherFamilyInScope
        ? L(
            '须核实主管机关依个人情形作出的居留准许。亲属关系证明单独无法确认资格。',
            'Verify the authority’s individual residence permission. Relationship evidence alone cannot establish eligibility.',
          )
        : L(
            `直系后代按首次取得派生居留权时的年龄核对。未满 ${p.freeMovementDescendantAge.value} 岁取得该权利，满龄后仍受覆盖；首次团聚时已满该年龄须核对受扶养事实。`,
            `Assess direct descendants at the start of their derived right of residence. Those who acquired it before age ${p.freeMovementDescendantAge.value} remain covered at that age. Those first joining at or above that age must establish dependency.`,
          ),
    ),
    ...(early
      ? [
          check(
            'F02-EARLY-CONTINUITY',
            worker
              ? worker.continuity
              : compare(e?.expulsionExecuted, (value) => !value),
            worker ? '触发日前的连续居留与出境' : '连续居留无已执行驱逐',
            worker
              ? 'Continuous residence and absences before the qualifying event'
              : 'Continuity without executed expulsion',
            worker
              ? [
                  law('arts. 10(4), (7), 11(1), (4), (6), pp5719–5720'),
                  src('SRC-494', 's. 9.2 and n. 236, pp45–46'),
                ]
              : [law('art. 10(7), p5719')],
            ['PD-396'],
          ),
        ]
      : waiting
        ? []
        : [ordinaryTime]),
    ...(basis === 'early-family'
      ? []
      : [
          check(
            'F03',
            historical,
            '申请前的自由流动合法居留基础',
            'Lawful free-movement residence before acquisition',
            [law('arts. 2(f), 3(2)–(3), 6–9, pp5717–5719')],
            otherFamilyInScope ? ['PD-396'] : ['PD-397'],
            L(
              '按居留期间的工作、学习、资源或家庭来源核对。非经济活动及学习的医保取决于互惠。',
              'Check work, study, resources or family status during the qualifying residence. Health insurance for inactive people and students depends on reciprocity.',
            ),
          ),
        ]),
    ...(basis === 'retained-family'
      ? [
          check(
            'F04',
            retainFamily(e, historical),
            '家庭变化后保留居留权',
            'Retained residence rights after a family event',
            [law('arts. 8–9, 13, pp5718–5720')],
            ['PD-396', 'PD-397'],
          ),
        ]
      : []),
    ...(basis === 'early-worker'
      ? [
          check(
            'F05',
            worker?.qualifies,
            '工作者提前取得永久权',
            'Early permanent residence for workers',
            e?.earlyWorker?.reason === 'retirement'
              ? [
                  ...p.workerEarlyResidence.sources,
                  src('SRC-495', 'C-32/19, paras. 38–39, 44'),
                ]
              : p.workerEarlyResidence.sources,
            ['PD-396', 'PD-397'],
            L(
              '请提供退休或永久失能停工日，或开始在另一成员国工作的日期，并核实截至当日适用的居留、工作和事件资格。',
              'Provide the date work ceased due to retirement or permanent incapacity, or the date work in another Member State began. Verify the applicable residence, work and event requirements as of that date.',
            ),
          ),
        ]
      : []),
    ...(basis === 'early-family'
      ? [
          check(
            'F06',
            earlyFamily(e),
            '与工作者同期居葡的家属提前取得永久权',
            'Early permanent residence for family residing in Portugal with the worker',
            p.workerFamilyResidenceYears.sources,
            ['PD-396'],
          ),
        ]
      : []),
  ];
  const acquisitionDate = eligibleOn ?? worker?.triggerOn;
  const acquired =
    acquisitionDate &&
    acquisitionDate <= at &&
    checks.every((c) => c.status === 'MET')
      ? acquisitionDate
      : undefined;
  const retained = acquired && retentionCheck(ctx, acquired, applicant);
  return pathway(
    id,
    title,
    [...checks, ...(retained ? [retained] : []), restrictions],
    {
      applicable: applicant !== 'other',
      timing:
        retained && retained.status === 'MET'
          ? { status: 'MET', earliestDate: acquired }
          : undefined,
      waits: waiting ? [{ check: ordinaryTime, until: eligibleOn }] : [],
      notes,
    },
  );
}
