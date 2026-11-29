# 任务 127：加拿大完整版页面——Codex 补做复查的修正（recheck-84）

实现者：Claude Opus 5.5（子 agent）。来源：Codex gpt-6.2-sol 对 PR #84（任务 95）的补做复查。

## 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| 1440 | `Fix: 公民考试未参加时不再挡住入籍预计签署日（recheck-84）` | 问题 1。`residence.ts`：考试结果为「尚未参加」或「待重考」、且考试项尚无定论时，CA-R11 标为递交后的步骤（`advisory`，结果页归「办理提示」），不再使路径变为 `UNKNOWN`，也不再去掉预计签署日。说明补充「考试不是递交条件：IRCC 收到申请后发出考试邀请，递交后等待邀请」，新增来源定位 SRC-262（a：Who can apply → Pass the citizenship test，"invite you to the test after you submit your application"；b：CIT 0002，"scheduled … after we receive your application"），原 SRC-074 s.5(1)(e)、SRC-263 保留。考试是否适用仍按签署日年龄判断。终考未过仍为 `NOT_MET`，未答仍为 `UNKNOWN`。复查的复现（模拟日 2026-11-23、1980 年出生、2024-01-01 成为 PR、无出境、考试尚未参加）现为 `FUTURE / 2026-12-31`，结果页和分享回读一致。回归测试：引擎 `a test %s after filing leaves the projected signing date`（not-taken、retry）。原测试里「尚未参加 → UNKNOWN」的断言改为 `MET`。网页：`a citizenship test not yet taken keeps the projected signing date in %s`。 |
| 1441 | `Fix: 无子女的配偶担保不再卡在子女申报项（recheck-84）` | 问题 2。`family.ts`：配偶或伴侣担保中，联邦成员里没有随行的子女或孙辈时，CA-R74 不再要求「以往已申报并审查，或例外已确认」。依据：IRPR s.117(9)(d)（SRC-261b）排除的是担保人取得 PR 时未申报的家庭成员；SRC-274b/c。直接担保子女，或有随行子女时，规则不变；成员表未答时仍为 `UNKNOWN`。说明中英文同步改写。回归测试：引擎 `R74 prior declaration, left unanswered, with %s`（无子女、子女不随行、有随行子女、直接担保子女），网页 `a partner sponsorship with no children leaves the child declaration empty`（含分享回读）。 |
| 1442 | `Fix: 返加授权题可记录「依法无需」（recheck-84）` | 问题 3。引擎 `returnAuthorizedIfRequired` 类型改为 `boolean \| 'not-required'`，`'not-required'` 时 CA-R12 这一项通过，说明里注明「已确认无需返加授权」。问卷的是非题增加可选的 `notRequired` 第三项（只用于这一题），选项文案为「依法无需返加授权」/「Not required by law」；题面改为「依法需要时已取得（选“否”表示需要但未取得）」。旧草稿和旧分享里的 `true`/`false` 原样保留，含义不变；只有 `'not-required'` 这一个新值，其他异常值会让整份草稿被拒绝。字段名没有改，游戏分支里的 `returnAuthorizedIfRequired: true` 仍然能编译。依据：Citizenship Act s.22(1)(e)（SRC-260）。回归测试：引擎 `adult grant checks …` 内的 ARC 四种取值，网页 `the return authorization question can record that none is required in %s`（表单选项、本机草稿与分享回读、拒绝异常值）。 |
| 1443 | `Fix: 隐藏税年的报税答案不再进入请求与分享（recheck-84）` | 风险 2。`canada-draft.ts` 的 `activeCanadaAnswers` 按 `taxYearRange`（签署日对应的税年范围）过滤 `residence.taxYears`。引擎请求和分享串都只带显示出来的税年；本机草稿仍保留原答案，改回原签署日时可以再看到。回归测试：`tax years hidden by a new signing date stay out of the request and share links`。 |
| 1444 | `Fix: 异常同分时间戳不再判为达标（recheck-84）` | 风险 3。`express.ts` 新增 `utcTime`：只接受 `YYYY-MM-DDTHH:MM:SS[.fff]Z` 格式，并回读日期部分，排除 2 月 30 日这类日期；比较按时间值进行，不再按字符串。任一时间戳不合法时 CA-R30 为 `UNKNOWN`。回归测试：引擎 `R30 contemporaneous official score …` 增加的 6 组输入，网页 `malformed tie-break timestamps leave the round ranking unknown`（含分享回读）。 |
| 1445 | `Fix: 入籍费条件在政策页接上 PD-258（recheck-84）` | 建议 2。CA-R17 在费表未覆盖的日期或年龄未知、且结论待定时带 `pendingDetails: ['PD-258']`，政策页的规则目录随之列出。用户已确认缴费、该项判为满足时，说明文字仍提及 PD-258，但结构化的 `pendingDetails` 为空（各 condition 只在 UNKNOWN 时带待定编号）。回归测试：`the citizenship fee condition lists PD-258 on the policy page`。 |
| 1446 | `Docs: 任务 127 报告（recheck-84）` | 本报告。 |

## 2. 怎么验证的

- 每项先写回归测试并确认失败，再改代码。引擎的 6 项与网页的 ARC、税年两项在改前直接失败。网页上考试、无子女、同分时间戳、PD-258 四项依赖引擎：把三个引擎文件临时换回 main 的版本后，这四项失败；换回新代码后通过。
- 每个 commit 提交前，单独跑引擎 `test/canada*` 与网页 `test/canada.test.tsx`，都通过。最终状态：引擎加拿大测试 264 项，网页加拿大测试 47 项。
- 完整验收（`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build`）跑了一次。lint、typecheck 通过；error-report 3 项、policy-data 23 项、engine 6137 项（1 项跳过）通过。game 的 `balance.test.ts` 中有 1 项（`13.2 Graduate seeded strategies > graduate: 20 seeds, active`，英国游戏）在本机高负载下超时（135 s）。按 brief，单独重跑该文件，13 项全部通过；本任务没有改 game 包。之后补跑余下的包：web 54 个文件 1163 项通过，`pnpm build` 退出码 0。
- e2e：确认 4497 端口空闲后，`E2E_PORT=4497 npx playwright test tests/canada.spec.ts --project=desktop --reporter=line`，2 项通过。跑完已删除 `apps/e2e/test-results`，端口已无监听。
- 提交钩子（隐私检查）每次都通过，没有使用 `--no-verify`。

## 3. 没做或没验证的

- 风险 1（异常的本机草稿和已保存场景进入引擎后抛错）涉及共用文件（`storage.ts`、`page-result.ts`），按 brief 不在本任务范围，留给共用任务处理。
- 没有在浏览器里截图检查 ARC 题新增的第三个选项和结果页里 CA-R11 的「办理提示」行，由 Fable 做视觉验收。
- 没有新增来源快照：考试邀请的原文已经在登记的 SRC-262a/b 快照里。没有新增 PD。
- 同分时间戳格式不合法时，问卷本身不报错，结论只显示 `UNKNOWN`（见第 4 节）。

## 4. 发现与建议（范围外，未实现）

- **IRPR s.117(9)(d) 同样适用于被担保的配偶或伴侣**：担保人当年申请 PR 时没有申报、也没有接受审查的配偶，同样不能被担保。引擎目前只核对子女，没有区分担保人是出生即为公民，还是后来取得 PR 或入籍的。如需覆盖，建议另开规则任务（SRC-261b，SRC-274b）。
- **同分时间戳的表单校验**：可以在问卷中对 `profileTimestamp`、`tieBreakTimestamp` 做格式校验并给出提示。现在格式不对时只得到 `UNKNOWN`（review127-1 后题面已写明接受的写法）。
- **对加拿大游戏分支（任务 105）的影响，下列 condition 的输出变了**：
  - CA-R11：考试为 `not-taken` 或 `retry` 时变为 `advisory`（状态仍为 `UNKNOWN`），路径状态因此可能从 `UNKNOWN` 变为 `MET` 或 `FUTURE`。游戏分支的 `packages/game/test/ca-pack.test.ts` 有断言 `unmet(passed, 'CA-CITIZENSHIP')` 等于 `['CA-R11']`，而 `unmet` 会过滤掉 advisory 项，合并后这条断言预计变为 `[]`，需要核对。`apps/web/test/canada-game.test.tsx` 里涉及 `not-taken` 的场景也要复核。
  - CA-R74：伴侣担保、成员表中没有随行子女时，从 `UNKNOWN` 变为 `MET`（前提是子女申报项未答）。
  - CA-R12：新接受 `'not-required'`；`true`/`false` 的结果不变。
  - CA-R30：时间戳不合法时从 `MET`/`NOT_MET` 变为 `UNKNOWN`；合法的 UTC 时间戳结果不变（游戏分支没有用到同分时间戳）。
  - CA-R17：未覆盖的日期和年龄未知时多带 `PD-258`，状态不变。

## 5. 后续：合入 main 并对齐加拿大游戏（任务 105 已合入）

### 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| — | `Merge: 合入 main（加拿大游戏等批次 #107，recheck-84）` | 合入 main（`ac104c05`），无冲突。`policy-sources/` 已随 main 移出仓库；本次没有再引用新的原文。 |
| 1447 | `Test: 加拿大游戏对齐递交后的公民考试口径（recheck-84）` | 游戏的递交门禁 `readyToFile` 原先单独豁免 CA-R11；引擎已把尚未参加或待重考的考试标为递交后的步骤，这条豁免删去，门禁直接按引擎口径，大西洋项目对 CA-R24 的豁免保留。`ca-pack.test.ts` 的「还差」清单（`unmet`）在 4 处不再含 CA-R11。补充断言：开局时 CA-R11 为 advisory；递交后等待考试邀请时，路径和入籍进度条为 `MET / 100%`，CA-R11 的说明写明 IRCC 收到申请后发出考试邀请；递交当天 IRCC 窗口的提示为「申请已受理，等 IRCC 寄来入籍考试通知」。 |
| 1448 | `Docs: 任务 127 报告补游戏对齐一节（recheck-84）` | 本节。 |

逐项核对过游戏内的行为：游戏的「还差」清单（`shell.tsx` 的 `missingRules`）和进度条都只看非 advisory 的项，考试不再出现在递交前的缺口里。递交动作的说明、递交后的提示、考试邀请信、时间用尽的结局文案，原本就写成「递交后等考试通知」或「考试还没有通过」，与新口径一致，不用改。终考未过仍为 `NOT_MET`，提示与结局文案不变。`apps/web/test/canada-game.test.tsx` 里涉及 `not-taken` 的分享场景只断言分享串的内容，合并后原样通过，不用改。

### 怎么验证的

- 合并后先跑 `ca-pack.test.ts`：4 项失败，正是报告预告的 `unmet` 断言。改测试和门禁之后 26 项通过；加拿大游戏的两个测试文件共 35 项通过，网页 `canada-game.test.tsx` 15 项通过。
- 完整验收（`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build`）一次跑完，退出码 0：engine 6140 项（1 项跳过）、game 1507 项、web 1271 项等全部通过。这次英国平衡测试没有超时。
- e2e：确认 4497 端口空闲后，跑 `tests/canada.spec.ts` 与 `tests/canada-game.spec.ts`（desktop），7 项通过。已删除 `apps/e2e/test-results`，端口已无监听。

### 没做或没验证的

- 没有在浏览器里截图检查游戏里入籍进度条在递交后显示「满足」的样子，由 Fable 做视觉验收。

### 发现与建议

- 递交后到宣誓前，入籍那一栏会显示「满足 / 100%」，口径与结果页一致，意思是递交条件已经满足。如果想让玩家看出还在等考试和宣誓，可以考虑让进度条的文案区分「可递交」和「已入籍」。本次没有改。

## 6. 审核修正（review127-1）

### 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| 1449 | `Fix: 同分时间戳接受 +00:00 并按完整精度比较（review127-1）` | 问题 1、风险 3。`utcTime` 接受 `Z` 与 `+00:00` 两种 UTC 写法；其他偏移（如 `+01:00`）仍按非法处理，CA-R30 为 `UNKNOWN`。问卷题面中英文写明「以 Z 或 +00:00 结尾」。比较拆成整秒和小数位：小数位去掉末尾的 0 后按全部位数比较，不再截断到毫秒。复现中截点 `2026-01-01T10:00:00+00:00`、提交时间 `09:00:00+00:00` 或 `11:00:00+00:00` 的两例，恢复为 `MET`、`NOT_MET`（与 main 一致），结果页与分享回读相同。`09:00:00.0001Z` 晚于 `09:00:00Z`，判为 `NOT_MET`。 |
| 1450 | `Fix: 授予阶段的公民考试仍须通过（review127-1）` | 风险 1。CA-R11 的递交后步骤（advisory）只用于递交判断，条件是未填授予日。填了授予日后，考试尚未参加或待重考仍为待确认，与 main 的口径一致（SRC-074 s.5(1)(e)）。上一轮改成 `MET` 的带授予日「尚未参加」断言已恢复为 `UNKNOWN`。加拿大游戏不填授予日，宣誓前的评估不受影响。 |
| 1451 | `Docs: 任务 127 报告补审核修正一节（review127-1）` | 本节。同时收窄第 1 节对 PD-258 的表述，去掉文件末尾的空行。 |

风险 2（配偶本人的先前申报）与风险 4（异常本机数据）按统筹要求维持现状，见第 3、4 节。

### 怎么验证的

- 回归测试先确认失败：把 `express.ts`、`residence.ts` 临时换回上一个提交的版本后，引擎的 `R30 contemporaneous official score …`（新增 `+00:00`、`+01:00`、小数位等 7 组）与 `adult grant checks …`（授予阶段的尚未参加和待重考）两项失败，网页的 `malformed tie-break timestamps …`（新增 `+00:00` 旧链接与 `.0001Z`）与 `a citizenship test still to come at grant leaves the grant pending` 两项失败。换回新代码后都通过。
- 引擎加拿大测试 264 项、网页 `canada.test.tsx` 与 `canada-game.test.tsx` 共 63 项、游戏加拿大测试 35 项都通过；`pnpm lint`、`pnpm typecheck` 退出码 0。按统筹要求，这轮没有再跑完整验收和 e2e。

