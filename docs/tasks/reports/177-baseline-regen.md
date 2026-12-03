# 任务 177｜自动重算对照基线

## 1. 做了什么

建议提交 **`Test: 统一重算主线对照基线（任务 177）`**（PROGRESS 2560，附 `Co-Authored-By: Codex gpt-6.2-sol <noreply@openai.com>`）。

- 命令及 CI 涉及 `package.json`、`.github/workflows/ci.yml`。根目录 `pnpm baselines:update` 串行运行 Web、引擎与游戏三个包的定向 Vitest 更新，只执行下面的快照用例。普通 CI `check` 运行现有测试命令，失配信息包含国家、基线类别及重算命令。
- 测试与数据涉及 `apps/web/test/baseline.ts`、`apps/web/test/{*-compat.test.ts,ireland-ltr-compat.test.tsx,greece.test.tsx,united-states.test.tsx,source-page-links.test.ts,new-zealand-questionnaire.test.tsx,share-backup.test.tsx,source-link-baseline.ts}` 的本次改动、`apps/web/test/{fixtures,__snapshots__}/` 的下表文件、`packages/engine/test/bilingual.test.ts`、`packages/game/test/content-pack-baseline.test.ts`。
- 交付说明记录在 `AGENTS.md` 的验证段、`PROGRESS.md` 和本报告。合并 main 后重算，按国家和用例审查差异再提交。

| 原文件（Web 文件相对于 `apps/web/test/`） | 引入任务及原对照内容 | 去留及回归测试 |
| --- | --- | --- |
| `fixtures/greece-task159-main.json` | 159，38 组引擎、旧草稿和分享结果的检查状态及前后差异 | 保留旧输入及投资者状态、PD、期限断言。全结果按入口进入 `baseline gr / task 159 engine, old draft and share`。 |
| `fixtures/greece-gv04-main.json` | 159 审核第 4、5 轮，6 组取得情形 × 8 种用途取值（含缺答）的旧链接与双语 GV-04 | 保留旧链接矩阵、各用途预期状态和短租／锁定断言。完整检查纳入 `baseline gr / GV-04 property-use share`。 |
| `fixtures/greece-review159-6-main.json` | 159 审核第 6 轮，18 组旧投资者草稿、链接、问卷字段及评估状态 | 保留旧输入和缺答、补证后结论的断言。整组状态和题面名单改由 `baseline gr / investor draft, old and current shares`、`baseline gr / investor questionnaire fields` 生成。 |
| `fixtures/japan-task160-main.json`、`japan-task160-compat.test.ts` | 160，9 组双语逐项引擎及结果指纹，含两位角色旧结局链接 | 9 组原样并入 172 的输入，删除重复的夹具和测试。 |
| `fixtures/japan-task172-main.json` | 172、169 二次合并补正，17 组家族滞在及其他旧输入的全结果或排除过渡后的结果、旧游戏状态和结局 | `baseline jp / engine, old draft and share` 与 `baseline jp / game save and ending link` 比对当前完整输出。保留过渡 `UNKNOWN` 和旧游戏可读断言，移除任务 169 旧页码哈希补偿。 |
| `fixtures/new-zealand-task161-main.json` | 161，15 组旧输入、草稿和链接的路径和逐检查指纹，两份旧游戏存档及结局 | 与 170 按输入合并，保留独有输入及同一输入的不同历史链接。用 `baseline nz / engine, old draft and share` 及 `baseline nz / game save and old and current ending links` 核对，保留历史答项与 PD 判断。 |
| `fixtures/new-zealand-task161-no-family-main.json` | 161 审核第 3 轮，无随同家属的本机草稿、链接及三个改期结果 | 旧载荷和日期并入新西兰输入。由 `baseline nz / family home after changing the application date` 重算，保留再次分享空名单与结果一致的断言。 |
| `fixtures/new-zealand-task170-main.json` | 170，19 组旧输入和同日矛盾行程逐项指纹、两份旧游戏与重新生成的分享 | 合入同一新西兰回归，重复输入、旧链接和游戏对照各保留一份。直接断言矛盾行程的检查、来源和 PD。 |
| `fixtures/australia-task162-main.json` | 162，18 组旧档至直接引擎、结果及两类分享的路径、费用指纹，护士旧游戏 | 保留旧载荷及费用状态、PD 汇总断言。结果纳入 `baseline au / task 162 engine, draft and share`，旧游戏输入也供 173 复用。 |
| `fixtures/australia-task173-main.json` | 173，22 组旧档及双语检查指纹，含四组改期费用对照和另一版护士结局链接 | 保留不同版本链接和费用证据日期。结果由 `baseline au / task 173 engine, draft and share` 及游戏回归生成。旧链接缺证与新链接恢复的差异直接断言。 |
| `fixtures/ireland-task163-main.json` | 163，五组 LTR 旧档的完整引擎和双语输出指纹 | 五组输入由 174 覆盖，旧结果版本删除。LTR 缺少带日期证据时状态的直接断言仍在 `ireland-ltr-compat.test.tsx`。 |
| `fixtures/portugal-task164-main.json` | 164，15 组旧草稿和分享、双语逐路径结果和工人旧游戏 | 保留 164 旧分享与游戏结局链接。完整结果由 `baseline pt / task 164 engine, old draft and share` 和游戏回归生成，art. 101 缺答与闲置字段过滤另有直接断言。 |
| `fixtures/united-states-legacy-links.json` | 155 审核第 3 轮，12 条 INA 212(e) 改动前的分享样例及检查状态 | 保留原链接，旧状态表由 `baseline us / pre-212(e) input, draft and share` 的完整结果取代。 |
| `fixtures/united-states-review166-main.json` | 166 审核第 1 轮，12 条 EB-5 旧分享与两阶段结论、日期、检查状态和费用说明 | 保留旧链接、窗口开始与跨档／表格不明断言。输出由 `baseline us / EB-5 old share assessment` 生成。 |
| `fixtures/united-states-review166-3-main.json` | 166 审核第 3 轮，7 组 EB-5／HR-1 旧草稿和分享及结果 | 保留旧输入及两个费用待确认分支的断言。结果由 `baseline us / EB-5 and HR-1 old draft and share` 生成。 |
| `source-page-links.test.ts`、`__snapshots__/source-page-links.test.ts.snap` | 165，十二国各三个日期、两种语言的全评估指纹（略去 SourceRef 的可选 URL） | 十二国原有 72 条指纹及快照键逐字节沿用，同一更新命令可重算。 |
| `fixtures/source-links-task169-main.json`、`source-link-baseline.ts` | 169，十二国来源链接目标指纹，16 组双语旧草稿及旧分享结果，含日本旧定位补偿 | 使用排序后的实际来源目标全集及旧档全结果。由 `baseline $id / source link targets`、`baseline $country / old draft and share assessment` 生成。删除旧定位补偿，来源登记及具体页码断言继续运行。 |
| `fixtures/ie-pt-task174-main.json` | 174，爱尔兰 6 组、葡萄牙 21 组旧输入和游戏存档的双语对照 | 保留各版旧载荷。由 `baseline ie / engine, old draft and share`、`baseline pt / task 174 engine, old draft and share` 及两国游戏回归生成。保留确认豁免时闲置住房过滤和旧链接回读断言。 |
| `fixtures/compare-snapshot-main.json` | 176，十二国旧本机草稿、`#s=`、`#draft=` 及无时间戳的旧对比快照，两种语言的结果、对比和再分享输出 | 保留十二国旧输入。由 `baseline $id / result and comparison snapshot compatibility` 生成，按语言和入口记录指纹。 |
| `packages/engine/test/{bilingual.test.ts,__snapshots__/bilingual.test.ts.snap}` | 2.9，加入英文前的英国默认语言评估 JSON | 纳入同一命令，只运行 `default-locale output is unchanged` 快照用例。 |
| `packages/game/test/{content-pack-baseline.test.ts,__snapshots__/content-pack-baseline.test.ts.snap}` | 81，内容包拆分前英国四个角色的固定种子季度评估、事件序列和最终存档 | 纳入同一命令，只运行四个既有快照用例。 |

实施期间，main 从 `53f75e0b` 前进到 `49a89a29` 并合入任务 175。当前工作树基于前者。基于后者另备合并补丁，包含本任务完整改动及下列两项迁移，可在统筹对齐 main 后应用。

| 原文件（相对于 `apps/web/test/`） | 引入任务及原对照内容 | 去留及回归测试 |
| --- | --- | --- |
| `fixtures/uk-task175-origin-main.json` | 175，8 组英国旧草稿与分享的双语逐检查结果 | 保留输入，改用 `baseline uk / task 175 assessment and student funds`，旧 Student 证据缺答仍直接断言。 |
| `fixtures/us-task175-origin-main.json` | 175，24 组美国旧档、分享、两阶段评估，以及旧游戏存档和结局 | 保留输入，改用 `baseline us / task 175 assessment and legacy parole` 和 `baseline us / task 175 game save and ending link`。保留旧假释答项重新确认、分享过滤及非法字段断言。 |

合并补丁额外涉及 `apps/web/test/task175-compat.test.ts`、`apps/web/test/fixtures/{uk,us}-task175-{origin-main,inputs}.json` 与 `apps/web/test/__snapshots__/task175-compat.test.ts.snap`。

冻结 JSON 的整组输出由 Vitest 生成的快照替代。保留的 `*-inputs.json` 存历史输入和特定行为断言的数据。与 main 的差异限于验证工具、测试及文档。任务没有涉及政策原文定位，SRC 和 PD 均无需分配。

## 2. 怎么验证的

- **盘点与复现。** 改动前对同指向 `53f75e0b` 的 HEAD 与远端 main 运行 `VITEST_MAX_WORKERS=4 pnpm --filter web test compat.test source-page-links.test.ts united-states.test.tsx greece.test.tsx`，844 项通过。将 `513b82e0` 的旧来源夹具暂时放到该版本，`jp keeps origin/main link targets outside the task 169 corrections` 报一项失配，复现原报告所述的合并失败。
- **主线对照。** 以 `git archive origin/main` 导出 `53f75e0b` 至 `<scratchpad>`，在原生产代码上运行迁移后的用例，从空快照目录生成结果。对比两套快照以核对引擎、旧草稿、两类旧分享、旧对比及游戏读回。工作树和合并补丁相对其各自主线提交都只涉及测试、脚本和文档。
- **CI 诊断。** 在隔离副本将日本来源链接快照改成过期指纹。标准测试在 `CI=true` 下返回失败，日志同时含 `baseline jp / source link targets` 与 `pnpm baselines:update`。

- **旧载荷及指纹。** 对照两个主线提交的原夹具，工作树的 255 条、合并版的 272 条不同旧载荷逐字节保留。合并版相对工作树的既有 Web 快照只重算了英美两组来源链接目标，来自任务 175 已合入的引用变化。十二国 72 条原有评估指纹逐字节一致。
- **定向重算。** 合并版在 `CI=true` 下以 UTC 和 Pacific/Honolulu 各运行一次 `pnpm baselines:update`，每次通过 404 项，耗时 17.93 秒和 18.16 秒。15 个快照文件的路径及 SHA-256 清单完全相同。Vitest 使用显式的 `--update=all`，保留文件过滤参数。
- **全量验收。** `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码 0。原工作树 12,234 项通过，合并版 12,342 项通过，两次均有 1 项既有跳过。合并版 Web 为 3,257 项，通过了任务 175 的旧档、非法字段与游戏回归。

- **交付检查。** `git diff --check`、`node scripts/check-sensitive.mjs --all` 以及新增文件的敏感信息扫描通过。合并补丁可应用到干净的 `49a89a29` 源码，应用后的文件与验收副本一致。

## 3. 没做或没验证的

- 浏览器及 e2e（端口 4551）、Git 暂存、提交和推送由统筹执行。

## 4. 发现与建议

- 任务 11.2 的 `packages/game/test/time-and-economy-baseline.ts` 保留历史对照。它用于约束债务、逾期等指标相对改版前的上限，重算后会把受检版本变成自己的对照。各国针对少数路径、旧字段或官方来源的手写行为断言也继续在普通测试中执行。

## 合并 main（任务 175）

### 1. 做了什么

建议的 commit **`Test: 合入任务 175 并重算英美回归基线（任务 177）`**（PROGRESS 2561，附 `Co-Authored-By: Codex gpt-6.2-sol <noreply@openai.com>`）。本轮在 `49a89a29`（#44）的合并工作树中处理了唯一的来源夹具冲突，并把任务 175 的旧档、分享和美国旧游戏回归纳入统一重算命令。

- 解决冲突并重算 `apps/web/test/fixtures/source-links-task169-inputs.json`、`apps/web/test/__snapshots__/source-page-links.test.ts.snap`。
- 迁移 `apps/web/test/task175-compat.test.ts`，生成 `apps/web/test/__snapshots__/task175-compat.test.ts.snap`。
- 将 `apps/web/test/fixtures/` 的 `uk-task175-origin-main.json`、`us-task175-origin-main.json` 替换为 `uk-task175-inputs.json`、`us-task175-inputs.json`。逐字节核对 8 组英国、24 组美国旧载荷和 1 份美国旧存档及结局链接。
- 更新 `PROGRESS.md` 与 `docs/tasks/reports/177-baseline-regen.md`。本轮手工改动限于基线、测试和记录。

### 2. 怎么验证的

- 迁移前运行 `pnpm --filter web exec vitest run --maxWorkers=4 test/task175-compat.test.ts`，39 项通过。原逐检查对照确认英国评估差异限于 Student 主申请人的新增资金检查，美国限于假释费确认；旧游戏结局评估也通过了原指纹对照。资金检查对照 SRC-048 APP ST8–ST10、SRC-051 ST 12、SRC-052 Student: financial requirement、SRC-715 FIN 7、SRC-716 APP ST3–ST5。假释费对照 SRC-316 G-1055 Appendix B pp49–50 第 (7) 项及 SRC-319 90 FR 48317 DATES、48318 III–IV。
- `pnpm baselines:update` 通过 404 项，写入任务 175 的 33 份快照。既有快照中只有两组来源链接变化。英国 260→266，新增六条 Student 资金引用（SRC-048、051、052、715、716）。美国 207→208，SRC-316 和 SRC-319 各细化一条定位、落点相同，另新增 SRC-319 生效日引用 `#p-4`。撤回这九处预期引用变化后回算，匹配合并前的统一快照及旧夹具指纹；现有结果也匹配任务 175 更新后的旧指纹。十二国原有 72 条评估指纹、16 个旧档场景及其余既有快照一致。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 全部通过，合计 12,342 项通过，1 项既有跳过。Web 为 3,257 项。
- `pnpm --filter web build` 退出码 0，生成 84 个静态页面。已核对英美问卷 HTML 和 `sw.js` 的导出文件。
- 冲突标记全文搜索、工作树与暂存区的 `git diff --check`、敏感信息检查均通过。

### 3. 没做或没验证的

- 浏览器、e2e、Git 暂存及合并提交待统筹完成。Git 索引仍列出原冲突文件，工作树文件已解决冲突。

### 4. 发现与建议

- 本轮未发现范围外问题。
