# 任务 169 · 修正政策来源链接

## 1. 做了什么

建议提交 **`Fix: 修正政策来源页码、存档与登记归属（任务 169）`**。包含 `apps/web/lib/{source-link,sources}.ts`、`packages/policy-data/src/parameters/japan-2026-11.ts`、`apps/web/test/{source-page-links.test.ts,source-link-baseline.ts,japan-task160-compat.test.ts,japan.test.tsx,spain.test.tsx}`、`apps/web/test/fixtures/source-links-task169-main.json`、`docs/SOURCES.md`、`PROGRESS.md` 与本报告。

| 条目 | 主分支复现 | 修正与原文定位 | 回归测试 |
| --- | --- | --- | --- |
| 日本 SRC-115 | 政策页参数 `incomeReview` 的第 69 号写作 `p8`，解析得到 `#page=8`。 | 用 `pdftotext -f N -l N -layout` 逐页核对别纸的八页，并渲染第 7、8 页。物理第 7 页最末行是第 69 号意见及答复全文，第 8 页从第 70 号开始。参数改为 `p7`。链接解析按第 69 号识别旧 `p8` 定位，也打开第 7 页。第 48、63 号仍分别打开第 5、7 页。 | `Japan policy links SRC-115 comment 69 to the full response on physical page 7`、`resolves to` 覆盖第 48、63、69 号及第 69 号旧定位。 |
| 加拿大 SRC-278e | 分别评估魁省四个 PSTQ stream，`CA-R64–R68` 都从合引的 `PDF pp.3–5` 跳到第 3 页。 | 核对公报物理第 3–5 页，对应印刷 4959–4961。以所列首条的起始页为入口。`CA-R60/R62` 引 art. 31、32.1，仍到第 3 页。`CA-R64/R65/R66` 首引 art. 32.3、32.3、32.6，改到第 4 页。`CA-R67/R68` 引 arts. 32.11–32.12、32.13–32.14，改到第 5 页。CA-R66 所引范围延至第 5 页。全范围参数的首条是 art. 32.1，仍到第 3 页。CA-R61 引 2024 年程序修正，CA-R63 无该公报引用。 | `PSTQ %s check %s opens the first cited article on page %i`、`ca references registered documents and PDF pages`。 |
| 西班牙 SRC-336 | 对旧 PDF 地址运行 `curl -L`，最终为 Cervantes 的 DELE／CCSE 2027 HTML 资讯页。检索到的新版官方 PDF 地址在本次联网请求中返回 HTTP 503。 | 复用爱尔兰的存档机制。Internet Archive 的 `20260521205136id_` 响应为 HTTP 200、`application/pdf`，与 SRC-336 快照 SHA-256 相同。政策页和结果页显示双语存档标签并打开 PDF 第 4 页 España 行 A2 栏。既有 €138 和 2026 费率年度沿用。 | `the DELE fee citation opens the archived 2026 price list on page 4 (%s)`，两种语言各核对政策页和结果页。 |
| 美国 SRC-081、309、311 | 主分支地址簿中的这三条都没有选择器。原测试跳过这些地址，并在整份 Markdown 内查找其他链接。 | 在各自 SRC 下登记 USCIS-PM Vol. 12 Part D Ch. 2、8 CFR §245.1(c)(2)、§212.7(c)(9)(iv)。第一份下载的官方 HTML 增记 SHA-256。后两份用已登记的 Part 245、Part 212 XML 核对条文。按表格行、所属 SRC 小节和显式编号的备注建立登记集合，检查默认地址、所有子页和存档副本。同一检查也把德国 SRC-100/101 原有的单条地址模板展开成现用地址，并在葡萄牙 SRC-126 里补上已指向 SRC-481 的 ARI FAQ 地址。德国与葡萄牙仅补登记。美国既有链接和条文锚点保留。 | `every address, including entries without a selector, is registered under its own SRC`。十二国各自的来源链接及评估回归。 |

## 2. 怎么验证的

- 以 `origin/main` 的 `f1757bcb0e04a67d8c0670c49316b04237dab14f` 生成旧数据。逐项对照 3,010 条去重引用，覆盖政策页规则集、规则、参数、变更和结果检查。链接差异恰为 SRC-115 的 1 条、SRC-278 的 5 条、SRC-336 的 1 条。十二国各自的 `keeps origin/main link targets outside the task 169 corrections` 固定其余链接目标。
- `source-page-links.test.ts` 原有 72 组完整评估输出指纹全部通过，快照文件没有更新。新增旧数据回归使用主分支十二国游戏问卷适配器的已完成草稿及魁省四个 stream，通过结果入口比较本地草稿、`#s=`、`#draft=` 在两种语言下的完整结果。任务 160 的七个日本历史场景也引用第 69 号，其中包括两个旧游戏结局链接。比较历史哈希时仅将该条定位映射回旧标签，其他来源字段、检查和结论仍按原值比较。定向网页测试 208 项通过。
- PDF 核对以网页解析到的候选为起点，检查来源备注中的物理／印刷页约定、已有换算及重复页段，再用 `pdfinfo` 核对 139 份快照的页数，用 `pdftotext` 和渲染页核对相关条文。659 条可解析出页码的 PDF 引用中，639 条链接的锚点与快照页数一致。希腊有 17 条附件引用维持下载入口。3 条缺本地可对应快照，见第 3 节。
- 西班牙存档与本地快照的 SHA-256 均为 `dc9a9f33ff66b4f060ca3c988198abb7368d812996a356e7aa5e578dc5996aeb`。美国 USCIS Ch. 2 官方地址返回 HTTP 200 并比对标题。两条 eCFR 网页请求在本环境跳到站点验证页，条文已从登记的官方 XML 核对。

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过，整个命令链的测试进程均使用 4 个 worker。共 12,066 项通过，引擎沿用 1 项跳过。网页 3,062 项含旧游戏存档和结局链接用例，脚本 34 项通过。
- `pnpm --filter web build` 退出码为 0，生成 84 个静态页面。回读导出的日本、加拿大、西班牙政策页，核对第 69 号、公报条款和 DELE 存档的实际链接。变更通过 `git diff --check`，新增内容未命中敏感信息规则。

### 十二国 PDF 页码核对清单

| 国家 | 去重引用 | 解析到页码的 PDF 引用 | 核对结果 |
| --- | ---: | ---: | --- |
| 英国 | 260 | 37 | SRC-001 与 SRC-012 既有物理页口径有封面偏移。SRC-007 正文与说明分开，APP SW5 与 EM 5.60 分别到物理第 24、13 页。SRC-049 的对应 PDF 不在本地。 |
| 澳大利亚 | 367 | 6 | SRC-068 的定位已采用物理第 16 页，对应原印刷第 19 页。法规分卷合引为 HTML。 |
| 新西兰 | 195 | 18 | SRC-231、SRC-250 的合引页段用首个物理页，INZ 手册仍用站内文档片段。SRC-249 表格 PDF 不在本地。 |
| 加拿大 | 229 | 20 | SRC-278e 的 7 项公报检查与合引参数逐项核对。SRC-660 指南物理页与印刷页一致，SRC-661 Q45 继续到物理第 19 页。 |
| 美国 | 207 | 27 | I-485 Instructions、G-1055 等页段使用物理页。SRC-311 的 I-601 Instructions 定位缺对应本地快照。 |
| 西班牙 | 265 | 37 | SRC-083、SRC-090 和 SRC-343 的合引页段按已登记的 PDF 页。SRC-336 第 4 页查验 España／A2。 |
| 希腊 | 328 | 108 | 核对 SRC-086、087、350、352、356、360、375、379 的已有公报换算。SRC-550、665 继续使用附件下载链接。 |
| 爱尔兰 | 260 | 49 | SRC-567 的 Q9–10、Q103、Q114 仍带第 7、27、29 页片段。SRC-391、393 的合引保留首个物理页。 |
| 葡萄牙 | 235 | 115 | SRC-478 印刷 5717 对应物理第 1 页。SRC-491 印刷第 10 页对应物理第 4 页。SRC-120、121、123 等合引沿用现有落点。 |
| 日本 | 206 | 39 | SRC-115 别纸逐页核对，第 69 号于第 7 页。SRC-448、673 都明确标注 PDF 第 3 页。SRC-114、630 沿用原页段入口。 |
| 德国 | 266 | 45 | SRC-411 印刷第 24 页对应物理第 30 页，SRC-432 印刷与物理第 180 页相同。SRC-107 的一条旧定位见第 4 节。 |
| 马来西亚 | 192 | 158 | SRC-520 的对开页以物理第 12 页打开，页内印刷为 22–23。SRC-505、506、517、527、528 按登记物理页与版本使用。 |

## 3. 没做或没验证的

- 浏览器与 e2e 由统筹在端口 4541 验收。e-Gov 官方索引读取到八页原件，本机直接请求返回站点的 HTTP 403，物理页以快照复核。Git 暂存、提交和推送由统筹处理。
- 私有快照目录为只读，`2026-12-02-us-pm-v12-d-ch2.html` 在 `<scratchpad>`，待复制到快照库。登记的 SHA-256 为 `9dedfe57de23fb7127c59313ca620b505b03ba5fbbc57ae7e26f1fd608659eb8`。西班牙副本与既有快照字节相同，使用既有文件。
- 英国 SRC-049 Bill 173、新西兰 SRC-249 INZ 1028、美国 SRC-311 I-601 Instructions 未找到可对应的本地 PDF，保留已有定位。SRC 与 PD 新号段未用，本次改动只涉及引用与展示。

## 4. 发现与建议

- 德国 SRC-107 的 `Nr. 18c.1.1.5, Druckseite 117` 跳到第 117 页。官方快照的印刷页与物理页相同，该小节从第 116 页开始，第 117 页已进入后续小节，第 118 页还有对它的引用。建议另开德国来源定位修正。本次回归锁定了德国现有链接。

## 合并 main 后更新基线

### 1. 做了什么

建议提交 **`Test: 合并主分支后更新来源链接基线（任务 169）`**。在独立的主分支源码上重新生成对照，将 `apps/web/test/fixtures/source-links-task169-main.json` 的基线提交更新为 `0d1e14dba35d8de5eea791ef7a70ed52f7011eb1`，并更新 `untouchedLinks.ie`。同组包含 `PROGRESS.md` 第 2494 行与本报告。

### 2. 怎么验证的

- 改动前运行 `VITEST_MAX_WORKERS=4 pnpm --filter web test source-page-links.test.ts`，79 项中仅爱尔兰链接指纹失败。
- 用 `git ls-remote --exit-code origin refs/heads/main` 核实远端主分支，以 `git archive` 导出旧基线 `f1757bcb`、任务 173、174、170 依次合入后的 `e49cec78`、`8e193884`、`0d1e14db`，以及任务 169 工作分支 `e5628e3e`。以相同输入逐条比较引用与实际链接，并重算 72 组评估输出，以及 16 个旧档场景经本机草稿、`#s=`、`#draft=` 重开的双语结果。
- 任务 173（#39）在这些场景中无差异。任务 174（#40、`55e6214a`）只新增一条爱尔兰引用，`covidExtensions` 所引 SRC-567「INIS Updates and Announcements 2020, 18 August notice (4)」及其存档，十二国去重引用由 3,010 增至 3,011 条。爱尔兰 LTR 空档改动和葡萄牙闲置住房答项过滤均未触发这些对照场景的输出变化，72 组评估指纹与 16 个旧档场景的指纹均与原基线一致。
- 任务 170（#42）的新西兰改期税务证据与矛盾返境记录改动未触发这些对照场景的变化。两次主分支取样的评估结果、旧档结果与链接逐项相同。
- 排除任务 169 已审核的七条修正后，3,004 条引用及其链接与最新主分支逐项一致。七条差异分别是魁省 SRC-278 五条页码、西班牙 SRC-336 一条存档和日本 SRC-115 第 69 号页码。日本旧档双语结果仅有第 69 号引用从 `p8` 到 `p7` 的预期变化，现有测试的历史定位映射后完整结果一致。
- 在工作分支导出 `VITEST_MAX_WORKERS=4` 后串行执行 `pnpm lint && pnpm typecheck && pnpm test`，退出码 0，共 12,134 项通过，1 项既有引擎测试跳过。
- 在 `<scratchpad>` 将任务 169 的改动应用到 `0d1e14db`，以最终夹具运行 `VITEST_MAX_WORKERS=4 pnpm --filter web test source-page-links.test.ts new-zealand-task170-compat.test.ts`，100 项全部通过。`git diff --check` 与 `node scripts/check-sensitive.mjs --all` 通过。

### 3. 没做或没验证的

- 浏览器与 e2e 由统筹验收。Git 合并、暂存、提交与推送由统筹处理，本次只更新测试基线与文档。

### 4. 发现与建议

- 逐项对照未发现任务 169 的额外回归。

## 第二次合并 main 后更新基线

### 1. 做了什么

建议提交 **`Test: 第二次合入 main 后更新来源链接基线（任务 169）`**。

- `apps/web/test/fixtures/source-links-task169-main.json` 将基线推进至 `d4dd6254`，更新 `untouchedLinks.jp`。任务 172 新增了 SRC-706 Q41（原页锚点 `#q42`）、SRC-452「家族滞在」「留学」及令和6年法務省令第33号附則、SRC-672 附則第8条第2項第1号的三条引用。
- `apps/web/test/fixtures/japan-task172-main.json` 沿用任务 172 原始的 `f1757bcb` 基线，仅叠加任务 169 对 SRC-115 第 69 号从 PDF 第 8 页到第 7 页的修正。更新 9 个场景的 72 个结果指纹及旧游戏的预览状态和结局结果指纹。同步注明取样方式（`apps/web/test/japan-task172-compat.test.ts`），并记录到 `PROGRESS.md` 第 2495 项和本报告。

### 2. 怎么验证的

- 首轮运行 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test`。lint 和类型检查通过，Web 有 11 项失败，其中任务 169 的日本链接指纹 1 项，任务 172 的比较场景 9 项及旧游戏 1 项。单独补跑因 Web 失败未执行的 `node --test scripts/`，34 项通过。
- 用 `git ls-remote --exit-code origin refs/heads/main` 核实主分支，并通过 `git archive` 在 `<scratchpad>` 复跑 `0d1e14db`、`d4dd6254` 与合并后的 `a1062c08`。逐条核对十二国来源，任务 172 合入使引用从 3,011 条增至 3,014 条，共同引用及链接逐项相同。与合并分支相比，3,007 条链接一致，剩余 7 条都是任务 169 已审核的修正，分别为魁省 SRC-278 五条页码、西班牙 SRC-336 一条存档和日本 SRC-115 一条页码。72 组评估及 16 个旧档场景与原指纹相符。
- 在 `f1757bcb` 的独立副本用同一批输入，分别以原代码和仅应用 SRC-115 页码修正的代码重跑任务 172 的 17 个旧档场景和旧游戏。逐字段比较直接引擎输入、Web 输入、本机草稿、`#s=`、`#draft=` 的双语结果，以及游戏预览状态和结局。所有变化均为第 69 号定位从 `p8` 到 `p7`，重算指纹与合并分支对应的结果一致。
- 在最新 main 和合并分支均复跑任务 170、173、174 的兼容测试，分别为 21、23、28 项，两边均与原夹具相符。这三个夹具无需更新。
- 导出 `VITEST_MAX_WORKERS=4` 后，最终 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码为 0。共 12,240 项通过，1 项既有引擎测试跳过。Web 3,194 项全部通过，包含首轮失败的 11 项。`git diff --check` 和 `node scripts/check-sensitive.mjs --all` 通过。

### 3. 没做或没验证的

- 本轮只改测试基线、测试注释与记录。浏览器、e2e、远端 CI 和 Git 暂存、提交、推送由统筹处理。

### 4. 发现与建议

- 逐项比较的差异均可归因于任务 172 已合入的引用或任务 169 已审核的链接修正。
