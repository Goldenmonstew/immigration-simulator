# 任务 153 · 马来西亚"宪法修正案生效后"一栏（Act A1752）

实现者：Claude Opus 5.5（Claude Code 子 agent）。分支 `fable/153-my-reform-column`，从 main `0bb28251` 建。

## 1. 做了什么（按 commit 列）

| PROGRESS | Commit | 要点 |
|---|---|---|
| 2080 | `Docs: 马来西亚 A1752 生效状态复核与修正案一栏的待定事项` | SRC-502 重取并登记新快照；SRC-501 逐条核对补定位；PD-417 更新，新增 PD-510、PD-511 |
| 2081 | `Feat: 马来西亚 Act A1752 规则集的参数文件` | `my.constitution-amendment-2025` 参数文件与登记 |
| 2082 | `Feat: 马来西亚引擎评估 Act A1752 生效后的公民身份路径` | `evaluateMalaysiaAmendment`、三条公民身份路径的修正后评估、测试 |
| 2083 | `Feat: 马来西亚结果页、对比页与政策页加"宪法修正案生效后"一栏` | 结果页、对比页、政策页、问卷新题、i18n、web 测试与 e2e |
| 2084 | `Docs: 任务 153 报告` | 本报告 |

### 原文核对（SRC-501、SRC-502）

- **SRC-502 生效状态**：2026-11-29 按 `docs/SOURCES.md` 备注的方法重取：POST `json-amendment-fc-2024.php`（draw=1、start=0、length=300），用页面里的 `SEARCH_RESPONSE_KEY` 按 AES-256-GCM 解密，一次得到全部 120 条。A1752 两条仍为 `NOT YET IN FORCE`／`BELUM BERKUAT KUASA`，`COMMENCEMENTDATE` 为空。新快照登记为该行快照，2026-11-24 的旧快照写进登记备注、保留在私有快照库。
- 修订表在 A1752 之后只多了 Act A1767（2025-07-18 刊宪、2026-10-01 生效），只改 Art. 56、57、65（国会议长与秘书），与第三部分无关，未登记为来源，只在 SRC-502 备注里记一句。
- **SRC-501 逐条核对**（快照 sha256 与登记一致）。调研摘要（PD-417）里的各项都与原文相符，但漏了两处，按原文补上：
  - s.5 新增 Art. 18(1a)：未满 18 岁登记为公民者，满 18 岁后 48 个月内须宣誓，否则丧失公民身份。现行参数 `constitutionAmendment2025.oathMonths` 已经有这个数，第二栏用它。
  - s.12(1)：生效前出生者的"status of citizenship"按未修正的第三部分处理。摘要只提了 s.12(2)（待审申请按旧法）。s.12(1) 的适用范围原文没写清，登记为 PD-510（见下）。
  - 其余各节（s.4 删 16A、s.7 Art. 23、s.9 26A、s.10 誓词标题、s.11 附表二依法取得公民身份的规定）不涉及本工具评估的路径，只在 SRC-501 备注里写了定位。
- s.1(2) 允许不同条文分别指定生效日；本栏假设各条同日生效，写进 PD-417。

### 规则集的 `kind`／`status`

`kind: 'ANNOUNCED'`、`status: 'ANNOUNCED_NOT_IN_FORCE'`，`effectiveFrom` 不填。理由：

- `docs/versioning.md` §4.1 的"已立法、未生效"用 `IN_FORCE_FUTURE_VERSION`，但类型要求 `effectiveFrom` 必填；A1752 生效日未定（PD-417），不能填，所以只能用 `ANNOUNCED_NOT_IN_FORCE`。
- `kind` 在共用组件里决定呈现：`LAW` 按现行法律的样式，`ANNOUNCED` 用"改革栏"的样式（结果页、对比页、政策页卡片、顶部徽章都看 `kind === 'ANNOUNCED'`）。选 `ANNOUNCED`，第二栏与英国的 Earned Settlement 栏样式一致，一眼能看出不是现行法律，共用组件也不用改。徽章文字"已公布、未生效"对已刊宪的法律也成立（已在宪报公布）；"已刊宪但未生效"的完整说法写在结果说明与栏标题里。
- 规则集 ID：`my.constitution-amendment-2025`（生效年月未定，没法按 `<kind>-<生效年月>` 命名，用法律名称与年份）。

### 第二栏的每项条件

"两种读法"指 PD-510：按修正后的条文，和按未修正的条文（若 s.12(1) 也适用于生效前出生者此后提出的申请）。两种读法结论相同的条件照常给结论，在说明后加一句"按未修正的条文结论相同"；结论不同的条件输出 `UNKNOWN`，说明里列出两种条文与两种结论，`pendingDetails` 加 PD-510。年限状态与最早日期在两种读法下不同时也为 `UNKNOWN`。问卷答该路径"已有在审申请"时，按 s.12(2) 只用未修正的条文（与现行规则一栏的结论相同）。实现在 `packages/engine/src/malaysia-full-amendment.ts`（合并）与 `malaysia-full-citizenship.ts`（各路径的 `amended` 参数）。

测试文件：engine 为 `packages/engine/test/malaysia-amendment.test.ts`（下表写 `E:` 加用例名），web 为 `apps/web/test/malaysia.test.tsx`（写 `W:`）。

| 条件（check id） | 原文定位 | 与现行法律的差别 | 实现方式 | 测试 |
|---|---|---|---|---|
| 归化 · 申请日年龄（`my.cit.age`） | SRC-501 s.6(a) p5（Art. 19(1)） | 21 岁 → 18 岁 | 参数 `naturalisation.minAge` 覆盖为 18；两种读法结论不同时 `UNKNOWN`（PD-510） | E: an age the two readings of s.12(1) decide differently is open；E: an age both readings meet keeps the result and date of the current rules；W: the result shows the current rules and the Act A1752 column… |
| 归化 · 年限与最早日期 | 同上 | 年龄条件改变后最早日期可能提前 | 两种读法的 `timeStatus`／`timeEarliestDate` 相同才给出，否则 `UNKNOWN` | 同上两条；W: the comparison recalculates both columns |
| 归化 · 特殊情形（信息） | SRC-501 s.6(b) p5（Art. 19(2)） | 年龄同样改 18（现行说明未写年龄，文字不变） | 来源加 s.6(b) | E: one column under its own id…（条件清单）；W 政策目录用例 |
| 归化 · 其他条件（居住、意向、品格、马来语、推荐人、誓词、材料、批准、费用、褫夺） | SRC-500 各条（未修正） | 无 | 沿用现行检查，两种读法结论必然相同 | E: an age both readings meet…；W: the result shows…（现行一栏回归） |
| 公民子女登记 · 申请日年龄（`my.cit.age`） | SRC-501 s.2(b) p4（Art. 15(2)） | 未满 21 → 未满 18 | 参数 `childRegistration.underAge` 覆盖为 18；18–20 岁时 `UNKNOWN`（PD-510） | E: aged 19: under 21 but not under 18, so the age is open；E: a pending registration keeps the under-21 limit |
| 公民子女登记 · 特殊情形（信息） | SRC-501 s.3 p4（Art. 15A） | 未满 21 → 未满 18 | 说明里的年龄随参数，来源换成 s.3 | E: a young child meets both readings and is told about the new oath |
| 公民子女登记 · 登记后的维持（信息，新） | SRC-501 s.5 p4（新 Art. 18(1a)） | 新增：满 18 岁后 48 个月内须宣誓，否则丧失公民身份 | 新的 `my.cit.after-grant` 信息项（获批后事项），数值取 `constitutionAmendment2025` | E: a young child meets both readings and is told about the new oath |
| 公民之妻登记 · 马来语知识（`my.cit.malay-language`，新） | SRC-501 s.2(a)(iii) p4（新 Art. 15(1)(c)） | 新增要求 | 恒为 `UNKNOWN`（评估方式未公布，PD-511；未修正条文没有此要求，PD-510），显示自评 | E: the new Malay requirement is open, and the route with it；E: a pending registration has no Malay requirement |
| 公民之妻登记 · 登记后的维持（信息） | SRC-501 s.8 p6（Art. 26(2)） | 2 年自结婚日起算 → 自以登记取得公民身份之日起算 | 第二栏用新说明与来源 | E: the new Malay requirement is open…（after-grant 断言）；E: a pending registration has no Malay requirement |
| 公民之妻登记 · 其他条件 | SRC-500 Art. 15(1)、(5) 等 | 无（s.2(c) 删去的 15(3) 是 1962 年前出生子女的条款，不在本工具路径内） | 沿用 | E: the new Malay requirement…（年限与现行相同） |
| 三条路径 · 修正案的生效与保留条款（`my.cit.amendment-saving`，信息） | SRC-501 s.1(2) p3、s.12 p8；SRC-502 | 取代现行一栏的"2025 年宪法修正案"说明 | 写明本栏假设修正案在模拟日期已生效；按问卷答案说明 s.12(2)；s.12(1) 的两种读法；生效日未定（PD-417） | E: a pending application is decided under the unamended text (s.12(2))；E: an unanswered pending question… |
| 修正案未涉及的 12 条路径（永久居留、Residence Pass、各类准证） | — | 无 | 第二栏直接调用现行评估（与英国 `withRuleSet` 沿用规则同理） | E: routes the Act does not change are assessed as under the current rules；W: routes the amendment leaves alone are the same in both columns |

原文没写清、登记为 PD 的：PD-510（s.12(1) 的适用范围）、PD-511（公民之妻马来语要求的评估方式）；PD-417 更新（生效日未定、可分条生效）。

### 参数（`packages/policy-data/src/parameters/malaysia-a1752.ts`）

`basedOn: 'my.current-law-2026-11'`，`...values` 展开沿用，只覆盖 `naturalisation`（minAge 18，s.6(a) p5）、`childRegistration`（underAge 18，s.2(b)、s.3 p4）与 `wifeRegistration`（数值不变，来源加 s.2(a)、s.8）。`asOf` 为核对日 2026-11-29。登记进 `RULE_SET_IDS_BY_COUNTRY.my` 与 `PARAMETERS_BY_COUNTRY.my`。

### 引擎

- `evaluateMalaysiaFull` 不变，仍只返回现行规则一栏（游戏用它，所以游戏照旧只按现行法律评估）。新增 `evaluateMalaysiaAmendment(req)` 返回第二栏；`MyFullRequest.citizenship` 加 `pendingApplication`，只有第二栏读。
- 三个公民身份评估函数加 `amended = false` 参数：默认走原来的代码与参数，`true` 时用新参数文件并换上修正后的条文说明与来源。
- 回归：改动前后对 3000 组随机请求、中英两种语言跑 `evaluateMalaysiaFull`，输出整体的 SHA-256 相同（临时脚本，未提交）。

### 页面

- 结果页：`malaysiaModule.run` 返回两栏；`policyAsOf` 取两份参数文件的较晚者（2026-11-29）；结果说明加一段"第二栏不是现行法律……已刊宪、尚未生效，生效日未定……本栏假设它在模拟日期已生效"。两栏各自的"还差什么"、年限、日期都来自各自的引擎结果。
- 对比页：沿用共用组件，按两栏重算（e2e 与 web 用例都核对了两栏随日期更新）。
- 政策页：规则集卡片、参数表（共用 `PolicyPage` 调 `displayParameter` 时多传规则集 id，`CountryPolicy.displayParameter` 多一个可选参数；其他国家不受影响）、第二栏的条件目录（取样里加了三种在审申请与"没有"）、变更记录一条（2026-11-29）；原"2025 年宪法修正案刊宪"一条的末句由"本工具仍按现行条文评估"改为"现行规则一栏仍按现行条文评估"。来源链接由 `withPolicySources` 按引用自动补齐（SRC-501、SRC-502 已在 `sources.ts`）。
- 问卷：
  - 新题"已递交、仍在审理中的公民身份申请"（没有／归化／公民之妻登记／公民子女登记），只在归化、公民之妻、公民子女三条路径下显示，不必答；写在马来西亚字段表里，所以走共用回读的取值检查与显隐过滤，隐藏时不进分享。
  - 马来语自评原来只对永久居留与归化询问，现在对公民之妻登记也询问（第二栏的新马来语条件显示自评）。现行一栏的公民之妻登记不读它。
  - 旧草稿、旧分享链接没有新答案：现行一栏结论不变；第二栏的保留条款说明写"未填"，结论按两种读法给出（未答不比"没有"更确定）。

## 2. 怎么验证的

- 完整验收：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build`（日志 `<scratchpad>/gate-153.log`）：退出码 0。测试数：error-report 3、policy-data 67、engine 6496（1 跳过）、game 1632、web 1641，全部通过；`next build` 生成 84 个静态页面
- e2e：先确认 4524 端口空闲，再 `cd apps/e2e && E2E_PORT=4524 npx playwright test tests/malaysia.spec.ts tests/malaysia-game.spec.ts --project=desktop --reporter=line`（日志 `<scratchpad>/e2e-153.log`）：8 项全部通过（完整验收的构建之后重跑一次）。新增"the Act A1752 column is assessed next to the current rules and follows the comparison"：问卷填到结果，两栏与徽章、说明都出现，第二栏为待确认并列出 PD-510；对比页把日期改到 2028-07-01，现行一栏时间日期 `2028-06-01→2028-07-01`，第二栏 `—→2028-07-01`。原有的英文手机用例在政策页展开条件时，因为两份规则集都列出 `my.cit.residence`，改为取第一组（现行规则）。跑完删除了 `apps/e2e/test-results`，4524 端口已无监听。
- 现行一栏回归：见上面"引擎"一节的哈希比对；另有 web 用例逐条比较 `run` 的第一栏与 `evaluateMalaysiaFull` 的状态，engine 用例断言现行一栏仍是 21 岁、没有新的马来语条件、仍有 PD-417 说明。
- 截图（worktree 的 Playwright 对本地构建，`<scratchpad>/t153/`）：`result-desktop1440-{zh,en}.png`、`result-mobile390-{zh,en}.png`（场景：19 岁、2014 年起持永久居留，评估归化与公民子女登记）。
  - 桌面两栏并排：左栏"马来西亚现行规则"，蓝色顶边，徽章"现行法律"／"Current law"，归化"未满足条件"，还差"申请日年龄：须年满 21 岁"，年限最早 2028-06-01；右栏"宪法修正案生效后（Act A1752）"，金色顶边（改革栏样式），徽章"已公布、未生效"／"Announced, not in force"，归化"无法确定"，年龄标"待定细节"、须年满 18 岁，时间条件"无法确定"。顶部徽章两个都在，结果说明在两栏上方。
  - 手机 390：两栏上下排列，各有"跳到另一栏"链接，第二栏标题折两行，无横向滚动（`scrollWidth` 等于视口宽度）。

## 3. 没做或没验证的

- 没有为第二栏另建游戏评估：按 brief，游戏仍按现行法律评估；游戏结局链接打开结果页时多出的第二栏只核对了与现行一栏相同（游戏路线是永久居留与准证，修正案不涉及）。
- 附表二第二部分（依法取得公民身份）、Art. 23 放弃国籍、Art. 26A 的修改不在本工具评估的路径内，没有建模。
- s.1(2) 允许分条生效，本栏假设同日生效（PD-417 已写）。
- 没有改共用组件的样式与结构；唯一的共用改动是 `displayParameter` 多一个可选的规则集 id 参数。
- 没有在 CI 环境跑；没有在内置浏览器里人工走查（只用 Playwright 截图核对）。

## 4. 发现与建议（范围外，不实现）

- LOM 修订表 2025 年还刊宪了 Act A1767（2026-10-01 生效），只改国会相关条文；SRC-500 备注"2020 年后只列 A1663"可在下次核对时顺带更新。
- 每周来源核对对 SRC-502 的加密响应只能报"变"或失败；本次用 `length=300` 一次取到全部记录，比旧快照（start=100，只有最后 20 条）更便于人工复核，可考虑写进核对脚本的说明。
- 已刊宪、生效日未定的法律目前只能用 `ANNOUNCED_NOT_IN_FORCE`；若以后多个国家都有这类文件，可以考虑给 `RuleSet.status` 加"已立法、生效日未定"一类（本任务不做）。
- 离线缓存版本：main 上批次合并后有过"更新离线缓存版本"的提交；本任务改了马来西亚页面的内容，合并时是否要升版本由协调员按惯例处理。

## 审核修正（review153-1）

第一轮 Codex 审核：4 个问题、1 条风险、1 条建议。分支由协调员合入 main 后从 `821941c0` 继续。每项先写测试并确认在旧代码上失败，再改实现。

### 1. 做了什么

| PROGRESS | Commit | 要点 |
|---|---|---|
| 2085 | `Fix: 马来西亚修正案一栏的在审申请按原递交日、两种读法贯穿获批后说明与日期（review153-1）` | 引擎：在审申请按原递交日评估；获批后说明、15A 年龄与日期分歧都写明两种读法并附 PD-510；公民之妻"登记的性质"含马来语；未满 18 岁公民之妻的宣誓提示 |
| 2086 | `Fix: 马来西亚修正案一栏的问卷与说明按审核修正（review153-1）` | 问卷与分享、结果页与对比页说明、变更记录 |
| 2087 | `Docs: 任务 153 审核修正（review153-1）的待定事项与报告` | PD-417、PD-510 与本节 |

- **问题 1（在审申请按模拟日重算）**：原来的单选题改为三条路径各问一题（"已递交归化申请、仍在审理中"等，只在该路径被评估时显示），答"是"才问"递交日"。引擎请求相应改为 `pendingNaturalisation`／`pendingNaturalisationOn`、`pendingWife`／`pendingWifeOn`、`pendingChild`／`pendingChildOn`（只有第二栏读）。第二栏对在审的路径按未修正条文、以所填递交日为申请日评估年龄与年限，不随模拟日或对比页日期变化（登记宣誓的年龄基准见下方 review153-2）；没填递交日时，这些以申请日为准的条件与年限为 `UNKNOWN`。保留条款说明、问卷提示、变更记录和 PD-417 都改为"生效前已递交、生效时仍在审理"。审核复现（19 岁时已递交子女登记申请，对比页调到 21 岁）现在第二栏年龄仍为满足。
  - 测试：E: a registration filed at 19 stays met when the simulation date moves to 21；E: without the filing date, conditions on the application date are open；W: a registration filed at 19 stays met in the comparison at 21；W: the notice limits the change…（变更记录的限定）。
- **问题 2（PD-510 没有贯穿）**：
  - 信息项（获批后说明、Art. 15A 的特殊情形）两种条文说法不同或只有一种条文有时，并列"按修正后的条文：…按未修正的条文：…"，写明 s.12 没有规定获批后发生的事实适用哪种条文（15A 则写 s.12(1) 的适用范围未写明），状态为待确认并附 PD-510。在审申请的路径同样如此，不再只展示旧法说明。
  - 两种读法年限日期不同时，保留条款说明列出两个日期（审核例子：2028-06-01 与 2031-06-01）并附 PD-510，路径的待定细节因此含 PD-510。
  - 状态相同但说明不同的条件，不再写"结论相同"，改为"按未修正的条文（较宽读法，PD-510）：<未修正条文的说明>此项同样<状态>"。
  - 测试：E: a minor’s earliest date under the two readings is open with PD-510；E: what follows the grant is given under both texts with PD-510；E: the new Malay requirement is open, and the route with it；E: a pending registration has no Malay requirement。
- **问题 3（两处说明与原文不符）**：第二栏公民之妻"登记的性质"改为"政府认可居住、品格与足够的马来语知识后……有权登记"，来源加 SRC-501 s.2(a)；结果页与对比页说明改为"在本工具评估的路径中，修正案只改变归化与登记为公民的条件"。测试：E: the new Malay requirement…（entitlement 断言）；W: the notice limits the change to the routes assessed…。
- **问题 4（分享携带两栏都不用的答案）**：马来语自评对公民之妻登记只在该路径不在审时询问（字段表的 `reads` 加 `unlessPending`，显隐范围 `MyScope` 加所选且在审的路径）；只选公民之妻且已在审时，"语言"一节整节不显示，分享信封里没有 `language.malay`。在审题按路径拆开后，分享只保留所选路径的答案。测试：W: a share carries only the pending answers and Malay rating some column reads（审核的两个复现）；W: each pending application question shows for its own route only…；回读用例 "a pending answer is not a yes or no"。
- **风险**：申请人可能未满 18 岁（生日未填或未满 18）时，第二栏公民之妻的获批后说明也给出新 Art. 18(1a) 的宣誓提示（来源加 s.5）。测试：E: a wife who may be under 18 is told about the new oath (review153-1 risk)。
- **建议**：结果页与对比页说明、保留条款说明都写明"本栏假设各条同日生效（修正案允许各条分别指定生效日）"。

### 2. 怎么验证的

- 新测试先在旧实现上运行：引擎 10 项失败；web 把五个页面文件临时换回上一提交后运行，9 项失败；恢复后全部通过。
- 现行规则一栏：同一临时脚本对 3000 组随机请求、中英两种语言跑 `evaluateMalaysiaFull`，输出的 SHA-256 与任务开始时相同（`127c4edc…`）；web 用例"the result shows the current rules and the Act A1752 column…"仍逐条比较第一栏与引擎输出。
- 完整门禁由统筹在本机运行，`lint`、`typecheck`、`test` 均退出 0。
- E2E 由统筹运行。该轮新增的 E2E 覆盖归化在审题答“是”时出现递交日，改回“否”时递交日消失。

### 3. 没做或没验证的（评估边界）

- s.5 的宣誓义务按登记时的年龄适用：子女登记一律提示；公民之妻只在可能未满 18 岁时提示；归化不涉及（Art. 19 的申请人至少 18 岁）。
- s.9（Art. 26A：父母放弃或被褫夺国籍时，未成年登记子女可被褫夺的年龄范围由 21 改为 18）与 s.11 的派生子女情形未建模。SRC-501 s.11(a)(iii) p7 新增的附表二第二部分 s.3(3) 针对在联邦境外出生、父母一方依同部分 s.1(c) 取得公民身份且该父母不在联邦居住的子女。该子女不依法取得公民身份，该父母可以为子女申请登记。
- 递交日只核对不晚于模拟日期；没有核对它是否早于修正案生效日（生效日未定），按"现在仍在审理"的问法视为生效前已递交。
- 截图没有重拍（页面结构未变，只改了文案与问卷题目）。

### 4. 发现与建议

- 无新增。

## 审核修正（review153-2）

### 1. 做了什么（建议的 commit）

- **2088 · `Fix: 修正马来西亚修正案栏的判定与双语说明（review153-2）`**

  文件包括 `packages/engine/src/malaysia-full-amendment.ts`、`packages/engine/src/malaysia-full-citizenship.ts`、`packages/engine/test/malaysia-amendment.test.ts`、`apps/web/app/malaysia/simulate/evidence-fields.tsx`、`apps/web/i18n/countries/malaysia-form.ts`、`apps/web/i18n/countries/malaysia.ts`、`apps/web/lib/malaysia-policy.ts`、`apps/web/test/malaysia.test.tsx`、`PROGRESS.md`（2088）。

  1. 在审子女登记和公民之妻登记的宣誓按登记时年龄判断。未满 18 岁时已递交、实际登记年龄未定且答不愿宣誓时，按届时年龄给出条件式说明并显示 `UNKNOWN`。申请日年龄及居住年限继续按原递交日核对。来源为 SRC-500 Art. 18(1) p42、SRC-501 s.12(2) p8。
  2. 缺答是否在审时，第二栏的申请日条件与年限为 `UNKNOWN`。回归用例使用 `origin/main` 的编码器生成的 21 岁子女登记旧链接，验证缺答为 `UNKNOWN`，补填 19 岁时递交且仍在审为 `MET`，明确无在审申请为 `NOT_MET`。三种情况下现行栏相同。来源为 SRC-501 s.12(1)–(2) p8、s.2(b) p4。
  3. 明确无在审申请的 19 岁子女，PD-510 说明分别显示修正后超龄、无可申请日期，以及未修正条文下的具体日期。合并的年限结果仍为 `UNKNOWN`。来源为 SRC-501 s.2(b) p4、s.12(1) p8。
  4. 修正案参数表把公民之妻的褫夺期限改为自以登记取得公民身份之日起算。现行法律参数表继续显示从结婚日起算。两栏数值取原有 policy-data 参数。来源为 SRC-501 s.8 p6、SRC-500 Art. 26(2) p54。
  5. 公民之妻问卷说明马来语自评供模拟器记录，并提示官方评估方式尚未公布。第二栏该条件按 PD-511 继续为 `UNKNOWN`。来源为 SRC-501 s.2(a)(iii) p4。

- **2089 · `Docs: 补齐马来西亚修正案审核来源与验收记录（review153-2）`**

  文件包括 `docs/SOURCES.md`、`docs/pending-details.md`、`docs/tasks/reports/153-my-reform-column.md`、`PROGRESS.md`（2089）。按 SRC-501 s.11(a)(iii) p7 收窄 s.3(3) 对派生子女的说明，更新 PD-510、PD-511，并按统筹提供的实际执行状态更新第一轮验收记录。

### 2. 怎么验证的

- 新增回归用例在旧实现上重现五个问题，引擎 4 项、web 5 项按预期失败。
- `pdftotext` 核对 SRC-500 pp.42、54 与 SRC-501 pp.4、6–8，`shasum -a 256` 核对两份快照，结果与来源登记一致。
- 在 `origin/main` 的归档副本编码并回读合成旧链接，与本分支回读后的完整现行栏逐字段比较，中英文 2 项均通过。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出 0。共 9,980 项测试通过，1 项跳过。新增回归用例全部通过。
- `pnpm build` 退出 0，生成 84 个静态页面。
- `git diff --check` 与 `node scripts/check-sensitive.mjs --all` 通过。

### 3. 没做或没验证的

- 浏览器验收与 E2E 由统筹运行，Git 提交由统筹代办。

### 4. 发现与建议

- 附表二第二部分 s.3(3) 的派生子女情形，仅修正来源登记与报告中的范围说明。

## 审核修正（review153-3）

### 1. 做了什么（建议的 commit）

**2090 · `Fix: 按原递交日核对在审申请并保留一致结论（review153-3）`**

文件包括 `packages/engine/src/malaysia-full-amendment.ts`、`packages/engine/src/malaysia-full-citizenship.ts`、`packages/engine/src/malaysia-full-shared.ts`、`packages/engine/test/malaysia-amendment.test.ts`、`apps/web/i18n/countries/malaysia.ts`、`apps/web/lib/malaysia-module.ts`、`apps/web/test/malaysia.test.tsx`、`docs/pending-details.md`、`docs/tasks/reports/153-my-reform-column.md`、`PROGRESS.md`。

1. 公民子女与公民之妻在模拟日仍待登记时，以模拟日作为登记年龄的下界。未成年时递交、模拟日已到宣誓年龄且不愿宣誓的，两条路径均为 `NOT_MET`。若仍可能在门槛前登记，则保留条件式说明。也按登记年龄核对新 Art. 18(1a) 的获批后提示。依据 SRC-500 Art. 18(1) p42、SRC-501 s.5 p4。
2. 缺答是否在审时，核对修正条文、未修正条文和旧法下的在审申请三种情形。保留 21 岁子女旧链接缺答为 `UNKNOWN` 的用例，新增 17 岁归化旧链接，其年龄和整条路径在三种情形均为 `NOT_MET`。答在审但缺原递交日时，检查到模拟日为止的可能递交日。子女尚低于旧法年龄上限时，年龄条件仍可判 `MET`。居住检查允许较早时满足、后来因离境而不再满足。归化须能在同一日满足年龄和居住年限。时间状态一致时可给出状态，具体日期也一致时才显示日期。更新 PD-510。依据 SRC-501 s.12(1)–(2) p8、s.2(b) p4、s.6(a) p5，SRC-500 Art. 15(2) p39、Art. 19(1) p44、Art. 19(3) p46、附表二第三部分 s.20 pp.372–373。
3. 在审申请的年龄与居住条件显示原递交日。原递交日居住期不足的公民之妻，时间条件为 `NOT_MET`，省略新申请的未来达标日期及预测假设。结果页和对比页的中英文总说明补明原递交日的用法。依据 SRC-500 Art. 15(1)(a) p39、Art. 19(1) p44、Art. 19(3) p46，SRC-501 s.12(2) p8。

### 2. 怎么验证的

- 先在旧实现运行 `VITEST_MAX_WORKERS=4 pnpm --filter @uk-immigration/engine test test/malaysia-amendment.test.ts`，七条新预期失败并复现审核问题。
- `pdftotext` 核对 SRC-500 的 Art. 15、18、19、SRC-501 的 s.12，`shasum -a 256` 核对两份快照与来源登记一致。
- 用 `git archive HEAD` 取改动前的引擎，逐字段比较 288 组中英文现行法律输出，全部一致。中英文旧链接用例也逐字段核对补答前后的现行栏。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出 0。仓库合计 9,988 项测试通过，1 项跳过。
- `pnpm build` 退出 0，生成 84 个静态页面。 `git diff --check` 与 `node scripts/check-sensitive.mjs --all` 通过。

### 3. 没做或没验证的

- 浏览器验收与 E2E 由统筹运行，Git 提交由统筹代办。

### 4. 发现与建议

- SRC-501 s.11(a)(iii) p7 的境外出生派生子女登记仍在评估范围外。

## 审核修正（review153-4）

### 1. 做了什么

建议的 commit 为 `Fix: 修正马来西亚登记宣誓判定与递交日提示（review153-4）`，对应 `PROGRESS.md` 第 2091 项。

- 引擎与回归测试包括 `packages/engine/src/malaysia-full-amendment.ts`、`packages/engine/src/malaysia-full-citizenship.ts`、`packages/engine/test/malaysia-amendment.test.ts`。
- 问卷与记录包括 `apps/web/i18n/countries/malaysia-form.ts`、`docs/pending-details.md`、`docs/tasks/reports/153-my-reform-column.md`、`PROGRESS.md`。

修正案栏的新申请、在审和缺答情形统一按登记年龄判断先宣誓条件。确认届时已达门槛时按宣誓意愿核对。结果随登记日变化时给 `UNKNOWN`，并说明登记时满 18 岁与未满 18 岁的处理。门槛沿用 `packages/policy-data`。双语递交日提示说明，留空时只在所有可能递交日结论一致的情况下给出确定结果。依据 SRC-500 Art. 18(1) p42、SRC-501 s.12(1)–(2) p8。

### 2. 怎么验证的

- 核对 SRC-500 Art. 18(1)、SRC-501 s.5 与 s.12、SRC-515 的 “How can I expedite my citizenship application?”，三份快照的 SHA-256 均与 `docs/SOURCES.md` 一致。
- 九格表覆盖三种在审答案与三种递交年龄，并逐格核对现行栏。旧实现复现两项新申请误判，另有四格缺少 PD-416。修正后九格通过。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出 0，共 9,997 项测试通过，1 项跳过。
- `pnpm --filter @uk-immigration/engine build && pnpm --filter web build` 退出 0，Web 生成 84 个静态页面。`git diff --check` 与 `node scripts/check-sensitive.mjs --all` 通过。

### 3. 没做或没验证的

- 浏览器验收与 E2E 由统筹运行，Git 提交由统筹代办。

### 4. 发现与建议

- 官方资料未给出最晚登记日。以现有输入，即使递交时离 18 岁还远，也无法确定届时仍未满 18 岁。此情形已登记到 PD-416。
- SRC-501 s.11(a)(iii) p7 的境外出生派生子女登记仍在评估范围外。

## 审核修正（review153-5）

### 1. 做了什么

建议的 commit 为 `Fix: 修正马来西亚在审申请的保留条款日期边界（review153-5）`，对应 `PROGRESS.md` 第 2092 项。

- 引擎与回归测试包括 `packages/engine/src/index.ts`、`packages/engine/src/malaysia-full-amendment.ts`、`packages/engine/src/malaysia-full-citizenship.ts`、`packages/engine/src/malaysia-full-shared.ts`、`packages/engine/test/malaysia-amendment.test.ts`。
- 网页与记录包括 `apps/web/lib/malaysia-fields.ts`、`apps/web/i18n/countries/malaysia-form.ts`、`apps/web/i18n/countries/malaysia.ts`、`apps/web/test/malaysia.test.tsx`、`docs/pending-details.md`、`docs/tasks/reports/153-my-reform-column.md`、`PROGRESS.md`。

依据 SRC-501 s.1(2) p3、s.12(2) p8，修正案栏假设模拟日已生效，原递交日严格早于模拟日且仍在审的申请按原递交日评估。模拟日当天或之后递交的按新申请评估，双语说明写明原因。问卷的马来语题、草稿与分享回读、对比页共用日期判断。缺原递交日时，保留条款的候选日期也截止于模拟日前。实际生效日仍为 `UNKNOWN`（PD-417），新申请继续比较 s.12(1) 的两种读法（PD-510）。

九格在审样本改为模拟日前递交。新增子女登记与公民之妻同日递交单测（SRC-501 s.2(a)(iii)–(b) p4），以及双语网页回归。子女在满 18 岁前一周递交新申请且不愿宣誓时，申请年龄为 `MET`，登记前宣誓为 `UNKNOWN`，结果列出 PD-416（SRC-500 Art. 18(1) p42）。

### 2. 怎么验证的

- 用 `pdftotext` 核对 SRC-501 s.1(2)、s.2、s.12 和 SRC-500 Art. 18(1)，两份快照的 SHA-256 均与 `docs/SOURCES.md` 一致。
- 旧实现复现两个引擎和两个双语网页日期边界失败。回归用例逐字段核对现行法律栏，并验证同日及更晚递交的公民之妻登记显示马来语条件，模拟日前递交仍适用保留条款。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出 0，共 10,004 项测试通过，1 项跳过。
- `pnpm --filter @uk-immigration/engine build && pnpm --filter web build` 退出 0，Web 生成 84 个静态页面。`git diff --check` 与 `node scripts/check-sensitive.mjs --all` 通过。

### 3. 没做或没验证的

- 浏览器验收、E2E 和 Git 提交由统筹执行。

### 4. 发现与建议

- SRC-501 s.11(a)(iii) p7 的境外出生派生子女登记仍在评估范围外。
