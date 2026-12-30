import { germanyFull2026_11 } from '@uk-immigration/policy-data/germany';

const needsThrough = germanyFull2026_11.values.monthlyNeedsThrough.value;

export const deFormZh = {
  'de.form.step0': '日期与评估路径',
  'de.form.step1': '居留许可、出境记录与文书存续',
  'de.form.step2': '定居通用条件：身份、生计、保险、语言与住房',
  'de.form.step3': '所选定居与自由流动路径专用条件',
  'de.form.step4': '入籍条件',
  'de.form.step5': '申请与考试费用',
  'de.form.optional':
    '未标 * 的项目可留空（留空按待确认评估）。机关裁量或个案决定在获批前可保留「未填 / 不确定」。',
  'de.form.optionalGroup':
    '如适用本节情形，请填写以下项目；整节留空表示未提供该部分资料。',
  'de.form.scope': '选择要评估的路径（可多选）',
  'de.form.group.settlement':
    '定居许可（Niederlassungserlaubnis）与欧盟长期居留（Daueraufenthalt-EU）',
  'de.form.group.citizenship': '入籍（Einbürgerung）',
  'de.form.group.mobility': '许可存续与自由流动永久居住权',
  'de.form.routeError': '请至少选择一条要评估的路径。',
  'de.form.required': '请完成此必填项。',
  'de.form.numberError': '请填写不小于 0 的有效数字。',
  'de.form.integerError': '请填写不小于 0 的整数。',
  'de.form.monthError': '请按 YYYY-MM 格式填写有效年月（如 2025-02）。',
  'de.form.choose': '请选择',
  'de.form.unknown': '未填 / 不确定',
  'de.form.yes': '是',
  'de.form.no': '否',
  'de.form.add': '添加',
  'de.form.remove': '删除',
  'de.form.noRecords': '确认没有记录',
  'de.form.resetRecords': '撤销“没有记录”',
  'de.form.emptyConfirmed': '已确认没有记录。',
  'de.form.noExtra': '该路径使用共用居留时间线与通用条件，无额外专用问题。',
  'de.form.validAtSimulation': '已确认有效期覆盖模拟日（无须填具体到期日）',
  'de.form.ordinaryReturnLimit': '无延期决定（适用普通法定返回期限）',
  'de.form.historyHint':
    '按时间顺序填写德国居留许可与出境记录。若需逐份文书核查 § 51 独立失效事由、长期居留例外或境外返回延期，请在下方「逐份文书存续核查」中补充。',
  'de.form.simulationDateHint':
    '按这一天评估（定居许可按决定日，欧盟长期居留按申请日，入籍按完成日），默认今天。',
  'de.form.firstEntryHint':
    '持国家签证入境的，从入境德国当天起算；入境前的签证期间不计入在德居留。',
  'de.form.permitsHint':
    '每张许可填一行，续期或换发的接着填下一张；新许可生效后之前的许可即结束（即使卡上的到期日更晚）；到期日留空表示一直延续到下一张生效。到期前已申请续期、新卡晚于旧卡到期才发的，请选「是」，否则中间空档按中断计；还在等待决定的也选「是」。在境外重新办了国家签证再回来的，那张许可的生效日期填入境当天。仍有效的最后一张填了到期日的，之后当作按时续期来推算。毕业、研究或培训后的求职许可（§ 20）与机会卡（§ 20a）有法定最长期限，到期日必填，只算到那天；临时目的、临时人道许可同样只算到到期日。定居许可和欧盟长期居留无期限，无需填到期日。',
  'de.form.asylumEndHint':
    '庇护程序的结束日期填联邦移民与难民局（BAMF）认定你受保护的决定日期，不确定可以留空；证明（Bescheinigung）上的有效期不是结束日期。申请过不止一次的，只填最后获准的那一次，以前没有获准的申请不用填（持其他人道许可的，填签发许可之前的最后一次）。同一次申请换过证明的，可以填一行，也可以分行填，最后一行的结束日期填决定日期。决定以后到许可签发以前的空档，网站会按规定处理。',
  'de.form.tripsHint': '每次离开德国填一行，计划中的出行也可以填。',
  'de.form.titlesHint':
    '对当前依赖的居留文书（或多张并存文书）核查 § 51 存续条件。生效日期填与上方居留许可相同的日期即可自动关联同一份文书。留空时，「本路径所依赖的许可仍有效」通常为待确认（蓝卡定居另看决定日是否持有蓝卡）；要得到确定结论，请为当前许可填写一份。',
  'de.form.blueCardEmploymentHint':
    '可逐段填写符合 § 18g 标准的就业与工资月份（模拟日前已结束的月份才计入已确认缴费月；同一工作调薪可分两行并填相同的实际入职日与岗位标识），或在上方直接填写已核定的合格就业并缴费总月数。',
  'de.form.commonIdentity': '身份、护照、入境签证、安全核查与住址登记',
  'de.form.commonLivelihood': '家庭生计、福利与医疗保险',
  'de.form.commonPensionWork': '养老保险缴费、照护折算与工作执业许可',
  'de.form.commonLanguageHousing': '德语能力、法律与社会秩序知识及住房标准',
  'de.form.natIdentity': '身份、居留资格与宪制声明',
  'de.form.natLivelihood': '家庭生计与法定例外',
  'de.form.natLanguageConduct': '德语、公民知识考试与无犯罪安全核查',
  'de.form.feesHint':
    '核对申请规费、处理费预缴、加急附加费、减免资格以及入籍考试或整合课程费用。',

  'de.route.R00': '许可存续与出境（§ 51 AufenthG）',
  'de.route.R01': '一般定居许可（§ 9 AufenthG）',
  'de.route.R02': '技术人员定居（§ 18c Abs. 1 AufenthG）',
  'de.route.R03': '欧盟蓝卡定居（§ 18c Abs. 2 AufenthG）',
  'de.route.R04': '德国公民家属定居（§ 28 Abs. 2 AufenthG）',
  'de.route.R05': '难民定居 · 普通档（§ 26 Abs. 3 Sätze 1–2 AufenthG）',
  'de.route.R05-fast': '难民定居 · 加速档（§ 26 Abs. 3 Sätze 3–4 AufenthG）',
  'de.route.R06': '欧盟长期居留（Daueraufenthalt-EU，§§ 9a–9c AufenthG）',
  'de.route.R07': '一般入籍（StAG § 10）',
  'de.route.R08': '德国公民配偶或登记伴侣入籍（StAG § 9）',
  'de.route.R09': '辅助保护及其他人道定居（§ 26 Abs. 4 AufenthG）',
  'de.route.R10': '企业经营者定居（§ 21 Abs. 4 AufenthG）',
  'de.route.R11': '在德长大的家庭居留子女定居（§ 35 AufenthG）',
  'de.route.R12': '技术人员定居许可持有人的配偶（§ 9 Abs. 3a AufenthG）',
  'de.route.R13': '高资质学术人才定居（§ 18c Abs. 3 AufenthG）',
  'de.route.R14': '德国公务员定居（§ 19c Abs. 4 AufenthG）',
  'de.route.R15': '共同生活结束后的配偶定居（§ 31 Abs. 3 AufenthG）',
  'de.route.R16': '家属随同入籍（StAG § 10 Abs. 2 / § 9 Abs. 1 Satz 3）',
  'de.route.R17': '裁量入籍（StAG § 8）',
  'de.route.R18': '自由流动永久居住权（§ 4a FreizügG/EU）',

  // Fields
  'de.field.simulationDate': '模拟日期',
  'de.field.birthDate': '出生日期',
  'de.field.firstEntry': '首次入境德国的日期',
  'de.field.permits': '居留许可记录',
  'de.field.kind': '许可或文书类型',
  'de.field.from': '生效或开始日期',
  'de.field.to': '到期或结束日期',
  'de.field.until': '结束日期',
  'de.field.renewing': '到期前已申请续期或换发新许可（§ 81 Abs. 4）',
  'de.field.protectedResettlement':
    '该 § 23 Abs. 2 许可属享有难民同等待遇的重新安置决定（§ 23 Abs. 4 / § 104 Abs. 5）',
  'de.field.trips': '出境记录',
  'de.field.departed': '离开德国的日期',
  'de.field.returned': '回到德国的日期',
  'de.field.internationalProtection':
    '这份庇护或难民许可基于难民身份（国际保护，AufenthG § 2 Abs. 13），不只是《基本法》第 16a 条庇护',
  'de.field.foundWithoutRightElsewhere':
    '这次出境期间，在德获国际保护的你在其他欧盟成员国被发现、在当地没有居留权（§ 9b Abs. 1 Satz 5；没有国际保护的可以不填）',
  'de.field.titles': '逐份文书存续核查（§ 51 AufenthG）',
  'de.field.validTo': '文书有效期截止日',
  'de.field.continuingUnder81':
    '按期递交的续期申请在模拟日仍具 § 81 Abs. 4 效力',
  'de.field.noOtherLossEvent':
    '未发生撤回、废止、驱逐等出境与到期以外的失效事由',
  'de.field.lawfulYears':
    '合法居留德国已满年数（用于 § 51 Abs. 2 长期居留例外）',
  'de.field.spouseHasQualifyingLongResidence':
    '同住配偶已合法居留满 15 年（§ 51 Abs. 2）',
  'de.field.ageOnDeparture': '出境时的周岁年龄',
  'de.field.germanSpouseLivingTogether':
    '与德国公民配偶或登记伴侣存在婚姻／伴侣共同生活（§ 51 Abs. 2 Satz 2）',
  'de.field.livelihoodSecured': '生计有保障（§ 51 Abs. 2 Satz 1）',
  'de.field.noDisqualifyingExpulsionInterest':
    '无 § 54 Abs. 1 Nr. 2–5 或 Abs. 2 Nr. 5–7 所列驱逐利益',
  'de.field.priorBlueCardOrQualifyingFamilyTitle':
    '取得欧盟长期居留前曾持欧盟蓝卡或对应家属许可（适用 24 个月离欧期限）',
  'de.field.multipleEntryVisa': '签证为多次入境签证',
  'de.field.visaDurationDays': '签证授权停留总天数',
  'de.field.nonTemporary':
    '本次离境在性质上属非暂时性原因（§ 51 Abs. 1 Nr. 6）',
  'de.field.approvedReturnBy':
    '外管局批准延长的返回截止日（§ 51 Abs. 1 Nr. 7 / Abs. 4）',
  'de.field.exception': '适用的法定出境不失效例外',
  'de.field.militaryDischargedOn': '法定兵役服役结束日期（§ 51 Abs. 3）',
  'de.field.coercionEndedOn':
    '强迫婚姻或阻止返德情势结束日期（§ 51 Abs. 4 Satz 2）',
  'de.field.qualifiesUnder37': '符合 § 37 回归权条件',
  'de.field.outsideArea': '离开欧盟长期居留适用地域的区间',

  // Common fields
  'de.field.contributionMonths':
    '截至模拟日已缴法定养老保险或向可比养老机构缴费的月数',
  'de.field.trainedInGermany':
    '在德国完成了职业培训或大学学业（§ 18c Abs. 1 Satz 2）',
  'de.field.germanB1': '德语达到 B1（§ 18c Abs. 2 Satz 3）',
  'de.field.germanC1': '德语达到 C1（§ 26 Abs. 3 Satz 3）',
  'de.field.blueCardEmploymentMonths':
    '截至模拟日符合 § 18g 条件就业并同期缴费的总月数（未填逐段就业表时使用）',
  'de.field.identityEstablished': '身份已核实（§ 5 Abs. 1 Nr. 1a）',
  'de.field.nationalityEstablishedOrNotRequired':
    '国籍已核实或依法无需单列国籍',
  'de.field.passport': '护照或认可替代证件（§ 3 / § 5 Abs. 1 Nr. 4）',
  'de.field.capableOrRepresented':
    '具备行政程序行为能力或由法定代理人代办（§ 80）',
  'de.field.humanitarianIdentityOrPassportWaiver':
    '人道路径的身份或护照要求豁免决定（§ 5 Abs. 3）',
  'de.field.evidenceAndAttendance':
    '已配合提交证明、到场及采集生物识别资料（§§ 81、82）',
  'de.field.entry': '持所需签证入境、境内申请资格或豁免（§ 5 Abs. 2）',
  'de.field.security': '驱逐事由与公共安全状况（§ 5 Abs. 1 Nr. 2–3）',
  'de.field.securityAuthority': '安全机关核查结果（§§ 73、79）',
  'de.field.address': '主要住所登记与管辖机关',
  'de.field.movedOn': '迁入当前住所的日期（BMG § 17）',
  'de.field.registeredOn': '完成住址登记（Anmeldung）的日期',
  'de.field.transition': '2005 年前旧居留文件或过渡条款适用情况（§ 104）',
  'de.field.livelihoodAuthority':
    '主管机关对家庭生计的核定（§ 9 Abs. 2 Satz 1 Nr. 2；尚未核定时按下方家庭预算核算）',
  'de.field.benefits': '家庭领取公共福利情况（§ 2 Abs. 3）',
  'de.field.livelihoodMedicalWaiver':
    '因疾病或残障免除生计要求的机关决定（§ 9 Abs. 2 Satz 6）',
  'de.field.household': `家庭预算核算明细（§ 2 Abs. 3 / RBSFV 2026，数额适用至 ${needsThrough}）`,
  'de.field.members': '家庭需求核定单元成员档位（每人添一项）',
  'de.field.countableMonthlyIncome':
    '可计入的家庭月净收入（欧元，含可执行扶养费）',
  'de.field.warmRent': '每月暖租或住房支出（欧元）',
  'de.field.additionalNeeds': '每月法定特殊需求金额（Mehrbedarf，欧元）',
  'de.field.uncoveredPremiums': '未从净收入扣除的必要保险费（欧元）',
  'de.field.sustainable': '该收入来源在可预见期间内稳定持续',
  'de.field.scopeAndDeductionsConfirmed':
    '家庭核算范围及法定扣除项已按规定核实',
  'de.field.insurance': '本人及受保家庭成员的医疗保险类别（每人或每项添一行）',
  'de.field.insuranceWaiver': '医疗保险要求的单独豁免决定',
  'de.field.creditedCareMonths': '可计入养老保险的家庭照护月数',
  'de.field.spouseInHousehold':
    '与配偶或登记伴侣同住并存在婚姻共同生活（§ 9 Abs. 3）',
  'de.field.spouseContributionMonths': '同住配偶已缴法定或可比养老保险的月数',
  'de.field.recognisedEducation':
    '目前在读可获认可学业、职业或高校文凭的教育（§ 9 Abs. 2 Satz 3）',
  'de.field.pensionEquivalentOrMedicalWaiver':
    '养老保险要求的等值保障或疾病／残障免除决定',
  'de.field.employmentAuthorisedOrNotRequired':
    '本人已获受雇许可或无需受雇许可（§ 9 Abs. 2 Satz 1 Nr. 5）',
  'de.field.permanentProfessionalPermissionOrNotRequired':
    '本人持有长期执业许可或该职业无需执业许可（§ 9 Abs. 2 Satz 1 Nr. 6）',
  'de.field.spouseEmploymentAuthorised': '同住配偶已获受雇许可或无需受雇许可',
  'de.field.spouseProfessionalPermission':
    '同住配偶持有长期执业许可或无需执业许可',
  'de.field.provenGerman': '已获认可的德语证书等级（CEFR）',
  'de.field.integrationCoursePassed':
    '已顺利结业整合课程（Integrationskurs，§ 9 Abs. 2 Satz 2）',
  'de.field.simpleSpokenGerman':
    '具备简单口语交流能力（§ 9 Abs. 2 Satz 5 / § 104 Abs. 2）',
  'de.field.courseRightOrDutyException':
    '入境时无权亦无义务参加整合课程（§ 9 Abs. 2 Satz 5）',
  'de.field.languageWaiver': '因疾病、残障或其他法定事由免除德语要求的决定',
  'de.field.knowledgeEvidence':
    '德国法律、社会秩序与生活知识（LiD）的替代证明方式',
  'de.field.orientationScore':
    'Leben in Deutschland（LiD）考试答对题数（0–33）',
  'de.field.knowledgeWaiver': '因疾病、残障或其他法定事由免除知识考试的决定',
  'de.field.housing': '住房面积与居住标准明细（§ 2 Abs. 4）',
  'de.field.authorityAccepted': '主管机关已确认住房符合当地标准',
  'de.field.localMinimumM2': '当地规定的最低居住面积（平方米）',
  'de.field.usableM2': '住房实际可用面积（平方米）',
  'de.field.qualityAndOccupancyConfirmed': '房屋结构质量与居住人数符合当地规定',
  'de.field.householdAges': '同住家庭成员周岁年龄（用于联邦指引参考面积计算）',

  // Settlement specific fields
  'de.field.skilledQualification':
    '符合 Fachkraft 法定资格（具备认可的职业培训资格或高校学位，§ 18 Abs. 3）',
  'de.field.currentSkilledPost':
    '目前实际从事的合格岗位类别（§ 18c Abs. 1 Satz 1 Nr. 2）',
  'de.field.skilledAlternativePension':
    '技术人员养老缴费的等值替代或疾病残障免除决定',
  'de.field.initialSkilledPermit':
    '首次申请 §§ 18a/b 技术人员居留许可核查（可选，仅作提示）',
  'de.field.appliedOn': '申请日期',
  'de.field.jobAndQualificationRecognised': '岗位与职业／学术资格已获认可',
  'de.field.occupationalLicenceAndBA': '所需执业许可与联邦就业局（BA）同意齐备',
  'de.field.genuineOfferConfirmed': '已有真实具体的工作聘用合同或邀约',
  'de.field.annualGrossSalary': '税前年薪（欧元）',
  'de.field.adequatePension': '具备适当的养老保障（年满 45 岁首次申请时适用）',
  'de.field.publicInterestException':
    '主管机关放宽年薪或养老门槛的决定（公共利益、地区／行业特殊情况，或略低于年薪线、略超过年龄线）',

  // R03 Blue Card
  'de.field.blueCard': '欧盟蓝卡定居与岗位条件（§ 18c Abs. 2 / § 18g）',
  'de.field.fastTrack':
    '适用 B1 语言 21 个月较短档（选「否」为 A1 语言 27 个月普通档）',
  'de.field.language': '蓝卡路径已证实的德语等级',
  'de.field.languageWaiverAcceptedForTier': '本档德语要求的豁免已获准',
  'de.field.languageWaiverPendingForTier': '本档德语要求的豁免申请仍在审理',
  'de.field.cardHeldAtDecision': '决定日持有有效欧盟蓝卡',
  'de.field.creditBeforeInterruption':
    '就业曾有中断时，主管机关是否认可计入中断前的合格就业月数',
  'de.field.countableAnnualGross': '可计税前年薪（欧元）',
  'de.field.openEndedContract':
    '当前劳动合同无固定期限（满足 § 18g Abs. 3 至少六个月的要求）',
  'de.field.contractMonths': '当前劳动合同期限（月，至少 6 个月）',
  'de.field.jobInGermanyMatchesQualification':
    '在德受雇岗位与学历／专业资质相符',
  'de.field.requiredLicencesHeld':
    '已持有从事该职业所需的执业许可（或无需许可）',
  'de.field.genuineEmployment': '属于真实受雇关系',
  'de.field.noExclusionUnder19f':
    '无 § 19f Abs. 1–2 所列排除事由（如外派员工、庇护待决等）',
  'de.field.qualification': '蓝卡学历或高等教育同等资格类别',
  'de.field.recognisedQualification':
    '学历或资格已在德国获正式认可（或属德国学位）',
  'de.field.tertiaryProgrammeYears': '等同高等教育课程的规定修业年限（年）',
  'de.field.tertiaryLevel': '等同高等教育的 DQR / EQF 资格等级',
  'de.field.isco': '岗位 ISCO-08 职业代码（如 2512、2141、2411）',
  'de.field.degreeOn': '取得高校学位的日期（用于核对毕业 3 年内低薪资档）',
  'de.field.applicationOn': '本次申请日期',
  'de.field.blueCardApplicationOn':
    '本次蓝卡申请（首发或续签）的递交日期（用于核对应届毕业生低薪资档）',
  'de.field.naturalisationApplicationOn': '入籍申请递交日期',
  'de.field.firstGraduateCardOn':
    '首次以应届毕业生低档获发蓝卡的日期（用于 24 个月内续签判断）',
  'de.field.renewal': '本次为应届毕业生蓝卡的续签',
  'de.field.employmentAgencyApproved':
    '联邦就业局（BA）已批准低薪资档或 IT 经验路径就业',
  'de.field.relevantItYearsInLookback':
    '近 7 年内具有同等大学水平的 IT 相关工作经验年数',
  'de.field.itExperienceNeededForJob': '当前 IT 岗位要求具备该项专业经验',
  'de.field.employmentStartedOn': '首次蓝卡合格就业的入职日期',
  'de.field.latestRelevantChangeOn': '最近一次需通报的换岗或工作变更日期',
  'de.field.changeReported':
    '首 12 个月内的换岗或变更已按 § 82 Abs. 1 Satz 6 通报',
  'de.field.jobChangeDecision': '外管局对换岗通报的处理状态（§ 18g Abs. 4）',
  'de.field.employment': '逐段蓝卡就业与同期养老缴费记录',
  'de.field.firstMonth': '起始工资月（YYYY-MM）',
  'de.field.lastMonth': '截止工资月（YYYY-MM）',
  'de.field.jobId': '岗位标识（同一岗位分段调薪请填相同标识，可选）',
  'de.field.startedOn': '该岗位实际第一工作日',
  'de.field.endedOn': '该岗位实际或合同约定的最后工作日（仍在职可留空）',
  'de.field.payBand': '适用的蓝卡薪资档位',
  'de.field.qualifyingWork': '该段属于符合 § 18g 要求的合格就业',
  'de.field.pensionForSameMonths':
    '该段月份已缴法定养老保险或获认可的等值养老保障',
  'de.field.historicalPayAccepted':
    '主管机关已认可既往工资差额或按旧法标准达标',
  'de.field.historicalPayReviewPending':
    '工资构成、短时工作（Kurzarbeit）或育儿假期间仍待机关核定',

  // R04 German family
  'de.field.germanFamilyBasis': '与德国公民的亲属关系类别（§ 28 Abs. 1–2）',
  'de.field.germanFamilyLifeInGermany':
    '与该德国公民在德国继续实际家庭共同生活',
  'de.field.germanChildBirthDate': '所照护德国籍未成年子女的出生日期',
  'de.field.familyChildUnmarried': '相关子女未婚',
  'de.field.parentCareRecognised':
    '申请人对该德国籍未成年子女享有并实际行使亲权照护',
  'de.field.continuedFamilyBasis':
    '子女成年后机关是否认可继续按 § 28 维持家庭居留',
  'de.field.germanFamilyIncomeException':
    '德国公民家属路径的生计要求例外（BVerwG 1 C 12.10）',
  'de.field.parentOwnIncomeSufficient':
    '作为父母本人的个人收入足以维持自身生计',
  'de.field.householdShortfallOnlyGermanMembers':
    '家庭生计缺口仅由德国公民家庭成员产生',

  // R05 Refugee
  'de.field.protectionTitle': '现持保护或重新安置居留许可依据（§ 26 Abs. 3）',
  'de.field.resettlementWithdrawalGrounds': '存在重新安置许可的撤回或废止事由',
  'de.field.bamfNotice': 'BAMF 关于废止、撤回或剥夺保护的机关间通知状态',
  'de.field.refugeeIncome': '难民定居生计核查（普通档与加速档）',
  'de.field.ordinaryDecision':
    '主管机关对普通档生计（主要由自身收入负担）的结论',
  'de.field.acceleratedDecision':
    '主管机关对加速档生计（压倒性由自身收入负担）的结论',
  'de.field.berlin': '适用柏林外管局公布的福利占比口径（SGB II/XII 占比核查）',
  'de.field.totalMonthlyIncome': '家庭每月总可用收入（欧元，含福利）',
  'de.field.monthlySgbIIXII':
    '其中每月领取的 SGB II / SGB XII 福利金额（欧元）',
  'de.field.medicalExemption': '普通档因疾病或残障免除生计要求的机关决定',
  'de.field.unraisedRetirementAge':
    '适用 SGB VI § 235 Abs. 2 Satz 3 未上调的 65 岁法定退休年龄保护条款',

  // R06 EU long-term
  'de.field.euExcludedStatus':
    '是否属于 § 9a Abs. 3 排除在欧盟长居之外的居留身份',
  'de.field.euRegularIncome':
    '本人及法定扶养家属具有固定、规律且可持续的收入（§ 9c Satz 1）',
  'de.field.euTaxDutiesFulfilled':
    '已履行全部适用纳税义务（§ 9c Satz 1 Nr. 1）',
  'de.field.euWorkLicences':
    '以工作取得收入时，本人或同住配偶所需的就业及执业许可（§ 9c Satz 1 Nr. 4）',
  'de.field.euRetirementProvision':
    '本人或同住配偶的未来养老保障情况（§ 9c Satz 1 Nr. 2）',
  'de.field.euCareCover':
    '本人及适用家属的长期医疗保险与护理保险（Pflegeversicherung，§ 9c Satz 1 Nr. 3）',
  'de.field.euMobility':
    '跨欧盟成员国蓝卡居留累计（§ 9b Abs. 2，曾在其他欧盟国持蓝卡时填写）',
  'de.field.personalScope': '本人属蓝卡持有人或符合 § 30/32 的随行家属',
  'de.field.immediatelyPriorOtherStateBlueCard':
    '来德前紧接持有另一欧盟成员国签发的欧盟蓝卡',
  'de.field.germanBlueSince': '在德国开始持有欧盟蓝卡的日期',
  'de.field.periods': '跨欧盟居留与离欧区间明细（须连续覆盖申请日前期间）',
  'de.field.euPeriodKind': '该期间的居留类别（§ 9b）',

  // R09 Humanitarian
  'de.field.humanitarianCurrentTitle':
    '目前持有 AufenthG 第 2 章第 5 节的人道居留许可（§ 26 Abs. 4）',
  'de.field.humanitarianCreditedSince':
    '计入先前庇护程序并扣除不计入出境后的核定居留起算日（留空则按上方许可与出境表推算）',
  'de.field.humanitarianDecision': '主管机关对 § 26 Abs. 4 人道定居的裁量决定',

  // R10 Entrepreneur
  'de.field.businessPermit': '现持 § 21 自雇／经营居留许可的类别',
  'de.field.continuousBusinessSince':
    '在 § 21 企业经营许可下连续实际经营的起始日期',
  'de.field.businessSustainability':
    '主管机关对企业经营成功及业务可持续前景的认定（§ 21 Abs. 4 Satz 2）',
  'de.field.businessGrant': '主管机关对 § 21 Abs. 4 企业经营定居的裁量决定',
  'de.field.initialBusinessPermit':
    '首次申请 § 21 自雇／企业居留许可核查（可选，仅作提示）',
  'de.field.economicOrRegionalNeed': '存在经济利益或地区性需求（§ 21 Abs. 1）',
  'de.field.positiveEconomicImpact': '业务预计对经济产生积极影响',
  'de.field.financingSecured': '项目融资已由自有资本或贷款承诺落实',
  'de.field.alternativeLegalBasis': '国际条约或自由职业等替代许可依据的认定',

  // R11 Child raised in Germany
  'de.field.childPermitBasis':
    '子女现持居留许可的法律依据（§ 35 / § 26 Abs. 3–4）',
  'de.field.childHumanitarianReferral':
    '未成年入境的人道居留子女，机关是否准用 § 35 定居条款',
  'de.field.childPermitSince':
    '首次在 18 岁生日前获发并连续持有合格居留许可的起始日期',
  'de.field.childForeignSchoolDays':
    '相关生日前（或成年决定日前）在德国境外上学的累计天数（§ 35 Abs. 2）',
  'de.field.childSchoolCredit': '境外上学期间的居留连续性折算认定',
  'de.field.childLanguageB1': '成年申请人德语达到 B1（未满 18 岁免此项）',
  'de.field.childSecureLivelihood':
    '成年申请人生计有保障（或在读认可学历教育）',
  'de.field.childEducation': '目前在读或进行中的学校、职业培训或大学学业',
  'de.field.childLanguageMedicalWaiver':
    '因疾病或残障免除子女定居德语要求的决定（§ 35 Abs. 4）',
  'de.field.childLivelihoodMedicalWaiver':
    '因疾病或残障免除子女定居生计要求的决定（§ 35 Abs. 4）',
  'de.field.childPersonalExpulsionInterest':
    '存在基于个人行为的驱逐事由（§ 35 Abs. 3 Satz 1 Nr. 1）',
  'de.field.childYouthSentenceDeferred':
    '被依少年法院法（JGG § 27）推迟裁定少年刑罚',
  'de.field.childJudgments':
    '近 3 年内的刑事裁判记录（§ 35 Abs. 3 Satz 1 Nr. 2）',
  'de.field.judgmentKind': '裁判类型',
  'de.field.judgmentDate': '判决生效日期',
  'de.field.intentional': '属于故意犯罪',
  'de.field.amount': '少年刑或自由刑月数，或罚金日额（Tagessätze）数',
  'de.field.childDependsOnSgbIIXIIorVIII':
    '依赖 SGB II / SGB XII 或 SGB VIII 青少年援助维持生计（§ 35 Abs. 3 Satz 1 Nr. 3）',
  'de.field.childExceptionDecision':
    '存在 § 35 Abs. 3 阻却事由时，机关是否作出了个案裁量授予决定',

  // R12 Skilled spouse
  'de.field.spouseHoldsSkilledSettlement':
    '配偶持有 § 18c 技术人员或蓝卡定居许可（§ 9 Abs. 3a）',
  'de.field.spousalCommunityContinues': '与该配偶继续保持夫妻婚姻共同生活',
  'de.field.qualifyingSpousePermitSince':
    '申请人本人连续持有居留许可的起始日期',
  'de.field.regularWeeklyHours':
    '申请人本人每周固定实际工作小时数（至少 20 小时）',
  'de.field.irregularHoursAssessment':
    '工时不固定或自雇时，主管机关对每周满 20 小时的核定结论',

  // R13 Academic
  'de.field.highlyQualifiedAcademic':
    '具备特殊专业知识的学者，或处于突出岗位的教学／科研人员（§ 18c Abs. 3）',
  'de.field.exceptionalAcademicPost':
    '主管机关认可属于 § 18c Abs. 3 高资质特殊个案',
  'de.field.stateConsent': '主管州最高机关同意状态（§ 18c Abs. 3 Satz 2）',
  'de.field.integrationProspects':
    '主管机关对无需国家援助即可融入德国生活并维持生计的预测决定',

  // R14 Civil servant
  'de.field.civilAppointment':
    '由德国公法雇主正式任命的公务员身份（Ernennungsurkunde，§ 19c Abs. 4）',
  'de.field.civilServicePermitSince':
    '在德国公务任用关系下连续持有居留许可的起始日期',

  // R15 Former spouse
  'de.field.formerFamilyLifeEnded': '夫妻婚姻共同生活结束的日期（§ 31 Abs. 3）',
  'de.field.formerSpousePermanentTitle': '原配偶目前持有的永久居留头衔类别',
  'de.field.formerSpouseMaintenance':
    '原配偶从自有资金支付可执行扶养费并保障生计的情况',

  // R18 Free movement
  'de.field.freedom': '欧盟／欧洲经济区自由流动永久居住权（§ 4a FreizügG/EU）',
  'de.field.withinPersonalScope':
    '本人属欧盟／EEA 公民，或符合 FreizügG/EU §§ 3、3a、4a 的合格家庭成员',
  'de.field.permanentRightPreviouslyAcquired':
    '此前已依法取得自由流动永久居住权',
  'de.field.basis': '自由流动居留权依据',
  'de.field.freedomPeriods': '自由流动居住期间及每段的权利依据',
  'de.field.earlyBasis': '适用的提前取得情形',
  'de.field.seekingWithGenuineProspects':
    '求职满 6 个月后，仍有有据可查的持续求职与录用前景',
  'de.field.searchSince': '实际开始在德求职的日期（若早于本段起始日）',
  'de.field.resourcesAndInsurance':
    '非就业期间具备充足生活资源与医疗保险（§ 4）',
  'de.field.familyRightConfirmed':
    '随行或团聚家属的派生自由流动权及共同生活已核实',
  'de.field.retainedPersonalRightConfirmed':
    '家庭关系终止或主权利人死亡／离境后，家属保留独立居留权已核实',
  'de.field.annualOrdinaryAbsenceMonths':
    '各居留年度内的普通离德月数（每年添一项，每年不超过 6 个月）',
  'de.field.importantAbsences':
    '因怀孕生育、重病、学习培训或外派等重大原因的单次较长离德记录（最多 1 次、不超 12 个月）',
  'de.field.months': '月数',
  'de.field.importantAbsenceMonths': '该次离德月数',
  'de.field.reasonAccepted': '重大离境原因及期限符合 § 4a Abs. 6 要求',
  'de.field.early': '未满 5 年提前取得永久居住权的法定情形（§ 4a Abs. 2–4）',
  'de.field.qualifyingWorker': '触发事件发生前属合格受雇人员或自雇人员',
  'de.field.continuousResidenceYearsAtEvent': '事件发生时已在德连续居住年数',
  'de.field.finalMonthsWorked': '事件发生前在德连续工作月数',
  'de.field.ageAtRetirement': '退休时的周岁年龄',
  'de.field.retiredUnderEarlyScheme': '属于法定提前退休情形',
  'de.field.ceasedBecauseFullyIncapacitated':
    '因完全丧失劳动能力而停止在德工作',
  'de.field.occupationalInjuryWithGermanPension':
    '因工伤或职业病失能，且有权领取德国机构支付的养老／工伤金',
  'de.field.spouseNationalityException':
    '配偶或伴侣为德国公民（或因与该劳动者结婚而丧失德国籍）',
  'de.field.continuousGermanWorkYears':
    '转为跨境工作前已在德连续居住并工作的年数',
  'de.field.worksInOtherMemberState': '目前在另一欧盟／EEA 成员国受雇或自雇',
  'de.field.retainsGermanHome': '在德国保留住所',
  'de.field.returnsWeekly': '通常每天或至少每周返回德国住所一次',
  'de.field.familyWasResidentWithWorker': '家属与该劳动者在德国共同居住',
  'de.field.occupationalDeath': '劳动者因工伤或职业病死亡',
  'de.field.survivingPartnerNationalityException':
    '健在配偶或伴侣曾因与该劳动者结婚而丧失德国国籍',
  'de.field.workerAcquiredEarlyRight':
    '该劳动者本人已依 § 4a Abs. 2 提前取得永久居住权',
  'de.field.subsequentTrips':
    '取得永久居住权后的离德记录（核查连续离德是否超 2 年）',
  'de.field.freedomNonTemporary':
    '本次离德在性质上属非暂时性原因（§ 4a Abs. 7 FreizügG/EU）',
  'de.field.lossDecision': '关于自由流动永久居住权存续或丧失的机关认定',

  // Step 4 Citizenship
  'de.field.marriedOn': '与德国公民结婚或登记伴侣关系的日期（StAG § 9）',
  'de.field.spouseGermanSince':
    '配偶成为德国公民的日期（一直为德国公民可留空）',
  'de.field.historicAcceleratedApplicationPending':
    '2025-10-30 废止前已递交且仍在审理的旧法 § 10 Abs. 3 三年加速入籍申请',
  'de.field.foreignNationalOrStateless':
    '申请人为外国人或无国籍人（非德国公民）',
  'de.field.identityAndNationalityEstablished':
    '身份及现有国籍（或无国籍身份）已查明',
  'de.field.canActWithoutGuardian':
    '除年龄外具备完全行为能力（无监护人同意限制，StAG § 34）',
  'de.field.representedByLaw': '未满 16 岁或受限时由法定代理人有效代理申请',
  'de.field.lawfulHabitualResidence': '在德国有合法惯常居所（生活中心在德国）',
  'de.field.currentTitle':
    '入籍完成日持有的居留头衔或具体法条（StAG § 10 Abs. 1 Nr. 2）',
  'de.field.countedResidenceSince':
    '经 § 12b 核定的连续合法惯常居住起算日（留空则按上方居留许可与出境表推算）',
  'de.field.constitutionalAndLoyaltyDeclaration':
    '作出拥护基本法自由民主基本秩序的承诺及忠诚声明（§ 10 Abs. 1 Nr. 1）',
  'de.field.historicalResponsibilityDeclaration':
    '承认德国国家社会主义不法政权的历史责任及保护犹太生活声明（§ 10 Abs. 1 Nr. 1a）',
  'de.field.historicalResponsibilityDeclarationLegacy':
    '承认德国的历史责任及保护犹太生活（旧版模拟器声明）',
  'de.form.historicalResponsibilityDeclaration':
    '声明涵盖德国对国家社会主义不法政权及其后果的特殊历史责任，尤其是保护犹太生活，以及各民族和平共处与禁止发动侵略战争。联邦适用说明也将承认德国与以色列的特殊关系及以色列的安全与生存权列入声明涵义。书面手续由受理机关说明。',
  'de.field.solemnDeclaration':
    '在证书交付仪式上作出 § 16 庄严声明（未满 16 岁免）',
  'de.field.certificateHandedOver':
    '入籍证书（Einbürgerungsurkunde）已正式交付（程序提示）',
  'de.field.sustainableHouseholdSupport':
    '本人及受扶养家属生计可持续保障（同时评估定居路径时，可留空并按定居通用条件中的家庭预算核算）',
  'de.field.withoutSgbIIorXII': '未领取 SGB II（Bürgergeld）或 SGB XII 福利',
  'de.field.incomeException':
    '领取 SGB II / XII 时的法定生计例外类别（§ 10 Abs. 1 Nr. 3a–c）',
  'de.field.fullTime': '本人全职工作情况（近 24 个月内全职满 20 个月）',
  'de.field.workingFullTimeNow': '决定日仍在全职工作',
  'de.field.monthsInWindow': '近 24 个月内实际全职工作的月数（0–24）',
  'de.field.partnerFullTime': '同住配偶或伴侣的全职工作情况',
  'de.field.livesWithPartnerAndMinorChild':
    '与该全职工作伴侣及一名未成年子女共同家庭生活',
  'de.field.exceptionForecastAccepted':
    '机关已确认适用该生计例外及持续供养预测',
  'de.field.historicalWorker':
    '西德招募劳工（Gastarbeiter）或东德合同工（Vertragsarbeitnehmer）身份',
  'de.field.historicalWorkerKind': '历史劳工类别',
  'de.field.workerArrivedOn': '劳工首次按协议或合同入境的日期',
  'de.field.applicant': '申请人在历史劳工家庭中的身份',
  'de.field.spouseJoinedInConnection': '作为配偶系在时间上关联的家庭团聚中赴德',
  'de.field.benefitsNotAttributable':
    '需领取福利非因本人可归责原因造成（历史劳工或 2023-08-23 前旧申请适用）',
  'de.field.germanEvidence':
    '入籍德语证明等级或同等认可（StAG § 10 Abs. 1 Nr. 6）',
  'de.field.ageAppropriateGerman':
    '未满 16 岁申请人具备与年龄相称的德语能力（§ 10 Abs. 4 Satz 2）',
  'de.field.oralEverydayGerman':
    '具备日常口语交流能力（适用历史劳工或困难豁免时）',
  'de.field.languageException':
    '入籍德语与公民知识要求的法定豁免类别（§ 10 Abs. 4a、6）',
  'de.field.knowledge':
    '公民知识与入籍考试（Einbürgerungstest / LiD，§ 10 Abs. 1 Nr. 7）',
  'de.field.knowledgeKind': '知识证明方式',
  'de.field.correct': '考试答对题数（共 33 题，至少 17 题合格）',
  'de.field.criminalRecord':
    '刑事记录与待决侦查／诉讼（StAG §§ 10 Abs. 1 Nr. 5、12a）',
  'de.field.criminalRecordKind': '刑事记录情形',
  'de.field.disregard': '机关对境外判决或保安处分的核定结论',
  'de.field.dayRates': '各次生效罚金判决的日额（Tagessätze，每项一笔判决）',
  'de.field.lowerCombinedDayRates':
    '法院合并执行的较低总罚金日额（Gesamtstrafe，如有）',
  'de.field.fineDayRates': '混合刑罚中的各次罚金日额（Tagessätze）',
  'de.field.prisonDays': '混合刑罚中折算的自由刑总天数',
  'de.field.custodyMonths': '各项自由刑判决的刑期合计（月）',
  'de.field.allCustodySuspendedAndRemitted':
    '全部自由刑均已宣告缓刑并在缓刑期满后免刑',
  'de.field.lowerCombinedDays': '混合刑罚经合并计算的较低总日额／天数（如有）',
  'de.field.suspendedAndRemitted': '该自由刑已宣告缓刑并在缓刑期满后免除刑罚',
  'de.field.judgmentFoundHateMotive':
    '判决认定犯罪出于反犹、种族主义、仇外或其他蔑视人性的动机（§ 12a Abs. 1 Satz 2）',
  'de.field.disregardExcess':
    '刑量刚超出 90 日额／3 个月缓刑上限（不超 21 日额）时，机关是否决定忽略（§ 12a Abs. 1 Satz 3）',
  'de.field.exclusionReview': '§ 11 法定排除事由与宪法保卫安全核查结论',
  'de.field.naturalisationBar':
    '入籍 Sperrfrist（StAG § 35a）：入籍按 § 35 被撤回且决定已不可撤销，或国籍机关在入籍程序中正式认定，你为本人或他人取得入籍而欺诈、胁迫、行贿，或故意就入籍的实质要件作出或使用不实或不完整的陈述',
  'de.field.naturalisationBarKind': '有没有收到这类正式决定',
  'de.field.eventOn':
    '最近一次有效决定的日期：撤回不可撤销之日，或认定决定作出之日',
  'de.field.spouse': '德国公民配偶或登记伴侣入籍专用条件（StAG § 9）',
  'de.field.status': '婚姻或登记伴侣关系当前状态',
  'de.field.recognisedGermanRelationship':
    '婚姻或登记伴侣关系在德国法下有效，且对方为德国公民',
  'de.field.genuineFamilyLife': '双方在德国存在真实的婚姻／伴侣共同生活',
  'de.field.prolongedSeparationPeriod':
    '曾有长期分居时，机关对可计居住期间的核定结论（无长期分居可留空）',
  'de.field.sharedGermanChildBornOn':
    '双方共同未成年德国籍子女的出生日期（关系终结特例 § 9 Abs. 2）',
  'de.field.spouseEndedOn':
    '婚姻或登记伴侣关系依法终结之日，或德国籍配偶去世之日',
  'de.field.custodyAndFamilyLifeWithChild':
    '申请人对该未成年德国籍子女享有监护权并与其共同生活',
  'de.field.publicInterestShortening':
    '结婚满 3 年时，机关是否准予缩短居住年限（§ 9 Abs. 1 Satz 2）',
  'de.field.family':
    '家属随同入籍专用条件（StAG § 10 Abs. 2 / § 9 Abs. 1 Satz 3）',
  'de.field.mainRoute': '主申请人的入籍法律依据',
  'de.field.relation': '随同申请人与主申请人的亲属关系',
  'de.field.mainNaturalisationAndTimelyJointApplication':
    '主申请人同时获准入籍，且随同申请已按时一并提出',
  'de.field.actualFamilyLifeSince':
    '与主申请人开始实际婚姻／家庭共同生活的日期',
  'de.field.custodyAndFamilyLife':
    '主申请人对随同未成年子女享有监护权并共同生活',
  'de.field.independentlyEligible':
    '已满 16 岁的随同子女是否满足独立入籍指导条件',
  'de.field.decision': '主管机关对本项裁量申请的决定',
  'de.field.discretionary': '裁量入籍专用条件（StAG § 8）',
  'de.field.accommodation':
    '在德国有自己的住房或稳定的可居住住所（§ 8 Abs. 1 Nr. 3）',
  'de.field.sustainableSupportIncludingInsurance':
    '能够以自有收入、财产或可执行扶养权长期维持本人及家属生计与疾病养老保障（§ 8 Abs. 1 Nr. 4）',
  'de.field.maintenanceWaiver':
    '基于公共利益或避免特别困难免除 § 8 生计要求的决定（§ 8 Abs. 2）',
  'de.field.convictionWaiver': '对刑事记录给予个案裁量豁免的决定',
  'de.field.integrationException':
    '对通常整合指引（居留年限、语言或知识）准予个案例外的决定',

  // Step 5 Fees
  'de.field.applicationDate': '拟申请或计费基准日期（留空按模拟日期计）',
  'de.field.stage': '当前申请或撤回／审理阶段',
  'de.field.reduction': '法定费用减免或协定费率类别',
  'de.field.assessedFee': '主管机关针对本案实际核定的规费金额（欧元）',
  'de.field.paid': '已缴纳的规费金额（欧元）',
  'de.field.expressAccepted': '已申请并获受理加急制证服务（§ 45a AufenthV）',
  'de.field.personalTaxableIncome':
    '随同入籍的未成年子女是否有独立应税收入（决定适用 €51 或 €255 费率）',
  'de.field.euDocument':
    '申请签发的自由流动永久居留文书类别（§ 47 Abs. 3 / § 45c AufenthV）',
  'de.field.citizenshipTest': '入籍考试（Einbürgerungstest）报考与收费渠道',
  'de.field.stateTestQuote': '州立入籍考试机构报价（欧元）',
  'de.field.integration': '整合课程、LiD 考试或语言考试收费类别',
  'de.field.providerQuote': '商业语言考试或重考机构报价（欧元）',
  'de.field.courseReimbursementBase':
    '所报整合课程单元的基准分担金额（欧元，个人通常承担 50%）',
  'de.field.courseExemption': '整合课程个人费用分担豁免状态（IntV § 9 Abs. 2）',
  'de.field.employeeGrossAnnual':
    '受雇申请人税前年收入（欧元，用于按子女人数核算整合课低收入豁免线）',
  'de.field.qualifyingChildren': '共同生活或受抚养的未成年子女人数',

  // Options
  'de.option.study': '大学学习（§ 16b）',
  'de.option.training': '职业培训或进修（§ 16a）',
  'de.option.skilled': '技术工人（§§ 18a、18b）',
  'de.option.research': '研究人员（§ 18d）',
  'de.option.blue-card': '欧盟蓝卡（Blaue Karte EU，§ 18g）',
  'de.option.german-family': '与德国公民团聚的家属（§ 28）',
  'de.option.other': '其他长期目的居留许可（如与外国人团聚、其他工作）',
  'de.option.temporary': '临时目的居留许可（如互惠生、季节工作、语言课）',
  'de.option.job-seeking': '毕业、研究或培训后求职许可（§ 20）',
  'de.option.opportunity-card': '找工作用的机会卡（Such-Chancenkarte，§ 20a）',
  'de.option.follow-up-card': '后续机会卡（Folge-Chancenkarte，§ 20a）',
  'de.option.protection': '庇护权人或难民（§ 25 Abs. 1、Abs. 2 Satz 1）',
  'de.option.subsidiary': '辅助保护（§ 25 Abs. 2 Satz 2）',
  'de.option.resettlement': '联邦接收承诺居留（§ 23 Abs. 2）',
  'de.option.integration': '融入类人道居留（§ 23 Abs. 1、§ 25a、§ 25b）',
  'de.option.humanitarian':
    '其他人道居留（§ 22、§ 23a、§ 25 Abs. 3、Abs. 4 Satz 2、Abs. 5）',
  'de.option.temporary-humanitarian':
    '临时保护或临时停留（§ 24、§ 25 Abs. 4 Satz 1）',
  'de.option.asylum': '庇护程序中（Aufenthaltsgestattung）',
  'de.option.settlement': '定居许可（Niederlassungserlaubnis，§ 9）',
  'de.option.eu-long-term': '欧盟长期居留（Daueraufenthalt-EU，§ 9a）',
  'de.option.blue-card-family': '欧盟蓝卡持有人家属许可',
  'de.option.ict': '企业内部调动许可（ICT 卡，§§ 19、19b）',
  'de.option.visa': '国家签证或申根签证',

  'de.option.none': '无 / 不适用',
  'de.option.eu-mobility':
    '欧盟指令 2016/801 学生、研究人员或 ICT 跨国流动（§ 51 Abs. 1a）',
  'de.option.military':
    '履行本国法定兵役并在退役后 3 个月内返德（§ 51 Abs. 3）',
  'de.option.forced-marriage':
    '受强迫婚姻或非法阻挠未能返德（§ 51 Abs. 4 Satz 2）',
  'de.option.refugee-document':
    '持有德国签发的难民旅行证件且保护未被撤销（§ 51 Abs. 7）',

  'de.option.valid': '有效护照',
  'de.option.recognised-substitute': '获认可的护照替代证件（Passersatz）',
  'de.option.unconfirmed': '待核实 / 未确认',

  'de.option.granted': '已获准',
  'de.option.pending': '审理中 / 待定',
  'de.option.confirmed': '已确认',
  'de.option.livelihood-confirmed': '机关已确认生计有保障',
  'de.option.livelihood-pending': '尚未核定（按下方家庭预算与福利情况判断）',
  'de.option.livelihood-insufficient': '机关已认定生计不足',
  'de.option.denied': '已拒绝',

  'de.option.required-visa-and-disclosed':
    '持所需签证入境，且关键信息已在签证申请中如实申报',
  'de.option.domestic-application':
    '依法可在德国境内直接递交申请（§§ 39–41 AufenthV）',
  'de.option.waived': '机关已豁免签证入境要求（§ 5 Abs. 2 Satz 2）',
  'de.option.waiver-pending': '签证入境豁免尚待机关决定',
  'de.option.insufficient': '未持所需签证入境且不符合免签或豁免条件',

  'de.option.no-known-ground': '本人无已知驱逐或安全拒绝事由',
  'de.option.authority-cleared': '主管机关已完成核查并确认无障碍',
  'de.option.investigation': '有待决刑事侦查、公诉或驱逐调查',
  'de.option.weighing': '存在需由机关个案权衡的利益冲突',
  'de.option.refusal-ground': '存在法定拒绝或严重驱逐事由（§ 5 Abs. 4 / § 54）',

  'de.option.clear': '已通过 / 无障碍',
  'de.option.refused': '未通过 / 已拒绝',

  'de.option.registered': '已在管辖地完成主要住所登记（Anmeldung）',
  'de.option.authority-accepted': '主管机关已确认住所与管辖权',
  'de.option.exempt': '依法免于常规住址登记义务',
  'de.option.unverified': '住址登记证明尚未核实',
  'de.option.wrong-jurisdiction': '向非管辖地机关递交或主要住所不在管辖区',

  'de.option.ordinary': '普通现行规则（2005-01-01 以后首次入境或常规居留）',
  'de.option.pre-2005':
    '2005-01-01 前已持有效居留许可，适用 § 104 Abs. 2 过渡规定',
  'de.option.authority-applied': '机关已核定适用的历史过渡条款',

  'de.option.none-or-permitted':
    '未领取福利，或仅领取不影响生计认定的法定补贴（如儿童金、育儿津贴等）',
  'de.option.disqualifying-entitlement':
    '正在领取或依赖 SGB II / SGB XII 等公共救助福利',
  'de.option.unclassified': '福利性质及是否影响生计尚待分类核定',

  'de.option.single': '单身成年人或单亲家长（Regelbedarfsstufe 1：€563）',
  'de.option.partner': '同住成年配偶或伴侣（Regelbedarfsstufe 2：€506）',
  'de.option.otherAdult': '家庭内其他成年成员（Regelbedarfsstufe 3：€451）',
  'de.option.child14to17': '14 至 17 岁青少年（Regelbedarfsstufe 4：€471）',
  'de.option.child6to13': '6 至 13 岁儿童（Regelbedarfsstufe 5：€390）',
  'de.option.childUnder6': '6 岁以下幼儿（Regelbedarfsstufe 6：€357）',

  'de.option.statutory': '德国法定医疗保险（GKV）',
  'de.option.family': '法定医疗保险家庭共保（Familienversicherung）',
  'de.option.equivalent-confirmed':
    '已确认符合法定长期承保标准的私人或同等医疗保险',

  'de.option.below-A1': '未达 A1',
  'de.option.A1': 'A1（初级）',
  'de.option.A2': 'A2（基础）',
  'de.option.B1': 'B1（独立运用）',
  'de.option.B2': 'B2（进阶）',
  'de.option.C1': 'C1（流利运用）',
  'de.option.C2': 'C2（精通）',
  'de.option.accepted-equivalent': '德国学校／高校文凭或其他获认可的同等证明',

  'de.option.school': '在德国完成认可的学校教育、职业培训或大学学位',
  'de.option.interview-accepted': '外管局已在面谈或卷宗中确认具备相应知识',

  'de.option.accepted': '已认可 / 已批准',

  'de.option.qualified': '符合 §§ 18a/18b 的技术人员合格岗位',
  'de.option.proposed': '仅有拟议工作邀约，尚未实际就职',
  'de.option.ended': '原工作已终止',
  'de.option.ineligible': '当前工作不属于 §§ 18a、18b、18d、18g 合格岗位',

  'de.option.academic':
    '正式大学学位（Hochschulabschluss，§ 18g Abs. 1 Satz 1）',
  'de.option.equivalent-tertiary':
    '满 3 年、DQR/EQF 6 级以上等同高等教育资格（§ 18g Abs. 1 Satz 3）',

  'de.option.standard':
    '标准薪资档（§ 18g Abs. 1 Satz 1，2026 年为 €50,700，2027 年为 €53,100）',
  'de.option.reduced':
    '紧缺职业／应届毕业生／IT 经验低薪资档（§ 18g Abs. 1 Satz 2 / Abs. 2，2026 年为 €45,934.20，2027 年为 €48,108.60）',

  'de.option.suspended': '机关已通知暂停换岗并处于 30 天审查期内',
  'de.option.rejected': '机关已在法定审查期内拒绝该次换岗',

  'de.option.spouse':
    '德国公民的配偶或同性登记伴侣（§ 28 Abs. 1 Satz 1 Nr. 1）',
  'de.option.child': '德国公民的未成年未婚子女（§ 28 Abs. 1 Satz 1 Nr. 2）',
  'de.option.parent':
    '为行使亲权照护德国籍未成年未婚子女的父母（§ 28 Abs. 1 Satz 1 Nr. 3）',
  'de.option.other-recognised': '经认可依 § 28 享有居留的其他亲属关系',

  'de.option.approved': '机关已批准豁免家庭整体生计缺口',
  'de.option.parent-own-income':
    '德国籍未成年子女的父母：本人收入自足，缺口仅源于德国籍成员（BVerwG 1 C 12.10）',

  'de.option.section25-asylum': '§ 25 Abs. 1 庇护权人（Asylberechtigte）',
  'de.option.section25-refugee':
    '§ 25 Abs. 2 Satz 1 第一备选：日内瓦公约难民（GFK-Flüchtlinge）',
  'de.option.section23-4':
    '§ 23 Abs. 4 享有难民同等待遇的重新安置人员（Resettlement）',
  'de.option.legacy-resettlement':
    '§ 104 Abs. 5 过渡条款涵盖的早期重新安置人员',

  'de.option.confirmed-none':
    '外管局向 BAMF 核实：未发出相关废止、撤回或剥夺通知',
  'de.option.only-applicant-unaware':
    '仅申请人本人未收到信件（尚未确认机关间通报记录）',
  'de.option.deprivation':
    'BAMF 已通知启动或作出 § 73b AsylG 剥夺程序（Entzug）',
  'de.option.revocation': 'BAMF 已通知存在 § 73 AsylG 废止事由（Widerruf）',
  'de.option.withdrawal': 'BAMF 已通知存在 § 73 AsylG 撤回事由（Rücknahme）',

  'de.option.excluded-humanitarian':
    '§ 9a Abs. 3 Nr. 1 被排除的人道居留（非 § 23 Abs. 2）',
  'de.option.pending-protection':
    '§ 9a Abs. 3 Nr. 2 庇护或国际保护申请尚未最终裁定',
  'de.option.diplomatic': '§ 9a Abs. 3 Nr. 4 外交或领事特权身份',

  'de.option.satisfied': '已持有全部所需的就业批准及长期执业许可',
  'de.option.not-required': '收入不依赖需许可的就业，或该职业无需特别许可',
  'de.option.missing': '缺少所需的就业批准或执业许可',
  'de.option.under-review': '主管机关仍在审核中',

  'de.option.adequate-own': '本人已具备充足的预期退休养老保障',
  'de.option.adequate-cohabiting-spouse':
    '同住配偶已具备充足的预期退休养老保障',
  'de.option.medical-exemption': '因疾病或残障适用法定养老免除',
  'de.option.inadequate': '保障不足或尚未建立',

  'de.option.equivalent-accepted':
    '已确认具有与法定医保及护理险同等的长期保险保障',

  'de.option.german-blue': '德国欧盟蓝卡期间',
  'de.option.other-eu-blue': '其他欧盟成员国签发的欧盟蓝卡期间',
  'de.option.higher-employment':
    '其他欧盟成员国签发的高资质就业居留许可期间（§ 9b Abs. 2 Satz 1 Nr. 2 Buchst. a）',
  'de.option.outside-eu': '离开欧盟境外的期间',

  'de.option.entrepreneur':
    '§ 21 Abs. 1–2a 企业经营者（Selbständige / Unternehmer）',
  'de.option.freelance':
    '§ 21 Abs. 5 自由职业者（Freiberufler，适用一般 § 9 定居而非 § 21 Abs. 4）',
  'de.option.mixed-or-ancillary': '混合经营或附带自雇（分类待核）',

  'de.option.recognised-full': '机关已认可境外就读期间不中断在德居留',

  'de.option.vocational': '认可的职业教育或学徒培训（Berufsausbildung）',
  'de.option.university': '高等院校学位课程（Studium）',

  'de.option.youth': '少年刑（Jugendstrafe，按月数填）',
  'de.option.prison': '自由刑／监禁（Freiheitsstrafe，按月数填）',
  'de.option.fine': '罚金（Geldstrafe，按日额 Tagessätze 填）',

  'de.option.given': '主管州机关已给予同意',

  'de.option.beamter': '正式任命的德国公法公务员（Beamter）',
  'de.option.employee':
    '公营部门合同制雇员（Tarifbeschäftigter，不适用 § 19c Abs. 4）',

  'de.option.own-funds-enforceable-and-sufficient':
    '原配偶从自有资金支付可执行扶养款，与本人收入合计足以维持生计',
  'de.option.third-party': '依赖第三方或公共福利，非原配偶自有资金扶养',

  'de.option.work': '作为受雇员工（Arbeitnehmer）',
  'de.option.self-employment': '作为自雇人员（Selbständiger）',
  'de.option.services': '提供跨境服务',
  'de.option.seeking-work': '在德求职（Arbeitssuchender）',
  'de.option.inactive': '非经济活动人员（自备充足资金与医保，§ 4 FreizügG/EU）',
  'de.option.retained': '家庭关系变化后保留的独立自由流动权',

  'de.option.retirement': '达龄或提前退休停止工作（§ 4a Abs. 2 Satz 1 Nr. 1）',
  'de.option.disability':
    '因永久丧失劳动能力停止工作（§ 4a Abs. 2 Satz 1 Nr. 2）',
  'de.option.frontier':
    '在德工作居住满 3 年后转为赴其他成员国跨境工作（§ 4a Abs. 2 Satz 1 Nr. 3）',
  'de.option.bereaved': '在职自由流动劳动者死亡后的随住家属（§ 4a Abs. 3）',
  'de.option.family-of-worker':
    '已依 § 4a Abs. 2 提前获权的劳动者的同住家属（§ 4a Abs. 4）',

  'de.option.lost': '已因连续离德超 2 年或机关决定而丧失永久居住权',

  'de.option.permanent-right': '定居许可、欧盟长期居留或自由流动永久居住权',
  'de.option.swiss-agreement':
    '《瑞欧人员自由流动协定》居留许可（Aufenthaltserlaubnis-CH）',
  'de.option.other-eligible':
    '其他未列入 § 10 Abs. 1 Nr. 2 排除清单的合格居留许可（如 §§ 18a、18b、18d、25 Abs. 1–2、28–35 等）',
  'de.option.excluded-title': '列入 StAG § 10 Abs. 1 Nr. 2 排除清单的居留许可',
  'de.option.section-23a-hardship':
    '§ 23a 困难委员会居留许可（仅 StAG § 8 裁量入籍指引可考虑）',
  'de.option.toleration': '容忍居留（Duldung）或无合法居留头衔',
  'de.option.16a': 'AufenthG § 16a（职业培训，StAG § 10 排除）',
  'de.option.16b': 'AufenthG § 16b（大学学习，StAG § 10 排除）',
  'de.option.16d': 'AufenthG § 16d（职业资格认证措施，StAG § 10 排除）',
  'de.option.16e': 'AufenthG § 16e（欧盟实习，StAG § 10 排除）',
  'de.option.16f': 'AufenthG § 16f（语言课或中学交换，StAG § 10 排除）',
  'de.option.17': 'AufenthG § 17（寻找培训或大学名额，StAG § 10 排除）',
  'de.option.18f': 'AufenthG § 18f（流动研究人员短期居留，StAG § 10 排除）',
  'de.option.19': 'AufenthG § 19（ICT 卡，StAG § 10 排除）',
  'de.option.19b': 'AufenthG § 19b（流动 ICT 卡，StAG § 10 排除）',
  'de.option.19e': 'AufenthG § 19e（欧洲志愿服务，StAG § 10 排除）',
  'de.option.20': 'AufenthG § 20（毕业后求职，StAG § 10 排除）',
  'de.option.20a': 'AufenthG § 20a（机会卡 Chancenkarte，StAG § 10 排除）',
  'de.option.22': 'AufenthG § 22（境外个别紧急人道接收，StAG § 10 排除）',
  'de.option.23a': 'AufenthG § 23a（困难个案居留，StAG § 10 排除）',
  'de.option.24': 'AufenthG § 24（临时保护，StAG § 10 排除）',
  'de.option.25(3)': 'AufenthG § 25 Abs. 3（禁止驱逐居留，StAG § 10 排除）',
  'de.option.25(4)': 'AufenthG § 25 Abs. 4（临时人道停留，StAG § 10 排除）',
  'de.option.25(5)':
    'AufenthG § 25 Abs. 5（无法离境的人道居留，StAG § 10 排除）',
  'de.option.104c':
    'AufenthG § 104c（机会居留权 Chancen-Aufenthaltsrecht，StAG § 10 排除）',

  'de.option.worker':
    '申请人本人近 24 个月内全职工作至少 20 个月且目前仍在全职工作（§ 10 Abs. 1 Nr. 3b）',
  'de.option.legacy-worker':
    '历史西德招募劳工（Gastarbeiter）或东德合同工及其配偶（§ 10 Abs. 1 Nr. 3a）',

  'de.option.west-agreement':
    '1974-06-30 及以前入境西德的招募协议劳工（Gastarbeiter）',
  'de.option.east-contract':
    '1990-06-13 及以前入境前东德的合同劳工（Vertragsarbeitnehmer）',

  'de.option.approved-oral-hardship':
    '机关已批准 § 10 Abs. 4a 口语交流与困难个案豁免',
  'de.option.medical-age-accepted':
    '机关已认可 § 10 Abs. 6 疾病、残障或年龄原因豁免',

  'de.option.naturalisation-test': '入籍考试（Einbürgerungstest）',
  'de.option.lid': 'Leben in Deutschland（LiD）结业考试',

  'de.option.juvenile-educational-measure':
    '仅受少年法院法（JGG）教育处分或惩戒措施（不构成障碍）',
  'de.option.pending-proceedings':
    '有尚未终结的刑事侦查或诉讼程序（§ 12a Abs. 3 暂停决定）',
  'de.option.bar-confirmed': '存在已超上限且不可豁免的刑事定罪',
  'de.option.foreign-record':
    '有境外刑事定罪记录（§ 12a Abs. 2，需机关核定等值性）',
  'de.option.security-measure':
    '被裁定剥夺自由的矫正与保安处分（Maßregel der Besserung und Sicherung）',
  'de.option.fines': '仅有一项或多项国内罚金判决（Geldstrafe）',
  'de.option.mixed-sentences':
    '同时有罚金与缓刑自由刑记录（按 1 日额 = 1 天合并核计）',
  'de.option.custody': '有一项或多项国内自由刑判决（Freiheitsstrafe）',

  'de.option.cleared': '经核查无 § 11 排除事由',
  'de.option.withdrawal-final':
    '收到按 § 35 撤回入籍的决定，且已不可撤销（§ 35a Satz 1 Nr. 1）',
  'de.option.deception-finding':
    '收到国籍机关依据 § 35a Satz 1 Nr. 2 作出的正式认定决定',
  'de.option.excluded':
    '存在 § 11 排除事由（危害自由民主秩序、多重婚姻或严重驱逐事由）',

  'de.option.continuing': '婚姻或登记伴侣关系持续存续',
  'de.option.died': '德国籍配偶或伴侣已去世（§ 9 Abs. 2）',
  'de.option.legally-ended': '婚姻或登记伴侣关系已依法解除／离婚（§ 9 Abs. 2）',
  'de.option.unrecognised': '关系未获德国法律承认',

  'de.option.section-9': 'StAG § 9（德国公民配偶或登记伴侣入籍）',
  'de.option.section-10': 'StAG § 10（一般入籍）',
  'de.option.spouse-or-registered-partner':
    '主申请人的配偶或登记伴侣（仅主申请人走 § 10 时可随同）',

  'de.option.application': '正常递交并审理至作出决定',
  'de.option.withdrawn-before-review': '在机关开始实质审理前撤回申请',
  'de.option.after-substantive-review': '开始实质审理后撤回或被驳回',
  'de.option.jurisdiction-or-capacity-only':
    '仅因无管辖权或无行为能力被驳回／撤回',

  'de.option.section52-protection-or-admission':
    'AufenthV § 52 Abs. 3 庇护权人、难民或重新安置人员免缴定居规费',
  'de.option.association-right':
    'AufenthV § 52a 协定权利人（适用身份证费率标准）',
  'de.option.authority-set': '由主管机关个案减免或核定具体金额',

  'de.option.certificate': '欧盟／EEA 公民永久居留证明（Bescheinigung，€10）',
  'de.option.family-card':
    '非欧盟家属永久居留卡（Daueraufenthaltskarte，按年龄 €27.60 / €46.00）',
  'de.option.replacement': '补发或换发证件（按机关核定金额）',

  'de.option.already-proved-or-exempt':
    '已有考试证明、德国文凭或获豁免（无需本次报考，€0）',
  'de.option.bamf': '通过 BAMF 统一渠道报考（法定费率 €25）',
  'de.option.state': '通过另行收费的州立机构报考（填机构报价）',

  'de.option.covered-first-exam': '已包含在整合课程内的首次结业考试（€0）',
  'de.option.external-lid': '以校外考生身份单独报考 LiD 考试（€25）',
  'de.option.course': '参加 BAMF 整合课程（按课程单元计算个人分担）',
  'de.option.commercial-or-repeat':
    '商业语言考试（如 telc / Goethe）或自费重考（填机构报价）',

  // Options worded for one question
  'de.option.childEducation.school': '在读普通学校，目标为认可的学校毕业文凭',
  'de.option.childPermitBasis.family':
    '家庭原因居留许可（AufenthG 第 2 章第 6 节）',
  'de.option.childPermitBasis.humanitarian':
    '人道、政治或国际法原因居留许可（第 2 章第 5 节，含 § 25 Abs. 1–2 保护身份）',
  'de.option.childPermitBasis.other': '其他居留许可',
  'de.option.freedomBasis.family': '作为欧盟／EEA 公民的家庭成员',
  'de.option.familyRelation.child': '主申请人的未成年子女',
  'de.option.familyRelation.other': '其他亲属关系（不适用随同入籍）',
  'de.option.protectionTitle.other':
    '其他居留许可（不属上列保护或重新安置身份）',
  'de.option.businessPermit.other': '其他居留许可（非 § 21）',
  'de.option.formerSpouseTitle.other': '其他（非永久）居留许可',
  'de.option.currentTitle.unverified': '居留头衔或适用条文尚待核实',
  'de.option.maintenance.insufficient': '扶养款与本人收入合计不足以维持生计',
  'de.option.stateConsent.not-required': '依法无需州主管机关同意',
  'de.option.schoolCredit.ordinary':
    '未另行认定：境外上学天数不计入，可计期间相应顺延',
  'de.option.feeReduction.ordinary': '无减免，按法定标准收费',
  'de.option.courseExemption.ordinary': '未获免除，按普通标准分担',
  'de.option.incomeException.partner':
    '配偶或登记伴侣近 24 个月内全职工作至少 20 个月，且与申请人及未成年子女共同生活（§ 10 Abs. 1 Nr. 3c）',
  'de.option.historicalApplicant.worker': '申请人本人即该历史劳工',
  'de.option.historicalApplicant.spouse': '申请人为该劳工的配偶',
  'de.option.languageException.legacy-worker':
    '历史西德招募劳工或东德合同工及其配偶（§ 10 Abs. 4 Satz 3）',
  'de.option.careCover.statutory': '德国法定医疗及护理保险',
  'de.option.euPeriod.ineligible': '不可按 § 9b 计入的居留期间',
  'de.option.euPeriod.research':
    '其他欧盟成员国签发的研究目的居留许可期间（§ 9b Abs. 2 Satz 1 Nr. 2 Buchst. b）',
  'de.option.euPeriod.study':
    '其他欧盟成员国签发的学习目的居留许可期间（按一半计入，§ 9b Abs. 2 Satz 1 Nr. 2 Buchst. c、Satz 2）',
  'de.option.euPeriod.protection':
    '在其他欧盟成员国享有国际保护身份的期间（§ 9b Abs. 2 Satz 1 Nr. 2 Buchst. d）',
  // Read with the questionnaire by the result column's rule set, the
  // validation and the result dates.
  'de.policy.title': '德国现行法律',
  'de.error.date': '请填写有效日期。',
  'de.error.futureFact': '已发生事项的日期不能晚于模拟日期。',
  'de.error.order': '这个日期不能早于开始的日期。',
  'de.error.score': '请填写 0 至 33 之间的整数题数。',
  'de.error.jobSeekingEnd':
    '求职许可（§ 20）有法定的最长期限，请填写许可上的到期日。',
  'de.error.opportunityCardEnd':
    '机会卡（§ 20a Abs. 5）有法定的最长期限，请填写卡上的到期日。',
  'de.result.earliest': '预计满足评估条件的日期',
} as const;

export const deFormEn: Record<keyof typeof deFormZh, string> = {
  'de.form.step0': 'Dates and pathways',
  'de.form.step1': 'Residence permits, absences and title retention',
  'de.form.step2':
    'Common settlement requirements: identity, livelihood, insurance, language and housing',
  'de.form.step3': 'Route-specific settlement and free-movement conditions',
  'de.form.step4': 'Naturalisation requirements',
  'de.form.step5': 'Application and exam fees',
  'de.form.optional':
    'Fields without * may be left blank and will be assessed as to be confirmed. Leave discretionary or individual authority decisions as “Not provided / unsure” until confirmed.',
  'de.form.optionalGroup':
    'Complete the items below if this section applies to you; leaving the whole section blank means no evidence is entered for it.',
  'de.form.scope':
    'Select the pathways to assess (you can choose more than one)',
  'de.form.group.settlement':
    'Settlement permit (Niederlassungserlaubnis) and EU long-term residence (Daueraufenthalt-EU)',
  'de.form.group.citizenship': 'Naturalisation (Einbürgerung)',
  'de.form.group.mobility':
    'Residence title retention and EU/EEA free-movement permanent residence',
  'de.form.routeError': 'Select at least one pathway to assess.',
  'de.form.required': 'Complete this required field.',
  'de.form.numberError': 'Enter a valid number of 0 or more.',
  'de.form.integerError': 'Enter a whole number of 0 or more.',
  'de.form.monthError':
    'Enter a valid year and month in YYYY-MM format (for example 2025-02).',
  'de.form.choose': 'Select an option',
  'de.form.unknown': 'Not provided / unsure',
  'de.form.yes': 'Yes',
  'de.form.no': 'No',
  'de.form.add': 'Add',
  'de.form.remove': 'Remove',
  'de.form.noRecords': 'Confirm there are none',
  'de.form.resetRecords': 'Undo “none”',
  'de.form.emptyConfirmed': 'Confirmed: none.',
  'de.form.noExtra':
    'This pathway uses the shared residence timeline and common requirements with no extra route-specific questions.',
  'de.form.validAtSimulation':
    'Confirmed valid on the simulation date (no specific expiry date needed)',
  'de.form.ordinaryReturnLimit':
    'No extension decision (the ordinary statutory return deadline applies)',
  'de.form.historyHint':
    'Enter your German residence permits and trips abroad in chronological order. To check § 51 termination grounds, long-residence exceptions or approved return extensions per document, add them under “Per-document retention review” below.',
  'de.form.simulationDateHint':
    'Results are assessed on this date (the decision date for a settlement permit, the application date for EU long-term residence, the completion date for naturalisation). Defaults to today.',
  'de.form.firstEntryHint':
    'If you arrived on a national visa, residence in Germany counts from the day you arrived, not from when the visa was issued.',
  'de.form.permitsHint':
    'Add a row for each permit, followed by the next one when renewed or replaced; a new permit ends the previous one even if that card shows a later expiry, and a blank end date runs until the next permit starts. If you applied to renew before expiry and the new card arrived after the old one expired, select “Yes” so the gap does not break continuity; select “Yes” while a decision is still pending as well. If you came back on a new national visa obtained abroad, enter the day you arrived as that permit’s start date. After the date on a last permit that is still valid, projected dates take it as renewed on time. A § 20 job-seeking permit and a § 20a opportunity card have statutory maximum terms, so their expiry date is required and they count only up to it; permits for a temporary purpose and temporary humanitarian permits also count only up to theirs. A settlement permit and EU long-term residence have no end date.',
  'de.form.asylumEndHint':
    'For the asylum procedure, enter the date of the decision by which the Federal Office for Migration and Refugees (BAMF) granted you protection, or leave this blank if you are not sure; the date on the certificate is not the end. If you applied more than once, enter only the last application, the one that was granted, and leave out earlier ones that were not (if you hold another humanitarian permit, enter the last application before it was issued). If the certificate for the same application was renewed, you can enter one row or several, with the date of the decision as the end of the last one. The time between the decision and your residence permit is handled under the rules.',
  'de.form.tripsHint':
    'Add a row for each trip outside Germany. Planned trips can also be included.',
  'de.form.titlesHint':
    'Review § 51 retention conditions for the residence document you rely on (or concurrent documents). Entering the same start date as a permit row above links the facts to that document. If left blank, “The title relied on for this route remains effective” usually stays pending (Blue Card settlement uses whether you hold the card on the decision date); add your current permit here for a definite answer.',
  'de.form.blueCardEmploymentHint':
    'You can itemise qualifying § 18g employment and payroll months below (only payroll months closed before the simulation date count as confirmed months; for a pay change on the same job, use two rows with the same start date and job ID), or enter a single confirmed total of qualifying employment months above.',
  'de.form.commonIdentity':
    'Identity, passport, entry visa, security clearance and address registration',
  'de.form.commonLivelihood':
    'Household livelihood, public benefits and health insurance',
  'de.form.commonPensionWork':
    'Pension contributions, care credits and employment or professional permissions',
  'de.form.commonLanguageHousing':
    'German language, knowledge of the legal and social order, and housing standards',
  'de.form.natIdentity':
    'Identity, residence status and constitutional declarations',
  'de.form.natLivelihood': 'Household livelihood and statutory exceptions',
  'de.form.natLanguageConduct':
    'German language, civic knowledge test, criminal record and security review',
  'de.form.feesHint':
    'Check scheduled application charges, processing advances, express surcharges, fee reductions and citizenship test or integration course costs.',

  'de.route.R00': 'Residence title retention and absences (§ 51 AufenthG)',
  'de.route.R01': 'General settlement permit (§ 9 AufenthG)',
  'de.route.R02': 'Skilled worker settlement (§ 18c Abs. 1 AufenthG)',
  'de.route.R03': 'EU Blue Card settlement (§ 18c Abs. 2 AufenthG)',
  'de.route.R04':
    'Settlement for family of a German citizen (§ 28 Abs. 2 AufenthG)',
  'de.route.R05':
    'Refugee settlement · ordinary tier (§ 26 Abs. 3 Sätze 1–2 AufenthG)',
  'de.route.R05-fast':
    'Refugee settlement · accelerated tier (§ 26 Abs. 3 Sätze 3–4 AufenthG)',
  'de.route.R06':
    'EU long-term resident status (Daueraufenthalt-EU, §§ 9a–9c AufenthG)',
  'de.route.R07': 'Ordinary naturalisation (StAG § 10)',
  'de.route.R08':
    'Naturalisation of a German citizen’s spouse or registered partner (StAG § 9)',
  'de.route.R09':
    'Humanitarian settlement including subsidiary protection (§ 26 Abs. 4 AufenthG)',
  'de.route.R10': 'Entrepreneur settlement (§ 21 Abs. 4 AufenthG)',
  'de.route.R11': 'Settlement for a child raised in Germany (§ 35 AufenthG)',
  'de.route.R12': 'Spouse of a settled skilled worker (§ 9 Abs. 3a AufenthG)',
  'de.route.R13':
    'Settlement for highly qualified academics (§ 18c Abs. 3 AufenthG)',
  'de.route.R14': 'Civil servant settlement (§ 19c Abs. 4 AufenthG)',
  'de.route.R15':
    'Settlement after the marital community ends (§ 31 Abs. 3 AufenthG)',
  'de.route.R16':
    'Naturalisation with a family member (StAG § 10 Abs. 2 / § 9 Abs. 1 Satz 3)',
  'de.route.R17': 'Discretionary naturalisation (StAG § 8)',
  'de.route.R18':
    'Permanent residence under free movement law (§ 4a FreizügG/EU)',

  // Fields
  'de.field.simulationDate': 'Simulation date',
  'de.field.birthDate': 'Date of birth',
  'de.field.firstEntry': 'Date you first arrived in Germany',
  'de.field.permits': 'Residence permits',
  'de.field.kind': 'Permit or document type',
  'de.field.from': 'Valid from / start date',
  'de.field.to': 'Valid until / end date',
  'de.field.until': 'End date',
  'de.field.renewing':
    'Renewal or new permit applied for before expiry (§ 81 Abs. 4)',
  'de.field.protectedResettlement':
    'This § 23 Abs. 2 permit is a resettlement decision treated like refugee status (§ 23 Abs. 4 / § 104 Abs. 5)',
  'de.field.trips': 'Trips abroad',
  'de.field.departed': 'Date you left Germany',
  'de.field.returned': 'Date you came back to Germany',
  'de.field.internationalProtection':
    'This asylum or refugee permit rests on refugee status (international protection, AufenthG § 2 Abs. 13), not only on asylum under Art. 16a of the Basic Law',
  'de.field.foundWithoutRightElsewhere':
    'On this trip you, holding international protection in Germany, were found in another EU member state without a right of residence there (§ 9b Abs. 1 Satz 5; can be left blank without international protection)',
  'de.field.titles': 'Per-document retention review (§ 51 AufenthG)',
  'de.field.validTo': 'Document expiry date',
  'de.field.continuingUnder81':
    'A timely renewal application continues the title under § 81 Abs. 4 on the simulation date',
  'de.field.noOtherLossEvent':
    'No revocation, withdrawal, expulsion or other termination event outside absence or expiry',
  'de.field.lawfulYears':
    'Completed years of lawful residence in Germany (for the § 51 Abs. 2 long-residence exemption)',
  'de.field.spouseHasQualifyingLongResidence':
    'Cohabiting spouse has 15 years of lawful residence (§ 51 Abs. 2)',
  'de.field.ageOnDeparture': 'Age in years at departure',
  'de.field.germanSpouseLivingTogether':
    'Living in marital or partnership community with a German citizen spouse or partner (§ 51 Abs. 2 Satz 2)',
  'de.field.livelihoodSecured': 'Livelihood is secured (§ 51 Abs. 2 Satz 1)',
  'de.field.noDisqualifyingExpulsionInterest':
    'No expulsion interest listed in § 54 Abs. 1 Nr. 2–5 or Abs. 2 Nr. 5–7',
  'de.field.priorBlueCardOrQualifyingFamilyTitle':
    'Held an EU Blue Card or qualifying family permit before EU long-term residence (24-month limit outside the EU)',
  'de.field.multipleEntryVisa': 'Visa is a multiple-entry visa',
  'de.field.visaDurationDays': 'Total authorised stay on the visa (days)',
  'de.field.nonTemporary':
    'Departure was for a non-temporary purpose (§ 51 Abs. 1 Nr. 6)',
  'de.field.approvedReturnBy':
    'Extended return deadline approved by the authority (§ 51 Abs. 1 Nr. 7 / Abs. 4)',
  'de.field.exception': 'Applicable statutory exception to loss on absence',
  'de.field.militaryDischargedOn':
    'Date compulsory military service ended (§ 51 Abs. 3)',
  'de.field.coercionEndedOn':
    'Date forced marriage or prevention from returning ended (§ 51 Abs. 4 Satz 2)',
  'de.field.qualifiesUnder37': 'Meets the § 37 right-of-return requirements',
  'de.field.outsideArea':
    'Uninterrupted periods outside the territory applying the EU long-term residence directive',

  // Common fields
  'de.field.contributionMonths':
    'Months of statutory pension contributions or payments to a comparable pension scheme by the simulation date',
  'de.field.trainedInGermany':
    'Completed vocational training or a degree in Germany (§ 18c Abs. 1 Satz 2)',
  'de.field.germanB1': 'German at B1 (§ 18c Abs. 2 Satz 3)',
  'de.field.germanC1': 'German at C1 (§ 26 Abs. 3 Satz 3)',
  'de.field.blueCardEmploymentMonths':
    'Confirmed months of § 18g qualifying employment with pension contributions by the simulation date (used if no itemised rows are entered)',
  'de.field.identityEstablished': 'Identity established (§ 5 Abs. 1 Nr. 1a)',
  'de.field.nationalityEstablishedOrNotRequired':
    'Nationality established or not separately required by law',
  'de.field.passport':
    'Passport or recognised substitute document (§ 3 / § 5 Abs. 1 Nr. 4)',
  'de.field.capableOrRepresented':
    'Capable of acting in administrative proceedings or legally represented (§ 80)',
  'de.field.humanitarianIdentityOrPassportWaiver':
    'Ruling on waiving identity or passport requirements on humanitarian routes (§ 5 Abs. 3)',
  'de.field.evidenceAndAttendance':
    'Required evidence submitted and attendance/biometric formalities met (§§ 81, 82)',
  'de.field.entry':
    'Entry with the required visa, domestic application entitlement or waiver (§ 5 Abs. 2)',
  'de.field.security':
    'Expulsion grounds and public security status (§ 5 Abs. 1 Nr. 2–3)',
  'de.field.securityAuthority':
    'Security authority clearance result (§§ 73, 79)',
  'de.field.address': 'Principal address registration and jurisdiction',
  'de.field.movedOn': 'Date you moved into the current address (BMG § 17)',
  'de.field.registeredOn':
    'Date address registration (Anmeldung) was completed',
  'de.field.transition':
    'Pre-2005 residence title or transitional provision status (§ 104)',
  'de.field.livelihoodAuthority':
    'Authority’s assessment of the household livelihood (§ 9 Abs. 2 Satz 1 Nr. 2; until assessed, calculated from the household budget below)',
  'de.field.benefits': 'Public benefits received by the household (§ 2 Abs. 3)',
  'de.field.livelihoodMedicalWaiver':
    'Ruling waiving livelihood because of illness or disability (§ 9 Abs. 2 Satz 6)',
  'de.field.household': `Household budget breakdown (§ 2 Abs. 3 / RBSFV 2026, amounts apply until ${needsThrough})`,
  'de.field.members':
    'Standard need band for each member of the assessed household unit (add one per person)',
  'de.field.countableMonthlyIncome':
    'Countable monthly net household income in EUR (including enforceable maintenance)',
  'de.field.warmRent': 'Monthly warm rent or housing costs (EUR)',
  'de.field.additionalNeeds':
    'Monthly statutory additional needs (Mehrbedarf, EUR)',
  'de.field.uncoveredPremiums':
    'Necessary insurance contributions not already deducted from net income (EUR)',
  'de.field.sustainable': 'Income is sustainable for the foreseeable future',
  'de.field.scopeAndDeductionsConfirmed':
    'Household unit scope and statutory deductions are confirmed',
  'de.field.insurance':
    'Health insurance cover for the applicant and relevant family members (add one per covered person/policy)',
  'de.field.insuranceWaiver': 'Separate ruling waiving health insurance cover',
  'de.field.creditedCareMonths':
    'Months of credited home care counted towards pension insurance',
  'de.field.spouseInHousehold':
    'Living together in marital or partnership community with your spouse or partner (§ 9 Abs. 3)',
  'de.field.spouseContributionMonths':
    'Months of statutory or comparable pension contributions paid by the cohabiting spouse',
  'de.field.recognisedEducation':
    'Currently in education leading to a recognised school, vocational or university qualification (§ 9 Abs. 2 Satz 3)',
  'de.field.pensionEquivalentOrMedicalWaiver':
    'Ruling accepting equivalent retirement provision or a medical/disability pension waiver',
  'de.field.employmentAuthorisedOrNotRequired':
    'Applicant is authorised to work or does not require work authorisation (§ 9 Abs. 2 Satz 1 Nr. 5)',
  'de.field.permanentProfessionalPermissionOrNotRequired':
    'Applicant holds any required permanent professional licence or none is required (§ 9 Abs. 2 Satz 1 Nr. 6)',
  'de.field.spouseEmploymentAuthorised':
    'Cohabiting spouse is authorised to work or does not require authorisation',
  'de.field.spouseProfessionalPermission':
    'Cohabiting spouse holds any required permanent professional licence or none is required',
  'de.field.provenGerman':
    'Recognised German language certificate level (CEFR)',
  'de.field.integrationCoursePassed':
    'Successfully completed the integration course (Integrationskurs, § 9 Abs. 2 Satz 2)',
  'de.field.simpleSpokenGerman':
    'Able to communicate in basic spoken German (§ 9 Abs. 2 Satz 5 / § 104 Abs. 2)',
  'de.field.courseRightOrDutyException':
    'Had neither an entitlement nor an obligation to attend an integration course (§ 9 Abs. 2 Satz 5)',
  'de.field.languageWaiver':
    'Ruling waiving the German language requirement due to illness, disability or another statutory ground',
  'de.field.knowledgeEvidence':
    'Alternative evidence of knowledge of the legal and social order and life in Germany',
  'de.field.orientationScore':
    'Correct answers in the Leben in Deutschland (LiD) test (0–33)',
  'de.field.knowledgeWaiver':
    'Ruling waiving the civic knowledge requirement due to illness, disability or another statutory ground',
  'de.field.housing': 'Housing area and occupancy details (§ 2 Abs. 4)',
  'de.field.authorityAccepted':
    'Authority confirmed that housing meets local standards',
  'de.field.localMinimumM2': 'Local minimum required living area (m²)',
  'de.field.usableM2': 'Actual usable living area of the home (m²)',
  'de.field.qualityAndOccupancyConfirmed':
    'Building quality and occupancy meet local standards',
  'de.field.householdAges':
    'Ages in years of household members (for the federal reference area calculation)',

  // Settlement specific fields
  'de.field.skilledQualification':
    'Meets the statutory Fachkraft definition (recognised vocational qualification or academic degree, § 18 Abs. 3)',
  'de.field.currentSkilledPost':
    'Current qualifying employment or research position (§ 18c Abs. 1 Satz 1 Nr. 2)',
  'de.field.skilledAlternativePension':
    'Ruling on equivalent retirement provision or medical/disability exemption for skilled workers',
  'de.field.initialSkilledPermit':
    'First §§ 18a/b skilled worker permit check (optional, informational only)',
  'de.field.appliedOn': 'Application date',
  'de.field.jobAndQualificationRecognised':
    'Job and vocational or academic qualification recognised',
  'de.field.occupationalLicenceAndBA':
    'Required professional licence and Federal Employment Agency (BA) approval held',
  'de.field.genuineOfferConfirmed':
    'Concrete, genuine job offer or employment contract confirmed',
  'de.field.annualGrossSalary': 'Annual gross salary (EUR)',
  'de.field.adequatePension':
    'Adequate retirement provision (applicable when aged 45 or over at first application)',
  'de.field.publicInterestException':
    'Authority’s decision waiving the salary or pension threshold (public interest, regional or sectoral need, or a minor deviation from the salary or age limit)',

  // R03 Blue Card
  'de.field.blueCard':
    'EU Blue Card settlement and job requirements (§ 18c Abs. 2 / § 18g)',
  'de.field.fastTrack':
    'Use the 21-month B1 German fast track (select “No” for the 27-month A1 ordinary tier)',
  'de.field.language': 'Proven German level for the Blue Card tier',
  'de.field.languageWaiverAcceptedForTier':
    'Language waiver approved for this Blue Card tier',
  'de.field.languageWaiverPendingForTier':
    'Language waiver for this Blue Card tier is pending',
  'de.field.cardHeldAtDecision':
    'Holds a current EU Blue Card on the decision date',
  'de.field.creditBeforeInterruption':
    'Where employment was interrupted, has the authority confirmed that months before the gap count?',
  'de.field.countableAnnualGross': 'Countable annual gross salary (EUR)',
  'de.field.openEndedContract':
    'The current employment contract is open-ended (meets the minimum of six months in § 18g Abs. 3)',
  'de.field.contractMonths':
    'Current employment contract duration in months (at least 6 months)',
  'de.field.jobInGermanyMatchesQualification':
    'Employment in Germany matches the academic or professional qualification',
  'de.field.requiredLicencesHeld':
    'Holds any required professional licence for the occupation (or none is required)',
  'de.field.genuineEmployment': 'Genuine employment relationship',
  'de.field.noExclusionUnder19f':
    'No exclusion ground under § 19f Abs. 1–2 (such as posted workers or pending protection)',
  'de.field.qualification':
    'Blue Card academic degree or equivalent tertiary qualification type',
  'de.field.recognisedQualification':
    'Degree or qualification is formally recognised in Germany (or is a German degree)',
  'de.field.tertiaryProgrammeYears':
    'Required programme duration of the equivalent tertiary qualification (years)',
  'de.field.tertiaryLevel':
    'DQR / EQF level of the equivalent tertiary qualification',
  'de.field.isco':
    'ISCO-08 occupation code for the job (e.g. 2512, 2141, 2411)',
  'de.field.degreeOn':
    'Date the university degree was obtained (for the 3-year recent graduate reduced threshold)',
  'de.field.applicationOn': 'Application date',
  'de.field.blueCardApplicationOn':
    'Filing date of this Blue Card application (first issue or renewal), for the recent-graduate pay band',
  'de.field.naturalisationApplicationOn':
    'Filing date of the naturalisation application',
  'de.field.firstGraduateCardOn':
    'Date the first reduced-band recent-graduate Blue Card was issued (for renewals within 24 months)',
  'de.field.renewal': 'This is a renewal of a recent-graduate Blue Card',
  'de.field.employmentAgencyApproved':
    'Federal Employment Agency (BA) approved the reduced-threshold or IT-experience employment',
  'de.field.relevantItYearsInLookback':
    'Years of degree-level IT professional experience in the last 7 years',
  'de.field.itExperienceNeededForJob':
    'The current IT position requires that professional experience',
  'de.field.employmentStartedOn':
    'Start date of the first qualifying Blue Card employment',
  'de.field.latestRelevantChangeOn':
    'Date of the most recent reportable job or employment change',
  'de.field.changeReported':
    'Job change within the first 12 months was reported under § 82 Abs. 1 Satz 6',
  'de.field.jobChangeDecision':
    'Authority status on the reported job change (§ 18g Abs. 4)',
  'de.field.employment':
    'Itemised Blue Card employment and matching pension contribution periods',
  'de.field.firstMonth': 'First payroll month (YYYY-MM)',
  'de.field.lastMonth': 'Last payroll month (YYYY-MM)',
  'de.field.jobId':
    'Job identifier (use the same ID for pay changes on the same job, optional)',
  'de.field.startedOn': 'Actual first working day of this job',
  'de.field.endedOn':
    'Actual or contracted last working day of this job (leave blank if ongoing)',
  'de.field.payBand': 'Applicable Blue Card salary band',
  'de.field.qualifyingWork': 'Period is qualifying § 18g employment',
  'de.field.pensionForSameMonths':
    'Statutory pension contributions or accepted equivalent paid for the same months',
  'de.field.historicalPayAccepted':
    'Authority accepted a historical pay shortfall or the old-law salary threshold',
  'de.field.historicalPayReviewPending':
    'Salary components, short-time work (Kurzarbeit) or parental leave await authority review',

  // R04 German family
  'de.field.germanFamilyBasis':
    'Qualifying family relationship with the German citizen (§ 28 Abs. 1–2)',
  'de.field.germanFamilyLifeInGermany':
    'Continuing actual family life in Germany with the German citizen',
  'de.field.germanChildBirthDate':
    'Date of birth of the minor German citizen child in your care',
  'de.field.familyChildUnmarried': 'The child is unmarried',
  'de.field.parentCareRecognised':
    'Applicant holds and exercises parental custody and care for the minor German child',
  'de.field.continuedFamilyBasis':
    'After the child reached majority, did the authority accept a continuing § 28 family basis?',
  'de.field.germanFamilyIncomeException':
    'Livelihood exception on the German-family route (BVerwG 1 C 12.10)',
  'de.field.parentOwnIncomeSufficient':
    'As a parent, your own personal income covers your own livelihood needs',
  'de.field.householdShortfallOnlyGermanMembers':
    'Any household livelihood shortfall is attributable solely to the German citizen family members',

  // R05 Refugee
  'de.field.protectionTitle':
    'Current protection or resettlement permit basis (§ 26 Abs. 3)',
  'de.field.resettlementWithdrawalGrounds':
    'Grounds exist to withdraw or revoke the resettlement permit',
  'de.field.bamfNotice':
    'BAMF inter-agency notification status on revocation, withdrawal or deprivation of protection',
  'de.field.refugeeIncome':
    'Refugee settlement livelihood assessment (ordinary and accelerated tiers)',
  'de.field.ordinaryDecision':
    'Authority conclusion on the ordinary-tier livelihood requirement (predominantly secured)',
  'de.field.acceleratedDecision':
    'Authority conclusion on the accelerated-tier livelihood requirement (overwhelmingly secured)',
  'de.field.berlin':
    'Apply the Berlin benefit-share guideline (SGB II/XII share of total income)',
  'de.field.totalMonthlyIncome':
    'Total monthly household disposable income (EUR, including benefits)',
  'de.field.monthlySgbIIXII':
    'Monthly SGB II / SGB XII benefits received within that total (EUR)',
  'de.field.medicalExemption':
    'Ordinary-tier ruling waiving livelihood due to illness or disability',
  'de.field.unraisedRetirementAge':
    'Protected unraised 65-year pension age under SGB VI § 235 Abs. 2 Satz 3 applies',

  // R06 EU long-term
  'de.field.euExcludedStatus':
    'Whether the current status is excluded from EU long-term residence under § 9a Abs. 3',
  'de.field.euRegularIncome':
    'Fixed, regular and sustainable income for the applicant and legal dependants (§ 9c Satz 1)',
  'de.field.euTaxDutiesFulfilled':
    'Applicable tax obligations fulfilled (§ 9c Satz 1 Nr. 1)',
  'de.field.euWorkLicences':
    'Where income comes from work, required employment and professional permissions for the applicant or cohabiting spouse (§ 9c Satz 1 Nr. 4)',
  'de.field.euRetirementProvision':
    'Retirement provision for the applicant or cohabiting spouse (§ 9c Satz 1 Nr. 2)',
  'de.field.euCareCover':
    'Lasting health and long-term care insurance (Pflegeversicherung) for the applicant and relevant family (§ 9c Satz 1 Nr. 3)',
  'de.field.euMobility':
    'Cross-EU Blue Card residence aggregation (§ 9b Abs. 2, complete if you previously held an EU Blue Card in another member state)',
  'de.field.personalScope':
    'Applicant is an EU Blue Card holder or qualifying § 30/32 family member',
  'de.field.immediatelyPriorOtherStateBlueCard':
    'Held an EU Blue Card issued by another member state immediately before the German Blue Card',
  'de.field.germanBlueSince':
    'Date you started holding the German EU Blue Card',
  'de.field.periods':
    'Contiguous cross-EU residence and absence periods up to the application date',
  'de.field.euPeriodKind': 'Residence category in this period (§ 9b)',

  // R09 Humanitarian
  'de.field.humanitarianCurrentTitle':
    'Currently holds a Chapter 2 Section 5 humanitarian residence permit (§ 26 Abs. 4)',
  'de.field.humanitarianCreditedSince':
    'Confirmed start date after crediting any preceding asylum procedure and resolving absences (leave blank to derive from permits and trips above)',
  'de.field.humanitarianDecision':
    'Discretionary authority decision on § 26 Abs. 4 humanitarian settlement',

  // R10 Entrepreneur
  'de.field.businessPermit':
    'Current § 21 self-employed / business permit category',
  'de.field.continuousBusinessSince':
    'Start date of uninterrupted actual business operation under the § 21 entrepreneurial permit',
  'de.field.businessSustainability':
    'Authority assessment that existing business success and duration prove sustainable future development (§ 21 Abs. 4 Satz 2)',
  'de.field.businessGrant':
    'Discretionary authority decision on § 21 Abs. 4 entrepreneurial settlement',
  'de.field.initialBusinessPermit':
    'First § 21 business permit check (optional, informational only)',
  'de.field.economicOrRegionalNeed':
    'Economic interest or regional need exists (§ 21 Abs. 1)',
  'de.field.positiveEconomicImpact':
    'Activity is expected to have a positive impact on the economy',
  'de.field.financingSecured':
    'Financing is secured by equity or a loan commitment',
  'de.field.alternativeLegalBasis':
    'Decision on an alternative treaty or freelance legal basis',

  // R11 Child raised in Germany
  'de.field.childPermitBasis':
    'Legal basis of the child’s current residence permit (§ 35 / § 26 Abs. 3–4)',
  'de.field.childHumanitarianReferral':
    'For a humanitarian permit holder who entered as a minor, did the authority apply § 35?',
  'de.field.childPermitSince':
    'Start date of the continuous qualifying permit first granted before the 18th birthday',
  'de.field.childForeignSchoolDays':
    'Days of schooling outside Germany before the relevant birthday or adult decision date (§ 35 Abs. 2)',
  'de.field.childSchoolCredit':
    'Authority treatment of foreign schooling towards residence continuity',
  'de.field.childLanguageB1':
    'Adult applicant has B1 German (not required before age 18)',
  'de.field.childSecureLivelihood':
    'Adult applicant has a secure livelihood (or is in recognised education)',
  'de.field.childEducation':
    'Current school, vocational training or university education',
  'de.field.childLanguageMedicalWaiver':
    'Ruling waiving the B1 German requirement due to illness or disability (§ 35 Abs. 4)',
  'de.field.childLivelihoodMedicalWaiver':
    'Ruling waiving livelihood due to illness or disability (§ 35 Abs. 4)',
  'de.field.childPersonalExpulsionInterest':
    'Personal-conduct expulsion interest exists (§ 35 Abs. 3 Satz 1 Nr. 1)',
  'de.field.childYouthSentenceDeferred':
    'Imposition of a youth sentence was deferred under JGG § 27',
  'de.field.childJudgments':
    'Criminal convictions in the last 3 years (§ 35 Abs. 3 Satz 1 Nr. 2)',
  'de.field.judgmentKind': 'Type of sentence',
  'de.field.judgmentDate': 'Date of final judgment',
  'de.field.intentional': 'Intentional offence',
  'de.field.amount':
    'Months of youth or prison sentence, or number of daily fine units (Tagessätze)',
  'de.field.childDependsOnSgbIIXIIorVIII':
    'Relies on SGB II, SGB XII or SGB VIII youth assistance for support (§ 35 Abs. 3 Satz 1 Nr. 3)',
  'de.field.childExceptionDecision':
    'Discretionary decision granting settlement despite a § 35 Abs. 3 ground',

  // R12 Skilled spouse
  'de.field.spouseHoldsSkilledSettlement':
    'Spouse holds a § 18c skilled-worker or Blue Card settlement permit (§ 9 Abs. 3a)',
  'de.field.spousalCommunityContinues':
    'Continuing marital community with that spouse',
  'de.field.qualifyingSpousePermitSince':
    'Start date from which the applicant has continuously held a residence permit',
  'de.field.regularWeeklyHours':
    'Applicant’s regular actual weekly working hours (at least 20 hours)',
  'de.field.irregularHoursAssessment':
    'Authority assessment of 20 weekly hours where hours vary or in self-employment',

  // R13 Academic
  'de.field.highlyQualifiedAcademic':
    'Academic with special specialist knowledge, or teaching/research staff in a prominent position (§ 18c Abs. 3)',
  'de.field.exceptionalAcademicPost':
    'Authority confirmed an exceptional highly qualified case under § 18c Abs. 3',
  'de.field.stateConsent':
    'Consent of the supreme state authority (§ 18c Abs. 3 Satz 2)',
  'de.field.integrationProspects':
    'Authority confirmed integration into life in Germany and subsistence without state assistance are assured',

  // R14 Civil servant
  'de.field.civilAppointment':
    'Formal appointment as a civil servant of a German public-law employer (Ernennungsurkunde, § 19c Abs. 4)',
  'de.field.civilServicePermitSince':
    'Start date of continuous residence under the German civil-service relationship',

  // R15 Former spouse
  'de.field.formerFamilyLifeEnded':
    'Date the marital community ended (§ 31 Abs. 3)',
  'de.field.formerSpousePermanentTitle':
    'Permanent residence title currently held by the former spouse',
  'de.field.formerSpouseMaintenance':
    'Enforceable maintenance paid from the former spouse’s own funds securing livelihood',

  // R18 Free movement
  'de.field.freedom':
    'EU/EEA free-movement permanent residence (§ 4a FreizügG/EU)',
  'de.field.withinPersonalScope':
    'Applicant is an EU/EEA citizen or a qualifying family member under FreizügG/EU §§ 3, 3a, 4a',
  'de.field.permanentRightPreviouslyAcquired':
    'Previously acquired the permanent right of residence under free-movement law',
  'de.field.basis': 'Free-movement residence basis',
  'de.field.freedomPeriods':
    'Free-movement residence periods and the basis for each',
  'de.field.earlyBasis': 'Ground for early acquisition',
  'de.field.seekingWithGenuineProspects':
    'After the initial 6 months of job-seeking, continuing search with genuine prospects of being engaged',
  'de.field.searchSince':
    'Actual start date of the job search in Germany (if earlier than this period)',
  'de.field.resourcesAndInsurance':
    'Sufficient resources and health insurance while economically inactive (§ 4)',
  'de.field.familyRightConfirmed':
    'Derived family free-movement right and shared residence confirmed',
  'de.field.retainedPersonalRightConfirmed':
    'Retained personal right confirmed after death, departure or end of the marriage/partnership',
  'de.field.annualOrdinaryAbsenceMonths':
    'Ordinary months outside Germany per residence year (add one per year, up to 6 months a year)',
  'de.field.importantAbsences':
    'Single longer absence for an important reason such as pregnancy/childbirth, serious illness, study or posting (at most 1 absence up to 12 months)',
  'de.field.months': 'Months',
  'de.field.importantAbsenceMonths': 'Months away on this absence',
  'de.field.reasonAccepted': 'Important reason and duration meet § 4a Abs. 6',
  'de.field.early':
    'Statutory ground for acquiring permanent residence before 5 years (§ 4a Abs. 2–4)',
  'de.field.qualifyingWorker':
    'Was a qualifying worker or self-employed person before the event',
  'de.field.continuousResidenceYearsAtEvent':
    'Years of continuous residence in Germany at the time of the event',
  'de.field.finalMonthsWorked':
    'Months of continuous employment in Germany immediately before the event',
  'de.field.ageAtRetirement': 'Age in years at retirement',
  'de.field.retiredUnderEarlyScheme': 'Entered statutory early retirement',
  'de.field.ceasedBecauseFullyIncapacitated':
    'Ceased working in Germany due to permanent incapacity for work',
  'de.field.occupationalInjuryWithGermanPension':
    'Incapacity resulted from an accident at work or occupational disease entitling to a German pension',
  'de.field.spouseNationalityException':
    'Spouse or partner is a German citizen (or lost German nationality by marrying the worker)',
  'de.field.continuousGermanWorkYears':
    'Years of continuous residence and work in Germany before becoming a frontier worker',
  'de.field.worksInOtherMemberState':
    'Currently employed or self-employed in another EU/EEA member state',
  'de.field.retainsGermanHome': 'Retains a home in Germany',
  'de.field.returnsWeekly':
    'Returns to the German home daily or at least once a week',
  'de.field.familyWasResidentWithWorker':
    'Family member resided with the worker in Germany',
  'de.field.occupationalDeath':
    'Worker died as a result of an accident at work or an occupational disease',
  'de.field.survivingPartnerNationalityException':
    'Surviving spouse or partner lost German nationality by marrying the worker',
  'de.field.workerAcquiredEarlyRight':
    'The worker acquired permanent residence early under § 4a Abs. 2',
  'de.field.subsequentTrips':
    'Trips outside Germany since acquiring the permanent right (checked against the 2-year loss rule)',
  'de.field.freedomNonTemporary':
    'Departure was for a reason that is not merely temporary in nature (§ 4a Abs. 7 FreizügG/EU)',
  'de.field.lossDecision':
    'Authority status on retention or loss of the free-movement permanent right',

  // Step 4 Citizenship
  'de.field.marriedOn':
    'Date you married or registered a partnership with a German citizen (StAG § 9)',
  'de.field.spouseGermanSince':
    'Date your spouse became a German citizen (leave blank if always German)',
  'de.field.historicAcceleratedApplicationPending':
    'Pending old-law § 10 Abs. 3 accelerated 3-year application filed before the repeal on 2025-10-30',
  'de.field.foreignNationalOrStateless':
    'Applicant is a foreign national or stateless person (not already German)',
  'de.field.identityAndNationalityEstablished':
    'Identity and current nationality (or statelessness) are established',
  'de.field.canActWithoutGuardian':
    'Capable of acting without a guardian apart from the age threshold (StAG § 34)',
  'de.field.representedByLaw':
    'Validly represented by a legal representative if under 16 or lacking capacity',
  'de.field.lawfulHabitualResidence':
    'Lawful habitual residence (centre of life) in Germany',
  'de.field.currentTitle':
    'Residence title or specific statutory provision held on the naturalisation date (StAG § 10 Abs. 1 Nr. 2)',
  'de.field.countedResidenceSince':
    'Confirmed start date of counted lawful residence after § 12b review (leave blank to derive from permits and trips above)',
  'de.field.constitutionalAndLoyaltyDeclaration':
    'Commitment to the free democratic basic order of the Basic Law and loyalty declaration (§ 10 Abs. 1 Nr. 1)',
  'de.field.historicalResponsibilityDeclaration':
    'Acknowledgement of Germany’s special historical responsibility for the National Socialist regime and protection of Jewish life (§ 10 Abs. 1 Nr. 1a)',
  'de.field.historicalResponsibilityDeclarationLegacy':
    'Acknowledgement of Germany’s historical responsibility and protection of Jewish life (earlier simulator declaration)',
  'de.form.historicalResponsibilityDeclaration':
    'The declaration covers Germany’s special historical responsibility for the injustices of National Socialist rule and their consequences, especially the protection of Jewish life, as well as peaceful coexistence among peoples and the prohibition on waging a war of aggression. Federal guidance also covers Germany’s special relationship with Israel and recognition of Israel’s security and right to exist. Ask the naturalisation authority about any written forms.',
  'de.field.solemnDeclaration':
    'Solemn declaration under § 16 made at certificate delivery (exempt under age 16)',
  'de.field.certificateHandedOver':
    'Naturalisation certificate (Einbürgerungsurkunde) delivered (procedural step)',
  'de.field.sustainableHouseholdSupport':
    'Sustainable livelihood for the applicant and dependants confirmed (when a settlement route is also assessed, leave blank to calculate from the household budget in the common settlement conditions)',
  'de.field.withoutSgbIIorXII':
    'No reliance on SGB II (Bürgergeld) or SGB XII benefits',
  'de.field.incomeException':
    'Statutory livelihood exception where SGB II / XII benefits are received (§ 10 Abs. 1 Nr. 3a–c)',
  'de.field.fullTime':
    'Applicant’s full-time employment (at least 20 of the last 24 months)',
  'de.field.workingFullTimeNow': 'Working full time on the decision date',
  'de.field.monthsInWindow':
    'Actual months worked full time in the last 24 months (0–24)',
  'de.field.partnerFullTime':
    'Cohabiting spouse or partner’s full-time employment',
  'de.field.livesWithPartnerAndMinorChild':
    'Living in a family household with that full-time working partner and a minor child',
  'de.field.exceptionForecastAccepted':
    'Authority confirmed the livelihood exception and continuing support forecast',
  'de.field.historicalWorker':
    'West German guest worker (Gastarbeiter) or East German contract worker (Vertragsarbeitnehmer) status',
  'de.field.historicalWorkerKind': 'Former worker category',
  'de.field.workerArrivedOn':
    'Date the worker first arrived under the agreement or contract',
  'de.field.applicant': 'Applicant’s role in the historical worker family',
  'de.field.spouseJoinedInConnection':
    'Spouse joined the worker in a temporally connected family reunification',
  'de.field.benefitsNotAttributable':
    'Receipt of benefits is not attributable to the applicant (for historical workers or applications filed by 2023-08-23)',
  'de.field.germanEvidence':
    'German language level or accepted equivalent for naturalisation (StAG § 10 Abs. 1 Nr. 6)',
  'de.field.ageAppropriateGerman':
    'Applicant under 16 shows age-appropriate language development (§ 10 Abs. 4 Satz 2)',
  'de.field.oralEverydayGerman':
    'Able to communicate orally in everyday German (where the historical-worker or hardship exception applies)',
  'de.field.languageException':
    'Statutory exemption from the language and civic knowledge requirements (§ 10 Abs. 4a, 6)',
  'de.field.knowledge':
    'Civic knowledge and naturalisation test (Einbürgerungstest / LiD, § 10 Abs. 1 Nr. 7)',
  'de.field.knowledgeKind': 'Form of evidence',
  'de.field.correct':
    'Correct answers in the test (out of 33, at least 17 required to pass)',
  'de.field.criminalRecord':
    'Criminal convictions and pending investigations/proceedings (StAG §§ 10 Abs. 1 Nr. 5, 12a)',
  'de.field.criminalRecordKind': 'Criminal record situation',
  'de.field.disregard':
    'Authority decision on foreign convictions or detention/security measures',
  'de.field.dayRates':
    'Daily fine units (Tagessätze) for each final domestic fine (add one per judgment)',
  'de.field.lowerCombinedDayRates':
    'Lower combined fine total ordered by the court (Gesamtstrafe, if applicable)',
  'de.field.fineDayRates': 'Daily fine units (Tagessätze) in a mixed record',
  'de.field.prisonDays': 'Total prison days counted in a mixed record',
  'de.field.custodyMonths': 'Total length of the prison sentences (months)',
  'de.field.allCustodySuspendedAndRemitted':
    'All prison sentences were suspended on probation and remitted',
  'de.field.lowerCombinedDays':
    'Lower combined total days/units in a mixed record (if applicable)',
  'de.field.suspendedAndRemitted':
    'Custodial sentence was suspended on probation and remitted',
  'de.field.judgmentFoundHateMotive':
    'Judgment found an antisemitic, racist, xenophobic or other inhuman motive (§ 12a Abs. 1 Satz 2)',
  'de.field.disregardExcess':
    'Where the total slightly exceeds the 90-day-rate / 3-month limit (by at most 21 day rates), did the authority disregard the excess (§ 12a Abs. 1 Satz 3)?',
  'de.field.exclusionReview':
    '§ 11 statutory exclusion and constitutional protection security review',
  'de.field.naturalisationBar':
    'Naturalisation bar (StAG § 35a): a naturalisation withdrawn under § 35 by a final decision, or a formal finding by the nationality authority in a naturalisation procedure that you deceived, threatened or bribed, or deliberately made or used false or incomplete statements on essential requirements, to obtain naturalisation for yourself or another person',
  'de.field.naturalisationBarKind': 'Have you received such a formal decision?',
  'de.field.eventOn':
    'Date of the latest valid decision: the day the withdrawal became final, or the finding was made',
  'de.field.spouse':
    'Conditions for the spouse or registered partner of a German citizen (StAG § 9)',
  'de.field.status': 'Current status of the marriage or registered partnership',
  'de.field.recognisedGermanRelationship':
    'Marriage or registered partnership is valid under German law and the partner is a German citizen',
  'de.field.genuineFamilyLife':
    'Genuine marital or partnership family life in Germany',
  'de.field.prolongedSeparationPeriod':
    'Where there was a prolonged separation, authority assessment of the counted residence period (leave blank if none)',
  'de.field.sharedGermanChildBornOn':
    'Date of birth of a shared minor German child (post-termination exception under § 9 Abs. 2)',
  'de.field.spouseEndedOn':
    'Date the marriage or registered partnership legally ended, or the German spouse died',
  'de.field.custodyAndFamilyLifeWithChild':
    'Applicant has custody of and lives in a family household with that minor German child',
  'de.field.publicInterestShortening':
    'Where married for 3 years, decision shortening the residence period (§ 9 Abs. 1 Satz 2)',
  'de.field.family':
    'Joint naturalisation of family members (StAG § 10 Abs. 2 / § 9 Abs. 1 Satz 3)',
  'de.field.mainRoute': 'Principal applicant’s naturalisation route',
  'de.field.relation': 'Relationship to the principal applicant',
  'de.field.mainNaturalisationAndTimelyJointApplication':
    'Principal applicant is naturalised and the joint application was filed in time',
  'de.field.actualFamilyLifeSince':
    'Start date of actual marital or family life with the principal applicant',
  'de.field.custodyAndFamilyLife':
    'Principal applicant holds custody and lives in a family household with the minor child',
  'de.field.independentlyEligible':
    'Child aged 16 or over meets the independent naturalisation guidance criteria',
  'de.field.decision': 'Authority decision on this discretionary application',
  'de.field.discretionary':
    'Discretionary naturalisation conditions (StAG § 8)',
  'de.field.accommodation':
    'Has own home or available accommodation in Germany (§ 8 Abs. 1 Nr. 3)',
  'de.field.sustainableSupportIncludingInsurance':
    'Able to support self and dependants long-term, including illness, care and old-age provision (§ 8 Abs. 1 Nr. 4)',
  'de.field.maintenanceWaiver':
    'Decision waiving § 8 maintenance on public-interest or special-hardship grounds (§ 8 Abs. 2)',
  'de.field.convictionWaiver':
    'Discretionary decision waiving a criminal conviction',
  'de.field.integrationException':
    'Decision granting an individual exception to usual integration guidance (residence, language or civic knowledge)',

  // Step 5 Fees
  'de.field.applicationDate':
    'Application or fee-assessment date (leave blank to use the simulation date)',
  'de.field.stage': 'Current application, withdrawal or review stage',
  'de.field.reduction': 'Statutory fee reduction or association-right tariff',
  'de.field.assessedFee':
    'Individual charge assessed by the authority for this stage (EUR)',
  'de.field.paid': 'Amount already paid (EUR)',
  'de.field.expressAccepted':
    'Express card issuance requested and accepted (§ 45a AufenthV)',
  'de.field.personalTaxableIncome':
    'Does the minor child joining naturalisation have their own taxable income (determines €51 vs €255 fee)?',
  'de.field.euDocument':
    'Free-movement permanent residence document requested (§ 47 Abs. 3 / § 45c AufenthV)',
  'de.field.citizenshipTest':
    'Citizenship test (Einbürgerungstest) provider and fee channel',
  'de.field.stateTestQuote': 'State test provider fee quote (EUR)',
  'de.field.integration':
    'Integration course, LiD exam or language exam charge type',
  'de.field.providerQuote':
    'Commercial language exam or retake provider quote (EUR)',
  'de.field.courseReimbursementBase':
    'Reimbursement base for the registered integration course units (EUR, personal share is normally 50%)',
  'de.field.courseExemption':
    'Integration course contribution exemption status (IntV § 9 Abs. 2)',
  'de.field.employeeGrossAnnual':
    'Employee annual gross earnings (EUR, checked against the child-adjusted course exemption threshold)',
  'de.field.qualifyingChildren':
    'Number of qualifying minor children in the household',

  // Options
  'de.option.study': 'University study (§ 16b)',
  'de.option.training': 'Vocational training or further training (§ 16a)',
  'de.option.skilled': 'Skilled worker (§§ 18a, 18b)',
  'de.option.research': 'Researcher (§ 18d)',
  'de.option.blue-card': 'EU Blue Card (Blaue Karte EU, § 18g)',
  'de.option.german-family': 'Family of a German citizen (§ 28)',
  'de.option.other':
    'Other residence permit for a lasting purpose (such as family of a foreign national or other work)',
  'de.option.temporary':
    'Permit for a temporary purpose (such as au pair, seasonal work, language course)',
  'de.option.job-seeking':
    'Looking for work after study, research or training (§ 20)',
  'de.option.opportunity-card':
    'Job-search opportunity card (Such-Chancenkarte, § 20a)',
  'de.option.follow-up-card':
    'Follow-up opportunity card (Folge-Chancenkarte, § 20a)',
  'de.option.protection':
    'Asylum or refugee status (§ 25 Abs. 1, Abs. 2 Satz 1)',
  'de.option.subsidiary': 'Subsidiary protection (§ 25 Abs. 2 Satz 2)',
  'de.option.resettlement': 'Admission by federal order (§ 23 Abs. 2)',
  'de.option.integration':
    'Humanitarian permit by state order or for integration (§ 23 Abs. 1, § 25a, § 25b)',
  'de.option.humanitarian':
    'Other humanitarian permit (§ 22, § 23a, § 25 Abs. 3, Abs. 4 Satz 2, Abs. 5)',
  'de.option.temporary-humanitarian':
    'Temporary protection or temporary stay (§ 24, § 25 Abs. 4 Satz 1)',
  'de.option.asylum': 'Asylum claim pending (Aufenthaltsgestattung)',
  'de.option.settlement': 'Settlement permit (Niederlassungserlaubnis, § 9)',
  'de.option.eu-long-term': 'EU long-term residence (Daueraufenthalt-EU, § 9a)',
  'de.option.blue-card-family': 'Family permit for a Blue Card holder’s family',
  'de.option.ict': 'Intra-corporate transferee permit (ICT card, §§ 19, 19b)',
  'de.option.visa': 'National or Schengen visa',

  'de.option.none': 'None / not applicable',
  'de.option.eu-mobility':
    'Directive (EU) 2016/801 student, researcher or ICT mobility (§ 51 Abs. 1a)',
  'de.option.military':
    'Compulsory military service with return within 3 months of discharge (§ 51 Abs. 3)',
  'de.option.forced-marriage':
    'Prevented from returning by forced marriage or coercion (§ 51 Abs. 4 Satz 2)',
  'de.option.refugee-document':
    'Holds a German refugee travel document with subsisting protection (§ 51 Abs. 7)',

  'de.option.valid': 'Valid passport',
  'de.option.recognised-substitute':
    'Recognised passport substitute (Passersatz)',
  'de.option.unconfirmed': 'Unconfirmed / under review',

  'de.option.granted': 'Granted',
  'de.option.pending': 'Pending / under review',
  'de.option.confirmed': 'Confirmed',
  'de.option.livelihood-confirmed':
    'The authority has confirmed the livelihood is secured',
  'de.option.livelihood-pending':
    'Not yet assessed (decided from the household budget and benefits below)',
  'de.option.livelihood-insufficient':
    'The authority has found the livelihood insufficient',
  'de.option.denied': 'Denied',

  'de.option.required-visa-and-disclosed':
    'Entered with the required visa and disclosed key facts in the visa application',
  'de.option.domestic-application':
    'Entitled to apply from within Germany (§§ 39–41 AufenthV)',
  'de.option.waived':
    'Authority waived the visa requirement (§ 5 Abs. 2 Satz 2)',
  'de.option.waiver-pending': 'Visa waiver decision is pending',
  'de.option.insufficient':
    'Entered without the required visa and no exemption or waiver applies',

  'de.option.no-known-ground': 'No known expulsion or security refusal ground',
  'de.option.authority-cleared':
    'Competent authority completed clearance with no objection',
  'de.option.investigation':
    'Pending criminal investigation, prosecution or expulsion inquiry',
  'de.option.weighing':
    'Competing interests require an individual weighing decision',
  'de.option.refusal-ground':
    'Statutory refusal or serious expulsion ground exists (§ 5 Abs. 4 / § 54)',

  'de.option.clear': 'Cleared / no objection',
  'de.option.refused': 'Refused',

  'de.option.registered':
    'Principal residence registered (Anmeldung) in the competent jurisdiction',
  'de.option.authority-accepted':
    'Authority confirmed address and jurisdiction',
  'de.option.exempt': 'Exempt from ordinary registration by law',
  'de.option.unverified': 'Registration evidence not yet verified',
  'de.option.wrong-jurisdiction':
    'Applied to a non-competent authority or principal home is outside the district',

  'de.option.ordinary':
    'Ordinary current rules (first arrival on or after 2005-01-01)',
  'de.option.pre-2005':
    'Held a residence title before 2005-01-01 covered by § 104 Abs. 2',
  'de.option.authority-applied':
    'Authority determined the applicable transitional provision',

  'de.option.none-or-permitted':
    'No benefits received, or only permitted family/contributory benefits (such as Kindergeld or Elterngeld)',
  'de.option.disqualifying-entitlement':
    'Receiving or relying on SGB II / SGB XII public assistance benefits',
  'de.option.unclassified':
    'Benefit classification and livelihood effect not yet determined',

  'de.option.single': 'Single adult or lone parent (Regelbedarfsstufe 1: €563)',
  'de.option.partner':
    'Cohabiting adult spouse or partner (Regelbedarfsstufe 2: €506)',
  'de.option.otherAdult':
    'Other adult in the household (Regelbedarfsstufe 3: €451)',
  'de.option.child14to17':
    'Adolescent aged 14 to 17 (Regelbedarfsstufe 4: €471)',
  'de.option.child6to13': 'Child aged 6 to 13 (Regelbedarfsstufe 5: €390)',
  'de.option.childUnder6': 'Child under age 6 (Regelbedarfsstufe 6: €357)',

  'de.option.statutory': 'Statutory health insurance (GKV)',
  'de.option.family': 'Statutory family co-insurance (Familienversicherung)',
  'de.option.equivalent-confirmed':
    'Private or equivalent health cover confirmed to meet statutory long-term standards',

  'de.option.below-A1': 'Below A1',
  'de.option.A1': 'A1 (elementary)',
  'de.option.A2': 'A2 (waystage)',
  'de.option.B1': 'B1 (independent)',
  'de.option.B2': 'B2 (vantage)',
  'de.option.C1': 'C1 (proficient)',
  'de.option.C2': 'C2 (mastery)',
  'de.option.accepted-equivalent':
    'German school/university qualification or other accepted equivalent',

  'de.option.school':
    'Completed a recognised German school qualification, vocational training or university degree',
  'de.option.interview-accepted':
    'Authority confirmed the required knowledge at interview or on file',

  'de.option.accepted': 'Accepted / approved',

  'de.option.qualified': 'Qualifying skilled worker job under §§ 18a/18b',
  'de.option.proposed': 'Job offer only, not yet employed',
  'de.option.ended': 'Previous employment has ended',
  'de.option.ineligible':
    'Current job does not qualify under §§ 18a, 18b, 18d or 18g',

  'de.option.academic':
    'Recognised university degree (Hochschulabschluss, § 18g Abs. 1 Satz 1)',
  'de.option.equivalent-tertiary':
    'Equivalent 3-year tertiary programme at DQR/EQF level 6 or above (§ 18g Abs. 1 Satz 3)',

  'de.option.standard':
    'Standard salary band (§ 18g Abs. 1 Satz 1, €50,700 in 2026, €53,100 in 2027)',
  'de.option.reduced':
    'Reduced salary band for shortage occupations, recent graduates or IT experience (§ 18g Abs. 1 Satz 2 / Abs. 2, €45,934.20 in 2026, €48,108.60 in 2027)',

  'de.option.suspended':
    'Authority notified a 30-day suspension of the job change',
  'de.option.rejected':
    'Authority rejected the job change within the review period',

  'de.option.spouse':
    'Spouse or registered partner of a German citizen (§ 28 Abs. 1 Satz 1 Nr. 1)',
  'de.option.child':
    'Minor unmarried child of a German citizen (§ 28 Abs. 1 Satz 1 Nr. 2)',
  'de.option.parent':
    'Parent caring for a minor unmarried German citizen child (§ 28 Abs. 1 Satz 1 Nr. 3)',
  'de.option.other-recognised': 'Other relative granted residence under § 28',

  'de.option.approved':
    'Authority approved an exception to the household livelihood requirement',
  'de.option.parent-own-income':
    'Parent of a minor German child: own income covers self and shortfall is solely from German members (BVerwG 1 C 12.10)',

  'de.option.section25-asylum':
    '§ 25 Abs. 1 person entitled to asylum (Asylberechtigte)',
  'de.option.section25-refugee':
    '§ 25 Abs. 2 Satz 1 first alternative: Refugee Convention refugee (GFK-Flüchtling)',
  'de.option.section23-4':
    '§ 23 Abs. 4 resettled refugee treated like § 25 Abs. 2',
  'de.option.legacy-resettlement':
    'Earlier resettlement decision covered by § 104 Abs. 5',

  'de.option.confirmed-none':
    'Authority confirmed with BAMF that no revocation, withdrawal or deprivation notice was issued',
  'de.option.only-applicant-unaware':
    'Only the applicant is unaware of any letter (inter-agency record not yet verified)',
  'de.option.deprivation':
    'BAMF notified § 73b AsylG deprivation proceedings (Entzug)',
  'de.option.revocation':
    'BAMF notified § 73 AsylG revocation grounds (Widerruf)',
  'de.option.withdrawal':
    'BAMF notified § 73 AsylG withdrawal grounds (Rücknahme)',

  'de.option.excluded-humanitarian':
    '§ 9a Abs. 3 Nr. 1 excluded humanitarian permit (other than § 23 Abs. 2)',
  'de.option.pending-protection':
    '§ 9a Abs. 3 Nr. 2 pending asylum or international protection claim',
  'de.option.diplomatic': '§ 9a Abs. 3 Nr. 4 diplomatic or consular status',

  'de.option.satisfied':
    'All required employment and permanent professional licences are held',
  'de.option.not-required':
    'Income does not rely on regulated work, or no licence is required',
  'de.option.missing':
    'Required employment approval or professional licence is missing',
  'de.option.under-review': 'Still under review by the authority',

  'de.option.adequate-own':
    'Applicant has adequate projected retirement provision',
  'de.option.adequate-cohabiting-spouse':
    'Cohabiting spouse has adequate projected retirement provision',
  'de.option.medical-exemption':
    'Statutory medical or disability exemption applies',
  'de.option.inadequate': 'Not adequate or not yet in place',

  'de.option.equivalent-accepted':
    'Accepted lasting cover equivalent to statutory health and long-term care insurance',

  'de.option.german-blue': 'German EU Blue Card period',
  'de.option.other-eu-blue': 'EU Blue Card period in another member state',
  'de.option.higher-employment':
    'Highly qualified employment title issued by another member state (§ 9b Abs. 2 Satz 1 Nr. 2 lit. a)',
  'de.option.outside-eu': 'Period outside the European Union',

  'de.option.entrepreneur':
    '§ 21 Abs. 1–2a entrepreneur (Selbständige / Unternehmer)',
  'de.option.freelance':
    '§ 21 Abs. 5 freelancer (Freiberufler, uses § 9 rather than § 21 Abs. 4)',
  'de.option.mixed-or-ancillary':
    'Mixed or ancillary self-employment (classification under review)',

  'de.option.recognised-full':
    'Authority confirmed foreign schooling does not interrupt residence',

  'de.option.vocational':
    'Recognised vocational training or apprenticeship (Berufsausbildung)',
  'de.option.university': 'University degree programme (Studium)',

  'de.option.youth': 'Youth sentence (Jugendstrafe, enter months)',
  'de.option.prison': 'Custodial sentence (Freiheitsstrafe, enter months)',
  'de.option.fine': 'Fine (Geldstrafe, enter daily fine units / Tagessätze)',

  'de.option.given': 'Supreme state authority gave consent',

  'de.option.beamter':
    'Formally appointed civil servant of a German public-law employer (Beamter)',
  'de.option.employee':
    'Public-sector contractual employee (Tarifbeschäftigter, outside § 19c Abs. 4)',

  'de.option.own-funds-enforceable-and-sufficient':
    'Enforceable maintenance from the former spouse’s own funds secures livelihood together with own income',
  'de.option.third-party':
    'Relies on third parties or public benefits rather than the former spouse’s own funds',

  'de.option.work': 'Employed worker (Arbeitnehmer)',
  'de.option.self-employment': 'Self-employed person (Selbständiger)',
  'de.option.services': 'Cross-border service provider',
  'de.option.seeking-work': 'Jobseeker (Arbeitssuchender)',
  'de.option.inactive':
    'Economically inactive with sufficient resources and health insurance (§ 4 FreizügG/EU)',
  'de.option.retained':
    'Retained personal right after family relationship ended or sponsor died/departed',

  'de.option.retirement':
    'Ceased working upon reaching retirement age or early retirement (§ 4a Abs. 2 Satz 1 Nr. 1)',
  'de.option.disability':
    'Ceased working due to permanent incapacity (§ 4a Abs. 2 Satz 1 Nr. 2)',
  'de.option.frontier':
    'Frontier worker in another member state after 3 years working and residing in Germany (§ 4a Abs. 2 Satz 1 Nr. 3)',
  'de.option.bereaved':
    'Family member residing with a worker who died while working (§ 4a Abs. 3)',
  'de.option.family-of-worker':
    'Family member residing with a worker who acquired permanent residence early under § 4a Abs. 2 (§ 4a Abs. 4)',

  'de.option.lost':
    'Permanent right lost due to 2 years’ absence or an authority loss decision',

  'de.option.permanent-right':
    'Settlement permit, EU long-term residence or free-movement permanent right',
  'de.option.swiss-agreement':
    'EU-Swiss Free Movement Agreement permit (Aufenthaltserlaubnis-CH)',
  'de.option.other-eligible':
    'Other qualifying residence permit not excluded by StAG § 10 Abs. 1 Nr. 2 (e.g. §§ 18a, 18b, 18d, 25 Abs. 1–2, 28–35)',
  'de.option.excluded-title':
    'Residence permit on the StAG § 10 Abs. 1 Nr. 2 exclusion list',
  'de.option.section-23a-hardship':
    '§ 23a hardship commission permit (considered only under StAG § 8 discretionary guidance)',
  'de.option.toleration':
    'Tolerated stay (Duldung) or no lawful residence title',
  'de.option.16a':
    'AufenthG § 16a (vocational training, excluded under StAG § 10)',
  'de.option.16b':
    'AufenthG § 16b (university study, excluded under StAG § 10)',
  'de.option.16d':
    'AufenthG § 16d (qualification recognition measures, excluded under StAG § 10)',
  'de.option.16e':
    'AufenthG § 16e (EU study internship, excluded under StAG § 10)',
  'de.option.16f':
    'AufenthG § 16f (language course or school exchange, excluded under StAG § 10)',
  'de.option.17':
    'AufenthG § 17 (searching for a training or study place, excluded under StAG § 10)',
  'de.option.18f':
    'AufenthG § 18f (short-term mobile researcher, excluded under StAG § 10)',
  'de.option.19': 'AufenthG § 19 (ICT card, excluded under StAG § 10)',
  'de.option.19b': 'AufenthG § 19b (mobile ICT card, excluded under StAG § 10)',
  'de.option.19e':
    'AufenthG § 19e (European voluntary service, excluded under StAG § 10)',
  'de.option.20':
    'AufenthG § 20 (job-seeking after graduation, excluded under StAG § 10)',
  'de.option.20a':
    'AufenthG § 20a (opportunity card / Chancenkarte, excluded under StAG § 10)',
  'de.option.22':
    'AufenthG § 22 (individual humanitarian admission from abroad, excluded under StAG § 10)',
  'de.option.23a':
    'AufenthG § 23a (hardship commission permit, excluded under StAG § 10)',
  'de.option.24':
    'AufenthG § 24 (temporary protection, excluded under StAG § 10)',
  'de.option.25(3)':
    'AufenthG § 25 Abs. 3 (deportation ban permit, excluded under StAG § 10)',
  'de.option.25(4)':
    'AufenthG § 25 Abs. 4 (temporary humanitarian stay, excluded under StAG § 10)',
  'de.option.25(5)':
    'AufenthG § 25 Abs. 5 (departure impossible, excluded under StAG § 10)',
  'de.option.104c':
    'AufenthG § 104c (opportunity residence right / Chancen-Aufenthaltsrecht, excluded under StAG § 10)',

  'de.option.worker':
    'Applicant worked full time for at least 20 of the last 24 months and is currently working full time (§ 10 Abs. 1 Nr. 3b)',
  'de.option.legacy-worker':
    'Historical West German guest worker (Gastarbeiter) or East German contract worker or spouse (§ 10 Abs. 1 Nr. 3a)',

  'de.option.west-agreement':
    'West German recruitment agreement worker (Gastarbeiter) who arrived on or before 1974-06-30',
  'de.option.east-contract':
    'Former GDR contract worker (Vertragsarbeitnehmer) who arrived on or before 1990-06-13',

  'de.option.approved-oral-hardship':
    'Authority approved the § 10 Abs. 4a oral-German hardship exemption',
  'de.option.medical-age-accepted':
    'Authority accepted the § 10 Abs. 6 medical, disability or age exemption',

  'de.option.naturalisation-test': 'Naturalisation test (Einbürgerungstest)',
  'de.option.lid': 'Leben in Deutschland (LiD) test',

  'de.option.juvenile-educational-measure':
    'Youth Court Act (JGG) educational or disciplinary measure only (not a bar)',
  'de.option.pending-proceedings':
    'Pending criminal investigation or proceedings (§ 12a Abs. 3 suspends decision)',
  'de.option.bar-confirmed':
    'Final conviction above the statutory limit with no disregard available',
  'de.option.foreign-record':
    'Foreign criminal conviction (§ 12a Abs. 2, requires authority equivalence review)',
  'de.option.security-measure':
    'Custodial measure of reform and prevention (Maßregel der Besserung und Sicherung)',
  'de.option.fines': 'One or more final domestic fines (Geldstrafe) only',
  'de.option.mixed-sentences':
    'Both fines and suspended prison sentences (combined at 1 day rate = 1 day)',
  'de.option.custody':
    'One or more final domestic custodial sentences (Freiheitsstrafe)',

  'de.option.cleared': 'Cleared of § 11 exclusion grounds',
  'de.option.withdrawal-final':
    'A decision withdrawing a naturalisation under § 35 that has become final (§ 35a Satz 1 Nr. 1)',
  'de.option.deception-finding':
    'A formal finding by the nationality authority under § 35a Satz 1 Nr. 2',
  'de.option.excluded':
    'Excluded under § 11 (anti-constitutional activity, plural marriage or serious expulsion ground)',

  'de.option.continuing': 'Marriage or registered partnership is continuing',
  'de.option.died': 'German spouse or partner has died (§ 9 Abs. 2)',
  'de.option.legally-ended':
    'Marriage or registered partnership has legally ended / divorced (§ 9 Abs. 2)',
  'de.option.unrecognised': 'Relationship is not recognised under German law',

  'de.option.section-9':
    'StAG § 9 (naturalisation as spouse or registered partner of a German citizen)',
  'de.option.section-10': 'StAG § 10 (ordinary naturalisation)',
  'de.option.spouse-or-registered-partner':
    'Spouse or registered partner of the principal applicant (eligible only when the principal uses § 10)',

  'de.option.application': 'Regular application examined to a decision',
  'de.option.withdrawn-before-review':
    'Application withdrawn before substantive review began',
  'de.option.after-substantive-review':
    'Withdrawn or refused after substantive review began',
  'de.option.jurisdiction-or-capacity-only':
    'Refused or withdrawn solely for lack of jurisdiction or capacity',

  'de.option.section52-protection-or-admission':
    'AufenthV § 52 Abs. 3 fee exemption for asylum, refugee or resettlement status',
  'de.option.association-right':
    'AufenthV § 52a association-agreement right (identity-card fee schedule applies)',
  'de.option.authority-set':
    'Individual fee reduction or charge set by the authority',

  'de.option.certificate':
    'EU/EEA citizen permanent residence certificate (Bescheinigung, €10)',
  'de.option.family-card':
    'Non-EU family member permanent residence card (Daueraufenthaltskarte, €27.60 / €46.00 by age)',
  'de.option.replacement':
    'Replacement or reissued document (amount assessed by the authority)',

  'de.option.already-proved-or-exempt':
    'Already proved, holds a German qualification or exempt (no test fee due, €0)',
  'de.option.bamf': 'BAMF standard examination channel (statutory fee €25)',
  'de.option.state':
    'State provider with a separate fee schedule (enter provider quote)',

  'de.option.covered-first-exam':
    'First final exam included in the integration course (€0)',
  'de.option.external-lid':
    'External candidate sitting the LiD test separately (€25)',
  'de.option.course':
    'BAMF integration course (personal share calculated from course units)',
  'de.option.commercial-or-repeat':
    'Commercial language exam (such as telc / Goethe) or self-paid retake (enter provider quote)',

  // Options worded for one question
  'de.option.childEducation.school':
    'Attending school towards a recognised school-leaving qualification',
  'de.option.childPermitBasis.family':
    'Residence permit for family reasons (AufenthG Chapter 2 Part 6)',
  'de.option.childPermitBasis.humanitarian':
    'Residence permit on international-law, humanitarian or political grounds (Chapter 2 Part 5, including protection under § 25 Abs. 1–2)',
  'de.option.childPermitBasis.other': 'Another residence permit',
  'de.option.freedomBasis.family': 'As a family member of an EU/EEA citizen',
  'de.option.familyRelation.child': 'Minor child of the principal applicant',
  'de.option.familyRelation.other':
    'Another relationship (joint naturalisation does not apply)',
  'de.option.protectionTitle.other':
    'Another permit (none of the protection or resettlement titles above)',
  'de.option.businessPermit.other': 'Another permit (not § 21)',
  'de.option.formerSpouseTitle.other': 'Another (non-permanent) permit',
  'de.option.currentTitle.unverified':
    'Title or applicable section not yet verified',
  'de.option.maintenance.insufficient':
    'Maintenance and own income together do not secure livelihood',
  'de.option.stateConsent.not-required': 'No state consent is required by law',
  'de.option.schoolCredit.ordinary':
    'No separate recognition: days at school abroad are not credited and the period is extended accordingly',
  'de.option.feeReduction.ordinary': 'No reduction; the scheduled fee applies',
  'de.option.courseExemption.ordinary':
    'No exemption; the ordinary contribution applies',
  'de.option.incomeException.partner':
    'Spouse or registered partner worked full time for at least 20 of the last 24 months and lives with the applicant and a minor child (§ 10 Abs. 1 Nr. 3c)',
  'de.option.historicalApplicant.worker': 'The applicant is the former worker',
  'de.option.historicalApplicant.spouse':
    'The applicant is the worker’s spouse',
  'de.option.languageException.legacy-worker':
    'Former West German guest worker or East German contract worker, or their spouse (§ 10 Abs. 4 Satz 3)',
  'de.option.careCover.statutory':
    'German statutory health and long-term care insurance',
  'de.option.euPeriod.ineligible': 'Period not creditable under § 9b',
  'de.option.euPeriod.research':
    'Research residence title issued by another member state (§ 9b Abs. 2 Satz 1 Nr. 2 lit. b)',
  'de.option.euPeriod.study':
    'Study residence title issued by another member state (counts at half, § 9b Abs. 2 Satz 1 Nr. 2 lit. c, Satz 2)',
  'de.option.euPeriod.protection':
    'International protection status in another member state (§ 9b Abs. 2 Satz 1 Nr. 2 lit. d)',
  'de.policy.title': 'Current German law',
  'de.error.date': 'Enter a valid date.',
  'de.error.futureFact':
    'An event that has already occurred must be dated on or before the simulation date.',
  'de.error.order': 'This date cannot be before the start date.',
  'de.error.score': 'Enter a whole number of correct answers from 0 to 33.',
  'de.error.jobSeekingEnd':
    'A § 20 job-seeking permit has a statutory maximum; enter the expiry date on the permit.',
  'de.error.opportunityCardEnd':
    'A § 20a opportunity card has a statutory maximum (Abs. 5); enter the expiry date on the card.',
  'de.result.earliest': 'Projected date the assessed requirements are met',
};
