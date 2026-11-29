import type { GameEvent, Text } from '../../model';
import { values, type MyEffect, type MyFestival } from './rules';

type MyEvent = GameEvent<MyEffect, MyFestival>;
const t = (zhCN: string, en: string): Text => ({ zhCN, en });
const referees = values.prReferees.value;

/** Everyday life on the estate, at the stalls and by the lake. */
export const myEvents: MyEvent[] = [
  {
    id: 'my-thunderstorm',
    channel: 'morning',
    title: t('午后雷阵雨', 'Afternoon thunderstorm'),
    text: t(
      '天气预报说下午三点有雷阵雨。阳台上晾着一整排衣服。',
      'The forecast says thunder at three. A whole row of washing hangs on the balcony.',
    ),
    weight: 3,
    when: [{ weather: 'rain' }],
    choices: [
      {
        id: 'inside',
        label: t('出门前先收衣服', 'Bring the washing in before you go'),
        effects: [{ type: 'stat', key: 'mood', delta: 2 }],
      },
      {
        id: 'gamble',
        label: t('赌它不会下', 'Bet it won’t rain'),
        effects: [{ type: 'stat', key: 'mood', delta: -2 }],
        note: t('结果三点整准时下了。', 'It poured at three on the dot.'),
      },
    ],
  },
  {
    id: 'my-jam',
    channel: 'morning',
    title: t('大塞车', 'Gridlock'),
    text: t(
      '联邦大道前面有车抛锚，导航上一片红。轻快铁站就在两条街外。',
      'A breakdown on the Federal Highway turns the map red. The LRT station is two streets away.',
    ),
    weight: 3,
    when: [{ dayKind: 'workday' }],
    choices: [
      {
        id: 'lrt',
        label: t('改搭轻快铁', 'Take the LRT instead'),
        effects: [
          { type: 'money', delta: -4 },
          { type: 'stat', key: 'health', delta: 1 },
        ],
      },
      {
        id: 'wait',
        label: t('在车里听电台慢慢等', 'Wait it out with the radio'),
        effects: [
          { type: 'stat', key: 'mood', delta: -2 },
          { type: 'stat', key: 'malay', delta: 1 },
        ],
        note: t(
          '马来语电台的路况播报，听多了也能学几个词。',
          'Malay traffic reports teach you a few words.',
        ),
      },
    ],
  },
  {
    id: 'my-tng',
    channel: 'place:station',
    title: t('卡里没钱了', 'Card running low'),
    text: t(
      '闸机「嘟」的一声把你拦下，Touch ’n Go 卡余额只剩 RM1.20。',
      'The gate beeps and stops you. RM1.20 left on the Touch ’n Go card.',
    ),
    weight: 2,
    choices: [
      {
        id: 'reload',
        label: t('充值 RM50', 'Reload RM50'),
        effects: [{ type: 'money', delta: -50 }],
      },
      {
        id: 'walk',
        label: t('今天走路吧', 'Walk today'),
        effects: [
          { type: 'stat', key: 'health', delta: 2 },
          { type: 'stat', key: 'mood', delta: -1 },
        ],
      },
    ],
  },
  {
    id: 'my-mamak-match',
    channel: 'place:pub',
    title: t('点球大战', 'Penalty shoot-out'),
    text: t(
      '比赛拖进点球大战，嘛嘛档里几十张塑料椅同时站起来。沙威把拉茶举过头顶。',
      'The match goes to penalties and dozens of plastic chairs rise at once. Selvam holds the teh tarik over his head.',
    ),
    weight: 3,
    when: [{ minuteMin: 1140 }],
    choices: [
      {
        id: 'cheer',
        label: t('跟着大家一起喊', 'Shout along with everyone'),
        effects: [
          { type: 'stat', key: 'mood', delta: 4 },
          { type: 'friendship', npc: 'selvam', delta: 15 },
        ],
      },
      {
        id: 'home',
        label: t('打包一份美禄回家', 'Take a Milo home'),
        effects: [{ type: 'item', item: 'milo', delta: 1 }],
      },
    ],
  },
  {
    id: 'my-open-house',
    channel: 'morning',
    title: t('乔迁开放门户', 'A housewarming open house'),
    text: t(
      '楼下新搬来的邻居在门口贴了一张纸：「乔迁之喜，今天开放门户，欢迎大家」。屋里飘出仁当和黄梨挞的香味。',
      'The new neighbours downstairs tape a note to the door: “Housewarming open house today, everyone welcome.” Rendang and pineapple tarts scent the corridor.',
    ),
    weight: 3,
    once: true,
    when: [{ dayKind: 'weekend' }],
    choices: [
      {
        id: 'visit',
        label: t('带一盒黄梨挞去拜访', 'Visit with a box of pineapple tarts'),
        effects: [
          { type: 'money', delta: -25 },
          { type: 'stat', key: 'mood', delta: 6 },
          { type: 'stat', key: 'malay', delta: 1 },
        ],
      },
      {
        id: 'wave',
        label: t(
          '路过时说声 Tahniah，祝他们住得开心',
          'Say tahniah on the way past and wish them well',
        ),
        effects: [{ type: 'stat', key: 'mood', delta: 3 }],
      },
    ],
  },
  {
    id: 'my-wings-queue',
    channel: 'place:market',
    title: t('烤鸡翅的长龙', 'The grilled-wing queue'),
    text: t(
      '最受欢迎的烤鸡翅摊前排起长龙，炭烟和玫瑰露的颜色混在一起。前面的阿姨说，排半小时也值得。',
      'The favourite grilled-wing stall has a long queue; charcoal smoke mixes with rose-syrup drinks. The aunty ahead says it is worth half an hour.',
    ),
    weight: 3,
    once: true,
    choices: [
      {
        id: 'buy',
        label: t('买一份烤鸡翅和一杯玫瑰露', 'Buy grilled wings and a bandung'),
        effects: [
          { type: 'money', delta: -12 },
          { type: 'stat', key: 'mood', delta: 5 },
        ],
      },
      {
        id: 'help',
        label: t('帮梅姨看一会儿摊', 'Mind Aunty Mei’s stall for a bit'),
        effects: [{ type: 'friendship', npc: 'mei', delta: 20 }],
      },
    ],
  },
  {
    id: 'my-christmas-lights',
    channel: 'place:cafe',
    title: t('茶室的圣诞灯', 'Christmas lights at the kopitiam'),
    text: t(
      '林叔踩在凳子上挂一串圣诞灯：「我不过圣诞，客人过嘛。」灯串一亮，整排店屋都跟着热闹起来。',
      'Uncle Lim stands on a stool to hang Christmas lights. “I don’t celebrate it, but my customers do.” When they light up, the whole row of shophouses joins in.',
    ),
    weight: 3,
    once: true,
    season: 1,
    choices: [
      {
        id: 'help',
        label: t('帮他扶着凳子', 'Steady the stool for him'),
        effects: [
          { type: 'stat', key: 'mood', delta: 6 },
          { type: 'friendship', npc: 'lim', delta: 20 },
        ],
      },
    ],
  },
  {
    id: 'my-durian',
    channel: 'place:market',
    title: t('榴莲季', 'Durian season'),
    text: t(
      '卡车后面堆满了榴莲，摊主拿着刀等你点头。「猫山王，今天刚到。」',
      'Durians are piled on a lorry and the seller waits, knife ready. “Musang King, just in.”',
    ),
    weight: 3,
    once: true,
    season: 3,
    choices: [
      {
        id: 'try',
        label: t('开一颗尝尝', 'Open one and try it'),
        effects: [
          { type: 'money', delta: -40 },
          { type: 'stat', key: 'mood', delta: 6 },
        ],
      },
      {
        id: 'smell',
        label: t('闻一闻就够了', 'The smell is enough'),
        effects: [{ type: 'stat', key: 'mood', delta: 1 }],
      },
    ],
  },
  {
    id: 'my-deepavali',
    channel: 'place:pub',
    title: t('为屠妖节练习', 'Practising for Deepavali'),
    text: t(
      '沙威说屠妖节快到了，先在嘛嘛档门口试摆一圈陶土油灯，地上用彩色米粉练习画一朵大花。',
      'Selvam says Deepavali is coming, so he is trying out clay oil lamps round the mamak’s door and practising a big kolam flower in coloured rice.',
    ),
    weight: 3,
    once: true,
    season: 4,
    choices: [
      {
        id: 'light',
        label: t('帮他点亮最后一盏灯', 'Light the last lamp for him'),
        effects: [
          { type: 'stat', key: 'mood', delta: 5 },
          { type: 'friendship', npc: 'selvam', delta: 20 },
        ],
      },
    ],
  },
  {
    id: 'my-monitor-lizard',
    channel: 'place:pond',
    title: t('湖边的巨蜥', 'Lizard by the lake'),
    text: t(
      '一只一米多长的巨蜥慢慢爬过步道，停下来看了你一眼。',
      'A metre-long monitor lizard ambles across the path, stops and looks at you.',
    ),
    weight: 2,
    once: true,
    choices: [
      {
        id: 'wait',
        label: t('站着等它先过', 'Stand still and let it pass'),
        effects: [{ type: 'stat', key: 'mood', delta: 3 }],
      },
      {
        id: 'photo',
        label: t('拍照发给艾曼', 'Take a photo for Aiman'),
        effects: [{ type: 'friendship', npc: 'aiman', delta: 20 }],
      },
    ],
  },
  {
    id: 'my-gotong-royong',
    channel: 'place:board',
    title: t('大扫除', 'Gotong-royong'),
    text: t(
      '卡玛拉老师递来一副手套：「周六上午清湖边的排水沟，来吗？结束有炒米粉。」',
      'Cikgu Kamala hands you gloves. “Saturday morning we clear the lake drains. Coming? Fried bee hoon after.”',
    ),
    weight: 3,
    once: true,
    choices: [
      {
        id: 'help',
        label: t('去帮忙', 'Go and help'),
        effects: [
          { type: 'stat', key: 'health', delta: 2 },
          { type: 'friendship', npc: 'kamala', delta: 20 },
        ],
      },
      {
        id: 'donate',
        label: t('捐一箱矿泉水', 'Donate a crate of water'),
        effects: [
          { type: 'money', delta: -20 },
          { type: 'stat', key: 'mood', delta: 2 },
        ],
      },
    ],
  },
  {
    id: 'my-haze',
    channel: 'morning',
    title: t('烟霾', 'Haze'),
    text: t(
      '窗外灰蒙蒙的，空气质量指数偏高。手机里邻居群在问谁家还有口罩。',
      'The sky is grey and the air quality index is up. The neighbours’ chat asks who has masks.',
    ),
    weight: 2,
    season: 4,
    choices: [
      {
        id: 'mask',
        label: t('戴口罩，少出门', 'Mask up and stay in'),
        effects: [
          { type: 'money', delta: -10 },
          { type: 'stat', key: 'health', delta: 1 },
        ],
      },
      {
        id: 'share',
        label: t('把多余的口罩放到楼下', 'Leave spare masks downstairs'),
        effects: [{ type: 'stat', key: 'mood', delta: 3 }],
      },
    ],
  },
  {
    id: 'my-tax-reminder',
    channel: 'letter',
    title: t('报税提醒', 'Tax return reminder'),
    text: t(
      '税务局的电邮提醒你：可以在线申报上一年度的个人所得税了。',
      'An email from the tax office: you can file last year’s income tax return online now.',
    ),
    weight: 2,
    season: 2,
    choices: [
      {
        id: 'note',
        label: t(
          '记在日历上，去税务服务处问问',
          'Note it and ask at the tax office',
        ),
        effects: [{ type: 'stat', key: 'mood', delta: 1 }],
      },
    ],
  },
  {
    id: 'my-referee-tip',
    channel: 'npc:rohana',
    speaker: 'rohana',
    title: t('柜台前的提醒', 'A word at the counter'),
    text: t(
      `罗哈娜把清单推过来：「永久居留要 ${referees} 位马来西亚公民当推荐人，带他们身份证的复印件。多认识邻居吧。」`,
      `Rohana slides the checklist over. “Permanent residence needs ${referees} Malaysian citizens as referees, with copies of their MyKad. Get to know your neighbours.”`,
    ),
    weight: 3,
    once: true,
    choices: [
      {
        id: 'thanks',
        label: t('道谢，把清单拍下来', 'Thank her and photograph the list'),
        effects: [{ type: 'friendship', npc: 'rohana', delta: 15 }],
        note: t(
          `推荐人人数来自移民局 Permit Masuk 指南（SRC-505 附录 C1 第 10 项 p59）。`,
          `The number of referees comes from the Permit Masuk guideline (SRC-505 Appendix C1 item 10 p59).`,
        ),
      },
    ],
  },
];

const refereeScene = (npc: string, text: Text, label: Text): MyEvent => ({
  id: `heart-${npc}-2`,
  channel: `npc:${npc}`,
  speaker: npc,
  heart: { npc, hearts: 2 },
  title: t('一份推荐', 'A referee'),
  text,
  weight: 0,
  once: true,
  choices: [
    {
      id: 'referee',
      label,
      effects: [
        { type: 'referee', npc },
        { type: 'friendship', npc, delta: 20 },
      ],
      note: t(
        `永久居留申请要附 ${referees} 位马来西亚公民推荐人的身份证复印件（SRC-505 附录 C1 第 10 项 p59）。从下一季起记入评估。`,
        `A permanent residence application needs MyKad copies from ${referees} Malaysian citizen referees (SRC-505 Appendix C1 item 10 p59). It counts in the assessment from next quarter.`,
      ),
    },
  ],
});

/** Townsfolk who are citizens offer to be referees once they know you. */
export const myHeartEvents: MyEvent[] = [
  refereeScene(
    'lim',
    t(
      '林叔擦着柜台说：「听说你要申请永久居留？推荐人算我一个，身份证我明天复印给你。」',
      'Uncle Lim wipes the counter. “Applying for permanent residence, I hear? Count me as a referee. I’ll copy my MyKad tomorrow.”',
    ),
    t('谢谢林叔，明天来拿', 'Thank you, Uncle Lim. I’ll collect it tomorrow'),
  ),
  refereeScene(
    'kamala',
    t(
      '卡玛拉老师合上作业本：「需要推荐人的话，写我的名字。我教了三十年书，介绍一个好学生不难。」',
      'Cikgu Kamala closes the exercise book. “If you need a referee, put my name. After thirty years of teaching, vouching for a good student is easy.”',
    ),
    t('Terima kasih, Cikgu', 'Terima kasih, Cikgu'),
  ),
  refereeScene(
    'selvam',
    t(
      '沙威把拉茶放下：「推荐人？我来！整条街谁不认识我。」',
      'Selvam sets down the teh tarik. “A referee? Me! Everyone on this street knows me.”',
    ),
    t('请他当推荐人', 'Ask him to be a referee'),
  ),
  {
    id: 'heart-farid-2',
    channel: 'npc:farid',
    speaker: 'farid',
    heart: { npc: 'farid', hearts: 2 },
    title: t('担保人', 'A sponsor'),
    text: t(
      '法里德把咖啡推过来：「永久居留要一位马来西亚公民担保，递交时一起到场，对吧？我来。半天假我请得起。」',
      'Farid pushes a coffee across. “Permanent residence needs a Malaysian citizen to sponsor and come along when you file, right? I’ll do it. I can spare half a day.”',
    ),
    weight: 0,
    once: true,
    when: [{ route: 'my.pr.was' }],
    choices: [
      {
        id: 'sponsor',
        label: t('谢谢你，法里德', 'Thank you, Farid'),
        effects: [
          { type: 'sponsor' },
          { type: 'friendship', npc: 'farid', delta: 20 },
        ],
        note: t(
          '完全外国人类永久居留由一位马来西亚公民担保，递交时一同到场（SRC-505 附录 C3 第 4–5 项 p61、§2.6 p12）。从下一季起记入评估。',
          'Permanent residence as a fully foreign national is sponsored by a Malaysian citizen who attends the filing (SRC-505 Appendix C3 items 4–5 p61, §2.6 p12). It counts in the assessment from next quarter.',
        ),
      },
    ],
  },
];

export const mySystemEvents: MyEvent[] = [
  {
    id: 'system-exam-failed',
    channel: 'morning',
    title: t('测验结果', 'Test result'),
    text: t(
      '这次马来语测验差一点。卡玛拉老师在纸背面写：「Sikit lagi! 就差一点。」',
      'Not quite there in the Malay test. Cikgu Kamala writes on the back: “Sikit lagi! Nearly.”',
    ),
    weight: 0,
    choices: [
      {
        id: 'again',
        label: t('报名下个月的课', 'Sign up for next month’s classes'),
        effects: [{ type: 'stat', key: 'mood', delta: 2 }],
      },
    ],
  },
  {
    id: 'system-hospital',
    channel: 'morning',
    title: t('身体按下暂停', 'Your body hits pause'),
    text: t(
      '早上发烧到起不来。诊所的医生说要多喝水、休息几天。',
      'A fever keeps you in bed. The clinic says drink plenty and rest a few days.',
    ),
    weight: 0,
    choices: [
      {
        id: 'rest',
        label: t(
          '请病假，在家喝粥',
          'Take sick leave and eat porridge at home',
        ),
        effects: [
          { type: 'money', delta: -150 },
          { type: 'stat', key: 'health', delta: 25 },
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
      '超市里放着家乡的歌，你在货架前站了很久。',
      'A song from home plays in the supermarket, and you stand by the shelves for a long time.',
    ),
    weight: 0,
    choices: [
      {
        id: 'call',
        label: t('打视频电话回家', 'Video-call home'),
        effects: [{ type: 'stat', key: 'mood', delta: 25 }],
      },
      {
        id: 'cook',
        label: t('照着记忆做一道家乡菜', 'Cook a dish from home from memory'),
        effects: [
          { type: 'money', delta: -60 },
          { type: 'stat', key: 'mood', delta: 22 },
          { type: 'stat', key: 'health', delta: 2 },
        ],
      },
    ],
  },
  {
    id: 'system-debt',
    channel: 'morning',
    forbids: ['quarter-housing-change'],
    title: t('账户见底', 'An empty account'),
    text: t(
      '连续两季入不敷出。你把信用卡账单摊在桌上，一项一项划掉。',
      'Two quarters in the red. You spread the card statement on the table and cross things out line by line.',
    ),
    weight: 0,
    choices: [
      {
        id: 'cut',
        label: t('少去嘛嘛档，自己带饭', 'Fewer mamak nights, packed lunches'),
        effects: [
          { type: 'money', delta: 2_000 },
          { type: 'stat', key: 'mood', delta: -6 },
        ],
      },
      {
        id: 'cheap',
        label: t('搬到更便宜的单位', 'Move to a cheaper unit'),
        effects: [
          { type: 'money', delta: -1_000 },
          { type: 'stat', key: 'mood', delta: -4 },
        ],
        sets: ['cheap-housing', 'quarter-housing-change'],
      },
    ],
  },
];
