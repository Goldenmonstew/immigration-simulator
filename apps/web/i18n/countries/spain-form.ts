import { spainFull2026_11 } from '@uk-immigration/policy-data';

// Contribution months for retirement at 65, by the year work stops.
const [months2026, months2027] = [2026, 2027].map(
  (year) =>
    spainFull2026_11.values.retirementTable.value.find(
      (row) => row.year === year,
    )!.contributionMonths,
);

const messages = {
  'es.form.step0': [
    '模拟日期与评估路径',
    'Simulation date and pathways to assess',
  ],
  'es.form.step1': [
    '居留许可与出入境记录',
    'Residence permits and travel history',
  ],
  'es.form.step2': [
    '按居住入籍条件与材料',
    'Citizenship by residence requirements',
  ],
  'es.form.step3': [
    '国内与欧盟长期居留',
    'National and EU long-term residence',
  ],
  'es.form.step4': [
    '欧盟长居者迁入西班牙及随迁家属',
    'Mobility of EU long-term residents and family',
  ],
  'es.form.step5': [
    '恢复长期居留与长居卡件维持',
    'Recovery of long-term residence and card retention',
  ],
  'es.form.step6': [
    '欧盟自由流动永久居留',
    'EU free-movement permanent residence',
  ],
  'es.form.scope': [
    '请选择需要一起评估的路径（可多选）。',
    'Select all the pathways you would like to assess together.',
  ],
  'es.form.optional': [
    '只填写已知事实。标有星号（*）的项目必填，其余项目留空会在结果中显示为待确认。',
    'Enter only the facts you know. Fields marked with an asterisk (*) are required; leaving other items blank shows them as unconfirmed in the results.',
  ],
  'es.form.optionalGroup': [
    '本组可留空。如果填写了组内资料，请同时完成组内标星号的项目。',
    'You can leave this group blank. If you enter details in it, complete the fields marked with an asterisk.',
  ],
  'es.form.simulationDateHint': [
    '按这一天判断（作为拟递交日或观察日），默认今天。',
    'Results are worked out for this date (the proposed filing or observation date). Defaults to today.',
  ],
  'es.form.historyHint': [
    '逐段填写在西班牙的居留许可与出境记录。仍有效的许可可填卡上的到期日，也可留空：最后一张居留许可在到期日之后当作按时续期来推算，学习停留与临时保护只算到到期日。国内长居许可没有期限，结束日期留空。没有记录可点击“确认没有记录”。',
    'Enter each Spanish residence permit and trip abroad. For a permit still in force, enter the date on the card or leave it blank: projected dates take the last residence permit as renewed on time after it, while a study stay or temporary protection counts only up to its date. Leave the end date blank for an indefinite long-term permit. Use “Confirm there are none” when applicable.',
  ],
  'es.form.unknown': ['待确认', 'To confirm'],
  'es.form.choose': ['请选择', 'Choose one'],
  'es.form.yes': ['是', 'Yes'],
  'es.form.no': ['否', 'No'],
  'es.form.add': ['添加一条记录', 'Add a record'],
  'es.form.noRecords': ['确认没有记录', 'Confirm there are none'],
  'es.form.emptyConfirmed': ['已确认没有记录。', 'Confirmed: none.'],
  'es.form.resetRecords': ['撤销“没有记录”', 'Undo “none”'],
  'es.form.ordinaryOnly': [
    '仅按普通居留年限申请，不主张直接取得事由',
    'Only the ordinary residence period; no direct ground claimed',
  ],
  'es.form.ordinaryOnlyConfirmed': [
    '已确认仅按普通居留年限申请',
    'Confirmed: ordinary residence period only',
  ],
  'es.form.ordinaryOnlyReset': ['改为待确认', 'Mark as unconfirmed'],
  'es.form.remove': ['删除这条记录', 'Remove this record'],
  'es.form.routeError': [
    '请至少选择一条要评估的路径。',
    'Choose at least one pathway to assess.',
  ],
  'es.form.required': ['请填写或选择这一项。', 'Complete this field.'],
  'es.form.numberError': [
    '请填写有效的非负数。',
    'Enter a valid non-negative number.',
  ],
  'es.form.ccseCorrectError': [
    '答对题数不能超过 CCSE 的总题数。',
    'Correct answers cannot exceed the number of CCSE questions.',
  ],
  'es.form.integerError': [
    '请填写有效的非负整数。',
    'Enter a valid non-negative whole number.',
  ],
  'es.form.natRoute': [
    '缩短年限与分支特定事由',
    'Reduced residence periods and branch grounds',
  ],
  'es.form.natCapacity': [
    '申请人年龄、签署代表与公民品格',
    'Applicant age, signature, representation and civic conduct',
  ],
  'es.form.natExams': [
    'DELE 语言、CCSE 公民知识、免试与融合',
    'DELE language, CCSE exam, dispensation and integration',
  ],
  'es.form.natFiling': [
    '申请文件、费用与获批后宣誓登记',
    'Application documents, fees and post-grant oath and registration',
  ],
  'es.form.resCommon': [
    '适用制度、身份、递交窗口与治安审查',
    'Applicable regime, identity, filing window and security review',
  ],
  'es.form.resNational': [
    '国内长居直接取得事由与学龄子女入学',
    'National long-term direct grounds and compulsory schooling',
  ],
  'es.form.resTrips': [
    '出境原因与连续性例外（国内与欧盟长居）',
    'Absence reasons and continuity exceptions (national and EU long-term)',
  ],
  'es.form.resEu': [
    '欧盟长居详细居留段、蓝卡流动、资源与医保',
    'EU long-term detailed periods, Blue Card mobility, resources and insurance',
  ],
  'es.form.mobCommon': [
    '原成员国欧盟长居身份与迁居目的',
    'EU long-term status in another Member State and purpose of move',
  ],
  'es.form.mobHolder': [
    '主申请人递交、居留目的证据、安全审查与获批后手续',
    'Principal application, purpose evidence, security clearance and post-grant steps',
  ],
  'es.form.mobFamily': [
    '随迁家属递交、亲属关系与监护许可、家庭资源与发卡',
    'Accompanying family filing, relationship, custody permission, resources and card',
  ],
  'es.form.recStatus': [
    '恢复长居：原长居身份、丧失原因与自愿返乡承诺',
    'Recovery: prior long-term status, ground for recovery and return commitment',
  ],
  'es.form.recFiling': [
    '恢复长居：申请地、护照、刑事安全、R-E 资源医保与签证申卡',
    'Recovery: filing location, passport, security, R-E means/insurance and visa/card',
  ],
  'es.form.ltCard': [
    '长居 TIE 首领、换卡与身份维持／离境丧失风险',
    'Long-term TIE initial issuance, renewal and status retention / absence risks',
  ],
  'es.form.fmIdentity': [
    '适用制度、主申请人关系与共同居住',
    'Free-movement regime, sponsor relationship and cohabitation',
  ],
  'es.form.fmHistory': [
    '合资格居留期间、出境记录与连续性',
    'Qualifying residence history, trips abroad and continuity',
  ],
  'es.form.fmRetentionEarly': [
    '家属独立保留居留权与退休／失能／跨境／死亡提前取得',
    'Personal retention of family right and early permanent residence',
  ],
  'es.form.fmPostCard': [
    '取得后维持、安全限制与永久居留证明／EX-19 家属卡',
    'Post-acquisition retention, restrictions and permanent certificate / EX-19 card',
  ],
  'es.field.simulationDate': ['模拟日期', 'Simulation date'],
  'es.field.timeRecordsComplete': [
    '居留许可与出入境记录已完整填写',
    'Residence permit and travel records are complete',
  ],
  'es.field.permits': ['西班牙居留许可简表', 'Spanish residence permits'],
  'es.field.from': ['开始／生效日期', 'Start / valid from'],
  'es.field.to': [
    '结束／到期日期（仍有效可留空）',
    'End / valid until (leave blank if ongoing)',
  ],
  'es.field.study': [
    '这是学习停留（estancia por estudios）',
    'Study stay (estancia por estudios)',
  ],
  'es.field.temporaryProtection': [
    '这是乌克兰临时保护许可（Decisión 2022/382）',
    'Ukraine temporary protection permit (Decision 2022/382)',
  ],
  'es.field.trips': ['离开西班牙的出境记录', 'Trips outside Spain'],
  'es.field.departed': ['离开日期', 'Departure date'],
  'es.field.returned': ['返回日期', 'Return date'],
  'es.field.route': [
    '适用的入籍居住年限类别',
    'Applicable citizenship residence period',
  ],
  'es.field.marriedToSpaniard': [
    '与西班牙公民结婚日期',
    'Date married to a Spanish citizen',
  ],
  'es.field.birthDate': ['出生日期', 'Date of birth'],
  'es.field.emancipated': [
    '未成年人已依法解放（emancipado）',
    'Minor is legally emancipated',
  ],
  'es.field.applicantSignature': ['申请签署方式', 'Application signature mode'],
  'es.field.representationDocumented': [
    '法定代表、全权委托或公证／法院授权文书齐备',
    'Legal representation, power of attorney or court authorisation documented',
  ],
  'es.field.necessarySupportProvided': [
    '已提供所需的无障碍或意思表示支持措施（或无需特别支持）',
    'Necessary accessibility or capacity support provided (or none required)',
  ],
  'es.field.oneYearGround': [
    '一年入籍分支的具体法定事由',
    'Statutory ground for the one-year branch',
  ],
  'es.field.refugeeStatus': [
    '难民或国际保护身份状态',
    'Refugee or international protection status',
  ],
  'es.field.refugeeEvidenceIssued': [
    '内政部难民身份证明签发日期',
    'Interior Ministry refugee certificate issue date',
  ],
  'es.field.originalNationalityForPermit': [
    '取得西班牙居留时申报的原始国籍',
    'Nationality by origin declared for the Spanish residence permit',
  ],
  'es.field.sephardicEvidenceAccepted': [
    '塞法迪犹太后裔证明已获主管机关认可',
    'Sephardic origin evidence accepted by the competent authority',
  ],
  'es.field.spanishCivilBirthRecord': [
    '持有西班牙民事登记的出生证明',
    'Spanish civil birth registration documented',
  ],
  'es.field.optionBasis': [
    '国籍选择权（derecho de opción）期限依据',
    'Basis for the nationality option deadline',
  ],
  'es.field.optionUnexercisedAndDocumented': [
    '已证明具备选择权且未在法定期限内行使',
    'Eligibility for the option and non-exercise within the time limit documented',
  ],
  'es.field.optionEventDate': [
    '选择权事件日期（解放日、停扶养日或官方载明届满日）',
    'Option trigger date (emancipation, end of support or official expiry date)',
  ],
  'es.field.qualifyingGuardianshipDocumented': [
    '由西班牙公民或机构法定监护／安置的正式文书已备',
    'Qualifying Spanish guardianship or formal placement documented',
  ],
  'es.field.guardianshipFrom': [
    '西班牙监护／安置开始日期',
    'Spanish guardianship / placement start date',
  ],
  'es.field.guardianshipTo': [
    '西班牙监护／安置结束日期（仍在持续可留空）',
    'Spanish guardianship / placement end date',
  ],
  'es.field.spouseSpanishFrom': [
    '配偶取得西班牙国籍的日期（自出生即有填结婚前日期）',
    'Date spouse held Spanish nationality from',
  ],
  'es.field.unseparatedAndCohabitationDocumented': [
    '未依法或事实上分居，且具备婚姻、出生与同住证明',
    'Not legally or factually separated, with marriage, birth and cohabitation proof',
  ],
  'es.field.diplomaticPosting': [
    '随西班牙外交或领事配偶驻外同住期间',
    'Periods abroad cohabiting with an accredited Spanish diplomatic or consular spouse',
  ],
  'es.field.continuityDecision': [
    '主管机关已认可离境不中断入籍连续居留',
    'Competent authority confirmed absences do not break continuous residence',
  ],
  'es.field.widowSpanishSpouseDied': [
    '西籍配偶去世日期',
    'Date of Spanish spouse’s death',
  ],
  'es.field.widowUnseparatedAtDeath': [
    '配偶去世时双方未法律或事实分居',
    'Not legally or factually separated at spouse’s death',
  ],
  'es.field.widowCertificatesAndCohabitation': [
    '遗属的出生、婚姻、死亡及同住证明齐备',
    'Birth, marriage, death and cohabitation certificates documented',
  ],
  'es.field.bornOutsideSpain': [
    '申请人出生在西班牙境外',
    'Applicant was born outside Spain',
  ],
  'es.field.spanishByOriginAncestor': [
    '具有原始西班牙国籍的尊亲属',
    'Parent or grandparent originally Spanish',
  ],
  'es.field.descentChainDocumented': [
    '完整亲属链的出生登记证明齐备',
    'Full chain of birth records documented',
  ],
  'es.field.criminalRecords': [
    '入籍刑事记录与国防程序证明',
    'Criminal record certificates and Defence procedure',
  ],
  'es.field.spanishRecordOrQuery': [
    '已授权查询或提交西班牙中央刑事记录证明',
    'Spanish criminal record certificate or query authorisation provided',
  ],
  'es.field.originRecordOrLawfulAlternative': [
    '原籍国有效刑事记录证明（含认证翻译）或合规替代已备',
    'Country-of-origin criminal record certificate or lawful substitute provided',
  ],
  'es.field.militaryProcedureIfApplicable': [
    '非军人，或已符合国防部门特别报告与程序',
    'Not military personnel, or Defence report and procedure satisfied',
  ],
  'es.field.conductAndSecurityDecision': [
    '主管机关已认可良好公民品格且无公共秩序／国家安全异议',
    'Authority confirmed good civic conduct with no public-order or security objection',
  ],
  'es.field.deleEvidence': [
    'DELE 西班牙语证书或等效凭证状态',
    'DELE Spanish certificate or official equivalent',
  ],
  'es.field.deleLevel': ['已取得的 DELE 等级', 'DELE CEFR level held'],
  'es.field.documentedNationalities': [
    '有证件证明的国籍（用于核对官方西语国家 DELE 免试）',
    'Documented nationalities (for Spanish-speaking country DELE exemption)',
  ],
  'es.field.examRelief': [
    '考试豁免或特殊调整（dispensa）状态',
    'Exam dispensation or adaptation status',
  ],
  'es.field.dispensaRequestedOn': [
    '申请考试豁免（dispensa）日期',
    'Date exam dispensation was requested',
  ],
  'es.field.ccse': [
    'CCSE 宪法与社会文化知识考试',
    'CCSE constitutional and cultural knowledge exam',
  ],
  'es.field.correct': [
    'CCSE 答对题数（共 25 题，15 题及格）',
    'CCSE correct answers (out of 25; 15 to pass)',
  ],
  'es.field.verifiedPass': [
    'CCSE 合格证明（Apto）已核实',
    'CCSE pass certificate (Apto) verified',
  ],
  'es.field.issued': ['CCSE 证书签发日期', 'CCSE certificate issue date'],
  'es.field.validThrough': [
    'CCSE 证书载明有效期截止日（留空按签发加 4 年）',
    'CCSE printed expiry date (blank uses 4 years from issue)',
  ],
  'es.field.registeredWithSchoolOrCareCentre': [
    '未成年人或获司法豁免者已在适用学校／看护机构登记',
    'Minor or judicially exempt applicant is registered with a covered school or care centre',
  ],
  'es.field.primarySchoolStartsOn': [
    '小学入学届别的当地首个授课日',
    'Local first teaching day for primary entry cohort',
  ],
  'es.field.schoolOrCareCertificateIfRequired': [
    '已具备学校或看护机构的在读／融合证明（或无需该证明）',
    'School or care centre certificate provided (or not required)',
  ],
  'es.field.integrationDecision': [
    '主管机关已认可充分融入西班牙社会',
    'Authority confirmed sufficient integration into Spanish society',
  ],
  'es.field.documents': [
    '入籍递交材料清单',
    'Citizenship application document checklist',
  ],
  'es.field.applicationForm': [
    '标准申请表（或电子平台递交表）已备',
    'Standard application form ready',
  ],
  'es.field.identity': [
    '有效完整护照及外国人身份证件已备',
    'Full valid passport and identity document ready',
  ],
  'es.field.birthRecord': [
    '出生证明（或难民法定替代）已备',
    'Birth certificate (or lawful refugee substitute) ready',
  ],
  'es.field.residence': [
    '合法居留证明或查询授权已备',
    'Legal residence proof or query authorisation ready',
  ],
  'es.field.address': [
    '住址登记证明（empadronamiento）或查询授权已备',
    'Municipal address registration (padrón) or query authorisation ready',
  ],
  'es.field.foreignDocumentFormalities': [
    '外国公文书已办妥海牙／领事认证及宣誓翻译',
    'Foreign documents legalised/apostilled and officially translated',
  ],
  'es.field.previousPassportsIfRequired': [
    '居住期间旧护照或出入境辅助证明已备',
    'Previous passports or travel records covering residence period ready',
  ],
  'es.field.feePaid': [
    '已缴清 790-026 入籍申请费并留存收据',
    '790-026 citizenship application fee paid with receipt',
  ],
  'es.field.feePaidOn': [
    '790-026 入籍申请费缴费日期',
    'Date 790-026 application fee was paid',
  ],
  'es.field.examBooking': [
    '尚需报名的考试计划（用于计算考试预算）',
    'Planned exam booking (for remaining exam budget)',
  ],
  'es.field.date': ['计划考试日期', 'Planned exam sitting date'],
  'es.field.deleCountry': [
    '计划参加 DELE 考试的国家',
    'Planned DELE exam country',
  ],
  'es.field.ccseRetakeFrom': [
    '首次 CCSE 未通过／缺考的考试日（用于免费补考期）',
    'First failed/missed CCSE sitting date (for free retake window)',
  ],
  'es.field.followUpDate': [
    '获批后手续观察日（留空按模拟日期）',
    'Observation date for post-grant steps (blank uses simulation date)',
  ],
  'es.field.grantNotifiedOn': [
    '入籍批准决定正式送达日期',
    'Date citizenship grant decision was notified',
  ],
  'es.field.declarationOn': [
    '宣誓与放弃原籍声明办理日期',
    'Date oath and renunciation declaration were made',
  ],
  'es.field.declarationCompleted': [
    '已完成获批后宣誓与声明手续',
    'Post-grant oath and declarations completed',
  ],
  'es.field.confirmedDeclarationDeadline': [
    '公证停钟后机关确认的宣誓截止日期',
    'Confirmed declaration deadline after notarial suspension',
  ],
  'es.field.notarialSuspensionAwaitingConfirmation': [
    '已向公证处请求预约、处于停钟等待确认期间',
    'Notarial appointment requested; clock suspension awaiting confirmation',
  ],
  'es.field.canDeclareInPerson': [
    '申请人能够亲自出席作宣誓与声明',
    'Applicant can attend in person to make the declaration',
  ],
  'es.field.oathOrMilitaryEvidence': [
    '已作效忠国王与顺从宪法法律的宣誓（军人含特别证明）',
    'Oath of fidelity to the King and obedience to Constitution/laws completed',
  ],
  'es.field.renunciationBasis': [
    '放弃原国籍声明的适用或免除类别',
    'Category for renunciation of prior nationality or exemption',
  ],
  'es.field.declaredRenunciation': [
    '已正式声明放弃原国籍',
    'Formally declared renunciation of previous nationality',
  ],
  'es.field.civilNeighbourhoodChosen': [
    '已依法选定西班牙民事邻里权（vecindad civil）',
    'Spanish civil neighbourhood (vecindad civil) chosen',
  ],
  'es.field.competentRegistryOrNotary': [
    '由主管民事登记处或有权公证人受理',
    'Handled before the competent Civil Registry or notary',
  ],
  'es.field.registeredOn': [
    '载入西班牙民事登记簿的登记日期',
    'Date acquisition was entered in the Spanish Civil Register',
  ],
  'es.field.registrationCompleted': [
    '入籍取得已在民事登记簿完成登记生效',
    'Registration in the Civil Register completed and effective',
  ],
  'es.field.thirdCountryRegime': [
    '申请人适用第三国国民外国人法制度',
    'Subject to the third-country national immigration regime',
  ],
  'es.field.entryRestrictionsClear': [
    '无申根或西班牙拒绝入境标记',
    'No Schengen or Spanish refusal-of-entry alert',
  ],
  'es.field.noReturnCommitmentClear': [
    '不处于自愿返乡禁返承诺期内',
    'Not within a voluntary return non-return commitment period',
  ],
  'es.field.inSpain': [
    '递交时人在西班牙境内',
    'Physically present in Spain at filing',
  ],
  'es.field.residentInSpain': [
    '递交时处于西班牙居民身份',
    'Resident in Spain at filing',
  ],
  'es.field.validIdentityDocument': [
    '持有有效护照或承认的旅行身份证件',
    'Holds a valid passport or recognised travel document',
  ],
  'es.field.competentOfficeAndApplication': [
    '向主管机关以合规方式提交 EX-11 申请',
    'EX-11 application filed with the competent office',
  ],
  'es.field.permitExpiry': [
    '上一张居留许可到期日（用于核对递交窗口）',
    'Previous residence permit expiry date (for filing window check)',
  ],
  'es.field.filingWindowAccepted': [
    '机关已确认在法定递交窗口内（含顺延日）',
    'Authority accepted filing within the statutory window',
  ],
  'es.field.officeHolidays': [
    '影响递交或办卡顺延的当地官方假日',
    'Official local public holidays affecting filing or card deadlines',
  ],
  'es.field.criminalCertificateOriginOrResidence': [
    '如机关要求，已提供原籍国或过去 5 年居住国的无犯罪记录证明（或依法免交）',
    'Where required, criminal record certificate from the country of origin or the countries of residence in the last 5 years provided (or not required)',
  ],
  'es.field.securityDecision': [
    '刑事、公共秩序、安全与公共健康审查结论',
    'Criminal, public-order, security and public-health review decision',
  ],
  'es.field.fee': [
    '居留许可申请费（790-052）',
    'Residence application fee (790-052)',
  ],
  'es.field.exemptPublicGuardian': [
    '依法代未成年人申请的公共保护机构免缴申请费',
    'Exempt public child protection body applying for a minor',
  ],
  'es.field.paid': [
    '已缴纳申请费并留存收据',
    'Application fee paid with receipt',
  ],
  'es.field.amount': [
    '实际缴纳申请费金额（EUR）',
    'Application fee amount paid (EUR)',
  ],
  'es.field.workingDaysAfterAdmission': [
    '受理后至缴费经过的工作日数（上限 10 个工作日）',
    'Working days elapsed between admission and fee payment (max 10)',
  ],
  'es.field.nationalAlternatives': [
    '主张的国内长居直接取得事由（RD 1155/2024 art. 183.3）',
    'Claimed direct grounds for national long-term residence (art. 183.3)',
  ],
  'es.field.spanishContributoryRetirement': [
    '领取西班牙社保缴费型退休金',
    'Receiving a Spanish contributory retirement pension',
  ],
  'es.field.disabilityBenefit': [
    '西班牙失能养老金或终身待遇类别',
    'Spanish disability pension or benefit category',
  ],
  'es.field.analogousLifelongNonCapitalisable': [
    '同类失能待遇在西取得且终身不可资本化',
    'Analogous disability benefit obtained in Spain, lifelong and non-capitalisable',
  ],
  'es.field.analogousSufficiencyAccepted': [
    '机关已确认该同类失能待遇足以维持生活',
    'Authority confirmed analogous disability benefit is sufficient',
  ],
  'es.field.bornInSpainDocumented': [
    '在西班牙出生的事实有出生证明',
    'Birth in Spain is documented',
  ],
  'es.field.birthRouteContinuityAccepted': [
    '在西出生路径：递交前连续居留期间的离境已获认可，不中断连续居留',
    'Spanish-born route: absences during continuous residence before filing were accepted as not breaking continuity',
  ],
  'es.field.atMajorityAccepted': [
    '机关认可按达到成年时点的条件申请',
    'Authority accepted filing under the reaching-majority condition',
  ],
  'es.field.lostSpanishNationalityOfOriginDocumented': [
    '曾具有原始西班牙国籍且已丧失的证明齐备',
    'Former Spanish nationality of origin and its loss documented',
  ],
  'es.field.spanishPublicGuardianship': [
    '成年以前受西班牙公共机构监护期间',
    'Period under guardianship of a Spanish public entity before majority',
  ],
  'es.field.validRecognizedProtectionInEu': [
    '持西班牙或另一成员国仍有效的无国籍、难民或辅助保护身份',
    'Holds valid stateless, refugee or subsidiary protection recognised in Spain or the EU',
  ],
  'es.field.contributionDecision': [
    '对西班牙经济、科学、文化等显著贡献的部长决定',
    'Ministerial decision on outstanding contribution to Spain',
  ],
  'es.field.schooling': [
    '受扶养义务教育学龄子女入学证明（L13）',
    'Compulsory schooling evidence for dependent children (L13)',
  ],
  'es.field.children': [
    '受扶养子女清单（无子女请点击“确认没有记录”）',
    'Dependent children list (if none, click “Confirm there are none”)',
  ],
  'es.field.standardSpanishSchooling': [
    '子女在西班牙居住并适用通常学制',
    'Child resides in Spain under the standard schooling system',
  ],
  'es.field.enrolledWithProof': [
    '已持有学校出具的在读入学证明',
    'Holds school enrolment certificate',
  ],
  'es.field.noticeDate': [
    '机关发出补交入学证明通知的日期',
    'Date authority notified requirement to remedy schooling proof',
  ],
  'es.field.cureDeadline': [
    '经核实的入学证明补件截止日',
    'Verified official deadline to remedy schooling proof',
  ],
  'es.field.periods': [
    '详细居留／停留阶段（含学习折半、保护等待期与他国蓝卡）',
    'Detailed residence/stay periods (study half-credit, protection wait, EU Blue Card)',
  ],
  'es.field.territory': ['居留所在国／地区', 'Territory of residence'],
  'es.field.periodKind': ['许可／停留阶段类别', 'Permit or stay category'],
  'es.field.coverKind': ['医疗保险类型', 'Health cover type'],
  'es.field.incomeKind': ['收入类型', 'Income type'],
  'es.field.employerKind': ['雇主类型', 'Employer type'],
  'es.field.relationshipKind': ['亲属关系类别', 'Relationship category'],
  'es.field.protectionGranted': [
    '该次庇护申请已在西班牙获批国际保护',
    'This asylum application led to international protection in Spain',
  ],
  'es.field.protectionDecisionDate': [
    '西班牙国际保护获批决定日期',
    'Date international protection was granted in Spain',
  ],
  'es.field.tripDetails': [
    '带事由与目的地的详细出境记录',
    'Detailed trips with absence reason and destination',
  ],
  'es.field.reason': ['出境原因', 'Reason for absence'],
  'es.field.exceptionDocumented': [
    '不可抗力获机关认定，或 NGO 公益合作项目与雇佣证明齐备',
    'Force majeure accepted or NGO development cooperation employment documented',
  ],
  'es.field.irregularExit': [
    '本次属于非正常／违规出境',
    'Irregular exit from territory',
  ],
  'es.field.outsideEu': [
    '本次出境目的地在欧盟境外',
    'Destination was outside the European Union',
  ],
  'es.field.blueMobility': [
    '欧盟蓝卡跨境流动累计条件',
    'EU Blue Card intra-EU mobility accumulation',
  ],
  'es.field.exercisedLawfully': [
    '已依法行使欧盟蓝卡跨境流动权',
    'Lawfully exercised EU Blue Card mobility',
  ],
  'es.field.firstCardFrom': [
    '前成员国蓝卡起算日期',
    'Start date of Blue Card in the previous Member State',
  ],
  'es.field.moveDate': [
    '持蓝卡迁入西班牙日期',
    'Date moved to Spain under Blue Card mobility',
  ],
  'es.field.movedPreviously': [
    '此前已行使过一次欧盟蓝卡流动（适用 6 个月门槛）',
    'Previously exercised Blue Card mobility once (6-month rule applies)',
  ],
  'es.field.priorPeriodsDocumented': [
    '前成员国的蓝卡/高技能居留期间证明齐备',
    'Prior Member State Blue Card / highly qualified periods documented',
  ],
  'es.field.resources': [
    '家庭固定经常经济资源（IPREM 核查）',
    'Household stable and regular financial resources (IPREM check)',
  ],
  'es.field.familySize': [
    '家庭总人数（含申请人本人）',
    'Total household size (including applicant)',
  ],
  'es.field.eligibleMonthlyIncome': [
    '可计入的家庭每月合资格总收入（EUR／月）',
    'Total eligible monthly household income (EUR/month)',
  ],
  'es.field.income': [
    '分项家庭月收入明细（未填总收入时按此汇总）',
    'Itemised monthly household income (summed if total is blank)',
  ],
  'es.field.eligibleHouseholdMember': [
    '收入属于申请人、配偶／伴侣或同住合资格直系亲属',
    'Income belongs to applicant, partner or eligible co-resident relative',
  ],
  'es.field.stable': [
    '资源具有固定、经常来源且有完税／流水证明',
    'Resources are stable, regular and documented',
  ],
  'es.field.reduction': [
    '未成年人利益减额门槛（IMV 口径）认定状态',
    'Minor-child reduced threshold (IMV basis) decision',
  ],
  'es.field.additionalAssetsUnderReview': [
    '有其他资产或第三方资源需机关个案审查',
    'Additional assets or third-party means require individual review',
  ],
  'es.field.sixMonthAverageAssets': [
    '最近 6 个月平均可用金融资产余额（EUR）',
    'Average available financial assets over the last 6 months (EUR)',
  ],
  'es.field.sufficiencyDecision': [
    '主管机关对经济资源充足性的个案结论',
    'Competent authority individual finding on resource sufficiency',
  ],
  'es.field.insurance': ['医疗保险配置', 'Health insurance cover'],
  'es.field.entitledOrAuthorized': [
    '具有西班牙公共医保资格，或私保机构获准在西班牙营业',
    'Entitled to Spanish public healthcare, or insurer is authorised in Spain',
  ],
  'es.field.equivalentCoverage': [
    '私保无免赔／共付限制且涵盖西班牙公共医疗相当风险',
    'Private policy provides comprehensive coverage equivalent to public healthcare',
  ],
  'es.field.validFrom': ['医保生效日期', 'Insurance valid from'],
  'es.field.validTo': [
    '医保到期日期（长期有效或自动续保可留空）',
    'Insurance valid until (leave blank if ongoing)',
  ],
  'es.field.proof': [
    '已备医保卡、社保登记或有效保单凭证',
    'Healthcare entitlement card or policy certificate documented',
  ],
  'es.field.otherMemberStatus': [
    '在另一欧盟成员国持有的居留身份',
    'Residence status held in the other EU Member State',
  ],
  'es.field.purpose': ['迁入西班牙的居留目的', 'Purpose of residence in Spain'],
  'es.field.holder': [
    '跨境欧盟长居主申请人资料',
    'EU long-term resident principal applicant details',
  ],
  'es.field.family': [
    '跨境欧盟长居随迁家属资料',
    'Accompanying family member details',
  ],
  'es.field.filedOn': [
    '实际递交申请日期（未递交留空，按模拟日拟递交评估）',
    'Actual filing date (leave blank for proposed filing on simulation date)',
  ],
  'es.field.beforeEntry': [
    '在入境西班牙之前递交申请',
    'Application filed before entering Spain',
  ],
  'es.field.enteredOn': [
    '入境西班牙日期（用于核对入境后 3 个月递交期）',
    'Date entered Spain (for the 3-month post-entry filing window)',
  ],
  'es.field.thirdCountryNational': [
    '申请人为非欧盟／欧洲经济区／瑞士的第三国公民',
    'Applicant is a third-country national',
  ],
  'es.field.validPassportOrTravelDocument': [
    '持有有效且完整的护照或旅行证件',
    'Holds a valid and complete passport or travel document',
  ],
  'es.field.signedEx11': [
    '已按规定填写并签署 EX-11 申请表',
    'Completed and signed form EX-11',
  ],
  'es.field.competentOffice': [
    '向主管移民局（Oficina de Extranjería）或领馆递交',
    'Submitted to the competent immigration office or consulate',
  ],
  'es.field.statusDocument': [
    '持有另一成员国签发的欧盟长期居民卡及证明文件',
    'Holds the EU long-term residence card and certificate from the other Member State',
  ],
  'es.field.noRefusalAlert': ['无拒绝入境标记', 'No refusal-of-entry alert'],
  'es.field.noReturnBar': ['无禁止返西限制', 'No return bar in force'],
  'es.field.separateWorkFeeRequired': [
    '机关要求另行缴纳工作许可费',
    'Authority requires a separate work authorisation fee',
  ],
  'es.field.separateWorkFeePaid': [
    '已缴纳另计的工作许可费并留存收据',
    'Separate work authorisation fee paid with receipt',
  ],
  'es.field.spanishEuLongTermGranted': [
    '后续已获批西班牙欧盟长期居留身份（E 路径）',
    'Subsequently granted Spanish EU long-term resident status (route E)',
  ],
  'es.field.healthCover': ['医疗保险凭证', 'Health insurance evidence'],
  'es.field.coversFamilyMember': [
    '主申请人的合规医保同时覆盖该名随迁家属',
    'Principal holder’s qualifying insurance also covers this family member',
  ],
  'es.field.nonWorking': [
    '非营利居留资金与住所（M02）',
    'Non-working financial means and accommodation (M02)',
  ],
  'es.field.dependants': [
    '一同在西生活的受扶养家属人数',
    'Number of dependent family members in Spain',
  ],
  'es.field.monthlyNonWorkIncome': [
    '每月可用非工作定期收入（EUR／月）',
    'Available monthly non-work income (EUR/month)',
  ],
  'es.field.availableCapitalEur': [
    '可随时动用的存款／资本总额（EUR）',
    'Available capital / savings (EUR)',
  ],
  'es.field.confirmedCoverageMonths': [
    '申请覆盖且须备足资金的月数',
    'Confirmed duration of stay to be covered (months)',
  ],
  'es.field.sourceAndAvailabilityDocumented': [
    '资金来源合法性及在西可支配性证明齐备',
    'Lawful source and availability of funds in Spain documented',
  ],
  'es.field.accommodationAvailable': [
    '在西班牙已有适当住所',
    'Suitable accommodation available in Spain',
  ],
  'es.field.accommodationDocumented': [
    '住所产权或租赁等证明已获主管机关认可',
    'Accommodation proof documented and accepted',
  ],
  'es.field.employment': [
    '受雇工作合同与雇主条件（M04／M05）',
    'Employment contract and employer requirements (M04/M05)',
  ],
  'es.field.minorConditionsAndConsent': [
    '满 16 未满 18 岁已满足未成年人劳动保护条件及法定监护人同意',
    'Minor working conditions and guardian consent satisfied (ages 16–17)',
  ],
  'es.field.signedContinuousContract': [
    '劳资双方已签署持续有效的工作合同',
    'Both parties signed a continuous employment contract',
  ],
  'es.field.startsWhenPermitEffective': [
    '合同约定自居留与工作许可生效起履行',
    'Contract conditioned on permit taking effect',
  ],
  'es.field.compliesWithCollectiveAgreement': [
    '劳动条件与薪资符合适用集体谈判协议（convenio colectivo）',
    'Terms and pay comply with the applicable collective agreement',
  ],
  'es.field.qualifiedForOccupation': [
    '具备岗位所需的学历、职业资格或注册要求',
    'Applicant holds the required qualifications for the occupation',
  ],
  'es.field.annualGrossSalary': [
    '合同约定的全时等效税前年薪（EUR／年）',
    'Contracted full-time equivalent annual gross salary (EUR/year)',
  ],
  'es.field.employer': [
    '雇主税务社保与付薪能力（M05）',
    'Employer tax/social security compliance and solvency (M05)',
  ],
  'es.field.taxAndSocialSecurityCurrent': [
    '雇主无欠缴税务及社会保险费记录',
    'Employer is current with tax and social security obligations',
  ],
  'es.field.projectAndPayrollSupported': [
    '雇主经营活动真实持续且具备支付薪资的财务能力',
    'Employer business activity and payroll solvency documented',
  ],
  'es.field.householdSize': [
    '自然人雇主的家庭总人数（仅自然人雇主适用）',
    'Individual employer’s household size (individual employers only)',
  ],
  'es.field.monthlyResourcesAfterGrossSalary': [
    '自然人雇主扣除雇员总工资后的每月剩余家户资金（EUR／月）',
    'Individual employer’s monthly household funds after gross salary (EUR/month)',
  ],
  'es.field.selfEmployment': [
    '自雇创业许可、资质与投资（M06）',
    'Self-employment licences, qualifications and investment (M06)',
  ],
  'es.field.businessPermits': [
    '已取得或申请开业及经营所需的行政许可与备案',
    'Required business opening and operating licences documented',
  ],
  'es.field.professionalQualifications': [
    '具备自雇行业所需的法定职业资格或公会注册',
    'Required professional qualifications or collegiate registration documented',
  ],
  'es.field.investmentAndJobsSupported': [
    '预计投资充足、经营计划可行且能创造本人自雇岗位',
    'Sufficient planned investment and viable business plan creating self-employment',
  ],
  'es.field.exemptWork': [
    '法定豁免工作许可事由（LO 4/2000 art. 41.1 / M07）',
    'Statutory work-permit exemption (LO 4/2000 art. 41.1 / M07)',
  ],
  'es.field.basis': [
    '法定豁免或居留事由类别',
    'Statutory exemption or residence basis',
  ],
  'es.field.activityAndInstitutionQualify': [
    '所从事活动及接收机构符合该豁免条款的法定范围',
    'Activity and host institution qualify under the statutory exemption',
  ],
  'es.field.formalEvidence': [
    '具备官方邀请函、委派书、任命书或主管机关证明',
    'Formal invitation, appointment or official certificate provided',
  ],
  'es.field.specificPerformanceAccepted': [
    '艺术演出豁免已核实具体天数与不构成持续雇佣关系',
    'Specific performance exemption verified within day limits and non-continuous scope',
  ],
  'es.field.grant': [
    '获批后入境、社保登记与申领 TIE（M09／F05）',
    'Post-grant entry, social security alta and TIE application (M09/F05)',
  ],
  'es.field.notifiedOn': ['批准决定送达通知日期', 'Grant notification date'],
  'es.field.inSpainWhenNotified': [
    '批准通知送达时申请人已在西班牙境内',
    'Applicant was already in Spain when notified of grant',
  ],
  'es.field.enteredAfterGrantOn': [
    '获批后入境西班牙日期',
    'Date entered Spain after grant',
  ],
  'es.field.registeredSocialSecurityOn': [
    '办理西班牙社会保险登记生效（alta）日期',
    'Social security registration (alta) date',
  ],
  'es.field.appliedForCardOn': [
    '亲自申请外国人身份证（TIE）日期',
    'Date applied in person for the TIE card',
  ],
  'es.field.permitEnd': [
    '随迁家属获批许可的到期日（超 6 个月须办 TIE）',
    'Family permit expiry date (TIE required if over 6 months)',
  ],
  'es.field.cardCategory': [
    'TIE 制卡费类别（790-012）',
    'TIE card fee category (790-012)',
  ],
  'es.field.cardFeePaidEur': [
    '已缴纳的 790-012 制卡费金额（EUR）',
    '790-012 card fee amount paid (EUR)',
  ],
  'es.field.priorFamilyUnitAndResidenceProved': [
    '已证明此前在原发证成员国作为主申请人的家庭共同体成员合法居住',
    'Proved prior residence as part of the family unit in the issuing Member State',
  ],
  'es.field.principalFiledOn': [
    '主申请人递交迁居申请的日期',
    'Date the principal holder filed the mobility application',
  ],
  'es.field.principalDecision': [
    '主申请人迁居申请的审批状态',
    'Principal holder’s mobility application decision',
  ],
  'es.field.relationship': [
    '随迁家属与主申请人的亲属关系（F02）',
    'Family relationship with the principal holder (F02)',
  ],
  'es.field.fmRelationship': [
    '与欧盟或西班牙公民主申请人的家庭关系（U02／U03）',
    'Family relationship with the EU or Spanish sponsor (U02/U03)',
  ],
  'es.field.soleGenuineUnseparatedSpouse': [
    '属于唯一、真实且未分居的合法配偶',
    'Sole, genuine and unseparated spouse',
  ],
  'es.field.previousMarriagesResolved': [
    '无前段婚姻，或前段婚姻已依法解除并确定前配偶及子女抚养权责',
    'No prior marriage, or prior marriages dissolved with support/custody settled',
  ],
  'es.field.exclusivePartnershipEffectiveInSpain': [
    '登记伴侣或稳定伴侣关系在西具有效力且无第三人伴侣关系',
    'Registered or stable partnership effective in Spain and exclusive',
  ],
  'es.field.childOfSponsorOrPartner': [
    '属于主申请人或其配偶／伴侣的亲生或收养子女',
    'Child of the principal holder or their spouse/partner',
  ],
  'es.field.adoptionRecognisedIfApplicable': [
    '非收养子女，或收养决定在西班牙具有完全法律效力',
    'Not adopted, or adoption is legally recognised in Spain',
  ],
  'es.field.custodyArrangement': [
    '未成年子女的监护权归属',
    'Custody arrangement for minor child',
  ],
  'es.field.relocationPermission': [
    '另一方父／母或监护人对迁居西班牙的同意或法院许可',
    'Other parent/custodian’s consent or court order permitting move to Spain',
  ],
  'es.field.soleCustodyAndSupportIfApplicable': [
    '单独监护且由主申请人实际承担抚养的证明已备',
    'Sole custody and actual support by the sponsor documented',
  ],
  'es.field.disabledAndUnableToProvideForSelf': [
    '成年子女因残障客观上无法维持自身生活需求',
    'Adult child is objectively unable to provide for their own needs due to disability',
  ],
  'es.field.legalRepresentationValidInSpain': [
    '由主申请人担任法定代表且代表文书在西有效',
    'Principal holder is the legal representative under an instrument valid in Spain',
  ],
  'es.field.unableToProvideForSelfDueToHealth': [
    '被代表人因健康原因客观上无法维持自身生活需求',
    'Represented person is unable to provide for their own needs due to health grounds',
  ],
  'es.field.dependentFirstDegreeAscendant': [
    '属于由主申请人或其配偶／伴侣实际赡养的一亲等直系尊亲属',
    'First-degree ascendant financially dependent on the sponsor or partner',
  ],
  'es.field.residenceInSpainNecessary': [
    '具有需要在西班牙共同生活的正当理由',
    'Justified need to reside in Spain',
  ],
  'es.field.humanitarianGroundsApproved': [
    '未满 65 岁尊亲属已获认可符合法定人道主义事由',
    'Humanitarian grounds approved for ascendant under 65',
  ],
  'es.field.previousStatus': [
    '曾持有并拟恢复的西班牙长期居留类别',
    'Previous Spanish long-term status to be recovered',
  ],
  'es.field.ground': [
    '申请恢复长居的法定事由',
    'Statutory ground for recovering long-term status',
  ],
  'es.field.lossDecision': [
    '原长期居留身份失效决定的状态',
    'Status of the extinction/loss decision on the prior status',
  ],
  'es.field.outsideSpainSince': [
    '连续离开西班牙的起始日期（上次实际离西日）',
    'Start date of uninterrupted absence from Spain',
  ],
  'es.field.derivedFromReunification': [
    '原长居身份是作为家庭团聚随迁家属派生取得的',
    'Prior long-term status was derived from family reunification',
  ],
  'es.field.returnCommitmentFrom': [
    '自愿返乡禁返承诺期开始日期',
    'Start date of the voluntary return non-return commitment',
  ],
  'es.field.visitsDuringCommitment': [
    '自愿返乡承诺期内的短期访西记录',
    'Short visits to Spain during the return commitment period',
  ],
  'es.field.enteredSpain': ['入境西班牙日期', 'Date entered Spain'],
  'es.field.leftSpain': ['离开西班牙日期', 'Date left Spain'],
  'es.field.visitsLawful': [
    '承诺期内所有访西均持合法签证且无逾期停留',
    'All visits during the commitment period were lawful without overstaying',
  ],
  'es.field.place': [
    '恢复长居申请的递交地点',
    'Place where the recovery application is filed',
  ],
  'es.field.correctOfficeAndSignedForm': [
    '已向有管辖权的移民局或领馆提交本人签署的 EX-11',
    'Signed EX-11 submitted to the competent immigration office or consulate',
  ],
  'es.field.lawfulStay': [
    '在西班牙境内递交时处于合法停留状态',
    'Lawfully staying in Spain when filing in Spain',
  ],
  'es.field.noEntryAlert': ['无拒绝入境标记', 'No refusal-of-entry alert'],
  'es.field.recognizedTravelDocument': [
    '持有西班牙承认的有效护照或旅行证件',
    'Holds a valid passport or travel document recognised by Spain',
  ],
  'es.field.passportExpires': [
    '护照到期日期（恢复长居要求余期满 1 年）',
    'Passport expiry date (recovery requires at least 1 year validity)',
  ],
  'es.field.subjectToCriminalRecordRequirement': [
    '申请人已达刑事责任年龄、须提交无犯罪记录证明',
    'Applicant is of criminal responsibility age and subject to criminal record checks',
  ],
  'es.field.clearRecordsInAllCountries': [
    '过去 5 年所有居住国的无犯罪记录证明均已备且无犯罪记录',
    'Clean criminal record certificates from all residence countries in the past 5 years',
  ],
  'es.field.publicOrderAndSecurityCleared': [
    '机关已审查刑事与警方报告并确认无公共秩序或安全威胁',
    'Authority cleared public order and security after criminal and police checks',
  ],
  'es.field.publicHealthCleared': [
    '机关已确认无构成拒绝的重大公共健康风险（R-E 适用）',
    'Authority cleared public health requirement (applicable to R-E)',
  ],
  'es.field.consularRequirementsConflict': [
    '领馆要求了条例未列明的附加材料且存在争议',
    'Consulate required additional documents not listed in the regulation',
  ],
  'es.field.regularResourcesDocumented': [
    '已提供固定且定期的经济资源证明（R-E 适用）',
    'Fixed and regular financial resources documented (applicable to R-E)',
  ],
  'es.field.resourcesAcceptedAsSufficient': [
    '主管机关已认可该资源足以维持本人与家庭生活（R-E 适用）',
    'Authority accepted resources as sufficient for applicant and family (R-E)',
  ],
  'es.field.consularVisa': [
    '领馆获批恢复后的入境签证与签证费状态',
    'Consular visa and fee status after overseas recovery grant',
  ],
  'es.field.lawfulEntry': [
    '获批恢复后合法入境西班牙的日期',
    'Date of lawful entry into Spain after recovery grant',
  ],
  'es.field.grantNotification': [
    '在西获批恢复决定的送达通知日期',
    'Date recovery grant notification was received in Spain',
  ],
  'es.field.cardApplied': [
    '恢复长居后亲自申领 TIE 的日期',
    'Date applied in person for TIE after recovery',
  ],
  'es.field.operation': [
    '长居 TIE 办理类别（首次领卡或到期换卡）',
    'Long-term TIE operation (first card or renewal)',
  ],
  'es.field.triggerDate': [
    '首次申领长居 TIE 的起算日（获批生效或入境日）',
    'Trigger date for first long-term TIE (effectiveness or entry date)',
  ],
  'es.field.expiry': [
    '现有长居 TIE 卡面到期日',
    'Current long-term TIE card expiry date',
  ],
  'es.field.applied': [
    '实际递交卡片／证明申请日期',
    'Date card or certificate application was submitted',
  ],
  'es.field.validIdAndPhoto': [
    '已备有效身份证件、申请表及符合规定的证件照',
    'Valid identity document, application form and required photographs ready',
  ],
  'es.field.cardFeePaid': [
    '已缴纳的长居 TIE 制卡费（790-012，通常 €21.87）',
    'Long-term TIE card fee paid (790-012, standard €21.87)',
  ],
  'es.field.publicWard': [
    '属于公共机构监护下的未成年人（免缴制卡费）',
    'Minor under public guardianship (exempt from card fee)',
  ],
  'es.field.nationalConditionsRetained': [
    '国内长居换卡时仍保持授权时的国内长居维持条件',
    'Conditions for retaining national long-term residence remain met at renewal',
  ],
  'es.field.validityConfirmedAtAgeBoundary': [
    '满 30 岁生日当天换卡的卡有效期（5 年或 10 年）已向机关确认',
    'Card validity duration confirmed with authority when applying on 30th birthday',
  ],
  'es.field.decision': [
    '长期居留身份维持或丧失的行政决定状态',
    'Administrative decision status on retention or loss of long-term residence',
  ],
  'es.field.otherLossGround': [
    '存在欺诈、驱逐、保护被撤、取得他国欧盟长居或特定重罪判决风险',
    'Risk of fraud, expulsion, revoked protection, other EU status or specified conviction',
  ],
  'es.field.absences': [
    '取得长居身份后的连续离境记录（返回即重新起算）',
    'Continuous absences since obtaining long-term status (returns reset the clock)',
  ],
  'es.field.area': [
    '离境区域（离开欧盟或仅离开西班牙在欧盟内）',
    'Absence area (outside the EU or outside Spain within the EU)',
  ],
  'es.field.outsideSpainPeriods': [
    '其他连续离开西班牙的期间（用于欧盟长居 6 年离西核查）',
    'Additional continuous periods outside Spain (for 6-year EU status check)',
  ],
  'es.field.formerBlueCardOrQualifyingFamily': [
    '属于原欧盟蓝卡持有人及其合资格家属（适用 24 个月离欧上限）',
    'Former EU Blue Card holder or qualifying family (24-month absence limit applies)',
  ],
  'es.field.qualifyingCooperation': [
    '离欧系受雇于官方认可的公益非政府组织从事发展合作项目',
    'Absence outside EU is for an officially recognised NGO development cooperation project',
  ],
  'es.field.shortReturnDisputed': [
    '期间仅作极短期返回、机关对是否中断连续离境存在争议',
    'Disputed short return between absences',
  ],
  'es.field.person': [
    '申请人本人身份类别',
    'Applicant’s personal status category',
  ],
  'es.field.sponsor': ['家庭所依附的主体公民身份', 'Sponsor’s citizenship'],
  'es.field.spanishFreeMovementConfirmed': [
    '西籍主体曾实际行使欧盟跨境自由流动权并返西',
    'Spanish sponsor exercised genuine EU cross-border free movement',
  ],
  'es.field.transitionalEuRegimeConfirmed': [
    '西籍主体的家属已确认适用 RD 240/2007 自由流动过渡安排',
    'Transitional application of RD 240/2007 confirmed for family of Spanish citizen',
  ],
  'es.field.accompanyingOrJoining': [
    '作为家属陪同主体或与主体在西班牙团聚共同生活',
    'Accompanying or joining the sponsor in Spain',
  ],
  'es.field.relationshipDocumented': [
    '婚姻、登记伴侣或亲属关系公证认证文书齐备',
    'Marriage, partnership or family relationship formally documented',
  ],
  'es.field.studentSponsor': [
    '主体在西班牙居留依据为学生身份',
    'Sponsor’s residence basis in Spain is as a student',
  ],
  'es.field.dependent': [
    '在经济上实际受主体扶养／赡养',
    'Financially dependent on the sponsor',
  ],
  'es.field.incapacitated': [
    '因健康或残障无独立行为／谋生能力',
    'Incapacitated or unable to support oneself due to serious health grounds',
  ],
  'es.field.previouslyCohabitedFrom': [
    '来西前在原居住国与主体共同生活的开始日期',
    'Start date of prior cohabitation with sponsor in country of provenance',
  ],
  'es.field.previouslyCohabitedUntil': [
    '来西前在原居住国与主体共同生活的结束日期',
    'End date of prior cohabitation with sponsor in country of provenance',
  ],
  'es.field.personalCareNecessary': [
    '因严重健康原因必须由主体亲自照料',
    'Personal care by the sponsor is strictly necessary on serious health grounds',
  ],
  'es.field.commonChildAndStableCohabitation': [
    '与主体育有共同子女且保持稳定共同生活',
    'Has a common child with the sponsor and stable cohabitation',
  ],
  'es.field.extendedFamilyRecognized': [
    '主管机关已个案认定扩展亲属或稳定伴侣资格',
    'Authority individually recognised extended family or durable partner status',
  ],
  'es.field.residenceFrom': [
    '在西班牙连续合法居住的起始日期',
    'Start date of continuous lawful residence in Spain',
  ],
  'es.field.jointResidenceFrom': [
    '家属与主体在西班牙共同合法居住的起始日期',
    'Start date of joint lawful residence with the sponsor in Spain',
  ],
  'es.field.history': [
    '自由流动合资格居留历史阶段（U05）',
    'Free-movement qualifying residence history periods (U05)',
  ],
  'es.field.documented': [
    '本阶段的工作、登记、资源或亲属凭证齐备',
    'Work, registration, resources or family evidence documented for this period',
  ],
  'es.field.allRiskInsurance': [
    '本阶段持有涵盖西班牙全部医疗风险的综合医保',
    'Covered by comprehensive all-risk health insurance in Spain during this period',
  ],
  'es.field.sufficientMeansAccepted': [
    '机关已确认本阶段经济资源足以维持生活且不成为社会救助负担',
    'Authority confirmed sufficient means without becoming a burden on social assistance',
  ],
  'es.field.singleHousehold': [
    '属于单人独立家户（可与个人年度 IMV 门槛直接比对）',
    'Single-person household (for direct comparison against individual annual IMV)',
  ],
  'es.field.annualMeans': [
    '本阶段折合年度可用经济资源金额（EUR／年）',
    'Annual available financial resources during this period (EUR/year)',
  ],
  'es.field.recognizedCourse': [
    '在获教育主管部门认可的教学机构注册就读或接受职业培训',
    'Enrolled at an officially recognised educational or vocational training institution',
  ],
  'es.field.resourceDeclaration': [
    '已作出学生本人及家属具备充足生活资源的正式声明',
    'Made the statutory declaration of sufficient resources for student and family',
  ],
  'es.field.employmentStarted': [
    '失业前该段雇佣工作的开始日期',
    'Start date of the employment preceding unemployment',
  ],
  'es.field.involuntaryAndRegistered': [
    '属于非自愿失业，且已在公共就业服务机构登记为求职者',
    'Involuntary unemployment registered as a jobseeker with the public employment service',
  ],
  'es.field.fixedTermUnderOneYear': [
    '原定期劳动合同期限不足 1 年且因期满结束',
    'Fixed-term employment contract of less than 1 year completed',
  ],
  'es.field.continuedWorkerStatusRecognized': [
    '主管机关已确认继续保留工作者（trabajador）身份',
    'Competent authority confirmed retention of worker status',
  ],
  'es.field.trainingRelatedOrInvoluntaryUnemployment': [
    '所参加职业培训与原工作相关，或系非自愿失业后参加培训',
    'Vocational training is related to previous employment or follows involuntary unemployment',
  ],
  'es.field.noExecutedExpulsion': [
    '居留期间未受已执行的驱逐令中断',
    'Continuity not broken by an executed expulsion decision',
  ],
  'es.field.continuityAccepted': [
    '机关已确认离境不中断自由流动连续居住',
    'Authority confirmed absences did not break free-movement continuity',
  ],
  'es.field.retainedEvent': [
    '触发家属独立保留居留权的变更事由（U06）',
    'Event triggering personal retention of residence right by family member (U06)',
  ],
  'es.field.eventDate': [
    '死亡、离婚生效或身份变更事件发生日期',
    'Effective date of death, divorce or status change event',
  ],
  'es.field.divorceProceedingsStartedOn': [
    '启动离婚或解除伴侣关系司法／法律程序的日期',
    'Date divorce or partnership dissolution proceedings were initiated',
  ],
  'es.field.eventReported': [
    '已按规定向主管机关报告婚姻／家庭状况变更',
    'Change in family status reported to the competent authority',
  ],
  'es.field.priorFamilyResidenceFrom': [
    '事件发生前作为家属在西合法共居的起始日期',
    'Start date of lawful family residence in Spain before the event',
  ],
  'es.field.continuingChildEducationAndCustody': [
    '主体死亡或离西后，由实际监护父／母陪伴已入学子女继续学业至完成',
    'Custodial parent remaining with a child enrolled in Spain until completion of studies',
  ],
  'es.field.relationshipFrom': [
    '结婚或伴侣关系正式登记的起始日期',
    'Date marriage or registered partnership began',
  ],
  'es.field.custodyOrAccessInSpain': [
    '依协议或法院裁定享有子女监护权，或法院裁定须在西班牙境内行使未成年子女探望权',
    'Awarded child custody, or court-ordered right of access to a minor child in Spain',
  ],
  'es.field.exceptionalHardshipProved': [
    '已证明属于家庭暴力受害人或存在其他特别困难情形',
    'Proved particularly difficult circumstances such as domestic violence',
  ],
  'es.field.retainedStatusAccepted': [
    '主管机关已确认家属满足独立保留居留权条件',
    'Authority confirmed personal retention of residence right',
  ],
  'es.field.earlyBasis': [
    '未满 5 年提前取得永久居留权的法定事由（RD 240/2007 art. 10.2–5）',
    'Early permanent residence acquisition basis before 5 years (art. 10.2–5)',
  ],
  'es.field.workStopped': [
    '在西班牙停止受雇／自雇工作的日期',
    'Date employment or self-employment in Spain ceased',
  ],
  'es.field.employmentFrom': [
    '在西班牙连续受雇或自雇工作的起始日期',
    'Start date of continuous employment or self-employment in Spain',
  ],
  'es.field.qualifiedWorker': [
    '停工前为合资格的受雇或自雇工作者',
    'Qualified employee or self-employed worker before cessation',
  ],
  'es.field.workerResidenceFrom': [
    '在职死亡工人本人在西班牙连续居住的起始日期',
    'Deceased worker’s start date of continuous residence in Spain',
  ],
  'es.field.workerResidenceEvidence': [
    '在职死亡工人本人的居留与出境记录（U11）',
    'Deceased worker’s own residence history and travel evidence (U11)',
  ],
  'es.field.pensionContributionsQualified': [
    '已满足领取西班牙法定退休养老金的最低缴费期要求',
    'Met minimum contribution requirements for a Spanish retirement pension',
  ],
  'es.field.pensionEligibilityDecided': [
    '社保机关已核准退休养老金领取资格',
    'Social security authority confirmed retirement pension entitlement',
  ],
  'es.field.contributionMonths': [
    `累计社保退休缴费月数（65 岁退休所需：2026 年停止工作为 ${months2026} 个月，2027 年起为 ${months2027} 个月）`,
    `Total retirement contribution months (for retirement at 65: ${months2026} if work stopped in 2026, ${months2027} from 2027)`,
  ],
  'es.field.earlyEmployeeRetirement': [
    '属于受雇员工依法提前退休（jubilación anticipada）',
    'Employee taking statutory early retirement',
  ],
  'es.field.spanishSpouseExemption': [
    '配偶／伴侣为西班牙公民，或因与该工人结婚而丧失西班牙国籍（豁免年限）',
    'Spouse/partner is a Spanish citizen or lost Spanish nationality by marrying the worker',
  ],
  'es.field.permanentIncapacity': [
    '因永久失能（incapacidad permanente）停止在西工作',
    'Ceased working in Spain due to permanent incapacity',
  ],
  'es.field.occupationalSpanishBenefit': [
    '失能系工伤或职业病所致，且有权领取由西班牙机构承担的待遇',
    'Incapacity resulted from a work accident or occupational disease, with a benefit payable by a Spanish institution',
  ],
  'es.field.workingInAnotherMemberState': [
    '已在另一欧盟成员国开始受雇或自雇工作',
    'Now working as an employee or self-employed person in another Member State',
  ],
  'es.field.retainedSpanishHome': [
    '在西班牙保留常住居所',
    'Retains residence in Spain',
  ],
  'es.field.returnsAtLeastWeekly': [
    '通常每天或至少每周返回西班牙居所一次',
    'Returns to the Spanish home daily or at least once a week',
  ],
  'es.field.coResidentWithWorker': [
    '与该名工人在西班牙共同居住',
    'Co-residing with the worker in Spain',
  ],
  'es.field.workerAcquiredEarly': [
    '该名工人已依退休、永久失能或跨境工作提前取得永久居留权',
    'The worker has already acquired early permanent residence',
  ],
  'es.field.diedDuringWorkBeforePermanent': [
    '工人在取得永久居留权之前在职去世',
    'Worker died while still working and before acquiring permanent residence',
  ],
  'es.field.occupationalDeath': [
    '工人系因工伤事故或职业病去世',
    'Worker died as a result of a work accident or occupational disease',
  ],
  'es.field.spouseLostSpanishNationalityThroughMarriage': [
    '生存配偶曾因与该名工人结婚而丧失西班牙国籍',
    'Surviving spouse lost Spanish nationality by marriage to the worker',
  ],
  'es.field.noOfficialRestriction': [
    '无基于公共秩序、公共安全或公共健康的限制决定（U12）',
    'No restriction on grounds of public policy, public security or public health (U12)',
  ],
  'es.field.acquiredOn': [
    '此前已取得自由流动永久居留权的日期',
    'Date permanent residence right was already acquired',
  ],
  'es.field.longestPostAcquisitionAbsence': [
    '取得永久权后最长的一次连续离西行程',
    'Longest continuous absence from Spain after acquiring permanent right',
  ],
  'es.field.postAcquisitionTravelComplete': [
    '取得永久权后的离西出入境记录已完整填写',
    'Post-acquisition travel records outside Spain are complete',
  ],
  'es.field.document': [
    '永久居留证明或 EX-19 家属永久居留卡申请（U13）',
    'Permanent residence certificate or EX-19 family card application (U13)',
  ],
  'es.field.validIdOrRenewal': [
    '持有有效护照／身份证，或已提交证件续期回执',
    'Holds valid passport/ID card or proof of renewal in progress',
  ],
  'es.field.entitlementDocuments': [
    '永久居留权证明材料齐备',
    'Documents proving entitlement to permanent residence ready',
  ],
  'es.field.ex19': [
    '已填写并签署 EX-19 申请表',
    'Completed and signed form EX-19',
  ],
  'es.field.photos': [
    '提交的近期白底彩色证件照张数（家属卡要求 3 张）',
    'Number of recent colour photographs submitted (family card requires 3)',
  ],
  'es.field.euDocumentFeePaid': [
    '已缴纳的证件费金额（790-012，标准 €12）',
    'Document fee amount paid (790-012, standard €12)',
  ],
  'es.field.priorCardExpiry': [
    '原欧盟家属居留卡到期日（用于核对到期前 1 个月至后 3 个月申请期）',
    'Previous EU family card expiry date (for 1m before to 3m after window)',
  ],
  'es.option.general': [
    '一般（10 年，中国公民通常适用）',
    'General (10 years)',
  ],
  'es.option.refugee': ['难民身份（5 年）', 'Refugee status (5 years)'],
  'es.option.ibero': [
    '伊比利亚美洲国家、安道尔、菲律宾、赤道几内亚、葡萄牙原始国籍或塞法迪人（2 年）',
    'Ibero-American, Andorra, Philippines, Equatorial Guinea, Portugal by origin or Sephardic (2 years)',
  ],
  'es.option.marriage': [
    '与西班牙公民结婚满 1 年且未分居（1 年）',
    'Married to a Spanish citizen for 1 year and not separated (1 year)',
  ],
  'es.option.one-year': [
    '其他 1 年居留情形（出生、错过选择权、监护、遗属、西籍尊亲后代）',
    'Other 1-year grounds (birth in Spain, missed option, guardianship, widowhood, descent)',
  ],
  'es.option.self': [
    '本人独立签署（已成年或已解放）',
    'Signed by applicant alone (adult or emancipated)',
  ],
  'es.option.assisted': [
    '满 14 岁未成年人本人在法定代表协助下签署',
    'Signed by minor aged 14+ assisted by legal representative',
  ],
  'es.option.representative': [
    '未满 14 岁由法定代表代为签署',
    'Signed by legal representative (minor under 14)',
  ],
  'es.option.authorised-agent': [
    '由获有效授权的代理人代交签署',
    'Signed by an authorised agent / representative',
  ],
  'es.option.birth': ['在西班牙领土出生', 'Born in Spanish territory'],
  'es.option.missed-option': [
    '具备国籍选择权但未在法定期限内行使',
    'Did not timely exercise the right to opt for Spanish nationality',
  ],
  'es.option.guardianship': [
    '曾连续两年受西班牙公民或机构法定监护／安置',
    'Under Spanish guardianship or foster care for 2 consecutive years',
  ],
  'es.option.widowed': [
    '西班牙公民的生存配偶且去世时未分居',
    'Widow or widower of a Spanish citizen, not separated at death',
  ],
  'es.option.descent': [
    '出生在西班牙境外，父／母或祖父母原籍为西班牙人',
    'Born outside Spain to a parent or grandparent originally Spanish',
  ],
  'es.option.recognised-in-spain': [
    '已在西班牙正式获批难民身份',
    'Refugee status formally recognised in Spain',
  ],
  'es.option.foreign-recognition-under-review': [
    '他国承认的难民身份（待机关审查能否适用 5 年期）',
    'Foreign refugee recognition under review',
  ],
  'es.option.asylum-applicant': [
    '庇护申请尚在审理中',
    'Asylum application still pending',
  ],
  'es.option.subsidiary-protection': [
    '辅助保护身份（protección subsidiaria）',
    'Subsidiary protection status',
  ],
  'es.option.stateless': ['无国籍人身份（apátrida）', 'Stateless status'],
  'es.option.none': ['无／不适用', 'None / not applicable'],
  'es.option.ibero-american': [
    '伊比利亚美洲国家（含波多黎各）',
    'Ibero-American country (including Puerto Rico)',
  ],
  'es.option.andorra': ['安道尔', 'Andorra'],
  'es.option.philippines': ['菲律宾', 'Philippines'],
  'es.option.equatorial-guinea': ['赤道几内亚', 'Equatorial Guinea'],
  'es.option.portugal': ['葡萄牙', 'Portugal'],
  'es.option.other': ['其他国家／类别', 'Other country / category'],
  'es.option.authority-review': [
    '双重或变更国籍等需机关个案认定',
    'Dual or changed nationality requiring authority review',
  ],
  'es.option.french': [
    '法国（适用 2022 年西法双边国籍协定）',
    'France (covered by the 2022 Franco-Spanish convention)',
  ],
  'es.option.spanish-sephardic': ['塞法迪犹太后裔', 'Sephardic origin'],
  'es.option.ordinary': [
    '普通选择权（满 20 岁届满）',
    'Ordinary option (expires at age 20)',
  ],
  'es.option.ordinary-absence': [
    '普通离境（不主张例外事由）',
    'Ordinary absence (no exception claimed)',
  ],
  'es.option.never-expires': [
    '无届满期限的选择权（不可转入错失选择权一年入籍）',
    'Option without expiry limit (cannot use missed-option route)',
  ],
  'es.option.late-emancipation': [
    '满 18 岁后始脱离亲权解放（解放后 2 年届满）',
    'Emancipated at or after 18 (expires 2 years after emancipation)',
  ],
  'es.option.support-ended': [
    '停止残疾支持措施后行使（停止后 2 年届满）',
    'After cessation of capacity support measures (expires 2 years later)',
  ],
  'es.option.official-expiry': [
    '按官方文书载明的最后行使日次日起算',
    'Based on official last exercise date',
  ],
  'es.option.parent': ['父或母具有原始西班牙国籍', 'Parent originally Spanish'],
  'es.option.grandparent': [
    '祖父／祖母／外祖父／外祖母具有原始西班牙国籍',
    'Grandparent originally Spanish',
  ],
  'es.option.dele': [
    '持有塞万提斯学院 DELE 证书',
    'Holds an Instituto Cervantes DELE diploma',
  ],
  'es.option.registered-official-equivalent': [
    '已登记可核验的官方语言学校（EOI）或法定等效证书',
    'Registered verifiable EOI or statutory equivalent certificate',
  ],
  'es.option.equivalence-pending': [
    '语言等效证明尚待核验',
    'Language equivalence verification pending',
  ],
  'es.option.A1': ['A1', 'A1'],
  'es.option.A2': ['A2（法定最低要求）', 'A2 (statutory minimum)'],
  'es.option.B1': ['B1', 'B1'],
  'es.option.B2': ['B2', 'B2'],
  'es.option.C1': ['C1', 'C1'],
  'es.option.C2': ['C2', 'C2'],
  'es.option.AR': ['阿根廷 (AR)', 'Argentina (AR)'],
  'es.option.BO': ['玻利维亚 (BO)', 'Bolivia (BO)'],
  'es.option.CL': ['智利 (CL)', 'Chile (CL)'],
  'es.option.CO': ['哥伦比亚 (CO)', 'Colombia (CO)'],
  'es.option.CR': ['哥斯达黎加 (CR)', 'Costa Rica (CR)'],
  'es.option.CU': ['古巴 (CU)', 'Cuba (CU)'],
  'es.option.EC': ['厄瓜多尔 (EC)', 'Ecuador (EC)'],
  'es.option.SV': ['萨尔瓦多 (SV)', 'El Salvador (SV)'],
  'es.option.GT': ['危地马拉 (GT)', 'Guatemala (GT)'],
  'es.option.GQ': ['赤道几内亚 (GQ)', 'Equatorial Guinea (GQ)'],
  'es.option.HN': ['洪都拉斯 (HN)', 'Honduras (HN)'],
  'es.option.MX': ['墨西哥 (MX)', 'Mexico (MX)'],
  'es.option.NI': ['尼加拉瓜 (NI)', 'Nicaragua (NI)'],
  'es.option.PA': ['巴拿马 (PA)', 'Panama (PA)'],
  'es.option.PY': ['巴拉圭 (PY)', 'Paraguay (PY)'],
  'es.option.PE': ['秘鲁 (PE)', 'Peru (PE)'],
  'es.option.PR': ['波多黎各 (PR)', 'Puerto Rico (PR)'],
  'es.option.DO': ['多米尼加共和国 (DO)', 'Dominican Republic (DO)'],
  'es.option.UY': ['乌拉圭 (UY)', 'Uruguay (UY)'],
  'es.option.VE': ['委内瑞拉 (VE)', 'Venezuela (VE)'],
  'es.option.OTHER': [
    '其他国家（不属免试西语国家）',
    'Other country (not exempt)',
  ],
  'es.option.exam-abroad': ['西班牙境外考点', 'Exam centre outside Spain'],
  'es.option.ES': ['西班牙 (ES)', 'Spain (ES)'],
  'es.option.spanish-eso-diploma': [
    '持有西班牙义务中学教育（ESO）或更高官方学历免试',
    'Exempt with Spanish ESO or higher official diploma',
  ],
  'es.option.full-dispensation': [
    '司法部已批准全部免试（dispensa total）',
    'Full exam dispensation granted by Ministry of Justice',
  ],
  'es.option.judicial-exemption-confirmed': [
    '已确认获准司法／裁量免试',
    'Confirmed judicial or administrative exam exemption',
  ],
  'es.option.adapted-exams': [
    '获批调整考试形式（仍须通过调整后的考试）',
    'Approved adapted exam format (passing score still required)',
  ],
  'es.option.denied': ['免试申请已被驳回', 'Dispensation request denied'],
  'es.option.pending': ['待决／审理中', 'Pending decision'],
  'es.option.retirement': [
    '退休（西班牙缴费型退休金）',
    'Retirement (Spanish contributory pension)',
  ],
  'es.option.early-retirement': [
    '退休（自由流动提前取得）',
    'Retirement (early free-movement acquisition)',
  ],
  'es.option.disability': [
    '失能（西班牙绝对永久／重大失能待遇）',
    'Disability (Spanish absolute permanent or severe disability pension)',
  ],
  'es.option.spanish-birth': [
    '在西出生且成年时连续合法居留满 3 年',
    'Born in Spain and resident for 3 continuous years on reaching majority',
  ],
  'es.option.former-spaniard': [
    '原籍曾为西班牙人后丧失西班牙国籍',
    'Originally Spanish and subsequently lost Spanish nationality',
  ],
  'es.option.public-care': [
    '成年时受西班牙公共机构连续监护',
    'Under continuous guardianship of a Spanish public entity up to majority',
  ],
  'es.option.protection': [
    '在西获承认的难民、辅助保护或无国籍人',
    'Recognised refugee, subsidiary protection or stateless person in Spain',
  ],
  'es.option.contribution': [
    '对西班牙有显著贡献并获部长决定认可',
    'Recognised outstanding contribution to Spain',
  ],
  'es.option.spanish-contributory-absolute-or-severe': [
    '西班牙社保缴费型绝对永久失能或重大失能养老金',
    'Spanish contributory absolute permanent or severe disability pension',
  ],
  'es.option.analogous-spanish': [
    '在西取得的足以维生且终身不可资本化的同类失能给付',
    'Analogous lifelong non-capitalisable Spanish disability benefit',
  ],
  'es.option.granted': ['已获批准／认可', 'Granted / approved'],
  'es.option.refused': ['已被拒绝', 'Refused'],
  'es.option.proposed': [
    '已由公共机关提议、尚待决定',
    'Proposed by public authority, decision pending',
  ],
  'es.option.clear': [
    '审查通过，无治安、安全或健康阻碍',
    'Cleared with no public-order, security or health obstacle',
  ],
  'es.option.threat': [
    '认定存在公共秩序、安全或公共健康阻碍',
    'Refused on public-order, security or public-health grounds',
  ],
  'es.option.spain': ['西班牙境内', 'In Spain'],
  'es.option.other-eu': ['另一欧盟成员国', 'Another EU Member State'],
  'es.option.residence': [
    '普通合法居留许可',
    'Ordinary legal residence permit',
  ],
  'es.option.study': [
    '学习停留（折半计入欧盟长居）',
    'Study stay (50% credit for EU long-term)',
  ],
  'es.option.volunteering': [
    '志愿服务停留（折半计入欧盟长居）',
    'Volunteering stay (50% credit for EU long-term)',
  ],
  'es.option.training': [
    '培训停留或职业培训',
    'Training stay or vocational training',
  ],
  'es.option.blue-card': [
    '欧盟蓝卡（Tarjeta Azul-UE）',
    'EU Blue Card (Tarjeta Azul-UE)',
  ],
  'es.option.highly-qualified': [
    '高技能专业人员居留',
    'Highly qualified professional residence',
  ],
  'es.option.research': ['研究人员居留', 'Researcher residence'],
  'es.option.asylum-wait': [
    '已获保护的西班牙国际保护申请等待期',
    'Spanish international protection application waiting period',
  ],
  'es.option.temporary-only': [
    '仅限临时居留（不计入长居）',
    'Temporary-only stay (excluded from long-term residence)',
  ],
  'es.option.temporary-protection': [
    '乌克兰临时保护（Decisión 2022/382）',
    'Ukraine temporary protection (Decision 2022/382)',
  ],
  'es.option.unclassified': [
    '未分类许可（需核实性质）',
    'Unclassified permission (requires verification)',
  ],
  'es.option.work': ['因工作原因离境', 'Work-related absence'],
  'es.option.force-majeure': ['不可抗力离境', 'Force majeure absence'],
  'es.option.cooperation': [
    '发展合作公益项目离境',
    'Development cooperation project absence',
  ],
  'es.option.gross-pay': [
    '受雇税前工资（含分摊双薪）',
    'Gross employment pay (including pro-rata extra pay)',
  ],
  'es.option.net-business': [
    '自雇或经营活动净收入',
    'Net business or self-employment income',
  ],
  'es.option.taxable-capital-gain': ['计税资本收益', 'Taxable capital gains'],
  'es.option.gross-pension': [
    '税前退休金或定期养老给付',
    'Gross pension or periodic benefit',
  ],
  'es.option.maintenance-for-person-joining': [
    '为随迁家属提供的合规赡养／抚养费',
    'Eligible maintenance for the family member joining',
  ],
  'es.option.study-or-housing-aid': [
    '教育或住房专项补助（不计入）',
    'Study or housing aid (excluded)',
  ],
  'es.option.other-maintenance': [
    '非家庭共同体的其他扶养给付（不计入）',
    'Other ineligible maintenance (excluded)',
  ],
  'es.option.social-assistance': [
    '非缴费型社会救助补贴（不计入）',
    'Non-contributory social assistance (excluded)',
  ],
  'es.option.accepted': [
    '机关已认定资源充足',
    'Accepted as sufficient by authority',
  ],
  'es.option.public': [
    '西班牙公共医疗保险（Sistema Nacional de Salud）',
    'Spanish public healthcare (Sistema Nacional de Salud)',
  ],
  'es.option.private': [
    '获准在西承保的私人综合医疗保险',
    'Authorised comprehensive private health insurance',
  ],
  'es.option.eu-long-term': [
    '另一成员国有效的欧盟长期居民身份（Residente de larga duración-UE）',
    'Valid EU long-term resident status in another Member State',
  ],
  'es.option.national-only': [
    '仅持另一成员国的国内永居（不含欧盟长居效力）',
    'National permanent residence only in another Member State',
  ],
  'es.option.unconfirmed': ['尚未确认', 'Unconfirmed'],
  'es.option.non-working': [
    '非营利居住（不从事工作）',
    'Non-working residence',
  ],
  'es.option.employment': [
    '受雇工作（cuenta ajena）',
    'Employment (cuenta ajena)',
  ],
  'es.option.self-employment': [
    '自雇创业（cuenta propia）',
    'Self-employment (cuenta propia)',
  ],
  'es.option.exempt-work': [
    '法定豁免工作许可（LO 4/2000 art. 41.1）',
    'Statutory work-permit exemption (LO 4/2000 art. 41.1)',
  ],
  'es.option.individual': ['自然人／个体雇主', 'Individual employer'],
  'es.option.company': ['法人／企业雇主', 'Company / corporate employer'],
  'es.option.public-research': [
    '公共科研机构或官方支持项目的技术人员／科学家',
    'Technician or scientist invited by public research body',
  ],
  'es.option.university': [
    '西班牙大学受聘任教或研究的外国教授／学者',
    'Lecturer or researcher invited or hired by a Spanish university',
  ],
  'es.option.cultural-institution': [
    '外国公立文化或教育机构驻西人员',
    'Staff of foreign public cultural or educational institution in Spain',
  ],
  'es.option.intergovernmental-cooperation': [
    '政府间合作协议派驻的公务或技术人员',
    'Civilian or military official under intergovernmental cooperation agreement',
  ],
  'es.option.correspondent': [
    '经正式认可的外国媒体常驻记者',
    'Duly accredited foreign media correspondent',
  ],
  'es.option.scientific-mission': [
    '获准在西开展国际科学考察团的成员',
    'Member of an authorised international scientific mission',
  ],
  'es.option.religious': [
    '依法登记教会的神职人员或宗教修会成员',
    'Minister of religion or member of a registered religious order',
  ],
  'es.option.international-organisation-representative': [
    '国际组织或工会代表机构法定代表成员',
    'Representative of an international organisation or trade union body',
  ],
  'es.option.eu-posting': [
    '欧盟跨国服务派遣人员',
    'Worker posted under EU cross-border provision of services',
  ],
  'es.option.specific-performance': [
    '短期非持续性的特定艺术演出人员',
    'Artist for specific non-continuous performances',
  ],
  'es.option.cleared': ['审查通过', 'Cleared'],
  'es.option.adverse': ['审查未通过（存在不利记录）', 'Adverse finding'],
  'es.option.initial-temporary': [
    '首张临时居留卡（€16.08）',
    'Initial temporary residence card (€16.08)',
  ],
  'es.option.renewed-temporary': [
    '续期临时居留卡（€19.30）',
    'Renewed temporary residence card (€19.30)',
  ],
  'es.option.public-ward': [
    '公共监护未成年人卡（€0）',
    'Public ward minor card (€0)',
  ],
  'es.option.spouse': ['配偶', 'Spouse'],
  'es.option.partner': ['登记伴侣或稳定伴侣', 'Registered or stable partner'],
  'es.option.child': [
    '主申请人或配偶／伴侣的子女',
    'Child of sponsor or spouse/partner',
  ],
  'es.option.represented': [
    '由主申请人担任法定代表的未成年人或失能人士',
    'Person legally represented by the sponsor',
  ],
  'es.option.ascendant': [
    '主申请人或配偶／伴侣的一亲等直系尊亲属（父母）',
    'First-degree ascendant (parent) of sponsor or partner',
  ],
  'es.option.fm-ascendant': [
    '受扶养的直系尊亲属',
    'Dependent direct ascendant',
  ],
  'es.option.child-of-both': ['双方共同子女', 'Child of both partners'],
  'es.option.sole': [
    '由一方单独监护（patria potestad exclusiva）',
    'Sole custody of one parent',
  ],
  'es.option.shared': ['双方共同监护（custodia compartida）', 'Shared custody'],
  'es.option.consent': [
    '已获另一方父／母或监护人的书面迁居同意',
    'Consent to relocate from the other parent or custodian',
  ],
  'es.option.court-order': [
    '已获准许迁居西班牙的法院裁定',
    'Court order authorising relocation to Spain',
  ],
  'es.option.not-granted': [
    '尚未取得另一方同意或法院许可',
    'Permission not granted',
  ],
  'es.option.national': [
    '西班牙国内长期居留（Larga duración nacional）',
    'Spanish national long-term residence',
  ],
  'es.option.eu': [
    '西班牙欧盟长期居留（Larga duración-UE）',
    'Spanish EU long-term residence',
  ],
  'es.option.neither': [
    '未曾持有上述两种长期居留身份',
    'Held neither long-term status',
  ],
  'es.option.outside-eu': [
    '连续离开欧盟领土满 12 个月（或原蓝卡 24 个月）',
    'Continuous absence from the EU for 12 months (or 24m for former Blue Card)',
  ],
  'es.option.another-eu-status': [
    '在另一欧盟成员国取得了欧盟长期居民身份',
    'Acquired EU long-term resident status in another Member State',
  ],
  'es.option.outside-spain': [
    '欧盟长居持有人连续离开西班牙满 6 年',
    'EU long-term resident absent from Spain for 6 consecutive years',
  ],
  'es.option.left-eu': ['离开欧盟', 'Outside the EU'],
  'es.option.left-spain': [
    '离开西班牙，仍在欧盟内',
    'Outside Spain, still in the EU',
  ],
  'es.option.voluntary-return': [
    '已完成自愿返乡计划的 3 年不返西承诺期',
    'Completed the 3-year voluntary return non-return commitment',
  ],
  'es.option.expired-card': [
    '仅 TIE 实体卡片过期（身份未失效，应办换卡而非恢复）',
    'TIE card expired only (status not lost; renew card instead of recovery)',
  ],
  'es.option.confirmed': [
    '原长居身份已确认失效（或与恢复同办）',
    'Extinction of prior status confirmed (or decided together with recovery)',
  ],
  'es.option.retained': [
    '原长居身份仍有效保留（无需申请恢复）',
    'Prior status still retained (recovery not applicable)',
  ],
  'es.option.consulate': [
    '驻外西班牙外交使领馆',
    'Spanish diplomatic mission or consulate abroad',
  ],
  'es.option.issued-and-paid': [
    '已获发领馆签证并缴清签证费',
    'Consular visa issued and fee paid',
  ],
  'es.option.confirmed-exempt': [
    '已确认符合免办签证入境情形',
    'Confirmed exempt from consular visa',
  ],
  'es.option.first': [
    '首次申领长居 TIE 卡',
    'First long-term TIE card application',
  ],
  'es.option.renew': ['到期换发长居 TIE 卡', 'Long-term TIE card renewal'],
  'es.option.lost': [
    '机关已作出长居身份失效决定',
    'Authority decided long-term status is lost',
  ],
  'es.option.held': [
    '机关已确认继续保留长居身份',
    'Authority confirmed long-term status is retained',
  ],
  'es.option.eu-eea-swiss': [
    '欧盟、欧洲经济区（冰岛／列支敦士登／挪威）或瑞士公民',
    'EU, EEA (Iceland, Liechtenstein, Norway) or Swiss citizen',
  ],
  'es.option.third-country-family': [
    '欧盟／欧洲经济区／瑞士公民（或合资格西籍公民）的第三国家属',
    'Third-country family member of an EU/EEA/Swiss (or covered Spanish) citizen',
  ],
  'es.option.spanish': ['西班牙公民', 'Spanish citizen'],
  'es.option.registered-partner': [
    '在公共登记处正式登记的伴侣（pareja registrada）',
    'Partner registered in a public registry',
  ],
  'es.option.descendant': [
    '直系卑亲属（子女，未满 21 岁或受扶养／失能）',
    'Direct descendant (child under 21 or dependent/incapacitated)',
  ],
  'es.option.extended-relative': [
    '其他扩展亲属（RD 240/2007 art. 2 bis）',
    'Extended family member (RD 240/2007 art. 2 bis)',
  ],
  'es.option.durable-partner': [
    '未登记但有充分证明的稳定伴侣（pareja estable）',
    'Unregistered durable partner (pareja estable)',
  ],
  'es.option.resources': [
    '具备充足经济资源与综合医疗保险的自给居住',
    'Self-sufficient with resources and comprehensive health insurance',
  ],
  'es.option.student': [
    '学生（含注册、资源声明与综合医保）',
    'Student (enrolled with resource declaration and comprehensive insurance)',
  ],
  'es.option.temporary-incapacity': [
    '因疾病或事故暂时丧失工作能力期间',
    'Temporary incapacity for work due to illness or accident',
  ],
  'es.option.unemployed': [
    '非自愿失业并登记求职（保留工作者身份）',
    'Involuntary unemployment registered as jobseeker (retained worker)',
  ],
  'es.option.qualifying-family': [
    '作为符合条件的自由流动家庭成员居住',
    'Residence as a qualifying free-movement family member',
  ],
  'es.option.military': [
    '履行兵役义务离境（不限时长）',
    'Absence for military service',
  ],
  'es.option.important': [
    '因怀孕分娩、重病、学习培训或外派等重要原因离境（单次最多 12 个月）',
    'Important absence (pregnancy, serious illness, study, posting; once up to 12 months)',
  ],
  'es.option.cooperation-or-eu-study': [
    '发展合作或欧盟交换学习（待核是否算重要事由）',
    'Development cooperation or EU study exchange',
  ],
  'es.option.sponsor-death': ['主申请人去世', 'Death of the sponsor'],
  'es.option.child-in-education': [
    '主申请人去世或离西，监护父母陪伴已入学子女完成学业',
    'Sponsor died or left Spain while child continues enrolled education',
  ],
  'es.option.divorce': [
    '婚姻宣告无效、离婚或登记伴侣关系解除',
    'Marriage annulment, divorce or dissolution of registered partnership',
  ],
  'es.option.incapacity': [
    '因永久失能停止在西班牙工作',
    'Ceased working in Spain due to permanent incapacity',
  ],
  'es.option.cross-border': [
    '在西工作居住满 3 年后转赴另一成员国工作并每周返西',
    'Cross-border worker in another Member State returning at least weekly',
  ],
  'es.option.worker-family': [
    '与已依退休／失能／跨境提前取得永久权的工人共同居住的家属',
    'Co-resident family member of a worker who acquired early permanent residence',
  ],
  'es.option.death-at-work': [
    '工人在取得永久权前在职去世，与其共同居住的家属',
    'Co-resident family member of a worker who died in active service',
  ],
} as const;

type Key = keyof typeof messages;
const pick = (index: 0 | 1) =>
  Object.fromEntries(
    Object.entries(messages).map(([key, value]) => [key, value[index]]),
  ) as { [K in Key]: (typeof messages)[K][typeof index] };

export const esFormZh = pick(0);
export const esFormEn: Record<Key, string> = pick(1);
