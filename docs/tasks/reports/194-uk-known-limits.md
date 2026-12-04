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

### `57fda8e6` `Fix: 按 Income Support 附表限制供养 premium 项数（任务 194）`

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

## 审核修正（review194-1）

审核结论为「需要修改」：三项问题、一项风险、一项建议。按统筹更正，本轮直接在 `57fda8e6` 之上修改，未合并 main。

### 1. 做了什么

**来源。** 在线核对 legislation.gov.uk 上 Income Support (General) Regulations 1987 Schedule 2 的 2026-04-06 时点版，页面注明没有已知的未生效修订。登记为 SRC-811，定位到 Part II para. 3(1)、Part III paras. 5–6、13A、14、14ZA(1) 与 para. 15。本 agent 没有下载原文文件：下载须由用户在本会话直接确认，统筹转述的同意不能作为本 agent 的下载授权。SRC-811 暂登记为 `todo`，登记备注写明拟用文件名 `2026-04-06-uk-income-support-regulations-schedule-2.html`，请统筹归档并补 SHA-256。`apps/web/lib/sources.ts` 加入同一地址。

#### `582ae988` `Fix: 按附表 2 第 3(1)、14ZA 段修正 family 与 carer premium 上限（任务 194）`（审核问题 1、2）

| Premium | 同等家庭上限 | 原文定位 |
| --- | --- | --- |
| family | 受抚养子女为 0 时为 0，否则 1 | SRC-811 Sch. 2 para. 3(1)：适用于至少一名成员是 child 或 young person 的家庭；SRC-781、SRC-782 p14 art. 20(4)；SRC-780 p7 |
| carer | 2（申请人、伴侣各一） | SRC-811 Sch. 2 para. 14ZA(1)：申请人或伴侣，或两人；SRC-781、SRC-782 p34 Sch. 3 para. 15(7) “in respect of each person” |

- `incomeSupportPremiumLimits` 改为每项一个数字上限：子女项标 `perChild`，上限为每名受抚养子女一项；family 标 `needsChild`。`excessPremiumCounts` 另返回 `usesChildren`：上限取决于子女数时，分享才带受抚养子女数，即子女项，或子女为 0 时的 family premium。
- 问卷：family 超限显示「Family premium 须有至少一名符合条件的受抚养子女，且只计一次。没有受抚养子女时填 0。」，英文为 “The family premium needs at least one qualifying dependent child and counts only once. Enter 0 if there are no dependent children.” carer 超限显示「Carer premium 只为申请人和伴侣中符合条件的人各计一项。」，英文为 “The carer premium counts only once for each of the applicant and partner who qualifies.” 其余项沿用第一轮文案。
- 引擎：超限说明补充 family 与 carer 的计数规则。旧草稿与旧链接里 carer 超过两项，或没有受抚养子女却填了 family premium 时，原先计入基准，现在供养分支返回 `UNKNOWN`（PD-075、PD-621）。
- 改写的回归（都是本分支第一轮新增，主线没有）：
  1. 引擎 `premium counts above the equivalent household limits stay unknown on %s`：删去「carer 填三项仍为 `PASS`」，这正是审核问题 1 所指。改为两项 `PASS`、三项 `UNKNOWN` 并附 SRC-811 para. 14ZA(1)；补无子女时 family 一项为 `UNKNOWN`、零项为 `PASS`。
  2. Web `family maintenance limits premium counts to the equivalent household in %s`：family 的错误改为 family 专用文案，carer 填三项报错；补子女为 0 时的三项错误，以及 pensioner 填两项时沿用的通用文案。
  3. Web `family maintenance keeps premium counts above the household limits unknown (%s)`：草稿构造与回读检查抽成共用函数，family 的错误键随第 2 条更改，其余断言不变。
- 新增 Web `family maintenance limits carer and family premiums in every read-back (%s)`：中英评估、本机草稿、`#s` 与 `#draft` 回读结果一致，分享只带超限项和所需子女数；改为上限内后为 `PASS`。

#### `5cdab439` `Fix: 按附表 2 第 5–6 段只计重叠 premium 的较高一项（任务 194）`（审核问题 3）

- SRC-811 para. 5：申请人满足多项 Part III premium 时只适用一项，金额不同取较高者。para. 6(1) 列明 severe disability、enhanced disability、disabled child 与 carer premium 可另行叠加。para. 6(2) 规定 enhanced disability premium 不与 pensioner 或 higher pensioner premium 同时适用。family premium 在 Part II，不受 para. 5 影响。
- 实现：policy-data 的 `incomeSupportPremiumOverlaps` 列出 para. 5 下互斥的 pensioner 与 disability premium，以及 para. 6(2) 下不与 pensioner premium 叠加的伴侣 enhanced disability premium。引擎按决定日费率只计金额较高的一项，说明写出未计入的项目并附 SRC-811 paras. 5–6。para. 6(1)(c) 与 para. 3 一样被 SI 2003/455 “for specified purposes” 删去。本计算器计入子女额与 family premium，按保留这些项目的版本让 disabled child premium 叠加。
- 与主线的差异，属于修正原有错误：主线把同时填写的 pensioner 与 disability premium，或 pensioner 与伴侣 enhanced disability premium 相加。按审核探针，决定日 2026-11-01、无子女、每周可用 £380 时，主线基准 £427.25、结果 `FAIL`，现在基准 £363.25、结果 `PASS`。只填其中一项或其他组合时结果不变。
- para. 6(2) 写的是 “in respect of a person”，原文没有说明是否包括子女的 enhanced disability premium，也没有说明两项同时满足时如何按 para. 5 取舍。pensioner premium 与子女 enhanced disability premium 同时填写时返回 `UNKNOWN`（PD-075、PD-640），分享只带这两项。PD-640 只保留这一项。
- 新增回归：引擎 `only the higher of overlapping premiums counts on %s` 对两个费率年度按登记费率算出基准，逐便士比较 `PASS` 与 `FAIL`，覆盖 para. 5、para. 6(2)、可叠加组合及未定组合；引擎 `review194-1 probe: pensioner and disability premiums no longer add up`；Web `family maintenance counts only the higher overlapping premium in every read-back (%s)` 覆盖中英评估、本机草稿、`#s` 与 `#draft` 回读。

#### `2e80f3ed` `Fix: 普通财务达标时不按 premium 项数上限阻止继续（任务 194）`（审核风险）

- 问卷的项数上限校验改为只在 `familyMaintenanceFields(...).usesMaintenance` 为真时执行，也就是普通财务口径未达标、供养分支参与评估时。这与引擎是否调用 `familyMaintenance`、分享过滤是否保留供养答项的判断相同。福利步骤与日期步骤（含主申请人）共用这段校验。
- severe disability 高低两档同填的校验是主线既有行为，本轮没有改：主线回归 `family maintenance always asks for amounts and translates evidence and premium guidance in %s` 用的草稿已满足普通财务要求，仍断言该错误（见第 4 节）。
- 改写的回归：Web `family maintenance limits premium counts to the equivalent household in %s` 的草稿收入已满足普通财务要求，先断言福利步骤与日期步骤都没有错误，再把伴侣收入改为 0，断言福利步骤与日期步骤都报原有错误。
- 新增 Web `family maintenance premium limits do not block when the ordinary requirement is met (%s)`：储蓄满足普通财务要求时没有项数错误，结果 `PASS`，本机草稿与 `#s`、`#draft` 回读一致，分享只带递交日与住宿答案；储蓄改为 0 后报错，结果为 `UNKNOWN`。

#### 本次文档提交 `Docs: 更正 Row E 保留申请的 PROGRESS 措辞并补审核修正报告（任务 194）`（审核建议）

- `PROGRESS.md` 第 2840 条改为「任一段答「是」即进入 Row E 历史担保核对」：是否最终适用 Row E 仍取决于五年内是否实际从事指定 SOC 2010 担保工作。
- 本节，并为第一轮第二个提交补上哈希 `57fda8e6`。

本轮文件

- `packages/policy-data/src/{index,parameters/uk-family-maintenance}.ts`
- `packages/engine/src/rules/current-law/family-maintenance.ts`、`packages/engine/test/current-law-routes.test.ts`
- `apps/web/lib/{questionnaire,sources}.ts`、`apps/web/i18n/{en,zh-CN}.ts`、`apps/web/test/{current-law-inputs.test.tsx,share.test.ts}`
- `docs/{SOURCES,pending-details}.md`（SRC-811、PD-621、PD-640）、`docs/tasks/reports/190-uk-family-maintenance.md`、本报告、`PROGRESS.md` 第 2840 条与第 2842–2844 条

### 2. 怎么验证的

- 来源：用 WebFetch 只读核对 SRC-811 时点版页面及 Part III 片段页，逐段读取 para. 3(1) 及其 SI 2003/455 注记、paras. 5–6 及 para. 6(1)(c) 的删除注记、paras. 9–11、13A、14、14ZA(1)、15(6)–(8)。为判断 para. 6(2) 是否涵盖子女项，另查了 DWP 的 HB/CTB Guidance Manual BP3。它只用于交叉核对、没有登记：其 P3.180 针对养老金领取人的 Housing Benefit，不能回答 Income Support 的这个问题。
- 每个提交前 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 与 `pnpm --filter web build` 退出码 0，静态页面均为 84 个：
  - `582ae988`：Vitest 通过 13,299 项、跳过 1 项，仓库脚本通过 34 项。
  - `5cdab439`：Vitest 通过 13,304 项、跳过 1 项，仓库脚本通过 34 项。
  - `2e80f3ed`：Vitest 通过 13,306 项、跳过 1 项，仓库脚本通过 34 项。
  - 本次文档提交：同一组命令退出码 0，测试数与 `2e80f3ed` 相同。
- 每个提交前 `git diff --check`、改动文件的 Prettier 检查与 `node scripts/check-sensitive.mjs --all` 通过，提交经过仓库的 `pre-commit` 与 `commit-msg` hook。
- 来源链接、各国评估、旧档与游戏快照的基线测试均通过，没有快照差异，未运行 `pnpm baselines:update`。

### 3. 没做或没验证的

- 本轮没有下载 SRC-811 原文。统筹随后按用户授权下载并归档快照，本 agent 在收尾时按快照复核所引各段，登记改为 `archived`，见下文「第 1 轮收尾」。
- e2e、浏览器截图与视觉验收由统筹执行。未推送、未开 PR、未合并 main。
- 没有另建 `origin/main` 检出来重生旧草稿和旧链接。paras. 5–6 有意改变主线结果，见上文。其余旧输入的一致性依据仓库内的任务 191 夹具、黄金用例、各国基线和既有供养分享回归。
- 主申请人步骤的项数校验与申请人共用同一段代码，没有单独加回归。

### 4. 发现与建议

- 主线既有的 severe disability 两档冲突校验，在普通财务口径已达标、供养不参与评估时仍会阻止继续，与本轮修正的风险同类。若要一致，可同样改为只在 `usesMaintenance` 为真时校验，并相应改写上述主线回归。
- pensioner premium 与子女 enhanced disability premium 同时适用时的处理（PD-640），可再查 DWP Decision Makers' Guide 的 Income Support 适用额章节确认，确认后改为按指引计算。
- `docs/SOURCES.md` 一级来源表中 SRC-810 与 SRC-805 两行之间有空行，主线同样如此。空行之后的 SRC-805–809 在 Markdown 中不再属于表格。
- 供养题组的 premiums 提示仍请用户自行核对「能否同时计入」。引擎已按 paras. 5–6 处理，提示可改为直接填写满足条件的各项。

## 第 1 轮收尾（统筹决定）

统筹归档了 SRC-811 快照，并对 severe disability 校验、premiums 提示和一级来源表的空行作出决定。本轮仍在当前分支修改，未合并 main。

### 1. 做了什么

#### `ed2a24de` `Docs: 按归档快照复核 SRC-811 并删去一级来源表的空行（任务 194）`（统筹事项 1、4）

- 按私有快照库的 `policy-sources/2026-04-06-uk-income-support-regulations-schedule-2.html` 复核所引各段：Part II para. 3(1) 及 SI 2003/455 Sch. 1 para. 20(a) 的删除注记，Part III para. 5、para. 6(1)–(2) 及 para. 6(1)(c) 的删除注记、para. 14ZA(1)，以及 Part IV para. 15(6)–(8) 的 2026/27 周额。原文与审核修正时在线核对的内容一致，计算与引用不需改动。快照页面注明 “Point in time view as at 06/04/2026”，没有已知的未生效修订。
- `docs/SOURCES.md` 的 SRC-811 行：快照列写文件名与 SHA-256，状态改为 `archived`；发布日、抓取日按其他行只写日期，即 2026-04-06 与 2026-12-04。标题中的 para. 15 改标为 Part IV，快照显示该段属于 Part IV。登记备注删去「待统筹归档」和拟用文件名，改为说明快照及复核范围，并补 SI 2003/455 删除注记的段落号。
- 网页来源表 `apps/web/lib/sources.ts` 只登记地址，没有状态字段，无需同步。
- 删去一级来源表中 SRC-810 与 SRC-805 之间的空行，SRC-805–809 回到表格内。
- `PROGRESS.md` 第 2845 条。

#### 本次提交 `Fix: 普通财务达标时两档 severe disability 同填不再阻止继续并改写 premiums 提示（任务 194）`（统筹事项 2、3、5）

- 问卷：severe disability 高低两档同填的校验移入 `usesMaintenance` 判断，与项数上限共用同一条件，也与引擎是否调用 `familyMaintenance`、分享过滤是否保留供养答项的判断一致。普通财务口径已达标、供养分支不参与评估时，福利步骤与日期步骤都不再因两档同填阻止继续；供养参与评估时照旧报错，引擎照旧返回 `UNKNOWN`（PD-075、PD-621）。
- 原因：普通财务口径已达标时，引擎不读取 premiums，结果只取决于普通财务口径，分享也只带递交日与住宿答案。原先的报错只阻止继续，与结果无关。既有输入、旧草稿与旧链接的结果不变，变化只在问卷是否阻止继续。
- premiums 提示改为与现行计算一致，不再请用户判断能否同时计入。中文为「请填入满足资格条件的家庭、养老金、残障及照顾者 premiums。计算已按 Income Support Regulations 附表 2 第 5–6 段处理叠加，无需自行判断：不能同时适用的只计金额较高的一项，其余照常相加。第 6(2) 段是否涵盖子女的 enhanced disability premium 仍待确认（PD-640）。」英文为 “Enter the family, pensioner, disability and carer premiums whose qualifying conditions are met. The calculation already applies Income Support Regulations Schedule 2 paragraphs 5–6, so you do not need to decide which premiums can be combined: where two cannot both apply, only the higher counts, and the others are added as usual. Whether paragraph 6(2) covers a child’s enhanced disability premium is still to be confirmed (PD-640).”
- pensioner premium 与子女 enhanced disability premium 同填仍返回 `UNKNOWN`（PD-075、PD-640），未新增来源。
- `docs/pending-details.md`：PD-621 写明两档同填的校验同样只在供养参与评估时执行；PD-640 记下提示只注明此项待确认。
- 改写的既有回归（主线）：Web `family maintenance always asks for amounts and translates evidence and premium guidance in %s`。主线草稿中申请人与伴侣的收入合计已满足普通财务要求，却断言福利步骤报两档冲突。按统筹决定，这种情形不再阻止继续，所以改为先断言福利步骤与日期步骤都没有错误；再把伴侣收入改为 0，使供养分支参与评估，断言两档冲突的错误与中英文案照旧出现，高档改为 0 后没有错误。另断言 premiums 提示的中英新措辞（附表 2 第 5–6 段、第 6(2) 段、PD-640）出现在页面上。字段与证据提示的原有断言不变。
- 新增 Web `family maintenance severe disability rates do not block when the ordinary requirement is met (%s)`：储蓄满足普通财务要求时两档同填，福利步骤与日期步骤都没有错误，结果为 `PASS`，本机草稿与 `#s`、`#draft` 回读一致，分享只带递交日与住宿答案；储蓄改为 0 后两步都报两档冲突，结果为 `UNKNOWN`（PD-075、PD-621），中英说明在本机草稿与 `#s`、`#draft` 回读中一致，分享只带递交日、决定日、成年伴侣答案与两档项数。
- `PROGRESS.md` 第 2846 条。

本轮文件

- `docs/{SOURCES,pending-details}.md`（SRC-811、PD-621、PD-640）、本报告、`PROGRESS.md` 第 2845–2846 条
- `apps/web/lib/questionnaire.ts`、`apps/web/i18n/{en,zh-CN}.ts`、`apps/web/test/{current-law-inputs.test.tsx,share.test.ts}`

### 2. 怎么验证的

- 复算快照 SHA-256 为 `573b56628def6339125c306fb5de85bf500c1503ec09e3a1c079a16203ae2ab3`，与登记一致。快照库中该文件的归档提交日期为 2026-12-04。
- 用临时脚本调用 `packages/policy-data/scripts/check-sources.mjs` 的 `parseRegister` 解析改后的 `docs/SOURCES.md`：SRC-811 解析出一条快照，地址为时点版 URL，登记哈希与本地文件一致；SRC-805 的上一行是 SRC-810 行。
- 文档提交前 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 与 `pnpm --filter web build` 退出码 0：Vitest 通过 13,306 项、跳过 1 项，仓库脚本通过 34 项，静态页面 84 个。`git diff --check`、改动文件的 Prettier 检查与 `node scripts/check-sensitive.mjs --all` 通过，提交经过 `pre-commit` 与 `commit-msg` hook。
- 修复提交：`apps/web` 的 `test/share.test.ts` 与 `test/current-law-inputs.test.tsx` 的供养用例通过 27 项。把 `apps/web/lib/questionnaire.ts` 临时换回 `ed2a24de` 的版本时，改写与新增的两个用例（中英共 4 项）全部失败，失败点是普通财务已达标时仍报两档冲突；换回本次改动后通过。
- 修复提交前同一组命令退出码 0：Vitest 通过 13,308 项、跳过 1 项，仓库脚本通过 34 项，静态页面 84 个。`git diff --check`、改动文件的 Prettier 检查与敏感信息检查通过，提交经过 hook。
- 来源链接、各国评估、旧档与游戏快照的基线测试均通过，没有快照差异，未运行 `pnpm baselines:update`。

### 3. 没做或没验证的

- e2e、浏览器截图与视觉验收由统筹执行，新提示在页面上的排版未在浏览器中查看。未推送、未开 PR、未合并 main。
- 没有另建 `origin/main` 检出来重生旧草稿和旧链接。两档同填的旧输入在普通财务达标时，主线的引擎同样不读取 premiums，结果与分享内容不变；未达标时与主线相同，仍为 `UNKNOWN`。

### 4. 发现与建议

- 一级来源表中 SRC-462 与 SRC-200 之间另有一个空行，主线同样如此。空行之后自 SRC-200 起的各行在 Markdown 中也不属于表格。本轮按统筹决定只删去 SRC-810 与 SRC-805 之间的空行。
- 快照所示 para. 13A(1) 只列申请人和未达 state pension credit 领取年龄的伴侣，子女只出现在 para. 13A(1A)、13A(2)(a) 与 para. 15(8)(a)。子女 enhanced disability premium 所依据的 para. 13A(1) 文本不在这份快照里，确认 PD-640 时需要一并核对。
