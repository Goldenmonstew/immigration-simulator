import {
  careWorkerOccupations,
  earnedSettlement2026_11 as es,
  nationalPayScaleBelowRqf6Occupations,
  nationalPayScaleOccupations,
} from '@uk-immigration/policy-data';
import type { SourceRef } from '@uk-immigration/policy-data';
import { addDays, addYears } from '../dates';
import { continuousRun, episodeOn, recordedEnd } from '../residence';
import { defineRule, textFor } from '../rule';
import type { ImmigrationEpisode, PersonTimeline } from '../types';
import type { Lang } from '../rule';
import {
  appliedBeforeAnswer,
  appliedForBefore,
  lateStartHint,
  openGrants,
} from './current-law/skilled-worker';
import { gbp } from './es-contribution';
import { esQualifyingResidence } from './es-residence';

// One-off transitional arrangements (SRC-001 Chapter 8, p41–p45). For
// Skilled Worker, Statement of Changes HC 791 (SRC-814) states the groups:
// the occupations, and an application made before the cut-off (SW 21.2;
// review215-1, decision 4).

const HC791_SW_21_2: SourceRef = {
  srcId: 'SRC-814',
  locator: 'APP SW11, SW 21.2, p16',
};
/** What `lateStartHint` rests on. */
const SW_5_1: SourceRef = { srcId: 'SRC-004', locator: 'SW 5.1(c)' };

const inList = (list: { socCode: string }[], soc: string | undefined) =>
  soc !== undefined && list.some((o) => o.socCode === soc);

const YEARS = es.values.pathwayYears5.value;

const isSkilledWorkerMain = (e: ImmigrationEpisode) =>
  e.route === 'SKILLED_WORKER' && e.role === 'MAIN';

type Period = ReturnType<typeof qualifyingPeriod>;

/**
 * The 5-year qualifying period to `date` as the 5-year candidate counts it:
 * the Earned Settlement qualifying residence, cut at the simulation date
 * (task 189). HC 791 SW 21.2 needs all of it as Skilled Worker permission in
 * the jobs of SW 21.2(b) (`job`; task 221, problem 3): `outside` is the first
 * permission in it that is not, `missing` the first Skilled Worker
 * permission without a SOC code. `windowed` when the cut leaves out earlier
 * permission. A trip under way on `date` can restart the period after the
 * current permission has run out (`expired`): the next one declared starts it
 * then, and there is none in it if no other was declared (task 285).
 */
function qualifyingPeriod(
  timeline: PersonTimeline,
  date: string,
  job: (soc: string) => boolean,
) {
  const { start, run } = esQualifyingResidence({
    timeline,
    simulationDate: date,
  })!;
  const windowFrom = addYears(date, -YEARS);
  const from = start > windowFrom ? start : windowFrom;
  const held = run.episodes.filter((e) => recordedEnd(e) >= from);
  // The period then starts the day after the return (PD-054). A permission
  // valid on the return day is in it all the same, as under current law.
  const episodes = held.length
    ? held
    : timeline.episodes
        .filter((e) => recordedEnd(e) >= addDays(from, -1))
        .sort((a, b) => (a.validFrom < b.validFrom ? -1 : 1))
        .slice(0, 1);
  return {
    from,
    episodes,
    expired: recordedEnd(run.episodes.at(-1)!),
    restarted: start >= windowFrom,
    windowed: episodes[0] !== run.episodes[0],
    outside: episodes.find(
      (e) =>
        !isSkilledWorkerMain(e) || (e.socCode !== undefined && !job(e.socCode)),
    ),
    missing: episodes.find(
      (e) => isSkilledWorkerMain(e) && e.socCode === undefined,
    ),
  };
}

/**
 * SW 21.2(a): does the qualifying `period` include a grant applied for before
 * the cut-off? As CL-SW-FIVE-YEAR (review215-2 risk 4), from the dates of each
 * grant, the questionnaire's answer, or that no other grant has started yet.
 * `earliest` is the first grant in the period, `planned` whether it is still
 * to start, and `missingCos` the first undecided grant without a CoS date.
 */
function appliedBeforeCutoff(
  timeline: PersonTimeline,
  { from, episodes: period, windowed }: Period,
  cutoff: string,
  date: string,
) {
  const known = period.some((e) => appliedForBefore(timeline, e, cutoff));
  const { open, planned, undecided, missingCos } = openGrants(
    timeline,
    period,
    cutoff,
  );
  const earliest = period[0];
  const cos = earliest.sponsorshipCertificateDate;
  // Where the dates leave it open, the questionnaire's answer for the same
  // filing and the same grants (review221-5 problem).
  const answer =
    !known && open.length
      ? appliedBeforeAnswer(timeline, date, period)
      : undefined;
  return {
    applied: known || (answer ?? (undecided.length ? undefined : false)),
    answered: answer !== undefined,
    earliest,
    from,
    windowed,
    cos: cos !== undefined && cos >= cutoff ? cos : undefined,
    planned: planned.includes(earliest),
    started: earliest.validFrom <= date,
    previous: episodeOn(timeline, addDays(earliest.validFrom, -1))?.validFrom,
    missingCos,
  };
}

/** The earliest grant in a qualifying period cut short by the 5 years. */
const inPeriod = (L: Lang, from: string) =>
  L(
    `${YEARS} 年合格期（${from} 起）内最早的许可`,
    `The earliest permission in the ${YEARS}-year qualifying period (from ${from})`,
  );

/**
 * Review215-2 suggestion 4: an open SW 21.2(a) result lacks a fact the user
 * can add, the CoS date, which this tool reads as below.
 */
const cosHint = (L: Lang, missing?: ImmigrationEpisode) =>
  missing
    ? L(
        `可补填 ${missing.validFrom} 起那段许可的 CoS 签发日：本工具把 CoS 不早于截止点签发的许可判为申请不早于截止点（SRC-004 SW 1.2(d)）。`,
        ` You can add the CoS issue date for the permission from ${missing.validFrom}: this tool treats a grant whose CoS was issued on or after the cut-off as applied for on or after it (SRC-004 SW 1.2(d)).`,
      )
    : '';

/** Task 221 problem 3: the SOC code the user can add for a grant in the period. */
const socHint = (L: Lang, care: boolean, missing?: ImmigrationEpisode) =>
  missing
    ? L(
        `请补充 ${missing.validFrom} 起那段 Skilled Worker 许可的 SOC 2020 代码：HC 791 的 ${care ? 'SW 21.2(b)(i) 要求合格期全部为 care worker 或 Table 3／3a 卫生教育职业' : 'SW 21.2(b)(ii) 要求合格期全部为 Table 3a 职业'}的 Skilled Worker 许可。`,
        ` Provide the SOC 2020 code for the Skilled Worker permission from ${missing.validFrom}: HC 791 ${care ? 'SW 21.2(b)(i) requires the whole period as Skilled Worker permission as a care worker or in Table 3 / 3a health and education jobs' : 'SW 21.2(b)(ii) requires the whole period as Skilled Worker permission in Table 3a jobs'}.`,
      )
    : '';

const notTransitional = (L: Lang, care: boolean) =>
  care
    ? L('不属过渡群体', 'the transitional group does not apply')
    : L('不适用过渡安排', 'the transitional arrangement does not apply');

/**
 * Whatever the job and the application dates, the period can rule SW 21.2
 * out: permission outside SW 21.2(b) in it (task 221 problem 3), or none that
 * could have been applied for before the cut-off (task 285).
 */
function periodFailure(
  L: Lang,
  { from, episodes, expired, restarted, outside: e }: Period,
  cutoff: string,
  care: boolean,
) {
  const verdict = notTransitional(L, care);
  const sources = [
    { srcId: 'SRC-001', locator: care ? 'p42' : 'p44' },
    HC791_SW_21_2,
  ];
  if (!episodes.length)
    return {
      status: 'FAIL' as const,
      explanation: L(
        `${restarted ? `离境使连续居留中断，${YEARS} 年合格期要从 ${from} 重新起算` : `${YEARS} 年合格期从 ${from} 起算`}，${restarted ? '当前' : '原'}许可到 ${expired} 已经到期，不在其中。合格期内须有在截止点 ${cutoff} 前递交申请获批的许可（SRC-814 SW 21.2(a)），以后新申请的不算，${verdict}。`,
        `${restarted ? `Time abroad breaks the continuous residence, so the ${YEARS}-year qualifying period restarts on ${from}, after the current permission has expired on ${expired}` : `The ${YEARS}-year qualifying period runs from ${from}, after the original permission had expired on ${expired}`}. The period must include permission granted on an application made before the ${cutoff} cut-off (SRC-814 SW 21.2(a)), which a later application cannot give, so ${verdict}.`,
      ),
      sources,
    };
  if (!e) return undefined;
  const scope = L(
    `${YEARS} 年合格期（${from} 起）`,
    `The ${YEARS}-year qualifying period (from ${from})`,
  );
  return {
    status: 'FAIL' as const,
    explanation: isSkilledWorkerMain(e)
      ? L(
          `${scope}含 ${e.validFrom} 起 SOC ${e.socCode} 的 Skilled Worker 许可，${care ? '不属 care worker 或 Table 3／3a 卫生教育职业（SRC-814 SW 21.2(b)(i)）' : '不属 Table 3a 职业（SRC-814 SW 21.2(b)(ii)）'}，${verdict}。`,
          `${scope} includes Skilled Worker permission in SOC ${e.socCode} from ${e.validFrom}, ${care ? 'not as a care worker or in a Table 3 / 3a health or education job (SRC-814 SW 21.2(b)(i))' : 'outside Table 3a (SRC-814 SW 21.2(b)(ii))'}, so ${verdict}.`,
        )
      : L(
          `${scope}含 ${e.validFrom} 起的许可，不是 Skilled Worker 主申请人许可；HC 791 的 SW 21.2 要求合格期全部为 Skilled Worker 许可，${verdict}。`,
          `${scope} includes permission from ${e.validFrom} not as a Skilled Worker main applicant; HC 791 SW 21.2 requires the whole period as a Skilled Worker, so ${verdict}.`,
        ),
    sources,
  };
}

/** SW 21.2(a): every grant in the period applied for from the cut-off. */
function appliedFailure(
  L: Lang,
  {
    earliest,
    cos,
    planned,
    started,
    previous,
    answered,
  }: ReturnType<typeof appliedBeforeCutoff>,
  scope: string,
  cutoff: string,
  care: boolean,
) {
  const start = earliest.validFrom;
  const verdict = notTransitional(L, care);
  return {
    status: 'FAIL' as const,
    explanation: answered
      ? L(
          `按你的答复，${YEARS} 年合格期内没有一段许可是在截止点 ${cutoff} 前递交申请获批的，${verdict}（SRC-814 SW 21.2(a)）。`,
          `As you answered, no permission in the ${YEARS}-year qualifying period was granted on an application made before the ${cutoff} cut-off; ${verdict} (SRC-814 SW 21.2(a)).`,
        )
      : cos
        ? L(
            `${scope}自 ${start} 起，其 CoS 于 ${cos} 签发，申请不可能早于截止点 ${cutoff}（SRC-004 SW 1.2(d)），${verdict}（SRC-814 SW 21.2(a)）。`,
            `${scope} starts on ${start} and its CoS was issued on ${cos}, so the application cannot predate the ${cutoff} cut-off (SRC-004 SW 1.2(d)); ${verdict} (SRC-814 SW 21.2(a)).`,
          )
        : planned
          ? L(
              `${scope}自 ${start} 起，${started ? '在问卷的模拟日期那天' : ''}还没有开始，不算截止点 ${cutoff} 前申请的，${verdict}（SRC-814 SW 21.2(a)）。`,
              `${scope} starts on ${start} and ${started ? 'had not started on the simulation date of the questionnaire' : 'has not started yet'}, so it is not treated as applied for before the ${cutoff} cut-off; ${verdict} (SRC-814 SW 21.2(a)).`,
            )
          : L(
              `${scope}自 ${start} 起，紧接其前的许可自 ${previous} 起，都不早于截止点 ${cutoff}，申请不可能早于截止点，${verdict}（SRC-814 SW 21.2(a)）。`,
              `${scope} starts on ${start}, and the permission held just before it started on ${previous}, both on or after the ${cutoff} cut-off, so the application cannot predate it; ${verdict} (SRC-814 SW 21.2(a)).`,
            ),
    sources: [
      { srcId: 'SRC-001', locator: care ? 'p42' : 'p44' },
      ...(cos ? [{ srcId: 'SRC-004', locator: 'SW 1.2(d)' }] : []),
      HC791_SW_21_2,
    ],
  };
}

const CARE_CODES = careWorkerOccupations.occupations
  .map((o) => o.socCode)
  .join(' / ');

const isCareWorker = (e: ImmigrationEpisode) =>
  e.route === 'SKILLED_WORKER' &&
  e.role === 'MAIN' &&
  careWorkerOccupations.occupations.some((o) => o.socCode === e.socCode);

export const esTransitionalCareWorker = defineRule(
  {
    id: 'ES-TRANSITIONAL-CARE-WORKER',
    ruleSetId: 'earned-settlement-2026-11',
    title: `care worker 过渡安排（保留 ${es.values.pathwayYears5.value} 年）`,
    titleEn: `Care worker transitional arrangements (retain ${es.values.pathwayYears5.value} years)`,
    sources: [
      { srcId: 'SRC-001', locator: 'p42' },
      { srcId: 'SRC-001', locator: 'p43' },
      { srcId: 'SRC-012', locator: 'cover' },
      ...careWorkerOccupations.sources,
      HC791_SW_21_2,
    ],
    pendingDetails: ['PD-035'],
  },
  ({ timeline, simulationDate, locale }) => {
    const L = textFor({ locale });
    const current = episodeOn(timeline, simulationDate);
    const threshold = es.values.careWorkerSalaryThreshold.value;
    const cutoff = es.values.whitePaperPublished.value;
    // SW 21.2(b)(i): the latest job a care worker, earlier ones care worker
    // or Table 3 / 3a health and education jobs.
    const careOrHealth = (soc: string) =>
      careWorkerOccupations.occupations.some((o) => o.socCode === soc) ||
      inList(nationalPayScaleOccupations.rows, soc) ||
      inList(nationalPayScaleBelowRqf6Occupations.occupations, soc);
    const continuous = L(
      '连续 Skilled Worker 许可',
      'The continuous Skilled Worker permission',
    );
    if (
      current?.route === 'SKILLED_WORKER' &&
      current.role === 'MAIN' &&
      !current.socCode
    ) {
      if (current.salary !== undefined && current.salary < threshold)
        return {
          status: 'FAIL',
          explanation: L(
            `薪资 ${gbp(current.salary)} 低于 care worker 过渡安排要求的 ${gbp(threshold)}。`,
            `Salary of ${gbp(current.salary)} is below the ${gbp(threshold)} required for the care worker transitional arrangement.`,
          ),
        };
      // Task 221 risk 6: whatever the current job, the period can already
      // rule SW 21.2 out.
      const period = qualifyingPeriod(timeline, simulationDate, careOrHealth);
      const failure = periodFailure(L, period, cutoff, true);
      if (failure) return failure;
      const facts = appliedBeforeCutoff(
        timeline,
        period,
        cutoff,
        simulationDate,
      );
      if (facts.applied === false)
        return appliedFailure(
          L,
          facts,
          facts.windowed ? inPeriod(L, facts.from) : continuous,
          cutoff,
          true,
        );
      return {
        status: 'UNKNOWN',
        explanation: L(
          '请补充当前担保岗位的 SOC 2020 代码，以判断能否适用 care worker 过渡安排。',
          'Provide the SOC 2020 code of the current sponsored job to assess the care worker transitional arrangement.',
        ),
      };
    }
    if (!current || !isCareWorker(current)) {
      return {
        status: 'FAIL',
        explanation: L(
          `当前不是 care worker（SOC 2020 ${CARE_CODES}）的 Skilled Worker 签证，不适用 care worker 过渡安排。`,
          `The current permission is not a Skilled Worker visa as a care worker (SOC 2020 ${CARE_CODES}), so the care worker transitional arrangements do not apply.`,
        ),
      };
    }
    const run = continuousRun(
      timeline,
      simulationDate,
      (e) =>
        isSkilledWorkerMain(e) &&
        e.socCode !== undefined &&
        careOrHealth(e.socCode),
    ).episodes;
    const first = run[0];
    const entered = first.validFrom;
    const period = qualifyingPeriod(timeline, simulationDate, careOrHealth);
    const assumptions = [
      L(
        `截止点取 Immigration White Paper 的发布日 ${cutoff}（PD-035）。按 HC 791 的 SW 21.2(a)–(b)(i)：当前为 care worker（SOC 2020 ${CARE_CODES}），此前连续的 Skilled Worker 许可为 care worker 或 Table 3／3a 卫生教育职业，且其中有截止前递交申请获批的许可。`,
        `The cut-off is the Immigration White Paper publication date, ${cutoff} (PD-035). Under HC 791 SW 21.2(a)–(b)(i), the current job is a care worker (SOC 2020 ${CARE_CODES}), the continuous Skilled Worker permission before it is as a care worker or in Table 3 / 3a health and education jobs, and it includes a grant applied for before the cut-off.`,
      ),
    ];
    const failure = periodFailure(L, period, cutoff, true);
    if (failure) return { ...failure, assumptions };
    const facts = appliedBeforeCutoff(timeline, period, cutoff, simulationDate);
    const { applied, earliest, from, windowed, missingCos } = facts;
    const start = earliest.validFrom;
    if (applied !== true) {
      // Known facts settle the case before the application date.
      if (current.salary !== undefined && current.salary < threshold) {
        return {
          status: 'FAIL',
          explanation: L(
            `薪资 ${gbp(current.salary)} 低于 care worker 过渡安排要求的 ${gbp(threshold)}。`,
            `Salary of ${gbp(current.salary)} is below the ${gbp(threshold)} required for the care worker transitional arrangement.`,
          ),
          assumptions,
        };
      }
      const scope = windowed ? inPeriod(L, from) : continuous;
      if (applied === false)
        return {
          ...appliedFailure(L, facts, scope, cutoff, true),
          assumptions,
        };
      const late = missingCos && lateStartHint(L, missingCos, cutoff);
      return {
        status: 'UNKNOWN',
        explanation:
          L(
            `${scope}自 ${start} 起，位于截止点 ${cutoff} 当日或之后。HC 791 的 SW 21.2(a) 以截止前递交的申请为准，仅凭许可起始日无法确定申请是否早于截止点。`,
            `${scope} starts on ${start}, on or after the ${cutoff} cut-off. HC 791 SW 21.2(a) turns on an application made before the cut-off, and the permission start date alone cannot show whether it was.`,
          ) +
          (late ?? cosHint(L, missingCos)) +
          socHint(L, true, period.missing),
        ...(late && {
          sources: [...esTransitionalCareWorker.meta.sources, SW_5_1],
        }),
        assumptions,
      };
    }
    // A salary below the threshold settles it whatever missing SOC codes
    // would show (review221-3 problem 4).
    if (current.salary !== undefined && current.salary < threshold) {
      return {
        status: 'FAIL',
        explanation: L(
          `薪资 ${gbp(current.salary)} 低于过渡安排要求的 ${gbp(threshold)}，满 ${es.values.pathwayYears5.value} 年时不能凭此定居。仅限从事该行业真实工作，才可再申请一次 ${es.values.pathwayYears5.value} 年 Health and Care 签证，之后可再申请定居（p43；p45 案例 B）。`,
          `Salary of ${gbp(current.salary)} is below the ${gbp(threshold)} required, so settlement on this basis is unavailable after ${es.values.pathwayYears5.value} years. A further ${es.values.pathwayYears5.value}-year Health and Care visa can be applied for once, only for genuine work in the sector, before applying again for settlement (p43; p45 Individual B).`,
        ),
        sources: [
          {
            srcId: 'SRC-001',
            locator: 'p42–p43, Care workers; p45, Individual B',
          },
        ],
        assumptions,
      };
    }
    if (period.missing)
      return {
        status: 'UNKNOWN',
        explanation: socHint(L, true, period.missing).trim(),
        assumptions,
      };
    if (current.salary === undefined) {
      return {
        status: 'UNKNOWN',
        explanation: L(
          `自 ${entered} 起在截止点前进入 care worker 路线；未填写薪资，无法判断是否达到 ${gbp(threshold)}。`,
          `Entered the care worker route on ${entered}, before the cut-off; salary not provided, so whether it reaches ${gbp(threshold)} cannot be determined.`,
        ),
        assumptions,
      };
    }
    return {
      status: 'PASS',
      explanation: facts.answered
        ? L(
            `按你的答复，${YEARS} 年合格期内有一段许可是在截止点 ${cutoff} 前递交申请获批的（SRC-814 SW 21.2(a)）；自 ${entered} 起在 ${isCareWorker(first) ? 'care worker 路线' : '卫生教育职业、之后转为 care worker'}，薪资 ${gbp(current.salary)} 达到 ${gbp(threshold)}，保留 ${YEARS} 年合格期；仍须满足犯罪记录、B2 英语等强化最低要求。`,
            `As you answered, a permission in the ${YEARS}-year qualifying period was granted on an application made before the ${cutoff} cut-off (SRC-814 SW 21.2(a)); in ${isCareWorker(first) ? 'the care worker route' : 'a health or education job, later moving to care work,'} since ${entered}, with a salary of ${gbp(current.salary)} that reaches ${gbp(threshold)}: the ${YEARS}-year qualifying period is retained. The strengthened minimum requirements, such as criminality and B2 English, still apply.`,
          )
        : L(
            `自 ${entered} 起在截止点 ${cutoff} 前进入 ${isCareWorker(first) ? 'care worker 路线' : '卫生教育职业、之后转为 care worker'}，薪资 ${gbp(current.salary)} 达到 ${gbp(threshold)}，保留 ${YEARS} 年合格期；仍须满足犯罪记录、B2 英语等强化最低要求。`,
            `Entered ${isCareWorker(first) ? 'the care worker route' : 'a health or education job, later moving to care work,'} on ${entered}, before the cut-off of ${cutoff}, with a salary of ${gbp(current.salary)} that reaches ${gbp(threshold)}: the ${YEARS}-year qualifying period is retained. The strengthened minimum requirements, such as criminality and B2 English, still apply.`,
          ),
      assumptions: [
        ...assumptions,
        L(
          '过渡安排另要求满足担保与雇佣要求（p42），本工具未核实。',
          'The transitional arrangements also require the sponsorship and employment requirements to be met (p42); this tool does not check them.',
        ),
      ],
    };
  },
);

// The government response to the Home Affairs Committee (SRC-813) on this
// cohort.
const RESPONSE_REC_4: SourceRef = {
  srcId: 'SRC-813',
  locator: 'Appendix 4, Recommendation 4 Response, p13',
};

export const esTransitionalHealthEducation = defineRule(
  {
    id: 'ES-TRANSITIONAL-HEALTH-EDUCATION',
    ruleSetId: 'earned-settlement-2026-11',
    title: `RQF6 以下国家薪级医疗 / 教育岗位过渡安排（保留 ${es.values.pathwayYears5.value} 年）`,
    titleEn: `Transitional arrangement for health / education jobs on national pay scales below RQF 6 (retain ${es.values.pathwayYears5.value} years)`,
    sources: [
      { srcId: 'SRC-001', locator: 'p44' },
      { srcId: 'SRC-001', locator: 'p42' },
      { srcId: 'SRC-001', locator: 'p46' },
      { srcId: 'SRC-012', locator: 'cover' },
      ...nationalPayScaleBelowRqf6Occupations.sources,
      HC791_SW_21_2,
    ],
    pendingDetails: [],
  },
  ({ timeline, simulationDate, locale }) => {
    const L = textFor({ locale });
    const current = episodeOn(timeline, simulationDate);
    const soc = current?.socCode;
    const cutoff = es.values.whitePaperPublished.value;
    const arrived = timeline.episodes.map((e) => e.validFrom).sort()[0];
    // Without the current SOC: a first permission starting on or after the
    // cut-off may follow an application made before it (SRC-814 SW 21.2(a)),
    // unless its CoS was assigned on or after the cut-off (SRC-004 SW 1.2(d)).
    const cosAfterCutoff = (e: ImmigrationEpisode) =>
      !!e.sponsorshipCertificateDate && e.sponsorshipCertificateDate >= cutoff;
    const mayPredateCutoff = (first: ImmigrationEpisode) =>
      first.validFrom === arrived && !cosAfterCutoff(first);
    // Without the current SOC: a first Skilled Worker permission in a known
    // occupation outside Table 3a cannot be this job, so moving into it came
    // after the cut-off (review205-2).
    const table3a = (code: string) =>
      inList(nationalPayScaleBelowRqf6Occupations.occupations, code);
    const mayBeThisJob = (first: ImmigrationEpisode) =>
      mayPredateCutoff(first) && (!first.socCode || table3a(first.socCode));
    if (
      current?.route === 'SKILLED_WORKER' &&
      current.role === 'MAIN' &&
      !soc
    ) {
      const swFirst = continuousRun(
        timeline,
        simulationDate,
        (e) => e.route === 'SKILLED_WORKER' && e.role === 'MAIN',
      ).episodes[0];
      if (arrived < cutoff || mayBeThisJob(swFirst)) {
        // Task 221 risk 6: SW 21.2(a) turns on the application, not on
        // arriving before the cut-off (PD-650 closed), so the period can rule
        // the arrangement out whatever the current job.
        const period = qualifyingPeriod(timeline, simulationDate, table3a);
        const failure = periodFailure(L, period, cutoff, false);
        if (failure) return failure;
        const facts = appliedBeforeCutoff(
          timeline,
          period,
          cutoff,
          simulationDate,
        );
        if (facts.applied === false)
          return appliedFailure(
            L,
            facts,
            facts.windowed
              ? inPeriod(L, facts.from)
              : L(
                  '连续 Skilled Worker 许可',
                  'The continuous Skilled Worker permission',
                ),
            cutoff,
            false,
          );
        return {
          status: 'UNKNOWN',
          explanation: L(
            '请补充当前担保岗位的 SOC 2020 代码，以判断能否适用医疗或教育岗位过渡安排。',
            'Provide the SOC 2020 code of the current sponsored job to assess the health or education transitional arrangement.',
          ),
        };
      }
      const cos =
        swFirst.validFrom === arrived && cosAfterCutoff(swFirst)
          ? swFirst.sponsorshipCertificateDate
          : undefined;
      return {
        status: 'FAIL',
        explanation: cos
          ? L(
              `当前担保岗位未填 SOC 2020 代码，但即使属该过渡安排的职业，也是截止点 ${cutoff} 之后才进入该路线：这段许可的 CoS 于 ${cos} 签发，申请不可能早于截止点（SRC-004 SW 1.2(d)）。不适用该过渡安排。`,
              `The SOC 2020 code of the current sponsored job is missing, but even if it is an occupation in this arrangement, the route was entered after the ${cutoff} cut-off: the CoS for this permission was issued on ${cos}, so the application cannot predate the cut-off (SRC-004 SW 1.2(d)). The transitional arrangement does not apply.`,
            )
          : swFirst.validFrom === arrived
            ? L(
                `当前担保岗位未填 SOC 2020 代码，但即使属该过渡安排的职业，也是截止点 ${cutoff} 之后才进入该路线：最早一段许可自 ${arrived} 起，不早于截止点，当时的职业为 SOC ${swFirst.socCode}，不属 Table 3a，当前岗位是之后才转入的。不适用该过渡安排。`,
                `The SOC 2020 code of the current sponsored job is missing, but even if it is an occupation in this arrangement, the route was entered after the ${cutoff} cut-off: the earliest permission started on ${arrived}, not before the cut-off, in SOC ${swFirst.socCode}, outside Table 3a, and the current job came later. The transitional arrangement does not apply.`,
              )
            : L(
                `当前担保岗位未填 SOC 2020 代码，但即使属该过渡安排的职业，也是截止点 ${cutoff} 之后才进入该路线：最早一段许可自 ${arrived} 起，不早于截止点，当前这段连续的 Skilled Worker 主申请许可到 ${swFirst.validFrom} 才开始。不适用该过渡安排。`,
                `The SOC 2020 code of the current sponsored job is missing, but even if it is an occupation in this arrangement, the route was entered after the ${cutoff} cut-off: the earliest permission started on ${arrived}, not before the cut-off, and the current continuous Skilled Worker permission as main applicant only began on ${swFirst.validFrom}. The transitional arrangement does not apply.`,
              ),
        // Task 221 risk 6: SW 21.2(a) in place of the Recommendation 16
        // Response.
        ...(cos && {
          sources: [
            { srcId: 'SRC-001', locator: 'p44' },
            { srcId: 'SRC-004', locator: 'SW 1.2(d)' },
            HC791_SW_21_2,
          ],
        }),
      };
    }
    if (
      current?.route !== 'SKILLED_WORKER' ||
      current.role !== 'MAIN' ||
      !inList(nationalPayScaleBelowRqf6Occupations.occupations, soc)
    ) {
      return {
        status: 'FAIL',
        explanation: L(
          '当前不是 RQF6 以下、国家薪级的医疗 / 教育职业（Appendix Skilled Occupations Table 3a）的 Skilled Worker 签证，不适用该过渡安排。',
          'The current permission is not a Skilled Worker visa in a health / education occupation on a national pay scale below RQF 6 (Appendix Skilled Occupations Table 3a), so this transitional arrangement does not apply.',
        ),
      };
    }
    // SW 21.2(b)(ii): every job in the period in Table 3a.
    const run = continuousRun(
      timeline,
      simulationDate,
      (e) =>
        isSkilledWorkerMain(e) && e.socCode !== undefined && table3a(e.socCode),
    ).episodes;
    const first = run[0];
    const inJob = first.validFrom;
    const assumptions = [
      L(
        `截止点取 Immigration White Paper 的发布日 ${cutoff}。按 HC 791 的 SW 21.2(a)、(b)(ii)：连续的 Skilled Worker 许可全部为 Appendix Skilled Occupations Table 3a 职业，且其中有截止前递交申请获批的许可。`,
        `The cut-off is taken as the Immigration White Paper publication date, ${cutoff}. Under HC 791 SW 21.2(a) and (b)(ii), the continuous Skilled Worker permission is entirely in Appendix Skilled Occupations Table 3a jobs and includes a grant applied for before the cut-off.`,
      ),
    ];
    const period = qualifyingPeriod(timeline, simulationDate, table3a);
    // Entering the route after the cut-off settles the case (review205-3)
    // for grants after the first permission. The first permission itself,
    // if in the period, may be this job applied for before the cut-off, so
    // the whole period decides (review221-1 problem 4).
    if (
      arrived >= cutoff &&
      first.validFrom !== arrived &&
      period.episodes.every((e) => e.validFrom > arrived)
    ) {
      return {
        status: 'FAIL',
        explanation: L(
          `${arrived} 起才来英，不早于 White Paper 发布日 ${cutoff}，不适用过渡安排，走标准 Earned Settlement 路径。`,
          `Came to the UK on ${arrived}, not before the White Paper publication date of ${cutoff}: the transitional arrangement does not apply, and the standard Earned Settlement pathways are used.`,
        ),
        assumptions,
      };
    }
    const failure = periodFailure(L, period, cutoff, false);
    if (failure) return { ...failure, assumptions };
    const facts = appliedBeforeCutoff(timeline, period, cutoff, simulationDate);
    const { applied, earliest, from, windowed, missingCos } = facts;
    const start = earliest.validFrom;
    const scope =
      windowed || start < inJob
        ? inPeriod(L, from)
        : L('Table 3a 职业的许可', 'Permission in Table 3a jobs');
    // SW 1.2(d): the CoS is issued before the application.
    if (applied === false)
      return {
        ...appliedFailure(L, facts, scope, cutoff, false),
        assumptions,
      };
    if (applied === true && period.missing)
      return {
        status: 'UNKNOWN',
        explanation: socHint(L, false, period.missing).trim(),
        assumptions,
      };
    if (applied === true) {
      return {
        status: 'PASS',
        explanation: facts.answered
          ? L(
              `按你的答复，${YEARS} 年合格期内有一段许可是在截止点 ${cutoff} 前递交申请获批的（SRC-814 SW 21.2(a)）；自 ${inJob} 起以 ${first.socCode === soc ? `SOC ${soc}` : `Table 3a 职业（当前 SOC ${soc}）`}持 Skilled Worker 签证，保留 ${YEARS} 年合格期；仍须满足犯罪记录、B2 英语等强化最低要求。`,
              `As you answered, a permission in the ${YEARS}-year qualifying period was granted on an application made before the ${cutoff} cut-off (SRC-814 SW 21.2(a)); a Skilled Worker visa in ${first.socCode === soc ? `SOC ${soc}` : `Table 3a jobs (now SOC ${soc})`} has been held since ${inJob}: the ${YEARS}-year qualifying period is retained. The strengthened minimum requirements, such as criminality and B2 English, still apply.`,
            )
          : L(
              `自 ${inJob} 起以 ${first.socCode === soc ? `SOC ${soc}` : `Table 3a 职业（当前 SOC ${soc}）`}持 Skilled Worker 签证，早于 White Paper 发布日 ${cutoff}，保留 ${YEARS} 年合格期；仍须满足犯罪记录、B2 英语等强化最低要求。`,
              `Has held a Skilled Worker visa in ${first.socCode === soc ? `SOC ${soc}` : `Table 3a jobs (now SOC ${soc})`} since ${inJob}, before the White Paper publication date of ${cutoff}: the ${YEARS}-year qualifying period is retained. The strengthened minimum requirements, such as criminality and B2 English, still apply.`,
            ),
        sources: [
          ...esTransitionalHealthEducation.meta.sources,
          RESPONSE_REC_4,
        ],
        assumptions: [
          ...assumptions,
          L(
            '政府对咨询的回应（CP 1707）第 44 页没有提强化最低要求；政府对内政委员会报告 Recommendation 4 的回应（HC 801）写明这一群体须满足 Earned Settlement 普遍适用的强化最低要求，与 CP 1707 的 Table 1"强制要求适用于所有路径"（p46）一致。HC 801 提到的薪资、担保与雇佣要求，以及 CP 1707 第 44 页的"满足签证要求"，本工具未核实。',
            'Page 44 of the government response to the consultation (CP 1707) does not mention the strengthened minimum requirements; the government response to Recommendation 4 of the Home Affairs Committee report (HC 801) states that this group must meet the strengthened minimum requirements that apply generally under Earned Settlement, consistent with Table 1 of CP 1707, “all mandatory requirements apply to all settlement pathways” (p46). The salary, sponsorship and employment requirements in HC 801, and whether the visa requirements on page 44 of CP 1707 are met, are not checked by this tool.',
          ),
        ],
      };
    }
    const late = missingCos && lateStartHint(L, missingCos, cutoff);
    return {
      status: 'UNKNOWN',
      explanation:
        // An earlier grant without a SOC code may start the period.
        (windowed || start < inJob
          ? L(
              `${scope}自 ${start} 起，位于截止点 ${cutoff} 当日或之后。HC 791 的 SW 21.2(a) 以截止前递交的申请为准，仅凭许可起始日无法确定申请是否早于截止点。`,
              `${scope} starts on ${start}, on or after the ${cutoff} cut-off. HC 791 SW 21.2(a) turns on an application made before the cut-off, and the permission start date alone cannot show whether it was.`,
            )
          : L(
              `Table 3a 职业的连续 Skilled Worker 许可自 ${inJob} 起，位于截止点 ${cutoff} 当日或之后。HC 791 的 SW 21.2(a) 以截止前递交的申请为准，仅凭许可起始日无法确定申请是否早于截止点。`,
              `Continuous Skilled Worker permission in Table 3a jobs starts on ${inJob}, on or after the ${cutoff} cut-off. HC 791 SW 21.2(a) turns on an application made before the cut-off, and the permission start date alone cannot show whether it was.`,
            )) +
        (late ?? cosHint(L, missingCos)) +
        socHint(L, false, period.missing),
      ...(late && {
        sources: [...esTransitionalHealthEducation.meta.sources, SW_5_1],
      }),
      assumptions,
    };
  },
);
