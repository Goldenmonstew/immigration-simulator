# 任务 216 报告：每周来源检查发现的变化——新快照登记、新西兰 RV2.5、登记表修正、减少误报

分支 `fable/216-source-refresh`（从 origin/main `b1b63622` 建）。输入为统筹的分拣结论与 2026-12-11 归档的 19 份新快照（私有快照库，只读）；本任务没有下载任何文件，也没有改动 `policy-sources/`。英国 HC 791 相关来源（SRC-004 等 26 项）归任务 215，未处理。

## 1. 做了什么（按 commit 列）

### `a7dfab04` Feat：新西兰永居投资与经营承诺按 RV2.5 2026-11-30 版加获批日界限与暂停日（PROGRESS 3130）

- 来源：SRC-072、SRC-676 改指新快照 `2026-11-30-nz-opmanual-30505.html`（Effective 30/11/2026，14,832 字节，sha256 `f7fd197d…`），旧快照列为此前版本；SRC-676 快照列补 `policy-sources/` 前缀并新增登记备注一节。SRC-072 备注写明改动：RV2.5 Note 把 Active Investor Plus 列入 RV2.10，并写明 RV2.5.10（投资）与 RV2.5.15（经营）"are suspended from 30 May 2027"；RV2.5.10(a)(ii)、RV2.5.15(a) 加 "before 30 November 2026"；RV2.5.10(a)(i) 未加；金额与月数、百分比未变。SRC-071 备注补 p90 `s72(1)`、p35 `s4`。
- 参数（`packages/policy-data/src/parameters/new-zealand-2026-11.ts` 的 `nzResidentParameters`）：
  - `commitmentApprovedBefore = '2026-11-30'`，SRC-072 `RV2.5.10(a)(ii); RV2.5.15(a)`；
  - `commitmentSuspendedFrom = '2027-05-30'`，SRC-072 `RV2.5 Note`，SRC-071 `s72(1); s4 residence class visa`。
- 引擎（`packages/engine/src/new-zealand-resident.ts` 的 `commitmentMet()`）：
  - `investment`、`business` 要求居民签证获批日（`residentVisa.granted`）早于 2026-11-30；缺获批日为 UNKNOWN；
  - `investment`、`legacy-investment`、`business` 在递交日（模拟日）不早于 2027-05-30 时为不满足；`legacy-investment`（RV2.5.10(a)(i)）不受获批日限制；
  - NZ-P2-2 的来源加上述三条定位，中英文说明末尾写出两个日期与"此前递交的按递交时的条文审理"。
- 试点 NZ-PRV 的未核对项（`packages/engine/src/new-zealand.ts`，triage 所指 358–359 行）中英文写出两个日期，日期取自参数。
- **与任务说明不同的取舍（统筹已在第 1 轮认可，残留歧义见文末 PD-660）**：任务说明要求"暂停按递交日还是决定日算原文没写，跨越 2027-05-30 的情形输出 UNKNOWN 并登记 PD"。核对已归档的 SRC-071（Immigration Act 2009，2026-07-10 版全文 PDF）后发现 p90 `s72(1)` 规定居民类签证申请的决定须按递交时适用的 residence instructions 作出，p35 `s4` 的 residence class visa 包括永久居民签证。据此，2027-05-30 前递交的申请按暂停前的条文审理，该日及以后递交的不能再用这两种方式，不存在"递交在前、决定在后"无法判断的情形。因此按递交日实现，没有输出该项 UNKNOWN，也没有登记 PD（PD-660–669 未使用）。若统筹仍要求按 UNKNOWN 处理，只需把 `commitmentMet()` 中 `available` 的判断改为三值即可。
- 获批日的读法：原文写 "approved a resident visa"，引擎用已有输入 `residentVisa.granted`（任务说明指定）。旧草稿或问卷缺获批日时，投资、经营为 UNKNOWN；网页问卷中获批日是必填项，缺获批日的本机草稿与链接本来就不评估（测试已覆盖）。
- 测试：
  - `packages/engine/test/new-zealand-resident.test.ts` 新增 4 项：获批日 2026-11-29／2026-11-30 前后（投资、经营；旧商业投资不受限）；递交日 2027-05-29／2027-05-30 前后（三种方式，且不带 PD）；缺获批日为 UNKNOWN；中英文说明、来源定位与试点未核对项文字。
  - `apps/web/test/new-zealand-questionnaire.test.tsx` 新增 7 项：投资、经营各 3 种情形（获批日前、获批日后、暂停日起），分别用本机草稿、`#s`、`#draft`（结果页与对比页两种读法）回读，中英文结果一致；缺获批日的旧草稿不被评估、引擎给 UNKNOWN。
- 基线：`pnpm baselines:update` 后只有新西兰的基线变化（`new-zealand-compat.test.ts.snap`，`source-page-links.test.ts.snap` 的 nz 两项）。

### `917d6b70` Docs：登记每周来源检查 B 类来源的新快照（PROGRESS 3131）

19 项 B 类（不含未归档的 SRC-271）共 18 个文件，逐项在登记行换文件名与 sha256、抓取日加 2026-12-11，在登记备注写版本日、字节数、改动摘要与此前版本：

| SRC | 新快照（版本） | 改动 | 核对结论 |
|---|---|---|---|
| SRC-452 | `2026-11-16-jp-egov-landing-criteria.xml`（令和8年法務省令第52号版） | 只改「医療」项的职业清单与招聘机构，加附則 | 所引経営・管理、家族滞在、留学未变；与 SRC-742 备注表同一文件 |
| SRC-440 | `2026-11-16-jp-egov-nyukanho-sekokisoku-current.xml`（第52号版；URL 改为该版本） | 別表代理人「医療」机构范围、附則第1–3条、样式附件 | 第22、24、25、29条の4、別表第2 未变 |
| SRC-556 | `2027-04-01-…-r7-45-incl-r8-52.xml`、`2026-12-11-…-revisions.json` | 同一 2027-04-01 版重新生成并入第52号；修订列表新增第52号 | 別表第二 在留期間未变 |
| SRC-082 | `2026-12-07-us-forms-file-online.html` | 小节改名、I-765 新增 (c)(5)、(c)(9) | N-400、I-485、I-751 在线递交与 I-829 纸质未变 |
| SRC-244 | `2026-11-24-nz-opmanual-78333.html`、`2026-12-07-nz-opmanual-89938.html` | BN6 增"真实打算变现并投向认可投资"；BN7.10 增 Build-to-Rent 自住排除与暂停认可 | NZ-P9-1、NZ-P9-1-FUNDS 由用户确认，金额档位未变 |
| SRC-245 | `2026-11-24-nz-opmanual-88546.html` | BD2.25 增自雇按 BD9.60 定义 | 三年经验未变 |
| SRC-272 | `2026-12-04-ca-ontario-updates.html` | 新增 2026-12-01 三轮邀请 | 所引 August 4 条目未变，不建模单轮邀请 |
| SRC-045 | `2026-12-11-life-in-the-uk-test-booking.html` | 证件清单删去 BRP／BRC | 费用、提前天数、题量未变；未建模证件 |
| SRC-116、SRC-706 | `2026-12-11-jp-isa-immigration-qa.html` | 新增 Q85，Q10 措辞 | Q41、Q53、Q57–Q61 未变 |
| SRC-239 | `2026-12-11-nz-govt-health-eligibility.html`（URL 改为跳转后地址） | govt.nz 公费医疗页改写 | 本项目只引 A4 条文 |
| SRC-273 | `2026-12-08-ca-quebec-requirements.html`、`2026-12-09-ca-quebec-achievements.pdf` | 措辞改写；成就清单增一项 | 实质要求未变；CA-R68 未枚举清单 |
| SRC-278 | `2026-12-07-ca-quebec-req-fr.html` | 法文页措辞改写 | 实质要求未变 |
| SRC-384 | `2026-12-11-ie-registration-first.html`、`2026-12-11-ie-registration-renew.html` | 博士毕业生家属；续期页结构与出行通知 | 所引首次登记段、12 周、€300 未变 |
| SRC-389 | `2026-12-11-ie-eu-rights.html` | 复核程序改写 | 所引三段未变 |

triage 对上述各项"不影响模型"的结论经对照成立：用 `check-sources.mjs` 的同一读法逐份比较新旧快照的可见文字（e-Gov XML 只比 `law_full_text`，PDF 用 `pdftotext -layout`），并对照各 SRC 在 `packages/policy-data`、`packages/engine` 的引用定位，没有发现影响已建模内容的改动，没有改规则或参数。

### `cce6109e` Docs：修正来源登记表的地址对应、撤下与无法核对的来源（PROGRESS 3132）

- SRC-724、725、741、742、760、761：URL 列改为 e-Gov API 地址在前、法令页面移入括号（与 SRC-440、452 的写法相同），XML 快照对应 `law_data` 地址，SRC-724 的修订列表 JSON 对应 `law_revisions` 地址；SRC-724 备注写明原因。
- SRC-805：在登记备注写两份快照各自对应的地址；2021-04-16 版取自 Internet Archive，官方地址现返回 2022-10-07 版，该份标为 dynamic。
- SRC-807 第二份（`001346698.pdf`）、SRC-673（`001356541.pdf`）：写明 2026-12-11 核对官方已撤下（HTTP 404）、无替代地址、沿用本地快照，相应快照标为 dynamic。SRC-673 被 PD-540、PD-593、PD-605 等引用的规则结论不变（统筹决定：继续以已归档的官方原件为依据，不改用第三方存档）。
- SRC-677、678、679：快照列补 `policy-sources/` 前缀，每周检查开始收录（本次三份均为 unchanged）。
- SRC-085：URL 改为跳转后的地址，备注保留原地址；网页来源链接 `apps/web/lib/sources.ts` 同步，西班牙来源链接基线（count 不变，只有 hash）重算。
- SRC-460：标为 dynamic（站点把直接链接一律跳到"请从首页进入"的说明页）。

### `f869cd88` Fix：每周来源检查略过 USCIS 手册、爱尔兰法规目录的更新日期与马来文页头时钟（PROGRESS 3133）

只改 `renderedElements`：

- www.imi.gov.my 页头时钟规则加马来文月份（Januari … Disember）。
- www.uscis.gov `span.current-date__value`：Policy Manual 页首 "Current as of" 后的日期。
- www.irishstatutebook.ie 含 "Updated to" 的 `div.outline-lead`：日期与括号里的 Act／S.I. 编号；同页另一个 `div.outline-lead`（法案自身名称与编号）照常比较。
- `packages/policy-data/test/check-sources.test.mjs`：马来文月份、两条新规则各自的正反例（标签、正文、同类文字在其他元素、其他站点仍为 changed）。
- uscode.house.gov 文字节点重新切分的问题未处理（见第 3 节）。

### 本报告（PROGRESS 3134）

随最后一个 commit 提交。

## 2. 怎么验证的

- 完整门禁两次，退出码均为 0：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && VITEST_MAX_WORKERS=4 pnpm test && pnpm --filter web build`。第一次在新西兰改动之后（第 1 个 commit 之前），第二次在全部改动之后（第 4 个 commit 之前）。第 2、3 个 commit 只改登记表与来源链接，提交前另跑了 policy-data 全部测试和读取登记表的 web、engine 测试（`source-page-links`、`policy-page`、`canada`、`spain-full`、`canada-*-full`、`malaysia-full`、`golden`）。第二次结果：engine 7,724 项通过、1 项跳过；web 4,936 项；game 1,632 项；policy-data 71 项；error-report 3 项；仓库脚本 34 项；web 构建生成 96 个静态页面。
- `pnpm baselines:update` 两次。只有本任务能解释的基线变化：新西兰 compat 与来源链接（第 1 个 commit），西班牙来源链接 hash（第 3 个 commit，SRC-085 地址）。
- 新西兰差分：临时把 `apps/web/test/baseline.ts` 的 `fingerprint` 输入写到 `<scratchpad>`，分别用 origin/main 的三个新西兰源文件与本分支运行 `new-zealand-compat.test.ts`、`source-page-links.test.ts`（之后已恢复原文件）。210 个基线值中 120 个相同，89 个只差 NZ-P2-2 新增的说明文字、来源和试点未核对项文字，1 个是来源链接目标清单（新增 3 个目标）。**所有新西兰旧草稿、分享链接、游戏存档与改期用例的路径状态、检查项状态、最早日期与 PD 都没有变化**；现有 fixtures 没有投资、经营承诺的用例，engine 的 golden 与双语快照不含新西兰。
- 每周来源检查（本工作目录只读运行 `node packages/policy-data/scripts/check-sources.mjs --markup-details`，两次都在 2026-12-11 本机）：
  - 改动前：`Summary: 618 unchanged / 158 changed / 295 markup-only (warning) / 1 register mismatch / 28 fetch failed (warning; 3 retired address) / 51 dynamic`
  - 改动后：`Summary: 643 unchanged / 96 changed / 339 markup-only (warning) / 0 register mismatch / 22 fetch failed (warning; 0 retired address) / 55 dynamic`
  - 本任务登记的快照：30505（SRC-072、SRC-676）、e-Gov 4 份、NZ 3 份、Q&A、魁省 3 份，以及 SRC-677–679、SRC-724–761 的 7 份、SRC-805 现行版均为 unchanged。SRC-082、045、239、272、384（两份）、389 的新快照为 markup-only：正文一致，这些站点（www.uscis.gov、www.gov.uk、www.govt.nz、www.ontario.ca、www.irishimmigration.ie）每次请求的标记都不同（如 gov.uk 的 `nonce`、govt.nz 的 Incapsula 脚本参数），同站其他快照也都是 markup-only，字节一致做不到。
  - 三类误报：USCIS Policy Manual 36 页中 28 页变为 markup-only，irishstatutebook.ie 5 页、imi.gov.my 马来文 2 页全部变为 markup-only。
  - 登记不一致（SRC-805）与 3 条地址失效（SRC-460、673、807）消失，后三者转为 dynamic，dynamic 由 51 变为 55。
- 本地一致性：用 `parseRegister` 核对登记表全部 1,155 个快照，文件都存在、sha256 一致，每个非 dynamic 快照都有 URL。新快照的 sha256 与字节数和统筹给的清单逐一相符。

## 3. 没做或没验证的

- SRC-271（加拿大 IRCC 中央受理页）今天抓取失败，未归档，未登记，仍报 changed。
- 改动后仍为 changed 的 96 项及原因：
  - 26 项英国 Immigration Rules（SRC-004、005、008、014、015、017–029、034×2、035×2、051、053、715、791），归任务 215。
  - 27 项 uscode.house.gov 条文页：注释里的链接被去掉、文字节点重新切分，逐词相同；任务说明要求不处理，需另行评估。
  - 8 项 USCIS Policy Manual 页（SRC-081 v1-b-ch6；SRC-290 v12-g-ch2；SRC-309 v7-a-ch6、v7-a-ch8；SRC-310 v7-a-ch10；SRC-314 v7-m-ch2、v7-m-ch3；SRC-315 v12-i-ch3）："Current as of" 已略过，剩下的差异是侧栏 Volume 1 Part A 改名（"Secure Identity Documents" → "Secure Documents"），正文相同，需刷新快照。
  - 32 项分拣为 A 类、未刷新快照：SRC-010×2、085（只有更新日期；地址已改）、109×2、229、236、269、271 的 BC 页、273 的 french 与 invitations、277、278 的 french-fr、295 的 SSS 页、307 的 I-526 说明 PDF、326、335、364、376、397、414、416、418、419、426–431、502、809。
  - SRC-271 的 CIO 页（B 类，未归档，见上）。
  - 今天新出现、不在分拣清单里的 2 项：SRC-266（迪拜警方页本次返回英文版，快照为阿拉伯文版，同一地址按请求返回不同语言；分拣时与快照一致）；SRC-339（cgpj 站点导航中 "Publicaciones" 与 "Normativa y jurisprudencia" 两项对调）。两项都是在内存里比较可见文字得出的，没有保存页面。
- 抓取失败 22 项（laws-lois TLS、ecfr 503、make-it-in-germany 人机验证、bverwg 403、ird 503、jpn TLS、web.archive.org 429、govinfo 超时、aima TLS），与本任务无关；分拣中的 D 类 SRC-247、SRC-435 今天仍无法比较。
- 没有在浏览器里做视觉验收（新西兰只改结果说明文字，没有改版面）；没有跑 e2e；没有 push、没有开 PR，按约定交统筹。
- 没有新增 SRC；第 1 轮审核后登记了 PD-660、PD-661（见文末）。

## 4. 发现与建议（范围外，没有实现）

1. 新西兰暂停日的取舍：见第 1 节，按 SRC-071 `s72(1)` 以递交日判断（第 1 轮已认可，并登记 PD-660）。
2. 多张居民签证：RV2.5.15(a) 写的是 "approved a resident visa under any category, before 30 November 2026"。引擎只有一张居民签证的获批日（`residentVisa.granted`）。凭澳大利亚身份每次到埠获发居民签证的人，以及按 RV4 重新获签的人，若在问卷里填的是最近一张签证的获批日，可能在其实有更早获批的居民签证时被判不满足；测试与问卷提示目前把它当作首次获批日。第 1 轮已登记 PD-661，并在结果假设与问卷提示写明本站的取法。原文 "approved" 与 "granted" 是否可能不同日（R5.45 Approval in principle），也未核实。
3. 问卷 `otherCommitments` 的提示写出两个日期：第 1 轮已实现（从参数插值）。
4. SRC-082：`packages/policy-data/src/parameters/united-states-2026-11.ts` 的 `onlineFiling` 定位仍写 "Fill Out Form Online (N-400)"，新页面已改名为 "Fill Out and File a Form Online Using a Guided Workflow"，可在下次改美国参数时一并更新定位。
5. SRC-244：可按 triage 建议在 NZ-P9-1 的提示补 Build-to-Rent 自住排除，在 NZ-P9-1-FUNDS 补"提名资金须真实打算变现并投向认可投资"。
6. SRC-676–679 的状态列 `captured`：第 1 轮已统一为 `archived`。
7. SRC-452 仍登记不带版本号的现行版 API 地址（triage 建议改为带版本号）。保留现状的理由：每周检查需要在下一次修订时报变化；带版本号的 SRC-440 则会在被取代后停止反映现行版。
8. www.gov.uk、www.irishimmigration.ie、www.govt.nz、www.ontario.ca、www.uscis.gov 的快照每次比较都只能得到 markup-only；若希望"刷新后变 unchanged"作为验收口径，需要接受这一类站点的 markup-only。
9. 下次刷新快照时可一并处理：上面 8 页 USCIS Policy Manual 侧栏、33 项 A 类、SRC-085、SRC-271，以及 uscode.house.gov 节点切分的比较方式。

## 审核修正（review216-1）

第 1 轮：e2e 243 项通过；只读审核结论"通过"。统筹认可按 SRC-071 `s72(1)` 以递交日判断暂停。本轮按审核的风险与建议修正，判定不变。

### 1. 做了什么（按 commit 列）

- `d82c4539` Fix（PROGRESS 3135，建议 1）：NZ-P2-2 说明与试点 NZ-PRV 未核对项改为"新投资方式（RV2.5.10(a)(ii)）和经营（RV2.5.15）只适用于 2026-11-30 前获批居民签证的人"，不再暗示旧 Business Investor（RV2.5.10(a)(i)）也受获批日限制；暂停一句仍写"不能再用投资（含旧商业投资类别）或经营方式"。中英文，日期取参数。
- `41d35185` Fix（PROGRESS 3136，风险 1）：登记 PD-660——2027-05-30 前递交、之后才决定的申请，递交时适用的 RV2.5 本身已写有 "suspended from 30 May 2027"，原文没有直说能否仍用投资或经营。主张投资、旧商业投资或经营且递交日早于 2027-05-30 时，NZ-PRV 的结果假设（`assumptions`）写明这一读法（中英文，日期取参数）。`jointPrvPath` 原先在不满足或待定的结局只带健康筛查假设，现在各种结局都保留这条假设。结论不变。
- `9b25e63a` Fix（PROGRESS 3137，风险 2）：登记 PD-661——持有过多张居民签证、或批准（approved）与签发（granted）不同日时以哪一天为准，原文未说明。主张新投资方式或经营且递交日早于暂停日时，结果假设写明"按问卷「居民签证（Resident Visa）」一项填写的获批日期判断"；问卷 `otherCommitments` 提示写明本站用这一日期（只写本站做法）。判定不变。
- `059a3584` Feat（PROGRESS 3138，风险 3、建议 4）：`otherCommitments` 提示写出新投资方式与经营的获批日界限和投资、经营的暂停日。文案只含 `{approvedBefore}`、`{suspendedFrom}` 占位，`apps/web/app/new-zealand/simulate/nz-fields.tsx` 渲染提示时从 `nzResidentParameters` 填入，不写裸日期。
- `2a40fba5` Docs（PROGRESS 3139，建议 2、3）：SRC-071 登记行标题补 s4 residence class visa 定义与 s72(1)；SRC-676–679 状态列由 `captured` 统一为 `archived`。
- 本节随报告 commit 提交（PROGRESS 3140）。

### 2. 怎么验证的

- 测试：
  - 引擎 `new-zealand-resident.test.ts` 改写措辞断言，新增 PD-660、PD-661 两项。断言中英文假设全文或关键句；满足与不满足（获批日在界限后）时都带假设；暂停日起与未主张投资、经营时不带；旧商业投资不带 PD-661。
  - 网页 `new-zealand-questionnaire.test.tsx` 的 6 组本机草稿、`#s`、`#draft`（结果页与对比页读法）中英文逐一断言两条假设随递交日出现或不出现，并新增结果页渲染断言。
  - `new-zealand.test.tsx` 新增问卷"永居"步骤中英文渲染断言：提示写出参数中的两个日期与获批日期的取法，文案本身只含占位符、不含日期。
- 每个 commit 前：`pnpm lint`、`pnpm typecheck`、新西兰引擎与网页测试、`pnpm baselines:update`。只有第一个 commit 有基线变化（新西兰 compat 与来源链接的 nz 项，只是说明文字）；其余 commit 没有基线变化，现有 fixtures 没有主张投资或经营的用例。
- 全部修正之后跑完整门禁：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && VITEST_MAX_WORKERS=4 pnpm test && pnpm --filter web build`，退出码 0：engine 7,726 项通过、1 项跳过（新增 2 项）；web 4,939 项（新增 3 项）；game 1,632 项；policy-data 71 项；error-report 3 项；仓库脚本 34 项；web 构建生成 96 个静态页面。（本报告第 2 节原把 engine 与 web 的测试数写反，已更正）。
- 登记表本地一致性：1,155 个快照文件都在、sha256 一致；policy-data 71 项、`source-page-links` 与 `policy-page` 95 项测试通过。

### 3. 没做或没验证的

- 没有在浏览器里做视觉验收，也没有重跑 e2e（只改结果说明、结果假设与一条问卷提示的文字），交统筹。
- 没有 push。

### 4. 发现与建议

- 问卷其他提示目前没有占位符；`withDates` 只替换这两个日期占位符。以后若有提示要引用参数，可沿用同一做法。

## 审核修正（review216-2）

第 2 轮复审结论"通过"、无问题项；按"能修的都修完"处理复审的风险与建议，判定不变。

### 1. 做了什么（按 commit 列）

- `24300b98` Fix（PROGRESS 3141，风险 2、建议 3）：
  - `commitmentReadings(ctx, pr, on)` 同时给出假设句与 PD，NZ-P2-2 的 `pendingDetails` 按与假设相同的条件列出 PD-660、PD-661（满足或不满足都列），路径的待定汇总随之列出。
  - 政策依据页的样例请求（`apps/web/lib/new-zealand-policy.ts`）加一项主张投资与经营的主申请人，NZ-P2-2 条件的待定细节列出 PD-222、PD-660、PD-661；"我的进度"的待定汇总随结果列出。
  - 既有新西兰基线没有变化：现有 fixtures 的 `otherCommitments` 都是 `[]`。
- `452f8492` Fix（PROGRESS 3142，风险 1、建议 2）：
  - 合并申请的预测日不早于 2027-05-30，且主申请人只靠投资、旧商业投资或经营表明承诺时，NZ-P2-JOINT-DATE 的中英文说明写出原因：这些方式在暂停日起递交的申请中不能再用。日期取参数，并加 RV2.5 Note 来源。"只靠"的判断：当日 NZ-P2-2 满足，去掉这三种方式重新评估则不满足。结论仍为原有的 UNKNOWN。
  - 合并结果在预测日递交的分支（FUTURE 与预测检查）按预测递交日判断 PD-660、PD-661：预测递交日不早于暂停日时，假设句与 NZ-P2-2、路径上的这两项 PD 都不列。
  - 既有基线没有变化。
- `2824c191` Test（PROGRESS 3143，建议 1）：含同表伴侣或子女的合并申请用例，主申请人只靠投资或经营、递交日在暂停日前：
  - 伴侣原签证条件被违反（NOT_MET）；
  - 子女缺原申请资料（UNKNOWN）；
  - 伴侣到 2027-04-01 才达标：投资为 FUTURE；经营的答项绑定作答日，预测为 UNKNOWN。
  - 中英文逐一断言两条假设句与 PD 各出现一次、NZ-P2-2 状态不变。第 2 项的说明另有中英文用例：投资、旧商业投资、经营三种方式，预测日 2027-11-01。另有一项用例覆盖主申请人同时满足在境天数、预测日在暂停日后为 FUTURE 时不列这两项的情形。
- 本节随报告 commit 提交（PROGRESS 3144）。

### 2. 怎么验证的

- 每个 commit 前：`pnpm lint`、`pnpm typecheck`、新西兰引擎与网页测试、`pnpm baselines:update`（三次都没有基线差异）。
- 全部修正之后跑完整门禁：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && VITEST_MAX_WORKERS=4 pnpm test && pnpm --filter web build`，退出码 0：engine 7,732 项通过、1 项跳过（新增 6 项）；web 4,940 项（新增 1 项）；game 1,632 项；policy-data 71 项；error-report 3 项；仓库脚本 34 项；web 构建生成 96 个静态页面。

### 3. 没做或没验证的

- 没有在浏览器里做视觉验收，也没有重跑 e2e；没有 push。
- 预测说明的"只靠"按"去掉这三种方式后 NZ-P2-2 不再满足"判断。主申请人另有在预测日之前才失效的其他依据时（例如税务或安家答项的作答窗口），仍按当日评估判断，未另作区分。

## 审核修正（review216-3）

第 3 轮复审"通过"、无问题项；按复审的两项风险与三条建议再修三处，判定不变。

### 1. 做了什么（按 commit 列）

- `33d0260c` Fix（PROGRESS 3145，风险 1、建议 1）：NZ-P2-JOINT-DATE 写出暂停原因的条件再加一条——主申请人在预测日重评的 NZ-P2-2 也不满足（复用 `projected[0]`）。补复审给出的复现用例：
  - 模拟日 2026-11-23；主申请人 2025-01-01 至 2025-10-01 离境，今天在境天数不够，靠投资满足；
  - 伴侣原居民签证 2025-11-01 获批；子女缺原申请资料；预测日 2027-11-01。
  - 断言（中英文）：说明回到通用文字，不加 RV2.5 Note 来源，不列 PD-660、PD-661。修正前该用例两种语言都失败。
- `4f0aede1` Fix（PROGRESS 3146，风险 2、建议 2）：政策页的投资与经营样例补上居留历史（参照同文件的 `recent`，改为 2023-11-01 获批、此后一直在境、标准首入）。
  - 与 origin/main 对比，92 个条件的待定细节中只有 NZ-P2-2 由 `PD-546` 变为 `PD-546、PD-660、PD-661`；NZ-P2-1 恢复为 `PD-545`。
  - 该样例的 NZ-P2-2 为满足，不带 PD-222。测试改为逐项精确断言。
- `deb461d0` Docs（PROGRESS 3147，建议 3）：PD-660、PD-661 的"当前结果与解锁条件"栏补"同时列入 NZ-P2-2 的待定细节；合并申请按预测递交日判断，预测递交日不早于暂停日时不列"。
- 本节随报告 commit 提交（PROGRESS 3148）。

### 2. 怎么验证的

- 每个 commit 前：`pnpm lint`、`pnpm typecheck`、相关测试（新西兰引擎、新西兰网页与政策页、`rules.test.ts`）、`pnpm baselines:update`（两次都没有基线差异）。
- 政策页的待定细节对比：把 `newZealandPolicy` 各条件的 `pendingDetails` 分别在 origin/main 的样例与本分支导出比较，结论如上。
- 全部修正之后跑完整门禁：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && VITEST_MAX_WORKERS=4 pnpm test && pnpm --filter web build`，退出码 0，`pnpm baselines:update` 无差异：engine 7,734 项通过、1 项跳过（新增 2 项）；web 4,940 项；game 1,632 项；policy-data 71 项；error-report 3 项；仓库脚本 34 项；web 构建生成 96 个静态页面。

### 3. 没做或没验证的

- 没有在浏览器里做视觉验收，也没有重跑 e2e；没有 push。
