import {
  currentLaw2026_11 as cl,
  earnedSettlement2026_11 as es,
} from '@uk-immigration/policy-data';
import { addDays, addYears, fullYears } from '../../dates';
import {
  continuousRun,
  episodeOn,
  firstDue,
  timelineAtFiling,
} from '../../residence';
import { defineRule, textFor } from '../../rule';
import type { CefrLevel } from '@uk-immigration/policy-data';
import {
  CEFR_ORDER,
  meetsCefr,
  nationalityMeetsEnglish,
  nationalityProofAssumption,
} from '../es-requirements';
import { monthIn } from '../es-residence';
import type {
  ImmigrationEpisode,
  IsoDate,
  PersonTimeline,
  RuleContext,
  RuleResult,
} from '../../types';
import {
  RULE_SET,
  globalTalentDependant,
  nationalityEnglishSource,
  onFamilyChild,
  onFamilyPartnerFiveYear,
  onFamilyPartnerTenYear,
  onFiveYearFamilyChild,
  onGlobalTalent,
  onInnovatorFounder,
  onPrivateLife,
  onProtection,
  onSkilledWorker,
  onSkilledWorkerChild,
  onSkilledWorkerPartner,
  onUkAncestry,
  usesSkilledWorkerChildBirth,
} from './shared';

/** Exempt from the settlement English requirement by age on `date` (EL 1.1). */
export function ageExempt(timeline: PersonTimeline, date: IsoDate): boolean {
  const age = fullYears(timeline.dateOfBirth, date);
  return (
    age < cl.values.settlementMinorAge.value ||
    age >= cl.values.settlementExemptionAge.value
  );
}

/**
 * `date` if within the time a Long Residence projection can look ahead, its
 * full period from the simulation date, or by `until`: an exemption can be
 * decades away (contracts §23).
 */
const inSight = (
  date: IsoDate,
  simulationDate: IsoDate,
  until: IsoDate = '',
) =>
  date <=
    addYears(simulationDate, cl.values.longResidenceQualifyingYears.value) ||
  date <= until
    ? date
    : undefined;

/** The first day of the exemption for older applicants (EL 1.1(a), KOL 1.1(a)). */
export function exemptAgeFrom(
  { timeline, simulationDate }: RuleContext,
  until?: IsoDate,
): IsoDate | undefined {
  const birthday = addYears(
    timeline.dateOfBirth,
    cl.values.settlementExemptionAge.value,
  );
  // fullYears can reach the new age on 1 March for a leap-day birth.
  return inSight(
    ageExempt(timeline, birthday) ? birthday : addDays(birthday, 1),
    simulationDate,
    until,
  );
}

type Counts = (episode: ImmigrationEpisode) => boolean;

/**
 * When fifteen years are complete for the run of permissions held on `day`: "a
 * continuous period of 15 years in the UK with permission" (EL 1.1(d)(i)) or
 * "continuous leave" (KoLL 3.2), so one day without any starts them again. What
 * CR 4.1(d) leaves out is for the qualifying period of the routes it names.
 */
function fifteenYearsOn(
  timeline: PersonTimeline,
  day: IsoDate,
  counts: Counts,
): IsoDate | undefined {
  const [first] = continuousRun(
    timelineAtFiling(timeline, day),
    day,
    counts,
    () => false,
  ).episodes;
  return (
    first &&
    addYears(first.validFrom, cl.values.settlementEnglishExceptionYears.value)
  );
}

/**
 * The first day the 15-year exception can apply. For someone it is not for,
 * the same length of residence: an assessment on that day tells.
 */
export function fifteenYearsFrom(
  ctx: RuleContext,
  until?: IsoDate,
): IsoDate | undefined {
  const { timeline, simulationDate } = ctx;
  const { counts, adult = '' } = fifteenYears(ctx) ?? { counts: () => true };
  const complete = firstDue(timeline, simulationDate, (day) =>
    fifteenYearsOn(timeline, day, counts),
  );
  return (
    complete &&
    inSight(complete > adult ? complete : adult, simulationDate, until)
  );
}

/** Whether that exception may apply to a filing on `date`. */
export const mayBeExcepted = (ctx: RuleContext, date: IsoDate) => {
  const exception = fifteenYears(ctx);
  if (!exception) return false;
  const { counts, adult = '' } = exception;
  const complete = fifteenYearsOn(ctx.timeline, date, counts);
  return !!complete && complete <= date && adult <= date;
};

export type SettlementLanguageRoute = 'LONG_RESIDENCE' | 'UK_ANCESTRY';
type Verdict = Omit<RuleResult, 'sources'> &
  Partial<Pick<RuleResult, 'sources'>>;

/**
 * Whether the 15-year exception is for them, as a partner or child: EL 1.1(d),
 * KOL 1.1(d), or for Appendix KoLL cases, KoLL 3.2/4.14. Which permissions
 * count, and the day from which they are an adult where that matters.
 */
function fifteenYears(
  ctx: RuleContext,
): { counts: Counts; adult?: IsoDate; basis: string } | undefined {
  const { timeline, simulationDate } = ctx;
  const fiveYearPartner = onFamilyPartnerFiveYear(timeline, simulationDate);
  const fiveYearChild = onFiveYearFamilyChild(ctx);
  const koll = fiveYearPartner || fiveYearChild;
  const current = episodeOn(timeline, simulationDate);
  const elApplicant =
    onFamilyPartnerTenYear(timeline, simulationDate) ||
    onFamilyChild(timeline, simulationDate) ||
    onSkilledWorkerPartner(timeline, simulationDate) ||
    onSkilledWorkerChild(timeline, simulationDate) ||
    usesSkilledWorkerChildBirth(
      timeline,
      ctx.principal?.timeline,
      simulationDate,
    ) ||
    globalTalentDependant(timeline, simulationDate) !== undefined ||
    (current?.route === 'HONG_KONG_BNO' &&
      current.role === 'DEPENDANT' &&
      (current.dependantOf === 'PARTNER' || current.dependantOf === 'PARENT'));
  if (koll ? nationalityMeetsEnglish(timeline) : !elApplicant) return undefined;

  const counts = (e: ImmigrationEpisode) =>
    !koll ||
    (e.route === 'FAMILY_PARTNER_OR_PARENT' &&
      (fiveYearPartner
        ? e.role === 'MAIN' &&
          (e.familyPermission === 'PARTNER_FIVE_YEAR' ||
            e.familyPermission === 'PARTNER_TEN_YEAR')
        : e.role === 'DEPENDANT' && e.dependantOf === 'PARENT'));
  if (!current || !counts(current)) return undefined;
  return koll
    ? { counts, basis: 'KoLL 3.2, 4.14' }
    : {
        counts,
        adult: addDays(
          addYears(timeline.dateOfBirth, cl.values.settlementMinorAge.value),
          1,
        ),
        basis: 'EL 1.1(d), KOL 1.1(d)',
      };
}

function fifteenYearException(
  ctx: RuleContext,
  applicationDate: IsoDate,
  override?: SettlementLanguageRoute,
): Verdict | undefined {
  if (override || !mayBeExcepted(ctx, applicationDate)) return undefined;
  const { basis } = fifteenYears(ctx)!;
  const L = textFor(ctx);
  const years = cl.values.settlementEnglishExceptionYears.value;
  const { applicationsFrom, cefrLevel } =
    cl.values.familyPartnerSettlementEnglish.value;
  const level =
    applicationDate >= applicationsFrom
      ? cefrLevel
      : cl.values.familyPartnerSettlementEnglishBefore.value;
  const evidence = ctx.timeline.englishFifteenYearException;
  if (
    evidence?.applicationDate === applicationDate &&
    evidence.teacherAssessedAgainst === level
  ) {
    return {
      status: 'PASS',
      explanation: L(
        `按已确认的合格居留、语言资格和教师证明，适用 ${years} 年例外（${basis}）。`,
        `The confirmed qualifying residence, language qualification and teacher evidence support the ${years}-year exception (${basis}).`,
      ),
    };
  }
  return {
    status: 'UNKNOWN',
    explanation: L(
      `可能适用 ${years} 年例外。请确认合格在英居留、A2 口语及听力资格，并按申请日核对合格教师出具的 ${level} 评估及指导学时证明（${basis}）。`,
      `The ${years}-year exception may apply. Confirm qualifying residence in the UK, the A2 speaking and listening qualification and evidence from a qualified teacher covering guided learning and the ${level} standard on the date of application (${basis}).`,
    ),
  };
}

/**
 * A Hong Kong BN(O) filing from the month in which the Home Office expects B2
 * (PD-728), by someone not known to have B2 or an exemption. The rules have
 * not changed, so B1 still decides and this only says what is expected.
 */
export function bnoB2Reminder(
  ctx: RuleContext,
  applicationDate: IsoDate,
): string | undefined {
  const { timeline } = ctx;
  const { english } = timeline;
  const b2 = es.values.settlementEnglishLevel.value;
  const fromMonth = es.values.hongKongBnoEnglishB2FromMonth.value;
  if (
    applicationDate < fromMonth ||
    ageExempt(timeline, applicationDate) ||
    nationalityMeetsEnglish(timeline) ||
    (english && ('exempt' in english || meetsCefr(english.cefrLevel, b2)))
  )
    return undefined;
  const L = textFor(ctx);
  const from = monthIn(L, fromMonth);
  const b1 = cl.values.hongKongBnoSettlementEnglish.value;
  return L(
    `内政部预计 ${from}起 BN(O) 定居要 ${b2} 英语，已持签证的人也一样；真改了，${b1} 就不够。`,
    `The Home Office expects BN(O) settlement to need ${b2} English from ${from}, including for people who already hold the visa; once the rules change, ${b1} will not be enough.`,
  );
}

export const clEnglish = defineRule(
  {
    id: 'CL-ENGLISH',
    ruleSetId: RULE_SET,
    title: '定居英语要求',
    titleEn: 'Settlement English requirement',
    sources: [
      { srcId: 'SRC-004', locator: 'SW 22A.1' },
      { srcId: 'SRC-004', locator: 'SW 44.1' },
      { srcId: 'SRC-007', locator: 'p24, APP SW5' },
      { srcId: 'SRC-007', locator: 'pp24–25, APP SW8' },
      { srcId: 'SRC-005', locator: 'LR 13.1' },
      { srcId: 'SRC-020', locator: 'HK 60.1' },
      { srcId: 'SRC-021', locator: 'GT 13.1' },
      { srcId: 'SRC-021', locator: 'GT 32.1' },
      { srcId: 'SRC-022', locator: 'SETF 5.1' },
      { srcId: 'SRC-022', locator: 'SETF 15.1' },
      { srcId: 'SRC-024', locator: 'E-ILRP.1.6' },
      { srcId: 'SRC-025', locator: 'KoLL 2.2' },
      { srcId: 'SRC-025', locator: 'KoLL 3.1' },
      { srcId: 'SRC-029', locator: 'para 298(vii)' },
      { srcId: 'SRC-026', locator: 'UKA 15.1' },
      { srcId: 'SRC-028', locator: 'PL 16.1' },
      { srcId: 'SRC-007', locator: 'EM 5.60' },
      { srcId: 'SRC-014', locator: 'EL 1.1, EL 4.1' },
      { srcId: 'SRC-025', locator: 'KoLL 3.2, 4.8–4.10, 4.14' },
    ],
    pendingDetails: ['PD-072', 'PD-728'],
  },
  settlementEnglish,
);

export function settlementEnglish(
  ctx: RuleContext,
  applicationDate = ctx.simulationDate,
  override?: SettlementLanguageRoute,
): Verdict {
  const { timeline, simulationDate } = ctx;
  const L = textFor(ctx);
  if (ageExempt(timeline, applicationDate)) {
    return {
      status: 'PASS',
      explanation: L(
        `申请日未满 ${cl.values.settlementMinorAge.value} 岁或已满 ${cl.values.settlementExemptionAge.value} 岁，豁免英语要求。`,
        `Under ${cl.values.settlementMinorAge.value} or aged ${cl.values.settlementExemptionAge.value} or over on the date of application: exempt from the English requirement.`,
      ),
    };
  }
  // Every Hong Kong BN(O) applicant (HK 60.1); GT dependants (GT 32.1) and
  // the child of a 10-year partner (SETF 15.1) have their own paragraphs.
  const hk = episodeOn(timeline, simulationDate)?.route === 'HONG_KONG_BNO';
  const gt = onGlobalTalent(timeline, simulationDate);
  const gtDependant =
    globalTalentDependant(timeline, simulationDate) !== undefined;
  const familyChild = onFamilyChild(timeline, simulationDate);
  const familyTen = onFamilyPartnerTenYear(timeline, simulationDate);
  const familyFive = onFamilyPartnerFiveYear(timeline, simulationDate);
  const family = familyTen || familyFive;
  const protection = onProtection(timeline, simulationDate);
  const ancestry = onUkAncestry(timeline, simulationDate);
  const innovator = onInnovatorFounder(timeline, simulationDate);
  const privateLife = onPrivateLife(timeline, simulationDate);
  const sw = onSkilledWorker(timeline, simulationDate);
  // SW 44.1 covers a dependent partner and a dependent child.
  const partner =
    onSkilledWorkerPartner(timeline, simulationDate) ||
    onSkilledWorkerChild(timeline, simulationDate) ||
    usesSkilledWorkerChildBirth(
      timeline,
      ctx.principal?.timeline,
      simulationDate,
    );
  const b2 =
    override === 'LONG_RESIDENCE'
      ? cl.values.longResidenceSettlementEnglish.value
      : override === 'UK_ANCESTRY'
        ? cl.values.ukAncestrySettlementEnglish.value
        : gt || gtDependant
          ? cl.values.globalTalentSettlementEnglish.value
          : ancestry
            ? cl.values.ukAncestrySettlementEnglish.value
            : privateLife
              ? cl.values.privateLifeSettlementEnglish.value
              : family || familyChild
                ? cl.values.familyPartnerSettlementEnglish.value
                : sw
                  ? cl.values.skilledWorkerSettlementEnglish.value
                  : partner
                    ? cl.values.skilledWorkerDependantSettlementEnglish.value
                    : cl.values.longResidenceSettlementEnglish.value;
  const fromB2 = applicationDate >= b2.applicationsFrom;
  const required = override
    ? fromB2
      ? b2.cefrLevel
      : override === 'UK_ANCESTRY'
        ? cl.values.ukAncestrySettlementEnglishBefore.value
        : cl.values.longResidenceSettlementEnglishBefore.value
    : hk
      ? cl.values.hongKongBnoSettlementEnglish.value
      : fromB2
        ? b2.cefrLevel
        : sw
          ? undefined
          : gt || gtDependant
            ? cl.values.globalTalentSettlementEnglishBefore.value
            : ancestry
              ? cl.values.ukAncestrySettlementEnglishBefore.value
              : privateLife
                ? cl.values.privateLifeSettlementEnglishBefore.value
                : family || familyChild
                  ? cl.values.familyPartnerSettlementEnglishBefore.value
                  : partner
                    ? cl.values.skilledWorkerDependantSettlementEnglishBefore
                        .value
                    : cl.values.longResidenceSettlementEnglishBefore.value;
  // Which paragraph sets the level, for the new routes' explanations.
  const basis = override
    ? ` (${override === 'UK_ANCESTRY' ? 'UKA 15.1' : 'LR 13.1'}(${fromB2 ? 'b' : 'a'}))`
    : hk
      ? L(
          '（Appendix Hong Kong BN(O) HK 60.1；HC 1691 的 B2 未覆盖该 Appendix，EM 5.60）',
          ' (Appendix Hong Kong BN(O) HK 60.1; the B2 introduced by HC 1691 does not cover this Appendix, EM 5.60)',
        )
      : gtDependant
        ? L(
            `（Appendix Global Talent GT 32.1(${fromB2 ? 'b' : 'a'})，${b2.applicationsFrom} ${fromB2 ? '起' : '前'}的申请）`,
            ` (Appendix Global Talent GT 32.1(${fromB2 ? 'b' : 'a'}), applications ${fromB2 ? 'from' : 'before'} ${b2.applicationsFrom})`,
          )
        : familyChild
          ? onFiveYearFamilyChild(ctx)
            ? L(
                `（Immigration Rules Part 8 第 298(vii) 段、Appendix KoLL 2.2，${b2.applicationsFrom} ${fromB2 ? '起' : '前'}的申请）`,
                ` (paragraph 298(vii) of Part 8 of the Immigration Rules, Appendix KoLL 2.2; applications ${fromB2 ? 'from' : 'before'} ${b2.applicationsFrom})`,
              )
            : L(
                `（Appendix Settlement Family Life SETF 15.1(${fromB2 ? 'b' : 'a'})，${b2.applicationsFrom} ${fromB2 ? '起' : '前'}的申请）`,
                ` (Appendix Settlement Family Life SETF 15.1(${fromB2 ? 'b' : 'a'}), applications ${fromB2 ? 'from' : 'before'} ${b2.applicationsFrom})`,
              )
          : gt
            ? L(
                `（Appendix Global Talent GT 13.1(${fromB2 ? 'b' : 'a'})，${b2.applicationsFrom} ${fromB2 ? '起' : '前'}的申请）`,
                ` (Appendix Global Talent GT 13.1(${fromB2 ? 'b' : 'a'}), applications ${fromB2 ? 'from' : 'before'} ${b2.applicationsFrom})`,
              )
            : privateLife
              ? L(
                  `（Appendix Private Life PL 16.1(${fromB2 ? 'b' : 'a'})，${b2.applicationsFrom} ${fromB2 ? '起' : '前'}的申请）`,
                  ` (Appendix Private Life PL 16.1(${fromB2 ? 'b' : 'a'}), applications ${fromB2 ? 'from' : 'before'} ${b2.applicationsFrom})`,
                )
              : ancestry
                ? L(
                    `（Appendix UK Ancestry UKA 15.1(${fromB2 ? 'b' : 'a'})，${b2.applicationsFrom} ${fromB2 ? '起' : '前'}的申请）`,
                    ` (Appendix UK Ancestry UKA 15.1(${fromB2 ? 'b' : 'a'}), applications ${fromB2 ? 'from' : 'before'} ${b2.applicationsFrom})`,
                  )
                : familyTen
                  ? L(
                      `（Appendix Settlement Family Life SETF 5.1(${fromB2 ? 'b' : 'a'})，${b2.applicationsFrom} ${fromB2 ? '起' : '前'}的申请）`,
                      ` (Appendix Settlement Family Life SETF 5.1(${fromB2 ? 'b' : 'a'}), applications ${fromB2 ? 'from' : 'before'} ${b2.applicationsFrom})`,
                    )
                  : familyFive
                    ? L(
                        `（Appendix KoLL 2.2，经 E-ILRP.1.6；${b2.applicationsFrom} ${fromB2 ? '起' : '前'}的申请）`,
                        ` (Appendix KoLL 2.2, through E-ILRP.1.6; applications ${fromB2 ? 'from' : 'before'} ${b2.applicationsFrom})`,
                      )
                    : protection
                      ? L(
                          '（Appendix Settlement Protection 未对定居设英语要求，此等级只适用于 Long Residence 10 年路径，PD-072）',
                          ' (Appendix Settlement Protection sets no English requirement for settlement; this level applies only to the 10-year Long Residence pathway, PD-072)',
                        )
                      : innovator
                        ? L(
                            '（Appendix Innovator Founder 未对主申请人定居设英语要求，INNF 15.1–21.6；此等级只适用于 Long Residence 10 年路径）',
                            ' (Appendix Innovator Founder sets no English requirement for a main applicant’s settlement, INNF 15.1–21.6; this level applies only to the 10-year Long Residence pathway)',
                          )
                        : '';
  if (!required) {
    return {
      status: 'PASS',
      explanation: L(
        `申请日早于 ${b2.applicationsFrom}，Appendix Skilled Worker 未对定居另设英语要求（SW 22A.1 的 ${b2.cefrLevel} 只适用于此后的申请）。`,
        `The application date is before ${b2.applicationsFrom}, and Appendix Skilled Worker sets no separate English requirement for settlement (the ${b2.cefrLevel} in SW 22A.1 applies only to later applications).`,
      ),
    };
  }
  const english = timeline.english;
  if (nationalityMeetsEnglish(timeline)) {
    const source = override ? 'EL 4.1' : nationalityEnglishSource(ctx).locator;
    return {
      status: 'PASS',
      explanation: L(
        `申报的国籍 ${timeline.nationality} 可满足英语要求（${source}）。`,
        `The declared nationality ${timeline.nationality} satisfies the English requirement (${source}).`,
      ),
      assumptions: [nationalityProofAssumption(L)],
    };
  }
  const exception = fifteenYearException(ctx, applicationDate, override);
  const reminder =
    hk && !override ? bnoB2Reminder(ctx, applicationDate) : undefined;
  const reminderText = reminder ? L(reminder, ` ${reminder}`) : '';
  // Only results with the reminder cite it: `meta.sources` go to every route.
  const reminderSources = reminder && {
    sources: [
      ...clEnglish.meta.sources,
      { srcId: 'SRC-862', locator: '52172, Answer ¶1–2' },
    ],
  };
  if (!english) {
    if (exception) return exception;
    return {
      status: 'UNKNOWN',
      explanation:
        L(
          `未填写英语水平；定居要求 CEFR ${required}${basis}。`,
          `English level not provided; settlement requires CEFR ${required}${basis}.`,
        ) + reminderText,
      ...reminderSources,
    };
  }
  if ('exempt' in english) {
    return {
      status: 'PASS',
      explanation: L(
        '申报因身心状况豁免英语要求。',
        'Exempt from the English requirement because of a physical or mental condition, as declared.',
      ),
      assumptions: [
        L(
          '身心状况豁免按用户申报，未核实认定标准。',
          'The physical or mental condition exemption is taken as declared; the criteria are not checked.',
        ),
      ],
    };
  }
  return meetsCefr(english.cefrLevel, required)
    ? {
        status: 'PASS',
        explanation:
          L(
            `英语 ${english.cefrLevel}，达到定居要求的 ${required}${basis}。`,
            `English at ${english.cefrLevel}, which meets the ${required} required for settlement${basis}.`,
          ) + reminderText,
        ...reminderSources,
      }
    : (exception ?? {
        status: 'FAIL',
        explanation:
          L(
            `英语 ${english.cefrLevel}，低于定居要求的 ${required}${basis || (required === b2.cefrLevel ? `（${b2.applicationsFrom} 起的申请）` : '')}。`,
            `English at ${english.cefrLevel}, below the ${required} required for settlement${basis || (required === b2.cefrLevel ? ` (applications from ${b2.applicationsFrom})` : '')}.`,
          ) + reminderText,
        ...reminderSources,
      });
}

/** The level settlement needs on `applicationDate`; undefined if none does. */
export function englishNeeded(
  ctx: RuleContext,
  applicationDate: IsoDate,
  override?: SettlementLanguageRoute,
): CefrLevel | undefined {
  const needed = CEFR_ORDER.find((cefrLevel) => {
    const timeline = { ...ctx.timeline, english: { cefrLevel } };
    return (
      settlementEnglish({ ...ctx, timeline }, applicationDate, override)
        .status === 'PASS'
    );
  });
  return needed === CEFR_ORDER[0] ? undefined : needed;
}

export const clKol = defineRule(
  {
    id: 'CL-KOL',
    ruleSetId: RULE_SET,
    title: '通过 Life in the UK 考试',
    titleEn: 'Pass the Life in the UK test',
    sources: [
      { srcId: 'SRC-004', locator: 'SW 23.1' },
      { srcId: 'SRC-004', locator: 'SW 45.1' },
      { srcId: 'SRC-005', locator: 'LR 14.1' },
      { srcId: 'SRC-020', locator: 'HK 61.1' },
      { srcId: 'SRC-021', locator: 'GT 14.1' },
      { srcId: 'SRC-021', locator: 'GT 33.1' },
      { srcId: 'SRC-022', locator: 'SETF 6.1' },
      { srcId: 'SRC-022', locator: 'SETF 16.1' },
      { srcId: 'SRC-025', locator: 'KoLL 2.3' },
      { srcId: 'SRC-025', locator: 'KoLL 3.1' },
      { srcId: 'SRC-029', locator: 'para 298(vii)' },
      { srcId: 'SRC-026', locator: 'UKA 16.1' },
      { srcId: 'SRC-027', locator: 'INNF 20.1' },
      { srcId: 'SRC-028', locator: 'PL 17.1' },
      { srcId: 'SRC-015', locator: 'KOL 1.1' },
      { srcId: 'SRC-014', locator: 'EL 1.1(d)' },
      { srcId: 'SRC-025', locator: 'KoLL 3.2, 4.14' },
      { srcId: 'SRC-015', locator: 'KOL 2.1' },
    ],
    pendingDetails: ['PD-072'],
  },
  settlementKol,
);

export function settlementKol(
  ctx: RuleContext,
  applicationDate = ctx.simulationDate,
  override?: SettlementLanguageRoute,
): Verdict {
  const { timeline, simulationDate } = ctx;
  const L = textFor(ctx);
  if (ageExempt(timeline, applicationDate)) {
    return {
      status: 'PASS',
      explanation: L(
        `申请日未满 ${cl.values.settlementMinorAge.value} 岁或已满 ${cl.values.settlementExemptionAge.value} 岁，豁免 Life in the UK 考试。`,
        `Under ${cl.values.settlementMinorAge.value} or aged ${cl.values.settlementExemptionAge.value} or over on the date of application: exempt from the Life in the UK test.`,
      ),
    };
  }
  const basis = override
    ? ` (${override === 'UK_ANCESTRY' ? 'UKA 16.1' : 'LR 14.1'})`
    : episodeOn(timeline, simulationDate)?.route === 'HONG_KONG_BNO'
      ? L('（HK 61.1）', ' (HK 61.1)')
      : globalTalentDependant(timeline, simulationDate)
        ? L('（GT 33.1）', ' (GT 33.1)')
        : onFamilyChild(timeline, simulationDate)
          ? onFiveYearFamilyChild(ctx)
            ? L(
                '（Immigration Rules Part 8 第 298(vii) 段、Appendix KoLL 2.3）',
                ' (paragraph 298(vii) of Part 8 of the Immigration Rules, Appendix KoLL 2.3)',
              )
            : L('（SETF 16.1）', ' (SETF 16.1)')
          : onGlobalTalent(timeline, simulationDate)
            ? L('（GT 14.1）', ' (GT 14.1)')
            : onUkAncestry(timeline, simulationDate)
              ? L('（UKA 16.1）', ' (UKA 16.1)')
              : onInnovatorFounder(timeline, simulationDate)
                ? L('（INNF 20.1）', ' (INNF 20.1)')
                : onPrivateLife(timeline, simulationDate)
                  ? L('（PL 17.1）', ' (PL 17.1)')
                  : onFamilyPartnerTenYear(timeline, simulationDate)
                    ? L('（SETF 6.1）', ' (SETF 6.1)')
                    : onFamilyPartnerFiveYear(timeline, simulationDate)
                      ? L(
                          '（Appendix KoLL 2.3，经 E-ILRP.1.6）',
                          ' (Appendix KoLL 2.3, through E-ILRP.1.6)',
                        )
                      : onProtection(timeline, simulationDate)
                        ? L(
                            '（Appendix Settlement Protection 未设 Life in the UK 要求，此项只适用于 Long Residence 10 年路径，PD-072）',
                            ' (Appendix Settlement Protection sets no Life in the UK requirement; this applies only to the 10-year Long Residence pathway, PD-072)',
                          )
                        : '';
  const kol = timeline.lifeInTheUk;
  if (!kol) {
    const exception = fifteenYearException(ctx, applicationDate, override);
    if (exception) return exception;
    return {
      status: 'UNKNOWN',
      explanation: L(
        `未填写是否已通过 Life in the UK 考试${basis}。`,
        `You haven’t indicated whether you passed the Life in the UK test${basis}.`,
      ),
    };
  }
  return 'exempt' in kol
    ? {
        status: 'PASS',
        explanation: L(
          '申报因身心状况豁免 Life in the UK 考试。',
          'Exempt from the Life in the UK test because of a physical or mental condition, as declared.',
        ),
        assumptions: [
          L(
            '身心状况豁免按用户申报，未核实认定标准。',
            'The physical or mental condition exemption is taken as declared; the criteria are not checked.',
          ),
        ],
      }
    : {
        status: 'PASS',
        explanation: L(
          `已通过 Life in the UK 考试${basis}。`,
          `Passed the Life in the UK test${basis}.`,
        ),
      };
}
