# 任务 181｜葡萄牙分享住房证据与葡爱官方依据复查

第 1 节第 1、2 点及首轮审核修正中关于住房过滤的历史记录，以本报告末尾的审核修正为准。

## 1. 做了什么

- **`Fix: 修正葡萄牙分享与对比的住房证据范围（任务 181）`**（PROGRESS 2600）。文件为 `apps/web/components/result-page.tsx`、`apps/web/lib/{portugal-draft,portugal-whatif,whatif}.ts`、`apps/web/test/{portugal.test,share-backup.test}.tsx`，以及 `PROGRESS.md` 本行。
  1. 普通家庭团聚续期仅选该路径，AIMA 已接受不可归责事由且明确答担保人不是难民时，原版链接仍携带 `residence.accommodation`。过滤改用引擎的 `ptFamilyRenewalEvidenceUse`，并逐条核对其他所选手续是否仍读住房。依据为 SRC-689 art. 2（p5，Lei 23/2007 art. 101(1)–(2)、(4)）、arts. 8–9（p9），通用住房见 SRC-123 art. 78(2)(b) 和 SRC-471 art. 63(1)(c)。与 `origin/main` 相比，变化限于有关情景的新链接载荷。引擎判断与原链接的评估一致。回归 `shares housing only if a selected pathway uses it alongside ordinary renewal`。
  2. 打开含住房证明的旧共享结果，点「情景对比」，把普通家庭团聚续期改到 Lei 61/2025 施行前。原版重编码删掉该证明，使 `PT-E03` 变成 `UNKNOWN`。对比链接现在携带旧链接已有、在所选手续改期时可能用到的住房答项。问卷、普通分享与结果编辑链接继续用当前评估的过滤。依据为前述 arts. 78、101 与过渡条款。与 `origin/main` 相比，旧结果的同期检查一致，改期后 `PT-E03` 从错误的 `UNKNOWN` 恢复为 `MET`。回归 `Portuguese result compare links retain housing from a legacy share when the date changes`。
- **`Docs: 登记葡萄牙与爱尔兰挂起规则的官方复查（任务 181）`**（PROGRESS 2601）。文件为 `apps/web/lib/sources.ts`、`docs/SOURCES.md`、`docs/pending-details.md`、本报告，以及 `PROGRESS.md` 本行。
  3. **PD-560**。模拟日有难民身份证据而已填递交日缺证，`PT-E06-FAMILY-HOUSING` 仍为 `UNKNOWN`。复查 Lei 23/2007 合并文本 arts. 78、98、101、103、107，确认 art. 101(2)、(4) 没有核查担保人递交后身份变化的日期。DR 84/2007 经 DR 1/2024 修订的 arts. 63、65-E、67（SRC-471 PDF pp22、25–26）说明一般续期、ARI 续期及团聚申请资料。Lei 27/2008 的保护终止、司法救济和保护居留许可见 SRC-691 art. 6 对 art. 41（物理 pp38–39）、art. 44（物理 p39）、art. 67（物理 pp43–44）的修订。SRC-690 附件 art. 42（物理 p25）说明决定效力，art. 42(2) 指回外国人法，art. 68（物理 p30）说明家庭团聚。Lei 62/2026 art. 10（物理 p51）的过渡限于庇护法程序。AIMA 表格、团聚联系表、条例 FAQ、国际保护 FAQ（SRC-730 Modelo 1 p1、FAQ Q13 p10、Q14 pp11–12（团聚 Q14(a) p12）、Q15 p13、Q16 p14（PDF 物理页））和 Despacho 10322/2025（SRC-731 p1 n.º 2(a)(iv)–(v)、(vii)）均未规定适用该豁免的续期专项凭证或身份核查日。保留 `UNKNOWN` 及现有参考日，与主分支一致。回归 `PD-560 result notice distinguishes the simulation date evidence from AIMA’s timing after filing`。[外国人法 art. 101](https://diariodarepublica.pt/dr/legislacao-consolidada/lei/2007-67564445-946245949) · [庇护法](https://diariodarepublica.pt/dr/legislacao-consolidada/lei/2008-74902145) · [AIMA 表格目录](https://aima.gov.pt/pt/impressos-e-minutas) · [授权令](https://files.diariodarepublica.pt/2s/2025/09/167000000/0002100023.pdf)
  4. **PD-555**。最后一次自动延期后的回执等待期决定门槛时，C01／C07 仍为 `UNKNOWN`。ISD `Eligibility`、`Conditions`、`Which stamps count` 和家属 FAQ 与申请表 p1、§§2.1–2.2（pp4–5）、§6（p12）按合格登记核对。指引排除无盖章或无有效 IRP 的日子，但未解释可凭原卡合法等候的日子是否在有效期内。司法部 2022-05-27 声明（SRC-567）、ISD 续签页、雇主通知、2026-07-13 临时通知和 2023-02 COVID FAQ Q25、Q103 涉及合法留境、收件证明、临时措施或入籍计时，未说明 LTR 的回执等待计时。用 `renewal pending`、`receipt`、`reckonable residence`、`Long Term Residency` 查议会索引，另核对 2026-10-01 至复核日可取的 21 个 Dáil 书面答复日期 XML。SRC-732 PQs 96–97 para 2601、PQ 702 para 6839 确认及时续签雇员可限期按原卡留境，均未确认 LTR 累计。SRC-684 PQ 455 paras 5326–5329 的明确计时答复针对自动延期。与主分支规则一致。回归 `a threshold-determining post-extension gap with %s gives %s for principal and family`。[ISD LTR](https://www.irishimmigration.ie/my-situation-has-changed-since-i-arrived-in-ireland/long-term-residency/) · [申请表](https://www.irishimmigration.ie/wp-content/uploads/2023/07/Long-Term-Residency-Application-Form.pdf) · [PQs 96–97](https://data.oireachtas.ie/akn/ie/debateRecord/dail/2026-11-04/writtens/mul@/dbsect_114.xml) · [PQ 702](https://data.oireachtas.ie/akn/ie/debateRecord/dail/2026-11-10/writtens/mul@/dbsect_524.xml)
  5. **PD-584**。任务 92、102 的现行 ARI 路径已按 Lei 56/2023 arts. 42–44、55 及 DR 1/2024 art. 2、art. 5(5)–(8) 区分新投资与旧案过渡。截至 2026-12-03 复核时，按葡语 ARI 正式名称、`vistos gold`、`90.º-A` 和 `Decreto Regulamentar 84/2007` 查公报、现行合并文本及 AIMA 页面，未查到适用于另行改革的刊登文本。公报检索与修改索引直连返回校验页，已用官方索引、条文、能直接取得的 2026-12-02 号 233 目录和议会资料交叉核对。2025 年取消 ARI 提案（Projeto de Lei 68/XVII/1.ª）已被否决。保留现行栏，改革条件和生效日继续待确认。既有 ARI 检查与政策页继续走 `source-page-links.test.ts` 和葡萄牙专测。[公报检索](https://diariodarepublica.pt/dr/pesquisa) · [art. 90-A](https://diariodarepublica.pt/dr/legislacao-consolidada/lei/2007-67564445-200304180) · [公报 n.º 233](https://files.diariodarepublica.pt/gratuitos/1s/2026/12/23300.pdf) · [AIMA ARI](https://aima.gov.pt/pt/viver/autorizacao-de-residencia-para-investimento-art-90-o-a) · [议会表决](https://debates.parlamento.pt/catalogo/r3/dar/01/17/01/009/2025-07-04/97)

## 2. 怎么验证的

- 更改前，住房路径矩阵的 8 组全部因仍分享闲置住房答项失败。独立复现中，旧分享改期后 `PT-E03` 实际为 `UNKNOWN`。改后用 `pnpm --filter web test test/portugal.test.tsx test/share-backup.test.tsx -t 'shares housing only|Portuguese result compare links'` 验证 9 项通过。住房矩阵枚举普通续期与其他六条路径的全部 64 个组合，跨 8 组手续设置，共 512 个案例，并比较完整的所选路径结果。
- 用 `git archive origin/main` 隔离导出 `49a89a29`，生成葡萄牙 18 组和爱尔兰 5 组旧草稿及分享。当前代码在两种语言下对直接引擎、本机草稿、`#s=`、`#draft=` 和结果页逐项核对，230 次完整输出一致。临时对照文件位于 `<scratchpad>`，仓库回归直接断言不变量并复用已有的来源指纹、旧档和游戏存档／结局链接测试。针对性验证 116 项通过，所有国家的来源链接与输出指纹通过。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过。12,270 项测试通过，1 项既有引擎测试跳过。
- `pnpm --filter web... --workspace-concurrency=1 build` 退出码 0，回读葡萄牙结果、情景对比、政策与游戏页面的非空静态 HTML。
- 用 `pdftotext`、XML 段号和 `shasum -a 256` 核对 SRC-730 至 SRC-732 的五份原件，校验值见 `docs/SOURCES.md`。`git diff --check`、`node scripts/check-sensitive.mjs --all` 和任务报告文本检查均通过。

## 3. 没做或没验证的

- Git 暂存、提交由统筹代办。浏览器视觉验收与 e2e 由统筹在端口 4555 执行。
- 两条政策挂起和 ARI 改革后一栏待上述官方依据。当前结论限于已核对的官方资料与可取得的公报及议会答复。
- 私有快照目录只读。以下文件存于 `<scratchpad>/task181-sources/`，供统筹归档。`2026-12-03-pt-aima-modelo-1.pdf`、`2026-12-03-pt-aima-protecao-internacional-faq.pdf`、`2025-09-01-pt-despacho-10322-2025.pdf`、`2026-11-04-ie-pq-residency-permits.xml`、`2026-11-10-ie-pq-residency-permits.xml`。

## 4. 发现与建议

- 工作分支从 `53f75e0b` 开始。复核时的 `origin/main` 为 `49a89a29`，其间为任务 175 的改动。提交时请按编号暂存 `PROGRESS.md` 各行。

## 审核修正（review181-1）

### 1. 做了什么

- **建议的 commit　`Fix: 恢复葡萄牙普通家庭团聚续期的一般住房检查（review181-1）`**（PROGRESS 2602）。普通家庭团聚续期始终核对 `PT-E03`，一般住房答项继续显示并随分享保留。AIMA 认可不可归责事由时，`PT-E06-FAMILY-HOUSING` 仍为 `MET`。一般住房明确为无时，`PT-E03` 与续期总评为 `NOT_MET`。缺答或仅有待核实的替代证明时，`PT-E03` 为 `UNKNOWN`。这是对主分支既有输出的有意更正，已更新葡萄牙基线。依据为 SRC-123 Lei 23/2007 art. 78(2)(b)（PDF p66）、SRC-471 DR 84/2007 art. 63(1)(c)（PDF p22）、SRC-689 Lei 61/2025 art. 2 的 art. 101(1)–(4)（PDF p5）。[外国人法 art. 78](https://files.diariodarepublica.pt/1s/2022/08/16400/0000200137.pdf#page=66) · [实施条例 art. 63](https://files.diariodarepublica.pt/1s/2024/01/01200/0000600050.pdf#page=22) · [Lei 61/2025 art. 101](https://files.diariodarepublica.pt/1s/2025/10/20400/0000900017.pdf#page=5)
- 本次涉及 `packages/engine/src/{portugal-full-common,portugal-full-residence}.ts`、`packages/engine/test/portugal-full.test.ts`、`apps/web/lib/portugal-draft.ts`、`apps/web/test/{portugal.test.tsx,share-backup.test.tsx,portugal-task164-compat.test.ts,ie-pt-task174-compat.test.ts}`、`apps/web/test/fixtures/{portugal-task164,ie-pt-task174}-main.json`、`docs/pending-details.md`、本报告及 `PROGRESS.md`。

### 2. 怎么验证的

- 修正前，四组一般住房答项的引擎回归均复现 `PT-E03` 缺失。修正后，葡萄牙引擎专测 120 项通过。Web 回归覆盖住房四种状态与担保人三种答法、草稿保留、两种链接读回，以及普通和 ARI 家属续期从旧结果链接跨期对比。
- 从 `origin/main`（`224a464d`）隔离导出并生成 51 组葡萄牙、5 组爱尔兰旧草稿与分享。双语核对 560 次直接评估、草稿、`#s=`、`#draft=` 和结果页输出，其中 428 次只出现恢复 `PT-E03` 后预期的检查项及派生结果变化。51 组葡萄牙新分享载荷也通过对照。普通续期旧链接若曾滤掉一般住房答案，读回后该项按缺答为 `UNKNOWN`。

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过，含脚本测试共 12,378 项通过，1 项既有引擎测试跳过。三份法条快照的 SHA-256 与登记一致。
- `pnpm --filter web... --workspace-concurrency=1 build` 通过，葡萄牙结果页和对比页均产出非空静态 HTML。`git diff --check` 与 `node scripts/check-sensitive.mjs --all` 通过。

### 3. 没做或没验证的

- Git 暂存、提交及浏览器 e2e 由统筹执行。本轮使用已登记的官方快照。

### 4. 发现与建议

- 依统筹口径记录已知限制。仅选 ARI 家属续期、确认适用新规则且认可不可归责事由、担保人未确认是难民时，普通分享仍可能带入本次评估闲置的住房答案。手工构造的链接仍可用空字符串 `familyMeasures` 通过融入措施检查。
- SRC-730 FAQ 的家庭团聚说明在 PDF 第 12 页，Q15 和 Q16 在第 13、14 页。审核未能独立复核第 233 号公报目录及全部 Dáil 日期检索，PD-555、PD-560、PD-584 保留挂起。

## 审核修正（review181-2）

### 1. 做了什么

**建议的 commit　`Fix: 恢复葡萄牙 ARI 家属续期的一般住房检查（review181-2）`**（PROGRESS 2603）。

- 枚举第 101(4) 条例外的两条续期路径。普通家庭团聚续期继续核对 `PT-E03`，ARI 家属续期恢复 `PT-D02-HOUSING`。AIMA 已认可不可归责事由时，第 101 条的特别检查为 `MET`，一般住房仍按实际证据判断。在适用的续期中，明确无住房会使一般住房检查与续期总评为 `NOT_MET`。缺答或替代证明待认可时，一般住房检查为 `UNKNOWN`。这是对主分支既有输出的有意更正，已更新葡萄牙基线及 PD-441。依据为 SRC-123 art. 78(2)(b)（PDF p66）、SRC-471 DR 84/2007 art. 63(1)(c)（PDF p22）、SRC-689 art. 101(1)–(4)（PDF p5）、SRC-481 FAQ 23 及 SRC-476 III.3(a)（PDF p2）。[外国人法](https://files.diariodarepublica.pt/1s/2022/08/16400/0000200137.pdf#page=66) · [实施条例](https://files.diariodarepublica.pt/1s/2024/01/01200/0000600050.pdf#page=22) · [Lei 61/2025](https://files.diariodarepublica.pt/1s/2025/10/20400/0000900017.pdf#page=5) · [AIMA ARI FAQ](https://aima.gov.pt/pt/a-aima/perguntas-frequentes-faqs/autorizacao-de-residencia-para-investimento-ari) · [AIMA 收费表](https://aima.gov.pt/media/pages/documents/dc677d0005-1772305205/tabela-de-taxas-e-demais-encargos-a-cobrar-pelos-procedimentos-administrativos.pdf#page=2)
- 一般住房题的显隐、评估和分享共用所选手续的判断。两类家庭续期的分享保留一般住房答案。只选换卡、保留身份等无需一般住房的手续时，答案留在本机草稿，并可在日期改变推定手续后重新参与评估。
- 本组文件为 `packages/engine/{src/portugal-full-{common,investment}.ts,test/portugal-full.test.ts}`、`apps/web/components/result-page.tsx`、`apps/web/lib/{portugal-draft,portugal-fields,portugal-module,portugal-whatif,whatif}.ts`、`apps/web/test/{portugal.test.tsx,share-backup.test.tsx,portugal-task164-compat.test.ts,ie-pt-task174-compat.test.ts}`、`apps/web/test/fixtures/{portugal-task164,ie-pt-task174}-main.json`、`docs/pending-details.md`、本报告及 `PROGRESS.md`。

### 2. 怎么验证的

- 四组 ARI 住房状态在修正前都复现 `PT-D02-HOUSING` 缺失。修正后，`pnpm --filter @uk-immigration/engine test test/portugal-full.test.ts` 通过 124 项。Web 定向测试通过 229 项，覆盖两类续期、担保人的是／否／缺答、所选手续的住房题显隐、两种分享读回及改期对比。五份已归档来源的 SHA-256 均与登记一致。
- 从 `origin/main`（`224a464d`）的隔离副本生成 159 组葡萄牙和 5 组爱尔兰旧草稿与旧分享。生成文件已完整写出，采集测试因默认时限报超时。回读用例数与结构并逐项对照，1,640 次双语核对通过，覆盖直接评估、草稿、`#s=`、`#draft=` 和结果页。726 次差异限于恢复一般住房检查及其派生结果，159 份葡萄牙新分享载荷也通过对照。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过。含脚本测试共 12,396 项通过，1 项既有引擎测试跳过。
- `pnpm --filter web... --workspace-concurrency=1 build` 通过，回读葡萄牙问卷、结果和对比页的静态 HTML。`git diff --check` 与 `node scripts/check-sensitive.mjs --all` 通过。

### 3. 没做或没验证的

- Git 暂存、提交及浏览器 e2e 由统筹执行。本轮沿用已归档的官方来源。

### 4. 发现与建议

- 旧 ARI 分享已滤掉住房答项时，恢复的 `PT-D02-HOUSING` 按缺答为 `UNKNOWN`。提供住房答项的新分享会携带评估实际使用的答案。
- 按统筹口径记录已知限制。手工构造的链接仍接受空字符串 `familyMeasures`。SRC-730 FAQ 的家庭团聚说明在 PDF 第 12 页，Q15、Q16 在第 13、14 页，来源登记仍写第 10–12 页。第 233 号公报目录及全部 Dáil 日期检索尚未独立复核，PD-555、PD-560、PD-584 保留挂起。

## 审核修正（review181-3）

### 1. 做了什么

**建议的 commit　`Fix: 葡萄牙在选择长期居民或 ARI 手续前显示住房题（review181-3）`**（PROGRESS 2604）。文件为 `apps/web/app/portugal/simulate/page.tsx`、`apps/web/lib/portugal-draft.ts`、`apps/web/lib/portugal-fields.ts`、`apps/web/test/portugal.test.tsx`、`PROGRESS.md` 和本报告。

- 长期居民或 ARI 手续尚未选择时，填写界面提前显示住房题。评估和分享沿用适用手续的住房判断，闲置答项留在本机草稿。回归从填写旧卡开始，随后填住房、选择恢复并提交，核对 `PT-C06` 和路径总评。长期居民恢复的既有依据为 SRC-123 art. 131(4)（PDF p103）引用 art. 126(1)(b)–(d)（PDF p101），住房证明见 SRC-471 art. 74(1)(c)（PDF p28）。

### 2. 怎么验证的

- 定向测试修正前复现漏题，修正后顺序填写和住房表共 17 项通过。恢复路径提交后，草稿及 `#s=`、`#draft=` 读回的 `PT-C06` 和路径总评均为 `MET`。
- 逐条核对七条葡萄牙路径的步骤、分组和字段显隐。永久居留手续在住房题前的同一步，长期居民和 ARI 的手续在后续页。枚举七条路径的 128 个组合及四组手续状态，512 个案例的住房显隐、评估取证及草稿保留均符合预期。
- 从 `origin/main`（`de7ba3fb`）独立导出 18 组葡萄牙旧草稿和旧分享。直接评估、草稿及两种分享格式的 144 次双语结果对照一致。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过，含脚本测试共 12,399 项通过，1 项既有引擎测试跳过。
- `pnpm --filter web... --workspace-concurrency=1 build` 通过，葡萄牙问卷页和结果页均产出非空静态 HTML。`git diff --check` 和 `node scripts/check-sensitive.mjs --all` 通过。

### 3. 没做或没验证的

- 浏览器及 e2e 验收、Git 暂存及提交由统筹执行。本轮沿用已归档来源。

### 4. 发现与建议（已知限制）

- 旧永居保留分享在改期到获卡前时可能丢失原有住房证据，`PT-B04` 可能成为 `UNKNOWN`。本机草稿仍可恢复该答项。
- 手工构造的分享仍可用空字符串 `familyMeasures` 使融入措施检查为 `MET`。
- SRC-730 的家庭团聚说明位于 PDF 第 12 页，Q15、Q16 位于第 13、14 页，现有登记仍写第 10–12 页。第三轮审核已独立核对第 233 号公报第一系列完整目录，Dáil 的 21 个答复日期尚未逐日重跑。PD-555、PD-560、PD-584 保留挂起。

## 合并 main（任务 177）

### 1. 做了什么

**建议的合并 commit `Test: 合入 main 并重算葡萄牙住房兼容基线（任务 181）`**（PROGRESS 2605，附 `Co-Authored-By: Codex gpt-6.2-sol <noreply@openai.com>`）。在 `7d3c3209` 的合并工作树解决四处冲突，沿用任务 177 的输入夹具与统一快照。普通家庭团聚和 ARI 家属续期的一般住房仍按 SRC-123 art. 78(2)(b)（PDF p66）、SRC-471 art. 63(1)(c)（PDF p22）核对，SRC-689 art. 101(1)–(4)（PDF p5）的团聚条件单独判断。

- 解决 `apps/web/test/fixtures/ie-pt-task174-inputs.json` 的冲突，采用 main 的旧链接和游戏输入。确认删除同目录的 `ie-pt-task174-main.json` 和 `portugal-task164-main.json`。
- 更新 `apps/web/test/ie-pt-task174-compat.test.ts`、`apps/web/test/portugal-task164-compat.test.ts` 和 `apps/web/test/fixtures/portugal-task164-inputs.json`。保留新链接与原链接逐字节相等，以及旧用例的 `PT-E03`、`PT-D02-HOUSING` 状态断言。
- 重算 `apps/web/test/__snapshots__/ie-pt-task174-compat.test.ts.snap` 和 `apps/web/test/__snapshots__/portugal-task164-compat.test.ts.snap`，更新 `PROGRESS.md` 和本报告。

### 2. 怎么验证的

- `pnpm baselines:update` 通过 404 项。相对合并父提交，仅任务 164 的 8 条和任务 174 的 14 条葡萄牙快照变化。评估差异来自两类家庭续期恢复的一般住房检查，任务 174 另有 4 个豁免用例的新链接恢复携带一般住房证据。
- 任务 174 的 21 组葡萄牙和 6 组爱尔兰用例，双语直接评估、本机旧档、`#s=`、`#draft=` 及新分享指纹均与审核通过的分支一致。任务 164 的 8 条变更在两边对照中均与任务 174 对应用例一致，新增的一般住房状态断言全部通过。爱尔兰、游戏、来源链接及其他快照与 main 一致。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码 0，合计 12,573 项通过（Web 3,463 项），1 项既有引擎测试跳过。
- `pnpm --filter web build` 退出码 0，生成 84 个静态页面。核对葡萄牙和爱尔兰的问卷、结果与对比 HTML，以及 `sw.js`，导出文件均非空。
- 全文冲突标记搜索、`git diff MERGE_HEAD --check` 和敏感信息检查通过。Git 索引仅保留原先四条冲突记录。

### 3. 没做或没验证的

- 工作树中的四处冲突已解决。Git 暂存、合并提交和浏览器 e2e 由统筹执行。

### 4. 发现与建议

- 本轮未发现其他合并问题。
