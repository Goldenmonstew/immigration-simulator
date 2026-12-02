# 任务 170 · 新西兰改期税务证据与矛盾返境记录

## 1. 做了什么（建议的 commit）

### `Fix: 恢复新西兰问卷各窗口的税务证据（任务 170）`

- **复现** 用已确认 IRD 税务居民身份且明确未因税收协定成为另一国税务居民的旧草稿，改期、重开问卷、改回原日期。`origin/main` 在重开时用分享解码改写本机草稿，原窗口的 `NZ-P2-2` 从 `MET` 变为 `UNKNOWN`。
- **改法** 新西兰问卷从本机草稿读取已保存证据。IRD 确认和税收协定答项可各自保留多个窗口，重新作答或清空只修改对应窗口。改回有证据的日期会加载该日期的答案。评估与分享仍使用同一套既有的路径及窗口过滤。缺答、明确否答和其他窗口的答案分别处理。
- **原文及差异** 沿用 SRC-676 RV2.5.5(b) 及 SRC-679 RV1.15.10(a)–(d) 核对具体拟递交窗口。与主线相比，只恢复本机答项。原证据是否也覆盖新窗口需重新核实，缺决定性证据时仍为 `UNKNOWN`，登记 PD-564。 [SRC-676 · RV2.5.5](https://opmanual.immigration.govt.nz/content/en/30505.html) [SRC-679 · RV1.15.10](https://opmanual.immigration.govt.nz/content/en/45649.html)
- **回归** `task 170 reopens the local NZ questionnaire and restores both tax answers on the original date`、`task 170 keeps independent tax answers for two windows and shares only the selected window`。
- **文件** `apps/web/app/new-zealand/simulate/{nz-fields,page}.tsx`、`apps/web/components/questionnaire-shell.tsx`、`apps/web/lib/new-zealand-{draft,fields,whatif}.ts`、`apps/web/test/{new-zealand-questionnaire,share-backup}.test.tsx`、`docs/pending-details.md`（PD-564）、`PROGRESS.md`（2500）。

### `Fix: 提示新西兰同一离境日的矛盾返境记录（任务 170）`

- **复现** 澳大利亚身份到埠获签的申请人，签证已在一段出行期间失效，核实日停在失效当天。两行填写同一离境日，一行未返境，另一行记载拟递交日前已返境。主线接受该问卷，并把旧签宽限和居民在境承诺 `NZ-P2-1`、`NZ-P2-2` 判为 `MET`。只留实际已返境的一行时，两项均为 `UNKNOWN`。
- **改法** 主申请人及随同申请人的行程列表都提示同一离境日的矛盾，交换两行次序结果相同。旧草稿和旧链接仍可读。引擎搁置该人的矛盾行程资料，依赖该行程的检查按证据不足返回 `UNKNOWN`，列出离境日及 INZ 核对方式。独立足够的核实记录或其他承诺方式仍可决定对应检查。
- **原文及差异** SRC-676 RV2.5(a)(ii)、RV2.5.1 和 SRC-679 RV1.15.5 用实际失效日及已核实的居民在境期间判断，未规定如何选择冲突的自报记录。登记 PD-563 和查证渠道 SRC-705，现有政策数字沿用原参数。矛盾样本中，`NZ-P1-4`、`NZ-P2-1`、`NZ-P2-2`、`NZ-P3-1-STATUS`、`NZ-P3-1-PRESENCE` 为 `UNKNOWN` 并附冲突说明。仍属 former holder 的前提也待核对，因此永居结果暂不显示条件性检查 `NZ-RV-FORMER`。其余检查与主线逐项一致。 [SRC-705 · INZ 出入境记录](https://www.immigration.govt.nz/formshelp/request-personal-information-about-me)
- **回归** `task 170 reports mixed return records on one departure in either order (dependant: %s)`、`task 170 leaves grace and presence unknown for conflicting returns in either order (PD-563)`。
- **文件** `apps/web/i18n/countries/new-zealand-form.ts`、`apps/web/lib/{new-zealand-draft,new-zealand-whatif,sources}.ts`、`apps/web/test/new-zealand-questionnaire.test.tsx`、`packages/engine/src/{index,new-zealand,new-zealand-resident}.ts`、`packages/engine/test/new-zealand-resident.test.ts`、`docs/SOURCES.md`、`docs/pending-details.md`（PD-563）、`PROGRESS.md`（2501）。

### `Test: 对照新西兰旧档并更新任务 161 报告（任务 170）`

- 复核到任务 161 审核报告仍将任务 168 标为未合入。用 `git merge-base --is-ancestor 55a80968 origin/main` 确认任务 168 已通过 #36 合入主线，更新为当前记录并链接本报告。该条只改报告。
- 从修改前的 `origin/main`（`f1757bcb`）生成 19 组引擎输入、本机旧草稿与旧链接，以及两种角色的游戏结果指纹。按检查 ID、顺序与完整内容指纹对照。回归为 `task 170 matches origin/main for each old engine input, local draft and link: $name` 和 `task 170 preserves the origin/main $id game save and ending links`。来源页面的各国输出指纹沿用原快照。
- **文件** `apps/web/test/new-zealand-task170-compat.test.ts`、`apps/web/test/fixtures/new-zealand-task170-main.json`、`docs/tasks/reports/{161-nz-australians,170-nz-draft-evidence}.md`、`PROGRESS.md`（2502）。

## 2. 怎么验证的

- 改动前定向运行 `task 170` 复现了 4 个失败，覆盖本机重开、本人及随同者行程校验和引擎误判。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码 0，12,052 项通过、1 项跳过。来源页面测试的所有国家输出指纹均通过。
- `pnpm --filter @uk-immigration/engine build && pnpm --filter web build` 退出码 0。已确认生成新西兰问卷、结果与对比页。
- `git diff --check`、`node scripts/check-sensitive.mjs --all`、新增文件与 19 条解码链接的敏感信息检查均通过。
- 核对 SRC-676、SRC-679 和 SRC-705 的官方原文及 SHA-256。

## 3. 没做或没验证的

- Git 暂存、提交、浏览器验收和 e2e（端口 4542）由统筹执行。
- `policy-sources/` 对当前会话只读。官方快照 `2026-12-02-nz-inz-request-my-information.html` 保存在 `<scratchpad>`，待复制至来源库，URL 与 SHA-256 已登记为 SRC-705。
- 已被旧版本写回且原答案已缺失的草稿，需要补填对应窗口。

## 4. 发现与建议

- PD-563 需用实际出入境及签证记录消解冲突。PD-564 需以对应拟递交窗口的税务证据确认。无额外发现。
