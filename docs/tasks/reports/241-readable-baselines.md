# 任务 241 报告：把哈希基线改成可读的语义基线（体检 audit-web P2-5）

分支 `fable/241-readable-baselines`（从 main `431b04e9` 建），PROGRESS 第 3980–3986 条；第 1 轮审核要求的两处修正见第 1 节末"第 1 轮审核修正"。只改测试、快照、测试夹具与 `package.json` 的 `baselines:update`；引擎、参数、游戏与网页代码一行没动，产品输出不变。

## 1. 做了什么（按 commit 列）

### `1d9c26b4` Refactor：来源链接基线改存一行一条（PROGRESS 3980）

- 原来每国只存"条数 + sha256"，现在是排好序的文本，一条引用一行，例如 `SRC-261 IRPR ss.61–62 → https://laws-lois.justice.gc.ca/eng/XML/SOR-2002-227.xml`。
- 12 国共 3,110 行，原来计 3,113 条。少的 3 条是同一定位写了两遍：爱尔兰 SRC-096 一处，日本 SRC-114 与 SRC-118 各一处，一条带显式 URL、一条不带，落点相同，合成一行。

### `fd42aa73` Refactor：网页评估输出基线改存可读的语义摘要，去掉哈希指纹（PROGRESS 3981）

`fingerprint` 与 `UPDATE_FINGERPRINTS` 都删掉了，网页测试里不再有哈希基线。

**评估摘要**（`apps/web/test/baseline.ts` 的 `assessment`，各处共用）。按栏分组，每条路径、每条检查各一行：

```
"ie.current-law-2026-11": [
  "IE-NATURALISATION: UNKNOWN, timeStatus MET [1460, 2026]",
  "IE-NATURALISATION / IE-NAT-CONTINUOUS: MET [2025-12-02, 2026-12-01]",
  "IE-NATURALISATION / IE-A07: UNKNOWN PD-322 [150]",
```

（第 1 轮审核后，行末还会写检查的 `kind`，例如 ` {time}`，见"第 1 轮审核修正"。）

- 每行自带路径 id（检查行再加检查 id）与状态，差异里的一行就说得清是哪条路径、哪条检查；国家在用例名里。
- 方括号里是标题与说明（路径是标题与摘要）写出的 ISO 日期和大于 10 的数字。取法就是任务 232 `expectSameFigures` 用的 `figures`，从 `packages/engine/test/helpers.ts` 导出共用，没有另写一份；排列改为日期在前、数字从小到大，方便读。
- 比 brief 的清单多两样，都取自结构化字段，不是文案：
  - 字段名含 status、date、fee 的其他字段一律列出：`timeStatus`、`timeEarliestDate`、`pathwayCompletionDate`、`travelDate`、`fee`，以及美国的 `approvalStatus`、`approvalEarliestDate`、`filingStatus`、`approvalRequirementDate`。只列 brief 那几项的话，美国"批准阶段"的状态和日期变了，基线上看不出来。
  - 检查的 PD 编号（`pendingDetails`），写在状态后面，与引擎黄金用例的写法一致。说明里提到的 PD 编号不算进数字：提不提属于措辞，例如葡萄牙网页会去掉引擎说明末尾的 "(PD-380)"，状态与字段都不变。
- `applicable: false` 的检查写成 `NOT_APPLICABLE`，与结果页的显示一致。

**中英文只存一份**（`bothLocales`）：两种语言各算一遍，断言摘要相同，再存英文那份。原来就跑两种语言的用例全部这样做；原来只跑一种语言的（新西兰、美国、希腊任务 159、澳洲任务 162、任务 175，以及日本、澳洲的旧游戏结局）照旧。全部双语用例里只有两处写法差异，都在爱尔兰，都不是事实不一致，所以没有改文案，而是让 `figures` 认得它们：

| 英文 | 中文 | 处理 |
| --- | --- | --- |
| COVID-19 automatic extensions | 新冠自动延期 | 病名里的 19 不算数字 |
| no extra day for 29 February | 闰日不另加天 | "闰日"记作 29 |

**入口合并**（`mergeEqual`）：同一用例的几个入口（直接求值、本机草稿、`#s=` 与 `#draft=` 链接、旧对比等）输出相同时只存一份，键名列出全部入口，如 `"direct, saved, shared, legacy"`。哪个入口以后走样，差异里会看到它从这个键里分出来。

**不是评估结果的值**：

| 原来的指纹 | 现在 |
| --- | --- |
| 12 国对比页的草稿、页面状态、校验错误（每份不到 0.5 KB） | 直接存可读内容；再分享的链接解码后存答案 |
| 对比页的 `resultHash` | 改为断言：打开 `#s=` 链接时就是该链接本身，其余为空（12 国今天都如此） |
| 日本、希腊、葡萄牙、爱尔兰再分享出的链接 | 不存第二份：解码后与夹具里旧链接的答案逐字段比较。葡萄牙任务 164 有 4 例先去掉已知不再写入的 4 个家庭答项；爱尔兰与葡萄牙任务 174 原来就有逐字节相同的断言，沿用 |
| 美国、日本、新西兰的旧游戏存档（12–27 KB） | 读回存档只重算评估：其余字段断言与夹具里的存档相同，评估存摘要 |

**任务 191**：`uk-sw-settlement-191.test.tsx` 的两组 origin/main 用例改用同样的快照，用例名改为 `baseline uk / task 191 …`；夹具里的 `expected` 与没人读的 `saveFingerprint` 删去，草稿与链接原样保留。这个文件并入 `baselines:update` 网页那一步的文件列表，原来单独的一步去掉，仍是一条命令重算全部。

### `aaa9c0ea` Refactor：英国游戏基线改存可读字段，去掉存档摘要（PROGRESS 3982）

`packages/game/test/content-pack-baseline.test.ts` 四个角色，每个角色存：

- `events`：事件与选项的序列，如 `1/3 common-tax: plan`（游戏年/季度、事件 id、选项 id）；`eventCount`、`quarterCount`、`ending` 照旧。
- `assessments`：每季度每个规则集一行，日期、结论、最早日期、进度，如 `2025-09-15 current-law-2026-11 LIKELY_NOT_ELIGIBLE 2029-06-15 25%`。
- `rules`：第一季度列出全部规则的状态，之后只列有变化的，如 `2029-06-15 CL-FAMILY-FINANCIAL FAIL`。原来的季度摘要含每条规则的状态，这样写不丢，又不必每季度重复一遍。
- `stats`：结局时的五项属性。

`firedEvents` 与事件日志在四个角色里逐项相同，不另存。用例名里的 "final save" 改为 "ending"。

### `b439f259` Docs：任务 241 报告（PROGRESS 3983）

### 第 1 轮审核修正（按 commit 列）

#### `291b1756` Test：删掉两组旧用例里与新组输入相同的部分（审核 2，PROGRESS 3984）

先逐字段核对了同名用例的输入：

| 旧组 | 草稿 | 分享链接 |
| --- | --- | --- |
| 澳洲任务 162，18 例 | 与任务 173 读的是同一份夹具草稿 | 6 例逐字节相同，12 例不同 |
| 葡萄牙任务 164，15 例 | 与任务 174 读的是同一份夹具草稿 | 11 例逐字节相同，4 例不同 |

**删掉的**（输入与新组完全相同，新组照旧存着同样的摘要）：

- 澳洲 6 例：old cutoff across all pathways、day after old cutoff across all pathways、missing fee answers on verification day、old authorised paper RRV for former-pr、legacy proposed 820 overlapping summary answers、legacy 820 same-day historical summaries。
- 葡萄牙 11 例：all-targets、boundary-ordinary-with-old-negative-evidence、ordinary-positive-under-either-answer、ordinary-integration-failure、ari-family-first-grant、ari-family-renewal-post-reform、ari-investor-renewal、ari-conversion、both-renewals、free-movement、unsubmitted-renewal。
- 澳洲任务 162 的旧游戏存档与结局链接用例：任务 173 的游戏用例读同一份存档、重放同一条链接，断言也相同。葡萄牙的两个游戏用例结局链接不同，都保留。
- 其余 16 例里"直接求值"与"本机草稿"两个入口：用的就是上面那份相同的草稿。
- 夹具里 17 条重复的链接。草稿留着，任务 173、174 还在读。

**保留的**（链接不同，两组都在）：澳洲 12 例、葡萄牙 4 例，只存两种旧链接读出来的结果，用例名改为 `… older share / …`。

- 结果为什么相同：旧链接多带了当时还写进链接、如今不再问的答项（澳洲是 `noFurtherStay` 与 `fees.paperReturnApplication`，葡萄牙是 4 个家庭答项）；澳洲另有一例是没有版本号的旧表单。读链接时这些答项被去掉、旧表单被迁移，所以两条链接解码后的草稿逐字段相同，交给引擎的答案也相同。16 例、`#s=` 与 `#draft=` 两种前缀都用临时测试核对过。

**直接断言没有丢**：任务 162 的费用状态与 PD 汇总、任务 164 的 art. 101 与住房状态，新组里没有。两组的 18 份与 15 份草稿照旧逐份核对，改成不存快照的用例（`task 162 keeps the fee statuses of old drafts / …`、`task 164 keeps the art. 101 and housing statuses of old drafts / …`）。

#### `63025c7e` Test：评估摘要写出检查的 kind（审核 1，PROGRESS 3985）

- `kind` 写在检查行末尾，例如 `AU-CITIZENSHIP / AU-CIT-pledge: UNKNOWN [12] {afterApproval}`。
- **默认不写的是 `requirement`**。它最常见：有 kind 的路径里共 11,310 行检查，它占 8,145 行（72%）。
- "没有 kind"不等于 `requirement`（结果页不显示分组标签），所以也写出来：个别检查没有时写 `{no kind}`；整条路径的检查都没有时，只在路径那一行末尾写一次 `{no kinds}`。后一种是英国，以及网站还没加 kind 的引擎直接输出。
- 澳洲、葡萄牙、希腊、新西兰的 kind 是网站加的，引擎直接输出里没有。澳洲任务 173、葡萄牙任务 174 的 `direct` 改为先过网站现成的显示函数（`presentAustraliaResult`、`portugalPathwayView`，游戏也用它们），照旧与其他入口合成一份。希腊没有导出这样的函数，新西兰的 `direct` 含没选的路径，这两国的 `direct` 仍按引擎原样单独存，希腊因此多 43 KB。
- 体积没有变大：13 份快照合计 1,501 KB，上一提交删重后 1,398 KB，加 kind 后 1,484 KB，仍比审核前小。增加的 86 KB 里约一半是希腊单独存的 `direct`。

#### 本提交 Docs：报告补第 1 轮审核修正（PROGRESS 3986）

## 2. 怎么验证的

### 没有用例丢失

用一次性脚本对照改前改后的快照文件：

- 原有 373 个快照名全部还在，其中 4 个游戏用例按上文改名；另加任务 191 的 15 个（14 份旧草稿与链接、1 个结局链接，结局的中英两个用例合成一个）。
- 每个用例里的入口也逐个对上。除语言一层合并外，没有自己名字的只有改成断言的 `encoded`、`resultHash`，以及来源链接的 `count`、`sha256`。新西兰的 `laterShare.shared`、`laterShare.legacy` 改名 `laterShared`、`laterLegacy`。

### 反证（改坏 → 跑 → 改回）

改的都是源码，跑完改回，最后源码与快照零差异。网页共 382 个基线用例（第 1 轮审核删重后为 364 个），游戏 4 个。

| 改动 | 失败的用例 | 差异里看到的 |
| --- | --- | --- |
| 判断：加拿大 CA-R02 的条件取反 | 3 个，都是 ca | `- "CA-RESIDENCY / CA-R02: MET [46, 730, 1826]"`<br>`+ "CA-RESIDENCY / CA-R02: NOT_MET [46, 730, 1826]"` |
| 金额：爱尔兰发证费参数 950 改 1050 | 6 个，都是 ie | `- "IE-NATURALISATION / IE-A10: UNKNOWN PD-323 PD-339 [950]"`<br>`+ "IE-NATURALISATION / IE-A10: UNKNOWN PD-323 PD-339 [1050]"`，其余 4 条路径同样 |
| 金额只在中文说明里写错（加 50） | 同上 6 个，报 "zh-CN differs from en" | IE-A10 一行 `[950]` 对 `[1000]` |
| 只改措辞：爱尔兰中英文各一句，澳洲、英国英文说明各一句，一个游戏事件的标题与选项 | 0 个 | 没有差异。同样的改动放回旧的哈希基线上，网页翻转 39 个用例、游戏 1 个 |
| 一个来源定位：`IRPR ss.61–62` 改 `ss.61–63` | 1 个（ca 来源链接），评估基线不变 | 一行变化 |
| 游戏：一个选项多花 100 | 1 个（skilled-worker） | `- "money": 40046`<br>`+ "money": 39946` |
| 游戏：喂给引擎的收入记成六成 | 2 个 | `- "2029-06-15 CL-FAMILY-FINANCIAL FAIL"`<br>`+ "2027-06-15 CL-FAMILY-FINANCIAL FAIL"` 等 |

### 一条命令重算全部

经排队脚本跑了两次 `pnpm baselines:update`：

- 临时改三处（改革栏 10 年收入门槛 12571 改 12581、爱尔兰发证费、一个游戏选项）后跑一次：网页更新 32 个快照（含任务 191）、引擎 31 个、游戏 1 个，评审包随之更新。再以比较模式跑全部基线用例，全部通过，没有漏掉的。
- 改回后再跑一次：零差异。

### 第 1 轮审核修正的验证

`kind` 的反证（改网站代码 → 跑网页基线 → 改回）：

| 改动 | 失败的用例 | 差异里看到的 |
| --- | --- | --- |
| 澳洲 AU-CIT-pledge 由 afterApproval 改为 requirement | 10 个，都是 au | `- "AU-CITIZENSHIP / AU-CIT-pledge: UNKNOWN [12] {afterApproval}"`<br>`+ "AU-CITIZENSHIP / AU-CIT-pledge: UNKNOWN [12]"` |
| 加拿大 CA-R01 由 requirement 改为 information | 3 个，都是 ca | `- "CA-RESIDENCY / CA-R01: MET"`<br>`+ "CA-RESIDENCY / CA-R01: MET {information}"` |
| 美国 US-C06-GMC 丢掉 kind | 3 个，都是 us | `+ "US-NATURALIZATION / US-C06-GMC: MET {no kind}"` |
| 澳洲的显示函数完全不加 kind | 38 个，都是 au | 各行的 kind 消失，路径行出现 `{no kinds}` |

- 快照名逐个对照：388 个变为 370 个，少的 18 个就是上面删掉的 17 例与 1 个游戏用例；其余文件的名字一个不变。删掉的 17 例，摘要在删之前与新组的同名用例逐字相同；保留的 16 例今天仍与新组相同。
- `pnpm baselines:update` 与全量门禁（同一次排队里先后跑，用的就是提交的这份文件）：
  - `baselines:update` 退出码 0，网页、引擎、游戏快照与评审包零差异。
  - 门禁退出码 0：lint、typecheck 通过；测试 error-report 3、policy-data 86、engine 8,256（另跳过 1）、game 1,645、web 5,343、scripts 34，全部通过；web build 96 页。web 比上一轮多 15 个：两组旧用例各拆成"断言"与"旧链接基线"两种，33 + 16 个，替下原来的 33 + 1 个。
- `291b1756` 单独成立：只含删重时，网页 364 个基线用例与这两个文件的 50 个用例都通过。

### 快照大小（KB；压缩后是 gzip 的大小，近似 git 实际存的大小；已含第 1 轮审核修正）

| 文件 | 改前 | 改后 | 压缩后 |
| --- | ---: | ---: | ---: |
| `australia-task162-compat.test.ts` | 8.0 | 35.0 | 2.3 → 3.3 |
| `australia-task173-compat.test.ts` | 19.2 | 107.7 | 5.0 → 5.3 |
| `compare-snapshot-compat.test.ts` | 54.4 | 47.7 | 5.8 → 5.8 |
| `greece-task159-compat.test.ts` | 45.2 | 110.3 | 6.7 → 3.6 |
| `ie-pt-task174-compat.test.ts` | 30.4 | 163.2 | 8.5 → 5.6 |
| `japan-task172-compat.test.ts` | 17.7 | 100.7 | 4.0 → 4.7 |
| `new-zealand-compat.test.ts` | 10.8 | 180.5 | 2.7 → 4.8 |
| `portugal-task164-compat.test.ts` | 13.3 | 18.8 | 3.6 → 1.4 |
| `source-page-links.test.ts` | 23.4 | 548.7 | 4.9 → 68.1 |
| `task175-compat.test.ts` | 14.1 | 61.1 | 1.9 → 2.7 |
| `uk-sw-settlement-191.test.tsx` | — | 32.4 | — → 1.8 |
| `united-states.test.tsx` | 8.2 | 48.1 | 2.0 → 2.6 |
| `content-pack-baseline.test.ts` | 1.7 | 30.0 | 0.8 → 4.3 |
| `australia-task162-inputs.json` | 78.9 | 72.5 | 10.0 → 10.0 |
| `portugal-task164-inputs.json` | 62.5 | 48.1 | 7.9 → 7.2 |
| `uk-task191-main-inputs.json` | 35.9 | 29.6 | 3.8 → 2.6 |
| 合计 | 423.5 | 1634.4 | 70.1 → 133.6 |

- 变大是因为哈希换成了内容。来源链接以外的文件压缩后合计 65.2 → 65.5，与原来相当：哈希本身压不小，重复的检查行很好压。新增的主要是来源链接，每行都带完整 URL。
- 文件大不等于差异多：改一条检查只动它自己的那几行。

### 门禁与其他

- 第 1 轮审核前的全量门禁（经排队脚本，在提交前的同一份文件上跑）：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && VITEST_MAX_WORKERS=4 pnpm test && pnpm --filter web build`，退出码 0。
  - lint、typecheck 全部通过。
  - 测试：error-report 3、policy-data 86、engine 8,256（另跳过 1）、game 1,645、web 5,328、scripts 34，全部通过。web 比改前少 1 个，即任务 191 结局链接的中英两个用例合成一个。
  - web build：96 页。
- `1d9c26b4` 单独成立：只含来源链接改动时，`source-page-links.test.ts` 100 个用例通过。
- 开发中有一次写成 `vitest run -u <文件>`，`-u` 把文件名当成了自己的取值，误跑了一遍网页全量测试（约 105 秒，没有经过排队脚本）；之后都写 `--update=all`。

### 措辞变化今后由什么来抓

- 源码审核：文案都在引擎与 i18n 的源码里，PR 差异直接就是新旧两句话。
- 任务 232 的双语测试（`expectSameFigures`）加上这里的 `bothLocales`：两种语言的日期与数字对不上就失败。
- 英国另有两份本来就可读的全文基线，没有动，措辞一改就逐句显示：`packages/engine/test/__snapshots__/bilingual.test.ts.snap`（中文）和评审包 `docs/review/adviser-packet.md`（英文）。

## 3. 没做或没验证的

- 上面两份英国全文基线仍会因措辞改动而变，也仍由 `baselines:update` 重算。它们不是哈希，用途就是给人读文案，所以保留。
- 旧哈希覆盖、新摘要不含的内容：
  - 全部文案，含 `assumptions` 与 `notChecked`。
  - 每条检查引用了哪些来源，`decidedBy`、`routeGroup`、`pathwayYears`、`policyAsOf`。英国的 `decidedBy`、`routeGroup`、`pathwayYears` 由引擎黄金用例看着；来源由来源链接基线按国家看着，但看不出某条检查换了出处。
  - 游戏存档里的物品、好感、旗标等。
- 10 以内的数字不在摘要里（英文常写成单词），例如"5 年"改成"6 年"而状态不变时看不出来。
- 没有在 CI 上跑。

## 4. 发现与建议（范围外，不实现）

1. （已在第 1 轮审核修正处理）澳洲任务 162、葡萄牙任务 164 与任务 173、174 的同名用例存着逐字相同的摘要。输入也相同的 17 例已删，链接不同的 16 例保留。
2. （已在第 1 轮审核修正处理）`kind` 已写进摘要。
3. 保留的 16 份旧链接基线可以换成一句断言："旧链接与新链接解码后的草稿相同"。这正是它们要看着的事，比各存一份摘要更直接，还能再省约 52 KB。
