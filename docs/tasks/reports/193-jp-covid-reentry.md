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

暂存和提交交由统筹。浏览器视觉验收及 e2e 由统筹在端口 4584 运行。来源目录只读，新增官方原件在 `<scratchpad>` 待移入快照库。

- `2021-04-16-jp-isa-pr-continuity-covid-notice.pdf`
- `2022-01-24-jp-isa-covid-special-permanent-residents.pdf`
- `2022-10-07-jp-isa-covid-entry-measures.pdf`
- `2022-10-07-jp-isa-covid-expired-reentry-coe.pdf`
- `2022-10-07-jp-isa-covid-former-permanent-residents.pdf`
- `2022-10-07-jp-isa-covid-reentry-qa.pdf`
- `2026-08-08-jp-isa-covid-reentry-index.html`

## 4. 发现与建议

入管厅索引把当时的赴日手续标为结束，仍单列永住连续在留通知。通知使用「当分の間」。如入管厅日后公布结束日期或影响新版指南的补充口径，按新原文更新 PD-635、PD-636。
