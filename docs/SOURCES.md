# 来源登记表（Sources Register）

每周来源核对（每周一 06:00 UTC，也可手动触发）在私有快照库的 GitHub Actions **Check sources** 工作流中运行；自任务 122-A 起公开仓库不再有该工作流。
比较分两层：原始字节完全一致为 `unchanged`（只差换行符也不算）；字节不同时，HTML、data.oireachtas.ie 的 XML 与 Hansard、书面问答、GOV.UK Content API 的 JSON 再比较读者看到的文字（HTML 为整个文档从头到尾的文字，只分表格单元格，站点导航与页脚也算，只略过版权声明的年份和登记的站点级动态部分（日期、时间、计数、轮换的横幅或菜单等）；immi.homeaffairs.gov.au 藏在隐藏字段 JSON 里的正文也取出来比较；XML 只比文字节点），文字不同为 `changed`，文字相同为 `markup-only`（文字没变、标记有变化，可能包含结构性改动，按站点抽查）；其他来源（PDF、其他 XML、纯文本、其他 JSON）只按字节比较，只有 `unchanged`／`changed`。登记固定版本的法规另按下面「法规版本核对」去官方查有没有新版本。运行失败（红灯，退出码 1）有五种情况：有 `changed`；法规有新版本或取不到版本值（`new law version`）；登记表与快照不一致（`register mismatch`，包括登记的 SHA-256 缺失或格式错误）；仓库根没有 `policy-sources/`；没有任何一条来源完成联网比较（断网、被整体拦截或没有可联网核对的来源）。`markup-only` 与抓取失败（`fetch failed`）都按站点汇总为告警，不让运行失败；抓取失败中"地址失效"一组（404／410、PDF 地址返回的不是 PDF）需要人工重新登记地址；状态列标了 `dynamic（理由）` 的来源无法自动核对，只做本地一致性检查。各类别的含义、怎样标注无法自动核对、确认变化后怎样更新快照与登记，见 [docs/versioning.md §2–§3](versioning.md#2-触发与发现)。

> 规则引擎里每条规则都必须引用本表中的一个 `SRC-` 编号 + 页码/段落。
> 快照库不公开：自任务 122-A 起快照不随本仓库分发，各来源的官方 URL 与 SHA-256 仍登记在本表；本机需要时把快照库克隆到仓库根的 `policy-sources/`（已被忽略），各行的 `policy-sources/<文件名>` 即对应路径。
> 状态：`archived` = 快照已存入私有快照库（文件名见各行）；`todo` = 只有 URL 或线索，待抓取与登记；`verify` = 只有二手来源，待对照原文。状态列另可加 `dynamic（理由）`：每周核对不联网比较该行（或括号里列出的快照），只检查快照文件与 SHA-256。
> 权威等级：LAW（Immigration Rules / Statement of Changes / legislation）> GUIDANCE（Home Office 指引）> POLICY（命令文件、咨询回应）> PARLIAMENT（Hansard）> SECONDARY（律所、媒体，只能用于交叉验证）。
>
> 定位约定（任务 0.3，2026-11-04）：
> - PDF 的 `p<N>` 一律指 **PDF 物理页序**（封面为 p1，与 `pdftotext -f N -l N` 一致），不是页脚印刷页码；各文件的换算关系写在下方"登记备注"。
> - Immigration Rules 用段落号（如 `SW 24.3`）；gov.uk 无编号的 guidance 用小节标题及其 HTML 锚点；Hansard 用卷号 + 栏号（col）+ contribution 锚点。
> - 快照文件名 `YYYY-MM-DD-<slug>.<ext>`：日期取文件的发布日或版本日（Rules 各 Appendix 取 gov.uk `public_updated_at`）；无固定版本日的动态页面取抓取日。
> - Rules 各 Appendix 的"版本日"取该页 gov.uk 变更记录的最近一条（同时记录对应 Statement of Changes 编号）；页面头部的 "Updated" 日期是整个 Immigration Rules 手册的更新日，不代表该 Appendix 本身有改动。

## 一级来源

| ID | 等级 | 标题 | URL | 发布日 | 抓取日 | 本地快照 | 状态 |
|---|---|---|---|---|---|---|---|
| SRC-001 | POLICY | A Fairer Pathway to Settlement: Government Response to the Consultation (CP 1707, 62 页) | https://assets.publishing.service.gov.uk/media/6ae90b0e5b14ba0182a272a4/A_Fairer_Pathway_to_Settlement_-_Government_response_to_the_consultation.pdf | PDF 2026-11-02；HTML 2026-11-12 | PDF 2026-11-04；HTML／集合页 2026-11-15 | `policy-sources/2026-11-02-cp1707-a-fairer-pathway-to-settlement-government-response.pdf`（sha256 `f2ce80103dd331cce70a1e2043ba58d4f791b9650ce1a3ed17a219f7d5f3253c`）；`policy-sources/2026-11-12-cp1707-government-response-accessible.html`（sha256 `157ab17a4bd56aafd66af6d8a68c85363f457f9cd2dfd677c8bdf3b249e76e7b`）；`policy-sources/2026-11-12-earned-settlement-consultation.html`（sha256 `7734758c3fe3229b1755b058fa4f6e5cb8bbe87d1a8f025adf53f05d53ab594b`） | archived |
| SRC-002 | PARLIAMENT | HC Deb 2 November 2026 vol 792 cols 583 起，"Immigration: Earned Settlement"（内政大臣口头陈述及问答）；时间表句在 col 593 | https://hansard.parliament.uk/Commons/2026-11-02/debates/09F388D2-539E-4B0A-ABE2-D3195B14AF0E/ImmigrationEarnedSettlement | 2026-11-02 | 2026-11-04 | `policy-sources/2026-11-02-hansard-commons-immigration-earned-settlement.json`（sha256 `01a9899bc8013613a240080450710f87b9451187794d77f62ba34bc3fcb18d23`） | archived |
| SRC-003 | PARLIAMENT | HL Deb 2 November 2026 vol 860 cols 1415 起，"Immigration: Earned Settlement"（Lord Collins of Highbury 复述陈述及问答）；时间表句在 cols 1423–1424 | https://hansard.parliament.uk/Lords/2026-11-02/debates/5D3D04DB-0971-4B22-B841-6414AAFAA8C9/ImmigrationEarnedSettlement | 2026-11-02 | 2026-11-04 | `policy-sources/2026-11-02-hansard-lords-immigration-earned-settlement.json`（sha256 `c517d2c8fd6530262cbaf7d02d3d78694aeb7bc8ec4a9a51df3431d149f016e0`） | archived |
| SRC-004 | LAW | Immigration Rules: Appendix Skilled Worker（版本 2026-10-08，HC 584；£41,700 + going rate 见 SW 4.2 Option A、SW 8.1；CoS 签发日与开工日的期限见 SW 1.2(d)、SW 5.1(c)；settlement 见 SW 21.1–SW 24.4；dependent partner / child settlement 见 SW 37.1–SW 46.2） | https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-skilled-worker | 2026-10-08 | 2026-12-01 | `policy-sources/2026-10-08-uk-immigration-rules-appendix-skilled-worker.html`（sha256 `84d67488c4cc041b3b3ee53f47c4f01d8f783724f027268f7a6bbebee3f10962`） | archived |
| SRC-005 | LAW | Immigration Rules: Appendix Long Residence（版本 2026-10-08，HC 584；settlement 合格期 LR 11.1–11.2，B2 自 2027-03-26 见 LR 13.1） | https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-long-residence | 2026-10-08 | 2026-12-01 | `policy-sources/2026-10-08-uk-immigration-rules-appendix-long-residence.html`（sha256 `8a14717930b59ab4fc926067ef121f5b463ba9398a227cd96912ed4b5e4f83f1`） | archived |
| SRC-006 | GUIDANCE | Public funds（Home Office guidance，HTML 版；SRC-001 p18 注 6 指向此页） | https://www.gov.uk/government/publications/public-funds--2/public-funds | 2025-04-09 | 2026-11-04 | `policy-sources/2025-04-09-public-funds-guidance.html`（sha256 `30d3fe6a60d2e2aa84503944d0bd1b2cb06dcf30ec7577027bbf46455b295d55`） | archived |
| SRC-007 | LAW | Statement of Changes in Immigration Rules HC 1691（2026-03-05 提交议会）及其 Explanatory Memorandum：**已证实** 2027-03-26 起多条路线 settlement 英语要求升至 B2（Skilled Worker 见 APP SW5 插入的 SW 22A.1；EM 5.60–5.62） | https://www.gov.uk/government/publications/statement-of-changes-to-the-immigration-rules-hc-1619-5-march-2026 （正文 PDF：https://assets.publishing.service.gov.uk/media/69a9a1f58fd807b03bbe92e5/E03553349_-_HC_1691_-_Immigration_Rules_Changes__Web_Accessible_.pdf ；EM PDF：https://assets.publishing.service.gov.uk/media/69a9a2b8ac93547152b9b1eb/E03553349_-__HC_1691__-_EXPLANATORY_MEMORANDUM__Web_Accessible_.pdf ） | 2026-03-05 | 2026-11-04 | `policy-sources/2026-03-05-hc1691-statement-of-changes-immigration-rules.pdf`（sha256 `6192eb13f84577806c1c4766a45014704cf24a1deef859a66c2eb766c13083cb`）；`policy-sources/2026-03-05-hc1691-explanatory-memorandum.pdf`（sha256 `d4046133ae0f8ce429b20b9e3e81cac5688f6dd2e2474ca6f062ecc7e7271503`） | archived |
| SRC-008 | LAW | Immigration Rules: Appendix Continuous Residence（版本 2025-11-11，HC 1333；180 天缺席规则 CR 3.1，连续居住中断 CR 4.1） | https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-continuous-residence | 2025-11-11 | 2026-12-01 | `policy-sources/2025-11-11-uk-immigration-rules-appendix-continuous-residence.html`（sha256 `0dcc98734a0d0c75783f5a23f37e3965dbd793d00cf1b9f1cbe88edd2150aef3`） | archived（任务 0.3 时其余 Appendix 未登记；后续 Settlement Family Life / Global Talent / UK Ancestry / Innovator Founder / Graduate 分见 SRC-022 / 021 / 026 / 027 / 034） |
| SRC-009 | GUIDANCE | IAA registration explained（Immigration Advice Authority；§1.1 immigration advice / services 的法定定义，§1.3 未经资格提供属犯罪） | https://www.gov.uk/government/publications/iaa-adviser-registration-explained/iaa-adviser-registration-explained | 2026-10-05 | 2026-11-04 | `policy-sources/2026-10-05-iaa-registration-explained.html`（sha256 `980725d32782c7c4ab04ceb65b2a924736a57cbd23fbb45f0413817c0d8e6fa7`） | archived |
| SRC-010 | REFERENCE | GOV.UK Content API 文档：首页（用途、覆盖范围）与 API reference（字段、每客户端 10 req/s 限流） | https://content-api.publishing.service.gov.uk/ ；https://content-api.publishing.service.gov.uk/reference.html | —（页面无日期） | 2026-11-29；2026-12-13 刷新；2026-12-15 刷新首页；2026-12-21 刷新 API reference | `policy-sources/2026-12-15-govuk-content-api-docs.html`（sha256 `89d7ff90722477baa1bf590412eb9db7d6ecce4d419778f2ebe01cd82afa0ece`）；`policy-sources/2026-12-21-govuk-content-api-reference.html`（sha256 `a90e13e71d750e86c11c6b2748ba2387e8a33c06f0a16429567cabe6bd253404`） | archived（第二阶段才用） |
| SRC-011 | REFERENCE | legislation.gov.uk "New Legislation" 页：Atom 订阅 feed 说明，及"与印刷版同步或至少 24 小时内上线"的目标 | https://www.legislation.gov.uk/new （feed：https://www.legislation.gov.uk/new/data.feed ，2026-11-04 实测返回 `application/atom+xml`） | —（动态页面） | 2026-11-04 | `policy-sources/2026-11-04-legislation-gov-uk-new-legislation.html`（sha256 `8878c1d2a2931bcf5c6eb96e03ad1facb62378a0338b3b44b186f2ef0359406d`） | archived（第二阶段才用）；dynamic（动态列表，内容每天变） |
| SRC-012 | POLICY | Restoring control over the immigration system: White Paper（CP 1326，80 页；发布日是 SRC-001 过渡安排的截止点；settlement B2 见 ¶257，10 年基准见 ¶264） | https://www.gov.uk/government/publications/restoring-control-over-the-immigration-system-white-paper （PDF：https://assets.publishing.service.gov.uk/media/6821f334ced319d02c906103/restoring-control-over-the-immigration-system-web-optimised.pdf ） | 2025-05-12 | 2026-11-04 | `policy-sources/2025-05-12-cp1326-restoring-control-white-paper.pdf`（sha256 `c5ff95a61effb96aff7ad83806cd6892e60c5fe9a2e949a9822b778fd22ad775`） | archived |
| SRC-013 | POLICY | A Fairer Pathway to Settlement: statement and accompanying consultation on earned settlement（CP 1448，60 页；咨询期 2025-11-20 至 2026-02-13；RQF 6 以下 15 年等方案已被 SRC-001 取代，仅作历史对照） | https://www.gov.uk/government/consultations/earned-settlement （PDF：https://assets.publishing.service.gov.uk/media/691edda450b16caf978153d8/Command_Paper_final_-_reviewed7.pdf ） | 2025-11-20 | 2026-11-04 | `policy-sources/2025-11-20-cp1448-earned-settlement-consultation.pdf`（sha256 `0e56c34796ed482282aacdf2a50e40728fb0d603dd738019168ddab24c3bab07`） | archived |
| SRC-014 | LAW | Immigration Rules: Appendix English Language（版本 2026-03-26，HC 1691；settlement 英语豁免 EL 1.1） | https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-english-language | 2026-03-26 | 2026-12-01 | `policy-sources/2026-03-26-uk-immigration-rules-appendix-english-language.html`（sha256 `526a8e07a2191dcf4607780b4cfdc5ae9ae456995a3354f1e7982a989fda3f2b`） | archived |
| SRC-015 | LAW | Immigration Rules: Appendix KOL UK（版本 2025-04-09，HC 733；Life in the UK 豁免 KOL 1.1，满足方式 KOL 2.1） | https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-kol-uk | 2025-04-09 | 2026-12-01 | `policy-sources/2025-04-09-uk-immigration-rules-appendix-kol-uk.html`（sha256 `1fa6857a9b5e65532811936670b02e968480d70a2fd8acd751c7672f43ca2561`） | archived |
| SRC-016 | GUIDANCE | About us - Immigration Advice Authority（IAA 的调查、执法与起诉权） | https://www.gov.uk/government/organisations/immigration-advice-authority/about | 2025-01-16 | 2026-11-04 | `policy-sources/2025-01-16-iaa-about-us.html`（sha256 `4f8fa4114e9b593c7d197574d7144eed1f72adc1130d55f03ade9fb21f827212`） | archived |
| SRC-017 | LAW | Immigration Rules: Appendix Skilled Occupations（版本 2025-11-11，HC 1333；SOC 2020 职业及 going rates） | https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-skilled-occupations | 2025-11-11 | 2026-12-01 | `policy-sources/2025-11-11-uk-immigration-rules-appendix-skilled-occupations.html`（sha256 `6b9bf03a632c031b9f0d1a65e313a09525e751245df64459499c6394d7f397b4`） | archived |
| SRC-018 | LAW | Immigration Rules: Appendix Children（版本 2025-11-11，HC 1333；dependent child 的 age CHI 1.1–1.2、independent life CHI 1A.1、care CHI 2.1、settlement 关系要求 CHI 4.1–4.3；SW 39.4、SW 41A.1 引用） | https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-children | 2025-11-11 | 2026-12-01 | `policy-sources/2025-11-11-uk-immigration-rules-appendix-children.html`（sha256 `0b1277db07a7a59736266a808f31e71c0d1b85aafd34a12c4d2638d2b10b9817`） | archived |
| SRC-019 | LAW | Immigration Rules: Appendix Immigration Salary List（版本 2025-11-11，HC 1333；SOC 2020 职业、进一步条件、适用国家与 removal date） | https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-immigration-salary-list | 2025-11-11 | 2026-12-01 | `policy-sources/2025-11-11-uk-immigration-rules-appendix-immigration-salary-list.html`（sha256 `c3e19b4c9dc792dba11b8f3add56dd9399402321d71a4c1cfb186743bd539329`） | archived |
| SRC-020 | LAW | Immigration Rules: Appendix Hong Kong British National (Overseas)（版本 2026-10-08，HC 584；settlement 见 HK 55.1–HK 64.2） | https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-hong-kong-british-national-overseas | 2026-10-08 | 2026-12-01 | `policy-sources/2026-10-08-uk-immigration-rules-appendix-hong-kong-british-national-overseas.html`（sha256 `e5e57e73adadb0f3371603a5f6ec2d0ea0458a35fe79505e2bc56ae1c85464bf`） | archived |
| SRC-021 | LAW | Immigration Rules: Appendix Global Talent（版本 2026-08-03，HC 259；主申请人 settlement 见 GT 8.1–GT 15.2） | https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-global-talent | 2026-08-03 | 2026-12-01 | `policy-sources/2026-08-03-uk-immigration-rules-appendix-global-talent.html`（sha256 `9d27e886f26b608fb0487742c84c41dd6f223d001f35d48f82c4c34c2f7672a6`） | archived |
| SRC-022 | LAW | Immigration Rules: Appendix Settlement Family Life（版本 2026-08-03，HC 259；partner / parent 的 10 年 settlement 见 SETF 1.1–SETF 9.5） | https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-settlement-family-life | 2026-08-03 | 2026-12-01 | `policy-sources/2026-08-03-uk-immigration-rules-appendix-settlement-family-life.html`（sha256 `2bfcc8322ad7ee59fea798d00971df6b60166a865137dddfa4789eaa41da4963`） | archived |
| SRC-023 | LAW | Immigration Rules: Appendix Settlement Protection（版本 2026-04-08，HC 1691；主申请人 settlement 见 STP 1.1–STP 5.3） | https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-settlement-protection | 2026-04-08 | 2026-12-01 | `policy-sources/2026-04-08-uk-immigration-rules-appendix-settlement-protection.html`（sha256 `3e9004e1fae0fe3a8052d5f70e8123fe2371868beee73763587ce1a4644964a5`） | archived |
| SRC-024 | LAW | Immigration Rules: Appendix FM: family members（版本 2026-10-08，HC 584；伴侣 5 年 settlement 见 E-ILRP.1.1–E-ILRP.1.6，财务要求见其引用的 E-LTRP.3.1–E-LTRP.3.9） | https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-fm-family-members | 2026-10-08 | 2026-12-01 | `policy-sources/2026-10-08-uk-immigration-rules-appendix-fm-family-members.html`（sha256 `924b764065c8ce5e29e3b84b4494346aa00ffd95fde6d27dcec8304401b2af85`） | archived |
| SRC-025 | LAW | Immigration Rules: Appendix KoLL（版本 2026-03-26，HC 1691；E-ILRP.1.6 引用的英语与 Life in the UK 要求，见 KoLL 2.1–KoLL 2.3，豁免见 Part 3；不同于 SRC-015 Appendix KOL UK） | https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-koll | 2026-03-26 | 2026-12-01 | `policy-sources/2026-03-26-uk-immigration-rules-appendix-koll.html`（sha256 `7d4b0bb377cad8d9204a28e357107bdf0ad0780d894e47ac0f5400741866f9c9`） | archived |
| SRC-026 | LAW | Immigration Rules: Appendix UK Ancestry（版本 2026-08-03，HC 259；主申请人 settlement 见 UKA 10.1–UKA 17.2） | https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-uk-ancestry | 2026-08-03 | 2026-12-01 | `policy-sources/2026-08-03-uk-immigration-rules-appendix-uk-ancestry.html`（sha256 `f5e79e6a6ed440b1eeadc338a26c3578e90866c72084ec0901a315914efcc869`） | archived |
| SRC-027 | LAW | Immigration Rules: Appendix Innovator Founder（版本 2026-08-03，HC 259；主申请人 settlement 见 INNF 15.1–INNF 21.6，业务条件见 INNF 17.1–INNF 17.5） | https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-innovator-founder | 2026-08-03 | 2026-12-01 | `policy-sources/2026-08-03-uk-immigration-rules-appendix-innovator-founder.html`（sha256 `c5bb66cadc81eef7d3c3e0c167ec111f0d3a2d836a41cb05b329b60d3402551c`） | archived |
| SRC-028 | LAW | Immigration Rules: Appendix Private Life（版本 2026-10-08，HC 584；主申请人 settlement 见 PL 11.1–PL 18.5，合格期分流见 PL 13.1–PL 14.4） | https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-private-life | 2026-10-08 | 2026-12-01 | `policy-sources/2026-10-08-uk-immigration-rules-appendix-private-life.html`（sha256 `04986de8c29f33af10b42c0e1edbc773c8877fbbb103ca65700231f7701ad06f`） | archived |
| SRC-029 | LAW | Immigration Rules Part 8: family members（版本 2026-08-03，HC 259；child settlement 见 para 298–298A） | https://www.gov.uk/guidance/immigration-rules/immigration-rules-part-8-family-members | 2026-08-03 | 2026-12-01 | `policy-sources/2026-08-03-uk-immigration-rules-part-8-family-members.html`（sha256 `058f20acf50df5563e77bfa4487f174f11bbc4c2cd10cb97f35849d5a500773c`） | archived |
| SRC-030 | GUIDANCE | Skilled Worker visa: How much it costs（境内标准申请 ≤3 年 £943、IHS 通常每年 £1,035；动态 guide 子页） | https://www.gov.uk/skilled-worker-visa/how-much-it-costs | —（guide 元数据 public_updated_at 为 2024-10-31，非费用生效日） | 2026-11-05 | `policy-sources/2026-11-05-skilled-worker-visa-how-much-it-costs.html`（sha256 `55313dadb207b2caae7c5f77a5487791e61b4faf748b09b740b08b11511594ca`） | archived |
| SRC-031 | GUIDANCE | Home Office immigration and nationality fees, 8 October 2026（ILR 申请费 £3,226） | https://www.gov.uk/government/publications/visa-regulations-revised-table/home-office-immigration-and-nationality-fees-8-october-2026 | 2026-09-10（表内费率自 2026-10-08） | 2026-11-05 | `policy-sources/2026-10-08-home-office-immigration-and-nationality-fees.html`（sha256 `3b4fbb59134f418352ed61e6744bdccbfd341c7467f3e5e0c327b22ab25d2d33`） | archived |
| SRC-032 | POLICY | Budget 2026 (HTML)，HC 726；方向、实施窗口与税务措施见登记备注 | https://www.gov.uk/government/publications/budget-2026-document/budget-2026-html | 2026-10-28 | 2026-11-15 | `policy-sources/2026-10-28-budget-2026.html`（sha256 `200771cdef71c7922e842b94cfbd9ba108778dd2e1965631ed527a920fc0193e`） | archived |
| SRC-033 | PARLIAMENT | Written question 40064：工作签证薪资与 curtailment | https://questions-statements.parliament.uk/written-questions/detail/2026-11-02/40064 | 提问 2026-11-02；回答 2026-11-04 | 2026-11-15 | `policy-sources/2026-11-04-written-question-40064.json`（sha256 `a858b23f4568d18803b17de1ab68c6d5739941b898c9ffb20778eae15d432313`） | archived |
| SRC-034 | LAW | Immigration Rules Appendix Graduate（Appendix 版本 2026-08-03，HC 259；GR 8.1） | https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-graduate | 2026-08-03（页头手册 Updated 2026-11-30） | 2026-12-01 | `policy-sources/2026-08-03-uk-immigration-rules-appendix-graduate.html`（sha256 `b8e57d255d1e46363c6e6d10a8a89492283f9929e6c710c0dffb867149c442f9`）；`policy-sources/2026-08-03-uk-immigration-rules-appendix-graduate-content-api.json`（sha256 `586435d850ecc12abd058e2375726de7a2ee5058e03ce1d8707d237a8aaf3eed`） | archived |
| SRC-035 | LAW | Immigration Rules Appendix High Potential Individual（版本 2026-08-03，HC 259；HPI 1.6A、5.1–5.3） | https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-high-potential-individual | 2026-08-03（页头手册 Updated 2026-11-30） | 2026-12-01 | `policy-sources/2026-08-03-uk-immigration-rules-appendix-high-potential-individual.html`（sha256 `8da055e2544884037f452670232e73b2d42e56151280609ab380e8a1d464a606`）；`policy-sources/2026-08-03-uk-immigration-rules-appendix-high-potential-individual-content-api.json`（sha256 `27ce3ecae65edee8087f56fd0b40d2582168b79385e81026307c825f2e5c559a`） | archived |
| SRC-036 | GUIDANCE | High Potential Individual visa: global universities list 2026（含发布集合页） | https://www.gov.uk/government/publications/high-potential-individual-visa-global-universities-list/high-potential-individual-visa-global-universities-list-2026 | 首发 2026-11-01；更新 2026-11-04 | 2026-11-15 | `policy-sources/2026-11-04-high-potential-individual-global-universities-list-2026.html`（sha256 `7fd240cf29a78651ee91121081af6a56422bdcd0615b80d66c85ec3375d872a6`）；`policy-sources/2026-11-04-high-potential-individual-global-universities-list-index.html`（sha256 `80783082315d8ed9ecafd5ecf848b04704af0a4c396a5adb04c834ae6f2c9281`） | archived |
| SRC-037 | PARLIAMENT | Written question 39721：现有在英者、过渡与影响评估 | https://questions-statements.parliament.uk/written-questions/detail/2026-11-02/39721 | 提问 2026-11-02；回答 2026-11-04 | 2026-11-15 | `policy-sources/2026-11-04-written-question-39721.json`（sha256 `bf4e7e36fdae6f3ff1dd2ee23915ce963de6090d8e1ed6ea339be8177d25f25c`） | archived |
| SRC-038 | PARLIAMENT | Written question 40262：定居合格期不授予同长度停留许可 | https://questions-statements.parliament.uk/written-questions/detail/2026-11-03/40262 | 提问 2026-11-03；回答 2026-11-10 | 2026-11-15 | `policy-sources/2026-11-10-written-question-40262.json`（sha256 `8715dfaabd69d1de9fec59c5a3b9ec29b056bab0b4f578af2dd394e23cf383b6`） | archived |
| SRC-039 | PARLIAMENT | Written question 41453：无改革基线预测与影响评估 | https://questions-statements.parliament.uk/written-questions/detail/2026-11-10/41453 | 提问 2026-11-10；回答 2026-11-13 | 2026-11-15 | `policy-sources/2026-11-13-written-question-41453.json`（sha256 `5bccb509152700b099d6a8027ae4aafc8cf725824c17cc22904fb15b9bc75622`） | archived |
| SRC-040 | PARLIAMENT | Women and Equalities Committee oral evidence，HC 760（Q1–Q26；含官方元数据） | https://committees.parliament.uk/oralevidence/18236/html | 取证／命令刊印 2026-11-04；API publicationDate 2026-11-05 | 2026-11-15 | `policy-sources/2026-11-05-wec-earned-settlement-oral-evidence-hc760.html`（sha256 `80f2ba6774f345baf89219a7ea1c96d2fde494669cb262abf441a50936b4a83e`）；`policy-sources/2026-11-05-wec-earned-settlement-oral-evidence-hc760-metadata.json`（sha256 `fc353df69a41a41fa114c0a3bdffcbbd182e219cb56edde216344108c1c04ffb`） | archived |
| SRC-041 | PARLIAMENT | Women and Equalities Committee 致内政大臣函（5 页） | https://committees.parliament.uk/publications/55734/standard/pdf/ | 信件／发布 2026-11-05 | 2026-11-15 | `policy-sources/2026-11-05-wec-earned-settlement-letter.pdf`（sha256 `3a4e79f3767c789b4bea982f4ad2f8ad62b3d3ba3100f947e3e9272037c9e003`） | archived |
| SRC-042 | GUIDANCE | eVisas: access and use your online immigration status — Travel with your eVisa | https://www.gov.uk/evisa/travel-with-evisa | —（动态 guide 子页；不以旧元数据当政策版本日） | 2026-11-15 | `policy-sources/2026-11-15-evisa-travel-with-evisa.html`（sha256 `de8004ce72037dd75e06bea9f95d0fa6c8e82a28d78959a1c220c2cf43efa48f`） | archived |
| SRC-043 | GUIDANCE | Get an electronic travel authorisation (ETA) to visit the UK: Overview | https://www.gov.uk/eta | —（动态 guide 子页） | 2026-11-15；2026-12-21 刷新 | `policy-sources/2026-12-21-electronic-travel-authorisation-overview.html`（sha256 `2fc00b7751037ab1072dd10da87a5706a463d51bc08575d5d78f82e28607c1c1`） | archived |
| SRC-044 | GUIDANCE | Pay for UK healthcare as part of your immigration application: How much you have to pay | https://www.gov.uk/healthcare-immigration-application/how-much-pay | —（动态 guide 子页） | 2026-11-15 | `policy-sources/2026-11-15-immigration-health-surcharge-cost.html`（sha256 `941b0fcf1251cfccadffe12a794426692bb21a2fd05f9fdbdf8b0e2c824a0b1a`） | archived |
| SRC-045 | GUIDANCE | Life in the UK Test: Book the Life in the UK Test | https://www.gov.uk/life-in-the-uk-test | —（动态 guide 子页） | 2026-11-15；2026-12-11 刷新 | `policy-sources/2026-12-11-life-in-the-uk-test-booking.html`（sha256 `6cca37c6e8569ad8e97811632fb2c85ef18ab247f144b2187297592668146478`） | archived |
| SRC-046 | POLICY | HMRC：Income Tax: immigration skills charge and certificate of sponsorship fees | https://www.gov.uk/government/publications/income-tax-treatment-of-immigration-skills-charge-and-certificate-of-sponsorship-fees/income-tax-immigration-skills-charge-and-certificate-of-sponsorship-fees | 2026-10-28 | 2026-11-15 | `policy-sources/2026-10-28-income-tax-immigration-skills-charge-and-cos-fees.html`（sha256 `708daf276a1f1e8369dfb466679e4838017801799722ff646b6b077e6e225085`） | archived |
| SRC-047 | PARLIAMENT | HC Deb vol 792，Budget Resolutions，Resolution 15（临时税收决议） | https://hansard.parliament.uk/Commons/2026-11-03/debates/31AB917B-C6F4-41D2-B256-BAB5D978DA92/BudgetResolutions | 2026-11-03 | 2026-11-15 | `policy-sources/2026-11-03-hansard-commons-budget-resolutions.json`（sha256 `f918f906f9c470cbc1e5f5e1099e1f6b92b8cfce42d4fa3c4a345a46b63fef3e`） | archived |
| SRC-048 | LAW | Statement of Changes to the Immigration Rules HC 584，accessible HTML | https://www.gov.uk/government/publications/statement-of-changes-to-the-immigration-rules-hc-584-3-september-2026/statement-of-changes-to-the-immigration-rules-hc-584-3-september-2026-accessible | 2026-09-03 | 2026-11-15 | `policy-sources/2026-09-03-hc584-statement-of-changes-accessible.html`（sha256 `db5275cd2da6a6b7ed45f4bbfbd67e59e6ace78b808ad267c8295cb73acedd1b`） | archived |
| SRC-049 | PARLIAMENT | Finance Bill 2026–27，Bill 173 as introduced，第 15 条 | https://publications.parliament.uk/pa/bills/cbill/59-02/0173/260173.pdf | 一读 2026-11-03；刊印 2026-11-04 | 2026-12-22 | `policy-sources/2026-11-04-uk-finance-bill-173.pdf`（sha256 `f2002a00b15ce35ec5969e5092d89ca8fa44e67f1c031ece56040dd190379651`） | archived |
| SRC-050 | GUIDANCE | Home Office Skilled Worker caseworker guidance，v20.0 | https://www.gov.uk/government/publications/skilled-worker-visa-caseworker-guidance/skilled-worker-caseworker-guidance-accessible | 2026-08-03 | 2026-11-19 | `policy-sources/2026-08-03-skilled-worker-caseworker-guidance.html`（sha256 `c663d22e881510bb4c107e66227395ef7e670430ec7f3d4bcbf4a00966e30f03`） | archived |
| SRC-051 | LAW | Immigration Rules Appendix Student，HC 584 | https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-student | 2026-11-30 | 2026-12-01 | `policy-sources/2026-11-30-uk-immigration-rules-appendix-student.html`（sha256 `ef801f7fd443f66a1efe29ec2c856b13c61a90a520a2e6d90d1d2e4297a03fd6`） | archived |
| SRC-052 | GUIDANCE | Home Office Student and Child Student caseworker guidance，v15.0 | https://www.gov.uk/government/publications/student-route-caseworker-guidance/student-and-child-student | 员工版 2026-10-09；网页更新 2026-10-16 | 2026-11-19 | `policy-sources/2026-10-16-student-and-child-student-caseworker-guidance.html`（sha256 `87f800b0fd8ad5abfd5222094978ea73d3674bc1156686bbc56fcf7230d35aa1`） | archived |
| SRC-053 | LAW | Immigration Rules Appendix FM-SE: family members specified evidence，HC 1691 | https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-fm-se-family-members-specified-evidence | 2026-03-26（页头手册 Updated 2026-11-30） | 2026-12-01 | `policy-sources/2026-03-26-uk-immigration-rules-appendix-fm-se.html`（sha256 `4970cb4d7c5cc0b39b01c8cfe3256c68342de186793986e6da6f506ae79321da`） | archived |
| SRC-054 | GUIDANCE | Family Migration: Appendix FM, Appendix Adoption, Appendix Child Relative (Sponsor with protection), Adult Dependent Relative and Appendix Armed Forces – adequate maintenance and accommodation，v14.0 | https://assets.publishing.service.gov.uk/media/6b004d8a8d5e3dc4db765728/Family_Migration_-_Appendix_FM__Appendix_Adoption__Appendix_Child_Relative__Sponsor_with_protection___Adult_Dependent_Relative_and_Appendix_Armed_Forces_-_Adequate_maintenance_and_accommodation__1_.pdf | 2026-11-19 | 2026-11-29 | `policy-sources/2026-11-19-appendix-fm-adequate-maintenance-and-accommodation-v14.pdf`（sha256 `c7eb2de0427238a06fbb279ac451b090a99e97ddd28c0d6fccd7ae78485bb791`） | archived |
| SRC-055 | LAW | Immigration Act 1971 s.3C: Continuation of leave pending variation decision（现行修订文本） | https://www.legislation.gov.uk/ukpga/1971/77/section/3C | 现行合订文本，按抓取日命名 | 2026-11-29 | `policy-sources/2026-11-29-immigration-act-1971-section-3c.html`（sha256 `d2cd52456007149aae675af57103f284c4d46d9cf334ca0513c78bfed3fa1e2e`） | archived |
| SRC-056 | GUIDANCE | Workers and Temporary Workers: guidance for sponsors Part 2 – Sponsor a worker，v10/26 | https://www.gov.uk/government/publications/workers-and-temporary-workers-guidance-for-sponsors-part-2-sponsor-a-worker/workers-and-temporary-workers-guidance-for-sponsors-part-2-sponsor-a-worker-accessible--2 | 2026-10-08 | 2026-11-19 | `policy-sources/2026-10-08-sponsor-a-worker-part-2.html`（sha256 `871a45962e40c4954a9a650afdd8f6c775f56fc37eaaa8f54528d08f777ede04`） | archived |
| SRC-057 | GUIDANCE | Home Office Continuous residence caseworker guidance，v10.0 | https://www.gov.uk/government/publications/continuous-residence-caseworker-guidance/continuous-residence-guidance-accessible-version | 2026-10-08 | 2026-11-19 | `policy-sources/2026-10-08-continuous-residence-caseworker-guidance.html`（sha256 `fe80d4c8c759eb21c4c1ebef69b312483414723f1f0dacc2ab9470daa5f465dc`） | archived |
| SRC-058 | PARLIAMENT | Written question 40091：HPI 扩容的大学排名筛选 | https://questions-statements.parliament.uk/written-questions/detail/2026-11-02/40091 | 提问 2026-11-02；回答 2026-11-04 | 2026-11-19 | `policy-sources/2026-11-04-written-question-40091.json`（sha256 `04df2bb18720e55d2f8f62d380750d7a6333a05dbbe8d496d1390b357d2ed8f2`） | archived |
| SRC-059 | GUIDANCE | Home Office Cancellation and curtailment of permission，v12.0 | https://www.gov.uk/government/publications/immigration-status-and-enforcement-action-caseworker-guidance/cancellation-and-curtailment-of-permission-accessible | 员工版 2026-09-11；网页更新 2026-09-14 | 2026-11-19；2026-12-21 刷新 | `policy-sources/2026-12-17-cancellation-and-curtailment-of-permission.html`（sha256 `8a5c17bf671a01b44c7d104b9740661fca2c3036c7b3d63c6086f2a5d7eb680e`） | archived |
| SRC-060 | LAW | Statement of Changes in Immigration Rules HC 590（2024-03-14）Implementation：2024-04-04 前签发 CoS 的 Skilled Worker 申请按 2024-04-03 的规则审理；APP ISL1 插入的 Appendix Immigration Salary List | https://www.gov.uk/government/publications/statement-of-changes-to-the-immigration-rules-hc-590-14-march-2024/statement-of-changes-to-the-immigration-rules-hc-590-14-march-2024-accessible-version | 2024-03-14 | 2026-11-20 | `policy-sources/2024-03-14-hc590-statement-of-changes-accessible.html`（sha256 `c538acdbce21a3f9cd49c99689efd8134c4f6b9bdbfca6646a01017826ce5ef8`） | archived |
| SRC-061 | LAW | Australian Citizenship Act 2007（Compilation No. 37，2026-06-04；一般资格 s21(2)，一般居住要求 s22） | https://www.legislation.gov.au/C2007A00020/2026-06-04/2026-06-04/text/original/epub/OEBPS/document_1/document_1.html （登记版本：https://www.legislation.gov.au/C2007A00020/2026-06-04/2026-06-04/text ；现行版入口：https://www.legislation.gov.au/C2007A00020/latest/text ） | 2026-06-04 | 2026-11-21 | `policy-sources/2026-06-04-au-australian-citizenship-act-2007-compilation-37.html`（sha256 `75fe3d5ae7abb63837f9348123cfe94baa0cbbda13693d0779da17e4d6aeacab`） | archived |
| SRC-062 | LAW | Migration Regulations 1994（Compilation No. 291，2026-11-03）Volume 1（reg 1.03 定义；Schedule 1 item 1139）与 Volume 2（Schedule 2：100、155、186、189、190、191、801） | https://www.legislation.gov.au/F1996B03551/2026-11-03/2026-11-03/text/original/epub/OEBPS/document_1/document_1.html ；https://www.legislation.gov.au/F1996B03551/2026-11-03/2026-11-03/text/original/epub/OEBPS/document_2/document_2.html （登记版本：https://www.legislation.gov.au/F1996B03551/2026-11-03/2026-11-03/text ；现行版入口：https://www.legislation.gov.au/F1996B03551/latest/text ） | 2026-11-03 | 2026-11-21 | `policy-sources/2026-11-03-au-migration-regulations-1994-compilation-291-vol1.html`（sha256 `fc8ed8facbe2ac35cc28385f014ec15d4b9ebf122f4534ac6e3c01c48e3192f3`）；`policy-sources/2026-11-03-au-migration-regulations-1994-compilation-291-vol2.html`（sha256 `cb7187a13efa7a73f20da21c1e2743e94aff950abe8250d8e6af01c0ac00e0a8`） | archived |
| SRC-063 | GUIDANCE | Department of Home Affairs：Skilled Regional visa（subclass 191）Regional Provisional Visas stream | https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/skilled-regional-191/regional-provisional | —（动态页面） | 2026-12-01 | `policy-sources/2026-12-01-au-immi-191-regional-provisional.html`（sha256 `dbe0120e85e3cf0b6f944cfd4e293ad8aed742c81829c6ef79130e2b9602b206`） | archived |
| SRC-064 | GUIDANCE | Department of Home Affairs：Employer Nomination Scheme visa（subclass 186）Temporary Residence Transition stream | https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/employer-nomination-scheme-186/temporary-residence-transition-stream | —（动态页面） | 2026-11-23 | `policy-sources/2026-11-23-au-immi-186-trt.html`（sha256 `fd07d36cea2163df7356a0e791233b3bfe912f0c815073d0640fa8fbaa0a394d`） | archived |
| SRC-065 | GUIDANCE | Department of Home Affairs：Partner visa（subclass 801）永久阶段 | https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/partner-onshore/permanent-801 | —（动态页面） | 2026-11-23；2026-12-21 刷新 | `policy-sources/2026-12-18-au-immi-801-partner-perm.html`（sha256 `d85dd3d6acd896c48537aa1c0e3229aa4c9084c455426eb7274421d9b136bf0b`） | archived |
| SRC-066 | GUIDANCE | Department of Home Affairs：Resident Return visa（subclasses 155 和 157） | https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/resident-return-visa-155-157 | —（动态页面） | 2026-11-23 | `policy-sources/2026-11-23-au-immi-155-157-rrv.html`（sha256 `f3c72b157f077a55ec72b056ba8cc4b925f36b4a0365b9e9c68602992138f0de`） | archived |
| SRC-067 | GUIDANCE | Department of Home Affairs：Become an Australian citizen（by conferral）——永久居民 | https://immi.homeaffairs.gov.au/citizenship/become-a-citizen/permanent-resident | —（动态页面） | 2026-11-23；2026-12-15 刷新 | `policy-sources/2026-12-14-au-immi-citizenship-permanent-resident.html`（sha256 `672520b9423cc64f9998972bcc9d0fa5db5352a9ab0a21b2ebe48ca070abac74`） | archived |
| SRC-068 | GUIDANCE | Department of Home Affairs Standard Operating Procedure：General residence requirement and permanent resident status（依 FOI 申请 FA 25/08/01434 公开，部分删节，23 页） | https://www.homeaffairs.gov.au/foi/files/2025/fa-250801434-document-released.PDF | PDF 2025-09-15 | 2026-11-21 | `policy-sources/2025-09-15-au-sop-general-residence-requirement-foi.pdf`（sha256 `4fce927e1b93f2b296f899ffd096b9ec44659b083906d60112f67ad6d22be8b0`） | archived |
| SRC-069 | LAW | Migration Act 1958（Compilation No. 172，2026-10-08）Volume 1：境内递交限制与豁免（ss 41、46、48）、签证终止（s 82） | https://www.legislation.gov.au/C1958A00062/2026-10-08/2026-10-08/text/original/epub/OEBPS/document_1/document_1.html （登记版本：https://www.legislation.gov.au/C1958A00062/2026-10-08/2026-10-08/text ；现行版入口：https://www.legislation.gov.au/C1958A00062/latest/text ） （后续修订：https://www.legislation.gov.au/C2026A00110/asmade/2026-11-26/text/original/epub/OEBPS/document_1/document_1.html） | 2026-10-08 | 2026-12-01 | `policy-sources/2026-10-08-au-migration-act-1958-compilation-172-vol1.html`（sha256 `52a074ece7fdf107db0802e2079a71870d33f75aeabb91b2ecb842537330d29b`）、`policy-sources/2026-12-01-au-migration-act-review-amendment.html`（sha256 `864f771ecffc76b97091bddbcbaf44f00554b254c1638b897a01b452c94d9ead`） | 核对完成 |
| SRC-070 | LAW | Citizenship Act 1977（新西兰，Version as at 2026-06-06；s8 citizenship by grant、s9 特殊授予、s9A 定罪限制） | https://www.legislation.govt.nz/act/public/1977/61/en/latest/ （登记版本 PDF：https://www.legislation.govt.nz/act/public/1977/61/en/2026-06-06.pdf ） | 2026-06-06 | 2026-11-21；2026-12-01 补存原件 PDF | `policy-sources/2026-06-06-nz-citizenship-act-1977-s8.html`（sha256 `f9a43233fabbbbedf29b4b9e56d2c49d2d66f99fd1ae12a865e954132db3be2c`）；`policy-sources/2026-06-06-nz-citizenship-act-1977.pdf`（sha256 `e2b0c6c85fb13e74c0253a6014c1e75be24bdd8e3b6183ad14f1f64367d8de46`） | archived；dynamic（该站曾对脚本请求返回 AWS WAF 质询，按登记备注人工核对；已存全文 PDF 并保留同版本 s8 节选） |
| SRC-071 | LAW | Immigration Act 2009（新西兰，Version as at 2026-11-27；s4 residence class visa 定义、s63 签证失效、s71 居民类签证申请资格、s72(1) 居民类签证按递交时适用的 residence instructions 决定、s73 永久居民签证、s74 居民签证与旅行条件） | https://www.legislation.govt.nz/act/public/2009/51/en/latest/ | 2026-11-27 | 2026-12-22 | `policy-sources/2026-11-27-nz-immigration-act-2009.html`（sha256 `e7ed6e4af62162f4d4e9b3c56954f1213af6688e550756545d85262c2cb5dc48`） | archived；dynamic（该站曾对脚本请求返回 AWS WAF 质询，按登记备注人工核对） |
| SRC-072 | LAW | Immigration New Zealand Operational Manual（Immigration Instructions）：RV2.5 永久居民签证（2026-11-30 生效）、RV2.10 有投资条件的居民签证转永居（2022-09-19）、RV1.15 证据（2012-11-26）、R5.66 居民签证的旅行条件（2026-08-12）、RV1.5 居民签证何时失效（2011-11-07）、RV1.20 随同申请人（2026-08-12） | https://opmanual.immigration.govt.nz/content/en/30505.html ；https://opmanual.immigration.govt.nz/content/en/46181.html ；https://opmanual.immigration.govt.nz/content/en/45649.html ；https://opmanual.immigration.govt.nz/content/en/44894.html ；https://opmanual.immigration.govt.nz/content/en/42631.html ；https://opmanual.immigration.govt.nz/content/en/45650.html ；网页版：https://opmanual.immigration.govt.nz/#/showid/30505 | 见标题 | 2026-11-21；2026-11-23 补档；2026-11-29 迁址重抓；2026-12-11 重抓 RV2.5 | `policy-sources/2026-11-30-nz-opmanual-30505.html`（sha256 `f7fd197d7965c497eba7b61dc89f4c48bcd32da92f665ed2baf251043ed6184b`）；`policy-sources/2026-11-29-nz-opmanual-46181.html`（sha256 `bc72b446d35a18991f6a98108c865fc78eb947a1be4c640c31abbbb03ea35c53`）；`policy-sources/2026-11-29-nz-opmanual-45649.html`（sha256 `59fb44627765ce1677a148183cf068acc94a1909d405e357d7424e817b68aced`）；`policy-sources/2026-11-29-nz-opmanual-44894.html`（sha256 `925014c48c68c71cc35a07a0de38dc281e1acfbdfbf3f0908e0955439afc4b31`）；`policy-sources/2026-11-29-nz-opmanual-42631.html`（sha256 `a0273d14bf62ce272aaba705446092e9b0eddffefbb660bb6a782664050b7aa8`）；`policy-sources/2026-11-29-nz-opmanual-45650.html`（sha256 `360758e88353674b00ee24ebec2b5ab54673b80f0ffeb1283bdd24545b8780d8`） | archived |
| SRC-073 | GUIDANCE | 新西兰官方说明：govt.nz（Department of Internal Affairs）Presence in NZ requirements；Immigration New Zealand Visa Pak 588（2024-07-18，永久居民签证的 12、24 个月按天计）；Religious Worker Resident Visa 页面（完整页面）；Department of Internal Affairs 依 OIA 21/22-0423 公开的在境计算器规格（2021-12-15） | https://www.govt.nz/browse/passports-citizenship-and-identity/nz-citizenship/requirements-for-nz-citizenship/presence-requirements/ ；https://www.immigration.govt.nz/assets/inz/documents/visa-paks/visa-pak-588.pdf ；https://www.immigration.govt.nz/visas/religious-worker-resident-visa/ ；https://www.dia.govt.nz/diawebsite.nsf/Files/OIA-releases/$file/OIA-2122-0423.pdf | 见标题（网页为动态页面） | 2026-11-21；2026-11-23 补档；2026-11-29 宗教工作者页重抓 | `policy-sources/2026-11-21-nz-citizenship-presence-requirements.html`（sha256 `92d4b3ef1b812709db0fff649e84d9d236d316757a080b37c6eb74afc475947c`）；`policy-sources/2024-07-18-nz-visa-pak-588-prv-periods.pdf`（sha256 `38319ee3e7429c5240024effc666c1b76d4f4be0ed8dea91cf45415590704f3d`）；`policy-sources/2026-11-29-nz-religious-worker-resident-visa.html`（sha256 `a84e55759b35392f4d76c7d612b163a98c55d986e0506c660246ff6ba0e3648b`）；`policy-sources/2021-12-15-nz-dia-oia-2122-0423-presence-calculator.pdf`（sha256 `8ec44efdae4ab842f4267b7cf8891df4018390ab650a4e6c2464b7ae7797a2c6`）；`policy-sources/2026-11-23-nz-govt-citizenship-presence.html`（sha256 `0d1e99c54d2d4cabff880a2448f492eb9fd0884030684a7813ef7d26207f1f3b`） | archived |
| SRC-074 | LAW | Citizenship Act（加拿大，R.S.C. 1985, c. C-29；current to 2026-10-29，last amended 2025-12-15）：s5 入籍条件与实际居住计算、s21 不计入的期间 | https://laws-lois.justice.gc.ca/eng/acts/c-29/section-5.html ；https://laws-lois.justice.gc.ca/eng/acts/c-29/section-21.html | 2026-10-29 | 2026-11-21 | `policy-sources/2026-10-29-ca-citizenship-act-s5.html`（sha256 `d9ea9293336985dcbd87c593d2c6d51e755410fde96dd2e0e76eb694319b5414`）；`policy-sources/2026-10-29-ca-citizenship-act-s21.html`（sha256 `bb415894daae5d87e593d1216105607395966265b6cacda799eac7c14e09c7d0`） | archived |
| SRC-075 | LAW | Immigration and Refugee Protection Act（加拿大，S.C. 2001, c. 27；current to 2026-11-12，last amended 2026-11-03）：s28 永久居民的居住义务 | https://laws-lois.justice.gc.ca/eng/acts/i-2.5/section-28.html | 2026-11-12 | 2026-11-29 | `policy-sources/2026-11-29-ca-irpa-s28.html`（sha256 `d5031e4667756b97cfa34750134b7d2391fdabc87111f0ab371df515cf03d2d8`） | archived |
| SRC-076 | GUIDANCE | IRCC：Apply for Canadian citizenship: adults and minor children — eligibility（Date modified 2026-04-21） | https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-citizenship/become-canadian-citizen/eligibility.html | 2026-04-21 | 2026-11-21 | `policy-sources/2026-11-21-ca-ircc-citizenship-eligibility.html`（sha256 `531efa815cc1e6934f9c974bac024687f995009803fbc7776b2a7b54f1103dd6`） | archived |
| SRC-077 | GUIDANCE | IRCC 入籍实际居住的计算：Program delivery instructions "How residence/physical presence is calculated"（Date modified 2021-01-04）；Physical Presence Calculator FAQ（2026-07-17） | https://www.canada.ca/en/immigration-refugees-citizenship/corporate/publications-manuals/operational-bulletins-manuals/canadian-citizenship/grant/residence/calculate-physical-presence.html ；https://eservices.cic.gc.ca/rescalc/redir.do?redir=faq | 见标题 | 2026-11-21、2026-11-29 | `policy-sources/2026-11-29-ca-ircc-pdi-citizenship-how-physical-presence-calculated.html`（sha256 `c3ea16d4da3bd5f20981ebe1a036b0f411093e0cdb8ace24f5c39dffd5ad650b`）；`policy-sources/2026-11-21-ca-ircc-physical-presence-calculator-faq.html`（sha256 `1cfcc5a1d27281e75cfd29521f82b979ab734c90309c420ea920d17da1d1d9f8`） | archived；dynamic（`policy-sources/2026-11-21-ca-ircc-physical-presence-calculator-faq.html`：服务器不发送中间证书，脚本无法校验 TLS，需在浏览器中核对） |
| SRC-078 | GUIDANCE | IRCC 永久居民居住义务：Program delivery instructions "Permanent resident status determination"（Date modified 2023-09-01）与 "Terms and definitions related to permanent residence"（2026-08-12） | https://www.canada.ca/en/immigration-refugees-citizenship/corporate/publications-manuals/operational-bulletins-manuals/permanent-residence/card/permanent-resident-determination.html ；https://www.canada.ca/en/immigration-refugees-citizenship/corporate/publications-manuals/operational-bulletins-manuals/permanent-residence/terms-definitions-related-permanent-residence.html | 见标题 | 2026-11-29 | `policy-sources/2026-11-29-ca-ircc-pdi-pr-status-determination.html`（sha256 `46d6988436a05cfd563547c60dbed42ba966ee28920b4ea6708a938d69700838`）；`policy-sources/2026-11-29-ca-ircc-pdi-pr-terms-definitions.html`（sha256 `d6c786a18d895e7a863842f94d31dd55cfa08a22913837a182dc7c81dd2432da`） | archived |
| SRC-079 | LAW | United States Code Title 8（Immigration and Nationality Act，current through Public Law 119-149，2026-11-23）：8 U.S.C. 1427（INA 316 入籍）、1430（INA 319 配偶）、1186a（INA 216 婚姻条件绿卡）、1186b（INA 216A 投资条件绿卡）、1101（INA 101 定义）；另含 5 U.S.C. 6103 联邦法定假日 | https://uscode.house.gov/us/usc/t8/s1427/ ；https://uscode.house.gov/us/usc/t8/s1430/ ；https://uscode.house.gov/us/usc/t8/s1186a/ ；https://uscode.house.gov/us/usc/t8/s1186b/ ；https://uscode.house.gov/us/usc/t8/s1101/ ；https://uscode.house.gov/us/usc/t5/s6103/ | 2026-11-10 | 2026-11-29 | `policy-sources/2026-11-29-us-usc-8usc1427.html`（sha256 `628035100d17b75154f52c32621262478f39102fb086b31bd07d640674f298a1`）；`policy-sources/2026-11-29-us-usc-8usc1430.html`（sha256 `029b189ebc578597f05580ad12f52c639fd915321964ef2aad254f9fe67de247`）；`policy-sources/2026-11-29-us-usc-8usc1186a.html`（sha256 `bdcdd31b44925fa84ceba4d2108785dff8b4892f3a45d0f031deed59258c2982`）；`policy-sources/2026-11-29-us-usc-8usc1186b.html`（sha256 `4b4d6760a637fe1cf62d5aa708cbb9f31f2a53db82fd0eaaa44759ac3971d7b5`）；`policy-sources/2026-11-29-us-usc-8usc1101.html`（sha256 `ddf24b5d66f729e9bc2fa5c6a68397390fcf049cd5d3366e49b501a9555982ce`）；`policy-sources/2026-11-29-us-usc-5usc6103.html`（sha256 `3af6a847ebbb1680e44b8595a8225d09417279e117d2ad11bf5aa67808c0e16c`） | archived |
| SRC-080 | LAW | Code of Federal Regulations Title 8（eCFR 2026-11-19 时点版）：part 316（入籍要求、连续居住）、part 334（提前递交）、part 216（取消条件）、part 211（绿卡作入境证件） | https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-8.xml?part=316 ；https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-8.xml?part=334 ；https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-8.xml?part=216 ；https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-8.xml?part=211 | 2026-11-19 | 2026-11-21 | `policy-sources/2026-11-19-us-ecfr-8cfr-part316.xml`（sha256 `87e1a639dbd492df48556e915ddd05850726ff6081ba26a8487213f97d6c742b`）；`policy-sources/2026-11-19-us-ecfr-8cfr-part334.xml`（sha256 `49f7f25e00de47dddfb1de7cfe36d7c88708263b26b420c1cf224d7314633748`）；`policy-sources/2026-11-19-us-ecfr-8cfr-part216.xml`（sha256 `470715beb512773993f6a6cd14deda5fe8eb0895d51358990addc232bd52d608`）；`policy-sources/2026-11-19-us-ecfr-8cfr-part211.xml`（sha256 `fada3dff46436e63d0530869ef9f8f492328c41d3dd456b9678cdd3d665c8eb4`） | archived |
| SRC-081 | GUIDANCE | USCIS Policy Manual：Vol 12 Part D Ch 2 合法取得永久居民身份、Ch 3 连续居住、Ch 4 实际居住、Ch 6 提前递交；Part G Ch 3 公民配偶；Vol 1 Part B Ch 6 递交日与周末、假日 | https://www.uscis.gov/policy-manual/volume-12-part-d-chapter-3 ；https://www.uscis.gov/policy-manual/volume-12-part-d-chapter-4 ；https://www.uscis.gov/policy-manual/volume-12-part-d-chapter-6 ；https://www.uscis.gov/policy-manual/volume-12-part-g-chapter-3 ；https://www.uscis.gov/policy-manual/volume-1-part-b-chapter-6 ；https://www.uscis.gov/policy-manual/volume-12-part-d-chapter-2 | 见各章 Updates | 2026-11-21；Ch 2 为 2026-12-02；2026-12-13 刷新；2026-12-29 刷新 1 B.6 | `policy-sources/2026-11-21-us-pm-v12-d-ch3.html`（sha256 `6778f6ebcbda9a43d6f2c370b81cde336b82421fd238711a18427a79879951d8`）；`policy-sources/2026-11-21-us-pm-v12-d-ch4.html`（sha256 `fc8b930646e981bbf0ad386f8bf4dedd7ecf3e0a7b2b3552ac92ebd61011afad`）；`policy-sources/2026-11-21-us-pm-v12-d-ch6.html`（sha256 `d1c66af462331a91bea31b575df5680fec3c8e898f35793e39b0d60bbb7377a2`）；`policy-sources/2026-11-21-us-pm-v12-g-ch3.html`（sha256 `26ce9bcf9d966132e7b5bc04f64ed9a3bc1a12b139322a7a3a1a77158563b89a`）；`policy-sources/2026-12-29-us-pm-v1-b-ch6.html`（sha256 `bb658c93a9aff2f56efd7d61a9ea179d8fffbb4cd57c65bfa34ead5c520b0ed4`）；`policy-sources/2026-12-02-us-pm-v12-d-ch2.html`（sha256 `9dedfe57de23fb7127c59313ca620b505b03ba5fbbc57ae7e26f1fd608659eb8`） | archived |
| SRC-082 | GUIDANCE | USCIS：When to File Your Petition to Remove Conditions（Last Reviewed 2023-09-14）；International Travel as a Permanent Resident（Last Reviewed 2025-09-12）；Form N-400 填表说明（edition 01/30/26）；I-829 表格页（Last Reviewed 2026-12-01，edition 11/30/26）；Forms Available to File Online（Last Reviewed 2026-12-07）；Fact Sheet: Family-Based Conditional Permanent Resident Joint Filing（2024-09-12）；N-400 表格页（Last Reviewed 2026-12-17，edition 01/30/26） | https://www.uscis.gov/forms/when-to-file-your-petition-to-remove-conditions ；https://www.uscis.gov/green-card/after-we-grant-your-green-card/international-travel-as-a-permanent-resident ；https://www.uscis.gov/sites/default/files/document/forms/n-400instr.pdf ；https://www.uscis.gov/i-829 ；https://www.uscis.gov/file-online/forms-available-to-file-online ；https://www.uscis.gov/sites/default/files/document/fact-sheets/OP%26S_Family-BasedCPR_JointFiling.pdf ；https://www.uscis.gov/n-400 | 见标题 | 2026-11-21；部分快照 2026-12-01；Forms Available to File Online 2026-12-11 刷新；N-400 填表说明 2026-12-21 刷新；N-400 表格页 2026-12-22 | `policy-sources/2026-11-21-us-i751-when-to-file.html`（sha256 `f0e0facd9492ecc635c8c24b2c803cae3dfc6f94decf4fed7745547aee721862`）；`policy-sources/2026-11-21-us-lpr-international-travel.html`（sha256 `ab1c0dfd36d9f12e287dc0f863ac0075c129fb06e54c2a01b25edf2281024220`）；`policy-sources/2026-12-01-us-n400instr.pdf`（sha256 `49396a232dce35cf0ddd9c6a59734fbcf82ffc8cdeebff07d7170a87478d88a3`）；`policy-sources/2026-12-01-us-i829.html`（sha256 `e062f7fb1535199e4096f67ddf23e6578c0b60d5fcbd72fc02ef9913ee64e145`）；`policy-sources/2026-12-07-us-forms-file-online.html`（sha256 `7f796a93644c409d32b3e7a8d6577f653e4d9bb30769c6863b99399fb11c723f`）；`policy-sources/2024-09-12-us-cpr-joint-filing-fact-sheet.pdf`（sha256 `21df8203ac6aca2f2466a293381f7ca2eaff830285f35171661763bb4abf9540`）；`policy-sources/2026-12-17-us-n400.html`（sha256 `0043f91701ab345fb4e446d43e2539702f9f22a37f16f070bcaf175c6e6cdd9d`） | archived |
| SRC-083 | LAW | Real Decreto 1155/2024（Reglamento de la Ley Orgánica 4/2000，外国人法实施条例），BOE 合并文本 PDF（Última modificación 2026-09-22，187 页；含 RD 316/2026 的修订）：art. 183–184 国内长期居留、art. 176 长期居留-欧盟、art. 48 停留计日、art. 201 长期居留的丧失 | https://www.boe.es/buscar/pdf/2024/BOE-A-2024-24099-consolidado.pdf （合并文本入口：https://www.boe.es/buscar/act.php?id=BOE-A-2024-24099 ） | 2026-09-22 | 2026-11-21 | `policy-sources/2026-09-22-es-rd1155-2024-reglamento-extranjeria.pdf`（sha256 `5e253284d7a0dcd891453c2a791416c703da692a432941d5834815fb08478d0c`） | archived |
| SRC-084 | LAW | Código Civil（西班牙民法典），BOE 合并文本 PDF（最后更新 2025-01-03，282 页）：art. 5.1 期间计算、art. 21–23 按居住入籍 | https://www.boe.es/buscar/pdf/1889/BOE-A-1889-4763-consolidado.pdf （合并文本入口：https://www.boe.es/buscar/act.php?id=BOE-A-1889-4763 ） | 2025-01-03 | 2026-11-21 | `policy-sources/2025-01-03-es-codigo-civil.pdf`（sha256 `98720d8eca8470bd9a92e3c254baa83ce25c8310ec5031c688a96b34bb645f1a`） | archived |
| SRC-085 | GUIDANCE | 西班牙官方说明：administracion.gob.es "Adquisición de la nacionalidad"（Última actualización 2026-04-13）；Ministerio de Inclusión Hoja informativa 49 国内长期居留（mayo de 2025） | https://administracion.gob.es/tu-espacio-europeo/derechos-obligaciones/ciudadanos/residencia/obtencion-nacionalidad ；https://inclusion.gob.es/web/migraciones/w/49.-autorizacion-de-residencia-de-larga-duracion-nacional | 见标题 | 2026-11-21；2026-12-13 刷新 | `policy-sources/2026-11-27-es-administracion-gob-adquisicion-nacionalidad.html`（sha256 `d7affefd44e715950cb76a3592e4523da3a6dec0cb3f7b958e8a7adcc9272136`）；`policy-sources/2026-11-21-es-hoja49-larga-duracion-nacional.html`（sha256 `060cd5ec7b4f2b17d4b9782d4204146d64fae6973a2a525e8d4b93226b5bb32c`） | archived |
| SRC-086 | LAW | ν. 5038/2023 Κώδικας Μετανάστευσης（希腊移民法典），ΦΕΚ Α' 81/01.04.2023 原文（2024-03-31 起施行）：άρθ. 11 续期、95 投资类许可、100 不动产投资者许可（Β.5）、143–148 长期居留 | https://ia37rg02wpsa01.blob.core.windows.net/fek/01/2023/20230100081.pdf ；https://ia37rg02wpsa01.blob.core.windows.net/fek/01/2023/20230100215.pdf | 见各公报 | 2026-11-24 | `policy-sources/2023-04-01-gr-fek-a81-2023-n5038.pdf`（sha256 `826446ab38961ce1a697c9795609e51298ccfc6989db097af061eefc7037e0d3`）；`policy-sources/2023-12-22-gr-fek-a215-2023-n5079.pdf`（sha256 `e10a5687796f2ba07481dc63484f79b1113b2ca15894f555eca4ecc401a191e3`） | archived |
| SRC-087 | LAW | 希腊移民法典的修订：ν. 5100/2024（ΦΕΚ Α' 49/05.04.2024，άρθ. 64 重述 άρθ. 100）、ν. 5275/2026（ΦΕΚ Α' 17/06.02.2026，άρθ. 12 改 άρθ. 11 续期期限）、ν. 5307/2026（ΦΕΚ Α' 90/11.06.2026，άρθ. 179 重述 άρθ. 144） | https://ia37rg02wpsa01.blob.core.windows.net/fek/01/2024/20240100049.pdf ；https://ia37rg02wpsa01.blob.core.windows.net/fek/01/2026/20260100017.pdf ；https://ia37rg02wpsa01.blob.core.windows.net/fek/01/2026/20260100090.pdf | 见标题 | 2026-11-21 | `policy-sources/2024-04-05-gr-fek-a49-2024-n5100.pdf`（sha256 `0cc59defe70fdc725028ec4520e68182dff84bd343ff3a07ecf8cf1ebf861d75`）；`policy-sources/2026-02-06-gr-fek-a17-2026-n5275.pdf`（sha256 `eff39df99fb9d8e66c335852b0f0e3906c988ddbef0e8e84c5d6e38d6997f3c5`）；`policy-sources/2026-06-11-gr-fek-a90-2026-n5307.pdf`（sha256 `27b3c693ae0db6cd43fcb308a06ba390c52e20adf4e64f957477ed3945b06f9a`） | archived |
| SRC-088 | LAW | Κώδικας Ελληνικής Ιθαγένειας（希腊国籍法典）άρθ. 5 的现行文本来源：ν. 3838/2010（ΦΕΚ Α' 49/24.03.2010，άρθ. 2 替换 άρθ. 5）、ν. 4531/2018（ΦΕΚ Α' 62/05.04.2018，άρθ. 31 παρ. 3 加入 12 年路径）、ν. 4674/2020（ΦΕΚ Α' 53/11.03.2020，άρθ. 94 重写 3 年类别） | https://ia37rg02wpsa01.blob.core.windows.net/fek/01/2010/20100100049.pdf ；https://ia37rg02wpsa01.blob.core.windows.net/fek/01/2018/20180100062.pdf ；https://ia37rg02wpsa01.blob.core.windows.net/fek/01/2020/20200100053.pdf | 见标题 | 2026-11-21 | `policy-sources/2010-03-24-gr-fek-a49-2010-n3838.pdf`（sha256 `8c9c6f08c55ba50bc059695f1926d244f347134a82c78f4eed8bb58bea38a3fc`）；`policy-sources/2018-04-05-gr-fek-a62-2018-n4531.pdf`（sha256 `cdc3384ecce232839580139e3615e2afd9ff59767faf6a81a2e4f64f62e747d0`）；`policy-sources/2020-03-11-gr-fek-a53-2020-n4674.pdf`（sha256 `d1da943f93121e8308e6d1994b4915fbc689f66a954d36c5c45344145adfff33`） | archived |
| SRC-089 | GUIDANCE | 希腊内政部（ΥΠΕΣ）：国籍法典编纂版（截至 2025-09-17，卷首注明仅供参考、以 ΦΕΚ 为准）；《归化的形式与实质条件》（最后更新 2026-01-30） | https://www.ypes.gr/wp-content/uploads/2025/09/20250917-KEI-NOMOS.pdf ；https://www.ypes.gr/wp-content/uploads/2026/02/Proypotheseis20260130.pdf | 见标题 | 2026-11-21 | `policy-sources/2025-09-17-gr-ypes-kei-codified.pdf`（sha256 `a3545245db1a0da28df1947df945be3b6111dd3c74715fe7679e2e6a52b9fa23`）；`policy-sources/2026-01-30-gr-ypes-naturalisation-requirements.pdf`（sha256 `631f06cbd885f72599ae2886d878b50464c3c09126fbcf66d73f3ed655c8b9a0`） | archived |
| SRC-090 | LAW | Ley 39/2015（Procedimiento Administrativo Común，行政程序法），BOE 合并文本 PDF（Última actualización 2024-11-06，73 页）：art. 30 期间计算 | https://www.boe.es/buscar/pdf/2015/BOE-A-2015-10565-consolidado.pdf | 2024-11-06 | 2026-11-22 | `policy-sources/2024-11-06-es-boe-ley39-2015.pdf`（sha256 `f92d4402b820d2af2dcf115832706210e984a5946218bae4a66650a52271417c`） | archived |
| SRC-091 | LAW | Irish Nationality and Citizenship Act 1956（爱尔兰国籍与公民法）法律改革委员会（LRC）编纂版（Updated to 12 June 2026，页首注明截至 2026-11-27 已收录全部已知生效的修改；PDF 40 页）：s15 入籍条件、s15A 配偶与民事伴侣、s15C 连续居住期内的缺席、s16A 不计入的居住；irishstatutebook 立法目录（Updated to 27 November 2026）中该法的修改与生效记录 | https://revisedacts.lawreform.ie/eli/1956/act/26/revised/en/html ；https://revisedacts.lawreform.ie/eli/1956/act/26/revised/en/pdf?annotations=true ；https://www.irishstatutebook.ie/eli/isbc/1956_26.html | 2026-06-12（LRC 编纂版）；2026-11-27（eISB 索引） | 2026-12-01 | `policy-sources/2026-06-12-ie-ina-1956-revised-checked-2026-11-27.html`（sha256 `d90883650235f2e6461b354004bc3b7af8ebda782b0af7bb58e704622db6f13c`）；`policy-sources/2026-06-12-ie-ina-1956-revised-checked-2026-11-27.pdf`（sha256 `c61aa975cd72fb966bab50084c8986de02a7aba7b33f25f43a9e505e4c192600`）；`policy-sources/2026-12-01-ie-isb-directory-ina-1956.html`（sha256 `f4bce7eea684b4ceec91450ea90f7f607f1d143721ad86257374c47874ac52f2`） | archived；dynamic（`policy-sources/2026-06-12-ie-ina-1956-revised-checked-2026-11-27.pdf`：页首 LRC 核对日随 eISB 更新，正文以同版 HTML 比较） |
| SRC-092 | LAW | Courts and Civil Law (Miscellaneous Provisions) Act 2023（No. 18 of 2023）s8：在 1956 年法插入 s15B–15E（含 s15C 缺席规则）；S.I. No. 389/2023 生效令（Part 2 自 2023-07-31 施行） | https://www.irishstatutebook.ie/eli/2023/act/18/section/8/enacted/en/html ；https://www.irishstatutebook.ie/eli/2023/si/389/made/en/pdf | 2023-07-05（法）；2023-07-28（生效令） | 2026-11-22 | `policy-sources/2023-07-05-ie-ccl-misc-act-2023-18-s8.html`（sha256 `fa288a81edeb8c75fe40279fb1a23d658faca205b7056e77ca19700727104fe0`）；`policy-sources/2023-07-28-ie-si-389-2023-commencement.pdf`（sha256 `28f3aea40387c5dd81c3c6c5b0afb380148c35836133ad8089f279237533494e`） | archived |
| SRC-093 | LAW | International Protection Act 2026（No. 9 of 2026）s295：给 1956 年法 s16A(1) 增加第 (d) 项不计入的期间；S.I. No. 244/2026 生效令（自 2026-06-12 施行） | https://www.irishstatutebook.ie/eli/2026/act/9/section/295/enacted/en/html ；https://www.irishstatutebook.ie/eli/2026/si/244/made/en/pdf | 2026-04-22（法）；2026-06-10（生效令） | 2026-11-22 | `policy-sources/2026-04-22-ie-ipa-2026-s295.html`（sha256 `82d8e5701d97683a5d87abe02bc13f3d51eab448dabb41c1e9bd1ed2187097bb`）；`policy-sources/2026-06-10-ie-si-244-2026-ipa-commencement.pdf`（sha256 `c7dc4a301c01ca57189778a5a78d404c674224964ef74b326ba26e00302cf751`） | archived |
| SRC-094 | LAW | Interpretation Act 2005（爱尔兰，No. 23 of 2005）原文 PDF（15 页）：s18(h) 期间的起止日、附表 Part 1 "month" 与 "year" 的定义 | https://www.irishstatutebook.ie/eli/2005/act/23/enacted/en/pdf | 2005-10-17 | 2026-11-22 | `policy-sources/2005-10-17-ie-interpretation-act-2005.pdf`（sha256 `f34058f992fc18b7c5ca9d0752140502717ee39884530caacc4adaef2a22bab9`） | archived |
| SRC-095 | GUIDANCE | 爱尔兰司法部移民服务署（ISD）：How to Become an Irish Citizen Guide（dateModified 2026-11-09）；Naturalisation Residency Calculator 页面（含 Guidelines，dateModified 2024-08-22）、计算器本体与逻辑脚本 global-new.js | https://www.irishimmigration.ie/how-to-become-an-irish-citizen-guide/ ；https://www.irishimmigration.ie/naturalisation-residency-calculator/ ；https://irishimmigration.ie/residency-calculator ；https://www.irishimmigration.ie/wp-content/calculator/global-new.js?OpenFileResource | 见标题 | 2026-11-22 | `policy-sources/2026-11-22-ie-isd-citizen-guide.html`（sha256 `813a65ad5e775b94decd7f2e5efc1910fe183250d59cf588f3fc893927693787`）；`policy-sources/2026-11-22-ie-isd-residency-calculator-page.html`（sha256 `70bb479a4623c1d66ed8f9c61d01a296fb254881c6aecf4041d6c041c10592a3`）；`policy-sources/2026-11-22-ie-isd-residency-calculator-app.html`（sha256 `fabc9b8410d927268d74d0fb1971752aa20128cfb47894b8b7312a416107d974`）；`policy-sources/2026-11-22-ie-isd-residency-calculator-global-new.js`（sha256 `a34215cd58255f5285b9d2c1f4f48ee85f6d1d84d0e237b4363d99ae54b070fb`） | archived |
| SRC-096 | GUIDANCE | ISD：Immigration permission/stamps（各类 Stamp 的条件与是否计入入籍，dateModified 2026-06-05）；Information on Stamp 4 upgrades for Employment Permit and Hosting Agreement holders（dateModified 2026-02-25）；Update to eligibility requirements for Stamp 4 upgrades（2024-04-03）；Attention eligible spouses and partners of General Employment Permit and Intra-Corporate Transferee Irish Employment Permit holders（2024-05-15）；Frequently asked questions for joining family（dateModified 2026-06-29）第 30 问 | https://www.irishimmigration.ie/registering-your-immigration-permission/information-on-registering/immigration-permission-stamps/ ；https://www.irishimmigration.ie/registering-your-immigration-permission/how-to-renew-your-current-permission/information-on-stamp-4-upgrades/ ；https://www.irishimmigration.ie/update-to-eligibility-requirements-for-stamp-4-upgrades/ ；https://www.irishimmigration.ie/attention-eligible-spouses-and-partners-of-general-employment-permit-and-intra-corporate-transferee-irish-employment-permit-holders/ ；https://www.irishimmigration.ie/coming-to-join-family-in-ireland/frequently-asked-questions-for-joining-family/ | 见标题 | 2026-11-22；通告与家庭团聚 FAQ 2026-11-23 | `policy-sources/2026-11-22-ie-isd-permission-stamps.html`（sha256 `eb3491c71ffe1a60c542b2459704f1ba8a3dba29ab26433649a1088860dd9ec5`）；`policy-sources/2026-11-22-ie-isd-stamp4-upgrades.html`（sha256 `d87a1b39526dd1e329f7d89558288355cb70aa6998f003508ec44bf5a8f77fcc`）；`policy-sources/2026-11-22-ie-isd-stamp4-upgrades-update-2024.html`（sha256 `da0ca662d70bfac8d19a1e2951411fb7518f399bc102d78c836b72697721d663`）；`policy-sources/2026-11-23-ie-isd-stamp1g-gep-ict-spouses-notice-2024.html`（sha256 `b798052e69f6552a634343aba3cbfde197a010d54b009d4d83761e949d6c2d77`）；`policy-sources/2026-11-23-ie-isd-joining-family-faq.html`（sha256 `e610bcd46ef33965f855a6b8414e8ed200e1b1efaa9de3fe791675b0343822c3`） | archived |
| SRC-097 | GUIDANCE | ISD：Without condition as to time（Stamp 5，dateModified 2026-07-27）；Stamp 5 申请表（editable，2026-02-23 版，PDF 12 页） | https://www.irishimmigration.ie/my-situation-has-changed-since-i-arrived-in-ireland/without-condition-as-to-time/ ；https://www.irishimmigration.ie/wp-content/uploads/2026/02/Without-Conditions-as-to-Time-Stamp-5-editable-23-02-2026.pdf | 2026-07-27；申请表 2026-02-23 | 2026-11-22；申请表 2026-11-23 | `policy-sources/2026-11-22-ie-isd-wcatt-stamp5.html`（sha256 `1b9d482396accddd7b67c5e7afe353f0e741a548c087368e4163286f9b2da4ca`）；`policy-sources/2026-02-23-ie-isd-wcatt-application-form.pdf`（sha256 `62fe594ff799e57c4cc4ba4052e6cc3f045be71cb204a66eace0a3adc3c6d58b`） | archived |
| SRC-098 | POLICY | General Scheme of the Irish Nationality and Citizenship (Amendment) Bill 2026（修法草案，22 页，2026-09-21 公布）与 gov.ie 发布页；政府批准优先起草的新闻稿（2026-09-09）；Oireachtas 新闻稿（2026-11-19 Joint Committee 开始立法前审查）。2026-12-14 已作为法案提交，条文有改动，见 SRC-826；不是现行法 | https://assets.gov.ie/static/documents/cadca21c/General_Scheme_of_the_Irish_Nationality_and_Citizenship_Amendment_Bill_2026.pdf ；https://www.gov.ie/en/department-of-justice-home-affairs-and-migration/publications/general-scheme-of-the-irish-nationality-and-citizenship-amendment-bill-2026/ ；https://www.gov.ie/en/department-of-justice-home-affairs-and-migration/press-releases/government-approval-secured-for-the-priority-drafting-of-the-irish-nationality-and-citizenship-amendment-bill-2026/ ；https://www.oireachtas.ie/en/press-centre/press-releases/20261119-joint-committee-on-justice-home-affairs-and-migration-to-meet-for-pre-legislative-scrutiny-of-the-general-scheme-of-the-irish-nationality-and-citizenship-amendment-bill-2026/ | 见标题 | 2026-11-22 | `policy-sources/2026-09-21-ie-general-scheme-ina-amendment-bill-2026.pdf`（sha256 `b70f57644046313290dabcc64651132d99c216c0726caf4c25f8601f0d9dd9ea`）；`policy-sources/2026-11-22-ie-govie-general-scheme-page.html`（sha256 `730d3d8fa72f4da717293137542c68ae810e4468704ba68385a4dae436c1547b`）；`policy-sources/2026-11-22-ie-govie-pr-ina-amendment-bill-2026.html`（sha256 `36c32ab741c7917a46bb1575462fac6955c32bd12bd45f240b5510c5f88acb67`）；`policy-sources/2026-11-22-ie-oireachtas-pls-ina-bill-2026.html`（sha256 `2aefb942eaf4974f02c5f5d047a65e27d9d54bd4516d1c74c055de2bb23b9e86`） | archived |
| SRC-100 | LAW | Aufenthaltsgesetz（AufenthG，德国居留法），gesetze-im-internet 现行汇编（BMJ 与 juris 发布，非约束性文本；Stand：zuletzt geändert durch Art. 5 G v. 22.10.2026, BGBl. 2026 I Nr. 318）：§ 9 定居许可、§§ 9a、9b 欧盟长期居留、§ 18c 技术工人与欧盟蓝卡定居、§ 26 Abs. 3 难民定居、§ 28 Abs. 2 德国人家属定居、§ 51 居留失效 | https://www.gesetze-im-internet.de/aufenthg_2004/BJNR195010004.html | 2026-10-22（最近修改法签署日） | 2026-11-22 | `policy-sources/2026-11-22-de-aufenthg-full.html`（sha256 `6f09b146a5c55050af4751504572e4397c5a041efc2435c8302242036533d92a`） | archived |
| SRC-101 | LAW | Staatsangehörigkeitsgesetz（StAG，德国国籍法），gesetze-im-internet 现行汇编（Stand：Zuletzt geändert durch Art. 3 G v. 21.7.2026, BGBl. 2026 I Nr. 221）：§ 9 德国人配偶入籍、§ 10 一般入籍（Abs. 3 已删除）、§ 12b 居住中断、§ 35a 入籍 Sperrfrist、§ 40a 过渡规定 | https://www.gesetze-im-internet.de/stag/BJNR005830913.html | 2026-07-21（最近修改法签署日） | 2026-11-22 | `policy-sources/2026-11-22-de-stag-full.html`（sha256 `5539ac4ccb8cac6ac615d677c492c5d98a0e4edd6d0c98e27d40ce184bf31156`） | archived |
| SRC-102 | LAW | 德国期间计算：BGB § 187 Fristbeginn、§ 188 Fristende、§ 191 Berechnung von Zeiträumen；VwVfG § 31 Fristen und Termine（gesetze-im-internet 单条页面） | https://www.gesetze-im-internet.de/bgb/__187.html ；https://www.gesetze-im-internet.de/bgb/__188.html ；https://www.gesetze-im-internet.de/bgb/__191.html ；https://www.gesetze-im-internet.de/vwvfg/__31.html | —（单条页面无版本日） | 2026-11-22 | `policy-sources/2026-11-22-de-bgb-187.html`（sha256 `8a1f3c70ceb349b44b3f995bf7d3ffc26d7a2b512ea77c384eb87c44cd961369`）；`policy-sources/2026-11-22-de-bgb-188.html`（sha256 `b80b9e0feb801a7e7b984b5294e37bba247080a1122b7af59d4dab21ebbd807e`）；`policy-sources/2026-11-22-de-bgb-191.html`（sha256 `30e5ed07deb62753f108e27c6a5bfecc90f01c3bc28704b833c9c15a38fb0538`）；`policy-sources/2026-11-22-de-vwvfg-31.html`（sha256 `80c85b5876c22e6aa1a19ecfa943a00a281f05336e148fe95a4201ff4e278345`） | archived |
| SRC-103 | LAW | Asylgesetz § 55 Aufenthaltsgestattung（gesetze-im-internet 单条页面，GEAS 改造后的现行文本）：Abs. 3 庇护程序期间只在获承认或获国际保护后计入 | https://www.gesetze-im-internet.de/asylvfg_1992/__55.html | —（单条页面无版本日） | 2026-11-22 | `policy-sources/2026-11-22-de-asylg-55.html`（sha256 `88da857fd21bb069fbf953d6b2d48c828a43ab8e89589ac5e15641dd3d0286fc`） | archived |
| SRC-104 | LAW | 取消 3 年快速入籍：已公布法令 BGBl. 2025 I Nr. 256（Gesetz zur Änderung des Staatsangehörigkeitsgesetzes sowie weiterer Vorschriften，2025-10-27 签署、2025-10-29 公布，本次已补入公报原文）；议会草案 BT-Drs. 21/537（政府草案及理由）；BMI 立法程序页（进度与公布日）；部长讲话 Bulletin Nr. 89-5（内政部长 2025-10-08 在联邦议院，只作背景） | https://dserver.bundestag.de/btd/21/005/2100537.pdf ；https://www.bmi.bund.de/SharedDocs/gesetzgebungsverfahren/DE/VII5/gesetz-6-aenderung-des-staatsangehoerigkeitsrechts.html ；https://www.bundesregierung.de/resource/blob/975954/2388128/f26afadd67ac33455496c4e532b4afcc/89-5-bmi-aenderung-staatsangehoerigeitsrecht-bt-data.pdf?download=1 ；https://www.recht.bund.de/bgbl/1/2025/256/VO.html （入口页未单独存档） ；https://www.recht.bund.de/bgbl/1/2025/256/regelungstext.pdf?__blob=publicationFile&v=3 | 2025-06-23；2025-10-08；公布 2025-10-29 | 2026-11-22；公报原文 2026-11-23 | `policy-sources/2025-06-23-de-bt-drs-21-537-stag-entwurf.pdf`（sha256 `98fa18c46c5ef381e7178af5f54ab8350b4302315edbbdb0d864fe6d8808af54`）；`policy-sources/2026-11-22-de-bmi-gesetzgebung-stag-2025.html`（sha256 `45022a73049f34c6f906dd0cfe0a3909dda6db58de0e6fc2e64a02eae99364dd`）；`policy-sources/2025-10-08-de-breg-bulletin-89-5-stag.pdf`（sha256 `69e1db0aad2a36560df46040295f11ca8dcea0ca3242a7af276e6c3cd4e73ba4`）；`policy-sources/2026-11-23-de-bundesgesetzblatt-2025-256.pdf`（sha256 `4cc6e0230eb43983978d74f57dd246aaca97fcdb778d84d6219961b464c4d00c`） | archived；dynamic（`policy-sources/2026-11-22-de-bmi-gesetzgebung-stag-2025.html`：bmi.bund.de 先跳转到 cookie 检查页并返回 HTTP 400，需在浏览器中核对） |
| SRC-105 | LAW | 国籍法现代化法（StARModG）：已公布法令 BGBl. 2024 I Nr. 104（2024-06-27 施行，本次已补入公报原文）；议会草案 BT-Drs. 20/9044（政府草案，含 § 12b 修改理由） | https://dserver.bundestag.de/btd/20/090/2009044.pdf ；https://www.recht.bund.de/bgbl/1/2024/104/VO.html （入口页未单独存档） ；https://www.recht.bund.de/bgbl/1/2024/104/regelungstext.pdf?__blob=publicationFile | 2023-11-01 | 2026-11-22；公报原文 2026-11-23 | `policy-sources/2023-11-01-de-bt-drs-20-9044-starmodg-entwurf.pdf`（sha256 `db7fdf4bd2a95fe83473a9668b508f72232c0dc838c3401fec8b5c5b4315a30d`）；`policy-sources/2026-11-23-de-bundesgesetzblatt-2024-104.pdf`（sha256 `f83b710a968ef811c12aa65355094377f0e18d77d816ac1e4ef187a1caffe050`） | archived |
| SRC-106 | GUIDANCE | BMI《Anwendungshinweise zum Staatsangehörigkeitsgesetz》（AH-StAG 2025，Stand 1. Mai 2025，146 页；早于 § 10 Abs. 3 删除；计入的合法居留见 Nr. 4.3.1 Rdn. 6，p11） | https://www.bmi.bund.de/SharedDocs/downloads/DE/veroeffentlichungen/themen/verfassung/staatsangehoerigkeit/2505_anwendungshinweise-staatsangehoerigkeit.pdf?__blob=publicationFile&v=6 | 2025-05-01 | 2026-11-22 | `policy-sources/2025-05-01-de-bmi-anwendungshinweise-stag.pdf`（sha256 `95dc87965f3c604f1e00c18bb3d531fef4d293e366ca1096a486a6f227a4ecd6`） | archived；dynamic（bmi.bund.de 先跳转到 cookie 检查页并返回 HTTP 400，需在浏览器中核对） |
| SRC-107 | GUIDANCE | BMI《Anwendungshinweise zum Fachkräfteeinwanderungsgesetz》更新版（按 2024-06-01 起的法律状态，277 页；Nr. 20b.1.1.11.2（p205）：AsylG § 55 Abs. 3 下，庇护申请被拒绝或撤回的，那段时间不计） | https://www.bmi.bund.de/SharedDocs/downloads/DE/veroeffentlichungen/themen/migration/anwendungshinweise-fachkraefteeinwanderungsgesetz.pdf?__blob=publicationFile&v=5 | 2024-05-28（PDF 生成日） | 2026-11-22 | `policy-sources/2024-05-28-de-bmi-anwendungshinweise-feg.pdf`（sha256 `c5ae086f09bab3d3972f53cc3fc70ad1c30f868dfbeb6dd6a86e96e90b7d49df`） | archived；dynamic（bmi.bund.de 先跳转到 cookie 检查页并返回 HTTP 400，需在浏览器中核对） |
| SRC-108 | GUIDANCE | Allgemeine Verwaltungsvorschrift zum Aufenthaltsgesetz（AVwV-AufenthG，2009-10-26，GMBl 2009 Nr. 42–61，390 页；条文编号按 2009 年版，部分过时） | https://www.verwaltungsvorschriften-im-internet.de/pdf/BMI-MI3-20091026-SF-A001.pdf | 2009-10-26 | 2026-11-22 | `policy-sources/2009-10-26-de-avwv-aufenthg.pdf`（sha256 `c6e02d7c930e6a2492370f2a1a367bb6fddfb9104eec6af426fd9baf730b2777`） | archived |
| SRC-109 | GUIDANCE | BAMF 页面：In Deutschland niederlassen；Einbürgerung；Die Blaue Karte EU（页面标注 18.11.2023） | https://www.bamf.de/DE/Themen/MigrationAufenthalt/ZuwandererDrittstaaten/Migrathek/Niederlassen/niederlassen-node.html ；https://www.bamf.de/DE/Themen/Integration/ZugewanderteTeilnehmende/Einbuergerung/einbuergerung-node.html ；https://www.bamf.de/DE/Themen/MigrationAufenthalt/ZuwandererDrittstaaten/Migrathek/BlaueKarteEU/blauekarteeu-node.html | 见标题 | 2026-11-22；部分快照 2026-12-13 | `policy-sources/2026-12-13-de-bamf-niederlassen.html`（sha256 `7f5cfd5f4d2c937fca2be9576cc669d7ca183b1963291c884118ef5f9be9aca8`）；`policy-sources/2026-11-22-de-bamf-einbuergerung.html`（sha256 `d00ce9603e516dd06cf981979829aedb65273a1c2f8bf0356b445cc568edb2b9`）；`policy-sources/2026-12-13-de-bamf-blaue-karte.html`（sha256 `823bc5b5640b9050c92b4e439bf3bf7560952fca59a6c982b373aa77acda2f92`） | archived；dynamic（`policy-sources/2026-11-22-de-bamf-einbuergerung.html`：页面上 BAMF 考试评分进度"Tests bis Prüfungsdatum"的日期每周更新，需定期在浏览器中核对正文）|
| SRC-110 | LAW | 出入国管理及び難民認定法（昭和26年政令第319号，入管法），e-Gov 法令 API 现行版（2026-12-18 修订，revision 326CO0000000319_20261218_508AC0000000098；本则自 2026-10-01 施行版未变）：第22条 永住許可、第26条 再入国許可、第26条の2 みなし再入国許可 | https://laws.e-gov.go.jp/api/2/law_data/326CO0000000319?response_format=xml&law_full_text_format=xml （法令页面：https://laws.e-gov.go.jp/law/326CO0000000319 ） | 2026-12-18 | 2026-11-22；2026-12-21 刷新 | `policy-sources/2026-12-18-jp-egov-nyukanho-current.xml`（sha256 `e6a876aba97af1957699152ec9d88f8b75296aca67f58a6ea5cda4db618ccb82`） | archived |
| SRC-111 | LAW | 国籍法（昭和25年法律第147号），e-Gov 法令 API 现行版（2025-06-01 施行，revision 325AC0000000147_20250601_504AC0000000068，无未施行修订）：第5条 一般帰化、第7条 日本国民の配偶者、第10条 効力 | https://laws.e-gov.go.jp/api/2/law_data/325AC0000000147?response_format=xml&law_full_text_format=xml （法令页面：https://laws.e-gov.go.jp/law/325AC0000000147 ） | 2025-06-01 | 2026-11-22 | `policy-sources/2025-06-01-jp-egov-kokusekiho-current.xml`（sha256 `8352a646463941948557fbaf3078826c532733546d35d014070f136bcd67e9ee`） | archived |
| SRC-112 | LAW | 日本的期间、年龄与行政机关休日：民法（明治29年法律第89号）现行版（2026-06-24 施行，revision 129AC0000000089_20260624_508AC0000000045）第138–143条 期間の計算；年齢計算ニ関スル法律（明治35年法律第50号）；行政機関の休日に関する法律（昭和63年法律第91号）第1–2条；国民の祝日に関する法律（昭和23年法律第178号）第2–3条；国立天文台暦計算室 暦要項「国民の祝日」2019–2027 年（各年前一年 2 月发表，2019–2021 年按特别法改订）；国立天文台 FAQ「何年後かの春分の日・秋分の日はわかるの？」（2020–2050 年春分日、秋分日的计算预测） | https://laws.e-gov.go.jp/api/2/law_data/129AC0000000089?response_format=xml&law_full_text_format=xml ；https://laws.e-gov.go.jp/api/2/law_data/135AC1000000050?response_format=xml&law_full_text_format=xml ；https://laws.e-gov.go.jp/api/2/law_data/363AC0000000091?response_format=xml&law_full_text_format=xml ；https://laws.e-gov.go.jp/api/2/law_data/323AC1000000178?response_format=xml&law_full_text_format=xml ；https://eco.mtk.nao.ac.jp/koyomi/yoko/2025/rekiyou251.html ；https://eco.mtk.nao.ac.jp/koyomi/yoko/2026/rekiyou261.html ；https://eco.mtk.nao.ac.jp/koyomi/yoko/2027/rekiyou271.html ；https://eco.mtk.nao.ac.jp/koyomi/yoko/2022/rekiyou221.html ；https://eco.mtk.nao.ac.jp/koyomi/yoko/2023/rekiyou231.html ；https://eco.mtk.nao.ac.jp/koyomi/yoko/2024/rekiyou241.html ；https://www.nao.ac.jp/faq/a0301.html ；https://eco.mtk.nao.ac.jp/koyomi/yoko/2019/rekiyou191.html ；https://eco.mtk.nao.ac.jp/koyomi/yoko/2020/rekiyou201.html ；https://eco.mtk.nao.ac.jp/koyomi/yoko/2021/rekiyou211.html （法令页面：https://laws.e-gov.go.jp/law/129AC0000000089 ；https://laws.e-gov.go.jp/law/135AC1000000050 ；https://laws.e-gov.go.jp/law/363AC0000000091 ；https://laws.e-gov.go.jp/law/323AC1000000178 ） | 民法 2026-06-24；年齢計算 1902-12-22；休日法 1992-05-01；祝日法 2020-01-01；暦要項 2021-02-01、2022-02-01、2023-02-01、2024-02-01、2025-02-03、2026-02-02；FAQ 无日期；暦要項 2019、2020 改订 2019-04-01，2021 改订 2020-12-04 | 2026-11-22（休日法、祝日法、暦要項、FAQ 2026-11-23） | `policy-sources/2026-06-24-jp-egov-minpo-current.xml`（sha256 `3592e3eee095f23d9e7ea8b9c2cb6fc29bb3c8fad6f9e785a92d170cc8f2c9ce`）；`policy-sources/1902-12-22-jp-egov-nenrei-keisan-ho.xml`（sha256 `60b074357e0090bdb586affe1287dffafe94f0bf2c5ab07bd20992c07cae79b6`）；`policy-sources/1992-05-01-jp-egov-gyosei-kyujitsu-ho.xml`（sha256 `13ece711a44096fe2f5b3dfa0030482d9a224e5193bed02ba74f095a71f13f5f`）；`policy-sources/2020-01-01-jp-egov-shukujitsu-ho.xml`（sha256 `d640adc9123c00b4d7029c901892cd4a3dc316474a3e4a15d900f8d39f62a69f`）；`policy-sources/2024-02-01-jp-naoj-rekiyou-2025.html`（sha256 `9a581f3df83e346b3fde114225acd10205d41493ce10835c24459f8a28390012`）；`policy-sources/2025-02-03-jp-naoj-rekiyou-2026.html`（sha256 `c68075b1fbaa14e5e0c97d253bc692e7d7739c8cbf57ec710d8f697d48d8c19d`）；`policy-sources/2026-02-02-jp-naoj-rekiyou-2027.html`（sha256 `37e0a0a1dc54e32b926c7a9f07c96a9804d2406a96613f992bb247c86ee93e35`）；`policy-sources/2021-02-01-jp-naoj-rekiyou-2022.html`（sha256 `5810219a6cf7c1da82ff40addb38657559505f688b88d70423921ce1f24052c8`）；`policy-sources/2022-02-01-jp-naoj-rekiyou-2023.html`（sha256 `f6c2ab031542f74fa78be1160657395c25bf871e2ead2327de8a0e4a6861b0ea`）；`policy-sources/2023-02-01-jp-naoj-rekiyou-2024.html`（sha256 `90ab3724734e8da2ccf152b12e81c223ba39cb286e1cd2371e46c44d83993d4d`）；`policy-sources/2026-11-23-jp-naoj-future-equinox.html`（sha256 `078ceb9a5e11c0501aae9563e2914626efbb629f52fe4b9a5cc878583819a703`）；`policy-sources/2019-04-01-jp-naoj-rekiyou-2019.html`（sha256 `624049bd685885d91b0236d5299c07d59f44612556a677545404bccfbc8cf648`）；`policy-sources/2019-04-01-jp-naoj-rekiyou-2020.html`（sha256 `8f7b547c32711058fd39ab634606b9b05dfc09188e8bdc7c443787e82563a110`）；`policy-sources/2020-12-04-jp-naoj-rekiyou-2021.html`（sha256 `97d56fe1984179314db70077347578b6b5f16f013255169bdbaee9eba323f328`） | archived |
| SRC-113 | GUIDANCE | 出入国在留管理庁「永住許可に関するガイドライン（令和８年２月２４日改訂）」：2027-03-31 前递交的永住申请适用 | https://www.moj.go.jp/isa/applications/resources/nyukan_nyukan50.html | 2026-02-24 | 2026-11-22 | `policy-sources/2026-02-24-jp-isa-pr-guideline-r8-02-24.html`（sha256 `dc651b474cd821ff7698540c89ede0fcf2e0cc8d340535e6becae081a873f198`） | archived |
| SRC-114 | GUIDANCE | 出入国在留管理庁「永住許可に関するガイドライン（令和８年１０月１日改定）」HTML 与 PDF（13 页），2027-04-01 起递交的申请适用；「永住許可（入管法第22条）」页的【お知らせ】ガイドラインの適用について（令和８年１０月１日掲載） | https://www.moj.go.jp/isa/10_00279.html ；https://www.moj.go.jp/isa/content/001471577.pdf ；https://www.moj.go.jp/isa/applications/procedures/eizyuu_00001.html | 2026-10-01 | 2026-11-22 | `policy-sources/2026-10-01-jp-isa-pr-guideline-r8-10-01.html`（sha256 `46b260c118336e4c87430923455d86e0af1d42d0437816bfebafbe8afa41f3bf`）；`policy-sources/2026-10-01-jp-isa-pr-guideline-r8-10-01.pdf`（sha256 `709e0683c827dfd973f368765e81e2d4018699761b9e831effc53e5de84411c1`）；`policy-sources/2026-10-01-jp-isa-pr-guideline-application-notice.html`（sha256 `d03f3c6b433e020258abea81ed69cc2d9d6babe3e306831fb34fcb6bb79917f9`） | archived |
| SRC-115 | GUIDANCE | e-Gov パブリック・コメント「永住許可に関するガイドライン案改定に係る意見募集の結果」（案件番号 315000140）別紙：意見の概要と出入国在留管理庁の考え方（PDF 8 页） | https://public-comment.e-gov.go.jp/pcm/download?seqNo=0000321729 （案件页面：https://public-comment.e-gov.go.jp/pcm/1040?CLASSNAME=PCM1040&id=315000140&Mode=1 ） | 2026-10-01 | 2026-11-22 | `policy-sources/2026-10-01-jp-egov-pcm-pr-guideline-annex.pdf`（sha256 `63b0cba5f38bf04f9979fb3bee382d004b55243c529c4bff3de2c1b41537edf5`） | archived |
| SRC-116 | GUIDANCE | 出入国在留管理庁：「再入国許可（入管法第26条）」与「みなし再入国許可（入管法第26条の2）」说明页；「『永住許可に関するガイドライン』における『継続在留要件』の取扱いについて」（令和2年8月5日，令和4年10月7日更新）；法務省入国管理局「永住者の在留資格について」（平成30年9月，7 页）；出入国在留管理庁「出入国審査・在留審査Q&A」（Q61 更新申请中的再入国） | https://www.moj.go.jp/isa/immigration/procedures/sainyukoku_00002.html ；https://www.moj.go.jp/isa/immigration/procedures/minashisainyukoku_00001.html ；https://www.moj.go.jp/isa/content/930006016.pdf ；https://www.moj.go.jp/isa/content/930003741.pdf ；https://www.moj.go.jp/isa/immigration/faq/kanri_qa.html | 说明页与 Q&A 无日期；继续在留 2022-10-07；永住者 2018-09 | 2026-11-22（Q&A 2026-11-23）；Q&A 2026-12-11、2026-12-29 刷新 | `policy-sources/2026-11-22-jp-isa-reentry.html`（sha256 `b7df131165226b0ed09d3c13e5695269705df909907a421e85d323a0ce3d016b`）；`policy-sources/2026-11-22-jp-isa-minashi-reentry.html`（sha256 `4662997bea8003b5a79ef9dc5be0f80a9243efd2deb9b5ef0ce9541d56dc96f9`）；`policy-sources/2022-10-07-jp-isa-pr-continuity-covid-notice.pdf`（sha256 `90af7dd784b23a3c4e6be04f0d6280fc5871e6f200670c370881198ad1a7dd84`）；`policy-sources/2018-09-14-jp-moj-pr-status-overview.pdf`（sha256 `3c014419995f91f47e407c43d8f6bb9e8b6e1602f95e5133545aed2026f148b3`）；`policy-sources/2026-12-29-jp-isa-immigration-qa.html`（sha256 `f59dfa7be66d695eaa178835beebf11f25bc52cbf7b94e042f4d9b3b6604dc54`） | archived |
| SRC-117 | GUIDANCE | 法務省民事局「国籍Q&A」（Q9 帰化の条件）；法務省リーフレット「帰化による日本国籍の取得」（2 页，无日期） | https://www.moj.go.jp/MINJI/minji78.html ；https://www.moj.go.jp/content/001459013.pdf | Q&A 页无日期；リーフレット无日期 | 2026-11-22 | `policy-sources/2026-11-22-jp-moj-nationality-qa.html`（sha256 `fb224a19a5cfec24f22efe59adc22efbf33d5eaf4662f544b7cff15d86b43af0`）；`policy-sources/2026-11-22-jp-moj-kika-leaflet.pdf`（sha256 `2ba4e6e1236c908db8ee58d234b44d720717335549a1b4b36d25d313fb76fb78`） | archived |
| SRC-118 | POLICY | 帰化审查运用的变更（2026-04-01 起原则 10 年在留）：法務大臣閣議後記者会見の概要（令和8年3月27日）；参議院 答弁書（内閣参質二二一第九一号，2026-07-28）；参議院法務委員会第4号（2026-04-14）政府参考人发言 No.120（国会会議録検索システム API） | https://www.moj.go.jp/hisho/kouhou/hisho08_00706.html ；https://www.sangiin.go.jp/japanese/joho1/kousei/syuisyo/221/touh/t221091.htm ；https://kokkai.ndl.go.jp/api/speech?issueID=122115206X00420260414&speechNumber=120&recordPacking=json | 2026-03-27；2026-07-28；2026-04-14 | 2026-11-22 | `policy-sources/2026-03-27-jp-moj-minister-press-kika.html`（sha256 `75c35583e267513f6f4a163374645767b5db3705ed0688316724c04b96bbb21f`）；`policy-sources/2026-07-28-jp-sangiin-answer-221-91-kika.htm`（sha256 `1e594bd61ee39aee6a92daa3f288c9c4cbf56807ef797676f1ca79c079331318`）；`policy-sources/2026-04-14-jp-ndl-sangiin-homu-speech120.json`（sha256 `1770a0a52210ccb542e84e210c6c4f705928ffcc73c2c422cf8e1c923f9f054c`） | archived |
| SRC-119 | GUIDANCE | 出入国在留管理庁「永住許可申請」手续页（手続根拠、申請期間、申請提出者、受付時間、手数料、標準処理期間）；在留申請オンラインシステム「オンラインで申請可能な申請種別及び在留資格（対象範囲）」（2026-01-05 時点，3 页） | https://www.moj.go.jp/isa/applications/procedures/16-4.html ；https://www.moj.go.jp/isa/content/001351658.pdf | 页面无日期；对象范围 2026-01-05 | 2026-11-22（对象范围 2026-11-23） | `policy-sources/2026-11-22-jp-isa-pr-application-page.html`（sha256 `bb207e27e84ea3b6c0d596516d3e9c73d258b4a054a38f6de6b60de662e0b7ff`）；`policy-sources/2026-01-05-jp-isa-online-scope.pdf`（sha256 `b5e5d38f577f0eec672e75454727c3fb3057187d4ea7b4a6af67cdac2416c1b1`） | archived |
| SRC-120 | LAW | Lei Orgânica n.º 1/2026（2026-05-18 公布、05-19 施行，修改 Lei 37/81 国籍法并在附件全文重新公布；DR 1.ª série n.º 95/2026，19 页）；同日 Declaração de Retificação n.º 17/2026/1（只更正第 6 条第 11 款）：art. 6 入籍年限、art. 15 合法居留与区间、LO 第 5 条废止旧 art. 15 n.º 4、第 7 条在审程序适用旧法、第 8 条施行日 | https://files.diariodarepublica.pt/1s/2026/05/09500/0000200020.pdf ；https://files.diariodarepublica.pt/1s/2026/05/09500/0002100021.pdf | 2026-05-18 | 2026-11-22 | `policy-sources/2026-05-18-pt-lo-1-2026-dr95.pdf`（sha256 `888ab695663747cedf12b6fba5f3203893339a1288910862b5c22fcebbba5edb`）；`policy-sources/2026-05-18-pt-dr-retificacao-17-2026.pdf`（sha256 `bc938042d022cdbdf8f7df7e31bfe23ce0ecfa35a8601ad99bcfd1df9704057a`） | archived |
| SRC-121 | LAW | Lei Orgânica n.º 1/2024（2024-04-01 施行，第 10 次修改 Lei 37/81 并全文重新公布；DR 1.ª série n.º 46/2024，18 页）：2026-05-19 仍在审理的入籍申请适用的旧法文本（5 年、15 年区间、自申请居留许可之日起算） | https://files.diariodarepublica.pt/1s/2024/03/04600/0000200019.pdf | 2024-03-05 | 2026-11-22 | `policy-sources/2024-03-05-pt-lo-1-2024-dr46.pdf`（sha256 `480af017a03ea63f00b085864ed111f4cb2abd9e035c6aabd045ae6a120a4786`） | archived |
| SRC-122 | LAW | 宪法法院 Acórdão n.º 1133/2025（对国籍法修改法令 Decreto 17/XVII 的预防性审查）：废止旧 art. 15 n.º 4 合宪，取得居留证件即开始计算 | https://www.tribunalconstitucional.pt/tc/acordaos/20251133.html | 2025-12-15 | 2026-11-22 | `policy-sources/2025-12-15-pt-tc-acordao-1133-2025.html`（sha256 `64790a2c7d695a93ebe722dce22f2f13bbe7551aff888a47f37f5dee9f8a037b`） | archived |
| SRC-123 | LAW | Lei n.º 23/2007（外国人入境、居留法）：Lei n.º 18/2022 附件全文重新公布（DR 164/2022，136 页）及其后修改 Lei n.º 56/2023、Lei n.º 9/2025、Lei n.º 61/2025、Lei n.º 62/2026（2026-09-11 施行）：art. 3 定义、4 适用范围、74–80 居留许可与永久居留、85 注销、90-A 黄金签证（ARI）、91–92 与 107 学习和家属许可的期限、125–126、131 欧盟长期居民 | https://files.diariodarepublica.pt/1s/2022/08/16400/0000200137.pdf ；https://files.diariodarepublica.pt/1s/2023/10/19400/0000200050.pdf ；https://files.diariodarepublica.pt/1s/2025/02/03100/0000600014.pdf ；https://files.diariodarepublica.pt/1s/2025/10/20400/0000900017.pdf ；https://files.diariodarepublica.pt/1s/2026/09/17600/0006000111.pdf | 见标题 | 2026-11-22 | `policy-sources/2022-08-25-pt-lei-18-2022-dr164.pdf`（sha256 `9ebf2755905e9bef5a438edc8e69660189b064c53ee177129796a83b4e63ca2a`）；`policy-sources/2023-10-06-pt-lei-56-2023-dr194.pdf`（sha256 `c96d87415f71fce5e8ab29bfd246928c63824932b584656dd43c83582b30c4d3`）；`policy-sources/2025-02-13-pt-lei-9-2025-dr31.pdf`（sha256 `6e88f32f41e8c1bc7cdaae3189487b7d3965de0a4df00f60b5c023f903223e0a`）；`policy-sources/2025-10-22-pt-lei-61-2025-dr204.pdf`（sha256 `58297d7ff24defc529a9e754c732aa0373660f031a6aa8376e1fe6882300fdd5`）；`policy-sources/2026-09-10-pt-lei-62-2026-dr176.pdf`（sha256 `3fe455addb53dbe742e0d92ad08db0f7752fc84c3ea004f222cea41c21337a28`） | archived |
| SRC-124 | LAW | Decreto Regulamentar n.º 15-A/2015（向 Decreto Regulamentar 84/2007 增设第 65-A 至 65-J 条并全文重新公布；DR 171/2015 1.º suplemento，37 页）：art. 65-B 投资维持期起算、art. 65-C 黄金签证最低停留 | https://files.diariodarepublica.pt/1s/2015/09/17101/0000200038.pdf | 2015-09-02 | 2026-11-22 | `policy-sources/2015-09-02-pt-dr-15-a-2015-dr171.pdf`（sha256 `4587bbe827ea10af5a9b44b46ab21416834e57f2616bfd759da6160af99f1118`） | archived |
| SRC-125 | GUIDANCE | 里斯本检察院（PGD Lisboa）编纂版（非官方公报文本，仅交叉核对）：Decreto Regulamentar 84/2007（列至 DR 1/2024）art. 63 续期；Código Civil art. 279、296 期间计算 | https://www.pgdlisboa.pt/leis/lei_print_articulado.php?nid=940&tabela=leis ；https://www.pgdlisboa.pt/leis/lei_print_articulado.php?nid=775&tabela=leis | 见标题 | 2026-11-22；2026-12-29 刷新 Código Civil | `policy-sources/2026-11-22-pt-pgdlisboa-dr-84-2007-consolidado.html`（sha256 `8c0509aba4b9cf5f98fcb0f0f39742d91917e6500626ddd2302cd4a5f6a1f49f`）；`policy-sources/2026-12-29-pt-pgdlisboa-codigo-civil.html`（sha256 `74f1694a1f9c16af24ddc14cd39aec1d03da9c5aec43e75be40cb2fabbec800c`） | archived |
| SRC-126 | GUIDANCE | AIMA（移民与庇护署）页面：投资居留许可 ARI（art. 90-A）、永久居留（art. 80）、欧盟长期居民 ERLD（art. 125）；《Esclarecimento: Direito de Residência》（2025-10-17） | https://aima.gov.pt/pt/viver/autorizacao-de-residencia-para-investimento-art-90-o-a ；https://aima.gov.pt/pt/viver/autorizacao-de-residencia-permanente-art-80-o ；https://aima.gov.pt/pt/viver/aquisicao-do-estatuto-de-residente-de-longa-duracao-erld-art-125-o ；https://aima.gov.pt/pt/noticias/direito-de-residencia | 见标题 | 2026-11-22 | `policy-sources/2026-11-22-pt-aima-ari-art-90-a.html`（sha256 `759f939a21c33b9a228b1f85146c37b65db06127d8f3c6378474fd9465197d37`）；`policy-sources/2026-11-22-pt-aima-ar-permanente-art-80.html`（sha256 `739864b9a7789f04abe2502b87d991cd6b89bee22b381518a73a0aa6a8ad04ef`）；`policy-sources/2026-11-22-pt-aima-erld-art-125.html`（sha256 `188f74257278bb429fe5977e8ee73c6fddeb3c7fc966f0ab1756ad553c4f9f5e`）；`policy-sources/2025-10-17-pt-aima-direito-de-residencia.html`（sha256 `93937c52620f1a21cf5acce152f5850131b5483b073ef67ed4d9dd07785cb036`） | archived；dynamic（服务器不发送中间证书，脚本无法校验 TLS，需在浏览器中核对） |
| SRC-127 | GUIDANCE | 葡萄牙政府关于新国籍法的说明：司法部新闻《Lei da Nacionalidade: novas regras entram em vigor a 19 de maio》（2026-05-19）；司法部入籍指南《Reside legalmente em Portugal há pelo menos 5 anos》（2026-11-22 抓取，仍按旧法写 5 年，已过时）；部长会议公报（2026-10-29，第 2 项通过国籍条例 Decreto-Lei） | https://justica.gov.pt/Noticias/Lei-da-Nacionalidade-novas-regras-entram-em-vigor-a-19-de-maio ；https://justica.gov.pt/Como-obter-nacionalidade-portuguesa/Reside-legalmente-em-Portugal-ha-pelo-menos-5-anos ；https://www.portugal.gov.pt/pt/gc25/governo/comunicados-do-conselho-de-ministros/comunicado-do-conselho-de-ministros-de-29-de-outubro-de-2026 | 见标题 | 2026-11-22 | `policy-sources/2026-05-19-pt-justica-noticia-lei-nacionalidade.html`（sha256 `667814f2bcfdc424689f8bd24dcf4378abfdd7124d8f2402a30116a395183c4a`）；`policy-sources/2026-11-22-pt-justica-guia-reside-5-anos.html`（sha256 `1eb2c2027170a3a4f7d5f4458e08e7ac42096c08fb12b3220d3e4708cfc702d4`）；`policy-sources/2026-10-29-pt-gov-comunicado-cm.html`（sha256 `7e5d433eed2dba88a608d27a9712b2966e14637a3f0601e31e50ddd8fffd2f1e`） | archived；dynamic（`policy-sources/2026-05-19-pt-justica-noticia-lei-nacionalidade.html`、`policy-sources/2026-11-22-pt-justica-guia-reside-5-anos.html`：司法部网站的防火墙拒绝脚本访问，返回 HTTP 517；任务 281 起网站不再引用这两页，不用再核对） |
| SRC-150 | LAW | 入籍 Sperrfrist（StAG § 35a）：已公布法令 BGBl. 2025 I Nr. 364（Gesetz zur Bestimmung sicherer Herkunftsstaaten durch Rechtsverordnung und zur Abschaffung des anwaltlichen Vertreters bei Abschiebehaft und Ausreisegewahrsam，2025-12-22 签署、2025-12-23 公布，4 页）第 3 条、第 7 条；更正 BGBl. 2026 I Nr. 49（2026-02-25 签署、2026-02-27 公布，1 页）；议会材料 BT-Drs. 21/3079（内政委员会决议建议与报告，2025-12-03，16 页，含 § 35a 理由） | https://www.recht.bund.de/bgbl/1/2025/364/regelungstext.pdf?__blob=publicationFile ；https://www.recht.bund.de/bgbl/1/2026/49/regelungstext.pdf?__blob=publicationFile ；https://dserver.bundestag.de/btd/21/030/2103079.pdf | 公布 2025-12-23；更正公布 2026-02-27；BT-Drs. 2025-12-03 | 2026-11-29 | `policy-sources/2026-11-29-de-bundesgesetzblatt-2025-364.pdf`（sha256 `6a8303dfc6d4a1776da0ec1bc0e11ad02c29a065e6c98c254345a14b34b2cedd`）；`policy-sources/2026-11-29-de-bundesgesetzblatt-2026-49.pdf`（sha256 `6959ffe318ab208d1991668788bd1e8a18e3e64ba647f551d0edb80e91a10506`）；`policy-sources/2025-12-03-de-bt-drs-21-3079-sperrfrist.pdf`（sha256 `c0b1fa7bc4d15c6fa9e04c537c0309ba81e50feb074e8fb560faea17629f0a34`） | archived |
| SRC-410 | LAW | Aufenthaltsverordnung（签发、处理、证件收费及境内申请） | https://www.gesetze-im-internet.de/aufenthv/BJNR294510004.html | 见法令版本或页面 | 2026-11-23 | `policy-sources/2026-11-23-de-aufenthv.html`（sha256 `f59699a4f234c135525b15508d7a738fbd2b96ce203f04f4dde6aff3b43c9368`） | archived |
| SRC-411 | LAW | Einbürgerungstestverordnung 与联邦政府入籍收费答复 | https://dserver.bundestag.de/btd/20/085/2008575.pdf ；https://www.gesetze-im-internet.de/einbtestv/__5.html ；https://www.gesetze-im-internet.de/einbtestv/BJNR164900008.html | 见法令版本或页面 | 2026-11-23 | `policy-sources/2026-11-23-de-bt-20-8575.pdf`（sha256 `2bd51091715fa45310d04d7b2ae0c1b8bc9d1ba891d3262f96a60788c8b415c0`）；`policy-sources/2026-11-23-de-einbtestv-5.html`（sha256 `a4a2765e8c04f1f06c1953a4f16f99530044d87b82b4be8258e48b9979a2e701`）；`policy-sources/2026-11-23-de-einbtestv.html`（sha256 `2d4c0751f052c46beb5de29ae17f700018b88c7bae46de921693da5ee2852e09`） | archived |
| SRC-412 | LAW | Integrationskursverordnung（整合课程、考试与费用） | https://www.gesetze-im-internet.de/intv/BJNR337000004.html | 见法令版本或页面 | 2026-11-23 | `policy-sources/2026-11-23-de-intv.html`（sha256 `0a4d351ab1acb276752581d1ff3cc26cbe85f57f21668aab9a83ca4207a1f9d0`） | archived |
| SRC-413 | LAW | Bundesmeldegesetz（入住登记和住所证明） | https://www.gesetze-im-internet.de/bmg/BJNR108410013.html | 见法令版本或页面 | 2026-11-23 | `policy-sources/2026-11-23-de-bmg.html`（sha256 `c24fd8d1160ed6197957677d9d0bffeea6e25122006107b87b66eb045fef3d91`） | archived |
| SRC-414 | GUIDANCE | 柏林 LEA：Einbürgerung | https://service.berlin.de/dienstleistung/318998/ | 见法令版本或页面 | 2026-12-13 | `policy-sources/2026-12-13-de-berlin-einbuergerung.html`（sha256 `64703a3a2a18f958d211627f83d76c9792d8fbd232071ae046a00f2037fa1759`） | archived；ePayment 故障公告滚动 |
| SRC-415 | GUIDANCE | 柏林 LEA：生计审查与家庭需要 | https://service.berlin.de/dienstleistung/354205/ | 见法令版本或页面 | 2026-11-23 | `policy-sources/2026-11-23-de-berlin-lebensunterhalt.html`（sha256 `3a5c8b256f6631687754c14e0a9990a8c63c6861aee8d1ba29fe2e8cae048d26`） | archived |
| SRC-416 | GUIDANCE | 柏林 LEA：辅助保护者定居 | https://service.berlin.de/dienstleistung/352770/ | 见法令版本或页面 | 2026-11-23；2026-12-13 刷新 | `policy-sources/2026-12-13-de-berlin-subsidiaer.html`（sha256 `b0734d1d0c87aa3b74b5018f06997cf2b3b12dc7a136acabd0c705a91c50d93e`） | archived |
| SRC-417 | GUIDANCE | 柏林 LEA：企业经营者定居 | https://service.berlin.de/dienstleistung/326564/ | 见法令版本或页面 | 2026-11-23 | `policy-sources/2026-11-23-de-berlin-selbstaendige.html`（sha256 `80847281493629b3919fd352082c4f38eb60067ddf9342f1d79d57477fc1a8e0`） | archived |
| SRC-418 | GUIDANCE | 柏林 LEA：子女定居 | https://service.berlin.de/dienstleistung/324863/ | 见法令版本或页面 | 2026-12-13 | `policy-sources/2026-12-13-de-berlin-kinder.html`（sha256 `34203255f3b8e4c89635aa7dcab8e059688bc37b2349a37e9d703a3e8c5dbcc7`） | archived；ePayment 故障公告滚动 |
| SRC-419 | GUIDANCE | 柏林 LEA：一般定居 | https://service.berlin.de/dienstleistung/121864/ | 见法令版本或页面 | 2026-12-13 | `policy-sources/2026-12-13-de-berlin-allgemein.html`（sha256 `c078dbea9b50cd76fd7535bc7e134ae77d72efa5f9bd2021b00c7eac5aee15ba`） | archived；ePayment 故障公告滚动 |
| SRC-420 | LAW | 欧盟蓝卡年度公告与联邦政府蓝卡指南 | https://www.bundesanzeiger.de/pub/publication/6yuuiNCa7LgGKapMrQK/content/6yuuiNCa7LgGKapMrQK/BAnz%20AT%2004.12.2024%20B2.pdf ；https://www.bundesanzeiger.de/pub/publication/REViP4bN6jVdpGxPaiQ/content/REViP4bN6jVdpGxPaiQ/BAnz%20AT%2018.12.2025%20B3.pdf?inline= ；https://www.make-it-in-germany.com/en/visa-recognition/visa-types/eu-blue-card ；https://www.make-it-in-germany.com/fileadmin/1_Rebrush_2022/a_Fachkraefte/PDF-Dateien/3_Visum_u_Aufenthalt/Visagrafik_DE/Visum_Blaue_Karte_DE.pdf | 见法令版本或页面 | 2026-11-23；2026-12-22 刷新英文网页 | `policy-sources/2026-11-23-de-banz-2025-b2-blaue-karte.pdf`（sha256 `94d6acc095c1552c24f312f46f08c39e20b08614cf760234dcf63b8962ac8035`）；`policy-sources/2026-11-23-de-banz-2026-b3-blaue-karte.pdf`（sha256 `8524b487983b3169780d7a6a43b0a252d2fc894f85873b79e461782788443359`）；`policy-sources/2026-11-23-de-mig-blue-card.html`（sha256 `5d3acfb4f47ca1398d1bf816fc529c3ee3dafad077141925dd1df93405e12db0`）；`policy-sources/2026-11-23-de-mig-blue-card.pdf`（sha256 `db66bcc9c89139a14aaf2df1784f24bff3bb6f12453118f5b5dad4a3e8e4c53e`）；`policy-sources/2026-12-22-de-mig-blue-card.html`（sha256 `35639c004188a90a2e1a6d30fac19190e2cb45d9c5f58d8206bb949f4be6879e`） | archived；dynamic（`policy-sources/2026-11-23-de-mig-blue-card.html`：旧人机验证页，仅留作抓取记录；使用 2026-12-22 存档的正式网页） |
| SRC-421 | GUIDANCE | 联邦政府 Make it in Germany：Niederlassungserlaubnis | https://www.make-it-in-germany.com/de/ankommen-bleiben/dauerhaft-in-deutschland/niederlassungserlaubnis | 见法令版本或页面 | 2026-12-22 | `policy-sources/2026-12-22-de-mig-niederlassung.html`（sha256 `c2ae20ebbf77873b49630305fa69a6dbf768c61beccc2563b1f80767f7166a71`） | archived |
| SRC-422 | LAW | FreizügG/EU（自由流动及永久居住权） | https://www.gesetze-im-internet.de/freiz_gg_eu_2004/BJNR198600004.html | 见法令版本或页面 | 2026-11-23 | `policy-sources/2026-11-23-de-freizuegg.html`（sha256 `4010331cd271bc0fd567da66800308e3ada3bb44151364b48d7882e2f79fb95c`） | archived |
| SRC-423 | LAW | SGB VI §§ 35、235（法定退休年龄） | https://www.gesetze-im-internet.de/sgb_6/__235.html ；https://www.gesetze-im-internet.de/sgb_6/__35.html | 见法令版本或页面 | 2026-11-23 | `policy-sources/2026-11-23-de-sgb-vi-235.html`（sha256 `7e28241d059e66b768e49e975d76c7eff5f653e651c7377d2fc1ea904434837d`）；`policy-sources/2026-11-23-de-sgb-vi-35.html`（sha256 `a052a5b5df1022621ea30ee4037a49df4aa1e5866b958f2d7bceb5222102b76b`） | archived |
| SRC-424 | LAW | BZRG §§ 46、51、52（前科消除与使用限制） | https://www.gesetze-im-internet.de/bzrg/__46.html ；https://www.gesetze-im-internet.de/bzrg/__51.html ；https://www.gesetze-im-internet.de/bzrg/__52.html | 见法令版本或页面 | 2026-11-23 | `policy-sources/2026-11-23-de-bzrg-46.html`（sha256 `9d2a3ca683d8e74681292904a93aa51855b2d8b5876ce473369417f1c866581b`）；`policy-sources/2026-11-23-de-bzrg-51.html`（sha256 `a3b0a67578dcd312767f41a843782aa0324ba9e6cb8a8c30b65dedf71e81e1f7`）；`policy-sources/2026-11-23-de-bzrg-52.html`（sha256 `2bdc30d4afbc8f2a6ece95b8d569ce2713577cb529b46ea1b7f97d77f37c0d70`） | archived |
| SRC-425 | LAW | SVBezGrV 2024、2026、2027 与 2026 年 Fachkräfte 工资公告 | https://www.bundesanzeiger.de/pub/publication/qiidOUvOxBc4NVmtxPl/content/qiidOUvOxBc4NVmtxPl/BAnz%20AT%2018.12.2025%20B2.pdf ；https://www.gesetze-im-internet.de/svbezgrv_2024/BJNR1420A0023.html ；https://www.gesetze-im-internet.de/svbezgrv_2026/BJNR1160A0025.html ；https://www.recht.bund.de/bgbl/1/2026/387/regelungstext.pdf?__blob=publicationFile | 见法令版本或页面 | 2026-11-23；2027 年版 2026-12-22 | `policy-sources/2026-11-23-de-banz-2026-b2-fachkraft.pdf`（sha256 `6e7110e6782b737c3de7c977886829d02b138acd31bb94dfdbe0ea84dbefc88d`）；`policy-sources/2026-11-23-de-svbezgrv-2024.html`（sha256 `e7218d20be250401d80f3bc2caed41c4051dbfc8625238662d7958a8212ad4c2`）；`policy-sources/2026-11-23-de-svbezgrv-2026.html`（sha256 `42648823e666322dc826642665bf6c46ab6682e7e7e1a3dff6b03c08bc71f9fb`）；`policy-sources/2026-12-18-de-svbezgrv-2027.pdf`（sha256 `40b32b5fb816feb739b15feaa3e614cecb1ff21afaabfa1cac7cf86638642d5a`） | archived |
| SRC-426 | LAW | BMAS、RBSFV 2026、SGB XII §§ 28a、134、Haushaltsbegleitgesetz 2027、RBEG 2027 政府草案（家庭需求标准） | https://www.bmas.de/DE/Arbeit/Grundsicherung-fuer-Arbeitsuchende/Leistungen-und-Bedarfe-in-der-Grundsicherung-fuer-Arbeitsuchende/leistungen-und-bedarfe-in-der-grundsicherung-fuer-arbeitsuchende-art.html ；https://www.gesetze-im-internet.de/rbsfv_2026/RBSFV_2026.pdf ；https://www.gesetze-im-internet.de/sgb_12/__28a.html ；https://www.gesetze-im-internet.de/sgb_12/__134.html ；https://www.recht.bund.de/bgbl/1/2026/393/regelungstext.pdf?__blob=publicationFile ；https://www.bmas.de/SharedDocs/Downloads/DE/Gesetze/Regierungsentwuerfe/regelbedarfsermittlungsgesetz-2027.pdf?__blob=publicationFile&v=1 | 见法令版本或页面 | 2026-11-23；部分快照 2026-12-01；2026-12-13 刷新；2026-12-21 刷新 BMAS 页；SGB XII §§ 28a、134、Haushaltsbegleitgesetz 2027 与 RBEG 2027 草案为 2026-12-22 | `policy-sources/2026-12-21-de-bmas-regelbedarf.html`（sha256 `68f217b41c362a00d8eb457af1f914987df59a62381a355c8cfdc9c0e709a4da`）；`policy-sources/2026-11-23-de-rbsfv-2026.pdf`（sha256 `570caca83a1ad1ee255c3c6967c49edfd5172f154f3abb834c181a01190c2c07`）；`policy-sources/2026-12-22-de-sgb-28a.html`（sha256 `68307bc863d52c114119c16e45630917a134ea22e263fefb3c7c4852e69ba376`）；`policy-sources/2026-12-22-de-sgb-134.html`（sha256 `3e2066a12fd1cb8a4eeb16ee4c85f67bb9bac9a88c6f354aacb35b33b4ae86aa`）；`policy-sources/2026-12-21-de-haushaltsbegleitgesetz-2027.pdf`（sha256 `9189a847717bd8d358d999e831b6daf23bec8d8f26905260949c8d22573209a1`）；`policy-sources/2026-12-21-de-rbeg-2027-regierungsentwurf.pdf`（sha256 `7adf218f65ae6f59d6f03737e0e600eedfeadea15749158b1881d39d0da51a31`） | archived |
| SRC-427 | GUIDANCE | 柏林 LEA：德国公民家属定居 | https://service.berlin.de/dienstleistung/327012/ | 见法令版本或页面 | 2026-12-13 | `policy-sources/2026-12-13-de-berlin-de-familie.html`（sha256 `1be68d9580b3d5da3584017a3f215981b5891d982468d82dcd57f83008440df9`） | archived；ePayment 故障公告滚动 |
| SRC-428 | GUIDANCE | 柏林 LEA：难民定居与两档生计 | https://service.berlin.de/dienstleistung/326554/ | 见法令版本或页面 | 2026-11-23；2026-12-13 刷新 | `policy-sources/2026-12-13-de-berlin-fluechtlinge.html`（sha256 `9e094e217c7f10822773c73e5d91f98302e4abaa245bb08eca098f30ef998c1e`） | archived |
| SRC-429 | GUIDANCE | 柏林 LEA：Daueraufenthalt–EU | https://service.berlin.de/dienstleistung/324281/ | 见法令版本或页面 | 2026-12-22 | `policy-sources/2026-12-22-de-berlin-daueraufenthalt-eu.html`（sha256 `3f735d195d9abb293641de83b9ed3f9afb4f3093d5217edfab7f200469961bc1`） | archived；ePayment 故障公告滚动 |
| SRC-430 | GUIDANCE | 柏林 LEA：Fachkräfte 定居 | https://service.berlin.de/dienstleistung/326558/ | 见法令版本或页面 | 2026-12-13 | `policy-sources/2026-12-13-de-berlin-fachkraefte.html`（sha256 `7771576db19c5f85ec27244bb774991622a049be9947f6cd6545a5240f8c2555`） | archived；ePayment 故障公告滚动 |
| SRC-431 | GUIDANCE | 柏林 LEA：蓝卡定居 | https://service.berlin.de/dienstleistung/326556/ | 见法令版本或页面 | 2026-12-22 | `policy-sources/2026-12-22-de-berlin-blaue-karte.html`（sha256 `fa55d8c6e58490a1939391080f4ab2662f1a23412de1be1c68a5c204ee405f1d`） | archived；ePayment 故障公告滚动 |
| SRC-432 | GUIDANCE | BAMF：LiD 实施说明及整合课程结业标准 | https://www.bamf.de/SharedDocs/Anlagen/DE/Integration/Integrationskurse/Lehrkraefte/konzeption-fuer-die-zusatzqualifizierung-von-lehrkraeften-neu-pdf.pdf?__blob=publicationFile&v=6 ；https://www.bamf.de/SharedDocs/Anlagen/DE/Integration/Integrationskurse/Kurstraeger/Traegerrundschreiben/Anlagen/2023/traegerrundschreiben-20230425-03-anlage2.pdf?__blob=publicationFile&v=3 | 见法令版本或页面 | 2026-11-23 | `policy-sources/2026-11-23-de-bamf-daz-abschluss.pdf`（sha256 `cbe90c2b7b72106e7ecd74b422fb2e6f06f1707303a647b4fe50c787b11abbec`）；`policy-sources/2026-11-23-de-bamf-lid.pdf`（sha256 `a88d4672c0a7a25855bc9ae15a4032786818301aae94927700c5f09da774d929`） | archived |
| SRC-433 | LAW | PAuswGebV 与 2026 年身份证收费修正 | https://www.recht.bund.de/bgbl/1/2026/31/regelungstext.pdf?__blob=publicationFile ；https://www.gesetze-im-internet.de/pauswgebv/__1.html | 见法令版本或页面 | 2026-11-23 | `policy-sources/2026-11-23-de-bgbl-ausweis-2026-31.pdf`（sha256 `534eb11e7d599dd95408f2921669866c0275ea5baeb08a3ee06b9920e607e11e`）；`policy-sources/2026-11-23-de-pauswgebv.html`（sha256 `bf93f5f60aac7f5af5aef8611dd780292dc0b24aecde5e1aedd48fccc199b6b0`） | archived |
| SRC-434 | LAW | 2017 年居留收费调整的议会资料与公报索引、2023 年加急收费公报 | https://www.bgbl.de/xaver/bgbl/start.xav?start=%2F%2F%2A%5B%40attr_id%3D%27I_2017_47_inhaltsverz%27%5D ；https://dserver.bundestag.de/btd/18/120/1812050.pdf ；https://dserver.bundestag.de/btd/18/124/1812402.pdf ；https://www.recht.bund.de/bgbl/1/2023/290/regelungstext.pdf?__blob=publicationFile&v=2 | 见法令版本或页面 | 2026-11-23 | `policy-sources/2026-11-23-de-bgbl-gebuehren-2017-index.html`（sha256 `a41c791aa5da3b433bf50f15b738655b4e8a8c19f68acdc9fc7b374816e33079`）；`policy-sources/2026-11-23-de-bt-18-12050.pdf`（sha256 `af2d3347907aff18effc5c956a6a311940625fd32550b4da2ec60fe9bbf0a587`）；`policy-sources/2026-11-23-de-gebuehren-2017-beschluss.pdf`（sha256 `95f583794218a8e430ab5315338b1976627c91ce2667b6d2e6ab52f5ca3a9044`）；`policy-sources/2026-11-23-de-bundesgesetzblatt-2023-290.pdf`（sha256 `e37326bf049797cf32211cc64149f5f4295ff6ae5147c422b8a02fd6cf5d8f1f`） | archived；dynamic（`policy-sources/2026-11-23-de-bgbl-gebuehren-2017-index.html`：HTML 只有外壳，目录由脚本加载，需在浏览器中核对） |
| SRC-435 | LAW | BVerwG 1 C 12.10、1 C 21.09（家庭生计） | https://www.bverwg.de/160811U1C12.10.0 ；https://www.bverwg.de/161110U1C21.09.0 | 见法令版本或页面 | 2026-11-29 | `policy-sources/2026-11-29-de-bverwg-1c12-10.html`（sha256 `53727c61eaa0fbd864321b1bb23be7c6c8861200380be1d92278b96941b82bea`）；`policy-sources/2026-11-29-de-bverwg-1c21-09.html`（sha256 `1b0fef406cb4d335598e0fe273a9bfa77f1119a9bed1b7fbce255afb616dcb8c`） | archived |
| SRC-436 | LAW | SGB VI §§ 159、160（年度养老计费上限） | https://www.gesetze-im-internet.de/sgb_6/__159.html ；https://www.gesetze-im-internet.de/sgb_6/__160.html | 见法令版本或页面 | 2026-11-23 | `policy-sources/2026-11-23-de-sgb-vi-159.html`（sha256 `2bfe5d624e0ecf4bf433bcaa18115c8b5ae0b2ffdc6862aac9c2fa507a75856e`）；`policy-sources/2026-11-23-de-sgb-vi-160.html`（sha256 `890e35ad160afed9b4b6c188758e5f19814e6b8473aa86ccffe64797a1cdaebe`） | archived |
| SRC-437 | LAW | 指令 2003/109/EG（欧盟长期居民，合并文本） | https://publications.europa.eu/resource/cellar/9d5fe9f4-69bd-11f1-ae88-01aa75ed71a1.0005.02/DOC_1 | 见法令版本或页面 | 2026-11-23 | `policy-sources/2026-11-23-de-eu-2003-109-de.html`（sha256 `47037d0a9ad615ecc937ba192ab93b2c6aecf110e7fbb342335fa171991e410c`） | archived |
| SRC-438 | LAW | BGBl. 2022 I S. 2817 及 2026 I Nr. 111、221、318（移民法修正及生效） | https://www.recht.bund.de/bgbl/1/2026/111/regelungstext.pdf?__blob=publicationFile ；https://www.recht.bund.de/bgbl/1/2026/221/regelungstext.pdf?__blob=publicationFile ；https://www.recht.bund.de/bgbl/1/2026/318/regelungstext.pdf?__blob=publicationFile ；https://rvrecht.deutsche-rentenversicherung.de/SharedDocs/rvRecht/05_Normen_und_Vertraege/02_A-B/AufenthG/0026/0026_2023_01_01.html | 见法令版本或页面 | 2026-11-23 | `policy-sources/2026-11-23-de-bundesgesetzblatt-2026-111.pdf`（sha256 `6ad22e70448c22a448a47c7a778b131a7ac662f99780c5fd982c6b63b930cb29`）；`policy-sources/2026-11-23-de-bundesgesetzblatt-2026-221.pdf`（sha256 `be483ae5386c79ef3257a0e5fce30e6ee2466947818987ba69f37c0eef308ee9`）；`policy-sources/2026-11-23-de-bundesgesetzblatt-2026-318.pdf`（sha256 `3a84d8721375b4aef2943b099535afb7c61d14db6209049725f3ef18ca140beb`） | archived（2026 年公报）／todo（旧版 § 26 网页快照，原文已在线核对） |
| SRC-439 | LAW | BGBl. 2023 I Nr. 217（技术移民法改革与生效） | https://www.recht.bund.de/bgbl/1/2023/217/regelungstext.pdf?__blob=publicationFile | 见法令版本或页面 | 2026-11-23 | `policy-sources/2026-11-23-de-bundesgesetzblatt-2023-217.pdf`（sha256 `f48f96a825e5c059b06ed9db7ead791860e00f6f4ff88d6bdfd2ee9ad4e937c0`） | archived |
| SRC-440 | LAW | 入管法施行规则 | https://laws.e-gov.go.jp/api/2/law_data/356M50000010054_20261116_508M60000010052?response_format=xml&law_full_text_format=xml（法令页面：https://laws.e-gov.go.jp/law/356M50000010054） | 见快照 | 2026-11-23；2026-12-11 刷新现行版 | `policy-sources/2026-11-16-jp-egov-nyukanho-sekokisoku-current.xml`（sha256 `7e88f996f4d8e171f7f51cb35e843f1723ce6c8b0257ad408b65ac1ebcb1e75f`） | archived |
| SRC-441 | LAW | 入管法 2027-04-01 施行版 | https://laws.e-gov.go.jp/api/2/law_data/326CO0000000319_20270401_506AC0000000060?response_format=xml&law_full_text_format=xml | 见快照 | 2026-11-23；2026-12-21 刷新 | `policy-sources/2027-04-01-jp-egov-nyukanho-unenforced-r6-60-checked-2026-12-21.xml`（sha256 `7e05f556c22275eca093d6f7ce9d3acbcebc745ef9c2d8efa84d621e0d7d4a77`） | archived |
| SRC-442 | LAW | 入管特例法 | https://laws.e-gov.go.jp/api/2/law_data/403AC0000000071_20260614_507AC0000000039?response_format=xml&law_full_text_format=xml（法令页面：https://laws.e-gov.go.jp/law/403AC0000000071） | 见快照 | 2026-11-23 | `policy-sources/2026-06-14-jp-egov-tokureiho-current.xml`（sha256 `a9b6197ff993e90b1e8640c67a4ece0e341817aa5f63d31bbab02a7f8ccdf5a5`） | archived |
| SRC-443 | LAW | 入管法施行令与手续费版本 | https://laws.e-gov.go.jp/api/2/law_data/410CO0000000178?response_format=xml&law_full_text_format=xml；https://laws.e-gov.go.jp/api/2/law_revisions/410CO0000000178；https://laws.e-gov.go.jp/api/2/law_data/410CO0000000178_20240610_506CO0000000197?response_format=xml&law_full_text_format=xml；https://laws.e-gov.go.jp/api/2/law_data/410CO0000000178_20250401_507CO0000000027?response_format=xml&law_full_text_format=xml；https://laws.e-gov.go.jp/api/2/law_data/410CO0000000178_20260701_508CO0000000177?response_format=xml&law_full_text_format=xml；https://laws.e-gov.go.jp/api/2/law_data/410CO0000000178_20270401_507CO0000000341?response_format=xml&law_full_text_format=xml（法令页面：https://laws.e-gov.go.jp/law/410CO0000000178） | 见快照 | 2026-11-23 | `policy-sources/2026-11-23-jp-egov-nyukanho-sekorei.xml`（sha256 `7e5b02bc067d900e4f01308ce27edcc9527ddb07eacb64d5350dcf6d28db3377`）；`policy-sources/2026-11-23-jp-egov-nyukanho-sekorei-revisions.json`（sha256 `dcb5c5254d338608fb09da4a9fe2d01616b9b90c4006f3152db9d913ed8d11c4`）；`policy-sources/2024-06-10-jp-egov-nyukanho-sekorei-fees.xml`（sha256 `d824c8fa6f4318b1c0df92996ad58008b3eceb6a623636d1c467e39beb0271c5`）；`policy-sources/2025-04-01-jp-egov-nyukanho-sekorei-fees.xml`（sha256 `b109d101e776fac24d995917e43c7b1b790c3bfec2464464a681ceb903a60fff`）；`policy-sources/2026-07-01-jp-egov-nyukanho-sekorei-fees.xml`（sha256 `8da5503d1eefbbc286a05d49243e55efdcb99dd48cea189445af3d5e0a711332`）；`policy-sources/2027-04-01-jp-egov-nyukanho-sekorei-fees.xml`（sha256 `0c42bdf09b45dad0c8aff2d01f61e14a58d6976a3bf71150f02e025552ac632a`） | archived |
| SRC-444 | GUIDANCE | 入管厅手续费改定及减额 | https://www.moj.go.jp/isa/01_00644.html；https://www.moj.go.jp/isa/10_00273.html；https://www.moj.go.jp/isa/applications/faq/01_00650.html；https://www.moj.go.jp/isa/content/001469198.pdf；https://www.moj.go.jp/isa/content/001469270.pdf；https://www.moj.go.jp/isa/11_00053.html | 见快照 | 2026-11-23；2026-12-21 刷新改定页 | `policy-sources/2026-12-21-jp-isa-fees-reform.html`（sha256 `357c3712c3c01aff9d5b33a3bc02e3a40036f6d29fe1cf2d0313b7227ab1c0e1`）；`policy-sources/2026-11-23-jp-isa-fees-waivers.html`（sha256 `78a3d5f3a9e9005ff9abfdb8481c5d8584ab5d5c3e810679371bd9a57c8bc4a5`）；`policy-sources/2026-11-23-jp-isa-fees-qa.html`（sha256 `ebddf702055c527883610b4b2f9d6099efab040920fc52f08ee3fff17a7d1c3e`）；`policy-sources/2026-10-01-jp-isa-fees-flyer.pdf`（sha256 `0b42be3a289914476c4135850c5be99456f728d790d740b569279c7ef02b511b`）；`policy-sources/2026-11-23-jp-isa-fee-reduction-guidelines.pdf`（sha256 `2bcc9a7213882ea156c046480bd50db314f81128ecee87d2ac64b103fa131625`）；`policy-sources/2026-11-23-jp-isa-fees-2025.html`（sha256 `f003400b74364324176614bc588d7fa16f45960d0a40163d98973475a4ea1d12`） | archived |
| SRC-445 | GUIDANCE | 法务省帰化許可申請与法务局手引 | https://www.moj.go.jp/ONLINE/NATIONALITY/6-2.html；https://houmukyoku.moj.go.jp/kofu/page000001_00305.pdf；https://houmukyoku.moj.go.jp/tokyo/page000001_00885.html；https://houmukyoku.moj.go.jp/shizuoka/content/000135122.pdf | 见快照 | 2026-11-23 | `policy-sources/2026-11-23-jp-moj-kika-application.html`（sha256 `1dac47475fa318b6cabea21baa60c4730804bd128a9cb1c57dfdaa646549de9a`）；`policy-sources/2026-11-22-jp-moj-kika-tebiki-r8-4.pdf`（sha256 `f55c0b8ba570e7c772786fbcf4a0ba927ce05dd487681278458c0baff599d0ab`）；`policy-sources/2026-11-23-jp-tokyo-kika.html`（sha256 `4d3beb1caa3739deff95f57ef5bd27fca6efb183b1a08ba1fba8b634eac307cf`）；`policy-sources/2026-11-23-jp-shizuoka-kika-interview.pdf`（sha256 `a5a1b510bad670636a38267fe1e5b7dc4d1cd294466c44a53f3c7696b15a40ad`） | archived |
| SRC-446 | LAW | 国籍法施行规则 | https://laws.e-gov.go.jp/api/2/law_data/359M50000010039?response_format=xml&law_full_text_format=xml（法令页面：https://laws.e-gov.go.jp/law/359M50000010039） | 见快照 | 2026-11-23 | `policy-sources/2026-11-23-jp-egov-kokusekiho-sekokisoku.xml`（sha256 `19629c5df6571a0473b8807182ccf7259ed5b94324a257a6eeb743924bf509d9`） | archived |
| SRC-447 | LAW | 戸籍法 | https://laws.e-gov.go.jp/api/2/law_data/322AC0000000224?response_format=xml&law_full_text_format=xml（法令页面：https://laws.e-gov.go.jp/law/322AC0000000224） | 见快照 | 2026-11-23 | `policy-sources/2026-11-23-jp-egov-kosekiho.xml`（sha256 `fe556fe18dfb32b280e2bf84b3c9d83e015dfc13bfbb631772ca59f43aed588d`） | archived |
| SRC-448 | LAW | 高度専門職省令与积分表 | https://laws.e-gov.go.jp/api/2/law_data/426M60000010037?response_format=xml&law_full_text_format=xml；https://www.moj.go.jp/isa/content/001447348.pdf；https://www.moj.go.jp/isa/applications/resources/newimmiact_3_qa.html（法令页面：https://laws.e-gov.go.jp/law/426M60000010037） | 见快照 | 2026-11-23 | `policy-sources/2026-11-23-jp-egov-hsp-ordinance.xml`（sha256 `1334eda824310ff7d24c4b5f2d62f3e327f3d99be6de61ca6b171dd6b2298721`）；`policy-sources/2026-11-23-jp-isa-hsp-points.pdf`（sha256 `02159933596a25097f4749e94cbb2dc67b06a3c56fadef4010af879b64661f3a`）；`policy-sources/2026-11-23-jp-isa-hsp-qa.html`（sha256 `0d18fc0216069bd4ec6cdad9648cf47c264a2aa70b2f384d52f2afb3159c5149`） | archived |
| SRC-449 | LAW | 特別高度人材省令与 J-Skip 手续 | https://laws.e-gov.go.jp/api/2/law_data/505M60000010025?response_format=xml&law_full_text_format=xml；https://www.moj.go.jp/isa/applications/resources/nyuukokukanri01_00009.html；https://www.moj.go.jp/isa/10_00226.html；https://www.moj.go.jp/isa/10_00227.html；https://www.moj.go.jp/isa/10_00228.html（法令页面：https://laws.e-gov.go.jp/law/505M60000010025） | 见快照 | 2026-11-23 | `policy-sources/2026-11-23-jp-egov-j-skip-ordinance.xml`（sha256 `bbddab4873b4cd3a19a892ca3677918ff60022983102f9f0e36eca83b8085490`）；`policy-sources/2026-11-23-jp-isa-j-skip.html`（sha256 `1a5ba12bfc065a98cfb7f19da12067b5e3af1f2fee9930b5eb7dc7452099b5b1`）；`policy-sources/2026-11-23-jp-isa-pr-j-skip-menu.html`（sha256 `0520b2dc94cc243409f7e6382de84ce214fc7e50bf3580d9bad0de12af81d882`）；`policy-sources/2026-11-23-jp-isa-pr-j-skip-recognized.html`（sha256 `0aca9b4d7d38272799c92293c69088e85d54f07b5223a32a9749ed0dad02893f`）；`policy-sources/2026-11-23-jp-isa-pr-j-skip-retro.html`（sha256 `8f31a02c7ac766776dd2a54472468478af3569fcea4e3f65f967d5f0981dfa0b`） | archived |
| SRC-450 | GUIDANCE | 永住工作及家族材料清单 | https://www.moj.go.jp/isa/content/001436512.pdf；https://www.moj.go.jp/isa/content/001422055.pdf；https://www.moj.go.jp/isa/applications/procedures/zairyu_eijyu01.html；https://www.moj.go.jp/isa/applications/procedures/zairyu_eijyu02.html；https://www.moj.go.jp/isa/applications/procedures/zairyu_eijyu03.html；https://www.moj.go.jp/isa/applications/procedures/nyuukokukanri07_00131.html；https://www.moj.go.jp/isa/applications/procedures/nyuukokukanri07_00132.html | 见快照 | 2026-11-23 | `policy-sources/2026-11-23-jp-isa-pr-work-evidence.pdf`（sha256 `55c97d0d711593051cd4210583d15d338354167b749e1099487a4a4727540298`）；`policy-sources/2026-11-23-jp-isa-pr-family-evidence.pdf`（sha256 `15b2d3d3ab29825ed7eec4cff35f86f3786783b809ff66498b4ac989b0474f7d`）；`policy-sources/2026-11-23-jp-isa-pr-family.html`（sha256 `c890c3cace34023d5abfa6fa798e947dc9217a25bd0074c97f0d11855ffa1b64`）；`policy-sources/2026-11-23-jp-isa-pr-teijusha.html`（sha256 `8afeab12ae2d67ef1ba18b6e6cb0310906de603df241d4170764f5a4e1641759`）；`policy-sources/2026-11-23-jp-isa-pr-regular.html`（sha256 `4be64690278b192a925051cd28a62f1826f8bc1a1613ba2142c7771c04456a72`）；`policy-sources/2026-11-23-jp-isa-pr-hsp-menu.html`（sha256 `1b7808c1466f6e1e36858c3366d57abb2f9503f38b7bf1b973954a71f868aa36`）；`policy-sources/2026-11-23-jp-isa-pr-hsp80-other.html`（sha256 `dd48bfbc512edf117db1510c52fa365c2a03e051ff74219972e643d63c6513ef`） | archived |
| SRC-451 | GUIDANCE | 在留资格取得与新生儿 | https://www.moj.go.jp/isa/applications/procedures/16-10.html；https://www.moj.go.jp/isa/publications/faq/newimmiact_4_q-and-a_page3.html；https://www.moj.go.jp/isa/applications/status/spouseorchildofpermanentresident.html | 见快照 | 2026-11-23 | `policy-sources/2026-11-23-jp-isa-status-acquisition.html`（sha256 `e9de07d5716fa409ddda052a0a69fce5c6e29a9ba7045231f6472c2de99f36bd`）；`policy-sources/2026-11-23-jp-isa-resident-card-qa.html`（sha256 `c51ccb59114cb8d56abc050fc4fde90cc99c87ecbc5780c073beea88316db911`）；`policy-sources/2026-11-23-jp-isa-pr-spouse-status.html`（sha256 `3a14e39c33c3069b1471dec3e3b290e437c8fd990df1b1ee8166d602ccac8a23`） | archived |
| SRC-452 | LAW | 上陆许可基准省令与経営・管理改定 | https://laws.e-gov.go.jp/api/2/law_data/402M50000010016?response_format=xml&law_full_text_format=xml；https://www.moj.go.jp/isa/applications/resources/10_00237.html（法令页面：https://laws.e-gov.go.jp/law/402M50000010016） | 见快照 | 2026-11-23；2026-12-11 刷新省令 XML | `policy-sources/2026-11-16-jp-egov-landing-criteria.xml`（sha256 `250de910e628ebe808cc1e8a9d9197057e94b54dff17554addd77ab929502468`）；`policy-sources/2026-11-23-jp-isa-business-manager.html`（sha256 `1087c4e6965bd9f0c852fe572a5946c01bf93b5b4f4add79f75fa4887828bede`） | archived |
| SRC-724 | LAW | e-Gov · 上陆基准省令历史版本及修订目录，本則的表「家族滞在」及「留学」第1号イ・ロ・ハ | https://laws.e-gov.go.jp/api/2/law_data/402M50000010016_20160722_428M60000010040?response_format=xml&law_full_text_format=xml ；https://laws.e-gov.go.jp/api/2/law_revisions/402M50000010016（法令页面：https://laws.e-gov.go.jp/law/402M50000010016/20160722_428M60000010040） | 2016-07-22 起，至 2023-08-01 版前 | 2026-12-03 | `policy-sources/2016-07-22-jp-egov-landing-criteria.xml`（sha256 `900a66405ddb3392366f040653d12eea4e3568cfbc4a57145d426f69fcdeff1a`）；`policy-sources/2026-12-03-jp-egov-landing-criteria-revisions.json`（sha256 `e5787178190e63be08b679d2e21d33187f6f06ce16e9b3e1f37699992ac34704`）；中间版本见备注 | archived |
| SRC-725 | LAW | e-Gov · 令和5年法務省令第28号施行版，令和6年法務省令第33号改定前的上陆基准省令 | https://laws.e-gov.go.jp/api/2/law_data/402M50000010016_20230801_505M60000010028?response_format=xml&law_full_text_format=xml（法令页面：https://laws.e-gov.go.jp/law/402M50000010016/20230801_505M60000010028） | 2023-08-01 起，至 2024-04-26 改定前 | 2026-12-03 | `policy-sources/2023-08-01-jp-egov-landing-criteria.xml`（sha256 `94ce887fc13b80a9fc02e11dccc992006d0f2adfc48d1bb0a1dc2dfdddf0b292`） | archived |
| SRC-741 | LAW | e-Gov · 令和6年法務省令第33号施行当日的上陆基准省令，本則的表「家族滞在」、「留学」第1号イ・ロ・ハ，改正附則第1、3、4条 | https://laws.e-gov.go.jp/api/2/law_data/402M50000010016_20240426_506M60000010033?response_format=xml&law_full_text_format=xml（法令页面：https://laws.e-gov.go.jp/law/402M50000010016/20240426_506M60000010033） | 2024-04-26 改定施行版 | 2026-12-03 | `policy-sources/2024-04-26-jp-egov-landing-criteria.xml`（sha256 `4e64cceb32fb8ef680c8db23b1bfac81478d873d13154cefbc3e90ae422928a0`） | archived |
| SRC-742 | LAW | e-Gov · 令和8年法務省令第12号施行当日的上陆基准省令，本則的表「家族滞在」、「留学」第1号イ・ロ・ハ及改正附則 | https://laws.e-gov.go.jp/api/2/law_data/402M50000010016_20260401_508M60000010012?response_format=xml&law_full_text_format=xml（法令页面：https://laws.e-gov.go.jp/law/402M50000010016/20260401_508M60000010012） | 2026-04-01 改定施行版 | 2026-12-03 | `policy-sources/2026-04-01-jp-egov-landing-criteria.xml`（sha256 `1343c274e8ee57aa63800ac2768e2339d98caf8489f3e3db0148c327f4203443`）；其余比对版本见备注 | archived |
| SRC-760 | LAW | e-Gov · 上陆基准省令 2027-04-01 施行版，本則的表「家族滞在」、「留学」第1号イ・ロ・ハ，令和7年法務省令第45号附則第1、5、6条 | https://laws.e-gov.go.jp/api/2/law_data/402M50000010016_20270401_507M60000010045?response_format=xml&law_full_text_format=xml（法令页面：https://laws.e-gov.go.jp/law/402M50000010016/20270401_507M60000010045） | 2027-04-01 | 2026-12-03 | `policy-sources/2027-04-01-jp-egov-landing-criteria.xml`（sha256 `5f6db51d7087d3ae9a93c184088a521d986dfdd21d291a90066a7d2979bdf6b5`） | archived |
| SRC-761 | LAW | e-Gov · 令和7年政令第341号，令和6年法律第60号配套政令的施行版，第13、14条及附則 | https://laws.e-gov.go.jp/api/2/law_data/507CO0000000341_20270401_000000000000000?response_format=xml&law_full_text_format=xml（法令页面：https://laws.e-gov.go.jp/law/507CO0000000341/20270401_000000000000000） | 2027-04-01 | 2026-12-03 | `policy-sources/2027-04-01-jp-egov-ikusei-transitional-order.xml`（sha256 `0458e43f8b8447271c07319d6c75315e7dcc85d4a6f57bf577fe6027082f5f3b`） | archived |
| SRC-780 | GUIDANCE | DWP · Benefit and pension rates 2026 to 2027，Income Support，pp7–8（含 2025/26 对照列） | https://assets.publishing.service.gov.uk/media/69931706ceeaa48d377f6bd5/Benefit-and-pension-rates-2026-2027.pdf | 2026-02-16 | 2026-12-03 | `policy-sources/2026-02-16-uk-benefit-and-pension-rates.pdf`（sha256 `c13111a6a4a939778bce54b248ce525470b98b730276715632fd5d1eaec3c019`） | archived |
| SRC-781 | LAW | The Social Security Benefits Up-rating Order 2025（SI 2025/295），art. 1(3)(g)、art. 20(3)–(5)、Schedules 2–3 | https://www.legislation.gov.uk/uksi/2025/295/pdfs/uksi_20250295_en.pdf | 2025-03-12 | 2026-12-03 | `policy-sources/2025-03-12-uk-benefits-uprating-order.pdf`（sha256 `f8695f5b6299accf87df4c74cd2370baf4c9e5eb8fa887c306d9a7c6f733d877`） | archived |
| SRC-782 | LAW | The Social Security Benefits Up-rating Order 2026（SI 2026/148），art. 1(3)(g)、art. 20(3)–(5)、Schedules 2–3 | https://www.legislation.gov.uk/uksi/2026/148/pdfs/uksi_20260148_en.pdf | 2026-03-02 | 2026-12-03 | `policy-sources/2026-03-02-uk-benefits-uprating-order.pdf`（sha256 `d0a0f7d0983915f9c8f68662b8a2189ba9aaf5ccb0f77261857c07b8e977a860`） | archived |
| SRC-783 | POLICY | DWP · Proposed benefit and pension rates 2027 to 2028，Income Support | https://www.gov.uk/government/publications/benefit-and-pension-rates-2027-to-2028/proposed-benefit-and-pension-rates-2027-to-2028 | 2026-11-11 | 2026-12-03 | `policy-sources/2026-11-11-uk-proposed-benefit-and-pension-rates.html`（sha256 `8b9fe41523f908304428d3a779282a541452f9d72fda24bad46a7b9a8601e9f5`） | archived |
| SRC-811 | LAW | The Income Support (General) Regulations 1987（SI 1987/1967），Schedule 2 时点版，Part II para. 3、Part III paras. 5–6、13A、14、14ZA，Part IV para. 15 | https://www.legislation.gov.uk/uksi/1987/1967/schedule/2/2026-04-06 | 2026-04-06 | 2026-12-04 | `policy-sources/2026-04-06-uk-income-support-regulations-schedule-2.html`（sha256 `573b56628def6339125c306fb5de85bf500c1503ec09e3a1c079a16203ae2ab3`） | archived |
| SRC-812 | GUIDANCE | DWP · Decision Makers' Guide Volume 4，Chapter 23: Normal amount payable，DMG 23047(4)、23052–23053（物理 pp18–19）、23180–23187（pp49–51）、23285–23286（p76） | https://assets.publishing.service.gov.uk/media/69e0f95b98c6c9802f7ed9c7/dmg-Ch-23.pdf | 2026-04-16 | 2026-12-04 | `policy-sources/2026-04-16-uk-dmg-vol4-ch23.pdf`（sha256 `174fce491e7a72ca89f2739a64ab4e2f3a0da6e33d9e48eaa5c33c7ff9a5f734`） | archived |
| SRC-813 | POLICY | Home Affairs Committee · Earned Settlement: Examining the Government's proposed reforms: Government Response，Third Special Report of Session 2026–27，HC 801（22 页；Appendix 4 为政府对 Sixth Report of Session 2024–26，HC 1409 的 Recommendation 1–17 逐条回应） | https://committees.parliament.uk/publications/56172/standard/pdf/ | 2026-12-04（2026-12-01 下令印行；政府回应 2026-11-30 送达） | 2026-12-05 | `policy-sources/2026-12-04-uk-hac-earned-settlement-government-response-hc801.pdf`（sha256 `fb3384a363a123d37c144b1a4da488f62e963d55dc63918862b6e54f7f9244e5`） | archived |
| SRC-814 | LAW | Statement of Changes in Immigration Rules HC 791（2026-12-10 提交议会，24 页）：Earned Settlement 第一阶段落入 Appendix Skilled Worker（APP SW10–SW13：SW 19.2(e)–(f)、SW 21.1–21.4、SW 23A.1–23A.7、SW 24 标题），关闭 Immigration Salary List（APP SW4–SW9、SW14–SW15、APP ISL1），新增 Appendix Temporary Shortage List（APP TSL1），以及监狱官与 Approved Premises 岗位、Eritrea 访客签证罚则、TWOV 等；Implementation 见 pp5–6 | https://assets.publishing.service.gov.uk/media/6b1a786e03ce23c9c0f8b32b/E03741972__HC_791__-_Immigration_Rules_Changes__Web_Accessible_.pdf （出版页：https://www.gov.uk/government/publications/statement-of-changes-to-the-immigration-rules-hc-791-10-december-2026 ） | 2026-12-10 | 2026-12-11 | `policy-sources/2026-12-10-uk-hc791-statement-of-changes.pdf`（sha256 `bb1d908a54a16fdfd231c7a65fdfe18a9fad48f4928a308079f204b5062bd111`） | archived |
| SRC-815 | LAW | Explanatory Memorandum to the Statement of Changes in Immigration Rules HC 791（14 页；§5.1–5.14 Skilled Worker 的 Earned Settlement 分阶段实施，§5.21–5.26 ISL 关闭与 TSL，§6.3–6.8 各批生效日） | https://assets.publishing.service.gov.uk/media/6b1a797a9155be4b7811ed0a/E03741972__HC_791__-_EXPLANATORY_MEMORANDUM__Web_Accessible_.pdf | 2026-12-10 | 2026-12-11 | `policy-sources/2026-12-10-uk-hc791-explanatory-memorandum.pdf`（sha256 `330d80fbcfcc3684b7f8cc50a72a3e0678478088023c626c2a8174a0fcbe40a7`） | archived |
| SRC-816 | LAW | Statement of Changes in Immigration Rules HC 217（2024-09-10 下令印行，78 页）：Implementation pp4–6（APP ISL1–ISL2 于 2024-10-08 生效，无过渡条款，p5）；APP ISL1–ISL2 只改 Appendix Immigration Salary List 2112、5235 两行的职业名称（p57） | https://assets.publishing.service.gov.uk/media/6874b77a2cfe301b5fb67b13/E03196141_-_HC_217_-_Immigration_Rules_Changes__Web_Accessible___1_.pdf （出版页：https://www.gov.uk/government/publications/statement-of-changes-to-the-immigration-rules-hc-217-10-september-2024 ） | 2024-09-10 | 2026-12-14 | `policy-sources/2024-09-10-uk-hc217-statement-of-changes.pdf`（sha256 `96c47a3757d1d86902ae1e7e0747e58656f36997cc7d87fdf26caab5a1dfc6d8`） | archived |
| SRC-817 | LAW | Statement of Changes to the Immigration Rules HC 997（2025-07-01），accessible HTML：Implementation（2025-07-22 生效，此前签发 CoS 的申请按 2025-07-21 的 Rules 审理）；APP ISL1 整体替换 Appendix Immigration Salary List（较此前新增 1232、6131 两行，加 Removal date 列） | https://www.gov.uk/government/publications/statement-of-changes-to-the-immigration-rules-hc-997-1-july-2025/statement-of-changes-to-the-immigration-rules-hc-997-1-july-2025-accessible-version | 2025-07-01 | 2026-12-14 | `policy-sources/2025-07-01-uk-hc997-statement-of-changes-accessible.html`（sha256 `11c9d49760bde45895138417229522be82dde7768e915c79f1c150f45bac55cc`） | archived |
| SRC-818 | LAW | Appendix Immigration Salary List GOV.UK Content API，变更记录（`details.change_history`：2024-04-04 首发、2024-10-08 HC 217、2025-07-22 HC 997、2025-11-11 HC 1333） | https://www.gov.uk/api/content/guidance/immigration-rules/immigration-rules-appendix-immigration-salary-list | 2025-11-11（HC 1333） | 2026-12-14 | `policy-sources/2025-11-11-uk-immigration-rules-appendix-immigration-salary-list-content-api.json`（sha256 `8630d622f260ec3007bd5494caea761dcc7cd545df40c08f7d92fbfc5dcc1815`） | archived |
| SRC-861 | GUIDANCE | Home Office · Hong Kong British National (Overseas) route 审理指南 v15.0（59 页）：suitability p23–p24，定居 p54–p59（合格期与可以计入的路线 p54–p55，英语与 Life in the UK p55） | https://assets.publishing.service.gov.uk/media/6aa3c06b62ec7fe7bedf53bf/Hong_Kong_British_National__Overseas__route__1_.pdf （发布页：https://www.gov.uk/government/publications/hong-kong-british-national-overseas-route ） | 2026-10-08 | 2026-12-27 | `policy-sources/2026-10-08-uk-bno-caseworker-guidance.pdf`（sha256 `759eb4cab95d46942d496e4e4a90b25a88ace2e68152cd1a1fdf157dd6336412`） | archived |
| SRC-862 | PARLIAMENT | Written questions 52172、52594、50352：BN(O) 定居的 B2 英语，预计 2027 年 3 月改规则、2028 年 3 月生效，此前仍是 B1 | https://questions-statements.parliament.uk/written-questions/detail/2026-12-11/52172 ；https://questions-statements.parliament.uk/written-questions/detail/2026-12-14/52594 ；https://questions-statements.parliament.uk/written-questions/detail/2026-12-07/50352 | 52172：提问 2026-12-11，回答 2026-12-17；52594：提问 2026-12-14，回答 2026-12-21；50352：提问 2026-12-07，回答 2026-12-15 | 2026-12-27 | `policy-sources/2026-12-17-written-question-52172.json`（sha256 `a9c47bf1d92dad2159db38e703f20e12d983fcff919101329957f941e30a7c8f`）；`policy-sources/2026-12-21-written-question-52594.json`（sha256 `e4a0411875eabc36ca8822dea6fe9510d15a21c4f325fe961a50252c2ba2f982`）；`policy-sources/2026-12-15-written-question-50352.json`（sha256 `4e7a5959b9666ca148096731c4452c9c705ff4bf65e1383e8d6006cf546acfd4`） | archived |
| SRC-863 | PARLIAMENT | Written questions 45761、50506：BN(O) 不适用 Earned Settlement 的收入等贡献要求，仍是连续居留 5 年可以申请定居 | https://questions-statements.parliament.uk/written-questions/detail/2026-11-23/45761 ；https://questions-statements.parliament.uk/written-questions/detail/2026-12-07/50506 | 45761：提问 2026-11-23，回答 2026-11-26；50506：提问 2026-12-07，回答 2026-12-10 | 2026-12-27 | `policy-sources/2026-11-26-written-question-45761.json`（sha256 `757be7346dc5c4c0d1c8bbdbe17e3646337e0e78c6edb552be74a3d82eb25e02`）；`policy-sources/2026-12-10-written-question-50506.json`（sha256 `a3cf052cb4f76c7776ce371be022e7f96df8a0b1aace720859d550a8e7f4e467`） | archived |
| SRC-864 | PARLIAMENT | Written questions 41729、42557：新的犯罪记录要求怎样适用于 BN(O) 定居（没有给生效日期） | https://questions-statements.parliament.uk/written-questions/detail/2026-11-10/41729 ；https://questions-statements.parliament.uk/written-questions/detail/2026-11-11/42557 | 41729：提问 2026-11-10，回答 2026-11-18；42557：提问 2026-11-11，回答 2026-11-19 | 2026-12-27 | `policy-sources/2026-11-18-written-question-41729.json`（sha256 `8af128fbba959547a558eb1626002fbd75c19d321e1943cdb905eb1cbd0b2c3c`）；`policy-sources/2026-11-19-written-question-42557.json`（sha256 `6d5c639e7013d3c70083519d05325dad7b2f51cd9f7d8fc8b27e99fd2e85b66c`） | archived |
| SRC-453 | GUIDANCE | 対日貢献旧指南 | https://www.moj.go.jp/isa/applications/resources/nyukan_nyukan36.html；https://www.moj.go.jp/isa/content/930002484.pdf | 见快照 | 2026-11-23 | `policy-sources/2026-11-23-jp-isa-pr-contribution.html`（sha256 `bd4395efb73b938f161c06abbcfe7cc35f18dee4dd22861dd43c073ec3aab5cd`）；`policy-sources/2026-11-23-jp-isa-pr-contribution-old.pdf`（sha256 `f9d89bcc192c837840e33a21fb5a01e011d1d1ee9b22f9bf4fc5cea4b2c29147`） | archived |
| SRC-454 | LAW | 学校教育法与外国儿童就学 | https://laws.e-gov.go.jp/api/2/law_data/322AC0000000026?response_format=xml&law_full_text_format=xml；https://www.mext.go.jp/a_menu/shotou/clarinet/004/1415154_00003.htm（法令页面：https://laws.e-gov.go.jp/law/322AC0000000026） | 见快照 | 2026-11-23；2026-12-29 刷新学校教育法 | `policy-sources/2026-12-25-jp-egov-school-education.xml`（sha256 `5177005f4314913460554e7cff5ff5919e38719fd2450b147cfd368bbb7054e3`）；`policy-sources/2026-11-23-jp-mext-foreign-children-school.html`（sha256 `cfc25a1397ab74906e91ba57fe4b7261c9b25be49271908cf0780592840a4175`） | archived |
| SRC-455 | GUIDANCE | 在留申請在线范围与支付 | https://www.moj.go.jp/isa/content/001351658.pdf；https://www.moj.go.jp/isa/11_00107.html | 见快照 | 2026-11-23；部分快照 2026-11-29；2026-12-29 刷新支付页 | `policy-sources/2026-01-05-jp-isa-online-scope.pdf`（sha256 `b5e5d38f577f0eec672e75454727c3fb3057187d4ea7b4a6af67cdac2416c1b1`）；`policy-sources/2026-12-29-jp-isa-online-fees.html`（sha256 `30764936145c1251a3226a9816c95dd14caecbe6276a5c15a245469f01f7216d`） | archived |
| SRC-456 | GUIDANCE | 生活・就労ガイドブック | https://www.moj.go.jp/isa/support/portal/guidebook_all.html；https://www.moj.go.jp/isa/content/930004717.pdf | 见快照 | 2026-11-23 | `policy-sources/2026-11-23-jp-isa-kikin-japanese-guide.html`（sha256 `12ce5adc7f13a43176f910a201515101be19654ffb942e1311e76a5ba9ccc1fa`）；`policy-sources/2026-11-23-jp-isa-guidebook-entry.pdf`（sha256 `0f0c1aeb1e7f4b4a55ff5e90a9a1397386cdb1763f8598a0fa937362b184e407`） | archived |
| SRC-457 | GUIDANCE | 特定在留カード | https://www.moj.go.jp/isa/tokutei.html | 见快照 | 2026-11-23 | `policy-sources/2026-11-23-jp-isa-integrated-card.html`（sha256 `20899c13634a6ac1e78f96671e160817668bcfcb262a32cfbb9195c7c3512a0e`） | archived |
| SRC-458 | LAW | 特定活動告示与就労资格资料 | https://www.moj.go.jp/isa/policies/bill/nyukan_hourei_h02.html；https://www.moj.go.jp/isa/content/001476108.pdf；https://www.moj.go.jp/isa/content/001436513.pdf；https://www.moj.go.jp/isa/content/001389017.pdf；https://www.moj.go.jp/isa/applications/status/designatedactivities07.html；https://www.moj.go.jp/isa/applications/status/designatedactivities08.html | 见快照 | 2026-11-23；2026-12-13 刷新 | `policy-sources/2026-12-01-jp-isa-designated-activities-notice.html`（sha256 `f8a8eb551ba86bce1c09099889c13d79bd00a4fc64e1da879428f2754f27cbac`）；`policy-sources/2026-12-01-jp-isa-designated-activities-notice.pdf`（sha256 `9f30f3a328137f1c5d9dd9a5ccd78ff4020dbf25025242a4e44d4496da0af544`）；`policy-sources/2026-11-23-jp-isa-designated-work.pdf`（sha256 `6c79d7c145e07dc5ec7f08e23cf639ec188355d076b687e81b51d5b6eb2907b9`）；`policy-sources/2026-11-23-jp-isa-designated-activities-list.pdf`（sha256 `af12f5689945ea7a1d14074474d0197c6c824bffbc5d630436fbd411b0a0adb8`）；`policy-sources/2026-11-23-jp-isa-designated-research.html`（sha256 `9e4a0efd8dd5ba26fd3dd03b730562e2feb8bf78e9bc49d0af45951c10da591d`）；`policy-sources/2026-11-23-jp-isa-designated-information-processing.html`（sha256 `6295193bb424b6338e9659256d062fc7e2efc5a134aa0f69dfd804f365221218`） | archived |
| SRC-459 | GUIDANCE | 東京・広島法務局帰化证据清单 | https://houmukyoku.moj.go.jp/tokyo/page000001_00891.html；https://houmukyoku.moj.go.jp/hiroshima/page000001_01045.html | 见快照 | 2026-11-23 | `policy-sources/2026-11-23-jp-tokyo-kika-evidence.html`（sha256 `15f04d088ea9df3147e7a91105dbfc198675471dcccaf19ac3fe090d7f413e32`）；`policy-sources/2026-11-23-jp-hiroshima-kika-china-evidence.html`（sha256 `df0b98c9475e7f6b58992ba158bdb50f8f14945ee31c27410bee550379503d52`） | archived |
| SRC-460 | GUIDANCE | 国籍法官方参考英译 | https://www.japaneselawtranslation.go.jp/ja/laws/download/4713/14/s25Aa001470504je16.0_r4A102.pdf | 见快照 | 2026-11-23 | `policy-sources/2026-11-23-jp-moj-nationality-translation.pdf`（sha256 `e46ba90d41e379e07dda8aea025bfa5e404c5e3be0ba138066237647bd418a80`） | archived；dynamic（站点把直接链接一律跳转到"请从首页进入"的说明页，脚本无法核对，需在浏览器中从首页进入人工核对） |
| SRC-461 | GUIDANCE | 普通再入国与難民旅行証明書手续 | https://www.moj.go.jp/isa/immigration/procedures/16-5.html；https://www.moj.go.jp/isa/refugee/procedures/16-7.html；https://www.moj.go.jp/isa/refugee/procedures/ryokou_00001.html | 见快照 | 2026-11-23 | `policy-sources/2026-11-22-jp-isa-reentry-application.html`（sha256 `efa1298369ebf91eca0fd8608def5948474a0fadc47bd2f16d0f71f6b96e2319`）；`policy-sources/2026-11-23-jp-isa-refugee-travel-application.html`（sha256 `1ef3e798ca2d99df68372c7d955691517d35a1b2e537506e292fe08b0184b3c2`）；`policy-sources/2026-11-23-jp-isa-refugee-travel.html`（sha256 `a7b2f2e22116e420bcbc16309ee8d151cd374ee57a28ba41e5bc72a47e437baf`） | archived |
| SRC-462 | LAW | 驻外领事费用 | https://laws.e-gov.go.jp/api/2/law_data/327CO0000000074?response_format=xml&law_full_text_format=xml；https://laws.e-gov.go.jp/api/2/law_data/327M50000020004?response_format=xml&law_full_text_format=xml（法令页面：https://laws.e-gov.go.jp/law/327CO0000000074） | 见快照 | 2026-11-23 | `policy-sources/2026-11-23-jp-egov-consular-fees-order.xml`（sha256 `763b555edbae194526b78fcd9afe1214cfb94f1dbcd236eef6ae41058399d956`）；`policy-sources/2026-11-23-jp-egov-consular-fees-regulation.xml`（sha256 `fb6cc2334119170f9f4d89cd54dfcf83aab987b04a83dc57af0e145632df8a45`） | archived |
| SRC-200 | LAW | Migration Regulations 1994（Compilation 292，卷 1–3） | https://www.legislation.gov.au/F1996B03551/2026-11-12/2026-11-12/text （正文分卷：https://www.legislation.gov.au/F1996B03551/2026-11-12/2026-11-12/text/original/epub/OEBPS/document_1/document_1.html https://www.legislation.gov.au/F1996B03551/2026-11-12/2026-11-12/text/original/epub/OEBPS/document_2/document_2.html https://www.legislation.gov.au/F1996B03551/2026-11-12/2026-11-12/text/original/epub/OEBPS/document_3/document_3.html） | 2026-11-12 | 2026-11-23 | `policy-sources/2026-11-12-au-migration-regulations-1994-vol1.html`（sha256 `8bd51e1c4db77f7fabeae91e722504253851b701950dafc6a7ee2cf4bcd883c6`）、`policy-sources/2026-11-12-au-migration-regulations-1994-vol2.html`（sha256 `895af717db009d1b024983727620f02361b7df9f0cf4ab66a134acf87f0d316a`）、`policy-sources/2026-11-12-au-migration-regulations-1994-vol3.html`（sha256 `4b40e5acf24e31ea8774505041010eeb9ac07a99866751cfd30125d0634b103e`） | archived |
| SRC-201 | LAW | LIN 19/210 技术签证及格线 | https://www.legislation.gov.au/F2019L01400/2019-10-31/2019-10-31/text/original/epub/OEBPS/document_1/document_1.html | 2019-10-31 | 2026-11-23 | `policy-sources/2019-10-31-au-lin-19-210-pool-pass-marks.html`（sha256 `972c72c93c43f657ad14efd8eb5e7332ef98a76990d8dc63f20535a0527580c6`） | archived |
| SRC-202 | LAW | LIN 22/022 指定偏远地区 | https://www.legislation.gov.au/F2022L00231/2022-03-02/2022-03-02/text/original/epub/OEBPS/document_1/document_1.html | 2022-03-02 | 2026-11-23 | `policy-sources/2022-03-02-au-lin-22-022-designated-regional-areas.html`（sha256 `86d620e57c6f3e938062a9ebae517b3dd5591084100cb3e97dd0ac12159179a0`） | archived |
| SRC-203 | LAW | LIN 19/216 雇主提名类别豁免 | https://www.legislation.gov.au/F2019L01404/2024-12-07/2024-12-07/text/original/epub/OEBPS/document_1/document_1.html | 2024-12-07 | 2026-11-23 | `policy-sources/2024-12-07-au-lin-19-216-186-exemptions.html`（sha256 `c9888cd702725fca145d1573f97e8d605a34953a4d68a612d3bfe23adebdfdde`） | archived |
| SRC-204 | LAW | Migration (Skilling Australians Fund) Charges Regulations 2018 | https://www.legislation.gov.au/F2018L01092/2024-12-07/2024-12-07/text/original/epub/OEBPS/document_1/document_1.html | 2024-12-07 | 2026-11-23 | `policy-sources/2024-12-07-au-saf-charges-regulations-2018.html`（sha256 `6ab40dcc0bc214a542357a7db126fbaa10622fafdd6b81fc27b41c3d1d726d1f`） | archived |
| SRC-205 | LAW | LIN 25/014 Functional English | https://www.legislation.gov.au/F2025L00904/2025-08-06/2025-08-06/text/original/epub/OEBPS/document_1/document_1.html | 2025-08-06 | 2026-11-23 | `policy-sources/2025-08-06-au-lin-25-014-functional-english.html`（sha256 `3b7bab57ffeb4aa8c7138b909e519fe822a651c05dce6d1ee4df60c390823e9a`） | archived |
| SRC-206 | LAW | LIN 25/016 英语考试、成绩与护照 | https://www.legislation.gov.au/F2025L00905/2025-08-06/2025-08-06/text/original/epub/OEBPS/document_1/document_1.html | 2025-08-06 | 2026-11-23 | `policy-sources/2025-08-06-au-lin-25-016-language-tests-scores-passports.html`（sha256 `ddf1bd3e693591a6b876c44302a2d47ec7dd232af76683f9054067914047fd89`） | archived |
| SRC-207 | LAW | LIN 19/051 技术职业与评估机构 | https://www.legislation.gov.au/F2019L00278/2026-03-28/2026-03-28/text/original/epub/OEBPS/document_1/document_1.html | 2026-03-28 | 2026-11-23 | `policy-sources/2026-03-28-au-lin-19-051-skilled-occupations.html`（sha256 `be0a63a30b3e2d5b0b60654f9e8c101ddf5230d8604317ff122b6701d24cb4d5`） | archived |
| SRC-208 | LAW | LIN 24/089 雇主提名职业清单 | https://www.legislation.gov.au/F2024L01618/2026-03-28/2026-03-28/text/original/epub/OEBPS/document_1/document_1.html | 2026-03-28 | 2026-11-23 | `policy-sources/2026-03-28-au-lin-24-089-186-csol-occupations.html`（sha256 `ad71f913ab0aeb6a157aa4f215e2f9e90c0d2cbde65ac497becbd8c83ca2922c`） | archived |
| SRC-209 | LAW | Australian Citizenship Regulation 2016 | https://www.legislation.gov.au/F2016L01916/2026-07-01/2026-07-01/text/original/epub/OEBPS/document_1/document_1.html | 2026-07-01 | 2026-11-23 | `policy-sources/2026-07-01-au-citizenship-regulation-2016.html`（sha256 `a321c5d59388fa3294996dc4aa3cbb44f4943e7ab89b01921f59222cd44271cf`） | archived |
| SRC-210 | LAW | IMMI 18/033 市场年薪 | https://www.legislation.gov.au/F2018L00284/2026-07-01/2026-07-01/text/original/epub/OEBPS/document_1/document_1.html | 2026-07-01 | 2026-11-23 | `policy-sources/2026-07-01-au-immi-18-033-amsr-annual-earnings.html`（sha256 `84cb1092d5fb0eb4864f04d141f9245ee96b285154924b72b5193ffa657790bc`） | archived |
| SRC-211 | LAW | Migration Act 1958（Compilation 172，卷 2） | https://www.legislation.gov.au/C1958A00062/2026-10-08/2026-10-08/text/original/epub/OEBPS/document_2/document_2.html | 2026-10-08 | 2026-11-23 | `policy-sources/2026-10-08-au-migration-act-1958-vol2.html`（sha256 `85cfa9c63bfebe5a85e2c2e84f7f69e66f38bcf77a522072a29c0f7796f6875c`） | archived |
| SRC-212 | LAW | Fair Work Regulations 2009 | https://www.legislation.gov.au/F2009L02356/2026-11-01/2026-11-01/text/original/epub/OEBPS/document_1/document_1.html | 2026-11-01 | 2026-11-23 | `policy-sources/2026-11-01-au-fair-work-regulations-2009.html`（sha256 `175e98d98e660b54732442fc45a206ec5946a3873d9101587c8fd40e927f760b`） | archived |
| SRC-213 | LAW | Health Insurance Act 1973 | https://www.legislation.gov.au/C2004A00101/2026-11-04/2026-11-04/text/original/epub/OEBPS/document_1/document_1.html | 2026-11-04 | 2026-11-23 | `policy-sources/2026-11-04-au-health-insurance-act-1973-vol1.html`（sha256 `a76febada28d2ccddca89e373a526074a2f21389cb599030f797c7f4c10e5713`） | archived |
| SRC-214 | GUIDANCE | 内政部雇主提名薪资要求 | https://immi.homeaffairs.gov.au/visas/employing-and-sponsoring-someone/sponsoring-workers/nominating-a-position/salary-requirements | —（动态页面） | 2026-11-23 | `policy-sources/2026-11-23-au-immi-salary-requirements.html`（sha256 `8866e256c8c38dda8ddebd68f6f37ee98503a63941873cf0a252bad7495d501f`） | archived |
| SRC-215 | GUIDANCE | 内政部入籍面试与考试 | https://immi.homeaffairs.gov.au/citizenship/test-and-interview/learn-about-citizenship-interview-and-test | —（动态页面） | 2026-11-23 | `policy-sources/2026-11-23-au-immi-citizenship-test.html`（sha256 `77e0f6b06bc8c0b177f6967638699585dc59a37d57055327f6c11456279d363a`） | archived |
| SRC-216 | GUIDANCE | 内政部新西兰公民直接入籍指引 | https://immi.homeaffairs.gov.au/entering-and-leaving-australia/new-zealand-citizens/pathway-to-permanent-resident-and-citizenship | —（动态页面） | 2026-11-23 | `policy-sources/2026-11-23-au-immi-citizenship-nz-direct.html`（sha256 `729192a53dabb7f10f030aaed001d58ac1fbe90e890da75d806d45079876b853`） | archived |
| SRC-217 | GUIDANCE | 内政部 Form 1298i（12/26） | https://immi.homeaffairs.gov.au/form-listing/forms/1298i.pdf | 12/26 | 2026-11-23；2026-12-21 刷新 | `policy-sources/2026-12-09-au-immi-citizenship-form1298i.pdf`（sha256 `2de24f3c7f7a5775f8d3f6e32cf3b7593f3006d1eef1dce33b432c4bdbcc7159`） | archived |
| SRC-218 | GUIDANCE | 内政部 Significant Cost Threshold | https://immi.homeaffairs.gov.au/help-support/meeting-our-requirements/health/protecting-health-care-and-community-services | —（动态页面） | 2026-11-23 | `policy-sources/2026-11-23-au-immi-health-sct.html`（sha256 `04d980fecff773faf2f5d4d4b9244ca243035f861bb188ac4e74bae882377a79`） | archived |
| SRC-219 | GUIDANCE | 内政部 Health waiver | https://immi.homeaffairs.gov.au/help-support/meeting-our-requirements/health/health-waiver | —（动态页面） | 2026-11-23 | `policy-sources/2026-11-23-au-immi-health-waiver.html`（sha256 `5da24d2679f3183ab87327e83a55fe5daf135c8755621d0ef159642489ab32a7`） | archived |
| SRC-220 | GUIDANCE | 内政部签证品格审查 | https://immi.homeaffairs.gov.au/help-support/meeting-our-requirements/character | —（动态页面） | 2026-11-23 | `policy-sources/2026-11-23-au-immi-character.html`（sha256 `436634c6fc24670761e86baef17c7d82040d22c9452908f692fe1570cc97772d`） | archived |
| SRC-221 | GUIDANCE | 内政部签证费率 | https://immi.homeaffairs.gov.au/visas/getting-a-visa/fees-and-charges/current-visa-pricing | —（动态页面） | 2026-11-23 | `policy-sources/2026-11-23-au-immi-visa-fees-pricing.html`（sha256 `c2a74843b61c5da7a6f5ecfcc341b45e8d2ab8da5ab5151f3879496706ae8f34`） | archived |
| SRC-225 | GUIDANCE | 内政部技术移民职业评估 | https://immi.homeaffairs.gov.au/visas/working-in-australia/skills-assessment | —（动态页面） | 2026-11-23 | `policy-sources/2026-11-23-au-immi-skills-assessment.html`（sha256 `42c9875accba8edc3898927f8aed6cd5b4fcf20d5bbcfb93ea470aa876b3cb5c`） | archived |
| SRC-226 | GUIDANCE | 内政部 Competent English 考试和成绩 | https://immi.homeaffairs.gov.au/help-support/meeting-our-requirements/english-language/competent-english | —（动态页面） | 2026-11-23 | `policy-sources/2026-11-23-au-immi-english-competent.html`（sha256 `89b69eaa9ef88fdc05222fcbe936179595350d833076d856578e479e5a077cb5`） | archived |
| SRC-229 | GUIDANCE | IELTS 官方成绩说明（Overall band score） | https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail | —（动态页面） | 2026-11-23；2026-12-13 刷新 | `policy-sources/2026-12-13-au-ielts-scoring-in-detail.html`（sha256 `591848ccc82687d283e683ccc2d632e03dc036ecd0c1beb7ba4cd22dc610730f`） | archived |
| SRC-230 | LAW | 新西兰：居民身份、旅行、变更、再发与通用递交条件 | https://opmanual.immigration.govt.nz/content/en/43640.html ；https://opmanual.immigration.govt.nz/content/en/46504.html ；https://opmanual.immigration.govt.nz/content/en/44893.html ；https://opmanual.immigration.govt.nz/content/en/30976.html ；https://opmanual.immigration.govt.nz/content/en/30990.html ；https://opmanual.immigration.govt.nz/content/en/31004.html ；https://opmanual.immigration.govt.nz/content/en/30942.html ；https://opmanual.immigration.govt.nz/content/en/30943.html ；https://opmanual.immigration.govt.nz/content/en/31105.html ；https://opmanual.immigration.govt.nz/content/en/48291.html ；https://opmanual.immigration.govt.nz/content/en/44897.html ；https://opmanual.immigration.govt.nz/content/en/30496.html ；https://opmanual.immigration.govt.nz/content/en/30497.html ；https://opmanual.immigration.govt.nz/content/en/30498.html ；https://opmanual.immigration.govt.nz/content/en/30495.html ；https://opmanual.immigration.govt.nz/content/en/30500.html ；https://opmanual.immigration.govt.nz/content/en/42632.html ；https://opmanual.immigration.govt.nz/content/en/42633.html ；https://opmanual.immigration.govt.nz/content/en/33732.html ；https://opmanual.immigration.govt.nz/content/en/30501.html ；https://opmanual.immigration.govt.nz/content/en/30489.html ；https://opmanual.immigration.govt.nz/content/en/46518.html ；网页版：https://opmanual.immigration.govt.nz/#/showid/43640 | 见各快照版本日 | 2026-11-23；2026-11-24 补档；2026-11-29 迁址重抓 | `policy-sources/2026-11-29-nz-opmanual-43640.html`（sha256 `59e7df21072366341d477c19f2dc07049750c52348c2c6683c9b4a008c82ce51`）；`policy-sources/2026-11-29-nz-opmanual-46504.html`（sha256 `dd4a9cbd220367d4de97075ae22288d213abf119e5dbb722b06a020f7c24d9b9`）；`policy-sources/2026-11-29-nz-opmanual-44893.html`（sha256 `fdd3711318da44f012234a7a136a63cdfea6c2df4f08e866b5dc817a0865e771`）；`policy-sources/2026-11-29-nz-opmanual-30976.html`（sha256 `96166680c49ccbf68321a2652a43dc2adef4ea39df7e221901c19436a21d6f75`）；`policy-sources/2026-11-29-nz-opmanual-30990.html`（sha256 `dc0c5b0cd6483dbaa505bfe9f7c7cb0997d6045f0abc431cfb18821c6887e7f0`）；`policy-sources/2026-11-29-nz-opmanual-31004.html`（sha256 `7b104af6b8eeeb61545fee5ed6a2008c48900b20c3dd8d84958542695c3416c8`）；`policy-sources/2026-11-29-nz-opmanual-30942.html`（sha256 `c5092270591ed8724cec5ba2ddc0e0499912d2050b1ed6b812aa1a6a29d96bc3`）；`policy-sources/2026-11-29-nz-opmanual-30943.html`（sha256 `9d935217db6c26459698bae4b7542ea1cdf5011a918a5c2c5955049a7d4d34f7`）；`policy-sources/2026-11-29-nz-opmanual-31105.html`（sha256 `c0e74fc47544cdda0a91a108cc7008353bbd62d67959a1e5429ebe149f6c022b`）；`policy-sources/2026-11-29-nz-opmanual-48291.html`（sha256 `b8d87d9a6909b1c049a92d1ccb07b765adce0f1b98271e7b22e2b3552c91c5cb`）；`policy-sources/2026-11-29-nz-opmanual-44897.html`（sha256 `62fa4958d2b8f1ffdb8601d7ccaaf945d13c6016585cdfd5de5c43b79ab254f9`）；`policy-sources/2026-11-29-nz-opmanual-30496.html`（sha256 `1afac32625b6577e5fc4e39d376661a8b47e773952df38536b3ef00539dc2526`）；`policy-sources/2026-11-29-nz-opmanual-30497.html`（sha256 `299deb878118a21b8bed05329a29767c517238d482729fd696fc739a712e61c8`）；`policy-sources/2026-11-29-nz-opmanual-30498.html`（sha256 `135532cd1e85da41631d76a3b6b8d929439b7ecc4b0f087b4e2f62917069f770`）；`policy-sources/2026-11-29-nz-opmanual-30495.html`（sha256 `e4be3dd91bae5ab467f950f8731b323eb8fb61ae20b3d1e362d483f44c523f6d`）；`policy-sources/2026-11-29-nz-opmanual-30500.html`（sha256 `1b7d9b103054a7bf5608a0307c8a509c542c57d9c19dc7f5b0e32287d6e3ecd0`）；`policy-sources/2026-11-29-nz-opmanual-42632.html`（sha256 `bfac82464d44c905976213fc04fb116c3ebdc5c26f26ecdc1c1aa0da05f300b2`）；`policy-sources/2026-11-29-nz-opmanual-42633.html`（sha256 `753944ae184f9a5e0c4db8bcbdc9250b484d4f791d79fad281a83ee5ee837647`）；`policy-sources/2026-11-29-nz-opmanual-33732.html`（sha256 `dd1f842a1a51187ec8974365421b5f836183c24a6de3c2edc38b0f347a36d4a9`）；`policy-sources/2026-11-29-nz-opmanual-30501.html`（sha256 `15c28178396cfa3c29c397183499df4c69718aabb86d7fe62ef86f01a6328a6d`）；`policy-sources/2026-11-29-nz-opmanual-30489.html`（sha256 `c443817800532f1cb81aa699c7fa444358cefb32fd1f08dbbf8aa8401ac64508`）；`policy-sources/2026-11-29-nz-opmanual-46518.html`（sha256 `6e3e6b0c72de0d1260c0ba60f51b1b0ea3b6724516d2398abc1cb6b495c8d46a`） | archived |
| SRC-231 | GUIDANCE | 新西兰：DIA Citizenship Guidance Document（2026 年 10 月） | https://www.dia.govt.nz/diawebsite.nsf/Files/Citizenship-2026/$file/Citizenship-Guidance-Document-October-2026.pdf ；https://www.dia.govt.nz/diawebsite.nsf/wpg_URL/Services-Citizenship-Citizenship-policy?OpenDocument | 见各快照版本日 | 2026-11-23 | `policy-sources/2026-10-14-nz-dia-citizenship-guidance.pdf`（sha256 `d9f651659de06f7eed805a8fd18959e34cd71225a539e5c862c74fc4110e223b`）；`policy-sources/2026-11-23-nz-dia-citizenship-policy.html`（sha256 `79858fa4cd956ecbbda5a71294684c014b25547b3fe4552dbd36504300181196`） | archived |
| SRC-232 | GUIDANCE | 新西兰：govt.nz 入籍资格、申请、儿童、宣誓与拟实施考试 | https://www.govt.nz/browse/passports-citizenship-and-identity/nz-citizenship/requirements-for-nz-citizenship/ ；https://www.govt.nz/browse/passports-citizenship-and-identity/nz-citizenship/how-to-apply-for-nz-citizenship/citizenship-ceremonies/ ；https://www.govt.nz/browse/passports-citizenship-and-identity/nz-citizenship/requirements-for-nz-citizenship/character-requirements/ ；https://www.govt.nz/browse/passports-citizenship-and-identity/nz-citizenship/requirements-for-nz-citizenship/requirements-if-youre-a-child/ ；https://www.govt.nz/browse/passports-citizenship-and-identity/nz-citizenship/how-to-apply-for-nz-citizenship/ ；https://www.govt.nz/browse/passports-citizenship-and-identity/nz-citizenship/requirements-for-nz-citizenship/language-requirements/ ；https://www.govt.nz/browse/passports-citizenship-and-identity/nz-citizenship/privileges-and-responsibilities-of-a-citizen/ ；https://www.govt.nz/browse/passports-citizenship-and-identity/nz-citizenship/requirements-for-nz-citizenship/if-you-dont-meet-a-requirement-but-feel-your-situation-is-special/ ；https://www.govt.nz/browse/passports-citizenship-and-identity/nz-citizenship/citizenship-test/ | 见各快照版本日 | 2026-11-23 | `policy-sources/2026-11-23-nz-govt-citizenship-requirements.html`（sha256 `77b95c2d6076d4e90a06224e9d28be649f4dd0c2a783d1c01718d9ad069746ed`）；`policy-sources/2026-11-23-nz-govt-citizenship-ceremonies.html`（sha256 `f3e3d4be7fff6cacc3b64ae8c9afe896f50185d90fb6fe62102cf7eb4a175121`）；`policy-sources/2026-11-23-nz-govt-citizenship-character.html`（sha256 `a6a5910776c9c4622076b7b8392f70f4c4a92927b92459753b4428149c7223a8`）；`policy-sources/2026-11-23-nz-govt-citizenship-child.html`（sha256 `18cd8c255965284bac8d51ff7dcb4d40e246c90b7a4e57b304b7f50bae116e00`）；`policy-sources/2026-11-23-nz-govt-citizenship-how-to-apply.html`（sha256 `0c36c25792c72ed4106e68e124b8c0194dfbe9f2fb0b06832f87639d17e46826`）；`policy-sources/2026-11-23-nz-govt-citizenship-language.html`（sha256 `1d34907d6eaee2b519394e2da7a2af6d449724b095aeb38608afc59ddda7004d`）；`policy-sources/2026-11-23-nz-govt-citizenship-privileges.html`（sha256 `5b1c24853094797008b0c4d76f7b5558aad80e9bc35759e2e4ad3e8e651d0c61`）；`policy-sources/2026-11-23-nz-govt-citizenship-special.html`（sha256 `abd08a377caba1b6d0c717114c305fc65f9780cdb154878aafd8aac1b6e31a8d`）；`policy-sources/2026-11-23-nz-govt-citizenship-test.html`（sha256 `080626c18e412c88491f0e453f8e675f71ecd7a2dd52ab5a50f2b95a37146d6e`） | archived |
| SRC-233 | POLICY | 新西兰：MBIE 移民费用和征费检讨，历史费率提案及 A6 地区和豁免口径 | https://www.regulation.govt.nz/assets/RIS-Documents/cris2-mbie-ifalr-jun24-v2.pdf ；https://opmanual.immigration.govt.nz/content/en/41440.html ；https://opmanual.immigration.govt.nz/content/en/59391.html ；https://www.regulation.govt.nz/publications-and-resources/regulatory-analysis-summaries/stage-2-cost-recovery-impact-statement-immigration-fee-and-levy-review/ | 见各快照版本日 | 2026-11-23；2026-11-29 迁址重抓；部分快照 2026-12-01；2026-12-21 刷新影响说明页 | `policy-sources/2024-06-01-nz-mbie-cris-immigration-fees.pdf`（sha256 `8117c07e5d0bc2ae79684935309f6bd4371401fd6d5524191b03912f12a6730a`）；`policy-sources/2026-11-29-nz-opmanual-41440.html`（sha256 `a36088f53dac228f887595deed4b1e74d9c3765e6d41a66b5879ff73a8a32884`）；`policy-sources/2026-11-29-nz-opmanual-59391.html`（sha256 `49b957cfeafc2a150554d32da72fb2bc8044ee8c76e10dc2d8bbf0eb98cbfee8`）；`policy-sources/2024-09-19-nz-mfr-cris-immigration-fees-checked-2026-12-21.html`（sha256 `11b44696dc5bcf038396578dc460d2b91661aa35d820b993133cf60412943214`） | archived |
| SRC-234 | GUIDANCE | 新西兰：DIA 入籍收费与调整公告 | https://www.govt.nz/browse/passports-citizenship-and-identity/nz-citizenship/citizenship-fees/ ；https://www.dia.govt.nz/press.nsf/d77da9b523f12931cc256ac5000d19b6/3af634c887fcd7dfcc258e600013912c!OpenDocument ；https://www.regulation.govt.nz/assets/RIS-Documents/Cost-Recovery-Impact-Statement-Citizenship-Fees-Amendment-Regulations-2026.pdf ；https://www.regulation.govt.nz/publications-and-resources/regulatory-analysis-summaries/cost-recovery-impact-statement-citizenship-fees-amendment-regulations-2026/ | 见各快照版本日 | 2026-11-23；部分快照 2026-12-01；2026-12-21 刷新影响说明页 | `policy-sources/2026-11-23-nz-govt-citizenship-fees.html`（sha256 `b43e2b195e2fc7eca398d62263c6e7cd796246235b801aef8ee86a7a4c577336`）；`policy-sources/2026-08-28-nz-dia-citizenship-fees-release.html`（sha256 `942a7d94bb318d792b22437448bd7918813e1073ddb9da91c015aa9ea4e0d863`）；`policy-sources/2026-06-17-nz-dia-cris-citizenship-fees-2026.pdf`（sha256 `fc26cc2f0e239772a7f57937f23e870849cc50e7b174d7bfc78c76a0aabddfa5`）；`policy-sources/2026-06-17-nz-mfr-cris-citizenship-fees-2026-checked-2026-12-21.html`（sha256 `6860c1525dbc9df241589feb6136c82b5a2ca26ced41bcfa3b02f4061892d1c2`） | archived |
| SRC-235 | LAW | 新西兰：Skilled Residence 就业、雇主与工资核算 | https://opmanual.immigration.govt.nz/content/en/77806.html ；https://opmanual.immigration.govt.nz/content/en/64549.html ；https://opmanual.immigration.govt.nz/content/en/77803.html ；https://opmanual.immigration.govt.nz/content/en/89954.html ；https://opmanual.immigration.govt.nz/content/en/77807.html ；网页版：https://opmanual.immigration.govt.nz/#/showid/77806 | 见各快照版本日 | 2026-11-23；2026-11-29 迁址重抓 | `policy-sources/2026-11-29-nz-opmanual-77806.html`（sha256 `025877985d35bd520fea36b9df05b98f1eeaf2439fc3374c941bd47ed8880e5f`）；`policy-sources/2026-11-29-nz-opmanual-64549.html`（sha256 `51119c85206cb382fee182bc9b878a99e89a564cee473233e5b5060bdf253da5`）；`policy-sources/2026-11-29-nz-opmanual-77803.html`（sha256 `a3aac868b4f1cf9b500f54de5a22ca86777213d6db9667abaca15356b50f2da6`）；`policy-sources/2026-11-29-nz-opmanual-89954.html`（sha256 `8eac966d71fcc1bf171ac63e0af76c048912bae24efdb8ab0abd4146f5cb911b`）；`policy-sources/2026-11-29-nz-opmanual-77807.html`（sha256 `8c32497d3a44dad253371da84dd310ab5c42d8dd0db49175ea1850b7fa441f01`） | archived |
| SRC-236 | LAW | 新西兰：Skilled Migrant Category 与附录 21–23 | https://opmanual.immigration.govt.nz/content/en/77811.html ；https://opmanual.immigration.govt.nz/content/en/89664.html ；https://opmanual.immigration.govt.nz/content/en/89665.html ；https://opmanual.immigration.govt.nz/content/en/89666.html ；https://opmanual.immigration.govt.nz/content/en/77812.html ；https://opmanual.immigration.govt.nz/content/en/79840.html ；https://opmanual.immigration.govt.nz/content/en/80476.html ；https://opmanual.immigration.govt.nz/content/en/80474.html ；https://opmanual.immigration.govt.nz/content/en/80475.html ；https://opmanual.immigration.govt.nz/content/en/89966.html ；https://opmanual.immigration.govt.nz/content/en/89967.html ；网页版：https://opmanual.immigration.govt.nz/#/showid/77811 | 见各快照版本日 | 2026-11-23；2026-11-29 迁址重抓；2026-12-13 刷新 | `policy-sources/2026-11-29-nz-opmanual-77811.html`（sha256 `76ee9abd997d3d13ddc4a031cf7d241b3aa627551d2c2d5e818b94b6d3553224`）；`policy-sources/2026-11-29-nz-opmanual-89664.html`（sha256 `08765aabfeac60b08f351ad7985eca26a26c294976002c1713d4846c7b4cdc08`）；`policy-sources/2026-11-29-nz-opmanual-89665.html`（sha256 `626730260d7a825375f7bedd3b713021416ee0ebd7f8610536d5d40e4e5c2ea8`）；`policy-sources/2026-11-29-nz-opmanual-89666.html`（sha256 `2994374bb76158640fda31b4558e882bcf3b1cc227eeb38c3d2717cff76f2d34`）；`policy-sources/2026-11-29-nz-opmanual-77812.html`（sha256 `2a89eafe06effee63f2fedb85ddfe6bcefa54b5cf6ced37229127ea5f6d46139`）；`policy-sources/2026-11-29-nz-opmanual-79840.html`（sha256 `966c14e85511ae500b84a0ec894475e1b8230363fde867a1ddbbc5af46b33e60`）；`policy-sources/2026-12-13-nz-opmanual-80476.html`（sha256 `a9d74ef516265b89d013885c50ddc539a14205c3c919e71f24ec1bed084d01a3`）；`policy-sources/2026-11-29-nz-opmanual-80474.html`（sha256 `b8abae72c6de8de7b2bc489a52a5f95874ef9a99ca8a27601535e13989aa8fcf`）；`policy-sources/2026-11-29-nz-opmanual-80475.html`（sha256 `3b3a86b165e61310bf81206c47fa75588639743774c2619908e00eb85286b760`）；`policy-sources/2026-11-29-nz-opmanual-89966.html`（sha256 `85ab578d0f66776eb24e15fc669b0e16ea8c5c325f11710f4d96f9c91784bf47`）；`policy-sources/2026-11-29-nz-opmanual-89967.html`（sha256 `8a518fb0b0ea425464c6e297b9b4a38336f55ef66255fa9998b7942c53c57390`） | archived |
| SRC-237 | LAW | 新西兰：Green List Tier 1、Tier 2 与附录 13 | https://opmanual.immigration.govt.nz/content/en/77204.html ；https://opmanual.immigration.govt.nz/content/en/77817.html ；https://opmanual.immigration.govt.nz/content/en/77816.html ；https://opmanual.immigration.govt.nz/content/en/77822.html ；https://opmanual.immigration.govt.nz/content/en/77823.html ；https://opmanual.immigration.govt.nz/content/en/80485.html ；https://opmanual.immigration.govt.nz/content/en/77820.html ；网页版：https://opmanual.immigration.govt.nz/#/showid/77204 | 见各快照版本日 | 2026-11-23；2026-11-29 迁址重抓 | `policy-sources/2026-11-29-nz-opmanual-77204.html`（sha256 `432aa9c29e02bb784028ed7fbda1a4a11fdb7c5c5efe7c749983ffca9abdc82b`）；`policy-sources/2026-11-29-nz-opmanual-77817.html`（sha256 `46332c092456b6a705fa73ad4e05f2a39722c44189face66783bffa2bb05d7fd`）；`policy-sources/2026-11-29-nz-opmanual-77816.html`（sha256 `e120b0186c87abd64e480094e66a1850382d3f2b92e95a504c6ebe3a54e1e558`）；`policy-sources/2026-11-29-nz-opmanual-77822.html`（sha256 `a39b663f3bbfee6a977cf6eeef68d750f98865f9c14c2ebeb19b1ad7ad38ad6c`）；`policy-sources/2026-11-29-nz-opmanual-77823.html`（sha256 `f79898e59451efcb420f2a6b6459a9766cc3f00042fe77577c9d9eba76c1ef85`）；`policy-sources/2026-11-29-nz-opmanual-80485.html`（sha256 `92793a3e8e7a27d3ad08b76c67de77933ae6abfb4a6b276130a1c6f3f55d790d`）；`policy-sources/2026-11-29-nz-opmanual-77820.html`（sha256 `18ab230301bff04ae5af00aa323f17388e32d969f054774133a7ff37a4df4d86`） | archived |
| SRC-238 | LAW | 新西兰：Care Workforce、Transport Sector 与附录 14 | https://opmanual.immigration.govt.nz/content/en/78790.html ；https://opmanual.immigration.govt.nz/content/en/77205.html ；https://opmanual.immigration.govt.nz/content/en/78791.html ；https://opmanual.immigration.govt.nz/content/en/78792.html ；https://opmanual.immigration.govt.nz/content/en/87143.html ；https://opmanual.immigration.govt.nz/content/en/79670.html ；https://opmanual.immigration.govt.nz/content/en/79666.html ；网页版：https://opmanual.immigration.govt.nz/#/showid/78790 | 见各快照版本日 | 2026-11-23；2026-11-29 迁址重抓 | `policy-sources/2026-11-29-nz-opmanual-78790.html`（sha256 `145b01a8c61cac5fc91f5f970d199c6e255d9e17cce9602c7c517bde2d1859fa`）；`policy-sources/2026-11-29-nz-opmanual-77205.html`（sha256 `790d32286c2435e8a2912c4f2d5f34041b1664a206bebb51e8cdf0472510481d`）；`policy-sources/2026-11-29-nz-opmanual-78791.html`（sha256 `8c02254b85e337dc876c93a5c49c206e7a45a9746aa96f66b7b9878d4650baf9`）；`policy-sources/2026-11-29-nz-opmanual-78792.html`（sha256 `2ec221a8274829e9bb8e25704d59cbc52745604c34d67a8846df87a1c0a54f1f`）；`policy-sources/2026-11-29-nz-opmanual-87143.html`（sha256 `6b1af5620f0fd7be966c80e6bce024bdef35dfea94879ac4d3095a2371f5d4ef`）；`policy-sources/2026-11-29-nz-opmanual-79670.html`（sha256 `7a110a83fa5611cecd46b13df6af2217110b7e2c4d773765ffd86f99696f1c32`）；`policy-sources/2026-11-29-nz-opmanual-79666.html`（sha256 `dce4c50df5e3de978be8551208dcba08b763eb0751f2abab7bba014bad155518`） | archived |
| SRC-239 | LAW | 新西兰：A4 居民健康标准、医疗证明与豁免，含公共医疗资格说明 | https://opmanual.immigration.govt.nz/content/en/46506.html ；https://opmanual.immigration.govt.nz/content/en/46161.html ；https://opmanual.immigration.govt.nz/content/en/46507.html ；https://opmanual.immigration.govt.nz/content/en/44860.html ；https://opmanual.immigration.govt.nz/content/en/45636.html ；https://opmanual.immigration.govt.nz/content/en/44864.html ；https://www.govt.nz/browse/health/public-health-services/who-can-get-public-health-services-in-nz/ ；网页版：https://opmanual.immigration.govt.nz/#/showid/46506 | 见各快照版本日 | 2026-11-23；2026-11-29 迁址重抓；2026-12-22 刷新 govt.nz 页 | `policy-sources/2026-11-29-nz-opmanual-46506.html`（sha256 `9c7c0a951cf2732cf4b43b3cd0e3051020b0f32ee099d673f0c7658ef1be311d`）；`policy-sources/2026-11-29-nz-opmanual-46161.html`（sha256 `3c59065cfd44dc244aaa36331acedcb4af3668873b62b81fb6c147f622ad0389`）；`policy-sources/2026-11-29-nz-opmanual-46507.html`（sha256 `045a2634ace78e56c65575c3678dc30da0c1561ac6741b74489c25ee27d60889`）；`policy-sources/2026-11-29-nz-opmanual-44860.html`（sha256 `7d510537d04ea9f7da3b2928df99151d177fc98ac66e4656e53d5698516b64d7`）；`policy-sources/2026-11-29-nz-opmanual-45636.html`（sha256 `e49a54fbcfa6e94a488a4e14b87845acb9d78bca3a07b7deecaa399e125f8b98`）；`policy-sources/2026-11-29-nz-opmanual-44864.html`（sha256 `06aac2b5959ea7f7a7e12abf84c2c053f50a7279b4e0833bbf2011544f69f44b`）；`policy-sources/2026-12-22-nz-govt-health-eligibility.html`（sha256 `fc02acd5f20a33d9b87fd188e7142f1a6340371790d8458ec824f6e855986f53`） | archived |
| SRC-240 | LAW | 新西兰：A5 品格、无犯罪证明、延期与 R5.100 制裁 | https://opmanual.immigration.govt.nz/content/en/35057.html ；https://opmanual.immigration.govt.nz/content/en/35053.html ；https://opmanual.immigration.govt.nz/content/en/41439.html ；https://opmanual.immigration.govt.nz/content/en/35058.html ；https://opmanual.immigration.govt.nz/content/en/35059.html ；https://opmanual.immigration.govt.nz/content/en/35060.html ；https://opmanual.immigration.govt.nz/content/en/45181.html ；https://opmanual.immigration.govt.nz/content/en/44449.html ；网页版：https://opmanual.immigration.govt.nz/#/showid/35057 | 见各快照版本日 | 2026-11-23；2026-11-29 迁址重抓 | `policy-sources/2026-11-29-nz-opmanual-35057.html`（sha256 `0ccd8114b85c2f5ba8d450f2e7ed8a4a096d5c3f35efb73b43f4c11fc23f1f62`）；`policy-sources/2026-11-29-nz-opmanual-35053.html`（sha256 `873947d4c8ec7ccdae7186b3543e46025c90a4c931c5efd97e640ba315f8f5f2`）；`policy-sources/2026-11-29-nz-opmanual-41439.html`（sha256 `40a7eb3c22fca69a2ab0db8640b7399ab030ba3c57c165b354d154ed31065695`）；`policy-sources/2026-11-29-nz-opmanual-35058.html`（sha256 `8fc35f8b83e04ec4a55d6c5bd9b3bdca1df15a0c3adf2dc6b4ac3104de53fa4e`）；`policy-sources/2026-11-29-nz-opmanual-35059.html`（sha256 `5ff4807e011e91dafe931d0de06de4cc363820ee9a4c954834862182fe9204d2`）；`policy-sources/2026-11-29-nz-opmanual-35060.html`（sha256 `45f653c75066f866e02120b730a5f0c08331abffa9605affef6bfc3250ec5cf3`）；`policy-sources/2026-11-29-nz-opmanual-45181.html`（sha256 `6f8c2ee0d24c21b3f9b798f1ee98f0a7d7643eba9a40a07218fd05a4470f0303`）；`policy-sources/2026-11-29-nz-opmanual-44449.html`（sha256 `bb4e9f589dc70ef5805999ebf570a10179a9a377fe1f9c592623e9e206761bd7`） | archived |
| SRC-241 | LAW | 新西兰：SR2.10、BF 英语证明及 ESOL；R5.65 预付条件 | https://opmanual.immigration.govt.nz/content/en/77808.html ；https://opmanual.immigration.govt.nz/content/en/30752.html ；https://opmanual.immigration.govt.nz/content/en/30753.html ；https://opmanual.immigration.govt.nz/content/en/30754.html ；https://opmanual.immigration.govt.nz/content/en/30755.html ；https://opmanual.immigration.govt.nz/content/en/64036.html ；https://opmanual.immigration.govt.nz/content/en/30759.html ；https://opmanual.immigration.govt.nz/content/en/45637.html ；https://opmanual.immigration.govt.nz/content/en/31002.html ；网页版：https://opmanual.immigration.govt.nz/#/showid/77808 | 见各快照版本日 | 2026-11-23；2026-11-29 迁址重抓 | `policy-sources/2026-11-29-nz-opmanual-77808.html`（sha256 `a8790f209a42e4227e881074fdefe069d7b9f0ba28731b08edd0761f7b873972`）；`policy-sources/2026-11-29-nz-opmanual-30752.html`（sha256 `519249cb08049e7337ac8775e2e9839e45ca9fbf75563c58e90250c2ef590f5f`）；`policy-sources/2026-11-29-nz-opmanual-30753.html`（sha256 `8c162a6b02ecd59a37e5887cac2065e1b57265ab60d3553f8b10eac885b9ec5d`）；`policy-sources/2026-11-29-nz-opmanual-30754.html`（sha256 `010668b4717d43225f0be9018f365ce3f73bc6a4c6dbd525fd1d696a0e12c6a5`）；`policy-sources/2026-11-29-nz-opmanual-30755.html`（sha256 `3ed5a6a5c54c09b95210573ef610d9f4b35b5546209eec8cbd49260d99d2890a`）；`policy-sources/2026-11-29-nz-opmanual-64036.html`（sha256 `6de0058dcc0976edb5eca085214526b694783123f8ea240933f2ee73e4c36658`）；`policy-sources/2026-11-29-nz-opmanual-30759.html`（sha256 `bc2b2876b82469413d9eedcf97cf85c653af2023e51774129833e19674d36c1e`）；`policy-sources/2026-11-29-nz-opmanual-45637.html`（sha256 `5225aa8269435d1389a817532647504eb3e90eceae67f16b5d2432a849330bf4`）；`policy-sources/2026-11-29-nz-opmanual-31002.html`（sha256 `8e0234602333a44c9e8a57d4d348145bc7eb1b16e7848d42ce5fe7e368e72178`） | archived |
| SRC-242 | LAW | 新西兰：F2 伴侣类、担保与既往未纳入申请的家属 | https://opmanual.immigration.govt.nz/content/en/46503.html ；https://opmanual.immigration.govt.nz/content/en/46176.html ；https://opmanual.immigration.govt.nz/content/en/46502.html ；https://opmanual.immigration.govt.nz/content/en/30880.html ；https://opmanual.immigration.govt.nz/content/en/30882.html ；https://opmanual.immigration.govt.nz/content/en/46515.html ；https://opmanual.immigration.govt.nz/content/en/66589.html ；https://opmanual.immigration.govt.nz/content/en/44896.html ；网页版：https://opmanual.immigration.govt.nz/#/showid/46503 | 见各快照版本日 | 2026-11-23；2026-11-29 迁址重抓 | `policy-sources/2026-11-29-nz-opmanual-46503.html`（sha256 `ffd1651de36edd8f3009f0cd853f21d1f4054fe1dda32ae9a024f358a2496beb`）；`policy-sources/2026-11-29-nz-opmanual-46176.html`（sha256 `60e8c2f2df3b7a05a89952362af019cd6e056e688aad1a1d467cc2f85e725b17`）；`policy-sources/2026-11-29-nz-opmanual-46502.html`（sha256 `641b3bfeb038cf333894be477337608dadc779cf660e6cc673b59cfb23a2975a`）；`policy-sources/2026-11-29-nz-opmanual-30880.html`（sha256 `7f1488ff8b3ab9c56b62b8e0c8eec3455acca04633a58ca4f7eb3bd47640b2ed`）；`policy-sources/2026-11-29-nz-opmanual-30882.html`（sha256 `7329ae85fb1fccae291831e7a3788aa98088f7e7b6c405abae12a267a9465dba`）；`policy-sources/2026-11-29-nz-opmanual-46515.html`（sha256 `0f2aa4767a32b3860048e591753517fc8639311633b3bd58291a78abe9b581c0`）；`policy-sources/2026-11-29-nz-opmanual-66589.html`（sha256 `97d9285ab42c7730f23445880beabf83ddd4cb4e2adbd677548c38eddfc9a341`）；`policy-sources/2026-11-29-nz-opmanual-44896.html`（sha256 `a2e49e63a437d49f21d38993d3c22bbe97fe43a02c4ea392668316fa13757e3c`） | archived |
| SRC-243 | LAW | 新西兰：F4 父母类、R4 担保条件与收入表 | https://opmanual.immigration.govt.nz/content/en/73244.html ；https://opmanual.immigration.govt.nz/content/en/44878.html ；https://opmanual.immigration.govt.nz/content/en/73238.html ；https://opmanual.immigration.govt.nz/content/en/73239.html ；https://opmanual.immigration.govt.nz/content/en/73241.html ；https://opmanual.immigration.govt.nz/content/en/73242.html ；https://opmanual.immigration.govt.nz/content/en/73243.html ；https://opmanual.immigration.govt.nz/content/en/73246.html ；https://opmanual.immigration.govt.nz/content/en/73236.html ；https://opmanual.immigration.govt.nz/content/en/30983.html ；https://opmanual.immigration.govt.nz/content/en/30985.html ；https://opmanual.immigration.govt.nz/content/en/46713.html ；网页版：https://opmanual.immigration.govt.nz/#/showid/73244 | 见各快照版本日 | 2026-11-23；2026-11-29 迁址重抓 | `policy-sources/2026-11-29-nz-opmanual-73244.html`（sha256 `be89c79a3b758e33854c45de251d5a0f3434f898ddd4918fbea56a6ec4fbfead`）；`policy-sources/2026-11-29-nz-opmanual-44878.html`（sha256 `8912f0c25573290a9defdc68646f22ba38c9fdcb72ab886c5077036679714f7a`）；`policy-sources/2026-11-29-nz-opmanual-73238.html`（sha256 `f2c3f6b7d763a316f11c0b3be5d38c030c408b83370ac1ad469a34f46f8f7327`）；`policy-sources/2026-11-29-nz-opmanual-73239.html`（sha256 `1f44c701fcccab8305e2567c46677dc7dac436950709500093b08af7c466f045`）；`policy-sources/2026-11-29-nz-opmanual-73241.html`（sha256 `b72f1f9b62b4946b290b11d7425df6431a3a5c2e982d5a36bd41c0db7d3c540b`）；`policy-sources/2026-11-29-nz-opmanual-73242.html`（sha256 `6dbdc31068030347309cfee7c0c91a3317898fe425dfcbc0e349f2f10bd08c95`）；`policy-sources/2026-11-29-nz-opmanual-73243.html`（sha256 `c061b016d43c66849177f4e6009eb7d987e818c05f0b1e7677cccc0db1d39fe9`）；`policy-sources/2026-11-29-nz-opmanual-73246.html`（sha256 `fd351b2d3467f88d7b91c0d59d5053d4c82409722b758c210280b7e04e54c59f`）；`policy-sources/2026-11-29-nz-opmanual-73236.html`（sha256 `8d6acfba8b759d29fca5c56721e9c020658ab5655dfb248cb288441297cbb7e7`）；`policy-sources/2026-11-29-nz-opmanual-30983.html`（sha256 `27b19e5198534103e59f4d7508ee49124b8a9eaf3e33daae5563003a9ce3780a`）；`policy-sources/2026-11-29-nz-opmanual-30985.html`（sha256 `8cd5464ed99ea4ee29e51593201859a1441fc5e038acf214eb9d2b54ef824c8c`）；`policy-sources/2026-11-29-nz-opmanual-46713.html`（sha256 `6bea97d64267480fbda1611ca1395761cc61081e68f522e4bbb0d746800d040b`） | archived |
| SRC-244 | LAW | 新西兰：BN 积极投资者及 BM 商业品格 | https://opmanual.immigration.govt.nz/content/en/78330.html ；https://opmanual.immigration.govt.nz/content/en/63834.html ；https://opmanual.immigration.govt.nz/content/en/63832.html ；https://opmanual.immigration.govt.nz/content/en/78360.html ；https://opmanual.immigration.govt.nz/content/en/78361.html ；https://opmanual.immigration.govt.nz/content/en/78329.html ；https://opmanual.immigration.govt.nz/content/en/78331.html ；https://opmanual.immigration.govt.nz/content/en/78333.html ；https://opmanual.immigration.govt.nz/content/en/89936.html ；https://opmanual.immigration.govt.nz/content/en/78345.html ；https://opmanual.immigration.govt.nz/content/en/89938.html ；https://opmanual.immigration.govt.nz/content/en/78351.html ；https://opmanual.immigration.govt.nz/content/en/78353.html ；https://opmanual.immigration.govt.nz/content/en/78349.html ；https://opmanual.immigration.govt.nz/content/en/78356.html ；https://opmanual.immigration.govt.nz/content/en/92488.html ；https://opmanual.immigration.govt.nz/content/en/89941.html ；网页版：https://opmanual.immigration.govt.nz/#/showid/78330 | 见各快照版本日 | 2026-11-23；2026-11-29 迁址重抓；2026-12-11 刷新 BN6、BN7.10；2026-12-22 加 BN3.5、BN8.10 | `policy-sources/2026-11-29-nz-opmanual-78330.html`（sha256 `a59ef7716b98ac7e093adb458c8a131dc962e4686a788582d3d18e9cf7662515`）；`policy-sources/2026-11-29-nz-opmanual-63834.html`（sha256 `c5808b8768440ba97007367935f3def0a55debbf7bd5400dcdeedb001e479b3d`）；`policy-sources/2026-11-29-nz-opmanual-63832.html`（sha256 `6ea205693bd8759a5496a8257314742bfc78482f8d8f32538705e679070ba09e`）；`policy-sources/2026-11-29-nz-opmanual-78360.html`（sha256 `9a29b464a44960dea91bc1d35d1ebe16c728d7900abfb4db1d34ae25f4ac2b4d`）；`policy-sources/2026-11-29-nz-opmanual-78361.html`（sha256 `65ed36105009ba26ac063b6ca863ba1444f1feab2f9972e48786c6d5fe3a4b1b`）；`policy-sources/2026-11-29-nz-opmanual-78329.html`（sha256 `128cbb49ecd27d4e00eb9e5637acbd9e60f88fcc960ec67ff212eaf1242bda94`）；`policy-sources/2026-11-29-nz-opmanual-78331.html`（sha256 `d434b3963ccfd928cfde928e871809f5e63df5d743648b682e799b341cf21796`）；`policy-sources/2026-11-24-nz-opmanual-78333.html`（sha256 `d7a7da86d8540086f7593e3d330ccb4b3a55adc9e375061011c951e06910b699`）；`policy-sources/2026-11-29-nz-opmanual-89936.html`（sha256 `f8af377baece65d1f46e90e5b44bdd81fb3d507fcba0cf0e4de530a409a6d1a8`）；`policy-sources/2026-11-29-nz-opmanual-78345.html`（sha256 `f8d30c60cf79910170075c6f59b30940e0f939c40cd5829df5a00aa7c6d3c5cf`）；`policy-sources/2026-12-07-nz-opmanual-89938.html`（sha256 `ff3de878d07a5b978b0e758c086850ab89b56b61440fffd18ebeffc078f93c49`）；`policy-sources/2026-11-29-nz-opmanual-78351.html`（sha256 `2702f65e042113fd1931b502c4c615be4a56159241bbdec42c8939108c557ebc`）；`policy-sources/2026-11-29-nz-opmanual-78353.html`（sha256 `09c113622d4ccc8105cee5d6cb8e93ee62acb5e356ca67fa8df6cd1a4d9a8891`）；`policy-sources/2026-11-29-nz-opmanual-78349.html`（sha256 `d80ca0a3df1800f934162f20572dbff369027bd5fef029344032454308732ceb`）；`policy-sources/2026-11-29-nz-opmanual-78356.html`（sha256 `7ac4b448b664f3801ce4bf58f5aea9019ab20552fa81421ac48809f097200f7b`）；`policy-sources/2026-11-24-nz-opmanual-92488.html`（sha256 `61b5528195b97164246bf38f61d4291f726321f2305b3f9426add0ed2e724dfa`）；`policy-sources/2026-11-24-nz-opmanual-89941.html`（sha256 `827c12483814998238f1d57843f4ef9a64dacc85e17be9f7ee2147df4ed527a8`） | archived |
| SRC-245 | LAW | 新西兰：BD2 商业投资者工签及 BI 居民签证 | https://opmanual.immigration.govt.nz/content/en/88421.html ；https://opmanual.immigration.govt.nz/content/en/88541.html ；https://opmanual.immigration.govt.nz/content/en/88545.html ；https://opmanual.immigration.govt.nz/content/en/88546.html ；https://opmanual.immigration.govt.nz/content/en/88547.html ；https://opmanual.immigration.govt.nz/content/en/88423.html ；https://opmanual.immigration.govt.nz/content/en/88422.html ；https://opmanual.immigration.govt.nz/content/en/88429.html ；网页版：https://opmanual.immigration.govt.nz/#/showid/88421 | 见各快照版本日 | 2026-11-23；2026-11-29 迁址重抓；2026-12-11 刷新 BD2.25 | `policy-sources/2026-11-29-nz-opmanual-88421.html`（sha256 `7148f5129254cfbfd698cc9cedb8c7b5283be0441895d508f994ae60435c713b`）；`policy-sources/2026-11-29-nz-opmanual-88541.html`（sha256 `1a7bac30db8f5954f2c9445c1b703f65b6fa14057042e615799c5ed19cabbbc2`）；`policy-sources/2026-11-29-nz-opmanual-88545.html`（sha256 `8c0f88d1eefe5e3fe71f61f6343f2b5ba0d598d39b5276b9a10f117d5708e854`）；`policy-sources/2026-11-24-nz-opmanual-88546.html`（sha256 `0831e9a03e609a18ecb1774f2a75355f43ac8099370cc8bf89faf2d4807b0eb1`）；`policy-sources/2026-11-29-nz-opmanual-88547.html`（sha256 `c1359493fea7af9599fcb2ce4fda38fd7855d5a3bf03dc1962ba9a3b10b9c729`）；`policy-sources/2026-11-29-nz-opmanual-88423.html`（sha256 `0f1dd421f64ee43dc56e982b5c09b004db1fd25d314fe5fbd0c4f7ed0c818ee2`）；`policy-sources/2026-11-29-nz-opmanual-88422.html`（sha256 `5308bef38ada7c84ca7f929cc4794f042e2a05c19351fa6ad871a4c30c08a0a8`）；`policy-sources/2026-11-29-nz-opmanual-88429.html`（sha256 `a60dbd2e5d280f7b00e8be1929b84d333dec0bd6565d31e0b553c3c45ef91e22`） | archived |
| SRC-246 | LAW | 新西兰：RW5 英语及 RW7 宗教工作者居留 | https://opmanual.immigration.govt.nz/content/en/42677.html ；https://opmanual.immigration.govt.nz/content/en/42669.html ；https://opmanual.immigration.govt.nz/content/en/45652.html ；https://opmanual.immigration.govt.nz/content/en/42672.html ；https://opmanual.immigration.govt.nz/content/en/42676.html ；网页版：https://opmanual.immigration.govt.nz/#/showid/42677 | 见各快照版本日 | 2026-11-23；2026-11-29 迁址重抓 | `policy-sources/2026-11-29-nz-opmanual-42677.html`（sha256 `0019b8769b64add7b43a988abfaa88bf6821616f9b727d083a41e2d3ba060ec1`）；`policy-sources/2026-11-29-nz-opmanual-42669.html`（sha256 `945fbecb517b00ffe5f61cb9d35eb33a2a9b20bec0fae988b717eec793fcb3b9`）；`policy-sources/2026-11-29-nz-opmanual-45652.html`（sha256 `043c2f2519a16dab868cb7e6a4a1dfdcbd1fa3261c6f1338059069e96588f4c6`）；`policy-sources/2026-11-29-nz-opmanual-42672.html`（sha256 `33c51f57b6852b899933aee1570ef1a6be06ae91ab954bf2c4cd3981579204ae`）；`policy-sources/2026-11-29-nz-opmanual-42676.html`（sha256 `948a475aa13ea478cb696249c330cd8d874b605a7bc7b9f50990bf91c7e8f2ab`） | archived |
| SRC-247 | GUIDANCE | 新西兰：IRD 个人税务居民身份 | https://www.ird.govt.nz/international-tax/individuals/tax-residency-status-for-individuals | 见各快照版本日 | 2026-11-23；2026-11-29 刷新 | `policy-sources/2026-11-29-nz-ird-tax-residency.html`（sha256 `d70199e3f4fffdcc79cef3ccfff3ad135ea03f8412929362edb4eff4ec61d31e`） | archived |
| SRC-248 | POLICY | 新西兰：财政部投资移民购房政策分析，非签证资格门槛 | https://www.regulation.govt.nz/assets/RIS-Documents/Supplementary-Analysis-Report-Enabling-investor-visa-holders-to-purchase-or-build-a-home-in-New-Zealand.pdf | 见各快照版本日 | 2026-11-23 | `policy-sources/2025-11-06-nz-treasury-sar-investor-home.pdf`（sha256 `756d6f20ca4f6bfeb2db3ee131562a9ef32bf8b407fafc4fce36a1143aca4060`） | archived |
| SRC-249 | GUIDANCE | 新西兰 INZ 1028《Fees Guide》，申请费、费区和征费 | https://www.immigration.govt.nz/assets/inz/documents/forms-and-guides/Fees-Guide-INZ-1028.pdf | 2026-05 | 2026-12-22 | `policy-sources/2026-05-18-nz-inz-1028-fees-guide.pdf`（sha256 `048a97ce461318cf5ae30a313b12e77dee982d302077c037c05eddfc79c8d49a`） | archived |
| SRC-250 | GUIDANCE | 新西兰 LINZ 投资者签证持有人购房指引与修法沿革 | https://www.linz.govt.nz/sites/default/files/doc/guidance-investor-visa-holders-long-form-march2026-v3.pdf ；https://www.linz.govt.nz/our-work/overseas-investment-regulation/history-overseas-investment-regime | 2026-03-26；沿革页为动态页面 | 2026-11-23 | `policy-sources/2026-03-26-nz-linz-investor-housing.pdf`（sha256 `94111f35ca02668986e3555e221efabab06ed1b77454cd5c4ccce51e7200a047`）；`policy-sources/2026-11-23-nz-linz-investment-history.html`（sha256 `262a67bf6dc4ef6f3978eaf160eb1866b5a74c975fabe672481e79272f866a33`） | archived |
| SRC-251 | LAW | 新西兰 Business Investor 工签家属、临时签证纳入与递交条件；临时签证按递交时的条文审理（E7.10） | https://opmanual.immigration.govt.nz/content/en/88409.html ；https://opmanual.immigration.govt.nz/content/en/46501.html ；https://opmanual.immigration.govt.nz/content/en/45639.html ；https://opmanual.immigration.govt.nz/content/en/34351.html ；网页版：https://opmanual.immigration.govt.nz/#/showid/88409 | 见各快照版本日 | 2026-11-23；2026-11-29 迁址重抓；2026-12-22 加 E7.10 | `policy-sources/2026-11-29-nz-opmanual-88409.html`（sha256 `85021ac3b9a3e9b7adeb13cd3276d9c246c479e3e2126404bc3f54fd0b1114f0`）；`policy-sources/2026-11-29-nz-opmanual-46501.html`（sha256 `4e2bdc19cd2cf8b553b67f49643744bbc6f28ed06fe7a1c6d063dcc1a41f112b`）；`policy-sources/2026-11-29-nz-opmanual-45639.html`（sha256 `1673555cde45c84d8d6cd6ca66b62c42dabd32ab01dead9f44b61e0990e126e9`）；`policy-sources/2022-05-12-nz-opmanual-34351.html`（sha256 `3cb069b36389ad0aa195c8e65407a301ecae53d85ef341a645db803d0c4c23f1`） | archived |
| SRC-252 | LAW | 新西兰居民签证申请人有在新西兰非法居留的受抚养子女 | https://opmanual.immigration.govt.nz/content/en/91965.html ；https://opmanual.immigration.govt.nz/content/en/30996.html ；网页版：https://opmanual.immigration.govt.nz/#/showid/91965 | R5.125：2026-11-12；R5.30：2025-12-14 | 2026-11-23；2026-11-24 补档；2026-11-29 迁址重抓 | `policy-sources/2026-11-29-nz-opmanual-91965.html`（sha256 `5107854b23298c66f46535089d053bb1d3ad7006284f0f3990f2008b61945fd6`）；`policy-sources/2026-11-29-nz-opmanual-30996.html`（sha256 `44d7cb1b2f0e0938f245907d4048b4c65e3b95644f20c1374dd0b6915d5e5ec4`） | archived |
| SRC-821 | LAW | 新西兰 · INZ Amendment Circular No. 2026-38：附录 13（Green List）2027-03-08 起的新版全文，移出 18 个职业，4 个特教老师职业由 Tier 2 移到 Tier 1，4 个职业的资格或注册要求小改（改动说明 p2，Tier 1 pp4–25，Tier 2 pp26–28） | https://www.immigration.govt.nz/assets/inz/documents/amendment-circulars/Amendment-Circular-2026-38.pdf | 2026-11-23 | 2026-12-22 | `policy-sources/2026-11-23-nz-inz-circular-2026-38.pdf`（sha256 `0e4f6c097ea08abe889cfcd1a65c25451c6a9cab342c3b3f6897a1482a2c2dff`） | archived |
| SRC-822 | LAW | 新西兰 · INZ Amendment Circular No. 2026-41：RV2.5 的 2026-11-30 版（pp4–5）与 2027-05-30 版（pp7–8，投资与经营两种承诺方式删去），2027-05-30 起新增 RV3.20.15、RV3.20.20（pp9–10）与 RV4.20.15、RV4.20.20（pp11–12） | https://www.immigration.govt.nz/assets/inz/documents/amendment-circulars/Amendment-Circular-2026-41.pdf | 2026-11-27 | 2026-12-22 | `policy-sources/2026-11-27-nz-inz-circular-2026-41.pdf`（sha256 `a1757e74ebaa652596364d77a4e07123a76f3b34c7198d9805d708c25819894d`） | archived |
| SRC-823 | LAW | 新西兰 · INZ Amendment Circular No. 2026-40：积极投资者 BN3.5 不可接受的风险（p9）、BN6（p10）、BN8.10 转移资金与借款（pp11–12），商业投资者 BD2.25、BD6.1、BD9.60、BD9.85（pp4–7），均自 2026-11-24 起生效 | https://www.immigration.govt.nz/assets/inz/documents/amendment-circulars/Amendment-Circular-2026-40.pdf | 2026-11-26 | 2026-12-22 | `policy-sources/2026-11-26-nz-inz-circular-2026-40.pdf`（sha256 `f72952cd1c34c7ba6fb0a8b8707503196d6c3c4e65c706cffd4412ed732d2e47`） | archived |
| SRC-824 | LAW | 新西兰 · INZ Amendment Circular No. 2026-17：商业投资者工签 BD2.5 目标企业的要求（p4）、BD9.15 不接受的企业（p10）、BD9.35 五个全职当量岗位（p11）、BD9.80 新西兰实体（p12）等，2026-07-06 起生效 | https://www.immigration.govt.nz/assets/inz/documents/amendment-circulars/Amendment-Circular-2026-17.pdf | 2026-07-06 | 2026-12-22 | `policy-sources/2026-07-06-nz-inz-circular-2026-17.pdf`（sha256 `32ce43a63d2db009d7194f888c9eee6ee5f9f18740c3c110fda93585820e31af`） | archived |
| SRC-825 | LAW | 新西兰 · INZ Amendment Circular No. 2025-35：商业投资者工签（BD）与居民签证（BI）的首版全文，2025-11-24 起生效；BD2.1(c)（p8）与 BD9.70（p60）规定有不可接受风险的工签申请必须拒签 | https://www.immigration.govt.nz/assets/inz/documents/amendment-circulars/Amendment-Circular-2025-35.pdf | 2025-10-20 | 2026-12-22 | `policy-sources/2025-10-20-nz-inz-circular-2025-35.pdf`（sha256 `6559f3b643b9c24b043f7974f719bad83476dee4cf8390c95021b14f51e2b583`） | archived |
| SRC-260 | LAW | Citizenship Act 与两部 Citizenship Regulations | https://laws-lois.justice.gc.ca/eng/XML/C-29.xml ；https://laws-lois.justice.gc.ca/eng/XML/SOR-93-246.xml ；https://laws-lois.justice.gc.ca/eng/XML/SOR-2015-124.xml | 见登记备注 | 2026-11-23 | `policy-sources/2026-11-23-ca-citizenship-act.xml`（sha256 `306f0834876ab02efb3fa2ab5be29a891a2ae7d2efd7d1c6c313ece0f16d28bb`）；`policy-sources/2026-11-23-ca-citizenship-regulations.xml`（sha256 `c6762435bd6b77fa22a4420b797f448ed007dcc67c0c538fb53eaf031ae19211`）；`policy-sources/2026-11-23-ca-citizenship-regulations-no2.xml`（sha256 `cda6dd032ed150905bced2968bba6f736f19b2a50dd2c0b20148da67f2fca8b7`） | archived |
| SRC-261 | LAW | Immigration and Refugee Protection Act 与 Regulations | https://laws-lois.justice.gc.ca/eng/XML/I-2.5.xml ；https://laws-lois.justice.gc.ca/eng/XML/SOR-2002-227.xml | 见登记备注 | 2026-11-29 | `policy-sources/2026-11-29-ca-irpa.xml`（sha256 `24abec02796b7dda9f600d5f511c73a2a00de72c396732cb94029e9194c9db0f`）；`policy-sources/2026-11-29-ca-irpr.xml`（sha256 `dc4d06ad3cfff1e82690d258ccd34f709ac1bcc6c18934185a61f197cb198efa`） | archived |
| SRC-262 | GUIDANCE | IRCC 成人及未成年人入籍指南、CRA 税务指引 | https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-citizenship/adult-minor/who.html ；https://www.canada.ca/en/immigration-refugees-citizenship/services/application/application-forms-guides/cit0002.html ；https://www.canada.ca/en/immigration-refugees-citizenship/services/application/application-forms-guides/cit0403.html ；https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-citizenship/adult-minor/who/minor-types.html ；https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-citizenship/adult-minor/who/check-adult-eligibility.html ；https://www.canada.ca/en/revenue-agency/services/tax/international-non-residents/individuals-leaving-entering-canada-non-residents/newcomers-canada-immigrants.html ；https://www.canada.ca/en/immigration-refugees-citizenship/services/application/application-forms-guides/cit0003.html | 见登记备注 | 2026-11-23；2026-12-21 刷新 CRA 页；2026-12-29 换上入籍资格自查页 | `policy-sources/2026-11-23-ca-citizenship-eligibility.html`（sha256 `2c33aa3ab351dc3da721e6f2b64d09549487a1057c9a9e448501d611bbb69a04`）；`policy-sources/2026-11-23-ca-citizenship-adult-guide.html`（sha256 `58dfa55f211a1f61550bbbfe8cb97a7013291db49ddb26d26c5e2cd192098171`）；`policy-sources/2026-11-23-ca-citizenship-minor-51-guide.html`（sha256 `d2fd27f67161de90acf468a70af59571eb79bd254ceeedc805707fb491007414`）；`policy-sources/2026-11-23-ca-citizenship-minor-52-details.html`（sha256 `6c78d552992a27c5ec959f421ba1863263ef058f2ae87a8c0aa3aa5fa4711a28`）；`policy-sources/2026-12-29-ca-citizenship-check-eligibility.html`（sha256 `899d631f84183bfb0e76b029ca614be2fbb0fa24038f393c6de1ef27fcd9d385`）；`policy-sources/2026-12-21-ca-cra-newcomers.html`（sha256 `c7993aca7f4f33ba2e3853a98c14efb432202bbd344a31d6a75d2305a3627ef7`）；`policy-sources/2026-11-23-ca-citizenship-minor-52-form.html`（sha256 `e146f590c905fecbe04d82ef6d8a58e67ab7cf0fccd6e0c92ac70ca96b71b995`） | archived |
| SRC-263 | GUIDANCE | IRCC 入籍语言、考试及豁免 | https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-citizenship/adult-minor/how/adult-forms-documents.html#language ；https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-citizenship/test/study.html ；https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-citizenship/become-canadian-citizen/eligibility/waiver/who.html ；https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-citizenship/adult-minor/who/check-adult-eligibility.html | 见登记备注 | 2026-11-23；2026-12-29 换上成人申请材料页、加上入籍资格自查页 | `policy-sources/2026-12-29-ca-citizenship-adult-forms.html`（sha256 `ccc3138ca922fe2242cbfca1c896acfe6791f373d6da50b45c1af06086eae1fb`）；`policy-sources/2026-11-23-ca-citizenship-test.html`（sha256 `cb6ae1c985290d92e29f0f13c81b5582d63b0867629c49d46a35a70c04ff5c3c`）；`policy-sources/2026-11-23-ca-citizenship-waiver.html`（sha256 `970571d9876a0c5bd681978de3dab53ecb4c9f52d9dce011f670d026e271f872`）；`policy-sources/2026-12-29-ca-citizenship-check-eligibility.html`（sha256 `899d631f84183bfb0e76b029ca614be2fbb0fa24038f393c6de1ef27fcd9d385`） | archived；dynamic（`policy-sources/2026-11-23-ca-citizenship-waiver.html`：官网搬迁后旧地址返回 404，没有找到新地址，沿用本地快照） |
| SRC-264 | GUIDANCE | IRCC 费用表与生效日期 | https://ircc.canada.ca/english/information/fees/fees.asp ；https://ircc.canada.ca/english/information/fees/fee-changes.asp ；https://www.canada.ca/en/immigration-refugees-citizenship/news/notices/right-citizenship-fee-increasing.html | 见登记备注 | 2026-11-23；部分快照 2026-12-01；2026-12-21 刷新费用表 | `policy-sources/2026-12-16-ca-fee-list.html`（sha256 `2a7a0887845d9a9b47b636eda69f85156a5ab56d4e4d75dd7ddf30647535a573`）；`policy-sources/2026-12-01-ca-fee-changes.html`（sha256 `c68e410de6b83608ae824f0143d1f353dc5baca1782fe9086a0001bae3e875c0`）；`policy-sources/2026-11-23-ca-citizenship-fee.html`（sha256 `22d02c5b82a7a89ba46be6682f14c455bfa960814743cea946ebf2206e042c3c`） | archived |
| SRC-265 | GUIDANCE | IRCC 永居身份、PR card 与 PRTD | https://www.canada.ca/en/immigration-refugees-citizenship/services/permanent-residents/status.html ；https://www.canada.ca/en/immigration-refugees-citizenship/services/application/application-forms-guides/guide-5445-applying-permanent-resident-card-card-first-application-replacement-renewal-change-gender-identifier.html ；https://www.canada.ca/en/immigration-refugees-citizenship/services/application/application-forms-guides/guide-5529-applying-permanent-resident-travel-document.html ；https://www.canada.ca/en/immigration-refugees-citizenship/corporate/publications-manuals/operational-bulletins-manuals/permanent-residence/card/permanent-resident-determination.html | 见登记备注 | 2026-11-23、2026-11-29 | `policy-sources/2026-11-23-ca-pr-status.html`（sha256 `f0d702a6014068a337e462453379f4558ed2c85a6edcbb25a9a4d2cc4091d371`）；`policy-sources/2026-11-23-ca-pr-card-guide.html`（sha256 `dcc3f606af5ce028d4dc0c6e066aa2b38d71699873f581b7c50db0ceacff1622`）；`policy-sources/2026-11-23-ca-prtd-guide.html`（sha256 `63bbfd29b0db52538353a687e120aa555d7b8926145aada92e87661c50158952`）；`policy-sources/2026-11-29-ca-pr-residency-pdi.html`（sha256 `59d52d177041d45089a2ad8f49f8927bfc4ddb6514567b0015799b2f4a8eb63b`） | archived |
| SRC-266 | GUIDANCE | IRCC 准入、体检、警证与生物识别 | https://www.canada.ca/en/immigration-refugees-citizenship/services/admissibility-enforcement/inadmissibility/reasons.html ；https://www.canada.ca/en/immigration-refugees-citizenship/services/application/medical-police/medical-exams/requirements-permanent-residents.html ；https://www.canada.ca/en/immigration-refugees-citizenship/services/application/medical-police/police-certificates.html ；https://www.canada.ca/en/immigration-refugees-citizenship/services/admissibility-enforcement/inadmissibility/medical.html ；https://www.canada.ca/en/immigration-refugees-citizenship/services/biometrics/who-needs-to-give.html ；https://www.canada.ca/en/immigration-refugees-citizenship/corporate/mandate/policies-operational-instructions-agreements/public-policies/excempt-ime-2024.html ；https://www.canada.ca/en/immigration-refugees-citizenship/services/application/medical-police/police-certificates/when.html ；https://www.canada.ca/content/dam/ircc/documents/pdf/english/kits/forms/imm0199/01-05-2026/imm0199e.pdf ；https://www.canada.ca/content/dam/ircc/documents/pdf/english/kits/forms/imm5690/01-05-2026/imm5690e.pdf ；https://www.canada.ca/en/immigration-refugees-citizenship/services/application/medical-police/police-certificates/how/hong-kong.html ；https://sps.dubaipolice.gov.ae/wps/wcm/connect/DubaiPolice_en/DubaiPolice/Our-Services/Good-Conduct-Certificate?presentationtemplate=DubaiPolice_Design_2_0/details | 见登记备注 | 2026-11-23 | `policy-sources/2026-11-23-ca-inadmissibility.html`（sha256 `203cd668a3c19028141cee12b105dba5310ad42f2004e13490e9a054fb24032d`）；`policy-sources/2026-11-23-ca-medical-pr.html`（sha256 `063acbc962a42d825beede55898ff31ef07414d252b89d6ff15f62788643ad0d`）；`policy-sources/2026-11-23-ca-police.html`（sha256 `3b731ea4b4c85be9868faebdca4862cad1a0d270608209f7a35c6f0b93b76b5a`）；`policy-sources/2026-11-23-ca-medical-excessive-demand.html`（sha256 `f1fdb6dc13ecd0eb47dc77c6c23d76f5ed63d7e79cb08bbdfcb5cc0d94687d2f`）；`policy-sources/2026-11-23-ca-biometrics.html`（sha256 `07ef16eb3ba8368a0abb01e06bea83d0069a86b89bc26c9f819b12608f4a46fa`）；`policy-sources/2026-11-23-ca-medical-public-policy.html`（sha256 `18173f26c0b9a4503eba8e278724ce47904561732a89d87416985274cf1d57e4`）；`policy-sources/2026-11-23-ca-police-validity.html`（sha256 `133fbcdd075ac9436122bb71b55beff30c5c5d5ce6822fdcf6506b9303133205`）；`policy-sources/2026-11-23-ca-pnp-checklist.pdf`（sha256 `5b596dbe69f00160d34384682009ee9165bca3862245626a290501b5a086e292`）；`policy-sources/2026-11-23-ca-quebec-checklist.pdf`（sha256 `5a54dbf45acdcc5b107e25464cc3fdf6bb635418839f6c1dfff1efe5e4fbc81e`）；`policy-sources/2026-11-23-ca-police-hong-kong.html`（sha256 `6c990637d6d05e019b511279895492e0e7a25c6ec54274d23480106783901d84`）；`policy-sources/2026-11-23-ca-police-dubai.html`（sha256 `affb21a8f166a9c9317f676f1a12709b6bb0593c6f88e6cb00b82f7afd77efeb`） | archived |
| SRC-267 | GUIDANCE | IRCC 三类 Express Entry 项目的资格 | https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/who-can-apply/federal-skilled-workers.html ；https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/who-can-apply/canadian-experience-class.html ；https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/who-can-apply/federal-skilled-trades.html | 见登记备注 | 2026-11-23 | `policy-sources/2026-11-23-ca-ee-fsw.html`（sha256 `5b873b077ada7785a065310d52fb6ef1d8e9815bae8d0b5cf15ad3954b56ee94`）；`policy-sources/2026-11-23-ca-ee-cec.html`（sha256 `502f067e7eb0d7b938de43fbe178c203e979a793d3ee0f0c7db2260b23f47516`）；`policy-sources/2026-11-23-ca-ee-fst.html`（sha256 `2aa310e5781f74bc861b7402c67b6318cc403209c405a634c92cb7b90533b58d`） | archived |
| SRC-268 | GUIDANCE | IRCC Express Entry 资金、语言与学历认证 | https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/documents/proof-funds.html ；https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/documents/language-test.html ；https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/documents/education-assessment.html | 见登记备注 | 2026-11-23 | `policy-sources/2026-11-23-ca-ee-funds.html`（sha256 `818578d55c3627325415a7ec8653b52f11ccb1f48ecb6424ff2a119ddcb2b9ea`）；`policy-sources/2026-11-23-ca-ee-language.html`（sha256 `2181213f1542c8f218a08dd620d0ab54471cf893d86818ddd52829718bc72ff0`）；`policy-sources/2026-11-23-ca-ee-eca.html`（sha256 `cb79ba01b6426b91b531f0288964c1ce31d52958fde1b8c3d7625ae2d81a6ed7`） | archived |
| SRC-269 | LAW | IRCC Express Entry 部长指令、临时政策、排名与邀请 | https://www.canada.ca/en/immigration-refugees-citizenship/corporate/mandate/policies-operational-instructions-agreements/ministerial-instructions/express-entry-application-management-system.html ；https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/changes.html ；https://www.canada.ca/en/immigration-refugees-citizenship/corporate/mandate/policies-operational-instructions-agreements/public-policies/exempt-lmia-express-entry.html ；https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/rounds-invitations.html ；https://www.canada.ca/en/immigration-refugees-citizenship/corporate/mandate/policies-operational-instructions-agreements/ministerial-instructions/express-entry-application-management-system/current.html ；https://www.canada.ca/en/immigration-refugees-citizenship/corporate/mandate/policies-operational-instructions-agreements/ministerial-instructions/express-entry-application-management-system/amendment-2026-2.html ；https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/check-score/crs-criteria.html ；https://www.canada.ca/en/immigration-refugees-citizenship/corporate/mandate/policies-operational-instructions-agreements/ministerial-instructions/express-entry-application-management-system/amendment-2026-1.html ；https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/check-score/high-wage.html | 见登记备注 | 2026-11-23；2026-12-13 刷新；2026-12-22 刷新轮次页 | `policy-sources/2026-11-23-ca-ee-mi-index.html`（sha256 `dc57e784ad3437392ba43b4f867bacc6943ad084058b995a699deac9e151975e`）；`policy-sources/2026-11-23-ca-ee-changes.html`（sha256 `f39f094650c8a7ba71e87710eee465be0f808a2a66e936e10b3ef7d4d25ae00d`）；`policy-sources/2026-11-23-ca-ee-lmia-policy.html`（sha256 `e6b5051f225634a106cd3323a448176bcdf25c0640e31f339aa871beedbac517`）；`policy-sources/2026-12-21-ca-ee-rounds.html`（sha256 `880266beec3b484fbb3e96e00792a6d2ef287af9179d2d761ca45398859aea97`）；`policy-sources/2026-11-23-ca-ee-mi.html`（sha256 `0156006c211d943d0edbd3c530f56f5b2cc158c5b56407afdd5dc872dadf0259`）；`policy-sources/2026-11-23-ca-ee-amendment-2.html`（sha256 `0be51e782f0147537483f647b529e6ae84303e452620cbb05bac97f44a6ee0e7`）；`policy-sources/2026-12-13-ca-ee-crs.html`（sha256 `f2365944ae47146027efb411370f4ddb9f820f5f3d4acd2de0a5c17a1164602c`）；`policy-sources/2026-11-23-ca-ee-amendment-1.html`（sha256 `41ee6391da096668f8dbfb22ac9ab290afeb4b2442b6888b25268b807797e98e`）；`policy-sources/2026-11-23-ca-ee-high-wage.html`（sha256 `b56ccd0853e7740955e873c06a3192e7f77417b6b8336c5ee323ebf8c21cfc82`） | archived |
| SRC-270 | GUIDANCE | IRCC Atlantic Immigration Program | https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/atlantic-immigration/how-to-immigrate/eligibility.html ；https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/atlantic-immigration/how-to-immigrate/job-offer.html ；https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/atlantic-immigration/proof-funds.html ；https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/atlantic-immigration/how-to-immigrate.html ；https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/atlantic-immigration/language-testing.html ；https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/atlantic-immigration/how-to-immigrate/work-experience.html ；https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/atlantic-immigration/education-assessment.html ；https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/atlantic-immigration/settlement-service-provider-organizations.html ；https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/atlantic-immigration/post-secondary-institutions.html | 见登记备注 | 2026-11-23 | `policy-sources/2026-11-23-ca-aip-eligibility.html`（sha256 `b8d52a00e250de70f02147a1e45acc86f190e99bff9e6fc80df430caf081ad9a`）；`policy-sources/2026-11-23-ca-aip-job.html`（sha256 `90ff8b6241c633259c98d65fe70a4c1e5e8094fd7416823344d2b75d9a80fa69`）；`policy-sources/2026-11-23-ca-aip-funds.html`（sha256 `8f8d429e523347cca7d1820719cf480769084ff0f7e9a7e261c0d3a7378e49de`）；`policy-sources/2026-11-23-ca-aip-program.html`（sha256 `aa765ba6b9be6f0b29a448489fb88908a8443a1cf03f7a3f84f829c35b4cd561`）；`policy-sources/2026-11-23-ca-aip-language.html`（sha256 `6c80f4146236e8d3f2f2937cea8045b6d878dcb3220e12bcee65c52b1857d743`）；`policy-sources/2026-11-23-ca-aip-work.html`（sha256 `dfd90132ca0e1a206ec589528b3489f626aa3ebfb2a662efb951f6623cde91cc`）；`policy-sources/2026-11-23-ca-aip-education.html`（sha256 `b7566a7d532ef67d39379eb98ec2a394324c00cb1ecef462563eda3fd8f7437b`）；`policy-sources/2026-11-23-ca-aip-settlement.html`（sha256 `83859aa154f15f281f2798504fa94765b688bc68ed41996b48bde0f424d1f086`）；`policy-sources/2026-11-23-ca-aip-institutions.html`（sha256 `419f2106f937669a46ba06e9c4cbda22bbb90617fe0f47b92bfc8c1222066503`） | archived |
| SRC-271 | GUIDANCE | IRCC 省提名联邦阶段、递交通道及 BC 提名后指引 | https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/provincial-nominees.html ；https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/provincial-nominees/non-express-entry.html ；https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/provincial-nominees/express-entry.html ；https://www.welcomebc.ca/immigrate-to-b-c/for-nominees ；https://www.canada.ca/en/immigration-refugees-citizenship/corporate/publications-manuals/operational-bulletins-manuals/permanent-residence/economic-classes/procedures-centralized-intake-office-paper-based-non-applications.html ；https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/provincial-nominees/express-entry/get-confirm-nomination.html | 见登记备注 | 2026-11-23、2026-11-29；2026-12-12 刷新 e | `policy-sources/2026-11-23-ca-pnp.html`（sha256 `b25198a8cea2ebd776d36ed81da2da13a02cc9bd43c915ec62641ca8c43514d1`）；`policy-sources/2026-11-23-ca-pnp-base.html`（sha256 `d7fc0bade071f9df29533c344c76e5c9ffc42d6aff17fd8135dd0396228a9f57`）；`policy-sources/2026-11-23-ca-pnp-ee.html`（sha256 `bfa00e9a06e6aa48649889c2fa3b339db6865d029e657d6f61643e207e25ce2a`）；`policy-sources/2026-11-23-ca-bc-nominees.html`（sha256 `eb61268641ed4d76c19966fd80503cc7961f9446ec0bc798605d24611cae01a7`）；`policy-sources/2026-12-08-ca-pnp-federal-intake.html`（sha256 `24f8335a10a37bbb7e50b687ad7a3176f3bb7598d4986c95a26491706502dea5`）；`policy-sources/2026-11-23-ca-pnp-ee-nomination.html`（sha256 `531b515b3c5606243cc398c49b89daee9885352566ab9a54c408e69f04d9a713`） | archived |
| SRC-272 | LAW | Ontario Workforce Priority 法规、资格及程序 | https://www.ontario.ca/laws/regulation/170422 ；https://www.ontario.ca/page/ontario-workforce-priority-stream ；https://www.ontario.ca/page/2026-ontario-immigrant-nominee-program-updates ；https://www.ontario.ca/page/oinp-application-process | 见登记备注 | 2026-11-23、2026-11-29；2026-12-11、2026-12-29 刷新 2026 updates | `policy-sources/2026-11-23-ca-ontario-reg.html`（sha256 `47789958fa957cbd83751da8151ca94a4a5e350819ba8239df8e365527b5e934`）；`policy-sources/2026-11-29-ca-ontario-workforce.html`（sha256 `39485e408c325626e24a1f76a8f0a42a402bb1d083c9008297bf0aed8043a126`）；`policy-sources/2026-12-22-ca-ontario-updates.html`（sha256 `d75707dd2e7fa12355194e9977d677afa3c6b8706aa580707b411d618289f409`）；`policy-sources/2026-11-23-ca-ontario-application.html`（sha256 `c9e44b2ed8b18aa2027a4981d6b71e1953d70b301a83c8f0b86cc21d6ab2bd74`） | archived；dynamic（`policy-sources/2026-11-23-ca-ontario-reg.html`：e-Laws 页面要靠 JavaScript 渲染，脚本只抓到空壳，需在浏览器中核对） |
| SRC-273 | GUIDANCE | Québec PSTQ、CSQ、自足金、法语及价值观 | https://www.quebec.ca/en/immigration/permanent/skilled-workers/skilled-worker-selection-program/requirements ；https://www.quebec.ca/en/immigration/permanent/skilled-workers/skilled-worker-selection-program/invitation ；https://www.quebec.ca/en/immigration/permanent/skilled-workers/skilled-worker-selection-program/applying ；https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/quebec-skilled-workers/eligibility.html ；https://cdn-contenu.quebec.ca/cdn-contenu/immigration/formulaires/fr/bareme_autonomie_financiere_programmes_immigration.pdf ；https://www.quebec.ca/en/immigration/receiving-attestation-values ；https://www.quebec.ca/en/immigration/receiving-attestation-values/online-assessment-attestation-values ；https://www.quebec.ca/en/immigration/permanent/skilled-workers/skilled-worker-selection-program/examination ；https://www.quebec.ca/en/immigration/permanent/skilled-workers/skilled-worker-selection-program/requirements/knowledge-french ；https://cdn-contenu.quebec.ca/cdn-contenu/immigration/formulaires/fr/PSTQ/LIS_PSTQ_PTA_Professions_reglementees.pdf ；https://cdn-contenu.quebec.ca/cdn-contenu/immigration/formulaires/fr/PSTQ/LIS_PSTQ_Accomplissements_exceptionnels.pdf ；https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/quebec-skilled-workers/apply.html | 见登记备注 | 2026-11-23、2026-11-29；2026-12-11 刷新 requirements、成就清单；2026-12-13 刷新；2026-12-15 刷新 applying、examination；2026-12-21 刷新 7 页（页脚改版）；2026-12-29 刷新 requirements、applying、自足金合同附表（2027 年数额） | `policy-sources/2026-12-29-ca-quebec-requirements.html`（sha256 `25965b332aa955ee5f933b79f43694f8044074ba4cba1392beffc1a5428acdad`）；`policy-sources/2026-12-15-ca-quebec-invitations.html`（sha256 `e438e951f08680bdaaa233526636f26cdaf7fc2ab94e586a8433d2d0fc020ccd`）；`policy-sources/2026-12-29-ca-quebec-apply.html`（sha256 `c5d1a244ee2b7bf43ef03748f0a113e8f9c342eaae83cc89a8ddb2350e99e660`）；`policy-sources/2026-11-23-ca-quebec-federal.html`（sha256 `5dc8cd3ebf0cb55f9bc0372d23f3471ebb67a023ebb44c744d5edf650997c33a`）；`policy-sources/2026-12-29-ca-quebec-funds.pdf`（sha256 `8a77cff3ff6f1ffa9b632d0d7518fde5c28faa441c8c230a9b840542f4f1382f`）；`policy-sources/2026-12-21-ca-quebec-values.html`（sha256 `27204f8f4bc636ca5797fcb9a0d2c48815ca97b9be88ef0c19d8cb2d2dd44884`）；`policy-sources/2026-12-15-ca-quebec-values-test.html`（sha256 `6162b756f7f106b09cd54afab5c115f8e14d2a7bb97c23fe60710d056f11ba17`）；`policy-sources/2026-12-21-ca-quebec-examination.html`（sha256 `8f14d3802a00fd76b9f5d4ef5e338f085737556c09444d65dc9bbfe1b2171da9`）；`policy-sources/2026-12-15-ca-quebec-french.html`（sha256 `bc39ef5eff240fe2b2caab7c5391a772f65d0b86ae98243892e361572de6a4a0`）；`policy-sources/2026-11-23-ca-quebec-regulated.pdf`（sha256 `14cd2faed24c375a93844da7e77a53b662120a4813239ee397bc9c46966d4f22`）；`policy-sources/2026-12-09-ca-quebec-achievements.pdf`（sha256 `b66a194ec668054a1e111b0ed4f52968a4e406000c2a989aee2c09055b8868ce`）；`policy-sources/2026-12-11-ca-quebec-federal-apply.html`（sha256 `0801a89d21c29052d1aa9f5a49d7730e95107c13ed7ab9b988465df6d0a919da`） | archived |
| SRC-274 | GUIDANCE | IRCC 配偶、伴侣与子女担保 | https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/family-sponsorship/spouse-partner-children/eligibility.html ；https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/family-sponsorship/spouse-partner-children/who-you-can-sponsor.html ；https://www.canada.ca/en/immigration-refugees-citizenship/services/application/application-forms-guides/guide-5289-sponsor-your-spouse-common-law-partner-conjugal-partner-dependent-child-complete-guide.html ；https://www.canada.ca/en/immigration-refugees-citizenship/services/application/application-forms-guides/imm1283.html ；https://www.canada.ca/en/immigration-refugees-citizenship/corporate/publications-manuals/operational-bulletins-manuals/permanent-residence/non-economic-classes/family-class-spouse.html ；https://www.canada.ca/en/immigration-refugees-citizenship/corporate/mandate/policies-operational-instructions-agreements/immigration-refugee-protection-act-spousal-policy.html ；https://www.canada.ca/content/dam/ircc/documents/pdf/english/kits/forms/imm5533/01-09-2022/imm5533e.pdf | 见登记备注 | 2026-11-23、2026-11-24、2026-11-29 | `policy-sources/2026-11-23-ca-family-sponsor.html`（sha256 `656ba9c8210a14891f9935387dc1a94b2ccafdddfcfaa48188d11fece7475b06`）；`policy-sources/2026-11-23-ca-family-sponsored.html`（sha256 `f46b56a5358384776de23cc7bd49be45c5c6889c3a5e82269330128ca750e6b7`）；`policy-sources/2026-11-23-ca-family-guide.html`（sha256 `fb05937b357ca52f3b03619a78b7e87d0efe405b58068d697409da84cc7b77c7`）；`policy-sources/2026-11-23-ca-family-income.html`（sha256 `a4c7ee55769eb0d11ef5ff662513c779c13ca6687c236bac2e03bcbb975e3a13`）；`policy-sources/2026-11-29-ca-family-status-policy.html`（sha256 `64d9096efd8959f173faa43fc97446624230357ea9ecabc92ea159c31f8d6232`）；`policy-sources/2026-11-23-ca-family-lack-status-policy.html`（sha256 `c178fcc3d65e911a302c3a5f21f266af321b3a5d9c9615e401a1c5ed9456b69e`）；`policy-sources/2022-09-01-ca-family-spouse-checklist.pdf`（sha256 `dbefe411b48b4ad10368788d37a5cf0e6dcef1a8d11fd15daf114e0fc31b85d8`） | archived |
| SRC-275 | GUIDANCE | Québec 家庭担保承诺、收入、限额与费用 | https://www.quebec.ca/en/immigration/permanent/sponsor-family-member/sponsoring-spouse-conjugal-partner ；https://www.quebec.ca/en/immigration/permanent/sponsor-family-member/sponsoring-dependent-child ；https://www.quebec.ca/en/immigration/permanent/sponsor-family-member/rules-reception-applications ；https://www.quebec.ca/en/immigration/permanent/sponsor-family-member/calculating-income ；https://www.quebec.ca/en/immigration/permanent/sponsor-family-member/sponsoring-spouse-conjugal-partner/verifying-your-eligibility ；https://www.quebec.ca/en/immigration/permanent/sponsor-family-member/sponsoring-spouse-conjugal-partner/submitting-undertaking-application ；https://www.quebec.ca/en/immigration/permanent/sponsor-family-member/sponsoring-dependent-child/verifying-your-eligibility ；https://www.quebec.ca/en/immigration/permanent/sponsor-family-member/sponsoring-dependent-child/undertaking-application ；https://www.quebec.ca/en/immigration/permanent/sponsor-family-member/sponsoring-spouse-conjugal-partner/responsibilities-undertaking ；https://www.quebec.ca/en/immigration/permanent/sponsor-family-member/sponsoring-spouse-conjugal-partner/verifying-eligibility-spouse-conjugal-partner ；https://www.quebec.ca/en/immigration/permanent/sponsor-family-member/sponsoring-dependent-child/verifying-eligibility-child ；https://cdn-contenu.quebec.ca/cdn-contenu/immigration/formulaires/fr/Regroupement_familial/FO_engagement_regroupement_familial_A0546GF.pdf?1649339295= | 见登记备注 | 2026-11-23；部分快照 2026-12-01；2026-12-13 刷新；2026-12-15 刷新配偶担保承诺页；2026-12-21 刷新 11 页（页脚改版）；2026-12-29 刷新担保收入、配偶与子女承诺 3 页（2027 年数额） | `policy-sources/2026-12-15-ca-quebec-family.html`（sha256 `488cb5d6878c1dd7b7ffbc5ac7d27569825168e4ea06f9e5c95fd7d96cbd52a9`）；`policy-sources/2026-12-15-ca-quebec-child.html`（sha256 `9ce84dcca1520db0bee548f909dd1f2ae56daa4a8f83a36a23170e80d2f3a24e`）；`policy-sources/2026-12-15-ca-quebec-sponsor-cap.html`（sha256 `59465bed4d95054657b432b4e1a9c9862ebfe297141d4fbc3483d47d61022c69`）；`policy-sources/2026-12-29-ca-quebec-family-income.html`（sha256 `ac5842e21162e04ff1df19bf4a03a7fd637e176ce16c2580fc5cb3d1990faea4`）；`policy-sources/2026-12-15-ca-quebec-family-eligibility.html`（sha256 `1bb65c64d246fb4013f97b6b29428cc6d7487846a8ba3caf148b6881bab7d872`）；`policy-sources/2026-12-29-ca-quebec-family-undertaking.html`（sha256 `f48c8a42de1f0c9c09454f81f80a7c5d55e7608b8d058a9b2341ec13efa3d1a1`）；`policy-sources/2026-12-15-ca-quebec-child-eligibility.html`（sha256 `ee51d3fdff2e46257ad34f81ac43abbd9dd4d94436273947acd88a8fc98cc061`）；`policy-sources/2026-12-29-ca-quebec-child-undertaking.html`（sha256 `3457ad0f9d5397bc2bc93543e1f44e01f5a7e2306ec075de096e48fbb8ef305f`）；`policy-sources/2026-12-15-ca-quebec-family-duration.html`（sha256 `9c4dfba03223d233d7c2db6ef27756a1dc6d4342f971f3dba997cc4d943b6792`）；`policy-sources/2026-12-15-ca-quebec-family-relationship.html`（sha256 `4818526dc1fafa95178cd8a6745b798ccfcff004efebc228cb90278e98a54e66`）；`policy-sources/2026-12-15-ca-quebec-child-relationship.html`（sha256 `f4267a0e0fe674bc1f91430a157bb506c377c583ce47aa267523d20fca0b44c9`）；`policy-sources/2026-11-23-ca-quebec-family-undertaking-form.pdf`（sha256 `6fe52a1c8bcd6d442678f2af46fa63231fd5aa7488af967c10c78ac64f3010cb`） | archived |
| SRC-276 | GUIDANCE | IRCC 类别抽选与其他项目受理公告、魁省移民与融合部（MII，原 MIFI）受理规则 | https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/rounds-invitations/category-based-selection.html ；https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/family-sponsorship/sponsor-parents-grandparents.html ；https://www.quebec.ca/en/immigration/permanent/rules-procedures | 见登记备注 | 2026-11-23；部分快照 2026-12-01；2026-12-21 刷新魁省受理规则页 | `policy-sources/2026-11-23-ca-category-rounds.html`（sha256 `047224af9096ae69ea0601311eb1c718e914dc0c82895210495347f8fffed5e8`）；`policy-sources/2026-11-23-ca-parents-grandparents.html`（sha256 `4238454193c1e8d84c2021fb8fe8e4d45250fe10e249ccd2684fa9959116d5bc`）；`policy-sources/2026-12-15-ca-quebec-reception.html`（sha256 `ce851fde05b44c492c7c6024a2d84a2b1daa5d8ce8dd9690df66bbe8e62f1f05`） | archived |
| SRC-277 | GUIDANCE | StatCan LICO、IRCC 递交、警证与 offer | https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1110024101 ；https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/apply-permanent-residence.html ；https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/documents/police-certificates.html ；https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/documents/job-offer.html | 见登记备注 | 2026-11-23；2026-12-13 刷新 | `policy-sources/2026-11-23-ca-statcan-lico.html`（sha256 `a99311387bcdf23dd46c984e538e0fe0e76d460ea69d449959bc5b21d63a9745`）；`policy-sources/2026-11-23-ca-ee-apply.html`（sha256 `7c4feffe0b94c550d9977f36cc9f2b701a9929f0af89defe7fced076d4bb725f`）；`policy-sources/2026-11-23-ca-ee-police.html`（sha256 `3594bedcb6aeb337a5b60bdff813a7ed2ac71bfa7b1d70225ab9920b831f3b37`）；`policy-sources/2026-12-09-ca-ee-job-offers.html`（sha256 `9a644bec9cc94281dc53c30894e87ebc462d4ee44289f23da8f83276b1d74b32`） | archived；dynamic（`policy-sources/2026-11-23-ca-statcan-lico.html`：statcan 对脚本请求返回 HTTP 403，需在浏览器中核对） |
| SRC-278 | LAW | Québec Gazette 魁省移民法规及 MII 法文要求 | https://www.publicationsduquebec.gouv.qc.ca/fileadmin/gazette/pdf_encrypte/lois_reglements/2026F/88289.pdf ；https://www.publicationsduquebec.gouv.qc.ca/fileadmin/gazette/pdf_encrypte/lois_reglements/2023F/80921.pdf ；https://www.publicationsduquebec.gouv.qc.ca/fileadmin/gazette/pdf_encrypte/lois_reglements/2024F/84053.pdf ；https://www.quebec.ca/immigration/permanente/travailleurs-qualifies/programme-selection-travailleurs-qualifies/exigences ；https://www.quebec.ca/immigration/permanente/travailleurs-qualifies/programme-selection-travailleurs-qualifies/exigences/connaissance-francais ；https://cdn-contenu.quebec.ca/cdn-contenu/immigration/formulaires/fr/PSTQ/TAB_PSTQ_Correspondance_niveaux_francais.pdf | 见登记备注 | 2026-11-23、2026-11-29；2026-12-11 刷新 exigences；2026-12-04 PDF 版；2026-12-21 刷新两张法文页（页脚改版）；2026-12-29 刷新 exigences（只变附件大小标注） | `policy-sources/2026-11-23-ca-quebec-gazette.pdf`（sha256 `5f1de6ab7848e70585aa6a6c832076821a2a135254578c2f679022e3b50f47bd`）；`policy-sources/2026-11-23-ca-quebec-pstq-gazette.pdf`（sha256 `2be483980917c019ab4642fe04fa937e66a40fadd048f92a6f2eb2541f3a9cb3`）；`policy-sources/2026-11-23-ca-quebec-procedure-gazette.pdf`（sha256 `48a9755e2af0dd56e365ec6bd6e0bb03e18d126545a8adfef10603991090480a`）；`policy-sources/2026-12-29-ca-quebec-req-fr.html`（sha256 `b6f7b6ac83ec5c369ef87d1e22897bf4658c3026eb14b29e70d164f1d8b155a8`）；`policy-sources/2026-12-15-ca-quebec-french-fr.html`（sha256 `90e31ac129ce4f34e54b9a17e23f0ce1ea5821c8fd913888a631798957b04098`）；`policy-sources/2026-12-04-ca-quebec-tab-correspondance-francais.pdf`（sha256 `8f736cb92ca2d12894747b80b353e57462066f8b95eefccc900c3940965bec8f`） | archived |
| SRC-279 | GUIDANCE | OINP 雇主、AIP 清单、IRCC 医师政策及 Canada Gazette PNP 修订 | https://www.ontario.ca/page/oinp-employer-guide?redirect_id=page%2Fontario-immigrant-nominee-program-oinp-employer-guide&redirect_year=2026?redirect_id=page%2Foinp-employer-job-offer-streams-employer-guide&redirect_year=2026 ；https://www.canada.ca/content/dam/ircc/documents/pdf/english/kits/forms/imm0155/01-01-2025/imm0155e.pdf ；https://www.canada.ca/en/immigration-refugees-citizenship/corporate/mandate/policies-operational-instructions-agreements/public-policies/physicians-4-2023.html ；https://gazette.gc.ca/rp-pr/p2/2026/2026-04-08/html/sor-dors63-eng.html ；https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/atlantic-immigration/how-to-immigrate/permanent-residence.html | 见登记备注 | 2026-11-23、2026-11-24 | `policy-sources/2026-11-23-ca-ontario-employer-guide.html`（sha256 `7a327281ebb14cafbd7d5190f128dc9a4606aec861c07b0f0ce85fa6a80b441b`）；`policy-sources/2026-11-23-ca-aip-checklist.pdf`（sha256 `46d2b3382608340ac4e720d9d4e0e6f03b94ac89c562d21722d48da10a79726f`）；`policy-sources/2026-11-23-ca-ee-doctors.html`（sha256 `65d69065ca547193b7a8a8ec6d14491e42811d3f81bacb2d133c66a4e13d4659`）；`policy-sources/2026-11-23-ca-pnp-gazette.html`（sha256 `79feee7fbe0e76969c7ff66f10f53f0be0c3d4f7fd5b88655da44280b5c1c12d`）；`policy-sources/2026-05-28-ca-aip-pr-application.html`（sha256 `a5387d051f00c547d53d63aa7eacdf94fe8a8880309b10b670c1222f0cbd8d25`） | archived |
| SRC-280 | POLICY | Proclamation 10998（2025-12-16 签署，90 FR 59717–59729，FR Doc. 2025-23570），暂停或限制 39 国国民及使用巴勒斯坦权力机构签发或背书的旅行证件赴美者入境 | https://www.govinfo.gov/content/pkg/FR-2025-12-19/pdf/2025-23570.pdf ；https://www.federalregister.gov/documents/full_text/html/2025/12/19/2025-23570.html | 2025-12-19（公布）；2026-01-01 生效 | 2026-11-29 | `policy-sources/2025-12-19-us-fr-2025-23570-proclamation-10998.pdf`（sha256 `cc8030d3838a59d37b0e7beef8702b31ce8b596ad680aa44827abc434a0f98a3`）；`policy-sources/2025-12-19-us-fr-2025-23570-proclamation-10998.html`（sha256 `cefe88bb032e9a1b61e86dcf7e933e442b9c5811a1f38598969fb3682243304e`） | archived |
| SRC-281 | POLICY | Proclamation 10949（2025-06-04 签署，90 FR 24497–24505，FR Doc. 2025-10669），Proclamation 10998 之前的入境限制 | https://www.govinfo.gov/content/pkg/FR-2025-06-10/pdf/2025-10669.pdf ；https://www.federalregister.gov/documents/full_text/html/2025/06/10/2025-10669.html | 2025-06-10（公布）；2025-06-09 生效 | 2026-11-29 | `policy-sources/2025-06-10-us-fr-2025-10669-proclamation-10949.pdf`（sha256 `d2c9e0d1d4f66295a759b4653b6c95d82ea11ffb7c2304c26e3920c369898436`）；`policy-sources/2025-06-10-us-fr-2025-10669-proclamation-10949.html`（sha256 `9f5ea42ce7114442ecb65a1ad67c5931910d25aad20b2190ace22fde8b1ef78c`） | archived |
| SRC-290 | LAW | 入籍年龄、合法取得永居及归化撤销 | https://uscode.house.gov/us/usc/t8/s1445/ | 见各快照 | 2026-11-23；部分快照 2026-11-29；2026-12-13 刷新 | `policy-sources/2026-11-29-us-usc-8usc1445.html`（sha256 `e6ca994e688e2f5e4dcc065cfad3a67ac8db361ac3736ffc5651f17160014a4e`）；`policy-sources/2026-11-29-us-usc-8usc1429.html`（sha256 `6f7806ee8e727599b5da81f7a7cfa2a59ed7cf5674627beeffcc8d722da7a46d`）；`policy-sources/2026-11-29-us-usc-8usc1451.html`（sha256 `ab146243a38f23e7dfa8192904551d19d81d852825652abf3d067330a3dcba6d`）；`policy-sources/2026-12-09-us-pm-v12-g-ch2.html`（sha256 `4d0091aedf245d1fb91653a2f10e9622f9f9be5889f7cfcda21de1d640e058d5`） | archived |
| SRC-291 | LAW | 英语、公民知识及医学例外 | https://uscode.house.gov/us/usc/t8/s1423/ | 见各快照 | 2026-11-23；部分快照 2026-11-29 | `policy-sources/2026-11-29-us-usc-8usc1423.html`（sha256 `21faf7cafb90b7f455a7bc3edc12d3eabfa207488b395fb6d448d033bb655193`）；`policy-sources/2026-11-19-us-ecfr-8cfr-part312.xml`（sha256 `769a5406055d33e6645b82cc342587a57515abd961946db52af6805ea1f3ad65`） | archived |
| SRC-292 | GUIDANCE | USCIS 入籍考试、N-648 与新题库 | https://www.uscis.gov/policy-manual/volume-12-part-e-chapter-2 | 见各快照 | 2026-11-23 | `policy-sources/2026-11-23-us-pm-v12-e-ch2.html`（sha256 `f2f36e7645ec37677311d781d9ae635f59b8318dd311d42d79599ea2fab501ca`）；`policy-sources/2026-11-23-us-pm-v12-e-ch3.html`（sha256 `3d9711d265eb01289bb5da7e5e7610bb082e9e93a1aa5eb37f327b08b1ee0429`）；`policy-sources/2025-10-20-us-pa-civics-test.pdf`（sha256 `f6637683b416c59230c926832bf1d4c7a82aff98dd01467c62ffb9ef0a1ecb65`） | archived |
| SRC-293 | GUIDANCE | USCIS 良好品格、整体审查及公共福利备忘录 | https://www.uscis.gov/policy-manual/volume-12-part-f-chapter-2 | 见各快照 | 2026-11-23 | `policy-sources/2026-11-23-us-pm-v12-f-ch2.html`（sha256 `073798278a2c8a5b740cc7030731baf4ffe9e497cc2716087ed1e0dd3ab866d5`）；`policy-sources/2026-11-23-us-pm-v12-f-ch4.html`（sha256 `863a9ee9d707edfc2fc199ba10adeca2d1aeaabf76e77e989388b276e4a276b0`）；`policy-sources/2026-11-23-us-pm-v12-f-ch5.html`（sha256 `6a8a5171072dcaffb39d0dd1d6e49f7bc3ae97278261c0581665b940d6acc47c`）；`policy-sources/2025-08-15-us-pm-602-0188-gmc.pdf`（sha256 `ef541130d34b923dde90d365e9a14fed32672212d5dcbe1d0721ec10b62f0551`）；`policy-sources/2026-11-04-us-pm-602-0201-gmc-benefits.pdf`（sha256 `5f34559ce5cf120ba08b9811fbf08379438319d287857a16cc9bbe10d808ff9d`） | archived |
| SRC-294 | LAW | 宪法依附、党籍与兵役豁免禁令 | https://uscode.house.gov/us/usc/t8/s1424/ | 见各快照 | 2026-11-23；部分快照 2026-11-29 | `policy-sources/2026-11-29-us-usc-8usc1424.html`（sha256 `9175389d8d1b3bb58538c126d4b6629c5a8d1c25239811a1879ad66ba7a0560d`）；`policy-sources/2026-11-29-us-usc-8usc1425.html`（sha256 `6fad77b58a9f85b2371a3f4a07974fae5ee9d0c5cb71051b13793f4036e2494b`）；`policy-sources/2026-11-29-us-usc-8usc1426.html`（sha256 `0b46c4ea5968465b17c455c14bd9c770cee66a3a336c45367241770527414958`）；`policy-sources/2026-11-19-us-ecfr-8cfr-part313.xml`（sha256 `98f920ebc91bf18fd8e81ee08e079cd14293377edf2df8b9fecead0a1666d4be`）；`policy-sources/2026-11-19-us-ecfr-8cfr-part315.xml`（sha256 `5df6edbeb2efd7dd4b63d2f060b3996d0d2f3cf82857e1fbc08adf6e7d55e98e`） | archived |
| SRC-295 | GUIDANCE | Selective Service 登记与入籍 | https://www.sss.gov/required-to-register/ ；https://www.sss.gov/ | 见各快照 | 2026-11-23；部分快照 2026-11-29；2026-12-13 刷新；2026-12-21 改登记 SSS 新页与首页 | `policy-sources/2026-12-17-us-sss-required-to-register.html`（sha256 `44ede4a95f135f70d4c6fa5c896296ee21adf462723c78cb521807923a91b788`）；`policy-sources/2026-12-18-us-sss-home.html`（sha256 `844dfcad40783254a3a18e8e0cff479538b0d166fb8625c073d4feade9d68ea4`）；`policy-sources/2026-11-23-us-pm-v12-d-ch7.html`（sha256 `017ecdded969314bda67bd1cdbce9057ddca678ba49f7eb10b4dcfc6f5a8b5f1`）；`policy-sources/2026-11-29-us-usc-50usc3802.html`（sha256 `c95bdd0d6e69fdb5ab5af0625054c6214360e85caa9139f7905030d8d48568e1`） | archived |
| SRC-296 | LAW | 入籍宣誓及修正 | https://uscode.house.gov/us/usc/t8/s1448/ | 见各快照 | 2026-11-23；部分快照 2026-11-29 | `policy-sources/2026-11-29-us-usc-8usc1448.html`（sha256 `edfe2dbe066e283508165bac1903aa1f80d2a5ad8af7d5851a748c7757d2d653`）；`policy-sources/2026-11-19-us-ecfr-8cfr-part337.xml`（sha256 `ce47cbc011966780b9a05f37817aaeba973641ea1faf375a0e493dc68d58f874`）；`policy-sources/2026-11-23-us-pm-v12-j-ch2.html`（sha256 `ab8cb74fb2559f09ba5df79eb2efbd8d54968545e4d07ce99b81e531ca57aee3`）；`policy-sources/2026-11-23-us-pm-v12-j-ch3.html`（sha256 `2279a1c224a364b6aafeeb71999b0ac84ebb487cd8c9cf0cad944def43fd11dd`） | archived |
| SRC-297 | GUIDANCE | 婚姻取消条件、联名与豁免 | https://www.uscis.gov/sites/default/files/document/forms/i-751instr.pdf | 见各快照 | 2026-11-23 | `policy-sources/2026-11-21-us-i751instr.pdf`（sha256 `eb5ecf1ef00c5a65d8455267010bd9808f358a028c86f15bbbdbd5da74cd11db`）；`policy-sources/2026-11-21-us-pm-v6-i-ch2.html`（sha256 `8ab95426a738d01cb35a3644b18d6054c0a97f0e0b1b19cc6addae655ecb097c`）；`policy-sources/2026-11-21-us-pm-v6-i-ch3.html`（sha256 `6e64cf29a5b29cb9647bd32d22dcd5bc0e700b331324c769456409935036ddb7`） | archived |
| SRC-298 | GUIDANCE | EB-5 条件移除、持续投资与就业 | https://www.uscis.gov/policy-manual/volume-6-part-g-chapter-7 | 见各快照 | 2026-11-23；部分快照 2026-12-01 | `policy-sources/2026-11-21-us-pm-v6-g-ch7.html`（sha256 `a4c15c551c4e9aca1618f9569ea6192d5eb39b9651cfffdbb9937d2a317e837d`）；`policy-sources/2026-11-30-us-i829instr.pdf`（sha256 `6859ef51d102badc04bba491bc152c57faf3907497399db7a2030fca4cd335a5`） | archived |
| SRC-299 | LAW | 外国人登记、随身携证、换卡与地址申报 | https://uscode.house.gov/us/usc/t8/s1304/ | 见各快照 | 2026-11-23；部分快照 2026-11-29；2026-12-29 刷新外国人登记页 | `policy-sources/2026-11-29-us-usc-8usc1304.html`（sha256 `bb1fead9d9d8262178c08d90fcf1662db471332785d8b88f4512bea4c2c1d3b0`）；`policy-sources/2026-11-29-us-usc-8usc1305.html`（sha256 `9f408c492bd636dd69596ee350785834aff37767a58ea0cde10a85205323eed2`）；`policy-sources/2026-11-29-us-usc-8usc1306.html`（sha256 `9c2fd3d35568918bf80e7a57644b302175655fe4cd98032c61dd4001d6e7f97b`）；`policy-sources/2026-11-19-us-ecfr-8cfr-part264.xml`（sha256 `c1385db84c998b0a9dd7fd00e29aebf3109b53a7e64c48b04b4883fb6e7d86ef`）；`policy-sources/2026-11-19-us-ecfr-8cfr-part265.xml`（sha256 `8808c90603732642ae87b826d0e862e02619f09433e4819a0e15fb42701152ed`）；`policy-sources/2026-12-29-us-alienregistration.html`（sha256 `55586678be5b86f91f340b8713d8e5559d4332907fd368495be7c75821938889`） | archived |
| SRC-300 | LAW | 返美、回美证及 SB-1 | https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-8.xml?part=223 | 见各快照 | 2026-11-23；2026-12-22 加国务院 SB-1 页；2026-12-27 刷新 9 FAM 502.7 | `policy-sources/2026-11-19-us-ecfr-8cfr-part223.xml`（sha256 `4ea74fe7da03719d5c92f9f1487d86db506c90188cf85ca57cea10b19e695fc0`）；`policy-sources/2026-11-19-us-ecfr-22cfr42.22.xml`（sha256 `6f12bbbacd1e23c5a72ef0334b2af5e2b1b3c5679f154ec43839b7ba89a5763f`）；`policy-sources/2026-12-27-us-9fam502.7.html`（sha256 `87782754f3704ea716237d7f83f77417412c937187755bd1aa76392479769393`）；`policy-sources/2026-11-23-us-i131instr.pdf`（sha256 `e1ea4fb3b6db9640abb9eea09d8ee681339ace46e84ed2d189c5c4b5fc110393`）；`policy-sources/2026-12-22-us-state-returning-resident.html`（sha256 `7eabb51f579701d126e49fdfc6af02512c07bdd22b48e63ba704db6540e9e65b`） | archived；dynamic（`policy-sources/2026-12-22-us-state-returning-resident.html`：travel.state.gov 对脚本请求返回 HTTP 403，需在浏览器中核对） |
| SRC-301 | LAW | 境内递解事由 | https://uscode.house.gov/us/usc/t8/s1227/ | 见各快照 | 2026-11-29 | `policy-sources/2026-11-29-us-usc-8usc1227.html`（sha256 `0d8d2cc0031b373feb29e5ca8c9a314f0fa37a6f41ffdb19f71df6ddfc582066`） | archived |
| SRC-302 | LAW | 亲属资格、CSPA、签证分类及申请禁令 | https://uscode.house.gov/us/usc/t8/s1151/ | 见各快照 | 2026-11-23；部分快照 2026-11-29 | `policy-sources/2026-11-29-us-usc-8usc1151.html`（sha256 `9fefb42e73472435ed8ba15ae946fab9b8ca15d1e81839ec0b6adef5fb5e34a6`）；`policy-sources/2026-11-29-us-usc-8usc1153.html`（sha256 `281f785bc65fe09bea3ac99176d8a6237c8bd1dcb8e864ad0ca36cfba0f88bb5`）；`policy-sources/2026-11-29-us-usc-8usc1154.html`（sha256 `19c7f080ea9185a2cf22e2d55051aaf631467fd157ee4b856ae889fc9acdcebd`）；`policy-sources/2026-11-19-us-ecfr-8cfr-part204.xml`（sha256 `d7253eb4e3c24e59d15da61a568636543c93c9cda6f4aeb13a9e10bc321c1532`）；`policy-sources/2026-11-23-us-pm-v6-b-ch7.html`（sha256 `9ed3a01f598b89712fb9a715c5c937ffecea3568d215b42c5cc1c69ac86682aa`）；`policy-sources/2026-11-24-us-9fam502.1.html`（sha256 `750fe9820d2056a60fb5f508f48196ce43013fe88853dfa4ac0cb8eccb730ddc`） | archived |
| SRC-303 | LAW | I-864 担保、替代资产及豁免 | https://uscode.house.gov/us/usc/t8/s1183a/ | 见各快照 | 2026-11-23；部分快照 2026-11-29 | `policy-sources/2026-11-29-us-usc-8usc1183a.html`（sha256 `c30a33b6634d4ccbaed77e85953a5b7e62ee6105f5835d07f12ff2799a756084`）；`policy-sources/2026-11-19-us-ecfr-8cfr-part213a.xml`（sha256 `9755cca107669634e18785be6086f4f2421b623801d22fcb4da74ca775a2dff7`）；`policy-sources/2026-11-23-us-i864instr.pdf`（sha256 `be54e93f712da6422ad740cf34d6e0f2640377792cf47c2f30dc347b6d0f0e08`） | archived |
| SRC-304 | GUIDANCE | HHS 贫困指引及 USCIS 地区表 | https://www.federalregister.gov/documents/full_text/text/2026/01/15/2026-00755.txt | 见各快照 | 2026-11-23；HHS 说明页 2026-12-22 | `policy-sources/2026-01-15-us-fr-2026-00755-hhs-poverty.txt`（sha256 `fbddaefee61048aace09f738186dc3b4350cbdf885053e6b61bd0a9230214614`）；`policy-sources/2026-11-23-us-i864p.html`（sha256 `144b4ad33dc35a101d4fe9ddcc3200ce8cd96f538cee981250ccfa6ed3b6650e`）；`policy-sources/2026-12-22-us-hhs-poverty-faq.html`（sha256 `d2f11c682eebfff870329ad8d2bcacd1dcc51f9b68f233806ad68738737357a1`） | archived |
| SRC-305 | LAW | PERM 工作及招聘、工资、支付能力 | https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-20.xml?part=656 | 见各快照 | 2026-11-23；2026-12-29 刷新 6 E.4 | `policy-sources/2026-11-19-us-ecfr-20cfr-part656.xml`（sha256 `7286a291ac21bb6cfcc26a176bc548997981c731c875e98968b129411f55a56e`）；`policy-sources/2026-12-29-us-pm-v6-e-ch4.html`（sha256 `2f1ddd651565829f0bb490383b6634a701419bea855a17ea6c80fda5380498d0`）；`policy-sources/2026-11-23-us-pm-v6-e-ch6.html`（sha256 `94b0699c6bf275923a0d9c5fbdb38b769fc852c1509270efc46e5ff10f5d8a48`） | archived |
| SRC-306 | GUIDANCE | 职业分类与 EB-1A、EB-2 NIW 证据 | https://www.uscis.gov/policy-manual/volume-6-part-f-chapter-2 | 见各快照 | 2026-11-23；2026-12-29 刷新 | `policy-sources/2026-12-29-us-pm-v6-f-ch2.html`（sha256 `7b2c4b90464bd9941c1eba1f5ecb749c490a7f0e641adfdada859033f2669364`）；`policy-sources/2026-12-29-us-pm-v6-f-ch5.html`（sha256 `39a00f57f835ecf874323aff69affd9bc7ad205724543ac6ead6d1809526b8cd`） | archived |
| SRC-307 | GUIDANCE | EB-5 投资、就业、资金来源及项目 | https://www.uscis.gov/policy-manual/volume-6-part-g-chapter-2 | 见各快照 | 2026-11-23；2026-12-13 刷新；2026-12-29 刷新 6 G.2；EB-5 分类页 2026-12-29 | `policy-sources/2026-12-29-us-pm-v6-g-ch2.html`（sha256 `eb18692dc439b53616f1c01f7513fc0328574e30116ed6838694fdbcf9b3f4d1`）；`policy-sources/2026-11-23-us-pm-v6-g-ch4.html`（sha256 `456ae747e7419c8ab6587c7496a36d50c90e13fb2032d27274d94cf181b93490`）；`policy-sources/2026-12-08-us-i526instr.pdf`（sha256 `e6690a3195db13168eaa5fa79a570e5e22be291ad1e21710d46abe9de2e7478c`）；`policy-sources/2026-11-23-us-i526einstr.pdf`（sha256 `060abc212ed8d8926544afcedc2a696a4e31e2207ce7aac124eda588d5774bfa`）；`policy-sources/2026-12-23-us-eb5-classification.html`（sha256 `5baf28b1ba0e5cbc5558c500c63dad3af882f975a5357981b4e8a498858098d8`） | archived |
| SRC-308 | POLICY | Gold Card 行政令与 I-140G | https://www.federalregister.gov/documents/full_text/html/2025/09/24/2025-18602.html | 见各快照 | 2026-11-23 | `policy-sources/2025-09-24-us-fr-eo14351-gold-card.html`（sha256 `ae1e9df53c0a5cd5d8b391fa7379b605f8c8ef415336125317841e9c81ff267d`）；`policy-sources/2026-11-23-us-i140g.html`（sha256 `6c033d8aeb0800365ceb306a1f5e44c1dbdb9ea37ab701c9637c7876560e3810`）；`policy-sources/2026-11-23-us-i140ginstr.pdf`（sha256 `99ad461d4ead1a06447fab47d62939beea0c85400e13c395c64e6776a0185d05`） | archived |
| SRC-309 | LAW | 境内调整身份、签证名额、例外与基础转换 | https://uscode.house.gov/us/usc/t8/s1255/ | 见各快照 | 2026-11-24；部分快照 2026-11-29；2026-12-13 刷新；2026-12-22 加国务院 9 页；2026-12-29 刷新 7 A.6、A.8 | `policy-sources/2026-11-29-us-usc-8usc1255.html`（sha256 `5438683c6fbc5830767137c58610d8817dc2cb8282acd6d45e0e8a3349ad45ee`）；`policy-sources/2026-11-19-us-ecfr-8cfr-part245.xml`（sha256 `5e9dfd8efa0ceef2977745ac8b2202d807afbd8b6bbc30e710910fbca71dfe59`）；`policy-sources/2026-12-29-us-pm-v7-a-ch6.html`（sha256 `078fed05f61a2b1907c10617292dd3a92a13db566d2f7d7bc33b6580fcf89734`）；`policy-sources/2026-11-23-us-visa-availability.html`（sha256 `fb55a8388c2779da33742bf4d5e99221bee8afcccb8e8b7e6ca1808f338fba1e`）；`policy-sources/2026-11-23-us-i485instr.pdf`（sha256 `ed6a97aa2924bacebf443be6382bd506c24bd79e7c431f17d4eea7d9553e0daf`）；`policy-sources/2026-12-29-us-pm-v7-a-ch8.html`（sha256 `ae83f95570a34813c70649be7b4421d30fdf6033f6dccdd67b717194af0fdc44`）；`policy-sources/2026-12-22-us-state-nvc.html`（sha256 `980df0e8c4acf405326bba348f07e496261a991af99962591e1cf7a966dac8a8`）；`policy-sources/2026-12-22-us-state-step-2-nvc-processing.html`（sha256 `53d3b25f2d50c4caf398ef3148d222a6174c49d619b19649cf27423d03aa35eb`）；`policy-sources/2026-12-22-us-state-ceac-faqs.html`（sha256 `4b22d1b1ca106a6070c6862b653505b8681b55cea0e1cd1d7e9c01ed208b82fb`）；`policy-sources/2026-12-22-us-state-step-3-pay-fees.html`（sha256 `29b2f5069f1df93d0336f57f5cc6d5fa5a64089b1605cab7651f757b5336f5e1`）；`policy-sources/2026-12-22-us-state-step-6-online-application.html`（sha256 `d17f71a47feaf56a99885118c54c9425f1a9f2e0878b671b7ef28ac360fb9d7b`）；`policy-sources/2026-12-22-us-state-step-7-civil-documents.html`（sha256 `2ffff9768636414b30bbfd1ef570bf0a5ce763458ad6691d22d344d9d686e8b8`）；`policy-sources/2026-12-22-us-state-civil-documents-faq.html`（sha256 `5850e131ef22bc1eb4cb5cc0b752ad4aa79db7b1f221f88d397eb4e4fd6592c1`）；`policy-sources/2026-12-22-us-state-step-9-submit-documents.html`（sha256 `eb2474e84a75f5fce031bbf2f952b5ebc4a07c8d6938b31dad113d1d22ce8eb2`）；`policy-sources/2026-12-22-us-state-step-12-after-interview.html`（sha256 `61276aa163b7ed5660bd80c580646541e8877ef05b33ac286a6921886b79e6fa`） | archived；dynamic（`policy-sources/2026-12-22-us-state-nvc.html`、`policy-sources/2026-12-22-us-state-step-2-nvc-processing.html`、`policy-sources/2026-12-22-us-state-ceac-faqs.html`、`policy-sources/2026-12-22-us-state-step-3-pay-fees.html`、`policy-sources/2026-12-22-us-state-step-6-online-application.html`、`policy-sources/2026-12-22-us-state-step-7-civil-documents.html`、`policy-sources/2026-12-22-us-state-civil-documents-faq.html`、`policy-sources/2026-12-22-us-state-step-9-submit-documents.html`、`policy-sources/2026-12-22-us-state-step-12-after-interview.html`：travel.state.gov 对脚本请求返回 HTTP 403，需在浏览器中核对） |
| SRC-310 | GUIDANCE | 境内调整身份的裁量 | https://www.uscis.gov/sites/default/files/document/memos/PM-602-0199-AdjustmentOfStatusAndDiscretion-20260521.pdf | 见各快照 | 2026-11-23；2026-12-13、2026-12-29 刷新 7 A.10 | `policy-sources/2026-05-21-us-pm-602-0199-aos-discretion.pdf`（sha256 `7e3c112420141d80255431d91f4bfc17af502325ac574eb38b432d9484b95692`）；`policy-sources/2026-12-29-us-pm-v7-a-ch10.html`（sha256 `170deb55fa9e222fdcb23b042606c640668897209960ba7f3318413a936ab3f2`） | archived |
| SRC-311 | LAW | 不予入境、非法居留、犯罪与安全 | https://uscode.house.gov/us/usc/t8/s1182/ | 见各快照 | 2026-11-23；部分快照 2026-11-29；2026-12-21 加 8 O.5 与 PA-2026-21；2026-12-27 加 9 FAM 302.3 | `policy-sources/2026-11-29-us-usc-8usc1182.html`（sha256 `3c7e54a2fcbe2bff3c79a3865448d03d65ba6b5519465ac1e997254b27dc5c58`）；`policy-sources/2026-11-19-us-ecfr-8cfr-part212.xml`（sha256 `1f465506a0fd171e8ca31663365b8f09c2c1714be29727c424ca79718d1b635f`）；`policy-sources/2026-09-23-us-pa-criminal-inadmissibility.pdf`（sha256 `f0db075adf1628801122143770c5439feec7786b1c18d3b1f79f6f1b7a84d0d7`）；`policy-sources/2026-11-24-us-9fam504.8.html`（sha256 `ea56b5fc301a90e6870349a82be0aab92f0a4ab3a01d9860d55521a19a7fb444`）；`policy-sources/2026-12-27-us-9fam302.3.html`（sha256 `3de32b63867f1d7f88ecb68d628c7628f97b3a3360e8f0a63992dbd9d8518252`）；`policy-sources/2026-12-18-us-pm-v8-o-ch5.html`（sha256 `9ec8b561725be1d33aecdeeb01dc6c3ec23877da9273f51143b61d1efa3b0262`）；`policy-sources/2026-12-18-us-pa-unlawful-presence.pdf`（sha256 `c081a07727858f991beacac4ea511fefd931e39c9cc51fd1ffda6695affbd22f`） | archived |
| SRC-312 | LAW | 体检、疫苗与 I-693 有效性 | https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-42.xml?part=34 | 见各快照 | 2026-11-24；2026-12-22 加国务院 3 页；2026-12-27 刷新 9 FAM 302.2 | `policy-sources/2026-11-19-us-ecfr-42cfr-part34.xml`（sha256 `2442f2bd9704951715570a8b63c06d8c5012840376cd00209577e8f470def27f`）；`policy-sources/2025-06-11-us-pa-i693-validity.pdf`（sha256 `19c2e2ebd3a942439fa27ec9dd95b3fe82dbbc737e7169c60fbc16a08ff83aad`）；`policy-sources/2026-11-23-us-pm-v8-b-ch9.html`（sha256 `bef7681daa0eed0e9433c837cb9b21c5b9168110e90d9b6fb3b79c3d87237211`）；`policy-sources/2026-11-23-us-i693instr.pdf`（sha256 `734f0b3070596d3f706e0da32f66feb3c60dee21d353e8ad3e151be6a40767cf`）；`policy-sources/2026-12-27-us-9fam302.2.html`（sha256 `055afb05d8ebb19e958ec8e15553dcb1918f16ca4ff3bd819175cda24527f104`）；`policy-sources/2026-11-24-us-i693.html`（sha256 `41e3d1f141f8f4e59e4806ce18fd1df6b864b2ec094128f72193ff0831e43cff`）；`policy-sources/2026-12-22-us-state-step-10-prepare-interview.html`（sha256 `e245ee6105a184c2471806bd0cd8b8cf3bf9e0c2a12c9723a96f727c6385574b`）；`policy-sources/2026-12-22-us-state-step-10-appointment.html`（sha256 `f5577b95af3d3820c519258c862b743864dc363a4e555e2e4d0624059e51f7ae`）；`policy-sources/2026-12-22-us-state-step-11-interview.html`（sha256 `1cf0e7e687c1789daa873493515185cc835ef2a10732e76d8944eacc9cdaa9a0`） | archived；dynamic（`policy-sources/2026-12-22-us-state-step-10-prepare-interview.html`、`policy-sources/2026-12-22-us-state-step-10-appointment.html`、`policy-sources/2026-12-22-us-state-step-11-interview.html`：travel.state.gov 对脚本请求返回 HTTP 403，需在浏览器中核对） |
| SRC-313 | LAW | DHS 公共负担与领馆 FAM 对照 | https://www.federalregister.gov/documents/full_text/html/2026/07/20/2026-14539.html | 见各快照 | 2026-11-23 | `policy-sources/2026-07-20-us-fr-2026-14539-public-charge.html`（sha256 `e718bcbdbdf577c2beabd7457310e7336777ee7ecdb0c3450fcf0ddb72bbfd46`）；`policy-sources/2026-08-18-us-pa-public-charge.pdf`（sha256 `f420be8cfa76bf2ce1a510939c5db622480f8719942be9e8f4590f171103ea63`）；`policy-sources/2026-11-23-us-pm-v8-g-ch11.html`（sha256 `0360c83fae97695e0d019d455efb320795ba7efe421e91bb4ac268fcf239647d`）；`policy-sources/2026-11-23-us-9fam302.8.html`（sha256 `c09b8b71637f755a521f246ff0be22ecac8c277ce7ccf60111889f45afc1de15`）；`policy-sources/2026-11-24-us-i485.pdf`（sha256 `796eefb646ae1be6a6bd4c3eb52d0798fb06a209a7ee5317b14cdfcaf10dce18`） | archived |
| SRC-314 | LAW | 难民、庇护调整身份与 INA 209(c) | https://uscode.house.gov/us/usc/t8/s1159/ | 见各快照 | 2026-11-23；部分快照 2026-11-29；2026-12-13 刷新；2026-12-21 刷新 7 M.3；2026-12-29 刷新 7 M.2、M.3 | `policy-sources/2026-11-29-us-usc-8usc1159.html`（sha256 `401df7cfc1db7e972f2088db0beee78ddec293389cd5322caf631305cbec1e87`）；`policy-sources/2026-11-19-us-ecfr-8cfr-part209.xml`（sha256 `216c32c0eb65cde6c5dd1ab74b9d6d6396e226deb9b0049b77af427b355e706f`）；`policy-sources/2026-11-23-us-pm-v7-l-ch2.html`（sha256 `41ab74a66b31ce6edcd67c6b8341db1876555293875a80ca076f6a18d17ce14c`）；`policy-sources/2026-11-23-us-pm-v7-l-ch3.html`（sha256 `00402355d551e9a779af52405a8fefa7ed6b559321aaf0487a3fdd39d88ce420`）；`policy-sources/2026-12-29-us-pm-v7-m-ch2.html`（sha256 `a3497b3cd5adbec44d5e4b851c3469c280dc08321cecde4ab5fa44ba8e7e470c`）；`policy-sources/2026-12-29-us-pm-v7-m-ch3.html`（sha256 `28d054dc714e79c29e9e77fd9f73a2fa019de6cfc67847d52d3a23e479704669`） | archived |
| SRC-315 | LAW | 军人入籍 INA 328、329 | https://uscode.house.gov/us/usc/t8/s1439/ | 见各快照 | 2026-11-23；部分快照 2026-11-29；2026-12-13 刷新 | `policy-sources/2026-11-29-us-usc-8usc1439.html`（sha256 `cc1b672ff07ddf1a3fb6f2092875801753994c99411b4140c3ca7fd79c22a9e6`）；`policy-sources/2026-11-29-us-usc-8usc1440.html`（sha256 `4b0fcb7571c5096327908e3c34391987c2981d3a70b04af2c5ed1ec153b1ca73`）；`policy-sources/2026-11-19-us-ecfr-8cfr-part328.xml`（sha256 `9fce72e00780051222ee9f225f83745446a0d8a631bd05da66734cea38d3c2c5`）；`policy-sources/2026-11-19-us-ecfr-8cfr-part329.xml`（sha256 `8347744e7da91d2172450c323aa213b4f0e36f9ad217f8117c10595a69d724aa`）；`policy-sources/2026-11-23-us-pm-v12-i-ch2.html`（sha256 `166e6c38b0a3a48c4d89903129376ffb0093e5761e4354c380c704817763c1d7`）；`policy-sources/2026-12-09-us-pm-v12-i-ch3.html`（sha256 `db82cd7d1371e2f1c986ce2a808bcc511e58db08d79deb603a075eade5c49061`） | archived |
| SRC-316 | GUIDANCE | USCIS 费用与减免表 | https://www.uscis.gov/sites/default/files/document/forms/g-1055.pdf | 见各快照 | 2026-11-23；部分快照 2026-12-01；I-912 说明 2026-12-22 刷新 | `policy-sources/2026-11-30-us-g1055.pdf`（sha256 `07877dbdc03f310489b4c92d05a437f56d1050ea8845f3cf1547ae05830105f3`）；`policy-sources/2026-12-03-us-i912instr.pdf`（sha256 `1428f611441c0ff5d7b465306941001e0b7e096e29f6543c1439c55dda7a8316`）；`policy-sources/2026-11-19-us-ecfr-8cfr-part106.xml`（sha256 `1fa7114a39364197e234ed909dd6870cb535a5dc88a3062a1a69d8fb9a719df2`） | archived |
| SRC-317 | LAW | 领馆办理费用 | https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-22.xml?section=22.1 | 见各快照 | 2026-11-23 | `policy-sources/2026-11-19-us-ecfr-22cfr22.1.xml`（sha256 `e92313c52e721dac29b32ad4c78ccbcf699ffdbc650a2048249fecd351fb7eea`） | archived |
| SRC-318 | LAW | EB-5 费用与 I-829 家属递交最终规则（91 FR 61940–61985，FR Doc. 2026-20016） | https://www.federalregister.gov/documents/full_text/text/2026/09/30/2026-20016.txt ；https://www.govinfo.gov/content/pkg/FR-2026-09-30/pdf/2026-20016.pdf | 2026-09-30 公布，2026-11-30 生效 | 2026-11-23；PDF 2026-12-01 | `policy-sources/2026-09-30-us-fr-2026-20016-eb5-fee-rule.txt`（sha256 `73ff337ef7f191dd493189a2e10cbc8f616944a43cac6fe1c154cd5de79b823c`）；`policy-sources/2026-09-30-us-fr-2026-20016-eb5-fee-rule.pdf`（sha256 `1c781b86544ba568733eb878c7e85d5b50dc615c8f7c272a63572e31bf6766ca`） | archived |
| SRC-319 | LAW | H.R. 1 基准费率、FY2027 调整与假释费触发规则 | https://www.federalregister.gov/documents/full_text/html/2026/04/29/2026-08333.html ； https://www.federalregister.gov/documents/full_text/html/2026/10/01/2026-20187.html ； https://www.federalregister.gov/documents/full_text/html/2025/10/16/2025-19564.html | 见各快照 | 2026-12-01 | `policy-sources/2026-04-29-us-fr-2026-08333-hr1-fees.html`（sha256 `aa3d9488dd2a18e8be0a744ce76ca70018aa6e83dfcff7f4a6cd3312e1b7c4d1`）；`policy-sources/2026-10-01-us-fr-2026-20187-hr1-fees-fy2027.html`（sha256 `6343c4f3d3e4fb214b699481522ca489b84e896b91c395a829d8acc30195d4dd`）；`policy-sources/2026-12-01-us-fr-2025-19564-parole-fee.html`（sha256 `2b0df863d650c530014eceba05e744971b365d1337c49e01f8f5a2a64f8896a0`） | archived |
| SRC-835 | POLICY | CDC 埃博拉入境暂停命令（2026-12-10 签发，91 FR 82244–82250，FR Doc. 2026-25288）：按 42 U.S.C. 265、268 与 42 CFR 71.40，21 天内到过刚果（金）、南苏丹或乌干达的人暂停入境 30 天，永久居民在内；CDC 命令页（2026-12-10 更新），列出历次命令 | https://www.govinfo.gov/content/pkg/FR-2026-12-14/pdf/2026-25288.pdf ；https://www.cdc.gov/port-health/legal-authorities/evdorder.html | 2026-12-14（公布）；2026-12-10 生效 | 2026-12-22 | `policy-sources/2026-12-14-us-fr-2026-25288.pdf`（sha256 `43f1297a59381b879a08bcdf6713bf8b7a4bcd1ad981adb2a9e17a3e5fb80381`）；`policy-sources/2026-12-10-us-cdc-evd-order.html`（sha256 `fa4159a73c189b3471c568965ceaebf1bc80542e5b2aa1ac5ac9a6f31f169ce5`） | archived |
| SRC-836 | POLICY | Executive Order 14442（2026-12-09 签署，91 FR 82959–82960，FR Doc. 2026-25588），领事官审理签证时须考虑的事项，以及 USCIS 调整 INA 103(a)(3)、245(a) 指引的要求 | https://www.govinfo.gov/content/pkg/FR-2026-12-15/pdf/2026-25588.pdf | 2026-12-15（公布）；2026-12-09 签署 | 2026-12-22 | `policy-sources/2026-12-15-us-fr-2026-25588.pdf`（sha256 `9f686d0004dd66ea305b41bfe234c8b086779733e1bfdc2cb1fa035de633c904`） | archived |
| SRC-837 | GUIDANCE | USCIS Policy Alert PA-2026-19：Change of Address Requirements for Aliens in the United States（1 USCIS-PM A.10） | https://www.uscis.gov/sites/default/files/document/policy-manual-updates/20261209-ChangeOfAddress.pdf | 2026-12-09（发布）；2027-01-08 生效 | 2026-12-22 | `policy-sources/2026-12-09-us-pa-change-of-address.pdf`（sha256 `53ed438d128f23a7e6ddc1927dac410fbca645e3972b2254c5798b3bd17726b8`） | archived |
| SRC-838 | GUIDANCE | USCIS Policy Alert PA-2026-18：Special Immigrant Juvenile Adjustment of Status（7 USCIS-PM F.7） | https://www.uscis.gov/sites/default/files/document/policy-manual-updates/20261120-SIJAdjustment.pdf | 2026-11-20（发布即生效） | 2026-12-22 | `policy-sources/2026-11-20-us-pa-sij-adjustment.pdf`（sha256 `ec4e560fcadf225f5fe39b18847fa09ef862e4f5cc238afcf59ae0f8c71f8f2a`） | archived |
| SRC-839 | POLICY | DHS 拟议规则 EB-5 Reform and Integrity Act of 2022; Ensuring the Integrity of the EB-5 Program（91 FR 40676–40802，FR Doc. 2026-13392），尚未定案 | https://www.govinfo.gov/content/pkg/FR-2026-07-02/pdf/2026-13392.pdf | 2026-07-02（公布）；意见截止 2026-08-31 | 2026-12-22 | `policy-sources/2026-07-02-us-fr-2026-13392.pdf`（sha256 `b66ac1ff763a5df43600ff04849c3842750db75272211e2254309f435d81e63f`） | archived |
| SRC-865 | POLICY | 国务院公告《Immigrant Visa Processing Updates for Nationalities at High Risk of U.S. Public Benefits Reliance》：2026-01-21 起对 75 国国民暂停签发移民签证，按法院命令自 2026-08-21 起不再有效 | https://travel.state.gov/en/newsroom/visas/2026/immigrant-visa-processing-updates-for-nationalities-at-high-risk-of-public-benefits-usage.html | 2026-08-28（页面更新日期） | 2026-12-27 | `policy-sources/2026-12-27-us-state-iv-75-countries.html`（sha256 `9a88b17b742d3de60e6d216c2ecbff18e4a60aa2071f9c106f6f87ac338fb2b3`） | archived；dynamic（travel.state.gov 对脚本请求返回 HTTP 403，需在浏览器中核对） |
| SRC-866 | POLICY | 国务院公告《Adjudicating Immigrant Visa (IV) Applicants in Their Country of Residence》：2025-11-01 起移民签证面谈安排在居住国，应要求可安排在国籍国 | https://travel.state.gov/en/newsroom/visas/2026/adjudicating-immigrant-visa--iv--applicants-in-their-country-of-.html | 2026-07-15（页面更新日期） | 2026-12-27 | `policy-sources/2026-12-27-us-state-iv-country-of-residence.html`（sha256 `4002e9284c6114e26edad520b48c4180d99443bd522fa7f09be897595e0d909e`） | archived；dynamic（travel.state.gov 对脚本请求返回 HTTP 403，需在浏览器中核对） |
| SRC-867 | GUIDANCE | 国务院 IV Scheduling Status Tool：NVC 正在为各使领馆安排哪个月资料齐备的移民签证案件，每月更新 | https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/iv-wait-times.html | 2026-12-08（页面更新日期） | 2026-12-27 | `policy-sources/2026-12-27-us-state-iv-scheduling-status.html`（sha256 `7ff91887e4b2cf9e26e5444eb2d91686adb4dd7019379c152e7e80c059ebfca9`） | archived；dynamic（travel.state.gov 对脚本请求返回 HTTP 403，需在浏览器中核对；月份表每月更新） |
| SRC-868 | LAW | DHS 通知 Adjustment of the EB-5 Minimum Investment Amounts（91 FR 86220–86223，FR Doc. 2026-26241）：2027-01-01 至 2031-12-31 递交的 EB-5 请愿，标准最低投资额 USD 1,250,000，目标就业区与基建项目 USD 937,500 | https://www.govinfo.gov/content/pkg/FR-2026-12-28/pdf/2026-26241.pdf | 2026-12-28（公布）；2027-01-01 生效 | 2026-12-29 | `policy-sources/2026-12-28-us-fr-91-86220-eb5-minimum-investment.pdf`（sha256 `833c00b919631528504bb7eaff6b95fe66faacceeee850f2f88c90b9cfdcfea9`） | archived |
| SRC-320 | LAW | BOE · LO 4/2000，外国人组织法 | https://www.boe.es/buscar/act.php?id=BOE-A-2000-544 | 各文书版本见原件 | 2026-11-23 | `policy-sources/2026-11-23-es-lo4-2000.html`（sha256 `f19cbf7f1ceb94fe9ec699240b41afe1ee65f7ff90382c6eece43feaee1e99b2`） | archived |
| SRC-321 | LAW | BOE · RD 1004/2015，入籍程序条例 | https://www.boe.es/eli/es/rd/2015/11/06/1004/con | 各文书版本见原件 | 2026-12-01 | `policy-sources/2026-12-01-es-rd1004.html`（sha256 `1231d59cab5c6daffbec8ce2d2a922d0dcac4b69672916a52bbe600ffec2dc4f`） | archived |
| SRC-322 | LAW | BOE · Orden JUS/1625/2016，入籍办理及附件；BOE · Resolución 7/11/2022，考试豁免表 | https://www.boe.es/eli/es/o/2016/09/30/jus1625/con ；https://www.boe.es/diario_boe/txt.php?id=BOE-A-2022-19664 | 各文书版本见原件 | 2026-11-23；部分快照 2026-12-01 | `policy-sources/2026-12-01-es-orden-jus1625.html`（sha256 `9bec1fd4e10cad24cbf3f11300f67d7587af83e86d503bd2693954afbbce126b`）；`policy-sources/2026-11-23-es-orden-dispensa.html`（sha256 `a41530c0371f394314885c367e367b56d3732c03e25d9985e71726c0d4818edd`） | archived |
| SRC-323 | GUIDANCE | 司法部 · Información Nacionalidad；司法部 · Nueva tasa desde el 1 de enero de 2022；司法部 · Residencia，入籍费及宣誓说明；司法部 · 2021-09-03 未满 14 岁的代表申请说明；司法部电子政务 · Nacionalidad española por residencia | https://www.mjusticia.gob.es/es/ciudadania/nacionalidad/informacion-nacionalidad ；https://www.mjusticia.gob.es/es/atencion-ciudadano/avisos-centro-atencion/nueva-tasa-desde-enero-2015 ；https://www.mjusticia.gob.es/es/ciudadania/nacionalidad/que-es-nacionalidad/como-adquiere-nacionalidad/residencia ；https://www.mjusticia.gob.es/documents/d/asset-library-280926/nota-entrada-en-vigor-ley-8-2021 ；https://sede.mjusticia.gob.es/es/tramites/nacionalidad-espanola | 各文书版本见原件 | 2026-11-23；部分快照 2026-11-29 | `policy-sources/2026-11-29-es-justicia-nacionalidad.html`（sha256 `a07524915a705a0754f15178ed2050d9b55a58a9fd72bd87daa45d6fd4875d9f`）；`policy-sources/2026-11-29-es-justicia-tasa-aviso.html`（sha256 `417e182aee1405aef0b2b894d40b7bec06ac8821ae418fabb065bbe780465172`）；`policy-sources/2026-11-29-es-justicia-residencia.html`（sha256 `ebebc3d2634ede282ac4276df30ba8629877bd6cb4cac647a878b146bc741c28`）；`policy-sources/2026-11-23-es-justicia-menores.pdf`（sha256 `fcdcf3eda47377306010ceb168e275df5a7d027b3b047d45f6f1ca97d0fdcef8`）；`policy-sources/2026-11-23-es-justicia-sede-nacionalidad.html`（sha256 `ee79be39c62841d8f7cb6a03e9d7280416740716c176b23f20f4c7a9aff1d6d4`） | archived |
| SRC-324 | GUIDANCE | 移民部 · Hoja 50，欧盟长期居留 | https://www.inclusion.gob.es/web/migraciones/w/50.-autorizacion-de-residencia-de-larga-duracion-ue | 各文书版本见原件 | 2026-11-23 | `policy-sources/2026-11-23-es-hoja50.html`（sha256 `0976e49357ac4bb6303cf7a64c852a8a69a0e355955f7d6959d0c9953febd5fd`） | archived |
| SRC-325 | LAW | BOE · Orden PJC/617/2025，居留和证件费 | https://www.boe.es/buscar/act.php?id=BOE-A-2025-12056 | 各文书版本见原件 | 2026-11-23 | `policy-sources/2026-11-23-es-orden-pjc617.html`（sha256 `efe4a431bcada17d2eef95f29eb62cb55cdf317fde2ad870b77dbeea55a3186b`） | archived |
| SRC-326 | LAW | BOE · Ley 31/2022，国家预算；SEPE · Cuantías anuales，现行 IPREM／SMI 表 | https://www.boe.es/buscar/act.php?id=BOE-A-2022-22128 ；https://www.sepe.es/HomeSepe/prestaciones-desempleo/Cuantias-anuales.html | 各文书版本见原件 | 2026-11-23；部分快照 2026-12-01；2026-12-13 刷新；2026-12-15 刷新 SEPE 页；2026-12-21 刷新 Ley 31/2022 | `policy-sources/2026-12-16-es-ley31-2022.html`（sha256 `105bbe2c23cd2b708c2ee6ef17568a19c6bed47e79da3e3fb9ef77925642d63a`）；`policy-sources/2026-12-15-es-sepe-cuantias.html`（sha256 `df3b09dd9da3c13d69cd1274655a768752ef96da88cf566658b6eefd01b0497b`） | archived |
| SRC-327 | LAW | BOE · RD 240/2007，EU／EEA／瑞士自由流动制度 | https://www.boe.es/buscar/act.php?id=BOE-A-2007-4184 | 各文书版本见原件 | 2026-11-23 | `policy-sources/2026-11-23-es-rd240.html`（sha256 `5c35757b2af475438751311d331def3356fce4da8f1aee0e4423ca98497bc12b`） | archived |
| SRC-328 | GUIDANCE | 移民部 · Hoja 63，永久家属卡；移民部 · Instrucciones SEM 2/2025，西籍家属和长居衔接 | https://www.inclusion.gob.es/web/migraciones/w/63.-tarjeta-de-residencia-permanente-de-familiar-de-ciudadano-de-la-union-europea ；https://www.inclusion.gob.es/documents/d/migraciones/instrucciones-sem-2-2025-sobre-la-residencia-temporal-de-familiares-de-personas-con-nacionalidad-espanola | 各文书版本见原件 | 2026-11-23；部分快照 2026-11-29 | `policy-sources/2026-11-29-es-hoja63.html`（sha256 `c662be2b804238eada31245248414d09e96ac854f14b8db3002a804b0703ae7a`）；`policy-sources/2026-11-23-es-sem2-2025.pdf`（sha256 `1c7ea39e4b707559e090b01342311c86b18c9e5b10a60f61ff3f30789926bec8`） | archived |
| SRC-329 | LAW | BOE · Orden PRE/1490/2012，自由流动居留证明 | https://www.boe.es/eli/es/o/2012/07/09/pre1490 | 各文书版本见原件 | 2026-12-01 | `policy-sources/2026-12-01-es-orden-pre1490.html`（sha256 `a7e22079f3efea61cdf2ecf77a0febb47ea6358f05253865d516fa938bae5571`） | archived |
| SRC-330 | LAW | DOUE／BOE · Directiva 2004/38/CE 校正重刊 PDF | https://www.boe.es/doue/2004/229/L00035-00048.pdf | 各文书版本见原件 | 2026-11-23 | `policy-sources/2026-11-23-es-directiva2004-38.pdf`（sha256 `5cfe07546dd2d88b638803a24d741f890e1063aeca8de51415e92706f4eef80b`） | archived |
| SRC-331 | LAW | EUR-Lex · Directiva 2003/109/CE 合并文本；DOUE／BOE · Directiva 2003/109/CE 原始公布 | https://eur-lex.europa.eu/legal-content/ES/TXT/HTML/?uri=CELEX:02003L0109-20110520 ；https://www.boe.es/buscar/doc.php?id=DOUE-L-2004-80112 | 各文书版本见原件 | 2026-11-23 | `policy-sources/2026-11-23-es-directiva2003-109.html`（sha256 `3ef25bd66ee9a1551bbb9ea887a4ceccf72d5f0355ea6cce0c1d987e4b7c971b`）；`policy-sources/2026-11-23-es-directiva2003-109-boe.html`（sha256 `7aaff36d3f38eca7a277a5049866758cf3507d54238c0c32961e26c0419be56c`） | archived；dynamic（`policy-sources/2026-11-23-es-directiva2003-109.html`：AWS WAF 对脚本请求返回 202 质询，需在浏览器中核对） |
| SRC-332 | LAW | BOE · Ley 14/2013，蓝卡及流动 | https://www.boe.es/buscar/act.php?id=BOE-A-2013-10074 | 各文书版本见原件 | 2026-11-23 | `policy-sources/2026-11-23-es-ley14-2013.html`（sha256 `aa9a513a35bd9128a70a08216643f6e59dc76960d6ecf742fe7d7979ca7347ee`） | archived |
| SRC-333 | GUIDANCE | 移民部 · Hoja 53，恢复国内长居；移民部 · Hoja 54，恢复欧盟长居；西班牙驻河内使馆 · 恢复长居办事表，有旧版条目，仅用于标明冲突 | https://www.inclusion.gob.es/web/migraciones/w/51.-residencia-de-larga-duracion-en-espana-del-residente-de-larga-duracion-ue-en-otro-eemm-de-la-ue-duplicar-0-1 ；https://www.inclusion.gob.es/web/migraciones/w/51.-residencia-de-larga-duracion-en-espana-del-residente-de-larga-duracion-ue-en-otro-eemm-de-la-ue-duplicar-0-2 ；https://www.exteriores.gob.es/DocumentosAuxiliaresSC/Vietnam/HANOI%20%28E%29/27a.%20Nacionales.RLD%20%28ES%29.pdf | 各文书版本见原件 | 2026-11-23 | `policy-sources/2026-11-23-es-hoja53.html`（sha256 `83bb61f480187a68b1448891e559cbe8dc8317945cc49273edeffb79d2f5d69b`）；`policy-sources/2026-11-23-es-hoja54.html`（sha256 `54ae75827a344f7bb5cf83a5bceedd8763da9994599dc315f3d203ac14a949b3`）；`policy-sources/2026-11-23-es-recuperacion-consulado-hanoi.pdf`（sha256 `af8c1bbf81adcaf74d848b7687a07e2e3e8cd2342915f96efce264cd112734ad`） | archived |
| SRC-334 | LAW | BOE · Ley 19/2015，入籍费用法源 | https://www.boe.es/buscar/act.php?id=BOE-A-2015-7851 | 各文书版本见原件 | 2026-11-23 | `policy-sources/2026-11-23-es-ley19-2015.html`（sha256 `01b26e707f5c28dfe7149f8bdd698fa1b6e4b7861354bae1c023a752a929bd46`） | archived |
| SRC-335 | GUIDANCE | Instituto Cervantes 布鲁塞尔 · CCSE 考试与费用；Instituto Cervantes · Guía para la prueba CCSE；Instituto Cervantes · Términos y condiciones，报名条款；Instituto Cervantes · Precio de la prueba CCSE | https://bruselas.cervantes.es/es/examenes_espanol/ccse/ccse.htm?cadena_busqueda=2026 ；https://examenes.cervantes.es/sites/default/files/guia_prueba_ccse.pdf ；https://examenes.cervantes.es/es/node/1142109 ；https://examenes.cervantes.es/es/ccse/cuanto | 各文书版本见原件 | 2026-11-23；2026-12-13 刷新 | `policy-sources/2026-12-13-es-ccse-bruselas.html`（sha256 `90136f0f958b8bd46d1ee6d1cf7672e8b94bbe98edc859e2e728e20356100add`）；`policy-sources/2026-11-23-es-ccse-guia.pdf`（sha256 `cc9cf2cbde6e9c65902190beb377a9ccb9b3277356ebf52c5e094d5551f8b2cc`）；`policy-sources/2026-11-23-es-ccse-terminos.html`（sha256 `67197c4423508a73a33651a577134ce8942f426c2797a7546cd7c615815e8827`）；`policy-sources/2026-11-23-es-ccse-precio.html`（sha256 `e26fbf57b5a53e5adb10e63da80cb465a58f700b62a0643010077226a96bf5c9`） | archived；dynamic（`policy-sources/2026-11-23-es-ccse-guia.pdf`、`policy-sources/2026-11-23-es-ccse-terminos.html`、`policy-sources/2026-11-23-es-ccse-precio.html`：官方已撤下，原地址跳转到 cervantes.org 维护期总页，保留 2026-11-23 的快照） |
| SRC-336 | GUIDANCE | Instituto Cervantes · DELE 2026 各国考试费表 | https://examenes.cervantes.es/sites/default/files/ic-tabla-precios-dele-2026.pdf | 各文书版本见原件 | 2026-11-23 | `policy-sources/2026-11-23-es-dele-2026.pdf`（sha256 `dc9a9f33ff66b4f060ca3c988198abb7368d812996a356e7aa5e578dc5996aeb`） | archived；dynamic（官方已撤下，原地址跳转到 cervantes.org 维护期总页，链接回退至 Internet Archive 的官方原件副本，2026-12-03 独立下载原始字节并复算 SHA-256 相同） |
| SRC-337 | LAW | BOE · Ley 19/2021，IMV；BOE · RDL 3/2026，2026 非缴费型养老金金额 | https://www.boe.es/buscar/act.php?id=BOE-A-2021-21007 ；https://www.boe.es/buscar/act.php?id=BOE-A-2026-2548 | 各文书版本见原件 | 2026-11-23 | `policy-sources/2026-11-23-es-ley19-2021.html`（sha256 `7238ec6c68a25a54511c9174244bcafb17f1ee4fd554f6cb9c2c33f1db84da22`）；`policy-sources/2026-11-23-es-rdl3-2026.html`（sha256 `8fad364805dcb60875504e90bc17c86b6fdd9d0ebebcf9767c369dbdeb2da2b6`） | archived |
| SRC-338 | LAW | BOE · RD 1155/2024 原始公报；BOE · RD 316/2026 修订原文；BOE · 最高法院 2026-07-08 判决及更正 | https://www.boe.es/diario_boe/txt.php?id=BOE-A-2024-24099 ；https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-8284 ；https://www.boe.es/buscar/doc.php?id=BOE-A-2026-19632 | 各文书版本见原件 | 2026-11-23；部分快照 2026-12-01 | `policy-sources/2026-12-01-es-publicacion-reglamento.html`（sha256 `c6bd03157f53ddeb0a47a401e08d2904f9e91b2d53992efa0f32be95cbbe7690`）；`policy-sources/2026-11-23-es-rd316.html`（sha256 `bdbc814ab04e8000e152b4c46d343446d317ecd88991063c1edc31d56769dcdc`）；`policy-sources/2026-11-23-es-ts-reglamento.html`（sha256 `8809055e6784e5f58c77769513a27d2f01b68cec1ab51795b3f5dfb5d029b8eb`） | archived |
| SRC-339 | GUIDANCE | CGPJ · Audiencia Nacional，学习停留的按居住入籍判决摘要 | https://www.poderjudicial.es/cgpj/es/Poder-Judicial/Audiencia-Nacional/Jurisprudencia/Actualidad-Jurisprudencial/ci.AN-C-A--Estima-el-recurso-contra-resolucion-de-la-DGRN---que-acuerda-conceder-la-nacionalidad-espanola-por-residencia--Anula-la-misma-por-su-disconformidad-a-Derecho--La-permanencia-en-Espana-amparada-en-la-tarjeta-de-estudiante-o-en-autorizacion-de-estancia-para-cursar-estudios-no-puede-considerarse-que-reuna-las-notas-exigidas-de-residencia-legal--continuada-e-inmediatamente-anterior-a-la-peticion-previsto-en-el-art--22-3-del-CC-para-la-adquisicion-de-la-nacionalidad-.formato3 | 各文书版本见原件 | 2026-11-23 | `policy-sources/2026-11-23-es-cgpj-estudios.html`（sha256 `3a8584fb16b913e4d1f958bc468b8aad28a70434a0ca4ade8e21b5e603ad5144`） | archived |
| SRC-340 | LAW | BOE · RD 126/2026，2026 SMI；BOE · RDL 2/2015，劳动者法典 | https://www.boe.es/buscar/act.php?id=BOE-A-2026-3815 ；https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430 | 各文书版本见原件 | 2026-11-23；部分快照 2026-11-29 | `policy-sources/2026-11-23-es-smi2026.html`（sha256 `d3c8ead4ea540ff39439f4e4849225493e5aa3bdc03c859b6e1dd1c4fcf0774e`）；`policy-sources/2026-11-29-es-estatuto-trabajadores.html`（sha256 `4700e56550dd812822f95167169c4f7a21a7198fe1bec58a8858126a883c9591`） | archived |
| SRC-341 | LAW / GUIDANCE | BOE · LO 2/2006 教育法、RD 157/2022 小学教育规定，Eurydice España · 小学学年安排 | https://www.boe.es/buscar/act.php?id=BOE-A-2006-7899 、https://www.boe.es/eli/es/rd/2022/03/01/157/con/20220302#a5 、https://eurydice.eacea.ec.europa.eu/eurypedia/spain/organisation-primary-education | 各文书版本见原件 | 2026-11-23；2026-12-21 刷新 Eurydice 页 | `policy-sources/2026-11-23-es-educacion.html`（sha256 `4fcf4ea5940cde0f089a41d53e32fdf8bba056bcac5fdaae1bfd6411dd6ef502`）、`policy-sources/2026-11-23-es-primary-art5.xml`（sha256 `65cad7f5d85609804c41b2917af0d088e356744f777135f2390e91b300ef12cb`）、`policy-sources/2026-12-17-es-primary-calendar.html`（sha256 `ca015590934a54e847e0f58b684f6738721d25257bb13e2cf7ee00ded2368226`） | archived |
| SRC-342 | LAW | BOE · 最高法院 2024-07-15 判决，入籍 art. 12.1；BOE · Ley 8/2021，支持措施及民法修订 | https://www.boe.es/buscar/doc.php?id=BOE-A-2024-18114 ；https://www.boe.es/buscar/act.php?id=BOE-A-2021-9233 | 各文书版本见原件 | 2026-11-23 | `policy-sources/2026-11-23-es-ts-nacionalidad.html`（sha256 `5c9f14a03ad9011a81ad30ba5177ede419273d7627c90a040a8b0e8394874285`）；`policy-sources/2026-11-23-es-ley8-2021.html`（sha256 `d3f06be9de1a579da85529900e380d3e24990d6720407a4ecb2a2cd2ab304df9`） | archived |
| SRC-343 | LAW | BOE · Ley 20/2011，Registro Civil；司法部 · 2021-12-22 公证宣誓声明指令；BOE · Ley 18/2014，民事登记公共服务费用 | https://www.boe.es/buscar/act.php?id=BOE-A-2011-12628 ；https://www.mjusticia.gob.es/documents/d/asset-library-280926/instruccion-dgsjfp-notarias-declaraciones-nacionalidad-residencia ；https://www.boe.es/buscar/act.php?id=BOE-A-2014-10517 | 各文书版本见原件 | 2026-11-23 | `policy-sources/2026-11-23-es-ley20-2011.html`（sha256 `dfc8f51ba806a571b0f98e798e5cbb8e42383fa7669764e98d3eca11c3a81d12`）；`policy-sources/2026-11-23-es-justicia-jura-notaria.pdf`（sha256 `90709937b593f674b9f8ff1a0a1e87cf6d1bc64b29c61ff37b33a419b68a56a9`）；`policy-sources/2026-11-23-es-registro-civil-gratuidad.html`（sha256 `2012e04d093a1cac35f249b6248e11dae0eb554e3bcd886b486e41ec01f4ae65`） | archived |
| SRC-344 | GUIDANCE | Seguridad Social · Jubilación ordinaria，法定退休年龄 | https://www.seg-social.es/wps/portal/wss/internet/Trabajadores/PrestacionesPensionesTrabajadores/10963/28393/28396/28472?changeLanguage=es | 各文书版本见原件 | 2026-11-23 | `policy-sources/2026-11-23-es-edad-jubilacion.html`（sha256 `59cb47a400d0b1adb9e17be428285646df4d0c4f3d7852cce34ab6ad67b51add`） | archived |
| SRC-345 | GUIDANCE | 移民部 · Hoja 51，其他成员国长居者迁西；移民部 · Hoja 52，上述持有人家属 | https://www.inclusion.gob.es/web/migraciones/w/51.-residencia-de-larga-duracion-en-espana-del-residente-de-larga-duracion-ue-en-otro-eemm-de-la-ue ；https://www.inclusion.gob.es/web/migraciones/w/51.-residencia-de-larga-duracion-en-espana-del-residente-de-larga-duracion-ue-en-otro-eemm-de-la-ue-duplicar-0 | 各文书版本见原件 | 2026-11-29 | `policy-sources/2026-11-29-es-hoja51.html`（sha256 `8a11bcbbe76fb78fd3c0b02bf7148de6c2af76a8484a787b21af85fd35b39de3`）；`policy-sources/2026-11-29-es-hoja52.html`（sha256 `2cec88af96ccc34b0de991b863729ae1d4f3e905707daffcae051bb62b471a93`） | archived |
| SRC-346 | LAW | BOE · 西班牙—法国国籍协定；BOE · 司法部西法协定适用指令 | https://www.boe.es/buscar/doc.php?id=BOE-A-2022-4916 ；https://www.boe.es/eli/es/ins/2022/03/31/%281%29/con | 各文书版本见原件 | 2026-11-23；部分快照 2026-12-01 | `policy-sources/2026-11-23-es-convenio-francia.html`（sha256 `b949582e7f093eeed9535d1eea09ed66af4c9814d01b0be87a22116418a87b1f`）；`policy-sources/2026-12-01-es-convenio-francia-instruccion.html`（sha256 `2a202440f7db8ddb39631f25d87757def45353b22bd06794e0b249b4d1d6bf31`） | archived |
| SRC-347 | LAW | BOE · Ley 9/2011，领事收费 | https://www.boe.es/buscar/act.php?id=BOE-A-2011-8222 | 各文书版本见原件 | 2026-11-23 | `policy-sources/2026-11-23-es-visa-tasas-consulares.html`（sha256 `d7fccaf0dabceb9814b1b79ce642a40f1b5e7f09914502c4339826ea0d9f4833`） | archived |
| SRC-348 | GUIDANCE | TJUE · C-432/20 判决官方公报摘要 | https://curia.europa.eu/jcms/upload/docs/application/pdf/2022-01/cp220010es.pdf | 各文书版本见原件 | 2026-11-23 | `policy-sources/2026-11-23-es-tjue-ltr-ausencias.pdf`（sha256 `ed464a5c124d4efd127aad177e2345a9f7ff2045f4da2c9dafa61520c0a4865e`） | archived |
| SRC-349 | LAW | BOE · RDL 3/2004，IPREM 制定机制 | https://www.boe.es/buscar/act.php?id=BOE-A-2004-12010 | 各文书版本见原件 | 2026-11-23 | `policy-sources/2026-11-23-es-iprem-ley-base.html`（sha256 `81b9fa9060ee47b2b08dd0f1a6303cb9cd97ef8ad6f749b977234ddafdbe641e`） | archived |
| SRC-840 | LAW | BOE · RD 1013/2026，2027 年最低工资（SMI），4 页；2027-01-01 至 2027-12-31 有效 | https://www.boe.es/boe/dias/2026/11/19/pdfs/BOE-A-2026-24189.pdf | 2026-11-19 | 2026-12-22 | `policy-sources/2026-11-19-es-boe-rd-1013-2026.pdf`（sha256 `d1e097c8460c9f7978aaf2cd50daacdcc06e4686868669c620bce93034446ce5`） | archived |
| SRC-841 | LAW | BOE · RDL 46/2026，2027 年养老金数额与 2023 年预算法延期，18 页；2026-12-16 生效，数额自 2027-01-01 起 | https://www.boe.es/boe/dias/2026/12/16/pdfs/BOE-A-2026-26373.pdf | 2026-12-16 | 2026-12-22 | `policy-sources/2026-12-16-es-boe-rdl-46-2026.pdf`（sha256 `2288831f6787f40768858587f7a2804ced7e62a7bafc8eb22318202e2c37ad39`） | archived |
| SRC-842 | LAW | BOE · RDLeg 8/2015，社会保障法（LGSS）过渡条款 7：退休年龄与缴费期年度表 | https://www.boe.es/buscar/act.php?id=BOE-A-2015-11724#dtseptima ；https://www.boe.es/datosabiertos/api/legislacion-consolidada/id/BOE-A-2015-11724/texto/bloque/dtseptima | 2015-10-31 | 2026-12-22 | `policy-sources/2026-12-22-es-lgss-dt7.xml`（sha256 `b910bbbc56b67d030706af1b0af53b792000f8829763e881ac34a8247c58030c`） | archived |
| SRC-843 | GUIDANCE | Instituto Cervantes · 官方商店，2027 年考期的 DELE A2 与 CCSE 价格 | https://tienda.cervantes.org/?tab=centro&center=Sede%20central%20del%20Instituto%20Cervantes%20en%20Madrid&path=examenes%2Ccandidato%2CdiplomasDele ；https://tienda.cervantes.org/?tab=centro&center=Sede%20central%20del%20Instituto%20Cervantes%20en%20Madrid&path=examenes%2Ccandidato%2CpruebaCcse | —（动态页面） | 2026-12-22（在浏览器中核对） | 无快照：页面由脚本显示，抓到的 HTML 没有价格 | todo；dynamic（页面由脚本显示，需在浏览器中核对） |
| SRC-869 | LAW | BOE · 众议院 2026-12-22 决议（Resolución de 22 de diciembre de 2026），公布认可 RDL 46/2026 的决定；BOE 2026-12-24 第 318 期 | https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-27038 ；https://www.boe.es/diario_boe/xml.php?id=BOE-A-2026-27038 | 2026-12-24 | 2026-12-29 | `policy-sources/2026-12-24-es-boe-a-2026-27038-rdl-46-2026-convalidacion.xml`（sha256 `7faf8fbb7a9821dd04003667c1f6b2c69aa8186466f65194f4eccfc9324b6eb2`） | archived |
| SRC-350 | LAW | Π.Δ. 106/2007 欧盟公民及家属在希腊自由流动与永久居留（含第 13–17、21、26 条），ΦΕΚ Α' 135 | https://ia37rg02wpsa01.blob.core.windows.net/fek/01/2007/20070100135.pdf ；https://api.et.gr/apiFEK/1/2012/85/pdf | 2007-06-21；修法 2012-04-11 | 2026-11-24 | `policy-sources/2007-06-21-gr-fek-a135-2007-pd106.pdf`（sha256 `8c862624cde63ecc3ab6eb7d76f64ab45484d822ff42c3aec856974f5cfc9b8d`）；`policy-sources/2012-04-11-gr-fek-a85-2012-n4071.pdf`（sha256 `3d0f3290a544da047ff477b3e4258a799648af149d8b0948353e75a26fe33b0f`） | archived |
| SRC-351 | LAW | Π.Δ. 16/2014 领事收费标准（D 签 €180/€90、同胞归化等），ΦΕΚ Α' 24 | https://ia37rg02wpsa01.blob.core.windows.net/fek/01/2014/20140100024.pdf | 2014-01-31 | 2026-11-23 | `policy-sources/2014-01-31-gr-fek-a24-2014-pd16.pdf`（sha256 `09dcbea2f6a9b49a3a85f2b3526d4b6a3c8ff5f8a7270985baff4d796d642792`） | archived |
| SRC-352 | LAW | ΚΥΑ 53821/2014 居留许可私人医疗保险最低保额与自付上限标准，ΦΕΚ Β' 2962 | https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2014/20140202962.pdf | 2014-11-04 | 2026-11-23 | `policy-sources/2014-11-04-gr-fek-b2962-2014-kya53821.pdf`（sha256 `4306ad1e6d3d93d0ff3b1637cafc8f0a452f9784f456880c901dc0610705fd79`） | archived |
| SRC-353 | LAW | ΥΑ 29845/2021 归化入籍经济与社会融入判定标准，ΦΕΚ Β' 1652 | https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2021/20210201652.pdf | 2021-04-22 | 2026-11-23 | `policy-sources/2021-04-22-gr-fek-b1652-2021-ya29845.pdf`（sha256 `6e3aa98110fb7d7af27acad0dd25aecde2ca0319ebc06d0a2e33568fcb3a181e`） | archived |
| SRC-354 | LAW | ΥΑ 58050/2021 修订 29845/2021（配偶收入、KFE 受抚养人、3/5/7 年收入回溯期、税单清单），ΦΕΚ Β' 3967 | https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2021/20210203967.pdf | 2021-08-27 | 2026-11-23 | `policy-sources/2021-08-27-gr-fek-b3967-2021-ya58050.pdf`（sha256 `49d10d27589f63722024e74d40ddf2a7bf8c2dc4c121e9a24ccd71c3de6b6741`） | archived |
| SRC-355 | LAW | ΚΥΑ 140304/Κ1/2021 长期居民（Μ.1）希腊语 Α2 及历史文化认证考试程序与 €50/€20 费用，ΦΕΚ Β' 5125 | https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2021/20210205125.pdf | 2021-11-05 | 2026-11-23 | `policy-sources/2021-11-05-gr-fek-b5125-2021-kya140304.pdf`（sha256 `4c31f1bb7f1a098d9be67c6b963caee0cb91ce8324dd3144b52019ef18419838`） | archived |
| SRC-356 | LAW | ΚΥΑ 95391/2024 各类居留许可所需证明材料及 €16 印制费规则，ΦΕΚ Β' 1807 | https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2024/20240201807.pdf | 2024-03-22 | 2026-11-23 | `policy-sources/2024-03-22-gr-fek-b1807-2024-kya95391.pdf`（sha256 `a319cfc53034089160ebad3312526c00c5d5a185840177e7313d8a685741336f`） | archived |
| SRC-357 | LAW | ΥΑ 25058/2024 2024 年法定最低工资（€830/月，2024-04-01 起），ΦΕΚ Β' 1974 | https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2024/20240201974.pdf | 2024-03-29 | 2026-11-23 | `policy-sources/2024-03-29-gr-fek-b1974-2024-ya25058.pdf`（sha256 `35ba44e5ee31565c31d296d533a6a59163c4b2802093df2cbf453f2feab6f019`） | archived |
| SRC-358 | LAW | ΚΥΑ 133226/2024 雇主雇用第三国工人财务能力门槛（Ε.1 €60k；Ε.4 €22k/€60k），ΦΕΚ Β' 2626 | https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2024/20240202626.pdf | 2024-05-02 | 2026-11-23 | `policy-sources/2024-05-02-gr-fek-b2626-2024-kya133226.pdf`（sha256 `12baa179d2f02db1365d72c47aaca90b1a882dc4f7ff3634b407f41845927f5f`） | archived |
| SRC-359 | LAW | ΚΥΑ 225679/2024 充足稳定生计收入标准（FIP €3,500；Ο.1 & Μ.1 最低工资净额×14），ΦΕΚ Β' 5223 | https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2024/20240205223.pdf | 2024-09-17 | 2026-11-23 | `policy-sources/2024-09-17-gr-fek-b5223-2024-kya225679.pdf`（sha256 `fb2fca6834a5ff3a78d348ca07b5fe0d1144e5100cf722272a838b5eb71bca40`） | archived |
| SRC-360 | LAW | Π.Ε.Γ.Π. 考试部令 21536/2026 第 8 条及历版 10802/2025、384/2024、15478/2024 第 7 条；按考试日核笔试与口试 | https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2026/20260202319.pdf ；https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2025/20250201093.pdf ；https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2024/20240204555.pdf ；https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2024/20240201368.pdf | 见各公报 | 2026-11-24 | `policy-sources/2026-04-24-gr-fek-b2319-2026-21536.pdf`（sha256 `d90246c1d5aadc7f0220645537959ddacb6f2215ac4487c77ad31989f8ad1ee8`）；`policy-sources/2025-03-10-gr-fek-b1093-2025-ya10802.pdf`（sha256 `3a2177ec5cc644968159dc6195b9a7c57b357c80264253281c3a5ab0e9c70d74`）；`policy-sources/2024-08-05-gr-fek-b4555-2024-384.pdf`（sha256 `9a670f96528ff9393d67e2806740f352e9a7d2da0c11d5c2a11e255c5c413cc4`）；`policy-sources/2024-03-04-gr-fek-b1368-2024-ya15478.pdf`（sha256 `1bfd81c464768efb6bcd17a6cd2f86f4c305fb89a9f9039db36d23ac54619a02`） | archived |
| SRC-361 | LAW | ΥΑ 8233/2025 2025 年法定最低工资（€880/月，2025-04-01 起），ΦΕΚ Β' 1476 | https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2025/20250201476.pdf | 2025-03-27 | 2026-11-23 | `policy-sources/2025-03-27-gr-fek-b1476-2025-ya8233.pdf`（sha256 `3f9aefe4d75d24eb9935300adaba189be4f72b4b09c125f95b1f1beb832177e8`） | archived |
| SRC-362 | LAW | ν. 5225/2025（第 95–98 条改 ΚΕΙ 第 1Β、7、8(3)、9 条：含 67% 残障、宣誓与冷却期例外），ΦΕΚ Α' 152 | https://ia37rg02wpsa01.blob.core.windows.net/fek/01/2025/20250100152.pdf | 2025-09-02 | 2026-11-23 | `policy-sources/2025-09-02-gr-fek-a152-2025-n5225.pdf`（sha256 `d9fcb78db2641b003ba7a851764a6569def9064c153a0a640040bc0b7001cd89`） | archived |
| SRC-363 | LAW | ΥΑ 8934/2026 现行法定最低工资（€920/月，2026-04-01 起生效），ΦΕΚ Β' 1759 | https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2026/20260201759.pdf | 2026-03-27 | 2026-11-23 | `policy-sources/2026-03-27-gr-fek-b1759-2026-ya8934.pdf`（sha256 `c0f55d9a6a552e52c5adbc08cd9c5229240efee137fe3d34e0f087a31d69aa6e`） | archived |
| SRC-364 | GUIDANCE | 欧盟移民门户 "EU Blue Card - Greece"（含 2024 年薪门槛 €31,918.83 及收费；注意有效期仍写旧 2 年） | https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/eu-blue-card/eu-blue-card-greece_en | 2026-11-23 | 2026-11-23；2026-12-13 刷新 | `policy-sources/2026-12-13-gr-eu-blue-card-greece.html`（sha256 `07b97605e7adefa1f3d37382b34176de189be060debcf9667c1c4bd6e04904b4`） | archived |
| SRC-365 | GUIDANCE | ΜΙΤΟΣ «Μ.1» Α2 语言与历史文化考试官方程序页（e-Παράβολο 162 €50 / 181 €20） | https://mitos.gov.gr/index.php/%CE%94%CE%94:%CE%94%CE%B9%CE%BF%CF%81%CE%B3%CE%AC%CE%BD%CF%89%CF%83%CE%B7_%CE%B5%CE%BE%CE%B5%CF%84%CE%AC%CF%83%CE%B5%CF%89%CE%BD_%CE%B5%CE%BB%CE%BB%CE%B7%CE%BD%CE%BF%CE%BC%CE%AC%CE%B8%CE%B5%CE%B9%CE%B1%CF%82_%CE%B3%CE%B9%CE%B1_%CF%80%CE%BF%CE%BB%CE%AF%CF%84%CE%B5%CF%82_%CF%84%CF%81%CE%AF%CF%84%CF%89%CE%BD_%CF%87%CF%89%CF%81%CF%8E%CE%BD,_%CF%80%CF%81%CE%BF%CE%BA%CE%B5%CE%B9%CE%BC%CE%AD%CE%BD%CE%BF%CF%85_%CE%BD%CE%B1_%CF%85%CF%80%CE%B1%CF%87%CE%B8%CE%BF%CF%8D%CE%BD_%CF%83%CF%84%CE%BF_%CE%BA%CE%B1%CE%B8%CE%B5%CF%83%CF%84%CF%8E%CF%82_%CF%84%CE%BF%CF%85_%CE%B5%CF%80%CE%AF_%CE%BC%CE%B1%CE%BA%CF%81%CF%8C%CE%BD_%CE%B4%CE%B9%CE%B1%CE%BC%CE%AD%CE%BD%CE%BF%CE%BD%CF%84%CE%BF%CF%82 | 2026-12-15 | 2026-11-23；2026-12-21 刷新 | `policy-sources/2026-12-15-gr-mitos-a2-exam.html`（sha256 `08429aece657fde452cc3dafcddc6a6ca72cb55d954d89aebc4719b108297fb3`） | archived |
| SRC-366 | GUIDANCE | ΜΙΤΟΣ «Ε.1» 欧盟蓝卡雇主申请与首次核发程序（2107 €150 / 2119 €16 / 90 天法定期限） | https://mitos.gov.gr/index.php/%CE%94%CE%94:%CE%86%CE%B4%CE%B5%CE%B9%CE%B1_%CE%B4%CE%B9%CE%B1%CE%BC%CE%BF%CE%BD%CE%AE%CF%82_%CF%85%CF%88%CE%B7%CE%BB%CE%AE%CF%82_%CE%B5%CE%B9%CE%B4%CE%AF%CE%BA%CE%B5%CF%85%CF%83%CE%B7%CF%82_(%C2%AB%CE%95.1%C2%BB)_%CE%BA%CE%B1%CF%84%CF%8C%CF%80%CE%B9%CE%BD_%CE%AD%CE%B3%CE%BA%CF%81%CE%B9%CF%83%CE%B7%CF%82_%CE%B1%CE%B9%CF%84%CE%AE%CE%BC%CE%B1%CF%84%CE%BF%CF%82_%CF%84%CE%BF%CF%85_%CE%B5%CF%81%CE%B3%CE%BF%CE%B4%CF%8C%CF%84%CE%B7_%E2%80%93_%CE%91%CF%81%CF%87%CE%B9%CE%BA%CE%AE_%CF%87%CE%BF%CF%81%CE%AE%CE%B3%CE%B7%CF%83%CE%B7 | 2026-11-23 | 2026-11-23 | `policy-sources/2026-11-23-gr-mitos-e1-bluecard.html`（sha256 `2c403733f171e59c37a630779b2f4b2e29bb3f6b08a3fe8c96e7702452034923`） | archived |
| SRC-367 | GUIDANCE | ΜΙΤΟΣ «Ε.4» 普通工作邀请程序（含 €150/€16，但仍载旧法"1 年合同"） | https://mitos.gov.gr/index.php/%CE%94%CE%94:%CE%86%CE%B4%CE%B5%CE%B9%CE%B1_%CE%B4%CE%B9%CE%B1%CE%BC%CE%BF%CE%BD%CE%AE%CF%82_%CE%BA%CE%B1%CF%84%CF%8C%CF%80%CE%B9%CE%BD_%CE%AD%CE%B3%CE%BA%CF%81%CE%B9%CF%83%CE%B7%CF%82_%CE%BC%CE%B5%CF%84%CE%AC%CE%BA%CE%BB%CE%B7%CF%83%CE%B7%CF%82_%CE%B3%CE%B9%CE%B1_%CE%B5%CE%BE%CE%B1%CF%81%CF%84%CE%B7%CE%BC%CE%AD%CE%BD%CE%B7_%CE%B5%CF%81%CE%B3%CE%B1%CF%83%CE%AF%CE%B1_%E2%80%93_%CE%91%CF%81%CF%87%CE%B9%CE%BA%CE%AE_%CF%87%CE%BF%CF%81%CE%AE%CE%B3%CE%B7%CF%83%CE%B7_(%C2%AB%CE%95.4%C2%BB) | 2026-11-23 | 2026-11-23 | `policy-sources/2026-11-23-gr-mitos-e4-work.html`（sha256 `2c321f1b81e9eed20c66d8228b7cfb3b919c99ac20194d951d04912db8446df4`） | archived |
| SRC-368 | GUIDANCE | ΜΙΤΟΣ «Β.5»（不动产用途变更）手续页与费用代码 | https://mitos.gov.gr/index.php/ΔΔ:Μόνιμη_άδεια_διαμονής_επενδυτή_(αλλαγή_χρήσης)_–_Αρχική_χορήγηση | 2026-11-12 | 2026-11-29 | `policy-sources/2026-11-29-gr-mitos-b5-change-of-use.html`（sha256 `d7cf24471bf80ae1f818d0f8297165696bec8e36cdc89a90ea4cccf7404d39fe`） | archived |
| SRC-369 | GUIDANCE | ΜΙΤΟΣ Π.Ε.Γ.Π. 考试官方登记与收费代码页（e-Παράβολο 2590/259001） | https://mitos.gov.gr/index.php/%CE%94%CE%94:%CE%95%CE%BE%CE%B5%CF%84%CE%AC%CF%83%CE%B5%CE%B9%CF%82_%CE%B1%CF%80%CF%8C%CE%BA%CF%84%CE%B7%CF%83%CE%B7%CF%82_%CE%A0%CE%B9%CF%83%CF%84%CE%BF%CF%80%CE%BF%CE%B9%CE%B7%CF%84%CE%B9%CE%BA%CE%BF%CF%8D_%CE%95%CF%80%CE%AC%CF%81%CE%BA%CE%B5%CE%B9%CE%B1%CF%82_%CE%93%CE%BD%CF%8E%CF%83%CE%B5%CF%89%CE%BD_%CE%B3%CE%B9%CE%B1_%CE%A0%CE%BF%CE%BB%CE%B9%CF%84%CE%BF%CE%B3%CF%81%CE%AC%CF%86%CE%B7%CF%83%CE%B7 | 2026-11-23 | 2026-11-23 | `policy-sources/2026-11-23-gr-mitos-pegp.html`（sha256 `4ff80fb434f19cb4c117b31f50b98dcb0a264e7f90b00c2e667cae12b441b144`） | archived |
| SRC-370 | LAW | ν. 5167/2024 第 37(1) 条，Β.5 过渡期交割期限延长 | https://ia37rg02wpsa01.blob.core.windows.net/fek/01/2024/20240100207.pdf | 2024-12-20 | 2026-11-23 | `policy-sources/2024-12-20-gr-fek-a207-2024-n5167.pdf`（sha256 `78207949e9ab130b5c4e0856a8280db708a762e80a1e01b02627fdfc57e5a89e`） | archived |
| SRC-371 | GUIDANCE | 移民部第 9 号通函，第 I.Δ(β)、II(δ) 节，旧制房产及符合过渡条款者的短租豁免与原投资金额 | https://migration.gov.gr/wp-content/uploads/2024/10/9%CE%95%CE%B3%CE%BA%CF%8D%CE%BA%CE%BB%CE%B9%CE%BF%CF%82-Golden-24.9.2024-FINAL.pdf | 2024-09-25 | 2026-11-23 | `policy-sources/2024-09-25-gr-migration-circular9-golden.pdf`（sha256 `79afa26e1a02ebb4432191523f9a9ca6fc8d522d9de8b62820bf464a4f9fb883`） | archived |
| SRC-372 | GUIDANCE | 希腊内政部 52779/24.09.2026 通函，执行国务委员会 715/2026、717/2026 关于入籍经济融入的判决 | https://www.ypes.gr/wp-content/uploads/2026/09/eggr52779-20260924.pdf | 2026-09-24 | 2026-11-23；2026-12-01 补存原件 PDF | `policy-sources/2026-09-24-gr-ypes-economic-integration-52779.txt`（sha256 `972a9478f049daccbb86d92d14bc9a15389e756ebdbee60146966cfc23009436`）；`policy-sources/2026-09-24-gr-ypes-economic-integration-52779.pdf`（sha256 `4846a2d8c126ae520f7e9df35f73313fe068c7537a508e1bec3dba3ab051b0db`） | archived；dynamic（`policy-sources/2026-09-24-gr-ypes-economic-integration-52779.txt`：保留旧正文提取，原件 PDF 单独核对） |
| SRC-373 | GUIDANCE | 移民部就 Ε.4 普通续期答复议会质询 4355/16.04.2024（ΑΠ 138490） | https://www.hellenicparliament.gr/UserFiles/67715b2c-ec81-4f0c-ad6a-476a34d732bd/12574231.pdf | 2024-05-08 | 2026-11-24 | `policy-sources/2024-05-08-gr-ministry-e4-renewal-reply.pdf`（sha256 `dfc4f0e3ed7b208674394ae2751afbd74736470bcd5f37fd45b90cad3dc4751f`） | archived |
| SRC-374 | GUIDANCE | Μίτος «Ε.4» 普通受雇许可续期，程序 686364 | https://mitos.gov.gr/index.php/ΔΔ:Άδεια_διαμονής_κατόπιν_έγκρισης_μετάκλησης_για_εξαρτημένη_εργασία_–_Ανανέωση_(«Ε.4») | 2026-11-03 | 2026-11-24 | `policy-sources/2026-11-03-gr-mitos-e4-renewal.html`（sha256 `bb2cef91a57fe617305d3a7fd90ccc0926c9c863c6e1aac2045aa7b68f3fc605`） | archived |
| SRC-375 | LAW | ΚΥΑ 214926/2025，Β.5 房产投资及用途变更证明，ΦΕΚ Β΄ 6014 | https://api.et.gr/apiFEK/2/2025/6014/pdf | 2025-11-11 | 2026-11-24 | `policy-sources/2025-11-11-gr-fek-b6014-2025-kya214926.pdf`（sha256 `e7fc06df068b5109d991114d1136a7ef6bff1591d9053e50bad827a27d1cef6b`） | archived |
| SRC-376 | GUIDANCE | ΜΙΤΟΣ 手续 517141，Ε.1 蓝卡持有人家属的首张居留卡 | https://en.mitos.gov.gr/index.php/%CE%94%CE%94%3AResidence_permit_for_family_members_of_a_highly_qualified_residence_permit_holder_%28%E2%80%98E.1%E2%80%99%29_%E2%80%93_Initial_granting | 2026-11-05 | 2026-11-24；2026-12-13 刷新 | `policy-sources/2026-11-05-gr-mitos-blue-card-family-initial-checked-2026-12-13.html`（sha256 `36a80f2793e5cca1c2ef765e54005961a0b0107b689c3e3d814ed9445670ba63`） | archived |
| SRC-377 | GUIDANCE | 欧委会 C/2023/1392，欧盟公民与家属自由流动指引，第 2.2.2.4–5、2.2.3、5.2.4、9 节 | https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=OJ:C_202301392 | 2023-12-22 | 2026-11-24 | `policy-sources/2023-12-22-gr-eu-free-movement-guidance.pdf`（sha256 `fc3c76bbfc117d29c6f8f6061d3c51a181b759b2ce7eeb366ff55cce37390430`） | archived；dynamic（AWS WAF 对脚本请求返回 202 质询，需在浏览器中核对） |
| SRC-378 | LAW | ν. 4800/2021 第 7(1) 条，民法典第 1510 条的未成年子女亲权 | https://api.et.gr/apiFEK/1/2021/81/pdf | 2021-05-21 | 2026-11-24 | `policy-sources/2021-05-21-gr-fek-a81-2021-n4800.pdf`（sha256 `421bd3f569b03749a24b2a58822cdd657f699308553612bd04a2bee51731192b`） | archived |
| SRC-379 | LAW | ν. 1329/1983 第 3 条，民法典第 127 条的成年年龄 | https://api.et.gr/apiFEK/1/1983/25/pdf | 1983-02-18 | 2026-11-24 | `policy-sources/1983-02-18-gr-fek-a25-1983-n1329.pdf`（sha256 `f52c190dbcfe738383136edd1ea27bb5c7ff8a7af00007a4985a441e69f1cefa`） | archived |
| SRC-380 | LAW | S.I. 569/2011 与 S.I. 498/2023：入籍申请表及费用 | https://www.irishstatutebook.ie/eli/isbc/si2011_551-600.html ；https://www.irishstatutebook.ie/eli/2011/si/569/made/en/print ；https://www.irishstatutebook.ie/eli/2023/si/498/made/en/print | 见原文 | 2026-11-23；部分快照 2026-12-01 | `policy-sources/2026-12-01-ie-nat-fees-index.html`（sha256 `5ce13c7e1ed20de8deb5c2d444c4c4762210b4713097e12e25e461eaa7c7c1b0`）；`policy-sources/2026-11-23-ie-nat-fees.html`（sha256 `64648be4f43007fd31a68136b6d2643b1a7c9f5e2e08d0f39e0ad129f32806df`）；`policy-sources/2026-11-23-ie-nat-forms-2023.html`（sha256 `0b0677929726b254f32cd5ba0f680ffb79e824754b7e81d20ecbf9125a3a91e9`） | archived |
| SRC-381 | GUIDANCE | ISD：入籍身份证明、居住证明、保护身份政策与地址变更 | https://www.irishimmigration.ie/changes-to-citizenship-for-people-granted-international-protection/ ；https://www.irishimmigration.ie/wp-content/uploads/citizenship/residency-affidavit-proof-form-citizenship-0092026.pdf ；https://www.irishimmigration.ie/how-to-become-a-citizen/become-an-irish-citizen-by-naturalisation/proofs-of-identity-and-residence/ ；https://www.irishimmigration.ie/how-to-become-a-citizen/change-of-address/ | 见原文 | 2026-11-23；2026-12-22 加地址变更页，撤下旧入籍页 | `policy-sources/2026-11-22-ie-isd-ip-citizenship-5-years.html`（sha256 `c51b7e529b04961c3b4c923c362ff07e5e7a0444cbedc5928b8ef9678a4b427a`）；`policy-sources/2026-11-23-ie-citizen-affidavit.pdf`（sha256 `2d249b01fc6aa2e07cc61997e6d5767becb5167f20f9e1a074fdb915696a21a0`）；`policy-sources/2026-11-23-ie-citizen-proofs.html`（sha256 `f623712d60fa365c039a4994dcac6b6f4ba8aec6f8770542c4dfb0ffd8a262fa`）；`policy-sources/2026-12-22-ie-citizen-change-of-address.html`（sha256 `d37f561bc2ea24ce175fcf56a170c985a7ae59dd855bcbf0bc8e230bbff61bfe`） | archived |
| SRC-382 | GUIDANCE | ISD：入籍申请人的 Garda e-vetting 指南 | https://www.irishimmigration.ie/how-to-become-a-citizen/become-an-irish-citizen-by-naturalisation/citizenship-applicants-guide-to-an-garda-siochana-national-vetting-bureau-e-vetting/ | 见原文 | 2026-11-23 | `policy-sources/2026-11-23-ie-vetting.html`（sha256 `6216a9f503e164d7a76ae22d66674d074695c0daf00bf391fa35aa37fe37541d`） | archived |
| SRC-383 | LAW | Immigration Act 2004 编纂版及 S.I. 421/2025 登记收费 | https://revisedacts.lawreform.ie/eli/2004/act/1/revised/en/html ；https://www.irishstatutebook.ie/eli/2025/si/421/made/en/print | 见原文 | 2026-11-23；部分快照 2026-12-01 | `policy-sources/2026-12-01-ie-immigration-act.html`（sha256 `bb6b362fcadbd508cd7742230564dd397fbcd994afbdf2b1812909d4c1689b03`）；`policy-sources/2026-11-23-ie-registration-fees.html`（sha256 `e822c34fcfc176407721a62b38f3af297867e9814f46d0deadff63f0d8bf8986`） | archived |
| SRC-384 | GUIDANCE | ISD：首次登记、续期与登记常见问题 | https://www.irishimmigration.ie/registering-your-immigration-permission/frequently-asked-questions-for-registration/ ；https://www.irishimmigration.ie/registering-your-immigration-permission/how-to-register-your-immigration-permission-for-the-first-time/required-documents/ ；https://www.irishimmigration.ie/registering-your-immigration-permission/how-to-renew-your-current-permission/renewing-your-registration-permission-if-you-live-in-the-republic-of-ireland/ | 见原文 | 2026-11-23；2026-12-11 刷新首次登记、续期页 | `policy-sources/2026-11-23-ie-registration-faq.html`（sha256 `98c21aa574c8cc38fd05221b13711f3902af42ee8508a987a2fcd413c8533ac4`）；`policy-sources/2026-12-11-ie-registration-first.html`（sha256 `8939aea1aac41bd30b819deab4fea19dab576ba659adfb8bc20b04b5ece40617`）；`policy-sources/2026-12-11-ie-registration-renew.html`（sha256 `13f33073bbb6e833f4b38e98bc5f5016c5ebc67bf36c0043603d11f844a4d332`） | archived |
| SRC-385 | GUIDANCE | ISD：非 EEA 家庭团聚政策修订说明与版本档案 | https://www.irishimmigration.ie/amendments-to-policy-on-non-eea-family-reunification/ ；https://www.irishimmigration.ie/coming-to-join-family-in-ireland/policy-document-archive/ | 见原文 | 2026-11-23 | `policy-sources/2026-11-23-ie-family-amendments.html`（sha256 `f1b587c1d93aa9b2ffbe422b138f167fbe5106dff63230cf2e86534c462a321f`）；`policy-sources/2026-11-23-ie-family-archive.html`（sha256 `9a486555b7502233a0ffb19f0d89ca26a4b2befcbddf0538e4070477ad84186f`） | archived |
| SRC-386 | GUIDANCE | ISD：家庭团聚收入门槛 | https://www.irishimmigration.ie/coming-to-join-family-in-ireland/financial-thresholds/ | 见原文 | 2026-11-23 | `policy-sources/2026-11-23-ie-family-income.html`（sha256 `a38ceb2fe1cec26fa6c107861ed438d9ed3146ec0992c2e33589e35c31673eda`） | archived |
| SRC-387 | POLICY | 非 EEA 家庭团聚政策 2016、2025 年 11 月、2026 年 6 月版 | https://www.irishimmigration.ie/wp-content/uploads/2021/04/Policy-document-on-Non-EEA-family-reunification.pdf ；https://www.irishimmigration.ie/wp-content/uploads/2026/11/FINAL-PDF-Revised-Family-Reunification-Policy.pdf ；https://www.irishimmigration.ie/wp-content/uploads/2026/06/Family-Reunification-Policy-12-June-2026.pdf | 见原文 | 2026-11-23 | `policy-sources/2026-11-23-ie-family-2016.pdf`（sha256 `e0294f68dbc8f865e5f9ecb202ca7edf811eadd5c9f4b8111330c91d92fa4562`）；`policy-sources/2026-11-23-ie-family-2025.pdf`（sha256 `9a9e80c0b346eb9a476b2dcfa43a5e7403ff83ce6cad11c2db4669a340d9dcb9`）；`policy-sources/2026-11-23-ie-family-2026.pdf`（sha256 `c1a98231465522d7f0bd3c8ad51301f7fb95234a870b83dfe2f2134b6e3be8f8`） | archived |
| SRC-388 | GUIDANCE | ISD：爱尔兰公民配偶及 de facto 伴侣的境内外入口 | https://www.irishimmigration.ie/coming-to-join-family-in-ireland/joining-an-irish-national/de-facto-partner-of-an-irish-national/ ；https://www.irishimmigration.ie/my-situation-has-changed-since-i-arrived-in-ireland/de-facto-partner-of-an-irish-or-non-eea-national/ ；https://www.irishimmigration.ie/my-situation-has-changed-since-i-arrived-in-ireland/spouse-civil-partner-of-irish-national-scheme/ | 见原文 | 2026-11-23 | `policy-sources/2026-11-23-ie-family-de-facto-entry.html`（sha256 `8cf6ded7c0686523dd01731361c5ede0820fb2de5007d9a452b4b9c508d4ec6d`）；`policy-sources/2026-11-23-ie-family-de-facto.html`（sha256 `dc85b5878120391d1874b9f28abe234f0914f2454142e32e37c5c145d8167967`）；`policy-sources/2026-11-23-ie-family-irish-spouse.html`（sha256 `127592c685320e8ec310094c5be19e13103521b850d4ebe151c9256ac42566d0`） | archived |
| SRC-389 | GUIDANCE | ISD：EU Treaty Rights 原则与永久居留证明 | https://www.irishimmigration.ie/coming-to-join-family-in-ireland/joining-an-eea-or-swiss-national/eu-treaty-rights/ | 见原文 | 2026-11-23；2026-12-11 刷新 | `policy-sources/2026-12-11-ie-eu-rights.html`（sha256 `30de1bc55877496ccb34eb71de76ef727efa95696fd365ad34adeb13be5319e2`） | archived |
| SRC-390 | LAW | S.I. 548/2015：European Communities (Free Movement of Persons) Regulations 2015 | https://www.irishstatutebook.ie/eli/isbc/si2015_501-550.html ；https://www.irishstatutebook.ie/eli/2015/si/548/made/en/print | 见原文 | 2026-11-23；部分快照 2026-12-01 | `policy-sources/2026-12-01-ie-eu-548-index.html`（sha256 `51648a59f80bd302223d95776a9911a995776005d6d840a68a8947e35fb6232a`）；`policy-sources/2026-11-23-ie-eu-548.html`（sha256 `e0e93bc022695bb82f88965ca4d6ab797361709e8d650694da2c8da7b3519f7d`） | archived |
| SRC-391 | GUIDANCE | ISD：EUTR2、EUTR3、EUTR5 表格与说明 | https://www.irishimmigration.ie/wp-content/uploads/2026/05/Explanatory-leaflet-for-Form-EUTR2.pdf ；https://www.irishimmigration.ie/wp-content/uploads/2026/05/Form-EUTR2.pdf ；https://www.irishimmigration.ie/wp-content/uploads/2026/09/Explanatory-leaflet-for-Form-EUTR3-updated-August-2026.pdf ；https://www.irishimmigration.ie/wp-content/uploads/2026/05/Explanatory-leaflet-for-Form-EUTR5.pdf | 见原文 | 2026-11-23 | `policy-sources/2026-11-23-ie-eu-eutr2-leaflet.pdf`（sha256 `f14a227584e268a52cd31b0cac50f51d9dcd32ed2ee381b0c9a58c2a6902a46f`）；`policy-sources/2026-11-23-ie-eu-eutr2.pdf`（sha256 `27c3569b021cd79fbbe816e2573d2e2ad29d5c0b696e26f0c44d082acfa6f2f4`）；`policy-sources/2026-11-23-ie-eu-eutr3-2026.pdf`（sha256 `ce0ce03d72664d22aaef5a808af5536dd5c9bb81ba47549921ce8fa7a81dc28d`）；`policy-sources/2026-11-23-ie-eu-eutr5-leaflet.pdf`（sha256 `0046f1751b7027beef0fe4d64d1cd4703446935168243f5344652b79968a52ed`） | archived |
| SRC-392 | LAW | S.I. 728/2020、Withdrawal Agreement 与 ISD Brexit FAQ | https://www.irishstatutebook.ie/eli/2020/si/728/made/en/print ；https://assets.publishing.service.gov.uk/media/5daaab7fed915d42a05eea12/Agreement_on_the_withdrawal_of_the_United_Kingdom_of_Great_Britain_and_Northern_Ireland_from_the_European_Union_and_the_European_Atomic_Energy_Community.pdf ；https://www.irishimmigration.ie/wp-content/uploads/2022/03/Impact-of-Brexit-on-UK-Nationals-in-Ireland-and-their-non-EEA-national-family-members-March-2022.pdf | 见原文 | 2026-11-23 | `policy-sources/2026-11-23-ie-wa-728.html`（sha256 `67d57d373a2dba00a56a7c684a0232d8b6aef976a69a3ab079bf6c847f43ed1a`）；`policy-sources/2026-11-23-ie-wa-agreement.pdf`（sha256 `dc369c02edf9ce570562b69e7b5b2808477e508289e8490b8aefe6a898eee617`）；`policy-sources/2026-11-23-ie-wa-brexit-faq.pdf`（sha256 `887f6fa3964a0fd94d8121b430412db32a5304f3df37da64dce89a66d770b507`） | archived |
| SRC-393 | LAW | Employment Permits Act 2024、S.I. 444/2024、S.I. 643/2025 | https://www.irishstatutebook.ie/eli/2024/act/17/enacted/en/print ；https://www.irishstatutebook.ie/eli/2025/si/643/made/en/pdf ；https://www.irishstatutebook.ie/eli/2024/si/444/made/en/print | 见原文 | 2026-11-23 | `policy-sources/2026-11-23-ie-permit-act.html`（sha256 `9540e0c315289bf21f168ee9db0ec625995d02aebf4263bc4d74220c7921e5f3`）；`policy-sources/2026-11-23-ie-permit-mar-regs.pdf`（sha256 `8544f65f66f0bb066b15380a2447265f977921058f8cf3000d383e03ceb6b6a4`）；`policy-sources/2026-11-23-ie-permit-regs.html`（sha256 `b536344ea3213d34a968eba9e6eddc364089963ed534f705a0c0a0174b13d889`） | archived |
| SRC-394 | GUIDANCE | DETE：CSEP、GEP、ICT 及最低报酬 | https://enterprise.gov.ie/en/what-we-do/workplace-and-skills/employment-permits/permit-types/critical-skills-employment-permit/ ；https://enterprise.gov.ie/en/what-we-do/workplace-and-skills/employment-permits/permit-types/general-employment-permit/ ；https://enterprise.gov.ie/en/what-we-do/workplace-and-skills/employment-permits/permit-types/intra-company-transfer-employment-permit/ ；https://enterprise.gov.ie/en/what-we-do/workplace-and-skills/economic-migration-policy/minimum-annual-remuneration/ | 见原文 | 2026-11-23；MAR 总览 2026-12-22 刷新 | `policy-sources/2026-11-23-ie-permit-csep.html`（sha256 `0e3a14f1a17637aade6a5ad8a8f4a8c9593a8ca48b93fe973216993a82ecd40e`）；`policy-sources/2026-11-23-ie-permit-gep.html`（sha256 `461db66bc33092a0015af6b54c4217c359dbf59d9b003a77e0472f2f325da006`）；`policy-sources/2026-11-23-ie-permit-ict.html`（sha256 `85c8e7b23829b076f22e14ecb89e8ad87a5ae1913dd2e67d8a36ff2739f59279`）；`policy-sources/2026-12-22-ie-permit-mar.html`（sha256 `4a7eb166596ac9beef3c8232dc890f972ab873a30abc90137c0ebb5cbf48fc33`） | archived |
| SRC-395 | GUIDANCE | 欧盟长期居民政策与 EMN 爱尔兰联络点答复 | https://ec.europa.eu/commission/presscorner/api/files/attachment/872342/COM_2022_650_1_EN_ACT_part1_v5.pdf ；https://home-affairs.ec.europa.eu/system/files/2022-06/20221_directive_2003109ec_duration_of_absence_and_loss_of_the_long-term_resident_status%20%281%29.pdf | 见原文 | 2026-11-23 | `policy-sources/2026-11-23-ie-eu-commission-ltr.pdf`（sha256 `906fc8b2e52a852019dc19aea3abb5025f91373b25981f9fc933141c13aac34b`）；`policy-sources/2026-11-23-ie-eu-emn-query-ltr.pdf`（sha256 `54b409829bad44d8af812c899b6e8d2bbd2b3f625094e4bea3bf057e88c04a8c`） | archived |
| SRC-397 | GUIDANCE | DETE：就业许可最新公告 | https://enterprise.gov.ie/en/what-we-do/workplace-and-skills/employment-permits/latest-updates/ | 见原文 | 2026-11-29；2026-12-13 刷新 | `policy-sources/2026-12-13-ie-permit-latest.html`（sha256 `3260bb3f459c46e65bb926973cffeab7a75d0d48b056b25622cdb12351e75682`） | archived |
| SRC-398 | GUIDANCE | ISD：Long Term Residency、申请表与非 EEA 医师说明 | https://www.irishimmigration.ie/my-situation-has-changed-since-i-arrived-in-ireland/long-term-residency/ ；https://www.irishimmigration.ie/wp-content/uploads/2021/05/SHOs-and-registrars-with-5-years-work.pdf ；https://www.irishimmigration.ie/wp-content/uploads/2023/07/Long-Term-Residency-Application-Form.pdf | 见原文 | 2026-11-23 | `policy-sources/2026-11-22-ie-isd-long-term-residency.html`（sha256 `883f996747fe15f42b3f448a3795c7d376d57cc48fed21e7562b65c690b819e5`）；`policy-sources/2026-11-23-ie-ltr-doctors.pdf`（sha256 `e7082294607a2c85a67fbd4a31a0010fc729a10f806f5b5e14382ffe312c843e`）；`policy-sources/2026-11-23-ie-ltr-form.pdf`（sha256 `ce7e176856b6c99534dbacd3c1624c7606a81424ecaa2b9c908c8c857ba16ea2`） | archived |
| SRC-399 | GUIDANCE | ISD：家暴受害者独立居留指引 | https://www.irishimmigration.ie/my-situation-has-changed-since-i-arrived-in-ireland/immigration-guidelines-for-victims-of-domestic-abuse/ ；https://www.irishimmigration.ie/wp-content/uploads/2024/01/Victims-of-Domestic-Abuse-Immigration-Guidelines-Dec-2023.pdf | 见原文 | 2026-11-23 | `policy-sources/2026-11-23-ie-domestic-abuse-canonical.html`（sha256 `3611433ff6ed6e597ad7304747b4fb36469b0f59588e25424fba9fa2dc91c02a`）；`policy-sources/2026-11-23-ie-domestic-abuse.pdf`（sha256 `7f6fd9cd49f27fef5b17f72aa357f321028d0622297d275b9109803c26830f4a`） | archived |
| SRC-400 | GUIDANCE | ISD：Irish Descent / Irish Associations 办理页与评审指引 | https://www.irishimmigration.ie/wp-content/uploads/2025/12/IA-Guidance-footnote-updated-03-12-2025.pdf ；https://www.irishimmigration.ie/how-to-become-a-citizen/applications-based-on-irish-descent-or-irish-associations/ ；https://www.irishimmigration.ie/apply-for-irish-citizenship-by-irish-descent-or-irish-associations/ | 见原文 | 2026-11-23 | `policy-sources/2026-11-23-ie-irish-assoc-dec-2025.pdf`（sha256 `b84bc516ed3370431b5fac2bb0e6190b84604e4d91484ea67e84d1a568524347`）；`policy-sources/2026-11-23-ie-irish-assoc-legacy.html`（sha256 `9da66ba31d0e69ef73e6a03e2426f2c43d927854c1d9c6c1188d32cb4f1a63ce`）；`policy-sources/2026-11-23-ie-irish-associations.html`（sha256 `9cde265c7a5766b312526f485f6abf36089876738ba659abfaa683cdab6b34fb`） | archived |
| SRC-401 | LAW | Age of Majority Act 1985 | https://www.irishstatutebook.ie/eli/1985/act/2/enacted/en/print | 见原文 | 2026-11-23 | `policy-sources/2026-11-23-ie-age-majority.html`（sha256 `6025cb540b66919eb88d345c195cf364dbb2a7ab6a174ed9f6ba76c67bb7b9ce`） | archived |
| SRC-402 | LAW | Housing Act 1966 编纂版与原始条文 | https://revisedacts.lawreform.ie/eli/1966/act/21/revised/en/html ；https://www.irishstatutebook.ie/eli/1966/act/21/section/63/enacted/en/html | 见原文 | 2026-11-23；部分快照 2026-12-01 | `policy-sources/2026-12-01-ie-housing-revised.html`（sha256 `acfabdfe91c9f72e5528f0314e33a5246a6376de27650230b86fc64cbc3ba21f`）；`policy-sources/2026-11-23-ie-housing-s63.html`（sha256 `d5eabb001d7d1661ff74620d92b91499c813e60cf0e56498137cc040dc8ce4de`） | archived |
| SRC-404 | POLICY | DETE：Employment Permits Minimum Annual Remuneration Roadmap | https://enterprise.gov.ie/en/publications/publication-files/employment-permits-minimum-annual-remuneration-outcome-of-the-roadmap-review-2025.pdf | 见原文 | 2026-11-23 | `policy-sources/2026-11-23-ie-permit-roadmap.pdf`（sha256 `573817d6079e60fee2824072406db4e94d0cbe07442fd49dfbc30e92e4c3ff5e`） | archived |
| SRC-405 | GUIDANCE | ISD：未成年人登记 | https://www.irishimmigration.ie/registering-your-immigration-permission/how-to-register-your-immigration-permission-for-the-first-time/registration-requirements-for-minors/ | 见原文 | 2026-11-23 | `policy-sources/2026-11-23-ie-minor-registration.html`（sha256 `87aac14beccd3302edcc856d8b1b87a95e7bc1ac81fb805f276e7658e9e38cf0`） | archived |
| SRC-406 | GUIDANCE | 爱尔兰驻伦敦大使馆：Latest visa updates（Visa fees、Visa fee exemptions） | https://www.ireland.ie/en/greatbritain/london/services/visas/latest-visa-updates/ | 2026-12-15 | 2026-12-22 | `policy-sources/2026-12-15-ie-embassy-london-visa-updates.html`（sha256 `b27b1336e57c63113cbd08f11782bc01cb87dba575342e3a8e7dbbda8f794fb7`） | archived |
| SRC-407 | LAW | eISB 就业许可法与条例索引 | https://www.irishstatutebook.ie/eli/isbc/2024_17.html ；https://www.irishstatutebook.ie/eli/isbc/si2024_401-450.html | 见原文 | 2026-12-01；2026-12-21 刷新法索引 | `policy-sources/2026-12-14-ie-permit-act-index.html`（sha256 `83cd3ed9bb67b116e0c815b2bbdd79226850bf9e6b74305d1d7136b494baeaf1`）；`policy-sources/2026-12-01-ie-permit-regs-index.html`（sha256 `03221215696fa744ac886bb72c9906ac9d2d797305912fbbb6af92b884ae38a8`） | archived |
| SRC-408 | LAW | International Protection Act 2026 | https://www.irishstatutebook.ie/eli/2026/act/9/enacted/en/print.html | 见原文 | 2026-11-23 | `policy-sources/2026-11-23-ie-ip-act-2026.html`（sha256 `82a1d50c8daf56e20a6a5baeaadf917468a6caa702eb0c1bbb02ee0950734e97`） | archived |
| SRC-409 | GUIDANCE | ISD：Family Dependents 与 Join non-EEA Family Member | https://www.irishimmigration.ie/my-situation-has-changed-since-i-arrived-in-ireland/family-dependents/ ；https://www.irishimmigration.ie/coming-to-join-family-in-ireland/joining-a-non-eea-non-swiss-national/join-non-eea-family-member/ | 见原文 | 2026-11-23 | `policy-sources/2026-11-23-ie-family-dependants.html`（sha256 `0475e24f8fd9522b43cc3179f4118a38a16a616cf0a63a6cd6359ac373fc81bc`）；`policy-sources/2026-11-23-ie-family-non-eea-entry.html`（sha256 `612f3514ccecca582be08970de264da7f2e2d121d5b40a9d4109abf91bf7b6a6`） | archived |
| SRC-470 | LAW | 葡萄牙 · Regulamento da Nacionalidade Portuguesa（DL 26/2022 重刊） | https://files.diariodarepublica.pt/1s/2022/03/05500/0000200059.pdf | 2022-03-18 | 2026-11-23 | `policy-sources/2022-03-18-pt-dl-26-2022.pdf`（sha256 `8dd5480d6cc38cf67d2f2058b921de0c0482f5b2cef0ec5451a45af53d7f8115`） | archived |
| SRC-471 | LAW | 葡萄牙 · DR 1/2024，外国人法实施条例修订 | https://files.diariodarepublica.pt/1s/2024/01/01200/0000600050.pdf | 2024-01-17 | 2026-11-23 | `policy-sources/2024-01-17-pt-dr-1-2024.pdf`（sha256 `b94db50993f10b2d2d6fdbe67e3e9ae9812c58be2e4c215dbe028627439ca846`） | archived |
| SRC-472 | LAW | 葡萄牙 · DR 4/2022 与 DR 9/2018，外国人法实施条例 | https://files.diariodarepublica.pt/1s/2022/09/19000/0002800097.pdf ；https://files.diariodarepublica.pt/1s/2018/09/17500/0471804757.pdf | 2022-09-30；2018-09-11 | 2026-11-23 | `policy-sources/2022-09-30-pt-dr-4-2022.pdf`（sha256 `82bc888263b162fbc4c96549a5725eaba5a84bbaaf6398918708ae9123777118`）；`policy-sources/2018-09-11-pt-dr-9-2018.pdf`（sha256 `87218db7207ff00347c22b4db3fca0a8ef03b0531df00fcbf54e2fd0f622dbb2`） | archived |
| SRC-473 | LAW | 葡萄牙 · Portaria 1563/2007，居留生计标准 | https://files.diariodarepublica.pt/gratuitos/1s/2007/12/23800.pdf | 2007-12-11 | 2026-11-23 | `policy-sources/2007-12-11-pt-portaria-1563-2007.pdf`（sha256 `551884e7cce2b2b75ea5192eb46e6e715286fbcb7b913e76a10b8e4d4559f17b`） | archived |
| SRC-474 | LAW | 葡萄牙 · 本土与自治区最低工资参考及普通雇员社保份额 | https://files.diariodarepublica.pt/1s/2025/12/24900/0001400016.pdf ；https://files.diariodarepublica.pt/1s/2026/02/02300/0001400015.pdf ；https://files.diariodarepublica.pt/gratuitos/1s/2026/07/14600.pdf ；https://files.diariodarepublica.pt/gratuitos/1s/2009/09/18000.pdf | 2025-12-29；2026-02-03；2026-07-30；2009-09-16 | 2026-11-23 | `policy-sources/2025-12-29-pt-dl-139-2025.pdf`（sha256 `e9e6da9ad45ffb70cb0a19a755fd31e4da9934174a3885edaacf7523c842c64f`）；`policy-sources/2026-02-03-pt-dlr-madeira-1-2026.pdf`（sha256 `0ddf54d909d290b94defc993f5d0f2d74701d10d39488065ad22ff2bed9fe805`）；`policy-sources/2026-07-30-pt-resolucao-madeira-26-2026.pdf`（sha256 `d4d259cc976d570d14f7ce93db69046cca8c295023de2741ff32d8e7695052cb`）；`policy-sources/2009-09-16-pt-lei-110-2009.pdf`（sha256 `3af99421b96092a6803922106324d4cbabb3762c510b5ff4293196984493d991`） | archived |
| SRC-475 | GUIDANCE | 葡萄牙 · AIMA 生计资源与证据说明 | https://aima.gov.pt/pt/temas-transversais/meios-de-subsistencia | 网页见抓取日 | 2026-11-23 | `policy-sources/2026-11-23-pt-aima-meios.html`（sha256 `ebf83ea468a2761988b3071b55a2bdf4e6953315ad7d4d376bc5be9ad6609deb`） | archived；dynamic（服务器不发送中间证书，脚本无法校验 TLS，需在浏览器中核对） |
| SRC-476 | GUIDANCE | 葡萄牙 · AIMA 2026 年收费表与生效公告 | https://aima.gov.pt/media/pages/documents/dc677d0005-1772305205/tabela-de-taxas-e-demais-encargos-a-cobrar-pelos-procedimentos-administrativos.pdf ；https://aima.gov.pt/pt/noticias/atualizacao-da-tabela-de-taxas | 2026-03-01；网页见抓取日 | 2026-11-23 | `policy-sources/2026-03-01-pt-aima-tabela-taxas.pdf`（sha256 `ed59e0ad90923f0a6a1cf68e5352b0195047b17fcf441dfb7834dbf150362fb3`）；`policy-sources/2026-02-28-pt-aima-atualizacao-taxas.html`（sha256 `922fe5e18d5926313cd262c788529011a9b8f75c45b7adc955cfabb13a162fe6`） | archived；dynamic（服务器不发送中间证书，脚本无法校验 TLS，需在浏览器中核对） |
| SRC-477 | LAW | 葡萄牙 · Portaria 307/2023，AIMA 收费及年度调整 | https://aima.gov.pt/media/pages/documents/fa233e86c7-1750429842/portaria-307.pdf | 2023-10-13 | 2026-11-23 | `policy-sources/2023-10-13-pt-portaria-307-2023.pdf`（sha256 `c2b0dcb6ca35655aae1a4a79ae60ea584cc8e8c494c23f6886691eae0b0753c0`） | archived；dynamic（服务器不发送中间证书，脚本无法校验 TLS，需在浏览器中核对） |
| SRC-478 | LAW | 葡萄牙 · Lei 37/2006，自由流动居留权 | https://files.diariodarepublica.pt/1s/2006/08/15300/57175724.pdf | 2006-08-09 | 2026-11-23 | `policy-sources/2006-08-09-pt-lei-37-2006.pdf`（sha256 `e327ca4c5974dbb5151a4af4b51ac760fa2bc948be65f03eed6f5c845b79884d`） | archived |
| SRC-479 | LAW | 葡萄牙 · Portaria 13/2024、勘误、原费表及前次修订，自由流动收费 | https://files.diariodarepublica.pt/1s/2024/01/01500/0001300017.pdf ；https://files.diariodarepublica.pt/1s/2024/01/02200/0001000010.pdf ；https://files.diariodarepublica.pt/gratuitos/1s/2017/05/09600.pdf ；https://files.diariodarepublica.pt/gratuitos/1s/2010/12/25302.pdf | 2024-01-22；2024-01-31；2017-05-18；2010-12-31 | 2026-11-23 | `policy-sources/2024-01-22-pt-portaria-13-2024.pdf`（sha256 `1210fb420d1af28d150ad272543f613d3b7d11dcf4f5fa732fc5bdda4ba1078a`）；`policy-sources/2024-01-31-pt-portaria-32-2024.pdf`（sha256 `1c84a24a32036bd38d8bb67029c9cc364acf557bdf198eb3ffcd6d7e1ff2340a`）；`policy-sources/2017-05-18-pt-portaria-164-2017.pdf`（sha256 `ab6e4dd4e6a00b090bad41f029c23c03616ddb0814b435ffecb57e47dcc19700`）；`policy-sources/2010-12-31-pt-portaria-1334-d-2010.pdf`（sha256 `2a6dcfca2d39eac571edd223c56e31d40140f786e8077ebe9a03625b66e6728d`） | archived |
| SRC-480 | LAW | 葡萄牙 · PLA 与旧制语言证明法规 | https://files.diariodarepublica.pt/gratuitos/1s/2020/08/15100.pdf ；https://files.diariodarepublica.pt/1s/2022/07/14000/0000200004.pdf ；https://files.diariodarepublica.pt/1s/2014/09/17500/0488804889.pdf | 2020-08-05；2022-07-21；2014-09-11 | 2026-11-23 | `policy-sources/2020-08-05-pt-portaria-183-2020.pdf`（sha256 `383c32370d3c573ae06c0cf958aa0bdf5802212c66d27b1b50f0252bc04b3b4d`）；`policy-sources/2022-07-21-pt-portaria-184-2022.pdf`（sha256 `7568e9696daeb9c9b322d6b2b0f27898f3c2275122a1f0133da60484c8425142`）；`policy-sources/2014-09-11-pt-portaria-176-2014.pdf`（sha256 `3adf947175d09e306dbdd1fb3913a008ebc338920dde685403cfa473a6ee91e7`） | archived |
| SRC-481 | GUIDANCE | 葡萄牙 · AIMA ARI 常见问题 | https://aima.gov.pt/pt/a-aima/perguntas-frequentes-faqs/autorizacao-de-residencia-para-investimento-ari | 网页见抓取日 | 2026-11-23 | `policy-sources/2026-11-23-pt-aima-ari-faq.html`（sha256 `24f4be9067da60c223999fc1e25d2ea41195dc690fb148be43da9a50dcc4abbd`） | archived；dynamic（服务器不发送中间证书，脚本无法校验 TLS，需在浏览器中核对） |
| SRC-482 | GUIDANCE | 葡萄牙 · 里斯本大学 CAPLE · CIPLE | https://caple.letras.ulisboa.pt/exame/2/ciple | 网页见抓取日 | 2026-11-23；2026-12-21 刷新 | `policy-sources/2026-12-21-pt-caple-ciple.html`（sha256 `f76648bb6a04f2a4c8a1bb408a65777aa0eb9b0f44e19494e8da2190068f57c3`） | archived |
| SRC-483 | GUIDANCE | 葡萄牙 · 司法部 · 婚姻与事实伴侣声明取得国籍旧指南 | https://justica.gov.pt/Como-obter-nacionalidade-portuguesa/E-casado-ou-vive-em-uniao-de-facto-com-um-portugues-ha-mais-de-3-anos | 网页见抓取日 | 2026-11-23 | `policy-sources/2026-11-23-pt-justica-casamento.html`（sha256 `34bbec87ad30780e05e610a5894a1d7d6db21f9619428dad282e098363e4617c`） | archived；dynamic（司法部网站的防火墙拒绝脚本访问，返回 HTTP 517；任务 281 起网站改引法规，不再引用这一页，不用再核对） |
| SRC-484 | GUIDANCE | 葡萄牙 · AIMA 自由流动永久证书、家属卡与线上入口 | https://aima.gov.pt/pt/nacionais-ue-e-familiares/nacionais-ue/certificado-de-residencia-permanente-para-nacionais-ue ；https://aima.gov.pt/pt/nacionais-ue-e-familiares/familiares-de-nacionais-ue/cartao-de-residencia-permanente-para-familiares-de-nacionais-da-ue ；https://aima.gov.pt/pt/noticias/portal-de-renovacoes-atualizado-para-nacionais-da-uniao-europeia-ue-e-familiares | 网页见抓取日 | 2026-11-23 | `policy-sources/2026-11-23-pt-aima-ue-certificado.html`（sha256 `c8c81a409b859c565d828049cc70456ea5eeeeb71999536be7987393eaef0928`）；`policy-sources/2026-11-23-pt-aima-ue-cartao.html`（sha256 `0832ab12e60559bd2e7c5febfb4fdc393eaa1347ef506372553c4402db459d28`）；`policy-sources/2026-11-23-pt-aima-ue-portal.html`（sha256 `31aae90a55c114d19fe15eff2595de226bba08cdac78f49308151bc28554c9fb`） | archived；dynamic（服务器不发送中间证书，脚本无法校验 TLS，需在浏览器中核对） |
| SRC-485 | LAW | 葡萄牙 · DL 41/2023，AIMA 职权移转 | https://files.diariodarepublica.pt/gratuitos/1s/2023/06/10700.pdf | 2023-06-02 | 2026-11-23 | `policy-sources/2023-06-02-pt-dl-41-2023.pdf`（sha256 `0ab6a0be57b5aba56c9af835e9c96bbb2da481524abacef2dfcd414492001c34`） | archived |
| SRC-486 | LAW | 葡萄牙 · DL 37-A/2024，废止部分无居留签证手续 | https://files.diariodarepublica.pt/1s/2024/06/10601/0000200003.pdf | 2024-06-03 | 2026-11-23 | `policy-sources/2024-06-03-pt-dl-37-a-2024.pdf`（sha256 `334a3bb9095248170af42a89e24b7cfa96ac0aed054d866edeb411e5c7fd80cb`） | archived |
| SRC-487 | LAW | 葡萄牙 · Lei 39/2025 与 DL 496/1977，婚龄改革及民法成年 | https://files.diariodarepublica.pt/1s/2025/04/06400/0000300012.pdf ；https://files.diariodarepublica.pt/1s/1977/11/27301/00010050.pdf | 2025-04-01；1977-11-25 | 2026-11-23 | `policy-sources/2025-04-01-pt-lei-39-2025.pdf`（sha256 `1fa52a537f7a9546b37a1d25d668a77b05811fd86967e9176d997bafa2dba429`）；`policy-sources/1977-11-25-pt-dl-496-1977.pdf`（sha256 `1beec94d6c2893387a2b4fc6214aeff6f3d408e802e8946b364792f58b758441`） | archived |
| SRC-488 | LAW | 葡萄牙 · DL 209/2012，国籍程序费用 | https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/legislacao/diplomas_legislativos/Documents/Decreto_Lei_209_2012.pdf | 2012-09-19 | 2026-11-23 | `policy-sources/2012-09-19-pt-dl-209-2012.pdf`（sha256 `5ad83eddc1434ee2daa1b41514e02ae590463c46140c667809e18fc5cb892fe7`） | archived |
| SRC-489 | LAW | 葡萄牙 · Despacho 12941/2014，旧 PaN 测试费 | https://files.diariodarepublica.pt/2s/2014/10/205000000/2681226813.pdf | 2014-10-23 | 2026-11-23 | `policy-sources/2014-10-23-pt-despacho-12941-2014.pdf`（sha256 `81f88a0eba86d95466f8458f5c3c70caf6d9af5cc4d603598e24164eed854f63`） | archived |
| SRC-490 | LAW | 葡萄牙 · Portaria 208/2017，投资低密度地区 | https://files.diariodarepublica.pt/1s/2017/07/13400/0373103734.pdf | 2017-07-13 | 2026-11-23 | `policy-sources/2017-07-13-pt-portaria-208-2017.pdf`（sha256 `198e8b1b26f3d543baca4379d8d9e0503ea8cea23ca0c2fa7c0e75890be867ce`） | archived |
| SRC-491 | LAW | 葡萄牙 · Lei 53/2023，通用拒绝与 EU Blue Card | https://files.diariodarepublica.pt/1s/2023/08/16900/0000700024.pdf | 2023-08-31 | 2026-11-23 | `policy-sources/2023-08-31-pt-lei-53-2023.pdf`（sha256 `ccecec4830450cfa9ce34909aa4a5836df78cffd2368162f18d1b47a99bc318b`） | archived |
| SRC-492 | LAW | 葡萄牙 · Lei 69/2026，总体规划 | https://files.diariodarepublica.pt/1s/2026/11/22400/0000200050.pdf | 2026-11-18 | 2026-11-23 | `policy-sources/2026-11-18-pt-lei-69-2026.pdf`（sha256 `50c387cb53ba61c4d263bafc9a9c6c0b45d79f23eb97a4c630953d42984801f9`） | archived |
| SRC-493 | LAW | 欧盟法院 · Ogieriakhi，C-244/13，第三国配偶的永久居留权 | https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX:62013CJ0244 | 2014-07-10 | 2026-11-24 | `policy-sources/2014-07-10-pt-cjeu-c-244-13.pdf`（sha256 `5d818b90c74050a290d259aca87b753900b8b66a7719aacc9be8ad28adae14cd`） | archived；dynamic（AWS WAF 对脚本请求返回 202 质询，需在浏览器中核对） |
| SRC-494 | GUIDANCE | 欧委会 · C/2023/1392，欧盟公民及其家属自由流动指引 | https://eur-lex.europa.eu/eli/C/2023/1392/oj/eng | 2023-12-22 | 2026-11-24 | `policy-sources/2023-12-22-pt-eu-free-movement-guidance.pdf`（sha256 `fc3c76bbfc117d29c6f8f6061d3c51a181b759b2ce7eeb366ff55cce37390430`） | archived；dynamic（AWS WAF 对脚本请求返回 202 质询，需在浏览器中核对） |
| SRC-495 | LAW | 欧盟法院 · AT v Pensionsversicherungsanstalt，C-32/19，退休工作者提前取得永久权 | https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX:62019CJ0032 | 2020-01-22 | 2026-11-24 | `policy-sources/2020-01-22-pt-cjeu-c-32-19.pdf`（sha256 `7522f78f46fb90b96b478e62c06984a75e48a9b2df7115dece6c49a62d5525ba`） | archived；dynamic（AWS WAF 对脚本请求返回 202 质询，需在浏览器中核对） |
| SRC-500 | LAW | 马来西亚 · 联邦宪法马来文译本（2020 年重印本，Part III 与附表一、二） | https://www.moha.gov.my/utama/images/akta-pekeliling-garispanduan/bhg-pendaftaran-negara-pertubuhan/akta/0.0_Perlembagaan-Persekutuan-Cetakan-Semula-2020-1.pdf | 2020-10-15 | 2026-11-24 | `policy-sources/2020-10-15-my-moha-federal-constitution-bm-reprint2020.pdf`（sha256 `5f371ab796314cb4e0907de7dbb60e7b6bf52f38273c7506d84adefcdb85cf6f`） | archived；dynamic（服务器不发送中间证书，脚本无法校验 TLS，需在浏览器中核对） |
| SRC-501 | LAW | 马来西亚 · Constitution (Amendment) Act 2025 [Act A1752] | https://lom.agc.gov.my/ilims/upload/portal/akta/outputaktap/2759695_BI/A1752%20Constitution%20(Amendment)%20Act%202025.pdf | 2025-03-20 | 2026-11-24 | `policy-sources/2025-03-20-my-lom-act-a1752-constitution-amendment-2025.pdf`（sha256 `381f0f0ca30d74c2502e9d4c68449c3a4c76bf785b11134cdbee6b90370fe104`） | archived |
| SRC-502 | LAW | 马来西亚 · LOM 联邦宪法页面与修订表（A1752 生效状态） | https://lom.agc.gov.my/federal-constitution.php?language=BI ；https://lom.agc.gov.my/json-amendment-fc-2024.php | 网页见抓取日 | 2026-11-29；部分快照 2026-12-01 | `policy-sources/2026-12-01-my-lom-federal-constitution-page.html`（sha256 `71231aad8cf918da40e26c41a0a37897f5c6ce9b57f7fc9675b640d9ec5b6c2c`）；`policy-sources/2026-11-29-my-lom-fc-amendment-list-encrypted.json`（sha256 `782d4f72d2bd3395028c1ba20b65ce4bd78eb58ba3df112013e04e821175fdf6`） | archived；dynamic（`policy-sources/2026-11-29-my-lom-fc-amendment-list-encrypted.json`：快照为 POST 请求的加密响应，每次加密结果不同） |
| SRC-503 | LAW | 马来西亚 · Immigration Act 1959/63 [Act 155]（2006 年重印本） | https://lom.agc.gov.my/ilims/upload/portal/akta/LOM/EN/Act%20155.pdf | 2006-01-01 | 2026-11-24 | `policy-sources/2006-01-01-my-lom-immigration-act-155-reprint2006.pdf`（sha256 `aecca0465d43cfd7c2f9a9a77319336d90c1af17ae5885de9aff52c38bfc6ea2`） | archived |
| SRC-504 | LAW | 马来西亚 · Immigration (Amendment) Regulations 2022 [P.U. (A) 56/2022]，MM2H 准证收费 | https://lom.agc.gov.my/ilims/upload/portal/akta/outputp/1725704/PUA56.pdf | 2022-03-15 | 2026-11-24 | `policy-sources/2022-03-15-my-lom-pua56-2022-immigration-amendment-regs.pdf`（sha256 `a8477cb0307e8d9ddb3790a4ec905c35c07db6b96113398f66f0a481e792d4f8`） | archived |
| SRC-505 | GUIDANCE | 马来西亚 · 移民局《Buku Garis Panduan Permohonan Permit Masuk》第 3 版（Google Drive 托管，移民局页面链接） | https://drive.google.com/uc?export=download&id=1gAWRFlcz4HoZzOMDFaQHPftgx7rVjoSQ | 2025-09（封面）；附录 2025-10 | 2026-11-24 | `policy-sources/2026-11-05-my-imi-entry-permit-guideline-ebook.pdf`（sha256 `df199f159b62b26dcacdafbf02591651a162c128f2f036236f12f759ec604efb`） | archived |
| SRC-506 | GUIDANCE | 马来西亚 · 移民局《Garis Panduan Permohonan Permit Masuk Kategori REP》 | https://www.imi.gov.my/wp-content/uploads/2026/11/GARIS-PANDUAN-REP.pdf | 2026-10-01 | 2026-11-24 | `policy-sources/2026-10-01-my-imi-rep-entry-permit-guideline.pdf`（sha256 `b7a53b24cec31629e22f9145d108b940725874838918c2af15de56e8cf578c08`） | archived |
| SRC-507 | GUIDANCE | 马来西亚 · 移民局 Entry Permit / Permit Masuk 页（英文、马来文） | https://www.imi.gov.my/index.php/en/main-services/permit/ ；https://www.imi.gov.my/index.php/perkhidmatan-utama/permit-masuk/ | 网页见抓取日 | 2026-11-24；部分快照 2026-12-01 | `policy-sources/2026-11-24-my-imi-entry-permit-en.html`（sha256 `938adc9d8673d7cf3e670da6c366e80f98873751ce34bf9510561f7216cefe55`）；`policy-sources/2026-12-01-my-imi-permit-masuk-ms.html`（sha256 `a8cdf54c0e6e97f3cb6a27d41b5a72f3813c4e26371eb73675409abc69ecb566`） | archived |
| SRC-508 | GUIDANCE | 马来西亚 · 移民局 Residence Pass 页 | https://www.imi.gov.my/index.php/en/main-services/pass/residence-pass/ | 网页见抓取日 | 2026-11-24 | `policy-sources/2026-11-24-my-imi-residence-pass-en.html`（sha256 `e09a299fc19b2987c5ca6f1d8ff0eb4c76b4a7313d76a16cd153ee531bdb680c`） | archived |
| SRC-509 | GUIDANCE | 马来西亚 · 移民局 Long-Term Social Visit Pass 页与公民配偶新申请、续签 | https://www.imi.gov.my/index.php/en/main-services/pass/visitor-pass/social-visit-pass/long-term-social-visit-pass/ ；https://www.imi.gov.my/index.php/permohonan-baru-isteri-atau-suami-kepada-warganegara/ ；https://www.imi.gov.my/index.php/en/applications-for-extension-of-visit-for-citizens-spouses/ | 网页见抓取日 | 2026-11-24；部分快照 2026-12-01 | `policy-sources/2026-11-24-my-imi-ltsvp-en.html`（sha256 `691176a08a181c8615acb56c455e2c73641a34ebc526efc4732a2b07bb94c100`）；`policy-sources/2026-12-01-my-imi-spouse-new-application-ms.html`（sha256 `cac1a6199d13c8ceced47bf01582b4839fbefe7c0ea3fe3027b73c412e0a04b2`）；`policy-sources/2026-11-24-my-imi-spouse-extension-en.html`（sha256 `78e7696dccc69e897780de2be827eb05a7b7b3bfec7e0ff6b88021654fcedd9c`） | archived |
| SRC-510 | GUIDANCE | 马来西亚 · 移民局 Security Bond / Bank Guarantee 费率 | https://www.imi.gov.my/index.php/en/main-services/visa/security-bond-bank-guarantee-rates/ | 网页见抓取日 | 2026-11-24 | `policy-sources/2026-11-24-my-imi-security-bond-rates-en.html`（sha256 `e994df4a6b7bb1e16a9615b0cfabfa4d6c9513cbfd88c514866c43147952617f`） | archived |
| SRC-511 | GUIDANCE | 马来西亚 · 内政部 Permit Masuk 上诉所需文件与上诉阶段更换担保人表 | https://www.moha.gov.my/utama/images/akta-pekeliling-garispanduan/bhg-imigresen/borang/SENARAI_DOKUMEN_DIPERLUKAN_BAGI_PERMOHONAN_RAYUAN_PERMIT_MASUK.pdf ；https://www.moha.gov.my/utama/images/akta-pekeliling-garispanduan/bhg-imigresen/borang/BORANG_PERMOHONAN_PERTUKARAN_PENAJA_-_RAYUAN_PERMIT_MASUK.pdf | 2024-11-26；2026-06-10 | 2026-11-24 | `policy-sources/2024-11-26-my-moha-entry-permit-appeal-documents.pdf`（sha256 `9911b369a9107c591ed1edd7d3f40c259faff2a8980e50e0e0aed2a19b21d15e`）；`policy-sources/2026-06-10-my-moha-entry-permit-appeal-sponsor-change.pdf`（sha256 `ee0b49330b3de91ccb115c374c5320bb486d06a3dbb0cc7cb6d1168c95a4758b`） | archived；dynamic（服务器不发送中间证书，脚本无法校验 TLS，需在浏览器中核对） |
| SRC-512 | GUIDANCE | 马来西亚 · 国民登记局（JPN）Art. 19 归化页与清单 | https://www.jpn.gov.my/en/services/citizenship/application-for-citizenship-status-under-article-19-of-the-federal-constitution-aged-21-years-or-above/ ；https://www.jpn.gov.my/wp-content/uploads/2026/05/checklist_perkara19_2025.pdf | 网页见抓取日；清单 2025-01-01 | 2026-11-24；部分快照 2026-11-29 | `policy-sources/2026-11-29-my-jpn-art19-en.html`（sha256 `f703242e1e4f4e2f3adb09c1c56c602b08adfbf8f6af0e815d1c89997aa2e51e`）；`policy-sources/2025-01-01-my-jpn-checklist-art19.pdf`（sha256 `2f478f5c3f07dac0ea0af32b737f174b057fcc360009aacba8065980c14071dc`） | archived |
| SRC-513 | GUIDANCE | 马来西亚 · JPN Art. 15(1) 公民之妻登记页与清单 | https://www.jpn.gov.my/en/services/citizenship/application-for-citizenship-status-under-article-151-of-the-federal-constitution-wife-of-a-citizen/ ；https://www.jpn.gov.my/wp-content/uploads/2026/05/Checklist_Perkara_151.pdf | 网页见抓取日；清单 2019-12-20 | 2026-11-24；部分快照 2026-11-29 | `policy-sources/2026-11-29-my-jpn-art15-1-en.html`（sha256 `4985b4377bedbb976ac467327ade4eeae51b13685721302e2ed20613862d1b68`）；`policy-sources/2019-12-20-my-jpn-checklist-art15-1.pdf`（sha256 `ce9e739d25f9c364f48bcafe55862461f1962d40f51b8baafcb8cd3fe5611246`） | archived |
| SRC-514 | GUIDANCE | 马来西亚 · JPN Art. 15(2)、Art. 15A 子女登记页 | https://www.jpn.gov.my/en/services/citizenship/application-for-citizenship-status-under-article-152-of-the-federal-constitution-child-of-a-citizen-under-the-age-of-21/ ；https://www.jpn.gov.my/perkhidmatan/warganegara/permohonan-taraf-kewarganegaraan-di-bawah-perkara-15a-perlembagaan-persekutuan-pendaftaran-kewarganegaraan-dalam-keadaan-khas/ | 网页见抓取日 | 2026-11-29 | `policy-sources/2026-11-29-my-jpn-art15-2-en.html`（sha256 `29bcdd1a5a47aae693467621f62b3103ee7a6d9b9e607c667f870054570767f6`）；`policy-sources/2026-11-29-my-jpn-art15a-ms.html`（sha256 `a3e9965a804f68a7f4fcddff1ec15d22b9ee04a36e2ae6e1a4f8a3b2ba531578`） | archived |
| SRC-515 | GUIDANCE | 马来西亚 · JPN 公民身份常见问题 | https://www.jpn.gov.my/en/faq/citizenship/ | 网页见抓取日 | 2026-11-29 | `policy-sources/2026-11-29-my-jpn-faq-citizenship-en.html`（sha256 `c56d873e31e6c42b0c27b1b3914d221875733ef12dabd784b218ad5741bdc64e`） | archived |
| SRC-516 | POLICY | 马来西亚 · 执法机构诚信委员会（EAIC）媒体声明，归化足球员公民审批调查 | https://www.eaic.gov.my/phocadownloadpap/KENYATAAN%20MEDIA%20EAIC%20100726.pdf | 2026-07-10 | 2026-11-24 | `policy-sources/2026-07-10-my-eaic-media-statement-naturalisation.pdf`（sha256 `9c3d664750fc3435ed7db24a6180db1f5b04e3a564872f4f0bfe5adce9e34b90`） | archived；dynamic（服务器不发送中间证书，脚本无法校验 TLS，需在浏览器中核对） |
| SRC-517 | GUIDANCE | 马来西亚 · 旅游、艺术与文化部（MOTAC）MM2H 新资格条件（Platinum、Gold、Silver） | https://www.motac.gov.my/wp-content/uploads/2025/12/Syarat-%E2%80%93-Syarat-Kelayakan-Baharu-Penyertaan-Program-MM2H.pdf | 2024-06-14 | 2026-11-24 | `policy-sources/2024-06-14-my-motac-mm2h-new-eligibility-conditions.pdf`（sha256 `c6689cca7c05abde59db89949f49f267ef9584c26d41e2aef9e4a5c4b6863040`） | archived |
| SRC-518 | GUIDANCE | 马来西亚 · MOTAC MM2H 经济特区／金融特区（SEZ/SFZ）特别条件 | https://www.motac.gov.my/wp-content/uploads/2025/12/Syarat-%E2%80%93-Syarat-Khas-Peserta-Program-MM2H-Di-Bawah-Zon-Ekonomi-Khas-Zon-Kewangan-Khas.pdf | 2024-06-15 | 2026-11-24 | `policy-sources/2024-06-15-my-motac-mm2h-sez-sfz-conditions.pdf`（sha256 `dbd9f557d52201f58354b8653716ef0406eb4e5875e36f515a2cadf1c0e6de6c`） | archived |
| SRC-519 | GUIDANCE | 马来西亚 · MOTAC MM2H 申请清单 | https://www.motac.gov.my/wp-content/uploads/2025/12/Senarai-Semak-Permohonan-MM2H.pdf | 2024-01-28 | 2026-11-24 | `policy-sources/2024-01-28-my-motac-mm2h-application-checklist.pdf`（sha256 `8ca4a9af185cf5083aa8c00f49d2d051790d0a42ec21ee03060a620c9aca1033`） | archived |
| SRC-520 | GUIDANCE | 马来西亚 · MOTAC《Guide Malaysia My Second Home》 | https://www.motac.gov.my/wp-content/uploads/2025/12/Guide-Malaysia-My-Second-Home.pdf | 2025-01-13 | 2026-11-24 | `policy-sources/2025-01-13-my-motac-mm2h-guide.pdf`（sha256 `44130b99bd4db1310473983df8f2e87cfa622d1cb48b12f03715d6d8511dedce`） | archived |
| SRC-521 | GUIDANCE | 马来西亚 · MOTAC《Insights on The Categories》 | https://www.motac.gov.my/wp-content/uploads/2025/12/Insights-on-The-Categories.pdf | 2025-01-15 | 2026-11-24 | `policy-sources/2025-01-15-my-motac-mm2h-category-insights.pdf`（sha256 `a52e0cdce327db09f49c5db69b100f62a819de94fe29561ecb5ad9694db4f604`） | archived |
| SRC-522 | GUIDANCE | 马来西亚 · MOTAC MM2H 最新公告（购房、Forest City、定存提取、PDRM 面谈） | https://www.motac.gov.my/wp-content/uploads/2025/12/Pengumuman-Terkini-Program-MM2H.pdf | 2025-05-28 | 2026-11-24 | `policy-sources/2025-05-28-my-motac-mm2h-announcement.pdf`（sha256 `a01c100c0bcf52bcc510b33ffe7ba89ac944297f94533e28665d396544f851a4`） | archived |
| SRC-523 | GUIDANCE | 马来西亚 · MOTAC MM2H 信息管理系统公告 | https://www.motac.gov.my/wp-content/uploads/2025/12/Pengumuman-Terkini-Sistem-MM2H.pdf | 2025-08-01 | 2026-11-24 | `policy-sources/2025-08-01-my-motac-mm2h-system-announcement.pdf`（sha256 `6f0903d5361c16d8d8d7c6467706a892f612e8830f8e1046410133cc7eb8be69`） | archived |
| SRC-524 | GUIDANCE | 马来西亚 · MM2H 官网类别总表与申请规定 | https://www.mm2h.gov.my/category/overview ；https://www.mm2h.gov.my/apply/guidelines | 网页见抓取日（站点标 Last Update 2026-02-10） | 2026-11-24 | `policy-sources/2026-11-24-my-mm2h-category-overview.html`（sha256 `604bf92f1154cf0c663819aac6a4dac3b847b6f09ab25a5901d1b4cec3a29470`）；`policy-sources/2026-11-24-my-mm2h-guidelines.html`（sha256 `cebc5338e6421b79e105acf31a747fbffce8f9cdbe13aa31dc37ab0461bf2d4a`） | archived |
| SRC-525 | GUIDANCE | 马来西亚 · TalentCorp Residence Pass-Talent（RP-T）页 | https://www.talentcorp.com.my/our-initiatives/for-professionals/rpt/ | 网页见抓取日 | 2026-11-24 | `policy-sources/2026-11-24-my-talentcorp-rpt.html`（sha256 `ccdb1b74b0ad15c3cbfc4be661ed041f92afa16d738cbf69dbe77f9809cf898f`） | archived |
| SRC-526 | GUIDANCE | 马来西亚 · TalentCorp Returning Expert Programme（REP）页 | https://www.talentcorp.com.my/our-initiatives/for-professionals/rep/ | 网页见抓取日 | 2026-11-24 | `policy-sources/2026-11-24-my-talentcorp-rep.html`（sha256 `a8e236861efa70c1676e5dc2579cdb34a5c7d385e6a0da1aef0d615be7fa70fa`） | archived |
| SRC-527 | GUIDANCE | 马来西亚 · 移民局外籍服务司（ESD）《Revised Expatriate Salary Booklet》 | https://esd.imi.gov.my/portal/pdf/Revised_Expatriate_Salary_Policy.pdf | 2026-06-01 生效；PDF 2026-08-07 | 2026-11-24 | `policy-sources/2026-08-07-my-esd-revised-expatriate-salary-policy.pdf`（sha256 `19e813ad52c807f7fc0cdfc152732a1197033aaea19c095d625b1c9b882303e6`） | archived |
| SRC-528 | GUIDANCE | 马来西亚 · MDEC DE Rantau Nomad Pass FAQ（第 11 版、第 10 版） | https://mdec.my/api/media/file/DE-Rantau_Pass_FAQ_Version-11_%2029102026.pdf ；https://www.mdec.my/api/media/file/DE-Rantau_Pass_FAQ_v10.pdf | 2026-11-01；2026-08-28 | 2026-11-24 | `policy-sources/2026-11-01-my-mdec-derantau-faq-v11.pdf`（sha256 `df83e358482888c8edd42e30c7cd29dca6cdec9bc34bf3d79615b85cfe6c282d`）；`policy-sources/2026-08-28-my-mdec-derantau-faq-v10.pdf`（sha256 `b6b731ddb2d755f3a959667f7427a7e6f9df7fe3437656c22fc9d894c0a7b473`） | archived |
| SRC-540 | GUIDANCE | 马来西亚 · 移民局外籍服务司（ESD）《Revised Expatriate Salary Policy》常见问题；ESD 网站所载内政部问答《FAQ: Revised Employment Pass Salary Policy Effective 1 June 2026》（6 页） | https://esd.imi.gov.my/portal/pdf/Revised_Expatriate_Salary_Policy_FAQ.pdf ；https://esd.imi.gov.my/portal/pdf/EN%20FAQ%20-%20NEW%20EXPATRIATE%20EMPLOYMENT%20POLICY%20%28EFFECTIVE%201%20JUNE%202026%29.pdf | PDF 2026-02-13；PDF 2026-01-16 | 2026-11-29；2026-12-22 | `policy-sources/2026-02-13-my-esd-revised-expatriate-salary-policy-faq.pdf`（sha256 `149317412a05ad58df3c084f79bdd0c4b21611c742d60680b3b94f3bb3db104f`）；`policy-sources/2026-01-16-my-moha-revised-ep-policy-faq.pdf`（sha256 `7583e4898af45a9bcf847284cbc930f86cd4d55e0a171350296aee4176da8adb`） | archived |
| SRC-851 | GUIDANCE | 马来西亚 · 移民局外籍服务司（ESD）《Expatriate Succession Plan Effective 1 January 2027》常见问题（6 页） | https://esd.imi.gov.my/portal/pdf/Succession%20Plan%20FAQ.pdf | PDF 2026-12-01 | 2026-12-22 | `policy-sources/2026-12-01-my-esd-succession-plan-faq.pdf`（sha256 `adf984e32792c56213c00040c6f48f868e182c370f8c64d675a0bd9356934459`） | archived |
| SRC-852 | GUIDANCE | 马来西亚 · 移民局外籍服务司（ESD）公告《Discontinuation of Refunds for Rejected ESD Online Applications Effective 1 January 2027》 | https://esd.imi.gov.my/portal/latest-news/announcement/rejected-application-refund-2027/ | 2026-11-23 | 2026-12-22 | `policy-sources/2026-11-23-my-esd-rejected-application-refund.html`（sha256 `6ed1bc3c103b79a6a482d2e533e8b9e7e2c1cc01445b61a4a4e188907694e030`） | archived |
| SRC-855 | GUIDANCE | 马来西亚 · 数字经济机构（MDEC）《Revised Expatriate Salary & Employment Pass Policy – Compiled Questions & Answers》第 1 版（17 页）；附 2026-05-20 公告 | https://www.mdec.my/api/media/file/FAQ%20Booklet%20-%20Version%201.0%202026.pdf ；https://www.mdec.my/expats-announcements/revised-expatriate-salary-and-employment-pass-policy-faq-and-briefing-deck | 2026-05-20 | 2026-12-24 | `policy-sources/2026-05-20-my-mdec-ep-policy-faq-v1.pdf`（sha256 `6edf757d2f01f765adc6c2582d9ebe7356dbd9e25be668c4b7a2be18c4f97f09`）；`policy-sources/2026-05-20-my-mdec-ep-policy-faq-notice.html`（sha256 `9736ed679a515b8be84eb753ce70a8dee6973e2d76666409c454ac38c0b83ddf`） | archived |
| SRC-541 | GUIDANCE | 西班牙 · 移民国务秘书处 Instrucciones SEM 2/2026（乌克兰临时保护 Decisión de Ejecución (UE) 2022/382 持有人转入其他许可，9 页，2026-06-22 签署，文内无另行生效条款）：第六条第 2 款临时保护期间全额计入国内长期居留 5 年并与后续许可累计（p8）；第二条第 2 款计入 arraigo 的 2 年（p6）；第七条转换后须放弃临时保护（pp8–9）；未涉及入籍与欧盟长期居留 | https://inclusion.gob.es/documents/d/migraciones/instrucciones_transicion_desde_la_proteccion_temporal.pdf （索引页：https://inclusion.gob.es/web/migraciones/instrucciones ） | 2026-06-22 | 2026-11-29 | `policy-sources/2026-06-22-es-sem2-2026-proteccion-temporal.pdf`（sha256 `9d2755e5b788d45e63534169a90ceb4cea28c558cc461dc9e41711adc18e2e29`） | archived |
| SRC-542 | LAW | 欧盟理事会 · 乌克兰临时保护的启动与各次延长：Decisión de Ejecución (UE) 2022/382（DO L 71 de 4.3.2022，6 页）art. 4 公布当日生效（p6）；Decisión 2023/2409（DO L 2023/2409 de 24.10.2023，2 页）art. 1 延长至 2025-03-04（p2）；Decisión 2024/1836（DO L 2024/1836 de 3.7.2024，2 页）art. 1 延长至 2026-03-04（p2）；Decisión 2025/1460（DO L 2025/1460 de 24.7.2025，3 页）art. 1 延长至 2027-03-04（p2）；Decisión 2026/1912（DO L 2026/1912 de 4.8.2026，5 页）art. 1 延长至 2028-03-04（p4），art. 3 自 2027-03-05 适用（p5），序言 (2)–(3) 列出初始一年至 2023-03-04、自动延长至 2024-03-04 及此前各次延长（p1）。引擎按各决定的公布日判断模拟日当时已知的期限；葡萄牙的参数 `temporaryProtectionUntil`（2025/1460 art. 1，葡萄牙的配套决议见 SRC-874）与 `temporaryProtectionEuUntil`（2026/1912 arts. 1、3）也引这里（任务 293） | https://www.boe.es/doue/2022/071/L00001-00006.pdf （条目：https://www.boe.es/buscar/doc.php?id=DOUE-L-2022-80366 ）；https://www.boe.es/doue/2023/2409/L00001-00002.pdf ；https://www.boe.es/doue/2024/1836/L00001-00002.pdf ；https://www.boe.es/doue/2025/1460/L00001-00003.pdf ；https://www.boe.es/doue/2026/1912/L00001-00005.pdf （条目：https://www.boe.es/buscar/doc.php?id=DOUE-L-2026-81261 ） | 2022-03-04；2023-10-24；2024-07-03；2025-07-24；2026-08-04 | 2026-11-29 | `policy-sources/2022-03-04-es-doue-decision-2022-382.pdf`（sha256 `6044d6bb561d49d5a3ca7ab8cd870029ad791d38072a37cb2ad53612c50d9726`）；`policy-sources/2023-10-24-es-doue-decision-2023-2409.pdf`（sha256 `091364bbd6558042750a123018c9ccc00460ab1f7cb0b934dd09a84ca28a4e61`）；`policy-sources/2024-07-03-es-doue-decision-2024-1836.pdf`（sha256 `e7a32d967f9be0fba806f594184281c8f34b9b19574280f13a6e4b362b881788`）；`policy-sources/2025-07-24-es-doue-decision-2025-1460.pdf`（sha256 `83724766a85134b22ddb69345638c45058c4813633254628a42c3f04f90ea79c`）；`policy-sources/2026-08-04-es-doue-decision-2026-1912.pdf`（sha256 `3e751915948acf2ba5e9e81c59f3ef3db130995cf9dae53bb9ad4d0a0a365c3a`） | archived |
| SRC-543 | LAW | 欧盟理事会 · Directiva 2001/55/CE（临时保护最低标准，DO L 212 de 7.8.2001，12 页）：art. 4.1 保护期一年，未终止则每 6 个月自动延长、最长一年（p3）；art. 4.2 理事会可再延长至多一年（p3） | https://www.boe.es/doue/2001/212/L00012-00023.pdf | 2001-08-07 | 2026-11-29 | `policy-sources/2001-08-07-es-doue-directiva-2001-55.pdf`（sha256 `2fea19187d56868cdccbda786c6571c70701f0f5a60037f501601320bc3de1d9`） | archived |
| SRC-545 | LAW | 葡萄牙 · Lei 47/2026，无国籍身份认定程序（落实 Lei 41/2023；DR 1.ª série n.º 158/2026，7 页） | https://files.diariodarepublica.pt/1s/2026/08/15800/0004000046.pdf | 2026-08-17 | 2026-11-29 | `policy-sources/2026-08-17-pt-lei-47-2026.pdf`（sha256 `ea0c123166cd6edd9843d0b0d8fe5df0ed09de19f6e517e7e9bcd970520e4e83`） | archived |
| SRC-546 | LAW | 葡萄牙 · DL 85-B/2025，过期居留许可的效力延长与续期缴费凭证（DR 1.ª série n.º 123/2025 suplemento，2 页） | https://files.diariodarepublica.pt/1s/2025/06/12301/0000700008.pdf | 2025-06-30 | 2026-11-29 | `policy-sources/2025-06-30-pt-dl-85-b-2025.pdf`（sha256 `b1c07a8506ba2dff7430783bc27658f97b7865d04b8d994129548f4352ba18c6`） | archived |
| SRC-820 | LAW | 葡萄牙 · DL 234/2026，修订国籍条例（Regulamento da Nacionalidade Portuguesa，DL 237-A/2006 附件），落实 LO 1/2026（SRC-120）；2026-12-18 公布，2027-01-01 生效（DR 1.ª série n.º 244/2026，35 页） | https://files.diariodarepublica.pt/1s/2026/12/24400/0008900123.pdf | 2026-12-18 | 2026-12-22 | `policy-sources/2026-12-18-pt-dl-234-2026.pdf`（sha256 `e4d55c7e7597f98ec6c8c14f45200edb822daf81d9294974846f0ae3b36276f9`） | archived |
| SRC-844 | PARLIAMENT | 葡萄牙 · 2027 年预算法，Decreto da Assembleia da República n.º 124/XVII（2026-11-24 议会通过，总统 2026-12-23 宣布签署，尚未公布）：art. 354 修改 Lei 23/2007 art. 3 的投资居留 ARI 条件，art. 383 写明适用的递交日；议会公报 DAR II série-A n.º 43（XVII/2），第 147–149、164 页 | https://debates.parlamento.pt/catalogo/r3/dar/s2a/17/02/043/2026-12-11/147 ；https://debates.parlamento.pt/catalogo/r3/dar/s2a/17/02/043/2026-12-11/148 ；https://debates.parlamento.pt/catalogo/r3/dar/s2a/17/02/043/2026-12-11/149 ；https://debates.parlamento.pt/catalogo/r3/dar/s2a/17/02/043/2026-12-11/164 | 2026-12-11 | 2026-12-22 | `policy-sources/2026-12-11-pt-dar-2a-43-p147.pdf`（sha256 `9e75fc2955ad1892bc2923b99fc984b8eb9e8b25eaa973fd4ccebdddbaf48b74`）；`policy-sources/2026-12-11-pt-dar-2a-43-p148.pdf`（sha256 `365f1d74605fef2eda272e3261feeffcddfc948ee749f222f9085a79202af161`）；`policy-sources/2026-12-11-pt-dar-2a-43-p149.pdf`（sha256 `3a068a142f3f70a8509ac480f5bb9d135869c32093c0ed11a423ef9019b1df7e`）；`policy-sources/2026-12-11-pt-dar-2a-43-p164.pdf`（sha256 `4f425de03e46f3633295c9d0252e8737f9b04922fa415d8db5e69ae3e483029a`） | archived；dynamic（议会网站会重新生成单页 PDF：大小不变，SHA-256 会变，脚本只能按字节比较，需人工对照正文） |
| SRC-845 | GUIDANCE | 葡萄牙 · AIMA 2026-12-18 公告《AIMA reforça transformação digital com novos serviços para cidadãos estrangeiros》：居留卡到期后六个月内，或续期办理期间，在葡萄牙境内继续有效 | https://aima.gov.pt/pt/noticias/aima-reforca-transformacao-digital-com-novos-servicos-para-cidadaos-estrangeiros | 2026-12-18 | 2026-12-22 | `policy-sources/2026-12-18-pt-aima-titulo-digital.html`（sha256 `134f3ff93a0810540c9bfc6ae0cb9a984aedcdf9883a139244b4c8a4417eb13e`） | archived；dynamic（服务器不发送中间证书，脚本无法校验 TLS，需在浏览器中核对） |
| SRC-848 | GUIDANCE | 葡萄牙 · AIMA 常见问题《Títulos de Residência》葡文版（3 页）：第 1 问过期证件与签证在葡萄牙有效到 2025-06-30，第 7 问居留年限证明（办理方式已由 SRC-858 取代） | https://aima.gov.pt/media/pages/documents/15677172d6-1738878548/titulos-de-residencia.pdf （列表页：https://aima.gov.pt/pt/a-aima/perguntas-frequentes-faqs/titulos-de-residencia ） | PDF 2025-02-06 | 2026-12-22 | `policy-sources/2025-02-06-pt-aima-faq-titulos-de-residencia.pdf`（sha256 `03b639307d6918ddab5f50fa6275fd40f155b73cf67dc8caf90572906c39dbb6`） | archived |
| SRC-853 | LAW | 葡萄牙 · 过期证件的延期：DL 10-A/2020 art. 16（2020-03-13 原文，DR 1.ª série n.º 52/2020 suplemento，12 页）；最后一次改动 DL 41-A/2024 art. 2（DR 1.ª série n.º 124/2024 suplemento，6 页） | https://files.diariodarepublica.pt/1s/2020/03/05201/0000200013.pdf ；https://files.diariodarepublica.pt/1s/2024/06/12401/0000200007.pdf | 2020-03-13；2024-06-28 | 2026-12-22 | `policy-sources/2020-03-13-pt-dl-10-a-2020.pdf`（sha256 `e9bbbad6b6f046599ea6275b393c0a7e169f618b05ae25388b22e7aa41e51b51`）；`policy-sources/2024-06-28-pt-dl-41-a-2024.pdf`（sha256 `05eae92a1ee87bb7a856753b50ff3a203f478177cab77ea80d43e7e499668891`） | archived |
| SRC-854 | LAW | 葡萄牙 · 南部中央行政法院（TCA Sul）2025-09-11 判决，Processo 39043/24.1BELSB：入籍案的申请人持依 DL 10-A/2020、DL 85-B/2025 延期的居留许可，属合法居留 | https://www.dgsi.pt/jtca.nsf/170589492546a7fb802575c3004c6d7d/d1a422f46a90bcb380258d060050df39?OpenDocument | 2025-09-11 | 2026-12-22 | `policy-sources/2025-09-11-pt-tcas-39043-24-1belsb.html`（sha256 `6a9ce92bfac1b293a54222d3571f2c4d9657fa3f7ed8da3058ea3b7293d5a5e2`） | archived |
| SRC-857 | POLICY | 葡萄牙 · 总统府公告《Presidente da República promulga Lei do Orçamento do Estado para 2027 e requer a fiscalização sucessiva de normas ao Tribunal Constitucional》：总统决定签署 2027 年预算法（SRC-844） | https://www.presidencia.pt/atualidade/toda-a-atualidade/2026/12/presidente-da-republica-promulga-lei-do-orcamento-do-estado-para-2027-e-requer-a-fiscalizacao-sucessiva-de-normas-ao-tribunal-constitucional/ | 2026-12-23 | 2026-12-26 | `policy-sources/2026-12-23-pt-presidencia-oe-2027.html`（sha256 `8921b4b119c0258a7489b3e183f50aac77f2eaa2437f64a367396ce6d3e73b4a`） | archived |
| SRC-858 | GUIDANCE | 葡萄牙 · AIMA 公告《AIMA disponibiliza novo serviço exclusivamente online para pedidos de certidão de contagem do tempo de residência》：居留年限证明只能在网上申请 | https://aima.gov.pt/pt/noticias/aima-disponibiliza-novo-servico-exclusivamente-online-para-pedidos-de-certidao-de-contagem-do-tempo-de-residencia （申请平台：https://certidao.aima.gov.pt/ ） | 2026-12-22 | 2026-12-26 | `policy-sources/2026-12-22-pt-aima-certidao-online.html`（sha256 `4dc50bc20c74b72e5ba52110220dfb31c5268262e5598a8907a49e00aa00d8c6`） | archived；dynamic（服务器不发送中间证书，脚本无法校验 TLS，需在浏览器中核对） |
| SRC-859 | GUIDANCE | 葡萄牙 · 政府服务网站 gov.pt《Pedir a nacionalidade portuguesa》：按新国籍法（SRC-120）写的入籍条件、年限与申请方式 | https://www.gov.pt/servicos/pedir-a-nacionalidade-portuguesa | 2026-10-19（页面更新日期） | 2026-12-26 | `policy-sources/2026-10-19-pt-gov-pedir-nacionalidade.html`（sha256 `9ed5e437f75429d7702e9d7713799e501ab245538cb350d6ee28fee04973a08e`） | archived；dynamic（正文在页面数据里，HTML 里看不到，需在浏览器中核对） |
| SRC-860 | GUIDANCE | 葡萄牙 · 里斯本检察院（PGD Lisboa）编纂的《刑法典》（Código Penal，DL 48/95）合并文本，列至 Lei 53/2026（2026-08-19）：art. 19 刑事责任年龄 | https://www.pgdlisboa.pt/leis/lei_mostra_articulado.php?artigo_id=109A0019&nid=109&tabela=leis | 合并文本，见抓取日 | 2026-12-27 | `policy-sources/2026-12-27-pt-pgdlisboa-codigo-penal.html`（sha256 `99b3e78a9a44ebbb49d2793d8c4248c1b689855183301ed256a41df34857f27b`） | archived；dynamic（整部法典的合并文本，别的条文一改就会变；只看 art. 19，见「法规版本核对」） |
| SRC-873 | LAW | 葡萄牙 · Lei 67/2003，临时保护法（转化 Directiva 2001/55/CE；DR I série-A n.º 194/2003，第 5459–5464 页，6 页）；Lei 20-A/2025 art. 2 改写 art. 7 n.º 2（DR 1.ª série n.º 40/2025 suplemento，1 页） | https://files.diariodarepublica.pt/1s/2003/08/194a00/54595464.pdf ；https://files.diariodarepublica.pt/1s/2025/02/04001/0000200002.pdf | 2003-08-23；2025-02-26 | 2026-12-30 | `policy-sources/2003-08-23-pt-lei-67-2003-dr194.pdf`（sha256 `2b6151a4eae18bfc89513a31d6439b79981bd4fea588c609a53b9e73ade5b931`）；`policy-sources/2025-02-26-pt-lei-20-a-2025-dr40.pdf`（sha256 `8573b7ff41d17dfabec862cdd2d67c0bb7c264a8080216cb4943a8a8a4479fb1`） | archived |
| SRC-874 | LAW | 葡萄牙 · 部长会议决议 RCM 53-A/2026，乌克兰临时保护证件的效力延长到 2027-03-04（DR 1.ª série n.º 50/2026 suplemento，1 页） | https://files.diariodarepublica.pt/1s/2026/03/05002/0000200002.pdf | 2026-03-12 | 2026-12-30 | `policy-sources/2026-03-12-pt-rcm-53-a-2026-dr50.pdf`（sha256 `1b3b4301b5fc78fb406b0534bcd5f17dbd9e26f39ca573a5e395d97fd9793a21`） | archived |
| SRC-875 | LAW | 葡萄牙 · Portaria 105-A/2022，临时保护证件采用居留证件的统一式样（DR 1.ª série n.º 42/2022 suplemento，2 页） | https://files.diariodarepublica.pt/1s/2022/03/04201/0000200003.pdf | 2022-03-01 | 2026-12-30 | `policy-sources/2022-03-01-pt-portaria-105-a-2022-dr42.pdf`（sha256 `9a4afcb93690ad05347242798e7886e9e3c0a4e3aa0a8643a321a7306beb5a82`） | archived |
| SRC-876 | GUIDANCE | 葡萄牙 · AIMA 临时保护常见问题第 9 问：可以转为其他居留制度，但要放弃临时保护 | https://aima.gov.pt/pt/a-aima/perguntas-frequentes-faqs/protecao-temporaria/9-os-beneficiarios-de-protecao-temporaria-podem-transitar-para-outros-regimes-legais-nacionais | 网页见抓取日 | 2026-12-30 | `policy-sources/2026-12-30-pt-aima-faq-protecao-temporaria-9.html`（sha256 `e1a9d9836454276819a5cb8cdf217f0bb00826fc81c96ab1c7443d6a131f5eac`） | archived；dynamic（服务器不发送中间证书，脚本无法校验 TLS，需在浏览器中核对） |
| SRC-877 | GUIDANCE | 葡萄牙 · gov.pt《Guias práticos Ucrânia: Informações e apoios disponíveis em Portugal》：临时保护的对象，以及随证件给予的居留证件 | https://www.gov.pt/guias/ucrania-informacoes-e-apoios-disponiveis-em-portugal | 2026-08-20（页面更新日期） | 2026-12-30 | `policy-sources/2026-12-30-pt-gov-guia-ucrania.html`（sha256 `b71a22dce27923eb5b8b90adc9589b6391ce720887af7e3237854b337e2e0e71`） | archived |
| SRC-878 | GUIDANCE | 葡萄牙 · AIMA 过期居留许可的续期办理：DL 85-B/2025 施行后的说明（2025-07）、2020-02-22 至 2025-06-30 到期的卡怎样申请（2025-09-26）、黄金签证改在续期平台办理（2026-01-29） | https://aima.gov.pt/pt/noticias/dskhf ；https://aima.gov.pt/pt/documentos-e-vistos-validos-e-aceites-ate-30-de-junho-de-2025-valid-and-accepted-documents-and-visas-until-30-june-2025 ；https://aima.gov.pt/pt/noticias/portal-de-renovacoes-aima-disponibiliza-renovacao-de-ari | 2025-09-26；第二页没有日期；2026-01-29 | 2026-12-30 | `policy-sources/2026-12-30-pt-aima-renovacao-titulos-caducados.html`（sha256 `c904a17febe36e7929215662c2d4cac7296f57f6ff44af9e437a176fa614c01f`）；`policy-sources/2026-12-30-pt-aima-validade-documentos-2025.html`（sha256 `c13aae1da1171f273902e459e714c4eb90e26f6eaf4b14ad8966c5c7733de210`）；`policy-sources/2026-12-30-pt-aima-renovacao-ari-portal.html`（sha256 `200ee22442132b1279305e96a2dbd195b9b55f5888594b1d0ea3318aa8c0dce0`） | archived；dynamic（服务器不发送中间证书，脚本无法校验 TLS，需在浏览器中核对） |
| SRC-550 | GUIDANCE | 希腊移民与庇护部第 1 号通函（2026 年，文号 72019/21.04.2026，ΑΔΑ ΨΣΙ746ΜΔΨΟ-ΔΧΜ），Β.5 投资者永久居留第 100 条的适用：说明 6 旧门槛投资首次申请（pp8–9），附件门槛与完成期限表（pp24–25） | https://diavgeia.gov.gr/doc/%CE%A8%CE%A3%CE%99746%CE%9C%CE%94%CE%A8%CE%9F-%CE%94%CE%A7%CE%9C （通函目录：https://migration.gov.gr/egkyklioi-yma/ ） | 2026-04-21 | 2026-11-29 | `policy-sources/2026-04-21-gr-migration-circular1-2026-golden.pdf`（sha256 `5cde3b5b9321246b11c50d9d94531007907558c4a0e0b615fc33594d49ce1c70`） | archived |
| SRC-665 | GUIDANCE | 希腊移民与庇护部部长文件 186958/1.4.2022（ΑΔΑ ΡΡ1Ι46ΜΔΨΟ-ΓΣΘ），俄罗斯联邦与白俄罗斯公民按 ν. 4251/2014 第 16、20Β 条的居留申请：解除续期暂停，维持新申请的递交与批准暂停（含家属与投资认证）及其例外 | https://diavgeia.gov.gr/doc/%CE%A1%CE%A11%CE%9946%CE%9C%CE%94%CE%A8%CE%9F-%CE%93%CE%A3%CE%98 （通函目录：https://migration.gov.gr/egkyklioi-yma/ ） | 2022-04-01 | 2026-11-29 | `policy-sources/2022-04-01-gr-migration-ru-by-suspension-186958.pdf`（sha256 `712103f90d0db49dc2cefb1964f50b1c71cf0f2c92dcb5436a3c73045bb6e147`） | archived |
| SRC-666 | GUIDANCE | 希腊移民与庇护部文件 265272/25.10.2024，第 I 点（pp1–2）为投资者未成年子女入境与生物信息，第 II 点（p2）为律师出具登记、产权、负担与争议的证明 | https://migration.gov.gr/wp-content/uploads/2025/03/2024.10.25_%CE%91%CE%9B%CE%9B%CE%91%CE%93%CE%95%CE%A3-%CE%93%CE%93_%CE%95%CE%B9%CE%B4%CE%B9%CE%BA%CF%8C%CF%84%CE%B5%CF%81%CE%B1-%CE%98%CE%AD%CE%BC%CE%B1%CF%84%CE%B1-%CE%95%CF%80%CE%B5%CE%BD%CE%B4%CF%85%CF%84%CE%B9%CE%BA%CF%8E%CE%BD-%CE%91%CE%B4%CE%B5%CE%B9%CF%8E%CE%BD-%CE%94%CE%B9%CE%B1%CE%BC%CE%BF%CE%BD%CE%AE%CF%82.pdf | 2024-10-25 | 2026-12-01 | `policy-sources/2024-10-25-gr-migration-investor-evidence-265272.pdf`（sha256 `e8b5639a8bb417543c505bcf60abf64286261def4a4c1342c8c6a6e76a01871d`） | archived |
| SRC-667 | GUIDANCE | 希腊移民与庇护部文件 19522/30.01.2025，pp1–2，境外授予国际或辅助保护者可按普通条件进入移民法典程序，列明 TDV 和 D 签刑事记录文件 | https://migration.gov.gr/wp-content/uploads/2025/03/%CE%88%CE%B3%CE%B3%CF%81%CE%B1%CF%86%CE%BF_%CF%85%CF%80%CE%B1%CE%B3%CF%89%CE%B3%CE%AE-%CF%83%CF%84%CE%BF%CE%BD-%CE%9A%CF%8E%CE%B4%CE%B9%CE%BA%CE%B1-%CE%B4%CE%B9%CE%BA%CE%B1%CE%B9%CE%BF%CF%8D%CF%87%CF%89%CE%BD-%CE%B4%CE%B9%CE%B5%CE%B8%CE%BD%CE%BF%CF%8D%CF%82-%CF%80%CF%81%CE%BF%CF%83%CF%84%CE%B1%CF%83%CE%AF%CE%B1%CF%82_FINAL-1.pdf | 2025-01-30 | 2026-12-01 | `policy-sources/2025-01-30-gr-migration-foreign-protection-19522.pdf`（sha256 `3394040fc82488b70f1ecb1a0da63e20fa0b1299629200ab480f7b5d7d5424e7`） | archived |
| SRC-668 | GUIDANCE | 希腊移民与庇护部第 6/2024 号通函 162874/04.06.2024，第 IV 节第 1 点（pp15–16）。第 100 条投资者首签及续期核对递件时有效的保险，续期豁免原卡全期连续保险 | https://migration.gov.gr/wp-content/uploads/2024/10/6%CE%95%CE%B3%CE%BA%CF%8D%CE%BB%CE%B9%CE%BF%CF%82-3JUN2024-%CE%BD_5038_2023-%CE%B7-1%CE%B7-%CE%BC%CE%B5%CE%B3%CE%B1%CE%BB%CE%B7-%CE%9D%CF%8C%CE%BC%CE%BF%CF%85.pdf | 2024-06-04 | 2026-12-01 | `policy-sources/2024-06-04-gr-migration-circular6-2024.pdf`（sha256 `c62d602df4df77ee0c5bad45c43d84389e7db27f174d30e60b5d4072553601df`） | archived |
| SRC-669 | GUIDANCE | 希腊移民与庇护部文件 309573/30.12.2024，第 I 节（p1）过渡交割及换购，第 III 节（pp3–4）境外首签回执、保险和生物信息 | https://migration.gov.gr/wp-content/uploads/2025/03/DEC2024_%CE%94%CE%B9%CE%B5%CF%85%CE%BA%CF%81%CE%B9%CE%BD%CE%B9%CF%83%CF%84%CE%B9%CE%BA%CF%8C-%CE%AD%CE%B3%CE%B3%CF%81%CE%B1%CF%86%CE%BF-%CF%83%CF%87%CE%B5%CF%84%CE%B9%CE%BA%CE%AC-%CE%BC%CF%8C%CE%BD%CE%B9%CE%BC%CE%B7-%CE%B1%CE%B4%CE%B5%CE%B9%CE%B1-%CE%B4%CE%B9%CE%B1%CE%BC%CE%BF%CE%BD%CE%B7%CF%82-%CE%B5%CF%80%CE%B5%CE%BD%CE%B4%CF%85%CF%84%CE%AE_FINAL4.pdf | 2024-12-30 | 2026-12-01 | `policy-sources/2024-12-30-gr-migration-investor-transition-309573.pdf`（sha256 `704af35e4e2445c394c24a9044e8f10dffdf3273d8642210f68fca89df30e2fc`） | archived |
| SRC-670 | GUIDANCE | 希腊移民与庇护部 2022-02-28 公告，首段。暂停俄罗斯公民正在审理的投资居留签发及续期，并停止受理新的投资居留申请 | https://migration.gov.gr/en/anastoli-ekdosis-i-ananeosis-adeion-diamonis-ependytikoy-skopoy-gia-polites-tis-rosikis-omospondias-mechri-neoteras/ | 2022-02-28 | 2026-12-01；2026-12-21 刷新 | `policy-sources/2022-02-28-gr-migration-russian-investor-suspension-checked-2026-12-21.html`（sha256 `481d1738b6ddaad9e7deeb03561537e49fa45a011a08be5a8fc4d58fa39898cb`） | archived |
| SRC-671 | LAW | ΚΥΑ 133692/2024，ΦΕΚ Β΄ 2724/10.05.2024，pp1–2。第 1 条规定递件时的私保、境外保险覆盖、年度最低保额、自付比例上限和保单限制，第 2 条规定公布即施行 | https://api.et.gr/apiFEK/2/2024/2724/pdf | 2024-05-10 | 2026-12-01 | `policy-sources/2024-05-10-gr-fek-b2724-2024-kya133692.pdf`（sha256 `81d47023c35f35f96c6c2179c00bc7ca9344d00984ac10d3e85cf06f22730b42`） | archived |
| SRC-846 | LAW | 希腊公民保护部决定 4000/3/99-ια΄，ΦΕΚ Β΄ 7460/11.12.2026，p1：2027 年持有效的首次或续期递件证明、第 16 条特别居留证明者可以出境前往申根区以外的第三国并再入境，第 16 条第 5 款的除外 | https://api.et.gr/apiFEK/2/2026/7460/pdf | 2026-12-11 | 2026-12-22 | `policy-sources/2026-12-11-gr-fek-b-7460.pdf`（sha256 `2e2fc3fa0a893b40a2da6e6ad85cccc2a9be92b33524502e89309ed634ca320a`） | archived |
| SRC-847 | LAW | Π.Δ. 62/2025 希腊劳动法典（Κώδικας Εργατικού Δικαίου），ΦΕΚ Α΄ 121/11.07.2025：第 141 条（pp57–60）与第 141Α 条（pp60–61），法定最低工资每年重定、不得下调，2025–2027 年由部长在 3 月底前定，2028 年起在前一年年底前定 | https://api.et.gr/apiFEK/1/2025/121/pdf | 2025-07-11 | 2026-12-22 | `policy-sources/2025-07-11-gr-fek-a121-2025-pd62.pdf`（sha256 `c1468c507d5bb7720782984af44597e4db7fed9a50f55b978739b7ea1a4ac9dd`） | archived |
| SRC-672 | LAW | 日本 · 令和6年法律第60号，衆議院制定法律全文。第1条修改入管法別表第一の四「家族滞在」；附則第1条、第3条、第7条、第8条规定施行及过渡 | https://www.shugiin.go.jp/internet/itdb_housei.nsf/html/housei/21320240621060.htm | 2024-06-21 公布；家族滞在修正于 2027-04-01 施行 | 2026-12-01 | `policy-sources/2024-06-21-jp-shugiin-r6-60.html`（sha256 `485cdce46bc56fe2f9f9919fd066a2f553873fa622672ef90fef1f912e1b196c`） | archived |
| SRC-673 | GUIDANCE | 日本 · 出入国在留管理庁「在留申請オンラインシステムの申請項目入力時の注意事項について」，第2节「家族滞在」，印刷 p2（PDF p3）。担保人与家属同时申请在留資格認定証明書时填写拟取得的在留资格 | https://www.moj.go.jp/isa/content/001356541.pdf#page=3 | 2023-06（封面） | 2026-12-02 | `policy-sources/2026-12-02-jp-isa-online-application-entry.pdf`（sha256 `a814d26b8a328ed00a7400b538feabdb5e20308d1846a8020a5a4d0a5813e04c`） | archived；官方 URL 直取返回 403，原件取自 Internet Archive 的官方 URL 存档，页文与在线索引一致；dynamic（官方 PDF 已撤下，2026-12-11 核对返回 404，无替代文件，沿用本地快照） |
| SRC-676 | LAW | Immigration New Zealand Operational Manual，RV2.5(a)–(b) 的同一签证连续持有、失效宽限与首次居民在境日，RV2.5.1 的分段居民在境日，RV2.5.5(a)–(b) 的在境日与税务证明窗口，RV2.5.15(a)–(c) 的经营期间与会计证明，RV2.5.20(a)(i)–(ii)、(d) 的主申请人与随同家属在境及合格就业窗口 | https://opmanual.immigration.govt.nz/content/en/30505.html ；网页版：https://opmanual.immigration.govt.nz/#/showid/30505 | 2026-11-30 | 2026-12-01；2026-12-11 重抓 | `policy-sources/2026-11-30-nz-opmanual-30505.html`（sha256 `f7fd197d7965c497eba7b61dc89f4c48bcd32da92f665ed2baf251043ed6184b`） | archived |
| SRC-677 | LAW | Immigration New Zealand Operational Manual，RV3.20.1(a)–(b) 澳大利亚公民和永久居民的旅行条件变更，自当前居民签证获批日起算；可按 RV2 申请永居 | https://opmanual.immigration.govt.nz/content/en/30498.html ；网页版：https://opmanual.immigration.govt.nz/#/showid/30498 | 2016-08-22 | 2026-12-01 | `policy-sources/2026-12-01-nz-ops-rv3-20.html`（sha256 `135532cd1e85da41631d76a3b6b8d929439b7ecc4b0f087b4e2f62917069f770`） | archived |
| SRC-678 | LAW | Immigration New Zealand Operational Manual，R5.30.1 澳大利亚有效护照、澳大利亚永久居民签证或居民返程签证持有人到埠获发居民签证 | https://opmanual.immigration.govt.nz/content/en/30996.html ；网页版：https://opmanual.immigration.govt.nz/#/showid/30996 | 2025-12-14 | 2026-12-01 | `policy-sources/2026-12-01-nz-ops-r5-30.html`（sha256 `44d7cb1b2f0e0938f245907d4048b4c65e3b95644f20c1374dd0b6915d5e5ec4`） | archived |
| SRC-679 | LAW | Immigration New Zealand Operational Manual，RV1.15.5 用 INZ 等资料核验持居民签证或居留许可的在境期间并计入出入境日，RV1.15.10(a)–(d) 核对 IRD 确认期间及双重征税协定 | https://opmanual.immigration.govt.nz/content/en/45649.html ；网页版：https://opmanual.immigration.govt.nz/#/showid/45649 | 2012-11-26 | 2026-12-01 | `policy-sources/2026-12-01-nz-ops-rv1-15.html`（sha256 `59fb44627765ce1677a148183cf068acc94a1909d405e357d7424e817b68aced`） | archived |
| SRC-688 | LAW | 葡萄牙 · Lei 18/2022 附件重新公布 Lei 23/2007，art. 98(3)（PDF p79，印刷 p80）与 art. 101(1)–(2)（PDF pp80–81，印刷 pp81–82），难民团聚权与住房、生计豁免 | https://files.diariodarepublica.pt/1s/2022/08/16400/0000200137.pdf | 2022-08-25 | 2026-12-01 | `policy-sources/2022-08-25-pt-lei-18-2022-dr164.pdf`（sha256 `9ebf2755905e9bef5a438edc8e69660189b064c53ee177129796a83b4e63ca2a`） | archived |
| SRC-689 | LAW | 葡萄牙 · Lei 61/2025 art. 2（pp4–5），将 art. 98 原第 3 款移为第 5 款，保留 art. 101(2) 并增加第 3–5 款，arts. 8–9（p9）为适用时间 | https://files.diariodarepublica.pt/1s/2025/10/20400/0000900017.pdf | 2025-10-22 | 2026-12-01 | `policy-sources/2025-10-22-pt-lei-61-2025-dr204.pdf`（sha256 `58297d7ff24defc529a9e754c732aa0373660f031a6aa8376e1fe6882300fdd5`） | archived |
| SRC-690 | LAW | 葡萄牙 · Lei 26/2014 art. 2（pp1–2、10）修订 Lei 27/2008 arts. 2(1)(b)、(i)–(j) 与 68(1)，区分难民和辅助保护，两者的团聚权均依外国人法所列条件。附录 art. 2(1)(j)（物理 p14）载难民身份完整定义；arts. 11、14（p18）、27 n.º 1（p21）等候国际保护决定期间的停留与 autorização de residência provisória（PD-743）；arts. 41（p25）、65、67（pp29–30）丧失保护的原因、受益人享有在葡外国人的权利、获得保护后的居留许可（PD-744） | https://files.diariodarepublica.pt/1s/2014/05/08500/0260602637.pdf | 2014-05-05 | 2026-12-01 | `policy-sources/2014-05-05-pt-lei-26-2014-dr85.pdf`（sha256 `c9d0f4cb440a497876fc34a4459c9db783d58e26932f048c7c246b40d38400f9`） | archived |
| SRC-691 | LAW | 葡萄牙 · Lei 62/2026 arts. 4、6、9 修法及废止范围，art. 6 所修订的 Lei 27/2008 art. 2(1)(i)–(j)（p21）仍区分辅助保护和难民身份；arts. 11、14（pp25–26）、27 n.º 1（p32）等候国际保护决定期间的停留与 autorização de residência provisória（PD-743），art. 10（p51）施行时在审的程序适用旧文本 | https://files.diariodarepublica.pt/1s/2026/09/17600/0006000111.pdf | 2026-09-10 | 2026-12-01 | `policy-sources/2026-09-10-pt-lei-62-2026-dr176.pdf`（sha256 `3fe455addb53dbe742e0d92ad08db0f7752fc84c3ea004f222cea41c21337a28`） | archived |
| SRC-555 | LAW | 日本 · 令和6年法律第60号（入管法及技能実習法修正法，育成就労制度，2024-06-21 公布）施行期日：出入国在留管理庁「育成就労制度の制度概要・関係法令」页与「施行期日を定める政令」（政令第三百四十号，施行期日 2027-04-01） | https://www.moj.go.jp/isa/03_00163.html ；https://www.moj.go.jp/isa/content/001447680.pdf | 见快照 | 2026-11-29 | `policy-sources/2026-11-29-jp-isa-ikusei-law-page.html`（sha256 `229bd21165755327f5e8083c36bfb67ebc9afc7613d61b6582212f29c4b8e3e3`）；`policy-sources/2026-11-29-jp-isa-ikusei-shikobi-seirei.pdf`（sha256 `f3cc76c0105e68d844a97b88420384ab5a083685c9f58654463932a656e43d60`） | archived |
| SRC-556 | LAW | 日本 · 入管法施行規則 2027-04-01 施行版（令和7年法務省令第45号，2025-09-30 公布）：別表第二 在留期間；e-Gov 修订列表 | https://laws.e-gov.go.jp/api/2/law_data/356M50000010054_20270401_507M60000010045?response_format=xml&law_full_text_format=xml ；https://laws.e-gov.go.jp/api/2/law_revisions/356M50000010054 | 2027-04-01 | 2026-11-29；2026-12-11 刷新 | `policy-sources/2027-04-01-jp-egov-nyukanho-sekokisoku-r7-45-incl-r8-52.xml`（sha256 `defafd915e97d2b9cf87193e25b7647765a076944e0a18e874e7e7c3275cdadd`）；`policy-sources/2026-12-11-jp-egov-nyukanho-sekokisoku-revisions.json`（sha256 `1c8ad22ce4bff3fdc7d38462b2e3ac3bbf0c40a9fdd8e1d4e56b251f593b523c`） | archived |
| SRC-849 | LAW | 日本 · 入管法施行規則 2027-03-19 施行版（令和7年法務省令第43号，2025-09-08 公布）：第22条第1項第4・5号（永住许可）、別表第三（认定证明书、变更、取得）与別表第三の七（更新）的收入、课税纳税和社会保险文件；附則 | https://laws.e-gov.go.jp/api/2/law_data/356M50000010054_20270319_507M60000010043?response_format=xml&law_full_text_format=xml （法令页面：https://laws.e-gov.go.jp/law/356M50000010054/20270319_507M60000010043 ） | 2027-03-19 | 2026-12-22 | `policy-sources/2027-03-19-jp-egov-nyukanho-sekokisoku-r7-43.xml`（sha256 `6a0fa444974f61a8af431911a92d0caedd86cc33901d9c39b16edad6ce7ac84d`） | archived |
| SRC-850 | GUIDANCE | 日本 · 出入国在留管理庁对令和7年法務省令第43号的意见募集结果，別紙（意见与答复 10 项，2 页） | https://public-comment.e-gov.go.jp/pcm/download?seqNo=0000298339 （结果页：https://public-comment.e-gov.go.jp/pcm/1040?Mode=1&id=315000111 ） | 2025-09-08 | 2026-12-22 | `policy-sources/2025-09-08-jp-egov-pcm-r7-43-annex.pdf`（sha256 `ccd3553c705b0e8e4c158b088bc958add30ab5f77b390b6da56cc4a3c314d269`） | archived |
| SRC-560 | LAW | 澳大利亚 · Migration Amendment (Preventing Further Stay for Visitor Visas) Regulations 2026（F2026L01503，2026-11-12 制定，2026-11-28 施行）正文与 Explanatory Statement | https://www.legislation.gov.au/F2026L01503/asmade/2026-11-13/text/original/epub/OEBPS/document_1/document_1.html ；https://www.legislation.gov.au/F2026L01503/asmade/2026-11-13/es/original/epub/OEBPS/document_1/document_1.html （登记页：https://www.legislation.gov.au/F2026L01503/asmade/text ） | 2026-11-28 | 2026-11-29 | `policy-sources/2026-11-13-au-f2026l01503-visitor-8503.html`（sha256 `a0fe96f81790a774a7cbc702f73493357ae4f86783d781d2e9b400458d295d6e`）；`policy-sources/2026-11-13-au-f2026l01503-visitor-8503-es.html`（sha256 `03e831462cdf4e8f93956c350c4c55a71a38d07e2292a500210cd214aceae8c9`） | archived |
| SRC-565 | POLICY | 爱尔兰司法、内政与移民部新闻稿：Minister Colm Brophy launches new immigration permission scheme for people with Temporary Protection status（2026-09-30）：Temporary Protection Transition Scheme 以 Stamp 4 发放，新许可期间计入入籍；Notes for Editors 写明临时保护期间"is not reckonable for this purpose" | https://www.gov.ie/en/department-of-justice-home-affairs-and-migration/press-releases/minister-colm-brophy-launches-new-immigration-permission-scheme-for-people-with-temporary-protection-status/ | 2026-09-30 | 2026-11-29 | `policy-sources/2026-09-30-ie-doj-pr-tp-transition-scheme.html`（sha256 `755f12f7afa8d0bf9c4558b4065777344c9900cdbe835339c7342377b7949a6f`） | archived |
| SRC-566 | GUIDANCE | 爱尔兰司法、内政与移民部：A New Permission (EN) 专页（Last updated 2026-12-15）、Temporary Protection Transition Scheme FAQs（PDF 17 页；专页 FAQ 文件位现链更新版）与 Policy（PDF 19 页）：资格、Stamp 4、两年期从批准信日起算、可续 | https://www.gov.ie/en/department-of-justice-home-affairs-and-migration/collections/a-new-permission-en/ ；https://assets.gov.ie/static/documents/299fddc3/Temporary_Protection_Transition_Scheme_FAQs.pdf ；https://assets.gov.ie/static/documents/c46b252f/Temporary_Protection_Transition_Scheme_Policy.pdf ；https://assets.gov.ie/static/documents/104ab4e5/20261214_Temporary_Protection_Transition_Scheme_FAQs.pdf | 专页 2026-12-15；FAQ 2026-09-30（更新版 2026-12-14，PDF 修改日）；Policy 2026-10-02（PDF 修改日） | 2026-11-29；2026-12-15 刷新专页、登记 FAQ 更新版；2026-12-21 刷新专页、FAQ 更新版改按专页现链地址受检 | `policy-sources/2026-12-15-ie-govie-tpts-collection.html`（sha256 `14c9ded8983060d12ab24503c83205ac0c92f2b23a7be34ead07b26610905cb5`）；`policy-sources/2026-09-30-ie-tpts-faqs.pdf`（sha256 `a3240aaebd2262bf8bdfd9931b89b6528c0cb691bec7519481c7efb827cc712f`）；`policy-sources/2026-10-02-ie-tpts-policy.pdf`（sha256 `d948ca2fe0eda4381cdcd7d846126ba0ffccfdf910dd60336e18fbe47cbc476b`）；`policy-sources/2026-12-14-ie-tpts-faqs.pdf`（sha256 `11508157d00de788a0d926e9412d39011154a6e756f62cf699a6c81e57eb48f0`） | archived |
| SRC-567 | GUIDANCE | 爱尔兰司法部：COVID-19 期间移民与国际保护许可的自动延期公告（2020-03-20 起共九次；九次均已存档，第 4 次（2020-08-18）为 INIS 官方通知页面的 Internet Archive 原始字节副本，另有 ISD COVID-19 FAQ 2021 年 12 月版 Q9–10（p7）、Q114（pp29–30）交叉核实；另存 ISD 在 2021-09-14 公告后发布的 FAQ（PDF 3 页）、ISD COVID-19 FAQ 2021 年 12 月版（PDF 31 页，Q103 延期计入入籍）与司法部 2022-05-27 声明） | https://www.gov.ie/en/department-of-justice-home-affairs-and-migration/press-releases/minister-flanagan-announces-temporary-extension-of-immigration-permissions/ ；https://www.gov.ie/en/department-of-justice-home-affairs-and-migration/press-releases/minister-flanagan-announces-further-temporary-extension-of-immigration-permissions/ ；https://www.gov.ie/en/department-of-justice-home-affairs-and-migration/press-releases/minister-mcentee-announces-further-temporary-extension-of-immigration-permissions/ ；https://web.archive.org/web/20210923000821id_/http://www.inis.gov.ie/en/INIS/Pages/updates-announcements-2020 ；https://www.gov.ie/en/department-of-justice-home-affairs-and-migration/press-releases/minister-announces-further-temporary-extension-of-immigration-permissions/ ；https://www.gov.ie/en/department-of-justice-home-affairs-and-migration/press-releases/minister-mcentee-announces-further-temporary-extension-of-immigration-permissions-3/ ；https://www.gov.ie/en/department-of-justice-home-affairs-and-migration/press-releases/minister-mcentee-announces-further-temporary-extension-of-immigration-permissions-2/ ；https://www.gov.ie/en/department-of-justice-home-affairs-and-migration/press-releases/ministers-humphreys-and-browne-announce-final-temporary-extension-of-immigration-permissions/ ；https://www.gov.ie/en/department-of-justice-home-affairs-and-migration/press-releases/minister-mcentee-announces-further-temporary-extension-of-immigration-permissions-17-december-2021/ ；https://www.irishimmigration.ie/wp-content/uploads/2021/09/FAQs-Extension-of-Permissions-Sep-2021.pdf ；https://www.irishimmigration.ie/wp-content/uploads/2021/12/Impact-of-COVID-19-on-Immigration-and-International-Protection-FAQs-Dec-21.pdf ；https://www.gov.ie/en/department-of-justice-home-affairs-and-migration/press-releases/statement-from-the-minister-for-justice-on-the-arrangements-for-the-renewal-and-registration-of-immigration-permissions-post-31-may-2022/ | 2020-03-20 至 2022-05-27（见登记备注） | 2026-11-29；第 4 次 2026-12-02 | `policy-sources/2020-03-20-ie-doj-pr-covid-extension-1.html`（sha256 `6ab5ad730131e7cf4ab24b4bff2970d2819ea9d051da048f70f440ab8f00bc01`）；`policy-sources/2020-05-13-ie-doj-pr-covid-extension-2.html`（sha256 `f4b605e8126c906e8ec48073f41a510674d805365cfb1915be7cc91270a01673`）；`policy-sources/2020-07-16-ie-doj-pr-covid-extension-3.html`（sha256 `9dac08f9aeb37d382302b7d3bd5b0727412544043d3084cbc3c3079d5795f8a1`）；`policy-sources/2020-08-18-ie-inis-covid-extension-4.html`（sha256 `c6d40226ed598b2302f5f03f527b37786797b58a057ad75c81d56dfc5977bc58`）；`policy-sources/2020-09-18-ie-doj-pr-covid-extension-5.html`（sha256 `dfa09a3349daf9e49d6f95b2505152b62b222d20ec89e12ed08891028a6c52f2`）；`policy-sources/2020-12-22-ie-doj-pr-covid-extension-6.html`（sha256 `f186f676b5581b12d0455f79e3452ed95e05ee76fa171f52f2fa367e2f8ca55a`）；`policy-sources/2021-03-26-ie-doj-pr-covid-extension-7.html`（sha256 `3c3251e4371e016068b70428d2f0935397560b2c8a72e9fbe98fc6aef626b2b5`）；`policy-sources/2021-09-14-ie-doj-pr-covid-extension-8.html`（sha256 `7dc96b0136e746feab82abe0c84bd124de8ddf35c505ea65dad3ccfefe49e78d`）；`policy-sources/2021-12-17-ie-doj-pr-covid-extension-9.html`（sha256 `689076d62d7b0f3d28b278ccada0f963f254b9408f9e93389b350211b9c480c7`）；`policy-sources/2021-09-14-ie-isd-covid-extension-faq.pdf`（sha256 `54c89d67658cfa25371dcfb2235658ae034e5b95b00ba3b2f25f894cdeedebff`）；`policy-sources/2021-12-06-ie-isd-covid-faq-dec-2021.pdf`（sha256 `5e17bf9607d586bbb883e8e68d1562622552d31b1fa572097169bfb6517ac488`）；`policy-sources/2022-05-27-ie-doj-statement-post-31-may-2022.html`（sha256 `a1712fd605db64dda834cfddb37ea31f61d6dd9944b8ad91098a125ffa29e2c4`） | archived；dynamic（`policy-sources/2021-12-06-ie-isd-covid-faq-dec-2021.pdf`：官方地址已返回 404，无法联网核对，快照取自 Internet Archive 对官方地址的原样存档，按登记备注人工核对） |
| SRC-568 | PARLIAMENT | Dáil Éireann 书面答复（司法部长）：2021-03-03 PQ 688 [11755/21]（自动延期期间在原许可计入时计入入籍居住）；2021-09-21 PQ 488 [44641/21]（2020-03-20 持有效且可计入的许可、依靠八次延期的，至 2022-01-15 的延期期间计入入籍）；2022-03-08 PQ 455 [12988/22]（九次延期至 2022-05-31，延期期间计入 long term residence）。经 Oireachtas 官方开放数据 API 取得 Akoma Ntoso XML | https://data.oireachtas.ie/akn/ie/debateRecord/dail/2021-03-03/writtens/mul@/dbsect_601.xml ；https://data.oireachtas.ie/akn/ie/debateRecord/dail/2021-09-21/writtens/mul@/dbsect_423.xml ；https://data.oireachtas.ie/akn/ie/debateRecord/dail/2022-03-08/writtens/mul@/dbsect_422.xml | 2021-03-03；2021-09-21；2022-03-08 | 2026-11-29 | `policy-sources/2021-03-03-ie-pq-688-covid-extension-reckonable.xml`（sha256 `5454321b0b55ec7b98ff7b9984fc251574ab1b19fc6d01473372ef11ff7e3f59`）；`policy-sources/2021-09-21-ie-pq-488-covid-extension-naturalisation.xml`（sha256 `9d258f112405c63cb5caa4797f38dad5a65b38a2586508ad6acf5706ac0ddb52`）；`policy-sources/2022-03-08-ie-pq-455-covid-extension-ltr.xml`（sha256 `20d52e931961fe9e56974ed8fa7b1d7a3b5575e38cf60e57bc47e86eb7e56164`） | archived |
| SRC-569 | GUIDANCE | ISD：Form 8（CTZ3）成年人入籍申请表 Version 7.2 Oct 23（PDF 31 页）：p5 受扶养子女可由父母许可覆盖至 23 岁 | https://www.irishimmigration.ie/wp-content/uploads/2023/10/FORM8-CTZ3-Version-7.2-Oct2023.pdf | 2023-10-16（PDF 创建日） | 2026-11-29 | `policy-sources/2023-10-16-ie-isd-form8-ctz3.pdf`（sha256 `944557ed2d3f1e36745f17ed352b73eaf2f29a6c057878154417cc4db03b8376`） | archived |
| SRC-570 | GUIDANCE | IRCC 操作指引：免除家庭类与 SCLPC 类申请人 IRPR s.117(9)(d)／s.125(1)(d) 排除的公共政策（2019 年起的试点，最后一期 2023-09-10 至 2026-09-10，2026-09-11 起失效） | https://www.canada.ca/en/immigration-refugees-citizenship/corporate/publications-manuals/operational-bulletins-manuals/permanent-residence/non-economic-classes/family-class-spouse/pilot-exempt-r117-r125.html | 2026-11-26 | 2026-11-29 | `policy-sources/2026-11-29-ca-family-r117-public-policy.html`（sha256 `15796aa6fabab9c597112a4c100eb00f44d166140cf3fa47a7523dac08ac0068`） | archived |
| SRC-571 | LAW | Ontario Regulation 422/17（General，Ontario Immigration Act, 2015）e-Laws 合订本：consolidation period 2026-06-25 起，e-Laws currency date 2026-11-25，last amendment O. Reg. 204/26；浏览器核对 | https://www.ontario.ca/laws/regulation/170422 | 2026-11-25 | 2026-11-29 | —（e-Laws 要靠 JavaScript 渲染，命令行取不到；协调员 2026-11-29 在浏览器里核对，不存快照字节） | dynamic（只能在浏览器里访问） |
| SRC-575 | GUIDANCE | 新西兰：INZ Australian Resident Visa（澳大利亚公民与永久居民到埠获发的居民签证） | https://www.immigration.govt.nz/visas/australian-resident-visa/ | 页面无版本日 | 2026-11-29；2026-12-21 刷新 | `policy-sources/2026-12-21-nz-inz-australian-resident-visa.html`（sha256 `f931eab1c0c1857d3fe78dbf87e434095bd354c14729948e764c4899a7d18e1d`） | archived |
| SRC-590 | PARLIAMENT | Dáil Éireann 书面答复（司法、内政与移民部国务部长）：2026-02-10 PQ 782 [9192/26]（"It is existing policy that temporary immigration permissions do not count towards reckonable residence"，拟修法明确排除临时保护）；2026-10-01 PQ 385 [69667/26]（"Existing policy is that … time spent in the State on the basis of temporary protection … is not reckonable for naturalisation purposes. The legislation will be clarified to reflect this position."）。经 Oireachtas 官方开放数据 API 取得 XML | https://data.oireachtas.ie/akn/ie/debateRecord/dail/2026-02-10/writtens/mul@/dbsect_557.xml ；https://data.oireachtas.ie/akn/ie/debateRecord/dail/2026-10-01/writtens/mul@/dbsect_322.xml | 2026-02-10；2026-10-01 | 2026-11-29；2026-12-13 刷新 | `policy-sources/2026-02-10-ie-pq-782-temporary-protection-citizenship.xml`（sha256 `4414e03b74322d3491a6f24dd86d342314fb7fd21ba735bb711581b58b844a52`）；`policy-sources/2026-12-12-ie-pq-385-temporary-protection-reckonable.xml`（sha256 `5c3b7d658ad249540ec8462561ce722a3d59dc6c3298861fbf8082b3f5731664`） | archived |
| SRC-826 | PARLIAMENT | Irish Nationality and Citizenship (Amendment) Bill 2026（2026 年第 122 号，2026-12-14 提交众议院，As initiated，14 页）、Explanatory Memorandum（7 页）；司法、内政与移民部 Regulatory Impact Analysis（2026 年 11 月，14 页）。尚未成为法律 | https://data.oireachtas.ie/ie/oireachtas/bill/2026/122/eng/initiated/b12226d.pdf ；https://data.oireachtas.ie/ie/oireachtas/bill/2026/122/eng/memo/b12226d-memo.pdf ；https://assets.gov.ie/static/documents/5123558d/Irish_Nationality_and_Citizenship_Amendment_Bill_2026_-_Regulatory_Impact_Analysis.pdf | 2026-12-14；影响分析 2026-11 | 2026-12-22 | `policy-sources/2026-12-14-ie-bill-122.pdf`（sha256 `77e65a298adf243720a94910ce9ef1126c711e7caa714d781b038215f9a622e5`）；`policy-sources/2026-12-14-ie-bill-122-memo.pdf`（sha256 `5a471ffbbbdfca00f7c5bb77965931fb3e6c5b3ff872e24dc6b39eb5a2b68d2d`）；`policy-sources/2026-12-14-ie-bill-122-ria.pdf`（sha256 `54dd37fbf7b7628ce65e2924705e603be09ed6bc943ab654c7e6f2d7531cb40d`） | archived |
| SRC-827 | PARLIAMENT | Dáil Éireann 议事记录：SRC-826 法案二读。2026-12-15 部长逐条介绍；2026-12-16 部长答辩并表决，二读通过（Tá 125、Níl 26、Staon 0）。Oireachtas 官方开放数据的整日 XML，两天都在 dbsect_17 | https://data.oireachtas.ie/akn/ie/debateRecord/dail/2026-12-16/debate/mul@/main.xml ；https://data.oireachtas.ie/akn/ie/debateRecord/dail/2026-12-15/debate/mul@/main.xml | 2026-12-15；2026-12-16 | 2026-12-22 | `policy-sources/2026-12-16-ie-dail-ina-bill-second-stage.xml`（sha256 `b21b72c6bd13e53ef20a583e923af6db10cfcb6f1724512b6bfc8ef19a26fc86`）；`policy-sources/2026-12-15-ie-dail-ina-bill-second-stage.xml`（sha256 `3ab59a751335f83d6cfaacbe88e8ebbe7a0dceed34b43cde0e435700e06ef520`） | archived |
| SRC-828 | PARLIAMENT | 爱尔兰 Working Family Payment 每周收入限额。2027 年：Social Welfare Bill 2026（2026 年第 105 号，众议院委员会修正本，32 页）s10，2027-01-01 施行，2026-12-16 两院通过、待总统签署；社会保障部 Budget 2027 页列同样的数。2026 年：Social Welfare and Automatic Enrolment Retirement Savings System (Amendment) Act 2025（2025 年第 19 号法）s9 | https://data.oireachtas.ie/ie/oireachtas/bill/2026/105/eng/ver_a/b105a26d.pdf ；https://www.gov.ie/en/department-of-social-protection/publications/budget-2027/ ；https://www.irishstatutebook.ie/eli/2025/act/19/enacted/en/print | 2026-11-25；2026-10-02（10-09 更新）；2025-12-23 | 2026-12-22 | `policy-sources/2026-11-25-ie-social-welfare-bill-105a.pdf`（sha256 `277ce9e9b5f3b0f39ec2fd12bb5dbe4d7cc9c24eb0f9424010983bc37735095d`）；`policy-sources/2026-10-09-ie-dsp-budget-2027.html`（sha256 `85116e45a7c48d96a1c95affbc2e23f4e0e350de0095bce38862fa49a1271e9a`）；`policy-sources/2025-12-23-ie-act-19-2025.html`（sha256 `516d3fb4cc89af15ed81a3045ea7f6b3f75ec3ef4407de51a535ccfe465de484`） | archived |
| SRC-829 | PARLIAMENT | Dáil Éireann 书面答复（企业、旅游与就业部国务部长）：2026-12-15 PQ 318 [89822/26]，就业许可最低报酬 2027 年的上调不在 2027 年 1 月实施。经 Oireachtas 官方开放数据 API 取得 XML | https://data.oireachtas.ie/akn/ie/debateRecord/dail/2026-12-15/writtens/mul@/dbsect_296.xml | 2026-12-15 | 2026-12-22 | `policy-sources/2026-12-15-ie-pq-318-mar-2027.xml`（sha256 `a6422fda3fa863f83e192890aa285e182eb88359f7728a9ca422a03946de828a`） | archived |
| SRC-600 | LAW | 澳大利亚 · Migration Amendment (Onshore Application Charge and Other Measures) Regulations 2026（F2026L01607，2026-11-28 生效）及其 Explanatory Statement：reg 1.03 新增 onshore application charge 定义，reg 2.12C(10)–(11) 按递交时所在地、签证类别和第一期费用分项加收 $1,500 | https://www.legislation.gov.au/F2026L01607/asmade/2026-11-27/text/original/epub/OEBPS/document_1/document_1.html ；https://www.legislation.gov.au/F2026L01607/asmade/2026-11-27/es/original/epub/OEBPS/document_1/document_1.html | 2026-11-26（签署）；登记 2026-11-27 | 2026-11-29 | `policy-sources/2026-11-29-au-f2026l01607-onshore-application-charge.html`（sha256 `b3cb88d22961fbe9ab517be3111a34d4f5ca7962ecf8422a0da1f871fc829e9d`）；`policy-sources/2026-11-29-au-f2026l01607-explanatory-statement.html`（sha256 `570b96285832b34e95db9f32c8497f58c70201c173a5ee840419ec4e14d8c89e`） | archived |
| SRC-601 | LAW | 澳大利亚 · Migration Amendment (Ballots for Second and Third Working Holiday Maker Applications and Other Measures) Regulations 2026（F2026L01609，2026-11-28 生效）及其 Explanatory Statement：修订第二、三次 417／462 签证的抽签要求及第二次申请的指定工作最低期限，废止已失效的 COVID-19 条款 | https://www.legislation.gov.au/F2026L01609/asmade/2026-11-27/text/original/epub/OEBPS/document_1/document_1.html ；https://www.legislation.gov.au/F2026L01609/asmade/2026-11-27/es/original/epub/OEBPS/document_1/document_1.html | 2026-11-26（签署）；登记 2026-11-27 | 2026-11-29 | `policy-sources/2026-11-29-au-f2026l01609-whm-ballots.html`（sha256 `13d059f119c508195efd65f36c9439f440dae0710648d9fa703907a4ed9628ec`）；`policy-sources/2026-11-29-au-f2026l01609-explanatory-statement.html`（sha256 `e348cb2a83aa84cb4e27285d13489b024d5c313f4ab8be131e580f591ad2c8c0`） | archived |
| SRC-630 | GUIDANCE | 日本 · 出入国在留管理庁「永住者の在留資格の取消しに関するガイドライン」（令和８年１０月１日策定，PDF 11 页，与 HTML 页同文）：入管法第22条の4第1項第8号（入管法上の義務、故意に公租公課の支払をしないこと）、第9号（特定の刑罰法令違反による拘禁刑）的解释与事例，第22条の6 职权变更与取消的判断 | https://www.moj.go.jp/isa/content/001416944.pdf ；https://www.moj.go.jp/isa/11_00118.html | 2026-10-01 | 2026-11-29 | `policy-sources/2026-11-29-jp-isa-pr-revocation-guideline.pdf`（sha256 `017f5f61a1af516eeb832e59c8b0313e0f1a795f88882ecfd225fa7fcc49ede2`）；`policy-sources/2026-11-29-jp-isa-pr-revocation-guideline.html`（sha256 `eb6139af971a231bb4f72ffaea87ca84da950f6739e59ad58d68e0dc9b5d79b8`） | archived |
| SRC-631 | GUIDANCE | 日本 · 出入国在留管理庁「永住許可制度の適正化Q＆A」（Q1–Q17：永住許可要件の明確化、取消事由の追加、職権による在留資格の変更、取消しの手続） | https://www.moj.go.jp/isa/immigration/faq/kanri_qa_00003.html | 页面无日期 | 2026-11-29 | `policy-sources/2026-11-29-jp-isa-pr-reform-qa.html`（sha256 `3240a7ee2a40fe229142803bb74918c378b538aeedd550f5822ebf54af356fe5`） | archived |
| SRC-650 | LAW | 美国 J-1／J-2 交流访问者两年本国居住要求（INA § 212(e)）的国务院法规与 FAM：22 CFR 40.202（受约束者不得申请或取得移民签证及 H、K、L 非移民签证，除非已满足或获豁免）、22 CFR 41.63（两年要求与豁免程序）；9 FAM 302.13-2（适用范围、J-2 家属、豁免途径；CT:VISA-3008，2024-12-09） | https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-22.xml?section=40.202 ；https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-22.xml?section=41.63 ；https://fam.state.gov/FAM/09FAM/09FAM030213.html | eCFR 2026-11-19；9 FAM 302.13 2024-12-09 | 2026-11-29；2026-12-22 加国务院豁免说明页 | `policy-sources/2026-11-19-us-ecfr-22cfr40.202.xml`（sha256 `33f1ad63c750a036b80b157fa76672fa6bb5d022f3af7dfe136f75975c7d49c5`）；`policy-sources/2026-11-19-us-ecfr-22cfr41.63.xml`（sha256 `9317b524b46a223f6fd351c310203ae7a99700ce8788977677d0b6fe2b095df0`）；`policy-sources/2026-11-29-us-9fam302.13.html`（sha256 `7a94238bbb2fba0750a72f629ef39da300d3d21157519a884f6fbd4890afc129`）；`policy-sources/2026-12-22-us-state-exchange-waiver.html`（sha256 `7f213f5d520fac873105386a8d84617def20389ba96b944c8a73adc97ec10094`） | archived；dynamic（`policy-sources/2026-12-22-us-state-exchange-waiver.html`：travel.state.gov 对脚本请求返回 HTTP 403，需在浏览器中核对） |
| SRC-651 | LAW | 国务院新版 Exchange Visitor Skills List，89 FR 97693–97694（PDF pp1–2 为日期及旧清单过渡口径） | https://www.govinfo.gov/content/pkg/FR-2024-12-09/pdf/2024-28718.pdf | 2024-12-09 | 2026-12-01 | `policy-sources/2024-12-09-us-exchange-visitor-skills-list.pdf`（sha256 `c5437bcacf8c85fe7b1b4c4b0520fafb27e77c340730070f31231c1008a26bd7`） | archived |
| SRC-652 | GUIDANCE | 国务院 9 FAM 504.11-2(A)、504.11-4(A)–(C)：移民签证正式申请、INA § 212(e) 拒签及重新审查。504.11-4(A) 和 (C) 引 22 CFR 42.81(e) | https://fam.state.gov/FAM/09FAM/09FAM050411.html | 各段更新日期见快照 | 2026-12-01 | `policy-sources/2026-12-01-us-9fam504.11.html`（sha256 `184e6a964267a4e3f887bdfa21f3a8d971e5dc454b4b0d018dad2bc35972a3f1`） | archived |
| SRC-653 | LAW | Mutual Educational and Cultural Exchange Act of 1961，Pub. L. 87-256 § 109(b)–(c)，75 Stat. 534–535（PDF pp8–9，批准日见 p12）；26 FR 9549–9550（PDF pp23–24），旧 22 CFR §§41.91(d)、42.91(c) 追溯至 1961-09-21，列旧交流身份过渡条件；28 FR 1630–1633（PDF pp8–11），旧 22 CFR §§63.1(g)、63.6–63.8 | https://www.govinfo.gov/content/pkg/STATUTE-75/pdf/STATUTE-75-Pg527.pdf ；https://www.govinfo.gov/content/pkg/FR-1961-10-10/pdf/FR-1961-10-10.pdf ；https://www.govinfo.gov/content/pkg/FR-1963-02-21/pdf/FR-1963-02-21.pdf | 1961-09-21；1961-10-10、1963-02-21（配套法规公布） | 2026-12-01；2026-12-03 | `policy-sources/1961-09-21-us-pl87-256-exchange-visitor.pdf`（sha256 `be10c800baabce51ada8dc998cd5f6b0f6fa73326b81ef608a5fa6e876f1a05d`）；`policy-sources/1961-10-10-us-fr-41-91-42-91.pdf`（sha256 `d1f35e2d5accf31406338cb5845684119784766b29aa77ce2191352b985531ec`）；`policy-sources/1963-02-21-us-fr-exchange-residence.pdf`（sha256 `5a1faea0b006b3779e6b1b7abb1770431ac5af11472d995d012650de8b20ad94`） | archived |
| SRC-654 | LAW | 国务院修订 22 CFR § 40.202(b)，71 FR 34519、34521（PDF pp1、3，生效日及修订指令 18），现行文本将豁免机关写作国土安全部长 | https://www.govinfo.gov/content/pkg/FR-2006-06-15/pdf/E6-8165.pdf | 2006-06-15 | 2026-12-01 | `policy-sources/2006-06-15-us-fr-22cfr40.202-dhs.pdf`（sha256 `ec609307cc5f5c9f7cc94ed5e8c4fea5368baede422e9925decf7052a9ee3457`） | archived |
| SRC-655 | PARLIAMENT | 萨克森-安哈尔特州议会：Drs. 8/3609（AfD 议会党团动议，2024-01-16，2 页，引述内政与体育部 2023-11-29 致县市国籍机关的 Hinweis，Az. 34-11007-1/5/67595/2023，附于 2021-08-27 入籍 Erlass，Az. 34.31-11007-1，建议在交付入籍证书前请申请人签署承认以色列生存权的个人声明）；Stenografischer Bericht 8/58（2024-01-26 全会，110 页，TOP 7 辩论，含州内政部长发言） | https://www.landtag.sachsen-anhalt.de/fileadmin/files/drs/wp8/drs/d3609aan.pdf ；https://www.landtag.sachsen-anhalt.de/fileadmin/files/plenum/wp8/058stzg.pdf | 2024-01-16；2024-01-26 | 2026-11-29 | `policy-sources/2024-01-16-de-lt-st-drs-8-3609.pdf`（sha256 `5672b12bbfca67ba0a9d103b2c4f858639ecd6482e9189c4369ff62cdb885efa`）；`policy-sources/2024-01-26-de-lt-st-stenber-8-58.pdf`（sha256 `e6a1379236f6d7979d6ffac3cb3dac9a3acdffcef1319715b49fbee911b3243e`） | archived |
| SRC-656 | PARLIAMENT | 勃兰登堡州议会：Plenarprotokoll 8/18（2025-07-17，141 页，州内政部长称 2025 年 6 月初起承认以色列生存权是入籍条件）；Plenarprotokoll 8/19（2025-09-24，州总理府部长确认这项安排经州总理与内政部长协调）；Plenarprotokoll 8/20（2025-09-25，议员称执行情况尚未澄清） | https://www.parlamentsdokumentation.brandenburg.de/parladoku/w8/plpr/18.pdf ；https://www.parlamentsdokumentation.brandenburg.de/parladoku/w8/plpr/19.pdf ；https://www.parlamentsdokumentation.brandenburg.de/parladoku/w8/plpr/20.pdf | 2025-07-17；2025-09-24；2025-09-25 | 2026-11-29 | `policy-sources/2025-07-17-de-lt-bb-plpr-8-18.pdf`（sha256 `c08a996512d90ad7b82dde20c470702a268d0ee9e97954833dff238e40bf4e5c`）；`policy-sources/2025-09-24-de-lt-bb-plpr-8-19.pdf`（sha256 `ba9dddc9bc1593e0ca72fa96f04459503ee5a01791559a7136524e5677344834`）；`policy-sources/2025-09-25-de-lt-bb-plpr-8-20.pdf`（sha256 `f14b073d6eea2db40cce1a6017fdad52ba39aceb7b025a9f142c2b512c61a6cc`） | archived |
| SRC-657 | GUIDANCE | 萨克森-安哈尔特州驻联邦代表处：第 1041 次 Bundesrat 会议说明 TOP 2（PDF p22）确认书面声明、建议用语与拒签后果 | https://lv.sachsen-anhalt.de/fileadmin/Bibliothek/Politik_und_Verwaltung/Landesvertretung/LV/Bundesrat_Erlaeuterungen_Ergebnisse/2024/Erlaeuterungen_der_Vertretung_des_Landes_Sachsen-Anhalt_beim_Bund_zum_1041._BR.pdf | 2024-02-02 | 2026-12-01 | `policy-sources/2024-02-02-de-st-1041-bundesrat.pdf`（sha256 `b033ec77fbef5bd6554a90364b88650da748769bdbf9392f31c32680459998d4`） | archived |
| SRC-658 | GUIDANCE | 北莱茵-威斯特法伦州诺伊斯市入籍声明签字表（p1，明列 StAG § 10 Abs. 1 Satz 1 Nr. 1a） | https://serviceportal-neuss.de/suche/-/egov-bis-detail/dokument/1562161/download?_9_WAR_vrportlet_priv_r_p_action=bisview-dienstleistung-show | 表格未标日期 | 2026-12-01 | `policy-sources/2026-12-01-de-neuss-israel-declaration.pdf`（sha256 `b9274ab0055a8af54a4e63cb3a3c411808dbe7e9dccbe1c3e6773bbaeaea0497`） | archived |
| SRC-659 | GUIDANCE | 国务院交流访问者豁免 FAQ，Exchange Visitors not returning to their home countries：项目结束后应本国政府要求在美国或第三国服务的时间可能计入，由 Waiver Review Division 核实 | https://travel.state.gov/content/travel/en/us-visas/study/exchange/waiver-of-the-exchange-visitor/exchange-waiver-faqs.html | 页面无版本日 | 2026-12-22 | `policy-sources/2026-12-22-us-state-exchange-waiver-faqs.html`（sha256 `cf27288ab9a366ba5f7d6ee84388f0a1a761792577bc83cdd16073823dc05998`） | archived；dynamic（travel.state.gov 对脚本请求返回 HTTP 403，需在浏览器中核对） |
| SRC-660 | GUIDANCE | MII《Guide des procédures d’immigration》第 3 章 3.9 节 Programme de sélection des travailleurs qualifiés（封面 2026-10-21，PDF 生成于 2026-12-10，共 41 页）：§6.5.7.3 认可的全法语中学文凭视为听说读写 Échelle 9 级 | https://cdn-contenu.quebec.ca/cdn-contenu/adm/min/immigration/publications-adm/gpi/02_GPI_ch3_sect1_PSTQ.pdf | 2026-10-21 | 2026-11-29；2026-12-13 刷新 | `policy-sources/2026-12-10-ca-quebec-gpi-pstq.pdf`（sha256 `606d985046abc7e4269d8c39548a0d531ce6c5d5a4f79682253ce566b41c5a47`） | archived |
| SRC-661 | GUIDANCE | MIFI 信息公开答复 29342 与 PSTQ 问答，PDF 第 1、3、19 页 | https://cdn-contenu.quebec.ca/cdn-contenu/adm/min/immigration/publications-adm/acces-information/demandes-acces/2025/29342.pdf | 2025-07-29 | 2026-12-01 | `policy-sources/2026-12-01-ca-quebec-mifi-pstq-disclosure-29342.pdf`（sha256 `4839acc723ce80b6b72c9a3d34441be0ece544ed3be923f5df5c966937c61267`） | archived |
| SRC-662 | GUIDANCE | 加拿大移民与难民委员会（IRB）《Sponsorship Appeals》第 7 章，第 5 页及注 29 | https://irb-cisr.gc.ca/en/legal-policy/legal-concepts/Documents/SpoPar07_e.pdf#page=5 | 2008-01-01 | 2026-12-01 | `policy-sources/2008-01-01-ca-irb-sponsorship-appeals-ch7.pdf`（sha256 `f5ae3289712cd466f02cc185c5627d49cc40bc71f2a3376bfb83e5a5e37b7a2a`） | archived |
| SRC-830 | GUIDANCE | 魁省移民与融合部（MII）《Majoration des droits exigibles pour les services du Ministère》2027 年费用表（1 页，2026、2027 两年并列），2027-01-01 生效；附 2026-12-21 公告；《Gazette officielle du Québec》第 1 部分 2026-12-26 第 52 期的正式通知（费用与移民条例附件 B、C、D 的 2027 年数额） | https://cdn-contenu.quebec.ca/cdn-contenu/immigration/publications/fr/TAB_frais_2027.pdf ；https://www.quebec.ca/nouvelles/actualites/details/majoration-droits-exigibles-services-ministere-immigration-integration-mii-73625 ；https://www.publicationsduquebec.gouv.qc.ca/fileadmin/gazette/pdf_encrypte/avis_juridiques/2652.pdf | 2026-12-21；公报 2026-12-26 | 2026-12-22；公报 2026-12-29 | `policy-sources/2026-12-21-ca-quebec-frais-2027.pdf`（sha256 `fd29b64d65d8438c2f0a78359be799205bc49c3cd673016212a8f6ad5cb6c019`）；`policy-sources/2026-12-21-ca-quebec-majoration-2027.html`（sha256 `b93a7e0259fee0cc875dd347b4effe07532f09a04b6224f7a3ccac57cd6be128`）；`policy-sources/2026-12-26-ca-quebec-gazette-52.pdf`（sha256 `5392052e4e51b4c8ce8e6d9c99b7b8c1c409323640a9a58a11d054628ee64906`） | archived |
| SRC-831 | LAW | 加拿大公报第一部分 · Minimizing the Risk of Exposure to Ebola Disease in Canada Order (Immigration Applications and Documents)（P.C. 2026-500）及第 3 号修订令，有效期到 2027-02-25 | https://gazette.gc.ca/rp-pr/p1/2026/2026-06-13/html/order-decret-eng.html ；https://gazette.gc.ca/rp-pr/p1/2026/2026-12-05/html/notice-avis-eng.html | 2026-06-13；2026-12-05 | 2026-12-22 | `policy-sources/2026-06-13-ca-gazette-ebola-order.html`（sha256 `ae614d1b34ada4d9de2d448e8ddeb77b09d75591cc7090fda68648a83552d2aa`）；`policy-sources/2026-12-05-ca-gazette-ebola-order-3.html`（sha256 `c1a334ca1a88513a29b4080c6f515f9905eab6ef0ab56c51bc0ee046869850db`） | archived |
| SRC-832 | GUIDANCE | IRCC 2025–2026 Fees Report，表 2（入籍各项费用与每年调整的范围） | https://www.canada.ca/en/immigration-refugees-citizenship/corporate/publications-manuals/fees-report/2025-2026.html | 2026-11-06 | 2026-12-22 | `policy-sources/2026-11-06-ca-ircc-fees-report-2025-2026.html`（sha256 `2e97890c2549dc0b705422ddde2d5feed0b34f293610285b6ae31f5ab34cf81b`） | archived |
| SRC-833 | LAW | IRCC Express Entry 各轮邀请：轮次一览（类别、人数、最低分、并列时间）与每轮部长指令全文 | https://www.canada.ca/en/immigration-refugees-citizenship/corporate/mandate/policies-operational-instructions-agreements/ministerial-instructions/express-entry-rounds.html ；https://www.canada.ca/content/dam/ircc/documents/json/ee_rounds_123_en.json ；https://www.canada.ca/content/dam/ircc/documents/json/ee_rounds_4_en.json | 2026-12-14（一览页）；2026-12-17（数据） | 2026-12-22 | `policy-sources/2026-12-14-ca-ee-rounds-list.html`（sha256 `85e50e99c10f5fb4d7774cdc0ba78e26236c1edf24ba8b2476e3bd63c70d4d2c`）；`policy-sources/2026-12-17-ca-ee-rounds.json`（sha256 `5e387b915a3cdd6d4781881cc867edd31546b068804b93455a6f4ab65d49c9db`）；`policy-sources/2026-12-17-ca-ee-round-instructions.json`（sha256 `1064a2af76579f9d0e1ea2432bba565a74dfe9d9a0063fc3ec19161e01f4d041`） | archived；dynamic（`policy-sources/2026-12-17-ca-ee-rounds.json`、`policy-sources/2026-12-17-ca-ee-round-instructions.json`：每一两周开一轮，数据随之更新，按 docs/versioning.md §2.2 每周人工看新轮次） |
| SRC-834 | GUIDANCE | 魁省 MII《Guide des procédures d’immigration》第 3 章 3.1 节 Regroupement familial（封面 Mars 2026，共 42 页），§6.3.4 担保人的财力审核；附《Règlement sur l’immigration au Québec》arts. 76–79、112 的公布文本（Gazette officielle 第 2 部分 2018-07-18 第 29 期） | https://cdn-contenu.quebec.ca/cdn-contenu/adm/min/immigration/publications-adm/gpi/GPI_ch3_sect6_Regroupement_familial.pdf ；https://www.publicationsduquebec.gouv.qc.ca/fileadmin/gazette/pdf_encrypte/gaz_entiere/1829-F.pdf | 2026-03-03；2018-07-18 | 2026-12-22 | `policy-sources/2026-03-03-ca-quebec-gpi-family.pdf`（sha256 `3da8168e66188ece060a6078c556ed6eb25a0c242a659e982015dc544548448d`）；`policy-sources/2018-07-18-ca-quebec-gazette-29.pdf`（sha256 `b51435e518f1829617f4a8b4d7668ee931337ad82d516150dd454ef51e8a46d4`） | archived |
| SRC-856 | GUIDANCE | 魁省 MII《Note sur les procédures d’immigration》NPI n° 2025-001：Indexation des barèmes（移民条例附件 B、C、D 的 2026 年数额，3 页），2026-01-01 至 2026-12-31 有效；同一编号的 2025 年版（3 页），2025-01-01 至 2025-12-31 有效；附各年 NPI 的目录页 | https://cdn-contenu.quebec.ca/cdn-contenu/adm/min/immigration/publications-adm/gpi/npi/2026/NPI_2025-001_Indexation_Baremes_2026.pdf ；https://cdn-contenu.quebec.ca/cdn-contenu/adm/min/immigration/publications-adm/gpi/npi/2025/NPI_2025-001.pdf ；https://www.quebec.ca/gouvernement/ministeres-organismes/immigration/publications/guide-procedures-immigration/notes-procedures-immigration | PDF 2025-12-15；2025 年版自 2025-01-01 适用；目录页 2026-12-15 | 2026-12-24；2025 年版 2026-12-30 | `policy-sources/2025-12-15-ca-qc-npi-2025-001-baremes-2026.pdf`（sha256 `ab45214e855ff1f7e03098029f36af336462cceb3bf96564f5c1a914b4951afd`）；`policy-sources/2024-12-30-ca-qc-npi-2025-001-baremes-2025.pdf`（sha256 `a16cdc579c7c3600119b996271a4ee5fa9b1a5901457d2b66698ad410cd650b2`）；`policy-sources/2026-12-24-ca-qc-npi-index.html`（sha256 `ce62ac266fcf24f76d9f821f91524d95d811fd9d51f070f1d970a2f263c3771b`） | archived |
| SRC-680 | LAW | 澳大利亚 · Migration Regulations 1994，Compilation 293（F2026C01242，卷 1–4）和 Federal Register 的版本目录；修订条例 Migration Amendment (Points Test Reform) Regulations 2026（F2026L01742）正文与 Explanatory Statement（Sch 1 Parts 1、3 自 2026-12-16、Part 2 自 2027-07-01 施行） | https://www.legislation.gov.au/F1996B03551/2026-11-13/2026-11-13/text/original/epub/OEBPS/document_1/document_1.html ；https://www.legislation.gov.au/F1996B03551/2026-11-13/2026-11-13/text/original/epub/OEBPS/document_2/document_2.html ；https://www.legislation.gov.au/F1996B03551/2026-11-13/2026-11-13/text/original/epub/OEBPS/document_3/document_3.html ；https://www.legislation.gov.au/F1996B03551/2026-11-13/2026-11-13/text/original/epub/OEBPS/document_4/document_4.html ；https://www.legislation.gov.au/series/f1996b03551?ctl00_MainContent_SeriesCompilations_RadGrid1ChangePage=10 ；https://www.legislation.gov.au/F2026L01742/asmade/2026-12-15/text/original/epub/OEBPS/document_1/document_1.html ；https://www.legislation.gov.au/F2026L01742/asmade/2026-12-15/es/original/epub/OEBPS/document_1/document_1.html | 2026-11-13（Compilation 293），版本目录随登记更新；F2026L01742 于 2026-12-10 签署、2026-12-15 登记 | 2026-12-01；2026-12-22 加 F2026L01742 | `policy-sources/2026-12-01-au-migration-regulations-c293-vol1.html`（sha256 `29ede794d693b1b2d34c9b0d9cd1033b5049ac64ff40314a27bb083d74e93df6`）、`policy-sources/2026-12-01-au-migration-regulations-c293-vol2.html`（sha256 `ad45a25a1bca160aa3d4e0cea673e6391149357c7990389a7e672d5d71f97387`）、`policy-sources/2026-12-01-au-migration-regulations-c293-vol3.html`（sha256 `7d8ba6dcb073af499d2730c87c8d5bf983624399f1ef781d56636759ca442a65`）、`policy-sources/2026-12-01-au-migration-regulations-c293-vol4.html`（sha256 `770085bb0ecd7d057236e839faf561a36777d6508b3347adf717c0b355e2fd65`）、`policy-sources/2026-12-01-au-migration-regulations-register.html`（sha256 `6c48d461952cb44c90f0c07e7354425ad311526d2511a5c6c32a74d7a2c9ee0d`）、`policy-sources/2026-12-15-au-points-test-reform-regs.html`（sha256 `1909afbf9d83c09643fd32948f867632fd1bacfc10f2ddf5a6e396891d565a9d`）、`policy-sources/2026-12-15-au-points-test-reform-es.html`（sha256 `58d39896369b5f307c9695e91314d053690287c827314610b2408d52a30951ee`） | dynamic（`policy-sources/2026-12-01-au-migration-regulations-register.html`：版本目录随登记更新） |
| SRC-681 | GUIDANCE | 澳大利亚 · Department of Home Affairs 的 No further stay waiver 指引和表格 1447 | https://immi.homeaffairs.gov.au/visas/already-have-a-visa/check-visa-details-and-conditions/waivers-and-permissions/no-further-stay-waiver ；https://immi.homeaffairs.gov.au/form-listing/forms/1447.pdf | 指引无固定版号，表格设计日 2024-09 | 2026-12-01；2026-12-02 重抓指引 | `policy-sources/2026-12-01-au-home-affairs-no-further-stay-waiver.html`（sha256 `f7ec18c37b466520b95479ac0aa6ef60796bf27c77799eb1e861d622b88304a7`）、`policy-sources/2026-12-01-au-no-further-stay-waiver-form.pdf`（sha256 `76481a647820df23efc2e26d0ed013e82c91841b7e14cf875241e71e0b79edd0`）；`policy-sources/2026-12-02-au-home-affairs-no-further-stay-waiver.html`（sha256 `d3c5c90fba6b6bf63541ad05d94929dfb87217f4ec111b1b96e13e7e46523cae`） | dynamic（`policy-sources/2026-12-01-au-home-affairs-no-further-stay-waiver.html`与 2026-12-02 重抓版均为动态发布的部门网页） |
| SRC-682 | LAW | 澳大利亚 · Migration (Skilling Australians Fund) Charges Regulations 2018，现行版本登记 | https://www.legislation.gov.au/F2018L01092/latest/details | 2024-12-07（Compilation 2） | 2026-12-01 | `policy-sources/2026-12-01-au-saf-charges-register.html`（sha256 `124b6f161ce4edfd39953e4f03b7294b07a6d0d83c8d5b6e43858080b5dbd8a1`） | dynamic（`policy-sources/2026-12-01-au-saf-charges-register.html`：现行版本登记页） |
| SRC-683 | LAW | 澳大利亚 · Australian Citizenship Regulation 2016，现行版本登记 | https://www.legislation.gov.au/F2016L01916/latest/details | 2026-07-01（Compilation 23） | 2026-12-01 | `policy-sources/2026-12-01-au-citizenship-regulation-register.html`（sha256 `7d3aad03a1e362900e96334353a508c6821f918ba5bebb33136aeac5e2609796`） | dynamic（`policy-sources/2026-12-01-au-citizenship-regulation-register.html`：现行版本登记页） |
| SRC-819 | GUIDANCE | 澳大利亚 · 内政部新闻页 New skilled visa points test: What you need to know：新打分的主要变化、已获邀与未获邀者的过渡安排、2027-04-02／2027-06-30／2027-07-01 三个日期 | https://www.homeaffairs.gov.au/news-subsite/Pages/2026-Dec/new-skilled-visa-points-test-what-you-need-to-know.aspx | 2026-12-15（页面 Last updated 15/12/2026） | 2026-12-22 | `policy-sources/2026-12-22-au-homeaffairs-points-test.html`（sha256 `1cc5f3abdc8d175340e1d01ee8470b9b3b9e28594a545599fe7d769125356cbd`） | archived |
| SRC-684 | PARLIAMENT | Dáil Éireann PQ 455 [12988/22]，书面答复 paras 5326–5329：COVID 自动延期沿用原许可条件，合格期间计入 Long Term Residency；重新取得 SRC-568 的同一 XML | https://data.oireachtas.ie/akn/ie/debateRecord/dail/2022-03-08/writtens/mul@/dbsect_422.xml | 2022-03-08 | 2026-12-01 | `policy-sources/2022-03-08-ie-pq-455-covid-extension-ltr.xml`（sha256 `20d52e931961fe9e56974ed8fa7b1d7a3b5575e38cf60e57bc47e86eb7e56164`） | archived |
| SRC-685 | GUIDANCE | 爱尔兰企业部旧就业许可公告汇编：2021-12-17 司法部延期公告及 2021-12-24 给雇主的通知 | https://enterprise.gov.ie/en/what-we-do/workplace-and-skills/employment-permits/latest-updates/archived-employment-permits-notices.html | 各条日期见正文 | 2026-12-01 | `policy-sources/2026-12-01-ie-dete-archived-employment-notices.html`（sha256 `f21c2f63a7821aa7820037bffb3fa47777a86ccda3649d14c6fa8af18bfcec44`） | archived |
| SRC-686 | POLICY | European Migration Network 爱尔兰联络点 2020 年移民与庇护年度报告，§3.3（PDF p77、印刷 p48）：确认第四次公告发布日期及自动延期沿用原条件 | https://emn.ie/wp-content/uploads/2022/07/ARM-2020-Ireland.pdf | 2022-07-20 | 2026-12-01 | `policy-sources/2022-07-20-ie-emn-migration-report-2020.pdf`（sha256 `63a673d787b9fcfdfc41c037b7d11a6c0d5a41deef728f874a5791471ba66354`） | archived |
| SRC-700 | LAW | 澳大利亚 · Visas Attracting a Non-Internet Application Charge 2016/099（IMMI 16/099，F2016L01779）及现行登记 | https://www.legislation.gov.au/F2016L01779/asmade/2016-11-18/text/original/pdf ；https://www.legislation.gov.au/F2016L01779/latest/details | 2016-11-18（登记及生效） | 2026-12-02 | `policy-sources/2026-12-02-au-immi-16-099-non-internet-charge.pdf`（sha256 `dd1802e9412dd5b55adc2d71fc86a677ca58907b978bf953cc990f201655fb05`）、`policy-sources/2026-12-02-au-immi-16-099-register.html`（sha256 `9491b762d75bb3e058f26ca442e90ebbe7902da86df21c953bce42b0fc790d18`） | dynamic（`policy-sources/2026-12-02-au-immi-16-099-register.html`：现行版本登记页） |
| SRC-705 | GUIDANCE | Immigration New Zealand · Request my information，Tell us what you need → I would like to request，个人出入境记录查询 | https://www.immigration.govt.nz/formshelp/request-personal-information-about-me | 页面无版本日 | 2026-12-02 | `policy-sources/2026-12-02-nz-inz-request-my-information.html`（sha256 `32f2256960a9535db968093f0e688c56256d179c14a41ed7fc75becb25b90454`） | archived |
| SRC-706 | GUIDANCE | 日本 · 出入国審査・在留審査Q&A Q41：日本語教育機関留学生的家族滞在赴日限制 | https://www.moj.go.jp/isa/immigration/faq/kanri_qa.html#q42 | 原页无日期 | 2026-11-23（2026-12-02 复核）；2026-12-11、2026-12-29 刷新 | `policy-sources/2026-12-29-jp-isa-immigration-qa.html`（sha256 `f59dfa7be66d695eaa178835beebf11f25bc52cbf7b94e042f4d9b3b6604dc54`） | archived |
| SRC-715 | LAW | Immigration Rules Appendix Finance（账户、连续持有证明、资助与贷款） | https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-finance | 2025-04-09 | 2026-12-02 | `policy-sources/2026-12-02-uk-immigration-rules-appendix-finance.html`（sha256 `28082be5f4c8d1435ce1f706df8f3c0fd1f414133863c570494461dd11c35b77`） | archived |
| SRC-716 | LAW | Statement of Changes to the Immigration Rules HC 1333，accessible HTML（Student 旧档，Implementation、APP ST3–ST5；APP ISL1 只改 Appendix Immigration Salary List 6131 行的条件措辞） | https://www.gov.uk/government/publications/statement-of-changes-to-the-immigration-rules-hc-1333-14-october-2025/statement-of-changes-to-the-immigration-rules-hc-1333-14-october-2025-accessible-version | 2025-10-14 | 2026-12-02 | `policy-sources/2026-12-02-uk-hc1333-statement-of-changes.html`（sha256 `783371d4347fd74b418e8fbe62b48d4c3d3f43bfef4afcd29dbc6b8934fc20f3`） | archived |
| SRC-730 | GUIDANCE | 葡萄牙 · AIMA 居留申请与续期通用表 Modelo 1（p1 `Venho requerer`）及国际保护 FAQ（Q11 p9、Q13 p10、Q14 pp11–12（团聚 Q14(a) p12）、Q15 p13、Q16 p14（PDF 物理页）） | https://aima.gov.pt/media/pages/documents/22249a7763-1752595470/modelo-1.pdf ；https://aima.gov.pt/media/pages/documents/65bdef72e3-1738778874/pi_portugues.pdf | 文件无版本日 | 2026-12-03 | `policy-sources/2026-12-03-pt-aima-modelo-1.pdf`（sha256 `44b965dd8dc821782a8e7af422996dfe1e2cd3060ed16547cc3651f404bb9d49`）；`policy-sources/2026-12-03-pt-aima-protecao-internacional-faq.pdf`（sha256 `f7a4f8db7f52d632495577db915fc672e2f4ebf7e8b643c0b6ffe64e8210287c`） | archived |
| SRC-731 | LAW | 葡萄牙 · Despacho n.º 10322/2025，n.º 2(a)(iv)–(v)、(vii)（p1）委托宣布失去国际保护、发给保护居留许可和取消一般居留许可等权限 | https://files.diariodarepublica.pt/2s/2025/09/167000000/0002100023.pdf | 2025-09-01 | 2026-12-03 | `policy-sources/2025-09-01-pt-despacho-10322-2025.pdf`（sha256 `5d640cac84fc03a9670ed693430fd699da3fff03087d4cc78f7b1b00371c0350`） | archived |
| SRC-732 | PARLIAMENT | 爱尔兰 · Dáil Éireann 书面答复 PQs 96–97 [78108/26、78106/26] para 2601、PQ 702 [79715/26] para 6839，及时续签雇员等待 IRP 时的留境与工作条件 | https://data.oireachtas.ie/akn/ie/debateRecord/dail/2026-11-04/writtens/mul@/dbsect_114.xml ；https://data.oireachtas.ie/akn/ie/debateRecord/dail/2026-11-10/writtens/mul@/dbsect_524.xml | 2026-11-04；2026-11-10 | 2026-12-03 | `policy-sources/2026-11-04-ie-pq-residency-permits.xml`（sha256 `91e0672f29bae135f221e5e995fb1a7019b94424e8bfdab55196ebea729fac02`）；`policy-sources/2026-11-10-ie-pq-residency-permits.xml`（sha256 `c8e930c7b4b05b48f271c2d760459553311de764f35f74ff5eeefad47db1cb66`） | archived |
| SRC-740 | GUIDANCE | Home Office · Financial requirement caseworker guidance（accessible HTML） | https://www.gov.uk/government/publications/financial-requirement-caseworker-guidance/financial-requirement-caseworker-guidance-accessible | v9.0，2025-09-12 发布给工作人员，2025-09-15 更新网页 | 2026-12-03 | `policy-sources/2026-12-03-uk-financial-requirement-caseworker-guidance.html`（sha256 `8a46e3a6c97ef646345457a9f6c2477ae3fd877f8867998e27791e079ef0acfe`） | archived |
| SRC-790 | GUIDANCE | Home Office · Dependent family members in work routes v20.0，Lead applicant immigration status、Parental relationship、Validity requirements – Settlement | https://www.gov.uk/government/publications/dependent-family-members-in-work-routes-immigration-staff-guidance/dependent-family-members-in-work-routes | 2026-08-03 | 2026-12-03 | `policy-sources/2026-12-03-uk-dependent-family-members-in-work-routes.html`（sha256 `17046d449444ad00771940d303050f41e3c888976e740da74078a068e64b71b6`） | archived |
| SRC-791 | LAW | Appendix Skilled Worker GOV.UK Content API，正文版本与变更记录 | https://www.gov.uk/api/content/guidance/immigration-rules/immigration-rules-appendix-skilled-worker | 2026-10-08（HC 584） | 2026-12-03 | `policy-sources/2026-12-03-uk-appendix-skilled-worker-content-api.json`（sha256 `070357cc447035d8fb57779d8774b87f277af03826d24245bc5a72d4ec868c28`） | archived |
| SRC-792 | LAW | Statement of Changes HC 813（web PDF），Implementation，物理 pp. 4–5（印刷 pp. 2–3） | https://assets.publishing.service.gov.uk/media/5f96d1b98fa8f543f2813d7d/CCS001_CCS1020373376-001_Statement_of_changes_in_Immigration_Rules__HC_813_Web_Accessible__1_.pdf | 2020-10-22 | 2026-12-03 | `policy-sources/2020-10-22-uk-hc-813.pdf`（sha256 `99632d2eb536292b585467ee2df5fa89e594d7c5f901c7950cd8a0bc4abddb25`） | archived |
| SRC-795 | POLICY | Federal Register 总统文件检索及 Presidential Determination No. 2025-13，90 FR 49005–49006。覆盖 10949 生效日至 2025 年末的公告引用结果 | https://www.federalregister.gov/api/v1/documents.json?conditions%5Bterm%5D=%22Proclamation+10949%22&conditions%5Btype%5D%5B%5D=PRESDOCU&conditions%5Bpublication_date%5D%5Bgte%5D=2025-06-09&conditions%5Bpublication_date%5D%5Blte%5D=2025-12-31&per_page=100 ；https://www.govinfo.gov/content/pkg/FR-2025-10-31/pdf/2025-19752.pdf | 2025-06-09 至 2025-12-31 | 2026-12-03 | `policy-sources/2025-12-31-us-fr-proclamation-10949-search.json`（sha256 `5792e59d6a22d33ccd459cc8c060bb1bac4b5e9e6b11d0ffcb362aa8b2379f04`）；`policy-sources/2025-10-31-us-fr-refugee-determination.pdf`（sha256 `0c21c9f15efdb782dec6a36f2fcc83f36838bcee24e9ba7184dd8aaf597d23a3`） | archived |
| SRC-796 | LAW | Pub. L. 91-225 §2，84 Stat. 116–117（PDF pp1–2）；国务院 35 FR 6124–6126，22 CFR 41.91(d)、42.91(c) | https://www.govinfo.gov/content/pkg/STATUTE-84/pdf/STATUTE-84-Pg116.pdf ；https://www.govinfo.gov/content/pkg/FR-1970-04-15/pdf/FR-1970-04-15.pdf | 1970-04-07；1970-04-15 | 2026-12-03 | `policy-sources/1970-04-07-us-pl91-225-212e.pdf`（sha256 `d177ece9655ba7a0fd09d8ba561cfc81c6f70210627bb6165dd5dbf85a182f6f`）；`policy-sources/1970-04-15-us-fr-41-91-42-91.pdf`（sha256 `d74ed7a51c7c689e93a6c7b8c1eae266ace7173e5bbb0ebb6254b12be9a04f66`） | archived |
| SRC-797 | LAW | Pub. L. 94-484 §601(c)、(f)，90 Stat. 2301、2303；Pub. L. 95-83 §307(q)(3)–(4)，91 Stat. 395；国务院 43 FR 13504–13508，旧 22 CFR §§63.13(a)(8)–(9)、63.31(a)(1) | https://www.govinfo.gov/content/pkg/STATUTE-90/pdf/STATUTE-90-Pg2243.pdf ；https://www.govinfo.gov/content/pkg/STATUTE-91/pdf/STATUTE-91-Pg383.pdf ；https://www.govinfo.gov/content/pkg/FR-1978-03-31/pdf/FR-1978-03-31.pdf | 1976-10-12；1977-08-01；1978-03-31 | 2026-12-03 | `policy-sources/1976-10-12-us-pl94-484-212e.pdf`（sha256 `e28bde5e8632aa25b03bf76b072b6aa1df848fadf03dd66f40840997fb21a446`）；`policy-sources/1977-08-01-us-pl95-83-212e.pdf`（sha256 `8175d9fcb1e9ccd45be00aecd14a82900a4295e989ceccf075fcc0f8c471a8e5`）；`policy-sources/1978-03-31-us-fr-medical-exchange-transition.pdf`（sha256 `b8a615df8560f975f859ecf2da4d4b7d0bd3e8cf3bdc3ab7ab0362db6ea5c37c`） | archived |
| SRC-798 | LAW | 重组方案 No. 2 of 1977 §7(a)(8) 与 EO 12048 §§1、9–10；Pub. L. 97-241 §303（96 Stat. 291），Pub. L. 100-525 §9(i)(2)，Pub. L. 105-277 div. G §§1301、1311–1312 的推荐和技能指定职权变动 | https://www.govinfo.gov/content/pkg/USCODE-2023-title22/html/USCODE-2023-title22-chap18-subchapV-sec1461.htm ；https://www.govinfo.gov/content/pkg/STATUTE-96/pdf/STATUTE-96-Pg273.pdf ；https://www.govinfo.gov/content/pkg/STATUTE-102/pdf/STATUTE-102-Pg2609.pdf ；https://www.govinfo.gov/content/pkg/PLAW-105publ277/pdf/PLAW-105publ277.pdf | 1978-04-01；1982-08-24；1988-10-24；1999-10-01 | 2026-12-03 | `policy-sources/1978-03-27-us-eo12048-and-reorg.html`（sha256 `12107ef7c9a1aa6cdc568c47ad797ffd8f85b3d315ae71c1d2bc57060a5a0b60`）；`policy-sources/1982-08-24-us-pl97-241-usia.pdf`（sha256 `d1d47e9cb1be32478608b19aedd4407377ca7b8e7267df54092702579915656d`）；`policy-sources/1988-10-24-us-pl100-525-212e.pdf`（sha256 `e49b49f4df8657ccc9918d213495eca31923cf5b4b5b10b5e03543ccbceaf3db`）；`policy-sources/1998-10-21-us-pl105-277-usia-transfer.pdf`（sha256 `8a3a5aa318ea5011d26798d1410e1c8448e4330cb3ad1f125f20a8aece20e9f5`） | archived |
| SRC-799 | LAW | Pub. L. 103-416 §220(a)–(c)，108 Stat. 4319–4320；州卫生部门豁免的 §220(c) 历次延长及 60 FR 16787–16788、53125–53127，22 CFR 514.44(e) | https://www.govinfo.gov/content/pkg/STATUTE-108/pdf/STATUTE-108-Pg4305.pdf ；https://www.govinfo.gov/content/pkg/FR-1995-04-03/pdf/95-7922.pdf ；https://www.govinfo.gov/content/pkg/FR-1995-10-12/html/95-25224.htm ；https://www.govinfo.gov/content/pkg/PLAW-108publ441/pdf/PLAW-108publ441.pdf ；https://www.govinfo.gov/content/pkg/PLAW-109publ477/pdf/PLAW-109publ477.pdf | 1994-10-25；1995-04-03；1995-10-12；2004-12-03；2007-01-12 | 2026-12-03 | `policy-sources/1994-10-25-us-pl103-416-212e.pdf`（sha256 `d41786658388a7134c549a16fdc9aee1d5d44c9619096bbb6d0c3b408258ac86`）；`policy-sources/1995-04-03-us-fr-514-44-state-waiver.pdf`（sha256 `a88c69d08ba2a4ac075e28882d837da411be103982da5b2bf949ce4c39889055`）；`policy-sources/1995-10-12-us-fr-514-44-state-waiver.html`（sha256 `4a54c34eedae0e91d63f2074bcb40c4e1fdd3956965a1721a6990d7531a67e1d`）；`policy-sources/2004-12-03-us-pl108-441-212e.pdf`（sha256 `4141fbf711236b7b7d824cdd66f74ef6d98f915dec074f3a76b59a8274229ae9`）；`policy-sources/2007-01-12-us-pl109-477-212e.pdf`（sha256 `709e38e96738cb6312682e672fdc66b418faac6c74aef0da2fd45f47da3ae712`） | archived |
| SRC-800 | LAW | Pub. L. 104-208 div. C §622，110 Stat. 3009–695 至 3009–696；62 FR 19221–19223、28801–28804，22 CFR 514.44(c)、(g)；Pub. L. 107-273 §11018，116 Stat. 1824–1825 | https://www.govinfo.gov/content/pkg/PLAW-104publ208/pdf/PLAW-104publ208.pdf ；https://www.govinfo.gov/content/pkg/FR-1997-04-21/pdf/97-10140.pdf ；https://www.govinfo.gov/content/pkg/FR-1997-05-28/pdf/97-13918.pdf ；https://www.govinfo.gov/content/pkg/PLAW-107publ273/pdf/PLAW-107publ273.pdf | 1996-09-30；1997-04-21；1997-05-28；2002-11-02 | 2026-12-03 | `policy-sources/1996-09-30-us-pl104-208-212e.pdf`（sha256 `dec27f0049c9632010de245fd5cdd5c7d8dd030526826e586ec272ed56864447`）；`policy-sources/1997-04-21-us-fr-514-44-federal-waiver.pdf`（sha256 `9ef60983adf838cb2de38209e026c7172be29bc071c4420ed48f7a427504d4de`）；`policy-sources/1997-05-28-us-fr-514-44-federal-waiver.pdf`（sha256 `754b1f773548059db90413d2e8248208292a9ee352dbb2da161d2a0cc9cd772d`）；`policy-sources/2002-11-02-us-pl107-273-212e.pdf`（sha256 `3fb98975f35cf5440c3ccb6138a995e3fb301d3cc60507e581b1456451a0f662`） | archived |
| SRC-801 | LAW | Homeland Security Act of 2002，Pub. L. 107-296 §§451、471、1512、1517；68 FR 10922–10924，Background 与 8 CFR Part 2 修订 | https://www.govinfo.gov/content/pkg/PLAW-107publ296/pdf/PLAW-107publ296.pdf ；https://www.govinfo.gov/content/pkg/FR-2003-03-06/pdf/03-5146.pdf | 2002-11-25；2003-03-06（确认 2003-03-01 职权移交） | 2026-12-03 | `policy-sources/2002-11-25-us-pl107-296-ins-transfer.pdf`（sha256 `499c5456050c689c6749b40e358c6f3bf1b62faab14fdf5041abdc16363a488d`）；`policy-sources/2003-03-06-us-fr-ins-transfer.pdf`（sha256 `97945604aea761a87564289ff870aa35cfb64d4298bcef172b8dfab5431f711d`） | archived |
| SRC-802 | LAW | 37 FR 7156（物理 p20，旧 22 CFR 41.65(b)）、37 FR 8099（物理 p49，首版 Exchange-Visitor Skills List 起始页）、37 FR 8117（物理 p67，刊登后 30 天生效）、37 FR 17470–17471（物理 pp18–19，旧 22 CFR 41.65(b)–(c)） | https://www.govinfo.gov/content/pkg/FR-1972-04-11/pdf/FR-1972-04-11.pdf ；https://www.govinfo.gov/content/pkg/FR-1972-04-25/pdf/FR-1972-04-25.pdf ；https://www.govinfo.gov/content/pkg/FR-1972-08-29/pdf/FR-1972-08-29.pdf | 1972-04-11；1972-04-25；1972-08-29 | 2026-12-03 | `policy-sources/1972-04-11-us-fr-41-65.pdf`（sha256 `26062b374a2ef9773073b359ef1604869697f5dbdfa4b07b8a7ada3e81766bf5`）；`policy-sources/1972-04-25-us-fr-first-skills-list.pdf`（sha256 `20ed18085b92f26101c4dee9fd01950b55ee2eda934378dc4d4c411f4551e7ae`）；`policy-sources/1972-08-29-us-fr-41-65.pdf`（sha256 `4b5ae84403a4dee92638934fe549398790df833c8853bb5b6a04c60c309bb852`） | archived |
| SRC-803 | LAW | 52 FR 42590、42596、42607–42608，22 CFR 40.7(c)、41.62(c)–(d)；1997 年版 §514.44；64 FR 54538–54540，修订指令 18、22a；67 FR 77159–77160 勘误及 2006 年版 §41.63(a)–(g) | https://www.govinfo.gov/content/pkg/FR-1987-11-05/pdf/FR-1987-11-05.pdf ；https://www.govinfo.gov/content/pkg/CFR-1997-title22-vol2/html/CFR-1997-title22-vol2.htm ；https://www.govinfo.gov/content/pkg/FR-1999-10-07/pdf/99-26081.pdf ；https://www.govinfo.gov/content/pkg/FR-2002-12-17/pdf/02-31484.pdf ；https://www.govinfo.gov/content/pkg/CFR-2006-title22-vol1/pdf/CFR-2006-title22-vol1-sec41-63.pdf | 1987-11-05；1997-04-01；1999-10-07；2002-12-17；2006-04-01 | 2026-12-03 | `policy-sources/1987-11-05-us-fr-part41.pdf`（sha256 `5cb9462d2b58fde96e52319e193a6aeed7fdd4b1a64fbdae4b3d23e52002e7f2`）；`policy-sources/1997-04-01-us-cfr-514-44.html`（sha256 `8acd4d16c81798ece284c26f2d3e02d7bb9d261196771a707f9b5b9640e86e7b`）；`policy-sources/1999-10-07-us-fr-41-63-redesignation.pdf`（sha256 `01492546f359d379e2c5455bf2cbac2b6343ad27c58aba02c42ca83f49029e19`）；`policy-sources/2002-12-17-us-fr-41-63-correction.pdf`（sha256 `f3d5e2f01006b20abb7425598eff63fca9ae8aa36e88897ac25ff36d498e21da`）；`policy-sources/2006-04-01-us-cfr-41-63.pdf`（sha256 `5e4d28b545f40a86632e36479412066aee13cdd0adbd0950dc7955c96e1b68db`） | archived |
| SRC-804 | LAW | 56 FR 30422、30427，22 CFR 40.102；61 FR 59183–59184 重新编号为 §40.202；2006-04-01 年度 CFR p158 | https://www.govinfo.gov/content/pkg/FR-1991-07-02/pdf/FR-1991-07-02.pdf ；https://www.govinfo.gov/content/pkg/FR-1996-11-21/pdf/96-29564.pdf ；https://www.govinfo.gov/content/pkg/CFR-2006-title22-vol1/pdf/CFR-2006-title22-vol1-sec40-202.pdf | 1991-07-02（1991-06-01 生效）；1996-11-21；2006-04-01 | 2026-12-03 | `policy-sources/1991-07-02-us-fr-part40.pdf`（sha256 `b5ad1b4520f988d2828eaeca13f0f5be391c45853b866a870a1e31b765640258`）；`policy-sources/1996-11-21-us-fr-part40-renumber.pdf`（sha256 `573ec02c09a049d113c2cbef4b1342a2e46a11792948a7d1ecaea8bf0d5f74ed`）；`policy-sources/2006-04-01-us-cfr-40-202.pdf`（sha256 `ede95f71d796018e9293f2a9534e04970930b23d6f4aed713ccc96a00ba51115`） | archived |
| SRC-810 | LAW | Immigration Act of 1990，Pub. L. 101-649 §§132–133，104 Stat. 5000–5001（物理 pp23–24）；Pub. L. 102-232 §302(b)(6)(E)(iii)，105 Stat. 1744（物理 p12），在 §132(e) 加入 INA §212(e) 例外；8 U.S.C. §1153 的 1995 年历史注释汇列两条过渡规定 | https://www.congress.gov/101/statute/STATUTE-104/STATUTE-104-Pg4978.pdf ；https://www.govinfo.gov/content/pkg/STATUTE-105/pdf/STATUTE-105-Pg1733.pdf ；https://www.govinfo.gov/content/pkg/USCODE-1995-title8/html/USCODE-1995-title8.htm | 1990-11-29；1991-12-12 | 2026-12-03 | `policy-sources/1990-11-29-us-pl101-649-diversity-transition.pdf`（sha256 `e6e00d3b7fc8b76acd2b2c7bf327c3fa65b115595f7f4bbdc8bd7fa24e921313`）；`policy-sources/1991-12-12-us-pl102-232-diversity-transition.pdf`（sha256 `06901d222cb5bbce5c272823c1b52adf03ced7edc7b45ecf156d87562ad130f8`） | archived |
| SRC-805 | GUIDANCE | 出入国在留管理庁 · 永住指南的连续在留通知（p1 正文、对象、末段；2021 版另见脚注） | https://www.moj.go.jp/isa/content/930006016.pdf | 2020-08-05 发布，2021-04-16、2022-10-07 更新 | 2026-12-03 | `policy-sources/2021-04-16-jp-isa-pr-continuity-covid-notice.pdf`（sha256 `e47034530ad5fb4cae3692c1ae32a58659f566c3a71daa797299c9f60b94b4a0`）；`policy-sources/2022-10-07-jp-isa-pr-continuity-covid-notice.pdf`（sha256 `90af7dd784b23a3c4e6be04f0d6280fc5871e6f200670c370881198ad1a7dd84`） | archived；dynamic（`policy-sources/2021-04-16-jp-isa-pr-continuity-covid-notice.pdf`：历史版本，取自 Internet Archive 对官方地址的存档，官方地址现返回 2022-10-07 版） |
| SRC-806 | GUIDANCE | 出入国在留管理庁 · 赴日用在留資格認定証明書（COE）简化通知（p1 左栏①、其他注意事项） | https://www.moj.go.jp/isa/content/930005852.pdf | 2020-06-26 发布，2022-10-07 更新 | 2026-12-03 | `policy-sources/2022-10-07-jp-isa-covid-expired-reentry-coe.pdf`（sha256 `e429780ce1a0be07cf10f9a5e94bec03697ec1e7449474f761b6e4d8a3378924`） | archived |
| SRC-807 | GUIDANCE | 出入国在留管理庁 · 新冠期间原永住者再入国指南（p1 ①–②、p2 ※2），附永住者及特別永住者咨询通知（p1 §1(2)、p2 首段与 §2） | https://www.moj.go.jp/isa/content/930006015.pdf；https://www.moj.go.jp/isa/content/001346698.pdf | 2020-06-26 发布，2022-10-07 更新；咨询通知 2022-01-24 更新 | 2026-12-03 | `policy-sources/2022-10-07-jp-isa-covid-former-permanent-residents.pdf`（sha256 `f45892dab5829db9c8fd2c091762e825692c733afdfebcab151a1334a9c13ce5`）；`policy-sources/2022-01-24-jp-isa-covid-special-permanent-residents.pdf`（sha256 `7e270de3f32c5a00ccaff6df59615ea9c96a84fe7624bb67bac40413e0fba4e3`） | archived；dynamic（`policy-sources/2022-01-24-jp-isa-covid-special-permanent-residents.pdf`：官方 PDF 已撤下，2026-12-11 核对返回 404，无替代地址，沿用本地快照） |
| SRC-808 | GUIDANCE | 出入国在留管理庁 · 新冠期间出国者赴日手续 Q&A（pp1–3 Q1–Q5） | https://www.moj.go.jp/isa/content/001352482.pdf | 2022-10-07 更新 | 2026-12-03 | `policy-sources/2022-10-07-jp-isa-covid-reentry-qa.pdf`（sha256 `a5268a63d24ce5b6dde62bce3424b77dacbf070f141a6e43a87337ad2b160e8a`） | archived |
| SRC-809 | GUIDANCE | 出入国在留管理庁 · 新冠赴日及再入国措施总览（p1 §2–3）与入管厅索引（正文的原永住者、永住连续性、COE、赴日措施四节） | https://www.moj.go.jp/isa/content/930005850.pdf；https://www.moj.go.jp/isa/nyuukokukanri01_00155_2.html | 2020-06-26 发布，2022-10-07 更新；索引快照见文件名 | 2026-12-03；2026-12-13 刷新 | `policy-sources/2022-10-07-jp-isa-covid-entry-measures.pdf`（sha256 `caab1a8d77c9dbad87e9d00eb25af0d8f7d5d830eb001c4cc59d5794d578ad24`）；`policy-sources/2026-12-13-jp-isa-covid-reentry-index.html`（sha256 `0fca4e103fb95d9d96dad2e326b82323320c7dff442b4a89aaa29451fd125597`） | archived |

## 法规版本核对

有些法规登记的是带日期的固定版本，或公布时的原文。官方出了新版本，登记地址的内容也不会变，按快照比较报不出来。这里给它们各写一个官方查版本的地址：每周来源核对逐行抓取，取出版本值与登记值比较，不同或取不到都让运行变红。怎么处理，以及哪些来源仍要人工看，见 `docs/versioning.md` §2。

- **版本值**：返回内容里"取值正则"的全部匹配，按出现顺序用空格连起来。正则里的竖线写成 `\|`。
- **不用列的**：
  - 用现行地址登记的，包括 SRC-125 的 PGDL 合并文本页（葡萄牙外国人法实施条例 DR 84/2007 由它覆盖）；
  - 登记页自己会显示后续修订的：SRC-811 页上的版本时间线，BOE `doc.php` 页的 Referencias posteriores（指令 2003/109 由 SRC-331 覆盖，SRC-437 不另列）；
  - 修订目录已经作快照登记的：爱尔兰 SRC-091、380、390、407，日本 SRC-443、724；
  - 公布后不再变的公报、判决和历史版本。

### 澳大利亚

Federal Register of Legislation 的官方接口。从登记时的现行版起，每个版本依次为生效日、合并版编号（还没有合并版时没有）、修订它的法规编号，未来生效的也在内；`C2004A01224` 是 Legislation Act 2003，表示文书到那天自动失效。最后一行按授权条文查文书，多出编号就是出了新文书。

| 法规 | 官方查版本的地址 | 取值正则 | 登记值 | 说明 |
|---|---|---|---|---|
| SRC-061 Australian Citizenship Act 2007 | <https://api.prod.legislation.gov.au/v1/versions?$filter=titleId%20eq%20'C2007A00020'%20and%20start%20ge%202026-06-04&$orderby=start&$select=start,registerId,reasons> | `(?<="(?:start\|registerId\|titleId)":")[^"T]+` | `2026-06-04 C2026C00236 C2025A00075` | 登记第 37 版，即现行版 |
| SRC-062、SRC-200、SRC-680 Migration Regulations 1994 | <https://api.prod.legislation.gov.au/v1/versions?$filter=titleId%20eq%20'F1996B03551'%20and%20start%20ge%202026-12-16&$orderby=start&$select=start,registerId,reasons> | `(?<="(?:start\|registerId\|titleId)":")[^"T]+` | `2026-12-16 F2026C01377 F2026L01742 2027-07-01 F2026L01742` | 登记第 291–293 版与 F2026L01742；第 296 版（F2026C01377）只并入 F2026L01742 已施行的部分，2027-07-01 起的部分还没有合编本 |
| SRC-069、SRC-211 Migration Act 1958 | <https://api.prod.legislation.gov.au/v1/versions?$filter=titleId%20eq%20'C1958A00062'%20and%20start%20ge%202026-11-27&$orderby=start&$select=start,registerId,reasons> | `(?<="(?:start\|registerId\|titleId)":")[^"T]+` | `2026-11-27 C2026C00522 C2026A00110` | 登记第 172 版与 C2026A00110；第 173 版只并入该法 |
| SRC-201 LIN 19/210 技术签证及格线 | <https://api.prod.legislation.gov.au/v1/versions?$filter=titleId%20eq%20'F2019L01400'%20and%20start%20ge%202019-10-31&$orderby=start&$select=start,registerId,reasons> | `(?<="(?:start\|registerId\|titleId)":")[^"T]+` | `2019-10-31 F2019L01400 2030-04-01 C2004A01224` | 登记版即现行版 |
| SRC-202 LIN 22/022 指定偏远地区 | <https://api.prod.legislation.gov.au/v1/versions?$filter=titleId%20eq%20'F2022L00231'%20and%20start%20ge%202022-03-02&$orderby=start&$select=start,registerId,reasons> | `(?<="(?:start\|registerId\|titleId)":")[^"T]+` | `2022-03-02 F2022L00231 2032-04-01 C2004A01224` | 登记版即现行版 |
| SRC-203 LIN 19/216 雇主提名类别豁免 | <https://api.prod.legislation.gov.au/v1/versions?$filter=titleId%20eq%20'F2019L01404'%20and%20start%20ge%202024-12-07&$orderby=start&$select=start,registerId,reasons> | `(?<="(?:start\|registerId\|titleId)":")[^"T]+` | `2024-12-07 F2024C01274 F2024L01621 2030-04-01 C2004A01224` | 登记第 4 版，即现行版 |
| SRC-204、SRC-682 Migration (Skilling Australians Fund) Charges Regulations 2018 | <https://api.prod.legislation.gov.au/v1/versions?$filter=titleId%20eq%20'F2018L01092'%20and%20start%20ge%202024-12-07&$orderby=start&$select=start,registerId,reasons> | `(?<="(?:start\|registerId\|titleId)":")[^"T]+` | `2024-12-07 F2024C01233 F2024L01589 2028-10-01 C2004A01224` | 登记第 2 版，即现行版 |
| SRC-205 LIN 25/014 Functional English | <https://api.prod.legislation.gov.au/v1/versions?$filter=titleId%20eq%20'F2025L00904'%20and%20start%20ge%202025-08-06&$orderby=start&$select=start,registerId,reasons> | `(?<="(?:start\|registerId\|titleId)":")[^"T]+` | `2025-08-06 F2025L00904 2035-10-01 C2004A01224` | 登记版即现行版 |
| SRC-206 LIN 25/016 英语考试、成绩与护照 | <https://api.prod.legislation.gov.au/v1/versions?$filter=titleId%20eq%20'F2025L00905'%20and%20start%20ge%202025-08-06&$orderby=start&$select=start,registerId,reasons> | `(?<="(?:start\|registerId\|titleId)":")[^"T]+` | `2025-08-06 F2025L00905 2035-10-01 C2004A01224` | 登记版即现行版 |
| SRC-207 LIN 19/051 技术职业与评估机构 | <https://api.prod.legislation.gov.au/v1/versions?$filter=titleId%20eq%20'F2019L00278'%20and%20start%20ge%202026-03-28&$orderby=start&$select=start,registerId,reasons> | `(?<="(?:start\|registerId\|titleId)":")[^"T]+` | `2026-03-28 F2026C00265 F2026L00369 2029-04-01 C2004A01224` | 登记第 5 版，即现行版 |
| SRC-208 LIN 24/089 雇主提名职业清单 | <https://api.prod.legislation.gov.au/v1/versions?$filter=titleId%20eq%20'F2024L01618'%20and%20start%20ge%202026-03-28&$orderby=start&$select=start,registerId,reasons> | `(?<="(?:start\|registerId\|titleId)":")[^"T]+` | `2026-03-28 F2026C00263 F2026L00369 2035-04-01 C2004A01224` | 登记第 4 版，即现行版 |
| SRC-209、SRC-683 Australian Citizenship Regulation 2016 | <https://api.prod.legislation.gov.au/v1/versions?$filter=titleId%20eq%20'F2016L01916'%20and%20start%20ge%202026-07-01&$orderby=start&$select=start,registerId,reasons> | `(?<="(?:start\|registerId\|titleId)":")[^"T]+` | `2026-07-01 F2026C00596 F2026L00874 2029-04-01 C2004A01224 F2026L00258` | 登记第 23 版，即现行版 |
| SRC-210 IMMI 18/033 市场年薪 | <https://api.prod.legislation.gov.au/v1/versions?$filter=titleId%20eq%20'F2018L00284'%20and%20start%20ge%202026-07-01&$orderby=start&$select=start,registerId,reasons> | `(?<="(?:start\|registerId\|titleId)":")[^"T]+` | `2026-07-01 F2026C00695 F2026L00877 2028-04-01 C2004A01224` | 登记第 7 版，即现行版 |
| SRC-212 Fair Work Regulations 2009 | <https://api.prod.legislation.gov.au/v1/versions?$filter=titleId%20eq%20'F2009L02356'%20and%20start%20ge%202026-12-11&$orderby=start&$select=start,registerId,reasons> | `(?<="(?:start\|registerId\|titleId)":")[^"T]+` | `2026-12-11 F2026C01347 F2026L01707 2027-01-01 F2026L01707` | 登记第 58 版；F2026L01707（第 59 版与 2027-01-01 生效的部分）不影响结论 |
| SRC-213 Health Insurance Act 1973 | <https://api.prod.legislation.gov.au/v1/versions?$filter=titleId%20eq%20'C2004A00101'%20and%20start%20ge%202026-11-04&$orderby=start&$select=start,registerId,reasons> | `(?<="(?:start\|registerId\|titleId)":")[^"T]+` | `2026-11-04 C2026C00491 C2025A00054` | 登记第 138 版，即现行版 |
| SRC-700 IMMI 16/099 非网上申请费 | <https://api.prod.legislation.gov.au/v1/versions?$filter=titleId%20eq%20'F2016L01779'%20and%20start%20ge%202016-11-18&$orderby=start&$select=start,registerId,reasons> | `(?<="(?:start\|registerId\|titleId)":")[^"T]+` | `2016-11-18 F2016L01779 2027-04-01 C2004A01224` | 登记版即现行版，2027-04-01 自动失效 |
| SRC-201、SRC-680 新打分表待公布的文书 | <https://api.prod.legislation.gov.au/v1/titles/search(criteria='or(authorises(%22C1958A00062%22,contains,%2296%22),authorises(%22F1996B03551%22,contains,%222.29%22),authorises(%22F1996B03551%22,contains,%222.30%22),authorises(%22F1996B03551%22,contains,%22189.222%22),authorises(%22F1996B03551%22,contains,%22190.212%22))')?$filter=asMadeRegisteredAt%20ge%202019-10-31&$orderby=asMadeRegisteredAt&$select=id> | `(?<="id":")[^"]+` | `F2019L01400` | 现在只有 LIN 19/210；待公布的是及格分（Migration Act s 96，PD-665）、州与领地分组（reg 2.30，PD-666）、优先技能（reg 2.29，PD-667）、职评有效期（cl 189.222、190.212，PD-668） |

### 美国

eCFR 的 `versions` 接口，取登记用到的 Part 或条文最近一次修订的日期。已公布、还没生效的修订，公布日也算一次。

| 法规 | 官方查版本的地址 | 取值正则 | 登记值 | 说明 |
|---|---|---|---|---|
| SRC-080 8 CFR Part 211 | <https://www.ecfr.gov/api/versioner/v1/versions/title-8.json?part=211> | `(?<="latest_amendment_date":")[^"]+` | `2020-10-02` | 登记 2026-11-19 版，之后没有修订 |
| SRC-080 8 CFR Part 216 | <https://www.ecfr.gov/api/versioner/v1/versions/title-8.json?part=216> | `(?<="latest_amendment_date":")[^"]+` | `2026-11-30` | 登记 2026-11-19 版；§ 216.6 的 2026-11-30 修订见 SRC-318 |
| SRC-080 8 CFR Part 316 | <https://www.ecfr.gov/api/versioner/v1/versions/title-8.json?part=316> | `(?<="latest_amendment_date":")[^"]+` | `2016-12-23` | 登记 2026-11-19 版，之后没有修订 |
| SRC-080 8 CFR Part 334 | <https://www.ecfr.gov/api/versioner/v1/versions/title-8.json?part=334> | `(?<="latest_amendment_date":")[^"]+` | `2020-10-02` | 登记 2026-11-19 版，之后没有修订 |
| SRC-291 8 CFR Part 312 | <https://www.ecfr.gov/api/versioner/v1/versions/title-8.json?part=312> | `(?<="latest_amendment_date":")[^"]+` | `2016-12-23` | 登记 2026-11-19 版，之后没有修订 |
| SRC-294 8 CFR Part 313 | <https://www.ecfr.gov/api/versioner/v1/versions/title-8.json?part=313> | `(?<="latest_amendment_date":")[^"]+` | `2016-12-23` | 登记 2026-11-19 版，之后没有修订 |
| SRC-294 8 CFR Part 315 | <https://www.ecfr.gov/api/versioner/v1/versions/title-8.json?part=315> | `(?<="latest_amendment_date":")[^"]+` | `2016-12-23` | 登记 2026-11-19 版，之后没有修订 |
| SRC-296 8 CFR Part 337 | <https://www.ecfr.gov/api/versioner/v1/versions/title-8.json?part=337> | `(?<="latest_amendment_date":")[^"]+` | `2016-12-23` | 登记 2026-11-19 版，之后没有修订 |
| SRC-299 8 CFR Part 264 | <https://www.ecfr.gov/api/versioner/v1/versions/title-8.json?part=264> | `(?<="latest_amendment_date":")[^"]+` | `2026-10-13` | 登记 2026-11-19 版，之后没有修订 |
| SRC-299 8 CFR Part 265 | <https://www.ecfr.gov/api/versioner/v1/versions/title-8.json?part=265> | `(?<="latest_amendment_date":")[^"]+` | `2016-12-23` | 登记 2026-11-19 版，之后没有修订 |
| SRC-300 8 CFR Part 223 | <https://www.ecfr.gov/api/versioner/v1/versions/title-8.json?part=223> | `(?<="latest_amendment_date":")[^"]+` | `2020-10-02` | 登记 2026-11-19 版，之后没有修订 |
| SRC-302 8 CFR Part 204 | <https://www.ecfr.gov/api/versioner/v1/versions/title-8.json?part=204> | `(?<="latest_amendment_date":")[^"]+` | `2025-01-16` | 登记 2026-11-19 版，之后没有修订 |
| SRC-303 8 CFR Part 213a | <https://www.ecfr.gov/api/versioner/v1/versions/title-8.json?part=213a> | `(?<="latest_amendment_date":")[^"]+` | `2020-10-02` | 登记 2026-11-19 版，之后没有修订 |
| SRC-309 8 CFR Part 245 | <https://www.ecfr.gov/api/versioner/v1/versions/title-8.json?part=245> | `(?<="latest_amendment_date":")[^"]+` | `2024-08-28` | 登记 2026-11-19 版，之后没有修订 |
| SRC-311 8 CFR Part 212 | <https://www.ecfr.gov/api/versioner/v1/versions/title-8.json?part=212> | `(?<="latest_amendment_date":")[^"]+` | `2026-09-18` | 登记 2026-11-19 版，之后没有修订 |
| SRC-314 8 CFR Part 209 | <https://www.ecfr.gov/api/versioner/v1/versions/title-8.json?part=209> | `(?<="latest_amendment_date":")[^"]+` | `2020-06-18` | 登记 2026-11-19 版，之后没有修订 |
| SRC-315 8 CFR Part 328 | <https://www.ecfr.gov/api/versioner/v1/versions/title-8.json?part=328> | `(?<="latest_amendment_date":")[^"]+` | `2016-12-23` | 登记 2026-11-19 版，之后没有修订 |
| SRC-315 8 CFR Part 329 | <https://www.ecfr.gov/api/versioner/v1/versions/title-8.json?part=329> | `(?<="latest_amendment_date":")[^"]+` | `2016-12-23` | 登记 2026-11-19 版，之后没有修订 |
| SRC-316 8 CFR Part 106 | <https://www.ecfr.gov/api/versioner/v1/versions/title-8.json?part=106> | `(?<="latest_amendment_date":")[^"]+` | `2026-11-30` | 登记 2026-11-19 版；§ 106.2 的 2026-11-30 修订见 SRC-318 |
| SRC-305 20 CFR Part 656 | <https://www.ecfr.gov/api/versioner/v1/versions/title-20.json?part=656> | `(?<="latest_amendment_date":")[^"]+` | `2026-12-11` | 登记 2026-11-19 版；§ 656.40 的修订（91 FR 82032，2027-02-09 生效）不影响结论 |
| SRC-312 42 CFR Part 34 | <https://www.ecfr.gov/api/versioner/v1/versions/title-42.json?part=34> | `(?<="latest_amendment_date":")[^"]+` | `2015-12-19` | 登记 2026-11-19 版，之后没有修订 |
| SRC-317 22 CFR § 22.1 | <https://www.ecfr.gov/api/versioner/v1/versions/title-22.json?section=22.1> | `(?<="latest_amendment_date":")[^"]+` | `2026-07-01` | 登记 2026-11-19 版，之后没有修订 |
| SRC-650 22 CFR § 40.202 | <https://www.ecfr.gov/api/versioner/v1/versions/title-22.json?section=40.202> | `(?<="latest_amendment_date":")[^"]+` | `2016-12-31` | 登记 2026-11-19 版，之后没有修订 |
| SRC-650 22 CFR § 41.63 | <https://www.ecfr.gov/api/versioner/v1/versions/title-22.json?section=41.63> | `(?<="latest_amendment_date":")[^"]+` | `2019-08-01` | 登记 2026-11-19 版，之后没有修订 |
| SRC-300 22 CFR § 42.22 | <https://www.ecfr.gov/api/versioner/v1/versions/title-22.json?section=42.22> | `(?<="latest_amendment_date":")[^"]+` | `2016-12-31` | 登记 2026-11-19 版，之后没有修订 |

### 日本

e-Gov 法令 API 的修订列表。从登记时的现行版起，每个版本为施行日与修订法令编号，未施行版也在内。领事手续费省令（SRC-462）登记的是现行地址，内容到施行日才变，列在这里是为了提前看到未施行版。

| 法规 | 官方查版本的地址 | 取值正则 | 登记值 | 说明 |
|---|---|---|---|---|
| SRC-110、SRC-441 出入国管理及び難民認定法 | <https://laws.e-gov.go.jp/api/2/law_revisions/326CO0000000319?amendment_date_from=2026-12-18> | `(?<="law_revision_id":"326CO0000000319_)[^"]+` | `20290331_508AC0000000032 20281031_508AC0000000032 20280617_508AC0000000098 20270401_506AC0000000060 20270331_507AC0000000039 20261218_508AC0000000098` | 登记现行版与 2027-04-01 版 |
| SRC-440、SRC-556、SRC-849 入管法施行規則 | <https://laws.e-gov.go.jp/api/2/law_revisions/356M50000010054?amendment_date_from=2026-11-16> | `(?<="law_revision_id":"356M50000010054_)[^"]+` | `20270401_507M60000010045 20270319_507M60000010043 20261116_508M60000010052` | 登记现行版、2027-03-19 版与 2027-04-01 版 |
| SRC-442 入管特例法 | <https://laws.e-gov.go.jp/api/2/law_revisions/403AC0000000071?amendment_date_from=2026-06-14> | `(?<="law_revision_id":"403AC0000000071_)[^"]+` | `20260614_507AC0000000039 20260614_506AC0000000059` | 登记版即现行版 |
| SRC-462 領事官の徴収する手数料の額を定める省令 | <https://laws.e-gov.go.jp/api/2/law_revisions/327M50000020004?amendment_date_from=2026-07-01> | `(?<="law_revision_id":"327M50000020004_)[^"]+` | `20260701_508M60000020018` | 登记版即现行版；报出新版时核对中国两行，再改参数 `jpConsularTableConfirmedThrough` |
| SRC-761 令和7年政令第341号 | <https://laws.e-gov.go.jp/api/2/law_revisions/507CO0000000341?amendment_date_from=2026-05-13> | `(?<="law_revision_id":"507CO0000000341_)[^"]+` | `20270401_000000000000000 20260513_508CO0000000144` | 登记 2027-04-01 版 |

### 加拿大

联邦法规登记的是现行地址，但 laws-lois.justice.gc.ca 会拒绝每周核对的运行器（HTTP 403），所以看司法部 GitHub 仓库 `justicecanada/laws-lois-xml` 里同一份 XML 最近一次提交的时间；仓库每隔几周更新一次，内容没变的文件没有提交。安大略取 e-Laws 接口里现行版的起始日。

| 法规 | 官方查版本的地址 | 取值正则 | 登记值 | 说明 |
|---|---|---|---|---|
| SRC-074、SRC-260 Citizenship Act | <https://github.com/justicecanada/laws-lois-xml/commits/main/eng/acts/C-29.xml.atom> | `(?<=Recent Commits to [^<]*</title>\s*<updated>)[^<]+` | `2026-01-27T18:33:01Z` | 与登记的 XML 同一版 |
| SRC-260 Citizenship Regulations（SOR/93-246） | <https://github.com/justicecanada/laws-lois-xml/commits/main/eng/regulations/SOR-93-246.xml.atom> | `(?<=Recent Commits to [^<]*</title>\s*<updated>)[^<]+` | `2026-11-16T15:21:51Z` | 与登记的 XML 同一版 |
| SRC-260 Citizenship Regulations, No. 2（SOR/2015-124） | <https://github.com/justicecanada/laws-lois-xml/commits/main/eng/regulations/SOR-2015-124.xml.atom> | `(?<=Recent Commits to [^<]*</title>\s*<updated>)[^<]+` | `2026-09-11T15:45:30Z` | 与登记的 XML 同一版 |
| SRC-075、SRC-261 Immigration and Refugee Protection Act | <https://github.com/justicecanada/laws-lois-xml/commits/main/eng/acts/I-2.5.xml.atom> | `(?<=Recent Commits to [^<]*</title>\s*<updated>)[^<]+` | `2026-12-11T15:53:51Z` | 与登记的 XML 同一版 |
| SRC-261 Immigration and Refugee Protection Regulations | <https://github.com/justicecanada/laws-lois-xml/commits/main/eng/regulations/SOR-2002-227.xml.atom> | `(?<=Recent Commits to [^<]*</title>\s*<updated>)[^<]+` | `2026-12-11T15:53:51Z` | 与登记的 XML 同一版 |
| SRC-272、SRC-571 O. Reg. 422/17 | <https://www.ontario.ca/laws/api/v2/legislation/en/act-versions/regulation/170422> | `(?<="state":\{"en":"current"\},"title":\{"en":"[^"]*"\},"dateFrom":\{"en":")[^T]+` | `2026-06-25` | 最近修订 O. Reg. 204/26 |

### 英国

议会 Bills API 的发布记录，取法案文本（类型 5）与法律（类型 6）的记录编号；多出编号就是有新印本，或者已成为法律。

| 法规 | 官方查版本的地址 | 取值正则 | 登记值 | 说明 |
|---|---|---|---|---|
| SRC-049 Finance Bill 2026–27 | <https://bills-api.parliament.uk/api/v1/Bills/4316/Publications> | `(?<="id":)\d+(?=,"title":"[^"]*","publicationType":\{"id":[56],)` | `68588 68589 68590 68591 68603 68366 68367` | 登记 Bill 173（提交时的文本） |

### 爱尔兰

eISB 的修订目录（Legislation Directory）。行政法规取目录里该行的状态；法律取修订或适用它的法律编号（编号/年份），没有时为 `Not affected`。法案取 Oireachtas 开放数据接口里的阶段名和文本版本名，进入新阶段或出了新文本就会不同。

| 法规 | 官方查版本的地址 | 取值正则 | 登记值 | 说明 |
|---|---|---|---|---|
| SRC-380 S.I. No. 498 of 2023 | <https://www.irishstatutebook.ie/eli/isbc/si2023_451-500.html> | `(?<=/si/0498\.html">[^<]*</a>\s*</b>\s*</td>\s*<td valign="top">)[^<]+` | `Not affected` | 没有修订 |
| SRC-383 S.I. No. 421 of 2025 | <https://www.irishstatutebook.ie/eli/isbc/si2025_401-450.html> | `(?<=/si/0421\.html">[^<]*</a>\s*</b>\s*</td>\s*<td valign="top">)[^<]+` | `Not affected` | 没有修订 |
| SRC-392 S.I. No. 728 of 2020 | <https://www.irishstatutebook.ie/eli/isbc/si2020_701-750.html> | `(?<=/si/0728\.html">[^<]*</a>\s*</b>\s*</td>\s*<td valign="top">)[^<]+` | `Not affected` | 没有修订 |
| SRC-393 S.I. No. 643 of 2025 | <https://www.irishstatutebook.ie/eli/isbc/si2025_601-650.html> | `(?<=/si/0643\.html">[^<]*</a>\s*</b>\s*</td>\s*<td valign="top">)[^<]+` | `Not affected` | 没有修订 |
| SRC-094 Interpretation Act 2005 | <https://www.irishstatutebook.ie/eli/isbc/2005_23.html> | `(?:Not affected\|\d+/\d{4})(?=\s*<)` | `9/2006 8/2019 19/2007 38/2014 38/2014 27/2009 46/2009 28/2007 4/2006 27/2009 8/2019` | 都不涉及所引内容 |
| SRC-401 Age of Majority Act 1985 | <https://www.irishstatutebook.ie/eli/isbc/1985_2.html> | `(?:Not affected\|\d+/\d{4})(?=\s*<)` | `39/1997 13/1986 39/1997 13/1986 39/1997` | 都不涉及所引内容 |
| SRC-093、SRC-408 International Protection Act 2026 | <https://www.irishstatutebook.ie/eli/isbc/2026_9.html> | `(?:Not affected\|\d+/\d{4})(?=\s*<)` | `Not affected` | 没有修订 |
| SRC-826 Irish Nationality and Citizenship (Amendment) Bill 2026 | <https://api.oireachtas.ie/v1/legislation?bill_no=122&bill_year=2026> | `(?<="showAs":")(?:\w+ Stage\|As [^"]+)(?=")` | `First Stage First Stage As Initiated` | 接口还没记 2026-12-16 通过的二读（SRC-827） |

### 西班牙与欧盟

BOE 的 XML，取后来修改、更正、延长或转化它的文件编号；`<posteriores/>` 表示没有。

| 法规 | 官方查版本的地址 | 取值正则 | 登记值 | 说明 |
|---|---|---|---|---|
| SRC-322 Resolución de 7 de noviembre de 2022（考试豁免表） | <https://www.boe.es/buscar/xml.php?id=BOE-A-2022-19664> | `<posteriores/>\|(?<=<posterior referencia=")[^"]+` | `<posteriores/>` | 没有后续文件 |
| SRC-329 Orden PRE/1490/2012 | <https://www.boe.es/buscar/xml.php?id=BOE-A-2012-9218> | `<posteriores/>\|(?<=<posterior referencia=")[^"]+` | `<posteriores/>` | 没有后续文件 |
| SRC-338 Real Decreto 316/2026 | <https://www.boe.es/buscar/xml.php?id=BOE-A-2026-8284> | `<posteriores/>\|(?<=<posterior referencia=")[^"]+` | `<posteriores/>` | 没有后续文件 |
| SRC-840 Real Decreto 1013/2026 | <https://www.boe.es/buscar/xml.php?id=BOE-A-2026-24189> | `<posteriores/>\|(?<=<posterior referencia=")[^"]+` | `<posteriores/>` | 没有后续文件 |
| SRC-841 Real Decreto-ley 46/2026 | <https://www.boe.es/buscar/xml.php?id=BOE-A-2026-26373> | `<posteriores/>\|(?<=<posterior referencia=")[^"]+` | `BOE-A-2026-27038` | 登记值是众议院的认可决议（SRC-869）；以后有别的文书改动它，会报新版本 |
| SRC-330 Directiva 2004/38/CE | <https://www.boe.es/buscar/xml.php?id=DOUE-L-2004-81147> | `<posteriores/>\|(?<=<posterior referencia=")[^"]+` | `DOUE-L-2011-81015 DOUE-L-2026-80969 DOUE-L-2004-81655 BOE-A-2015-12090 BOE-A-2007-4184` | 登记 2004 年重刊本；2026-06-26 的更正只改 art. 35 一处措辞，不影响结论 |
| SRC-543 Directiva 2001/55/CE | <https://www.boe.es/buscar/xml.php?id=DOUE-L-2001-81926> | `<posteriores/>\|(?<=<posterior referencia=")[^"]+` | `BOE-A-2003-19714` | 只有西班牙的转化法令 |
| SRC-542 Decisión de Ejecución (UE) 2022/382 | <https://www.boe.es/buscar/xml.php?id=DOUE-L-2022-80366> | `<posteriores/>\|(?<=<posterior referencia=")[^"]+` | `DOUE-L-2026-81261 DOUE-L-2025-81119 DOUE-L-2024-81023 DOUE-L-2023-81500 DOUE-L-2022-80383` | 四次延长都已登记，另一份是 2022-03-09 的更正 |

### 葡萄牙

里斯本检察院（PGDL）合并文本页，取它收录的最近一次修订。PGDL 比公报晚：DL 234/2026 在 2026-12-18 公布，2026-12-22 还没有收录。

| 法规 | 官方查版本的地址 | 取值正则 | 登记值 | 说明 |
|---|---|---|---|---|
| SRC-120 Lei 37/81（国籍法） | <https://www.pgdlisboa.pt/leis/lei_mostra_articulado.php?artigo_id=614A0001&nid=614&tabela=leis> | `(?<=a mais recente </a></span><span[^>]*> \()[^)]+` | `Lei Orgânica n.º 1/2026, de 18/05` | 登记 LO 1/2026，即最近一次修订 |
| SRC-470 DL 237-A/2006（国籍条例） | <https://www.pgdlisboa.pt/leis/lei_mostra_articulado.php?artigo_id=895A0001&nid=895&tabela=leis> | `(?<=a mais recente </a></span><span[^>]*> \()[^)]+` | `DL n.º 41/2023, de 02/06` | 登记 DL 26/2022 重刊本；DL 41/2023 只移转 AIMA 职权（SRC-485）；DL 234/2026 已知，PGDL 收录时会报一次 |
| SRC-123 Lei 23/2007（外国人法） | <https://www.pgdlisboa.pt/leis/lei_mostra_articulado.php?artigo_id=920A0001&nid=920&tabela=leis> | `(?<=a mais recente </a></span><span[^>]*> \()[^)]+` | `Lei n.º 62/2026, de 10/09` | 登记到 Lei 62/2026，即最近一次修订 |
| SRC-478 Lei 37/2006（欧盟公民自由流动） | <https://www.pgdlisboa.pt/leis/lei_mostra_articulado.php?artigo_id=873A0001&nid=873&tabela=leis> | `(?<=a mais recente </a></span><span[^>]*> \()[^)]+` | `DL n.º 41/2023, de 02/06` | 登记 2006 年原文；DL 41/2023 只移转 AIMA 职权（SRC-485） |
| SRC-545 Lei 47/2026（无国籍身份认定） | <https://www.pgdlisboa.pt/leis/lei_mostra_articulado.php?artigo_id=4066A0001&nid=4066&tabela=leis> | `ainda não sofreu alterações` | `ainda não sofreu alterações` | 没有修订 |
| SRC-873 Lei 67/2003（临时保护法） | <https://www.pgdlisboa.pt/leis/lei_mostra_articulado.php?artigo_id=1585A0001&nid=1585&tabela=leis> | `(?<=a mais recente </a></span><span[^>]*> \()[^)]+` | `Lei n.º 20-A/2025, de 26/02` | 登记 2003 年原文和 Lei 20-A/2025；中间的 DL 41/2023 只改由谁决定、由谁办理（SRC-485 pp36–37） |
| SRC-860 Código Penal art. 19（刑事责任年龄） | <https://www.pgdlisboa.pt/leis/lei_mostra_articulado.php?artigo_id=109A0019&nid=109&tabela=leis> | `Os menores de \d+ anos são inimputáveis` | `Os menores de 16 anos são inimputáveis` | 只看这一条的原句；法典其他条文的修订不影响结论 |

### 德国

联邦法律信息门户（司法部，试运行）的接口，取现行版的日期与序号。这些法律登记的是 gesetze-im-internet.de 的现行地址，但每周核对的运行器经常连不上那个网站（`connect timeout`），所以在这里另看版本。接口还在试运行，格式可能变，收录也不全：没有 AsylG、BMG、SGB VI、SGB XII。

| 法规 | 官方查版本的地址 | 取值正则 | 登记值 | 说明 |
|---|---|---|---|---|
| SRC-100 AufenthG | <https://testphase.rechtsinformationen.bund.de/v1/legislation?eli=eli/bund/bgbl-1/2004/s1950> | `(?<="legislationIdentifier":"eli/bund/bgbl-1/2004/s1950/)[^"]+(?=/deu")` | `2026-10-22/1` | 与登记快照的 "Zuletzt geändert" 同一天 |
| SRC-101 StAG | <https://testphase.rechtsinformationen.bund.de/v1/legislation?eli=eli/bund/hist/1913/0722-102-1> | `(?<="legislationIdentifier":"eli/bund/hist/1913/0722-102-1/)[^"]+(?=/deu")` | `2026-07-21/1` | 与登记快照的 "Zuletzt geändert" 同一天 |
| SRC-410 AufenthV | <https://testphase.rechtsinformationen.bund.de/v1/legislation?eli=eli/bund/bgbl-1/2004/s2945> | `(?<="legislationIdentifier":"eli/bund/bgbl-1/2004/s2945/)[^"]+(?=/deu")` | `2026-10-22/2` | 与登记快照的 "Zuletzt geändert" 同一天 |
| SRC-411 EinbTestV | <https://testphase.rechtsinformationen.bund.de/v1/legislation?eli=eli/bund/bgbl-1/2008/s1649> | `(?<="legislationIdentifier":"eli/bund/bgbl-1/2008/s1649/)[^"]+(?=/deu")` | `2024-06-21/1` | 与登记快照的 "Zuletzt geändert" 同一天 |
| SRC-412 IntV | <https://testphase.rechtsinformationen.bund.de/v1/legislation?eli=eli/bund/bgbl-1/2004/s3370> | `(?<="legislationIdentifier":"eli/bund/bgbl-1/2004/s3370/)[^"]+(?=/deu")` | `2026-07-22/1` | 与登记快照的 "Zuletzt geändert" 同一天 |
| SRC-422 FreizügG/EU | <https://testphase.rechtsinformationen.bund.de/v1/legislation?eli=eli/bund/bgbl-1/2004/s1986> | `(?<="legislationIdentifier":"eli/bund/bgbl-1/2004/s1986/)[^"]+(?=/deu")` | `2026-10-22/1` | 与登记快照的 "Zuletzt geändert" 同一天 |

## 登记备注（按 SRC）

### SRC-001 CP 1707

- PDF 共 62 页（`pdfinfo`）。PDF 物理页 = 页脚印刷页码 + 4（例：Table 1 在物理 p46，页脚印 42）。p2 为空白页。
- 常用定位（物理页）：Introduction 与最低要求 p8–p9；"实施前发布技术与操作指引" p10；Ch.1 Character p11–p12；Ch.2 Contribution p14–p19（收入门槛与税档联动、收入豁免 p15，"best years" p16，家庭合并收入 p17，British connection 与 public funds p18，案例 Individual A–D p19）；Ch.3 Integration p20–p21（B2 及豁免 p21）；Ch.4 Residence p22–p24（core / high talent permission 定义在 p23 注 9、10，不计入路线清单 p24）；Ch.5 Dependants p28–p31（伴侣同时 / 后到 p29，案例 p31）；Ch.7 难民 p36–p40（Safe and Legal p37，Core Protection / Protection Work and Study 与非法入境 +10 p38（注 14 为 2026-03-02 前申请庇护者），Article 31、英语、public funds 与 asylum support 偿还 p39，案例 Individual A–D p40）；Ch.8 过渡安排 p41–p45（案例 p45）；Table 1 p46；Table 2（难民路径）p47–p48；完整影响评估 p54。

- 2026-11-15 补存 [accessible HTML](https://www.gov.uk/government/consultations/earned-settlement/outcome/a-fairer-pathway-to-settlement-government-response-to-the-consultation) 与[咨询集合页](https://www.gov.uk/government/consultations/earned-settlement)。HTML 自身 `first-published-at`／`public-updated-at` 和集合页 `Updates to this page` 均为 2026-11-12；这是补充格式的日期，政策回应仍首发于 2026-11-02。内部 `updated-at` 不作为政策版本日；不另建等权政策编号，不覆盖原 PDF。
- `policy-sources/2026-11-12-cp1707-government-response-accessible.html` → <https://www.gov.uk/government/consultations/earned-settlement/outcome/a-fairer-pathway-to-settlement-government-response-to-the-consultation>
- `policy-sources/2026-11-12-earned-settlement-consultation.html` → <https://www.gov.uk/government/consultations/earned-settlement>
- HTML 定位：`#earnings`、`#how-earnings-will-be-assessed`、`#household-income`、`#public-funds`、`#chapter-6-vulnerable-groups---how-will-vulnerable-groups-be-treated`、`#chapter-8-transitional-arrangements-and-existing-care-workers`、`#in-summary`、`#annex-b-the-economic-case-for-change-`。HTML 小节锚点与 PDF 页序分开引用；收入年数与挂钩税种的分歧仍在，不能据格式更新关闭 PD-041／042。

### SRC-002 下议院（HC Deb vol 792）

- 快照为 Hansard 官方 API（`https://hansard-api.parliament.uk/debates/debate/09F388D2-539E-4B0A-ABE2-D3195B14AF0E.json`）返回的 JSON，内容与网页版一致：hansard.parliament.uk 网页对脚本请求返回 403，网页已于 2026-11-04 在浏览器中打开并核对过下列句子。
- 陈述 15:47 开始（col 583）。**内政大臣的开场陈述本身没有给出实施时间表**；时间表出现在她回答 Home Affairs Committee 主席 Dame Karen Bradley 的提问时（col 593，contribution 锚点 `#contribution-912FA19F-4360-4FC7-A496-1DA8CA1436FE`，约 16:29）。
- 概括：已公布的改动将从 2026 年 12 月的那一批 Immigration Rules 修改开始提交（laid），并在 2027 年内陆续实施；影响评估和其他详细指引会随改动推出时提供。同一场问答中她另说影响评估将"大约在规则提交时"按常规发布（col 604）。

### SRC-003 上议院（HL Deb vol 860）

- 快照为 Hansard 官方 API（`https://hansard-api.parliament.uk/debates/debate/5D3D04DB-0971-4B22-B841-6414AAFAA8C9.json`）返回的 JSON；网页已于 2026-11-04 在浏览器中打开核对。
- 19:31 由 Lord Collins of Highbury 复述下议院陈述（cols 1415–1418）。时间表句**不在复述文本内**，而在他回答 Baroness Lister of Burtersett 的提问时（cols 1423–1424，锚点 `#contribution-0681E679-F8C2-48A1-9C1E-54A4705E8C2E`，20:04 时间戳之后）。
- 概括：实施的第一阶段——修改 Immigration Rules——12 月开始，2027 年 1 月生效；2027、2028 年还会有进一步的规则修改；实施前将发布更多技术细节和完整影响评估。
- 与 SRC-002 的关系：两院说法相容但精度不同（下议院"12 月开始提交、2027 年内实施"；上议院"12 月开始、2027-01 生效，后续 2027–2028 继续"）。生效日以届时提交的 Statement of Changes 为准，在它出现前引擎应把具体生效日视为 `UNKNOWN`。

### SRC-004 Appendix Skilled Worker

- 版本：gov.uk 变更记录最近一条 2026-10-08 "Changes made with reference to Statement of Changes HC 584"；此前 2026-08-03（HC 259）、2026-04-08（HC 1691）。页面头部 "Updated: 30 November 2026" 是整个 Immigration Rules 手册的更新日（当日改的是 Appendix Student，HC 584），本 Appendix 版本日仍为 2026-10-08。
- **£41,700 一般门槛 + going rate（入境 / 续签）**：SW 4.2 的积分表 Option A——薪资须同时不低于 £41,700/年和该 SOC 2020 代码的 going rate；going rate 取值规则见 SW 8.1（Option A 用 Appendix Skilled Occupations Table 1 或 1a）。其他选项（B–K）对应 PhD、Immigration Salary List、新入职、过渡群体等较低数字（£37,500 / £33,400 / £31,300 / £28,200 / £25,000，配合 going rate 的 70%、80%、90% 或 100%），由 SW 4.2(a)–(d) 限定适用。薪资计算方式见 SW 14.1–SW 14.5。
- **settlement**：SW 21.1（连续 5 年）、SW 21.2（可计入路线）、SW 22.1（Appendix Continuous Residence）、SW 22A.1–22A.2（2027-03-26 起 B2，HC 1691 插入）、SW 23.1（Appendix KOL UK）、SW 24.3 表 row A（£41,700 + Table 1/1a going rate；rows B–E 为 £33,400 / £31,300 / £25,000 等例外）、SW 24.4（薪资计算与缺勤）。
- **dependent partner / child settlement**：SW 38.1–SW 38.2（suitability）；SW 39.1（P 同时作为 Skilled Worker 获批定居，或已定居 / 入籍且当时持 Skilled Worker 许可）、SW 39.2–SW 39.4（最近一次许可为 P 的 dependant、Appendix Relationship with Partner、子女的关系要求在 Appendix Children）；SW 40.1、SW 41.1–SW 41.2 已 DELETED，子女的照护与年龄 / 独立生活要求改由 SW 41A.1 引用 Appendix Children；SW 42.1（伴侣连续 5 年持 P 的 dependent partner 许可，无薪资要求）；SW 43.1（Appendix Continuous Residence）；SW 44.1（2027-03-26 前 B1、此后 B2，除非豁免）、SW 44.2；SW 45.1（18 岁及以上须 Appendix KOL UK）；SW 46.1–SW 46.2（决定与 Administrative Review）。
- 入境英语积分 SW 4.1 / SW 7.1：现行为 B2（最近一次 Skilled Worker 许可按 B1 授予者可继续用 B1）。
- **CoS 日期能推出什么**（任务 285 核对原文，用于判断许可是不是某日之前申请的）：
  - CoS 不早于某日签发的，申请也不早于那一天：申请时必须已经持有 CoS（SW 1.2(d)）。
  - CoS 比某日早 3 个月以上签发的，**不能**据此断定申请早于那一天。SW 1.2(d) 对一般的 CoS 是申请前 3 个月内签发，对挂 Sponsorship Reference Number 的是 90 天，还要扣掉担保方提交的修改在审查中的天数，没有上限。两种都叫 Certificate of Sponsorship（SRC-060 INTRO2），问卷分不出是哪一种。SW 1.6 对不符合的也只说可以拒收。
  - CoS 上的开工日不晚于申请后 3 个月（SW 5.1(c)），但许可起始日不是开工日：境内申请从作出决定那天起算（SRC-050 §23.1），审批拖延会让许可晚开始。所以许可开始得晚，只能说明多半是后来申请的，不能判否。

### SRC-005 Appendix Long Residence

- 版本：2026-10-08（HC 584）；此前 2026-08-03（HC 259）、2026-03-26（HC 1691）。
- 现行规则下 Student / Graduate 时间可计入 10 年：LR 11.1(a) 只排除 Appendix Ukraine Scheme、Visitor、Short-term Student (English language)、Seasonal Worker 的许可（permission to stay 阶段同理见 LR 3.1）。不计入的期间见 LR 11.2。
- LR 13.1：2027-03-26 之前申请为 B1，之后为 B2（HC 1691 APP LR1）。

### SRC-006 Public funds

- 版本：gov.uk `public_updated_at` 2025-04-09（该 HTML publication 无变更记录列表）。页面无段落编号，按小节锚点引用：
  - `#benefits-open-to-new-claims`：属于 immigration public funds 的福利（含 Universal Credit、State Pension Credit、Personal Independence Payment、Carer's Allowance、Housing Benefit 等）。
  - `#contributory-benefits-and-statutory-payments`：**不**属于 public funds 的缴费型福利和法定支付（New Style JSA、New Style ESA、Maternity Allowance、Statutory Sick Pay、Statutory Maternity Pay 等法定育儿支付）。
- Earned Settlement 的"specified public funds"范围尚未确定：SRC-001 p18 说先沿用此定义，纳入范围与豁免在实施前另行公布。

### SRC-007 HC 1691

- 结论：**属实**。二手来源的说法与原文一致，但需要两点精确化：(1) 相关条款本身 2026-03-26 已写入 Rules，只是条文按"申请日是否在 2027-03-26 及以后"区分 B1 / B2，所以对引擎而言生效日是 **申请日 ≥ 2027-03-26**；(2) 适用于多条路线，不只 Skilled Worker。
- 正文 PDF 48 页，物理页 = 页脚印刷页 + 4。Implementation 一节在物理 p6–p8：APP SW5、APP LR1、APP EL1、APP KOLL2–7、APP ROB1–2、APP UKA1–2、APP GT6–7、APP SCU1–2、APP INNF1、APP ISP1–2、APP CRP1、APP BP1、APP PL1–2、APP SF1–2 等列在"2026-03-26 生效，此前提交的申请按 2026-03-25 的 Rules 审理"一组（p7）。
- Skilled Worker：物理 p24（印刷页 20）APP SW5 在 SW 22.1 后插入 SW 22A.1（申请日 ≥ 2027-03-26 须口语和听力达到 CEFR B2，除非豁免）与 SW 22A.2。现行 Appendix Skilled Worker 快照（SRC-004）中已有该条文，核对一致。
- Explanatory Memorandum（22 页，物理页 = 印刷页）：5.60 列出受影响路线（Appendix KoLL、Skilled Worker、T2 Minister of Religion、Representative of an Overseas Business、UK Ancestry、Global Talent、Scale Up、Innovator Founder、International Sportsperson、Child Relative (Sponsors with Protection)、Long Residence、Bereaved Partner、Private Life、Settlement Family Life）；5.61 说明这是落实 2025-05 White Paper（SRC-012）的承诺；5.62 说明改动 2027-03-26 生效、适用于已在 settlement 路径上的人、推迟一年是为了给申请人准备时间（物理 p13–p14）。
- gov.uk 出版页 URL 的 slug 写成 "hc-1619"，是 gov.uk 的笔误，页面标题与 PDF 均为 HC 1691。

### SRC-008 Appendix Continuous Residence

- 版本：2025-11-11（HC 1333）；此前 2025-07-29（HC 836）。
- 计算起点 CR 1.1；不算合法在场的期间 CR 2.1；任意 12 个月不超过 180 天 CR 3.1（2018-01-11 前许可的旧口径 CR 3.2，Long Residence 专用口径 CR 3.3，可豁免的缺席原因 CR 3.4）；连续居住中断 CR 4.1–4.4；随行家属缺席 CR 5.1。

### SRC-009 / SRC-016 IAA

- SRC-009 是 gov.uk HTML publication（首发 2026-07-14，最近更新 2026-10-05）。§1.1 引用 Immigration and Asylum Act 1999 的定义：immigration advice 是就相关移民事项向个人提供、且提供者知道与该个人相关的意见；immigration services 是代表个人向法院 / 审裁庭或政府部门作陈述。§1.1 还说明这些活动在"in the course of business"中进行即受监管，不论是否营利，包括偶尔的帮助。§1.3：依该法 s.84(2)，非 qualified person 提供 immigration advice / services 属犯罪。
- SRC-016（IAA 机构介绍页，2025-01-16）：IAA 调查投诉、对非法提供移民意见者调查并起诉。
- 对产品的含义（不属本任务，只记录）：针对具体个人情况给出移民结论可能落入受监管的 immigration advice，产品文案与免责声明需要法律评估。

### SRC-010 / SRC-011 监控类参考

- `policy-sources/2026-12-15-govuk-content-api-docs.html` → <https://content-api.publishing.service.gov.uk/>，2026-12-15 刷新（26,927 字节）：首页导语改写为 "The GOV.UK Content API is a public, read-only API that provides access to the content and metadata for supported pages on the GOV.UK website as JSON."，含义未变；导语新增 JSON 链接，"What you can do"、"What you cannot do" 两节去掉 JSON、GOV.UK 链接，文字未变。所引用途、覆盖范围未变。此前版本：`2026-12-13-govuk-content-api-docs.html`（2026-12-13 刷新，26,925 字节：首页侧栏导航调整）、`2026-11-29-govuk-content-api-docs.html`。
- `policy-sources/2026-12-21-govuk-content-api-reference.html` → <https://content-api.publishing.service.gov.uk/reference.html>，2026-12-21 刷新（任务 248，37,357 字节）：Rate limiting 一节第二句里的 "GOV.UK Content API" 变成未渲染的模板变量 `<%= data.api_names.content %>`（文档站模板故障，12-15 起未修），"There is a maximum limit of 10 requests per second per client." 未变；所引字段与限流未变。此前版本：`2026-12-13-govuk-content-api-reference.html`（sha256 `ed5a712629272af43aa5fc5ce708e94253d1ed88a56d21a109ef6d059beae490`；2026-12-13 刷新，37,340 字节：API reference 侧栏导航调整）、`2026-11-29-govuk-content-api-reference.html`。

- SRC-010 首页小节 `#what-you-can-do-with-this-api` 说明如何引用 GOV.UK 内容并保持更新。`#what-you-cannot-do-with-this-api`（2026-11-19 版为 `#what-you-can-39-t-do-with-this-api`）说明覆盖范围限于 www.gov.uk 页面，附件和图片无法直接获取，搜索等动态生成内容不可用。
- SRC-010 的旧首页 `#quick-start` 和 `#authentication` 改见 [Get started](https://content-api.publishing.service.gov.uk/get-started.html) 和该页的 `#authentication`，使用 API 仍无需认证。旧首页 `#rate-limiting` 改见 [API reference 的 Rate limiting](https://content-api.publishing.service.gov.uk/reference.html#rate-limiting)，每客户端仍最多 10 请求/秒。旧首页 `#beta-software` 已移除。
- SRC-010 的字段 `content_id`、`public_updated_at`、`first_published_at` 仍见 [API reference 的 ContentItem](https://content-api.publishing.service.gov.uk/reference.html#schema-contentitem)。Appendix 响应中的 `details.change_history` 按实际 JSON 核对，样例见 SRC-034、SRC-035。
- SRC-010 旧版（抓取日 2026-11-04）保留 `policy-sources/2026-11-04-govuk-content-api-docs.html` 和 `policy-sources/2026-11-04-govuk-content-api-reference.html`。新页面未注明发布日期，快照以抓取日 2026-11-19 命名。
- 本任务实际用 Content API（`https://www.gov.uk/api/content/<path>`）读取了各 Appendix 的 `public_updated_at` 与 `change_history`，可作为第二阶段变更检测的可行性证据。
- SRC-011：`/new` 页面是动态的，快照只证明 2026-11-04 时的说明文字；feed 本身未入库（内容每天变）。

任务 150（2026-11-29）刷新快照，此前版本：`2026-11-19-govuk-content-api-docs.html`、`2026-11-19-govuk-content-api-reference.html`。Content API 文档首页与 API reference 的介绍文字、目录重写（"What you can’t do" 改为 "What you cannot do"，锚点改为 `#what-you-cannot-do-with-this-api`，新增 Before you start、Base URL 等小节）；`#rate-limiting` 仍写每客户端最多 10 请求/秒，`#schema-contentitem` 仍在。参考来源，规则未引用。

### SRC-012 / SRC-013 政策文件

- SRC-012 White Paper PDF（web-optimised 版）80 页，物理页 = 页脚印刷页 + 3。¶257（物理 p71）：settlement 英语要求在多数路线从 B1 升至 B2；¶264（物理 p72）：settlement 标准合格期升至 10 年；¶265：British citizen 的非英籍家属保留 5 年；¶266–267：将就缩短合格期的积分方案另行咨询（即 SRC-013）。gov.uk 出版页另有 print-ready PDF（82 页）、可访问 HTML 版和 2026-01-20 追加的威尔士语版，未入库。
- SRC-013 咨询文件 PDF 60 页，物理页 = 页脚印刷页 + 4。物理 p10：咨询的选项包括基准合格期 10 年、Skilled Worker 中 RQF 6 以下岗位 15 年等；物理 p8：对经 Health and Care 签证入境的低技能、低薪群体另设 15 年基准的方案。gov.uk 咨询页的 `closing_date` 为 2026-02-13，2026-11-02 在同一页面追加了政府回应（SRC-001）。

### SRC-014 / SRC-015

- Appendix English Language 版本 2026-03-26（HC 1691），settlement 英语豁免 EL 1.1（65 岁及以上、未满 18、残障；EL 1.1(d)(iii)/(iv) 以 2027-03-26 为界）。
- Appendix KOL UK 版本 2025-04-09（HC 733），豁免 KOL 1.1，满足方式 KOL 2.1。注意 HC 1691 修改的 "Appendix KoLL" 是另一个 Appendix（Knowledge of Language and Life），不是 KOL UK。

## 二手来源（仅交叉验证，2026-11-04 用于核对 SRC-001 要点与时间表）

| 标题 | URL |
|---|---|
| Mishcon de Reya: UK earned settlement reforms | https://www.mishcon.com/news/uk-earned-settlement-reforms |
| Lewis Silkin: Home Office sets out revised earned settlement framework | https://www.lewissilkin.com/insights/2026/11/03/home-office-sets-out-revised-earned-settlement-framework-102o7co |
| Fox Williams: Earned Settlement — what the new ILR rules mean | https://www.foxwilliams.com/2026/11/03/earned-settlement-what-the-home-secretarys-new-ilr-rules-mean-for-workers-and-families/ |
| EIN: Earned settlement — policy announced, law not yet changed | https://www.ein.org.uk/blog/earned-settlement-government-has-announced-its-policy-law-has-not-yet-changed |
| Paragon Law: A Fairer Pathway to Settlement explained | https://www.paragonlaw.co.uk/resources/earned-settlement-uk-fairer-pathway-to-ilr |
| DavidsonMorris: Skilled Worker minimum salary 2026 | https://www.davidsonmorris.com/skilled-worker-visa-minimum-salary |

## 二手来源（仅交叉验证，2026-11-19 用于核对学生、毕业生路线）

UKCISA 是英国国际学生事务委员会。下列页面抓取于 2026-11-19，核对结果见 [docs/research/2026-11-19-ukcisa-crosscheck.md](research/2026-11-19-ukcisa-crosscheck.md)。页面内各段更新日期不一，数字一律以一级来源为准。

| 标题 | URL |
|---|---|
| UKCISA: Graduate route | https://www.ukcisa.org.uk/student-advice/working/graduate-route/ |
| UKCISA: Skilled Worker route | https://www.ukcisa.org.uk/student-advice/working/skilled-worker-route/ |
| UKCISA: Working after studies | https://www.ukcisa.org.uk/student-advice/working/working-after-studies/ |
| UKCISA: Student work | https://www.ukcisa.org.uk/student-advice/working/student-work/ |
| UKCISA: Student route eligibility and requirements | https://www.ukcisa.org.uk/student-advice/visas-and-immigration/student-route-eligibility-and-requirements/ |
| UKCISA: Student route applying in the UK | https://www.ukcisa.org.uk/student-advice/visas-and-immigration/student-route-applying-in-the-uk/ |
| UKCISA: Student route bringing your family | https://www.ukcisa.org.uk/student-advice/visas-and-immigration/student-route-bringing-your-family/ |
| UKCISA: Student immigration the basics | https://www.ukcisa.org.uk/student-advice/visas-and-immigration/student-immigration-the-basics/ |

## 研究报告引用标记 → 来源映射（任务 0.3 已逐条核对，2026-11-04）

报告 `docs/research/2026-11-03-deep-research-report.md` 的 57 处引用共用 30 个研究工具内部 ID，报告里没有给出任何 URL，工具当时实际打开的页面已无法还原。因此本表的方法是：**逐条找出引用该 ID 的句子，把句子里的论点与本表登记的快照原文核对，填入能支撑该论点的确定位置**。"报告行"指该文件的行号。SRC-001 的 `p<N>` 是 PDF 物理页（见上方定位约定）。

| 报告引用 ID | 报告行 | 被引用的论点（概括） | 确定来源与位置 | 核对说明 |
|---|---|---|---|---|
| turn380943view0 | 7, 17, 584, 614 | 2026-11-02 发布政府回应；默认 10 年、3/5/10/20 年路径；实施前另发技术指引与完整影响评估 | SRC-001 p1、p3（2026-11 / CP 1707）；p8–p9（最低要求、10 年起点、四原则）；p10（实施前发布技术与操作指引）；p46 Table 1；p54（完整影响评估随实施准备） | 一致。发布日 2026-11-02 另见 gov.uk 咨询页变更记录（SRC-013 页面） |
| turn218854search0 | 7 | 下议院同日陈述：首批修改 2026-12 起提交、2027 年内实施 | SRC-002 HC Deb vol 792 col 593，`#contribution-912FA19F-4360-4FC7-A496-1DA8CA1436FE` | 内容一致；但出处是内政大臣回答 Home Affairs Committee 主席的问答，不在开场陈述中 |
| turn218854search1 | 7 | 上议院陈述：首批规则预计 2027-01 生效，2027–2028 继续修改 | SRC-003 HL Deb vol 860 cols 1423–1424，`#contribution-0681E679-F8C2-48A1-9C1E-54A4705E8C2E` | 内容一致；出处是 Lord Collins 回答 Baroness Lister，不在复述的陈述文本中 |
| turn377160view0 | 19, 95, 132, 535 | Long Residence 关闭；临时路线时间不再计入；core / high talent 路线归类；以个人时间线建模 | SRC-001 p23（Long Residence 关闭、可计入路线、注 9 core permission、注 10 high talent permission）、p24（不计入路线清单） | 一致 |
| turn377160view1 | 61, 76, 126, 227, 516, 531, 614 | "best years" 是为照顾产假、照护、疾病；收入要求豁免；门槛随税档变化；settlement 收入判断与签证薪资判断不同 | SRC-001 p15（门槛与所得税档联动、儿童 / 65 岁及以上 / 身心状况豁免、收入波动的理由）、p16（best years 三种计法） | 一致 |
| turn377160view2 | 126 | B2 英语一般规则也有年龄、健康豁免 | SRC-001 p21 | 一致（儿童、65 岁及以上、身心状况） |
| turn377160view3 | 95 | 路线归类（core permission、high talent、排除路线） | SRC-001 p23 注 9、注 10；p24 | 一致 |
| turn444181view0 | 31, 128 | 四个维度与不可被收入抵消的最低要求；成年人在英犯罪记录即拒绝，含判刑、罚款、社区刑、部分庭外处置；海外定罪 | SRC-001 p8–p9（最低要求、四原则）；p11–p12（Ch.1 Character，"no criminality" 在 p12） | 一致 |
| turn991133view0 | 42 | 3/5/10/20 年路径的收入数字与"best years"（"总结表和正文"） | SRC-001 p46 Table 1；p15–p16 | 一致。注意 p15 写 £12,571 "至少三年"，p16 与 Table 1 写"7 年中 5 年"，原文自相矛盾，已在分析文档 §3.2 记录 |
| turn991133view1 | 42 | 同上 | SRC-001 p15–p16；p46 Table 1 | 同上 |
| turn868569view0 | 42 | 门槛与税档挂钩，应作动态参数 | SRC-001 p15 | 一致 |
| turn868569view2 | 19 | Long Residence 关闭，Student / Graduate 不再自动累积 | SRC-001 p23–p24 | 一致 |
| turn648176search3 | 65, 76, 531, 584 | Skilled Worker 现行一般门槛 £41,700 且须达 going rate，部分类别数字不同；签证与 settlement 用不同薪资判断；Immigration Rules 2026-10-29 有更新 | SRC-004 SW 4.2 Option A 与 SW 8.1（£41,700 + going rate），SW 4.2 Options B–K（其他数字）；页面头部 "Updated: 29 October 2026" | 门槛与段落一致。2026-10-29 是整个 Rules 手册的更新日；Appendix Skilled Worker 本身最近一次修改是 2026-10-08（HC 584） |
| turn673303search15 | 65 | 现行 Skilled Worker 是 settlement 路线，通常要求 5 年连续合资格居留 | SRC-004 SW 21.1–SW 21.2（settlement 薪资 SW 24.3） | 一致 |
| turn673303search0 | 95 | 路线归类"来自现行各 Appendix" | 无法确认 | 原指向可能是 Scale-up / Global Talent / Innovator Founder 等 Appendix，这些不属 MVP-0，未登记快照，无法核对其中段落。该句论点本身由 SRC-001 p23 注 9–10、p24 支撑 |
| turn673303search1 | 95 | 同上 | 无法确认 | 同上 |
| turn673303search3 | 95 | 同上 | 无法确认 | 同上 |
| turn673303search2 | 535 | 现行 Long Residence 下多数合法 Student / Graduate 时间可计入 10 年 | SRC-005 LR 11.1(a)（settlement；permission to stay 阶段为 LR 3.1）；SRC-001 p23 对现行规则的描述 | 一致：LR 11.1(a) 只排除 Ukraine Scheme、Visitor、Short-term Student (English language)、Seasonal Worker |
| turn648176search4 | 99, 549 | 属于 / 不属于 immigration public funds 的福利清单 | SRC-006 `#benefits-open-to-new-claims`、`#contributory-benefits-and-statutory-payments` | 一致（原文为 State Pension Credit） |
| turn648176search5 | 99 | 同上 | SRC-006 同上两个小节 | 一致 |
| turn991133view2 | 120, 516, 549 | 3/5/10 年路径要求申请前 5 年未用 specified public funds，否则 20 年；纳入范围与豁免实施前另定 | SRC-001 p18（另见 p46 Table 1） | 一致 |
| turn997970view3 | 120, 516 | 同上（实施前进一步规定） | SRC-001 p18 | 一致。旧版映射写成 Ch.8 / p40–44，有误 |
| turn997970view0 | 124, 466 | 家庭合并收入 £25,142，只能一方依赖另一方；官方示例中的合并收入家庭 | SRC-001 p17；p19 Individual C | 一致 |
| turn997970view2 | 124, 132, 466, 614 | 伴侣同时入境可同时 settlement，后到者须自己完成合格期；官方示例中的后到伴侣 | SRC-001 p29；p31（Dependants: In Practice，Individual A、B） | 一致 |
| turn991133view4 | 466 | 官方示例：social worker、British citizen 配偶、公共资金使用者、care worker 过渡案例 | SRC-001 p19（Contribution: In Practice，Individual A–D）；p45（Transitional Arrangements: In Practice，Individual A–C） | 一致 |
| turn218854search7 | 363, 608 | Content API 无需认证、返回 JSON、有 `public_updated_at` / `content_id`、可用于保持同步；只覆盖 www.gov.uk、不含附件和搜索结果；beta；10 req/s | SRC-010 首页 `#what-you-can-do-with-this-api`、`#what-you-can-39-t-do-with-this-api`、`#beta-software`、`#authentication`、`#rate-limiting`；reference.html content item schema | 一致 |
| turn218854search9 | 363 | 同上 | SRC-010 同上 | 一致 |
| turn218854search10 | 377, 608 | legislation.gov.uk 提供新立法 Atom feeds，目标与出版同步 | SRC-011 `/new` 页（"simultaneously, or at least within 24 hours"；Legislation feeds） | 一致 |
| turn648176search6 | 409 | immigration advice 指针对具体个人的意见；在经营过程中提供即受监管，不论是否营利 | SRC-009 §1.1、§1.3 | 论点一致。报告把原文 "in the course of business" 误译为"在 business course 中" |
| turn648176search7 | 409 | IAA 有调查、执法、起诉权 | SRC-016（About us） | 一致 |

## SRC-017 常用定位

- 版本：该 Appendix 的 [GOV.UK Content API 变更记录](https://www.gov.uk/api/content/guidance/immigration-rules/immigration-rules-appendix-skilled-occupations) 最近一条为 2025-11-11，说明为 “Updated to reflect Statement of Changes HC 1333”；此前为 2025-07-22（HC 997）。快照的 `govuk:public-updated-at` 同为 `2025-11-11T12:41:03+00:00`。页面头部 “Updated: 30 November 2026” 是整本手册的更新日，不作为此 Appendix 版本日。
- 各表锚点均从 `#table-<编号>-` 开始；数据行按表编号 + SOC 2020 代码定位，不使用 Equivalent SOC 2010 列。
- **Table 1**：基于 ASHE 中位数的 eligible SOC 2020 职业与 going rate；**Table 1a**：2025-07-22 前按旧规则获批、此后持续持有 Skilled Worker 许可者的附加职业（适用例外见该表引言）。两表取 `Going rate (SW – options A and D)` 列。
- **Table 2**：基于 ASHE 第 25 百分位的职业与 going rate；**Table 2aa**：2025-07-22 前获批者的附加职业（资格限制见引言）。两表取 `Going rate (SW – options F and I, GBM and SCU)` 列。
- **Table 2a**：2024-04-04 前获批的 Skilled Worker 附加职业，限制见该表引言；取 `Going rate (SW – option F)` 列。**Table 2b**：2024-04-04 前获批的 Global Business Mobility 附加职业，限制见该表引言；取 `Going rate (GBM – minimum rate)` 列。这些数据不表示所有职业都能用于 Skilled Worker。
- **Tables 1 / 1a / 2 / 2aa / 2a / 2b**：金额均为英镑年薪，基于每周 37.5 小时；首个金额为年薪，括号内是时薪。提取完整 going rate，不提取 70% / 80% / 90% 折扣列；Table 1 / 2 引言明确 settlement 仅适用完整 going rate 列。职业名称不包含同单元格内的后续 eligibility / Note 说明，限制仍以原表为准。
- **Table 3**：按国家薪级确定 going rate 的医疗 / 教育职业；本次仅提取 SOC 2020 代码与职业名。`Going rate (annual)` 中既有医生、牙医等按地区 / 职级列出的金额，也有指向 Table 4 / 5 的行，不能一律当作单一年薪。**Table 3a** 是国家薪级职业的附加清单（含 2025-07-22 前获批者及其他例外），本次未提取。
- **Table 4**：医疗职业按地区与 band 的国家薪级明细；**Table 5**：教育职业按地区与角色的国家薪级明细。本次不解析两表金额。
- **Table 6**：不合资格职业清单；附加清单职业的例外仍须查看各表引言。本次不提取 Table 6。
- **Table 3 行数口径**：保留原表全部 39 行与地区名称；其中 2211、2253、2312 各按 England / Scotland / Wales / Northern Ireland 列四行，因此共有 30 个唯一 SOC。该表按「SOC + 职业名」唯一；六张金额表则各自按 SOC 唯一，不能为满足去重而丢掉国家薪级职业的地区行。

## SRC-018 常用定位

- 版本：[GOV.UK Content API 变更记录](https://www.gov.uk/api/content/guidance/immigration-rules/immigration-rules-appendix-children) 最近一条为 2025-11-11，说明为 “Changes made with reference to Statement of Changes HC 1333”；此前为 2025-04-09（HC 733）。快照的 `govuk:public-updated-at` 同为 `2025-11-11T08:10:22+00:00`。页面头部 “Updated: 30 November 2026” 是整本手册的更新日。
- 适用范围：“Applicant applying as a dependent child” 一节列出的路线包含 Appendix Skilled Worker。
- **Age requirement**：CHI 1.1（申请日未满 18 岁，除非 CHI 1.2）；CHI 1.2（18 岁及以上也可，若最近一次获批的是父 / 母的 dependent child 许可，且 (a) 申请日仍有效或过期不超过 14 天，或 (b) Bereaved Partner / Victim of Domestic Abuse）。
- **Independent life requirement**：CHI 1A.1（不得 leading an independent life；本 Appendix 未给定义）。
- **Care requirement**：CHI 2.1（未满 18 岁时须有符合英国法律的照护与住宿安排）。
- **Relationship requirement: settlement**：CHI 4.1（P 同时获批同一路线定居，或已定居 / 入籍且此前持同一路线许可）；CHI 4.2（最近一次许可为 P 的 dependent child，或在英出生等）；CHI 4.3（另一位家长须同时获批、已定居或为英国公民，除非 P 是唯一在世家长或负唯一抚养责任，或有严重而紧迫的理由）。
- SW 41A.1 只引用其中的 care requirement 与 age and independent life requirement；关系要求经 SW 39.4 引用。

## SRC-019 常用定位

- 版本：[GOV.UK Content API 变更记录](https://www.gov.uk/api/content/guidance/immigration-rules/immigration-rules-appendix-immigration-salary-list) 最近一条为 2025-11-11，说明为 “Updated to reflect Statement of Changes HC 1333”；此前为 2025-07-22（HC 997）。`public_updated_at` 与快照的 `govuk:public-updated-at` 同为 `2025-11-11T12:42:52+00:00`。页面头部 “Updated: 30 November 2026” 是整本手册的更新日。
- 版本沿革（2026-12-13 复核同一变更记录，任务 221 review221-2；变更记录自任务 225 起归档为 SRC-818）：2024-04-04 首发（HC 590 插入，原文见 SRC-060 APP ISL1）、2024-10-08（HC 217）、2025-07-22（HC 997）、2025-11-11（HC 1333）。HC 1333 对本 Appendix 只改了 6131 行的条件措辞（SRC-716 APP ISL1），所以快照的职业行自 2025-07-22 起适用：HC 997 APP ISL1 整体替换的清单（SRC-817）与快照逐行相同，只差这处措辞。更早签发的 CoS 按更早版本审理：2024-04-04 至 2024-10-07 的 HC 590 版本见 SRC-060 APP ISL1（已收录，例如 SOC 1232 不在其上）；2024-10-08 起的 HC 217 版本只改了 2112、5235 两行的职业名称（SRC-816 APP ISL1–ISL2, p57），职业代码、条件与国家列都与 HC 590 版本相同，也按 SRC-060 APP ISL1 判断（任务 225）。参数 `skilledWorkerIslHc217From` 取 2024-10-08，`skilledWorkerIslVersionFrom` 取 2025-07-22。
- **段落定位**：该页没有 `ISL 1.1` 等编号；引用未编号的表前引言（以 “An occupation is only included on the list” 开始）及唯一职业表的 SOC 2020 行，不虚构 ISL 段落号。引言规定须使用 removal date 之前由 sponsor 向申请人签发的 certificate of sponsorship。
- **表格列**：`SOC 2020 occupation code and any further criteria` 同单元格包含四位代码、职业名及 “–” 后的 further criteria；`Included on the Immigration Salary List in:` 实际跨 England / Scotland / Wales / Northern Ireland 四个国家列，单元格原文为 `Yes` 或 `-`；末列为 `Removal date`。本任务数据中的 `nations` 按原表顺序组合值为 `Yes` 的国家名；`criteria` 保留原文措辞（包括 “all jobs”、Note 与后续段落），仅归一化 HTML 换行与空白，不解释条件。
- **行数口径**：唯一表格的 `<tbody>` 共 26 行，其中第 1 行是国家子表头，实际为 25 条职业。按原顺序保留职业行，不按 SOC 去重。1212、2111、5235 仅 Scotland，其余行列四国；removal date 原文为 `31 December 2026`，6135 / 6136 为 `22 July 2028`。这些日期与国家范围均见对应 SOC 行。
- **SRC-017 Table 3a 补充（任务 3.1）**：上文任务 2.6 的“本次未提取”是历史范围；现已从 SRC-017 同一快照脚本提取 8 行国家薪级职业的 SOC 2020 代码与职业名，保留原 `sources` / `occupations` 结构；不提取薪级金额。Table 3a 引言标为 RQF 3–5，适用限制仍以原表引言为准。

## SRC-020 常用定位

- 版本：[GOV.UK Content API 变更记录](https://www.gov.uk/api/content/guidance/immigration-rules/immigration-rules-appendix-hong-kong-british-national-overseas) 最近一条为 2026-10-08（Statement of Changes HC 584），与[手册变更记录](https://www.gov.uk/guidance/immigration-rules/updates) 中该 Appendix 的最近一条一致；`public_updated_at` 与快照的 `govuk:public-updated-at` 同为 `2026-10-08T07:31:23+01:00`，不取手册头部的 2026-11-30。
- **最近一次许可**：HK 55.2(d)（持有或最近持有 Hong Kong BN(O) route 许可）；HK 62.1(a)（最近一次获批许可须为 Hong Kong BN(O) route）。
- **Suitability**：HK 56.1–HK 56.2（Part Suitability、移民法违规与 immigration bail 及其例外）。
- **合格期 / 家庭成员**：HK 62.1(b)（Hong Kong BN(O) route 的 settlement 共用连续 5 年可定居路线许可要求，申请日未满 18 岁除外）；未编号引言区分 BN(O) Status Holder 与 BN(O) Adult Child，BN(O) Household Child 的关系及 household 定义见 HK 15.1–HK 15.3，未另列家庭成员的不同 settlement 合格期。
- **连续居留**：HK 63.1（HK 62.1 的期间须符合 Appendix Continuous Residence）。
- **英语**：HK 60.1（除非豁免，口语与听力至少 CEFR B1）；HK 60.2（引用 Appendix English Language）；本 Appendix 快照未列 2027-03-26 起改 B2 的条款。
- **KOL**：HK 61.1（申请日已满 18 岁且未满 65 岁须符合 Appendix KOL UK）。

## SRC-021 常用定位

- 版本：[GOV.UK Content API 变更记录](https://www.gov.uk/api/content/guidance/immigration-rules/immigration-rules-appendix-global-talent) 最近一条为 2026-08-03（Statement of Changes HC 259），与[手册变更记录](https://www.gov.uk/guidance/immigration-rules/updates) 中该 Appendix 的最近一条一致；`public_updated_at` 与快照的 `govuk:public-updated-at` 同为 `2026-08-03T09:59:24+01:00`，不取手册头部的 2026-11-30。
- **最近一次许可 / Suitability**：GT 8.3（持有或最近获批 Global Talent route 许可）；GT 9.1–GT 9.2（Part Suitability、移民法违规与 immigration bail 及其例外）。
- **3 年合格期**：GT 11.1(a)（Royal Society、British Academy、Royal Academy of Engineering 或 UKRI 背书）；GT 11.1(b)（Arts Council England 或 Tech Nation 的 exceptional talent 背书）；GT 11.1(c)（首次申请使用 Appendix Global Talent: Prestigious Prizes 所列奖项）。
- **5 年合格期**：GT 11.2（Arts Council England 或 Tech Nation 的 exceptional promise 背书）。
- **可计入路线 / 连续居留**：GT 11.3(a)–(h)（列明可组合计入的非 dependant 许可路线）；GT 12.1（引用 Appendix Continuous Residence）。
- **背书 / 收入**：GT 10.1（首次申请使用的背书不得被撤回）；GT 10.2(a)–(b)（最近一次许可期间在英国取得与奖项或背书领域相关的收入）。
- **英语**：GT 13.1(a)–(b)（除非豁免，申请日早于 2027-03-26 为口语与听力至少 CEFR B1，自该日起为 B2）；GT 13.2（引用 Appendix English Language）。
- **KOL**：GT 14.1（引用 Appendix KOL UK）。

## SRC-022 常用定位

- 版本：[GOV.UK Content API 变更记录](https://www.gov.uk/api/content/guidance/immigration-rules/immigration-rules-appendix-settlement-family-life) 最近一条为 2026-08-03（Statement of Changes HC 259），与[手册变更记录](https://www.gov.uk/guidance/immigration-rules/updates) 中该 Appendix 的最近一条一致；`public_updated_at` 与快照的 `govuk:public-updated-at` 同为 `2026-08-03T11:06:52+01:00`，不取手册头部的 2026-11-30。
- **最近一次许可**：SETF 1.3（持有或最近获批 Appendix FM 的 partner / parent 许可）。
- **Suitability**：SETF 2.1–SETF 2.7（Part Suitability、特定事由后的居留要求、移民法违规与 immigration bail）。
- **10 年合格期**：SETF 3.1(a)–(e)（连续 10 年及可组合计入的 family / private life 许可）；SETF 3.2(a)–(b)（补计其他可定居路线期间的条件，包括至少 1 年 Appendix FM 的 partner / parent 许可）。
- **5 年 / 10 年路线与财务定位边界**：未编号引言及 SETF 3.1–SETF 3.2 仅列本 Appendix 的 10 年路线；SETF 2.3–SETF 2.4 所列 5 年为 suitability 事由后的期间，本快照没有独立 5 年 settlement 路线或 financial requirement 段，不能据此定位另一条路线或财务门槛。
- **连续居留**：SETF 4.1（合格期须符合 Appendix Continuous Residence）。
- **英语**：SETF 5.1(a)–(b)（除非豁免，申请日早于 2027-03-26 为口语与听力至少 CEFR B1，自该日起为 B2）；SETF 5.2（引用 Appendix English Language）；dependent child 对应 SETF 15.1–SETF 15.2。
- **KOL**：SETF 6.1（除非豁免，引用 Appendix KOL UK）；dependent child 对应 SETF 16.1。
- **Partner 关系**：SETF 7.1(a)–(c)（伴侣为在英 British citizen、已定居者或同时申请 settlement 者）；SETF 7.2（Appendix Relationship with Partner）；SETF 7.3（以与当前伴侣的关系获批许可至少 1 年）。

## SRC-023 常用定位

- 版本：[GOV.UK Content API 变更记录](https://www.gov.uk/api/content/guidance/immigration-rules/immigration-rules-appendix-settlement-protection) 最近一条为 2026-04-08（Statement of Changes HC 1691），与[手册变更记录](https://www.gov.uk/guidance/immigration-rules/updates) 中该 Appendix 的最近一条一致；`public_updated_at` 与快照的 `govuk:public-updated-at` 同为 `2026-04-08T08:02:26+01:00`，不取手册头部的 2026-11-30。
- **最近一次保护许可**：STP 1.3(a)–(b)（按 asylum application 日期列明持有或最近获批的 refugee / humanitarian protection 许可类别）。
- **Suitability**：STP 2.1(a)–(g)（本 Appendix 自列的 criminality、conduct 与 public good 拒绝事由）。
- **合格期 / 连续期间**：STP 3.1(a)–(b)（在英国连续至少 5 年持 refugee status 或 humanitarian protection）；本 Appendix 未引用 Appendix Continuous Residence。
- **持续保护身份**：STP 4.1（保护身份未被撤销或放弃）；STP 4.2（safe return review 及其指向的撤销 / 不续期条款）。
- **保护许可与 settlement 的衔接**：STP 5.1（满足 suitability 与 eligibility 则授予 settlement）；STP 5.2（未满足 settlement 但仍有权享有保护身份时，继续给予至少 30 个月许可）；本 Appendix 未列首次保护许可的授予年限。
- **英语 / KOL**：本 Appendix 快照未列英语等级、Appendix English Language、Appendix KOL UK 或 2027-03-26 起 B2 的条款，无相应段号可登记。
- **Partner / child settlement — validity**：STP 6.1–STP 6.4（申请表、身份 / 生物信息、境内申请、最近许可及英国出生子女例外、无效申请）。
- **Partner / child settlement — suitability**：STP 7.1(a)–(g)（本 Appendix 自列的 criminality、conduct 与 public good 拒绝事由）。
- **Partner 关系**：STP 8.1(a)–(b)（P 同时在 protection route 获批 settlement，或 P 已在该路线定居且申请人在 P 定居时持其 partner 许可）；STP 8.2（Appendix Relationship with Partner）；STP 8.3 已 DELETED。
- **Child 要求**：STP 8A.1(a)–(c)（引用 Appendix Children 的年龄、照护及 settlement 关系要求）；STP 9.1–STP 9.2、STP 10.1 已 DELETED。
- **Partner / child 合格期 / 英语 / KOL**：快照的 partner / child settlement 部分 STP 6.1–STP 11.3 未列合格期、英语或 KOL 段。
- **Partner / child decision**：STP 11.1–STP 11.3（授予 settlement、仍符合 partner / child 许可资格时给予至少 30 个月 permission to stay，或拒绝申请）。

## SRC-024 常用定位

- 版本：[GOV.UK Content API 变更记录](https://www.gov.uk/api/content/guidance/immigration-rules/immigration-rules-appendix-fm-family-members) 最近一条为 2026-10-08（Statement of Changes HC 584），与[手册变更记录](https://www.gov.uk/guidance/immigration-rules/updates) 中该 Appendix 的最近一条一致；`public_updated_at` 与快照的 `govuk:public-updated-at` 同为 `2026-10-08T07:53:21+01:00`，不取手册头部的 2026-11-30。
- **来源地址**：任务单的 `/immigration-rules-appendix-family-members` 返回 HTTP 404，本表采用官方手册链接中的 `/immigration-rules-appendix-fm-family-members`。
- **Settlement 入口 / suitability**：R-ILRP.1.1(a)–(c)、(e)（双方在英国、有效申请、通过 S-ILR 并满足 E-ILRP，(d) 已 deleted）；S-ILR.1.1（不得因 Part Suitability 被拒）。
- **最近一次许可**：E-ILRP.1.2（申请人须在英国持有效 Appendix FM partner 许可，并列 overstayer 例外）。
- **5 年合格期 / 可计入许可**：E-ILRP.1.1、E-ILRP.1.3(1)(a)–(c)、(2)（连续至少 5 年 / 60 个月，计入 D-ECP.1.1 的 partner 入境许可、D-LTRP.1.1 的 partner 居留许可或其组合，排除 fiancé(e) / proposed civil partner 期间）。
- **关系要求**：E-ILRP.1.3(1A) 引用 E-LTRP 并排除 E-LTRP.1.2(c)–(f)，故伴侣身份按 E-LTRP.1.2(a)–(b) 为 British Citizen / settled；E-LTRP.1.7–E-LTRP.1.10（真实持续关系、有效婚姻 / civil partnership、此前关系结束、永久共同生活及同居证据）。
- **期间计算**：E-ILRP.1.4（只计同一伴侣的期间）；E-ILRP.1.5（Appendix FM-SE paragraph 26A 证据对应期间的境内要求例外）；E-ILRP.1.5A（特定 overstaying 期间可忽略）。
- **财务引用与储蓄倍数**：E-ILRP.1.3(1A)（须满足 Section E-LTRP，适用 E-LTRP.3.1(b)(ii) / E-LTRP.3.7(b)(ii) 时去掉 “2.5 times”）。
- **一般收入 / 储蓄**：E-LTRP.3.1(a)–(c)（指定年毛收入至少 £29,000，储蓄项列 £16,000 及收入缺口，或满足 E-LTRP.3.3）；E-LTRP.3.2(a)–(g)（允许的申请人 / 伴侣等收入与储蓄来源）。
- **财务过渡适用**：E-LTRP.3.5–E-LTRP.3.6（2024-04-11 前首次成功申请且仍持同一伴侣的指定许可者适用 E-LTRP.3.7，更换伴侣适用一般要求）。
- **过渡收入 / 储蓄**：E-LTRP.3.7(a)–(c)（£18,600，首名符合定义的 child 加 £3,800，其后每名加 £2,400，储蓄项列 £16,000 及收入缺口，或满足 E-LTRP.3.3）；E-LTRP.3.8（因子女数计算超过 £29,000 时只需 £29,000）。
- **财务替代 / 住宿**：E-LTRP.3.3(a)–(b)（伴侣领取列明福利时须证明 adequate maintenance and accommodation）；E-LTRP.3.4、E-LTRP.3.9（足够且不拥挤、不违反公共卫生规定的住宿）。
- **英语 / KOL**：E-ILRP.1.6（引用 Appendix KoLL，即 SRC-025；本段不直接列 B1 / B2，分段日期与等级见 KoLL 2.2(b)、(ba)、(c)(i)–(ii)，Life in the UK 见 KoLL 2.3）。
- **10 年路线与 SETF**：GEN.1.17（10 年合格期的 partner / parent 及其 dependent child settlement 必须依 Appendix Settlement Family Life 申请，不在 Appendix FM 审理）；R-ILRP.1.1(d) 已 deleted，不能从该项补造 10 年路线要求。

## SRC-025 常用定位

- 版本：[GOV.UK Content API 变更记录](https://www.gov.uk/api/content/guidance/immigration-rules/immigration-rules-appendix-koll) 最近一条为 2026-03-26（Statement of Changes HC 1691），与[手册变更记录](https://www.gov.uk/guidance/immigration-rules/updates) 中该 Appendix 的最近一条一致；`public_updated_at` 与快照的 `govuk:public-updated-at` 同为 `2026-03-26T09:33:27+00:00`。
- **适用与组合要求**：KoLL 1.1、KoLL 2.1（规定 indefinite leave 的英语与英国生活知识要求，通常须同时满足 KoLL 2.2 与 KoLL 2.3，Part 3 有例外）；本 Appendix 为 Appendix KoLL，不是 SRC-015 的 Appendix KOL UK。
- **英语证明途径**：KoLL 2.2(a)(i)、(iii)–(iv)（列明国籍或学历的指定证明）。
- **已有英语资格**：KoLL 2.2(b)(i)–(iii)、(ba)(i)–(iii)（以此前连续许可所依据的认可英语资格证明时，申请日早于 2027-03-26 至少 B1，自该日起至少 B2，且提供者在申请日仍获认可）。
- **英语考试**：KoLL 2.2(c)(i)–(ii)（认可中心的口语与听力考试，申请日前不超过 2 年，申请日早于 2027-03-26 至少 B1，自该日起至少 B2）。
- **Life in the UK**：KoLL 2.3(a)–(c)（通过获认可的 Life in the UK test，另列 Isle of Man / Guernsey / Jersey 的认可测试）。
- **一般豁免**：KoLL 3.1(a)–(c)（申请日未满 18 岁、至少 65 岁，或因身心状况由决策者认定不宜要求满足其中一项或两项）。
- **长期居留特定例外**：KoLL 3.2(a)(xi)–(xii)、(b)–(d)（包括 Appendix FM partner / parent 连续至少 15 年者，须同时满足 A2 等英语证明、努力学习仍未达 B1 / B2 的教师证明及国籍等限定，不是自动豁免）。
- **后续满足要求**：KoLL 3.3(i)–(iii)（paragraph 39C(c) 适用时，按所欠英语 / Life in the UK 项补足，英语等级亦以 2027-03-26 分 B1 / B2）。

## SRC-026 常用定位

- 版本：[GOV.UK Content API 变更记录](https://www.gov.uk/api/content/guidance/immigration-rules/immigration-rules-appendix-uk-ancestry) 最近一条为 2026-08-03（Statement of Changes HC 259），与[手册变更记录](https://www.gov.uk/guidance/immigration-rules/updates)中该 Appendix 的最近一条一致；`public_updated_at` 与快照的 `govuk:public-updated-at` 同为 `2026-08-03T09:50:43+01:00`，不取手册头部的 2026-11-30。
- **当前 / 最近一次许可**：UKA 10.1（申请 settlement 的人为 UK Ancestry route 上的人）；UKA 10.3（申请日须为 Commonwealth citizen）。本 Appendix 主申请人 settlement 部分未另列 “have, or have last been granted” 的最近一次许可段，不从 dependant 条款补造。
- **Suitability**：UKA 11.1–UKA 11.2（Part Suitability、移民法违规与 immigration bail 及其例外）。
- **仍须满足的资格条件**：UKA 12.1（继续满足 UKA 4.1 至 UKA 6.1）；UKA 4.1（祖父母或外祖父母之一出生于 UK 或 Islands）、UKA 5.1–UKA 5.3（本人及 dependants 的 adequate maintenance and accommodation、不得依赖 public funds、Appendix Finance 证据及可信第三方资助）、UKA 6.1（有能力工作且打算在英国寻找并从事工作）。
- **5 年合格期 / 可计入许可**：UKA 13.1（在英国持 UK Ancestry route 的主申请人许可满 5 年）；本段未列其他路线可组合计入，也未另列月数。
- **连续居留**：UKA 14.1（UKA 13.1 的期间须符合 Appendix Continuous Residence）。
- **英语**：UKA 15.1(a)–(b)（除非豁免，申请日早于 2027-03-26 为口语与听力至少 CEFR B1，自该日起为 B2）；UKA 15.2（引用 Appendix English Language）。
- **KOL**：UKA 16.1（引用 Appendix KOL UK）。
- **Partner / child settlement — validity**：UKA 28.1–UKA 28.4（申请表、费用 / 生物信息 / 身份、境内申请、P 的申请或定居身份、最近许可限制及无效申请）；其中 UKA 28.3A 列最近持 Student 许可者的额外条件。
- **Partner / child settlement — suitability**：UKA 29.1–UKA 29.2（Part Suitability、移民法违规与 immigration bail 及其例外）。
- **Partner / child 关系**：UKA 30.1–UKA 30.2、UKA 30.5（P 同时在 UK Ancestry route 获批 settlement，或已定居 / 入籍且定居时持该路线许可，partner 引用 Appendix Relationship with Partner，child 引用 Appendix Children 的 settlement 关系要求）；UKA 30.3–UKA 30.4 已 DELETED。
- **Partner / child 合格期定位边界**：UKA 31–32 已 DELETED（UKA 31.1、UKA 32.1–UKA 32.2），快照未列合格期。
- **Child 照护 / 年龄 / 独立生活**：UKA 32A.1(a)–(b)（引用 Appendix Children 的照护、年龄及独立生活要求）。
- **Partner / child maintenance**：UKA 33.1–UKA 33.3（本人、UK Ancestry 主申请人及其他 dependants 的足够生活费与住宿，不依赖 public funds；Appendix Finance 证据及可信第三方资助）。
- **Partner / child 英语 / KOL**：UKA 34.1(a)–(b)、UKA 34.2（除非豁免，口语与听力在申请日早于 2027-03-26 为至少 B1，自该日起至少 B2，并引用 Appendix English Language）；UKA 35.1（申请日 18 岁及以上须满足 Appendix KOL UK）。
- **Partner / child decision**：UKA 36.1–UKA 36.2（授予 settlement 或拒绝申请，拒绝后可按 Appendix AR 申请 Administrative Review）。

## SRC-027 常用定位

- 版本：[GOV.UK Content API 变更记录](https://www.gov.uk/api/content/guidance/immigration-rules/immigration-rules-appendix-innovator-founder) 最近一条为 2026-08-03（Statement of Changes HC 259），与[手册变更记录](https://www.gov.uk/guidance/immigration-rules/updates)中该 Appendix 的最近一条一致；`public_updated_at` 与快照的 `govuk:public-updated-at` 同为 `2026-08-03T10:23:50+01:00`，不取手册头部的 2026-11-30。
- **最近一次许可 / 背书有效性**：INNF 15.3（持有或最近获批 Innovator Founder 许可）；INNF 15.2(e)（Endorsing Body 或 Legacy Endorsing Body 的背书信须在申请日前不超过 3 个月签发且未撤回）；INNF 17.5（Legacy Endorsing Body 须与支持最近一次许可的机构相同）。
- **Suitability**：INNF 16.1–INNF 16.2（Part Suitability、移民法违规与 immigration bail 及其例外）。
- **3 年合格期 / 可计入许可**：INNF 18.1（在英国持 Innovator Founder 许可至少 3 年）；本段未列其他路线可组合计入，也未另列月数。
- **连续居留**：INNF 19.1（INNF 18.1 的期间须符合 Appendix Continuous Residence）。
- **业务持续性与申请人参与**：INNF 17.1(a)–(e)（对照此前背书的 business plan 有显著成果、Companies House 注册且申请人列为 director 或 member、active and trading、按资产 / 预期收入与支出判断未来至少 12 个月可持续、申请人在日常管理与发展中发挥 active key role）。
- **业务 / 投资条件，至少满足两项**：INNF 17.1(f)(i)（至少 £50,000 已投资并实际用于推进业务）；(ii)（最近 3 年客户数至少翻倍且高于提供可比主要产品或服务的其他英国企业平均客户数）；(iii)（显著研发活动且已申请英国知识产权保护）；(iv)（最近完整会计年度年毛收入至少 £1 million）；(v)（同一年度年毛收入至少 £500,000，其中海外出口至少 £100,000）；(vi)（为 settled workers 创造相当于至少 10 个全职岗位）；(vii)（相当于至少 5 个全职岗位，每个岗位平均年薪至少 £25,000，毛薪且不含 allowances）。
- **条件不可重复 / 团队与岗位限制**：INNF 17.2（同一 criterion 不能重复计为两项）；INNF 17.3（同时申请或已获 settlement 的团队成员不能共用同一达标成果）；INNF 17.4(a)–(c)（岗位至少存在 12 个月且合规、平均每周至少 30 小时有薪工作，符合条件的不同员工兼职可合并、settled worker 按入职时定义并持续任职整个所申报的 12 个月）。
- **英语定位边界**：主申请人 settlement 部分 INNF 15.1–INNF 21.6 未另列英语要求或 2027-03-26 分段；入境 / 续签的 INNF 5.1 积分表及 INNF 11.1–INNF 11.2 列的是四项能力均至少 CEFR B2（除非豁免，并引用 Appendix English Language）。本 Appendix 中按申请日早于 / 自 2027-03-26 分 B1 / B2 的 INNF 39.1–INNF 39.2 属 partner / child settlement，不是主申请人条款。
- **KOL**：INNF 20.1（引用 Appendix KOL UK）。
- **Partner / child settlement — validity**：INNF 32.1–INNF 32.3（申请表、费用 / 生物信息 / 身份、境内申请、P 的 settlement 申请或已定居 / 入籍身份及申请人的许可 / 出生条件、无效申请）。
- **Partner / child settlement — suitability**：INNF 33.1–INNF 33.2（Part Suitability、移民法违规与 immigration bail 及其例外）。
- **Partner / child 关系 / 最近许可**：INNF 34.1–INNF 34.4（P 同时作为 Innovator Founder 获批 settlement 或已定居 / 入籍时的条件、申请人最近 dependant 许可或英国出生 child 分支，child 引用 Appendix Children 的 settlement 关系要求，partner 引用 Appendix Relationship with Partner）。
- **Child 年龄 / 照护 / 独立生活**：INNF 35.1–INNF 35.2、INNF 36.1 已 DELETED；INNF 36A.1(a)–(b)（引用 Appendix Children 的照护、年龄及独立生活要求）。
- **Partner 合格期 / 连续居留**：INNF 37.1（在英国连续 5 年持 P 的 partner 许可）；INNF 38.1（该期间须符合 Appendix Continuous Residence）。
- **Partner / child 英语 / KOL**：INNF 39.1(a)–(b)、INNF 39.2（上述 B1 / B2 申请日分段及 Appendix English Language 的具体段号）；INNF 40.1（除非豁免，引用 Appendix KOL UK）。
- **Partner / child decision**：INNF 41.1–INNF 41.5（授予 settlement、转作 permission to stay 申请及其费用 / Immigration Health Charge、许可长度与条件、拒绝申请及 Administrative Review）。

## SRC-028 常用定位

- 版本：[GOV.UK Content API 变更记录](https://www.gov.uk/api/content/guidance/immigration-rules/immigration-rules-appendix-private-life) 最近一条为 2026-10-08（Statement of Changes HC 584），与[手册变更记录](https://www.gov.uk/guidance/immigration-rules/updates)中该 Appendix 的最近一条一致；`public_updated_at` 与快照的 `govuk:public-updated-at` 同为 `2026-10-08T07:41:18+01:00`，不取手册头部的 2026-11-30。
- **最近一次许可**：PL 11.3（持有或最近获批 Private Life 许可）；(a)（在英国出生的 child 例外）；(b)（2022-06-20 前获 Appendix FM 或规则外 dependent child 许可，且当时本可满足 PL 3.1(a) 的连续居留要求）；(c)（超过 18 岁、满足或曾满足 half-life test，且在 2022-06-20 前持有或最近获批 Appendix FM 或规则外 family / private life 许可）。
- **Suitability**：PL 12.1、PL 12.3–PL 12.7（Part Suitability；特定事由触发连续 10 年指定许可及刑期结束 / 事由被发现后首次许可起 5 年要求；非法入境的 10 年要求及 child / young adult 例外；可计入许可见 PL 12.6；移民法违规与 immigration bail 及其例外）。PL 12.2 已 DELETED。
- **未满 18 岁 7 年 / 18–24 岁 half-life 的许可入口**：PL 3.1(a)–(b)（申请日未满 18 岁、连续居留至少 7 年且不宜要求离境）；PL 4.1（申请日已满 18 岁且未满 25 岁、18 岁前抵英、在英国连续居留至少半生）。两段属于 permission to stay 的资格要求，不是通用的 settlement 合格期；PL 10.1–PL 10.3 的 30 / 60 个月是授予许可长度，不是 settlement 合格期。
- **英国出生 child 的直接 settlement**：PL 13.1–PL 13.3（英国出生并提供完整出生证明、自出生起连续在英国至少 7 年、不宜要求离境）；未另设先持许可 5 年的要求。
- **5 年合格期**：PL 14.1（持有或最近持有 child 或符合 PL 4.1 half-life test 的 young adult Private Life 许可，连续 5 年持 PL 14.3 或 PL 14.4 指定许可）。
- **其他 5 年过渡情形**：PL 14.1A(a)–(b)、PL 14.1B（2022-06-20 前持有或最近持有 Appendix FM / 规则外 dependent child 许可且当时本可满足 Private Life 规则的 child，申请时或此前申请时满足 PL 3.1(a)，另须连续 5 年持 PL 14.3 许可，两个期间不得重叠）；PL 14.2(b)、PL 14.2A(a)–(c)（2022-06-20 前的指定 family / private life 许可，连续 5 年持 PL 14.3 许可，并须满足或曾满足 half-life test，或最初获批为 child、此后已满 25 岁且在英国连续居留至少半生）。不能简化为所有其他申请人均可走 5 年路线。
- **10 年合格期**：PL 14.2(a)（申请日已满 18 岁且不满足 PL 14.1 者，连续 10 年持 PL 14.3 或 PL 14.4 指定许可；另见上述 PL 14.2(b) / PL 14.2A 的过渡分支）。合格期段以年数表述，未另列 60 / 120 个月。
- **可组合计入路线**：PL 14.3(a)–(e)（Appendix FM partner / parent，排除 fiancé(e) / proposed civil partner；grant letter 称为 family permission 的 partner / parent；2022-06-20 前 paragraph 276ADE / 276BE(2) 或 Appendix Private Life；Appendix FM partner / parent 的 child；依据 Article 8 在规则外授予的 partner / parent / child / private life 许可，及这些许可的组合）；PL 14.4(a)–(b)（PL 14.1 / PL 14.2 可另计其他可定居路线，须未非法入境，Private Life child / young adult 例外，且申请日已有至少 1 年指定 Private Life 许可；该段未列 PL 14.2A）。
- **连续居留**：PL 15.1（settlement 合格期引用 Appendix Continuous Residence，但在英国出生的 child 除外）；英国出生 child 的 PL 13.2 期间按 PL 15A.1–PL 15A.3（可含有 / 无许可期间、监禁 / 特定拘留不计、单次缺席超过 6 个月或累计至少 550 天等中断事由）。不要把许可入口 PL 7.1–PL 7.3 与 settlement 合格期的计算依据混为一谈。
- **英语 / KOL**：PL 16.1(a)–(b)（除非豁免，申请日早于 2027-03-26 为口语与听力至少 CEFR B1，自该日起为 B2）；PL 16.2（引用 Appendix English Language）；PL 17.1（除非豁免，例如未满 18 岁，引用 Appendix KOL UK；快照原文段号写作 `PL17.1`）。
- **与 Appendix Settlement Family Life 的衔接**：本 Appendix 快照未直接引用 Appendix Settlement Family Life；交叉定位 SRC-022 的 SETF 1.3（最近许可为 Appendix FM partner / parent）、SETF 3.1(c)（其 10 年组合可计 Private Life 许可）及 SETF 3.2（计入其他可定居路线的条件）。反向计入 Appendix FM family 许可的依据为本页 PL 14.3(a)–(b)、(d)–(e)，不能把两套 settlement 的最近许可入口互换。
- **英国出生 dependent child settlement — validity**：PL 26.1–PL 26.3（申请表、费用 / 生物信息 / 身份、境内申请、P 的 Private Life settlement 申请或已定居 / 入籍身份及子女出生时间、无效申请）。
- **英国出生 dependent child settlement — suitability**：PL 27.1、PL 27.3–PL 27.6（Part Suitability、特定事由对应的 10 年指定许可与刑期结束 / 事由被发现后首次许可起 5 年要求、可计入许可、移民法违规与 immigration bail 及其例外）；PL 27.2 已 DELETED。
- **英国出生 dependent child 要求**：PL 28.1–PL 28.2 已 DELETED；PL 28A.1(a)–(d)（Appendix Children 的年龄、独立生活、照护及 settlement 关系要求）、PL 28A.2（在英国出生）；PL 29.1–PL 29.2、PL 30.1 已 DELETED。
- **英国出生 dependent child 英语 / KOL**：PL 31.1(a)–(b)、PL 31.2（除非豁免，口语与听力在申请日早于 2027-03-26 为至少 B1，自该日起至少 B2，并引用 Appendix English Language；快照原文写作 `PL31.1`）；PL 32.1（除非豁免，例如未满 18 岁，引用 Appendix KOL UK）。
- **英国出生 dependent child decision**：PL 33.1–PL 33.5（授予 settlement、转作 permission to stay 申请及其费用 / Immigration Health Charge、许可长度与条件，或拒绝申请）。

## SRC-029 常用定位

- 版本：[GOV.UK Content API 变更记录](https://www.gov.uk/api/content/guidance/immigration-rules/immigration-rules-part-8-family-members) 最近一条为 2026-08-03（Statement of Changes HC 259），与[手册变更记录](https://www.gov.uk/guidance/immigration-rules/updates)中 Part 8 的最近一条一致；`public_updated_at` 与快照的 `govuk:public-updated-at` 同为 `2026-08-03T08:17:40+01:00`，不取手册头部的 2026-11-30。
- **Child settlement 小节**：para 298 前的标题为 “Requirements for indefinite leave to remain in the United Kingdom as the child of a parent, parents or a close relative present and settled or being admitted for settlement in the United Kingdom”。
- **父母 / 近亲情形**：para 298(i)(a)（父母双方在英国已定居）；(b)（一方在英国已定居、另一方去世）；(c)（一方在英国已定居且独自承担抚养责任，或子女通常与其同住而非另一方）；(d)（一方在英国已定居或同时获准入境定居、另一方没有且未获批英国限期许可，并列 serious and compelling reasons 例外）；(e)（近亲在英国已定居，子女在英国没有其他可合理期待提供支持或照料的家人）。
- **既往许可 / 年龄分支**：para 298(ii)（持有或曾持有英国限期入境或居留许可）及 (a)（未满 18 岁）；(b)（以定居为目的获批 para 302 或 Appendix FM 许可）；(c)（按 para 319R 入境并作为难民或 humanitarian protection 受益人的子女完成 2 年限期许可，父母现已定居或原保护身份父母现为 British Citizen）；(d)（按 para 319X 持限期许可，其难民或 humanitarian protection 受益人近亲现已定居）；(e)（最近按 para 298A 获批限期居留）；(f)（最近按 Appendix Adoption 或本 Part 的 adopted children rules 获批入境或居留许可）。
- **独立生活 / 住宿 / 生活费**：para 298(iii)（未独立生活、未婚、未另组独立家庭）；(iv)（由入境时投靠的父母 / 近亲提供其独占拥有或使用的足够住宿，不依赖 public funds）；(v)（由该父母 / 近亲提供足够生活费，不依赖 public funds）。
- **Suitability / 英语与 Life in the UK**：para 298(vi)（不得因 Part Suitability 被拒）；(vii)（18 岁及以上且按 para 302、Appendix FM、para 319R 或 para 319X 入境者，按 Appendix KoLL 满足英语与英国生活知识要求；KoLL 见 SRC-025）。
- **未满足 settlement 后的限期许可**：para 298A(a)–(c)（仅因 298(vi) 的 SUI 5.3 所述刑罚 / 处置、18 岁及以上未满足 298(vii)，或原会因 SUI 5.3 被拒时，可给予不超过 30 个月的 limited leave to remain，并附 no recourse to public funds 条件）。
- **Para 302 所在小节**：标题为 “Limited leave to enter or remain in the United Kingdom with a view to settlement as the child of a parent or parents given limited leave to enter or remain in the United Kingdom with a view to settlement”；para 302 为此类子女的限期许可条款，由 para 298(ii)(b) 引用。
- **Appendix FM 交叉引用**：para A277、A277B(a)–(c)、A277C、A277D、A278、A280(a)–(b)、A280(d)(v)、A280(g)、A280B、277、298(ii)(b)、298(vii)（分别见过渡与相互适用条款、partner 定义及上述 child settlement 许可 / KoLL 入口；Appendix FM 见 SRC-024）。
- **Appendix Settlement Family Life 交叉引用**：para A277B(c)（在该段指定情形下，将 Part 8 连续许可期间计入后续 indefinite leave to remain 的连续许可期间；该 Appendix 见 SRC-022）。

## SRC-030 常用定位

- **版本边界**：2026-11-05 抓取整页原始 HTML；GOV.UK Content API `/api/content/skilled-worker-visa` 的 `public_updated_at` 为 `2024-10-31T17:00:39+00:00`，guide 子页 API 同值且未列费用变更记录，不能将该日期当作费用生效日；本次费率使用抓取时正文，并与 SRC-031 的 2026-10-08 费用表 §7 交叉核对。
- **境内标准申请费**：`Application fees` 小节中 “If you’re applying from inside the UK to extend, switch or update your visa” 后的列表：up to 3 years £943，more than 3 years £1,865；不是境外 £819 档。本页小节没有 HTML id，以标题与句子定位。
- **IHS**：`How much it costs` 开头列表中 healthcare surcharge “usually £1,035 per year”；本游戏虚构的续签长度为 3 年，按标准成人 IHS 计，不模拟减免或附加服务。
- **例外范围**：`If your job is on the immigration salary list` 为另一费率；游戏当前仅为林遥的普通 Skilled Worker 主申请人开放续签。本页无 ILR 费用，另见 SRC-031。

## SRC-031 常用定位

- **版本**：标题 “Home Office immigration and nationality fees, 8 October 2026”；页面 Updated 10 September 2026，API `public_updated_at` 为 `2026-09-10T16:15:37+01:00`；使用表格 “Fee from 8 October 2026” 列，而非旧版本表。`/visa-fees` 只提供费用查询入口，因此归档其对应的 GOV.UK 完整费用表。
- **ILR**：§9 `Other applications made in the UK`（`#other-applications-made-in-the-uk`），行 “Indefinite leave to remain - main applicant and dependants”：£3,226（新旧列同值），不是境外 Route to Settlement 行。
- **交叉核对境内 Skilled Worker**：§7 `Work – applications made in the UK`（`#work--applications-made-in-the-uk`），非 Immigration Salary List、非 Health and Care 的 three years or less 行 £943，over three years 行 £1,865。
- **境内 BN(O) 续签**：§9 `Other applications made in the UK`（`#other-applications-made-in-the-uk`），行 “Hong Kong British National (In-Country) for 30 months - main applicant and dependants”，`Fee from 8 October 2026` 列 £206；勿误用 §1 境外行或同节五年档 £285。参数 `hongKongBnoExtensionFee` 按单个申请人收取。
- **境内伴侣续签**：同节行 “Leave to remain - Other”，同列 £1,407；表中没有单列 partner，勿误用 §1 的境外 “Route to Settlement” £2,064。2026-11-05 交叉核对 [Family visas: apply, extend or switch — Fees](https://www.gov.uk/uk-family-visa#fees)，`Cost if joining your partner, parent or child` 的 `Apply in the UK` 列也是 £1,407。参数 `familyPartnerExtensionFee` 采用归档费用表 §9 定位；IHS 复用 SRC-030 的成人年费参数。

## SRC-032 Budget 2026（HTML）

- 首发与 `public_updated_at` 为 2026-10-28；不把预算发布日期当作各措施的生效日。
- 人才方向的主要叙述在 **§5.6 `Backing British business` → `Access to talent`（`#access-to-talent`）**：HPI 拟覆盖 top 150 of the world's best institutions，cap 按比例增加；Graduate 拟对高合规、就业结果良好的大学毕业生给予两年许可。同段将 Global Talent endorsed funder pathway 的扩大描述为已经完成，不是所有 Global Talent 资格的新变更。
- **§7.9 `Backing business and British Industry`（`#backing-business-and-british-industry`）**还列有 `Expanding the High Potential Individual visa`、`Extending the graduate visa from 18 months to two years for eligible universities` 两个措施条目。因此 §5.6 是完整背景定位，§7.9 可作措施清单的补充定位，不能把二者混作同一段。
- 同节 `Implementing Migration Advisory Committee (MAC) recommendations on visa salary requirements` 给出 **2027 年春季**窗口，包括 occupation-specific 门槛改至工资第 25 百分位、更新一般门槛、年度更新、统一 new entrant 折扣、移除 PhD 折扣；`Extending visa curtailment to six months` 给出 **2027 年**窗口。未给确切生效日、金额和完整资格；预算 ¶6.94／6.95 的段号由 SRC-033 答复明确引用，不冒充本 HTML 的段号。
- **§7.4 `Public spending`（`#public-spending-2`）**的 `A change to the tax treatment of the Immigration Skills Charge and Certificate of Sponsorship fees`：针对雇主支付的税务处理，不是玩家申请费或 IHS 减免；临时法定效力另见 SRC-047，解释范围见 SRC-046。

## SRC-033／037／038／039 议会书面问题

- 2026-11-15 四个网页的 `curl` 抓取均返回 **HTTP 403**；在线网页可经阅读服务回读，实际快照采用议会官方 API 的完整单条 JSON（不是列表接口的截短 `answerText`），未保存拒绝页。
- `value.uin`／`value.dateTabled`／`value.dateAnswered` 可核身份与日期。定位为问题号 + 回答日 + `value.answerText` 内**非空 `<p>`** 顺序，不把自动换行或空白段计作一段。

### SRC-033 书面问题 40064

- [官方 API](https://questions-statements-api.parliament.uk/api/writtenquestions/questions/2026-11-02/40064?expandMember=true)
- **SRC-033，40064，回答 2026-11-04**：Answer ¶2–6 对应 Budget ¶6.94（薪资措施和春季窗口），¶8 是引用 MAC 的判断，¶9 对应 ¶6.95（最长六个月与 2027 年），¶10 说细节后续发布。未回答新一般门槛的具体金额。

### SRC-037 书面问题 39721

- [官方 API](https://questions-statements-api.parliament.uk/api/writtenquestions/questions/2026-11-02/39721?expandMember=true)
- **SRC-037，39721，回答 2026-11-04**：Answer ¶2（多数尚未定居的在英者、指定 care／public-sector 过渡不是普遍豁免），¶4（实施前发布经济、平等、儿童影响评估及进一步技术／操作指引）。不能据此补造在途者完整适用边界。

### SRC-038 书面问题 40262

- [官方 API](https://questions-statements-api.parliament.uk/api/writtenquestions/questions/2026-11-03/40262?expandMember=true)
- **SRC-038，40262，回答 2026-11-10**：Answer ¶1（未做所问威慑效果估算），¶2（较长的定居合格期本身不授予同长度停留许可），¶3（无合法停留依据时的处理）。不是新授予许可规则。

### SRC-039 书面问题 41453

- [官方 API](https://questions-statements-api.parliament.uk/api/writtenquestions/questions/2026-11-10/41453?expandMember=true)
- **SRC-039，41453，回答 2026-11-13**：Answer ¶2–3 的预测是无改革基线、有显著不确定性且不含 EUSS；¶4 说改革影响另列 accompanying Impact Assessment。不可换算为角色的获批概率。

## SRC-034 Appendix Graduate

- 页头显示 **Updated 30 November 2026**，但属于 Immigration Rules 手册。所附[单页 Content API](https://www.gov.uk/api/content/guidance/immigration-rules/immigration-rules-appendix-graduate) 的 `public_updated_at` 为 `2026-08-03T09:10:18+01:00`，`details.change_history[0]` 同日、HC 259；HTML `govuk:public-updated-at` 一致。按本登记既定约定，Appendix 版本日仍记 **2026-08-03**，同时保留页头日期供复核。
- GR 8.1（`#period-of-grant-for-a-graduate`）：博士三年；其他合格学历在 **2027-01-01 前申请为两年，自该日起申请为 18 个月**，许可长度从决定日计算。GR 4.1 为现有 sponsor 合规要求，不是预算案所提就业结果条件；预算案大学例外见 SRC-032、PD-077，不能提前写入 GR 8.1。引言明确该路线本身不通向 settlement；不据此否定现行 Long Residence 的可计入时间。

## SRC-035 Appendix High Potential Individual

- 所附[单页 Content API](https://www.gov.uk/api/content/guidance/immigration-rules/immigration-rules-appendix-high-potential-individual) 的 `public_updated_at` 为 `2026-08-03T10:10:39+01:00`，最近变更记录为 HC 259；HTML 同值。页头 2026-11-30 是手册日期。
- HPI 1.6A：现行年度 cap **8,000**，年度从 **11 月 1 日至翌年 10 月 31 日**；HPI 5.1–5.3（`#global-universities-list-degree-requirement`）：学历及名单按**学位授予日**核对，不能拿今天名单替代。引言明确不是直接 settlement 路线。预算扩容的新 cap 和实施边界仍未确定（PD-078）。

## SRC-036 HPI 大学清单 2026

- `policy-sources/2026-11-04-high-potential-individual-global-universities-list-index.html` → <https://www.gov.uk/government/publications/high-potential-individual-visa-global-universities-list>
- 子页 `first-published-at` 为 2026-11-01，`public-updated-at`／可见 Updated 为 2026-11-04；所附[集合页](https://www.gov.uk/government/publications/high-potential-individual-visa-global-universities-list) `Updates to this page` 分别记载加入 2026 名单和移除旧名单。文件名取子页版本日，不取名单标题的年份或授予期起点。
- 子页正文首段（无独立锚点）将适用学历授予期间定为 **2026-11-01 至 2027-10-31**，随后表头为 `Alphabetical rankings lists 2026`／`Country`。这是现行年度清单，不能作为预算 top 150 新方案已实施的证据。

## SRC-040 Women and Equalities Committee 取证

- `policy-sources/2026-11-05-wec-earned-settlement-oral-evidence-hc760.html` → <https://committees-api.parliament.uk/api/OralEvidence/18236/Document/Html>
- `policy-sources/2026-11-05-wec-earned-settlement-oral-evidence-hc760-metadata.json` → <https://committees-api.parliament.uk/api/OralEvidence/18236>
- 网页直接抓取 403；快照来自上述官方文档 API 返回的 base64 `data`，解码后保留原 HTML。官方元数据的 `meetingDate` 为 2026-11-04，`publicationDate` 为 **2026-11-05**；HTML 卷首的取证与命令刊印日期均为 2026-11-04。二者区分登记，不能只把取证日当网上发布日。
- 定位 **HC 760，Q1–Q26**，引用时保留对应证人及问题号。该材料是证人意见与委员会审查，适合家庭处境素材，不是政府已接受的豁免或新的 Immigration Rules。

## SRC-041 Women and Equalities Committee 信函

- `policy-sources/2026-11-05-wec-earned-settlement-letter.pdf` → <https://committees-api.parliament.uk/api/Publications/55734/Document/309954/OriginalFormat>
- 原 PDF URL 直接抓取 403；从上述官方 API 的 base64 `data` 解码得到原 PDF（126,591 字节）。信件日期与官方发布元数据均为 2026-11-05。
- `pdfinfo`：**5 页**；`pdftotext -f N -l N -layout` 核对：物理 **p1 问题 1–3**（儿童影响评估、单亲／父母不同进度），**p2 问题 4–5**（儿童入籍与 care leavers），**p4 问题 8–10**（残障支持、豁免咨询、家暴支持），**p5 问题 11**（平等影响评估）。本 PDF 页脚恰与物理页相同；这些是问题，不是政府答复；不采用转引的第三方统计。

## SRC-042–045 动态生活指引

- 四页均于 2026-11-15 存整页 HTML，以抓取日命名；没有可确认的独立子页政策版本日。快照 `govuk:public-updated-at` 分别为 2025-07-15、2025-05-28、2024-11-28、2024-12-04，只供技术核对，不当作正文现行要求或费用的生效日。
- **SRC-042 eVisa**：`Travel with your eVisa` 正文开头无独立 `Before you travel` 小节；用该标题后的核对清单（账户护照／个人资料、eVisa 状态、承运人资料）定位。另有 `#when-you-travel`、`#if-youre-asked-to-show-additional-proof-of-your-immigration-status`、`#if-your-passport-or-personal-details-change-when-youre-outside-the-uk`。账户更新不等于续签或延长许可。
- **SRC-043 ETA**：`Overview` 正文开头的 **£20**，`#who-needs-an-eta` 的国籍／目的判断及已有在英生活、工作或学习许可者无需 ETA 的例子。该授权不保证入境；不为现有角色每次返英重复收费。
- **SRC-043** 2026-12-21 刷新（任务 248）为 `2026-12-21-electronic-travel-authorisation-overview.html`（93,251 字节）：`#who-needs-an-eta` 末尾的过境一段删去 'landside'，"passing through border control" 改为 "passing through passport control"，删去 "You can check with your airline if you are not sure."。£20、国籍／目的判断及已有许可者无需 ETA 的例子未变；本项目未建模过境。此前版本：`2026-11-15-electronic-travel-authorisation-overview.html`（sha256 `13216b5dceaff98b12f4d02e5a2d15c31315bd2138e81f7f9549ba6332ba8347`）。
- **SRC-044 IHS**：`#cost-for-a-year`：一般 **£1,035／年**；学生及其 dependants、Youth Mobility Scheme、申请时未满 18 岁者 **£776／年**；`#cost-for-part-of-a-year`、`#months-or-less`、`#more-than-6-months-but-less-than-one-year`、`#cost-for-more-than-one-year` 给不足整年的计费分档。不能把成人费率直接用于所有儿童／学生。
- **SRC-045 Life in the UK**：`Book the Life in the UK Test` 正文开头 **至少提前三天、£50**；`#prepare-for-the-test` **45 分钟、24 题**；`#book-the-test` 与 `#accepted-forms-of-id` 核预约姓名和证件。未据此确认新版考试或 UKRS A2 版已经推出。
- **SRC-045** 2026-12-11 刷新（任务 216）为 `2026-12-11-life-in-the-uk-test-booking.html`（85,782 字节）：`#accepted-forms-of-id` 的证件清单删去 BRP／BRC（原注"不晚于卡面到期后 24 个月或 2026-12-31 前"），"(or cannot access it)" 去括号。至少提前三天、£50、45 分钟 24 题未变；本项目未建模考试身份证明。此前版本：`2026-11-15-life-in-the-uk-test-booking.html`（sha256 `9ab64fddb4909fdbd0cab8e67f135d8353cbcf3744dbd39444524bb81ff022ba`）。

## SRC-046–047 雇主 ISC／CoS 税务

- **SRC-046** 于 2026-10-28 发布；`#general-description-of-the-measure`、`#operative-date`、`#proposed-revisions`：针对雇主支付 ISC／CoS 的 benefit-in-kind 所得税豁免，适用付款日自 **2026-10-28** 起；不扩及 sponsor licence、visa application fee 或 IHS。该政策说明不独自证明法定效力。

### SRC-047 下议院 Budget Resolutions

- **SRC-047** 网页直接抓取 403，存档为[Hansard 官方 API](https://hansard-api.parliament.uk/debates/debate/31AB917B-C6F4-41D2-B256-BAB5D978DA92.json) 完整 JSON。定位 **HC Deb 2026-11-03 vol 792，Resolution 15 `Charges in connection with employment visas`，(1)–(2)**；标题 contribution `26110366000014`，付款日 `56bffe4a-fa6e-450d-8d67-e480fbe11be6`，法定效力声明 `891e7ed4-9876-42cd-a96c-84d71f3576ed`，通过结果 division `21AF684D-09F7-4DDF-A757-F344EFC811B1`。API 没有可用的数字栏号，故采用决议号和精确锚点，不补造 col。
- 决议明确依据 Provisional Collection of Taxes Act 1968 具有临时法定效力，并有通过结果；不把随后 Finance Bill 的草案身份当作永久成法。其作用是税务处理，不是退还玩家移民费用。

## SRC-048 HC 584 accessible

- HTML `first-published-at`／`public-updated-at` 为 2026-09-03；用 HTML 段号／锚点，不附未经核对的 PDF 页码。
- `#implementation`：APP SW1–SW2 自 **2026-10-08**；APP ST8–ST10 自 **2026-11-30**，此前申请按旧规则；APP EU16 自 **2026-12-09**。后两批不是 Earned Settlement 首批规则。
- `#app-sw1`／`#app-sw2`（资格评估机构称谓、特定 modern slavery 个案工作条件）；`#app-st8`／`#app-st9`／`#app-st10`（Student 生活费证明额）；`#app-eu16`（境内非 EEA 申请人身份证明）。与已登记 Appendix 的修法链对应，不据此更改本任务外的参数。

## SRC-049 Finance Bill 2026–27（Bill 173）

- Bill 173 as introduced，第 15 条（PDF 物理 p21、印刷第 8 页）拟在 ITEPA 2003 插入 s326C，豁免缴付 CoS 费和 Immigration Skills Charge 所产生的所得税，第 15(2) 条适用于 **2026-10-28 起支付**的款项。临时法定效力来自 SRC-047 Resolution 15。2026-12-22 核对：议会 Bill 4316 在下议院委员会阶段，尚未成法，法案文本仍只有 Bill 173 初版。可对照[官方 PDF p21](https://publications.parliament.uk/pa/bills/cbill/59-02/0173/260173.pdf#page=21)、[官方 HTML](https://publications.parliament.uk/pa/bills/cbill/59-02/0173/260173.html)及[议会进度 API](https://bills-api.parliament.uk/api/v1/Bills/4316)。
- `policy-sources/2026-11-04-uk-finance-bill-173.pdf` → <https://publications.parliament.uk/pa/bills/cbill/59-02/0173/260173.pdf>（469 页，5,639,492 字节），2026-12-22 由用户在浏览器里下载，第 15 条对着原件核过。
- [议会发布 API](https://bills-api.parliament.uk/api/v1/Bills/4316/Publications)的原始响应已存为 `policy-sources/2026-11-04-finance-bill-173-publications.json`（sha256 `83f243758675a15b0b5e44e6f3095e4106b1542f99b09d87e8fc82b2056fb56b`）。发布记录 68588、68590 分别指向上述 PDF 和 HTML，68592 指向 [Bill 173–EN](https://publications.parliament.uk/pa/bills/cbill/59-02/0173/en/260173en.pdf)（物理 p37，Clause 15 ¶1–9）。

## SRC-050 Skilled Worker caseworker guidance

- `§1.2 Publication`（`#publication`）标明 v20.0 于 2026-08-03 向 Home Office 工作人员发布，页头及[发布集合](https://www.gov.uk/government/publications/skilled-worker-visa-caseworker-guidance)同日。
- `§11 Tradeable points requirement`（`#tradeable-points`）和 `§12.2 Occupations in Tables 1, 1a, 2, 2aa and 2a`（`#occupations-in-tables-1-1a-2-2aa-and-2a`）用于定位 Option E 及对应 going rate 表。`§16 New entrants`（`#new-entrants`）列六项备选资格，表第 6 项是 Graduate 分支，法律依据为 SRC-004 SW 4.2、12.1–12.3。
- `§16.1 4-year time limit`（`#year-time-limit`）首段明确 Graduate、Skilled Worker、Tier 2 时间均计入，非连续也计入。指引说明整个申请期都须满足上限，担保人可同意修订 CoS，且没有提前换签的计算示例。`§23.1 Dates of permission granted`（`#dates-granted`）给境内获批起日及 CoS 结束后许可尾段。提前换签的未届尾段和逐日核算见 PD-081。
- `§13.5 The going rate → Transitional arrangement for PhD-level roles`（`#transitional-arrangement-for-phd-level-roles`）明列 settlement 的申请截止日。`§22.4 Sponsorship and salary`（`#sponsorship-and-salary`）表后首段要求满足 SW 14.5(c) 的全部条件才能在 settlement 使用过渡安排（PD-080）。
- `§22.1 Qualifying period`（`#qualifying-period`）：列出合格期可以计入的旧签证，并写明移民规则里 Skilled Worker 的定义包括 Tier 2 (General)，不用先换成 Skilled Worker 再申请定居。问卷路线选项旁的说明据此让 Tier 2 (General) 选技术工作者（任务 289）。

## SRC-051 Appendix Student

- [单页 Content API](https://www.gov.uk/api/content/guidance/immigration-rules/immigration-rules-appendix-student)的 `public_updated_at` 为 `2026-11-30T07:36:53+00:00`，最近 `details.change_history` 为 HC 584，快照元数据同值。ST 12.3 生活费和 ST 12.4 住宿订金抵扣上限自 2026-11-30 按 SRC-048 `#implementation`、`#app-st8`–`#app-st10` 生效。
- ST 12.3（生活费表）与 ST 12.4（住宿订金）见 `#financial-requirement-for-a-student`。SRC-048 的过渡条款保留生效前已递交申请的旧规则。资金核对按 Student 主申请人记录的实际递交日择档。境内持许可居住及 Student Union Sabbatical Officer 豁免见 ST 12.1–12.2。未付学费与寄宿费、课程月数向上取整、认可订金和缴费证明见 ST 12.3–12.5。账户连续持有、贷款及官方资助见 ST 12.6 与 SRC-715。ST 12.7（正文编号写作 `ST.12.7.`）核对决定日资金是否显著低于 ST 12.3，以及已支出资金是否用于未付学费、住宿订金或其他拟就读课程相关成本。原文未量化显著下降（PD-592）。
- ST 22.1（`#differential-evidence-requirement-for-a-student`）规定差异化举证。合资格申请人可免于随申请附上资金证明，决策人员仍可要求提供，资金要求本身适用。
- `#period-and-conditions-of-grant-for-a-student`：ST 25.1(b)（工作条件）、ST 25.2–25.3 及附表（按 CAS 课程期及课程类型计算许可收尾期）。
- `#work-conditions-for-a-student`：ST 26.1（快照写作 `ST26.1.`）及表格（担保人及课程决定学期工时和非学期工作条件），ST 26.2–26.3（实习及特定选举职位）、ST 26.5–26.6、26.8（禁止工作及例外）。

## SRC-052 Student and Child Student caseworker guidance

- `Publication`（`#publication`）给出 v15.0 的员工版发布日期 2026-10-09，[发布集合](https://www.gov.uk/government/publications/student-route-caseworker-guidance)与 HTML 元数据给出网页更新时间 2026-10-16。`Work conditions`（`#work-conditions`）明确课程完成后仍有效的 Student 许可时间按非学期处理。`Student and Child Student: Prohibited work`（`#student-and-child-student-prohibited-work`）回指 ST 26.6、26.8。
- `Student: period to grant`（`#student-period-to-grant`）回指 ST 25.3，另列境内延长许可在课程已经结束后才获批时的起算和短课例外。
- `#partially-paid-course-and-accommodation-fees` 将非寄宿住宿订金的抵扣限于生活费。寄宿制私立学校以已付款冲减学费与寄宿费后的余额为准。`#location-of-study-and-study-that-includes-part-of-a-month` 按课程是否超过一半在 City of London 或列明的 Greater London 行政区内进行，确定是否用伦敦标准。
- `#student-financial-requirement` 的持有期段先回指 Appendix Student ST 12 与 Appendix Finance，随后以持有期结束日表述递交前 31 天窗口。SRC-715 FIN 7.1 以最新证明的文件日期核对窗口，FIN 7.2–7.3 再以该文件的余额截止日倒算完整持有期。持有期结束日超出窗口远端及文件日期等于递交日的处理见 PD-590 和 SRC-740 §10。

## SRC-053 Appendix FM-SE

- [单页 Content API](https://www.gov.uk/api/content/guidance/immigration-rules/immigration-rules-appendix-fm-se-family-members-specified-evidence)的 `public_updated_at` 为 `2026-03-26T09:03:14+00:00`，最新 `details.change_history` 为 HC 1691，快照元数据同值。2026-11-30 是 Immigration Rules 手册页头日期。
- 常用定位为 ¶12(a)–(n) 与段末 (i)–(ii)（指定福利与当前领取证明），¶12A(a)–(f)（收入、储蓄、住宿和 Council Tax 证据），¶11–11A 与 ¶12B（储蓄可计范围及按周折算），¶18–20（各类收入口径）。适用入口为 SRC-024 E-LTRP.3.3 与 E-ILRP.1.3(1A)，计算方法见 SRC-054。

## SRC-054 Adequate maintenance and accommodation caseworker guidance

- [Home Office 发布集合](https://www.gov.uk/government/publications/chapter-8-appendix-fm-family-members)的 2026-11-25 更新（GOV.UK change history）指向 v14.0 原件；PDF 第 4 页写明 v14.0 于 2026-11-19 向 Home Office 员工发布（版本日）。PDF 共 32 页，物理页序与印刷页码一致。
- 常用定位为 p6–8（定义与适用群体），p9–10（`A − B ≥ C`、决定日费率、按周折算和舍入），p12–15（现金储蓄及可计收入），p16–18（福利、收入、储蓄和住房成本凭证），p22–26（住房权属／使用、拥挤和公共卫生；v13.0 为 p17–19、p23–27）。p14 算例的 `C` 表格合计与正文比较行不同，实际基准按 p9 用决定日费率。

任务 150（2026-11-29）刷新快照，此前版本：`2025-11-11-appendix-fm-adequate-maintenance-and-accommodation.pdf`。v13.0 → v14.0（2026-11-19）：旧附件地址跳转到新附件，登记的 URL 改为新附件。逐词比对：适用范围由 Appendix FM 与 Appendix Adult Dependent Relative 扩为另含 Appendix Adoption、Appendix Child Relative (Sponsors with Protection)、Appendix Armed Forces（新增 Adoption、CRP 的适用段落列举），"minimum income threshold" 改称 "minimum income requirement"，福利费率链接改指 2026 to 2027 Benefit and pension rates；第 5 页仍保留"本指引不适用于 Part 8、Part 8 要求见 Part 8-Maintenance Guidance"的句子及链接（只少了句末句号）。版本日 2026-11-19 是 PDF 第 4 页的员工发布日，GOV.UK 发布集合的更新日是 2026-11-25（review150-1 更正）；所有金额（如 £111.30 算例）、期限与计算方法未变。规则与参数未引用本指引（只在 `apps/web/lib/sources.ts` 列出），不受影响。

## SRC-055 Immigration Act 1971 s.3C

- 快照是 [legislation.gov.uk 现行修订条文](https://www.legislation.gov.uk/ukpga/1971/77/section/3C)的原始 HTML。s.3C(1)(a)–(c) 规定触发条件，s.3C(2)(a) 规定待决／未撤回期间，s.3C(2)(b)–(d) 另列符合条件的上诉或 administrative review 窗口及待决期间。s.3C(3) 规定离境失效，s.3C(3A) 规定可取消的事由，s.3C(4)–(5) 区分另提申请与变更原申请。

任务 150（2026-11-29）刷新快照，此前版本：`2026-11-19-immigration-act-1971-section-3c.html`。legislation.gov.uk 页脚去掉 "New site design" 链接，s 3C 正文未变。

## SRC-056 Workers and Temporary Workers: Part 2 – Sponsor a worker

- `#version-number-and-publication` 标明 v10/26，2026-10-08 发布。CoS 定位：S2.1–S2.7 `#What_is_a`、S2.8–S2.11 `#Types_of_CoS`、S3.8 `#Information_you_must`（工作起止日、薪资、工时和 occupation code）。
- 薪资及 going rate 定位：S3.29–S3.32 `#Standard_occupational_classificatio`（SOC code 与去 SRC-017 查表）；S4.1–S4.5 `#Minimum_pay_rates`（路线薪资要求及合规）；S4.14–S4.16 `#Salary_information_you`、`#period-the-salary-must-cover`（工资申报）；S4.29–S4.31 `#Salary_otherwise_reduced`、`#salary-reductions-exceptions`（降薪、going rate 与报告）。具体 Skilled Worker 条件和费率引用 SRC-004、SRC-017。

## SRC-057 Continuous residence caseworker guidance

- `#publication` 标明 v10.0，2026-10-08 向 Home Office 工作人员发布。`#count-whole-days` 只计整天。`#calculating-the-length-of-absences` → `#the-12-month-period` 末段说明 Long Residence 跨过渡日行程何时开始适用滚动窗口。
- `#calculating-absences-which-started-before-11-april-2024-for-appendix-long-residence` 与其 Example 2 分别定位单次和累计旧限额、跨日行程在旧限额的计数范围，法源为 SRC-008 CR 3.1、CR 3.3(a)–(b)，并受 CR 3.4 所列例外约束。`#time-spent-on-3c-or-3d-leave` 说明此类法定延续在 continuous residence 中按相关路线的许可时间计算。
- **Who must meet the continuous residence requirement?**：列出须满足连续居留、可以定居的路线，其中有 International Agreement Worker（含 Private Servant in a Diplomatic Household）与 Domestic Worker in a Private Household。问卷的临时工作、海外家政分不出这两种，所以 BN(O) 的五年里归为说不准（PD-069）。
- **Qualifying period，Domestic Worker in a Private Household**（DW 9.1–10.1）：按 2012-04-06 以前的规则以家庭雇员入境的，合法受雇满 5 年可以定居。

## SRC-058 书面问题 40091

- 快照取自[议会官方单条 API](https://questions-statements-api.parliament.uk/api/writtenquestions/questions/2026-11-02/40091?expandMember=true)。
- **40091，2026-11-04，Answer ¶1 后的榜单及 ¶2**：拟扩容的大学须在相关年份的 Times Higher Education World University Rankings、QS World University Rankings、Academic Ranking of World Universities（ARWU）中至少两个进入前 150。正式名单、新申请 cap 及生效日仍待公布（PD-078）。答复提到的 `Paragraph 6.2` 与现行 Appendix 的段号不符，现行 HPI 6.2 是英语要求，名单按学位授予日匹配的要求见 SRC-035 HPI 5.2。扩容筛选方法引本答复。

## SRC-059 Cancellation and curtailment of permission

- `Publication`（`#publication`）注明 v12.0 于 2026-09-11 向 Home Office 员工发布，网页更新于 2026-09-14。
- `policy-sources/2026-12-17-cancellation-and-curtailment-of-permission.html` → <https://www.gov.uk/government/publications/immigration-status-and-enforcement-action-caseworker-guidance/cancellation-and-curtailment-of-permission-accessible>，2026-12-21 刷新（任务 248，557,984 字节）：页首 "Updated 14 September 2026" 改为 "Updated 17 December 2026"，是同一出版物另一附件（EEA 公民及家属指引）更新所致；5 张表前加了 "Skip past table N" 跳转链接。指引正文逐字未变，仍是 v12.0。此前版本：`2026-09-14-cancellation-and-curtailment-of-permission.html`（sha256 `1957b79a1d9a074d98c7722f9db134a8349bd5c3ec1284dafda6dc5eee11c96a`）。
- `Cancellation in points-based system (PBS) cases → Premature end of employment or study: cancellation process`（`#premature-end-of-employment-or-study-cancellation-process`）首个列表项明确，进一步许可获批后，新许可已替代原许可，无需另行取消原许可。上一小节的 `Individual granted permission in another category`（`#individual-granted-permission-in-another-category`）也给出改获其他类别许可时的办案操作。与 SRC-050 §23.1 合读可支持境内提前换签的许可期间推导，SW 12.3 逐日及 section 3C 的计法见 PD-081。

## SRC-060 HC 590 Implementation

- `Implementation`（`#implementation`）第三段：列明的条款于 2024-04-04 生效；以 2024-04-04 前由 sponsor 签发的 certificate of sponsorship 提出的入境或居留申请（及其伴侣、子女的随行申请），按 2024-04-03 有效的移民规则审理。所列条款含 APP SW1 至 APP SW28 与 APP SO1。与 SRC-004 SW 4.2(b)(ii) 合读，用于判断连续 Skilled Worker 许可的首段是否按旧规则获批。
- `#insertion-of-appendix-immigration-salary-list` APP ISL1：插入的 Appendix Immigration Salary List 共 23 行（SOC 2020 代码与 further criteria、England／Scotland／Wales／Northern Ireland 四列，无 removal date），收为 `immigrationSalaryListHc590`。与 SRC-019 比，SRC-019 另有 1232、6131 两行。用于 2024-04-04 起、2025-07-22 前签发的 CoS（任务 221 范围外发现 2；任务 225 延至 2025-07-21）：HC 217 自 2024-10-08 起只改了 2112、5235 两行的职业名称（SRC-816 APP ISL1–ISL2, p57），HC 997 自 2025-07-22 起整体替换（SRC-817 APP ISL1）。本快照的 5235 行已作 “Boat and ship builders and repairers”，即 HC 217 APP ISL2 改后的写法；2112 行仍作 “Biological scientists and biochemists”。

## SRC-061 Australian Citizenship Act 2007

- 快照取 legislation.gov.au 该版本的 EPUB 正文页，版本 Compilation No. 37（Compilation date 2026-06-04，含 Act No. 75, 2025）。澳洲条文用 section 号定位，如 `s22(1)(a)`。
- `s5(1)`：permanent resident 指在澳并持永久签证的人；在境外时，须此前在澳且上次离境前已持永久签证（离境后在境外另获的永久签证，如 RRV，不改变这一点）。因此在境外获发的第一份永久签证，要持该签证入境后才算永久居民；只有日期时，引擎把出境当天生效的永久签证视为离境后才获发。
- `s21(2)`：一般资格，(a) 申请时满 18 岁，(b) 申请时和决定时都是 permanent resident，(c) 申请时满足一般居住要求（s22）。
- `s22(1)`：申请日前 4 年在澳（a）、其间不曾是 unlawful non-citizen（b）、申请日前 12 个月以永久居民身份在澳（c）。`s22(1A)`：4 年内出境合计不超过 12 个月视为在澳。`s22(1B)`：最后 12 个月出境合计不超过 90 天且出境期间一直是永久居民，视为以永久居民身份在澳。`s22(1C)` 规定 4 年内曾被监禁或依法院命令收治的不满足 (1)(a)。`s22(2)` 起为豁免与部长裁量：s22(2) 部分豁免自任务 144 起建模（见下一条），其余豁免与部长裁量不建模。
- `s22(2)`（标题 Partial exemption—person born in Australia or former Australian citizen）：在澳大利亚出生、或申请前任何时候曾是澳大利亚公民的，s22(1)(a)、(b) 不适用，仍须满足 (c)。2026-11-29 经 legislation.gov.au 版本接口核对，Compilation No. 37 仍为现行与最新版本，无未合并修正。

## SRC-062 Migration Regulations 1994

- 快照取 legislation.gov.au 该版本 EPUB 的第 1、2 个正文文件，版本 Compilation No. 291（Compilation date 2026-11-03，含 F2026L01466）。条款号直接定位，如 `155.212(2)`、`Sch 1 item 1139(3)(c)`。
- Volume 1：`reg 1.03` 定义 regional provisional visa（491、494）与 long-term partner relationship（两人以配偶或事实伴侣身份持续满 3 年；有双方共同的受抚养子女、且不是继子女时满 2 年）。`Sch 1 item 1139(3)(c)`：191 的 Regional Provisional 主申请人须持有 regional provisional visa 且已持有满 3 年。
- Volume 2：`155.212(2)` RRV 5 年内以永久签证持有人或公民身份在澳合计不少于 2 年，`155.511(b)` 符合者获 5 年旅行便利。`186.221` 申请时未满 45 岁（文书列明的类别除外）；`186.226(1)` 申请前 3 年内持 457／482（含其后的 bridging visa）合计至少 2 年；`186.227(1)` 同期为 approved work sponsor 全职工作合计至少 2 年（不含无薪假）。`191.111` relevant income year 的定义，`191.222` 须交 3 个 relevant income year 的税务评估通知。`801.221(2)(d)`、`100.221(2)(c)`：伴侣签递交满 2 年；`801.221(6A)`、`100.221(5)`：递交时已是 long-term partner relationship 的不受 2 年限制。`100.221(6)`：担保人持有或曾持有永久人道签证、获签前双方已是配偶或事实伴侣并已告知移民局的，也不受限制。`100.511`、`186.511`、`189.511`、`190.511`、`191.511`、`801.511`：永久签证的旅行便利为批准日起 5 年。

- 香港类别（任务 65）：Volume 1 `Sch 1 item 1137(4L)(e)` 189 香港类别主申请人须持香港或 BN(O) 护照、持 `(4M)` 所列 457／482／485 签证满 4 年；`item 1139(3)(ca)` 191 香港地区类别同上、满 3 年（`(3A)`：须作为主申请人获批，2020-07-09 起获批的须可停留 5 年）。Volume 2 `189.242`、`191.232` 递交前 4 年／3 年连续通常居住在澳洲；`191.231(2)` 递交前 3 年只在指定地区居住、工作和学习。

## SRC-063 191 Regional Provisional Visas stream

任务 83 重新抓取同一官方页面。2026-11-21 历史快照为 `policy-sources/2026-11-21-au-191-regional-provisional-stream.html`（sha256 `07d09a632a0d95bef34e23f755e31f7aafc088be9b62ee615633cce239bfc02d`）。

- `Eligibility → Have an eligible visa`：申请时须持 491 或 494，且已持有满 3 年。`Satisfy the income requirement`：没有最低收入要求，须提供合格签证 5 年中 3 个财年的 ATO 评估通知。页面内容以 JSON 嵌在 HTML 中，按小节标题定位。

- 2026-12-01 核对：内嵌 191 横幅刷新审理进度，提到申请与职业无关。递交条件及 ATO 文件说明与此前版本 `2026-11-23-au-immi-191-regional-provisional.html` 一致。

## SRC-064 186 Temporary Residence Transition stream

任务 83 重新抓取同一官方页面。2026-11-21 历史快照为 `policy-sources/2026-11-21-au-186-temporary-residence-transition-stream.html`（sha256 `391aca298eb2a556682e583e43d2d9de1d32ce223bd2ece8ef4ecb5db5b9b4d9`）。

- `Eligibility → Have 2 years eligible sponsored employment in the 3 years prior to your application`：全职、在澳、持 457／482 或合格 bridging visa 期间、在获批职业内。年龄小节写明通常须未满 45 岁，并列出豁免类别。`Have this visa`：申请时须是 457 或 482 的主签证持有人，或持因 457、482、186、187 申请获发的 bridging visa，且上一份实质签证是 457／482。

## SRC-065 801 Partner（permanent）

任务 83 重新抓取同一官方页面。2026-11-21 历史快照为 `policy-sources/2026-11-21-au-801-partner-permanent.html`（sha256 `31b63e4b5bc7a2153a76a4bb845c22760253a39a377e45fd1cdea57821aff706`）。

- `Eligibility → Visa requirements`：须持 820（或 445），自递交 820 与 801 申请起满 2 年才进入永久阶段评估；部分情形可不满 2 年获批。
- `policy-sources/2026-12-18-au-immi-801-partner-perm.html` → <https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/partner-onshore/permanent-801>，2026-12-21 刷新（任务 248，1,388,638 字节，Last updated 18/12/2026）：处理时间说明里两处 "Applications are processed according to Ministerial Direction 117" 改为 "124"。所引 `Eligibility → Visa requirements` 的 2 年未变，本项目未建模处理优先级指令。此前版本：`2026-11-23-au-immi-801-partner-perm.html`（sha256 `3a3c032788ef353b5954bf9dc63a3a426769c6152e4fe1099fb75a6de827b451`）。

## SRC-066 Resident Return visa 155／157

任务 83 重新抓取同一官方页面。2026-11-21 历史快照为 `policy-sources/2026-11-21-au-resident-return-visa-155-157.html`（sha256 `af071d452dd84af5dbcbd3672dd41f8745da6021476e0c4af5ba024b35e7bfb3`）。

- `Eligibility → Meet our residence, substantial ties, or member of the family unit requirements` 中的 `Option 1: Present in Australia for 2 of the last 5 years`：2 年按 730 个累计在澳日计算，5 年从 RRV 递交日倒数；入境日与出境日都计为在澳，同日出入境只计一天，在澳的部分日按整日计。符合者获 5 年旅行便利。

## SRC-067 入籍（永久居民）

任务 83 重新抓取同一官方页面。2026-11-21 历史快照为 `policy-sources/2026-11-21-au-citizenship-permanent-resident.html`（sha256 `312c97ec6555e1007a3557412cf96fde445f1e57915cfb7e73418e3e4cbb049d`）。

2026-12-15 刷新为 `policy-sources/2026-12-14-au-immi-citizenship-permanent-resident.html`（页面 Last updated 14/12/2026，1,430,863 字节）。2026-12-14 改版：居住要求分为一般、特殊、国防服役与部长裁量，一般居住要求的数字不变。此前版本：`policy-sources/2026-11-23-au-immi-citizenship-permanent-resident.html`（Last updated 17/11/2026，sha256 `2037bbd1680192ef6c460f0732e861fb3357ed0793046e3970655d63b5ee41c7`）。

- `Residence requirement → General residence requirement`：申请前 4 年持有效签证在澳，最后 12 个月持永久签证，4 年内出境合计不超过 12 个月，其中最后 12 个月不超过 90 天。符合条件的 SCV 444 持有人与部分新西兰 189 签证持有人另有起算方式，试点不建模。官方 Residence Calculator（https://immi.homeaffairs.gov.au/help-support/tools/residence-calculator ）只作估算参考。

## SRC-068 入籍一般居住要求 SOP（FOI 公开）

- `policy-sources/2025-09-15-au-sop-general-residence-requirement-foi.pdf` → <https://www.homeaffairs.gov.au/foi/files/2025/fa-250801434-document-released.PDF>
- 内部操作程序经 FOI 公开，部分内容按 s. 47E(d) 删节，版本记录页未公开。`p<N>` 指 PDF 页序。
- `p5 §3.3`：出境须以此前曾在澳为前提，首次入境未满 4 年不能满足居住要求。`p6` 情景（Mr Barnaby）以 365 天作为"12 个月"的出境上限，两次出境分别记 296 天和 67 天，即入境日减出境日。同页正文称入境日与出境日都计为在澳，按此两次出境应为 295 天和 66 天，两者相差每次一天。引擎按正文计，并另列按示例算出的日期，见 PD-084。
- `p16 §6.1`（印刷页 19/32，图像页，无文字层）：在澳出生或曾是澳大利亚公民（含丧失或放弃公民身份者）适用 s22(2) 部分豁免，s22(1)(a)、(b) 不适用，只须满足 s22(1)(c)，即申请日前 12 个月以永久居民身份在澳；其后一段按 s. 47E(d) 删节。

## SRC-069 Migration Act 1958

2026-12-01 核对 2026-11-27 起生效的 Administrative and Judicial Review Legislation Amendment Act 2026，Sch 1 items 31–33、44–60、63–65 修改复审程序。ss 41、46、82 未列入该修订。

- `policy-sources/2026-12-01-au-migration-act-review-amendment.html` → <https://www.legislation.gov.au/C2026A00110/asmade/2026-11-26/text/original/epub/OEBPS/document_1/document_1.html>

- 快照取 legislation.gov.au 该版本 EPUB 的第 1 个正文文件，版本 Compilation No. 172（Compilation date 2026-10-08）。
- ss 41(2)(a)、41(2A)、46(1A)(a)–(d) 规定，申请人自最近一次入境以来所持签证若附有禁止取得拟申请签证的条件，境内递交时须已获豁免。SRC-200 卷 3 Sch 8 列出条件 8503、8534、8535、8540 各自限制的签证，卷 2 第 600.612 条要求 Sponsored Family 类 600 签证附加 8503。
- ss 5(1)、46(1)(d)(i)、48(1)、(1A) 规定，在 migration zone 内没有实质签证，最近一次入境后本人或他人代为申请的签证遭法定拒签，或其签证按列明条款被撤销时，只能申请 reg 2.12 列明的类别。拒签尚在复审也计入。拒发过桥签或依据 ss 501、501A、501B 作出的拒签不计入此项。撤签限 ss 109、116、133A、133C、134、137J、137Q。ss 48(1B)–(3) 规定视为连续在境内的情形，包括持过桥签离境并再入境。
- `s82(2)`：另一份实质签证（特殊目的签证除外）生效时，原实质签证终止；`s82(2AA)` 另有船员签证的例外。`s82(3)`：其他签证（特殊目的签证、船员签证除外）生效时，bridging visa 终止。引擎据此让每份签证在下一份（实质签证，或对 bridging visa 而言任何签证）生效前一天结束，同日生效的按录入顺序；问卷收录访客签证（含 ETA），特殊目的签证及船员签证仍不入表。`s68(4)` 下部分 bridging visa 可恢复生效，试点不建模。
- `s82(5)`–`(6)`：带有效期旅行便利的签证，期满时不在澳，或期满后离境，即终止。引擎对旅行便利为 5 年的永久签证（100.511、186.511、189.511、190.511、191.511、801.511），按完整出入境记录判断：期满当天结束时不在澳（包括尚未入境）即在当天终止，否则在期满后第一次出境当天终止。最后一份永久签证（含 155 和其他永久签证，后面没有别的签证）填了到期日时，不论那天过没过，都以它为期满日，判断相同；旅行便利为 5 年的几类最多算到批准满 5 年（任务 278）。
- `s33(5)`：特殊目的签证随所依据的身份终止，问卷不收。

## SRC-070 Citizenship Act 1977（新西兰）

- 全文 PDF 共 41 页，p1 标明 Version as at 6 June 2026。相关物理页与印刷页码相同。s8 正文在 p12–p14，修订注在 p15。s9 特殊授予在 p15，s9A 定罪限制在 p16。办事与宣誓程序另见 SRC-231 的 DIA 指引与 SRC-232 的申请说明。
- `policy-sources/2026-06-06-nz-citizenship-act-1977-s8.html` → <https://www.legislation.govt.nz/act/public/1977/61/en/latest/>
- `policy-sources/2026-06-06-nz-citizenship-act-1977.pdf` → <https://www.legislation.govt.nz/act/public/1977/61/en/2026-06-06.pdf>
- 旧 HTML 保留同版本 s8 节选（元素 `DLM443855`），正文和修订注均与全文 PDF 一致。该站曾对脚本请求返回 AWS WAF 质询（HTTP 202、空正文），版本更新按站点人工核对。
- 2026-12-22 用户在浏览器里存回 `latest` 页，仍是 Version as at 6 June 2026，与登记的 PDF 逐词比对，条文相同，没有重复归档（任务 266）。
- 普通授予的年龄与在境条件见 p12–p13。`s8(1)(a)` 规定年满 16 岁。`s8(2)(a)` 要求申请时依 Immigration Act 2009 有权无限期留在新西兰。`s8(2)(b)` 要求紧接申请日前的 5 年内在新西兰合计不少于 1,350 天（i），且每年不少于 240 天（ii），只计有权在新西兰无限期居留的日子。出入境当天的计法见 PD-086。
- p13 的 `s8(3)` 规定，若依据 Immigration Act 2009 对无限期居留权附有条件，且申请入籍时这些条件既未完全满足也未取消，则就 `s8(2)(a)` 而言，申请人不视为有权在新西兰无限期居留。`s8(5)` 允许部长将申请前 5 年内为新西兰政府服 Crown service 的期间，或因陪同为新西兰政府服 Crown service 的新西兰公民配偶、民事结合伴侣或事实伴侣而在境外的期间，视为在新西兰。p14 的 `s8(7)` 允许部长在申请人有足以支持酌情处理的个案特殊情形时，接受紧接申请前的 20 个月内至少 450 天实际在境，且计入的日子均有权在当地无限期居留。`s8(7)(a)` 对应 `s8(2)(b)` 的新西兰在境要求，`s8(7)(b)` 对应 `s8(4)(b)` 在库克群岛、纽埃或托克劳的在境要求。

## SRC-071 Immigration Act 2009（新西兰）

- `policy-sources/2026-11-27-nz-immigration-act-2009.html` → <https://www.legislation.govt.nz/act/public/2009/51/en/latest/>，全文网页，Version as at 27 November 2026，3,145,659 字节，2026-12-22 由用户在浏览器里存回。网页没有页码，按条号定位。版本更新的核对方式同 SRC-070。
- 2026-12-22 换成新版（任务 266）。与 2026-07-10 版全文逐词比对，条文改动只有电子监控（法官有条件释放被羁押的人时，可以要求戴监控设备），规则不受影响。来自 Immigration (Fiscal Sustainability and System Integrity) Amendment Act 2025（2025 No 75）ss 43(4)、48、49、51、53、62–64，2026-11-27 生效：
  - 修改：s322(2)(b)(iii)、s324B(3)(ba)、s324C(3)(ba)、s324F(3)(da)、(5A)、(10)、(12)、s388(1)(c)、s389(2)(e)。
  - 新增：s324J、s324K、s383B。
  - 本项目用到的 s4、ss15–17、s22、s63、ss71–75A、s150、s383 逐字比对没有变。
- 此前版本（Version as at 10 July 2026）：全文 PDF `2026-07-10-nz-immigration-act-2009.pdf`（463 页，sha256 `0feffe90c0fe04ec36fc04368c26f840dfb1b3ebbb4a0a4fb6fdd59d5be39b9a`，<https://www.legislation.govt.nz/act/public/2009/51/en/2026-07-10.pdf>）、s73–s74 节选 `2026-07-10-nz-immigration-act-2009-ss73-74.html`（sha256 `850fa60bc0927ba64dcdf43f7cf9541a193b5760e7bc9f9eba2ba6fbffaec649`）。
- s71(1)(a) 涵盖在境外且拟赴新西兰无限期居留的人，s71(1)(b) 涵盖在境内持 temporary visa 或 resident visa 且不受 s150 约束的人，s71(1)(c) 涵盖适用免签且属法规规定类别、在 s383 指定场所、移民管制区或法规规定场所递交的人。s71(2) 要求邀请制类别凭邀请申请，s71(3) 要求回应邀请的申请在 residence instructions 指定期限内递交。s71(3A) 禁止曾按 s75A 被取消居民类签证的人申请居民类签证。s71(4) 禁止 limited visa、interim visa、transit visa 持有人及依法可被遣返者申请居民类签证。s71(5) 保留部长对 s71(4) 所列人士的绝对酌情授签权，相关禁令与酌情权限也见 SRC-230 的 INZ RA5(a)–(b)。[Immigration Act 2009 s71](https://www.legislation.govt.nz/act/public/2009/51/en/latest/sections/DLM1440686/)
- 任务 84 衔接居民签与永久居民签的身份和旅行权利；签发及失效后的具体路径由 SRC-072、230 的 INZ 条文规定。
- 就旅行和居留权而言，`s73(a)–(c)` 规定永久居民签证持有人可随时前往新西兰、有权获准入境并无限期居留。`s74(1)(a)` 与 `s74(2)` 规定，赴新行程符合旅行条件时，居民签证持有人可前往新西兰，也可在赴新前或赴新后申请入境许可。获准后依 `s74(1)(b)(i)` 按签证所附条件（如有）无限期居留。
- `s63(2)` 规定持有人在新西兰境外时，失效按两项适用时点中的较早者确定。`s63(2)(a)` 所列时点是签证条件不允许再次赴新时的离境日与时刻，`s63(2)(b)` 所列时点是签证条件所列最后旅行日的次日开始。与 INZ 操作示例的日期差异及失效后的申请路径见 PD-088。
- 任务 216：`s72(1)` 规定部长或移民官对居民类签证申请的决定须按递交时适用的 residence instructions 作出；`s4` 的 residence class visa 指永久居民签证或居民签证。SRC-072 RV2.5.10、RV2.5.15 自 2027-05-30 暂停，据此按永久居民签证的递交日判断（见 SRC-072 登记备注）。

## SRC-072 Immigration Instructions（新西兰移民局操作手册）

- 任务 84 复用本编号的 RV 条文与 R5.66，并登记本次 R5.66 快照。两个 R5.66 版本的条文相同，手册导航有更新。RV3、RV4 与 RV1.25 的补充原文见 SRC-230。
- 新西兰的 Immigration Instructions 相当于英国的 Immigration Rules，按段落号定位，如 `RV2.5.1`。各页底部的 `Effective` 日期是条文生效日；2026-11-29 以前的快照文件名用这个日期，此后迁址重抓的快照文件名用抓取日。
- `RV2.5`：(a) 申请时持居民签证且已连续持有满 24 个月（或申请前 90 天内曾持有、到期前已连续持有满 24 个月）；(b) 首次以居民身份在新西兰之日（R5.66.1）在申请前至少 24 个月；(c) 以 RV2.5.1–RV2.5.20 任一方式表明对新西兰的承诺；(d) 满足 s49(1)、s50 条件；(e) 品格。`RV2.5.1`：申请前 24 个月的两个 12 个月里，各以居民身份在新西兰合计不少于 184 天。`RV2.5.5`：两个 12 个月里各不少于 41 天，且申请前 24 个月具有税务居民身份（RV1.15.10）。`RV2.5.10`–`RV2.5.20`（投资、经营、在新西兰安家）试点不建模。
- RV2.5 的 2026-11-30 版（任务 216）：Note 把 Active Investor Plus 与 Migrant Investor、Parent Retirement 一同列入 RV2.10，并新增一句：RV2.5.10（投资）与 RV2.5.15（经营）两种承诺方式 "are suspended from 30 May 2027"。`RV2.5.10(a)(ii)` 与 `RV2.5.15(a)` 在 "approved a resident visa" 后加 "before 30 November 2026"；`RV2.5.10(a)(i)`（旧 Business Investor 类别）未加。NZ$1,000,000、24 个月、12 个月、25% 及 RV2.5、RV2.5.1、RV2.5.5、RV2.5.20 其余条文未变。完整版引擎（NZ-P2-2）按居民签证获批日早于 2026-11-30 核对投资与经营的获批条件，缺获批日时为 UNKNOWN；暂停按递交日判断：SRC-071 `s72(1)` 规定居民类签证申请按递交时适用的 residence instructions 决定，`s4` 的 residence class visa 包括永久居民签证，所以 2027-05-30 前递交的按暂停前的条文审理，该日及以后递交的投资（含旧 Business Investor）与经营方式均不可用。 2027-05-30 起的 RV2.5 全文见 SRC-822 pp7–8（任务 256）。
- R5.66.5(b)(i)–(ii) 以获签时所在地确定首个居民日。境内获签取获签日，境外获签取首次凭该居民签获准入境之日。RV2.5(b) 从该日计算永居首入条件。[INZ R5.66](https://opmanual.immigration.govt.nz/#/showid/44894)
- `RV2.10`：Migrant Investment、Parent Retirement、Active Investor Plus 类别的居民签证转永居，看是否已满足投资条件，不看在境天数。
- `RV1.15.5` 注：以居民身份在新西兰的期间，入境日与出境日都计入。
- `RV1.5`：居民签证持有人离开新西兰时签证已没有有效的旅行条件，或旅行条件在其身处境外时到期，居民签证失效。法条见 SRC-071 `s63(2)`，失效时点与操作示例的差异见 PD-088。失效后，符合 RV2.5(a)(ii) 等适用条件的前持有人可在 90 天内申请永久居民签证。符合 RV4 的可另行申请居民签证。`RV3.1` 另规定只有签证仍有效时才能变更旅行条件（试点未存档该页）。
- `RV1.20`：随同居民签证获批的伴侣、子女（non-principal applicants），主申请人持永久居民签证是唯一条件，例外是 RV2.1 排除、须单独评估（RV1.20.1–RV1.20.20）、从未以居民身份到过新西兰（RV1.5(d)）或不符合品格要求。
- RV1.20(a)–(b)、RV1.20.5 区分原主申与原随同者。其 Andrea 示例另按 R2.1 判断子女能否同表。后来独立获居民签的家属按本人记录评估。RV1.20(a)(ii) 将特定投资类原主申获签后出生、其后获 Dependent Child Resident Visa 的子女列为随同者，须已持该签入境。[INZ 永居说明，Including family in your application](https://www.immigration.govt.nz/visas/permanent-resident-visa/)
- `R5.66.1`：境外获批的，首次入境须在获批后 1 年内（萨摩亚配额、太平洋准入类别为 3 个月，试点不建模）。`R5.66.5`：多次入境的旅行条件自首次以居民身份在新西兰之日起 2 年；父母类 10 年、宗教工作者 5 年、Active Investor Plus 的 Growth 类 4 年、Balanced 类 6 年。首次以居民身份在新西兰之日，是在新西兰境内获批的获批日，或境外获批后首次凭该签证获准入境之日。超出旅行条件再前往新西兰、又不符合永久居民签证的，可申请变更旅行条件（RV3）。旅行条件的最后一天按哪天算，见 PD-087。

2026-11-29（任务 149）Operational Manual 迁到 opmanual.immigration.govt.nz（单页应用），旧站 immigration.govt.nz 上 opsmanual 路径下的各页已 404，旧站该路径的首页改为跳转页，把旧编号映射到新站。本条及 SRC-230、233、235–246、251、252 的快照都改为新站的正文片段 `https://opmanual.immigration.govt.nz/content/en/<id>.html`（命令行可取，片段根元素带 `data-modifieddate`，是新站发布批次的日期，不是条文生效日），给人看的地址是 `https://opmanual.immigration.govt.nz/#/showid/<id>`（新站内部链接用的形式，打开后跳到 `#/home/<id>/10/11`）。逐页与此前快照对比：条文文字一致，只少了旧站的导航、"IN THIS SECTION"／"PREVIOUS IMMIGRATION INSTRUCTIONS" 列表与页脚，段落号与 `Effective` 日期不变。此前的两份 R5.66 快照（条文相同）合并为一份新快照。

- `policy-sources/2026-11-30-nz-opmanual-30505.html` → <https://opmanual.immigration.govt.nz/content/en/30505.html> RV2.5（Effective 30/11/2026，14,832 字节，2026-12-11 抓取）；网页版 <https://opmanual.immigration.govt.nz/#/showid/30505>；此前版本：`2026-11-29-nz-opmanual-30505.html`（Effective 23/06/2024，sha256 `4586acccca8ca94cbecb2c80685e7f052459755699a8a65edf25d0bc4054fb51`）、`2024-06-23-nz-immigration-instructions-rv2-5.html`
- `policy-sources/2026-11-29-nz-opmanual-46181.html` → <https://opmanual.immigration.govt.nz/content/en/46181.html> RV2.10；网页版 <https://opmanual.immigration.govt.nz/#/showid/46181>；此前版本：`2022-09-19-nz-immigration-instructions-rv2-10.html`
- `policy-sources/2026-11-29-nz-opmanual-45649.html` → <https://opmanual.immigration.govt.nz/content/en/45649.html> RV1.15；网页版 <https://opmanual.immigration.govt.nz/#/showid/45649>；此前版本：`2012-11-26-nz-immigration-instructions-rv1-15.html`
- `policy-sources/2026-11-29-nz-opmanual-44894.html` → <https://opmanual.immigration.govt.nz/content/en/44894.html> R5.66；网页版 <https://opmanual.immigration.govt.nz/#/showid/44894>；此前版本：`2026-08-12-nz-immigration-instructions-r5-66.html`、`2026-08-12-nz-ops-r5-66.html`
- `policy-sources/2026-11-29-nz-opmanual-42631.html` → <https://opmanual.immigration.govt.nz/content/en/42631.html> RV1.5；网页版 <https://opmanual.immigration.govt.nz/#/showid/42631>；此前版本：`2011-11-07-nz-immigration-instructions-rv1-5.html`
- `policy-sources/2026-11-29-nz-opmanual-45650.html` → <https://opmanual.immigration.govt.nz/content/en/45650.html> RV1.20；网页版 <https://opmanual.immigration.govt.nz/#/showid/45650>；此前版本：`2026-08-12-nz-immigration-instructions-rv1-20.html`

## SRC-073 新西兰官方说明

- 任务 84 复用 Visa Pak 588 与 DIA 的逐日在境规格，并补存档本次 govt.nz 在境与附加条件说明。
- `policy-sources/2026-11-23-nz-govt-citizenship-presence.html` → <https://www.govt.nz/browse/passports-citizenship-and-identity/nz-citizenship/requirements-for-nz-citizenship/presence-requirements/>
- `policy-sources/2026-11-29-nz-religious-worker-resident-visa.html` → <https://www.immigration.govt.nz/visas/religious-worker-resident-visa/>
- `policy-sources/2024-07-18-nz-visa-pak-588-prv-periods.pdf` → <https://www.immigration.govt.nz/assets/inz/documents/visa-paks/visa-pak-588.pdf>
- `policy-sources/2021-12-15-nz-dia-oia-2122-0423-presence-calculator.pdf` → <https://www.dia.govt.nz/diawebsite.nsf/Files/OIA-releases/$file/OIA-2122-0423.pdf>
- govt.nz `What are the presence requirements?` 第 2 条：5 年从申请当天往回数；每个 12 个月不少于 240 天、5 年合计 1,350 天；任一 12 个月出境超过 4 个月、或 5 年内出境合计超过 15 个月，就可能不满足。第 1 条（"至少过去 5 年以新西兰居民身份生活"）是对 s8(2) 的概括，引擎按法条的天数计算；同条写明父母类居民签证的条件可能为 5 年或 10 年，须满足或取消后才能申请入籍。页面附有官方 Presence calculator（https://dia.services.govt.nz/presence-calculator/ ），它调取移民局出入境记录计算；页面本身没写计法，2021 年的计算器规格已依 OIA 公开（见下）。
- Visa Pak 588（PDF 2 页）：永久居民签证的 12 个月按 365 天、24 个月按 730 天计；两个 12 个月从递交日往回各数 365 天，不含递交当天（例：2024-05-19 递交，两段为 2023-05-20 至 2024-05-18、2022-05-20 至 2023-05-19）。同页示例：没有有效旅行条件时离境，居民签证于离境次日失效（法条写的是离境时；模拟日期没有时刻，引擎按示例取次日）。
- OIA 21/22-0423（PDF 12 页，内政部依信息公开申请发布的在境计算器规格）：p9–p10 示例中离境日与返回日都不计入在境外的天数（2015-05-01 离境、2015-06-20 返回记 49 天），5 年窗口取申请日之前、不含申请日（1,826 天），每一年按申请日往回划分；Step 4c 每一年须在境不少于 240 天。p8–p9 的五年合计示例有一处算术出入（1,826 − 124 应为 1,702，文中写 1,703），不影响计法。PD-086 据此确定。
- Religious Worker Resident Visa 页面（2026-11-29 起命令行可取，快照为完整页面；此前版本 `2026-11-21-nz-religious-worker-resident-visa.html` 是浏览器中保存的节选，节选里的各段文字在完整页面中原样都在）：`Staying longer → Getting a Permanent Resident Visa` 自成为居民起满 5 年可申请永久居民签证，并须先满足、取消 s49 条件；`While you are in New Zealand → Travel` 旅行条件 5 年，到期时人在境外签证随之失效。页尾 Incapsula 脚本地址的参数每次请求都变，文字不变时每周核对报 markup-only。

## SRC-074 Citizenship Act（加拿大）

- 快照取 laws-lois.justice.gc.ca 的 section 页面（Act current to 2026-10-29，last amended 2025-12-15）。2025-12-15 的修订（S.C. 2025, c. 5）改的是 citizenship by descent（s3 等），s5 只改了 (5)(a) 的措辞，s5(1)(c)、(1.001)、s21 不变。
- `s5(1)(c)(i)`：申请日前 5 年内实际在加拿大至少 1,095 天；`s5(1)(c)` 还要求是永久居民、无未履行的永居条件；`(iii)` 5 年内 3 个税年按要求报税。`s5(1)(b)` 的年龄要求已于 2017 年废止。`s5(1)(d)`–`(e)`：申请日 18 岁以上、未满 55 岁的须有语言能力与公民知识。`s5(1.001)`：(a) 成为永久居民前以临时居民或受保护人身份在加拿大的每一天计半天，最多 365 天；(b) 成为永久居民后每天计 1 天。`s5(1.01)`–`(1.03)`：随军人、公务员在境外视同在加拿大。`s21`：缓刑、假释、服刑期间不计。

## SRC-075 Immigration and Refugee Protection Act（加拿大）

- 快照取 laws-lois.justice.gc.ca 的 section 页面（Act current to 2026-11-12，last amended 2026-11-03）。s28 自 2005 年以来未改；2026-11-03 的修订（见 SRC-261）不涉及 s28，页面只有法案级修订日期与目录（难民申请各节标题）变化。2026-11-29 刷新快照，此前版本：`2026-10-29-ca-irpa-s28.html`。
- `s28(1)`：每个 five-year period 都须满足居住义务。`s28(2)(a)`：该 5 年内至少 730 天 (i) 实际在加拿大，或 (ii)–(iv) 在境外陪同公民配偶或父母、受雇于加拿大企业或公共部门、陪同这样的永久居民。`s28(2)(b)`：(i) 成为永久居民不满 5 年的，看成为永久居民后的首个 5 年能否满足；(ii) 满 5 年的，看审查前的 5 年是否已满足。`s28(2)(c)`：人道理由的裁量。

## SRC-076 入籍资格（IRCC）

- `Have enough physical presence`：资格期是签署申请日前 5 年，其中须至少 730 天为永久居民；坐牢、假释、缓刑、等待难民申请决定的时间不计；受保护人自申请获批起算。语言与考试按签署日年龄 18 至 54 岁判断。canada.ca 对 Node 的请求返回 HTTP/2 流错误，每周核对会报 fetch failed，需人工核对。

## SRC-077 入籍实际居住的计算（IRCC）

- 2026-11-29 刷新 PDI 快照 `2026-11-29-ca-ircc-pdi-citizenship-how-physical-presence-calculated.html`：只是页首固定说明 "It is posted" 改为 "It’s posted"，正文未变（此前版本：`2026-11-21-ca-ircc-pdi-citizenship-how-physical-presence-calculated.html`）。
- PDI `Calculating physical presence for applications received on or after October 11, 2017`：离开与返回加拿大的日子不算缺席；2 月 29 日按普通日计；示例保留 0.5 天（365.5）。同页 `Returning applications`：须在签署前一天满足，签署当天不计。旧规则（2015-06-11 前）只算出入境中的一天，现行不适用。
- 计算器 FAQ：A2 资格期示例（2018-04-01 申请，期间为 2013-04-01 至 2018-03-31）；A3 出入境当天不算缺席（7 月 1 日至 15 日缺席 13 天，当天往返或次日返回 0 天）；A11 服刑、假释、缓刑的日子一般不计，两类不用申报：附条件释放（conditional discharge）的缓刑已顺利完成（期间没有被控违反），按 Youth Criminal Justice Act 或以前的 Young Offenders Act 判的少年刑已顺利完成；A12 刑期的首尾两天都算（7 月 1 日至 15 日为 15 天）；A13 缓刑一般从缓刑令当天起算；A14 成为永久居民以前的也要申报。Citizenship Act s.21（SRC-074）的条文没有写这些例外。eservices.cic.gc.ca 对 Node 的请求报证书错误，每周核对需人工处理。

## SRC-078 永久居民居住义务（IRCC）

- 2026-11-29 刷新两页快照 `2026-11-29-ca-ircc-pdi-pr-status-determination.html`、`2026-11-29-ca-ircc-pdi-pr-terms-definitions.html`：只是页首固定说明 "It is posted" 改为 "It’s posted"，正文未变（此前版本：`2026-11-21-ca-ircc-pdi-pr-status-determination.html`、`2026-11-21-ca-ircc-pdi-pr-terms-definitions.html`）。
- `Permanent resident status determination`：审查日取申请正式收件日；满 5 年的只看收件日之前的 5 年；不满 5 年的从成为永久居民之日起算；当天往返不算缺席；示例注明离开与返回当天计入在加拿大。
- `Terms and definitions related to permanent residence` → `Day of physical presence`：在加拿大的任何部分日都算一整天。

## SRC-079 United States Code Title 8

- 快照取 uscode.house.gov 新路径 `/us/usc/t8/s<N>/`（旧的 view.xhtml 链接返回 404），版本为 current through Public Law 119-149（2026-11-23；任务 150 刷新，此前为 119-142）。按 U.S.C. 条款定位，并注明对应的 INA 条号。
- `8 U.S.C. 1427(a)`（INA 316(a)）：取得永居后连续居住至少 5 年，递交前 5 年内实际在美合计至少一半，在递交地所在州或辖区住满 3 个月。`1427(b)`：离境超过 6 个月不满 1 年推定中断，可反驳；连续 1 年以上即中断。`1430(a)`（INA 319(a)）：公民配偶 3 年、一半时间在美、递交前 3 年婚姻同住且配偶一直是公民。`1186a(d)(2)(A)`、`1186b(d)(2)(A)(i)`：取消条件的申请在取得永居两周年前 90 天内递交；`1186a(c)(2)(A)` 未递交的在两周年当天终止。`1186a(g)(1)`（INA 216(g)(1)）：条件居民或联名配偶是美军、在海外现役期间，(d)(2)(A) 的 90 天递交期暂停计算（tolled），也可以在此期间递交；怎样算见 SRC-297 备注。`1101(a)(13)(C)(ii)`：连续离境超过 180 天的永久居民返美时视为寻求入境。`5 U.S.C. 6103(a)`：法定公共假日（1 月 1 日、1 月第三个周一、2 月第三个周一、5 月最后一个周一、6 月 19 日、7 月 4 日、9 月第一个周一、10 月第二个周一、11 月 11 日、11 月第四个周四、12 月 25 日）；`(b)` 落在周六的以前一个周五、落在周日的以后一个周一为假日。
- `1430(a)` 的 3 年是递交前紧接着的 3 年（"during the three years immediately preceding the date of filing"），配偶在整段时间里都须是公民（"during all of such period"）。问卷"配偶在法定期间一直是美国公民"的提示据此写（任务 289）。

任务 150（2026-11-29）刷新快照，此前版本：`2026-11-10-us-usc-8usc1427.html`、`2026-11-10-us-usc-8usc1430.html`、`2026-11-10-us-usc-8usc1186a.html`、`2026-11-10-us-usc-8usc1186b.html`、`2026-11-10-us-usc-8usc1101.html`、`2026-11-10-us-usc-5usc6103.html`。uscode.house.gov 页面新增 Chapter／Subchapter／Part 面包屑导航，版本行由 Public Law 119-142（2026-11-10）变为 119-149（2026-11-23）；所引条文、注释与修订记录的文字逐段比对无变化，规则不受影响。

## SRC-080 Code of Federal Regulations Title 8

- 快照取 eCFR versioner API 的 2026-11-19 时点全文（XML）。
- `8 CFR 316.2(a)`：(1) 18 岁以上，(3) 连续居住 5 年，(4) 实际在美 30 个月，(5) 州或辖区居住 3 个月。`316.5(c)(1)`：(i) 离境 6 个月至 1 年推定中断、可反驳；(ii) 1 年以上中断，返美后 4 年零 1 天（3 年类为 2 年零 1 天）可再递交。`334.2(b)`：可在居住期满前 90 天递交。`216.4(a)(1)`、`216.6(a)(1)(i)`：取消条件的申请在两周年前 90 天内递交。`211.1(a)(2)`：绿卡用于离境不满 1 年后的返美。
- `8 CFR 211.1(a)(6)`：美国政府文职或军职雇员奉令在境外的，凭 I-551 返美，不论是否过期。其配偶、子女在雇员海外任职期间住在境外，并先于雇员返美、与其同行或在其后 4 个月内返美的，同样适用。前提是返回没有放弃的永久居留（(a) 开头；国务院 SB-1 页也写明，SRC-300）。问卷只在绿卡过期或离境满 1 年时问（任务 267）。
- 有条件绿卡也适用 `211.1(a)(6)`：`216.1` 写明，没有另行规定时，本章对永久居民的规定同样适用于条件永久居民。但它只解决证件过期，不能恢复已终止的身份：两周年前没有递交 I-751 或 I-829 的，身份自动终止（`216.4(a)(6)`、`216.6(a)(5)`）；递交后自动延长到裁决（`216.4(a)(1)`、`216.6(a)(1)`）。条件居民、联名配偶或继父母奉美军或联邦政府命令驻外期间，I-751 的递交期暂停计算（8 U.S.C. 1186a(g)(1)，SRC-079；6 USCIS-PM I.3(D)，SRC-297；投资人的 1186b 没有这一条）。
- `211.1(a)` 另有两类很少见的例外，问卷不问：(a)(2) 在美国籍船舶、航空器上任职的船员、机组人员，因职务离境的不受 1 年限制，绿卡仍须有效；(a)(7) 贝鲁特美国大学的雇员，绿卡过期也可以用。
- `8 CFR 216.4(b)(1)`：USCIS 审查联名 I-751 后决定是否免面谈，不满意则安排夫妻面谈；游戏角色不预设这一决定（任务 132）。

## SRC-081 USCIS Policy Manual

- `policy-sources/2026-12-29-us-pm-v1-b-ch6.html` → <https://www.uscis.gov/policy-manual/volume-1-part-b-chapter-6>，2026-12-29 刷新（任务 292，165,614 字节）：手册目录里第 1 卷 Part A 由 Public Services 改名 General Services，本章正文未变。此前版本：`2026-12-09-us-pm-v1-b-ch6.html`（sha256 `c34a265cd023751a88ef34c12167a1952780ed7e29e9cc4849a8f35cba32d040`），该版 2026-12-13 刷新（165,244 字节）：更新记录 Affected Sections 列表中的章节标题改名，手册正文未变。此前版本：`2026-11-21-us-pm-v1-b-ch6.html`。

- `policy-sources/2026-12-02-us-pm-v12-d-ch2.html` → <https://www.uscis.gov/policy-manual/volume-12-part-d-chapter-2>，Vol. 12 Part D Ch. 2「Lawful Permanent Resident Admission for Naturalization」。

- `Vol 12 Part D Ch 3(C)(1)`：离境超过 180 天、不满 365 天推定中断；`(C)(2)`：365 天以上自动中断，示例 2010-01-01 离境、2011-01-02 返美，最早 2015-01-03（须反驳推定），无推定的最早 2015-07-06；注 24：离境日与返美日不算在境外。`Ch 4(A)`：30 个月即 913 天，离境日与返美日都算实际在美。`Ch 6(D)`：提前递交期从首次满足连续居住之日的前一天往回数 90 天，示例 2010-06-10 → 2010-03-12。`Vol 1 Part B Ch 6(E)`：以"天"表述的递交期，最后一天是周六、周日或联邦假日的，纸质递交在下一个工作日结束前送达仍算按时；网上递交不顺延；不以天数表述的资格期限不顺延。`Part G Ch 3`：(A)–(B) 3 年连续居住、婚姻同住到递交日（法规写到面谈日，USCIS 按法条），(D) 18 个月即 548 天，(E) 提前递交只放宽连续居住，结婚满 3 年等其他条件须在递交时满足。
- `Vol 1 Part B Ch 6` 注 1：filed、submitted、date received 指 USCIS 实际收到申请之日（8 CFR 103.2(a)(7)）；纸本 I-751 以收到日为递交日，游戏把寄件日视作送达日（任务 132）。
- `Vol 12 Part D Ch 6(D)` 与 SRC-080 `8 CFR 316.2(a)(5)`、`316.5(b)(1)(i)`、`334.2(b)` 规定，符合提前递交且三个月辖区居住期落在法定居住期内时，改按面谈前的辖区居住核对。一般及配偶路径分别适用 INA 316(a) 和 319(a)。

## SRC-082 USCIS 页面

- `When to File Your Petition to Remove Conditions`：联名的 I-751 在条件居住到期前 90 天内递交；I-829 在绿卡到期前 90 天内递交；页面计算器示例：到期 2023-06-30 → 最早 2023-04-01。
- `policy-sources/2026-12-01-us-n400instr.pdf` → <https://www.uscis.gov/sites/default/files/document/forms/n-400instr.pdf>
- `policy-sources/2024-09-12-us-cpr-joint-filing-fact-sheet.pdf` → <https://www.uscis.gov/sites/default/files/document/fact-sheets/OP%26S_Family-BasedCPR_JointFiling.pdf>
- 联名递交事实单（PDF 4 页，2024-09-12）：p2 条件居民子女在父母取得身份当天或之后 90 天内取得的，可纳入父母的 I-751；须单独递交的子女（如晚于父母 90 天以上取得）可随时递交，不必等到两周年前 90 天，前提是没有最终递解令。
- N-400 填表说明（edition 01/30/26，PDF 31 页）：p3 提前 90 天递交；pp7–8「Conditional Permanent Residents」须在条件身份到期前 90 天内递交 I-751／I-829，多数情形须先获批才能核准入籍，INA 329 军人与 319(b) 配偶例外（p8）；p9「Naturalization Testing and Exceptions」按 N-400 收件日核对英语豁免的 50 岁／累计在美 LPR 居住 20 年、55 岁／累计在美 LPR 居住 15 年；pp20–21「Physical Presence」写"递交前所需连续居住期间内"在美的天数（p20），表列 913／548 天（p21），与 PD-092 的保守计法相关。
- N-400 填表说明第 3 页 Early Filing：提前 90 天递交的人递交时仍须满足其他全部入籍条件，否则会被退件或拒批；同页资格清单列着递交前在州或辖区住满 3 个月。8 CFR 316.2(a)(5) 与 12 USCIS-PM D.6(D) 则允许到面谈前住满。日期按法规算，结果里写明两种说法（PD-096，2026-12-25 由 App 会话发现）。
- N-400 填表说明 2026-12-21 刷新（任务 248）为 `2026-12-01-us-n400instr.pdf`（565,935 字节，PDF 生成日 2026-12-01）：新版次 01/30/26 由 29 页增至 31 页，表格新增父母、兄弟姐妹、过去 5 年的电话与 10 年的电邮等栏，子女一节改为列出全部子女，删去 Early Filing Calculator 一句。所引各段文字未变，只是页码由 01/20/25 版的 p8、p8、p18 改为 pp7–8、p9、pp20–21（实际居住表里 "Part 8." 改为 "Part 10."），p3 提前递交不变。此前版本：`2026-11-21-us-n400instr.pdf`（edition 01/20/25，sha256 `26fd4c556eb7c75b13cbc3e864f18773ab390c9827b0a1a34d23090cd00089d2`）。
- I-829 表格页：Where to File 只列邮寄地址（Dallas Lockbox）；`Forms Available to File Online` 列有 I-751、没有 I-829，即 I-829 只能纸质递交，USCIS 只在工作日收纸质件（SRC-081 Vol 1 Part B Ch 6(E)）。
- I-829 表格页 `Edition Date`：公布 11/30/26 版，2027-01-04 起只接受该版，过渡期也可使用 01/20/25 版。相关资讯中的 36 个月延长指 I-90 绿卡续卡收据。
- I-829 表格页 2026-12-22 再核对（Last Reviewed 2026-12-01）：11/30/26 版、2027-01-04 起只收新版、此前也可用 01/20/25 版，与参数 `i829FormEdition` 一致。
- `policy-sources/2026-12-17-us-n400.html` → <https://www.uscis.gov/n-400>（N-400 表格页，Last Reviewed 2026-12-17，118,157 字节，2026-12-22 归档）：页首提示与 `Edition Date` 写明，2026-12-17 公布 01/30/26 版，2027-01-19 起只收这一版，此前也可用 01/20/25 版；2027-01-19 及以后网上递交或盖邮戳的旧版一律拒收。参数 `n400FormEdition`。
- [Forms Available to File Online，Upload Completed PDF Online，Form I-485](https://www.uscis.gov/file-online/forms-available-to-file-online) 分列可单独网申的亲属、职业和 VAWA 类别，以及可同包网申的 I-130、I-140。I-130 同包需律师或获认可的代表，I-140 同包另允许符合条件的自请人。VAWA 可在 I-360 已递交后单独网申 I-485。清单未列难民／庇护、SIJ 或 EB-5 类 I-485。Form N-400 栏规定申请减费或免缴费的用纸申。I-751 栏列 PDF 网申，I-912 栏亦列可与 I-751 一并上传。
- `Forms Available to File Online` 2026-12-11 刷新（任务 216）为 `2026-12-07-us-forms-file-online.html`（Last Reviewed 12/07/2026，128,998 字节）：小节标题 "Fill Out Form Online" 改为 "Fill Out and File a Form Online Using a Guided Workflow"，I-765 网申类别增 (c)(5) J-2 与 (c)(9) 按第245条调整身份的申请人，另改 I-131 一句措辞并写出 FRTF 全称。N-400 网申（减费或免缴仍须纸申）、I-485 与 I-751 上传 PDF 网申、I-829 只能纸质递交均未变。此前版本：`2026-11-21-us-forms-file-online.html`（Last Reviewed 10/07/2026，sha256 `1bf0c520ff939f93e908be8cbe1d0bc4ebd66f063c1f2ba03d75a9f36c284f3e`）。
- `International Travel as a Permanent Resident`：离境超过 1 年须有回美证，回美证有效期 2 年；在外超过 2 年可考虑申请返美居民签证 SB-1。

## SRC-083 Real Decreto 1155/2024（外国人法实施条例）

SRC-083 BOE · RD 1155/2024 合并 PDF，仓库第 18 阶段同版。

- `policy-sources/2026-09-22-es-rd1155-2024-reglamento-extranjeria.pdf` → <https://www.boe.es/buscar/pdf/2024/BOE-A-2024-24099-consolidado.pdf>

- BOE 合并文本自注仅供参考、无法律效力，有效力的是公报原文；条例 2025-05-20 生效，RD 316/2026 修订了其他章节，没有改第 X 编（长期居留，art. 175–189）与 art. 201。`p<N>` 指 PDF 物理页序。
- `art. 183.1`（p133）：申请前 5 年在西班牙合法、连续居留，可取得国内长期居留。`art. 183.2`（p133–p134）：单次不超过 6 个月、5 年内合计不超过 10 个月的出境不影响连续性，非正常出境除外；因工作出境合计上限 18 个月；不可抗力与 NGO 合作者另有例外。`art. 183.3` 列出可直接取得的情形。`art. 176` 为长期居留-欧盟，学习停留按一半计入（国内版没有这一句）。`art. 48.2`（p39）只就免签短期停留规定入境日为第一天、出境日为最后一天。`art. 201` 规定取得后离开欧盟连续 12 个月可被宣告失效。

## SRC-084 Código Civil（民法典）

SRC-084 BOE · Código Civil 合并 PDF，仓库第 18 阶段同版。

- `policy-sources/2025-01-03-es-codigo-civil.pdf` → <https://www.boe.es/buscar/pdf/1889/BOE-A-1889-4763-consolidado.pdf>

- BOE 合并文本，`p<N>` 指 PDF 物理页序。
- `art. 5.1`（p14）：按月或年计的期间"de fecha a fecha"（从某日到对应日），到期月没有对应日的，以该月最后一天为准。引擎的年、月加减即按此计（2 月 29 日加年数取 2 月 28 日）。
- `art. 22.1`（p21）：按居住入籍一般 10 年；难民 5 年；伊比利亚美洲国家、安道尔、菲律宾、赤道几内亚、葡萄牙原始国籍公民及塞法迪人 2 年。`art. 22.2`：在西班牙出生、与西班牙公民结婚满 1 年且未分居等情形 1 年。`art. 22.3`：居留须合法、连续、紧接申请之前，没有规定缺席天数。`art. 23.b`：须声明放弃原国籍（art. 24.1 所列国家的原住民与原籍西班牙的塞法迪人除外，范围比 art. 22.1 的两年路线窄）。`art. 25.1.a`：入籍后 3 年只使用已放弃的国籍会丧失西班牙国籍。

## SRC-085 西班牙官方说明

SRC-085a Administración General del Estado · Adquisición de la nacionalidad。

- `policy-sources/2026-11-27-es-administracion-gob-adquisicion-nacionalidad.html` → <https://administracion.gob.es/tu-espacio-europeo/derechos-obligaciones/ciudadanos/residencia/obtencion-nacionalidad>，2026-12-13 刷新（116,100 字节）：页面所示 Última actualización 由 2026-04-13 改为 2026-11-27，正文未变。此前版本：`2026-11-21-es-administracion-gob-adquisicion-nacionalidad.html`。
- 2026-12-11（任务 216）：原登记地址 <https://administracion.gob.es/pag_Home/Tu-espacio-europeo/derechos-obligaciones/ciudadanos/residencia/obtencion-nacionalidad> 现跳转到上面的新路径，登记改为跳转后的地址。新页面只把 "Última actualización" 由 13-04-2026 改为 27-11-2026，正文未变；快照尚未刷新。

SRC-085b 移民部 · Hoja 49，国内长居。

- `policy-sources/2026-11-21-es-hoja49-larga-duracion-nacional.html` → <https://www.inclusion.gob.es/web/migraciones/w/49.-autorizacion-de-residencia-de-larga-duracion-nacional>

- administracion.gob.es：只有外国人法规定的居留许可才算入籍所需的合法居留（"Los únicos títulos válidos…"）；原路径 301 跳转，快照为跳转后的页面。
- Hoja informativa 49：国内长期居留须 5 年连续合法居留，出境单次不超过 6 个月、合计不超过 10 个月，因工作合计不超过 18 个月；页面自注仅供参考。

## SRC-086 希腊移民法典 ν. 5038/2023

- ν. 5079/2023 第 97(3) 条修订第 179 条，法典一般自 2024-03-31 施行，另列提前生效的条款。`policy-sources/2023-12-22-gr-fek-a215-2023-n5079.pdf`（SHA-256 `e10a5687796f2ba07481dc63484f79b1113b2ca15894f555eca4ecc401a191e3`）。[官方公报](https://ia37rg02wpsa01.blob.core.windows.net/fek/01/2023/20230100215.pdf)

- 快照为国家印刷局官方存储的 ΦΕΚ 原文（search.et.gr 检索结果直接链接；www.et.gr 跳转到证书不符的地址，无法直接下载）。`p<N>` 指 PDF 物理页序，印刷页码 = 4102 + 物理页。移民法典没有官方现行汇编，现行条文由原文加 SRC-087 的修订拼出。
- 第 93(1) 条（p61，公报第 4163 页）允许符合入境规定的希腊公民家属申请 Ο.3 首卡，同时要求申请人在希腊稳定居住（σταθερής διαμονής τους στη χώρα）。[官方公报](https://api.et.gr/apiFEK/1/2023/81/pdf#page=61)
- `άρθ. 143 παρ. 2`（p91）：长期居留一章不适用于持学习许可、临时或其他形式保护、庇护申请未决、"临时居留身份"、外交领事身份者；法典没有定义"临时居留身份"，只在 άρθ. 4、67 把凭国家签证的居留（Ζ）称为临时居留。`άρθ. 95 παρ. 1`（p64）：投资类许可首次 5 年、可按同样年限续期，离境不妨碍续期。`άρθ. 148`（p93）：离开欧盟连续 12 个月及以上、或离开希腊超过 6 年，失去长期居民身份。

## SRC-087 希腊移民法典的修订

- `ν. 5100/2024 άρθ. 64`（άρθ. 100 παρ. 1 在 p48、παρ. 4 在 p49）重述 `άρθ. 100`：Β.5 许可 5 年、可续期；续期年限相同，须仍持有房产，离境不妨碍续期；投资门槛不在试点范围。
- 同法第 64(1) 条重述的第 100(6) 条末句要求经产权转让取得房产者在首签时提供投资者的 Ε9 副本（p49，公报第 1199 页）。第 69(1) 条规定自公布日 2024-04-05 起施行。此前 SRC-086 原第 100(6) 条（p69，公报第 4171 页）及 SRC-356 第 31 条第 2.1 项列出了公证和登记等材料，均未列 Ε9。[官方公报](https://www.aade.gr/sites/default/files/2024-04/%CE%9D%20_5100_2024_A_49.pdf#page=49)
- `ν. 5275/2026 άρθ. 12`（p18，印刷页 450）改 `άρθ. 11 παρ. 1`：续期在到期前 2 个月内递交；逾期最迟到期后 3 个月，每逾期一个月罚款 100 欧元。同法 άρθ. 52（p51–p52）规定部分积压续期从递交到新许可生效的期间同时计入 Μ.1 和 Μ.2。同法 άρθ. 29 改 άρθ. 95 παρ. 2（家属许可与主申请人同日到期，子女满 21 岁另发许可），άρθ. 37 新增 άρθ. 160 παρ. 1 η（连续 12 年合法居留可证明融入）。
- 任务 273：`ν. 5275/2026 άρθ. 32`（p36，印刷页 468）重述 `άρθ. 119 παρ. 3`：学习或研究结束后找工作、创业的许可（Η.11）有效期一年，按 άρθ. 12 παρ. 5 续期并转为 Ε.1、Ε.3、Ε.4 或 Β.2；一年的期间见原 `άρθ. 119 παρ. 1`（SRC-086 p78）。
- ν. 5275/2026 第 38 条重述第 161(5)、(7) 条。普通 Μ.2 到期转 Μ.1 须核离境与长期居民收入，出生／学籍类可按本类别续期。第 45(18) 条明确，依 ν. 4251/2014 获发的十年卡申请续期及转长期居民，适用递件时的第 161 条。第 69 条规定自 2026-02-06 公布日起生效。[第 38 条，p40](https://api.et.gr/apiFEK/1/2026/17/pdf#page=40) · [第 45(18) 条，p46](https://api.et.gr/apiFEK/1/2026/17/pdf#page=46) · [第 69 条，p63](https://api.et.gr/apiFEK/1/2026/17/pdf#page=63)
- `ν. 5307/2026 άρθ. 179`（p93，印刷页 4217）重述 `άρθ. 144`：παρ. 1 申请前紧邻的 5 年合法且不间断居留；παρ. 2 άρθ. 143 παρ. 2 ε、στ 所列期间不计，学习或职业培训期间只按一半计；παρ. 3 单次短于 6 个连续月、5 年内合计不超过 10 个月的缺席计入 5 年。
- 国家印刷局存储可直接下载，每周核对可自动比对。

## SRC-088 希腊国籍法典 άρθ. 5

- `ν. 3838/2010 άρθ. 2`（p2）：άρθ. 5 παρ. 1 α 递交时已成年；δ 申请前连续 7 年合法居留；ε 申请时须持清单内的居留身份。`ν. 4674/2020 άρθ. 94`（p51）：3 年类别为欧盟成员国公民、与希腊人结婚并有子女者、对在希腊出生的希腊籍子女有亲权者、无国籍人。`ν. 4531/2018 άρθ. 31 παρ. 3`（p119）：持其他非临时居留许可的，连续 12 年合法居留。法典没有规定"连续"允许多少缺席。

## SRC-089 希腊内政部说明

- 编纂版（p8–p10）与上列 ΦΕΚ 一致，用于核对现行 άρθ. 5 全文。《归化的形式与实质条件》（p1–p2）：可接受的身份含"投资活动许可、房产所有人许可或投资者永久居留许可"；临时居留身份不能用于申请归化。ypes.gr 对脚本请求返回 403，每周核对需人工处理。清单（άρθ. 5 παρ. 1 ε αθ）只点名旧法（ν. 4251/2014）下的投资者许可，新法 Β.5 是否同样认可没有部长决定，见 PD-105。

## SRC-090 西班牙行政程序法 Ley 39/2015

SRC-090 BOE · Ley 39/2015 行政程序法 PDF。

- `policy-sources/2024-11-06-es-boe-ley39-2015.pdf` → <https://www.boe.es/buscar/pdf/2015/BOE-A-2015-10565-consolidado.pdf>

- `policy-sources/2024-11-06-es-boe-ley39-2015.pdf` → <https://www.boe.es/buscar/pdf/2015/BOE-A-2015-10565-consolidado.pdf>
- art. 30（p29–p30）：期间按日计时为工作日，周六、周日与法定节假日不计（30.2）；按月计的期间到起算日在届满月的同一日结束（30.4）；最后一天不是工作日的，顺延到下一个工作日（30.5）。节假日由国家与各自治区每年公布（30.7）。

## SRC-091 Irish Nationality and Citizenship Act 1956（编纂版）

- `policy-sources/2026-06-12-ie-ina-1956-revised-checked-2026-11-27.pdf` → <https://revisedacts.lawreform.ie/eli/1956/act/26/revised/en/pdf?annotations=true>（PDF 页首核对日滚动，正文以同版 HTML 检查。）
- LRC 编纂版（Revised Acts）是行政汇编，页首注明截至 2026-11-27 已收录全部已知生效的修改；irishstatutebook 目录显示 s15A 最后一次修改为 18/2023，s15B–15E 由 18/2023 插入，s16A 最后一次修改为 9/2026 s295(b)，此后没有新条目。`p<N>` 指 PDF 物理页序（物理页 = 页脚印刷页码 + 1）。
- `s15(1)(c)`（p19）：申请日前 1 年在国家（the State）连续居住，此前 8 年内累计居住 4 年；(a) 成年、(b) 品格、(d) 意愿、(e) 效忠声明不在试点范围。`s15A(1)(c)`（p20）：与爱尔兰公民结婚或缔结民事伴侣满 3 年并同住；`s15A(1)(e)–(f)`（p21）：申请日前 1 年在爱尔兰岛连续居住，此前 4 年内累计 2 年。`s15C`（p23）：计算 1 年连续居住时，不在境内累计不超过 70 天的期间算居住，部长认定例外情况（(5) 列六类）时可再加不超过 30 天；(2) 同样适用于 s15A；(5) "day" 不含不足一日。`s16A(1)`（p26）：无有效许可的居留、为学习给予的许可、仅凭 IPA 2015 s16(1) 留在境内的国际保护申请人，以及 (d) 项所列期间，均不计入。
- LRC 与 irishstatutebook 的 HTML 页面带"截至某日"的动态说明，每周核对可能报 changed，需人工核对正文。

## SRC-092 Courts and Civil Law (Miscellaneous Provisions) Act 2023 s8

- `policy-sources/2023-07-28-ie-si-389-2023-commencement.pdf` → <https://www.irishstatutebook.ie/eli/2023/si/389/made/en/pdf>
- s8 在 1956 年法插入 s15B–15E，s15C 即 70 天加 30 天的缺席规则；s15E(1)：生效前已提交未决的 s15、s15A 申请按修改后的条文处理。S.I. No. 389/2023 第 3 条（p2）：Part 2 自 2023-07-31 施行。

## SRC-093 International Protection Act 2026 s295

- `policy-sources/2026-06-10-ie-si-244-2026-ipa-commencement.pdf` → <https://www.irishstatutebook.ie/eli/2026/si/244/made/en/pdf>
- s295(b) 给 s16A(1) 加 (d) 项：Regulation (EU) 2024/1348 意义下的申请人、IPA 2026 Part 11 遣返决定对象、保护身份被撤销且已生效者、依 s236(1)(e) 获准留下者，这些期间不计入。没有改动年限。S.I. No. 244/2026 第 2 条（p2）：自 2026-06-12 施行（第 303 条 (f) 项除外）。

## SRC-094 Interpretation Act 2005（爱尔兰）

- `policy-sources/2005-10-17-ie-interpretation-act-2005.pdf` → <https://www.irishstatutebook.ie/eli/2005/act/23/enacted/en/pdf>
- `s18(h)`（p10）：期间从某日起算时含该日，截止于某日时也含该日。附表 Part 1：`"month"`（p14）指日历月；无限定的 `"year"`（p15）指 1 月 1 日起的 12 个月。s15 的"one year's … immediately before"有限定语，试点按滚动年读，与 ISD 示例一致。试点据此计算 Stamp 4 升级的"满 21／57 个月"。

## SRC-095 ISD 入籍指南与居住计算器

- Guide `70 Days Absence Rule`：递交日前 12 个月内在境外不超过 70 天，示例 2025-11-11 递交看 2024-11-11 至 2025-11-10；出境与回来当天不算缺席；另 30 天按个案由部长决定；超过 100 天"no discretion whatsoever"，不合格。`What is 'Reckonable Residency'`：1 年连续加此前 8 年内 4 年（1,460 天），"Leap years add an extra day"；许可到期形成的空档（"even short gaps"）不计。`70 Days Absence Rule` 节下的 `Time That Does Not Count` 只列 Stamp 2 或 2A、无有效许可的期间、等待保护决定的期间（与 s16A(1) 一致），试点据此把其他有效许可（如 Stamp 4 EUFam、4D）的居住计入。`Time that Counts Towards Citizenship` 与 `Permissions that do not count as reckonable residence`：Stamp 0、1（含 CSEP、ICT、研究员）、1G、3、4、5、6 与获批后的保护身份计入；Stamp 2、2A、无许可期间、等待保护决定的期间不计。`Reckonable Residence for Spouses/Civil Partners of Irish Citizens`：岛内连续 1 年、70/30 规则、5 年内共 3 年、婚姻同住 3 年。
- 计算器页 Guidelines：1825 或 1826 天，即递交前 365 天（含 2 月 29 日时 366 天）加此前 8 年内 1460 天（含 2 月 29 日的年份各加 1 天）。计算器本体：配偶路径"Your target is 1095 or 1096 days over 5 years"，并提示计算结果不构成决定。
- 计算器脚本 global-new.js 与法条、指南示例不同的实现细节（试点不照搬）：许可天数两端都计，许可覆盖递交日时把递交当天也算 1 天；连续年判定为 `numContinuousDays > 364`；闰日按每段许可覆盖的 2 月 29 日统计，不裁剪到窗口，表只到 2020-02-29；只排除 Stamp 2、2A。
- ISD 页面为 WordPress 动态页面，每周核对可能报 changed，需人工核对正文。

## SRC-096 ISD：各类 Stamp 与 Stamp 4 升级

- `Immigration permission/stamps`：Stamp 1、1H、1G、3、4、5 计入入籍，Stamp 2、2A 不计入；`Stamp 1G` 第 2 类（CSEP 持有人或 Hosting Agreement 研究员的配偶、事实伴侣）每年续期，"after 5 years on a Stamp 1G, you may apply for a Stamp 4"。`Stamp 4` 的示例写"2 years""5 years"，比升级页粗略，以升级页为准。
- `Information on Stamp 4 upgrades` → `Eligibility criteria`：自在境内开始受雇满 21 个月（(i) CSEP、(ii) Hosting Agreement 研究员、(iii) NCHD 医生的多地点 GEP）或满 57 个月（(iv) GEP、(v) ICT）可续为 Stamp 4；21 个月时 (iv)(v) 与 (i)–(iii) 不可互换；开始受雇日按 Revenue 的 Employment Detail Summary，先持其他许可后转 Stamp 1 的按该雇佣许可的有效期；升级后的 Stamp 4 每 2 年（i–iii）或每年（iv–v）续期。
- `Update to eligibility requirements for Stamp 4 upgrades`（2024-04-03）：GEP 改为满 57 个月，没有提到 ICT。升级页列有 (v) ICT，其页面元数据 `datePublished` 为 2025-07-22、`dateModified` 为 2026-02-25；发布日不能证明当时已列 ICT，存档文本只能确认到 2026-02-25。试点把 2024-04-03 与 2026-02-25 分别作为该规则对 GEP、ICT 可确定适用的最早日期（PD-116，任务 72，review72-1）。
- `Attention eligible spouses and partners of General Employment Permit and Intra-Corporate Transferee Irish Employment Permit holders`（2024-05-15，2026-11-23 抓取）：GEP、ICT 许可持有人经家庭团聚获批的配偶、伴侣改发 Stamp 1G（原为 Stamp 3），已持 Stamp 3 的自 2024-05-15 起按 1G 条件；`Summary of immigration conditions attached to a Stamp 1G permission`：每年续期，"After 5 years on a Stamp 1G, you may be eligible for a Stamp 4 permission"。通告没有说此前的 Stamp 3 时间是否计入这 5 年。
- `Frequently asked questions for joining family` 第 30 问 `When can I get a Stamp 4 permission?`（2026-11-23 抓取）：配偶、民事伴侣、事实伴侣或未成年子女"may apply for a Stamp 4 permission after you have spent 5 years or more in Ireland on a family reunification permission"，并"at your next online renewal date after becoming eligible"。试点据此只给满 5 年的时间节点，递交在其后的下一次网上续期；结合 2024-05-15 通告（这些配偶伴侣此前持 Stamp 3），试点把家庭团聚的 Stamp 3 与配偶伴侣类 1G 一起计入 5 年（PD-118，任务 72）。
- ISD 页面为 WordPress 动态页面，每周核对可能报 changed，需人工核对正文。

## SRC-097 ISD：Without condition as to time（Stamp 5）

- `policy-sources/2026-02-23-ie-isd-wcatt-application-form.pdf` → <https://www.irishimmigration.ie/wp-content/uploads/2026/02/Without-Conditions-as-to-Time-Stamp-5-editable-23-02-2026.pdf>
- 申请表（PDF 元数据修改日 2026-02-25，文件名注 23-02-2026）p1：适用于在境内合法居留满 8 年（96 个月）的非 EEA 国民；"Applications will not be accepted from persons outside the State"，也不受理当前没有居留许可者的申请。试点据此在满期那天按已录入出行在境外时，把最早递交日顺延到回国当天，并核对当天是否持有效许可（任务 72）。
- `Introduction`、`Eligibility`：合法居留满 8 年（96 个月）可申请 Stamp 5，只按护照印章或过期 IRP 卡计算；计入 Stamp 1、1H、1G、3、4、4D、4S，不计 Stamp 4 EuFam、0、2、2A、1A、ICT 的 Stamp 1、ICT 配偶或家属的 1G、口岸临时许可、已注销许可（页面注明清单仅为示例）。FAQ `What are the conditions attached to my Stamp 5 permission`：连续居住允许合理的缺席，"for Without Condition As To Time endorsement, does not exceed more than 4 months in a year"。
- ISD 页面为 WordPress 动态页面，每周核对可能报 changed，需人工核对正文。

## SRC-098 爱尔兰入籍修法草案（General Scheme 2026）

- `policy-sources/2026-09-21-ie-general-scheme-ina-amendment-bill-2026.pdf` → <https://assets.gov.ie/static/documents/cadca21c/General_Scheme_of_the_Irish_Nationality_and_Citizenship_Amendment_Bill_2026.pdf>
- Head 5（p7）拟把 s15(1)(c) 改为递交前 2 年连续居住、此前 10 年内累计 6 年；Head 6（p11）拟把 s15A 的婚姻年限改为 5 年、连续居住改为 2 年、此前 5 年内累计 3 年；Head 9（p18–p20）拟扩大 s16A 不计入的范围（含 temporary protection），其过渡条款（p20）只针对 s16A。草案没有修改 s15C，也没有为年限变化写过渡安排。
- 政府新闻稿（2026-09-09）："Increase the qualifying periods of reckonable residence from 5 to 8 years for most applicants"。Oireachtas 新闻稿（2026-11-19）：Joint Committee 当天开始立法前审查。2026-12-14 作为法案提交（SRC-826），结果页的第二栏自任务 257 起按法案计算，本文件只用于变更日志里 2026-09-21 的条目；与法案的差异见 SRC-826 一节。
- 任务 151 逐条核对的定位（PDF 页序 = 页脚印刷页码，封面为 p1）：Head 2(2)（p4）由部长令生效，可按条款分批；Head 5（p7–p8）：subhead 1(a) s15(1)(c) 改为"two year's continuous residence"加"during the ten years immediately preceding that period … six years"，1(c) 新增 s15(1)(f) 自足、(g) 未犯附表 1 所列罪行（"at any point before or after an application"）、(h) 爱尔兰语／英语／爱尔兰手语能力、(i) 公民知识（标准与核验方式均"as may be prescribed by the Minister"）、(j) 决定前继续居住并维持 (b)(f)(g)（p7）；subhead 3 新 s15(3)(a) 申请时及申请过程中收入不低于 s15F(1) 规定的最低收入，(b) 申请时及过程中不领取规定的社会福利或住房支持、递交前 2 年内也未领取，(c) 不欠 Revenue、社会保障部的债务或未缴法院罚款；新 s15(4) 2 年内累计不超过 6 个月的，部长可批准（p8）。Head 6（p11）：s15A(1)(c)(i)–(ii) 婚姻／民事伴侣年限 3 改 5，(e) 连续居住 one 改 two，(f) 改为"during the five years immediately preceding that period … three years"，新增 (i) 附表 1 罪行、(j) 语言、(k) 公民知识；没有给 s15A 加自足条件。Head 7（p13–p14）新 s15F：最低收入、福利与住房支持的清单都由部长另行规定。Head 8（p17）新 s16(1A) 语言与公民知识可按规定的情形豁免，(1B) 良好品格不得豁免。Head 9（p18–p19）：s16A(1) 新增 (e) IPA 2026 s237(8) 许可（临时保护）、(f) 2015 年法 s60(6) 许可、(g)–(j) EU Treaty Rights 相关期间（申请后未获居留的临时许可、复核后仍被认定无权入境或居住的临时许可、因欺诈或滥用被拒发或撤销许可、事后发现原本无权行使该权利）、(k) 部长规定的临时或有限期许可；subhead 2 在 s16A(3) 加入修法生效日，Explanatory Note（p20）说明这些修改不适用于生效前已递交的申请。附表 1（p22）列 7 类罪行（1956 年法 s29A；Immigration Act 1999 ss3、4、8；Immigration Act 2004 所列各条；IPA 2015 ss16、17、26；S.I. 548/2015 reg. 30；Withdrawal Agreement 条例 reg. 21；IPA 2026 所列各条）。草案没有修改 s15C，也没有为 Head 5、6 的年限变化写过渡安排。
- 2026-11-29 复核（任务 151）：重新下载的 PDF 与登记的 sha256 一致；当时 Oireachtas 开放数据 API 的 2026 年法案列表里还没有这部法案；gov.ie 发布页对命令行返回 403，未重新抓取。
- gov.ie 对连续请求会返回人机验证页（HTTP 405），每周核对可能报 fetch failed，需人工处理。

## SRC-100 Aufenthaltsgesetz（AufenthG）

- 单条官方汇编链接：[§ 2](https://www.gesetze-im-internet.de/aufenthg_2004/__2.html)、[§ 9](https://www.gesetze-im-internet.de/aufenthg_2004/__9.html)、[§ 9a](https://www.gesetze-im-internet.de/aufenthg_2004/__9a.html)、[§ 9b](https://www.gesetze-im-internet.de/aufenthg_2004/__9b.html)、[§ 18](https://www.gesetze-im-internet.de/aufenthg_2004/__18.html)、[§ 18c](https://www.gesetze-im-internet.de/aufenthg_2004/__18c.html)、[§ 18g](https://www.gesetze-im-internet.de/aufenthg_2004/__18g.html)、[§ 19c](https://www.gesetze-im-internet.de/aufenthg_2004/__19c.html)、[§ 21](https://www.gesetze-im-internet.de/aufenthg_2004/__21.html)、[§ 25](https://www.gesetze-im-internet.de/aufenthg_2004/__25.html)、[§ 26](https://www.gesetze-im-internet.de/aufenthg_2004/__26.html)、[§ 28](https://www.gesetze-im-internet.de/aufenthg_2004/__28.html)、[§ 35](https://www.gesetze-im-internet.de/aufenthg_2004/__35.html)、[§ 51](https://www.gesetze-im-internet.de/aufenthg_2004/__51.html)、[§ 104](https://www.gesetze-im-internet.de/aufenthg_2004/__104.html)。

- gesetze-im-internet 是联邦司法部与 juris 发布的现行汇编，页面自注非官方约束文本；有效力的是联邦法律公报（BGBl.）。最近几部修改法的公报原文已在 SRC-438 存档（入口页 VO.html 对脚本请求返回 403，原刊 PDF 可下载）。BGBl. 2026 I Nr. 318（联邦警察法现代化）第 5 条只改 § 71 Abs. 3a、§ 74a、§ 82 Abs. 4 的管辖与引用，不涉及本试点的时间规则。BGBl. 2026 I Nr. 221（防止滥用认领父子关系）第 1 条第 3 项把 § 51 Abs. 1 Nr. 8 改为 Nr. 8、Nr. 9，新增一项失效事由：外国人管理局撤回对认领父子关系的同意（§ 85d Abs. 2 Satz 1 与 BGB § 1598 Abs. 1 Satz 2），居留许可源于子女的德国国籍或子女的居留许可的，许可失效（原刊 p1–p2；第 12 条第 1 款公布次日生效，公布日 2026-07-28，即 2026-07-29 生效，p11）。这项事由与出境无关，引擎不单独建模，按"没有其他失效事由"的回答处理；第 3 条只改 StAG § 17 Abs. 2（父子关系撤销对国籍的影响），不涉及入籍年限。BGBl. 2026 I Nr. 111（GEAS 改造）第 2 条第 3 项在 § 9b Abs. 1 Satz 4 之后插入新的 Satz 5（原刊 p27），第 13 条第 2 款定于 2026-06-12 施行（p40），见下文 § 9b 一条与 PD-157；同法还改了 § 25、§ 26。
- 2026-12-29 在线核对（任务 292）：抬头改为 "zuletzt geändert durch Art. 14 G v. 22.12.2026 I Nr. 429"，条文还没有变。[BGBl. 2026 I Nr. 429](https://www.recht.bund.de/bgbl/1/2026/429/regelungstext.pdf?__blob=publicationFile)（情报机构法改革）第 14 条只替换 § 54 Abs. 1 Nr. 2a（危害国家安全的驱逐利益，列明两种情形：属于 § 129 StGB 的组织，或从事 §§ 98、99 StGB 的行为），第 24 条定 2026-12-31 生效。本站只问有没有 § 54 所列的驱逐利益，判断不变；快照等条文更新后再换，在那之前每周核对会报这一页有变化。
- 定位按条、款、句、项（如 `§ 9 Abs. 2 Satz 1 Nr. 1`），并链接到单条页面 `https://www.gesetze-im-internet.de/aufenthg_2004/__<条>.html`。
- `§ 9 Abs. 2 Satz 1`：Nr. 1 持 Aufenthaltserlaubnis 满 5 年，Nr. 3 养老保险缴费至少 60 个月。`§ 16b Abs. 4 Satz 2`（及 Abs. 7）：学习期间不适用 § 9；`§ 16a Abs. 1 Satz 3`：企业内职业培训期间不适用 § 9，此前持 § 18a、§ 18b 许可的除外；§ 16d、§ 16f、§ 20a 也有"§ 9 findet keine Anwendung"。`§ 9 Abs. 4`：Nr. 1 出境时持定居许可而失效的，此前持许可的时间最多计 4 年；Nr. 2 未导致失效的每次境外停留最多计 6 个月；Nr. 3 学习或职业培训期间折半。`§ 4 Abs. 1 Satz 3`：适用于 Aufenthaltserlaubnis 的规定也适用于欧盟蓝卡。`§ 6 Abs. 3 Satz 3`：国家签证期间计入。`§ 85`：合法性中断不超过 1 年的可不计（裁量）。
- `§ 18c Abs. 1`：持 §§ 18a、18b、18d、18g 许可满 3 年，缴费 36 个月（Satz 1 Nr. 1、3）；在德完成职业培训或学业的为 2 年、24 个月（Satz 2）。`§ 18c Abs. 2`：只给欧盟蓝卡持有人；按 § 18g 就业满 27 个月并在同一期间缴费（Satz 1）；有 B1 德语的为 21 个月（Satz 3）。§ 18c 没有引用 § 9 Abs. 4（见 PD-122）。
- `§ 26 Abs. 3`：持 § 25 Abs. 1 或 Abs. 2 Satz 1 许可满 5 年，此前庇护程序的时间计入（Satz 1 Nr. 1）；§ 9 Abs. 4 准用（Satz 2）；有 C1 德语的为 3 年（Satz 3 Nr. 1、3）。`§ 28 Abs. 2 Satz 1`：持家属许可满 3 年，家庭共同生活在德持续。
- `§ 9a Abs. 2 Satz 1 Nr. 1`：持居留许可在德居住满 5 年；`Abs. 3 Nr. 4`：持 § 16a、§ 16b 许可者不能申请；`Nr. 5`：临时目的的居留（"insbesondere"列出按就业条例有最长期限的 § 19c 就业、按 § 8 Abs. 2 不得延期的许可、随临时目的者的家属）不能申请，其期间也不计（§ 9b Abs. 1 Satz 2）。`§ 9b Abs. 1`：Satz 1 Nr. 1 Buchst. b 单次不超过 6 个连续月、合计不超过 10 个月的境外期间计入；Nr. 4 学习折半；Nr. 5 获国际保护的，从申请保护到获发许可的期间计入；Satz 3 其他未导致失效的出境不中断但不计入；Satz 4 其余情形出境中断；Satz 5（2026-06-12 起，BGBl. 2026 I Nr. 111 第 2 条第 3 项）在德获国际保护者（`§ 2 Abs. 13`：按资格指令享有国际保护，即难民或辅助保护，不含只按《基本法》第 16a 条获庇护）在其他成员国被发现、按当地适用的国内法、欧盟法或国际法在那里没有居留权的，出境也中断，这段时间不计入总时长；没有过渡条款（PD-157）。
- `§ 9 Abs. 1 Satz 1`、`§ 9a Abs. 1 Satz 1`：定居许可与欧盟长期居留是无期限的居留许可（卡上的日期只是证件有效期）。`§ 26 Abs. 4 Satz 1`：其余持第 5 节许可者"Im Übrigen"可获定居许可（裁量）。`§ 81 Abs. 4 Satz 1`：到期前申请续期或其他许可的，原许可在决定前视为继续有效。`§ 20 Abs. 2 Satz 4`：求职许可不得超出规定期限延长；`§ 20a Abs. 6`：持找工作用的机会卡（Such-Chancenkarte）期间不适用 § 9，后续机会卡不在此列。`§ 23 Abs. 2 Satz 3`：按接收承诺发居留许可或定居许可；`§ 24`（临时保护）、`§ 25 Abs. 4 Satz 1`（临时停留）均写明"vorübergehend"。`§ 9a Abs. 3 Nr. 1`：持第 5 节许可（§ 23 Abs. 2 除外）且未获国际保护者不能取得欧盟长期居留。`§ 51 Abs. 1`：Nr. 1 有效期届满即失效；Nr. 6 出于非临时原因出境即失效；Nr. 7 6 个月内（或外国人管理局定的更长期限）未返回即失效；多次入境或超过 90 天的签证不按 Nr. 6、7 失效。`Abs. 1a Satz 2`：§ 16b 学习许可、§ 18d 研究许可按指令 2016/801 在其他成员国完成部分学习或研究的，不按 Nr. 6、7 失效。`Abs. 2` 合法居留满 15 年的定居许可持有人、与德国人共同生活的配偶的例外；`Abs. 9 Satz 1` 欧盟长期居留：Nr. 3 离开欧盟连续 12 个月（之前持欧盟蓝卡的 24 个月），Nr. 4 离开德国 6 年；`Abs. 10 Satz 1` 欧盟蓝卡及其家属 12 个月。
- 离境期间换许可（任务 293，PD-757）：`§ 8 Abs. 1` 续期适用与签发相同的规定；`§ 81 Abs. 4 Satz 1` 把"dessen Verlängerung"与"die Erteilung eines anderen Aufenthaltstitels"分开写；`§ 71 Abs. 1`、`Abs. 2` 居留事务由外国人管理局主管，在境外只有护照与签证事务由使领馆办理。

## SRC-101 Staatsangehörigkeitsgesetz（StAG）

- 单条官方汇编链接：[§ 9](https://www.gesetze-im-internet.de/stag/__9.html)、[§ 10](https://www.gesetze-im-internet.de/stag/__10.html)、[§ 12a](https://www.gesetze-im-internet.de/stag/__12a.html)、[§ 12b](https://www.gesetze-im-internet.de/stag/__12b.html)、[§ 34](https://www.gesetze-im-internet.de/stag/__34.html)、[§ 35a](https://www.gesetze-im-internet.de/stag/__35a.html)、[§ 38](https://www.gesetze-im-internet.de/stag/__38.html)、[§ 40a](https://www.gesetze-im-internet.de/stag/__40a.html)。

- gesetze-im-internet 现行汇编，定位与链接方式同 SRC-100（单条页面 `https://www.gesetze-im-internet.de/stag/__<条>.html`）。
- `§ 10 Abs. 1 Satz 1`：合法惯常居住满 5 年；Nr. 2 入籍时须持无期限居留权、欧盟蓝卡或不属所列临时目的（§§ 16a、16b 等）的许可。`§ 10 Abs. 3`：(weggefallen)，即 3 年快速入籍已删除（见 SRC-104）。`§ 40a`：过渡规定只涉及 § 10 Abs. 1 Satz 1 Nr. 3（生计），与居住年限无关。
- `§ 9 Abs. 1 Satz 1`：德国人的配偶或登记伴侣，居住满 3 年、婚姻或伴侣关系满 2 年；Satz 2 婚姻满 3 年时可因公共利益缩短居住年限（裁量）。
- `§ 12b Abs. 1`：Satz 1 不超过 6 个月的出境不中断；Satz 2 在外国人管理局定的期限内返回的不中断；Satz 3 服兵役；Satz 5 境外合计超过所需年限的一半时惯常居住"通常"终止。`Abs. 2`：中断前的居住最多可折算 3 年（裁量）。`Abs. 3`：迟交续期申请造成的合法性中断不计。
- `§ 35a`：Nr. 1 入籍按 § 35 被不可撤销地撤回（unanfechtbar zurückgenommen），或 Nr. 2 国籍机关在入籍程序中认定申请人为本人或他人取得入籍而欺诈、胁迫、行贿，或故意就入籍的实质要件作出或使用不实或不完整陈述的，10 年内不得入籍；Satz 2 认定决定立即执行，异议和起诉没有停止效力。条文出处与起算点见 SRC-150。

## SRC-102 期间计算（BGB、VwVfG）

- `VwVfG § 31 Abs. 1`：行政程序的期限准用 BGB §§ 187–193。`BGB § 187 Abs. 1`：以事件为起点的，事件当天不计；`Abs. 2`：以某日开始为起点的，当天计入。`§ 188 Abs. 2`：按月、年计的期限在对应日届满；`Abs. 3`：最后一个月没有对应日的，在该月最后一天届满。`§ 191`：不必连续计算的期间，每月按 30 天、每年按 365 天。
- 居留年限算不算 VwVfG 意义上的"期限"、起点当天计不计，官方文本没有说（PD-120、PD-121）。

## SRC-103 Asylgesetz § 55

- `Abs. 1`：庇护程序中的居留只为办理庇护程序而准许，以 VO (EU) 2024/1348 第 10 条、第 68 条的停留权为准；它怎样终止见 § 67（SRC-438，BGBl. 2026 I Nr. 111 p18）。
- `Abs. 3`：取决于居留时长的权利，庇护程序中的居留只在获承认为庇护权人或获国际保护后才计入。§ 26 Abs. 3 Satz 1 Nr. 1 明文"abweichend von § 55 Absatz 3"计入此前的庇护程序。

## SRC-104 取消 3 年快速入籍

- `policy-sources/2026-11-23-de-bundesgesetzblatt-2025-256.pdf` → <https://www.recht.bund.de/bgbl/1/2025/256/regelungstext.pdf?__blob=publicationFile&v=3>
- BGBl. 2025 I Nr. 256 原文（<https://www.recht.bund.de/bgbl/1/2025/256/VO.html>）在第 19 阶段对脚本请求返回 403；任务 90 已补存上列原刊。此前调研时在浏览器中读了第 1 条（"§ 10 Absatz 3 wird gestrichen."）和第 6 条第 1 款（公布次日生效），公布日 2025-10-29，即 2025-10-30 生效。该法没有关于已递交申请的过渡条款（PD-129）。
- `policy-sources/2025-06-23-de-bt-drs-21-537-stag-entwurf.pdf` → <https://dserver.bundestag.de/btd/21/005/2100537.pdf>
- `policy-sources/2025-10-08-de-breg-bulletin-89-5-stag.pdf` → <https://www.bundesregierung.de/resource/blob/975954/2388128/f26afadd67ac33455496c4e532b4afcc/89-5-bmi-aenderung-staatsangehoerigeitsrecht-bt-data.pdf?download=1>
- BT-Drs. 21/537（PDF 12 页，`p<N>` 为物理页序）：p5 第 1 条只删除 § 10 Abs. 3；p6 立法理由回顾 StARModG 2024-06-27 施行前的规定；草案第 2 条（p5）与理由（p10）写"公布次日生效"。
- BMI 立法程序页：取消后一般须满 5 年；进度栏"Gesetz ist verkündet 29.10.2025"。bmi.bund.de 的 HTML 页面有 cookie 检查跳转，每周核对可能报 fetch failed 或 changed，需人工核对。
- Bulletin Nr. 89-5（PDF 3 页）p1：3 年路径"无替代地"取消。

## SRC-105 国籍法现代化法（StARModG）

- `policy-sources/2026-11-23-de-bundesgesetzblatt-2024-104.pdf` → <https://www.recht.bund.de/bgbl/1/2024/104/regelungstext.pdf?__blob=publicationFile>
- BGBl. 2024 I Nr. 104 原文（<https://www.recht.bund.de/bgbl/1/2024/104/VO.html>，更正见 BGBl. 2025 I Nr. 98）在第 19 阶段对脚本请求返回 403；任务 90 已补存上列原刊。施行日 2024-06-27 取自 SRC-106 封面与 SRC-104 BT-Drs. 21/537 p6。
- `policy-sources/2023-11-01-de-bt-drs-20-9044-starmodg-entwurf.pdf` → <https://dserver.bundestag.de/btd/20/090/2009044.pdf>
- BT-Drs. 20/9044（PDF 80 页）p40（Zu Nummer 10）：§ 12b Abs. 1 Satz 5 过半规则的理由——从使境外合计超过一半的那次中断之后重新起算；§ 12b Abs. 2 中断前居住的折算由 5 年降为 3 年，过半情形同样适用。§ 12b 的修改内容与现行汇编（SRC-101）一致，未与 BGBl. 正式文本逐字比对。

## SRC-106 BMI Anwendungshinweise zum StAG（AH-StAG 2025）

- `policy-sources/2025-05-01-de-bmi-anwendungshinweise-stag.pdf` → <https://www.bmi.bund.de/SharedDocs/downloads/DE/veroeffentlichungen/themen/verfassung/staatsangehoerigkeit/2505_anwendungshinweise-staatsangehoerigkeit.pdf?__blob=publicationFile&v=6>
- PDF 146 页，`p<N>` 为物理页序；定位用小节号加边码（Rdn.）。封面（p1）：StARModG 于 2024-06-27 施行。发布早于 § 10 Abs. 3 删除，涉及 3 年路径的段落已过时。
- `Nr. 10.1.0 Rdn. 1`（p44）：入籍前 5 年原则上不间断，入籍时也须有合法惯常居住。`Nr. 4 Rdn. 6–7`（p11–p12）：可计入的合法居留身份；Duldung 不计。`Nr. 9.1 Rdn. 4–6`（p42）：分居时年限相应延长；中断后旧居住最多折算所需年限的三分之二（即 2 年）；入籍时婚姻须满 2 年。`Nr. 12b.1.1 Rdn. 18`（p97）：各次不超过 6 个月的出境不相加。`Nr. 12b.1.2 Rdn. 19`（p97）：超过 6 个月、但在外国人管理局定的期限内返回的，惯常居住继续；`Nr. 12b.1.3 Rdn. 20–21`（p97–p98）：在原籍国服法定兵役、退伍后 3 个月内返回的同样继续，自愿服役和延长服役不算。`Nr. 12b.1.5 Rdn. 23`（p98）：过半规则回溯累加，超过后从最近一次重新建立惯常居住起算。`Nr. 12b.2.1 Rdn. 24`（p98）：中断前居住的折算属裁量，最多 3 年。`Nr. 12b.3.1`（p99）：迟交续期须最终获发许可才可忽略中断。

## SRC-107 BMI Anwendungshinweise zum Fachkräfteeinwanderungsgesetz

- `policy-sources/2024-05-28-de-bmi-anwendungshinweise-feg.pdf` → <https://www.bmi.bund.de/SharedDocs/downloads/DE/veroeffentlichungen/themen/migration/anwendungshinweise-fachkraefteeinwanderungsgesetz.pdf?__blob=publicationFile&v=5>
- PDF 277 页，`p<N>` 为物理页序；法律状态为 2024-06-01 起。`Nr. 18.2.5.1`（pp101–102，任务 275）：45 岁以上首次申请 §§ 18a/b 许可的，年薪略低或年龄略超时可以酌情放行，不必另有公共利益；低于年薪门槛 5% 以上或超龄两年以上，通常不再算“geringfügig”。`Nr. 18c.1.1.5`（p116）起于该页，印刷页编号也是 116。`Nr. 18c.2.1.1`（p117）：欧盟蓝卡就业 27 个月（B1 为 21 个月），旧法蓝卡与此前的国家签证期间计入。`Nr. 18c.2.1.2`（p117 起，p118 续）说明 § 18g 薪资门槛。`Nr. 18c.2.1.3`（p118）说明缴费看效果，允许补缴。`Nr. 20a.5.7`（p200–p201）：找工作用的机会卡可以再次签发，连续签发的几张较短的卡合并看待。`Nr. 20a.6.1–20a.6.2`（p201）：§ 20a Abs. 6 只排除找工作用的机会卡（Such-Chancenkarte）转定居许可，后续机会卡（Abs. 5 Satz 2）不排除；两种机会卡的期间都计入定居许可的年限。`Nr. 18g.V.2`（p153，任务 293）：§ 51 Abs. 1 Nr. 7 对欧盟蓝卡持有人及其家属按 12 个月适用；看的是一次不中断的离境（"ununterbrochene Abwesenheit"），几次离境不加在一起；12 个月也适用于按 § 18c Abs. 2 取得定居许可的人，§ 51 Abs. 10 没有列这一类（PD-758）。

## SRC-108 AVwV zum Aufenthaltsgesetz（2009）

- `policy-sources/2009-10-26-de-avwv-aufenthg.pdf` → <https://www.verwaltungsvorschriften-im-internet.de/pdf/BMI-MI3-20091026-SF-A001.pdf>
- PDF 390 页，`p<N>` 为物理页序。2009 年的行政规则，条文编号按当时版本（如"§ 6 Absatz 4 Satz 3"即现行 § 6 Abs. 3 Satz 3），只作解释口径参考。
- `Nr. 9.2.1.1`（p66）：国家签证期间计入 5 年。`Nr. 9.4.1`（p69）：旧定居折算（§ 9 Abs. 4 Nr. 1）适用于定居许可的所有签发，不论依 § 9 还是别的条文。`Nr. 9.4.1.3`（p69）：旧定居折算先从离境前各段持许可的时间（“Zeiten”）里减去导致失效的境外时间，再按 4 年封顶（例：10 年减 3 年得 7 年，计 4 年）。`Nr. 9.4.2`（p69–p70）：境外期间只在持许可时可折算，最多 6 个月。`Nr. 9a.1.2`（p71）：欧盟长期居留在法律后果上与定居许可同等对待（§ 9a Abs. 1 Satz 3，PD-760）。`Nr. 9a.2.1.1.1`（p71）：欧盟长期居留的条件以申请时为准。`Nr. 9b.1.2.1–9b.1.2.2`（p74）：§ 9b Abs. 1 Satz 1 Nr. 2 把旧定居折算用于欧盟长期居留，离境时持欧盟长期居留的也算；只计在德国居住的时间，最多 4 年。`Nr. 25.1.7`、`Nr. 25.2.3`（p134）：认定为庇护权人或难民以后，到决定签发许可为止，居留视为准许。`Nr. 26.3.3`（p150）：§ 26 Abs. 3 的年限要求持有许可，不能归责于本人的短暂中断不影响，但本身不计入。`Nr. 26.4.8`（p151）：§ 26 Abs. 4 计入的庇护程序时间不受中断影响，以前没有获准的庇护程序不计。`Nr. 28.2.3`（p165）：3 年从首次获发与德国人团聚的许可起算。`Nr. 51.1.5.1`（p235）：Nr. 6 只在客观上确定不是暂时离开时失效，例如退掉了住所和工作。`Nr. 51.1.6.6`（p236）：Nr. 7 的失效在期满时发生，不在出境当天；`Nr. 51.1.6.7`（p236）：较长的返回期限只能在许可还存在时定，离境以后也可以定，不得超过许可有效期。`Nr. 51.4.3`（p237）：给有期限许可的持有人定较长返回期限时，可以一并提前续期，两者是两件事。`Nr. 71.1.4.1`（p321）：许可按 § 51 Abs. 1 Nr. 6、7 失效的，外国人管理局原则上不再主管，再入境按 § 71 Abs. 2 办理。`Nr. 85.3`（p339–p340）：中断期间本身不计入。

## SRC-109 BAMF 页面

- 《In Deutschland niederlassen》与《Die Blaue Karte EU》2026-12-13 刷新快照，记录 BAMF 全站弹窗内容更换。

- 《In Deutschland niederlassen》：定居许可一般须不间断持居留许可 5 年；难民含此前庇护程序 5 年。《Einbürgerung》：一般须在德惯常居住 5 年。该页的考试评分进度（"Tests bis Prüfungsdatum"，2026-11-22 快照为 10.09.2026，2026-11-29 为 18.09.2026）每周更新，任务 150 起该快照标为 dynamic，不再联网逐周比较；规则与参数未引用这一句，5 年要件另以 SRC-101 StAG § 10 Abs. 1 为据。《Die Blaue Karte EU》（标注 18.11.2023）：27 个月，B1 为 21 个月。

## SRC-110 出入国管理及び難民認定法（入管法）

- 快照为 e-Gov 法令 API v2 返回的 XML，按条、項、号定位；内容与法令页面相同。SRC-110～112 的 API 地址按法令 ID 取现行版（2026-11-22 核对，与标题所列 revision 的输出逐字节相同），法令修订后每周核对会报 changed。
- `第22条第2項`：永住许可须素行善良、有独立生计且其永住合于日本国利益；法律本身没有年数，年数都来自指南（SRC-113、SRC-114）。日本人、永住者、特別永住者的配偶者或子免除第1、2号。`第22条第4項`：许可自交付在留卡时生效。
- `第22条の2`：因出生等未经上陆手续在日本在留的外国人，第2項须自出生等之日起 30 日以内申请取得在留资格，第4項把永住者资格的取得准用第22条。
- `第26条第3項`：再入国许可的有效期自生效日起不超过 5 年；`第26条第5項`：在外延长每次不超过 1 年，且自生效日起不超过 6 年。
- `第26条の2第2項`：みなし再入国许可的有效期为出国日起 1 年，在留期限早于此的到在留期限为止；`第3項`：不能延长。特別永住者为 2 年（入管特例法第23条第2項，SRC-442）。
- 令和6年法律第60号（2027-04-01 施行）改写第22条第2項措辞并新增永住取消事由，令和8年法律第32号只改第26条第1項的引用条号；新版条文见 SRC-441。
- 2026-12-21 刷新（任务 248）为 `2026-12-18-jp-egov-nyukanho-current.xml`（1,165,962 字节）：现行版换成令和8年法律第98号（法人等の実質的支配者に係る情報の把握等に関する法律の施行に伴う関係法律の整備等に関する法律，2026-12-18 公布、施行）之后的版本。变的只是修订元数据，另在末尾收录该法附則第1条（施行期日）、第3条（政令への委任）；本则条文（含第22条、第26条、第26条の2）逐字未变。此前版本：`2026-10-01-jp-egov-nyukanho-current.xml`（revision 326CO0000000319_20261001_508AC0000000032，sha256 `2991b8708d37e94ea579352dcc61c30619bc272a3b2790916cfb942331379d98`）。

## SRC-111 国籍法

- 快照为 e-Gov 法令 API v2 返回的 XML。
- `第5条第1項第1号`：引き続き五年以上日本に住所を有すること；`第2号`：十八歳以上で本国法によつて行為能力を有すること。
- `第7条`（日本国民の配偶者，免除第5条第1項第1、2号）：前段为连续 3 年以上在日本有住所或居所、且现在日本有住所；后段为婚姻之日起满 3 年、且连续 1 年以上在日本有住所。
- `第10条第2項`：帰化自官报告示之日生效。e-Gov 修订历史显示国籍法没有未施行修订。

- 第5条第1項第3–6号与第2項、第6–9条、第18条：完整版的品格、生计、失籍、宪法遵守、简易及特别功劳归化与申报。

## SRC-112 民法与年龄计算

- 民法 `第140条`：以日、周、月、年定期间的，初日不算入（午前零时起算的除外）；`第143条`：按历计算，在最后一年与起算日对应之日的前一日满了，没有对应日的以该月末日满了；`第138条`：法令另有规定的从其规定。入管法与永住指南没有自己的计日规则。
- 年齢計算ニ関スル法律：年龄自出生日起算，准用民法第143条，即 18 岁生日当天起满 18 岁。
- 入管厅、法务局审查"引き続き N 年"时取周年当日还是次日没有公开（PD-130）。
- 行政機関の休日に関する法律 `第1条第1項`：行政机关的休日为周六、周日，祝日法规定的休日，以及 12 月 29 日至翌年 1 月 3 日；`第2条`：向国家行政厅的申请等的期限由法律规定的期间确定、而落在行政机关休日的，以休日的次日为期限（法律另有规定的除外）。入管法第22条の2第2項的 30 日适用此条（PD-130）。
- 国民の祝日に関する法律 `第2条` 列出祝日，春分日、秋分日不在法律中固定；`第3条第2項` 祝日落在周日时其后最近的非祝日为休日，`第3条第3項` 前后两天都是祝日的日子为休日。
- 国立天文台暦要項「国民の祝日」按上述规则列出各年的祝日与休日（2023 年另有 1-2；2024 年 2-12、5-6、8-12、9-23、11-4；2025 年 2-24、5-6、11-24；2026 年 5-6、9-22；2027 年 3-22），2019–2021 年的页面已按特别法改订（2019 年即位之日 5-1、即位礼正殿之仪 10-22 及因此成为休日的 4-30、5-2；2020、2021 年奥运会改动的海の日、スポーツの日、山の日及 2021-08-09 振替休日），试点据此收录 2019–2027 年；暦要項每年 2 月发表次年。之后的年份按祝日法第2、3条推算（按上列规则推算 2022–2027 年与暦要項完全一致），春分日、秋分日取 FAQ 表1 的计算预测，页面注明只供参考、以前一年 2 月官报为准；2018 年及以前未收录（PD-130）。页面为 Shift_JIS 编码，按原始字节比较。

## SRC-113 永住許可に関するガイドライン（2026-02-24 改订）

- 页面没有锚点，按指南条目号定位。
- `1(3)ア`：原则连续在留 10 年以上，其中以就労資格（不含技能実習、特定技能1号）或居住資格连续在留 5 年以上。
- `2(1)`：日本人、永住者、特別永住者的配偶者，实体婚姻生活 3 年以上且连续在留 1 年以上；其实子等连续在留 1 年以上。`2(2)`：定住者 5 年。`2(3)`：难民或补完的保护对象者在认定后连续在日本在留满 5 年。`2(6)`：高度人才 70 点维持 3 年；`2(7)`：80 点维持 1 年；`2(8)`：特別高度人材 1 年。`注1`：2027-03-31 前在留期间"3年"视同最长。
- 该版没有出境天数的标准（PD-132）。

## SRC-114 永住許可に関するガイドライン（2026-10-01 改定）及适用说明

- HTML 锚点：`#midashi02` 第2、`#midashi03` 第3、`#midashi06` 第6；PDF 的 `p<N>` 指物理页。
- `第2の5(6)`（PDF p7）：原则连续在留 10 年以上，其中以就労資格或居住資格连续 5 年以上；申请时起过去 10 年内，无合理理由单次出国半年以上不在、或通算 2 年 6 个月以上不在的，原则上消极评价。`注2`（PDF p5）：就労資格不含技能実習、育成就労、特定技能1号、企業内転勤与部分特定活動；哪些特定活動算就労资格见 `第5の2`（PDF p12）。
- `第3の1`（PDF p9）：配偶者实体婚姻生活 5 年以上且连续在留 3 年以上；实子等连续在留 3 年以上。`第3の2`：定住者 5 年。`第3の3`（PDF p9）：难民或补完的保护对象者在认定后连续在日本在留满 5 年。`第3の6`、`第3の7`、`第3の8`：高度人才 70 点 3 年、80 点 1 年、特別高度人材 1 年。
- `第5の1`（PDF p12，锚点 `#midashi05`）：特定活動中"特例的、かつ、一時的"的在留不计入"10 年"，例子有继续就职活动、就职内定者、本邦大学毕业后起业活动的留学生、难民认定等手续中、因本国情势不安获准在留者；没有说这些期间前后的在留能否接续（PD-134）。2026-02-24 版没有这一条。
- `第6`（PDF p13）：本次改定适用于令和9年（2027 年）4 月 1 日以后的申请。2026-04-01 至 2026-09-30 递交的收入及公共负担两项，以 2026-10-01 仍在审为新版适用条件（同条、SRC-115 第69号）。
- 适用说明（【お知らせ】）：2026-03-31 前申请的适用 2026-02-24 版；2026-04-01 至 2027-03-31 申请的仍适用 2026-02-24 版（收入部分另按新版第2の4(2)、第2の5(7)）；2027-04-01 起申请的适用新版。
- `第2の3–5`（PDF p3–9）：品格、生计、国益、最长在留期间三年过渡（p7 注4）、日语与规则、就学。第3注5（PDF p10）列特别许可的捷径排除，第4（PDF p11）列贡献类别。
- `policy-sources/2026-10-01-jp-isa-pr-guideline-r8-10-01.pdf` → <https://www.moj.go.jp/isa/content/001471577.pdf>

## SRC-115 永住指南公众意见答复

- 别纸 PDF 8 页，`p<N>` 指物理页。`第69号` 意见及全部答复在第 7 页最末行「収入の考慮要素の適用時期について」，第 8 页从第 70 号开始。`第48号`（p5）：缺席标准限于"没有合理理由的情形"，具体内容按个案判断，没有列举。`第63号`（p7）：配偶者特例延长为婚姻 5 年、在留 3 年。
- `policy-sources/2026-10-01-jp-egov-pcm-pr-guideline-annex.pdf` → <https://public-comment.e-gov.go.jp/pcm/download?seqNo=0000321729>

## SRC-116 再入国許可与连续在留

- 再入国許可页：未取得再入国许可（含みなし）出国的，原有在留資格与在留期间消灭；持再入国许可返回的，视为原在留資格与在留期间继续；普通再入国许可在现有在留期间内最长 5 年（特別永住者 6 年）。
- みなし再入国許可页：有效期为出国日起 1 年，在留期限早于此的到在留期限为止；特別永住者 2 年；在留资格取消手续中等五类人不适用。
- 继续在留通知（1 页）：因新冠未能在再入国许可或みなし再入国许可有效期内再入国、"一度在留が途切れた"的，有效期满日在 2020-01-01 至 2023-04-30 之间并持截至 2023-04-30（含当日）申请的签证在其有效期内入境的，在永住指南的连续在留检查中视为继续在留；操作边界见 SRC-805。
- 「永住者の在留資格について」p5「永住許可が失われる場合」：持再入国许可出国、未在许可期限内返回；持みなし再入国许可出国、出国后 1 年内未返回。2018 年资料，与现行第26条、第26条の2 一致。
- 同一份「出入国審査・在留審査Q&A」中，身元保証人的含义和责任见 [Q53](https://www.moj.go.jp/isa/immigration/faq/kanri_qa.html#q54)，临时离境、普通许可及みなし再入国的问答从 [Q57](https://www.moj.go.jp/isa/immigration/faq/kanri_qa.html#q58) 延续至 Q61。
- 普通再入国许可按现有在留期间确定有效期。若在留期限先到，原许可最长只能给到该日。[Q58](https://www.moj.go.jp/isa/immigration/faq/kanri_qa.html#q59)、[Q60](https://www.moj.go.jp/isa/immigration/faq/kanri_qa.html#q61)
- 出入国審査・在留審査Q&A 锚点 `#q62`（页面锚点比题号大 1，Q61 在 `#q62`）：在留期间更新（或在留资格变更）申请中，也可以持再入国许可或みなし再入国许可出国；みなし再入国的，须在原在留期间届满日起 2 个月经过之日与出国日起 1 年两者中较早者之前再入国，再入国后在 2 个月内领取结果。与入管法第20条第6項（申请中可在留至处分或届满后 2 个月）、第26条第4項（再入国许可可延至该期间）一致（PD-136）。
- `policy-sources/2022-10-07-jp-isa-pr-continuity-covid-notice.pdf` → <https://www.moj.go.jp/isa/content/930006016.pdf>
- `policy-sources/2018-09-14-jp-moj-pr-status-overview.pdf` → <https://www.moj.go.jp/isa/content/930003741.pdf>
- 出入国審査・在留審査Q&A 2026-12-29 刷新（任务 292）为 `2026-12-29-jp-isa-immigration-qa.html`（118,178 字节，SRC-706 同一文件）：只在 Q85 后加了一份给外国人的银行账户传单链接。此前版本：`2026-12-11-jp-isa-immigration-qa.html`（sha256 `cba67c06f53a7733a8a950925f7550fc7de73b4132e4527563e9aa719b194cb7`），该版 2026-12-11 刷新（任务 216，118,020 字节）：新增 Q85（在留期間更新或在留資格変更申请中、超过在留期限后银行账户交易可能受限，须向金融机构申报）；Q10 加"（e-Gov法令検索が開きます。）"，"WORD" 改 "Word"。所引 Q53、Q57–Q61（锚点 `#q62`）未变。此前版本：`2026-11-23-jp-isa-immigration-qa.html`（sha256 `d6691467c7467fe4c477dcec15e38fbd74706011a2f95c92120436c6030b9810`）。

## SRC-117 国籍Q&A 与帰化リーフレット

- Q&A 锚点 `#a09`（Q9 帰化の条件）：住所条件为申请时为止连续 5 年以上，住所须合法、持正当在留资格；能力条件 18 岁；末段要求"10年以上在留していることなど、日本社会に融和していること"。同段先说明第6–8条对日本人配偶者等放宽条件，但没有说 10 年是否同样适用（PD-137）。
- Q&A 锚点 `#a10`（Q10 帰化の手続）：本人（15 岁未满由法定代理人）须亲自到申请地的法务局递交书面申请。
- リーフレット p1 同样要求本人亲自到法务局递交；p2 同样写"１０年以上在留していることなど"。
- `policy-sources/2026-11-22-jp-moj-kika-leaflet.pdf` → <https://www.moj.go.jp/content/001459013.pdf>

## SRC-118 帰化审查运用的变更

- 法务大臣记者会见（2026-03-27）：自本年 4 月 1 日起，帰化审查的"日本社会に融和していること"要件原则上要求在留 10 年以上，以满足国籍法 5 年住所条件为前提。
- 参議院答弁書（2026-07-28）"一及び二について"：维持国籍法第5条第1項第1号的 5 年条件，运用上原则要求在留 10 年以上；"三について"：判断基准与调查事项不予公开。
- 参議院法務委員会（2026-04-14）政府参考人（法務省民事局長）发言 No.120：本年 4 月 1 日起帰化审查一般运用的变更点。
- 三份文件都只说"帰化の審査において"，没有区分第5条与第6–8条的简易帰化（PD-137）。
- `policy-sources/2026-04-14-jp-ndl-sangiin-homu-speech120.json` → <https://kokkai.ndl.go.jp/api/speech?issueID=122115206X00420260414&speechNumber=120&recordPacking=json>

## SRC-119 永住許可申請 手续页

- 按栏目名与锚点定位（`#midashi04` 为申請期間）。`手続根拠`：入管法第22条、第22条の2；永住申请是"在留資格の変更"（在日本的外国人申请变更为永住者）。`申請期間`：变更的在留期间届满日之前，申请中在留期间届满的须另行申请更新；因出生等取得的，事由发生后 30 日以内。`申請提出者`：申请人本人（日本での滞在を希望している外国人本人），或法定代理人、经批准的取次者；18 岁以上本人须自行申请（取次者除外）。页面没有直接写取次者代为申请时本人须在日本，只在在留期间更新处写明须在日本（PD-130）。
- `申請先・受付時間・相談窓口`（锚点 `#midashi09`）：受付時間为平日 9–12 时、13–16 时。
- 网上申请对象范围（PDF p1）：可网上申请的种别为在留资格认定证明书、在留资格变更、在留期间更新、在留资格取得等七种，永住许可申请不在其中；可网上申请的在留资格清单也没有"永住者"。永住申请与出生后取得永住者资格只能到窗口递交（PD-130）。
- `policy-sources/2026-01-05-jp-isa-online-scope.pdf` → <https://www.moj.go.jp/isa/content/001351658.pdf>

## SRC-120 Lei Orgânica n.º 1/2026（现行国籍法）

- 任务 92：附件 art. 3（p9）为婚姻及事实伴侣声明路径；art. 6（pp9–11／修改条文 pp2–4）列入籍实体条件、无国籍免程序费、犯罪证明及可反驳推定；art. 9–10（p12）为实际联系、公职与军役、异议例外及期限。第 11 款证明主体按同日勘误（p1）。

- `policy-sources/2026-05-18-pt-lo-1-2026-dr95.pdf` → <https://files.diariodarepublica.pt/1s/2026/05/09500/0000200020.pdf>
- `policy-sources/2026-05-18-pt-dr-retificacao-17-2026.pdf` → <https://files.diariodarepublica.pt/1s/2026/05/09500/0002100021.pdf>
- 官方公报 PDF（DRE 详情页由前端渲染，curl 只得空壳，地址取自详情页的"Descarregar PDF"）。`p<N>` 指 PDF 物理页序，与页脚"N/19"一致；附件为 Lei 37/81 的全文重新公布。
- LO 第 2 条修改的 `art. 6 n.º 1 b)`（p2）：葡语国家国民与欧盟成员国公民居住满 7 年，其他国家国民 10 年，判断时点为"no momento do pedido"；`n.º 3`（p3）：无国籍人 4 年。`art. 15 n.º 3`（p5）：合法居留期间"seguidos ou interpolados"可以相加，须落在 6、9、12 年的区间内（依次为无国籍人、葡语国家与欧盟公民、其他国家国民）；`n.º 4`（p6）"[Revogado.]"。附件重新公布的 `art. 15 n.º 1`（p14）：持外国人法规定的任何证件、签证或许可在葡萄牙的人为合法居留。
- LO 第 5 条（p7）废止 `art. 15 n.º 4`（自申请临时居留许可之日起算）；第 7 条 n.º 2（p7）：施行时仍在审理的行政程序适用修改前的文本；第 8 条（p7）：公布次日施行，即 2026-05-19。第 4 条（p7）要求 90 天内修改国籍条例。
- 更正声明只改 art. 6 n.º 11 的刑期表述，与时间规则无关。DRE 修改记录页把 LO 1/2026 注为"com efeitos a partir de 18 de maio"，与第 8 条不一致，以公报原文为准（PD-143）。

## SRC-121 Lei Orgânica n.º 1/2024（旧国籍法文本）

- 任务 92：附件 art. 3（p7）、art. 6（pp7–9）、arts. 9–10（p10）、art. 13（p12）为旧制关系、成年或 emancipação、葡语、刑事、安全、异议及程序中止条件。art. 13(1)：判刑单独或合计超过 1 年的，程序自判决确定之日起中止 5 年；(2) 限制措施适用期间中止（PD-703）。

- `policy-sources/2024-03-05-pt-lo-1-2024-dr46.pdf` → <https://files.diariodarepublica.pt/1s/2024/03/04600/0000200019.pdf>
- 第 9 条（p5）：公布次月首日施行，即 2024-04-01。附件重新公布的 `art. 6 n.º 1 b)`（p8）：居住满 5 年；`art. 15 n.º 1`（p12）：合法居留指持外国人法规定的证件、签证或许可在葡萄牙的人；`art. 15 n.º 3`（p13）：15 年区间；`n.º 4`（p13）：自申请临时居留许可之日起算，以获批为前提。第 6 条（p4–p5）只涉及塞法迪后裔的在审申请；2024-04-01 前递交的普通入籍申请适用更早的文本，试点没有建模（PD-143）。

## SRC-122 宪法法院 Acórdão 1133/2025

- 判决 `III - Decisão` d 项宣告草案第 7 条第 3、4 款（按递交日旧法审查并定为解释性规定）违宪，最终法律删去了这两款。理由 `D.5`（第五个问题）认定废止旧 art. 15 n.º 4 合宪："com a obtenção do título de residência, inicia-se a contagem do prazo"；同节记述 2024 年前自批准临时居留许可之日起算。判决理由不是法条，起算锚点见 PD-140。

## SRC-123 Lei n.º 23/2007（外国人法）

- 任务 141：Lei 61/2025 art. 2 修订的 art. 101（PDF p5）：n.º 1 a)–b) 住房与不靠社会救助（sem recurso a apoios sociais）的生计；n.º 3 获准团聚后的家属须参加葡语与宪法原则价值培训、未成年人入读义务教育，具体由 decreto regulamentar 规定；n.º 4 除非原因不可归责于家属，家庭团聚许可续期须证明符合前几款的条件与措施（含不计社会救助）以及对葡语和宪法原则价值的认识；n.º 5 可经主管移民事务的政府成员以人道理由豁免融入措施。同法 art. 8（p9）：art. 2、3 适用于其施行后开始的行政程序；art. 9（p9）：公布次日（2025-10-23）施行。Lei 62/2026 未改 art. 101。
- ARI 境外家属由担保人提出入境及居留申请，见 Lei 18/2022 附件 art. 103(1)、(3)（p81）。境内申请适用 Lei 61/2025 art. 2 修订的 art. 103(2)（p5），担保人的许可有效性及 ARI 等待期豁免见同法修订的 art. 98(1)、(3)(c)（p4）。
- 任务 293：art. 201（p130）：在 art. 78 n.º 1 的期限以后提出的临时居留许可续期申请，是行政违规，处 75 至 300 欧元罚款；没有写不受理。已存档的后续修法（Lei 53/2023、56/2023、9/2025、61/2025、62/2026）没有改这一条（PD-149）。
- 任务 273：art. 122 n.º 1 p)（p93）：完成高等教育或研究后，找工作或创业的期间最长一年（período máximo de um ano）；Lei 61/2025（p6–p7）与 Lei 62/2026（p10）未改这一项。续期条件见 SRC-471。
- 任务 92：Lei 18/2022 附件 arts. 77–82（pp66–68）、90-A（p72）、121-I、125–131（pp100–104）分别用于授予、续期、永久居留、ARI、蓝卡与 ERLD。ERLD 因缺席丧失后的恢复条件与决定期限见 art. 131(4)–(5)（p103）。投资选五项与历史过渡查 Lei 56/2023 arts. 42–44、55，蓝卡与通用拒绝的中间修订查 SRC-491。ARI 家庭团聚的资格及等待期例外见 Lei 61/2025 art. 2 对 arts. 98(1)、98(3)(c)、99、103(2) 的修订（pp4–6）。Lei 62/2026 arts. 2、4 为后续修订。

- `policy-sources/2022-08-25-pt-lei-18-2022-dr164.pdf` → <https://files.diariodarepublica.pt/1s/2022/08/16400/0000200137.pdf>
- `policy-sources/2023-10-06-pt-lei-56-2023-dr194.pdf` → <https://files.diariodarepublica.pt/1s/2023/10/19400/0000200050.pdf>
- `policy-sources/2025-02-13-pt-lei-9-2025-dr31.pdf` → <https://files.diariodarepublica.pt/1s/2025/02/03100/0000600014.pdf>
- `policy-sources/2025-10-22-pt-lei-61-2025-dr204.pdf` → <https://files.diariodarepublica.pt/1s/2025/10/20400/0000900017.pdf>
- `policy-sources/2026-09-10-pt-lei-62-2026-dr176.pdf` → <https://files.diariodarepublica.pt/1s/2026/09/17600/0006000111.pdf>
- 不另注明时，定位指 Lei 18/2022 PDF 的物理页序（p1 印"Pág. 2"），条号为附件重新公布的 Lei 23/2007。`art. 4 n.º 2 a)`（p31）：本法不适用于欧盟、欧洲经济区成员国及与欧盟有人员自由流动协定国家的国民（条文不点名瑞士，试点按此类国家处理）。`art. 3 n.º 1 v)`（p29）：合法居民指持有效期 1 年以上居留证件的外国人。`art. 3 n.º 1 d)`（p27）：投资活动须维持至少 5 年。`art. 74 n.º 1`（p65）：居留许可只分临时与永久两类；`art. 75 n.º 1`（p65）：临时居留首次 2 年、续期 3 年；`art. 76 n.º 1`（p65）：永久居留没有期限，证件定期换发。`art. 78 n.º 1`（p66）：续期最迟在到期前 30 天申请。`art. 80 n.º 1 a)`（p67）：持临时居留许可满 5 年可取得永久居留。`art. 85 n.º 2`（p69）：无正当理由出境，临时居留在许可有效期内连续 6 个月或累计 8 个月、永久居留连续 24 个月或 3 年内累计 30 个月的，许可"pode"被注销；n.º 4 在境外从事职业等活动的不注销。`art. 90-A n.º 2`（p72）：黄金签证每次续期 2 年。`art. 125 n.º 2`（p100–p101）：持学习、无薪实习、志愿许可者，临时保护、季节工、派遣与外交身份者不能取得欧盟长期居民身份。`art. 126`（p101）：n.º 1 a) 申请前紧邻的 5 年合法、不间断居留；n.º 3 学习等期间按一半计；n.º 4 单次少于 6 个连续月、合计不超过 10 个月的缺席计入；n.º 5 工作派遣的缺席照计。`art. 129 n.º 9`（p102）：欧盟长期居民身份是永久的，凭可续期的证件。`art. 130 n.º 2`（p102）：欧盟长期居民卡至少 5 年、到期自动续期。`art. 131 n.º 6`（p103）：证件过期不导致丧失身份。`art. 131 n.º 1`（p103）：离开欧盟连续 12 个月或离开葡萄牙连续 6 年失去身份。
- 其后修改只核对到与试点相关的条款：Lei 56/2023 第 42 条（p38–p39）自施行起停收房产等类黄金签证新申请，n.º 4 规定符合 art. 80 的黄金签证持有人可申请投资类永久居留，不适用 art. 85 n.º 2 b、n.º 3–4，第 44 条只废止 art. 3 n.º 1 d) 的部分目；Lei 9/2025（p4）、Lei 61/2025（p3）的 art. 75 只改第 2 款；Lei 62/2026 第 4 条改 art. 78（p7，只废第 6 款、改第 8 款）与 art. 85（p8，只改第 5 款），没有改 art. 74–76、80、90-A、125–126、131。

## SRC-124 Decreto Regulamentar n.º 15-A/2015

- `policy-sources/2015-09-02-pt-dr-15-a-2015-dr171.pdf` → <https://files.diariodarepublica.pt/1s/2015/09/17101/0000200038.pdf>
- `art. 65-B`（p3）：5 年投资维持期自居留许可授予日起算。`art. 65-C`（p3）：为续期，黄金签证持有人第 1 年至少停留 7 天，此后每个 2 年期至少 14 天，连续或分段均可。条文的期间划分沿用当时首张 1 年、续期 2 年的许可期限（PD-148）。

## SRC-125 PGD Lisboa 编纂版

- 里斯本检察院网站的编纂文本，不是官方公报；快照为 ISO-8859-1 编码的打印页。只在公报原文未取得时使用，结果里注明。
- Decreto Regulamentar 84/2007 `art. 63.º`（编纂版列出经 DR 2/2013、15-A/2015、9/2018、1/2024 修改）：n.º 14 证件到期后 6 个月内居留权不失效（AIMA 在 SRC-126 中按此条复述）；n.º 16 由 DR 9/2018 第 2 条加入，原公报见 SRC-472；DR 1/2024 未改此款，原公报见 SRC-471。
- Decreto Regulamentar 84/2007 `art. 65.º-K`（编纂版列出初版为 DR 9/2018、经 DR 1/2024 修改）：符合 Lei 23/2007 art. 80 的黄金签证持有人申请永久居留时，发给投资类永久居留，不适用 art. 85 n.º 2 b、n.º 3–4（因出境注销）。
- Código Civil `art. 279.º` b）期间起算的事件当天不计，c）按年计的期间止于对应日 24 时，没有对应日的止于该月末日；`art. 296.º` 法定期间同样适用。2026-12-29 刷新（任务 292，4,983,231 字节）：DL 233/2026（2026-12-18）只改继承编（arts. 1701、2045 至 2334），第 279、296 条未变。此前版本：`2026-11-22-pt-pgdlisboa-codigo-civil.html`（sha256 `1134e2bc2feb5ca33aaafd4e7f6c34d55b847ec3f389d8ea9cc1c7613eeaf538`）。

## SRC-126 AIMA 页面

- ARI 页 `Reagrupamento Familiar` 段明确允许家属与投资人同时递交，家属的授予取决于投资人主案获批。同名材料小节分列 `fora de Território Nacional` 与 `familiar em Território Nacional` 两条渠道。
- ARI 页面：第 1 年停留不少于 7 天，"nos anos subsequentes"（此后各年）不少于 14 天；这是简写，AIMA 常见问题第 24 问与 SRC-124 art. 65-C 都写每个 2 年期 14 天，试点按 2 年期计（PD-148）；同页写明符合 art. 80 的持有人获发投资类永久居留（Autorização de Residência para Atividade de Investimento Permanente），不适用因出境注销的规定（引 DR 84/2007 art. 65-K）；另写 ARI 自证件签发日起有效 2 年。永久居留页面：持临时居留许可至少 5 年，证件 5 年换发。ERLD 页面：申请前紧邻 5 年合法、不间断居留。《Direito de Residência》：非欧盟国民的居留权在居留卡到期后 6 个月内仍然保留（引 DR 84/2007 art. 63 n.º 14）；2025-06-30 及以前到期的卡从 2025-10-15 起再算 6 个月，保持到 2026-04-15。这两个期限写给还没有申请续期的人，已申请的随身带过期卡和续期回执。没有说这段时间算不算居留年限（PD-145）。
- AIMA《Perguntas frequentes – Autorização de Residência para Investimento (ARI)》已在 SRC-481 归档。[ARI 官方常见问题](https://aima.gov.pt/pt/a-aima/perguntas-frequentes-faqs/autorizacao-de-residencia-para-investimento-ari) 第 24 问列第 1 年 7 天、此后每个 2 年期 14 天，与 art. 65-C 一致。

## SRC-127 葡萄牙政府关于新国籍法的说明

- 司法部新闻（2026-05-19）："Regulamentação complementar"一节写明新规定 2026-05-19 施行，在审程序继续适用旧文本，新规定只适用于施行后递交的申请；正文列出 7 年、10 年。任务 281 起网站不再引用：施行日期与过渡以 LO 1/2026 arts. 7–8（SRC-120）为准，这一页以后核对不了。
- 司法部入籍指南页（2026-11-22 抓取）标题与正文仍写居住满 5 年，是旧法内容，不作为现行规则的依据。
- 部长会议公报（2026-10-29）第 2 项：通过实施新国籍法的 Decree-Law。该法令已于 2026-12-18 公布为 DL 234/2026（SRC-820），没有写居留起算日（PD-140）；引擎改引 SRC-820，不再引这份公报。

## SRC-150 入籍 Sperrfrist（StAG § 35a）

- `policy-sources/2026-11-29-de-bundesgesetzblatt-2025-364.pdf` → <https://www.recht.bund.de/bgbl/1/2025/364/regelungstext.pdf?__blob=publicationFile>（PDF 4 页，`p<N>` 为物理页序，与页眉 Seite N 一致）
- `policy-sources/2026-11-29-de-bundesgesetzblatt-2026-49.pdf` → <https://www.recht.bund.de/bgbl/1/2026/49/regelungstext.pdf?__blob=publicationFile>（PDF 1 页）
- `policy-sources/2025-12-03-de-bt-drs-21-3079-sperrfrist.pdf` → <https://dserver.bundestag.de/btd/21/030/2103079.pdf>（PDF 16 页，物理页与印刷页码一致）
- Nr. 364 第 3 条（p3）：第 1 项改 § 33（国籍决定登记册登记引发 Sperrfrist 的决定及其起止日），第 2 项插入 § 35a。第 7 条（p4）：除第 1 条（2026-02-01）与第 2 条第 1、2、5 项（2026-06-01）外，公布次日生效；公布日 2025-12-23，§ 35a 即 2025-12-24 生效。该法没有 § 35a 的过渡条款。
- Nr. 49（p1）：Nr. 364 第 3 条第 2 项中 § 35a Satz 1 Nr. 2 的"unrichtige oder unvollständige Angaben"更正为"vorsätzlich unrichtige oder unvollständige Angaben"。现行汇编（SRC-101）已是更正后的文本。
- BT-Drs. 21/3079 p11–p12"Zu § 35a – neu –"：Nr. 1 以撤回决定不可撤销（Unanfechtbarkeit）之时为准，Sperrfrist 依法发生；Nr. 2 以国籍机关作出认定决定（Erlass des feststellenden Verwaltungsakts）之时为准；Sperrfrist 期间提出的入籍申请按不合法驳回；10 年为统一期限，期满后可重新申请。p11"Zu § 33"：登记册登记 Sperrfrist，使任何国籍机关都知道申请不能有效提出。
- BMI 2026-05-15 致各州国籍机关的执行函在官方渠道（bmi.bund.de、verwaltungsvorschriften-im-internet.de、Bundestag 文件库）没有找到，只在民间数据库见到，未存档、未使用。撤回决定在 2025-12-24 前已不可撤销的情形怎样处理，以上官方文本都没有写（PD-156）。

## SRC-200 Migration Regulations 1994（Compilation 292，卷 1–3）

任务 83 复用 SRC-061、SRC-068、SRC-069 同版本快照及 SRC-062 的原时间算法定位。SRC-063–067 的一级来源表列最新抓取，各条备注保留早期快照。

卷 1 收录 regs 1.03、1.20J–KC、2.03A、5.19 和 Schedule 1 的递交条件与费用。Compilation 292 不含 2026-11-28 生效的 F2026L01607（onshore application charge，见 SRC-600）与 F2026L01609（Working Holiday Maker 抽签，见 SRC-601）。卷 2 收录 100、155、157、186、189、190、191、309、801。卷 3 收录 820、858 及 Schedules 3–6D、8。

卷 1 reg 2.12(a)、(b)、(s) 分别列出境内配偶 UK、BS 及州提名 SN。Sch 1 items 1113、1114B、1124B、1128、1137–1139、1214C 界定本引擎涉及的境内签证类别。s 48 适用时，境内配偶合并递交另按 item 1124B(3)(e)、(3A) 核对既往指定拒签、随件表格及声明。

卷 2 第 100.221(2)(c)、801.221(2)(d) 条从普通合并递交日计算两年。两类的 (2A)(a)–(c) 均从部长依 s 351、501J 或已废止 s 417 作出临时签证决定之日计算两年。等待期例外见 100.221(5)–(7)、801.221(6A)–(7)，永久阶段提名或持续担保见 100.226(a)–(b)、801.221(2)(b)、(2A)。

签证有效期（任务 278，推算时只有 457、482 按到期后按时续期，其他临时签证只算到到期日）：`482.511` 到提名所列停留期届满；凭新的获批提名可以再次获批（`482.212`，卷 1 Sch 1 item 1240(3)），没有次数限制。`485.211(b)`–`(d)` 持过的一般不再批，第二份限在偏远地区学习并居住的人（`485.232`–`485.235`）。`491.511`、`494.511` 自批准起 5 年，满 3 年可申请 191。`600.511`、`601.511`、`651.511` 为访客停留期，`600.215` 规定连续停留超过 12 个月须有特殊情形。`010.511`、`020.511`、`030.511` 过桥签证到所附申请了结为止。`820.511`、`309.511` 到 801、100 决定或申请撤回为止。

- `policy-sources/2026-11-12-au-migration-regulations-1994-vol1.html` → <https://www.legislation.gov.au/F1996B03551/2026-11-12/2026-11-12/text/original/epub/OEBPS/document_1/document_1.html>
- `policy-sources/2026-11-12-au-migration-regulations-1994-vol2.html` → <https://www.legislation.gov.au/F1996B03551/2026-11-12/2026-11-12/text/original/epub/OEBPS/document_2/document_2.html>
- `policy-sources/2026-11-12-au-migration-regulations-1994-vol3.html` → <https://www.legislation.gov.au/F1996B03551/2026-11-12/2026-11-12/text/original/epub/OEBPS/document_3/document_3.html>

## SRC-201 LIN 19/210 技术签证及格线

s 6 规定打分签证的 pool mark 与 pass mark。

适用于 2019-11-16 及以后递交的申请，没有截止日。2027-07-01 起换用新的 Schedule 6D（SRC-680，F2026L01742）后是否沿用 65 分，官方尚未公布（PD-665）。

## SRC-202 LIN 22/022 指定偏远地区

Schedules 1–2 按州与邮编界定地区。491 按获签时的地区，494 按相关提名时的地区判断（SRC-200 Sch 8 cond 8579）。

## SRC-203 LIN 19/216 雇主提名类别豁免

ss 4–7 按通道分别规定年龄、技能评估及工作经验的例外。

## SRC-204 Migration (Skilling Australians Fund) Charges Regulations 2018

s 6 规定雇主提名培训税的营业额分界与费率。

## SRC-205 LIN 25/014 Functional English

s 6 与 Schedule 1 规定可选的护照、教育经历及考试证明。

## SRC-206 LIN 25/016 英语考试、成绩与护照

ss 7–10、Schedules 1–3 按考试日期、考种和等级给出各单科门槛。

## SRC-207 LIN 19/051 技术职业与评估机构

职业及评估机构按签证类别核对 MLTSSL 与 STSOL。

## SRC-208 LIN 24/089 雇主提名职业清单

职业表与附加限制用于 186 Direct Entry。

## SRC-209 Australian Citizenship Regulation 2016

Schedule 3 按申请类别、优惠资格与费用豁免区分入籍收费。

## SRC-210 IMMI 18/033 市场年薪

指定年收入金额见 Part 2，annual market salary rate 的举证方法见 Part 3 s 7。

## SRC-211 Migration Act 1958（Compilation 172，卷 2）

s 501(6)–(7A) 区分品格测试、刑罚与裁量，信息变更及签证终止见已登记的卷 1（SRC-069）。

## SRC-212 Fair Work Regulations 2009

reg 2.13 给出 high income threshold 调整公式。当前年度澳元公告尚待核实，见 PD-206。

有更新、不影响结论、未登记快照：现行 Compilation 59（F2026C01347，2026-12-11 起）把 reg 2.13(3) Step 1–2 的取数改为"7 月 1 日前最近一次公布的季节调整值"，本站只提示核对门槛，没有写金额（2026-12-22 在线核对）。

## SRC-213 Health Insurance Act 1973

s 3(1) 定义 Australian resident，Medicare 资格与健康 PIC 分别判断。

## SRC-214 内政部雇主提名薪资要求

Salary requirements 小节列出适用财年的 CSIT、AMSR 与保证年收入的关系。

## SRC-215 内政部入籍面试与考试

Citizenship test 小节列出考试题数、价值观题和及格要求。

## SRC-216 内政部新西兰公民直接入籍指引

Applying for Australian citizenship 小节解释 SCV 持有人的永久居留起算。

## SRC-217 内政部 Form 1298i（12/26）

p1 列出入籍费用、优惠卡与豁免（全文 1 页），页码按 PDF 物理页序。

- `policy-sources/2026-12-09-au-immi-citizenship-form1298i.pdf` → <https://immi.homeaffairs.gov.au/form-listing/forms/1298i.pdf>，2026-12-21 刷新（任务 248，170,267 字节，PDF 修改日 2026-12-09）：设计日 07/26 改为 12/26；"Surcharge" 一段由"可能收附加费、详见付款说明页"改为 "From 1 October 2026, the Department no longer applies surcharges to card, PayPal or UnionPay payments."。费用表、优惠与豁免、"On 1 July each year, indexation will be applied …" 都未变，刷卡附加费本项目未建模。此前版本：`2026-11-23-au-immi-citizenship-form1298i.pdf`（07/26，sha256 `41a646d8f048ef930a0c6920381c90de1b049e05ca3ace637b8de259aaede0c6`）。

## SRC-218 内政部 Significant Cost Threshold

Significant healthcare and community service costs 小节给出费用门槛，How the SCT is used to determine if a visa applicant meets the health requirement 小节解释 MOC 的评估期限。

## SRC-219 内政部 Health waiver

Overview 小节列出不可豁免的健康条件，How we exercise health waivers 小节说明 PIC 4007 的个案审查。

## SRC-220 内政部签证品格审查

Character considerations、When you apply 与 Police certificates 小节说明刑事记录、审查程序和警方证明。

## SRC-221 内政部签证费率

Current visa pricing table 小节提供费用入口，法定费率按 SRC-200 Schedule 1 和 reg 2.12C 核对。

## SRC-225 内政部技术移民职业评估

Visas 下的 General Skilled Migration (GSM) visas 小节说明，按 *Thapa* [2021] FCCA 686 的现行办理口径，指定职业的合格职评可在 60 天邀请期内取得。递交时提供职评。条文的获邀时点见 SRC-200 189.222(1)、190.212(1)。

这一口径只用于 2026-12-16 之前递交的申请。该日及以后递交的，reg 2.31 规定 time of invitation 为发出邀请当天结束时（SRC-680，F2026L01742 Sch 1 item 6；Sch 13 cl 17401(1)），获邀后才取得的职评不算（任务 251）。

## SRC-226 内政部 Competent English 考试和成绩

表 2 的 TOEFL iBT 行列出 2023-07-26 至 2024-05-04（含首尾）对澳大利亚签证停认，并列出旧版口语最低 21 分。SRC-206 s 10(5)(c) 的对应分数是 18。两者影响结果的区间见 PD-200。

## SRC-229 IELTS 官方成绩说明

- `policy-sources/2026-12-13-au-ielts-scoring-in-detail.html` → <https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail>，2026-12-13 刷新（197,200 字节）：附件的 PDF 大小与格式标注调整，总分算法未变。此前版本：`2026-11-23-au-ielts-scoring-in-detail.html`。

Understanding IELTS test scores 下的 Overall band score 小节说明，成绩单总分取听、说、读、写四科均值，舍入到最近的 0.5 分，恰在中点时向上舍入。澳大利亚 Functional English 的 IELTS 门槛见 SRC-205 s 4、s 6(c)、Sch 1 第 2、3 行，旧成绩见 s 7(1)–(2)。

## SRC-280 Proclamation 10998 入境暂停

- `policy-sources/2025-12-19-us-fr-2025-23570-proclamation-10998.pdf` → <https://www.govinfo.gov/content/pkg/FR-2025-12-19/pdf/2025-23570.pdf>
- `policy-sources/2025-12-19-us-fr-2025-23570-proclamation-10998.html` → <https://www.federalregister.gov/documents/full_text/html/2025/12/19/2025-23570.html>
- PDF 共 13 页，物理页 p<N> 对应 90 FR 59716+N（p1 = 59717，p13 = 59729）。
- §1(g)–(j) p5–p6 汇总国别：继续全部暂停 12 国、新增全部暂停 7 国及巴勒斯坦权力机构（PA）签发或背书的旅行证件、继续部分暂停 4 国并调整土库曼斯坦、新增部分暂停 15 国。§§2–5 p6–p10 为正式清单：§2 继续全部暂停（阿富汗、缅甸、乍得、刚果共和国、赤道几内亚、厄立特里亚、海地、伊朗、利比亚、索马里、苏丹、也门），§3 继续部分暂停（布隆迪、古巴、多哥、委内瑞拉），§4 全部暂停（布基纳法索、老挝、马里、尼日尔、塞拉利昂、南苏丹、叙利亚，(h) PA 证件），§5 部分暂停（安哥拉、安提瓜和巴布达、贝宁、科特迪瓦、多米尼克、加蓬、冈比亚、马拉维、毛里塔尼亚、尼日利亚、塞内加尔、坦桑尼亚、汤加、土库曼斯坦、赞比亚、津巴布韦），合计 39 国。全部暂停与部分暂停均暂停以移民身份入境；部分暂停另暂停 B、F、M、J 非移民签证（土库曼斯坦只暂停移民）。
- 序言 p3 写明亲属移民签证不再作为宽泛的类别例外。§6(b) p10–p11 的类别例外只剩：永久居民；持非受限国护照出行的双重国籍者；A-1、A-2、C-2、C-3、G-1 至 G-4、NATO-1 至 NATO-6 非移民签证；大型体育赛事的运动员及随行；8 U.S.C. 1101(a)(27)(D) 美国政府雇员特殊移民签证；伊朗受迫害的少数族裔和宗教少数群体的移民签证。§6(c) p11 以此取代 Proclamation 10949 §4(b) 的例外。§6(d)–(f) p11 为司法部长、国务卿、国土安全部长的个案国家利益例外。
- §6(a) p10 规定暂停只适用于生效日身处美国境外且无有效签证者。§8(c) p12 不撤销生效日前签发的签证，§8(d) p12 不适用于已获庇护者及已入境的难民。§10 p12 生效时间为 2026-01-01 美东时间 0:01。§7 p11 要求每 180 天评估是否调整。
- 2026-11-29 用 Federal Register API 按 "10998" 检索 2025-12-20 之后的文件，只有国务院授权通知与难民名额决定，未见修改本公告的总统文件。

## SRC-281 Proclamation 10949 入境限制（已被 SRC-280 修改）

- `policy-sources/2025-06-10-us-fr-2025-10669-proclamation-10949.pdf` → <https://www.govinfo.gov/content/pkg/FR-2025-06-10/pdf/2025-10669.pdf>
- `policy-sources/2025-06-10-us-fr-2025-10669-proclamation-10949.html` → <https://www.federalregister.gov/documents/full_text/html/2025/06/10/2025-10669.html>
- PDF 共 9 页，物理页 p<N> 对应 90 FR 24496+N。§8 p8 生效时间为 2025-06-09 美东夏令时 0:01。§4(b) p7 的例外含直系亲属移民签证（需明确可信的身份与关系证据）、收养、阿富汗 SIV、美国政府雇员 SIV、伊朗少数群体移民签证等九类；SRC-280 §6(c) 以新例外取代。§6(d) p8 另把获得暂缓遣返或 CAT 保护者排除在外，SRC-280 §8(d) 只保留已获庇护者与已入境难民。任务 192 按 §2 pp3–5、§3 pp5–6、§4 pp6–7、§6(c)–(d) p8 与 §8 p8 实现历史版本。FR 总统文件核对见 SRC-795。
- §4(a) p7 的两个范围条件须同时满足。国务院同期签证签发公告（*Published: June 6, 2025*，正文自 “This Presidential Proclamation only applies” 起的一段）确认，生效时持有有效签证的人即使身处美国境外也不受公告限制。[国务院归档公告](https://travel.state.gov/en/newsroom/visas/2025/suspension-of-visa-issuance-to-foreign-nationals-to-protect-the-united-states-from-foreign-terrorists-and-other-national-security-and-public-safety-threats.html) 没有存档，上次核对 2026-12-03；规则依据是 §4(a) 原文，这一页只作对照。

## SRC-290 入籍年龄、合法取得永居及归化撤销

- `policy-sources/2026-11-29-us-usc-8usc1445.html` → <https://uscode.house.gov/us/usc/t8/s1445/>
- `policy-sources/2026-11-29-us-usc-8usc1429.html` → <https://uscode.house.gov/us/usc/t8/s1429/>
- `policy-sources/2026-11-29-us-usc-8usc1451.html` → <https://uscode.house.gov/us/usc/t8/s1451/>
- `policy-sources/2026-12-09-us-pm-v12-g-ch2.html` → <https://www.uscis.gov/policy-manual/volume-12-part-g-chapter-2>，(A)–(C) 区分配偶入籍的递交条件与持续至宣誓的条件。2026-12-13 刷新（146,911 字节）：更新记录 Affected Sections 列表中的章节标题改名，手册正文未变。此前版本：`2026-11-21-us-pm-v12-g-ch2.html`。

任务 150（2026-11-29）刷新快照，此前版本：`2026-11-10-us-usc-8usc1445.html`、`2026-11-10-us-usc-8usc1429.html`、`2026-11-10-us-usc-8usc1451.html`。uscode.house.gov 页面新增 Chapter／Subchapter／Part 面包屑导航，版本行由 Public Law 119-142（2026-11-10）变为 119-149（2026-11-23）；所引条文、注释与修订记录的文字逐段比对无变化，规则不受影响。

## SRC-291 英语、公民知识及医学例外

- `policy-sources/2026-11-29-us-usc-8usc1423.html` → <https://uscode.house.gov/us/usc/t8/s1423/>
- `policy-sources/2026-11-19-us-ecfr-8cfr-part312.xml` → <https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-8.xml?part=312>

任务 150（2026-11-29）刷新快照，此前版本：`2026-11-23-us-usc-8usc1423.html`。uscode.house.gov 页面新增 Chapter／Subchapter／Part 面包屑导航，版本行由 Public Law 119-142（2026-11-10）变为 119-149（2026-11-23）；所引条文、注释与修订记录的文字逐段比对无变化，规则不受影响。

## SRC-292 USCIS 入籍考试、N-648 与新题库

- `policy-sources/2026-11-23-us-pm-v12-e-ch2.html` → <https://www.uscis.gov/policy-manual/volume-12-part-e-chapter-2>
- `policy-sources/2026-11-23-us-pm-v12-e-ch3.html` → <https://www.uscis.gov/policy-manual/volume-12-part-e-chapter-3>
- `policy-sources/2025-10-20-us-pa-civics-test.pdf` → <https://www.uscis.gov/sites/default/files/document/policy-manual-updates/20251020-CivicsTest.pdf>
- PA-2025-24 p2，*Policy Highlights*：USCIS 对 2025-10-20 起递交的 N-400 应用新版题库，普通考生须答对 12 题，更早递交适用旧题库的 6 题门槛。收件日依据见 SRC-081 1 USCIS-PM B.6(E)。
- 12 USCIS-PM E.2(A)(2)、(C)(2) 的 *Special Consideration* 规定，年满 65 岁及在美累计至少 20 年 LPR 居住两项均须在 N-400 递交时满足。收件日同样采用 SRC-081 1 USCIS-PM B.6(E)。
- 12 USCIS-PM E.3(I)(1) 的 *Passing the English and Civics Requirements* 说明 N-648 不充分后通过两项考试的处理。

## SRC-293 USCIS 良好品格、整体审查及公共福利备忘录

- `policy-sources/2026-11-23-us-pm-v12-f-ch2.html` → <https://www.uscis.gov/policy-manual/volume-12-part-f-chapter-2>
- `policy-sources/2026-11-23-us-pm-v12-f-ch4.html` → <https://www.uscis.gov/policy-manual/volume-12-part-f-chapter-4>
- `policy-sources/2026-11-23-us-pm-v12-f-ch5.html` → <https://www.uscis.gov/policy-manual/volume-12-part-f-chapter-5>
- `policy-sources/2025-08-15-us-pm-602-0188-gmc.pdf` → <https://www.uscis.gov/sites/default/files/document/policy-alerts/08.15.2025-Restoring_a_Good_Moral_Character_Evaluation_Standard_for_Aliens_Applying_for_Naturalization-Policy_Memorandum_FINAL.pdf>
- `policy-sources/2026-11-04-us-pm-602-0201-gmc-benefits.pdf` → <https://www.uscis.gov/sites/default/files/document/policy-alerts/PM-602-201-GMCPublicBenefits-20261104.pdf>，pp2–5。

任务 150（2026-11-29）：uscis.gov 把 policy alert／Policy Manual 更新 PDF 移到新路径，旧地址 404；按 [Policy Memoranda](https://www.uscis.gov/laws-and-policy/policy-memoranda)（含第 2 页）与 [Policy Manual Updates](https://www.uscis.gov/policy-manual/updates) 页面上的链接改登记新地址。新地址返回的文件与原快照逐字节相同（SHA-256 一致），快照不变。PM-602-0188 现为 `policy-alerts/08.15.2025-Restoring_a_Good_Moral_Character_Evaluation_Standard_for_Aliens_Applying_for_Naturalization-Policy_Memorandum_FINAL.pdf`，PM-602-0201 现为 `policy-alerts/PM-602-201-GMCPublicBenefits-20261104.pdf`。

## SRC-294 宪法依附、党籍与兵役豁免禁令

- `policy-sources/2026-11-29-us-usc-8usc1424.html` → <https://uscode.house.gov/us/usc/t8/s1424/>
- `policy-sources/2026-11-29-us-usc-8usc1425.html` → <https://uscode.house.gov/us/usc/t8/s1425/>
- `policy-sources/2026-11-29-us-usc-8usc1426.html` → <https://uscode.house.gov/us/usc/t8/s1426/>
- `policy-sources/2026-11-19-us-ecfr-8cfr-part313.xml` → <https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-8.xml?part=313>
- `policy-sources/2026-11-19-us-ecfr-8cfr-part315.xml` → <https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-8.xml?part=315>
- 8 CFR 313.3(b) 列的豁免任一项成立即可入籍。(c)(2) 只让 (b)(4) 依法律、(b)(5) 为生活必需两项不适用于任过党内职务、或了解并认同其主张的人；(b)(3) 的 16 岁前退出与退出超过 10 年照样适用。问卷只问是否任过职务，后一种情形写在"适用的例外"一题的提示里（任务 271）。

任务 150（2026-11-29）刷新快照，此前版本：`2026-11-23-us-usc-8usc1424.html`、`2026-11-23-us-usc-8usc1425.html`、`2026-11-23-us-usc-8usc1426.html`。uscode.house.gov 页面新增 Chapter／Subchapter／Part 面包屑导航，版本行由 Public Law 119-142（2026-11-10）变为 119-149（2026-11-23）；所引条文、注释与修订记录的文字逐段比对无变化，规则不受影响。

## SRC-295 Selective Service 登记与入籍

- `policy-sources/2026-12-17-us-sss-required-to-register.html` → <https://www.sss.gov/required-to-register/>，2026-12-21 登记（任务 248，Last updated 2026-12-17，104,430 字节）：正文只有一句，所链登记对象表适用于 1960 年至 2000-12-17 出生的男性公民与男性移民。
- `policy-sources/2026-12-18-us-sss-home.html` → <https://www.sss.gov/>，2026-12-21 登记（任务 248，110,279 字节）：SSS 网站 2026-12-18 改版，菜单不再有登记入口；首页按出生日分三组："Men born before 1960"（Where is my record?）、"Men born on or after January 1, 1960 – December 17, 2000"（Was I required to register?）、"Men born on or after December 18, 2000"（How do I verify my record?）。
- 原登记页 <https://www.sss.gov/register/who-needs-to-register/> 2026-12-18 起是"page moved"跳转页（跳到首页），不再受检。此前版本：`2026-12-13-us-sss-who-must-register.html`（sha256 `985180882f69914b4e8b3b40eb020577c65691e07f9ae92672e91cf6bd1dc4f3`；2026-12-13 刷新，27,752 字节：删去一行客服时间，登记对象未变）、`2026-11-23-us-sss-who-must-register.html`。
- `policy-sources/2026-11-23-us-pm-v12-d-ch7.html` → <https://www.uscis.gov/policy-manual/volume-12-part-d-chapter-7>
- `policy-sources/2026-11-29-us-usc-50usc3802.html` → <https://uscode.house.gov/us/usc/t50/s3802/>
- 自动登记：50 U.S.C. § 3802 页的 "Repeal and Reenactment of Section" 与 "Effective Date of Repeal" 两条注释写明，Pub. L. 119-60, div. A, title V, § 535(a), (c)（2025-12-18，139 Stat. 871–872）自颁布一年后起废止本条，新 § 3802 "Automatic Registration" (a)(1) 规定由 Selective Service 局长为 18 至 26 岁之间的男性公民及在美居住的男性自动登记。即 2026-12-18 生效（参数 `selective.automaticFrom`，PD-663）。2026-12-21 现网仍是旧条文加这两条注释，OLRC 尚未改写正文。

任务 150（2026-11-29）刷新快照，此前版本：`2026-11-23-us-usc-50usc3802.html`。uscode.house.gov 页面新增 Chapter／Subchapter／Part 面包屑导航，版本行由 Public Law 119-142（2026-11-10）变为 119-149（2026-11-23）；所引条文、注释与修订记录的文字逐段比对无变化，规则不受影响。

## SRC-296 入籍宣誓及修正

- `policy-sources/2026-11-29-us-usc-8usc1448.html` → <https://uscode.house.gov/us/usc/t8/s1448/>
- `policy-sources/2026-11-19-us-ecfr-8cfr-part337.xml` → <https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-8.xml?part=337>
- `policy-sources/2026-11-23-us-pm-v12-j-ch2.html` → <https://www.uscis.gov/policy-manual/volume-12-part-j-chapter-2>
- `policy-sources/2026-11-23-us-pm-v12-j-ch3.html` → <https://www.uscis.gov/policy-manual/volume-12-part-j-chapter-3>

任务 150（2026-11-29）刷新快照，此前版本：`2026-11-23-us-usc-8usc1448.html`。uscode.house.gov 页面新增 Chapter／Subchapter／Part 面包屑导航，版本行由 Public Law 119-142（2026-11-10）变为 119-149（2026-11-23）；所引条文、注释与修订记录的文字逐段比对无变化，规则不受影响。

## SRC-297 婚姻取消条件、联名与豁免

- `policy-sources/2026-11-21-us-i751instr.pdf` → <https://www.uscis.gov/sites/default/files/document/forms/i-751instr.pdf>
- `policy-sources/2026-11-21-us-pm-v6-i-ch2.html` → <https://www.uscis.gov/policy-manual/volume-6-part-i-chapter-2>
- `policy-sources/2026-11-21-us-pm-v6-i-ch3.html` → <https://www.uscis.gov/policy-manual/volume-6-part-i-chapter-3>
- `6 USCIS-PM I.3(D)`（Overseas on Military or Government Orders）：条件居民、联名配偶或继父母奉军方或政府命令驻外的，I-751 的递交期要等其返美或不再现役后才开始；90 天递交期开始后，现役期间也可以递交（脚注 31 引 INA 216(g)(1)）。D.1 的范围是美军现役、Selected Reserve，以及被征召的预备役与国民警卫队。D.4 把同样办法用于奉令在境外工作的联邦文职雇员，比法条宽。8 CFR 216.4 没有写这一条，I-829 的 8 U.S.C. 1186b 与 6 USCIS-PM G.7 也没有。
- `6 USCIS-PM I.3(C)(1)` 要求表格妥为签名，脚注 25 给一个例外：美国公民请愿人随美军现役派驻时，没有其签名的 I-751 附上表格说明要求的证据和派驻境外的证明，也会受理。只限公民请愿人和现役美军，不含绿卡配偶和文职雇员。问卷只在联名递交、"配偶一同递交"答否时问（任务 268）。
- I-751 填表说明第 5 页（What Initial Evidence Is Required? 的 Exception）：奉军方或政府命令住在境外的，随表另交两样——请愿人和随同家属每人 2 张护照照片，不分年龄；14 至 79 岁的，每人另交 2 张 FD-258 指纹卡。不分联名、单独递交还是申请豁免。派驻期包含递交日的，写进奉令驻外的说明；其余的不问驻外，在 I-751 那条检查里写一句通用的（任务 268、271）。
- 最后递交日的算法（任务 268）：法条只写 90 天递交期暂停，两周年本身不停；手册写返美后才开始。派驻结束日不计入，从次日起数（天数算法见 SRC-081 Vol 1 Part B Ch 6(E) 的 33 天例子）。递交期开始时已在派驻的，两种说法得出同一天，即结束日后第 90 天。递交期内才派驻的，按法条只剩没用完的天数，按手册有完整 90 天，两个日子之间待确认（PD-094）。递交期过后才派驻的，不影响期限。

## SRC-298 EB-5 条件移除、持续投资与就业

- `policy-sources/2026-11-21-us-pm-v6-g-ch7.html` → <https://www.uscis.gov/policy-manual/volume-6-part-g-chapter-7>
- `policy-sources/2026-11-30-us-i829instr.pdf` → <https://www.uscis.gov/sites/default/files/document/forms/i-829instr.pdf>
- 11/30/26 版 p1 `Who May File Form I-829?` 明确相关条件居民子女或前配偶未列入主投资人申请时须单独递交，物理 p6 `Part 4, Items 7.a–7.h` 将子女邮寄地址限制为与主申请人所填地址不同的情形。此前版本：`2026-11-23-us-i829instr.pdf`（edition 01/20/25）。

## SRC-299 外国人登记、随身携证、换卡与地址申报

- `policy-sources/2026-11-29-us-usc-8usc1304.html` → <https://uscode.house.gov/us/usc/t8/s1304/>
- `policy-sources/2026-11-29-us-usc-8usc1305.html` → <https://uscode.house.gov/us/usc/t8/s1305/>
- `policy-sources/2026-11-29-us-usc-8usc1306.html` → <https://uscode.house.gov/us/usc/t8/s1306/>
- `policy-sources/2026-11-19-us-ecfr-8cfr-part264.xml` → <https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-8.xml?part=264>
- `policy-sources/2026-11-19-us-ecfr-8cfr-part265.xml` → <https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-8.xml?part=265>
- `policy-sources/2026-12-29-us-alienregistration.html` → <https://www.uscis.gov/alienregistration>，2026-12-29 刷新（任务 292，115,621 字节）：只改了页首提醒。哥伦比亚特区联邦地区法院 2026-11-25 在 Nathan v. Trump（1:26-cv-03377）一案发出初步禁令，DHS 不得对经认证的集体成员执行 E.O. 14418；马里兰联邦地区法院 2026-09-02 在 CASA Inc. v. Trump（8:25-cv-00201）一案的禁令，也只适用于该案此前认证的集体成员。USCIS 因这两项初步禁令，自 2026-11-25 起停止执行 E.O. 14418、临时最终规则“Registration of Lawful Permanent Residence for Children Born to Foreign Government Employees in the United States”（91 FR 57249，2026-09-04 生效）和 2026-09-09 的配套政策指引，直到另行通知；DHS 正就前一案上诉，并已申请解除后一案的禁令。旧版只提马里兰一案，写的是不对该案集体成员执行这项规则和新版 G-325R。登记、随身携证与地址申报的说明未变。此前版本：`2026-11-23-us-alienregistration.html`（sha256 `a510f7542eb52e66d9a459dbef2d0bc27eb6590b82d79147b4e533826e2f5d3e`）。
- 地址申报期限从搬家日起算。达到规定年龄后的重新登记及换卡分别按生日和现有卡的到期日核对。见 [8 U.S.C. §1305(a)](https://uscode.house.gov/us/usc/t8/s1305/)、[8 U.S.C. §1302(b)](https://uscode.house.gov/us/usc/t8/s1302/) 和 [8 CFR §264.5(b)(8)](https://www.ecfr.gov/current/title-8/section-264.5#p-264.5(b)(8))。

任务 150（2026-11-29）刷新快照，此前版本：`2026-11-23-us-usc-8usc1304.html`、`2026-11-23-us-usc-8usc1305.html`、`2026-11-23-us-usc-8usc1306.html`。uscode.house.gov 页面新增 Chapter／Subchapter／Part 面包屑导航，版本行由 Public Law 119-142（2026-11-10）变为 119-149（2026-11-23）；所引条文、注释与修订记录的文字逐段比对无变化，规则不受影响。

## SRC-300 返美、回美证及 SB-1

- `policy-sources/2026-11-19-us-ecfr-8cfr-part223.xml` → <https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-8.xml?part=223>
- `policy-sources/2026-11-19-us-ecfr-22cfr42.22.xml` → <https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-22.xml?section=42.22>
- `policy-sources/2026-12-27-us-9fam502.7.html` → <https://fam.state.gov/FAM/09FAM/09FAM050207.html>，2026-12-27 刷新（任务 281，145,911 字节）：502.7 改为 CT:VISA-2172（08-01-2025），502.7-3(B) K 签证一节删去 "Except for paragraph (d) below, no additional exceptions are possible."；本站引用的 502.7-2（返美居民）没有变。新编号的日期早于旧快照的抓取日，说明旧快照当时就不是最新文本。此前版本：`2026-11-21-us-9fam502.7.html`（sha256 `c69a119ccb3e947e4eb7f0d0e6a092af1c88b2c957c27f1de30329ac50d417fb`）。
- 国务院手册网站 fam.state.gov 的 https 端口 2026 年 12 月起没有响应，浏览器对 state.gov 又只走 https，所以打不开；同一服务器的 http 地址能取到，每周核对脚本对这个站点改用 http。2026-12-27 用它核对了登记的 8 页：502.1、504.8 与快照逐字节相同，504.11、302.8、302.13 文字相同，302.2 只有标记不同，502.7 见上，302.3 首次归档（SRC-311）。地址仍登记 https，等对方恢复。
- `policy-sources/2026-11-23-us-i131instr.pdf` → <https://www.uscis.gov/sites/default/files/document/forms/i-131instr.pdf>
- `policy-sources/2026-12-22-us-state-returning-resident.html` → <https://travel.state.gov/content/travel/en/us-visas/immigrate/returning-resident.html>（101,977 字节），2026-12-22 由用户在浏览器里存回。本节引用的说法逐条对照过，都相符；SB-1 的三个条件与 22 CFR §42.22(a) 相同（任务 267）。Overview 一节写明的军人与文职雇员家属例外，本站原来没有，已按 8 CFR 211.1(a)(6) 补上（见 SRC-080 备注）。
- 8 CFR §223.2(b)(1) 和 I-131 Instructions p4「Reentry Permit」要求在美国递交回美证申请。§223.2(b)(2)(i)–(ii) 另列难民旅行证通常在美国递交及可裁量接受的境外递交情形。见 [8 CFR §223.2](https://www.ecfr.gov/current/title-8/section-223.2#p-223.2(b))。
- 8 CFR §§223.1(a)、223.3(a)(1) 以返美时的回美证有效期为准。核对同一回美证的 I-131 收件、签发和返美日期。收件日与签发或返美日期冲突时，须核对个案证件与收据。见 [8 CFR §223.3(a)](https://www.ecfr.gov/current/title-8/section-223.3#p-223.3(a))。
- I-131A 在 USCIS 网上付费，表格须在使领馆当面递交。DS-117 向办理该案的使领馆提交，SB-1 的后续 DS-260 按使领馆通知办理。见 [I-131A Payment，Before You Start The Payment Process](https://my.uscis.gov/accounts/travel-document/start/overview)、[Returning Resident Visas，Required Documentation 与 Step 2](https://travel.state.gov/content/travel/en/us-visas/immigrate/returning-resident.html)。

## SRC-301 境内递解事由

- `policy-sources/2026-11-29-us-usc-8usc1227.html` → <https://uscode.house.gov/us/usc/t8/s1227/>

任务 150（2026-11-29）刷新快照，此前版本：`2026-11-10-us-usc-8usc1227.html`。uscode.house.gov 页面新增 Chapter／Subchapter／Part 面包屑导航，版本行由 Public Law 119-142（2026-11-10）变为 119-149（2026-11-23）；所引条文、注释与修订记录的文字逐段比对无变化，规则不受影响。

## SRC-302 亲属资格、CSPA、签证分类及申请禁令

- `policy-sources/2026-11-29-us-usc-8usc1151.html` → <https://uscode.house.gov/us/usc/t8/s1151/>
- `policy-sources/2026-11-29-us-usc-8usc1153.html` → <https://uscode.house.gov/us/usc/t8/s1153/>
- `policy-sources/2026-11-29-us-usc-8usc1154.html` → <https://uscode.house.gov/us/usc/t8/s1154/>
- `policy-sources/2026-11-19-us-ecfr-8cfr-part204.xml` → <https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-8.xml?part=204>
- `policy-sources/2026-11-23-us-pm-v6-b-ch7.html` → <https://www.uscis.gov/policy-manual/volume-6-part-b-chapter-7>
- `policy-sources/2026-11-24-us-9fam502.1.html` → <https://fam.state.gov/FAM/09FAM/09FAM050201.html>
- 8 U.S.C. §1151(f)(1) 以 I-130 收件日核对公民子女年龄，§1151(f)(2) 以父母入籍日核对由 F2A 转即时亲属的年龄。领馆对特定巡回区的个案例外及 timely seek-to-acquire 处理见 [9 FAM 502.1-1(D)(7)(1)–(2)](https://fam.state.gov/FAM/09FAM/09FAM050201.html#M502_1_1_D_7)，快照 `policy-sources/2026-11-24-us-9fam502.1.html`。
- 8 U.S.C. §1153(b)(5)(D)(iv)：EB-5 的 “infrastructure project” 限于区域中心计划（(E) 项）下、由政府机构负责的公共工程项目，所以不经区域中心的基建项目不适用 (C)(ii) 的较低投资额。
- 8 U.S.C. §1154(b) 规定 USCIS 调查并认定请愿所述事实及分类资格后批准请愿。前婚、婚姻欺诈、递解程序中结婚和 Adam Walsh 的请愿限制见 §1154(a)(1)、(c)、(g) 及 8 CFR §204.2(a)(1)。EB-1B、EB-1C 的 I-140 分类证据见 8 CFR §204.5(i)(3)、(j)(2)–(3)、(5)。SIJ 的原裁定及 DHS 同意见 8 CFR §204.11(b)–(d)，请愿获批后的自动撤销情形见 §204.11(j)。[8 U.S.C. §1154](https://uscode.house.gov/us/usc/t8/s1154/) · [8 CFR §204.11](https://www.ecfr.gov/current/title-8/section-204.11)

任务 150（2026-11-29）刷新快照，此前版本：`2026-11-23-us-usc-8usc1151.html`、`2026-11-23-us-usc-8usc1153.html`、`2026-11-23-us-usc-8usc1154.html`。uscode.house.gov 页面新增 Chapter／Subchapter／Part 面包屑导航，版本行由 Public Law 119-142（2026-11-10）变为 119-149（2026-11-23）；所引条文、注释与修订记录的文字逐段比对无变化，规则不受影响。

## SRC-303 I-864 担保、替代资产及豁免

- `policy-sources/2026-11-29-us-usc-8usc1183a.html` → <https://uscode.house.gov/us/usc/t8/s1183a/>
- `policy-sources/2026-11-19-us-ecfr-8cfr-part213a.xml` → <https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-8.xml?part=213a>
- `policy-sources/2026-11-23-us-i864instr.pdf` → <https://www.uscis.gov/sites/default/files/document/forms/i-864instr.pdf>
- I-864 Instructions p3 的 Other Applicants Not Required to Submit Form I-864 items 1–2 列出无适用亲属申请人／持股人、自行递交 I-140 及 I-526／I-526E 的不适用情形。pp8、14 的服役收入门槛只适用担保人请愿的配偶或未婚未满 21 岁子女（INA §101(b)(1)，8 U.S.C. §1183a(f)(3)）。p16 载资产补足倍数。

- 8 CFR §213a.2(a)(1)(v)(A) 的通常收入规则使用正式提出移民签证或调整申请时适用的 Poverty Guidelines 及当年预计收入。另见 §213a.2(a)(1)(v)(B) 个案补证后重核收入的规则、§213a.2(c)(1) 的主担保人资格。 [8 CFR §213a.2(a)(1)(v)](https://www.ecfr.gov/current/title-8/section-213a.2#p-213a.2(a)(1)(v))
- 8 CFR §213a.1 的 `Federal poverty line` 定义：HHS 新指引在 Federal Register 刊出后，USCIS 与领馆从刊出日之后第二个月的第一天起改用。2026 年版 2026-01-15 刊出、2026-03-01 起用，与 I-864P 一致。2026-12-22 用 Federal Register API 检索（含当天待刊文件），还没有 2027 年公告；即使当月刊出，也要到 2027-02-01 才换表，所以 2026 年表至少用到 2027-01-31（参数 `poverty.i864Through`）。新公告刊出后按刊出日再延。

任务 150（2026-11-29）刷新快照，此前版本：`2026-11-23-us-usc-8usc1183a.html`。uscode.house.gov 页面新增 Chapter／Subchapter／Part 面包屑导航，版本行由 Public Law 119-142（2026-11-10）变为 119-149（2026-11-23）；所引条文、注释与修订记录的文字逐段比对无变化，规则不受影响。

## SRC-304 HHS 贫困指引及 USCIS 地区表

- `policy-sources/2026-01-15-us-fr-2026-00755-hhs-poverty.txt` → <https://www.federalregister.gov/documents/full_text/text/2026/01/15/2026-00755.txt>
- `policy-sources/2026-11-23-us-i864p.html` → <https://www.uscis.gov/i-864p>
- `policy-sources/2026-12-22-us-hhs-poverty-faq.html` → <https://aspe.hhs.gov/topics/poverty-economic-mobility/poverty-guidelines/frequently-asked-questions-related-poverty-guidelines-poverty>（HHS 说明页，没有写更新日期，75,003 字节，2026-12-22 归档）
- 91 FR 1797 SUMMARY 与 DATES：每年按上一自然年的物价更新，2026 年版 2026-01-13 生效，比刊出早两天。HHS 说明页写明每年 1 月、在 BLS 公布上年 12 月 CPI 之后发布（What are the differences between the poverty guidelines and the poverty thresholds?），发布后即可使用，具体项目另定生效日的除外（When are the poverty guidelines effective?）。费用减免没有 I-864 的换表缓冲（SRC-316），所以 2026 年表只确认用到 2026-12-31（参数 `poverty.feeReliefThrough`）。

## SRC-305 PERM 工作及招聘、工资、支付能力

- `policy-sources/2026-11-19-us-ecfr-20cfr-part656.xml` → <https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-20.xml?part=656>
- `policy-sources/2026-12-29-us-pm-v6-e-ch4.html` → <https://www.uscis.gov/policy-manual/volume-6-part-e-chapter-4>，2026-12-29 刷新（任务 292，162,137 字节）：只有一处 person of exceptional ability 改成 alien of exceptional ability，条件未变。此前版本：`2026-11-23-us-pm-v6-e-ch4.html`（sha256 `384b425ae24592d0f97ac31cb02c2489bd59db52999960eee0815c4280d2f086`）。
- `policy-sources/2026-11-23-us-pm-v6-e-ch6.html` → <https://www.uscis.gov/policy-manual/volume-6-part-e-chapter-6>
- 20 CFR §656.30(b)(1) 和 6 USCIS-PM E.6(B)(1) 按用于 I-140 的收件日计算 PERM 有效期。
- 20 CFR §656.10(d)(1)(i)–(ii)、(2)(ii)、(3)(iv)、(6) 和 §656.15(b)(2) 规定通知有管辖权的工会代表。无该代表时，须在递交前 30–180 天的窗口内连续张贴至少 10 个工作日。工会通知也适用该窗口。Schedule A 按 USCIS 的 I-140 收件日核对，§656.15(e) 规定 DHS 对原通知与职业资格的认定为最终决定。工资认定见 §656.15(b)，雇主承担的相关费用见 §656.12(b)。[DOL PERM FAQ，Posting Timeframe，p1](https://www.dol.gov/sites/dolgov/files/ETA/oflc/pdfs/perm_faqs_2-21-06.pdf#page=1)
- 普通 PERM 的招聘及通知窗口按 DOL 的 ETA-9089 递交日核对。州就业订单的 30 天刊登期及强制广告见 20 CFR §656.17(e)(1)(i)(A)–(B)、(e)(2)(i)–(ii)，等待期用订单结束日计算。DOL 认证涵盖招聘及其结果，见 §§656.17(g)、656.24(b)–(d)。[DOL BALCA PERM Digest，Recruitment，Timing of Recruitment](https://www.dol.gov/agencies/oalj/PUBLIC/INA/REFERENCES/REFERENCE_WORKS/BALCA_PERM_DIGEST)
- 20 CFR §656.12(b) 禁止雇主向员工索取或收取取得 PERM 的雇主应付费用。(c) 规定相关证据可触发调查，并可能导致驳回、撤销或禁止申办。认证最终效力须按个案决定确认。[20 CFR §656.12(b)–(c)](https://www.ecfr.gov/current/title-20/section-656.12#p-656.12(b))
- 普通 PERM 认证也核对认证职位的工资与劳动条件，见 20 CFR §§656.10(c)(1)、656.24(b)(3)。雇员职业分类与雇主实际支付能力由 USCIS 在 I-140 审查，见 SRC-302，8 CFR §204.5(g)(2)、(k)、(l)。I-140 待决时符合职业转换的支付能力证明期间从优先日到 I-140 递交日，见存档的 6 USCIS-PM E.4(D)(5)。[USCIS PA-2024-01，pp1–2](https://www.uscis.gov/sites/default/files/document/policy-manual-updates/20240105-AbilityToPay.pdf)
- 8 CFR §204.5(g)(2) 和 6 USCIS-PM E.4(A)–(B) 按适用期间核对工资支付、年度报告、联邦纳税申报及审计财务报表。历史阶段使用对应年度及截至该阶段的金额。后出具的文件可证明已发生的历史事实，所载较晚期间的付款或短缺归入相应阶段。见 [8 CFR §204.5(g)(2)](https://www.ecfr.gov/current/title-8/section-204.5#p-204.5(g)(2))、[6 USCIS-PM E.4](https://www.uscis.gov/policy-manual/volume-6-part-e-chapter-4)。
- 8 CFR §204.5(d) 以 DOL 收件日确定普通 PERM 的优先日，Schedule A 和无需 DOL 劳工认证的请愿用 USCIS 的 I-140 合规收件日。6 USCIS-PM E.4(A)(4) 核对雇用至少 100 名工人时经接受的财务主管声明。(C)(1)–(3) 分别核对实付工资、净收入或净流动资产及全貌证据。(D)(1) 与注 24 说明首年可按比例核算，实付工资和净收入须有优先日后适用期间的证明，年度末净流动资产按其余额核对。[8 CFR §204.5(d)](https://www.ecfr.gov/current/title-8/section-204.5#p-204.5(d)) · [6 USCIS-PM E.4](https://www.uscis.gov/policy-manual/volume-6-part-e-chapter-4)
- 20 CFR §656.17(a)、(c) 的 ETA-9089 允许电子或邮寄。电子递交使用 [DOL FLAG，PERM Filing Process](https://flag.dol.gov/programs/PERM)。

## SRC-306 职业分类与 EB-1A、EB-2 NIW 证据

- `policy-sources/2026-12-29-us-pm-v6-f-ch2.html` → <https://www.uscis.gov/policy-manual/volume-6-part-f-chapter-2>，2026-12-29 刷新（任务 292，193,933 字节）：person 改成 alien，举例里的 artificial intelligence 改成 super intelligence，条件未变。此前版本：`2026-11-23-us-pm-v6-f-ch2.html`（sha256 `31c61c1d3d540a9a328efd1a4acddbe9f3affdf7c57f603f28bdeb787f2fbc0f`）。
- `policy-sources/2026-12-29-us-pm-v6-f-ch5.html` → <https://www.uscis.gov/policy-manual/volume-6-part-f-chapter-5>，2026-12-29 刷新（任务 292，237,320 字节）：改动与 6 F.2 相同，只换用词，条件未变。此前版本：`2026-11-23-us-pm-v6-f-ch5.html`（sha256 `7f4e88707fdd65a469f324849bd68b7bc5d1a0a9f2ac3c48ddc703d2a7d54c06`）。

## SRC-307 EB-5 投资、就业、资金来源及项目

- `policy-sources/2026-12-29-us-pm-v6-g-ch2.html` → <https://www.uscis.gov/policy-manual/volume-6-part-g-chapter-2>，2026-12-29 刷新（任务 292，303,466 字节）：只有介绍赎回协议表格的一句改了说法，条件未变。此前版本：`2026-11-23-us-pm-v6-g-ch2.html`（sha256 `f8c193cc259c8446c5b4bbed90948a3c52b2b674f198eb0b93ac14983ee65787`）。
- `policy-sources/2026-11-23-us-pm-v6-g-ch4.html` → <https://www.uscis.gov/policy-manual/volume-6-part-g-chapter-4>
- `policy-sources/2026-12-08-us-i526instr.pdf` → <https://www.uscis.gov/sites/default/files/document/forms/i-526instr.pdf>，2026-12-13 刷新（276,605 字节）：01/20/25 同版次重印修正错字、题号引用与网址前缀，文件名用 PDF 修改日。此前版本：`2026-11-23-us-i526instr.pdf`。
- `policy-sources/2026-11-23-us-i526einstr.pdf` → <https://www.uscis.gov/sites/default/files/document/forms/i-526einstr.pdf>
- I-526 Instructions p9 Item 5 允许以有依据的商业计划证明将创造合资格岗位。INA §203(b)(5)(A)(i) 规定预计持续投资期。
- [I-526](https://www.uscis.gov/i-526) 与 [I-526E](https://www.uscis.gov/i-526e) 的 *Where to File* 指向邮寄地址，SRC-082 网申清单未列两表。
- `policy-sources/2026-12-23-us-eb5-classification.html` → <https://www.uscis.gov/working-in-the-united-states/permanent-workers/employment-based-immigration-fifth-preference-eb-5/about-the-eb-5-visa-classification>（USCIS「About the EB-5 Visa Classification」，Last Reviewed 2026-12-23，97,305 字节，2026-12-29 归档）：页首提示写明 2027-01-01 及以后递交的请愿，标准额 1,250,000，目标就业区与基建项目 937,500，按 CPI-U 自 2022-01-01 起的变化计算，与通知（SRC-868）一致。Capital Investment Requirements 一节还没有跟着改：表里只列到 2022-03-15 及以后递交的一档，基期仍写 2022-03-15，以通知为准。此前版本：`2026-11-30-us-eb5-classification.html`，没有页首提示，其余文字相同。

## SRC-308 Gold Card 行政令与 I-140G

- `policy-sources/2025-09-24-us-fr-eo14351-gold-card.html` → <https://www.federalregister.gov/documents/full_text/html/2025/09/24/2025-18602.html>
- `policy-sources/2026-11-23-us-i140g.html` → <https://www.uscis.gov/i-140g>
- `policy-sources/2026-11-23-us-i140ginstr.pdf` → <https://www.uscis.gov/sites/default/files/document/forms/i-140ginstr.pdf>
- I-140G Instructions p3 Items 1–3 规定个人或企业主申请的赠与额，以及每位随行配偶或子女各加 USD 1,000,000。
- I-140G Instructions pp1–2 分列原请愿资金证据、处理费、领馆面谈后的实际汇款及签发前的汇款凭证。请愿批准可沿用原资金认定，实际足额转账由领馆流程核对。
- I-140G 的 *Where to File* 与 *When to File* 规定，登记获接纳并收到 USCIS 通知后，只能通过 USCIS 账户递交。

## SRC-309 境内调整身份、签证名额与例外

- 现行 eCFR 文档 [8 CFR §245.1](https://www.ecfr.gov/current/title-8/section-245.1) 的 [§245.1(c)(2)](https://www.ecfr.gov/current/title-8/section-245.1#p-245.1(c)(2)) 见下列 Part 245 XML 快照同条，定位适用 INA §212(e) 的调整限制。

- `policy-sources/2026-11-29-us-usc-8usc1255.html` → <https://uscode.house.gov/us/usc/t8/s1255/>
- `policy-sources/2026-11-19-us-ecfr-8cfr-part245.xml` → <https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-8.xml?part=245>
- `policy-sources/2026-12-29-us-pm-v7-a-ch6.html` → <https://www.uscis.gov/policy-manual/volume-7-part-a-chapter-6>，2026-12-29 刷新（任务 292，209,233 字节）：手册目录里第 1 卷 Part A 由 Public Services 改名 General Services，本章正文未变。此前版本：`2026-12-09-us-pm-v7-a-ch6.html`（sha256 `47ff3f6041cf9b060ef48c302df791181f23a3a0710428ce2a7d850ed0b60c2d`），该版 2026-12-13 刷新（208,864 字节）：更新记录 Affected Sections 列表中的章节标题改名，手册正文未变。此前版本：`2026-11-23-us-pm-v7-a-ch6.html`。
- `policy-sources/2026-12-29-us-pm-v7-a-ch8.html` → <https://www.uscis.gov/policy-manual/volume-7-part-a-chapter-8>，2026-12-29 刷新（任务 292，158,844 字节）：手册目录里第 1 卷 Part A 由 Public Services 改名 General Services，本章正文未变。此前版本：`2026-12-09-us-pm-v7-a-ch8.html`（sha256 `209f46e70e93d7695553eff73d88192ecb55eca026c953161a4296c1c032a672`），该版 2026-12-13 刷新（158,475 字节）：更新记录 Affected Sections 列表中的章节标题改名，手册正文未变。此前版本：`2026-11-24-us-pm-v7-a-ch8.html`。
- `policy-sources/2026-11-23-us-visa-availability.html` → <https://www.uscis.gov/green-card/green-card-processes-and-procedures/visa-availability-and-priority-dates>
- `policy-sources/2026-11-23-us-i485instr.pdf` → <https://www.uscis.gov/sites/default/files/document/forms/i-485instr.pdf>
- 下列 9 份国务院页面 2026-12-22 由用户在浏览器里存回。本节引用的说法逐条对照过，页面都有原句，只有缺件一条写得不准，已按原文改（任务 267）。
- `policy-sources/2026-12-22-us-state-nvc.html` → <https://travel.state.gov/content/travel/en/us-visas/immigrate/national-visa-center.html>（97,928 字节）
- `policy-sources/2026-12-22-us-state-step-2-nvc-processing.html` → <https://travel.state.gov/content/travel/en/us-visas/immigrate/the-immigrant-visa-process/step-1-submit-a-petition/step-2-begin-nvc-processing.html>（102,714 字节）
- `policy-sources/2026-12-22-us-state-ceac-faqs.html` → <https://travel.state.gov/content/travel/en/us-visas/immigrate/the-immigrant-visa-process/step-1-submit-a-petition/step-2-begin-nvc-processing/ceac-faqs.html>（117,809 字节）
- `policy-sources/2026-12-22-us-state-step-3-pay-fees.html` → <https://travel.state.gov/content/travel/en/us-visas/immigrate/the-immigrant-visa-process/step-1-submit-a-petition/step-3-pay-fees.html>（100,395 字节）
- `policy-sources/2026-12-22-us-state-step-6-online-application.html` → <https://travel.state.gov/content/travel/en/us-visas/immigrate/the-immigrant-visa-process/step-5-collect-financial-evidence-and-other-supporting-documents/step-6-complete-online-visa-application.html>（100,330 字节）
- `policy-sources/2026-12-22-us-state-step-7-civil-documents.html` → <https://travel.state.gov/content/travel/en/us-visas/immigrate/the-immigrant-visa-process/step-5-collect-financial-evidence-and-other-supporting-documents/step-7-collect-civil-documents.html>（109,285 字节）
- `policy-sources/2026-12-22-us-state-civil-documents-faq.html` → <https://travel.state.gov/content/travel/en/us-visas/immigrate/civil-documents-faq.html>（95,393 字节）
- `policy-sources/2026-12-22-us-state-step-9-submit-documents.html` → <https://travel.state.gov/content/travel/en/us-visas/immigrate/the-immigrant-visa-process/step-8-scan-collected-documents/step-9-upload-and-submit-scanned-documents.html>（103,728 字节）
- `policy-sources/2026-12-22-us-state-step-12-after-interview.html` → <https://travel.state.gov/content/travel/en/us-visas/immigrate/the-immigrant-visa-process/step-10-prepare-for-the-interview/step-12-after-the-interview.html>（103,402 字节）
- 8 U.S.C. §1255(h)(1) 在适用 §1255(a) 时，将获批的 SIJ 视为已获准假释入境。I-485 Instructions p21「Special Immigrant Juvenile (Form I-360)」允许名额可用时与 I-360 同时递交 I-485，或在 I-360 待决时递交。核准仍须取得 SIJ 分类。
- 8 U.S.C. §1255(h)(2)(A) 对 SIJ 调整排除 §1182(a)(4)、(5)(A)、(6)(A)、(6)(C)、(6)(D)、(7)(A) 和 (9)(B)。(6)(C) 包含移民欺诈／虚假陈述及虚称美国公民。(9)(C) 的非法再入境仍属适用事由，按 §1255(h)(2)(B) 核对个案豁免。见 [8 U.S.C. §1255(h)](https://uscode.house.gov/us/usc/t8/s1255/#h)。
- 8 CFR §245.1(b)(4)–(6)、(10) 中的 SIJ 例外适用于身份中断和相关就业违规，其他禁令仍须核对。8 U.S.C. §1255(k)(1)–(2) 对指定职业类别核对递交时的合法入境条件和该次合法入境后的累计违规。见 [8 U.S.C. §1255(k)](https://uscode.house.gov/us/usc/t8/s1255/#k)。
- 8 U.S.C. §1255(c)(7) 与 8 CFR §245.1(b)(9) 要求职业调整申请人在 I-485 递交时具有合法非移民身份，适用 §1255(k) 或其他法定例外的个案按其依据判定。单有 parole 可以满足 §1255(a) 的入境条件。8 CFR §245.1(d)(1)(ii)、(v) 分列非移民身份与有效 parole，其中 §245.1(d)(1) 定义用于 §245(c)(2)。见 [8 U.S.C. §1255(a)、(c)(7)](https://uscode.house.gov/us/usc/t8/s1255/)。
- 8 CFR §245.2(a)(2)(i)(A)–(C)、8 U.S.C. §1255(n) 及 I-485 Instructions pp3、17–21 规定适用即时亲属、亲属优先、I-140、EB-5、VAWA 和 SIJ 等类别的同时递交。7 USCIS-PM A.6(A)、(C)(4)–(5) 要求核对基础请愿案及递交月、裁决月两阶段的名额。I-485 Instructions p11 Item 9 要求按适用情形随件递交 I-693 或疫苗记录。
- 7 USCIS-PM A.6(C)(4)–(5) 分别以原 I-485 递交和最终裁决的日期判断名额。已按适用排期表适当递交后，名额倒退时 USCIS 暂缓核准至名额重新可用。[7 USCIS-PM A.6(C)](https://www.uscis.gov/policy-manual/volume-7-part-a-chapter-6)
- 7 USCIS-PM A.8(A)(1)–(4)、(C)、(E) 分别规定原资格与待决申请须保持连续、新基础在请求转换时须有可用名额，以及获准后由替换请愿支持 I-485。模型核对已获准的转换，并用原请愿及原收件月的指定表核对首次递交，用替换请愿及裁决月名额核对核准。见 [7 USCIS-PM A.8](https://www.uscis.gov/policy-manual/volume-7-part-a-chapter-8)。
- 7 USCIS-PM A.8(C) 要求用替换类别的文件证明新基础资格。(D) 规定以新 I-140 转到不同职业类别时，INA §204(j) 的 180 天从换基请求起重计。原 I-485 收件日与替换 I-140 适用的职业转换起日须分别记录。见 [7 USCIS-PM A.8(C)–(D)](https://www.uscis.gov/policy-manual/volume-7-part-a-chapter-8)。
- 7 USCIS-PM A.6(A)「Verify Underlying Basis to Adjust Status」要求裁决前调取并核验基础请愿案。I-485 Instructions p3「When Should I File Form I-485?」区分基础请愿已获批与可同时递交的类别。基础请愿获批依据缺失时，境内按同时递交规则核对递交，核准待确认请愿决定。
- 7 USCIS-PM A.6(B)「Determine Ongoing Eligibility」及 8 CFR §245.25(a) 要求以获批的雇主职业请愿为依据递交 I-485 和裁决时，确认获批请愿及工作邀约仍有效、申请人拟接受该邀约。持续工资支付能力见 SRC-302，8 CFR §204.5(g)(2)。[8 CFR §245.25(a)](https://www.ecfr.gov/current/title-8/section-245.25#p-245.25(a))
- INA §204(j)（SRC-302，8 U.S.C. §1154(j)）、8 CFR §245.25(a)(2)–(3)、(b) 与 I-485 Instructions pp10、19 规定 I-485 待决满 180 天可凭同类或相似的真实新邀约提交 Supplement J，裁决时请愿须获批且有效。I-140 待决时的支付能力审查见 SRC-305，6 USCIS-PM E.4(D)(5)。[8 CFR §245.25(a)(2)](https://www.ecfr.gov/current/title-8/section-245.25#p-245.25(a)(2))
- I-485 Instructions p10 Item 8 的说明要求 EB-1A 和 NIW 的适用申请人在调整时确认拟继续请愿所述领域，并按递交方式提供签署声明。NIW 医师服务与相应证明见 p19。I-526／I-526E 与 I-485 的衔接见 p20，适用 7 USCIS-PM A.6(A)–(B) 的基础有效性与持续资格检查。[I-485 Instructions p10](https://www.uscis.gov/sites/default/files/document/forms/i-485instr.pdf#page=10)
- I-485 Instructions p10 Item 8 要求依赖工作邀约的职业移民主申请人在 I-140 已获批后首次递交 I-485 时随件提交 Supplement J。I-140 与 I-485 同时递交或 I-140 仍待决时可先递交 I-485，USCIS 可在裁决中要求补交。[I-485 Instructions p10 Item 8](https://www.uscis.gov/sites/default/files/document/forms/i-485instr.pdf#page=10)
- I-485 Instructions p2「Who May File Form I-485?」要求递交时实际身处美国，各移民类别另有适用条件。该递交时点也适用于使用 I-485 的 INA 209 难民与庇护调整。累计在美要求仍于裁决时核对，见 SRC-314。见 [I-485 Instructions p2](https://www.uscis.gov/sites/default/files/document/forms/i-485instr.pdf#page=2)。
- 8 U.S.C. §1255(a)(2) 要求境内调整申请人具备准入资格。一般规则要求在 I-485 递交时符合资格并持续至裁决。I-485 Instructions pp11–12 Item 10 列明需随件提交的适用法院及警方文件。见 [8 CFR §103.2(b)(1)，Demonstrating eligibility](https://www.ecfr.gov/current/title-8/section-103.2#p-103.2(b)(1))、[I-485 Instructions](https://www.uscis.gov/sites/default/files/document/forms/i-485instr.pdf#page=11)。
- 8 CFR §245.2(a)(4)(ii)(A)–(D) 与 I-485 Instructions p14「If You Leave the United States While Your Application Is Pending」规定待决期间的离境后果。无适用例外时，INA §245 申请视为放弃。例外包括事先获批的 Advance Parole 和符合规定的查验返美、维持适用 H/L/K/V 非移民身份并满足返美条件，以及按 INA §244(f)(3) 获准旅行并以 TPS 查验入境。递解程序中离境须按 §245.2(a)(4)(ii)(A) 核对。INA §209 适用难民旅行证件，Registry 适用不同的待决旅行规则，均见 p14。参见 SRC-300，8 CFR §§223.1(b)、223.2(b)(2)。[8 CFR §245.2(a)(4)(ii)](https://www.ecfr.gov/current/title-8/section-245.2#p-245.2(a)(4)(ii)) · [I-485 Instructions p14](https://www.uscis.gov/sites/default/files/document/forms/i-485instr.pdf#page=14)
- 7 USCIS-PM B.4(B)、B.6(B)–(C)、B.8(E) 分别说明合法身份维持的截止点、待决期间未经授权就业与 §245(k) 的核对口径。普通非移民身份在正确递交后到期本身不构成调整禁令。适用 §245(c)(8) 的待决申请人仍须确认就业授权。职业例外核对 §245(k) 的累计期间。法条对照 8 U.S.C. §1255(c)(2)、(7)–(8)、(k)，8 CFR §§245.1(b)(10)、274a.12(c)(9)。[7 USCIS-PM B.4](https://www.uscis.gov/policy-manual/volume-7-part-b-chapter-4) · [7 USCIS-PM B.6](https://www.uscis.gov/policy-manual/volume-7-part-b-chapter-6) · [7 USCIS-PM B.8](https://www.uscis.gov/policy-manual/volume-7-part-b-chapter-8)
- §1255(k)(1)–(2) 的适用期间从同一次相关合法入境起算。较晚截止日的合资格累计可作较早裁决日的上界。若较晚总数超过法定上限，而案卷无法确认何时越线，应核对裁决日的实际累计。见 [8 U.S.C. §1255(k)](https://uscode.house.gov/us/usc/t8/s1255/)、[7 USCIS-PM B.8(E)](https://www.uscis.gov/policy-manual/volume-7-part-b-chapter-8)。
- 8 CFR §103.2(b)(1) 分别要求递交时和裁决时满足相应条件。§245.2(a)(4)(ii)(A)–(D) 限于待决期间的离境。引擎只有日期时，按已确定的时间顺序判定。同日记录的先后若会改变结论，待核案卷。7 USCIS-PM B.8(E) 按适用合法入境后的违规日合计，递交后符合条件的未经授权就业仍计入。历史累计只能建立已覆盖期间的事实，核准所需的额外期间依记录确认。见 [8 CFR §103.2(b)(1)](https://www.ecfr.gov/current/title-8/section-103.2#p-103.2(b)(1))、[§245.2(a)(4)(ii)](https://www.ecfr.gov/current/title-8/section-245.2#p-245.2(a)(4)(ii)) 与 [7 USCIS-PM B.8(E)](https://www.uscis.gov/policy-manual/volume-7-part-b-chapter-8)。
- 8 CFR §103.2(b)(6)、(13) 涉及撤回申请、逾期不答复及缺席通知所致的程序后果。7 USCIS-PM A.6(B) 检查主申请人与衍生申请人的持续资格。亲属分类变化及合法例外见 SRC-302，8 U.S.C. §§1151(b)、(f)、1153(d)、(h)、1154(a)、(l)，及 8 CFR §205.1(a)(3)。K-1 申请的原婚姻已结束时，依 INA §245(d) 及 *Matter of Sesay*, 25 I&N Dec. 431, 439–40，核对是否已和原请愿人及时缔结善意婚姻。[8 CFR §103.2(b)](https://www.ecfr.gov/current/title-8/section-103.2#p-103.2(b)) · [8 CFR §205.1](https://www.ecfr.gov/current/title-8/section-205.1) · [EOIR，Matter of Sesay](https://www.justice.gov/sites/default/files/eoir/legacy/2014/07/25/3707.pdf)
- 其他 I-485 类别的持续条件按专门依据认定。T、U 类见 8 U.S.C. §1255(l)–(m)，8 CFR §§245.23、245.24。Diversity Visa 的签发与调整截止见 SRC-302，8 U.S.C. §1154(a)(1)(I)(ii)(II) 及 I-485 Instructions「Diversity Visa Program」。其他特别法与衍生资格参见 I-485 Instructions「Additional Instructions」。[8 CFR §245.23](https://www.ecfr.gov/current/title-8/section-245.23) · [8 CFR §245.24](https://www.ecfr.gov/current/title-8/section-245.24)
- 国务院说明 NVC 在请愿案获批后通知申请人付款和递件，即时亲属同样由 NVC 发出通知。受排期限制的申请人按适用的 Dates for Filing 和收到的 NVC 说明递件，核准用 Final Action Dates。见 [National Visa Center，What happens after USCIS sends my petition to the NVC?](https://travel.state.gov/content/travel/en/us-visas/immigrate/national-visa-center.html)、本节快照里的 USCIS《Visa Availability and Priority Dates》（两张表各管什么）。[2026 年 9 月 Visa Bulletin，Dates for Filing](https://travel.state.gov/content/travel/en/legal/visa-law0/visa-bulletin/2026/visa-bulletin-for-september-2026.html) 没有存档，上次核对 2026-11-24，只作对照；网站不收录排期日期，由用户按当月公告填写。
- 国务院的请愿类移民签证流程先由 USCIS 核准请愿，再移交 NVC 建档并发出欢迎信。C28、C31、C33、C37 与 C40 共用这一证据口径，将同一领馆案的 NVC 递件授权和 CEAC 的 DS-260 提交记录合用，确认基础请愿已获批。见 [NVC Processing，Step 2](https://travel.state.gov/content/travel/en/us-visas/immigrate/the-immigrant-visa-process/step-1-submit-a-petition/step-2-begin-nvc-processing.html)、[Online Application，Step 6](https://travel.state.gov/content/travel/en/us-visas/immigrate/the-immigrant-visa-process/step-5-collect-financial-evidence-and-other-supporting-documents/step-6-complete-online-visa-application.html)。
- 收到 NVC 通知后一年内不回应的，请愿可能被终止，优先日也会失去；两年内证明是无法控制的原因所致的，可以恢复。依据 INA 203(g)（[8 U.S.C. §1153(g)](https://uscode.house.gov/us/usc/t8/s1153/#g)，SRC-302 快照）。见 [NVC Processing，Step 2，Important Notice: Termination of Registration](https://travel.state.gov/content/travel/en/us-visas/immigrate/the-immigrant-visa-process/step-1-submit-a-petition/step-2-begin-nvc-processing.html)。
- NVC 处理适用费用后，CEAC 才开放 DS-260。提交本案各申请人的 DS-260 后才可上传其民事文件。见 [Pay Fees，Step 3](https://travel.state.gov/content/travel/en/us-visas/immigrate/the-immigrant-visa-process/step-1-submit-a-petition/step-3-pay-fees.html)、[Online Application，Step 6](https://travel.state.gov/content/travel/en/us-visas/immigrate/the-immigrant-visa-process/step-5-collect-financial-evidence-and-other-supporting-documents/step-6-complete-online-visa-application.html)、[CEAC FAQs，IV Application 与 Civil Documents 栏](https://travel.state.gov/content/travel/en/us-visas/immigrate/the-immigrant-visa-process/step-1-submit-a-petition/step-2-begin-nvc-processing/ceac-faqs.html)。
- DS-260 在领事面谈时经宣誓或确认和生物识别签名后正式提出。行政审查可能使核准裁决晚于面谈日。见 [22 CFR §42.67(a)(3)，Oath and signature on Form DS-260](https://www.ecfr.gov/current/title-22/section-42.67#p-42.67(a)(3))、[Online Application，Step 6](https://travel.state.gov/content/travel/en/us-visas/immigrate/the-immigrant-visa-process/step-5-collect-financial-evidence-and-other-supporting-documents/step-6-complete-online-visa-application.html)、[After the Interview，Administrative Processing](https://travel.state.gov/content/travel/en/us-visas/immigrate/the-immigrant-visa-process/step-10-prepare-for-the-interview/step-12-after-the-interview.html)。
- NVC 审完签证申请、适用的 I-864 和支持文件，才发 documentarily complete 通知。适用的法庭、监狱及警方记录在递件阶段收集。见 [Submit Documents，Documentarily Complete](https://travel.state.gov/content/travel/en/us-visas/immigrate/the-immigrant-visa-process/step-8-scan-collected-documents/step-9-upload-and-submit-scanned-documents.html)、[Civil Documents，Court and Prison Records、Police Certificates](https://travel.state.gov/content/travel/en/us-visas/immigrate/the-immigrant-visa-process/step-5-collect-financial-evidence-and-other-supporting-documents/step-7-collect-civil-documents.html)。
- CEAC 的必需民事文件有缺件时无法递交。国别互惠表（Reciprocity Table）列为无法取得的文件不用递交。因其他原因拿不到的，须写明说明随其他文件一起提交，由领事官员在面谈时决定签发前是否仍须取得。见 [Civil Documents，Important Notice on Missing Documents](https://travel.state.gov/content/travel/en/us-visas/immigrate/the-immigrant-visa-process/step-5-collect-financial-evidence-and-other-supporting-documents/step-7-collect-civil-documents.html)、[Submit Documents，Step 9](https://travel.state.gov/content/travel/en/us-visas/immigrate/the-immigrant-visa-process/step-8-scan-collected-documents/step-9-upload-and-submit-scanned-documents.html)、[Civil Documents FAQs，I can’t get one of the required civil documents、The “Submit” button isn’t working](https://travel.state.gov/content/travel/en/us-visas/immigrate/civil-documents-faq.html)。

任务 150（2026-11-29）刷新快照，此前版本：`2026-11-23-us-usc-8usc1255.html`。uscode.house.gov 页面新增 Chapter／Subchapter／Part 面包屑导航，版本行由 Public Law 119-142（2026-11-10）变为 119-149（2026-11-23）；所引条文、注释与修订记录的文字逐段比对无变化，规则不受影响。

## SRC-310 境内调整身份的裁量

- `policy-sources/2026-05-21-us-pm-602-0199-aos-discretion.pdf` → <https://www.uscis.gov/sites/default/files/document/memos/PM-602-0199-AdjustmentOfStatusAndDiscretion-20260521.pdf>
- `policy-sources/2026-12-29-us-pm-v7-a-ch10.html` → <https://www.uscis.gov/policy-manual/volume-7-part-a-chapter-10>，2026-12-29 刷新（任务 292，176,995 字节）：手册目录里第 1 卷 Part A 由 Public Services 改名 General Services，本章正文未变。此前版本：`2026-12-09-us-pm-v7-a-ch10.html`（sha256 `f37e7bb75a7210288b5708daa7d7f0b2e0d48142b2ece67713539c9761c67e66`），该版 2026-12-13 刷新（176,626 字节）：更新记录 Affected Sections 列表中的章节标题改名，手册正文未变。此前版本：`2026-11-23-us-pm-v7-a-ch10.html`。

任务 150（2026-11-29）：uscis.gov 把 policy alert／Policy Manual 更新 PDF 移到新路径，旧地址 404；按 [Policy Memoranda](https://www.uscis.gov/laws-and-policy/policy-memoranda)（含第 2 页）与 [Policy Manual Updates](https://www.uscis.gov/policy-manual/updates) 页面上的链接改登记新地址。新地址返回的文件与原快照逐字节相同（SHA-256 一致），快照不变。PM-602-0199 现为 `memos/PM-602-0199-AdjustmentOfStatusAndDiscretion-20260521.pdf`。

## SRC-311 不予入境、非法居留、犯罪与安全

- 现行 eCFR 文档 [8 CFR §212.7](https://www.ecfr.gov/current/title-8/section-212.7) 的 [§212.7(c)(9)(iv)](https://www.ecfr.gov/current/title-8/section-212.7#p-212.7(c)(9)(iv)) 见下列 Part 212 XML 快照同条，定位州卫生部门请求的 J-1 豁免未完成服务的情形。

- `policy-sources/2026-11-29-us-usc-8usc1182.html` → <https://uscode.house.gov/us/usc/t8/s1182/>
- `policy-sources/2026-11-19-us-ecfr-8cfr-part212.xml` → <https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-8.xml?part=212>
- `policy-sources/2026-09-23-us-pa-criminal-inadmissibility.pdf` → <https://www.uscis.gov/sites/default/files/document/policy-manual-updates/20260923-CriminalInadmissibility.pdf>
- 8 U.S.C. §1182(a) 规定签证及准入资格。§1182(a)(9)(B)(i)(I)–(II) 的非法居留禁令按离境后再次寻求入境的时点核对。领馆路径按裁决日核对是否届满，NVC 材料递交条件见 SRC-309 Submit Documents Step 9。
- C40 其他事由清单对应 8 U.S.C. §1182(a)(5)(A)–(C)、(6)(A)(i)、(6)(B)、(6)(D)–(G)、(7)(A)、(8)(A)–(B)、(9)(A) 及 (10)(A)–(E)。虚假陈述、虚称美国公民、非法居留及非法再入境由独立答案核对。逐项结论可按整条条款提供，单一子条款结论仅覆盖该子条款。
- §1182(a)(4)(E)(i) 排除 VAWA 自请人的公共负担事由。USCIS 对已获批 VAWA 自请人的境内调整按已免除 (6)(A)(i) 的未经查验入境事由处理。(9)(B)(iii)(IV) 的非法居留例外要求证实虐待或极端残酷与违反非移民签证条件之间有实质联系。(9)(C)(iii) 的非法再入境豁免须单独获准，欺诈／虚假陈述可按 §1182(i) 申请个案豁免。见 [Form I-601 Instructions pp14–15，Approved VAWA Self-Petitioners](https://www.uscis.gov/sites/default/files/document/forms/i-601instr.pdf#page=14)。
- 8 U.S.C. §1182(a)(2)(A)(ii)(I) 的未成年 CIMT 例外在领馆审查中以正式签证申请日核对，从犯罪或获释（取较晚者）起须超过法定期限。§1182(a)(3)(D)(iii)(I)–(II) 的原党籍例外以正式申请日核对期限，并要求没有安全威胁。境内调整的原党籍期限以 I-485 收件日核对。见 [8 U.S.C. §1182](https://uscode.house.gov/us/usc/t8/s1182/)、[9 FAM 302.3-2(B)(7)，Minor Exception](https://fam.state.gov/FAM/09FAM/09FAM030203.html)、[8 USCIS-PM F.3，Past Membership 与注 63](https://www.uscis.gov/policy-manual/volume-8-part-f-chapter-3)。
- `policy-sources/2026-12-27-us-9fam302.3.html` → <https://fam.state.gov/FAM/09FAM/09FAM030203.html>（任务 281 首次归档，149,175 字节）。302.3-2(B)(7) a：犯罪时未满 18 岁，且犯罪与获释都在申请签证和申请入境之前超过 5 年；b：不止一项 CIMT 定罪的不适用。与上一条的说法相符。
- `policy-sources/2026-11-24-us-9fam504.8.html` → <https://fam.state.gov/FAM/09FAM/09FAM050408.html>。签证裁决官完成确定签发资格所需的安全核查。见 [9 FAM 504.8-3，Clearing Immigrant Visa Applicants](https://fam.state.gov/FAM/09FAM/09FAM050408.html#M504_8_3)。
- `policy-sources/2026-12-18-us-pm-v8-o-ch5.html` → <https://www.uscis.gov/policy-manual/volume-8-part-o-chapter-5>，2026-12-21 登记（任务 249，147,032 字节，Current as of December 18, 2026）：8 USCIS-PM O.5 "Determining Inadmissibility"，由 PA-2026-21 新增。
- `policy-sources/2026-12-18-us-pa-unlawful-presence.pdf` → <https://www.uscis.gov/sites/default/files/document/policy-manual-updates/20261218-UnlawfulPresence.pdf>，2026-12-21 登记（任务 249，2 页，316,998 字节）：Policy Alert PA-2026-21 "Unlawful Presence Grounds of Inadmissibility"（2026-12-18）。p1 写明即日生效，适用于发布日待决及之后递交的申请；p1 "Policy Highlights" 概括下列第 1–2 点，p2 概括第 4 点，p2 "Summary of Changes" 列出同时改写的 3 B.12(B)、7 B.2(A)(5)、7 M.3(B)(2)。
- 持 advance parole 或 TPS 旅行许可离境与 §1182(a)(9)(B)(i) 的禁令（8 USCIS-PM O.5(B)；日期参数 `unlawfulPresence.authorizedTravelCountsFrom`，C40 按离境日和问卷所答的旅行文件判断）：
  1. BIA 2026-08-13 的 Matter of Delcarmen-Lara, 29 I&N Dec. 830 推翻 Matter of Arrabally and Yerrabelly, 25 I&N Dec. 771 (BIA 2012)，只适用于其后的离境（O.5(B)(3)）。
  2. 2026-08-14 当天及以后离境、离境前已取得 advance parole 文件（不论依据）或 TPS 旅行许可（TPS travel authorization document）的，也是离境，3 年与 10 年两档都适用（O.5(B)(1)、(B)(3)）。
  3. 2026-08-14 之前持这两种文件离境的，不算离境，两档都不触发（O.5(B)(3) 的对照表与例子：2026-04-06 递交 I-485、非法居留 399 天）。
  4. 持难民旅行证件（refugee travel document）离境的，不论日期都算离境（O.5(B)(4)）。
  5. 在法定期间内递交 I-485 即为再次寻求入境；裁决时期间已过，该申请仍不准入（O.5(B) 脚注 3、5）。原文说的是调整身份申请，没有限于 INA 245，所以 INA 245 与 INA 209 的核准都要看收件日的结论。庇护者离境后再次寻求入境同样会触发禁令，可用 INA 209(c) 或 Form I-602 豁免（SRC-314，7 USCIS-PM M.3(B)(2)）；INA 209 的核准按裁决时的豁免结论计。

任务 150（2026-11-29）刷新快照，此前版本：`2026-11-23-us-usc-8usc1182.html`。uscode.house.gov 页面新增 Chapter／Subchapter／Part 面包屑导航，版本行由 Public Law 119-142（2026-11-10）变为 119-149（2026-11-23）；所引条文、注释与修订记录的文字逐段比对无变化，规则不受影响。

## SRC-312 体检、疫苗与 I-693 有效性

- `policy-sources/2026-11-19-us-ecfr-42cfr-part34.xml` → <https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-42.xml?part=34>
- `policy-sources/2025-06-11-us-pa-i693-validity.pdf` → <https://www.uscis.gov/sites/default/files/document/policy-manual-updates/20250611-I-693Validity.pdf>
- `policy-sources/2026-11-24-us-i693.html` → <https://www.uscis.gov/i-693>
- Form I-693 页首明确规定 2024-12-02 起将所需 I-693 或部分疫苗记录随 I-485 递交。PA-2025-08 p2 记载 2024-12-10 发布含该要求的 I-485 改版，并说明此前曾在递交后以 RFE 补取材料。两日期分别用于随件要求生效和改版发布。PA-2025-08 对个案绑定有效性的更新自 2025-06-11 起适用于待决或新递交的案件。
- PA-2025-08 pp1–2 说明 USCIS 可在裁决时要求新的 I-693，即使已随件递交的原件仍有效。原件按适用的 I-485 收件要求核对，补交版本按裁决时的个案有效性核对。见 [PA-2025-08](https://www.uscis.gov/sites/default/files/document/policy-manual-updates/20250611-I-693Validity.pdf)。
- 旧版 I-485 Instructions 的 Item 10 允许随 I-485 交体检报告或在递交后补交。按该时点，待确认的体检报告、Class A 健康结论和疫苗记录均在核准时核对。见 [2022 年版 I-485 Instructions，Item 10](https://www.uscis.gov/sites/default/files/document/forms/Version_Preliminar_Edicion_12-23-22_USCIS_RECHAZARA_EL_FORMULARIO_SI_SE_PRESENTA_ANTES_DEL_12-23-22_Instrucciones_del_Formulario_I-485.pdf)。
- `policy-sources/2026-11-23-us-pm-v8-b-ch9.html` → <https://www.uscis.gov/policy-manual/volume-8-part-b-chapter-9>
- `policy-sources/2026-11-23-us-i693instr.pdf` → <https://www.uscis.gov/sites/default/files/document/forms/i-693instr.pdf>
- I-693 Instructions pp7–8，FAQ Items 1–5 分别说明一般完整体检和难民、特定庇护衍生申请人、K 签证持有人以及符合条件的 Operation Allies Welcome 入境者可沿用境外体检的情形。适用时，部分 I-693 含 Parts 1–5、7、10。是否仍需部分表取决于适用类别和境外记录。见 [I-693 Instructions FAQ](https://www.uscis.gov/sites/default/files/document/forms/i-693instr.pdf#page=7)。
- `policy-sources/2026-12-27-us-9fam302.2.html` → <https://fam.state.gov/FAM/09FAM/09FAM030202.html>，2026-12-27 刷新（任务 281，209,893 字节）：只有标记不同，文字没有变。此前版本：`2026-11-23-us-9fam302.2.html`（sha256 `2e232490a4bb30f03b1e119c6106af17f691323bda7fd1560dd1ca8888e105dc`）。
- 下列 3 份国务院页面 2026-12-22 由用户在浏览器里存回，下面两条说法逐条对照过，都相符（任务 267）。
- `policy-sources/2026-12-22-us-state-step-10-prepare-interview.html` → <https://travel.state.gov/content/travel/en/us-visas/immigrate/the-immigrant-visa-process/step-10-prepare-for-the-interview.html>（100,029 字节）
- `policy-sources/2026-12-22-us-state-step-10-appointment.html` → <https://travel.state.gov/content/travel/en/us-visas/immigrate/the-immigrant-visa-process/step-10-prepare-for-the-interview/appointment.html>（104,845 字节）
- `policy-sources/2026-12-22-us-state-step-11-interview.html` → <https://travel.state.gov/content/travel/en/us-visas/immigrate/the-immigrant-visa-process/step-10-prepare-for-the-interview/step-11-applicant-interview.html>（101,921 字节）
- 国务院要求在 NVC 发出面谈通知后安排指定医生体检，体检和疫苗都要在面谈日之前做完。面谈阶段带照片和已递交的民事文件正本或认证副本。见 [Appointment，Medical Examination、What Do I Need to Bring to the Interview](https://travel.state.gov/content/travel/en/us-visas/immigrate/the-immigrant-visa-process/step-10-prepare-for-the-interview/appointment.html)、[Prepare for the Interview，Step 10](https://travel.state.gov/content/travel/en/us-visas/immigrate/the-immigrant-visa-process/step-10-prepare-for-the-interview.html)。
- 领事官员在面谈后决定是否符合签证资格。NVC 确认所需资料齐备后再安排面谈，具体安排取决于签证名额及领馆提供的档期。见 [Applicant Interview，Step 11](https://travel.state.gov/content/travel/en/us-visas/immigrate/the-immigrant-visa-process/step-10-prepare-for-the-interview/step-11-applicant-interview.html)、[Submit Documents，Documentarily Complete](https://travel.state.gov/content/travel/en/us-visas/immigrate/the-immigrant-visa-process/step-8-scan-collected-documents/step-9-upload-and-submit-scanned-documents.html)。

## SRC-313 DHS 公共负担与领馆 FAM 对照

- `policy-sources/2026-07-20-us-fr-2026-14539-public-charge.html` → <https://www.federalregister.gov/documents/full_text/html/2026/07/20/2026-14539.html>
- `policy-sources/2026-08-18-us-pa-public-charge.pdf` → <https://www.uscis.gov/sites/default/files/document/policy-manual-updates/20260818-PublicChargeFinalRule.pdf>
- `policy-sources/2026-11-23-us-pm-v8-g-ch11.html` → <https://www.uscis.gov/policy-manual/volume-8-part-g-chapter-11>
- `policy-sources/2026-11-23-us-9fam302.8.html` → <https://fam.state.gov/FAM/09FAM/09FAM030208.html>
- 境内调整适用的 DHS 公共负担规则按 I-485 邮戳或电子递交日期确定。跨生效日待决的案件按适用的递交日期口径裁决。见 [91 FR 45324，DATES 与 § I.D，Implementation](https://www.govinfo.gov/content/pkg/FR-2026-07-20/pdf/2026-14539.pdf)。
- `policy-sources/2026-11-24-us-i485.pdf` → <https://www.uscis.gov/sites/default/files/document/forms/i-485.pdf>。91 FR 45408 第 M 节确认法定豁免继续适用，并以 USCIS Policy Manual 和表单提供豁免清单。领馆适用 9 FAM 302.8-2(B)(6) 的豁免及其中的 I-864 例外。见 [Form I-485 p18，Part 9 Item 56](https://www.uscis.gov/sites/default/files/document/forms/i-485.pdf#page=18)、[9 FAM 302.8-2(B)(6)](https://fam.state.gov/FAM/09FAM/09FAM030208.html#M302_8_2_B_6)。

Form I-485 Part 9 Item 56 列出的境内调整公共负担豁免类别如下。

- VAWA 自请人、SIJ、符合条件的阿富汗或伊拉克国民、庇护者、难民。
- INA §245(m) 的 U 类调整。按其他依据调整的申请人须在递交和裁决时均持有效 U 身份。
- INA §245(l) 的 T 类调整。按其他依据调整的申请人须在递交和裁决时持有效 T 身份，或有仍待决且已具备初步资格的 I-914。
- Cuban Adjustment Act、该法下遭虐待的配偶或子女、Haitian Refugee Immigration Fairness Act 的衍生身份、该法下遭虐待的衍生配偶或子女、IRCA §202 的古巴和海地入境者。
- Lautenberg 假释入境者、Foreign Operations, Export Financing, and Related Programs 法案下符合条件的越南／柬埔寨／老挝国民、INA §249 下自 1972 年 1 月 1 日前持续居住的 Registry 申请人、Amerasian Homecoming Act、符合条件的波兰或匈牙利假释入境者。
- NACARA §203 的尼加拉瓜及其他中美洲申请人、INA §289 下出生于加拿大的美国印第安人或法定 Texas Band of Kickapoo Indians 成员、FY2020 NDAA §7611 的 Liberian Refugee Immigration Fairness 申请人。

任务 150（2026-11-29）：uscis.gov 把 policy alert／Policy Manual 更新 PDF 移到新路径，旧地址 404；按 [Policy Memoranda](https://www.uscis.gov/laws-and-policy/policy-memoranda)（含第 2 页）与 [Policy Manual Updates](https://www.uscis.gov/policy-manual/updates) 页面上的链接改登记新地址。新地址返回的文件与原快照逐字节相同（SHA-256 一致），快照不变。2026-08-18 Policy Alert 现为 `policy-manual-updates/20260818-PublicChargeFinalRule.pdf`。

## SRC-314 难民、庇护调整身份与 INA 209(c)

- `policy-sources/2026-11-29-us-usc-8usc1159.html` → <https://uscode.house.gov/us/usc/t8/s1159/>
- `policy-sources/2026-11-19-us-ecfr-8cfr-part209.xml` → <https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-8.xml?part=209>
- `policy-sources/2026-11-23-us-pm-v7-l-ch2.html` → <https://www.uscis.gov/policy-manual/volume-7-part-l-chapter-2>
- `policy-sources/2026-11-23-us-pm-v7-l-ch3.html` → <https://www.uscis.gov/policy-manual/volume-7-part-l-chapter-3>
- `policy-sources/2026-12-29-us-pm-v7-m-ch2.html` → <https://www.uscis.gov/policy-manual/volume-7-part-m-chapter-2>，2026-12-29 刷新（任务 292，134,696 字节）：手册目录里第 1 卷 Part A 由 Public Services 改名 General Services，本章正文未变。此前版本：`2026-12-09-us-pm-v7-m-ch2.html`（sha256 `53e505179f47e07bd0965995489f41dfe6281dab37bf8038ee91b47c4753c10a`），该版 2026-12-13 刷新（134,327 字节）：更新记录 Affected Sections 列表中的章节标题改名，手册正文未变。此前版本：`2026-11-23-us-pm-v7-m-ch2.html`。
- `policy-sources/2026-12-29-us-pm-v7-m-ch3.html` → <https://www.uscis.gov/policy-manual/volume-7-part-m-chapter-3>，2026-12-29 刷新（任务 292，129,136 字节）：手册目录里第 1 卷 Part A 由 Public Services 改名 General Services，本章正文未变。此前版本：`2026-12-18-us-pm-v7-m-ch3.html`（sha256 `723997c5d2e299774a424b236033faaf5868f57b031f7679f3628be82de34b3a`），该版 2026-12-21 刷新（任务 248，129,135 字节，Current as of December 18, 2026）：Policy Alert PA-2026-21（2026-12-18）改写 M.3(B)(2) Unlawful Presence Considerations，删去 BIA 2012 年 Matter of Arrabally and Yerrabelly（持 advance parole 出境不触发非法居留禁令）一句，改为出境可能触发 3 年或 10 年禁令、官员可考虑豁免，脚注改引 Matter of Delcarmen-Lara, 29 I&N Dec. 830 (BIA 2026)；另加脚注说明待决的 Form I-730，其余脚注顺延，更新记录新增该 Policy Alert。所引 M.3(A) 与豁免部分文字未变；持 advance parole 或 TPS 旅行许可离境怎样判断见 SRC-311（8 USCIS-PM O.5(B)(3)，任务 249）。此前版本：`2026-12-09-us-pm-v7-m-ch3.html`（sha256 `44caeb722799e920e9141ddda06dc99990c4dce57c1d720816452434c20c734a`；2026-12-13 刷新，128,041 字节：更新记录 Affected Sections 列表中的章节标题改名，手册正文未变）、`2026-11-23-us-pm-v7-m-ch3.html`。
- 8 U.S.C. §1159(c) 及 7 USCIS-PM L.3(A)、M.3(A) 对难民和庇护调整排除 §1182(a)(4)、(5)、(7)(A)。同法允许对其他适用事由作个案豁免，其中毒品贩运 (2)(C) 及指定安全事由 (3)(A)、(B)、(C)、(E) 除外。
- 难民调整要求难民身份未被终止。庇护调整在裁决时核对是否仍符合难民定义，或仍具备主庇护人的合资格配偶／子女关系，以及是否已在外国稳定安置。另核对累计在美时间与相应例外。SRC-314，8 U.S.C. §1159(a)–(b)、7 USCIS-PM L.2(B)–(E)、M.2(A)–(E)。[7 USCIS-PM L.2](https://www.uscis.gov/policy-manual/volume-7-part-l-chapter-2) · [7 USCIS-PM M.2](https://www.uscis.gov/policy-manual/volume-7-part-m-chapter-2)
- [Form I-602，Where to File](https://www.uscis.gov/i-602) 规定与 I-485 同件时邮寄，I-485 已递交时送相应审理办公室。

任务 150（2026-11-29）刷新快照，此前版本：`2026-11-10-us-usc-8usc1159.html`。uscode.house.gov 页面新增 Chapter／Subchapter／Part 面包屑导航，版本行由 Public Law 119-142（2026-11-10）变为 119-149（2026-11-23）；所引条文、注释与修订记录的文字逐段比对无变化，规则不受影响。

## SRC-315 军人入籍 INA 328、329

- `policy-sources/2026-11-29-us-usc-8usc1439.html` → <https://uscode.house.gov/us/usc/t8/s1439/>
- `policy-sources/2026-11-29-us-usc-8usc1440.html` → <https://uscode.house.gov/us/usc/t8/s1440/>
- `policy-sources/2026-11-19-us-ecfr-8cfr-part328.xml` → <https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-8.xml?part=328>
- `policy-sources/2026-11-19-us-ecfr-8cfr-part329.xml` → <https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-8.xml?part=329>
- `policy-sources/2026-11-23-us-pm-v12-i-ch2.html` → <https://www.uscis.gov/policy-manual/volume-12-part-i-chapter-2>
- `policy-sources/2026-12-09-us-pm-v12-i-ch3.html` → <https://www.uscis.gov/policy-manual/volume-12-part-i-chapter-3>，2026-12-13 刷新（217,556 字节）：更新记录 Affected Sections 列表中的章节标题改名，手册正文未变。此前版本：`2026-11-23-us-pm-v12-i-ch3.html`。
- [Naturalization Through Military Service，Application Process](https://www.uscis.gov/military/naturalization-through-military-service) 允许军人纸交或网申 N-400，并说明在役 N-426 与离役 DD-214／NGB-22 的证明方式。

任务 150（2026-11-29）刷新快照，此前版本：`2026-11-10-us-usc-8usc1439.html`、`2026-11-23-us-usc-8usc1440.html`。uscode.house.gov 页面新增 Chapter／Subchapter／Part 面包屑导航，版本行由 Public Law 119-142（2026-11-10）变为 119-149（2026-11-23）；所引条文、注释与修订记录的文字逐段比对无变化，规则不受影响。

## SRC-316 USCIS 费用与减免表

- `policy-sources/2026-11-30-us-g1055.pdf` → <https://www.uscis.gov/sites/default/files/document/forms/g-1055.pdf>
- `policy-sources/2026-12-03-us-i912instr.pdf` → <https://www.uscis.gov/sites/default/files/document/forms/i-912instr.pdf>，2026-12-22 刷新（任务 263，12 页，495,933 字节）为 12/03/26 版，表格有效期至 12/31/2029。与 07/22/25 版逐字比对：适用表格（Forms Eligible for Fee Waiver，pp1–2）、资检福利（Part 4，pp5–6）、收入不超过贫困线 150%（Part 5，pp6–9）、经济困难（Part 6，pp9–10）的条件和页码都没变；改动只在收入一项改称 adjusted gross income、网址写法、依据条文与隐私声明。此前版本：`2026-11-23-us-i912instr.pdf`（07/22/25 版，sha256 `d1cb9f27aedd1102666cfd58c9e1b28cfbbf8277376422f193ab6cfa43274de3`）。
- `policy-sources/2026-11-19-us-ecfr-8cfr-part106.xml` → <https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-8.xml?part=106>
- 费用减免与 N-400 减费用哪天的贫困线：8 CFR 106.1(f)(4) 指 HHS 在 Federal Register 更新的指引，106.3(a)(1)(ii) 写按递交时（"at the time of filing"），106.2(b)(3)(ii) 的 N-400 减费引用同一指引，都没有写延后换表。I-912 说明 12/03/26 版 p6、N-400 说明 01/30/26 版 p27（SRC-082）同样写按递交时。
- G-1055 edition 11/30/26 p32 的 N-336 行列明适格 I-912 豁免为 USD 0。
- 新版物理页码：p2 USCIS Immigrant Fee，pp2–3 区域中心 Integrity Fund 年费（按财政年度），p4 G-325R，p6 I-90，p10 I-130／I-131A，p11 I-140，pp16–18 I-485，p18 I-526／I-526E（含首次递交的诚信基金费及修订费），p19 I-527，p24 I-751，p27 I-829，pp29–30 I-907，p32 N-336／N-400，p42 起 Appendix B。申请费生效日与邮戳见 SRC-318 DATES。此前版本：`2026-11-23-us-g1055.pdf`（edition 11/19/26）。

## SRC-317 领馆办理费用

- `policy-sources/2026-11-19-us-ecfr-22cfr22.1.xml` → <https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-22.xml?section=22.1>
- 22 CFR §22.1 第 35(a) 项 *Determining Returning Resident Status* 对应 DS-117，费用 USD 180。第 32–34 项对应其他移民签证服务。

## SRC-318 EB-5 费用与 I-829 家属递交最终规则

- `policy-sources/2026-09-30-us-fr-2026-20016-eb5-fee-rule.txt` → <https://www.federalregister.gov/documents/full_text/text/2026/09/30/2026-20016.txt>
- `policy-sources/2026-09-30-us-fr-2026-20016-eb5-fee-rule.pdf` → <https://www.govinfo.gov/content/pkg/FR-2026-09-30/pdf/2026-20016.pdf>（46 页，含文本版略去的图表）。
- 91 FR 61940 DATES：规则自 2026-11-30 生效，新申请费按该日及此后邮戳适用。61942–61943 Table 1 列新旧费用。61984 8 CFR 106.2(d)(1)–(4) 定位申请人费率。I-527 是特定旧版 I-526 的修订表，费用 USD 10,330（SRC-316 edition 11/30/26 物理 p19 的 I-527 行金额一致，行标题末尾误印为 I-527，适用对象以 8 CFR 106.2(d)(3) 为准）。
- 91 FR 61958–61959 IV.E.2、61985 8 CFR 216.6(a)(1)(ii) 及 (A)–(D)：家属未列入投资人的 I-829 时按投资人窗口递交，投资人身故或未递交时按其原本应适用的窗口。书面晚递理由与纸件收件仍见 SRC-079 §1186b(d)(2)、SRC-081 Vol 1 Part B Ch 6(E)。

## SRC-319 H.R. 1 基准费率、FY2027 调整与假释费触发规则

- `policy-sources/2026-04-29-us-fr-2026-08333-hr1-fees.html` → <https://www.federalregister.gov/documents/full_text/html/2026/04/29/2026-08333.html>
- `policy-sources/2026-10-01-us-fr-2026-20187-hr1-fees-fy2027.html` → <https://www.federalregister.gov/documents/full_text/html/2026/10/01/2026-20187.html>
- `policy-sources/2026-12-01-us-fr-2025-19564-parole-fee.html` → <https://www.federalregister.gov/documents/full_text/html/2025/10/16/2025-19564.html>
- 91 FR 62540 DATES、62541–62542 费率表及 III 区分随表缴纳的收费与费率调整。庇护待决年费见 SRC-316 11/30/26 版物理 p19 及 91 FR 22957–22959 IV.C，按 USCIS 个别通知缴纳。假释费见 SRC-316 Appendix B 物理 pp49–50 与 90 FR 48318 III–IV，实际获准假释时触发。III 第 7 项（`#p-34`）及 Appendix B 第 7 项核对本次临时旅行后返美获准假释时是否为依据 INA §245 合法提出调整身份申请的人。USCIS 审理的境内假释或重新假释可先通知有条件批准，缴费后才最终获准。
- 90 FR 48317 DATES（`#p-4`）和 48318 III（`#p-26`）：H.R. 1 假释费自 2025-10-16 生效，以本次假释实际获准并生效的日期为准。生效日前递交或待审的申请，如实际在生效日当天或之后获准，仍按公告核对费用及法定例外。

### 任务 86 交叉核对

- SRC-079 复用 INA 101(a)(13)(C)、101(f)、216、216A、316、319(a)。SRC-080 复用 8 CFR 211.1、211.3、216、316、319、334。SRC-290 卷 12 G.2(A)–(C) 区分递交日前同住及持续到宣誓的有效婚姻与配偶公民身份。SRC-082 复用原 N-400 与 I-751 时间来源。
- SRC-298 的取消条件手册为卷 6 G.7，G.5 是区域中心项目表。旧投资期规则与 RIA 后投资规则分别按原始移民申请递交日使用。
- SRC-304 使用 HHS 地区指引与 USCIS 地区表。I-864P 同页首个未标地区表的旧值未采用。
- SRC-312 使用 USCIS 与联邦法规快照确认体检和疫苗要求。CDC 技术指引的独立原始抓取受阻，个别年龄／剂量交医师核对。
- SRC-314 的 7 USCIS-PM L.2(B) 与 M.2(A) 在裁决时核对一年实际在美。SRC-315 的 12 USCIS-PM I.3 表将二战指定期列至 1946-12-31。
- SRC-316 的 G-1055（11/19/26，物理页码）：p2 USCIS Immigrant Fee，p4 G-325R，p5 I-90，p9 I-130 / I-131A，p10 I-140，pp15–16 I-485，p17 I-526 / I-526E，p22 I-751，p26 I-829，pp27–28 I-907，p30 N-336 / N-400，Appendix B 为 I-131 与口岸假释费。N-336 明列纸申及网申两种金额。SRC-318 最终规则将 EB-5 新费应用于生效日及之后邮戳件。SRC-319 91 FR 62541–62542 区分庇护续期工卡加收费与假释／TPS 续期加收费，二者在该次调整均未上涨。

## SRC-835 CDC 埃博拉入境暂停命令

- `policy-sources/2026-12-14-us-fr-2026-25288.pdf` → <https://www.govinfo.gov/content/pkg/FR-2026-12-14/pdf/2026-25288.pdf>
- `policy-sources/2026-12-10-us-cdc-evd-order.html` → <https://www.cdc.gov/port-health/legal-authorities/evdorder.html>（CDC 命令页，2026-12-10 更新，52,580 字节）
- PDF 共 7 页，物理页 p<N> 对应 91 FR 82243+N。
- 对象（II，p3）：21 天内离开或身处刚果（金）、乌干达、南苏丹的人，不看国籍，永久居民在内。p2 对意见的答复写明按启程赴美前的 21 天算。例外（II，p3）：美国公民与国民；美军、海外美国政府人员及相关人员、配偶子女（须有保证）；海关官员经主管批准的个案例外；CDC 经公共卫生评估给予的例外。
- 期限（SUMMARY、DATES，p1；V，pp6–7）：2026-12-10 17:00 EST 起 30 天，到 2027-01-09 16:59 EST。SUMMARY 把截止年份误印为 2026，"Saturday, January 9" 与 30 天都对应 2027 年。
- 沿革（p1）：首道命令 2026-05-18 签发，05-22 修订后不再豁免永久居民，06-21、07-13、08-12、09-11、10-11、11-10、12-10 各续一次。CDC 命令页列出历次命令，出了新命令会更新，提示里的链接也指向它。
- 引擎只在返美审查（C20）与领馆程序的入境暂停（ENTRY-SUSPENSION）加提示，不参与判断。参数 `cdcEntryOrder`，见 PD-685。

## SRC-836 Executive Order 14442

- `policy-sources/2026-12-15-us-fr-2026-25588.pdf` → <https://www.govinfo.gov/content/pkg/FR-2026-12-15/pdf/2026-25588.pdf>
- PDF 共 2 页，p1 = 91 FR 82959。§3(a)（p1）：审理赴美签证时，领事官考虑申请人有无实施、煽动、教唆、威胁，或以其他方式鼓励、主张、认可、支持所列八类行为或观点。§3(b)（p2）：审理移民签证时，考虑申请人是否对美国的公民、文化、政府、机构或建国原则抱有敌意（animus）。§4（p2）：USCIS 在符合现行法律的范围内，按本令目标调整 INA 103(a)(3)、245(a) 的指引。
- 2026-12-22 查 USCIS 政策手册更新页、备忘录页与新闻页，没有落实 §4 的指引。国务院 travel.state.gov 同日存回的 15 页签证流程页（SRC-300、309、312、650、659）没有提到这份行政令。国务院手册第 9 卷的[变更清单](https://fam.state.gov/Volumes/Changes/09FAM) 2026-12-27 查，最近一次是 2026-11-25（CT:VISA-2202，只改一个国名），没有落实 §3 的改动；国务院的新闻页没有核对到，§3 怎样执行仍不清楚。

## SRC-837 USCIS 地址变更指引 PA-2026-19

- `policy-sources/2026-12-09-us-pa-change-of-address.pdf` → <https://www.uscis.gov/sites/default/files/document/policy-manual-updates/20261209-ChangeOfAddress.pdf>
- PDF 共 7 页，pp4–7 是 1 USCIS-PM A.10 的新文本，2027-01-08 生效。A.10(D)（p7）：USCIS 只认申请人按规定方式直接提供的地址；从邮局（USPS）等其他机构收到的改址通知，不用来寄信、更新系统，也不算履行向 USCIS 报备的义务。A.10(A)–(C)（pp4–6）：网上（USCIS 账户、E-COA）或邮寄 AR-11 报备，搬家后 10 天内。罚则（p1 脚注 4）与参数 `address` 一致。

## SRC-838 USCIS 特殊移民青少年调整身份指引 PA-2026-18

- `policy-sources/2026-11-20-us-pa-sij-adjustment.pdf` → <https://www.uscis.gov/sites/default/files/document/policy-manual-updates/20261120-SIJAdjustment.pdf>
- PDF 共 4 页，发布即生效，适用于待决及之后递交的申请（p1）。pp1–2：依 SIJ 调整身份的，除满足其他条件外，也须获有利裁量。C35 对 INA 245 的调整一律核对裁量，结论不变，只补出处。

## SRC-839 EB-5 拟议规则（2026-07-02）

- `policy-sources/2026-07-02-us-fr-2026-13392.pdf` → <https://www.govinfo.gov/content/pkg/FR-2026-07-02/pdf/2026-13392.pdf>
- PDF 共 127 页，物理页 p<N> 对应 91 FR 40675+N。p27（40702）脚注 57：投资额 2027-01-01 起按 CPI-U 自 2022-01-01 至调整日的变化自动调整，DHS 定案时再决定是否写入调整后的数额。p28（40703）：向下取整到 5 万美元，在 Federal Register 公布，USCIS 网站同时更新；TEA 与基建为标准额的 75%。
- 拟议规则没有生效，不作规则依据，只用于 PD-264。

## SRC-865 国务院 75 国移民签证暂停签发公告

- `policy-sources/2026-12-27-us-state-iv-75-countries.html` → <https://travel.state.gov/en/newsroom/visas/2026/immigrant-visa-processing-updates-for-nationalities-at-high-risk-of-public-benefits-usage.html>（144,813 字节），2026-12-27 由用户在浏览器里存回（任务 286）。
- 第 1 段：按 CLINIC et al. v. Rubio, et al. 一案的法院命令，2026 年 1 月对 75 国国民暂停签发移民签证的做法，自 2026-08-21 起不再有效。第 2 段：国务院正在全面复审所有筛查与审查政策。第 3 段：2026-01-21 起暂停，后面列出国名，数过正好 75 国。
- 后面的 FAQ 仍是暂停期间的说明：名单国家的国民可以照常递交申请、参加面谈；持名单以外国家有效护照的双重国籍人不受影响；被美国人收养的儿童可有例外；没有移民签证因此被撤销；旅游签证不受影响。
- 页面没有写以前只因这项暂停被拒的个案怎样处理（PD-731），也没有写法院命令的日期和案号。法院命令若被推翻，这一页会变，每月在浏览器里看（versioning.md §2.2）。
- 75 国里有 23 国同时在 Proclamation 10998 的 39 国名单上（SRC-280）。那项公告的入境暂停照常适用，所以 `US-ISSUANCE-PAUSE` 的说明另写它是另一项限制。

## SRC-866 国务院：移民签证面谈安排在居住国

- `policy-sources/2026-12-27-us-state-iv-country-of-residence.html` → <https://travel.state.gov/en/newsroom/visas/2026/adjudicating-immigrant-visa--iv--applicants-in-their-country-of-.html>（143,938 字节），2026-12-27 由用户在浏览器里存回（任务 286）。
- 第 1 点：移民签证申请人须在居住地所属领区面谈，提出要求的可以在国籍国；2025-11-01 起 NVC 按此安排。第 2 点：居住国没有美国常规签证业务的，到国务院指定的移民签证办理处，除非是另一个仍在办理的国家的国民。
- “Applicants should note the following”：已约好的面谈一般不改期、不取消；NVC 安排面谈后想换地点的，联系 NVC，不直接联系领事处；想在这两处以外面谈的，NVC 可能要求证明居住地，或确认是否适合例外；例外很少，限于人道、紧急医疗或外交政策原因；多元化签证从以后的项目年度起适用（本站不含多元化签证）。
- 末段：各使领馆的营业状态与服务看使领馆网站（usembassy.gov）。页面没有列出哪些使领馆现在照常面谈（PD-730）。

## SRC-867 国务院 IV Scheduling Status Tool

- `policy-sources/2026-12-27-us-state-iv-scheduling-status.html` → <https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/iv-wait-times.html>（198,520 字节），2026-12-27 由用户在浏览器里存回（任务 286）。
- 开头：NVC 按认定费用已付、所需文件已交齐的日期（documentarily complete）安排面谈；有签证名额才能安排，优先类别看 Visa Bulletin。
- “Scheduling Status by Post”：按使领馆列职业类、亲属优先类、即时亲属三栏，写 NVC 正在安排哪个月齐备的案件。每月更新，快照是 2026-12-08 的；网站不写表里的月份。
- “How to use and interpret the IV Tool”：月份是该馆该类别多数案件的，NVC 不能准确预计某个案件哪天安排。
- “Visa interview locations: embassies and consulates”：工具只列国务院目前在办理移民签证的使领馆，暂停或缩减签证业务的选不到；现在的营业状态看使领馆名单（usembassy.gov）；列在工具里不保证约得到面谈。同一份表里仍有 Kabul，三栏都是 N/A（PD-730）。
- “IV Tool exceptions”：多元化签证、阿富汗特别移民签证、等待 I-601A 决定的案件、领养（IR-3、IR-4、IH-3、IH-4）与未婚夫妻签证（K-1、K-2）不在工具里。

## SRC-868 EB-5 最低投资额调整通知（2027-01-01 起）

- `policy-sources/2026-12-28-us-fr-91-86220-eb5-minimum-investment.pdf` → <https://www.govinfo.gov/content/pkg/FR-2026-12-28/pdf/2026-26241.pdf>（239,413 字节），2026-12-29 归档（任务 291）。
- PDF 共 4 页，物理页 p<N> 对应 91 FR 86219+N。
- I.A（p2）：INA 203(b)(5)(C)(iii) 规定，2027-01-01 起每 5 年自动调整一次，适用于调整日及以后递交的请愿。标准额按 CPI-U 自 2022-01-01 至调整日的变化计算，向下取整到 50,000；目标就业区与基建项目为调整后标准额的 75%。以后各次多半用上一年 11 月的数据。
- 8 CFR 204.6（p2）：204.6(f) 的数额不在自动调整之列，DHS 这次不改 204.6。2022-03-15 以前递交的请愿一般仍按 2019 年规则被撤销前的条文。
- I.B 与 Table 1（p3）：2026-11 的 CPI-U 336.040 除以 2022-01 的 281.148，上涨 19.5242%；1,050,000 × 1.195242 = 1,255,004，取整为 1,250,000，再乘 0.75 为 937,500。两个数额都从 2027-01-01 用到 2031-12-31。
- DHS 说，2026-07-02 的拟议规则（SRC-839）定案时，会把新数额写进新规章（p2 注 6，p4 注 10）。

## SRC-320 BOE · LO 4/2000，外国人组织法

SRC-320 BOE · LO 4/2000，外国人组织法。

- `policy-sources/2026-11-23-es-lo4-2000.html` → <https://www.boe.es/buscar/act.php?id=BOE-A-2000-544>

## SRC-321 BOE · RD 1004/2015，入籍程序条例

SRC-321 BOE · RD 1004/2015，入籍程序条例。

- `policy-sources/2026-12-01-es-rd1004.html` → <https://www.boe.es/eli/es/rd/2015/11/06/1004/con>

## SRC-322 西班牙完整版关联文书

SRC-322a BOE · Orden JUS/1625/2016，入籍办理及附件。

- `policy-sources/2026-12-01-es-orden-jus1625.html` → <https://www.boe.es/eli/es/o/2016/09/30/jus1625/con>

SRC-322b BOE · Resolución 7/11/2022，考试豁免表。

- `policy-sources/2026-11-23-es-orden-dispensa.html` → <https://www.boe.es/diario_boe/txt.php?id=BOE-A-2022-19664>

## SRC-323 西班牙完整版关联文书

SRC-323a 司法部 · Información Nacionalidad。

- `policy-sources/2026-11-29-es-justicia-nacionalidad.html` → <https://www.mjusticia.gob.es/es/ciudadania/nacionalidad/informacion-nacionalidad>

SRC-323b 司法部 · Nueva tasa desde el 1 de enero de 2022。

- `policy-sources/2026-11-29-es-justicia-tasa-aviso.html` → <https://www.mjusticia.gob.es/es/atencion-ciudadano/avisos-centro-atencion/nueva-tasa-desde-enero-2015>

SRC-323c 司法部 · Residencia，入籍费及宣誓说明。

- `policy-sources/2026-11-29-es-justicia-residencia.html` → <https://www.mjusticia.gob.es/es/ciudadania/nacionalidad/que-es-nacionalidad/como-adquiere-nacionalidad/residencia>

SRC-323d 司法部 · 2021-09-03 未满 14 岁的代表申请说明。

- `policy-sources/2026-11-23-es-justicia-menores.pdf` → <https://www.mjusticia.gob.es/documents/d/asset-library-280926/nota-entrada-en-vigor-ley-8-2021>

SRC-323e 司法部电子政务 · Nacionalidad española por residencia。

- `policy-sources/2026-11-23-es-justicia-sede-nacionalidad.html` → <https://sede.mjusticia.gob.es/es/tramites/nacionalidad-espanola>

任务 150（2026-11-29）刷新快照，此前版本：`2026-11-23-es-justicia-nacionalidad.html`、`2026-11-23-es-justicia-tasa-aviso.html`、`2026-11-23-es-justicia-residencia.html`。mjusticia.gob.es 网站改版：标题、导航、语言栏、社交链接与 cookie 横幅改写，手写编号改为列表；国籍申请费 104,05 € 与所列要件、文件清单文字未变。

任务 150（2026-11-29）：mjusticia.gob.es 改版后旧 PDF 地址跳到 `/error`；按 Residencia 页（SRC-323 `2026-11-29-es-justicia-residencia.html`）上的链接改登记 `/documents/d/asset-library-280926/` 下的新地址。新地址返回的 PDF 与原快照逐字节相同（SHA-256 一致），快照不变。

## SRC-324 移民部 · Hoja 50，欧盟长期居留

SRC-324 移民部 · Hoja 50，欧盟长期居留。

- `policy-sources/2026-11-23-es-hoja50.html` → <https://www.inclusion.gob.es/web/migraciones/w/50.-autorizacion-de-residencia-de-larga-duracion-ue>

## SRC-325 BOE · Orden PJC/617/2025，居留和证件费

SRC-325 BOE · Orden PJC/617/2025，居留和证件费。

- `policy-sources/2026-11-23-es-orden-pjc617.html` → <https://www.boe.es/buscar/act.php?id=BOE-A-2025-12056>

## SRC-326 西班牙完整版关联文书

SRC-326a BOE · Ley 31/2022，国家预算。

- `policy-sources/2026-12-16-es-ley31-2022.html` → <https://www.boe.es/buscar/act.php?id=BOE-A-2022-22128>，2026-12-21 刷新（任务 248，2,900,947 字节，Última actualización publicada el 16/12/2026）：Título IV、Título VIII 前的预算延续说明由"自 2026-01-01 起按 Real Decreto-ley 3/2026 延续"改为"自 2027-01-01 起按 Real Decreto-ley 46/2026, de 15 de diciembre（BOE-A-2026-26373）延续"，版本列表各新增一项；另有一处 "artículo 115 del texto refundido …" 移入相邻链接（分段变化）。所引 DA 90 的 IPREM 文字未变。此前版本：`2026-12-01-es-ley31-2022.html`（sha256 `a4db01009bbfcde382d2c2532f00a6f56818ee480014f49382c412c2d77f645a`）。

SRC-326b SEPE · Cuantías anuales，现行 IPREM／SMI 表。

- `policy-sources/2026-12-15-es-sepe-cuantias.html` → <https://www.sepe.es/HomeSepe/prestaciones-desempleo/Cuantias-anuales.html>，2026-12-15 刷新（93,078 字节）：菜单 "Contratos de trabajo" 下新增 "Modalidades de contratos" 一项，IPREM／SMI 表未变。此前版本：`2026-12-13-es-sepe-cuantias.html`（2026-12-13 刷新，92,556 字节：菜单新增三项并更正两处错字）、`2026-11-23-es-sepe-cuantias.html`。

任务 150（2026-11-29）刷新快照，此前版本：`2026-11-23-es-ley31-2022.html`。BOE 页面把 "artículo N del" 等文字移入相邻链接（分段位置变化），Ley 31/2022 正文文字未变。

任务 260（2026-12-22）：2027 年没有新预算法，DA 90 的 IPREM 继续用（SRC-841 preámbulo I，p1）。SEPE 页仍只列 2026 年的数额，2027 年的表出来后再核对一次。

## SRC-327 BOE · RD 240/2007，EU／EEA／瑞士自由流动制度

SRC-327 BOE · RD 240/2007，EU／EEA／瑞士自由流动制度。

- `policy-sources/2026-11-23-es-rd240.html` → <https://www.boe.es/buscar/act.php?id=BOE-A-2007-4184>

## SRC-328 西班牙完整版关联文书

SRC-328a 移民部 · Hoja 63，永久家属卡。[官方原件的历史响应](https://web.archive.org/web/20260716204307id_/https://www.inclusion.gob.es/web/migraciones/w/63.-tarjeta-de-residencia-permanente-de-familiar-de-ciudadano-de-la-union-europea)

- `policy-sources/2026-11-29-es-hoja63.html` → <https://www.inclusion.gob.es/web/migraciones/w/63.-tarjeta-de-residencia-permanente-de-familiar-de-ciudadano-de-la-union-europea>

SRC-328b 移民部 · Instrucciones SEM 2/2025，西籍家属和长居衔接。[官方原件的历史响应](https://web.archive.org/web/20250714054618id_/https://www.inclusion.gob.es/documents/d/migraciones/instrucciones-sem-2-2025-sobre-la-residencia-temporal-de-familiares-de-personas-con-nacionalidad-espanola)

- `policy-sources/2026-11-23-es-sem2-2025.pdf` → <https://www.inclusion.gob.es/documents/d/migraciones/instrucciones-sem-2-2025-sobre-la-residencia-temporal-de-familiares-de-personas-con-nacionalidad-espanola>

任务 150（2026-11-29）刷新快照，此前版本：`2026-11-23-es-hoja63.html`。inclusion.gob.es 导航新增"Normativa e instrucciones"等子菜单，Hoja 63 正文未变。

## SRC-329 BOE · Orden PRE/1490/2012，自由流动居留证明

SRC-329 BOE · Orden PRE/1490/2012，自由流动居留证明。

- `policy-sources/2026-12-01-es-orden-pre1490.html` → <https://www.boe.es/eli/es/o/2012/07/09/pre1490>

## SRC-330 DOUE／BOE · Directiva 2004/38/CE 校正重刊 PDF

SRC-330 DOUE／BOE · Directiva 2004/38/CE 校正重刊 PDF。

- `policy-sources/2026-11-23-es-directiva2004-38.pdf` → <https://www.boe.es/doue/2004/229/L00035-00048.pdf>

## SRC-331 西班牙完整版关联文书

SRC-331a EUR-Lex · Directiva 2003/109/CE 合并文本。

- `policy-sources/2026-11-23-es-directiva2003-109.html` → <https://eur-lex.europa.eu/legal-content/ES/TXT/HTML/?uri=CELEX:02003L0109-20110520>

SRC-331b DOUE／BOE · Directiva 2003/109/CE 原始公布。

- `policy-sources/2026-11-23-es-directiva2003-109-boe.html` → <https://www.boe.es/buscar/doc.php?id=DOUE-L-2004-80112>

## SRC-332 BOE · Ley 14/2013，蓝卡及流动

SRC-332 BOE · Ley 14/2013，蓝卡及流动。

- 任务 273：DA 17ª.1，完成高等教育（MEC 6 级及以上）后找工作或创业的居留最长 24 个月，不可延长（máximo improrrogable）；期间找到工作或创业的，另申请相应的许可（DA 17ª.6）。

- `policy-sources/2026-11-23-es-ley14-2013.html` → <https://www.boe.es/buscar/act.php?id=BOE-A-2013-10074>

## SRC-333 西班牙完整版关联文书

SRC-333a 移民部 · Hoja 53，恢复国内长居。

- `policy-sources/2026-11-23-es-hoja53.html` → <https://www.inclusion.gob.es/web/migraciones/w/51.-residencia-de-larga-duracion-en-espana-del-residente-de-larga-duracion-ue-en-otro-eemm-de-la-ue-duplicar-0-1>

SRC-333b 移民部 · Hoja 54，恢复欧盟长居。

- `policy-sources/2026-11-23-es-hoja54.html` → <https://www.inclusion.gob.es/web/migraciones/w/51.-residencia-de-larga-duracion-en-espana-del-residente-de-larga-duracion-ue-en-otro-eemm-de-la-ue-duplicar-0-2>

SRC-333c 西班牙驻河内使馆 · 恢复长居办事表，有旧版条目，仅用于标明冲突。

- `policy-sources/2026-11-23-es-recuperacion-consulado-hanoi.pdf` → <https://www.exteriores.gob.es/DocumentosAuxiliaresSC/Vietnam/HANOI%20%28E%29/27a.%20Nacionales.RLD%20%28ES%29.pdf>

## SRC-334 BOE · Ley 19/2015，入籍费用法源

SRC-334 BOE · Ley 19/2015，入籍费用法源。

- `policy-sources/2026-11-23-es-ley19-2015.html` → <https://www.boe.es/buscar/act.php?id=BOE-A-2015-7851>

## SRC-335 西班牙完整版关联文书

SRC-335a Instituto Cervantes 布鲁塞尔 · CCSE 考试与费用。

- `policy-sources/2026-12-13-es-ccse-bruselas.html` → <https://bruselas.cervantes.es/es/examenes_espanol/ccse/ccse.htm?cadena_busqueda=2026>，2026-12-13 刷新（23,949 字节）：侧栏移除 Novedades del CVC 推荐，考试说明未变。此前版本：`2026-11-23-es-ccse-bruselas.html`。

SRC-335b Instituto Cervantes · Guía para la prueba CCSE。[官方原件的历史响应](https://web.archive.org/web/20260916054911id_/https://examenes.cervantes.es/sites/default/files/guia_prueba_ccse.pdf)

- `policy-sources/2026-11-23-es-ccse-guia.pdf` → <https://examenes.cervantes.es/sites/default/files/guia_prueba_ccse.pdf>

SRC-335c Instituto Cervantes · Términos y condiciones，报名条款。[官方原件的历史响应](https://web.archive.org/web/20260721214938id_/https://examenes.cervantes.es/es/node/1142109)，解开 HTTP gzip

- `policy-sources/2026-11-23-es-ccse-terminos.html` → <https://examenes.cervantes.es/es/node/1142109>

SRC-335d Instituto Cervantes · Precio de la prueba CCSE。[官方原件的历史响应](https://web.archive.org/web/20261004065910id_/https://examenes.cervantes.es/es/ccse/cuanto)，解开 HTTP gzip

- `policy-sources/2026-11-23-es-ccse-precio.html` → <https://examenes.cervantes.es/es/ccse/cuanto>

任务 150（2026-11-29）：examenes.cervantes.es 的 CCSE 指南 PDF（SRC-335b）、报名条款页（SRC-335c）与价格页（SRC-335d）都跳转到 cervantes.org 的维护期总页 <https://cervantes.org/es/examenes/dele>（"Información para las convocatorias DELE y CCSE 2027"），官方已撤下，保留 2026-11-23 的快照，三个快照标 dynamic。新总页与 <https://cervantes.org/es/examenes/ccse> 只列 2027 年各期考试与报名日期，没有考试结构、价格与重考条款；所链的《manual de preparación CCSE 2026》（<https://cervantes.org/sites/public/produccion/files/2026-10/manual-preparacion-prueba-ccse-2026.pdf>，102 页）是题库与学习材料，不重述 25 题、15 题及格。未找到 2027 年度的官方指南或价目，参数 `nationalityCcseQuestions`、`nationalityCcsePass`、`nationalityCcseRetakeMonths` 与 `nationalityExamPriceYear`（2026）维持原值。SRC-335a 布鲁塞尔中心页（2026-11-29 联网比较字节未变）仍写 CCSE 报名费 85 欧元，`nationalityCcseFee` 增列该页定位。

任务 260（2026-12-22）：总页的手册换成 2027 年版《Manual de preparación de la prueba CCSE 2027》（<https://cervantes.org/sites/public/produccion/files/2026-12/Manual_CCSE_2027.pdf>，104 页，34,077,365 字节，sha256 `1490c98dae8f4268ff2a6f697e75163b557be83ad0a78aec7132607fde88b1ab`），2027 年 1 月起的考试用它。它也是题库与学习材料，没有写题数、及格线和价格，没有归档。2027 年考期的价格见 SRC-843。`nationalityExamPriceYear` 改名为 `nationalityExamPriceYears`，列 2026、2027 两年。

## SRC-336 Instituto Cervantes · DELE 2026 各国考试费表

SRC-336 Instituto Cervantes · DELE 2026 各国考试费表。PDF 物理第 4 页 España 行 A2 栏。[Internet Archive 存档副本](https://web.archive.org/web/20260521205136id_/https://examenes.cervantes.es/sites/default/files/ic-tabla-precios-dele-2026.pdf)

- `policy-sources/2026-11-23-es-dele-2026.pdf` → <https://examenes.cervantes.es/sites/default/files/ic-tabla-precios-dele-2026.pdf>

任务 169（2026-12-02）：原 PDF 地址跳转到 DELE／CCSE 2027 资讯页。检索到的 [Instituto Cervantes 新站价目表地址](https://pro.cervantes.es/documents/d/global/ic-tabla-precios-dele-2026?download=true) 实测返回 HTTP 503。上列存档以 HTTP 200 返回 PDF，与 2026-11-23 快照 SHA-256 一致，网页通过存档打开第 4 页。

任务 180（2026-12-03）：直接请求上列带 `id_` 的存档地址，HTTP 200、`application/pdf`、801730 字节。远端响应与本地 PDF 均独立复算为 `dc9a9f33ff66b4f060ca3c988198abb7368d812996a356e7aa5e578dc5996aeb`，二进制比较相同。Cervantes 的 [2027 年届次页](https://cervantes.org/es/examenes/dele) 列出 DELE 日程及报名入口，下载区的 2027 年手册为 CCSE，未查到 DELE 正式价目表或 2027 年版 DELE 考试指南。旧站 DELE 指南与拟用的价目表路径重定向至届次页，新站文件路径的探测结果见任务 180 报告。2027 年考期的价格见 SRC-843。

## SRC-337 西班牙完整版关联文书

SRC-337a BOE · Ley 19/2021，IMV。

- `policy-sources/2026-11-23-es-ley19-2021.html` → <https://www.boe.es/buscar/act.php?id=BOE-A-2021-21007>。art. 13.2.a：单人的担保收入是非缴费型养老金年额的 100%，除以十二为月额；所以 IMV 单人年额等于每年规定的养老金年额（2027 年见 SRC-841 art. 2.5）。

SRC-337b BOE · RDL 3/2026，2026 非缴费型养老金金额。

- `policy-sources/2026-11-23-es-rdl3-2026.html` → <https://www.boe.es/buscar/act.php?id=BOE-A-2026-2548>

## SRC-338 西班牙完整版关联文书

SRC-338a BOE · RD 1155/2024 原始公报。

- `policy-sources/2026-12-01-es-publicacion-reglamento.html` → <https://www.boe.es/diario_boe/txt.php?id=BOE-A-2024-24099>
- 2026-12-01 核对：BOE 法律分析栏新增境外大学学历学术及职业认可程序 RD 1074/2026（BOE-A-2026-25029）交叉引用。RD 1155/2024 正文不变。此前版本：`2026-11-23-es-publicacion-reglamento.html`。[RD 1074/2026](https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-25029)

SRC-338b BOE · RD 316/2026 修订原文。

- `policy-sources/2026-11-23-es-rd316.html` → <https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-8284>

SRC-338c BOE · 最高法院 2026-07-08 判决及更正。

- `policy-sources/2026-11-23-es-ts-reglamento.html` → <https://www.boe.es/buscar/doc.php?id=BOE-A-2026-19632>

## SRC-339 CGPJ · Audiencia Nacional，学习停留的按居住入籍判决摘要

SRC-339 CGPJ · Audiencia Nacional，学习停留的按居住入籍判决摘要。

- `policy-sources/2026-11-23-es-cgpj-estudios.html` → <https://www.poderjudicial.es/cgpj/es/Poder-Judicial/Audiencia-Nacional/Jurisprudencia/Actualidad-Jurisprudencial/ci.AN-C-A--Estima-el-recurso-contra-resolucion-de-la-DGRN---que-acuerda-conceder-la-nacionalidad-espanola-por-residencia--Anula-la-misma-por-su-disconformidad-a-Derecho--La-permanencia-en-Espana-amparada-en-la-tarjeta-de-estudiante-o-en-autorizacion-de-estancia-para-cursar-estudios-no-puede-considerarse-que-reuna-las-notas-exigidas-de-residencia-legal--continuada-e-inmediatamente-anterior-a-la-peticion-previsto-en-el-art--22-3-del-CC-para-la-adquisicion-de-la-nacionalidad-.formato3>

## SRC-340 西班牙完整版关联文书

SRC-340a BOE · RD 126/2026，2026 SMI。

- `policy-sources/2026-11-23-es-smi2026.html` → <https://www.boe.es/buscar/act.php?id=BOE-A-2026-3815>

SRC-340b BOE · RDL 2/2015，劳动者法典。

- `policy-sources/2026-11-29-es-estatuto-trabajadores.html` → <https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430>

任务 150（2026-11-29）刷新快照，此前版本：`2026-11-23-es-estatuto-trabajadores.html`。BOE 版本更新到 2026-11-25：Real Decreto-ley 42/2026（BOE-A-2026-24700，2026-11-24 签署、11-25 刊登于 BOE、11-26 生效；review150-1 更正）修改 ET art. 34.8（措辞）、art. 37（丧假延长为 10 个工作日等，新增 h)、i) 项）与 art. 48。参数引用的 RD 126/2026（SMI，`2026-11-23-es-smi2026.html` 字节未变）与 ET arts. 6–7（年龄与缔约能力）逐段比对未变，规则不受影响。

## SRC-341 西班牙义务教育学龄与小学学年

SRC-341a BOE · LO 2/2006 art. 4.2 规定通常的义务教育年龄范围。

- `policy-sources/2026-11-23-es-educacion.html` → <https://www.boe.es/buscar/act.php?id=BOE-A-2006-7899>

SRC-341b BOE · RD 157/2022 art. 5.1–2 规定小学为义务教育，通常在满六岁的自然年进入一年级。

- `policy-sources/2026-11-23-es-primary-art5.xml` → <https://www.boe.es/datosabiertos/api/legislacion-consolidada/id/BOE-A-2022-3296/texto/bloque/a5>

SRC-341c 西班牙教育部 Eurydice España §4.1「Organisation of the school year」第 1–2 段说明，小学学生于九月开始上课，具体日期由各自治区教育当局确定。

- `policy-sources/2026-12-17-es-primary-calendar.html` → <https://eurydice.eacea.ec.europa.eu/eurypedia/spain/organisation-primary-education>，2026-12-21 刷新（任务 248，153,116 字节，Last update 17 December 2026）：§4.1 整页改写。「Organisation of the school year」¶1 改为各教育当局在国家规定的至少 175 个教学日内制定学年日历，¶2 改为学校活动 9 月 1 日开始、6 月 30 日之后结束，学生的课程九月开始、六月底结束，具体日期由各自治区教育当局确定；所引九月开学、日期由各自治区定的内容未变。此前版本：`2026-11-23-es-primary-calendar.html`（Last update 14 January 2026，sha256 `1b7782041ca61b3de20261e74f3b876272d8f03043d7089b6c04f9a979302816`）。

## SRC-342 西班牙完整版关联文书

SRC-342a BOE · 最高法院 2024-07-15 判决，入籍 art. 12.1。

- `policy-sources/2026-11-23-es-ts-nacionalidad.html` → <https://www.boe.es/buscar/doc.php?id=BOE-A-2024-18114>

SRC-342b BOE · Ley 8/2021，支持措施及民法修订。

- `policy-sources/2026-11-23-es-ley8-2021.html` → <https://www.boe.es/buscar/act.php?id=BOE-A-2021-9233>

## SRC-343 西班牙完整版关联文书

SRC-343a BOE · Ley 20/2011，Registro Civil。

- `policy-sources/2026-11-23-es-ley20-2011.html` → <https://www.boe.es/buscar/act.php?id=BOE-A-2011-12628>

SRC-343b 司法部 · 2021-12-22 公证宣誓声明指令。

- `policy-sources/2026-11-23-es-justicia-jura-notaria.pdf` → <https://www.mjusticia.gob.es/documents/d/asset-library-280926/instruccion-dgsjfp-notarias-declaraciones-nacionalidad-residencia>

SRC-343c BOE · Ley 18/2014，民事登记公共服务费用。

- `policy-sources/2026-11-23-es-registro-civil-gratuidad.html` → <https://www.boe.es/buscar/act.php?id=BOE-A-2014-10517>

任务 150（2026-11-29）：mjusticia.gob.es 改版后旧 PDF 地址跳到 `/error`；按 Residencia 页（SRC-323 `2026-11-29-es-justicia-residencia.html`）上的链接改登记 `/documents/d/asset-library-280926/` 下的新地址。新地址返回的 PDF 与原快照逐字节相同（SHA-256 一致），快照不变。

## SRC-344 Seguridad Social · Jubilación ordinaria，法定退休年龄

SRC-344 Seguridad Social · Jubilación ordinaria，法定退休年龄。

- `policy-sources/2026-11-23-es-edad-jubilacion.html` → <https://www.seg-social.es/wps/portal/wss/internet/Trabajadores/PrestacionesPensionesTrabajadores/10963/28393/28396/28472?changeLanguage=es>。页面的表从 2013 年列到“2027 年起”，法律原文见 SRC-842。

## SRC-345 西班牙完整版关联文书

SRC-345a 移民部 · Hoja 51，其他成员国长居者迁西。[官方原件的历史响应](https://web.archive.org/web/20260715201606id_/https://www.inclusion.gob.es/web/migraciones/w/51.-residencia-de-larga-duracion-en-espana-del-residente-de-larga-duracion-ue-en-otro-eemm-de-la-ue)

- `policy-sources/2026-11-29-es-hoja51.html` → <https://www.inclusion.gob.es/web/migraciones/w/51.-residencia-de-larga-duracion-en-espana-del-residente-de-larga-duracion-ue-en-otro-eemm-de-la-ue>

SRC-345b 移民部 · Hoja 52，上述持有人家属。[官方原件的历史响应](https://web.archive.org/web/20260715194414id_/https://www.inclusion.gob.es/web/migraciones/w/51.-residencia-de-larga-duracion-en-espana-del-residente-de-larga-duracion-ue-en-otro-eemm-de-la-ue-duplicar-0)

- `policy-sources/2026-11-29-es-hoja52.html` → <https://www.inclusion.gob.es/web/migraciones/w/51.-residencia-de-larga-duracion-en-espana-del-residente-de-larga-duracion-ue-en-otro-eemm-de-la-ue-duplicar-0>

任务 150（2026-11-29）刷新快照，此前版本：`2026-11-23-es-hoja51.html`、`2026-11-23-es-hoja52.html`。inclusion.gob.es 导航新增"Normativa e instrucciones"等子菜单，Hoja 51、52 正文未变。

## SRC-346 西班牙完整版关联文书

SRC-346a BOE · 西班牙—法国国籍协定。

- `policy-sources/2026-11-23-es-convenio-francia.html` → <https://www.boe.es/buscar/doc.php?id=BOE-A-2022-4916>

SRC-346b BOE · 司法部西法协定适用指令。

- `policy-sources/2026-12-01-es-convenio-francia-instruccion.html` → <https://www.boe.es/eli/es/ins/2022/03/31/%281%29/con>

## SRC-347 BOE · Ley 9/2011，领事收费

SRC-347 BOE · Ley 9/2011，领事收费。

- `policy-sources/2026-11-23-es-visa-tasas-consulares.html` → <https://www.boe.es/buscar/act.php?id=BOE-A-2011-8222>

## SRC-348 TJUE · C-432/20 判决官方公报摘要

SRC-348 TJUE · C-432/20 判决官方公报摘要。

- `policy-sources/2026-11-23-es-tjue-ltr-ausencias.pdf` → <https://curia.europa.eu/jcms/upload/docs/application/pdf/2022-01/cp220010es.pdf>

## SRC-349 BOE · RDL 3/2004，IPREM 制定机制

SRC-349 BOE · RDL 3/2004，IPREM 制定机制。

- `policy-sources/2026-11-23-es-iprem-ley-base.html` → <https://www.boe.es/buscar/act.php?id=BOE-A-2004-12010>

## SRC-840 BOE · RD 1013/2026，2027 年最低工资

- art. 1（p2）：2027 年每天 42.87 欧元或每月 1,286 欧元，按法定全职工时；工时较短的按比例。art. 3.1（p2）：全年不低于 18,004 欧元。
- DF tercera（p4）：2027-01-01 生效，2027-01-01 至 2027-12-31 有效。
- DT única（p3）：新数额不用于自治区、地方法规和私人合同里拿最低工资作参照的情形。RD 1155/2024（SRC-083）是国家法规，arts. 74、76 的门槛跟着变。
- `policy-sources/2026-11-19-es-boe-rd-1013-2026.pdf` → <https://www.boe.es/boe/dias/2026/11/19/pdfs/BOE-A-2026-24189.pdf>（224,593 字节；印刷页码 = 物理页 + 156320）

## SRC-841 BOE · RDL 46/2026，2027 年养老金数额与预算法延期

- preámbulo I（p1）：2027 年没有通过新预算法，按宪法 art. 134.4，2023 年预算法 Ley 31/2022（SRC-326）自动延期，到新预算法通过为止。所以 DA 90 的 IPREM（每月 600、每年 7,200 欧元）2027 年继续用。
- art. 2.5（p6）：非缴费型失能与退休养老金每年 10,045.00 欧元。art. 2 开头写明从 2027-01-01 用到新预算法通过为止。按 Ley 19/2021 art. 13.2.a（SRC-337），单人 IMV 的担保收入等于这个年额。
- DA segunda（p9）：Ley 31/2022 的 títulos IV、VIII 及相关附加条款继续有效。DF tercera（p10）：公布当天生效，数额自 2027-01-01 起算。
- 众议院认可（[宪法 art. 86.2](https://www.boe.es/buscar/act.php?id=BOE-A-1978-31229#a86)，30 天内表决）：2026-12-22 已通过，决议 2026-12-24 刊登（SRC-869）。去年不同：2026 年的数额原由 RDL 16/2025 规定，没有获得认可，2026-01-28 被废止，再由 RDL 3/2026 重新规定，效力追溯到 2026-01-01（RDL 3/2026 preámbulo I、DF 4，SRC-337；它在 2026-02-26 获得认可）。处理见 PD-690。
- `policy-sources/2026-12-16-es-boe-rdl-46-2026.pdf` → <https://www.boe.es/boe/dias/2026/12/16/pdfs/BOE-A-2026-26373.pdf>（418,162 字节；印刷页码 = 物理页 + 171057）

## SRC-842 BOE · LGSS 过渡条款 7，退休年龄年度表

- 按年列出 65 岁退休所需的缴费期，以及不够时的退休年龄，从 2013 年到 2026 年，再到“2027 年起”：满 38 年 6 个月为 65 岁，否则 67 岁，以后不再变。
- SRC-344 页面上的表与它逐行相同。SRC-344 另写明例外：适用 2013 年前旧法的人（LGSS DT 4）仍为 65 岁。
- `policy-sources/2026-12-22-es-lgss-dt7.xml` → <https://www.boe.es/datosabiertos/api/legislacion-consolidada/id/BOE-A-2015-11724/texto/bloque/dtseptima>（10,133 字节）。这是 BOE 数据接口里这一条的 XML，请求头须写 `Accept: application/xml`；整部法律的网页约 2.7 MB，没有存。

## SRC-843 Instituto Cervantes · 官方商店，2027 年考试价格

- 2026-12-22 在浏览器中核对：DELE A2 的 2027-03-05 与 2027-11-13 两期（2027 年的第一期与最后一期）都是 138.00 欧元，CCSE 2027 年 2 月与 11 月两期都是 85.00 欧元，与 2026 年相同（SRC-335、336）。都是西班牙境内考点。2026-12-29（任务 292）再看 DELE A2 的 2027-03-05 与 CCSE 的 2027-02-25 两期，价格未变。
- 看价格的步骤：左侧 Exámenes 下选 Diplomas DELE，填考试、考期和地区后点 Buscar，展开一个考点再点 Ver detalles，价格在右侧。CCSE 在 Prueba CCSE，另填起止日期。链接里的 `path` 有时不起作用，要自己点左侧菜单。
- 页面由脚本显示，抓到的 HTML 只有外壳，不能按网页快照归档；需要留底时，可在浏览器里把 Ver detalles 页存成 PDF。没有找到 2027 年的官方价目表。
- 交叉核对：莱昂大学（DELE 官方考点）的页面列出塞万提斯学院理事会批准的 2027 年价格，DELE A2 为 €138：<https://spanish.unileon.es/en/dele.htm>。不作依据。

## SRC-869 BOE · 认可 RDL 46/2026 的决议

- 正文：常设委员会（Diputación Permanente del Congreso）2026-12-22 按宪法 art. 86.2 决定 “convalidar el Real Decreto-ley 46/2026, de 15 de diciembre”。所以 SRC-841 的养老金数额和预算延期继续有效（PD-690）。
- `policy-sources/2026-12-24-es-boe-a-2026-27038-rdl-46-2026-convalidacion.xml` → <https://www.boe.es/diario_boe/xml.php?id=BOE-A-2026-27038>（9,803 字节；请求头须写 `Accept: application/xml`）

## SRC-440 入管法施行规则

- 第22、24、25、29条の4、別表第2。2027-03-19 起第22条第1項、別表第三、別表第三の七加收入、税与社保文件，见 SRC-849。
- `policy-sources/2026-11-16-jp-egov-nyukanho-sekokisoku-current.xml` → <https://laws.e-gov.go.jp/api/2/law_data/356M50000010054_20261116_508M60000010052?response_format=xml&law_full_text_format=xml>（令和8年法務省令第52号版，2026-11-16 施行，1,203,228 字节，2026-12-11 抓取）
- 2026-12-11（任务 216）：现行版改为令和8年法務省令第52号版。与 2026-10-01 版（令和8年法務省令第47号版）相比，只改別表（代理人）「医療」项的机构范围，加「薬局その他の保健医療サービスを提供する施設若しくは歯科技工所」；新增附則第1–3条（施行日、旧样式申请视同新样式、旧用纸可继续使用），并替换三份样式附件。所引第22、24、25、29条の4 与別表第2 未变。此前版本：`2026-10-01-jp-egov-nyukanho-sekokisoku-current.xml`（sha256 `af8add5f029901391c4b954dc7034812138b2996bf84d4eb26e084058ab0b0fd`，对应 <https://laws.e-gov.go.jp/api/2/law_data/356M50000010054_20261001_508M60000010047?response_format=xml&law_full_text_format=xml>，e-Gov 现标为 PreviousEnforced）。

## SRC-441 入管法 2027-04-01 施行版

- 第22条第2項，永住义务；第22条の4、第22条の6，许可后的取消及变更。第22条の4第1項本文把难民认定与补完的保护对象者认定者除外；第8号（永住者不遵守本法规定的义务〔第11、12号的住居地申报除外〕或故意不支付公租公課）、第9号（永住者因所列刑法章节与特别法罪名被判拘禁刑）为令和6年法律第60号新增，原第8–10号顺延为第10–12号；第22条の6第1項：因第8、9号取消时，除认定不宜继续在留外，依职权许可变更为永住者以外的在留资格。附則第25条：适用第8号时充分考虑以往缴纳情况与现在的生活状况；附則没有关于第8、9号适用于施行前事实的经过措置（e-Gov 合并文本只收录附則第1–3、6–8、22–26条）。
- 別表第一の二 企業内転勤 第1号（技術・人文知識・国際業務的活动）与第2号（技能等修得的讲习与业务）、育成就労；附則第7条：施行时持企業内転勤者视为持第1号，在留期间到原期满日；附則第8条：技能実習在留者的资格与期间なお従前の例。
- `policy-sources/2027-04-01-jp-egov-nyukanho-unenforced-r6-60-checked-2026-12-21.xml` → <https://laws.e-gov.go.jp/api/2/law_data/326CO0000000319_20270401_506AC0000000060?response_format=xml&law_full_text_format=xml>，2026-12-21 刷新（任务 248，1,185,547 字节）：修订号不变，只有 `updated` 改为 2026-12-18，末尾另收录令和8年法律第98号附則第1条、第3条；所引条文逐字未变。此前版本：`2027-04-01-jp-egov-nyukanho-unenforced-r6-60.xml`（sha256 `dc9e71f60bb5a357c14d65ff1d90813f443459fbc4c4b53aca289aabed8001f2`）。

## SRC-442 入管特例法

- 第4条规定特別永住取得。第23条第1項将 SRC-110 第26条第3項的普通许可上限改为自生效日起 6 年，第5項的延长后总上限改为 7 年。第23条第2項的みなし再入国许可自出境日起为 2 年，第26条の2第3項的不得延长规则仍适用。
- `policy-sources/2026-06-14-jp-egov-tokureiho-current.xml` → <https://laws.e-gov.go.jp/api/2/law_data/403AC0000000071_20260614_507AC0000000039?response_format=xml&law_full_text_format=xml>

## SRC-443 入管法施行令与手续费版本

- 第25条及附则；历史及未来版本按收件日核对。
- `policy-sources/2026-11-23-jp-egov-nyukanho-sekorei.xml` → <https://laws.e-gov.go.jp/api/2/law_data/410CO0000000178?response_format=xml&law_full_text_format=xml>
- `policy-sources/2026-11-23-jp-egov-nyukanho-sekorei-revisions.json` → <https://laws.e-gov.go.jp/api/2/law_revisions/410CO0000000178>
- `policy-sources/2024-06-10-jp-egov-nyukanho-sekorei-fees.xml` → <https://laws.e-gov.go.jp/api/2/law_data/410CO0000000178_20240610_506CO0000000197?response_format=xml&law_full_text_format=xml>
- `policy-sources/2025-04-01-jp-egov-nyukanho-sekorei-fees.xml` → <https://laws.e-gov.go.jp/api/2/law_data/410CO0000000178_20250401_507CO0000000027?response_format=xml&law_full_text_format=xml>
- `policy-sources/2026-07-01-jp-egov-nyukanho-sekorei-fees.xml` → <https://laws.e-gov.go.jp/api/2/law_data/410CO0000000178_20260701_508CO0000000177?response_format=xml&law_full_text_format=xml>
- `policy-sources/2027-04-01-jp-egov-nyukanho-sekorei-fees.xml` → <https://laws.e-gov.go.jp/api/2/law_data/410CO0000000178_20270401_507CO0000000341?response_format=xml&law_full_text_format=xml>

## SRC-444 入管厅手续费改定及减额

- 收费告知、减免与困难人道资料、Q&A Q11、价目单与旧版变更。
- `policy-sources/2026-12-21-jp-isa-fees-reform.html` → <https://www.moj.go.jp/isa/01_00644.html>，2026-12-21 刷新（任务 248，37,595 字节）：海报、传单在日英两版之后各新增 20 种语言版本的链接；手续费说明、日英两版与 Q&A 链接未变。此前版本：`2026-11-23-jp-isa-fees-reform.html`（sha256 `e16a58a93cb5051552a28f808d34018533437dcb6dd88b7e7cd41af19d6f3e86`）。
- `policy-sources/2026-11-23-jp-isa-fees-waivers.html` → <https://www.moj.go.jp/isa/10_00273.html>
- `policy-sources/2026-11-23-jp-isa-fees-qa.html` → <https://www.moj.go.jp/isa/applications/faq/01_00650.html>
- `policy-sources/2026-10-01-jp-isa-fees-flyer.pdf` → <https://www.moj.go.jp/isa/content/001469198.pdf>
- `policy-sources/2026-11-23-jp-isa-fee-reduction-guidelines.pdf` → <https://www.moj.go.jp/isa/content/001469270.pdf>
- `policy-sources/2026-11-23-jp-isa-fees-2025.html` → <https://www.moj.go.jp/isa/11_00053.html>

## SRC-445 法务省帰化許可申請与法务局手引

- 提出方法、收费、动机书、语言、面谈与附件。法务局手引页码以 PDF 物理页为准。
- `policy-sources/2026-11-23-jp-moj-kika-application.html` → <https://www.moj.go.jp/ONLINE/NATIONALITY/6-2.html>
- `policy-sources/2026-11-22-jp-moj-kika-tebiki-r8-4.pdf` → <https://houmukyoku.moj.go.jp/kofu/page000001_00305.pdf>
- `policy-sources/2026-11-23-jp-tokyo-kika.html` → <https://houmukyoku.moj.go.jp/tokyo/page000001_00885.html>
- `policy-sources/2026-11-23-jp-shizuoka-kika-interview.pdf` → <https://houmukyoku.moj.go.jp/shizuoka/content/000135122.pdf>

## SRC-446 国籍法施行规则

- 第2条，递交、证明与宣誓。
- `policy-sources/2026-11-23-jp-egov-kokusekiho-sekokisoku.xml` → <https://laws.e-gov.go.jp/api/2/law_data/359M50000010039?response_format=xml&law_full_text_format=xml>

## SRC-447 戸籍法

- 第49条出生届；第102条の2帰化届。
- `policy-sources/2026-11-23-jp-egov-kosekiho.xml` → <https://laws.e-gov.go.jp/api/2/law_data/322AC0000000224?response_format=xml&law_full_text_format=xml>

## SRC-448 高度専門職省令与积分表

- 第1条第1項第1–3号各表、积分表 PDF p3（印刷 p2）及注、Q&A Q4–9、49。
- `policy-sources/2026-11-23-jp-egov-hsp-ordinance.xml` → <https://laws.e-gov.go.jp/api/2/law_data/426M60000010037?response_format=xml&law_full_text_format=xml>
- `policy-sources/2026-11-23-jp-isa-hsp-points.pdf` → <https://www.moj.go.jp/isa/content/001447348.pdf>
- `policy-sources/2026-11-23-jp-isa-hsp-qa.html` → <https://www.moj.go.jp/isa/applications/resources/newimmiact_3_qa.html>

## SRC-449 特別高度人材省令与 J-Skip 手续

- 省令本则、附则及官方说明和永住认定与回溯两分支。
- `policy-sources/2026-11-23-jp-egov-j-skip-ordinance.xml` → <https://laws.e-gov.go.jp/api/2/law_data/505M60000010025?response_format=xml&law_full_text_format=xml>
- `policy-sources/2026-11-23-jp-isa-j-skip.html` → <https://www.moj.go.jp/isa/applications/resources/nyuukokukanri01_00009.html>
- `policy-sources/2026-11-23-jp-isa-pr-j-skip-menu.html` → <https://www.moj.go.jp/isa/10_00226.html>
- `policy-sources/2026-11-23-jp-isa-pr-j-skip-recognized.html` → <https://www.moj.go.jp/isa/10_00227.html>
- `policy-sources/2026-11-23-jp-isa-pr-j-skip-retro.html` → <https://www.moj.go.jp/isa/10_00228.html>

## SRC-450 永住工作及家族材料清单

- 概要税务、年金、医疗、第18–21行；常见分支的材料窗口。
- `policy-sources/2026-11-23-jp-isa-pr-work-evidence.pdf` → <https://www.moj.go.jp/isa/content/001436512.pdf>
- `policy-sources/2026-11-23-jp-isa-pr-family-evidence.pdf` → <https://www.moj.go.jp/isa/content/001422055.pdf>
- `policy-sources/2026-11-23-jp-isa-pr-family.html` → <https://www.moj.go.jp/isa/applications/procedures/zairyu_eijyu01.html>
- `policy-sources/2026-11-23-jp-isa-pr-teijusha.html` → <https://www.moj.go.jp/isa/applications/procedures/zairyu_eijyu02.html>
- `policy-sources/2026-11-23-jp-isa-pr-regular.html` → <https://www.moj.go.jp/isa/applications/procedures/zairyu_eijyu03.html>
- `policy-sources/2026-11-23-jp-isa-pr-hsp-menu.html` → <https://www.moj.go.jp/isa/applications/procedures/nyuukokukanri07_00131.html>
- `policy-sources/2026-11-23-jp-isa-pr-hsp80-other.html` → <https://www.moj.go.jp/isa/applications/procedures/nyuukokukanri07_00132.html>

## SRC-451 在留资格取得与新生儿

- 在留資格取得「必要書類」、居民管理 Q&A 及永住者亲属资格。
- `policy-sources/2026-11-23-jp-isa-status-acquisition.html` → <https://www.moj.go.jp/isa/applications/procedures/16-10.html>
- `policy-sources/2026-11-23-jp-isa-resident-card-qa.html` → <https://www.moj.go.jp/isa/publications/faq/newimmiact_4_q-and-a_page3.html>
- `policy-sources/2026-11-23-jp-isa-pr-spouse-status.html` → <https://www.moj.go.jp/isa/applications/status/spouseorchildofpermanentresident.html>

## SRC-452 上陆许可基准省令与経営・管理改定

- 省令各资格表，経営・管理改定后的基准与更新过渡。
- `policy-sources/2026-11-16-jp-egov-landing-criteria.xml` → <https://laws.e-gov.go.jp/api/2/law_data/402M50000010016?response_format=xml&law_full_text_format=xml>（现行版为令和8年法務省令第52号版 `402M50000010016_20261116_508M60000010052`，2026-11-16 公布施行，146,206 字节，与 SRC-742 备注表 2026-11-16 行为同一文件）；此前版本：`2026-11-23-jp-egov-landing-criteria.xml`（令和8年法務省令第12号版，2026-04-01 施行，sha256 `e1365027b82aa3cf329ec14619036a2d589be42acf27de1e91569465c75181aa`）
- 2026-12-11（任务 216）：第52号只改「医療」项。第一号的职业列表加歯科技工士、言語聴覚士，第三号同步增列，并把招聘机构由「本邦の医療機関又は薬局」扩为「本邦の医療機関、薬局その他の保健医療サービスを提供する施設又は歯科技工所」；另加公布日施行的附則。本项目所引「経営・管理」与「家族滞在」「留学」各项未变；「医療」只是问卷的在留资格选项，未建模其职业清单。
- `policy-sources/2026-11-23-jp-isa-business-manager.html` → <https://www.moj.go.jp/isa/applications/resources/10_00237.html>

## SRC-453 対日貢献旧指南

- 附 PDF 逐类别条件；旧指南适用至 SRC-114 的完整新版切换日。
- `policy-sources/2026-11-23-jp-isa-pr-contribution.html` → <https://www.moj.go.jp/isa/applications/resources/nyukan_nyukan36.html>
- `policy-sources/2026-11-23-jp-isa-pr-contribution-old.pdf` → <https://www.moj.go.jp/isa/content/930002484.pdf>

## SRC-454 学校教育法与外国儿童就学

- 学校教育法第17条及就学指引「基本的な考え方」。
- `policy-sources/2026-12-25-jp-egov-school-education.xml` → <https://laws.e-gov.go.jp/api/2/law_data/322AC0000000026?response_format=xml&law_full_text_format=xml>，2026-12-29 刷新（任务 292，362,042 字节，2026-12-25 施行版）：令和6年法律第69号新增第十二条の二（防止对儿童的性暴力），第百三十三条随之补一句，第17条未变。此前版本：`2026-11-23-jp-egov-school-education.xml`（sha256 `3d8ee77a18ba5208a8f6ef924a82d666649bb32f255add96dbe48c050c835c30`）。
- `policy-sources/2026-11-23-jp-mext-foreign-children-school.html` → <https://www.mext.go.jp/a_menu/shotou/clarinet/004/1415154_00003.htm>

## SRC-455 在留申請在线范围与支付

- 在线申请的适用范围、再入国在线手续和指定支付处理费用。
- `policy-sources/2026-01-05-jp-isa-online-scope.pdf` → <https://www.moj.go.jp/isa/content/001351658.pdf>
- `policy-sources/2026-12-29-jp-isa-online-fees.html` → <https://www.moj.go.jp/isa/11_00107.html>

2026-12-29 刷新（任务 292，40,944 字节）：Q13 改为说明结算手续费的简易发票怎么看，链接的页面随之改名，手续费金额与支付方式未变。此前版本：`2026-11-29-jp-isa-online-fees.html`（sha256 `e0358eb4da71617ca63debf0a3c5b425fc7409630e63147bf1bde9390eca1e45`）。

任务 150（2026-11-29）刷新快照，此前版本：`2026-11-23-jp-isa-online-fees.html`。在线申请 FAQ 新增 Q11（姓名不分姓与名时的填写方法）、Q12（支付申请后不能更改支付方式）、Q13（结算手续费的适格请求书）及"在线申请的收据与适格请求书"一节；手续费金额与支付方式说明未变，`japan-full-reentry.ts` 引用的内容不受影响。

## SRC-456 生活・就労ガイドブック

- 目录及第1章入国・在留手続；新版永住制度理解的内容参考。
- `policy-sources/2026-11-23-jp-isa-kikin-japanese-guide.html` → <https://www.moj.go.jp/isa/support/portal/guidebook_all.html>
- `policy-sources/2026-11-23-jp-isa-guidebook-entry.pdf` → <https://www.moj.go.jp/isa/content/930004717.pdf>

## SRC-457 特定在留カード

- 「手数料」；功能、电子证书及附加费。
- `policy-sources/2026-11-23-jp-isa-integrated-card.html` → <https://www.moj.go.jp/isa/tokutei.html>

## SRC-458 特定活動告示与就労资格资料

- 第36・37号及别表第6–8；以及可计入就労资格的资料和指定研究、信息处理说明。
- `policy-sources/2026-12-01-jp-isa-designated-activities-notice.html` → <https://www.moj.go.jp/isa/policies/bill/nyukan_hourei_h02.html>，2026-12-13 刷新（20,671 字节）：索引页将最近改正更新为令和 8 年 12 月 1 日法務省告示第 90 号并换用新 PDF。此前版本：`2026-11-23-jp-isa-designated-activities-notice.html`。
- `policy-sources/2026-12-01-jp-isa-designated-activities-notice.pdf` → <https://www.moj.go.jp/isa/content/001476108.pdf>，2026-12-13 刷新（227,712 字节）：新版替代已返回 404 的旧 PDF，修改第 5 号、删去第 15 号与别表第 4、更新别表第 12 的滑雪等级名称，本项目引用的第 36、37 号与别表第 6–8 未变。此前版本：`2026-11-23-jp-isa-designated-activities-notice.pdf`。
- `policy-sources/2026-11-23-jp-isa-designated-work.pdf` → <https://www.moj.go.jp/isa/content/001436513.pdf>
- `policy-sources/2026-11-23-jp-isa-designated-activities-list.pdf` → <https://www.moj.go.jp/isa/content/001389017.pdf>
- `policy-sources/2026-11-23-jp-isa-designated-research.html` → <https://www.moj.go.jp/isa/applications/status/designatedactivities07.html>
- `policy-sources/2026-11-23-jp-isa-designated-information-processing.html` → <https://www.moj.go.jp/isa/applications/status/designatedactivities08.html>

## SRC-459 東京・広島法務局帰化证据清单

- 分国籍及办理局的纳税、社会保险、居住等证据窗口。
- `policy-sources/2026-11-23-jp-tokyo-kika-evidence.html` → <https://houmukyoku.moj.go.jp/tokyo/page000001_00891.html>
- `policy-sources/2026-11-23-jp-hiroshima-kika-china-evidence.html` → <https://houmukyoku.moj.go.jp/hiroshima/page000001_01045.html>

## SRC-460 国籍法官方参考英译

- 第6条 p3；以 SRC-111 日文为准。
- `policy-sources/2026-11-23-jp-moj-nationality-translation.pdf` → <https://www.japaneselawtranslation.go.jp/ja/laws/download/4713/14/s25Aa001470504je16.0_r4A102.pdf>
- 2026-12-11（任务 216）：直接访问上面的 PDF 地址返回 HTTP 303，跳到 `/redirect.html`，页面说明须从 TOP 画面操作（2026-12-07 在 CI 上为 403）。不是撤档，是站点不允许深链，登记为 dynamic，需在浏览器中从首页进入人工核对。

## SRC-461 普通再入国与難民旅行証明書手续

- 審査基準、手数料、オンライン申請及旅行证件的适用。
- 再入国許可申請「申請期間」「受付時間」「オンライン申請」分别说明出境前递交、平日窗口受理和在线合并申请条件。
- `policy-sources/2026-11-22-jp-isa-reentry-application.html` → <https://www.moj.go.jp/isa/immigration/procedures/16-5.html>
- `policy-sources/2026-11-23-jp-isa-refugee-travel-application.html` → <https://www.moj.go.jp/isa/refugee/procedures/16-7.html>
- `policy-sources/2026-11-23-jp-isa-refugee-travel.html` → <https://www.moj.go.jp/isa/refugee/procedures/ryokou_00001.html>

## SRC-462 驻外领事费用

- 领事费政令第1条第1項第5・6号，及省令本则与别表。
- 中国大陆的人民币数额取自省令別表第一「中華人民共和国」栏（单位"元"）：第5行再入国许可延期 145，第6行難民旅行証明書延期 120。香港另有一栏。折算须落在政令的日元范围内（2,900–3,100 与 2,400–2,600）。
- 适用到哪天（任务 262，2026-12-22 核对）：登记的令和8年外務省令第18号版（2026-07-01 施行）仍是现行版，e-Gov 的[修订列表](https://laws.e-gov.go.jp/api/2/law_revisions/327M50000020004)里没有未施行的后续版本，本则与附則也没有写截止日。修订列表自 2017 年起每年 4 月 1 日都换新表（3 月公布），所以参数 `jpConsularTableConfirmedThrough` 取 2027-03-31。2020、2022、2023、2024、2026 年的 1 月 1 日另有改定，逐版比对，中国一栏的这两行都没有变；现在的两个数自 2025-04-01 版起未变。
- `policy-sources/2026-11-23-jp-egov-consular-fees-order.xml` → <https://laws.e-gov.go.jp/api/2/law_data/327CO0000000074?response_format=xml&law_full_text_format=xml>
- `policy-sources/2026-11-23-jp-egov-consular-fees-regulation.xml` → <https://laws.e-gov.go.jp/api/2/law_data/327M50000020004?response_format=xml&law_full_text_format=xml>

## 德国完整版登记备注（第 20 阶段，任务 90）

SRC-100、101、103、106–108 复用已有快照。SRC-104、105 的议会材料继续保留，本次补入已公布的法令正文。柏林 LEA 的办事标准按当地范围使用。以下逐项列出快照对应的网址。

### SRC-410 Aufenthaltsverordnung（签发、处理、证件收费及境内申请）

对应 AufenthV §§ 39、41 的境内申请条件，以及 §§ 44–53 的费率、预缴、未成年人及减免。`§ 45 Nr. 2`：延长居留许可、欧盟蓝卡或 ICT 卡，再居留不超过 3 个月的 96 欧元（Buchst. a），超过 3 个月的 93 欧元（Buchst. b）。

- `policy-sources/2026-11-23-de-aufenthv.html` → <https://www.gesetze-im-internet.de/aufenthv/BJNR294510004.html>

### SRC-411 Einbürgerungstestverordnung 与联邦政府入籍收费答复

EinbTestV §§ 1–5 规定入籍考试构成、联邦考点费用和生效。BT-Drs. 20/8575 对问题 34 的答复载明欧元收费的起算期间。

- `policy-sources/2026-11-23-de-bt-20-8575.pdf` → <https://dserver.bundestag.de/btd/20/085/2008575.pdf>
- `policy-sources/2026-11-23-de-einbtestv-5.html` → <https://www.gesetze-im-internet.de/einbtestv/__5.html>
- `policy-sources/2026-11-23-de-einbtestv.html` → <https://www.gesetze-im-internet.de/einbtestv/BJNR164900008.html>

### SRC-412 Integrationskursverordnung（整合课程、考试与费用）

IntV §§ 9、17、20 涵盖课程分担、减免和结业考试。

- `policy-sources/2026-11-23-de-intv.html` → <https://www.gesetze-im-internet.de/intv/BJNR337000004.html>

### SRC-413 Bundesmeldegesetz（入住登记和住所证明）

BMG §§ 17、19、27 涵盖通常登记期限、住房提供者的证明及例外。

- `policy-sources/2026-11-23-de-bmg.html` → <https://www.gesetze-im-internet.de/bmg/BJNR108410013.html>

### SRC-414 柏林 LEA：Einbürgerung

使用 Voraussetzungen 和 Nachweis der staatsbürgerlichen Kenntnisse 两节，限当地受理和证明材料。

- `policy-sources/2026-12-13-de-berlin-einbuergerung.html` → <https://service.berlin.de/dienstleistung/318998/>，2026-12-13 刷新（62,775 字节）：ePayment 故障公告滚动。

### SRC-415 柏林 LEA：生计审查与家庭需要

使用 Voraussetzungen、Krankenversicherung 和 Erforderliche Unterlagen，结合家庭成员与可计净收入评估需要。

- `policy-sources/2026-11-23-de-berlin-lebensunterhalt.html` → <https://service.berlin.de/dienstleistung/354205/>

### SRC-416 柏林 LEA：辅助保护者定居

使用 Voraussetzungen，区分辅助保护的裁量定居与 § 26 Abs. 3 请求权。其中写明庇护程序的时间一般最多计 2 年（PD-761）。

- `policy-sources/2026-12-13-de-berlin-subsidiaer.html` → <https://service.berlin.de/dienstleistung/352770/>，2026-12-13 刷新（59,675 字节）：ePayment 故障公告及 Aktuelle Hinweise 标题整块撤下，定居条件未变。此前版本：`2026-11-23-de-berlin-subsidiaer.html`。

### SRC-417 柏林 LEA：企业经营者定居

使用 Voraussetzungen，核对实际企业经营、持续性及证明。

- `policy-sources/2026-11-23-de-berlin-selbstaendige.html` → <https://service.berlin.de/dienstleistung/326564/>

### SRC-418 柏林 LEA：子女定居

使用 Voraussetzungen 中 16 岁生日和成年家庭居留分支。

- `policy-sources/2026-12-13-de-berlin-kinder.html` → <https://service.berlin.de/dienstleistung/324863/>，2026-12-13 刷新（61,603 字节）：ePayment 故障公告滚动。

### SRC-419 柏林 LEA：一般定居

使用 Voraussetzungen 交叉核对 § 9 的语言、知识、住房、养老与许可。其中写明人道许可持有人的庇护程序时间一般最多计 2 年（PD-761）。

- `policy-sources/2026-12-13-de-berlin-allgemein.html` → <https://service.berlin.de/dienstleistung/121864/>，2026-12-13 刷新（71,008 字节）：ePayment 故障公告滚动。

### SRC-420 欧盟蓝卡年度公告与联邦政府蓝卡指南

两份 BAnz 公告的 p1 分别覆盖 2025 和 2026 年；联邦指南用于岗位、认可、合同和低工资档。2024 年按 SRC-425 的当年计费上限核算。

- BAnz AT 04.12.2024 B2 p1 公布 2025 年一般档 €48,300、低档 €43,759.80。BAnz AT 18.12.2025 B3 p1 公布 2026 年一般档 €50,700、低档 €45,934.20。两份公告均按法定养老保险年度缴费基数上限的 50% 和 45.3% 公布年度税前工资门槛。
- 联邦政府英文网页的 Overview 小节列一般档与短缺职业低档，young professionals 与 IT specialists 小节分别列各自路径的低档，金额与 2026 年公告及德文流程图 p1 的对应档一致。英文 HTML 按小节定位。旧 HTML 是人机验证页，只作抓取记录。德文流程图为另行发布的一页 PDF，继续保留。
- `policy-sources/2026-11-23-de-banz-2025-b2-blaue-karte.pdf` → <https://www.bundesanzeiger.de/pub/publication/6yuuiNCa7LgGKapMrQK/content/6yuuiNCa7LgGKapMrQK/BAnz%20AT%2004.12.2024%20B2.pdf>
- `policy-sources/2026-11-23-de-banz-2026-b3-blaue-karte.pdf` → <https://www.bundesanzeiger.de/pub/publication/REViP4bN6jVdpGxPaiQ/content/REViP4bN6jVdpGxPaiQ/BAnz%20AT%2018.12.2025%20B3.pdf?inline=>
- `policy-sources/2026-11-23-de-mig-blue-card.html` → <https://www.make-it-in-germany.com/en/visa-recognition/visa-types/eu-blue-card>
- `policy-sources/2026-12-22-de-mig-blue-card.html` → <https://www.make-it-in-germany.com/en/visa-recognition/visa-types/eu-blue-card>，2026-12-22 刷新（任务 266，140,125 字节，由用户在浏览器里存回，官网对脚本返回人机验证页）：只有导航、视频文字稿和咨询服务一句的文字变化，蓝卡条件与金额没有变。此前版本：`2026-12-01-de-mig-blue-card.html`（sha256 `47df3d63e5e7fc4ac575fbb9431f4a34df9b3e792c720299203571f474c6c28a`）。
- `policy-sources/2026-11-23-de-mig-blue-card.pdf` → <https://www.make-it-in-germany.com/fileadmin/1_Rebrush_2022/a_Fachkraefte/PDF-Dateien/3_Visum_u_Aufenthalt/Visagrafik_DE/Visum_Blaue_Karte_DE.pdf>

### SRC-421 联邦政府 Make it in Germany：Niederlassungserlaubnis

- 德文网页的正文用于交叉核对 Fachkräfte、Blaue Karte EU 和德国毕业者的定居条件。该页没有单列 AufenthG § 9 一般定居标准，页末的五年和 60 个月属于 § 9a Daueraufenthalt-EU 小节。一般定居以 SRC-100 §§ 2、9 为准。
- `policy-sources/2026-12-22-de-mig-niederlassung.html` → <https://www.make-it-in-germany.com/de/ankommen-bleiben/dauerhaft-in-deutschland/niederlassungserlaubnis>，2026-12-22 刷新（任务 266，112,364 字节，官网发来的原始 HTML，由用户在浏览器里存回，官网对脚本返回人机验证页）：只有导航、页内目录、错字、一处项目名称和咨询服务一句的文字变化，定居条件没有变。此前版本：`2026-12-02-de-mig-niederlassung.html`（浏览器渲染后保存的 DOM 副本，sha256 `94aa485d056dd68503a72035170ec79e65ef7406e9eb2568d9adce133326399a`）。
- `policy-sources/2026-11-23-de-mig-niederlassung.html` 是人机验证页，仅保留作抓取记录，不作规则依据。

### SRC-422 FreizügG/EU（自由流动及永久居住权）

FreizügG/EU §§ 2–6、12 区分自由流动权源、通常及提前取得、永久居住权证明与失权。

- `policy-sources/2026-11-23-de-freizuegg.html` → <https://www.gesetze-im-internet.de/freiz_gg_eu_2004/BJNR198600004.html>

### SRC-423 SGB VI §§ 35、235（法定退休年龄）

§ 35 Satz 2 与 § 235 Abs. 2 的出生年表确定普通难民档的退休节点。

- `policy-sources/2026-11-23-de-sgb-vi-235.html` → <https://www.gesetze-im-internet.de/sgb_6/__235.html>
- `policy-sources/2026-11-23-de-sgb-vi-35.html` → <https://www.gesetze-im-internet.de/sgb_6/__35.html>

### SRC-424 BZRG §§ 46、51、52（前科消除与使用限制）

BZRG §§ 46、51、52 适用于是否已到消除期以及能否使用境外或既有裁判，结合 StAG § 12a 核对。

- `policy-sources/2026-11-23-de-bzrg-46.html` → <https://www.gesetze-im-internet.de/bzrg/__46.html>
- `policy-sources/2026-11-23-de-bzrg-51.html` → <https://www.gesetze-im-internet.de/bzrg/__51.html>
- `policy-sources/2026-11-23-de-bzrg-52.html` → <https://www.gesetze-im-internet.de/bzrg/__52.html>

### SRC-425 SVBezGrV 2024、2026、2027 与 2026 年 Fachkräfte 工资公告

SVBezGrV § 4 与生效条款规定年度计费基数，2026 年 BAnz B2 的 p1 为首次技术人员许可的金额。

SVBezGrV 2027（BGBl. 2026 I Nr. 387，2026-12-18 签署并公布，2 页）§ 5 Abs. 1 Nr. 1（p2）把 2027 年一般养老保险缴费上限定为每年 €106,200（每月 €8,850），§ 6 规定 2027-01-01 生效。按 AufenthG § 18g 的 50% 与 45.3%，2027 年蓝卡年薪门槛为 €53,100 与 €48,108.60；按 § 18 Abs. 2 Satz 1 Nr. 5 的 55%，首次技术人员许可（年满 45 岁）为 €58,410。内政部 2027 年的 BAnz 公告到 2026-12-22 还没有见到（2025、2026 年的公告分别于 2024-12-04、2025-12-18 刊出），见到后补登记并核对。

- `policy-sources/2026-11-23-de-banz-2026-b2-fachkraft.pdf` → <https://www.bundesanzeiger.de/pub/publication/qiidOUvOxBc4NVmtxPl/content/qiidOUvOxBc4NVmtxPl/BAnz%20AT%2018.12.2025%20B2.pdf>
- `policy-sources/2026-11-23-de-svbezgrv-2024.html` → <https://www.gesetze-im-internet.de/svbezgrv_2024/BJNR1420A0023.html>
- `policy-sources/2026-11-23-de-svbezgrv-2026.html` → <https://www.gesetze-im-internet.de/svbezgrv_2026/BJNR1160A0025.html>
- `policy-sources/2026-12-18-de-svbezgrv-2027.pdf` → <https://www.recht.bund.de/bgbl/1/2026/387/regelungstext.pdf?__blob=publicationFile>

### SRC-426 BMAS、RBSFV 2026、SGB XII §§ 28a、134、Haushaltsbegleitgesetz 2027、RBEG 2027 政府草案（家庭需求标准）

RBSFV 2026 §§ 1–2 与 BMAS 的 2026 Regelbedarf 表定各档数额，2026-01-01 起适用。

Haushaltsbegleitgesetz 2027（BGBl. 2026 I Nr. 393，2026-12-21 签署并公布，27 页，419,465 字节）Art. 10 修订 SGB XII，按 Art. 18 Abs. 2 Nr. 2（p25）自 2026-12-22 生效：

- § 134 Abs. 1（Art. 10 Nr. 6，p22）：按 2023 年收入与支出抽样调查（EVS 2023）新测算的数额，不论比 2026-12-31 的高还是低，2027-04-01 起都用 2026-12-31 的数额，用到 2028-06-30；新测算的数额生效前，也沿用 2026-12-31 的。所以 2026-01-01 至 2028-06-30 各档数额不变。
- § 134 Abs. 2（同页）：下次调整在 2028-07-01，以新测算的数额为基础。
- § 28a Abs. 1（Art. 10 Nr. 2，p21）：不重新测算的年份，每年 7 月 1 日调整；此前是 1 月 1 日。
- § 40（Art. 10 Nr. 5，p22）：调整条例最迟在当年 4 月 30 日定。
- 同一部法律的 Art. 8（p21，同日生效）把 SGB II § 20 Abs. 1a 里"当年适用"的条例改成"相应期间适用"的条例，SGB II 的 Regelbedarf 因此沿用同一套数额。

重新测算数额的法律（RBEG 2027）还没有通过。[联邦劳动部进度页](https://www.bmas.de/DE/Service/Gesetze-und-Gesetzesvorhaben/regelbedarfsermittlungsgesetz-2027.html)（2026-12-22 核对；没有归档，按 docs/versioning.md §2.2 每月人工看）列出内阁 2026-12-21 通过的[政府草案](https://www.bmas.de/SharedDocs/Downloads/DE/Gesetze/Regierungsentwuerfe/regelbedarfsermittlungsgesetz-2027.pdf?__blob=publicationFile&v=1)（183 页，1,795,813 字节，印刷页码与物理页序相同），要点如下：

- Art. 1 § 8 Abs. 1（pp8–9）：新测算的数额，第 1 至 6 档为 €556、€500、€445、€472、€382、€354。
- Art. 1 § 8 Abs. 2（p9）、Art. 5 Nr. 13（p23，SGB XII § 28 附表）：2027-04-01 至 2028-06-30 用 €563、€506、€451、€471、€390、€357，与 § 134 的结果相同。
- Art. 14（pp36–37）：RBSFV 2026 于 2027-03-31 后失效；Art. 18 Abs. 1（p39）：2027-04-01 生效。草案没有改 § 134。

- `policy-sources/2026-12-21-de-bmas-regelbedarf.html` → <https://www.bmas.de/DE/Arbeit/Grundsicherung-fuer-Arbeitsuchende/Leistungen-und-Bedarfe-in-der-Grundsicherung-fuer-Arbeitsuchende/leistungen-und-bedarfe-in-der-grundsicherung-fuer-arbeitsuchende-art.html>，2026-12-21 刷新（任务 248，574,770 字节）：日期抬头又由 "01. Juli 2026" 显示为 "01. July 2026"；导航 "Mehr Power fürs Fachkräfteland" 改为 "Deutscher Fachkräftepreis 2027" 与 "Kampagne: Mehr Power fürs Fachkräfteland" 两项。Regelbedarf 金额未变。此前版本：`2026-12-13-de-bmas-regelbedarf.html`（sha256 `3601fb2cbc0084bc19bdc014fde1c052c87c5501be655383a1c455d69c872e53`；2026-12-13 刷新，573,525 字节：站点导航重排）、`2026-12-01-de-bmas-regelbedarf.html`。
- `policy-sources/2026-11-23-de-rbsfv-2026.pdf` → <https://www.gesetze-im-internet.de/rbsfv_2026/RBSFV_2026.pdf>
- `policy-sources/2026-12-22-de-sgb-28a.html` → <https://www.gesetze-im-internet.de/sgb_12/__28a.html>，2026-12-22 刷新（任务 263，5,468 字节）：换成修订后的条文，与 Art. 10 Nr. 2（pp21–22）逐字相同。此前版本：`2026-11-23-de-sgb-28a.html`（修订前的条文，sha256 `dd753f9581a3d31c6c9101215ba676239ba698888a16ca899e0cab577a4c42a5`）。
- `policy-sources/2026-12-22-de-sgb-134.html` → <https://www.gesetze-im-internet.de/sgb_12/__134.html>（4,689 字节）：与 Art. 10 Nr. 6（p22）逐字相同。
- `policy-sources/2026-12-21-de-haushaltsbegleitgesetz-2027.pdf` → <https://www.recht.bund.de/bgbl/1/2026/393/regelungstext.pdf?__blob=publicationFile>
- `policy-sources/2026-12-21-de-rbeg-2027-regierungsentwurf.pdf` → <https://www.bmas.de/SharedDocs/Downloads/DE/Gesetze/Regierungsentwuerfe/regelbedarfsermittlungsgesetz-2027.pdf?__blob=publicationFile&v=1>

任务 150（2026-11-29）刷新快照，此前版本：`2026-11-23-de-bmas-regelbedarf.html`。bmas.de 日期抬头的月份显示为英文 "July"（服务器语言设置，"01. Juli 2026" → "01. July 2026"），正文与 Regelbedarf 金额未变。此后 12-13 又显示为 "Juli"、12-21 再显示为 "July"；任务 248 起来源检查把 bmas.de `<time>` 日期里的德文、英文月名读作同一个月（日、年与月份本身照常比较），只是月名语言来回变时报 markup-only，不必标 dynamic。

### SRC-427 柏林 LEA：德国公民家属定居

使用 Voraussetzungen、Krankenversicherung，结合 SRC-435 的家庭收入判例。

- `policy-sources/2026-12-13-de-berlin-de-familie.html` → <https://service.berlin.de/dienstleistung/327012/>，2026-12-13 刷新（60,981 字节）：ePayment 故障公告滚动。

### SRC-428 柏林 LEA：难民定居与两档生计

使用 Gesicherter Lebensunterhalt durch eigenes Einkommen 的两档定义，仅适用于柏林资料所述情形。Besitz der Aufenthaltserlaubnis 一节写明，庇护程序和其他准许的居留都计入年限（PD-126）。

- `policy-sources/2026-12-13-de-berlin-fluechtlinge.html` → <https://service.berlin.de/dienstleistung/326554/>，2026-12-13 刷新（58,516 字节）：ePayment 故障公告及 Aktuelle Hinweise 标题整块撤下，定居条件未变。此前版本：`2026-11-23-de-berlin-fluechtlinge.html`。

### SRC-429 柏林 LEA：Daueraufenthalt–EU

使用 Voraussetzungen 下的 Altersversorgung、Krankenversicherung 等小节及 Gebühren。

- `policy-sources/2026-12-22-de-berlin-daueraufenthalt-eu.html` → <https://service.berlin.de/dienstleistung/324281/>，2026-12-22 刷新（任务 265，64,695 字节，由用户在浏览器里下载）：ePayment 故障公告滚动，只多 12 月 3–4 日一条，其余文字与上一版相同。此前版本：`2026-12-13-de-berlin-daueraufenthalt-eu.html`（sha256 `4f781f42aa2052527758f8df8410082a56f42770e9966c294403d3dff8fa8d3d`）。

### SRC-430 柏林 LEA：Fachkräfte 定居

使用 Voraussetzungen 中的 Arbeitsplatz、Altersversorgung 和语言条件。

- `policy-sources/2026-12-13-de-berlin-fachkraefte.html` → <https://service.berlin.de/dienstleistung/326558/>，2026-12-13 刷新（61,583 字节）：ePayment 故障公告滚动。

### SRC-431 柏林 LEA：蓝卡定居

使用 Voraussetzungen，核对持卡、合格就业、缴费和德语档。

- `policy-sources/2026-12-22-de-berlin-blaue-karte.html` → <https://service.berlin.de/dienstleistung/326556/>，2026-12-22 刷新（任务 265，60,666 字节，由用户在浏览器里下载）：ePayment 故障公告滚动，只多 12 月 3–4 日一条，其余文字与上一版相同。此前版本：`2026-12-13-de-berlin-blaue-karte.html`（sha256 `3efb6784e8661ae4ed87d938fece3b50addc13be5cd21d0caa9129d6733aacc7`）。

### SRC-432 BAMF：LiD 实施说明及整合课程结业标准

ZQ DaZ 的章节 Abschluss des Integrationskurses（印刷页 180）说明 LiD 结业成绩；Durchführungshinweise Nr. 4、12 说明外部考生费用。

- `policy-sources/2026-11-23-de-bamf-daz-abschluss.pdf` → <https://www.bamf.de/SharedDocs/Anlagen/DE/Integration/Integrationskurse/Lehrkraefte/konzeption-fuer-die-zusatzqualifizierung-von-lehrkraeften-neu-pdf.pdf?__blob=publicationFile&v=6>
- `policy-sources/2026-11-23-de-bamf-lid.pdf` → <https://www.bamf.de/SharedDocs/Anlagen/DE/Integration/Integrationskurse/Kurstraeger/Traegerrundschreiben/Anlagen/2023/traegerrundschreiben-20230425-03-anlage2.pdf?__blob=publicationFile&v=3>

### SRC-433 PAuswGebV 与 2026 年身份证收费修正

PAuswGebV § 1 Abs. 1 与 2026 I Nr. 31 Art. 4、10 共同确定身份证两档费率和生效日。

- `policy-sources/2026-11-23-de-bgbl-ausweis-2026-31.pdf` → <https://www.recht.bund.de/bgbl/1/2026/31/regelungstext.pdf?__blob=publicationFile>
- `policy-sources/2026-11-23-de-pauswgebv.html` → <https://www.gesetze-im-internet.de/pauswgebv/__1.html>

### SRC-434 2017 年居留收费调整的议会资料与公报索引、2023 年加急收费公报

2017 年原刊正文未取得，使用公报目录及 BT-Drs. 18/12050 Art. 2–3 与委员会报告。加急附加费以 2023 I Nr. 290 Art. 3、13 为据。§ 35 未成年特例的历史起算仍列 PD-359。

- `policy-sources/2026-11-23-de-bgbl-gebuehren-2017-index.html` → <https://www.bgbl.de/xaver/bgbl/start.xav?start=%2F%2F%2A%5B%40attr_id%3D%27I_2017_47_inhaltsverz%27%5D>
- `policy-sources/2026-11-23-de-bt-18-12050.pdf` → <https://dserver.bundestag.de/btd/18/120/1812050.pdf>
- `policy-sources/2026-11-23-de-gebuehren-2017-beschluss.pdf` → <https://dserver.bundestag.de/btd/18/124/1812402.pdf>
- `policy-sources/2026-11-23-de-bundesgesetzblatt-2023-290.pdf` → <https://www.recht.bund.de/bgbl/1/2023/290/regelungstext.pdf?__blob=publicationFile&v=2>

### SRC-435 BVerwG 1 C 12.10、1 C 21.09（家庭生计）

1 C 12.10、1 C 21.09 的 Leitsätze 和 Entscheidungsgründe 涵盖特定德国家属的家庭缺口及供养范围。

- `policy-sources/2026-11-29-de-bverwg-1c12-10.html` → <https://www.bverwg.de/160811U1C12.10.0>
- `policy-sources/2026-11-29-de-bverwg-1c21-09.html` → <https://www.bverwg.de/161110U1C21.09.0>

任务 150（2026-11-29）刷新快照，此前版本：`2026-11-23-de-bverwg-1c12-10.html`、`2026-11-23-de-bverwg-1c21-09.html`。bverwg.de 站点导航 "Präsidentin/Präsident" 改为 "Präsident"，判决正文未变。

### SRC-436 SGB VI §§ 159、160（年度养老计费上限）

SGB VI §§ 159、160 规定养老计费上限的调整和年度条例。

- `policy-sources/2026-11-23-de-sgb-vi-159.html` → <https://www.gesetze-im-internet.de/sgb_6/__159.html>
- `policy-sources/2026-11-23-de-sgb-vi-160.html` → <https://www.gesetze-im-internet.de/sgb_6/__160.html>

### SRC-437 指令 2003/109/EG（欧盟长期居民，合并文本）

欧盟出版局合并文本 Art. 3–7、9 涵盖适用范围和长期居民资格。跨成员国折算须同时满足德国转置条文。Art. 4(2) 第三段由第 2024/1347 号条例修改：国际保护受益人从申请保护到发证的时间计入五年，葡萄牙的 PD-726 引用这一段。

- `policy-sources/2026-11-23-de-eu-2003-109-de.html` → <https://publications.europa.eu/resource/cellar/9d5fe9f4-69bd-11f1-ae88-01aa75ed71a1.0005.02/DOC_1>

### SRC-438 BGBl. 2022 I S. 2817 及 2026 I Nr. 111、221、318（移民法修正及生效）

2022 I S. 2817 Art. 2 Nr. 1、Art. 4 修改 § 26 Abs. 3。自 2023-01-01 起，两档均核对 BAMF 的 Widerruf／Rücknahme 通知。普通档自 2026-06-12 起增加 Entzug，§ 52 的辅助保护引文同步更新。见 2026 I Nr. 111 Art. 2 Nr. 12、Art. 7 Nr. 2、Art. 13 Abs. 2。Nr. 221、318 保留档案的后续修法版本。

2026 I Nr. 111 Art. 1 还修改了 AsylG，2026-06-12 起施行（Art. 13 Abs. 2，p40）。Nr. 72（p18）是 § 67 的现行全文：庇护程序中的居留在没有 VO (EU) 2024/1348 规定的停留权时终止，列了八种情形，没有离境，也没有期限。Nr. 66（p17）的 § 63 只规定发给证明（Bescheinigung），由联邦移民与难民局或外国人管理局签发，证明到期不是 § 67 的终止情形。Nr. 39（p11）的 § 32 把默示撤回申请引到该条例第 41 条；Nr. 41 删去 § 33。用于逐份核查里的庇护程序中的居留（PD-759）。

- `policy-sources/2026-11-23-de-bundesgesetzblatt-2026-111.pdf` → <https://www.recht.bund.de/bgbl/1/2026/111/regelungstext.pdf?__blob=publicationFile>
- `policy-sources/2026-11-23-de-bundesgesetzblatt-2026-221.pdf` → <https://www.recht.bund.de/bgbl/1/2026/221/regelungstext.pdf?__blob=publicationFile>
- `policy-sources/2026-11-23-de-bundesgesetzblatt-2026-318.pdf` → <https://www.recht.bund.de/bgbl/1/2026/318/regelungstext.pdf?__blob=publicationFile>

### SRC-439 BGBl. 2023 I Nr. 217（技术移民法改革与生效）

2023 I Nr. 217 Art. 1 Nr. 7、Art. 2 Nr. 12、Art. 12 规定蓝卡和技术人员定居改革的分段施行。

- `policy-sources/2026-11-23-de-bundesgesetzblatt-2023-217.pdf` → <https://www.recht.bund.de/bgbl/1/2023/217/regelungstext.pdf?__blob=publicationFile>

## 加拿大完整版（第 20 阶段，任务 85）

SRC-074–078 的八份时间计算快照沿用原登记。下列编号按主题成组；组内法律、部长指令、临时政策和办理指南的效力分别按文件及其生效日判读。PDF 定位使用物理页序。

### SRC-260 Citizenship Act 与两部 Citizenship Regulations

- a · `2026-11-23-ca-citizenship-act.xml`（XML current 2025-12-29 / last amended 2025-12-15）。[官方原文](https://laws-lois.justice.gc.ca/eng/XML/C-29.xml)
- b · `2026-11-23-ca-citizenship-regulations.xml`（XML current 2026-10-29 / last amended 2026-10-23）。[官方原文](https://laws-lois.justice.gc.ca/eng/XML/SOR-93-246.xml)
- c · `2026-11-23-ca-citizenship-regulations-no2.xml`（XML current 2026-07-21 / last amended 2026-07-15）。[官方原文](https://laws-lois.justice.gc.ca/eng/XML/SOR-2015-124.xml)

### SRC-261 Immigration and Refugee Protection Act 与 Regulations

- a · `2026-11-29-ca-irpa.xml`（XML current 2026-11-12 / last amended 2026-11-03）。2026-11-03 生效的修订：新增 s.6.1，修改 ss.24、25、99–100、110、111.1、112、161、170，新增 ss.100.1、102.1–102.2，废除 s.109.1，均与难民申请有关（新 s.6.1 的指定代表人另见 IRPR s.13.4）；ss.28、31 未变。此前版本：`2026-11-23-ca-irpa.xml`。[官方原文](https://laws-lois.justice.gc.ca/eng/XML/I-2.5.xml)
- b · `2026-11-29-ca-irpr.xml`（XML current 2026-11-12 / last amended 2026-11-03）。SOR/2026-218 修改 s.10(1) 引语（28(b)–(e)，"shall" 改 "must"）、s.12.1（新增 (k.1)）、s.12.2、s.28（新增 (e)）、s.37、s.206，新增 ss.13.4–13.9、159.001–159.002、159.71，修改 ss.159、159.4–159.5、159.8–159.92。除 s.13.4(1)(a)（执行遣返令的程序中须为当事人指定代表人）外均与难民申请或保护有关，模拟器都没有建模；ss.1、2、11、12、61 未变。此前版本：`2026-11-23-ca-irpr.xml`。[官方原文](https://laws-lois.justice.gc.ca/eng/XML/SOR-2002-227.xml)

### SRC-262 IRCC 成人及未成年人入籍指南、CRA 税务指引

- a · `2026-11-23-ca-citizenship-eligibility.html`（2026-04-21）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-citizenship/adult-minor/who.html)
- b · `2026-11-23-ca-citizenship-adult-guide.html`（2026-06-23）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/application/application-forms-guides/cit0002.html)
- d · `2026-11-23-ca-citizenship-minor-51-guide.html`（2026-03-24）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/application/application-forms-guides/cit0403.html)
- e · `2026-11-23-ca-citizenship-minor-52-details.html`（2025-09-11）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-citizenship/adult-minor/who/minor-types.html)
- f · `2026-12-29-ca-citizenship-check-eligibility.html`（2025-09-11，54,128 字节）。2026-12-29（任务 292）换上：原来列妨碍入籍情形的页面已返回 404，官网自己的链接也还指着旧地址。逐条对照，旧页列的情形这一页都写了，年限相同：在加拿大服刑、假释或缓刑，在境外服刑，未结的刑事程序，移除令，战争罪与危害人类罪，5 年内因虚报被拒，10 年内因欺诈撤籍，4 年内境内外定罪，成为永久居民后的恐怖主义、叛国、间谍定罪或加入与加拿大交战的武装。这一页另写明恐怖主义须判 5 年以上、叛国与间谍须判无期。旧页另有两句这一页没有，本站没有引用：因欺诈撤籍的不能恢复国籍，审理期间出现这些情形的须联系 IRCC。服刑、假释、缓刑不计天数的例外，这一页写的与 SRC-077 FAQ A11 相同。页面逐题作答才显示下一题，依次答 Yes、No、No 就到 “Do any of the following apply to you”。此前版本：`2026-11-23-ca-citizenship-prohibitions.html`（2025-09-04，sha256 `6b46892272cf0878ec0341fe8da672dcbb6beff147ddf26b280985fcf29186c6`）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-citizenship/adult-minor/who/check-adult-eligibility.html)
- g · `2026-12-21-ca-cra-newcomers.html`（2026-12-21）。2026-12-21 刷新（任务 248，103,941 字节）：CRA 新移民税务页按浅白语言整页改写，例如 "For most newcomers, this starts the first day you live in Canada." 改为 "For many newcomers, this begins on the date you arrive to live in Canada."，首次报税的示例年份由 2025／2026 改为 2026／2027；报税期限 April 30、自雇 June 15、魁省另报的说明与 "when you must file a tax return" 链接都还在。CA-R09 引 "Canada’s tax system" 一节（税年为 1 月 1 日至 12 月 31 日，多数人须在次年 4 月 30 日前报税），逐年报税状态由用户确认（PD-242）；原定位 "Do you have to file a tax return?" 在本页新旧两版里都不是标题，2026-12-21 改正（任务 248 第 1 轮审核）。页面当天在定时检查之后又改过一次，本快照是任务 247 分拣时的版本。此前版本：`2026-11-23-ca-cra-newcomers.html`（2026-08-03，sha256 `3046628369b3975bb6409a9efe59cb548dfdfe7a92c8e8b183c10a472921d5be`）。[官方原文](https://www.canada.ca/en/revenue-agency/services/tax/international-non-residents/individuals-leaving-entering-canada-non-residents/newcomers-canada-immigrants.html)
- h · `2026-11-23-ca-citizenship-minor-52-form.html`（2026-02-24）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/application/application-forms-guides/cit0003.html)

### SRC-263 IRCC 入籍语言、考试及豁免

- a · `2026-12-29-ca-citizenship-adult-forms.html`（2026-04-21，93,083 字节）。引 “Language skills document (adults 18 to 54 only)” 一节。2026-12-29（任务 292）换上：原来的语言证明页已返回 404，官网自己的链接也还指着旧地址。年龄（签名时 18 至 54 岁）和等级（听、说达到 CLB 4）与旧页相同，另列出各项考试的最低分、LINC／CLIC 与六个省的课程证书；总的要求写成一句的在 d。有一处不同：旧页说中学或大专以上课程读完或在读的都可以交证明，这一页只写读完的；本站问的是证明有没有获接受，不受影响。此前版本：`2026-11-23-ca-citizenship-language.html`（2025-09-11，sha256 `b573e07309da32ca4bffdb874bc7ffaa27be8e00176029c5c61c61c568669791`）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-citizenship/adult-minor/how/adult-forms-documents.html#language)
- b · `2026-11-23-ca-citizenship-test.html`（2026-03-31）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-citizenship/test/study.html)
- c · `2026-11-23-ca-citizenship-waiver.html`（2026-03-05）。2026-12-29 起返回 404，最近一次比较成功是 2026-12-22。a 和 d 两页都没有写全豁免理由，只说因残障等原因做不到的、或出于同情理由的可以申请，它们的链接也还指着旧地址；理由仍以本快照为准，不再联网核对。最接近的现行页面是 a 的 [Waiver (exemption) documents](https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-citizenship/adult-minor/how/adult-forms-documents.html#waiver-documents-details) 一节。站内没有链接到这一页，规则只看豁免有没有获准（PD-259）。[官方原文（旧地址）](https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-citizenship/become-canadian-citizen/eligibility/waiver/who.html)
- d · `2026-12-29-ca-citizenship-check-eligibility.html`（与 SRC-262 f 同一文件）。18 至 54 岁的须随申请交材料，证明英语或法语的听、说达到 CLB 4 以上；语言一题答 “don’t have proof of my language skills” 时显示。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-citizenship/adult-minor/who/check-adult-eligibility.html)

### SRC-264 IRCC 费用表与生效日期

- a · `2026-12-16-ca-fee-list.html`（2026-12-16）。2026-12-21 刷新（任务 248，69,318 字节）：删去 9 处 "increased December 1, 2026" 标注，所在行金额未变，Date modified 改为 2026-12-16；所引 PR、公民身份、生物识别、不准入、身份恢复等金额未变。此前版本：`2026-12-01-ca-fee-list.html`（2026-12-01，sha256 `2034c6c8018ff9f5274d02810054a4a9f5dc2e9cbe5b4420c5e135f276681764`），该版不准入、身份恢复与 IEC 费用切换到已公布的新金额；PR、公民身份与生物识别费用未变。此前版本：`2026-11-29-ca-fee-list.html`、`2026-11-23-ca-fee-list.html`。[官方原文](https://ircc.canada.ca/english/information/fees/fees.asp)
- b · `2026-12-01-ca-fee-changes.html`（2026-12-01）。不准入和 IEC 涨费用语改为已生效，11 月 25 日版所列金额未变。此前版本：`2026-11-29-ca-fee-changes.html`、`2026-11-23-ca-fee-changes.html`。[官方原文](https://ircc.canada.ca/english/information/fees/fee-changes.asp)
- c · `2026-11-23-ca-citizenship-fee.html`（2026-03-27）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/news/notices/right-citizenship-fee-increasing.html)

### SRC-265 IRCC 永居身份、PR card 与 PRTD

- a · `2026-11-23-ca-pr-status.html`（2026-04-09）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/permanent-residents/status.html)
- b · `2026-11-23-ca-pr-card-guide.html`（2026-10-16）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/application/application-forms-guides/guide-5445-applying-permanent-resident-card-card-first-application-replacement-renewal-change-gender-identifier.html)
- c · `2026-11-23-ca-prtd-guide.html`（2025-07-30）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/application/application-forms-guides/guide-5529-applying-permanent-resident-travel-document.html)
- d · `2026-11-29-ca-pr-residency-pdi.html`（2023-09-01）。2026-11-29 刷新：只是页首固定说明 "It’s posted" 措辞变化。此前版本：`2026-11-23-ca-pr-residency-pdi.html`。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/corporate/publications-manuals/operational-bulletins-manuals/permanent-residence/card/permanent-resident-determination.html)

### SRC-266 IRCC 准入、体检、警证与生物识别

- a · `2026-11-23-ca-inadmissibility.html`（2026-07-23）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/admissibility-enforcement/inadmissibility/reasons.html)
- b · `2026-11-23-ca-medical-pr.html`（2026-08-04）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/application/medical-police/medical-exams/requirements-permanent-residents.html)
- c · `2026-11-23-ca-police.html`（2026-02-19）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/application/medical-police/police-certificates.html)
- d · `2026-11-23-ca-medical-excessive-demand.html`（2026-07-23）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/admissibility-enforcement/inadmissibility/medical.html)
- e · `2026-11-23-ca-biometrics.html`（2026-11-19）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/biometrics/who-needs-to-give.html)
- f · `2026-11-23-ca-medical-public-policy.html`（2024-10-04）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/corporate/mandate/policies-operational-instructions-agreements/public-policies/excempt-ime-2024.html)
- g · `2026-11-23-ca-police-validity.html`。2026-02-19。“How long your police certificate is valid” 分别说明现居国的六个月效期和原居国的签发时点。“If you need a request letter” 说明可应 IRCC 要求补交。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/application/medical-police/police-certificates/when.html)
- h · `2026-11-23-ca-pnp-checklist.pdf`。IMM 0199（2026-05），第 3 页第 11 项，Base PNP 的警证签发时点。
- `policy-sources/2026-11-23-ca-pnp-checklist.pdf` → <https://www.canada.ca/content/dam/ircc/documents/pdf/english/kits/forms/imm0199/01-05-2026/imm0199e.pdf>
- i · `2026-11-23-ca-quebec-checklist.pdf`。IMM 5690（2026-05），第 3 页第 11 项，魁省技术移民的联邦警证签发时点。
- `policy-sources/2026-11-23-ca-quebec-checklist.pdf` → <https://www.canada.ca/content/dam/ircc/documents/pdf/english/kits/forms/imm5690/01-05-2026/imm5690e.pdf>
- j · `2026-11-23-ca-police-hong-kong.html`。IRCC 香港指引（2026-03-10）“Police certificates and IRCC requirements” 第 1–3 项。IRCC 收到申请后按需发信，香港警方收到该信后办理，并将警证直送 IRCC。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/application/medical-police/police-certificates/how/hong-kong.html)
- k · `2026-11-23-ca-police-dubai.html`。Dubai Police “Police Clearance Certificate” 服务说明首段末句，证书自签发起有效三个月。[官方原文](https://sps.dubaipolice.gov.ae/wps/wcm/connect/DubaiPolice_en/DubaiPolice/Our-Services/Good-Conduct-Certificate?presentationtemplate=DubaiPolice_Design_2_0/details)

### SRC-267 IRCC 三类 Express Entry 项目的资格

- a · `2026-11-23-ca-ee-fsw.html`（2026-11-18）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/who-can-apply/federal-skilled-workers.html)
- b · `2026-11-23-ca-ee-cec.html`（2026-11-18）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/who-can-apply/canadian-experience-class.html)
- c · `2026-11-23-ca-ee-fst.html`（2026-11-18）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/who-can-apply/federal-skilled-trades.html)

### SRC-268 IRCC Express Entry 资金、语言与学历认证

- a · `2026-11-23-ca-ee-funds.html`（2026-11-18）。资金表标 “Updated July 7, 2025”，没有写截止日，IRCC 更新前一直适用；2026-12-22 核对正文未变。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/documents/proof-funds.html)
- b · `2026-11-23-ca-ee-language.html`（2026-10-16）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/documents/language-test.html)
- c · `2026-11-23-ca-ee-eca.html`（2026-10-16）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/documents/education-assessment.html)

### SRC-269 IRCC Express Entry 部长指令、临时政策、排名与邀请

- a · `2026-11-23-ca-ee-mi-index.html`（2026-11-18）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/corporate/mandate/policies-operational-instructions-agreements/ministerial-instructions/express-entry-application-management-system.html)
- b · `2026-11-23-ca-ee-changes.html`（2026-11-18）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/changes.html)
- c · `2026-11-23-ca-ee-lmia-policy.html`（2026-11-03）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/corporate/mandate/policies-operational-instructions-agreements/public-policies/exempt-lmia-express-entry.html)
- d · `2026-12-21-ca-ee-rounds.html`（2026-12-21）。2026-12-22 刷新（任务 263，33,997 字节）：正文文字未变，Date modified 由 2026-10-16 改为 2026-12-21。此前版本：`2026-11-23-ca-ee-rounds.html`（sha256 `6aa70fcd85a9f019cbd8d909e7aecfa793d27a99fc9f42658999f6595e00e351`）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/rounds-invitations.html)
- e · `2026-11-23-ca-ee-mi.html`（2026-11-18）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/corporate/mandate/policies-operational-instructions-agreements/ministerial-instructions/express-entry-application-management-system/current.html)
- f · `2026-11-23-ca-ee-amendment-2.html`（2026-11-18）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/corporate/mandate/policies-operational-instructions-agreements/ministerial-instructions/express-entry-application-management-system/amendment-2026-2.html)
- g · `2026-12-13-ca-ee-crs.html`（2026-11-03）。2026-12-13 刷新（59,707 字节）：删去系统重算分数及暂停抽签的临时公告，CRS 计分表未变；Date modified 仍为 2026-11-03，快照用抓取日命名。此前版本：`2026-11-23-ca-ee-crs.html`。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/check-score/crs-criteria.html)
- h · `2026-11-23-ca-ee-amendment-1.html`（2026-11-03）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/corporate/mandate/policies-operational-instructions-agreements/ministerial-instructions/express-entry-application-management-system/amendment-2026-1.html)
- i · `2026-11-23-ca-ee-high-wage.html`（2026-11-23）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/check-score/high-wage.html)

### SRC-270 IRCC Atlantic Immigration Program

- a · `2026-11-23-ca-aip-eligibility.html`（2026-05-28）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/atlantic-immigration/how-to-immigrate/eligibility.html)
- b · `2026-11-23-ca-aip-job.html`（2026-09-22）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/atlantic-immigration/how-to-immigrate/job-offer.html)
- c · `2026-11-23-ca-aip-funds.html`（2026-05-28）。资金表标 “Updated July 29, 2025”，没有写截止日，IRCC 更新前一直适用；2026-12-22 核对正文未变。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/atlantic-immigration/proof-funds.html)
- d · `2026-11-23-ca-aip-program.html`（2026-06-22）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/atlantic-immigration/how-to-immigrate.html)
- e · `2026-11-23-ca-aip-language.html`（2026-05-28）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/atlantic-immigration/language-testing.html)
- f · `2026-11-23-ca-aip-work.html`（2026-05-28）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/atlantic-immigration/how-to-immigrate/work-experience.html)
- g · `2026-11-23-ca-aip-education.html`（2026-06-22）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/atlantic-immigration/education-assessment.html)
- h · `2026-11-23-ca-aip-settlement.html`（2026-05-28）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/atlantic-immigration/settlement-service-provider-organizations.html)
- i · `2026-11-23-ca-aip-institutions.html`（2025-02-27）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/atlantic-immigration/post-secondary-institutions.html)

### SRC-271 IRCC 省提名联邦阶段、递交通道及 BC 提名后指引

- a · `2026-11-23-ca-pnp.html`（2026-09-14）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/provincial-nominees.html)
- b · `2026-11-23-ca-pnp-base.html`（2026-06-05）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/provincial-nominees/non-express-entry.html)
- c · `2026-11-23-ca-pnp-ee.html`（2026-04-17）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/provincial-nominees/express-entry.html)
- d · `2026-11-23-ca-bc-nominees.html`（2025-09-10）。“Post-nomination support for workers” 首段及 “Conditions of nomination” 首段，核对证书上的联邦递交期限和在审期间的提名条件。[官方原文](https://www.welcomebc.ca/immigrate-to-b-c/for-nominees)
- e · `2026-12-08-ca-pnp-federal-intake.html`（2026-12-08；2026-12-12 刷新：删去页首的 AIPP 历史说明（AIPP 小节仍保留）。Rural Community Immigration Pilot 最后发证日为 2026-12-31，当日获发推荐证书者最迟可在 2027-06-30 当日递交，2027-07-01 起停止收件，转为常设 Rural Community Immigration Program。常设项目的推荐证书有效期最长 12 个月（签发的经济发展机构可撤销，见快照第 606 行）。下述两段未变。此前版本为 `2026-11-29-ca-pnp-federal-intake.html`（2026-03-23，只是页首固定说明 "It’s posted" 措辞变化）和 `2026-11-23-ca-pnp-federal-intake.html`）。“Confirmation of provincial nomination” 的有效期段及 “Atlantic Immigration Program (AIP)” 的背书有效期段，完整申请在到期日当天收件仍有效。审理期间自然到期无须延证。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/corporate/publications-manuals/operational-bulletins-manuals/permanent-residence/economic-classes/procedures-centralized-intake-office-paper-based-non-applications.html)
- f · `2026-11-23-ca-pnp-ee-nomination.html`（2026-03-24）。“If the province or territory withdraws your nomination” 的 Situation 2 末段，递交前被撤回须拒绝邀请，递交后撤回则 IRCC 拒绝该申请。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/provincial-nominees/express-entry/get-confirm-nomination.html)

### SRC-272 Ontario Workforce Priority 法规、资格及程序

- a · `2026-11-23-ca-ontario-reg.html`（见快照页内版本）。2026-12-29 在浏览器里看，仍是 2026-06-25 起的一版，最近一次修改是 O. Reg. 204/26（e-Laws 更新到 2026-12-10）。[官方原文](https://www.ontario.ca/laws/regulation/170422)
- b · `2026-11-29-ca-ontario-workforce.html`（Updated 2026-11-18）。"Work experience" 一节：全职改定义为每周至少 30 小时有偿工作，删去原 "12 个月内 780／390／1,170 小时" 的表述；同岗定义为同一雇主、NOC 代码与工作地点；6／3 个月（连续，12 个月内）与 9 个月（累计，2 年内）不变。"Express Entry" 提名一节改为须保持 Express Entry 档案有效直到收到 IRCC 邀请。此前版本：`2026-11-23-ca-ontario-workforce.html`。[官方原文](https://www.ontario.ca/page/ontario-workforce-priority-stream)
- c · `2026-12-22-ca-ontario-updates.html`（Updated 2026-12-22，378,977 字节）。2026-12-29 刷新（任务 292）：新增 December 22 一条 “Ontario’s 2026 nomination allocation reached”，2026 年各类别共发出 14,119 个提名，名额用完；仍收新申请，在审的继续审理，还没有获批的按 2027 年名额处理。已写进政策变更日志，提名与申请条件不变。此前版本：`2026-12-04-ca-ontario-updates.html`（Updated 2026-12-04，378,050 字节，2026-12-11 抓取，sha256 `49ed64a3d8343138009581a9866062974e8ca7c4de8f94f0dd02e4ee6950fea2`），该版新增 2026-12-01 三轮 Ontario Workforce Priority 邀请（Healthcare、Francophone、General，附分数线与 NOC 清单，并要求在加拿大持有效工签或学签、与提供工作的雇主至少 13 个月经验）；所引 August 4 条目未变，本项目不建模单轮邀请条件与分数线。此前版本：`2026-11-23-ca-ontario-updates.html`（Updated 2026-11-09，sha256 `1788b951b4b9db8d70f988b4629a17788ca8c07079f0b40670682360a9f548fd`）。[官方原文](https://www.ontario.ca/page/2026-ontario-immigrant-nominee-program-updates)
- d · `2026-11-23-ca-ontario-application.html`（Updated 2026-10-20）。“Cost to apply” 列 CAD 1,500 与 2,000，没有写截止日；2026-12-22 核对正文未变，O. Reg. 422/17 也仍是 2026-06-25 起的一版。[官方原文](https://www.ontario.ca/page/oinp-application-process)

### SRC-273 Québec PSTQ、CSQ、自足金、法语及价值观

- b · `2026-12-29-ca-quebec-requirements.html`（Last update 2026-12-15）。2026-12-29 刷新（任务 292，91,812 字节）：只有自足金合同附表的大小标注由 157 Kb 改为 252 Kb，正文未变。此前版本：`2026-12-15-ca-quebec-requirements.html`（Last update 2026-12-15，sha256 `17df7c45349d924bb0424f99107f6c7ba1aad4df3744bf3daae6b4c877b347b4`），该版 2026-12-21 刷新（任务 248，91,812 字节）：魁省全站页脚改版，Last update 由 2026-12-08 改为 2026-12-15，正文未变。此前版本：`2026-12-08-ca-quebec-requirements.html`（Last update 2026-12-08，94,891 字节，2026-12-11 抓取，sha256 `ed5c1f510ef1dca4cca10064ffe55e840779facca6c3c181d597fa2064a41afe`），该版英文页按法文页改写受规管职业与认可证明的措辞，删去 "This list includes 11 documents that are accepted" 一段（认可文件改由 Arrima 下拉清单与对照表列出），被职业公会拒绝认可的后果改写为 "will not be able to be selected in Stream 3"；成就清单 PDF 大小标注 83→241 Kb。实质要求未变。此前版本：`2026-11-29-ca-quebec-requirements.html`（Last update 2026-11-27，sha256 `607f4fa0ceaa2d14352f62ec010d2a36053611df53c08e51f2cfdc63a6214a36`），该版相对更早版本：受规管职业说明重写，删去 "be attentive to details about certain occupations" 一段；Arrima 中只能选一份认可文件。此前版本：`2026-11-23-ca-quebec-requirements.html`。[官方原文](https://www.quebec.ca/en/immigration/permanent/skilled-workers/skilled-worker-selection-program/requirements)
- c · `2026-12-15-ca-quebec-invitations.html`（Last update 2026-12-15）。2026-12-21 刷新（任务 248，76,938 字节）：魁省全站页脚改版，Last update 由 2026-11-12 改为 2026-12-15，联系框图标加了无障碍标签，正文未变。此前版本：`2026-11-29-ca-quebec-invitations.html`（Last update 2026-11-12，sha256 `6c45a1020f2196831524ad981aae39ddbde7632b1bc6dbcf6e9a1d01dc667aec`），该版 2026-11-29 刷新：只是站点页脚 "Gouvernement du Québec" 一行删去。此前版本：`2026-11-23-ca-quebec-invitations.html`。[官方原文](https://www.quebec.ca/en/immigration/permanent/skilled-workers/skilled-worker-selection-program/invitation)
- d · `2026-12-29-ca-quebec-apply.html`（Last update 2027-01-01）。处理进度为审理 2026 年 4–5 月收件的申请（12-17 更新）。Actions to be taken 的步骤 1 要求获邀日起 30 天内回应，步骤 2 要求通常在接受后 60 天内递交，等待职业认可的 Stream 3 例外另行核对（PD-253）。2026-12-29 刷新（任务 292，68,695 字节）：甄选费换成 2027-01-01 起的数，申请人 970、随行每人 207，与 SRC-830 一致，其余未变。此前版本：`2026-12-18-ca-quebec-apply.html`（Last update 2026-12-18，sha256 `cf5a825937310b3a643a06e3c092fde3eed882da0b070ef23484844613377a25`），该版 2026-12-21 刷新（任务 248，68,511 字节）：魁省全站页脚改版；PSTQ 审理进度由 3–4 月收件改为 4–5 月收件，信息更新日由 11-25 改为 12-17，Last update 由 2026-11-27 改为 2026-12-18；步骤 1、2 的期限未变。此前版本：`2026-12-15-ca-quebec-apply.html`（sha256 `8e4e63c3b79b980106f1eaecad1ab1120e40bfae4073df78f4adad9fe44c188a`），该版 2026-12-15 刷新（71,592 字节）：只有 "Pouvoir de dérogation" 附件大小标注由 501 Kb 改为 607 Kb（GPI 4.1 节 2026-12-11 改版，本项目未用），正文未变。此前版本：`2026-11-29-ca-quebec-apply.html`，该版相对更早版本：处理进度改为审理 2026 年 3–4 月收件的申请。此前版本：`2026-11-23-ca-quebec-apply.html`。[官方原文](https://www.quebec.ca/en/immigration/permanent/skilled-workers/skilled-worker-selection-program/applying)
- e · `2026-11-23-ca-quebec-federal.html`（2025-06-12）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/quebec-skilled-workers/eligibility.html)
- f · `2026-12-29-ca-quebec-funds.pdf`（自足金合同附表，标明 2027-01-01 至 2027-12-31，1 页）。2026-12-29 刷新（任务 292，257,852 字节）：三个月的数额换成 2027 年的，单人 4,081，两名成人 5,986；行列与 2026 年版相同。“Exemples de calcul” 里，2 名成人带 3 名未成年人的 “Somme exigée” 还印着 2026 年的 7 531，合计与正表都是 7 769，用 7,769。此前版本：`2026-11-23-ca-quebec-funds.pdf`（2026-01-01 至 2026-12-31 的数额，sha256 `fd6a995aba5d61b4e502b55ff68f168d8b4872ee556d5c7e72ba8b37d9544c14`），2026-12-31 及以前递交的仍按它核对。
- `policy-sources/2026-12-29-ca-quebec-funds.pdf` → <https://cdn-contenu.quebec.ca/cdn-contenu/immigration/formulaires/fr/bareme_autonomie_financiere_programmes_immigration.pdf>
- g · `2026-12-21-ca-quebec-values.html`（Last update 2026-06-17）。2026-12-21 刷新（任务 248，45,712 字节）：魁省全站页脚改版，正文与 Last update 未变。此前版本：`2026-11-29-ca-quebec-values.html`（Last update 2026-06-17，sha256 `cac1e36e8592d60e1f0bafeda75cf43532facd55dabbdb06fc90140cc14c87b2`），该版 2026-11-29 刷新：只是站点页脚一行删去。此前版本：`2026-11-23-ca-quebec-values.html`。[官方原文](https://www.quebec.ca/en/immigration/receiving-attestation-values)
- h · `2026-12-15-ca-quebec-values-test.html`（Last update 2026-12-15）。2026-12-21 刷新（任务 248，42,910 字节）：魁省全站页脚改版，Last update 由 2026-11-10 改为 2026-12-15，正文未变。此前版本：`2026-11-29-ca-quebec-values-test.html`（Last update 2026-11-10，sha256 `7ddbf8df08b9cdab7493416b51f2aa43043aa84f23fccf55d459744b23e17f4c`），该版 2026-11-29 刷新：只是站点页脚一行删去。此前版本：`2026-11-23-ca-quebec-values-test.html`。[官方原文](https://www.quebec.ca/en/immigration/receiving-attestation-values/online-assessment-attestation-values)
- i · `2026-12-21-ca-quebec-examination.html`（Last update 2026-12-15）。2026-12-21 刷新（任务 248，62,829 字节）：魁省全站页脚改版，Last update 由 2026-11-27 改为 2026-12-15，正文未变。此前版本：`2026-12-15-ca-quebec-examination.html`（Last update 2026-11-27，sha256 `780f7148955120e2106d6a26053da3824777dc5f7338b6045c083d6302f0e8b4`），该版 2026-12-15 刷新（66,107 字节）：只有两处 "Pouvoir de dérogation" 附件大小标注由 501 Kb 改为 607 Kb，正文未变。此前版本：`2026-11-29-ca-quebec-examination.html`，该版相对更早版本：正文未变，只有更新日期与站点页脚。此前版本：`2026-11-23-ca-quebec-examination.html`。[官方原文](https://www.quebec.ca/en/immigration/permanent/skilled-workers/skilled-worker-selection-program/examination)
- j · `2026-12-15-ca-quebec-french.html`（Last update 2026-12-15）。职业公会文件只在 Stream 3 接受：魁省职业公会颁发的正式执照（regular licence，有效或过期不超过两年），其他执照一律不接受，AMF、CCQ 不是职业公会；OQLF 考试证明须两年内，且考试须由魁省职业公会或 OACIQ 规定。2026-12-21 刷新（任务 248，46,864 字节）：魁省全站页脚改版，Last update 由 2026-11-27 改为 2026-12-15，措辞逐字未变。`orderPageUpdatedEn`（2026-11-27）仍以此前版本 `2026-11-29-ca-quebec-french.html`（Last update 2026-11-27，sha256 `ca095cd81a728fa3129db4b6933ab6b3236ada5c9883afc53c89ff3716a5773a`）为据，不随新日期改（PD-466）；该版相对更早版本删去 "Knowledge of English" 一节。更早版本：`2026-11-23-ca-quebec-french.html`。[官方原文](https://www.quebec.ca/en/immigration/permanent/skilled-workers/skilled-worker-selection-program/requirements/knowledge-french)
- k · `2026-11-23-ca-quebec-regulated.pdf`（见快照页内版本）。
- `policy-sources/2026-11-23-ca-quebec-regulated.pdf` → <https://cdn-contenu.quebec.ca/cdn-contenu/immigration/formulaires/fr/PSTQ/LIS_PSTQ_PTA_Professions_reglementees.pdf>
- l · `2026-12-09-ca-quebec-achievements.pdf`（Version du 9 décembre 2026，1 页，247,039 字节，2026-12-11 抓取）。清单末增 "Être bénéficiaire du Programme Leaders émergents Impact + Canada"，其余成就不变；CA-R68 只让用户确认有清单所列成就或合作方书面意见，未枚举清单。此前版本：`2026-11-23-ca-quebec-achievements.pdf`（Version du 18 novembre 2026，sha256 `78afe65d94fcb36a74266fec4b1723a12587c6b2c08bd0b1f419c607628f78db`）。
- `policy-sources/2026-12-09-ca-quebec-achievements.pdf` → <https://cdn-contenu.quebec.ca/cdn-contenu/immigration/formulaires/fr/PSTQ/LIS_PSTQ_Accomplissements_exceptionnels.pdf>
- m · `2026-12-11-ca-quebec-federal-apply.html`（Date modified 2026-12-11）。2026-12-13 刷新（35,646 字节）：IRCC 将魁省主管部门改称 Ministère de l’Immigration et de l’Intégration (MII)，“You must now apply online” 下 CSQ 在 IRCC 作出决定前继续有效的说明未变。此前版本：`2026-11-23-ca-quebec-federal-apply.html`。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/quebec-skilled-workers/apply.html)

### SRC-274 IRCC 配偶、伴侣与子女担保

- a · `2026-11-23-ca-family-sponsor.html`（2026-06-23）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/family-sponsorship/spouse-partner-children/eligibility.html)
- b · `2026-11-23-ca-family-sponsored.html`（2026-09-11）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/family-sponsorship/spouse-partner-children/who-you-can-sponsor.html)
- c · `2026-11-23-ca-family-guide.html`（2026-04-23）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/application/application-forms-guides/guide-5289-sponsor-your-spouse-common-law-partner-conjugal-partner-dependent-child-complete-guide.html)
- d · `2026-11-23-ca-family-income.html`（2025-07-29）。收入表题为 “Federal Income Table, 2025”，没有写截止日。IRPR s.2 “minimum necessary income” 以加拿大统计局最近一版低收入线为准，不按日历年，所以 IRCC 更新前一直适用；2026-12-22 核对正文未变。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/application/application-forms-guides/imm1283.html)
- e · `2026-11-29-ca-family-status-policy.html`（2026-11-26）。目录中 "Pilot program to exempt …" 改称 "Public policy to exempt …"，该政策正文见 SRC-570。此前版本：`2026-11-23-ca-family-status-policy.html`。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/corporate/publications-manuals/operational-bulletins-manuals/permanent-residence/non-economic-classes/family-class-spouse.html)
- f · `2026-11-23-ca-family-lack-status-policy.html`（2018-03-12）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/corporate/mandate/policies-operational-instructions-agreements/immigration-refugee-protection-act-spousal-policy.html)
- g · `2022-09-01-ca-family-spouse-checklist.pdf`。IMM 5533（2022-09），第 6 页第 3 项 “For Minor Child(ren)”。担保人非另一法定家长时，按每名随行未成年人核对同意、监护安排或缺件说明。[官方原文](https://www.canada.ca/content/dam/ircc/documents/pdf/english/kits/forms/imm5533/01-09-2022/imm5533e.pdf)
- `policy-sources/2022-09-01-ca-family-spouse-checklist.pdf` → <https://www.canada.ca/content/dam/ircc/documents/pdf/english/kits/forms/imm5533/01-09-2022/imm5533e.pdf>

### SRC-275 Québec 家庭担保承诺、收入、限额与费用

- a · `2026-12-15-ca-quebec-family.html`（Last update 2026-12-15）。2026-12-21 刷新（任务 248，25,029 字节）：魁省全站页脚改版，Last update 由 2026-06-23 改为 2026-12-15，正文未变。此前版本：`2026-12-01-ca-quebec-family.html`（Last update 2026-06-23，sha256 `ba654fbf8e18509c33eff80aff2d8177bb9f4319aa70fbf4a17fa97b3fb978d2`）。[官方原文](https://www.quebec.ca/en/immigration/permanent/sponsor-family-member/sponsoring-spouse-conjugal-partner)
- b · `2026-12-15-ca-quebec-child.html`（Last update 2026-12-15）。2026-12-21 刷新（任务 248，25,108 字节）：魁省全站页脚改版，Last update 由 2026-06-23 改为 2026-12-15，正文未变。此前版本：`2026-12-01-ca-quebec-child.html`（Last update 2026-06-23，sha256 `32d2587032f40e1cbb96885f5ce7e6211b0274984b4a012a3dcf88aea1bb4aae`）。[官方原文](https://www.quebec.ca/en/immigration/permanent/sponsor-family-member/sponsoring-dependent-child)
- c · `2026-12-15-ca-quebec-sponsor-cap.html`（Last update 2026-12-15）。2026-12-21 刷新（任务 248，52,267 字节）：魁省全站页脚改版，Last update 由 2026-11-11 改为 2026-12-15，正文未变。此前版本：`2026-12-01-ca-quebec-sponsor-cap.html`（Last update 2026-11-11，sha256 `64c55f80a7a45739d84caa433e09a8cb7bf16355c3ef38e54ce9167a9a5c6187`）。[官方原文](https://www.quebec.ca/en/immigration/permanent/sponsor-family-member/rules-reception-applications)
- d · `2026-12-29-ca-quebec-family-income.html`（Last update 2027-01-01）。2026-12-29 刷新（任务 292，48,505 字节）：表 A、表 B 换成 2027-01-01 至 2027-12-31 的数额，标题加了 “to sponsor a family member”，其余未变。法文页、官网[计算器](https://www.quebec.ca/en/immigration/permanent/sponsor-family-member/calculating-income/calculating-required-income)的数据（18 种家庭人数、99 种被担保人组合）和公报（SRC-830）都是同一组数。此前版本：`2026-12-21-ca-quebec-family-income.html`（Last update 2026-01-01，2026 年数额，sha256 `0cabd02a0a52afe4753ee6905a91d9167193fe75e80a1ab26c07a6f30cc85903`），2026-12-31 及以前递交的仍按它核对；该版 2026-12-21 刷新（任务 248，48,279 字节）：魁省全站页脚改版，正文与 Last update 未变。此前版本：`2026-12-01-ca-quebec-family-income.html`（Last update 2026-01-01，sha256 `266f95c2f1d50aaecba8158e7b6b8562118574bb5be3174e0d83689846655195`）。[官方原文](https://www.quebec.ca/en/immigration/permanent/sponsor-family-member/calculating-income)
- e · `2026-12-15-ca-quebec-family-eligibility.html`（Last update 2026-12-15）。2026-12-21 刷新（任务 248，56,552 字节）：魁省全站页脚改版，Last update 由 2026-11-03 改为 2026-12-15，正文未变。此前版本：`2026-12-01-ca-quebec-family-eligibility.html`（Last update 2026-11-03，sha256 `61d022aea87d05d15902ac2fc93d2461372da68283a96d67987fa59dc32dbe68`）。[官方原文](https://www.quebec.ca/en/immigration/permanent/sponsor-family-member/sponsoring-spouse-conjugal-partner/verifying-your-eligibility)
- f · `2026-12-29-ca-quebec-family-undertaking.html`（Last update 2027-01-01）。2026-12-29 刷新（任务 292，74,269 字节）：费用换成 2027-01-01 起的数，第一人 346、其余每人 139，与 SRC-830 一致，其余未变。此前版本：`2026-12-21-ca-quebec-family-undertaking.html`（Last update 2026-01-01，sha256 `46ea021230b2200597255091f672c0e8f0b5572d648d11b9e346882622a63f38`），该版 2026-12-21 刷新（任务 248，74,269 字节）：魁省全站页脚改版；配偶担保的审理进度日由 11 月 4 日改为 11 月 18 日，Last update 仍为 2026-01-01，承诺条件未变。进度日在当天定时检查之后才改，本快照是任务 247 分拣时的版本。此前版本：`2026-12-15-ca-quebec-family-undertaking.html`（Last update 2026-01-01，sha256 `12c83adc00675efd788bb9b6a1b0720bf445a636247ac3e3971326fa2bf4e723`），该版 2026-12-15 刷新（77,124 字节）：配偶担保的审理进度日由 11 月 1 日改为 11 月 4 日，Last update 仍为 2026-01-01，承诺条件未变。此前版本：`2026-12-01-ca-quebec-family-undertaking.html`。[官方原文](https://www.quebec.ca/en/immigration/permanent/sponsor-family-member/sponsoring-spouse-conjugal-partner/submitting-undertaking-application)
- g · `2026-12-15-ca-quebec-child-eligibility.html`（Last update 2026-12-15）。2026-12-21 刷新（任务 248，60,326 字节）：魁省全站页脚改版，Last update 由 2026-11-03 改为 2026-12-15，正文未变。此前版本：`2026-12-01-ca-quebec-child-eligibility.html`（Last update 2026-11-03，sha256 `6142886a1fdbd963135b36bb14ef9b293530ddf4f647c8a2edc667d8c5b89d04`）。[官方原文](https://www.quebec.ca/en/immigration/permanent/sponsor-family-member/sponsoring-dependent-child/verifying-your-eligibility)
- h · `2026-12-29-ca-quebec-child-undertaking.html`（Last update 2027-01-01）。2026-12-29 刷新（任务 292，76,119 字节）：费用换成 2027-01-01 起的数（346、139），其余未变。此前版本：`2026-12-21-ca-quebec-child-undertaking.html`（Last update 2026-12-21，sha256 `7ec4157a12d01fa14767ab7d191190c18d0c1ea3e35a5555e2b2999921a93688`），该版 2026-12-21 刷新（任务 248，76,097 字节）：魁省全站页脚改版；子女担保的审理进度日由 11 月 4 日改为 11 月 18 日，Last update 由 2026-12-11 改为 2026-12-21，承诺条件未变。进度日在当天定时检查之后才改，本快照是任务 247 分拣时的版本。此前版本：`2026-12-11-ca-quebec-child-undertaking.html`（Last update 2026-12-11，sha256 `3c98bebbb542581cd4e0f755418fbbe7207e4b73cc7cdc28e6eb7b9c14937664`），该版 2026-12-13 刷新（78,952 字节）：子女担保的审理进度日由 11 月 2 日改为 11 月 4 日，Last update 改为 2026-12-11，承诺条件未变。此前版本：`2026-12-01-ca-quebec-child-undertaking.html`。[官方原文](https://www.quebec.ca/en/immigration/permanent/sponsor-family-member/sponsoring-dependent-child/undertaking-application)
- i · `2026-12-15-ca-quebec-family-duration.html`（Last update 2026-12-15）。2026-12-21 刷新（任务 248，59,197 字节）：魁省全站页脚改版，Last update 由 2026-11-03 改为 2026-12-15，正文未变。此前版本：`2026-12-01-ca-quebec-family-duration.html`（Last update 2026-11-03，sha256 `7f7e451cadc7df1f66a7cdb564efdb4e85f39d65b43c4f428acc7fedb090f2ab`）。[官方原文](https://www.quebec.ca/en/immigration/permanent/sponsor-family-member/sponsoring-spouse-conjugal-partner/responsibilities-undertaking)
- j · `2026-12-15-ca-quebec-family-relationship.html`（Last update 2026-12-15）。2026-12-21 刷新（任务 248，57,535 字节）：魁省全站页脚改版，Last update 由 2026-11-03 改为 2026-12-15，正文未变。此前版本：`2026-12-01-ca-quebec-family-relationship.html`（Last update 2026-11-03，sha256 `1159f642e09be4068c8d835a9b81d512d0c0b8449a6dcf39555ff5d13a01d290`）。[官方原文](https://www.quebec.ca/en/immigration/permanent/sponsor-family-member/sponsoring-spouse-conjugal-partner/verifying-eligibility-spouse-conjugal-partner)
- k · `2026-12-15-ca-quebec-child-relationship.html`（Last update 2026-12-15）。2026-12-21 刷新（任务 248，51,321 字节）：魁省全站页脚改版，Last update 由 2026-11-03 改为 2026-12-15，正文未变。此前版本：`2026-12-01-ca-quebec-child-relationship.html`（Last update 2026-11-03，sha256 `d3827586e49d3989763c9740a462e00f693a5e0be84ba70661f70bdf00fad1bc`）。[官方原文](https://www.quebec.ca/en/immigration/permanent/sponsor-family-member/sponsoring-dependent-child/verifying-eligibility-child)
- l · `2026-11-23-ca-quebec-family-undertaking-form.pdf`（见快照页内版本）。
- `policy-sources/2026-11-23-ca-quebec-family-undertaking-form.pdf` → <https://cdn-contenu.quebec.ca/cdn-contenu/immigration/formulaires/fr/Regroupement_familial/FO_engagement_regroupement_familial_A0546GF.pdf?1649339295=>

### SRC-276 IRCC 类别抽选与其他项目受理公告、魁省移民与融合部（MII，原 MIFI）受理规则

- a · `2026-11-23-ca-category-rounds.html`（2026-11-18）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/rounds-invitations/category-based-selection.html)
- b · `2026-11-23-ca-parents-grandparents.html`（2026-08-18）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/family-sponsorship/sponsor-parents-grandparents.html)
- c · `2026-12-15-ca-quebec-reception.html`（Last update 2026-12-15）。2026-12-21 刷新（任务 248，43,920 字节）：魁省全站页脚改版，Last update 由 2026-11-20 改为 2026-12-15，正文未变。此前版本：`2026-12-01-ca-quebec-reception.html`（Last update 2026-11-20，sha256 `39eb44d398b8714ada3b7706e64e92701fb6cd20420c291a901629d7fab082c8`）。[官方原文](https://www.quebec.ca/en/immigration/permanent/rules-procedures)

### SRC-277 StatCan LICO、IRCC 递交、警证与 offer

- a · `2026-11-23-ca-statcan-lico.html`（2026-04-29）。[官方原文](https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1110024101)
- b · `2026-11-23-ca-ee-apply.html`（2026-11-18）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/apply-permanent-residence.html)
- c · `2026-11-23-ca-ee-police.html`（2026-10-16）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/documents/police-certificates.html)
- d · `2026-12-09-ca-ee-job-offers.html`（Date modified 2026-12-09）。2026-12-13 刷新（36,194 字节）：删去系统重算分数及暂停抽签的临时公告，offer 说明未变。此前版本：`2026-11-23-ca-ee-job-offers.html`。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/documents/job-offer.html)

### SRC-278 Québec Gazette 魁省移民法规及 MII 法文要求

- b · `2026-11-23-ca-quebec-gazette.pdf`（见快照页内版本）。
- `policy-sources/2026-11-23-ca-quebec-gazette.pdf` → <https://www.publicationsduquebec.gouv.qc.ca/fileadmin/gazette/pdf_encrypte/lois_reglements/2026F/88289.pdf>
- e · `2026-11-23-ca-quebec-pstq-gazette.pdf`。印刷页 4959–4961 对应 PDF 第 3–5 页，印刷页 4972 对应 PDF 第 16 页。Arts. 31、32、32.1 位于第 3 页；arts. 32.2–32.6 位于第 4 页；arts. 32.7–32.14 位于第 5 页。多条合引从所列首条打开。
- `policy-sources/2026-11-23-ca-quebec-pstq-gazette.pdf` → <https://www.publicationsduquebec.gouv.qc.ca/fileadmin/gazette/pdf_encrypte/lois_reglements/2023F/80921.pdf>
- f · `2026-11-23-ca-quebec-procedure-gazette.pdf`。PDF p1（印刷 p5590）修订《Règlement sur la procédure en immigration》art. 5，把通常的 60 天期限写明从接受邀请起算，并列等待职业认可的 Stream 3 例外。
- `policy-sources/2026-11-23-ca-quebec-procedure-gazette.pdf` → <https://www.publicationsduquebec.gouv.qc.ca/fileadmin/gazette/pdf_encrypte/lois_reglements/2024F/84053.pdf>
- g · `2026-12-29-ca-quebec-req-fr.html`（Dernière mise à jour 2026-12-15）。2026-12-29 刷新（任务 292，102,304 字节）：只有自足金合同附表的大小标注由 157 Ko 改为 252 Ko，正文未变。此前版本：`2026-12-15-ca-quebec-req-fr.html`（Dernière mise à jour 2026-12-15，sha256 `a26a06b72794651e32eb40380dcb7a121395bed9a8d5fc8d05d60224dafcee30`），该版 2026-12-21 刷新（任务 248，102,304 字节）：魁省全站页脚改版，Dernière mise à jour 由 2026-12-07 改为 2026-12-15，正文未变。此前版本：`2026-12-07-ca-quebec-req-fr.html`（Dernière mise à jour 2026-12-07，105,087 字节，2026-12-11 抓取，sha256 `70d2a20197d85c02b86676a2e4187ec1999732af8cbec5125ee05955fd2a1c12`），该版受规管职业定义改写为"包含魁省保留活动、由监管机构管理的职业"，被拒绝认可的后果改写为 "vous ne pourrez pas être sélectionné dans le Volet 3"，另有措辞与 PDF 大小标注（83→241 Ko）调整；实质要求未变。此前版本：`2026-11-29-ca-quebec-req-fr.html`（Dernière mise à jour 2026-11-26，sha256 `ad48d4b533ca7684d84410273c988779fba4ef564efc38bf9ab8cfa5d42c7116`），该版相对更早版本：与 SRC-273b 同样改写；另删去 "Vous n’avez pas à être en emploi …" 一条注意事项。此前版本：`2026-11-23-ca-quebec-req-fr.html`。[官方原文](https://www.quebec.ca/immigration/permanente/travailleurs-qualifies/programme-selection-travailleurs-qualifies/exigences)
- h · `2026-12-15-ca-quebec-french-fr.html`（Dernière mise à jour 2026-12-15）。SRC-273j 的法文版，"Documents d’un ordre professionnel"：只在 Stream 3 接受魁省职业公会颁发的正式执照（valide ou expiré depuis deux ans ou moins），AMF、CCQ 不是职业公会；OQLF 考试合格证明须两年内，且考试须由魁省职业公会或 OACIQ 规定。与英文页一样没有写适用日期。2026-12-21 刷新（任务 248，50,588 字节）：魁省全站页脚改版，Dernière mise à jour 由 2026-11-25 改为 2026-12-15，措辞逐字未变。`orderPageUpdatedFr`（2026-11-25）仍以此前版本 `2026-11-29-ca-quebec-french-fr.html`（Dernière mise à jour 2026-11-25，sha256 `a4b0d84b5e44d324b37482a386300f1853f7e1e80d4d353e63ec396c81dcea3a`）为据，不随新日期改（PD-466）。[官方原文](https://www.quebec.ca/immigration/permanente/travailleurs-qualifies/programme-selection-travailleurs-qualifies/exigences/connaissance-francais)
- i · `2026-12-04-ca-quebec-tab-correspondance-francais.pdf`（2026-12-04 版，2026-12-13 归档，248,062 字节，2 页）。SRC-273j 与 SRC-278h 链接的 Échelle québécoise 对照表。p.1 列 TEF／TEFAQ／TEF Canada、TCF／TCF Québec／TCF Canada，p.2 列 DELF／DALF。每周直接核对 PDF 的 SHA-256。
- `policy-sources/2026-12-04-ca-quebec-tab-correspondance-francais.pdf` → <https://cdn-contenu.quebec.ca/cdn-contenu/immigration/formulaires/fr/PSTQ/TAB_PSTQ_Correspondance_niveaux_francais.pdf>

### SRC-279 OINP 雇主、AIP 清单、IRCC 医师政策及 Canada Gazette PNP 修订

- a · `2026-11-23-ca-ontario-employer-guide.html`（见快照页内版本）。[官方原文](https://www.ontario.ca/page/oinp-employer-guide?redirect_id=page%2Fontario-immigrant-nominee-program-oinp-employer-guide&redirect_year=2026?redirect_id=page%2Foinp-employer-job-offer-streams-employer-guide&redirect_year=2026)
- b · `2026-11-23-ca-aip-checklist.pdf`（见快照页内版本）。
- `policy-sources/2026-11-23-ca-aip-checklist.pdf` → <https://www.canada.ca/content/dam/ircc/documents/pdf/english/kits/forms/imm0155/01-01-2025/imm0155e.pdf>
- c · `2026-11-23-ca-ee-doctors.html`（2023-05-02）。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/corporate/mandate/policies-operational-instructions-agreements/public-policies/physicians-4-2023.html)
- d · `2026-11-23-ca-pnp-gazette.html`（2026-03-31）。[官方原文](https://gazette.gc.ca/rp-pr/p2/2026/2026-04-08/html/sor-dors63-eng.html)
- e · `2026-05-28-ca-aip-pr-application.html`。IRCC AIP 申请指引（2026-05-28）“Police certificates and clearances” 第 1–2 段，允许应要求补交，警证通常自签发日起有效一年。“If a minor (child) is immigrating without both parents or guardians (IMM 5604)” 列出同意或替代证明。[官方原文](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/atlantic-immigration/how-to-immigrate/permanent-residence.html)

## 爱尔兰完整版来源定位（任务 89）

沿用 SRC-091 的编纂版 ss14–18、29A（PDF pp19–28、35–36）、SRC-095 的 ISD 身份与居住评分、签发及补件指引、SRC-096 的升级与家庭团聚 FAQ，以及 SRC-097 的申请表与维持条件。以下 PDF 页码按物理页序。

2026-12-22 核对（任务 266）：irishimmigration.ie 拒绝脚本，登记的 30 份现行文件由用户在浏览器里存回，按每周核对的办法逐份比文字，都与快照相同，网页上的 PDF 链接也没有换。30 份是 29 个网页和居住计算器脚本，属于 SRC-095 至 097、381、382、384 至 386、388、389、398 至 400、405、409。没有重复归档，各行抓取日不改。PDF 没有逐份重下；SRC-392 的 Brexit FAQ 与 SRC-569 的 Form 8 不在这些网页的链接里。2026-12-24 用户在浏览器里存回这两份 PDF，sha256 与快照相同；Brexit FAQ 的官网页面现在链的是 `…/uploads/2022/04/…`，与登记的 `…/uploads/2022/03/…` 是同一文件。旧入籍页和签证费页有变动，见 SRC-381、SRC-406。

- **SRC-380** regs. 9–10、13；Forms 8–11；替换 Form 8 §§8、11–12 与 Form 11 §5。
- **SRC-381** Proof of identity、Proof of residence；Residency Affidavit；Changes to citizenship for people granted International Protection；Change of Address。
  - Change of Address（`2026-12-22-ie-citizen-change-of-address.html`，1,709,003 字节，2026-12-22 由用户在浏览器里存回）：想换地址的，在 Customer Service Portal 提交 Change of Personal Details 申请，写明新地址和开始居住的日期，附一份写有姓名和新地址的居住证明。没有写必须通知，也没有写期限。
  - 旧入籍页 <https://www.irishimmigration.ie/how-to-become-a-citizen/become-an-irish-citizen-by%20-naturalisation/> 2026-12-22 已跳转到 SRC-095 的入籍指南，从登记行撤下，快照 `2026-11-23-ie-citizen-legacy.html`（sha256 `ba3c2bb429b564fb79a7ea3741fb7b0c2b621d9651282b2e60f3977f77baacf0`）只作存档。规则里只有入籍的地址更新一项（IE-A12）引过它：旧页写换地址或邮箱有责任通知 Citizenship Division，入籍指南没有这一段，所以改引 Change of Address 页，说明按新页的原文写。
  - `2026-11-23-ie-citizen-affidavit.pdf` 对应 [官方 PDF](https://www.irishimmigration.ie/wp-content/uploads/citizenship/residency-affidavit-proof-form-citizenship-0092026.pdf)。
- **SRC-382** Eligibility；What is e-Vetting?。
- **SRC-383** Act ss4–5、9（含 s9(2)(c)(i)–(ii) 住址变更的事前告知与搬家后 48 小时申报）、19；S.I. 421/2025 regs. 1–5。
- **SRC-095** Guide 的 Reckonable Residence for Refugees or people with international protection、70 Days Absence Rule 及 Document requirements for minors。难民专项区分递交前一年与此前累计期，并说明部长可按个案豁免。
- **SRC-095** Guide 的 Reckonable Residence for Citizens of an EEA country, Switzerland or the UK 说明可用历史居住文件证明居住。一般和配偶的居住期分别见 SRC-091 ss15(1)(c)、15A(1)(e)–(f)，配偶的婚姻或民事伴侣关系年限见 s15A(1)(c)，缺席见 s15C。
- **SRC-097** Eligibility、If your application is successful（许可可能被撤销）、How do I renew my Without Condition As To Time permission? 及 What are the conditions attached to my Stamp 5 permission。Stamp 5 线上 IRP 续期材料另见 SRC-384 的 Stamp 5 Renewals 清单。
- **SRC-384** Stamp 1、Stamp 1G (1)、Stamp 3 (3)、Stamp 4 (1)–(4)、(7)–(8)、(12)、Stamp 5、Stamp 4 EUFam 与 WA 的登记及续期清单。在线续期 When should I submit a Renewal Application? 载明在共和国境内递交、IRP 到期前 12 周开放。Introduction 包含线上更换 Stamp 类别。登记 FAQ 的 Travel and Re-Entry Visas 区分持有效 IRP 返爱与紧急返爱签证，并要求后者的许可覆盖到计划返爱日。
- **SRC-384** Stamp 4 (3) 的 First Time Registrations 第 6 项列医疗或旅行保险，有效期为 12 个月或覆盖全部较短停留期。同一表的 Renewals 列现有 IRP 和相应文件。已登记许可的配偶线上换签见 SRC-388 的 How do I apply? → Resident in the State on an existing permission，以及 SRC-387 June 2026 §5.5 注 20 所链接的 ISD 换签页，Criteria to change immigration permission → Change of Immigration Status from Stamp 1 → Stamp 4。[ISD 换签页](https://www.irishimmigration.ie/registering-your-immigration-permission/changing-your-immigration-permission/)
- **SRC-384** 2026-12-11 刷新（任务 216）：首次登记材料页 `2026-12-11-ie-registration-first.html`（1,846,955 字节）的学生家属一项增"已毕业转 Stamp 1G 的博士生"的配偶及家属，所引 Stamp 1、1G、4 等首次登记段未变；续期页 `2026-12-11-ie-registration-renew.html`（1,734,552 字节）改为 "Before you Apply – A Checklist" 结构，更新处理进度与 2026-12/2027-01 出行确认通知，补件逾期即拒且不能重开，"up to 12 weeks prior to its expiry date" 与 €300 未变。此前版本：`2026-11-23-ie-registration-first.html`（sha256 `f24b2711c264a39d254bdc271f5b7d7cdda763fd89833ef66ec4f4795e1a58f1`）、`2026-11-23-ie-registration-renew.html`（sha256 `8f3552c96d025358fc78ed2c5ded771787523f4c7d43f8c3670a8377183b48fa`）。
- **SRC-385** Policy Document Archive；main changes。
- **SRC-386** Financial Thresholds for Spouses, Civil Partners and De Facto Partners；Table 1。
- **SRC-387** June 2026 §§2–10、12–17 和 Appendices C–E，其中 §6.2 为居住或拟居住在爱尔兰的爱尔兰公民担保人；November 2025 §§7、10、16；2016 §§16–17。
  - June 2026 §5.5 将已在爱尔兰居住的申请人转介至各境内专门流程。§7.11 规定本政策下另一段关系的担保等待期。境内流程如何处理旧担保见 PD-330。
  - `2026-11-23-ie-family-2016.pdf` 对应 [官方 PDF](https://www.irishimmigration.ie/wp-content/uploads/2021/04/Policy-document-on-Non-EEA-family-reunification.pdf)。
  - `2026-11-23-ie-family-2025.pdf` 对应 [官方 PDF](https://www.irishimmigration.ie/wp-content/uploads/2026/11/FINAL-PDF-Revised-Family-Reunification-Policy.pdf)。
  - `2026-11-23-ie-family-2026.pdf` 对应 [官方 PDF](https://www.irishimmigration.ie/wp-content/uploads/2026/06/Family-Reunification-Policy-12-June-2026.pdf)。
- **SRC-388** 境内 de facto 的 Am I eligible? 要求双方已合法居住。爱尔兰公民配偶的 Am I eligible?、Where you have permission to be in Ireland 载明境内转换须核对申请人在境内及适用的许可或入境依据。境外 de facto 的 Who can sponsor me?、Police clearance、Medical insurance 与 What happens when I arrive in Ireland? 覆盖担保、申请与入境后的登记。爱尔兰公民配偶的 Recently entered the State on a D (Join Family) Visa or were given a Join family stamp by border control 指向首次登记清单。
- **SRC-388** 境外 de facto 页的 Evidence of Fee Payment 写预审或单次签证 €60、多次签证 €100，Information on Visa fee exemptions 列 16 个免缴国家。
- **SRC-388** 配偶专页 Am I eligible? 下，Where you have permission to be in Ireland 列出财力和共同住址证明。Where you do not have permission to be in Ireland 列出配偶事务组的适用情形、过去三年 €40,000 且不含国家福利，以及不得成为国家过度负担。How do I apply? 指向专门申请表和材料清单。境内转换的政策范围见 SRC-387 June 2026 §5.5，普通境外团聚的住房和财务要求见 §§9–10。
- **SRC-389** Irish citizens；What is a qualifying family member?；Permanent Residence Card/Certificate。
- **SRC-389** 2026-12-11 刷新（任务 216）为 `2026-12-11-ie-eu-rights.html`（1,786,192 字节）：复核申请改为可在门户内 "Request Review" 或线下 EUTR4，期限写作原决定后 15 个工作日内；拒绝情形与可网申表格清单增 UK national、EU Treaty Rights 4。所引 Irish citizens、qualifying family member、Permanent Residence 各段未变。此前版本：`2026-11-23-ie-eu-rights.html`（sha256 `3b69e107bc9247345296c722f0aa0811a745c99b97d8f5392c86c84dcbebc79c`）。
- **SRC-390** regs. 2–6、8–20，其中 reg. 8 为普通家属居留证件，reg. 12(1)(b) 为非欧盟家属与 EU 公民合规居留，reg. 12(4) 为保留权利后的居留，reg. 15(1)–(3)、(8)–(9) 分别涉及家属首次申请永久居留卡及其续期与失效；Schedules 1、5–8。
- **SRC-391** EUTR2 证书、EUTR3 永久卡、EUTR5 权利保留；EUTR3 pp2–3。
  - `2026-11-23-ie-eu-eutr2-leaflet.pdf` 对应 [官方 PDF](https://www.irishimmigration.ie/wp-content/uploads/2026/05/Explanatory-leaflet-for-Form-EUTR2.pdf)。
  - `2026-11-23-ie-eu-eutr2.pdf` 对应 [官方 PDF](https://www.irishimmigration.ie/wp-content/uploads/2026/05/Form-EUTR2.pdf)。
  - `2026-11-23-ie-eu-eutr3-2026.pdf` 对应 [官方 PDF](https://www.irishimmigration.ie/wp-content/uploads/2026/09/Explanatory-leaflet-for-Form-EUTR3-updated-August-2026.pdf)。
  - `2026-11-23-ie-eu-eutr5-leaflet.pdf` 对应 [官方 PDF](https://www.irishimmigration.ie/wp-content/uploads/2026/05/Explanatory-leaflet-for-Form-EUTR5.pdf)。
- **SRC-392** S.I. regs. 2–7、10–12、14–23，其中 reg. 10(3)–(4) 为非欧盟非英国籍家属及过渡前后的可计居留和失权，regs. 11–12 涉及永久居留证件的首次签发与续期；Agreement Arts. 9–10、13、15–17。
  - `2026-11-23-ie-wa-agreement.pdf` 对应 [官方 PDF](https://assets.publishing.service.gov.uk/media/5daaab7fed915d42a05eea12/Agreement_on_the_withdrawal_of_the_United_Kingdom_of_Great_Britain_and_Northern_Ireland_from_the_European_Union_and_the_European_Atomic_Energy_Community.pdf)。
  - `2026-11-23-ie-wa-brexit-faq.pdf` 对应 [官方 PDF](https://www.irishimmigration.ie/wp-content/uploads/2022/03/Impact-of-Brexit-on-UK-Nationals-in-Ireland-and-their-non-EEA-national-family-members-March-2022.pdf)。
- **SRC-393** Act ss2–4、9、18、21–24、36(2)(a)、47–48、55；S.I. 444/2024 reg. 7、Parts 6–8、Schedule 1；S.I. 643/2025 Schedule 8。S.I. 444/2024 reg. 15(1)：续签在到期前 4 个月内或到期后 1 个月内申请；reg. 16：许可最长 2 年，自签发日或许可写明的生效日起算。
  - `2026-11-23-ie-permit-mar-regs.pdf` 对应 [官方 PDF](https://www.irishstatutebook.ie/eli/2025/si/643/made/en/pdf)。
  - S.I. 643/2025 在 2026-12-22 的 eISB 目录里仍为 Not affected。其后修订同一套条例的两份都没有动本站用的各档报酬：[S.I. 213/2026](https://www.irishstatutebook.ie/eli/2026/si/213/made/en/print) 没有报酬条文，[S.I. 558/2026](https://www.irishstatutebook.ie/eli/2026/si/558/made/en/print) reg. 8 只换 Schedule 8 Part 10（季节工许可）。
- **SRC-394** Eligibility criteria；Remuneration criteria；Fees；Labour Market Needs Test；What’s next?；General Employment Permit 页的 Renewals（现有许可到期前 4 个月内在 Employment Permits Online 递交续期；首次最长 24 个月，之后最多再续 3 年）。
  - [MAR 总览](https://enterprise.gov.ie/en/what-we-do/workplace-and-skills/economic-migration-policy/minimum-annual-remuneration/)（minimum annual remuneration 页）2026-12-22 刷新（任务 263）为 `2026-12-22-ie-permit-mar.html`（26,555 字节）：表题改为 Employment permit minimum salary thresholds (2024-2026)，2026 年一栏的 CSEP 由 €40,909 改为 €40,904，毕业生档由 €36,849 改为 €36,848，ICT 与服务合同由 €49,522 改为 €49,523，与 SRC-393 S.I. 643/2025 Schedule 8 一致；其余数额未变，另有几处标签改写（PD-328）。此前版本：`2026-11-23-ie-permit-mar.html`（旧数额，sha256 `04234a9ffab9f237d9c7ae7987880cc06266c7f153f10e8379abfccf54875d72`）。
- **SRC-395** EMN NCP Ireland 问题 1；爱尔兰未参加 Directive 2003/109/EC。
  - `2026-11-23-ie-eu-commission-ltr.pdf` 对应 [官方 PDF](https://ec.europa.eu/commission/presscorner/api/files/attachment/872342/COM_2022_650_1_EN_ACT_part1_v5.pdf)。
  - `2026-11-23-ie-eu-emn-query-ltr.pdf` 对应 [官方 PDF](https://home-affairs.ec.europa.eu/system/files/2022-06/20221_directive_2003109ec_duration_of_absence_and_loss_of_the_long-term_resident_status%20%281%29.pdf)。
- **SRC-397** Minimum Annual Remuneration updates。任务 150（2026-11-29）刷新快照，此前版本：`2026-11-23-ie-permit-latest.html`。新增 2026-11-27 公告：2026-12-01 至 2027-01-31 期间，刚过期的 IRP 卡可作为返爱入境资格的证明。公告所链 ISD 的 [Travel Confirmation Notice](https://www.irishimmigration.ie/wp-content/uploads/2026/11/Downloadable-Travel-Confirmation-Notice-December-2026-to-January-2027.pdf) 写明条件：须在卡到期前已递交续期申请（续期回执载明申请日与 OREG 编号）；到期后才递交续期的属无许可，不适用；出行时须一并出示该通知、过期 IRP 卡与续期申请凭证；持单次入境签证且有此前入境章的仍须签证（review150-1 补充）。只在 `apps/web/lib/sources.ts` 列出，规则不受影响。
- `policy-sources/2026-12-13-ie-permit-latest.html` → <https://enterprise.gov.ie/en/what-we-do/workplace-and-skills/employment-permits/latest-updates/>，2026-12-13 刷新（51,420 字节）：公告标题大小写与断行调整，无新增公告。此前版本：`2026-11-29-ie-permit-latest.html`。
- **SRC-398** Eligibility、Conditions、FAQ；申请表 p1 与 §§3–6；医师说明 Permission to Change Immigration Status。How do I renew my Long Term Residency permission? 核对持有 LTR 期间的居住及工作证明，并单列领取经收入评估福利者的续期渠道。家属首办材料见 Can my spouse/dependent apply for Long Term Residence?。
  - `2026-11-23-ie-ltr-doctors.pdf` 对应 [官方 PDF](https://www.irishimmigration.ie/wp-content/uploads/2021/05/SHOs-and-registrars-with-5-years-work.pdf)。
  - `2026-11-23-ie-ltr-form.pdf` 对应 [官方 PDF](https://www.irishimmigration.ie/wp-content/uploads/2023/07/Long-Term-Residency-Application-Form.pdf)。
- **SRC-399** Independent immigration permission。
  - `2026-11-23-ie-domestic-abuse.pdf` 对应 [官方 PDF](https://www.irishimmigration.ie/wp-content/uploads/2024/01/Victims-of-Domestic-Abuse-Immigration-Guidelines-Dec-2023.pdf)。
- **SRC-400** What Irish associations means；December 2025 指引 Steps 1–4 及 Table 1（p3）。
  - `2026-11-23-ie-irish-assoc-dec-2025.pdf` 对应 [官方 PDF](https://www.irishimmigration.ie/wp-content/uploads/2025/12/IA-Guidance-footnote-updated-03-12-2025.pdf)。
- **SRC-401** s2(1)–(2)。
- **SRC-402** s63：overcrowding。
- **SRC-404** Indexation；p33 毕业生档：毕业后 12 个月内申请的适用，续签在这段时间里签发的 GEP 也适用（与 S.I. 643/2025 不一致，PD-725）；Figure 6（p38）各档 2024 至 2027 年数额。2027 年一栏写 Jan 2027：多数档为 TBD，两档毕业生为 Index Only，护理与肉类园艺岗位为 GEP 的 92.5%。2027 年 1 月不调见 SRC-829。
  - `2026-11-23-ie-permit-roadmap.pdf` 对应 [官方 PDF](https://enterprise.gov.ie/en/publications/publication-files/employment-permits-minimum-annual-remuneration-outcome-of-the-roadmap-review-2025.pdf)。
- **SRC-405** Registration requirements for minors；Registering for the first time at 16 years of age 与 Minors (under 16 years) travelling to and from Ireland。免登记情形的入籍连续居住仍按 SRC-091 ss15B–15C 核对。
- **SRC-406** Visa fees；Visa fee exemptions。
  - `2026-12-15-ie-embassy-london-visa-updates.html`（282,917 字节，Last updated 15 December 2026，2026-12-22 由用户在浏览器里存回）：单次 €60、多次 €100、过境 €25。免缴的有六类：国籍在短期免签计划名单上、合法住在英国的人；免缴国家的国民；爱尔兰公民的符合条件家属；2004/38/EC 的合格家属；外交护照持有人；因公来爱的公务护照持有人。
  - 原出处是 ISD 的签证费页 <https://www.irishimmigration.ie/preclearance-and-entry-visas-fees/>，2026-12-22 返回 404，快照 `2026-11-23-ie-entry-fees.html`（sha256 `db2e1d9195cf34500fd6254caf78f67bc5b525b51936da39fd795e53cfaccc79`）只作存档，数额与使馆页相同。使馆页和 ISD 的其他页面仍链着这个 404 地址。免缴国家名单改看 SRC-388 境外 de facto 页（16 国，与旧页相同）；爱尔兰公民家属的范围（配偶、鳏寡者、未满 18 岁子女，含收养）见驻澳大利亚大使馆的 [Consular fees](https://www.ireland.ie/en/australia/canberra/services/consular-fees/)。
- **SRC-407** Employment Permits Act 2024；S.I. 444/2024 legislative history。2026-12-21 刷新（任务 248）为 `2026-12-14-ie-permit-act-index.html`（46,170 字节，Updated to 14 December 2026）："SIs made under the Act" 表把 S.I. No. 558 of 2026 按条分列的 36 行并成一行 "Ss. 4, 9, 10, …, 50, 63"，所列 13 份 SI 不变。此前版本：`2026-12-01-ie-permit-act-index.html`（sha256 `4e9299aa085d2cabe942b6d88eb42d700c99fc1c84ee30988c6933c5239998b5`）。
- **SRC-408** ss203、286、295。
- **SRC-409** Eligibility；Join non-EEA Family Member §9 及 Type of immigration permission。

## SRC-470 葡萄牙 · Regulamento da Nacionalidade Portuguesa（DL 26/2022 重刊）

arts. 6、14、18–19、25、27、37、44、56–57：无国籍旧程序、婚姻与同居声明、材料、葡语证明、费用与异议。art. 14(4)（PDF p32）：事实伴侣的葡籍一方须出具三个月内的声明。art. 57(3)–(4)（PDF p55）：声明取得国籍须附出生国、国籍国、住过各国与葡萄牙的刑事记录证明。art. 37(1)（PDF p47）、50(1)（PDF p53）：申请人本人的出生登记等材料。旧制葡语的出生地与国籍推定见 art. 25(9)（PDF p41，印刷页码 42）。art. 32(3)（PDF p45）：声明只在中央登记处（Conservatória dos Registos Centrais）收到之日才算作出，可在其他登记处或领馆递交。
DL 234/2026（SRC-820）自 2027-01-01 起修改本条例，没有重新公布全文；没有改动的款项仍引本文件，例如 art. 25(2)(a)、(c)–(f) 的葡语证明清单（PDF pp40–41），原 n.º 7 改编为 n.º 9。旧国籍法过渡内的在审申请继续适用本文本（SRC-820 art. 10）。

- `policy-sources/2022-03-18-pt-dl-26-2022.pdf` → <https://files.diariodarepublica.pt/1s/2022/03/05500/0000200059.pdf>

## SRC-471 葡萄牙 · DR 1/2024，外国人法实施条例修订

arts. 63–65、65-A、65-D/E/K、74（DR 84/2007）：续期、永居、ARI 与 ERLD。第 5 条第 5–8 款处理旧 ARI 项目过渡。art. 63 n.º 15（p23）：学习或研究结束后找工作、创业的许可（Lei 23/2007 art. 122 n.º 1 p）只有确认已经就业才续期，须附雇佣或服务关系仍在的证明（任务 273）。

- `policy-sources/2024-01-17-pt-dr-1-2024.pdf` → <https://files.diariodarepublica.pt/1s/2024/01/01200/0000600050.pdf>

## SRC-472 葡萄牙 · DR 4/2022 与 DR 9/2018，外国人法实施条例

DR 4/2022 重刊 arts. 5、63、65-A–E、74：担保、续期和 ARI 的证明。DR 9/2018 art. 2 修改 DR 84/2007 art. 63(16)：续期可在到期前 90 天内提出。

- `policy-sources/2022-09-30-pt-dr-4-2022.pdf` → <https://files.diariodarepublica.pt/1s/2022/09/19000/0002800097.pdf>
- `policy-sources/2018-09-11-pt-dr-9-2018.pdf` → <https://files.diariodarepublica.pt/1s/2018/09/17500/0471804757.pdf>

## SRC-473 葡萄牙 · Portaria 1563/2007，居留生计标准

arts. 2、5、7–9、11–13（公报 pp8866–8868）：家庭权重、按许可目的核对、合资格减免、永居与 ERLD 至少保障 12 个月。

- `policy-sources/2007-12-11-pt-portaria-1563-2007.pdf` → <https://files.diariodarepublica.pt/gratuitos/1s/2007/12/23800.pdf>

## SRC-474 葡萄牙 · 本土与自治区最低工资参考及普通雇员社保份额

DL 139/2025 arts. 2–3、7（本土 2026 EUR 920）；DLR 1/2026/M arts. 2、4（马德拉 EUR 980）；Resolução 26/2026 公报 p64（交叉记载亚速尔 EUR 966）；Lei 110/2009 附件 art. 53（普通雇员个人社保份额 11%）。

- `policy-sources/2025-12-29-pt-dl-139-2025.pdf` → <https://files.diariodarepublica.pt/1s/2025/12/24900/0001400016.pdf>
- `policy-sources/2026-02-03-pt-dlr-madeira-1-2026.pdf` → <https://files.diariodarepublica.pt/1s/2026/02/02300/0001400015.pdf>
- `policy-sources/2026-07-30-pt-resolucao-madeira-26-2026.pdf` → <https://files.diariodarepublica.pt/gratuitos/1s/2026/07/14600.pdf>
- `policy-sources/2009-09-16-pt-lei-110-2009.pdf` → <https://files.diariodarepublica.pt/gratuitos/1s/2009/09/18000.pdf>

## SRC-475 葡萄牙 · AIMA 生计资源与证据说明

“Montante / Forma de comprovar”：受养成年子女、工资单和服务收据、担保和其他收入证据。

- `policy-sources/2026-11-23-pt-aima-meios.html` → <https://aima.gov.pt/pt/temas-transversais/meios-de-subsistencia>

## SRC-476 葡萄牙 · AIMA 2026 年收费表与生效公告

2026-03-01 生效。III.1–3、VI、XIV（pp2–4、费表末节）：续期、永居、ARI、ERLD 和渠道。

- `policy-sources/2026-03-01-pt-aima-tabela-taxas.pdf` → <https://aima.gov.pt/media/pages/documents/dc677d0005-1772305205/tabela-de-taxas-e-demais-encargos-a-cobrar-pelos-procedimentos-administrativos.pdf>
- `policy-sources/2026-02-28-pt-aima-atualizacao-taxas.html` → <https://aima.gov.pt/pt/noticias/atualizacao-da-tabela-de-taxas>

## SRC-477 葡萄牙 · Portaria 307/2023，AIMA 收费及年度调整

art. 3：每年 3 月 1 日按规定指数更新费用。

- `policy-sources/2023-10-13-pt-portaria-307-2023.pdf` → <https://aima.gov.pt/media/pages/documents/fa233e86c7-1750429842/portaria-307.pdf>

## SRC-478 葡萄牙 · Lei 37/2006，自由流动居留权

arts. 2–3、6–13、14–17、21–24、29（公报 pp5717–5724）：适用身份、家庭、永久居留、文件与限制。
其他亲属的个案审查见 art. 3(2)–(3)（p5717）。永久权取得与维持分别见 art. 10(1)–(5)（p5719）；第三国家属永久卡的缺席专条见 art. 17(4)（p5721），适用重叠记入 PD-396。

- `policy-sources/2006-08-09-pt-lei-37-2006.pdf` → <https://files.diariodarepublica.pt/1s/2006/08/15300/57175724.pdf>

## SRC-479 葡萄牙 · Portaria 13/2024、勘误、原费表及前次修订，自由流动收费

Portaria 13/2024 art. 2（公报 pp14–15）：改 Portaria 1334-D/2010 art. 3；勘误修正生效条，2024-02-21 生效。

- `policy-sources/2024-01-22-pt-portaria-13-2024.pdf` → <https://files.diariodarepublica.pt/1s/2024/01/01500/0001300017.pdf>
- `policy-sources/2024-01-31-pt-portaria-32-2024.pdf` → <https://files.diariodarepublica.pt/1s/2024/01/02200/0001000010.pdf>
- `policy-sources/2017-05-18-pt-portaria-164-2017.pdf` → <https://files.diariodarepublica.pt/gratuitos/1s/2017/05/09600.pdf>
- `policy-sources/2010-12-31-pt-portaria-1334-d-2010.pdf` → <https://files.diariodarepublica.pt/gratuitos/1s/2010/12/25302.pdf>

## SRC-480 葡萄牙 · PLA 与旧制语言证明法规

Portaria 183/2020 art. 9 与 Portaria 184/2022：PLA 证书；Portaria 176/2014 arts. 2、4：旧国籍法律语言证明与测试。

- `policy-sources/2020-08-05-pt-portaria-183-2020.pdf` → <https://files.diariodarepublica.pt/gratuitos/1s/2020/08/15100.pdf>
- `policy-sources/2022-07-21-pt-portaria-184-2022.pdf` → <https://files.diariodarepublica.pt/1s/2022/07/14000/0000200004.pdf>
- `policy-sources/2014-09-11-pt-portaria-176-2014.pdf` → <https://files.diariodarepublica.pt/1s/2014/09/17500/0488804889.pdf>

## SRC-481 葡萄牙 · AIMA ARI 常见问题

FAQ 11–13、23–29：健康、生计、材料、续期和投资类永居。第 24 问按每两年一期核对最低停留。第 21 问：2020-02-22 至 2026-12-31 到期的黄金签证，续期申请都在续期平台（Portal de Renovações）提出、缴费和交材料。这个止日不是平台受理的终点：AIMA 2026-01-29 的公告写明平台是唯一渠道，没有截止日（SRC-878），`PT-D07-WINDOW` 的说明按公告写（PD-149，任务 293）。

- `policy-sources/2026-11-23-pt-aima-ari-faq.html` → <https://aima.gov.pt/pt/a-aima/perguntas-frequentes-faqs/autorizacao-de-residencia-para-investimento-ari>

## SRC-482 葡萄牙 · 里斯本大学 CAPLE · CIPLE

“Detalhes do Exame”：A2 考试及抓取时的报名费（Propina）。2026-11-23 为 EUR 95，2026-12-21 为 EUR 100；页面没写调价日期或适用场次（任务 247 分拣时另查报名页、日历页，也没写），参数 `cipleFee` 按最新所见价格取 100。

- `policy-sources/2026-12-21-pt-caple-ciple.html` → <https://caple.letras.ulisboa.pt/exame/2/ciple>，2026-12-21 刷新（任务 248，25,793 字节）："Detalhes do Exame" 框里 "Propina: 95,00€" 改为 "Propina: 100,00€"，其余 239 个文字节点未变（A2、约 2 小时、4 个部分不变）。此前版本：`2026-11-23-pt-caple-ciple.html`（sha256 `d3355211533d7b80813f18db313edd5ccdfaa69ef246630fc830d804023acb4f`）。

## SRC-483 葡萄牙 · 司法部 · 婚姻与事实伴侣声明取得国籍旧指南

“Documentos necessários / Quanto custa”：司法认定、声明材料与 EUR 250 费目。实体门槛以适用版国籍法为准。居住国的刑事证明写"onde tenha vivido a partir dos 16 anos"，对应条例的"após ter completado a idade de imputabilidade penal"。
任务 281 起网站不再引用这一页：刑事责任年龄改引《刑法典》（SRC-860），伴侣声明的三个月与要附的材料改引国籍条例 arts. 14(3)–(4)、37(1)、50(1)、57(3)–(4)（SRC-470 pp32、47、53、55）；2027-01-01 起递交的另引改写后的 arts. 14(4)–(6)、57(3)–(4)（SRC-820 pp4–5、21–22）。

- `policy-sources/2026-11-23-pt-justica-casamento.html` → <https://justica.gov.pt/Como-obter-nacionalidade-portuguesa/E-casado-ou-vive-em-uniao-de-facto-com-um-portugues-ha-mais-de-3-anos>

## SRC-484 葡萄牙 · AIMA 自由流动永久证书、家属卡与线上入口

“Quem pode requerer / Documentos”及门户公告：证书、家属卡、地址证据与旧预约衔接。

- `policy-sources/2026-11-23-pt-aima-ue-certificado.html` → <https://aima.gov.pt/pt/nacionais-ue-e-familiares/nacionais-ue/certificado-de-residencia-permanente-para-nacionais-ue>
- `policy-sources/2026-11-23-pt-aima-ue-cartao.html` → <https://aima.gov.pt/pt/nacionais-ue-e-familiares/familiares-de-nacionais-ue/cartao-de-residencia-permanente-para-familiares-de-nacionais-da-ue>
- `policy-sources/2026-11-23-pt-aima-ue-portal.html` → <https://aima.gov.pt/pt/noticias/portal-de-renovacoes-atualizado-para-nacionais-da-uniao-europeia-ue-e-familiares>

## SRC-485 葡萄牙 · DL 41/2023，AIMA 职权移转

arts. 25–26：居留文件与国籍程序相关职权移转。art. 23（pp36–37）改写临时保护法（SRC-873）里由谁决定：排除临时保护、家属团聚都由主管移民的政府成员决定，排除前由 AIMA 出具有理由的意见；证件式样由主管移民与主管行政现代化的政府成员共同核准；受益人的资料登记在 AIMA 的数据库。逐条见 SRC-873 的备注。

- `policy-sources/2023-06-02-pt-dl-41-2023.pdf` → <https://files.diariodarepublica.pt/gratuitos/1s/2023/06/10700.pdf>

## SRC-486 葡萄牙 · DL 37-A/2024，废止部分无居留签证手续

art. 3 及过渡条：旧 ARI 转创业居留的交叉条款已废止。

- `policy-sources/2024-06-03-pt-dl-37-a-2024.pdf` → <https://files.diariodarepublica.pt/1s/2024/06/10601/0000200003.pdf>

## SRC-487 葡萄牙 · Lei 39/2025 与 DL 496/1977，婚龄改革及民法成年

Lei 39/2025 arts. 6–8：废止未成年人解放制度及过渡；DL 496/1977 art. 1 修改 Código Civil art. 130：满 18 周岁。

- `policy-sources/2025-04-01-pt-lei-39-2025.pdf` → <https://files.diariodarepublica.pt/1s/2025/04/06400/0000300012.pdf>
- `policy-sources/1977-11-25-pt-dl-496-1977.pdf` → <https://files.diariodarepublica.pt/1s/1977/11/27301/00010050.pdf>

## SRC-488 葡萄牙 · DL 209/2012，国籍程序费用

arts. 2、19：RERN art. 18(2.2.1) 成人程序 EUR 250，2012-10-01 生效。

- `policy-sources/2012-09-19-pt-dl-209-2012.pdf` → <https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/legislacao/diplomas_legislativos/Documents/Decreto_Lei_209_2012.pdf>

## SRC-489 葡萄牙 · Despacho 12941/2014，旧 PaN 测试费

第 1–5 点：报名、查阅及复核；旧制预算，开放情况需核实。

- `policy-sources/2014-10-23-pt-despacho-12941-2014.pdf` → <https://files.diariodarepublica.pt/2s/2014/10/205000000/2681226813.pdf>

## SRC-490 葡萄牙 · Portaria 208/2017，投资低密度地区

arts. 1–2、附件：认定地域清单。

- `policy-sources/2017-07-13-pt-portaria-208-2017.pdf` → <https://files.diariodarepublica.pt/1s/2017/07/13400/0373103734.pdf>

## SRC-491 葡萄牙 · Lei 53/2023，通用拒绝与 EU Blue Card

art. 2 修改外国人法 arts. 77、81、121-I、121-J，扩展蓝卡欧盟累计居留规则。art. 10（公报 p24）规定 2023-10-29 生效。

- `policy-sources/2023-08-31-pt-lei-53-2023.pdf` → <https://files.diariodarepublica.pt/1s/2023/08/16900/0000700024.pdf>

## SRC-492 葡萄牙 · Lei 69/2026，总体规划

附件“国籍”段为政策规划，未发布国籍考试、生计或宣誓参数。

- `policy-sources/2026-11-18-pt-lei-69-2026.pdf` → <https://files.diariodarepublica.pt/1s/2026/11/22400/0000200050.pdf>

## SRC-493 欧盟法院 · Ogieriakhi（C-244/13）

§§36–38、47 与主文第 1 点说明，配偶婚姻存续且双方在同一东道国满足适用居留条件时，分址居住不影响第三国配偶取得永久居留权。

- `policy-sources/2014-07-10-pt-cjeu-c-244-13.pdf` → <https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX:62013CJ0244>

## SRC-494 欧委会 · 自由流动指引（C/2023/1392）

§2.2.2.1（p12）说明配偶可在同一东道国分址居住。§§2.2.2.3–2.2.2.4（pp13–15）说明首次随行或团聚时核对受扶养事实，未满 21 岁取得派生居留权的直系后代满龄后仍受覆盖。§9.2 与注 236（p46）分别列普通缺席、必要兵役及一次不超过 12 个连续月的正当缺席。普通缺席在每个合法居留年度内累计，以合法居留起始日的周年为起点，正当缺席例外没有最低时长。

- `policy-sources/2023-12-22-pt-eu-free-movement-guidance.pdf` → <https://eur-lex.europa.eu/eli/C/2023/1392/oj/eng/pdf>

## SRC-495 欧盟法院 · AT v Pensionsversicherungsanstalt（C-32/19）

§§38–39、44 及主文将退休提前取得的工作和居留条件锚定在停止工作时。葡萄牙对应条文见 SRC-478 art. 11(1)(a)、(2)–(5)。

- `policy-sources/2020-01-22-pt-cjeu-c-32-19.pdf` → <https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX:62019CJ0032>
## SRC-545 葡萄牙 · Lei 47/2026，无国籍身份认定程序

arts. 1–4（p1）：程序由 AIMA 主管，依申请或依职权启动；art. 9(1)(a)（p3）：程序开启后发 6 个月临时居留许可，可续至最终决定；art. 13（p5）：由主管移民事务的政府成员（可授权 AIMA 理事会）作出认定决定；art. 15（p6）：程序免费；art. 17(1)（p6）：获认定的发 2 年临时居留许可，可续，并发无国籍人旅行证件；art. 19（p7）：取得葡萄牙或其他国籍、或另一国家给予类似身份即终止；art. 21（p7）：公布后次月第一日生效，即 2026-09-01。本法不修改国籍法；国籍法 art. 6(3) 的 4 年路径仍以 SRC-120 为准。议会立法记录（2026-07-03 最终表决，07-09 送委员会确定最终文本，08-11 送国家印刷局；公报 p7 载 2026-07-03 通过、08-07 颁布、08-10 副署），2026-08-17 公报刊登；见议会立法记录页 https://www.parlamento.pt/ActividadeParlamentar/Paginas/DetalheIniciativa.aspx?BID=315771（只作日期交叉核对，未存档）。

- `policy-sources/2026-08-17-pt-lei-47-2026.pdf` → <https://files.diariodarepublica.pt/1s/2026/08/15800/0004000046.pdf>

## SRC-546 葡萄牙 · DL 85-B/2025，过期居留许可的效力延长与续期缴费凭证

art. 2(1)（p2）：有效期在 2020-02-22 至 2025-06-30 之间届满的居留许可，按原样接受至 2025-10-15；art. 2(2)（p2）：2025-10-15 之后，凭 AIMA 签发的续期缴费凭证（comprovativo do pagamento do pedido da respetiva renovação）接受，凭证自签发起 180 天有效；art. 3（p2）：公布次日生效，即 2025-07-01。本法是过渡安排，没有修改 Lei 23/2007 art. 78(7) 的续期回执 60 天（SRC-123，Lei 18/2022 重新公布 p67；Lei 62/2026 art. 4 未改该款）。序言（p1）说明 DL 10-A/2020（SRC-853）起“sucessivamente prorrogado”，这次是“prorrogação automática da validade dos documentos entretanto caducados”；没有说延期的时间算不算居留年限（PD-145）。居留权保持到 2026-04-15 是 AIMA 按 art. 2(1) 的止日加 6 个月说明的（SRC-126）。

- `policy-sources/2025-06-30-pt-dl-85-b-2025.pdf` → <https://files.diariodarepublica.pt/1s/2025/06/12301/0000700008.pdf>

## SRC-820 葡萄牙 · DL 234/2026，国籍条例第六次修订

art. 2（p1 起）改写、art. 3（p22 起）增加的条文都指国籍条例（RNP，SRC-470）的条号；没有重新公布全文，写"[...]"的款项沿用 SRC-470。页码为 PDF 物理页序。

- **生效与过渡**：art. 12（p35），公布次月第一天，即 2027-01-01；公报的 Análise Jurídica 也注为"a partir de 1 de janeiro de 2027"。art. 10（p34）：2026-05-19 在审、适用旧国籍法过渡制度的，继续用当时有效的旧条例。art. 11（p35）：新国籍法施行后递交的，只因缺配套规定而无法核实要件的，不构成直接驳回（indeferimento liminar）的理由，保持待审，直到配套规定施行后可以核实。arts. 6–9（pp32–34）是塞法迪后裔三个时段与 2026-04-28 至 05-18 在葡出生者的专门规则，本站没有这些路径。
- **语言**：art. 25(2)（p10）只改 (b) 的葡语考试（由外交、司法、教育三部以部令规定），(a)、(c)–(f) 不变；art. 25(9)（p11）即原 n.º 7；art. 25(11)–(14)（p11）官方语言为葡语的国家的国民推定会葡语、怎样推翻、30 天补证明。n.º 14 写"Verificada a situação prevista no n.º 13"，按上下文指 n.º 12。
- **文化历史与公民知识**：art. 25(3)–(8)（p11）、art. 25-A（p24），须考试合格，考试规则与费用由部令规定。art. 25(7) 的能力调整只覆盖 n.º 2、n.º 3 的葡语与文化考试。截至 2026-12-22 没有查到这些部令。
- **作出声明之日**：art. 32(4)（p15），即原 n.º 3，仍以中央登记处收到之日为准；婚姻与事实伴侣取得国籍的声明按这一天核对关系年限与适用的国籍法。
- **庄严声明**：art. 25-B（pp24–25），书面声明，样本由司法部长批示；n.º 3 当面朗读才算作出；n.º 5 因残障或疾病的例外。
- **生计能力**：art. 25-C（pp25–26），标准引外国人法生计标准部令（SRC-473）；n.º 4 递交前 12 个月；n.º 7–8 不接受的证明与不计的补助；n.º 9 推定。
- **无国籍**：art. 20-A(1)–(3)（p8；未成年人的豁免在 n.º 2，满 4 年的居留证明在 n.º 3 f）、art. 36(1)（p17）的证明方式、art. 44(3)（p19）免费。
- **婚姻与事实伴侣**：art. 14(1)–(2)（p4）、(5)–(6)（p5）；art. 56（pp20–21）、art. 57（pp21–22）的反对事由、例外与须附证明。
- **程序**：art. 19(2)（p7）的材料；art. 27(2)–(3)（pp12–13）、art. 27-A(1)（p26），入籍申请的直接驳回与审查；art. 32(4)（p15）、art. 41(1)（p18），声明的直接驳回，驳回前听取意见；art. 40-B（pp27–28）检察院审查刑事障碍；art. 42-A（pp29–30）生物识别；art. 27-B（p27，入籍）、art. 32(11)–(12)（p16，声明），因申请人的原因停滞超过三个月的，宣告程序终止（deserto）。

公报页（正文由 JavaScript 显示，2026-12-22 逐条核对）：<https://diariodarepublica.pt/dr/detalhe/decreto-lei/234-2026-1206154012>

- `policy-sources/2026-12-18-pt-dl-234-2026.pdf` → <https://files.diariodarepublica.pt/1s/2026/12/24400/0008900123.pdf>

## SRC-844 葡萄牙 · 2027 年预算法的 ARI 条款（总统已宣布签署，尚未公布）

议会公报按页提供 PDF，每个文件只有一页，定位写公报印刷页码。art. 354 的条号与首句在第 146 页，没有归档。2026-11-24 通过（p164 末行），2026-12-11 刊在议会公报。总统 2026-12-23 宣布签署（SRC-857）；Diário da República 第一系列连同副刊读到 2026-12-24 的 n.º 248，没有刊出，所以还不是法律，只用来说明将要怎样改，现行条件仍以 SRC-123 为准（PD-584）。

- art. 354（p147）改 Lei 23/2007 art. 3(1)(d)：(v) 科研 250,000 欧元（现行 500,000）；(vi) 文化仍为 250,000，接收方增加 "associações privadas com fins altruísticos e estatuto de utilidade pública"；(vii) 基金仍为 500,000、投资时剩余期限至少五年，增加 "vocacionados para a capitalização de empresas"（用于企业资本化），比例由 60% 改为 "pelo menos, 70 % do valor dos investimentos seja concretizado através de reforço de capital ou quase-capital de sociedades comerciais sediadas em território nacional"；(ix) 新增社会设施 250,000。(ii)、(viii) 不变。
- art. 354（p148）：n.º 2、n.º 3 不变，低密度地区减 20% 只适用于 (ii)、(v)、(vi)，不含 (ix)；n.º 4 的定期评估改为 "ii) e v) a ix)"。n.º 5 不变（p149 首行），仍写 n.º 4 所列的投资不得直接或间接投向房地产，所以字面上也套到 (ix) 的建造或修缮。
- art. 383（p164）："aplicam-se aos pedidos de autorização de residência para atividade de investimento apresentados após 1 de maio de 2027"。art. 386（p164）：本法 2027-01-01 生效。

- `policy-sources/2026-12-11-pt-dar-2a-43-p147.pdf` → <https://debates.parlamento.pt/pagina/showPDFPage?periodo=r3&publicacao=dar&serie=s2a&legis=17&sessao=02&numero=043&data=2026-12-11&pagina=147>
- `policy-sources/2026-12-11-pt-dar-2a-43-p148.pdf` → <https://debates.parlamento.pt/pagina/showPDFPage?periodo=r3&publicacao=dar&serie=s2a&legis=17&sessao=02&numero=043&data=2026-12-11&pagina=148>
- `policy-sources/2026-12-11-pt-dar-2a-43-p149.pdf` → <https://debates.parlamento.pt/pagina/showPDFPage?periodo=r3&publicacao=dar&serie=s2a&legis=17&sessao=02&numero=043&data=2026-12-11&pagina=149>
- `policy-sources/2026-12-11-pt-dar-2a-43-p164.pdf` → <https://debates.parlamento.pt/pagina/showPDFPage?periodo=r3&publicacao=dar&serie=s2a&legis=17&sessao=02&numero=043&data=2026-12-11&pagina=164>
- 单页 PDF 由网站生成，过一段时间会重新生成：字节数不变（依次为 114,030、146,229、144,438、145,367），SHA-256 会变。登记的是 2026-12-22 归档文件的值，与当天清晨在线读到的不同；四页文字与网站的文字版逐字相同。所以标 `dynamic`，不联网比对。

## SRC-845 葡萄牙 · AIMA 关于居留卡在续期期间有效的说明

《AIMA reforça transformação digital com novos serviços para cidadãos estrangeiros》（2026-12-18），"Título de residência digital já disponível na aplicação gov.pt" 一节："os títulos de residência mantêm a sua validade em território nacional durante os seis meses seguintes à caducidade ou enquanto decorre o respetivo processo de renovação, assegurando a continuidade da comprovação da situação de residência legal"。

- 到期后六个月与 SRC-126《Direito de Residência》、DR 84/2007 art. 63 n.º 14（SRC-125）一致；"续期办理期间"是新写明的。
- 没有引用法条，没有说这段时间算不算 Lei 23/2007 art. 80 的持有年限，也没有提续期回执（art. 78 n.º 7）和 DL 85-B/2025 的缴费凭证（PD-145、PD-433）。只说葡萄牙境内；同文写明数字居留卡不能代替实体卡用于国际旅行。

- `policy-sources/2026-12-18-pt-aima-titulo-digital.html` → <https://aima.gov.pt/pt/noticias/aima-reforca-transformacao-digital-com-novos-servicos-para-cidadaos-estrangeiros>（50,823 字节）

## SRC-848 葡萄牙 · AIMA 居留证件常见问题

- 第 7 问（p3）："Qualquer Loja AIMA pode emitir a certidão de contagem de tempo, para efeitos de nacionalidade e outros fins"，最好到离住处最近的办事处，先查开放时间，填 Modelo 7（用途自填）。英文版写作 "certificate of residence time"、"time counting certificate"。2026-12-22 起改为只在网上申请（SRC-858），这份 PDF 到 2026-12-26 没有更新，不再引用这一问。
- 适用范围：入籍是明写的。永久居留、欧盟长期居民没有点名，只在 "outros fins" 之内；这两页都要求交满五年的证明（SRC-126："comprovativo de que é titular de autorização de residência temporária há, pelo menos, cinco anos"、"Comprovativo de residência legal e ininterrupta em território nacional durante os cinco anos imediatamente anteriores"），没有指定用哪一种。所以三项年限的说明只写这份证明上有 AIMA 算的年数和怎样申请，不写成必交材料（PD-145、PD-433）。入籍的材料一项按国籍条例写由 AIMA 出具证明（SRC-820 art. 19(2)(c)，p7）。
- 第 1 问（p1）："Os documentos e vistos relativos à permanência em Portugal, cuja validade expirou a partir de 22 de fevereiro de 2020, estão válidos até 30 de junho de 2025"，引 DL 10-A/2020 art. 16 n.os 1–8（SRC-853），只限葡萄牙境内。写在 DL 85-B/2025 之前：居留许可后来再延到 2025-10-15（SRC-546），签证没有。
- 第 3 问说续期在 IRN 柜台办理，是旧安排，不引用。

- `policy-sources/2025-02-06-pt-aima-faq-titulos-de-residencia.pdf` → <https://aima.gov.pt/media/pages/documents/15677172d6-1738878548/titulos-de-residencia.pdf>（35,378 字节）

## SRC-857 葡萄牙 · 总统府关于 2027 年预算法的公告

- 第一段："O Presidente da República decidiu promulgar o Orçamento do Estado para 2027."没有写法律编号，也没有写哪天刊在公报。
- 总统另请宪法法院事后审查（fiscalização sucessiva）三处：预算法 art. 106 n.º 1；art. 92 改写的 Código do IRS art. 10 n.os 34–36；预算法 art. 342 n.º 1。三处都不涉及改写投资居留条件的 art. 354 和写明适用日期的 art. 383。公告说不走事前审查，是因为那样可能推迟生效。

- `policy-sources/2026-12-23-pt-presidencia-oe-2027.html` → <https://www.presidencia.pt/atualidade/toda-a-atualidade/2026/12/presidente-da-republica-promulga-lei-do-orcamento-do-estado-para-2027-e-requer-a-fiscalizacao-sucessiva-de-normas-ao-tribunal-constitucional/>（105,963 字节）

## SRC-858 葡萄牙 · AIMA 居留年限证明改为网上申请

- "estes pedidos passam a ser apresentados exclusivamente online, deixando de ser possível a sua apresentação presencial nas Lojas AIMA"。取代 SRC-848 第 7 问的办理方式；此前递交的按适用的程序办（"de acordo com os procedimentos aplicáveis"）。
- 可以为本人或未成年子女申请。先要在 AIMA 更新电子邮箱、在平台注册，备好居留证件或护照的资料，按最后生成的参考号付款；签发后下载 PDF。
- 平台 certidao.aima.gov.pt 从葡萄牙境外打开，只显示 "Acesso permitido apenas em Portugal. The access is only allowed in Portugal."（2026-12-26）。公告没有写这一点。
- 国籍条例把 AIMA 的合法居留年限证明列为入籍材料：art. 19(2)(c) 为 7 年或 10 年，art. 20-A(3)(f) 无国籍人为 4 年（SRC-820 pp7–8）。旧条例 art. 19(2)(b) 也有这一项，但 art. 37(7)(b) 免申请人提交，由登记处依职权取得（SRC-470 pp34、47）。这一款 2027-01-01 起废止，改由 art. 37(9)：写明查找所需的资料、能以电子方式取得、又没有疑问的才免交（SRC-820 p17）。欧盟公民可以按 art. 25(15) 用居留登记或证明居留权的材料（p12）。

- `policy-sources/2026-12-22-pt-aima-certidao-online.html` → <https://aima.gov.pt/pt/noticias/aima-disponibiliza-novo-servico-exclusivamente-online-para-pedidos-de-certidao-de-contagem-do-tempo-de-residencia>（51,185 字节）

## SRC-859 葡萄牙 · gov.pt 申请葡萄牙国籍

- 年限："Sete anos para pessoas com nacionalidade de um país de língua oficial portuguesa ou de um Estado-Membro da União Europeia"；"Dez anos, para pessoas com outras nacionalidades"。与 SRC-120 Lei 37/81 art. 6(1)(b) 一致；没有写无国籍人的 4 年。
- 条件：文化、历史与国家象征知识，公民权利义务与政治组织知识，庄严声明，没有因所列罪类被判实刑超过 3 年，不受联合国或欧盟限制措施，生计能力；没有列葡语。页面引用 Lei Orgânica n.º 1/2026。
- 申请方式：律师或 solicitador 网上递交；本人到柜台或邮寄。
- 只作为比公报好读的说明，挂在 2026-05-19「新国籍法施行」一条；数字和条件仍以 SRC-120、SRC-820 为准。
- 正文在页面数据 `__NEXT_DATA__` 里，HTML 里看不到，每周核对比不出变化，所以标 `dynamic`，每月在浏览器里看一次（versioning.md §2.2）。

- `policy-sources/2026-10-19-pt-gov-pedir-nacionalidade.html` → <https://www.gov.pt/servicos/pedir-a-nacionalidade-portuguesa>（73,611 字节）

## SRC-860 葡萄牙 · 《刑法典》（PGD Lisboa 合并文本）

- art. 19（Inimputabilidade em razão da idade）："Os menores de 16 anos são inimputáveis."即满 16 岁起负刑事责任，对应国籍条例"após ter completado a idade de imputabilidade penal"（SRC-470）与 art. 20-A(2)（SRC-820 p8）。参数 `criminalResponsibilityAge`（PD-384）。
- 合并文本由检察院编纂，不是公报文本；页面列出的最近一次修订是 Lei 53/2026（2026-08-19）。

- `policy-sources/2026-12-27-pt-pgdlisboa-codigo-penal.html` → <https://www.pgdlisboa.pt/leis/lei_mostra_articulado.php?artigo_id=109A0019&nid=109&tabela=leis>（114,103 字节）

## SRC-873 葡萄牙 · 临时保护法（Lei 67/2003）

- 页码是 PDF 物理页，p1–p6 对应公报第 5459–5464 页。p1 上半页是另一部法律的结尾，p6 下半页是附件和下一部法令。
- art. 2 g)（p2）、art. 10（p3）：临时保护证件（título de protecção temporária），在有效期内准许受益人留在葡萄牙。
- art. 7 n.º 1（p3）：保护期一年，可以自动延长，每次六个月，最多再延一年。n.º 2 由 Lei 20-A/2025 art. 2（该文件 p1）改写：超过这一上限的，以欧盟理事会决定认定理由仍然存在为依据，按决定写明的期间延长；原文只许再延一年。
- art. 19、art. 21 n.º 1（p5）：保护期内可以申请庇护；获得难民身份以前，仍按本法是受保护的人。art. 22 n.º 1（p5）：保护结束后适用一般的外国人制度。
- 全文没有写这段时间算不算居留年限（PD-755、756）。
- 中间的一次修订是 DL 41/2023 art. 23（SRC-485 pp36–37），只改由谁决定、由谁办理，不影响上面引的内容：
  - art. 6 n.º 6（p36）：是否排除临时保护，由主管移民的政府成员决定；AIMA 先出具有理由的意见，不作决定。
  - art. 10 n.º 1（p36）：证件式样由主管移民、主管行政现代化的政府成员共同以部令核准。
  - art. 12（p36）：受益人的个人资料登记在 AIMA 的数据库。
  - art. 17 n.º 6（p36）：家属团聚由主管移民的政府成员决定，由 art. 5 所说的部际委员会提出建议。
  - art. 27 n.º 1（p37）：国家联络点由主管移民的政府成员指定。

- `policy-sources/2003-08-23-pt-lei-67-2003-dr194.pdf` → <https://files.diariodarepublica.pt/1s/2003/08/194a00/54595464.pdf>（170,902 字节）
- `policy-sources/2025-02-26-pt-lei-20-a-2025-dr40.pdf` → <https://files.diariodarepublica.pt/1s/2025/02/04001/0000200002.pdf>（557,177 字节）

## SRC-874 葡萄牙 · 临时保护证件延长到 2027-03-04（RCM 53-A/2026）

- n.º 1（p1）：发给从乌克兰来的人的临时保护证件，效力延长到 2027-03-04；n.º 2 自 2026-03-05 起产生效力。依据是 Lei 67/2003 art. 7 n.º 2。参数 `temporaryProtectionUntil`。
- 前言（p1）：欧盟理事会 2022-03-04 以 Decisão de Execução (UE) 2022/382 启动临时保护；上一次延长到 2026-03-04；这次对应欧盟决定 2025/1460（SRC-542）。
- 欧盟决定 2026/1912 又延到 2028-03-04（SRC-542）；截至 2026-12-30 没有查到葡萄牙的配套决议。

- `policy-sources/2026-03-12-pt-rcm-53-a-2026-dr50.pdf` → <https://files.diariodarepublica.pt/1s/2026/03/05002/0000200002.pdf>（64,543 字节）

## SRC-875 葡萄牙 · 临时保护证件的式样（Portaria 105-A/2022）

- 前言（p1）："a concessão de proteção temporária implica a atribuição de autorização de residência provisória em território nacional"，即给予临时保护就给予居留许可，用的词是 provisória。永久居留要的是 autorização de residência temporária（SRC-123 art. 80 n.º 1 a，p67）；gov.pt 写作 temporária（SRC-877），两处说法不同（PD-755）。
- art. 2（p1）：把临时保护受益人加进 Portaria 1432/2008 n.º 2 的名单，证件用外国人居留证件的统一式样。

- `policy-sources/2022-03-01-pt-portaria-105-a-2022-dr42.pdf` → <https://files.diariodarepublica.pt/1s/2022/03/04201/0000200003.pdf>（256,170 字节）

## SRC-876 葡萄牙 · AIMA 临时保护常见问题

- 第 9 问：可以转为其他国内居留制度；办理时要放弃临时保护，因为"não é possível acumular estatutos legais distintos"。引擎据此按"不能同时持有"处理（PD-755）。没有说以前的时间算不算。

- `policy-sources/2026-12-30-pt-aima-faq-protecao-temporaria-9.html` → <https://aima.gov.pt/pt/a-aima/perguntas-frequentes-faqs/protecao-temporaria/9-os-beneficiarios-de-protecao-temporaria-podem-transitar-para-outros-regimes-legais-nacionais>（48,085 字节）

## SRC-877 葡萄牙 · gov.pt 乌克兰专页

- “Regime de proteção temporária”一节列出四组人：因战争回不了国的乌克兰人和他们的家属；乌克兰人的亲属、姻亲、配偶或事实伴侣，本人是其他国籍、同样回不了乌克兰的；在乌克兰享有国际保护的第三国国民或无国籍人，以及他们的家属；住在乌克兰、不能回原籍国的第三国国民或无国籍人（这一组没有写家属）。证件自动包含 "Um Título de Residência Temporária"。页首写这一制度"permite a atribuição automática de autorização de residência temporária"。
- 页面里保护期"一年，可再延一年"是 2022 年的写法，现行期限以 SRC-874 为准。

- `policy-sources/2026-12-30-pt-gov-guia-ucrania.html` → <https://www.gov.pt/guias/ucrania-informacoes-e-apoios-disponiveis-em-portugal>（66,245 字节）

## SRC-878 葡萄牙 · AIMA 过期居留许可的续期办理

- 《Autorizações de Residência válidas até 15 de outubro de 2025》：没有日期，按正文"entrou em vigor ontem"是 DL 85-B/2025 施行次日。2025-06-30（含）以前到期的，由 Estrutura de Missão 办理，按到期先后发电子邮件通知；2025-07-01 起到期的，由 AIMA 办理，直接在 Portal das Renovações 申请。
- 《Autorização de Residência expirada entre 22 de fevereiro de 2020 e 30 de junho de 2025》（2025-09-26）：这一段到期、还没有收到通知的，在 services.aima.gov.pt/RAR/reqrenew 自己申请；2025-07-01 起到期的，在 portal-renovacoes.aima.gov.pt 申请。公告日期是参数 `endedPermitRenewalAnnounced`。CPLP 居留许可另有程序（services.aima.gov.pt/CPLP），黄金签证和欧盟公民及家属的卡不走前一个入口。
- 《Portal de Renovações: AIMA disponibiliza renovação de ARI》（2026-01-29，2026-02-02 更新）：2026-02-16 起，黄金签证和随其团聚的家属的续期申请与缴费只在续期平台（portal-renovacoes.aima.gov.pt）办理（参数 `goldenVisaPortalFrom`），没有截止日；办事处只留作采集生物识别信息。
- 三页都没有写会不会因为逾期不批（PD-149）。

- `policy-sources/2026-12-30-pt-aima-renovacao-titulos-caducados.html` → <https://aima.gov.pt/pt/noticias/dskhf>（46,001 字节）
- `policy-sources/2026-12-30-pt-aima-validade-documentos-2025.html` → <https://aima.gov.pt/pt/documentos-e-vistos-validos-e-aceites-ate-30-de-junho-de-2025-valid-and-accepted-documents-and-visas-until-30-june-2025>（39,248 字节）
- `policy-sources/2026-12-30-pt-aima-renovacao-ari-portal.html` → <https://aima.gov.pt/pt/noticias/portal-de-renovacoes-aima-disponibiliza-renovacao-de-ari>（49,552 字节）

## SRC-853 葡萄牙 · 过期证件的延期（DL 10-A/2020 art. 16）

- DL 10-A/2020 art. 16（p7）：n.º 1 公共机关"aceitam, para todos os efeitos legais, a exibição de documentos suscetíveis de renovação"，指施行日起或前后 15 天内到期的证件；n.º 2 居留证件与签证"são aceites, nos mesmos termos, até 30 de junho de 2020"，这一版只写施行日起到期的；DL 22/2020 改写的 n.º 2 写明也包括施行前 15 天内到期的。2020-02-22 这个起点见 SRC-546 序言（p1）与 SRC-848 第 1 问。
- DL 41-A/2024 art. 2（p2）改 art. 16 n.º 8–9："Os documentos e vistos relativos à permanência em território nacional"接受至 2025-06-30，此后凭续期预约的证明继续接受。签证到此为止：DL 85-B/2025 art. 1、2(1) 只写"autorizações de residência"（SRC-546）。
- 中间各次改动的止日：2020-10-30（DL 22/2020，公报 1.ª série n.º 95-A/2020，整期 PDF p6）、2021-03-31（DL 87-A/2020）、2021-12-31（DL 22-A/2021）、2022-03-31（DL 119-A/2021）、2022-06-30（DL 23-A/2022）、2022-12-31（DL 42-A/2022）、2023-12-31（DL 90/2022）、2024-06-30（DL 109/2023）。DL 22/2020 核对了公报，其余见南部中央行政法院判决里的引文（<https://www.dgsi.pt/jtca.nsf/170589492546a7fb802575c3004c6d7d/07740509ba39aeac802589ad00338028>，DL 109/2023 见 <https://www.dgsi.pt/jtca.nsf/170589492546a7fb802575c3004c6d7d/cdc0dde6265e0d8580258bbf00469d0d>），前后没有断开。之后由 DL 85-B/2025 接上（SRC-546）。
- 写的是接受出示过期证件，没有说这段时间算不算居留年限（PD-140、PD-145）。

- `policy-sources/2020-03-13-pt-dl-10-a-2020.pdf` → <https://files.diariodarepublica.pt/1s/2020/03/05201/0000200013.pdf>（1,170,651 字节）
- `policy-sources/2024-06-28-pt-dl-41-a-2024.pdf` → <https://files.diariodarepublica.pt/1s/2024/06/12401/0000200007.pdf>（134,279 字节）

## SRC-854 葡萄牙 · 南部中央行政法院判决（Processo 39043/24.1BELSB）

法律理由第 4.1 点：申请人的居留许可依 DL 10-A/2020 art. 16 n.º 8–9 和 DL 85-B/2025 art. 2"mantém a sua validade"，所以"tem a sua permanência regularizada em Portugal"、"residindo legalmente em Portugal"。争点是能否用紧急程序催办入籍，没有判居留年限怎么算（PD-145）。网页按月、日、年写判决日期（09/11/2025）。

- `policy-sources/2025-09-11-pt-tcas-39043-24-1belsb.html` → <https://www.dgsi.pt/jtca.nsf/170589492546a7fb802575c3004c6d7d/d1a422f46a90bcb380258d060050df39?OpenDocument>（64,601 字节，ISO-8859-1 编码）

## SRC-600 澳大利亚 · F2026L01607，onshore application charge

任务 150 核对。s 2 规定全部条文自 2026-11-28 生效。Sch 1 item 1 在 reg 1.03 插入 onshore application charge 的定义（指 reg 2.12C(10)），items 2–6 把它列为第一期 VAC 的组成部分（reg 2.12C(1)(a)(iv)、(2)(a)(iv)、(2)(c)）。item 7 新增 reg 2.12C(10)–(11)。申请人在递交时位于澳大利亚，或申请已与主申请合并或拟合并且递交时该申请人或主申请人位于澳大利亚，并且签证类别与第一期费用分项均符合表列条件时，该申请人须在第一期加付 AUD 1,500。Explanatory Statement（Attachment C，Schedule 1，Item [7]）亦说明这项收费的适用范围。

表 item 4 针对 Partner (Residence) (Class BS)，即 801 签证。820/801 合并递交时，相关费用列在 item 1124B，单独递交、落入所列分项的 801 同样适用。表列分项是 SRC-200 卷 1 Sch 1 item 1124B(2)(a)(iii)、(v)、(vii)、(ix)、(xi)、(xiii)、(xv)、(xvii)。太平洋地区护照优惠随适用的第一期费用分项判断，Class BS 合并或拟合并申请的费率随主申请人适用的分项。持指定太平洋地区国家签发的有效护照所对应的 (ii)、(iv)、(vi)、(viii)、(x)、(xii)、(xiv)、(xvi)，以及零费的 (i)（如 445 持有人申请 801），均在表列分项之外。签发国见 SRC-200 卷 1 reg 1.03 “Pacific-regional country” (a)–(m)（参数 `auCharges.pacificRegionalCountries`）。有效递交 Class BS 申请时，申请人本人须在澳大利亚境内且不处于入境检查中（SRC-200 Sch 1 item 1124B(3)(b)）。

其余表项为 Class BT、BU、BP、DG、TK、UU、TU（500、590）、VC（485），820（Class UK）本身与 309/100 在表列类别之外。Part 2 item 17 把 Sch 1 item 1402(2)(a)(i) 表 item 1 的基本申请费从 AUD 570 调为 AUD 580，限于 Refugee and Humanitarian (Class XB) 内的 Subclass 202（Global Special Humanitarian）签证（Explanatory Statement Attachment C，Schedule 1，Item [17]）。Part 3 item 18 插入 Sch 13 Part 169 cl 16901，规定 Parts 1、2 的修订适用于 2026-11-28 及以后递交的申请。引擎只建模本次受影响的 820/801 合并申请费用。

任务 258：Explanatory Statement 写明签证申请费每年随 CPI 调整是长期政策（Consultation 第二段），2017–18 年起按预算案公布的 CPI 预测调整（Attachment B, Overview 第二段），最近一次是 2026-07-01 生效的 F2026L00874。

- `policy-sources/2026-11-29-au-f2026l01607-onshore-application-charge.html` → <https://www.legislation.gov.au/F2026L01607/asmade/2026-11-27/text/original/epub/OEBPS/document_1/document_1.html>
- `policy-sources/2026-11-29-au-f2026l01607-explanatory-statement.html` → <https://www.legislation.gov.au/F2026L01607/asmade/2026-11-27/es/original/epub/OEBPS/document_1/document_1.html>

## SRC-601 澳大利亚 · F2026L01609，Working Holiday Maker 抽签

任务 150 核对。s 2 规定自 2026-11-28 生效。修订条例 Sch 1 items 15、19 在 Migration Regulations 1994 Sch 1 新增 items 1224A(3B)、1225(3D)。申请人目前或曾经持相应的 462／417 签证在澳大利亚（COVID-19 affected visas 除外），且属于部长以 legislative instrument 指定的人群，须满足所列表格的递交要求，包括在 s 46C(1) 的适用抽签中获选。Sch 1 items 8、18、20、26 把第二次签证相关条款中的指定工作最低期限由 3 个月提高至 4 个月，并加入抽签获选要求（1224A(3)(c)(ii)、1225(3B)(c)、417.211(5)(b)、462.218(1)(b)）。Sch 1 items 9–14 也调整第一次 462 的抽签条款。修订条例 Sch 2 废止已失效的 417／462 COVID-19 条款及相关交叉引用。

修订条例 Sch 3 插入 Sch 13 Part 172 cl 17201。(1) 规定修订条例 Sch 1、2 适用于 2026-11-28 及以后递交的申请，但须受 (2) 限制。(2) 只对修订条例 Sch 1 设过渡例外：在 2026-11-28 至 2027-02-28（含首尾）递交，且递交时满足 2026-11-28 前有效的 Migration Regulations 1994 Sch 1 要件与 Sch 2 中须在递交时满足的要件。第一次 462 的申请（判断次数时不计 COVID-19 affected visas）自生效日起适用 Sch 1 的修订。修订条例 Sch 2 对已失效 COVID-19 条款的废止仍自 2026-11-28 起适用。本引擎不建模 417／462 签证，也不把它们作为其他路径的前置签证。

- `policy-sources/2026-11-29-au-f2026l01609-whm-ballots.html` → <https://www.legislation.gov.au/F2026L01609/asmade/2026-11-27/text/original/epub/OEBPS/document_1/document_1.html>
- `policy-sources/2026-11-29-au-f2026l01609-explanatory-statement.html` → <https://www.legislation.gov.au/F2026L01609/asmade/2026-11-27/es/original/epub/OEBPS/document_1/document_1.html>

### SRC-230 居民身份、旅行、变更、再发与通用递交条件

RV2.5、RV2.10、RV1.5、RV1.15、RV1.20、R5.66 复用 SRC-072。入籍在境日算法继续使用 SRC-070、073。

2027-05-30 起，RV3.20 新增 RV3.20.15、RV3.20.20，RV4.20 新增 RV4.20.15、RV4.20.20，供 2026-11-30 前已获居民签证并已有投资或企业的人使用。生效前手册页没有这四条，原文见 SRC-822（任务 256）。

快照与网址按登记行中的相同顺序对应；定位以条文号或页面小节为准。

R2.40(d) 及其所引条例第 20(2A)(a)–(b) 条要求在入境管制区外的 residence class visa 申请中列入所有基于与主申的关系持有或正在申请 temporary entry class visa 的伴侣及受抚养子女。R2.40.2(a)、(b)(ii) 限定管制区递交人群，且每份申请只涉及一人。澳籍或澳永居人士到埠申请的居民签按 R5.30.1 审批（SRC-252）。曾持新西兰居民签者另按再次申请核对。[条例第 20 条](https://www.legislation.govt.nz/secondary-legislation/pco-drafted/2010/241/en/latest/sections/DLM3148143/) · [INZ R2.40](https://opmanual.immigration.govt.nz/#/showid/44893)

2026-11-29（任务 149）迁址重新登记，做法与对比结论见 SRC-072 登记备注：条文文字与此前快照一致。

- `policy-sources/2026-11-29-nz-opmanual-43640.html` → <https://opmanual.immigration.govt.nz/content/en/43640.html> RV3.1；网页版 <https://opmanual.immigration.govt.nz/#/showid/43640>；此前版本：`2016-08-22-nz-ops-rv3-1.html`
- `policy-sources/2026-11-29-nz-opmanual-46504.html` → <https://opmanual.immigration.govt.nz/content/en/46504.html> R2.1；网页版 <https://opmanual.immigration.govt.nz/#/showid/46504>；此前版本：`2026-09-25-nz-ops-r2-1.html`
- `policy-sources/2026-11-29-nz-opmanual-44893.html` → <https://opmanual.immigration.govt.nz/content/en/44893.html> R2.40；网页版 <https://opmanual.immigration.govt.nz/#/showid/44893>；此前版本：`2022-04-12-nz-ops-r2-40.html`
- `policy-sources/2026-11-29-nz-opmanual-30976.html` → <https://opmanual.immigration.govt.nz/content/en/30976.html> R2.65；网页版 <https://opmanual.immigration.govt.nz/#/showid/30976>；此前版本：`2010-11-29-nz-ops-r2-65.html`
- `policy-sources/2026-11-29-nz-opmanual-30990.html` → <https://opmanual.immigration.govt.nz/content/en/30990.html> R5.6；网页版 <https://opmanual.immigration.govt.nz/#/showid/30990>；此前版本：`2010-11-29-nz-ops-r5-6.html`
- `policy-sources/2026-11-29-nz-opmanual-31004.html` → <https://opmanual.immigration.govt.nz/content/en/31004.html> R5.75；网页版 <https://opmanual.immigration.govt.nz/#/showid/31004>；此前版本：`2010-11-29-nz-ops-r5-75.html`
- `policy-sources/2026-11-29-nz-opmanual-30942.html` → <https://opmanual.immigration.govt.nz/content/en/30942.html> RA1.1；网页版 <https://opmanual.immigration.govt.nz/#/showid/30942>；此前版本：`2010-11-29-nz-ops-ra1-1.html`
- `policy-sources/2026-11-29-nz-opmanual-30943.html` → <https://opmanual.immigration.govt.nz/content/en/30943.html> RA1.5；网页版 <https://opmanual.immigration.govt.nz/#/showid/30943>；此前版本：`2010-11-29-nz-ops-ra1-5.html`
- `policy-sources/2026-11-29-nz-opmanual-31105.html` → <https://opmanual.immigration.govt.nz/content/en/31105.html> RA5.1；网页版 <https://opmanual.immigration.govt.nz/#/showid/31105>；此前版本：`2017-08-28-nz-ops-ra5-1.html`
- `policy-sources/2026-11-29-nz-opmanual-48291.html` → <https://opmanual.immigration.govt.nz/content/en/48291.html> RV1.25；网页版 <https://opmanual.immigration.govt.nz/#/showid/48291>；此前版本：`2020-09-07-nz-ops-rv1-25.html`
- `policy-sources/2026-11-29-nz-opmanual-44897.html` → <https://opmanual.immigration.govt.nz/content/en/44897.html> RV2.1；网页版 <https://opmanual.immigration.govt.nz/#/showid/44897>；此前版本：`2020-09-07-nz-ops-rv2-1.html`
- `policy-sources/2026-11-29-nz-opmanual-30496.html` → <https://opmanual.immigration.govt.nz/content/en/30496.html> RV3.10；网页版 <https://opmanual.immigration.govt.nz/#/showid/30496>；此前版本：`2015-03-30-nz-ops-rv3-10.html`
- `policy-sources/2026-11-29-nz-opmanual-30497.html` → <https://opmanual.immigration.govt.nz/content/en/30497.html> RV3.15；网页版 <https://opmanual.immigration.govt.nz/#/showid/30497>；此前版本：`2010-11-29-nz-ops-rv3-15.html`
- `policy-sources/2026-11-29-nz-opmanual-30498.html` → <https://opmanual.immigration.govt.nz/content/en/30498.html> RV3.20；网页版 <https://opmanual.immigration.govt.nz/#/showid/30498>；此前版本：`2016-08-22-nz-ops-rv3-20.html`
- `policy-sources/2026-11-29-nz-opmanual-30495.html` → <https://opmanual.immigration.govt.nz/content/en/30495.html> RV3.5；网页版 <https://opmanual.immigration.govt.nz/#/showid/30495>；此前版本：`2010-11-29-nz-ops-rv3-5.html`
- `policy-sources/2026-11-29-nz-opmanual-30500.html` → <https://opmanual.immigration.govt.nz/content/en/30500.html> RV4.1；网页版 <https://opmanual.immigration.govt.nz/#/showid/30500>；此前版本：`2016-04-11-nz-ops-rv4-1.html`
- `policy-sources/2026-11-29-nz-opmanual-42632.html` → <https://opmanual.immigration.govt.nz/content/en/42632.html> RV4.10；网页版 <https://opmanual.immigration.govt.nz/#/showid/42632>；此前版本：`2016-04-11-nz-ops-rv4-10.html`
- `policy-sources/2026-11-29-nz-opmanual-42633.html` → <https://opmanual.immigration.govt.nz/content/en/42633.html> RV4.15；网页版 <https://opmanual.immigration.govt.nz/#/showid/42633>；此前版本：`2016-04-11-nz-ops-rv4-15.html`
- `policy-sources/2026-11-29-nz-opmanual-33732.html` → <https://opmanual.immigration.govt.nz/content/en/33732.html> RV4.20；网页版 <https://opmanual.immigration.govt.nz/#/showid/33732>；此前版本：`2019-05-13-nz-ops-rv4-20.html`
- `policy-sources/2026-11-29-nz-opmanual-30501.html` → <https://opmanual.immigration.govt.nz/content/en/30501.html> RV4.5；网页版 <https://opmanual.immigration.govt.nz/#/showid/30501>；此前版本：`2010-11-29-nz-ops-rv4-5.html`
- `policy-sources/2026-11-29-nz-opmanual-30489.html` → <https://opmanual.immigration.govt.nz/content/en/30489.html> RV1.10；网页版 <https://opmanual.immigration.govt.nz/#/showid/30489>；此前版本：`2024-01-29-nz-ops-rv1-10.html`
- `policy-sources/2026-11-29-nz-opmanual-46518.html` → <https://opmanual.immigration.govt.nz/content/en/46518.html> RA5；网页版 <https://opmanual.immigration.govt.nz/#/showid/46518>；此前版本：`2023-08-27-nz-ops-ra5.html`

### SRC-231 DIA Citizenship Guidance Document（2026 年 10 月）

- `policy-sources/2026-10-14-nz-dia-citizenship-guidance.pdf` → <https://www.dia.govt.nz/diawebsite.nsf/Files/Citizenship-2026/$file/Citizenship-Guidance-Document-October-2026.pdf>
- p8（1(a) Entitlement to reside in New Zealand）：澳大利亚公民、获发新西兰居民签证的澳大利亚永久居民明确符合 s8(2)(a)；pp9–11 的在境计算只看在新西兰且有无限期居留权的天数（任务 149）。
- p15（Family violence）：家暴施害者在承担责任、处理成因、任何保护令已解除、暴力确已过去之前不符合品格要求；p16 把签发过保护令列为须请申请人解释的不利信息（任务 149）。

### SRC-232 govt.nz 入籍资格、申请、儿童、宣誓与拟实施考试

快照与网址按登记行中的相同顺序对应；定位以条文号或页面小节为准。

### SRC-233 MBIE 移民费用和征费检讨，历史费率提案及 A6 地区和豁免口径

Annex 6 的金额是 MBIE 提案；费区、豁免与当前应缴总额需依实际递交情况核实（PD-225）。

- `policy-sources/2024-06-01-nz-mbie-cris-immigration-fees.pdf` → <https://www.regulation.govt.nz/assets/RIS-Documents/cris2-mbie-ifalr-jun24-v2.pdf>

2026-11-29（任务 149）迁址重新登记，做法与对比结论见 SRC-072 登记备注：条文文字与此前快照一致。

- `policy-sources/2026-11-29-nz-opmanual-41440.html` → <https://opmanual.immigration.govt.nz/content/en/41440.html> A6.10；网页版 <https://opmanual.immigration.govt.nz/#/showid/41440>；此前版本：`2017-08-28-nz-ops-a6-10.html`
- `policy-sources/2026-11-29-nz-opmanual-59391.html` → <https://opmanual.immigration.govt.nz/content/en/59391.html> A6.11；网页版 <https://opmanual.immigration.govt.nz/#/showid/59391>；此前版本：`2023-02-28-nz-ops-a6-11.html`
- `policy-sources/2024-09-19-nz-mfr-cris-immigration-fees-checked-2026-12-21.html` → <https://www.regulation.govt.nz/publications-and-resources/regulatory-analysis-summaries/stage-2-cost-recovery-impact-statement-immigration-fee-and-levy-review/>，2026-12-21 刷新（任务 248，71,793 字节）：12-01 快照页首的 RegRoom 账户临时横幅已撤，其余文字未变。此前版本：`2024-09-19-nz-mfr-cris-immigration-fees-checked-2026-12-01.html`（sha256 `9ff7a53b720daab06ebd0f7867e3fccb2d914feadb1c77ba10c39699c8b13c0f`）。

### SRC-234 DIA 入籍收费与调整公告

- `policy-sources/2026-06-17-nz-dia-cris-citizenship-fees-2026.pdf` → <https://www.regulation.govt.nz/assets/RIS-Documents/Cost-Recovery-Impact-Statement-Citizenship-Fees-Amendment-Regulations-2026.pdf>
- `policy-sources/2026-06-17-nz-mfr-cris-citizenship-fees-2026-checked-2026-12-21.html` → <https://www.regulation.govt.nz/publications-and-resources/regulatory-analysis-summaries/cost-recovery-impact-statement-citizenship-fees-amendment-regulations-2026/>，2026-12-21 刷新（任务 248，72,298 字节）：12-01 快照页首的 RegRoom 账户临时横幅已撤，其余文字未变。此前版本：`2026-06-17-nz-mfr-cris-citizenship-fees-2026-checked-2026-12-01.html`（sha256 `f2c24395d511e5083b71d4f91bf564fcb7ab6e90f227a60121ea1e2ac071170a`）。

### SRC-235 Skilled Residence 就业、雇主与工资核算

快照与网址按登记行中的相同顺序对应；定位以条文号或页面小节为准。

2026-11-29（任务 149）迁址重新登记，做法与对比结论见 SRC-072 登记备注：条文文字与此前快照一致。

- `policy-sources/2026-11-29-nz-opmanual-77806.html` → <https://opmanual.immigration.govt.nz/content/en/77806.html> SR2.1；网页版 <https://opmanual.immigration.govt.nz/#/showid/77806>；此前版本：`2026-08-24-nz-ops-sr2-1.html`
- `policy-sources/2026-11-29-nz-opmanual-64549.html` → <https://opmanual.immigration.govt.nz/content/en/64549.html> R5.110；网页版 <https://opmanual.immigration.govt.nz/#/showid/64549>；此前版本：`2024-04-11-nz-ops-r5-110.html`
- `policy-sources/2026-11-29-nz-opmanual-77803.html` → <https://opmanual.immigration.govt.nz/content/en/77803.html> SR1.1；网页版 <https://opmanual.immigration.govt.nz/#/showid/77803>；此前版本：`2023-10-09-nz-ops-sr1-1.html`
- `policy-sources/2026-11-29-nz-opmanual-89954.html` → <https://opmanual.immigration.govt.nz/content/en/89954.html> SR2.15（旧编号 91283，新站改为 89954）；网页版 <https://opmanual.immigration.govt.nz/#/showid/89954>；此前版本：`2026-10-20-nz-ops-sr2-15.html`
- `policy-sources/2026-11-29-nz-opmanual-77807.html` → <https://opmanual.immigration.govt.nz/content/en/77807.html> SR2.5；网页版 <https://opmanual.immigration.govt.nz/#/showid/77807>；此前版本：`2023-10-09-nz-ops-sr2-5.html`

### SRC-236 Skilled Migrant Category 与附录 21–23

快照与网址按登记行中的相同顺序对应；定位以条文号或页面小节为准。

2026-11-29（任务 149）迁址重新登记，做法与对比结论见 SRC-072 登记备注：条文文字与此前快照一致。

- `policy-sources/2026-11-29-nz-opmanual-77811.html` → <https://opmanual.immigration.govt.nz/content/en/77811.html> SR3.5；网页版 <https://opmanual.immigration.govt.nz/#/showid/77811>；此前版本：`2026-08-24-nz-ops-sr3-5.html`
- `policy-sources/2026-11-29-nz-opmanual-89664.html` → <https://opmanual.immigration.govt.nz/content/en/89664.html> Appendix 21（旧编号 90266，新站改为 89664）；网页版 <https://opmanual.immigration.govt.nz/#/showid/89664>；此前版本：`2026-08-24-nz-ops-app21-amber.html`
- `policy-sources/2026-11-29-nz-opmanual-89665.html` → <https://opmanual.immigration.govt.nz/content/en/89665.html> Appendix 22（旧编号 90267，新站改为 89665）；网页版 <https://opmanual.immigration.govt.nz/#/showid/89665>；此前版本：`2026-08-24-nz-ops-app22-red.html`
- `policy-sources/2026-11-29-nz-opmanual-89666.html` → <https://opmanual.immigration.govt.nz/content/en/89666.html> Appendix 23（旧编号 90268，新站改为 89666）；网页版 <https://opmanual.immigration.govt.nz/#/showid/89666>；此前版本：`2026-08-24-nz-ops-app23-trades.html`
- `policy-sources/2026-11-29-nz-opmanual-77812.html` → <https://opmanual.immigration.govt.nz/content/en/77812.html> SR3.10；网页版 <https://opmanual.immigration.govt.nz/#/showid/77812>；此前版本：`2026-08-24-nz-ops-sr3-10.html`
- `policy-sources/2026-11-29-nz-opmanual-79840.html` → <https://opmanual.immigration.govt.nz/content/en/79840.html> SR3.15；网页版 <https://opmanual.immigration.govt.nz/#/showid/79840>；此前版本：`2026-08-24-nz-ops-sr3-15.html`
- `policy-sources/2026-12-13-nz-opmanual-80476.html` → <https://opmanual.immigration.govt.nz/content/en/80476.html> SR3.20；网页版 <https://opmanual.immigration.govt.nz/#/showid/80476>。2026-12-13 刷新（5,816 字节）：SR3.20 删去 “or their” 与 “at that time”，页尾生效日仍为 2026-08-24，本项目未引用该段。此前版本：`2026-11-29-nz-opmanual-80476.html`。 更早版本：`2026-08-24-nz-ops-sr3-20.html`。
- `policy-sources/2026-11-29-nz-opmanual-80474.html` → <https://opmanual.immigration.govt.nz/content/en/80474.html> SR3.25；网页版 <https://opmanual.immigration.govt.nz/#/showid/80474>；此前版本：`2026-08-24-nz-ops-sr3-25.html`
- `policy-sources/2026-11-29-nz-opmanual-80475.html` → <https://opmanual.immigration.govt.nz/content/en/80475.html> SR3.30；网页版 <https://opmanual.immigration.govt.nz/#/showid/80475>；此前版本：`2026-08-24-nz-ops-sr3-30.html`
- `policy-sources/2026-11-29-nz-opmanual-89966.html` → <https://opmanual.immigration.govt.nz/content/en/89966.html> SR3.35（旧编号 90257，新站改为 89966）；网页版 <https://opmanual.immigration.govt.nz/#/showid/89966>；此前版本：`2026-08-24-nz-ops-sr3-35.html`
- `policy-sources/2026-11-29-nz-opmanual-89967.html` → <https://opmanual.immigration.govt.nz/content/en/89967.html> SR3.40（旧编号 90261，新站改为 89967）；网页版 <https://opmanual.immigration.govt.nz/#/showid/89967>；此前版本：`2026-08-24-nz-ops-sr3-40.html`

### SRC-237 Green List Tier 1、Tier 2 与附录 13

快照与网址按登记行中的相同顺序对应；定位以条文号或页面小节为准。

SR4.5(c) 要求 Straight to Residence 申请使用 INZ 的指定在线表格。即使申请人另有资格在入境管制区获发到埠居民签，递交 Tier 1 时仍须使用该表，并接受 R5.125 的普通筛查。[INZ SR4.5](https://opmanual.immigration.govt.nz/#/showid/77816)

附录 13 自 2027-03-08 起换新（SRC-821），条文没有改。按哪一天的名单判断（任务 256）：

- 现职按递交日的名单看。居民类签证按递交时适用的 residence instructions 决定（SRC-071 `s72(1)`），SR4.10(a)(i)、SR5.10(a)(i) 要求现职列在附录 13 的 Tier 1 或 Tier 2。Tier 1 没有移出后的例外。
- Tier 2 的 24 个月，移出前已开始累计的可以继续计入：SR5.15(l) 要求留在该职业，并在这 24 个月里一直符合当时名单的要求（含工资）。移出后才开始的工作不是 Tier 2 职业的工作（SR5.15(a)）。
- 现职已移出名单的，SR5.10(b) 要求该职业在 24 个月期间内曾列入名单，并已在该职业做满 24 个月。24 个月须在递交前 30 个月之内（SR5.15(a)），所以 30 个月窗口整个落在移出之后的，也不再适用。
- 移出后离开该职业的，移出前的月份能否计入，条文没有写明（PD-671）。
- 移到 Tier 1 的 4 个特教老师职业，对 Tier 2 来说同样是移出，适用同一规定。

2026-11-29（任务 149）迁址重新登记，做法与对比结论见 SRC-072 登记备注：条文文字与此前快照一致。

- `policy-sources/2026-11-29-nz-opmanual-77204.html` → <https://opmanual.immigration.govt.nz/content/en/77204.html> Appendix 13；网页版 <https://opmanual.immigration.govt.nz/#/showid/77204>；此前版本：`2026-11-23-nz-ops-app13-greenlist.html`
- `policy-sources/2026-11-29-nz-opmanual-77817.html` → <https://opmanual.immigration.govt.nz/content/en/77817.html> SR4.10；网页版 <https://opmanual.immigration.govt.nz/#/showid/77817>；此前版本：`2026-03-09-nz-ops-sr4-10.html`
- `policy-sources/2026-11-29-nz-opmanual-77816.html` → <https://opmanual.immigration.govt.nz/content/en/77816.html> SR4.5；网页版 <https://opmanual.immigration.govt.nz/#/showid/77816>；此前版本：`2024-02-28-nz-ops-sr4-5.html`
- `policy-sources/2026-11-29-nz-opmanual-77822.html` → <https://opmanual.immigration.govt.nz/content/en/77822.html> SR5.10；网页版 <https://opmanual.immigration.govt.nz/#/showid/77822>；此前版本：`2026-08-24-nz-ops-sr5-10.html`
- `policy-sources/2026-11-29-nz-opmanual-77823.html` → <https://opmanual.immigration.govt.nz/content/en/77823.html> SR5.15；网页版 <https://opmanual.immigration.govt.nz/#/showid/77823>；此前版本：`2026-10-05-nz-ops-sr5-15.html`
- `policy-sources/2026-11-29-nz-opmanual-80485.html` → <https://opmanual.immigration.govt.nz/content/en/80485.html> SR5.20；网页版 <https://opmanual.immigration.govt.nz/#/showid/80485>；此前版本：`2026-08-24-nz-ops-sr5-20.html`
- `policy-sources/2026-11-29-nz-opmanual-77820.html` → <https://opmanual.immigration.govt.nz/content/en/77820.html> SR5.5；网页版 <https://opmanual.immigration.govt.nz/#/showid/77820>；此前版本：`2026-10-05-nz-ops-sr5-5.html`

### SRC-238 Care Workforce、Transport Sector 与附录 14

快照与网址按登记行中的相同顺序对应；定位以条文号或页面小节为准。

2026-11-29（任务 149）迁址重新登记，做法与对比结论见 SRC-072 登记备注：条文文字与此前快照一致。

- `policy-sources/2026-11-29-nz-opmanual-78790.html` → <https://opmanual.immigration.govt.nz/content/en/78790.html> SR6.5；网页版 <https://opmanual.immigration.govt.nz/#/showid/78790>；此前版本：`2026-08-24-nz-ops-sr6-5.html`
- `policy-sources/2026-11-29-nz-opmanual-77205.html` → <https://opmanual.immigration.govt.nz/content/en/77205.html> Appendix 14；网页版 <https://opmanual.immigration.govt.nz/#/showid/77205>；此前版本：`2025-03-10-nz-ops-app14-care.html`
- `policy-sources/2026-11-29-nz-opmanual-78791.html` → <https://opmanual.immigration.govt.nz/content/en/78791.html> SR6.10；网页版 <https://opmanual.immigration.govt.nz/#/showid/78791>；此前版本：`2026-08-24-nz-ops-sr6-10.html`
- `policy-sources/2026-11-29-nz-opmanual-78792.html` → <https://opmanual.immigration.govt.nz/content/en/78792.html> SR6.15；网页版 <https://opmanual.immigration.govt.nz/#/showid/78792>；此前版本：`2026-08-24-nz-ops-sr6-15.html`
- `policy-sources/2026-11-29-nz-opmanual-87143.html` → <https://opmanual.immigration.govt.nz/content/en/87143.html> SR7.10；网页版 <https://opmanual.immigration.govt.nz/#/showid/87143>；此前版本：`2026-08-24-nz-ops-sr7-10.html`
- `policy-sources/2026-11-29-nz-opmanual-79670.html` → <https://opmanual.immigration.govt.nz/content/en/79670.html> SR7.15；网页版 <https://opmanual.immigration.govt.nz/#/showid/79670>；此前版本：`2026-08-24-nz-ops-sr7-15.html`
- `policy-sources/2026-11-29-nz-opmanual-79666.html` → <https://opmanual.immigration.govt.nz/content/en/79666.html> SR7.5；网页版 <https://opmanual.immigration.govt.nz/#/showid/79666>；此前版本：`2026-08-24-nz-ops-sr7-5.html`

### SRC-239 A4 居民健康标准、医疗证明与豁免，含公共医疗资格说明

快照与网址按登记行中的相同顺序对应；定位以条文号或页面小节为准。

2026-11-29（任务 149）迁址重新登记，做法与对比结论见 SRC-072 登记备注：条文文字与此前快照一致。

- `policy-sources/2026-11-29-nz-opmanual-46506.html` → <https://opmanual.immigration.govt.nz/content/en/46506.html> A4.10；网页版 <https://opmanual.immigration.govt.nz/#/showid/46506>；此前版本：`2026-08-03-nz-ops-a4-10.html`
- `policy-sources/2026-11-29-nz-opmanual-46161.html` → <https://opmanual.immigration.govt.nz/content/en/46161.html> A4.20；网页版 <https://opmanual.immigration.govt.nz/#/showid/46161>；此前版本：`2026-11-16-nz-ops-a4-20.html`
- `policy-sources/2026-11-29-nz-opmanual-46507.html` → <https://opmanual.immigration.govt.nz/content/en/46507.html> A4.25；网页版 <https://opmanual.immigration.govt.nz/#/showid/46507>；此前版本：`2026-11-16-nz-ops-a4-25.html`
- `policy-sources/2026-11-29-nz-opmanual-44860.html` → <https://opmanual.immigration.govt.nz/content/en/44860.html> A4.5；网页版 <https://opmanual.immigration.govt.nz/#/showid/44860>；此前版本：`2026-11-16-nz-ops-a4-5.html`
- `policy-sources/2026-11-29-nz-opmanual-45636.html` → <https://opmanual.immigration.govt.nz/content/en/45636.html> A4.60；网页版 <https://opmanual.immigration.govt.nz/#/showid/45636>；此前版本：`2026-11-16-nz-ops-a4-60.html`
- `policy-sources/2026-11-29-nz-opmanual-44864.html` → <https://opmanual.immigration.govt.nz/content/en/44864.html> A4.70；网页版 <https://opmanual.immigration.govt.nz/#/showid/44864>；此前版本：`2026-11-16-nz-ops-a4-70.html`
- `policy-sources/2026-12-22-nz-govt-health-eligibility.html` → <https://www.govt.nz/browse/health/public-health-services/who-can-get-public-health-services-in-nz/> govt.nz 公共医疗资格说明（37,012 字节），2026-12-22 由用户在浏览器里存回，任务 266 刷新。与 12-11 版相比：工签允许停留 2 年以上的仍可用公费医疗，删去"出示护照和工签"；与英国、澳大利亚的互惠协议不再写"最多 2 年"，英国公民要通常居住在英国；加了卫生部资格指引的链接和人人可用的几项公共卫生服务。本项目只引 A4 条文，规则、问卷和游戏都没有用到这一页。此前版本：`2026-12-11-nz-govt-health-eligibility.html`（sha256 `374c9b199e32903c557590af2fedb5a992069cfbb073534c175a45c1a0eccf59`）、`2026-11-23-nz-govt-health-eligibility.html`（sha256 `23cf5b730aef7fbd86cef686335433a59f66bc7f7dd2cb3c5d481430ed283e93`，旧地址 <https://www.govt.nz/browse/health/public-health-services/getting-publicly-funded-health-services/> 已跳转到现地址）。

### SRC-240 A5 品格、无犯罪证明、延期与 R5.100 制裁

快照与网址按登记行中的相同顺序对应；定位以条文号或页面小节为准。

2026-11-29（任务 149）迁址重新登记，做法与对比结论见 SRC-072 登记备注：条文文字与此前快照一致。

- `policy-sources/2026-11-29-nz-opmanual-35057.html` → <https://opmanual.immigration.govt.nz/content/en/35057.html> A5.20；网页版 <https://opmanual.immigration.govt.nz/#/showid/35057>；此前版本：`2023-09-25-nz-ops-a5-20.html`
- `policy-sources/2026-11-29-nz-opmanual-35053.html` → <https://opmanual.immigration.govt.nz/content/en/35053.html> A5.1；网页版 <https://opmanual.immigration.govt.nz/#/showid/35053>；此前版本：`2023-09-25-nz-ops-a5-1.html`
- `policy-sources/2026-11-29-nz-opmanual-41439.html` → <https://opmanual.immigration.govt.nz/content/en/41439.html> A5.10；网页版 <https://opmanual.immigration.govt.nz/#/showid/41439>；此前版本：`2015-07-06-nz-ops-a5-10.html`
- `policy-sources/2026-11-29-nz-opmanual-35058.html` → <https://opmanual.immigration.govt.nz/content/en/35058.html> A5.25；网页版 <https://opmanual.immigration.govt.nz/#/showid/35058>；此前版本：`2023-09-25-nz-ops-a5-25.html`
- `policy-sources/2026-11-29-nz-opmanual-35059.html` → <https://opmanual.immigration.govt.nz/content/en/35059.html> A5.30；网页版 <https://opmanual.immigration.govt.nz/#/showid/35059>；此前版本：`2021-07-02-nz-ops-a5-30.html`
- `policy-sources/2026-11-29-nz-opmanual-35060.html` → <https://opmanual.immigration.govt.nz/content/en/35060.html> A5.35；网页版 <https://opmanual.immigration.govt.nz/#/showid/35060>；此前版本：`2026-11-16-nz-ops-a5-35.html`
- `policy-sources/2026-11-29-nz-opmanual-45181.html` → <https://opmanual.immigration.govt.nz/content/en/45181.html> A5.5；网页版 <https://opmanual.immigration.govt.nz/#/showid/45181>；此前版本：`2025-12-08-nz-ops-a5-5.html`
- `policy-sources/2026-11-29-nz-opmanual-44449.html` → <https://opmanual.immigration.govt.nz/content/en/44449.html> R5.100；网页版 <https://opmanual.immigration.govt.nz/#/showid/44449>；此前版本：`2026-03-16-nz-ops-r5-100.html`

### SRC-241 SR2.10、BF 英语证明及 ESOL；R5.65 预付条件

快照与网址按登记行中的相同顺序对应；定位以条文号或页面小节为准。

2026-11-29（任务 149）迁址重新登记，做法与对比结论见 SRC-072 登记备注：条文文字与此前快照一致。

- `policy-sources/2026-11-29-nz-opmanual-77808.html` → <https://opmanual.immigration.govt.nz/content/en/77808.html> SR2.10；网页版 <https://opmanual.immigration.govt.nz/#/showid/77808>；此前版本：`2026-08-24-nz-ops-sr2-10.html`
- `policy-sources/2026-11-29-nz-opmanual-30752.html` → <https://opmanual.immigration.govt.nz/content/en/30752.html> BF1；网页版 <https://opmanual.immigration.govt.nz/#/showid/30752>；此前版本：`2025-08-17-nz-ops-bf1.html`
- `policy-sources/2026-11-29-nz-opmanual-30753.html` → <https://opmanual.immigration.govt.nz/content/en/30753.html> BF1.1；网页版 <https://opmanual.immigration.govt.nz/#/showid/30753>；此前版本：`2023-08-27-nz-ops-bf1-1.html`
- `policy-sources/2026-11-29-nz-opmanual-30754.html` → <https://opmanual.immigration.govt.nz/content/en/30754.html> BF2；网页版 <https://opmanual.immigration.govt.nz/#/showid/30754>；此前版本：`2024-06-26-nz-ops-bf2.html`
- `policy-sources/2026-11-29-nz-opmanual-30755.html` → <https://opmanual.immigration.govt.nz/content/en/30755.html> BF2.1；网页版 <https://opmanual.immigration.govt.nz/#/showid/30755>；此前版本：`2015-07-06-nz-ops-bf2-1.html`
- `policy-sources/2026-11-29-nz-opmanual-64036.html` → <https://opmanual.immigration.govt.nz/content/en/64036.html> BF2.20；网页版 <https://opmanual.immigration.govt.nz/#/showid/64036>；此前版本：`2018-05-21-nz-ops-bf2-20.html`
- `policy-sources/2026-11-29-nz-opmanual-30759.html` → <https://opmanual.immigration.govt.nz/content/en/30759.html> BF3；网页版 <https://opmanual.immigration.govt.nz/#/showid/30759>；此前版本：`2010-11-29-nz-ops-bf3.html`
- `policy-sources/2026-11-29-nz-opmanual-45637.html` → <https://opmanual.immigration.govt.nz/content/en/45637.html> BF3.15；网页版 <https://opmanual.immigration.govt.nz/#/showid/45637>；此前版本：`2018-05-21-nz-ops-bf3-15.html`
- `policy-sources/2026-11-29-nz-opmanual-31002.html` → <https://opmanual.immigration.govt.nz/content/en/31002.html> R5.65；网页版 <https://opmanual.immigration.govt.nz/#/showid/31002>；此前版本：`2025-12-14-nz-ops-r5-65.html`

### SRC-242 F2 伴侣类、担保与既往未纳入申请的家属

快照与网址按登记行中的相同顺序对应；定位以条文号或页面小节为准。

2026-11-29（任务 149）迁址重新登记，做法与对比结论见 SRC-072 登记备注：条文文字与此前快照一致。

- `policy-sources/2026-11-29-nz-opmanual-46503.html` → <https://opmanual.immigration.govt.nz/content/en/46503.html> F2.5；网页版 <https://opmanual.immigration.govt.nz/#/showid/46503>；此前版本：`2026-11-16-nz-ops-f2-5.html`
- `policy-sources/2026-11-29-nz-opmanual-46176.html` → <https://opmanual.immigration.govt.nz/content/en/46176.html> F2.10；网页版 <https://opmanual.immigration.govt.nz/#/showid/46176>；此前版本：`2019-12-23-nz-ops-f2-10.html`
- `policy-sources/2026-11-29-nz-opmanual-46502.html` → <https://opmanual.immigration.govt.nz/content/en/46502.html> F2.15；网页版 <https://opmanual.immigration.govt.nz/#/showid/46502>；此前版本：`2026-09-25-nz-ops-f2-15.html`
- `policy-sources/2026-11-29-nz-opmanual-30880.html` → <https://opmanual.immigration.govt.nz/content/en/30880.html> F2.20；网页版 <https://opmanual.immigration.govt.nz/#/showid/30880>；此前版本：`2018-05-07-nz-ops-f2-20.html`
- `policy-sources/2026-11-29-nz-opmanual-30882.html` → <https://opmanual.immigration.govt.nz/content/en/30882.html> F2.30；网页版 <https://opmanual.immigration.govt.nz/#/showid/30882>；此前版本：`2010-11-29-nz-ops-f2-30.html`
- `policy-sources/2026-11-29-nz-opmanual-46515.html` → <https://opmanual.immigration.govt.nz/content/en/46515.html> F2.40；网页版 <https://opmanual.immigration.govt.nz/#/showid/46515>；此前版本：`2026-11-16-nz-ops-f2-40.html`
- `policy-sources/2026-11-29-nz-opmanual-66589.html` → <https://opmanual.immigration.govt.nz/content/en/66589.html> R5.95；网页版 <https://opmanual.immigration.govt.nz/#/showid/66589>；此前版本：`2026-11-16-nz-ops-r5-95.html`
- `policy-sources/2026-11-29-nz-opmanual-44896.html` → <https://opmanual.immigration.govt.nz/content/en/44896.html> R5.96；网页版 <https://opmanual.immigration.govt.nz/#/showid/44896>；此前版本：`2026-11-16-nz-ops-r5-96.html`

### SRC-243 F4 父母类、R4 担保条件与收入表

快照与网址按登记行中的相同顺序对应；定位以条文号或页面小节为准。

2026-11-29（任务 149）迁址重新登记，做法与对比结论见 SRC-072 登记备注：条文文字与此前快照一致。

- `policy-sources/2026-11-29-nz-opmanual-73244.html` → <https://opmanual.immigration.govt.nz/content/en/73244.html> F4.35；网页版 <https://opmanual.immigration.govt.nz/#/showid/73244>；此前版本：`2026-04-30-nz-ops-f4-35.html`
- `policy-sources/2026-11-29-nz-opmanual-44878.html` → <https://opmanual.immigration.govt.nz/content/en/44878.html> F4.1；网页版 <https://opmanual.immigration.govt.nz/#/showid/44878>；此前版本：`2026-10-05-nz-ops-f4-1.html`
- `policy-sources/2026-11-29-nz-opmanual-73238.html` → <https://opmanual.immigration.govt.nz/content/en/73238.html> F4.10；网页版 <https://opmanual.immigration.govt.nz/#/showid/73238>；此前版本：`2022-10-12-nz-ops-f4-10.html`
- `policy-sources/2026-11-29-nz-opmanual-73239.html` → <https://opmanual.immigration.govt.nz/content/en/73239.html> F4.15；网页版 <https://opmanual.immigration.govt.nz/#/showid/73239>；此前版本：`2025-09-29-nz-ops-f4-15.html`
- `policy-sources/2026-11-29-nz-opmanual-73241.html` → <https://opmanual.immigration.govt.nz/content/en/73241.html> F4.20；网页版 <https://opmanual.immigration.govt.nz/#/showid/73241>；此前版本：`2025-09-29-nz-ops-f4-20.html`
- `policy-sources/2026-11-29-nz-opmanual-73242.html` → <https://opmanual.immigration.govt.nz/content/en/73242.html> F4.25；网页版 <https://opmanual.immigration.govt.nz/#/showid/73242>；此前版本：`2024-06-26-nz-ops-f4-25.html`
- `policy-sources/2026-11-29-nz-opmanual-73243.html` → <https://opmanual.immigration.govt.nz/content/en/73243.html> F4.30；网页版 <https://opmanual.immigration.govt.nz/#/showid/73243>；此前版本：`2022-10-12-nz-ops-f4-30.html`
- `policy-sources/2026-11-29-nz-opmanual-73246.html` → <https://opmanual.immigration.govt.nz/content/en/73246.html> F4.45；网页版 <https://opmanual.immigration.govt.nz/#/showid/73246>；此前版本：`2022-10-12-nz-ops-f4-45.html`
- `policy-sources/2026-11-29-nz-opmanual-73236.html` → <https://opmanual.immigration.govt.nz/content/en/73236.html> F4.5；网页版 <https://opmanual.immigration.govt.nz/#/showid/73236>；此前版本：`2026-10-27-nz-ops-f4-5.html`
- `policy-sources/2026-11-29-nz-opmanual-30983.html` → <https://opmanual.immigration.govt.nz/content/en/30983.html> R4.10；网页版 <https://opmanual.immigration.govt.nz/#/showid/30983>；此前版本：`2010-11-29-nz-ops-r4-10.html`
- `policy-sources/2026-11-29-nz-opmanual-30985.html` → <https://opmanual.immigration.govt.nz/content/en/30985.html> R4.20；网页版 <https://opmanual.immigration.govt.nz/#/showid/30985>；此前版本：`2022-07-01-nz-ops-r4-20.html`
- `policy-sources/2026-11-29-nz-opmanual-46713.html` → <https://opmanual.immigration.govt.nz/content/en/46713.html> R4.5；网页版 <https://opmanual.immigration.govt.nz/#/showid/46713>；此前版本：`2017-05-29-nz-ops-r4-5.html`

### SRC-244 BN 积极投资者及 BM 商业品格

快照与网址按登记行中的相同顺序对应；定位以条文号或页面小节为准。

2026-11-29（任务 149）迁址重新登记，做法与对比结论见 SRC-072 登记备注：条文文字与此前快照一致。

- `policy-sources/2026-11-29-nz-opmanual-78330.html` → <https://opmanual.immigration.govt.nz/content/en/78330.html> BN3；网页版 <https://opmanual.immigration.govt.nz/#/showid/78330>；此前版本：`2025-04-01-nz-ops-bn3.html`
- `policy-sources/2026-11-29-nz-opmanual-63834.html` → <https://opmanual.immigration.govt.nz/content/en/63834.html> BM1；网页版 <https://opmanual.immigration.govt.nz/#/showid/63834>；此前版本：`2025-11-24-nz-ops-bm1.html`
- `policy-sources/2026-11-29-nz-opmanual-63832.html` → <https://opmanual.immigration.govt.nz/content/en/63832.html> BM2；网页版 <https://opmanual.immigration.govt.nz/#/showid/63832>；此前版本：`2017-05-08-nz-ops-bm2.html`
- `policy-sources/2026-11-29-nz-opmanual-78360.html` → <https://opmanual.immigration.govt.nz/content/en/78360.html> BN10.10；网页版 <https://opmanual.immigration.govt.nz/#/showid/78360>；此前版本：`2025-04-01-nz-ops-bn10-10.html`
- `policy-sources/2026-11-29-nz-opmanual-78361.html` → <https://opmanual.immigration.govt.nz/content/en/78361.html> BN10.15；网页版 <https://opmanual.immigration.govt.nz/#/showid/78361>；此前版本：`2025-08-17-nz-ops-bn10-15.html`
- `policy-sources/2026-11-29-nz-opmanual-78329.html` → <https://opmanual.immigration.govt.nz/content/en/78329.html> BN2；网页版 <https://opmanual.immigration.govt.nz/#/showid/78329>；此前版本：`2022-09-19-nz-ops-bn2.html`
- `policy-sources/2026-11-29-nz-opmanual-78331.html` → <https://opmanual.immigration.govt.nz/content/en/78331.html> BN4；网页版 <https://opmanual.immigration.govt.nz/#/showid/78331>；此前版本：`2022-09-19-nz-ops-bn4.html`
- `policy-sources/2026-11-24-nz-opmanual-78333.html` → <https://opmanual.immigration.govt.nz/content/en/78333.html> BN6（Effective 24/11/2026，3,809 字节，2026-12-11 抓取）；网页版 <https://opmanual.immigration.govt.nz/#/showid/78333>；此前版本：`2026-11-29-nz-opmanual-78333.html`（Effective 01/04/2025，sha256 `34ac3c393c0488e4e384b24a7db5eb1486c924ed0557c2e22ed527adeb3e57b1`）、`2025-04-01-nz-ops-bn6.html`
- `policy-sources/2026-11-29-nz-opmanual-89936.html` → <https://opmanual.immigration.govt.nz/content/en/89936.html> BN6.5（旧编号 90550，新站改为 89936）；网页版 <https://opmanual.immigration.govt.nz/#/showid/89936>；此前版本：`2026-08-12-nz-ops-bn6-5.html`
- `policy-sources/2026-11-29-nz-opmanual-78345.html` → <https://opmanual.immigration.govt.nz/content/en/78345.html> BN7.1；网页版 <https://opmanual.immigration.govt.nz/#/showid/78345>；此前版本：`2026-06-01-nz-ops-bn7-1.html`
- `policy-sources/2026-12-07-nz-opmanual-89938.html` → <https://opmanual.immigration.govt.nz/content/en/89938.html> BN7.10（旧编号 90551，新站改为 89938）（Effective 07/12/2026，41,325 字节，2026-12-11 抓取）；网页版 <https://opmanual.immigration.govt.nz/#/showid/89938>；此前版本：`2026-11-29-nz-opmanual-89938.html`（Effective 12/08/2026，sha256 `c74760831a6cada0e7a87175100aae90a396e639c2e86e14828334fcfd791a41`）、`2026-08-12-nz-ops-bn7-10.html`
- 2026-12-11（任务 216）：BN6 增 "The funds and/or assets nominated must be genuinely intended to be liquidated, transferred through the banking system (in accordance with BN8.10) and invested in acceptable investments as set out in BN7.10."，金额档位未变。BN7.10 增：管理基金投资 Build-to-Rent 住房项目、而申请人或申请所含任何人的家人或亲属住在其中时，对该申请不算认可投资（附亲属范围 Note）；Invest NZ 由 "may revoke" 改为 "may suspend or revoke"，并增"存在不再符合标准的重大风险"情形。NZ-P9-1 与 NZ-P9-1-FUNDS 由用户确认认可投资与资金来源，未枚举这些情形，金额与档位不受影响。
- `policy-sources/2026-11-29-nz-opmanual-78351.html` → <https://opmanual.immigration.govt.nz/content/en/78351.html> BN8.15；网页版 <https://opmanual.immigration.govt.nz/#/showid/78351>；此前版本：`2025-04-01-nz-ops-bn8-15.html`
- `policy-sources/2026-11-29-nz-opmanual-78353.html` → <https://opmanual.immigration.govt.nz/content/en/78353.html> BN8.25；网页版 <https://opmanual.immigration.govt.nz/#/showid/78353>；此前版本：`2025-04-01-nz-ops-bn8-25.html`
- `policy-sources/2026-11-29-nz-opmanual-78349.html` → <https://opmanual.immigration.govt.nz/content/en/78349.html> BN8.5；网页版 <https://opmanual.immigration.govt.nz/#/showid/78349>；此前版本：`2026-06-01-nz-ops-bn8-5.html`
- `policy-sources/2026-11-29-nz-opmanual-78356.html` → <https://opmanual.immigration.govt.nz/content/en/78356.html> BN9.1；网页版 <https://opmanual.immigration.govt.nz/#/showid/78356>；此前版本：`2025-04-01-nz-ops-bn9-1.html`
- `policy-sources/2026-11-24-nz-opmanual-92488.html` → <https://opmanual.immigration.govt.nz/content/en/92488.html> BN3.5（Effective 24/11/2026，5,450 字节，2026-12-22 抓取）；网页版 <https://opmanual.immigration.govt.nz/#/showid/92488>
- `policy-sources/2026-11-24-nz-opmanual-89941.html` → <https://opmanual.immigration.govt.nz/content/en/89941.html> BN8.10（Effective 24/11/2026，10,560 字节，2026-12-22 抓取）；网页版 <https://opmanual.immigration.govt.nz/#/showid/89941>
- 2026-12-22（任务 256、263）：2026-11-24 起新增的 BN3.5 与同日修订的 BN8.10，规则引的是通函 SRC-823。与这两页手册逐词比对，规则相同，只有 BN8.10(c)(iii) 手册多 "third parties" 两个词。

### SRC-245 BD2 商业投资者工签及 BI 居民签证

快照与网址按登记行中的相同顺序对应；定位以条文号或页面小节为准。

2026-11-29（任务 149）迁址重新登记，做法与对比结论见 SRC-072 登记备注：条文文字与此前快照一致。

- `policy-sources/2026-11-29-nz-opmanual-88421.html` → <https://opmanual.immigration.govt.nz/content/en/88421.html> BI2.1；网页版 <https://opmanual.immigration.govt.nz/#/showid/88421>；此前版本：`2025-11-24-nz-ops-bi2-1.html`
- `policy-sources/2026-11-29-nz-opmanual-88541.html` → <https://opmanual.immigration.govt.nz/content/en/88541.html> BD2.1；网页版 <https://opmanual.immigration.govt.nz/#/showid/88541>；此前版本：`2025-11-24-nz-ops-bd2-1.html`
- `policy-sources/2026-11-29-nz-opmanual-88545.html` → <https://opmanual.immigration.govt.nz/content/en/88545.html> BD2.20；网页版 <https://opmanual.immigration.govt.nz/#/showid/88545>；此前版本：`2025-11-24-nz-ops-bd2-20.html`
- `policy-sources/2026-11-24-nz-opmanual-88546.html` → <https://opmanual.immigration.govt.nz/content/en/88546.html> BD2.25（Effective 24/11/2026，7,198 字节，2026-12-11 抓取）；网页版 <https://opmanual.immigration.govt.nz/#/showid/88546>；此前版本：`2026-11-29-nz-opmanual-88546.html`（Effective 24/11/2025，sha256 `a5722ce73e2f045b588d5096ee039a294a07dc42821c8a58eb46bd97993bc1e2`）、`2025-11-24-nz-ops-bd2-25.html`
- 2026-12-11（任务 216）：BD2.25 增 "For the purposes of BD2.25(a)(i), self-employment means self-employment as defined in BD9.60."；三年经验要求未变，NZ-P9-3-WORK 与 BD2 年限参数不受影响。
- 2026-12-22（任务 256）：BD9.60 要求全职，兼职自雇能否折算见 PD-672；BD2.5、BD6.1、BD9.35、BD9.60、BD9.85 的原文引 SRC-823、SRC-824。
- `policy-sources/2026-11-29-nz-opmanual-88547.html` → <https://opmanual.immigration.govt.nz/content/en/88547.html> BD2.30；网页版 <https://opmanual.immigration.govt.nz/#/showid/88547>；此前版本：`2025-11-24-nz-ops-bd2-30.html`
- `policy-sources/2026-11-29-nz-opmanual-88423.html` → <https://opmanual.immigration.govt.nz/content/en/88423.html> BI2.10；网页版 <https://opmanual.immigration.govt.nz/#/showid/88423>；此前版本：`2025-11-24-nz-ops-bi2-10.html`
- `policy-sources/2026-11-29-nz-opmanual-88422.html` → <https://opmanual.immigration.govt.nz/content/en/88422.html> BI2.5；网页版 <https://opmanual.immigration.govt.nz/#/showid/88422>；此前版本：`2025-11-24-nz-ops-bi2-5.html`
- `policy-sources/2026-11-29-nz-opmanual-88429.html` → <https://opmanual.immigration.govt.nz/content/en/88429.html> BI4.1；网页版 <https://opmanual.immigration.govt.nz/#/showid/88429>；此前版本：`2025-11-24-nz-ops-bi4-1.html`

### SRC-246 RW5 英语及 RW7 宗教工作者居留

快照与网址按登记行中的相同顺序对应；定位以条文号或页面小节为准。

2026-11-29（任务 149）迁址重新登记，做法与对比结论见 SRC-072 登记备注：条文文字与此前快照一致。

- `policy-sources/2026-11-29-nz-opmanual-42677.html` → <https://opmanual.immigration.govt.nz/content/en/42677.html> RW7.5；网页版 <https://opmanual.immigration.govt.nz/#/showid/42677>；此前版本：`2015-07-06-nz-ops-rw7-5.html`
- `policy-sources/2026-11-29-nz-opmanual-42669.html` → <https://opmanual.immigration.govt.nz/content/en/42669.html> RW5.1；网页版 <https://opmanual.immigration.govt.nz/#/showid/42669>；此前版本：`2024-06-26-nz-ops-rw5-1.html`
- `policy-sources/2026-11-29-nz-opmanual-45652.html` → <https://opmanual.immigration.govt.nz/content/en/45652.html> RW5.40；网页版 <https://opmanual.immigration.govt.nz/#/showid/45652>；此前版本：`2018-05-21-nz-ops-rw5-40.html`
- `policy-sources/2026-11-29-nz-opmanual-42672.html` → <https://opmanual.immigration.govt.nz/content/en/42672.html> RW7.10；网页版 <https://opmanual.immigration.govt.nz/#/showid/42672>；此前版本：`2024-04-11-nz-ops-rw7-10.html`
- `policy-sources/2026-11-29-nz-opmanual-42676.html` → <https://opmanual.immigration.govt.nz/content/en/42676.html> RW7.20；网页版 <https://opmanual.immigration.govt.nz/#/showid/42676>；此前版本：`2011-11-07-nz-ops-rw7-20.html`

### SRC-247 IRD 个人税务居民身份

快照与网址按登记行中的相同顺序对应；定位以条文号或页面小节为准。

2026-11-29（任务 149）刷新快照：此前快照页头有 11-28 至 11-29 系统测试的停机横幅（"Planned system test"），横幅撤下后每周核对一直报 changed；正文（183 天、325 天、永久住所测试等）文字不变。此前版本：`2026-11-23-nz-ird-tax-residency.html`。

### SRC-248 财政部投资移民购房政策分析，非签证资格门槛

本来源记录修法前的政策分析。修法生效及许可手续见 SRC-250、PD-233。

- `policy-sources/2025-11-06-nz-treasury-sar-investor-home.pdf` → <https://www.regulation.govt.nz/assets/RIS-Documents/Supplementary-Analysis-Report-Enabling-investor-visa-holders-to-purchase-or-build-a-home-in-New-Zealand.pdf>

### SRC-249 INZ 1028 收费表（2026 年 5 月版）

p1 的 Application Fees 与 Immigration Levy 说明费区及豁免，p3 的 Residence class visa 与 Temporary visa 两栏列出 Active Investor Plus、Business Investor Category 和 Business Investor Work Visa 的申请费及征费。PD-225 列出 Band A/C 的普通总额。页码为 PDF 物理页序，与页脚印刷页码相同。

- `policy-sources/2026-05-18-nz-inz-1028-fees-guide.pdf` → <https://www.immigration.govt.nz/assets/inz/documents/forms-and-guides/Fees-Guide-INZ-1028.pdf>（4 页，461,110 字节；2026-05-18 生成，2026-05-31 上线）。2026-12-22 归档并对照 p3：Active Investor Plus、Business Investor 工签与居民签的 Band A/C 合计与 PD-225 所列相同。

### SRC-250 LINZ 投资者购房指引

沿革页的 2026 年改革一节给出生效日。2026-03-26 版指引 pp1–2 列出适用签证、许可、购买价或购买加建造成本的严格门槛。沿革页概述以「500 万或以上」简写，详细指引的许可条件要求超过 500 万，PD-233 引用详细条件。自用住宅与签证认可投资的区分见该指引的 “Ways a house can be used” 一节。

### SRC-251 商业投资者工签家属及缴费

BD3.1(a)–(e) 转引 E4.1.10 与 E4.1.20，按临时签证规定核对随行伴侣与子女。E4.50.1(a)–(c) 规定纸质申请的身份、表格与费用。快照与网址按登记行中的相同顺序对应。

2026-11-29（任务 149）迁址重新登记，做法与对比结论见 SRC-072 登记备注：条文文字与此前快照一致。

- `policy-sources/2026-11-29-nz-opmanual-88409.html` → <https://opmanual.immigration.govt.nz/content/en/88409.html> BD3.1；网页版 <https://opmanual.immigration.govt.nz/#/showid/88409>；此前版本：`2026-04-20-nz-ops-bd3-1.html`
- `policy-sources/2026-11-29-nz-opmanual-46501.html` → <https://opmanual.immigration.govt.nz/content/en/46501.html> E4.1；网页版 <https://opmanual.immigration.govt.nz/#/showid/46501>；此前版本：`2024-10-01-nz-ops-e4-1.html`
- `policy-sources/2026-11-29-nz-opmanual-45639.html` → <https://opmanual.immigration.govt.nz/content/en/45639.html> E4.50；网页版 <https://opmanual.immigration.govt.nz/#/showid/45639>；此前版本：`2025-04-04-nz-ops-e4-50.html`
- `policy-sources/2022-05-12-nz-opmanual-34351.html` → <https://opmanual.immigration.govt.nz/content/en/34351.html> E7.10（Effective 12/05/2022，4,660 字节，2026-12-22 抓取）；网页版 <https://opmanual.immigration.govt.nz/#/showid/34351>。(a)(ii)：临时签证按递交时有效的条文决定，商业投资者工签因此按申请日分段（SRC-823 备注）。

### SRC-252 受抚养子女在新西兰非法居留

R5.125(a) 涵盖任一申请人的亲生或收养受抚养子女。(b) 规定未满 16 岁子女的迁出权例外。(c)(i)–(ii) 排除 RV2、RV4。(c)(iii) 的管制区例外明引 R2.40.2（SRC-230）及 R5.30.1；后者按澳大利亚护照、澳永居或居民返程签证核对到埠居民签。申请人的澳籍或澳永居身份本身不能使其选择的普通居留类别免于筛查。[INZ R5.125](https://opmanual.immigration.govt.nz/#/showid/91965) · [INZ R5.30.1(a)–(b)](https://opmanual.immigration.govt.nz/#/showid/30996)

2026-11-29（任务 149）迁址重新登记，做法与对比结论见 SRC-072 登记备注：条文文字与此前快照一致。

- `policy-sources/2026-11-29-nz-opmanual-91965.html` → <https://opmanual.immigration.govt.nz/content/en/91965.html> R5.125（旧编号 91747，新站改为 91965）；网页版 <https://opmanual.immigration.govt.nz/#/showid/91965>；此前版本：`2026-11-12-nz-ops-r5-125.html`
- `policy-sources/2026-11-29-nz-opmanual-30996.html` → <https://opmanual.immigration.govt.nz/content/en/30996.html> R5.30；网页版 <https://opmanual.immigration.govt.nz/#/showid/30996>；此前版本：`2025-12-14-nz-ops-r5-30.html`

### SRC-575 INZ Australian Resident Visa

2026-11-29（任务 149 审核修正）登记。页面写明澳大利亚公民、持有效澳大利亚永久居民签证或居民返程签证的永久居民只能在到埠时获发居民签证，可无限期居留；"While you are in New Zealand → Travel"：可随意出入境，但每次离开新西兰，居民签证即失效；页头说明离境后可申请变更旅行条件，最长 24 个月（RV3.20.1，SRC-230）。页尾 Incapsula 脚本地址的参数每次请求都变，文字不变时每周核对报 markup-only。

- `policy-sources/2026-12-21-nz-inz-australian-resident-visa.html` → <https://www.immigration.govt.nz/visas/australian-resident-visa/>，2026-12-21 刷新（任务 248，680,824 字节）："Australian immigration status" 一节改写，资格写作 "You must be an Australian citizen or have an Australian permanent resident visa."，新增永久居民的澳大利亚签证须关联所持护照，护照须有效并证明持有有效的 Australian Permanent Resident Visa 或 Resident Return Visa；"Australia temporary residents" 改作 "Australian temporary residents"。资格范围与 While you are in New Zealand → Travel 未变；护照关联属出行手续，本项目未建模。此前版本：`2026-11-29-nz-inz-australian-resident-visa.html`（sha256 `cf8c604979359d767aafa6d11eed52cc0705df7193bdb13a35b35aba71a96f3f`）。

### SRC-821 至 SRC-825 新西兰 · INZ 修订通函（任务 256）

INZ 的修订通函（Amendment Circular）附修订后的条文全文。已生效的改动随后写进操作手册；未来生效的，到生效日才进手册，在那之前只有通函可引。五份原件是 2026-12-22 由用户在浏览器里下载的（用 curl 下载时官网只返回人机验证页；同日每周核对的脚本能取到，逐字节相同），下面的页码与引文已对着原件核过。`p<N>` 按 PDF 物理页序，除 2025-35 外与页脚印刷页码相同。

- `policy-sources/2026-11-23-nz-inz-circular-2026-38.pdf` → <https://www.immigration.govt.nz/assets/inz/documents/amendment-circulars/Amendment-Circular-2026-38.pdf>（31 页，412,117 字节）。只改附录 13，2027-03-08 起生效（p3）；SR4、SR5 的条文没有改，换表后怎样判断见 SRC-237 备注。
  - 把两版的职业代码逐一列出比对（SRC-237 快照对通函附录 1）。Tier 1 由 147 个变为 150 个：移出 272111，加入 241511、241512、241513、241599。Tier 2 由 37 个变为 16 个：移出 312112、321111、321211、321212、321213、322311、322312、322313、323211、323212、323213、323214、324111、324311、342414、712111、721913，另有上面 4 个特教老师代码移到 Tier 1。与 p2 列出的一致，没有别的增删，薪酬要求也没有变。
  - 4 个职业的资格或注册要求小改，逐字比对得出：Quantity Surveyor（233213）的会员等级由 "Student" 改为 "Probationary (formerly Student)"（p6）；Surveyor（232212）由 "Associate Membership" 改为 "Membership"（p6）；Sterilisation Technician（711914）由 "Membership" 改为 "Graduate or Registered membership"（p21）；Food Technologist（234212）的 "NZQCF Level 8 qualifications" 后加 "or higher"（p24）。问卷由用户按递交时的名单核对该行要求，引擎不逐项判断。
- `policy-sources/2026-11-27-nz-inz-circular-2026-41.pdf` → <https://www.immigration.govt.nz/assets/inz/documents/amendment-circulars/Amendment-Circular-2026-41.pdf>（12 页，296,072 字节）。与手册现行页逐词比对：
  - RV2.5 的 2026-11-30 版与 SRC-072 的快照相同。2027-05-30 版（pp7–8）的 (c) 只剩 RV2.5.1、RV2.5.5、RV2.5.20 三种方式，RV2.5.10、RV2.5.15 删去，其余未变；没有写此前递交、还没决定的申请怎么处理（PD-660）。
  - RV3.20 与 RV4.20 的现有各条未变，只新增四条。RV3.20.15(a)（p9）、RV4.20.15(a)（pp11–12）：居民签证在 2026-11-30 前获批，在那之前已持有至少 NZ$1,000,000、符合 (b) 各项规则的投资，并从投资之日起连续持有至少 24 个月到申请日。RV3.20.20(a)（p10）、RV4.20.20(a)（p12）：居民签证在 2026-11-30 前获批，在那之前已在新西兰创办或收购企业、或买入 25% 以上股份，申请时企业已成功经营并对新西兰有益至少 12 个月，以新西兰特许会计师核证的最近账目证明（(b)）。
  - RV3.20.15、RV3.20.20 给 24 个月旅行条件；RV4.20.15、RV4.20.20 给再次居民签证，附 24 个月多次往返条件。四条都没有"不符合永居条件"这一前提，RV4 两条也没有失效后多久内申请的限制。随同申请人按 RV1.20 处理（各条 (c)）。
- `policy-sources/2026-11-26-nz-inz-circular-2026-40.pdf` → <https://www.immigration.govt.nz/assets/inz/documents/amendment-circulars/Amendment-Circular-2026-40.pdf>（12 页，431,797 字节）。
  - BN3.5(a)（p9）：商业移民专员认为获批会对新西兰移民法律或政策的完整性造成不可接受风险的，必须拒签。(b) 列出须作这项判断的情形，(c) 列出考虑因素；没有分数或年限标准（PD-228）。
  - BN8.10(f)（p11）：借款只在申请人无法控制的情况变化使变现提名资产不再可行时才可用；原则批准时已有的税费与限制不算（p12 Note）。BN6 的改动见 SRC-244 备注。
  - 与手册现行页 [BN3.5](https://opmanual.immigration.govt.nz/#/showid/92488)、[BN8.10](https://opmanual.immigration.govt.nz/#/showid/89941) 逐词比对，规则相同；两页手册的快照在 SRC-244。
  - 商业投资者四条（pp4–7）与手册现行页 [BD2.25](https://opmanual.immigration.govt.nz/#/showid/88546)、[BD6.1](https://opmanual.immigration.govt.nz/#/showid/88550)、[BD9.60](https://opmanual.immigration.govt.nz/#/showid/88448)、[BD9.85](https://opmanual.immigration.govt.nz/#/showid/89935) 逐词比对，相同。与此前版本比对如下；此前版本见 SRC-825（BD9.60，p58）、通函 [2025-42](https://www.immigration.govt.nz/assets/inz/documents/amendment-circulars/Amendment-Circular-2025-42.pdf)（BD2.25 p10、BD6.1 p13；没有归档，只用来对照）和 SRC-824（BD9.85 p13）。
    - BD2.25 只新增 (b)：(a)(i) 的自雇按 BD9.60 定义。三年经验、五名全职员工或 NZ$1,000,000 营业额、高级管理人员的 NZ$5,000,000 营业额、每周 30 小时和兼职按比例认可（现为 (d)–(f)）都没有变。
    - BD9.60(a) 由"购买了该企业，或购买 25% 以上所有权"改为持有 25% 以上所有权。"full-time active involvement" 和不含被动、投机性参与，原来就有。新增 (b)(i)：取得或可以取得收入、利润、工资、提取款、留存收益的都算。兼职自雇能否按 BD2.25(e) 折算，条文没有写明（PD-672）。
    - BD6.1(a)(ii) 新增可以通过新西兰实体购买，(a)(iii) 新增该实体的股份须全由主申请人持有，或与随行申请人共同持有。工签获批后 9 个月内交证、价格上下 5% 且不低于 NZ$1,000,000、五个全职当量岗位不计业主与家人，原来就有。
    - BD9.85(d) 新增一句：这一条只管哪些形式算持有，不改变 BD6.1 的持股比例。它用于 BD2.5(a)(viii)，即目标企业不能是申请人或家人已经持有的。
    - 工签申请按递交时的条文决定，见手册 [E7.10](https://opmanual.immigration.govt.nz/#/showid/34351)(a)(ii)（快照在 SRC-251），所以按工签申请日分段。
- `policy-sources/2026-07-06-nz-inz-circular-2026-17.pdf` → <https://www.immigration.govt.nz/assets/inz/documents/amendment-circulars/Amendment-Circular-2026-17.pdf>（13 页，424,634 字节）。2026-07-06 起生效（p3）。用到的两条与手册现行页 [BD2.5](https://opmanual.immigration.govt.nz/#/showid/88542)、[BD9.35](https://opmanual.immigration.govt.nz/#/showid/88443) 逐词比对，相同；BD9.85 的现行版见 SRC-823。
  - BD2.5(a)（p4）：目标企业须有至少五个全职当量岗位，不计业主（(ii)）；不能是申请人或家人已经以任何形式持有的，通过新西兰实体的也算（(viii)）。
  - BD9.35（p11）：五个岗位指每周至少 30 小时的长期岗位；固定工时的长期兼职可以合并折算，合同工、临时工不算。
- `policy-sources/2025-10-20-nz-inz-circular-2025-35.pdf` → <https://www.immigration.govt.nz/assets/inz/documents/amendment-circulars/Amendment-Circular-2025-35.pdf>（63 页，383,351 字节；页脚印刷页码比物理页序小 1）。2025-11-24 起生效（p2）。这是类别的首版，后来的改动见 SRC-823、SRC-824；引用的两条没有改过，与手册现行页 [BD2.1](https://opmanual.immigration.govt.nz/#/showid/88541)、[BD9.70](https://opmanual.immigration.govt.nz/#/showid/88450) 逐词比对，相同。
  - BD2.1(c)（p8）、BD9.70(a)（p60）：商业移民专员认为发工签会对新西兰移民或雇佣法律、政策的完整性，或国际声誉造成不可接受风险的，必须拒签。BD9.70(b)：商机由主业是协助非新西兰公民、非居民类签证持有人入境的人提供的，不会获批。只列了这一种情形，与积极投资者的 BN3.5(b) 不同。
  - BI5（p43）写明 BD9 的定义同样用于居民签证，与手册现行页 [BI5](https://opmanual.immigration.govt.nz/#/showid/88432) 相同。所以 BI2.5(a)、BI2.10(a) 要求的 self-employed 按 BD9.60 理解：全职参与，持股 25% 以上。
  - 居民签证的条文（BI1–BI5）没有不可接受风险这一条。工签期间更换目标企业（BD5.1(c)，p20）和变更经营的企业（BD7.1(e)，p24）有同样的规定，本项目不判断这两步。

## 希腊完整版来源登记（任务 88）

复用 SRC-086（移民法典）、SRC-087（三份修法对应的 ΦΕΚ）、SRC-088（国籍年限）与 SRC-089（国籍法典编纂版、内政部指南）。同号多文件沿用各自的官方链接。

- 普通 Ο.2 的本人医保据 SRC-086 第 8(ε)、10(9)、90(6)–(7) 条及 SRC-356 第 2(δ)、24(1.1)–(1.3) 条。首签可交全额公保申请凭证，私保须依法可用。第 90(1) 条另要求五年转换申请人未获发团聚以外的居留许可。普通子女续自主卡及投资者子女专卡的原卡材料分别见第 90(5) 条和 SRC-087 第 29 条所订第 95(2) 条末段。[一般医保](https://api.et.gr/apiFEK/1/2023/81/pdf#page=15) · [首次递件补证](https://api.et.gr/apiFEK/1/2023/81/pdf#page=18) · [自主居留](https://api.et.gr/apiFEK/1/2023/81/pdf#page=61) · [通用材料](https://api.et.gr/apiFEK/2/2024/1807/pdf#page=2) · [Ο.2 专门材料](https://api.et.gr/apiFEK/2/2024/1807/pdf#page=17) · [投资者子女](https://api.et.gr/apiFEK/1/2026/17/pdf#page=34)
- Ν 的旧卡递交期限见 SRC-350 第 17(2)、(4) 条。第 18 条允许使用法律认可的其他证据证明连续居留。SRC-377 第 9、12.3 节分别说明永久权的取得及居留证件的证明作用。[希腊总统令第 17–18 条](https://api.et.gr/apiFEK/1/2007/135/pdf#page=8) · [欧委会自由流动指引](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=OJ:C_202301392)
- SRC-086 第 8(d) 条规定一般公共卫生条件及首次发卡后新发疾病的保护。对 Ε.1，另见第 31(1)(στ)、35(1)(γ) 条。ΜΙΤΟΣ 的 Ε.1 境内转换手续条件 1 接受合资格的有效居留许可，条件 5 单列公共卫生。短停首签为条件 3，雇主邀请首签为 SRC-366 条件 5。Ε.4 受雇首签见 SRC-367 条件 7。Β.5 用途变更首签见 SRC-368 条件 2、11。Ο.1 首签见第 88(1)(β) 条及 SRC-376 条件 5。Ο.3 首卡的第 93(5)、(8) 条列公共秩序及安全，SRC-356 第 25 条列相应医保证明。[移民法典第 8 条](https://api.et.gr/apiFEK/1/2023/81/pdf#page=14) · [Ε.1 境内转换](https://en.mitos.gov.gr/index.php/ΔΔ:Highly_qualified_residence_permit_(‘E.1’)_in_the_context_of_a_change_of_purpose_procedure_pursuant_to_Article_12_of_Law_5038/2023_–_Initial_granting) · [Ε.1 短停首签](https://en.mitos.gov.gr/index.php/ΔΔ:Residence_permit_of_a_highly_qualified_employee_(‘E.1’)_following_admission_with_a_uniform_visa_or_visa-free_regime_–_Initial_granting)
- SRC-087 的 ν. 5275/2026 第 38 条改写法典第 161(1)(a) 条，Μ.2 普通首签的融入要求改依长期居民的第 144(1)(γ) 条，举证方式见第 160 条。第 69 条规定自公布日 2026-02-06 生效。[修订条文](https://api.et.gr/apiFEK/1/2026/17/pdf#page=40) · [生效条款](https://api.et.gr/apiFEK/1/2026/17/pdf#page=63)

- SRC-086 · Ο.1 家属与主申请人同步首签。蓝卡两份完整申请同时决定并通知，企业内部调动的两份申请同时审查，研究人员与家属申请同时审查而家属须待研究人员获准后发卡。第 60(2)、95(2) 条分别规定特殊就业和投资者家属随行及许可同日到期。[第 42(3) 条](https://api.et.gr/apiFEK/1/2023/81/pdf#page=35) · [第 56(5)(β) 条](https://api.et.gr/apiFEK/1/2023/81/pdf#page=44) · [第 112(2) 条](https://api.et.gr/apiFEK/1/2023/81/pdf#page=75)

- SRC-350 · `2007-06-21-gr-fek-a135-2007-pd106.pdf`。总统令第 7、10–17、21 条，欧盟家属保留权、永居、缺席与比例审查。 [官方原件](https://ia37rg02wpsa01.blob.core.windows.net/fek/01/2007/20070100135.pdf)
  - 修订原件 `policy-sources/2012-04-11-gr-fek-a85-2012-n4071.pdf`（sha256 `3d0f3290a544da047ff477b3e4258a799648af149d8b0948353e75a26fe33b0f`）。ν. 4071/2012 第 42(8)、(10) 条分别替换 Π.Δ. 106/2007 第 9(5)、17(4) 条。普通卡自入境、首次永久卡自旧卡到期满一年后仍未申请的罚款为 €50。第 47 条规定自 2012-04-11 公布生效。[公报第 2302 页](https://api.et.gr/apiFEK/1/2012/85/pdf#page=32)
- SRC-351 · `2014-01-31-gr-fek-a24-2014-pd16.pdf`。第 1 条表 A4，国家签证领事收费。 [官方原件](https://ia37rg02wpsa01.blob.core.windows.net/fek/01/2014/20140100024.pdf)
- SRC-352 · `2014-11-04-gr-fek-b2962-2014-kya53821.pdf`。第 1 条 B–D，私保三项年度保障、自付比例、除外与期限。 [官方原件](https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2014/20140202962.pdf)
- SRC-353 · `2021-04-22-gr-fek-b1652-2021-ya29845.pdf`。第 1、2 条，入籍经济与社会融入。 [官方原件](https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2021/20210201652.pdf)
- SRC-354 · `2021-08-27-gr-fek-b3967-2021-ya58050.pdf`。第 1 条，修订收入年度、家庭贡献及税务凭证。 [官方原件](https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2021/20210203967.pdf)
- SRC-355 · `2021-11-05-gr-fek-b5125-2021-kya140304.pdf`。第 2–4 条，长期居民考试程序与考试费。 [官方原件](https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2021/20210205125.pdf)
- SRC-356 · `2024-03-22-gr-fek-b1807-2024-kya95391.pdf`。第 2、23、24、25、31、57–59 条，通用文件、发卡与分路径材料。 [官方原件](https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2024/20240201807.pdf)
  - 第 31 条第 2.2(ε) 项列明分时租约首签须附 ΕΟΤ 知悉该具体合同的证明（公报第 16504 页）。SRC-375 第 2 条第 2.2(ε) 项将分时租约与综合旅游住宿长期租约并列（公报第 75065 页）。两版续期清单分别见 SRC-356 第 31 条第 3 项、SRC-375 第 2 条第 3 项。[旧部令](https://api.et.gr/apiFEK/2/2024/1807/pdf#page=22) · [现行部令](https://api.et.gr/apiFEK/2/2025/6014/pdf#page=3)
- SRC-357 · `2024-03-29-gr-fek-b1974-2024-ya25058.pdf`。决定第 1 条，2024-04-01 起最低工资。 [官方原件](https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2024/20240201974.pdf)
- SRC-358 · `2024-05-02-gr-fek-b2626-2024-kya133226.pdf`。第 1–2 条，雇主财力与受邀人数。 [官方原件](https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2024/20240202626.pdf)
- SRC-359 · `2024-09-17-gr-fek-b5223-2024-kya225679.pdf`。第 2、3 条，Ο.1 与 Μ.1 的最低工资净额、生计及家庭加计。 [官方原件](https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2024/20240205223.pdf)
- SRC-360 · 决定 21536/2026 第 8(1)–(2) 条、末段废止 10802/2025，2026-04-24 起适用。`policy-sources/2026-04-24-gr-fek-b2319-2026-21536.pdf`（SHA-256 `d90246c1d5aadc7f0220645537959ddacb6f2215ac4487c77ad31989f8ad1ee8`）。[官方公报](https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2026/20260202319.pdf)
- SRC-360 · 决定 384/2024 第 7 条及末段，2024-08-05 起替代 15478/2024。`policy-sources/2024-08-05-gr-fek-b4555-2024-384.pdf`（SHA-256 `9a670f96528ff9393d67e2806740f352e9a7d2da0c11d5c2a11e255c5c413cc4`）。[官方公报](https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2024/20240204555.pdf)
- SRC-360 · 决定 15478/2024 第 7 条及末段，2024-03-04 起适用。`policy-sources/2024-03-04-gr-fek-b1368-2024-ya15478.pdf`（SHA-256 `1bfd81c464768efb6bcd17a6cd2f86f4c305fb89a9f9039db36d23ac54619a02`）。[官方公报](https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2024/20240201368.pdf)
- SRC-360 · `2025-03-10-gr-fek-b1093-2025-ya10802.pdf`。2025 年版第 7(1)–(2) 条分别规定笔试和口试。 [官方原件](https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2025/20250201093.pdf)
- SRC-361 · `2025-03-27-gr-fek-b1476-2025-ya8233.pdf`。决定第 1 条，2025-04-01 起最低工资。 [官方原件](https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2025/20250201476.pdf)
- SRC-362 · `2025-09-02-gr-fek-a152-2025-n5225.pdf`。第 95–98 条，残障口试、再次申请及宣誓例外。 [官方原件](https://ia37rg02wpsa01.blob.core.windows.net/fek/01/2025/20250100152.pdf)
- SRC-363 · `2026-03-27-gr-fek-b1759-2026-ya8934.pdf`。决定第 1 条，2026-04-01 起最低工资，没有写截止日（PD-694）。 [官方原件](https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2026/20260201759.pdf)
- SRC-364 · `2026-12-13-gr-eu-blue-card-greece.html`。薪资门槛段给出 2024 年的金额；有效期与合同期限以 SRC-087 新法为准。2026-12-13 刷新（173,646 字节）：欧盟移民门户导航改版，希腊蓝卡正文未变。此前版本：`2026-11-23-gr-eu-blue-card-greece.html`。 [官方原件](https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/eu-blue-card/eu-blue-card-greece_en)
- SRC-365 · `2026-12-15-gr-mitos-a2-exam.html`。成本与参与条件栏，Α2 考试和补考。2026-12-21 刷新（任务 248，75,698 字节，Τελευταία ενημέρωση 15/12/2026）：页首步骤区与程序编号 40151 一行各新增程序因法律框架变化正在改造的提示（"Η διαδικασία τελεί υπό αναμόρφωση λόγω αλλαγών στο θεσμικό πλαίσιο"、"Υπό μεταβολή θεσμικού πλαισίου"），尚未公布新程序或新费用；所引参与条件与费用 €50／€20 未变。此前版本：`2026-11-23-gr-mitos-a2-exam.html`（sha256 `b3cacbef0122b6cd3d8b7e79656546ad8f8ebd20efe09ea2bd41a17f0d01e130`）。 [官方原件](https://mitos.gov.gr/index.php/%CE%94%CE%94:%CE%94%CE%B9%CE%BF%CF%81%CE%B3%CE%AC%CE%BD%CF%89%CF%83%CE%B7_%CE%B5%CE%BE%CE%B5%CF%84%CE%AC%CF%83%CE%B5%CF%89%CE%BD_%CE%B5%CE%BB%CE%BB%CE%B7%CE%BD%CE%BF%CE%BC%CE%AC%CE%B8%CE%B5%CE%B9%CE%B1%CF%82_%CE%B3%CE%B9%CE%B1_%CF%80%CE%BF%CE%BB%CE%AF%CF%84%CE%B5%CF%82_%CF%84%CF%81%CE%AF%CF%84%CF%89%CE%BD_%CF%87%CF%89%CF%81%CF%8E%CE%BD,_%CF%80%CF%81%CE%BF%CE%BA%CE%B5%CE%B9%CE%BC%CE%AD%CE%BD%CE%BF%CF%85_%CE%BD%CE%B1_%CF%85%CF%80%CE%B1%CF%87%CE%B8%CE%BF%CF%8D%CE%BD_%CF%83%CF%84%CE%BF_%CE%BA%CE%B1%CE%B8%CE%B5%CF%83%CF%84%CF%8E%CF%82_%CF%84%CE%BF%CF%85_%CE%B5%CF%80%CE%AF_%CE%BC%CE%B1%CE%BA%CF%81%CF%8C%CE%BD_%CE%B4%CE%B9%CE%B1%CE%BC%CE%AD%CE%BD%CE%BF%CE%BD%CF%84%CE%BF%CF%82)
- SRC-366 · `2026-11-23-gr-mitos-e1-bluecard.html`。申请条件、费用与办理期限。 [官方原件](https://mitos.gov.gr/index.php/%CE%94%CE%94:%CE%86%CE%B4%CE%B5%CE%B9%CE%B1_%CE%B4%CE%B9%CE%B1%CE%BC%CE%BF%CE%BD%CE%AE%CF%82_%CF%85%CF%88%CE%B7%CE%BB%CE%AE%CF%82_%CE%B5%CE%B9%CE%B4%CE%AF%CE%BA%CE%B5%CF%85%CF%83%CE%B7%CF%82_(%C2%AB%CE%95.1%C2%BB)_%CE%BA%CE%B1%CF%84%CF%8C%CF%80%CE%B9%CE%BD_%CE%AD%CE%B3%CE%BA%CF%81%CE%B9%CF%83%CE%B7%CF%82_%CE%B1%CE%B9%CF%84%CE%AE%CE%BC%CE%B1%CF%84%CE%BF%CF%82_%CF%84%CE%BF%CF%85_%CE%B5%CF%81%CE%B3%CE%BF%CE%B4%CF%8C%CF%84%CE%B7_%E2%80%93_%CE%91%CF%81%CF%87%CE%B9%CE%BA%CE%AE_%CF%87%CE%BF%CF%81%CE%AE%CE%B3%CE%B7%CF%83%CE%B7)
- SRC-367 · `2026-11-23-gr-mitos-e4-work.html`。费用栏；旧合同期限用 SRC-087 现行条文更新。 [官方原件](https://mitos.gov.gr/index.php/%CE%94%CE%94:%CE%86%CE%B4%CE%B5%CE%B9%CE%B1_%CE%B4%CE%B9%CE%B1%CE%BC%CE%BF%CE%BD%CE%AE%CF%82_%CE%BA%CE%B1%CF%84%CF%8C%CF%80%CE%B9%CE%BD_%CE%AD%CE%B3%CE%BA%CF%81%CE%B9%CF%83%CE%B7%CF%82_%CE%BC%CE%B5%CF%84%CE%AC%CE%BA%CE%BB%CE%B7%CF%83%CE%B7%CF%82_%CE%B3%CE%B9%CE%B1_%CE%B5%CE%BE%CE%B1%CF%81%CF%84%CE%B7%CE%BC%CE%AD%CE%BD%CE%B7_%CE%B5%CF%81%CE%B3%CE%B1%CF%83%CE%AF%CE%B1_%E2%80%93_%CE%91%CF%81%CF%87%CE%B9%CE%BA%CE%AE_%CF%87%CE%BF%CF%81%CE%AE%CE%B3%CE%B7%CF%83%CE%B7_(%C2%AB%CE%95.4%C2%BB))
- SRC-368 · `2026-11-29-gr-mitos-b5-change-of-use.html`。费用、条件和证明文件栏，用途变更类别的首次申请。任务 150（2026-11-29）刷新快照，此前版本：`2026-11-12-gr-mitos-b5-change-of-use.html`。页面元数据新增"Τελευταία νομοθετική αλλαγή 27/03/2026"，"Τελευταία ενημέρωση"由空白变为 12/11/2026；页面所列法律依据（ν. 5038/2023 άρθ. 100、ν. 5100/2024 άρθ. 64、ΚΥΑ 214926/2025 ΦΕΚ Β' 6014、通函 9/2024）、条件、费用与证明文件均未变。逐期查阅 2026-03-20 至 2026-04-03 的 ΦΕΚ Α' 45–55 与 2026-03-24 至 2026-03-31 的 ΦΕΚ Β' 1640–1789，未见修改 ν. 5038/2023 άρθ. 100 的条文，未能确定该日期指哪部法规；`greece-2026-11.ts` 引用的要件不受影响。 [官方原件](https://mitos.gov.gr/index.php/ΔΔ:Μόνιμη_άδεια_διαμονής_επενδυτή_(αλλαγή_χρήσης)_–_Αρχική_χορήγηση) 任务 159 补查"Τελευταία νομοθετική αλλαγή 27/03/2026"：mitos 页面历史需登录；mitos API（api.digigov.grnet.gr/v1/services-extended/875145）列出的 4 项法规依据与页面相同，没有日期字段；同组的分时租约首签页（943894）也写 27/03/2026，保护建筑首签页（858644）写 30/03/2026，三页的依据清单相同。逐期查 ΦΕΚ Α' 40–62（2026-03-16 至 04-24）与 Β' 1640–1900（03-24 至 04-02），没有修改 ν. 5038/2023 第 100 条或 Β.5 程序的法规；2026-03-27 当天没有 Α 辑公报。本次另按希腊文条款号及程序号检索 et.gr、议会法规库和移民部法令目录，查到既有 ΚΥΑ 214926/2025（SRC-375），未找到与该日期匹配的修法或部令。该日期对应哪部法规未能确定，因此没有据此调整 `greece-2026-11.ts` 的参数。
- SRC-369 · `2026-11-23-gr-mitos-pegp.html`。成本和成功条件栏，Π.Ε.Γ.Π. 考试。 [官方原件](https://mitos.gov.gr/index.php/%CE%94%CE%94:%CE%95%CE%BE%CE%B5%CF%84%CE%AC%CF%83%CE%B5%CE%B9%CF%82_%CE%B1%CF%80%CF%8C%CE%BA%CF%84%CE%B7%CF%83%CE%B7%CF%82_%CE%A0%CE%B9%CF%83%CF%84%CE%BF%CF%80%CE%BF%CE%B9%CE%B7%CF%84%CE%B9%CE%BA%CE%BF%CF%8D_%CE%95%CF%80%CE%AC%CF%81%CE%BA%CE%B5%CE%B9%CE%B1%CF%82_%CE%93%CE%BD%CF%8E%CF%83%CE%B5%CF%89%CE%BD_%CE%B3%CE%B9%CE%B1_%CE%A0%CE%BF%CE%BB%CE%B9%CF%84%CE%BF%CE%B3%CF%81%CE%AC%CF%86%CE%B7%CF%83%CE%B7)
- SRC-370 · `2024-12-20-gr-fek-a207-2024-n5167.pdf`。实施时补查，ν. 5167/2024 第 37(1) 条，Β.5 过渡期交割期限延长。[官方原件](https://ia37rg02wpsa01.blob.core.windows.net/fek/01/2024/20240100207.pdf)
- SRC-371 · `2024-09-25-gr-migration-circular9-golden.pdf`。实施时补查，移民部第 9 号通函，第 I.Δ(β)、II(δ) 节，旧制房产及符合过渡条款者的短租豁免与原投资金额。[官方原件](https://migration.gov.gr/wp-content/uploads/2024/10/9%CE%95%CE%B3%CE%BA%CF%8D%CE%BA%CE%BB%CE%B9%CE%BF%CF%82-Golden-24.9.2024-FINAL.pdf)
- SRC-372 · `2026-09-24-gr-ypes-economic-integration-52779.pdf` 为七页官方原件，物理页与印刷页码相同。p1 右上电子印章核实文号与日期。p2 将年度个人或家庭收入金额列为综合评估经济融入的指标之一。p3–p5 说明如何核查稳定合法就业或持续开展的其他合法经济活动、持续履行税务和社保义务，以及家庭与生活资源。p5 明定指引适用于所有待决及此后递交的入籍申请，拒绝决定须载明完整、个别化的理由及支撑事实。p6 说明已终局且尚未依法撤回或撤销的拒绝决定继续有效。p7 仅有页码。旧 `2026-09-24-gr-ypes-economic-integration-52779.txt` 保留早先从官方 PDF 网页阅读结果取得的正文提取，正文及页界与原件一致，部分页码与上一页尾行相连，且缺少首页印章。两个哈希分别对应各自文件。[官方 PDF](https://www.ypes.gr/wp-content/uploads/2026/09/eggr52779-20260924.pdf)
- SRC-373 · `2024-05-08-gr-ministry-e4-renewal-reply.pdf`。第 1 页答复正文第 2–3 段。原材料清单误列劳动合同。自移民法典施行起，普通续期查原卡期间的纳税义务、当前有效参保资格及 €150 规费。[官方原件](https://www.hellenicparliament.gr/UserFiles/67715b2c-ec81-4f0c-ad6a-476a34d732bd/12574231.pdf)
- SRC-374 · `2026-11-03-gr-mitos-e4-renewal.html`。条件 2–3 和材料 2–3 列明有效参保及原卡期间税务证明。费用 1–2 为许可 €150、制卡 €16。[官方原件](https://mitos.gov.gr/index.php/ΔΔ:Άδεια_διαμονής_κατόπιν_έγκρισης_μετάκλησης_για_εξαρτημένη_εργασία_–_Ανανέωση_(«Ε.4»))
- SRC-375 · `2025-11-11-gr-fek-b6014-2025-kya214926.pdf`。第 2 条第 2.1、2.6(ε) 项（公报第 75064–75065、75067–75068 页）。标准购房按区位金额及适用的面积要求核验。用途变更特例按行政文件签发日核验，原许可可凭 2024-04-05 当日或之后的更新或修订满足日期条件。第 2.1(γ)、2.6(γ)、2.2(δ) 项允许普通购房、改住宅及旅游租约首签提供登记凭证、登记申请回执或律师相应证明。第 3(ε) 项规定，首签未交已完成登记证明者，续期须补交登记凭证或律师对已完成登记的证明。普通购房及改住宅首签分别依第 2.1(ζ)、2.6(η) 项交 Ε9 副本，旅游租约的第 2.2 项无此材料。第 3(δ) 项要求续期提交 Ε9，明确豁免两类旅游租约。第 3(ζ) 项要求按用途变更档获批者续期时声明房产仍作住宅且未用作企业总部或分支机构。第 3、4 条规定本令自公布日起生效，此前已递交的首签申请也可按新例外提交登记申请回执或律师相应证明。[官方原件](https://api.et.gr/apiFEK/2/2025/6014/pdf)
- SRC-376 · `2026-11-05-gr-mitos-blue-card-family-initial-checked-2026-12-13.html`。条件 2 与材料 1–3 列明蓝卡家属可以持团聚 D 签、统一短期签证，或凭免签入境章证明合法入境。条件 4、5 对上述入境方式均要求核对公共秩序与安全、公共卫生。条件 3 要求担保人已持蓝卡。SRC-086 第 42(3) 条允许完整申请同步审理，主卡待批时家属能否凭合法短停同步递件仍待确认（PD-319）。第 86(1) 条要求持签证入境者在签证到期前递交。[ΜΙΤΟΣ 手续 517141](https://en.mitos.gov.gr/index.php/%CE%94%CE%94%3AResidence_permit_for_family_members_of_a_highly_qualified_residence_permit_holder_%28%E2%80%98E.1%E2%80%99%29_%E2%80%93_Initial_granting) 2026-12-13 刷新（63,843 字节）：主管部门英文译名由 IMMIGRATION 改为 MIGRATION，页面 Last update 仍为 2026-11-05。此前版本：`2026-11-05-gr-mitos-blue-card-family-initial.html`。
- SRC-377 · 欧委会 C/2023/1392 第 2.2.2.4 节（第 15 页）说明以未满 21 岁或受养为依据取得的家属居留。第 2.2.2.5 节（第 16 页）确认行使自由流动权的欧盟未成年子女所依赖的非欧盟主要照护人享有派生居留权。第 5.2.4 节（第 36 页）要求子女在以自给自足为依据的居留期间具备供养双方的资源和覆盖双方的全面医保，资源与保险可来自任一方，子女取得永久权后免核这两项。第 2.2.3 节（第 17 页）说明获认可的扩展成员可以援用指令。第 9.1–9.2 节（第 44–45 页）说明合格居留要求及永久权自连续五年完成时取得。[欧盟公报原件](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=OJ:C_202301392)
- SRC-378 · ν. 4800/2021 第 7(1) 条（第 3 页）重述民法典第 1510 条首句，父母对子女的亲权以子女未成年为前提。与 SRC-089 国籍法典第 5(1)(δ) 条合读，用于以在希出生的希腊籍子女亲权申请归化的分支。[希腊公报原件](https://api.et.gr/apiFEK/1/2021/81/pdf#page=3)
- SRC-379 · ν. 1329/1983 第 3 条重述民法典第 127 条，满 18 岁成年。见 PDF 第 2 页左栏（公报第 430 页）。[希腊公报原件](https://api.et.gr/apiFEK/1/1983/25/pdf#page=2)
- SRC-846 · `2026-12-11-gr-fek-b-7460.pdf`（2 页，p1 是公报第 81305 页）。决定 4000/3/99-ια΄。第 1(1) 条：2027-01-01 至 2027-12-31，在希腊合法居留、持 (α) 移民法典第 10、11 条的有效首次或续期递件证明，或 (β) 第 16 条有效特别居留证明的第三国公民，可以一次或多次出境前往申根区以外的第三国并再入境，须带有效护照或希腊认可的其他旅行证件。第 1(2) 条：2026 年内按同样安排离境的，可在 2027-12-31 前再入境，条件是其间没有作出驳回或撤销决定。第 1(3) 条：按第 16(5) 条发的特别证明除外。2026 年的同类决定是 ΦΕΚ Β΄ 7069/29.12.2025，条件相同，没有登记。[希腊公报原件](https://api.et.gr/apiFEK/2/2026/7460/pdf)
- SRC-847 · `2025-07-11-gr-fek-a121-2025-pd62.pdf`（260 页），用公报 PDF 物理页，印刷页码 = 物理页 + 2864。第 141Α 条专门规定 2025、2026、2027 三年：第 8(β) 项（p61）由两部部长在 3 月底前联合决定当年数额，第 2 项（p60）末句规定不得下调。2028 年起按第 141 条：每年按公式调整（p57），公式结果为下降时不调整（p58），由两部部长在每年年底前联合决定下一日历年的数额（第 11(β) 项，p60）。第 141Α 条没有写 2025 至 2027 年的新数额从哪天起用；SRC-357、361、363 三份决定都从 4 月 1 日起用。[希腊公报原件](https://api.et.gr/apiFEK/1/2025/121/pdf#page=60)

## 马来西亚完整版来源登记（第 20 阶段，任务 113）

调研基准日 2026-11-24。快照与调研档案 `sources.sha256` 逐一核对一致。PDF 定位按物理页序（`pdftotext -f N -l N`）；下面各条写明与印刷页码的换算。马来西亚法律库（LOM）英文宪法 2025 年重印本与 Immigration Regulations 1963 合并文本无法取得，PVIP 官网（pvip.imi.gov.my）、国会网站连接被关闭，相关数字未写入，见 PD-400–429。

### SRC-500 马来西亚 · 联邦宪法马来文译本（2020 年重印本，Part III 与附表一、二）

内政部网站发布的总检察署马来文译本，重印至 2020-10-15（最后修订 Act A1603）。封面注明在依 Art. 160B 宣布为权威文本之前不是法律文本；英文权威重印本在 LOM 返回 HTTP 500，故用本译本加 SRC-501 原文。2020 年后 LOM 修订表在 A1603 与 A1752 之间只列 A1663（2022），其内容未核对。印刷页与物理页的差值不固定（插有修订注释页），常用定位：Art. 15、15A p39–40；Art. 18(1) p42（按登记时的年龄确定是否须先宣誓）；Art. 19(1)–(2) p44，19(3)、(9) p46；Art. 24 p51；Art. 25(1)(c) p52；Art. 25(2)、26(2) p54；Jadual Pertama（誓词）p359；Jadual Kedua, Bahagian III, s.20 p372–373。

- `policy-sources/2020-10-15-my-moha-federal-constitution-bm-reprint2020.pdf` → <https://www.moha.gov.my/utama/images/akta-pekeliling-garispanduan/bhg-pendaftaran-negara-pertubuhan/akta/0.0_Perlembagaan-Persekutuan-Cetakan-Semula-2020-1.pdf>

moha.gov.my 证书链缺中间证书，系统 curl（LibreSSL）握手失败，调研时用 Python 补 GlobalSign 中间证书下载。

### SRC-501 马来西亚 · Constitution (Amendment) Act 2025 [Act A1752]

s.1(2) p3 生效日由最高元首刊宪指定，不同条文可指定不同日期；s.2 p3–4（(a) Art. 15(1) 加 (c) 马来语 p4，(b) 15(2) 年龄 21→18 p4，(c) 删去 15(3) p4）；s.3 p4（15A 年龄 21→18）；s.4 p4（删去 16A）；s.5 p4（新 Art. 18(1a)：未满 18 岁登记为公民者满 18 岁后 48 个月内须宣誓，否则丧失公民身份）；s.6 p5（Art. 19(1)、(2) 年龄 21→18）；s.7 p5（Art. 23 放弃国籍）；s.8 p6（Art. 26(2) 改自以登记取得公民身份之日起算）；s.9 p6（26A 年龄）；s.10 p6（附表一誓词）；s.11 p6–8（附表二第二部分依法取得公民身份、第三部分）。其中 s.11(a)(iii) p7 新增的附表二第二部分 s.3(3) 针对在联邦境外出生、父母一方依同部分 s.1(c) 取得公民身份且该父母不在联邦居住的子女。该子女不依法取得公民身份，该父母可以为子女申请登记。s.12(1) p8（生效前出生者的公民身份按未修正的第三部分处理）；s.12(2) p8（生效前已递交、生效时仍待审的申请按未修正的第三部分处理）。物理页即 PDF 页序。2026-11-29（任务 153）逐条核对原文。

- `policy-sources/2025-03-20-my-lom-act-a1752-constitution-amendment-2025.pdf` → <https://lom.agc.gov.my/ilims/upload/portal/akta/outputaktap/2759695_BI/A1752%20Constitution%20(Amendment)%20Act%202025.pdf>

### SRC-502 马来西亚 · LOM 联邦宪法页面与修订表（A1752 生效状态）

修订表是对 `json-amendment-fc-2024.php` 的 POST 响应（参数 start=100），内容经 AES-256-GCM 加密。用页面快照里的 `SEARCH_RESPONSE_KEY` 按 LOM `js/responseCrypto.js` 的格式（Base64 解码后前 12 字节为 IV、其后 16 字节为 tag、余下为密文）解密，A1752 两条记录为 `"COMMENCEMENTREMARK": "NOT YET IN FORCE"` 与 `"BELUM BERKUAT KUASA"`，御准日 07/03/2025，刊宪日 2025-03-20。任务 113 复核解密结果一致。每周核对用 GET 取不到相同响应，该文件报"变"或抓取失败属预期，须按本方法人工复核。

2026-11-29（任务 153）按同一方法重取：POST 参数 draw=1、start=0、length=300、order[0][column]=0、order[0][dir]=desc，一次得到全部 120 条（旧快照 start=100 只含最后 20 条）；页面里的 `SEARCH_RESPONSE_KEY` 未变。A1752 两条仍为 `"COMMENCEMENTREMARK": "NOT YET IN FORCE"`／`"BELUM BERKUAT KUASA"`，`COMMENCEMENTDATE` 为空。A1752 之后只多出 Act A1767（Constitution (Amendment) (No. 2) Act 2025，2025-07-18 刊宪，2026-10-01 生效），只修改 Art. 56、57、65（国会议长与秘书），与第三部分公民身份无关，未另登记。页面快照与 2026-11-24 版只差访问计数。旧快照 `policy-sources/2026-11-24-my-lom-federal-constitution-page.html`（sha256 `94564a6c5c95ea63956f8ba84a95bba0c184499bbaf66960f74e6ddab27d731d`）与 `policy-sources/2026-11-24-my-lom-fc-amendment-list-encrypted.json`（sha256 `1fe5ab6eaf6563c9e33b21608974deb75c7fa161eb8c2ad0f9a471f48bb0f92c`）保留在私有快照库。

2026-12-29（任务 292）在浏览器里看 List of Amendments：仍是 120 条，A1752 两条仍写 NOT YET IN FORCE／BELUM BERKUAT KUASA。

- `policy-sources/2026-12-01-my-lom-federal-constitution-page.html` → <https://lom.agc.gov.my/federal-constitution.php?language=BI>
- `policy-sources/2026-11-29-my-lom-fc-amendment-list-encrypted.json` → <https://lom.agc.gov.my/json-amendment-fc-2024.php>

### SRC-503 马来西亚 · Immigration Act 1959/63 [Act 155]（2006 年重印本）

物理页与印刷页相同。s.8(3) p12–14；s.10(2)–(3) p18。2006 年后的修正法令未合并核对，引用以 2006 年文本为准。

- `policy-sources/2006-01-01-my-lom-immigration-act-155-reprint2006.pdf` → <https://lom.agc.gov.my/ilims/upload/portal/akta/LOM/EN/Act%20155.pdf>

### SRC-504 马来西亚 · Immigration (Amendment) Regulations 2022 [P.U. (A) 56/2022]，MM2H 准证收费

reg. 1(2) 2022-03-16 起施行；附表三 V(vii)、(viia) 英文本 p5–6（马来文本 p2–3）。Immigration Regulations 1963 合并文本无法取得，Permit Masuk 与 Residence Pass 的条例收费没有条例原文快照，改引 SRC-505、SRC-508。

- `policy-sources/2022-03-15-my-lom-pua56-2022-immigration-amendment-regs.pdf` → <https://lom.agc.gov.my/ilims/upload/portal/akta/outputp/1725704/PUA56.pdf>

### SRC-505 马来西亚 · 移民局《Buku Garis Panduan Permohonan Permit Masuk》第 3 版（Google Drive 托管，移民局页面链接）

文件托管在 drive.google.com，非政府域名；SRC-507 两个移民局官方页面直接链接其所在文件夹（https://drive.google.com/drive/folders/1cnNg9Gkr4nN7ifE-7jxao7ydUtiR92De），据此作为官方文件存档。封面"SEPT '25"、文件名"(V3)"，附录标"Dikemaskini pada: Oktober 2025"，Drive 文件名标"(OKT '26)"，快照文件日期取 PDF 生成日 2026-11-05。物理页 = 印刷页 + 2：§§2.4–2.6 p12；§3.10–3.15 p14；Penafian（免责声明）p15；§4 p17；§5.1 p18；§5.2 p19；§5.3 p20；§5.4 p21；§6 p22；§7 p24；§8 p25；§9 p26；§10 p28；§11 p29；§§13–15 p32–34；Lampiran A2 p44；B1–B2 p53–56；B3 押金表 p57；C1 p59；C3 p61。流程图与附录清单为图片，无文字层，按渲染页目读。

- `policy-sources/2026-11-05-my-imi-entry-permit-guideline-ebook.pdf` → <https://drive.google.com/uc?export=download&id=1gAWRFlcz4HoZzOMDFaQHPftgx7rVjoSQ>

### SRC-506 马来西亚 · 移民局《Garis Panduan Permohonan Permit Masuk Kategori REP》

全书为图片，无文字层，按渲染页目读。物理页 = 印刷页 + 2：§4、§5.1–5.3 p16；§5.4–5.7 p17；§11 收费 p25。§11.1 写 Permit Masuk 费"RM120 setahun"，与 SRC-505 §9.1 的一次性写法不一致（PD-404）。

- `policy-sources/2026-10-01-my-imi-rep-entry-permit-guideline.pdf` → <https://www.imi.gov.my/wp-content/uploads/2026/11/GARIS-PANDUAN-REP.pdf>

### SRC-507 马来西亚 · 移民局 Entry Permit / Permit Masuk 页（英文、马来文）

定位用 Entry Permit ¶2：英文页"highest privilege granted by the Government of Malaysia"，马来文页"anugerah tertinggi"；两页的指南下载链接指向 SRC-505 的 Google Drive 文件夹。

- `policy-sources/2026-11-24-my-imi-entry-permit-en.html` → <https://www.imi.gov.my/index.php/en/main-services/permit/>
- `policy-sources/2026-12-01-my-imi-permit-masuk-ms.html` → <https://www.imi.gov.my/index.php/perkhidmatan-utama/permit-masuk/>

### SRC-508 马来西亚 · 移民局 Residence Pass 页

定位用页内小节标题：Residence Pass Categories（Category 3–5）、Conditions to apply for a Residence Pass (other categories)、Payment Rates、General Information。

- `policy-sources/2026-11-24-my-imi-residence-pass-en.html` → <https://www.imi.gov.my/index.php/en/main-services/pass/residence-pass/>

### SRC-509 马来西亚 · 移民局 Long-Term Social Visit Pass 页与公民配偶新申请、续签

LTSVP 页定位用 Introduction、Conditions and Regulations for Permission to Work（Spouse of a Malaysian Citizen）与按类别列出的 Husband / Wife to Citizen 清单（"Latest Affidavit – the marriage exists and is still valid"，新申请页没有这一项）；新申请页为马来文"Permohonan Baru Isteri Atau Suami Kepada Warganegara"文件清单及注；续签页为英文清单。

- `policy-sources/2026-11-24-my-imi-ltsvp-en.html` → <https://www.imi.gov.my/index.php/en/main-services/pass/visitor-pass/social-visit-pass/long-term-social-visit-pass/>
- `policy-sources/2026-12-01-my-imi-spouse-new-application-ms.html` → <https://www.imi.gov.my/index.php/permohonan-baru-isteri-atau-suami-kepada-warganegara/>
- `policy-sources/2026-11-24-my-imi-spouse-extension-en.html` → <https://www.imi.gov.my/index.php/en/applications-for-extension-of-visit-for-citizens-spouses/>

### SRC-510 马来西亚 · 移民局 Security Bond / Bank Guarantee 费率

页面列 RM2,000、RM1,500、RM1,000、RM750、RM500、RM300、RM200 七档及"其他国家 RM1,500"。日本、韩国、澳门、香港同时列在 RM1,000 与 RM750 两档（PD-411）。页面未写适用于哪类准证；公民配偶 LTSVP 新申请清单（SRC-509）列有 Security bond。

- `policy-sources/2026-11-24-my-imi-security-bond-rates-en.html` → <https://www.imi.gov.my/index.php/en/main-services/visa/security-bond-bank-guarantee-rates/>

### SRC-511 马来西亚 · 内政部 Permit Masuk 上诉所需文件与上诉阶段更换担保人表

上诉文件为扫描件，单页，按渲染页目读；第 3 栏标题为"Kategori Sistem Mata / Warga Asing Sepenuhnya"。更换担保人表单页，用于上诉获准后担保人死亡或离婚的情形。两份文件与 SRC-500 同在 moha.gov.my，下载方式相同。

- `policy-sources/2024-11-26-my-moha-entry-permit-appeal-documents.pdf` → <https://www.moha.gov.my/utama/images/akta-pekeliling-garispanduan/bhg-imigresen/borang/SENARAI_DOKUMEN_DIPERLUKAN_BAGI_PERMOHONAN_RAYUAN_PERMIT_MASUK.pdf>
- `policy-sources/2026-06-10-my-moha-entry-permit-appeal-sponsor-change.pdf` → <https://www.moha.gov.my/utama/images/akta-pekeliling-garispanduan/bhg-imigresen/borang/BORANG_PERMOHONAN_PERTUKARAN_PENAJA_-_RAYUAN_PERMIT_MASUK.pdf>

### SRC-512 马来西亚 · 国民登记局（JPN）Art. 19 归化页与清单

网页定位用 Conditions、Fees；清单单页（2025-01-01 更新），第 2 项申请人文件、第 4 项推荐人条件、第 5 项辅助文件、"Peringatan"第 5、7 点。清单注 5 把"mandatori"定义为曾持有该文件者须提交。

- `policy-sources/2026-11-29-my-jpn-art19-en.html` → <https://www.jpn.gov.my/en/services/citizenship/application-for-citizenship-status-under-article-19-of-the-federal-constitution-aged-21-years-or-above/>
- `policy-sources/2025-01-01-my-jpn-checklist-art19.pdf` → <https://www.jpn.gov.my/wp-content/uploads/2026/05/checklist_perkara19_2025.pdf>

任务 150（2026-11-29）刷新快照，此前版本：`2026-11-24-my-jpn-art19-en.html`。jpn.gov.my 页脚新增 ISO/IEC 27001:2022 证书一行，正文未变。

### SRC-513 马来西亚 · JPN Art. 15(1) 公民之妻登记页与清单

网页定位用 Description、Fees；清单单页（2019-12-20 更新）第 2(a) 项把 MyPR 标为"mandatori"，注 5 的定义同 SRC-512。

- `policy-sources/2026-11-29-my-jpn-art15-1-en.html` → <https://www.jpn.gov.my/en/services/citizenship/application-for-citizenship-status-under-article-151-of-the-federal-constitution-wife-of-a-citizen/>
- `policy-sources/2019-12-20-my-jpn-checklist-art15-1.pdf` → <https://www.jpn.gov.my/wp-content/uploads/2026/05/Checklist_Perkara_151.pdf>

任务 150（2026-11-29）刷新快照，此前版本：`2026-11-24-my-jpn-art15-1-en.html`。jpn.gov.my 页脚新增 ISO/IEC 27001:2022 证书一行，正文未变。

### SRC-514 马来西亚 · JPN Art. 15(2)、Art. 15A 子女登记页

定位用 Conditions / Syarat 与 Fees / Bayaran。

- `policy-sources/2026-11-29-my-jpn-art15-2-en.html` → <https://www.jpn.gov.my/en/services/citizenship/application-for-citizenship-status-under-article-152-of-the-federal-constitution-child-of-a-citizen-under-the-age-of-21/>
- `policy-sources/2026-11-29-my-jpn-art15a-ms.html` → <https://www.jpn.gov.my/perkhidmatan/warganegara/permohonan-taraf-kewarganegaraan-di-bawah-perkara-15a-perlembagaan-persekutuan-pendaftaran-kewarganegaraan-dalam-keadaan-khas/>

任务 150（2026-11-29）刷新快照，此前版本：`2026-11-24-my-jpn-art15-2-en.html`、`2026-11-24-my-jpn-art15a-ms.html`。jpn.gov.my 页脚新增 ISO/IEC 27001:2022 证书一行，正文未变。

### SRC-515 马来西亚 · JPN 公民身份常见问题

定位用问题"I have fulfilled all application requirements, but why was my application unsuccessful and can I submit an appeal?"。

- `policy-sources/2026-11-29-my-jpn-faq-citizenship-en.html` → <https://www.jpn.gov.my/en/faq/citizenship/>

任务 150（2026-11-29）刷新快照，此前版本：`2026-11-24-my-jpn-faq-citizenship-en.html`。jpn.gov.my 页脚新增 ISO/IEC 27001:2022 证书一行，正文未变。

### SRC-516 马来西亚 · 执法机构诚信委员会（EAIC）媒体声明，归化足球员公民审批调查

调查结论与建议，不是规则。p2 记录 Art. 19(2) 与附表二 s.20(1)(e) 的适用、JIM 安全审查与 JPN 的马来语知识测试（UPBM）；p3 建议为 Art. 19(2) 与放弃原国籍制定 SOP 并设期限；p4 建议安全审查 SOP。

- `policy-sources/2026-07-10-my-eaic-media-statement-naturalisation.pdf` → <https://www.eaic.gov.my/phocadownloadpap/KENYATAAN%20MEDIA%20EAIC%20100726.pdf>

### SRC-517 马来西亚 · 旅游、艺术与文化部（MOTAC）MM2H 新资格条件（Platinum、Gold、Silver）

文件内文确认至 2024-06-14，2025-12 上载。一般条件 p1；Platinum p2–6；Gold p7–11；Silver p12–16（每类依次为财务、参与费、购房、最低停留、受养人、准证、工作与续签）。

- `policy-sources/2024-06-14-my-motac-mm2h-new-eligibility-conditions.pdf` → <https://www.motac.gov.my/wp-content/uploads/2025/12/Syarat-%E2%80%93-Syarat-Kelayakan-Baharu-Penyertaan-Program-MM2H.pdf>

### SRC-518 马来西亚 · MOTAC MM2H 经济特区／金融特区（SEZ/SFZ）特别条件

年龄与定存、参与费 p1；购房、最低停留、受养人 p2–3；准证期 p3；工作与续签 p4–5。

- `policy-sources/2024-06-15-my-motac-mm2h-sez-sfz-conditions.pdf` → <https://www.motac.gov.my/wp-content/uploads/2025/12/Syarat-%E2%80%93-Syarat-Khas-Peserta-Program-MM2H-Di-Bawah-Zon-Ekonomi-Khas-Zon-Kewangan-Khas.pdf>

### SRC-519 马来西亚 · MOTAC MM2H 申请清单

单页，内文"Dikemaskini sehingga 28.01.2024"，PDF 生成于 2025-02-03。Senarai Semak item 5 为良民证，末段虚假陈述罚则（引 Act 155 s.56(1)(f)，未在 SRC-503 逐字核对）。

- `policy-sources/2024-01-28-my-motac-mm2h-application-checklist.pdf` → <https://www.motac.gov.my/wp-content/uploads/2025/12/Senarai-Semak-Permohonan-MM2H.pdf>

### SRC-520 马来西亚 · MOTAC《Guide Malaysia My Second Home》

PDF 为对开页，物理 p12 含印刷页 22–23（健康保险，60 岁及以下）、物理 p26 含印刷页 50–51 的获批后文件清单。

- `policy-sources/2025-01-13-my-motac-mm2h-guide.pdf` → <https://www.motac.gov.my/wp-content/uploads/2025/12/Guide-Malaysia-My-Second-Home.pdf>

### SRC-521 马来西亚 · MOTAC《Insights on The Categories》

单页表格。子女上限写 35 岁、定存提取写"after 1 year"，与 SRC-517、SRC-524 不一致（PD-421）。

- `policy-sources/2025-01-15-my-motac-mm2h-category-insights.pdf` → <https://www.motac.gov.my/wp-content/uploads/2025/12/Insights-on-The-Categories.pdf>

### SRC-522 马来西亚 · MOTAC MM2H 最新公告（购房、Forest City、定存提取、PDRM 面谈）

第 A–C 点 p1，第 D–E 点 p2，落款 2025-05-28。

- `policy-sources/2025-05-28-my-motac-mm2h-announcement.pdf` → <https://www.motac.gov.my/wp-content/uploads/2025/12/Pengumuman-Terkini-Program-MM2H.pdf>

### SRC-523 马来西亚 · MOTAC MM2H 信息管理系统公告

单页：2025-08-01 起新申请经 MM2H 系统，处理费 RM500（不含 SST）。

- `policy-sources/2025-08-01-my-motac-mm2h-system-announcement.pdf` → <https://www.motac.gov.my/wp-content/uploads/2025/12/Pengumuman-Terkini-Sistem-MM2H.pdf>

### SRC-524 马来西亚 · MM2H 官网类别总表与申请规定

总表（Overview）定位用行名（Fixed Deposit、MM2H Term、Age Requirement、Participating Fee、Processing Fee、Minimum Days in Malaysia、Renewal Fee）；申请规定（Requirements and Regulations）定位用编号小节（01 Financial Requirements、03 Minimum Length of Stay、13 Terms of Renewal of MM2H Pass 等）。页面含访客计数等动态内容。

- `policy-sources/2026-11-24-my-mm2h-category-overview.html` → <https://www.mm2h.gov.my/category/overview>
- `policy-sources/2026-11-24-my-mm2h-guidelines.html` → <https://www.mm2h.gov.my/apply/guidelines>

### SRC-525 马来西亚 · TalentCorp Residence Pass-Talent（RP-T）页

定位用 Eligibility 与其后的 Highlights 01–04。页面载明 RP-T 由 TalentCorp 与内政部、移民局于 2011 年 4 月共同推出。

- `policy-sources/2026-11-24-my-talentcorp-rpt.html` → <https://www.talentcorp.com.my/our-initiatives/for-professionals/rpt/>

### SRC-526 马来西亚 · TalentCorp Returning Expert Programme（REP）页

定位用 Highlights 04（外籍配偶与 18 岁以下子女可申请 PR，须在递交 REP 申请前已结婚，PR 只适用于半岛）。

- `policy-sources/2026-11-24-my-talentcorp-rep.html` → <https://www.talentcorp.com.my/our-initiatives/for-professionals/rep/>

### SRC-527 马来西亚 · 移民局外籍服务司（ESD）《Revised Expatriate Salary Booklet》

物理页 = 印刷页（"Page 01"起）+ 2：At a Glance 与 Key Characteristics of the Employment Pass (EP) p3；Key Changes To Employment Pass Policy p4；Employment Duration & Existing Employment Pass (EP) p5；EP Categories – Changes in Policy p6（印刷 Page 04）。

p3、p4 写 Category II、III 的申请自 2027-01-01 起"Mandatory submission of a succession plan"，没有说怎么交；SRC-851 写明是公司每年申报一次，不是每份申请各交一份（任务 262）。

雇佣期上限（任务 262）是同一雇主和类别的累计上限，不是每次申请的期限：

- p6 修订后一栏：Category I "Up to 10 years"；II "Up to 10 years"、III "Up to 5 years"，后两类都注 "(with succession plan) effective 1 January 2027"。修订前一栏写的才是每次申请的期限（5 年、2 年、12 个月，"per application"）。
- p4："Maximum employment duration applies"，"Based on same employer, position and EP category"。同页把 "Effective 1 January 2027" 写在接班计划一栏，所以这一天指接班计划，上限随新政自 2026-06-01 起。
- p5："Employment duration commences from the first EP approval"；换雇主从新公司入职日、换类别从新准证签发日重新起算。换职位怎么算这里没有写；p4 把职位列为计算口径，MDEC 的问答写不重新起算（SRC-855），两处写法不同（PD-700）。
- 单次申请仍以 60 个月为限（p3；SRC-540 Q13 p3）。
- 印证（未登记）：MIDA 2026-08-18 的[文章](https://www.mida.gov.my/accelerating-talent-mobility-strengthening-malaysias-expatriate-framework-for-high-value-investments/)写 Category III "valid for a cumulative maximum of 5 years"。

- `policy-sources/2026-08-07-my-esd-revised-expatriate-salary-policy.pdf` → <https://esd.imi.gov.my/portal/pdf/Revised_Expatriate_Salary_Policy.pdf>

### SRC-571 Ontario Regulation 422/17（e-Laws，浏览器核对）

协调员 2026-11-29 在浏览器里读 e-Laws 合订本（Consolidation period: June 25, 2026 – e-Laws currency date November 25, 2026；Last amendment: 204/26）。s.1 "full-time"（就业岗位）：12 个月内不少于 1,560 小时带薪工作，且每周不少于 30 小时。s.5(1)：申请前 12 个月内、在安省合法居留并工作期间，该岗位带薪全职工作经验至少连续 6 个月；应届安省毕业生至少连续 3 个月（同样在申请前 12 个月内）。s.6：申请前两年内累计至少 9 个月该岗位的带薪全职工作经验（条文未写 consecutive）。与 SRC-272b 指南（2026-11-18）相比，月数与回看窗口一致；指南把全职写成每周至少 30 小时，未提 1,560 小时；两者都没有过渡安排。上面的节号沿用 SRC-272a 已有的定位（ss.1、5(1)、6），本次浏览器核对确认的是条文内容。

### SRC-570 IRCC 免除 IRPR s.117(9)(d)／s.125(1)(d) 排除的公共政策

页面 Date modified 2026-11-26，由 SRC-274e 目录链接进入。首段：外国人移民时须申报并（多数情况下）让全部家庭成员接受检查，包括不随行的；按 R117(9)(d)（家庭类）或 R125(1)(d)（SCLPC 类），担保人曾申请并取得 PR，而被担保人在那次申请时是其不随行家庭成员且未接受检查的，终身不能被担保（是否申报不是条文要件；R117(10)、R125(2)：官员认定当时依法无须检查的除外，R117(11)、R125(3)：官员认定担保人当时获告知可以安排检查且有能力安排，却未安排或被担保人未到场，或认定其当时是担保人的配偶、分居且未受检，则恢复排除）；2019-05-31 宣布试点，先后延长，最后一期 2023-09-10 至 2026-09-10，"As of September 11, 2026, the public policy is expired"。

- "Applications received after September 10, 2026"：2026-09-11 起收件的按 R117(9)(d)／R125(1)(d) 审，除非适用 H&C（IRPA ss.25、25.1）或例外：家庭类 R117(10)、SCLPC 类 R125(2)。
- "Applications received on or before September 10, 2026" 与 "Transitional cases"：2019-05-31 前收件、且在该日前尚无最终决定的申请，符合时间条件。2019-05-31 至 2026-09-10 收件的申请，符合时间条件，包括在 2026-09-10 后发回重审的申请。该期间内待重新考虑，或经上诉或司法复核发回 IRCC 作新决定的申请，也符合时间条件。2019-05-31 起至 2019-09-06 试点指引发布前，仅因 R117(9)(d) 或 R125(1)(d) 被拒且遭拒申请人已要求重新评估的，官员应重审。
- "Eligibility"（须同时满足）：被担保人以 SCLPC 类配偶或同居伴侣，或家庭类配偶、同居伴侣、婚姻性伴侣或受抚养子女身份申请；担保人以重新安置难民、受保护人、家庭类被担保的配偶、同居伴侣、婚姻性伴侣或受抚养子女，或 SCLPC 类被担保的配偶或同居伴侣身份取得 PR；该家庭成员若在担保人移民时申报并受检，不会使担保人在其申请类别中失去资格。受抚养子女按 IRPR s.2 定义，家庭类按 IRPR s.25.1 收件日锁龄。
- "Cases where the public policy does not apply"：已因 R117(10)／R125(2) 免除的不适用；担保人以经济类等其他类别取得 PR 的不适用。担保人以私人担保难民身份赴加时，不能仅因原担保方在申报该家庭成员后须满足更高财务要求，就排除该成员适用公共政策。

- `policy-sources/2026-11-29-ca-family-r117-public-policy.html` → <https://www.canada.ca/en/immigration-refugees-citizenship/corporate/publications-manuals/operational-bulletins-manuals/permanent-residence/non-economic-classes/family-class-spouse/pilot-exempt-r117-r125.html>

### SRC-660 MII 程序指南：PSTQ（3.9 节）

- `policy-sources/2026-12-10-ca-quebec-gpi-pstq.pdf` → <https://cdn-contenu.quebec.ca/cdn-contenu/adm/min/immigration/publications-adm/gpi/02_GPI_ch3_sect1_PSTQ.pdf>，2026-12-13 刷新（931,834 字节）：GPI 由 3.10 节重排为 3.9 节并改用主管部门新名称 MII，所引法语证明段移至 §6.5.7.3。此前版本：`2026-11-29-ca-quebec-gpi-pstq.pdf`。

PDF 共 41 页（`pdfinfo`），物理页 = 页脚印刷页码。指南序言写明它是供 Ministère de l’Immigration et de l’Intégration（MII）人员使用的解释性指引，与《Loi sur l’immigration au Québec》或其条例冲突时以法律、条例为准。

- §6.5.7.3 "Documents exigés pour la connaissance du français" pp.33–34：Stream 1、2、3 须证明法语理解与表达；可交 MII 认可、递交时不超过两年的考试成绩证明或法语评估文凭（等级按对照表），或 MII 认可、全部以法语完成的中学文凭之一，"Ces diplômes correspondent à un niveau 9 à l’oral et à l’écrit"；具体文凭清单见 MII 网站（SRC-273j、SRC-278h：法国教育部颁发的普通、职业与技术 baccalauréat，比利时法语区政府颁发的 CESS，瑞士法语区学校的 certificat de maturité）。中学文凭一条没有写年限。Stream 3 另接受职业公会文件（视为口语 7 级、书面 5 级）。同时交考试成绩与中学文凭的，以考试成绩为准；交了多份的，以最近的为准。
- "Mise à jour de la section" pp.6–7：2025-08-14 的首条更新只涉及当时版本的 §7 决定程序。此后各条（2025-10-24 至 2026-10-21）没有改动中学文凭的等级说明。新版封面日期和末条更新记录仍为 2026-10-21。
- 考试及 DELF／DALF 分数换算见已归档的对照表 PDF（SRC-278i，2026-12-04 版，pp.1–2）。全法语中学文凭的等级见本指南 §6.5.7.3（pp.33–34）。

### SRC-661 MIFI 信息公开答复 29342：PSTQ 问答

PDF 共 52 页。物理页 p1 的答复签署于 2025-07-29，p3 附件指向当时的官方 PSTQ 程序指南。物理页 p19（问答印刷页 14，Q45）列出甄选阶段接受的法国、比利时法语区和瑞士法语区中学文凭。Q45 没有列文凭对应等级，随后 Q46 的等级举例属邀请排序。模拟器结合 SRC-660 §6.5.7.3（pp.33–34）的等级和 pp.6–7 的修订记录，把 2025-07-29 作为目前能从已公开官方材料回溯的分界。答复日期不是规则生效日。更早期间的等级没有在已取得的官方 PSTQ 材料中得到证实，见 PD-530。

### SRC-662 IRB《Sponsorship Appeals》第 7 章：Relationship

PDF 共 17 页，物理第 5 页与印刷页码相同。第 5 页及注 29 援引联邦上诉法院 Dela Fuente, 2006 FCA 186 对 IRPR s.117(9)(d) 中 “at the time of that application” 的解释，涵盖从递交 PR 申请到取得永久居民身份的整个期间。CA-R73 按该期间核对是否曾为不随行、未受检的家庭成员，包括在原申请审理期间结婚的配偶。s.125(1)(d) 使用相同的时间措辞（SRC-261b），模拟器也采用这一期间。

### SRC-830 魁省 2027 年费用表、公告与公报通知（任务 258、292）

费用表（114,909 字节，1 页）左栏为 2026-12-31 以前的数额，右栏为 2027-01-01 起的数额。本站用到四项：

| 费用表原文 | 2026 年 | 2027 年 |
|---|---:|---:|
| Travailleur qualifié | 940 | 970 |
| Chaque membre de la famille qui accompagne le requérant principal | 201 | 207 |
| Engagement pour le premier ressortissant étranger | 335 | 346 |
| Pour chaque autre ressortissant étranger | 135 | 139 |

- **按递交日适用**：费用须随申请一起缴付（PSTQ 见 SRC-660 §5.3，p12；担保承诺见 SRC-275f “Paying the fees required to review your application”），每年 1 月 1 日调整（SRC-273d、SRC-275f）。2027 年的数额因此用到 2027-12-31。《Loi sur l’immigration au Québec》art. 79 的[公布文本](https://www.publicationsduquebec.gouv.qc.ca/fileadmin/Fichiers_client/lois_et_reglements/LoisAnnuelles/fr/2016/2016C3F.PDF)（2016 年第 3 号，p18）也写费用在递交申请时缴付，部长条例另有规定的除外；现行合并版所在的网站拒绝脚本访问，没有核对。
- **财力标准**：公告写明 3.15% 的上调也适用于移民项目里 “l’ensemble des barèmes servant à déterminer la capacité financière”。公报的正式通知（“Avis d’indexation”，PDF p6–8，印刷页 929–931）列出移民条例附件 B、C、D 自 2027-01-01 起的数额，费用也再列一遍。
  - 附件 B（p6）、附件 D（p7–8）是担保人的年收入，与 SRC-275d 的表 A、表 B 逐格相同。通知说各项都上调 3.15%，只有附件 D 里其他每名未成年人的增量不是：6,190、3,883、2,922，按 2026 年数上调 3.15% 应为 5,593、3,878、2,912。公报、魁省英文页与法文页、官网计算器都是这组数，照公报录。
  - 附件 C（p7）是全年的数额，按 18 岁以上几人、未满 18 岁几人列数，不分配偶还是成年子女。技术移民合同附表（SRC-273f）是三个月的数，等于它的四分之一取整，例如 16,325 对 4,081，23,942 对 5,986；换算与取整以合同附表为准。
  - 合同附表没有写单成人带成年子女的数。条例要求的就是附件 C 的数额（SRC-278e art. 32.1 para 3），附件 C 只看年龄，所以按附表 “2 adultes” 几行算，再多的成年人每人加 1,903（PD-254）。
- 往年费用与各项标准的正式通知登在《Gazette officielle du Québec》第 1 部分的 “Avis d’indexation”，2026 年的在 [2025-12-20 第 51 期](https://www.publicationsduquebec.gouv.qc.ca/fileadmin/gazette/pdf_encrypte/avis_juridiques/2551.pdf)，附件 B、C、D 的数额也在里面（PDF pp5–7）。其中附件 D 的 1 名成人、无未成年人一格印作 24 682；[前一年](https://www.publicationsduquebec.gouv.qc.ca/fileadmin/gazette/pdf_encrypte/avis_juridiques/2452.pdf)是 21 246，上调 2.05% 应为 21 682，与 SRC-275d 的 2026 年版一致，本站用 21 682。2027 年的在 2026-12-26 第 52 期，即上面引的这一份。

- `policy-sources/2026-12-21-ca-quebec-frais-2027.pdf` → <https://cdn-contenu.quebec.ca/cdn-contenu/immigration/publications/fr/TAB_frais_2027.pdf>
- `policy-sources/2026-12-21-ca-quebec-majoration-2027.html` → <https://www.quebec.ca/nouvelles/actualites/details/majoration-droits-exigibles-services-ministere-immigration-integration-mii-73625>（公告，34,773 字节）
- `policy-sources/2026-12-26-ca-quebec-gazette-52.pdf` → <https://www.publicationsduquebec.gouv.qc.ca/fileadmin/gazette/pdf_encrypte/avis_juridiques/2652.pdf>（公报全期，525,224 字节，28 页；印刷页码 = 物理页 + 923）

### SRC-831 加拿大公报 · 埃博拉疫情期间暂停移民申请与文件的命令（任务 258）

- [原令](https://gazette.gc.ca/rp-pr/p1/2026/2026-06-13/html/order-decret-eng.html)（P.C. 2026-500，2026-05-27；登于 2026-06-13 一期，90,351 字节）：
  - s. 2：只适用于人在加拿大境外、且在申请中写明居住在刚果民主共和国、南苏丹或乌干达的外国人。
  - s. 3：永居签证等申请停在作出是否签发的决定之前，生效时在审的和之后收到的都算。
  - s. 4：已签发的永居签证等暂停使用，生效时已在途中的除外。
  - ss. 5–6：部长可以废止、修订或延长本令，也可以按个案豁免。说明部分写明不影响人在加拿大境内的人，命令失效后恢复审理、恢复签证。
- 三次修订都只改 s. 7 的有效期：[2026-09-05 一期](https://gazette.gc.ca/rp-pr/p1/2026/2026-09-05/html/notice-avis-eng.html)延到 2026-09-28，[2026-10-10 一期](https://gazette.gc.ca/rp-pr/p1/2026/2026-10-10/html/notice-avis-eng.html)延到 2026-11-27，[2026-12-05 一期](https://gazette.gc.ca/rp-pr/p1/2026/2026-12-05/html/notice-avis-eng.html)的第 3 号修订令（54,359 字节）延到美东标准时间 2027-02-25 23:59:59。2026-12-12、12-19 两期没有新的修订。
- 《Quarantine Act》与《Aeronautics Act》下另有入境、检疫和登机限制，本站没有收录。

- `policy-sources/2026-06-13-ca-gazette-ebola-order.html` → <https://gazette.gc.ca/rp-pr/p1/2026/2026-06-13/html/order-decret-eng.html>（原令，说明部分的 Implications 一节写明不影响境内的人）
- `policy-sources/2026-12-05-ca-gazette-ebola-order-3.html` → <https://gazette.gc.ca/rp-pr/p1/2026/2026-12-05/html/notice-avis-eng.html>（第 3 号修订令，同页另有 2027 年学习许可配额等通知）
- 两页声明的编码是 UTF-8，开头一行注释却是 Latin-1，每周核对解不出编码，只按字节比较。

### SRC-832 IRCC 2025–2026 Fees Report（任务 258）

页面 Date modified 2026-11-06（87,013 字节）。“Citizenship Program Fees” 一节写明只有 Right of Citizenship Fee 每年 3 月 31 日按 CPI 调整；成年人审理费 530、未成年人 100 不随之调整。

表 2 的 2026–27 年度入籍权利费为 123.00，注 2 说明用到 2027-03-31 调整日之前，所以现行数额用到 2027-03-30。2027–28 年度一栏列 125.25（注 3）；IRCC 的费用表（SRC-264a）还没有换成这个数，更新前本站不采用（PD-258）。

- `policy-sources/2026-11-06-ca-ircc-fees-report-2025-2026.html` → <https://www.canada.ca/en/immigration-refugees-citizenship/corporate/publications-manuals/fees-report/2025-2026.html>

### SRC-833 IRCC Express Entry 各轮邀请（任务 258）

轮次一览页和每轮的指令页都从两份 JSON 取内容：[`ee_rounds_123_en.json`](https://www.canada.ca/content/dam/ircc/documents/json/ee_rounds_123_en.json)（755,093 字节，一览）和 [`ee_rounds_4_en.json`](https://www.canada.ca/content/dam/ircc/documents/json/ee_rounds_4_en.json)（1,253,982 字节，指令全文），服务器标的更新时间都是 2026-12-17。2026-12-22 核对，#454（2026-11-23）以后有七轮：

| 轮次 | 日期 | 类别 | 人数 | 最低分 | 并列时间（UTC） |
|---|---|---|---:|---:|---|
| 455 | 2026-11-25 | French-Language proficiency 2026-Version 2 | 6,000 | 401 | 2026-09-12 21:59:55 |
| 456 | 2026-11-26 | STEM occupations, 2026-Version 3 | 600 | 547 | 2025-12-02 16:52:51 |
| 457 | 2026-12-07 | Provincial Nominee Program | 717 | 688 | 2026-10-09 17:41:43 |
| 458 | 2026-12-09 | Canadian Experience Class | 6,000 | 550 | 2026-11-30 07:58:29 |
| 459 | 2026-12-14 | Skilled Military Recruits, 2026-Version 1 | 2 | 367 | 2026-08-08 17:04:31 |
| 460 | 2026-12-16 | French-Language proficiency 2026-Version 2 | 3,000 | 424 | 2026-11-30 16:33:44 |
| 461 | 2026-12-17 | Researchers with Canadian Work Experience, 2026-Version 2 | 500 | 518 | 2026-10-06 16:31:49 |

- 没有新规则。#455、457–460 的指令与上一次同类轮次逐字相同，只有日期和人数不同。#456、461 是所用版本第一次抽，职业清单（STEM 11 个、科研人员只有 41200）、近三年满一年经验的要求与类别页（SRC-276a）一致。#461 的 s. 1 把津贴（stipend）和其他货币报酬也算工作，与 2026-11-17 的修订一致（SRC-269b、f）。
- 类别页、变更页、现行指令与目录、CRS 与高薪职业页（SRC-276a、269a／b／e／g／i）同日与快照逐字一致，现行指令仍是 2026-11-17 起的一版。轮次页（SRC-269d）只有 Date modified 变为 2026-12-21。
- 类别轮次都不邀请省提名类别的人：从 #252（2023-06-28，第一次）到 #461 的 86 轮类别轮次，s. 3 都要求不属于 Express Entry Instructions 第 2(d) 款的类别，即经 Express Entry 提名的省提名类别（SRC-269e s.2(d)）。
- 核对时渥太华是 12-22 凌晨，当天的抽签还没有开始，所以登记到 2026-12-21（`caRoundsRegisteredThrough`，PD-246）。

- `policy-sources/2026-12-14-ca-ee-rounds-list.html` → <https://www.canada.ca/en/immigration-refugees-citizenship/corporate/mandate/policies-operational-instructions-agreements/ministerial-instructions/express-entry-rounds.html>（Date modified 2026-12-14，142,149 字节；页面上的轮次由脚本从 JSON 加载，每周核对只比其余文字）
- `policy-sources/2026-12-17-ca-ee-rounds.json` → <https://www.canada.ca/content/dam/ircc/documents/json/ee_rounds_123_en.json>
- `policy-sources/2026-12-17-ca-ee-round-instructions.json` → <https://www.canada.ca/content/dam/ircc/documents/json/ee_rounds_4_en.json>

### SRC-834 魁省担保人的财力审核按哪一天的数额（任务 258）

- 指南（829,387 字节；[官网目录](https://www.quebec.ca/gouvernement/ministeres-organismes/immigration/publications/guide-procedures-immigration)现在链接的就是这一版）§6.3.4：
  - p29 “Engagements antérieurs”：既有承诺每份单独计算，用审查申请时有效的附件 D，不用承诺获批那年的。同页小结重复了一次。
  - 担保人本户（附件 B，p28）和本次担保的人（附件 D，p28）只写按附件，没有写按哪一天。成员年龄按递交时算。
  - p28：在加资产只能用于附件 D 的数额，总额要除以承诺的年数（“ils doivent être ventilés en fonction du nombre d’années que durera l’engagement”），例子是 35 万除以父母担保的 10 年。同一份申请里几个人年数不同时除以哪个，没有写（PD-683）。
  - §5.8（pp18–19）承诺年数：配偶、伴侣 3 年；子女与随行子女在承诺生效（取得永久居民身份）时未满 16 岁的，10 年或到 18 岁，取较长的；满 16 岁的，3 年或到 25 岁，取较长的；父母、祖父母 10 年。§2（p7）写全部在 3 至 18 年之间。
  - p37（Annexe 1）：津贴类收入看审查申请前 12 个月的。
  - pp39–41（Annexe 1）：能算的资产有定期存款与 GIC、储蓄债券、TFSA、RRSP、LIRA、DPSP、FHSA、RRIF、LIF、投资基金、RESP 里自己供的本金、余额大致稳定满 3 年的储蓄账户；自住房、出租房和土地按净值，合伙企业份额按变现价值。不满一年的投资要证明资金能持续；出租房的净值和租金可能不能同时算（p40）。不能算的有保险赔付（p40）、活期账户、生意的存货与设备、公司名下的资产与未分配利润、劳工基金收入、借条、首饰和艺术品等动产（p41）。问卷提示用其中最容易填错的几项（`familyQcAssets`）。
- 条例（公报全期 PDF 3,140,752 字节）：art. 77（PDF p25）以审查申请前 12 个月的收入推定财力；art. 79（p26）只说既有承诺要计入；art. 112（p30）规定附件 B、C、D 每年 1 月 1 日按魁省物价的年变动率调整，没有写物价下降时怎么办，也没有写在审申请怎么办。2023 年的修订（SRC-278e，PDF pp11–12，arts. 33–35）没有动这几处。现行合并版网站拒绝脚本访问，没有核对。
- 魁省网页（SRC-275d）的写法不同：三项金额都在递交时证明，收入看递交前 12 个月。
- 递交和审查在同一年时没有差别；跨年的见 PD-682。

- `policy-sources/2026-03-03-ca-quebec-gpi-family.pdf` → <https://cdn-contenu.quebec.ca/cdn-contenu/adm/min/immigration/publications-adm/gpi/GPI_ch3_sect6_Regroupement_familial.pdf>（42 页，页脚印刷页码与物理页序相同）
- `policy-sources/2018-07-18-ca-quebec-gazette-29.pdf` → <https://www.publicationsduquebec.gouv.qc.ca/fileadmin/gazette/pdf_encrypte/gaz_entiere/1829-F.pdf>（228 页，页码为物理页序，印刷页码 = 物理页 + 4916）

### SRC-856 魁省 NPI 2025-001：2026 年附件 B、C、D 的数额（任务 275）

3 页，页码为物理页。p1：移民条例 art. 112 规定附件 B、C、D 每年 1 月 1 日按上一年 10 月至当年 9 月的物价调整，用于担保人的财力和各甄选项目（含 PSTQ）的 "Capacité d’autonomie financière"。p2：2026 年上调 2.05%。p3 是三张表，有效期 2026-01-01 至 2026-12-31。

- **附件 C 第二张表**（三个月的基本需要）按人数列数：18 岁以上几人、未满 18 岁几人，不分配偶还是成年子女。1 名成人加 1 名成年子女是 5,803，与夫妻两人相同；第 3 名成人起每人加 1,845，2 名成人带 3 名以上未成年人的每人加 516。
- 与 2026 年的合同附表（SRC-273f 此前版本）相比，只有 2 名成人加 3 名未成年人差 1 元：这里 7,532，附表 7,531。夫妻按附表，单成人带成年子女的按这里。
- 附件 B 与 SRC-275d 的 2026 年版相同。附件 D 的 1 名成人、无未成年人是 21,682，也相同（见 SRC-830 的说明）；但带 1 名未成年人的一列印得与没有未成年人的一样（1 名成人 21,682、2 名成人 31,796），SRC-275d 是 29,131、35,617，本站仍用 SRC-275d。

**2025 年版**（编号同为 NPI 2025-001，3 页）：p2 写 2025 年上调 2.85%，p3 是同样的三张表，有效期 2025-01-01 至 2025-12-31。2025 年递交、还没有决定的担保按附件 B、D 核对（`familyQuebecIncome`，PD-682）。附件 B 的 18 格、附件 D 的 99 格与录入的数逐格相同；乘以 1.0205 四舍五入，正是 2026 年的数额，附件 D 带 1 名未成年人的一列没有 2026 年版的印错。

目录页列出每年的 NPI，"Dernière mise à jour : 15 décembre 2026"，到 2026-12-29 还没有 2027 年的；2027 年的数额先登在公报和魁省网页上（SRC-830、SRC-273f、SRC-275d）。每周核对也比对这一页，2027 年的 NPI 登出后要复核几格（PD-680）。

- `policy-sources/2025-12-15-ca-qc-npi-2025-001-baremes-2026.pdf` → <https://cdn-contenu.quebec.ca/cdn-contenu/adm/min/immigration/publications-adm/gpi/npi/2026/NPI_2025-001_Indexation_Baremes_2026.pdf>（229,254 字节）
- `policy-sources/2024-12-30-ca-qc-npi-2025-001-baremes-2025.pdf` → <https://cdn-contenu.quebec.ca/cdn-contenu/adm/min/immigration/publications-adm/gpi/npi/2025/NPI_2025-001.pdf>（242,171 字节，2026-12-30 归档）
- `policy-sources/2026-12-24-ca-qc-npi-index.html` → <https://www.quebec.ca/gouvernement/ministeres-organismes/immigration/publications/guide-procedures-immigration/notes-procedures-immigration>（36,283 字节）

### SRC-540 马来西亚 · 移民局外籍服务司（ESD）《Revised Expatriate Salary Policy》常见问题

共 4 页，表格式问答，页码为物理页。Q16 p3：续签申请最早可在准证到期前三个月递交；Q19 Note p3：雇主须确保递交续签时就业准证仍有效。任务 115 审核（review115g-1）时登记，用于游戏的就业准证续签窗口。

任务 275 补读薪资与家属两问。Q10（p2）：制造业和制造业相关服务（MRS）公司的 Category III 月薪是 RM7,000 至 9,999，SRC-527 p6 只写了其他公司的 RM5,000 至 9,999。制造业指持有 Manufacturing Licence 或 Manufacturing Exemption Confirmation Letter 的公司；MRS 指 MIDA 主管的指定服务行业里，已获批 Incentives、Status 或 Grants 的公司。Q20（p4）：2026-06-01 前签发的 Category III 准证适用旧政策，"does not allow to bring dependants"。

任务 262 补读雇佣期各问。Q11（p2）：雇佣期按雇主计算，"effective from 1 June 2026"。Q12（p2）：换雇主从新公司入职日、换类别从新准证签发日起算。Q13（p3）：上限是 5 年或 10 年，每次最多申请 60 个月。

内政部问答由 ESD 2026-01-15 的公告链接，页码为物理页（任务 262）。Q14（p4）：延长雇佣期 "subject to case-by-case evaluation based on national interest"。Q20（p4，任务 265）：雇主没有落实 replacement plan 的，"Future applications may be affected or rejected"；没有提到按期申报。replacement plan 就是接班计划：第 2 问（p1–2）的定义与上面 ESD 问答 Q4（p1）的 succession plan 相同。Q27（p5）：现有外籍人士 "will be subject to transitional regulations that will be announced"。Q28（p5）：政策不溯及既往。

- `policy-sources/2026-02-13-my-esd-revised-expatriate-salary-policy-faq.pdf` → <https://esd.imi.gov.my/portal/pdf/Revised_Expatriate_Salary_Policy_FAQ.pdf>
- `policy-sources/2026-01-16-my-moha-revised-ep-policy-faq.pdf` → <https://esd.imi.gov.my/portal/pdf/EN%20FAQ%20-%20NEW%20EXPATRIATE%20EMPLOYMENT%20POLICY%20%28EFFECTIVE%201%20JUNE%202026%29.pdf>

### SRC-851 马来西亚 · 移民局外籍服务司（ESD）《Expatriate Succession Plan》常见问题

共 6 页，表格式问答，页码为物理页（任务 262）。

- Q2（p1）：用来支持人力规划与本地人才培养，"not intended to serve as a determining factor in the approval of expatriate applications"。
- Q3、Q4（p1）：自 2027-01-01 起，雇用就业准证 Category II、III 外籍人士的公司须每年申报（"annual Expatriate Succession Plan declaration"）；其他公司不用。Q5（p2）：按公司编制，不用为每名外籍人士各交一份。
- Q6、Q7（p2）：经 Xpats Gateway 申报；2027 年全年可交，2028 年起须在每年第四季度交。
- Q9（p2）：没有按期申报或没有执行的，可能影响申请的评估（"an impact on the evaluation of the application"）。它与 Q2 并列，没有写影响到什么程度；没有落实的，内政部问答 Q20 写以后的申请可能被拒（SRC-540）。
- Q21（p6）：只适用于在 ESD 注册的公司；归 MDEC、MIDA、IRDA 的公司向各自机构查询。

- `policy-sources/2026-12-01-my-esd-succession-plan-faq.pdf` → <https://esd.imi.gov.my/portal/pdf/Succession%20Plan%20FAQ.pdf>

### SRC-852 马来西亚 · 移民局外籍服务司（ESD）停止被拒申请退费的公告

2026-11-23 公告（任务 262）。适用于经 ESD Online 递交的四类准证：Employment Pass、Dependant Pass、Long-Term Social Visit Pass、Professional Visit Pass。"refund requests for rejected applications submitted on or after 1 January 2027 will no longer be accepted, regardless of the original application submission date"，看的是退费请求的日期，不是申请日期；2027-01-01 前提出的退费请求照旧办理。重复付款、选错准证类型等情形仍可个案申请，附理由与证明文件，经邮件提交。

本站其他准证不在此列：公民配偶的长期社交访问准证由公民配偶陪同到移民局递交（SRC-509），DE Rantau 的处理费付给 MDEC、本来就不退（SRC-528），RP-T 经 TalentCorp 申请（SRC-525）。

- `policy-sources/2026-11-23-my-esd-rejected-application-refund.html` → <https://esd.imi.gov.my/portal/latest-news/announcement/rejected-application-refund-2027/>（28,774 字节）

### SRC-855 马来西亚 · MDEC 就业准证新政的公告与常见问题

常见问题第 1 版共 17 页，页码为物理页，与印刷页码相同（任务 275）。MDEC 是它主管公司的审批机构；其他公司看 ESD 的册子与问答（SRC-527、SRC-540）。

- **GBS 母语岗位的过渡**：公告与 Q49（p16）、Q50（p17）写，Global Business Services（GBS）行业、要求母语或接近母语水平的 Category III 岗位，"can continue to be assessed under the existing salary requirements until 1 June 2027"，须经 MDEC 评估核实。旧要求是 RM3,000 至 4,999（SRC-527 p6）。没有写含不含 2027-06-01 当天，也没有写看递交日还是审理日（PD-723）。Q29（p10）：公司要证明属 GBS 行业（如 GBS Malaysia、CCAM 的会员资格或 MDEC 认可的其他文件），并说明岗位为什么需要母语水平。
- **雇佣期上限**：Q36、Q37（p13）按类别计，跟着雇主，不跟着个人。Q42（p14）、Q47（pp15–16）：同一雇主、同一类别内换职位不重新起算，从原来的批准日接着算；移民局较晚的册子 p4 把职位也列为计算口径，两处写法不同（SRC-527，PD-700）。Q41（p14）、Q45（p15）：换类别从新类别准证签发日起算。Q44（p15）：换雇主从新准证批准日起算；ESD 写的是从新公司入职日起算（SRC-527 p5、SRC-540 Q12）。Q40（p14）：到了上限，一般不能再以同一类别续签。Q38（p13）只写新办法自 2026-06-01 起生效，没有写此前的时间算不算（PD-700）。
- **每次批准的期限**：Q39（p13）写仍按现行做法，Category I 最长 5 年、II 2 年、III 1 年。ESD 问答 Q13（p3）写每次最多可申请 60 个月。
- **家属**：Q8（p5）写旧政策下 "EP Category III holders under non-MD companies" 不能带家属，只说没有 Malaysia Digital（MD）资格的公司；ESD 问答 Q20（p4）没有分公司。
- Q1（p3）的 Category III 只写 RM5,000 至 9,999，没有提制造业与 MRS 的 RM7,000（SRC-540 Q10）。

- `policy-sources/2026-05-20-my-mdec-ep-policy-faq-v1.pdf` → <https://www.mdec.my/api/media/file/FAQ%20Booklet%20-%20Version%201.0%202026.pdf>（205,150 字节）
- `policy-sources/2026-05-20-my-mdec-ep-policy-faq-notice.html` → <https://www.mdec.my/expats-announcements/revised-expatriate-salary-and-employment-pass-policy-faq-and-briefing-deck>（公告，106,689 字节）

### SRC-528 马来西亚 · MDEC DE Rantau Nomad Pass FAQ（第 11 版、第 10 版）

第 11 版页眉"Version 11.0 (Nov 1, 2026)"：Section A Q1–Q8 p1–2、Q13 p3；Section B Q3 p4；Section D 收费 p14–15。第 10 版（2026-08-28）Section A Q3 p1 科技类门槛 USD24,000。

- `policy-sources/2026-11-01-my-mdec-derantau-faq-v11.pdf` → <https://mdec.my/api/media/file/DE-Rantau_Pass_FAQ_Version-11_%2029102026.pdf>
- `policy-sources/2026-08-28-my-mdec-derantau-faq-v10.pdf` → <https://www.mdec.my/api/media/file/DE-Rantau_Pass_FAQ_v10.pdf>

### SRC-550 希腊移民与庇护部第 1 号通函（2026 年）

共 27 页，页码为物理页，页脚印刷页码相同；每页页眉印 ΑΔΑ。Diavgeia 元数据：文号 72019/21.04.26，类型 ΕΓΚΥΚΛΙΟΣ，2026-04-21 签发。说明 1（p4）：现行第 100 条下各类投资均须为单一房产。说明 6（pp8–9）：以低于现行门槛投资、从未申请或旧卡失效未续的第三国公民，可按旧门槛申请首张许可，条件为 (α) 投资在新门槛适用前完成、(β) 金额符合完成时的规定、(γ) 价款按现行规定支付并附公证证明；旧卡失效者取不到公证证明时可改交买卖合同与付清价款的公证书。例 1 为 2017 年 €250,000 购房、从未申请。说明 7(β)（p12）：旧制取得及第 64(4) 条过渡期内完成的房产不受短租限制。附件（pp24–25）：第 1 行全国 €250,000，截至 2023-07-31（含当日）签最终合同并付清，不论房产数；第 2 行原高价区 €250,000，截至 2023-07-31（含当日）付 10% 订金并签署预合同、截至 2024-04-30（含当日）完成；第 3 行原高价区 €500,000 单处，截至 2024-08-31（含当日）完成；第 4 行其他地区 €250,000，截至 2024-08-31（含当日）完成，不论房产数；第 5–7 行为现行门槛，第 8–9 行（p25）为第 64(4) 条过渡（见 SRC-087、SRC-370）：原高价区锁定的原房与换购的新房各限一处，原其他地区可购买或换购多处。说明 1 明确指向现行第 100(2) 条的各档。移民部网站把通函列在"Εγκύκλιοι ΥΜΑ"目录并链到 Diavgeia；任务 143 按 ΑΔΑ 从 Diavgeia 下载原件。

- `policy-sources/2026-04-21-gr-migration-circular1-2026-golden.pdf` → <https://diavgeia.gov.gr/doc/%CE%A8%CE%A3%CE%99746%CE%9C%CE%94%CE%A8%CE%9F-%CE%94%CE%A7%CE%9C>

### SRC-665 希腊移民与庇护部部长文件 186958/1.4.2022（俄罗斯与白俄罗斯公民的申请暂停）

共 3 页，页码为物理页。Diavgeia 元数据：文号 186958，2022-04-01 签发，类型 Α.3。p1：标题与"Σχετ."，引用此前的部长决定 118257/28.2.2022、158343/18.3.2022（未在 Diavgeia 检索到）及欧盟委员会建议 C(2022) 2028；(α)、(β) 两点解除对第 16、20Β 条续期申请的审查与递交暂停，因暂停错过续期期限的可事后递交、免逾期罚款。p2：(γ) 解除第 17α–17δ 条新申请的暂停；(δ) "维持至另行通知"第 16、20Β 条新申请的递交与批准暂停，包括家属申请与第 16 条 Α、Γ 款的投资认证申请；例外为其他国籍投资者的俄、白籍家属，以及已递交续期或持有效许可的俄、白籍投资者的家属。SRC-550 说明 22（pp22–23）称这项暂停继续适用于 ν. 5038/2023 第 96 至 100Α 条（含家属及投资认证），并及于按第 12 条转换用途的申请。任务 159 登记。

- `policy-sources/2022-04-01-gr-migration-ru-by-suspension-186958.pdf` → <https://diavgeia.gov.gr/doc/%CE%A1%CE%A11%CE%9946%CE%9C%CE%94%CE%A8%CE%9F-%CE%93%CE%A3%CE%98>

### SRC-670 希腊移民与庇护部 2022-02-28 公告（俄罗斯公民投资居留暂停）

- `policy-sources/2022-02-28-gr-migration-russian-investor-suspension-checked-2026-12-21.html` → <https://migration.gov.gr/en/anastoli-ekdosis-i-ananeosis-adeion-diamonis-ependytikoy-skopoy-gia-polites-tis-rosikis-omospondias-mechri-neoteras/>，2026-12-21 刷新（任务 248，441,840 字节）：主题模板在页首多加了一个 "Skip to content"，公告正文未变。此前版本：`2022-02-28-gr-migration-russian-investor-suspension.html`（2026-12-01 抓取，sha256 `4739700581e55a75fa280dc7955ff259d85fbbeda7893136fadca0f24034eb40`）。

## SRC-555 育成就労制度施行期日

- 「制度概要・関係法令」页：法律 公布日 令和6年6月21日（法律第60号），施行日 除部分规定外 令和9年（2027 年）4 月 1 日；同页列出施行期日政令、関係政令（令和7年政令第341号）与法務省令。
- 施行期日政令 PDF（2 页，p1）：依令和6年法律第60号附則第1条，施行期日为令和9年4月1日。PDF 未印公布日。
- 修正后条文（別表第一の二 企業内転勤第1号・第2号、育成就労；附則第7条 原企業内転勤视为第1号、在留期间到原期满日；附則第8条 技能実習なお従前の例）见 SRC-441 快照。
- `policy-sources/2026-11-29-jp-isa-ikusei-law-page.html` → <https://www.moj.go.jp/isa/03_00163.html>
- `policy-sources/2026-11-29-jp-isa-ikusei-shikobi-seirei.pdf` → <https://www.moj.go.jp/isa/content/001447680.pdf>

## SRC-556 入管法施行規則 2027-04-01 施行版

- `別表第二`：企業内転勤 第1号 五年、三年、一年又は三月；第2号 一年を超えない範囲内で法務大臣が個々の外国人について指定する期間；育成就労 二年を超えない範囲内で法務大臣が個々の外国人について指定する期間；技能実習一项已删除（在留者按附則なお従前の例）。
- 修订列表：`356M50000010054_20270401_507M60000010045`，施行日 2027-04-01，令和七年法務省令第四十五号，公布 2025-09-30（UnEnforced）。
- `policy-sources/2027-04-01-jp-egov-nyukanho-sekokisoku-r7-45-incl-r8-52.xml` → <https://laws.e-gov.go.jp/api/2/law_data/356M50000010054_20270401_507M60000010045?response_format=xml&law_full_text_format=xml>
- `policy-sources/2026-12-11-jp-egov-nyukanho-sekokisoku-revisions.json` → <https://laws.e-gov.go.jp/api/2/law_revisions/356M50000010054>
- 2026-12-11（任务 216）：e-Gov 于 2026-12-02 重新生成同一 2027-04-01 版，并入令和8年法務省令第52号的「医療」代理人范围改动与附則第1–3条，附件少三份旧样式；別表第二 在留期間未变。新快照以文件名 `-incl-r8-52` 区分（1,234,270 字节）。修订列表（68,408 字节）新增第52号一条（公布、施行 2026-11-16，CurrentEnforced），2026-10-01 版改为 PreviousEnforced，其余只是 `updated` 时间戳。此前版本：`2027-04-01-jp-egov-nyukanho-sekokisoku-r7-45.xml`（sha256 `def546ef0a6a5b3dfac17a38b7315b3eec2534bfebdb4f8bb0a16d0419957039`）、`2026-11-29-jp-egov-nyukanho-sekokisoku-revisions.json`（sha256 `55118a658c19f91ea945c4ed56afac3018339285fd73eb50a23e41f218067ef4`）。
- 与 SRC-849 的关系（任务 262）：本版的施行日 2027-04-01 是令和7年法務省令第45号的。第22条第1項第4・5号、別表第三、別表第三の七里的收入、课税纳税与社会保险文件由第43号加入，自 2027-03-19 起施行，本版照样收录；两版的差别只在企業内転勤分为两号、特定技能第2号加日语能力资料、技能実習换成育成就労，永住、家族滞在和其他就劳资格的文件相同。引用这些文件时以 SRC-849 为准。

## SRC-849 入管法施行規則 2027-03-19 施行版（申请文件）

- 与 SRC-440 现行版逐条、逐表比对，只改了第22条第1項、別表第三、別表第三の七，另加附則。
- 附則（令和7年法務省令第43号）只有一句："この省令は、令和九年三月十九日から施行する。"没有过渡规定。第20条第2項、第21条第2項、第22条第1項要求的是申请时提交，没有写此前已递交、当天仍在审的申请要不要补交（PD-699）。
- 但書不变：入管局长认为省略一部或全部资料没有妨碍的，可以不交（第20条第2項、第21条第2項、第22条第1項；第6条の2第2項、第25条第1項同）。
- 各申请多出的文件（"收入"指年間の収入に関する文書，"税与社保"指課税及び納税に関する文書並びに社会保険の加入状況及び社会保険料の納付状況に関する文書）：

| 申请 | 条文 | 2027-03-19 前（SRC-440） | 2027-03-19 起 |
|---|---|---|---|
| 永住许可；出生等原因取得永住（第25条第1項引用） | 第22条第1項 | 素行、生计、身元保証書 | 加第4号收入、第5号税与社保。日本人、永住者等的配偶者或子只免第1・2号，难民等只免第2号，第4・5号都要交 |
| 家族滞在的认定证明书、变更、取得、更新 | 別表第三、別表第三の七 | 身份关系，扶养者的在留卡或护照，扶养者的职业与收入 | 本人加收入、税与社保；扶养者的收入改为年间收入，并加税与社保 |
| 就劳资格的更新 | 別表第三の七 | 年間の収入及び納税額に関する証明書；特定技能另有社保文件 | 收入，税与社保（多数资格新增的是社保） |
| 就劳资格的认定证明书、变更、取得 | 別表第三 | 没有本人的收入、纳税文件（技能実習第2・3号的变更除外） | 加收入、税与社保 |
| 日本人的配偶者等、永住者的配偶者等 | 两表 | 本人"又は"配偶者（或父母）的职业与收入 | 本人"及び"配偶者（或父、母）都要交，各加税与社保 |
| 定住者、留学、文化活動、非就劳的特定活動 | 两表 | 经费支付能力；更新时，定住者交收入与纳税额证明（没有收入的交扶养者的职业与收入），特定活動交收入与纳税额证明或经费证明 | 本人加收入、税与社保；由他人负担经费或有扶养者的，对方也交 |

- 外交、公用不加。高度専門職引用同表其他各行的文件，所以同样适用。
- 附則另收录令和7年法務省令第52号（2025-10-16 公布施行），只见于 2027-03-19 与 2027-04-01 两版。
- 入管厅家族滞在页（<https://www.moj.go.jp/isa/applications/status/dependent.html>）2026-12-22 仍是旧清单，只列扶养者的收入与纳税证明。永住的现行清单（SRC-450）已经按指引收取收入、纳税和社保证明，新条文把它们写进省令。
- `policy-sources/2027-03-19-jp-egov-nyukanho-sekokisoku-r7-43.xml` → <https://laws.e-gov.go.jp/api/2/law_data/356M50000010054_20270319_507M60000010043?response_format=xml&law_full_text_format=xml>

## SRC-850 令和7年法務省令第43号意见募集结果

- 按意见编号定位，p1 为第1–6号，p2 为第7–10号。意见没有使草案改动。
- 第2号（p1）：社会保险文件只指日本的社会保险，不含外国的。第4号（p1）：只适用于入管厅的手续（认定证明书、变更、更新），不涉及使领馆的手续。
- 第7号（p2）：要扶养者、经费负担者的文件，是为了判断扶养或负担能力。第8号（p2）：永住对免除素行、生计要件的配偶者和子女也要这些文件，用来判断是否符合日本国利益。
- 第9号（p2）：哪些情形可以省略看个案，省令里不举例。第10号（p2）：施行日定在 2027 年 3 月，是为了留出周知与准备时间。没有提到施行日前已递交的申请。
- 同一案件的[改正の概要](https://public-comment.e-gov.go.jp/pcm/download?seqNo=0000298337)与[新旧対照条文](https://public-comment.e-gov.go.jp/pcm/download?seqNo=0000298336)已在线核对，与 SRC-849 一致，没有归档。
- `policy-sources/2025-09-08-jp-egov-pcm-r7-43-annex.pdf` → <https://public-comment.e-gov.go.jp/pcm/download?seqNo=0000298339>（2 页，617,846 字节）。原件 2026-12-22 由用户在浏览器里下载（用 curl 下载时返回 403；同日每周核对的脚本能取到，逐字节相同），上面的编号与页码已对着原件核过。

## SRC-560 澳大利亚访客签证一律附 8503

- 正文 s 2：全文 2026-11-28 施行。Sch 1 items 1–3：600.611(3)(a)、(3)(b)、(4)，Tourist stream 一律附 8503；item 4：600.613 Business Visitor stream 必须附 8115、8201、8503；item 5：601.611（ETA）、651.611（eVisitor）加入 8503；item 6：Sch 13 Part 171 item 17101，适用于施行日或之后提出的签证申请。
- Explanatory Statement：修改前 Sponsored Family、Approved Destination Status、Frequent Traveller 三个 stream 已必须附 8503；Tourist stream 中按 cl 600.224 获批担保的申请人也已必须附（修改前 600.611(2)，见 SRC-200 卷 2，2026-11-12 版），其余 Tourist 申请人（600.611(3)(b)、(4)）与 Business Visitor（600.613(b)）由部长酌定，601、651 不能附；修改后 600 全部 stream、601、651 都必须附；不影响按 reg 2.05 豁免 8503 的权力（Attachment A、Attachment B item 5），持签者仍可在境内申请 protection visa；不溯及现持签证者（Attachment B item 6）。
- 限制范围：8503 使持签者在境内不能获批保护签证以外的实质签证（substantive visa）；s46(1A) 适用于自最近一次入境以来持有过附该条件签证的人，包括入境后在境内获批这类签证的人。过桥签证不是实质签证（SRC-069 s5(1)），不在限制之内。
- 豁免依据见 SRC-200 reg 2.05：(4) 获签后发生、本人无法控制并导致情况重大变化的 compelling and compassionate circumstances（此前曾被拒的须情况实质不同，请求须书面），适用于任何实质签证（含 820）；(4AA) 持签者确有意申请 General Skilled Migration 签证（reg 1.03 定义：175、176、189、190、475、476、485、487、489、491、885、886、887 类）或 186、187、188、191、482、494 类签证时，可另依此豁免 8503。2026-11-29 经 legislation.gov.au 版本接口核对：最新合订本为 Compilation No. 293（F2026C01242，2026-11-13），reg 2.05 全文与 reg 1.03 该定义与 SRC-200 快照（Compilation 292）一致；2026-11-28 起的现行版另含未合并的 F2026L01503、F2026L01607、F2026L01609，后两者的正文未改动 reg 2.05。配合 SRC-069 ss 41(2)(a)、(2A)、46(1A)。 reg 2.07AG(1)：8503 按 (4AA) 获豁免者（(2)：8534 按 (5A)）只能有效递交上述 GSM、186、187、188、191、482、494 类签证，因此 (4AA) 豁免不能用于 820、858、155。(4AB)：Safe Haven Enterprise visa 现持有人或曾持有的合法非公民、且符合 reg 2.06AAB(2) 的，另可获豁免；2.06AAB(1) 所列签证含 820、858、186、189、190 等，本模拟不覆盖这一情形。2.07AG、2.06AAB 的条文在 Compilation 292 与 293 之间也逐字一致。
- `policy-sources/2026-11-13-au-f2026l01503-visitor-8503.html` → <https://www.legislation.gov.au/F2026L01503/asmade/2026-11-13/text/original/epub/OEBPS/document_1/document_1.html>
- `policy-sources/2026-11-13-au-f2026l01503-visitor-8503-es.html` → <https://www.legislation.gov.au/F2026L01503/asmade/2026-11-13/es/original/epub/OEBPS/document_1/document_1.html>

### SRC-565 爱尔兰 · 司法部新闻稿：Temporary Protection Transition Scheme（2026-09-30）

HTML 页，按小节定位。这份新闻稿复述的是部门既有口径，不是该口径的生效日：SRC-590 的 2026-02-10 书面答复已称"existing policy"（review146-1）。正文 Minister Brophy 引语："Time on this permission will contribute towards naturalisation."；Notes for Editors 第一段：新许可按 Stamp 4 发放、两年可续，新许可下的居住计入入籍，"whereas time under Temporary Protection is not reckonable for this purpose"。属部门行政口径：同日 SRC-091 s16A(1) 现行文本没有把临时保护（IPA 2026 s237(8) 许可，见 SRC-408）列为不计入，s16A(1)(d)(iv) 只指 s236(1)(e) 的临时性 programme refugee；SRC-098 Head 9（p18）拟新增 (e) 项才写入法条。任务 146 登记。

- `policy-sources/2026-09-30-ie-doj-pr-tp-transition-scheme.html` → <https://www.gov.ie/en/department-of-justice-home-affairs-and-migration/press-releases/minister-colm-brophy-launches-new-immigration-permission-scheme-for-people-with-temporary-protection-status/>

### SRC-566 爱尔兰 · Temporary Protection Transition Scheme 专页、FAQ 与 Policy

专页（Last updated 2026-12-15）：申请期至 2027-03-30；"provided on a Stamp 4 basis"，"Time on the permission will count towards naturalisation"。FAQ p9 "How long will my permission last"：两年从批准信日起算，之后每次续两年；p15 一年居住按 2026-09-30 前计。Policy §3（p2）范围与 §4.1（p3）资格，§9.1（p13）批准发 Stamp 4 许可信，§9.3 两年可续；§11.1（p14）年满 16 岁须在批准信日期后 90 天内登记，§11.2（p14）未满 16 岁不须登记。任务 146 登记；资格本身未建模（见任务报告）。

- `policy-sources/2026-12-15-ie-govie-tpts-collection.html` → <https://www.gov.ie/en/department-of-justice-home-affairs-and-migration/collections/a-new-permission-en/>，2026-12-21 刷新（任务 248，343,011 字节）：文字未变（Last updated 14 → 15 December 2026），只改了两个文件链接：FAQ 文件位改链 104ab4e5 地址的 FAQ 更新版（与 `2026-12-14-ie-tpts-faqs.pdf` 逐字节相同，见下），"Policy" 文件位改链 b8182c63 地址的政策文件（19 页，与 c46b252f 原件文字相同，只是 PDF 元数据不同），即更正了 12-14 版把 FAQ 更新版挂在 "Policy" 位的错链。此前版本：`2026-12-14-ie-govie-tpts-collection.html`（Last updated 2026-12-14，sha256 `4e414eb8be9a7a0089047e09356f76ab55ceb897d5b36ed5ac6b9ac14744e7e6`），该版 2026-12-15 刷新（343,005 字节）：资格一条改为 "employment or self-employment for six months immediately prior to the opening date for this Scheme i.e. 30 September 2026, with a minimum yearly salary of €29,432;"（向 Policy §4.1(i)（p3）的写法看齐，现网句末另有一个多余的右引号）；删去政策目标一段，换成 SUSI 与免学费资格的说明。上面所引专页三句原文未变。"Temporary Protection Transition Scheme Policy" 文件位改链到 f5849341 地址的 FAQ 更新版，FAQ 文件位仍链 299fddc3 原地址。更早版本：`2026-11-04-ie-govie-tpts-collection.html`（Last updated 2026-11-04，sha256 `38bbffc56b9e16cf3542fa758e44f17edc86fe897510dd551247e1de74e12823`）。
- `policy-sources/2026-09-30-ie-tpts-faqs.pdf` → <https://assets.gov.ie/static/documents/299fddc3/Temporary_Protection_Transition_Scheme_FAQs.pdf>
- `policy-sources/2026-10-02-ie-tpts-policy.pdf` → <https://assets.gov.ie/static/documents/c46b252f/Temporary_Protection_Transition_Scheme_Policy.pdf>。专页 2026-12-14 版不再链出政策原件，2026-12-15 版起 "Policy" 文件位改链 b8182c63 地址的同文政策文件；c46b252f 原地址仍返回这份文件，照旧受检。
- `policy-sources/2026-12-14-ie-tpts-faqs.pdf` → <https://assets.gov.ie/static/documents/104ab4e5/20261214_Temporary_Protection_Transition_Scheme_FAQs.pdf>：专页 2026-12-15 版起 FAQ 文件位链到这份文件（17 页，PDF 修改日 2026-12-14，239,442 字节，2026-12-15 抓取）。2026-12-21 起改按这个地址受检（任务 248，任务 247 分拣核对该地址返回的文件与本快照逐字节相同，不需另存）；此前按 <https://assets.gov.ie/static/documents/f5849341/Temporary_Protection_Transition_Scheme_Policy.pdf> 受检，那是 12-14 版专页 "Policy" 文件位所链的同一份 FAQ 更新版，文件名写 Policy，内容不是政策文件。与 `2026-09-30-ie-tpts-faqs.pdf` 相比只有 p14 一处措辞：答复 "Employment must be continuous for the 6 months prior to making an application." 改为 "Employment must be continuous for the 6 months immediately prior to immediately prior to the opening date for this Scheme i.e. 30 September 2026."（原文重复 "immediately prior to"）；所引 p9、p15 未变。政策原件仍在 c46b252f 原地址（上一行）。

### SRC-567 爱尔兰 · COVID-19 许可自动延期公告

各次窗口（"due to expire between …"）：第 1 次 2020-03-20 公布，2020-03-20 至 05-20 到期的延两个月；第 2 次 2020-05-13，05-20 至 07-20；第 3 次 2020-07-16，07-20 至 08-20 延一个月；第 4 次 2020-08-18，08-20 至 09-20 到期的延一个月，原条件不变，包含前三次通知已延期的许可；第 5 次 2020-09-18，09-20 至 2021-01-20，延至 2021-01-20；第 6 次 2020-12-22，2021-01-21 至 04-20；第 7 次 2021-03-26，04-21 至 09-20；第 8 次 2021-09-14，09-21 至 2022-01-15；第 9 次 2021-12-17，2022-01-15 至 05-31，延至 2022-05-31，"includes permissions that have already been extended by the previous eight"。各次均写明续期"on the same basis as your existing permission"。ISD FAQ（2021-09-14 公告后）p2 第 7 问：2020 年 3 月在境内合法的人许可延至 2022-01-15。ISD COVID-19 FAQ 2021 年 12 月版（PDF 31 页，2021-12-06 生成，物理页）：p7 Q9 提到"Supplementary Notices of 13th May 16th, July and Aug 18"，Q10 提到"the recent notice of 18th August"，证实第 4 次公告于 2020-08-18 发布；pp29–30 Q114 明确 2020-08-20 至 09-20 到期的许可从各自到期日起延长一个月，示例为 09-15 到期延至 10-15；p27 Q103："The one and two month periods of automatic renewal of permission at this time will count as reckonable residence for citizenship purposes only in circumstances where the person in question already held a nature of permission that counted as reckonable residence."。该 PDF 的官方地址现返回 404（命令行与 WebFetch 均如此），快照字节取自 Internet Archive 对该官方地址的原样（`id_`）存档，未经改动；协调员已接受这份存档（review146-2），状态列标为 dynamic，每周核对不联网比较，只做本地 SHA-256 检查。司法部 2022-05-27 声明：九次延期使 2020 年 3 月持有效许可的人可合法居留至 2022-05-31。任务 146 登记，review146-1 补登 12 月版 FAQ 与声明。

- `policy-sources/2020-03-20-ie-doj-pr-covid-extension-1.html` → <https://www.gov.ie/en/department-of-justice-home-affairs-and-migration/press-releases/minister-flanagan-announces-temporary-extension-of-immigration-permissions/>
- `policy-sources/2020-05-13-ie-doj-pr-covid-extension-2.html` → <https://www.gov.ie/en/department-of-justice-home-affairs-and-migration/press-releases/minister-flanagan-announces-further-temporary-extension-of-immigration-permissions/>
- `policy-sources/2020-07-16-ie-doj-pr-covid-extension-3.html` → <https://www.gov.ie/en/department-of-justice-home-affairs-and-migration/press-releases/minister-mcentee-announces-further-temporary-extension-of-immigration-permissions/>
- `policy-sources/2020-08-18-ie-inis-covid-extension-4.html` → [INIS 通知存档副本](https://web.archive.org/web/20210923000821id_/http://www.inis.gov.ie/en/INIS/Pages/updates-announcements-2020)。原 INIS「Updates and Announcements 2020」页已下线。2021-09-23 的 Internet Archive 原始字节（`id_`）副本收录「Current Valid Immigration Permissions extended for one month and Temporary Closure of Registration Offices — 18 August 2020」。
- `policy-sources/2020-09-18-ie-doj-pr-covid-extension-5.html` → <https://www.gov.ie/en/department-of-justice-home-affairs-and-migration/press-releases/minister-announces-further-temporary-extension-of-immigration-permissions/>
- `policy-sources/2020-12-22-ie-doj-pr-covid-extension-6.html` → <https://www.gov.ie/en/department-of-justice-home-affairs-and-migration/press-releases/minister-mcentee-announces-further-temporary-extension-of-immigration-permissions-3/>
- `policy-sources/2021-03-26-ie-doj-pr-covid-extension-7.html` → <https://www.gov.ie/en/department-of-justice-home-affairs-and-migration/press-releases/minister-mcentee-announces-further-temporary-extension-of-immigration-permissions-2/>
- `policy-sources/2021-09-14-ie-doj-pr-covid-extension-8.html` → <https://www.gov.ie/en/department-of-justice-home-affairs-and-migration/press-releases/ministers-humphreys-and-browne-announce-final-temporary-extension-of-immigration-permissions/>
- `policy-sources/2021-12-17-ie-doj-pr-covid-extension-9.html` → <https://www.gov.ie/en/department-of-justice-home-affairs-and-migration/press-releases/minister-mcentee-announces-further-temporary-extension-of-immigration-permissions-17-december-2021/>
- `policy-sources/2021-09-14-ie-isd-covid-extension-faq.pdf` → <https://www.irishimmigration.ie/wp-content/uploads/2021/09/FAQs-Extension-of-Permissions-Sep-2021.pdf>
- `policy-sources/2021-12-06-ie-isd-covid-faq-dec-2021.pdf` → <https://www.irishimmigration.ie/wp-content/uploads/2021/12/Impact-of-COVID-19-on-Immigration-and-International-Protection-FAQs-Dec-21.pdf>
- 2021 年 12 月版 FAQ 的官方地址已失效。[Internet Archive 存档副本](https://web.archive.org/web/20241107083812id_/https://www.irishimmigration.ie/wp-content/uploads/2021/12/Impact-of-COVID-19-on-Immigration-and-International-Protection-FAQs-Dec-21.pdf) 与上列快照 SHA-256 一致。物理页 Q9–10（p7）、Q103（p27）、Q114（pp29–30）。
- `policy-sources/2022-05-27-ie-doj-statement-post-31-may-2022.html` → <https://www.gov.ie/en/department-of-justice-home-affairs-and-migration/press-releases/statement-from-the-minister-for-justice-on-the-arrangements-for-the-renewal-and-registration-of-immigration-permissions-post-31-may-2022/>

### SRC-568 爱尔兰 · Dáil 书面答复：COVID 延期期间是否计入

按日期与 PQ 编号定位（Official Report Vol. 1004 No. 7；Vol. 1011 No. 3；Vol. 1019 No. 3）。oireachtas.ie 网页对命令行返回人机验证，改从官方开放数据 API（api.oireachtas.ie 的 questions 接口给出 debateSection XML 地址）取 data.oireachtas.ie 的 XML。PQ 688：延期"will count as reckonable residence for citizenship purposes in circumstances where the person already held a permission that counted as reckonable residence"。PQ 488：2020-03-20 持有效且可计入入籍的许可、依靠八次延期、"there are no reasons why that permission should not be renewed"，则 2020-03-20 至 2022-01-15 的延期期间计入。PQ 455：九次延期至 2022-05-31，延期期间计入 long term residence（只涉 LTR，不作为入籍依据）。任务 146 登记。

- `policy-sources/2021-03-03-ie-pq-688-covid-extension-reckonable.xml` → <https://data.oireachtas.ie/akn/ie/debateRecord/dail/2021-03-03/writtens/mul@/dbsect_601.xml>
- `policy-sources/2021-09-21-ie-pq-488-covid-extension-naturalisation.xml` → <https://data.oireachtas.ie/akn/ie/debateRecord/dail/2021-09-21/writtens/mul@/dbsect_423.xml>
- `policy-sources/2022-03-08-ie-pq-455-covid-extension-ltr.xml` → <https://data.oireachtas.ie/akn/ie/debateRecord/dail/2022-03-08/writtens/mul@/dbsect_422.xml>

### SRC-569 爱尔兰 · ISD Form 8（CTZ3）v7.2

PDF 31 页，页码为物理页。p5 关于许可的说明："Dependent children, who entered the State with their parent(s) as part of a family unit may be covered by their parent’s permission … while attending secondary school and may continue to be covered up to age 23 where they have been continuously dependent on their parents and progressed from secondary school in the State directly into third level education." 与 SRC-095 Guide 的 "Reckonable Residence for Young Adults" 及 "Permissions that do not count" 中的 Stamp 2 例外（"may be considered at the Minister’s discretion"）一致。任务 146 登记。

- `policy-sources/2023-10-16-ie-isd-form8-ctz3.pdf` → <https://www.irishimmigration.ie/wp-content/uploads/2023/10/FORM8-CTZ3-Version-7.2-Oct2023.pdf>

### SRC-590 爱尔兰 · Dáil 书面答复：临时保护期间是否计入入籍

按日期与 PQ 编号定位。PQ 782（2026-02-10）：临时保护受益人持临时许可；"It is existing policy that temporary immigration permissions do not count towards reckonable residence for the purposes of naturalisation in Ireland. … To provide legislative clarity for the existing policy position … intend to amend the Irish Nationality and Citizenship Act 1956 to explicitly exclude Temporary Protection"。PQ 385（2026-10-01）：现行口径是临时许可与其他临时性计划、包括临时保护期间都不计入入籍，"The legislation will be clarified to reflect this position."。两份都说明这是部门政策、法条待修改（对照 SRC-091 s16A(1) 与 SRC-098 Head 9 p18–20，见 PD-460）。oireachtas.ie 网页对命令行返回人机验证，从官方开放数据 API（api.oireachtas.ie）给出的 debateSection XML 地址取得。任务 146 review146-1 登记。

- `policy-sources/2026-02-10-ie-pq-782-temporary-protection-citizenship.xml` → <https://data.oireachtas.ie/akn/ie/debateRecord/dail/2026-02-10/writtens/mul@/dbsect_557.xml>
- `policy-sources/2026-12-12-ie-pq-385-temporary-protection-reckonable.xml` → <https://data.oireachtas.ie/akn/ie/debateRecord/dail/2026-10-01/writtens/mul@/dbsect_322.xml>，2026-12-13 刷新（6,341 字节）：Oireachtas 重发 XML，FRBRdate 改为 2026-12-12、段落 eId 顺延，书面问答文字未变。此前版本：`2026-10-01-ie-pq-385-temporary-protection-reckonable.xml`。

### SRC-826 爱尔兰 · 入籍法案（2026 年第 122 号）

2026-12-22 逐条读法案正文、说明备忘录与影响分析。页码为 PDF 物理页序：法案正文与备忘录等于印刷页码加 2，影响分析与印刷页码相同。改的都是 1956 年法（SRC-091）。

- **s2**（pp5–6）：s2(1) 加 displaced persons、temporary protection、Regulations of 2015 等定义。
- **s3**（pp6–7）：s6B(4) 加 (e)–(g)，与 s9 给 s16A(1) 加的三项相同，用于按父母居住决定的出生国籍（s6A）；没有写已出生子女的例外。
- **s4(a)**（p7）：s15(1) 加 (ba) "has a satisfactory immigration history"，没有定义；(c) 改为 "two years’ continuous residence"，此前 "ten years" 内累计 "six years"；加 (ca) 有足够资源，"is not, and is unlikely to become, an unreasonable burden on the social assistance system of the State"；(cb) "does not owe a debt to any Minister of the Government or have any fines … outstanding"；(cc) "adequate proficiency in the Irish language or the English language"；(cd) 对国家、国家机构、民主价值和公民权利义务的了解达到 "the prescribed standard"。
- **s4(b)**（pp8–9）：s15(1C) 判断 (ca) 时部长 "may … have regard to" 三点：是否达到规定的最低收入；现在是否领取规定的福利或住房支持；递交前 2 年内是否领过，以及合计是否不超过 6 个月。s15(1D) 部长可按个案和规定的情形豁免 (ca)–(cd) 任何一项。s15(1E)–(1G) 写条例的范围、须征询的部长，并准许分类规定和豁免。
- **s5**（pp9–10）：s15A(1) 加 (ba) 移民记录；(c) 两处 "3 years" 改 "5 years"；(e) 改 "two years"；(f) 改为此前 5 年内累计 3 年；加 (fa) 语言、(fb) 公民知识；s15A(2A) 部长可豁免 (fa)、(fb)。没有给配偶加资源、欠款条件。s15A(2) 的豁免条文没有改，仍指 (c)、(e)、(f)、(g)。
- **s6、s7**（pp10–11）：新 s15AA、s15AB，语言与公民知识的标准、衡量办法和证明方式由部长规定；s15AA(3)(b) 可以为以爱尔兰手语或其他手语为主要语言的人另作规定。
- **s8**（p11）：s15C(1) 改为 s15 用两年连续居住、s15B 仍用一年，s15C(2)（配偶）改为两年。s15C(3) 的 70 天和例外情况另加 30 天没有改，所以是两年合计。
- **s9**（p12）：s16A(1) 加 (e) 临时保护期间：依欧盟理事会决定获准入境居留的，以及 2015 年法 s60(6)、2026 年法 s237(8) 许可有效期间；(f) S.I. 548/2015 下的三种期间：申请被拒且没有复核或复核维持原决定、复核期间而原决定被维持、部长按 reg. 27(1) 认定欺诈或滥用权利；(g) 部长规定的临时或有限期许可。没有改 s16A(3)，所以没有给已递交的申请写例外。
- **s10**（p13）：撤销入籍证书的理由加威胁国家安全或国家其他重大利益；s19(1P) 删去征询委员会主席。
- **s11(3)**（p13）：s4 除 (a)(i)–(ii)、s5 除 (a)(i)–(iv)，以及 s6、s7，由部长令定施行日，可以分批。说明备忘录 Section 11（pp6–7）："The remaining provisions of the Act will come into operation upon enactment." 即移民记录、居住与婚姻年限、缺席、不计入的期间一经颁布就生效；资源、欠款与罚款、语言、公民知识等部长令。
- 法案没有改 s15(2)、s15B、s16，也没有过渡条款。General Scheme（SRC-098）里的附表 1 罪行、决定前持续满足条件（Head 5 的 s15(1)(j)）、良好品格不得豁免（Head 8）、s16A(3) 对已递交申请的例外（Head 9 subhead 2）、事后发现无权行使自由流动权的期间（Head 9 的 (j)）都没有写进法案。
- 影响分析 p13：法案只写爱尔兰语和英语，爱尔兰手语与英国手语留给条例；p14：过渡安排在实施阶段再征询意见。
- 进度：[法案页](https://www.oireachtas.ie/en/bills/bill/2026/122/)（最后更新 2026-12-16）与开放数据接口在 2026-12-22 仍写 First Stage，以议事记录和表决记录（SRC-827）为准，12-16 已通过二读，其后是委员会阶段。2026-12-29（任务 292）再查接口：两院与委员会 12-18 之后没有会议记录，阶段没有变。
- 法案页 <https://www.oireachtas.ie/en/bills/bill/2026/122/> 列出当前阶段，供人查阅；进度已由「法规版本核对」的接口行每周跟踪，不另存快照。2026-12-15 二读时，议员 Matt Carthy 说委员会已为本法案的 Committee Stage 留出 1 月的两次会议（"we have cleared the two meetings in January for Committee Stage of this Bill"，SRC-827，2026-12-15）。居住年限的改动颁布即生效（s11(3)），所以 1 月起要留意。

- `policy-sources/2026-12-14-ie-bill-122.pdf` → <https://data.oireachtas.ie/ie/oireachtas/bill/2026/122/eng/initiated/b12226d.pdf>（482,263 字节）
- `policy-sources/2026-12-14-ie-bill-122-memo.pdf` → <https://data.oireachtas.ie/ie/oireachtas/bill/2026/122/eng/memo/b12226d-memo.pdf>（256,163 字节）
- `policy-sources/2026-12-14-ie-bill-122-ria.pdf` → <https://assets.gov.ie/static/documents/5123558d/Irish_Nationality_and_Citizenship_Amendment_Bill_2026_-_Regulatory_Impact_Analysis.pdf>（393,932 字节）

### SRC-827 爱尔兰 · 入籍法案二读记录

按日期与发言人定位；Oireachtas 重发 XML 时段落 eId 会顺延。

- 2026-12-16，部长 Jim O’Callaghan 答辩："When the legislation commences, the applications of anyone who has applied will be considered under the old system and the five-year rule will apply." 同一段先说会再考虑过渡安排（"will reflect on that"）。这是口头说明，法案里没有对应条文，不能当规则（PD-490）。
- 2026-12-16，表决："That the Bill be now read a Second Time"，Tá 125、Níl 26、Staon 0。[表决记录](https://data.oireachtas.ie/ie/oireachtas/division/house/dail/34/2026-12-16/vote_286)。
- 2026-12-15，部长介绍 s15(1)(cb)："covers activities such as being tax compliant, repaying any social welfare overpayments in a timely manner, or meeting other State obligations"。
- 2026-12-15，国务部长 Colm Brophy 介绍 s15(1)(ba)：法院早已允许在良好品格里考虑移民记录，这次写成明文条件，仍按个案判断；没有给出衡量标准（PD-495）。

- `policy-sources/2026-12-16-ie-dail-ina-bill-second-stage.xml` → <https://data.oireachtas.ie/akn/ie/debateRecord/dail/2026-12-16/debate/mul@/main.xml>（718,178 字节）
- `policy-sources/2026-12-15-ie-dail-ina-bill-second-stage.xml` → <https://data.oireachtas.ie/akn/ie/debateRecord/dail/2026-12-15/debate/mul@/main.xml>（794,918 字节）

### SRC-828 爱尔兰 · Working Family Payment 每周收入限额

用于 C 类担保人带子女的净收入门槛。SRC-387 June 2026 §10.13（p20）把门槛与这项限额挂钩，附录 D（p32）注明每年更新。

| 子女数 | 2026 年每周 | × 52 | 2027 年每周 | × 52 |
|---|---:|---:|---:|---:|
| 1 | 765 | 39,780 | 795 | 41,340 |
| 2 | 866 | 45,032 | 896 | 46,592 |
| 3 | 967 | 50,284 | 997 | 51,844 |
| 4 | 1,058 | 55,016 | 1,088 | 56,576 |
| 5 | 1,184 | 61,568 | 1,214 | 63,128 |
| 6 | 1,300 | 67,600 | 1,330 | 69,160 |
| 7 | 1,436 | 74,672 | 1,466 | 76,232 |
| 8 及以上 | 1,532 | 79,664 | 1,562 | 81,224 |

- 2026 年：2025 年第 19 号法 s9 换新 s228，2026-01-01 施行。乘 52 与 SRC-386 Table 1、SRC-387 附录 D 的 2026 年表逐档相同。
- 2027 年：Social Welfare Bill 2026 s10（pp9–10，PDF 物理页序）换新 s228，"This section comes into operation on 1 January 2027"。[法案页](https://www.oireachtas.ie/en/bills/bill/2026/105/)显示 2026-12-16 完成参议院最后阶段，2026-12-22 还没签署；参议院没有修改，开放数据接口也没有列更晚的文本。Budget 2027 页的 Working Family Payment Thresholds 表（2027 Weekly Income Limit）与它相同，只写年份没写日期。
- 乘 52 的 2027 年数是推算，不是 ISD 公布的数额。irishimmigration.ie 拒绝自动访问，ISD 有没有更新 2027 年表没有看到（PD-331）。
- 2027 年的限额以法案 s10 为准，Budget 2027 页只作印证。

- `policy-sources/2026-11-25-ie-social-welfare-bill-105a.pdf` → <https://data.oireachtas.ie/ie/oireachtas/bill/2026/105/eng/ver_a/b105a26d.pdf>（521,299 字节；物理页序等于印刷页码加 2）
- `policy-sources/2026-10-09-ie-dsp-budget-2027.html` → <https://www.gov.ie/en/department-of-social-protection/publications/budget-2027/>（2026-10-02 发布，10-09 更新，434,721 字节；由用户在浏览器里下载，用 curl 下载时返回 403，每周核对的脚本能取到）
- `policy-sources/2025-12-23-ie-act-19-2025.html` → <https://www.irishstatutebook.ie/eli/2025/act/19/enacted/en/print>（212,066 字节）

### SRC-829 爱尔兰 · 就业许可最低报酬 2027 年的调整

PQ 318 [89822/26]，国务部长 Alan Dillon 2026-12-15 答："Increases to MAR thresholds due for 2027 will not be implemented in January 2027." 部里还在完成审查，结果与实施日没有公布；上调会 "with sufficient lead-in time"。路线图（SRC-404）Figure 6（p38）把下一次调整写在 Jan 2027 一栏，多数数额为 TBD。所以现行数额（SRC-393 S.I. 643/2025 Schedule 8）确认用到 2027-01-31，之后待确认（PD-328）。

- `policy-sources/2026-12-15-ie-pq-318-mar-2027.xml` → <https://data.oireachtas.ie/akn/ie/debateRecord/dail/2026-12-15/writtens/mul@/dbsect_296.xml>（8,958 字节）

### SRC-630 永住者の在留資格の取消しに関するガイドライン

PDF 11 页，页码为物理页（p1 目录，正文 p2 起，页脚印刷页码 = 物理页 − 1）。HTML 页与 PDF 同文。

- 第1の1（p2）：改正法把入管法上の義務违反、故意に公租公課の支払をしないこと、特定刑罚法令违反的拘禁刑追加为永住者的取消事由（第22条の4第1項第8・9号）；该当时除不宜继续在留外，由法务大臣依职权变更为永住者以外的在留资格（第22条の6）。
- 第2の1（p3–p5）：8号前段的"義務"指入管法上由第9章罚则担保、且不属于退去强制事由的义务（在留卡有效期更新与再交付申请、在留卡与护照的携带与提示，在留卡伪变造等与藏匿不法入国者的未遂）；有正当理由时不在此限，过失也该当；因失念或不注意的一次不履行不设想据此取消。
- 第2の2（p5–p7）：公租为租税全般，公課为公的医療保険、公的年金保険料等；手续费、罚金、反则金不含；"故意"指明知有支付义务而敢不支付，以支付意思明显缺失为准，综合收入资产、滞纳次数额度期间、经过等判断；病气、灾害、失业等不得已事情无归责性时不该当。注2（p6）：取得永住后至施行前故意不缴、于施行后判明的，也该当8号，但不只凭施行前某一时点的情况取消。该当事例（p6）ア–カ，不该当事例（p6–p7）ア 病气灾害失业等、イ 表示支付意思并受分納或猶予、ウ 受准生活保护措施、エ 工资已扣缴而雇主未缴；(4)（p7）不设统一的滞纳额基准。
- 第2の3（p7）：9号所列罪名均为故意犯，"拘禁刑に処せられた"不问刑期长短，含缓刑；注3 列出刑法章节与特别法条文；注6（p11）拘禁刑含令和4年刑法改正前的懲役、禁錮。
- 第4の1（p9–p10）：职权变更多数情况下变更为「定住者」；变更后满足要件可再次取得永住。第4の2（p10–p11）：各事由取消相当的事例；9号：永住许可后（含施行前）已有拘禁刑前科、再因9号罪名被判拘禁刑的取消；初犯即使缓刑也设想职权变更。第4の3（p11）：家族关系、人道上的考虑可改为职权变更。
- 全文没有写明：施行前已判处的拘禁刑是否该当9号（只在第4の2(3)作为取消与变更判断中的前科考虑）、施行前的8号前段义务违反如何处理、职权变更后的在留期间。

- `policy-sources/2026-11-29-jp-isa-pr-revocation-guideline.pdf` → <https://www.moj.go.jp/isa/content/001416944.pdf>
- `policy-sources/2026-11-29-jp-isa-pr-revocation-guideline.html` → <https://www.moj.go.jp/isa/11_00118.html>

### SRC-631 永住許可制度の適正化Q＆A

HTML 页，按问题号定位（页内锚点 `#q01`–`#q17`）。Q1：特別永住者不是本次改正的对象。外国人帰化取得日本国籍后，脱离入管法的在留管理。Q7：第22条第2項写明"この法律に規定する義務の遵守、公租公課の支払等"只是把指南中"公的義務を適正に履行していること"写入法律，不新增也不加严永住许可要件。Q8–Q11：8号、9号的范围（过失交通事故、道路交通法违反、罚金刑不在9号之内）。Q12：职权变更多为「定住者」。Q13：变更后满足要件可再次申请永住。Q14：仅以配偶身份持「永住者の配偶者等」的配偶须改为「定住者」等。持永住资格的配偶，以及持永住或「永住者の配偶者等」资格的子女，原资格不受影响。Q17：附則第25条对8号的配慮。

- `policy-sources/2026-11-29-jp-isa-pr-reform-qa.html` → <https://www.moj.go.jp/isa/immigration/faq/kanri_qa_00003.html>

### SRC-650 美国 · INA § 212(e) 两年本国居住要求

- `policy-sources/2026-11-19-us-ecfr-22cfr40.202.xml` → <https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-22.xml?section=40.202>
- `policy-sources/2026-11-19-us-ecfr-22cfr41.63.xml` → <https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-22.xml?section=41.63>
- `policy-sources/2026-11-29-us-9fam302.13.html` → <https://fam.state.gov/FAM/09FAM/09FAM030213.html>
- 法条本身：8 U.S.C. § 1182(e)（SRC-311 快照 `policy-sources/2026-11-23-us-usc-8usc1182.html`）。以 J 身份入境或入境后取得 J 身份、且属于三类之一者——(i) 项目由美国政府机构或本国（国籍国或最后居住国）政府直接或间接全部或部分资助，(ii) 入境或取得 J 身份时为技能清单所列国家的国民或居民，(iii) 为接受研究生医学教育或培训而来——在离开美国后于国籍国或最后居住国累计居住并实际在场满两年之前，不得申请移民签证、永久居留或 H、L 非移民签证。豁免：有关联邦机构请求（第 (iii) 类也可由州卫生部门请求，两类机构为第 (iii) 类申请人请求的豁免均受 § 1184(l) 约束）、美国公民或永久居民配偶／子女的特殊困难、本人回国会受迫害；国籍国或最后居住国政府出具"无异议声明"也可豁免，但第 (iii) 类除外。
- 22 CFR 40.202：受约束者"is not eligible to apply for or receive an immigrant visa or a nonimmigrant visa under INA 101(a)(15) (H), (K), or (L)"，即使请愿已获批，除非 (a) 在 J 身份终止后于国籍国或最后居住国累计居住并在场满 2 年，或 (b) 国土安全部长已豁免。22 CFR 41.63(a) 复述法条三类与豁免途径。
- 9 FAM 302.13-2(A) a：受约束的 J-1 不能取得移民签证、永久居留、H／L／K 签证，也不能办理多数非移民身份转换（INA 248）。302.13-2(B)(1) a(2)：受约束的三类"(and their accompanying dependents in J-2 status)"；c：国籍国与入境或取得 J 身份时的最后合法永久居住国不同时，以后者为准；因政府资助或技能清单受约束时，须在资助或列名的国家履行；d：可累计、不必连续。302.13-2(B)(2)：受约束 J-1 的配偶或子女持 J-2 的同受约束。302.13-2(D)(1)–(5)：无异议声明（研究生医学培训者不适用）、特殊困难与受迫害（向国土安全部递交 I-612）、联邦机构请求、州卫生部门请求（Conrad 30）。
- 同为现行官方文件、已在其他 SRC 存档的定位：8 CFR 212.7(c)(1)–(4)（三类受约束者；(c)(4) J-2 配偶子女同受约束）、(c)(9)(iv)（州卫生部门请求的豁免须完成规定服务；未完成前不得申请永久居民身份或移民签证），见 SRC-311 快照 `policy-sources/2026-11-19-us-ecfr-8cfr-part212.xml`；8 CFR 245.1(c)(2)（受约束且未满足、未获豁免者不得按 INA 245 调整身份；州卫生部门请求的豁免未满足 § 214(l) 条件的同样不得调整；IMMACT 1990 第 133 条的申请人除外），见 SRC-309 快照 `policy-sources/2026-11-19-us-ecfr-8cfr-part245.xml`；7 USCIS-PM L.2 与 8 CFR 209.2(b)（难民、庇护者按 INA 209 调整不受这项要求限制，无须满足或豁免），见 SRC-314；12 USCIS-PM I.3 脚注 49（INA 329 军人入籍不需豁免）。
- `policy-sources/2026-12-22-us-state-exchange-waiver.html` → <https://travel.state.gov/content/travel/en/us-visas/study/exchange/waiver-of-the-exchange-visitor.html>（97,068 字节），2026-12-22 由用户在浏览器里存回（任务 267）。这一页是概述：部分 J-1 及其 J-2 配偶、子女须先回国，可用 DS-3035 申请豁免，特殊困难与受迫害两类另向 USCIS 递交 I-612，技能清单链接的是 2024 年版（SRC-651）。都与上列 FAM、法规一致，具体条件仍以 FAM 与法规为准；豁免 FAQ 见 SRC-659。

### SRC-655 德国 · 萨克森-安哈尔特入籍时书面承认以色列生存权

页码均为物理页（与印刷页码一致）。

- `policy-sources/2024-01-16-de-lt-st-drs-8-3609.pdf` → <https://www.landtag.sachsen-anhalt.de/fileadmin/files/drs/wp8/drs/d3609aan.pdf>
- `policy-sources/2024-01-26-de-lt-st-stenber-8-58.pdf` → <https://www.landtag.sachsen-anhalt.de/fileadmin/files/plenum/wp8/058stzg.pdf>
- Drs. 8/3609 p1：动议要求内政与体育部替换其"mit Bezug auf seinen Erlass vom 27. August 2021 mit dem Aktenzeichen 34.31-11007-1 herausgegebenen Hinweis vom 29. November 2023"中建议的个人入籍声明文本，该 Hinweis 发给县市国籍机关；p1–p2 理由称它是"behördeninterne Weisung"，声明在交付入籍证书前签署并归入入籍档案，只涉及德国对以色列的责任，谴责反犹及否认以色列生存权的行为。Drs. 是反对党动议，对 Hinweis 的描述不是州政府的原文。
- Stenografischer Bericht 8/58 p2 目录：TOP 7 动议 Drs. 8/3609，州内政与体育部长 Zieschang 发言见 p33。p28 动议提出人：Hinweis 以 2023-11-29 函附于 2021 年 8 月的入籍 Erlass，"enthält die Empfehlung an die kommunalen Behörden"，请申请人签署承认以色列生存权的声明。p33–p34 部长：支持联邦国籍法新明确的历史责任声明（即 StAG § 10 Abs. 1 Satz 1 Nr. 1a），"Diese Klarstellung haben wir in Sachsen-Anhalt bereits im November letzten Jahres vorgenommen"，即州的做法是对同一内容的提前明确，不是另立法律要件。
- 州政府站点、州官方法规库与州议会文件库未找到可直接下载的 Hinweis 原文。州驻联邦代表处的官方说明明确区分签字要求与建议使用的措辞，并说明拒签会导致不交付证书，见 SRC-657 p22。
- 联邦层面：SRC-101 StAG § 10 Abs. 1 Satz 1 Nr. 1a（2024-06-27 起，SRC-105）要求承认德国对纳粹不法统治及其后果、尤其是保护犹太生活的特殊历史责任；Satz 3 规定反犹、种族主义等动机的行为违反自由民主基本秩序。SRC-106 BMI Anwendungshinweise Nr. 10.1.1（Rdn. 39 在物理 p52，Rdn. 40–43 从 p53 起，Rdn. 44 在 p54）：Rdn. 39 声明文本；Rdn. 41 这项责任包括"die Anerkennung des besonderen und engen Verhältnisses der Bundesrepublik Deutschland zum Staat Israel, insbesondere, dass die Sicherheit und das Existenzrecht Israels zur deutschen Staatsräson gehören"；Rdn. 42 保护犹太生活也包括以色列作为犹太人的避难地与家园而存续。

### SRC-656 德国 · 勃兰登堡入籍时承认以色列生存权

页码均为物理页（与印刷页码一致）。

- `policy-sources/2025-07-17-de-lt-bb-plpr-8-18.pdf` → <https://www.parlamentsdokumentation.brandenburg.de/parladoku/w8/plpr/18.pdf>
- `policy-sources/2025-09-24-de-lt-bb-plpr-8-19.pdf` → <https://www.parlamentsdokumentation.brandenburg.de/parladoku/w8/plpr/19.pdf>
- `policy-sources/2025-09-25-de-lt-bb-plpr-8-20.pdf` → <https://www.parlamentsdokumentation.brandenburg.de/parladoku/w8/plpr/20.pdf>
- Plenarprotokoll 8/18 p60：州内政与地方事务部长 Wilke 称经与州总理协调变更了入籍程序，"dass neben dem Bekenntnis zur freiheitlich-demokratischen Grundordnung … seit Anfang Juni dieses Jahres auch die Anerkennung des Existenzrechts des Staates Israels Bedingung für die Einbürgerung in diesem Land ist"，并说明是承认生存权，不是认同以色列政府的每项决定。
- Plenarprotokoll 8/19 p33–p34（口头质询）：州总理府部长 Schneider 确认"die Umsetzung der Anerkennung des Existenzrechts Israels im Einbürgerungsverfahren"经州总理与内政部长协调，各级机关已有相应指示与指导。
- Plenarprotokoll 8/20 p76：反对党议员称经多次询问，这项变更的落实情况仍未澄清。
- 州内政部网站、BRAVORS 州法规数据库与州议会文件库未找到指示全文。部长确认从 2025 年 6 月初开始要求承认，但该批官方记录没有确认具体日期、是否必须另作书面声明或拒签如何处理。
- 其他州：SRC-658 p1 确认北莱茵-威斯特法伦州诺伊斯市公布有签字栏的独立表格，明列联邦法 Nr. 1a。单一市级表格不能推定该州所有国籍机关采用同一形式。

### SRC-659 美国 · 国务院交流访问者豁免 FAQ

- `policy-sources/2026-12-22-us-state-exchange-waiver-faqs.html` → <https://travel.state.gov/content/travel/en/us-visas/study/exchange/waiver-of-the-exchange-visitor/exchange-waiver-faqs.html>（140,938 字节），2026-12-22 由用户在浏览器里存回（任务 267）。按问题标题定位。
- “Can I serve my two-year home-country physical presence requirement in the U.S. or a third country?”：项目结束后在美国或第三国的时间可能计入，条件是受雇于本国政府、在本国军队或职业外交部门，并应本国政府要求在本国以外服务。Waiver Review Division 认定前，要有本国政府官员经驻华盛顿使馆出具的书面说明。
- 其他与问卷说明有关的几处也对照过，都相符：五种豁免依据（“Waiver Categories”）；J-2 配偶、子女同受约束，J-1 获豁免时一并获免（“Dependent J-2 Spouses and Children”）；国籍国与取得 J 身份时的合法永久居住国不同时看后者（“Skills List”）。

### SRC-680 澳大利亚 · Migration Regulations 1994，Compilation 293（F2026C01242，卷 1–4）和 Federal Register 的版本目录

卷 1 逐项核对 regs 1.03、2.05、2.07AG、2.12C、5.37 及 Sch 1 items 1113、1114B、1124B、1128、1129、1137、1138、1139、1214C、1220A，与 SRC-200 卷 1 对应段落逐字一致。卷 2 核对改革前的 600.611–600.615、601.611、651.611。卷 3 Sch 8 cl 8503 记录条件原文。官方 All versions 列明 2026-11-28 起另适用 SRC-560、SRC-600、SRC-601，目录与已经合并的卷册一起核对。

- Reg 2.05(4)(a)–(c) 为一般豁免依据。曾被拒时，须有实质不同的情况。如向部长提出请求，须使用书面形式。(4AA) 为 8503 的技术类别豁免。(4AB)(a)–(b) 适用于符合 reg 2.06AAB(2) 的 Safe Haven Enterprise visa 现持有人，或曾持有该签证且仍有合法身份的非公民。总题和逐签证题均可按相应依据记录正式获准的 8503 豁免。本卷 reg 2.05 正文没有 (5) 和 (5AB)，SRC-560、SRC-600、SRC-601 也未增设这两款。(5A) 仅对 8534。
- Reg 2.07AG(1) 对按 (4AA) 获 8503 豁免的人限制可有效递交的实质签证类别，条文没有 s 46(1A)(b) 的最近入境条件。(2) 单列按 (5A) 获 8534 豁免的人。境外效力按 PD-455 处理。

修订条例 F2026L01742（任务 251 逐条核对）2026-12-10 签署，2026-12-15 登记。正文引用写 `F2026L01742 Sch 1 item N`，Explanatory Statement 写 `F2026L01742 ES`。

- s 2：Sch 1 Part 1（items 1–21）与 Part 3（item 31）自 2026-12-16 施行，Part 2（items 22–30）自 2027-07-01 施行。
- item 31 新增 Sch 13 cl 17401。(1) items 1–4、6 适用于 2026-12-16 及以后递交的申请。(2) items 5、11–13、16–21 另适用于该日前递交、尚未最终决定的申请。(3) Part 2 适用于 2027-07-01 及以后递交的申请。
- item 6（reg 2.31）：打分签证的 time of invitation 指部长发出邀请当天结束时。ES 的 Background 写明不是整个邀请有效期。
- items 11–12、16–17（189.222(1)(c)–(e)、(1A)，190.212(1)(c)–(e)、(1A)）：部长可用文书为指定职业另定职评有效期，或不设期限。文书没有列明的职业，按评估书写明的期限（不超过 3 年）或 3 年计算。
- items 13、18（189.224(1)–(1B)、190.214(1)–(1B)）：邀请分数含伴侣加分、后因关系变化不再适用的，部长可以不要求达到邀请分数，但没有义务考虑。ES 写明仍须达到 qualifying score。item 29 自 2027-07-01 起把所引的 Part 6D.11 改为 Part 6D.8。
- item 5（reg 2.26AC(6) degree）：澳洲学士学位不再要求至少 3 年全日制学习。
- items 7–10、14–15：废止 189 的 New Zealand stream，包括 item 1137(4E)–(4F) 该通道的签证费。本站没有这一通道，所用的 item 1137(3)–(4)、(4J)–(4K) 收费不变。
- items 28、30：reg 2.29（priority skills requirement）、reg 2.30（州与领地分组）和新的 Schedule 6D。reg 2.26AC(4) 保留，同一 Part 只计分数最高的一项。新 item 6D71 只适用于 190 与 491，不再排除 distance education。
- 2026-12-22 查 Federal Register 的 titles 接口（登记到 2026-12-21）：没有新的及格分、州分组、优先技能或职评有效期文书。LIN 19/210（SRC-201）仍有效。版本接口列出的 Compilation 294（2026-11-28 起）与 295（2026-12-05 起）由 SRC-560、SRC-600、SRC-601 和 F2026L01690 修订形成。
- 2026-12-29 再查：Compilation 296（F2026C01377，2026-12-16 起）已并入本条例的 items 1–21、31，没有别的修订；items 22–30 自 2027-07-01 起施行，还没有合编本。
- 有更新、不影响结论、未登记快照：F2026L01690（Bridging Visa Reform，2026-12-05 生效）只给 Sch 1 items 1301–1303 的过桥签证申请加一项条件，没有改任何收费；本站不判断过桥签证申请是否有效（2026-12-22 在线核对）。
- 费用核实延到 2026-12-21（任务 258，2026-12-22 核对）：网站用到的 regs 2.12C、5.19、5.37 与 Sch 1 items 1113、1114B、1124B、1128、1129、1137、1138、1139、1214C、1220A，第 295 版（F2026C01333）与第 293 版逐条比对，只多出 SRC-600 的 onshore application charge。版本目录此后只有 F2026L01742；SRC-682 仍是第 2 版，SRC-683 仍是第 23 版。
- 费用核实延到 2026-12-29（任务 292）：第 295 版之后只多出第 296 版，它只并入 F2026L01742；SRC-682 仍是第 2 版，SRC-683 仍是第 23 版，SRC-700 仍在效，网站用到的收费都没变。
- 下一次年度调整是 2027-07-01（`auCharges.nextIndexation`，PD-681）：卷 4 Endnote 3 里签证申请费的年度修订，2017–2019 年和 2021–2026 年都在 7 月 1 日生效；调整的依据见 SRC-600 的 Explanatory Statement，入籍费见 SRC-217 p 1。

- `policy-sources/2026-12-01-au-migration-regulations-c293-vol1.html` → <https://www.legislation.gov.au/F1996B03551/2026-11-13/2026-11-13/text/original/epub/OEBPS/document_1/document_1.html>
- `policy-sources/2026-12-01-au-migration-regulations-c293-vol2.html` → <https://www.legislation.gov.au/F1996B03551/2026-11-13/2026-11-13/text/original/epub/OEBPS/document_2/document_2.html>
- `policy-sources/2026-12-01-au-migration-regulations-c293-vol3.html` → <https://www.legislation.gov.au/F1996B03551/2026-11-13/2026-11-13/text/original/epub/OEBPS/document_3/document_3.html>
- `policy-sources/2026-12-01-au-migration-regulations-c293-vol4.html` → <https://www.legislation.gov.au/F1996B03551/2026-11-13/2026-11-13/text/original/epub/OEBPS/document_4/document_4.html>
- `policy-sources/2026-12-01-au-migration-regulations-register.html` → <https://www.legislation.gov.au/series/f1996b03551?ctl00_MainContent_SeriesCompilations_RadGrid1ChangePage=10>
- `policy-sources/2026-12-15-au-points-test-reform-regs.html` → <https://www.legislation.gov.au/F2026L01742/asmade/2026-12-15/text/original/epub/OEBPS/document_1/document_1.html>
- `policy-sources/2026-12-15-au-points-test-reform-es.html` → <https://www.legislation.gov.au/F2026L01742/asmade/2026-12-15/es/original/epub/OEBPS/document_1/document_1.html>

### SRC-681 澳大利亚 · Department of Home Affairs 的 No further stay waiver 指引和表格 1447

指引 Check your visa 要求查批签信或 VEVO。After you request a waiver 明确提出请求本身不会解除限制，并分别说明获准及未获准的情况。表格 1447 p 1 同样给出证据渠道，并说明请求待决期间不会自动取得合法居留。适用时点以 SRC-069 s 46(1A) 与 SRC-560 Sch 13 cl 17101 为准。

- `policy-sources/2026-12-02-au-home-affairs-no-further-stay-waiver.html` → <https://immi.homeaffairs.gov.au/visas/already-have-a-visa/check-visa-details-and-conditions/waivers-and-permissions/no-further-stay-waiver>（原始 HTML 的内嵌内容含两节正文，可核对批签信、VEVO 及待批不构成获准）
- `policy-sources/2026-12-01-au-home-affairs-no-further-stay-waiver.html` → <https://immi.homeaffairs.gov.au/visas/already-have-a-visa/check-visa-details-and-conditions/waivers-and-permissions/no-further-stay-waiver>
- `policy-sources/2026-12-01-au-no-further-stay-waiver-form.pdf` → <https://immi.homeaffairs.gov.au/form-listing/forms/1447.pdf>

### SRC-682 澳大利亚 · Migration (Skilling Australians Fund) Charges Regulations 2018，现行版本登记

Details 列 C02（F2024C01233）。同日复取正文，SHA-256 与 SRC-204 快照一致。s 6(2) 的雇主永久签证提名适用额及营业额界线保持一致。

- `policy-sources/2026-12-01-au-saf-charges-register.html` → <https://www.legislation.gov.au/F2018L01092/latest/details>

### SRC-683 澳大利亚 · Australian Citizenship Regulation 2016，现行版本登记

Details 列 C23（F2026C00596）。同日复取正文，SHA-256 与 SRC-209 快照一致。Sch 3 items 5–18 核对 conferral 的普通、优惠、其他类别、免缴及重新申请口径。 Items 7–8 的重申免缴要核对类别、拒绝原因与重申期限。Item 8 不以参加前次入籍考试为前提。Items 17–18 另列曾参加考试的重申费率，须先核对 item 8 等除外条款（PD-551）。

- `policy-sources/2026-12-01-au-citizenship-regulation-register.html` → <https://www.legislation.gov.au/F2016L01916/latest/details>

### SRC-819 澳大利亚 · 内政部新打分说明页（任务 251）

2026-12-15 发布的新闻页，说明 SRC-680 所载 F2026L01742 的主要变化与过渡安排。定位用页内标题。

- Key changes：从事优先住房建造职业的技工与博士学位同分。伴侣可凭学历加分，不再需要职评，按英语加分的仍须有英语成绩。取消 Professional Year 加分。申请州或领地提名签证的，可继续凭偏远地区学习加分。
- If you have submitted an Expression of Interest (EOI) and been invited to apply for a visa：按现行打分获邀的，须在获邀后 60 天内且不晚于 2027-06-30 递交，才按现行打分审理。
- If you have submitted an EOI but have not been invited to apply for a visa：仍未获邀的，应在 2027-04-02 之后更新 SkillSelect 中的 EOI。
- Important dates：2027-04-02 起可按新打分提交或更新 EOI；2027-06-30 为按现行打分递交的最后一天；2027-07-01 起递交的一律按新打分审理。
- 页面没有说明新打分的及格分、州与领地分组或优先职业清单。

- `policy-sources/2026-12-22-au-homeaffairs-points-test.html` → <https://www.homeaffairs.gov.au/news-subsite/Pages/2026-Dec/new-skilled-visa-points-test-what-you-need-to-know.aspx>

### SRC-672 日本 · 令和6年法律第60号（家族滞在）

- 第1条末段，別表第一の四「家族滞在」：加入企業内転勤第2号的排除，并将技能実習替换为育成就労。施行前后条文均已排除特定技能1号，分别见 SRC-110、SRC-441 的別表第一の四「家族滞在」下欄。
- 附則第1条的提前施行例外不涉及此处修正。政令第340号 p1（SRC-555）定于 2027-04-01 施行。
- 附則第3条容许为施行后上陆者预先交付企業内転勤第2号的在留資格認定証明書。附則第7条将施行时在日持旧企業内転勤者视为第1号，并沿用原到期日。附則第8条保留符合过渡条件的技能実習在留资格及期间，参照 SRC-110 的家族滞在排除。
- 附則第8条第2項第1号保留旧技能実習持有人施行前申请在留资格变更、且施行时尚未处分的个案。适用对象是申请变更的家属本人。附則第1、3、7、8、23条未明确其余施行日前递交且施行时尚未处分的家族滞在申请适用哪套规则（PD-540）。

### SRC-673 日本 · 家族滞在与担保人同时申请 COE

- 第2节「家族滞在（扶養者の在留カード番号等）」，印刷 p2（PDF p3）。担保人与家属同时申请时，担保人尚未入境，线上表格的担保人在留资格填写其拟取得的类别。法定担保范围参见 SRC-110、SRC-441 的別表第一の四「家族滞在」下欄。
- 对同一组同时申请的 COE，处分日用于判断是否跨过施行日及能否确定适用条文（PD-540），担保证据仍取递交时申报的拟取得资格。
- 原件取自 [Internet Archive 对官方 PDF 的存档](https://web.archive.org/web/20251205150217id_/https://www.moj.go.jp/isa/content/001356541.pdf)。
- 2026-12-11（任务 216）：官方 PDF 已撤下，直取返回 HTTP 404；Internet Archive 最后一次 200 为 2025-12-05，即现有快照的来源。据当日分拣核对，现行「申請項目入力時の注意事項について」索引页只列「医療」、特別高度人材・未来創造人材、特定技能、経営・管理等专题，没有"家族滞在：扶養者が入国前の場合"一节，也没有替代文件。继续以已归档的官方原件为依据，不改用第三方存档，引用本条的规则结论不变；登记为 dynamic，沿用本地快照。

### SRC-676 新西兰 · RV2.5 永久居民签证（任务 161、216）

- `policy-sources/2026-11-30-nz-opmanual-30505.html` → <https://opmanual.immigration.govt.nz/content/en/30505.html> RV2.5（Effective 30/11/2026，14,832 字节，2026-12-11 抓取），与 SRC-072 同一文件；网页版 <https://opmanual.immigration.govt.nz/#/showid/30505>；此前版本：`2026-12-01-nz-ops-rv2-5.html`（Effective 23/06/2024，sha256 `4586acccca8ca94cbecb2c80685e7f052459755699a8a65edf25d0bc4054fb51`，与 SRC-072 的 `2026-11-29-nz-opmanual-30505.html` 逐字节相同）。
- 2026-11-30 版只改 RV2.5 Note 与 RV2.5.10(a)(ii)、RV2.5.15(a) 的获批日条件，本 SRC 所引 RV2.5(a)–(b)、RV2.5.1、RV2.5.5(a)–(b)、RV2.5.15(a)–(c) 的期间与证明、RV2.5.20(a)(i)–(ii)、(d) 未变；改动内容与引擎处理见 SRC-072 登记备注。

### SRC-684 至 SRC-686 爱尔兰 · Long Term Residency 与 COVID 自动延期（任务 163）

- SRC-684 PQ 455 [12988/22]，paras 5326–5329 确认九次自动延期及原许可条件沿用，符合 LTR 的延期期间可以累计，60 个月可来自不连续的合格登记期间。para 5330 另提到 CSEP 的两年条件，未改变上一段及 SRC-398 明列的 LTR 60 个月门槛；SRC-398 的 CSEP FAQ 在两年处说明 Stamp 4 转换。XML 与 SRC-568 快照逐字节一致。
- SRC-398 Conditions、Which stamps count、重叠示例与家属 FAQ 对照申请表 §2.2（p5）：按护照盖章或 IRP 的登记起止日，按原许可类别核验，合格日期去重，家属 FAQ “Can my spouse/dependent apply for Long Term Residence?” 第 2 项要求以配偶或受抚养家属身份合法居住，与 Introduction 所述主申请人的同期居住要求一并核对。在线核对 ISD 指引及申请表的索引原文，并复核原有快照。
- SRC-685 的 2021-12-17 公告和 2021-12-24 通知分别确认第九次延期纳入此前已延期许可及原条件沿用，和 SRC-567 一致。SRC-686 §3.3 确认第四次公告日期与延续原条件，第四次 INIS 原通知的存档副本（SRC-567）确认窗口与长度，ISD FAQ Q114（pp29–30）另举例说明从原到期日起计。SRC-567 司法部 2022-05-27 声明中以 “If an employee’s Irish Residence Permit” 开头的段落说明符合条件的雇员出示续签回执后的合法留境，未说明该段能否计入 LTR，见 PD-555。

### SRC-700 澳大利亚 · Visas Attracting a Non-Internet Application Charge 2016/099

现行登记列 F2016L01779 在效，写明 2027-04-01 到期失效（“Due to sunset on”，PD-552）。PDF p 1 para 2(a)–(b) 将 155 和 157 列入 reg 2.12C(7)(a) 范围。p 2 Schedule items 1–2、5、7–10 为这两类申请列出七项附加费豁免。条款分别涉及官方出入境数据库、最近持临时签入境且此后未获永居、reg 2.05 指定条件的正式豁免、前澳大利亚公民、网上递交所需旅行证件、Migration Act s 48 和网上递交所需的既往签证类别。收费额见 SRC-680 vol 1 reg 2.12C(9)，签证基础费见 Sch 1 item 1128(2)。

- `policy-sources/2026-12-02-au-immi-16-099-non-internet-charge.pdf` → <https://www.legislation.gov.au/F2016L01779/asmade/2016-11-18/text/original/pdf>
- `policy-sources/2026-12-02-au-immi-16-099-register.html` → <https://www.legislation.gov.au/F2016L01779/latest/details>

### SRC-705 新西兰 · INZ Request my information

- 在 **Tell us what you need → I would like to request** 可向 INZ 查询本人的出入境记录。此表格提供核对事实的渠道。永居宽限按 SRC-676 RV2.5(a)(ii) 核对；曾以居民身份在境的期间及出入境日按 SRC-679 RV1.15.5 核对。见 PD-563。

### SRC-724 日本上陆基准省令 · e-Gov 改定前历史版本

- 定位为本則的表「家族滞在」及「留学」第1号イ・ロ・ハ。逐版比较本則表格中这两个定位的文字，2016-07-22 版、下列九个中间版本及 SRC-725 相同。e-Gov 目录最早为 2016-07-22 的版本。旧版中，日语授课事实本身不能判定该课程属于哪一项。
- 2026-12-11（任务 216）：本条及 SRC-725、SRC-741、SRC-742、SRC-760、SRC-761 的 URL 列改为 API 地址在前、法令页面移入括号，使 XML 快照对应 `law_data` 地址，本条的修订列表 JSON 对应 `law_revisions` 地址。法令页面是靠 JavaScript 渲染的空壳，此前每周核对一直按它报"原始 hash 变"；按 API 地址抓取，7 份快照均与登记逐字节一致。
- 中间版本的官方原始 XML 与校验值如下。日期为 API 修订记录列出的施行日。

| 施行日 | 官方 XML | 快照 |
| --- | --- | --- |
| 2017-06-01 | [e-Gov](https://laws.e-gov.go.jp/api/2/law_data/402M50000010016_20170601_429M60000010019?response_format=xml&law_full_text_format=xml) | `policy-sources/2017-06-01-jp-egov-landing-criteria.xml`（sha256 `9a8b4e590a4d406dc50f94f5d7bf0cef9cfb55299269f80d96ecc2bd32a04514`） |
| 2017-08-01 | [e-Gov](https://laws.e-gov.go.jp/api/2/law_data/402M50000010016_20170801_428M60000010040?response_format=xml&law_full_text_format=xml) | `policy-sources/2017-08-01-jp-egov-landing-criteria.xml`（sha256 `53d67ed42c8dd0ca0ba994d64e0621372d0f7283943a1fe0295cb8c6cc534f17`） |
| 2017-09-01 | [e-Gov](https://laws.e-gov.go.jp/api/2/law_data/402M50000010016_20170901_429M60000010019?response_format=xml&law_full_text_format=xml) | `policy-sources/2017-09-01-jp-egov-landing-criteria.xml`（sha256 `9d433a602cea14b7f4934659183a9d780debfe27045fed6e3eb66b6cbb31089f`） |
| 2017-11-01 | [e-Gov](https://laws.e-gov.go.jp/api/2/law_data/402M50000010016_20171101_429M60000010019?response_format=xml&law_full_text_format=xml) | `policy-sources/2017-11-01-jp-egov-landing-criteria.xml`（sha256 `69e8a8b63f2375355b7863e4bc914193855bd92dff47694af4f4bd1be1cec639`） |
| 2019-04-01 | [e-Gov](https://laws.e-gov.go.jp/api/2/law_data/402M50000010016_20190401_431M60000010007?response_format=xml&law_full_text_format=xml) | `policy-sources/2019-04-01-jp-egov-landing-criteria.xml`（sha256 `d5006680468ba41fa08d4bf5083423950d464501ffb48c4a995aa763bf9f9077`） |
| 2020-04-01 | [e-Gov](https://laws.e-gov.go.jp/api/2/law_data/402M50000010016_20200401_502M60000010029?response_format=xml&law_full_text_format=xml) | `policy-sources/2020-04-01-jp-egov-landing-criteria.xml`（sha256 `add99cc199bba83bfc799083e76c5c9f4c61727762d229ead1a702e34440012a`） |
| 2020-08-29 | [e-Gov](https://laws.e-gov.go.jp/api/2/law_data/402M50000010016_20200829_502M60000010047?response_format=xml&law_full_text_format=xml) | `policy-sources/2020-08-29-jp-egov-landing-criteria.xml`（sha256 `39f4f9dae414fdc2efc28aba32ce39efaef417d28b26c2ccbdbc40aff808896d`） |
| 2022-11-01 | [e-Gov](https://laws.e-gov.go.jp/api/2/law_data/402M50000010016_20221101_502M60000010047?response_format=xml&law_full_text_format=xml) | `policy-sources/2022-11-01-jp-egov-landing-criteria.xml`（sha256 `85aef2f69e5bd0f82482b3940ace325d4f2f2b8ba31809eb12d289aebba6bd01`） |
| 2022-11-14 | [e-Gov](https://laws.e-gov.go.jp/api/2/law_data/402M50000010016_20221114_504M60000010038?response_format=xml&law_full_text_format=xml) | `policy-sources/2022-11-14-jp-egov-landing-criteria.xml`（sha256 `6b8bf27709340146c90b7eac7b9efc836b3bb67e9553dcd4d27664e1fc36b1ca`） |

### SRC-725 日本上陆基准省令 · 2024-04-26 改定前一版

- 本則的表「家族滞在」把留学担保人限于同表「留学」第1号イ、ロ。旧版イ包括大学或相当机构、専修学校専門課程、符合原文的大学入学预备教育机构和高等専門学校，受上课方式限制，其中没有现行イ对专门接受日语教育的排除。旧版ロ是满足管理要求的大学夜间大学院研究科。旧版ハ所列専修学校一般課程、各種学校等不能凭该项满足家族滞在的上陆基准。
- 适用核对见 PD-567。旧个案只知道「日本語教育機関」名称时，须确认课程是否属于旧版イ或ロ。第1号分类满足时可确认该担保资格检查，已确认在范围外且家属赴日时为 `NOT_MET`。境内处理与欠缺的日期、课程分类仍留待核实。

### SRC-741 日本上陆基准省令 · 2024-04-26 改定施行版

- 对照 SRC-725，本則的表「家族滞在」仍限于「留学」第1号イ或ロ。第1号イ改写所涵盖的机构和课程，并明确排除专门接受日语教育的课程。同表第1号ハ列出在相应机构专门接受日语教育的情形。
- 令和6年法務省令第33号附則第1条明确施行日期，第3、4条处理特定留学申请。SRC-673 第2节只说明同时申请时填写拟取得的在留资格。两份原文均未说明旧版下的课程范围内或范围外确认如何证明新版下的归类，见 PD-593。

### SRC-742 日本上陆基准省令 · 2026-04-01 改定施行版

- 令和8年法務省令第12号附則规定 2026-04-01 施行，无保留旧例条款。对照 SRC-741，第1号イ和ハ将専修学校的専攻科纳入对应类别，第1号ロ相同。「家族滞在」继续只接受第1号イ或ロ。专门接受日语教育的専攻科列入第1号ハ。
- 逐版抽取本則表格「家族滞在」条件列和「留学」第1号イ・ロ・ハ，按正文文字比对 SRC-724 版本目录列出的全部 18 份 XML。SRC-724 至 SRC-725 为同组，SRC-741 至 2025-10-16 为同组，SRC-742 至 2027-04-01 为同组。同组内可沿用课程分类确认。
- 入管法（SRC-110 第7条第1項第2号、第7条の2第1項）规定上陆审查与 COE 交付审查核对省令基准。SRC-741 改正附則第1、3、4条和 SRC-742 改正附則没有为家族滞在的课程范围保留递交日旧例。跨课程版本时，可以用已知处分日查询当天生效的课程条文。境内申请及其他个案处理仍见 PD-567、PD-593。

| 施行日 | 官方 XML | 快照 |
| --- | --- | --- |
| 2024-06-10 | [e-Gov](https://laws.e-gov.go.jp/api/2/law_data/402M50000010016_20240610_506M60000010041?response_format=xml&law_full_text_format=xml) | `policy-sources/2024-06-10-jp-egov-landing-criteria.xml`（sha256 `b3536c8c7c7e5cea17eb70d0b943fcb760c0e9e00f61dbe17604a2d6c0bf888d`） |
| 2025-09-30 | [e-Gov](https://laws.e-gov.go.jp/api/2/law_data/402M50000010016_20250930_507M60000010047?response_format=xml&law_full_text_format=xml) | `policy-sources/2025-09-30-jp-egov-landing-criteria.xml`（sha256 `02056f8d0ff9fe20d958f2562b465ac4c62e375fd978f18155caa7f604dc305c`） |
| 2025-10-16 | [e-Gov](https://laws.e-gov.go.jp/api/2/law_data/402M50000010016_20251016_507M60000010050?response_format=xml&law_full_text_format=xml) | `policy-sources/2025-10-16-jp-egov-landing-criteria.xml`（sha256 `f27bec481a0311838f36e8cc9fdc64f97d4b0a1d9c9c47ee840c3c80da569883`） |
| 2026-11-16 | [e-Gov](https://laws.e-gov.go.jp/api/2/law_data/402M50000010016_20261116_508M60000010052?response_format=xml&law_full_text_format=xml) | `policy-sources/2026-11-16-jp-egov-landing-criteria.xml`（sha256 `250de910e628ebe808cc1e8a9d9197057e94b54dff17554addd77ab929502468`） |
| 2027-04-01 | [e-Gov](https://laws.e-gov.go.jp/api/2/law_data/402M50000010016_20270401_507M60000010045?response_format=xml&law_full_text_format=xml) | `policy-sources/2027-04-01-jp-egov-landing-criteria.xml`（sha256 `5f6db51d7087d3ae9a93c184088a521d986dfdd21d291a90066a7d2979bdf6b5`） |

### SRC-760、SRC-761 日本 · 家族滞在与留学课程的叠加过渡

- SRC-760 本則表「家族滞在」及「留学」第1号イ・ロ・ハ，与 SRC-742 的对应条文一致。令和7年法務省令第45号附則第1条规定施行日，第5、6条只就特定技能的上陆基准设过渡措施，未指定留学担保的家族滞在 COE 取递交时的课程省令。
- SRC-110 第7条第1項第2号、第7条の2第1項将上陆和 COE 审查指向上陆基准。SRC-741 附則第2至4条仅对特定「留学」审查条件作读取替换或免用，SRC-742 附則只规定施行日。对于同时申请 COE 已知两次改定叠加后的处分日，课程子检查按该处分日版核对，拟取得的担保资格仍取本次递交时所申报者（SRC-673 第2节，PDF 第3页）。
- SRC-672 附則第3、7、8条涉及企業内転勤及旧技能実習，第23条授权政令补充过渡。SRC-761 第13、14条及附則未给出普通家族滞在 COE 的处置规则。课程核对可得出分类结论，普通跨施行日申请的整体处分依据仍见 PD-605。

### SRC-706 日本 · 入管庁出入国審査・在留審査Q&A Q41

- Q41 的原页锚点是 `#q42`。答复针对家属赴日，明确日本語教育機関的留学生无论学校种类，均不能通过家族滞在招家属赴日。复用 SRC-116 同一份官方 HTML 快照，按 Q41 独立定位。
- 与 SRC-116 一同刷新，现为 `2026-12-29-jp-isa-immigration-qa.html`；2026-12-11（任务 216）、2026-12-29（任务 292）两次改动见 SRC-116 登记备注，Q41 未变。
- SRC-452 本則的表「家族滞在」对入境担保人的「留学」类别限于同表「留学」第1号イ・ロ。第1号ハ还列出専修学校一般課程等其他课程，包括其中的非日语教育课程。令和6年法務省令第33号附則第1条记载省令改定施行日为 2024-04-26，第3条与第4条是特定留学申请的过渡。上陆基准和 Q41 未逐一界定历史情形或境内家族滞在申请的处理（PD-567）。

### SRC-715 Appendix Finance

- FIN 1–5 说明递交日外币换算、合资格机构和账户、资金可由谁合法控制。FIN 7.1（`#dates-of-financial-evidence`）按最新账户证明的文件日期核对递交前 31 天，按字面包括递交前第 31 天，截至递交前一日。FIN 7.2–7.3 按同一文件的余额截止日向前计算完整持有期间。FIN 8.1–8.3 规定立即可用的合资格账户、官方资助、合资格学生贷款可组合使用。
- FIN 9.1–9.2 `#evidence-of-financial-sponsorship-or-student-loans-for-students` 规定 CAS 或资助函及贷款证明，贷款函最长可距递交 6 个月。资金资格需按原件核实，ST 12.6 的 28 天持有期用于依赖的账户资金。
- `#currency` 的 FIN 1.1–1.3 按实际递交日采用 OANDA 即期汇率，条文列出的例外采用当日适用的 FCDO Consular Exchange Rate。换汇确认绑定到使用该汇率的递交日，日期变动后须重新核对；全为英镑的账户金额无需换汇（PD-591）。

### SRC-716 HC 1333 accessible

- `#implementation` 的 2025-11-11 批次包含 APP ST3–ST5，并保留此前申请使用 2025-11-10 规则。`#changes-to-appendix-student` APP ST3–ST5 将伦敦、伦敦外及住宿订金上限分别调整为 £1529、£1171、£1529。SRC-048 APP ST8–ST10 给出下一次切换。
- `#changes-to-appendix-immigration-salary-list` APP ISL1 是 HC 1333 对 Appendix Immigration Salary List 的唯一改动：6131 行的 “registered nurse roles” 改为 “registered nurse or other registered healthcare professional roles”。

### SRC-730 至 SRC-732 葡萄牙团聚续期与爱尔兰 IRP 等候期（任务 181）

- SRC-730 Modelo 1 p1 的 `Venho requerer` 分列一般续期、ARI 续期与团聚申请。AIMA 国际保护 FAQ 的 PDF 物理页为 Q11 p9（申请获受理后发 autorização de residência provisória，6 个月一续，见 PD-726）、Q13 p10、Q14 pp11–12（团聚 Q14(a) p12）、Q15 p13、Q16 p14。两份资料均未指定 art. 101(2) 的担保人证件或递交后身份变化的核查日。入口见 [AIMA Impressos e Minutas](https://aima.gov.pt/pt/impressos-e-minutas)。
- SRC-689 的存档原刊 art. 2（物理 p5）为修订依据，公报合并文本可直达团聚条件。 [合并文本 art. 101](https://diariodarepublica.pt/dr/legislacao-consolidada/lei/2007-67564445-946245949)
- SRC-731 n.º 2(a)(iv)–(v)、(vii)（p1）分别授权宣布保护终止、发给保护居留许可和取消一般许可，未规定团聚续期的资格核查日。Lei 27/2008 arts. 41–44、67–68 的补充核查见 PD-560。
- SRC-732 para 2601、para 6839 说明雇主通知下及时申请的雇员可在限期内按原卡留境。两份答复均未讨论 LTR 累计。自动延期的 LTR 专门答复另见 SRC-684。

### SRC-740 Home Office 通用资金个案指引

- §10（`#bookmark51`）明确涵盖 Student，将最新证明文件的日期表述为距申请开始日 31 天以内，再从该文件的余额截止日倒算连续持有期。§10.1 在多账户场景将余额窗口写到申请日为止。据此在只有日期、没有时刻的模型中比较可覆盖递交当天的读法，同时以 SRC-052 核对持有期结束日是否超过窗口远端。递交当日的归属是文本推读，资金结论有分歧时按 PD-590 输出 `UNKNOWN`。

### SRC-805 至 SRC-809 日本 · 新冠期间再入国与永住连续性（任务 193）

- SRC-805 p1 正文、对象与末段。通知从 2020-08-05 发布，2022-10-07 版明确以 2020-01-01 至 2023-04-30（含首尾）为许可届满日窗口，且使用截至 2023-04-30（含）申请的签证，在该签证有效期内入境。申请永住时另交申立書（参考様式２）。2021-04-16 版 p1 对象和脚注使用入国限制解除后与入管厅另行指定日的表述。2022 版保留「当分の間」，未给永住递交截止日。
- SRC-110 第26条第3、5項、第26条の2第2、3項和 SRC-442 第23条第1、2項规定许可期限。普通许可必须在出境时已生效，所以以出境日代替实际生效日只可推算最晚可能的届满日。同趟已有核实的届满日时比对两处记录。みなし按出境日及适用的在留期限核对。
- SRC-806 p1 左栏①与 SRC-808 A1（pp1–2）、A3（pp2–3）。COE 简化是在原活动或身份关系未变时用较少材料重新申请；无境内代理人的适用个案另走使领馆签证。两项申请的截止日为 2023-04-30（含）。这些段落只处理入境与文件，与 SRC-805 的永住连续性条件各自适用。
- SRC-807 p1 ①–②。普通许可获准延长后，在实际有效期内再入国，按 SRC-110 第26条第5項与 SRC-116 普通规则继续原资格。无法延长或みなし失效时可经「定住者」签证申请以「永住者」重新上陆，签证须截至 2023-04-30 申请。p2 ※2 另述原永住者以其他资格入境后申请永住的材料简化。该条下的 2023-10-31 及入境后期限属于该手续。附咨询通知 p1 §1(2)、p2 首段与 §2 为特別永住者指定咨询渠道及搭乘飞机时的便宜签证咨询，不规定过期证件恢复原有效力。
- SRC-809 p1 §2 允许符合条件的出境前在留事项申请，在境内由指定人员代理领取获许可的在留卡，以便凭再入国许可申请上陆。从 2022-10-11 起递交的案件不适用。§3 赴日程序截至 2023-04-30。索引正文中第一、三、四节标注相应手续已结束。第二节的永住连续在留通知单列并继续公开，未标结束。
- `policy-sources/2026-12-13-jp-isa-covid-reentry-index.html` → <https://www.moj.go.jp/isa/nyuukokukanri01_00155_2.html>，2026-12-13 刷新（31,738 字节）：面包屑移除「トップページ」，索引正文未变。此前版本：`2026-08-08-jp-isa-covid-reentry-index.html`。
- 原站部分直取返回 403。新增快照为 Internet Archive 上同一入管厅官方 URL 的原件。2022-10-07 版连续性通知复用 SRC-116 已归档文件。
- `policy-sources/2021-04-16-jp-isa-pr-continuity-covid-notice.pdf` → <https://www.moj.go.jp/isa/content/930006016.pdf> SRC-805 的 2021-04-16 版，取自 Internet Archive 对该官方地址的存档；官方地址现返回 2022-10-07 版，本快照标为 dynamic，只做本地一致性检查（任务 216）。
- `policy-sources/2022-10-07-jp-isa-pr-continuity-covid-notice.pdf` → <https://www.moj.go.jp/isa/content/930006016.pdf> SRC-805 的现行 2022-10-07 版，与 SRC-116 同一文件。
- SRC-807 附咨询通知 https://www.moj.go.jp/isa/content/001346698.pdf ：2026-12-11 核对，官方已撤下（HTTP 404），无替代地址；沿用本地快照 `2022-01-24-jp-isa-covid-special-permanent-residents.pdf`（取自 Internet Archive 对该官方地址的存档），该快照标为 dynamic（任务 216）。第一份 `930006015.pdf` 仍可访问。


### SRC-780 至 SRC-783 · 英国指定福利供养比较费率（任务 190）

- SRC-054 p9 指定使用决定日的 DWP Income Support 费率。本任务使用 SRC-780 pp7–8 的成年伴侣、受抚养子女和经确认的各项适用 premium，金额以便士登记，费率与 SRC-781、SRC-782 的 art. 20(3)–(5) 及附表核对。
- 两项命令的 art. 1(3)(g) 以相应起始日当日或之后的首个 benefit week 首日生效。前几天可能因 benefit week 起点而采用不同年度的费率。确认所有周起点都完成切换后才采用新表。2027/28 费率仍为 SRC-783 所列提案，本工具登记范围截至 2027 年 3 月末。
- SRC-781、SRC-782 的 Schedule 3 pp33–34（Income Support Regulations Schedule 2 para. 15(5)(b)(i)–(ii) 的替代表）对同一伴侣家庭按条件适用低档或高档，两档不能相加。
- 任务 194 按条文确定各 premium 的项数上限：family premium 按 SRC-811 Schedule 2 para. 3(1) 须有至少一名 child 或 young person，周额见 p14 art. 20(4)；Schedule 3 para. 15(2)–(3)、15(4)(b)、15(5)(b)、15(8)(c)（SRC-781 pp33–35、SRC-782 pp33–34）为伴侣的单项周额；para. 15(6)、15(8)(a)（p34）写明 “in respect of each child or young person”，按受抚养子女数封顶；para. 15(7)（p34）的 carer premium 按满足 SRC-811 para. 14ZA(1) 的每一人计，即申请人、伴侣或两人。SRC-780 p7 列 family 与 pensioner（仅伴侣）、p8 列伴侣 disability、enhanced disability、severe disability 两档、子女两项及 carer。
- SRC-024 E-ILRP.1.3(1A) 引用 E-LTRP.3.4、3.9 的住宿要求，住宿条件独立于采用的财务口径。SRC-054 p15 与 SRC-053 ¶1(b)(i)–(iv)、¶10(d) 说明可计第三方资助的范围与抚养费证据，合规现金赠与计入储蓄。
- 任务 190 审核修正（review190-2）。SRC-024 E-ILRP.1.3(1A)、E-LTRP.3.1(a)–(c)、3.3–3.4、3.7(a)–(c)、3.9 支持分别核对普通财务与充分供养口径，两种口径均适用住宿条件。SRC-053 ¶10(g)(i)–(ii) 规定学习补助或津贴的发放证明与凭证要求，¶20(f) 规定符合条件的未来给付可将年度金额视为在递交前 12 个月内已经收到。SRC-054 p15 将合规学习补助或津贴列为可计的第三方资助例外。
- 任务 190 审核修正（review190-3）。SRC-053 ¶10(g)(ii) 要求提供递交前 12 个月内实际收到学习补助或津贴期间的个人银行流水，证明款项已存入收款人账户。双语问卷提示复用现有期间参数。

### SRC-811 Income Support Regulations 附表 2 时点版（任务 194）

- 快照为 legislation.gov.uk 的 Schedule 2 时点版，页面注明 “Point in time view as at 06/04/2026” 和 “There are currently no known outstanding effects”。下列各段的原文、修订注记及 Part IV para. 15 的周额均已按快照复核。
- Part II para. 3(1)：family premium 的周额适用于至少一名成员是 child 或 young person 的家庭，(a)、(b) 两种情形都只有一个周额。SI 2003/455 Sch. 1 para. 20(a) “for specified purposes” 删去该段。本计算器按 SRC-054 计入子女额与 family premium，依据保留这些项目的版本。
- Part III para. 14ZA(1)：carer premium 的条件是申请人或伴侣，或两人都有权领取 carer's allowance 或 carer support payment。合读 SRC-781、SRC-782 Schedule 3 para. 15(7)（p34）“in respect of each person”，成年伴侣家庭最多计两项。
- Part III paras. 5–6、13A、14 与 Part IV para. 15 的条文一并核对：para. 5 规定满足多项 Part III premium 时只适用一项，金额不同取较高者；para. 6(1) 列出可另行叠加的 severe disability、enhanced disability、disabled child 与 carer premium；para. 6(2) 规定 enhanced disability premium 不与 pensioner 或 higher pensioner premium 同时适用。
- 计算按 para. 5 只计 pensioner 与 disability premium 中金额较高的一项，按 para. 6(2) 不把伴侣的 enhanced disability premium 与 pensioner premium 叠加，其余列于 para. 6(1) 的项目照常叠加。para. 6(1)(c) 同样被 SI 2003/455 “for specified purposes” 删去，本计算器按保留子女额的版本让 disabled child premium 叠加。para. 6(2) 写的是 “in respect of a person”，原文未说明是否包括子女的 enhanced disability premium（PD-640）。

### SRC-812 DWP Decision Makers' Guide 第 23 章（任务 197）

- 快照为 gov.uk 发布的 PDF，共 188 页（`pdfinfo`），文档标题 “DMG Chapter 23: Normal amount payable”，PDF 创建于 2026-04-15、修改于 2026-04-16，归档时服务器 `Last-Modified` 为 2026-04-16。`p<N>` 按 PDF 物理页序，页面没有印刷页码；p27、p81、p182 为空白页。
- DMG 以 PP、EPP、HPP、DP、EDP、DCP 简称 pensioner、enhanced pensioner、higher pensioner、disability、enhanced disability 与 disabled child premium。
- Premiums 一节（DMG 23046–23399）：23047(4)（p18）写 EDP 的费率取决于满足条件的是申请人还是家庭成员。23052（p18）按 Income Support (General) Regulations Sch. 2 para. 5 只计 PP、EPP、HPP、DP 中最高的一项。23053（pp18–19）按 para. 6 列出可另行叠加的 premiums，第 3 项 EDP 注明 “not in addition to PP, EPP or HPP”。
- Enhanced disability premium 一节（23180–23199）：23180（p49）指向 23052 的多项 premium 规则；23181（pp49–50）列 EDP 的条件，第 2–5 项只写申请人与伴侣，第 6 项为不得同时有 PP、EPP、HPP；23184–23185（p50）为子女：23184 只列资本超过 £3,000 与长期住院两种不适用情形，23185 写计算子女收入时计入其 EDP；23187（p51）为子女死亡后的延续。23285–23286（p76）为长期住院后停发。
- 23180、23181 标注的 Memo DMG 3/22、06/25 另行发布，未归档。本来源用于复核 PD-640。

### SRC-813 HC 801 内政委员会 Earned Settlement 报告的政府回应（任务 205）

- 快照由统筹经用户授权归档：取自 Parliament Committees API 的文件接口 https://committees-api.parliament.uk/api/Publications/56172/Document/316721/OriginalFormat （返回 JSON，`data` 字段为 base64，解码即本 PDF），网页地址为 https://committees.parliament.uk/publications/56172/standard/pdf/ 。PDF 共 22 页（`pdfinfo`），248,662 字节，文档属性作者为 Home Affairs Committee，创建与修改时间均为 2026-12-02。
- p2 出版说明：2026-12-01 下议院下令印行，2026-12-04 发布。p4 说明委员会 Sixth Report of Session 2024–26（HC 1409）于 2026-03-13 发布，政府回应于 2026-11-30 收到，附于其后。
- 页码约定：`p<N>` 按 PDF 物理页序，逐页用 `pdftotext -f N -l N` 取，不按换页符计数。p1–p3 为封面、委员名单与出版信息，没有印刷页码；p4 起页脚印刷页码 = PDF 页序 − 3（p4 印 1，p22 印 19）。
- 结构：p4 为 Third Special Report 说明与 Appendix 1（部长 2026-11-02 致委员会主席的信，附政府咨询回应，即 SRC-001）；p5–p6 为 Appendix 2（委员会主席 2026-11-18 致部长的信）；p7–p8 为 Appendix 3（部长 2026-11-30 致委员会主席的信）；p9–p22 为 Appendix 4 政府回应：Introduction p9–p10；Recommendation 1 p11；2 p11–p12；3 p12；4 p12–p13；5 p13–p14；6 p14–p15；7 p15；8 p15–p16；9 p16–p17；10 p17；11 p18；12 p18；13 p19；14 p19–p20；15 p20；16 p21–p22；17 p22。每条先列委员会建议原文，后接 “Response:”。
- 引用格式：`Appendix 4, Recommendation N Response, p<N>`（回应正文所在页），Introduction 写 `Appendix 4, Introduction, p<N>`。
- 来源性质：Appendix 4 的 “Response” 是政府对委员会报告的正式书面回应，代表政府立场，与 SRC-001 同为 POLICY 级，不是 Immigration Rules，具体条件与生效日仍以届时的 Statement of Changes 与指引为准。各条 “Response:” 之前的 Recommendation 原文是委员会的建议，不是政府立场。Appendix 1、3 为部长信，只概括政府立场。Appendix 2 为委员会主席的信，只是提问与催促，不能作为规则依据。
- 任务 205 逐条对照 17 条回应与 Introduction 的结论见 `docs/tasks/reports/205-uk-hc801-response.md`。新登记的冲突与待定事项：PD-650（RQF6 以下医疗 / 教育过渡群体的时间条件，SRC-001 p44 与 Recommendation 4、16 Response 写法冲突）、PD-651（25 岁及以上 dependant 的保障措施与残障青年，Recommendation 8 Response）。

### SRC-814–815 Statement of Changes HC 791 及其 Explanatory Memorandum（任务 215）

- 两份快照由统筹经用户授权归档。出版页 Content API 的 `public_updated_at` 为 2026-12-10T17:39:33+00:00。SRC-814 共 24 页（`pdfinfo`），463,194 字节，PDF 创建于 2026-12-08、修改于 2026-12-10；SRC-815 共 14 页，296,256 字节，创建于 2026-12-08、修改于 2026-12-09。
- 页码约定：`p<N>` 按 PDF 物理页序，逐页用 `pdftotext -f N -l N` 取。SRC-814 的 p1–p2 为封面、p3 为版权页，都没有印刷页码；p4 起页脚印刷页码 = PDF 页序 − 3（p4 印 1，p23 印 20）；p24 为封底。SRC-815 的页脚印刷页码 = PDF 页序（p1 印 1，p14 印 14）。
- SRC-814 引用写改动条目号与插入或替换后的段落号，例如 `APP SW11, SW 21.1, p16`；Implementation 写 `Implementation, p5` 或 `p6`。SRC-815 引用写 `§5.12, p4` 这样的段落号与页码。
- SRC-814 的结构：Implementation p5–p6（2026-12-10 15:00 GMT：APP V1；2026-12-31：11A1、APP ST1、APP CS1–CS3；2027-01-01，此前已用 2027-01-01 前签发的 CoS 递交的申请按 2026-12-31 的 Rules 审理：APP SW1、SW3–SW9、SW14–SW17、APP TSL1、APP ISL1；2027-01-04：6A.1–6A.2、12.1、APP A1–A2、APP FM1–FM4、APP KOLL1–2、APP TWOV1、APP UKR1–UKR4、APP VDA1–VDA2、APP EL1、APP FIN1；2027-01-04，此前递交的申请与权利主张按 2027-01-03 的 Rules 审理：1.1–1.3、APP SUI1–SUI3；2027-01-27，此前递交的申请按 2027-01-26 的 Rules 审理：APP SW2、APP SW10–SW13、APP SO1）；Review p6–p7；Part 1 p7；Part 6A、Part Suitability、Part 11A、Part 12、Appendix A p8；Appendix FM p9；Appendix KOLL p9–p10；Appendix V p10；Appendix Visitor: TWOV p11–p12；Appendix Student、Child Student p12–p13；Appendix Skilled Worker p13–p20（APP SW1 p13；SW2–SW3 p13–p14；SW4–SW8 p14；SW9–SW10 p15–p16；SW11 p16–p17；SW12 p17–p19；SW13–SW15 p19–p20；SW16–SW17 p20）；Appendix Skilled Occupations p20；Appendix Temporary Shortage List p20–p21；Appendix ISL、Ukraine Scheme p21–p22；Appendix VDA、English Language p22；Appendix Finance p23。
- SRC-814 p18 的 SW 23A.3 表 row C 在文本抽取中重复出现两次（`pdftotext -raw`），两次内容相同：General salary £50,271，going rate 为 Appendix Skilled Occupations Tables 2 to 5。p15 的 SW 19.2(e) 原文作 “5-year qualifying ,” 与 “expires: and”，p16 的 SW 21.2(b)(i) 作 “heath”，均照录，不影响含义。
- SRC-815 的结构：§4.2 改动清单 p1–p2；§5.1–5.14 Skilled Worker 的 Earned Settlement 分阶段实施 p2–p4（§5.12–5.13 一次性机会与 28 天）；§5.15–5.20 Eritrea p4–p5；§5.21–5.26 ISL 与 TSL p5–p6；§5.27 监狱官与 Approved Premises p6–p7；§5.28–5.50 其他改动 p7–p9；§6.3–6.8 生效日 p10；§7 咨询 p10–p11；§9 影响评估 p12–p13。
- 来源性质：SRC-814 是提交议会的规则改动正文（LAW），各批按 Implementation 生效；SRC-815 是政府对同一 Statement 的说明（与 SRC-007 的 EM 同级登记为 LAW），只用于解释与交叉印证，数字、清单与日期以 SRC-814 原文为准。两份文件提到的影响评估与指引（EM §8.1、§9.3、§9.5）未随本次归档。
- 任务 215 的逐条对照、建模与待定事项见 `docs/tasks/reports/215-uk-hc791.md`。

### SRC-816 Statement of Changes HC 217（任务 225）

- 快照由统筹归档（2026-12-14）。共 78 页（`pdfinfo`），711,521 字节，PDF 创建于 2024-09-04、修改于 2025-07-14；封面写 “Ordered by the House of Commons to be printed 10 September 2024”。
- 页码约定：`p<N>` 按 PDF 物理页序，逐页用 `pdftotext -f N -l N` 取。p1 为封面、p2 为版权页，都没有印刷页码；p3 起页脚印 “Page N of 75”，印刷页码 = PDF 页序 − 2（p3 印 1，p57 印 55）。引用写改动条目号与页码，例如 `APP ISL1–ISL2, p57`；Implementation 写 `Implementation, p5`。
- Implementation 在 p4–p6。p5 的 “The following paragraphs shall take effect on 8 October 2024:” 一组含 `APP ISL1 to APP ISL2`，这组没有过渡条款；同页上一组规定以 2024-10-08 前签发的 CoS 递交的申请按 2024-10-07 的 Rules 审理，只列 APP SW3、APP SO3、APP SO6、APP GBM1、APP TWSW1。
- “Changes to Appendix Immigration Salary List”（p57）：APP ISL1 把 “2112 Biological scientists and biochemists – all jobs” 改为 “2112 Biological scientists – all jobs”；APP ISL2 把 “5235 Boat and shop builders and repairers – all jobs” 改为 “5235 Boat and ship builders and repairers – all jobs”。没有增删职业代码，further criteria（“all jobs”）与国家列不变。所以 2024-10-08 至 2025-07-21 的清单职业与 SRC-060 APP ISL1 相同，本工具按 `immigrationSalaryListHc590` 判断；本工具只按 SOC 代码、条件与国家列判断，这两处改名不影响结论。

### SRC-817 Statement of Changes HC 997 accessible（任务 225）

- 快照由统筹归档（2026-12-14），786,068 字节。页面的 `govuk:public-updated-at` 为 2025-12-09T12:45:50+00:00（页头 “Updated 9 December 2025”）；这份 Statement 于 2025-07-01 提交议会。
- `#implementation`：APP ARAP1–ARAP6 于 2025-07-01 15:00 BST 生效；其余改动于 2025-07-22 生效，以 2025-07-22 前签发的 CoS 递交的申请（以及不需要 CoS、于 2025-07-22 前递交的申请）按 2025-07-21 的 Rules 审理。
- `#changes-to-appendix-immigration-salary-list` APP ISL1：整体替换 Appendix Immigration Salary List，含表前引言（须用 removal date 前签发的 CoS）、25 行职业与 Removal date 列。与 SRC-060 APP ISL1（经 SRC-816 改名）比，新增 1232、6131 两行，其余 23 行的代码、“all jobs” 与国家列相同。与 SRC-019 快照逐行比（任务 225 核对），只差 6131 行的 Note：本文作 “registered nurse roles”，HC 1333 自 2025-11-11 起改为 “registered nurse or other registered healthcare professional roles”（SRC-716 APP ISL1，该批没有过渡条款）。

### SRC-818 Appendix Immigration Salary List 的 Content API 变更记录（任务 225）

- 快照由统筹归档（2026-12-14），12,796 字节。`first_published_at` 为 2024-04-04T11:45:43+01:00，`public_updated_at` 为 2025-11-11T12:42:52+00:00。
- `details.change_history` 共四条：2024-04-04 “New section added.”；2024-10-08 “Updated to reflect Statement of Changes HC 217”；2025-07-22 “Changes made with reference to Statement of Changes HC 997.”；2025-11-11 “Updated to reflect Statement of Changes HC 1333”。即 2024-10-08 至 2025-07-21 之间本 Appendix 没有其他修改（统筹另逐份核对 HC 334、HC 733、HC 836，都没有改本 Appendix）。引用写 `change_history, 2024-10-08 (HC 217)` 这样的日期与编号。
- HC 334（2024-11-26）的编号以 GOV.UK 出版页为准：标题为 “Statement of changes to the Immigration Rules: HC 334, 26 November 2024”（统筹核对，按 HC 344 拼出的出版页地址返回 404）；SRC-791 变更记录 2024-12-18 一条也作 “Statement of Changes HC 334”。其后各份 Statement 开篇列举此前 Statement 的段落误印为 “26 November 2024 (HC 344)”（SRC-817、SRC-716 可见，统筹核对 HC 733、HC 836 同样），不要据此改成 HC 344（任务 225 Gemini review225-1）。
- 快照的 `updated_at`（2026-12-10T15:00:15+00:00）是内容项的技术更新时间，不在变更记录里，不表示本 Appendix 有改动。

### SRC-861 BN(O) 审理指南（任务 285）

- 快照共 59 页（`pdfinfo`），605,068 字节，PDF 创建于 2026-09-09。封面写 v15.0，p6 Publication 写 "published for Home Office staff on 8 October 2026"；各页页脚仍印 "8 April 2026"，以 p6 为准。`p<N>` 按 PDF 物理页序，与页脚印刷页码相同。
- 每一版是一个新的 PDF 地址，旧地址的内容不变，每周核对看不出换版（`docs/versioning.md` §2.2）。
- **合格期**（p54–p55 Qualifying period）：申请日满 18 岁的，须在英国连续 5 年持可以定居的路线（route to settlement）的许可，最近一次许可须是 BN(O)。p54 列出 Skilled Worker、Tier 2 (General)、Global Talent、Innovator、T2 Minister of Religion、T2 Sportsperson、Representative of an Overseas Business、Tier 1 各类、UK Ancestry 和 Appendix FM 各路线（伴侣、丧偶、家暴受害者、父母、成年受养亲属、私人生活），并写明不限于这些；清单外的，去 Immigration Rules 查是不是可以定居的路线。
- **不计入**（p55）：Student（原 Tier 4）与 Youth Mobility Scheme 不是可以定居的路线；规则外许可（LOTR）不计入合格期，包括 2020-07-15 至 2021-07-19 在边境给 BN(O) 的那种。离境按 Appendix Continuous Residence（SRC-008）。
- **英语与 Life in the UK**（p55）：口语与听力至少 B1；按 Appendix KOL UK。与 SRC-020 HK 60.1、61.1 一致。
- **境外定罪**（p24）：在英国不算犯罪的行为、或境外刑罚明显更重的定罪，不自动成为拒绝理由。
- 指南没有说以前作为别的路线受养人持有的许可怎么算（PD-069）。

### SRC-862 书面问题 52172、52594、50352

- `policy-sources/2026-12-17-written-question-52172.json` → <https://questions-statements-api.parliament.uk/api/writtenquestions/questions/2026-12-11/52172?expandMember=true>
- `policy-sources/2026-12-21-written-question-52594.json` → <https://questions-statements-api.parliament.uk/api/writtenquestions/questions/2026-12-14/52594?expandMember=true>
- `policy-sources/2026-12-15-written-question-50352.json` → <https://questions-statements-api.parliament.uk/api/writtenquestions/questions/2026-12-07/50352?expandMember=true>
- 三份都由 Home Office 回答。定位写法同 SRC-037：问题号 + 回答的非空段落序号，例如 `52172, Answer ¶1`。
- **52172，Answer ¶1–2；52594，Answer ¶1**：目前预计（"current expectation"）2027 年 3 月修改 Immigration Rules，提前 12 个月通知，2028 年 3 月生效。生效后递交的定居申请都适用，现有和以后的 BN(O) 持签人一样；在那之前仍是 B1。没有给 2028 年 3 月的哪一天。
- **50352，Answer ¶1–3**：同一说法；儿童、65 岁以上和因健康原因达不到的豁免保留；改动生效前递交的，仍可用达到 B1 的资格。
- 这是预计，不是规则：SRC-020 HK 60.1 仍是 B1（PD-728）。

### SRC-863 书面问题 45761、50506

- `policy-sources/2026-11-26-written-question-45761.json` → <https://questions-statements-api.parliament.uk/api/writtenquestions/questions/2026-11-23/45761?expandMember=true>
- `policy-sources/2026-12-10-written-question-50506.json` → <https://questions-statements-api.parliament.uk/api/writtenquestions/questions/2026-12-07/50506?expandMember=true>
- **45761，Answer ¶1；50506，Answer ¶1**：BN(O) 持签人不在 Earned Settlement 框架内，不适用其中的贡献要求，包括收入和经济贡献；仍是在英国连续居留 5 年后可以申请定居。
- **50506，Answer ¶2**：以后仍须满足对定居普遍适用的强化强制要求，包括新的犯罪记录要求和 B2 英语，除非有现有豁免或保障。

### SRC-864 书面问题 41729、42557

- `policy-sources/2026-11-18-written-question-41729.json` → <https://questions-statements-api.parliament.uk/api/writtenquestions/questions/2026-11-10/41729?expandMember=true>
- `policy-sources/2026-11-19-written-question-42557.json` → <https://questions-statements-api.parliament.uk/api/writtenquestions/questions/2026-11-11/42557?expandMember=true>
- 两问都是针对获签时已经披露、已经审过的旧案。
- **41729，Answer ¶1；42557，Answer ¶1–2**：BN(O) 持签人申请定居时适用新的犯罪记录要求。犯罪时已满 18 岁、在英国被定罪的，定居申请会被拒，包括监禁与非监禁刑、社区令、有条件警告、有条件或无条件释放、罚款；普通警告（simple caution）不算。
- **41729，Answer ¶2；42557，Answer ¶3**：境外犯罪仍按现行的强制与酌情条款，但推定与 2019 年香港民主抗议有关的定罪不妨碍本来符合条件的人。
- 没有给生效日期，也没有提未满 18 岁时的犯罪（PD-729）。

### SRC-790–791 英国 Skilled Worker 子女和 row E（任务 191）

- SRC-790 的 `#lead-applicant-immigration-status` 说明在主申请人定居前已在英国出生的子女可以在没有原从属许可时按相关经济路线申请。按 SRC-004 SW 37.2(e)(ii)、SW 39.1(b)(ii)、SW 39.2(b) 和 SRC-018 CHI 4.1–4.4 判断资格及出生证件。`#parental-relationship` 说明亲子关系证据核查。指引的通用有效性清单须与 Skilled Worker 的专门例外合读。
- SRC-791 的 `public_updated_at` 与 `details.change_history[0]` 确认 Appendix Skilled Worker 仍为 2026-10-08 的 HC 584 版本。2026-12-03 对照现行 HTML 与 SRC-004 的 SW 14.1–14.5、SW 24.1–24.4、SW 37.1–41A.1，条文一致。现行 Appendix Children 的 CHI 1–4 亦与 SRC-018 一致。Statement of Changes 集合的最新一份为 HC 584，未发现 2026-11 后修改 row E 的文件。
- SRC-004 SW 24.3 row E 的一般薪资及 SOC 2010 清单与 SW 14.5(c) 全额列分开引用。SRC-050 §13.5、§22.4 确认定居递交日在过渡截止日前且满足 SW 14.5(c) 全部条件时才用过渡表。其余按 SRC-017 Tables 2、2aa、2a、3、3a、4、5。SRC-017 的 Content API 最近版本为 2025-11-11（HC 1333）。Table 3 医疗与牙科按列示工时，Table 4 按地区与薪带，Table 5 按角色、地区及全职比例。SRC-050 §13.5 对教育岗位以担保方确认的全职比例折算。

### SRC-792 Tier 2 (General) 关闭与 Skilled Worker 替代（任务 191）

- HC 813 的 Implementation（PDF 物理 pp. 4–5）规定 Part 6A 和 Appendix Skilled Worker 的相关更改于 2020-12-01 09:00 生效，保留此前申请依 2020-11-30 规则审理。SRC-050 §2 Introduction 确认 Skilled Worker 替代 Tier 2 (General)。因此，关闭日是新申请的截止点，早于截止的申请可能在随后获批。Row E 核对合格期内的 Tier 2 担保工作，合读 SRC-004 SW 21.1–21.2、SW 24.3 row E 与 SRC-008 CR 1.1。
- SRC-004 SW 24.3 row E 所列的是合格期内实际受 Tier 2 (General) 担保的 SOC 2010 职业，须按该段许可及当时的担保记录确认。A–D 各行以 Row E 不适用为条件。Row E 适用时，以当前担保职业查表，依 SW 24.4(a) 和 SW 14.4 按担保工时折算 going rate。符合过渡条件时按 SW 14.5(c) 的职业对照选 going rate。其他情形查 SRC-017 Tables 2–5，其中 Table 2 将研发经理的历史 SOC 2010 `2150` 对应到 SOC 2020 `2161`，全额 going rate 为 £40,000。
- SRC-004 SW 14.3–14.3A 与 SW 24.4(a) 规定一般薪资的每周 48 小时参考点及不均匀工时例外。SW 14.4(a)、(d) 以 37.5 小时为 ASHE going rate 的基准，并按全部实际担保工时折算，超过 48 小时仍全数计入。
- SRC-004 SW 24.4(b) 及 SRC-050 §22.5 `#assessing-salary` 末段规定休假或递交前一个月内从适用休假复工时，采用担保方确认的复工薪资。
- SRC-050 §22.5 同时要求审理时考虑休假低薪或零薪对 PAYE 记录的影响，向担保方核实休假日期，并在必要时查看更早的 PAYE 记录。支付周期问项按该口径提示。

