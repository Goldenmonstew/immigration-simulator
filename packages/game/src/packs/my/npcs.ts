import type { Npc, Text } from '../../model';
import type { MyFestival } from './rules';

type MyNpc = Npc<MyFestival>;
type Stops = MyNpc['schedule'][number]['stops'];
const t = (zhCN: string, en: string): Text => ({ zhCN, en });

/** Festival, wet workday, wet weekend, workday, weekend — first match wins. */
const schedule = (
  work: Stops,
  weekend: Stops,
  rain: Stops,
  wetWeekend: Stops,
  festival: Stops = [
    { from: 0, at: 'away' },
    { from: 540, at: 'green-stall' },
    { from: 1080, at: 'green' },
    { from: 1380, at: 'away' },
  ],
): MyNpc['schedule'] => [
  { festival: true, stops: festival },
  { weather: ['rain', 'snow'], dayKinds: ['workday'], stops: rain },
  {
    weather: ['rain', 'snow'],
    dayKinds: ['weekend', 'special'],
    stops: wetWeekend,
  },
  { dayKinds: ['workday'], stops: work },
  { dayKinds: ['weekend', 'special'], stops: weekend },
];
const lines = (
  npc: string,
  pairs: [string, string, Partial<MyNpc['lines'][number]>?][],
): MyNpc['lines'] =>
  pairs.map(([zhCN, en, extra], i) => ({
    id: i === 0 ? `${npc}-intro` : `${npc}-${i}`,
    text: t(zhCN, en),
    ...extra,
  }));

export const myNpcs: MyNpc[] = [
  {
    id: 'lim',
    name: t('林亚成', 'Lim Ah Seng'),
    role: t(
      '林记茶室老板，凌晨五点开始炭烤吐司',
      'Owner of Kopitiam Lim, toasting bread over charcoal from five',
    ),
    schedule: schedule(
      [
        { from: 0, at: 'away' },
        { from: 420, at: 'cafe' },
        { from: 1020, at: 'pond' },
        { from: 1140, at: 'away' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 420, at: 'cafe' },
        { from: 1020, at: 'market' },
        { from: 1200, at: 'away' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 420, at: 'cafe' },
        { from: 1020, at: 'away' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 420, at: 'cafe' },
        { from: 1020, at: 'away' },
      ],
    ),
    gifts: {
      loved: ['ikan-bakar', 'haruan'],
      liked: ['kuih', 'tomato', 'milo'],
      disliked: ['old-boot'],
    },
    reactions: {
      loved: t(
        '哇，好东西！明天的咖啡我请。',
        'Wah, good stuff! Tomorrow’s coffee is on me.',
      ),
      liked: t(
        '谢谢啊，放柜台上就好。',
        'Thank you ah, leave it on the counter.',
      ),
      neutral: t('有心了。', 'Very kind of you.'),
      disliked: t(
        '这个……我拿去垫桌脚吧。',
        'This one… I’ll use it to level a table leg.',
      ),
    },
    lines: lines('lim', [
      [
        '新来的？坐坐坐。白咖啡要不要加冰？我这炭炉烤的吐司，整条街最香。',
        'New here? Sit, sit. White coffee, iced or not? My charcoal toast is the best on the street.',
      ],
      [
        '我阿爸在这里开店的时候，前面还是锡矿湖。现在湖还在，矿没了。',
        'When my father opened this shop, the lake out front was a tin mine. The lake stayed; the mine went.',
      ],
      [
        '下雨天客人少，我就坐着听收音机讲福建话新闻。',
        'Rainy days are quiet. I sit and listen to the Hokkien news on the radio.',
        { weather: ['rain'] },
      ],
      [
        '榴莲季我收工就去湖边钓鱼，钓不到也开心。',
        'In durian season I fish by the lake after closing. Catch or no catch, I’m happy.',
        { season: 3 },
      ],
      [
        '你常来，我都记得你的口味了：少糖，多冰。',
        'You come so often I know your order: less sugar, more ice.',
        { heartsMin: 3 },
      ],
      [
        '我在这里住了六十年，什么人都见过。你啊，是会留下来的那种。',
        'Sixty years in this town and I’ve seen everyone. You’re the kind who stays.',
        { heartsMin: 6 },
      ],
      [
        '跨年夜我不关门，炭炉一直烧到烟花放完。',
        'I don’t close on New Year’s Eve. The charcoal burns till the fireworks finish.',
        { festival: 'new-year' },
      ],
    ]),
  },
  {
    id: 'selvam',
    name: t('沙威·比莱', 'Selvam Pillai'),
    role: t(
      '嘛嘛档老板，二十四小时都有人找他',
      'Mamak owner, wanted by someone at every hour',
    ),
    schedule: schedule(
      [
        { from: 0, at: 'away' },
        { from: 600, at: 'pub' },
        { from: 900, at: 'shop' },
        { from: 960, at: 'pub' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 600, at: 'pub' },
        { from: 780, at: 'pub-garden' },
        { from: 960, at: 'pub' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 600, at: 'pub' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 720, at: 'pub' },
      ],
    ),
    gifts: {
      loved: ['nasi-lemak', 'satay'],
      liked: ['corn', 'milo', 'jagung-rebus'],
      disliked: ['shopping-trolley'],
    },
    reactions: {
      loved: t(
        '好吃！明天写在黑板上，叫「邻居特餐」。',
        'Sedap! Tomorrow it goes on the board as the neighbour’s special.',
      ),
      liked: t(
        '谢谢老板！下次拉茶拉高一点给你。',
        'Thanks, boss! Next time your teh tarik gets pulled extra high.',
      ),
      neutral: t('有心有心。', 'Very kind, very kind.'),
      disliked: t(
        '这个……留给收破烂的安哥吧。',
        'This… I’ll save it for the scrap-collector uncle.',
      ),
    },
    lines: lines('selvam', [
      [
        '来来来，坐！拉茶、美禄、印度煎饼，要什么都有。今晚有球赛，大屏幕。',
        'Come, sit! Teh tarik, Milo, roti canai, anything. Big screen tonight for the match.',
      ],
      [
        '拉茶要拉得高，泡沫才会厚。我练了十年。',
        'Pull the tea high and the foam gets thick. Took me ten years.',
      ],
      [
        '下雨天大家都躲到我这里，塑料椅都不够坐。',
        'When it rains everyone hides here. Not enough plastic chairs.',
        { weather: ['rain'] },
      ],
      [
        '屠妖节那个星期，我太太做的 murukku 一盒一盒送出去。',
        'In Deepavali week my wife’s murukku goes out box by box.',
        { season: 4 },
      ],
      [
        '你的马来语进步了，昨天点餐我都没听出来你是外国人。',
        'Your Malay’s better. Yesterday I couldn’t tell you weren’t from here.',
        { heartsMin: 3 },
      ],
      [
        '我爷爷从印度过来的时候，也是一个人一个箱子。现在我们三代都在这里。',
        'My grandfather came from India with one suitcase. Now three generations of us are here.',
        { heartsMin: 6 },
      ],
      [
        'Merdeka 晚上，整个嘛嘛档都在唱国歌。',
        'On Merdeka night the whole mamak sings the anthem.',
        { festival: 'merdeka' },
      ],
    ]),
  },
  {
    id: 'kamala',
    name: t('卡玛拉老师', 'Cikgu Kamala'),
    role: t(
      '退休的小学老师，在社区班教马来语，也管菜园',
      'Retired schoolteacher who teaches the Malay class and runs the garden',
    ),
    schedule: schedule(
      [
        { from: 0, at: 'away' },
        { from: 450, at: 'allotment-plots' },
        { from: 600, at: 'library' },
        { from: 840, at: 'board' },
        { from: 1080, at: 'college' },
        { from: 1260, at: 'away' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 450, at: 'allotment-plots' },
        { from: 660, at: 'park-bench' },
        { from: 900, at: 'away' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 600, at: 'library' },
        { from: 1080, at: 'college' },
        { from: 1260, at: 'away' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 600, at: 'library' },
        { from: 840, at: 'away' },
      ],
    ),
    gifts: {
      loved: ['rojak', 'flowers'],
      liked: ['turnip', 'cucumber', 'kuih'],
      disliked: ['old-boot'],
    },
    reactions: {
      loved: t(
        '哎呀，这个我最喜欢。Terima kasih banyak!',
        'Oh, my favourite. Terima kasih banyak!',
      ),
      liked: t(
        '谢谢你，我拿回家给孙子。',
        'Thank you, I’ll take it home for my grandson.',
      ),
      neutral: t('你真客气。', 'You are too kind.'),
      disliked: t(
        '这个嘛……我们就不说了。',
        'Well… let’s not talk about this one.',
      ),
    },
    lines: lines('kamala', [
      [
        'Selamat datang! 我是卡玛拉，以前教小学的。马来语班周二周四晚上，来坐坐吧。',
        'Selamat datang! I’m Kamala, I used to teach primary school. Malay class is Tuesday and Thursday evenings. Do come.',
      ],
      [
        '学马来语先学「boleh」：可以、行、没问题。用得最多。',
        'Start your Malay with “boleh”: can, okay, no problem. You’ll use it most.',
      ],
      [
        '班兰叶种在阴一点的地方，太晒会黄。',
        'Pandan likes a little shade. Too much sun and it yellows.',
      ],
      [
        '下雨天我在图书馆改作业，旧习惯了。',
        'On rainy days I mark homework in the library. Old habits.',
        { weather: ['rain'] },
      ],
      [
        '你开口的时候不要怕错，邻居听得懂就好。',
        'Don’t fear mistakes when you speak. If the neighbours understand, it’s good.',
        { heartsMin: 3 },
      ],
      [
        '我在这个社区教了三十年书，学生现在都当爸爸妈妈了。你也是我的学生了。',
        'Thirty years teaching here, and my pupils are parents now. You’re one of my students too.',
        { heartsMin: 6 },
      ],
      [
        '马来西亚日的竹竿舞，脚要跟着拍子，不要看竹竿。',
        'In the bamboo dance on Malaysia Day, follow the beat, not the poles.',
        { festival: 'malaysia-day' },
      ],
    ]),
  },
  {
    id: 'rohana',
    name: t('罗哈娜', 'Puan Rohana'),
    role: t(
      '移民局办事处的柜台职员',
      'Counter officer at the immigration office',
    ),
    schedule: schedule(
      [
        { from: 0, at: 'away' },
        { from: 450, at: 'visa' },
        { from: 1020, at: 'cafe' },
        { from: 1080, at: 'away' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 600, at: 'park-path' },
        { from: 720, at: 'away' },
        { from: 1080, at: 'market' },
        { from: 1260, at: 'away' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 450, at: 'visa' },
        { from: 1020, at: 'away' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 660, at: 'shop' },
        { from: 780, at: 'away' },
      ],
    ),
    gifts: {
      loved: ['kuih-keledek', 'cendol'],
      liked: ['kuih', 'flowers', 'milo'],
      disliked: ['shopping-trolley'],
    },
    reactions: {
      loved: t(
        '哎，你怎么知道我爱吃这个？',
        'Eh, how did you know I love these?',
      ),
      liked: t(
        '谢谢。下次排队带本书来吧。',
        'Thanks. Bring a book for the queue next time.',
      ),
      neutral: t('谢谢你。', 'Thank you.'),
      disliked: t('这个我不能收。', 'I can’t take this one.'),
    },
    lines: lines('rohana', [
      [
        '先取号，坐那边等。所有文件都带原件和复印件，复印件要清楚。',
        'Take a number and wait there. Bring every document in original and copy, and make the copies clear.',
      ],
      [
        '叫到号码要快点过来，过号就要重新取号了。',
        'When your number is called, come quickly. Miss it and you start again.',
      ],
      [
        '永久居留申请，担保人要一起来，推荐人的身份证复印件也要带。',
        'For permanent residence the sponsor comes with you, and bring copies of your referees’ MyKad.',
      ],
      [
        '批不批不是我决定的，我只负责收文件。文件齐，我就开心。',
        'I don’t decide who’s approved. I take the papers. Complete papers make me happy.',
      ],
      [
        '我儿子艾曼说你在湖边钓过生鱼？他很佩服你。',
        'My son Aiman says you caught a snakehead at the lake? He’s impressed.',
        { heartsMin: 3 },
      ],
      [
        '周末我也去夜市，那里没有号码牌，真好。',
        'At weekends I go to the night market too. No queue numbers there. Lovely.',
        { dayKinds: ['weekend'] },
      ],
    ]),
  },
  {
    id: 'farid',
    name: t('法里德·哈金', 'Farid Hakim'),
    role: t(
      '商业中心里的工程主管，周末在湖边踢球',
      'Engineering lead at the business centre, plays football by the lake at weekends',
    ),
    schedule: schedule(
      [
        { from: 0, at: 'away' },
        { from: 510, at: 'work' },
        { from: 780, at: 'cafe' },
        { from: 840, at: 'work' },
        { from: 1110, at: 'pub' },
        { from: 1260, at: 'away' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 480, at: 'park-path' },
        { from: 660, at: 'green' },
        { from: 780, at: 'away' },
        { from: 1200, at: 'pub' },
        { from: 1380, at: 'away' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 510, at: 'work' },
        { from: 1110, at: 'pub' },
        { from: 1260, at: 'away' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 1200, at: 'pub' },
        { from: 1380, at: 'away' },
      ],
    ),
    gifts: {
      loved: ['satay', 'asam-laksa'],
      liked: ['milo', 'corn', 'pineapple-tarts'],
      disliked: ['kuih-bangkit'],
    },
    reactions: {
      loved: t(
        'Fuh, 正宗！你在哪里学的？',
        'Fuh, the real thing! Where did you learn?',
      ),
      liked: t('谢啦，开会的时候吃。', 'Thanks, I’ll have it in the stand-up.'),
      neutral: t('有心了，兄弟。', 'Thanks, friend.'),
      disliked: t(
        '新年饼太干了，我一吃就咳。',
        'Kuih bangkit is too dry. I cough every time.',
      ),
    },
    lines: lines('farid', [
      [
        '嘿，我是法里德，三楼那家公司的。周六早上湖边有人踢球，缺一个人。',
        'Hey, I’m Farid from the third floor. There’s football by the lake on Saturday morning. We’re one short.',
      ],
      [
        '轻快铁又误点了。我们开会改到十点吧。',
        'The LRT is late again. Let’s move stand-up to ten.',
        { dayKinds: ['workday'] },
      ],
      [
        '下雨就不踢了，去嘛嘛档看英超。',
        'No football in the rain. Premier League at the mamak instead.',
        { weather: ['rain'] },
      ],
      [
        '每年开斋节我妈都办开放门户，到时你一定要来，她的仁当鸡全家最好吃。',
        'Every Hari Raya my mum holds an open house. Come when it’s on; her chicken rendang beats the whole family’s.',
      ],
      [
        '你写的代码我拿去给新人看，教他们怎么写注释。',
        'I show your code to the new hires to teach them how to comment.',
        { heartsMin: 3 },
      ],
      [
        '国庆日那天我们公司包了一辆巴士去看游行。',
        'On Merdeka Day the company hires a bus to the parade.',
        { festival: 'merdeka' },
      ],
    ]),
  },
  {
    id: 'mei',
    name: t('张美玲', 'Aunty Chong Mei Ling'),
    role: t(
      '夜市炒粿条摊主，白天在菜园种辣椒',
      'Char kway teow seller at the night market, grows chillies by day',
    ),
    schedule: schedule(
      [
        { from: 0, at: 'away' },
        { from: 480, at: 'allotment-gate' },
        { from: 660, at: 'shop' },
        { from: 780, at: 'away' },
        { from: 1080, at: 'high-street-east' },
        { from: 1260, at: 'away' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 540, at: 'allotment-plots' },
        { from: 720, at: 'away' },
        { from: 1020, at: 'market' },
        { from: 1380, at: 'away' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 660, at: 'shop' },
        { from: 780, at: 'away' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 1020, at: 'market' },
        { from: 1380, at: 'away' },
      ],
    ),
    gifts: {
      loved: ['tomato', 'nasi-lemak'],
      liked: ['cucumber', 'kuih', 'flowers'],
      disliked: ['old-boot'],
    },
    reactions: {
      loved: t(
        '好啊！明天我的辣椒酱就用你这个。',
        'Lovely! My chilli sauce tomorrow uses yours.',
      ),
      liked: t('谢谢妹妹。', 'Thank you, dear.'),
      neutral: t('你真有心。', 'How thoughtful.'),
      disliked: t('哎哟，拿走拿走。', 'Aiyo, take it away.'),
    },
    lines: lines('mei', [
      [
        '炒粿条要大火，锅要红，才有镬气。周末晚上来夜市找我，加蛋免费。',
        'Char kway teow needs a fierce flame and a red-hot wok for the breath of the wok. Find me at the night market at weekends; extra egg is free.',
      ],
      [
        '种辣椒最怕雨水泡根，排水沟要挖深。',
        'Chillies hate wet roots. Dig the drains deep.',
      ],
      [
        '下雨天夜市照开，就是生意差一点。',
        'The night market opens in the rain too. Business is just slower.',
        { weather: ['rain'] },
      ],
      [
        '每年农历新年前，我摊位都卖年糕，炸得香香的。',
        'Every year before Chinese New Year my stall sells fried nian gao.',
      ],
      [
        '你来了以后，我的摊位多了好几个外国客人。都是你介绍的吧？',
        'Since you came, my stall has more foreign customers. You sent them, didn’t you?',
        { heartsMin: 3 },
      ],
    ]),
  },
  {
    id: 'aiman',
    name: t('艾曼', 'Aiman'),
    role: t(
      '罗哈娜的十岁儿子，湖边钓鱼的小专家',
      'Rohana’s ten-year-old son, the lake’s fishing expert',
    ),
    schedule: schedule(
      [
        { from: 0, at: 'away' },
        { from: 870, at: 'park-pond' },
        { from: 1020, at: 'pub-garden' },
        { from: 1140, at: 'away' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 540, at: 'park-pond' },
        { from: 720, at: 'green' },
        { from: 900, at: 'park-pond' },
        { from: 1080, at: 'away' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 900, at: 'library' },
        { from: 1080, at: 'away' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 600, at: 'library' },
        { from: 780, at: 'away' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 600, at: 'green' },
        { from: 900, at: 'green-stall' },
        { from: 1200, at: 'away' },
      ],
    ),
    gifts: {
      loved: ['cendol', 'jagung-rebus'],
      liked: ['milo', 'kuih', 'tilapia'],
      disliked: ['tomato'],
    },
    reactions: {
      loved: t('哇！真的给我吗？', 'Whoa! Really for me?'),
      liked: t('谢谢 kakak！', 'Thanks, kakak!'),
      neutral: t('嗯，谢谢。', 'Okay, thanks.'),
      disliked: t('番茄……我不吃番茄。', 'Tomato… I don’t eat tomato.'),
    },
    lines: lines('aiman', [
      [
        '你也钓鱼吗？生鱼要用青蛙饵，非洲鲫鱼吃面包就好。',
        'Do you fish too? Snakehead want frog bait; tilapia just eat bread.',
      ],
      [
        '湖那边有一只巨蜥，它不咬人，就是很大。',
        'There’s a monitor lizard on the far side. It doesn’t bite, it’s just big.',
      ],
      [
        '下雨天妈妈不让我去湖边，我就去图书馆看恐龙书。',
        'Mum doesn’t let me go to the lake in the rain, so I read dinosaur books in the library.',
        { weather: ['rain'] },
      ],
      [
        '你是我认识的第一个会钓斑鱼的大人！',
        'You’re the first grown-up I know who can catch a sebarau!',
        { heartsMin: 3 },
      ],
      [
        '跨年夜我可以不睡觉！妈妈说的。',
        'I’m allowed to stay up on New Year’s Eve! Mum said.',
        { festival: 'new-year' },
      ],
    ]),
  },
  {
    id: 'daniel',
    name: t('陈伟杰', 'Daniel Tan'),
    role: t(
      '秋河的丈夫，医院的放射技师',
      'Thu Ha’s husband, a hospital radiographer',
    ),
    characters: ['spouse'],
    schedule: [
      {
        dayKinds: ['workday'],
        stops: [
          { from: 0, at: 'home' },
          { from: 420, at: 'away' },
          { from: 1080, at: 'home' },
        ],
      },
      {
        festival: true,
        stops: [
          { from: 0, at: 'home' },
          { from: 600, at: 'green' },
          { from: 1320, at: 'home' },
        ],
      },
      {
        stops: [
          { from: 0, at: 'home' },
          { from: 600, at: 'cafe' },
          { from: 720, at: 'home' },
          { from: 1080, at: 'market' },
          { from: 1260, at: 'home' },
        ],
      },
    ],
    gifts: {
      loved: ['asam-laksa', 'kuih-keledek'],
      liked: ['milo', 'satay', 'tilapia'],
      disliked: ['old-boot'],
    },
    reactions: {
      loved: t(
        '老婆，你做的比我妈还好吃。别告诉她。',
        'This beats my mum’s. Don’t tell her.',
      ),
      liked: t('谢谢，亲爱的。', 'Thanks, love.'),
      neutral: t('嗯？给我的？', 'Hm? For me?'),
      disliked: t('这个……我们丢掉好吗？', 'This… shall we throw it out?'),
    },
    lines: lines('daniel', [
      [
        '今天医院不忙。晚上去夜市吃炒粿条好不好？',
        'Quiet day at the hospital. Char kway teow at the night market tonight?',
      ],
      [
        '我妈又问我们什么时候回去吃饭。她想教你煲肉骨茶。',
        'Mum’s asking when we’re coming for dinner again. She wants to teach you bak kut teh.',
      ],
      [
        '申请永久居留的时候，我请半天假陪你去，担保人要一起到场。',
        'When you apply for permanent residence I’ll take half a day off. The sponsor has to be there too.',
      ],
      [
        '下雨天就在家煮面吧，我来切葱。',
        'Rainy day: noodles at home. I’ll chop the spring onions.',
        { weather: ['rain'] },
      ],
      [
        '有时候我在想，你一个人来这里，是多勇敢的事。',
        'Sometimes I think how brave it was, coming here on your own.',
        { heartsMin: 4 },
      ],
    ]),
  },
];
