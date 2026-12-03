# 任务 178 · 英国分享只读、对比快照续期与日本隐藏页刷新

## 1. 做了什么

- **建议的 commit `Fix: 英国分享只读查看并在明确提交时保存草稿（任务 178）`。** 涉及 `apps/web/app/uk/simulate/{form-kit,page}.tsx`、`apps/web/components/{questionnaire-shell,result-page,site-shell,whatif-lab}.tsx` 的分享改动、`apps/web/i18n/{en,zh-CN,countries/japan-form}.ts`、`apps/web/lib/{page-result,share,uk-module}.ts`、`apps/web/test/{compare-snapshot-compat.test.ts,game-drafts.test.ts,review129-3.test.ts,scenarios.test.ts,share-backup.test.tsx}` 的分享用例、`apps/e2e/tests/{game,questionnaire}.spec.ts` 的分享用例及 `PROGRESS.md` 第 2570 项。
  - 打开 A 进入对比，在另一标签页保存 B 后返回。`origin/main` 会重存 A 并改写 `before-share`。本次按链接显示结果和对比，复用只读提示及日本、澳大利亚的链接编辑流程。用户点击「查看结果」时才保存，并备份提交当时的本机草稿。旧备份仍可载入或继续填写。复现定位见[任务 176 审核修正三](176-compare-snapshot-limits.md#审核修正review176-3)。
  - 测试 `UK shared comparison returns to A after another tab saves B without replacing B or the legacy backup`、`opening A, B, A on the same UK result keeps the existing backup and shows each link`、`editing a UK share keeps the latest local draft until explicit submission (%s)` 及 `a UK game save still produces an ending link that opens read-only`。
- **建议的 commit `Fix: 为结果页和对比页正在引用的快照续期（任务 178）`。** 涉及 `apps/web/components/{result-page,site-shell,whatif-lab}.tsx` 的续期改动、`apps/web/lib/whatif.ts`、`apps/web/test/share-backup.test.tsx` 与 `apps/e2e/tests/questionnaire.spec.ts` 的快照用例及 `PROGRESS.md` 第 2571 项。
  - `origin/main` 在快照被读取十分钟后可回收它，配额写入失败时也可能删除刚读出的旧快照。本次在结果和对比页定期续期，恢复可见时立即续期，离开页面后停止。续期写入失败时以内存记录最近读取，并广播给已打开的标签页。复现定位见[任务 176 审核修正三](176-compare-snapshot-limits.md#审核修正review176-3)。
  - 测试 `an open %s renews its snapshot until the page closes`、`a comparison renews its snapshot as soon as its tab becomes visible`、`quota retry skips a just-read legacy snapshot even if renewing it failed` 和 `a failed snapshot renewal is shared with another open tab before quota eviction`。同一旧链接在快照受保护时改期可恢复 `MET`，回收后仍能打开随链接携带的答项。
- **建议的 commit `Fix: 日本隐藏结果页恢复可见时再刷新跨日提示（任务 178）`。** 涉及 `apps/web/components/result-page.tsx` 和 `apps/web/test/share-backup.test.tsx` 的日本改动、`apps/e2e/tests/japan.spec.ts`、`PROGRESS.md` 第 2572 项及本报告。
  - `origin/main` 在标签页隐藏并跨午夜后重新挂接结果页时，立即切换出境提示。本次在同一标签页重新挂接同一结果链接时沿用前次显示，恢复可见再按设备日期评估。复现定位见[任务 176 审核修正二](176-compare-snapshot-limits.md#审核修正review176-2)。
  - 测试 `Japanese shared comparison and editing keep their own scenario across another tab save and midnight (extra event: remount)` 覆盖跨标签保存、午夜后重新挂接及恢复可见的顺序。

三项均为前端行为，政策 SRC 与 PD 不适用。

## 2. 怎么验证的

- 实现前定向运行 `TZ=Europe/London VITEST_MAX_WORKERS=4 pnpm --filter web exec vitest run test/share-backup.test.tsx -t 'UK shared comparison|renews its snapshot|just-read legacy|extra event: remount'`，五项复现均按预期失败。
- 在起始提交 `53f75e0b` 和任务 175 合入后的 `origin/main`（`49a89a29`）分别生成英国存储草稿、旧分享编码、快照和游戏存档，在临时副本逐项比对新旧中英文结果与对比输出。最新主线叠加本次改动后，十个测试文件共 227 项通过，包含十二国旧档、任务 175 规则、游戏和来源链接指纹。英国分享单独断言只读提示，本次兼容回归使用已有夹具和直接断言。

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过，共 12,270 项通过，1 项跳过。首轮 Web 测试发现英国表单状态改变了旧测试的 mock 顺序，并有一条旧对比断言仍预期导入。修正后定向复跑 80 项通过，再通过全量验收。
- `pnpm --filter web build` 通过。核对了十二国的 24 个结果和对比静态文件，以及英国问卷静态文件。`git diff --check` 与本次变更及建议提交标题的敏感信息检查通过。

## 3. 没做或没验证的

浏览器 E2E 已补在英国问卷、游戏及日本既有用例旁，由统筹在端口 4552 执行。Git 暂存与提交由统筹完成。

## 4. 发现与建议

快照过期且被回收后，旧对比链接仍可按随附答项打开。配额拒绝时，读取快照的标签页立即得到内存保护，其他标签页在收到浏览器广播后得到同一份续期记录。

## CI e2e 修正

### 1. 做了什么

- **建议的 commit `Test: 修正英国旧分享链接的只读提示断言（任务 178）`。** 文件为 `apps/e2e/tests/legacy-urls.spec.ts`、`PROGRESS.md`（第 2573 项）和 `docs/tasks/reports/178-uk-share-readonly.md`。
- 在线和首次离线两条用例改为精确匹配 `zhCN['share.viewing']`（「正在查看分享的情景，本机草稿未改动。」）。保留跳转地址及「现行法律」「已公布改革」两栏评估的原有断言。

### 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过，共 12,351 项通过、1 项跳过。现有回归覆盖旧格式分享生成相同评估且不写本机草稿。
- 全文核对 `apps/e2e` 的旧提示、分享链接和 `localStorage` 断言，包含 `mobile`、`a11y`、`game`、`life`、`site` 和 `questionnaire`。`pnpm exec prettier --check apps/e2e/tests/legacy-urls.spec.ts` 与 `git diff --check` 均通过。

### 3. 没做或没验证的

浏览器 e2e 待统筹运行，Git 暂存和提交由统筹完成。本次改动限于测试和任务记录。

### 4. 发现与建议

`game` 和 `questionnaire` 的英国分享用例已覆盖只读提示及草稿保留。其余英国 spec 也没有依赖打开分享即导入草稿的断言。
