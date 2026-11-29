// Malaysia's town game: its own stat, plus `my.game.*` wording that replaces
// the shared game strings or adds its own, recipe steps included (see gameKey
// in app/game-shell/game-ui.tsx).
export const myGameZh = {
  'game.malay': '马来语',
  'my.game.prepare-nasi-lemak': '椰浆煮饭，配上黄瓜片和番茄参巴',
  'my.game.prepare-ikan-bakar': '抹上参巴酱，包进香蕉叶里烤',
  'my.game.prepare-asam-laksa': '把鱼肉拆碎，加罗望子熬成酸汤',
  'my.game.prepare-jagung-rebus': '煮熟后抹上牛油',
  'my.game.prepare-rojak': '切块，淋上虾膏酱，撒花生碎',
  'my.game.prepare-kuih-keledek': '番薯压成泥，搓成小球下锅炸',
  'my.game.prColumn': '永久居留',
  'my.game.passColumn': '长期准证',
  'my.game.timeDate': '年限条件最早满足',
  'my.game.timeFuture': '年限条件最早 {date} 满足',
  'my.game.ready': '可以递交，由主管机关审查',
  'my.game.timeFutureRenewal': '年限条件最早 {date} 满足（假设准证续签不中断）',
  'my.game.renewedThisSeason': '本季已递交续签，等待决定。',
  'my.game.passValidTo': '现有准证到',
  'my.game.entry': '玩一局 · 巴尤花园生活',
  'my.game.entryDesc':
    '在吉隆坡近郊的像素小镇上班、钓鱼、逛夜市和过节，看看日常选择怎样影响永久居留与长期准证的时间线。',
  'my.game.title': '移民生活 · 巴尤花园',
  'my.game.intro':
    '在吉隆坡近郊的巴尤花园安顿下来。上班、学马来语、交朋友、逛夜市，把热带的四季过成自己的故事。',
  'my.game.chooseCharacter': '谁将搬进巴尤花园？',
  'my.game.visa': '准证剩余 {count} 个月',
  'my.game.visaExpired': '准证已过期',
  'my.game.visaUrgent': '准证即将到期',
  'my.game.visaReminderTitle': '新一季，看看准证日期',
  'my.game.visaReminder':
    '当前准证还剩 {count} 个月。到期前可以递交续签，或在条件满足时递交永久居留申请。',
  'my.game.fastVisaWarning':
    '准证到 {date} 为止。快进会直接过完这一季、跨过这一天，先去看看能办什么手续吧。',
  'my.game.fastVisaWarningNone':
    '当前没有有效的准证记录。快进会直接过完这一季，先去移民局办事处看看吧。',
  'my.game.visaVisit': '去递交续签',
  'my.game.noVisaActions': '眼下这里没有可办的手续。',
  'my.game.councilDetails': '去法律援助处看详情',
  'my.game.collectionMemory.pond': '那天{weather}，你在巴尤湖边钓到了它。',
  'my.game.fishJunk': '湖里的小意外，也一起带上岸吧。',
  'my.game.openTimeline': '在马来西亚模拟器里打开这条时间线',
  'my.game.settlementSource.brighterHome': '湖景单位',
  'my.game.settlementSource.walkingClub': '湖边晨走会',
  'my.game.noSeeds': '背包里没有当季种子，去街角杂货店看看吧。',
  'my.game.kitchenNoIngredients':
    '现在凑不齐任何一道菜的食材：蔬菜来自社区菜园的收成，非洲鲫鱼和斑鱼要去巴尤湖钓。',
  'my.game.rentFirst': '先在社区菜园租一块地。',
} as const;

export const myGameEn: Record<keyof typeof myGameZh, string> = {
  'game.malay': 'Malay',
  'my.game.prepare-nasi-lemak':
    'Cook the rice in coconut milk; add cucumber and tomato sambal',
  'my.game.prepare-ikan-bakar': 'Rub with sambal and grill in banana leaf',
  'my.game.prepare-asam-laksa': 'Flake the fish into a sour tamarind broth',
  'my.game.prepare-jagung-rebus': 'Boil and brush with butter',
  'my.game.prepare-rojak': 'Chop, dress with shrimp paste and scatter peanuts',
  'my.game.prepare-kuih-keledek': 'Mash, roll into balls and fry',
  'my.game.prColumn': 'Permanent residence',
  'my.game.passColumn': 'Long-term pass',
  'my.game.timeDate': 'Time requirement met from',
  'my.game.timeFuture': 'Time requirement met from {date}',
  'my.game.ready': 'Ready to file; the authorities decide',
  'my.game.timeFutureRenewal':
    'Time requirement met from {date} (if the pass is renewed without a break)',
  'my.game.renewedThisSeason':
    'You filed a renewal this season; it awaits a decision.',
  'my.game.passValidTo': 'Current pass valid to',
  'my.game.entry': 'Play a round · Life in Taman Bayu',
  'my.game.entryDesc':
    'Work, fish, browse the night market and join the holidays in a pixel-art estate outside Kuala Lumpur, and see how everyday choices shape your permanent residence and long-term pass timeline.',
  'my.game.title': 'Immigration Life · Taman Bayu',
  'my.game.intro':
    'Settle into Taman Bayu, an estate outside Kuala Lumpur. Work, learn Malay, make friends, browse the night market and make the tropical year your own.',
  'my.game.chooseCharacter': 'Who is moving to Taman Bayu?',
  'my.game.visa': 'Pass: {count} month{count:s} left',
  'my.game.visaExpired': 'Pass expired',
  'my.game.visaUrgent': 'Pass ending soon',
  'my.game.visaReminderTitle': 'A new quarter: check your pass dates',
  'my.game.visaReminder':
    'Your pass has {count} month{count:s} left. File a renewal before it ends, or your permanent residence application once you qualify.',
  'my.game.fastVisaWarning':
    'Your pass runs until {date}. Fast-forwarding runs past that date to the end of the quarter, so see what you can file first.',
  'my.game.fastVisaWarningNone':
    'No current pass is recorded. Fast-forwarding runs to the end of the quarter, so visit the immigration office first.',
  'my.game.visaVisit': 'Go and file the renewal',
  'my.game.noVisaActions': 'Nothing to file here right now.',
  'my.game.councilDetails': 'Visit the legal aid desk for details',
  'my.game.collectionMemory.pond':
    'You caught it at Tasik Bayu on a {weather} day.',
  'my.game.fishJunk': 'A little lake surprise, brought safely ashore.',
  'my.game.openTimeline': 'Open this timeline in the Malaysia simulator',
  'my.game.settlementSource.brighterHome': 'A lake-view unit',
  'my.game.settlementSource.walkingClub': 'Lakeside morning walkers',
  'my.game.noSeeds': 'No seeds for this season. Try the corner shop.',
  'my.game.kitchenNoIngredients':
    'You do not have the ingredients for any dish yet: vegetables come from community garden harvests, and tilapia and hampala barb from Tasik Bayu.',
  'my.game.rentFirst': 'Rent a plot at the community garden first.',
};
