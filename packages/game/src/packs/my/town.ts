import type {
  Activity,
  Festival,
  Item,
  Place,
  Quarter,
  Recipe,
  Text,
} from '../../model';
import { myBalance as b } from './balance';
import { values, type MyEffect, type MyFestival } from './rules';

type MyActivity = Activity<MyEffect, MyFestival>;
const t = (zhCN: string, en: string): Text => ({ zhCN, en });
export const rm = (value: number) =>
  `RM${Math.round(value).toLocaleString('en-GB')}`;

/**
 * Taman Bayu, a fictional estate outside Kuala Lumpur. Place IDs follow the
 * shared game shell: `visa` handles permission, `council` shows the
 * assessment, `green` hosts festivals, `pond` is for fishing and
 * `allotment` for plots.
 */
export const myPlaces: Place[] = [
  { id: 'home', name: t('巴尤公寓', 'Bayu Apartments'), kind: 'building' },
  {
    id: 'work',
    name: t('商业中心', 'Business centre'),
    kind: 'building',
    hours: { opens: 540, closes: 1200, dayKinds: ['workday'] },
  },
  {
    id: 'college',
    name: t('马来语班', 'Malay class'),
    kind: 'building',
    hours: { opens: 600, closes: 1260 },
  },
  {
    id: 'library',
    name: t('公共图书馆', 'Public library'),
    kind: 'building',
    hours: { opens: 540, closes: 1140 },
  },
  {
    id: 'gp',
    name: t('巴尤诊所', 'Klinik Bayu'),
    kind: 'building',
    hours: { opens: 510, closes: 1260 },
  },
  {
    id: 'pub',
    name: t('沙威嘛嘛档', 'Selvam’s mamak'),
    kind: 'building',
    hours: { opens: 360, closes: 1440 },
  },
  {
    id: 'cafe',
    name: t('林记茶室', 'Kopitiam Lim'),
    kind: 'building',
    hours: { opens: 420, closes: 1020 },
  },
  {
    id: 'shop',
    name: t('街角杂货店', 'Corner kedai runcit'),
    kind: 'building',
    hours: { opens: 480, closes: 1320 },
  },
  {
    id: 'council',
    name: t('法律援助处', 'Legal aid desk'),
    kind: 'building',
    hours: { opens: 540, closes: 1080, dayKinds: ['workday', 'weekend'] },
  },
  {
    id: 'tax',
    name: t('税务服务处', 'Tax office'),
    kind: 'building',
    hours: { opens: 480, closes: 1020, dayKinds: ['workday'] },
  },
  {
    id: 'esd',
    name: t('外籍人士中心', 'Expat centre'),
    kind: 'building',
    hours: { opens: 480, closes: 1020, dayKinds: ['workday'] },
  },
  {
    id: 'visa',
    name: t('移民局办事处', 'Immigration office'),
    kind: 'building',
    hours: { opens: 480, closes: 1020, dayKinds: ['workday'] },
  },
  {
    id: 'station',
    name: t('巴尤轻快铁站', 'Bayu LRT station'),
    kind: 'building',
    hours: { opens: 360, closes: 1440 },
  },
  {
    id: 'market',
    name: t('周末夜市', 'Weekend pasar malam'),
    kind: 'outdoor',
    hours: { opens: 1050, closes: 1380, dayKinds: ['weekend'] },
  },
  ...(['allotment', 'pond', 'board', 'green', 'bench'] as const).map(
    (id, i): Place => ({
      id,
      kind: 'outdoor',
      name: [
        t('社区菜园', 'Community garden'),
        t('巴尤湖', 'Tasik Bayu'),
        t('居民协会告示板', 'Residents’ board'),
        t('巴尤广场', 'Dataran Bayu'),
        t('湖边长椅', 'Lakeside bench'),
      ][i],
    }),
  ),
];

// Crops drawn with the shared crop art. Near the equator most grow all year.
const crops: [string, string, string, Quarter[]][] = [
  ['cucumber', '黄瓜（timun）', 'Cucumber (timun)', [1, 2, 3, 4]],
  ['corn', '玉米（jagung）', 'Sweetcorn (jagung)', [2, 3, 4]],
  ['tomato', '番茄', 'Tomato', [1, 2, 3]],
  ['turnip', '沙葛（sengkuang）', 'Jicama (sengkuang)', [1, 4]],
  ['potato', '番薯（keledek）', 'Sweet potato (keledek)', [1, 2, 3, 4]],
];

export const myFish = [
  ['tilapia', '非洲鲫鱼（tilapia）', 'Tilapia'],
  ['keli', '塘虱鱼（keli）', 'Walking catfish (keli)'],
  ['haruan', '生鱼（haruan）', 'Snakehead (haruan)'],
  ['sebarau', '斑鱼（sebarau）', 'Hampala barb (sebarau)'],
] as const;

export const myItems: Item[] = [
  ...crops.flatMap(([id, zhCN, en, seasons]): Item[] => [
    {
      id,
      name: { zhCN, en },
      kind: 'crop',
      edible: { mood: b.food.cropMood, health: b.food.cropHealth },
    },
    {
      id: `seed-${id}`,
      name: {
        zhCN: `${zhCN.replace(/（.*）/, '')}种子`,
        en: `${en.replace(/ \(.*\)/, '')} seeds`,
      },
      kind: 'seed',
      price: b.prices.seed,
      grows: { crop: id, days: b.cropDays, seasons },
    },
  ]),
  ...myFish.map(([id, zhCN, en]): Item => ({
    id,
    name: { zhCN, en },
    kind: 'fish',
    edible: { health: b.food.fishHealth },
  })),
  { id: 'old-boot', name: t('旧拖鞋', 'Old flip-flop'), kind: 'junk' },
  {
    id: 'shopping-trolley',
    name: t('生锈的鸟笼', 'Rusty birdcage'),
    kind: 'junk',
  },
  {
    id: 'milo',
    name: t('冰美禄', 'Iced Milo'),
    kind: 'food',
    price: b.prices.milo,
    edible: { mood: b.food.teaMood },
  },
  {
    id: 'kuih',
    name: t('娘惹糕', 'Nyonya kuih'),
    kind: 'food',
    price: b.prices.kuih,
    edible: { mood: b.food.sweetMood },
  },
  {
    id: 'pineapple-tarts',
    name: t('黄梨挞', 'Pineapple tarts'),
    kind: 'gift',
    price: b.prices.tarts,
    edible: { mood: b.food.sweetMood },
  },
  {
    id: 'flowers',
    name: t('一小束胡姬花', 'A few orchids'),
    kind: 'gift',
    price: b.prices.flowers,
  },
  ...(
    [
      ['kuih-bangkit', '新年饼', 'Kuih bangkit'],
      ['satay', '沙爹', 'Satay'],
      ['cendol', '煎蕊', 'Cendol'],
      ['kek-lapis', '千层糕', 'Kek lapis'],
    ] as const
  ).map(([id, zhCN, en]): Item => ({
    id,
    name: { zhCN, en },
    kind: 'food',
    price: b.prices.festival,
    edible: { mood: b.food.mealMood, health: 1 },
  })),
  ...(
    [
      ['nasi-lemak', '椰浆饭', 'Nasi lemak'],
      ['ikan-bakar', '烤鱼', 'Ikan bakar'],
      ['asam-laksa', '亚参叻沙', 'Asam laksa'],
      ['jagung-rebus', '牛油玉米', 'Buttered sweetcorn'],
      ['rojak', '啰喏', 'Rojak'],
      ['kuih-keledek', '番薯球', 'Sweet potato balls'],
    ] as const
  ).map(([id, zhCN, en]): Item => ({
    id,
    name: { zhCN, en },
    kind: 'food',
    edible: { mood: b.food.mealMood, health: b.food.mealHealth },
  })),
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
export const myRecipes: Recipe[] = [
  recipe('nasi-lemak', '做椰浆饭', 'Make nasi lemak', {
    cucumber: 1,
    tomato: 1,
  }),
  recipe('ikan-bakar', '用香蕉叶烤鱼', 'Grill fish in banana leaf', {
    tilapia: 1,
  }),
  recipe('asam-laksa', '煮亚参叻沙', 'Cook asam laksa', {
    sebarau: 1,
    cucumber: 1,
  }),
  recipe('jagung-rebus', '煮牛油玉米', 'Boil buttered sweetcorn', {
    corn: 1,
  }),
  recipe('rojak', '拌啰喏', 'Toss a rojak', { turnip: 1, cucumber: 1 }),
  recipe('kuih-keledek', '炸番薯球', 'Fry sweet potato balls', {
    potato: 2,
  }),
];

// Fixed dates by custom, not policy: New Year's Eve (31 December),
// Labour Day (1 May), National Day (31 August) and Malaysia Day (16
// September). The town's Malaysia Day carnival moves to the next week when
// the holiday falls on the quarter's playable weekend.
export const myFestivals: Festival<MyFestival>[] = [
  {
    id: 'new-year',
    season: 1,
    name: t('湖边跨年夜', 'New Year’s Eve by the lake'),
    text: t(
      '12 月 31 日晚上，广场上摆满塑料椅，嘛嘛档通宵开着。大家等着午夜，湖对岸的烟花一到零点就会升起。',
      'On the night of 31 December, plastic chairs fill the square and the mamak stays open all night. Everyone waits for midnight, when fireworks rise across the lake.',
    ),
  },
  {
    id: 'labour-day',
    season: 2,
    name: t('劳动节家庭日', 'Labour Day family day'),
    text: t(
      '居民协会在广场拉起拔河绳，沙爹炭炉冒着烟。小孩举着风筝在草地上跑。',
      'The residents’ association lays out a tug-of-war rope on the square and the satay grills smoke. Children run the grass with kites.',
    ),
  },
  {
    id: 'merdeka',
    season: 3,
    name: t('国庆日', 'Hari Merdeka'),
    text: t(
      '整条街挂满了辉煌条纹旗。广场的大屏幕重播着游行，每个人都在等那一声「Merdeka！」',
      'Jalur Gemilang flags hang down every street. The big screen on the square replays the parade, and everyone waits for the shout of “Merdeka!”',
    ),
  },
  {
    id: 'malaysia-day',
    season: 4,
    name: t('马来西亚日社区嘉年华', 'Malaysia Day community carnival'),
    text: t(
      '居民协会为马来西亚日办了一场社区嘉年华。沙巴和砂拉越的摊位排成一行：千层糕、哥罗面、竹筒饭。舞台上有人敲着竹筒跳舞。',
      'The residents’ association holds a community carnival for Malaysia Day. Stalls from Sabah and Sarawak line up: kek lapis, kolo mee, rice in bamboo. On stage, dancers step between clapping bamboo poles.',
    ),
  },
];
export const festivalFoods: Record<MyFestival, string> = {
  'new-year': 'kuih-bangkit',
  'labour-day': 'satay',
  merdeka: 'cendol',
  'malaysia-day': 'kek-lapis',
};

export const myNotices: { id: string; text: Text; season?: Quarter }[] = [
  {
    id: 'gotong-royong',
    text: t(
      '本周六上午湖边 gotong-royong 大扫除，自带手套，结束后有炒米粉。',
      'Gotong-royong clean-up by the lake on Saturday morning. Bring gloves; fried bee hoon afterwards.',
    ),
  },
  {
    id: 'fogging',
    text: t(
      '市政厅周三傍晚在 A、B 座喷烟防骨痛热症，请关好窗。',
      'The council fogs blocks A and B against dengue on Wednesday evening. Please close your windows.',
    ),
  },
  {
    id: 'bm-class',
    text: t(
      '社区马来语班招新：周二、周四晚上，欢迎新邻居旁听。',
      'Community Malay class: Tuesday and Thursday evenings. New neighbours welcome to sit in.',
    ),
  },
  {
    id: 'durian',
    season: 3,
    text: t(
      '榴莲季到了。公寓电梯内请勿携带榴莲，谢谢合作。',
      'Durian season is here. No durians in the lifts, please.',
    ),
  },
  {
    id: 'monsoon',
    season: 4,
    text: t(
      '下午常有雷阵雨。暴雨时请勿在湖边逗留。',
      'Afternoon thunderstorms are common. Stay away from the lakeside in heavy rain.',
    ),
  },
  {
    id: 'open-house',
    season: 1,
    text: t(
      '圣诞节开放门户：各家门口贴了时间，邻居都欢迎来坐坐。',
      'Christmas open houses: times are taped to the doors, and neighbours are all welcome.',
    ),
  },
];

/** The shared furniture, as the corner shop sells it. */
export const myFurnishingNames: Record<string, Text> = {
  'reading-chair': t('藤椅', 'Rattan chair'),
  'warm-curtains': t('防晒竹帘', 'Bamboo sun blind'),
  'desk-lamp': t('落地风扇', 'Standing fan'),
};

const prFees = `RM${values.prFeeRm.value}`;

export const myActions: MyActivity[] = [
  {
    id: 'rest',
    place: 'home',
    label: t('开着风扇休息', 'Rest under the fan'),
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
    label: t('午睡', 'Take a nap'),
    minutes: b.minutes.nap,
    oncePerDay: true,
    effects: [
      { type: 'stat', key: 'mood', delta: b.napMood },
      { type: 'stat', key: 'health', delta: b.napHealth },
    ],
  },
  ...(['home', 'library'] as const).map((place): MyActivity => ({
    id: `study-${place}`,
    place,
    label: t('自学马来语', 'Study Malay'),
    minutes: b.minutes.study,
    oncePerDay: true,
    effects: [{ type: 'stat', key: 'malay', delta: b.studyMalay }],
  })),
  {
    id: 'rent-brighter-home',
    place: 'home',
    label: t(
      `搬到看得见湖的高层单位（押金 ${rm(b.housingDeposit)}、搬家 ${rm(b.housingMoveCost)}，每季加租 ${rm(b.housingRent)}；心情、健康持续改善；余额低时退租返押金）`,
      `Move to a high-floor unit with a lake view (${rm(b.housingDeposit)} deposit, ${rm(b.housingMoveCost)} moving, +${rm(b.housingRent)}/quarter; ongoing mood and health; a low balance ends the lease and returns the deposit)`,
    ),
    minutes: b.minutes.paperwork,
    effects: [{ type: 'money', delta: -b.housingDeposit - b.housingMoveCost }],
  },
  {
    id: 'leave-brighter-home',
    place: 'home',
    label: t(
      '退租湖景单位，退回押金',
      'Leave the lake-view unit and recover the deposit',
    ),
    minutes: b.minutes.paperwork,
    when: [{ flag: 'brighter-home' }],
    effects: [{ type: 'money', delta: b.housingDeposit }],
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
    id: 'class',
    place: 'college',
    label: t('上马来语课', 'Join the Malay class'),
    minutes: b.minutes.class,
    oncePerDay: true,
    effects: [
      { type: 'money', delta: -b.classCost },
      { type: 'stat', key: 'malay', delta: b.classMalay },
    ],
  },
  {
    id: 'exam',
    place: 'college',
    label: t('参加马来语会话结业测验', 'Take the Malay conversation test'),
    minutes: b.minutes.exam,
    oncePerDay: true,
    effects: [{ type: 'none' }],
  },
  {
    id: 'gp',
    place: 'gp',
    label: t('看病', 'See the doctor'),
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
    label: t('拉茶配印度煎饼', 'Teh tarik and roti canai'),
    minutes: b.minutes.relax,
    oncePerDay: true,
    effects: [
      { type: 'money', delta: -b.relaxCost },
      { type: 'stat', key: 'mood', delta: b.relaxMood },
    ],
  },
  {
    id: 'football',
    place: 'pub',
    label: t(
      '在嘛嘛档的大屏幕前看球',
      'Watch football on the mamak’s big screen',
    ),
    minutes: b.minutes.relax,
    oncePerDay: true,
    when: [{ minuteMin: 1200 }],
    effects: [
      { type: 'money', delta: -b.relaxCost },
      { type: 'stat', key: 'mood', delta: b.footballMood },
    ],
  },
  {
    id: 'coffee',
    place: 'cafe',
    label: t('白咖啡配咖椰吐司', 'White coffee and kaya toast'),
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
  ].map(([id, zhCN, en]): MyActivity => ({
    id: `furnish-${id}`,
    place: 'shop',
    minutes: b.minutes.buy,
    label: t(
      `添置${myFurnishingNames[id].zhCN}（${zhCN}） · ${rm(b.furnishings[id].price)}，限一件`,
      `Buy a ${myFurnishingNames[id].en} (${en}) · ${rm(b.furnishings[id].price)}, one per home`,
    ),
    effects: [{ type: 'money', delta: -b.furnishings[id].price }],
  })),
  {
    id: 'market-stroll',
    place: 'market',
    label: t(
      '在摊位之间逛一圈，听小贩用三种语言吆喝',
      'Stroll the stalls and hear the sellers call in three languages',
    ),
    minutes: b.minutes.bench,
    oncePerDay: true,
    effects: [
      { type: 'stat', key: 'mood', delta: b.marketStroll },
      { type: 'stat', key: 'malay', delta: 1 },
    ],
  },
  {
    id: 'assessment',
    place: 'council',
    label: t(
      '请法律援助处看看评估',
      'Ask the legal aid desk for an assessment',
    ),
    minutes: 0,
    effects: [{ type: 'none' }],
  },
  {
    id: 'tax-return',
    place: 'tax',
    label: t('申报上一年度个人所得税', 'File last year’s income tax return'),
    note: t(
      '游戏里每年可报一次上一年度。永久居留会看马来西亚的报税记录；RP-T 看的是已缴清的年份，申报后还要缴清余额。报税本身不收费。',
      'Once a year the game lets you file the year before. Permanent residence looks at your Malaysian tax returns; RP-T counts settled years, so settle the balance after filing. Filing is free.',
    ),
    minutes: b.minutes.paperwork,
    effects: [{ type: 'taxReturn' }],
  },
  {
    id: 'tax-pay',
    place: 'tax',
    label: t('缴清税款余额', 'Settle the tax balance'),
    note: t(
      '雇员的税款按月从工资里预扣，申报后若有余额要另外缴清；余额是游戏设定。缴清的年份才算作 RP-T 要求的已缴税年份，而且要连续。',
      'Employees have tax deducted from pay each month; any balance after the return is settled separately, and its amount is a game setting. Only settled years count as the tax paid RP-T asks for, and they must run without a gap.',
    ),
    minutes: b.minutes.paperwork,
    effects: [{ type: 'taxPayment' }],
  },
  {
    id: 'extend',
    place: 'visa',
    label: t('递交准证续签', 'File a pass renewal'),
    minutes: b.minutes.paperwork,
    oncePerDay: true,
    when: [{ visaMonthsLeftMax: b.renewalWindowMonths }],
    effects: [{ type: 'renewal' }],
  },
  {
    id: 'settle',
    place: 'visa',
    label: t('递交永久居留申请', 'Apply for permanent residence'),
    note: t(
      `申请费 ${prFees} 在获批后、领取 Permit Masuk 前缴付（SRC-505 §9.1 p26），所以递交当天不扣款。`,
      `The ${prFees} fee is paid after approval, before the Permit Masuk is issued (SRC-505 §9.1 p26), so nothing is charged on filing.`,
    ),
    minutes: b.minutes.paperwork,
    effects: [{ type: 'ending', ending: 'settled' }],
  },
  ...([1, 3, 6] as const).map((months): MyActivity => ({
    id: `travel-${months}`,
    place: 'station',
    label: t(
      `回国探亲 ${months} 个月`,
      `Visit home for ${months} month${months === 1 ? '' : 's'}`,
    ),
    note: t(
      '准证是多次入境的；回程日和回国那一季的工作日都要在准证有效期内，不然不提供这趟行程。',
      'The pass allows re-entry; the return day and the working day of the quarter you are back must both fall within the pass, or the trip is not offered.',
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
    label: t('离开马来西亚', 'Leave Malaysia'),
    minutes: 0,
    effects: [{ type: 'ending', ending: 'left' }],
  },
  {
    id: 'rent-plot',
    place: 'allotment',
    label: t('租一块社区菜地', 'Rent a garden plot'),
    minutes: b.minutes.rent,
    effects: [{ type: 'money', delta: -b.plotAnnualRent }],
  },
  {
    id: 'board',
    place: 'board',
    label: t('看看居民协会告示', 'Read the residents’ notices'),
    minutes: b.minutes.board,
    oncePerDay: true,
    effects: [{ type: 'stat', key: 'mood', delta: b.boardMood }],
  },
  {
    id: 'bench',
    place: 'bench',
    label: t('坐着看湖', 'Sit and watch the lake'),
    minutes: b.minutes.bench,
    oncePerDay: true,
    effects: [{ type: 'stat', key: 'mood', delta: b.benchMood }],
  },
  {
    id: 'walking-club',
    place: 'bench',
    label: t(
      `报名本季湖边晨走会（${rm(b.clubFee)}；本季心情、健康加成）`,
      `Join this quarter’s lakeside morning walkers (${rm(b.clubFee)}; mood and health this quarter)`,
    ),
    minutes: b.minutes.bench,
    effects: [{ type: 'money', delta: -b.clubFee }],
  },
  {
    id: 'festival',
    place: 'green',
    label: t('逛节日摊位', 'Wander the festival stalls'),
    minutes: b.minutes.festival,
    oncePerDay: true,
    when: [{ dayKind: 'special' }],
    effects: [{ type: 'stat', key: 'mood', delta: b.festivalMood }],
  },
  ...(
    [
      [
        'new-year',
        'countdown',
        '在湖边倒数看烟花',
        'Count down to the fireworks',
      ],
      ['labour-day', 'tug-of-war', '加入拔河队', 'Join the tug of war'],
      [
        'merdeka',
        'flag-wave',
        '挥着国旗喊「Merdeka！」',
        'Wave the flag and shout “Merdeka!”',
      ],
      ['malaysia-day', 'bamboo-dance', '跳一段竹竿舞', 'Try the bamboo dance'],
    ] as const
  ).map(([festival, id, zhCN, en]): MyActivity => ({
    id,
    place: 'green',
    label: t(zhCN, en),
    // The countdown lasts until just before midnight (see actionDetails).
    minutes: festival === 'new-year' ? 1 : b.minutes.festival,
    oncePerDay: true,
    when: [
      { festival },
      {
        minuteMin: festival === 'new-year' ? b.newYearStart : b.festivalStart,
      },
    ],
    effects: [{ type: 'stat', key: 'mood', delta: b.festivalMood }],
  })),
];
