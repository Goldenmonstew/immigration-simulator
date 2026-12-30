import { zhCN as au } from './countries/australia';
import { zhCN as nz } from './countries/new-zealand';
import { zhCN as ca } from './countries/canada';
import { zhCN as us } from './countries/united-states';
import { zhCN as es } from './countries/spain';
import { zhCN as gr } from './countries/greece';
import { zhCN as ie } from './countries/ireland';
import { zhCN as pt } from './countries/portugal';
import { zhCN as jp } from './countries/japan';
import { zhCN as de } from './countries/germany';
import { myZh as my } from './countries/malaysia';
import { machineZh } from './machine';
import { currentLaw2026_11 } from '@uk-immigration/policy-data';

const hc791From =
  currentLaw2026_11.values.skilledWorkerEarnedSettlementFrom.value;
const islDeletedFrom =
  currentLaw2026_11.values.skilledWorkerIslDeletedFrom.value;
const pre2024Rules =
  currentLaw2026_11.values.skilledWorkerPre2024RulesBefore.value;
const islHc217From = currentLaw2026_11.values.skilledWorkerIslHc217From.value;

export const zhCN = {
  ...machineZh,
  'swChild.choose': '按已定居 Skilled Worker 的子女身份申请',
  'swChild.chooseHint':
    '即使没有 Skilled Worker 子女许可，也可选择此项并添加家长资料，以核对英国出生分支。',
  'swChild.born': '子女是否在英国出生？',
  'swChild.certificate':
    '是否有注明 Skilled Worker 家长姓名并可提交的完整英国出生证明？',
  'swChild.dependent': '子女是否没有独立生活？',
  'swChild.care': '子女在英国是否有符合法律的照护及住宿安排？',
  'swChild.otherParent': '另一位家长或获豁免的情形',
  'swChild.parent.SETTLED_OR_BRITISH': '另一位家长已定居或为英国公民',
  'swChild.parent.SETTLING_WITH_CHILD': '另一位家长将与子女同时获批定居',
  'swChild.parent.SOLE_SURVIVING_OR_RESPONSIBILITY':
    '主申请人是唯一在世的家长或承担唯一抚养责任',
  'swChild.parent.SERIOUS_AND_COMPELLING': '须由审理人认定严重且令人信服的理由',
  'swChild.parent.NONE': '以上情形均不适用',
  'swSettlement.filingDate': '请按定居递交日 {date} 确认以下情况。',
  'swSettlement.reviewDate':
    '此前的答复对应其他日期。请按 {date} 重新确认以下情况，暂时无法确认的可留为未知。',
  'swFiveYear.principal': '主申请人按 HC 791 定居的情况',
  'swFiveYear.refused':
    '{from} 当日或之后递交的 Skilled Worker 定居申请是否被拒过？',
  'swFiveYear.refusedAssumed':
    '这里选着“否”，是情景实验室（What-if）比较时的假设，不是你的回答；与实际不符的，请改选。',
  'swFiveYear.refusedHint':
    '{from} 起递交的申请按 Statement of Changes HC 791 审理：一般须满 {ten} 年，薪资至少 £{salary} 等情形可按 {five} 年申请。{from} 起递交的任何 Skilled Worker 定居申请被拒后，就不能再按 {five} 年申请（SW 19.2(e)(i)）。',
  'swFiveYear.appliedBefore':
    '最近 {five} 年内的 Skilled Worker 许可中，是否有一段是在 {cutoff} 之前递交申请获批的？',
  'swFiveYear.appliedBeforeHint':
    'care worker 与 Appendix Skilled Occupations Table 3a 职业的过渡安排要求合格期包含 {cutoff} 前申请获批的许可（SW 21.2(a)）。许可起始日与担保证明（CoS）签发日无法确定时才问。',
  'swFiveYear.careEarnings':
    '截至递交日 {date} 的 {months} 个月里（自雇的，在递交日前最近一个完整的 financial year 里），你从担保方取得的收入是否至少 £{earnings}？有产假、病假等无薪或减薪的，先按下面的说明折算，再看是否达到。',
  'swFiveYear.laterDate':
    '按上面的答复，模拟器改按递交日 {date} 判断。请按该日确认以下情况，暂时无法确认的可留为未知。',
  'swFiveYear.careEarningsHint':
    '按 SW 23A.5–23A.7 计；自雇的，看递交日前最近一个完整的 financial year。这 {months} 个月内因 Part Suitability SUI 36.1 所列原因（如产假、病假）无薪或减薪的，内政部可以调整要求（SW 23A.7），可以这样估算：合计不超过 {absenceLimit} 个月的，只看其余月份，按比例算，例如无薪 {absent} 个月，就看其余 {worked} 个月的收入是否达到 £{earnings} 的 {worked}/{months}（约 £{share}）；有任何一次超过 {absenceLimit} 个月的，改看第一次这样的缺勤开始那天为止的 {months} 个月。合计超过 {absenceLimit} 个月、但每次都没有超过的，官方没有写怎么算，可以先不选。',
  'swFiveYear.premise':
    '结果页按 {five} 年推算的日期，以下面的情况得到确认为前提；没有回答，{five} 年这条路线就没有结论。',
  'swRowE.principal': '主申请人的定居薪资',
  'swRowE.retainedApplication':
    '这段许可是否基于 Tier 2 (General) 路线关闭前递交的申请获批？',
  'swRowE.retainedHint':
    '这段许可从 {from} 至 {to}。请核对申请是否在英国时间 {date} {time} 前按 Tier 2 (General) 规则实际递交（HC 813）。HC 813 未规定最晚获批日，合格期内该日或之后生效的各段许可都要分别核对，不限于第一段。关闭前签发的担保证明（CoS）本身不能证明申请适用旧规。普通 Skilled Worker 许可可留空。',
  'swRowE.principalRetainedHint':
    '主申请人的这段许可从 {from} 至 {to}。请核对申请是否在英国时间 {date} {time} 前按 Tier 2 (General) 规则实际递交（HC 813）。HC 813 未规定最晚获批日，主申请人合格期内该日或之后生效的各段许可都要分别核对，不限于第一段。关闭前签发的担保证明（CoS）本身不能证明申请适用旧规。普通 Skilled Worker 许可可留空。',
  'swRowE.qualifying': '定居合格期是否包含指定的 Tier 2 (General) 担保工作？',
  'swRowE.qualifyingHint':
    '请按递交日 {date} 核对五年合格期内 Tier 2 (General) 的担保记录，以当时的 SOC 2010 代码确认职业。指定代码为 {codes}。',
  'swRowE.transition':
    '最近一次 Tier 2 (General) 的连续受担保职业（SW 14.5(c)）',
  'swRowE.transitionHint':
    '仅在最近一次 Tier 2 (General) 申请时使用该代码、随后持续为同一或对应职业受担保，并连续持 Tier 2 (General)／Skilled Worker 许可时选择代码。有条件不满足请选择否。',
  'swRowE.weeklyHours': '每周担保工时',
  'swRowE.eligiblePay': '该担保工作的可计年薪（英镑，全部担保工时）',
  'swRowE.payHint':
    '用担保方确认的基本税前年薪和同样计税及供款的保证收入，扣除 SW 14.2A 所列应扣款项。排除额外津贴。',
  'swRowE.eligibleAllowances': '合资格的额外年度津贴（英镑）',
  'swRowE.allowanceHint':
    '没有符合规定的津贴时填 0。SW 14.5(a) 要求曾持有 Tier 2 (General) 许可、此后连续持有 Skilled Worker 许可，并继续为同一担保方工作。保证津贴须在许可全期支付，且同等情况下本地已定居人员也可获得。',
  'swRowE.cappedPay': '按工时上限计算的一般门槛可计年薪（英镑）',
  'swRowE.cappedHint':
    '计入递交日符合要求的津贴，按 SW 14.3–14.3A 核算，并核对不规则工时例外。通常每周最多计入 {hours} 小时。',
  'swRowE.sameSponsor': '是否继续为最近一次许可的担保方工作（Table 2a）？',
  'swRowE.nationalPayRate': '适用的全国薪级',
  'swRowE.nationalHint':
    '按 Appendix Skilled Occupations 的 Tables 3–5 选择地区、岗位和薪级。',
  'swRowE.nationalFte': '担保工作量占全职的比例',
  'swRowE.fteHint': '填写担保方按适用全职薪级确认的比例。',
  'swRowE.payPeriods': '工资是否满足 SW 14.3B 的支付周期要求？',
  'swRowE.payPeriodsHint':
    '按支付周期核对全部工时的 going rate、规定期间的薪资金额及不规则工资或扣款的担保记录。若正处于 SW 24.4(b) 规定的休假中，或在递交前一个月内从该类休假复工，请按担保方确认的复工薪资核对。若休假期间的薪资降低或为零，请向担保方核实休假日期，必要时查阅更早的 PAYE 记录。',
  'game.actionUnavailable': '现在还不能做这件事，请看看时间、地点和背包。',
  'game.abroad': '在国外',
  'game.abroadText': '出国期间，日子继续向前。处理收到的消息后，再继续旅程。',
  'game.continueJourney': '继续旅程',
  'game.returned': '回到小镇',
  'game.returnedText': '这次旅行已写入时间线，小镇在等你回来。',
  'game.promotion': '升职了！',
  'game.title': '移民生活',
  'game.returnSimulator': '← 返回模拟器',
  'game.places': '镇上地点',
  'game.fastShort': '快进季',
  'game.endDayShort': '结束当天',
  'game.tapToReveal': '点按台词，显示整句',
  'game.entry': '玩一局 · Immigration Life',
  'game.entryDesc':
    '在像素小镇工作、交友，看看日常选择如何影响你的移民时间线。',
  'game.disclaimer': '虚构角色与生活事件，仅作教学体验，不是移民建议。',
  'game.intro': '在小镇安顿下来。上班、学习、交朋友，把四季过成自己的故事。',
  'game.chooseCharacter': '谁将搬进小镇？',
  'game.startAs': '和{name}开始',
  'game.continue': '继续上次',
  'game.newGame': '重新开始',
  'game.date': '游戏日期',
  'game.results': '同一段生活，两套规则',
  'game.ending': '这一局的故事',
  'game.lifeMemories': '留在日子里的小事',
  'game.memoryFriends': '常想起的人',
  'game.memoryHome': '一点点布置的家',
  'game.memoryLunch': '绿地上的那张合照',
  'game.memoryLunchText': '你曾和邻居们在长桌边入席，留下了一张合照。',
  'game.memoryGarden': '亲手种下的东西',
  'game.memoryDishes': '做过的菜',
  'game.memoryFlowerbed': '公共花坛的小牌',
  'game.memoryFlowerbedText': '你和邻居们一起照料的花坛，已经挂上了小牌。',
  'game.collection': '收藏',
  'game.collectionFish': '钓到的鱼',
  'game.collectionDishes': '做过的菜',
  'game.collectionHint': '亲手钓到、做成的东西，吃掉或送出后也会留在这里。',
  'game.collectionFirst': '首次：第 {year} 年 · {season}季',
  'game.collectionMemory.pond': '那天{weather}，你在公园池塘钓到了它。',
  'game.collectionMemory.home': '那天{weather}，你在家做成了这道菜。',
  'game.collectionWeather.sunny': '出了太阳',
  'game.collectionWeather.cloudy': '有些阴',
  'game.collectionWeather.rain': '下着雨',
  'game.collectionWeather.snow': '下着雪',
  'game.collectionUnknown': '尚未收录',
  'game.collectionHarvests': '收成记录：收获 {count} 次，共 {kinds} 种作物。',
  'game.lunchScene': '邻里聚餐 · 12:00–16:00',
  'game.lunchTables': '你借来的桌椅已摆好',
  'game.lunchFood': '你带的食物已上桌',
  'game.openTimeline': '在模拟器里打开这条时间线',
  'game.replay': '再玩一次',
  'game.changeCharacter': '换角色',
  'game.saved': '已保存在此浏览器，可随时回来继续。',
  'game.saveUnreadable': '上次的存档无法读取，不能继续；重新开始会覆盖它。',
  'game.storageUnavailable':
    '本机存储不可用，仍可继续玩；刷新或关闭页面后，这局进度可能丢失。',
  'game.yearQuarter': '第 {year} 年 · 第 {quarter} 季',
  'game.actionsLeft': '行动点 {count}',
  // Neutral: the full label names what is counting down in each country.
  'game.visaShort': '剩{count}月',
  'game.visa': '签证剩余 {count} 个月',
  'game.renewedThisSeason': '本季已续签。',
  'game.renewedThrough': '本季已续签，当时签发的许可有效至 {date}。',
  'game.visaUrgent': '签证即将到期',
  'game.visaExpired': '身份已过期',
  'game.visaExpiredShort': '过期',
  'game.visaPending': '申请待决',
  'game.visaPendingShort': '待决',
  'game.money': '存款',
  'game.mood': '心情',
  'game.health': '健康',
  'game.english': '英语',
  'game.career': '事业',
  'game.season1': '冬',
  'game.season2': '春',
  'game.season3': '夏',
  'game.season4': '秋',
  'game.town': '小镇地图',
  'game.controls': '方向键 / WASD 行走 · 点按寻路 · E / 空格互动',
  'game.touchControls': '点按地图行走 · 点按提示互动',
  'game.nextHeart': '下一颗心 {count} / 100',
  'game.fullHearts': '已满心',
  'game.destinations': '走到哪里？',
  'game.endQuarter': '结束这一季',
  'game.close': '✕ 关闭',
  'game.continuePlaying': '继续',
  'game.actionCost': '{count} 行动点',
  'game.noActions': '此刻没有可用行动。',
  'game.effects': '预计变化',
  'game.timelineEffect': '更新时间线',
  'game.endingConfirm': '这会结束这一局。准备好和这段生活告别了吗？',
  'game.reformSettlement': '按改革假设模拟递交',
  'game.reformSettlementConfirm': '按改革假设模拟递交定居申请，并结束这一局？',
  'game.settlementAssessmentAtSubmission':
    '以下定居评估用的是模拟递交时的资料。',
  'game.endingEffect': '结束这段生活',
  'game.timelineChanged': '时间线与两栏评估已更新。',
  'game.changes': '这次发生的变化',
  'game.noChanges': '属性没有变化。',
  'game.event': '小镇来信',
  'game.quarterSummary': '这一季的小结',
  'game.quarterChanges': '本季属性变化（含行动、事件与季末更新）',
  'game.wellbeingAtSettlement': '换季结算的主要影响',
  'game.settlementSource.seasonWear': '一季下来积攒的疲惫',
  'game.settlementSource.overtimeWear': '加班带来的额外疲惫',
  'game.settlementSource.brighterHome': '明亮住处',
  'game.settlementSource.walkingClub': '徒步私教班',
  'game.settlementSource.furnishings': '添置的家具',
  'game.cropsCleared': '换季了，你有 {count} 块菜地还没收，地里的作物已清掉。',
  'game.eventReview': '这一季发生了什么',
  'game.noEvents': '平静的一季，也很好。',
  'game.progressChanges': '进入新一年前 → 进入新一年后',
  'game.nextQuarter': '迎接下一季',
  'game.seeEnding': '看看这段故事',
  'game.achievements': '一路的纪念',
  'game.noAchievements': '这段旅程本身也是一份纪念。',
  'game.currentLaw': '现行法律',
  'game.reform': '已公布改革',
  'game.councilDetails': '去市政厅看详情',
  'game.progressHint': '进度表示时间积累；是否符合条件，请看结论与规则。',
  'game.loading': '正在加载小镇…',
  'game.netIncome': '季度结算净收支',
  'game.yearSummary': '年末回望',
  'game.earned': '已获得',
  'game.unearned': '未获得',
  'game.fee': '费用',
  'game.travelRecall': '从今天出发，旅程会跳过本季余下的日子。',
  'game.visaReminderTitle': '新一季，看看签证日期',
  'game.visaReminder':
    '当前许可剩余 {count} 个月，到期日之后还没有记录新的许可。可到签证中心查看当前可用的行动和费用。',
  'game.fastVisaWarning':
    '现有许可连续覆盖到 {date}，之后还没有新的许可。快进会直接过完这一季、跨过这一天，先去签证中心看看吧。',
  'game.fastVisaWarningNone':
    '当前没有记录有效的许可。快进会直接过完这一季，先去签证中心看看吧。',
  'game.missingRules': '还差：{rules}',
  'game.visaVisit': '去签证中心',
  'game.musicOn': '音乐：开',
  'game.musicOff': '音乐：关',
  'game.musicUnavailable': '音乐暂时无法播放。',
  'game.location.home': '家',
  'game.location.work': '公司',
  'game.location.college': '语言学校',
  'game.location.gp': 'GP 诊所',
  'game.location.pub': '酒吧与公园',
  'game.location.council': '市政厅',
  'game.location.visa': '签证中心',
  'game.location.station': '火车站',
  'site.about': '方法说明',
  'site.version': '版本 {version}',
  'error.title': '这一页出了点问题',
  'error.body':
    '页面遇到了一个意外错误。已保存在本机浏览器里的问卷草稿和游戏进度应仍可使用；未保存的改动在重新加载后可能丢失。可以先重试；如果问题反复出现，欢迎把下面的错误信息报告给我们。',
  'error.retry': '重试',
  'error.home': '回到首页',
  'error.report': '在 GitHub 报告这个问题',
  'error.privacy':
    '报告会预先填好页面地址、版本号和错误类型，不包含错误的具体文字，也不包含你的输入；提交前你可以先检查内容。',
  'result.reportRule': '这条有误？',
  'site.feedback': '反馈 · Feedback',
  'about.title': '这个模拟器如何工作',
  'about.intro':
    '这是一个按已公布政策推算定居路径的参考与理解工具。你可以调整情景、比较结果，带一点游戏性地了解规则如何影响时间线。',
  'about.limits':
    '它不判定你的法律移民身份，不保证申请结果，也不替代受监管的移民建议。如需针对真实申请的建议，请向具备相应资格的专业人士咨询，并结合个人证据与适用规则评估。',
  'about.link': '了解方法、范围与隐私',
  'about.columnsTitle': '如何理解结果的两栏',
  'about.currentLaw':
    '现行法律栏依据已登记的 Immigration Rules 当前版本，评估模拟日期下可能适用的定居条件。',
  'about.currentLawScope':
    '现行法律栏建模 Skilled Worker、Hong Kong BN(O)、Global Talent、Appendix FM 伴侣（5 年 / 10 年路线）、难民（Appendix Settlement Protection）、UK Ancestry、Innovator Founder 与 Private Life 的主申请人，以及 Long Residence。dependant 覆盖 Skilled Worker、Hong Kong BN(O)（伴侣、子女、adult dependant relative）、Global Talent（伴侣、子女）、Appendix FM 10 年路线伴侣的子女，以及 Appendix FM 5 年路线伴侣的子女（Immigration Rules Part 8 第 298 段）。其余路线及其 dependant 的独立定居条件仍显示“信息不足”；这不表示该路线没有定居路径。',
  'about.reforms':
    '已公布改革栏依据 Earned Settlement 政策，标记为“已公布、未生效”。计算假设该规则集在模拟日期适用，不代表改革已经实施或未来一定按此实施。',
  'about.reformScope':
    '改革栏覆盖核心许可、高技能人才、英国联系、家庭与私人生活及保护类路线，并建模家庭与过渡安排。访问、学生等不计入定居的路线按对应限制处理；Hong Kong BN(O) 等框架外路线及保护类 dependant 转为专业复核。',
  'about.informationGaps':
    '路线无法归类（如“其他”）或必要输入缺失时，仍可能显示“信息不足”。政策未定也可能让某条规则保持 UNKNOWN；请同时阅读结论、规则明细与假设，不要把未知当作满足或不满足。',
  'about.sourcesTitle': '数据来源与政策核对日期',
  'about.sources':
    '政策数字、规则与来源定位来自本项目登记的政府文件及 Immigration Rules。核对日期表示这份模型采用的资料截至何时，不是对政府网站的实时同步。',
  'about.policyLink': '查看规则集、参数与官方来源',
  'about.pendingTitle': '待定事项（PD-xxx）是什么',
  'about.pending':
    'PD-xxx 是本项目为政府尚未明确的政策细节编的索引，不是政府文件编号。结果中的标记指出哪些判断仍依赖这些细节；政策依据页的规则清单列出相关编号与官方来源，不能用猜测填补。',
  'about.pendingLink': '查看规则清单中的待定事项与来源',
  'about.privacyTitle': '你的输入如何保存',
  'about.localPrivacy':
    '输入在浏览器内计算。问卷草稿与保存的情景仅存于本机浏览器的 localStorage，不会上传到本站服务器；使用共享设备的人可能看到这些内容。',
  'about.sharePrivacy':
    '分享链接包含你填写的全部输入，包括主申请人的信息。获得链接的人可以读取并载入这些输入，因此只发给你信任的人。',
  'about.analyticsPrivacy':
    'Cloudflare Pages 主站使用 Cloudflare Web Analytics 统计访问，GitHub Pages 镜像没有访问统计；不使用 cookie，也不发送问卷输入或模拟结果。页面出错时，会把页面路径、错误类型、版本号和浏览器类型（能取得时还有出错的代码位置）发到本站在 Cloudflare 上的错误记录服务，只记在日志里、保留几天，不包含错误的具体文字，也不包含你的输入。',
  'about.feedbackTitle': '反馈',
  'about.feedbackIntro':
    '如果发现政策理解有误、数字与来源对不上，或页面有问题，都可以通过 GitHub issue 提出。',
  'about.feedbackLink': '在 GitHub 提交反馈',
  'about.feedbackPrivacy':
    'GitHub issue 是公开的，请不要贴分享链接、个人信息或证件细节。',
  'about.country.title': '{country}：这个模拟器如何工作',
  'about.country.description':
    '{country}模拟器的方法说明：如何理解结果栏目、数据来源与政策核对日期、待定事项的含义，以及输入如何保存。',
  'about.country.columnsTitle': '如何理解结果的栏目',
  'about.country.columnTitle': '如何理解结果这一栏',
  'about.country.law':
    '这一栏依据本项目为该规则集登记的政府文件，评估模拟日期下可能适用的条件。',
  'about.country.announced':
    '这一栏依据已公布、尚未生效的政府文件。它不代表这些规定已经实施，也不代表将来一定按此实施。',
  'about.country.informationGaps':
    '必要输入缺失时，结果可能显示“无法确定”。政策细节未定也可能让某条规则保持 UNKNOWN；请同时阅读结论与规则明细，不要把未知当作满足或不满足。',
  'about.country.sources':
    '政策数字、规则与来源定位来自本项目为这个国家登记的政府文件。核对日期表示这份模型采用的资料截至何时，不是对政府网站的实时同步。',
  'about.country.resultRuleSets':
    '结果页按所选路径显示相应的栏目；规则集不适用于所选路径时，不显示这一栏。',
  'about.country.sharePrivacy':
    '分享链接包含参与这次评估的输入。获得链接的人可以读取并载入这些输入，因此只发给你信任的人。',
  'result.print': '打印或保存为 PDF',
  'scenarios.title': '本机保存的情景',
  'scenarios.privacy':
    '情景仅保存在此浏览器，不上传；共享设备上的其他使用者可能看到。结论按当前政策重新计算。',
  'scenarios.defaultName': '情景',
  'scenarios.name': '情景名称',
  'scenarios.save': '保存此情景',
  'scenarios.saved': '情景已保存在本机。',
  'scenarios.empty': '还没有保存的情景。',
  'scenarios.needsCorrection': '需修正',
  'scenarios.beforeShare': '打开分享前的草稿',
  'scenarios.load': '载入',
  'scenarios.continue': '继续填写',
  'scenarios.unfinished': '尚未填完，载入后回到原来的步骤继续填写。',
  'scenarios.delete': '删除',
  'scenarios.confirmDelete': '删除情景“{name}”？',
  'scenarios.unavailable': '无法读取或保存本机情景。请检查浏览器存储是否可用。',
  'scenarios.unreadable':
    '本机保存的情景已损坏，无法读取，也不能保存新的；原内容没有改动。',
  'scenarios.deleteUnreadable': '删除损坏的情景列表',
  'scenarios.confirmDeleteUnreadable':
    '删除这个国家损坏的情景列表？整份列表都会删掉，包括其中还完整的情景，删除后不能恢复。本机草稿和其他国家的情景不受影响。',
  'step.principal': '主申请人',
  'principal.banner': '正在填写：主申请人',
  'principal.sharedDate': '共用模拟日期：',
  'principal.hint':
    '要评估你作为 dependant 的定居，请填写主申请人的时间线，以及其已获定居的情况（如有）。',
  'principal.laterHint':
    '你登记了 {date} 起的随行许可。按这份许可能不能定居、最早哪天，要看主申请人的情况，所以这里问主申请人的时间线。模拟日期那天的结论用不到这部分，它只用来推算 {date} 以后的日期。',
  'principal.laterEmpty':
    '可以先不填，直接继续。不填的话，按这份随行许可定居的日期推算不出来。',
  'principal.laterIncomplete':
    '主申请人的时间线还没有填完，推算时先不用它。可以接着填，也可以直接继续。',
  'principal.laterStopped':
    '主申请人的筛查需要专业复核，推算时不用这份时间线。可以直接继续。',
  'principal.start': '填写主申请人的时间线',
  'principal.edit': '修改主申请人的时间线',
  'principal.return': '返回申请人问卷',
  'principal.finish': '完成并返回申请人问卷',
  'principal.saved': '主申请人的时间线已填写，可继续申请人问卷。',
  'principal.incomplete': '请完成主申请人的时间线后继续。',
  'principal.required': '请先完成主申请人的时间线。',
  'principal.prefix': '主申请人：',
  'screening.settledWorkerPartner':
    '主申请人的筛查需要专业复核。现行 Skilled Worker 伴侣定居按伴侣本人评估（SW 38.1、39.1(b)）。',
  'principal.settled': '主申请人是否已定居',
  'principal.takenAsSettled':
    '这份答案来自情景实验室（What-if）的比较：现行法律一栏当作主申请人已在 {date} {by}先定居，前提是那次申请符合条件。修改主申请人的时间线，会取消这个假设。',
  'principal.takenAsSettledUnrefused':
    '这份答案来自情景实验室（What-if）的比较：现行法律一栏当作主申请人已在 {date} {by}先定居，前提是那次申请符合条件、此前没有被拒过。那次申请需要回答的题在问卷最后一步；修改主申请人的其他答案，会取消这个假设。',
  'principal.takenAsSettledBy': '按“{title}”',
  'principal.settledDate': '定居获批日期',
  'principal.settledRoute': '定居时所持签证路线',
  'principal.settledRouteHint':
    '旧签证这样选：Tier 2 (General) 选“技术工作者”，Tier 1 (Exceptional Talent) 选“全球人才”，Innovator 选“创新创始人”，Tier 1 (Entrepreneur、Investor、General) 选“Tier 1（企业家、投资者、普通类）”，Representative of an Overseas Business 选“海外企业代表”。',
  'episodes.immigrationSalaryList':
    '此次获批许可的担保岗位是否在 Immigration Salary List 上',
  'episodes.immigrationSalaryListHint': `Immigration Salary List 是政府公布的一份职业名单，名单内的岗位可用较低的薪资门槛。请按这次 CoS 签发时有效的名单版本核对 SOC 代码，以及条目对地区、岗位的附加条件；${pre2024Rules} 前签发的 CoS 按当时的 Appendix Shortage Occupation List 核对。不确定可留空：模拟器会按 SOC 代码和名单条目推断，推断不了的标为待确认。HC 791 自 ${islDeletedFrom} 起删除这份名单；该日或之后递交的定居申请，答“是”或“否”都按原文的几种读法分别核对，结论可能不同时标为待确认。`,
  'episodes.immigrationSalaryListLink':
    '查看 Appendix Immigration Salary List（GOV.UK）',
  'episodes.immigrationSalaryListHc590Link':
    '查看 HC 590 插入的 Appendix Immigration Salary List（GOV.UK，适用于这次 CoS 的签发日）',
  'episodes.immigrationSalaryListHc217Link': `查看 HC 590 插入的 Appendix Immigration Salary List（GOV.UK，适用于这次 CoS 的签发日；HC 217 自 ${islHc217From} 起只改了两条职业名称）`,
  'episodes.dependantOf': '作为谁的 dependant',
  'episodes.partnerDependant': '伴侣的 dependant（本人为伴侣）',
  'episodes.childDependant': '父母的 dependant（本人为子女）',
  'episodes.relativeDependant':
    '主申请人的其他亲属（adult dependant relative：主申请人是我的子女、孙子女、兄弟姐妹或父母，HK 59.1）',
  'result.principal': '主申请人的评估',
  'site.navigation': '主要导航',
  'site.allCountries': '所有国家',
  'site.policy': '政策依据',
  'site.chinese': '中文',
  'policyPage.pathways': '评估路径',
  'country.timeConditions': '时间条件',
  'country.check.requirement': '申请条件',
  'country.check.factor': '审查因素',
  'country.check.information': '办理提示',
  'country.check.time': '时间条件',
  'country.check.budget': '费用预算',
  'country.check.afterApproval': '批准后事项',
  'country.check.alternative': '可选依据（满足其一即可）',
  'country.fee': '费用',
  'country.reducedFee': '可能适用的减额费用',
  'policyPage.title': '政策依据',
  'policyPage.notDisplayed': '结果页未显示',
  'policyPage.ruleSets': '规则集',
  'policyPage.uncheckedSites': '以下官网该日无法自动核对',
  'policyPage.lastChecked': '上次核对',
  'policyPage.parameters': '参数表',
  'policyPage.name': '名称',
  'policyPage.value': '值',
  'policyPage.rules': '规则清单',
  'policyPage.changelog': '政策变更日志',
  'policyPage.sources': '来源清单',
  'policyPage.bestYears': '{window} 年中满足 {required} 年',
  'policyPage.applicationsFrom': '适用于申请日自',
  'site.chineseShort': '中',
  'site.shortName': '移民模拟',
  'uk.name': '英国',
  'site.name': '移民路径模拟',
  'hub.title': '选择国家，了解可能适用的移民路径',
  'hub.intro':
    '根据你的签证、居留与出入境记录，查看永居、定居或入籍的最早日期与待确认事项。各国计算器都核对所涵盖路径的法定条件。你也可以在像素小镇体验人生模拟。',
  'hub.badge.rules': '各国法定条件核对',
  'hub.badge.whatif': '“如果……会怎样”情景对比',
  'hub.badge.sources': '官方来源逐条可查',
  'hub.badge.game': '像素小镇人生模拟',
  'hub.badge.local': '纯浏览器本地计算',
  'hub.countriesTitle': '目的地国家',
  'hub.calculate': '开始计算',
  'hub.playGame': '人生模拟',
  'hub.calculateAria': '{country}：开始计算',
  'hub.playGameAria': '{country}：人生模拟',
  'hub.countryNotesTitle': '各国政策依据与方法说明',
  'hub.policyAria': '{country}：政策依据',
  'hub.aboutAria': '{country}：方法说明',
  'hub.beforeTitle': '开始前',
  'hub.prepare':
    '准备你的签证或居留许可起止日期、出入境记录，以及与所选国家相关的收入、语言、社保或考试信息。只有问卷中标为可选的项目可以留空，其余项目均为必填。',
  'hub.privacy':
    '无需账号，计算在浏览器本地完成，问卷输入不会上传。各国的问卷草稿和已保存的方案保存在此浏览器中；提供人生模拟的国家，游戏进度也保存在此浏览器中。使用共享设备时，其他使用者可能看到这些记录。',
  'hub.disclaimerTitle': '使用说明与免责说明',
  'hub.disclaimer':
    '本网站提供一般政策信息、法定条件梳理与假设情景模拟，不判定你的法律移民身份，不构成移民或法律意见，也不保证任何申请结果。递交真实申请前，请核对各国移民部门的最新官方规定，或咨询具备相应资格的专业人士。',
  'hub.disclaimerEnglish':
    'This site provides general policy information, statutory requirement checks and hypothetical scenario modelling. It does not determine your legal immigration status, is not immigration or legal advice, and does not guarantee the outcome of any application.',
  'hub.uk.code': 'UK',
  'hub.uk.paths': '定居 ILR · 现行法律与改革对比',
  'hub.uk.desc':
    '评估 Skilled Worker、BN(O)、Global Talent、家庭、保护与 10 年长居等路线的定居条件，并排对比现行 Immigration Rules 与已公布改革。',
  'hub.es.code': 'ES',
  'hub.es.paths': '按居住入籍 · 国内与欧盟长期居留 · 跨境迁居与家属 · 恢复长居',
  'hub.es.desc':
    '核对八条路径（含欧盟自由流动永居）的居留年限、离境连续性、DELE 与 CCSE 考试、IPREM 家庭资源、SMI 薪资、医保、品格安全及获批后办卡与宣誓条件。支持情景对比、分享链接与官方来源核查。',
  'site.skip': '跳到主要内容',
  'site.home': '首页',
  'site.language': '语言',
  'site.footer': '一般政策信息与假设情景模拟',
  'home.title': '英国：了解可能适用的移民路径',
  'home.intro': '从你的时间线出发，查看可能适用的路径、关键条件与未定事项。',
  'home.scopeTitle': '建模范围',
  'home.scope':
    '比较现行 settlement 路径与已公布的 Earned Settlement 改革。现行法律栏建模 Skilled Worker、Hong Kong BN(O)、Global Talent、Appendix FM 伴侣（5 年 / 10 年路线）、难民（Appendix Settlement Protection）、UK Ancestry、Innovator Founder 与 Private Life 的主申请人，以及 Long Residence。dependant 覆盖 Skilled Worker、Hong Kong BN(O)（伴侣、子女、adult dependant relative）、Global Talent（伴侣、子女）、Appendix FM 10 年路线伴侣的子女，以及 Appendix FM 5 年路线伴侣的子女（Immigration Rules Part 8 第 298 段）。其余路线及其 dependant 的独立定居条件仍显示“信息不足”。',
  'home.start': '开始模拟',
  'home.before': '开始前',
  'home.prepare':
    '准备签证起止日期、离境区间与各 tax year 的收入。不确定的信息可以留空。',
  'home.privacy':
    '无需账号，不上传证件。输入仅在此浏览器计算，草稿自动保存在本机；共享设备上的其他使用者可能看到草稿。',
  'home.disclaimerTitle': '使用说明与免责说明',
  'home.disclaimer':
    '根据你填写的信息，这些规则可能与你有关。本模拟器提供一般政策信息与假设情景模拟，不判定你的法律移民身份，不构成移民或法律意见，也不保证申请结果。',
  ...au,
  'pilot.notChecked': '未检查的条件',
  'pilot.pending': '待定细节',
  ...de,
  ...my,
  ...gr,
  ...ie,
  ...pt,
  ...es,
  ...jp,
  ...us,
  ...ca,
  ...nz,
  'home.disclaimerEnglish':
    'Based on the information you entered, these rules may be relevant. This simulator provides general policy information and hypothetical scenario modelling. It does not determine your legal immigration status, is not immigration or legal advice, and does not guarantee the outcome of an application.',
  'policy.asOf': '政策核对截至',
  'policy.exceptSites': '部分官网除外',
  'policy.LAW': '现行法律',
  'policy.ANNOUNCED': '已公布改革',
  'policy.CURRENT_LAW': '现行法律',
  'policy.ANNOUNCED_NOT_IN_FORCE': '已公布、未生效',
  'policy.IN_FORCE_FUTURE_VERSION.effectiveFrom': '已立法，{date} 起生效',
  'policy.IN_FORCE_FUTURE_VERSION': '未来生效版本',
  'policy.hypothesis':
    '改革栏假设该规则集在模拟日期适用；标签“已公布、未生效”不代表已经实施。',
  'result.title': '你的路径模拟',
  'result.navigation': '跳到评估栏',
  'result.jumpTo': '跳到{column}',
  'gap.title': '还差什么',
  'gap.met': '这条路径已满足全部已建模要求',
  'gap.earliest':
    '按当前情况推算，最早可申请日期为 {date}（假设许可届时连续续接、其余条件仍满足）',
  'gap.timeMet':
    '按当前情况推算，{date} 起满足时间条件（{rules}还要另外满足；假设许可届时连续续接、其余条件仍满足）',
  'gap.ownRule': '“{rule}”',
  'gap.principalRule': '主申请人的“{rule}”',
  'gap.wait':
    '，距模拟日还有约 {years} 年 {months} 个月（不足一个月按一个月计）',
  'gap.completion':
    '所选路径的条件满期日 {date}：前提是届时其余要求仍满足，这不是最早申请日',
  'gap.reassess':
    '如不再领取所计入的 public funds，自 {date} 起可按较短路径重新评估',
  'gap.reassessPrincipal':
    '这个日期来自主申请人的领取记录：主申请人如不再领取所计入的 public funds，自 {date} 起可按较短路径重新评估',
  'gap.pending': '待政府明确',
  'gap.input': '补填信息',
  'gap.more': '更多',
  'gap.less': '收起',
  'gap.try': '去 What-if 试试',
  'result.intro': '以下展示可能相关的规则与信息缺口，请连同来源和假设阅读。',
  'result.olderVisaNotice':
    '{periods} 的许可在问卷里选的是“其他”，没有计入定居所需的合格年限。如果是 Tier 1（企业家、投资者、普通类）或海外企业代表签证，请回到问卷改选对应的一项，日期会提前。',
  'result.period': '{from} 至 {to}',
  'result.principalPeriod': '主申请人 {from} 至 {to}',
  'result.protectionNotice':
    '保护类路线的结论只反映已公布的政策框架；Article 31 保障、路线推出前已有时间是否计入、偿还与 public funds 细则等尚未公布，请连同待定事项阅读。',
  'result.swHc791Notice': `Statement of Changes HC 791 规定，${hc791From} 起递交的 Skilled Worker 定居申请适用其新条件（SRC-814 Implementation，p6）。`,
  'result.loading': '正在读取本机情景…',
  'result.empty': '还没有可显示的模拟结果。请先填写问卷。',
  'result.yearToCorrect':
    '“{step}”这一步有个日期填的是 {date}，年份看起来不对（应在 1900 至 2100 年之间）。请改好，再查看结果。',
  'result.returnToStep':
    '问卷还没有填完，或有答案要更正。请从“{step}”这一步继续，再查看结果。',
  'result.draftUnreadable': '本机保存的草稿无法读取，重新填写问卷会覆盖它。',
  'result.edit': '修改输入',
  'result.mock': '开发预览：以下为虚构示例，不是对你的输入作出的判断。',
  'result.shortCircuit': '这个情景需要受监管的建议',
  'result.advice': '寻求受监管建议',
  'result.adviceText':
    '这些情况涉及本模拟器无法评估的法律与证据细节。请向 IAA 注册移民顾问或其他具备相应资格的法律专业人士寻求建议。',
  'result.adviceLink': '了解 Immigration Advice Authority（IAA）',
  'result.pathway': '路径所需年限',
  'result.routeGroup': '路线分组',
  'result.years': '年',
  'result.completion': '条件满期日',
  'result.reassessment': '可重评较短路径',
  'result.basis': '结论依据：{years} 年路径（{route}）',
  'result.basisNoRoute': '结论依据：{years} 年路径',
  'result.thisPathway': '这条路径的条件',
  'result.otherPathways': '其他路径的条件（可看这些路径为何未被采用）',
  'result.shorterBlocked': '较短的路径未采用的原因：',
  'result.shorterPathway': '{years} 年路径',
  'result.shorterPathwayEntry': '{years} 年路径（{entry}）',
  'result.shorterNotMet': '{pathway}——未满足：{rules}',
  'result.shorterUnconfirmed': '{pathway}——待确认：{rules}',
  'result.entry.ES-EARNINGS-3Y': '收入',
  'result.entry.ES-EARNINGS-5Y': '收入',
  'result.entry.ES-BRITISH-CONNECTION': 'British connection',
  'result.entry.ES-PUBLIC-SERVICE': '公共服务职业',
  'result.entry.ES-TRANSITIONAL-CARE-WORKER': 'care worker 过渡安排',
  'result.entry.ES-TRANSITIONAL-HEALTH-EDUCATION': '医疗／教育岗位过渡安排',
  'result.why': '为什么',
  'result.FAIL': '未满足',
  'result.UNKNOWN': '未知 / 未定事项',
  'result.PASS': '已满足',
  'result.noRules': '目前没有可展示的规则明细，不能据此视为满足条件。',
  'result.noGroupRules': '此组暂无规则。',
  'result.assumptions': '假设清单',
  'result.assumptionCount': '条',
  'result.noAssumptions': '引擎未提供额外假设。',
  'result.missingAssessment': '此规则集暂无评估结果。',
  'result.sources': '来源',
  'result.pendingDetails': '政府未定细节',
  'share.copy': '复制分享链接',
  'share.privacy': '链接包含你填写的全部信息，只发给你信任的人。',
  'share.copied': '分享链接已复制。',
  'share.manual': '无法自动复制，请手动复制下方链接。',
  'share.loaded': '已载入分享的情景，可修改输入',
  'share.viewing': '正在查看分享的情景，本机草稿未改动。',
  'share.unreadable':
    '这个分享链接无法读取（可能已被改动或来自不兼容的版本），里面的答案没有载入。你原来保存的问卷没有改动。',
  'share.unreadableForm':
    '这个分享链接无法读取（可能已被改动或来自不兼容的版本），已改为显示空白问卷。你原来保存的问卷没有改动。',
  'share.backedUp':
    '原来的草稿已另存为“打开分享前的草稿”，可在“本机保存的情景”里载入。',
  'whatif.title': '情景实验室 · What-if',
  'whatif.intro':
    '调整输入，即时比较规则、年限与日期。这里的调整仅在本页有效，不会修改问卷草稿；刷新会回到基线。',
  'whatif.empty': '还没有已完成的问卷草稿。请先完成问卷，再来比较情景。',
  'whatif.unsupported':
    '情景实验室不适用于这个需要专业复核的情景。请返回结果查看说明。',
  'whatif.controls': '调整情景',
  'whatif.date': '模拟日期',
  'whatif.income': '个人年收入',
  'whatif.laterIncome': '所选日期要看 {year} 以后的收入，问卷里没有问过。',
  'whatif.sameIncome': '当作收入不变',
  'whatif.sameIncomeTicked':
    '勾选：{year} 以后没有填的年度都当作与 {year} 相同，包括伴侣的收入。结果页推算日期时也是这样假设的。',
  'whatif.sameIncomePrincipal': '主申请人的收入也这样看。',
  'whatif.sameIncomeUnticked': '不勾选：当作没有填写。',
  'whatif.enableIncome': '启用收入改写',
  'whatif.incomeHint':
    '将最近 N 个已结束的 tax year 的个人年收入统一为 X；未启用时保留草稿收入。预设按钮会启用改写。',
  'whatif.incomeYears': '最近 N 个 tax year',
  'whatif.earnings': '统一年收入 X（GBP）',
  'whatif.incomeSlider': '拖动调整统一年收入',
  'whatif.noPublicFunds': '假设申请前未领取 public funds',
  'whatif.noAbsences': '假设无缺席',
  'whatif.trip': '再加一次临时离境',
  'whatif.tripFrom': '出境日',
  'whatif.tripTo': '返英日',
  'whatif.tripDays':
    '在外 {days} 个整天（现行法按整天计，出境与返英当天不计；改革栏按 PD-054 的模拟假设计入这两天）。',
  'whatif.tripIncomplete': '填好出境日和返英日后才计入这次离境。',
  'whatif.tripInvalid': '返英日早于出境日，这次离境不计入。',
  'whatif.cardDatePassed':
    '所选日期晚于问卷里最后一份许可或签证的到期日（{date}）。',
  'whatif.cardDatesPassed':
    '问卷里有两份许可记录，所选日期晚于各自最后一份的到期日（{date}）。',
  'whatif.renewed': '当作已按时续期',
  'whatif.renewedTicked':
    '勾选：当作到期前已经续期，所选日期那天仍然有效，与结果页推算日期时的假设相同。',
  'whatif.renewedUnticked':
    '不勾选：按你填写的到期日和续期情况算。没有续期的，所选日期那天已经过期，可以看过期以后才申请是什么结果。',
  'whatif.renewedPrincipal':
    '你和主申请人的许可都这样看：已经到期的，当作按时续期了。',
  'whatif.principalFirst':
    '结果页给随行家属的日期，前提是主申请人先定居；问卷里主申请人还没有定居。',
  'whatif.principalSettled': '当作主申请人已先定居',
  'whatif.principalSettledTicked':
    '勾选：现行法律一栏当作主申请人已在 {date} 先定居，与结果页推算日期时的假设相同。主申请人还没有满足或确认的条件会照样列出，不当作已经满足。',
  'whatif.principalSettledUnticked': '不勾选：按主申请人还没有定居算。',
  'whatif.askedAgain': '按所选日期重新回答',
  'whatif.askedAgainHint':
    '下面的题，原来的答案到所选日期已经不适用，或者到那时才用得上。没有回答的，用到它的条件按待确认算。在这里回答只用于对比，不改动问卷。',
  'whatif.notRefused': '没有被拒过',
  'whatif.refused': '被拒过',
  'whatif.refusalUnknown': '不确定',
  'whatif.refusalAssumed':
    '这是假设：所选日期还没有到，你在问卷里也没有答过这一题。结果页推算日期时也是这样假设的。',
  'whatif.reset': '重置',
  'whatif.back': '返回结果',
  'whatif.before': '之前',
  'whatif.after': '之后',
  'whatif.outcome': '结论',
  'whatif.becameMet': '翻转为满足',
  'whatif.becameUnmet': '翻转为未满足 / 未知',
  'whatif.stillUnmet': '仍未满足',
  'whatif.becameInapplicable': '不再适用',
  'whatif.inapplicableCount': '以下条件不再计入已满足、未满足或待确认的项数。',
  'whatif.unchanged': '与当前情景相同',
  'whatif.summary': '结果摘要',
  'whatif.summaryJump': '查看{column}的对比详情',
  'outcome.LIKELY_ELIGIBLE': '可能符合条件',
  'outcome.LIKELY_ELIGIBLE.description':
    '至少有一条路径满足已建模的全部要求；这不保证申请结果。',
  'outcome.LIKELY_NOT_ELIGIBLE': '可能不符合条件',
  'outcome.LIKELY_NOT_ELIGIBLE.description':
    '模拟日期下没有找到你能满足的路径；请查看下方的条件与缺失信息。',
  'outcome.POTENTIALLY_ELIGIBLE': '有可能符合，待政策细节明确',
  'outcome.POTENTIALLY_ELIGIBLE.description':
    '至少有一条路径没有未满足的要求，但取决于政府尚未确定的细节。',
  'outcome.INSUFFICIENT_INFORMATION': '信息不足，暂无法判断',
  'outcome.INSUFFICIENT_INFORMATION.description':
    '现有输入不足以作出判断，请查看规则明细中的信息缺口。',
  'outcome.POLICY_NOT_YET_IN_FORCE': '需等待生效安排明确',
  'outcome.POLICY_NOT_YET_IN_FORCE.description':
    '结论取决于尚未生效的规则何时、如何生效。',
  'outcome.REQUIRES_REGULATED_REVIEW': '需要受监管的专业复核',
  'outcome.REQUIRES_REGULATED_REVIEW.description':
    '该情景需要由受监管的专业人士结合证据作出判断。',
  'form.title': '填写你的时间线',
  'form.step': '步骤',
  'form.of': '/',
  'form.saved': '草稿自动保存在本机，输入不会上传。',
  'form.storageUnavailable':
    '无法使用本机存储。本次页面切换仍保留输入，但刷新或关闭页面后可能丢失。',
  'form.draftUnreadable': '本机保存的草稿无法读取，继续填写会覆盖它。',
  'form.yearDigits': '年份只能是四位数。',
  'error.year': '年份看起来不对，请核对（应在 1900 至 2100 年之间）。',
  'error.yearNoEnd':
    '年份看起来不对，请核对（应在 1900 至 2100 年之间）。如果是长期有效、没有到期日，可以留空。',
  'form.continue': '继续',
  'form.back': '返回',
  'form.results': '查看结果',
  'form.editResult':
    '正在编辑这份结果。点击「查看结果」后，修改会保存为本机草稿。',
  'form.saveOnResults': '点击「查看结果」后，填写的内容会保存为本机草稿。',
  'form.remove': '删除',
  'form.optional': '可选',
  'form.choose': '请选择',
  'form.unknown': '未填 / 不确定',
  'form.fixErrors': '请检查标出的字段。',
  'step.basic': '基本信息',
  'step.screening': '先确认是否需要专业建议',
  'step.episodes': '签证历史',
  'step.absences': '离开英国的时间',
  'step.income': '按 tax year 填写收入',
  'step.benefits': '福利与法定支付',
  'step.relationships': '家庭关系',
  'step.english': '英语与 Life in the UK',
  'step.date': '模拟日期',
  'basic.dob': '出生日期',
  'basic.nationality': '国籍',
  'basic.nationalityHint':
    '输入国名（中文或英文）或三位英文字母代码（ISO 3166-1 alpha-3），例如 中国、China 或 CHN。',
  'basic.nationalitySelected': '已选：{name}（{code}）',
  'screening.hint':
    '只有犯罪记录回答为“是”会停止问卷并显示受监管建议提示。移民违规请填写记录，由规则引擎结合路线评估；政府债务也交由引擎评估。',
  'screening.criminality': '是否有英国或海外犯罪记录？',
  'screening.breach': '是否有移民违规经历？',
  'screening.breachHint':
    '包括逾期停留、违反签证条件、欺骗、妨碍移民管制或非法入境。非保护类路线上的成年后非法入境仍会由引擎给出“需要受监管建议”。',
  'screening.debt': '是否有未清偿的政府债务？',
  'screening.message':
    '你申报了犯罪记录，需要受监管的专业评估。本模拟器在此停止自动判断，不再收集后续信息。',
  'screening.ifBno': '持 BN(O) 签证的人：',
  'breaches.title': '违规记录',
  'breaches.item': '违规记录',
  'breaches.add': '添加违规记录',
  'breaches.type': '违规类型',
  'breaches.date': '发生日期（必填）',
  'breaches.article31': '是否认为自己受 Refugee Convention Article 31 保护？',
  'breaches.required': '请添加至少一条违规记录，或将移民违规经历改为“否”。',
  'episodes.resettlementScheme': '安置 / 担保路线',
  'episodes.sustainedActivity': '在该路线上的持续活动',
  'episodes.globalTalentEndorsement':
    '首次 Global Talent 许可依据的背书 / 奖项',
  'episodes.globalTalentEndorsementHint':
    '背书机构不在以下选项中时，请保留“不确定”。',
  'episodes.endorsement.RESEARCH_BODY':
    '研究机构背书（Royal Society、British Academy、Royal Academy of Engineering 或 UKRI）',
  'episodes.endorsement.ARTS_COUNCIL_ENGLAND': 'Arts Council England 背书',
  'episodes.endorsement.TECH_NATION': 'Tech Nation 背书',
  'episodes.endorsement.PRIZE': 'Prestigious Prizes 所列奖项',
  'episodes.globalTalentCriteria': '背书标准',
  'episodes.criteria.EXCEPTIONAL_TALENT': 'exceptional talent',
  'episodes.criteria.EXCEPTIONAL_PROMISE': 'exceptional promise',
  'episodes.familyPermission': 'Appendix FM 许可类型',
  'episodes.familyPermission.PARTNER_FIVE_YEAR': '伴侣，5 年路线',
  'episodes.familyPermission.PARTNER_TEN_YEAR': '伴侣，10 年路线',
  'episodes.familyPermission.PARENT': '父母（parent of a child）',
  'episodes.familyPermissionHint':
    '请在“家庭关系”步骤填写伴侣身份，并在“收入”步骤填写上一 tax year 的本人与伴侣收入（用于 5 年路线的财务要求）。',
  'episodes.innovatorSettlementCriteria':
    '业务已满足的定居背书条件（INNF 17.1(f)）',
  'episodes.innovatorCriteriaHint':
    '勾选已满足的条件；全不勾选表示“以上都没有”。',
  'episodes.innovatorCriteriaNone': '以上都没有',
  'episodes.innovatorSettlementEndorser':
    '哪个机构出具了你的 Innovator Founder 定居背书信？',
  'episodes.innovatorSettlementEndorserHint':
    '如果是 Legacy Endorsing Body，请与支持你上次获批许可的机构比较（INNF 17.5）。',
  'episodes.innovatorEndorser.NON_LEGACY': '一般 Endorsing Body',
  'episodes.innovatorEndorser.LEGACY_SAME': '同一家 Legacy Endorsing Body',
  'episodes.innovatorEndorser.LEGACY_DIFFERENT': '另一家 Legacy Endorsing Body',
  'episodes.innovatorCriteria.INVESTMENT':
    '至少 £50,000 投入业务并已用于推进业务（INNF 17.1(f)(i)）',
  'episodes.innovatorCriteria.CUSTOMERS':
    '最近 3 年客户数至少翻倍，且高于同类英国企业的平均客户数（INNF 17.1(f)(ii)）',
  'episodes.innovatorCriteria.RESEARCH_AND_IP':
    '有显著研发活动并已在英国申请知识产权保护（INNF 17.1(f)(iii)）',
  'episodes.innovatorCriteria.REVENUE':
    '最近一个完整会计年度年总营收至少 £1,000,000（INNF 17.1(f)(iv)）',
  'episodes.innovatorCriteria.EXPORT_REVENUE':
    '最近一个完整会计年度年总营收至少 £500,000，其中至少 £100,000 来自出口（INNF 17.1(f)(v)）',
  'episodes.innovatorCriteria.JOBS':
    '为 settled workers 创造至少 10 个全职等效岗位（INNF 17.1(f)(vi)）',
  'episodes.innovatorCriteria.JOBS_WITH_SALARY':
    '为 settled workers 创造至少 5 个全职等效岗位，每个岗位平均年薪（税前、不含津贴）至少 £25,000（INNF 17.1(f)(vii)）',
  'episodes.privateLifeRoute': 'Appendix Private Life 许可依据',
  'episodes.privateLifeRoute.CHILD':
    '作为儿童获批（未满 18 岁、在英国连续居住至少 7 年；PL 3.1 / 10.1）',
  'episodes.privateLifeRoute.YOUNG_ADULT':
    '18–24 岁、未满 18 岁入境，且一生中至少一半时间连续居住在英国（PL 4.1）',
  'episodes.privateLifeRoute.ADULT':
    '其他（申请时已满 18 岁：在英国连续居住超过 20 年，或若被要求离开英国，在须前往生活的国家融入有非常重大的障碍；PL 5.1）',
  'benefits.protectionStatusRevoked':
    '我的保护身份已被撤销或我已放弃（STP 4.1）',
  'benefits.asylumSupportRepayment': '是否需要偿还 asylum support 费用？',
  'episodes.hint': '逐段填写获批的签证有效期。列表为空表示没有签证历史。',
  'episodes.item': '签证片段',
  'episodes.add': '添加签证片段',
  'studentFunds.intro': '可选填本段 Student 居留记录对应的申请资金证明。',
  'studentFunds.appliedOn': 'Student 申请递交日',
  'studentFunds.filingDateHint':
    '更改递交日后，请按新的递交日（{date}）适用的汇率重新换算外币金额。已填金额会保留，请核对后更新。',
  'studentFunds.applicationKind': '本段 Student 许可通过哪种方式申请？',
  'studentFunds.entry-clearance': '从英国境外递交（entry clearance）',
  'studentFunds.permission-to-stay': '从英国境内递交（permission to stay）',
  'studentFunds.sabbatical': '以 Student Union Sabbatical Officer 身份申请',
  'studentFunds.residenceFrom': '持许可在英国居住的起始日',
  'studentFunds.residenceHint':
    '填写截至递交日这段持有效许可在英国居住的起始日。曾长期离境或许可有空档时，请核对 Home Office 指引。',
  'studentFunds.studyType': '就读地点或类型',
  'studentFunds.studyTypeHint':
    '课程跨多个地点时，只有超过一半的课程在 City of London 或 Home Office 指引所列的 Greater London 行政区内进行，才选择伦敦。以实际就读地点为准。',
  'studentFunds.differentialEvidenceHint':
    '若适用 Appendix Student ST 22.1 的差异化举证，仍须满足资金要求。递交时通常可免附证明，Home Office 之后仍可要求提供。',
  'studentFunds.london': '在伦敦就读',
  'studentFunds.outside-london': '在伦敦以外就读',
  'studentFunds.boarding': '寄宿制私立学校，生活费已含在寄宿费内',
  'studentFunds.courseMonths': '课程长度（月）',
  'studentFunds.courseHint':
    '按 CAS 所列课程长度填写，不足一个月的部分按一个月计。',
  'studentFunds.monthsError': '请输入大于零的课程长度。',
  'studentFunds.outstandingFees': '未付费用（英镑）',
  'studentFunds.feesHint':
    '按 CAS 与担保人收据填写第一学年的未付学费，较短课程填全程未付学费。',
  'studentFunds.boardingFeesHint':
    '按 CAS 与担保人收据填写一个学年尚未支付的学费及寄宿费，先扣除已冲抵这些费用的付款。',
  'studentFunds.accommodationDeposit': '合资格住宿订金（英镑）',
  'studentFunds.depositHint':
    '按 CAS 或担保人收据填写直接付给学生担保人的住宿订金，住宿须由担保人安排。订金只冲减生活费。没有填 0。',
  'studentFunds.cash': '证据期间的最低可用余额（英镑）',
  'studentFunds.cashHint':
    '填写符合 Appendix Finance、可立即支取的资金。外币按申请递交日适用的汇率换算。不使用账户资金填 0。',
  'studentFunds.shareEvidenceHint':
    '分享链接只包含原情景显示的答项。打开链接后改期或切换选项，请补填新出现的资料。',
  'studentFunds.cashAmountBasis': '账户余额是英镑原额，还是由外币折算？',
  'studentFunds.cashAmountBasisHint':
    '账户资金如含外币，请确认已采用下方所示递交日适用的汇率。如金额有变，请更新上方余额。',
  'studentFunds.sterling': '账户资金全为英镑',
  'studentFunds.converted': '已按 {date} 适用的汇率折算',
  'studentFunds.unconfirmed': '尚未核对',
  'studentFunds.cashFrom': '证据覆盖的首日，期间余额均达到所填金额',
  'studentFunds.cashThrough': '最新账户证明的截止余额日',
  'studentFunds.cashEvidenceOn': '最新账户证明的文件日期',
  'studentFunds.cashEvidenceHint':
    '填写对账单或银行函上标注的文件日期，余额截止日须来自同一份文件。若旧草稿只填了余额截止日，请补填文件日期。',
  'studentFunds.officialSponsorship': '官方资助覆盖的金额（英镑）',
  'studentFunds.sponsorshipHint':
    '填写 CAS 或资助函确认、用于覆盖此处费用与生活费的合资格金额。没有填 0。',
  'studentFunds.studentLoan': '合资格学生贷款覆盖的金额（英镑）',
  'studentFunds.loanHint':
    '按 Appendix Finance 填写贷款函确认、用于覆盖此处费用与生活费的合资格金额。没有填 0。',
  'studentFunds.loanLetterOn': '学生贷款函日期',
  'episodes.empty': '尚无签证片段。',
  'episodes.route': '签证路线',
  // Under the names in the list: Tier 2 (General) counts as Skilled Worker
  // (SRC-050 §22.1); the others are named in SRC-861 p54. The rules leave out
  // Graduate Entrepreneur (SRC-004 SW 21.2(g), SRC-021 GT 11.3(f)).
  'episodes.olderVisas':
    '以前的签证（Tier 1、Tier 2、Innovator、海外企业代表）或短期英语课程怎么选',
  'episodes.olderVisas.skilledWorker': 'Tier 2 (General)：选“技术工作者”。',
  'episodes.olderVisas.globalTalent':
    'Tier 1 (Exceptional Talent)：选“全球人才”。',
  'episodes.olderVisas.innovatorFounder': 'Innovator：选“创新创始人”。',
  'episodes.olderVisas.tier1':
    'Tier 1 (Entrepreneur、Investor、General)：选“Tier 1（企业家、投资者、普通类）”；Tier 1 (Graduate Entrepreneur) 选“其他”。',
  'episodes.olderVisas.representative':
    'Representative of an Overseas Business：选“海外企业代表”。',
  'episodes.olderVisas.visit':
    '短期学英语的 Short-term Student (English language) 及其前身：选“访问”。长居不计这段时间（LR 11.1(a)），选成“学生”或“其他”，长居的日期会偏早。普通 Student 签证的短期课程仍选“学生”。',
  'episodes.from': '有效期开始',
  'episodes.to': '有效期结束',
  'episodes.role': '申请人身份',
  'episodes.gap':
    '签证片段 {previous} 到 {end} 为止，与这一段之间空了 {days} 天，年限可能要从这一段重新算。如果这一段的申请是在原来的许可到期前、在英国境内递交的，从到期到这一段开始一直在等决定（包括及时申请的行政复核）、没有撤回，人也没有离开英国，原来的许可就一直有效（Immigration Act 1971 s 3C），请把签证片段 {previous} 的“有效期结束”改成 {until}，也就是这一段开始的前一天。其他情况照证件上的日期填。',
  'episodes.takenAsRenewed':
    '这个日期不是你填的：这份答案来自情景实验室（What-if）的比较，那里把这段许可当作已按时续期，写进了一个更晚的日期。原来填的是 {date}。把模拟日期改回 {date} 或更早，或者在它后面另加一段许可，都会恢复原来的日期。',
  'episodes.roleHint':
    '看这段许可是不是以另一人的 dependant（随行家属）身份获批的：是就选“随行家属”，例如工签、全球人才持有人的伴侣或子女，不论是否与对方同时获批；不是就选“主申请人”，例如工签本人，或以英国公民、定居者伴侣身份持家庭签证的人。',
  'episodes.MAIN': '主申请人',
  'episodes.DEPENDANT': '随行家属（Dependant）',
  'episodes.soc': 'SOC 2020 岗位代码（可选）',
  'episodes.salary': '受担保年薪（GBP，可选）',
  'episodes.settlementSalaryHint':
    '如果你正处于 SW 24.4(b) 规定的休假中，或在定居递交前一个月内从该类休假复工，请填写担保方确认的复工薪资。',
  'absences.hint':
    '填写离开英国的起止日期。没有缺席可直接继续；已有记录可删除。',
  'absences.item': '缺席区间',
  'absences.add': '添加缺席区间',
  'absences.empty': '尚无缺席区间。',
  'absences.from': '离境日期',
  'absences.to': '返回日期',
  'income.hint':
    '列出模拟日期之前已结束的 7 个英国 tax year。留空表示未知，0 表示没有收入；金额单位为 GBP。',
  'income.taxYearHint':
    '英国 tax year 从 4 月 6 日至次年 4 月 5 日。最后一步修改模拟日期后，年份会同步更新。',
  'income.simulationDate':
    '按模拟日期 {date} 列出年份；模拟日期在最后一步修改。',
  'income.assumed':
    '这份答案来自情景实验室（What-if）的比较：有的 tax year 没有填，当作收入不变，已在那一年旁边写明。改动任何一年的收入，都会取消这个假设。',
  'income.assumedYear': '比较时当作与 {year} 相同（£{amount}），不是你填的。',
  'income.copyAbove': '与 {year} 相同',
  'income.earlier': '更早的 tax year（选填）',
  'income.earlierHint':
    'Protection Work and Study 的持续贡献看整个合格期：需要 {years} 个 tax year 的个人年收入达到 £{amount}。所以除了上面的 7 个 tax year，也列出更早的。这些可以不填；没有填的年度可能影响结论时，这项要求按待确认算。',
  'income.earnings': '个人年收入',
  'income.partner': '伴侣年收入（可选）',
  'income.partnerHint': '伴侣收入留空表示不依赖伴侣收入。',
  'income.cashSavings': '现金储蓄（本人与伴侣合计，£）',
  'income.cashSavingsHint':
    '收入不足时可用储蓄补足：至少 £{base} 加收入缺口（E-LTRP.3.1(b)；定居申请按 E-ILRP.1.3(1A) 不乘 2.5）；填 0 表示没有储蓄。',
  'benefits.partnerSpecifiedBenefit':
    "我的伴侣领取 E-LTRP.3.3(a) 列明的福利（如 Carer's Allowance、Personal Independence Payment、Disability Living Allowance、Attendance Allowance 等）",
  'benefits.maintenance.title': '充分供养与住宿',
  'benefits.maintenance.intro':
    '请填写递交时的财务和住宿资料，以及决定日用于比较 Income Support 的家庭情况。不确定的项目可留空。',
  'benefits.maintenance.applicationDate': '本组答复对应的递交日为 {date}。',
  'benefits.maintenance.proposedDate': '新答复将用于 {date} 递交的申请。',
  'benefits.maintenance.reviewDate':
    '已保存的答复对应 {date}。请核对金额和决定日，并为新的递交日重新确认材料和住宿。',
  'benefits.maintenance.principal': '主申请人',
  'benefits.maintenance.decisionDate': '实际或拟定决定日',
  'benefits.maintenance.decisionBeforeApplication': '决定日不能早于递交日。',
  'benefits.maintenance.adultCouple':
    '比较家庭是否由两名年满 {age} 岁的伴侣组成，且除符合条件的受抚养子女外没有其他 dependants？',
  'benefits.maintenance.dependentChildren':
    'Income Support 比较中可计的受抚养子女数',
  'benefits.maintenance.childrenHint':
    '按 Income Support 的受抚养子女口径计数，子女国籍不影响此项。没有该项时填 0。',
  'benefits.maintenance.premiums': '同等家庭适用的 Income Support premiums',
  'benefits.maintenance.premiumsHint':
    '请填入满足资格条件的家庭、养老金、残障及照顾者 premiums。计算已按 Income Support Regulations 附表 2 第 5–6 段处理叠加，无需自行判断：不能同时适用的只计金额较高的一项，其余照常相加。第 6(2) 段是否涵盖子女的 enhanced disability premium 仍待确认（PD-640）。',
  'benefits.maintenance.premiumsConfirmed':
    '是否已经填入全部适用的 premiums，或确认没有适用项？',
  'benefits.maintenance.premium.family': 'Family premium 项数',
  'benefits.maintenance.premium.pensioner': 'Pensioner premium 项数',
  'benefits.maintenance.premium.disability': '伴侣 disability premium 项数',
  'benefits.maintenance.premium.enhancedDisability':
    '伴侣 enhanced disability premium 项数',
  'benefits.maintenance.premium.severeDisabilityLower':
    '伴侣 severe disability premium 低档项数',
  'benefits.maintenance.premium.severeDisabilityHigher':
    '伴侣 severe disability premium 高档项数',
  'benefits.maintenance.premium.disabledChild':
    '适用 disabled child premium 的子女数',
  'benefits.maintenance.premium.enhancedDisabledChild':
    '适用 enhanced disabled child premium 的子女数',
  'benefits.maintenance.premium.carer': '适用 carer premium 的照顾者人数',
  'benefits.maintenance.weeklyNetIncome': '当期可计每周净收入（£）',
  'benefits.maintenance.weeklyNetIncomeHint':
    '填有证据的税后及扣除 National Insurance 后净收入。浮动收入按周平均，仅纳入有权且已实领的福利。申请人工作收入仅在其身处英国且有工作许可时计入。第三方资助一般不计。Appendix FM-SE 第 1(b) 段允许计入有凭证的前伴侣给付（包括合规的子女抚养费）、与本科或研究生学习或研究相关的生活补助或津贴，以及仍与申请人在英国同住、按 Appendix FM 继续计入财务要求的已成年的受抚养子女收入。已获授但尚未开始支付的合规学习补助或津贴，可按 Appendix FM-SE 第 10(g) 和 20(f) 段，将年度金额视为在递交前 {lookbackMonths} 个月内已收到。发放方须证明年度金额、在递交后 {startMonths} 个月内开始支付，并从递交日或开始支付之日起至少支付 {minPaymentMonths} 个月或一个完整学年。若已开始支付，按 Appendix FM-SE 第 10(g)(ii) 段提供递交前 {lookbackMonths} 个月内已收款期间的个人银行流水，证明款项已存入收款人账户。学生贷款不计。符合条件的现金赠与填入合规储蓄。周等值向下舍入至便士。',
  'benefits.maintenance.cashSavings': '可计为供养资金的合规现金储蓄（£）',
  'benefits.maintenance.cashSavingsHint':
    '按 Appendix FM-SE 第 11 和 11A 段取有凭证的合规金额。不依赖储蓄时填 0。',
  'benefits.maintenance.weeklyHousing': '每周租金或按揭成本（£）',
  'benefits.maintenance.weeklyHousingHint':
    '按有凭证的住房成本填周等值并向下舍入至便士。没有该项时填 0。',
  'benefits.maintenance.weeklyCouncilTax': '每周 Council Tax（£）',
  'benefits.maintenance.weeklyCouncilTaxHint':
    '按有凭证的应缴额填周等值并向下舍入至便士。无需缴纳填 0。',
  'benefits.maintenance.evidence':
    '能否提供本次申请采用充分供养口径所需的指定福利和财务证据？',
  'benefits.maintenance.evidenceHint':
    '核对载明当前金额的官方福利证明、申请前 {months} 个月内显示入账的银行账单，以及收入、储蓄和住房成本所需的证据。确认无法满足证据要求时选「否」。',
  'benefits.maintenance.accommodation': '能否证明住宿满足要求？',
  'benefits.maintenance.accommodationHint':
    '家庭须合法拥有或居住，享有所需空间的专用权，并能在不依赖 public funds 的情况下获得合规住宿。住房须满足拥挤及公共卫生规定。仍待核对是否合规或是否有例外时可留空。',
  'benefits.maintenance.moneyError': '请填大于或等于 0 的金额，最多两位小数。',
  'benefits.maintenance.countError': '请填大于或等于 0 的整数。',
  'benefits.maintenance.severeDisabilityError':
    '同一伴侣家庭的 severe disability premium 只能选择低档或高档之一。',
  'benefits.maintenance.premiumOnceError': '同等家庭只能计一次这项 premium。',
  'benefits.maintenance.premiumChildError':
    '这项 premium 按每名符合条件的受抚养子女计一项，不能超过所填的受抚养子女数。',
  'benefits.maintenance.premiumFamilyError':
    'Family premium 须有至少一名符合条件的受抚养子女，且只计一次。没有受抚养子女时填 0。',
  'benefits.maintenance.premiumCarerError':
    'Carer premium 只为申请人和伴侣中符合条件的人各计一项。',
  'benefits.hint':
    '填写领取过的福利或法定支付。public funds 是移民规则列明的一组福利和服务，例如 Universal Credit（统一福利金）、Housing Benefit（住房补贴）、Child Benefit（儿童福利金）、Personal Independence Payment（个人独立生活补贴）。法定支付由雇主按法律发放，例如 Statutory Maternity Pay（法定产假工资）、Statutory Sick Pay（法定病假工资），不算 public funds。改革栏沿用这一范围是模拟假设，最终计入范围和豁免待政府明确（PD-013）。结束日期留空表示仍在领取。',
  'benefits.item': '领取记录',
  'benefits.add': '添加领取记录',
  'benefits.empty': '尚无领取记录。',
  'benefits.type': '福利或支付名称',
  'benefits.publicFunds': '公共资金 · Public funds',
  'benefits.notPublicFunds': '不属于公共资金 · Not public funds',
  'benefits.from': '开始日期',
  'benefits.to': '结束日期（可选）',
  'relationships.hint':
    '填写与此情景有关的伴侣、父母或子女。不需要填写姓名或证件信息。',
  'relationships.item': '家庭关系',
  'relationships.add': '添加家庭关系',
  'relationships.empty': '尚无家庭关系记录。',
  'relationships.type': '与你的关系',
  'relationships.PARTNER': '伴侣',
  'relationships.PARENT': '父母',
  'relationships.CHILD': '子女',
  'relationships.status': '对方身份',
  'relationships.BRITISH_CITIZEN': '英国公民（British citizen）',
  'relationships.SETTLED': '已定居（Settled）',
  'relationships.OTHER': '其他（Other）',
  'english.level': '英语 CEFR 等级或豁免',
  'english.exempt': '豁免',
  'english.life': 'Life in the UK',
  'english.passed': '已通过',
  'english.hint': '不确定是否符合豁免条件时，请选择“未填 / 不确定”。',
  'date.label': '你希望按哪一天的情况模拟？',
  'date.hint':
    '默认为今天，也可选择其他日期。更改日期会更新收入年份，请核对后查看结果。',
  'date.incomeWindow': '当前收入年份',
  'date.reviewIncome': '返回核对收入',
  'error.required': '请填写此项。',
  'error.date': '请填写有效日期。',
  'error.dob': '出生日期不能晚于今天或模拟日期。',
  'error.nationality': '请从名单中选择国家或地区，或输入名单内的三位字母代码。',
  'error.range': '结束日期不能早于开始日期。',
  'error.number': '请输入不小于 0 的有效金额。',
  'error.positive': '请填写大于 0 的数字，不清楚的留空。',
  'error.savings': '请输入不小于 0 的整数储蓄金额，或留空表示未填写。',
  'error.soc': '请输入四位数字的 SOC 2020 岗位代码，或留空。',
  'game.day': '第 {day} 天 / 3',
  'game.morning': '早上好',
  'game.beginDay': '起床，开始今天',
  'game.mailCount': '信箱里有 {count} 封信',
  'game.noFestival': '平常的一天，也有小小的盼头。',
  'game.sunny': '晴',
  'game.cloudy': '多云',
  'game.rain': '雨',
  'game.snow': '雪',
  'game.workday': '工作日',
  'game.weekend': '周末',
  'game.special': '特别的一天',
  'game.fastForward': '快进这一季',
  'game.fastConfirm': '按默认作息过完余下的日子。遇到事件时会停下来。',
  'game.endDay': '今天到此为止',
  'game.sleep': '睡觉',
  'game.sleepConfirm': '回到床边，结束这一天？未读的事件会先送达。',
  'game.confirm': '确认',
  'game.cancel': '再等等',
  'game.daysReview': '这一季的日子',
  'game.bag': '背包',
  'game.friends': '镇民',
  'game.gift': '送礼',
  'game.giftDone': '今天已经送过礼物了',
  'game.emptyBag': '背包里空空的。',
  'game.eat': '吃',
  'game.cook': '做饭',
  'game.kitchen': '厨房',
  'game.kitchenHint': '回到家里的厨房做饭。',
  'game.recipeNeeds': '需要',
  'game.buy': '买',
  'game.quantity': '数量',
  'game.purchased': '已放进背包',
  'game.itemFallback': '物品',
  'game.hours': '营业时间',
  'game.closed': '现在关门了',
  'game.closedLabel': '关门',
  'game.noVisaActions': '眼下这里没有可办的移民手续。',
  'game.tooLate': '来不及在 {time} 关门前做完。',
  'game.tooLateSome':
    '有些事来不及在 {time} 关门前做完，今天只列出还来得及的。',
  'game.openAllDay': '全天开放',
  'game.minutes': '{count} 分钟',
  'game.peopleHere': '在这里的人',
  'game.talk': '聊天',
  'game.finishedTalking': '待会儿见',
  'game.reveal': '显示整句',
  'game.plot': '菜地 {count}',
  'game.plant': '种下',
  'game.water': '浇水',
  'game.watered': '今天浇过水了',
  'game.harvest': '收获',
  'game.growth': '生长 {count} / {days}',
  'game.cropMaturity': '勤浇水，最快 {days} 天成熟。',
  'game.cropMature': '已经熟了，可以收了。',
  'game.cropTimeLeft': '今天过后，本季还剩 {days} 天。',
  'game.cropSeasonWarning': '换季会清掉地里还没收的作物。',
  'game.noSeeds': '背包里没有当季种子，去小店看看吧。',
  'game.rentFirst': '先在菜地小屋租地。',
  'game.fish': '钓鱼',
  'game.cast': '抛竿',
  'game.waitingFish': '看着浮标……',
  'game.bite': '咬钩了！现在收竿！',
  'game.reel': '收竿',
  'game.fishWin': '钓到了！',
  'game.fishMiss': '鱼游走了',
  'game.castingFish': '挥竿，鱼线落入水中……',
  'game.reelingFish': '收紧鱼线，慢慢拉回来……',
  'game.fishEasy': '简易模式（2 秒）',
  'game.fishEasyHint':
    '浮标下沉后，2 秒内按空格 / E 或点按收竿。也可用空格 / E 抛竿。',
  'game.fishFirst': '首次收录！已记入收藏册。',
  'game.fishCollected': '又见面了！可以在收藏册里查看。',
  'game.fishJunk': '池塘的小意外，也一起带上岸吧。',
  'game.fishRetry': '再试一次吧，这次没有消耗游戏时间或物品。',
  'game.kitchenAdd': '放入{item} × {count}',
  'game.kitchenServe': '装盘，开饭',
  'game.kitchenStep': '第 {step} / {total} 步',
  'game.kitchenSkip': '跳过操作，直接做好',
  'game.kitchenRecipes': '返回配方',
  'game.kitchenComment': '亲手做的一份，刚刚好。',
  'game.kitchenNoIngredients':
    '现在凑不齐任何一道菜的食材：蔬菜来自菜地收成，河鲈要去池塘钓。',
  'game.prepare-dumplings': '捏好饺子，下锅煮熟',
  'game.prepare-summer-corn': '翻面，烤出香气',
  'game.prepare-turnip-soup': '慢慢搅拌汤锅',
  'game.prepare-corn-soup': '搅成浓浓的汤',
  'game.prepare-baked-potato': '送进烤箱，烤至松软',
  'game.prepare-salad': '轻轻拌匀',
  'game.prepare-fish-and-potatoes': '翻面，把鱼煎香',
  'game.prepare-strawberry-jam': '搅一搅，熬成酱',
  'game.fishHint': '浮标下沉后，0.6 秒内按空格 / E 或点按收竿。',
  'game.mailbox': '门口信箱',
  'game.readMail': '读下一封信',
  'game.noMail': '今天的信都读完了。',
  'game.desk': '书桌',
  'game.bed': '床',
  'game.exitHome': '走出家门',
  'game.interact': '互动：{name}',
  'game.goHome': '回家',
  'game.muted': '声音关',
  'game.unmuted': '声音开',
  'game.continueFast': '处理完事件后继续快进',
  'game.eventResult': '后来的小事',
  'site.progress': '我的进度',
  'hub.progress': '我的进度：汇总各国保存在此浏览器中的问卷草稿',
  'progress.intro':
    '汇总你在各国问卷里保存的本机草稿：按当前政策重新计算，把各路径的日期按先后排成时间线，政策更新后提示变化。',
  'progress.simulatedOn': '按模拟日期 {date} 计算',
  'progress.viewResultAria': '{country}：查看结果',
  'progress.editAria': '{country}：修改输入',
  'progress.timeline': '时间线',
  'progress.daysLeft': '还有 {days} 天',
  'progress.daysAgo': '已过 {days} 天',
  'progress.today': '今天',
  'progress.noDate': '暂无日期',
  'progress.checksTitle': '余量与待确认',
  'progress.toConfirm': '待确认的条件 {count} 项',
  'progress.note': '备注',
  'progress.noteHint':
    '备注输入后自动保存，只保存在此浏览器中，不会进入分享链接或已保存的情景。',
  'progress.changesTitle': '自上次确认以来的变化',
  'progress.acknowledge': '知道了',
  'progress.change.policy': '{ruleSet}：政策核对日期从 {from} 变为 {to}',
  'progress.change.status': '{pathway}：状态从“{from}”变为“{to}”',
  'progress.change.date': '{pathway}：{label}从 {from} 变为 {to}',
  'progress.change.added': '{pathway}：新出现在结果中',
  'progress.change.removed': '{pathway}：不再出现在结果中',
  'progress.emptyTitle': '还没有已完成的本机草稿',
  'progress.empty':
    '这个页面会汇总你在各国问卷里保存的草稿。完成任一国家的问卷后，草稿保存在此浏览器中，并会显示在这里。',
  'progress.startAria': '{country}：开始模拟',
  'progress.privacyTitle': '这些内容如何保存',
  'progress.privacy':
    '本页所有内容只在此浏览器中计算和保存，不会上传。使用共享设备的其他人可能看到这些内容。清除浏览器数据会删除备注与已确认的摘要。',
} as const;
