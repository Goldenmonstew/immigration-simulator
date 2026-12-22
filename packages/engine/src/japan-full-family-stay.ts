import {
  japanFamilyStay2027_04,
  japanFamilyStayIntendedOptions,
  japanFamilyStaySponsorOptions,
} from '@uk-immigration/policy-data/japan';
import {
  assemblePathway,
  check,
  filingContext,
  full,
  ref,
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
  decisionOn?: IsoDate;
  decisionForFilingOn?: IsoDate;
  oldInternChange?: boolean;
  oldInternForFilingOn?: IsoDate;
  studentInstitution?: StudentInstitution;
  studentInstitutionOn?: IsoDate;
  studentInstitutionForIntended?: boolean;
  studentInstitutionCriteriaOn?: IsoDate;
  joiningFromAbroad?: boolean;
  joiningForFilingOn?: IsoDate;
}

const studentSponsor = japanFamilyStay2027_04.studentSponsor;
type StudentInstitution =
  | (typeof studentSponsor.value.institutions)[number]
  | (typeof studentSponsor.historical.institutions)[number];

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

export function japanFamilyStaySponsorFields(req: FamilyStayRequest) {
  if (!japanFamilyStaySelected(req)) return undefined;
  return req.familyStay?.simultaneousCoe === true
    ? ({ status: 'intendedStatus', on: 'intendedStatusOn' } as const)
    : ({ status: 'sponsorStatus', on: 'sponsorStatusOn' } as const);
}

export function japanFamilyStaySponsorOn(req: FamilyStayRequest) {
  const fields = japanFamilyStaySponsorFields(req);
  const date = japanFamilyStaySponsorDate(req);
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

export function japanFamilyStayPendingEvidence(req: FamilyStayRequest) {
  const window = japanFamilyStayPendingWindow(req);
  const evidence = req.familyStay;
  if (
    !window ||
    evidence?.pending === undefined ||
    evidence.pendingForFilingOn !== window.applicationDate
  )
    return undefined;
  const { pending, pendingOn, pendingForFilingOn } = evidence;
  if (pendingOn === window.simulationDate)
    return { pending, pendingOn, pendingForFilingOn };
  if (pending === false && decisionInWindow(req) !== undefined)
    return { pending, pendingForFilingOn };
}

export function japanFamilyStayPendingOn(req: FamilyStayRequest) {
  return japanFamilyStayPendingEvidence(req)?.pending;
}

export function japanFamilyStayAsksDecision(req: FamilyStayRequest) {
  return (
    japanFamilyStayPendingOn(req) === false || asksStudentCourseDecision(req)
  );
}

function recordedDecision(req: FamilyStayRequest) {
  const evidence = req.familyStay;
  return evidence?.decisionForFilingOn === req.applicationDate
    ? evidence?.decisionOn
    : undefined;
}

export function japanFamilyStayDecisionOn(req: FamilyStayRequest) {
  return japanFamilyStayAsksDecision(req) ? recordedDecision(req) : undefined;
}

function decisionInWindow(req: FamilyStayRequest) {
  const date = recordedDecision(req);
  return date &&
    req.applicationDate &&
    date >= req.applicationDate &&
    date <= req.simulationDate
    ? date
    : undefined;
}

export function japanFamilyStayValidDecision(req: FamilyStayRequest) {
  return japanFamilyStayAsksDecision(req) ? decisionInWindow(req) : undefined;
}

export function japanFamilyStayAsksOldIntern(req: FamilyStayRequest) {
  const decision = transitionDecision(req);
  return (
    req.familyStay?.simultaneousCoe !== true &&
    (japanFamilyStayPendingOn(req) === true ||
      (decision !== undefined &&
        decision >= japanFamilyStay2027_04.effectiveFrom.value))
  );
}

export function japanFamilyStayOldIntern(req: FamilyStayRequest) {
  return japanFamilyStayAsksOldIntern(req) &&
    req.familyStay?.oldInternForFilingOn === req.applicationDate
    ? req.familyStay?.oldInternChange
    : undefined;
}

function transitionDecision(req: FamilyStayRequest) {
  return japanFamilyStayPendingOn(req) === false
    ? decisionInWindow(req)
    : undefined;
}

function assessmentDecision(req: FamilyStayRequest) {
  const decision = transitionDecision(req);
  return decision &&
    (decision < japanFamilyStay2027_04.effectiveFrom.value ||
      japanFamilyStayOldIntern(req) === true)
    ? decision
    : undefined;
}

export function japanFamilyStaySponsorDate(req: FamilyStayRequest) {
  const filingDate = req.applicationDate ?? req.simulationDate;
  // SRC-673 §2 (PDF p3): the proposed status belongs to the joint filing.
  return japanFamilyStaySponsorFields(req)?.status === 'intendedStatus'
    ? filingDate
    : (assessmentDecision(req) ?? filingDate);
}

export function japanFamilyStayAsksInstitution(req: FamilyStayRequest) {
  return (
    japanFamilyStaySponsorOn(req) === studentSponsor.value.status &&
    japanFamilyStayStudentCriteria(req) !== undefined
  );
}

export function japanFamilyStayStudentCriteriaDate(req: FamilyStayRequest) {
  return (
    assessmentDecision(req) ??
    studentCourseDecision(req) ??
    req.applicationDate ??
    req.simulationDate
  );
}

function studentCriteriaOn(date: IsoDate) {
  return studentSponsor.versions.find(({ from }) => date >= from);
}

function asksStudentCourseDecision(req: FamilyStayRequest) {
  return (
    !japanFamilyStayPendingWindow(req) &&
    req.applicationDate !== undefined &&
    japanFamilyStaySponsorOn(req) === studentSponsor.value.status &&
    studentCriteriaOn(req.applicationDate) !==
      studentCriteriaOn(req.simulationDate)
  );
}

function studentCourseDecision(req: FamilyStayRequest) {
  return asksStudentCourseDecision(req)
    ? decisionInWindow(req)
    : japanFamilyStayJointCourseDecision(req);
}

export function japanFamilyStayJointCourseDecision(req: FamilyStayRequest) {
  const { applicationDate } = req;
  const decision = transitionDecision(req);
  // SRC-742/760: commencement does not change the Student course provisions
  // or preserve the filing-date criteria for joint Dependent COE applications.
  return applicationDate &&
    req.familyStay?.simultaneousCoe === true &&
    japanFamilyStaySponsorOn(req) === studentSponsor.value.status &&
    decision !== undefined &&
    decision >= japanFamilyStay2027_04.effectiveFrom.value &&
    studentCriteriaOn(applicationDate) !== studentCriteriaOn(decision)
    ? decision
    : undefined;
}

export function japanFamilyStayStudentCriteria(req: FamilyStayRequest) {
  return studentCriteriaOn(japanFamilyStayStudentCriteriaDate(req));
}

export function japanFamilyStayInstitutionOptions(req: FamilyStayRequest) {
  const criteria = japanFamilyStayStudentCriteria(req);
  return criteria?.historical
    ? [
        ...studentSponsor.value.institutions,
        ...studentSponsor.historical.institutions,
      ]
    : studentSponsor.value.institutions;
}

export function japanFamilyStayInstitution(req: FamilyStayRequest) {
  if (!japanFamilyStayAsksInstitution(req)) return undefined;
  const evidence = japanFamilyStayInstitutionEvidence(req);
  return evidence &&
    !japanFamilyStayNeedsInstitutionReconfirmation(req) &&
    japanFamilyStayInstitutionOptions(req).some(
      (option) => option === evidence.studentInstitution,
    )
    ? evidence.studentInstitution
    : undefined;
}

export function japanFamilyStayInstitutionEvidence(req: FamilyStayRequest) {
  const evidence = req.familyStay;
  return japanFamilyStaySponsorOn(req) === studentSponsor.value.status &&
    evidence?.studentInstitutionOn === japanFamilyStaySponsorDate(req) &&
    evidence.studentInstitutionForIntended ===
      (japanFamilyStaySponsorFields(req)?.status === 'intendedStatus')
    ? evidence
    : undefined;
}

export function japanFamilyStayInstitutionCriteriaBinding(
  req: FamilyStayRequest,
  institution: StudentInstitution | undefined,
) {
  return (institution !== undefined &&
    japanFamilyStayJointCourseDecision(req) !== undefined) ||
    studentSponsor.versionedCourseOptions.some(
      (option) => option === institution,
    )
    ? japanFamilyStayStudentCriteriaDate(req)
    : undefined;
}

export function japanFamilyStayNeedsInstitutionReconfirmation(
  req: FamilyStayRequest,
) {
  const evidence = japanFamilyStayInstitutionEvidence(req);
  if (evidence?.studentInstitution === undefined) return false;
  // Unversioned answers previously used the filing date in these scenarios.
  const confirmedOn =
    evidence.studentInstitutionCriteriaOn ??
    (studentCourseDecision(req) &&
    japanFamilyStayInstitutionCriteriaBinding(
      req,
      evidence.studentInstitution,
    ) !== undefined
      ? req.applicationDate
      : undefined);
  return (
    confirmedOn !== undefined &&
    studentCriteriaOn(confirmedOn) !== japanFamilyStayStudentCriteria(req)
  );
}

function studentInstitutionExcludedForEntry(
  criteria: ReturnType<typeof japanFamilyStayStudentCriteria>,
  institution?: StudentInstitution,
) {
  if (criteria === undefined) return false;
  const { excludedForEntry } = criteria.historical
    ? studentSponsor.historical
    : studentSponsor.value;
  return excludedForEntry.some((excluded) => excluded === institution);
}

export function japanFamilyStayAsksJoining(req: FamilyStayRequest) {
  return (
    studentInstitutionExcludedForEntry(
      japanFamilyStayStudentCriteria(req),
      japanFamilyStayInstitution(req),
    ) &&
    req.familyStay?.simultaneousCoe !== true &&
    japanFamilyStayOldIntern(req) !== true
  );
}

export function japanFamilyStayJoining(req: FamilyStayRequest) {
  return japanFamilyStayAsksJoining(req) &&
    req.familyStay?.joiningForFilingOn ===
      (req.applicationDate ?? req.simulationDate)
    ? req.familyStay?.joiningFromAbroad
    : undefined;
}

export function assessJapanFamilyStay(req: JpFullContext & FamilyStayRequest) {
  const { date: filingDate, L } = filingContext(req);
  const sponsorDate = japanFamilyStaySponsorDate(req);
  const decision = assessmentDecision(req);
  const ruleDate = decision ?? filingDate;
  const oldIntern = japanFamilyStayOldIntern(req) === true;
  const {
    effectiveFrom,
    sponsorScope,
    simultaneousCoeSource,
    oldInternChangeSource,
  } = japanFamilyStay2027_04;
  const { qualifyingOptions, excludedBefore, excludedFrom, introducedFrom } =
    sponsorScope.value;
  const amended = !oldIntern && ruleDate >= effectiveFrom.value;
  const simultaneous =
    japanFamilyStaySponsorFields(req)?.status === 'intendedStatus';
  const sponsor = japanFamilyStaySponsorOn(req);
  const student = sponsor === studentSponsor.value.status;
  const institution = japanFamilyStayInstitution(req);
  const criteria = japanFamilyStayStudentCriteria(req);
  const formerStudentCriteria = criteria?.historical;
  const courseDecision = studentCourseDecision(req);
  const jointCourseDecision = japanFamilyStayJointCourseDecision(req);
  const excludedInstitution = studentInstitutionExcludedForEntry(
    criteria,
    institution,
  );
  const outsideLandingCriteria =
    institution === 'otherExcludedEducationInstitution';
  const unclassifiedInstitution =
    institution === undefined ||
    criteria === undefined ||
    (formerStudentCriteria && institution === 'japaneseLanguageInstitution');
  const joining = simultaneous
    ? true
    : oldIntern
      ? false
      : japanFamilyStayJoining(req);
  const newStatus = introducedFrom.some((status) => status === sponsor);
  const notYetAvailable = newStatus && ruleDate < effectiveFrom.value;
  const newStatusUnderFormerRules = oldIntern && newStatus && !notYetAvailable;
  const excluded =
    notYetAvailable ||
    sponsor === 'familyStayNoQualifyingStatus' ||
    sponsor === 'familyStayOtherExcluded' ||
    (amended ? excludedFrom : excludedBefore).some(
      (status) => status === sponsor,
    );
  const allowed = student
    ? unclassifiedInstitution || (excludedInstitution && joining !== true)
      ? undefined
      : !excludedInstitution
    : excluded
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
  if (student) {
    let restriction = '';
    if (formerStudentCriteria)
      restriction = L(
        '旧上陆基准省令的家族滞在条款，要求留学担保人的课程属于当时「留学」第1号イ或ロ。',
        'Under the former landing criteria ordinance, a Student sponsor’s course had to fall within the then-applicable Student item 1(イ) or (ロ).',
      );
    else if (criteria)
      restriction = outsideLandingCriteria
        ? L(
            '家族滞在的上陆基准仅接受属于「留学」第1号イ或ロ的担保人。已确认该机构或课程不在该范围内。',
            'The landing criteria for Dependent status only accept Student sponsors within item 1(イ) or (ロ). The declared institution or course falls outside those categories.',
          )
        : L(
            '入管庁 Q41 说明，日本語教育機関的留学生，无论学校类别，均不能通过家族滞在办理家属赴日。',
            'ISA Q41 states that students at Japanese-language education institutions cannot bring family to Japan under Dependent status, regardless of school type.',
          );

    let courseNote = '';
    if (criteria === undefined)
      courseNote = L(
        '该日适用的历史省令版本尚未核实。',
        'The historical ordinance in force on this date has not been verified.',
      );
    else if (institution === undefined)
      courseNote = jointCourseDecision
        ? L(
            '请按该版省令确认课程是否属于「留学」第1号イ或ロ。',
            'Confirm under that version whether the course falls within Student item 1(イ) or (ロ).',
          )
        : L(
            '请确认留学担保人就读或拟就读的机构类别。',
            'Confirm the type of institution the Student sponsor attends or intends to attend.',
          );
    else if (
      formerStudentCriteria &&
      institution === 'japaneseLanguageInstitution'
    )
      courseNote = L(
        '请按担保人所读课程确认旧条文中的类别。仅凭日本語教育機関这一名称无法归类。',
        'Confirm the sponsor’s course category under the former provision. The Japanese-language institution label alone does not establish that category.',
      );
    else if (!excludedInstitution)
      courseNote = L(
        '已确认所填课程属于当时适用的担保范围。',
        'The declared course was within the applicable sponsor scope.',
      );
    else if (joining === false) {
      const entryScope =
        formerStudentCriteria || outsideLandingCriteria
          ? L(
              '这项上陆基准适用于赴日情形。',
              'The landing criteria apply to entry to Japan.',
            )
          : L('Q41 说明赴日情形。', 'Q41 addresses bringing family to Japan.');
      courseNote = L(
        `${entryScope}已确认家属并非从境外申请，境内申请的处理须个案确认。`,
        `${entryScope} The dependent is applying in Japan, so confirm how the authority treats the individual case.`,
      );
    } else if (joining === undefined)
      courseNote = L(
        '请确认家属是否为赴日申请。',
        'Confirm whether the dependent is applying to come to Japan.',
      );
    evidenceNote = [
      courseDecision &&
        L(
          `课程分类按处分日 ${courseDecision} 生效的上陆基准省令核对。`,
          `The course classification is checked under the landing criteria in force on the decision date, ${courseDecision}.`,
        ),
      restriction,
      courseNote,
    ]
      .filter(Boolean)
      .join(' ');
  } else if (newStatusUnderFormerRules)
    evidenceNote = L(
      '附則第8条第2項第1号保留旧例。条文没有明确以施行后才设立的担保资格如何按旧例评估。',
      'Supplementary Article 8(2)(i) preserves the former rules. It does not specify how those rules treat a sponsor status introduced at commencement.',
    );
  else if (simultaneous && allowed === undefined)
    evidenceNote = L(
      `请确认本次同时申请中担保人在 ${sponsorDate} 拟申请的在留资格。`,
      `Confirm the status of residence the sponsor is applying for in the simultaneous COE application on ${sponsorDate}.`,
    );
  else if (allowed === undefined)
    evidenceNote = L(
      `请确认担保人在 ${sponsorDate} 当天实际持有的在留资格。`,
      `Confirm the status of residence held by the sponsor on ${sponsorDate}.`,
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
  const historicalSource = studentSponsor.historical.sourceUpdate;
  const courseSource = jointCourseDecision
    ? studentSponsor.jointCourseDecisionSource
    : criteria?.historical &&
        japanFamilyStayStudentCriteriaDate(req) >= historicalSource.from
      ? historicalSource.source
      : criteria?.source;
  const checks = [
    check(
      'jp.family-stay.sponsor-status',
      simultaneous
        ? L(
            '同时申请 COE 时，担保人拟取得的资格属于法定范围',
            'Proposed sponsor status for simultaneous COE applications falls within the statutory scope',
          )
        : decision
          ? L(
              '处分日的担保资格符合适用范围',
              'Sponsor’s status on the decision date falls within the applicable scope',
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
        ...(oldIntern ? [oldInternChangeSource] : []),
        ...(student && courseSource
          ? formerStudentCriteria || outsideLandingCriteria
            ? [courseSource]
            : [
                studentSponsor.sources[0],
                courseDecision ||
                decision ||
                institution === 'otherEducationInstitution'
                  ? courseSource
                  : studentSponsor.sources[1],
              ]
          : []),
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
      [student ? 'PD-567' : newStatusUnderFormerRules ? 'PD-566' : 'PD-540'],
    ),
  ];
  const window = japanFamilyStayPendingWindow(req);
  const pending = japanFamilyStayPendingOn(req);
  const enteredDecision = transitionDecision(req);
  const resolved = oldIntern || decision !== undefined;
  if (window)
    checks.push(
      check(
        'jp.family-stay.pending-transition',
        L(
          '施行前递交申请的处分适用规则',
          'Rules governing decisions on applications filed before commencement',
        ),
        resolved ? true : undefined,
        [
          sponsorScope.sources[2],
          ...effectiveFrom.sources,
          ...(oldIntern ? [oldInternChangeSource] : []),
        ],
        oldIntern
          ? L(
              '家属申请人本人持旧技能実習资格在日本居留，施行前申请变更为家族滞在，且施行时尚未处分。附則第8条第2項第1号规定按旧例处分。',
              'The dependent was residing in Japan under former Technical Intern Training status and applied to change to Dependent status before commencement. The application was undecided at commencement, so Supplementary Article 8(2)(i) preserves the former rules.',
            )
          : decision
            ? L(
                `申请已于施行前的 ${decision} 获处分，按处分日适用的条文核对担保资格。`,
                `The application was decided before commencement on ${decision}. Sponsor status is assessed under the provision in force on that date.`,
              )
            : enteredDecision
              ? L(
                  `申请于 ${enteredDecision} 获处分，当天修法已施行。附则没有明确此类个案的处分适用规则，须核对主管机关的处理依据。`,
                  `The application was decided on or after commencement, on ${enteredDecision}. The transitional provisions do not specify which rules govern this case. Confirm the basis used by the authority.`,
                )
              : pending === false
                ? L(
                    `请提供 ${window.applicationDate} 递交后至模拟日 ${window.simulationDate} 之间的处分日期，以判定申请是否跨施行日在审。`,
                    `Enter the decision date between filing on ${window.applicationDate} and the simulation date ${window.simulationDate} to determine whether the application was pending at commencement.`,
                  )
                : pending === true
                  ? L(
                      `申请于 ${window.applicationDate} 递交，至 ${window.simulationDate} 仍在审。过渡条款没有明确这类申请在施行后按哪一套规则作出处分，须个案确认。`,
                      `The application was filed on ${window.applicationDate} and was still pending on ${window.simulationDate}. The transitional provisions do not specify which rules govern a decision on this application after commencement. Confirm the rules for the individual case.`,
                    )
                  : L(
                      `请确认 ${window.applicationDate} 递交的申请在 ${window.simulationDate} 是否仍在审。若仍在审，须确认施行后处分适用的规则。`,
                      `Confirm whether the application filed on ${window.applicationDate} was still pending on ${window.simulationDate}. If it was, confirm which rules govern the decision after commencement.`,
                    ),
        [
          jointCourseDecision
            ? 'PD-605'
            : pending === false && !enteredDecision
              ? 'PD-565'
              : 'PD-540',
        ],
      ),
    );
  const documentsFrom = full.filingDocuments.value.from;
  if (filingDate >= documentsFrom)
    checks.push(
      check(
        'jp.family-stay.documents',
        L('申请文件', 'Application documents'),
        true,
        [
          ref('SRC-849', '別表第三・別表第三の七「家族滞在」'),
          ...full.filingDocuments.sources,
          ref('SRC-850', '第2号・第9号 (p1–2)'),
        ],
        L(
          `${documentsFrom} 起递交的 COE、资格变更、资格取得和在留期间更新申请，家属本人和担保人都要交年间收入、课税与纳税、社保加入和缴费的文件。此前只列担保人的职业与收入。社保只指日本的社会保险。入管认为可以省略的除外，具体证明看入管厅的清单。`,
          `For COE, change of status, acquisition and renewal applications filed from ${documentsFrom}, both the dependent and the sponsor submit documents on annual income, tax assessment and payment, and social insurance enrolment and contributions. Earlier applications list only the sponsor’s occupation and income. Social insurance means Japanese schemes. The office may accept that documents are omitted, and the ISA checklist names the certificates.`,
        ),
        [],
        'information',
      ),
    );
  const pathway = assemblePathway(
    'jp.family-stay',
    L('家族滞在 · 担保人在留资格', 'Dependent (家族滞在) · sponsor’s status'),
    undefined,
    // The sponsor check remains visible while the governing rules are unresolved.
    window && !resolved
      ? [{ ...checks[0], kind: 'information' }, checks[1]]
      : checks,
    L,
  );
  pathway.checks = checks;
  pathway.summary +=
    ' ' +
    (oldIntern
      ? L(
          `此路径按施行前规则核对 ${sponsorDate} 的担保资格。`,
          `This pathway checks the sponsor’s status on ${sponsorDate} under the former rules.`,
        )
      : decision
        ? simultaneous
          ? L(
              `此路径按处分日 ${decision} 生效的条文核对同时申请 COE 时拟取得的担保资格。`,
              `This pathway checks the proposed sponsor status for the simultaneous COE applications under the provision in force on ${decision}.`,
            )
          : L(
              `此路径按处分日 ${decision} 的条文与担保资格核对。`,
              `This pathway checks the sponsor’s status and provision in force on the decision date, ${decision}.`,
            )
        : jointCourseDecision
          ? L(
              `同时申请 COE 的留学课程按处分日 ${jointCourseDecision} 的上陆基准核对。整体处分的过渡依据仍需向主管机关确认。`,
              `The Student course for the simultaneous COE applications is checked against the landing criteria on the decision date, ${jointCourseDecision}. Confirm the transitional basis for the decision with the authority.`,
            )
          : simultaneous
            ? L(
                `担保人与家属同时申请 COE 时，按 ${ruleDate} 生效的条文核对拟取得的担保资格。`,
                `For simultaneous COE applications, the proposed sponsor status is checked under the provision in force on ${ruleDate}.`,
              )
            : L(
                `受扶养配偶或子女的担保人在留资格按 ${ruleDate} 当天生效的条文核对。`,
                `The sponsor’s status for a dependent spouse or child is checked under the provision in force on ${ruleDate}.`,
              ));
  return pathway;
}
