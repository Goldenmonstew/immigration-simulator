import {
  unitedStates2026_11,
  unitedStatesFull2026_11,
} from '@uk-immigration/policy-data/united-states';

const { skillsListFrom, years } =
  unitedStatesFull2026_11.values.homeResidence.value;
const suspension10949 =
  unitedStatesFull2026_11.values.entrySuspension10949.value;
const suspension10998 = unitedStatesFull2026_11.values.entrySuspension.value;
const historic212e =
  unitedStatesFull2026_11.values.historicalHomeResidence.value;
const presence = unitedStatesFull2026_11.values.unlawfulPresence.value;
const greenCardYears = unitedStates2026_11.values.greenCardReturnYears.value;
const { followingMonths } = unitedStatesFull2026_11.values.officialOrders.value;
const filingDays = unitedStates2026_11.values.conditionsWindowDays.value;
const spouseYears = unitedStates2026_11.values.spouseYears.value;
const partyRule = unitedStatesFull2026_11.values.party.value;
const selective = unitedStatesFull2026_11.values.selective.value;

// Questionnaire wording for the United States: [Chinese, English].
const messages = {
  'us.form.optional': [
    '只填写已知事实。标星号的项目必填，其余可以留空，留空的条件会在结果中显示为待确认。',
    'Enter the facts you know. Fields marked with an asterisk are required. Anything left blank is shown as still to be confirmed.',
  ],
  'us.form.choose': ['请选择', 'Choose one'],
  'us.form.unknown': ['不清楚／待确认', 'Not known / to confirm'],
  'us.form.enterDate': ['填写日期', 'Enter a date'],
  'us.form.enterNumber': ['填写数字', 'Enter a number'],
  'us.form.enterDetails': ['填写详情', 'Enter details'],
  'us.form.remove': ['删除', 'Remove'],
  'us.form.add': ['添加', 'Add'],
  'us.form.noRecords': ['确认没有记录', 'Confirm there are none'],
  'us.form.reset': ['撤销“没有记录”', 'Undo “none”'],
  'us.form.noneConfirmed': ['已确认没有记录。', 'Confirmed: none.'],
  'us.review.cleared': ['已确认符合', 'Confirmed: met'],
  'us.review.barred': ['已确认不符合', 'Confirmed: not met'],
  'us.review.pending': [
    '证据已提交，待审核',
    'Evidence submitted, awaiting review',
  ],
  'us.policy.title': ['美国现行规则', 'Current U.S. rules'],
  'us.result.approval': ['核准阶段：{status}。', 'Approval stage: {status}.'],
  'us.result.returnDate': ['计划返美日', 'Planned return date'],
  'us.result.filingDate': [
    '最早递交日（推算）',
    'Earliest projected filing date',
  ],
  'us.error.required': ['请回答这一项。', 'Answer this question.'],
  'us.error.entered': [
    '请填写，或改选其他选项。',
    'Enter a value, or choose another option.',
  ],
  'us.error.date': ['请填写有效日期。', 'Enter a valid date.'],
  'us.error.visaDecisionDate': [
    '请填写有效的预计领馆裁决／签发日。',
    'Enter a valid expected visa adjudication / issuance date.',
  ],
  'us.error.month': ['请填写有效月份。', 'Enter a valid month.'],
  'us.error.monthFormat': [
    '请按 YYYY-MM 填写月份。',
    'Enter the month as YYYY-MM.',
  ],
  'us.error.number': ['请填写零或正数。', 'Enter zero or a positive number.'],
  'us.error.integer': ['请填写整数。', 'Enter a whole number.'],
  'us.error.age': [
    '这个年龄太大，请检查后重填。',
    'This age is too high. Check it and enter it again.',
  ],
  'us.error.order': [
    '这个日期不能早于开始的日期。',
    'This date cannot be before the start date.',
  ],
  'us.error.decisionBeforeI485': [
    '预计裁决日不能早于 I-485 收件日。',
    'The expected decision date cannot be before the I-485 receipt date.',
  ],
  'us.error.beforeGreenCard': [
    '只填取得绿卡之后的出境。',
    'Enter only trips after you got your green card.',
  ],
  'us.error.overlap': [
    '这次出境与前面的出境日期重叠。',
    'This trip overlaps an earlier one.',
  ],
  'us.error.principalOrder': [
    '主申请人的日期不能晚于你取得绿卡的日期。',
    'The principal applicant’s date cannot be after the date you got your green card.',
  ],
  'us.error.wageYear': [
    '日期须在这条记录的年度内。',
    'The date must be within this entry’s year.',
  ],
  'us.error.year': ['请填写四位数的年份。', 'Enter a four-digit year.'],
  'us.error.wageOverlap': [
    '同一年度的两条记录期间重叠。请合并，或拆成不重叠的期间；年初至今的累计记录请使用相同的开始日。',
    'Two entries for the same year overlap. Combine them or split them into periods that do not overlap. Year-to-date entries should share the same start date.',
  ],
  'us.error.wageCumulative': [
    '同一开始日的累计工资不能随截止日期减少，请核对金额。',
    'Year-to-date wages from the same start date cannot fall as the end date moves later. Check the amounts.',
  ],
  'us.error.wageProration': [
    '未获 USCIS 接受按比例核算时，优先日所在年度的净收入须从 1 月 1 日起算，以便计入优先日前的亏损；按比例核算被拒时，当年所有记录都从 1 月 1 日开始。',
    'Unless USCIS accepts proration, net income for the priority-date year must start on 1 January so that losses before the priority date are included. If proration was refused, every entry for that year starts on 1 January.',
  ],
  'us.error.ground': [
    '请按 INA 212(a) 款项填写，例如 6 或 6(C)。',
    'Use an INA 212(a) paragraph, such as 6 or 6(C).',
  ],
  'us.error.duplicate': [
    '这一项与前面的记录重复。',
    'This repeats an earlier entry.',
  ],
  'us.error.consularPetition': [
    '领馆程序不能与 I-485 一同递交请愿，请选择待审或已获批。',
    'A consular case cannot have a petition filed with an I-485. Choose pending or approved.',
  ],

  'us.step.start': ['评估日期与路径', 'Date and pathway'],
  'us.step.status': ['身份与出入境记录', 'Status and trips abroad'],
  'us.step.military': ['军人服役', 'Military service'],
  'us.step.naturalization': [
    '入籍资格与考试',
    'Naturalization eligibility and tests',
  ],
  'us.step.character': [
    '良好品格、宪法依附与宣誓',
    'Good moral character, attachment and oath',
  ],
  'us.step.conditions': ['取消条件申请', 'Removing conditions'],
  'us.step.travel': [
    '永久居民身份维持与返美',
    'Keeping permanent residence and returning',
  ],
  'us.step.family': ['亲属关系与 I-130', 'Family relationship and I-130'],
  'us.step.employment': ['职业类别与请愿', 'Employment category and petition'],
  'us.step.humanitarian': ['难民或庇护身份', 'Refugee or asylee status'],
  'us.step.process': [
    '调整身份或领馆程序',
    'Adjustment of status or consular process',
  ],
  'us.step.support': ['经济担保 I-864', 'Affidavit of support (I-864)'],
  'us.step.admissibility': [
    '不予入境事由（INA 212）',
    'Grounds of inadmissibility (INA 212)',
  ],
  'us.step.fees': ['费用与递交方式', 'Fees and filing method'],
  'us.intro.start': [
    '每份问卷评估一条路径。想比较不同路径，可以分别填写并保存为方案。',
    'Each questionnaire assesses one pathway. To compare pathways, complete one for each and save them as scenarios.',
  ],
  'us.intro.status': [
    '出入境记录用于计算连续居住、在美天数、I-485 递交时是否在美国以及返美条件。没有出境请点“确认没有记录”。',
    'Trips are used for continuous residence, physical presence, presence in the U.S. when filing I-485 and return travel. If you have not travelled, choose “Confirm there are none”.',
  ],
  'us.intro.military': [
    '按 INA 328（和平时期）或 INA 329（指定敌对期）核对服役条件。',
    'Service is checked under INA 328 (peacetime) or INA 329 (designated hostilities).',
  ],
  'us.intro.naturalization': [
    '考试和医学例外按 N-400 收件日判断。尚未考试可选“准备中”。',
    'Tests and medical exceptions are assessed at N-400 receipt. Choose “Preparing” if you have not taken a test.',
  ],
  'us.intro.character': [
    '品格按本路径的法定期间至宣誓日审查。刑事记录请按美国移民法的分类填写，未分类的可勾选相应项目。这一步可以先不填，没填的列为待确认，不影响按时间算出的日期；但答了“现在是党员”或“曾是党员”的，要把党籍几问答完才给日期。',
    'Character is reviewed over this pathway’s statutory period through the oath. Enter criminal records as classified under U.S. immigration law, or mark them as unclassified. You can leave this step blank for now. Anything unanswered is shown as still to be confirmed and does not change the date based on time requirements, but if you answer “Current member” or “Former member”, finish the party membership questions to get a date.',
  ],
  'us.intro.conditions': [
    '按上一步选择的条件绿卡类型填写 I-751 或 I-829 的资料。',
    'Answer the I-751 or I-829 questions for the conditional green card chosen in the previous step.',
  ],
  'us.intro.travel': [
    '返美相关答案适用于返美日期最晚的那次行程。',
    'Return answers apply to the trip with the latest return date.',
  ],
  'us.intro.family': [
    '请愿人是递交 I-130 的美国公民或永久居民，受益人是申请绿卡的人。',
    'The petitioner is the U.S. citizen or permanent resident filing Form I-130. The beneficiary is the person seeking a green card.',
  ],
  'us.intro.employment': [
    '先选类别，其余问题按类别显示。雇主支付能力按优先日所在年度至今逐年核对。',
    'Choose a category first. The other questions depend on it. The employer’s ability to pay is checked for each year from the priority-date year.',
  ],
  'us.intro.humanitarian': [
    '按 INA 209 核对难民或受庇护者转为永久居民的条件。',
    'Requirements for refugees and asylees to become permanent residents under INA 209.',
  ],
  'us.intro.process': [
    '请明确选择基础请愿的状态，不要留空。排期按 Visa Bulletin 的递交表和 Final Action Dates 填写。',
    'Choose the status of the underlying petition. Enter visa availability from the Visa Bulletin filing chart and Final Action Dates.',
  ],
  'us.intro.support': [
    '亲属移民和由亲属提交或持股的职业移民需要 I-864。不需要时规则会显示为不适用。',
    'Form I-864 applies to family cases and to employment cases filed by, or owned in part by, a relative. Otherwise the rules show it as not applicable.',
  ],
  'us.intro.admissibility': [
    '每项填豁免或例外处理之后的结论。没有分类结论的项目可以留空。',
    'Give each finding after any waiver or exception. Leave a question blank if it has not been classified.',
  ],
  'us.intro.fees': [
    '费用与资格结果分开显示。纸质递交按 USCIS 下一个工作日收件。',
    'Fees are shown separately from eligibility. Paper filings are received on the next USCIS business day.',
  ],
  'us.section.greenCard': ['绿卡', 'Green card'],
  'us.section.trips': ['出入境记录', 'Trips abroad'],
  'us.section.spouse': ['与美国公民的婚姻', 'Marriage to a U.S. citizen'],
  'us.section.marriageConditions': [
    '婚姻条件绿卡（I-751）',
    'Marriage-based conditions (I-751)',
  ],
  'us.section.investorConditions': [
    '投资条件绿卡（I-829）',
    'Investor conditions (I-829)',
  ],
  'us.section.returnAdmission': [
    '返美时重新申请入境的审查',
    'Admission review on return',
  ],

  'us.field.simulationDate': ['评估日期', 'Assessment date'],
  'us.field.pathway': ['要评估的路径', 'Pathway to assess'],
  'us.field.dateOfBirth': ['出生日期', 'Date of birth'],
  'us.field.process': ['办理方式', 'Processing route'],
  'us.field.adjustmentBasis': ['调整身份的依据', 'Basis for adjustment'],
  'us.field.permanentResident': [
    '取得永久居民身份的日期（绿卡上的 Resident Since）',
    'Date you became a permanent resident (Resident Since on the card)',
  ],
  'us.field.conditional': ['绿卡类型', 'Green card type'],
  'us.field.principalConditional': [
    '主申请人取得条件绿卡的日期',
    'Date the principal applicant became a conditional resident',
  ],
  'us.field.separatePetition': [
    '不随父母或投资人一并递交，单独递交',
    'Filing separately rather than with a parent or the investor',
  ],
  'us.field.marriage': ['婚姻', 'Marriage'],
  'us.field.married': ['结婚日期', 'Date of marriage'],
  'us.field.spouseCitizenSince': [
    '配偶成为美国公民的日期',
    'Date your spouse became a U.S. citizen',
  ],
  'us.field.trips': ['出境', 'Trip'],
  'us.field.departed': ['离开美国的日期', 'Date you left the United States'],
  'us.field.returned': [
    '回到美国的日期',
    'Date you came back to the United States',
  ],
  'us.field.i485Travel': [
    'I-485 待决期间的出行依据',
    'Travel while Form I-485 is pending',
  ],
  'us.field.route': ['出境及返美依据', 'Basis for leaving and returning'],
  'us.field.travelEvidence': [
    '依据的全部条件已满足（含出境前授权及返美查验）',
    'All conditions of the basis are met, including any prior authorization and inspection on return',
  ],
  'us.field.inRemovalProceedings': [
    '出境时处于排除、递解或移除程序中',
    'In exclusion, deportation or removal proceedings when leaving',
  ],
  'us.field.basis': ['服役依据', 'Service basis'],
  'us.field.service': ['服役期间', 'Service period'],
  'us.field.serviceFrom': ['开始日期', 'Start date'],
  'us.field.serviceTo': [
    '结束日期（仍在服役可留空）',
    'End date (blank if still serving)',
  ],
  'us.field.honorableServiceYears': [
    '递交时经认证的合格服役年数（扣除中断）',
    'Certified qualifying service at filing, in years, excluding breaks',
  ],
  'us.field.eligibleServiceComponent': [
    '服役单位属于合格的军种或组成部分',
    'Service is in an eligible branch or component',
  ],
  'us.field.honorableService': ['荣誉服役', 'Honorable service'],
  'us.field.militaryEvidence': ['服役证明', 'Service evidence'],
  'us.field.separatedOn': ['退役日期', 'Separation date'],
  'us.field.lprAtInterview': [
    '面谈时是永久居民',
    'A permanent resident at the interview',
  ],
  'us.field.qualifyingLocationAtEnlistment': [
    '入伍或应征时身处美国或其他合格地点',
    'Enlisted or inducted in the U.S. or another qualifying place',
  ],
  'us.field.backgroundCheck': ['背景审查', 'Background check'],
  'us.field.lateResidenceMet': [
    '退役后递交时已满足一般居住条件（可计入服役时间）',
    'Ordinary residence met when filing after separation, counting military service',
  ],
  'us.field.stateResidenceFrom': [
    '开始住在现在所在州或 USCIS 辖区的日期',
    'Date you started living in your current state or USCIS district',
  ],
  'us.field.lawfulAdmission': [
    '合法取得永久居民身份（无欺诈或不符合资格的情形）',
    'Lawfully admitted for permanent residence',
  ],
  'us.field.removalProcess': ['递解程序', 'Removal proceedings'],
  'us.field.residenceThroughOath': [
    '会一直居住到宣誓',
    'Will continue to reside until the oath',
  ],
  'us.field.interviewOn': ['N-400 面谈日期', 'N-400 interview date'],
  'us.field.conditionalStatusResolved': [
    '条件已取消（否：取消条件申请待决且身份有效）',
    'Conditions removed (No: petition pending with status maintained)',
  ],
  'us.field.lprResidenceYears': [
    'N-400 收件时作为永久居民在美居住的总年数',
    'Total years living in the U.S. as a permanent resident at N-400 receipt',
  ],
  'us.field.english': ['英语考试', 'English test'],
  'us.field.civics': ['公民知识考试', 'Civics test'],
  'us.field.civicsCorrect': [
    '公民知识考试答对题数',
    'Civics questions answered correctly',
  ],
  'us.field.disability': [
    '医学例外（N-648）',
    'Medical exception (Form N-648)',
  ],
  'us.field.disabilityRequested': ['申请了医学例外', 'Exception requested'],
  'us.field.disabilityMonths': [
    '残疾或损伤已持续或预计持续的月数',
    'Months the disability has lasted or is expected to last',
  ],
  'us.field.illegalDrugCause': ['由非法用药导致', 'Caused by illegal drug use'],
  'us.field.clinicianCertified': [
    '由有资格的医生填写并认证',
    'Certified by a qualifying medical professional',
  ],
  'us.field.englishWaived': ['英语要求获豁免', 'English requirement waived'],
  'us.field.civicsWaived': ['公民知识要求获豁免', 'Civics requirement waived'],
  'us.field.validMarriage': ['婚姻合法有效', 'Valid marriage'],
  'us.field.livedTogetherRequiredPeriod': [
    '在法定期间与配偶共同生活',
    'Living in marital union for the required period',
  ],
  'us.field.spouseCitizenRequiredPeriod': [
    '配偶在法定期间一直是美国公民',
    'Spouse a U.S. citizen for the required period',
  ],
  'us.field.marriageAndCitizenshipThroughOath': [
    '婚姻和配偶公民身份会持续到宣誓',
    'Marriage and spouse’s citizenship continue through the oath',
  ],
  'us.field.unclassifiedRecord': [
    '有尚未按移民法分类的刑事记录',
    'Record not yet classified under immigration law',
  ],
  'us.field.cimtCount': [
    '道德败坏罪行（CIMT）数量',
    'Crimes involving moral turpitude (CIMT)',
  ],
  'us.field.cimtMaximumMonths': [
    'CIMT 法定最高刑（月）',
    'Maximum possible CIMT sentence (months)',
  ],
  'us.field.cimtSentenceMonths': [
    'CIMT 实际判处刑期（月）',
    'CIMT sentence imposed (months)',
  ],
  'us.field.cimtAgeAtOffense': ['CIMT 犯罪时年龄', 'Age at the CIMT offense'],
  'us.field.cimtOffenseOrReleaseOn': [
    'CIMT 犯罪或出狱日期（取较晚者）',
    'Later of the CIMT offense and release',
  ],
  'us.field.convictionCount': ['定罪次数', 'Number of convictions'],
  'us.field.combinedSentenceMonths': [
    '合计判处刑期（月）',
    'Combined sentences (months)',
  ],
  'us.field.confinementDays': [
    '法定期间内的合格羁押天数',
    'Qualifying days of confinement in the statutory period',
  ],
  'us.field.controlledSubstance': ['受管制物质', 'Controlled substance'],
  'us.field.cannabisGrams': ['大麻重量（克）', 'Cannabis (grams)'],
  'us.field.duiCount': ['酒驾或毒驾定罪次数', 'DUI convictions'],
  'us.field.membership': [
    '共产党或其他极权政党党籍',
    'Communist or totalitarian party membership',
  ],
  'us.field.partyEndedOn': ['退党日期', 'Date membership ended'],
  'us.field.ageEnded': ['退党时年龄', 'Age when membership ended'],
  'us.field.rulingParty': ['该党为执政党', 'Ruling party'],
  'us.field.partyException': ['适用的例外', 'Exception'],
  'us.field.functionary': ['曾任党内职务', 'Held a party position'],
  'us.field.noSecurityThreat': [
    '对美国没有安全威胁',
    'No threat to U.S. security',
  ],
  'us.field.partyWaiver': ['党籍豁免', 'Membership waiver'],
  'us.field.goodMoralCharacter': [
    '法定期间至宣誓日的良好品格（整体审查）',
    'Good moral character through the oath (whole record)',
  ],
  'us.field.murderConviction': ['曾被判谋杀罪', 'Convicted of murder'],
  'us.field.aggravatedFelonyConvictedOn': [
    '加重重罪（aggravated felony）定罪日期',
    'Aggravated felony conviction date',
  ],
  'us.field.persecutionBar': [
    '曾参与迫害、种族灭绝、酷刑或严重侵犯宗教自由',
    'Took part in persecution, genocide, torture or severe violations of religious freedom',
  ],
  'us.field.statutoryPeriodCrime': [
    '法定期间内的刑事记录',
    'Criminal record in the statutory period',
  ],
  'us.field.otherGmcBar': [
    '其他法定或裁量品格障碍',
    'Other statutory or discretionary character bars',
  ],
  'us.field.duiPresumptionRebutted': [
    '多次酒驾的不良品格推定已被反驳',
    'Presumption from multiple DUIs rebutted',
  ],
  'us.field.falseOralTestimony': [
    '为取得移民利益作过虚假口头证词',
    'Gave false oral testimony for an immigration benefit',
  ],
  'us.field.benefitsAndSupport': [
    '公共福利与抚养义务',
    'Public benefits and support obligations',
  ],
  'us.field.constitutionalAttachment': [
    '依附美国宪法原则',
    'Attached to the principles of the U.S. Constitution',
  ],
  'us.field.party': ['党籍', 'Party membership'],
  'us.field.selectiveService': [
    'Selective Service 登记',
    'Selective Service registration',
  ],
  'us.field.selectiveNonWillful': [
    '未登记并非有意',
    'Failure to register was not knowing and willful',
  ],
  'us.field.warDesertionOrAlienageExemption': [
    '战时逃兵或以外国人身份免除兵役的禁令已排除',
    'Wartime desertion or alienage exemption bar cleared',
  ],
  'us.field.oath': ['效忠宣誓', 'Oath of allegiance'],
  'us.field.oathApproval': [
    '修改誓词或豁免宣誓获批',
    'Modified oath or oath waiver approved',
  ],
  'us.field.titlesRenounced': [
    '已放弃世袭头衔或贵族爵位（如有）',
    'Hereditary titles or orders of nobility renounced, if any',
  ],
  'us.field.truthfulApplication': [
    'N-400 如实填写并披露重要事实',
    'N-400 truthful, with material facts disclosed',
  ],
  'us.field.project': ['投资项目类型', 'Project type'],
  'us.field.capitalUsd': ['投资金额（美元）', 'Capital invested (USD)'],
  'us.field.lawfullySourcedFunds': ['资金来源合法', 'Lawfully sourced funds'],
  'us.field.atRisk': ['资金处于风险之中', 'Capital at risk'],
  'us.field.sustainmentYears': [
    '已维持投资的年数',
    'Years the investment has been sustained',
  ],
  'us.field.qualifiesAsNewEnterprise': [
    '属于新商业企业',
    'Qualifies as a new commercial enterprise',
  ],
  'us.field.qualifyingJobs': ['合格全职岗位数', 'Qualifying full-time jobs'],
  'us.field.minimumWeeklyHours': [
    '每个岗位的最低周工时',
    'Minimum weekly hours per job',
  ],
  'us.field.regionalCenter': ['通过区域中心投资', 'Through a regional center'],
  'us.field.projectFiled': [
    '区域中心项目已递交（I-956F）',
    'Regional center project filed (I-956F)',
  ],
  'us.field.indirectJobsPct': ['间接岗位占比（%）', 'Indirect jobs (%)'],
  'us.field.shortConstructionIndirectJobsPct': [
    '短期建设间接岗位占比（%）',
    'Short-term construction indirect jobs (%)',
  ],
  'us.field.marriedOn': ['结婚日期', 'Date of marriage'],
  'us.field.bonaFide': [
    '婚姻真实（非为移民而结婚）',
    'Marriage entered in good faith',
  ],
  'us.field.improperConsideration': [
    '为递交请愿支付过不当报酬（律师费除外）',
    'Paid improper consideration for the petition, other than attorney fees',
  ],
  'us.field.filing': ['递交方式', 'Filing basis'],
  'us.field.spouseJoins': ['配偶一同递交', 'Spouse joins the petition'],
  'us.field.petitionerDeployed': [
    '公民配偶随美军现役派驻境外',
    'U.S. citizen spouse deployed abroad on active duty',
  ],
  'us.field.finalRemovalOrder': [
    '已有最终递解令',
    'Subject to a final removal order',
  ],
  'us.field.waiverBasis': ['豁免依据的证据', 'Evidence for the waiver basis'],
  'us.field.interviewRequirement': [
    '面谈要求已满足或获免',
    'Interview requirement met or waived',
  ],
  'us.field.overseasOrders': [
    '美国政府派驻境外（含配偶、继父母）',
    'Posted abroad by the U.S. government (you, a spouse or a stepparent)',
  ],
  'us.field.overseasFrom': ['派驻开始日', 'Posting start date'],
  'us.field.overseasUntil': [
    '派驻结束日（返美或离职）',
    'Posting end date (return or end of service)',
  ],
  'us.field.lateFilingExcuse': [
    '逾期递交有正当理由并获接受',
    'Good cause for late filing accepted',
  ],
  'us.field.originalPetitionFiledOn': [
    '原 I-526／I-526E 收件日',
    'Original I-526 or I-526E receipt date',
  ],
  'us.field.requiredCapitalFullyInvested': [
    '所需资金已全部投入',
    'Required capital fully invested',
  ],
  'us.field.continuousInvestmentDuringConditionalResidence': [
    '条件居留期间持续维持投资（RIA 前案件）',
    'Investment sustained during conditional residence (pre-RIA cases)',
  ],
  'us.field.jobsAccepted': ['就业创造获认可', 'Job creation accepted'],
  'us.field.registration': ['外国人登记', 'Alien registration'],
  'us.field.carryingEvidence': [
    '随身携带登记证明',
    'Carrying evidence of registration',
  ],
  'us.field.movedOn': ['最近搬家日期', 'Most recent move'],
  'us.field.addressReportedOn': [
    '新地址报备日期',
    'Date the new address was reported',
  ],
  'us.field.cardExpiresOn': ['绿卡到期日', 'Green card expiry date'],
  'us.field.otherReplacementGround': [
    '绿卡遗失、损坏、改名或信息有误',
    'Card lost, damaged, name changed or data incorrect',
  ],
  'us.field.replacementFiledOn': [
    'I-90 换卡申请收件日',
    'I-90 replacement filing date',
  ],
  'us.field.replacementReason': ['换卡原因', 'Replacement reason'],
  'us.field.admissionTriggers': [
    '返美时触发重新申请入境的情形（INA 101(a)(13)(C)）',
    'Return triggers seeking admission (INA 101(a)(13)(C))',
  ],
  'us.field.deportability': [
    '不属于可在境内递解的情形（INA 237）',
    'Not deportable (INA 237)',
  ],
  'us.field.deportabilityFacts': [
    '可递解事由的事实',
    'Facts for deportability grounds',
  ],
  'us.field.unclassifiedGround': [
    '有尚未分类的定罪或其他事由',
    'Unclassified convictions or other grounds',
  ],
  'us.field.singleCimt': ['一项 CIMT 的详情', 'Details of a single CIMT'],
  'us.field.admittedOn': ['入境日期', 'Date of admission'],
  'us.field.committedOn': ['犯罪日期', 'Date of the offense'],
  'us.field.possibleSentenceMonths': [
    '可判处的最高刑期（月）',
    'Possible sentence (months)',
  ],
  'us.field.sWitness': ['S 签证证人', 'S-visa witness'],
  'us.field.independentCimtCount': [
    '彼此独立的 CIMT 数量',
    'Separate CIMTs not arising from one scheme',
  ],
  'us.field.aggravatedFelony': ['加重重罪定罪', 'Aggravated felony conviction'],
  'us.field.earlyMarriageTermination': [
    '婚姻提前结束的递解事由已排除',
    'Early marriage termination ground cleared',
  ],
  'us.field.otherDeportabilityGround': [
    '其他可递解事由已排除',
    'Other deportability grounds cleared',
  ],
  'us.field.returnDocument': ['返美证件', 'Return document'],
  'us.field.documentValidAtReturn': [
    '证件在返美时有效',
    'Document valid on return',
  ],
  'us.field.officialOrders': [
    '美国政府派驻境外（含配偶、父母）',
    'Posted abroad by the U.S. government (you, a spouse or a parent)',
  ],
  'us.field.permitFiledOn': [
    '回美证 I-131 收件日',
    'Reentry permit I-131 receipt date',
  ],
  'us.field.permitAppliedInUs': ['递交时身在美国', 'In the U.S. when filing'],
  'us.field.permitIssuedOn': ['回美证签发日', 'Permit issue date'],
  'us.field.permitExpiresOn': ['回美证到期日', 'Permit expiry date'],
  'us.field.permitRestrictedToOneYear': [
    '回美证有效期限于 1 年',
    'Permit limited to one year',
  ],
  'us.field.permitBiometricsInUs': [
    '在美国完成生物信息采集',
    'Biometrics taken in the U.S.',
  ],
  'us.field.abandonment': [
    '未放弃永久居留（保有美国住所的意图）',
    'Residence not abandoned (intent to keep a U.S. residence)',
  ],
  'us.field.sb1OutsideControl': [
    '因无法控制的原因滞留境外',
    'Delay abroad beyond your control',
  ],
  'us.field.continuousJourneyStartedInTime': [
    '连续行程在绿卡有效时限内开始',
    'Continuous journey began in time',
  ],
  'us.field.feeForm': ['本次要递交的表格', 'Form to file'],
  'us.field.petitioner': ['请愿人现在的身份', 'Petitioner’s current status'],
  'us.field.petitionerAtFiling': [
    'I-130 收件时请愿人的身份',
    'Petitioner’s status at I-130 receipt',
  ],
  'us.field.petitionerNaturalizedOn': [
    '请愿人入籍日期',
    'Date the petitioner naturalized',
  ],
  'us.field.relationship': ['与请愿人的关系', 'Relationship to the petitioner'],
  'us.field.petitionerAge': ['请愿人年龄', 'Petitioner’s age'],
  'us.field.beneficiaryAge': ['受益人年龄', 'Beneficiary’s age'],
  'us.field.childRelationship': [
    '亲子关系类型',
    'Type of parent-child relationship',
  ],
  'us.field.relationshipEstablishedAtAge': [
    '继亲或收养关系成立时子女年龄',
    'Child’s age when the step or adoptive relationship began',
  ],
  'us.field.siblingAdoption': [
    '与已被同一父母收养的兄弟姐妹一并收养',
    'Adopted together with, or after, a sibling adopted by the same parent',
  ],
  'us.field.custodyYears': ['法定监护年数', 'Years of legal custody'],
  'us.field.livedTogetherYears': [
    '与收养父母共同居住年数',
    'Years living with the adoptive parent',
  ],
  'us.field.relationshipValid': [
    '亲属关系有效且有证据',
    'Qualifying relationship established',
  ],
  'us.field.cspaAge': ['CSPA 年龄', 'CSPA age'],
  'us.field.priorMarriageLprSince': [
    '请愿人因前次婚姻取得永久居民身份的日期',
    'Date the petitioner became a permanent resident through a prior marriage',
  ],
  'us.field.priorMarriageException': [
    '前次婚姻限制的例外已证明',
    'Prior marriage exception established',
  ],
  'us.field.marriageDuringRemoval': [
    '在移民程序进行中结婚',
    'Married during immigration proceedings',
  ],
  'us.field.removalMarriageException': [
    '程序中结婚的善意例外已证明',
    'Bona fide marriage exception established',
  ],
  'us.field.livedAbroadAfterMarriageYears': [
    '程序中结婚后在境外居住年数',
    'Years lived abroad after that marriage',
  ],
  'us.field.priorMarriageFraud': [
    '受益人曾有婚姻欺诈认定',
    'Beneficiary previously found to have committed marriage fraud',
  ],
  'us.field.adamWalsh': [
    'Adam Walsh Act 限制已排除',
    'Adam Walsh Act bar cleared',
  ],
  'us.field.category': ['职业移民类别', 'Employment category'],
  'us.field.categoryQualifications': [
    '符合该类别的资格（学历、经验或职位）',
    'Meets the category requirements (degree, experience or position)',
  ],
  'us.field.i140FiledOn': ['I-140 收件日', 'I-140 receipt date'],
  'us.field.priorityDate': ['本请愿的优先日', 'Priority date of this petition'],
  'us.field.i140SelfPetition': ['本人自行递交 I-140', 'Self-petitioned I-140'],
  'us.field.relativePetitioner': [
    '由亲属作为雇主递交',
    'Filed by a relative as employer',
  ],
  'us.field.relativeOwnershipPct': [
    '亲属在雇主中的持股比例（%）',
    'Relatives’ ownership of the employer (%)',
  ],
  'us.field.employerEmployees': ['雇主员工人数', 'Employer’s employees'],
  'us.field.employerNonprofit': ['雇主是非营利机构', 'Nonprofit employer'],
  'us.field.employmentOffer': [
    '请愿职位的有效工作邀约，本人打算接受',
    'Valid offer for the petitioned job that you intend to accept',
  ],
  'us.field.initialSupplementJIncluded': [
    '首次 I-485 附签署的 Supplement J',
    'Signed Supplement J with the initial I-485',
  ],
  'us.field.jobPortability': [
    '更换工作（INA 204(j)）',
    'Job portability (INA 204(j))',
  ],
  'us.field.i485PendingSince': ['I-485 待决起算日', 'Start of I-485 pendency'],
  'us.field.originalOfferValidAtFiling': [
    '递交时原邀约有效且打算接受',
    'Original offer valid at filing and intended to be accepted',
  ],
  'us.field.newOffer': [
    '有真实的永久全职新邀约',
    'Bona fide new permanent full-time offer',
  ],
  'us.field.sameOrSimilarOccupation': [
    '新职位与原职位相同或相似',
    'Same or similar occupation',
  ],
  'us.field.supplementJFiledOn': [
    '新邀约的 Supplement J 递交日',
    'Supplement J filing date for the new offer',
  ],
  'us.field.perm': ['劳工认证（PERM）', 'Labor certification (PERM)'],
  'us.field.permCertificationValidity': [
    '已认证的 PERM 仍然有效',
    'Certified PERM still valid',
  ],
  'us.field.permCertifiedOn': ['PERM 认证日期', 'PERM certification date'],
  'us.field.prevailingWageUsd': [
    '现行工资（美元／年）',
    'Prevailing wage (USD per year)',
  ],
  'us.field.profferedWageUsd': [
    '承诺工资（美元／年）',
    'Proffered wage (USD per year)',
  ],
  'us.field.recruitmentAndFeesCompliant': [
    '招聘程序及费用承担合规',
    'Recruitment and fee payment compliant',
  ],
  'us.field.permRecruitment': ['PERM 招聘记录', 'PERM recruitment record'],
  'us.field.laborCertificationFiledOn': [
    'ETA-9089 收件日（实际或计划）',
    'ETA-9089 receipt date (actual or planned)',
  ],
  'us.field.stateJobOrder': [
    '州劳工局职位登记',
    'State workforce agency job order',
  ],
  'us.field.jobOrderFrom': ['登记开始', 'Job order start'],
  'us.field.jobOrderThrough': ['登记结束', 'Job order end'],
  'us.field.advertisementDates': [
    '必要广告刊登日期',
    'Mandatory advertisement date',
  ],
  'us.field.notice': ['职位通知', 'Notice of filing'],
  'us.field.noticeMethod': ['通知方式', 'Notice method'],
  'us.field.notifiedOn': ['通知工会日期', 'Date the union was notified'],
  'us.field.businessDates': [
    '张贴覆盖的完整工作日',
    'Business day covered by the posting',
  ],
  'us.field.professional': ['属于专业职位', 'Professional occupation'],
  'us.field.extraDistinctSteps': [
    '额外招聘步骤数（专业职位）',
    'Additional recruitment steps (professional occupations)',
  ],
  'us.field.qualifiedAvailableUsWorker': [
    '有合格且可用的美国工人应聘',
    'A qualified and available U.S. worker applied',
  ],
  'us.field.employerPaidPermCosts': [
    '雇主承担全部 PERM 费用',
    'Employer paid all PERM costs',
  ],
  'us.field.officerStatementAccepted': [
    '财务主管声明获接受（大雇主）',
    'Financial officer statement accepted (large employers)',
  ],
  'us.field.wageYears': ['年度支付能力记录', 'Ability-to-pay record'],
  'us.field.wageYear': ['年度', 'Year'],
  'us.field.wageFrom': ['记录开始日', 'Record start date'],
  'us.field.wageThrough': ['记录截止日', 'Record end date'],
  'us.field.paidUsd': [
    '付给受益人的工资（美元）',
    'Wages paid to the beneficiary (USD)',
  ],
  'us.field.netIncomeUsd': ['雇主净收入（美元）', 'Employer net income (USD)'],
  'us.field.netCurrentAssetsUsd': [
    '期末净流动资产（美元）',
    'Net current assets at period end (USD)',
  ],
  'us.field.wagePeriodComplete': [
    '所需初始财务证据完整',
    'Required initial financial evidence complete',
  ],
  'us.field.wagePeriodThrough': [
    '年度记录覆盖至',
    'Annual records cover through',
  ],
  'us.field.priorityYearProration': [
    '优先日所在年度按比例核算',
    'Proration for the priority-date year',
  ],
  'us.field.prorationFinding': [
    'USCIS 接受按比例核算',
    'USCIS accepts proration',
  ],
  'us.field.proratedWageUsd': [
    '该年度确认的按比例工资（美元）',
    'Established prorated wage for that year (USD)',
  ],
  'us.field.abilityToPayTotality': [
    '综合证据认定有支付能力',
    'Ability to pay established on the totality of evidence',
  ],
  'us.field.internationalAward': [
    '获国际重要奖项',
    'Major international award',
  ],
  'us.field.extraordinaryEvidenceCount': [
    '满足的 EB-1A 证据类别数',
    'EB-1A evidence criteria met',
  ],
  'us.field.comparableEvidenceAccepted': [
    '可比证据获接受',
    'Comparable evidence accepted',
  ],
  'us.field.extraordinaryFinalMerits': [
    'EB-1A 终局审查',
    'EB-1A final merits determination',
  ],
  'us.field.continuesWorkInField': [
    '打算继续从事该领域工作并有证据',
    'Intends to continue work in the field, with evidence',
  ],
  'us.field.benefitsUnitedStates': [
    '将显著惠及美国',
    'Will substantially benefit the United States',
  ],
  'us.field.degree': ['学历', 'Degree'],
  'us.field.progressiveExperienceYears': [
    '学士后递进工作经验年数',
    'Years of progressive post-bachelor experience',
  ],
  'us.field.exceptionalEvidenceCount': [
    '满足的特殊能力证据类别数',
    'Exceptional ability criteria met',
  ],
  'us.field.niwProngs': ['NIW 三项标准', 'NIW three prongs'],
  'us.field.nationalImportance': [
    '计划有实质价值和国家重要性',
    'Endeavor has substantial merit and national importance',
  ],
  'us.field.wellPositioned': [
    '本人有能力推进该计划',
    'Well positioned to advance the endeavor',
  ],
  'us.field.waiverBeneficial': [
    '豁免工作邀约和劳工认证对美国有利',
    'Waiving the job offer and labor certification benefits the U.S.',
  ],
  'us.field.niwDetermination': [
    'NIW 国家利益认定',
    'NIW national interest determination',
  ],
  'us.field.investment': ['EB-5 投资', 'EB-5 investment'],
  'us.field.expectedSustainmentYears': [
    '预计维持投资的总年数（含已维持）',
    'Total expected years at risk, including time completed',
  ],
  'us.field.jobCreationPlan': ['就业创造计划', 'Job creation plan'],
  'us.field.jobPlanEvidence': ['计划证据', 'Plan evidence'],
  'us.field.gold': ['Gold Card', 'Gold Card'],
  'us.field.registrationAccepted': ['登记获接受', 'Registration accepted'],
  'us.field.donor': ['赠与方', 'Donor'],
  'us.field.giftUsd': ['赠与金额（美元）', 'Gift amount (USD)'],
  'us.field.processingFundsUsd': [
    '处理费资金（美元）',
    'Processing funds (USD)',
  ],
  'us.field.includedPeople': ['申请包含人数', 'People included'],
  'us.field.fundsAndWire': [
    '资金与电汇合规',
    'Funds and wire transfer compliant',
  ],
  'us.field.giftTransferred': [
    '赠与款已全额转给商务部',
    'Gift fully transferred to Commerce',
  ],
  'us.field.humanitarianStatus': ['身份', 'Status'],
  'us.field.presenceDays': [
    '入境为难民或获批庇护后在美天数',
    'Days in the U.S. since refugee admission or asylum grant',
  ],
  'us.field.presenceThrough': ['天数计算至', 'Days counted through'],
  'us.field.statusRetained': [
    '难民或庇护身份未被终止',
    'Refugee or asylee status not terminated',
  ],
  'us.field.alreadyLpr': ['已是永久居民', 'Already a permanent resident'],
  'us.field.refugeeDefinitionOrDerivative': [
    '仍符合难民定义或为其配偶子女',
    'Still meets the refugee definition or is a spouse or child',
  ],
  'us.field.firmlyResettled': [
    '已在第三国稳定定居',
    'Firmly resettled in another country',
  ],
  'us.field.humanitarianDiscretion': ['裁量审查', 'Discretion'],
  'us.field.waiverFiling': [
    'INA 209(c) 豁免材料可随申请递交',
    'INA 209(c) waiver evidence can be filed with the application',
  ],
  'us.field.humanitarianWaiver': [
    'INA 209(c) 豁免决定',
    'INA 209(c) waiver decision',
  ],
  'us.field.i485PendingEvents': [
    'I-485 待决期间的事件',
    'Event while I-485 is pending',
  ],
  'us.field.eventOn': ['事件日期', 'Event date'],
  'us.field.eventKind': ['事件类型', 'Event type'],
  'us.field.eventFinding': [
    '对裁决的影响（个案结论）',
    'Effect through decision (case finding)',
  ],
  'us.field.eventGround': ['新的不予入境事由', 'New inadmissibility ground'],
  'us.field.eventViolationDays': [
    '截至该事件的累计违规天数',
    'Cumulative violation days through this event',
  ],
  'us.field.qualifyingViolationsThrough': [
    '累计记录覆盖至',
    'Cumulative record covers through',
  ],
  'us.field.eventException': ['个案例外', 'Case-specific exception'],
  'us.field.petitionStatus': ['基础请愿状态', 'Underlying petition status'],
  'us.field.petitionFiledOn': [
    '基础请愿收件日（I-140 以外）',
    'Underlying petition receipt date (other than I-140)',
  ],
  'us.field.qualifyingBasis': [
    '目前仍符合请愿依据（含获批后的重大变化）',
    'Still eligible on the basis, including changes since approval',
  ],
  'us.field.i485FiledOn': ['I-485 收件日', 'I-485 receipt date'],
  'us.field.i485ApplicantRole': [
    '在职业类 I-485 中的身份',
    'Role in the employment-based I-485',
  ],
  'us.field.visaAtFiling': [
    '递交时排期（递交表或 NVC 授权）',
    'Visa availability for filing (filing chart or NVC authorization)',
  ],
  'us.field.nvcFilingOpensOn': [
    '确认的 NVC 开放递件日',
    'Confirmed NVC submission opening date',
  ],
  'us.field.nvcDs260': ['DS-260 提交', 'DS-260 submission'],
  'us.field.nvcCivilDocuments': ['民事文件', 'Civil documents'],
  'us.field.entrySuspension10949Covered': [
    '是否为 Proclamation 10949 所列国家的国民',
    'National of a country listed in Proclamation 10949',
  ],
  'us.field.legacyExchangeVisitor': [
    `是否属于当时受约束的 ${historic212e.legacyExchangeActYear} 年美国交流法访问者`,
    `Were you a covered exchange visitor under the U.S. exchange act of ${historic212e.legacyExchangeActYear}?`,
  ],
  'us.field.historicalExchange': [
    '历史交流访问项目',
    'Historical exchange visitor program',
  ],
  'us.field.jStatusOn': [
    '以 J-1 入境或取得 J-1 身份的日期',
    'Date of J-1 admission or acquisition of J-1 status',
  ],
  'us.field.governmentFunding': [
    '交流项目是否获得适用的政府资助',
    'Did the exchange program receive qualifying government funding?',
  ],
  'us.field.listedSkill': [
    '项目领域是否列入当时适用的技能清单',
    'Was the program field listed on the applicable Skills List?',
  ],
  'us.field.graduateMedicalTraining': [
    '是否为接受研究生医学教育或培训而取得 J 身份',
    'Was J status acquired for graduate medical education or training?',
  ],
  'us.field.historical212eConfirmedOn': [
    '这项确认对应的阶段日期',
    'Date of the stage this evidence confirms',
  ],
  'us.field.historical212eFinding': [
    '该日的居住或豁免证据',
    'Residence or waiver evidence on that date',
  ],
  'us.field.waiverGrantedOn': ['豁免获批日期', 'Date the waiver was granted'],
  'us.field.waiverAuthority': [
    '豁免审批机关',
    'Authority that granted the waiver',
  ],
  'us.field.historical212eWaiverBasis': [
    '正式批准的豁免依据',
    'Basis of the granted waiver',
  ],
  'us.field.waiverServiceCompleted': [
    '截至该阶段，是否已履行豁免规定的服务条件',
    'Were the waiver’s service conditions fulfilled by this stage?',
  ],
  'us.field.entrySuspensionCovered': [
    '是否为 Proclamation 10998 所列国家的国民',
    'National of a country listed in Proclamation 10998',
  ],
  'us.field.entrySuspensionException': [
    'Proclamation 10998 的适用范围与例外',
    'Scope and exceptions under Proclamation 10998',
  ],
  'us.field.entrySuspension10949Exception': [
    'Proclamation 10949 的适用范围与例外',
    'Scope and exceptions under Proclamation 10949',
  ],
  'us.field.exchangeVisitor': [
    '是否曾持 J-1 或 J-2 交流访问者身份',
    'Have you held J-1 or J-2 exchange visitor status?',
  ],
  'us.field.homeResidence': [
    'I-485 核准时或移民签证签发时的 INA 212(e) 状态',
    'INA 212(e) status at I-485 approval or immigrant visa issuance',
  ],
  'us.field.homeResidenceAtFiling': [
    'I-485 收件时的 INA 212(e) 状态',
    'INA 212(e) status at I-485 receipt',
  ],
  'us.field.homeResidenceAtApplication': [
    '向领事官正式申请移民签证时的 INA 212(e) 状态',
    'INA 212(e) status at formal immigrant visa application before a consular officer',
  ],
  'us.field.visaAtFilingByMonth': [
    '按月份的递交表排期',
    'Filing chart by month',
  ],
  'us.field.month': ['月份', 'Month'],
  'us.field.availability': ['排期', 'Availability'],
  'us.field.visaAtDecision': [
    '裁决时排期（Final Action Dates）',
    'Visa availability at decision (Final Action Dates)',
  ],
  'us.field.visaAtDecisionByMonth': [
    '按月份的 Final Action Dates',
    'Final Action Dates by month',
  ],
  'us.field.visaInterviewOn': [
    '移民签证面谈日',
    'Immigrant visa interview date',
  ],
  'us.field.i485DecisionOn': [
    '预计 I-485 核准日',
    'Expected I-485 approval date',
  ],
  'us.field.visaDecisionOn': [
    '预计领馆裁决／签发日',
    'Expected visa adjudication / issuance date',
  ],
  'us.field.legalEntry': ['最近一次入境方式', 'Most recent entry'],
  'us.field.entryException': [
    '入境要求的例外已证明',
    'Entry requirement exception established',
  ],
  'us.field.otherAdjustmentBar': ['其他调整身份禁令', 'Other adjustment bars'],
  'us.field.qualifyingViolationsDays': [
    'I-485 收件时的累计违规天数',
    'Cumulative violation days at I-485 receipt',
  ],
  'us.field.lawfulNonimmigrantStatusAtFiling': [
    'I-485 收件时持合法非移民身份',
    'Lawful nonimmigrant status at I-485 receipt',
  ],
  'us.field.lawfulAdmissionFor245k': [
    'I-485 收件时基于合法入境在美（INA 245(k)）',
    'Present after a lawful admission at I-485 receipt (INA 245(k))',
  ],
  'us.field.discretion': ['裁量审查', 'Discretion'],
  'us.field.i485BasisTransfer': [
    'I-485 换基请求',
    'I-485 transfer of underlying basis',
  ],
  'us.field.transferApprovedOn': [
    '换基获批日期',
    'Date the transfer was granted',
  ],
  'us.field.originalPetition': [
    '原请愿（递交时）',
    'Original petition at filing',
  ],
  'us.field.originalFiledOn': [
    '原请愿收件日',
    'Original petition receipt date',
  ],
  'us.field.originalBasis': ['原调整依据', 'Original basis'],
  'us.field.qualifyingBasisAtFiling': [
    '递交时原依据符合（含所需批准）',
    'Original basis met at filing, including any required approval',
  ],
  'us.field.employmentOfferAtFiling': [
    '递交时原邀约有效且打算接受',
    'Original offer valid and intended to be accepted at filing',
  ],
  'us.field.abilityToPayAtFiling': [
    '原雇主至递交时有支付能力',
    'Original employer able to pay through filing',
  ],
  'us.field.originalVisaAtFiling': [
    '原请愿在递交月份的排期',
    'Original petition’s availability in the filing month',
  ],
  'us.field.originalEntryException': [
    '原依据下入境例外',
    'Entry exception under the original basis',
  ],
  'us.field.healthWaiverAtFiling': [
    '递交时健康豁免',
    'Health waiver at filing',
  ],
  'us.field.criminalWaiverAtFiling': [
    '递交时刑事豁免',
    'Criminal waiver at filing',
  ],
  'us.field.immigrationWaiverAtFiling': [
    '递交时移民违规豁免',
    'Immigration violation waiver at filing',
  ],
  'us.field.vawaUnlawfulPresenceExceptionAtFiling': [
    '递交时 VAWA 非法居留例外',
    'VAWA unlawful presence exception at filing',
  ],
  'us.field.supportExemption': ['I-864 法定豁免', 'I-864 statutory exemption'],
  'us.field.qualifyingQuarters': [
    '可计入的社保季度数',
    'Qualifying quarters of work',
  ],
  'us.field.exemptionEvidence': ['豁免证据', 'Exemption evidence'],
  'us.field.sponsorAge': ['担保人年龄', 'Sponsor’s age'],
  'us.field.relationshipToBeneficiary': [
    '担保人与受益人的关系',
    'Sponsor’s relationship to the beneficiary',
  ],
  'us.field.sponsorStatus': ['担保人身份', 'Sponsor’s status'],
  'us.field.supportBeneficiaryAge': ['受益人年龄', 'Beneficiary’s age'],
  'us.field.domiciledInUs': [
    '担保人在美国有住所（domicile）',
    'Sponsor domiciled in the U.S.',
  ],
  'us.field.affidavitSubmitted': [
    '已签署并提交 I-864',
    'I-864 signed and submitted',
  ],
  'us.field.household': ['担保人家庭', 'Sponsor’s household'],
  'us.field.region': ['所在地区', 'Region'],
  'us.field.householdSize': ['家庭人数', 'Household size'],
  'us.field.householdIncomeUsd': [
    '家庭年收入（美元）',
    'Household income (USD per year)',
  ],
  'us.field.activeDuty': [
    '担保人为现役军人，担保配偶或子女',
    'Sponsor on active duty, sponsoring a spouse or child',
  ],
  'us.field.qualifyingAssetsUsd': [
    '可计入的净资产（美元）',
    'Qualifying net assets (USD)',
  ],
  'us.field.orphanException': ['孤儿领养例外', 'Orphan adoption exception'],
  'us.field.jointSponsor': [
    '有独立合格的共同担保人',
    'Independently qualified joint sponsor',
  ],
  'us.field.classAHealth': [
    '无 A 类健康状况或已获处理',
    'No Class A condition, or resolved',
  ],
  'us.field.vaccines': ['疫苗要求', 'Vaccination requirements'],
  'us.field.medicalEvidence': ['体检报告（I-693）', 'Medical report (I-693)'],
  'us.field.i693SignedOn': [
    'I-693 医生签署日',
    'I-693 civil surgeon signature date',
  ],
  'us.field.i693LinkedToAnotherClosedCase': [
    'I-693 曾用于另一宗已结案件',
    'I-693 linked to another closed case',
  ],
  'us.field.i693AtFiling': [
    '随 I-485 提交的原体检报告',
    'Original medical report filed with I-485',
  ],
  'us.field.i693AtDecision': [
    '裁决所用的补充体检报告',
    'Supplemental medical report used at decision',
  ],
  'us.field.healthWaiver': ['健康豁免', 'Health waiver'],
  'us.field.publicChargeExempt': [
    '本申请免于公共负担审查',
    'Exempt from public charge for this application',
  ],
  'us.field.publicCharge': ['公共负担审查', 'Public charge assessment'],
  'us.field.benefits': ['领取的公共福利', 'Public benefits received'],
  'us.field.crime': ['刑事记录', 'Criminal record'],
  'us.field.criminalOtherGround': [
    '其他刑事不予入境事由已排除',
    'Other criminal grounds cleared',
  ],
  'us.field.drugTraffickingBar': [
    '有毒品走私事由',
    'Drug trafficking ground applies',
  ],
  'us.field.criminalWaiver': ['刑事豁免', 'Criminal waiver'],
  'us.field.securityGround': ['安全相关事由', 'Security-related grounds'],
  'us.field.immigrationFraud': [
    '曾以欺诈或虚假陈述获取移民利益',
    'Fraud or misrepresentation for an immigration benefit',
  ],
  'us.field.falseCitizenship': [
    '曾冒称美国公民',
    'False claim to U.S. citizenship',
  ],
  'us.field.falseCitizenshipException': [
    '冒称公民的法定例外适用',
    'Statutory exception to the false claim applies',
  ],
  'us.field.unlawfulDeparture': [
    '非法居留后离境（INA 212(a)(9)(B)）',
    'Departure after unlawful presence (INA 212(a)(9)(B))',
  ],
  'us.field.leftOn': ['离境日期', 'Departure date'],
  'us.field.advanceParoleOrTps': [
    '离境前已取得 advance parole 文件或 TPS 旅行许可',
    'Had an advance parole document or TPS travel authorization before leaving',
  ],
  'us.field.qualifyingDays': [
    '离境前累计非法居留天数',
    'Unlawful presence days before departure',
  ],
  'us.field.voluntaryBeforeProceedings': [
    '在程序开始前自愿离境',
    'Left voluntarily before proceedings began',
  ],
  'us.field.vawaUnlawfulPresenceException': [
    'VAWA 非法居留例外',
    'VAWA unlawful presence exception',
  ],
  'us.field.unlawfulReentryBar': [
    '仍受非法再入境永久禁令（INA 212(a)(9)(C)）',
    'Still barred for unlawful reentry (INA 212(a)(9)(C))',
  ],
  'us.field.otherInadmissibility': [
    '其他不予入境事由已排除（整体）',
    'Other inadmissibility grounds cleared (overall)',
  ],
  'us.field.otherInadmissibilityByGround': [
    '按款项的其他不予入境事由',
    'Other inadmissibility ground',
  ],
  'us.field.ground': ['INA 212(a) 款项', 'INA 212(a) paragraph'],
  'us.field.groundFinding': ['结论', 'Finding'],
  'us.field.immigrationWaiver': [
    '移民违规豁免',
    'Immigration violation waiver',
  ],
  'us.field.channel': ['递交渠道', 'Filing channel'],
  'us.field.filingOn': ['递交或邮戳日期', 'Filing or postmark date'],
  'us.field.i485FeeFilingOn': [
    'I-485 递交或邮戳日期',
    'I-485 filing or postmark date',
  ],
  'us.field.eb5FilingOn': [
    '本次 EB-5 表格的邮戳日期',
    'Postmark date for this EB-5 form',
  ],
  'us.field.i829FilingOn': ['I-829 邮戳日期', 'I-829 postmark date'],
  'us.field.hr1FilingOn': [
    '这项 H.R. 1 费用的纸件邮戳日或网申提交日',
    'Postmark or online submission date for this H.R. 1 fee',
  ],
  'us.field.onlineCategoryAvailable': [
    '该表格和类别可以网申',
    'Online filing available for the form and category',
  ],
  'us.field.relief': ['费用减免', 'Fee relief'],
  'us.field.feeHousehold': ['家庭收入', 'Household income'],
  'us.field.receivesMeansTestedBenefit': [
    '正在领取资检福利',
    'Receiving a means-tested benefit',
  ],
  'us.field.extremeFinancialHardship': [
    '极端经济困难',
    'Extreme financial hardship',
  ],
  'us.field.applyingWithParent': [
    '与父母一同递交 I-485（儿童费率）',
    'Filing I-485 with a parent (child fee)',
  ],
  'us.field.premiumProcessing': [
    '申请加急处理（I-907）',
    'Premium processing (I-907)',
  ],
  'us.field.eb5Amendment': [
    '递交的是 I-526E 修订或 I-527 吗？',
    'Are you filing an I-526E amendment or Form I-527?',
  ],
  'us.field.eb5AmendmentForm': ['修订所用表格', 'Form used for the amendment'],
  'us.field.specialFeeExemption': [
    '属于法定免费类别',
    'In a statutory fee-exempt category',
  ],
  'us.field.adjustmentSupplementA': [
    '附 I-485 Supplement A（245(i)）',
    'I-485 Supplement A (245(i))',
  ],
  'us.field.consularFeeCategory': [
    '移民签证费类别',
    'Immigrant visa fee category',
  ],
  'us.field.travelForm': ['出行证件申请', 'Travel document application'],
  'us.field.hr1': ['H.R. 1 附加费项目', 'H.R. 1 fee item'],
  'us.field.paroleGrantedOn': [
    '本次实际获准假释的日期',
    'Date of the actual parole grant being assessed',
  ],
  'us.hint.paroleGrantedOn': [
    '填本次获准假释的日期。若尚未获准或日期不确定，请留空。',
    'Enter the date of this grant of parole. Leave it blank if parole has yet to be granted or you are unsure of the date.',
  ],
  'us.field.paroleAdjustmentReturn': [
    '本次是否在临时旅行后返美时获准假释，且你在当时是依据 INA §245 合法提出调整身份申请的人？',
    'Was this grant of parole on your return to the U.S. after temporary travel abroad, and were you a lawful applicant for adjustment of status under INA §245 at the time?',
  ],
  'us.hint.paroleAdjustmentReturn': [
    '只按上面日期的这次假释回答。两项都满足选“是”，确定有任一项不满足选“否”。如无法确认，请留空。旧旅行文件或返美答项须重新确认。',
    'Answer only for the grant on the date above. Select Yes if both conditions apply and No if either is known to be false. Leave it blank if unsure. Confirm again if you answered an earlier travel-document or return question.',
  ],
  'us.hint.simulationDate': [
    '按这一天判断能否递交或返美，默认今天。',
    'Eligibility to file or return is tested on this date. It starts as today.',
  ],
  'us.hint.pathway': [
    '亲属和职业移民已包含调整身份或领馆程序的核对。“调整身份或领馆移民签证”用于 VAWA、SIJ、245(i) 等其他依据。',
    'Family and employment pathways include the adjustment or consular checks. Use adjustment or consular immigrant visa for other bases such as VAWA, SIJ or 245(i).',
  ],
  'us.hint.dateOfBirth': [
    '用于年龄条件、英语例外、儿童费率和换卡。',
    'Used for age requirements, English exceptions, child fees and card renewal.',
  ],
  'us.hint.entrySuspension10949Covered': [
    `完全暂停：阿富汗、缅甸、乍得、刚果共和国、赤道几内亚、厄立特里亚、海地、伊朗、利比亚、索马里、苏丹、也门。部分暂停：布隆迪、古巴、老挝、塞拉利昂、多哥、土库曼斯坦、委内瑞拉。两份名单均覆盖移民签证。完全暂停还覆盖所有非移民签证，部分暂停覆盖 ${suspension10949.partialNonimmigrantVisas.join('、')}，其他非移民签证在法律允许范围内缩短有效期。只记录本人是否在名单内。`,
    `Full suspension: ${suspension10949.full.join(', ')}. Partial suspension: ${suspension10949.partial.join(', ')}. Both lists cover immigrant visas. Full suspension also covers all nonimmigrant visas. Partial suspension covers ${suspension10949.partialNonimmigrantVisas.join(', ')}; other nonimmigrant visa validity is reduced as permitted by law. Only your membership of the list is recorded.`,
  ],
  'us.hint.entrySuspension10949Exception': [
    `按 ${suspension10949.effective} 公告生效时的情况和本次签证回答。§4(b) 例外包括美国永久居民、持非受限国护照出行的双重国籍者、公告所指的大型体育赛事参与者及其直系亲属、${suspension10949.familyVisas.join('、')}（须有明确可信的身份及亲属关系证据）、收养签证（${suspension10949.adoptionVisas.join('、')}）、阿富汗 SIV、美国政府雇员 SIV、伊朗受迫害的少数族裔及宗教少数群体的移民签证。持有效 ${suspension10949.diplomaticVisas.join('、')} 出行的例外只适用于该非移民签证。§6(d) 排除已获美国庇护者、已入境难民、已获 withholding of removal 或 CAT 保护者。已获司法部长或国务卿国家利益例外也选“有适用的例外”。个案豁免尚未决定时选择待决定。按 §4(a)，生效时身处美国境内或持任何有效美国签证的人不在暂停范围内，请选择生效日选项。无法确认适用范围或例外时请留空。`,
    `Answer for this visa and your circumstances at the proclamation’s effective date, ${suspension10949.effective}. Section 4(b) covers U.S. permanent residents, dual nationals travelling on a passport of a country outside the lists, qualifying major sporting participants and immediate relatives, ${suspension10949.familyVisas.join(', ')} with clear and convincing identity and relationship evidence, adoption visas (${suspension10949.adoptionVisas.join(', ')}), Afghan SIVs, U.S. government employee SIVs, and immigrant visas for persecuted ethnic and religious minorities in Iran. Travel on valid ${suspension10949.diplomaticVisas.join(', ')} is excepted for that nonimmigrant visa. Section 6(d) excludes people granted U.S. asylum, refugees already admitted, and people granted withholding of removal or CAT protection. A national interest exception already granted by the Attorney General or the Secretary of State also counts. Choose pending if the individual exception has yet to be decided. Under section 4(a), select the effective-date option if you were in the U.S. or held any valid U.S. visa when the proclamation took effect. Leave the answer blank if you cannot confirm the scope or an exception.`,
  ],
  'us.hint.legacyExchangeVisitor': [
    `如按旧交流法在 ${historic212e.legacyAcquiredAfter} 之后以交流访问者入境或取得该身份，或在 ${historic212e.legacyExtensionAfter} 之后获准延长交流访问身份，选“是”。确定这些条件都不符合时选“否”，档案不能确认时留空。`,
    `Choose Yes if you were admitted as an exchange visitor or acquired exchange visitor status under the older act after ${historic212e.legacyAcquiredAfter}, or were granted an extension of that stay after ${historic212e.legacyExtensionAfter}. Choose No if you know none of these applies. Leave this blank if the records are unclear.`,
  ],
  'us.hint.historicalJStatusOn': [
    '填写用于判断本案的 J-1 项目入境或取得身份日期。J-2 配偶或子女填写对应 J-1 主申请人的日期。有多个项目且适用规则不明时请留空。',
    'Use the date of J-1 admission or acquisition for the relevant program. A J-2 spouse or child should use the principal J-1’s date. If multiple programs make the applicable rule unclear, leave this blank.',
  ],
  'us.hint.historicalGovernmentFunding': [
    '包括美国政府机构、国籍国或最后居住国政府直接或间接提供的全部或部分项目资助。J-2 按对应 J-1 项目回答。',
    'Include direct or indirect funding of all or part of the program by a U.S. government agency or the government of the country of nationality or last residence. For J-2, answer for the corresponding J-1 program.',
  ],
  'us.hint.historicalListedSkill': [
    `第一版技能清单自 ${historic212e.firstSkillsListFrom} 生效。按入境或取得 J 身份时对应国别及领域的当期清单回答，无法核实时留空。`,
    `The first Skills List took effect on ${historic212e.firstSkillsListFrom}. Use the country and field on the list applicable at admission or acquisition of J status. Leave this blank if you cannot verify it.`,
  ],
  'us.hint.historicalGraduateMedicalTraining': [
    `医学培训事由自 ${historic212e.medicalScopeFrom} 起适用。教学、观察或研究等是否涉及医学培训无法核实时，请留空。`,
    `The graduate medical training ground applies from ${historic212e.medicalScopeFrom}. Leave this blank if you cannot verify whether activities such as teaching, observation or research constituted graduate medical training.`,
  ],
  'us.hint.historical212eConfirmedOn': [
    '填写本项对应的收件、面谈、核准或签发日期。日期改变后，请按新日期重新核对证据和确认日期。',
    'Enter the receipt, interview, approval or issuance date for this stage. If that date changes, review the evidence and confirm it for the new date.',
  ],
  'us.hint.historical212eFinding': [
    `“已履行”指项目结束且离开美国后，在当时适用的国籍国或最后居住国累计居住并实际在场满 ${years} 年。仅在国务院已认定时选择获认可的第三国居住。豁免须有主管机关的批准决定。历史记录、不同国籍与居住国、政府外派或多个交流项目使适用性不清楚时请选择待确认。`,
    `Fulfilment requires ${years} years of aggregate residence and physical presence in the applicable country of nationality or last residence after ending the program and leaving the U.S. Choose approved third-country residence only if the State Department made that finding. A waiver requires a grant from the responsible authority. Choose to confirm if the historical record, different countries of nationality and residence, government-directed service or multiple exchange programs make the outcome unclear.`,
  ],
  'us.hint.entrySuspensionCovered': [
    '所列国家：阿富汗、安哥拉、安提瓜和巴布达、贝宁、布基纳法索、缅甸、布隆迪、乍得、刚果共和国、科特迪瓦、古巴、多米尼克、赤道几内亚、厄立特里亚、加蓬、冈比亚、海地、伊朗、老挝、利比亚、马拉维、马里、毛里塔尼亚、尼日尔、尼日利亚、塞内加尔、塞拉利昂、索马里、南苏丹、苏丹、叙利亚、坦桑尼亚、多哥、汤加、土库曼斯坦、委内瑞拉、也门、赞比亚、津巴布韦。本次使用巴勒斯坦权力机构签发或背书的旅行证件赴美的，也选“是”。按本人情况回答；同行家属的国籍、证件与例外可能不同，须各自评估。只问是否属于名单，不记录具体国籍；答案只保存在本机和你自己复制的分享链接里。',
    'Listed countries: Afghanistan, Angola, Antigua and Barbuda, Benin, Burkina Faso, Burma, Burundi, Chad, Republic of the Congo, Cote d’Ivoire, Cuba, Dominica, Equatorial Guinea, Eritrea, Gabon, The Gambia, Haiti, Iran, Laos, Libya, Malawi, Mali, Mauritania, Niger, Nigeria, Senegal, Sierra Leone, Somalia, South Sudan, Sudan, Syria, Tanzania, Togo, Tonga, Turkmenistan, Venezuela, Yemen, Zambia, Zimbabwe. Also choose “Yes” if you are using travel documents issued or endorsed by the Palestinian Authority for this trip to the United States. Answer for yourself; accompanying family members may have a different nationality, documents or exception and are assessed separately. Only membership of the list is asked, not your nationality. The answer stays on this device and in any share link you copy yourself.',
  ],
  'us.hint.entrySuspensionException': [
    `公告的例外与不适用情形：§6(b)(i) 美国永久居民；§6(b)(ii) 双重国籍，以非受限国护照出行；§6(b)(iii) 持有效的 A-1、A-2、C-2、C-3、G-1 至 G-4、NATO-1 至 NATO-6 非移民签证出行，只适用于以这些签证出行，不适用于另办的移民签证；§6(b)(iv) 赴美参加世界杯、奥运会或国务卿认定的其他大型体育赛事的运动员、运动队成员、教练、必要支持人员及其直系亲属；§6(b)(v) 美国政府雇员特殊移民签证（INA 101(a)(27)(D)）；§6(b)(vi) 在伊朗受迫害的少数族裔或宗教少数群体的移民签证；§6(d)–(f) 已获司法部长、国务卿或国土安全部长的个案国家利益例外；§8(d) 已获美国庇护或已作为难民入境。符合任一项选“有适用的例外”，只记录是否有，不记录是哪一项。亲属移民签证已不再整体例外。§8(c) 只保护生效日前已签发的签证本身不被撤销，不是另办移民签证的例外。按 §6(a)，如确认公告在 ${suspension10998.effective} 生效时身处美国境内或持有有效美国签证，请选择生效日选项。无法确认范围或例外时请留空。`,
    `Exceptions and exclusions in the proclamation: §6(b)(i) U.S. lawful permanent residents; §6(b)(ii) dual nationals travelling on a passport of a country not listed; §6(b)(iii) travelling on a valid A-1, A-2, C-2, C-3, G-1 to G-4 or NATO-1 to NATO-6 nonimmigrant visa, which covers travel on that visa only, not a separate immigrant visa; §6(b)(iv) an athlete or member of an athletic team, including coaches, necessary support staff and immediate relatives, travelling for the World Cup, the Olympics or another major sporting event the Secretary of State determines; §6(b)(v) special immigrant visas for U.S. Government employees (INA 101(a)(27)(D)); §6(b)(vi) immigrant visas for ethnic and religious minorities facing persecution in Iran; §6(d)–(f) a case-by-case national interest exception granted by the Attorney General, the Secretary of State or the Secretary of Homeland Security; §8(d) people granted asylum by the United States or refugees already admitted. If any applies, choose “An exception applies”; only that one applies is recorded, not which. Family-based immigrant visas are no longer a general exception. §8(c) protects only a visa issued before the effective date from being revoked; it is not an exception for a separate immigrant visa. Under §6(a), select the effective-date option if you can confirm you were in the United States or held a valid U.S. visa when this proclamation took effect on ${suspension10998.effective}. Leave the answer blank if you cannot confirm the scope or an exception.`,
  ],
  'us.hint.exchangeVisitor': [
    '曾以 J-1 交流访问者或其 J-2 配偶、子女身份入境，或入境后转为这一身份的，选“是”。只用于判断 INA 212(e) 的两年本国居住要求。',
    'Choose Yes if you were admitted as a J-1 exchange visitor or a J-2 spouse or child, or changed to that status after admission. This is used only for the INA 212(e) two-year home residence requirement.',
  ],
  'us.hint.homeResidenceAtFiling': [
    '填写这份 I-485 收件当天已有的状态。后来履行的居住期或取得的豁免不能用来确认递交时已符合资格。',
    'Use the status on the date this I-485 was received. Residence completed or a waiver obtained later cannot establish eligibility at filing.',
  ],
  'us.hint.homeResidenceAtApplication': [
    '填写在领事官面前正式签署并提交移民签证申请时的状态。NVC 预处理期间提交 DS-260 与正式申请是两个阶段。面谈后才取得的豁免应填在签发时的状态中。',
    'Use the status when you formally executed the immigrant visa application before a consular officer. Submitting the DS-260 during NVC pre-processing is a separate stage. Record a waiver obtained after the interview in the issuance answer.',
  ],
  'us.hint.homeResidence': [
    `J-1 若接受美国政府机构或本国政府全部或部分、直接或间接资助，在入境或取得 J 身份时所学领域在适用的交流访问者技能清单上，或为接受研究生医学教育或培训而来，便可能受约束。受约束者的 J-2 配偶及子女同受约束。自 ${skillsListFrom} 起，所属国从新版清单移除后，旧清单本身不再构成限制。填写该阶段已有的状态。拟递交 I-485 且未填写裁决日时，请填模拟收件日的状态。已满足：项目结束并离美后，在适用本国累计居住并实际在场满两年。国籍国与入境或取得 J 身份时的最后合法永久居住国不同时，以后者为准。因政府资助或技能清单受约束的，核对资助国或清单指定国。项目结束后，政府雇员、军人或职业外交人员应本国政府要求在美国或第三国服务的时间可能计入，须向国务院个案确认。已获有效豁免：国土安全部已批准，且适用的服务条件已履行。豁免途径包括联邦机构请求、美国公民或永久居民配偶或子女的特殊困难、回国会受迫害、本国政府无异议声明（研究生医学培训者不适用）和州卫生部门请求。联邦机构或州卫生部门为研究生医学培训者请求的豁免受 INA 214(l) 约束。州卫生部门豁免的规定服务未完成时，不能申请永久居民身份或移民签证。不清楚适用性、居住期或服务条件的，选择相应的待确认选项。`,
    `A J-1 may be subject if the program was financed directly or indirectly, in whole or in part, by a U.S. or home-country government agency, if their field was on the applicable Exchange Visitor Skills List at admission or acquisition of J status, or if they came for graduate medical education or training. A subject J-1’s J-2 spouse and children are also subject. From ${skillsListFrom}, removal from the Skills List ends the restriction based on the previous listing alone. Use the status at the stage being assessed. If you plan to file I-485 and have no decision date, use your status at the simulated receipt. Fulfilled: after completing the program and leaving the U.S., you resided and were physically present for an aggregate of two years in the applicable home country. If your country of nationality differs from your last legal permanent residence when admitted in or acquiring J status, use the latter. If subject due to government funding or the Skills List, check the funding or designated country. Service in the U.S. or a third country after the program may count for government employees, military personnel or career diplomats sent by their home government, subject to individual State Department confirmation. An effective waiver requires DHS approval and fulfilment of any applicable service conditions. Waiver grounds include a federal agency request, exceptional hardship to a U.S. citizen or permanent resident spouse or child, persecution on return, a home-government no-objection statement (unavailable for graduate medical trainees), and a state health department request. INA 214(l) applies to federal or state health department requests for graduate medical trainees. Until the prescribed service under a state health department waiver is completed, you cannot apply for permanent residence or an immigrant visa. Use an uncertainty option if you cannot confirm applicability, residence or the waiver conditions.`,
  ],
  'us.hint.process': [
    '在美国境内递交 I-485，或经 NVC 和领馆办理移民签证。',
    'File Form I-485 in the U.S., or apply for an immigrant visa through NVC and a consulate.',
  ],
  'us.hint.adjustmentBasis': [
    '亲属路径只在 VAWA 依据、职业路径只在 SIJ 依据时需要另选。',
    'For the family pathway, choose this only for a VAWA basis. For the employment pathway, choose it only for an SIJ basis.',
  ],
  'us.hint.permanentResident': [
    '条件绿卡也填你本人取得条件身份的那天。',
    'For a conditional green card, enter the date you got conditional status.',
  ],
  'us.hint.conditional': [
    '结婚未满规定年限时取得的婚姻绿卡，以及 EB-5 绿卡，为条件绿卡。',
    'Green cards through a recent marriage, or through EB-5, are conditional.',
  ],
  'us.hint.principalConditional': [
    '如通过父母或投资人取得条件绿卡，请填其取得条件居留的日期。两人的日期可以不同。',
    'If you obtained conditional status through a parent or investor, enter the date they obtained it. The two dates may differ.',
  ],
  'us.hint.separatePetition': [
    '家属未列入主申请人的申请时选“是”。I-829 也包括适用的前配偶。',
    'Choose Yes if a family member is filing separately. For I-829, this includes qualifying former spouses.',
  ],
  'us.hint.spouseCitizenSince': [
    '出生即为公民可留空。',
    'Leave blank if your spouse is a citizen by birth.',
  ],
  'us.hint.returned': [
    '计划中的行程也可以填。',
    'Planned trips can be included.',
  ],
  'us.hint.i485Travel': [
    `只适用于递交 I-485 之后、裁决之前的出境。自 ${presence.authorizedTravelCountsFrom} 起，持 advance parole 文件或 TPS 旅行许可出境，出境前非法居留超过 ${presence.shortDays} 天的，也会触发 ${presence.shortBarYears} 年或 ${presence.longBarYears} 年禁令；持难民旅行证件出境的，不论日期都算。有这类情形的，请在“不予入境事由”一步同时填写“非法居留后离境”。`,
    `Only for trips after I-485 filing and before the decision. From ${presence.authorizedTravelCountsFrom}, leaving with an advance parole document or TPS travel authorization also triggers the ${presence.shortBarYears}-year or ${presence.longBarYears}-year bar after more than ${presence.shortDays} days of unlawful presence. Leaving with a refugee travel document counts whatever the date. If either applies to you, also complete “Departure after unlawful presence” in the grounds of inadmissibility step.`,
  ],
  'us.hint.trips': [
    '取得绿卡后（或 I-485 待决期间）每次离开美国填一行。',
    'Add a row for each time you left the United States after becoming a permanent resident, or while your I-485 is pending.',
  ],
  'us.hint.stateResidenceFrom': [
    '入籍须在递交前在该州或 USCIS 辖区住满规定时间。提前递交的，法规允许到面谈前住满，但 N-400 填表说明要求递交时就住满，没住满可能被退件。',
    'Naturalization requires a minimum period in the state or USCIS district before filing. If you file early, the regulations let you complete it by the interview, but the Form N-400 instructions require it when you file and an application without it may be rejected.',
  ],
  'us.hint.livedTogetherRequiredPeriod': [
    '按预计递交日往前数。婚后一直同住、只是年数还没满的，选“已确认符合”，年数由结婚日期计算。',
    'Counted back from the expected filing date. If you have lived together since the wedding and only the years are still running, choose “Confirmed: met”. The years are worked out from the marriage date.',
  ],
  // 8 U.S.C. 1430(a) (SRC-079).
  'us.hint.spouseCitizenRequiredPeriod': [
    `法定期间是递交 N-400 之前的 ${spouseYears} 年（INA 319(a)）。这段时间里配偶一直是美国公民的，选“是”，出生就是公民的也选“是”；其中有一段还不是公民的，选“否”。配偶入籍还不满 ${spouseYears} 年的，选“否”，并填好“配偶成为美国公民的日期”，从哪天起满 ${spouseYears} 年由它计算。`,
    `The required period is the ${spouseYears} years before Form N-400 is filed (INA 319(a)). Choose Yes if your spouse was a U.S. citizen for all of it, which includes a citizen by birth, and No if they were not yet a citizen for part of it. If your spouse naturalized less than ${spouseYears} years ago, choose No and enter the “Date your spouse became a U.S. citizen”. The day the ${spouseYears} years are complete is worked out from it.`,
  ],
  'us.hint.interviewOn': [
    '提前递交时，辖区居住按面谈日核对。尚无面谈通知可留空。',
    'For early filing, district residence is checked at the interview. Leave blank if not scheduled.',
  ],
  'us.hint.lprResidenceYears': [
    '用于按年龄和永居年数适用的英语与公民考试例外。',
    'Used for the English and civics exceptions based on age and years as a permanent resident.',
  ],
  'us.hint.goodMoralCharacter': [
    '这是对整个记录的整体结论。下列具体禁令会另行核对。',
    'This is the overall finding on the whole record. The specific bars below are checked separately.',
  ],
  'us.hint.crime': [
    '按美国移民法的分类填写，没有记录可填 0。',
    'Use classifications under U.S. immigration law. Enter 0 if there are none.',
  ],
  // Why naturalization asks about these: 12 USCIS-PM F.5 (SRC-293);
  // 8 U.S.C. 1424(a)(2), (c)–(d) (SRC-294); 50 U.S.C. 3802 and 12 USCIS-PM
  // D.7(B) (SRC-295).
  'us.hint.statutoryPeriodCrime': [
    '入籍要求法定期间内品格良好，这些记录会影响结论。没有任何记录的，点“确认没有记录”。有记录的按美国移民法的分类填写，没有的项目填 0。',
    'Naturalization requires good moral character during the statutory period, and these records affect that finding. If you have no record at all, choose “Confirm there are none”. Otherwise use classifications under U.S. immigration law and enter 0 where there is nothing to report.',
  ],
  'us.hint.party': [
    `入籍时会审查党籍。递交前 ${partyRule.naturalizationYears} 年内（到宣誓为止）是或曾是共产党或其他极权政党党员的，可能不能入籍。非自愿加入、${partyRule.minimumAge} 岁前已退出、依法律自动成为党员，或为取得工作、口粮等生活必需而加入的除外。`,
    `Party membership is reviewed for naturalization. You may not be able to naturalize if you were a member of a communist or other totalitarian party at any time from ${partyRule.naturalizationYears} years before filing through the oath. Exceptions cover membership that was involuntary, ended before age ${partyRule.minimumAge}, was automatic by law, or was needed for work, food rations or other essentials of living.`,
  ],
  // SRC-294, 8 CFR 313.3(c)(2), which is for naturalization only.
  'us.hint.partyException': [
    '“依法律自动成为党员”和“为获取生活必需”两项，对曾任党内职务、或了解并认同其主张的人不适用（8 CFR 313.3(c)(2)）。',
    '“By operation of law” and “For necessities of life” do not apply if you held a party position, or were aware of and believed in the party’s doctrines (8 CFR 313.3(c)(2)).',
  ],
  'us.hint.selectiveService': [
    `年满 ${selective.startAge} 岁、未满 ${selective.endAge} 岁时住在美国的男性须登记，明知须登记而故意不登记会影响入籍。${selective.automaticFrom} 起改为自动登记。选“无须登记”的情形：女性；这段年龄没有住在美国；这段年龄在美国期间一直持有效的非移民身份。`,
    `Men living in the United States must register from age ${selective.startAge} until they turn ${selective.endAge}. A knowing and willful failure to register affects naturalization. From ${selective.automaticFrom}, registration is automatic. Choose “Not required to register” if you are a woman, did not live in the U.S. at those ages, or held lawful nonimmigrant status the whole time you were in the U.S. at those ages.`,
  ],
  'us.hint.addressReportedOn': [
    '填直接向 USCIS 报备的日期（网上办理或邮寄 AR-11）。只在邮局改地址的，选“尚未报备”。',
    'Enter the date you reported to USCIS directly, online or by mailing Form AR-11. If you only changed your address with the Postal Service, choose “Not reported”.',
  ],
  'us.hint.admissionTriggers': [
    '例如放弃身份、境外犯罪或未经查验入境。离境时长按出入境记录另行计算。',
    'For example abandonment, an offense abroad or entry without inspection. Time abroad is calculated separately from your trips.',
  ],
  'us.hint.returnDocument': [
    '离境未超过规定时长时可凭有效绿卡返美，时限在结果中另行核对。绿卡已过期、也没有收据延期的，仍选“绿卡”，下一题填“否”。',
    'A valid green card can be used to return after a shorter absence. The time limit is checked separately in the results. If your green card has expired and no receipt notice extends it, still choose Green card and answer No to the next question.',
  ],
  'us.hint.petitionerDeployed': [
    '联名 I-751 通常须有配偶签名。例外：配偶是美国公民、正随美军现役派驻境外的，没有签名也会受理，但要附派驻证明。持绿卡的配偶和文职雇员不算。',
    'A joint Form I-751 normally needs the spouse’s signature. USCIS makes an exception for a U.S. citizen spouse deployed abroad on active duty with the U.S. armed forces if you include evidence of the assignment. It does not cover a spouse with a green card or a civilian employee.',
  ],
  'us.hint.overseasOrders': [
    `按所填日期，I-751 的 ${filingDays} 天递交期已经过了。这段时间里，你、一起递交的配偶或继父母奉美军或联邦政府命令驻外的，选“是”。递交期在驻外期间暂停计算，驻外期间也可以递交。`,
    `By the dates entered, the ${filingDays}-day filing period for Form I-751 has passed. Choose Yes if you, the spouse filing with you or a stepparent was abroad on U.S. military or federal government orders during that time. The period is suspended during the posting, and the petition can also be filed then.`,
  ],
  'us.hint.overseasLastPosting': [
    '如果有多段奉令驻外的经历，前后相接的请合成一段填写；不相接的，请填写在原递交期截止当天或以前开始的最后一段的起止日期。其他派驻也可能使 I-751 的递交期暂停，请保留派驻命令和行程证明。如果结果显示逾期，请先向 USCIS 核实。',
    'If you had more than one posting on official orders, enter postings that follow on from each other as one. Otherwise enter the dates of the last posting that began on or before the original filing deadline. Other postings may also suspend the Form I-751 filing period, so keep the orders and travel records. If the result says you are late, check with USCIS.',
  ],
  'us.hint.officialOrders': [
    `选“是”的两种情形：本人是美国政府雇员或军人，奉令驻外；或者配偶、父母奉令驻外期间你住在境外，并先于他们返美、与他们同行，或在他们返美后 ${followingMonths} 个月内返美。这时绿卡过期或离境满 ${greenCardYears} 年也能用。`,
    `Choose Yes if you are a U.S. government employee or service member who was abroad on official orders. Also choose Yes if you lived abroad while your spouse or parent was posted on such orders, and you return before them, with them or within ${followingMonths} months after them. The green card then works even if it has expired or you were away for ${greenCardYears} year or more.`,
  ],
  'us.hint.abandonment': [
    '例如保留住所、工作、报税及离境目的的证据。',
    'For example evidence of a home, work, tax filing and the purpose of the trip.',
  ],
  'us.hint.petitionerAtFiling': [
    '请愿人在 I-130 收件后身份有变时填写。',
    'Enter if the petitioner’s status changed after I-130 receipt.',
  ],
  'us.hint.cspaAge': [
    '用于子女类别的年龄认定。尚待个案认定时选“待决／待审”。',
    'Used for child categories. Choose pending if it awaits a case finding.',
  ],
  'us.hint.i140FiledOn': [
    '已递交时填写实际收件日。',
    'Enter the actual receipt date if filed.',
  ],
  'us.hint.priorityDate': [
    '普通 PERM 的优先日是 ETA-9089 收件日，其他类别是 I-140 收件日。缺少这些收件日时填写本请愿的优先日。',
    'Ordinary PERM cases use the ETA-9089 receipt date; other categories use the I-140 receipt date. Enter this petition’s priority date if those receipts are not available.',
  ],
  'us.hint.relativePetitioner': [
    '亲属作为雇主或持股达到规定比例时需要 I-864。',
    'Form I-864 applies when a relative is the employer or owns the required share.',
  ],
  'us.hint.initialSupplementJ': [
    'I-140 已获批时，主申请人首次递交 I-485 须附 Supplement J。',
    'With an approved I-140, the principal applicant includes Supplement J with the initial I-485.',
  ],
  'us.hint.jobPortability': [
    '只在 I-485 待决后更换雇主或职位时填写。',
    'Only if you change employer or job while the I-485 is pending.',
  ],
  'us.hint.laborCertificationFiledOn': [
    '招聘和通知时间按这一天核对。',
    'Recruitment and notice timing are checked against this date.',
  ],
  'us.hint.wageYears': [
    '从优先日所在年度起每年至少一条。同一年分开填写时，各条记录的期间不要重叠；年初至今的累计记录用相同的开始日。',
    'Add at least one entry for each year from the priority-date year. When a year has several entries, their periods must not overlap. Year-to-date entries share the same start date.',
  ],
  'us.hint.wageFrom': [
    '留空表示 1 月 1 日。未获准按比例核算时，优先日所在年度的净收入从 1 月 1 日起填写；按比例核算被拒时，当年所有记录都从 1 月 1 日起。',
    'Blank means 1 January. Without accepted proration, net income for the priority-date year starts on 1 January. If proration was refused, every entry for that year starts on 1 January.',
  ],
  'us.hint.wageThrough': [
    '留空表示年末；在“年度记录覆盖至”所在的年度，表示该日期（未填时为评估日）。',
    'Blank means the end of the year. In the year of “Annual records cover through”, it means that date (or the assessment date if that is blank).',
  ],
  'us.hint.priorityYearProration': [
    'USCIS 按个案接受后，优先日所在年度可只核对优先日之后的部分。',
    'If USCIS accepts it for the case, only the part of the priority-date year after the priority date is checked.',
  ],
  'us.hint.presenceDays': [
    '不含在境外的整天。',
    'Exclude full days spent abroad.',
  ],
  'us.hint.i485PendingEvents': [
    '例如请愿依据丧失、身份到期或新出现的不予入境事由。',
    'For example loss of the qualifying basis, status expiry or a new inadmissibility ground.',
  ],
  'us.hint.petitionStatus': [
    '已获批但不记得收件日也选“已获批”。与 I-485 同时递交选“与 I-485 一同递交”。',
    'Choose approved even if you do not know the receipt date. Choose filed with I-485 for concurrent filing.',
  ],
  'us.hint.petitionFiledOn': [
    '例如 I-130、I-360，或 EB-5 投资类的 I-526、I-526E。I-140 收件日在职业步骤填写。',
    'For example I-130, I-360, or I-526 or I-526E for an EB-5 investor. Enter the I-140 receipt date in the employment step.',
  ],
  'us.hint.i485FiledOn': [
    '已递交时填写实际收件日；未递交留空。',
    'Enter the actual receipt date if filed. Leave blank if not yet filed.',
  ],
  'us.hint.visaAtFiling': [
    '境内递交按收件月份的 USCIS 指定排期表；领馆按 NVC 是否授权递件。',
    'In the U.S., use the chart USCIS designates for the receipt month. For consular cases, use whether NVC has authorized submission.',
  ],
  'us.hint.nvcCivilDocuments': [
    '国务院的各国文件清单（Reciprocity Table）列为无法取得的文件，不算“缺少”。',
    'A document the State Department’s Reciprocity Table lists as unavailable does not count as missing.',
  ],
  'us.hint.visaAtDecision': [
    '按评估日所在月份的 Final Action Dates。',
    'Use Final Action Dates for the month of the assessment date.',
  ],
  'us.hint.visaDecisionOn': [
    '填写领馆面谈后的预计日期。模拟器用同一天核对领馆裁决条件和签发限制。',
    'Enter the expected date after the consular interview. The simulator uses the same date to check eligibility at adjudication and restrictions on visa issuance.',
  ],
  'us.hint.qualifyingViolationsDays': [
    '自相关合法入境起的失去身份、非法工作等违规天数，不重复计算。',
    'Days of status violations or unauthorized work since the relevant lawful admission, counted once.',
  ],
  'us.hint.i485BasisTransfer': [
    '只在 USCIS 处理换基请求时填写。上面的请愿资料填写替换后的依据。',
    'Only for a transfer of basis. The petition answers above describe the replacement basis.',
  ],
  'us.hint.supportHousehold': [
    '包括所有须计入的人，含被担保的移民。',
    'Include everyone required, including the sponsored immigrants.',
  ],
  'us.hint.unlawfulDeparture': [
    `自 ${presence.authorizedTravelCountsFrom} 起，持 advance parole 文件或 TPS 旅行许可离境也算，非法居留超过 ${presence.shortDays} 天的会触发 ${presence.shortBarYears} 年或 ${presence.longBarYears} 年禁令。在这之前持这两种文件离境的不算。持难民旅行证件离境的，不论日期都算。多次离境的，填禁令到期最晚的那一次。因持证而不算的离境，之前累计的天数在下次离境时仍要计入。`,
    `From ${presence.authorizedTravelCountsFrom}, leaving with an advance parole document or TPS travel authorization also counts, and triggers the ${presence.shortBarYears}-year or ${presence.longBarYears}-year bar after more than ${presence.shortDays} days of unlawful presence. Leaving with either document before that date does not count. Leaving with a refugee travel document counts whatever the date. If you left more than once, enter the departure whose bar ends latest. Unlawful presence before a departure that does not count carries over to the next one.`,
  ],
  'us.hint.ground': ['例如 6 或 6(C)。', 'For example 6 or 6(C).'],
  'us.hint.otherInadmissibilityByGround': [
    '逐项填写豁免后的结论。能覆盖所有适用事由时代替上面的整体结论。',
    'Enter findings by ground after any waiver. Complete findings replace the overall answer above.',
  ],
  'us.hint.channel': [
    '留空时按可用渠道推算。',
    'If blank, the available channels are assumed.',
  ],
  'us.hint.filingOn': [
    '用于核对适用的费率。',
    'Used to determine the applicable fee schedule.',
  ],
  'us.hint.i485FeeFilingOn': [
    '用于费用生效日和 I-485 公共负担政策的适用。',
    'Used for fee effective dates and for I-485 public charge policy.',
  ],
  'us.hint.eb5FilingOn': [
    '用这张表的实际邮戳或计划邮寄日期。若缺少邮戳且新旧费用都可能适用，结果会提示确认日期。',
    'Use the actual postmark or planned mailing date for this form. If either fee could apply, the result will ask you to confirm the date.',
  ],
  'us.hint.eb5AmendmentForm': [
    'I-527 适用于符合条件的旧版 I-526 投资人，在区域中心被终止指定，或新商业企业（NCE）或创造就业实体（JCE）被取消资格后申请保留资格。',
    'I-527 is for qualifying legacy I-526 investors seeking to retain eligibility after their regional center is terminated or their new commercial enterprise (NCE) or job-creating entity (JCE) is debarred.',
  ],

  'us.option.US-NATURALIZATION': ['一般入籍', 'General naturalization'],
  'us.option.US-NATURALIZATION.desc': [
    '核对永久居民年限、在美天数、英语与公民考试、品格及宣誓。',
    'Checks years as a permanent resident, physical presence, tests, character and the oath.',
  ],
  'us.option.US-SPOUSE': [
    '美国公民配偶入籍',
    'Naturalization as a U.S. citizen’s spouse',
  ],
  'us.option.US-SPOUSE.desc': [
    '与美国公民结婚并共同生活，适用较短的居住年限。',
    'Married to and living with a U.S. citizen, with a shorter residence period.',
  ],
  'us.option.US-MILITARY': ['军人入籍', 'Military naturalization'],
  'us.option.US-MILITARY.desc': [
    '和平时期或指定敌对期服役。',
    'Peacetime service or service in designated hostilities.',
  ],
  'us.option.US-CONDITIONS': [
    '取消条件绿卡条件',
    'Removal of conditions on residence',
  ],
  'us.option.US-CONDITIONS.desc': [
    '婚姻 I-751 或投资 I-829。',
    'Form I-751 for marriage or Form I-829 for investors.',
  ],
  'us.option.US-TRAVEL': [
    '永久居民身份维持与返美',
    'Retention of permanent residence and return travel',
  ],
  'us.option.US-TRAVEL.desc': [
    '离境时长、返美证件、登记与地址报备。',
    'Time abroad, return documents, registration and address reporting.',
  ],
  'us.option.US-FAMILY': ['亲属移民绿卡', 'Family-based immigration'],
  'us.option.US-FAMILY.desc': [
    'I-130、I-864 及境内调整或领馆程序。',
    'Form I-130, Form I-864 and adjustment or consular processing.',
  ],
  'us.option.US-EMPLOYMENT': [
    '职业、投资与 Gold Card 移民',
    'Employment, investor and Gold Card immigration',
  ],
  'us.option.US-EMPLOYMENT.desc': [
    'EB-1 至 EB-3、NIW、EB-5 与 Gold Card。',
    'EB-1 to EB-3, NIW, EB-5 and the Gold Card.',
  ],
  'us.option.US-ADJUSTMENT': [
    '调整身份或领馆移民签证',
    'Adjustment of status or consular immigrant visa',
  ],
  'us.option.US-ADJUSTMENT.desc': [
    'VAWA、SIJ、245(i) 或其他依据。',
    'VAWA, SIJ, 245(i) or another basis.',
  ],
  'us.option.US-HUMANITARIAN': [
    '难民与受庇护者转永居',
    'Refugee and asylee adjustment of status',
  ],
  'us.option.US-HUMANITARIAN.desc': [
    '按 INA 209 申请绿卡。',
    'Apply for a green card under INA 209.',
  ],
  'us.option.adjustment': [
    '境内调整身份（I-485）',
    'Adjustment of status (I-485)',
  ],
  'us.option.consular': ['领馆移民签证', 'Consular immigrant visa'],
  'us.option.immediate-relative': ['直系亲属', 'Immediate relative'],
  'us.option.family-preference': ['亲属优先类别', 'Family preference'],
  'us.option.employment': ['职业类', 'Employment-based'],
  'us.option.vawa': ['VAWA', 'VAWA'],
  'us.option.sij': [
    'SIJ（特殊未成年移民）',
    'SIJ (Special Immigrant Juvenile)',
  ],
  'us.option.245i': ['245(i)', '245(i)'],
  'us.option.other': ['其他', 'Other'],
  'us.option.none': ['无', 'None'],
  'us.option.national-interest-pending': [
    '个案国家利益豁免待决定',
    'National interest exception pending',
  ],
  'us.option.historical-home-country': [
    '已在适用本国履行居住要求',
    'Fulfilled in the applicable home country',
  ],
  'us.option.historical-approved-third-country': [
    '已在国务院认定的第三国履行',
    'Fulfilled in a third country recognized by the State Department',
  ],
  'us.option.historical-unapproved-third-country': [
    '仅在未获认可的第三国居住，且没有有效豁免',
    'Residence only in an unrecognized third country, with no effective waiver',
  ],
  'us.option.historical-waiver': [
    '主管机关已签发豁免决定',
    'The responsible authority granted a waiver',
  ],
  'us.option.attorney-general': [
    '司法部长或 INS 受委托机关',
    'Attorney General or INS delegate',
  ],
  'us.option.homeland-security': [
    '国土安全部长或 DHS 受委托机关',
    'Secretary of Homeland Security or DHS delegate',
  ],
  'us.option.federal-agency': [
    '美国联邦机构请求',
    'U.S. federal agency request',
  ],
  'us.option.exceptional-hardship': [
    '符合条件的配偶或子女面临特殊困难',
    'Exceptional hardship to a qualifying spouse or child',
  ],
  'us.option.persecution': ['回国面临迫害', 'Persecution on return'],
  'us.option.home-government-no-objection': [
    '本国政府书面无异议',
    'Home government’s written no-objection statement',
  ],
  'us.option.state-health-agency': [
    '州卫生部门或同等机关请求',
    'State health department or equivalent agency request',
  ],
  'us.option.exception-applies': ['有适用的例外', 'An exception applies'],
  'us.option.not-subject': ['不受约束', 'Not subject to it'],
  'us.option.fulfilled': ['受约束，已满足', 'Subject, and met'],
  'us.option.waiver-effective': [
    '已获有效豁免，适用的服务条件已履行',
    'Effective waiver granted, with any applicable service conditions fulfilled',
  ],
  'us.option.waiver-service-incomplete': [
    '州卫生部门豁免已获批，规定服务尚未完成',
    'State health department waiver granted, prescribed service incomplete',
  ],
  'us.option.waived': [
    '豁免已获批，服务条件待核实',
    'Waiver granted, service conditions unverified',
  ],
  'us.option.unmet': [
    '受约束，要求或有效豁免条件尚未满足',
    'Subject, requirement or effective waiver conditions unmet',
  ],
  'us.option.unsure': ['不确定', 'Not sure'],
  'us.option.no-exception': ['没有适用的例外', 'No exception applies'],
  'us.option.in-us-or-visa-at-effective-date': [
    '公告生效时身处美国境内或持有有效美国签证',
    'In the United States or holding a valid U.S. visa when the proclamation took effect',
  ],
  'us.option.regular': ['一般绿卡（无条件）', 'Regular (no conditions)'],
  'us.option.marriage': [
    '婚姻条件绿卡（I-751）',
    'Conditional through marriage (I-751)',
  ],
  'us.option.investor': [
    '投资条件绿卡（I-829）',
    'Conditional through investment (I-829)',
  ],
  'us.option.advance-parole': ['Advance parole', 'Advance parole'],
  'us.option.nonimmigrant': [
    '有效非移民身份（如 H-1B、L-1）',
    'Valid nonimmigrant status (such as H-1B or L-1)',
  ],
  'us.option.tps': ['TPS', 'TPS'],
  'us.option.refugee-travel-document': [
    '难民旅行证件',
    'Refugee travel document',
  ],
  'us.option.other-209': [
    'INA 209 下的其他返美依据',
    'Other INA 209 return basis',
  ],
  'us.option.peacetime': ['和平时期（INA 328）', 'Peacetime (INA 328)'],
  'us.option.hostilities': [
    '指定敌对期（INA 329）',
    'Designated hostilities (INA 329)',
  ],
  'us.option.n426': ['经认证的 N-426', 'Certified Form N-426'],
  'us.option.dd214-or-ngb22': ['DD-214 或 NGB-22', 'DD-214 or NGB-22'],
  'us.option.serving': ['仍在服役', 'Still serving'],
  'us.option.still-posted': ['仍在派驻', 'Still posted'],
  'us.option.pending': ['待决／待审', 'Pending'],
  'us.option.final': ['已有最终递解令', 'Final order'],
  'us.option.passed': ['已通过', 'Passed'],
  'us.option.failed': ['未通过', 'Failed'],
  'us.option.retest': ['待重考', 'Retest scheduled'],
  'us.option.preparing': ['准备中', 'Preparing'],
  'us.option.single-simple-cannabis': [
    '仅一次单纯持有大麻供自用',
    'A single offense of simple possession of marijuana for own use',
  ],
  'us.option.otherSubstance': [
    '其他受管制物质罪行',
    'Another controlled substance offense',
  ],
  'us.option.current': ['现在是党员', 'Current member'],
  'us.option.former': ['曾是党员', 'Former member'],
  'us.option.involuntary': ['非自愿', 'Involuntary'],
  'us.option.unknowing': ['不知情', 'Without knowledge'],
  'us.option.law': ['依法律自动成为党员', 'By operation of law'],
  'us.option.necessities': ['为获取生活必需', 'For necessities of life'],
  'us.option.unclassified': ['尚未分类', 'Not yet classified'],
  'us.option.clear': ['无问题', 'Clear'],
  'us.option.fraud': ['欺诈领取福利', 'Benefits obtained by fraud'],
  'us.option.wilful-nonsupport': [
    '故意不履行抚养义务',
    'Wilful failure to support dependants',
  ],
  'us.option.intentional-reduced-work': [
    '为领福利故意减少工作',
    'Intentionally reduced work to obtain benefits',
  ],
  'us.option.review': ['须个案审查', 'Needs case review'],
  'us.option.not-required': ['无须登记', 'Not required to register'],
  'us.option.registered': ['已登记', 'Registered'],
  'us.option.required-unregistered': [
    '应登记但未登记',
    'Required but did not register',
  ],
  'us.option.willing': [
    '愿意按标准誓词宣誓',
    'Willing to take the standard oath',
  ],
  'us.option.affirmation': [
    '以声明代替宣誓',
    'Affirmation in place of an oath',
  ],
  'us.option.refuses': ['拒绝宣誓', 'Refuses'],
  'us.option.modified': ['申请修改誓词', 'Modified oath requested'],
  'us.option.disability-waiver': [
    '因残疾申请豁免宣誓',
    'Disability waiver of the oath',
  ],
  'us.option.standard': ['一般项目', 'Standard project'],
  'us.option.tea': ['目标就业区（TEA）', 'Targeted employment area (TEA)'],
  'us.option.infrastructure': ['基础设施项目', 'Infrastructure project'],
  'us.option.joint': ['夫妻联名递交', 'Joint filing'],
  'us.option.separate-child': ['子女单独递交', 'Child filing separately'],
  'us.option.death': ['配偶已去世', 'Spouse has died'],
  'us.option.divorce': ['已离婚或婚姻撤销', 'Divorce or annulment'],
  'us.option.abuse': ['遭受家暴或极端残忍对待', 'Battery or extreme cruelty'],
  'us.option.hardship': ['极端困难', 'Extreme hardship'],
  'us.option.unregistered': ['未登记', 'Not registered'],
  'us.option.diplomatic-child-review': [
    '外交豁免人员子女，需另行核对',
    'Child of a diplomat, needs review',
  ],
  'us.option.no-move': ['未搬家', 'Have not moved'],
  'us.option.not-reported': ['尚未报备', 'Not reported'],
  'us.option.not-filed': ['尚未递交', 'Not filed'],
  'us.option.age-14': ['达到换卡年龄', 'Reaching the re-registration age'],
  'us.option.renewal': ['到期换发', 'Renewal'],
  'us.option.error-or-not-delivered': [
    'USCIS 错误或卡未送达',
    'USCIS error or card not delivered',
  ],
  'us.option.triggered': ['已触发', 'Triggered'],
  'us.option.green-card': ['绿卡', 'Green card'],
  'us.option.reentry-permit': ['回美证', 'Reentry permit'],
  'us.option.sb1': ['SB-1 返美签证', 'SB-1 returning resident visa'],
  'us.option.continuous-journey': ['连续行程', 'Continuous journey'],
  'us.option.i526e': ['I-526E 修订', 'I-526E amendment'],
  'us.option.i527': [
    'I-527（特定旧版 I-526 修订）',
    'I-527 (amendment to a qualifying legacy I-526)',
  ],
  'us.option.i90': ['I-90 换卡', 'I-90 card replacement'],
  'us.option.i131': ['I-131 回美证', 'I-131 reentry permit'],
  'us.option.ds117': ['DS-117 SB-1 资格申请', 'DS-117 SB-1 eligibility'],
  'us.option.i131a': ['I-131A 运输信', 'I-131A carrier documentation'],
  'us.option.ar11': ['AR-11 地址变更', 'AR-11 change of address'],
  'us.option.g325r': ['G-325R 登记', 'G-325R registration'],
  'us.option.citizen': ['美国公民', 'U.S. citizen'],
  'us.option.lpr': ['永久居民', 'Permanent resident'],
  'us.option.spouse': ['配偶', 'Spouse'],
  'us.option.unmarried-child': ['未婚子女', 'Unmarried son or daughter'],
  'us.option.married-child': ['已婚子女', 'Married son or daughter'],
  'us.option.parent': ['父母', 'Parent'],
  'us.option.sibling': ['兄弟姐妹', 'Brother or sister'],
  'us.option.biological': ['亲生', 'Biological'],
  'us.option.step': ['继亲', 'Step'],
  'us.option.adopted': ['收养', 'Adopted'],
  'us.option.not-applicable': ['不适用', 'Not applicable'],
  'us.option.eb1a': ['EB-1A 杰出人才', 'EB-1A extraordinary ability'],
  'us.option.eb1b': [
    'EB-1B 杰出教授或研究人员',
    'EB-1B outstanding professor or researcher',
  ],
  'us.option.eb1c': [
    'EB-1C 跨国经理或高管',
    'EB-1C multinational manager or executive',
  ],
  'us.option.eb2-perm': ['EB-2（PERM）', 'EB-2 (PERM)'],
  'us.option.eb2-niw': [
    'EB-2 国家利益豁免（NIW）',
    'EB-2 national interest waiver (NIW)',
  ],
  'us.option.eb3': ['EB-3', 'EB-3'],
  'us.option.eb5': ['EB-5 投资移民', 'EB-5 investor'],
  'us.option.gold-card': ['Gold Card', 'Gold Card'],
  'us.option.principal': ['主申请人', 'Principal'],
  'us.option.derivative': ['随行家属', 'Derivative'],
  'us.option.certified': ['已认证', 'Certified'],
  'us.option.schedule-a': ['Schedule A', 'Schedule A'],
  'us.option.union': [
    '通知工会代表',
    'Notice to the bargaining representative',
  ],
  'us.option.posting': ['在工作地点张贴', 'Posting at the worksite'],
  'us.option.advanced': ['硕士或以上', 'Advanced degree'],
  'us.option.bachelor': ['学士', 'Bachelor’s degree'],
  'us.option.individual': ['个人', 'Individual'],
  'us.option.company': ['公司', 'Company'],
  'us.option.refugee': ['难民', 'Refugee'],
  'us.option.asylee': ['受庇护者', 'Asylee'],
  'us.option.not-needed': ['不需要豁免', 'No waiver needed'],
  'us.option.qualifying-basis': ['请愿依据变化', 'Change in qualifying basis'],
  'us.option.procedure': [
    '程序事项（如未到面谈）',
    'Procedural event (such as a missed interview)',
  ],
  'us.option.nonimmigrant-status-expiry': [
    '非移民身份到期',
    'Nonimmigrant status expired',
  ],
  'us.option.admissibility': ['新的不予入境事由', 'New inadmissibility ground'],
  'us.option.unauthorized-employment': ['非法工作', 'Unauthorized employment'],
  'us.option.immigrationFraud': ['移民欺诈', 'Immigration fraud'],
  'us.option.falseCitizenship': ['冒称公民', 'False claim to citizenship'],
  'us.option.unlawfulReentryBar': ['非法再入境禁令', 'Unlawful reentry bar'],
  'us.option.filed-with-i485': ['与 I-485 一同递交', 'Filed with the I-485'],
  'us.option.approved': ['已获批', 'Approved'],
  'us.option.available': ['有名额', 'Available'],
  'us.option.unavailable': ['无名额', 'Unavailable'],
  'us.option.future-bulletin': ['待未来排期公布', 'Awaiting a future bulletin'],
  'us.option.submitted': ['已提交', 'Submitted'],
  'us.option.not-submitted': ['未提交', 'Not submitted'],
  'us.option.complete': ['齐全', 'Complete'],
  'us.option.missing': ['缺少', 'Missing'],
  'us.option.nonavailability-explained': [
    '无法取得并已说明',
    'Unavailable and explained',
  ],
  'us.option.admitted': ['经查验入境', 'Inspected and admitted'],
  'us.option.paroled': ['假释入境（parole）', 'Paroled'],
  'us.option.without-inspection': [
    '未经查验入境',
    'Entered without inspection',
  ],
  'us.option.vwp': ['免签计划（VWP）入境', 'Visa Waiver Program entry'],
  'us.option.barred': ['受禁令限制', 'Barred'],
  'us.option.quarters': ['社保工作季度', 'Qualifying quarters of work'],
  'us.option.citizenship-on-admission': [
    '入境即取得公民身份的子女',
    'Child who will become a citizen on admission',
  ],
  'us.option.widow': [
    '美国公民的遗孀／鳏夫',
    'Widow or widower of a U.S. citizen',
  ],
  'us.option.national': ['美国国民', 'U.S. national'],
  'us.option.contiguous': [
    '美国本土 48 州及华盛顿特区',
    '48 contiguous states and D.C.',
  ],
  'us.option.alaska': ['阿拉斯加', 'Alaska'],
  'us.option.hawaii': ['夏威夷', 'Hawaii'],
  'us.option.pre-change-cash-or-institutional': [
    '政策变更前的现金援助或长期机构照护',
    'Cash assistance or long-term institutional care before the policy change',
  ],
  'us.option.pre-change-other': [
    '政策变更前的其他福利',
    'Other benefits before the policy change',
  ],
  'us.option.post-change-means-tested': [
    '政策变更后的资检福利',
    'Means-tested benefits after the policy change',
  ],
  'us.option.nonwaivable': [
    '不可豁免的安全事由',
    'Non-waivable security ground',
  ],
  'us.option.other-bar': ['其他安全禁令', 'Other security bar'],
  'us.option.online': ['网申', 'Online'],
  'us.option.paper': ['纸质', 'Paper'],
  'us.option.waiver': ['费用豁免（I-912）', 'Fee waiver (I-912)'],
  'us.option.reduced': ['减费（N-400）', 'Reduced fee (N-400)'],
  'us.option.family': ['亲属类', 'Family'],
  'us.option.diversity': ['多元化签证', 'Diversity visa'],
  'us.option.refugee-document': ['难民旅行证件', 'Refugee travel document'],
  'us.option.asylum-initial': ['庇护申请首年费', 'Initial asylum fee'],
  'us.option.asylum-annual': ['庇护待决年费', 'Annual asylum fee'],
  'us.option.work-initial': ['工卡首次申请', 'Initial work permit'],
  'us.option.work-renewal-asylum': [
    '庇护类工卡续期',
    'Asylum work permit renewal',
  ],
  'us.option.work-renewal-other': ['其他工卡续期', 'Other work permit renewal'],
  'us.option.parole': ['假释（parole）申请', 'Parole request'],
  'us.option.i94': ['I-94', 'I-94'],
} as const;

type Messages = Record<keyof typeof messages, string>;

function translations(language: 0 | 1): Messages {
  return Object.fromEntries(
    Object.entries(messages).map(([key, values]) => [key, values[language]]),
  ) as Messages;
}

export const usFormZh = translations(0);
export const usFormEn = translations(1);
