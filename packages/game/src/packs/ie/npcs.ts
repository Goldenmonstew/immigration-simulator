import type { Npc, Text } from '../../model';
import { full, type IeFestival } from './rules';

const weeks = full.registration.value.earlyRenewalWeeks;

type IeNpc = Npc<IeFestival>;
type Stops = IeNpc['schedule'][number]['stops'];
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
    { from: 1320, at: 'away' },
  ],
): IeNpc['schedule'] => [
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
  pairs: [string, string, Partial<IeNpc['lines'][number]>?][],
): IeNpc['lines'] =>
  pairs.map(([zhCN, en, extra], i) => ({
    id: i === 0 ? `${npc}-intro` : `${npc}-${i}`,
    text: t(zhCN, en),
    ...extra,
  }));

export const ieNpcs: IeNpc[] = [
  {
    id: 'nora',
    name: t('诺拉·基欧', 'Nora Keogh'),
    role: t(
      '退休邮递员，菜园老手，整条街的事她都知道',
      'Retired postwoman, allotment veteran, knows everyone on the street',
    ),
    schedule: schedule(
      [
        { from: 0, at: 'away' },
        { from: 480, at: 'allotment-plots' },
        { from: 660, at: 'board' },
        { from: 780, at: 'cafe' },
        { from: 900, at: 'away' },
        { from: 1080, at: 'park-path' },
        { from: 1230, at: 'away' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 510, at: 'allotment-plots' },
        { from: 720, at: 'church' },
        { from: 840, at: 'away' },
        { from: 1080, at: 'green-centre' },
        { from: 1230, at: 'away' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 600, at: 'shop' },
        { from: 720, at: 'cafe' },
        { from: 900, at: 'away' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 600, at: 'church' },
        { from: 720, at: 'library' },
        { from: 840, at: 'away' },
      ],
    ),
    gifts: {
      loved: ['bashed-turnip', 'honey'],
      liked: ['breakfast-tea', 'potato', 'flowers'],
      disliked: ['old-boot'],
    },
    reactions: {
      loved: t(
        '哎呀，你真是个好孩子！星期天来我家喝茶，不许推辞。',
        'Ah, you’re a pet! Tea at mine on Sunday, and no excuses.',
      ),
      liked: t('谢谢你，亲爱的。', 'Thanks a million, love.'),
      neutral: t(
        '有心了，我回头再看。',
        'That’s kind. I’ll have a look later.',
      ),
      disliked: t(
        '这个嘛……留着当花盆吧。',
        'Well… it might do as a flower pot.',
      ),
    },
    lines: lines('nora', [
      [
        '新搬来的？我是诺拉。在这条街送了三十年信，谁家门牌我都记得。',
        'New here? I’m Nora. Thirty years delivering post on this street; I know every door.',
      ],
      [
        '土豆要等到复活节前后再种，急不得。',
        'Potatoes go in around Easter, not before.',
        { season: 2 },
      ],
      [
        '圣布丽吉德节一过，白天就一天比一天长了。',
        'After St Brigid’s Day the evenings stretch out a little each day.',
        { season: 1 },
      ],
      [
        '下雨？这叫「软天」，正好给菜园浇水。',
        'Rain? That’s a soft day. Grand for the garden.',
        { weather: ['rain'] },
      ],
      [
        '入籍要推荐人？你要是需要，我可以签。认识你也有一阵子了。',
        'Need a referee for citizenship? I’d sign for you. I’ve known you a good while now.',
        { heartsMin: 2 },
      ],
      [
        '我妈年轻时去了波士顿，后来又回来了。走的人和来的人，都是这么过的。',
        'My mother went to Boston as a girl and came back. Leaving and arriving, that’s how it goes.',
        { heartsMin: 5 },
      ],
      [
        '十字要编四个角，中间压紧，挂在门上一整年。',
        'Four arms, pressed tight in the middle, and it hangs over the door all year.',
        { festival: 'brigid' },
      ],
    ]),
  },
  {
    id: 'declan',
    name: t('德克兰·莫兰', 'Declan Moran'),
    role: t(
      '船闸人酒馆老板，晚上在 session 里拉小提琴',
      'Landlord of the Lock Keeper, plays fiddle at the session',
    ),
    schedule: schedule(
      [
        { from: 0, at: 'away' },
        { from: 600, at: 'shop' },
        { from: 720, at: 'pub' },
        { from: 900, at: 'away' },
        { from: 1080, at: 'pub' },
        { from: 1410, at: 'away' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 480, at: 'park-pond' },
        { from: 720, at: 'pub-garden' },
        { from: 900, at: 'away' },
        { from: 1020, at: 'pub' },
        { from: 1410, at: 'away' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 720, at: 'pub' },
        { from: 900, at: 'away' },
        { from: 1080, at: 'pub' },
        { from: 1410, at: 'away' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 1020, at: 'pub' },
        { from: 1410, at: 'away' },
      ],
    ),
    gifts: {
      loved: ['irish-stew', 'pike'],
      liked: ['perch', 'fish-pie', 'chocolates'],
      disliked: ['strawberries-cream'],
    },
    reactions: {
      loved: t(
        '这才叫炖菜！我能抄你的方子吗？',
        'Now that’s a stew! Can I steal the recipe?',
      ),
      liked: t('好东西，谢了。', 'Lovely stuff, thanks.'),
      neutral: t(
        '谢谢，我放吧台后面。',
        'Thanks, I’ll keep it behind the bar.',
      ),
      disliked: t(
        '这个……还是留给孩子们吧。',
        'That’s… maybe one for the kids.',
      ),
    },
    lines: lines('declan', [
      [
        '欢迎来船闸人。别客气，在这儿坐久了就是熟客。',
        'Welcome to the Lock Keeper. Sit long enough and you’re a regular.',
      ],
      [
        '九点以后来，后面那张桌子是 session。会唱歌的话也能来一首。',
        'Come after nine for the session at the back table. If you sing, you’re on.',
      ],
      [
        '圣帕特里克节那天这里挤得连杯子都举不起来。',
        'On Paddy’s Day you can’t lift your glass in here.',
        { season: 2 },
      ],
      [
        '一品脱要倒两次，等泡沫落下来。急的人喝不到好酒。',
        'A pint is poured twice; you wait for it to settle. The impatient never get a good one.',
      ],
      [
        '我爷爷在这条运河上撑过驳船。那时候运的是麦芽和泥炭。',
        'My grandfather worked a barge on this canal. Malt and turf, back then.',
        { heartsMin: 3 },
      ],
      [
        '你要是需要推荐人，算我一个。开酒馆的什么人没见过。',
        'If you need a referee, count me in. A publican knows a decent sort.',
        { heartsMin: 2 },
      ],
    ]),
  },
  {
    id: 'aoife',
    name: t('艾菲·布伦南', 'Aoife Brennan'),
    role: t(
      '社区图书馆管理员，周三晚上办英语会话角',
      'Librarian who runs the Wednesday conversation club',
    ),
    schedule: schedule(
      [
        { from: 0, at: 'away' },
        { from: 510, at: 'library' },
        { from: 780, at: 'cafe' },
        { from: 840, at: 'library' },
        { from: 1170, at: 'away' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 600, at: 'library-steps' },
        { from: 720, at: 'park-bench' },
        { from: 900, at: 'away' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 510, at: 'library' },
        { from: 1170, at: 'away' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 600, at: 'library' },
        { from: 900, at: 'away' },
      ],
    ),
    gifts: {
      loved: ['scone', 'flowers'],
      liked: ['breakfast-tea', 'strawberry'],
      disliked: ['shopping-trolley'],
    },
    reactions: {
      loved: t(
        '你怎么知道我最喜欢这个？',
        'How did you know that’s my favourite?',
      ),
      liked: t('太贴心了，谢谢。', 'That’s so thoughtful, thank you.'),
      neutral: t('谢谢！', 'Thanks!'),
      disliked: t('呃……这个不能借出去吧？', 'Um… that’s not on loan, is it?'),
    },
    lines: lines('aoife', [
      [
        '办张借书卡吧，免费的。周三晚上还有会话角。',
        'Get a library card, it’s free. And there’s the conversation club on Wednesdays.',
      ],
      [
        '布卢姆日那天我会穿上外婆的长裙去朗读，你一定要来听。',
        'On Bloomsday I read in my granny’s long dress. You have to come.',
        { season: 3 },
      ],
      [
        '下雨天图书馆最热闹，大家都来躲雨，顺便借本书。',
        'Rainy days are our busiest. People come in out of the wet and leave with a book.',
        { weather: ['rain'] },
      ],
      [
        '你的英语进步好大。上次你讲的笑话全场都听懂了。',
        'Your English has come on so much. Everyone got your joke last time.',
        { when: [{ stat: 'english', min: 65 }] },
      ],
      [
        '需要推荐人的话找我。图书馆员的签名可靠得很。',
        'Ask me if you need a referee. A librarian’s signature is very reliable.',
        { heartsMin: 2 },
      ],
      [
        '《尤利西斯》我读了三遍，还是没读完。这才是乐趣。',
        'I’ve started Ulysses three times and never finished. That’s the fun of it.',
        { festival: 'bloomsday' },
      ],
    ]),
  },
  {
    id: 'tomasz',
    name: t('托马什·诺瓦克', 'Tomasz Nowak'),
    role: t(
      '从波兰来的小店老板，去年刚入籍',
      'Shopkeeper from Poland, naturalised last year',
    ),
    schedule: schedule(
      [
        { from: 0, at: 'away' },
        { from: 420, at: 'shop' },
        { from: 1320, at: 'away' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 480, at: 'shop' },
        { from: 780, at: 'pub-garden' },
        { from: 840, at: 'shop' },
        { from: 1320, at: 'away' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 420, at: 'shop' },
        { from: 1320, at: 'away' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 480, at: 'shop' },
        { from: 1320, at: 'away' },
      ],
    ),
    gifts: {
      loved: ['colcannon', 'pike'],
      liked: ['honey', 'potato', 'chocolates'],
      disliked: ['old-boot'],
    },
    reactions: {
      loved: t(
        '跟我妈在克拉科夫做的一个味！',
        'Tastes like my mother’s in Kraków!',
      ),
      liked: t('谢啦，下次给你打折。', 'Cheers. Discount next time.'),
      neutral: t('谢谢，我先放柜台。', 'Thanks, it goes behind the counter.'),
      disliked: t('这个我可卖不出去。', 'Can’t sell that one.'),
    },
    lines: lines('tomasz', [
      [
        '欢迎！牛奶在后面，面包早上七点到。缺什么跟我说。',
        'Welcome! Milk at the back, bread in at seven. Tell me what you need.',
      ],
      [
        '我来的那年下了一整个夏天的雨。现在我也会说「软天」了。',
        'It rained all summer the year I came. Now I say “a soft day” too.',
      ],
      [
        '入籍典礼那天我哭了。没想到吧？卖牛奶的大男人。',
        'I cried at the citizenship ceremony. A grown man who sells milk!',
        { heartsMin: 3 },
      ],
      [
        '居住证明每年都要留，银行信、电费单，别扔。',
        'Keep your residence proofs every year. Bank letters, electricity bills. Don’t bin them.',
      ],
      [
        '推荐人？我签过两次了，第三次也行。',
        'A referee? I’ve signed twice already. Third time’s fine.',
        { heartsMin: 2 },
      ],
      [
        '万圣节前一周，芜菁卖得比南瓜快。这里的老传统是刻芜菁。',
        'The week before Halloween turnips outsell pumpkins. Here they carve turnips, the old way.',
        { season: 4 },
      ],
    ]),
  },
  {
    id: 'fiona',
    name: t('菲奥娜·加拉格尔', 'Fiona Gallagher'),
    role: t(
      '市民咨询中心的志愿者，什么表格都见过',
      'Citizens Information volunteer who has seen every form',
    ),
    schedule: schedule(
      [
        { from: 0, at: 'away' },
        { from: 570, at: 'council' },
        { from: 780, at: 'cafe' },
        { from: 840, at: 'council' },
        { from: 1020, at: 'away' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 570, at: 'council' },
        { from: 780, at: 'away' },
        { from: 1080, at: 'pub-garden' },
        { from: 1260, at: 'away' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 570, at: 'council' },
        { from: 1020, at: 'away' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 600, at: 'council' },
        { from: 780, at: 'away' },
      ],
    ),
    gifts: {
      loved: ['tomato-soup', 'flowers'],
      liked: ['scone', 'breakfast-tea'],
      disliked: ['shopping-trolley'],
    },
    reactions: {
      loved: t('哎，你太客气了！', 'Ah, you shouldn’t have!'),
      liked: t('谢谢，正好下午茶。', 'Thanks, just in time for tea.'),
      neutral: t('谢谢你。', 'Thank you.'),
      disliked: t('这个……要填表才能收。', 'That… would need a form.'),
    },
    lines: lines('fiona', [
      [
        '这里什么都能问：租房、税、居留、入籍。答不上的我帮你查。',
        'Ask anything here: renting, tax, immigration, citizenship. What I don’t know, I’ll look up.',
      ],
      [
        `IRP 续期是网上办的，到期前 ${weeks} 周开放。别拖到最后一天。`,
        `IRP renewals are online and open ${weeks} weeks before expiry. Don’t leave it to the last day.`,
      ],
      [
        '搬家了记得报地址。很多人就忘在这一步。',
        'If you move, report the address. That’s where people slip.',
      ],
      [
        '我外公是从利物浦来的。这个国家一直有人来、有人走。',
        'My grandad came over from Liverpool. People have always come and gone here.',
        { heartsMin: 3 },
      ],
      [
        '圣帕特里克节我负责游行的饮水点，来帮忙就送你一顶绿帽子。',
        'I run the water station at the Paddy’s Day parade. Help out and you get a green hat.',
        { festival: 'patrick' },
      ],
    ]),
  },
  {
    id: 'brendan',
    name: t('布伦丹·沃尔什', 'Brendan Walsh'),
    role: t(
      '退休老师，社区中心坐诊的和平专员',
      'Retired teacher and Peace Commissioner at the community centre',
    ),
    schedule: schedule(
      [
        { from: 0, at: 'away' },
        { from: 600, at: 'college' },
        { from: 780, at: 'away' },
        { from: 1080, at: 'college-steps' },
        { from: 1200, at: 'away' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 600, at: 'college' },
        { from: 780, at: 'park-bench' },
        { from: 900, at: 'away' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 600, at: 'college' },
        { from: 780, at: 'away' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 600, at: 'college' },
        { from: 840, at: 'away' },
      ],
    ),
    gifts: {
      loved: ['fish-pie', 'chocolates'],
      liked: ['honey', 'scone'],
      disliked: ['old-boot'],
    },
    reactions: {
      loved: t('你这份心意，我给满分。', 'Full marks for that, I’d say.'),
      liked: t('谢谢你，真周到。', 'Thank you, that’s very kind.'),
      neutral: t('多谢。', 'Much obliged.'),
      disliked: t(
        '呃，这个不用签字吧？',
        'Er, that doesn’t need signing, does it?',
      ),
    },
    lines: lines('brendan', [
      [
        '我是布伦丹，和平专员。见证表格、法定声明，都不收钱。带上身份证件来就行。',
        'Brendan, Peace Commissioner. Forms witnessed, declarations taken, free of charge. Just bring ID.',
      ],
      [
        '签字前我会问你一句：内容都是真的吗？这句话很重要。',
        'Before you sign I’ll ask: is all of this true? That question matters.',
      ],
      [
        '我教了四十年历史。现在班上一半孩子的爸妈不是在这儿出生的。挺好。',
        'Forty years teaching history. Now half the class have parents born elsewhere. Good.',
        { heartsMin: 3 },
      ],
      [
        '入籍典礼我去过好几次，每次看到那些家庭，都觉得这个国家年轻了一点。',
        'I’ve been to a few citizenship ceremonies. Every time the country feels a bit younger.',
        { heartsMin: 5 },
      ],
      [
        '布卢姆日？我只读第一章，后面的留给年轻人。',
        'Bloomsday? I read the first chapter and leave the rest to the young ones.',
        { festival: 'bloomsday' },
      ],
    ]),
  },
  {
    id: 'niamh',
    name: t('妮芙·多伊尔', 'Niamh Doyle'),
    role: t(
      '十岁，跳爱尔兰舞，运河钓鱼高手',
      'Ten, an Irish dancer and the canal’s best young angler',
    ),
    schedule: schedule(
      [
        { from: 0, at: 'away' },
        { from: 930, at: 'park-pond' },
        { from: 1050, at: 'college' },
        { from: 1140, at: 'away' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 540, at: 'park-pond' },
        { from: 720, at: 'green-centre' },
        { from: 900, at: 'allotment-gate' },
        { from: 1080, at: 'away' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 960, at: 'library' },
        { from: 1080, at: 'away' },
      ],
      [
        { from: 0, at: 'away' },
        { from: 600, at: 'library' },
        { from: 720, at: 'college' },
        { from: 900, at: 'away' },
      ],
    ),
    gifts: {
      loved: ['shamrock-cupcake', 'strawberries-cream'],
      liked: ['scone', 'strawberry', 'chocolates'],
      disliked: ['turnip'],
    },
    reactions: {
      loved: t(
        '哇！这是全世界最好吃的！',
        'Wow! Best thing in the whole world!',
      ),
      liked: t(
        '谢谢！我能分给我弟弟一半。',
        'Thanks! I’ll give my brother half.',
      ),
      neutral: t('哦，谢谢。', 'Oh. Thanks.'),
      disliked: t('呃，芜菁是用来刻灯笼的！', 'Ew, turnips are for lanterns!'),
    },
    lines: lines('niamh', [
      [
        '嘘——别吓跑鱼。这里有白斑狗鱼，我见过一条这么长的！',
        'Shh, you’ll scare the fish. There are pike here. I saw one THIS long!',
      ],
      [
        '我在学爱尔兰舞，手要贴着身子，只有脚在动。',
        'I do Irish dancing. Arms stay by your sides; only your feet move.',
      ],
      [
        '游行的时候我要在花车上跳舞！',
        'I’m dancing on a float in the parade!',
        { season: 2 },
      ],
      [
        '下雨天鱼咬钩更勤，妈妈不信。',
        'Fish bite more in the rain. Mam doesn’t believe me.',
        { weather: ['rain'] },
      ],
      [
        '今年我要刻一个最吓人的芜菁灯笼。',
        'This year I’m carving the scariest turnip lantern ever.',
        { festival: 'halloween' },
      ],
    ]),
  },
  {
    id: 'cian',
    name: t('基安·多尔蒂', 'Cian Doherty'),
    role: t(
      '静怡的丈夫，开 DART 列车的司机',
      'Jingyi’s husband, a DART train driver',
    ),
    characters: ['spouse'],
    schedule: schedule(
      [
        { from: 0, at: 'home' },
        { from: 330, at: 'away' },
        { from: 900, at: 'home' },
      ],
      [
        { from: 0, at: 'home' },
        { from: 600, at: 'cafe' },
        { from: 720, at: 'home' },
        { from: 1080, at: 'pub' },
        { from: 1260, at: 'home' },
      ],
      [
        { from: 0, at: 'home' },
        { from: 330, at: 'away' },
        { from: 900, at: 'home' },
      ],
      [{ from: 0, at: 'home' }],
      [
        { from: 0, at: 'home' },
        { from: 600, at: 'green' },
        { from: 1260, at: 'home' },
      ],
    ),
    gifts: {
      loved: ['irish-stew', 'colcannon'],
      liked: ['chocolates', 'tomato-soup'],
      disliked: ['old-boot'],
    },
    reactions: {
      loved: t(
        '跟我奶奶做的一样……不对，比她的还好。别告诉她。',
        'Just like my nan’s… no, better. Don’t tell her.',
      ),
      liked: t('谢啦，我们一起吃。', 'Thanks, let’s share it.'),
      neutral: t('谢谢，我先放冰箱。', 'Thanks. In the fridge for now.'),
      disliked: t('这是……从运河里捞的吧？', 'Is that… from the canal?'),
    },
    lines: lines('cian', [
      [
        '今天的早班从布雷开到马拉海德，海边全是浪。',
        'Early run today, Bray to Malahide. The sea was all white horses.',
      ],
      [
        '周末去戈尔韦看我妈吧？她又织了一件毛衣。',
        'Galway at the weekend to see Mam? She’s knitted another jumper.',
      ],
      [
        '一到冬天我就想念成都的火锅。春节前后那边最热闹了。',
        'Every winter I miss Chengdu hotpot. Around the Spring Festival it’s so lively there.',
        { season: 1, dayKinds: ['special'] },
      ],
      [
        '有时候我在想，你在这里是不是也像我当年在成都那样，什么都要重新学。',
        'Sometimes I wonder if it’s like my first year in Chengdu for you, learning everything again.',
        { heartsMin: 4 },
      ],
      [
        '你的表格要我也签字的话，喊我一声。',
        'If any of your forms need my signature too, just shout.',
      ],
    ]),
  },
];
