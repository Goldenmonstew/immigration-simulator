import type { CountryResult } from '@uk-immigration/engine';
import type { Character, CharacterProfile, GameEvent, Text } from '../../model';
import { ieBalance as b } from './balance';
import type { IeEffect, IeFestival, IeTimeline } from './rules';

type IeCharacter = Character<IeTimeline, IeEffect, CountryResult, IeFestival>;
type IeEvent = GameEvent<IeEffect, IeFestival>;
const t = (zhCN: string, en: string): Text => ({ zhCN, en });

// Fictional individual facts below (dates, documents, character), not policy
// thresholds. Character facts that are the person's own (no record, nothing
// to hide, intends to stay, holds a passport and an IRP) are part of the
// story; checklists that ISD or the Department checks are left to play.
const goodCharacter = { record: 'none', disclosed: true } as const;
const citizenship: IeTimeline['citizenship'] = {
  entitlement: 'none',
  character: goodCharacter,
  intendToReside: 'state',
  willingToDeclare: true,
  identityDocuments: ['validPassport', 'irp'],
  birthCertificateOrAcceptedAlternative: true,
};

export const gepProfile: CharacterProfile = {
  id: 'gep',
  name: t('马特乌斯·里贝罗', 'Mateus Ribeiro'),
  intro: t(
    '马特乌斯来自巴西贝洛奥里藏特，2023 年夏天拿一般就业许可（GEP）来到都柏林，在码头区一家餐馆当分部主厨。他住在运河边的红砖排屋里，每天骑车上班。人物与事件均为虚构。',
    'Mateus from Belo Horizonte came to Dublin in summer 2023 on a General Employment Permit and works as chef de partie at a Docklands restaurant. He lives in a red-brick terrace by the canal and cycles to work. All characters and events are fictional.',
  ),
  sprite: 'urban/rahman.png',
};
export const spouseProfile: CharacterProfile = {
  id: 'spouse',
  name: t('何静怡', 'Jingyi He'),
  intro: t(
    '静怡来自成都，2023 年和在成都教英语的爱尔兰人基安结婚，2024 年夏天一起搬回都柏林，持爱尔兰公民配偶的 Stamp 4。她给出版社画插画，周末在图书馆带儿童手工课。只评估静怡本人，人物与事件均为虚构。',
    'Jingyi from Chengdu married Cian, an Irishman teaching English in Chengdu, in 2023, and they moved to Dublin in summer 2024. She holds Stamp 4 as an Irish citizen’s spouse, illustrates for a publisher and runs a children’s craft hour at the library. Only Jingyi is assessed; all characters and events are fictional.',
  ),
  sprite: 'urban/ka-ning-partner.png',
};

const renewalFolder: IeEvent = {
  id: 'ie-renewal-folder',
  channel: 'place:home',
  title: t('IRP 卡上的日期', 'The date on the IRP card'),
  text: t(
    'IRP 卡背面的到期日越来越近。你把护照、卡和最近的工资单放进同一个文件夹，在日历上圈出网上续期开放的那天。',
    'The expiry on the back of your IRP card is getting closer. Passport, card and recent payslips go into one folder, and you circle the day online renewal opens.',
  ),
  weight: 3,
  once: true,
  when: [{ visaMonthsLeftMax: 4 }],
  choices: [
    {
      id: 'plan',
      label: t('写进手机日历提醒', 'Set a phone reminder'),
      effects: [{ type: 'stat', key: 'mood', delta: 3 }],
    },
    {
      id: 'later',
      label: t('先把文件夹放回抽屉', 'Put the folder back in the drawer'),
      effects: [{ type: 'stat', key: 'mood', delta: 4 }],
    },
  ],
};

const gepEvents: IeEvent[] = [
  renewalFolder,
  {
    id: 'gep-brunch-rush',
    channel: 'morning',
    title: t('周末早午餐', 'Weekend brunch rush'),
    text: t(
      '主厨发来消息：周末早午餐订满了，问你能不能来帮四个小时。',
      'Head chef texts: brunch is fully booked this weekend. Can you do four hours?',
    ),
    weight: 3,
    when: [{ dayKind: 'weekend' }],
    choices: [
      {
        id: 'go',
        label: t('去，顺便试新菜单', 'Go, and try out a new dish'),
        effects: [
          { type: 'money', delta: 90 },
          { type: 'stat', key: 'career', delta: 3 },
          { type: 'stat', key: 'health', delta: -2 },
        ],
      },
      {
        id: 'rest',
        label: t('这周想歇着', 'Keep the weekend'),
        effects: [{ type: 'stat', key: 'mood', delta: 3 }],
      },
    ],
  },
  {
    id: 'gep-bike-puncture',
    channel: 'morning',
    title: t('车胎瘪了', 'A flat tyre'),
    text: t(
      '下楼一看，自行车前胎瘪了，外面还在下毛毛雨。',
      'Downstairs, the bike’s front tyre is flat and it is drizzling.',
    ),
    weight: 2,
    when: [{ dayKind: 'workday' }],
    choices: [
      {
        id: 'bus',
        label: t('改坐公交', 'Take the bus'),
        effects: [
          { type: 'money', delta: -3 },
          { type: 'stat', key: 'english', delta: 1 },
        ],
      },
      {
        id: 'fix',
        label: t('蹲在门口补好再骑', 'Patch it on the doorstep'),
        effects: [
          { type: 'stat', key: 'health', delta: 1 },
          { type: 'stat', key: 'mood', delta: -1 },
        ],
      },
    ],
  },
  {
    id: 'gep-mum-call',
    channel: 'phone',
    title: t('妈妈的视频', 'A video call from Mum'),
    text: t(
      '妈妈举着一锅黑豆饭：「爱尔兰人吃得惯你做的菜吗？」',
      'Mum holds up a pot of feijoada. “Do the Irish like your cooking?”',
    ),
    weight: 2,
    choices: [
      {
        id: 'show',
        label: t(
          '翻出手机里的小镇照片给她看',
          'Show her your photos of the town',
        ),
        effects: [{ type: 'stat', key: 'mood', delta: 6 }],
      },
      {
        id: 'short',
        label: t(
          '聊十分钟，约好周末再打',
          'Ten minutes now, more at the weekend',
        ),
        effects: [{ type: 'stat', key: 'mood', delta: 3 }],
      },
    ],
  },
  {
    id: 'gep-declan-menu',
    channel: 'npc:declan',
    speaker: 'declan',
    title: t('酒馆的菜单', 'A menu for the pub'),
    text: t(
      '德克兰把一张油乎乎的菜单推过来：「我们的炖菜二十年没变过了。你给出出主意？」',
      'Declan pushes a greasy menu across the bar. “Our stew hasn’t changed in twenty years. Any ideas?”',
    ),
    weight: 3,
    once: true,
    choices: [
      {
        id: 'help',
        label: t('周末来后厨帮他试菜', 'Help him test dishes at the weekend'),
        effects: [
          { type: 'stat', key: 'mood', delta: 4 },
          { type: 'friendship', npc: 'declan', delta: 30 },
        ],
      },
      {
        id: 'joke',
        label: t(
          '笑着说别动，这就是传统',
          '“Don’t touch it. That’s tradition.”',
        ),
        effects: [{ type: 'friendship', npc: 'declan', delta: 15 }],
      },
    ],
  },
  {
    id: 'gep-tomasz-advice',
    channel: 'npc:tomasz',
    speaker: 'tomasz',
    title: t('托马什的经验', 'Tomasz’s advice'),
    text: t(
      '托马什一边理货一边说：「升 Stamp 4 那年，我差点栽在雇主信上。日期太早，人家不收。」',
      'Tomasz stacks tins as he talks. “The year I went for Stamp 4, the employer letter nearly sank me. Dated too early, they wouldn’t take it.”',
    ),
    weight: 3,
    once: true,
    when: [{ yearMin: 2 }],
    choices: [
      {
        id: 'note',
        label: t(
          '记下来：雇主信临近递交再要',
          'Note it: ask for the letter close to filing',
        ),
        effects: [
          { type: 'stat', key: 'mood', delta: 2 },
          { type: 'friendship', npc: 'tomasz', delta: 25 },
        ],
      },
    ],
  },
];

const spouseEvents: IeEvent[] = [
  renewalFolder,
  {
    id: 'sp-cian-shift',
    channel: 'place:home',
    title: t('早班回来的人', 'Back from the early shift'),
    text: t(
      '基安开完早班 DART 回来，手里拎着一袋热乎乎的薯条：「今天海边风大得能把人吹进海里。」',
      'Cian is back from the early DART shift with a bag of hot chips. “The wind at the coast nearly blew me into the sea.”',
    ),
    weight: 2,
    when: [{ minuteMin: 1080 }],
    choices: [
      {
        id: 'cook',
        label: t('给他煮一碗担担面', 'Make him dan dan noodles'),
        effects: [
          { type: 'stat', key: 'mood', delta: 5 },
          { type: 'friendship', npc: 'cian', delta: 25 },
        ],
      },
      {
        id: 'share',
        label: t('一起坐在窗边吃薯条', 'Share the chips by the window'),
        effects: [{ type: 'stat', key: 'mood', delta: 4 }],
      },
    ],
  },
  {
    id: 'sp-spring-festival',
    channel: 'phone',
    season: 1,
    // Only on the quarter's festival day (1 February), which falls in the
    // weeks around the Spring Festival; the text names no day.
    when: [{ dayKind: 'special' }],
    title: t('外婆的视频', 'A call from Grandma'),
    text: t(
      '春节前后，成都家里总是格外热闹。外婆凑到镜头前：「爱尔兰冷不冷？吃得到火锅吗？」',
      'Around the Spring Festival the family home in Chengdu is always lively. Grandma leans in: “Is Ireland cold? Can you get hotpot?”',
    ),
    weight: 3,
    once: true,
    choices: [
      {
        id: 'hotpot',
        label: t(
          '挂了电话，给基安发消息约一顿火锅',
          'Hang up and text Cian to plan a hotpot night',
        ),
        effects: [
          { type: 'money', delta: -20 },
          { type: 'stat', key: 'mood', delta: 6 },
          { type: 'friendship', npc: 'cian', delta: 15 },
        ],
      },
      {
        id: 'show',
        label: t(
          '翻出手机里的小镇照片给她看',
          'Show her your photos of the town',
        ),
        effects: [{ type: 'stat', key: 'mood', delta: 5 }],
      },
    ],
  },
  {
    id: 'sp-commission',
    channel: 'morning',
    title: t('一本绘本的约稿', 'A picture-book commission'),
    text: t(
      '出版社发来邮件：一本关于都柏林运河天鹅的绘本，问你接不接。',
      'The publisher emails: a picture book about the swans of the Dublin canals. Will you take it?',
    ),
    weight: 3,
    once: true,
    choices: [
      {
        id: 'yes',
        label: t('接下，去运河边写生', 'Take it, and sketch by the canal'),
        effects: [
          { type: 'money', delta: 600 },
          { type: 'stat', key: 'career', delta: 4 },
          { type: 'stat', key: 'health', delta: -2 },
        ],
      },
      {
        id: 'later',
        label: t('手头太满，下次再说', 'Too busy this time'),
        effects: [{ type: 'stat', key: 'health', delta: 2 }],
      },
    ],
  },
  {
    id: 'sp-mother-in-law',
    channel: 'letter',
    title: t('婆婆的包裹', 'A parcel from your mother-in-law'),
    text: t(
      '基安妈妈从戈尔韦寄来一件手织毛衣，纸条上写着：「都柏林风大，穿暖和。」',
      'Cian’s mum sends a hand-knitted jumper from Galway. The note says: “Dublin is windy. Wrap up.”',
    ),
    weight: 2,
    once: true,
    choices: [
      {
        id: 'call',
        label: t('穿上毛衣打电话道谢', 'Put it on and call to say thanks'),
        effects: [
          { type: 'stat', key: 'mood', delta: 5 },
          { type: 'stat', key: 'english', delta: 1 },
        ],
      },
      {
        id: 'draw',
        label: t('画一张明信片寄回去', 'Draw a postcard to send back'),
        effects: [
          { type: 'money', delta: -2 },
          { type: 'stat', key: 'mood', delta: 4 },
        ],
      },
    ],
  },
  {
    id: 'sp-craft-hour',
    channel: 'place:library',
    title: t('儿童手工课', 'The children’s craft hour'),
    text: t(
      '艾菲问你下个月能不能多带一场：「孩子们都想学画熊猫。」',
      'Aoife asks if you could run an extra session next month. “The kids all want to draw pandas.”',
    ),
    weight: 3,
    once: true,
    choices: [
      {
        id: 'yes',
        label: t(
          '答应，顺便教几个中文字',
          'Yes, and teach a few Chinese characters',
        ),
        effects: [
          { type: 'stat', key: 'mood', delta: 5 },
          { type: 'friendship', npc: 'aoife', delta: 25 },
        ],
      },
      {
        id: 'no',
        label: t('这个月先歇一歇', 'Not this month'),
        effects: [{ type: 'stat', key: 'health', delta: 1 }],
      },
    ],
  },
];

const opening = (
  id: string,
  text: Text,
  choices: IeEvent['choices'],
): IeEvent => ({
  id: `opening-${id}`,
  channel: 'morning',
  title: t('运河畔的早晨', 'Morning in Canalside'),
  text,
  weight: 0,
  once: true,
  choices,
});

const gep: IeCharacter = {
  ...gepProfile,
  startDate: '2026-03-01',
  stats: { money: 9_000, mood: 66, health: 70, english: 52, career: 30 },
  timeline: {
    pathways: ['IE-STAMP4-57', 'IE-NATURALISATION'],
    dateOfBirth: '1992-07-14',
    birthplace: 'elsewhere',
    currentLocation: 'state',
    // A two-year GEP from 2023-07-03, renewed in 2025 for three years.
    permissions: [{ kind: 'stamp1-gep', from: '2023-07-03' }],
    trips: [],
    registration: {
      basis: 'required',
      irpExpiresOn: '2028-07-02',
      addressCurrent: true,
      // A fictional passport valid through the whole game.
      passportValid: true,
    },
    employmentStart: '2023-07-03',
    // The permit runs to the same day as the IRP (fictional).
    permitExpiresOn: '2028-07-02',
    work: {
      basis: 'gep',
      validCorrespondingPermission: true,
      employedInState: true,
      passportIrpAndPermits: true,
      termsComplied: true,
      character: goodCharacter,
      permissionRevoked: false,
    },
    citizenship,
    netIncome: b.netIncome.gep,
  },
  opening: opening(
    'gep',
    t(
      '窗外的运河上起了薄雾，一只天鹅慢悠悠地划过船闸。这是你在都柏林的第三个春天，IRP 卡要到 2028 年夏天才到期。',
      'Mist sits on the canal and a swan drifts past the lock. It is your third spring in Dublin, and the IRP card runs until summer 2028.',
    ),
    [
      {
        id: 'cycle',
        label: t('骑车沿运河兜一圈', 'Cycle along the canal'),
        effects: [{ type: 'stat', key: 'health', delta: 3 }],
      },
      {
        id: 'cook',
        label: t('先给自己煎个蛋', 'Fry yourself an egg first'),
        effects: [{ type: 'stat', key: 'mood', delta: 4 }],
      },
    ],
  ),
  settlement: t(
    'Stamp 4 升级申请提交了，屏幕上跳出一串受理编号。ISD 会再来信。你骑车回家，运河边的天鹅还在老地方。',
    'The Stamp 4 upgrade is filed and a reference number appears on screen. ISD will write. You cycle home, and the swans are where they always are.',
  ),
  events: gepEvents,
};

const spouse: IeCharacter = {
  ...spouseProfile,
  startDate: '2026-03-01',
  stats: { money: 7_000, mood: 70, health: 70, english: 60, career: 20 },
  timeline: {
    pathways: ['IE-STAMP4-IRISH-FAMILY', 'IE-SPOUSE'],
    dateOfBirth: '1994-03-02',
    birthplace: 'elsewhere',
    currentLocation: 'state',
    permissions: [{ kind: 'stamp4', from: '2024-07-01' }],
    trips: [],
    marriedOn: '2023-05-20',
    registration: {
      basis: 'required',
      irpExpiresOn: '2027-06-30',
      addressCurrent: true,
      passportValid: true,
    },
    family: {
      relationship: 'spouse',
      relationshipValidAndGenuine: true,
      livingTogether: true,
      intendsToLiveTogetherInState: true,
      sponsorAdult: true,
      sponsorIrish: true,
      sponsorLawfulAndResident: true,
      establishedFamilyPermission: true,
    },
    citizenship: {
      ...citizenship,
      spouse: {
        relationship: 'spouse',
        irishCitizen: true,
        recognised: true,
        livingTogether: true,
      },
    },
    netIncome: b.netIncome.spouse,
  },
  opening: opening(
    'spouse',
    t(
      '基安留了张纸条：「早班，晚上见。冰箱里有苏打面包。」窗外下着细雨，运河上一只天鹅在梳毛。',
      'Cian left a note: “Early shift, see you tonight. Soda bread in the fridge.” Fine rain falls, and a swan preens on the canal.',
    ),
    [
      {
        id: 'draw',
        label: t('先画一张晨雾里的船闸', 'Sketch the lock in the mist'),
        effects: [{ type: 'stat', key: 'career', delta: 2 }],
      },
      {
        id: 'walk',
        label: t('撑伞沿运河走一圈', 'Walk the canal under an umbrella'),
        effects: [{ type: 'stat', key: 'mood', delta: 4 }],
      },
    ],
  ),
  settlement: t(
    '入籍申请寄出去了。回家的路上，基安在运河桥上等你，手里拿着两杯热巧克力。',
    'The citizenship application is in. On the way home Cian waits on the canal bridge with two hot chocolates.',
  ),
  events: spouseEvents,
};

export const ieCharacters = [gep, spouse];
export const ieProfiles = ieCharacters.map(
  ({ id, name, intro, sprite }): CharacterProfile => ({
    id,
    name,
    intro,
    sprite,
  }),
);
