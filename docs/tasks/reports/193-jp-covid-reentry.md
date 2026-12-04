# 任务 193 · 日本新冠期间再入国与连续在留

## 1. 做了什么

**建议的 commit** · `Feat: 建模日本新冠再入国的永住连续在留特例（任务 193）`

| 原文定位 | 实现、规则 ID 与主线差异 | 回归 |
| --- | --- | --- |
| SRC-805 p1 正文、对象、末段；SRC-110 第26条、第26条の2 | 普通或みなし再入国许可在 2020-01-01 至 2023-04-30（含首尾）届满，因新冠未能按期返日，且使用截至 2023-04-30（含）申请的有效签证重新入境，计算永住连续在留时保留中断前起点。截止日针对签证申请，实际返日可在其后。结果提醒另交申立書（参考様式２）。`jp.pr.continuous-stay` 在可计入例中由主线的 `NOT_MET` 变为 `MET`；缺答且会改变结论的历史行程改为 `UNKNOWN`。 | `counts a qualifying %s break for PR only, with a timely visa used after the deadline`、`distinguishes %s for the PR residence check` |
| SRC-806 p1 ①、SRC-807 p1 ①–② 与 p2 ※2、SRC-808 A1–A3、SRC-809 p1 §2–3 及索引四节 | 当时的 COE 简化、原永住者重新上陆和代理领在留卡属于赴日或领取手续。只有这些手续的证据，仍按普通规则核对是否中断。已获延长且仍凭有效许可返日，沿用 `jp.reentry.return-continuity` 的普通判断；以新身份上陆，继续按原资格中断处理。归化 `jp.nat.domicile-years` 与实际返日身份的结果与主线同口径。许可、签证或领卡记录冲突时以 PD-635 记录待确认。 | `preserves regular continuation after an approved extension and lapses outside the concession`、`counts a qualifying %s break for PR only, with a timely visa used after the deadline` |
| SRC-805 p1 及 2021 版对象、脚注；SRC-113 1(3)ア；SRC-114 第2の4(2) 注2、第2の5(6) | 对早于现存修订版的历史递交，保留 `UNKNOWN`。一般永住 `jp.pr.qualifying-status-stay` 若靠计入中断前的指定资格年限才够，保留 `UNKNOWN`。出境检查继续核对实际行程与合理理由。旧指南的出境检查在特例使原起点得以保留时会核对该次行程。`jp.pr.special-permission` 的一般路径连续在留起算同样采用拟制。见 PD-635、PD-636。 | `uses the qualifying break when counting residence after special permission`、`keeps a deemed expiry that conflicts with the declared dates unconfirmed`、`leaves the earlier notice terms unconfirmed for historical filings`、`counts a qualifying %s break for PR only, with a timely visa used after the deadline` |
| SRC-805 p1 对象，PD-136、PD-635 | 中英双语问卷复用引擎的历史行程范围。明确答否与缺答分别处理，确认随出境和返日日期分享，改期后原确认不会被套用。旧草稿及旧分享链接保持可读，额外枚举拒绝空字符串和未知值。直接调用旧版 `evaluateJapan` 且未提供新增证据时沿用原输出。 | `Japan COVID re-entry questions and shares bind confirmations to the original trip`、`Japan COVID re-entry answers are absent from irrelevant routes and malicious enums are rejected`、`Japan COVID-reentry legacy drafts and links preserve unrelated conditions`、`an explicitly expired ordinary permit breaks a short trip without treating it as deemed re-entry` |

本组文件

- `packages/policy-data/src/parameters/japan-2026-11.ts`
- `packages/engine/src/{index,japan,japan-full,japan-full-pr,japan-full-reentry,japan-full-shared,japan-trip-answers}.ts`、`packages/engine/test/japan-full.test.ts`
- `apps/web/app/japan/simulate/{evidence-fields,page}.tsx`、`apps/web/i18n/countries/japan-form.ts`、`apps/web/lib/{japan-draft,japan-fields,sources}.ts`、`apps/web/test/japan-questionnaire.test.tsx`、`apps/web/test/__snapshots__/source-page-links.test.ts.snap`
- `docs/SOURCES.md`、`docs/pending-details.md`、本报告、`PROGRESS.md` 第 2820 条。

## 2. 怎么验证的

- 已核对入管厅原文页码、发布日期、申请截止日与历次版本。旧存档和新增快照的 SHA-256 已复算。
- `pnpm baselines:update` 通过，Web 367 项、引擎 33 项、游戏 4 项。相对 `origin/main` 的 `1d5f9c96`，日本来源链接从 213 条增至 214 条，新增 SRC-805 第 1 页。日本的既有评估、旧草稿及分享基线、其他国家基线和游戏存档及结局快照均无差异。
- 日本政策页、公共来源清单、PDF 页码及日本链接基线 4 项定向检查通过。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码 0，Vitest 通过 12,854 项、跳过 1 项，仓库脚本通过 34 项。
- `pnpm --filter web... --workspace-concurrency=1 build` 退出码 0，生成 84 个静态页面。日本问卷、结果、情景对比、政策与游戏页面的 HTML 均存在且非空。
- `git diff --check`、`node scripts/check-sensitive.mjs --all` 与任务报告的单独扫描均通过。

## 3. 没做或没验证的

暂存和提交交由统筹。浏览器视觉验收及 e2e 由统筹在端口 4584 运行。SRC-805 至 SRC-809 的 8 份官方原件均已归档，SHA-256 与 `docs/SOURCES.md` 一致。

- `2021-04-16-jp-isa-pr-continuity-covid-notice.pdf`
- `2022-01-24-jp-isa-covid-special-permanent-residents.pdf`
- `2022-10-07-jp-isa-covid-entry-measures.pdf`
- `2022-10-07-jp-isa-covid-expired-reentry-coe.pdf`
- `2022-10-07-jp-isa-covid-former-permanent-residents.pdf`
- `2022-10-07-jp-isa-pr-continuity-covid-notice.pdf`
- `2022-10-07-jp-isa-covid-reentry-qa.pdf`
- `2026-08-08-jp-isa-covid-reentry-index.html`

## 4. 发现与建议

入管厅索引把当时的赴日手续标为结束，仍单列永住连续在留通知。通知使用「当分の間」。如入管厅日后公布结束日期或影响新版指南的补充口径，按新原文更新 PD-635、PD-636。

## 审核修正（review193-1）

### 1. 做了什么

**建议的 commit** `Fix: 修正日本新冠再入国特例的起算、期限与答项范围（review193-1）`

- 沿用第一步的连续在留开始日。中英问卷要求用特例接续年限时填中断前起点。按字面填返日且年限取决于中断前期间时，结果提示修正起点并保留 `UNKNOWN`，改回中断前起点后按 SRC-805 p1 起算。
- 普通许可复用 `packages/policy-data` 的法定年限，以出境日推算最晚可能届满日。超出上限提示核对日期，特例待确认。普通许可只有在两类期限的差异会影响判断时才询问出境时是否为特別永住者。みなし分别按普通与特別永住者的法定期限核对，身份缺答时不会把两种期限之间的日期视为有效。参见 SRC-110 第26条第3、5項、第26条の2第2、3項和 SRC-442 第23条第1、2項。
- 问卷和评估共用已返日及行程适用条件。隐藏或与出返日期不符的答复不参与评估。本机保留原特例答复。分享的日期绑定行为见本节末的更正。
- 定住者等路径的指定资格、认定或点数年限，若须接续中断前期间才够，按 PD-636 返回 `UNKNOWN`。只核对连续在留的年限按 SRC-805 p1 判断。另复核 SRC-805 至 SRC-809 的 8 份已归档快照。

本组文件

- `packages/engine/src/{index,japan,japan-full,japan-full-pr,japan-full-shared,japan-trip-answers}.ts`、`packages/engine/test/japan-full.test.ts`
- `apps/web/app/japan/simulate/{evidence-fields,page}.tsx`、`apps/web/i18n/countries/japan-form.ts`、`apps/web/lib/{japan-draft,japan-fields,japan-module}.ts`、`apps/web/test/japan-questionnaire.test.tsx`
- `docs/{SOURCES,pending-details}.md`、本报告、`PROGRESS.md` 第 2821 条

### 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过。Vitest 通过 12,876 项、跳过 1 项，仓库脚本通过 34 项。测试进程也继承了 4 个 worker 的上限。
- `pnpm --filter web lint` 和 `pnpm --filter web... --workspace-concurrency=1 build` 通过。构建生成 84 个静态页面，日本问卷、结果和情景对比的导出文件均存在且非空。
- 用 `origin/main` 实际生成 17 组日本旧草稿及链接，回读后逐项对比引擎和 Web 的中英文完整评估，均一致。
- `git diff --check`、`node scripts/check-sensitive.mjs --all`，以及 8 份通知快照和 2 份法条快照的 SHA-256 核对通过。

### 3. 没做或没验证的

暂存、提交、浏览器视觉验收及 e2e 由统筹执行。沿用 SRC-110、SRC-442 的已归档法条，无新快照待移交。

### 4. 发现与建议

只知道出境日时，可核对许可的最晚可能届满日。个案仍须核对证件。SRC-805 的早期历史版本及官署如何认定出境合理理由、接续指定资格期间仍待核实，见 PD-635、PD-636。

### 第 3 条分享行为的更正

#### 1. 做了什么

**建议的 commit** `Fix: 系于行程日期的新冠特例答项随链接带上（review193-1）`

沿用任务 189 的日期绑定方式。仍选中适用的永住路径且行程仍在草稿中时，链接保留特例答复及原 `forDepartureOn`、`forReturnOn`，包括改期或回拨模拟日导致答项暂时不适用的情形。评估只读取当前可见且日期匹配的答复，隐藏时本机与链接回读结果一致，也不会因该组答项触发 `future-fact-date`。恢复原日期后，两边恢复相同结果。明确答否时只分享否定答复和绑定日期。普通许可若在恢复原返日后仍需核对出境时的特別永住者身份，链接也保留该身份答复。特例条件沿用 SRC-805 第 1 页。

本组文件

- `apps/web/lib/japan-draft.ts`
- `apps/web/lib/japan-module.ts`
- `apps/web/test/japan-questionnaire.test.tsx`
- 本报告与 `PROGRESS.md` 第 2822 条

#### 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过。Vitest 通过 12,879 项、跳过 1 项，仓库脚本通过 34 项。
- 定向测试和兼容探针通过。覆盖改出境日、改返日、同时改两日、模拟日回拨、还原日期、普通许可依赖出境时身份、移除相关永住路径。直接核对引擎与 Web 的双语评估。
- 用 `origin/main` 的 `1d5f9c96` 实际重新生成 17 组旧草稿和链接，回读并逐项对比中英完整评估，结果一致。
- `pnpm --filter web... --workspace-concurrency=1 build` 通过，生成 84 个静态页面。日本问卷、结果和情景对比的导出文件均存在且非空。
- `git diff --check`、`node scripts/check-sensitive.mjs --all` 通过。SRC-805 修订版快照的 SHA-256 与来源登记一致。

#### 3. 没做或没验证的

暂存、提交、浏览器视觉验收及 e2e 交由统筹。沿用已归档的 SRC-805。

#### 4. 发现与建议

早期通知版本及指定资格期间接续的待确认事项仍见 PD-635、PD-636。

## 审核修正（review193-2）

### 1. 做了什么

**建议的 commit** `Fix: 修正日本新冠永住连续在留的期限与起算（review193-2）`

- 普通再入国许可届满日超过已知在留期限及可适用的特别期间时，提示日期冲突，特例待确认。届满日落在可能的特别期间内时，按期续期或变更及处分日期须有足够证据。沿用政策参数核对法定上限。依据 SRC-116 Q58、Q60–61 和 SRC-110 第20条第6项、第26条第3–5项，登记于 PD-635。
- 难民与补完的保护路径按认定日与适用在留起点中较晚的一天计算连续在留。正式认定仍单独核对。符合 SRC-805 p1 的行程计入认定后的连续在留。依据 SRC-113 2(3)、SRC-114 第3节第3项，PD-636 收窄到确需接续指定资格或点数期间的情形。
- 确认符合特例的行程后可继续填写问卷。返日后的在留年限已经达标时，连续在留为 `MET`。结果取决于中断前起点时，连续在留保持 `UNKNOWN`，结果页提示补填。回归保留此前的超长普通许可、返日后起点改正、模拟日回拨和日期还原用例。

本组文件

- `packages/engine/src/{index,japan}.ts`、`packages/engine/test/japan-full.test.ts`
- `apps/web/app/japan/simulate/{evidence-fields,page}.tsx`、`apps/web/i18n/countries/japan-form.ts`、`apps/web/lib/{japan-draft,japan-fields}.ts`、`apps/web/test/japan-questionnaire.test.tsx`
- `docs/{SOURCES,pending-details}.md`、本报告、`PROGRESS.md` 第 2823 条

### 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码 0。Vitest 通过 12,890 项、跳过 1 项，仓库脚本通过 34 项。
- `pnpm --filter web... --workspace-concurrency=1 build` 退出码 0。生成 84 个静态页面，日本问卷与结果页的导出 HTML 均存在且非空。
- 从 `origin/main` 的 `1d5f9c96` 重新生成 17 组日本旧草稿和链接。比较直接评估、旧草稿回读、当前及旧版链接入口的中英完整结果，均与主线一致。
- 在留期限问答、两版永住指南、入管法和新冠连续在留通知的 6 份归档快照已核对 SHA-256，均与来源登记一致。
- `git diff --check` 和 `node scripts/check-sensitive.mjs --all` 通过。

### 3. 没做或没验证的

暂存、提交、浏览器视觉验收和 e2e 由统筹执行。本轮复用已归档来源。

### 4. 发现与建议

按统筹决定，既定设计允许分享链接携带特例答复和原绑定日期。改期后仅在当前行程可用且日期匹配时读取答复，恢复原日期后可重新生效。早期通知版本和接续指定资格期间的待确认事项分别见 PD-635、PD-636。

## 审核修正（review193-3）

### 1. 做了什么

**建议的 commit** · `Fix: 修正新冠再入国确认缺答时的永住最早日期（review193-3）`

- 按 SRC-805 p1 正文及对象段，从返日起算、特例确认留空且中断前在留可能改变结论时，连续在留为 `UNKNOWN`，时间条件的最早日期留空，并提示回答。明确答否时沿用正常起算，特例无法改变结论时照常判定。更新 PD-635。
- 增加四组问卷回归，覆盖缺答、明确答否、签证申请超期和返日后的在留已经达标，并核对中英文结果及分享回读。复现用例明确答否时仍为 `NOT_MET`，最早日期仍为 `2033-05-15`。
- 本组文件为 `packages/engine/src/japan.ts`、`apps/web/test/japan-questionnaire.test.tsx`、`docs/pending-details.md`、`docs/tasks/reports/193-jp-covid-reentry.md`、`PROGRESS.md` 第 2824 条。

### 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码 0。Vitest 通过 12,894 项、跳过 1 项，仓库脚本通过 34 项。
- `pnpm --filter web... --workspace-concurrency=1 build` 退出码 0。生成 84 个静态页面，已确认日本问卷页和结果页的导出 HTML 存在且非空。
- 从 `origin/main` 的 `1d5f9c96` 重新生成 17 组日本旧草稿和链接，逐项比较直接评估、旧草稿回读及两种链接入口的中英文完整结果，均一致。
- 核对 SRC-805 修订版第 1 页，归档快照的 SHA-256 与 `docs/SOURCES.md` 登记一致。
- `git diff --check` 和 `node scripts/check-sensitive.mjs --all` 通过。

### 3. 没做或没验证的

暂存、提交、浏览器验收和 e2e 由统筹执行。本轮使用现有归档快照。

### 4. 发现与建议

依照任务 189 起的分享设计，适用的永住路径保留时，链接可携带特例答复及其绑定日期。评估按当前行程核对日期，恢复原日期后可重新使用答复。

## 审核修正（review193-4）

### 1. 做了什么

**建议的 commit** · `Fix: 修正新冠再入国缺日期和普通许可的特例判断（review193-4）`

- 按 SRC-805 第 1 页正文及对象段，确认两项后缺许可届满日或签证申请日，仅在特例仍可能适用且中断前在留会影响结论时，将连续在留评为 `UNKNOWN`、留空最早日期并提示补填。
- 按 SRC-116 Q58、Q60–61 和 SRC-805 第 1 页，用已知在留期限及可能适用的特别期间判断普通许可最迟届满日。若该日早于通知窗口，共用判断隐藏新冠组并沿用通常起算。审核复现在 `2029-01-01` 评估为 `NOT_MET`，最早日期为 `2030-04-01`。已填届满日与在留期限冲突时，保留核对提示和 `UNKNOWN`。
- 在第三轮用例旁补表驱动回归，核对问卷显隐、连续在留、最早日期及分享回读，并更新 PD-635。
- 本组文件为 `packages/engine/src/japan.ts`、`apps/web/test/japan-questionnaire.test.tsx`、`docs/pending-details.md`、`docs/tasks/reports/193-jp-covid-reentry.md`、`PROGRESS.md` 第 2825 条。

### 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过。Vitest 通过 12,906 项、跳过 1 项，仓库脚本通过 34 项。新增回归在修复前复现 6 项失败，修复后新冠再入国定向测试通过 29 项。
- 从 `origin/main` 的 `1d5f9c96` 生成 20 组旧草稿和链接，包括 17 组既有用例及 3 组在留期限排除特例的用例。直接评估、旧草稿回读及 `#s`、`#draft` 两种链接入口的中英文完整结果均与主线一致。
- `pnpm --filter web... --workspace-concurrency=1 build` 生成 84 个静态页面，日本问卷页和结果页的导出 HTML 均存在且非空。
- 复核 SRC-116 和 SRC-805 的相关原文，两份已归档快照的 SHA-256 均与登记一致。`git diff --check` 和 `node scripts/check-sensitive.mjs --all` 通过。

### 3. 没做或没验证的

暂存、提交、浏览器验收和 E2E 由统筹执行。本轮复用已归档来源。

### 4. 发现与建议

依照任务 189 起的分享设计，适用的永住路径保留时，链接可携带特例答复及其绑定日期。评估按当前行程核对日期，恢复原日期后可重新使用答复。

## 审核修正（review193-5）

### 1. 做了什么

**建议的 commit** · `Fix: 修正返日起算时许可届满日冲突的永住结果（review193-5）`

- 依据 SRC-116 Q58、Q60–61 和 SRC-805 第 1 页正文及对象段，返日起算、两项日期已填且许可届满日与已知记录冲突时，若中断前在留可能改变结论，连续在留为 `UNKNOWN`，时间条件的最早日期留空，并提示核对证件。返日后在留已达标或签证申请日已排除特例时，照常判定。更新 PD-635。
- 审核复现从 `2020-04-01` 返日起算时，连续在留从 `NOT_MET` 改为 `UNKNOWN`，原显示的 `2030-04-01` 留空。扩充现有冲突回归，覆盖中断前起算、返日起算、返日后年限已足和签证申请超期。核对中英文结果、最早日期、核对提示以及 `#s`、`#draft` 两种分享入口的回读结果和原绑定日期。
- 本组文件为 `packages/engine/src/japan.ts`、`apps/web/test/japan-questionnaire.test.tsx`、`docs/pending-details.md`、`docs/tasks/reports/193-jp-covid-reentry.md`、`PROGRESS.md` 第 2826 条。

### 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过。Vitest 通过 12,909 项、跳过 1 项，仓库脚本通过 34 项。
- `pnpm --filter web exec vitest run --maxWorkers=4 test/japan-questionnaire.test.tsx -t 'COVID re-entry'` 通过 31 项。修复前，新增的返日起算用例复现 `NOT_MET`。
- 从 `origin/main` 的 `1d5f9c96` 重新生成 20 组旧草稿和链接。直接评估、旧草稿回读以及 `#s`、`#draft` 两种入口的中英文完整结果均与主线一致。
- `pnpm --filter web... --workspace-concurrency=1 build` 通过，生成 84 个静态页面，日本问卷页和结果页的导出 HTML 均存在且非空。
- 复核 SRC-116 Q58、Q60–61 与 SRC-805 第 1 页，两份已归档快照的 SHA-256 均与来源登记一致。
- `git diff --check` 和 `node scripts/check-sensitive.mjs --all` 通过。

### 3. 没做或没验证的

暂存、提交、浏览器验收和 E2E 由统筹执行。本轮复用已归档来源。

### 4. 发现与建议

无额外发现。

## 审核修正（review193-6）

### 1. 做了什么

**建议的 commit** · `Fix: 统一日本新冠再入国特例的证据判断（review193-6）`

- 普通许可届满日落在可能适用的续期特别期间内、处分日缺失且中断前在留可能改变结论时，两种起点均返回 `UNKNOWN`，最早日期留空，并提示补填处分日。依据 SRC-116 Q58、Q60–61 和 SRC-110 第20条第6项、第26条第3–5项，更新 PD-635。
- 按 SRC-805 第 1 页正文及对象段，签证申请已超期时先排除新冠连续在留特例，再按通常在留规则评估。许可日期冲突仍有核对提示。覆盖两种起点、四种许可证据状态、三种签证日期状态以及返日后年限是否已足，共 48 组。
- 本组文件为 `packages/engine/src/japan.ts`、`apps/web/test/japan-questionnaire.test.tsx`、`docs/pending-details.md`、`docs/tasks/reports/193-jp-covid-reentry.md`、`PROGRESS.md` 第 2827 条。

### 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过。Vitest 通过 12,957 项、跳过 1 项，仓库脚本通过 34 项。新增回归修复前有 5 项失败，完整验收中 48 组均通过，覆盖问卷显隐、中英文连续在留状态、最早日期及 `#s`、`#draft` 回读。
- 用 `origin/main` 的 `c5329b1a` 重新生成 20 组日本旧草稿和链接。直接评估、旧草稿回读及两种链接入口的中英文完整结果均与主线一致。
- `pnpm --filter web... --workspace-concurrency=1 build` 通过，生成 84 个静态页面。日本问卷与结果页的导出 HTML 均存在且非空。
- 复核 SRC-805 第 1 页和 SRC-116 Q58、Q60–61，两份归档快照的 SHA-256 与登记一致。`git diff --check` 和 `node scripts/check-sensitive.mjs --all` 通过。

### 3. 没做或没验证的

暂存、提交、浏览器验收和 E2E 由统筹执行。本轮复用已归档来源。

### 4. 发现与建议

无额外发现。

## 审核修正（review193-7）

### 1. 做了什么

**建议的 commit** · `Fix: 修正日本みなし再入国许可的可能届满区间（review193-7）`

- 按 SRC-110 第 26 条の2第 2 項，缺在留期限时，みなし许可可早于法定上限届满。问卷显隐、本机评估及分享回读沿用同一判断，检查可能区间内是否有日期落入 SRC-805 第 1 页的窗口且早于返日。已填的较早届满日按同一区间核对。缺证且会影响连续在留结论时，结果为 `UNKNOWN`，最早日期留空。更新 PD-635 并在 PD-136 标明两种评估的范围。
- 补录法定上限前后返日的两组案例。两组补齐证据后连续在留均为 `MET`。较短行程的最早日期为 `2029-01-01`。较长行程的出境理由仍待独立核对，最早日期留空。第六轮表驱动回归从 48 组扩至 84 组，新增みなし许可的缺证、冲突和证据齐全组合。
- 本组文件为 `packages/engine/src/japan.ts`、`packages/engine/test/japan-full.test.ts`、`apps/web/test/japan-questionnaire.test.tsx`、`docs/pending-details.md`、本报告和 `PROGRESS.md` 第 2828 条。

### 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过。Vitest 通过 12,995 项、跳过 1 项，仓库脚本通过 34 项。两组审核复现在修正前均失败，修正后在完整验收中通过，覆盖问卷显隐、连续在留、最早日期和两种分享入口。
- 从 `origin/main` 的 `c5329b1a` 生成 22 组日本旧草稿和旧链接，其中两组みなし许可行程可排除新冠特例。直接评估、旧草稿回读及 `#s`、`#draft` 两种入口的中英文完整结果均与主线一致。
- `pnpm --filter web... --workspace-concurrency=1 build` 通过，生成 84 个静态页面。日本问卷和结果页的导出 HTML 均存在且非空。
- 已核对 SRC-110 第 26 条の2第 2 項及 SRC-805 第 1 页，两份归档快照的 SHA-256 均与 `docs/SOURCES.md` 一致。`git diff --check` 和 `node scripts/check-sensitive.mjs --all` 通过。

### 3. 没做或没验证的

暂存、提交、浏览器验收和 E2E 由统筹执行。本轮复用已归档来源。

### 4. 发现与建议

沿用任务 189 的日期绑定设计。适用路径和行程保留时，链接携带确认及原绑定日期。评估按当前行程核对日期，改回原日期后可重新使用确认。

## 审核修正（review193-8）

### 1. 做了什么

**建议的 commit** · `Fix: 按持有效签证返日的确认补足重新上陆日（review193-8）`

- 依据 SRC-805 第 1 页正文及对象段，永住评估在当前行程已确认因新冠未能在许可届满前返回并持有效签证入境、重新上陆日留空时，以本趟返日作为重新上陆日。问卷、分享和评估沿用同一套特例适用范围及日期绑定。双语问卷改问重新办理上陆手续，并在特例确认处说明返日日期的用途。更新 PD-635。
- 审核中的みなし行程在模拟日 `2029-01-01` 评为连续在留 `MET`，时间条件的最早日期为 `2029-01-01`。保留原有回归，将组合矩阵从 84 组扩至 120 组，覆盖みなし重新上陆日留空或已填，并核对 `#s`、`#draft` 回读和中英文结果。
- 本组文件为 `packages/engine/src/japan.ts`、`apps/web/i18n/countries/japan-form.ts`、`apps/web/lib/japan-fields.ts`、`apps/web/test/japan-questionnaire.test.tsx`、`docs/pending-details.md`、本报告和 `PROGRESS.md` 第 2829 条。

### 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过。Vitest 通过 13,031 项、跳过 1 项，仓库脚本通过 34 项。新增回归在修正前复现 17 项失败。
- 从 `origin/main` 的 `34754b51` 生成 22 组旧草稿和旧链接。直接评估、旧草稿回读及 `#s`、`#draft` 两种入口的中英文完整结果均与主线一致。另以一组旧草稿和旧链接核对下列已知限制，连续在留仍为 `MET`，最早日期仍为 `2029-01-01`，本分支附上了 SRC-805。
- `pnpm --filter web... --workspace-concurrency=1 build` 通过，生成 84 个静态页面。日本问卷与结果页的导出 HTML 均存在且非空。
- 复核 SRC-805 第 1 页正文及对象段，已归档 PDF 的 SHA-256 与 `docs/SOURCES.md` 一致。`git diff --check` 和 `node scripts/check-sensitive.mjs --all` 通过。

### 3. 没做或没验证的

暂存、提交、浏览器验收和 E2E 由统筹执行。本轮复用已归档来源。

### 4. 发现与建议

- 已知限制。若在留期限留空，疫情期间凭原许可正常返日的短途行程也可能显示特例问题，并在连续在留检查附上 SRC-805。该情形的结论及最早日期保持原样。
- 沿用任务 189 的日期绑定设计。适用路径和行程保留时，分享链接可携带确认及其原绑定日期。评估按当前日期核对，改回原日期后可重新使用确认。

## 审核修正（review193-9）

### 1. 做了什么

**建议的 commit** · `Fix: 让日本各路径共用持签证返日的重新上陆日（review193-9）`

- 适用的永住路径仍被选中，且当前行程确认因新冠在许可届满后持有效签证返日时，评估以该趟返日补足留空的重新上陆日。永住、帰化及同趟再入国检查共用这一事实。问卷显隐、校验、分享过滤和评估共用路径与行程条件，推定的日期只用于评估。依据 SRC-805 第 1 页正文及对象段，连续在留拟制限于永住。帰化按 SRC-111 第 5 条第 1 項第 1 号、SRC-117 Q9 及既有的 PD-136、PD-139 起算规则处理。更新 PD-635 和中英文提示。
- 审核用例在 `2026-12-04` 评估时，永住接续 `2015-06-01` 开始的期间，连续在留为 `MET`。帰化从 `2022-03-15` 起算，`jp.nat.domicile-years` 为 `NOT_MET`。新增表驱动回归覆盖重新上陆日留空或已填、两种分享入口的双语结果，以及匹配的普通和みなし再入国路径。
- 本组文件为 `packages/engine/src/{index,japan,japan-full}.ts`、`packages/engine/test/japan-full.test.ts`、`apps/web/i18n/countries/japan-form.ts`、`apps/web/lib/japan-draft.ts`、`apps/web/test/japan-questionnaire.test.tsx`、`docs/pending-details.md`、本报告和 `PROGRESS.md` 第 2830 条。

### 2. 怎么验证的

- 修正前，新增问卷回归中重新上陆日留空的用例复现帰化 `UNKNOWN`，显式填入的对照组通过。修正后，Web 的 155 项定向测试和引擎的 42 项定向测试通过。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过。Vitest 通过 13,035 项、跳过 1 项，仓库脚本通过 34 项。
- 从 `origin/main` 的 `34754b51` 生成 24 组日本旧草稿和旧链接，其中 2 组同时选择永住和帰化。直接评估、旧草稿回读及 `#s`、`#draft` 两种入口的中英文完整结果均与主线一致。另核对下列已知限制中的一组旧档，连续在留仍为 `MET`，最早日期仍为 `2029-01-01`，本分支附上 SRC-805。
- `pnpm --filter web... --workspace-concurrency=1 build` 通过，生成 84 个静态页面，日本问卷与结果页的导出 HTML 均存在且非空。
- 复核 SRC-805 第 1 页、SRC-111 第 5 条第 1 項第 1 号和 SRC-117 Q9，三份归档快照的 SHA-256 与 `docs/SOURCES.md` 一致。
- `git diff --check` 和 `node scripts/check-sensitive.mjs --all` 通过。

### 3. 没做或没验证的

暂存、提交、浏览器验收和 E2E 由统筹执行。本轮复用已归档来源。

### 4. 发现与建议

- 已知限制。若在留期限留空，疫情期间凭原许可正常返日的短途行程也可能显示特例问题，并在永住连续在留检查附上 SRC-805。该情形的结论及最早日期维持原样。
- 沿用任务 189 的日期绑定设计。适用路径和行程保留时，分享链接携带原确认及绑定日期。评估按当前行程核对，改回原日期后可重新使用确认。
