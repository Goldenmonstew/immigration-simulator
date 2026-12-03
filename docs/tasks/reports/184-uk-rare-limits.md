# 任务 184 · 英国分享、对比快照与 Student 资金

## 1. 做了什么

- **建议的 commit `Fix: 主草稿写入失败时恢复英国分享备份（任务 184）`**

  文件为 `apps/web/app/uk/simulate/form-kit.tsx`、`apps/web/lib/storage.ts`、`apps/web/test/share-backup.test.tsx` 的分享提交用例、`PROGRESS.md` 第 2640 项。

  在另一个标签页保存本机草稿后提交分享编辑，模拟备份写入成功、主草稿写入遇到配额错误。主线保留主草稿，但会覆盖原备份，或在先前无备份时留下新条目。现按原存储内容恢复备份，保留本机草稿及当前编辑页面，仍显示存储不可用提示。测试 `editing a UK share keeps the latest local draft until explicit submission (%s)` 覆盖正常提交、备份失败、主草稿失败及无旧备份时失败。此项为存储行为。

- **建议的 commit `Fix: 给新标签页里的旧对比快照留出续期宽限（任务 184）`**

  文件为 `apps/web/lib/whatif.ts`、`apps/web/test/share-backup.test.tsx` 的双标签快照用例、`PROGRESS.md` 第 2641 项。

  让一个标签页在存储已满时读取无时间戳快照，续期失败并广播。第二个标签页在广播后启动并写入新快照，主线会回收旧快照。现从标签页首次生成对比快照起，沿用既有宽限期保护无时间戳的旧快照，让在用快照有时间再续期；普通过期快照仍可回收。测试 `another tab can write at quota when it opens %s the failed legacy snapshot renewal` 使用两个独立模块实例，覆盖广播前后打开、配额下继续写入、旧快照完整回读及停止续期后到期回收。此项为多国共用存储行为。

- **建议的 commit `Fix: Student 改期修改金额后要求重新确认外币折算（任务 184）`**

  文件为 `apps/web/app/uk/simulate/steps/student-funds.tsx`、`apps/web/test/uk-student-funds.test.tsx` 的换汇用例、`docs/pending-details.md` 的 PD-591、`PROGRESS.md` 第 2642 项。

  原日确认 £1,570，改期后把金额改为 £1,569，分享回读再切回原日。主线把新金额按原确认计入，显示 `NOT_MET`。现把改过的金额标记为待确认，回到原日显示 `UNKNOWN` 并提示重新确认。重新确认 £1,569 后才判断不足。只改日期并切回时恢复原确认。测试 `Student cash edited after refiling needs confirmation when a share returns to the original date`，并保留 `Student date-bound conversion survives storage, sharing and a date round trip`。继续使用既有日期和金额答项及引擎检查。 [SRC-715，Appendix Finance FIN 1.1–1.3](https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-finance#currency)

- **建议的 commit `Fix: 提示 Student 决定日账户余额复核（任务 184）`**

  文件为 `packages/engine/src/rules/current-law/student-funds.ts`、`packages/policy-data/src/parameters/uk-student-funds.ts`、`packages/engine/test/uk-student-funds.test.ts`、`apps/web/test/uk-student-funds.test.tsx` 的双语结果用例、`docs/pending-details.md` 的 PD-592、`PROGRESS.md` 第 2643 项和本报告。

  主线的足额案例只显示递交日结论。核对 ST 12.7 后，在合资格资金覆盖递交日所需金额时，向结果页的 Student 资金检查详情追加双语提示。若决定日账户余额显著低于 ST 12.3 所需金额，决定者须确认支出用于未付学费、住宿订金或拟在英国就读课程的其他相关费用。复用已归档的来源，判定状态照旧。测试 `Student decision-date balance reminder is sourced and does not change filing statuses` 及 `Student results show the decision-date balance reminder in %s`。 [SRC-051，Appendix Student ST 12.7](https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-student#financial-requirement-for-a-student)

## 2. 怎么验证的

- 在与 `origin/main`（`facede2b`）相同的实现上，新增定向断言复现了备份丢失、错过广播、改期沿用确认和漏提示。修复后，Web 的 `share-backup.test.tsx`、`share.test.ts`、`uk-student-funds.test.tsx` 共 138 项通过，引擎的 `uk-student-funds.test.ts` 共 34 项通过。
- 从 `origin/main` 独立导出到 `<scratchpad>`，生成 10 组 Student 答卷、旧分享及一份英国游戏存档和结局链接。逐项比对直接输入、本机草稿、`#s=`、`#draft=` 的双语结果，加上游戏结局共 82 次比对。三组足额案例的 24 次评估只增加 ST 12.7 提示和来源，其余结果逐项一致。游戏存档生成的链接及链接回读结果一致。持久回归使用直接断言和已有夹具。
- `VITEST_MAX_WORKERS=4 pnpm baselines:update` 通过。十二国评估、来源链接、旧档和游戏基线无差异，英国及其他国家的来源链接指纹均沿用。
- 核对 SRC-051、SRC-715 官方归档快照的 SHA-256，均匹配 `docs/SOURCES.md` 原登记。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过。12,597 项测试通过、1 项既有引擎测试跳过。
- `pnpm --filter web build` 通过，导出 84 个静态页面，核对了英国问卷和结果页的 HTML 产物。
- `git diff --check`、Prettier 校验和敏感信息扫描通过。任务报告单独扫描。

## 3. 没做或没验证的

- 浏览器视觉验收及 e2e 由统筹在端口 4562 执行。Git 暂存、提交和推送由统筹处理。

## 4. 发现与建议

- PD-592 保留个案核实事项。规则采用「显著低于」所需金额的标准，显著程度和实际支出用途由决定者按个案核实。

## 审核修正（review184-1）

### 1. 做了什么

- **`Fix: 配额不足时优先保存完整对比快照（review184-1）`**。空间充足时保留无时间戳旧快照的宽限。写入因配额失败时，优先回收普通过期快照。只剩宽限期内的无时间戳快照可回收时，回收其中一项并重试，保留新对比的完整答项。测试比较空间充足和配额已满两种情况，并回读隐藏答项。文件为 `apps/web/lib/whatif.ts`、`apps/web/test/share-backup.test.tsx`、`PROGRESS.md` 第 2644 项。
- **`Fix: 分享提交失败时按项回滚备份（review184-1）`**。从一次情景列表读取生成备份。主草稿写入失败时，恢复本次写入的 `before-share` 条目，保留另一标签页新增的情景。测试覆盖原先有、无备份的两种情况，检查情景列表读取次数及回滚后的草稿和情景。文件为 `apps/web/lib/storage.ts`、`apps/web/test/share-backup.test.tsx`、`PROGRESS.md` 第 2645 项。
- **`Docs: 登记旧 Student 金额的折算兼容差异（review184-1）`**。PD-591 记录旧草稿及旧链接同时缺少 `cashAmountBasis` 和 `cashAmountOn` 时仍按原递交日的既有口径处理。表驱动测试锁定了这类旧金额达标和明确选择待确认时的 `UNKNOWN`。文件为 `docs/pending-details.md`、`apps/web/test/uk-student-funds.test.tsx`、`PROGRESS.md` 第 2646 项。[SRC-715，Appendix Finance FIN 1.1–1.3](https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-finance#currency)
- **`Fix: 仅在达标依赖账户资金时提示 ST 12.7（review184-1）`**。提示明确指向申请人账户中的资金下降。资助或合资格贷款已覆盖所需金额时，沿用主线的递交日说明。引擎表驱动测试及网页双语渲染验证了提示、引文及递交日判定。文件为 `packages/engine/src/rules/current-law/student-funds.ts`、`packages/engine/test/uk-student-funds.test.ts`、`apps/web/test/uk-student-funds.test.tsx`、`docs/pending-details.md`、`PROGRESS.md` 第 2647 项和本报告。[SRC-051，Appendix Student ST 12.7](https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-student#financial-requirement-for-a-student)

### 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过，12,612 项通过，1 项既有引擎测试跳过。
- 从 `origin/main`（`facede2b`）独立导出到 `<scratchpad>`，由主线生成 16 组英国 Student 草稿和链接。逐项比较直接输入、本机草稿、`#s=` 及 `#draft=` 的双语评估，共 128 次。40 次差异仅为 ST 12.7 提示与来源，其余输出完全一致。
- 核对 SRC-051 和 SRC-715 的归档正文及 SHA-256，均与 `docs/SOURCES.md` 原登记一致。沿用两个已归档来源。
- `pnpm --filter web build` 通过，导出 84 个静态页面，并确认英国问卷、结果与对比 HTML 产物存在。
- 修改的代码通过 Prettier 检查，`git diff --check` 与 `node scripts/check-sensitive.mjs --all` 通过。

### 3. 没做或没验证的

- 浏览器和 e2e 由统筹验收。Git 暂存、提交和推送由统筹处理。

### 4. 发现与建议

- PD-592 保留个案核实事项。余额降幅是否显著及支出实际用途由决定者核实。
