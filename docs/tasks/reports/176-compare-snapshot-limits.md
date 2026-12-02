# 任务 176 · 对比页本机草稿快照

## 1. 做了什么

建议的 commit `Fix: 保留对比返回时的新草稿并回收快照（任务 176）`。

- `apps/web/components/{result-page,whatif-lab}.tsx`、`apps/web/lib/{storage,whatif}.ts`
- `apps/web/test/{share-backup.test.tsx,compare-snapshot-compat.test.ts,fixtures/compare-snapshot-main.json}`
- `apps/e2e/tests/{questionnaire,japan}.spec.ts`
- `PROGRESS.md`（2550、2551）、`docs/tasks/reports/176-compare-snapshot-limits.md`

### 英国从共享对比返回时保留新草稿

- **复现与主分支差异。** 在英国结果页打开分享 A，进入对比。在另一标签页保存已完成草稿 B，再点第一标签页的「返回结果」。`origin/main`（`f1757bcb`）显示并重存 A，将 B 写入 `before-share`。本分支从本机结果入口显示 B，并保留原备份。对比期间及点击之后、结果页读取之前的保存都受保护。
- **改法与原文定位。** [任务 168 审核修正](168-compare-local-draft.md#审核修正review168-1)所述本机与公开分享入口复用 `WhatIfPageContent` 和 `ResultPage`。对比页进入英国分享时记录本机草稿的原始存储值，点击返回时把该值交给结果页。结果页发现存储变化后清除本次返回的分享片段，再读取本机草稿。其余十一国通过既有的 `readPageResult` 和 `scenarioLinks` 机制保留本机草稿，继续显示原分享结果。对应本机存储流程无需政策原文、SRC 或 PD。
- **测试。** `UK return to result handles a save %s`、十二国的 `$id keeps the newer local draft on return from a shared comparison`，以及英国 E2E `UK comparison returns to the newer draft saved in another tab`。

### 快照复用、回收及配额重试

- **复现与主分支差异。** 重载同一份本机结果，`origin/main` 每次创建随机 ID 和新副本。模拟配额拒绝时，主分支只尝试写入一次并退回链接答项。本分支为相同完整草稿复用原 ID。每国每个存储版本至多保留六份，留出近期改期对比所用的历史草稿，同时限制完整答卷的累积。
- **改法与原文定位。** [任务 168 审核修正](168-compare-local-draft.md#审核修正review168-1)所述快照由 `whatIfDraftHash` 创建。回收只扫描对应国别和版本的快照键，按写入时间从旧到新回收，保护该次展示前后的链接所引用的快照。旧无时间戳快照按较早处理。首次配额拒绝时清最旧可回收项并重试一次。二次拒绝后仍可用链接里的过滤答项。对应本机存储流程无需政策原文、SRC 或 PD。
- **测试。** `reloading the same local result reuses its full snapshot without a write`、`comparison quota rejection evicts the oldest eligible snapshot and retries once`、`snapshot cleanup keeps the result page’s displayed link (quota rejection: %s)`、`a second quota rejection leaves the link usable with only its active answers`。日本 E2E `English mobile questionnaire compares filing dates and shows Japanese policy sources` 增加结果页重载前后的链接和快照键断言。

## 2. 怎么验证的

- 在实现改动前运行新增复现用例。主分支在跨标签页保存的两个时序、重复重载及配额重试共四项失败，无更新返回通过。
- 在 `origin/main`（`f1757bcb`）生成十二国的实际存储草稿、分享编码、旧 ID 快照与双语输出指纹。回归 `$id opens origin/main drafts, shares and comparison snapshots in both languages` 逐项对照本机结果、分享结果和四种对比入口的评估及重编码，共 144 项一致。来源链接指纹、游戏存档与结局链接回归一并通过。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码为 0，共 12,058 项通过，引擎有 1 项跳过。
- `pnpm --filter web build` 通过，并从导出目录读取确认十二国的 24 个结果页与对比页均已生成。
- `git diff --check` 和本次 11 个文件及建议提交信息的敏感信息检查通过。

## 3. 没做或没验证的

浏览器与 E2E 由统筹在端口 4547 验收，Git 提交由统筹完成。政策参数、SRC、PD 和来源链接指纹沿用主分支。

## 4. 发现与建议

较早的本机对比链接所指快照在被回收后，仍可按随链接携带的过滤答项打开。

## 审核修正（review176-1）

### 1. 做了什么

建议的 commit `Fix: 保护英国分享返回的草稿与跨标签页对比快照（review176-1）`。

- `apps/web/components/{result-page,whatif-lab}.tsx`、`apps/web/lib/{page-result,whatif}.ts`
- `apps/web/test/{compare-snapshot-compat.test.ts,share-backup.test.tsx}`、`apps/e2e/tests/questionnaire.spec.ts`
- `PROGRESS.md`（2552、2553）、`docs/tasks/reports/176-compare-snapshot-limits.md`

英国结果页首次载入分享时，把本机草稿版本按分享内容记在当前标签页。页内链接、浏览器后退或重载打开同一地址时，结果页显示后来保存的草稿，保留原 `before-share` 备份。E2E 改用「已公布改革」栏核对「可能不符合条件」，并在「现行法律」栏核对显示日期。用例覆盖打开对比前和打开后保存，以及两种返回方式。

十二国共用的快照在创建、重用或由对比页读取时获得十分钟保护。常规回收与配额重试都跳过仍在保护期内的快照。快照可暂时超过六份，下次创建或重用时会回收已过保护期的旧项。

### 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过，共 12,069 项通过，1 项跳过。
- 定向 Web 回归通过 67 项，覆盖旧分享地址、同页历史事件、跨标签页返回、快照保护、过期、配额拒绝和回退。
- 在当前 `origin/main`（`e49cec78`）的临时副本中重跑兼容性对照。十二国的 144 项双语旧草稿、分享与对比输出一致。用英国模块及结果页使用的标题、日期取值函数核对了新 E2E 断言。
- `pnpm --filter web build` 完成，核对了十二国的 24 个结果与对比静态页面。`git diff --check` 及九个变更文件和建议提交标题的敏感信息检查通过。

### 3. 没做或没验证的

浏览器 E2E 和 Git 提交由统筹执行。本次涉及本机存储，政策参数与 SRC 核对不适用。

### 4. 发现与建议

保护期从上次读取起算。超过十分钟的旧快照可能被回收，原链接仍可用随附的过滤答项打开。
