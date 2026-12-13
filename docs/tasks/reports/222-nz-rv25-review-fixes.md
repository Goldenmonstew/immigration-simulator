# 任务 222 报告：任务 216 合并后复查的风险与建议修正（新西兰 RV2.5）

分支 `fable/222-nz-rv25-review-fixes`（从 main `fa331fae` 建）。输入为任务 216（PR #79）合并后由 agy Gemini 做的只读复查（结论"通过"，2 项风险、2 条建议）。按用户"能修的风险都修、建议成本低就做"的规则逐项处理。保持任务 216 的设计：投资与经营按递交日（合并申请按预测递交日）读 RV2.5（SRC-072 RV2.5 Note；SRC-071 s72(1)），PD-660／661 只在所主张的投资或经营承诺取决于它们时列出。其他路径与其他国家不变。

## 审核项与处理

| 审核项 | 处理 | 提交 | 回归测试 |
|---|---|---|---|
| 风险 1 A：合并申请预测递交日不早于 2027-05-30 时，FUTURE 结果残留独立评估伴侣当日的 PD-660／661 假设句 | 已修 | `34c5f019` | 引擎 `task 222: readings of a member assessed in their own right in a joint application` › `review A`（中英文）；网页 `new-zealand.test.tsx` › `task 222: a joint application states and lists the readings for an included partner’s claimed investment` |
| 风险 1 B：伴侣靠投资或经营、合并申请当日递交（满足或不满足）时漏列 PD-660／661 | 已修 | `34c5f019` | 引擎同一组 › `review B`（中英文）、`states each reading once when the principal and the partner both claim them` |
| 风险 1 附注：预测说明的暂停原因（`suspendedOnly`）只看主申请人 | 已修 | `d8fadbf8` | 引擎同一组 › `review note` 三项（中英文） |
| 风险 2：按公民伴侣或外派变更旅行条件、结论取决于永居承诺读法时，NZ-TRAVEL 未写出 PD-660／661 | 已修 | `3bf89b03` | 引擎 `task 222: a partner or secondment variation that rests on the permanent residence readings` 两项；网页 `new-zealand.test.tsx` › `task 222: a partner variation that needs the holder not to qualify for a permanent resident visa states and lists the readings` |
| 建议 1：政策页变更日志补 RV2.5 两个日期 | 已做 | `a9523ba6` | 网页 `new-zealand.test.tsx` › `task 222: the policy changelog lists the RV2.5 approval date limit and suspension with dates from the parameters`，以及 `the policy page lists every pathway and condition with New Zealand sources only`（日期列表） |
| 建议 2：状态机单测直接锁定 `otherCommitments` 提示插值 | 已做 | `8565e5b7` | 网页 `new-zealand-machine.test.ts` › `the commitment hint states the RV2.5 dates from the parameters` |

## 1. 做了什么（按 commit 列）

### `34c5f019` Fix：合并永居申请中独立评估的伴侣或子女主张投资或经营时按递交日列出 PD-660／661（PROGRESS 3190，风险 1 A、B）

- 依据：独立评估的同表伴侣或子女按 RV2.5 与主申请人同样评估（SRC-072 RV1.20；`includedPrv` 已对其单独跑 `prvPath`），所以其主张的投资、旧商业投资或经营同样按递交日读法（PD-660／661）。
- `jointPrvResult`（`packages/engine/src/new-zealand-resident.ts`）：
  - `readingsOn(on)` 汇总主申请人与每位含 NZ-P2-2 的成员在递交日 `on` 的读法（按 PD 去重，假设句只出现一次）；
  - 成员的 PD-660／661 列在其同表成员条件（NZ-P2-PARTNER、NZ-P2-PARTNER-n、NZ-P2-CHILD-n），与主申请人的列在 NZ-P2-2 相对应；
  - 当日结局（满足、不满足、待定）与预测结局都写出成员的假设句；当日 MET 一支原先只取 `principal.assumptions`，现补上成员的读法；
  - `filedOn` 改为按各人在预测递交日的读法求差：预测递交日不早于 2027-05-30 时，成员与主申请人的假设句和 PD 一起不列（只改含这两项 PD 的条件）。
- 政策页（`apps/web/lib/new-zealand-policy.ts`）加一项样例：在境三年的主申请人与一名独立获签、主张投资的伴侣当日合并递交。政策页的 NZ-P2-PARTNER 由 `PD-222` 变为 `PD-222、PD-660、PD-661`，其他条件与来源不变（见第 2 节对比）。
- `docs/pending-details.md` 的 PD-660、PD-661 说明补"独立评估的同表伴侣或子女主张时同样写明，列入其同表成员条件"；PD-661 另写明成员按其本人的居民签证获批日期。
- 测试：引擎 5 项（审核输入 A，及预测递交日在暂停日前时保留；输入 B 的满足、不满足与只主张旧商业投资时只列 PD-660；主申请人与伴侣都主张时各列一次；都不主张时不列），网页 1 项（政策页与问卷草稿）。

### `d8fadbf8` Fix：合并永居预测说明的暂停原因也看独立评估的伴侣或子女（PROGRESS 3191，风险 1 附注）

- NZ-P2-JOINT-DATE 写出暂停原因（RV2.5 Note）的判断原先只看主申请人；现在对每位按本人评估的申请人做同一判断：当日只靠投资、旧商业投资或经营满足承诺（去掉这些方式重评则不满足），预测日重评也不满足。符合的人在中英文说明里点名（"主申请人"、"同表伴侣"、"同表子女（随行人 n）"，多人用"、"／"and"连接，英文动词随人数），并加 RV2.5 Note 来源。只有主申请人符合时文字与原来逐字相同。
- 测试（中英文）：伴侣单独依赖时点名"同表伴侣"；主申请人与伴侣都依赖、由一名独立获签的子女决定预测日时点名两人；伴侣当日靠投资、到预测日已靠在境天数满足时回到通用文字。

### `3bf89b03` Fix：按公民伴侣或外派变更旅行条件时写明并列出永居承诺读法 PD-660／661（PROGRESS 3192，风险 2）

- 依据：SRC-230 RV3.20.5、RV3.20.10 只给"不符合永久居民签证条件"的人；`travelPath` 用 NZ-PRV 的评估（`permanent`）判断 `cannotGetPrv`，结论因此取决于 PD-660／661 读法。
- 条件与问卷显隐一致：`nzTravelUsesPrvCommitments`（变更、伴侣或外派依据、非随同者、角色已知）且永居评估含 NZ-P2-2 时，NZ-TRAVEL 的结果假设写明与 NZ-PRV 相同的读法句，PD-660／661 列入 NZ-P1-3（特别期限条款所在的条件）与路径待定细节。首次入境、失效后再次申请与其他依据的变更不列。
- 政策页加一项样例（同一在境三年的居民主张投资、按公民伴侣申请变更），NZ-P1-3 由 `PD-221` 变为 `PD-221、PD-660、PD-661`，其他不变。PD-660、PD-661 说明同步。
- 测试：引擎 3 项（伴侣与外派依据在 2027-05-29 为 NOT_MET 并写明、列出读法，句子与 NZ-PRV 相同；同一答案在 2027-05-30 为 MET 且不列；旧商业投资只列 PD-660；不主张或一般变更不列），网页 1 项（只选旅行目标的问卷草稿保留承诺答案，结果列出读法；政策页 NZ-P1-3）。

### `a9523ba6` Feat：新西兰政策页变更日志补 RV2.5 的获批日界限与暂停日（PROGRESS 3193，建议 1）

- `newZealandPolicy.changelog` 按已有写法补两项：`commitmentApprovedBefore`（该日生效的 RV2.5：新投资方式与经营须在该日前获批居民签证，旧 Business Investor 不受限，按问卷获批日期判断，PD-661）与 `commitmentSuspendedFrom`（该日起递交的申请不能再用投资或经营，此前递交的按递交时条文，PD-660）。日期与来源取参数，中英文文案（`apps/web/i18n/countries/new-zealand.ts`）只写"该日"，不写日期。
- 测试：日期、来源、文案关键句、文案不含日期、中英文政策页渲染。

### `8565e5b7` Test：问卷状态机单测锁定承诺方式提示的日期插值（PROGRESS 3194，建议 2）

- `apps/web/test/new-zealand-machine.test.ts` 断言主申请人 `nz-resident-prv-otherCommitments` 与同表成员本人申请 `nz-common-dependants-0-prvApplication-prv-otherCommitments` 的中英文提示，等于文案按参数替换 `{approvedBefore}`、`{suspendedFrom}` 后的结果，且不含 `{`。

### 本报告（PROGRESS 3195）

随最后一个 commit 提交。同一 commit 把 `3bf89b03` 的测试注释与 PROGRESS 3192 中 RV3.20 的来源编号由 SRC-677 改为引擎 NZ-P1-3 所引的 SRC-230（两者快照都是 30498 页，RV3.20.5 原文一致；SRC-677 登记的是 RV3.20.1），只改注释与记录。

## 2. 怎么验证的

- 先复现（临时测试，已删除）：
  - 风险 1 A：审核输入原样复现，合并 NZ-PRV 为 FUTURE（2027-11-01），假设里有伴侣当日的 PD-660、PD-661 两句，路径待定细节却没有这两项。
  - 风险 1 B：审核输入 B 原样运行得到 NOT_MET 而不是 MET：伴侣没填旅行条件末日，按 2 年（R5.66.5(a)）计到 2025-12-31，这天伴侣在 2025-12-01 至 2026-10-01 的行程中，居民签证 2026-01-01 失效（RV1.5）。按任务 216 用例的写法给伴侣补 `travelConditionsEnd: '2030-01-01'` 后得到 MET（伴侣只靠投资满足）。MET 与伴侣原签证条件被违反（NOT_MET）两种结局都不列伴侣的读法，问题成立。
  - 风险 1 附注：主申请人不主张、2025-11-01 获批，伴侣只靠投资满足（同样补旅行条件末日），预测日 2027-11-01 的说明为通用文字，问题成立。
  - 风险 2：审核输入原样运行，NZ-TRAVEL 为 UNKNOWN 而不是 NOT_MET：答"不在境内"却没有未返程的行程，在境天数无法计算；另外没写 `australianPrvBasis: 'other'` 时结果页的 NZ-PRV 走澳大利亚依据（旅行路径用一般评估，不受影响）。补上 2026-02-01 至 2026-12-14 的行程与 2027-05-10 起未返程的行程后，NZ-P1-2、NZ-P1-3、NZ-TRAVEL 均为 NOT_MET；两种情形 NZ-TRAVEL 都不带 PD-660／661。同一答案改到 2027-05-30，NZ-TRAVEL 变为 MET，说明结论确实取决于这两项读法。
  - 建议 1：现有测试断言变更日志只有 2026-11-12、2026-08-28、2026-08-24 三项。
  - 建议 2：临时列出状态机两个 `otherCommitments` 问题的提示，插值本身已正确（中英文都填入两个日期），缺的是状态机层面的断言。
- 每项修正的新用例在修正前的源文件上运行均失败（临时换回上一 commit 的文件，运行后恢复）：引擎风险 1 A／B 5 项、附注 4 项（"回到通用文字"一项为守护用例，前后都通过）、风险 2 共 3 项；网页风险 1、风险 2、建议 1 各项；建议 2 的用例在去掉 `withDates` 时失败。
- 政策页对比：临时把 `newZealandPolicy` 的条件、变更日志与来源导出到 `<scratchpad>` 比较。引擎改动本身不改变政策页；两项新样例只让 NZ-P2-PARTNER 与 NZ-P1-3 各多出 PD-660、PD-661，所有条件的来源不变。
- 命令（均在本工作目录）：
  - `packages/engine`：`npx vitest run test/new-zealand-resident.test.ts test/new-zealand-full.test.ts test/new-zealand.test.ts test/new-zealand-family.test.ts test/new-zealand-skilled.test.ts`：5 个文件 406 项通过（三个引擎 commit 后分别为 397、403、406 项）。
  - `apps/web`：`npx vitest run test/new-zealand.test.tsx` 63 项通过；`npx vitest run test/new-zealand-machine.test.ts` 22 项通过。
  - 只读核对基线（未更新快照）：`npx vitest run test/new-zealand-questionnaire.test.tsx --maxWorkers=1` 111 项通过；`npx vitest run test/new-zealand-compat.test.ts --maxWorkers=1` 26 项通过；`npx vitest run test/source-page-links.test.ts -t nz --maxWorkers=1` 4 项通过（其余 83 项跳过）；快照文件未变。
  - `pnpm --filter @uk-immigration/engine typecheck`、`pnpm --filter web typecheck`：退出码 0。
  - 改动文件的 `npx eslint`：退出码 0；`npx prettier --check`：通过。
- 预计基线变化：无。现有新西兰 fixtures（`new-zealand-legacy-inputs.json`、`source-links-task169-inputs.json`）与游戏新西兰角色包的 `otherCommitments` 都是 `[]`，不触及本次改动的分支；政策页新样例不增加来源引用，变更日志的来源取自已登记的参数来源。

## 3. 没做或没验证的

- 按 brief 没跑全量测试、`pnpm baselines:update`、构建与 e2e，交统筹。游戏内容包基线与引擎双语基线没跑（新西兰角色包不主张承诺方式，双语基线不含新西兰）。
- 没在浏览器里做视觉验收：政策页变更日志多两项，结果页多出假设句与待定细节，都是文字；交统筹。
- 没有 push。
- 同表有两名伴侣且都只靠这些方式时，预测说明都称"同表伴侣"，没有再区分；情形极少。

## 4. 发现与建议（范围外，没有实现）

1. 政策页 NZ-P2-2 的待定细节没有 PD-222：引擎在不走澳大利亚依据、承诺待定时给 NZ-P2-2 列 PD-222（`prvPath`），政策页样例都没走到这一分支（review216-3 的测试锁定为 PD-546、PD-660、PD-661）。可补一项样例。（已在下文审核修正 Codex review222-1 中补上。）
2. 旅行路径判断"是否符合永居条件"用的是一般评估（`residentPathways` 传入的 `permanent`），结果页的 NZ-PRV 对凭澳大利亚身份到埠获签（或依据未答）的主申请人用澳大利亚依据评估。这类人按 RV3.20.5／RV3.20.10 申请变更时，两处判断可能不同；未核实是否有意。（Codex review222-1 风险 3 已复现，提案见下文审核修正一节第 4 节。）
3. 审核给的风险 1 B 与风险 2 复现输入缺字段，原样运行得不到审核所说的状态（见第 2 节），问题本身成立。建议审核附复现输入时一并附上实际运行结果。

## 审核修正（Codex review222-1）

统筹把 origin/main 合入本分支（`aa6222ea`）后，Codex gpt-6.2-sol 只读审核结论"通过"，列 3 项风险、1 条建议。按"能修的风险都修"处理风险 1、2 与建议；风险 3 按统筹要求只调查并写提案（拟任务 224）。

| 审核项 | 处理 | 提交 | 回归测试 |
|---|---|---|---|
| 风险 1：旅行路径在结论与读法无关时仍列 PD-660／661 | 已修 | `b874e4a3` | 引擎 `task 222: a partner or secondment variation that rests on the permanent residence readings` › `lists neither when the result is the same without the claimed investment`（审核的三个反例）、`keeps only PD-660 when the former Business Investor route shows commitment without the newer investment route` |
| 风险 2：政策页 NZ-P2-2 缺 PD-222 | 已修 | `ffd5f97e` | 网页 `new-zealand.test.tsx` › `task 222: the policy page lists PD-222 for NZ-P2-2`；任务 216 与本任务合并用例中 NZ-P2-2 的条件列表同步 |
| 风险 3：澳大利亚到埠签证口径与一般评估在旅行路径给出相反的永居判断；只选旅行目标时问卷不采集到埠核实字段 | 按要求未实现，已复现并写提案 | 本报告（PROGRESS 3199） | 提案见本节第 4 节 |
| 建议：独立评估子女本人主张经营的回归用例 | 已做 | `40bd3ff3` | 引擎 `task 222: readings of a member assessed in their own right in a joint application` › `lists a child’s business readings when filed today and drops them together when filed on 2027-05-30`（中英文） |

### 1. 做了什么（按 commit 列）

#### `b874e4a3` Fix：旅行条件变更只在结论取决于投资或经营读法时列 PD-660／661（PROGRESS 3196，风险 1）

- `travelPath`（`packages/engine/src/new-zealand-resident.ts`）原先只要用到永居评估（`nzTravelUsesPrvCommitments`）且主张了这些方式就列两项读法。现在逐项判断：把该读法涉及的方式不计（PD-660：投资、旧商业投资与经营；PD-661：新投资方式与经营）重评永居（`prvPath`，同一试点预测由 `residentPathways` 传入），较长期限的结论（NZ-P1-3 所用的 `long`）不同才保留该项。
  - 只比"不计"这一边就够：获批日界限的另一种读法（把 2026-11-30 及以后获批的签证算作及时）不会改变结论，因为这样的签证在暂停日前持有不满 24 个月（RV2.5(a)），一般评估的 NZ-P2-1 本来不满足。
  - RV3.20.5、RV3.20.10 的其他要求（书面支持、雇主证明与外派年限）提成 `special`，`extended` 的结果不变。
- 测试：审核的三个反例（公民伴侣书面支持为否、外派雇主书面证明为否、只有 2027-05-10 起未返程的行程而在境天数已满足），主张与不主张投资时状态相同、两项都不列；同时主张旧商业投资与新投资方式、旧商业投资已足以满足时只列 PD-660。原有的列出用例不变。
- 政策页：原旅行样例是一直在境的居民，结论不取决于投资，改动后 NZ-P1-3 不再走到这两项。改为两年大多在境外、书面支持齐全、靠投资才符合永居的居民（`apps/web/lib/new-zealand-policy.ts`），政策页所有条件的待定细节与来源与改动前（`aa6222ea`）完全一致。
- `docs/pending-details.md` 的 PD-660、PD-661 说明改为"结论取决于这一读法时"才在 NZ-TRAVEL 写明并列入 NZ-P1-3。
- PROGRESS 记录随提交修正位置：合并后任务 222 一节排在任务 219 一节之前，3196 起的行放在任务 222 的表里，两节之间补空行。

#### `ffd5f97e` Fix：新西兰政策页 NZ-P2-2 列出引擎会给的 PD-222（PROGRESS 3197，风险 2）

- 按审核的做法加一项政策页样例：不走澳大利亚依据（`australianPrvBasis: 'other'`）、两年大多在境外、主张投资但未填金额的居民，NZ-P2-2 为待定（PD-222）。政策页只有 NZ-P2-2 由 `PD-546、PD-660、PD-661` 变为再加 `PD-222`，来源不变。
- 测试：中英文政策页 NZ-P2-2 一项列出这四个 PD；任务 216 与本任务合并用例里 NZ-P2-2 的精确列表同步更新。

#### `40bd3ff3` Test：独立获签子女主张经营时合并申请按递交日列出或去掉 PD-660／661（PROGRESS 3198，建议）

- 2024-01-01 独立获签、一直在境、主张经营的成年子女（NZ-P2-CHILD-1）：主申请人当日满足、合并当日递交时，子女条件、路径待定细节与假设句都列 PD-660、PD-661，NZ-P2-2 不列；主申请人 2025-05-30 获批、24 个月恰在 2027-05-30 满时，合并为 FUTURE（2027-05-30），子女条件、路径与假设句一起不列。中英文。

#### 本节（PROGRESS 3199）

随报告 commit 提交，含下文风险 3 的提案。

### 2. 怎么验证的

- 先复现（临时测试，已删除）：
  - 风险 1：审核的三个反例，主张投资时 NZ-P1-3 都带 PD-660、PD-661、假设两句，不主张时状态相同；另发现同时主张旧商业投资与新投资方式时也列 PD-661。修正后这四种情形分别不列、只列 PD-660，原有的列出情形（2027-05-29 只靠投资）不变。
  - 风险 2：按审核的做法构造的输入，引擎给 NZ-P2-2 待定（PD-222）；改动前政策页的条件列表只有 PD-546、PD-660、PD-661。
  - 风险 3：见第 4 节。
- 修正前失败：风险 1 的两项新用例在 `aa6222ea` 的源文件上失败；风险 2 的三项网页用例在去掉新样例时失败；建议的用例本来就应通过（审核已用内存探针验证），把 `filedOn` 改回只处理 NZ-P2-2 时失败。
- 政策页对比：临时测试把 `newZealandPolicy` 的条件、变更日志与来源导出到 `<scratchpad>`，与 `aa6222ea` 比较，结论如第 1 节。
- 命令（均在本工作目录）：
  - `packages/engine`：`npx vitest run test/new-zealand-resident.test.ts test/new-zealand-full.test.ts test/new-zealand.test.ts test/new-zealand-family.test.ts test/new-zealand-skilled.test.ts`：411 项通过（`b874e4a3` 后 409 项）。
  - `apps/web`：`npx vitest run test/new-zealand.test.tsx` 64 项通过。
  - 只读核对（未更新快照，`--maxWorkers=1`）：`new-zealand-compat.test.ts` 26 项、`source-page-links.test.ts -t nz` 4 项（其余 83 项跳过）、`new-zealand-questionnaire.test.tsx` 与 `new-zealand-machine.test.ts` 共 133 项，全部通过，快照文件未变。
  - `pnpm --filter @uk-immigration/engine typecheck`、`pnpm --filter web typecheck`：退出码 0；改动文件的 `npx eslint` 退出码 0，`npx prettier --check` 通过。
- 预计基线变化：无。现有新西兰 fixtures 与游戏角色包都不主张投资或经营，不会走到改动的判断；政策页样例的来源都已登记在参数或其他样例里。

### 3. 没做或没验证的

- 风险 3 按要求没有实现，只写提案（第 4 节）。
- 没跑全量测试、`pnpm baselines:update`、构建、e2e 与浏览器视觉验收，交统筹；没有 push。

### 4. 发现与建议（范围外，没有实现）

#### 提案（拟任务 224）：旅行条件变更与 NZ-PRV 统一澳大利亚到埠签证口径

**复现**（临时测试，已删除）：模拟日 2027-05-29，一般"居民签证"栏 2020-01-01，`australianPrvBasis: 'on-arrival'`，最近一张到埠签证 2026-10-01（当天在境），核实至 2027-05-29；行程使两段在境都不足 41 天，2027-05-10 起在境外；投资达标，按公民伴侣依据申请变更，书面支持齐全，旅行条件到 2027-06-01。
- 结果页 NZ-PRV：NZ-P2-1 不满足（同一张到埠签证未满 24 个月，SRC-676 RV2.5(a)），永居不满足。
- NZ-TRAVEL：用一般评估，按 2020-01-01 持签加投资认定符合永居，RV3.20.5 不适用，NZ-P1-3、NZ-P1-2、NZ-TRAVEL 都不满足。
- 两处对"是否符合永居"给出相反判断。按到埠口径，申请人不符合永居，RV3.20.5 应适用；按现有判断推算，NZ-P1-3、NZ-P1-2 会满足（未改代码验证）。`australianPrvBasis: 'other'` 时两处都按一般评估，结论一致。

**原因**：
- 引擎：`residentPathways` 把不带澳大利亚依据的 `permanent` 传给 `travelPath`；合并永居用的是带依据的 `principal`（`australian === undefined ? permanent : prvPath(..., australian)`）。本任务 `b874e4a3` 的逐项重评也沿用 `permanent` 的口径。
- 问卷：到埠依据与日期（`australianPrvFields`：`australianPrvBasis`、`australianPrvGrantedOn`、`australianPrvVerifiedOn`、`australianPrvLapsedOn`、`firstAustralianPrvVisaOn`）一节只在选了永居目标时显示（`apps/web/lib/new-zealand-draft.ts` 第 `prv` 步，`goals: ['prv']`）。只选旅行目标时这些答项不进引擎，即使引擎统一了口径也拿不到依据。

**要统一的**：
1. `travelPath` 判断 RV3.20.5、RV3.20.10 的"不符合永居条件"改用与 NZ-PRV 相同的评估：`residentPathways` 传入 `principal`；逐项重评（`readings.filter`）同样带上 `australian`，`prvPath` 调用要与 `principal` 一致（澳大利亚依据下不带试点预测）。
2. 问卷 `prv` 步的 `australianPrvFields` 一节改为"选了永居目标，或旅行变更用到永居评估时"显示：`goals: ['travel', 'prv']`，`when` 仿 `prvCommitmentFields` 一节，即 `nzAustralianPrvApplies(...) && (goals.includes('prv') || nzTravelUsesPrvCommitments(...))`。
3. 依据未答时的处理要先定：统一后 `australianPrvEvidence` 返回 `null`，NZ-P2-1 待定（PD-545），伴侣或外派变更随之待定。既有只选旅行目标、按伴侣或外派依据变更的草稿与分享链接没有这一答项，结论可能由满足或不满足变为待定。须在 compat 基线中逐项核对，或决定依据未答时旅行路径仍用一般评估。
4. 顺带核对 RV3.20.1（`variationBasis: 'australian'`）：`elapsed` 现按一般栏 `residentVisa.granted` 计。SRC-677 原文是"自当前居民签证获批日起 24 个月"，到埠获发者的当前签证是最近一张到埠签证（`australianPrvGrantedOn`）。是否应按后者计，需对照原文与 PD-545／PD-547 的读法决定。

**测试**：
- 引擎：上述复现情形统一后 NZ-PRV 与 NZ-TRAVEL 判断一致（到埠依据：NZ-P1-3、NZ-P1-2 满足；`other`：维持现结果；依据未答：两处都待定或按第 3 条的决定）；PD-660／661 的逐项保留在到埠口径下仍按结论是否改变判断；RV3.20.1 若改口径，补正反例。
- 网页：只选旅行目标、伴侣或外派变更时，状态机与 SSR 显示到埠依据与日期（中英文），答项经本机草稿、`#s`、`#draft` 回读一致；`new-zealand-compat` 与来源链接基线按国家核对差异。
- 政策页：样例若带来新的条件或 PD 组合，按条件列表核对。

## 审核修正（Codex review222-2）

统筹把 origin/main 合入本分支（`460f0053`），基线无变化、完整门禁通过。Codex 第 2 轮复审结论"需要修改"：1 项问题、1 条建议；另有 1 项风险，确认澳大利亚到埠签证口径的差异仍可复现、拟任务 224 的提案合理（本轮不改）。

| 审核项 | 处理 | 提交 | 回归测试 |
|---|---|---|---|
| 问题：只比较 NZ-P1-3 的状态，期限在 12 个月与 24 个月之间随投资读法改变（两者都满足）时漏列 PD-660／661 | 已修 | `3d3d38e8` | 引擎 `task 222: a partner or secondment variation that rests on the permanent residence readings` › `lists the readings exactly when the status or the months turn on the claimed investment`（中英文）中的 `partner 12 or 24`、`secondment 12 or 24` |
| 建议：回归用例同时断言状态、期限与待定细节，保留三个反例并补 12 或 24 个月的情形 | 已做 | `3d3d38e8` | 同一用例：只靠投资（伴侣、外派）、公民伴侣书面支持为否、雇主书面证明为否、在境天数已满足，以及 12 或 24 个月（伴侣、外派），逐项断言主张与不主张投资时的 NZ-TRAVEL 状态、NZ-P1-3 状态、月数与待定细节 |
| 风险：澳大利亚到埠签证口径（拟任务 224） | 未改，提案维持 | — | — |

### 1. 做了什么（按 commit 列）

#### `3d3d38e8` Fix：旅行条件变更的读法也看所给月数（12 或 24 个月）是否改变（PROGRESS 3700，问题、建议）

- `travelPath` 把"较长期限"的判断与其月数放在一起（`longer`）：月数沿用 NZ-P1-3 说明的口径，特别条款适用时 24 个月，否则在境或税务条件满足时 12 个月（SRC-230 RV3.5、RV3.20）。不计某项读法涉及的方式重评永居后，状态或月数任一不同就保留该项读法（假设句、NZ-P1-3 与路径的待定细节）。
- 审核的复现：模拟日 2027-05-29，2020-01-01 获批，旅行条件到 2027-06-01，2025-06-01 至 2026-04-01 在境外、2027-05-10 起再次离境（两段在境 347 天与 62 天），伴侣或外派依据其他要求满足，主张新投资方式。计入投资时永居满足、特别条款不适用，给 12 个月；不计时给 24 个月；两者 NZ-P1-3 与 NZ-TRAVEL 都满足。修正后主张投资的结果列出两项读法。
- 回归用例改为一张中英文表，逐项断言主张与不主张投资时的结果：
  - 只靠投资（伴侣、外派）：主张时不满足并列两项，不主张时满足 24 个月；
  - 公民伴侣书面支持为否、雇主书面证明为否：两边都不满足，不列；
  - 2027-05-10 前一直在境：两边都满足 12 个月，不列；
  - 12 或 24 个月（伴侣、外派）：主张时 12 个月并列两项，不主张时 24 个月。
  月数取自 NZ-P1-3 的中英文说明。原"结果相同时不列"一项并入此表。
- `docs/pending-details.md` 的 PD-660、PD-661 说明改为"结论或月数取决于这一读法时"。

#### 本节（PROGRESS 3701）

随报告 commit 提交。

### 2. 怎么验证的

- 先复现（临时测试，已删除）：伴侣与外派两种依据都得到审核所说的结果，即主张投资时 12 个月、不主张时 24 个月，两者都满足，且主张时不列读法。修正后主张时列出 PD-660、PD-661 与两句假设，不主张时不变。
- 修正前失败：新表格用例在 `460f0053` 的源文件上于 `partner 12 or 24` 失败（中英文），修正后通过。
- 政策页：临时测试导出 `newZealandPolicy` 的条件、变更日志与来源，与 `460f0053` 逐字节相同。
- 命令（均在本工作目录）：
  - `packages/engine`：`npx vitest run test/new-zealand-resident.test.ts test/new-zealand-full.test.ts test/new-zealand.test.ts test/new-zealand-family.test.ts test/new-zealand-skilled.test.ts`：412 项通过。
  - `apps/web`：`npx vitest run test/new-zealand.test.tsx` 64 项通过（网页旅行用例走同一判断）。
  - 只读核对（未更新快照，`--maxWorkers=1`）：`new-zealand-compat.test.ts` 26 项、`source-page-links.test.ts -t nz` 4 项（其余 83 项跳过），通过，快照文件未变。
  - `pnpm --filter @uk-immigration/engine typecheck` 退出码 0；改动文件的 `npx eslint` 退出码 0，`npx prettier --check` 通过。本轮未改网页代码。
- 预计基线变化：无。只有主张投资、旧商业投资或经营且按伴侣或外派依据申请变更时才会走到改动的判断，现有 fixtures 与游戏角色包都不主张这些方式；政策页输出不变。

### 3. 没做或没验证的

- 没跑全量测试、`pnpm baselines:update`、构建、e2e 与浏览器视觉验收，交统筹；没有 push。
- 澳大利亚到埠签证口径仍按拟任务 224 的提案处理，本轮未改。

### 4. 发现与建议（范围外，没有实现）

- 无新增。

## 审核修正（Codex review222-3）

Codex 第 3 轮复审结论"通过"，无问题项；列 2 项风险、1 条建议。风险 1 可修，按建议补回归；风险 2 为澳大利亚到埠签证口径，复审认为拟任务 224 的提案合理，本轮不改。

| 审核项 | 处理 | 提交 | 回归测试 |
|---|---|---|---|
| 风险 1：境外时旅行条件已到期、签证不再有效，NZ-P1-2 与 NZ-TRAVEL 主张与否都不满足，NZ-P1-3 仍给 12 或 24 个月，投资一侧仍列 PD-660／661 | 已修 | `57953a2a` | 引擎 `task 222: a partner or secondment variation that rests on the permanent residence readings` › `lists neither reading once the visa has expired abroad`（中英文） |
| 风险 2：澳大利亚到埠签证口径（拟任务 224） | 未改，提案维持 | — | — |
| 建议：补已失效境外签证的回归，断言旅行路径不满足、条件、路径与假设都不列 | 已做 | `57953a2a` | 同上 |

### 1. 做了什么（按 commit 列）

#### `57953a2a` Fix：居民签证已失效不能变更旅行条件时不列 PD-660／661（PROGRESS 3702，风险 1、建议）

- 依据：SRC-230 RV3.1 规定旅行条件只能在居民签证有效时变更；在境外者须当前旅行条件尚未到期。签证不再有效时，12 个月与 24 个月都不能获批，结果不取决于投资或经营的读法。
- `travelPath` 在签证已不再有效（NZ-P1-2 所用的 `valid` 为否）时不保留任何读法；其余情形仍按第 2 轮的口径，比较较长期限的结论与月数。
- 回归（中英文）：审核的复现，即第 2 轮 12 或 24 个月的情形把旅行条件到期日改为 2027-05-22，模拟日 2027-05-29，2027-05-10 起在境外，前居民记录无异常；伴侣与外派依据各一。
  - NZ-P1-3 仍随投资给 12 或 24 个月；
  - 主张与否，NZ-TRAVEL 与 NZ-P1-2 都不满足；
  - 所有条件、路径待定细节与假设都不列 PD-660／661。
- `docs/pending-details.md` 的 PD-660、PD-661 说明补"居民签证仍有效可以变更（RV3.1）"。

#### 本节（PROGRESS 3703）

随报告 commit 提交。

### 2. 怎么验证的

- 先复现（临时测试，已删除）：伴侣与外派依据都得到审核所说的结果。修正后两边都不列，NZ-P1-3 的月数与各项状态不变。
- 修正前失败：新用例在 `5e40aaaa` 的源文件上失败（中英文，主张投资一侧列出两项），修正后通过。
- 政策页：临时测试导出 `newZealandPolicy` 的条件、变更日志与来源，与 `5e40aaaa` 逐字节相同。
- 命令（均在本工作目录）：
  - `packages/engine`：`npx vitest run test/new-zealand-resident.test.ts test/new-zealand-full.test.ts test/new-zealand.test.ts test/new-zealand-family.test.ts test/new-zealand-skilled.test.ts`：414 项通过。
  - `apps/web`：`npx vitest run test/new-zealand.test.tsx` 64 项通过。
  - 只读核对（未更新快照，`--maxWorkers=1`）：`new-zealand-compat.test.ts` 26 项、`source-page-links.test.ts -t nz` 4 项（其余 83 项跳过），通过，快照文件未变。
  - `pnpm --filter @uk-immigration/engine typecheck` 退出码 0；改动文件的 `npx eslint` 退出码 0，`npx prettier --check` 通过。本轮未改网页代码。
- 预计基线变化：无。只有主张投资、旧商业投资或经营，又按伴侣或外派依据申请变更的情形会走到改动的判断，现有 fixtures 与游戏角色包都不主张这些方式；政策页输出不变。

### 3. 没做或没验证的

- 没跑全量测试、`pnpm baselines:update`、构建、e2e 与浏览器视觉验收，交统筹；没有 push。
- 澳大利亚到埠签证口径仍按拟任务 224 的提案处理，本轮未改。

### 4. 发现与建议（范围外，没有实现）

- NZ-P1-3 是提示项，签证已失效时仍按在境天数与特别条款给出 12 或 24 个月的说明。可考虑在 NZ-P1-2 不满足时让 NZ-P1-3 的说明提示须按 RV4 重新申请，本轮未改。
