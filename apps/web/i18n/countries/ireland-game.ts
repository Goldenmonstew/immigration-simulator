// Ireland's town game: `ie.game.*` recipes and wording that replaces the
// shared game strings (see gameKey in app/game-shell/game-ui.tsx).
import { irelandFull2026_11 } from '@uk-immigration/policy-data/ireland';

const weeks = irelandFull2026_11.registration.value.earlyRenewalWeeks;
export const ieGameZh = {
  'ie.game.prepare-colcannon': '土豆煮软压成泥，拌进黄油和切碎的卷心菜',
  'ie.game.prepare-irish-stew': '土豆和芜菁切块，和羊肉一起小火炖',
  'ie.game.prepare-fish-pie': '鱼肉铺在盘底，盖上土豆泥，烤到金黄',
  'ie.game.prepare-bashed-turnip': '芜菁煮软，加黄油和黑胡椒捣成泥',
  'ie.game.prepare-strawberries-cream': '草莓对半切，浇上一勺奶油',
  'ie.game.prepare-tomato-soup': '番茄炖烂打成汤，配一片苏打面包',
  'ie.game.stampColumn': '居留许可',
  'ie.game.natColumn': '入籍',
  'ie.game.irpValidTo': 'IRP 有效至',
  'ie.game.entry': '玩一局 · 运河畔生活',
  'ie.game.entryDesc':
    '在都柏林运河边的像素小镇上班、钓鱼、逛圣帕特里克节和布卢姆日，看看日常选择怎样影响 Stamp 4 与入籍的时间线。',
  'ie.game.title': '移民生活 · 运河畔',
  'ie.game.intro':
    '在都柏林大运河边的运河畔安顿下来。上班、听传统音乐、在菜园种土豆、过圣布丽吉德节到万圣节，把四季过成自己的故事。',
  'ie.game.chooseCharacter': '谁将搬进运河畔？',
  'ie.game.visa': 'IRP 剩余 {count} 个月',
  'ie.game.visaUrgent': 'IRP 即将到期',
  'ie.game.visaExpired': 'IRP 已过期',
  'ie.game.visaPending': 'IRP 续期待决',
  'ie.game.visaReminderTitle': '新一季，看看 IRP 日期',
  'ie.game.visaReminder': `IRP 还剩 {count} 个月。到期前 ${weeks} 周起可以在移民服务处在线续期，必须在到期前递交。`,
  'ie.game.fastVisaWarning':
    'IRP 有效期到 {date}，快进会直接过完这一季。到期前要在移民服务处在线续期。',
  'ie.game.fastVisaWarningNone':
    '当前没有有效的 IRP 记录。快进会直接过完这一季，先去移民服务处看看吧。',
  'ie.game.visaVisit': '去移民服务处',
  'ie.game.noVisaActions': '眼下这里没有可办的居留手续。',
  'ie.game.councilDetails': '去市民咨询中心看详情',
  'ie.game.collectionMemory.pond': '那天{weather}，你在运河船闸边钓到了它。',
  'ie.game.fishJunk': '运河里的小意外，也一起捞上岸吧。',
  'ie.game.openTimeline': '在爱尔兰模拟器里打开这条时间线',
  'ie.game.settlementSource.brighterHome': '运河边的公寓',
  'ie.game.settlementSource.walkingClub': '运河健走会',
  'ie.game.noSeeds': '背包里没有当季种子，去托马什的小店看看吧。',
  'ie.game.kitchenNoIngredients':
    '现在凑不齐任何一道菜的食材：土豆、芜菁和草莓来自社区菜园的收成，河鲈要去运河船闸钓。',
  'ie.game.rentFirst': '先在社区菜园租一块地。',
};

export const ieGameEn: Record<keyof typeof ieGameZh, string> = {
  'ie.game.prepare-colcannon':
    'Mash the potatoes with butter and shredded cabbage',
  'ie.game.prepare-irish-stew':
    'Cube potato and turnip and simmer slowly with lamb',
  'ie.game.prepare-fish-pie':
    'Lay the fish in the dish, top with mash and bake golden',
  'ie.game.prepare-bashed-turnip':
    'Boil the turnip soft and bash with butter and pepper',
  'ie.game.prepare-strawberries-cream':
    'Halve the strawberries and add a spoon of cream',
  'ie.game.prepare-tomato-soup':
    'Stew the tomatoes, blend, and serve with soda bread',
  'ie.game.stampColumn': 'Residence permission',
  'ie.game.natColumn': 'Citizenship',
  'ie.game.irpValidTo': 'IRP valid to',
  'ie.game.entry': 'Play a round · Life in Canalside',
  'ie.game.entryDesc':
    'Work, fish and join St Patrick’s Day and Bloomsday in a pixel-art Dublin canal town, and see how everyday choices shape your Stamp 4 and citizenship timeline.',
  'ie.game.title': 'Immigration Life · Canalside',
  'ie.game.intro':
    'Settle into Canalside on Dublin’s Grand Canal. Work, sit in on a trad session, grow potatoes on the allotment and keep St Brigid’s Day to Halloween, making the seasons your own.',
  'ie.game.chooseCharacter': 'Who is moving to Canalside?',
  'ie.game.visa': 'IRP: {count} month{count:s} left',
  'ie.game.visaUrgent': 'IRP ending soon',
  'ie.game.visaExpired': 'IRP expired',
  'ie.game.visaPending': 'IRP renewal pending',
  'ie.game.visaReminderTitle': 'A new quarter: check your IRP',
  'ie.game.visaReminder': `Your IRP has {count} month{count:s} left. Renew online at the immigration office from ${weeks} weeks before it expires, and before it does.`,
  'ie.game.fastVisaWarning':
    'Your IRP is valid to {date}, and fast-forwarding runs to the end of the quarter. Renew online at the immigration office before it expires.',
  'ie.game.fastVisaWarningNone':
    'No current IRP is recorded. Fast-forwarding runs to the end of the quarter, so visit the immigration office first.',
  'ie.game.visaVisit': 'Visit the immigration office',
  'ie.game.noVisaActions':
    'No residence procedures are available here right now.',
  'ie.game.councilDetails': 'Visit Citizens Information for details',
  'ie.game.collectionMemory.pond':
    'You caught it by the canal lock on a {weather} day.',
  'ie.game.fishJunk': 'A little canal surprise, fished out too.',
  'ie.game.openTimeline': 'Open this timeline in the Ireland simulator',
  'ie.game.settlementSource.brighterHome': 'A canal-side flat',
  'ie.game.settlementSource.walkingClub': 'Canal walking club',
  'ie.game.noSeeds': 'No seeds for this season. Try Tomasz’s shop.',
  'ie.game.kitchenNoIngredients':
    'You do not have the ingredients for any dish yet: potatoes, turnips and strawberries come from allotment harvests, and perch from the canal lock.',
  'ie.game.rentFirst': 'Rent an allotment plot first.',
};
