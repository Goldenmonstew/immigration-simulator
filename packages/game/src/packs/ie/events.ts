import type { GameEvent, Text } from '../../model';
import type { IeEffect, IeFestival } from './rules';

type IeEvent = GameEvent<IeEffect, IeFestival>;
const t = (zhCN: string, en: string): Text => ({ zhCN, en });
const card = (
  id: string,
  title: Text,
  text: Text,
  choices: IeEvent['choices'],
  extra: Partial<IeEvent> = {},
): IeEvent => ({
  id,
  channel: 'morning',
  title,
  text,
  weight: 2,
  choices,
  ...extra,
});
const mood = (delta: number) => ({ type: 'stat' as const, key: 'mood', delta });
const health = (delta: number) => ({
  type: 'stat' as const,
  key: 'health',
  delta,
});
const english = (delta: number) => ({
  type: 'stat' as const,
  key: 'english',
  delta,
});
const money = (delta: number) => ({ type: 'money' as const, delta });

/** Everyday life by the canal, at home and around town. */
export const ieEvents: IeEvent[] = [
  card(
    'ie-four-seasons',
    t('一天四季', 'Four seasons in a day'),
    t(
      '出门时阳光灿烂，走到桥上下起冰雹，到店门口又出了彩虹。',
      'Sunshine on the doorstep, hail on the bridge, a rainbow by the time you reach the shop.',
    ),
    [
      {
        id: 'laugh',
        label: t('笑着拍下彩虹', 'Laugh and photograph the rainbow'),
        effects: [mood(4)],
      },
      {
        id: 'coat',
        label: t('回去拿雨衣', 'Go back for a raincoat'),
        effects: [health(2)],
      },
    ],
    { weight: 3 },
  ),
  card(
    'ie-bus-chat',
    t('公交上的闲聊', 'Chat on the bus'),
    t(
      '公交司机和每个上车的人都聊两句，轮到你时问：「从哪儿来呀？喜欢这儿的天气吗？」',
      'The bus driver chats with everyone who gets on. Your turn: “Where are you from? Liking the weather?”',
    ),
    [
      {
        id: 'joke',
        label: t('说：「天气挺有特色。」', '“It has character.”'),
        effects: [mood(3), english(1)],
      },
      {
        id: 'smile',
        label: t('笑笑，找个座位坐下', 'Smile and find a seat'),
        effects: [mood(1)],
      },
    ],
    { when: [{ dayKind: 'workday' }] },
  ),
  card(
    'ie-school-letter',
    t('学期开始的信', 'A letter for the new term'),
    t(
      '邻居家的孩子开学了，学校寄来的出勤信误投进你的信箱。',
      'The neighbours’ child is back at school, and the attendance letter lands in your letterbox by mistake.',
    ),
    [
      {
        id: 'return',
        label: t('送去隔壁', 'Take it next door'),
        effects: [mood(3), { type: 'friendship', npc: 'niamh', delta: 15 }],
      },
      {
        id: 'note',
        label: t('塞回门缝留张纸条', 'Slip it back with a note'),
        effects: [mood(1)],
      },
    ],
    // The September working day, just after term starts.
    { season: 4, when: [{ dayKind: 'workday' }] },
  ),
  card(
    'ie-old-address',
    t('寄错地址的账单', 'A bill at the old address'),
    t(
      '银行的对账单还在寄往旧地址。入籍要逐年的居住证明，地址对不上就麻烦了。',
      'The bank statement still goes to an old address. Citizenship needs residence proof year by year, and mismatched addresses are trouble.',
    ),
    [
      {
        id: 'fix',
        label: t('马上在网银里改地址', 'Update it in online banking now'),
        effects: [mood(2)],
      },
      {
        id: 'later',
        label: t('记下来，周末再弄', 'Note it for the weekend'),
        effects: [mood(1)],
      },
    ],
  ),
  card(
    'ie-swans',
    t('天鹅一家', 'The swan family'),
    t(
      '运河边的一对天鹅在船闸旁衔芦苇筑巢，路过的人都停下来看。',
      'A pair of canal swans is building a nest of reeds by the lock, and everyone who passes stops to watch.',
    ),
    [
      {
        id: 'lettuce',
        label: t('撕几片生菜喂它们', 'Feed them some lettuce'),
        effects: [mood(4)],
      },
      {
        id: 'watch',
        label: t('站着看一会儿', 'Stand and watch'),
        effects: [mood(2), health(1)],
      },
    ],
    { season: 2, weight: 3 },
  ),
  card(
    'ie-heatwave',
    t('二十四度的热浪', 'A 24-degree heatwave'),
    t(
      '气温升到二十四度，新闻说是热浪。运河边坐满了晒太阳的人，冰淇淋车排起长队。',
      'It hits 24 degrees and the news calls it a heatwave. The canal banks fill with sunbathers and the ice-cream van has a queue.',
    ),
    [
      {
        id: 'ice',
        label: t('排队买一支 99 冰淇淋', 'Queue for a 99'),
        effects: [money(-3), mood(5)],
      },
      {
        id: 'swim',
        label: t('坐 DART 去海边游泳', 'Take the DART for a sea swim'),
        effects: [money(-6), health(3), mood(3)],
      },
    ],
    { season: 3, weight: 3 },
  ),
  card(
    'ie-storm',
    t('风暴预警', 'Storm warning'),
    t(
      '气象局发了橙色风暴预警，公交减班，大家都在家等风过去。',
      'An orange storm warning is out. Buses are cut back and everyone waits it out at home.',
    ),
    [
      {
        id: 'home',
        label: t('在家煮汤', 'Make soup at home'),
        effects: [health(2), mood(2)],
      },
      {
        id: 'check',
        label: t('去看看隔壁老人家需要什么', 'Check on the old neighbour'),
        effects: [mood(3), { type: 'friendship', npc: 'nora', delta: 20 }],
      },
    ],
    { season: 1, weight: 3 },
  ),
  card(
    'ie-tidy-towns',
    t('整洁小镇志愿日', 'Tidy Towns morning'),
    t(
      '诺拉在运河边招呼大家：「整洁小镇的评委下个月来，捡垃圾的手套在这儿！」',
      'Nora waves from the canal bank. “Tidy Towns judges come next month. Gloves are here!”',
    ),
    [
      {
        id: 'help',
        label: t('戴上手套帮忙', 'Grab a pair of gloves'),
        effects: [
          health(2),
          mood(2),
          { type: 'friendship', npc: 'nora', delta: 25 },
        ],
      },
      {
        id: 'pass',
        label: t('说下次一定来', 'Promise to come next time'),
        effects: [mood(1)],
      },
    ],
    { when: [{ dayKind: 'weekend' }] },
  ),
  card(
    'ie-rent-rise',
    t('房东的邮件', 'An email from the landlord'),
    t(
      '房东说下个租期要调房租，附上了在住房租赁局登记的通知。',
      'The landlord writes that the rent will change at the next term, with the notice registered with the tenancies board attached.',
    ),
    [
      {
        id: 'check',
        label: t('去市民咨询中心问问', 'Ask at Citizens Information'),
        effects: [mood(2), { type: 'friendship', npc: 'fiona', delta: 20 }],
      },
      {
        id: 'accept',
        label: t('叹口气，接受', 'Sigh and accept it'),
        effects: [money(-150), mood(-2)],
      },
    ],
  ),
  card(
    'ie-tea-round',
    t('同事的茶', 'A round of tea'),
    t(
      '同事端着托盘挨个问：「要茶吗？加奶加糖？」这里的一天是从一杯茶开始的。',
      'A colleague goes round with a tray. “Tea? Milk? Sugar?” Here the day starts with a cuppa.',
    ),
    [
      {
        id: 'yes',
        label: t('加奶，不加糖', 'Milk, no sugar'),
        effects: [mood(3), english(1)],
      },
      {
        id: 'coffee',
        label: t('谢谢，我喝咖啡', 'Thanks, I’m a coffee person'),
        effects: [mood(1)],
      },
    ],
    { when: [{ dayKind: 'workday' }] },
  ),
  card(
    'ie-howth',
    t('霍斯的悬崖步道', 'The Howth cliff walk'),
    t(
      '难得的晴天。邻居说坐 DART 去霍斯走悬崖步道，回来在码头吃炸鱼薯条。',
      'A rare clear day. The neighbours are taking the DART to Howth for the cliff walk and fish and chips on the pier.',
    ),
    [
      {
        id: 'go',
        label: t('一起去', 'Go along'),
        effects: [money(-25), mood(6), health(3)],
      },
      {
        id: 'stay',
        label: t('在家把衣服晾出去', 'Stay and hang out the washing'),
        effects: [mood(2)],
      },
    ],
    { when: [{ dayKind: 'weekend' }, { weather: 'sunny' }] },
  ),
  card(
    'ie-match',
    t('郡际盖尔式足球赛', 'A county Gaelic football match'),
    t(
      '整条街都挂起了郡旗，酒馆里挤满了看都柏林郡队比赛的人。',
      'County flags hang down the street and the pub is packed for the Dublin match.',
    ),
    [
      {
        id: 'pub',
        label: t('挤进酒馆一起看', 'Squeeze into the pub'),
        effects: [
          money(-12),
          mood(5),
          { type: 'friendship', npc: 'declan', delta: 20 },
        ],
      },
      {
        id: 'radio',
        label: t('在家听广播', 'Listen on the radio'),
        effects: [mood(2), english(1)],
      },
    ],
    { season: 3, when: [{ dayKind: 'weekend' }] },
  ),
  card(
    'ie-winter-swim',
    t('冬天下海', 'A winter sea swim'),
    t(
      '邻居约你周末去海湾冬泳：「为慈善募捐，冷是冷，跳下去就知道了。」',
      'The neighbours want you at their winter sea swim this weekend. “It’s for charity. Cold, but you’ll see.”',
    ),
    [
      {
        id: 'jump',
        label: t('跳！', 'Jump in!'),
        effects: [money(-10), mood(6), health(-1)],
      },
      {
        id: 'cheer',
        label: t('拿着热水壶在岸上加油', 'Cheer from the shore with a flask'),
        effects: [mood(3)],
      },
    ],
    { season: 1, once: true, when: [{ dayKind: 'weekend' }] },
  ),
  card(
    'ie-library-card',
    t('图书馆的提醒', 'A note from the library'),
    t(
      '艾菲在借书卡上贴了一张便条：「有空来会话角坐坐，周三晚上。」',
      'Aoife has stuck a note to your library card: “Come to the conversation club, Wednesday evenings.”',
    ),
    [
      {
        id: 'go',
        label: t('记下来，周三去', 'Pencil in Wednesday'),
        effects: [english(2), { type: 'friendship', npc: 'aoife', delta: 20 }],
      },
      {
        id: 'thanks',
        label: t('笑着收下便条', 'Smile and keep the note'),
        effects: [mood(1)],
      },
    ],
    { channel: 'place:library' },
  ),
];

/**
 * Cards the engine queues for illness, low mood, debt and an ended lease,
 * and the move into a cheaper share chosen while abroad.
 */
export const ieSystemEvents: IeEvent[] = [
  {
    id: 'system-hospital',
    channel: 'morning',
    title: t('身体按下暂停', 'Your body hits pause'),
    text: t(
      '早上发烧到起不来。GP 说要休息几天，开了病假条。',
      'A fever keeps you in bed. The GP signs you off for a few days.',
    ),
    weight: 0,
    choices: [
      {
        id: 'rest',
        label: t('请病假，在家喝热汤', 'Take sick leave and have soup'),
        effects: [
          money(-60),
          health(25),
          { type: 'stat', key: 'career', delta: -3 },
        ],
      },
    ],
  },
  {
    id: 'system-homesick',
    channel: 'morning',
    title: t('想家', 'Homesick'),
    text: t(
      '雨下了一整周。超市里放着老家的歌，你在货架前站了很久。',
      'It has rained all week. A song from home plays in the supermarket, and you stand by the shelves for a long time.',
    ),
    weight: 0,
    choices: [
      {
        id: 'call',
        label: t('打视频电话回家', 'Video-call home'),
        effects: [mood(25)],
      },
      {
        id: 'cook',
        label: t('照着记忆做一道家乡菜', 'Cook a dish from home from memory'),
        effects: [money(-15), mood(22), health(2)],
      },
    ],
  },
  {
    id: 'system-debt',
    channel: 'morning',
    forbids: ['quarter-housing-change'],
    title: t('账户见底', 'An empty account'),
    text: t(
      '连续两季入不敷出。你把银行账单摊在桌上，一项一项划掉。',
      'Two quarters in the red. You spread the bank statement on the table and cross things out line by line.',
    ),
    weight: 0,
    choices: [
      {
        id: 'cut',
        label: t('少去酒馆，自己带午饭', 'Fewer pub nights, packed lunches'),
        effects: [money(450), mood(-6)],
      },
      {
        id: 'cheap',
        label: t('搬到更便宜的合租房', 'Move to a cheaper house share'),
        note: t(
          '搬完当天在家网上申报新住址；人在国外时等回国后再搬。',
          'Report the new address online at home the same day; if you are abroad, the move waits until you are back.',
        ),
        effects: [money(-250), mood(-4), { type: 'moved' }],
        sets: ['cheap-housing', 'quarter-housing-change'],
      },
    ],
  },
  {
    id: 'system-lease-ended',
    channel: 'morning',
    title: t('短租到期', 'The lease ends'),
    text: t(
      '账户撑不起运河边那间公寓的房租，押金退回来了。今天你把箱子搬回原来的排屋，新地址又要报给移民登记处。',
      'The account cannot carry the canal-side rent, so the deposit comes back. Today you carry the boxes back to the old terrace, and the immigration register needs the address again.',
    ),
    weight: 0,
    choices: [
      {
        id: 'move-back',
        label: t('搬回去', 'Move back'),
        note: t(
          '搬完当天在家网上申报新住址。',
          'Report the new address online at home the same day.',
        ),
        effects: [{ type: 'moved' }],
      },
    ],
  },
  {
    id: 'system-share-move',
    channel: 'morning',
    title: t('搬进合租房', 'Into the house share'),
    text: t(
      '在外地时定下的便宜合租房，今天终于搬进去了。新地址要报给移民登记处。',
      'The cheaper house share you settled on while away is ready, and today you move in. The immigration register needs the new address.',
    ),
    weight: 0,
    choices: [
      {
        id: 'move',
        label: t('搬进去', 'Move in'),
        note: t(
          '搬完当天在家网上申报新住址。',
          'Report the new address online at home the same day.',
        ),
        effects: [{ type: 'moved' }],
      },
    ],
  },
];
