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
