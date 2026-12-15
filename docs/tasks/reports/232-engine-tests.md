# 任务 232 报告：引擎与政策数据测试补强（体检 P1-1、P2-1、P2-2、P2-3、P2-6）

分支 `fable/232-engine-tests`（从 main `2911a6c3` 建），PROGRESS 第 3880–3889、3950–3962 条。依据：任务 231 测试体检 `audit-engine.md` 的对应条目；第 1 轮审核（统筹）要求的五条修正见第 1 节末"第 1 轮审核修正"，第 2 轮审核要求的英文单词年数改数字见"第 2 轮审核修正"，第 3 轮的两条见"第 3 轮审核修正"，第 4 轮见"第 4 轮审核修正"。

第 1 轮审核前，除一处中英数字比对查出的真实不一致（澳洲 AU-PARTNER-onshore-status 的英文说明，见第 2 个 commit）外，没有改变任何输出：英国 15 条规则的中文标题只改模板，逐字不变；其余都是测试。第 1 轮审核后按要求另改了两类中文文案（"N 月"表示期间的改为"N 个月"，日本补"第22条の6"）；改革栏年数改取参数，输出仍逐字节不变。第 2 轮审核后，英国改革栏 5 句里写成单词或汉字的年数改为取参数的数字（英文 4 句、中文 2 句的写法变化）。没有新增 PD。

## 1. 做了什么（按 commit 列）

### `403fa2ba` Refactor：英国 15 条规则中文标题改从同一参数取数，加中英标题数字一致测试（PROGRESS 3880）

- 体检 P1-1 列出的 15 条规则，英文标题从参数插值，中文写死年数。现在中文改用同一参数：
  - 现行法 9 条：CL-SW-RESIDENCE-5Y、CL-SW-PARTNER-5Y（`skilledWorkerQualifyingYears`），CL-LR-RESIDENCE-10Y，CL-GT-RESIDENCE（短、长两个年限），CL-PRIVATE-LIFE-RESIDENCE（5 年、10 年两个年限），CL-PROTECTION-RESIDENCE-5Y，CL-HKBNO-RESIDENCE-5Y，CL-INNOVATOR-RESIDENCE-3Y，CL-ANCESTRY-RESIDENCE-5Y。
  - 改革栏 6 条：ES-EARNINGS-3Y（`pathwayYears3`），ES-EARNINGS-5Y、ES-BRITISH-CONNECTION、ES-PUBLIC-SERVICE（两处）、ES-TRANSITIONAL-CARE-WORKER、ES-TRANSITIONAL-HEALTH-EDUCATION（`pathwayYears5`）。
- 只改模板：改前改后各导出一次 45 条规则的中英标题，逐字节相同；英国默认语言快照（`bilingual.test.ts.snap`）与黄金快照不变。
- 测试：`bilingual.test.ts` 每条规则的英文标题测试改名为 "has an English title with the same numbers"，并比较中英标题里的全部数字（多重集）。45 条今天全部相同。

### `669fa19c` Fix：澳洲 AU-PARTNER-onshore-status 英文说明补 subclass 771（PROGRESS 3881）

- 中英数字比对查出：中文写"境内递交须核对 771 过境签证"，英文只写 "check transit visa status"，少了签证类别号。
- 依据：SRC-200 卷 3 cl 820.211(1)(a)，"is not the holder of a Subclass 771 (Transit) visa"。
- 英文改为 "check subclass 771 transit visa status"。中文、状态、出处不变。这是本任务唯一的输出变化，影响见第 2 节"基线"。

### `f27742ff` Test：黄金用例、fixtures 与其他 11 国双语用例比对中英日期与数字（PROGRESS 3882）

- `test/helpers.ts` 新增 `expectSameFigures(zh, en)`：
  - 比对范围：每条路径的标题与摘要，每个检查的标题与说明。
  - 比对内容：ISO 日期，以及大于 10 的数字（去掉千分位逗号）。
  - 按集合比，同一个数在一种语言里多写一次不算不同。
  - 英文的 November、December 记作 11、12，对应中文的"11 月""12 月"。1–10 月的数字本来就不比。
  - 不比 assumptions：体检指出中文写"2026 年 12 月"、英文写 December 2026，噪声大。
- 英国：`bilingual.test.ts` 新增一组，黄金用例与 fixtures 共 70 例，中英各跑一遍，经 `adaptUkResult` 比对。共 1,563 条规则结果，其中 728 条的标题或说明含日期或大于 10 的数字。
- 其他 11 国：在各自已有的双语用例里各接一次，不新增请求：
  - 日本 `japan-full`（多目标请求）、爱尔兰 `ireland-full`、西班牙 `spain-full`、加拿大 `canada-federal-full`、马来西亚 `malaysia-full`、德国 `germany-full`、澳洲 `australia-full`、新西兰 `new-zealand-full`、希腊 `greece-full`、葡萄牙 `portugal-full`。
  - 美国没有整体的双语用例，接在 58 例检查表（"$id checks a supported case and an adverse or unresolved case"）的 `met` 请求上。原先只取中文结果里的一项，现在比较整条路径。
  - 各国比对的检查项数（其中标题或说明含日期或大于 10 的数字的项数）：日本 187（67）、爱尔兰 162（96）、西班牙 79（25）、加拿大 140（46）、马来西亚 179（78）、德国 355（31）、澳洲 290（125）、新西兰 133（55）、希腊 34（9）、葡萄牙 69（23）、美国 58 例共 1,017（557）。
- 比对时排除的写法差异（都不是事实不一致，没有改文案）：
  - 日本 jp.pr.revocation-outcome：英文两次写 Article 22-6，中文只写一次"第22条の6"。按集合比后相同。
  - 加拿大 CA-R30：中文"11 月新规"，英文 "The November instructions"。按月份名对应后相同。
  - 起初试过把中文"N 月"一律去掉，结果加拿大 CA-R57"当地居住 16 月"与德国 DE-C19-months"21–27 月"（都是期间）误报，改为上面的月份名对应。

### `b1cebc3a` Test：5 处生效日与切换日补前一天与当天用例（PROGRESS 3883）

体检 P2-1。期望值按现行代码，并逐一对照来源快照：

| 位置 | 用例 | 来源 |
| --- | --- | --- |
| 英国 SW 21.2(a)，`uk-hc791-215.test.ts` | 护工许可起始 2025-05-11 → row A `PASS`；起始 2025-05-12 → `UNKNOWN`（问是否截止前申请）。起始 2025-06-01，CoS 2025-05-11 → `UNKNOWN`；CoS 2025-05-12 → row C `FAIL` | SRC-814 APP SW11："an application made before 12 May 2025" |
| 新西兰工资表切换日，`new-zealand-skilled.test.ts` | Green List Work to Residence，职业 721216（中位数加 15%），时薪 $38.59：经验起算 2026-03-08 → NZ-P5-3-JOB `MET`；2026-03-09 → `NOT_MET` | SRC-237 SR5.15.1："18 August 2025 - 8 March 2026 … $38.59"，"From 9 March 2026 … $40.25" |
| 加拿大费表 2026-04-30，`canada-federal-full.test.ts` | R27 付款日 2026-04-29 → `UNKNOWN` 带 PD-258；2026-04-30 未确认 → 同上；2026-04-30 已确认（`newFeeScheduleConfirmed`）→ `MET`，CAD 1675；2026-05-01 → `MET` | SRC-264："On April 30, 2026, fees will increase for all permanent residence applications" |
| 西班牙新条例 2025-05-20，`spain-full.test.ts` | 原有 2025-05-19 → 只剩 ES-TRANSITION；新增 2025-05-20 → 不含 ES-TRANSITION | SRC-338 RD 1155/2024 DF 4（公布后 6 个月生效）、DT 2 |
| 美国 I-864 2026 年贫困线，`united-states-full.test.ts` | I-485 递交 2026-02-28 → C25-SUPPORT-INCOME `UNKNOWN`，不算门槛；2026-03-01 → `MET`，USD 27050（2 人 $21,640 的 125%） | SRC-304 I-864P："effective beginning Mar. 1, 2026" |

新西兰一项没有照体检的写法（SMC 邀请日 2026-03-08／03-09）：SMC 邀请日早于 `smcFrom`（2026-08-24）的申请走旧制，NZ-P4-3 根本不出现。改用同一个 `rateAt` 查的 Green List 时薪表：按经验起算时有效的时薪判断（SR5.15；获签后五个月内起算的按获签日，本例未填获签日）。

### `75483ad5` Test：美国入籍 913 天与新西兰入籍 1,350 天补门槛当天与差一天的用例（PROGRESS 3884）

体检 P2-2：

- 美国（`united-states.test.ts`）：原名为"913 days in the United States"、实际在美 976 天的用例，改为真正测边界。
  - 五次各 170 天离境，加一次 63 天离境（2026-10-01 出、2026-12-04 回）：2022-03-01 至 2027-02-28 共 1,826 天，在美恰好 913 天 → 该项满足，`MET`。
  - 晚一天回来：在美 912 天 → 该项不满足，`FUTURE`。
  - 出入境当天按在美计，这一计法由 913、912 两个确切数字钉住（原用例的 976 断言起同样作用）。
- 新西兰（`new-zealand.test.ts`）：
  - 2021-06-01 起为居民（2023-06-01 起持永久居民签证），每年 9 月至 12 月离境约三个月。从 2026-06-01 往回每年在境 270 天：含 2024-02-29 那一年多离境一天。合计 1,350 天 → 当天 `MET`，最早日即 2026-06-01。
  - 最近一次晚一天回来：合计 1,349 天，各年仍是 269、270 天，都超过 240 → 只有合计一项不满足，`FUTURE`。

### `4331c978` Test：引擎与政策数据源码引用的 PD、SRC 编号都须已登记（PROGRESS 3885）

- 体检 P2-3：`rules.test.ts` 新增一条，读 `packages/engine/src` 与 `packages/policy-data/src` 下全部 .ts（共 167 个）。
- 引用的 `PD-数字` 须是 `docs/pending-details.md` 的一行（`| PD-xxx |`），`SRC-数字` 须是 `docs/SOURCES.md` 一级来源表的一行。今天共 442 个 PD、471 个 SRC，全部已登记。
- 未登记时列出编号与所在文件。

### `18633b1c` Test：新西兰 SMC 与 Green List 工资表的日期键与倍数护栏（PROGRESS 3886）

- 体检 P2-6：`new-zealand-skilled.test.ts` 新增"wage tables"一组。
  - SMC 6 张表（SRC-236 SR3.10.5）：Base 与 1.1、1.2、1.5、2、3 倍。
  - Green List 5 张表（SRC-237 SR5.15.1）：Base 与 1.15、1.3、1.5、2 倍。
  - 断言各表日期键与同组 Base 相同，每档与 Base 的倍数相差小于 0.01（今天最大 0.006）。
- 例外：Green 表 2022-07-04 一档。SR5.15.1 原文为 $31.96、$35.96、$41.49，不是 $27.76 的 1.15、1.3、1.5 倍，已对照快照确认。这三个值按原文钉住。

### `9d758cee` Test：重算澳洲网页基线（PROGRESS 3887）

- 第 2 个 commit 改了澳洲一句英文说明，`pnpm baselines:update` 只有澳洲的 22 个网页快照变化（哈希值），逐项见第 2 节"门禁与基线"。

### 本提交 Docs：任务 232 报告（PROGRESS 3888）

- 本报告。

### 第 1 轮审核修正（按 commit 列）

#### `da060a64` Refactor：改革栏说明里写死的路径年数改从参数取（审核 1，PROGRESS 3889）

- `rules/es-*.ts` 共 38 行（commit 信息误写为 37 行），中英都写死的年数改取 Earned Settlement 参数：
  - es-contribution 15 行：5、10、20 年路径（`pathwayYears5/10/20`），"7 年中 5 年"（`bestYears10Year`），公共资金那条的 20 年（文件里已有的 `fallback`）。
  - es-requirements 10 行：20 年路径，非法入境加 10 年（`illegalEntryAdditionalYears`）。
  - es-protection 3 行：非法入境加 10 年，Safe and Legal 5 年路径（`protectionPathwayYearsSafeAndLegal`）。
  - es-residence 2 行：10 年或 20 年路径。
  - es-transitional 8 行："保留 5 年合格期"用文件里已有的 `YEARS`（`pathwayYears5`）。
- 另含 `evaluate.ts` 非法入境短路提示的同类 2 行（"20 年路径或额外加 10 年"）。它不在 `rules/` 下，是反证时发现的同一类问题，一并改了。
- 没有改的（改了会变输出，或不是改革参数；前两项与第三项里的"十年伴侣路线"第 2 轮已改，见"第 2 轮审核修正"，p15 原话与章节号仍保留）：
  - 英文写成单词的两处 "five-year pathway"（es-contribution、es-protection；这两句的中文数字已取参数），以及 es-requirements 中英都写成汉字或单词的"三年路径"／"three-year pathway"。
  - es-residence 遗留安排的"继续按现有安排 5 年定居"／"after five years"：说的是现行安排，不随改革参数。
  - p15 原话"至少 3 年"，"第 1 章""第 7 章"等章节号，现行路线名"十年伴侣路线"／"10-year Appendix FM partner route"。

#### `31a6f589` Chore：`baselines:update` 三步都加 `--testTimeout=60000`（审核 4，PROGRESS 3950）

- 根 `package.json` 的 web、engine、game 三步都加，与各包 `test` 脚本一致。

#### `644f066e` Test：英国 70 例中英比对另比结构（审核 5，PROGRESS 3951）

- `bilingual.test.ts`：每条路径的 id、status、earliestDate，与每个检查的 id、status、kind、fee，中英两次运行须完全相同；用例名改为 "has the same structure, dates and figures in both locales"。其他国家已有的结构比对不变。

#### `f2b100c7` Fix：中文表示期间的"N 月"改为"N 个月"（审核 2，PROGRESS 3952）

- grep 引擎与参数全部中文文案里"数字或插值 + 月"共 23 处，表示期间的 6 处改为"个月"：
  - 加拿大 CA-R57（`canada-full/atlantic.ts`）：当地居住 16 个月。
  - 德国 DE-C19-months（`germany-mobility.ts`）：期限为 21–27 个月，已确认 … 个月，计入待核月份后至多 … 个月（3 处）。
  - 希腊 LT-07（`greece-settlement.ts`）：获批后连续离欧满 … 个月；前蓝卡特别注记可连续离欧 … 个月（2 处）。
- 其余 17 处是日历月，没动：如"11 月新规""2 月 29 日""2026 年 12 月起提交"、勃兰登堡"… 年 … 月初起"、日本"前一年 2 月"。
- `germany-mobility.test.ts` 断言旧写法的 13 行（16 处）同步改。英文不变。

#### `2860c2ce` Fix：日本 jp.pr.revocation-outcome 中文补"第22条の6"（审核 3，PROGRESS 3953）

- 第二句改为"法务大臣拟依据第8或第9号取消时，按第22条の6，原则上依职权变更为其他在留资格……"，与英文 "Article 22-6 calls for conversion to another status" 一致。英文不变。

#### `77b4ea70` Test：重算日本、德国、希腊网页基线（PROGRESS 3954）

- 只有 zh-CN 哈希变化，共 13 个快照，逐项见第 2 节"第 1 轮审核修正的验证"。

#### `bed374a8` Docs：报告补第 1 轮审核修正（PROGRESS 3955）

### 第 2 轮审核修正（按 commit 列）

#### `893e2919` Fix：改革栏 5 句里写成单词或汉字的年数改为取参数的数字（PROGRESS 3956）

中英文都从同一参数取数，英文写成 "5-year pathway"、"after 5 years"：

| 句子（检查） | 参数 | 改动 |
| --- | --- | --- |
| ES-HIGHEST-TALENT 说明（`es-requirements.ts`） | `pathwayYears3` | 中文"三年路径"→"3 年路径"；英文 "three-year pathway"→"3-year pathway" |
| ES-BRITISH-CONNECTION，家庭许可所依据的家庭成员为 British citizen（`es-contribution.ts`） | `pathwayYears5` | 英文 "five-year pathway"→"5-year pathway"（中文第 1 轮已取参数） |
| ES-BRITISH-CONNECTION，Appendix FM 10 年伴侣路线（`es-contribution.ts`） | 现行法 `familyPartnerQualifyingYearsTen`（SETF 3.1） | 中文"十年伴侣路线"→"10 年伴侣路线"；英文本来就是 "10-year"，只改为取参数 |
| ES-PROTECTION-PATHWAY，未填 Safe and Legal Route（`es-protection.ts`） | `protectionPathwayYearsSafeAndLegal` | 英文 "five-year pathway"→"5-year pathway"（中文第 1 轮已取参数） |
| ES-ROUTE-GROUP，Legacy Safe and Legal Routes（`es-residence.ts`） | 现行法 `protectionQualifyingYears`（SRC-023 STP 3.1） | 英文 "after five years"→"after 5 years"；中文"5 年定居"改为取参数，写法不变 |

- Legacy 一句用现行法参数的理由：SRC-001 p26 说这几条遗留路线 "Settlement after five years, subject to route requirements"，即不进改革框架、沿用现有安排。引擎的现行法栏也把 LEGACY_SAFE_AND_LEGAL 按 STP 的 `protectionQualifyingYears` 计。
- 仍保持原样的（没有对应参数）：
  - es-contribution 最低收入假设里 p15 的原话"至少 3 年"／"at least 3 years"：这是来源里与 Table 1 不同的另一种说法（PD-041），引擎按 Table 1 的 `bestYears10Year` 计算，没有参数对应 p15。
  - "第 1 章""第 7 章"／"Chapter 1""Chapter 7"等章节号。
  - es-contribution 收入说明里"当期收入可能补足缺少的一年"：这里的"一年"是"还差一年"这一判断分支本身（已记录年数 = 所需年数 − 1），不是路径年数。

### 第 3 轮审核修正（按 commit 列）

#### `f4d42dbe` Chore：任务 191 冻结指纹纳入 `pnpm baselines:update`（审核 2，PROGRESS 3959）

- `apps/web/test/uk-sw-settlement-191.test.tsx` 加一个开关：
  - `UPDATE_FINGERPRINTS=1` 时，两组 origin/main 用例不再比较指纹，而是把算得的值写回 `test/fixtures/uk-task191-main-inputs.json`。
  - 在 `afterAll` 里写一次，`JSON.stringify(…, 2)`，与现有文件格式逐字节一致。
  - 不设开关时照旧比较。
- 根 `package.json` 的 `baselines:update` 在网页快照一步之后加一步：`UPDATE_FINGERPRINTS=1` 跑这个文件里名称含 `origin/main` 的用例。

#### `cdb37bdb` Fix：现行法家庭伴侣说明的"五年伴侣许可"改为取参数（审核 1，PROGRESS 3960）

- `rules/current-law/family.ts`（CL-FAMILY-FINANCIAL 的假设）：
  - 中文"已申报的五年伴侣许可"→"已申报的 5 年伴侣许可"；英文 "five-year partner grant"→"5-year partner grant"。
  - 都取 `familyPartnerQualifyingYearsFive`（SRC-024 E-ILRP.1.3(1)）。
- 保持原样：SETF 3.2、SETF 7.3 的"至少 1 年"／"at least one year"（`family.ts` 两处假设）。
  - policy-data 里没有对应参数：这一年只出现在说明"本工具未核对""本工具未计入"的假设里，引擎不用它判断。
  - 只为一句说明新增参数不在本次范围。

#### `3c17e70f` Docs：报告补第 3 轮审核修正（PROGRESS 3961）

### 第 4 轮审核修正（按 commit 列）

#### 本提交 Chore：评审包纳入 `pnpm baselines:update`（PROGRESS 3962）

- 根 `package.json` 的 `baselines:update` 里，engine 那一步顺带跑 `test/golden.test.ts`：
  - 文件列表加上 `test/golden.test.ts`；
  - 名称过滤从 `' default-locale output is unchanged$'` 改为 `' default-locale output is unchanged$|keeps its conclusion under both rule sets$'`。
- 这一步本来就带 `--update=all`，所以黄金用例的两份文件快照随之一次重算：`__snapshots__/golden-cases.json` 与 `docs/review/adviser-packet.md`。
- 只改脚本，没有新增步骤或工具。本报告也在这一提交里补上。

## 2. 怎么验证的

### 输出不变

- 标题模板：改前改后各导出一次 45 条规则的 `ruleSetId`、`id`、`title`、`titleEn`，`cmp` 逐字节相同。`bilingual.test.ts`（含 33 个 fixtures 的英国默认语言快照）与 `golden.test.ts` 通过，快照没有更新。
- 基线：见下文"门禁与基线"。

### 每条新测试的改坏验证（改坏 → 跑对应单个测试文件 → 改回）

改坏都在工作区里临时做，跑完立即改回，`git status` 确认干净。

| 测试 | 改坏 | 结果 |
| --- | --- | --- |
| 中英标题数字 | ES-BRITISH-CONNECTION 中文恢复写死"5 年路径"，`pathwayYears5` 改 6（体检场景） | 失败：expected [ '6' ] to deeply equal [ '5' ] |
| 同上（对照） | 改模板后同样把 `pathwayYears5` 改 6、`longResidenceQualifyingYears` 改 11 | 通过，6 条受影响的中英标题一起变 |
| 英国 70 例日期与数字 | ES-EARNINGS-3Y 中文说明的门槛改用 `earningsThreshold5Year` | 70 例中 56 例失败（ES-EARNINGS-3Y explanation） |
| 加拿大双语 | CA-R04 中文首卡期限写死 181 天 | 失败：CA-R04 explanation [ '180' ] ≠ [ '181' ] |
| 德国双语 | 费用说明中文金额加 1 | 失败：DE-C66 explanation |
| 希腊双语 | C-06 中文罚款写死 €150 | 失败：C-06 explanation |
| 新西兰双语 | NZ-P2-7 中文费用写死 NZ$310 | 失败：NZ-P2-7 explanation |
| 西班牙双语 | ES-N15 中文表格号写成 790-062 | 失败：ES-N15 title |
| 澳洲双语 | AU-RETURN-5001 中文条号写成 5010 | 失败：AU-RETURN-5001 explanation |
| 日本双语 | 永住手续费上限中文写死 JPY 100000 | 失败：jp.pr.approval-fee explanation |
| 爱尔兰双语 | IE-D01 中文年龄写死 18 | 失败：IE-D01 explanation |
| 马来西亚双语 | 归化证书费中文写死 RM350 | 失败：my.cit.certificate-fee explanation |
| 葡萄牙双语 | 国籍程序费中文写死 EUR 205 | 失败：PT-A11-FEE explanation |
| 美国 58 例 | US-C45-FEE-RELIEF 中文减费门槛写死 200% | 58 例全部失败 |
| 英国 SW 21.2(a) | `e.validFrom < cutoff` 改 `<=` | 失败：expected 'PASS' to be 'UNKNOWN' |
| 同上 | `sponsorshipCertificateDate >= cutoff` 改 `>` | 失败：CoS 当天不再落 row C |
| 新西兰切换日 | `rateAt` 的 `d <= date` 改 `<` | 失败：expected 'MET' to be 'NOT_MET' |
| 加拿大费表 | 去掉当天须确认的条件 | 失败：未确认的当天不再待定 |
| 同上 | `date >= fees.from` 改 `>` | 失败：确认的当天不再按新费表 |
| 西班牙新条例 | `filedOn < residenceLawFrom` 改 `<=` | 失败：当天只剩 ES-TRANSITION |
| 美国 I-864 | `formalApplicationOn >= i864Effective` 改 `>` | 失败：当天不再按 2026 年标准 |
| 美国 913 天 | 参数 913 改 976（体检场景）、改 914、改 912；`count(d) >= need` 改 `>` | 4 种都失败 |
| 新西兰 1,350 天 | 参数 1350 改 1351（体检场景）、改 1349；`c.total >= total` 改 `>` | 3 种都失败 |
| PD 与 SRC 登记 | `engine/src/pilot.ts` 加注释引用 PD-999；新西兰参数文件加注释引用 SRC-999；`pending-details.md` 把 PD-258 一行改成 PD-25x | 3 种都失败，列出 `PD-999 in pilot.ts` 等 |
| 新西兰工资表 | SMC Amber 表删掉 2026-03-09 一行；SMC Twice 表该档改 72；Green Plus30 表该档改 45.05；Green Plus15 的 2022-07-04 改成倍数 31.92；Green Base 单独加一行 2027-03-01 | 5 种都失败 |

### 单个测试文件

开发中逐个跑了改动涉及的测试文件（`--maxWorkers=2`），全部通过：

- `bilingual` 207、`rules` 46、`uk-hc791-215` 159；
- `japan-full` 253、`ireland-full` 156、`spain-full` 6、`canada-federal-full` 39、`malaysia-full` 136、`germany-full` 53；
- `australia-full` 97（另与 `australia-family` 合跑 178）、`new-zealand-full` 63、`new-zealand-skilled` 39、`new-zealand` 40；
- `greece-full` 57、`portugal-full` 124、`united-states-full` 1,134、`united-states` 25。

另跑了 engine 的 `tsc --noEmit`（通过），并对改动文件跑了 eslint 与 prettier 检查。`japan-full`、`ireland-full`、`malaysia-full` 原本就不是 prettier 格式，只按原样式改了几行，没有整体重排。

### 门禁与基线

- `pnpm baselines:update`（经排队脚本）：
  - 第一次与第二次：web 一步更新了 22 个快照，随后 `japan-task172-compat` 的 "game ending: engineer" 在默认 5,000 ms 超时（单独跑约 5.2 s，与本分支无关），`&&` 后的 engine、game 两步没有跑。
  - 第三次：同样三步，只给 web 一步加 `--testTimeout=60000`（与 web 的 `test` 脚本一致），经排队脚本跑完，退出码 0。web 12 个文件 367 个基线测试通过；engine 33 个英国默认语言快照不变；game 内容包基线 4 个不变。最终快照差异与第一次逐字节相同。
- 快照差异只在澳洲，共 22 个，都是结果 JSON 的哈希：
  - `source-page-links.test.ts.snap`："au keeps the origin/main assessment output" 的 en 三个日期（2025-11-21、2026-12-02、2027-07-01），zh-CN 不变。
  - `australia-task162-compat.test.ts.snap`：19 项中 8 项，都是含配偶路径（AU-PARTNER）的用例：day after old cutoff across all pathways、historical combined application、legacy 820 earlier historical summary、legacy proposed 820 overlapping summary、legacy unversioned Australia form、offshore lodging before surcharge、old cutoff across all pathways、ordinary onshore at surcharge commencement。
  - `australia-task173-compat.test.ts.snap`：23 项中 13 项，除上面 8 项同名用例外，还有 Pacific combined lodgement on verification day、dated offshore standard partner answer、dated onshore standard partner answer、legacy 820 same-day historical summaries、missing fee answers on verification day。
  - 归因核对：只把澳洲那句英文临时改回，三个文件里的澳洲用例（47 个）对 main 的快照全部通过；改回修正后差异重现。其他国家与英国零差异。
- 全量门禁（经排队脚本，在基线快照提交前的工作区上跑）：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && VITEST_MAX_WORKERS=4 pnpm test && pnpm --filter web build`，退出码 0。
  - lint、typecheck：6 个包全部通过。
  - 测试：error-report 3、policy-data 86、engine 8,248（另跳过 1；比体检时的 8,170 多 78 个）、game 1,633、web 5,317、scripts 34，全部通过。
  - web build：96 页。

### 第 1 轮审核修正的验证

- 审核 1（年数取参数）：
  - 逐字节不变：把 `textFor` 临时改为同时记下每次调用的中英两段文字，改前改后各跑一次同一组测试（es-* 6 个、bilingual、golden、evaluate、aggregate、short-circuit、uk-hc791-215、skilled-worker-settlement-191、country-result，另加一个只为走到 Safe and Legal 非法入境分支的临时用例，不提交）。去重后各 3,880 对，逐字节相同。改动的每一句改前都在记录里出现过。
  - 反证：把 `pathwayYears5/10/20`、`illegalEntryAdditionalYears`、`bestYears10Year`、`protectionPathwayYearsSafeAndLegal` 临时改成别的值再跑。旧代码有 53 对文字停在旧年数，新代码 0 对。剩下 9 对含"20 年路径"的来自没改的 `protectionPathwayYearsCore`，属正常。
  - 英国 33 个默认语言快照在 `baselines:update` 中不变。
- 审核 2（"个月"）：
  - 只把三处源文件临时改回：`source-page-links` 的 de、gr 两个新快照失败；`germany-mobility.test.ts` 20 个用例失败。
  - 同时换回 main 的快照，de、gr 用例全部通过。可见德国、希腊的快照变化只来自这一改动。
  - 加拿大 CA-R57 没有快照或测试覆盖中文说明（网页基线的加拿大档案不含 AIP）。
- 审核 3（日本条文号）：
  - 只把这一句临时改回：日本 11 个新快照失败（`japan-task172-compat` 10 个，`source-page-links` 1 个）。
  - 同时换回 main 的快照，日本 22 个用例全部通过。可见日本的快照变化只来自这一改动。
- 审核 4（时限）：
  - `japan-task172-compat.test.ts` 按默认 5 s 跑："game ending: engineer" 超时失败（17 过 1 败）。
  - 加 `--testTimeout=60000` 后 18 个全部通过。
  - 改后的 `pnpm baselines:update` 经排队脚本一次跑完，退出码 0：web 12 个文件 367 个，engine 33 个，game 4 个。
- 审核 5（结构）：
  - 英文运行时把 ES-KOL 的状态改成 UNKNOWN：70 例中 67 例失败。
  - 英文运行时去掉路径最早日期：61 例失败。
  - 英文运行时去掉学生资金检查的 kind：0 例失败。70 例里没有学生，英国检查也都没有 fee，所以 kind、fee 两项今天的用例比不到；id、status、earliestDate 有效。
- 基线（`pnpm baselines:update` 经排队脚本）：13 个快照变化，都只有 zh-CN 哈希，en 与其他国家零差异。
  - `source-page-links.test.ts.snap`：
    - "baseline de / old draft and share assessment / de"：德国 DE-C19-months。
    - "baseline gr / old draft and share assessment / gr"：希腊 LT-07。
    - "baseline jp / old draft and share assessment / jp"：日本 jp.pr.revocation-outcome。
  - `japan-task172-compat.test.ts.snap`：18 项中 10 项，都是含永住路径的用例，只有 zh-CN 一组哈希变化。分别是 combined with deemed re-entry、game ending: engineer、game ending: spouse、general at commencement、general before commencement、inactive family stay evidence、pending, included at filing、permanent residence via family、permanent resident，以及 game save and ending link 的 result（中文结果）。
- 全量门禁（第 1 轮修正后，经排队脚本，在新快照提交前的工作区上跑）：退出码 0。lint、typecheck 6 个包通过；测试 error-report 3、policy-data 86、engine 8,248（另跳过 1）、game 1,633、web 5,317、scripts 34 全部通过；web build 96 页。

### 第 2 轮审核修正的验证

- 文字层面：同样临时让 `textFor` 记下中英两段文字，改前改后各跑同一组 14 个测试文件。改前 3,878 对，变化的只有 8 对，即上表 5 句；Legacy 那句因抵达日不同出现 4 次。其余逐字节相同。
- 反证（临时改参数）：`pathwayYears3` 改 4、`pathwayYears5` 改 6、`protectionPathwayYearsSafeAndLegal` 改 7、现行法 `familyPartnerQualifyingYearsTen` 改 11、`protectionQualifyingYears` 改 6。这 5 句中英文都随之变成 4、6、7、11、6，旧写法（三年、five-year、after five years、十年等）0 处残留；改回后复原。
- `pnpm baselines:update`（经排队脚本，一次跑完，退出码 0）共 15 个快照变化；另外黄金用例的评审包（`docs/review/adviser-packet.md`，英文）用 `vitest run test/golden.test.ts -u` 更新：
  - engine `bilingual.test.ts.snap`：7 个 fixtures 的中文快照各一行，"列为三年路径"→"列为 3 年路径"（ES-HIGHEST-TALENT）。这 7 个是 CL-GLOBAL-TALENT-THREE-YEARS、CL-INNOVATOR-FOUNDER-THREE-YEARS、ES-OFFICIAL-P19-INDIVIDUAL-A、ES-OFFICIAL-P31-INDIVIDUAL-B、ES-OFFICIAL-P45-INDIVIDUAL-A／B／C。
  - `docs/review/adviser-packet.md`：42 行。37 行 "three-year pathway"→"3-year pathway"，5 行 "British connection for the five-year pathway"→"5-year pathway"。
  - web `compare-snapshot-compat`："baseline uk / result and comparison snapshot compatibility"（哈希 20 行）。
  - web `source-page-links`："baseline uk / old draft and share assessment / uk"（en 与 zh-CN 哈希）。
  - web `task175-compat`：en、zh-CN 各两项（SKILLED_WORKER MAIN；STUDENT MAIN / SKILLED_WORKER MAIN）。
  - game `content-pack-baseline`：skilled-worker（assessments、state）与 family-partner（assessments）。游戏按英文运行，季度数、事件序列与结局不变，只是评估文字的哈希变化。
  - 按内容看：英国网页与游戏 skilled-worker 的变化来自 Highest Talent 一句，family-partner 来自 British connection 家庭一句。
  - 其他国家零差异。
  - 另有 `apps/web/test/fixtures/uk-task191-main-inputs.json`，是任务 191 冻结的 origin/main 指纹，不在 `baselines:update` 范围内，第一次全量门禁才发现（`uk-sw-settlement-191.test.tsx` 16 个用例失败）。按以往做法（如 `3810459a`）刷新：14 个 Skilled Worker 用例与游戏结尾链接的 en、zh-CN 指纹共 30 个；其余字段（statuses、saveFingerprint 等）不变。
- 归因核对：只把这 4 个源文件临时改回，上述新快照全部失败（engine 8、web 6、game 2），新指纹也 16 个全部失败；同时换回 main 的快照与指纹，则全部通过（engine 208、web 14、game 4、指纹 16）。可见这些变化只来自这次改动。
- 全量门禁（经排队脚本，在新快照提交前的工作区上跑）：第一次（基线重算后）只有 web `uk-sw-settlement-191.test.tsx` 16 个用例失败，即上面的任务 191 冻结指纹；刷新后重跑，退出码 0。lint、typecheck 6 个包通过；测试 error-report 3、policy-data 86、engine 8,248（另跳过 1）、game 1,633、web 5,317、scripts 34 全部通过；web build 96 页。

### 第 3 轮审核修正的验证

- 审核 2（指纹纳入脚本）：
  - 零差异：没有文案改动的树上，经排队脚本跑一次 `pnpm baselines:update`。新加的一步跑了 16 个用例并写回 fixture，内容逐字节不变；`git diff` 只剩本次改的两个文件。
  - 自动刷新：临时把 CL-SW-SALARY 的英文标题改成 "…(general salary threshold)"，经排队脚本再跑一次。
    - fixture 中 14 个用例与游戏结尾链接的 en 指纹共 15 个被自动改写，zh-CN 不变（中文没改），其他字段不变。
    - 网页 4 个、游戏 1 个快照也照常更新。
    - 不设开关跑这两组用例，16 个通过。
    - 之后用 `git checkout` 复原全部改动。
- 审核 1（家庭伴侣一句）：
  - 反证：临时把 `familyPartnerQualifyingYearsFive` 改成 6，3 个家庭 fixture 的中英假设都变成"已申报的 6 年伴侣许可"／"recorded 6-year partner grant"；参数已复原。
  - 基线（经排队脚本，退出码 0）：
    - engine 3 个中文快照，即 CL-FAMILY-FIVE-YEAR-SAVINGS-PASS、CL-FAMILY-FIVE-YEAR-SAVINGS-SHORT、CL-FAMILY-PARTNER-FIVE-YEARS，各 2 行（规则假设与汇总假设），"五年"→"5 年"。
    - 游戏 family-partner 的 assessments 哈希（游戏按英文运行）。
    - 网页快照与任务 191 指纹不变。
    - 评审包 `docs/review/adviser-packet.md` 4 行 "five-year partner grant"→"5-year partner grant"，用 `vitest run test/golden.test.ts -u` 更新。
  - 归因核对：只把 `family.ts` 改回，新快照失败（engine 4、game 1）；同时换回 main 的快照则全部通过（engine 208、game 4）。
- 全量门禁（经排队脚本，在新快照提交前的工作区上跑）：退出码 0。lint、typecheck 6 个包通过；测试 error-report 3、policy-data 86、engine 8,248（另跳过 1）、game 1,633、web 5,317、scripts 34 全部通过；web build 96 页。

### 第 4 轮审核修正的验证

- 经排队脚本，在没有改动的树上跑一次 `pnpm baselines:update`：
  - engine 一步跑了 2 个文件 34 个用例（33 个默认语言快照加黄金用例 1 个），退出码 0。
  - `git diff` 只剩 `package.json`，零差异。
- 临时把 CL-SW-SALARY 的英文标题改成 "…(general salary threshold)"，经排队脚本再跑：
  - `docs/review/adviser-packet.md` 被自动更新，19 行标题随之改变；`golden-cases.json`（只记结论）不变。
  - 网页 4 个、任务 191 指纹、游戏 1 个也照常更新。
  - 之后用 `git checkout` 复原。
- 只改了脚本，按审核要求没有再跑全量门禁。

## 3. 没做或没验证的

- 体检 P1-1 (c) 还建议共用断言一并比较 id、status、kind、fee、earliestDate。第 1 轮审核后已为英国 70 例补上（`644f066e`）；其他国家按审核要求保持各自已有的结构比对。
- 没有比 assumptions 与 `notChecked`（体检建议不比 assumptions）。
- 其他国家只接在已有的双语用例上，多为空白问卷或单一请求。问卷填得较全时说明里的金额、日期，只有英国 70 例与美国 58 例覆盖。
- 体检提到新静态测试"可以顺带取代"马来西亚那条与 `rules.test.ts` 逐条规则的 PD 检查。没有删：马来西亚那条还钉住 PD-400–439 的编号段，brief 也没要求删。
- 新西兰切换日没有照体检写法测 SMC 邀请日，原因见第 1 节。
- 美国 US-C36-HEALTH 的 "COVID-19"／"新冠" 在比对中会误报（见第 4 节第 4 条）。它只出现在 C22-RETURN-DOCUMENT 的不利请求（`other`）里，本任务只比 `met` 请求，没有处理。

## 4. 发现与建议（范围外，不实现）

1. 【已在本任务处理：`da060a64` 取参数；第 2 轮 `893e2919` 把剩下写成单词或汉字的 5 句改为参数数字，见第 1 节"第 2 轮审核修正"】改革栏 `rules/es-*.ts` 还有约 44 行中英文都写死路径年数（体检 P1-1 的"根本改法"，如 `es-contribution.ts` 的"可走 5 年路径／the 5-year pathway is available"）。两种语言一起写死，比对测试抓不到；Earned Settlement 规则落地改参数时要一并改为取参数。
2. 【已在本任务处理：`f2b100c7`】中文里"N 月"有两种用法：日历月（加拿大 CA-R30"11 月新规"），以及期间（加拿大 CA-R57"当地居住 16 月"、德国 DE-C19-months"21–27 月"），期间通常写"N 个月"。建议期间统一写"个月"（文案改动）。
3. 【已在本任务处理：`2860c2ce`】日本 jp.pr.revocation-outcome：英文第二句写 "Article 22-6 calls for conversion"，中文同一句没有写出"第22条の6"。属于译文省略，不影响事实，可顺手补齐。
4. 美国 US-C36-HEALTH：英文 "COVID-19 vaccination"，中文"新冠疫苗"，数字比对会把 19 当作差异。以后比对覆盖不利请求时，可把中文写成"COVID-19 疫苗"，或在比对里排除病名。
5. 【已在本任务处理：`31a6f589`，三步都加】`pnpm baselines:update` 的 web 一步没有带 `--testTimeout`，按 vitest 默认 5 s 超时。`japan-task172-compat` 的 "game ending: engineer" 单独跑约 5.2 s（"game ending: spouse" 约 4.2 s），本机两次都超时，`&&` 后的 engine、game 两步因此不跑。建议在根 `package.json` 的这一步加 `--testTimeout=60000`（与 web 的 `test` 脚本一致）。
6. SRC-304 的 I-864P 快照：正文开头另有一张不带地区标题的表（2 人 $19,720／$24,650，似为 2023 年数），其后才是 2026 年 48 州表（2 人 $21,640／$27,050，与参数一致）。不影响本任务，来源检查时可留意。
7. 【已在本任务处理：`cdb37bdb`；"至少 1 年"没有对应参数，保留，理由见第 1 节"第 3 轮审核修正"】现行法规则里也有写成单词的年数，不在本次"改革栏这几句"的范围内，未改：`rules/current-law/family.ts` 的"五年伴侣许可"／"five-year partner grant"（有 `familyPartnerQualifyingYearsFive` 对应），以及 SETF 3.2 的"至少 1 年"／"at least one year"（没有对应参数）。若要一并改，英国中英快照与评审包会随之变化。
8. 【已在本任务处理：`f4d42dbe`】任务 191 的冻结指纹（`apps/web/test/fixtures/uk-task191-main-inputs.json`）不在 `pnpm baselines:update` 范围内，英国文案一变要等全量门禁才发现（第 2 轮报告与回报里提出）。
9. 【已在本任务处理：第 4 轮，engine 一步顺带跑 `golden.test.ts`】黄金用例的评审包 `docs/review/adviser-packet.md` 同样不在 `pnpm baselines:update` 范围内：英国英文文案一变，要单独跑 `pnpm --filter @uk-immigration/engine test golden -u`，否则全量门禁的 `golden.test.ts` 失败。可以照第 8 条的办法在脚本里再加一步（本次未做）。
