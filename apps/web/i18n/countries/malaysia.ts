import { myFormEn, myFormZh } from './malaysia-form';
import { myGameEn, myGameZh } from './malaysia-game';

export const myZh = {
  ...myFormZh,
  ...myGameZh,
  'my.name': '马来西亚',
  'hub.my.code': 'MY',
  'hub.my.paths': '永久居留 · 公民身份 · Residence Pass · MM2H',
  'hub.my.desc':
    '逐项核对永久居留（Permit Masuk）、归化与登记为公民、Residence Pass 以及 MM2H、RP-T、DE Rantau、就业准证等长期准证的条件，查看年限推算、待确认事项与官方依据。',
  'my.title': '马来西亚永久居留、公民身份与长期准证模拟',
  'my.intro':
    '选择与你有关的路径，逐项核对条件，查看年限条件何时满足，以及还需要补充哪些资料或等待主管机关的决定。',
  'my.scope':
    '永久居留涵盖公民之妻、公民之夫、公民的子女、完全外国人与回国专家计划家属五类；公民身份按尚未修正的联邦宪法涵盖归化、公民之妻登记与公民子女登记；长期准证涵盖 Residence Pass、公民配偶长期社交访问准证、MM2H、RP-T、PVIP、DE Rantau 与就业准证。永久居留与公民身份都由主管机关裁量批准，结果只说明门槛是否满足。沙巴、砂拉越的州政策不在范围内。',
  'my.prepare':
    '准备在马来西亚持有过的各段准证与出入境日期，以及与所选路径有关的资料，例如结婚证与登记情况、MyPR 上的签发日、担保人与推荐人、收入或存款证明、薪资与工作经历。移民或刑事记录只需选择有无，不要填写细节。',
  'my.privacy':
    '问卷在浏览器内计算，草稿与保存的方案留在这台设备。分享链接包含所填资料，拿到链接的人可以还原问卷。',

  'my.result.metOn': '满足所评估条件的申请日',
  'my.result.timeMetSince': '按已录入资料，年限条件自 {date} 起满足。',
  'my.result.finishQuestionnaire':
    '请返回问卷，完成所选路径的必填项目后再查看结果。',
  'my.result.notice':
    '一般按模拟日期（视为递交日）核对。第二栏对适用 s.12(2) 的在审申请以原递交日核对申请日条件，并省略未来达标日期。其余情况下，年限条件已满足时，永久居留之妻、之夫、子女与完全外国人类、REP 配偶、Residence Pass 第 3、4 类与 RP-T 的“仅按时间条件推算的日期”是当前连续满足的起点；REP 子女、Residence Pass 第 5 类（前公民）、归化、公民之妻登记与公民子女登记显示的是模拟日期本身。尚未满足时，这个日期是最早满足的日期。永久居留与公民身份即使门槛全部满足，仍由主管机关裁量批准。',

  'my.result.amendmentNotice':
    '第二栏不是现行法律：它按 Constitution (Amendment) Act 2025 [Act A1752] 修正后的条文评估。这部宪法修正案已经刊宪，但尚未生效，生效日未定；本栏假设它在模拟日期已生效，且各条同日生效（修正案允许各条分别指定生效日）。在本工具评估的路径中，修正案只改变归化与登记为公民的条件，其他路径与现行规则一栏相同。s.12(2) 仅保留生效日前已递交且届时仍在审理的申请，因此模拟日当天或之后递交的按新申请评估。s.12(1) 是否适用于生效前出生者此后提出的申请，原文未写明，两种读法结论不同的条件显示为待确认。',

  'my.whatif.passDatePassed':
    '所选日期晚于问卷里最后一段准证的到期日（{date}）。',
  'my.whatif.date': '模拟日期（递交日）',
  'my.whatif.dateHint':
    '年龄、准证、居住与护照效期按新日期重新计算；已纳税年数、工作经验年数和每年在马天数按问卷所填数值，不随日期推进。',
  'my.whatif.noTrips': '假设没有出境记录',
  'my.whatif.prSince': '假设 MyPR 签发日',
  'my.whatif.prSinceHint':
    '留空则按问卷所填。填写日期即假设永久居留（MyPR）在该日签发。',
  'my.whatif.salary': '基本月薪（马币）',
  'my.whatif.deRantauIncome': 'DE Rantau 年收入（美元）',
  'my.whatif.mm2hDeposit': 'MM2H 定期存款（美元）',
  'my.whatif.invalid': '按这个假设，问卷有一步答案不再成立，请先修改问卷。',
  'my.whatif.tooEarly':
    '这个模拟日期早于问卷里填的“{question}”（{date}）。请选 {date} 或以后的日期；如果是“{question}”填错了，请回到问卷修改。',

  'my.policy.pageTitle': '马来西亚政策依据',
  'my.policy.title': '马来西亚现行规则',
  'my.policy.amendmentTitle': '宪法修正案生效后（Act A1752）',
  'my.policy.change.employmentPass': '就业准证薪资门槛修订',
  'my.policy.change.employmentPass.summary':
    '此日起递交的就业准证按新的基本月薪分类：第 1 类 RM{category1}、第 2 类 RM{category2}、第 3 类 RM{category3}，其中制造业和制造业相关服务（MRS）公司为 RM{manufacturing}；此前为 RM{oldcategory1}、RM{oldcategory2}、RM{oldcategory3}。GBS（Global Business Services）行业要求母语或接近母语水平的第 3 类岗位，{gbsUntil} 前递交的，经 MDEC 评估核实后仍可按旧门槛审理。',
  'my.policy.change.deRantau': 'DE Rantau 科技类收入门槛提高',
  'my.policy.change.deRantau.summary':
    '科技类申请人的年收入门槛由 USD{before} 提高到 USD{tech}（常见问题第 11 版）。',
  'my.policy.change.mm2hSystem': 'MM2H 改经信息管理系统申请',
  'my.policy.change.mm2hSystem.summary':
    '新申请经 MM2H 系统递交，每宗另收系统处理费 RM{amount}（不含销售与服务税）。',
  'my.policy.change.successionPlan': '就业准证的公司须每年申报接班计划',
  'my.policy.change.successionPlan.summary':
    '自此日起，雇用第 2、3 类（Category II、III）外籍人士的公司每年申报一次接班计划。按公司申报，不随每份准证申请提交；{year} 年全年可交，{quarterYear} 年起在每年第四季度交。它不作为审批的决定因素，但没有按期申报或没有落实的，可能影响申请的评估；其中没有落实的，以后的申请也可能被拒。',
  'my.policy.change.refusedRefund': '就业准证等申请被拒后不再退费',
  'my.policy.change.refusedRefund.summary':
    '经 ESD Online 递交的就业准证、家属准证（Dependant Pass）、长期社交访问准证和专业访问准证申请被拒后，此日起提出的退费请求不再受理，不论原申请何时递交；此前提出的照旧办理。重复付款、选错准证类型等情形仍可个案申请退费。',
  'my.policy.change.amendment': '2025 年宪法修正案刊宪（尚未生效）',
  'my.policy.change.amendment.summary':
    'Act A1752 于 {assent} 御准、此日刊宪，生效日另行公告。生效后归化年龄由 {age} 岁降为 {newAge} 岁，公民之妻登记须有马来语知识；生效前已递交、生效时仍在审理的申请按旧法处理。现行规则一栏仍按现行条文评估。',
  'my.policy.change.amendmentColumn': '结果页新增"宪法修正案生效后"一栏',
  'my.policy.change.amendmentColumn.summary':
    '此日核对法律库，Act A1752 仍未生效。结果页另列一栏，假设修正案在模拟日期已生效：归化与公民子女登记的年龄由 {age} 岁改为 {newAge} 岁，公民之妻登记须有马来语知识，登记后的维持按新条文。生效前已递交、生效时仍在审理的申请按旧法、以原递交日处理。保留条款 s.12(1) 的适用范围与获批后适用哪种条文未写明，两种读法结论或日期不同时为待确认。本栏假设各条同日生效。',

  'my.param.marriageYears': '结婚年数（至少）',
  'my.param.ltsvpMonthsOver': '持公民之妻准证超过（月）',
  'my.param.ltsvpYears': '持公民之夫准证（连续年数）',
  'my.param.maxGapMonths': '中断不超过（月）',
  'my.param.underAge': '未满（岁）',
  'my.param.passMonthsOver': '持合资格准证超过（月）',
  'my.param.passYears': '持合资格准证（连续年数）',
  'my.param.dependantPassMonths': '配偶与子女持准证超过（月）',
  'my.param.childUnderAge': '子女未满（岁）',
  'my.param.approvalValidMonths': '批准信有效（月）',
  'my.param.collectionDays': '领证期限（日）',
  'my.param.wifeMarriageYears': '妻子结婚年数（至少）',
  'my.param.husbandMarriageYears': '丈夫结婚年数（至少）',
  'my.param.passportMonths': '护照剩余效期（月）',
  'my.param.referees': '推荐人人数',
  'my.param.refereeMinAge': '推荐人最低年龄（岁）',
  'my.param.ltsvpFeePerYear': '长期社交访问准证费（每年）',
  'my.param.prFee': 'Permit Masuk 费',
  'my.param.citizenFamilyYears': '第 3 类持长期准证（年）',
  'my.param.prFamilyYears': '第 4 类持长期准证（年）',
  'my.param.childMaxAge': '子女年龄上限（岁，含）',
  'my.param.sponsorMinAge': '担保人最低年龄（岁）',
  'my.param.passFee': '准证费',
  'my.param.feeYears': '每次准证年数',
  'my.param.minAge': '最低年龄（岁）',
  'my.param.residenceYears': '居住年数',
  'my.param.windowYears': '计算期间（年）',
  'my.param.recentMonths': '紧接申请前须居住（月）',
  'my.param.refereeKnownYears': '推荐人认识申请人（年）',
  'my.param.dissolutionYears': '婚姻在结婚后此年数内非因死亡解除可褫夺',
  'my.param.dissolutionYearsFromRegistration':
    '自以登记取得公民身份之日起，此年数内婚姻非因死亡解除可褫夺公民身份',
  'my.param.applicationFee': '申请登记费',
  'my.param.naturalisationCertificate': '归化证书费',
  'my.param.naturalisationCertificateMerdeka': '归化证书费（默迪卡日在联邦者）',
  'my.param.merdekaDay': '默迪卡日',
  'my.param.wifeCertificate': '公民之妻证书费',
  'my.param.childCertificate': '子女证书费',
  'my.param.withinYears': '获证后年数',
  'my.param.prisonMonths': '监禁不少于（月）',
  'my.param.fine': '罚款不少于',
  'my.param.abroadYears': '连续在境外居住（年）',
  'my.param.royalAssent': '御准日',
  'my.param.gazetted': '刊宪日',
  'my.param.newMinAge': '生效后的归化年龄（岁）',
  'my.param.oathMonths': '成年后宣誓期限（月）',
  'my.param.minMonths': '最短期限（月）',
  'my.param.maxYears': '最长期限（年）',
  'my.param.passFeePerYear': '准证费（每年）',
  'my.param.sezOlderAge': 'SEZ/SFZ 较低定存的起始年龄（岁）',
  'my.param.sezOlder': 'SEZ/SFZ（达到该年龄者）',
  'my.param.withdrawalShare': '可提取比例',
  'my.param.resaleYears': '不得转售（年）',
  'my.param.purchaseYears': '准证签发后完成购房期限（年）',
  'my.param.days': '每年在马天数',
  'my.param.exemptAge': '官网所列豁免年龄（岁）',
  'my.param.everyYears': '续签间隔（年）',
  'my.param.childUnconditionalAge': '子女随行不设条件的年龄（未满，岁）',
  'my.param.childMaxAgeOther': '另一份官方表格的子女年龄上限（岁）',
  'my.param.conductMinAge': '须交良民证的年龄（岁起）',
  'my.param.conductValidMonths': '良民证剩余效期（月）',
  'my.param.insuranceMaxAge': '须投保健康保险的年龄上限（岁）',
  'my.param.principalPerYear': '主申请人年费',
  'my.param.principalIssuance': '主申请人签发处理费',
  'my.param.dependantPerYear': '每名受养人年费',
  'my.param.dependantIssuance': '每名受养人签发处理费',
  'my.param.amount': '金额',
  'my.param.from': '起始日',
  'my.param.workYears': '在马连续工作（年）',
  'my.param.epValidityMonths': '就业准证剩余效期超过（月）',
  'my.param.taxYears': '纳税年数',
  'my.param.basicSalary': '基本月薪',
  'my.param.experienceYears': '总工作经验（年）',
  'my.param.passTermYears': '准证期限（年）',
  'my.param.techIncome': '科技类年收入',
  'my.param.techFrom': '科技类新门槛起始日',
  'my.param.techBefore': '此前的科技类年收入',
  'my.param.nonTechIncome': '非科技类年收入',
  'my.param.contractMonths': '合同须在递交前开始（月）',
  'my.param.maxMonths': '最长停留（月）',
  'my.param.excludedNationality': '不受理的国籍',
  'my.param.initialMinMonths': '首次准证最短（月）',
  'my.param.initialMaxMonths': '首次准证最长（月）',
  'my.param.renewals': '可续签次数',
  'my.param.renewalMonths': '每次续签（月）',
  'my.param.processingFee': '主申请人处理费',
  'my.param.dependantFee': '每名受养人处理费',
  'my.param.passFeeQuarter': '准证费（每期）',
  'my.param.passFeeQuarterMonths': '每期月数',
  'my.param.revisedFrom': '新薪资门槛起始日',
  'my.param.successionPlanFrom': '公司每年申报接班计划，起始日',
  'my.param.successionPlanFourthQuarterFrom': '自此日起在每年第四季度申报',
  'my.param.refusedRefundEndsFrom': '自此日起不再受理被拒申请的退费请求',
  'my.param.minPassMonths': '最短准证期限（月）',
  'my.param.maxPassMonths': '每次可申请到（月，移民局的问答）',
  'my.param.otherCountries': '其他国家',
  'my.param.refundYears': '持永久居留满此年数后可退还',
  'my.param.nationality': '国籍',
  'my.param.byNationality': '按国籍',
  'my.param.mdecOnly': '只见于 MDEC 费率表',
  'my.param.salaryByCategory': '基本月薪下限',
  'my.param.maxEmploymentYears':
    '修订后最长雇佣期（同一雇主和类别；换职位怎么算，官方写法不一）',
  'my.param.maxApprovalYears': '目前每次批准最长（MDEC 的问答）',
  'my.param.years': '年数',
  'my.param.category': '类别',
  'my.param.category1': '第 1 类',
  'my.param.category2': '第 2 类',
  'my.param.category3': '第 3 类',
  'my.param.manufacturingCategory3':
    '修订后第 3 类基本月薪下限：制造业与制造业相关服务（MRS）公司',
  'my.param.gbsUntil': 'GBS 母语岗位此日前递交的，可按修订前第 3 类门槛审理',
  'my.param.revised': '修订后',
  'my.param.previous': '修订前',
} as const;

export const myEn: Record<keyof typeof myZh, string> = {
  ...myFormEn,
  ...myGameEn,
  'my.name': 'Malaysia',
  'hub.my.code': 'MY',
  'hub.my.paths': 'Permanent residence · Citizenship · Residence Pass · MM2H',
  'hub.my.desc':
    'Check the requirements for permanent residence (Permit Masuk), naturalisation and registration as a citizen, the Residence Pass and long-term passes such as MM2H, RP-T, DE Rantau and the Employment Pass. See when the time requirements are met, open questions and official sources.',
  'my.title': 'Malaysian permanent residence, citizenship and long-term passes',
  'my.intro':
    'Choose the routes relevant to you, check their requirements and see when the time requirements are met and which details or authority decisions are still needed.',
  'my.scope':
    'Permanent residence covers five categories: wife, husband or child of a citizen, fully foreign nationals and family of Returning Expert Programme participants. Citizenship follows the unamended Federal Constitution: naturalisation and registration as a citizen’s wife or child. Long-term passes cover the Residence Pass, the long-term social visit pass for a citizen’s spouse, MM2H, RP-T, PVIP, DE Rantau and the Employment Pass. Permanent residence and citizenship are granted at the authorities’ discretion, so the result only shows whether the thresholds are met. State policies of Sabah and Sarawak are not covered.',
  'my.prepare':
    'Have the passes you have held in Malaysia and your travel dates ready, plus details for the routes you choose, such as your marriage certificate and its registration, the issue date on your MyPR, sponsors and referees, income or deposit evidence, salary and work history. For immigration or criminal records, only say whether there are any; do not enter details.',
  'my.privacy':
    'Calculations run in your browser. Drafts and saved scenarios stay on this device. Anyone with a share link can read the answers it contains.',

  'my.result.metOn':
    'Application date on which the assessed requirements are met',
  'my.result.timeMetSince':
    'On the details entered, the time requirements have been met since {date}.',
  'my.result.finishQuestionnaire':
    'Go back to the questionnaire and complete the required answers for the routes you chose.',
  'my.result.notice':
    'Requirements are usually checked on the simulation date, taken as the application date. For a pending application covered by s.12(2), the second column uses the original filing date for requirements tied to that date and gives no projected eligibility date for the filed application. In other cases, when the time requirements are met, the “date based on time requirements alone” is when the current unbroken period of meeting them began for permanent residence as a wife, husband, child or fully foreign national, an REP participant’s spouse, the Residence Pass in Categories 3 and 4 and RP-T, and the simulation date itself for an REP participant’s child, a former citizen’s Residence Pass (Category 5), naturalisation and registration as a citizen’s wife or child. When they are not yet met, it is the first date they are. Permanent residence and citizenship remain at the authorities’ discretion even when every threshold is met.',

  'my.result.amendmentNotice':
    'The second column is not current law: it assesses the text as amended by the Constitution (Amendment) Act 2025 [Act A1752]. This constitutional amendment has been gazetted but is not yet in force, and no commencement date has been set; the column assumes it is in force on the simulation date, every section on the same day (the amendment allows different dates). Among the routes this tool assesses, the amendment only changes the conditions for naturalisation and registration as a citizen, so every other route is as in the current rules column. Section 12(2) only saves applications filed before commencement and still pending then, so applications filed on or after the simulation date are assessed as new. Whether s.12(1) covers later applications by people born before it comes into force is not stated, so conditions the two readings decide differently show as needing confirmation.',

  'my.whatif.passDatePassed':
    'The date you chose is after the last day of the last pass you entered ({date}).',
  'my.whatif.date': 'Simulation date (application date)',
  'my.whatif.dateHint':
    'Ages, passes, residence and passport validity are worked out again for the new date. Years of tax paid, years of experience and days in Malaysia each year stay as entered and do not move with the date.',
  'my.whatif.noTrips': 'Assume no trips outside Malaysia',
  'my.whatif.prSince': 'Assumed MyPR issue date',
  'my.whatif.prSinceHint':
    'Leave blank to use the questionnaire answer. A date assumes permanent residence (MyPR) was issued on that day.',
  'my.whatif.salary': 'Basic monthly salary (RM)',
  'my.whatif.deRantauIncome': 'DE Rantau annual income (USD)',
  'my.whatif.mm2hDeposit': 'MM2H fixed deposit (USD)',
  'my.whatif.invalid':
    'With this assumption an answer in the questionnaire no longer holds. Change the questionnaire first.',
  'my.whatif.tooEarly':
    'This simulation date is before the “{question}” given in the questionnaire ({date}). Choose {date} or later, or go back to the questionnaire if that answer is wrong.',

  'my.policy.pageTitle': 'Policy basis for Malaysia',
  'my.policy.title': 'Current Malaysian rules',
  'my.policy.amendmentTitle':
    'Once the constitutional amendment is in force (Act A1752)',
  'my.policy.change.employmentPass':
    'Employment Pass salary thresholds revised',
  'my.policy.change.employmentPass.summary':
    'Employment Pass applications from this date are classed by the revised minimum basic monthly salary: RM{category1} for Category 1, RM{category2} for Category 2 and RM{category3} for Category 3 (RM{manufacturing} in manufacturing and manufacturing-related services (MRS) companies), up from RM{oldcategory1}, RM{oldcategory2} and RM{oldcategory3}. Category 3 roles in Global Business Services (GBS) that need native or near-native language skills can still be assessed at the previous minimum if they are filed before {gbsUntil} and MDEC verifies them.',
  'my.policy.change.deRantau': 'DE Rantau tech income threshold raised',
  'my.policy.change.deRantau.summary':
    'The annual income threshold for tech applicants rose from USD{before} to USD{tech} (FAQ version 11).',
  'my.policy.change.mm2hSystem': 'MM2H applications through the new system',
  'my.policy.change.mm2hSystem.summary':
    'New applications are submitted through the MM2H system, with a processing fee of RM{amount} per application (before sales and service tax).',
  'my.policy.change.successionPlan':
    'Yearly company succession plan declaration for Employment Passes',
  'my.policy.change.successionPlan.summary':
    'From this date a company employing Category 2 or 3 (II or III) expatriates declares a succession plan once a year. The plan covers the company and is not part of each pass application. It can be declared at any time in {year}, and in the fourth quarter of each year from {quarterYear}. It is not meant to decide approvals, but failing to declare on time or to carry out the plan may affect how applications are evaluated, and failing to carry it out may lead to later applications being refused.',
  'my.policy.change.refusedRefund':
    'No more refunds for refused Employment Pass and related applications',
  'my.policy.change.refusedRefund.summary':
    'When an Employment Pass, Dependant Pass, long-term social visit pass or professional visit pass application filed through ESD Online is refused, refund requests made from this date are no longer accepted, whenever the application was filed. Requests made earlier are still processed. Duplicate payments, a wrong pass type and similar cases can still be considered individually.',
  'my.policy.change.amendment':
    'Constitution (Amendment) Act 2025 gazetted (not yet in force)',
  'my.policy.change.amendment.summary':
    'Act A1752 received royal assent on {assent} and was gazetted on this date; the commencement date is still to be appointed. Once in force, the naturalisation age falls from {age} to {newAge} and a citizen’s wife registering needs knowledge of Malay. Applications made before then and still pending when it comes into force are decided under the old text. The current rules column still assesses the current text.',
  'my.policy.change.amendmentColumn':
    'Result page adds a column for the constitutional amendment',
  'my.policy.change.amendmentColumn.summary':
    'Checked against the legal database on this date, Act A1752 is still not in force. The result page adds a column that assumes it is in force on the simulation date: the age for naturalisation and for registering a citizen’s child changes from {age} to {newAge}, a citizen’s wife registering needs knowledge of Malay, and keeping citizenship after registration follows the new text. Applications made before it comes into force and still pending when it does are decided under the old text, as filed. The reach of the saving clause s.12(1), and which text applies after a grant, are not stated, so conditions or dates the two readings decide differently need confirmation. The column assumes every section comes into force on the same day.',

  'my.param.marriageYears': 'Years married (at least)',
  'my.param.ltsvpMonthsOver': 'Months on the wife-of-citizen pass (more than)',
  'my.param.ltsvpYears': 'Years on the husband-of-citizen pass (continuous)',
  'my.param.maxGapMonths': 'Longest break (months)',
  'my.param.underAge': 'Under (age)',
  'my.param.passMonthsOver': 'Months on a qualifying pass (more than)',
  'my.param.passYears': 'Years on qualifying passes (continuous)',
  'my.param.dependantPassMonths':
    'Months the spouse and children hold a pass (more than)',
  'my.param.childUnderAge': 'Children under (age)',
  'my.param.approvalValidMonths': 'Approval letter valid (months)',
  'my.param.collectionDays': 'Days to collect the permit',
  'my.param.wifeMarriageYears': 'Years married, wife (at least)',
  'my.param.husbandMarriageYears': 'Years married, husband (at least)',
  'my.param.passportMonths': 'Passport validity left (months)',
  'my.param.referees': 'Referees',
  'my.param.refereeMinAge': 'Referee minimum age',
  'my.param.ltsvpFeePerYear': 'Long-term social visit pass fee (a year)',
  'my.param.prFee': 'Permit Masuk fee',
  'my.param.citizenFamilyYears': 'Category 3, years on a long-term pass',
  'my.param.prFamilyYears': 'Category 4, years on a long-term pass',
  'my.param.childMaxAge': 'Children aged up to and including',
  'my.param.sponsorMinAge': 'Sponsor minimum age',
  'my.param.passFee': 'Pass fee',
  'my.param.feeYears': 'Years per pass',
  'my.param.minAge': 'Minimum age',
  'my.param.residenceYears': 'Years of residence',
  'my.param.windowYears': 'Period counted (years)',
  'my.param.recentMonths': 'Months immediately before applying',
  'my.param.refereeKnownYears': 'Years the referee has known the applicant',
  'my.param.dissolutionYears':
    'Years after the marriage within which its end (other than by death) allows deprivation',
  'my.param.dissolutionYearsFromRegistration':
    'Years from the date citizenship was acquired by registration within which the end of the marriage (other than by death) allows deprivation',
  'my.param.applicationFee': 'Application fee',
  'my.param.naturalisationCertificate': 'Naturalisation certificate',
  'my.param.naturalisationCertificateMerdeka':
    'Naturalisation certificate (in the Federation on Merdeka Day)',
  'my.param.merdekaDay': 'Merdeka Day',
  'my.param.wifeCertificate': 'Wife’s certificate',
  'my.param.childCertificate': 'Child’s certificate',
  'my.param.withinYears': 'Years after the grant',
  'my.param.prisonMonths': 'Prison sentence of at least (months)',
  'my.param.fine': 'Fine of at least',
  'my.param.abroadYears': 'Continuous years living abroad',
  'my.param.royalAssent': 'Royal assent',
  'my.param.gazetted': 'Gazetted',
  'my.param.newMinAge': 'Naturalisation age once in force',
  'my.param.oathMonths': 'Months to take the oath after coming of age',
  'my.param.minMonths': 'Shortest term (months)',
  'my.param.maxYears': 'Longest term (years)',
  'my.param.passFeePerYear': 'Pass fee (a year)',
  'my.param.sezOlderAge': 'SEZ/SFZ lower deposit from age',
  'my.param.sezOlder': 'SEZ/SFZ (from that age)',
  'my.param.withdrawalShare': 'Share that can be withdrawn',
  'my.param.resaleYears': 'Years before resale',
  'my.param.purchaseYears': 'Years after the pass to complete the purchase',
  'my.param.days': 'Days in Malaysia a year',
  'my.param.exemptAge': 'Exempt from age (website)',
  'my.param.everyYears': 'Renewed every (years)',
  'my.param.childUnconditionalAge':
    'Children come without conditions under (age)',
  'my.param.childMaxAgeOther': 'Children’s upper age in another official table',
  'my.param.conductMinAge': 'Good conduct certificate from age',
  'my.param.conductValidMonths': 'Certificate validity left (months)',
  'my.param.insuranceMaxAge': 'Health insurance needed up to age',
  'my.param.principalPerYear': 'Principal, a year',
  'my.param.principalIssuance': 'Principal, on issue',
  'my.param.dependantPerYear': 'Each dependant, a year',
  'my.param.dependantIssuance': 'Each dependant, on issue',
  'my.param.amount': 'Amount',
  'my.param.from': 'From',
  'my.param.workYears': 'Years working in Malaysia (continuous)',
  'my.param.epValidityMonths':
    'Employment Pass validity left (more than, months)',
  'my.param.taxYears': 'Years of tax',
  'my.param.basicSalary': 'Basic monthly salary',
  'my.param.experienceYears': 'Total work experience (years)',
  'my.param.passTermYears': 'Pass term (years)',
  'my.param.techIncome': 'Tech, annual income',
  'my.param.techFrom': 'Tech threshold from',
  'my.param.techBefore': 'Earlier tech annual income',
  'my.param.nonTechIncome': 'Non-tech, annual income',
  'my.param.contractMonths': 'Contract started before applying (months)',
  'my.param.maxMonths': 'Longest stay (months)',
  'my.param.excludedNationality': 'Nationality not accepted',
  'my.param.initialMinMonths': 'First pass, shortest (months)',
  'my.param.initialMaxMonths': 'First pass, longest (months)',
  'my.param.renewals': 'Renewals',
  'my.param.renewalMonths': 'Each renewal (months)',
  'my.param.processingFee': 'Principal processing fee',
  'my.param.dependantFee': 'Processing fee per dependant',
  'my.param.passFeeQuarter': 'Pass fee (per period)',
  'my.param.passFeeQuarterMonths': 'Months per period',
  'my.param.revisedFrom': 'Revised thresholds from',
  'my.param.successionPlanFrom':
    'Yearly company succession plan declaration from',
  'my.param.successionPlanFourthQuarterFrom':
    'Declared in the fourth quarter each year from',
  'my.param.refusedRefundEndsFrom':
    'Refund requests for refused applications not accepted from',
  'my.param.minPassMonths': 'Shortest pass (months)',
  'my.param.maxPassMonths':
    'Longest period per application (months, Immigration Department’s FAQ)',
  'my.param.otherCountries': 'Other countries',
  'my.param.refundYears':
    'Refundable after holding permanent residence (years)',
  'my.param.nationality': 'Nationality',
  'my.param.byNationality': 'By nationality',
  'my.param.mdecOnly': 'Only in the MDEC table',
  'my.param.salaryByCategory': 'Minimum basic monthly salary',
  'my.param.maxEmploymentYears':
    'Longest employment, revised (same employer and category; sources differ on a change of position)',
  'my.param.maxApprovalYears':
    'Longest single approval at present (MDEC’s FAQ)',
  'my.param.years': 'Years',
  'my.param.category': 'Category',
  'my.param.category1': 'Category 1',
  'my.param.category2': 'Category 2',
  'my.param.category3': 'Category 3',
  'my.param.manufacturingCategory3':
    'Revised minimum basic salary for Category 3 in manufacturing and manufacturing-related services (MRS) companies',
  'my.param.gbsUntil':
    'GBS native-language roles filed before this day may use the previous Category 3 minimum',
  'my.param.revised': 'Revised',
  'my.param.previous': 'Before',
};
