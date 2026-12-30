import { caFormEn, caFormZh } from './canada-form';
import { caGameEn, caGameZh } from './canada-game';

export const zhCN = {
  ...caFormZh,
  ...caGameZh,
  'ca.name': '加拿大',
  'hub.ca.code': 'CA',
  'hub.ca.paths': '永居居住义务 · 入籍 · Express Entry · 省提名',
  'hub.ca.desc':
    '核对维持永居与入籍的居住天数、报税、语言和禁止情形，以及 Express Entry、省提名、魁北克甄选、大西洋项目和配偶子女担保的法定条件。查看最早日期、待确认事项与官方依据。',
  'ca.title': '加拿大永居、入籍与移民路径模拟',
  'ca.intro':
    '选择与你有关的路径，逐项核对法定条件，查看最早可满足的日期和还需要确认的事项。',
  'ca.scope':
    '已持有永居的人可核对居住义务、PR card 与旅行证件、普通入籍和未成年人入籍。取得永居可核对 Express Entry 的 FSW、CEC、FST，省提名（安省 Workforce Priority 全流程，其他省只核提名后的联邦阶段），魁北克 PSTQ，大西洋移民项目，以及配偶、伴侣和受抚养子女担保。个案裁量、尚未公布的轮次或费表会列为待确认。',
  'ca.prepare':
    '准备成为永久居民的日期、出入境记录、报税年份和语言成绩。申请永居时，再准备邀请或提名、工作经历、学历评估、资金、体检、警证与家庭成员资料。不确定的项目可以留空。',
  'ca.privacy':
    '问卷在浏览器内计算，草稿与保存的方案留在这台设备。分享链接包含所填资料，拿到链接的人可以还原问卷。',
  'ca.goal.CA-RESIDENCY': '维持永久居民身份（居住义务、PR card、旅行证件）',
  'ca.goal.CA-CITIZENSHIP': '普通入籍（s.5(1)）',
  'ca.goal.CA-CIT-MINOR-52': '未成年人入籍（s.5(2)）',
  'ca.goal.CA-EE-FSW': 'Express Entry：联邦技术工人（FSW）',
  'ca.goal.CA-EE-CEC': 'Express Entry：加拿大经验类（CEC）',
  'ca.goal.CA-EE-FST': 'Express Entry：联邦技工（FST）',
  'ca.goal.CA-PNP': '省提名（PNP）',
  'ca.goal.CA-QC-PSTQ': '魁北克技术移民甄选（PSTQ）',
  'ca.goal.CA-AIP': '大西洋移民项目（AIP）',
  'ca.goal.CA-FAMILY': '配偶、伴侣及受抚养子女担保',
  'ca.form.goals': '要核对哪些路径？',
  'ca.form.goalsResidence': '已是永久居民',
  'ca.form.goalsInitial': '申请永久居民',
  'ca.form.simulationDateHint':
    '按这一天判断，默认今天。入籍按下文填写的签署日核对，未填时按这一天。',
  'ca.form.optional': '不确定或还没有的项目可以留空，结果会把它列为待确认。',
  'ca.form.optionalGroup': '填了这一组的任一项时，标 * 的项目必填。',
  'ca.form.tripsHint':
    '每次离开加拿大填一行，计划中的出行也可以填。没有出境时请点“确认没有记录”，否则居住天数无法计算。',
  'ca.form.periodsHint':
    '在加拿大以访客、学生、工作者或受保护人身份合法停留的期间，每段一行。没有身份或等待难民申请决定的时间不要填。',
  'ca.form.citizenshipDaysHint':
    '“依法不计入的期间”填签署日（未填时按模拟日期）前 {citizenshipWindowYears} 年内在加拿大服刑、假释或缓刑的日子，首尾两天都包括（Citizenship Act s.21）；更早的不用填。另有两种情形也不用填：附条件释放（conditional discharge）的缓刑已顺利完成，期间没有被控违反缓刑令；按 Youth Criminal Justice Act 或以前的 Young Offenders Act 判的少年刑已顺利完成。哪一栏没有可填的，就在那一栏点“确认没有记录”，否则居住天数无法计算。',
  'ca.form.taxYearsHint':
    '按签署日（未填时按模拟日期）之前的计算期间列出日历年；签署日不是 1 月 1 日时也列出签署当年。未列出的年份不影响结果。',
  'ca.form.equityShareHint':
    '持股比例按百分数填写。门槛为三分之一，百分数写不出恰好三分之一，持股恰为三分之一时请填 {percent}。',
  'ca.form.canadianAssetsHint':
    '活期账户的钱、公司名下的资产、首饰和艺术品不能算。储蓄账户的余额要大致稳定满 {savingsStableYears} 年才算；房产填扣掉贷款后的净值。',
  'ca.form.tupleHint': '请填写全部数值，或全部留空。',
  'ca.form.add': '添加',
  'ca.form.remove': '删除',
  'ca.form.noRecords': '确认没有记录',
  'ca.form.resetRecords': '撤销“没有记录”',
  'ca.form.emptyConfirmed': '已确认没有记录。',
  'ca.form.applies': '适用，填写详情',
  'ca.form.notApplicable': '不适用',
  'ca.form.score': '第 {n} 项',
  'ca.form.weekday0': '周日',
  'ca.form.weekday1': '周一',
  'ca.form.weekday2': '周二',
  'ca.form.weekday3': '周三',
  'ca.form.weekday4': '周四',
  'ca.form.weekday5': '周五',
  'ca.form.weekday6': '周六',
  'ca.error.date': '请填写有效日期。',
  'ca.error.required': '请填写这一项。',
  'ca.error.number': '请填写有效的非负数值。',
  'ca.error.integer': '请填写整数。',
  'ca.error.range': '数值超出允许范围。',
  'ca.error.order': '这个日期不能早于开始的日期。',
  'ca.error.goals': '请至少选择一条路径。',
  'ca.whatif.dateHint': '入籍按问卷中的签署日核对；没有签署日时按这个日期。',
  'ca.whatif.trip': '再加一次出境',
  'ca.whatif.tripFrom': '离开加拿大的日期',
  'ca.whatif.tripTo': '回到加拿大的日期',
  'ca.whatif.citizenshipLevel': '入籍语言：听、说等级（CLB/NCLC）',
  'ca.whatif.citizenshipTest': '公民考试结果',
  'ca.whatif.eeLanguage': 'Express Entry 第一官方语言：四项等级（CLB/NCLC）',
  'ca.whatif.crs': '该轮 IRCC 确认的 CRS 分数',
  'ca.whatif.eeFunds': 'Express Entry 申请时可用安家资金（CAD）',
  'ca.whatif.aipFunds': '大西洋项目申请时可用安家资金（CAD）',
  'ca.whatif.qcFunds': '魁北克可用资金（CAD）',
  'ca.whatif.qcFrench': '魁北克本人法语：四项等级',
  'ca.whatif.income': '担保人合资格的 NOA 收入（CAD）',
  'ca.whatif.invalidDates':
    '请填写有效日期；回到加拿大的日期不能早于离开的日期。',
  'ca.whatif.invalidNumber': '请填写有效的非负数值。',
  'ca.whatif.tripNeedsRecord':
    '问卷还没有出境记录。只加一趟不能代表完整行程，请先在问卷里填写出境记录，或确认没有记录。',
  'ca.whatif.qcFrenchOrderDocument':
    '法语证明采用职业公会文件，这类证明不看法语分数，这里不能比较。',
  'ca.whatif.qcFrenchDiploma':
    '有效的认可全法语中学文凭按 MII 程序指南视为各项 {level} 级。',
  'ca.whatif.qcFrenchDiplomaPending':
    '官方档案尚未证实此日期适用的认可全法语中学文凭等级。',
  'ca.whatif.crsNeedsRound':
    '问卷还没有填写邀请轮次。请先在问卷的 Express Entry 步骤填写轮次日期，再比较 CRS 分数。',
  'ca.result.earliest': '预计满足条件的日期',
  'ca.policy.title': '加拿大现行法律',
  'ca.policy.pageTitle': '加拿大政策依据',
  'ca.policy.familySize': '家庭人数',
  'ca.policy.amount': '金额（CAD）',
  'ca.policy.workYears': '工作年数',
  'ca.policy.points': '分数',
  'ca.policy.children': '儿童 {n} 人',
  'ca.policy.extraChild': '每增加 1 名儿童',
  'ca.policy.minorChildren': '随行未成年子女人数',
  'ca.policy.intakeOpens': '开始收件',
  'ca.policy.lettersThrough': '本档信件截止',
  'ca.policy.filingYear': '递交年份',
  'ca.policy.firstPerson': '第一人（CAD）',
  'ca.policy.otherPerson': '其余每人（CAD）',
  'ca.policy.quebecChange': '魁省移民费用与财力数额上调',
  'ca.policy.quebecSummary':
    '自该日起递交的申请按新数额。费用：技术移民甄选申请人 CAD {applicant}，随行每人 CAD {member}；家庭担保承诺第一人 CAD {firstSponsored}，其余每人 CAD {otherSponsored}。技术移民三个月的自足资金：单人 CAD {single}（原 {singleBefore}），与随行配偶或伴侣两人 CAD {couple}（原 {coupleBefore}）。须证明收入的家庭担保人：一人家庭的基本年收入 CAD {income}（原 {incomeBefore}），被担保的人另外加算。',
  'ca.policy.ontarioChange': '安省用完 {year} 年的省提名名额',
  'ca.policy.ontarioSummary':
    '安省省提名项目（OINP）{year} 年共发出 {nominations} 个提名，全年名额已用完。新申请仍照常接收，已递交的继续审理；还没有获批的，按 {nextYear} 年的名额处理。',
  'ca.policy.feeChange': '联邦永居申请费调整',
  'ca.policy.feeSummary':
    '永居处理费、永久居留权费、担保费和生物识别费按该日起的费表核对，下一次调整日为 {date}。',
  'ca.policy.rightFeeChange': '入籍权利费调整',
  'ca.policy.rightFeeSummary':
    '自该日起，成年人入籍须另缴 CAD {fee} 的入籍权利费。',
  'ca.policy.categoryChange': 'Express Entry 类别轮次职业清单更新',
  'ca.policy.categorySummary':
    '自该日起，类别轮次按新的职业清单核对，包括有加拿大工作经验的研究人员。',
} as const;

export const en: Record<keyof typeof zhCN, string> = {
  ...caFormEn,
  ...caGameEn,
  'ca.name': 'Canada',
  'hub.ca.code': 'CA',
  'hub.ca.paths':
    'PR residency obligation · Citizenship · Express Entry · Provincial nomination',
  'hub.ca.desc':
    'Check days in Canada, tax filing, language and prohibitions for keeping PR and for citizenship, and the legal requirements for Express Entry, provincial nomination, Québec selection, the Atlantic program and spouse or child sponsorship. See the earliest dates, what still needs confirming and the official sources.',
  'ca.title':
    'Permanent residence, citizenship and immigration routes in Canada',
  'ca.intro':
    'Choose the routes relevant to you, check each legal requirement, and see the earliest date it can be met and what still needs confirming.',
  'ca.scope':
    'If you already hold PR, check the residency obligation, the PR card and travel document, and citizenship for adults and minors. To get PR, check the Express Entry FSW, CEC and FST programs, provincial nomination (the full Ontario Workforce Priority process; for other provinces only the federal stage after nomination), Québec PSTQ, the Atlantic Immigration Program, and sponsorship of a spouse, partner or dependent child. Individual discretion, unpublished rounds and fee tables are listed as to be confirmed.',
  'ca.prepare':
    'Have your PR date, travel record, tax years and language results ready. To get PR you will also need your invitation or nomination, work history, credential assessment, funds, medical exam, police certificates and family details. You can leave anything you are unsure of blank.',
  'ca.privacy':
    'Calculations run in your browser. Drafts and saved scenarios stay on this device. Anyone with a share link can read the answers it contains.',
  'ca.goal.CA-RESIDENCY':
    'Keeping PR status (residency obligation, PR card, travel document)',
  'ca.goal.CA-CITIZENSHIP': 'Citizenship grant under s.5(1)',
  'ca.goal.CA-CIT-MINOR-52': 'Minor citizenship grant under s.5(2)',
  'ca.goal.CA-EE-FSW': 'Express Entry: Federal Skilled Worker (FSW)',
  'ca.goal.CA-EE-CEC': 'Express Entry: Canadian Experience Class (CEC)',
  'ca.goal.CA-EE-FST': 'Express Entry: Federal Skilled Trades (FST)',
  'ca.goal.CA-PNP': 'Provincial Nominee Program (PNP)',
  'ca.goal.CA-QC-PSTQ': 'Québec Skilled Worker Selection Program (PSTQ)',
  'ca.goal.CA-AIP': 'Atlantic Immigration Program (AIP)',
  'ca.goal.CA-FAMILY': 'Spouse, partner and dependent child sponsorship',
  'ca.form.goals': 'Which routes do you want to check?',
  'ca.form.goalsResidence': 'Already a permanent resident',
  'ca.form.goalsInitial': 'Applying for permanent residence',
  'ca.form.simulationDateHint':
    'Results are worked out for this date, which starts as today. Citizenship uses the signing date you enter later, or this date if you leave it blank.',
  'ca.form.optional':
    'Leave anything you are unsure of or do not have yet blank. The result lists it as to be confirmed.',
  'ca.form.optionalGroup':
    'If you fill in any item in this group, the items marked * are required.',
  'ca.form.tripsHint':
    'Add a row for each time you left Canada, including planned trips. If you have not left Canada, select “Confirm there are none”, otherwise your days cannot be counted.',
  'ca.form.periodsHint':
    'Add a row for each period you were in Canada lawfully as a visitor, student, worker or protected person. Do not include time without status or waiting on a refugee claim.',
  'ca.form.citizenshipDaysHint':
    'Under “Periods that do not count by law”, enter the time in the {citizenshipWindowYears} years before the signing date (or the simulation date if none) when you were serving a term of imprisonment, on parole or on probation in Canada, first and last day included (Citizenship Act s.21). Leave out anything earlier, and two other kinds: probation under a conditional discharge that you completed without being charged with breaking it, and a youth sentence under the Youth Criminal Justice Act or the earlier Young Offenders Act that you completed. For each list with nothing to enter, select “Confirm there are none”, otherwise your days cannot be counted.',
  'ca.form.taxYearsHint':
    'Calendar years in the period before the signing date (or the simulation date if none), including the signing year unless you sign on 1 January. Years not listed do not affect the result.',
  'ca.form.equityShareHint':
    'Enter the equity share as a percentage. The threshold is one third, which a percentage cannot state exactly, so for a share of exactly one third enter {percent}.',
  'ca.form.canadianAssetsHint':
    'Do not count money in a chequing account, assets owned by a company, jewellery or art. A savings account counts only if its balance has been reasonably stable for {savingsStableYears} years; enter property at its net value, after any mortgage.',
  'ca.form.tupleHint': 'Fill in every value, or leave them all blank.',
  'ca.form.add': 'Add',
  'ca.form.remove': 'Remove',
  'ca.form.noRecords': 'Confirm there are none',
  'ca.form.resetRecords': 'Undo “none”',
  'ca.form.emptyConfirmed': 'Confirmed: none.',
  'ca.form.applies': 'Applies, enter details',
  'ca.form.notApplicable': 'Does not apply',
  'ca.form.score': 'Skill {n}',
  'ca.form.weekday0': 'Sunday',
  'ca.form.weekday1': 'Monday',
  'ca.form.weekday2': 'Tuesday',
  'ca.form.weekday3': 'Wednesday',
  'ca.form.weekday4': 'Thursday',
  'ca.form.weekday5': 'Friday',
  'ca.form.weekday6': 'Saturday',
  'ca.error.date': 'Enter a valid date.',
  'ca.error.required': 'Answer this question.',
  'ca.error.number': 'Enter a valid number of zero or more.',
  'ca.error.integer': 'Enter a whole number.',
  'ca.error.range': 'This number is outside the allowed range.',
  'ca.error.order': 'This date cannot be before the start date.',
  'ca.error.goals': 'Choose at least one route.',
  'ca.whatif.dateHint':
    'Citizenship uses the signing date from the questionnaire, or this date if there is none.',
  'ca.whatif.trip': 'Add another trip',
  'ca.whatif.tripFrom': 'Date you leave Canada',
  'ca.whatif.tripTo': 'Date you come back to Canada',
  'ca.whatif.citizenshipLevel':
    'Citizenship language: listening and speaking level (CLB/NCLC)',
  'ca.whatif.citizenshipTest': 'Citizenship test result',
  'ca.whatif.eeLanguage':
    'Express Entry first official language: level in all four skills (CLB/NCLC)',
  'ca.whatif.crs': 'CRS score confirmed by IRCC for the round',
  'ca.whatif.eeFunds': 'Express Entry settlement funds when you apply (CAD)',
  'ca.whatif.aipFunds':
    'Atlantic program settlement funds when you apply (CAD)',
  'ca.whatif.qcFunds': 'Funds available for Québec (CAD)',
  'ca.whatif.qcFrench': 'Your French for Québec: level in all four skills',
  'ca.whatif.income': "Sponsor's eligible NOA income (CAD)",
  'ca.whatif.invalidDates':
    'Enter valid dates. The date you come back cannot be before the date you leave.',
  'ca.whatif.invalidNumber': 'Enter a valid number of zero or more.',
  'ca.whatif.tripNeedsRecord':
    'Your answers have no travel record yet. One extra trip cannot stand for your full history, so first add your trips in the questionnaire or confirm you have none.',
  'ca.whatif.qcFrenchOrderDocument':
    'The French evidence is a professional order document, which has no scores to compare here.',
  'ca.whatif.qcFrenchDiploma':
    'A valid, accepted secondary diploma completed entirely in French counts as level {level} in every skill under the MII procedures guide.',
  'ca.whatif.qcFrenchDiplomaPending':
    'Official records do not establish the level for an accepted French-language secondary diploma on this date.',
  'ca.whatif.crsNeedsRound':
    'Your answers have no invitation round yet. Add the round date in the Express Entry step of the questionnaire before comparing CRS scores.',
  'ca.result.earliest': 'Projected date the requirements are met',
  'ca.policy.title': 'Current Canadian law',
  'ca.policy.pageTitle': 'Policy basis for Canada',
  'ca.policy.familySize': 'Family size',
  'ca.policy.amount': 'Amount (CAD)',
  'ca.policy.workYears': 'Years of work',
  'ca.policy.points': 'Points',
  'ca.policy.children': 'Children: {n}',
  'ca.policy.extraChild': 'Each additional child',
  'ca.policy.minorChildren': 'Accompanying minor children',
  'ca.policy.intakeOpens': 'Intake opens',
  'ca.policy.lettersThrough': 'Letter cutoff',
  'ca.policy.filingYear': 'Filing year',
  'ca.policy.firstPerson': 'First person (CAD)',
  'ca.policy.otherPerson': 'Each other person (CAD)',
  'ca.policy.quebecChange':
    'Québec immigration fees and financial requirements go up',
  'ca.policy.quebecSummary':
    'Applications filed from this date use the new amounts. Fees: CAD {applicant} for the skilled selection applicant and CAD {member} for each accompanying person; CAD {firstSponsored} for the first person in a family sponsorship undertaking and CAD {otherSponsored} for each other person. Three months of self-sufficiency funds for skilled workers: CAD {single} for one adult (was {singleBefore}), or CAD {couple} with an accompanying spouse or partner (was {coupleBefore}). Family sponsors who must prove their income need a base of CAD {income} a year for a household of one (was {incomeBefore}), plus an amount for the people they sponsor.',
  'ca.policy.ontarioChange':
    'Ontario has used its {year} nomination allocation',
  'ca.policy.ontarioSummary':
    'The Ontario Immigrant Nominee Program (OINP) has issued {nominations} nominations in {year}, its full allocation for the year. It still accepts new applications and keeps processing existing ones. Those not yet approved will be considered under the {nextYear} allocation.',
  'ca.policy.feeChange': 'Federal permanent residence fees adjusted',
  'ca.policy.feeSummary':
    'Processing, right of permanent residence, sponsorship and biometrics fees are checked against the schedule from this date. The next adjustment is on {date}.',
  'ca.policy.rightFeeChange': 'Right of citizenship fee adjusted',
  'ca.policy.rightFeeSummary':
    'From this date, adults applying for citizenship also pay a right of citizenship fee of CAD {fee}.',
  'ca.policy.categoryChange': 'Express Entry category occupation lists updated',
  'ca.policy.categorySummary':
    'From this date, category rounds use the new occupation lists, including researchers with Canadian work experience.',
};
