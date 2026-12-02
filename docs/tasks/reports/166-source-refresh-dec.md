# 任务 166 官方来源复查

## 1. 做了什么

建议提交 `Fix: 刷新 12 月官方来源并同步美国递件与费用说明（任务 166）`（PROGRESS 2440）

- 来源与报告：`docs/SOURCES.md`、`docs/tasks/reports/166-source-refresh-dec.md`、`PROGRESS.md`。
- 美国参数与说明：`packages/policy-data/src/parameters/united-states-2026-11.ts`、`packages/engine/src/united-states-full/maintenance.ts`、`apps/web/i18n/countries/united-states.ts`。
- 回归：`packages/engine/test/united-states-full.test.ts`、`apps/web/test/united-states.test.tsx`。

复取日志开头 65 条对应的官方响应。57 条为 (a) 页面、元数据或响应差异（含四条原响应未复现的 BOE 条目），5 条为 (b) 项目范围外的正文或行政说明更新，3 条为 (c) 触及已建模美国流程（含 SRC-298 在首轮审核后重新分类）。65 份新文件名列于下表，对应官方 URL、SHA-256 与核对日均登记在来源表。原副本保留。附录文件名沿用各附录版本日，其余按可确认的版本日或本批抓取日命名。沿用原 SRC，未新增 PD。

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
| 49 | SRC-298 | c | 11/30/26 版 p1 明确特定条件居民子女或前配偶未列入主投资人表时须单独递交。物理 p6 Part 4, Items 7.a–7.h 调整子女邮寄地址填法。 | 刷新并按 SRC-318 修正已建模的家属单独递交窗口 · `2026-11-30-us-i829instr.pdf` |
| 50 | SRC-316 | c | 11/30/26 版表更新 EB-5 请愿费，物理 p19 新列 I-527。区域中心另有分财政年度的年费及 I-956 系列收费。 | 补 I-527 费及修订表格区别，处理未填邮戳且跨生效日的费用 · `2026-11-30-us-g1055.pdf` |
| 51 | SRC-321 | a* | 原日志出现 BOE 共同响应指纹，复取 RD 1004/2015 正文与旧版一致（markup-only）。 | 刷新快照 · `2026-12-01-es-rd1004.html` |
| 52 | SRC-322 | a* | 同一 BOE 指纹；复取 Orden JUS/1625/2016 正文一致（markup-only）。 | 刷新快照 · `2026-12-01-es-orden-jus1625.html` |
| 53 | SRC-326 | a | 第 115、122、123 条交叉引用处链接边界移动，数个链接改指第 117 条，条文文字连读一致。 | 刷新快照 · `2026-12-01-es-ley31-2022.html` |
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

### 涉及现有输出的来源

- **SRC-082，Form I-829 → Edition Date。** 11/30/26 版与 01/20/25 版有过渡期。USCIS 明定自 2027-01-04 起只接受新版。把三个值登记为 `i829FormEdition`，投资条件居民的 `C17-I829-PAPER` 双语说明写明分界并链接表格页。表格版本是递件说明，现有纸质渠道判定和路径日期沿用原判断。测试 `task 166: I-829 paper filing explains the official edition transition`。SRC-298 新指南 p1 的家属分别递件触及已收集事实，时间修正见下方审核修正。物理 p6 Part 4, Items 7.a–7.h 的子女邮寄地址只登记来源。[I-829 表格页](https://www.uscis.gov/i-829)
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

## 审核修正（review166-1）

### 1. 做了什么

建议提交 `Fix: 修正美国 EB-5 家属递交期限与费用判定（review166-1）`（PROGRESS 2441）。

- 答卷与政策页：`apps/web/i18n/countries/united-states-form.ts`、`apps/web/i18n/countries/united-states.ts`、`apps/web/lib/united-states-fields.ts`。
- 引擎与参数：`packages/engine/src/united-states.ts`、`packages/engine/src/united-states-full/index.ts`、`packages/engine/src/united-states-full/fees.ts`、`packages/engine/src/united-states-full/types.ts`、`packages/policy-data/src/parameters/united-states-2026-11.ts`。
- 回归：`packages/engine/test/united-states.test.ts`、`packages/engine/test/united-states-full.test.ts`、`apps/web/test/united-states.test.tsx`、`apps/web/test/fixtures/united-states-review166-main.json`、`packages/policy-data/test/sources.test.ts`。
- 登记与交接：`docs/SOURCES.md`、`docs/pending-details.md`、`docs/tasks/reports/166-source-refresh-dec.md`、`PROGRESS.md`。

I-829 家属单独递交自规则生效日起复用投资人的纸件递交窗口，缺投资人取得条件居留的日期则为 `UNKNOWN`。生效前沿用 `origin/main`。EB-5 邮戳留空且从评估日到预计收件日跨费率生效日时，费用项为 `UNKNOWN`，并列两档及邮戳依据。修订问题限定到区域中心 EB-5 的指定表格，区分 I-526E 和 I-527。I-527 按已知表格和适用邮戳报价。旧链接生效前的通用修订答案沿用旧费，进入新费期间后须确认表格。已修正对照表第 49、50、53 项，并把第 49 项归入已建模规则变更。

#### 91 FR 61940–61985 全文对照

逐节核对 I–V 的说明、附表及最后两页的成文修订，用 G-1055 新旧版和 I-829 新指南交叉核对。修订指令只改 8 CFR 106.2 所列 EB-5 费用与 8 CFR 216.6(a)(1)(ii) 的衍生家属规则，并更新 Part 106 授权引文、将原 106.2(d) 顺延为 (e)。下表列出触及现有检查、政策说明或相关边界的条款。[联邦公报 PDF 全文](https://www.govinfo.gov/content/pkg/FR-2026-09-30/pdf/2026-20016.pdf)

| SRC-318 定位 | 与现有模型的交点 | 处理 |
|---|---|---|
| 61940 DATES，61941 I.C.1，61942–61943 Table 1，61956 IV.D.3 | 2026-11-30 生效，新费适用于该日及之后邮戳。旧档使用 Moody 判决后执行的费率。对早先支付的 2024 费率，DHS 未设置退款。 | 维持旧、新档原金额，增加无邮戳的跨档提示。明确邮戳和同侧收件对照 `origin/main`。历史退款与 2024／2025 的法院过渡不在本次建模范围。 |
| 61952 III.D，61984 §106.2(d)(2)(i)、(iv) | I-526 首次费 USD 7,615 已含技术费 USD 75。 | 核对已有新档与旧档 USD 3,675。跨档时列两档，技术费已计入表格金额。 |
| 61943 Table 1，61952–61953 III.D–E，61984 §106.2(d)(1)、(2)(ii)–(iv) | I-526E 首次费 USD 7,850 已含技术费 USD 75，另加诚信基金费 USD 1,100。I-526E 修订费 USD 7,775。G-1055 p18 明列两种附加费只在首次递交适用。 | 首次合计 USD 8,950，旧档合计 USD 4,675。确认 I-526E 修订后按旧档 USD 3,675 或新档 USD 7,775。 |
| 61956–61958 IV.E.1，61984 Table 21 与 §106.2(d)(3) | I-527 是新设的特定旧版 I-526 修订，用于区域中心终止或 NCE／JCE 被取消资格之后按 INA §203(b)(5)(M) 主张延续资格。G-1055 物理 p19 金额 USD 10,330，表格行标题末尾误印 I-527。 | 费用根据实际所选表格。适用对象按成文条款。旧快照和 Table 21 确认为新表；生效日前该表费率待确认，不把 Table 1 的比较基数当作可递交的零费率。DHS 未给 I-527 减免或减费，沿用职业申请费用减免判定。 |
| 61957–61958 IV.E.1，61958 IV.E.2，61961 IV.F | I-527 保留原优先日。书面通知后适用法定期限及个案延期。资金来源、就业、新投资或重新关联、失去条件身份后的救济均有个案边界。DHS 未在本文进一步明确 TEA 等补救细节。 | I-527 入口用于费用。原优先日继续由用户填写，既有 EB-5 本金、项目、就业、I-829 证据检查沿用已录入事实。缺证据仍按 PD-264、PD-278 待确认。留待 USCIS 细化的个案补救不由本规则推算。 |
| 61942 Table 1，61984 §106.2(d)(4) | I-829 旧费 USD 3,750，新费 USD 5,000。 | 跨档缺邮戳列两档。I-829 只收纸件和版本过渡见 SRC-082，依旧按工作日收件。 |
| 61958–61959 IV.E.2，61985 §216.6(a)(1)(ii) 与 (A)–(D) | 未随投资者递交的合资格家属沿用投资人窗口。投资人死亡时，成文 (A) 允许分别递交或纳入一份，同样沿用窗口。年满 21 岁或已结婚的子女及合资格前配偶的纳入或单独递交参见 (B)–(C)。投资人未递交时按 (D) 原本应适用的窗口。序言提到死亡时分别递交，成文 (A) 有合并选择。 | 已有是否单独递交及主投资人条件居留日期足以判窗口，计算复用 90 天、纸件工作日和现有迟交个案出口。死亡、未递交、子女婚龄及前配偶关系事实会影响所用表格或证据，现有答卷只评估录入的单份家属递交时间。 |
| 61983–61984 V.J 与 Table 21，SRC-298 I-829 Instructions 11/30/26 | I-829 修订及 I-527 是本规则的信息收集变化。新版 I-829 p1 还提醒单独递交时附主投资人的 I-829 相关 I-797。物理 p6 `Part 4, Items 7.a–7.h` 要求子女邮寄地址与 Part 2 所填地址不同时才填。 | 修正来源及对照表定位。地址字段属于 USCIS 填表资料。 |
| 61959–61960 IV.E.3，61984–61985 §106.2(a)(66)–(70)、(d)(5)–(9) | I-956 指定与修订、I-956F 项目申请与修订、I-956G 年度申报与补充、I-956H 人员证明、I-956K 推广人登记收费。I-956F 与投资人项目证据有关。 | C31 投资项目继续核对项目递交事实。表格费用由中心、商业主体或相关人员承担。 |
| 61952–61953 III.E，61960–61961 IV.F，61985 §106.2(d)(10) | 区域中心诚信基金年费、人数计法、线上缴费、逾期加收、撤销指定及复核。G-1055 pp2–3 按财政年度列标准，FY 2027 为 USD 20,000／10,000，FY 2028 起为 USD 22,000／11,000，低档适用于上一财政年末不超过 20 名合计投资人的中心。 | 保留政策页的年度缴费提示。组织年费及罚款不计入个人预算，撤销指定后的个人资格仍依个案证据处理。 |
| 61943 II.A，61945 II.D，61954 IV.C，61975 V.B | 序言重述本金、TEA／基础设施、就业和区域中心背景。另有资格与生物识别提案。 | 本金门槛与调整日期、创造岗位门槛、区域中心间接就业限制、预留名额、排期及调整身份继续使用各自的法律来源。提案和成本假设只用于说明规则背景。 |
| 61944 II.B，61954–61956 IV.C–D，61962–61983 V.A–I，61984 修订指令 1–2 | 收费来源、审理目标、成本和小实体分析、授权引文，以及原 §106.2(d) 改编号。 | 序言指标不是个案核准日期。I-907、I-485、领馆、入籍、费用减免通则及 H.R. 1 费率没有金额或适用规则变动。 |

### 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码 0。error-report 3 项、policy-data 68 项、engine 6,836 项、game 1,632 项、web 2,667 项及仓库脚本 34 项通过，engine 另有 1 项既有跳过。
- `pnpm --filter web build` 退出码 0，生成 84 个静态页面，回读美国政策页的 I-829 生效参数、I-527 金额和双语邮戳说明。改动文件及新增内容通过敏感信息检查，`git diff --check` 通过。
- 从 `origin/main` 的 `f118aa57` 导出源码，用原编码和结果入口生成 12 条旧链接及基线。回归比较两阶段状态及日期、每项检查的状态和费用说明，差异限于生效后的家属窗口、无邮戳跨档及旧链接的修订表格待确认。
- 定向 Vitest 回归通过 4 项美国引擎测试及 13 项网页测试。覆盖窗口未开始、法定最后一日的纸件顺延、迟交理由、缺投资人日期、费率边界、I-527、I-526E、新旧链接和双语文案。来源登记另有 p6 定位断言。
- `pdftotext`、`pdftoppm` 回读 I-829 p6、G-1055 p19 及最终规则 Table 1、Table 21。用 `pdfinfo` 与 `shasum -a 256` 核对官方全文 PDF 的页数和登记哈希。官方全文 PDF `2026-09-30-us-fr-2026-20016-eb5-fee-rule.pdf` 与原 TXT 已归档至私有快照库。

### 3. 没做或没验证的

- e2e 和浏览器验收由统筹执行。Git 暂存、提交和推送由统筹办理。

### 4. 发现与建议

- 英国 Student 资金证明与预算尚未建模。若后续纳入，需按递交日区分伦敦与伦敦外生活费，并同步处理住宿订金可抵扣额度及旧案过渡。定位 SRC-048 `#implementation`、HC 584 APP ST8–ST10。[Home Office 手册变更记录](https://www.gov.uk/guidance/immigration-rules/updates)
- BOE 的 SRC-326 文字一致，链接目标变化已补记到第 53 项。

## 审核修正（review166-2）

### 1. 做了什么

- `Fix: 按各表邮戳判定 EB-5 费用（review166-2）`（PROGRESS 2442）。文件为 `packages/engine/src/united-states-full/{fees,types}.ts`、`packages/engine/test/united-states-full.test.ts`、`apps/web/{i18n/countries/united-states-form.ts,lib/united-states-fields.ts,test/united-states.test.tsx}`、`docs/pending-details.md`、`PROGRESS.md`。I-526、I-526E 首次与修订、I-527、I-829 共用费用择档逻辑。有该表邮戳则直接择档。未填邮戳时，评估日或该表预计收件日在生效日及之后，且两档不同，费用为 `UNKNOWN` 并列出两档。I-527 列明生效前无该表费率。EB-5 与 I-485 同时评估时，旧问卷的通用日期继续用于 I-485，新日期字段专用于 EB-5 表格。另表的实际收件日和计划递交日均不参与 EB-5 择档。依据 SRC-318，91 FR 61940 DATES、61942–61943 Table 1、61984 8 CFR 106.2(d)(2)–(4)，以及 SRC-316 G-1055 pp18–19、27。[联邦公报 PDF](https://www.govinfo.gov/content/pkg/FR-2026-09-30/pdf/2026-20016.pdf)
- `Docs: 补登记 SRC-318 官方 PDF 快照（review166-2）`（PROGRESS 2443）。文件为 `docs/SOURCES.md`、`packages/policy-data/test/check-sources.test.mjs`、`docs/tasks/reports/166-source-refresh-dec.md`、`PROGRESS.md`。一级来源表补齐已归档 PDF 的文件名和 SHA-256，来源备注和首轮报告更新归档状态。

### 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码 0。error-report 3 项、policy-data 69 项、engine 6,957 项、game 1,632 项、web 2,668 项及仓库脚本 34 项通过。engine 另有 1 项既有跳过。
- `pnpm --filter web build` 退出码 0，生成 84 个静态页面，包含美国问卷与结果页。`git diff --check` 和 `node scripts/check-sensitive.mjs --all` 均通过。
- 费用回归覆盖 5 种表格或递交情形 × 4 种邮戳输入 × 3 种评估日 × 有无另表收件日，共 120 组。另验证 I-485 的延期计划和独立邮戳、I-527 双语题目和分享回读，以及 12 条来自 `origin/main`（`f118aa57`）的旧链接。旧链接的两阶段状态、日期及费用对照只放行已审核的差异。
- `pdfinfo` 确认归档 PDF 为 46 页。通过 `parseRegister` 回读两条 SRC-318 条目，并重算 TXT 和 PDF 的 SHA-256，两者均与一级来源表一致。

### 3. 没做或没验证的

- 浏览器验收、e2e、Git 暂存与提交由统筹执行。
- 同时评估 EB-5 与 I-485 的旧答卷若曾将 EB-5 邮戳填在通用日期栏，需在单独的 EB-5 日期栏填写该邮戳。

### 4. 发现与建议

- 英国 Student 资金证明风险仍在模型范围外。HC 584 改动伦敦和伦敦外生活费及住宿订金抵扣上限，生效日前已递交的申请适用旧标准，现有模型未计算这三项。见 SRC-048 实施条款及 APP ST8–ST10、SRC-051 ST 12.3–12.4。[HC 584 实施条款](https://www.gov.uk/government/publications/statement-of-changes-to-the-immigration-rules-hc-584-3-september-2026/statement-of-changes-to-the-immigration-rules-hc-584-3-september-2026-accessible#implementation)
- I-527 可另补适用场景提示，包括区域中心被终止指定或 NCE／JCE 被取消资格后符合条件的旧版 I-526 申请人。见 SRC-318，91 FR 61984，8 CFR 106.2(d)(3)。

## 审核修正（review166-3）

### 1. 做了什么

- **建议的 commit** `Fix: 统一 EB-5 邮戳并分开美国申请方式的日期（review166-3）`（PROGRESS 2444）。
- I-526、I-526E 首次与修订、I-527 在境内调整和领馆程序中都读取 `eb5FilingOn`。I-485 递交或邮戳与 I-829 邮戳分别采集。两档都可能适用且该份请愿邮戳缺失时，费用为 `UNKNOWN`。补了 I-527 双语适用提示，说明区域中心被终止指定，或 NCE／JCE 被取消资格后，符合条件的旧版 I-526 投资人可申请保留资格。依据 SRC-318，91 FR 61940 DATES、61984 的 8 CFR 106.2(d)(2)–(4)。[联邦公报](https://www.govinfo.gov/content/pkg/FR-2026-09-30/pdf/2026-20016.pdf)
- 预计 I-485 核准日与预计领馆裁决日分别保存。检查了基础请愿收件日、I-485 收件与待决日期、雇主转换及 I-693 日期、NVC 开放日和领馆面谈等日期的显隐与传入引擎的值。已获 NVC 授权时，开放日留在本机供以后参考。共享的基础请愿日期沿用原义。隐藏的日期和入境暂停答项保留在本机。比较页按更改后的日期评估原有本机答项，分享只携带当前方法和评估日期适用的答项。相关阶段见 SRC-309，7 USCIS-PM A.6(C)(4)–(5)，SRC-312，I-693 Instructions 与 8 USCIS-PM B.9，SRC-652，9 FAM 504.11-2(A)、504.11-4(B)–(C)，以及 SRC-280 §6(a)、§8(c)。
- 为会随年度调整的 H.R. 1 费用拆分独立日期字段。递交日现适用的费用与两项触发例外见 review166-4。FY2027 费率见 SRC-319，91 FR 62541–62542，公告编号 2026-20187。[联邦公报](https://www.federalregister.gov/documents/full_text/html/2026/10/01/2026-20187.html)
- 文件为 `packages/engine/src/index.ts`、`packages/engine/src/united-states-full/{admission,fees,index,petition,types}.ts`、`packages/engine/test/united-states-full.test.ts`、`apps/web/lib/united-states-{draft,fields,module,whatif}.ts`、`apps/web/i18n/countries/united-states-form.ts`、`apps/web/test/united-states{,-game}.test.tsx`、`apps/web/test/fixtures/united-states-review166-3-main.json`、`docs/pending-details.md`、本报告与 `PROGRESS.md`。

### 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码 0。error-report 3 项、policy-data 69 项、engine 7,053 项、game 1,632 项、web 2,688 项及仓库脚本 34 项通过。engine 另有 1 项既有跳过。
- `pnpm lint && pnpm typecheck && pnpm --filter web build` 在最终工作树通过，生成 84 个静态页面，回读了美国问卷、结果与比较页产物。`git diff --check` 与 `node scripts/check-sensitive.mjs --all` 通过，另检查了新增夹具及其中 7 条解码链接。
- 将 `origin/main`（`f118aa57`）导出到隔离目录，用原版本生成 7 组旧草稿与旧链接。对照两阶段状态、日期、各项检查状态、EB-5 费用及适用的 H.R. 1 费用。旧混合答卷缺独立 EB-5 邮戳且跨档可能时，只有 EB-5 费用按既定规则转为待确认。
- 引擎的 216 组费用用例覆盖邮戳分界、评估日及另表日期，其中四种 EB-5 请愿情形覆盖两种申请方式。Web 回归覆盖双向切换、重新打开本机草稿、双语提示、分享过滤、缺答与明确答否、日期改回后重新使用本机答项。
- `VITEST_MAX_WORKERS=4 pnpm --filter web test test/united-states.test.tsx test/united-states-game.test.tsx` 通过 168 项。国别游戏链接照常向结果引擎传入原 N-400 日期。
- 本地 SRC-318 TXT 与 PDF 重新计算 SHA-256，均与来源表一致。

### 3. 没做或没验证的

- 浏览器验收、e2e 与 Git 提交由统筹执行。本轮使用已归档的来源快照。

### 4. 发现与建议

- 英国 Student 资金证明仍在模型范围外。HC 584 调整伦敦、伦敦外生活费及住宿订金抵扣上限，生效日前已递交的申请沿用旧额。见 SRC-048 实施条款及 APP ST8–ST10，SRC-051 ST 12.3–12.4。[HC 584 实施条款](https://www.gov.uk/government/publications/statement-of-changes-to-the-immigration-rules-hc-584-3-september-2026/statement-of-changes-to-the-immigration-rules-hc-584-3-september-2026-accessible#implementation)
- 旧混合答卷的通用日期可能有歧义。旧领馆 EB-5 答卷按保存时的用法迁移为 EB-5 邮戳。旧境内调整答卷将通用日期读为 I-485 日期。若当时在该栏填的是 EB-5 邮戳，需在 EB-5 邮戳栏确认，跨档可能时费用保持 `UNKNOWN`。见 PD-265。

## 审核修正（review166-4）

### 1. 做了什么

- **建议的 commit** `Fix: 按通知与实际假释核对 H.R. 1 费用（review166-4）`（PROGRESS 2445）。文件为 `packages/engine/src/united-states-full/{fees,types}.ts`、`packages/engine/test/united-states-full.test.ts`、`packages/policy-data/src/parameters/united-states-2026-11.ts`、`apps/web/{i18n/countries/united-states-form.ts,lib/united-states-draft.ts,test/united-states.test.tsx}`、`docs/SOURCES.md`、`docs/pending-details.md`、本报告和 `PROGRESS.md`。
- 庇护待决年费由 USCIS 个别通知列明金额和缴期，问卷缺少通知时输出 `UNKNOWN`。假释费以实际获准假释为触发，待决 I-485 申请人临时出境后以 advance parole 返美的例外可确认免缴。缺答时提示确认该例外，答否时仍需确认实际假释及其他例外，金额为 `UNKNOWN`。费用提示独立于路径资格。见 SRC-316 G-1055 11/30/26 版物理 p19、Appendix B pp49–50 与 SRC-319，91 FR 22957–22959 IV.C、90 FR 48318–48319 III–IV。[G-1055](https://www.uscis.gov/sites/default/files/document/forms/g-1055.pdf) · [USCIS 庇护年费说明](https://my.uscis.gov/accounts/annual-asylum-fee/start/overview) · [DHS 假释费公告](https://www.federalregister.gov/documents/full_text/html/2025/10/16/2025-19564.html)
- 问卷、分享与引擎通过同一判断启用首次工卡及 TPS 登记的 H.R. 1 日期。其它费用忽略该日期，已填值保留在本机草稿，切回适用项目后继续使用。旧草稿或旧链接中的通用日期继续按原保存情境迁移。FY2027 公告编号已修为 `2026-20187`。见 SRC-319，91 FR 62540 DATES、62541–62542、III。[FY2027 公告](https://www.federalregister.gov/documents/full_text/html/2026/10/01/2026-20187.html)

| 费用 | 择档或触发依据 | 官方定位 |
|---|---|---|
| I-589 庇护初次附加费 | 主申请人随表递交，已建模两期同额。 | SRC-316 p19、SRC-319 91 FR 62541 |
| I-589 庇护待决年费 | USCIS 个别通知列明金额和缴期。新版 G-1055 公布 USD 105。个案缺通知时为 `UNKNOWN`。 | SRC-316 p19、SRC-319 91 FR 22957–22959 IV.C、62541 |
| I-765 首次工卡附加费 | 对应 I-765 的纸件邮戳或网申提交日。境内调整或领馆评估留空时按评估日估算。 | SRC-316 pp24、53 起 I-765 类别表，SRC-319 91 FR 62540 DATES、62541–62542 |
| I-765 庇护续期工卡附加费 | 随续期申请递交，已建模两期同额。 | SRC-319 91 FR 62541 与注 3 |
| I-765 假释或 TPS 续期工卡附加费 | 随对应续期申请递交，已建模两期同额。 | SRC-319 91 FR 62541–62542 |
| I-821 TPS 登记附加费 | 对应 I-821 的纸件邮戳或网申提交日。境内调整或领馆评估留空时按评估日估算。 | SRC-316 p26、SRC-319 91 FR 62540 DATES、62542 |
| I-360 SIJ 附加费 | 随 I-360 递交，已建模两期同额。 | SRC-319 91 FR 62542 |
| I-131 移民假释费 | 实际获准假释触发。USCIS 可先发有条件批准通知，缴费后才最终批准。新版 G-1055 公布 USD 1,050。适用法定例外可免缴，缺个案依据时为 `UNKNOWN`。 | SRC-316 Appendix B pp49–50、SRC-319 90 FR 48318–48319 III–IV、91 FR 62542 |
| I-94 附加费 | USCIS 办理的 I-94 费用随符合条件的 I-102 递交，已建模两期同额。 | SRC-316 p7、SRC-319 91 FR 22955 IV.A、62542 |
| I-526 独立投资人请愿费 | 按 I-526 自身纸件邮戳。跨档且缺有效依据时为 `UNKNOWN`。 | SRC-316 p18、SRC-318 91 FR 61940 DATES、61984 |
| I-526E 首次请愿费及诚信基金费 | 两项均随首次请愿，按同一份 I-526E 的邮戳择档。 | SRC-316 p18、SRC-318 91 FR 61940 DATES、61984 |
| I-526E 修订费 | 按修订件自身纸件邮戳。首次递交的附加费只适用于首次表格。 | SRC-316 p18、SRC-318 91 FR 61940 DATES、61984 |
| I-527 特定旧版 I-526 修订费 | 按 I-527 自身纸件邮戳。生效日前无该表费率。 | SRC-316 p19、SRC-318 91 FR 61940 DATES、61984 |
| I-829 解除投资条件费 | 按 I-829 自身纸件邮戳。表格版次过渡单独核对。 | SRC-316 p27、SRC-318 91 FR 61940 DATES、61984、SRC-082 Edition Date |
| I-485 费用日期输入 | 这一栏记录本次 I-485 的递交日或邮戳，I-485 费用继续按原有类别、渠道与豁免逻辑。 | SRC-316 I-485 表格费率栏、SRC-309 I-485 Instructions |
| 区域中心诚信基金年费 | 按应缴财政年度及上一财政年度投资人数核对，列于政策说明。 | SRC-316 pp2–3、SRC-318 91 FR 61985，8 CFR 106.2(d)(10) |
| I-956 / I-956F / I-956G / I-956H / I-956K | 按各表的提交事件核对。I-956G 为区域中心年度申报费，表格费用均在个人费用模型之外。 | SRC-316 p31、SRC-318 91 FR 61940 DATES、61984–61985 |
| N-336 | 纸申与网申按各自收费标准，分档依据为渠道。此任务更新来源版次和页码。 | SRC-316 p32 |

### 2. 怎么验证的

- 引擎回归先复现旧实现误报确定金额。最终 6 个表驱动用例覆盖两条路径及评估日和递交日期跨档、留空，以及假释例外缺答、答否、答是。网页回归覆盖 9 种费用、11 种答法和两种申请方式，检查显隐、分享、引擎输入、双语说明及本机往返切换。定向网页 32 项通过。
- 从 `origin/main`（`e2874c3c`）实际生成 44 组旧草稿及旧链接。分别通过本机草稿和分享入口回读，共 88 次。除两项费用有意修正外，其余 H.R. 1 金额、检查状态、路径两阶段状态和最早递交日期一致。既有 EB-5 旧草稿和旧链接回归继续通过。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码 0。error-report 3 项、policy-data 69 项、engine 7,058 项、game 1,632 项、web 2,699 项及仓库脚本 34 项通过。engine 另有 1 项既有跳过。
- `pnpm --filter web build` 生成 84 个静态页面，回读美国问卷、结果、政策和比较页静态文件及新增问卷与结果文案。`pdftotext` 核对 G-1055 费率定位，`parseRegister` 与 SHA-256 实算核对 SRC-319 三条快照。`git diff --check` 和 `node scripts/check-sensitive.mjs --all` 通过。

### 3. 没做或没验证的

- 审核问题 1 对应结果页进入比较页时丢失本机隐藏答项，已由统筹建任务 168 在共用层处理。该入口留待任务 168 验证。浏览器、e2e 和 Git 提交由统筹执行。
- 私有快照库在本工作树只读。已按归档格式登记 SRC-319，待复制的官方快照为 `<scratchpad>/review166-4-sources/2026-12-01-us-fr-2025-19564-parole-fee.html`。

### 4. 发现与建议

- 英国 Student 资金证明仍在模型范围外。HC 584 调整伦敦与伦敦外生活费及住宿订金抵扣上限，生效日前已递交适用旧标准。见 SRC-048 实施条款及 APP ST8–ST10、SRC-051 ST 12.3–12.4。[HC 584 实施条款](https://www.gov.uk/government/publications/statement-of-changes-to-the-immigration-rules-hc-584-3-september-2026/statement-of-changes-to-the-immigration-rules-hc-584-3-september-2026-accessible#implementation)
- 旧答卷中的假释免缴答案仍按用户自报处理。旧题曾写成「为待决 I-485 申请 advance parole」，若只申领过旅行文件，需按新题确认是否实际符合临时出境后返美的例外。其它个条例外及机构的实际获准时间由个案材料确定。见 SRC-319，90 FR 48318–48319 III–IV。
