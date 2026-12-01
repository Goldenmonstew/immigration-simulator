# 任务 152：日本——"改革后"一栏（2027-04-01 起的永住取消与职权变更）

实现者：Claude Opus 5.5（子 agent）。分支 `fable/152-jp-reform-column`。原文于 2026-11-29 从官方渠道取得，快照在私有快照库（`policy-sources/`），不进公开仓库。

下方第 1–4 节记录初版交付，初版表格中的判断口径供追溯。现行实现的修订见文末历次审核修正，第 8 号使用专用答项，证据日期的现行口径及回归见[审核修正（review152-6）](#审核修正review152-6)。

## 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| 2040 | `Docs: 登记日本永住取消指南与适正化 Q&A，补第22条の4、第22条の6 定位与待定事项` | SRC-630、SRC-631；SRC-441 补定位；PD-500、PD-501；`sources.ts` 两条链接。 |
| 2041 | `Feat: 日本新增 2027-04-01 起永住取消与职权变更的规则集参数` | `jp.pr-revocation-2027-04`（`basedOn: jp.current-law-2026-11`）。 |
| 2042 | `Feat: 日本引擎加 2027-04-01 起永住取消与职权变更一栏` | `japan-full-revocation.ts`、`evaluateJapanFull` 第二栏、24 条测试。 |
| 2043 | `Feat: 日本结果页、对比页、问卷与政策页加 2027-04-01 起永住取消一栏` | 页面、问卷、政策页、游戏只取现行一栏、单测与 e2e。 |
| 2044 | `Test: 日本第二栏 e2e 先展开问卷的证据分组` | e2e 修正。 |
| 2045 | `Docs: 任务 152 报告` | 本报告。 |

### 1.1 原文与调研摘要的对照

- 修正法：令和6年法律第60号（2024-06-21 公布），施行日 2027-04-01（SRC-555 施行期日政令 p1；附則第1条）。
- 修正后入管法（SRC-441，e-Gov 2027-04-01 施行版）：
  - 第22条の4第1項新增第8号（永住者不遵守本法规定的义务〔第11、12号住居地申报除外〕，或故意不支付公租公課）、第9号（永住者因所列刑法章节与特别法罪名被判拘禁刑）；原第8–10号（住居地申报）顺延为第10–12号，这三项现行法已有，不是新事由。
  - 第1項本文把难民认定与补完的保护对象者认定者除外。
  - 第22条の6：因第8、9号取消时，除认定不宜继续在留外，依职权许可变更为永住者以外的在留资格。
  - 第22条第2項写明"この法律に規定する義務の遵守、公租公課の支払等"。
  - 附則第25条：适用第8号时充分考虑以往缴纳情况与现在的生活状况。附則没有第8、9号适用于施行前事实的经过措置。
- 运用指南：出入国在留管理庁「永住者の在留資格の取消しに関するガイドライン」（令和８年１０月１日策定，SRC-630）是正式指南，本任务按它实现；另有「永住許可制度の適正化Q＆A」（SRC-631）。
- 与调研摘要的差异：
  - 摘要只写"永住取消指南，2027-04-01 起运用"。原文指南 2026-10-01 已策定公布，取消事由自 2027-04-01 施行。
  - 摘要所列的"特定刑事定罪"，原文限于第9号所列罪名的拘禁刑（含缓刑，不含罚金、过失交通事故、道路交通法违反，SRC-631 Q11）。
  - 摘要没有提到的两点：难民与补完的保护认定者除外（第22条の4第1項本文），特別永住者不是对象（SRC-631 Q1）。
  - 永住许可要件：SRC-631 Q7 写明第22条第2項的写入不新增也不加严要件。永住许可指南没有随修正法另行修订；2027-04-01 起递交适用的仍是 2026-10-01 改定版（SRC-114），现行一栏早已按递交日适用它，两栏相同。

### 1.2 第二栏的每项条件

规则集 `jp.pr-revocation-2027-04`：`kind: 'LAW'`，`status: 'IN_FORCE_FUTURE_VERSION'`，`effectiveFrom: 2027-04-01`（参数 `effectiveFrom`，SRC-555、SRC-441 附則第1条）。

**第二栏何时出现**：只在选了永住路径时出现，归化与再入国不受这部法律的取消条文影响。

**第二栏的内容**：
- 尚未持永住的人：每条永住路径沿用现行一栏的递交评估。检查项逐条相同，状态、最早日期与"还差什么"分别计算，结果相同。之后加"永住许可要件"说明一项与"批准后事项"四项。
- 已持永住的人（在留资格选"永住者"）：只显示"永住者在留资格的维持"一条，不显示递交日期。现行一栏对这类人仍显示"不适用"。

| 条件（检查 ID） | 原文定位 | 与现行法律的差别 | 实现 | 测试 |
|---|---|---|---|---|
| 永住许可要件（`jp.pr.reform-requirements`，说明） | SRC-441 第22条第2項；SRC-631 Q7；SRC-114 第6 (p13) | 措辞写入法律，要件不变 | 恒为满足的说明项 | `the reform column repeats the filing assessment and adds the after-approval grounds` |
| 遵守入管法规定的义务（`jp.pr.revocation-duties`） | SRC-441 第22条の4第1項第8号；SRC-630 第2の1 (p3–p5)；SRC-631 Q8 | 新增取消事由 | 沿用现有问卷答案"在留卡义务"：是→满足，否→不满足，未答→待确认。说明写明一次失念不设想据此取消 | `a permanent resident gets a retention pathway…`（未履行义务→不满足） |
| 没有故意不缴公租公課（`jp.pr.revocation-public-charges`） | SRC-441 第8号、附則第25条；SRC-630 第2の2 (p5–p7)，注2 (p6)；SRC-631 Q9、Q10 | 新增取消事由 | 纳税、年金、医保三项都按期或豁免→满足。任一迟缴或未缴时看新问题"未缴原因"：不得已、按约分納或猶予、雇主未缴（参数 `notIntentionalReasons`，SRC-630 (3)② ア・イ・エ）→满足；有能力未缴或不回应督促→不满足；未答→待确认 | `item 8 public charges with %o and reason %s is %s`（7 组） |
| 持永住期间没有因第9号所列罪名被判拘禁刑（`jp.pr.revocation-conviction`） | SRC-441 第9号；SRC-630 第2の3 (p7)、第4の2(3) (p11)；SRC-631 Q11 | 新增取消事由 | 刑事记录为无、罚金、少年处分、仅逮捕、交通处罚→满足；"其他"→待确认。"拘禁刑等"时看新问题"罪名与判处时间"：非所列罪名或取得永住前→满足；持永住期间、2027-04-01 前→待确认（PD-500）；持永住期间、2027-04-01 及以后→不满足 | `item 9 with history %s and sentence %s is %s`（9 组） |
| 职权变更或取消（`jp.pr.revocation-outcome`） | SRC-441 第22条の6第1項；SRC-630 第4の1–3 (p9–p11)；SRC-631 Q12–Q14 | 新增 | 无事由不满足→满足（说明）。有事由不满足→待确认（PD-501），说明列出指南的取消相当事例，并写明多数变更为定住者（参数 `usualConversionStatus`） | `a permanent resident gets a retention pathway…` |
| 除外：难民或补完的保护认定 | SRC-441 第22条の4第1項本文（参数 `excludedRecognitions`） | — | 三项事由标"不适用"并写明理由 | `recognition as %s excludes the revocation grounds` |
| 除外：特別永住者 | SRC-631 Q1（参数 `notCoveredStatuses`） | — | 同上 | `special permanent residents are outside the scheme` |

**两栏的关系**：
- 第二栏每条结果的摘要按日期说明适用状态。持永住者的维持一条按模拟日，申请路径按递交日。
  - 早于 2027-04-01："本栏是已经立法、2027-04-01 起施行的规则，在此之前不适用"。
  - 当日及以后："2027-04-01 起本栏的规则已经施行；现行法律一栏不含这些取消事由"。
- 结果页与对比页顶部另有一句提示，写明第二栏不是现行法律（`jp.result.reformNotice`）。
- 测试：`before the effective date the column says the rules do not apply yet`。

**现行一栏不变的回归**：
- `the current-law column is identical with or without the reform-only answers`（引擎）。
- `an old share without the reform answers keeps its current-law result and leaves the new conditions undetermined`（web）。
- 原有日本引擎与 web 测试全部照旧通过。

**`policyAsOf`**：有第二栏时取两栏核对日的较晚者，即 2026-11-29（`docs/versioning.md` §5.2）。为此改了 `japan-full.test.ts` 一处断言。

### 1.3 页面

- **结果页与对比页**：`japan-module.ts` 的 `run` 对所有栏补递交日说明与金额格式，跳过维持一条。新增 `resultNotes`：选了永住路径时，或在对比页，显示第二栏提示。共用组件未改，栏、徽章与跳转按钮由现有 `displayedColumns` 按规则集渲染。
- **问卷**（第 4 步"素行、公共义务与在留活动"分组）新增两问：
  - `listedOffenceSentence`：只在刑事记录选"拘禁刑等"时显示。
  - `unpaidReason`：只在任一缴费项选"迟缴后缴清"或"仍欠缴"时显示。
  - 两问都写进字段表 `prStatusSections.prConduct`，走现有的取值检查（非法值回读拒收，有测试）。
  - 显隐由 `hiddenJapanPrAnswer` 判断。渲染（`evidence-fields.tsx`）与 `activeJapanAnswers` 共用这个判断，所以隐藏的答案不进分享，也不参与评估。本机草稿保留这些答案。
  - 选项文案里的施行日从参数填入。
- **政策页**：规则集卡片"永住取消与职权变更（修正入管法）"，状态"已立法，2027-04-01 起生效"。另加规则目录 5 条（`japanRevocationRules`）、参数表（施行日、除外认定、特別永住者、不视为故意的理由、第9号罪名清单、通常变更的资格）、变更记录 2027-04-01 一条；来源链接补 SRC-630、SRC-631。
- **中英文案**：`japan-form.ts`、`japan-module.ts`。

### 1.4 游戏

- 日本游戏不改规则，但引擎现在会多出第二栏。为了让游戏仍只按现行法律评估，`packages/game/src/packs/jp/rules.ts` 的 `evaluate` 只保留第一栏（改了一处）。
- 结局链接回读结果页时出现两栏，现行一栏与游戏内结果一致（原测试）。
- 第二栏三项事由都为满足：游戏草稿填了"无刑事记录"与"按期缴纳"，两个新问题不需要回答，所以没有缺答。测试：`japan-game.test.tsx` 的 `the ending link opens the same %s timeline…` 加了断言。

### 1.5 共用文件的改动（方便与任务 151、153 合并）

- `apps/web/lib/sources.ts`：在 `SRC-590` 之后加 `SRC-630`、`SRC-631` 两行。
- `docs/SOURCES.md`：表格在 SRC-590 行后加两行，文末加两节登记备注；SRC-441 备注第一条补长句。
- `docs/pending-details.md`：文末加一节。
- `packages/policy-data/src/index.ts`：日本导出后加一行。
- `result-view.tsx`、`policy.ts`、`country-module.ts`、`i18n/en.ts`、`i18n/zh-CN.ts` 未改。

## 2. 怎么验证的

- 完整验收：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build`，日志 `<scratchpad>/gate-152.log`，`GATE EXIT 0`。
  - 测试：error-report 3、policy-data 67、engine 6561（1 skipped）、game 1632、web 1667、scripts 28，全部通过；英国平衡测试未超时。
  - build 完成静态导出。
  - 这次验收之后只改了 e2e 文件（commit 2044），单独跑了 e2e 的 `tsc` 与 `eslint`。
- e2e：`cd apps/e2e && E2E_PORT=4523 npx playwright test tests/japan.spec.ts tests/japan-game.spec.ts --project=desktop --reporter=line`，日志 `<scratchpad>/e2e-152.log`，20 passed，退出码 0。
  - 新增一条 e2e：从问卷到结果，两栏与徽章都出现，第二栏的"故意不缴"为待确认；对比页两栏都出现，把递交日改到施行日前后，第二栏的说明随之变化。
  - 跑前确认端口空闲，跑完删除 `apps/e2e/test-results`，4523 无监听。
- 单测：
  - 引擎 `packages/engine/test/japan-revocation.test.ts`，24 条。
  - web `apps/web/test/japan-reform-column.test.tsx`，10 条：两栏与徽章中英文、只有归化时没有第二栏、问题显隐与分享过滤、旧分享回读、非法值拒收、持永住者、对比页、政策页。
  - 游戏回读断言见 §1.4。
- 截图：用 worktree 的 Playwright，对本地构建（`node serve.ts`，端口 4524，按 PID 停止）截取结果页，放 `<scratchpad>/t152/result-{1440,390}-{zh-CN,en}.png`。看到的内容：
  - 桌面两栏并排：左栏"日本现行及已公布规则"，徽章"现行法律"；右栏"2027-04-01 起：永住取消与职权变更"，徽章"已立法，2027-04-01 起生效"。英文版右栏徽章为 "Laid, in force from 2027-04-01"。
  - 两栏上方有黄色提示，说明第二栏不是现行法律。
  - 右栏的"批准后事项"中，"没有故意不缴公租公課（第8号）"在待确认一组，说明末尾提示选择未缴原因；"遵守入管法规定的义务"同样标"批准后事项"。
  - 手机 390：两栏上下排列，顶部两个跳转按钮分别指向两栏，截图中没有内容超出屏宽。
- 快照 SHA-256 用 `shasum -a 256` 计算后写入登记表。

## 3. 没做或没验证的

- 第9号对施行前已判处拘禁刑的适用没有原文依据，输出待确认（PD-500）。变更还是取消、变更后的在留期间由法务大臣个案判断（PD-501）。
- 第8号前段义务违反若发生在施行前，指南没有写明如何处理。引擎按问卷现在的答案（是否已履行义务）判断，说明里写明"施行后仍未履行的可构成取消事由"，没有另设 PD。
- 已持永住者走"维持"一条时，现行问卷的许多永住申请问题（收入、语言等）对这一条无关，但仍会被问到。本任务没有为持永住者另做一套问卷。
- 修正法新旧对照条文 PDF 没有另存，条文以 e-Gov 合并后的 2027-04-01 施行版（SRC-441）为准。
- 只跑了 brief 指定的两个 e2e 文件。

## 4. 发现与建议（范围外，未实现）

- 共用徽章英文 `policy.IN_FORCE_FUTURE_VERSION.effectiveFrom` 为 "Laid, in force from {date}"，"Laid" 是英国议会的说法。日本这部法律已公布（promulgated），用 "Enacted, in force from {date}" 更准确；英国的 `rule-set-columns.test.tsx` 断言了现有文案，属共用改动，未改。中文"已立法"准确。
- 现行一栏标题"日本现行及已公布规则"在有了第二栏后容易混淆，可考虑改为"日本现行规则"。这会改动现行一栏的显示，本任务没有改。
- 第22条の4第1項第7号（配偶者活动 6 个月未行）、第10–12号（住居地申报）的现行取消事由，日本问卷没有作为取消风险评估。
- SRC-631 Q14 提到，若永住被取消或变更，以配偶身份持「永住者の配偶者等」的配偶须改为「定住者」等。持该资格的子女不受影响。家族路径没有建模配偶的资格变更。

## 审核修正（review152-1）

### 1. 做了什么

建议的 commit **`Fix: 修正日本永住改革评估、问卷与展示（review152-1）`**（PROGRESS 2046）。

1. 欠缴原因不足以确认故意时输出 `UNKNOWN`。个人三项按期缴费仍须核对持永住期间的其他公租公課，包括未申报和实际掌管的法人。补上「准生活保护措施」选项。依据 SRC-630 第2の2（p5–p7）、SRC-631 Q9–Q10，见 PD-504。
2. 第8号义务检查使用持永住期间的适用义务、正当理由和时间。旧在留卡答案单独为 `UNKNOWN`。说明第23条在留卡可替代护照、未满法定年龄免于携带，以及提示义务另行核对。施行前已结束的义务违反，以及申请阶段无法确定的获批后事实均为 `UNKNOWN`。依据 SRC-441 第22条の4第1項第8号、第23条第1–3項、第5項，SRC-630 第2の1、第2の2 注2，见 PD-502、PD-503、PD-505。
3. 第22条の6 区分没有事由或明确除外、事由待确认和法务大臣的处分待确认。说明法务大臣拟按第8或第9号取消时原则上依职权变更，以及附則第25条对第8号两种事由的考量。按 SRC-631 Q14 将家属说明收窄为以配偶身份持「永住者の配偶者等」者。依据 SRC-441 第22条の6、附則第25条，SRC-630 第4（p9–p11），SRC-631 Q12–Q14、Q17，见 PD-501。第9号证据缺失另见 PD-506。
4. 改革栏使用实际递交评估日期。仍在旅途中时分别说明拟递交日与用于在留时间检查的返日。持永住者的维持栏按所选评估日跨施行日重算。许可说明补 SRC-114 第6节（p13）对施行前部分在审案件的收入和公共负担保留条款。取消事由适用于获批后持永住期间的事实。
5. 难民认定、补完的保护认定和特別永住者共用引擎的除外判断。问卷隐藏改革专用题，分享原始载荷过滤这些答案。依据 SRC-441 第22条の4第1項本文和 SRC-631 Q1。
6. 日本归化单路径结果和对比页恢复现行徽章和全宽单栏，改革提示只随实际改革栏出现。游戏评估使用现行核对日，结局内恢复全宽单栏。日本英文徽章为 “Enacted, in force from {date}”。SRC-631 备案锚点改为 `#q01`–`#q17`。

**提交文件**

- 引擎及规则测试 `packages/engine/src/{index,japan,japan-full,japan-full-pr,japan-full-revocation}.ts`、`packages/engine/test/japan-revocation.test.ts`。
- 参数与游戏 `packages/policy-data/src/parameters/japan-revocation-2027-04.ts`、`packages/game/src/packs/jp/rules.ts`。
- 网页 `apps/web/app/japan/whatif/controls.tsx`、`apps/web/components/{policy-status,result-view,whatif-lab}.tsx`、`apps/web/i18n/countries/{japan-form,japan-module}.ts`、`apps/web/lib/{country-module,japan-fields,japan-module,japan-policy-rules,japan-policy,policy}.ts`。
- 页面测试 `apps/web/test/{japan-game,japan-reform-column}.test.tsx`、`apps/e2e/tests/japan.spec.ts`。
- 项目记录 `PROGRESS.md`、`docs/SOURCES.md`、`docs/pending-details.md`、`docs/tasks/reports/152-jp-reform-column.md`。

### 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过。共 9,992 项通过，1 项按测试配置跳过。
- `pnpm build` 通过，静态导出 84 页。
- `pnpm --filter @uk-immigration/engine exec vitest run test/japan-revocation.test.ts` 通过 40 项。`pnpm --filter web exec vitest run test/japan-reform-column.test.tsx test/japan-game.test.tsx test/rule-set-columns.test.tsx` 通过 35 项。
- 将 `git show origin/main:<文件>` 取得的实现用于临时 Vitest 对照，6 项通过。中英文的代表性日本现行栏完整输出、归化单路径结果和对比页的静态 HTML、两名游戏角色的完整结果及结局栏静态 HTML 均相同。英国结果和对比页的双语静态 HTML 也相同。
- `node scripts/check-sensitive.mjs --all` 与 `git diff --check` 通过。已从官方快照核对 SRC-631 的 `#q01`–`#q17`。

### 3. 没做或没验证的

- 多笔欠缴和多笔判刑仍各用一个答案。中英文题面提示多笔时按最不利的一笔作答。
- 浏览器 E2E 和截图验收由统筹执行。Git 提交由统筹代办。

### 4. 发现与建议

- 本轮沿用已登记的官方快照。配偶的资格变更作为说明展示，家族路径仍需单独核对。

## 审核修正（review152-2）

### 1. 做了什么

建议的 commit **`Fix: 修正日本永住改革适用范围、回溯日期和递交过渡说明（review152-2）`**。

1. 问卷和分享过滤继续复用引擎的改革适用判断。确认具有日本国籍后，四个改革专用字段均隐藏并从分享载荷移除，第二栏及四项取消／处分检查均显示不适用。回归覆盖普通在留与残留永住状态。来源为 SRC-631 Q1（`#q01`）。
2. 原模拟日作为维持证据的参考日。评估日不早于施行日但早于原模拟日时，若只知道义务违反或判刑发生在施行日及以后，相关检查为 `UNKNOWN`，职权处分不提示已有事由。依赖个案欠缴原因的结论同样需要该日证据，已确认在取得永住前结清的记录仍可排除。回归覆盖两个评估日均在施行后、对比链接回读和施行日当天的检查。来源为 SRC-441 第22条の4第1項第8、9号及第22条の6、SRC-630 第2の1–3（p3–p7）、SRC-631 Q8–Q11，记录在 PD-503、PD-504、PD-506。
3. 第二栏双语说明纳入改定日前递交且在改定日仍在审的案件，以及改定日起至完整新版施行前递交的案件。两组均沿用旧版主体，收入与公共负担适用新版第2の4(2)及第2の5(7)。回归断言改定日前后递交时，两栏的收入和公共负担检查一致。来源为 SRC-114 第6（p13）及适用公告。现行法律栏和游戏沿用原计算。
4. 旧分享回归样本的四个改革字段全部缺失。回读后四项相关检查均为 `UNKNOWN`，现行栏与填入改革答案的结果相同。

**提交文件**

- `packages/engine/src/japan-full-revocation.ts`
- `packages/engine/test/japan-revocation.test.ts`
- `apps/web/test/japan-reform-column.test.tsx`
- `docs/SOURCES.md`
- `docs/pending-details.md`
- `PROGRESS.md`
- `docs/tasks/reports/152-jp-reform-column.md`

### 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过。Vitest 各包和脚本测试合计 10,000 项通过，1 项按测试配置跳过。
- `pnpm build` 通过，静态生成 84 页。
- `git diff --check` 和 `node scripts/check-sensitive.mjs --all` 通过。

### 3. 没做或没验证的

- 浏览器 E2E 和截图验收由统筹执行。Git 提交由统筹代办。

### 4. 发现与建议

- 多笔欠缴或判刑各用一个答案。中英文题面已提示按最不利的一笔作答，结果依赖填答者正确选出这笔记录。

## 审核修正（review152-3）

### 1. 做了什么

建议的 commit **`Fix: 修正日本永住改革证据的模拟日判断（review152-3）`**（PROGRESS 2051）。

- 问卷改模拟日、对比页改期、草稿和分享回读共用 `japanRevocationAnswersAsOf`，引擎直接调用时也使用这一判断。两个「施行后」答项要求原模拟日和证据截止日均已到施行日。日期回溯时，四项改革专用答项里无法确认截至该日的事实回到待确认，第22条の6随之按可用证据重算。既有时间锚点能确认的施行前、获批前记录仍可用于评估。即使已确认某笔欠缴在获批前结清，回溯仍须核对其他公租公課。依据 SRC-441 第22条の4第1項第8、9号及第22条の6、SRC-630 第2の1–3（p3–p7）、SRC-631 Q8–Q11，已更新 PD-503、PD-504、PD-506。
- 双语问卷提示按截至模拟日的记录填答。第9号批准后检查为 `MET` 时，申请人会看到说明，明确该结果只描述当前已知记录，获批后按届时持永住期间的事实判断。依据 SRC-630 第2の3（p7）、SRC-631 Q11。
- 回归覆盖问卷回退后再改到施行后、施行后两个日期之间回溯、旧草稿及旧分享回读、历史记录锚点、现行栏结果和双语说明。旧测试的跨施行日断言改为 `UNKNOWN`。

**提交文件**

- `packages/engine/src/index.ts`、`packages/engine/src/japan-full-revocation.ts`、`packages/engine/test/japan-revocation.test.ts`
- `apps/web/lib/japan-draft.ts`、`apps/web/i18n/countries/japan-form.ts`、`apps/web/test/japan-questionnaire.test.tsx`、`apps/web/test/japan-reform-column.test.tsx`
- `docs/pending-details.md`、`PROGRESS.md`、`docs/tasks/reports/152-jp-reform-column.md`

### 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过。共 10,007 项测试通过，1 项按配置跳过，其中现行栏和游戏回归通过。
- `pnpm build` 通过，静态生成 84 页。
- `shasum -a 256` 核对 SRC-441、SRC-630 PDF、SRC-631 的既有快照，三项与 `docs/SOURCES.md` 登记一致。
- `git diff --check` 与 `node scripts/check-sensitive.mjs --all` 通过。

### 3. 没做或没验证的

- 浏览器 E2E 和截图验收由统筹执行。Git 提交由统筹代办。

### 4. 发现与建议

- 多笔欠缴、判刑仍各用一个答案。题面提示填最可能构成事由的一笔，结论依赖填答者正确选出该记录。
- 旧记录仅有时间区间和保存的模拟日。若旧档的原模拟日已被覆盖，且保存日与答案表面相容，回读无法判断未记录的事实日期。

## 审核修正（review152-4）

### 1. 做了什么

建议的 commit **`Fix: 按作答时的评估日保存日本永住改革证据（review152-4）`**（PROGRESS 2052）。

- 第 8、9 号的四个改革专用答项各自保存作答时的维持评估日或拟递交日。未选拟递交日时用当时的模拟日。问卷、对比页、草稿和分享回读共用 `japanRevocationAnswersAsOf`。评估日不变时，推进模拟日仍保留已确认的答项。回溯到证据日之前且缺少独立时间锚点，或答项所述事实与评估时间不符时，相关事实回到待确认。施行后事实还须能在答项的证据日成立。旧草稿和旧分享缺证据日时用原模拟日保守判断。
- 四题中英文提示改为按截至评估日已知的事实作答。报告开头指向本轮及历次审核修正。依据 SRC-441 第22条の4第1項第8、9号及第22条の6、SRC-630 第2の1–3（p3–p7）、SRC-631 Q8–Q11，更新 PD-503、PD-504、PD-506。

**提交文件**

- 引擎及测试 `packages/engine/src/{index,japan-full-pr,japan-full-revocation}.ts`、`packages/engine/test/japan-revocation.test.ts`。
- 问卷、草稿及网页测试 `apps/web/app/japan/simulate/page.tsx`、`apps/web/i18n/countries/japan-form.ts`、`apps/web/lib/japan-draft.ts`、`apps/web/test/{japan-questionnaire,japan-reform-column}.test.tsx`。
- 项目记录 `PROGRESS.md`、`docs/pending-details.md`、`docs/tasks/reports/152-jp-reform-column.md`。

### 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过。共 10,011 项测试通过，1 项按配置跳过。
- `pnpm build` 通过，静态生成 84 页。`git diff --check` 与 `node scripts/check-sensitive.mjs --all` 通过。
- 两个审核实测在修正前均失败。修正后验证较早评估日新作答和仅推进模拟日两种场景，两项第 8 号结果均为 `MET`。回归覆盖问卷重渲染、对比、草稿和分享回读，以及评估日提前后回到 `UNKNOWN`。
- 引擎用例覆盖四个答项证据日不同及施行前不能确认施行后事实。现行法律栏和游戏沿用原评估，纳入回归。
- 已核对 SRC-441、SRC-630 PDF 和 SRC-631 现有快照，三个 SHA-256 均与登记一致。

### 3. 没做或没验证的

- 浏览器 E2E 和截图验收由统筹执行。Git 暂存与提交由统筹代办。

### 4. 发现与建议

- 多笔欠缴或多笔判刑仍各录一笔，结果依赖填答者选出最可能构成事由的一笔。例如一笔欠缴按约分期、另一笔经反复催缴仍未付时，选填分期的记录可能漏掉后一笔风险。
- 如果旧档的原模拟日已被覆盖，现有数据无法还原真正的作答证据日。

## 审核修正（review152-5）

### 1. 做了什么

建议的 commit **`Fix: 统一日本永住改革答项的时间语义（review152-5）`**（PROGRESS 2053）。

- 四项改革专用答项各自保存作答时的证据日 `E = min(A, S)`。`A` 是维持评估日或拟递交日，`S` 是模拟日。无事由答项仅在 `A ≤ E` 时用于评估，已报告事实仅在 `E ≤ min(A, S)` 时用于评估。后者包括已经报告的义务违反、判刑、其他公租公課问题和可能故意不缴的事实。施行后事实的证据日还须达到政策参数所载的施行日。
- 问卷、对比页、草稿及分享回读和引擎共用 `japanRevocationAnswersAsOf`。固定评估日推进模拟日时，已有效的两类答案都保留。重填按当时两日期计算证据日并立即参与评估。如果拟递交日晚于模拟日，问卷、草稿和分享仍保留截至模拟日的记录，超过证据日的无事由结论为 `UNKNOWN`。调回证据覆盖的日期后，可在对比中使用原记录。缺证据日的旧档沿用原模拟日保守判断，回溯时保留既有的独立时间锚点。
- 第五轮两项复现均已覆盖。固定拟递交日回退模拟日时，已确认的义务违反和拘禁刑回到 `UNKNOWN`，职权处分也回到待确认。维持评估日推迟至证据日之后时，原两项第 8 号无事由结论回到 `UNKNOWN`。
- 表驱动回归交叉覆盖两类答案与评估日、模拟日分别提前或推后、两日同动，以及 review152-3 至 review152-5 的实测日期和答案。覆盖重填、对比、草稿、分享和直接引擎入口，并补上不存在的日期、非字符串、未知字段和数组在草稿及分享回读时的拒收断言。
- 更新双语问卷提示及 PD-503、PD-504、PD-506。依据 SRC-441 第22条の4第1項第8、9号及第22条の6、SRC-630 第2の1–3（p3–p7）、SRC-631 Q8–Q11。证据日是模拟器对已知事实覆盖范围的约定，施行日继续走 `packages/policy-data`。现行法律栏和游戏通过现有回归。

**提交文件**

- `packages/engine/src/{index,japan-full-pr,japan-full-revocation}.ts`
- `packages/engine/test/japan-revocation.test.ts`
- `apps/web/app/japan/simulate/page.tsx`
- `apps/web/lib/japan-draft.ts`
- `apps/web/i18n/countries/japan-form.ts`
- `apps/web/test/{japan-questionnaire,japan-reform-column}.test.tsx`
- `docs/pending-details.md`、`PROGRESS.md`、`docs/tasks/reports/152-jp-reform-column.md`

### 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过。共 10,023 项测试通过，1 项按配置跳过。
- `pnpm build` 通过，静态生成 84 页。`git diff --check` 和 `node scripts/check-sensitive.mjs --all` 通过。
- `shasum -a 256` 核对 SRC-441、SRC-630 PDF 及 SRC-631 的既有快照，三项与 `docs/SOURCES.md` 登记一致。

### 3. 没做或没验证的

- Git 暂存和提交、浏览器 E2E 及截图验收由统筹执行。

### 4. 发现与建议

- 多笔欠缴或判刑仍各录一笔。一笔按约分期、另一笔经反复催缴仍未付时，只录分期记录可能漏掉后一笔风险。题面提示选最可能构成事由的一笔。
- 旧档如果已经覆盖原模拟日，或上一版已把较晚的拟递交日存成证据日，现有字段无法还原作答当时的两日期。有疑问时可在目标日期下重答。

## 审核修正（review152-6）

### 1. 做了什么

建议的 commit **`Fix: 改期保留日本永住改革答案并按证据日评估（review152-6）`**（PROGRESS 2054）。

问卷在用户作答时保存 `E = min(A, S)`。改期、草稿回读、对比和分享保留原答案与 E。对比页和回读结果通过引擎使用 `japanRevocationAnswersAsOf`，问卷用同一函数显示证据不足的双语提示。旧档缺 E 时仍按原模拟日保守判断，首次改模拟日时单独保留原模拟日。现行法律栏的品格检查继续读取原刑事记录字段。

| 答案类别 | 本次评估可用条件 | 覆盖不足时 |
|---|---|---|
| 无事由，例如未违反义务、无其他公租公課问题、拘禁刑罪名不在第 9 号清单 | `A ≤ E ≤ S` | `UNKNOWN` |
| 已报告事实，例如已确认违反义务、已被判刑或已报告其他公租公課问题 | `E ≤ min(A, S)`。若答案限定为施行后事实，E 还须达到施行日 | `UNKNOWN` |
| 「无刑事记录」在第二栏第 9 号中的使用 | `A ≤ E ≤ S` | 第二栏第 9 号为 `UNKNOWN` |

S 为当前模拟日，A 为当前维持评估日或拟递交日，E 为作答时保存的证据日。若 A 晚于 S，无事由类答案恒为 `UNKNOWN`。早于施行日的维持评估仍显示不适用。上述日期关系是模拟器对证据覆盖范围的约定。法定适用范围与施行日沿用政策参数，定位为 SRC-441 第22条の4第1項第8、9号及第22条の6，SRC-630 第2の1–3（p3–p7），SRC-631 Q8–Q11。已更新 PD-503、PD-504、PD-506 的解释。

**提交文件**

- `packages/engine/src/{index,japan-full-pr,japan-full-revocation}.ts`
- `packages/engine/test/japan-revocation.test.ts`
- `apps/web/app/japan/simulate/page.tsx`
- `apps/web/i18n/countries/japan-form.ts`
- `apps/web/lib/japan-draft.ts`
- `apps/web/test/{japan-questionnaire,japan-reform-column}.test.tsx`
- `docs/pending-details.md`、`PROGRESS.md`、`docs/tasks/reports/152-jp-reform-column.md`

### 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过。共 10,064 项通过，1 项按配置跳过。游戏测试 1,632 项全部通过。
- 三类答案各覆盖 S、A、E 的 13 种大小关系。第三至六轮的实测按操作顺序复现，各步分别断言原答案及 E、问卷选中值、第二栏状态及处分提示，并核对草稿及分享回读。另覆盖重填、非法证据日拒收及旧档改期。现行栏与缺 E 的同输入做对照。
- `pnpm build` 通过，静态生成 84 页。`git diff --check` 与 `node scripts/check-sensitive.mjs --all` 通过。
- `shasum -a 256` 核对 SRC-441、SRC-630 PDF、SRC-631 现有快照，三项与 `docs/SOURCES.md` 的登记一致。

### 3. 没做或没验证的

- Git 暂存与提交、浏览器 E2E 和截图验收由统筹执行。

### 4. 发现与建议

- 多笔欠缴或判刑仍分别只录一笔。一笔获准分期、另一笔经反复催缴仍未付时，只录分期记录可能漏掉后一笔风险。题面已提示选最可能构成事由的一笔。
- 以配偶身份持「永住者の配偶者等」者会看到改换资格提示。可转资格或衔接结果仍待个案确认。依据 SRC-631 Q14。
- 旧版本已经清除的答案，以及没有记录下来的真实作答日期，无法从旧档恢复。缺 E 的旧档使用可取得的原模拟日保守判断。

## 审核修正（review152-7）

### 1. 做了什么

建议的 commit **`Fix: 统一日本永住改革栏第9号的证据日判断（review152-7）`**（PROGRESS 2055）。

问卷为刑事记录选项保存作答时的证据日 `E = min(A, S)`。A 为评估日，S 为模拟日。改期、草稿和分享保留答案及证据日。第二栏统一核对实际决定第9号结论的答项。拘禁刑采用罪名与时间子答项的证据日，其余记录采用主答项的证据日。

凡得出没有第9号事由，均须满足 `A ≤ E ≤ S`，超出覆盖范围时为 `UNKNOWN`。缺 E 的旧档仅在原模拟日可以确认无事由，且该日须在当前模拟日内。适用范围内，两项第8号和第9号都确认无事由时，第22条の6才显示不适用。已报告事实继续使用第六轮的日期规则。更新了 PD-501、PD-506。

法定条件定位于 SRC-441 第22条の4第1項第8、9号及第22条の6第1項、SRC-630 第2の3（p7）、SRC-631 Q11。日期覆盖是模拟器对已知事实的评估约定。施行日继续由 `packages/policy-data` 提供。

**提交文件**

- `packages/engine/src/japan-full-revocation.ts`
- `packages/engine/test/japan-pr-fixture.ts`、`packages/engine/test/japan-revocation.test.ts`
- `apps/web/app/japan/simulate/page.tsx`、`apps/web/lib/japan-draft.ts`、`apps/web/test/japan-questionnaire.test.tsx`
- `docs/pending-details.md`、`PROGRESS.md`、`docs/tasks/reports/152-jp-reform-column.md`

### 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过。共 10,584 项通过，1 项按配置跳过。游戏的 1,632 项测试全部通过。
- `pnpm build` 通过，静态生成 84 页。`git diff --check` 与 `node scripts/check-sensitive.mjs --all` 通过。
- 从问卷字段表读取全部刑事记录和罪名与时间选项，含两字段未作答，共 40 种组合 × 13 种日期关系。逐例核对第9号、第22条の6和现行法律栏。
- 第七轮新增流程在修正前有 6 项失败，修正后均通过。覆盖问卷作答、对比页推进日期、草稿和分享回读、重答两项第8号、调回原证据日及重答第9号。对拘禁刑另核对只重答主答项时，子答项的证据日仍为原日期。覆盖缺刑事记录证据日的旧档。
- `shasum -a 256` 核对 SRC-441、SRC-630 PDF、SRC-631 现有快照，三项与登记一致。

### 3. 没做或没验证的

- Git 暂存与提交、浏览器 E2E 和截图验收由统筹执行。

### 4. 发现与建议

- 欠缴和判刑目前各录一笔。一笔获准分期、另一笔经反复催缴仍未付时，只录分期记录可能漏掉后一笔风险。题面已提示填最可能构成事由的一笔。
- 若永住资格被取消或变更，以配偶身份持「永住者の配偶者等」的人会看到改换资格提示。可转换的资格及衔接结果仍要个案确认。依据 SRC-631 Q14。
- 旧档若已经覆盖原模拟日，现有字段无法还原真实作答日期。
