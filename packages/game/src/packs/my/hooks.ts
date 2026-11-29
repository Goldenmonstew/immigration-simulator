import type { CountryResult } from '@uk-immigration/engine';
import { malaysiaFull2026_11 } from '@uk-immigration/policy-data';
import { addDays, addMonths } from '../../calendar';
import type { GameTools } from '../../content-pack';
import type {
  Achievement,
  Activity,
  StoryEndingId,
  IsoDate,
  LogEntry,
  Outcome,
  PlaceId,
  Text,
} from '../../model';
import { myBalance as b } from './balance';
import { myCharacters } from './characters';
import {
  currentPass,
  pathwayOf,
  passExpired,
  quarterWorkday,
  readyToFile,
  type MyEffect,
  type MyFestival,
  type MyState,
  type MyTimeline,
} from './rules';
import {
  festivalFoods,
  myFish,
  myItems,
  myNotices,
  myPlaces,
  rm,
} from './town';

type MyTools = GameTools<MyTimeline, CountryResult, MyEffect, MyFestival>;
type MyActivity = Activity<MyEffect, MyFestival>;
const t = (zhCN: string, en: string): Text => ({ zhCN, en });
const values = malaysiaFull2026_11.values;

export const characterOf = (id: string) => {
  const character = myCharacters.find((item) => item.id === id);
  if (!character) throw new Error(`Unknown character: ${id}`);
  return character;
};
export const isEmployee = (state: { timeline: MyTimeline }) =>
  state.timeline.pathways[0] === 'my.pr.was';

// Fixed public holidays by custom, not policy (see myFestivals).
const festivalDay: Record<MyFestival, string> = {
  'new-year': '12-31',
  'labour-day': '05-01',
  merdeka: '08-31',
  'malaysia-day': '09-16',
};
const quarterFestival: Record<1 | 2 | 3 | 4, MyFestival> = {
  1: 'new-year',
  2: 'labour-day',
  3: 'merdeka',
  4: 'malaysia-day',
};
export function calendar(state: MyState) {
  const festival = quarterFestival[state.quarter];
  const end = addMonths(state.date, b.monthsPerQuarter);
  for (
    let year = Number(state.date.slice(0, 4));
    year <= Number(end.slice(0, 4));
    year++
  ) {
    const date: IsoDate = `${year}-${festivalDay[festival]}`;
    if (date >= state.date && date < end) return { date, festival };
  }
  return { date: addDays(end, -1), festival };
}

const festivalResults: Record<MyFestival, Text> = {
  'new-year': t(
    '「三、二、一！」烟花在湖面上炸开，艾曼骑在罗哈娜肩上尖叫。林叔给每人发了一块新年饼。',
    '“Three, two, one!” Fireworks burst over the lake and Aiman shrieks on Rohana’s shoulders. Uncle Lim hands everyone kuih bangkit.',
  ),
  'labour-day': t(
    '你们这一队拉赢了！法里德摔在草地上大笑，沙威的沙爹正好烤好。',
    'Your team wins the tug of war! Farid laughs flat on the grass just as Selvam’s satay comes off the grill.',
  ),
  merdeka: t(
    '「Merdeka！Merdeka！Merdeka！」七声喊完，广场上有人哭了，有人笑了。梅姨递来一碗煎蕊。',
    '“Merdeka! Merdeka! Merdeka!” After the seventh shout some cry and some laugh. Aunty Mei hands you a bowl of cendol.',
  ),
  'malaysia-day': t(
    '竹竿夹到了你的脚踝两次，第三次你终于跳过去了。卡玛拉老师带头鼓掌。',
    'The poles catch your ankles twice; the third time you clear them. Cikgu Kamala leads the applause.',
  ),
};
const festivalActions = [
  'countdown',
  'tug-of-war',
  'flag-wave',
  'bamboo-dance',
];

const authorityText = (state: MyState) =>
  isEmployee(state)
    ? t(
        '裁量批准、禁入类别与警方审查、监管机构认可',
        'the decision to grant, prohibited-class and police screening, and regulator recognition',
      )
    : t(
        '裁量批准、禁入类别与警方审查',
        'the decision to grant, and prohibited-class and police screening',
      );

/** The balance left after monthly deductions: a game setting. */
const taxBalance = (state: MyState) => b.taxBalance[state.characterId] ?? 0;

/** The Permit Masuk deposit the engine sets for this nationality, if any. */
const deposit = (state: MyState) =>
  pathwayOf(state.result, state.timeline, 'pr')?.checks.find(
    (check) => check.id === 'my.pr.deposit',
  )?.fee?.amount;

/** Where the pass is renewed: the employer's centre, or immigration. */
export const renewalOffice = (state: MyState): PlaceId =>
  isEmployee(state) ? 'esd' : 'visa';

/**
 * The first day a renewal can go in. An Employment Pass renewal may be filed
 * from `employmentPass.renewalWindowMonths` before expiry while the pass is
 * valid (SRC-540 Q16, Q19 note); no source sets one for the spouse pass, so
 * the game's reminder window stands in.
 */
export function renewalOpens(state: MyState): IsoDate {
  const { to } = currentPass(state);
  return addMonths(
    to,
    -(isEmployee(state)
      ? values.employmentPass.value.renewalWindowMonths
      : b.renewalWindowMonths),
  );
}

/** Whether a renewal can still go in today, before the office closes. */
export function renewalFileableToday(state: MyState): boolean {
  const hours = myPlaces.find((p) => p.id === renewalOffice(state))!.hours!;
  const day = state.day.date;
  return (
    !state.ending &&
    !state.flags.includes('renewal-filed') &&
    day >= renewalOpens(state) &&
    day <= currentPass(state).to &&
    hours.dayKinds!.includes(state.day.kind) &&
    Math.max(state.day.minute, hours.opens) + b.minutes.paperwork <=
      hours.closes
  );
}

/** The last quarter working day on or before the pass's last day. */
export function lastRenewalDay(state: MyState): IsoDate {
  const { to } = currentPass(state);
  let quarter = state.date;
  let last = quarterWorkday(quarter);
  while (quarterWorkday(addMonths(quarter, b.monthsPerQuarter)) <= to) {
    quarter = addMonths(quarter, b.monthsPerQuarter);
    last = quarterWorkday(quarter);
  }
  return last;
}

export function actionAvailable(
  state: MyState,
  action: MyActivity,
  { affordable }: MyTools,
): boolean | undefined {
  // Filing is free: the fee and deposit are paid after approval. The pass
  // must still be valid on the day.
  if (action.id === 'settle') return readyToFile(state) && !passExpired(state);
  if (action.id === 'extend') return renewalFileableToday(state);
  if (action.id === 'exam') return !state.flags.includes('malay-passed');
  const lastYear = Number(state.day.date.slice(0, 4)) - 1;
  if (action.id === 'tax-return')
    return !state.flags.includes(`tax-filed-${lastYear}`);
  if (action.id === 'tax-pay')
    return (
      state.flags.includes(`tax-filed-${lastYear}`) &&
      !state.flags.includes(`tax-paid-${lastYear}`) &&
      affordable(state, [{ type: 'money', delta: -taxBalance(state) }])
    );
  if (
    action.id === 'class' &&
    state.day.kind === 'workday' &&
    state.day.minute < 1050
  )
    return false;
}

// An Employment Pass is renewed by the employer through the expatriate
// services centre; a spouse's pass at the immigration office.
export function actionVenue(state: MyState, action: MyActivity): MyActivity {
  return action.id === 'extend' && isEmployee(state)
    ? { ...action, place: 'esd' }
    : action;
}

export function actionDetails(state: MyState, action: MyActivity): void {
  if (action.id === 'settle') {
    const fee = values.prFeeRm.value;
    const amount = deposit(state);
    const pending = pathwayOf(state.result, state.timeline, 'pr')?.status;
    const authority = authorityText(state);
    action.label = t(
      `递交永久居留申请（获批后领证前缴 ${rm(fee)}${amount ? `、押金 ${rm(amount)}` : ''}，SRC-505 §9；由移民局审查与裁量）`,
      `Apply for permanent residence (${rm(fee)}${amount ? ` and a ${rm(amount)} deposit` : ''} after approval, SRC-505 §9; the department reviews and decides)`,
    );
    if (pending !== 'MET')
      action.note = t(
        `评估里只剩由主管机关个案核对的项目待确认：${authority.zhCN}。游戏不预设这些结论，递交后由移民局审查。费用在获批后、领取 Permit Masuk 前缴付，递交当天不扣款。`,
        `Only checks the authorities make in each case are still open: ${authority.en}. The game does not assume them; the department reviews them after filing. Fees are paid after approval, before the Permit Masuk is issued, so nothing is charged today.`,
      );
  }
  if (action.id === 'extend') {
    const to = currentPass(state).to;
    if (isEmployee(state)) {
      const ep = values.employmentPass.value;
      action.label = t(
        `请公司递交就业准证续签（现准证至 ${to}；期限由外籍人士委员会决定）`,
        `Have your employer file an Employment Pass renewal (current pass to ${to}; the term is the Expatriate Committee’s decision)`,
      );
      action.note = t(
        `就业准证期限 ${ep.minPassMonths} 至 ${ep.maxPassMonths} 个月，视雇佣合同与外籍人士委员会批准（SRC-527 p3）。游戏不模拟审批：递交后记为待决，不预设获批或期限；本游戏未收录续签费用。没有来源说明待决期间原准证是否继续有效，所以到 ${to} 仍未有结果的话，故事就停在这一天，结局写明续签待决、结果未知（不算逾期）。`,
        `An Employment Pass runs ${ep.minPassMonths} to ${ep.maxPassMonths} months, subject to the employment contract and the Expatriate Committee’s approval (SRC-527 p3). The game does not simulate the decision: the renewal is recorded as pending, with no grant or term assumed, and no renewal fee is charged. No source says whether the current pass holds while it is pending, so if there is still no decision by ${to}, the story pauses on that day with the renewal pending and the outcome unknown (not as an overstay).`,
      );
    } else {
      const ltsvp = values.spouseLtsvp.value;
      action.label = t(
        `和伟杰一起递交公民配偶长期社交访问准证续签（现准证至 ${to}）`,
        `File the spouse pass renewal with Daniel (current pass to ${to})`,
      );
      action.note = t(
        `续签须由公民配偶一同到场（SRC-509 续签清单）。准证最长可批 ${ltsvp.maxYears} 年，视批准与遵守条件而定（SRC-509）；每年 ${rm(ltsvp.feePerYearRm)} 的费用是否适用于普通公民配偶待确认（PD-427），游戏递交当天不扣款。游戏不模拟审批：递交后记为待决，不预设获批或期限。没有来源说明待决期间原准证是否继续有效，所以到 ${to} 仍未有结果的话，故事就停在这一天，结局写明续签待决、结果未知（不算逾期）。`,
        `The citizen spouse attends the renewal (SRC-509 renewal checklist). The pass may run up to ${ltsvp.maxYears} years, subject to approval and compliance (SRC-509); whether the ${rm(ltsvp.feePerYearRm)} yearly fee applies to an ordinary citizen’s spouse is not confirmed (PD-427), and nothing is charged today. The game does not simulate the decision: the renewal is recorded as pending, with no grant or term assumed. No source says whether the current pass holds while it is pending, so if there is still no decision by ${to}, the story pauses on that day with the renewal pending and the outcome unknown (not as an overstay).`,
      );
    }
  }
  if (action.id === 'exam') {
    if (state.stats.malay >= b.malayTestScore)
      action.effects = [{ type: 'malayTest' }];
    action.note = t(
      `游戏内马来语 ${state.stats.malay} / ${b.malayTestScore}。通过后问卷里的马来语自评记为「中等」；永久居留只把语言当作审查因素，没有分数门槛。`,
      `In-game Malay ${state.stats.malay} / ${b.malayTestScore}. A pass records your Malay self-rating as moderate; permanent residence weighs language as a factor, with no score threshold.`,
    );
  }
  // The countdown is joined any time from the evening start and runs to the
  // last minute before midnight, so the fireworks show before the day ends.
  if (action.id === 'countdown')
    action.minutes = Math.max(0, b.midnight - 1 - state.day.minute);
  if (action.id === 'tax-return') {
    const year = Number(state.day.date.slice(0, 4)) - 1;
    action.label = t(
      `申报 ${year} 年度个人所得税`,
      `File the ${year} income tax return`,
    );
  }
  if (action.id === 'tax-pay') {
    const year = Number(state.day.date.slice(0, 4)) - 1;
    const due = taxBalance(state);
    action.label = t(
      `缴清 ${year} 年度税款余额（${rm(due)}）`,
      `Settle the ${year} tax balance (${rm(due)})`,
    );
    action.effects = [{ type: 'money', delta: -due }, ...action.effects];
  }
}

// Before the effects run: the ending text reads which application was made.
export function beforeAction(state: MyState, action: MyActivity): void {
  if (action.id === 'settle' && !state.flags.includes('applied-pr'))
    state.flags.push('applied-pr');
}

export function afterAction(
  state: MyState,
  next: MyState & { outcome: Outcome },
  action: MyActivity,
  log: LogEntry,
  { applyEffects, setFlags }: MyTools,
): void {
  if (action.id === 'board') {
    const posted = myNotices.filter((notice) =>
      next.flags.includes(`quarter-board-${notice.id}`),
    );
    if (posted.length)
      next.outcome.text = {
        zhCN: posted.map((notice) => notice.text.zhCN).join('\n'),
        en: posted.map((notice) => notice.text.en).join('\n'),
      };
  }
  if (action.id === 'tax-return')
    next.outcome.text = t(
      '柜台的小姐帮你在电脑上核对了一遍：「好了，回执会寄到你的电邮。」',
      'The officer checks it through with you on screen. “Done. The acknowledgement goes to your email.”',
    );
  if (action.id === 'extend')
    next.outcome.text = t(
      `续签申请递交了，回执上写着"处理中"。在有结果之前，现在的准证到 ${currentPass(next).to}。`,
      `The renewal is filed and the receipt says “in process”. Until there is a decision, the current pass runs to ${currentPass(next).to}.`,
    );
  const festival = next.day.festival;
  if (
    festival &&
    (action.id === 'festival' || festivalActions.includes(action.id))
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
  state: MyState,
  next: MyState & { outcome: Outcome },
  action: MyActivity,
  log: LogEntry,
): void {
  if (action.id !== 'exam') return;
  if (state.stats.malay >= b.malayTestScore) {
    next.outcome.text = t(
      '马来语测验通过了！卡玛拉老师在证书上签名：「Tahniah!」',
      'You passed the Malay test! Cikgu Kamala signs the certificate: “Tahniah!”',
    );
  } else {
    next.eventQueue.unshift('system-exam-failed');
    next.outcome.text = t(
      `测验还差一点（游戏内马来语 ${state.stats.malay} / ${b.malayTestScore}）。`,
      `Not quite there yet (in-game Malay ${state.stats.malay} / ${b.malayTestScore}).`,
    );
  }
  log.text = next.outcome.text;
}

const shopGoods = ['milo', 'kuih', 'pineapple-tarts', 'flowers'];
export function shopStock(state: MyState, place: PlaceId) {
  if (place === 'green' && state.day.festival)
    return myItems.filter(
      (item) => item.id === festivalFoods[state.day.festival!],
    );
  // The night market sells this season's produce, kuih and drinks.
  if (place === 'market')
    return myItems
      .filter(
        (item) =>
          ['kuih', 'milo'].includes(item.id) ||
          (item.kind === 'crop' &&
            myItems.some(
              (seed) =>
                seed.grows?.crop === item.id &&
                seed.grows.seasons.includes(state.quarter),
            )),
      )
      .map((item) =>
        item.price ? item : { ...item, price: b.prices.produce },
      );
  if (place !== 'shop') return [];
  return myItems.filter((item) =>
    item.grows
      ? item.grows.seasons.includes(state.quarter)
      : shopGoods.includes(item.id),
  );
}

export function catchItem(state: MyState, { random }: MyTools) {
  // Catfish and snakehead bite in muddy rain; tilapia and barb in the sun.
  const fish = myFish.map(([id]) => id as string);
  const choices =
    state.day.weather === 'rain'
      ? ['keli', 'haruan', 'tilapia']
      : ['tilapia', 'sebarau', 'haruan', 'keli'];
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
  state: () => MyState,
  run: (id: string, place: PlaceId, minute: number) => void,
): void {
  if (state().day.kind === 'workday') {
    run('work', 'work', 540);
    if (state().pendingEvent) return;
    if (!state().day.done.includes('auto-evening')) {
      const evening =
        state().stats.malay < b.malayTestScore &&
        state().stats.money >= b.classCost
          ? 'class'
          : state().stats.mood < b.routineMoodTarget
            ? 'relax'
            : 'bench';
      run(
        evening,
        evening === 'class' ? 'college' : evening === 'relax' ? 'pub' : 'bench',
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
    if (state().stats.health < b.routineHealthTarget) run('nap', 'home', 840);
    if (state().pendingEvent) return;
    if (state().stats.mood < b.routineMoodTarget) run('bench', 'bench', 1020);
  } else
    run(
      'festival',
      'green',
      state().day.festival === 'new-year' ? b.newYearStart : b.festivalStart,
    );
}

export function endingText(state: MyState, ending: StoryEndingId): Text {
  const character = characterOf(state.characterId);
  const texts: Record<StoryEndingId, Text> = {
    settled: character.settlement,
    left: t(
      '行李箱合上，轻快铁开过湖边。你选择离开马来西亚，这局生活到这里收好。',
      'The suitcase closes and the LRT runs past the lake. You chose to leave Malaysia, ending this game.',
    ),
    overstayed: t(
      '准证到期了还没有续签，这段巴尤花园的生活在这里结束。\n下一局可以留意顶栏的剩余月数，到期前递交续签或永久居留申请。',
      'Your pass ended before you renewed it, ending this game.\nNext time, watch the months left in the top bar and file a renewal or your permanent residence application first.',
    ),
    'decision-pending': t(
      `原准证到 ${currentPass(state).to}（卡面最后一天），续签已经按时递交，还在等主管机关的决定。游戏不替主管机关做决定，也不模拟待决期间可另行申请的准证，故事就停在这一天。`,
      `Your pass ran to ${currentPass(state).to}, the last day on the card. The renewal was filed in time and still awaits the authorities’ decision. The game does not decide for them or simulate any pass you might apply for meanwhile, so the story stops on that day.`,
    ),
    criminal: t(
      '一项记录让审查停了下来，故事在这里停笔。',
      'A record halts the review, and the story stops here.',
    ),
    timeout: readyToFile(state)
      ? t(
          '永久居留的材料都备齐了，却还放在抽屉里。这局走到了时间尽头，巴尤花园的日记在这里合上。',
          'The permanent residence papers are ready but still in the drawer. This game has reached its time limit, and the Taman Bayu diary closes here.',
        )
      : t(
          '永久居留的条件还没凑齐。这局走到了时间尽头，巴尤花园的日记在这里合上。',
          'The permanent residence requirements are not all met yet. This game has reached its time limit, and the Taman Bayu diary closes here.',
        ),
  };
  return texts[ending];
}

export function ledgerText(state: MyState): Text {
  return t(
    `户口里最后是 ${rm(state.stats.money)}，还有许多人情记在心里。`,
    `The account ends at ${rm(state.stats.money)}, alongside kindnesses no bank records.`,
  );
}

export const myAchievements: Achievement<
  MyTimeline,
  CountryResult,
  MyFestival
>[] = [
  {
    id: 'my-merdeka',
    name: t('Merdeka！', 'Merdeka!'),
    description: t(
      '在广场上过了一次国庆日。',
      'Spent Hari Merdeka on the square.',
    ),
    check: (state) => state.flags.includes('visited-festival:merdeka'),
  },
  {
    id: 'my-four-festivals',
    name: t('一年的节日', 'A year of holidays'),
    description: t(
      '跨年、劳动节、国庆日和马来西亚日都去过。',
      'Joined New Year, Labour Day, Hari Merdeka and Malaysia Day.',
    ),
    check: (state) =>
      (['new-year', 'labour-day', 'merdeka', 'malaysia-day'] as const).every(
        (festival) => state.flags.includes(`visited-festival:${festival}`),
      ),
  },
  {
    id: 'my-malay',
    name: t('Boleh!', 'Boleh!'),
    description: t('通过社区马来语测验。', 'Passed the community Malay test.'),
    check: (state) => state.flags.includes('malay-passed'),
  },
  {
    id: 'my-referees',
    name: t('街坊作保', 'Vouched for by neighbours'),
    description: t(
      '两位邻居答应当你的推荐人。',
      'Two neighbours agreed to be your referees.',
    ),
    check: (state) =>
      state.flags.filter((flag) => flag.startsWith('referee-')).length >=
      values.prReferees.value,
  },
  {
    id: 'my-haruan',
    name: t('湖里的生鱼', 'Snakehead from the lake'),
    description: t('在巴尤湖钓到生鱼。', 'Caught a snakehead in Tasik Bayu.'),
    check: (state) =>
      !!state.lifeRecords?.fish.some((record) => record.itemId === 'haruan'),
  },
  {
    id: 'my-regular',
    name: t('嘛嘛档的老熟人', 'A mamak regular'),
    description: t('和沙威成为老朋友。', 'Became good friends with Selvam.'),
    check: (state) => (state.friendship.selvam ?? 0) >= 500,
  },
];

const officeName = (state: MyState) =>
  myPlaces.find((place) => place.id === renewalOffice(state))!.name;
const clock = (minute: number) =>
  `${Math.floor(minute / 60)}:${String(minute % 60).padStart(2, '0')}`;
/** When the renewal office opens, and the latest time to start filing. */
const officeTimes = (state: MyState) => {
  const { opens, closes } = myPlaces.find(
    (p) => p.id === renewalOffice(state),
  )!.hours!;
  return {
    opens: clock(opens),
    latest: clock(closes - b.minutes.paperwork),
  };
};

/**
 * The pass reminder near its end: a renewal pending, today as the last day
 * this game can file it, the first day it opens, or no day left. Nothing
 * while a later quarter still has a working day before the pass ends and
 * the renewal is open or not yet due.
 */
export function renewalNotice(state: MyState): Text | undefined {
  if (state.ending) return undefined;
  const { to } = currentPass(state);
  if (state.flags.includes('renewal-filed'))
    return t(
      `续签已递交，结果未出。现在的准证到 ${to}；游戏不预设获批，到那天仍未有结果的话，故事就停在续签待决（不算逾期）。`,
      `Your renewal is filed and undecided. The current pass runs to ${to}; the game does not assume a grant, so if there is still no decision by then, the story pauses with the renewal pending (not as an overstay).`,
    );
  if (to < state.day.date) return undefined;
  const next = addMonths(state.date, b.monthsPerQuarter);
  let endsOn = next;
  while (endsOn <= to) endsOn = addMonths(endsOn, b.monthsPerQuarter);
  const office = officeName(state);
  const last = lastRenewalDay(state);
  const opens = renewalOpens(state);
  const lapse = t(
    `不续签也没有递交永久居留或离开的话，故事会在 ${endsOn} 以准证过期收场。`,
    `Without a renewal, a permanent residence application or leaving, the story ends on ${endsOn} with the lapsed pass.`,
  );
  if (renewalFileableToday(state) && quarterWorkday(next) > to)
    return t(
      `准证 ${to} 到期，今天（${state.day.date}）是到期前本局最后一个可递交续签的工作日，地点：${office.zhCN}，${officeTimes(state).opens} 开始受理，最迟 ${officeTimes(state).latest} 开始办理。快进或跳过今天就会错过。${lapse.zhCN}`,
      `Your pass ends on ${to}, and today (${state.day.date}) is this game’s last working day to file the renewal, at the ${office.en}: it opens at ${officeTimes(state).opens}, and filing must start by ${officeTimes(state).latest}. Fast-forwarding or skipping today misses it. ${lapse.en}`,
    );
  if (quarterWorkday(next) <= to) {
    if (state.day.date >= opens || last < opens) return undefined;
    return t(
      `准证 ${to} 到期；续签最早 ${opens} 起才能递交，本局在那之后的工作日是 ${last}，地点：${office.zhCN}。`,
      `Your pass ends on ${to}; a renewal can go in from ${opens}, and this game’s working day after that is ${last}, at the ${office.en}.`,
    );
  }
  return t(
    `准证 ${to} 到期前，本局已没有可递交续签的工作日（最后一天是 ${last}，地点：${office.zhCN}）。${lapse.zhCN}`,
    `Your pass ends on ${to}, and this game has no working day left to file the renewal (the last was ${last}, at the ${office.en}). ${lapse.en}`,
  );
}

/** The renewal office while a renewal can go in today; otherwise none. */
export function renewalPlace(state: MyState): PlaceId | null {
  const { opens } = myPlaces.find((p) => p.id === renewalOffice(state))!.hours!;
  return renewalFileableToday(state) && state.day.minute >= opens
    ? renewalOffice(state)
    : null;
}
