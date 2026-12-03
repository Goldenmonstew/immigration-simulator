# 任务 182 · 英国 Student 资金证明的 31 天窗口

## 1. 做了什么

**建议的 commit `Fix: 核对英国 Student 资金证明窗口与改期证据（任务 182）`**

- 引擎与参数包括 `packages/engine/src/rules/current-law/student-funds.ts`、`packages/engine/src/types.ts`、`packages/policy-data/src/parameters/uk-student-funds.ts`。
- 问卷与草稿包括 `apps/web/app/uk/simulate/steps/student-funds.tsx`、`apps/web/i18n/en.ts`、`apps/web/i18n/zh-CN.ts`、`apps/web/lib/questionnaire.ts`。
- 回归与登记包括 `packages/engine/test/uk-student-funds.test.ts`、`apps/web/test/uk-student-funds.test.tsx`、`docs/SOURCES.md`、`docs/pending-details.md`、`PROGRESS.md` 第 2610–2612 项和本报告。

| 任务 175 所列事项 | 在 origin/main 复现的结果 | 处理 |
| --- | --- | --- |
| 账户证据 31 天窗口 | 2026-11-30 递交，文件日期 2026-10-30，余额截止日 2026-10-29。账户资金足额时为 `PASS`（网页 `MET`）。 | 同时核对两种日期口径。规则以文件日期计，账户资金可计入。按指引的持有期结束日，账户资金超窗。若因此改变资金汇总结论，输出 `UNKNOWN`、两种读法的结论及 PD-590。即使排除该账户余额也够额，或两种读法都不足时，沿用原判。 |
| 递交日变动后的外币折算 | 日期改为 2026-12-01，证明仍在窗口内，旧英镑折算额直接计入，仍为 `MET`。 | 对正数账户余额区分英镑原额、按当日汇率折算、尚未核对。外币折算按确认日使用，改期保留金额与确认，切回原日恢复使用。旧余额在原日维持原判，改期后如需依赖账户余额而换汇未确认，则为 `UNKNOWN`（PD-591）。 |
| 分享后改期或切换到需要证据的分支 | 分享境内居住豁免情景，链接省略学习和资金字段。仅从链接打开，再提前日期或切换为 entry clearance，原有资料未随链接带出。 | 当前可见的换汇确认与所确认日期随链接保留，即使它暂时与递交日不符。已隐藏的答项留在本机，链接仍按当前问卷字段过滤。仅持链接时，新出现且尚未答复的题有双语补录提示，缺决定性证据为 `UNKNOWN`。补录后重新核对。 |
| 旧答卷仅填余额截止日 | 递交日、金额和余额截止日齐全，但依赖该笔余额时仍为 `UNKNOWN`。 | 在账户题提示补录同一份文件的文件日期。FIN 7.1–7.3 要核对两个事实，保持缺答为 `UNKNOWN`（PD-574），证据补齐后可恢复判定。 |
| 决定日余额显著下降 | 原检查评估递交日的证据，决定日余额是否显著下降及支出是否合资格无自动判定。 | SRC-051 ST 12.7 要求决策人员核实支出用途，原文没有可计算的“显著”门槛。决定日处理保留为个案待确认（PD-592）。 |
| 早于已覆盖档位的 Student 申请 | 用 2025-11-10 递交日期得到 `UNKNOWN`（PD-573）。 | SRC-716 的过渡条款保留此前规则，早于两档时继续提示核对历史版本。 |
| 美国其余假释例外及实际缴款 | INA §245 的已确认答否只排除此项，费用仍待核对。生效日前获准的结果及旧答卷和链接行为与任务 175 一致。 | SRC-319，90 FR 48318 III–IV 列明例外，个案须由 DHS 确认。保留 PD-276 和既有美国行为。 |

逐字核对了 SRC-715 FIN 7.1–7.3 和 SRC-052 `#student-financial-requirement` 的持有期段。Immigration Rules 的 FIN 7.1 以 “The most recently dated piece of financial evidence” 为窗口对象。FIN 7.2 另以 “the date of the closing balance” 倒算，FIN 7.3 要证据覆盖整段持有期。Home Office 个案指引先回指 Appendix Finance，再写 “The 28 day period must end no more than 31 days before the application date.” 外币依据 SRC-715 FIN 1.1–1.3，适用汇率采实际递交日。参数复用已登记的持有天数和窗口天数。 [Appendix Finance](https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-finance#dates-of-financial-evidence) · [Home Office 个案指引](https://www.gov.uk/government/publications/student-route-caseworker-guidance/student-and-child-student#student-financial-requirement)

## 2. 怎么验证的

- 修改前的引擎测试复现了窗口错位和改期沿用换汇金额。最终定向用例覆盖同进同出、余额证明期限不足、错位但独立资金已够、日期顺序矛盾、缺证明、换汇确认和日期回切。Web 回归覆盖问卷事件、双语提示、非法枚举、旧草稿、重新分享和补填后的结果。
- 从 `origin/main`（`49a89a29`）独立导出源码，以旧编码器和评估入口生成 22 组英国旧输入、草稿与链接。在两种语言下逐项比较直接输入、本机草稿、`#s=` 和 `#draft=`。仅两组依赖跨窗口账户资金的 Student 信息项由 `MET` 变为 `UNKNOWN`，所有对应定居检查、路径和日期逐项一致。英国 Graduate 游戏旧存档及结局链接的回读和结果一致。临时比对文件放在 `<scratchpad>`，持久回归直接断言不变量。
- 核验 SRC-051、SRC-052、SRC-715 的快照 SHA-256，并用 GOV.UK 官方 Content API 对照相关段落及版本。沿用原有登记和快照。
- `export VITEST_MAX_WORKERS=4` 后执行 `pnpm lint && pnpm typecheck && pnpm test`，退出码为 0。共 12,379 项通过、1 项既有引擎测试跳过，包含 Web 3,292 项和仓库脚本 34 项。十二国评估和来源链接指纹皆匹配，沿用现有指纹。
- 最后调整分享过滤后复跑 lint、typecheck 和 27 项 Student 引擎测试，均通过。`pnpm --filter web build` 退出码为 0，导出 84 个静态页面，含英国问卷和结果页。
- `git diff --check`、`node scripts/check-sensitive.mjs --all` 及新增报告的内容扫描通过。

## 3. 没做或没验证的

- 浏览器视觉验收及 e2e（端口 4556）由统筹执行。Git 暂存、提交和推送由统筹办理。
- 外币金额由填答人按实际递交日的适用汇率折算，决定日支出用途及显著下降由主管机关按个案判定。仅凭链接改题时，原情景未编码的资料须补录。
- 本次复用现有来源，SRC-740 至 SRC-742 留空。

## 4. 发现与建议

- 更早的英国 Student 费档继续按 PD-573 等待对应历史规则与过渡核对。美国未采集的其他假释例外和实际缴款仍由主管机关核实，见 PD-276。

## 审核修正（review182-1）

### 1. 做了什么

**建议的 commit `Fix: 分别判定 Student 账户证明窗口两端（review182-1）`**

- `packages/engine/src/rules/current-law/student-funds.ts`、`packages/policy-data/src/parameters/uk-student-funds.ts` 分别计算两种读法下的资金结论。FIN 7.1 的字面窗口从递交前第 31 天到递交前一日。Home Office 通用指引 §10 可读作覆盖递交当天，Student 个案指引另外按余额截止日核对窗口远端。两种口径的资金结论有分歧时，显示 `UNKNOWN`、各自结论及 PD-590。 [Appendix Finance FIN 7.1–7.3](https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-finance#dates-of-financial-evidence) · [Student 个案指引](https://www.gov.uk/government/publications/student-route-caseworker-guidance/student-and-child-student#student-financial-requirement) · [Home Office 通用资金指引 §10](https://www.gov.uk/government/publications/financial-requirement-caseworker-guidance/financial-requirement-caseworker-guidance-accessible#bookmark51)
- `packages/engine/test/uk-student-funds.test.ts`、`apps/web/test/uk-student-funds.test.tsx` 覆盖固定余额截止日与文件日期的双端对照、资料状态与资金组合，以及双语结果和分享回读。
- `apps/web/lib/sources.ts`、`docs/SOURCES.md`、`docs/pending-details.md` 登记 SRC-740 的可点击链接、SHA-256 和 §10 定位，并补充 PD-590。`PROGRESS.md` 追加第 2613 项，同组包含本报告。

### 2. 怎么验证的

- Student 定向测试通过，引擎 33 项、Web 36 项。检查了问卷显隐、分享过滤与引擎共同使用的字段条件，以及缺答、明确填零和改期后证据回读。
- Web 的 Student 资金、政策目录与来源链接定向测试共 123 项通过。SRC-052、SRC-715、SRC-740 的 SHA-256 均与登记一致。
- 从 `origin/main`（`224a464d`）重新生成 27 组旧输入、本机草稿、`#s=` 和 `#draft=`，完成 216 次双语对照。只在预期的五组窗口用例中出现 Student 资金检查差异。所有定居输出逐项一致，英国 Graduate 旧存档和结局链接回读一致。
- 补齐 Web 来源目录后，按 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 重跑验收，通过 12,360 项测试，1 项既有测试跳过。
- `pnpm --filter web build` 成功生成 84 个静态页面。核对了英国问卷、结果页文件和政策页上的 SRC-740 链接。`git diff --check`、`node scripts/check-sensitive.mjs --all` 及建议提交消息的敏感信息检查通过。

### 3. 没做或没验证的

- 浏览器验收、e2e 和 Git 暂存、提交由统筹执行。SRC-740 快照文件 `2026-12-03-uk-financial-requirement-caseworker-guidance.html` 暂存于 `<scratchpad>`。本工作区的 `policy-sources/` 为只读。

### 4. 发现与建议

- 按统筹决定保留两项已知限制。改到另一天重算余额再改回原日时，原换汇确认可能被用于重算后的金额。ST 12.7 的决定日余额复核记录在 PD-592，结果页现有提示范围仍为递交日资金。

## 合并 main（任务 178）

### 1. 做了什么

**建议的 commit `Test: 对齐英国 Student 资金测试与只读分享（任务 182）`**

- `apps/web/test/uk-student-funds.test.tsx` 改用分享链接初始化编辑，并预存一份含隐藏证据的本机草稿。打开链接和编辑期间保留原草稿。提前 Student 递交日或切换为 entry clearance 后，新出现的证据题显示中英文补填提示。缺证据时为 `UNKNOWN`，补齐后恢复 `MET`。
- `PROGRESS.md` 追加第 2614 项，同组包含本报告。

### 2. 怎么验证的

- 改动前定向复现了读取 `simulationDate` 的 TypeError。修正后，`VITEST_MAX_WORKERS=4 pnpm --filter web exec vitest run test/uk-student-funds.test.tsx test/share-backup.test.tsx` 的 80 项测试全部通过。
- `pnpm baselines:update` 通过，重算后无基线差异。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过，12,393 项通过，1 项跳过。`git diff --check` 和 `node scripts/check-sensitive.mjs --all` 通过。

### 3. 没做或没验证的

浏览器 e2e、Git 暂存和提交由统筹执行。

### 4. 发现与建议

故障来自测试从本机存储读取分享答卷。任务 178 的编辑入口已能从分享链接取得所需答项，本次修正集中在回归测试和任务记录。
