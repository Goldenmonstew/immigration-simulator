# 任务 128：新西兰完整版页面——Codex 补做复查的修正

实现者：Claude Opus 5.5（子 agent）。来源：Codex gpt-6.2-sol 对 PR #85（任务 94）的补做复查（recheck-85）：问题 1–3、风险第 2 条、建议第 1 条。

## 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| 1460 | `Fix: 伴侣担保人的警方证明与以往获批口径（recheck-85）` | **问题 1**：布尔题"担保人已提供警方证明"改为三选一 `sponsorPoliceCertificates`：须提交且已提供／须提交尚未提供／无须由担保人提交。引擎只把"尚未提供"判为不满足，"无须由担保人提交"不阻断 `NZ-P7-2`（SRC-242 R5.95.1(a)：新西兰警方证明由 INZ 调取；(b)、(c)：海外证明只在 17 岁后近十年住满 12 个月的国家或签证官要求时由担保人提交）。提示中英文写明这一点。**问题 2**：以往获批次数与日期改问"作为伴侣获批"的口径，提示列出 F2.10.10(b) 的四种情形（担保伴侣获批；本人作为伴侣类主申请人获批；本人作为主申请人且含随行伴侣获批；本人作为随行伴侣获批；RV 获签后的申请不计），字段改名 `timesActedAsPartner` / `lastActedAsPartner`（SRC-242 F2.10.10(a)–(b)）。**旧草稿与旧分享链接**：旧"已提供＝是"读作"须提交且已提供"；旧"否"可能是"无须提交"，回到未答；旧的担保次数与日期是窄口径，回到未答。条件说明与 SRC 定位同步。 |
| 1461 | `Fix: 旅行事项未选时不再按首次入境判满足（recheck-85）` | **问题 3**：旅行事项留为"不确定"时新增 `NZ-P1-ACTION`（UNKNOWN，PD-221），提示在首次入境、RV3 变更、RV4 再次申请中选择；首入的旅行期限与护照两项只作参考，首次居民入境明确未满足仍为 NOT_MET（三种事项都需要曾以居民身份入境），也不再给出首入的 FUTURE 日期。PD-221 补记该处理。既有引擎测试中本意是首次入境的用例补上 `action: 'initial'`。 |
| 1462 | `Fix: 对比页改期后工作月数改为待确认（recheck-85）` | **风险第 2 条**：对比日期与原模拟日不同时，绿名单与行业路径的工作经历（`periods`）在对比副本中置为未答：月数是按原日期的回溯窗口填的（SRC-237 SR5.15，SRC-238 SR6.15、SR7.15），无法从答卷推出各段的结束日来重算，所以按德国对比页"改期后重开原日期确认项"的做法改为待确认。原草稿不变。 |
| 1463 | `Docs: 任务 128 报告与进度记录` | 本报告；PROGRESS 1460–1463；修正测试类型（`as const` 夹具改为显式类型，验收中 typecheck 发现）。 |

回归测试（**建议第 1 条**：预期状态与日期按原文写在用例注释里，不由模块自己算）：

- 引擎 `packages/engine/test/new-zealand-family.test.ts`：`reads the sponsor police certificates as R5.95.1 asks for them (%s)`（无须提交／已提供 MET 且日期 2026-11-23，尚未提供 NOT_MET，未答 UNKNOWN）；`counts a grant as a secondary applicant partner in the five-year interval`（2024-01-01 获批，五年至 2029-01-01，2026-11-23 为 NOT_MET、无日期）。
- 引擎 `packages/engine/test/new-zealand-resident.test.ts`：`travel without a chosen action` 两项（复查复现为 UNKNOWN、无日期；选"变更"按 RV3.5(b)、RV3.1.1 为 NOT_MET）。
- 网页 `apps/web/test/new-zealand.test.tsx`：`a sponsor whose New Zealand police certificate INZ obtains is not blocked (R5.95.1)`、`the sponsor’s own grant as a secondary applicant partner starts the five-year interval (F2.10.10)`、`travel without a chosen action asks for it instead of assessing a first entry (RV3.5)`——三项都同时断言本机结果与分享链接回读（`readPageResult`）的路径状态、日期与各条件一致；`older partner answers read back with their meaning or unanswered`（本机草稿与改前格式的分享链接）；`moving the comparison date reopens Tier 2 months counted for the original window (SR5.15)`（2024-11-23 起 24 个月，原日期 MET，改到 2027-11-23 为 UNKNOWN，对比校验无错误，原草稿不变）。

每个问题都先写测试并确认失败（引擎 15 + 1 项、网页 4 项改前失败），再改代码。

## 2. 怎么验证的

- 改代码后单独跑：引擎新西兰 5 个测试文件 298 项通过；网页 `new-zealand.test.tsx`、`new-zealand-questionnaire.test.tsx` 37 项通过。
- 完整验收 `VITEST_MAX_WORKERS=2 pnpm lint && pnpm typecheck && pnpm test && pnpm build`：第一次 typecheck 报测试夹具的 readonly 类型错误，修正后重跑一次，退出码 0（error-report 3 项、23 项、engine 6138 项（1 项跳过）、game 1410 项、web 1160 项，构建成功）。
- e2e：端口 4498 确认空闲后跑 `cd apps/e2e && E2E_PORT=4498 npx playwright test tests/new-zealand.spec.ts --project=desktop --reporter=line`，2 项通过，退出码 0；服务由 Playwright 随测试启停，跑完端口无监听，已删除 `apps/e2e/test-results`。

## 3. 没做或没验证的

- **风险第 1 条**（异常本机草稿与 `completed: false` 分享仍被评估）涉及共用的 `storage.ts`、`page-result.ts`、`share-link.tsx`，按 brief 留给共用任务。
- 没有在浏览器里做视觉验收（只改了题目文字、一个选项组和提示）。
- 未新增来源快照；R5.95、F2.10、RV3.5、RV3.1、SR5.15 均用已有快照。

## 4. 发现与建议

- **引擎对既有输入的行为变化**（供合并新西兰游戏分支 104 时核对）：
  - `NZ-P7-2`：请求键 `previousSuccessfulApplications`、`lastSuccessfulApplication`、`sponsorPoliceEvidence` 已改名或换型，旧键不再读取，只传旧键时该条件为 UNKNOWN。游戏分支未使用这些键。
  - `NZ-TRAVEL`：未传 `resident.travel.action` 时，原来按首次入境判 MET／FUTURE，现在为 UNKNOWN（新增 `NZ-P1-ACTION`），`NZ-P1-1-TRAVEL`、`NZ-P1-1-PASSPORT` 不再参与判定。游戏只保留 `NZ-PRV` 与 `NZ-CITIZENSHIP`，二者不读旅行路径结果，不受影响。
  - `NZ-P5-3`、`NZ-P5-3-JOB`、`NZ-P6-1`、`NZ-P6-2`、`NZ-P6-WORK`：只在网页对比页改期时变化，引擎本身不变。
- 对比页改期时还有其他按回溯窗口填的数字沿用旧值：SMC 的 `pointsMonthsInLast24/36/48`、`directMonthsInLast10Years`，永居的 `qualifyingEmploymentMonthsInTwoYears`、`includedFamilyDaysInTwoYears`，入籍的 `overseasMonthsRecent/Long`、`exceptionalResidentDaysInWindow`，父母担保人的 `nzDaysInEachPriorYear`。同类问题，建议另开任务按同样做法处理。
- 伴侣题的"其中最近一次获批的日期"仍按获批日计五年；F2.10.10(a)(ii) 写的是"本次申请递交日前五年内"有成功申请，判断以获批日为准沿用原实现，未改。

## 审核修正（review128-1）

### 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| 1464 | `Fix: 对比页改期后工作月数的核实答案也改为待确认（review128-1）` | **问题 2**：改期时，除工作经历外，"不重叠的月份与收入已核实"也置为未答（这个答案针对原日期的回溯窗口，SRC-237 SR5.15、SRC-238 SR6.15/SR7.15）。原答"否"不会再让新窗口的 `NZ-P5-3`、`NZ-P6-WORK` 判为 NOT_MET。 |
| 1465 | `Fix: 旧本机草稿与命名方案的警方证明答案按原含义迁移（review128-1）` | **问题 1**：同一迁移接到新西兰模块的 `restoreStoredDraft`（新增 `restoreStoredNzDraft`）。本机草稿与已保存的命名方案都经过它：旧"是"读作"已提供"，旧"否"回到未答，旧键删除。共用的 `storage.ts` 没改。 |
| 1466 | `Fix: 担保人警方证明提示按 R5.95.1(b)–(c) 补全（review128-1）` | **风险 1**：对照 `policy-sources/2026-11-16-nz-ops-r5-95.html` 原文补全提示：(b) 要求 17 岁后近 10 年内累计住满 12 个月的国家提交签发未满 6 个月的证明；(c) 签证官有理由怀疑品格时，可要求 17 岁后住满 12 个月的任何国家的证明。数字放进 `nzFamilyParameters.sponsorPolice`（SRC-242 R5.95.1(b)–(c)），中英文提示从参数取。"须提交，已提供"选项写明在有效期内。 |
| 1467 | `Docs: 任务 128 审核修正报告（review128-1）` | 本节与 PROGRESS 1464–1467。 |

回归测试（`apps/web/test/new-zealand.test.tsx`，改前都失败）：
- `moving the comparison date reopens the months verified for the original window (true/false)`：绿名单 Tier 2 和护理行业改到 2027-11-23 后都是 UNKNOWN。原答"否"的那一项改前失败。
- `older local drafts and saved scenarios keep a provided police certificate`：走真实的 `draftStorage`、`readScenarios`。断言迁移为 `provided`、重新分享后答案仍在、路径 MET、日期 2026-11-23，本机存储已写回。
- `the sponsor police hint follows R5.95.1(b)–(c)`：断言中英文提示和选项文字。

### 2. 怎么验证的

- 引擎新西兰 5 个测试文件 298 项通过；网页 `new-zealand.test.tsx`、`new-zealand-questionnaire.test.tsx` 41 项通过；policy-data 23 项通过。
- `pnpm lint`、`pnpm typecheck` 退出码 0。

### 3. 没做或没验证的

- 按统筹要求没有重跑完整验收和 e2e，交给 CI。
- 审核风险 2（共用回读逻辑）留给共用任务。
- 审核建议（把回归延伸到结果页展示：首入参考项的分类、隐藏最早日期）没做。

### 4. 发现与建议

- "已提供"仍只是答卷人的确认，引擎不核对证明的签发日期。如果以后要核对，可以让担保人逐份填写签发日期，按 `certificateMonths` 判断。

## 审核修正（review128-2）

1. 做了什么：PROGRESS 1468 `Fix: 旧版"已提供警方证明"读回后待确认有效期（review128-2）`。旧题没问有效期，而 R5.95.1(b)（SRC-242）要求证明签发未满六个月。为此警方证明新增选项"已提供，待确认是否仍在有效期内"（`provided-unconfirmed`），引擎判 `NZ-P7-2` 为 UNKNOWN。旧"是"迁成这个状态，旧"否"仍回到未答；本机草稿、命名方案、旧分享三条回读路径共用同一迁移。把迁移结果当作 MET 的旧回归已改掉。新回归 `older local drafts, saved scenarios and links keep a provided police certificate to be confirmed` 用完整旧版字段，三条路径各断言：迁成待确认，旧获批次数回到未答，只补次数仍为 UNKNOWN、无日期，确认有效期后为 MET、2026-11-23。改前失败。PROGRESS 1469 为本节。
2. 怎么验证的：引擎新西兰测试 299 项、网页新西兰两个文件 41 项通过；`pnpm lint`、`pnpm typecheck` 退出码 0。
3. 没做或没验证的：没有重跑完整验收和 e2e。审核风险（异常数据）未处理：`completed: false` 的异常分享链接被存成命名方案后，重新加载时恢复钩子保留 `completed: false`，结果页为空。正常分享按钮只为已完成的草稿生成链接，留给共用回读任务一并处理。
4. 发现与建议：审核建议在旅行事项用例里补结果页断言（两个首入参考项的分类、日期显示"尚无法确定"），本轮没做。
