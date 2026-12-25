# 任务 277：结果正文里不再拿内部编号当名词

分支 `fable/278-plain-refs`，从 `d1fbed15` 起，PROGRESS 4360–4364；第 2 轮从合并后的 `1abadbfb` 起，PROGRESS 4388–4390；第 3 轮在合入任务 273（`99d70ccf`）后做葡萄牙、西班牙、希腊，PROGRESS 4397。

## 1. 做了什么（按 commit）

### `efe5896d` Fix: 英国结果的说明改写文件名（4360）

名称按 `docs/SOURCES.md` 的登记，并对照存档文件的标题核过：

| 编号 | 登记的文件 | 正文里的叫法 |
| --- | --- | --- |
| SRC-814 | Statement of Changes in Immigration Rules HC 791 | HC 791 的 SW 21.2(a) / HC 791 SW 21.2(a)（站内原有的叫法） |
| SRC-813 | Home Affairs Committee，Earned Settlement: … Government Response，HC 801 | 政府对内政委员会报告 Recommendation N 的回应（HC 801） / the government response to Recommendation N of the Home Affairs Committee report (HC 801) |
| SRC-019 | Immigration Rules: Appendix Immigration Salary List | Appendix Immigration Salary List |

- SRC-813 的英文原来写在括号里（"(SRC-813)"），本不在范围内。为了同一份文件中英文叫法一致，那 7 句一起改。
- UK Resettlement Scheme 那句是整页提示，没有待定编号字段，所以"见 PD-045"移到"原文不一致"后的括号里，与旁边几条提示写法相同。

### `a466e582` Fix: 爱尔兰、马来西亚结果直接写清没定的是什么（4361）

- 去掉的编号（PD-110 至 114、323、326、328、330、335）都已经登记在同一检查项的待定字段里，不用补。这个字段按现有约定只在待确认时列出，所以已判满足或不满足的项不再出现编号，没定的内容改由正文说明。
- 爱尔兰 IE-B17 的旧句子在旧政策下也写"专门渠道仍列 €40000，冲突见 PD-330"，但旧政策的数额同样是 €40000，并没有冲突。现在只在 2026-06-12 起的新政策（€75000）下写这半句。
- 改写依据：

| 检查项 | 依据 |
| --- | --- |
| IE-B07 至 B09 | 条例写的是最低报酬（SRC-393，S.I. 444/2024 regs. 26、38、43）；核实的起止日取参数 `permit.from` 与 `iePermitPayConfirmedThrough`；下一次调整没有新日期（SRC-404 Figure 6 p38、SRC-829），见 PD-328 |
| IE-B04 | SRC-384 Stamp 4 Registrations and Renewals (1)–(2) 只列 CSEP、Hosting Agreement、GEP 与 Multi-Site GEP；SRC-096 升级页写 ICT 也可以升级 |
| IE-B17 | SRC-388 专页的 €40,000 与 SRC-387 新政策的 €75,000，见 PD-330 |
| IE-C02 | SRC-398 的医生说明只写公立医院 SHO 与 Registrar，没有提多地点 GEP |
| IE-A04 | PD-111 至 114；71 至 100 天取参数 `absenceDays`、`exceptionalDays`（SRC-091 s15C）。PD-110（递交日指哪一天）和 PD-323（免登记居住的证明等）没有展开写，仍在待定字段里 |

### `1609b14f` Test: 守护各国结果的句子（4362）

`apps/web/test/plain-references.test.ts`：九国各一条，用基线测试的分享链接，英国另加 33 份官方与自拟案例和 16 份走到改写句子的请求，爱尔兰、马来西亚各加一份草稿。中英文结果里除来源与待定字段外的所有文字，去掉括号后不得匹配 `(SRC|PD)-\d+`。三国先列为一条 `test.todo`（第 3 轮改为实测），没有例外清单。

### `cf23ce75` Test: 重算英国、爱尔兰基线（4363）

### 改前改后对照

| 位置 | 改前 | 改后 |
| --- | --- | --- |
| 英国 · care worker、Table 3a 过渡安排的假设（2 句） | 按 SRC-814 SW 21.2(a)–(b)(i)：…<br>Under SRC-814 SW 21.2(a)–(b)(i), … | 按 HC 791 的 SW 21.2(a)–(b)(i)：…<br>Under HC 791 SW 21.2(a)–(b)(i), … |
| 英国 · 同上，许可从截止点起（3 句） | SRC-814 SW 21.2(a) 以截止前递交的申请为准<br>SRC-814 SW 21.2(a) turns on an application made before the cut-off | HC 791 的 SW 21.2(a) 以截止前递交的申请为准<br>HC 791 SW 21.2(a) turns on an application made before the cut-off |
| 英国 · 同上，缺 SOC 代码 | …的 SOC 2020 代码：SRC-814 SW 21.2(b)(i) 要求…<br>…: SRC-814 SW 21.2(b)(i) requires … | …的 SOC 2020 代码：HC 791 的 SW 21.2(b)(i) 要求…<br>…: HC 791 SW 21.2(b)(i) requires … |
| 英国 · 同上，合格期里有别的许可 | SRC-814 SW 21.2 要求合格期全部为 Skilled Worker 许可<br>SRC-814 SW 21.2 requires the whole period as a Skilled Worker | HC 791 的 SW 21.2 要求合格期全部为 Skilled Worker 许可<br>HC 791 SW 21.2 requires the whole period as a Skilled Worker |
| 英国 · 引委员会报告回应的 7 句（Recommendation 3、4、8、12） | SRC-813 对 Recommendation 3 的回应另说<br>The government response to Recommendation 3 (SRC-813) adds | 政府对内政委员会报告 Recommendation 3 的回应（HC 801）另说<br>The government response to Recommendation 3 of the Home Affairs Committee report (HC 801) adds |
| 英国 · 定居薪资的清单依据（3 句） | 这次的岗位在删除清单前列在 SRC-019 上<br>this job was on SRC-019 before the deletion | 这次的岗位在清单删除前列在 Appendix Immigration Salary List 上<br>this job was on Appendix Immigration Salary List before its deletion |
| 英国 · 框架外提示（UK Resettlement Scheme） | 英语等级原文不一致：……A2（p37、p39），见 PD-045。<br>The English level is inconsistent: … (p37, p39); see PD-045. | 英语等级原文不一致（PD-045）：……A2（p37、p39）。<br>The English level is inconsistent (PD-045): … (p37, p39). |
| 爱尔兰 · 就业许可薪资 IE-B07 至 B09 | 分档、门槛边界或申请日费率未核实的情形见 PD-328。<br>See PD-328 for tier choice, threshold boundaries and application dates without a confirmed rate. | 门槛按条例，达到即可；属哪一档要另核职业限制和行业例外。数额只核实了 2026-03-01 至 2027-01-31 的申请，之后何时调整、调到多少尚未公布。<br>Under the Regulations, reaching the threshold is enough; the tier depends on occupation limits and sector exceptions, to be checked separately. The amounts are confirmed only for applications from 2026-03-01 to 2027-01-31; when they next change, and to what, has not been published. |
| 爱尔兰 · Stamp 4 升级材料 IE-B04 | ……个月雇主信；ICT 清单及记录冲突见 PD-326。<br>See PD-326 for ICT and conflicting records. | ……个月雇主信。ISD 的材料清单没有列 ICT，各份记录对不上时怎样处理也没有写明。<br>ISD’s document list does not cover ICT permits or say what happens where the records conflict. |
| 爱尔兰 · A 类担保人收入 IE-B17 | ……€75000；专门渠道仍列 €40000，冲突见 PD-330。<br>Dedicated pages still list €40000; see PD-330. | ……€75000；专门渠道的页面仍写 €40000，以哪个为准没有写明。<br>Dedicated pages still list €40000, and it is not stated which figure applies. |
| 爱尔兰 · LTR 医生 IE-C02 | 复杂医师许可见 PD-335。<br>See PD-335 for complex medical permissions. | 多地点 GEP 医生的许可算不算，ISD 没有写明。<br>ISD does not say whether Multi-Site GEP doctors’ permissions count. |
| 爱尔兰 · 未成年人入籍居住 IE-A04 | 许可、出境和酌情认定见 PD-110–114、PD-323。<br>See PD-110–114 and PD-323 for permissions, trips and discretion. | 官方没有写明 ISD 未列出的许可算不算、此前几年的出境要不要扣、闰日怎样加；递交前一年缺席 71 至 100 天的，由部长酌情认定。<br>It is not stated whether permissions that ISD does not list count, whether trips in the earlier years are deducted or how 29 February is counted; an absence of 71 to 100 days in the year before filing is for the Minister to decide. |
| 马来西亚 · Residence Pass 类别 | 所填关系是否属第 3 类须按 SRC-508 核对，待确认。<br>… needs checking against SRC-508. | 所填关系是否属第 3 类，须对照移民局 Residence Pass 页的分类核对，待确认。<br>… needs checking against the categories on the Immigration Department’s Residence Pass page. |

### 第 2 轮（统筹审核后，4388–4390）

| 位置 | 改前 | 改后 |
| --- | --- | --- |
| 英国 · 最低收入年数的假设 | 按 p16 与 Table 1 的…；p15 另有…<br>as in p16 and Table 1; p15 also says … | 按政府对咨询的回应（CP 1707）第 16 页与 Table 1 的…；第 15 页另有…<br>as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says … |
| 英国 · 难民改路线后 20 年的起算 | 按 p25 / p38 的"转入新路线重新起算"<br>… (p25, p38) | 按政府对咨询的回应（CP 1707）第 25、38 页的"转入新路线重新起算"<br>the rule on pages 25 and 38 of the government response to the consultation (CP 1707) |
| 英国 · 25 岁以上 dependant 的保障（3 句） | p30 与政府对内政委员会报告 Recommendation 8 的回应（HC 801）另说<br>p30 and the government response to Recommendation 8 … | 政府对咨询的回应（CP 1707）第 30 页和对内政委员会报告 Recommendation 8 的回应（HC 801）另说<br>Page 30 of the government response to the consultation (CP 1707) and the government response to Recommendation 8 … |
| 英国 · RQF6 以下医疗教育过渡 | p44 本节未提……；同一回应提到的薪资……，以及 p44 的……<br>p44 does not mention …; … in that response, and … in p44 | 政府对咨询的回应（CP 1707）第 44 页没有提……；HC 801 提到的薪资……，以及 CP 1707 第 44 页的……<br>Page 44 of the government response to the consultation (CP 1707) does not mention …; … in HC 801, and … on page 44 of CP 1707 |
| 爱尔兰 · IE-B06 | 登记费见 B02<br>See B02 for registration fees. | 登记费见「登记费及法定豁免」一项<br>See "Registration fee and statutory exemptions" for registration fees. |
| 爱尔兰 · IE-C04、IE-C07 续期 | 上一许可期的（居住）证明见 C08<br>See C08 for … | 见「LTR 获批后居住和续期」一项<br>See "LTR residence after grant and renewal" for … |
| 美国 · US-C31-INVESTMENT-PROJECT | 在 C33 核对当前投资基础和重大变化<br>C33 checks … | 当前投资基础和重大变化另看“移民类别、签证名额与入境查验”一项<br>See “Immigrant basis, visa availability and admission or parole” for … |
| 新西兰 · NZ-P1-3（2 句） | （见 NZ-P1-2）<br>(see NZ-P1-2) | （见「有效居民签证与旅行变更」一项）<br>(see "Valid residence and variation") |

- **页码指的是哪份文件**：p15、16、25、30、38、44 都是 SRC-001，即政府对咨询的回应（CP 1707）的 PDF 页，逐页对照存档核过。咨询文件本身是另一份（CP 1448，SRC-013），所以没有写成"咨询文件第 30 页"。
- **游戏的出处小字**：英国家庭 17 条、BN(O) 2 条、德国城镇包 1 条换成 Appendix FM、Appendix KoLL、Immigration Rules Part 8 第 298 段、政府对咨询的回应（CP 1707）、内政部移民与国籍收费表、内政部 public funds 指引、Appendix Hong Kong British National (Overseas)、BAMF 的测试实施说明。其中"adequate maintenance 仍为 PD-075"和"按 PD-054 的模拟假设"改为直接写没定的是什么；德国入籍活动的"只剩 DE-C55"改为"只剩居住与入籍时的持证这一项"。
- **守护测试**：同一个文件加了检查项编号，编号取自该国全部结果里的路径与检查项 ID（`IE-C08` 也认 `C08`），不另列清单。页码只对上面英国那几句断言，没有写成通用规则。

### 第 3 轮（葡萄牙、西班牙、希腊，4397）

| 位置 | 改前 | 改后 |
| --- | --- | --- |
| 葡萄牙 · 黄金签证续期的假设 | ……由 DR 9/2018 第 2 条加入，公报原文见 SRC-472（PD-149）<br>… added by DR 9/2018 art. 2, whose gazette text is SRC-472 (PD-149) | ……由 DR 9/2018 第 2 条加入（PD-149）<br>… added by DR 9/2018 art. 2 (PD-149) |
| 希腊 · NAT-07（2026-09-24 以前的口径） | ……允许福利并采用 €5500，临界比例见 PD-311<br>… (PD-311 at the boundary) | ……允许福利并采用 €5500，部令 29845/2021 写的是超过 67%，恰好 67% 的待确认（PD-311）<br>…; Ministerial Decision 29845/2021 says over 67%, so exactly 67% is to be confirmed (PD-311) |
| 希腊 · 词典 `gr.hint.qualifyingResidenceFrom` | 不确定时留空，结果会按 PD-312 显示为待确认<br>… the result then shows PD-312 as to be confirmed | 不确定时留空，结果会显示为待确认<br>… the result then shows this as to be confirmed |
| 西班牙 · 小结（`spain-full-common.ts`） | 在候选日 … 仍需满足或核实 ES-N03, ES-N11<br>… still need to be met or confirmed: ES-N03, ES-N11 | 在候选日 … 仍需满足或核实「取得西班牙居留时申报的法定原始国籍，或有获认可的塞法迪证明」「DELE A2 或以上、可核验的法定等效证书或有凭据的免试」<br>…: “Qualifying nationality by origin used for Spanish residence, or accepted Sephardic evidence”, “DELE A2 or higher, a verifiable official equivalent or documented exemption” |

- 西班牙的检查项标题常有好几句，小结取第一句并去掉括号，和下面那一项的开头一致，读者对得上。
- 希腊恰好 67% 的两种写法对照存档核过：部令（SRC-353 第 1 条）写 "άνω του 67%"，指南（SRC-089）写 "67% και άνω"。
- SRC-472 仍在葡萄牙那一项的来源里。`docs/pending-details.md` 的 PD-149 一行随说明改写。
- 守护测试的国家表加上三国，`test.todo` 去掉；另加希腊入籍、葡萄牙黄金签证续期两份草稿，走到改写的句子。

## 2. 怎么验证的

- **先找全**：静态扫描引擎、参数、网页代码里的字符串（去掉括号后仍有编号的），再把引擎测试实际传入的 23,986 份请求录下来，用旧引擎跑中英文，逐条列出命中的句子。两边一致：九国只有英国、爱尔兰、马来西亚有；`germany-*.ts`、`australia-skilled.ts` 里的命中是待定字段与来源定位，不是句子。
- **新旧引擎对照**：同一批 23,986 份请求、中英文各跑一遍，状态、日期、来源、待定编号等文字以外的内容逐字节相同，差异 0；变化的文字 1,190 处，都属于上表。12 国基线草稿的 282 个分享链接经网页模块再对照一遍，同样只有文字变化。旧引擎抛错的 4 次（录制时丢了空值的日本请求）新引擎抛同样的错。
- **守护测试有用**：在副本里把 48 行改动逐行换回旧文字，39 行让守护测试失败。另外 9 行不会失败：7 行是原本就在括号里的英文（只统一叫法），2 行是 `skilled-worker.ts` 里走不到的兜底句（见第 4 节）。
- **门禁**（`gate-locked.sh` 排队，在 `1609b14f` 上跑，期间没有改过已跟踪的文件，重算的基线随后提交为 `cf23ce75`）：`pnpm baselines:update` 后接 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && VITEST_MAX_WORKERS=4 pnpm test && pnpm --filter web build`，两段退出码都是 0。error-report 3 项、policy-data 112 项、engine 8,884 项（跳过 1）、game 1,648 项、web 5,572 项（待做 1）和 `scripts/` 34 项测试通过，网站构建成功。
- **基线**：只变文字，状态、日期与来源都不变，其他国家与游戏零差异。

  | 文件 | 变化 | 原因 |
  | --- | --- | --- |
  | `ie-pt-task174-compat.test.ts.snap` | IE-A04 的 4 行，数字由 114 变为 29、71、100 | 114 是"PD-110–114"的残留；新说明写 2 月 29 日和 71 至 100 天 |
  | `bilingual.test.ts.snap` | 英国 6 个案例共 11 句 | SRC-814、SRC-813 换成文件名 |
  | `docs/review/adviser-packet.md` | 11 句 | 同上，由英文结果生成 |

- **看页面**（构建产物，本机 Chrome，375 与 1280 像素、中英文）：爱尔兰、英国、马来西亚各一份结果，改写的句子都在，没有横向溢出和页面报错。

第 2 轮：

- **全国扫描**：用录下的 23,986 份请求得到各国真实的检查项编号，再在中英文结果里逐条找。改之前命中爱尔兰 `B02`、`C08`，美国 `C33`，新西兰 `NZ-P1-2`，以及西班牙小结；改之后括号内外都只剩西班牙小结（第 3 轮改掉）。
- **新旧引擎对照**：英国、爱尔兰、美国、新西兰共 5,650 份请求，新引擎对合并后的旧引擎，中英文各跑一遍，文字以外的差异 0，变化的文字 4,566 处。
- **守护测试有用**：24 行引擎改动逐行换回旧文字，20 行让守护测试失败；另外 4 行是新西兰写在括号里的，由新西兰引擎测试逐字断言。
- **受影响的包**（`gate-locked.sh` 排队，期间没有改过已跟踪的文件）：`pnpm baselines:update` 后接 engine、game、web 三个包的 lint、typecheck 和测试，两段退出码都是 0。engine 8,893 项（跳过 1）、game 1,648 项、web 5,577 项（待做 1）通过。
- **基线**：只变文字。美国 10 行 `US-C31-INVESTMENT-PROJECT` 去掉了由 "C33" 带出的数字 33；英国默认语言全文基线 44 句、顾问审阅包 56 句写明 CP 1707。状态、日期与来源不变，其他国家与游戏零差异。

第 3 轮：

- **扫描任务 273 新加的说明**：重新录下合并后引擎测试的 23,704 份请求，十二国中英文逐条找来源、待定与检查项编号。改之前只命中上表四处里的三处（词典另由静态扫描找到），改之后括号内外的检查项编号、括号外的来源与待定编号都是 0。
- **新旧引擎对照**：葡萄牙、西班牙、希腊 3,138 份请求，中英文各跑一遍，文字以外的差异 0，变化的文字 246 处。
- **守护测试有用**：五处改动逐处换回旧文字，都让守护测试失败。
- **受影响的包**（`gate-locked.sh` 排队，期间没有改过已跟踪的文件）：`pnpm baselines:update` 后接 engine、game、web 三个包的 lint、typecheck 和测试，两段退出码都是 0。engine 8,967 项（跳过 1）、game 1,648 项、web 5,619 项通过，没有待做项。
- 第一次跑时 `share-backup.test.tsx` 有两条希腊草稿的测试失败，不是这轮改动造成的：任务 272 的测试与任务 273 更严的希腊读取对不上，`114ebcf0` 已修。合入最新的 `fable/review-fixes`（`47856fdc`）后重跑，全部通过；上面的数字是重跑的结果。
- **基线**：只有西班牙入籍两行变化，小结里由检查项编号带出的数字 11 至 15 变为申请费表号 790-026 的 26、790。状态与日期不变，其他国家与游戏零差异。

## 3. 没做或没验证的

- 第 2、3 轮没有构建网站看页面，只有文字变化。最长的是西班牙入籍小结，列 9 项时中文约 330 字，英文约 1,030 个字符。
- 没有推送，没有开 PR，没有跑 e2e。第 2、3 轮只跑受影响的包，全量门禁与网站构建由统筹最后跑。

## 4. 发现与建议（范围外，没有实现）

第 1 轮提的只写页码、游戏出处小字、检查项编号三条已在第 2 轮改掉。还剩：

1. 西班牙问卷 `spain-form.ts` 的一些题目后面带着"（L13）""（M04／M05）"这样的内部编号，在括号里，按约定没有动。
2. 澳大利亚游戏词典 `au.game.pendingResidence` 写作"连续通常居住，PD-108"，显示时整段在括号里，按约定没有动。
3. `skilled-worker.ts` 的 `hc791ListBasis(…) ?? L(…)` 兜底句走不到：没有上一段 Skilled Worker 许可时，清单资格不会判为满足。文字已一起改，要不要删由统筹定。
