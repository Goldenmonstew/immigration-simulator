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
- 实现：模拟日在 2025-12-24 或之后时，四条入籍路径都有 `DE-C53-bar`。没有撤回或认定为满足；未回答、或选了撤回或认定但没填日期为 `UNKNOWN`；期满按 BGB § 187 Abs. 1、§ 188 Abs. 2 计（事件当天不计，到 10 年后的对应日届满），次日起可以递交，递交日（未填时用模拟日）在期内为不满足，说明里给出可以递交的日期。撤回在 2025-12-24 前已不可撤销、或认定日早于 2025-12-24 的为 `UNKNOWN`（PD-156）。模拟日早于 2025-12-24 不检查这一项。
- 与调研摘要的差异：摘要说"欺诈认定那一类从哪天起算，BMI 函没写"。BMI 函没能从官方渠道取得；官方的议会材料 BT-Drs. 21/3079 p12 写明了两类的起算点，按它实现。真正没有官方答案的是生效前已不可撤销的撤回算不算，登记为 PD-156。摘要的其余部分（生效日、四条路径、Nr. 364 第 3 条、Nr. 49 更正）与原文一致；Nr. 49 更正的内容是给 Nr. 2 加"故意"。
- 测试（`packages/engine/test/germany-citizenship.test.ts`，`§ 35a StAG ten-year naturalisation bar`）：`no withdrawal or finding meets it; unanswered stays open`、`ten years from the day after the withdrawal became final or the finding was made (BGB §§ 187–188)`、`events before 2025-12-24 are open questions (PD-156)`、`not checked before § 35a was in force`、`applies to all four naturalisation routes and decides the pathway`。

### 规则二：AufenthG § 9b Abs. 1 Satz 5（SRC-100、SRC-438）

- 原文：在德获国际保护者在其他成员国被发现、按当地适用的法律在那里没有居留权的，出境中断 § 9a Abs. 2 Satz 1 Nr. 1 的计时，这段时间不计入总时长。BGBl. 2026 I Nr. 111 第 2 条第 3 项插入，第 13 条第 2 款定于 2026-06-12 施行，没有过渡条款。现行汇编（SRC-100 快照）已含这一句。
- 实现：只在出境时已有庇护或难民许可、辅助保护许可，且出境标明"被发现"时适用；对递交日在 2026-06-12 或之后的日期，计时在这次出境中断、从返回日重新起算（出入境当天按在德国计，PD-120 的约定）。离境日早于 2026-06-12 的这类出境按中断给出确定日期，不中断的日期另列为条件读法，模拟日只在不中断时满足的输出 `UNKNOWN` 并列出 PD-157。递交日早于 2026-06-12 的不适用。定居许可与入籍不受影响。希腊的做法（未回答且可能影响结果时 `UNKNOWN`）没有照搬：德国问卷以前没有这一题，未标明按没有被发现处理，旧草稿、旧分享与已上线游戏的含义不变；这一点写在 PD-157 与问卷题目里。
- 与调研摘要的差异：没有实质差异；补充了没有过渡条款、只限"在德获国际保护"两点（PD-157）。
- 测试（`packages/engine/test/germany.test.ts`，`found in another member state without a right of residence (§ 9b Abs. 1 Satz 5)`）：`from 2026-06-12 the count starts again on return`、`only for international protection; not for settlement or naturalisation`、`not applied to an application before 2026-06-12`、`a trip before 2026-06-12 is uncertain (no transitional rule, PD-157)`。

### 第 3 项：SRC-100 备注

- 原备注说 Nr. 318、Nr. 221"按元数据不涉及本试点的时间规则"、原文未存档。核对 SRC-438 已存的原刊：Nr. 221 第 1 条第 3 项把 § 51 Abs. 1 Nr. 8 改为 Nr. 8、Nr. 9，新增"外国人管理局撤回对认领父子关系的同意、许可源于子女的"失效事由，与原备注不符，已改正；Nr. 318 第 5 条只改管辖与引用，原说法对 Nr. 318 成立。新事由与出境无关，引擎不单独建模，按逐证记录里"没有其他失效事由"的回答处理。

### 页面与旧数据

- 问卷新增题的旧草稿、旧分享：出境行没有新题的，按没有被发现处理，欧盟长期居留结果不变；没有 Sperrfrist 回答的，`DE-C53-bar` 回到未答（`UNKNOWN`），入籍路径相应为待确认。测试：`apps/web/test/germany.test.tsx` 的 `the § 35a bar and the § 9b Abs. 1 Satz 5 trip answer read back; earlier drafts and shares keep their meaning (task 140)`（旧分享回读、待答项存为 `null` 并读回、新回答经分享往返后评估一致）。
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
