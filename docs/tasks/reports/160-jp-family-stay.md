# 任务 160 · 日本家族滞在的担保人在留资格

## 1. 做了什么

建议的 commit（PROGRESS 2320）为 `Feat: 按施行日期核对日本家族滞在担保资格（任务 160）`。

| 文件 | 内容 |
| --- | --- |
| `packages/policy-data/src/{index.ts,parameters/japan-family-stay-2027-04.ts}` | 复用施行日参数，登记适用的担保人在留资格与条文定位。 |
| `packages/engine/src/{index,japan-full,japan-full-family-stay,japan-full-revocation}.ts` | 仅在选择家族滞在时向任务 152 的改革栏加入担保资格检查。用拟递交日核对该日生效的条文，空白时用模拟日。 |
| `apps/web/app/japan/{simulate/page,whatif/controls}.tsx`、`apps/web/i18n/countries/{japan-form,japan-module}.ts`、`apps/web/lib/{japan-draft,japan-fields,japan-module,japan-policy-rules,japan-policy,japan-whatif,sources}.ts` | 问卷、分享和引擎共用路径选择判断。改日期保留原答项和日期，在新日期证据不足时显示待确认。政策页列该检查、修法与来源。 |
| `packages/engine/test/japan-family-stay.test.ts`、`apps/web/test/{japan-questionnaire.test.tsx,japan-reform-column.test.tsx,japan-task160-compat.test.ts,fixtures/japan-task160-main.json}` | 检查法定范围、施行边界、未答和改期、分享和草稿回读，以及既有行为与主分支的一致性。 |
| `docs/{SOURCES,pending-details}.md`、`docs/tasks/reports/160-jp-family-stay.md`、`PROGRESS.md` | 登记 SRC-672、PD-540 与交付记录。 |

### 原文定位

| 来源 | 定位 | 核对结果 |
| --- | --- | --- |
| SRC-110 | 現行入管法 別表第一の四「家族滞在」下欄 | 扶养者须以表列资格在日居留。特定技能1号和技能実習已排除。原企業内転勤在范围内。 |
| SRC-441 | 2027-04-01 施行版 別表第一の四「家族滞在」下欄 | 新增企業内転勤第2号排除，用育成就労替换技能実習。特定技能1号继续排除。 |
| SRC-672 | 令和6年法律第60号第1条末段、附則第1条、第3条、第7条、第8条 | 第1条修改担保范围，附則第1条的提前施行例外不涉及这项修正。第3条允许提前签发用于施行后上陆的第2号在留资格认定证明书。第7条将施行时仍持旧企業内転勤者视为第1号，原期限不变。第8条保留过渡技能実習的资格与期间。 |
| SRC-555 | 政令第340号 p1 | 指定 2027-04-01 为施行日。 |

[衆議院制定法律全文](https://www.shugiin.go.jp/internet/itdb_housei.nsf/html/housei/21320240621060.htm) · [e-Gov 施行版](https://laws.e-gov.go.jp/api/2/law_data/326CO0000000319_20270401_506AC0000000060?response_format=xml&law_full_text_format=xml) · [施行期日政令](https://www.moj.go.jp/isa/content/001447680.pdf)

### 与 origin/main 的差异

- 主分支已有永住家属路径和「家族滞在」现持资格选项。本次新增独立的担保范围检查，单独选择时显示改革栏，也可与现有路径合用。现行法律栏继续输出原路径和检查。
- 明确没有合资格担保资格为 `NOT_MET`。缺答、缺与答项对应的日期、改到别日且无事实覆盖均为 `UNKNOWN`（PD-540）。改回原日重新使用原答案。

## 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 全部通过，退出码 0。测试共 11,251 通过，1 跳过。
- `pnpm build` 通过，静态导出包含日本问卷、结果、对比与政策页。
- 从 `origin/main` 的 `5cd64678294a1b8b050d2a499bd53a2de67c3e5b` 实际生成九组输入、草稿和分享链接。回归逐项核对两种语言的检查 ID 与状态，并用 SHA-256 比对引擎和 Web 的完整输出。覆盖一般永住施行日前后、永住维持、家属永住、帰化、再入国、组合路径和两个游戏角色的结局链接。
- `SRC-110/SRC-441: %s uses the family stay sponsor scope in force on the assessment day` 覆盖各答项在施行前一日、施行日与施行后一日。另验证 `PD-540: missing or differently dated sponsor evidence stays unknown` 和 `inactive sponsor evidence is ignored in both engine columns`。
- Web 回归包括 `task 160 matches origin/main for every old Japan check`、`family stay sponsor question, assessment and sharing use the same route selection`、`family stay keeps evidence when editing dates and only uses it on the recorded day`、`family stay rejects malformed sponsor enum`、`family stay appears in the reform result, comparison and policy page`。
- 用 `shasum -a 256` 核对快照。重新下载的 e-Gov XML 与 SRC-441 归档字节一致。

## 3. 没做或没验证的

- 浏览器、视觉验收及 e2e 由统筹在端口 4531 执行。
- 快照库符号链接指向沙箱只读目录。下载的 `2024-06-21-jp-shugiin-r6-60.html` 与核对用的 `2026-12-01-jp-egov-family-stay-2027.xml` 均在 `<scratchpad>`。XML 已有同哈希归档。
- Git 暂存和提交由统筹执行。

## 4. 发现与建议

- 本次结果只判定受扶养配偶或子女所依赖的担保人在留资格。跨施行日在审申请的个案处分、转换资格或其他家属在留路径均需另查适用依据，见 PD-540。

## 审核修正（review160-1）

### 1. 做了什么

建议的 commit（PROGRESS 2321）为 `Fix: 修复家族滞在跨施行日评估与分享（review160-1）`。

- 改革栏分别显示递交日的担保资格和 PD-540。施行日前递交且模拟日已到施行日时，仍在审或审理状态缺答均将过渡适用标为 `UNKNOWN`。递交日担保资格为 `MET` 时，路径汇总也显示待确认。只有与两日期均匹配的明确否答才关闭这项检查。现行法律栏的输出与原有路径一致。
- 家族滞在的担保资格和在审状态各自保存。问卷、引擎和分享共用日期有效性判断，改期保留本机答案，分享只传参与当前评估的答案。合选永住时，两条改革提示按各自路径并列。结果也说明仍持过渡技能実習资格的担保人沿用旧法排除。
- 担保范围定位为 SRC-110、SRC-441 別表第一の四「家族滞在」下欄。跨日判断依据 SRC-672 附則第1、3、7、8条及 SRC-555 政令第340号 p1。附則第8条第2項列举了沿用旧例的技能実習申请，家族滞在在审申请的处分口径登记为 PD-540。

| 文件 | 内容 |
| --- | --- |
| `packages/engine/src/{index,japan-full,japan-full-family-stay}.ts` | 在审窗口、证据日期、改革栏结论。 |
| `apps/web/app/japan/simulate/page.tsx`、`apps/web/i18n/countries/{japan-form,japan-module}.ts`、`apps/web/lib/{japan-draft,japan-fields,japan-module,japan-policy-rules,japan-whatif}.ts` | 问卷、分享、结果提示及政策页。 |
| `packages/engine/test/japan-family-stay.test.ts`、`apps/web/test/{japan-questionnaire,japan-reform-column}.test.tsx` | 日期边界、缺答与否答、分享载荷、草稿回读及双语回归。 |
| `docs/{SOURCES,pending-details}.md`、`docs/tasks/reports/160-jp-family-stay.md`、`PROGRESS.md` | 来源、待定事项与交付记录。 |

### 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过，退出码 0。11,274 项通过，1 项跳过。
- `pnpm build`、`git diff --check` 和 `node scripts/check-sensitive.mjs --all` 均通过。静态导出包含日本问卷、结果、对比和政策页。
- 用 `git diff --exit-code 5cd64678..origin/main -- apps packages` 确认生成旧草稿和分享链接的基线与当前 `origin/main` 的应用和引擎文件一致。沿用九组基线样本，逐项对照中英文完整结果与旧链接回读。
- 用 `shasum -a 256` 核对 SRC-110、SRC-441、SRC-555、SRC-672 的五份已归档快照，均与登记一致。

### 3. 没做或没验证的

- 浏览器、视觉验收和 e2e 由统筹完成。Git 暂存与提交由统筹执行。本轮复用已归档快照。

### 4. 发现与建议

- PD-540 仍需主管机关明确跨施行日在审的家族滞在申请适用哪套规则。

## 审核修正（review160-3）

### 1. 做了什么

建议的 commit（PROGRESS 2322）为 `Fix: 按拟取得的资格评估家族滞在同时申请 COE（review160-3）`。

- 担保人与家属同时申请 COE 时，填写担保人拟取得的在留资格。引擎按递交日生效的法定范围判定，缺答或答项日期不匹配时显示 `UNKNOWN`。合资格的结果以担保人获发所填资格为前提。已在日持有资格的路径沿用原有结果。
- 问卷、引擎和分享共用答项读取条件。两种担保资格答案与在审答案各自保存，改期或切换填法时仍可在本机恢复。公开分享过滤当前未参与评估的答项。
- SRC-673 为入管庁线上填表指引第 2 节，印刷 p2（PDF p3）。法定担保范围见 SRC-110、SRC-441 別表第一の四「家族滞在」下欄，施行日与过渡见 SRC-555、SRC-672。[入管庁填表说明](https://www.moj.go.jp/isa/content/001356541.pdf#page=3)

| 文件 | 内容 |
| --- | --- |
| `packages/policy-data/src/{index.ts,parameters/japan-family-stay-2027-04.ts}` | 拟取得资格选项与 SRC-673 原文定位。 |
| `packages/engine/src/{index,japan-full-family-stay}.ts` | 按申请情形与证据日期读取担保资格。 |
| `apps/web/app/japan/simulate/page.tsx`、`apps/web/i18n/countries/japan-form.ts`、`apps/web/lib/{japan-draft,japan-fields,japan-policy-rules,sources}.ts` | 双语问卷、分享过滤与可点击来源。 |
| `packages/engine/test/japan-family-stay.test.ts`、`apps/web/test/{japan-questionnaire,share-backup}.test.tsx` | 表驱动覆盖类别、日期、缺答与否答，并从结果页打开对比及复制公开链接。 |
| `docs/{SOURCES,pending-details}.md`、`docs/tasks/reports/160-jp-family-stay.md`、`PROGRESS.md` | 记录官方来源、已知限制与改动。 |

### 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码 0。11,311 项通过，1 项跳过。覆盖从结果页进入对比、改回原日期恢复 `MET`、恢复明确否答后关闭 PD-540，以及复制的公开链接过滤两项失效答项。
- `pnpm build`、`git diff --check` 和 `node scripts/check-sensitive.mjs --all` 通过。核对了日本问卷、结果、对比与政策页的静态产物，政策页含 SRC-673 链接。
- 用 `git archive origin/main` 导出 `31c77293`，重新生成九组旧草稿、旧分享链接和中英文预期结果，与仓库中的回归基线逐项一致。
- 用 `pdftotext -f 3 -l 3` 核对官方 PDF 第 2 节，与线上索引一致。`shasum -a 256` 核对下载文件，与 SRC-673 登记一致。

### 3. 没做或没验证的

- 浏览器、视觉验收及 e2e 由统筹执行。Git 暂存与提交由统筹执行。
- 原站直取 PDF 返回 403，按官方 URL 从 Internet Archive 取回原件。`policy-sources/` 指向沙箱只读目录，`2026-12-02-jp-isa-online-application-entry.pdf` 已保存至 `<scratchpad>`，待统筹移入快照库。[存档原件](https://web.archive.org/web/20251205150217id_/https://www.moj.go.jp/isa/content/001356541.pdf)

### 4. 发现与建议

#### 已知限制

- 家属申请人本人持旧技能実習资格、在施行前申请变更为家族滞在且施行时尚未处分的个案，按附則第8条第2項第1号沿用旧例。当前问卷无法识别这组事实，仍显示 `UNKNOWN`，已在 PD-540 备注。[衆議院修正法全文](https://www.shugiin.go.jp/internet/itdb_housei.nsf/html/housei/21320240621060.htm)
- 担保人递交时不合资格、在审期间转为合资格身份时，递交日检查和路径汇总仍可能显示 `NOT_MET`，施行后处分规则在 PD-540 检查单独显示 `UNKNOWN`。路径汇总可能被读成处分结论。
