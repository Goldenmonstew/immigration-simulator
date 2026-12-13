# 任务 220 每周来源检查登记与规则

## 1. 做了什么

- `Docs: 登记 32 份来源快照并替换特定活動告示 PDF`（PROGRESS 3640）。按分拣表 1 将 32 份正式归档的快照登记到 `docs/SOURCES.md`，更新抓取日期、文件名、SHA-256、URL 对应和逐份变更备注。SRC-269 CRS 页沿用抓取日文件名 `2026-12-13-ca-ee-crs.html`，页面修改日期仍为 2026-11-03。SRC-458 将已失效的 PDF 地址换为 `001476108.pdf`，并同步 `apps/web/lib/source-pages.ts` 与链接断言。
- `Fix: 收窄五类来源检查误报并登记 LRC PDF 例外`（3641）。`packages/policy-data/scripts/check-sources.mjs` 加入 R1–R5。R1 解包美国法典 Table III 引注链接并保留文字。R2 略过 LRC 横幅的核对日。R3 略过柏林网上办理故障公告。R4 略过 BAMF 全站弹出横幅。R5 略过魁省附件标注中的文件大小数字。每条规则均在 `packages/policy-data/test/check-sources.test.mjs` 验证目标差异、同站点非目标内容和其他站点。SRC-091 的 PDF 标为 `dynamic`，同版 HTML 继续比较正文。
- `Fix: 同步魁省 PSTQ 现行部名与指南定位`（3642）。在 `packages/engine/src/canada-full/quebec.ts` 更新面向用户的中英文现行部名为 Ministère de l’Immigration et de l’Intégration（MII，魁省移民与融合部），保留 SRC-661 的 2025 年 MIFI 信息公开答复原称。同步 `canada-2026-11.ts`、引擎和网页测试、来源登记及 PD-530 的出处。法语证明见 SRC-660 GPI 3.9 §6.5.7.3、pp.33–34，修订记录见 pp.6–7。网页 PDF 链接回归验证定位跳至第 33 页。
- `Docs: 记录任务 220 的处理与验证`（3643）。附 80 项去向、官方期限原文和基线差异。
- `Test: 来源链接快照随 SRC-458 新地址与 SRC-660 定位刷新`（`a0998543`）。统筹已刷新来源链接及旧档、分享评估指纹。
- 审核修正及建议提交分组见「审核修正（review220-1，Codex）」与「审核修正（review220-2）」。

### 分拣 80 项的去向

编号对应分拣文件“总表”的行号，每行可含多个快照。原分拣为 A 75、B 5、C 0。

| 处理 | 份数 | 分拣总表编号 |
| --- | ---: | --- |
| 刷新快照 | 41 | #5–9、#11、#15–17、#20–23、#27–35（原 32 份）；#18（BAMF，2）；#19（柏林，7） |
| R1、R2、R5 消除误报 | 32 | #26（R1，27）；#1、#3、#4（R2，3）；#25（R5，两份法语页） |
| 保留附件大小变更提醒 | 1 | #25（SRC-273c 邀请页，成就清单） |
| 登记为 dynamic | 1 | #2（SRC-091 PDF，由同版 HTML 比较正文） |
| 等临时公告撤下 | 3 | #12（SRC-269 rounds）、#13（SRC-247）、#24（SRC-271） |
| 无需处理或本次不处理 | 2 | #14（SRC-266 已一致，分拣曾把它和等待撤下的 3 项合计为 4）；#10（SRC-275 配偶页审理进度日，对应 R6） |
| 合计 | 80 | |

另独立登记 #25 中英法法语页共同链接的对照表 PDF（SRC-278i），这份 PDF 在原分拣 80 项之外。

## 2. 怎么验证的

以下为首轮实现验证，审核修正后的运行结果见 review220-1 一节。

- `pnpm --filter @uk-immigration/policy-data lint` 通过，`pnpm --filter @uk-immigration/policy-data test` 通过 7 个文件、79 项。
- `pnpm --filter @uk-immigration/engine typecheck` 通过，`pnpm --filter @uk-immigration/engine exec vitest run test/canada-quebec-full.test.ts` 通过 36 项，含邀请和递交期限边界、法语证明及出处。
- `pnpm --filter web typecheck` 通过。`pnpm --filter web exec vitest run test/canada.test.tsx test/source-page-links.test.ts` 共 149 项，初次运行 143 项通过。六项冻结指纹差异由统筹在 `a0998543` 更新。加跑 `test/japan-task172-compat.test.ts`，用 `--testNamePattern` 仅排除上述六条指纹后，三份测试共 161 项通过、6 项跳过。
- `npx prettier --check` 通过，共 8 个改动的代码及测试文件。`git diff --check` 通过，新增和改动的内容经仓库敏感信息规则检查无命中。
- Node 在内存中用 `parseRegister` 检查 32 个条目的 SRC、URL 和 SHA-256，并独立重算文件字节数和 SHA-256。共 4,549,707 字节，逐份匹配归档清单。比较修改前后的完整映射，SRC-091 只有 PDF 新增 `dynamic`，HTML 及 eISB 索引继续比较。日本新 PDF 现网字节与已归档文件一致。
- 用分支原有实现与新实现比较同一份现网响应和旧快照，全程在内存中进行。R1 的 27 份从 `changed` 变为 `markup-only`，另有 1 份原先已是 `markup-only`。R2 为 3/3，R3 为 7/9，R4 为 2/2，R5 为 3/3。R3 余下为 SRC-416、428，旧快照包含后来整块撤下的标题与公告，换用各自新快照后两份均为 `markup-only`。

### PSTQ 邀请与递交期限核对

- **SRC-273c/d**。新一轮登记仍使用 `2026-11-29-ca-quebec-invitations.html` 与 `2026-11-29-ca-quebec-apply.html` 核对这一阶段。申请页 “Actions to be taken” 的步骤 1、2 写明 “30 days from the date the invitation is issued” 和 “60 days from the date of acceptance”。旧版 2026-11-23 快照和现网英文、法文申请页均支持这两个期限。本次刷新的是 SRC-273m 联邦递交页，核对的变化是部名，所引 CSQ 说明仍在。[魁省英文申请页](https://www.quebec.ca/en/immigration/permanent/skilled-workers/skilled-worker-selection-program/applying) · [魁省法文申请页](https://www.quebec.ca/immigration/permanente/travailleurs-qualifies/programme-selection-travailleurs-qualifies/presenter-demande) · [IRCC 联邦递交页](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/quebec-skilled-workers/apply.html)
- **SRC-278f/g**。Gazette 程序修订 PDF p1（印刷 p5590）在 art. 5 的 “60 jours après” 后插入 “l’acceptation de”。现行《Règlement sur l’immigration au Québec》art. 27(3) 仍以获邀日计算未答复的 30 天。SRC-278g 的 2026-11-29 和 2026-12-07 快照所述受规管职业等待认可的一年起算口径，仍是现有 PD-253 覆盖的情形。[程序修订 PDF](https://www.publicationsduquebec.gouv.qc.ca/fileadmin/gazette/pdf_encrypte/lois_reglements/2024F/84053.pdf) · [现行条例第 27 条](https://www.legisquebec.gouv.qc.ca/fr/document/rc/I-0.2.1,%20r.%203)
- **SRC-660**。用 `pdftotext -layout` 按物理页比对 2026-11-29 与 2026-12-10 PDF，并用 `pdfinfo` 核对页数。旧 §5.3 p13 写 “a 30 jours pour y répondre à partir de la date de son invitation”，新版 §5.1 p12 改为指向部网站。新旧 GPI 的法律框架均写 “60 jours après l’acceptation de l’invitation”（旧 p9、新 p10）。新版 §§7.2–7.3 pp.35–37 的 30 天是意向甄选阶段对拟拒或拟驳回通知的答复期。§§8.2–8.4 pp.38–40 的 “60 jours civils” 是 CSQ 阶段收到相应通知后的陈述期。两类通知均发生在普通邀请和递交时间窗之后。保留 `responseDays: 30`、`filingDays: 60`，无新增 PD。[魁省 GPI](https://cdn-contenu.quebec.ca/cdn-contenu/adm/min/immigration/publications-adm/gpi/02_GPI_ch3_sect1_PSTQ.pdf)

## 3. 没做或没验证的

- 第一轮的六项冻结指纹已在 `a0998543` 更新。加拿大旧草稿及分享评估涉及 `ca-high`、`ca-intermediate`、`ca-regulated`、`ca-talent`，加拿大和日本的来源链接数量分别仍为 229 和 214。审核修正后这六项及同文件其余基线均通过，预计本轮无需再更新测试快照。
- Git 暂存与提交、全量测试、应用构建、`pnpm baselines:update` 和上线验证留给统筹。私有快照库仅用于读取已有归档。
- R6–R8 未加入。R7 涉及的 8 份 USCIS 章节及 R8 涉及的 Oireachtas XML 已刷新。R6 涉及的配偶页本次不处理，子女页已刷新。

## 4. 发现与建议

- 任务 223 的最终规则已随 `190b5fb5` 合入本分支，审核修正后的来源检查测试通过。
- 新版 GPI 重排了决定程序，封面与修订记录仍停在 2026-10-21。后续若建模甄选意向或 CSQ 决定通知，按 SRC-660 各阶段的通知和起算点单独核对。

## 审核修正（review220-1，Codex）

| 审核项 | 处理 | 建议提交说明 |
| --- | --- | --- |
| 问题 1（R3）、风险 R4 | 从来源检查脚本和测试删除两条整块忽略规则。`docs/SOURCES.md` 刷新 SRC-414、418、419、427、429、430、431 的 7 份柏林快照，注明 ePayment 故障公告滚动。SRC-109 刷新定居与蓝卡两份，Einbürgerung 继续使用原快照和 `dynamic` 登记。 | `Fix: 刷新柏林与 BAMF 快照并恢复公告正文比较`（3644） |
| 问题 2（R5） | `docs/SOURCES.md` 在 SRC-278i 增补 2026-12-04 版对照表（2 页）的归档、哈希和明确的 PDF URL 映射。SRC-660 备注改为引用 SRC-278i。PDF 每周独立核对字节，HTML 的 R5 保留。 | `Docs: 登记魁省法语对照表供每周检查`（3645） |
| 风险 R1 | `check-sources.mjs` 用已存在的属性解析函数识别 Table III 引注，仅在 `uscode.house.gov` 解包。`check-sources.test.mjs` 覆盖换序、附加属性、属性值中伪装的类名、引注文字变更及其他主机。 | `Fix: 兼容美国法典引注链接的属性换序`（3646） |
| 问题 3（MII） | `canada-form.ts`、`canada.ts` 更新收件日、合同金额、担保提交日期、部门决定和法语文凭模拟提示的中英文现行部名。`quebec.ts` 的现行文案已用 MII，审核所指一行引的是 SRC-661 的 2025 年 MIFI 答复。 | `Fix: 同步魁省问卷与法语文凭提示的现行部名`（3647） |
| 建议 | 更新本报告的分拣汇总和最终状态，`PROGRESS.md` 新增 3644–3648。 | `Docs: 记录任务 220 首轮审核修正与验证`（3648） |

### 法语对照表核对

- `pdfinfo` 确认 PDF 共 2 页、修改日为 2026-12-04。`pdftotext -layout` 核对 SRC-278i p.1 的 TEF／TEFAQ／TEF Canada 与 TCF／TCF Québec／TCF Canada 分数和等级区间，以及 p.2 的 DELF／DALF 文凭分数区间。问卷将 DELF／DALF 归入「认可的考试」，与 p.2 一致。
- 核对 `canada-2026-11.ts`、`quebec.ts`、`express.ts`、`canada-fields.ts`、`canada-whatif.ts` 及中英文选项和提示。PSTQ 问卷接受听说读写各项已换算的魁省 Échelle 等级，引擎用这些等级评估 PSTQ 门槛。联邦 Express Entry 的 TEF Canada／TCF Canada 填写项使用联邦 CLB／NCLC。代码没有引用 SRC-278i 的原始分数换算区间。全法语中学文凭的各项 9 级来自 SRC-660 §6.5.7.3（pp.33–34），早期未知仍由 PD-530 跟踪。现有参数和选项无需政策语义修正，无新增 PD。

### 审核修正验证

- `pnpm --filter @uk-immigration/policy-data lint` 通过。`pnpm --filter @uk-immigration/policy-data test` 通过 7 个文件、77 项。
- `pnpm --filter @uk-immigration/engine exec vitest run test/canada-quebec-full.test.ts test/canada-express-full.test.ts` 通过 87 项。
- `pnpm --filter web typecheck` 通过。`pnpm --filter web exec vitest run test/canada.test.tsx test/source-page-links.test.ts` 通过 149 项，包含来源链接及旧档、分享评估基线。
- `npx --no-install prettier --check` 对 4 个修改的代码及测试文件通过。`git diff --check` 通过，本轮新增的内容经仓库敏感信息规则扫描无命中。
- Node 内存探针核对 10 份归档共 812,400 字节，文件大小和 SHA-256 逐份与 `archived2.tsv` 一致，`parseRegister` 的 SRC 和 URL 逐项匹配 `downloads2.tsv`，其余映射一致。改变对照表 PDF 字节会报告 `changed`，改变柏林办理公告或 BAMF 弹窗正文也会报告 `changed`。27 份归档中的 Table III 引注按原序或换序并附加属性后，与解包版本比较仍均为 `markup-only`，跨主机均为 `changed`。
- 此轮使用已有归档，未执行联网来源检查、Git 暂存或提交、全量测试、应用构建、基线重算或上线验证。

## 审核修正（review220-2）

- 建议提交 `Fix: 收窄魁省附件大小规则并兼容美国法典多类引注`（PROGRESS 3649）。R5 仅匹配指向 SRC-278i 已登记 PDF 地址的链接，识别绝对 URL 及省略协议的相对写法，只略过链接内 `span.infoFichier` 的大小数字。R1 按 CSS 类名识别 `citation`，在 `uscode.house.gov` 解包 Table III 链接并保留引注文字。回归测试覆盖监测范围、格式与单位、引注类名和主机边界。
- `docs/pending-details.md` 的 PD-253、PD-256、PD-466 统一使用现行部名 MII，SRC-661 的 2025 年历史答复沿用当时称呼。
- `pnpm --filter @uk-immigration/policy-data lint` 通过，`pnpm --filter @uk-immigration/policy-data test` 通过 7 个文件、77 项。改动的两份 `.mjs` 文件通过 `npx --no-install prettier --check`。
- Node 内存探针将 SRC-273j 英文法语页及 SRC-278h 法文法语页的对照表从 159 改为 242，均为 `markup-only`。SRC-278g 的 Stream 3 认可文件表从 391 Ko 改为 392 Ko，结果为 `changed`。SRC-273c 邀请页归档没有 SRC-278i 链接，原有成就清单从 83 Kb 改为 241 Kb，结果为 `changed`。在邀请页副本中将该链接换成 SRC-278i 后，同一大小变化为 `markup-only`。27 份含 Table III 引注的美国法典归档使用单类或双类链接与解包版对比，均为 `markup-only`。
- 验证只用本地归档与内存副本。全量测试、基线重算和 Git 暂存或提交未执行。

## 审核修正（review220-3，Codex）

- 第 3 轮通过，无问题。
- 风险（R1 假定引注链接内是纯文本）：已修，解包时去掉链接内的标签、只留引注文字；补"链接文字包 `<span>`"的正反测试。
- 建议（SRC-276 标题仍写 MIFI）：登记表标题与备注标题改为"魁省移民与融合部（MII，原 MIFI）受理规则"。
- PROGRESS 3720（3649 之后的 3650 段已分给任务 223，3700–3709 已分给任务 222，故用 3720）。
- 第 4 轮确认（review220-4）通过；风险（内层标签属性里带引号的 `>`）已修，去标签时跳过引号内的 `>`，补测试；报告末尾多余空行已删。
