# 任务 271：退党满 10 年的日期、I-751 境外说明、多处法条各自能点开

分支 `fable/271-us-party-sources`，从 main `c8e45299` 起。三处各一个提交，PROGRESS 4296–4299。

## 1. 做了什么（按 commit）

- `03a000bf` Feat: 美国入籍把退党满 10 年当作时间条件一起推算
  - 适用：一般入籍与公民配偶入籍里，曾是党员、填了退党日期、只因退党不满 10 年而不满足的人。判断直接调用现有的 `partyCheck`（按评估日的收件日不满足，满 10 年的次日满足），两边口径一致；`partyCheck` 本身没有改。
  - 最早日从满 10 年的次日起，逐日重新核对全部时间条件，不是取两个日期的较大者。例：2018-06-30 退党、2027-12-10 至 2028-08-20 离境的，结果是 2033-02-22，不是 2028-07-01。
  - 没有走 `extra`，而是把 `evaluateUnitedStatesTiming` 的搜索起点移到那一天，再往后找 10 年。这样两条路径只改一处，搜索范围一并解决（今天才退党的也有日期），也不用白算中间几千天。
  - 新增时间检查项 `US-TIME-PARTY`（"退党满 10 年"／"10 years since party membership ended"），只在评估日还没满时出现，状态 `NOT_MET`，第一句就写明从哪天起满足（"还差什么"只显示第一句）。英文标题用数字，因为年数取自参数。
  - 其他条件都满足时，路径从 `NOT_MET` 变为 `FUTURE`，日期可以回写。
  - 没填现住州起始日或出境记录的，和原来一样算不出日期，这时 C09 仍按评估日为 `NOT_MET`，与 `US-TIME-PARTY` 一起列出。
  - 政策页条件目录加这一条；What-if 的日期控件对应到它；契约第 12.4 节改两句。
- `95fd12a5` Fix: 没选 I-751 递交方式的人也看到境外要多交的照片和指纹卡
  - 只放宽显示条件，措辞与来源沿用，递交期那条已写过的不重复。
- `f6f0e53f` Fix: 美国来源一条引用写了几处的拆开，每处都能点开
  - 23 条拆成 60 条，清单见下。原来能打开的网址都还在，只多出后几处。
  - 检查项的来源在 `checksFor` 里去重；公告入境暂停一项原有的同类过滤随之删掉。
  - 新登记的页面都是 `docs/SOURCES.md` 里已有的地址，没有新增来源。

### 拆分清单

| 来源 | 原来的一条 | 拆成 |
| --- | --- | --- |
| SRC-080 | 8 CFR 211.1(a), 211.3 | 211.1(a)；211.3 |
| SRC-080 | 8 CFR 216.1, 216.4(a)(1), (6), 216.6(a)(1), (5) | 216.1；216.4(a)(1), (6)；216.6(a)(1), (5) |
| SRC-080 | 8 CFR 316.5(b)(1)(i), 334.2(b) | 316.5(b)(1)(i)；334.2(b) |
| SRC-299 | 8 CFR 264.1；USCIS 登记页两节 | 264.1；登记页 |
| SRC-299 | 8 CFR 264.5(b), 265.1 | 264.5(b)；265.1 |
| SRC-300 | 8 CFR 223.1(b), 223.2(b)(2) | 223.1(b)；223.2(b)(2) |
| SRC-300 | 8 CFR 223.2(b), 223.3(a) | 223.2(b)；223.3(a) |
| SRC-300 | 22 CFR 42.22(a)；9 FAM 502.7-2 | 各一条 |
| SRC-303 | 8 CFR 213a.1；213a.2(c)(1), (c)(2) | 213a.1；213a.2(c)(1), (c)(2) |
| SRC-305 | 20 CFR 656.10、12、15、17、24、30、40 | 7 条 |
| SRC-309 | 8 CFR 245.25(a)(2)–(3), (b)；I-485 Instructions pp10, 19 | 各一条 |
| SRC-312 | 42 CFR 34.2–34.3；PA-2025-08 pp1–2 | 各一条 |
| SRC-314 | 8 CFR 209.2(b)；USCIS-PM 7.L.2 | 各一条 |
| SRC-316 | 8 CFR 106.1(f)(4), 106.2(b)(3)(ii), 106.3(a)(1)(ii) | 3 条 |
| SRC-316 | 8 CFR 106.2(b), 106.3；Form I-912 Instructions | 3 条 |
| SRC-319 | 91 FR 22952 与 91 FR 62541 两份费用公告 | 各一条；后一条按存档改写为 62540–62542（DATES 在 62540） |
| SRC-797 | Pub. L. 94-484；Pub. L. 95-83；43 FR 13504 | 3 条 |
| SRC-798 | Reorg. Plan 与 EO 12048；Pub. L. 97-241；100-525；105-277 | 4 条 |
| SRC-799 | Pub. L. 103-416 §220；"subsequent extensions" | 3 条，后两条写明 Pub. L. 108-441 §1(a)、109-477 §2 |
| SRC-800 | Pub. L. 104-208 §622；107-273 §11018 | 各一条 |
| SRC-801 | Pub. L. 107-296；68 FR 10922 | 各一条 |
| SRC-803 | 52 FR 42590；64 FR 54539；2006 年版 22 CFR 41.63 | 3 条 |
| SRC-804 | 56 FR 30422；61 FR 59184；2006 年版 22 CFR 40.202 | 3 条 |

- 不在第一页的 PDF，新拆出的条目标了 PDF 页码，点开就到那一页；页码按存档核过。
- 没有拆的：条文范围（8 CFR 313.1–313.4、42 CFR 34.2–34.3）；同一条文的多个款项（如 8 CFR 204.5(h), (k)）；同一网页或同一份 PDF 里的几处（各表格说明、公告、PA-2026-19、9 FAM 302.13、Policy Manual 同一章）。uscode.house.gov 与 USCIS-PM 原来就是一条一处，只有混在 SRC-314 里的那条要拆。引擎里直接写的美国来源都只引一处。
- 小镇游戏里换绿卡那句说明的出处，随之由"8 CFR 264.5(b), 265.1"变为"8 CFR 264.5(b)"，265.1 讲的是报地址，本来就不对应。

## 2. 怎么验证的

**门禁**（`gate-locked.sh` 排队，日志里的真实退出码为 0）：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && VITEST_MAX_WORKERS=4 pnpm test && pnpm --filter web build && pnpm baselines:update`，在第 3 处提交前的同一份代码上跑。引擎 8797 项、网页 5536 项、游戏 1648 项、政策参数 112 项、error-report 3 项、`scripts/` 34 项通过，构建成功，最后重算基线没有新变化。

**基线差异**：只有 `source-page-links.test.ts.snap` 的美国一节，23 行换成 59 行（拆出的 `8 CFR 334.2(b)` 原来就有一行），用脚本逐行对上拆分清单，没有多余的。评估结果、旧档、游戏快照和其他国家零差异。

**第 1 处：随机对照**（临时脚本，不提交；旧引擎取自 `c8e45299`，"有没有被这 10 年挡住"按 8 U.S.C. 1424(c)–(d) 另写一遍，不借用引擎的判断）
- 没有被挡住的 14,974 份请求（其中大部分是前党员，含现党员、各种例外、未满 16 岁、没填日期、已满 10 年、军人入籍），新旧输出逐字节相同。
- 被挡住的 3,905 份：原日期已在满 10 年之后的 629 份，除多出这条检查外都相同，只有计时说明里"能反驳推定时更早的日期"改为不早于满 10 年。给出新日期的 2,569 份，拿旧引擎以那一天为评估日核对，时间条件都满足，并且是满 10 年之后的第一天（其中 431 份要晚于满 10 年的次日，之前的日子抽查都不满足）。其余 707 份没有日期：缺资料，或满 10 年后再找 10 年也没有合适的一天。
- 状态机两个范围与军人入籍：没有这条检查的 11,219 份结果逐字节相同；有这条的 2,237 份，日期都在满 10 年之后，C09 不再因党籍阻断。

**第 2 处**：随机的取消条件请求 8,788 份，2,153 份多了这句话和它的来源，都是没选递交方式的；状态、日期和其他说明零变化。

**第 3 处**
- 随机草稿 41,731 份（9 条路径），除 `sources` 外逐字节相同；每条检查原有的网址都在，没有重复。
- 新的 18 个 eCFR 地址，条文与款项在存档的 XML 里都找得到；新标的 PDF 页码按存档逐页核过。

**新测试确实有用**（临时改坏，确认失败，再改回）：第 1 处 12 种，第 2 处 2 种，第 3 处 6 种，都有测试失败。包括满 10 年当天就算、晚算一天、按评估日而不是收件日、搜索范围不延长、只取两个日期的较大者、给现党员日期、不去重、只按 SRC 去重、把两处条文并回一条。

**改了的旧断言**：`united-states-full.test.ts` 两处、`united-states-machine.test.ts` 一处，原来写的是退党未满 10 年 C09 不满足或挡住日期，现在改为核对满 10 年后的日期；政策页条件数 110 改 111。

**画面**：构建产物在本机 Chrome 里看过 375 像素中文与 1280 像素英文的结果页（退党两种、I-751 没选递交方式、PERM 来源列表）和政策页，没有横向滚动，控制台没有报错；政策页 165 个 eCFR 链接没有一个指向接口。美国与美国小镇两份 e2e 共 7 项通过。

## 3. 没做或没验证的

- 新出现的 33 个网址没有联网打开，只对照了存档，请统筹在浏览器里核对，清单见文末。
- e2e 只跑了美国两份，用本机装好的 Chrome；其余留给 CI。
- 没有在 App 里跑。App 会多收到一个检查项 `US-TIME-PARTY`；只因退党不满 10 年的，`blockedBy` 里不再有 `US-C09-ATTACHMENT`。
- 有一条仍写着两处、只能打开第一处：SRC-652 的 9 FAM 504.11 与 22 CFR 42.81(e)。后者没有登记地址和存档，9 FAM 504.11-4 的正文引了这一款。要单独点开，得先登记。

## 4. 发现与建议（范围外，没有实现）

1. **退党已满 10 年的人，选了"依法律"或"生活必需"的例外又曾任党内职务，会被误判。** `partyCheck` 先看例外：曾任职务直接判不满足，职务没填判待确认，不再看年限。例如 2000 年退党的，选"无例外"是满足，选"依法律"加"曾任职务"是不满足。8 CFR 313.3(b)(3) 把退党超过 10 年单列为豁免，(c)(2) 只取消 (b)(4)、(b)(5) 两种，所以应当满足。按"有例外的行为不变"没有动；退党不满 10 年的这类人，现在也没有满 10 年后的日期。
2. I-751 填表说明第 5 页的照片和指纹卡，对所有奉令住在境外的递交人都适用，不限联名。选了单独递交或申请豁免的，现在仍看不到这句。
3. 历史法条里原来就能打开的那份 PDF 仍从第 1 页开始（如 750 页的 Pub. L. 104-208），可以像新拆出的几条一样标页码。
4. 退党年份填 9980 年以后，评估会抛错；原来是 9990 年以后。绿卡日期、出生日期等题本来也这样，没有现实影响。

### 新出现的网址（33 个）

eCFR（18 个）

- <https://www.ecfr.gov/on/2026-11-19/title-20/section-656.12#p-656.12(b)>
- <https://www.ecfr.gov/on/2026-11-19/title-20/section-656.15#p-656.15(b)>
- <https://www.ecfr.gov/on/2026-11-19/title-20/section-656.17#p-656.17(e)>
- <https://www.ecfr.gov/on/2026-11-19/title-20/section-656.24#p-656.24(b)>
- <https://www.ecfr.gov/on/2026-11-19/title-20/section-656.30#p-656.30(b)>
- <https://www.ecfr.gov/on/2026-11-19/title-20/section-656.40>
- <https://www.ecfr.gov/on/2026-11-19/title-22/section-42.22#p-42.22(a)>
- <https://www.ecfr.gov/on/2026-11-19/title-8/section-106.2#p-106.2(b)>
- <https://www.ecfr.gov/on/2026-11-19/title-8/section-106.2#p-106.2(b)(3)(ii)>
- <https://www.ecfr.gov/on/2026-11-19/title-8/section-106.3>
- <https://www.ecfr.gov/on/2026-11-19/title-8/section-106.3#p-106.3(a)(1)(ii)>
- <https://www.ecfr.gov/on/2026-11-19/title-8/section-211.3>
- <https://www.ecfr.gov/on/2026-11-19/title-8/section-213a.2#p-213a.2(c)(1)>
- <https://www.ecfr.gov/on/2026-11-19/title-8/section-216.6#p-216.6(a)(1)>
- <https://www.ecfr.gov/on/2026-11-19/title-8/section-223.2#p-223.2(b)(2)>
- <https://www.ecfr.gov/on/2026-11-19/title-8/section-223.3#p-223.3(a)>
- <https://www.ecfr.gov/on/2026-11-19/title-8/section-264.1>
- <https://www.ecfr.gov/on/2026-11-19/title-8/section-265.1>

其他（15 个，`docs/SOURCES.md` 都已登记并有存档）

- <https://www.federalregister.gov/documents/full_text/html/2026/10/01/2026-20187.html>
- <https://www.govinfo.gov/content/pkg/CFR-2006-title22-vol1/pdf/CFR-2006-title22-vol1-sec40-202.pdf>
- <https://www.govinfo.gov/content/pkg/CFR-2006-title22-vol1/pdf/CFR-2006-title22-vol1-sec41-63.pdf>
- <https://www.govinfo.gov/content/pkg/FR-1978-03-31/pdf/FR-1978-03-31.pdf#page=28>
- <https://www.govinfo.gov/content/pkg/FR-1996-11-21/pdf/96-29564.pdf#page=3>
- <https://www.govinfo.gov/content/pkg/FR-1999-10-07/pdf/99-26081.pdf#page=2>
- <https://www.govinfo.gov/content/pkg/FR-2003-03-06/pdf/03-5146.pdf>
- <https://www.govinfo.gov/content/pkg/PLAW-105publ277/pdf/PLAW-105publ277.pdf#page=777>
- <https://www.govinfo.gov/content/pkg/PLAW-107publ273/pdf/PLAW-107publ273.pdf#page=69>
- <https://www.govinfo.gov/content/pkg/PLAW-108publ441/pdf/PLAW-108publ441.pdf>
- <https://www.govinfo.gov/content/pkg/PLAW-109publ477/pdf/PLAW-109publ477.pdf>
- <https://www.govinfo.gov/content/pkg/STATUTE-102/pdf/STATUTE-102-Pg2609.pdf#page=12>
- <https://www.govinfo.gov/content/pkg/STATUTE-91/pdf/STATUTE-91-Pg383.pdf#page=12>
- <https://www.govinfo.gov/content/pkg/STATUTE-96/pdf/STATUTE-96-Pg273.pdf#page=19>
- <https://www.uscis.gov/sites/default/files/document/policy-manual-updates/20250611-I-693Validity.pdf#page=1>
