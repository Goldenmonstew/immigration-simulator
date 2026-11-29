import type {
  Activity,
  Festival,
  Item,
  Place,
  Quarter,
  Recipe,
  Text,
} from '../../model';
import { ieBalance as b } from './balance';
import {
  baseFestival,
  full,
  src,
  type IeBaseFestival,
  type IeEffect,
  type IeFestival,
} from './rules';

const t = (zhCN: string, en: string): Text => ({ zhCN, en });
export const euro = (value: number) =>
  `€${Math.round(value).toLocaleString('en-GB')}`;
type IeActivity = Activity<IeEffect, IeFestival>;

/**
 * Canalside, a fictional Dublin neighbourhood on the Grand Canal. Place IDs
 * follow the shared game shell: `visa` handles permissions, `council` shows
 * the assessment, `green` hosts festivals, `pond` is for fishing (the canal
 * lock) and `allotment` for plots.
 */
export const iePlaces: Place[] = [
  { id: 'home', name: t('红砖排屋公寓', 'Red-brick flat'), kind: 'building' },
  {
    id: 'work',
    name: t('码头区', 'The Docklands'),
    kind: 'building',
    hours: { opens: 540, closes: 1200, dayKinds: ['workday'] },
  },
  {
    id: 'college',
    name: t('社区中心', 'Community centre'),
    kind: 'building',
    hours: { opens: 600, closes: 1290 },
  },
  {
    id: 'library',
    name: t('社区图书馆', 'Library'),
    kind: 'building',
    hours: { opens: 510, closes: 1170 },
  },
  {
    id: 'gp',
    name: t('GP 诊所', 'GP surgery'),
    kind: 'building',
    hours: { opens: 480, closes: 1080, dayKinds: ['workday'] },
  },
  {
    id: 'pub',
    name: t('船闸人酒馆', 'The Lock Keeper'),
    kind: 'building',
    hours: { opens: 720, closes: 1440 },
  },
  {
    id: 'cafe',
    name: t('运河咖啡馆', 'Canal café'),
    kind: 'building',
    hours: { opens: 420, closes: 1140 },
  },
  {
    id: 'shop',
    name: t('托马什的小店', 'Tomasz’s shop'),
    kind: 'building',
    hours: { opens: 420, closes: 1320 },
  },
  {
    id: 'council',
    name: t('市民咨询中心', 'Citizens Information'),
    kind: 'building',
    hours: { opens: 570, closes: 1020, dayKinds: ['workday', 'weekend'] },
  },
  {
    id: 'visa',
    name: t('移民服务处', 'Immigration office'),
    kind: 'building',
    hours: { opens: 540, closes: 1020 },
  },
  {
    id: 'church',
    name: t('圣布丽吉德堂', 'St Brigid’s'),
    kind: 'building',
    hours: { opens: 480, closes: 1260 },
  },
  {
    id: 'station',
    name: t('DART 车站', 'DART station'),
    kind: 'building',
    hours: { opens: 300, closes: 1440 },
  },
  ...(['allotment', 'pond', 'board', 'green', 'bench'] as const).map(
    (id, i): Place => ({
      id,
      kind: 'outdoor',
      name: [
        t('社区菜园', 'Allotments'),
        t('运河船闸', 'Canal lock'),
        t('社区告示板', 'Noticeboard'),
        t('运河广场', 'Canal green'),
        t('运河边长椅', 'Canal bench'),
      ][i],
    }),
  ),
];

const crops: [string, string, string, Quarter[]][] = [
  ['potato', '土豆', 'Potato', [2, 3]],
  ['turnip', '芜菁', 'Turnip', [1, 4]],
  ['strawberry', '草莓', 'Strawberry', [3]],
  ['tomato', '番茄', 'Tomato', [3]],
  ['cucumber', '黄瓜', 'Cucumber', [3]],
  ['corn', '玉米', 'Sweetcorn', [4]],
];

export const ieFish = [
  ['perch', '河鲈', 'Perch'],
  ['roach', '拟鲤', 'Roach'],
  ['bream', '欧鳊', 'Bream'],
  ['pike', '白斑狗鱼', 'Pike'],
] as const;

const food = (
  id: string,
  zhCN: string,
  en: string,
  price: number | undefined,
  edible: Item['edible'],
  kind: Item['kind'] = 'food',
): Item => ({ id, name: { zhCN, en }, kind, price, edible });

export const ieItems: Item[] = [
  ...crops.flatMap(([id, zhCN, en, seasons]): Item[] => [
    {
      id,
      name: { zhCN, en },
      kind: 'crop',
      edible: { mood: b.food.cropMood, health: b.food.cropHealth },
    },
    {
      id: `seed-${id}`,
      name: { zhCN: `${zhCN}种子`, en: `${en} seeds` },
      kind: 'seed',
      price: b.prices.seed,
      grows: { crop: id, days: b.cropDays, seasons },
    },
  ]),
  ...ieFish.map(([id, zhCN, en]): Item => ({
    id,
    name: { zhCN, en },
    kind: 'fish',
    edible: { health: b.food.fishHealth },
  })),
  { id: 'old-boot', name: t('一只旧胶靴', 'An old welly'), kind: 'junk' },
  {
    id: 'shopping-trolley',
    name: t('生锈的购物车', 'A rusty shopping trolley'),
    kind: 'junk',
  },
  food('breakfast-tea', '一盒早餐红茶', 'Breakfast tea', b.prices.tea, {
    mood: b.food.teaMood,
  }),
  food('scone', '葡萄干司康', 'A fruit scone', b.prices.scone, {
    mood: b.food.sweetMood,
  }),
  food(
    'chocolates',
    '一盒巧克力',
    'A box of chocolates',
    b.prices.chocolates,
    { mood: b.food.sweetMood },
    'gift',
  ),
  {
    id: 'flowers',
    name: t('一小束花', 'A small bouquet'),
    kind: 'gift',
    price: b.prices.flowers,
  },
  {
    id: 'honey',
    name: t('一罐本地蜂蜜', 'A jar of local honey'),
    kind: 'gift',
    price: b.prices.honey,
  },
  ...(
    [
      ['soda-bread', '苏打面包', 'Soda bread'],
      ['shamrock-cupcake', '三叶草杯子蛋糕', 'Shamrock cupcake'],
      ['gorgonzola-sandwich', '戈贡佐拉奶酪三明治', 'Gorgonzola sandwich'],
      ['barmbrack', '巴姆布拉克果子面包', 'Barmbrack'],
    ] as const
  ).map(([id, zhCN, en]) =>
    food(id, zhCN, en, b.prices.festival, { mood: b.food.mealMood, health: 1 }),
  ),
  ...(
    [
      ['colcannon', '土豆泥拌卷心菜', 'Colcannon'],
      ['irish-stew', '爱尔兰炖菜', 'Irish stew'],
      ['fish-pie', '鱼肉派', 'Fish pie'],
      ['bashed-turnip', '黄油芜菁泥', 'Bashed turnip'],
      ['strawberries-cream', '草莓配奶油', 'Strawberries and cream'],
      ['tomato-soup', '番茄汤', 'Tomato soup'],
    ] as const
  ).map(([id, zhCN, en]) =>
    food(id, zhCN, en, undefined, {
      mood: b.food.mealMood,
      health: b.food.mealHealth,
    }),
  ),
];

const recipe = (
  id: string,
  zhCN: string,
  en: string,
  needs: Record<string, number>,
): Recipe => ({
  id,
  label: { zhCN, en },
  needs,
  makes: id,
  minutes: b.recipeMinutes,
});
export const ieRecipes: Recipe[] = [
  recipe('colcannon', '做土豆泥拌卷心菜', 'Make colcannon', { potato: 2 }),
  recipe('irish-stew', '炖一锅爱尔兰炖菜', 'Cook an Irish stew', {
    potato: 1,
    turnip: 1,
  }),
  recipe('fish-pie', '烤鱼肉派', 'Bake a fish pie', { perch: 1, potato: 1 }),
  recipe('bashed-turnip', '做黄油芜菁泥', 'Make bashed turnip', { turnip: 1 }),
  recipe('strawberries-cream', '草莓配奶油', 'Strawberries and cream', {
    strawberry: 2,
  }),
  recipe('tomato-soup', '煮番茄汤', 'Make tomato soup', { tomato: 2 }),
];

// Customary dates, not policy: St Brigid’s Day on 1 February, St Patrick’s
// Day on 17 March, Bloomsday on 16 June and Halloween on 31 October.
const customary: Festival<IeBaseFestival>[] = [
  {
    id: 'brigid',
    season: 1,
    name: t('圣布丽吉德节', 'St Brigid’s Day'),
    text: t(
      '教堂门口摆着一捆灯芯草，老人们教孩子编十字，说挂在门上能护一年平安。春天就从今天算起。',
      'Rushes are piled by the church door and the old hands teach the children to weave crosses for over the door. Spring starts today, they say.',
    ),
  },
  {
    id: 'patrick',
    season: 2,
    name: t('圣帕特里克节', 'St Patrick’s Day'),
    text: t(
      '运河边的路改道了，铜管乐队、风笛手和穿绿衣服的孩子们一路走过。所有人都戴着三叶草。',
      'The canal road is closed for the parade: brass bands, pipers and children in green go by, and everyone wears a shamrock.',
    ),
  },
  {
    id: 'bloomsday',
    season: 3,
    name: t('布卢姆日', 'Bloomsday'),
    text: t(
      '戴草帽、穿旧式西装的人在广场上轮流朗读《尤利西斯》，有人在分戈贡佐拉奶酪三明治。',
      'People in boaters and Edwardian suits take turns reading Ulysses on the green, and someone is handing out gorgonzola sandwiches.',
    ),
  },
  {
    id: 'halloween',
    season: 4,
    name: t('万圣节', 'Halloween'),
    text: t(
      '天一黑，广场上点起篝火，孩子们提着芜菁灯笼挨家要糖。巴姆布拉克果子面包里藏着一枚戒指。',
      'At dusk a bonfire lights up the green and children carry turnip lanterns from door to door. Somewhere in the barmbrack there is a ring.',
    ),
  },
];
/**
 * When the customary date falls before the quarter's playable weekend, the
 * shared calendar moves the day on by weeks: the town then holds a late
 * celebration, named as such, rather than the festival itself.
 */
const late: Record<IeBaseFestival, { name: Text; text: Text }> = {
  brigid: {
    name: t('圣布丽吉德节后的编十字会', 'St Brigid’s crosses, a week on'),
    text: t(
      '圣布丽吉德节已经过了，教堂门口还剩一捆灯芯草，几位老人把没编完的十字补完。',
      'St Brigid’s Day has passed, but a bundle of rushes is left by the church door and a few old hands finish the crosses.',
    ),
  },
  patrick: {
    name: t(
      '圣帕特里克节后的社区游园',
      'A community fair after St Patrick’s Day',
    ),
    text: t(
      '圣帕特里克节的大游行已经过去，社区又在运河广场办了一场小游园，补上没赶上的三叶草和乐队。',
      'The big parade has been and gone, so the community holds a small fair on the canal green with the shamrocks and the band again.',
    ),
  },
  bloomsday: {
    name: t('布卢姆日后的补办朗读会', 'A late Bloomsday reading'),
    text: t(
      '布卢姆日当天下了雨，读书会改到今天在广场补办。还是草帽、旧式西装和戈贡佐拉奶酪三明治。',
      'Rain spoiled Bloomsday itself, so the reading group holds it again on the green today: boaters, Edwardian suits and gorgonzola sandwiches.',
    ),
  },
  halloween: {
    name: t('万圣节后的篝火夜', 'A bonfire night after Halloween'),
    text: t(
      '万圣节那晚风太大，篝火推迟到今天。孩子们又提起了芜菁灯笼。',
      'Halloween night was too windy, so the bonfire moved to tonight. The turnip lanterns come out again.',
    ),
  },
};
export const ieFestivals: Festival<IeFestival>[] = [
  ...customary,
  ...customary.map(({ id, season }): Festival<IeFestival> => ({
    id: `${id}-late`,
    season,
    ...late[id],
  })),
];
const foods: Record<IeBaseFestival, string> = {
  brigid: 'soda-bread',
  patrick: 'shamrock-cupcake',
  bloomsday: 'gorgonzola-sandwich',
  halloween: 'barmbrack',
};
export const festivalFood = (festival: IeFestival) =>
  foods[baseFestival(festival)];

export const ieNotices: { id: string; text: Text; season?: Quarter }[] = [
  {
    id: 'session',
    text: t(
      '船闸人酒馆每晚九点有传统音乐 session，带乐器的随便坐。',
      'Trad session at the Lock Keeper every night from nine. Bring an instrument and pull up a stool.',
    ),
  },
  {
    id: 'tidy-towns',
    text: t(
      '整洁小镇志愿队周六上午清理运河岸，手套和夹子我们来带。',
      'Tidy Towns volunteers clean the canal bank on Saturday morning. Gloves and pickers provided.',
    ),
  },
  {
    id: 'swans',
    text: t(
      '请勿给天鹅喂面包。它们更喜欢生菜。',
      'Please do not feed the swans bread. They prefer lettuce.',
    ),
  },
  {
    id: 'peace-commissioner',
    text: t(
      '和平专员每周在社区中心坐诊，免费见证表格与法定声明。',
      'The Peace Commissioner sits at the community centre every week to witness forms and statutory declarations free of charge.',
    ),
  },
  {
    id: 'parade',
    season: 2,
    text: t(
      '圣帕特里克节当天运河路封路，公交改道。',
      'The canal road closes for the St Patrick’s Day parade; buses are diverted.',
    ),
  },
  {
    id: 'howth',
    season: 3,
    text: t(
      '周末坐 DART 去霍斯半岛走悬崖步道，记得带雨衣。',
      'Take the DART to Howth for the cliff walk at the weekend. Bring a raincoat.',
    ),
  },
  {
    id: 'bonfire',
    season: 4,
    text: t(
      '万圣节篝火由社区统一安排，请勿私自堆放旧家具。',
      'The Halloween bonfire is organised by the community. Please do not pile up old furniture.',
    ),
  },
];

const registration = full.registration.value;
export const fees = {
  registration: registration.fee,
  gepRenewal: full.work.fees.value.gepRenewLong,
  naturalisation: full.naturalisation.fee.value.apply,
};
/** The shared furniture, as Tomasz’s shop sells it. */
export const ieFurnishingNames: Record<string, Text> = {
  'reading-chair': t('旧扶手椅', 'Old armchair'),
  'warm-curtains': t('厚呢窗帘', 'Wool curtains'),
  'desk-lamp': t('台灯', 'Desk lamp'),
};

export const moveNote = t(
  `准备搬家时要预先把搬家日期和新住址告知移民登记官（Immigration Act 2004 s9(2)(c)(i)）；事先没有告知新住址的，搬家后 ${full.addressChange.value.hours} 小时内要报（s9(2)(c)(ii)，${src(full.addressChange)}）。游戏作了简化：不单列事前告知，只在当天搬完还来得及在家网上申报时提供搬家和退租，搬完当天就报。`,
  `Before moving, a registered non-national must give a registration officer the date and the new address (Immigration Act 2004 s9(2)(c)(i)); if the new address was not given beforehand, it must be reported within ${full.addressChange.value.hours} hours of moving (s9(2)(c)(ii), ${src(full.addressChange)}). The game simplifies this: there is no separate advance notice, and moving in or out is offered only while there is still time to report it online at home that day; report it the same day.`,
);

export const ieActions: IeActivity[] = [
  {
    id: 'rest',
    place: 'home',
    label: t('休息', 'Rest'),
    minutes: b.minutes.rest,
    oncePerDay: true,
    effects: [
      { type: 'stat', key: 'mood', delta: b.restMood },
      { type: 'stat', key: 'health', delta: b.restHealth },
    ],
  },
  {
    id: 'nap',
    place: 'home',
    label: t('窝在沙发上听雨', 'Curl up and listen to the rain'),
    minutes: b.minutes.nap,
    oncePerDay: true,
    effects: [
      { type: 'stat', key: 'mood', delta: b.napMood },
      { type: 'stat', key: 'health', delta: b.napHealth },
    ],
  },
  ...(['home', 'library'] as const).map((place): IeActivity => ({
    id: `study-${place}`,
    place,
    label: t('练英语', 'Practise English'),
    minutes: b.minutes.study,
    oncePerDay: true,
    effects: [{ type: 'stat', key: 'english', delta: b.studyEnglish }],
  })),
  {
    id: 'rent-brighter-home',
    place: 'home',
    label: t(
      `搬到运河边带飘窗的公寓（押金 ${euro(b.housingDeposit)}、搬家 ${euro(b.housingMoveCost)}，每季加租 ${euro(b.housingRent)}；心情、健康持续改善；余额低时退租返押金）`,
      `Move to a canal-side flat with a bay window (${euro(b.housingDeposit)} deposit, ${euro(b.housingMoveCost)} moving, +${euro(b.housingRent)}/quarter; ongoing mood and health; a low balance ends the lease and returns the deposit)`,
    ),
    note: moveNote,
    minutes: b.minutes.paperwork,
    effects: [
      { type: 'money', delta: -b.housingDeposit - b.housingMoveCost },
      { type: 'moved' },
    ],
  },
  {
    id: 'leave-brighter-home',
    place: 'home',
    label: t(
      '退租运河边的公寓，退回押金',
      'Leave the canal-side flat and recover the deposit',
    ),
    note: moveNote,
    minutes: b.minutes.paperwork,
    when: [{ flag: 'brighter-home' }],
    effects: [{ type: 'money', delta: b.housingDeposit }, { type: 'moved' }],
  },
  {
    id: 'report-address',
    place: 'home',
    label: t('在网上把新住址报给移民登记处', 'Report your new address online'),
    note: moveNote,
    minutes: b.minutes.board,
    when: [{ flag: 'address-report-due' }],
    effects: [{ type: 'reportAddress' }],
  },
  {
    id: 'residence-proofs',
    place: 'home',
    label: t('整理逐年居住证明', 'Sort out your residence proofs year by year'),
    note: t(
      `入籍按申报的居住年份核对证明：递交前一年涉及的每个日历年都要有，更早的年份里有合格证明的可计居住天数要凑够法定天数。每年至少一件强证明，合计 ${full.naturalisation.proof.value.minimum} 分（强证明 ${full.naturalisation.proof.value.strong} 分，辅助 ${full.naturalisation.proof.value.supporting} 分），只有强证明、没有辅助证明的年份待确认（${src(full.naturalisation.proof)}，PD-322）。游戏里每年一份 Revenue 雇佣明细算强证明、一张水电账单算辅助证明；配偶的共同住址证明也一起整理。新的一年到了要再整理一次。`,
      `Naturalisation checks proof for the years of residence claimed: every calendar year in the year before filing, and enough evidenced reckonable days in the earlier years. Each year needs at least one strong document and ${full.naturalisation.proof.value.minimum} points (strong ${full.naturalisation.proof.value.strong}, supporting ${full.naturalisation.proof.value.supporting}); a year with strong documents only is left to confirm (${src(full.naturalisation.proof)}, PD-322). In the game each year has a Revenue employment summary as the strong proof and a utility bill as the supporting one; a spouse’s joint address proofs go in too. Sort them again when a new year starts.`,
    ),
    minutes: b.minutes.paperwork,
    effects: [{ type: 'residenceProofs' }],
  },
  {
    id: 'work',
    place: 'work',
    label: t('上班', 'Go to work'),
    minutes: b.minutes.work,
    oncePerDay: true,
    when: [{ dayKind: 'workday' }],
    effects: [
      { type: 'money', delta: b.workMoney },
      { type: 'stat', key: 'career', delta: b.workCareer },
    ],
  },
  {
    id: 'overtime',
    place: 'work',
    label: t('加班', 'Work overtime'),
    minutes: b.minutes.overtime,
    oncePerDay: true,
    when: [{ dayKind: 'workday' }, { minuteMin: 1020 }],
    effects: [
      { type: 'money', delta: b.overtimeMoney },
      { type: 'stat', key: 'career', delta: b.overtimeCareer },
      { type: 'stat', key: 'mood', delta: b.overtimeMood },
      { type: 'stat', key: 'health', delta: b.overtimeHealth },
    ],
  },
  {
    id: 'employer-letter',
    place: 'work',
    label: t('请人事部开一封雇主证明信', 'Ask HR for an employer letter'),
    note: t(
      `Stamp 4 升级要附最近 ${full.work.upgrade.value.employerLetterMonths} 个月内的雇主信（${src(full.work.upgrade)}），信开得太早会过期。`,
      `A Stamp 4 upgrade needs an employer letter from the last ${full.work.upgrade.value.employerLetterMonths} months (${src(full.work.upgrade)}), so a letter asked for too early goes stale.`,
    ),
    minutes: b.minutes.board,
    oncePerDay: true,
    when: [{ dayKind: 'workday' }],
    effects: [{ type: 'employerLetter' }],
  },
  {
    id: 'permit-renewal',
    place: 'work',
    label: t(
      `和人事部一起向 DETE 在线递交就业许可续期（${euro(full.work.fees.value.gepRenewLong)}，${src(full.work.fees)}）`,
      `File the employment permit renewal with DETE online, with HR (${euro(full.work.fees.value.gepRenewLong)}, ${src(full.work.fees)})`,
    ),
    note: t(
      `就业许可到期前 ${full.work.permitRenewal.value.windowMonths} 个月内可以向 DETE 递交续期（${src(full.work.permitRenewal)}）。Stamp 1 的 IRP 续期要先拿到 DETE 批出的有效新许可才能递交（${src(full.registration)}，登记常见问题）。游戏只记这次递交，不预设 DETE 的决定，所以依附新许可的 IRP 续期在这一局里办不了；IRP 到期前若没有递交 Stamp 4 升级或离开，故事仍会以身份过期收场。`,
      `A permit renewal can be filed with DETE within ${full.work.permitRenewal.value.windowMonths} months before the permit expires (${src(full.work.permitRenewal)}). The Stamp 1 IRP renewal needs a valid new permit from DETE first (${src(full.registration)}, registration FAQ). The game records this filing but not DETE’s decision, so the IRP renewal that depends on the new permit cannot be made in this game; unless you file the Stamp 4 upgrade or leave before the IRP expires, the story still ends with the lapsed permission.`,
    ),
    minutes: b.minutes.paperwork,
    when: [{ dayKind: 'workday' }],
    effects: [
      { type: 'money', delta: -full.work.fees.value.gepRenewLong },
      { type: 'permitRenewal' },
    ],
  },
  {
    id: 'class',
    place: 'library',
    label: t('参加图书馆英语会话角', 'Join the library’s conversation club'),
    minutes: b.minutes.class,
    oncePerDay: true,
    effects: [
      { type: 'money', delta: -b.classCost },
      { type: 'stat', key: 'english', delta: b.classEnglish },
    ],
  },
  {
    id: 'ceili',
    place: 'college',
    label: t('跟着学跳 céilí 集体舞', 'Learn céilí dancing'),
    minutes: b.minutes.relax,
    oncePerDay: true,
    effects: [
      { type: 'money', delta: -b.classCost },
      { type: 'stat', key: 'mood', delta: b.sessionMood },
      { type: 'stat', key: 'health', delta: 1 },
    ],
  },
  {
    id: 'referees',
    place: 'college',
    label: t(
      '请三位邻居在入籍表上作推荐人',
      'Ask three neighbours to be referees',
    ),
    note: t(
      `入籍申请表要 ${full.naturalisation.identity.value.referees} 位推荐人（${src(full.naturalisation.identity)}）。游戏里要和三位镇民交上朋友，他们才肯签。`,
      `The naturalisation form needs ${full.naturalisation.identity.value.referees} referees (${src(full.naturalisation.identity)}). In the game three townsfolk must be your friends before they sign.`,
    ),
    minutes: b.minutes.paperwork,
    effects: [{ type: 'referees' }],
  },
  {
    id: 'witness',
    place: 'college',
    label: t(
      '请和平专员见证入籍申请表',
      'Have the Peace Commissioner witness your citizenship form',
    ),
    note: t(
      '入籍申请表要在见证人面前签署。和平专员见证不收费。',
      'The citizenship form is signed in front of a witness. A Peace Commissioner does this free of charge.',
    ),
    minutes: b.minutes.paperwork,
    effects: [{ type: 'witness' }],
  },
  {
    id: 'declaration',
    place: 'college',
    label: t(
      '在和平专员面前签署配偶法定声明',
      'Make the spouse’s statutory declaration before the Peace Commissioner',
    ),
    minutes: b.minutes.paperwork,
    effects: [{ type: 'declaration' }],
  },
  {
    id: 'gp',
    place: 'gp',
    label: t('看 GP', 'See the GP'),
    minutes: b.minutes.gp,
    oncePerDay: true,
    effects: [
      { type: 'money', delta: -b.gpCost },
      { type: 'stat', key: 'health', delta: b.gpHealth },
    ],
  },
  {
    id: 'relax',
    place: 'pub',
    label: t('来一碗炖菜和一品脱', 'A bowl of stew and a pint'),
    minutes: b.minutes.relax,
    oncePerDay: true,
    effects: [
      { type: 'money', delta: -b.relaxCost },
      { type: 'stat', key: 'mood', delta: b.relaxMood },
    ],
  },
  {
    id: 'session',
    place: 'pub',
    label: t('坐在角落听传统音乐 session', 'Sit in on the trad session'),
    minutes: b.minutes.relax,
    oncePerDay: true,
    when: [{ minuteMin: 1260 }],
    effects: [
      { type: 'stat', key: 'mood', delta: b.sessionMood },
      { type: 'friendship', npc: 'declan', delta: 10 },
    ],
  },
  {
    id: 'coffee',
    place: 'cafe',
    label: t('一杯咖啡配司康', 'A coffee and a scone'),
    minutes: b.minutes.coffee,
    oncePerDay: true,
    effects: [
      { type: 'money', delta: -b.coffeeCost },
      { type: 'stat', key: 'mood', delta: b.coffeeMood },
    ],
  },
  ...[
    ['reading-chair', '每季心情、健康各加一点', '+1 mood and health/quarter'],
    ['warm-curtains', '每季心情加一点', '+1 mood/quarter'],
    ['desk-lamp', '每季健康加一点', '+1 health/quarter'],
  ].map(([id, zhCN, en]): IeActivity => ({
    id: `furnish-${id}`,
    place: 'shop',
    minutes: b.minutes.buy,
    label: t(
      `添置${ieFurnishingNames[id].zhCN}（${zhCN}） · ${euro(b.furnishings[id].price)}，限一件`,
      `Buy ${ieFurnishingNames[id].en} (${en}) · ${euro(b.furnishings[id].price)}, one per home`,
    ),
    effects: [{ type: 'money', delta: -b.furnishings[id].price }],
  })),
  {
    id: 'assessment',
    place: 'council',
    label: t('请志愿者帮忙看看评估', 'Ask a volunteer for an assessment'),
    minutes: 0,
    effects: [{ type: 'none' }],
  },
  {
    id: 'revenue-records',
    place: 'council',
    label: t(
      '在 Revenue myAccount 打出雇佣明细，和工资单对一遍',
      'Print the Revenue employment summary and check it against your payslips',
    ),
    note: t(
      'Stamp 4 升级要核对工资单与 Revenue 记录，两边对得上才好递交。游戏里免费，只花时间。',
      'A Stamp 4 upgrade checks payslips against Revenue records, so make sure they match. Free in this game; it only takes time.',
    ),
    minutes: b.minutes.paperwork,
    effects: [{ type: 'revenueRecords' }],
  },
  {
    id: 'extend',
    place: 'visa',
    label: t('在线续期 IRP', 'Renew your IRP online'),
    minutes: b.minutes.paperwork,
    oncePerDay: true,
    effects: [{ type: 'renewal' }],
  },
  {
    id: 'settle',
    place: 'visa',
    label: t('申请升级到 Stamp 4', 'Apply to upgrade to Stamp 4'),
    minutes: b.minutes.paperwork,
    effects: [
      { type: 'money', delta: -fees.registration },
      { type: 'ending', ending: 'settled' },
    ],
  },
  {
    id: 'naturalise',
    place: 'visa',
    label: t(
      `递交入籍申请（申请费 ${euro(fees.naturalisation)}，${src(full.naturalisation.fee)}）`,
      `Apply for naturalisation (fee ${euro(fees.naturalisation)}, ${src(full.naturalisation.fee)})`,
    ),
    minutes: b.minutes.paperwork,
    effects: [
      { type: 'money', delta: -fees.naturalisation },
      { type: 'ending', ending: 'settled' },
    ],
  },
  ...([1, 3, 6] as const).map((months): IeActivity => ({
    id: `travel-${months}`,
    place: 'station',
    label: t(
      `回国探亲 ${months} 个月`,
      `Visit home for ${months} month${months === 1 ? '' : 's'}`,
    ),
    note: t(
      '回程那天 IRP 必须仍然有效。游戏按季度计时，回国后要到回程日当天或之后开始的第一个季度的工作日才继续；若这样会错过到期前最后一个工作日、来不及续期，就不提供这趟行程。离开住处超过一个月要把在外地址告诉登记官（Immigration Act 2004 s9(2)(d)），游戏出发时一并办好。出入境记录会计入入籍的连续居住与缺席天数。',
      'Your IRP must still be valid on the day you return. The game counts in quarters, so play resumes on the working day of the first quarter that starts on or after your return; a trip that would skip the last working day before the expiry, leaving no day to renew, is not offered. Away from home for over a month, you must give a registration officer your address abroad (Immigration Act 2004 s9(2)(d)); the game does this as you leave. Trips count in the continuous residence and absence checks for naturalisation.',
    ),
    minutes: 0,
    effects: [
      { type: 'money', delta: -b.travelCostPerMonth * months },
      { type: 'stat', key: 'mood', delta: b.travelMood },
    ],
  })),
  {
    id: 'leave',
    place: 'station',
    label: t('离开爱尔兰', 'Leave Ireland'),
    minutes: 0,
    effects: [{ type: 'ending', ending: 'left' }],
  },
  {
    id: 'rent-plot',
    place: 'allotment',
    label: t('租一块社区菜园', 'Rent an allotment plot'),
    minutes: b.minutes.rent,
    effects: [{ type: 'money', delta: -b.plotAnnualRent }],
  },
  {
    id: 'board',
    place: 'board',
    label: t('看看社区告示板', 'Read the noticeboard'),
    minutes: b.minutes.board,
    oncePerDay: true,
    effects: [{ type: 'stat', key: 'mood', delta: b.boardMood }],
  },
  {
    id: 'bench',
    place: 'bench',
    label: t('坐着看天鹅划过运河', 'Watch the swans on the canal'),
    minutes: b.minutes.bench,
    oncePerDay: true,
    effects: [{ type: 'stat', key: 'mood', delta: b.benchMood }],
  },
  {
    id: 'walking-club',
    place: 'bench',
    label: t(
      `报名本季运河健走会（${euro(b.clubFee)}；本季心情、健康加成）`,
      `Join this quarter’s canal walking club (${euro(b.clubFee)}; mood and health this quarter)`,
    ),
    minutes: b.minutes.bench,
    effects: [{ type: 'money', delta: -b.clubFee }],
  },
  {
    id: 'candle',
    place: 'church',
    label: t('进教堂点一支蜡烛', 'Light a candle in St Brigid’s'),
    minutes: b.minutes.bench,
    oncePerDay: true,
    effects: [
      { type: 'money', delta: -b.candleCost },
      { type: 'stat', key: 'mood', delta: b.benchMood },
    ],
  },
  {
    id: 'festival',
    place: 'green',
    label: t('逛广场上的节日摊位', 'Wander the festival stalls'),
    minutes: b.minutes.festival,
    oncePerDay: true,
    when: [{ dayKind: 'special' }],
    effects: [{ type: 'stat', key: 'mood', delta: b.festivalMood }],
  },
  ...(
    [
      [
        'brigid',
        'brigid-cross',
        '用灯芯草编一个圣布丽吉德十字',
        'Weave a St Brigid’s cross from rushes',
      ],
      [
        'patrick',
        'parade',
        '在游行路边挥三叶草小旗',
        'Wave a shamrock flag at the parade',
      ],
      [
        'bloomsday',
        'reading',
        '戴上草帽，听人朗读《尤利西斯》',
        'Put on a boater and listen to Ulysses',
      ],
      [
        'halloween',
        'bonfire',
        '围着篝火切巴姆布拉克，看谁吃到戒指',
        'Share the barmbrack by the bonfire and hunt for the ring',
      ],
    ] as const
  ).flatMap(([festival, id, zhCN, en]): IeActivity[] =>
    [festival, `${festival}-late` as const].map((day) => ({
      id,
      place: 'green',
      label: t(zhCN, en),
      minutes: b.minutes.festival,
      oncePerDay: true,
      when: [
        { festival: day },
        {
          minuteMin:
            festival === 'halloween' ? b.halloweenStart : b.festivalStart,
        },
      ],
      effects: [{ type: 'stat', key: 'mood', delta: b.festivalMood }],
    })),
  ),
];
