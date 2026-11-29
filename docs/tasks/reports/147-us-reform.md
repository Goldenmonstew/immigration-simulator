# 任务 147：美国——改革文件调研查出的规则修正

实现者：Claude Opus 5.5（子 agent）。分支 `fable/147-us-reform`。

## 原文出处与核对

- Proclamation 10998 of December 16, 2025，*Restricting and Limiting the Entry of Foreign Nationals To Protect the Security of the United States*，90 FR 59717–59729（FR Doc. 2025-23570，2025-12-19 公布）。登记为 SRC-280。
  - govinfo 官方 PDF：<https://www.govinfo.gov/content/pkg/FR-2025-12-19/pdf/2025-23570.pdf>（13 页，物理页 p<N> = 90 FR 59716+N）
  - Federal Register 全文 HTML：<https://www.federalregister.gov/documents/full_text/html/2025/12/19/2025-23570.html>
  - 两份都用命令行 GET 直接取得（HTTP 200），没有用 travel.state.gov 或二手来源。
- 2026-11-29 用 Federal Register API 按 "10998" 检索 2025-12-20 之后的文件：只有国务院授权通知与难民名额决定，没有修改本公告的总统文件。

### 与调研摘要的差异

| 摘要 | 原文 | 处理 |
|---|---|---|
| 2026-01-01 起暂停 39 国国民以移民身份入境 | 一致。§10 p12 生效时间为 2026-01-01 美东 0:01；§§2–5 p6–p10 合计 39 国（全部暂停 19 国、部分暂停 20 国），全部与部分暂停都暂停以移民身份入境。另有一类摘要没提：本次使用巴勒斯坦权力机构签发或背书的旅行证件赴美者（§4(h)(ii) p8）同样全部暂停。 | 国别清单与 PA 证件都放进 `entrySuspension` 参数；问卷说明中写明本次使用 PA 证件赴美的也选"是"（review147-4 起中文由"持有"改为"本次使用"）。 |
| 家属移民签证不再整体例外 | 一致。序言 p3 写明亲属移民签证不再作为宽泛的类别例外；§6(c) p11 以新例外取代 Proclamation 10949 §4(b)。 | 直系亲属不再豁免，测试固定。 |
| 例外情形 | §6(b) p10–p11 只剩六类：永久居民；持非受限国护照的双重国籍者；A、C-2/3、G、NATO 非移民签证；大型体育赛事运动员；8 U.S.C. 1101(a)(27)(D) 美国政府雇员 SIV；伊朗受迫害的少数族裔与宗教少数群体移民签证。§6(d)–(f) 为个案国家利益例外。原 10949 的收养、阿富汗 SIV 例外不再列出。 | 初版只建模了四类，把大型体育赛事类误归为非移民情形；review147-1 起问卷说明逐项列出 §6(b)(i)–(vi)、§6(d)–(f)、§8(c)–(d)，只问是否有适用例外（见审核修正一节）。 |
| 原文没写清的情形 | §6(a) p10 只适用于生效日身处境外且没有有效签证者，没写生效时已在美国境内或持有效签证、后来另办领馆移民签证的人是否适用，也没写"有效签证"是否含非移民签证。 | 选此情形输出 `UNKNOWN`，登记 PD-235。 |
| 境内调整身份不受影响 | 公告按 INA 212(f) 限制"入境"，§6(a) 也以身处境外为前提，没有提到境内调整身份。 | 境内调整身份（及难民、庇护转永居）不加这项检查。 |

## 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| 1760 | `Docs: 登记美国 Proclamation 10998 入境暂停原文与未定细节` | `docs/SOURCES.md` 登记 SRC-280（官方 URL、两份快照的 SHA-256、物理页换算、§§1–10 定位与国别清单），`docs/pending-details.md` 新增"美国入境暂停公告（任务 147）"一节：PD-235（生效日在美或持有效签证者此后申请移民签证）、PD-236（公告此前与此后的版本，Proclamation 10949 期间未建模）。编号选在空档：SRC-280 在美国 SRC-290 段之前，PD-235/236 在 PD-234 与 PD-240 之间，避开其他并行分支可能接着最大值往后编的号。 |
| 1761 | `Feat: 美国参数加 Proclamation 10998 入境暂停国别与生效日` | `packages/policy-data/src/parameters/united-states-2026-11.ts`：来源 `entrySuspension`（SRC-280 §§2–6、8(c)–(d)、10，90 FR 59721–59728；SRC-311 8 U.S.C. 1182(f)），参数 `entrySuspension`（`effective: '2026-01-01'`，`full` 19 国、`partial` 20 国、`travelDocuments: ['Palestinian Authority']`）。 |
| 1762 | `Feat: 美国领馆移民签证加 Proclamation 10998 入境暂停检查` | 引擎 `UsAdmissionAnswers` 加 `entrySuspensionCovered?: boolean` 与 `entrySuspensionException?`（`none`、`other-passport`、`us-government-siv`、`iran-minority`、`national-interest`、`in-us-or-visa-at-effective-date`）。`admission.ts` 的领馆分支加 `US-ENTRY-SUSPENSION`：不在名单内为满足；在名单内且无例外为不满足；四类例外为满足；未答或生效日情形为 `UNKNOWN`（后者带 PD-235）。只影响签证核准（`filingStatus: 'NOT_APPLICABLE'`），NVC 递件照常。裁决日（未填时为模拟日）早于生效日时 `applicable: false`，沿用旧规则。亲属、职业（含 EB-5、Gold Card）与"调整身份或领馆移民签证"三条路径的领馆分支都经过这项检查。 |
| 1763 | `Feat: 美国问卷与政策页加 Proclamation 10998 入境暂停` | 问卷"调整身份或领馆程序"一步，领馆办理时加两问：是否为公告所列国家的国民（说明里列出 39 国与 PA 证件），选"是"时再问适用的例外。政策页：规则目录多出 `US-ENTRY-SUSPENSION`（含 PD-235），参数表显示国别清单，变更记录加 2026-01-01 一条，`lib/sources.ts` 加 SRC-280 链接。 |
| 1764 | `Docs: 任务 147 报告` | 本报告。 |

### 问法与理由（国籍属敏感个人信息）

- 只问"是否为公告所列国家的国民（或本次使用 PA 证件赴美）"，是／否／不清楚三选，不问、不存具体国籍。判断这条规则只需要知道是否在名单内：全部暂停与部分暂停对移民签证的效果相同，所以名单内的国家不需要再区分。
- 只在领馆办理移民签证时问；境内调整身份、入籍、返美等路径不显示，答案也不进入评估（`activeAnswers` 会剪掉未显示问题的答案）。
- 例外一问只在答"是"时出现，选项只覆盖原文对移民签证有意义的例外与 PD-235 的情形。
- 问题说明写明：只问是否属于名单、不记录具体国籍；答案只保存在本机和用户自己复制的分享链接里。网站没有任何答案上报：`lib/report.ts` 的错误上报只发错误类型与代码位置，反馈链接不带答案。

### 旧草稿、旧分享链接与游戏

- 两个新字段都是选填。旧草稿与旧分享链接（包括已完成的领馆案）照常打开，新问题按未答处理，入境暂停一项为 `UNKNOWN`，其他结论不变；测试 `the entry suspension question asks only about the list and old drafts read it as unanswered (task 147)` 覆盖。
- 美国游戏的两名角色只走 `US-CONDITIONS`、`US-TRAVEL`、`US-SPOUSE`、`US-NATURALIZATION`（均为已有绿卡的情形），从不进入领馆移民签证分支，游戏的评估与结局链接草稿都不受影响，已上线存档照常可读；`packages/game/src/packs/us/` 与 `apps/web/app/united-states/game/` 没有改动。

## 2. 怎么验证的

- 先写测试再改代码。引擎（`packages/engine/test/united-states-full.test.ts`，`task 147 Proclamation 10998 entry suspension`）：
  - `lists 39 countries and the Palestinian Authority documents`
  - `a national of a listed country cannot get an immigrant visa without an exception`（递交 MET、核准 NOT_MET，来源含 SRC-280）
  - `family immediate relatives are no longer a categorical exception`
  - `the %s exception lifts the suspension`（四类例外）
  - `an unanswered nationality or exception, or the effective-date scope, is to be confirmed`（含 PD-235）
  - `a decision before 2026-01-01 keeps the earlier rules`（2025-12-31 不适用，2026-01-01 适用）
  - `employment and Gold Card consular visas are checked, adjustment of status is not`
  - 原有领馆测试的公共答案 `admission` 加 `entrySuspensionCovered: false`，其余 748 项结论不变。
- 页面（`apps/web/test/united-states.test.tsx`）：上述旧草稿回读测试；`the policy page shows the entry suspension rule, list and change (task 147)`；英文说明逐一包含参数里的 39 个国名；原有规则数 105 → 106，美国来源范围加 SRC-280。
- 完整验收 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build` 在最后跑了一次，退出码 0：error-report 3 项、policy-data 23 项、engine 6184 项（1 项跳过）、game 1616 项、web 1382 项、scripts 28 项全部通过，build 成功；英国平衡测试没有超时。
- e2e（确认 4517 端口空闲后）：`E2E_PORT=4517 npx playwright test tests/united-states.spec.ts tests/united-states-game.spec.ts --project=desktop --reporter=line`，7 项通过。服务由 Playwright 随测试启停，跑完端口无监听；已删除 `apps/e2e/test-results`。

## 3. 没做或没验证的

- Proclamation 10949（2025-06-09 至 2025-12-31）期间的限制与当时的例外（含直系亲属、收养、阿富汗 SIV）没有建模：最早可能核准日早于 2026-01-01 时整项不适用，登记在 PD-236。最早可能核准日取裁决日、模拟日、面谈日中最晚者；已确认的未来 NVC 开放日构成下界时按开放日次日计（review147-2、review147-3）。
- 入境暂停两问只表达一名申请人的情况。同一领馆案件的主申请人与派生申请人可能国籍、旅行证件或个案例外不同（国家利益例外按个人授予），须各自评估；问卷说明写明按本人情况回答（review147-3 风险，未改模型）。
- SB-1 返美居民移民签证（`US-TRAVEL`）没有加这项检查：公告 §6(b)(i) 例外永久居民，SB-1 申请人以保有永居身份为前提。
- 没有在浏览器里截图做视觉验收（领馆程序一步多出的两问与长说明），留给 Fable。
- 部分暂停国对 B、F、M、J 非移民签证的限制、K-1 等非移民签证不在本模拟范围内。

## 4. 发现与建议（范围外，不实现）

- 入籍费拟议规则尚未定稿，按 brief 属 (c)／(d)，未处理。
- 公告 §7(a) 每 180 天评估一次是否调整；建议在每周来源核对中加入 Federal Register 对 "Proclamation 10998" 的检索，出现修订公告时更新 `entrySuspension` 参数。
- USCIS 对受限国国民的境内申请曾另有暂停、复核的政策备忘录（线索，尚未取得原文核对）。本公告本身不涉及境内调整身份；若要反映这类处理，需要另取 USCIS 原文并另开任务。

## 审核修正（review147-1）

| PROGRESS | commit | 内容 |
|---|---|---|
| 1765 | `Fix: 入境暂停按最早可能核准日判断并只记录是否有例外（review147-1）` | 问题 1：是否适用改按最早可能核准日判断，取裁决日、面谈日、NVC 开放日与模拟日中最晚的一个（签证不会早于其中任何一天获批），NVC 递件结果不变。导出 `entrySuspensionDate` 供问卷共用。问题 2：不适用时以 `MET` 加 `applicable: false` 报告，对比页 `diffPathways` 不改，从不适用变为 `NOT_MET` 时归入新增未满足。问题 4 的引擎部分：`entrySuspensionException` 改为 `exception-applies`、`no-exception`、`in-us-or-visa-at-effective-date`。 |
| 1766 | `Fix: 问卷逐项列出公告例外并减少收集的信息（review147-1）` | 问题 3 与风险 1：例外说明逐项列出 §6(b)(i)–(vi)（含大型体育赛事的运动员、教练、必要支持人员及直系亲属）、§6(d)–(f) 个案国家利益例外、§8(c) 不撤销已签发签证、§8(d) 已获庇护或已入境难民。问题 4：只问"有／没有适用的例外"及 PD-235 情形，不记录是哪一类；最早可能核准日早于生效日时两问都不显示，答案不进入请求和分享链接；旧草稿里的具体例外读回时归并（`none` → `no-exception`，四类具体例外 → `exception-applies`）。风险 2：说明写明两者同时成立时选"有适用的例外"。采纳建议：测试改为英文名单与参数集合完全相等。 |
| 1767 | `Docs: 登记 Proclamation 10949 原文供 PD-236 引用（review147-1）` | 问题 5：登记 SRC-281（govinfo PDF 与 Federal Register 全文）。2025-06-09 的出处是 10949 的 §8 p8（审核意见写的是 §9，原文 §9 为一般条款）。PD-236 改引 SRC-281。 |
| 1768 | `Docs: 任务 147 报告补审核修正（review147-1）` | 本节。 |

新下载的快照：`2025-06-10-us-fr-2025-10669-proclamation-10949.pdf`、`2025-06-10-us-fr-2025-10669-proclamation-10949.html`。

验证：每个问题都先写回归测试，确认失败后再改代码。
- 引擎测试：`a case with %s after the effective date is checked (review147-1 #1)`（面谈日、NVC 开放日两种情形，改前为不适用）；`the suspension before the effective date is reported as met and inapplicable (review147-1 #2)`。
- 页面测试：`the entry suspension follows the earliest possible decision and keeps only whether an exception applies (review147-1)`，覆盖不询问、面谈日、对比页新增未满足、旧值归并、例外清单与答法说明。
- 完整验收 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build` 退出码 0：error-report 3 项、policy-data 67 项、engine 6184 项（1 项跳过）、game 1616 项、web 1383 项、scripts 28 项通过，build 成功，英国平衡测试没有超时。
- e2e（4517 端口确认空闲）：`united-states.spec.ts`、`united-states-game.spec.ts`（desktop）7 项通过；跑完端口无监听，已删除 `apps/e2e/test-results`。

未采纳：问卷国别清单仍写在中英文文案里，没有改为从 `policy-data` 生成；中文国名需要另维护一份对照表，英文部分已有集合相等测试。说明里没有写生效时刻，因为问卷文案不写日期，生效日在结果说明和政策页里显示。

## 审核修正（review147-2）

| PROGRESS | commit | 内容 |
|---|---|---|
| 1769 | `Fix: NVC 开放日前一天的领馆案仍按生效日后核准判断（review147-2）` | 问题 2：未授权递件时，确认的 NVC 开放日要求核准晚于该日，所以最早可能核准日按开放日次日计。是否属于这种情况的判断抽成 `futureNvcOpening`，领馆时序和 `entrySuspensionDate` 共用；问卷的显示条件仍直接调用引擎导出的 `entrySuspensionDate`，没有另写一套。开放日 2025-12-31 时，下界是 2026-01-01。 |
| 1770 | `Fix: 美国本机草稿按问卷回读校验读取并去掉旧例外迁移（review147-2）` | 问题 1：删掉 review147-1 加的旧例外值迁移表与测试（这些值从未上线）。美国模块加共用钩子 `restoreStoredDraft`，本机草稿按问卷同一个 `decodeUnitedStatesDraft` 读取：问卷读不了的草稿，在本机结果页也重新开始，与问卷和分享链接一致，不会对不认识的值给出 `NOT_MET`。风险：同一钩子在读回本机草稿时去掉被较早裁决日隐藏的两问答案。建议：用对比页真实入口（`whatif.initial`/`apply`）只把裁决日移到生效日，本项落在"新增未满足"，状态 `UNKNOWN`，说明提示补答。 |
| 1771 | `Fix: 例外说明写清 §6(b)(iii) 与 §8(c) 的适用范围（review147-2）` | 问题 3：§6(b)(iii) 写明只适用于持所列非移民签证出行，不适用于另办的移民签证；§8(c) 写明只保护生效日前已签发的签证不被撤销，不是另办移民签证的例外。说明引导持旧签证（包括 B 签）另办领馆移民签证的人选第三项，引擎按 PD-235 给出 `UNKNOWN`。体育赛事、已获庇护等例外保留，仍只保存"是否有适用例外"。 |
| 1772 | `Docs: 任务 147 报告补审核修正（review147-2）` | 本节。 |

验证：每个问题先写回归测试，确认失败后再改代码。
- 引擎测试：`an NVC opening the day before the effective date is checked (review147-2 #2)`，改前下界为 2025-12-31，不适用。
- 页面测试：
  - `an unrecognised exception value reads the same way from local storage, the questionnaire and a link (review147-2 #1)`：改前本机结果页给出结果；另验证有效答案在三个入口都是 `MET`。
  - `answers hidden by an earlier decision are dropped from the local draft (review147-2 risk)`
  - `an NVC opening on the day before the effective date still asks about the suspension (review147-2 #2)`
  - `a visa held on the effective date is not an exception for a later immigrant visa (review147-2 #3)`
  - `moving the decision onto the effective date in the comparison shows the suspension as to be answered (review147-2 suggestion)`：这条锁定现有行为，改前已通过。
- 完整验收 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build`（日志 `<scratchpad>/gate-147-review2.log`）退出码 0：error-report 3 项、policy-data 67 项、engine 6185 项（1 项跳过）、game 1616 项、web 1388 项、scripts 28 项通过，build 成功，英国平衡测试没有超时。
- e2e（4515 端口确认空闲）：`united-states.spec.ts`、`united-states-game.spec.ts`（desktop）7 项通过；跑完端口无监听，已删除 `apps/e2e/test-results`。

没做或没验证的：
- 风险只在本机草稿读回时处理。问卷编辑中的自动保存（共用外壳 `questionnaire-shell.tsx`）仍会先写入隐藏的答案，直到下次读回才去掉；按协调员要求没有改共用外壳。这些答案不进入评估和分享链接。
- 本机草稿读不了时现在会重新开始，与问卷原有行为一致；此前本机结果页会直接拿未校验的草稿去评估。

发现与建议：
- 共用外壳的自动保存写入的是完整草稿，任何被隐藏问题的答案都会留在本机。如需本机只保留当前显示的答案，建议在任务 129（共用回读校验）或另开任务里统一处理。

## 审核修正（review147-3）

| PROGRESS | commit | 内容 |
|---|---|---|
| 1773 | `Fix: 已确认的 NVC 开放日不论递件授权是否填写都作核准下界（review147-3）` | 问题 1：`entrySuspensionDate` 不再要求先选"当前不可递件"。只要不是"已授权递件"，晚于模拟日的已确认开放日就构成下界，按次日计。领馆递件时序 `futureNvcOpening` 的原有处理不变。检查过下界函数的调用方：只有引擎的入境暂停检查和问卷的显示条件，两处同用这一个函数，都不再依赖递件状态。风险：入境暂停国籍一问的说明加"按本人情况回答；同行家属须各自评估"（中英文，原来没有）。 |
| 1774 | `Docs: 同步 PD-235、PD-236 并补任务 147 报告（review147-3）` | 建议：PD-235 写明"生效时已在美国境内或持有有效签证、后来另办领馆移民签证的人"，PD-236 写明开放日按次日计、已授权递件时不计；报告"与调研摘要的差异"和第 3 节同步。本节。 |

验证：先写回归测试，确认失败后再改代码。
- 引擎测试：`an NVC opening with the authorization left blank is checked (review147-3 #1)`，评估日 2025-12-01、开放日 2025-12-31，递件授权、面谈日、裁决日都留空，下界 2026-01-01，检查适用，结果 `NOT_MET`。
- 页面测试：`an NVC opening with the authorization left blank still asks about the suspension (review147-3 #1)`，两问显示并进入评估，另断言"按本人情况回答"的说明。
- 完整验收 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build`（日志 `<scratchpad>/gate-147-review3.log`）：
  - lint、typecheck 通过；error-report 3 项、policy-data 67 项、engine 6186 项（1 项跳过）通过。
  - game 1616 项中只有英国平衡测试 `skilled-worker: 20 seeds, active` 超时（135 s），`pnpm test` 因此中断。该文件单独重跑 13 项全部通过。
  - 中断后未跑的部分随后单独补跑：web 1389 项、scripts 28 项通过，`pnpm build` 退出码 0。
- e2e（4515 端口确认空闲）：`united-states.spec.ts`、`united-states-game.spec.ts`（desktop）7 项通过；跑完端口无监听，已删除 `apps/e2e/test-results`。

## 审核修正（review147-4）

| PROGRESS | commit | 内容 |
|---|---|---|
| 1775 | `Fix: 巴勒斯坦权力机构证件按本次使用表述，NVC 同日开放仍作下界（review147-4）` | **问题：** 按 §4(h)(ii)，中文问卷、引擎说明、政策页变更摘要、来源登记与本报告统一为"本次使用巴勒斯坦权力机构签发或背书的旅行证件赴美"，不再写"持有"；英文问卷和政策页同步为 "using travel documents issued or endorsed by the Palestinian Authority for this trip to the United States"。<br>**中英文逐句核对：** 例外说明的"持……签证出行"和"以……护照出行"两种语言一致；第三项"持有有效美国签证"对应 §6(a) 的 have a valid visa，两种语言一致。政策页原写"按裁决日核对"，两种语言都补上"未填裁决日时按已知最早可能核准日"。没发现其他口径差异。<br>**风险 1：** 评估日与确认的 NVC 开放日同日时，也按开放日次日作下界，已授权递件的除外。<br>**建议：** 未填裁决日而沿用此前规则时，说明改为"按目前填写的日期，本次评估沿用此前规则"；填了裁决日的，说明不变。 |
| 1776 | `Docs: 任务 147 报告补审核修正（review147-4）` | 本节。 |

风险 2（同行家属逐人判断）已有提示，按协调员决定不改。

验证：先写回归测试，确认失败后再改代码。
- 引擎测试：
  - `an NVC opening on the assessment date is checked (review147-4)`
  - `the earlier rules are explained by the dates entered when no decision date is given (review147-4)`
  - `the not-listed explanation speaks of documents used for this trip (review147-4)`
- 页面测试：
  - `Palestinian Authority documents count only when used for this trip, in both languages (review147-4)`：断言中英文问卷与政策页文案；名单外国家国民本次使用其他护照，该问答"否"，结果 `MET`。
  - `an NVC opening on the assessment date still asks about the suspension (review147-4)`
- 完整验收 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build`（日志 `<scratchpad>/gate-147-review4.log`）退出码 0：
  - error-report 3 项、policy-data 67 项、scripts 28 项通过
  - engine 6189 项通过（1 项跳过）、game 1616 项、web 1391 项通过
  - build 成功，英国平衡测试这次没有超时
- e2e：确认 4515 端口空闲后跑 `united-states.spec.ts`、`united-states-game.spec.ts`（desktop），7 项通过；跑完端口无监听，已删除 `apps/e2e/test-results`。

## 审核结论（review147-5）

第五轮 Codex 审核通过，没有问题。合并前只做文档收尾：PD-236 补明未来 NVC 开放日含与评估日同日，与实现一致。
