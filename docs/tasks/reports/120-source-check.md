# 任务 120：每周来源核对的分诊与失败语义

实现者：Claude Opus 5.5（子 agent）。分支 `fable/120-source-check`。

改前（运行器，2026-11-29 手动触发）：`403 unchanged / 271 changed / 296 fetch failed / 1 dynamic`，退出码 1。
改后（本机，新脚本）：`746 unchanged / 39 changed / 0 register mismatch / 146 fetch failed (warning) / 40 dynamic`，退出码 1（39 条内容变化，见 §1.3）。

## 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| 1560 | `Feat: 每周来源核对区分内容变化、登记不一致与抓取失败` | 见 §1.1。 |
| 1561 | `Docs: 登记表标注无法自动核对的来源，更新每周核对说明` | 40 个快照在状态列加 `dynamic（理由）`（清单见 §1.4）；SRC-302、311、313 三个快照补"登记备注"里的 URL 映射行（原先只出现在正文链接里，脚本找不到 URL）；`docs/SOURCES.md` 头部与状态说明、`docs/versioning.md` §2 改为新语义。 |
| 1562 | `Fix: 来源核对抓 XML 时声明 Accept，BOE 开放数据 API 不再报 400` | XML 快照请求带 `Accept: application/xml, */*;q=0.8`。BOE 的 API 只给 `*/*` 会 400；加拿大法规网站只给 `application/xml` 会 406，所以保留兜底。本机 51 个 XML 快照里 49 个字节一致，另 2 个是 IRPA／IRPR 的真实修订。 |
| 1563 | `Docs: 任务 120 报告` | 本报告。 |

### 1.1 脚本改了什么（`packages/policy-data/scripts/check-sources.mjs`，仍只用 `node:` 内置模块）

- **比较**：HTML 快照一律比较可见正文。原先只有 gov.uk、legislation.gov.uk 的 HTML 这样比，其他站点比原始字节，这是 changed 最多的来源。正文提取沿用原来的 `normalizedBody`，在此基础上：
  - 再去掉 `<nav>`、`<footer>`、`<svg>` 元素和零宽字符（U+200B–U+200D、U+FEFF）；
  - 没有 `<body>` 标签的页面取 `</head>` 之后的内容（berlin.de、pgdlisboa.pt 的页面省略了 `<body>`，原先会抛错）；
  - 再把一组只表示"什么时候生成、核对或被访问"的固定短语换成占位符（`renderedPhrases`，依据见 §1.2）。
  - PDF、XML、纯文本、其他 JSON 仍比原始字节；Hansard、书面问答 JSON 仍只比正文字段。
- **响应校验**：只接受 HTTP 200。AWS WAF 会返回空正文的 202 质询，原先被当成内容去比。返回人机验证页（Incapsula、"Verifying your browser"、AWS WAF、"Just a moment..."）而快照本身不是，记为抓取失败；PDF 快照拿回的不是 PDF，也记为抓取失败（地址迁移，或被拦截）。若内容变了且请求被跳转到另一个地址，在明细后注明跳转目标。跳转本身不算失败：gov.uk 会把被替换的附件跳转到新版本，SRC-054 就是这样。
- **请求头**：带一个说明用途的 User-Agent。Node 默认的 `node` 被 canada.ca 用 HTTP/2 stream reset 拒绝（运行器上 71 条 `NGHTTP2_INTERNAL_ERROR` 就是这个原因），也被 inclusion.gob.es 回 403。
- **快照与 URL 的对应**：原脚本有两个解析缺陷，造成 15 条 "Missing snapshot URL" 和 2 条错配。一是备注映射行 `` - `policy-sources/…` → <URL> `` 后面带说明文字（如"，pp2–5。"）时匹配不上；二是没有映射行的 PDF 快照用"它在全部快照里的序号"去取"第几个 .pdf URL"。错配的是 SRC-392 的 WA Agreement 被拿去和 Brexit FAQ 比，SRC-398 的医生 LTR 说明被拿去和 LTR 表格比，两条都假报 changed。现在映射行允许尾随文字；PDF 快照按 PDF 序号对应 .pdf URL，取不到再按位置取。
- **分类与退出码**：结果分为 `changed`、`register mismatch`（快照文件不存在、SHA-256 与登记不符、找不到 URL）、`fetch failed`、`dynamic` 四类，按类别分组输出，末行汇总。
  - 退出码 1 只在以下情况出现：有 `changed` 或 `register mismatch`；`policy-sources/` 不存在（沿用任务 122-A 的一句说明）；一条都没抓到（断网或被整体拦截，会输出一句说明）。
  - 抓取失败只告警，按"站点 + 原因"合并成一行，附 SRC 清单；同组不超过 3 条时附 URL。
  - 本地一致性检查（快照存在、SHA-256 一致）每条都先做，不依赖网络，`dynamic` 的也做。
- **dynamic 标注**：从登记表状态列读 `dynamic（理由）`，括号里列出快照文件名时只作用于这些快照，否则作用于整行。原先脚本里写死的 `id === 'SRC-011'` 改为在 SRC-011 行标注，沿用 `dynamic` 这个类别名。
- **其他**：按站点并行（6 个站点同时进行，同一站点顺序抓），本机整次从约 8 分钟降到约 1.5 分钟。设置了 `GITHUB_STEP_SUMMARY` 时把同一份分组结果写进 job summary，私有库工作流无需修改（没有写 `sources-workflow/check-sources.yml`）。
- **单元测试**：`packages/policy-data/test/check-sources.test.mjs`，14 项，全部用合成样例。覆盖：属性、脚本、导航、页脚、零宽字符不算内容而正文变化仍算；每条 `renderedPhrases` 规则；同样的日期出现在固定短语外仍算变化；PDF 比原始字节；映射行与 PDF 序号；`dynamic（…）` 整行与按快照；失败原因归并；非 PDF、人机验证页；跳转判断；报告分组与三种退出码情况。

### 1.2 归一化规则与依据（每条都在本次两边的差异里实际出现过）

| 规则 | 作用范围（按固定措辞匹配，不按站点） | 依据（本次见到的差异） |
|---|---|---|
| 去掉 `<nav>`、`<footer>` | 所有 HTML | uscode.house.gov 每节页面的面包屑导航新增；mm2h.gov.my、ird.govt.nz 等的页脚。导航和页脚不是政策正文 |
| 零宽字符 | 所有 HTML | mjusticia.gob.es 改版后去掉了大量 U+200B |
| `up to date with all changes known to be in force on or before <日期>` | 原有规则 | legislation.gov.uk 每天变 |
| `is current through` / `laws in effect through Public Law <号> (<日期>)` | uscode.house.gov | 28 个 8 U.S.C. 条文页只有这两处变化（Public Law 119-142 → 119-149） |
| `current to <日期>`；`Full Document: … [<N> KB]` | laws-lois.justice.gc.ca | 每周的整合版日期；其他条文修改会改变整部法下载文件的大小。`last amended on <日期>` 不归一，保留为变化信号 |
| `Date modified: <日期>` | canada.ca、laws-lois "Page details" | 页面修改日期；页面内容若有变化，会在别处体现 |
| `, Datum: <日期>`；`Tests bis Prüfungsdatum <日期>` | bamf.de | 页面日期，以及每周更新的"已评到哪天的考试"进度 |
| `Atualizado em <日期>` | justica.gov.pt | 页头更新日期 |
| 西班牙语星期 + 日期 + 时刻 | sede.mjusticia.gob.es | 页头显示服务器当前时间 |
| `Visitors Today` 等访问计数；`All Rights Reserved. Last updated: <日期>` | jpn.gov.my、mm2h.gov.my | 访问计数器，以及版权行旁边全站共用的更新日 |

没有归一化的：正文措辞、条款编号、金额，以及像"Pilot program → Public policy"这种标题改动，都仍报 changed。日期类规则都锚定在固定措辞上，单元测试验证了同样的日期出现在这些措辞以外时仍算变化。

### 1.3 分诊结果

#### 运行器上的 271 条 changed 去向

| 类别 | 数量 | 说明与代表例 |
|---|---|---|
| (b) 动态噪音或页面外壳，新比较下已一致 | 223 | 都是原先比原始字节的非 gov.uk HTML：www.uscis.gov 43、irishimmigration.ie 32、uscode.house.gov 28（只有 Public Law 截止行）、boe.es 18、quebec.ca 15、immi.homeaffairs.gov.au 14、govt.nz 13、service.berlin.de 11、imi.gov.my 7、mitos.gov.gr 6、enterprise.gov.ie 4、ontario.ca 3、bamf.de 3、justica.gov.pt 3 等。差异集中在 nonce、构建号、带缓存参数的资源地址、cookie 横幅、统计脚本、"页面更新日期" |
| (e) 登记解析错配，修正后一致 | 2 | SRC-392 WA Agreement、SRC-398 医生 LTR 说明（见 §1.1） |
| (a) 官方内容确有变化 | 17 | 见下方 (a) 表（另有 6 条 canada.ca 原先抓不到，现在能比，也属 (a)） |
| (b) 一次性的页面外壳改动，仍报 changed，待刷新快照 | 11 | jpn.gov.my 5（页脚新增 ISO/IEC 27001 证书一行）、mjusticia.gob.es 3（网站改版：导航、语言栏，手写编号改为列表）、legislation.gov.uk SRC-055 1（页脚链接 "New site design" 去掉）、bmas.de SRC-426 1（日期抬头月份变成英文 "July"，服务器语言设置）、ird.govt.nz SRC-247 1（11-28 至 11-29 系统维护横幅） |
| (c)(e) 无法自动核对，已标 dynamic | 12 | eur-lex 4（AWS WAF 202 质询页被当成内容比）、legislation.govt.nz 2 与 immigration.govt.nz 宗教工作者页 1（快照是浏览器节选）、make-it-in-germany 2（**快照本身就是人机验证页**）、ontario.ca e-Laws 1（改为需要 JavaScript 渲染）、ypes.gr 1（快照是 PDF 的文本提取）、lom.agc.gov.my 1（加密的 POST 响应） |
| (d) 地址已迁移 | 6 | Instituto Cervantes 4（examenes.cervantes.es 的 CCSE 指南 PDF、DELE 价目 PDF、CCSE 条款页与价格页，都跳转到 cervantes.org 的 DELE/CCSE 2027 总页；两个 PDF 现报抓取失败，两个 HTML 仍报 changed 并注明跳转目标）；mjusticia.gob.es 2 个 PDF 跳到 `/error` 页（现报抓取失败） |

#### 运行器上的 296 条 fetch failed 去向

| 类别 | 数量 | 说明 |
|---|---|---|
| (c) 请求头问题，带 User-Agent 后可抓 | 81 | canada.ca 71（HTTP/2 stream reset；其中 65 一致，6 条属 (a)）、inclusion.gob.es 5 + 3（403；3 条随后报 changed，是页面多了一个子菜单，属 (b)，见下）、gov.ie 2（403） |
| (c) 只在运行器上失败，本机一致 | 35 | gesetze-im-internet.de 25、recht.bund.de 7、verwaltungsvorschriften-im-internet.de 1（都是连接超时，本机正常，疑为对 GitHub 运行器 IP 段的地域或机房限制）、japaneselawtranslation.go.jp 1（403）、imi.gov.my 1（超时） |
| (e) 登记解析缺陷（Missing snapshot URL） | 15 | 修正后 11 条一致；fam.state.gov 2 条与 eur-lex 1 条标 dynamic；uscis.gov 1 条 404 |
| (c) TLS：服务器不发送中间证书 | 20 | aima.gov.pt 12、moha.gov.my 3、fam.state.gov 3、eaic.gov.my 1、eservices.cic.gc.ca 1。本机和运行器都失败，`--use-system-ca` 也不行（`openssl s_client` 确认只发送了叶证书）。已标 dynamic |
| (c) cookie 检查跳转 | 3 | bmi.bund.de，先跳到 `cookie-check` 再返回 HTTP 400。已标 dynamic |
| (c) 403 | 1 | statcan（SRC-277 LICO 表）。已标 dynamic |
| (d) 404 / 地址迁移 | 140 | **immigration.govt.nz 的 Operational Manual 137 条**：`/opsmanual/<id>.htm` 全部 404，`/opsmanual/` 现在是跳转页，把旧书签映射到新站 `opmanual.immigration.govt.nz/#/home/<id>/…`（单页应用，需要浏览器）；uscis.gov 3 条 policy alert PDF 404 |
| (d) 其他 | 1 | boe.es 开放数据 API 400，已在 commit 1562 修好（Accept 头），现在一致 |

修正后 inclusion.gob.es 的 3 条报 changed，全部差异是页面多出"Normativa e instrucciones"子菜单的导航文字（不在 `<nav>` 元素里），属 (b)，待刷新快照。

#### 改后仍报 changed 的 39 条

(a) 23 条、(b) 14 条、(d) 2 条。

(a) 官方内容确有变化（后续规则更新任务的输入，本任务不改规则、参数与快照）：

| SRC | 快照 | 变化摘要 | 是否可能影响已实现的规则或参数 |
|---|---|---|---|
| SRC-054 | `2025-11-11-appendix-fm-adequate-maintenance-and-accommodation.pdf` | Home Office 指引从 v13.0（2025-11-11）换成 v14.0（2026-11-19），旧附件 URL 跳转到新附件；"Changes from last version" 写明只是澄清适用范围（加上 Appendix Adoption、Child Relative (Sponsors with Protection)、Armed Forces），措辞上有 "minimum income threshold → requirement" 一类改动 | 低：只在 `apps/web/lib/sources.ts` 列出，规则与参数未引用；建议登记 v14.0 新快照 |
| SRC-261 | `2026-11-23-ca-irpa.xml`、`2026-11-23-ca-irpr.xml` | 2026-11-03 生效一批 IRPA／IRPR 修订（"Amendments not in force" 并入正文）：IRPA 新 s.6.1（指定代表人）、s.24(4)(a.1)、s.25(1.2)(b)，难民申请资格与转介 ss.99–112（新 s.100.1、s.102.1–102.2，废除 s.109.1），另有 ss.161、170；IRPR s.10(1) 引语改指 28(b)–(e)，新增 s.12.1(k.1)、s.28(e)，s.37，ss.159.71–159.92（难民申请撤回、恢复、时限）。逐节比对确认 IRPA s.28、s.31 正文未变 | 低到中：`canada-full/federal.ts` 的 "IRPR ss.1(3), 2, 10–12, …" 定位覆盖 s.10–12，需确认 s.10(1) 引语与 s.12.1(k.1) 不影响申请完整性检查；`canada-2026-11.ts` 引用的 IRPA s.31(3)(c)、IRPR s.58、308、315 等未见变化；难民相关规则未建模 |
| SRC-075 | `2026-10-29-ca-irpa-s28.html` | 只有法案级"last amended on 2026-03-26 → 2026-11-03"（即上一行的修订）；s.28 正文未变 | 无：`IRPA s.28` 正文未变 |
| SRC-264 | `2026-11-23-ca-fee-list.html`、`2026-11-23-ca-fee-changes.html` | 2026-12-01 起不准入相关费用上调：Authorization to return $492.50 → $501.00；TRP、criminality 与恢复身份 $246.25 → $250.50；serious criminality $1,231 → $1,252 等。费用表各行加了"increasing December 1, 2026"，措辞大小写统一 | 无：`canada-2026-11.ts` 引用的是 PR、公民身份费用（$530／$123／$100 及经济、家庭类），这些行未变 |
| SRC-272 | `2026-11-23-ca-ontario-workforce.html` | OINP Workforce Priority 的工作经验定义由"12 个月内 780／390／1,170 小时且每周 ≥30 小时"改为"全职（每周 ≥30 小时）至少 6／3／9 个月、同一岗位"；Express Entry 档案须保持有效的说明改写；页面日期 10-20 → 11-18 | 中：`canada-full/pnp.ts` CA-R50 按月数建模（`sameJobMonths`、`graduateJobMonths`、`relatedJobMonths`），需核对月数与"同一岗位"口径是否与新文字一致 |
| SRC-273 | `2026-11-23-ca-quebec-requirements.html`、`…-apply.html`、`…-examination.html`、`…-french.html` | PSTQ 页面改写：受规管职业的说明重写，删去一段"注意事项"；处理进度改为"2026 年 3–4 月收件"（11-25 更新）；Stream 3 可接受的法语证明（职业公会执照、OQLF 考试证明）写得更严，并说明 AMF、CCQ 不是职业公会；删去"Knowledge of English"一节；审理费仍为 $940 | 中：`canada-full/quebec.ts` 与 `canada-2026-11.ts`（`quebecSelection`）引用这些页面，需复核法语证明口径与 Stream 3 条件；费用参数未变 |
| SRC-278 | `2026-11-23-ca-quebec-req-fr.html` | 上一行 requirements 页的法文版，同样改写 | 同上 |
| SRC-274 | `2026-11-23-ca-family-status-policy.html` | "Pilot program to exempt … from R117(9)(d) or R125(1)(d) exclusion"改称"Public policy"；"It is → It's"；页面日期 2025-11-26 → 2026-11-26 | 低：`canada-full/family.ts` 未引用 R117(9)(d) 豁免；建议确认该临时政策是否已转为长期公共政策 |
| SRC-077、SRC-078（2 条）、SRC-265、SRC-271 | IRCC 操作手册（PDI）各页 | 页首固定说明"It is posted on the department's website…"改为"It's posted…"，其余正文未变 | 无 |
| SRC-455 | `2026-11-23-jp-isa-online-fees.html` | 在线申请 FAQ 新增 Q11（姓名不分"姓"与"名"时怎样填写），新增"在线申请的收据与适格请求书（invoice）"一节 | 低：`japan-full-reentry.ts` 引用的费用与支付方式未变 |
| SRC-340 | `2026-11-23-es-estatuto-trabajadores.html` | Real Decreto-ley 42/2026（11-24 公布，11-26 生效）修改 Estatuto de los Trabajadores art. 37（丧假延长、新增与姑息治疗及协助死亡相关的假期）和 art. 48（育儿等假期周数调整），BOE 更新日 18/11 → 25/11 | 低：西班牙参数引用 SRC-340 的是 RD 126/2026 的最低工资（SMI）与 ET arts. 6–7；需确认 arts. 6–7 未被本次修改 |
| SRC-368 | `2026-11-12-gr-mitos-b5-change-of-use.html` | 程序元数据新增"最近一次立法变动 27/03/2026"，"最后更新"由空白变为 12/11/2026 | 低：`greece-2026-11.ts` 引用的是程序要件，正文未变；建议核对 27/03/2026 的立法变动 |
| SRC-397 | `2026-11-23-ie-permit-latest.html` | 新增 11-27 公告：2026-12-01 至 2027-01-31 期间 IRP 卡刚过期的人可凭过期卡出入境的临时安排 | 无：只在 `sources.ts` 列出 |
| SRC-010 | `2026-11-19-govuk-content-api-docs.html` | GOV.UK Content API 文档首页重写（介绍文字、目录结构） | 无：参考来源，规则未引用 |

(b) 一次性外壳改动，仍报 changed，待刷新快照（14 条）：

- SRC-512、513、514（2 条）、515：jpn.gov.my 页脚新增 ISO 证书一行。
- SRC-323（3 条）：mjusticia.gob.es 改版。
- SRC-328、SRC-345（2 条）：inclusion.gob.es 导航子菜单。
- SRC-055：legislation.gov.uk 页脚链接。
- SRC-426：bmas.de 月份语言。
- SRC-247：ird.govt.nz 维护横幅（横幅撤下后会一直与快照不一致）。

(d) 2 条：SRC-335 的 CCSE 条款页与价格页跳转到 cervantes.org 总页（见 §4）。

### 1.4 标为 dynamic 的 40 个快照与理由

| 理由 | 快照 |
|---|---|
| 动态列表，内容每天变（原有） | SRC-011 |
| 快照是浏览器中保存的节选，网站拒绝脚本请求 | SRC-070、SRC-071（legislation.govt.nz，AWS WAF 202），SRC-073 宗教工作者页（Incapsula） |
| AWS WAF 对脚本请求返回 202 质询 | SRC-331 指令 2003/109 HTML、SRC-377、SRC-493、SRC-494、SRC-495（eur-lex） |
| 服务器不发送中间证书，脚本无法校验 TLS | SRC-126（4）、475、476（2）、477、481、484（3）（aima.gov.pt）；SRC-300、302、311、312、313 各 1（fam.state.gov）；SRC-500、511（2）（moha.gov.my）；SRC-516（eaic.gov.my）；SRC-077 计算器 FAQ（eservices.cic.gc.ca） |
| bmi.bund.de 先跳到 cookie 检查页再返回 HTTP 400 | SRC-104 BMI 立法页、SRC-106、SRC-107 |
| e-Laws 页面靠 JavaScript 渲染，脚本只抓到空壳 | SRC-272 O. Reg. 422/17 |
| statcan 对脚本请求返回 403 | SRC-277 LICO 表 |
| 快照本身是人机验证页，需在浏览器中重抓 | SRC-420 make-it-in-germany Blue Card 页、SRC-421 |
| 快照是 PDF 的文本提取，不能与原件逐字节比较 | SRC-372 |
| 快照是 POST 请求的加密响应，每次加密结果不同 | SRC-502 修订表 JSON |

运行器上连接超时的德国站点（gesetze-im-internet.de 等）在本机能抓，没有标 dynamic，留在告警里。理由写进了 `docs/versioning.md`：只是运行器抓不到的不标。

## 2. 怎么验证的

- 改前本机：用 main 上的脚本跑一遍，`430 unchanged / 271 changed / 269 fetch failed / 1 dynamic`，退出码 1，耗时 7 分 54 秒。与运行器逐条对照：
  - 只在运行器上失败、本机正常：35 条（§1.3 的 (c) 第二行）。
  - 只在本机上失败、运行器正常：ypes.gr 与 hellenicparliament.gr 共 3 条 403（本机出口被这两个站点拒绝，本机未设代理环境变量，原因未查），canada.ca 4 条（HTTP/2 reset 时好时坏）。
  - 还有 2 条两边结果不同：administracion.gob.es 1 条运行器 changed、本机 unchanged；sps.dubaipolice 1 条运行器 unchanged、本机 changed。两条都是原先按原始字节比较时的随机差异。
- 改后本机：`node packages/policy-data/scripts/check-sources.mjs` → `746 unchanged / 39 changed / 0 register mismatch / 146 fetch failed (warning) / 40 dynamic`，退出码 1，耗时 1 分 33 秒。
  - 146 条告警合并成 5 行：immigration.govt.nz 404 137 条、visa pak PDF 被 Incapsula 拦截 1 条、uscis.gov 404 4 条、mjusticia.gob.es 非 PDF 2 条、cervantes 非 PDF 2 条。
  - 另一次运行时 govt.nz 有 2 条返回人机验证页（频率限制，时有时无）。
- 断网：在 `<scratchpad>` 里搭同样目录结构，用 macOS `sandbox-exec` 禁止出站连接后运行。输出每个站点一行 `EPERM`，末尾是"没有任何来源抓取成功：网络不可用或被整体拦截，本次核对无效。"，退出码 1；40 条 dynamic 仍做了本地检查。
- 快照目录缺失：同一目录不放 `policy-sources/`，输出 `policy-sources/ not found: …` 一行，退出码 1（与任务 122-A 一致）。
- 登记与快照不一致：用合成登记表（1 行 2 个快照，1 个哈希不符、1 个文件不存在）在断网状态下运行，两条都列在"登记表与快照不一致"下，退出码 1。
- `pnpm lint`、`pnpm typecheck` 退出码 0；`pnpm --filter policy-data test` 7 个文件 37 项通过（新增 14 项），退出码 0。
- 隐私：本次 diff 与 commit message 经提交钩子检查通过；报告中网络差异只写现象，不写代理地址。

## 3. 没做或没验证的

- 没有在 GitHub 运行器上跑新脚本（私有库工作流由统筹推送）。canada.ca、inclusion.gob.es 的修复只在本机验证过；德国站点在运行器上的超时预计仍会出现，但只告警。
- 没有更新任何快照、登记的 SHA-256、规则或参数（按 brief）；(a) 与 (b) 的 37 条 changed 留给后续任务刷新快照，届时退出码才会回到 0。
- 私有库工作流不需要改：脚本自己写 job summary；没有写 `sources-workflow/check-sources.yml`。
- 运行器上的 296 条失败按原因归类，用的是运行日志与本机复现；运行器那边没有重跑。
- (a) 表的"是否影响规则"只检索了引用该 SRC 的代码与定位，没有逐条重算规则结论。

## 4. 发现与建议（范围外，不实现）

1. **新西兰 Operational Manual 整体迁移**：137 个快照（SRC-072、230、233、235–246、251、252）的 `immigration.govt.nz/opsmanual/<id>.htm` 都已 404。新站是 `opmanual.immigration.govt.nz`，单页应用，可能需要浏览器抓取或另找可下载版本。这些 SRC 被新西兰规则与参数大量引用，建议单开任务重新登记 URL 与快照。
2. **参数的来源失效**：
   - SRC-335 的 CCSE 指南 PDF（`nationalityCcse*` 参数：25 题、15 题及格）与 CCSE 价格页（85 欧元），以及 SRC-336 的 DELE 价目 PDF，现在都跳转到 cervantes.org 的 2027 年总页；
   - SRC-293、SRC-310 的 USCIS policy alert PDF（美国参数引用）与 SRC-313 的 public charge 更新 PDF 都是 404；
   - SRC-323、SRC-343 的 mjusticia.gob.es PDF 跳到错误页。
   建议后续任务找新地址，并确认数字有没有变。
3. **make-it-in-germany 的两个快照（SRC-420 HTML、SRC-421）本身是人机验证页**，不是政策内容，需要在浏览器里重抓；德国参数引用 SRC-420 时用的是 BAnz 公告，不受影响。
4. 后续规则更新的优先级（见 (a) 表）：SRC-272（OINP 工作经验口径）、SRC-273／278（Quebec PSTQ 法语证明）、SRC-261（IRPR s.10–12.1 的申请完整性条款），然后刷新其余 (a)、(b) 快照，让每周核对回到绿灯。
5. 运行器到 gesetze-im-internet.de、recht.bund.de 连接超时，如果一直如此，可以考虑把这两个站点的核对放到本机定期跑，或者接受这条长期告警。
6. 告警里的 govt.nz 人机验证页和 visa pak PDF 被 Incapsula 拦截，是并行请求后出现的频率限制；如果在运行器上也频繁出现，可以把并行站点数从 6 调小（`checkAll` 的 `concurrency`）。

## 5. 审核修正（review120-1）

### 5.1 做了什么

| PROGRESS | commit | 内容 |
|---|---|---|
| 1564 | `Fix: 来源核对收紧归一化、按编码解码、统一零比较退出码（review120-1）` | 问题 1–5 与风险 1 的脚本修改和单元测试，见下 |
| 1565 | `Docs: 每周核对说明补红灯条件与地址失效告警（review120-1）` | `docs/versioning.md` §2 与 `docs/SOURCES.md` 头部 |
| 1566 | `Docs: 任务 120 报告补审核修正（review120-1）` | 本节 |

- **问题 1（编码）**：HTML 改为严格解码后再比较正文。编码取 HTTP `Content-Type` 头，其次 `<meta charset>`／`<meta http-equiv>`，都没有就按 UTF-8；用 `TextDecoder` 的 `fatal` 模式解码，失败（包括 Node 不认识的编码名）就退回原始字节比较，按 changed 报告并注明原因。本地快照用同一次响应的 `Content-Type` 头。
  - 登记中无法严格按 UTF-8 解码的 HTML 快照有 41 个，其中 40 个能按页面声明的编码解码（如 SRC-112 的 Shift_JIS）。
  - 剩下 1 个（SRC-279 `2026-11-23-ca-pnp-gazette.html`）声明 UTF-8 但字节不合法，只做字节比较，这次原始字节一致。
- **问题 2（生成时间规则）**：
  - 每条规则带 `hosts`，只在确认过的站点生效，并锚定该站点的固定措辞：
    - uscode.house.gov 只认 "The United States Code Online is current through" 和 "Text contains those laws in effect through" 两句；
    - laws-lois.justice.gc.ca 只认紧接 "and last amended on" 的 "Act／Regulations are current to"，以及 "XMLFull／PDFFull Document: … [N KB]"；
    - canada.ca 只认页尾最后一项 "Page details <日期>"；
    - justica.gov.pt 只认 "Notícias da Justiça Atualizado em"；
    - jpn.gov.my 只认 "JPN Malaysia. All Rights Reserved. Last updated:"。
  - sede.mjusticia.gob.es 的服务器时钟改为在 HTML 里去掉 `<span id="date">`、`<span id="hour">` 两个元素，正文里的西语日期与时刻不再受影响。
  - BAMF "Tests bis Prüfungsdatum" 的规则删除：审核指出这是申请人会用到的处理进度。SRC-109 因此回到 changed，而且这一句每周都会变，以后会每周报一次。
- **问题 3（属性）**：
  - 保留 `<ol>` 的 `start`／`type`／`reversed`、`<li value>`，以及 `<a href>` 指向 .pdf／.doc(x)／.xls(x)／.odt／.ods／.rtf／.zip 的链接地址（去掉 `#` 片段，保留查询串，因为 bmi.bund.de 这类地址的版本号在查询串里）。
  - SVG 不再整段去掉，只去掉 `aria-hidden="true"` 的装饰图标；其他 SVG 里的 `<text>` 照常算正文。
  - 指向普通网页的链接地址不比较（会话参数等噪音）。
- **问题 4（人机验证页）**：只按两种情况判定为验证页：
  - 标题是 "Just a moment..."、"Radware Page" 或 "Attention Required! | Cloudflare"；
  - 页面有 Incapsula 或 AWS WAF 的验证脚本或 iframe，且正文为空，或正文只有 "Incapsula incident ID"。

  上一版是在整份响应里任意位置匹配，本机确实出现过误判：govt.nz 的两个正常页面（SRC-234、SRC-239）和 oireachtas.ie 的正常页面都嵌了 Incapsula 脚本，被当成验证页记为告警。这一版这些页面正常比较。
- **问题 5（零比较）**：只要没有任何一条来源完成联网比较（没有 unchanged 也没有 changed）就以退出码 1 结束并输出说明，包括断网、全部被拦截、空登记表、全部是 dynamic。两处文档写明四种红灯条件（内容变化、登记不一致、快照目录缺失、零比较）。
- **风险 1**：
  - 404／410 和 "PDF 地址返回的不是 PDF" 单独列为"地址失效（告警，需要人工重新登记地址）"一组；后者写出跳转目标，没跳转时写"未跳转，可能被拦截或地址已改作网页"。
  - 汇总行改为 `N fetch failed (warning; M retired address)`。
  - 文档写明这一组每次出现都要有人跟进。脚本仍不记跨周状态。
- **风险 2（重试边界，只说明）**：
  - 最多 6 个原始站点并行，同一站点顺序抓取，每次请求超时 120 秒。
  - 连接类错误、超时和 5xx 立即重试一次；2xx 非 200 与 4xx 不重试。
  - 读响应体超时不单独重试（已包含在同一个 120 秒里）。
  - 跳转后的目标站点不受原站点队列限制。
  - User-Agent 写明是核对工具，不带任何个人信息。

### 5.2 测试先失败、后通过

审核给的反例写成 8 个单元测试（全部合成样例）：
- Shift_JIS "一日→二日"，分别按 meta 和 HTTP 头声明；
- 未声明编码的非 UTF-8 字节；
- 西语截止日期与时刻（普通站点、sede.mjusticia 正文）；
- 许可有效期 "current to"（普通站点、laws-lois 正文）；
- 正文里的 "laws in effect through Public Law"；
- 其他站点上的 uscode 截止行；
- BAMF 考试进度；
- `<ol start>`、`<li value>`、SVG `<text>` 里的费用、同名链接换成另一份 PDF；
- 解释验证页的帮助文字加费用改动、嵌了 Incapsula 脚本的正常页面；
- 空登记、全部 dynamic；
- 地址失效分组与跳转目标。

改代码前跑 `vitest run test/check-sources.test.mjs`：8 项新测试全部失败（22 项中 8 失败、14 通过）。改后 22 项全部通过。原有测试按新口径同步：生成时间规则改为带站点 URL，并加了"同样文字在其他站点仍算变化"的断言；PDF 未跳转时的提示文字、汇总行格式、零比较的说明文字也随之更新。

### 5.3 新的分类数字（本机完整运行）

| 版本 | unchanged | changed | register mismatch | fetch failed（其中地址失效） | dynamic | 退出码 |
|---|---|---|---|---|---|---|
| 运行器，改前 | 403 | 271 | — | 296 | 1 | 1 |
| 上一版（commit 1562 后） | 746 | 39 | 0 | 146（未分组） | 40 | 1 |
| 本版 | 746 | 40 | 0 | 145（145） | 40 | 1 |

- changed 回升 1 条：**SRC-109** `2026-11-22-de-bamf-einbuergerung.html`，BAMF 考试评分进度 "Tests bis Prüfungsdatum 10.09.2026 → 18.09.2026"。按审核意见属于官方内容的真实变化，归入 (a)；可能影响：无，规则与参数未引用这一句。其余 39 条与上一版完全相同。
- 收紧后没有出现需要再按来源加的新模板规则。两个原因：
  - 上一版的规则在实际数据里本来只在对应站点命中；
  - 41 个非 UTF-8 快照里 40 个按声明编码能解出同样的正文，剩下 1 个原始字节一致。
- fetch failed 少 1 条：上一版 immigration.govt.nz 的 visa pak 588 PDF 被 Incapsula 拦截一次，这次正常（时有时无的频率限制）。本次 145 条全部是地址失效：
  - immigration.govt.nz 404 137 条；
  - uscis.gov 404 4 条；
  - mjusticia.gob.es PDF 跳到 `/error` 2 条；
  - examenes.cervantes.es PDF 跳到 cervantes.org 总页 2 条。
- 断网（`sandbox-exec` 禁止出站）：`0 unchanged / 0 changed / 0 register mismatch / 931 fetch failed / 40 dynamic`，输出零比较说明，退出码 1。快照目录缺失：一句说明，退出码 1。
- `pnpm lint`、`pnpm typecheck` 退出码 0；`pnpm --filter policy-data test` 45 项通过，退出码 0。

### 5.4 对 §1.3 的更正与补充

- (a) 表的合计：表中 "SRC-077、SRC-078（2 条）、SRC-265、SRC-271" 一行是 5 个快照，按快照数合计为 23 条。审核按行数计为 22。本版加上 SRC-109 后共 24 条。
- SRC-075 一行只是**法案级修订信号**（IRPA 2026-11-03 有修订），s.28 正文未变；列在 (a) 里，是因为"last amended on"按设计保留为变化信号。
- 即使刷新全部 (a)、(b) 快照，SRC-335 的两个 Cervantes HTML（已跳转到 cervantes.org 总页）仍会报 changed，SRC-109 也会每周报 changed；要回到绿灯，还需要给 SRC-335 重新登记地址，并决定 SRC-109 这一句的处理方式（例如改登记不含进度栏的页面）。

## 6. 审核修正（review120-2）：三种结果

### 6.1 做了什么

| PROGRESS | commit | 内容 |
|---|---|---|
| 1567 | `Fix: 来源核对改为 unchanged／changed／markup-only 三种结果（review120-2）` | 按统筹决定改设计，修第 2 轮的 6 个问题和 2 条风险 |
| 1568 | `Docs: 每周核对说明改为三种结果加告警（review120-2）` | `docs/versioning.md` §2 与 `docs/SOURCES.md` 头部 |
| 1569 | `Docs: 任务 120 报告补审核修正（review120-2）` | 本节 |

- **三种结果**：
  - 第一层比字节，文本类快照只统一换行符，一致为 `unchanged`。
  - 字节不同时进第二层，比读者看到的内容（HTML 可见文字；Hansard、书面问答 JSON 的正文字段）：不同为 `changed`（红灯）；相同为 `markup-only`（告警）。
  - `markup-only` 在报告里按站点合并成一行计数，`--markup-details` 列出每个快照。
  - PDF、XML、纯文本和其他 JSON 只有第一层。
  - 被比较规则略去的改动（属性、结构、`ol`／`ul` 互换、表格跨列、链接与锚点、SVG、脚本与数据、站点外壳、时间元素）现在都落在 `markup-only`，不再报 `unchanged`。上一版为补这些漏报而加的"保留 `ol start`、`li value`、文件链接地址"逻辑随之删掉，这些改动都由 `markup-only` 报出。
- **可见文字取整个 `<body>`**：只去掉脚本、样式、SVG、注释、标签、零宽字符，以及不在 `<main>`／`<article>` 内的 `<header>`、`<nav>`、`<footer>`。元素按嵌套配对，没有闭合的元素不去掉。`<main>` 外的标题（SRC-096 的情形）和 `<article>` 内的 `<footer>`、`<header>` 都算正文。
- **"生成时间"规则全部改成元素级**（`renderedElements`，每条限一个站点、一个按 id 或 class 选定的元素），不再对正文做文本匹配：
  - legislation.gov.uk 的 `p.intro`（且文字含 "up to date with all changes known to be in force on or before"）；
  - uscode.house.gov 的 `div#notice-banner`、`span.lawsInEffect`；
  - laws-lois.justice.gc.ca 的 `p#assentedDate`、`span.fileSize`、`dl#wb-dtmd`；
  - canada.ca 的 `dl#wb-dtmd`、`gcds-date-modified`；
  - bamf.de 的 `span.c-meta`；
  - justica.gov.pt 的 `p.Hero_LastModifiedOnDate`；
  - sede.mjusticia.gob.es 的 `div.date-hour`（不再按 `span#date` 删）；
  - jpn.gov.my 的 `div.jpn-visitor-stats`、`span.jpn-last-updated`；
  - 本轮新增 imi.gov.my 的 `p.sfcd-date`：横幅里的服务器时钟，原先在 `<main>` 外，取整个 body 后才出现。

  这些元素里的变化报 `markup-only`。laws-lois 的 "last amended on" 跟随 `p#assentedDate` 一起去掉：法案级修订信号从 changed 降为 markup-only，条文正文的改动仍报 changed。
- **编码**：
  - 旧快照用自己的 BOM 或 `<meta charset>`，新响应用 BOM、HTTP 头、自己的 `<meta charset>`，都没有就按 UTF-8，各自严格解码。
  - 任一方解不了（包括编码名不认识）就按字节比较，不同即 `changed`。
- **人机验证页**：只认两种情况：标题是验证页标题；或者页面加载 Incapsula／AWS WAF 验证脚本或 iframe，且去掉 iframe 后没有任何正文文字。
- **PDF**：只认响应体开头 5 个字节是 `%PDF-`（登记的 223 个 PDF 快照都满足），否则归入"地址失效"告警。
- **风险**：跳转后才返回 404／410 的，在明细里写出最终地址（`fetchFailure`）。登记表没有 SRC 行或没有"一级来源"一节时解析为空，给出零比较说明，不再抛 `TypeError`。

### 6.2 测试先失败、后通过

第 2 轮反例写成 10 个新测试：
- `<main>` 外标题、`<article><footer>`、`<main><header>` 的文字改动 → `changed`；
- 站点外壳改动 → `markup-only`；
- `ol start`、`ol`→`ul`、`li value`、SVG（含 `aria-hidden`）里的费用、表格 `colspan`、文件链接换成另一份 PDF、`#page=7`→`#page=8`、属性、内嵌脚本 → `markup-only`；
- 只差换行符 → `unchanged`；
- 同站正文里的 BAMF 考试日期、美国法典正文引文的 Public Law、正文里的 "current through" 句子、`span#date` 截止日、laws-lois 正文 "current to"、jpn 正文计数、canada.ca 正文 "Page details"、justica 正文日期 → `changed`；
- 各确认元素内的变化 → `markup-only`，同样的元素放到别的站点 → `changed`；
- 旧页 ISO-8859-15 显示 €、新响应 HTTP 头 windows-1252 → `changed`；编码名不认识 → `changed`；
- 正常页面带 Incapsula 脚本和提到 incident ID 的帮助文字，同时费用改动 → `changed`，不是验证页；
- HTML 错误页里提到 `expected %PDF-1.7` → 地址失效；
- 跳转后 404 保留最终地址；
- 空登记表的零比较说明；
- `markup-only` 的分组、汇总与明细开关。

改代码前其中 9 项失败（32 项中 9 失败）。"只差换行符"一项原先就通过，因为旧逻辑把它算作正文一致。

第 1 轮测试的期望按新设计改为 `markup-only`：属性、列表编号、SVG、文件链接，以及 Shift_JIS 同文字不同标记。原有两个按文本短语写的生成时间测试，由元素级测试取代。

`check-sources.test.mjs` 共 30 项，全部通过。

### 6.3 新的分类数字（本机完整运行，`--markup-details`）

| 版本 | unchanged | changed | markup-only | register mismatch | fetch failed（地址失效） | dynamic | 退出码 |
|---|---|---|---|---|---|---|---|
| 运行器，改前 | 403 | 271 | — | — | 296 | 1 | 1 |
| review120-1 版 | 746 | 40 | — | 0 | 145（145） | 40 | 1 |
| 本版 | 408 | 44 | 333 | 0 | 146（145） | 40 | 1 |

- **unchanged 降为 408**：上一版里"字节变了、正文一致"的 338 条，现在都是 `markup-only`。其中多数是原始字节与登记哈希一致（离线比对中为 403 条），其余是只差换行符或本次恰好字节一致的条目。
- **changed 回升 4 条**，都按"宁可多报"保留为红灯：
  - SRC-125 `2026-11-22-pt-pgdlisboa-dr-84-2007-consolidado.html`：旧快照不是 UTF-8，也没有声明编码（meta 只写了 `text/html;`），无法可靠解码，按字节比较；新响应的 HTTP 头是 iso-8859-1。建议后续把快照改为带编码声明的版本，或标 dynamic。
  - SRC-233 `2024-09-19-nz-mfr-cris-immigration-fees.html`、SRC-234 `2026-06-17-nz-mfr-cris-citizenship-fees-2026.html`：regulation.govt.nz 页面多了一条站点横幅（"Having trouble creating a RegRoom account?"），位置在 `<main>` 外、不在 header／nav／footer 里，按可见文字算。属真实但无政策含义的文字变化，(b) 类。
  - SRC-271 `2026-11-23-ca-bc-nominees.html`：WelcomeBC 维护公告（12-01 10–11 时停机），同上。
- 其余 40 条 changed 与上一版完全相同。
- 时间元素规则在本次数据里只把变化挪到 `markup-only`，没有把任何一条 changed 挪走。
- **markup-only 按站点分布**（333 条）：

  | 站点 | 条数 |
  |---|---|
  | www.canada.ca | 65 |
  | www.gov.uk | 44 |
  | www.uscis.gov | 44 |
  | www.irishimmigration.ie | 30 |
  | uscode.house.gov | 28 |
  | www.boe.es | 18 |
  | www.quebec.ca | 15 |
  | immi.homeaffairs.gov.au | 14 |
  | www.govt.nz | 13 |
  | service.berlin.de | 10 |
  | www.imi.gov.my | 7 |
  | mitos.gov.gr | 5 |
  | inclusion.gob.es、enterprise.gov.ie | 各 4 |
  | justica.gov.pt、ontario.ca | 各 3 |
  | hansard-api、laws-lois、gov.ie、bamf.de、bverwg.de、mm2h.gov.my | 各 2 |
  | 其余 14 个站点 | 各 1 |

  这些都是第 1 层字节不同、第 2 层可见文字相同的页面。上一版的分诊（§1.3）已确认，典型差异是 nonce、构建号、缓存参数、统计脚本、站点外壳和时间元素。
- **fetch failed 146**：145 条地址失效与上一版相同；另有 1 条 service.berlin.de（SRC-431）本次跳转次数超限，是站点临时问题。
- 本次耗时约 4 分 27 秒（上一版约 1 分 38 秒）。原因没有单独测：可能是 service.berlin.de 的跳转循环、站点响应慢，或新增的逐页元素扫描。
- 退出码 1：有 44 条 changed。
- `pnpm lint`、`pnpm typecheck` 退出码 0；`pnpm --filter policy-data test` 53 项通过，退出码 0。

### 6.4 建议（范围外）

- SRC-277 的 statcan 表提供完整 CSV 下载，可作为恢复自动核对的候选地址（审核建议，待后续任务核实）。
- markup-only 的条数会长期在 300 条上下（这些站点每次请求都会生成新的 nonce 或构建号），告警本身不让运行变红。建议每次只按站点各抽查一两条，并在刷新 (a)、(b) 快照时一并刷新。

## 7. 审核修正（review120-3）：严格的文字层

### 7.1 做了什么

| PROGRESS | commit | 内容 |
|---|---|---|
| 1570 | `Fix: 来源核对的文字层改为逐段比较全部文本节点（review120-3）` | 第 3 轮 5 个问题与 2 条风险，按统筹的 6 条要求实现 |
| 1571 | `Docs: 每周核对说明改为严格的文字层口径（review120-3）` | `docs/versioning.md` §2 与 `docs/SOURCES.md` 头部 |
| 1572 | `Docs: 任务 120 报告补审核修正（review120-3）` | 本节 |

1. **`unchanged` 只在原始字节完全一致时成立**。字节层的换行符统一删掉：只差 LF／CRLF 的报 `markup-only`。带 BOM 的 UTF-16LE 页面把 `č` 改成 `Ċ`，现在报 `changed`。
2. **文本节点序列**：
   - 取整个文档的全部文本节点，只去掉注释和 `script`、`style`、`noscript`、`template` 的内容；不再按标签剥离 `header`／`nav`／`footer`，也不再取 `<body>` 区段，所以内层第二组 `<body>`／`</body>` 不会截断比较。
   - 在每个标签处分段，各段解码实体、合并段内空白、去首尾空白和零宽字符，丢弃空段，比较这串分段。
   - 文字跨单元格移动（省略 `</td>`／`</tr>` 的表格）、`<header>` 里的标题、SVG 里的文字都报 `changed`。
3. **已登记的动态元素只略过动态部分**：每条规则仍限定一个站点的一个元素，并带一个日期、时间或计数的模式，只在该元素的文本节点里去掉匹配的部分。
   - BAMF `span.c-meta` 只略过 `dd.mm.yyyy`，格式与主题照常比较。
   - laws-lois `p#assentedDate` 只略过 "current to" 后的日期，"last amended on" 后的修订日期报 `changed`（SRC-075 这类法案级修订信号恢复为红灯）。
   - 其余规则同理：legislation.gov.uk 只略过 "on or before" 后的日期；uscode 只略过 "Public Law <号> (<日期>)"；laws-lois 文件大小只略过数字；canada.ca 只略过日期；sede.mjusticia 只略过星期、日期与时刻；imi.gov.my、jpn.gov.my 只略过时钟、计数与日期。
   - 新增 mm2h.gov.my 计数框：`div.details` 且文字含 "Today Visitors :"，只略过数字。原先它靠剥离 `<footer>` 被略过，改严格后每周都会报红；同站其他 `div.details`（联系方式）照常比较。
4. **属性按真正解析的结果匹配**：`attributes()` 依次解析开始标签里的属性，`id`／`class` 只读属性本身；`title="id='assentedDate'"` 不会命中。AWS WAF 的 `awsWafCookieDomainList` 只在 `<script>` 内容里匹配，注释先去掉。人机验证页的"没有正文"按去掉 `<head>` 和 iframe 后的文本节点判断。
5. **登记的哈希缺失或格式错误**（不是 64 位小写十六进制）记为 `register mismatch`。解析器现在列出本地快照列里每个 `` `policy-sources/…` ``，不论后面的哈希是否合规，所以不会静默跳过快照。
6. **站点外壳每周变化的处理**：只按站点、按元素登记（上面的 mm2h），没有恢复按标签剥离。另外登记了一项**站点编码**：
   - www.pgdlisboa.pt 的页面不声明编码，HTTP 头是 iso-8859-1。登记后，两份页面都声明不了编码时按 windows-1252 解码。
   - SRC-125 的两个快照都是这种页面，字节只要有变化就会因"无法确定编码"按字节比较报红（上一版的 dr-84，以及本轮改严格后首次运行时的两个）；按该编码解码后，两份的文字都和快照相同，现在报 `markup-only`。
   - 没有登记编码的站点仍按原规则：不声明、又不是合法 UTF-8，就按字节比较。
   - 本轮没有新标 dynamic。

### 7.2 测试

- **新增 10 个测试**，用的是第 3 轮反例和统筹要求的用例：
  - 只差换行符 → `markup-only`，只有字节一致才 `unchanged`；
  - UTF-16LE `č`→`Ċ` → `changed`；
  - `<header>` 里的标题、内层 `</body>` 之后的文字 → `changed`；
  - 文字跨单元格移动 → `changed`；
  - `span.c-meta` 主题改动 → `changed`、日期改动 → `markup-only`；
  - `p#assentedDate` "current to" → `markup-only`、"last amended on" → `changed`；
  - `title` 属性里的同形文字不命中规则（改费用 → `changed`），`attributes()` 解析结果；
  - 注释里的 AWS WAF 标记不算验证页，`<script>` 里的算；
  - 坏哈希 → 登记不一致，同一行另一份快照照常列出；
  - mm2h 其他 `div.details` → `changed`；
  - 登记站点编码的页面按该编码比较。
- **第 1、2 轮测试的期望改动**：
  - SVG 里的文字由 `markup-only` 改为 `changed`；
  - 站点外壳文字改动由 `markup-only` 改为 `changed`；
  - "只差换行符"由 `unchanged` 改为 `markup-only`；
  - 元素级规则测试改为"只略过动态部分"。
- **先失败、后通过**：把上一版脚本（HEAD）复制到 `<scratchpad>`，补上测试需要的两个导出，用新测试文件跑：37 项中 10 项失败。用新脚本跑：39 项全部通过，含后来补的 mm2h 与站点编码两项。
- `pnpm lint`、`pnpm typecheck` 退出码 0；`pnpm --filter policy-data test` 62 项通过，退出码 0。

### 7.3 新的分类数字（本机完整运行，`--markup-details`）

| 版本 | unchanged | changed | markup-only | register mismatch | fetch failed（地址失效） | dynamic | 退出码 |
|---|---|---|---|---|---|---|---|
| 运行器，改前 | 403 | 271 | — | — | 296 | 1 | 1 |
| review120-1 版 | 746 | 40 | — | 0 | 145（145） | 40 | 1 |
| review120-2 版 | 408 | 44 | 333 | 0 | 146（145） | 40 | 1 |
| 本版 | 405 | 91 | 288 | 0 | 147（145） | 40 | 1 |

changed 由 44 升到 91：新增 48 条，减少 1 条（SRC-125 `2026-11-22-pt-pgdlisboa-dr-84-2007-consolidado.html`，按登记的站点编码解码后文字相同，转为 `markup-only`；同站另一快照原本就是 markup-only）。新增的 48 条按原因：

| 原因 | 条数 | 站点与说明 |
|---|---|---|
| 快照较旧导致的站点外壳文字差异（一次性，刷新快照即可） | 45 | uscode.house.gov 28（各条文页新增面包屑 "Chapter 12 / Subchapter III / Part II"）；quebec.ca 15（页脚 "Gouvernement du Québec"、"Footer navigation \| Québec.ca" 两段文字消失）；bverwg.de 2（导航菜单 "Präsidentin/Präsident" 改为 "Präsident"） |
| 行内标记变化导致文本节点边界移动（严格化的代价） | 1 | boe.es SRC-326 `2026-11-23-es-ley31-2022.html`：两处链接范围调整，"artículo 116 del"、"artículo 117 del" 从前一段移进链接文字，拼接后的文字不变 |
| 正文变化 | 1 | content-api.publishing.service.gov.uk 的 `2026-11-19-govuk-content-api-reference.html`：与 SRC-010 文档页同一次改写（"can’t → cannot"、新增 "Types of content available from this API"、"Before you start" 等小节） |
| 时有时无，未能复现 | 1 | poderjudicial.es SRC-339 `2026-11-23-es-cgpj-estudios.html`：本次报 changed，之后用 curl 和脚本同样的请求头各重抓数次，文字都与快照一致。另一轮运行中 lom.agc.gov.my SRC-502 页面也出现过一次，下一轮又一致。可能是负载均衡下不同节点返回不同版本，暂不登记规则，建议观察 |

- 没有发现"每周都变"的轮播或公告条需要另登记规则：上面 45 条都是一次性改版，刷新快照后不会再报。
- 上一版已有的 regulation.govt.nz 横幅、WelcomeBC 停机公告仍在 changed 里，属于临时公告；撤下后快照仍需刷新。
- 本轮没有新标 dynamic。
- **markup-only 288 条，按站点分布**：

  | 站点 | 条数 |
  |---|---|
  | www.canada.ca | 65 |
  | www.gov.uk | 44 |
  | www.uscis.gov | 44 |
  | www.irishimmigration.ie | 30 |
  | www.boe.es | 17 |
  | immi.homeaffairs.gov.au | 14 |
  | www.govt.nz | 13 |
  | service.berlin.de | 11 |
  | www.imi.gov.my | 7 |
  | mitos.gov.gr | 5 |
  | inclusion.gob.es、enterprise.gov.ie | 各 4 |
  | justica.gov.pt、ontario.ca | 各 3 |
  | hansard-api、laws-lois、gov.ie、bamf.de、pgdlisboa.pt、mm2h.gov.my | 各 2 |
  | 其余 11 个站点 | 各 1 |

  与上一版相比，uscode.house.gov、quebec.ca、bverwg.de 从这张表里移到了 changed（站点外壳文字现在算正文）。
- fetch failed 147：145 条地址失效与上一版相同；另有 www.federalregister.gov 2 条 HTTP 429（限流，SRC-304、SRC-318），上一版是 service.berlin.de 1 条跳转次数超限，这一版那条正常。
- 退出码 1：有 91 条 changed。

### 7.4 对前文的更正

- §6.3 写"上一版里'字节变了、正文一致'的 338 条，现在都是 `markup-only`"不准确。338 是离线比对中 unchanged 的减少量；第 2 轮实际的 markup-only 是 333 条，两轮之间还有响应差异。
- §6.3 写"其余 40 条 changed 与上一版完全相同"，指的是两次运行的 changed 清单（快照名）相同，不代表两次抓到的响应相同。
- SRC-075 的 "last amended on" 在第 2 轮降为 markup-only，本轮恢复为 changed。依据之一：使用 `p#assentedDate` 的 3 份条文快照都有对应的整部法案 XML（SRC-260／261）另行核对；条文页的修订日期变了也应提示去看。

### 7.5 建议（范围外）

- 刷新 uscode.house.gov（28）、quebec.ca（15）、bverwg.de（2）的快照，可一次去掉 45 条一次性红灯。
- 继续观察 SRC-339、SRC-502 是否反复出现；若每周都有，再按站点、按元素登记，或标 dynamic。

## 8. 审核修正（review120-4）

分支已由统筹搬到重建后的 main 之上；本节的提交接在其上，PROGRESS 1573 起。

### 8.1 做了什么

| PROGRESS | commit | 内容 |
|---|---|---|
| 1573 | `Fix: 来源核对保留空单元格位置并收紧两条动态规则（review120-4）` | 问题 1 与风险 1、2 |
| 1574 | `Docs: 任务 120 报告补审核修正（review120-4）` | `docs/versioning.md` §2 一句与本节 |

- **问题 1（空单元格）**：每个 `<td>`／`<th>` 开始标签在文本节点序列里占一个位置，空单元格也算，所以文字移进相邻空单元格报 `changed`。其余位置的空段照旧丢弃，例如空 `<p>` 报 `markup-only`。
- **风险 1（两条动态规则）**：
  - mm2h.gov.my 计数框和 jpn.gov.my 访问统计只略过"整个文本节点就是一个计数"的部分，标签文字（含年份）照常比较。
  - imi.gov.my 时钟只略过真正的英文或马来文星期名（Monday–Sunday、Isnin–Ahad）加英文日期与时刻。
  - 马来文星期是本次完整运行发现的：只认英文星期时，两个马来文页面（SRC-507 `…-permit-masuk-ms.html`、SRC-509 `…-spouse-new-application-ms.html`）的 "Selasa"／"Sabtu" 时钟报了 `changed`，补上后回到 `markup-only`。
- **风险 2**：两项都做了。
  - 实体只解一层：未收录的命名实体保持原样并加内部标记，不会与 `&amp;name;` 解出的字面文字相同；实体表补上 `euro`、`pound`、`copy`、`laquo`、`raquo`。
  - `textarea`、`title` 里的 `<` 按文字处理，不当作标签剥离。
- **测试**：新增 5 个测试，覆盖 SRC-035 那类表格（显式与省略结束标签两种）、mm2h 标签年份与计数、imi 时钟（英文、马来文、伪星期）、`&euro;`／`&amp;euro;`／`€`、`textarea` 与 `title`。改代码前这 5 项都失败，改后全部通过。
- `pnpm lint`、`pnpm typecheck` 退出码 0；`pnpm --filter policy-data test` 67 项通过，退出码 0。

### 8.2 新的分类数字（本机完整运行，`--markup-details`）

本轮运行使用重建后 main 上的登记表，解析出 972 份快照；上一版（§7.3）运行时是 971 份。

| 版本 | unchanged | changed | markup-only | register mismatch | fetch failed（地址失效） | dynamic | 合计 |
|---|---|---|---|---|---|---|---|
| review120-3 版 | 405 | 91 | 288 | 0 | 147（145） | 40 | 971 |
| 本版 | 407 | 93 | 286 | 0 | 146（145） | 40 | 972 |

changed 多 2 条，都是时有时无的差异，不是规则造成的：
- SRC-502 `2026-11-24-my-lom-federal-constitution-page.html` 又出现一次（§7.3 已记）。
- SRC-266 `2026-11-23-ca-police-dubai.html` 本次报 changed，随后用脚本同样的请求头重抓一次，文字与快照一致。

SRC-339 仍在 changed 里，同样时有时无：前一次完整运行没有出现，这一次又出现。其余 90 条与上一版相同。

fetch failed：145 条地址失效不变；另有 imi.gov.my 1 条超时（SRC-506）。上一版的 federalregister.gov 429 本次正常。

### 8.3 对 §7.3 的更正

§7.3 站点分布表的末行写"其余 11 个站点各 1"，按原始输出应为 12 个站点各 1，合计 288，与汇总一致。
