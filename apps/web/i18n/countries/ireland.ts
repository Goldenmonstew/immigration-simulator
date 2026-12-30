import {
  ireland2026_11,
  irelandBill2026,
  irelandFull2026_11,
} from '@uk-immigration/policy-data/ireland';
import { ieFormEn, ieFormZh } from './ireland-form';
import { ieGameEn, ieGameZh } from './ireland-game';

// Policy figures in the change summaries come from the parameters.
const euro = (amount: number) => `€${amount.toLocaleString('en')}`;
const { income, relationship, workingFamilyPayment } =
  irelandFull2026_11.family;
const { categoryA, previousCategoryA, categoryC, taxYearsA } = income.value;
const { categoryCWaitMonths } = relationship.value;
const { from: wfpFrom, weeklyLimits, weeks: wfpWeeks } =
  workingFamilyPayment.value;
const wfpYear = wfpFrom.slice(0, 4);
const { childrenTableYear, categoryCWithChildren } = income.value;
const oneChildEstimate = euro(weeklyLimits[0] * wfpWeeks);
const oneChildAmount = euro(categoryCWithChildren[0]);
const registrationFee = euro(irelandFull2026_11.registration.value.fee);
const minor = irelandFull2026_11.naturalisation.minor.value;
const minorContinuous = ireland2026_11.values.continuousYears.value;
const {
  stage,
  continuousYears,
  marriageYears,
  priorWindowYears,
  priorResidenceYears,
  absenceDays,
  exceptionalDays,
} = irelandBill2026.values;
const { introducedOn, secondStageOn, checkedOn } = stage.value;

export const zhCN = {
  ...ieFormZh,
  ...ieGameZh,
  'hub.ie.code': 'IE',
  'hub.ie.paths': '入籍 · Stamp 4／5 · LTR · EU／WA 永久居留',
  'hub.ie.desc':
    '核对七类入籍、就业与家庭 Stamp 4、Stamp 5、Long Term Residency 及 EU／Withdrawal Agreement 永久居留的全部条件，比较不同情形的日期，查看待确认事项与官方依据。',
  'ie.name': '爱尔兰',
  'ie.title': '爱尔兰入籍与长期居留模拟',
  'ie.intro':
    '选择与你有关的路径，逐项核对法定条件，查看最早可递交的日期，以及还需要补充或等待确认的事项。',
  'ie.scope':
    '入籍涵盖一般入籍、爱尔兰公民配偶、境内出生或父母已入籍的未成年人、Irish descent／associations、难民与无国籍人、境外公共服务。居留涵盖就业与家庭 Stamp 4、Stamp 5、Long Term Residency，以及 EU Treaty Rights 与 Withdrawal Agreement 下的永久居留。Stamp 4、Stamp 5 和 LTR 是 ISD 的行政政策。2026 年的入籍法案尚未成为法律：结果页另列「入籍法案」一栏，按法案计算一般入籍与配偶入籍，不代表现行法律。裁量与个案认定保留为待确认。',
  'ie.prepare':
    '准备每段居留许可（Stamp）与 IRP 的起止日、出入境记录，以及与所选路径有关的材料，例如雇主信与工资单、身份与逐年居住证明、担保人收入、住房和保险资料，或欧盟居住活动记录。',
  'ie.privacy':
    '问卷在浏览器内计算，草稿与保存的方案留在这台设备。分享链接包含所填资料，拿到链接的人可以还原问卷。',
  'ie.policy.pageTitle': '爱尔兰政策依据',
  'ie.policy.title': '爱尔兰现行法律与 ISD 政策',
  'ie.policy.rule.natContinuous': '递交前连续居住与合法许可',
  'ie.policy.rule.natAbsences': '最后一年的缺席（70 天规则）',
  'ie.policy.rule.natPrior': '此前回溯期内累计居住',
  'ie.policy.rule.spouseMarriage': '婚姻或民事伴侣满年限',
  'ie.policy.rule.stamp4WorkTime': '就业 Stamp 4 升级所需受雇时间',
  'ie.policy.rule.familyLegacyTime':
    '原 Stamp 1G／Stamp 3 家庭团聚时间（旧计时参考）',
  'ie.policy.rule.wcattTime': 'Stamp 5 合格许可时间',
  'ie.policy.change.family2026': '家庭团聚政策 2026 年 6 月版',
  'ie.policy.change.family2026Summary': `申请日在此日及之后，A 类（爱尔兰公民）担保人须在申请前 ${taxYearsA} 个税年税前合计至少 ${euro(categoryA)}（此前为 ${euro(previousCategoryA)}）。`,
  'ie.policy.change.family2025': '家庭团聚政策 2025 年 11 月修订',
  'ie.policy.change.family2025Summary': `自此日起，C 类担保人按修订版等满 ${categoryCWaitMonths} 个月，无子女伴侣按上一税年税前收入超过 ${euro(categoryC)} 核对。`,
  'ie.policy.change.childIncome2027': `C 类担保人带子女的收入门槛（${wfpYear} 年）`,
  'ie.policy.change.childIncome2027Summary': `政策按 Working Family Payment 的限额定这一门槛，限额自此日起上调。本站还没有看到 ISD 的 ${wfpYear} 年收入表，先按 ${wfpYear} 年每周限额乘 ${wfpWeeks} 推算：1 名子女为 ${oneChildEstimate}（${childrenTableYear} 年表是 ${oneChildAmount}）。${wfpYear} 年递交的，上一税年净收入高于推算数为满足，不高于 ${childrenTableYear} 年数额为不满足，两者之间待确认。`,
  'ie.policy.change.registrationFee': 'IRP 登记费调整',
  'ie.policy.change.registrationFeeSummary': `自此日起，须缴费的登记或续期按 S.I. 421/2025 收费 ${registrationFee}，法定豁免情形除外。`,
  'ie.policy.change.minor': '境内出生未成年人入籍居住要求',
  'ie.policy.change.minorSummary': `自此日起，在共和国出生的未成年人按递交前连续 ${minorContinuous} 年加此前 ${minor.windowYears} 年内累计 ${minor.priorYears} 年的居住核对（s15B 修订）。`,
  'ie.policy.draftTitle': '入籍法案（2026 年第 122 号，尚未立法）',
  'ie.policy.rule.draftAbsences': '最后两年的缺席（70 天规则）',
  'ie.policy.change.citizenshipBill': '入籍法案提交众议院（2026 年第 122 号）',
  'ie.policy.change.citizenshipBillSummary': `法案还不是法律：${secondStageOn} 众议院二读通过，之后还有委员会等阶段、参议院和总统签署（${checkedOn} 核对）。颁布时生效的改动：一般入籍为递交前 ${continuousYears.value} 年连续居住加此前 ${priorWindowYears.value.general} 年内累计 ${priorResidenceYears.value.general} 年；配偶入籍为婚姻满 ${marriageYears.value} 年、${continuousYears.value} 年连续居住加此前 ${priorWindowYears.value.spouse} 年内累计 ${priorResidenceYears.value.spouse} 年；连续居住的 ${continuousYears.value} 年里合计可缺席 ${absenceDays.value} 天，例外情况另加 ${exceptionalDays.value} 天；要有令人满意的移民记录；临时保护期间不计入。由部长令另定日期的：语言和公民知识；一般入籍还要有足够的资源、不欠政府部长的款项或法院罚款。9 月大纲里的附表 1 罪行条件和对已递交申请的例外没有写进法案；部长 ${secondStageOn} 口头说，已递交的按旧制审理。结果页的「入籍法案」一栏按此计算，现行法律一栏不变。`,
  'ie.policy.change.generalScheme': '入籍修法大纲（General Scheme）公布',
  'ie.policy.change.generalSchemeSummary': `政府公布修法大纲，拟延长入籍的居住和婚姻年限，增加自足、语言和公民知识等条件，并把临时保护期间排除在外。它后来改成了法案，内容以 ${introducedOn} 一条为准。`,
  'ie.result.draftBillNotice': `「入籍法案」一栏不是现行法律。它按 2026 年第 122 号法案计算：${introducedOn} 提交众议院，${secondStageOn} 二读通过，之后还有委员会等阶段、参议院和总统签署，条文可能修改（${checkedOn} 核对）。怎样算令人满意的移民记录、收入和语言等标准都还没有定，该栏的结论最多为「待确认」。现在递交以现行法律一栏为准。`,
  'ie.policy.category': '类别',
  'ie.policy.maxPoints': '满分',
  'ie.policy.association.experiential': '经历关联',
  'ie.policy.association.family': '家庭关联',
  'ie.policy.association.cultural': '文化关联',
  'ie.policy.association.establishment': '在境内立足',
  'ie.policy.children': '子女数',
  'ie.policy.minimumNetIncome': '最低年净收入（{year}）',
  'ie.policy.weeklyLimit': '每周限额（{year}）',
  'ie.policy.estimatedNetIncome': '推算的年净收入（× {weeks}）',
  'ie.result.finishQuestionnaire':
    '请返回问卷，完成所选路径的必填项目后再查看结果。',
  'ie.result.projected':
    '这是按所填资料推算的日期：届时请确认所用材料与身份仍然有效，并用实际递交日和更新后的材料重新计算。',
  'ie.result.projectedWork':
    '这是按所填资料推算的日期：届时请确认雇主信、IRP 卡等材料仍在有效期内，并用实际递交日和更新后的材料重新计算。',
  'ie.result.legacyReference': '旧计时参考，不影响本路径结论。',
  'ie.result.checkMet': '按所填资料满足。',
  'ie.result.checkNotMet': '按所填资料不满足。',
  'ie.result.checkUnknown': '还缺少可以确认这一项的资料。',
  'ie.error.required': '请填写或选择这一项。',
  'ie.error.list': '请添加记录，或点「确认没有记录」。',
  'ie.error.date': '请填写有效日期。',
  'ie.error.number': '请填写不小于 0 的数字（件数、人数等须为整数）。',
  'ie.error.year': '请输入 1900 至 2100 之间的四位年份（例如 2024）。',
  'ie.error.fraction': '请填写 0 到 1 之间的比例，例如 0.25 表示 25%。',
  'ie.error.order': '这个日期不能早于开始的日期。',
  'ie.error.pathways': '请至少选择一条要核对的路径。',
  'ie.error.familyFirstChannel':
    '评估首次登记时，请在「申请日期与渠道」一节选择普通家庭团聚、境外 de facto 申请或爱尔兰公民配偶直接登记。',
  'ie.error.familySpouseRegistration':
    '爱尔兰公民配偶直接登记按首次登记或续期核对：请在「本次评估的是」选「已获准入境，评估首次登记」或续期，或在「申请日期与渠道」一节改选其他渠道。',
  'ie.whatif.date': '模拟（递交）日期',
  'ie.whatif.dateHint':
    '改动日期只影响对比。所填材料在新日期是否仍然有效，需要另行确认。',
  'ie.whatif.laterYears': '以后每一年（{years}）都有合格的居住证明',
  'ie.whatif.laterYearsHint':
    '到所选日期，这几年的居住也要证明，问卷里还没有填。合格是指每年至少一件强证明和一件辅助证明。勾选：每年按各有一件算。不勾选：居住证明一项显示为待确认。',
  'ie.whatif.noTrips': '假设没有出境记录',
  'ie.whatif.employmentStart': '在爱尔兰凭就业许可开始工作的日期',
  'ie.whatif.irpExpiresOn': '现有 IRP 卡到期日',
  'ie.whatif.irpPassed':
    '到所选日期，这张卡已经到期。要按那时所持的新卡核对续期窗口，请把这里改成新卡的到期日。',
  'ie.whatif.irpHint':
    'EU／WA 永久居留卡续期已填写证件到期日时，按证件到期日计算，这一项不影响。',
  'ie.whatif.income': '担保人最近一个税年税前收入（€）',
  'ie.whatif.incomeHint': `只在核对家庭许可申请时显示。替换问卷中最近一个税年的数字，问卷没有填税年时按只有这一个税年核对；留空则沿用问卷资料。A 类按最近 ${taxYearsA} 个税年合计核对。`,
  'ie.whatif.invalid': '对比后的资料有未通过问卷校验的项目，请先核对问卷。',
} as const;

export const en: Record<keyof typeof zhCN, string> = {
  ...ieFormEn,
  ...ieGameEn,
  'hub.ie.code': 'IE',
  'hub.ie.paths':
    'Naturalisation · Stamp 4 or 5 · LTR · EU or WA permanent residence',
  'hub.ie.desc':
    'Check every requirement for seven naturalisation routes, work and family Stamp 4, Stamp 5, Long Term Residency and permanent residence under EU Treaty Rights or the Withdrawal Agreement. Compare dates and see what is still to be confirmed, with official sources.',
  'ie.name': 'Ireland',
  'ie.title': 'Naturalisation and long-term residence in Ireland',
  'ie.intro':
    'Choose the pathways relevant to you, check each statutory requirement and see the earliest date you could apply, with anything you still need to provide or have confirmed.',
  'ie.scope':
    'Naturalisation covers ordinary naturalisation, spouses of Irish citizens, minors born in the State or with a naturalised parent, Irish descent or associations, refugees and stateless people, and public service abroad. Residence covers work and family Stamp 4, Stamp 5, Long Term Residency and permanent residence under EU Treaty Rights and the Withdrawal Agreement. Stamp 4, Stamp 5 and LTR are ISD policy. The 2026 Citizenship Bill is not law: the result page shows it in a separate Citizenship Bill column for ordinary and spouse naturalisation, which is not the current law. Discretionary and individual decisions stay to be confirmed.',
  'ie.prepare':
    'Have the start and end dates of each permission (stamp) and IRP, your trips abroad and the evidence for your pathways ready, such as employer letters and payslips, identity and yearly residence evidence, sponsor income, housing and insurance details, or a record of EU residence activities.',
  'ie.privacy':
    'Calculations run in your browser. Drafts and saved scenarios stay on this device. Anyone with a share link can read the answers it contains.',
  'ie.policy.pageTitle': 'Policy basis for Ireland',
  'ie.policy.title': 'Irish law and ISD policy in force',
  'ie.policy.rule.natContinuous':
    'Continuous residence and lawful permission before filing',
  'ie.policy.rule.natAbsences': 'Absences in the final year (70-day rule)',
  'ie.policy.rule.natPrior': 'Total residence in the earlier window',
  'ie.policy.rule.spouseMarriage': 'Length of marriage or civil partnership',
  'ie.policy.rule.stamp4WorkTime': 'Employment period for a work Stamp 4',
  'ie.policy.rule.familyLegacyTime':
    'Time on Stamp 1G or Stamp 3 under family reunification (legacy reference)',
  'ie.policy.rule.wcattTime': 'Qualifying permission period for Stamp 5',
  'ie.policy.change.family2026': 'Family reunification policy, June 2026',
  'ie.policy.change.family2026Summary': `For applications on or after this date, a Category A (Irish citizen) sponsor needs gross income of at least ${euro(categoryA)} over the ${taxYearsA} tax years before applying (previously ${euro(previousCategoryA)}).`,
  'ie.policy.change.family2025':
    'Family reunification policy, November 2025 revision',
  'ie.policy.change.family2025Summary': `From this date, Category C sponsors wait ${categoryCWaitMonths} months under the revised policy, and a couple without children needs gross income above ${euro(categoryC)} in the previous tax year.`,
  'ie.policy.change.childIncome2027': `Income for Category C sponsors with children (${wfpYear})`,
  'ie.policy.change.childIncome2027Summary': `The policy sets this amount by the Working Family Payment limits, which rise on this date. This site has not seen ISD’s ${wfpYear} table, so the amount is estimated as the ${wfpYear} weekly limit times ${wfpWeeks}: ${oneChildEstimate} for one child (${childrenTableYear} table: ${oneChildAmount}). For ${wfpYear} applications, net income in the previous tax year above the estimate is met, at or below the ${childrenTableYear} amount is not met, and anything between is to be confirmed.`,
  'ie.policy.change.registrationFee': 'IRP registration fee',
  'ie.policy.change.registrationFeeSummary': `From this date, a registration or renewal that is not exempt costs ${registrationFee} under S.I. 421/2025.`,
  'ie.policy.change.minor': 'Residence for minors born in the State',
  'ie.policy.change.minorSummary': `From this date, a minor born in the State needs ${minorContinuous} year of continuous residence before filing plus ${minor.priorYears} years in the ${minor.windowYears} before that (amended s15B).`,
  'ie.policy.draftTitle': 'Citizenship Bill (No. 122 of 2026, not law)',
  'ie.policy.rule.draftAbsences':
    'Absences in the final two years (70-day rule)',
  'ie.policy.change.citizenshipBill': 'Citizenship Bill introduced in the Dáil (No. 122 of 2026)',
  'ie.policy.change.citizenshipBillSummary': `The Bill is not law. The Dáil passed it at Second Stage on ${secondStageOn}; Committee and later stages, the Seanad and the President’s signature are still to come (checked ${checkedOn}). Starting on enactment: ordinary naturalisation needs ${continuousYears.value} years’ continuous residence before filing plus ${priorResidenceYears.value.general} years in the ${priorWindowYears.value.general} before that; spouses need ${marriageYears.value} years of marriage, ${continuousYears.value} years’ continuous residence and ${priorResidenceYears.value.spouse} years in the ${priorWindowYears.value.spouse} before that; absences in the ${continuousYears.value} continuous years may total ${absenceDays.value} days, plus ${exceptionalDays.value} in exceptional circumstances; a satisfactory immigration history is required; and time on temporary protection does not count. Starting on dates set by ministerial order: language and civic knowledge, and for ordinary naturalisation also sufficient resources and no debt to a Minister or unpaid court fine. The Schedule 1 offences condition and the exception for applications already made in the September outline are not in the Bill; the Minister said on ${secondStageOn} that applications already made will be considered under the old system. The Citizenship Bill column on the result page uses the Bill; the current law column is unchanged.`,
  'ie.policy.change.generalScheme': 'Outline of the citizenship reform (General Scheme) published',
  'ie.policy.change.generalSchemeSummary': `The Government published an outline that would lengthen the residence and marriage periods, add self-sufficiency, language and civics conditions, and exclude time on temporary protection. It has since become a Bill: see the entry for ${introducedOn}.`,
  'ie.result.draftBillNotice': `The Citizenship Bill column is not the current law. It follows Bill No. 122 of 2026, introduced in the Dáil on ${introducedOn} and passed at Second Stage on ${secondStageOn}. Committee and later stages, the Seanad and the President’s signature are still to come, and the text may change (checked ${checkedOn}). What counts as a satisfactory immigration history and the income, language and other standards are not settled, so that column can at best show “to be confirmed”. If you apply now, the current law column is what counts.`,
  'ie.policy.category': 'Category',
  'ie.policy.maxPoints': 'Maximum points',
  'ie.policy.association.experiential': 'Experiential connection',
  'ie.policy.association.family': 'Family connection',
  'ie.policy.association.cultural': 'Cultural connection',
  'ie.policy.association.establishment': 'Establishment in the State',
  'ie.policy.children': 'Number of children',
  'ie.policy.minimumNetIncome': 'Minimum annual net income ({year})',
  'ie.policy.weeklyLimit': 'Weekly limit ({year})',
  'ie.policy.estimatedNetIncome': 'Estimated annual net income (× {weeks})',
  'ie.result.finishQuestionnaire':
    'Return to the questionnaire and complete the required fields for your pathways before viewing results.',
  'ie.result.projected':
    'This date is projected from your answers. Check that your documents and status will still be valid then, and work it out again with the actual filing date and updated documents.',
  'ie.result.projectedWork':
    'This date is projected from your answers. Check that documents such as the employer’s letter and IRP card will still be valid then, and work it out again with the actual filing date and updated documents.',
  'ie.result.legacyReference':
    'Legacy timing for reference only; it does not affect this pathway.',
  'ie.result.checkMet': 'Met on your answers.',
  'ie.result.checkNotMet': 'Not met on your answers.',
  'ie.result.checkUnknown': 'More information is needed to confirm this.',
  'ie.error.required': 'Complete this field.',
  'ie.error.list': 'Add a record, or choose “Confirm there are none”.',
  'ie.error.date': 'Enter a valid date.',
  'ie.error.number': 'Enter a number of 0 or more (whole numbers for counts).',
  'ie.error.year':
    'Enter a four-digit year from 1900 to 2100 (for example 2024).',
  'ie.error.fraction':
    'Enter a fraction from 0 to 1, for example 0.25 for 25%.',
  'ie.error.order': 'This date cannot be before the start date.',
  'ie.error.pathways': 'Select at least one pathway to check.',
  'ie.error.familyFirstChannel':
    'To check a first registration, choose ordinary family reunification, an overseas de facto application or direct registration as an Irish citizen’s spouse under “Application date and channel”.',
  'ie.error.familySpouseRegistration':
    'Direct registration as an Irish citizen’s spouse is checked as a first registration or renewal. Under what to assess, choose “Granted entry: first registration” or renewal, or choose another channel under “Application date and channel”.',
  'ie.whatif.date': 'Simulation (filing) date',
  'ie.whatif.dateHint':
    'Changing the date only affects the comparison. Check separately whether your documents would still be valid then.',
  'ie.whatif.laterYears':
    'Each later year ({years}) also has qualifying proof of residence',
  'ie.whatif.laterYearsHint':
    'By the date you chose, residence in these years has to be proved as well, and your answers do not cover them yet. Qualifying proof is at least one strong and one supporting document for each year. Ticked: each year counts as having one of each. Unticked: the proof of residence condition shows as to be confirmed.',
  'ie.whatif.noTrips': 'Assume no trips abroad',
  'ie.whatif.employmentStart':
    'Date you started work in Ireland on the employment permit',
  'ie.whatif.irpExpiresOn': 'Expiry on your current IRP',
  'ie.whatif.irpPassed':
    'This card will have expired by the date you chose. To check the renewal window against the new card you will hold then, enter its expiry date here.',
  'ie.whatif.irpHint':
    'An EU or WA permanent residence card renewal uses the card expiry date when you entered it, so this control does not change it.',
  'ie.whatif.income': 'Sponsor’s gross income in the latest tax year (€)',
  'ie.whatif.incomeHint': `Shown only when a family permission application is checked. Replaces the latest tax year in the questionnaire, or is used as the only tax year if none was entered. Leave blank to keep your answers. Category A adds up the latest ${taxYearsA} tax years.`,
  'ie.whatif.invalid':
    'The compared answers fail a questionnaire check. Review the questionnaire first.',
};
