# 任务 166 官方来源复查

## 1. 做了什么

建议提交 `Fix: 刷新 12 月官方来源并同步美国递件与费用说明（任务 166）`（PROGRESS 2440）

- 来源与报告：`docs/SOURCES.md`、`docs/tasks/reports/166-source-refresh-dec.md`、`PROGRESS.md`。
- 美国参数与说明：`packages/policy-data/src/parameters/united-states-2026-11.ts`、`packages/engine/src/united-states-full/maintenance.ts`、`apps/web/i18n/countries/united-states.ts`。
- 回归：`packages/engine/test/united-states-full.test.ts`、`apps/web/test/united-states.test.tsx`。

复取日志开头 65 条对应的官方响应。57 条为 (a) 页面、元数据或响应差异（含四条原响应未复现的 BOE 条目），6 条为 (b) 项目范围外的正文或行政说明更新，2 条为 (c) 已建模美国流程的说明更新。65 份新文件名列于下表，对应官方 URL、SHA-256 与核对日均登记在来源表。原副本保留。附录文件名沿用各附录版本日，其余按可确认的版本日或本批抓取日命名。沿用原 SRC，未新增 PD。

英国共 24 份快照，11 月 30 日的 Immigration Rules 手册变更记录只列 Student 附录。该次 HC 584 APP ST8–ST10 启用生活费与住宿订金抵扣新额。SRC-048 `#implementation` 明定 11 月 30 日前递交者按旧规则；仓库没有 Student 生活费证明额判定、预算或相关用户文案。其余 21 份英国 HTML 只更新手册日期，2 份 API 响应只更新手册及系统时间戳。英国各附录版本仍按单页正文和 `public_updated_at` 定位。[手册变更记录](https://www.gov.uk/guidance/immigration-rules/updates) · [HC 584 实施段与修订条款](https://www.gov.uk/government/publications/statement-of-changes-to-the-immigration-rules-hc-584-3-september-2026/statement-of-changes-to-the-immigration-rules-hc-584-3-september-2026-accessible#implementation)

### 65 项对照

| # | 来源 | 类别 | 变化摘要 | 处理及新快照文件名 |
|---|---|---|---|---|
| 1 | SRC-004 | a | 只有 Immigration Rules 手册页头日期变化，所列附录正文与版本日一致。 | 刷新快照 · `2026-10-08-uk-immigration-rules-appendix-skilled-worker.html` |
| 2 | SRC-005 | a | 只有 Immigration Rules 手册页头日期变化，所列附录正文与版本日一致。 | 刷新快照 · `2026-10-08-uk-immigration-rules-appendix-long-residence.html` |
| 3 | SRC-008 | a | 只有 Immigration Rules 手册页头日期变化，所列附录正文与版本日一致。 | 刷新快照 · `2025-11-11-uk-immigration-rules-appendix-continuous-residence.html` |
| 4 | SRC-014 | a | 只有 Immigration Rules 手册页头日期变化，所列附录正文与版本日一致。 | 刷新快照 · `2026-03-26-uk-immigration-rules-appendix-english-language.html` |
| 5 | SRC-015 | a | 只有 Immigration Rules 手册页头日期变化，所列附录正文与版本日一致。 | 刷新快照 · `2025-04-09-uk-immigration-rules-appendix-kol-uk.html` |
| 6 | SRC-017 | a | 只有 Immigration Rules 手册页头日期变化，所列附录正文与版本日一致。 | 刷新快照 · `2025-11-11-uk-immigration-rules-appendix-skilled-occupations.html` |
| 7 | SRC-018 | a | 只有 Immigration Rules 手册页头日期变化，所列附录正文与版本日一致。 | 刷新快照 · `2025-11-11-uk-immigration-rules-appendix-children.html` |
| 8 | SRC-019 | a | 只有 Immigration Rules 手册页头日期变化，所列附录正文与版本日一致。 | 刷新快照 · `2025-11-11-uk-immigration-rules-appendix-immigration-salary-list.html` |
| 9 | SRC-020 | a | 只有 Immigration Rules 手册页头日期变化，所列附录正文与版本日一致。 | 刷新快照 · `2026-10-08-uk-immigration-rules-appendix-hong-kong-british-national-overseas.html` |
| 10 | SRC-021 | a | 只有 Immigration Rules 手册页头日期变化，所列附录正文与版本日一致。 | 刷新快照 · `2026-08-03-uk-immigration-rules-appendix-global-talent.html` |
| 11 | SRC-022 | a | 只有 Immigration Rules 手册页头日期变化，所列附录正文与版本日一致。 | 刷新快照 · `2026-08-03-uk-immigration-rules-appendix-settlement-family-life.html` |
| 12 | SRC-023 | a | 只有 Immigration Rules 手册页头日期变化，所列附录正文与版本日一致。 | 刷新快照 · `2026-04-08-uk-immigration-rules-appendix-settlement-protection.html` |
| 13 | SRC-024 | a | 只有 Immigration Rules 手册页头日期变化，所列附录正文与版本日一致。 | 刷新快照 · `2026-10-08-uk-immigration-rules-appendix-fm-family-members.html` |
| 14 | SRC-025 | a | 只有 Immigration Rules 手册页头日期变化，所列附录正文与版本日一致。 | 刷新快照 · `2026-03-26-uk-immigration-rules-appendix-koll.html` |
| 15 | SRC-026 | a | 只有 Immigration Rules 手册页头日期变化，所列附录正文与版本日一致。 | 刷新快照 · `2026-08-03-uk-immigration-rules-appendix-uk-ancestry.html` |
| 16 | SRC-027 | a | 只有 Immigration Rules 手册页头日期变化，所列附录正文与版本日一致。 | 刷新快照 · `2026-08-03-uk-immigration-rules-appendix-innovator-founder.html` |
| 17 | SRC-028 | a | 只有 Immigration Rules 手册页头日期变化，所列附录正文与版本日一致。 | 刷新快照 · `2026-10-08-uk-immigration-rules-appendix-private-life.html` |
| 18 | SRC-029 | a | 只有 Immigration Rules 手册页头日期变化，所列附录正文与版本日一致。 | 刷新快照 · `2026-08-03-uk-immigration-rules-part-8-family-members.html` |
| 19 | SRC-034 | a | 只有 Immigration Rules 手册页头日期变化，GR 条文与版本日未变。 | 刷新快照 · `2026-08-03-uk-immigration-rules-appendix-graduate.html` |
| 20 | SRC-034 | a | 仅父级手册的 public_updated_at 与响应 updated_at 更新，单页 public_updated_at、变更历史及正文一致。 | 刷新快照 · `2026-08-03-uk-immigration-rules-appendix-graduate-content-api.json` |
| 21 | SRC-035 | a | 只有 Immigration Rules 手册页头日期变化，HPI 条文与版本日未变。 | 刷新快照 · `2026-08-03-uk-immigration-rules-appendix-high-potential-individual.html` |
| 22 | SRC-035 | a | 仅父级手册的 public_updated_at 与响应 updated_at 更新，单页 public_updated_at、变更历史及正文一致。 | 刷新快照 · `2026-08-03-uk-immigration-rules-appendix-high-potential-individual-content-api.json` |
| 23 | SRC-051 | b | HC 584 改 ST 12.3(a) 伦敦月额 £1,529 → £1,570、(b) 伦敦外月额 £1,171 → £1,203、ST 12.4 订金抵扣上限 £1,529 → £1,570。 | 刷新，来源备注记录生效与过渡 · `2026-11-30-uk-immigration-rules-appendix-student.html` |
| 24 | SRC-053 | a | 只有 Immigration Rules 手册页头日期变化，FM-SE 证据条文与版本日未变。 | 刷新快照 · `2026-03-26-uk-immigration-rules-appendix-fm-se.html` |
| 25 | SRC-063 | b | 页面更改时间戳及内嵌 191 审理进度横幅（Direction 122）；首申签证资格及 ATO 正文 JSON 一致。 | 刷新，来源备注记录审理进度 · `2026-12-01-au-immi-191-regional-provisional.html` |
| 26 | SRC-082 | c | I-829 公布 11/30/26 版和过渡截止日。相关资讯更新为 I-90 续卡的 36 个月延长说明。 | 刷新，更新 I-829 纸质递交说明 · `2026-12-01-us-i829.html` |
| 27 | SRC-091 | a | LRC 编纂版页首核至 11 月 27 日，编纂版本和法条一致。 | 刷新快照 · `2026-06-12-ie-ina-1956-revised-checked-2026-11-27.html` |
| 28 | SRC-091 | a | PDF 逐页抽取，唯一文字差异为首部核至 11 月 27 日，编纂版本和页码一致。 | 刷新快照 · `2026-06-12-ie-ina-1956-revised-checked-2026-11-27.pdf` |
| 29 | SRC-091 | a | eISB 全站页首更新到 11 月 27 日与 S.I. 601/2026；该法修订表一致。 | 刷新快照 · `2026-12-01-ie-isb-directory-ina-1956.html` |
| 30 | SRC-109 | a | 公共信息栏从叙利亚籍入籍研究换成 CIC 2027 活动宣传，定居正文一致。 | 刷新快照 · `2026-12-01-de-bamf-niederlassen.html` |
| 31 | SRC-109 | a | 同一公共信息栏换为 CIC 2027 活动宣传，蓝卡正文一致。 | 刷新快照 · `2026-12-01-de-bamf-blaue-karte.html` |
| 32 | SRC-426 | a | 站点导航加 Zukunft der Rente，Regelbedarf 表与文章文字一致。 | 刷新快照 · `2026-12-01-de-bmas-regelbedarf.html` |
| 33 | SRC-233 | a | 全站新增 RegRoom 账户故障横幅，费用复核提案的发布说明一致。 | 刷新快照 · `2024-09-19-nz-mfr-cris-immigration-fees-checked-2026-12-01.html` |
| 34 | SRC-234 | a | 全站新增同一 RegRoom 横幅，入籍费影响评估的发布说明一致。 | 刷新快照 · `2026-06-17-nz-mfr-cris-citizenship-fees-2026-checked-2026-12-01.html` |
| 35 | SRC-264 | b | IRCC 费用表按已公告日期切换 inadmissibility、恢复身份和 IEC 金额；本项目计算的 PR、公民身份和生物识别等费率一致。 | 刷新，更新费用表备注 · `2026-12-01-ca-fee-list.html` |
| 36 | SRC-264 | b | 费用变更页将同批涨费用语改为已经生效；调整金额沿用上版公告。 | 刷新，更新费用生效备注 · `2026-12-01-ca-fee-changes.html` |
| 37 | SRC-275 | a | 站点页脚的政府标识与导航标题消失，配偶担保入口正文一致。 | 刷新快照 · `2026-12-01-ca-quebec-family.html` |
| 38 | SRC-275 | a | 站点页脚的政府标识与导航标题消失，子女担保入口正文一致。 | 刷新快照 · `2026-12-01-ca-quebec-child.html` |
| 39 | SRC-275 | a | 站点页脚的政府标识与导航标题消失，受理限额正文一致。 | 刷新快照 · `2026-12-01-ca-quebec-sponsor-cap.html` |
| 40 | SRC-275 | a | 站点页脚的政府标识与导航标题消失，收入计算正文一致。 | 刷新快照 · `2026-12-01-ca-quebec-family-income.html` |
| 41 | SRC-275 | a | 站点页脚的政府标识与导航标题消失，配偶担保资格正文一致。 | 刷新快照 · `2026-12-01-ca-quebec-family-eligibility.html` |
| 42 | SRC-275 | a | 站点页脚的政府标识与导航标题消失，配偶担保递交正文一致。 | 刷新快照 · `2026-12-01-ca-quebec-family-undertaking.html` |
| 43 | SRC-275 | a | 站点页脚的政府标识与导航标题消失，子女担保资格正文一致。 | 刷新快照 · `2026-12-01-ca-quebec-child-eligibility.html` |
| 44 | SRC-275 | a | 站点页脚的政府标识与导航标题消失，子女担保递交正文一致。 | 刷新快照 · `2026-12-01-ca-quebec-child-undertaking.html` |
| 45 | SRC-275 | a | 站点页脚的政府标识与导航标题消失，配偶承诺期限正文一致。 | 刷新快照 · `2026-12-01-ca-quebec-family-duration.html` |
| 46 | SRC-275 | a | 站点页脚的政府标识与导航标题消失，配偶关系条件正文一致。 | 刷新快照 · `2026-12-01-ca-quebec-family-relationship.html` |
| 47 | SRC-275 | a | 站点页脚的政府标识与导航标题消失，子女关系条件正文一致。 | 刷新快照 · `2026-12-01-ca-quebec-child-relationship.html` |
| 48 | SRC-276 | a | 站点页脚的政府标识与导航标题消失，MIFI 受理规则正文一致。 | 刷新快照 · `2026-12-01-ca-quebec-reception.html` |
| 49 | SRC-298 | b | 11/30/26 版 p1 明确特定条件居民子女或前配偶未列入主投资者表时须单独递交，p6 Part 6 调整子女邮寄地址填法。 | 刷新，更新表格说明备注 · `2026-11-30-us-i829instr.pdf` |
| 50 | SRC-316 | c | 11/30/26 版表更新 EB-5 请愿费用，另列区域中心分财政年度的年费及 I-956 系列收费；建模中的申请费金额已按 SRC-318 分期。 | 刷新，更新费用出处及政策说明 · `2026-11-30-us-g1055.pdf` |
| 51 | SRC-321 | a* | 原日志出现 BOE 共同响应指纹，复取 RD 1004/2015 正文与旧版一致（markup-only）。 | 刷新快照 · `2026-12-01-es-rd1004.html` |
| 52 | SRC-322 | a* | 同一 BOE 指纹；复取 Orden JUS/1625/2016 正文一致（markup-only）。 | 刷新快照 · `2026-12-01-es-orden-jus1625.html` |
| 53 | SRC-326 | a | 第 115、122、123 条交叉引用处链接边界移动，条文文字连读一致。 | 刷新快照 · `2026-12-01-es-ley31-2022.html` |
| 54 | SRC-329 | a* | 同一 BOE 指纹；复取 Orden PRE/1490/2012 与旧快照逐字节相同。 | 刷新快照 · `2026-12-01-es-orden-pre1490.html` |
| 55 | SRC-338 | b | 原公报分析栏增加 RD 1074/2026 境外大学学历认可程序链接，RD 1155/2024 正文一致。 | 刷新，来源备注加入新法规交叉引用 · `2026-12-01-es-publicacion-reglamento.html` |
| 56 | SRC-346 | a* | 同一 BOE 指纹；复取西法国籍协定适用指令正文一致（markup-only）。 | 刷新快照 · `2026-12-01-es-convenio-francia-instruccion.html` |
| 57 | SRC-380 | a | eISB 全站页首日期和最新 S.I. 号更新；入籍费用法规索引条目一致。 | 刷新快照 · `2026-12-01-ie-nat-fees-index.html` |
| 58 | SRC-383 | a | LRC 页首核至 11 月 27 日，6 月 15 日的编纂版本和条文一致。 | 刷新快照 · `2026-12-01-ie-immigration-act.html` |
| 59 | SRC-390 | a | eISB 全站页首日期和最新 S.I. 号更新；自由流动法规索引条目一致。 | 刷新快照 · `2026-12-01-ie-eu-548-index.html` |
| 60 | SRC-402 | a | LRC 页首核至 11 月 27 日，8 月 20 日的编纂版本和条文一致。 | 刷新快照 · `2026-12-01-ie-housing-revised.html` |
| 61 | SRC-407 | a | eISB 全站页首日期和最新 S.I. 号更新；就业许可法的修订索引一致。 | 刷新快照 · `2026-12-01-ie-permit-act-index.html` |
| 62 | SRC-407 | a | eISB 全站页首日期和最新 S.I. 号更新；就业许可条例的索引条目一致。 | 刷新快照 · `2026-12-01-ie-permit-regs-index.html` |
| 63 | SRC-502 | a | 两个页脚分隔符在单竖线与双竖线间切换。复取正文一致，按分隔符重算精确复现原报警哈希。 | 刷新快照 · `2026-12-01-my-lom-federal-constitution-page.html` |
| 64 | SRC-507 | a | 马来文页首 sfcd-date 出现服务器时钟，Permit Masuk 正文一致。 | 刷新快照 · `2026-12-01-my-imi-permit-masuk-ms.html` |
| 65 | SRC-509 | a | 同一马来文时钟，配偶新申请材料清单一致。 | 刷新快照 · `2026-12-01-my-imi-spouse-new-application-ms.html` |

\* SRC-321、322、329、346 四个不同 BOE 文书在原日志中有同一个新正文哈希。重新取得各文书的有效正文，与各自旧件等同。原日志只有指纹，无法还原当时返回文本，暂按站点响应差异归类。

### 涉及现有输出的两项

- **SRC-082，Form I-829 → Edition Date。** 11/30/26 版与 01/20/25 版有过渡期。USCIS 明定自 2027-01-04 起只接受新版。把三个值登记为 `i829FormEdition`，投资条件居民的 `C17-I829-PAPER` 双语说明写明分界并链接表格页。表格版本是递件说明，现有纸质渠道判定和路径日期沿用原判断。测试 `task 166: I-829 paper filing explains the official edition transition`。SRC-298 新指南 p1 的亲属分别递件、p6 的子女邮寄地址属于本项目未收集的表格事实，登记来源备注。[I-829 表格页](https://www.uscis.gov/i-829)
- **SRC-316，G-1055 11/30/26 版 pp2–3、18、27、32，及 SRC-318，91 FR 61940 DATES、61984–61985。** 新版 G-1055 公布的 I-526、I-526E（含首次递交的诚信基金费及修订费）、I-829 费率已在 `eb5Fees` 以 2026-11-30 为分界登记。政策页将这些申请费按邮戳适用写清，并说明区域中心另有按财政年度缴交的年费。本项目仅计算申请人费用，I-956 系列及区域中心年费是其他主体的费用。更新 fee 与 N-336 的版次、页码。双语渲染测试 `task 166: the EB-5 policy note distinguishes postmarks and annual regional center fees`，原金额回归 `EB-5 fee switch uses filing date; new regional initial fee is $7,850 + $1,100`。[G-1055](https://www.uscis.gov/sites/default/files/document/forms/g-1055.pdf) · [最终规则](https://www.federalregister.gov/documents/full_text/text/2026/09/30/2026-20016.txt)

## 2. 怎么验证的

- `node packages/policy-data/scripts/check-sources.mjs` 使用原脚本，在临时核对目录读取原快照、新快照与工作树登记。全量结果 **669 unchanged / 1 changed / 283 markup-only / 0 register mismatch / 51 fetch failed（0 retired）/ 45 dynamic**，退出码 1。任务清单内 **0 条**内容变化。唯一剩余的 SRC-266 Dubai 警证页在原 65 条之外，全量复跑收到与登记不同的正文指纹，其后以同一请求头独立复取两次均与旧快照逐字节一致，未重现该次响应。[SRC-266 官方原文](https://sps.dubaipolice.gov.ae/wps/wcm/connect/DubaiPolice_en/DubaiPolice/Our-Services/Good-Conduct-Certificate?presentationtemplate=DubaiPolice_Design_2_0/details)
- 另用同一脚本的 `checkEntry` 逐条复跑本任务 65 份，结果 **34 unchanged / 30 markup-only / 1 changed**。SRC-502 的一条变化由其两处页脚分隔符从双竖线变成单竖线精确复现，归一化后 SHA-256 与原日志及本次单项报警均一致。其余 64 份完成联网比较，65 份登记的 URL、文件名及 SHA-256 均通过核对。

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码 0。error-report 3 项、policy-data 67 项、engine 6,832 项（另 1 项跳过）、game 1,632 项、web 2,654 项及仓库脚本 34 项通过。
- `pnpm --filter web build` 退出码 0，生成 84 个静态页面，回读美国政策页产物。8 个交付文件的新增内容及文件名通过敏感信息检查，`git diff --check` 通过。

- 以开工时同指向 `5cd64678` 的 HEAD 与 `origin/main` 为基线。运行代码差异只涉及美国纸申说明、EB-5 政策文案与相应出处及参数展示。完成时 `origin/main` 到 `f118aa57`，这段区间只改依赖锁文件与进度。其他国家的引擎、参数和界面代码无差异。

## 3. 没做或没验证的

- e2e 由统筹执行。原日志从第二节开始的告警留给其他任务。
- 快照库符号链接拒绝写入。65 份文件已放在 `<scratchpad>/task-166-sources/`，上表是交接清单，由统筹复制到私有快照库。

## 4. 发现与建议

- BOE 历史报警四项可在下一轮用响应标题排查共有指纹。当前正文已逐项对照。
- 马来西亚移民局已登记的 sfcd-date 过滤覆盖英文月份。这次马来文页面输出马来语月份，仍会触发时钟变化。联邦宪法页的两处页脚分隔符也可能再次触发核对。
