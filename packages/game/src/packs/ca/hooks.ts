import type { CaFullResult } from '@uk-immigration/engine';
import { addDays, addMonths, firstWeekday } from '../../calendar';
import type { GameTools } from '../../content-pack';
import type {
  Achievement,
  Activity,
  EndingId,
  GameEvent,
  IsoDate,
  LogEntry,
  Outcome,
  PlaceId,
  Text,
} from '../../model';
import { caBalance as b } from './balance';
import { caCharacters } from './characters';
import {
  caRules,
  filingToday,
  pathwayOf,
  presenceCheck,
  languageYears,
  readyToFile,
  taxFiled,
  testAnswer,
  testAttempts,
  testSittings,
  uncoveredStays,
  type CaEffect,
  type CaFestival,
  type CaState,
  type CaTimeline,
} from './rules';
import { cad, caFish, caItems, caNotices, festivalFoods } from './town';

type CaTools = GameTools<CaTimeline, CaFullResult, CaEffect, CaFestival>;
type CaActivity = Activity<CaEffect, CaFestival>;
const t = (zhCN: string, en: string): Text => ({ zhCN, en });

export const characterOf = (id: string) => {
  const character = caCharacters.find((item) => item.id === id);
  if (!character) throw new Error(`Unknown character: ${id}`);
  return character;
};

const monday = (after: IsoDate) => firstWeekday(after, 1);
// Customary dates, not policy (see caFestivals).
function festivalDate(festival: CaFestival, year: number): IsoDate {
  if (festival === 'heritage-day')
    return monday(monday(monday(`${year}-01-31`)));
  if (festival === 'victoria-day') return monday(`${year}-05-17`);
  if (festival === 'canada-day') return `${year}-07-01`;
  return monday(monday(`${year}-09-30`));
}
const quarterFestival: Record<1 | 2 | 3 | 4, CaFestival> = {
  1: 'heritage-day',
  2: 'victoria-day',
  3: 'canada-day',
  4: 'thanksgiving',
};
export function calendar(state: CaState) {
  const festival = quarterFestival[state.quarter];
  const end = addMonths(state.date, b.monthsPerQuarter);
  for (
    let year = Number(state.date.slice(0, 4));
    year <= Number(end.slice(0, 4));
    year++
  ) {
    const date = festivalDate(festival, year);
    if (date >= state.date && date < end) return { date, festival };
  }
  return { date: addDays(end, -1), festival };
}

const festivalActions: Record<CaFestival, string> = {
  'heritage-day': 'skate',
  'victoria-day': 'kite',
  'canada-day': 'fireworks',
  thanksgiving: 'potluck',
};
const festivalResults: Record<CaFestival, Text> = {
  'heritage-day': t(
    '你扶着利奥的肩膀绕了一整圈冰场。雪槽边，热枫糖浆在雪上凝成一根金色的太妃。',
    'You make a full lap of the rink holding Leo’s shoulder. At the snow trough, hot syrup sets into a golden stick of taffy.',
  ),
  'victoria-day': t(
    '你的风筝一下子被海风拽上了天，线轴在手里呼呼地转。龙虾卷的队伍排到了码头。',
    'The sea breeze snatches your kite straight up and the reel whirs in your hand. The lobster-roll queue reaches the wharf.',
  ),
  'canada-day': t(
    '第一朵烟花在港口上空炸开，所有船一起鸣笛。有人塞给你一块纳奈莫条。',
    'The first firework bursts over the harbour and every boat sounds its horn. Someone presses a Nanaimo bar into your hand.',
  ),
  thanksgiving: t(
    '长桌上摆满了各家的菜。多琳敲敲杯子，请每个人说一件今年感恩的事。',
    'The long table is crowded with everyone’s dishes. Doreen taps her glass and asks each person for one thing they’re thankful for this year.',
  ),
};

const citizenRoute = (state: CaState) =>
  state.timeline.goals[0] === 'CA-RESIDENCY';
/** The citizenship test as it stands today, every sitting counted. */
const testResult = (state: CaState) => {
  const sittings = testSittings(state);
  return sittings.length
    ? testAnswer(sittings)
    : state.timeline.residence?.test;
};
/** Passed, or every chance used (SRC-263): no more test to sit or study for. */
const testClosed = (state: CaState) =>
  state.flags.includes('cit-test-passed') ||
  testResult(state)?.outcome === 'finally-failed';
const testsLeft = (state: CaState) => testAttempts - testSittings(state).length;
/** The citizen's police certificate is asked for and not yet issued. */
const citizenPolicePending = (state: CaState) => {
  const issued = state.timeline.filed?.citizenPolice;
  return !!issued && issued > state.day.date;
};
/** A stay home that needs a police certificate before signing (CA-R15). */
const citizenPoliceDue = (state: CaState) =>
  citizenRoute(state) &&
  !citizenPolicePending(state) &&
  uncoveredStays(state.timeline).length > 0 &&
  filingToday(state)?.checks.find((check) => check.id === 'CA-R15')?.status !==
    'MET';
/** An Indian police certificate is asked for and not yet issued. */
const policePending = (state: CaState) =>
  (state.timeline.federal?.principal?.foreignStays ?? []).some(
    (stay) =>
      !!stay.certificateIssued && stay.certificateIssued > state.day.date,
  );
/**
 * A stay abroad that needs an Indian police certificate before filing:
 * CA-R26 if filed today, which leaves the biometrics out (filingToday).
 */
const policeDue = (state: CaState) =>
  !citizenRoute(state) &&
  !policePending(state) &&
  filingToday(state)?.checks.find((check) => check.id === 'CA-R26')?.status !==
    'MET';
/** A CELPIP result that would no longer count if filed today (CA-R58). */
const languageLapsed = (state: CaState) =>
  state.flags.includes('language-tested') &&
  filingToday(state)?.checks.find((check) => check.id === 'CA-R58')?.status ===
    'NOT_MET';

export function actionAvailable(
  state: CaState,
  action: CaActivity,
  { affordable }: CaTools,
): boolean | undefined {
  const atlantic = state.timeline.atlantic;
  const flags = state.flags;
  switch (action.id) {
    case 'settle':
      return affordable(state, action.effects) && readyToFile(state);
    case 'apply-citizenship':
      return (
        !flags.includes('cit-applied') &&
        affordable(state, action.effects) &&
        readyToFile(state)
      );
    case 'cit-test':
      return !testClosed(state);
    case 'permanent-post':
      return !atlantic?.offer;
    case 'settlement-plan':
      return !atlantic?.settlementPlanGivenToEmployer;
    case 'endorsement-request':
      // A new request once an endorsement has lapsed unused.
      return (
        !flags.includes('endorsement-requested') &&
        (!atlantic?.endorsement ||
          atlantic.endorsement.expires < state.day.date)
      );
    case 'police-request':
      return policeDue(state);
    case 'cit-police-request':
      return citizenPoliceDue(state);
    case 'exam':
      // Retake once a result is no longer valid for filing today (SRC-270).
      return (
        (!flags.includes('language-tested') || languageLapsed(state)) &&
        affordable(state, action.effects)
      );
    case 'tax-return':
      return (
        state.quarter === 2 &&
        !taxFiled(state.timeline, Number(state.day.date.slice(0, 4)) - 1)
      );
    case 'class':
      if (state.day.kind === 'workday' && state.day.minute < 1050) return false;
      return;
    case 'civics':
    case 'civics-home':
    case 'citizenship-class':
      return citizenRoute(state) && !testClosed(state);
  }
}

export function actionDetails(state: CaState, action: CaActivity): void {
  if (action.id === 'exam') {
    if (state.stats.english >= b.englishTestScore)
      action.effects = [...action.effects, { type: 'languageTest' }];
    action.note = t(
      `游戏内英语 ${state.stats.english} / ${b.englishTestScore}。通过后按聘书岗位要求的等级记为 CLB 成绩（SRC-270 aip-language）。`,
      `In-game English ${state.stats.english} / ${b.englishTestScore}. A pass records CLB levels at what the offered job needs (SRC-270 aip-language).`,
    );
  }
  if (action.id === 'cit-test') {
    action.effects = [
      {
        type: 'citizenshipTest',
        passed: state.stats.civics >= b.civicsTestScore,
      },
    ];
    action.note = t(
      `游戏内公民知识 ${state.stats.civics} / ${b.civicsTestScore}。考试共 ${testAttempts} 次机会，还剩 ${testsLeft(state)} 次（SRC-263）。`,
      `In-game civics ${state.stats.civics} / ${b.civicsTestScore}. The test gives ${testAttempts} chances; ${testsLeft(state)} left (SRC-263).`,
    );
  }
}

/** Cards that read the character's own record. */
export function eventView(
  state: CaState,
  event: GameEvent<CaEffect, CaFestival>,
): GameEvent<CaEffect, CaFestival> {
  if (event.id === 'system-test-failed') {
    const left = testsLeft(state);
    return {
      ...event,
      text: t(
        `这次入籍考试没过。考试一共 ${testAttempts} 次机会（SRC-263），还剩 ${left} 次。考官建议先把历史和政府那几章再看一遍。`,
        `You didn’t pass this citizenship test. There are ${testAttempts} chances in all (SRC-263), and ${left} left. The officer suggests rereading the history and government chapters.`,
      ),
    };
  }
  if (event.id === 'ca-endorsement-letter') {
    // Saves from before requests were recorded: see the endorsement effect.
    const recorded = state.timeline.atlantic?.endorsement?.expires;
    const expires =
      recorded && recorded >= state.date
        ? recorded
        : addMonths(state.date, b.endorsementMonths);
    return {
      ...event,
      text: t(
        `信封上印着新斯科舍省的徽章。人事部转来的信里写着：你的大西洋项目担保（endorsement）已经签发，证书 ${expires} 到期。游戏设定：省里会批准，证书在签发后 ${b.endorsementMonths} 个月到期。`,
        `The envelope carries the Nova Scotia crest. HR forwards it: your Atlantic Immigration Program endorsement has been issued, and the certificate expires on ${expires}. Game setting: the province approves it, and the certificate expires ${b.endorsementMonths} months after it is issued.`,
      ),
    };
  }
  return event;
}

/**
 * A story that ends in town is assessed on its last day. The oath makes her
 * a citizen, who is no longer a permanent resident (SRC-265), so that story
 * reviews the citizenship application as it stood the day before.
 */
export function beforeAction(state: CaState, action: CaActivity): void {
  if (!action.effects.some((effect) => effect.type === 'ending')) return;
  state.timeline.endedOn =
    action.id === 'oath' ? addDays(state.day.date, -1) : state.day.date;
  state.result = caRules.evaluate(state);
}

export function actionFlags(action: CaActivity): string[] | undefined {
  if (action.id === 'endorsement-request')
    return ['endorsement-requested', 'quarter-endorsement-requested'];
  if (action.id === 'police-request')
    return ['police-requested', 'quarter-police-requested'];
  if (action.id === 'kitchen-party') return ['kitchen-party'];
}

export function afterAction(
  state: CaState,
  next: CaState & { outcome: Outcome },
  action: CaActivity,
  log: LogEntry,
  { applyEffects, setFlags }: CaTools,
): void {
  if (action.id === 'board') {
    const posted = caNotices.filter((notice) =>
      next.flags.includes(`quarter-board-${notice.id}`),
    );
    if (posted.length)
      next.outcome.text = {
        zhCN: posted.map((notice) => notice.text.zhCN).join('\n'),
        en: posted.map((notice) => notice.text.en).join('\n'),
      };
  }
  if (action.id === 'permanent-post')
    next.outcome.text = t(
      '人事部的琳达把聘书推过来：长期全职，护理助理。「欢迎留下来。」',
      'Linda in HR slides the letter across: permanent, full-time, continuing care assistant. “Glad you’re staying.”',
    );
  if (action.id === 'settlement-plan')
    next.outcome.text = t(
      '法蒂玛把安家计划打印出来，上面列着英语课、驾照和家庭医生的去处。你把副本交给了医院人事部。',
      'Fatima prints your settlement plan: English classes, a driver’s licence, a family doctor. A copy goes to hospital HR.',
    );
  if (action.id === 'apply-citizenship')
    next.outcome.text = t(
      '你在申请表最后一页签了名，付完费，把回执拍照发给了妈妈。',
      'You sign the last page, pay the fees and send Mum a photo of the receipt.',
    );
  if (action.id === 'cit-test' && next.flags.includes('cit-test-passed'))
    next.outcome.text = t(
      '屏幕上跳出「通过」。考官和你握了握手：「仪式见。」',
      'The screen says “Pass”. The officer shakes your hand. “See you at the ceremony.”',
    );
  const festival = next.day.festival;
  if (
    festival &&
    (action.id === 'festival' || action.id === festivalActions[festival])
  ) {
    setFlags(next, [`visited-festival:${festival}`]);
    if (action.id !== 'festival') {
      const food = festivalFoods[festival];
      applyEffects(next, [{ type: 'item', item: food, delta: 1 }]);
      next.outcome.items = { [food]: 1 };
      next.outcome.text = festivalResults[festival];
    }
  }
}

export function afterActionAwards(
  state: CaState,
  next: CaState & { outcome: Outcome },
  action: CaActivity,
  log: LogEntry,
): void {
  if (action.id === 'exam') {
    if (state.stats.english >= b.englishTestScore) {
      next.outcome.text = t(
        'CELPIP 成绩出来了，四项都够。成绩单收进文件夹，和毕业证放在一起。',
        'The CELPIP results are in, and all four skills are enough. The report goes into the folder beside your diploma.',
      );
    } else {
      next.eventQueue.unshift('system-exam-failed');
      next.outcome.text = t(
        `英语考试还差一点（游戏内英语 ${state.stats.english} / ${b.englishTestScore}）。`,
        `Not quite there yet (in-game English ${state.stats.english} / ${b.englishTestScore}).`,
      );
    }
    log.text = next.outcome.text;
  }
  if (action.id === 'cit-test' && state.stats.civics < b.civicsTestScore) {
    const left = testsLeft(next);
    next.eventQueue.unshift(left ? 'system-test-failed' : 'system-test-final');
    next.outcome.text = left
      ? t(
          `入籍考试差几题（游戏内公民知识 ${state.stats.civics} / ${b.civicsTestScore}），还剩 ${left} 次机会。`,
          `A few questions short (in-game civics ${state.stats.civics} / ${b.civicsTestScore}); ${left} chance${left === 1 ? '' : 's'} left.`,
        )
      : t(
          `入籍考试差几题（游戏内公民知识 ${state.stats.civics} / ${b.civicsTestScore}），${testAttempts} 次机会都用完了。`,
          `A few questions short (in-game civics ${state.stats.civics} / ${b.civicsTestScore}), and all ${testAttempts} chances are used.`,
        );
    log.text = next.outcome.text;
  }
}

/** Requests made last quarter come back by post at the start of this one. */
export function afterQuarter(state: CaState): void {
  const flags = state.flags;
  const letters: [boolean, string][] = [
    [flags.includes('endorsement-requested'), 'ca-endorsement-letter'],
    [
      (state.timeline.federal?.principal?.foreignStays ?? []).some(
        (stay) => stay.certificateIssued === state.date,
      ) ||
        // Saves from before requests were recorded.
        (flags.includes('police-requested') &&
          !flags.includes('police-certificate') &&
          !state.timeline.federal?.principal?.foreignStays?.some(
            (stay) => stay.certificateIssued,
          )),
      'ca-police-letter',
    ],
    [
      state.timeline.filed?.citizenPolice === state.date,
      'ca-cit-police-letter',
    ],
    [
      flags.includes('cit-applied') && !flags.includes('cit-test-invited'),
      'ca-test-invitation',
    ],
    [
      flags.includes('cit-test-passed') &&
        !flags.includes('cit-ceremony-invited'),
      'ca-ceremony-invitation',
    ],
  ];
  for (const [due, id] of letters)
    if (due && !state.eventQueue.includes(id)) state.eventQueue.push(id);
}

/** The next step on the character's route, shown at the IRCC office. */
export function nextStep(state: CaState): Text | undefined {
  const flags = state.flags;
  if (citizenRoute(state)) {
    if (flags.includes('cit-ceremony-invited')) return;
    if (flags.includes('cit-test-passed'))
      return t(
        '考试通过了，等 IRCC 寄来宣誓仪式通知。',
        'You passed. Watch the post for the oath ceremony invitation.',
      );
    if (testResult(state)?.outcome === 'finally-failed')
      return t(
        `${testAttempts} 次入籍考试机会都没通过（SRC-263），本局的评估把公民知识考试判为未满足，这是本局的最终结果。之后怎么处理，游戏没有收录。`,
        `All ${testAttempts} citizenship test chances were used without a pass (SRC-263), so this game’s assessment finds the test not met; that is the final result in this game. The game does not cover what follows.`,
      );
    if (flags.includes('cit-test-invited')) return;
    if (flags.includes('cit-applied'))
      return t(
        '申请已受理，等 IRCC 寄来入籍考试通知。',
        'Your application is in. Watch the post for the test invitation.',
      );
    if (readyToFile(state)) return;
    if (citizenPoliceDue(state))
      return t(
        '在中国住满半年的那次探亲要附中国的无犯罪证明，先去图书馆在线申请。',
        'Your long stay in China needs a Chinese police certificate: request it at the library first.',
      );
    if (citizenPolicePending(state))
      return t(
        '中国的无犯罪证明下一季寄到，到时再来签署入籍申请。',
        'Your Chinese police certificate arrives next quarter; come back then to sign.',
      );
    const date = presenceCheck(
      pathwayOf(state.result, 'CA-CITIZENSHIP'),
    )?.earliestDate;
    return date
      ? t(
          `实际居住天数最早 ${date} 满足，到时再来签署入籍申请。`,
          `Your physical presence is met from ${date}; come back then to sign.`,
        )
      : t(
          '入籍还有条件没满足，去移民顾问事务所看看评估。',
          'Some citizenship requirements are not met yet; ask the consultant for an assessment.',
        );
  }
  if (readyToFile(state)) return;
  const atlantic = state.timeline.atlantic;
  const steps: Text[] = [];
  if (!atlantic?.offer)
    steps.push(
      t(
        `在医院把事业做到 ${b.offerCareer}，向人事部要长期聘书`,
        `reach career ${b.offerCareer} and ask hospital HR for a permanent offer`,
      ),
    );
  else if (!atlantic.settlementPlanGivenToEmployer)
    steps.push(
      t(
        '去安家服务中心做安家计划',
        'make a settlement plan at the newcomer centre',
      ),
    );
  else if (flags.includes('endorsement-requested'))
    steps.push(t('等省担保信寄到', 'wait for the endorsement letter'));
  else if (
    !atlantic.endorsement ||
    atlantic.endorsement.expires < state.day.date
  )
    steps.push(
      t(
        '请医院人事部申请省担保',
        'ask hospital HR to apply for the endorsement',
      ),
    );
  if (!flags.includes('language-tested'))
    steps.push(t('在社区学院考 CELPIP', 'sit CELPIP at the community college'));
  else if (languageLapsed(state))
    steps.push(
      t(
        `CELPIP 成绩已超过 ${languageYears} 年有效期（SRC-268），到社区学院重考 CELPIP`,
        `your CELPIP result is past its ${languageYears}-year validity (SRC-268), so retake CELPIP at the community college`,
      ),
    );
  if (policePending(state))
    steps.push(t('等无犯罪证明寄到', 'wait for the police certificate'));
  else if (policeDue(state))
    steps.push(
      t(
        '在图书馆申请印度无犯罪证明',
        'request the Indian police certificate at the library',
      ),
    );
  if (!steps.length)
    steps.push(
      t(
        '去移民顾问事务所看看还差什么',
        'ask the consultant what is still missing',
      ),
    );
  return {
    zhCN: `递交大西洋项目申请前还要：${steps.map((step) => step.zhCN).join('；')}。`,
    en: `Before you can file for the Atlantic program: ${steps.map((step) => step.en).join('; ')}.`,
  };
}

export function shopStock(state: CaState, place: PlaceId) {
  const stock = (ids: string[]) =>
    caItems.filter((item) => ids.includes(item.id));
  if (place === 'green' && state.day.festival)
    return stock([festivalFoods[state.day.festival]]);
  if (place === 'cafe') return stock(['double-double', 'maple-doughnut']);
  if (place === 'market')
    return stock(['oatcakes', 'blueberries', 'maple-syrup', 'flowers']);
  if (place !== 'shop') return [];
  return caItems.filter(
    (item) =>
      item.price !== undefined &&
      (item.grows
        ? item.grows.seasons.includes(state.quarter)
        : ['maple-doughnut', 'maple-syrup', 'flowers'].includes(item.id)),
  );
}

export function catchItem(state: CaState, { random }: CaTools) {
  // Mackerel school into the harbour in summer; flounder lie on the bottom
  // in the cold months; striped bass follow the tide in spring and summer.
  const fish = caFish.map(([id]) => id as string);
  const choices =
    state.quarter === 1
      ? ['flounder', 'pollock']
      : state.quarter === 3
        ? ['mackerel', 'striped-bass', 'pollock']
        : state.day.weather === 'rain'
          ? ['pollock', 'flounder']
          : ['mackerel', 'pollock', 'flounder', 'striped-bass'];
  const junk = random(state) < b.fishingJunkChance;
  const available = junk
    ? ['old-boot', 'shopping-trolley']
    : choices.filter((id) => fish.includes(id));
  return {
    item: available[Math.floor(random(state) * available.length)],
    junk,
  };
}

export function routine(
  state: () => CaState,
  run: (id: string, place: PlaceId, minute: number) => void,
): void {
  if (state().day.kind === 'workday') {
    run('work', 'work', 540);
    if (state().pendingEvent) return;
    if (!state().day.done.includes('auto-evening')) {
      const study =
        citizenRoute(state()) &&
        !testClosed(state()) &&
        state().stats.civics < b.civicsTestScore;
      const evening = study
        ? 'civics'
        : !citizenRoute(state()) &&
            state().stats.english < b.englishTestScore &&
            state().stats.money >= b.classCost
          ? 'class'
          : state().stats.mood < b.routineMoodTarget
            ? 'relax'
            : 'bench';
      run(
        evening,
        { civics: 'library', class: 'college', relax: 'pub', bench: 'bench' }[
          evening
        ]!,
        1080,
      );
      if (
        state().day.done.includes(evening) ||
        state().day.done.includes(`auto-${evening}`)
      )
        state().day.done.push('auto-evening');
    }
  } else if (state().day.kind === 'weekend') {
    run('rest', 'home', b.wakeMinute);
    if (state().pendingEvent) return;
    if (state().stats.health < b.routineHealthTarget) run('nap', 'home', 600);
    if (state().pendingEvent) return;
    if (state().stats.mood < b.routineMoodTarget) run('bench', 'bench', 660);
  } else run('festival', 'green', b.festivalStart);
}

export function endingText(state: CaState, ending: EndingId): Text {
  const character = characterOf(state.characterId);
  const texts: Record<EndingId, Text> = {
    settled: character.settlement,
    left: t(
      '行李箱合上，渡轮最后一次驶过港口。你选择离开加拿大，这局生活到这里收好。',
      'The suitcase closes and the ferry crosses the harbour one last time. You chose to leave Canada, ending this game.',
    ),
    overstayed: t(
      '工作许可到期了，大西洋项目的申请还没递出去，这段枫港生活在这里结束。\n下一局可以留意顶栏的剩余月数，先把聘书、安家计划和担保办齐。',
      'Your work permit ended before the Atlantic application went in, ending this game.\nNext time, watch the months left in the top bar and line up the offer, settlement plan and endorsement first.',
    ),
    criminal: t(
      '一项记录让审查停了下来，故事在这里停笔。',
      'A record halts the review, and the story stops here.',
    ),
    timeout: timeoutText(state),
  };
  return texts[ending];
}

/** The time limit, told by how far the citizenship application got. */
function timeoutText(state: CaState): Text {
  const flags = state.flags;
  if (flags.includes('cit-ceremony-invited'))
    return t(
      '宣誓仪式的通知已经到了，可这局在宣誓之前走到了时间尽头，枫港的日记在这里合上。',
      'The oath ceremony invitation has come, but this game reached its time limit before the oath, and the Maple Harbour diary closes here.',
    );
  if (flags.includes('cit-test-passed'))
    return t(
      '入籍考试已经通过，还在等宣誓仪式的通知，这局却走到了时间尽头，枫港的日记在这里合上。',
      'You passed the test and are waiting for the oath ceremony invitation, but this game has reached its time limit, and the Maple Harbour diary closes here.',
    );
  if (testResult(state)?.outcome === 'finally-failed')
    return t(
      `入籍考试的 ${testAttempts} 次机会都用完了。这局走到了时间尽头，枫港的日记在这里合上。`,
      `You used all ${testAttempts} chances at the citizenship test. This game has reached its time limit, and the Maple Harbour diary closes here.`,
    );
  if (flags.includes('cit-applied'))
    return t(
      '入籍申请已经签署递交，入籍考试还没有通过。这局走到了时间尽头，枫港的日记在这里合上。',
      'Your citizenship application is signed and in, but the test is not passed yet. This game has reached its time limit, and the Maple Harbour diary closes here.',
    );
  return t(
    '申请表还在抽屉里。这局走到了时间尽头，枫港的日记在这里合上。',
    'The application is still in the drawer. This game has reached its time limit, and the Maple Harbour diary closes here.',
  );
}

export function ledgerText(state: CaState): Text {
  return t(
    `账户最后是 ${cad(state.stats.money)}，还有账户算不清的牵挂。`,
    `The account ends at ${cad(state.stats.money)}, alongside things it cannot count.`,
  );
}

export const caAchievements: Achievement<
  CaTimeline,
  CaFullResult,
  CaFestival
>[] = [
  {
    id: 'ca-skater',
    name: t('冰上的第一圈', 'First lap on the ice'),
    description: t(
      '在传统日的海滨冰场溜过冰。',
      'Skated the waterfront rink on Heritage Day.',
    ),
    check: (state) => state.flags.includes('visited-festival:heritage-day'),
  },
  {
    id: 'ca-four-festivals',
    name: t('四季的枫港', 'Maple Harbour in four seasons'),
    description: t(
      '传统日、维多利亚日、加拿大日、感恩节都去过。',
      'Joined Heritage Day, Victoria Day, Canada Day and Thanksgiving.',
    ),
    check: (state) =>
      (
        ['heritage-day', 'victoria-day', 'canada-day', 'thanksgiving'] as const
      ).every((festival) =>
        state.flags.includes(`visited-festival:${festival}`),
      ),
  },
  {
    id: 'ca-kitchen-party',
    name: t('跺脚的夜晚', 'A night of stomping'),
    description: t(
      '在咸海鸥的厨房派对上跳过舞。',
      'Danced at a Salty Gull kitchen party.',
    ),
    check: (state) => state.flags.includes('kitchen-party'),
  },
  {
    id: 'ca-striped-bass',
    name: t('追潮的条纹鲈', 'Striped bass on the tide'),
    description: t(
      '在钓鱼码头钓到条纹鲈。',
      'Caught a striped bass off the wharf.',
    ),
    check: (state) =>
      !!state.lifeRecords?.fish.some(
        (record) => record.itemId === 'striped-bass',
      ),
  },
  {
    id: 'ca-wharf-friend',
    name: t('码头老友', 'Friends on the wharf'),
    description: t('和格里成为老朋友。', 'Became good friends with Gerry.'),
    check: (state) => (state.friendship.gerry ?? 0) >= 500,
  },
  {
    id: 'ca-papers',
    name: t('文件夹装满了', 'A full folder'),
    description: t(
      '通过英语考试或入籍考试。',
      'Passed the English test or the citizenship test.',
    ),
    check: (state) =>
      state.flags.includes('language-tested') ||
      state.flags.includes('cit-test-passed'),
  },
];
