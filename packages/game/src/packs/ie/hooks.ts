import type { CountryResult } from '@uk-immigration/engine';
import { addDays, addMonths, firstWeekday } from '../../calendar';
import type { GameTools } from '../../content-pack';
import type {
  Achievement,
  Activity,
  EndingId,
  LogEntry,
  Outcome,
  PlaceId,
  Text,
} from '../../model';
import { ieBalance as b } from './balance';
import { ieCharacters } from './characters';
import { ieNpcs } from './npcs';
import {
  awaitingIsdOnly,
  baseFestival,
  full,
  isGep,
  pathwayOf,
  quarterWorkday,
  renewalOpens,
  src,
  today,
  type IeBaseFestival,
  type IeEffect,
  type IeFestival,
  type IeState,
  type IeTimeline,
} from './rules';
import {
  euro,
  fees,
  festivalFood,
  ieFish,
  ieItems,
  iePlaces,
  ieNotices,
} from './town';

type IeTools = GameTools<IeTimeline, CountryResult, IeEffect, IeFestival>;
type IeActivity = Activity<IeEffect, IeFestival>;
const t = (zhCN: string, en: string): Text => ({ zhCN, en });
const weeks = full.registration.value.earlyRenewalWeeks;

export const characterOf = (id: string) => {
  const character = ieCharacters.find((item) => item.id === id);
  if (!character) throw new Error(`Unknown character: ${id}`);
  return character;
};

// Customary dates, not policy (see ieFestivals).
const festivalDay: Record<IeBaseFestival, string> = {
  brigid: '02-01',
  patrick: '03-17',
  bloomsday: '06-16',
  halloween: '10-31',
};
const quarterFestival: Record<1 | 2 | 3 | 4, IeBaseFestival> = {
  1: 'brigid',
  2: 'patrick',
  3: 'bloomsday',
  4: 'halloween',
};
/** The playable weekend of a quarter, as the shared calendar sets it. */
const quarterWeekend = (quarter: string) =>
  firstWeekday(quarterWorkday(quarter), 6);
export function calendar(state: Pick<IeState, 'date' | 'quarter'>): {
  date: string;
  festival: IeFestival;
} {
  const festival = quarterFestival[state.quarter];
  const end = addMonths(state.date, b.monthsPerQuarter);
  for (
    let year = Number(state.date.slice(0, 4));
    year <= Number(end.slice(0, 4));
    year++
  ) {
    const date = `${year}-${festivalDay[festival]}`;
    // game.ts moves a day before the playable weekend on by weeks: the
    // town then holds a late celebration instead.
    if (date >= state.date && date < end)
      return {
        date,
        festival:
          date <= quarterWeekend(state.date) ? `${festival}-late` : festival,
      };
  }
  return { date: addDays(end, -1), festival };
}

/** The quarter's three playable days, as game.ts beginDay sets them. */
export function quarterDays(state: Pick<IeState, 'date' | 'quarter'>) {
  const workday = quarterWorkday(state.date);
  const weekend = quarterWeekend(state.date);
  const end = addMonths(state.date, b.monthsPerQuarter);
  let special = calendar(state).date;
  while (special >= state.date && special <= weekend)
    special = addDays(special, 7);
  if (special >= end) special = addDays(end, -1);
  return [workday, weekend, special];
}

const festivalResults: Record<IeBaseFestival, Text> = {
  brigid: t(
    '你的十字四个角歪歪扭扭，诺拉还是把它挂在了你家门上：「布丽吉德不挑。」',
    'Your cross is lopsided, but Nora hangs it over your door anyway. “Brigid isn’t fussy.”',
  ),
  patrick: t(
    '妮芙在花车上跳舞，经过你时偷偷挥了挥手。你的脸上被画了一片三叶草。',
    'Niamh dances past on a float and sneaks you a wave. Someone paints a shamrock on your cheek.',
  ),
  bloomsday: t(
    '你也读了一段，念错了两个词。大家照样鼓掌，有人递来一杯勃艮第。',
    'You read a passage too and stumble on two words. Everyone claps anyway, and someone hands you a glass of burgundy.',
  ),
  halloween: t(
    '你咬到一块硬硬的东西——是戒指！大家起哄说你今年要走好运。',
    'You bite something hard: the ring! The whole green cheers that your luck is in this year.',
  ),
};

/**
 * Only the Irish citizen's spouse renews the IRP in this game, and pays no
 * registration fee. The GEP holder's Stamp 1 renewal needs a new permit
 * from DETE first, whose decision the game does not make.
 */
const visaHours = iePlaces.find((place) => place.id === 'visa')!.hours!;
const permitWindow = (state: IeState) => {
  const expiry = state.timeline.permitExpiresOn!;
  return {
    opens: addMonths(expiry, -full.work.permitRenewal.value.windowMonths),
    expiry,
  };
};

/**
 * The IRP renewal outlook today: the window, and whether this quarter is the
 * last with a working day on or before the expiry, or the IRP has lapsed.
 */
export function renewalOutlook(state: IeState) {
  const { registration } = state.timeline;
  if (registration.renewalPending) return undefined;
  const expiry = registration.irpExpiresOn;
  const opens = renewalOpens(expiry);
  const next = addMonths(state.date, b.monthsPerQuarter);
  return {
    expiry,
    opens,
    lapsed: today(state) > expiry,
    // The next quarter's working day is past the expiry: file this quarter.
    lastQuarter: quarterWorkday(next) > expiry,
    lapsesOn: next,
  };
}

/** Today the online renewal can be filed. */
const renewable = (state: IeState) => {
  const outlook = renewalOutlook(state);
  const day = today(state);
  return !!outlook && outlook.opens <= day && day <= outlook.expiry;
};

/**
 * In the last quarter before the IRP expiry: the last playable day on or
 * before it, and the last minute the immigration office can still take an
 * application that day.
 */
export function lastFilingTime(state: IeState) {
  const outlook = renewalOutlook(state);
  if (!outlook?.lastQuarter) return undefined;
  const date = quarterDays(state)
    .filter((day) => day <= outlook.expiry)
    .at(-1);
  return date
    ? { date, minute: visaHours.closes - b.minutes.paperwork }
    : undefined;
}
/** The last chance in this game to file at the immigration office has passed. */
export function filingMissed(state: IeState) {
  const last = lastFilingTime(state);
  const day = today(state);
  return (
    !!last &&
    (day > last.date || (day === last.date && state.day.minute > last.minute))
  );
}

/**
 * A move must be reported within the reporting hours. Play skips days ahead,
 * so a move is offered only with time left to report it online today.
 */
const reportableToday = (state: IeState, minutes: number) =>
  state.day.minute + minutes + b.minutes.board <= b.midnight;

const referees = (state: IeState) =>
  ieNpcs.filter(
    (npc) =>
      !npc.characters && (state.friendship[npc.id] ?? 0) >= b.refereeFriendship,
  ).length;

export function actionAvailable(
  state: IeState,
  action: IeActivity,
  { affordable }: IeTools,
): boolean | undefined {
  const { timeline } = state;
  switch (action.id) {
    case 'rent-brighter-home':
    case 'leave-brighter-home':
      return (
        reportableToday(state, action.minutes) &&
        affordable(state, action.effects)
      );
    case 'residence-proofs':
      return timeline.proofsThrough !== Number(today(state).slice(0, 4));
    case 'employer-letter':
      return isGep(state);
    case 'revenue-records':
      return isGep(state) && !timeline.work?.recordsConsistent;
    case 'referees':
      return (
        timeline.citizenship.refereeCount === undefined &&
        referees(state) >= full.naturalisation.identity.value.referees
      );
    case 'witness':
      return !timeline.citizenship.prescribedFormAndWitness;
    case 'declaration':
      return (
        !!timeline.citizenship.spouse && !timeline.citizenship.spouse.affidavit
      );
    // Fees join the effects in actionDetails; a free renewal is always
    // affordable. The spouse files with the documents sorted.
    // The spouse's renewal is free, so a negative balance does not bar it;
    // the engine decides whether it can be filed today.
    case 'extend':
      return (
        !isGep(state) &&
        renewable(state) &&
        pathwayOf(state.result, timeline, 'stamp')?.status === 'MET'
      );
    case 'permit-renewal': {
      if (!isGep(state) || timeline.permitRenewalFiledOn) return false;
      const { opens, expiry } = permitWindow(state);
      const day = today(state);
      return opens <= day && day <= expiry && affordable(state, action.effects);
    }
    case 'settle':
      return (
        isGep(state) &&
        !timeline.registration.renewalPending &&
        pathwayOf(state.result, timeline, 'stamp')?.status === 'MET' &&
        affordable(state, action.effects)
      );
    case 'naturalise': {
      const nat = pathwayOf(state.result, timeline, 'nat');
      return (
        (nat?.status === 'MET' || awaitingIsdOnly(state, nat)) &&
        affordable(state, action.effects)
      );
    }
    case 'class':
      if (state.day.kind === 'workday' && state.day.minute < 1050) return false;
  }
}

const pendingNote = t(
  `续期从 IRP 到期前 ${weeks} 周起在线递交（${src(full.registration)}）。游戏只记递交，不预设获批：结果在游戏结束后才会知道。旧卡到期后身份是否延续由引擎判断，显示待确认（PD-321）；续期待决时，入籍申请只剩这一项待确认也可以递交，由司法部核对。`,
  `Renew online from ${weeks} weeks before the IRP expiry (${src(full.registration)}). The game records the filing and assumes no grant: the decision comes after the game. Once the old card expires, the engine leaves lawful status to be confirmed (PD-321); while the renewal is pending, a citizenship application whose only open item is this one can still be filed for the Department to check.`,
);

export function actionDetails(state: IeState, action: IeActivity): void {
  if (action.id === 'extend') {
    const expiry = state.timeline.registration.irpExpiresOn;
    action.label = t(
      `在线续期爱尔兰公民配偶的 Stamp 4（现卡到 ${expiry}；配偶免登记费，${src(full.registration)}）`,
      `Renew Stamp 4 as an Irish citizen’s spouse online (card to ${expiry}; spouses pay no registration fee, ${src(full.registration)})`,
    );
    action.note = pendingNote;
  }
  if (action.id === 'settle') {
    action.label = t(
      `申请升级到 Stamp 4（登记费 ${euro(fees.registration)}，${src(full.registration)}）`,
      `Apply to upgrade to Stamp 4 (registration ${euro(fees.registration)}, ${src(full.registration)})`,
    );
    action.note = t(
      '升级随 IRP 续期在线递交，ISD 审核后决定，游戏只记递交。',
      'The upgrade is filed online with the IRP renewal. ISD decides; the game records the filing.',
    );
  }
  if (
    action.id === 'naturalise' &&
    awaitingIsdOnly(state, pathwayOf(state.result, state.timeline, 'nat'))
  ) {
    action.label = t(
      `${action.label.zhCN}（续期待决，合法身份由司法部核对）`,
      `${action.label.en} (renewal pending; the Department checks lawful status)`,
    );
    action.note = pendingNote;
  }
}

/**
 * The shared quarter settlement ends the canal-side lease on a low balance.
 * The move back happens on the next morning in town (after any trip), so the
 * new address can be reported that day.
 */
export function afterQuarter(state: IeState): void {
  const ended = state.log.some(
    (entry) =>
      entry.id === 'brighter-home-return' &&
      entry.year === state.year &&
      entry.quarter === state.quarter,
  );
  if (ended) state.flags.push('lease-move-due');
  if (state.trip) return;
  // A cheaper share chosen abroad (rules.ts `moved`) also waits for home.
  for (const [flag, card] of [
    ['lease-move-due', 'system-lease-ended'],
    ['share-move-due', 'system-share-move'],
  ] as const)
    if (state.flags.includes(flag)) {
      state.flags = state.flags.filter((item) => item !== flag);
      state.eventQueue.push(card);
    }
}

// Record which application is filed before its ending text is written.
export function beforeAction(state: IeState, action: IeActivity): void {
  if (action.id === 'settle' || action.id === 'naturalise')
    state.flags = [
      ...state.flags,
      action.id === 'settle' ? 'applied-stamp4' : 'applied-nat',
    ];
}

const outcomes: Record<string, Text> = {
  'report-address': t(
    '你在 ISD 网站上填好新住址，收到一封确认邮件。',
    'You enter the new address on the ISD website and get a confirmation email.',
  ),
  'residence-proofs': t(
    '工资明细、银行信、电费单，按年份夹进文件夹。厚厚一叠，每年都在。',
    'Payslips, bank letters, electricity bills, filed by year. A thick stack, every year there.',
  ),
  'employer-letter': t(
    '人事部的同事当场打印、签字、盖章：「祝你顺利。」',
    'HR prints, signs and stamps it there and then. “Best of luck.”',
  ),
  'revenue-records': t(
    '每一个月的工资都对得上。菲奥娜帮你把明细打印了两份。',
    'Every month matches. Fiona prints the summary twice for you.',
  ),
  referees: t(
    '三位邻居在表格上签了名，诺拉还多写了一句：「好邻居。」',
    'Three neighbours sign the form, and Nora adds: “A good neighbour.”',
  ),
  witness: t(
    '布伦丹问你：「内容都属实吗？」你说是，他在见证栏签了名。',
    'Brendan asks, “Is all of this true?” You say yes, and he signs as witness.',
  ),
  declaration: t(
    '布伦丹念完声明，你和基安一起签了字。',
    'Brendan reads the declaration aloud, and you and Cian sign it.',
  ),
  extend: t(
    '续期申请提交了，网页上显示「已收到，处理中」。旧卡还在钱包里。',
    'The renewal is submitted and the page says “received, in progress”. The old card stays in your wallet.',
  ),
};

export function afterAction(
  state: IeState,
  next: IeState & { outcome: Outcome },
  action: IeActivity,
  _log: LogEntry,
  { applyEffects, setFlags }: IeTools,
): void {
  if (outcomes[action.id]) next.outcome.text = outcomes[action.id];
  if (action.id === 'board') {
    const posted = ieNotices.filter((notice) =>
      next.flags.includes(`quarter-board-${notice.id}`),
    );
    if (posted.length)
      next.outcome.text = {
        zhCN: posted.map((notice) => notice.text.zhCN).join('\n'),
        en: posted.map((notice) => notice.text.en).join('\n'),
      };
  }
  const festival = next.day.festival;
  if (
    festival &&
    (action.id === 'festival' ||
      ['brigid-cross', 'parade', 'reading', 'bonfire'].includes(action.id))
  ) {
    setFlags(next, [`visited-festival:${baseFestival(festival)}`]);
    if (action.id !== 'festival') {
      const food = festivalFood(festival);
      applyEffects(next, [{ type: 'item', item: food, delta: 1 }]);
      next.outcome.items = { [food]: 1 };
      next.outcome.text = festivalResults[baseFestival(festival)];
    }
  }
}

const shopGoods = ['breakfast-tea', 'scone', 'chocolates', 'flowers', 'honey'];
export function shopStock(state: IeState, place: PlaceId) {
  if (place === 'green' && state.day.festival)
    return ieItems.filter(
      (item) => item.id === festivalFood(state.day.festival!),
    );
  if (place !== 'shop') return [];
  return ieItems.filter((item) =>
    item.grows
      ? item.grows.seasons.includes(state.quarter)
      : shopGoods.includes(item.id),
  );
}

export function catchItem(state: IeState, { random }: IeTools) {
  // Perch and roach all year; bream in the warm months; pike like the rain.
  const fish = ieFish.map(([id]) => id as string);
  const choices =
    state.day.weather === 'rain'
      ? ['pike', 'perch', 'roach']
      : state.quarter === 3
        ? ['bream', 'perch', 'roach']
        : ['perch', 'roach', 'bream', 'pike'];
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
  state: () => IeState,
  run: (id: string, place: PlaceId, minute: number) => void,
): void {
  if (state().day.kind === 'workday') {
    run('work', 'work', 540);
    if (state().pendingEvent) return;
    if (!state().day.done.includes('auto-evening')) {
      const evening =
        state().stats.mood < b.routineMoodTarget ? 'relax' : 'bench';
      run(evening, evening === 'relax' ? 'pub' : 'bench', 1080);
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
      state().day.festival &&
        baseFestival(state().day.festival!) === 'halloween'
        ? b.halloweenStart
        : b.festivalStart,
    );
}

export function endingText(state: IeState, ending: EndingId): Text {
  const character = characterOf(state.characterId);
  // Applications that could be filed but were not: the GEP holder's
  // Stamp 4 upgrade, and citizenship. The spouse's residence column is a
  // renewal, which is not an application left in the drawer.
  const stamp = pathwayOf(state.result, state.timeline, 'stamp');
  const nat = pathwayOf(state.result, state.timeline, 'nat');
  const upgradeReady =
    isGep(state) &&
    !state.timeline.registration.renewalPending &&
    stamp?.status === 'MET';
  const natMet = nat?.status === 'MET';
  const natForCheck = awaitingIsdOnly(state, nat);
  const texts: Record<EndingId, Text> = {
    settled: state.flags.includes('applied-nat')
      ? isGep(state)
        ? t(
            '入籍申请寄出去了。等司法部的信、等典礼，还要一段时间。可你早已把运河畔叫作家了。',
            'The citizenship application is in. The Department’s letter and the ceremony are still a while off, but you already call Canalside home.',
          )
        : character.settlement
      : characterOf('gep').settlement,
    left: t(
      '行李箱合上，DART 沿着海岸开远。你选择离开爱尔兰，这局生活到这里收好。',
      'The suitcase closes and the DART runs off along the coast. You chose to leave Ireland, ending this game.',
    ),
    // The GEP holder has no Stamp 1 renewal in this game (it needs DETE's
    // new permit); his route is the Stamp 4 upgrade.
    overstayed: isGep(state)
      ? state.timeline.permitRenewalFiledOn
        ? t(
            'IRP 到期时，DETE 还没批出新的就业许可，Stamp 1 的续期递交不了；游戏不预设 DETE 的决定，这段运河畔的生活在这里结束。\n下一局可以在 57 个月满、IRP 续期窗口开放后，到移民服务处递交 Stamp 4 升级。',
            'When the IRP expired, DETE had not yet issued a new employment permit, so the Stamp 1 renewal could not be filed; the game does not assume DETE’s decision, and this game ends here.\nNext time, file the Stamp 4 upgrade at the immigration office once the 57 months are up and the IRP renewal window is open.',
          )
        : t(
            'IRP 到期了，Stamp 4 升级没有递交，这段运河畔的生活在这里结束。\n下一局可以在 57 个月满、IRP 续期窗口开放后，到移民服务处递交 Stamp 4 升级。',
            'Your IRP expired without the Stamp 4 upgrade being filed, ending this game.\nNext time, file the Stamp 4 upgrade at the immigration office once the 57 months are up and the IRP renewal window is open.',
          )
      : t(
          `IRP 到期了，续期却没有递交，这段运河畔的生活在这里结束。\n下一局可以留意顶栏的剩余月数，到期前 ${weeks} 周内去移民服务处在线续期。`,
          `Your IRP expired with no renewal filed, ending this game.\nNext time, watch the months left in the top bar and renew online at the immigration office in the ${weeks} weeks before expiry.`,
        ),
    criminal: t(
      '一项记录让审查停了下来，故事在这里停笔。',
      'A record halts the review, and the story stops here.',
    ),
    timeout: natMet
      ? t(
          '入籍的条件其实已经够了，申请却还在抽屉里。这局走到了时间尽头，运河畔的日记在这里合上。',
          'You already qualified for citizenship, but the application stayed in the drawer. This game has reached its time limit, and the Canalside diary closes here.',
        )
      : natForCheck
        ? t(
            '续期还在等 ISD 决定，入籍申请其实已经可以递交，合法身份由司法部核对；申请却还在抽屉里。这局走到了时间尽头，运河畔的日记在这里合上。',
            'The renewal still awaits ISD, and the citizenship application could already be filed while the Department checks lawful status; it stayed in the drawer. This game has reached its time limit, and the Canalside diary closes here.',
          )
        : upgradeReady
          ? t(
              'Stamp 4 升级的条件其实已经够了，申请却还没递交。这局走到了时间尽头，运河畔的日记在这里合上。',
              'You already qualified for the Stamp 4 upgrade, but it was never filed. This game has reached its time limit, and the Canalside diary closes here.',
            )
          : state.timeline.registration.renewalPending
            ? t(
                'Stamp 4 续期已经递交，还在等 ISD 的决定；入籍的时间或材料还差一些。这局走到了时间尽头，运河畔的日记在这里合上。',
                'The Stamp 4 renewal is filed and awaits ISD’s decision; citizenship still lacks time or paperwork. This game has reached its time limit, and the Canalside diary closes here.',
              )
            : t(
                '时间和材料都还差一点。这局走到了时间尽头，运河畔的日记在这里合上。',
                'The time and the paperwork were not quite there yet. This game has reached its time limit, and the Canalside diary closes here.',
              ),
  };
  return texts[ending];
}

export function ledgerText(state: IeState): Text {
  return t(
    `账户里最后是 ${euro(state.stats.money)}，还有许多没法记账的人情。`,
    `The account ends at ${euro(state.stats.money)}, alongside debts of kindness no bank records.`,
  );
}

export const ieAchievements: Achievement<
  IeTimeline,
  CountryResult,
  IeFestival
>[] = [
  {
    id: 'ie-patrick',
    name: t('满街都是绿色', 'A sea of green'),
    description: t(
      '在运河边看了一次圣帕特里克节游行。',
      'Watched a St Patrick’s Day parade by the canal.',
    ),
    check: (state) => state.flags.includes('visited-festival:patrick'),
  },
  {
    id: 'ie-four-festivals',
    name: t('一年的节日', 'A year of festivals'),
    description: t(
      '圣布丽吉德节、圣帕特里克节、布卢姆日和万圣节都去过。',
      'Joined St Brigid’s Day, St Patrick’s Day, Bloomsday and Halloween.',
    ),
    check: (state) =>
      (['brigid', 'patrick', 'bloomsday', 'halloween'] as const).every(
        (festival) => state.flags.includes(`visited-festival:${festival}`),
      ),
  },
  {
    id: 'ie-referees',
    name: t('三位推荐人', 'Three referees'),
    description: t(
      '三位邻居愿意为你作推荐人。',
      'Three neighbours agreed to be your referees.',
    ),
    check: (state) => state.flags.includes('referees-found'),
  },
  {
    id: 'ie-folder',
    name: t('每一年都在', 'Every year accounted for'),
    description: t(
      '整理好逐年的居住证明。',
      'Sorted the residence proofs year by year.',
    ),
    check: (state) => state.flags.includes('proofs-sorted'),
  },
  {
    id: 'ie-pike',
    name: t('运河里的大家伙', 'The big one in the canal'),
    description: t(
      '在运河船闸钓到白斑狗鱼。',
      'Caught a pike at the canal lock.',
    ),
    check: (state) =>
      !!state.lifeRecords?.fish.some((record) => record.itemId === 'pike'),
  },
  {
    id: 'ie-regular',
    name: t('酒馆的熟客', 'A regular at the Lock Keeper'),
    description: t('和德克兰成为老朋友。', 'Became good friends with Declan.'),
    check: (state) => (state.friendship.declan ?? 0) >= 500,
  },
];
