import type { CountryResult } from '@uk-immigration/engine';
import type { Character, CharacterProfile, GameEvent, Text } from '../../model';
import { myBalance as b } from './balance';
import type { MyEffect, MyFestival, MyTimeline } from './rules';

type MyCharacter = Character<MyTimeline, MyEffect, CountryResult, MyFestival>;
type MyEvent = GameEvent<MyEffect, MyFestival>;
const t = (zhCN: string, en: string): Text => ({ zhCN, en });

// Fictional individual facts below (dates, pay, self-rated languages), not
// policy thresholds. Records the authorities check in each case (screening,
// the decision to grant) are not answered here: the engine keeps them open.

export const epProfile: CharacterProfile = {
  id: 'ep',
  name: t('阿南雅·拉奥', 'Ananya Rao'),
  intro: t(
    '阿南雅来自印度班加罗尔，2022 年来吉隆坡读数据科学硕士，2024 年春天拿到就业准证，在八打灵一家金融科技公司写后端，基本月薪 RM12,000。她想在巴尤花园长住。人物与事件均为虚构。',
    'Ananya from Bengaluru came to Kuala Lumpur in 2022 for a master’s in data science, then joined a Petaling Jaya fintech on an Employment Pass in spring 2024, on a basic salary of RM12,000 a month. She hopes to stay in Taman Bayu. All characters and events are fictional.',
  ),
  sprite: 'urban/priya.png',
};
export const spouseProfile: CharacterProfile = {
  id: 'spouse',
  name: t('阮秋河', 'Nguyen Thu Ha'),
  intro: t(
    '秋河来自越南岘港，2024 年和马来西亚公民陈伟杰在雪兰莪登记结婚，持公民配偶长期社交访问准证住在巴尤花园，在出口公司做兼职文员。只评估秋河本人，人物与事件均为虚构。',
    'Thu Ha from Da Nang married Malaysian citizen Daniel Tan in Selangor in 2024. She lives in Taman Bayu on a long-term social visit pass as a citizen’s spouse and works part time as an export clerk. Only Thu Ha is assessed; all characters and events are fictional.',
  ),
  sprite: 'urban/yao-flatmate.png',
};

const renewalFolder = (id: string, office: Text): MyEvent => ({
  id: `${id}-renewal-folder`,
  channel: 'place:home',
  title: t('准证上的日期', 'The date on the pass'),
  text: t(
    `护照里的准证贴签离到期越来越近。你把护照、照片和文件放进同一个文件夹，准备去${office.zhCN}。`,
    `The pass sticker in your passport is getting close to its date. Passport, photo and papers go into one folder for the ${office.en}.`,
  ),
  weight: 3,
  once: true,
  when: [{ visaMonthsLeftMax: b.renewalWindowMonths }],
  choices: [
    {
      id: 'plan',
      label: t('这周就去问问', 'Ask about it this week'),
      effects: [{ type: 'stat', key: 'mood', delta: 3 }],
      sets: ['renewal-planned'],
    },
    {
      id: 'later',
      label: t('先在日历上画个圈', 'Circle it on the calendar'),
      effects: [{ type: 'stat', key: 'mood', delta: 4 }],
    },
  ],
});

const epEvents: MyEvent[] = [
  renewalFolder('ep', t('外籍人士服务中心', 'expatriate services centre')),
  {
    id: 'ep-salary-review',
    channel: 'letter',
    title: t('年度评估', 'Annual review'),
    text: t(
      '法里德在邮件里写：你重构的对账服务让夜班告警少了一半。邮件最后一句：下季度起调整基本月薪。',
      'Farid writes that your rebuilt reconciliation service halved the night alerts. The last line: your basic salary changes from next quarter.',
    ),
    weight: 3,
    once: true,
    when: [{ yearMin: 2 }, { stat: 'career', min: 40 }],
    choices: [
      {
        id: 'thanks',
        label: t(
          '回信道谢，周末请自己吃顿印度煎饼',
          'Reply with thanks and treat yourself to roti canai',
        ),
        effects: [
          { type: 'salary', rm: 15_500 },
          { type: 'money', delta: -30 },
          { type: 'stat', key: 'mood', delta: 6 },
        ],
        note: t(
          '虚构的薪资变化，会记入 RP-T 评估里的基本月薪。',
          'A fictional pay change, recorded as the basic salary in the RP-T assessment.',
        ),
      },
    ],
  },
  {
    id: 'ep-hackathon',
    channel: 'place:work',
    title: t('周末黑客松', 'A weekend hackathon'),
    text: t(
      '同事在白板上画了一个用 DuitNow 二维码帮夜市摊主记账的点子，问你要不要一起熬两个晚上。',
      'A colleague sketches an idea on the whiteboard: bookkeeping for night-market stalls from their QR payments. Two late nights, are you in?',
    ),
    weight: 3,
    once: true,
    choices: [
      {
        id: 'join',
        label: t('加入，顺便认识隔壁组', 'Join and meet the team next door'),
        effects: [
          { type: 'stat', key: 'career', delta: 4 },
          { type: 'stat', key: 'health', delta: -2 },
          { type: 'friendship', npc: 'farid', delta: 20 },
        ],
      },
      {
        id: 'skip',
        label: t('周末留给自己', 'Keep the weekend for yourself'),
        effects: [{ type: 'stat', key: 'mood', delta: 3 }],
      },
    ],
  },
  {
    id: 'ep-parents-call',
    channel: 'phone',
    title: t('班加罗尔来的视频', 'A video call from Bengaluru'),
    text: t(
      '妈妈举着手机绕厨房一圈：「你那边的拉茶，比得上我的奶茶吗？」',
      'Mum carries the phone around her kitchen. “Is the teh tarik there as good as my chai?”',
    ),
    weight: 2,
    choices: [
      {
        id: 'show',
        label: t('打开相册给她看嘛嘛档', 'Show her photos of the mamak'),
        effects: [{ type: 'stat', key: 'mood', delta: 6 }],
      },
      {
        id: 'short',
        label: t(
          '聊十分钟，约好周末再打',
          'Chat ten minutes, call again Sunday',
        ),
        effects: [{ type: 'stat', key: 'mood', delta: 3 }],
      },
    ],
  },
  {
    id: 'ep-bm-lunch',
    channel: 'place:cafe',
    title: t('午饭时的马来语', 'Malay over lunch'),
    text: t(
      '林叔把菜单翻过来，指着背面的马来文：「今天你点，用马来语。」',
      'Uncle Lim flips the menu to the Malay side. “Today you order. In Malay.”',
    ),
    weight: 3,
    once: true,
    choices: [
      {
        id: 'try',
        label: t('「Kopi O ais satu！」', '“Kopi O ais satu!”'),
        effects: [
          { type: 'stat', key: 'malay', delta: 2 },
          { type: 'friendship', npc: 'lim', delta: 20 },
        ],
      },
      {
        id: 'point',
        label: t('笑着指了指图片', 'Laugh and point at the picture'),
        effects: [{ type: 'stat', key: 'mood', delta: 2 }],
      },
    ],
  },
];

const spouseEvents: MyEvent[] = [
  renewalFolder('sp', t('移民局办事处', 'immigration office')),
  {
    id: 'sp-shift',
    channel: 'morning',
    title: t('多一班', 'An extra shift'),
    text: t(
      '出口公司的主管发消息：一批货柜提前到港，今天能不能多留两小时对单？',
      'Your supervisor texts: a container came in early. Can you stay two more hours to check the papers today?',
    ),
    weight: 3,
    when: [{ dayKind: 'workday' }],
    choices: [
      {
        id: 'yes',
        label: t('答应，加班费正好', 'Say yes for the overtime pay'),
        effects: [
          { type: 'money', delta: 120 },
          { type: 'stat', key: 'career', delta: 2 },
          { type: 'stat', key: 'health', delta: -2 },
        ],
      },
      {
        id: 'no',
        label: t(
          '婉拒，今晚要陪伟杰回婆家',
          'Decline: dinner at the in-laws tonight',
        ),
        effects: [{ type: 'stat', key: 'mood', delta: 2 }],
      },
    ],
  },
  {
    id: 'sp-herbs',
    channel: 'letter',
    title: t('婆婆的药材包', 'Herbs from your mother-in-law'),
    text: t(
      '袋子里有一包肉骨茶药材、一罐咸鱼，还有一张字条：「周日回来吃饭，教你煲。」',
      'In the bag: a packet of bak kut teh herbs, a jar of salted fish and a note. “Come for Sunday lunch, I’ll teach you to make it.”',
    ),
    weight: 2,
    once: true,
    choices: [
      {
        id: 'go',
        label: t('周日去学', 'Go and learn on Sunday'),
        effects: [
          { type: 'stat', key: 'mood', delta: 5 },
          { type: 'friendship', npc: 'daniel', delta: 15 },
        ],
      },
      {
        id: 'call',
        label: t('先打电话道谢', 'Call to say thank you first'),
        effects: [{ type: 'stat', key: 'mood', delta: 3 }],
      },
    ],
  },
  {
    id: 'sp-sister-call',
    channel: 'phone',
    title: t('岘港来的电话', 'A call from Da Nang'),
    text: t(
      '妹妹在视频里给你看她的新摩托车：「下次回来，我载你去美溪海滩。」',
      'Your sister shows off her new scooter on video. “Next time you’re home, I’ll ride you to My Khe beach.”',
    ),
    weight: 2,
    choices: [
      {
        id: 'laugh',
        label: t(
          '笑着说要先考驾照',
          'Laugh and tell her to pass her test first',
        ),
        effects: [{ type: 'stat', key: 'mood', delta: 6 }],
      },
      {
        id: 'quiet',
        label: t('挂了电话，出门走一走', 'Hang up and go for a walk'),
        effects: [
          { type: 'stat', key: 'mood', delta: 2 },
          { type: 'stat', key: 'health', delta: 2 },
        ],
      },
    ],
  },
  {
    id: 'sp-pho-stall',
    channel: 'place:market',
    title: t('夜市里的越南河粉', 'Pho at the night market'),
    text: t(
      '梅姨旁边新来了一个河粉摊，汤头的八角味一下子把你拉回岘港。摊主问你，汤够不够甜。',
      'A new pho stall sets up beside Aunty Mei. One breath of star anise and you are back in Da Nang. The owner asks if the broth is sweet enough.',
    ),
    weight: 3,
    once: true,
    choices: [
      {
        id: 'tips',
        label: t(
          '教她加一点冰糖和烤洋葱',
          'Suggest rock sugar and charred onion',
        ),
        effects: [
          { type: 'stat', key: 'mood', delta: 5 },
          { type: 'friendship', npc: 'mei', delta: 20 },
        ],
      },
      {
        id: 'eat',
        label: t('只是安静地喝完一碗', 'Just finish the bowl quietly'),
        effects: [
          { type: 'money', delta: -9 },
          { type: 'stat', key: 'mood', delta: 4 },
        ],
      },
    ],
  },
];

const opening = (
  id: string,
  text: Text,
  choices: MyEvent['choices'],
): MyEvent => ({
  id: `opening-${id}`,
  channel: 'morning',
  title: t('巴尤花园的早晨', 'Morning in Taman Bayu'),
  text,
  weight: 0,
  once: true,
  choices,
});

const ep: MyCharacter = {
  ...epProfile,
  startDate: '2026-03-01',
  stats: { money: 60_000, mood: 66, health: 72, malay: 20, career: 35 },
  timeline: {
    pathways: ['my.pr.was', 'my.pass.rpt'],
    nationality: 'IN',
    passportExpiry: '2033-03-31',
    passes: [
      { kind: 'student', from: '2022-09-01', to: '2024-02-29' },
      { kind: 'employment', from: '2024-03-01', to: '2029-02-28' },
    ],
    trips: [],
    family: { tie: 'none' },
    citizenReferees: 0,
    immigrationRecord: 'clear',
    criminalRecord: 'none',
    previousPrRefusalOn: null,
    evidence: { applicantIncome: true, malaysianTaxReturns: true },
    language: { malay: 'weak', english: 'very-good' },
    was: { citizenSponsor: false },
    work: { basicMonthlySalaryRm: 12_000 },
    rpt: { qualification: true, totalExperienceYears: 7 },
    // The 2024 return was filed and settled in 2025, before the story.
    records: [
      { kind: 'tax-filed', on: '2025-04-30', year: 2024 },
      { kind: 'tax-paid', on: '2025-04-30', year: 2024 },
    ],
  },
  opening: opening(
    'ep',
    t(
      '楼下嘛嘛档的电视在重播昨晚的球赛，空气里是印度煎饼和雨后草地的味道。今天是在巴尤花园的第三个春天。',
      'The mamak downstairs is replaying last night’s match, and the air smells of roti canai and wet grass. It is your third spring in Taman Bayu.',
    ),
    [
      {
        id: 'walk',
        label: t('先去湖边走一圈', 'Walk round the lake first'),
        effects: [{ type: 'stat', key: 'mood', delta: 4 }],
      },
      {
        id: 'malay',
        label: t(
          '翻出马来语课本，今年要开口',
          'Dig out the Malay book: this year you speak up',
        ),
        effects: [{ type: 'stat', key: 'malay', delta: 2 }],
      },
    ],
  ),
  settlement: t(
    '你和法里德一起把永久居留申请递进移民局的柜台，回执上盖了章。批不批、什么时候批，由移民局审查与裁量。今晚先去嘛嘛档，拉茶要拉得高一点。',
    'You and Farid hand the permanent residence application in at the immigration counter, and the receipt is stamped. Whether and when it is granted is for the department to decide. Tonight, teh tarik at the mamak, pulled high.',
  ),
  events: epEvents,
};

const spouse: MyCharacter = {
  ...spouseProfile,
  startDate: '2026-03-01',
  stats: { money: 25_000, mood: 70, health: 70, malay: 35, career: 15 },
  timeline: {
    pathways: ['my.pr.wife', 'my.pass.spouse-ltsvp'],
    nationality: 'VN',
    passportExpiry: '2032-10-31',
    passes: [
      { kind: 'ltsvp-spouse', from: '2024-09-01', to: '2025-08-31' },
      { kind: 'ltsvp-spouse', from: '2025-09-01', to: '2029-08-31' },
    ],
    trips: [],
    family: {
      tie: 'wife-of-citizen',
      marriedOn: '2024-05-18',
      marriageRegistration: 'malaysia',
      separated: false,
      divorced: false,
    },
    citizenSponsor: true,
    citizenReferees: 0,
    immigrationRecord: 'clear',
    criminalRecord: 'none',
    previousPrRefusalOn: null,
    evidence: {
      applicantIncome: true,
      sponsorIncome: true,
      malaysianTaxReturns: false,
    },
    language: { malay: 'weak', english: 'moderate' },
    records: [],
  },
  opening: opening(
    'spouse',
    t(
      '伟杰留了张纸条：「早班，桌上有椰浆饭。下午雷阵雨，记得收衣服。」窗外的湖面亮晶晶的。',
      'Daniel left a note: “Early shift. Nasi lemak on the table. Thunderstorm this afternoon, bring the washing in.” The lake glitters outside.',
    ),
    [
      {
        id: 'work',
        label: t('先去公司报到', 'Head to work first'),
        effects: [{ type: 'stat', key: 'career', delta: 2 }],
      },
      {
        id: 'lake',
        label: t('沿着湖走一圈认认路', 'Walk the lake to learn the way'),
        effects: [{ type: 'stat', key: 'mood', delta: 4 }],
      },
    ],
  ),
  settlement: t(
    '伟杰陪你在柜台前签完担保声明，收件回执上盖了章。批不批、什么时候批，由移民局审查与裁量。回家路上，你们在夜市买了一包煎蕊。',
    'Daniel signs the sponsor statement beside you at the counter, and the receipt is stamped. Whether and when it is granted is for the department to decide. On the way home you share a bag of cendol from the night market.',
  ),
  events: spouseEvents,
};

export const myCharacters = [ep, spouse];
export const myProfiles = myCharacters.map(
  ({ id, name, intro, sprite }): CharacterProfile => ({
    id,
    name,
    intro,
    sprite,
  }),
);
