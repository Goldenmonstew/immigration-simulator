# 任务 190 · 英国指定福利供养与住宿测算

## 1. 做了什么

**建议的 commit** `Feat: 实现英国伴侣指定福利的供养与住宿测算（任务 190）`

- **参数与引擎** `packages/policy-data/src/{index.ts,parameters/uk-family-maintenance.ts}`、`packages/engine/src/{index.ts,types.ts,rules/current-law/family.ts,rules/current-law/family-maintenance.ts,rules/current-law/shared.ts}`。
- **问卷与分享** `apps/web/app/uk/simulate/{form-kit.tsx,steps/benefits.tsx,steps/family-maintenance.tsx}`、`apps/web/i18n/{en,zh-CN}.ts`、`apps/web/lib/{questionnaire,sources,uk-draft}.ts`。
- **测试与基线** `packages/engine/test/{current-law-routes.test.ts,__snapshots__/bilingual.test.ts.snap}`、`apps/web/test/{current-law-inputs.test.tsx,share.test.ts}`。
- **来源与交接** `docs/{SOURCES,pending-details}.md`、`docs/review/adviser-packet.md`、`PROGRESS.md` 第 2760 条、本报告。提交可附 `Co-Authored-By: Codex gpt-6.2-sol <noreply@openai.com>`。

| 项目 | 规则 ID、原文定位与实现 | 与主线输出的差异和测试 |
| --- | --- | --- |
| 供养金额 | `CL-FAMILY-FINANCIAL` 的指定福利替代分支。SRC-024 E-ILRP.1.3(1A)、E-LTRP.3.1(c)、3.3、3.7(c)，SRC-053 ¶11–12B、¶18–20 与 SRC-054 pp9–10、12–18。用已核对的当期周净收入及 FM-SE 合规现金储蓄，储蓄按定居规则除以 52 周并向下舍入至便士。扣每周有凭证的住房成本与 Council Tax 后，以便士比较，等于基准也达标。 | 指定福利替代分支从统一 `UNKNOWN` 改为按证据给出 `PASS`、`FAIL` 或 `UNKNOWN`。通过一般收入或储蓄路径的既有输出继续依原分支。测试 `adequate maintenance compares weekly pence at and below the decision-day benchmark`、`a partner’s specified benefit: adequate maintenance, unknown under PD-075 only when income and savings fall short`。 |
| 家庭费率与日期 | `CL-FAMILY-FINANCIAL`。按 SRC-054 p9 取决定日的费率，从 SRC-780 pp7–8、SRC-781/782 art. 1(3)(g)、art. 20(3)–(5) 及 Schedules 2–3 登记 2025/26 与 2026/27 成年伴侣、受抚养子女和已确认适用的 premiums。决定日缺答、未登记、年度切换起始日不确定或家庭档未确认时继续 `UNKNOWN`，见 PD-620、PD-621。 | 旧答项缺少这些字段时保持 `UNKNOWN`。新答项有独立决定日，跨生效期按适用档比较。测试 `adequate maintenance counts the qualifying children and confirmed premiums`、`adequate maintenance uses the decision date across the registered rate periods`。 |
| 福利证据与住宿 | `CL-FAMILY-FINANCIAL`。SRC-053 ¶12(i)–(ii)、¶12A(f) 与 ¶D，SRC-024 E-LTRP.3.3(b)、3.4、3.9，SRC-054 pp18、20、22–26。收集指定福利和财务证据的明确确认，并核对按申报的合法占有、家庭专用空间、无 public funds 依赖、居住密度及公共卫生合规。金额达标且两项均确认才通过。明确无法满足为 `FAIL`，证据或合规状态仍有待核对则为 `UNKNOWN`，见 PD-075、PD-622。 | 旧答项没有证据或住宿确认时保持待确认。测试 `adequate maintenance distinguishes missing confirmations from explicit no`。 |
| 答项显隐和旧链接 | 五年伴侣主申请路径且申报伴侣在领取指定福利时显示供养问卷。同一路径判断用于分享和引擎分支。改模拟日时保留原递交日与决定日，只有匹配原递交日才读取这组证据。明确答否与缺答分开，旧版载荷可读，非法日期、布尔值和 premium 键被拒收。 | 旧草稿及旧链接继续用既有读回格式。测试 `family financial controls follow eligible episodes on either timeline in %s`、`family maintenance shares dated confirmations and reuses them only for the matching application`、`UK draft and share decoders reject invalid family maintenance answers`。各路径的规则选择沿用现有聚合。五年路径因财务不满足退回 Long Residence 时，既有英语和 Life in the UK 说明可随候选路径切换。 |

## 2. 怎么验证的

- 定向执行 `pnpm --filter @uk-immigration/engine exec vitest run --maxWorkers=4 test/current-law-routes.test.ts` 通过 39 项。执行 `pnpm --filter web exec vitest run --maxWorkers=4 test/current-law-inputs.test.tsx test/share.test.ts` 通过 78 项。
- `pnpm baselines:update` 通过，Web 367 项、引擎 33 项、游戏 4 项。按国家与检查核对差异。英国旧例 `CL-FAMILY-FIVE-YEAR-PARTNER-BENEFIT` 的 `CL-FAMILY-FINANCIAL` 仍为 `UNKNOWN`，更新说明和来源，汇总去掉该分支已不使用的收入和普通储蓄假设。另以 `pnpm --filter @uk-immigration/engine exec vitest run --maxWorkers=4 --update=all test/golden.test.ts` 更新同一英国案例的 adviser packet，golden 结论 JSON 无变化。其他国家、Web 兼容基线及游戏基线没有差异，既有游戏存档与结局链接读回用例继续覆盖。未新增冻结主线输出的 JSON。
- 根目录 `pnpm lint` 和 `pnpm typecheck` 通过。修正 Web 来源目录中的 SRC-783 后，重跑 Web lint、typecheck 及来源目录和分享测试，定向 61 项通过。
- 按验收命令的包顺序串行完成测试。游戏多种子回归耗时较长，改用 `pnpm --filter @uk-immigration/game exec vitest run --testTimeout=60000 --maxWorkers=4 --reporter=verbose` 确认进度，再执行 `pnpm --filter web test`。Vitest 合计通过 12,843 项，跳过 1 项既有引擎测试。游戏通过 1,632 项，Web 通过 3,682 项。
- `node --test scripts/` 通过 34 项。`pnpm --filter web... --workspace-concurrency=1 build` 生成 84 个静态页面，英国问卷、结果和政策页面的 HTML 产物均存在且非空。
- `git diff --check`、`node scripts/check-sensitive.mjs --all` 和四个新增文件的敏感信息检查通过。
- 交叉核对两份年度命令、DWP 确定费率表与下一年度提案，复算四份快照 SHA-256，与 `docs/SOURCES.md` 一致。

## 3. 没做或没验证的

- Git 暂存和提交由统筹执行。浏览器视觉验收及 e2e 由统筹在端口 4581 执行。
- 私有来源目录只读，四份快照暂存于 `<scratchpad>`。已按归档文件名、URL 和 SHA-256 登记，待统筹归档。
  - SRC-780 `2026-02-16-uk-benefit-and-pension-rates.pdf`
  - SRC-781 `2025-03-12-uk-benefits-uprating-order.pdf`
  - SRC-782 `2026-03-02-uk-benefits-uprating-order.pdf`
  - SRC-783 `2026-11-11-uk-proposed-benefit-and-pension-rates.html`

## 4. 发现与建议

- 2027/28 年度费率仍为提案。切换周缺少同等家庭的 benefit week 起点，其他家庭档及个案证据或 EX.1 例外亦可能待核，见 PD-620 至 PD-622。工具依据用户已核对的适用 premiums 和住宿合规确认计算，保留这些项目的未确认状态。

## 审核修正（review190-1）

### 1. 做了什么

**建议的 commit** `Fix: 修正英国伴侣定居的住宿、供养答项与分享（review190-1）`

- `packages/engine/src/index.ts`、`packages/engine/src/rules/current-law/{family,family-maintenance}.ts`、`packages/engine/test/current-law-routes.test.ts`。本次递交的住宿明确答「否」时，普通收入、储蓄口径达标也返回 `FAIL`。普通口径住宿未答时保持既有输出。指定福利口径优先识别证据和住宿明确答「否」，只有缺答或仍待核对时保留相应的 `UNKNOWN`。高低两档同时填报时，供养金额判断返回 `UNKNOWN`。
- `apps/web/app/uk/simulate/steps/{benefits,family-maintenance}.tsx`、`apps/web/lib/questionnaire.ts`、`apps/web/i18n/{en,zh-CN}.ts`、`apps/web/test/{current-law-inputs.test.tsx,share.test.ts}`。问卷、分享和引擎使用递交日的五年伴侣许可及指定福利条件。普通财务已达标时，本组只询问递交日和住宿。首笔修正将其他递交日的整组答复留在本机草稿，下文记载分享行为的更正。补充周净收入提示中的合规第三方资助例外和两档互斥的双语错误。
- `docs/{SOURCES,pending-details}.md`、`PROGRESS.md` 第 2761 条及本报告。住宿依据 SRC-024 E-ILRP.1.3(1A)、E-LTRP.3.4、3.9；证据依据 SRC-053 ¶12、¶12A；可计收入依据 SRC-054 p15、SRC-053 ¶1(b)(i)–(iv)、¶10(d)；高低档互斥依据 SRC-781、SRC-782 Schedule 3 pp33–34 para. 15(5)(b)(i)–(ii)，见 PD-621。提交可附 `Co-Authored-By: Codex gpt-6.2-sol <noreply@openai.com>`。

### 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过。Vitest 通过 12,850 项、跳过 1 项既有测试，仓库脚本通过 34 项。回归覆盖普通收入或储蓄达标但住宿答否、缺金额时证据或住宿答否、当日路线与分享过滤、两年度的高低档组合及双语问卷校验。
- 在只读导出的 `origin/main`（`1d5f9c96`）生成 32 个英国旧情景，分别通过本机草稿、带版本的旧链接和早期无封装链接读回，进行 192 次双语评估对照。旧链接重新编码一致。仅既有指定福利替代分支的 `UNKNOWN` 说明、来源及相应汇总文字有预期差异。
- `pnpm --filter web... --workspace-concurrency=1 build` 通过，生成 84 个静态页面。英国问卷与结果 HTML 存在且非空。`git diff --check` 和 `node scripts/check-sensitive.mjs --all` 通过。
- 核对 SRC-024、SRC-053、SRC-054、SRC-781、SRC-782 的既有快照及 SHA-256，与来源登记一致。

### 3. 没做或没验证的

- Git 暂存、提交和推送由统筹执行。浏览器视觉验收和 e2e 由统筹执行。已复用登记的来源快照。

### 4. 发现与建议

- 已知限制（风险 2）。改填本组登记的递交日时，仍只清除证据与住宿两项确认。金额及决定日留在表单供核对，用户须为新递交日重新确认两项。切换模拟递交日时，本机仍保留整组旧答项。
- 同一档 severe disability premium 的项数仍由用户核对。此次校验覆盖高低两档同时填写。

### 更正系于递交日的供养答项分享

**建议的 commit** `Fix: 系于递交日的供养答项随链接带上（review190-1）`

当前递交日仍为五年伴侣路线且勾选指定福利时，分享随链接保留其他递交日的整组供养答复及绑定日期。引擎按本次递交日核对证据，日期不符时指定福利替代分支为 `UNKNOWN`（PD-075，SRC-024 E-ILRP.1.3(1A)、E-LTRP.3.3–3.4，SRC-053 ¶11–12B）。改回原递交日后，链接回读与本机草稿的评估结果一致。路径不适用时，问卷隐藏该组，链接省略该组，本机保留。日期相符时沿用既有的答项过滤。

涉及 `packages/engine/src/rules/current-law/family.ts`、`apps/web/test/share.test.ts`、`PROGRESS.md` 第 2762 条及本报告。提交可附 `Co-Authored-By: Codex gpt-6.2-sol <noreply@openai.com>`。

#### 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过。Vitest 通过 12,850 项、跳过 1 项既有引擎测试，仓库脚本通过 34 项。
- `pnpm --filter web exec vitest run --maxWorkers=4 test/share.test.ts -t 'family maintenance shares dated confirmations'` 先复现旧链接遗漏整组答项，修正后通过。用例覆盖原日 `PASS`、`FAIL` 和 `UNKNOWN`，以及路径不匹配且日期相符或不符时的载荷过滤。
- 在 `<scratchpad>` 中用 `origin/main`（`1d5f9c96`）重新生成 32 份旧情景，用 `pnpm exec vitest run --maxWorkers=1 test/legacy-probe.test.ts` 比较旧草稿和两种旧链接共 192 次双语评估。旧链接重新编码一致。相对主线的差异限于任务 190 原有的指定福利说明、来源和汇总文案。另与 `44bf6305` 生成的相同旧情景对照，完整结果一致。
- `pnpm --filter web... --workspace-concurrency=1 build` 通过，生成 84 个静态页面。英国问卷与结果页 HTML 存在且非空。`git diff --check` 和 `node scripts/check-sensitive.mjs --all` 通过。

#### 没做或没验证的

- Git 暂存、提交及浏览器 e2e 由统筹执行。

#### 发现与建议

- 由 `44bf6305` 生成且已省略供养答项的链接，需要从保有答复的本机草稿重新分享，才能在收件人改回原递交日时恢复原评估。

## 审核修正（review190-2）

### 1. 做了什么

**建议的 commit** `Fix: 修正英国伴侣供养补答与递交日绑定（review190-2）`

- 问卷、分享与引擎共用五年伴侣许可及指定福利的适用判断。福利页始终询问供养金额。答复自动绑定作答时生效的递交日，页面显示绑定日期。最后一步遇到本组首次适用或原答复日期不符时，就地补答或重新确认，步骤编号和已有 `applicationDate` 的读回兼容。适用范围涉及 `apps/web/app/uk/simulate/steps/{benefits,date,family-maintenance}.tsx`、`apps/web/lib/questionnaire.ts`。
- 引擎同时核对普通财务与充分供养。普通口径达标时，供养金额留空仍可通过。本次递交的住宿明确答「否」时，两种口径均不通过。指定福利和财务材料的答复用于充分供养口径。绑定日期与当前递交日一致时，分享按本次评估实际使用的答项过滤。改期后五年伴侣指定福利路径仍适用时，整组答复与原绑定递交日随链接保留。预测未来递交时也按当前模拟申请的证据范围处理。依据 SRC-024 E-ILRP.1.3(1A)、E-LTRP.3.1、3.3–3.4、3.7、3.9 及 SRC-053 ¶12–12B，见 PD-075、PD-622。涉及 `packages/engine/src/{aggregate,evaluate,index,residence}.ts`、`packages/engine/src/rules/current-law/{family,family-maintenance}.ts`。
- 双语周净收入提示说明已授予而尚未开始支付的合规学习补助或津贴如何计入，并列出发放证明条件。依据 SRC-053 ¶10(g)(i)–(ii)、¶20(f) 和 SRC-054 p15。涉及 `apps/web/i18n/{en,zh-CN}.ts`、`packages/policy-data/src/{index.ts,parameters/uk-family-maintenance.ts}`。
- 回归及记录涉及 `apps/web/test/{current-law-inputs.test.tsx,share.test.ts}`、`packages/engine/test/current-law-routes.test.ts`、`docs/{SOURCES,pending-details}.md`、`PROGRESS.md` 第 2763 条及本报告。

### 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过。Vitest 通过 12,859 项，跳过 1 项既有引擎测试。仓库脚本通过 34 项。
- `pnpm --filter web exec vitest run --maxWorkers=4 test/current-law-inputs.test.tsx test/share.test.ts` 通过 85 项。`pnpm --filter @uk-immigration/engine exec vitest run --maxWorkers=4 test/current-law-routes.test.ts` 通过 48 项。回归覆盖最后一步首次适用和重新确认、福利页后新增子女、普通收入达标时住宿答否，以及主申请人就地复核、旧链接回读、分享过滤和未来递交预测。
- 用 `origin/main`（`1d5f9c96`）生成 32 份旧情景的本机草稿及两种链接格式，在 `<scratchpad>` 使用 `pnpm exec vitest run --maxWorkers=1 test/legacy-probe.test.ts` 进行 192 次中英文评估对照。未勾选指定福利的情景输出一致，指定福利旧情景的预期差异限于任务 190 已改变的 `UNKNOWN` 说明、来源及汇总文字。
- `pnpm --filter web... --workspace-concurrency=1 build` 通过，生成 84 个静态页面。已确认英国问卷和结果 HTML 存在且非空。`git diff --check`、Prettier 和 `node scripts/check-sensitive.mjs --all` 均通过。
- 核对已归档的 SRC-024、SRC-053、SRC-054 原文及 SHA-256，与来源登记一致。

### 3. 没做或没验证的

- Git 暂存与提交、浏览器视觉验收及 e2e 由统筹执行。本轮复用已登记的来源快照。

### 4. 发现与建议

- 同一档 premium 的项数仍由用户核对。为新递交日作答时，旧金额与决定日会保留供复核，材料和住宿须针对新日期重新确认。

### 恢复改期分享

#### 1. 做了什么

**建议的 commit** `Fix: 恢复系于递交日的供养答项随链接带上（review190-2）`

- 当前递交日仍为五年伴侣许可且勾选指定福利时，改期分享携带整组供养答复和原绑定递交日。日期不符时充分供养评估为 `UNKNOWN`，改回原日后，分享回读和本机草稿的中英文完整结果一致。
- 路径不适用时，问卷隐藏该组，分享省略该组。日期步骤继续支持就地补答和重新确认，确认后绑定新递交日，福利步骤继续询问供养金额。
- 涉及 `packages/engine/src/rules/current-law/family.ts`、`apps/web/test/share.test.ts`、`PROGRESS.md` 第 2764 条及本报告。

#### 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过。Vitest 通过 12,859 项并跳过 1 项既有引擎测试，仓库脚本通过 34 项。
- `pnpm --filter web exec vitest run --maxWorkers=4 test/share.test.ts test/current-law-inputs.test.tsx` 通过 85 项。恢复后的断言在修正前复现了答复丢失，修正后覆盖改期、新旧格式回读、改回原日以及路径不适用的组合。
- 从 `origin/main`（`1d5f9c96`）生成 32 组旧情景，在 `<scratchpad>` 用 `pnpm exec vitest run --maxWorkers=1 test/legacy-probe.test.ts` 对本机草稿和两种旧链接共做 192 次中英文评估对照。旧链接重新编码一致，评估差异限于任务 190 已记录的指定福利 `UNKNOWN` 说明、来源及汇总文字。
- `pnpm --filter web... --workspace-concurrency=1 build` 通过，生成 84 个静态页面，英国问卷和结果页 HTML 均存在且非空。`git diff --check`、本次 TypeScript 文件的 Prettier 检查及 `node scripts/check-sensitive.mjs --all` 通过。

#### 3. 没做或没验证的

- Git 暂存、提交及浏览器 e2e 由统筹执行。

#### 4. 发现与建议

- 上一轮生成且已省略这组答复的链接，需从仍保存答复的本机草稿重新分享。

## 审核修正（review190-3）

### 1. 做了什么

**建议的 commit** `Fix: 将供养决定日的先后校验移到递交日步骤（review190-3）`

- 福利页校验本页输入的格式及约束。递交日步骤按所选日期及供养路径检查决定日，先后不符时在决定日字段提示，用户可以就地改填并确认原先保存的答复。SRC-054 pp9–10 仍用于按决定日选取 Income Support 费率。
- 涉及 `apps/web/lib/questionnaire.ts`、`apps/web/test/{current-law-inputs.test.tsx,share.test.ts}` 和 `PROGRESS.md` 第 2765 条。

**建议的 commit** `Docs: 补充已支付学习补助的银行流水提示（review190-3）`

- 按 SRC-053 ¶10(g)(ii)，双语提示说明需要提供递交前 12 个月内已收款期间的个人银行流水，证明款项存入收款人账户。期间复用 `maintenanceStudyAwardTiming.lookbackMonths`。
- 涉及 `apps/web/app/uk/simulate/steps/family-maintenance.tsx`、`apps/web/i18n/{en,zh-CN}.ts`、`apps/web/test/current-law-inputs.test.tsx` 的双语提示断言、`docs/SOURCES.md`、`PROGRESS.md` 第 2766 条及本报告。

### 2. 怎么验证的

- 顺序回归以 2026-12-04 为默认递交日，在福利页填写 2026-11-20 决定日。设 2026-11-05 为最终递交日并就地确认后，供养检查为 `PASS`。设 2026-11-25 时，递交日页面标出决定日错误，纠正后为 `PASS`。草稿和链接读回先后不符的答复时，供养检查仍为 `UNKNOWN`。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过。Vitest 通过 12,861 项，跳过 1 项既有引擎测试，仓库脚本通过 34 项。
- 复跑 Web lint、typecheck 及 `pnpm --filter web exec vitest run --maxWorkers=4 test/current-law-inputs.test.tsx test/share.test.ts`，定向 87 项通过。`pnpm --filter web... --workspace-concurrency=1 build` 生成 84 个静态页面。英国问卷和结果 HTML 存在且非空。
- 用 `origin/main`（`1d5f9c96`）生成 32 组旧情景，在 `<scratchpad>` 以 `pnpm exec vitest run --maxWorkers=1 test/legacy-probe.test.ts` 对本机草稿和两种旧链接进行 192 次中英文结果对照。旧链接重新编码一致，结果差异限于任务 190 已记录的指定福利 `UNKNOWN` 说明、来源及汇总文字。
- 对照 SRC-053 归档的 ¶10(g)(ii) 原文，重算 SHA-256，与来源登记一致。
- `git diff --check`、本次 TypeScript 文件的 Prettier 检查和 `node scripts/check-sensitive.mjs --all` 通过。

### 3. 没做或没验证的

- Git 暂存与提交、浏览器视觉验收及 e2e 由统筹执行。

### 4. 发现与建议

- 同一档 premium 的项数由用户核对。路径仍匹配时，分享继续携带系于递交日的供养答复及绑定日期，评估按实际递交日判断有效性。
- 自查英国问卷在递交日前的日期校验。个人资料页的出生日期有当天上限，默认递交日就是当天。Student 资金答项用独立的递交日。

## 审核修正（review190-4）

### 1. 做了什么

**建议的 commit** `Fix: 统一供养决定日校验与住宿待确认处理（review190-4）`

- 递交日步骤复用引擎选择财务口径和分享选取决定日的判断。普通收入或储蓄达标时，未采用的决定日留在本机草稿，递交不受该决定日影响。
- 普通财务达标且已有绑定递交日的供养答项时，住宿待确认或原确认日期不符返回 `UNKNOWN`，明确答否返回 `FAIL`。同日分享保留绑定日期及住宿答项，待确认时仅需保留绑定日期。未填写新答项的旧档沿用原规则。SRC-024 E-ILRP.1.3(1A) 引用 E-LTRP 的资格条件，E-LTRP.3.4 规定住宿证据，E-LTRP.3.9 将其用于过渡情形。已更新 PD-622。 [Appendix FM](https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-fm-family-members)
- 涉及 `apps/web/lib/questionnaire.ts`、`apps/web/test/{current-law-inputs.test.tsx,share.test.ts}`、`packages/engine/src/index.ts`、`packages/engine/src/rules/current-law/{family,family-maintenance}.ts`、`packages/engine/test/current-law-routes.test.ts`、`docs/pending-details.md`、`PROGRESS.md` 第 2767 条及本报告。

### 2. 怎么验证的

- 新增两条按问卷顺序填写的回归。£40,000 年收入、福利页填 2026-12-18 决定日、最后选 2026-12-20 并确认住宿，递交日校验通过且五年伴侣路线为 `LIKELY_ELIGIBLE`。普通财务达标而本次住宿待确认时，检查为 `UNKNOWN`。两条均对照中英文分享回读与本机结果，改期用例还验证了回到原绑定日期的结果。
- 引擎表驱动测试覆盖收入达标、储蓄补足缺口、纯储蓄达标三种口径，分别核对缺少新答项、住宿待确认、日期不符、明确答否及确认合规。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过。Vitest 通过 12,863 项，跳过 1 项既有引擎测试，仓库脚本通过 34 项。
- `pnpm --filter web... --workspace-concurrency=1 build` 通过，生成 84 个静态页面。英国问卷和结果页的 `simulate.html`、`result.html` 均非空。
- 从 `origin/main`（`1d5f9c96`）生成 32 组旧情景，在 `<scratchpad>` 以 `pnpm exec vitest run --maxWorkers=1 test/legacy-probe.test.ts` 对本机草稿和两种旧链接做 192 次双语对照。旧链接重新编码一致，结果差异限于任务 190 已记录的指定福利 `UNKNOWN` 说明、来源及汇总文字。
- 核对 SRC-024 的归档条文，重算 SHA-256，与来源登记一致。
- `git diff --check`、本次 TypeScript 文件的 Prettier 检查和 `node scripts/check-sensitive.mjs --all` 通过。

### 3. 没做或没验证的

- Git 暂存与提交、浏览器视觉验收及 e2e 由统筹执行。

### 4. 发现与建议

- 同一档 premium 的项数及与其他档的叠加由用户核对。
- 福利页继续提前收集供养资料，子女和递交日确认后再选择最终口径。路径仍匹配时，改期分享继续携带系于递交日的供养答项及绑定日期，评估按实际递交日判断有效性。

## 审核修正（review190-5）

### 1. 做了什么

**建议的 commit** `Fix: 记录英国伴侣问卷首次提交的空白供养题组（review190-5）`

- 福利页或递交日页首次成功提交适用的供养题组时，全部留空也会记录绑定递交日。提交沿用问卷显隐、分享过滤和引擎共用的适用判断。普通财务达标时，住宿待确认在本机和分享回读中均为 `UNKNOWN`，路线汇总为 `POTENTIALLY_ELIGIBLE`。缺少这条记录的旧档继续按旧口径读回。
- SRC-024 E-ILRP.1.3(1A) 引用 E-LTRP，E-LTRP.3.4 规定住宿证据，E-LTRP.3.9 将该条件用于过渡门槛情形。按此更新 PD-622。 [Appendix FM](https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-fm-family-members)
- 涉及 `apps/web/app/uk/simulate/form-kit.tsx`、`apps/web/test/current-law-inputs.test.tsx`、`docs/pending-details.md`、`PROGRESS.md` 第 2768 条及本报告。

### 2. 怎么验证的

- 新增 5 组表驱动回归。使用问卷提交处理器验证 £40,000 年收入、指定福利、默认递交日和全默认供养题组，覆盖本机存储与中英文分享回读。另覆盖储蓄达标后改期及回拨、走充分供养口径、递交日首次进入路径和许可已失效。将新增收入用例对照修正前代码，确认它在绑定日期断言处失败。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过。Vitest 通过 12,868 项，跳过 1 项既有引擎测试，仓库脚本通过 34 项。
- 在 `<scratchpad>` 用当前 `origin/main`（`c5329b1a`）生成 32 组旧草稿及两种格式的旧链接。`pnpm exec vitest run --maxWorkers=1 test/legacy-probe.test.ts` 完成 192 次双语对照，旧链接重新编码一致，结果差异限于任务 190 已记录的指定福利 `UNKNOWN` 说明、来源及汇总文字。
- `pnpm --filter 'web...' --workspace-concurrency=1 build` 通过，生成 84 个静态页面，英国问卷和结果页的 HTML 均非空。
- 核对 SRC-024 的归档条文，重算 SHA-256 与登记一致。
- `git diff --check`、本次 TypeScript 文件的 Prettier 检查和 `node scripts/check-sensitive.mjs --all` 通过。

### 3. 没做或没验证的

- Git 暂存、提交、浏览器视觉验收和 e2e 由统筹执行。

### 4. 发现与建议

- 同一档 premium 的项数及跨档叠加由用户核对。任务 194 已按 SRC-811 Schedule 2 与 SRC-781、SRC-782 Schedule 3 para. 15 限制同一档的项数（family premium 须有受抚养子女，carer premium 最多为申请人与伴侣两项），跨档叠加按 SRC-811 paras. 5–6 只计较高一项（pensioner 与子女 enhanced disability premium 同填见 PD-640），见 `194-uk-known-limits.md`。
- 路径仍匹配时，分享保留系于递交日的供养答项及绑定日期。改期仍可在日期步骤就地补答，空白题组可直接提交。

## 审核修正（review190-6）

### 1. 做了什么

**建议的 commit** `Fix: 明确供养决定日早于递交日的提示（review190-6）`

- 「实际或拟定决定日」字段显示「决定日不能早于递交日。」英文为 “The decision date cannot be before the application date.” 福利页与递交日页共用字段和文案。先后比较仍在递交日步骤执行。
- 涉及 `apps/web/lib/questionnaire.ts`、`apps/web/i18n/{en,zh-CN}.ts`、`apps/web/test/current-law-inputs.test.tsx`、`PROGRESS.md` 第 2769 条及本报告。

### 2. 怎么验证的

- 扩充问卷顺序回归，检查申请人和主申请人改期时的字段级双语文案，覆盖确认新日期前后、首次进入适用路径和更正后通过。修正前 3 个情形因渲染旧文案失败。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过。Vitest 通过 12,870 项，跳过 1 项既有引擎测试，仓库脚本通过 34 项。
- 在 `<scratchpad>` 用 `origin/main`（`c5329b1a`）生成 32 组旧草稿及两种格式的旧链接。`pnpm exec vitest run --maxWorkers=1 test/legacy-probe.test.ts` 通过 192 次双语对照。旧链接重新编码一致，评估差异限于此前已记录的指定福利 `UNKNOWN` 说明、来源和汇总文字。
- `git diff --check`、本次 TypeScript 文件的 Prettier 检查和 `node scripts/check-sensitive.mjs --all` 通过。

### 3. 没做或没验证的

- Git 暂存、提交、浏览器视觉验收和 e2e 由统筹执行。

### 4. 发现与建议

- 供养题组其余日期、金额和项数校验文案与对应字段含义一致。福利领取记录的开始及结束日期仍适用通用日期范围提示。
