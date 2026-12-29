import { usFormEn, usFormZh } from './united-states-form';
import { usGameEn, usGameZh } from './united-states-game';

export const zhCN = {
  ...usFormZh,
  ...usGameZh,
  'us.name': '美国',
  'hub.us.code': 'US',
  'hub.us.paths': '入籍 · 绿卡维持与返美 · 亲属、职业与人道移民',
  'hub.us.desc':
    '逐项核对入籍、取消条件、返美、亲属与职业移民、调整身份及难民庇护转永居的法定条件。比较不同情形的递交与核准日期，查看待确认事项与官方依据。',
  'us.title': '美国入籍、绿卡与移民路径模拟',
  'us.intro':
    '选择一条路径，逐项核对法定条件，查看递交与核准的最早日期，以及还需要补充哪些资料。',
  'us.scope':
    '涵盖一般入籍、公民配偶入籍、军人入籍、取消条件、永久居民身份维持与返美、亲属移民、职业与投资移民（含 Gold Card）、调整身份或领馆移民签证，以及难民与受庇护者转永居。递交与核准分开评估，费用单独列出。',
  'us.outOfScope':
    '不包括 T 签证、U 签证、多元化签证抽签（DV）、Registry 及其他特别立法类别；签证排期与个案裁量按你填写的资料评估。',
  'us.prepare':
    '准备绿卡、出入境日期及与所选路径有关的材料，例如入籍考试结果、婚姻证明、I-130 或 I-140 收件通知、雇主财务资料、Visa Bulletin 排期、体检和刑事记录。还没有结论的事项可以留空。',
  'us.privacy':
    '问卷在浏览器内计算，草稿与保存的方案留在这台设备。分享链接包含所填资料，拿到链接的人可以还原问卷。',
  'us.policy.pageTitle': '美国政策依据',
  'us.policy.change.civics': '入籍公民知识考试启用新题库',
  'us.policy.change.civics.summary':
    '按 N-400 收件日适用新版考试：题库 {bank} 题，问 {asked} 题，答对 {correct} 题通过。之前收件的申请沿用旧版考试。',
  'us.policy.change.poverty': '2026 年贫困线生效',
  'us.policy.change.poverty.summary':
    '费用减免按递交时有效的贫困线核对，2026 年表确认用到 {reliefThrough}。I-864 自 {i864} 起用 2026 年表，至少用到 {i864Through}。之后递交的看 2027 年新表。',
  'us.policy.change.hr1': 'H.R. 1 附加费调整',
  'us.policy.change.hr1.summary':
    '庇护、工卡、TPS、假释和 I-94 等附加费按生效日适用新费率。',
  'us.policy.change.eb5': 'EB-5 申请费调整',
  'us.policy.change.eb5.summary':
    'I-526、I-526E、I-527 和 I-829 按邮戳日期适用新费率。首次递交 I-526E 的诚信基金费与申请费一并核对；区域中心另有按财政年度缴交的年费。',
  'us.policy.change.eb5Amounts': 'EB-5 最低投资额上调',
  'us.policy.change.eb5Amounts.summary':
    '该日起至 {through} 收件的 EB-5 请愿，标准项目至少投资 USD {standard}，合资格的目标就业区（TEA）项目或区域中心计划下的基建项目至少 USD {reduced}。{earlierFrom} 起、该日之前收件的，仍按原来的 USD {earlierStandard} 和 USD {earlierReduced}。以后每 {years} 年调整一次。',
  'us.policy.change.entrySuspension': 'Proclamation 10998 暂停入境',
  'us.policy.change.entrySuspension.summary':
    '{count} 国国民及本次使用巴勒斯坦权力机构签发或背书的旅行证件赴美者在公告范围内暂停以移民身份入境，亲属移民签证不再整体例外。生效时在美国境内或持有有效美国签证的人不在本公告范围内。领馆移民签证按签发日期核对。签发日期未定时，以最早可能签发日为下界，按可能适用的规则比较条件。境内调整身份不受影响。',
  'us.policy.change.authorizedTravel':
    '持 advance parole 或 TPS 旅行许可出境也算离境',
  'us.policy.change.authorizedTravel.summary':
    '该日起，离境前已取得 advance parole 文件或 TPS 旅行许可的，也算离境；非法居留超过 {shortDays} 天的，可能触发 {shortBarYears} 年或 {longBarYears} 年禁令。此前持这两种文件离境的不算。',
  'us.policy.change.selective': 'Selective Service 改为自动登记',
  'us.policy.change.selective.summary':
    '该日起，年满 {startAge} 岁、未满 {endAge} 岁的男性由 Selective Service 自动登记，此前须由本人登记。USCIS 怎样认定此前记录为未登记的人，尚未公布。',
  'us.policy.change.n400Form': 'N-400 只收新版表格',
  'us.policy.change.n400Form.summary':
    '该日起 USCIS 只收 {current} 版 N-400，此前也可用 {previous} 版。纸质件看邮戳日期，网上递交看提交日期。',
  'us.policy.change.interviewLocation': '移民签证面谈安排在居住国或国籍国',
  'us.policy.change.interviewLocation.summary':
    '该日起，国家签证中心（NVC）把移民签证面谈安排在申请人居住的国家，申请人要求的话也可以安排在国籍国，例外很少。居住国没有美国常规签证业务的，去美国国务院指定的领馆；国籍国照常办理的除外，可以在国籍国面谈。已经约好的面谈一般不改期、不取消。这只关系到去哪里面谈，不影响是否符合条件。',
  'us.policy.change.issuancePause': '75 国移民签证暂停签发不再有效',
  'us.policy.change.issuancePause.summary':
    '该日起，对 {countries} 国国民暂停签发移民签证的做法不再有效，依据是 CLINIC v. Rubio 一案的法院命令。这项暂停从 {effective} 开始。美国国务院另在全面复审筛查与审查政策。以前只因这项暂停被拒签的，国务院的公告没有说明这些个案怎样处理。Proclamation 10998 的暂停入境是另一项限制，仍按签发日期核对。',
  'us.policy.minAge': '年龄下限',
  'us.policy.minLprYears': '永居年数下限',
  'us.policy.periodStart': '开始日',
  'us.policy.periodEnd': '结束日',
  'us.policy.before': '{date} 前',
  'us.policy.from': '{date} 起',
  'us.policy.paper': '纸质递交',
  'us.policy.online': '网上递交',
  'us.whatif.date': '评估日期',
  'us.whatif.dateHint':
    '按这一天判断能否递交或返美。改动后请核对与日期有关的答案，例如面谈和裁决日。',
  'us.whatif.consularDateHint':
    '按这一天判断能否递交。改动后请核对面谈日和预计领馆裁决／签发日。',
  'us.whatif.noTrips': '假设没有出境记录',
  'us.whatif.returnOn': '最近一次返美日期',
  'us.whatif.noReturnTrip':
    '问卷里没有出入境记录，没有可调整的返美日期。可以勾选“假设没有出境记录”，或回到问卷补填出境和返美日期。',
  'us.whatif.income': 'I-864 担保家庭年收入（美元）',
  'us.whatif.decisionOn': '预计裁决日',
  'us.whatif.invalid': '调整后的答案与问卷资料冲突，请核对日期和行程。',
} as const;

export const en: Record<keyof typeof zhCN, string> = {
  ...usFormEn,
  ...usGameEn,
  'us.name': 'United States',
  'hub.us.code': 'US',
  'hub.us.paths':
    'Naturalization · Keeping a green card · Family, employment and humanitarian immigration',
  'hub.us.desc':
    'Check the requirements for naturalization, removing conditions, returning, family and employment immigration, adjustment of status and refugee or asylee adjustment. Compare filing and approval dates and see outstanding items and official sources.',
  'us.title': 'U.S. naturalization, green card and immigration pathways',
  'us.intro':
    'Choose a pathway, check each requirement and see the earliest filing and approval dates, and what information you still need.',
  'us.scope':
    'Covers general naturalization, naturalization as the spouse of a citizen, military naturalization, removing conditions, keeping permanent residence and returning, family immigration, employment and investor immigration (including the Gold Card), adjustment of status or consular immigrant visas, and refugee and asylee adjustment. Filing and approval are assessed separately, and fees are listed on their own.',
  'us.outOfScope':
    'T visas, U visas, the Diversity Visa lottery (DV), Registry and other special legislation categories are not covered. Visa availability and discretionary findings are taken from your answers.',
  'us.prepare':
    'Have your green card, travel dates and documents for your pathway ready, such as naturalization test results, marriage records, I-130 or I-140 receipt notices, employer financial records, Visa Bulletin dates, medical and criminal records. You can leave unresolved items blank.',
  'us.privacy':
    'Calculations run in your browser. Drafts and saved scenarios stay on this device. Anyone with a share link can read the answers it contains.',
  'us.policy.pageTitle': 'Policy basis for the United States',
  'us.policy.change.civics': 'New naturalization civics test',
  'us.policy.change.civics.summary':
    'The new test applies by N-400 receipt date: a bank of {bank} questions, {asked} asked and {correct} correct answers to pass. Earlier receipts keep the previous test.',
  'us.policy.change.poverty': '2026 poverty guidelines take effect',
  'us.policy.change.poverty.summary':
    'Fee relief uses the guidelines in effect at filing. The 2026 table is confirmed through {reliefThrough}. Form I-864 uses the 2026 table from {i864} through at least {i864Through}. For later filings, check the 2027 table.',
  'us.policy.change.hr1': 'H.R. 1 fee adjustment',
  'us.policy.change.hr1.summary':
    'New amounts apply from the effective date to asylum, work permit, TPS, parole and I-94 fees.',
  'us.policy.change.eb5': 'EB-5 fee adjustment',
  'us.policy.change.eb5.summary':
    'New amounts apply by postmark date to Forms I-526, I-526E, I-527 and I-829. The initial I-526E Integrity Fund petition fee is assessed with the filing fee. Regional centers pay a separate annual fee by fiscal year.',
  'us.policy.change.eb5Amounts': 'EB-5 minimum investment increases',
  'us.policy.change.eb5Amounts.summary':
    'EB-5 petitions received from this date to {through} need at least USD {standard} for standard projects, or USD {reduced} for eligible targeted employment area (TEA) projects and infrastructure projects under the regional center program. Those received from {earlierFrom} until this date keep the previous amounts, USD {earlierStandard} and USD {earlierReduced}. The amounts are adjusted every {years} years.',
  'us.policy.change.entrySuspension': 'Proclamation 10998 entry suspension',
  'us.policy.change.entrySuspension.summary':
    'The proclamation suspends immigrant entry for covered nationals of {count} countries and people using travel documents issued or endorsed by the Palestinian Authority for this trip to the United States. Family-based visas are no longer a general exception. People in the United States or holding a valid U.S. visa when the proclamation took effect are outside its scope. The assessment uses the issuance date for consular immigrant visas. When the date is unknown, it uses the earliest possible issuance date as a lower bound and compares the applicable rules. Adjustment of status in the United States is unaffected.',
  'us.policy.change.authorizedTravel':
    'Leaving with advance parole or TPS travel authorization counts as a departure',
  'us.policy.change.authorizedTravel.summary':
    'From this date, leaving with an advance parole document or TPS travel authorization also counts as a departure. More than {shortDays} days of unlawful presence can then trigger the {shortBarYears}-year or {longBarYears}-year bar. Leaving with either document before this date did not count.',
  'us.policy.change.selective':
    'Selective Service registration becomes automatic',
  'us.policy.change.selective.summary':
    'From this date, the Selective Service System registers men aged at least {startAge} and under {endAge} automatically. Until then, they had to register themselves. USCIS has not said how it treats men already recorded as unregistered.',
  'us.policy.change.n400Form': 'New edition of Form N-400 required',
  'us.policy.change.n400Form.summary':
    'From this date, USCIS accepts only the {current} edition of Form N-400. Until then the {previous} edition is also accepted. The postmark date counts for paper filings and the submission date for online filings.',
  'us.policy.change.interviewLocation':
    'Immigrant visa interviews in the country of residence or nationality',
  'us.policy.change.interviewLocation.summary':
    'From this date, the National Visa Center (NVC) schedules immigrant visa interviews in the country where the applicant lives, or in the country of nationality on request, with rare exceptions. Applicants living where there are no routine U.S. visa services go to the consulate the State Department designates, unless they are nationals of another country where services continue, in which case they can interview there. Interviews already scheduled are generally not moved or cancelled. This concerns where the interview is held, not whether the requirements are met.',
  'us.policy.change.issuancePause':
    'Pause on immigrant visas for nationals of 75 countries no longer in effect',
  'us.policy.change.issuancePause.summary':
    'From this date, the pause on immigrant visas for nationals of {countries} countries is no longer in effect, under the court’s order in CLINIC v. Rubio. It began on {effective}. The State Department is also reviewing all its screening and vetting policies. Its notice does not say how cases refused only because of the pause will be handled. The entry suspension under Proclamation 10998 is a separate restriction, still checked by issuance date.',
  'us.policy.minAge': 'Minimum age',
  'us.policy.minLprYears': 'Minimum years as a permanent resident',
  'us.policy.periodStart': 'Start',
  'us.policy.periodEnd': 'End',
  'us.policy.before': 'Before {date}',
  'us.policy.from': 'From {date}',
  'us.policy.paper': 'Paper',
  'us.policy.online': 'Online',
  'us.whatif.date': 'Assessment date',
  'us.whatif.dateHint':
    'Eligibility to file or return is tested on this date. Check date-related answers such as interview and decision dates after changing it.',
  'us.whatif.consularDateHint':
    'Eligibility to submit is tested on this date. After changing it, check the interview date and expected visa adjudication / issuance date.',
  'us.whatif.noTrips': 'Assume no trips abroad',
  'us.whatif.returnOn': 'Most recent return date',
  'us.whatif.noReturnTrip':
    'The questionnaire has no trips, so there is no return date to change. Tick “Assume no trips abroad”, or add the departure and return dates in the questionnaire.',
  'us.whatif.income': 'I-864 sponsor household income (USD per year)',
  'us.whatif.decisionOn': 'Expected decision date',
  'us.whatif.invalid':
    'The changed answers conflict with the questionnaire. Check the dates and trips.',
};
