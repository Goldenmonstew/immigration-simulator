# 任务 229 每周来源检查：登记 8 份快照，加 4 条误报规则

依据 2026-12-15 的分拣（定时运行报"内容变化"17 项：A 15、B 2、C 0、D 0）。8 份新快照由统筹归档在私有快照库提交 57e168a。本任务只改公开仓库：没有下载文件，也没改 `policy-sources/`。

## 1. 做了什么

### `Docs: 登记 2026-12-15 分拣确认的 8 份来源快照，SRC-067 定位标题随改版更新（任务 229）`（PROGRESS 3860，`1b6778ab`）

`docs/SOURCES.md` 按 `docs/versioning.md` §2 与任务 220 的写法，改快照文件名、SHA-256、抓取日与登记备注。SHA-256 按 `policy-sources/` 里的实际文件用 `shasum -a 256` 计算。

| SRC | 新快照 | 字节 | SHA-256（前 12 位） | 类别 | 取代 |
|---|---|---:|---|---|---|
| SRC-067 | `2026-12-14-au-immi-citizenship-permanent-resident.html` | 1,430,863 | `672520b9423c` | B | `2026-11-23-au-immi-citizenship-permanent-resident.html` |
| SRC-566 | `2026-12-14-ie-govie-tpts-collection.html` | 343,005 | `4e414eb8be9a` | B | `2026-11-04-ie-govie-tpts-collection.html` |
| SRC-566 | `2026-12-14-ie-tpts-faqs.pdf` | 239,442 | `11508157d00d` | B | 新增一份，原 FAQ、Policy 照旧 |
| SRC-010 | `2026-12-15-govuk-content-api-docs.html` | 26,927 | `89d7ff907224` | A | `2026-12-13-govuk-content-api-docs.html` |
| SRC-326 | `2026-12-15-es-sepe-cuantias.html` | 93,078 | `df3b09dd9da3` | A | `2026-12-13-es-sepe-cuantias.html` |
| SRC-273 | `2026-12-15-ca-quebec-apply.html` | 71,592 | `8e4e63c3b79b` | A | `2026-11-29-ca-quebec-apply.html` |
| SRC-273 | `2026-12-15-ca-quebec-examination.html` | 66,107 | `780f71489551` | A | `2026-11-29-ca-quebec-examination.html` |
| SRC-275 | `2026-12-15-ca-quebec-family-undertaking.html` | 77,124 | `12c83adc0067` | A | `2026-12-01-ca-quebec-family-undertaking.html` |

SRC-067 实际 1,430,863 字节，分拣表 1 记 1,429,351 字节。该站每次抓取相差约 1.5 KB，属正常波动。

**SRC-067（B）。**

- 页面 Last updated 由 17/11/2026 改为 14/12/2026。正文在隐藏字段 `ctl00_PlaceHolderMain_PageSchemaHiddenField_Input` 的 JSON 里，从新旧两份快照的 JSON 取出各级标题与文字比较。
- 居住要求改为一般、特殊、国防服役三种，部长裁量另列。一般居住要求的标题由 "Meet the general residence requirement" 改为 "General residence requirement"。条件改写为 "lived in Australia on a valid visa for the last 4 years"、"held a permanent visa or a Special Category visa (SCV) for the last 12 months"、"spent no more than 12 months outside Australia in the last 4 years, and spent no more than 90 days outside Australia in the last 12 months."，数字与口径不变。
- 登记备注：定位改为 `Residence requirement → General residence requirement`，补"2026-12-14 改版：居住要求分为一般、特殊、国防服役与部长裁量，一般居住要求的数字不变"，并写明此前版本与它的 SHA-256。
- 用 `git grep SRC-067` 找出全部引用，逐一对照新快照的标题：
  - `docs/SOURCES.md` 备注：定位已按上面改。
  - `packages/engine/src/australia-family.ts` 第 1022–1023 行，AU-CIT-police（警方核查及证明）的定位原为 'Gather your documents → Character documents'。新快照里对应的步骤标题是 "Prepare your documents"，小节是 "Good character documents"，下设 Overseas penal clearance certificates、Australian National Police Check 等。定位改为 'Prepare your documents → Good character documents'；说明文字与判断都不变，该小节 44 行文字新旧快照逐字相同。
    - 这处定位不是这次改版才过时的。2026-11-21、2026-11-23 两份旧快照用的也是这两个标题。"Gather your documents" 在页面里只出现在 JSON 中一条关于 461 签证的站点提示（"See Step by Step – Gather your documents."）。
    - 按 brief"对照新快照的标题、只改定位文字"一并改正。
  - `packages/engine/src/australia.ts` 第 986–987 行只写 "(SRC-067)"，没有标题定位，所以不改。SCV 444 与新西兰 189 签证的起算段落仍在 "Calculate your permanent residence" 下。这两行的措辞问题见第 4 节。
  - `apps/web/lib/sources.ts` 第 184 行只有页面地址，未变。`docs/pending-details.md` 的 PD-218 只写 "SRC-067"，不改。

**SRC-566（B）。**

- 专页换成 2026-12-14 版（Last updated 14 December 2026）。标题列、发布日列和备注里的 "Last updated 2026-11-04" 同步改为 2026-12-14。
- 备注写明专页的三处变化：
  - 资格一条改为 "… for six months immediately prior to the opening date for this Scheme i.e. 30 September 2026 …"，向 Policy §4.1(i)（p3）的写法看齐；
  - 删去政策目标一段，换成 SUSI 与免学费资格的说明；
  - 所引 "provided on a Stamp 4 basis"、"Time on the permission will count towards naturalisation"、"The application period will remain open until 30 March 2027" 逐字不变。
- FAQ 更新版另登记为该行的第 4 份快照。URL 列追加 f5849341 地址，备注加映射行 `policy-sources/2026-12-14-ie-tpts-faqs.pdf` → `https://assets.gov.ie/static/documents/f5849341/Temporary_Protection_Transition_Scheme_Policy.pdf`。备注写明三点：专页"Policy"文件位现链到这份 FAQ 更新版；与原 FAQ 相比只有 p14 一处措辞改动；政策原件仍在 c46b252f 原地址。
- 原 FAQ（299fddc3）、Policy（c46b252f）两份快照照旧登记受检。Policy 一行补"2026-12-14 起专页不再链出政策原件，原地址仍返回这份文件，照旧受检"。
- 项目引用的定位（FAQ p9；Policy §9.1 p13、§§11.1–11.2 p14）不变。新 FAQ 的 p9 与原 FAQ 逐字相同。

**A 类刷新。** 抓取日列追加"2026-12-15 刷新…"，备注写明刷新原因与此前版本：

- SRC-010 首页：导语一句改写，含义未变；导语新增 JSON 链接，"What you can do"、"What you cannot do" 两节去掉 JSON、GOV.UK 链接。
- SRC-326 SEPE 页：菜单 "Contratos de trabajo" 下新增 "Modalidades de contratos"。
- SRC-273 Applying 与 Examination 两页："Pouvoir de dérogation" 附件大小标注由 501 Kb 改为 607 Kb，Applying 一处、Examination 两处。
- SRC-275 配偶担保承诺页：审理进度日由 11 月 1 日改为 11 月 4 日。

**不刷新：** SRC-010 reference 页与 SRC-426（暂缓）；SRC-247、SRC-269、SRC-271（临时横幅）；SRC-339（无需处理）。

**基线：** `pnpm baselines:update` 更新了 14 项网页基线。全部是澳大利亚的，全部来自 AU-CIT-police 的定位文字，见下面的"基线差异"。

### `Fix: 来源检查加 Oireachtas XML、ISD 续期页日期、LOM 页脚分隔符、魁省成就清单大小四条误报规则（任务 229）`（3861，`bf50f6db`）

`packages/policy-data/scripts/check-sources.mjs` 加入分拣表 2 的 R8、R9、R10、R5b，写法与现有 `renderedElements` 规则一致。R6 按 brief 不做。

- **R8**：data.oireachtas.ie 的 XML。
  - `normalizerFor` 对地址以 `https://data.oireachtas.ie/` 开头的 `.xml` 快照返回 `normalizedBody`，只比较文字节点。FRBRdate、eId 等属性的变化为 markup-only。
  - 问答文字、`<from>` 里的发言人和标题照常比较；其他 XML 仍只按字节比较。
  - 该站登记的 XML 共 8 份：SRC-568 三份、SRC-590 两份、SRC-684 一份、SRC-732 两份。
- **R9**：www.irishimmigration.ie 的续期页。
  - `table#tablepress-19` 里只由 dd/mm/yy 组成的单元格文字。
  - 全文恰为 "We are currently processing resubmitted applications received from dd/mm/yyyy." 的 `strong` 里的日期。
  - 类别名和其他段落照常比较。表 id 一变规则就不再生效，页面会重新报变。
- **R10**：lom.agc.gov.my 的 `div.copyright-links` 里只由竖线组成的文字节点。
- **R5b**：魁省 `a` 规则的被链 PDF 由单个常量改为集合 `quebecCheckedPdfs`，加入成就清单 `LIS_PSTQ_Accomplissements_exceptionnels.pdf`。这份 PDF 即 SRC-273l，单独按字节受检。规则仍只抹 `span.infoFichier` 里的大小数字。
- `packages/policy-data/test/check-sources.test.mjs` 每条一正一反，共 8 个测试。
  - 正例为 markup-only：
    - R5b：大小 83→241 Kb；
    - R8：发布日期与 eId 换号；
    - R9：表内提交日与补件队列日期；
    - R10：分隔符 `||`→`|`。
  - 反例要报 changed，分两类：
    - 同时改了正文其他文字：链接文字、答复文字、"14 days"、类别名、单元格改成非日期文字、补件句改词、页脚链接文字、竖线以外的分隔符；
    - 落在规则范围外：未单独受检的附件、其他表 id、其他 class、其他站点、其他 XML 地址。

### `Docs: 任务 229 报告`（3862，`69524c60`）

本报告与 PROGRESS 3860–3862。

### `Docs: 比较层说明补 Oireachtas XML 与 GOV.UK Content API JSON（任务 229）`（3863，本提交）

第 1 轮审核风险 1：比较层的说明落后于脚本。

- 改了三处：`docs/versioning.md` §2 第 2 层那句、结果表 `changed` 一行的括号，以及 `docs/SOURCES.md` 页首的同义句。
- 做第二层比较的来源补上两类：data.oireachtas.ie 的 XML（只比文字节点，R8）和 GOV.UK Content API 的 JSON（`govukContentBody`，任务 218 起）。
- 只按字节比较的清单里，"XML" 改为"其他 XML"。
- 本报告同步：第 4 节第 1 条改为已修正，删去第 3 节相应一条。

### 分拣 17 项的去向

编号对应分拣文件"总表"的行号。

| 处理 | 项数 | 分拣总表编号 |
|---|---:|---|
| 刷新快照（8 份） | 7 | #1 SRC-067；#2 SRC-566（专页与 FAQ 更新版）；#3–4 SRC-273 Applying、Examination；#8 SRC-010 首页；#10 SRC-326；#13 SRC-275 配偶页 |
| 规则消除误报 | 4 | #5 SRC-384（R9）；#6 SRC-502（R10）；#12 SRC-590（R8）；#14 SRC-273 invitations（R5b） |
| 暂缓刷新 | 2 | #9 SRC-010 reference；#11 SRC-426 |
| 等临时公告撤下 | 3 | #15 SRC-269；#16 SRC-247；#17 SRC-271 |
| 无需处理 | 1 | #7 SRC-339 |
| 合计 | 17 | |

### 基线差异（按用例）

只有 AU-CIT-police 一条引用的定位文字变了，共 14 项基线指纹变化：

- `apps/web/test/__snapshots__/source-page-links.test.ts.snap`，2 项：
  - `au keeps the origin/main assessment output`：6 个用例的结果指纹都变，即模拟日 2025-11-21、2026-12-02、2027-07-01 各配 en、zh-CN。
  - `baseline au / source link targets`：数量仍为 367，指纹变。
- `apps/web/test/__snapshots__/australia-task162-compat.test.ts.snap`、`australia-task173-compat.test.ts.snap`，各 6 项：
  - 用例：old cutoff across all pathways、day after old cutoff across all pathways、missing fee answers on verification day、legacy unversioned Australia form、citizenship with no recorded prior test、citizenship reapplication after a recorded test。
  - direct、legacy、saved、shared 四个指纹都变。这些用例的结果都含入籍路径的 AU-CIT-police。
- 其余基线都没变：其他国家、`baseline au / old draft and share assessment / au`、引擎 bilingual、游戏内容包。
- 归因：把 `australia-family.ts` 的定位临时改回旧文字，其余改动保留，跑 `pnpm --filter web exec vitest run compat.test source-page-links.test.ts`，473 项全部通过；换回新文字后，恰好这 14 项变化。

## 2. 怎么验证的

**快照与登记（本地）。**

- 8 个文件的大小与 SHA-256 逐份核对（`shasum -a 256`），与登记一致；除 SRC-067 外，大小与分拣表 1 相同。
- `<scratchpad>/t229-impl/register-check.mjs` 用分支的 `parseRegister` 解析登记表，与 HEAD 的完整映射比较：
  - 只有 7 份替换、1 份新增（SRC-566 FAQ 更新版 → f5849341 地址），其余 1,154 条不变；
  - SRC-010、067、273、275、326、566 共 33 条的文件与 SHA-256 都一致。
- SRC-067：用 `<scratchpad>/t229-impl/schema.mjs` 取两份快照隐藏字段 JSON 的标题与文字比较，结果见第 1 节。
- SRC-566：
  - `pdfinfo` 显示新 FAQ 17 页，修改日 2026-12-14。
  - `pdftotext -layout -f N -l N` 逐页与原 FAQ 比较，只有 p14 不同；p9 "How long will my permission last…" 与 p15 相同。
  - Policy p3 §4.1(i) 写 "… immediately prior to the opening date for this Scheme i.e. 30 September 2026"，与专页的新写法一致。
  - 专页 118 个文字节点里只有三处变化：Last updated、资格一条、政策目标一段。FAQ 链接仍为 299fddc3，"Policy"链接改为 f5849341。
- 其余 A 类做了文字节点比较，变化与分拣所述一致：
  - SRC-010 首页：导语与链接合并；
  - SRC-326：多一个菜单项；
  - SRC-273：Applying 一处、Examination 两处大小标注；
  - SRC-275：配偶页进度日。

**联网核对。**

- 时间与方法：2026-12-15 08:42–08:44Z，脚本 `<scratchpad>/t229-impl/verify.mjs`。它导入分支的 `parseRegister` 与 `checkEntry`；同站串行、间隔 2 秒，不同站并行；UA 与检查脚本相同。
- 范围：brief 列出的 SRC-010、067、273、275、326、384、502、566、590，加暂缓项 SRC-426，共 43 个快照。

| 结果 | 个数 | 快照 |
|---|---:|---|
| unchanged | 15 | SRC-010 首页（新）；SRC-273 Applying、Examination（新）、三份 PDF；SRC-275 配偶页（新）、承诺书 PDF；SRC-566 专页（新）、FAQ 更新版（新）、原 FAQ、原 Policy；SRC-590 PQ 782；SRC-426 两份 |
| markup-only | 25 | SRC-067（新）；SRC-326 SEPE 页（新）、Ley 31/2022；SRC-590 PQ 385（R8）；SRC-384 续期页（R9）及另两页；SRC-502 宪法页（R10）；SRC-273 invitations（R5b）及另 6 页；SRC-275 其余 10 页 |
| changed | 2 | SRC-010 reference、SRC-426 BMAS 页（暂缓项） |
| dynamic | 1 | SRC-502 加密 JSON |

- 刷新过的 8 份：6 份 unchanged，2 份 markup-only（SRC-067、SRC-326 SEPE 页）。
- 采纳规则的 4 份都是 markup-only。
- 两个暂缓项仍报变，08:45Z 按文字节点核对，差别仍只是已知的两处：
  - SRC-010 reference：只差 Rate limiting 一句里的 `<%= data.api_names.content %>`；
  - SRC-426：只差 "01. Juli 2026" → "01. July 2026"。
- SRC-566 原 FAQ、Policy 的地址仍返回登记的快照（unchanged）。

**规则前后对比。**

- 方法：用 `<scratchpad>/t229-impl/rules-ab.mjs` 取同一份现网字节，分别用 HEAD 版脚本和分支脚本比较（08:43–08:44Z）。
- 结果：
  - R8，SRC-590 PQ 385：changed → markup-only。
  - R9，SRC-384 续期页：changed → markup-only。
  - R5b，SRC-273 invitations：changed → markup-only。
  - R10，SRC-502 抓 6 次、间隔 6 秒：双竖线版本 2 次（41,040 B），前后都是 markup-only；单竖线版本 4 次（41,034 B），changed → markup-only。

**测试。**

- `pnpm --filter @uk-immigration/policy-data exec vitest run test/check-sources.test.mjs`：61 项通过，其中新增 8 项。
- 反证：把新测试文件放到 `<scratchpad>`，对 HEAD 版脚本运行：
  - 4 个正例都失败（结果为 changed），4 个反例都通过；
  - 另有 review166-2 失败，原因是 scratch 位置读不到 `docs/SOURCES.md`，与本任务无关。

**门禁。** `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && VITEST_MAX_WORKERS=4 pnpm test && pnpm --filter web build`，退出码 0：

- lint、typecheck 通过；
- 测试全部通过：error-report 3、policy-data 86、engine 8,170（跳过 1）、game 1,633、web 5,317、scripts 34；
- web build 生成 96 页。

**其他。**

- `npx prettier --check` 检查 3 个改动的代码与测试文件，通过。
- `git diff --check` 通过。
- `node scripts/check-sensitive.mjs --all` 退出码 0。
- 提交都经 pre-commit 与 commit-msg hook 检查。

**第 1 轮审核修正（只改文档）。** 按统筹要求没有重跑全量门禁。

- `pnpm exec prettier --check docs/versioning.md docs/SOURCES.md` 通过。不过 `.prettierignore` 含 `docs/`，`prettier --file-info` 显示这两个文件被忽略，这项检查实际跳过了它们。
- `git diff --check` 通过；`changed` 一行仍是三列。

## 3. 没做或没验证的

- 统筹的步骤没做：没有推送、没开 PR、没跑 e2e。
- 没在浏览器里看结果页。AU-CIT-police 的出处定位文字变了，留给统筹视觉验收。
- 按 brief 不做的：
  - R6（魁省担保进度日）不做，SRC-275 配偶页直接刷新；
  - 暂缓与等待项不刷新：SRC-010 reference、SRC-426、SRC-247、SRC-269、SRC-271；SRC-339 无需处理。
- 联网核对只覆盖 brief 列出的条目与 SRC-426，没跑全量检查。
  - R5b 也作用于 SRC-273 requirements 与 SRC-278 req-fr 两页，它们的快照与现网大小标注都已是 241 Kb／241 Ko。
  - requirements 本次为 markup-only；SRC-278 req-fr 未联网核对。
- 没下载文件，没改 `policy-sources/`。

## 4. 发现与建议（范围外，不实现）

1. 比较层说明落后于脚本：已在本任务修正（见第 1 节"比较层说明"一次提交）。`docs/versioning.md` §2 与 `docs/SOURCES.md` 页首原写 XML 只按字节比较，JSON 也只列出 Hansard 与书面问答会比较文字。实际上，R8 之后 data.oireachtas.ie 的 XML 也比较文字节点；任务 218 起 GOV.UK Content API 的 JSON 也有第二层比较（`govukContentBody`）。
2. AU-CIT-police 的旧定位与 11-21、11-23、12-14 三份快照都不符，已在第 1 节改正。其他澳大利亚页面的定位是否也有类似的旧标题，没有普查。immi.homeaffairs.gov.au 的标题在隐藏字段 JSON 里，普查要从那里取。
3. R9 依赖 TablePress 表 id `tablepress-19`。ISD 换表时页面会重新报变（安全方向），届时按新 id 改规则，或刷新快照。
4. SRC-566 的 f5849341 地址是官方挂错的 FAQ 更新版，文件名仍是 Policy。官方改正后（换回政策文件或撤下），这份快照会报变或进入"地址失效"，届时更新登记。FAQ 链接位（299fddc3）也可能换成更新版。
5. 分拣"发现与建议"第 1–8 条，转述要点：
   1. immi.homeaffairs.gov.au 的正文在隐藏字段 JSON 里，`normalizedHtml` 只比到页头页尾和 Last updated。
      - 建议把 JSON 里的文字纳入比较；至少分拣时遇到该站 Last updated 变化，要进 JSON 看正文。
      - 分拣核对了该站 16 份快照，目前只有 SRC-067 有变化。
   2. `packages/engine/src/australia.ts` 第 986–987 行的未检查项把特殊居住要求（s22A–22C）归在部长裁量下，也没提国防服役要求（s23）。可以另行把措辞改准，不涉及规则语义。
   3. SRC-566 专页的"Policy"位链到了 FAQ 更新版，政策原件不再从专页链出。FAQ 更新版 p14 有重复词，官方可能再改。
   4. 魁省 GPI 在分节改版：12-10 改了 PSTQ 3.9 节，12-11 改了第 4.1 节。quebec.ca 各页链到 GPI 的附件大小标注会陆续变化，还可能带出其他快照报变。
   5. SRC-010 文档站近三次检查每次都有改动。若下周仍在改，可考虑把首页快照标 `dynamic`，只保留 reference 页（10 req/s）联网比较。
   6. 手动运行比定时运行多出的抓取失败是一时性的，不需处理。涉及 gesetze-im-internet.de、verwaltungsvorschriften-im-internet.de、tribunalconstitucional.pt 三站。
   7. 两次运行对同一快照结论不同时（如 SRC-339、SRC-502），以逐项复核为准。
   8. 下次运行预计仍会出现：
      - 待撤横幅：SRC-247、SRC-269、SRC-271；
      - 暂缓项：SRC-010 reference、SRC-426，视站点是否修复。

      SRC-384、SRC-590、SRC-502 已由本次的规则消除。
