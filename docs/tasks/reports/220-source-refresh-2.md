# 任务 220 每周来源检查登记与规则

## 1. 做了什么

- `Docs: 登记 32 份来源快照并替换特定活動告示 PDF`（PROGRESS 3640）。按分拣表 1 将 32 份正式归档的快照登记到 `docs/SOURCES.md`，更新抓取日期、文件名、SHA-256、URL 对应和逐份变更备注。SRC-269 CRS 页沿用抓取日文件名 `2026-12-13-ca-ee-crs.html`，页面修改日期仍为 2026-11-03。SRC-458 将已失效的 PDF 地址换为 `001476108.pdf`，并同步 `apps/web/lib/source-pages.ts` 与链接断言。
- `Fix: 收窄五类来源检查误报并登记 LRC PDF 例外`（3641）。`packages/policy-data/scripts/check-sources.mjs` 加入 R1–R5。R1 解包美国法典 Table III 引注链接并保留文字。R2 略过 LRC 横幅的核对日。R3 略过柏林网上办理故障公告。R4 略过 BAMF 全站弹出横幅。R5 略过魁省附件标注中的文件大小数字。每条规则均在 `packages/policy-data/test/check-sources.test.mjs` 验证目标差异、同站点非目标内容和其他站点。SRC-091 的 PDF 标为 `dynamic`，同版 HTML 继续比较正文。
- `Fix: 同步魁省 PSTQ 现行部名与指南定位`（3642）。在 `packages/engine/src/canada-full/quebec.ts` 更新面向用户的中英文现行部名为 Ministère de l’Immigration et de l’Intégration（MII，魁省移民与融合部），保留 SRC-661 的 2025 年 MIFI 信息公开答复原称。同步 `canada-2026-11.ts`、引擎和网页测试、来源登记及 PD-530 的出处。法语证明见 SRC-660 GPI 3.9 §6.5.7.3、pp.33–34，修订记录见 pp.6–7。网页 PDF 链接回归验证定位跳至第 33 页。
- `Docs: 记录任务 220 的处理与验证`（3643）。附 80 项去向、官方期限原文和待重算的基线。

### 分拣 80 项的去向

编号对应分拣文件“总表”的行号，每行可含多个快照。原分拣为 A 75、B 5、C 0。

| 处理 | 份数 | 分拣总表编号 |
| --- | ---: | --- |
| 刷新快照 | 32 | #5–9、#11、#15–17、#20–23、#27–35（分拣表 1 全部 32 份） |
| R1–R5 消除误报 | 42 | #26（R1，27）；#1、#3、#4（R2，3）；#19（R3，7）；#18（R4，2）；#25（R5，3） |
| 登记为 dynamic | 1 | #2（SRC-091 PDF，由同版 HTML 比较正文） |
| 等临时公告撤下 | 3 | #12（SRC-269 rounds）、#13（SRC-247）、#24（SRC-271） |
| 无需处理或本次不处理 | 2 | #14（SRC-266 已一致，分拣曾把它和等待撤下的 3 项合计为 4）；#10（SRC-275 配偶页审理进度日，对应 R6） |
| 合计 | 80 | |

## 2. 怎么验证的

- `pnpm --filter @uk-immigration/policy-data lint` 通过，`pnpm --filter @uk-immigration/policy-data test` 通过 7 个文件、79 项。
- `pnpm --filter @uk-immigration/engine typecheck` 通过，`pnpm --filter @uk-immigration/engine exec vitest run test/canada-quebec-full.test.ts` 通过 36 项，含邀请和递交期限边界、法语证明及出处。
- `pnpm --filter web typecheck` 通过。`pnpm --filter web exec vitest run test/canada.test.tsx test/source-page-links.test.ts` 共 149 项，143 项通过，包含两条 PDF 链接回归。其余 6 项均为本次改动预期的冻结指纹差异，见第 3 节。加跑 `test/japan-task172-compat.test.ts`，用 `--testNamePattern` 仅排除上述六条指纹后，三份测试共 161 项通过、6 项跳过。
- `npx prettier --check` 通过，共 8 个改动的代码及测试文件。`git diff --check` 通过，新增和改动的内容经仓库敏感信息规则检查无命中。
- Node 在内存中用 `parseRegister` 检查 32 个条目的 SRC、URL 和 SHA-256，并独立重算文件字节数和 SHA-256。共 4,549,707 字节，逐份匹配归档清单。比较修改前后的完整映射，SRC-091 只有 PDF 新增 `dynamic`，HTML 及 eISB 索引继续比较。日本新 PDF 现网字节与已归档文件一致。
- 用分支原有实现与新实现比较同一份现网响应和旧快照，全程在内存中进行。R1 的 27 份从 `changed` 变为 `markup-only`，另有 1 份原先已是 `markup-only`。R2 为 3/3，R3 为 7/9，R4 为 2/2，R5 为 3/3。R3 余下为 SRC-416、428，旧快照包含后来整块撤下的标题与公告，换用各自新快照后两份均为 `markup-only`。

### PSTQ 邀请与递交期限核对

- **SRC-273c/d**。新一轮登记仍使用 `2026-11-29-ca-quebec-invitations.html` 与 `2026-11-29-ca-quebec-apply.html` 核对这一阶段。申请页 “Actions to be taken” 的步骤 1、2 写明 “30 days from the date the invitation is issued” 和 “60 days from the date of acceptance”。旧版 2026-11-23 快照和现网英文、法文申请页均支持这两个期限。本次刷新的是 SRC-273m 联邦递交页，核对的变化是部名，所引 CSQ 说明仍在。[魁省英文申请页](https://www.quebec.ca/en/immigration/permanent/skilled-workers/skilled-worker-selection-program/applying) · [魁省法文申请页](https://www.quebec.ca/immigration/permanente/travailleurs-qualifies/programme-selection-travailleurs-qualifies/presenter-demande) · [IRCC 联邦递交页](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/quebec-skilled-workers/apply.html)
- **SRC-278f/g**。Gazette 程序修订 PDF p1（印刷 p5590）在 art. 5 的 “60 jours après” 后插入 “l’acceptation de”。现行《Règlement sur l’immigration au Québec》art. 27(3) 仍以获邀日计算未答复的 30 天。SRC-278g 的 2026-11-29 和 2026-12-07 快照所述受规管职业等待认可的一年起算口径，仍是现有 PD-253 覆盖的情形。[程序修订 PDF](https://www.publicationsduquebec.gouv.qc.ca/fileadmin/gazette/pdf_encrypte/lois_reglements/2024F/84053.pdf) · [现行条例第 27 条](https://www.legisquebec.gouv.qc.ca/fr/document/rc/I-0.2.1,%20r.%203)
- **SRC-660**。用 `pdftotext -layout` 按物理页比对 2026-11-29 与 2026-12-10 PDF，并用 `pdfinfo` 核对页数。旧 §5.3 p13 写 “a 30 jours pour y répondre à partir de la date de son invitation”，新版 §5.1 p12 改为指向部网站。新旧 GPI 的法律框架均写 “60 jours après l’acceptation de l’invitation”（旧 p9、新 p10）。新版 §§7.2–7.3 pp.35–37 的 30 天是意向甄选阶段对拟拒或拟驳回通知的答复期。§§8.2–8.4 pp.38–40 的 “60 jours civils” 是 CSQ 阶段收到相应通知后的陈述期。两类通知均发生在普通邀请和递交时间窗之后。保留 `responseDays: 30`、`filingDays: 60`，无新增 PD。[魁省 GPI](https://cdn-contenu.quebec.ca/cdn-contenu/adm/min/immigration/publications-adm/gpi/02_GPI_ch3_sect1_PSTQ.pdf)

## 3. 没做或没验证的

- 统筹重算 `apps/web/test/__snapshots__/source-page-links.test.ts.snap`。本次观测到加拿大旧草稿及分享评估的四条指纹（`ca-high`、`ca-intermediate`、`ca-regulated`、`ca-talent`）变化，以及加拿大和日本的来源链接指纹变化，链接数量分别仍为 229 和 214。
- Git 暂存与提交、全量测试、应用构建、`pnpm baselines:update` 和上线验证留给统筹。私有快照库仅用于读取已有归档。
- R6–R8 未加入。R7 涉及的 8 份 USCIS 章节及 R8 涉及的 Oireachtas XML 已刷新。R6 涉及的配偶页本次不处理，子女页已刷新。

## 4. 发现与建议

- 任务执行期间，任务 223 的远端分支新增 `b3aaeb1d`。用三方试合并核对交叠文件，来源登记、检查脚本和测试可自动合并，`PROGRESS.md` 因两边同时追加行需合并时先保留 3605–3609，再接本任务 3640–3643。
- 网页加拿大问卷和证据提示另有现行 MIFI 文案，位于 `apps/web/i18n/countries/canada-form.ts` 和 `canada.ts`。本次改名覆盖任务指定的魁省引擎输出，网页问卷文案可另行同步。
- 新版 GPI 重排了决定程序，封面与修订记录仍停在 2026-10-21。后续若建模甄选意向或 CSQ 决定通知，按 SRC-660 各阶段的通知和起算点单独核对。
