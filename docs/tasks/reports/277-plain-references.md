# 任务 277：结果正文里不再拿内部编号当名词（先做九国）

分支 `fable/278-plain-refs`，从 `d1fbed15` 起，PROGRESS 4360–4364。葡萄牙、西班牙、希腊没有动，等统筹把任务 273 合进来后接着做，剩下的句子列在第 3 节。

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

`apps/web/test/plain-references.test.ts`：九国各一条，用基线测试的分享链接，英国另加 33 份官方与自拟案例和 16 份走到改写句子的请求，爱尔兰、马来西亚各加一份草稿。中英文结果里除来源与待定字段外的所有文字，去掉括号后不得匹配 `(SRC|PD)-\d+`。三国列为一条 `test.todo`，没有例外清单。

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

## 3. 没做或没验证的

- 葡萄牙、西班牙、希腊没有动。剩下的句子：
  - 葡萄牙 `portugal.ts` 黄金签证续期的一条假设，中英文都写"公报原文见 SRC-472"。
  - 希腊 `greece-settlement.ts` NAT-07 的中文"临界比例见 PD-311"（英文已在括号里）；词典 `gr.hint.qualifyingResidenceFrom` 中英文的"结果会按 PD-312 显示为待确认"。
  - 西班牙没有命中。
- 接着做时把三国加进守护测试的国家表，去掉 `test.todo`。
- 没有推送，没有开 PR，没有跑 e2e。

## 4. 发现与建议（范围外，没有实现）

1. 英国结果里还有只写页码的说法，例如"p30 与政府对内政委员会报告……""p44 本节未提……"。页码指政府咨询回应 CP 1707，读者同样看不出是哪份文件。
2. 游戏的出处小字以编号开头（`family-partner.ts` 17 条、`hong-kong-bno.ts` 2 条、德国城镇包 1 条，例如"SRC-024 E-LTRP.3.3(a)：……"），不属于评估结果，这次没有动。
3. 澳大利亚游戏词典 `au.game.pendingResidence` 写作"连续通常居住，PD-108"，显示时整段在括号里，按约定没有动。
4. 还有四处拿检查项的内部编号当名词：爱尔兰 `work.ts`"登记费见 B02"、`ltr.ts` 两处"见 C08"，美国 `immigration.ts`"在 C33 核对"。读者同样看不懂，可以换成那一项的标题。
5. `skilled-worker.ts` 的 `hc791ListBasis(…) ?? L(…)` 兜底句走不到：没有上一段 Skilled Worker 许可时，清单资格不会判为满足。文字已一起改，要不要删由统筹定。
