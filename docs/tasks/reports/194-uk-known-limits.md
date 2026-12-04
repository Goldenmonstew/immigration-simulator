# 任务 194 · 英国两项已知限制（Row E 保留申请、供养 premium 项数）

## 1. 做了什么

### `984cbcbb` `Fix: Row E 保留申请逐段询问连续期内全部候选许可（任务 194）`

| 原文定位 | 实现与主线差异 | 回归 |
| --- | --- | --- |
| SRC-792 Implementation（PDF 物理 pp. 4–5）；SRC-004 SW 24.3 row E | HC 813 只看申请是否在英国时间 2020-12-01 09:00 前实际递交，没有最晚获批日或许可顺序。`rowEFields` 原先只取连续期首段关闭后许可，现在返回候选列表 `retainedTier2Grants`：连续期内与五年合格期重叠、生效日不早于关闭日、CoS 留空或不晚于关闭日的每段 Skilled Worker 类许可。任一候选答「是」，该段即计入 Row E 合格期。留空或答「否」按普通 Skilled Worker 处理，与主线相同。生效日严格早于关闭日的许可仍直接算 Tier 2 历史，CoS 晚于关闭日的许可不问。 | 引擎 `a later post-closure grant can be the retained Tier 2 application`；Web `each post-closure grant asks its own retained application question (%s)`、`a later post-closure grant keeps its own retained application answer (%s)` |
| 同上 | 问卷显示（`SkilledWorkerRowEFields`）、分享过滤（`activeUkAnswers`）与引擎读取共用 `retainedTier2Grants`。任一候选答「是」时，`CL-SW-SALARY`、`CL-SW-GOING-RATE` 附 SRC-792 定位。中英提示补充：HC 813 未规定最晚获批日，各段分别核对，不限于第一段。 | 同上，以及任务 191 的全部回归 |

改写的既有回归：

1. `a blank questionnaire uses known or confirmed Tier 2 history (...)`：2022-01-01 生效的第二段许可原先只在第一段为已知 Tier 2 时显示保留申请题，因为那时它才是首段关闭后许可。第一段在 2021-01-15 生效时，第二段现在同样是候选，断言改为两种历史都显示。第一段题的显隐、两项薪资状态、改期与分享回读等其余断言未改。
2. `a blank questionnaire keeps ordinary Skilled Worker checks through renewals without a CoS date`：2027-02-01 递交时，2022、2025、2027 年三段许可都与五年窗口重叠且 CoS 留空。期望的保留申请题由第一段改为三段。两项薪资仍为 `PASS / PASS`，本机与分享回读都不带保留申请答案。
3. `only the first post-closure grant uses the retained application answer (%s)` 改为 `a later post-closure grant keeps its own retained application answer (%s)`：原测试断言后一段答「是」被忽略，与本任务的决定相反。现在首段答「是」、「否」或留空时，后一段的「是」都使 Row E 适用。going rate 由 `FAIL` 变为 `PASS`，一般薪资仍为 `PASS`。分享保留两段答案，主申请人的两段题均显示。
4. `matches origin/main old drafts and links except for missing evidence with known Tier 2 history ($name)`：只改保留申请题的显示位置。`later-grant-with-old-cos` 由第 0 段改为第 0、1 段，`later-grant-with-new-cos` 由不显示改为第 1 段，`ordinary-no-cos-renewals` 由第 0 段改为第 0–2 段。14 组旧草稿和旧链接的中英评估指纹未改。

任务 191 第六至八轮的回归均保留：£54,000、每周 50 小时的已知 Tier 2 个案；2022 年普通工签首签加两次续签、CoS 留空为 `PASS / PASS`；CoS 2020-11-30、2021-01-15 生效的许可；2020-12-01 生效的许可留空与答「是」。

本组文件

- `packages/engine/src/rules/current-law/{skilled-worker-row-e,skilled-worker}.ts`、`packages/engine/test/skilled-worker-settlement-191.test.ts`
- `apps/web/app/uk/simulate/steps/skilled-worker-settlement.tsx`、`apps/web/lib/questionnaire.ts`、`apps/web/i18n/{en,zh-CN}.ts`、`apps/web/test/uk-sw-settlement-191.test.tsx`
- `docs/pending-details.md`（PD-626）、`docs/contracts.md`、`docs/tasks/reports/191-uk-sw-dependants-row-e.md`、`PROGRESS.md` 第 2840 条

### `Fix: 按 Income Support 附表限制供养 premium 项数（任务 194）`

| Premium | 同等家庭上限 | 原文定位 |
| --- | --- | --- |
| family | 1 | SRC-781、SRC-782 p14 art. 20(4)（Schedule 2 para. 3 只有一个周额）；SRC-780 p7 |
| pensioner | 1 | SRC-781、SRC-782 p33 Sch. 3 para. 15(2)–(3)；SRC-780 p7（applies to couples only） |
| disability（伴侣） | 1 | SRC-781、SRC-782 p33 para. 15(4)(b)（where the claimant satisfies…）；SRC-780 p8 |
| enhanced disability（伴侣） | 1 | SRC-781 pp34–35、SRC-782 p34 para. 15(8)(c)；SRC-780 p8 |
| severe disability 低档、高档 | 各 1，两档互斥沿用原检查 | SRC-781、SRC-782 pp33–34 para. 15(5)(b)(i)、p34 para. 15(5)(b)(ii)；SRC-780 p8 |
| disabled child | 受抚养子女数 | SRC-781、SRC-782 p34 para. 15(6)（in respect of each child or young person） |
| enhanced disability（子女） | 受抚养子女数 | SRC-781、SRC-782 p34 para. 15(8)(a) |
| carer | 不设上限，由用户核对 | para. 15(7) 按满足 para. 14ZA 的每一人计，14ZA 未归档（PD-640） |

- 上限及定位放入 `packages/policy-data` 的 `incomeSupportPremiumLimits`。引擎新增 `excessPremiumCounts`，问卷校验与 `CL-FAMILY-FINANCIAL` 共用。
- 问卷：比较家庭为成年伴侣时，超出项在对应字段报错。按家庭或伴侣计的项显示「同等家庭只能计一次这项 premium。」，英文为 “The equivalent household can include this premium only once.”。子女项显示不能超过所填受抚养子女数的中英文案。severe disability 高低两档同时填写的原错误优先。
- 引擎：超出上限时供养分支返回 `UNKNOWN`（PD-075、PD-621），说明列出各项填写数和上限并提示核对，不计算基准，也不截断。检查位置与 severe disability 两档冲突相同，是否已确认 premiums 不影响结果。分享只带超出项和子女项所需的受抚养子女数，`#s`、`#draft` 回读得到相同结果。解码器未改，旧草稿与旧链接仍可读取。
- 更新 PD-621，新增 PD-640。`docs/SOURCES.md` 的 SRC-780 至 SRC-783 注记补充各项计数依据，任务 190 报告的已知限制注明本任务的处理。

新增回归：

- 引擎 `premium counts above the equivalent household limits stay unknown on %s`：两个费率年度逐项检查，上限内为 `PASS`，超出为 `UNKNOWN`，确认与否结果一致。子女项随受抚养子女数变化，carer 填三人仍计入。
- Web `family maintenance limits premium counts to the equivalent household in %s`：检查中英字段错误及渲染文案。
- Web `family maintenance keeps premium counts above the household limits unknown (%s)`：检查中英评估、本机旧草稿、`#s` 与 `#draft` 回读及分享内容。

既有回归均未改写。

本组文件

- `packages/policy-data/src/{index,parameters/uk-family-maintenance}.ts`
- `packages/engine/src/{index,rules/current-law/family-maintenance}.ts`、`packages/engine/test/current-law-routes.test.ts`
- `apps/web/lib/questionnaire.ts`、`apps/web/i18n/{en,zh-CN}.ts`、`apps/web/test/{current-law-inputs.test.tsx,share.test.ts}`
- `docs/{pending-details,SOURCES}.md`、`docs/tasks/reports/190-uk-family-maintenance.md`、本报告、`PROGRESS.md` 第 2841 条

## 2. 怎么验证的

- 复算 SRC-780、SRC-781、SRC-782、SRC-792 快照的 SHA-256，与 `docs/SOURCES.md` 一致。用 `pdftotext -layout -f/-l` 逐页核对 SRC-781、SRC-782 的 p14 与 pp33–35，以及 SRC-780 的 pp7–8。
- 定向测试：`packages/engine` 的 `test/skilled-worker-settlement-191.test.ts` 通过 37 项，`test/current-law-routes.test.ts` 的供养与 premium 用例通过。`apps/web` 的 `test/uk-sw-settlement-191.test.tsx` 通过 65 项，`test/current-law-inputs.test.tsx`、`test/share.test.ts` 的供养用例通过。
- 事项 1 提交前，`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码 0。Vitest 通过 13,291 项、跳过 1 项，仓库脚本通过 34 项。`pnpm --filter web build` 退出码 0，生成 84 个静态页面。
- 事项 2 提交前，同一组命令退出码 0。Vitest 通过 13,297 项、跳过 1 项，仓库脚本通过 34 项。`pnpm --filter web build` 退出码 0，生成 84 个静态页面。
- 两组提交前，`git diff --check`、改动文件的 Prettier 检查和 `node scripts/check-sensitive.mjs --all` 均通过，提交经过仓库的 `pre-commit` 与 `commit-msg` hook。
- 来源链接、评估、旧档与游戏快照的测试均通过，未运行 `pnpm baselines:update`，也没有快照差异。

## 3. 没做或没验证的

- e2e、浏览器截图与视觉验收由统筹执行。未推送、未开 PR、未合并 main。
- 没有另建 `origin/main` 检出来重生旧草稿和旧链接。旧输入的一致性依据仓库内任务 191 的 `origin/main` 夹具（14 组，本机与分享，中英文），以及黄金用例、各国基线和既有供养分享回归。
- 未新登记来源，未使用 SRC-811–815 和 PD-641–644。
- carer premium 的人数上限、family premium 的子女条件，以及各 premium 能否同时适用，均未建模（PD-640）。

## 4. 发现与建议

- 已知 Tier 2 历史已使 Row E 适用，或另一候选已答「是」时，其余候选仍显示保留申请题，沿用主线对首段候选的显示条件。这些答案只影响更早的 Row E「否」能否沿用到更晚的递交日，以及结果是否附 SRC-792 定位。若要进一步减少题量，可在 Row E 已确定适用时隐藏其余候选。
- 归档 Income Support Regulations Schedule 2 Part III（para. 3、5–6、14ZA）后，可把 carer premium 上限定为满足 14ZA 的人数，并核对 family premium 的子女条件，以及 pensioner、disability 等档的互斥规则。
- family premium 的上限依据是：art. 20(4) 修订的 para. 3 只有一个周额，也没有写 “in respect of each child”，与 para. 15(6)、15(8)(a) 的逐名写法不同。原文没有直接写「每家庭一次」。
