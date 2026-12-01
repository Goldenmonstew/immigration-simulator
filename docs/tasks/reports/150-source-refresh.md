# 任务 150：其余官方来源变化、失效地址与快照刷新

实现者：Claude Opus 5.5（子 agent）。分支 `fable/150-source-refresh`。开工前与完成前各合入一次 `origin/main`。

工作清单取自开工时的完整核对（`node packages/policy-data/scripts/check-sources.mjs --markup-details`，输出 `<scratchpad>/check-sources-150-before.log`）：91 条 `changed`、145 条地址失效、0 条 `register mismatch`。去掉加拿大（SRC-26x／27x、SRC-075／077／078，由任务 148 处理）与新西兰全部来源（SRC-233、234、247 及 Operational Manual 137 条，由任务 149 处理）之后，本任务处理的是下文各项。新来源编号用 SRC-600、SRC-601；没有新增 PD。

## 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| 1820 | `Feat: 澳大利亚境内递交配偶签证的 onshore application charge（任务 150）` | 见 §1.1 |
| 1821 | `Docs: 刷新页面外壳变化的来源快照（任务 150）` | 见 §1.3 |
| 1822 | `Docs: 登记官方内容变化的来源新快照，SRC-109 进度栏标 dynamic（任务 150）` | 见 §1.2 |
| 1823 | `Docs: 更新迁址来源的官方地址，Cervantes 已撤下的页面标 dynamic（任务 150）` | 见 §1.4 |
| — | `Merge: 合入 main` | 合入 main（SRC-550 至 SRC-590 等新行），冲突只在 `docs/SOURCES.md` 与 `apps/web/lib/sources.ts` 的追加位置，两边都保留 |
| 1824 | `Docs: 任务 150 报告` | 本报告 |

快照登记的通用做法：新快照按脚本同样的请求头抓取，存进 `policy-sources/`；`docs/SOURCES.md` 该行换成新文件名与 SHA-256、更新抓取日（只换了部分快照的行写"部分快照 2026-11-29"），备注里写"任务 150（2026-11-29）刷新快照，此前版本：<旧文件名>"及变化内容与不影响规则的理由；旧快照不删。

### 1.1 澳大利亚 F2026L01607、F2026L01609（官方内容确有变化，影响费用）

- **原文**：SRC-600 Migration Amendment (Onshore Application Charge and Other Measures) Regulations 2026（F2026L01607）及 Explanatory Statement；SRC-601 Migration Amendment (Ballots for Second and Third Working Holiday Maker Applications and Other Measures) Regulations 2026（F2026L01609）及 Explanatory Statement。均取自 legislation.gov.au 的 as made 版（2026-11-27 登记，s 2：2026-11-28 生效）。
- **F2026L01607 的变化**。Sch 1 item 1 在 reg 1.03 加 onshore application charge 定义，items 2–6 把它列为第一期 VAC 的组成部分，item 7 新增 reg 2.12C(10)–(11)。递交时申请人在澳大利亚，或已合并或拟合并的申请中申请人或主申请人在澳大利亚，签证类别和第一期费用分项又均符合表列条件时，该申请人须在第一期加付 AUD 1,500。按 reg 2.12C(10)(b)–(c) 与 Explanatory Statement（Attachment C，Schedule 1，Item [7]），护照优惠随适用的第一期费用分项判断。Class BS（801）合并或拟合并申请按主申请人适用的费用分项判断，标准费率分项为 SRC-200 卷 1 Sch 1 item 1124B(2)(a)(iii)、(v)、(vii)、(ix)、(xi)、(xiii)、(xv)、(xvii)，均列于 reg 2.12C(10) 表 item 4。普通 820/801 合并申请中，主申请人仅持英国护照、副申请人持斐济有效护照，且两人于生效日在澳递交，副申请人按 item 1124B(2)(a)(xvii) 加付 AUD 1,500。Part 3 item 18（Sch 13 cl 16901）规定 Parts 1、2 的修订适用于 2026-11-28 及以后递交的申请。
- **影响**：本引擎的 AU-PARTNER 境内合并申请（820/801，费用在 item 1124B）受影响。其余表项（Class BT、BU、BP、DG、TK、UU、TU 的 500／590、VC 的 485）和 Part 2 item 17（Class XB 内 Subclass 202 的基本费 $570 → $580；review150-1 更正范围）都不是本引擎计算费用的路径；境外 309/100、186、189、190、191、858、居民返程签证与入籍不在表中。
- **改动**：
  - 参数 `auCharges.onshoreApplication`（`australia-2026-11.ts`）：`{ amount: 1500, from: '2026-11-28' }`，定位 SRC-600 Sch 1 item 7（reg 2.12C(10) 表 item 4、2.12C(11)）、s 2、Sch 1 item 18（Sch 13 cl 16901）。
  - 引擎 `australia-fees.ts`：配偶路径在递交日（有合并递交日用递交日，否则用模拟日）不早于生效日、不是境外递交时，主申请人非太平洋地区护照的，第一期加 1,500 ×（1 + 成年副申 + 未成年副申）；太平洋地区护照为 0；递交地点或主申请人护照题留空且影响这笔费用时，第一期待确认。说明文字写出这笔费用及 Class BS 有效递交的地点条件，检查项引 SRC-600 与 SRC-200 Sch 1 item 1124B(3)(b)。
  - 政策页（`australia-policy.ts`）"政策变化"加一条 2026-11-28 的记录，中英文案在 `australia-module.ts`（文案不含金额，金额来自参数）；`apps/web/lib/sources.ts` 补 SRC-600、SRC-601 链接；SRC-200 备注注明 Compilation 292 不含这两部修订。
  - 问卷字段没有增改（已有递交地点与太平洋地区护照两题），旧草稿与分享链接的读法不变；澳大利亚游戏只有 191 香港类别一名角色，不受影响。
- **F2026L01609**。修订条例 Sch 1 items 15、19 对目前或曾经持相应的 417／462 签证在澳大利亚（COVID-19 affected visas 除外）、又属部长指定人群的申请人增设适用抽签等递交要求（1225(3D)、1224A(3B)）。items 8、18、20、26 把第二次签证相关条款中的指定工作最低期限从 3 个月提高到 4 个月，并加入抽签获选要求。items 9–14 也调整第一次 462 的抽签条款。Sch 13 cl 17201(2) 规定，2026-11-28 至 2027-02-28（含首尾）递交时，若申请人满足旧 Sch 1 要件及旧 Sch 2 中须在递交时满足的要件，适用修订条例 Sch 1 的过渡例外。第一次 462 的申请（判断次数时不计 COVID-19 affected visas）自生效日起适用 Sch 1 的修订。Sch 2 对已失效的 417／462 COVID-19 条款的废止仍自 2026-11-28 起适用（cl 17201(1)）。本引擎未建模 417／462，也未将它们作为其他路径的前置签证。
- **测试**：`packages/engine/test/australia-common.test.ts` › `AUD budget at the research date` › `onshore partner lodgement from 2026-11-28 adds the onshore application charge per applicant`：11-27 递交为 AUD 20,505；11-28 境内递交为 AUD 25,005（含 onshore application charge AUD 4,500）；太平洋地区护照 AUD 16,810；境外 AUD 20,505；递交地点未答为待定；现持 300 签证类别无副申为 AUD 3,455。改代码前该测试失败，改后通过。

### 1.2 其余官方内容确有变化的来源（都不影响规则）

| SRC | 原文与变化 | 是否影响规则（依据） |
|---|---|---|
| SRC-054 | Home Office《Adequate maintenance and accommodation》v13.0（2025-11-11）→ v14.0（2026-11-19），旧附件地址跳到新附件，登记 URL 改为新附件，新快照按版本日命名 `2026-11-19-appendix-fm-adequate-maintenance-and-accommodation-v14.pdf`。逐词比对：适用范围扩到 Appendix Adoption、Appendix Child Relative (Sponsors with Protection)、Appendix Armed Forces（新增 AD、CRP 段落列举）；"minimum income threshold"改"requirement"；福利费率链接改指 2026 to 2027 Benefit and pension rates；第 5 页仍保留指向 Part 8 指引的句子及链接（初版误写为删去，review150-1 更正）；v14.0 的版本日 2026-11-19 是 PDF 第 4 页的员工发布日，GOV.UK 发布集合的更新日是 2026-11-25；后段部分小节提前一页（例如 Housing costs 从 v13.0 的第 19 页移到 v14.0 的第 18 页）。金额（£111.30 算例等）、期限与计算方法未变 | 不影响：规则与参数未引用，只在 `sources.ts` 列出（链接已改为新附件） |
| SRC-340 | BOE Estatuto de los Trabajadores 更新到 2026-11-25：RDL 42/2026（BOE-A-2026-24700，11-24 签署、11-25 刊登、11-26 生效）改 art. 34.8 措辞、art. 37（丧假延长、新增 h)、i) 项）、art. 48 | 不影响：逐条定位差异只在 arts. 34、37、48；参数引用的 ET arts. 6–7 未变，RD 126/2026（SMI）快照字节未变 |
| SRC-368 | mitos Β.5 页元数据新增"Τελευταία νομοθετική αλλαγή 27/03/2026"，"Τελευταία ενημέρωση"变为 12/11/2026；页面所列法律依据（ν. 5038/2023 άρθ. 100、ν. 5100/2024 άρθ. 64、ΚΥΑ 214926/2025 ΦΕΚ Β' 6014、通函 9/2024）、条件、费用与文件未变 | 不影响：`greece-2026-11.ts` 引用的要件未变。27/03/2026 指哪部法规没能确定：逐期查了 ΦΕΚ Α' 45–55（2026-03-20 至 04-03）与 Β' 1640–1789（03-24 至 03-31），没有修改 ν. 5038/2023 άρθ. 100 的条文（见 §3） |
| SRC-455 | 入管厅在线申请 FAQ 新增 Q11–Q13（姓名填写、支付方式不能更改、结算手续费的适格请求书）及收据一节 | 不影响：手续费金额与支付方式说明未变 |
| SRC-397 | DETE permit 最新公告新增 2026-11-27 一条：2026-12-01 至 2027-01-31 刚过期的 IRP 卡可作入境资格证明；按所链 ISD Travel Confirmation Notice，只适用于卡到期前已递交续期的人，须同时出示该通知、过期卡与续期凭证（review150-1 补充） | 不影响：只在 `sources.ts` 列出 |
| SRC-010 | GOV.UK Content API 文档首页与 reference 的介绍和目录重写，锚点 `#what-you-can-39-t-do-with-this-api` 改为 `#what-you-cannot-do-with-this-api`（备注已改） | 不影响：参考来源；`#rate-limiting` 仍写每客户端 10 请求/秒 |
| SRC-109 | BAMF Einbürgerung 页的考试评分进度"Tests bis Prüfungsdatum"每周变（11-22 快照 10.09.2026，11-29 为 18.09.2026） | 不影响：规则与参数未引用这一句（5 年要件另以 SRC-101 StAG § 10 为据）。按 `docs/versioning.md` §2 把这一个快照标 `dynamic`，写明理由；没有找到不含进度栏的官方页面 |
| SRC-125 | 本轮报 `markup-only`（任务 120 已加站点编码，两个快照按 windows-1252 解码后文字一致） | 不需处理 |

### 1.3 一次性的页面外壳变化（刷新快照，正文未变）

逐个看过文本节点差异，只有站点外壳变化：

- uscode.house.gov 28 个条文页（SRC-079 6 个，SRC-290、294、299、302 各 3 个，SRC-315 2 个，SRC-291、295、296、301、303、309、311、314 各 1 个）：新增 Chapter／Subchapter／Part 面包屑；版本行由 Public Law 119-142（2026-11-10）变为 119-149（2026-11-23），条文、注释与修订记录文字没有差异。SRC-079 标题与备注的版本号已改。
- jpn.gov.my 5 个（SRC-512、513、514 ×2、515）：页脚新增 ISO/IEC 27001:2022 证书一行。
- mjusticia.gob.es 3 个（SRC-323）：改版（标题、导航、语言栏、社交链接、cookie 横幅、列表编号）；国籍申请费 104,05 € 与要件、文件清单文字未变。
- inclusion.gob.es 3 个（SRC-328 Hoja 63、SRC-345 Hoja 51／52）：导航新增"Normativa e instrucciones"等子菜单。
- bverwg.de 2 个（SRC-435）：导航"Präsidentin/Präsident"改"Präsident"。
- legislation.gov.uk s 3C（SRC-055）：页脚去掉"New site design"。
- bmas.de（SRC-426）：日期抬头月份显示为英文"July"。
- BOE Ley 31/2022（SRC-326）：几处"artículo N del"移进相邻链接，文字未变。

### 1.4 地址失效或迁移

| SRC | 处理 |
|---|---|
| SRC-293、310、313（USCIS 4 个 PDF） | 按 USCIS Policy Memoranda（含第 2 页）与 Policy Manual Updates 页上的链接找到新地址：PM-602-0188 → `policy-alerts/08.15.2025-Restoring_a_Good_Moral_Character_Evaluation_Standard_for_Aliens_Applying_for_Naturalization-Policy_Memorandum_FINAL.pdf`；PM-602-0201 → `policy-alerts/PM-602-201-GMCPublicBenefits-20261104.pdf`；PM-602-0199 → `memos/PM-602-0199-AdjustmentOfStatusAndDiscretion-20260521.pdf`；2026-08-18 Public Charge → `policy-manual-updates/20260818-PublicChargeFinalRule.pdf`。四个文件与原快照逐字节相同，只改登记 URL（`SOURCES.md`、`sources.ts`、`united-states-2026-11.ts` 里的链接） |
| SRC-323、343（mjusticia 2 个 PDF） | 按改版后 Residencia 页的链接，新地址为 `/documents/d/asset-library-280926/nota-entrada-en-vigor-ley-8-2021` 与 `…/instruccion-dgsjfp-notarias-declaraciones-nacionalidad-residencia`，文件与原快照逐字节相同，只改登记 URL |
| SRC-335、336（Instituto Cervantes） | CCSE 指南 PDF、报名条款页、价格页与 DELE 2026 价目 PDF 都跳到 cervantes.org 的维护期总页"Información para las convocatorias DELE y CCSE 2027"。新总页与 `cervantes.org/es/examenes/ccse` 只有 2027 年各期考试与报名日期，没有考试结构、价格与重考条款；所链《manual de preparación CCSE 2026》是学习材料，不重述题数与及格线。官方已撤下，保留 2026-11-23 的快照，这四个快照标 `dynamic`（理由写明）。没有找到 2027 年度的官方指南或价目，参数维持原值（25 题、15 题及格、6 个月免费重考、DELE 2026 年西班牙价 138 欧元、`nationalityExamPriceYear` 2026）。SRC-335a 布鲁塞尔中心页（字节未变）仍写 CCSE 报名费 85 欧元，`nationalityCcseFee` 增列该页定位 |

### 1.5 偶发的条目

- SRC-339（cgpj）：本轮 `markup-only`，偶发。
- SRC-502 联邦宪法页：重试 4 次有 1 次报 `changed`，差异只是页脚分隔符"||"与"|"交替出现（服务器两种输出），属偶发外壳差异，没有改登记（见 §4）。加密 JSON 快照任务 120 已标 dynamic。
- SRC-266：加拿大来源，由任务 148 处理。
- SRC-109 niederlassen 页：脚本请求偶有 ECONNRESET，随后 curl 与 node 重试均 200，偶发。

### 1.6 没动的

- SRC-420、SRC-421（make-it-in-germany）：快照是人机验证页，协调员在浏览器里也取不到，保持 dynamic 原状。
- 加拿大与新西兰的全部来源：由任务 148／149 处理。

## 2. 怎么验证的

- 开工前完整核对：`check-sources-150-before.log`，Summary `423 unchanged / 91 changed / 289 markup-only / 0 register mismatch / 145 fetch failed（145 retired）/ 40 dynamic`，退出码 1。
- 每批登记后用同样的比较函数对涉及的 SRC 单独联网比较，结果都是 `unchanged`、`markup-only` 或 `dynamic`。
- 完成前合入 main 后完整核对（`<scratchpad>/check-sources-150.log`）：Summary `624 unchanged / 36 changed / 308 markup-only / 1 register mismatch / 1 fetch failed（0 retired）/ 44 dynamic`，退出码 1。
  - 36 条 `changed` 全是本任务不处理的来源：加拿大 34 条（SRC-075、077、078、261、264、265、266、271–276、278，任务 148）与新西兰 2 条（SRC-233、234，任务 149）。本任务涉及的来源没有 `changed`。
  - 地址失效 0 条（开工时 145 条：新西兰 137 条已由任务 149 处理，其余 8 条由本任务处理）。
  - 1 条 `register mismatch` 是 main 上任务 146 新登记的 SRC-567（`2021-12-06-ie-isd-covid-faq-dec-2021.pdf`）：登记写成"（sha256 `…`，官方地址现返回 404…）"，解析要求括号里只有哈希，于是报"sha256 缺失或格式错误"。不属本任务，没有改（见 §4）。
  - 1 条抓取失败是 main 上的 SRC-541（inclusion.gob.es PDF，TLS 证书链），不属本任务。
- 门禁（合入 main 之后）：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build` 退出码 0（`<scratchpad>/gate-150.log`）；各包测试 3、67、6484（另 1 项跳过）、1632、1627 项全部通过，英国平衡测试没有超时。

## 3. 没做或没验证的

- SRC-368 的"最近一次立法变动 27/03/2026"没能确定对应哪部法规（查过的 ΦΕΚ 范围见 §1.2），只确认页面所列依据与要件未变。
- Instituto Cervantes 2027 年度的 CCSE 指南与 DELE／CCSE 价目：命令行在官方站点上找不到（新站维护中，`https://tienda.cervantes.org/` 是脚本渲染的商店页）。请协调员在浏览器里看 <https://cervantes.org/es/examenes/dele>、<https://cervantes.org/es/examenes/ccse>、<https://tienda.cervantes.org/>。
- SRC-420、SRC-421：<https://www.make-it-in-germany.com/en/visa-recognition/visa-types/eu-blue-card>、<https://www.make-it-in-germany.com/de/ankommen-bleiben/dauerhaft-in-deutschland/niederlassungserlaubnis> 是人机验证页，按协调员说明没有处理。
- `markup-only` 的 289 条只抽查了本任务涉及的站点，没有逐站审查。
- 没有跑 e2e（只有澳大利亚配偶费用的说明与政策页一条记录有变化，单元测试覆盖；协调员可按需跑澳大利亚两份 e2e）。

## 4. 发现与建议（范围外，不实现）

1. `australiaFull2026_11.asOf` 仍是 2026-11-23：2026-11-28 及以后的递交日在费用检查里按"预测"输出 `UNKNOWN`（金额已含 onshore application charge）。如果要把 11-28 之后视为已核实的现行费率，需要统一更新这个日期并复核其余澳大利亚规则。
2. SRC-426 bmas.de 的月份语言如果下周又变回德文"Juli"，会再报 `changed`；连续翻动就按 `docs/versioning.md` §2 标 dynamic。
3. SRC-502 联邦宪法页的页脚分隔符随请求交替，大约四分之一的运行会报红；如果每周核对里反复出现，可以把这一个快照标 dynamic。
4. Cervantes 新站上线后应重新登记 CCSE 指南与 2027 年价目；届时如果价格变化，参数要带生效日（考试日）更新，并考虑在 2027 年的模拟日上把 DELE 价格标为待定。
5. SRC-567（任务 146 新登记）的快照单元格写法让核对脚本报 `register mismatch`：把"官方地址现返回 404…"这段说明从 `（sha256 `…`）` 的括号里移到备注或状态列即可。SRC-541 的 inclusion.gob.es PDF 本机 TLS 校验失败（UNABLE_TO_VERIFY_LEAF_SIGNATURE），同站 HTML 页正常。
6. 新西兰 regulation.govt.nz 的 SRC-233、234 与 ird.govt.nz 的 SRC-247 本轮仍报 `changed`，属任务 149 的范围。

## 5. 新下载的快照（55 个，都在 `policy-sources/`，由协调员推送到私有快照库）

- `2026-11-29-us-usc-<条号>.html` 28 个（文件名与旧快照相同，只换日期前缀）。
- `2026-11-29-au-f2026l01607-onshore-application-charge.html`、`2026-11-29-au-f2026l01607-explanatory-statement.html`、`2026-11-29-au-f2026l01609-whm-ballots.html`、`2026-11-29-au-f2026l01609-explanatory-statement.html`。
- `2026-11-19-appendix-fm-adequate-maintenance-and-accommodation-v14.pdf`。
- `2026-11-29-` 前缀的其余 22 个：`de-bmas-regelbedarf.html`、`de-bverwg-1c12-10.html`、`de-bverwg-1c21-09.html`、`es-estatuto-trabajadores.html`、`es-hoja51.html`、`es-hoja52.html`、`es-hoja63.html`、`es-justicia-nacionalidad.html`、`es-justicia-residencia.html`、`es-justicia-tasa-aviso.html`、`es-ley31-2022.html`、`govuk-content-api-docs.html`、`govuk-content-api-reference.html`、`gr-mitos-b5-change-of-use.html`、`ie-permit-latest.html`、`immigration-act-1971-section-3c.html`、`jp-isa-online-fees.html`、`my-jpn-art15-1-en.html`、`my-jpn-art15-2-en.html`、`my-jpn-art15a-ms.html`、`my-jpn-art19-en.html`、`my-jpn-faq-citizenship-en.html`。

## 6. 审核修正（review150-1）

### 6.1 做了什么

| PROGRESS | commit | 内容 |
|---|---|---|
| 1825 | `Fix: 澳大利亚 onshore application charge 在护照未答时待定，说明估算范围（review150-1）` | 问题 1、问题 2、风险 |
| 1826 | `Feat: 澳大利亚太平洋地区护照签发国清单进参数并在问卷提示（review150-1）` | 建议 1 的护照部分 |
| 1827 | `Docs: 更正 SRC-054、340、397、600、601 登记备注，SRC-567 快照单元格只留哈希（review150-1）` | 问题 3、4、5，建议 1 的登记部分，SRC-567 小修 |
| 1828 | `Docs: 任务 150 报告补审核修正（review150-1）` | 本节 |

- **问题 1**：主申请人是否持合资格太平洋地区护照未答、且递交日不早于 2026-11-28 的境内配偶申请，onshore application charge 不再算出金额：第一期为待确认，说明写"是否加收 onshore application charge 取决于主申请人的护照"；确认不持合资格护照后才写出"第一期含 … AUD 4,500"。
- **问题 2**：政策页英文改为 "as part of the first instalment"；中文由"第一期申请费另加"改为"第一期申请费都含"；费用说明的中英文同样改成"第一期含／the first instalment … includes"。
- **风险**：说明写明家庭预算按主申请人与所有副申请人同时递交估算。后补副申请的地点条件与适用范围以第 7 节按 reg 2.12C(10) 补全的说明为准。
- **建议 1**：
  - reg 1.03 的 13 个签发国以 ISO 代码进参数 `auCharges.pacificRegionalCountries`（SRC-200 reg 1.03 "Pacific-regional country" (a)–(m)）。问卷护照题加提示，列出这些国家（按页面语言显示国名），并说明以主申请人（居民返程签证为申请人本人）递交时持有的有效护照为准。
  - SRC-600 备注补明表项 4 针对 Class BS（801）：820/801 合并递交时费用在 item 1124B，单独递交、落入所列分项的 801 同样适用；零费的 (i)（如 445 持有人申请 801）、820 本身与境外 309/100 不在表中。
- **问题 3**：SRC-397 登记与报告按 ISD [Travel Confirmation Notice](https://www.irishimmigration.ie/wp-content/uploads/2026/11/Downloadable-Travel-Confirmation-Notice-December-2026-to-January-2027.pdf) 原文补上条件：须在卡到期前已递交续期（回执载明申请日与 OREG 编号）；到期后才递交的不适用；须一并出示通知、过期卡与续期凭证。DETE 页面本身只写"刚过期的卡可作证明"并链接到 ISD。
- **问题 4**（回快照逐一核对后改）：
  - SRC-054：v14.0 PDF 第 4 页写明 2026-11-19 向员工发布（版本日）；GOV.UK Content API 的 change history 显示发布集合于 2026-11-25 更新。第 5 页仍有"本指引不适用于 Part 8……refer to Part 8-Maintenance Guidance"的句子，初版"删去"的说法错了，已改。
  - SRC-340：快照写"Real Decreto-ley 42/2026, de 24 de noviembre"与"publicada el 25/11/2026, en vigor a partir del 26/11/2026"，登记改为 11-24 签署、11-25 刊登、11-26 生效。
- **问题 5**：SRC-600 的 $570 → $580 写明限于 Class XB 内的 Subclass 202（Explanatory Statement Attachment C，Schedule 1，Item [17]）。SRC-601 的 cl 17201(2) 对符合过渡条件的申请仅豁免修订条例 Schedule 1 的修订，具体条件见 §1.1。Schedule 2 对已失效 COVID-19 条款的废止仍自 2026-11-28 适用。
- **SRC-567 小修**：快照单元格里"官方地址现返回 404……"的说明移出 sha256 括号，括号里只留哈希；这段说明本已写在状态列的 dynamic 理由与登记备注里。

### 6.2 测试

改代码前先写、先失败：

- `packages/engine/test/australia-common.test.ts` › `an unanswered passport question leaves the onshore charge pending (review150-1)`：11-28 境内递交、一名成年与一名未成年副申、护照题留空时为 `UNKNOWN`，有 "First instalment pending"，没有 "onshore application charge AUD 4,500"，有"取决于主申请人的护照"的中英文说明。改前失败（说明里同时出现 AUD 4,500）。
- 同文件 `the actual combined lodgement date, not the simulation date, decides the onshore charge`：原合并递交日 11-27、模拟日 12-15 为 AUD 20,505；原合并递交日 11-28、模拟日 11-27 为 AUD 25,005，并带估算范围说明。改前失败（缺估算范围说明）。
- `apps/web/test/australia-questionnaire.test.tsx` › `the Pacific-regional passport hint lists the reg 1.03 countries in %s (review150-1)`（中英文各一，第 7 节记录了替换后的渲染回归测试）。

### 6.3 验证

- 来源核对（`<scratchpad>/check-sources-150-review1.log`）：`630 unchanged / 36 changed / 309 markup-only / 0 register mismatch / 0 fetch failed / 45 dynamic`。`register mismatch` 为 0（SRC-567 已不再报）；36 条 `changed` 仍全是加拿大（任务 148）与新西兰 SRC-233、234（任务 149），本任务来源没有 `changed`。
- 完整验收（`<scratchpad>/gate-150-review1.log`）：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build` 退出码 0；各包测试 3、67、6540（另 1 项跳过）、1632、1659 项全部通过。
- 澳大利亚两份 e2e（`<scratchpad>/e2e-150-review1.log`）：`E2E_PORT=4519 npx playwright test tests/australia.spec.ts tests/australia-game.spec.ts --project=desktop --reporter=line`，7 项通过，退出码 0；跑完删除 `apps/e2e/test-results`，端口 4519 已释放。
- 没有新下载快照；ISD Travel Confirmation Notice 只在备注里引用官方 URL，没有登记为快照。

## 7. 审核修正（review150-2）

### 7.1 做了什么（建议的 commit）

- **`Fix: 按原文修正澳大利亚后补副申请的附加费说明（review150-2）`**

  `docs/SOURCES.md`、`docs/tasks/reports/150-source-refresh.md`、`packages/engine/src/australia-fees.ts`、`packages/engine/test/australia-common.test.ts`、`PROGRESS.md`（1829）。两处 SRC-600 引用同步更正为 Explanatory Statement 的 Attachment C，Schedule 1，Item [7]。中英文预算说明补齐后补副申请的条件。自生效日起另行递交、已与主申请合并或拟合并的副申请，若签证类别及第一期费用分项符合表列条件，且副申请递交时副申请人或主申请人任一人在澳大利亚，副申请人须在第一期缴费。副申请人在境外、主申请人当时在澳也满足 reg 2.12C(10)(a)(ii) 的收费地点条件。Class BS 的有效递交另须满足 SRC-200 Sch 1 item 1124B(3)(b)，见 §8。依据为 SRC-600 Sch 1 item 7，reg 2.12C(10)(a)(ii)、(b)–(c)、表 item 4 和 Sch 13 cl 16901。预算仍按同批递交计算，境内和境外预算都显示这条说明。
- **`Test: 核对澳大利亚问卷渲染全部护照签发国（review150-2）`**

  `apps/web/test/australia-questionnaire.test.tsx`、`PROGRESS.md`（1830）。中英文均渲染真实费用问卷，断言护照题通过 `aria-describedby` 关联提示，并比对 SRC-200 卷 1 reg 1.03 (a)–(m) 所列全部 13 个签发国。

### 7.2 怎么验证的

- 对照 SRC-600 条例及 Explanatory Statement、SRC-200 卷 1 快照。三份文件的 `shasum -a 256` 均与来源登记一致。
- 改前，新增的两项后补副申请说明断言均失败。修正后，`VITEST_MAX_WORKERS=4 pnpm --filter @uk-immigration/engine test test/australia-common.test.ts` 通过 42 项，`VITEST_MAX_WORKERS=4 pnpm --filter web test test/australia-questionnaire.test.tsx` 通过 29 项。新增回归覆盖原合并申请从境外递交时，两种语言仍显示 AUD 20,505 的家庭预算及后补副申请条件。
- 串行运行以下命令，均退出 0。engine 通过 6,550 项、跳过 1 项，web 通过 1,662 项。`git diff --check` 通过。

  ```sh
  pnpm -r --filter @uk-immigration/engine --filter web --workspace-concurrency=1 lint
  pnpm -r --filter @uk-immigration/engine --filter web --workspace-concurrency=1 typecheck
  VITEST_MAX_WORKERS=4 pnpm -r --filter @uk-immigration/engine --filter web --workspace-concurrency=1 test
  ```

### 7.3 没做或没验证的

- 浏览器验证和 e2e 由统筹运行。改动留在工作树，由统筹代为暂存并提交。本轮复用已登记的官方快照。

### 7.4 发现与建议

- reg 2.12C(10) 已明确合并或拟合并时的地点及第一期分项条件，本轮无需新增待确认条目。

## 8. 审核修正（review150-3）

### 8.1 做了什么

建议的 commit 为 `Fix: 限定澳大利亚附加费说明并更正来源摘要（review150-3）`。

- `docs/SOURCES.md`、`docs/tasks/reports/150-source-refresh.md`。明确 SRC-600 的护照优惠按适用的第一期费用分项判断，Class BS 合并或拟合并申请随主申请人适用的分项。依据为 SRC-600 reg 2.12C(10)(b)–(c) 表 item 4、Explanatory Statement Attachment C Schedule 1 Item [7] 及 SRC-200 Sch 1 item 1124B(2)(a)。同步限定 SRC-601 的抽签、指定工作最低期限和 cl 17201 过渡条件。更正 SRC-054 的页码方向，`Housing costs` 从 v13.0 第 19 页移到 v14.0 第 18 页。
- `packages/engine/src/australia-fees.ts`、`packages/engine/test/australia-common.test.ts`。中英文费用说明补充 Class BS（801）的有效递交条件。申请人本人递交时须在澳大利亚境内且不处于入境检查中，见 SRC-200 Sch 1 item 1124B(3)(b)。回归测试断言两种语言均展示该条件与条文定位，并继续验证 AUD 20,505 的境外家庭预算与后补副申请的收费条件。
- `PROGRESS.md` 记录 1831。

### 8.2 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm --filter @uk-immigration/engine test test/australia-common.test.ts`。新增的中英文递交条件断言在改前各失败一次，改后 42 项通过。
- 以下命令串行执行，均退出 0。engine 通过 6,550 项、跳过 1 项，web 通过 1,662 项。

  ```sh
  export VITEST_MAX_WORKERS=4
  pnpm -r --filter @uk-immigration/engine --filter web --workspace-concurrency=1 lint
  pnpm -r --filter @uk-immigration/engine --filter web --workspace-concurrency=1 typecheck
  pnpm -r --filter @uk-immigration/engine --filter web --workspace-concurrency=1 test
  ```

- 对照 SRC-200 卷 1 和 SRC-600／601 的条例及 Explanatory Statement。通过来源登记解析器核对五份快照与登记的 URL 和 SHA-256，通过 `pdftotext -f 18 -l 19 -layout` 核对两版 SRC-054 的 `Housing costs` 起始页。`git diff --check` 通过。

### 8.3 没做或没验证的

- 费用算法维持现有口径。本轮复用已登记的官方快照。浏览器验证及 e2e 由统筹接手，五个文件留在工作树供统筹暂存并提交。

### 8.4 发现与建议

- 此轮修正所涉条件均可定位到原文，无需新增 UNKNOWN 条目。
