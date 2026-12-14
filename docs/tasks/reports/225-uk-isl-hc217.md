# 任务 225 报告：Skilled Worker 清单版本——HC 217 期间（CoS 2024-10-08 至 2025-07-21）与来源登记

分支 `fable/225-uk-isl-hc217`（从 main `477fb976` 建）。统筹已归档 HC 217 PDF、HC 997 accessible HTML 与清单页 Content API 变更记录，本任务据此登记来源，并把 HC 217 期间签发 CoS 的许可从"版本未收录、待确认"改为按 HC 590 插入的清单判断。PROGRESS 第 3770–3774 条。没有新增 PD；`docs/pending-details.md` 没有专为"HC 217 版本未收录"登记的条目（任务 221 当时未挂 PD），未改动。

## 行为变化一览

| 情形 | 此前 | 现在 | 依据 |
|---|---|---|---|
| CoS 在 2024-10-08 至 2025-07-21 签发，SOC 在 HC 590 清单上且条目为全英国 all jobs（如 2112） | 待确认（UNKNOWN，说明"HC 217 版本本工具未收录"） | 按 ISL 计：£30,000（rows C/D）为 row D `PASS`，£36,000（rows A/B）为 row B `PASS` | SRC-816 APP ISL1–ISL2, p57；SRC-060 APP ISL1 |
| 同上，SOC 不在 HC 590 清单上（1232 只在 SRC-019 上；2136 都不在） | 待确认 | 不按 ISL 计：£30,000 为 row C `FAIL` | 同上 |
| 同上，条目带条件（6135、6136 的 CQC 条件，或只列 Scotland） | 待确认（HC 217 说明） | 仍待确认，说明改为通用的"ISL 资格待确认"，与 HC 590 期间、SRC-019 期间相同 | 同上 |
| 未填 CoS、起始日在 2024-10-08 至 2025-07-21 | 待确认（HC 590 版本与 HC 217 版本，"后者未收录"） | 两版职业相同，按 HC 590 清单判断 | 同上 |
| 未填 CoS、起始日在 2025-07-22 起 | 待确认（HC 217 版本与 SRC-019，"前者未收录"） | 两版结论相同即按该结论；不同才待确认，说明写"两版对 SOC X 的结论不同" | 同上；SRC-817 APP ISL1 |
| 未填 CoS、起始日在 2024-04-04 至 2024-10-07；CoS 早于 2024-04-04；CoS 在 2025-07-22 起 | — | 不变（旧 Shortage Occupation List 仍未收录；2025-07-22 起按 SRC-019） | SRC-060 Implementation、APP SOL1；SRC-817 Implementation |
| 按 HC 791 获批的许可（SW 11.1(a)），上一段许可的 CoS 在 HC 217 期间 | 待确认 | 按 HC 590 清单判断上一段许可（1232 为 row C `FAIL`，2112 为 row B `PASS`，说明写明 HC 217 版本只改两条名称） | SRC-814 APP SW9；SRC-816；SRC-060 |
| 同上，上一段许可在删除清单之后获批且未填 CoS | 附"HC 217 版本未收录"说明与 PD-656 | 只附 PD-656，不再附清单版本说明 | SRC-814 APP SW9（PD-656） |
| 签证历史的清单链接，CoS 在 2024-10-08 至 2025-07-21 | 指向 SRC-019 | 指向 SRC-060 `#insertion-of-appendix-immigration-salary-list`，文案补"HC 217 自 2024-10-08 起只改了两条职业名称" | SRC-816、SRC-060 |

上表为首轮实现。Gemini review225-1 之后：未填 CoS、起始日在 2024-10-08 至 2025-07-21 的许可（含 SW 11.1(a) 的上一段许可）改回待确认，与旧 Shortage Occupation List 比较；只因 SRC-019 移除日待定时改用通用说明；清单链接的 HC 217 附注只在 CoS 为 2024-10-08 起时显示。见文末「审核修正（Gemini review225-1）」一节。

## 1. 做了什么（按 commit 列）

### `dcb311ee` Docs：登记 HC 217、HC 997 与清单页 Content API 变更记录（PROGRESS 3770）

- `docs/SOURCES.md` 新登记三条（主线最大编号 SRC-815，取 816–818），各附"登记备注"：
  - SRC-816 HC 217 PDF（78 页，711,521 字节）。Implementation 在 p4–p6：p5 的 "The following paragraphs shall take effect on 8 October 2024:" 一组含 `APP ISL1 to APP ISL2`，没有过渡条款；同页按 CoS 签发日保留旧规则的一组只列 APP SW3、SO3、SO6、GBM1、TWSW1。p57 "Changes to Appendix Immigration Salary List"：APP ISL1 把 2112 "Biological scientists and biochemists" 改为 "Biological scientists"，APP ISL2 把 5235 "Boat and shop builders" 改为 "Boat and ship builders"，都仍为 all jobs，国家列不变。页码按 PDF 物理页序（p3 起页脚印 "Page N of 75"，印刷页码 = PDF 页序 − 2）。
  - SRC-817 HC 997 accessible HTML。`#implementation`：其余改动 2025-07-22 生效，此前签发 CoS 的申请按 2025-07-21 的 Rules 审理。`#changes-to-appendix-immigration-salary-list` APP ISL1：整体替换清单，较此前新增 1232、6131，加 Removal date 列。
  - SRC-818 清单页 Content API JSON。`details.change_history` 四条：2024-04-04、2024-10-08（HC 217）、2025-07-22（HC 997）、2025-11-11（HC 1333）。
- SRC-019 的"版本沿革"与 SRC-060 APP ISL1 的备注改写 HC 217 版本的结论（只改两行名称，按 SRC-060 APP ISL1 判断；HC 997 替换的清单与 SRC-019 快照只差 6131 行 HC 1333 改的措辞）。
- 网页 `ukSourceUrls` 补三条地址（政策页测试要求登记表与地址表一一对应）。

### `8a5d9662` Feat：HC 217 期间签发 CoS 的许可按 HC 590 清单判断清单资格（PROGRESS 3771）

- `packages/engine/src/rules/current-law/skilled-worker.ts`：
  - `listedUnder`：HC217 版本也用 `immigrationSalaryListHc590`（SRC-060 APP ISL1）判断，只有旧 Shortage Occupation List（SOL）仍返回未定。
  - 版本边界 `versionOn` 与未填 CoS 时按"起始日所在版本与前一版本"比较的 `listVersions` 都不变。起始日在 HC 217 期间时两版都是 HC 590 的清单，结论必然相同；起始日在 2025-07-22 起时比较 HC 217 版本与 SRC-019。
  - `unheldList` 改为 `openList`：待确认的原因只剩两种——其中一版是未收录的 SOL，或未填 CoS 时两版结论不同。`unheldListNote` 改为 `openListNote`，删去"HC 217 版本未收录"两句；两版说明末句按原因写"前者本工具未收录"或"两版对 SOC X 的结论不同"（中英文）。
  - 最近一次许可按 ISL 计时的说明：HC 590 一句改写为"这份清单适用于 2024-04-04 起、2025-07-22 前签发的 CoS，其间 HC 217 自 2024-10-08 起只改了 2112、5235 两条的职业名称（SRC-816 APP ISL1–ISL2）"；未填 CoS、两版（HC 217 版本与 SRC-019）都列有时，新说明写明两版都有全英国 all jobs 条目。
  - `listName('HC217')` 改为"2024-10-08 起 HC 217 修改后的版本（只改了 2112、5235 两条的职业名称，职业与 HC 590 插入的清单相同；SRC-816 APP ISL1–ISL2、SRC-060 APP ISL1）"，去掉"SRC-019 版本记录"。
  - `hc791ListBasis`（SW 11.1(a) 的上一段许可）未填 CoS、两版都列有其岗位时，写"未填 CoS 签发日，但按其起始日可能适用的两版都列有其岗位"，不再写"按其 CoS 签发日"。
  - 上一段许可本身在删除清单之后获批（或无法排除）时，`hc791SalaryList` 不看清单版本（PD-656），说明里也不再附该许可的清单版本说明。此前会附"HC 217 版本未收录"一句；HC 217 改为已收录后会变成误导性的"两版结论不同"，所以一并去掉。
- 参数 `skilledWorkerIslHc217From` 的注释与 `immigrationSalaryListHc590` 的文件注释同步（适用期至 2025-07-21，名称按 SRC-060）。
- 复现（模拟日 2026-06-01，首段 2021 年起、保留 SW 4.2(b)(ii)，rows C/D；改动前后）：

  | 输入 | 改动前 | 改动后 |
  |---|---|---|
  | 2112，CoS 2024-10-08、2024-11-15、2025-07-21，£30,000 | `UNKNOWN`（HC 217 未收录） | row D `PASS` |
  | 1232、2136，同上 | `UNKNOWN` | row C `FAIL` |
  | 6135，CoS 2024-11-15，£28,000 | `UNKNOWN`（HC 217 说明） | `UNKNOWN`（通用说明，与 CoS 2024-06-01 相同） |
  | 2112、2136，CoS 2024-11-15，£36,000，首段 2024-06-01 起（rows A/B） | `UNKNOWN` | 2112 row B `PASS`，2136 row A `FAIL` |
  | 2112、1232，未填 CoS，起始 2024-11-15 | `UNKNOWN` | 2112 row D `PASS`，1232 row C `FAIL` |
  | 2112，未填 CoS，起始 2025-08-01 | `UNKNOWN` | row D `PASS`（两版都列有） |
  | 1232，未填 CoS，起始 2025-08-01 | `UNKNOWN`（"前者未收录"） | `UNKNOWN`（"两版对 SOC 1232 的结论不同"） |
  | 2112，CoS 2024-04-03；1232、2136，CoS 2025-07-22 | `UNKNOWN`（旧清单）；row D `PASS`、row C `FAIL` | 不变 |

- 测试：
  - 新增 `packages/engine/test/uk-isl-hc217-225.test.ts`（中英文各一遍，12 个测试）：HC 217 期间带 CoS（rows C/D、rows A/B、带条件条目）、未填 CoS（起始日在 HC 590 期间、HC 217 期间、2025-07-22 起）、2024-04-03 与 2025-07-22 两侧、SW 11.1(a) 上一段许可在 HC 217 期间（含未填 CoS）、未填 CoS 的上一段许可在 2025-07-22 起与删除清单之后。
  - 改写 `uk-hc791-215.test.ts` 两组原先断言 HC 217 待确认的测试：review221-2 问题 3a（上一段 CoS 2024-11-15 的 1232 由 `UNKNOWN` 改为 row C `FAIL`）、任务 221 发现 1–2（CoS 2024-11-15 的 1232、2136 改为 row C `FAIL`，补 2112 row D `PASS`）。
- 快照与基线（状态都不变，按用例核对）：见第 2 节"快照差异"。

### `4dba4ddf` Fix：清单版本参数改引 SRC-816–818，去掉 SRC-019 Page history（PROGRESS 3772）

- `skilledWorkerIslHc217From`（2024-10-08）：SRC-816 `Implementation, p5`、`APP ISL1–ISL2, p57`，SRC-818 `change_history, 2024-10-08 (HC 217)`，保留 SRC-060 `APP ISL1`。
- `skilledWorkerIslVersionFrom`（2025-07-22）：SRC-817 `Implementation`、`APP ISL1`，SRC-818 `change_history, 2025-07-22 (HC 997), 2025-11-11 (HC 1333)`，保留 SRC-716、SRC-060 `APP ISL1`。
- 两个参数都没有删：`versionOn` 仍用 2024-10-08 区分 HC 590 与 HC 217 两版（未填 CoS 时的"前一版本"取决于它），网页链接文案也用它的日期；2025-07-22 是 SRC-019 的起点。窗口只在"按哪份清单判断"上合并，版本边界没有合并。
- 快照：来源链接页 UK 目标 326→330（删 2 条 SRC-019 "Page history"，增 SRC-816×2〔PDF 链接 `#page=5`、`#page=57`〕、SRC-817×2、SRC-818×2）。

### `e267b193` Feat：签证历史清单链接 2024-04-04 至 2025-07-21 都指向 HC 590 清单（PROGRESS 3773）

- `apps/web/app/uk/simulate/steps/episodes.tsx`：链接上界由 `skilledWorkerIslHc217From` 改为 `skilledWorkerIslVersionFrom`。
- `apps/web/i18n/zh-CN.ts`、`en.ts`：`episodes.immigrationSalaryListHc590Link` 补"HC 217 自 2024-10-08 起只改了两条职业名称"／"from 2024-10-08 HC 217 only renamed two occupations"，日期取参数。
- 网页回归 `uk-hc791-215.test.tsx` review221-4 建议一组：2024-04-04、2024-06-01、2024-10-08、2025-07-21 指向 SRC-060 并显示新文案；未填、2024-03-01、2024-04-03、2025-07-22、2025-08-01 指向 SRC-019。

### 本提交 Docs：任务 225 报告与 contracts（PROGRESS 3774）

- `docs/contracts.md` §22 补"任务 225"一节；本报告。

## 2. 怎么验证的

### 来源核对

- 三份快照（`policy-sources/`，只读）的大小与 sha256 与 brief 一致：`shasum -a 256`、`ls -l`；HC 217 `pdfinfo` 78 页。
- HC 217：`pdftotext -layout -f 4 -l 6` 与 `-f 56 -l 58` 逐页核对 Implementation 各组与 p57 的 APP ISL1–ISL2；全文 `grep` 确认 HC 217 对 Appendix Immigration Salary List 只有这两条改动（另一处出现在 APP SW6 改写的 SW 24.3 row D 原文中，与清单内容无关）。
- HC 997：按锚点 `#implementation`、`#changes-to-appendix-immigration-salary-list` 抽取正文。用临时脚本（`<scratchpad>`，未提交）逐行比较 HC 997 APP ISL1 的 25 行与 SRC-019 快照的 25 行：只有 6131 行的 Note 不同（HC 1333 改的措辞）。逐个 SOC 比较 SRC-060 APP ISL1（23 行）与 HC 997：只多 1232、6131 两行，2112 名称不同（HC 217 改名），其余代码、all jobs 与国家列相同。
- HC 1333（SRC-716）`#implementation`：APP ISL1 在 2025-11-11 生效、没有过渡条款的一组。
- Content API JSON：`details.change_history` 四条，`first_published_at`、`public_updated_at` 与登记一致。
- 登记表：用 `packages/policy-data/scripts/check-sources.mjs` 的 `parseRegister` 解析新行，三条快照各自对应到登记的地址，本地 sha256 与登记一致。

### 测试

- 每个代码提交后：引擎全量、`pnpm baselines:update`、相关网页测试（任务 191、HC 791、来源链接、政策页、问卷），引擎提交后另跑网页全量（99 个文件、5,317 个测试通过）与游戏全量（1,633 个通过）。
- 反证：把 `skilled-worker.ts` 换回 main（`477fb976`）的版本，新测试文件 12 个测试中 10 个失败，只有两侧边界一组（中英文 2 个，断言不变的行为）照常通过；把 `episodes.tsx` 换回改动前的版本，网页链接一组中英文都失败。复原后都通过。
- 随机测试 `random.test.ts` 的种子 1455490873 单独运行约 9 秒，改动前后相同；按包脚本的 60 秒时限运行即通过（第一次用默认 5 秒时限跑出超时，与本任务无关）。

### 快照差异（按国家和用例；状态与结论都不变）

只有英国有差异，其他国家的基线在三次 `pnpm baselines:update` 中都没有变化。

- 引擎 golden（`golden-cases.json`）：无差异（各用例结论、状态与 PD 不变）。
- 审核包 `docs/review/adviser-packet.md`（现行规则栏）：
  - G-SW-B1-DAY-BEFORE-B2、G-SW-B1-ON-B2-DATE、G-SW-HC791-50271：新增 PD-655 三种读法的假设。
  - G-SW-HC791-DAY-BEFORE、G-SW-HC791-ON-DAY、G-SW-HC791-50270：同上，另 CL-SW-SALARY、CL-SW-GOING-RATE 说明改为"各读法结论相同"（按清单岗位 row D、否则 row C，都 `PASS`）。
  - G-SW-HC791-NURSE：新增 PD-655 假设两条（两条规则各一，措辞不同）。
  - 原因：这些用例最近一次许可未填 CoS、起始日在 HC 217 期间，第一种读法（按 CoS）由"未收录、待定"变为确定（2136、2231 不在清单上），而第三种读法（上一段许可在 2024-04-04 前、旧清单未收录）仍待定，按 PD-655 的既有设计分别评估；两种结论相同，状态不变。
  - G-SW-HC791-CARE-TRANSITIONAL、G-SW-HC791-CARE-AFTER-CUTOFF、ES-OFFICIAL-P45-INDIVIDUAL-A（6135）：HC 217 的说明改为通用的"ISL 资格待确认"（6135 条目带 CQC 条件，两版都待定）。
- 引擎中文基线（`bilingual.test.ts.snap`）：ES-OFFICIAL-P45-INDIVIDUAL-A 同上两处。
- 游戏 skilled-worker 包（`content-pack-baseline.test.ts.snap`）：只有季度结果哈希变化；结局、事件序列与存档哈希不变。逐季对比（临时测试导出改动前后各季结果，已删除）：2031-07-15 至 2034-01-15 共 11 个季度，CL-SW-SALARY、CL-SW-GOING-RATE 说明不再列 row D（2031-04-15 起的 2136 许可未填 CoS、两版都不列 2136），状态都是 `PASS`。
- 网页任务 191 旧草稿固定指纹（`uk-task191-main-inputs.json`，不在 `baselines:update` 范围内）：later-grant-with-old-cos、later-grant-with-new-cos、ordinary-no-cos-renewals 中英文指纹更新；逐条对比只有 CL-SW-SALARY、CL-SW-GOING-RATE 说明不再列 row D，状态 `MET` 不变。前两例更新后的指纹与 every-grant-has-post-closure-cos 相同。
- 网页来源链接页：UK 目标 326→330（见 `4dba4ddf`）。其余网页基线（各国兼容、希腊、美国）无差异。

### 门禁

在 `e267b193` 加本提交的文档上，先跑 `pnpm baselines:update`（无差异），再跑 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && VITEST_MAX_WORKERS=4 pnpm test && pnpm --filter web build`：

- 退出码 0（包装脚本另记的 `GATE EXIT 0`）；
- lint、typecheck 全部通过；
- 测试全部通过：error-report 3、policy-data 78、engine 8,150（跳过 1）、game 1,633、web 5,317，`node --test scripts/` 34；
- web build 通过（96 个静态页）。

## 3. 没做或没验证的

- brief 举的例子"6135 年薪落在 row B/D 区间"没有变成确定结论：6135（及 6136）在 HC 590 清单和 SRC-019 上的条目都带 CQC 条件（不是 all jobs），本工具对带条件的条目一律待确认，HC 590 期间与 SRC-019 期间同样如此。回归里用全英国 all jobs 的 2112（恰是 HC 217 改名的一行）验证确定结论，6135 验证"与 HC 590 期间相同"。
- HC 334、HC 733、HC 836 未改清单一事没有独立核对，依据统筹的逐份核对与 SRC-818 的变更记录（2024-10-08 与 2025-07-22 之间没有其他条目）。HC 334 在其后各份 Statement 开篇的列举中误印为 “HC 344”，以 GOV.UK 出版页的 HC 334 为准（见 SRC-818 备注）。
- 浏览器视觉验收与 e2e 未做，留给统筹。涉及：签证历史的清单链接文案（变长）与 HC 217 期间 CoS 的薪资结果说明。
- 新出处的 HTML 锚点没有写进 `SourceRef`（与 SRC-060、SRC-716 的现有写法一致）；SRC-818 的链接打开的是 Content API 的 JSON。

## 4. 发现与建议（范围外，未实现）

1. 6131 的附加条件（brief 第 5 项）：HC 997 原文为 "registered nurse roles"，HC 1333 自 2025-11-11 起改为 "registered nurse or other registered healthcare professional roles"（SRC-716 APP ISL1，无过渡条款）。引擎不用这段文字：`wholeUk` 只认 further criteria 恰为 "all jobs" 的条目，6131 的条目带 Note，在 SRC-019 上一律待确认，措辞不影响结论；数据里只存 SRC-019 的措辞，没有在说明里显示。所以没有区分 2025-07-22 至 2025-11-10 签发的 CoS。若以后要按条件判断 6131，须同时区分这两段措辞。
2. 带条件的条目（6135、6136 的 CQC 条件，1212、2111、5235 只列 Scotland 等）待确认时，说明是通用的"……（SW 24.3 rows B/D，SRC-019）"。CoS 在 2025-07-22 前时当时适用的是 SRC-060 APP ISL1 的清单，出处可改为按版本写（HC 590 期间自任务 221 起已如此，本任务后 HC 217 期间同样）。
3. PD-655 的三种读法对 Table 3 职业也会列出（首轮的审核包 G-SW-HC791-NURSE，SOC 2231；review225-1 后该例未填 CoS，又回到待定，不再列出）：Table 3 职业 SW 24.3 只按 row D，清单资格不影响结论。这是既有行为（CoS 在 HC 590 期间签发的 Table 3 职业同样会列，已用临时测试确认），本任务只是让 CoS 在 HC 217 期间的用例也走到这里。可考虑 Table 3 职业不挂 PD-655 的读法说明。
4. HC 217 APP ISL1–ISL2 于 2024-10-08 生效、没有按 CoS 签发日的过渡条款，严格说按决定日适用；引擎按 CoS 签发日在 2024-10-08 分版本。两版职业相同，对结论没有影响，记在 SRC-816 的登记备注里。
5. SRC-060（HC 590 accessible HTML）的 5235 行已作 "Boat and ship builders"，而 HC 217 APP ISL2 是把 "Boat and shop" 改为 "ship"，说明当时生效的规则文本作 "shop"（可能是 HC 590 PDF 版或合并本的笔误）。只影响名称，已记在 SRC-060 备注里。

## 审核修正（Gemini review225-1）

审核：agy 的 Gemini 4 Neon 只读复审本 PR（#97，HEAD `d8cbd1c5`），结论"需要修改"：1 项问题、1 项风险、2 项建议。统筹核对后，问题不采纳（证据见下表），风险与两项建议修正。统筹另在浏览器中核对了首轮的清单链接（CoS 2025-01-05 的 HC 590 链接与 HC 217 附注，换行正常）与结果页（2112 的 SW 11.1 按 SRC-816 判断）。PROGRESS 第 3775–3779 条。没有新增 PD。

### 逐条处理表

| 条目 | 复现 | 处理 | 提交 | 回归（中英文） |
| --- | --- | --- | --- | --- |
| 问题：SRC-818 备注与报告里的 HC 334 应为 HC 344 | 不成立 | 不采纳。GOV.UK 出版页标题为 "Statement of changes to the Immigration Rules: HC 334, 26 November 2024"（统筹核对，按 HC 344 拼的出版页地址返回 404），本地 SRC-791 变更记录 2024-12-18 一条也作 "HC 334"。审核引用的是其后 Statement 开篇列举此前 Statement 的段落，SRC-817、SRC-716 中作 "26 November 2024 (HC 344)"，是误印（统筹核对 HC 733、HC 836 同样）。SRC-818 备注与本报告第 3 段补注 | `922537f0` | — |
| 风险：未填 CoS、起始日在 2024-10-08 起时，不再考虑 2024-04-04 前签发的 CoS | 成立：2136、起始 2024-10-08、未填 CoS、£30,000 为 row C `FAIL` | 修正：与前一份不同的清单比较（`EARLIER_LIST`） | `111d59b9` | 引擎 `uk-isl-hc217-225` 的 "a blank CoS"、SW 11.1(a) 两组 |
| 建议 1：起始 2026-12-31、未填 CoS 时说"两版对 SOC 2112 的结论不同" | 成立 | 修正：`removalUnknown` 时用通用说明 | `aa036fe3` | 引擎 "a blank CoS on a removal date" |
| 建议 2：CoS 2024-04-04 至 2024-10-07 也显示 HC 217 附注 | 成立 | 采纳：只在 2024-10-08 起显示 | `b5abd405` | 网页 review221-4 建议一组 |

### 做了什么（按提交）

- `922537f0` 问题（不采纳）：SRC-818 登记备注补一条，说明 HC 334 的编号以 GOV.UK 出版页为准，其后 Statement 开篇的列举误印为 HC 344，不要据此改动；本报告第 3 段同一行补注。
- `111d59b9` 风险：
  - `listVersions` 的"前一版本"改为前一份不同的清单（`EARLIER_LIST`：HC590、HC217 之前都是 SOL，SRC019 之前是 HC217），取代按版本数组下标取前一项。HC 217 版本就是 HC 590 的清单，两者之间比较没有意义。起始日在 2024-04-04 至 2025-07-21 的未填 CoS 许可都与旧 Shortage Occupation List 比较；旧清单未收录，清单能改变结论时待确认，与任务 225 之前相同。起始日在 2025-07-22 起与带 CoS 的许可不受影响。
  - 审核复现由 row C `FAIL` 改为 `UNKNOWN`，说明为"仅凭许可起始日 2024-10-08 不能确定适用的是 2024-04-04 前的 Appendix Shortage Occupation List（SRC-060 APP SOL1）还是 2024-10-08 起 HC 217 修改后的版本（……），前者本工具未收录"。同条件 £36,000（rows C、D 都通过）仍为 `PASS`，不附说明。
  - SW 11.1(a) 的上一段许可同此：上一段未填 CoS、起始 2024-12-01 的 2112 由 row B `PASS` 改为 `UNKNOWN`，说明指向上一段许可。首轮"两版都列有其岗位"的说明改以起始 2025-09-01（HC 217 版本与 SRC-019）验证。
  - 参数 `skilledWorkerIslHc217From` 的注释同步：2024-10-08 只用于区分两版的名称（说明文字与网页链接附注），仍在使用。
- `aa036fe3` 建议 1：`openList` 在 `removalUnknown`（未填 CoS、起始日在该 SOC 的移除日当日或之后）时不返回版本，说明退回通用的"最近一次许可的 ISL 资格待确认。请核对 CoS 签发日……"。删除清单前只有起始日恰为 2026-12-31 时会走到这里，状态不变。起始日在移除日、SOC 又不在 HC 590 清单上（如 1232）时同样用通用说明：两版此时也不同，但补填 CoS 签发日即可同时确定版本与移除日。
- `b5abd405` 建议 2：`episodes.immigrationSalaryListHc590Link` 恢复为 main 的文案，用于 CoS 2024-04-04 至 2024-10-07；新增 `episodes.immigrationSalaryListHc217Link`（首轮的附注文案），用于 2024-10-08 至 2025-07-21；链接目标不变（中英文）。
- 本提交：本节、`docs/contracts.md` §22 补"审核修正（Gemini review225-1）"、PROGRESS 第 3779 条。

### 怎么验证的

- 复现：风险与建议 1 按审核给出的输入用引擎复现，结果与审核描述一致；建议 2 在网页回归中复现（CoS 2024-06-01 的链接带附注）。
- 反证：风险的两组、建议 1 的一组在换回各自修正前的 `skilled-worker.ts` 时失败；建议 2 的一组在换回修正前的 `episodes.tsx` 时失败；复原后都通过。
- 每个代码提交后：引擎全量（最后一次 8,152 个通过，跳过 1）、`pnpm baselines:update`，以及相关网页测试（任务 191、HC 791、问卷、标点、语言）。
- 快照差异（本轮，相对 PR 的 `d8cbd1c5`；状态都不变）：
  - 审核包：G-SW-B1-DAY-BEFORE-B2、G-SW-B1-ON-B2-DATE、G-SW-HC791-DAY-BEFORE、ON-DAY、50271、50270、NURSE 七例恢复与 main 相同（不再附 PD-655 读法说明，DAY-BEFORE、ON-DAY、50270 的薪资说明恢复原文）。这些用例的最近一次许可未填 CoS、起始日在 HC 217 期间，第一种读法又回到待定。相对 main，审核包只剩 CARE-TRANSITIONAL、CARE-AFTER-CUTOFF、ES-OFFICIAL-P45-INDIVIDUAL-A 三处通用说明；`golden-cases.json` 仍无差异。
  - 任务 191 旧草稿：ordinary-no-cos-renewals 中英文指纹恢复为 main 的值（上一段许可起始 2025-01-01、未填 CoS，又回到待定，说明恢复列 row D）。相对 main 只剩 later-grant-with-old-cos、later-grant-with-new-cos 两例。
  - 引擎中文基线、游戏 skilled-worker 包、来源链接页与其他网页基线：本轮无变化（与首轮相同）。
- 门禁：在 `b5abd405` 上先跑 `pnpm baselines:update`（无差异），再跑 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && VITEST_MAX_WORKERS=4 pnpm test && pnpm --filter web build`：

- 退出码 0（包装脚本另记的 `GATE EXIT 0`）；
- lint、typecheck 全部通过；
- 测试全部通过：error-report 3、policy-data 78、engine 8,152（跳过 1）、game 1,633、web 5,317，`node --test scripts/` 34；
- web build 通过（96 个静态页）。

### 没做或没验证的

- 浏览器视觉验收与 e2e 未做，留给统筹：CoS 2024-04-04 至 2024-10-07 的链接文案改回原文。
- 建议 1 没有区分"只因移除日"与"移除日加上两版本身就不同"，两者都用通用说明（理由见上）。

### 发现与建议（范围外，未实现）

- 首轮第 4 段各条仍适用（第 3 条的例子已按本轮结果改写）。
