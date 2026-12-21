# 任务 248 每周来源检查：两处规则变化、登记 46 份快照、七条误报规则、人机验证页原因

依据任务 247 对 2026-12-21 定时检查的分拣（"内容变化" 81 项：A 67、B 12、C 2、D 0）。表 1 的 46 份新快照由统筹在用户批准后下载，归档在私有快照库提交 06b3cc1。本任务只改公开仓库，没有下载文件，也没改 `policy-sources/`。SHA-256 都按 `policy-sources/` 里的实际文件用 `shasum -a 256` 计算。

## 1. 做了什么

### `Fix: 美国兵役登记 2026-12-18 起改为自动登记…（PD-663）`（PROGRESS 4040，`bcb845fd`）

分拣 C 类 SRC-295。

- 依据：已登记的 50 U.S.C. § 3802 快照（`2026-11-29-us-usc-50usc3802.html`）里的两条法定注释。"Repeal and Reenactment of Section" 与 "Effective Date of Repeal" 写明，Pub. L. 119-60, div. A, title V, § 535(a), (c)（2025-12-18）自颁布一年后起废止原条文，新 § 3802 "Automatic Registration" (a)(1) 由 Selective Service 局长为 18 至 26 岁之间的男性自动登记，即 2026-12-18 生效。
- 参数：`packages/policy-data/src/parameters/united-states-2026-11.ts` 的 `selective` 加 `automaticFrom: '2026-12-18'`；`unitedStatesFullSources.selective` 加来源 `SRC-295 · 50 U.S.C. § 3802 note: Pub. L. 119-60, div. A, title V, § 535(a), (c)`（链到已登记的 uscode 页）。
- 引擎：`packages/engine/src/united-states-full/naturalization.ts` 新增 `automaticRegistration()`，条件是：记录为"应登记未登记"、有出生日、N-400 收件日在 `automaticFrom` 当天或之后、收件日已满 18 岁且未满 26 岁。
  - 满足时 `selectiveService()` 返回未知，`US-C10-SELECTIVE-SERVICE` 为 `UNKNOWN`，挂 PD-663（不再挂 PD-275）。
  - 解释改写为自动登记的说明，日期与年龄都取自参数。
  - 其余情形照旧：收件日在 2026-12-18 之前、未满 26 岁仍为不满足；已满 26 岁仍按 `selectiveNonWillful`（PD-275）；已登记、无须登记、未满 18 岁、超过 26 岁加品格期间的结论不变。
- PD-663：`docs/pending-details.md` 末尾新开"美国 Selective Service 自动登记（任务 248）"一节。写明自动登记怎样执行、此前应登记未登记者的记录是否因此补上、USCIS 入籍时怎样看待此前未按期登记，官方都未公布；12 USCIS-PM D.7 仍是旧口径。还写明已满 26 岁、2000-12-18 及以后出生的人照旧按原规则，引擎暂不区分。brief 没有分配 PD 号，取现有最大号 PD-662 之后的 PD-663。
- 登记：SRC-295 改登记 SSS 新页 `2026-12-17-us-sss-required-to-register.html` 与首页 `2026-12-18-us-sss-home.html`（按出生日分三组）。
  - 原登记页 `who-needs-to-register` 2026-12-18 起是 "page moved" 跳转页，不再受检，旧快照 `2026-12-13-us-sss-who-must-register.html` 列为此前版本。
  - 备注补自动登记的注释原文与生效日；`apps/web/lib/sources.ts` 的 SRC-295 链接改到新页。
- 测试：`packages/engine/test/united-states-full.test.ts` 加两个。
  - `an unregistered man under 26 filing from 2026-12-18 is unknown, not unmet`：2026-12-17 为 `NOT_MET`，2026-12-18 为 `UNKNOWN` 并挂 PD-663。
  - `from 2026-12-18 the age 26 line still separates the old rule`：2027-03-10 收件，26 岁生日前一天为 `UNKNOWN`（PD-663）；当天满 26 岁、答"明知或故意"为 `NOT_MET`。
- 第 1 轮审核后改为按出生日分组，这个测试也随之替换，见下文"第 1 轮审核修正"。

### `Fix: 葡萄牙 CIPLE 考试报名费改为 100 欧元（SRC-482）`（4041，`e49d94a3`）

分拣 C 类 SRC-482。

- CAPLE 考试页 "Detalhes do Exame" 里 "Propina: 95,00€" 改为 "Propina: 100,00€"，240 个文字节点只这一处变；页面没写生效日。
- 照 brief 与现有写法：`cipleFee` 改为 100，定位改为 `Detalhes do Exame, price observed 2026-12-21`，不按日期分档。网页 `apps/web/lib/portugal-policy-rules.ts` 的 PT-A11-FEE 定位同步。
- `packages/engine/test/portugal-full.test.ts` 原写死的 "EUR 95" 改为 "EUR 100"。游戏葡萄牙包（`packages/game/src/packs/pt/town.ts` 考试选项的标签与扣钱）读参数值，现为 €100。
- 登记 `2026-12-21-pt-caple-ciple.html`，旧快照列为此前版本，备注写明 11-23 为 95 €、12-21 为 100 €、页面没写调价日期。

### `Docs: 登记 2026-12-21 分拣 B 类 12 项来源快照…`（4042，`2185dbee`）

只改登记与定位，不改判断。

| SRC | 新快照 | 字节 | SHA-256（前 12 位） | 变化（所引内容都未变） |
|---|---|---:|---|---|
| SRC-043 | `2026-12-21-electronic-travel-authorisation-overview.html` | 93,251 | `2fc00b775103` | 过境一段删 'landside'，border control → passport control |
| SRC-065 | `2026-12-18-au-immi-801-partner-perm.html` | 1,388,638 | `d85dd3d6acd8` | Ministerial Direction 117 → 124（两处） |
| SRC-082 | `2026-12-01-us-n400instr.pdf` | 565,935 | `49396a232dce` | N-400 填表说明新版次 01/30/26，29 → 31 页 |
| SRC-110 | `2026-12-18-jp-egov-nyukanho-current.xml` | 1,165,962 | `e6a876aba97a` | 换成令和8年法律第98号之后的版本，只多元数据与该法附則 |
| SRC-441 | `2027-04-01-jp-egov-nyukanho-unenforced-r6-60-checked-2026-12-21.xml` | 1,185,547 | `7e05f556c222` | 同上（修订号不变） |
| SRC-217 | `2026-12-09-au-immi-citizenship-form1298i.pdf` | 170,267 | `2de24f3c7f7a` | 设计日 07/26 → 12/26，刷卡附加费 2026-10-01 起取消 |
| SRC-262 | `2026-12-21-ca-cra-newcomers.html` | 103,941 | `c7993aca7f4f` | CRA 新移民税务页整页改写 |
| SRC-314 | `2026-12-18-us-pm-v7-m-ch3.html` | 129,135 | `723997c5d2e2` | PA-2026-21：M.3(B)(2) 删 Arrabally 一句，改引 Delcarmen-Lara |
| SRC-326 | `2026-12-16-es-ley31-2022.html` | 2,900,947 | `105bbe2c23cd` | Título IV、VIII 预算延续说明改为 2027 年按 RDL 46/2026 |
| SRC-341 | `2026-12-17-es-primary-calendar.html` | 153,116 | `ca015590934a` | Eurydice §4.1 整页改写，¶1–2 含义未变 |
| SRC-365 | `2026-12-15-gr-mitos-a2-exam.html` | 75,698 | `08429aece657` | 加"法律框架变化、程序改造中"提示 |
| SRC-575 | `2026-12-21-nz-inz-australian-resident-visa.html` | 680,824 | `f931eab1c0c1` | 资格一节改写，加"签证须关联所持护照" |

定位：

- N-400 新版次。逐页用 `pdftotext -f N -l N` 与旧版对照，所引段落文字都未变，只是页码变了：
  - "Conditional Permanent Residents" 由 p8 改为 pp7–8：小节从 p7 开始，INA 329 军人与 319(b) 配偶的例外一句在 p8。`united-states-2026-11.ts` 的 `lpr` 定位改为 `N-400 Instructions pp7–8, …`，链接打开 p7。
  - "Naturalization Testing and Exceptions" 由 p8 改为 p9：`english` 定位与链接 `#page=9` 同步。
  - PD-271 的 p8 改为 p9。
  - PD-092 的 p18 改为 pp20–21：所引"递交前所需连续居住期间内"一句在 p20，913／548 天表在 p21；分拣原写 p21。
  - SOURCES 的标题版次、页数与页码同步。
- 1298i：`australia-2026-11.ts` `effectiveFrom` 的定位与 SOURCES 标题改为设计日 12/26。
- SRC-110：标题的 revision 号改为 `326CO0000000319_20261218_508AC0000000098`，注明本则自 2026-10-01 施行版未变。
- 旧快照都列为此前版本，写明 SHA-256。

### `Docs: 登记 2026-12-21 分拣 A 类 31 份刷新快照…`（4043，`c3c3da25`）

- 魁省 21 页：
  - 涉及 SRC-273 七页（requirements、invitations、applying、values、values-test、examination、knowledge-french）、SRC-275 十一页、SRC-276 受理规则页、SRC-278 两张法文页。
  - 全站页脚改版；其中 16 页的 Last update 随 12-15 的全站重发改为 2026-12-15。
  - Applying 页 PSTQ 审理进度由 3–4 月收件改为 4–5 月收件，Last update 2026-12-18。
  - 两张担保承诺页的审理进度日由 11 月 4 日改为 11 月 18 日；子女页 Last update 改为 2026-12-21。
  - 正文其余未变。
- 两张法语知识页（SRC-273j、SRC-278h）：照 brief 不改 `orderPageUpdatedEn/Fr`（2026-11-27、2026-11-25）。备注写明 12-15 版只改页脚与日期、措辞逐字未变，这两个参数仍以 11-29 版为据（PD-466）。
- 其余 A 类：
  - SRC-010 API reference：文档站模板变量故障仍在，"10 requests per second per client" 未变。
  - SRC-059：同一出版物另一附件更新，带来 Updated 日期变化与 5 个表格跳转链接；正文仍是 v12.0。
  - SRC-426：日期抬头又显示为 "01. July 2026"，导航改名，Regelbedarf 金额未变。
  - SRC-444：海报、传单各新增 20 种语言版本的链接。
  - SRC-233、SRC-234：RegRoom 临时横幅撤下。
  - SRC-264：删去 9 处 "increased December 1, 2026" 标注，金额未变。分拣写 10 处，按文字节点逐一数是 9 处。
  - SRC-407：S.I. 558/2026 的 36 行并成一行。
  - SRC-670：页首多一个 "Skip to content"；该来源原无登记备注，新加一节。
- SRC-566 专页（Last updated 2026-12-15）：文字未变，改正了两个文件链接。按表 1 下方说明，`2026-12-14-ie-tpts-faqs.pdf` 改按专页现链的 104ab4e5 地址受检，URL 列同步。分拣核对该地址与本快照逐字节相同，本任务联网核对也是 unchanged。备注写明 "Policy" 位已改链 b8182c63 的同文政策文件。
- 不刷新：SRC-247、SRC-250、SRC-269（等其自清），以及规则已消除的 33 项（见下表）。

### `Fix: 来源检查加…七条误报规则`（4044，`36b8082f`）

`packages/policy-data/scripts/check-sources.mjs` 按分拣表 2 与现有 `renderedElements` 的写法加七条：

- **U1**：uscode.house.gov 两处版本句（`div#notice-banner`、`span.lawsInEffect`）的模式延长到可选的 ", except for Public Law(s) N[, N … and N]"，共用常量 `usCodeVersion`。
- **U2**：在 `normalizedHtml` 的 uscode 预处理里，紧接 Table III 一步处理 Pagefind 标记：
  - 只有 `data-pagefind-meta` 一个属性的 span 解开，保留文字；
  - 恰好是 `data-pagefind-filter` 加 `style="display:none"` 的 span 连同其中文字去掉；
  - 用 `attributes()` 解析，不依赖属性顺序。
- **G1**：www.gov.uk 的 `a.gem-c-skip-link`，且 href 以 `#table-skip-` 开头；只略过全文恰为 "Skip past table N" 的文字。
- **R4**：www.bamf.de 的 `div#infobanner` 整段。
- **S1**：www.sepe.es 的 `nav.se-navmain` 整段；面包屑与正文照常比较。
- **N1**：www.immigration.govt.nz 的 `li.hero__visa-attributes-list-item--time` 里只由时长组成的文字（"80% within" 等标签照常比较）。
- **R6**：www.quebec.ca 以 "We are currently reviewing the (new) undertaking applications " 开头的 `p` 里的月份名、日（含序数后缀，也含单独放在 `<sup>` 里的后缀）与年份。

`packages/policy-data/test/check-sources.test.mjs` 每条一正一反，共 14 个测试：

- 正例为 markup-only，如 except 从句（单数与复数）、Pagefind 标记、跳转链接、横幅轮换、菜单变动、处理时间（5 months、8 weeks、1.5 months）、审理进度日（含 "1<sup>st</sup>"）。
- 反例要报 changed，分两类：
  - 同时改了范围内其他文字：except 后不是公法号、条文、标题、跳转链接文字、表格文字、横幅外正文、IPREM 表与面包屑、处理时间标签、非时长文字、审理进度句其余部分、其他段落；
  - 落在规则范围外：可见的筛选 span、其他链接、其他 id 或 class、其他站点。

`docs/versioning.md` §2 与 `docs/SOURCES.md` 页首的比较层说明同步：

- 登记的动态部分不只日期、时间、计数；
- 轮换横幅、主菜单可按站点和元素整段登记；
- uscode 另解开 Pagefind 标记。

### `Fix: 被 Cloudflare 一类人机验证页拦下的 403 报"人机验证页"…`（4045，`7a0e8540`）

- 原因：`fetchWithRetry` 对所有非 200 响应不读正文，直接抛 "HTTP 403 …"；`isChallengePage` 只在 `blockedResponse` 里对 200 响应调用。所以 Cloudflare 托管质询的 403（响应头 `cf-mitigated: challenge`，正文 "Just a moment..."）被报成普通 "HTTP 403"。
- 修正（最小改动）：非 200 响应抛出的错误加 `challenge` 标记，条件是响应头 `cf-mitigated: challenge`，或正文本身是验证页（`isChallengePage`）。`failureReason` 遇到这个标记返回 "人机验证页"。
  - 报错文字仍是 "HTTP …"，所以原有"4xx 不重试"的逻辑不变，验证页只请求一次。
  - 不换 UA，不做任何绕过；这些站点不标 `dynamic`，照常每周检查，拦截解除后自动恢复比较。
- 测试：用替身 `fetch`（`vi.stubGlobal`）走 `checkEntry` 全程，快照用测试目录里现成的 `fixtures/README.md`。
  - `task 248: a 403 bot challenge is reported as 人机验证页, once`：无头的 "Just a moment..." 页、带 `cf-mitigated: challenge` 的其他标题验证页，都报"人机验证页"且只请求一次。
  - `task 248: other 403 responses are still reported by status`：普通 403 页仍报 "HTTP 403"。
- `docs/versioning.md` §2 结果表"fetch failed（其余）"一行同步。

### `Docs: 任务 248 报告`（4046，`86689442`）

本报告与 PROGRESS 4046。

### 第 1 轮审核修正（统筹）

统筹审核时确认：登记、CIPLE 费用、七条误报规则、人机验证页原因、基线解释与联网核对都通过，PD-663 这个编号可以用。按意见修了三处，各一次提交。

#### `Fix: 兵役自动登记按出生日分组…`（4047，`b3e24010`）

- 依据：SSS 首页把 "Men born on or after December 18, 2000" 单列一组，只叫他们查询记录。这组人在 2026-12-18 到满 26 岁之间本应已被自动登记，所以 2001 年出生、2027 年满 26 岁后才递交的人，不该再看到"核对能否补登"的旧说明。原 brief 写成按递交时的年龄分，统筹改为按出生日分。
- `automaticRegistration()` 的条件改为：
  - 记录为"应登记未登记"、有出生日；
  - N-400 收件日在 `automaticFrom` 当天或之后；
  - 满 `endAge` 岁的日子不早于 `automaticFrom`，即 2000-12-18 及以后出生。这条界线由现有参数推出，不另设数字。
  - 不是只凭年龄就有结论的情形：收件日已满 18 岁，且未满 26 岁加品格期间（五年路径为 31 岁）。
- 这一组的判断：
  - 收件日未满 26 岁：照旧为 `UNKNOWN`。
  - 已满 26 岁：按 `selectiveNonWillful` 的答复，`cleared` 满足、`barred` 不满足、未答 `UNKNOWN`；结论与原规则相同，变的是待定细节与说明。
  - 待定细节与说明都用 PD-663。说明改为对整组成立："…到 2026-12-18 当天或之后才满 26 岁的男性本应已被登记。这些人记录为未登记时，USCIS 怎样认定尚未公布；已满 26 岁的另按未登记是否明知或故意核对。"
- 不变：2000-12-17 及以前出生的、收件日在 2026-12-18 之前的、未满 18 岁或已满 31 岁等只凭年龄就有结论的。纸质与网上收件日跨过 2026-12-18 时，按统筹决定沿用原有门槛的做法。
- PD-663 的"对引擎的影响"一栏同步。
- 测试（`packages/engine/test/united-states-full.test.ts`），原 `from 2026-12-18 the age 26 line still separates the old rule` 换成两个：
  - `the automatic registration group starts with men born on 2000-12-18`：2027-03-10 收件、未答时，出生 2000-12-17 为 `UNKNOWN`（PD-275），出生 2000-12-18 为 `UNKNOWN`（PD-663）。
  - `in that group the willfulness answer decides from age 26, under PD-663`：
    - 出生 2001-03-11（未满 26 岁），答 `barred` 仍为 `UNKNOWN`（PD-663）；
    - 出生 2001-03-10（当天满 26 岁）：未答为 `UNKNOWN`（PD-663），`cleared` 为满足，`barred` 为不满足，说明都是自动登记的说明；
    - 同一人 2032-03-10（满 31 岁）递交为满足，说明照旧。
  - 原有的 2026-12-17／12-18 一例保留。
- 基线不变：各国评估档案都不进这一组。

#### `Fix: 加拿大 CA-R09 的 CRA 定位改成页面真实标题…`（4048，`74a590f1`）

- CA-R09（逐年报税义务）的 SRC-262 定位，由 "CRA: Do you have to file a tax return?" 改为 "CRA: Canada’s tax system"。
  - 新定位是 `2026-12-21-ca-cra-newcomers.html` 的 h2；该节写明税年为 1 月 1 日至 12 月 31 日，多数人须在次年 4 月 30 日前报税。
  - 仍以 "CRA:" 开头，网页链接照旧打开这一页。
- 改了引擎 `packages/engine/src/canada-full/residence.ts` 与 SOURCES 的 SRC-262 g 项备注。参数文件里没有这条定位：`citTaxYears` 只引 SRC-074。
- 基线：加拿大来源链接一行。

#### `Fix: 来源检查把 bmas.de 页面日期里的德文、英文月名读作同一个月…`（4049，`b5ea120f`）

- SRC-426 BMAS 页的 `<time datetime="2026-07-01">` 文字在 "01. Juli 2026" 与 "01. July 2026" 之间来回变：11-29 为 July，12-13 为 Juli，12-21 为 July。
- 新规则只认 www.bmas.de 的 `<time>` 元素，把其中德文、英文两种月名读作同一个月份数（`bmasMonths`，如 Juli、July 都读作 7）。为此规则可带 `replace`，其余规则照旧把匹配部分抹去。
- 没有简单抹去月名：那样 "01. Juli 2026" 改成 "01. August 2026" 也会被当成只是标记变化。现在日、年与月份本身都照常比较，比统筹说的"只认月名"更窄。
- 一正一反两个测试：
  - 正例为 markup-only：Juli／July、März／March；
  - 反例要报 changed：月份变化、日变化、年变化、`span` 里的日期、其他站点。
- SRC-426 登记备注里"若下周又变回德文，按 versioning.md §2 登记为 dynamic"一句，改为说明这条规则；`docs/versioning.md` §2 同步。

#### `Docs: 任务 248 报告补第 1 轮审核修正`（4050，本提交）

本节、第 2 节"第 1 轮审核修正的验证"、第 3、4 节的相应更新，与 PROGRESS 4050。

### 分拣 81 项的去向

编号对应分拣文件"总表"的行号。

| 处理 | 项数 | 分拣总表编号 |
|---|---:|---|
| C 类：规则改动并登记新快照 | 2 | #1 SRC-295（另登记 SSS 首页）、#2 SRC-482 |
| B 类：登记新快照，改受影响的定位 | 12 | #3–#14 |
| A 类：登记刷新快照 | 31 | #16 SRC-059、#20 SRC-444、#21–#22 SRC-233／234、#24 SRC-264、#25 SRC-407、#26 SRC-670、#27 SRC-010 reference、#28 SRC-426、#32 SRC-566 专页、#33–#53 魁省 21 页 |
| 规则消除，不刷新 | 33 | #54–#81 uscode 28 份（U1、U2）、#15 SRC-001（G1）、#18–#19 SRC-109（R4）、#31 SEPE（S1）、#17 SRC-073（N1） |
| 等其自清 | 3 | #23 SRC-250、#29 SRC-247、#30 SRC-269 |
| 合计 | 81 | |

R6 这次没有单独消除哪一项（两张担保承诺页因页脚改版本来就要刷新）。它是预防性的：配偶页的 Last update 不随进度日变，以后进度日再变时报 markup-only。

### 基线差异（按国家和用例）

每个改代码的提交后都用锁跑了 `pnpm baselines:update`。全部差异都在 `apps/web/test/__snapshots__/source-page-links.test.ts.snap` 的"来源链接目标"基线里：

| 提交 | 国家与用例 | 差异 | 原因 |
|---|---|---|---|
| `bcb845fd` | 美国 · `baseline us / source link targets` | 多一行 `SRC-295 50 U.S.C. § 3802 note: Pub. L. 119-60, div. A, title V, § 535(a), (c) → …/t50/s3802/` | C10 的来源加了自动登记注释 |
| `e49d94a3` | 葡萄牙 · `baseline pt / source link targets` | SRC-482 一行：`price observed 2026-11-23` → `2026-12-21` | CIPLE 价格定位 |
| `2185dbee` | 澳大利亚 · `baseline au / source link targets` | SRC-217 一行：`form design date 07/26` → `12/26` | 1298i 设计日 |
| `2185dbee` | 美国 · `baseline us / source link targets` | SRC-082 两行：`p8, Conditional Permanent Residents → #page=8` 改为 `pp7–8 … → #page=7`；`p8, Naturalization Testing and Exceptions → #page=8` 改为 `p9 … → #page=9` | N-400 新版次页码 |
| `74a590f1` | 加拿大 · `baseline ca / source link targets` | SRC-262 一行：`CRA: Do you have to file a tax return?` → `CRA: Canada’s tax system` | 第 1 轮审核：CA-R09 定位改为页面真实标题 |

其余基线都没变：

- 各国评估结果基线（`… keeps the origin/main assessment output`、旧档与分享）。可读基线不记来源定位；美国档案 1990 年出生，模拟日都已超过 26 岁加品格期间，不进入自动登记的情形。
- 兼容用例、引擎 bilingual 与 golden。
- 游戏内容包基线：它只跑英国四个角色。

brief 预计游戏葡萄牙包的基线会随 CIPLE 费用变。实际没有任何基线记录葡萄牙考试费：葡萄牙游戏的测试（`packages/game/test/pt-pack.test.ts` 第 184、193 行）读参数值，改后照常通过；葡萄牙评估档案也没走到 A11 的 CIPLE 价格说明。所有提交之后又跑了一次 `pnpm baselines:update`：零差异，工作区干净。第 1 轮审核修正的三个提交后各跑一次：只有 `74a590f1` 的加拿大一行，其余零差异。

## 2. 怎么验证的

**登记核对（本地）。**

- `<scratchpad>/t248/verify46.mjs` 用分支的 `parseRegister` 解析登记表，46 份新快照各登记一次，SHA-256 与实际文件一致，URL 都对；被替换的 45 份不再受检。
- `<scratchpad>/t248/cmpbase.mjs` 把完整映射与任务前（`2fbf911e`）比较：去掉 46 条、加上 47 条（多出的一条是 SRC-566 FAQ 更新版换了受检地址），其余 1,116 条不变，总数 1,162 → 1,163。
- 每份新快照都与旧快照比过：
  - HTML 用分支的 `normalizedHtml` 取文字节点后比较；
  - XML 用 `normalizedBody` 比文字节点；
  - PDF 用 `pdfinfo` 与 `pdftotext -f N -l N` 逐页或逐词比较。临时文件放 `<scratchpad>/t248/tmp/`，用完即删。
- 结果与分拣一致，只有两处更正：
  - SRC-264 的标注是 9 处，不是 10 处；
  - N-400 的实际居住一节跨 p20–p21，分拣只写 p21。

**新测试与反证（临时改坏后复原，复原后 `cmp` 或 `git diff --stat` 确认）。**

| 测试 | 临时改坏 | 结果 |
|---|---|---|
| 兵役两例 | 去掉 `selectiveService()` 里自动登记那一行（即改动前） | 两个新测试都失败 |
| 兵役 12-17／12-18 | `date >= automaticFrom` 改为 `>` | 第一个失败 |
| 兵役 12-17／12-18 | 去掉日期条件 | 第一个与原有 C10 用例失败 |
| 兵役 26 岁上下 | `date < afterYears(birth, endAge)` 改为 `<=` | 第二个失败 |
| CIPLE "EUR 100" | `cipleFee` 改回 95 | `old filing uses old language proof…` 失败 |
| 七条规则的正例 | 换成改前的 `check-sources.mjs` | 7 个正例都失败，7 个反例都通过 |
| U1 反例 | except 从句放宽为 `, except for [^.]*` | 只有 U1 反例失败 |
| U2 反例 | 任何带 `data-pagefind-filter` 的 span 都去掉 | 只有 U2 反例失败 |
| G1 反例 | 文字模式放宽为 "Skip…" 任意文字 | 只有 G1 反例失败 |
| R4 反例 | 匹配所有 `div` | 只有 R4 反例失败 |
| S1 反例 | 匹配所有 `nav` | 只有 S1 反例失败 |
| N1 反例 | 抹去元素里全部文字 | 只有 N1 反例失败 |
| R6 反例 | 去掉段首文字条件（所有 `p`） | 只有 R6 反例失败 |
| 验证页正例 | 换成改前的脚本 | 失败 |
| 验证页正例 | 去掉响应头判断 | 失败 |
| 验证页正例 | 去掉正文判断 | 失败 |
| 验证页反例 | 所有非 200 都当验证页 | 失败 |
| 验证页正例 | 改用报错文字表示验证页（会重试一次） | 失败 |

另在本地快照对上核对规则，用 `<scratchpad>/t248/pairstatus.mjs` 分别跑改前（rv-main）与改后的 `compare`：

- SEPE 12-13 → 12-15（只差菜单）：changed → markup-only。
- 魁省配偶担保承诺页 12-01 → 12-15（只差进度日）：changed → markup-only。
- BAMF 定居页 12-01 → 12-13（只差横幅）：changed → markup-only。
- 规则范围外的真实差异照常报 changed：
  - SEPE 11-23 → 12-15：正文两处错字更正；
  - 魁省 11-23 → 12-15：页脚一行删去；
  - 子女承诺页：Last update 变化。

**全量门禁。** `sh <repo>/.git/fable-coordinator/gate-locked.sh sh -c 'VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && VITEST_MAX_WORKERS=4 pnpm test && pnpm --filter web build'`，在 `7a0e8540`（全部代码提交之后）上退出码 0：

- lint、typecheck 通过；
- 测试全部通过：error-report 3、policy-data 105（+16）、engine 8,271（跳过 1，+2）、game 1,647、web 5,364、scripts 34；
- web build 生成 96 页。

**基线。** 见第 1 节"基线差异"。最后一次 `pnpm baselines:update` 零差异。

**联网核对。** 首轮 2026-12-21 22:19Z 完成，用 `<scratchpad>/t248/verify-online.mjs`。

- 方法：导入分支的 `parseRegister` 与 `checkEntry`，同站串行、间隔 2 秒，不同站并行，页面只在内存里比较。
- 范围共 84 个快照：
  - 46 份新快照，加 SRC-566 的另三份 PDF；
  - 规则涉及的 uscode 28 份、SRC-001、SRC-109 ×2、SEPE、SRC-073；
  - 爱尔兰移民局两页（SRC-095、SRC-384，只看原因）。
- 结果：

| 结果 | 个数 | 说明 |
|---|---:|---|
| unchanged | 38 | 包括 SRC-566 FAQ 更新版在新地址 104ab4e5 下逐字节相同，以及原 FAQ、政策原件 |
| markup-only | 44 | uscode 28 份（U1、U2）、SRC-001（G1）、SRC-109 ×2（R4）、SEPE（S1）、SRC-073（N1），以及 11 份新快照（GOV.UK、Home Affairs、INZ、USCIS、BOE 等页面每次请求的标记差异） |
| 人机验证页 | 2 | SRC-095、SRC-384：报"人机验证页"，不是 "HTTP 403"；各只请求一次，没有重试，也没有绕过 |

- 首轮另有 SRC-273 requirements 与 SRC-575 两份报 `EADDRNOTAVAIL`（本机网络中断）。22:44Z 各重查一次：前者 unchanged，后者 markup-only，已计入上表。

**规则前后对比。** 22:45Z 用 `<scratchpad>/t248/rules-ab.mjs`：同一份现网字节，分别用任务前（`2fbf911e`）与分支的 `compare` 比较。33 页全部 changed → markup-only：uscode 28 份、SRC-001、SRC-109 ×2、SEPE、SRC-073。

**其他。**

- `npx prettier --check` 检查改动的代码与测试文件，通过；
- `eslint` 检查 policy-data 的脚本与测试，通过；
- `git diff --check` 通过；
- 每个提交都过了 pre-commit 与 commit-msg hook；hook 副本与仓库的 `scripts/check-sensitive.mjs`、放行清单一致。

**第 1 轮审核修正的验证。**

- 兵役分组（`packages/engine/test/united-states-full.test.ts`，美国完整版 1,137 个测试全部通过）。反证，改坏后都已复原：

  | 临时改坏 | 结果 |
  |---|---|
  | 换回第 1 轮前的 `naturalization.ts` | 两个新测试都失败 |
  | 出生日界线 `>=` 改为 `>` | 2000-12-18 一例失败 |
  | 去掉出生日分组 | 2000-12-17 一例失败 |
  | 这一组已满 26 岁时不看答复 | `cleared`、`barred` 一例失败 |
  | 去掉"未满 26 岁加品格期间"的上限 | 满 31 岁一例失败 |

- CA-R09：加拿大联邦完整版与 rules 测试 85 个通过；`source-page-links` 只有加拿大来源链接一行基线差异，已更新。
- bmas.de 月名规则（policy-data 107 个测试全部通过）：
  - 改前的脚本上正例失败；
  - 把"读作月份数"改成抹去月名时反例失败；
  - 把元素从 `<time>` 换成 `<p>` 时正例失败。
- 本地快照对：
  - 11-23 → 11-29（只差月名）：改前 changed，改后 markup-only；
  - 12-01 → 12-13、12-13 → 12-21：另有导航文字变化，照常 changed。
- 现网 SRC-426 页 22:58Z 与 12-21 快照逐字节相同（unchanged）。
- 全量门禁，用锁跑在 `b5ea120f`（三个修正提交之后）上：
  - 退出码 0，lint、typecheck 通过；
  - 测试：error-report 3、policy-data 107（+2）、engine 8,272（跳过 1；兵役测试两个换一个，净 +1）、game 1,647、web 5,364、scripts 34；
  - web build 96 页，`apps/web/out` 留着这次构建。
- `pnpm baselines:update`：见第 1 节"基线差异"，最后一次零差异。

## 3. 没做或没验证的

- 统筹的步骤没做：没推送、没开 PR、没跑 e2e。
- 没在浏览器里看页面：
  - 美国结果页 C10 的新解释与 PD-663；
  - 葡萄牙游戏考试选项的 €100；
  - 澳大利亚、美国、加拿大来源链接的新定位。
- 联网核对范围：
  - 被人机验证页拦下的站点只抽查了爱尔兰移民局两页；govt.nz、laws-lois、bverwg 没重新抓。
  - G1 也作用于其他含表格的 GOV.UK HTML 快照，只核对了 SRC-001 与 SRC-059。
- 没下载文件，没改 `policy-sources/`。
- 按 brief 不处理：
  - SRC-247 横幅、SRC-269 临时说明、SRC-250 假期横幅，等其自清；
  - 魁省两页的 `orderPageUpdatedEn/Fr` 不改。
- PD 号 brief 没有分配，取 PD-663，第 1 轮审核时统筹确认可用。
- 第 1 轮审核修正后，`apps/web/out` 留着门禁里的最新构建，供统筹在浏览器里看。

## 4. 发现与建议（范围外，不实现）

1. **PD-663 的边界。**
   - 前半（2000-12-18 及以后出生、已满 26 岁才递交的人）已在第 1 轮审核修正按出生日分组处理。
   - 后半（纸质与网上收件日跨过 2026-12-18）按统筹决定沿用原有门槛，不改。
   - USCIS 更新 12 USCIS-PM D.7 后应一并复核。
2. **SRC-295 的后续。** OLRC 执行 § 3802 改写后，`2026-11-29-us-usc-50usc3802.html` 会报真正的正文变化（新标题 "Automatic Registration"）。USCIS-PM 12 D.7 也可能更新。两者都要再核 C10 与 PD-663。
3. **SRC-262 的旧定位。** 已在第 1 轮审核修正改为 "CRA: Canada’s tax system"。
4. **SRC-426 BMAS 的月名。** 已在第 1 轮审核修正加窄规则。
5. **人机验证页站点。** 本周报成"人机验证页"后，这些来源仍然没人监看：爱尔兰移民局 48 份，govt.nz、laws-lois、bverwg 各若干。处理选项见分拣专节（人工核对、改看其他官方渠道等），由用户决定。
6. **分拣发现与建议第 3、4、5、10 条仍未处理。**
   - PA-2026-21（Delcarmen-Lara）：持 advance parole 出境与非法居留禁令的关系，界面没有提示；
   - 令和8年法律第98号对第19条の24 的修改在 2028-06-17 未施行版，未登记；
   - Ley 31/2022 快照很大，每年都会因预算延续说明报变，可考虑改登记 DA 90 区块；
   - N-400 新版次要求的资料增多，未建模。
7. **SRC-010 reference 的新快照里有模板故障。** 新快照含未渲染的模板变量 `<%= data.api_names.content %>`。GOV.UK 修好后会再报正文变化，届时刷新即可。
