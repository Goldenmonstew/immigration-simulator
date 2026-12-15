import type { SourceRef } from '@uk-immigration/policy-data';
import { japanRevocation2027_04 } from '@uk-immigration/policy-data/japan';
import {
  assemblePathway,
  check,
  filingContext,
  full,
  guideline,
  inapplicable,
  old,
  ref,
} from './japan-full-shared';
import type {
  JpFullCheck,
  JpFullContext,
  JpFullPathway,
  JpText,
} from './japan-full-shared';
import type { assessJapanPr, JpPrCommonEvidence } from './japan-full-pr';
import { japanRevocationEvidenceKeys } from './japan-full-pr';
import { textFor } from './rule';

type ReformDates = Pick<JpFullContext, 'simulationDate' | 'applicationDate'>;

// The current-law column keeps its pathway; this column works on a copy.
// The copy is written out because JavaScriptCore has no structuredClone.
function copyPlain<T>(value: T): T {
  if (Array.isArray(value)) return value.map(copyPlain) as T;
  if (typeof value === 'object' && value !== null)
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, copyPlain(item)]),
    ) as T;
  return value;
}
type ReformAnswerKey = (typeof japanRevocationEvidenceKeys)[number];

// Act No. 60 of 2024, Immigration Control Act art. 22-4(1)(viii) and (ix)
// and art. 22-6 (SRC-441, SRC-555). Operation follows SRC-630 and SRC-631.
const rv = japanRevocation2027_04.values;
const from = rv.effectiveFrom.value;
const law = (locator: string) => ref('SRC-441', locator);
const guide = (locator: string) =>
  ref('SRC-630', locator, 'https://www.moj.go.jp/isa/content/001416944.pdf');
const qa = (locator: string) =>
  ref(
    'SRC-631',
    locator,
    'https://www.moj.go.jp/isa/immigration/faq/kanri_qa_00003.html',
  );

const conversionStatus = {
  teijusha: ['定住者', 'Long-Term Resident'],
} as const;
type Kind = JpFullCheck['kind'];
type RevocationExclusion = {
  reason: readonly [string, string];
  sources: readonly SourceRef[];
  filingAlsoExcluded?: true;
};

export function japanRevocationExclusion(
  e: Pick<
    JpPrCommonEvidence,
    'japaneseCitizen' | 'status' | 'protectionRecognition'
  >,
): RevocationExclusion | undefined {
  if (e.japaneseCitizen === true)
    return {
      reason: [
        '已具有日本国籍，入管法的在留管理不适用。',
        'Japanese nationals are outside residence management under the Immigration Control Act.',
      ],
      sources: [qa('Q1')],
      filingAlsoExcluded: true,
    };
  if (
    (rv.notCoveredStatuses.value as readonly string[]).includes(
      e.status?.kind ?? '',
    )
  )
    return {
      reason: [
        '特別永住者不是本制度的对象。',
        'Special permanent residents are outside this scheme.',
      ],
      sources: rv.notCoveredStatuses.sources,
    };
  if (
    (rv.excludedRecognitions.value as readonly string[]).includes(
      e.protectionRecognition ?? '',
    )
  )
    return {
      reason: [
        '持难民认定或补完的保护认定者不适用第22条の4第1項的取消。',
        'Revocation under Article 22-4(1) does not apply to recognised refugees or persons granted complementary protection.',
      ],
      sources: rv.excludedRecognitions.sources,
    };
}

export function japanRevocationEvidenceDay({
  simulationDate,
  applicationDate,
}: ReformDates): string {
  return applicationDate && applicationDate < simulationDate
    ? applicationDate
    : simulationDate;
}

function noItem9Ground(e: JpPrCommonEvidence): boolean | undefined {
  const { criminalHistory, listedOffenceSentence } = e;
  if (criminalHistory === undefined || criminalHistory === 'other')
    return undefined;
  if (criminalHistory !== 'custody') return true;
  if (
    listedOffenceSentence === undefined ||
    listedOffenceSentence === 'while-permanent-before-reform'
  )
    return undefined;
  if (listedOffenceSentence === 'while-permanent-from-reform')
    return e.status?.kind === 'permanent' ? false : undefined;
  return true;
}

function isNoGroundAnswer(e: JpPrCommonEvidence, key: ReformAnswerKey) {
  switch (key) {
    case 'criminalHistory':
    case 'listedOffenceSentence':
      return noItem9Ground(e) === true;
    case 'revocationDuties':
      return e.revocationDuties === 'no-applicable-breach';
    case 'otherPublicChargeIssues':
      return e.otherPublicChargeIssues === 'none';
    case 'unpaidReason':
      return e.unpaidReason !== 'no-intent-to-pay';
  }
}

function legacyHistoricalEvidenceDay(
  e: JpPrCommonEvidence,
  key: ReformAnswerKey,
  assessedOn: string,
  observedOn: string,
) {
  // Older answers can sometimes be dated by the commencement or the grant.
  const holder = e.status?.kind === 'permanent';
  switch (key) {
    case 'revocationDuties':
      return observedOn >= from && e.revocationDuties === 'ended-before-reform'
        ? from
        : undefined;
    case 'listedOffenceSentence':
      return observedOn >= from &&
        e.listedOffenceSentence === 'while-permanent-before-reform'
        ? from
        : undefined;
    case 'unpaidReason':
      return holder &&
        e.unpaidReason === 'resolved-before-permanent' &&
        assessedOn === observedOn
        ? observedOn
        : undefined;
  }
}

export function japanRevocationAnswersAsOf(
  e: JpPrCommonEvidence,
  datesAtAssessment: ReformDates,
): JpPrCommonEvidence {
  const { simulationDate, applicationDate } = datesAtAssessment;
  const assessedOn = applicationDate ?? simulationDate;
  const observedOn = japanRevocationEvidenceDay(datesAtAssessment);
  if (!assessedOn || !observedOn) return e;
  const legacyEvidenceOn = e.revocationLegacySimulationDate ?? simulationDate;
  const answers = { ...e };
  // For custody, the follow-up supplies the facts and date for item 9.
  const unusedConvictionKey =
    e.criminalHistory === 'custody'
      ? 'criminalHistory'
      : 'listedOffenceSentence';
  for (const key of japanRevocationEvidenceKeys) {
    if (e[key] === undefined || key === unusedConvictionKey) continue;
    const noGround = isNoGroundAnswer(e, key);
    let date = e.revocationEvidenceOn?.[key];
    if (date === undefined) {
      // An undated negative answer establishes coverage only on the original day.
      if (
        noGround
          ? assessedOn === legacyEvidenceOn
          : legacyEvidenceOn <= observedOn
      )
        date = legacyEvidenceOn;
      else if (assessedOn < legacyEvidenceOn)
        date = legacyHistoricalEvidenceDay(e, key, assessedOn, observedOn);
    }
    const postCommencement =
      (key === 'revocationDuties' &&
        e.revocationDuties === 'confirmed-from-reform') ||
      (key === 'listedOffenceSentence' &&
        e.listedOffenceSentence === 'while-permanent-from-reform');
    if (
      date === undefined ||
      (noGround
        ? assessedOn > date || date > simulationDate
        : date > observedOn || (postCommencement && date < from))
    )
      answers[key] = undefined;
  }
  return answers;
}

function grounds(e: JpPrCommonEvidence, L: JpText, kind: Kind) {
  const holder = e.status?.kind === 'permanent';
  const duties = !holder
    ? undefined
    : e.revocationDuties === 'no-applicable-breach'
      ? true
      : e.revocationDuties === 'confirmed-from-reform'
        ? false
        : undefined;
  const pastDuties = holder && e.revocationDuties === 'ended-before-reform';
  const payments = [e.tax, e.pension, e.publicHealthInsurance];
  const arrears = payments.some(
    (answer) => answer === 'unpaid' || answer === 'late-paid',
  );
  const reason = e.unpaidReason;
  const charges =
    holder &&
    e.otherPublicChargeIssues === 'none' &&
    payments.every((answer) => answer !== undefined) &&
    (!arrears ||
      reason === 'resolved-before-permanent' ||
      (rv.notIntentionalReasons.value as readonly string[]).includes(
        reason ?? '',
      ))
      ? true
      : undefined;

  const history = e.criminalHistory;
  const sentence = e.listedOffenceSentence;
  const conviction = noItem9Ground(e);

  const prospective = L(
    '这项事由核对持永住期间的事实。申请阶段的记录不能确定获批后的情况（PD-505）。',
    'This ground concerns facts during permanent residence. Records from the application stage cannot establish what happens after a grant (PD-505).',
  );
  const carryAge = rv.residenceCardCarryAge.value;
  return [
    check(
      'jp.pr.revocation-duties',
      L(
        '遵守入管法规定的义务（第8号）',
        'Duties under the Immigration Control Act (item 8)',
      ),
      duties,
      [
        law('第22条の4第1項第8号、附則第25条'),
        law('第23条第1–3項、第5項'),
        guide('第2の1 (p3–p5)'),
        qa('Q8、Q17'),
      ],
      L(
        `第8号涵盖由罚则担保、且不属于退去强制事由的义务，排除第11、12号已有的住居地申报。例子包括在留卡更新、再交付、证件携带与提示，以及在留卡伪变造、藏匿不法入国者等行为的未遂。在留卡可按第23条替代携带护照，未满 ${carryAge} 岁免予携带；提示义务另行核对。病气、灾害等正当理由可排除违反，一次失念或不注意也不设想仅凭该次取消。`,
        `Item 8 covers duties backed by penalties that are not grounds for deportation, excluding the address notifications covered by items 11 and 12. Examples include renewing and replacing residence cards, carrying and presenting documents, attempted residence card forgery and attempted concealment of an unlawful entrant. Under Article 23, carrying a residence card can replace carrying a passport, and persons under ${carryAge} are exempt from carrying either. The duty to present documents is separate. A justified reason such as illness or disaster can excuse a failure. The guidance does not envisage revocation based on a single oversight alone.`,
      ) +
        ' ' +
        (!holder
          ? prospective
          : pastDuties
            ? L(
                '施行前已经结束的义务违反如何处理，原文未说明（PD-502）。',
                'The sources do not specify how to treat a breach that ended before commencement (PD-502).',
              )
            : duties === undefined
              ? L(
                  '需核对截至评估日、持永住期间的适用义务、正当理由和发生时间（PD-503）。旧问卷的在留卡答案不足以作此判断。',
                  'Confirm the applicable duties, any justified reason and the timing during permanent residence as of the assessment date (PD-503). The original residence card answer does not establish these facts.',
                )
              : ''),
      [!holder ? 'PD-505' : pastDuties ? 'PD-502' : 'PD-503'],
      kind,
    ),
    check(
      'jp.pr.revocation-public-charges',
      L(
        '没有故意不缴公租公課（第8号）',
        'No intentional non-payment of taxes and social insurance (item 8)',
      ),
      charges,
      [
        law('第22条の4第1項第8号、附則第25条'),
        guide('第2の2 (p5–p7)，注2 (p6)'),
        qa('Q9、Q10、Q17'),
      ],
      L(
        `公租公課包括各项租税、公的医保和年金等。手续费、罚金与交通反则金不包含在内。范围还包括明知应申报却不申报而未缴，以及本人实质参与经营或管理的法人故意不缴。入管结合本人是否知悉义务、支付意愿、收入资产、滞纳次数、金额、期间、经过与应对判断，无统一金额门槛。一次未回应督促不足以认定故意，事后补缴或被扣押也不必然排除。无归责性的困难、按约分期或缓缴、接受准生活保护措施，以及工资已扣缴而雇主未缴，都是指南列出的非故意例子。取得永住后至 ${from} 前确属故意不缴、于施行后判明的也可能构成事由，判断时还要考虑之后的缴费情况。`,
        `Public charges include taxes and public health and pension contributions. Fees, fines and traffic penalties are outside that scope. Public charges also cover non-payment through knowingly failing to make a required filing and intentional non-payment by a company the person effectively runs or manages. Immigration considers knowledge of the obligation, willingness to pay, means, the frequency, amount, duration and history of arrears and the person's response, with no fixed amount. Missing one reminder does not establish intent. Later payment or recovery by seizure does not necessarily rule it out. The guidance gives hardship without fault, a kept instalment or deferral plan, measures equivalent to livelihood protection, and deductions withheld but not paid over by an employer as examples of non-intentional non-payment. Intentional non-payment during permanent residence before ${from} can count if discovered after commencement, with later payments also taken into account.`,
      ) +
        ' ' +
        (!holder
          ? prospective
          : charges === undefined
            ? L(
                '现有答案不足以排除或认定持永住期间的故意不缴，请核对截至评估日的缴费范围、欠缴经过或主管机关的认定（PD-504）。',
                'The answers cannot rule out or establish intentional non-payment during permanent residence. Confirm the obligations covered, the circumstances of any arrears or the authority’s finding as of the assessment date (PD-504).',
              )
            : ''),
      [holder ? 'PD-504' : 'PD-505'],
      kind,
    ),
    check(
      'jp.pr.revocation-conviction',
      L(
        '持永住期间没有因第9号所列罪名被判拘禁刑',
        'No custodial sentence for an item 9 offence while a permanent resident',
      ),
      conviction,
      [
        law('第22条の4第1項第9号'),
        guide('第2の3 (p7)、第4の2(3) (p11)'),
        qa('Q11'),
      ],
      L(
        `所列罪名均为故意犯，如住居侵入、文书与有价证券伪造、赌博、杀人、伤害、逮捕监禁、略取诱拐、盗窃强盗、诈欺恐喝、盗品、危险驾驶致死伤等。拘禁刑不论刑期，缓刑也算，含旧法的懲役、禁錮；罚金、过失交通事故与道路交通法违反不在此列。取得永住前的刑罚在永住审查的品格一项考虑。`,
        `The listed offences are all intentional, such as trespass, forgery, gambling, homicide, bodily injury, unlawful confinement, abduction, theft and robbery, fraud and extortion, stolen goods and dangerous driving causing death or injury. Any custodial sentence counts, including a suspended one and the former penal servitude or imprisonment. Fines, negligent traffic accidents and Road Traffic Act offences do not count. Sentences before permanent residence are weighed under good conduct in the application.`,
      ) +
        (conviction !== undefined
          ? holder
            ? ''
            : L(
                ' 当前已知记录未显示第9号事由。获批后按届时持永住期间的事实判断。',
                ' The currently known record shows no item 9 ground. After a grant, the assessment depends on the facts during permanent residence at that time.',
              )
          : sentence === 'while-permanent-before-reform' &&
              history === 'custody'
            ? L(
                ` ${from} 前已判处的拘禁刑是否该当未写明（PD-500）。`,
                ` Whether a sentence imposed before ${from} counts is not stated (PD-500).`,
              )
            : L(
                ' 需确认截至评估日的刑罚种类、罪名、判处日期与当时是否持永住（PD-506）。',
                ' Confirm the sentence, offence, date and permanent residence status at the time, as of the assessment date (PD-506).',
              )),
      [
        history === 'custody' && sentence === 'while-permanent-before-reform'
          ? 'PD-500'
          : 'PD-506',
      ],
      kind,
    ),
  ];
}

function revocationChecks(
  e: JpPrCommonEvidence,
  L: JpText,
  kind: Kind,
  exclusion: RevocationExclusion | undefined,
  retentionDate?: string,
): JpFullCheck[] {
  const outside = exclusion
    ? L(...exclusion.reason)
    : retentionDate && retentionDate < from
      ? L(
          `评估日为 ${retentionDate}，早于 ${from} 的施行日。`,
          `The assessment date, ${retentionDate}, is before commencement on ${from}.`,
        )
      : undefined;

  const checks = grounds(e, L, kind);
  const found = checks.some((c) => c.status === 'NOT_MET');
  const pending = checks.flatMap((c) => c.pendingDetails ?? []);
  const [zh, en] = conversionStatus[rv.usualConversionStatus.value];
  const outcome = check(
    'jp.pr.revocation-outcome',
    L('职权变更或取消（第22条の6）', 'Conversion or revocation (Article 22-6)'),
    undefined,
    [
      ...rv.usualConversionStatus.sources,
      law('附則第25条'),
      guide('第4の2–3 (p10–p11)'),
      qa('Q14、Q17'),
    ],
    (found
      ? L(
          '已识别到一项事由，法务大臣是否拟取消、最终处分及变更后的在留期间仍需个案认定（PD-501）。',
          'A ground has been identified. Whether the Minister proposes revocation, the final decision and any new period of stay require a case-specific determination (PD-501).',
        )
      : L(
          '至少一项取消事由仍待确认，目前无法判断第22条の6是否适用。',
          'At least one ground is undetermined, so it is too early to determine whether Article 22-6 applies.',
        )) +
      ' ' +
      L(
        `法务大臣拟依据第8或第9号取消时，按第22条の6，原则上依职权变更为其他在留资格，多数为「${zh}」；认定不宜继续在留时例外。适用第8号的义务违反或故意不缴时，附則第25条要求充分考虑以往缴费与当前生活等情况。指南列出明显无意履行、情节严重、持永住期间已有拘禁刑前科又因第9号罪名被判拘禁刑等取消相当事例。家族关系与人道因素可支持变更；变更后符合要件可再次申请永住。若永住被取消或变更，以配偶身份持「永住者の配偶者等」的人须改为「定住者」等；持该资格的子女不受影响。`,
        `If the Minister proposes revocation on an item 8 or 9 ground, Article 22-6 calls for conversion to another status, usually ${en}, unless continued stay is deemed inappropriate. For either limb of item 8, Supplementary Article 25 requires due consideration of past payments, current living circumstances and other relevant factors. The guidance envisages revocation in cases such as evident unwillingness to comply, a serious breach, or an item 9 custodial sentence after an earlier custodial sentence during permanent residence. Family ties and humanitarian grounds can favour conversion. A person whose status was converted can apply for permanent residence again once they meet the requirements. If permanent residence is revoked or converted, a spouse holding Spouse or Child of Permanent Resident status as a spouse must change to Long-Term Resident or another status. A child holding that status is unaffected.`,
      ),
    found ? ['PD-501'] : pending,
    kind === 'requirement' ? 'information' : kind,
  );

  if (outside)
    return [...checks, outcome].map((c) => ({
      ...inapplicable(
        {
          ...c,
          sources: [
            ...c.sources,
            ...(exclusion?.sources ?? rv.effectiveFrom.sources),
          ],
        },
        outside,
      ),
      kind: kind === 'afterApproval' ? kind : 'information',
    }));
  if (checks.every((c) => c.status === 'MET'))
    return [
      ...checks,
      {
        ...inapplicable(
          outcome,
          L(
            '已核对的答案未显示第8或第9号事由，第22条の6在此不适用。',
            'The answers show no ground under item 8 or 9, so Article 22-6 does not apply here.',
          ),
        ),
        kind: outcome.kind,
      },
    ];
  return [...checks, outcome];
}

function assessJapanPrRetention(
  req: JpFullContext,
  e: JpPrCommonEvidence,
  exclusion: RevocationExclusion | undefined,
) {
  const { date, L } = filingContext(req);
  const checks = revocationChecks(e, L, 'requirement', exclusion, date);
  const pathway = assemblePathway(
    'jp.pr.retention',
    L('永住者在留资格的维持', 'Keeping permanent resident status'),
    undefined,
    checks,
    L,
    undefined,
    checks.every((c) => c.applicable === false),
  );
  return {
    ...pathway,
    summary:
      pathway.summary +
      ' ' +
      (date < from
        ? L(
            `维持评估日为 ${date}；新增事由自 ${from} 起施行，在此之前不适用。`,
            `The retention assessment is for ${date}. The new grounds take effect on ${from} and do not apply before then.`,
          )
        : L(
            `维持评估日为 ${date}，新增事由已于 ${from} 起施行。`,
            `The retention assessment is for ${date}. The new grounds have applied since ${from}.`,
          )),
    travelDate: null,
  };
}

function withJapanRevocation(
  { pathway, filingDate, timingDate }: ReturnType<typeof assessJapanPr>,
  e: JpPrCommonEvidence,
  L: JpText,
  exclusion: RevocationExclusion | undefined,
): JpFullPathway {
  const afterApproval = revocationChecks(e, L, 'afterApproval', exclusion);
  if (exclusion?.filingAlsoExcluded)
    return assemblePathway(
      pathway.id,
      pathway.title,
      undefined,
      afterApproval,
      L,
      undefined,
      true,
    );

  const filing = copyPlain(pathway);
  const { filingsFrom, pendingOn } = full.incomeReview.value;
  const requirements = check(
    'jp.pr.reform-requirements',
    L('永住许可要件', 'Permanent residence requirements'),
    true,
    [
      law('第22条第2項'),
      qa('Q7'),
      guideline('第2の4(2)、第2の5(7) (p4–p5、p7–p8)'),
      ...old.newGuidelineFrom.sources,
    ],
    L(
      `两栏按相同的许可指南评估递交。修正后第22条第2項把履行公的义务写入法律，永住许可要件本身不变。自 ${old.newGuidelineFrom.value} 起递交的案件适用完整新版。自 ${filingsFrom} 起、${pendingOn} 前递交且在改定日仍在审的案件，以及自 ${pendingOn} 起、完整新版施行前递交的案件，沿用旧版主体，收入和公共负担适用新版第2の4(2)及第2の5(7)。`,
      `Both columns use the same filing guidance. The amended Article 22(2) writes public-duty compliance into the Act while keeping the existing requirements. The full revised guideline applies to applications filed from ${old.newGuidelineFrom.value}. Applications filed from ${filingsFrom} before ${pendingOn} and still pending on that date, and applications filed from ${pendingOn} before the full revision takes effect, follow the earlier guideline except for income and public burdens, for which revised sections 2-4(2) and 2-5(7) apply.`,
    ),
    [],
    'information',
  );
  const timing =
    filingDate === timingDate
      ? L(
          `递交评估按 ${filingDate} 核对。`,
          `The filing assessment is for ${filingDate}.`,
        )
      : L(
          `拟递交日的检查按 ${filingDate} 核对，在留时间检查按返日 ${timingDate} 计算。`,
          `Filing-date checks use ${filingDate}. Residence timing uses the return date, ${timingDate}.`,
        );
  const commencement =
    timingDate < from
      ? L(
          `新增取消事由自 ${from} 起施行，在此之前不适用；获批后也仅核对持永住期间的情况。`,
          `The new revocation grounds take effect on ${from} and do not apply before then. They concern facts during permanent residence after a grant.`,
        )
      : L(
          `${from} 起本栏的规则已经施行；新增取消事由仅在获批成为永住者后适用，递交日不等于获批日。`,
          `The new rules apply from ${from}. The revocation grounds apply once permanent residence is granted. The filing date does not establish the grant date.`,
        );
  return {
    ...filing,
    checks: [...filing.checks, requirements, ...afterApproval],
    pendingDetails: [
      ...new Set([
        ...(pathway.pendingDetails ?? []),
        ...afterApproval.flatMap((c) => c.pendingDetails ?? []),
      ]),
    ],
    summary: [pathway.summary, timing, commencement].filter(Boolean).join(' '),
  };
}

export function japanRevocationColumns(
  req: JpFullContext,
  prAssessments: ReturnType<typeof assessJapanPr>[],
  e: JpPrCommonEvidence,
  familyStay?: JpFullPathway,
) {
  if (!prAssessments.length && !familyStay) return [];
  const L = textFor(req);
  const pathways: JpFullPathway[] = [];
  if (prAssessments.length) {
    const exclusion = japanRevocationExclusion(e);
    const answers = japanRevocationAnswersAsOf(e, req);
    if (e.status?.kind === 'permanent')
      pathways.push(assessJapanPrRetention(req, answers, exclusion));
    else
      for (const assessment of prAssessments)
        pathways.push(withJapanRevocation(assessment, answers, L, exclusion));
  }
  if (familyStay) pathways.push(familyStay);
  return [
    {
      id: japanRevocation2027_04.ruleSetId,
      title: familyStay
        ? L(
            `${from} 起：修正入管法`,
            `From ${from}: amended Immigration Control Act`,
          )
        : L(
            `${from} 起：永住取消与职权变更`,
            `From ${from}: revoking or converting permanent residence`,
          ),
      pathways,
    },
  ];
}
