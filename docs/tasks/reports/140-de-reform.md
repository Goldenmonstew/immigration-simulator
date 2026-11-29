# 任务 140：德国——改革文件调研查出的规则修正

实现者：Claude Opus 5.5（子 agent）。分支 `fable/140-de-reform`，从 main `f6ad0eed` 起。

## 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| 1620 | `Docs: 登记德国 § 35a Sperrfrist 与 § 9b 中断规则来源` | 新登记 SRC-150：BGBl. 2025 I Nr. 364 第 3 条（p3，插入 § 35a、改 § 33）、第 7 条（p4，公布次日生效；公布日 2025-12-23，即 2025-12-24 生效）；BGBl. 2026 I Nr. 49 更正（p1，§ 35a Satz 1 Nr. 2 加"vorsätzlich"）；BT-Drs. 21/3079 p11–p12 的 § 35a 理由。SRC-101 条目补 § 35a。SRC-100 备注改正：Nr. 221 第 1 条第 3 项新增 § 51 Abs. 1 Nr. 9 失效事由（原刊 p1–p2，2026-07-29 生效，p11），Nr. 318 第 5 条确实不涉及时间规则，三部修改法原刊已在 SRC-438 存档；§ 9b 一条补 Satz 5（Nr. 111 第 2 条第 3 项 p27、第 13 条第 2 款 p40）。登记 PD-156、PD-157。`apps/web/lib/sources.ts` 补 SRC-150 链接。 |
| 1621 | `Feat: 德国参数新增入籍 Sperrfrist 与欧盟长期居留中断规则日期` | `germany-2026-11.ts`：`naturalisationBarYears` 10、`naturalisationBarFrom` 2025-12-24（SRC-150）；`euProtectionFoundFrom` 2026-06-12（SRC-100 § 9b Abs. 1 Satz 5，SRC-438 Nr. 111 Art. 2 Nr. 3、Art. 13 Abs. 2）。 |
| 1622 | `Feat: 德国引擎实现 § 35a 入籍 Sperrfrist 与 § 9b Abs. 1 Satz 5 中断` | 入籍 R07、R08、R16、R17 共用的 `citizenshipChecks` 新增 `DE-C53-bar`（见下文规则一）；`germany.ts` 欧盟长期居留计时实现 Satz 5（见规则二），新增出境字段 `foundWithoutRightElsewhere` 与条件读法 `found`。 |
| 1623 | `Feat: 德国问卷与页面同步 § 35a Sperrfrist 和 § 9b Abs. 1 Satz 5` | 问卷：出境记录每行新增是否题"在德获国际保护的你在其他成员国被发现、在当地没有居留权"；入籍"语言与品行"一节新增 Sperrfrist 组（有无撤回或认定、撤回不可撤销之日或认定之日）。草稿与分享读写出境行的待答是否题（存为 `null`，读回为未答）。政策页登记 `DE-C53-bar`，`DE-C28` 补 Satz 5 来源与 PD-157；对比页把 `DE-C53-bar` 指向日期旋钮。引擎日期字段定名 `eventOn` 以对应问卷字段名。 |
| 1624 | `Feat: 德国游戏角色与旧存档补 § 35a Sperrfrist 回答` | 两名虚构角色写明没有入籍撤回或欺诈认定（`naturalisationBar: { kind: 'none' }`）；`restoreTimeline` 给缺这项回答的旧存档补上同样的值，读档后的评估与新游戏一致。 |
| 1625 | `Docs: 任务 140 报告` | 本报告。 |

### 规则一：StAG § 35a 入籍 Sperrfrist（SRC-150、SRC-101）

- 原文：入籍按 § 35 被不可撤销地撤回（Nr. 1），或国籍机关在入籍程序中认定欺诈、胁迫、行贿或故意作不实或不完整陈述（Nr. 2）的，10 年内不得入籍；认定决定立即执行。BGBl. 2025 I Nr. 364 第 3 条第 2 项插入，2025-12-24 生效，没有过渡条款；BGBl. 2026 I Nr. 49 补上 Nr. 2 的"vorsätzlich"。立法理由（BT-Drs. 21/3079 p12）：Nr. 1 从撤回不可撤销时起算，Nr. 2 从认定决定作出时起算；期内的申请按不合法驳回。
- 实现（初版，已由审核修正 review140-1 替代，现行处理见该节及其后各节）：模拟日在 2025-12-24 或之后时，四条入籍路径都有 `DE-C53-bar`。没有撤回或认定为满足；未回答、或选了撤回或认定但没填日期为 `UNKNOWN`；期满按 BGB § 187 Abs. 1、§ 188 Abs. 2 计（事件当天不计，到 10 年后的对应日届满），次日起可以递交，递交日（未填时用模拟日）在期内为不满足，说明里给出可以递交的日期。撤回在 2025-12-24 前已不可撤销、或认定日早于 2025-12-24 的为 `UNKNOWN`（PD-156）。模拟日早于 2025-12-24 不检查这一项。
- 与调研摘要的差异：摘要说"欺诈认定那一类从哪天起算，BMI 函没写"。BMI 函没能从官方渠道取得；官方的议会材料 BT-Drs. 21/3079 p12 写明了两类的起算点，按它实现。真正没有官方答案的是生效前已不可撤销的撤回算不算，登记为 PD-156。摘要的其余部分（生效日、四条路径、Nr. 364 第 3 条、Nr. 49 更正）与原文一致；Nr. 49 更正的内容是给 Nr. 2 加"故意"。
- 测试（`packages/engine/test/germany-citizenship.test.ts`，`§ 35a StAG ten-year naturalisation bar`）：`no withdrawal or finding meets it; unanswered stays open`、`ten years from the day after the withdrawal became final or the finding was made (BGB §§ 187–188)`、`events before 2025-12-24 are open questions (PD-156)`、`not checked before § 35a was in force`、`applies to all four naturalisation routes and decides the pathway`。

### 规则二：AufenthG § 9b Abs. 1 Satz 5（SRC-100、SRC-438）

- 原文：在德获国际保护者在其他成员国被发现、按当地适用的法律在那里没有居留权的，出境中断 § 9a Abs. 2 Satz 1 Nr. 1 的计时，这段时间不计入总时长。BGBl. 2026 I Nr. 111 第 2 条第 3 项插入，第 13 条第 2 款定于 2026-06-12 施行，没有过渡条款。现行汇编（SRC-100 快照）已含这一句。
- 实现（初版，已由审核修正 review140-1 替代，现行处理见该节及其后各节）：只在出境时已有庇护或难民许可、辅助保护许可，且出境标明"被发现"时适用；对递交日在 2026-06-12 或之后的日期，计时在这次出境中断、从返回日重新起算（出入境当天按在德国计，PD-120 的约定）。离境日早于 2026-06-12 的这类出境按中断给出确定日期，不中断的日期另列为条件读法，模拟日只在不中断时满足的输出 `UNKNOWN` 并列出 PD-157。递交日早于 2026-06-12 的不适用。定居许可与入籍不受影响。希腊的做法（未回答且可能影响结果时 `UNKNOWN`）没有照搬：德国问卷以前没有这一题，未标明按没有被发现处理，旧草稿、旧分享与已上线游戏的含义不变；这一点写在 PD-157 与问卷题目里。
- 与调研摘要的差异：没有实质差异；补充了没有过渡条款、只限"在德获国际保护"两点（PD-157）。
- 测试（`packages/engine/test/germany.test.ts`，`found in another member state without a right of residence (§ 9b Abs. 1 Satz 5)`）：`from 2026-06-12 the count starts again on return`、`only for international protection; not for settlement or naturalisation`、`not applied to an application before 2026-06-12`、`a trip before 2026-06-12 is uncertain (no transitional rule, PD-157)`。

### 第 3 项：SRC-100 备注

- 原备注说 Nr. 318、Nr. 221"按元数据不涉及本试点的时间规则"、原文未存档。核对 SRC-438 已存的原刊：Nr. 221 第 1 条第 3 项把 § 51 Abs. 1 Nr. 8 改为 Nr. 8、Nr. 9，新增"外国人管理局撤回对认领父子关系的同意、许可源于子女的"失效事由，与原备注不符，已改正；Nr. 318 第 5 条只改管辖与引用，原说法对 Nr. 318 成立。新事由与出境无关，引擎不单独建模，按逐证记录里"没有其他失效事由"的回答处理。

### 页面与旧数据

- 问卷新增题的旧草稿、旧分享（初版，出境缺答的处理已由审核修正 review140-1 替代，见该节问题 5）：出境行没有新题的，按没有被发现处理，欧盟长期居留结果不变；没有 Sperrfrist 回答的，`DE-C53-bar` 回到未答（`UNKNOWN`），入籍路径相应为待确认。测试：`apps/web/test/germany.test.tsx` 的 `the § 35a bar and the § 9b Abs. 1 Satz 5 trip answer read back; earlier drafts and shares keep their meaning (task 140)`（旧分享回读、待答项存为 `null` 并读回、新回答经分享往返后评估一致）。
- 游戏：新游戏与读档后的旧存档都带"没有撤回或认定"，入籍栏评估与改动前一致；结局链接草稿在结果页回读与游戏内评估一致。测试：`packages/game/test/de-pack.test.ts` 的 `a save from before the § 35a question is restored with no withdrawal or finding, as a new game (task 140)`；`apps/web/test/germany-game.test.tsx` 的 `a %s save from before the § 35a question continues with no bar and reopens the same assessment (task 140)`（两名角色，经 `reopen` 比对结果页）。

## 2. 怎么验证的

- 每条规则先写测试并确认失败，再改代码：engine 的 § 35a 五项、§ 9b Satz 5 四项，web 的读回测试，game 与 web 的旧存档测试（改 game 前 `the ending link opens after a Blue Card extension is filed and naturalisation follows` 因入籍栏变为待确认而失败，补角色回答后通过）。
- 来源：三份新快照用 `pdfinfo` 核对页数（4、1、16 页），用 `pdftotext -f/-l` 按物理页核对定位；SHA-256 与下载文件一致。Nr. 111、Nr. 221、Nr. 318 用 SRC-438 已存的原刊逐页核对；现行汇编 SRC-100 已含 § 9b Abs. 1 Satz 5 与 § 51 Abs. 1 Nr. 9，SRC-101 已含更正后的 § 35a。
- 完整验收 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build` 退出码 0：error-report 3 项、policy-data 23 项、engine 6183 项（1 项跳过）、game 1617 项、web 1383 项、`scripts/` 28 项通过，构建生成 `apps/web/out`。英国平衡测试没有超时。
- e2e：确认 4510 端口空闲后 `cd apps/e2e && E2E_PORT=4510 npx playwright test tests/germany.spec.ts tests/germany-game.spec.ts --project=desktop --reporter=line`，7 项通过；服务由 Playwright 启停，跑完端口无监听，已删除 `apps/e2e/test-results`。

## 3. 没做或没验证的

- BMI 2026-05-15 致各州国籍机关的执行函：bmi.bund.de 对脚本请求返回 400，官方的 BMI、verwaltungsvorschriften-im-internet.de 与 Bundestag 文件库都没检索到，只在民间数据库见到，按 brief 未使用、未存档。其中若有对生效前撤回的说明，可在官方渠道取得后再处理 PD-156。
- § 51 Abs. 1 Nr. 9（撤回父子关系同意导致失效）不单独建模。
- Sperrfrist 尚未届满时，入籍路径显示为不满足，可递交日写在该项说明里，没有做成路径的最早日期。
- 同一天往返或只隔一夜的"被发现"出境，按 PD-120 的约定没有在境外的日子，不会中断计时。
- 没有在浏览器里做视觉验收（问卷新题的排版），留给 Fable。

## 4. 发现与建议（范围外，不实现）

- SRC 与 PD 编号：本分支用 SRC-150（空档 128–199 中）与 PD-156、PD-157（德国 PD-155 后的空档），以减少与并行的其他改革分支（141、142、147，都从 SRC-540、PD-434 之后起号）冲突；合并时请核对一次。
- 问卷新增的出境题对所有出境行都显示（行内无法得知许可种类），题目写明只适用于在德获国际保护者；如需更精确，可按许可记录决定是否显示。

## 审核修正（review140-1）

### 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| 1626 | `Fix: § 35a 分开判断禁入期与期内递交（review140-1）` | 问题 1。`DE-C53-bar` 改为分情形判断：模拟日在 Sperrfrist 内（事件日至 10 年后的对应日）时入籍不能获准，不论何时递交（§ 35a Satz 1"Die Einbürgerung ist … ausgeschlossen"），说明写"到某日都不能获准"；期满后，申请在期内递交的按不合法驳回（BT-Drs. 21/3079 p12），在期满后递交的满足，在触发决定之前递交的条文和理由都没写，输出 `UNKNOWN`（PD-156）。决定日期晚于模拟日的按尚未作出处理。缺答的 PD 改为 PD-156，与安全审查的 PD-345 脱钩。 |
| 1627 | `Fix: § 9b Abs. 1 Satz 5 的中断事件、保护范围与缺答处理（review140-1）` | 问题 3：中断改为在返回日重新起算，不再依赖完整的境外日，当日往返与过夜的出境也中断（PD-120 的计天约定不变）。问题 4：国际保护按 § 2 Abs. 13（资格指令下的难民或辅助保护）判断；辅助保护许可直接适用，庇护或难民许可看新字段 `internationalProtection`，为否（只按《基本法》第 16a 条获庇护）不适用，未说明的按不确定处理。问题 5：出境没有回答（含旧草稿、旧分享）、保护依据未说明、或离境早于 2026-06-12 的出境，按中断给出确定日期，不中断的日期作为条件读法另列，模拟日只在不中断时满足的输出 `UNKNOWN`（PD-157）；明确回答"否"的照原计时。问题 6：时间检查写明哪次出境按 Satz 5 中断；完整结果的 `DE-C28` 在涉及 PD-157 时带出底层的两种日期与原因。 |
| 1628 | `Fix: 德国问卷与对比页按正式决定与国际保护范围提问（review140-1）` | 问题 2：两个选项改为直接问是否收到依据 § 35（不可撤销）的撤回决定、依据 § 35a Satz 1 Nr. 2 的正式认定；题目说明按条文列出全部要件（为本人或他人取得入籍、实质要件、作出或使用不实或不完整陈述）。风险 2：日期题改为"最近一次有效决定的日期"。问题 4：许可记录对庇护或难民许可新增"基于难民身份（§ 2 Abs. 13），不只是《基本法》第 16a 条庇护"。问题 6：对比页拨回日期时，晚于对比日的 § 35a 决定按尚未作出处理，不再报"事实晚于模拟日"。政策页 `DE-C28` 补 § 2 Abs. 13，`DE-C53-bar` 只列 PD-156。 |
| 1629 | `Test: 旧游戏结局链接直接回读 § 35a 为待答（review140-1）` | 问题 7。游戏生成的结局链接草稿与问卷分享格式相同，没有可靠的标记区分，不能按角色事实补答；直接打开此前已发出的旧结局链接时，`DE-C53-bar` 回到未答（`UNKNOWN`），入籍栏随之待确认。这是已发出链接的已知变化。旧存档读档后重新生成的链接仍带"没有撤回或认定"，与游戏内评估一致。测试固定这一现状。 |
| 1630 | `Docs: 更新 § 35a 与 § 9b 的来源要点和待定事项（review140-1）` | SRC-100 的 § 9b 一条补 § 2 Abs. 13 的定义；SRC-101 的 § 35a 要件补"作出或使用"；PD-156 增加"触发决定之前已递交的申请"，PD-157 按新的处理改写。 |
| 1631 | `Docs: 任务 140 报告追加审核修正（review140-1）` | 本节。 |

### 2. 怎么验证的

- 每个问题先按复现写回归测试并确认失败，再改代码：
  - 问题 1：`an application made before the event: excluded during the bar, open afterwards`、`an event after the simulation date does not bar it yet`（engine）。
  - 问题 3：`a same-day or overnight trip with a finding also breaks the count`。
  - 问题 4：`asylum under Art. 16a GG alone does not count; an unknown basis is uncertain`。
  - 问题 5：`an unanswered trip is uncertain where it changes the result; an explicit no keeps the count`（engine），web 读回测试中旧分享的 `DE-C28` 改为 `UNKNOWN`、明确"否"仍为 `MET`。
  - 问题 6：`the time check names the trip that broke the count`、`the EU long-term time check carries both readings of a trip under § 9b Abs. 1 Satz 5`（full engine）、`What-if before a § 35a decision shows it as not yet made (review140-1 #6)`（web）。
  - 问题 2 与风险 2：`the § 35a questions ask for the formal decision and the latest event (review140-1 #2, risk 2)`。
  - 问题 7：`an earlier %s ending link opened directly reads the § 35a bar as unanswered`（两名角色；记录现状的测试，改前改后都通过）。
- 完整验收 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build`（含已合入的 main）退出码 0：error-report 3 项、policy-data 67 项、engine 6190 项（1 项跳过）、game 1617 项、web 1387 项、`scripts/` 28 项通过，构建完成；英国平衡测试没有超时。日志用带任务号的文件名，没有与其他任务混写。
- e2e：4510 端口确认空闲后跑 `germany.spec.ts`、`germany-game.spec.ts`（`--project=desktop`），7 项通过；跑完端口无监听，已删除 `apps/e2e/test-results`。

### 3. 没做或没验证的

- 风险 1（未处理，记录在此）：其一，授予国际保护的决定可能早于居留许可的签发，出境恰在两者之间时，引擎以许可开始日判断"出境时已享有保护"，会漏掉这次中断；其二，有保护经历、又按 § 9b Abs. 2 走蓝卡跨国累计的人，完整引擎用 `mobilityTime` 的结果覆盖国内计时，Satz 5 的中断不会进入那条计算。两种组合的适用口径都需要另行核实。
- 问卷的出境题仍对所有出境行显示（行内看不到许可种类），题目写明没有国际保护的可以不填。
- 没有在浏览器里做视觉验收（问卷新题与许可新字段的排版），留给 Fable。

### 4. 发现与建议（范围外，不实现）

- 审核建议"出境新题只在 § 9b 可能适用的路径和身份下显示"需要让出境行读到许可记录，改动跨问卷框架，留待另行安排。

## 审核修正（review140-2）

### 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| 1632 | `Fix: 返德当天按中断后的计时判断（review140-2）` | 问题 1。按 Satz 5 中断的出境在返回日重新起算后，返回日当天的递交也只看重新起算后的计时（`stretch` 在当天重新起算时不再读取前一天的累计）：明确答"是"为未满足并给出重新起算后的最早日期，缺答为 `UNKNOWN`，答"否"照原计时；当天往返与过夜各测一次。建议 1：模拟日之后才出发的出境在时间检查里写成"计划中的出境"，不再说已经中断。 |
| 1633 | `Fix: § 35a 三份来源文件各用自己的链接（review140-2）` | 问题 3。沿用既有的 `SourceRef.url`（单个定位带自己的链接，与 SRC-104 的做法相同），不新增 SRC：`naturalisationBarYears` 的来源拆为 Nr. 364 第 3 条、Nr. 49 更正、BT-Drs. 21/3079 三条，各带自己的官方 URL；`naturalisationBarFrom` 指向 Nr. 364。`sources.ts` 的 SRC-150 仍是登记表第一份文件。 |
| 1634 | `Docs: 任务 140 报告追加审核修正（review140-2）` | 本节。 |

问题 2（已发出的游戏结局链接）：协调员决定不改行为。旧链接没有回答 2025-12-24 起生效的新条件，按当前规则重新评估时，新条件缺答显示待确认是如实的；不能为旧游戏链接而对所有缺答的旧分享默认"没有禁入事由"。存档读档后重新生成的链接与游戏内评估一致。现有固定行为的测试（`an earlier %s ending link opened directly reads the § 35a bar as unanswered`）保留。

### 2. 怎么验证的

- 先写失败的测试再改：`on the day back from a %s trip: yes, no and unanswered`（当天往返、过夜两例，改前"是"为 `MET`）、`a planned trip is described as a future break`（改前说明写已中断）、`the § 35a sources link the law, the correction and the committee report separately on the result and policy pages`（改前 BT-Drs. 与 Nr. 49 的链接打开 Nr. 364 原刊）。
- 完整验收 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build` 退出码 0（日志 `gate-140-r2.log`）：error-report 3 项、policy-data 67 项、engine 6193 项（1 项跳过）、game 1617 项、web 1388 项、`scripts/` 28 项通过，构建完成；英国平衡测试没有超时。
- e2e：4510 端口确认空闲后跑 `germany.spec.ts`、`germany-game.spec.ts`（`--project=desktop`），7 项通过；跑完端口无监听，已删除 `apps/e2e/test-results`。

### 3. 没做或没验证的

- 风险（不改，记录在此）：授予国际保护的决定早于发证、出境恰在两者之间时，按许可开始日判断会漏掉这次中断；兼有国际保护经历与蓝卡跨国累计（§ 9b Abs. 2）的，完整引擎的 `mobilityTime` 可能绕过国内计时的中断。两种组合的适用口径待核实。
- 风险（不改，记录在此）：出境题的采集范围偏宽，只选入籍的用户也能填写，答案随草稿与分享保存；更窄的采集需要让出境行读到路线与许可记录。
- 没有在浏览器里做视觉验收，留给 Fable。

### 4. 发现与建议（范围外，不实现）

- 无新增。

## 审核修正（review140-3）

### 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| 1635 | `Fix: 离境当天的 § 9b Abs. 1 Satz 5 中断为待确认（review140-3）` | 问题 1。条文以符合条件的离境触发中断，递交日就是离境当天时，无法确定递交在离境之前还是之后：明确答"是"或缺答的，`DE-C28` 输出 `UNKNOWN`，说明写明"当天递交与离境的先后会改变结论"，结果摘要把"在离境之前递交"列为条件读法；答"否"照原计时。离境次日到返德前按已中断（未满足），返德当天及之后按重新起算（review140-2）。引擎新增条件读法 `departure`。 |
| 1636 | `Docs: 任务 140 报告追加审核修正（review140-3）` | 本节；规则一、规则二的初版"实现"描述标注已由 review140-1 替代。 |

### 边界表（`date boundaries of a break under § 9b Abs. 1 Satz 5`，42 格）

在德难民身份（基于国际保护）自 2021-05-01 起，5 年已满；出境都在 2026-07-01 离境。"中断"指 `FUTURE`、最早日期为返德日加 5 年。

| 行程 | 日期 | 答"是" | 答"否" | 未答 |
|---|---|---|---|---|
| 多日（07-01 至 07-20） | 离境前一天 06-30 | `MET` | `MET` | `MET` |
| | 离境当天 07-01 | `UNKNOWN` | `MET` | `UNKNOWN` |
| | 离境次日 07-02 | 中断 | `MET` | `UNKNOWN` |
| | 境外期间 07-10 | 中断 | `MET` | `UNKNOWN` |
| | 返德前一天 07-19 | 中断 | `MET` | `UNKNOWN` |
| | 返德当天 07-20 | 中断 | `MET` | `UNKNOWN` |
| | 返德次日 07-21 | 中断 | `MET` | `UNKNOWN` |
| 过夜（07-01 至 07-02） | 离境前一天 06-30 | `MET` | `MET` | `MET` |
| | 离境当天（即返德前一天）07-01 | `UNKNOWN` | `MET` | `UNKNOWN` |
| | 返德当天（即离境次日）07-02 | 中断 | `MET` | `UNKNOWN` |
| | 返德次日 07-03 | 中断 | `MET` | `UNKNOWN` |
| 当天往返（07-01） | 离境前一天 06-30 | `MET` | `MET` | `MET` |
| | 离境即返德当天 07-01 | 中断 | `MET` | `UNKNOWN` |
| | 返德次日 07-02 | 中断 | `MET` | `UNKNOWN` |

当天往返时离境日与返德日是同一天，答"是"按返德当天的规则处理，即已中断并从当天重新起算（递交时人已回到德国）。离境当天答"是"或未答的格同时检查说明含"先后"。

### 2. 怎么验证的

- 先写表驱动测试，确认只有离境当天的 4 格（多日、过夜各"是"和"未答"）失败，其余 38 格通过；改代码后 42 格全部通过。
- 完整验收 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build` 退出码 0（日志 `gate-140-r3.log`）：error-report 3 项、policy-data 67 项、engine 6235 项（1 项跳过）、game 1617 项、web 1388 项、`scripts/` 28 项通过，构建完成；英国平衡测试没有超时。
- e2e：4510 端口确认空闲后跑 `germany.spec.ts`、`germany-game.spec.ts`（`--project=desktop`），7 项通过；跑完端口无监听，已删除 `apps/e2e/test-results`。

### 3. 没做或没验证的

- 第二轮记录的三条风险不变（保护授予与发证之间的出境、与蓝卡跨国累计叠加、出境题采集范围偏宽）。
- 没有在浏览器里做视觉验收，留给 Fable。

### 4. 发现与建议（范围外，不实现）

- 无新增。

## 审核修正（review140-4）

第四轮审核结论为通过，没有问题。按审核建议做了一处展示改动：

| PROGRESS | commit | 内容 |
|---|---|---|
| 1637 | `Fix: 离境当天的完整结果显示两种日期（review140-4）` | 离境当天输出 `UNKNOWN` 时，完整结果（及共用它的对比页）的 `DE-C28` 说明附上底层引擎的摘要，同时给出"在离境之前递交"的条件日期与中断后重新起算的预测日期；此前只在带 PD-157 时附摘要。不改判定。测试 `on the day of leaving the EU long-term time check shows both dates`（2026-07-01 离境、07-20 返德、答"是"：条件日期 2026-07-01，预测日期 2031-07-20），改前失败。 |
| 1638 | `Docs: 任务 140 报告收尾（review140-4）` | 本节；"页面与旧数据"的初版描述标注已被替代。 |

验证：`pnpm lint`、`pnpm typecheck` 通过；按包脚本的超时设置跑 engine（6236 项，1 项跳过）、game（1617 项）、web（1388 项）测试全部通过；重新构建 web 后跑德国两份 e2e（端口 4510），7 项通过，跑完端口无监听，已删除 `apps/e2e/test-results`。

第四轮通过。
