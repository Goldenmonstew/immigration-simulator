# 任务 172 · 日本家族滞在

## 1. 做了什么

建议的提交（PROGRESS 2510）为 `Fix: 修复日本家族滞在的过渡评估与留学担保限制（任务 172）`。

| 文件 | 改动 |
| --- | --- |
| `packages/policy-data/src/parameters/japan-family-stay-2027-04.ts`、`packages/engine/src/{index,japan-full-family-stay}.ts` | 加入处分日期、旧技能実習变更及留学担保的评估与答项读取条件。 |
| `apps/web/app/japan/simulate/page.tsx`、`apps/web/i18n/countries/{japan-form,japan-module}.ts`、`apps/web/lib/{japan-draft,japan-fields,japan-policy-rules,sources}.ts` | 在相关路径显示双语问项，用同一条件读取和过滤分享答项，链接 Q41 原文。 |
| `packages/engine/test/japan-family-stay.test.ts`、`apps/web/test/{japan-questionnaire,share-backup}.test.tsx`、`apps/web/test/japan-task172-compat.test.ts`、`apps/web/test/fixtures/japan-task172-main.json` | 三项规则、时间边界、显隐与分享、旧草稿、旧分享和旧游戏档回归。 |
| `docs/{SOURCES,pending-details}.md`、`docs/tasks/reports/172-jp-family-stay-limits.md`、`PROGRESS.md` | 来源、待定范围与任务记录。 |

| 条目 | 在 origin/main 复现及改动后的差异 | 原文与测试 |
| --- | --- | --- |
| PD-540／PD-565 | 对施行前递交且模拟日仍在审的申请输入递交日不合资格的担保人，原先汇总 `NOT_MET`、过渡 `UNKNOWN`。旧答卷答「已不在审」而无处分日期时，原先可以直接显示 `MET`。现在保留递交日资格核对，过渡未定时汇总也为 `UNKNOWN`。确认处分在施行前时按处分日规则及当日担保资格核对。普通个案跨施行日、至模拟日前已处分，原文仍未明确适用规则，保留 `UNKNOWN`。 | SRC-672 附則第1、3、7、8、23条，SRC-555 政令第340号 p1。测试 `PD-540 does not let an excluded filing-day sponsor determine an unresolved disposition`、`PD-540/565: an already disposed application with decision date %s` 和 `family stay disposition and former Technical Intern evidence follow the application dates`。 |
| 旧技能実習变更 | 以施行前递交、施行时尚在审且担保人在范围内的个案复现过渡 `UNKNOWN`，主线没有供家属本人确认旧技能実習及境内变更的问项。确认这组事实后，按旧例核对。模拟日前已处分的个案使用处分日证据。缺答或明确不符合特例时走一般过渡核对。施行后新设立的担保资格如何套用旧例仍待核实（PD-566）。 | SRC-672 附則第8条第2項第1号，所指旧入管法第20条第2項。测试 `SRC-672 Art. 8(2)(i) checks the dependent’s former Technical Intern change` 同时覆盖施行日、施行后处分及与同时申请 COE 互斥。 |
| 留学担保人 | 用主线的「其他已确认属于法定担保范围」录入留学担保，资格核对为 `MET`，主线无法识别日本語教育機関。现在明确选择「留学」时追问机构类别，确认 Q41 所指机构且为家属赴日申请时显示 `NOT_MET`，同时申请 COE 可确认赴日。机构、赴日情形或历史分类待确认时为 `UNKNOWN`。Q41 对此类担保人的境内申请未给出处理依据（PD-567）。旧链接的通用担保资格仍按原选项读取。 | SRC-706 Q41（原页锚点 `#q42`），SRC-452 本則的表「家族滞在」「留学」及令和6年法務省令第33号附則第1、3、4条。测试 `SRC-706 Q41 checks Student institution`、`SRC-452 guards Q41 historical classification` 和 `family stay Q41 institution answer is private while the Student path or its date is inactive`。 |

中英文问项、分享和引擎共用答项适用条件。改期保留本机答项，同一申请已记录且仍处于模拟时间范围内的处分日期可以继续使用。空白或非法枚举在读取草稿及分享链接时拒收，缺答与明确否答分别处理。

## 2. 怎么验证的

- 在 `origin/main` 的 `f1757bcb0e04a67d8c0670c49316b04237dab14f` 导出树中生成 17 组旧输入、草稿与分享链接，并生成一份旧游戏存档及其结局链接。用 `task 172 matches origin/main for unchanged Japan checks` 对照两种语言的完整引擎与 Web 结果。涉及行为变化的样本只放开家族滞在汇总和过渡检查，并逐项断言其新旧状态。用 `task 172 opens the origin/main Japan game save and its ending link` 回读旧存档和结局页。
- 定向引擎测试 56 项通过，定向 Web 测试 797 项通过。十二国 `source-page-links` 结果指纹通过，原指纹无需更新。
- 用 `shasum -a 256` 核对 SRC-672、SRC-452、SRC-706 所用的已归档快照，用原文核对条款与 Q41 锚点。SRC-706 复用同页的既有官方快照。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码 0，共 12,079 项通过、1 项跳过。
- `pnpm --filter web build` 退出码 0。回读日本问卷、结果、对比、政策和游戏静态文件，政策页链接指向 Q41 的 `#q42`。
- `git diff --check` 和 `node scripts/check-sensitive.mjs --all` 通过。另用同一敏感模式检查新增文件及解码后的分享载荷，未命中。

## 3. 没做或没验证的

- 浏览器、视觉和 e2e 验收由统筹在端口 4543 执行。Git 暂存、提交与后续发布由统筹执行。
- Q41 官网页面直接下载返回 403。官方在线索引与已归档的 `2026-11-23-jp-isa-immigration-qa.html` 中的 Q41 一致，采用该快照完成登记。

## 4. 发现与建议

- 仍需主管机关资料确认的情况已登记在 PD-540、PD-566、PD-567。PD-565 提示补同一申请的处分日期。

## 审核修正（review172-1）

### 1. 做了什么

建议的提交（PROGRESS 2511）为 `Fix: 补齐日本留学担保人的上陆基准排除选项（review172-1）`。

| 文件 | 改动 |
| --- | --- |
| `packages/policy-data/src/parameters/japan-family-stay-2027-04.ts`、`packages/engine/src/japan-full-family-stay.ts` | 新增已确认不属于「留学」第1号イ或ロ的课程类别。适用上陆基准且确认家属赴日时判 `NOT_MET`，同时申请 COE 也满足赴日条件。境内申请、赴日缺答及现有历史分类边界之前保留 `UNKNOWN`。 |
| `apps/web/i18n/countries/japan-form.ts` | 补中英文选项，以非日语教育的専修学校一般課程为例。沿用现有日期与担保模式绑定，分享只携带参与当前评估的课程和赴日证据，改期时本机草稿保留原答。 |
| `packages/engine/test/japan-family-stay.test.ts`、`apps/web/test/japan-questionnaire.test.tsx` | 表驱动覆盖施行边界、赴日与境内、赴日缺答、同时申请 COE、改期及还原、分享载荷与草稿回读。 |
| `docs/SOURCES.md`、`docs/pending-details.md`、`docs/tasks/reports/172-jp-family-stay-limits.md`、`PROGRESS.md` | 补 SRC-452 本則的表「家族滞在」及「留学」第1号イ・ロ・ハ定位，更新 PD-567 和本次交付记录。 |

### 2. 怎么验证的

- 用 `shasum -a 256` 核对已归档的 SRC-452 XML，摘要与登记一致。原文「家族滞在」行只引用「留学」第1号イ或ロ，専修学校一般課程列于第1号ハ。
- 新增的 14 个表驱动用例在修正前均失败。用 `pnpm exec vitest run` 定向跑 `japan-family-stay`、`japan-questionnaire`、`japan-task172-compat` 和 `share-backup`，共 794 项通过。原兼容测试用 `origin/main` 同一提交生成的 17 组旧输入、草稿和链接核对结果，并回读旧游戏存档和结局链接。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码 0，共 12,093 项通过、1 项跳过。
- `pnpm --filter web build` 退出码 0，生成日本问卷静态页，产物包含新选项的中英文文案。
- `git diff --check` 和 `node scripts/check-sensitive.mjs --all` 均通过。

### 3. 没做或没验证的

- Git 暂存、提交、浏览器视觉检查与 e2e 由统筹执行。来源复用已归档的 SRC-452 快照。

### 4. 发现与建议

- 审核列出的 `pendingOn` 冗余分享和更早历史课程的分类边界仍属范围外。PD-567 记录需要进一步确认的历史和境内情形。

## 审核修正（review172-2）

### 1. 做了什么

建议的 commit（PROGRESS 2512）为 `Fix: 按拟取得资格评估已处分的同时申请 COE（review172-2）`。

| 文件 | 改动 |
| --- | --- |
| `packages/engine/src/japan-full-family-stay.ts` | 同时申请 COE 时，问卷、引擎和分享共用递交日的拟取得资格及其留学机构答项。施行前已处分时按处分日适用的条文核对，结果注明评估依据。跨施行日的适用规则证据不足时，过渡检查和路径汇总继续为 `UNKNOWN`。 |
| `packages/engine/test/japan-family-stay.test.ts`、`apps/web/test/japan-questionnaire.test.tsx` | 表驱动覆盖处分日期边界、拟取得资格符合或排除、缺答与日期不符、留学机构分类、改期、本机草稿及分享回读。复现中担保人拟取得企業内転勤且尚未入境，施行前已处分时的担保资格检查由 `NOT_MET` 改为 `MET`。 |
| `docs/SOURCES.md`、`docs/pending-details.md`、`docs/tasks/reports/172-jp-family-stay-limits.md`、`PROGRESS.md` | 补 SRC-673 与 PD-540 对应的评估口径及交付记录。 |

### 2. 怎么验证的

- 用 `pdftotext -f 3 -l 3 -layout` 核对 SRC-673 第2节印刷 p2（PDF p3），并用 `shasum -a 256` 核对归档摘要。原文要求同时申请时填写拟取得的资格。处分择法与未明的过渡规则见 SRC-672 附則及 SRC-555 政令第340号 p1。
- 用 `git archive origin/main` 导出 `8e193884`，实际重新生成 17 组旧输入、草稿和链接及旧游戏存档、结局链接，核对登记的中英文输出指纹。既有基线逐项一致。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码 0，共 12,106 项通过、1 项跳过，包含本轮新增的 13 项回归及旧草稿、旧链接和游戏回读。
- `pnpm --filter web build` 退出码 0。核对了日本问卷、结果与对比静态产物，以及构建脚本产物中的新结果文案。`git diff --check` 和 `node scripts/check-sensitive.mjs --all` 通过。

### 3. 没做或没验证的

- Git 暂存、提交、浏览器视觉检查和 e2e 由统筹执行。沿用已归档的 SRC-673 快照。

### 4. 发现与建议

- 已知限制一。同一申请有有效处分日期时，模拟日移到处分之后、原状态确认日之前，分享可能随带冗余的 `pendingOn`。评估仍按有效处分日期处理。
- 已知限制二。PD-567 以 2024-04-26 为留学机构历史分类的支持起点。更早个案即使按当时省令可确定分类，仍可能得到 `UNKNOWN`。
