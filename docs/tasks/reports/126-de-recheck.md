# 任务 126：德国完整版页面——Codex 补做复查的修正

实现者：Claude Opus 5.5（子 agent）。来源：Codex gpt-6.2-sol 对 PR #83（任务 100）的补做复查 recheck-83（问题 1–4、风险 1–3）。

## 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| 1420 | `Fix: 德国生计核定区分尚未核定与机关认定不足（recheck-83 问题 1）` | 问卷原来的布尔题「机关已确认家庭生计有保障」，选「否」时引擎当作机关已认定不足，`DE-C03` 变为 `NOT_MET`。现在改为三选一 `common.livelihoodAuthority`：`confirmed`（机关已确认）、`pending`（尚未核定，按下方 2026 家庭预算与福利判断）、`insufficient`（机关已认定不足）。引擎新增 `authorityLivelihood`：`pending` 或未填时按预算判断，预算缺项时为 `UNKNOWN`；只有 `insufficient` 使 `DE-C03` 不满足。依据是 AufenthG § 9 Abs. 2 Satz 1 Nr. 2（SRC-100，本地归档全文），PD-341 补记了这一处理。R11 成年子女的 `DE-C36-livelihood` 用同一判断。引擎仍接受旧的 `livelihoodConfirmed` 布尔值，供游戏等直接调用方使用。旧草稿与旧分享链接：`true` 读回为 `confirmed`；`false` 或 `null` 语义不明，读回为未答，删除旧字段，结果按预算判断。对比页生计旋钮改为写入新字段。e2e 改为选「机关已确认」。回归测试：引擎 `a livelihood not yet assessed by the authority leaves the household budget to decide; only an adverse finding fails (recheck-83 #1)`；网页 `the livelihood question separates an assessment not yet made from an adverse finding, and old yes/no answers read back (recheck-83 #1)`，覆盖结果页状态与日期 `FUTURE 2027-05-23`、分享回读、中英文选项和旧答案。 |
| 1421 | `Fix: 德国已通过的 LiD 成绩不被待定替代证明覆盖（recheck-83 问题 2）` | `DE-C09` 先看 LiD 成绩：成绩达及格线即满足，审理中的替代证明不再使其降为 `UNKNOWN`。成绩未通过或未填时，待定的替代证明仍为待确认，其余组合不变。依据是 AufenthG § 9 Abs. 2 Satz 1 Nr. 8（SRC-100）、IntV § 17 Abs. 1–2（SRC-412），PD-347 补记。回归测试：引擎 `a passed LiD score is not overridden by a pending alternative proof (recheck-83 #2)`；网页 `… in the questionnaire or a share (recheck-83 #2)`，模拟日 2027-06-01，结果页与分享回读均为 `MET 2027-06-01`。 |
| 1422 | `Fix: 德国对比页蓝卡到期未续时不再增加合格就业月数（recheck-83 问题 3）` | `blueCardSince` 改为 `blueCardRun`，返回连续蓝卡段的起点与计数终点。最后一张蓝卡在新日期前到期、且未申请续期时，终点为到期日次日，月数只算到那时。已申请续期的继续计数。依据是 AufenthG § 51 Abs. 1 Nr. 1 与 § 81 Abs. 4（SRC-100）。回归测试：`the What-if date stops adding Blue Card months once the last card has expired without renewal (recheck-83 #3)`，复现中月数保持 20，`DE-C19-months` 仍为 `NOT_MET`；续期时为 21；2027-02-10 到期、对比到 2027-06-01 时为 22。 |
| 1423 | `Feat: 德国蓝卡问卷可直接确认无固定期限合同（recheck-83 问题 4）` | 新增 `mobility.blueCard.openEndedContract`，问卷题为「当前劳动合同无固定期限」。确认后满足至少六个月的要求，合同月数题隐藏且不再评估。依据是 AufenthG § 18g Abs. 3（SRC-100，本地归档原文要求「Beschäftigungsdauer von mindestens sechs Monaten」），沿用已有参数 `blueCardJob.minimumContractMonths`，没有新增数字。旧草稿只有数字月数，读回不变。回归测试：引擎 `inclusive salary, six-month contract and § 19f exclusions` 中新增的断言；网页 `an open-ended Blue Card contract can be confirmed directly, and earlier contract months read back (recheck-83 #4)`。 |
| 1424 | `Fix: 德国长住豁免的驱逐利益文案改为 § 54 Abs. 2 Nr. 5–7（recheck-83 风险 3）` | 中英文 `de.field.noListedExpulsionInterest` 由 Abs. 2 Nr. 1–7 改为 Abs. 2 Nr. 5–7。已对照本地归档 AufenthG 全文 § 51 Abs. 2 Sätze 1–2 核实（SRC-100）。回归测试：`the long-residence exemption names the expulsion interests § 51 Abs. 2 actually lists (recheck-83 risk 3)`。 |
| 1425 | `Fix: 德国草稿读回校验结构、分享只带问卷字段（recheck-83 风险 1、2）` | 改动只在 `apps/web/lib/germany-draft.ts`，共三处。（1）本机读回与分享共用结构校验 `hasDraftShape`：`restoreStoredGermanyDraft` 遇到结构不符的本机草稿（如 `completed: "false"`）时返回新草稿，不运行引擎。（2）旧格式草稿迁移时，许可或出境记录有读不出的行（或列表缺失），整张列表留为未答，不再丢弃坏行后当作「确认无出境」。（3）`activeGermanyAnswers` 只输出问卷定义的顶层字段，评估与分享都不带导入链接里的额外字段。回归测试：`malformed drafts do not reach the engine and shares carry only questionnaire answers (recheck-83 risks 1, 2)`。 |
| 1426 | `Docs: 任务 126 报告` | 本报告。 |

各国共用文件（`apps/web/lib/storage.ts`、`page-result.ts`、`share.ts`、`components/share-link.tsx`）没有改动，`git diff main..HEAD` 对这四个文件为空。

## 2. 怎么验证的

- 每个问题都先写回归测试，看到失败再改代码。改前的失败如下。
  - 问题 1：`insufficient` 被忽略，`DE-C03` 仍为 `MET`；旧答案「否」仍为 `NOT_MET`。
  - 问题 2：`DE-C09` 为 `UNKNOWN`。
  - 问题 3：月数为 21。
  - 问题 4：`DE-C21-job` 为 `UNKNOWN`。
  - 风险 3：文案仍为 Nr. 1–7。
  - 风险 1、2：坏出境行被丢弃，`trips` 只剩 1 条。
- 改后 `apps/web` 的 `test/germany.test.tsx` 37 项通过，engine 的 `germany-full` 与 `germany-mobility` 两个测试文件 99 项通过。
- 完整验收（`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build`）结果如下。
  - lint、typecheck 通过；error-report 3 项、policy-data 23 项、engine 6133 项（1 项跳过）通过。
  - game 包的 `balance.test.ts` 有 2 项在本机高负载（load 约 320）下超时（135 s）。本分支没有改 game 包。单独重跑该文件，13 项通过。
  - 随后补跑 game 其余文件 1397 项、`pnpm -F web test`（54 个文件 1161 项）、`pnpm build`，退出码均为 0。
- e2e：确认 4496 端口空闲后运行 `E2E_PORT=4496 npx playwright test tests/germany.spec.ts --project=desktop --reporter=line`，2 项通过。服务由 Playwright 启停，跑完端口无监听，已删除 `apps/e2e/test-results`。

## 3. 没做或没验证的

- 风险 1、2 只修了德国自己的 `germany-draft.ts`。按统筹的范围调整，各国共用的 `storage.ts`、`page-result.ts`、`share.ts`、`share-link.tsx` 不在本任务改动。共用层的统一回读校验另开共用任务处理：分享前统一只编码问卷字段、结果页读取统一失败关闭。
- 结构不符的本机草稿现在直接换成新草稿，原内容不保留。复查复现的是人为篡改（如 `completed` 为字符串），正常使用不会出现。
- 没有在浏览器里逐项做视觉验收；新增的问卷选项由单测渲染核对，e2e 走通了含新选项的完整流程。
- 没有新增来源快照：问题 3、4 与风险 3 引用的条款都在已归档的 AufenthG 全文中。

## 4. 发现与建议

- 引擎对既有输入的输出变化，方便与德国游戏分支（任务 110）合并时核对。
  - `DE-C03` / `DE-C36-livelihood`：只设 `livelihoodConfirmed` 的调用方行为不变。新字段 `livelihoodAuthority` 优先；为 `pending` 时按预算判断。
  - `DE-C09`：LiD 成绩达及格线、同时 `knowledgeEvidence: 'pending'` 时，由 `UNKNOWN` 变为 `MET`。其他组合不变。
  - `DE-C21-job`：只有设了新字段 `openEndedContract: true` 时才不同；游戏的 `contractMonths: 60` 行为不变。
  - 对比页（网页）：最后一张蓝卡到期未续时，改晚日期不再加月数。
- 问卷题 id 由 `de-common-livelihoodConfirmed` 改为 `de-common-livelihoodAuthority`。依赖旧 id 的跳转或 e2e 需同步，本仓库内已同步 `germany.spec.ts`。
- `balance.test.ts` 在高负载下容易超过 135 s，与既往记录一致，建议 CI 照旧串行运行。

## 审核修正（review126-1）

### 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| 1427 | `Fix: 德国对比页按引擎的文书合并结果判断蓝卡到期（review126-1 问题 1）` | 引擎新导出 `germanyDocumentPermits`，返回 `matchDocuments` 合并后的许可：同一张卡在许可时间线与逐份文书存续核查中的到期日、续期效力已经合并。对比页的 `blueCardRun` 改为读这份合并结果。到期日只填在逐证核查里（`validTo: 2026-12-05`、`continuingUnder81: false`）时，对比到 2026-12-23 月数仍为 20，`DE-C19-months` 为 `NOT_MET`。回归测试：`the What-if date reads the Blue Card expiry from the per-document review as the engine does (review126-1 #1)`，覆盖问卷与分享回读。 |
| 1428 | `Fix: 德国驱逐利益旧答案"否"读回为未答（review126-1 风险 1）` | 题面范围已收窄为 § 54 Abs. 1 Nr. 2–5、Abs. 2 Nr. 5–7（AufenthG § 51 Abs. 2，SRC-100）。字段由 `noListedExpulsionInterest` 改名为 `noDisqualifyingExpulsionInterest`，以便区分新旧答案。旧字段的「是」在更窄的范围下仍然成立，读回保留；「否」可能是按旧的较宽范围作答，读回为未答，用户需要重新确认。回归测试：`an earlier "no" to the narrowed expulsion question reads back unanswered; "yes" is kept (review126-1 risk 1)`，覆盖本机草稿与旧分享两条路径。 |
| 1429 | `Fix: 德国旧格式许可的异常到期日不再当作未填（review126-1 风险 2）` | 旧格式许可的 `to` 有值但不是有效日期（如数字 `42`）时，该行读不出，整张许可列表留为未答，与坏出境行的处理相同。回归测试：`a legacy permit with an unreadable expiry leaves the permits unanswered (review126-1 risk 2)`。 |
| 1430 | `Fix: 德国草稿只接受问卷定义的 answerFormat（review126-1 风险 3）` | `hasDraftShape` 只接受未填或 `explicit`，其他取值（含对象）拒收。`activeGermanyAnswers` 只输出 `explicit`。回归测试：`only the questionnaire answer format is accepted and shared (review126-1 risk 3)`。 |
| 1431 | `Docs: 任务 126 报告加审核修正（review126-1）` | 本节。 |

### 2. 怎么验证的

- 四项回归都是先写测试，看到失败再改代码。改前的失败如下。
  - 问题 1：月数为 21。
  - 风险 1：旧「是」读不回新字段。
  - 风险 2：许可列表仍保留那一行。
  - 风险 3：对象型 `answerFormat` 被接受。
- 改后 `apps/web` 的 `test/germany.test.tsx` 41 项通过，engine 的 `germany-full`、`germany-mobility`、`germany` 三个测试文件 204 项通过；`pnpm lint`、`pnpm typecheck` 退出码 0。

### 3. 没做或没验证的

- 按统筹要求，本轮未重跑完整验收与 e2e，由 CI 负责。各国共用的回读与分享文件仍未改动。
- 审核建议 1（用完整 R03 样例断言问卷隐藏月数输入、整条路径的状态与日期）与建议 2（报告与 PD-341 补写：尚未核定时预算或福利条件也可能使 `DE-C03` 不满足；R11 在待核定时按成年子女的专属条件评估）未实施，留待统筹决定。

### 4. 发现与建议

- 字段改名后，引擎中 R00 逐份文书的 `noListedExpulsionInterest` 已不再读取。直接调用引擎的方（游戏分支等）如果用到它需要改名。德国游戏分支（任务 110）中没有使用这个字段。

## 审核修正（review126-2）

### 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| 1432 | `Fix: 德国对比页不把原模拟日的续期确认用于新日期的蓝卡月数（review126-2）` | 对比页改日期时，原来先按合并后的许可计算蓝卡月数，后清除只适用于原模拟日的确认（有效期覆盖模拟日、§ 81 续期效力、决定日持卡）。现在顺序反过来，先清除确认，再计算月数。时间线上的蓝卡 2026-11-15 到期、续期只在逐证核查中按原模拟日确认时，对比到 2026-12-23 月数保持 20，`DE-C19-months` 为 `NOT_MET`。依据是 AufenthG § 81 Abs. 4（SRC-100）。回归测试：`a renewal confirmed only for the original date does not add Blue Card months on a later date (review126-2)`，覆盖问卷与分享回读。 |
| 1433 | `Docs: 任务 126 报告加审核修正（review126-2）` | 本节。 |

上一轮的说明：风险 2 的回归测试 `a legacy permit with an unreadable expiry leaves the permits unanswered (review126-1 risk 2)` 拆分时误放进了风险 3 的 commit（`Fix: 德国草稿只接受问卷定义的 answerFormat（review126-1 风险 3）`），风险 2 的 commit 只含代码改动。已推送的 commit 没有重排。

### 2. 怎么验证的

- 回归测试先失败（月数为 21），改后通过。上一轮的两种情形照旧通过：明确未续期时为 20，已申请续期时为 21。
- `apps/web` 的 `test/germany.test.tsx` 42 项通过，engine 三个德国测试文件 204 项通过；`pnpm lint`、`pnpm typecheck` 退出码 0。

### 3. 没做或没验证的

- 按统筹要求，未重跑完整验收与 e2e。

### 4. 发现与建议

- 无新增。

## 合入 main 与对齐德国游戏

### 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| — | `Merge branch 'main' into fable/126-de-recheck` | 合入 main（德国游戏任务 110 等），无冲突，`PROGRESS.md` 自动合并，`policy-sources/` 随 main 移出本分支。 |
| 1434 | `Fix: 德国游戏结局链接改用新的生计核定口径（recheck-83）` | 合并后，游戏角色的公共答案仍用旧字段 `livelihoodConfirmed: true`。结果页回读时这个字段被丢弃，结局链接草稿与游戏内评估不一致，`germany-game.test.tsx` 有 5 项失败。按"不预设机关结论"的原则，角色改为 `livelihoodAuthority: 'pending'`：外管局尚未核定。游戏没有完整的家庭预算（预算只有 2026 年的数据），所以 `DE-C03` 为待确认，并列入游戏里"定居申请时由外管局核对"的项目，与当地住房标准（PD-348）、本年度蓝卡工资线（PD-350）并列。申请按钮与说明写明"家庭生计待外管局核对（PD-341）"。游戏没有使用旧的驱逐利益字段。蓝卡角色写的是虚构的五年合同，仍按合同月数填写。 |
| 1435 | `Docs: 任务 126 报告加合入 main 与对齐德国游戏一节` | 本节。 |

### 2. 怎么验证的

- `germany-game.test.tsx` 中 5 项结局链接测试改后通过：结果页回读没有更正提示，草稿与游戏一致，各路径状态、日期与检查项相同。
- `de-pack.test.ts`（26 项）中三处"外管局核对项目"的期望加入 `DE-C03`，新增标签与 PD-341 说明的断言；入籍测试改为断言定居只待外管局核定生计。
- 完整验收（`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build`）退出码 0：engine 6157 项（1 项跳过）、game 1570 项、web 1324 项等全部通过。
- e2e：4496 端口确认空闲后运行 `tests/germany.spec.ts` 与 `tests/germany-game.spec.ts`（desktop），7 项通过。跑完端口无监听，已删除 `apps/e2e/test-results`。

### 3. 没做或没验证的

- 入籍一栏的 `citizenship.sustainableHouseholdSupport: true` 也是对生计的直接确认，属于入籍问卷自己的题，本次没有改。
- 没有在浏览器里做游戏的视觉验收，e2e 走通了游戏页面。

### 4. 发现与建议

- 游戏行为变化：配偶角色在满足时间条件前，定居一栏的引擎状态由 `FUTURE` 变为 `NOT_MET`。原因是 `DE-C03` 为待确认，时间条件又未满足，结果页显示同样的状态。进度条仍显示"时间条件最早 2027-03-01 满足"，按预计日期推进。满足时间条件后，"申请定居"会列出待外管局核对的生计与住房。如果希望游戏里生计在某个事件（如递交申请）后视为机关已确认，需要另定游戏规则。

## 审核修正（review126-3）

### 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| 1436 | `Fix: 德国游戏恢复旧存档时把生计迁为外管局尚未核定（review126-3 问题 1）` | main 上的德国游戏存档带着 `livelihoodConfirmed: true`。游戏引擎仍接受这个字段，分享编码却会过滤它，所以继续旧存档后，结局链接回读出的评估与游戏内不同。德国游戏包新增 `restoreTimeline`，用共用会话里已有的恢复钩子接入：把旧字段迁为与新开局相同的 `livelihoodAuthority: 'pending'`（外管局尚未核定，PD-341），当前存档原样返回。已在 main 生成的旧结局链接不动，照常可读。回归测试：游戏包 `a save from before the livelihood question changed is restored as not yet assessed (review126-3 #1)`；网页 `a bluecard／spouse save from before the livelihood question changed continues, settles and reopens the same assessment (review126-3 #1)`，覆盖"继续旧存档 → 递交申请 → 结果页回读"，回读没有更正提示，状态与日期一致。 |
| 1437 | `Fix: 德国游戏定居栏在未满足或待定时也显示时间条件日期（review126-3 问题 2）` | 德国游戏的进度栏状态文字在「未满足条件」「无法确定」旁加上「时间条件最早 X 满足」。时间条件的日期与栏下"还差"列出的待核对项（如家庭生计）分开呈现。`FUTURE` 与已作决定的结局文字不变。回归测试改为只断言定居栏自己的状态文字（模拟日 2026-12-01 的配偶：「未满足条件 · 时间条件最早 2027-03-01 满足」），并核对进度栏中出现这一文字。 |
| 1438 | `Docs: 任务 126 报告加审核修正（review126-3）` | 本节。 |

补充审核建议：配偶满足时间条件后，定居申请只剩 `DE-C03` 家庭生计待外管局核对；当地住房标准是蓝卡样例的待核对项，配偶样例没有。上一节第 4 段的"生计和住房"指蓝卡样例。

### 2. 怎么验证的

- 两项回归都先失败：旧存档恢复后 `livelihoodAuthority` 为 `undefined`；定居栏文字只有「未满足条件」。改后通过。
- `de-pack.test.ts` 27 项、`germany-game.test.tsx` 与 `germany.test.tsx` 共 58 项通过；`pnpm lint`、`pnpm typecheck` 退出码 0。
- e2e：4496 端口确认空闲后运行 `tests/germany-game.spec.ts`（desktop），5 项通过。跑完端口无监听，已删除 `apps/e2e/test-results`。

### 3. 没做或没验证的

- 未重跑完整验收。
- 没有在浏览器里截图核对进度栏的新文字长度；e2e 的手机宽度用例通过。

### 4. 发现与建议

- 无新增。
