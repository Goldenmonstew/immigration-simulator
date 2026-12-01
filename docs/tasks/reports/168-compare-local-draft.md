# 任务 168 · 从本机结果进入对比时保留完整草稿

## 1. 做了什么

建议的 commit `Fix: 从本机结果进入对比时保留完整草稿（任务 168）`

- `apps/web/components/{gap-summary,questionnaire-shell,result-page,whatif-lab}.tsx`
- `apps/web/lib/{country-module,share,whatif}.ts`
- `apps/web/test/share-backup.test.tsx`
- `PROGRESS.md`（2480）、`docs/tasks/reports/168-compare-local-draft.md`

结果页顶部、底部和条件旁的对比入口在当前标签页交接完整的本机草稿。重载或新标签页以 `#draft` 匹配本机草稿，匹配失败时使用链接中的答项。`#s` 直接读取分享内容，公开分享继续过滤当前未参与评估的答项。英国也接入相同的对比入口。改动限于页面与草稿选择逻辑。

## 2. 怎么验证的

- 核对英国、澳大利亚、新西兰、加拿大、美国、西班牙、希腊、爱尔兰、葡萄牙、日本、德国和马来西亚的路由，均使用共用结果页和对比页组件。
- `VITEST_MAX_WORKERS=4 pnpm --filter web test test/share-backup.test.tsx` 通过 13 项。新增测试覆盖本机草稿匹配、分享隔离，以及英国收入、日本连续在留、美国签证决定和新西兰在境天数的改期回归。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过。共 11,225 项通过，引擎有 1 项跳过。
- 在任务 160 和 166 的临时副本中叠加本次改动，各跑 1 项审核原复现。日本家族滞在恢复为 `MET`，已保存的明确否答关闭 PD-540。美国入境暂停恢复为 `NOT_MET`。两例均验证了链接仍过滤暂时未参与评估的答项。
- `pnpm --filter web build` 通过，并确认十二国的结果与对比静态页面均已生成。`git diff --check` 和本次新增文本的敏感信息检查通过。

## 3. 没做或没验证的

浏览器和 E2E 由统筹验收，Git 提交由统筹执行。

## 4. 发现与建议

任务 160 和 166 的国别改动仍在各自分支。本任务分支上的四国回归使用已有路径，审核原案例的结果来自上述临时副本。
