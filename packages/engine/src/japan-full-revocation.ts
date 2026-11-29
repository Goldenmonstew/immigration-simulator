import { japanRevocation2027_04 } from '@uk-immigration/policy-data';
import {
  all,
  assemblePathway,
  check,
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
import type { JpPrCommonEvidence } from './japan-full-pr';
import { textFor } from './rule';

// Revocation grounds for permanent residents added by Act No. 60 of 2024
// (Immigration Control Act art. 22-4(1) items 8 and 9) and conversion to
// another status by the minister's own authority (art. 22-6), in force from
// 2027-04-01 (SRC-441, SRC-555). Operation follows SRC-630 and SRC-631.

const rv = japanRevocation2027_04.values;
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

function grounds(e: JpPrCommonEvidence, L: JpText, kind: Kind) {
  const payments = [e.tax, e.pension, e.publicHealthInsurance];
  const arrears = payments.some(
    (answer) => answer === 'unpaid' || answer === 'late-paid',
  );
  const reason = e.unpaidReason;
  const charges = arrears
    ? reason === undefined
      ? undefined
      : (rv.notIntentionalReasons.value as readonly string[]).includes(reason)
    : all(
        ...payments.map((answer) => (answer === undefined ? undefined : true)),
      );

  const history = e.criminalHistory;
  const sentence = e.listedOffenceSentence;
  const conviction =
    history === undefined || history === 'other'
      ? undefined
      : history !== 'custody'
        ? true
        : sentence === undefined || sentence === 'while-permanent-before-reform'
          ? undefined
          : sentence !== 'while-permanent-from-reform';

  const from = rv.effectiveFrom.value;
  return [
    check(
      'jp.pr.revocation-duties',
      L(
        '遵守入管法规定的义务（第8号）',
        'Duties under the Immigration Control Act (item 8)',
      ),
      e.residenceCardDutiesCompliant,
      [law('第22条の4第1項第8号'), guide('第2の1 (p3–p5)'), qa('Q8')],
      L(
        `对象是由罚则担保、且不属于退去强制事由的义务，例如在留卡有效期更新与再交付申请、在留卡与护照的携带与提示。有正当理由（病气、灾害等）时不在此限；过失也该当，但一次失念或不注意不设想据此取消。${e.residenceCardDutiesCompliant === false ? `已填写有未履行的义务：${from} 以后仍未履行的，可构成取消事由。` : ''}`,
        `This covers duties backed by penalties that are not grounds for deportation, such as renewing or replacing a residence card and carrying and presenting the card or passport. A justified reason such as illness or disaster excuses a failure. Negligence also counts, but a single oversight is not expected to lead to revocation.${e.residenceCardDutiesCompliant === false ? ` You reported an unmet duty: if it remains unmet on or after ${from}, it can be a ground for revocation.` : ''}`,
      ),
      [],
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
        guide('第2の2 (p5–p7)'),
        qa('Q9、Q10'),
      ],
      L(
        `公租指租税，公課指公的医療保険、公的年金保险料等；手续费、罚金与反则金不含。"故意"指明知有支付义务、有能力而敢不支付，由入管综合收入、滞纳次数与金额、经过和本人应对判断，不设统一金额标准；病气、灾害、失业等不得已情形、按约定分納或猶予、工资已扣缴而雇主未缴的不该当。取得永住后至 ${from} 前的故意不缴，施行后判明的也该当，但会结合之后的缴纳情况判断；事后补缴或被扣押不一定排除。${arrears && reason === undefined ? '已填写有迟缴或未缴，请选择未缴的原因。' : ''}`,
        `Taxes, public health insurance and public pension contributions count; fees, fines and traffic penalties do not. Intentional means knowingly not paying while able to pay. The agency weighs income, the number, amount and length of arrears, how they arose and the person's response, with no fixed amount. Unavoidable hardship such as illness, disaster or unemployment, a kept instalment or deferral plan, and deductions an employer withheld but did not pay over do not count. Intentional non-payment after permanent residence was granted and before ${from} also counts if found later, judged together with later payments; paying later or recovery by seizure does not necessarily exclude it.${arrears && reason === undefined ? ' You reported late or unpaid amounts: choose the reason for non-payment.' : ''}`,
      ),
      [],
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
        `所列罪名均为故意犯，如住居侵入、文书与有价证券伪造、赌博、杀人、伤害、逮捕监禁、略取诱拐、盗窃强盗、诈欺恐喝、盗品、危险驾驶致死伤等。拘禁刑不论刑期，缓刑也算，含旧法的懲役、禁錮；罚金、过失交通事故与道路交通法违反不在此列。取得永住前的刑罚在永住审查的品格一项考虑。${sentence === 'while-permanent-before-reform' ? `${from} 前已判处的拘禁刑是否该当未写明（PD-500）。` : ''}`,
        `The listed offences are all intentional, such as trespass, forgery, gambling, homicide, bodily injury, unlawful confinement, abduction, theft and robbery, fraud and extortion, stolen goods and dangerous driving causing death or injury. Any custodial sentence counts, including a suspended one and the former penal servitude or imprisonment; fines, negligent traffic accidents and Road Traffic Act offences do not. Sentences before permanent residence are weighed under good conduct in the application.${sentence === 'while-permanent-before-reform' ? ` Whether a sentence imposed before ${from} counts is not stated (PD-500).` : ''}`,
      ),
      ['PD-500'],
      kind,
    ),
  ];
}

/** The new grounds and the conversion outcome, after any exclusion. */
function revocationChecks(
  e: JpPrCommonEvidence,
  L: JpText,
  kind: Kind,
): JpFullCheck[] {
  const notCovered = (
    rv.notCoveredStatuses.value as readonly string[]
  ).includes(e.status?.kind ?? '');
  const recognised = (
    rv.excludedRecognitions.value as readonly string[]
  ).includes(e.protectionRecognition ?? '');
  let checks = grounds(e, L, kind);
  if (notCovered || recognised)
    checks = checks.map((c) =>
      inapplicable(
        {
          ...c,
          sources: [
            ...c.sources,
            ...(notCovered
              ? rv.notCoveredStatuses.sources
              : rv.excludedRecognitions.sources),
          ],
        },
        notCovered
          ? L(
              '特別永住者不是本制度的对象。',
              'Special permanent residents are outside this scheme.',
            )
          : L(
              '持难民认定或补完的保护认定者不适用第22条の4第1項的取消。',
              'Revocation under Article 22-4(1) does not apply to recognised refugees or persons granted complementary protection.',
            ),
      ),
    );
  const found = checks.some((c) => c.status === 'NOT_MET');
  const [zh, en] = conversionStatus[rv.usualConversionStatus.value];
  checks.push(
    check(
      'jp.pr.revocation-outcome',
      L(
        '职权变更或取消（第22条の6）',
        'Conversion or revocation (Article 22-6)',
      ),
      found ? undefined : true,
      [
        ...rv.usualConversionStatus.sources,
        guide('第4の2–3 (p10–p11)'),
        qa('Q14'),
      ],
      L(
        `该当第8、9号时，除认定不宜继续在留外，法务大臣依职权许可变更为永住者以外的在留资格，多数为「${zh}」；变更后满足要件可再次申请永住。今后显然无意缴纳或履行义务、违反情节严重、或永住后已有拘禁刑前科又因第9号罪名被判拘禁刑的，设想取消；初犯即使缓刑也设想变更。家族关系与人道考虑可改为变更。家人不因此被取消，但「永住者の配偶者等」须改为「定住者」等。${found ? '按已填答案有事由该当，结果是变更还是取消、变更后的在留期间由法务大臣个案判断（PD-501）。' : ''}`,
        `Where item 8 or 9 applies, the minister converts the status to one other than permanent resident unless continued stay is inappropriate, usually to ${en}; once the requirements are met again, permanent residence can be applied for again. Revocation is expected where there is clearly no intention to pay or comply, the breach is serious, or a person with an earlier custodial sentence after the grant is sentenced again for an item 9 offence; a first offence is expected to lead to conversion even if suspended. Family ties and humanitarian grounds can favour conversion. Family members are not revoked on that account, but a Spouse or Child of Permanent Resident must change to Long-Term Resident or another status.${found ? ' Your answers meet a ground; whether conversion or revocation follows, and the new period of stay, is decided case by case (PD-501).' : ''}`,
      ),
      ['PD-501'],
      kind === 'requirement' ? 'information' : kind,
    ),
  );
  return checks;
}

function inForceNote(date: string, L: JpText) {
  const from = rv.effectiveFrom.value;
  return date < from
    ? L(
        `本栏是已经立法、${from} 起施行的规则，在此之前不适用。`,
        ` This column shows rules that are enacted and apply from ${from}; they do not apply before then.`,
      )
    : L(
        `${from} 起本栏的规则已经施行；现行法律一栏不含这些取消事由。`,
        ` The rules in this column apply from ${from}; the current-law column does not include these revocation grounds.`,
      );
}

/** A permanent resident's position under the new grounds. */
export function assessJapanPrRetention(
  req: JpFullContext,
  e: JpPrCommonEvidence,
): JpFullPathway {
  const L = textFor(req);
  const pathway = assemblePathway(
    'jp.pr.retention',
    L('永住者在留资格的维持', 'Keeping permanent resident status'),
    undefined,
    revocationChecks(e, L, 'requirement'),
    L,
  );
  return {
    ...pathway,
    summary: pathway.summary + inForceNote(req.simulationDate, L),
    travelDate: null,
  };
}

/** A permanent residence route under the reform: same filing assessment, new after-approval grounds. */
export function withJapanRevocation(
  req: JpFullContext,
  pathway: JpFullPathway,
  e: JpPrCommonEvidence,
): JpFullPathway {
  const L = textFor(req);
  const date = req.applicationDate ?? req.simulationDate;
  const requirements = check(
    'jp.pr.reform-requirements',
    L('永住许可要件', 'Permanent residence requirements'),
    true,
    [law('第22条第2項'), qa('Q7'), ref('SRC-114', '第6 (p13)')],
    L(
      `修正后第22条第2項写明"义务的遵守、公租公課的支付等"，只是把指南中履行公的义务的要求写入法律，不新增也不加严要件；${old.newGuidelineFrom.value} 起递交的申请按改定后的永住指南评估，两栏相同。`,
      `The amended Article 22(2) names compliance with duties and payment of taxes and social insurance, writing the guideline's existing public-duty requirement into the Act without adding or tightening requirements. Applications filed from ${old.newGuidelineFrom.value} are assessed under the revised guideline in both columns.`,
    ),
    [],
    'information',
  );
  return {
    ...pathway,
    checks: [
      ...pathway.checks,
      requirements,
      ...revocationChecks(e, L, 'afterApproval'),
    ],
    summary: (pathway.summary ?? '') + inForceNote(date, L),
  };
}

/**
 * The reform column covers permanent residence only: a permanent resident's
 * own status, or each route with the new grounds that apply once granted.
 */
export function japanRevocationColumns(
  req: JpFullContext,
  prPathways: JpFullPathway[],
  e: JpPrCommonEvidence,
) {
  if (!prPathways.length) return [];
  const L = textFor(req);
  const from = rv.effectiveFrom.value;
  return [
    {
      id: japanRevocation2027_04.ruleSetId,
      title: L(
        `${from} 起：永住取消与职权变更`,
        `From ${from}: revoking or converting permanent residence`,
      ),
      pathways:
        e.status?.kind === 'permanent'
          ? [assessJapanPrRetention(req, e)]
          : prPathways.map((pathway) =>
              withJapanRevocation(req, structuredClone(pathway), e),
            ),
    },
  ];
}
