# 任务 183 · 日本家族滞在与结果页的罕见情形

## 1. 做了什么

| 建议的 commit | 文件 |
| --- | --- |
| `Fix: 按适用省令核对日本留学担保课程（任务 183）` | `apps/web/app/japan/simulate/page.tsx`、`apps/web/i18n/countries/japan-form.ts`、`apps/web/lib/{japan-draft,japan-fields,sources}.ts`、`apps/web/test/japan-questionnaire.test.tsx`、`packages/engine/src/{index,japan-full-family-stay}.ts`、`packages/engine/test/japan-family-stay.test.ts`、`packages/policy-data/src/parameters/japan-family-stay-2027-04.ts`、`docs/{SOURCES,pending-details}.md`、`PROGRESS.md` 的 2620。 |
| `Test: 回读日本旧链接再次分享后的双语结果（任务 183）` | `apps/web/test/japan-task172-compat.test.ts`、`PROGRESS.md` 的 2621。 |
| `Fix: 核对日本跨午夜结果缓存的本机草稿（任务 183）` | `apps/web/components/result-page.tsx`、`apps/web/lib/storage.ts`、`apps/web/test/share-backup.test.tsx`、`PROGRESS.md` 的 2622 及本报告。 |

| 条目 | 在 `origin/main` 的复现与差异 | 改法、原文定位和测试 |
| --- | --- | --- |
| 1. 早期课程 | 在 2016-07-21 模拟，或以该日为适用日，填入课程与留空的完整结果同为 `UNKNOWN`，旧版仍显示课程题并编码课程类别和日期绑定。 | 问卷和分享复用引擎的课程适用判断。未核实日期隐藏题目，再分享时排除类别及绑定，本机旧草稿保留原答。SRC-724 版本目录及最早固定版的本則表「家族滞在」和「留学」第1号イ・ロ・ハ，早期原文缺口沿用 PD-567。测试 `family stay keeps unverified historical Student courses only in the local draft` 两组，分别覆盖模拟日和适用日，以及本机、`#s=`、`#draft=`。 |
| 2. 同时申请 COE | 2024-04-24 递交、2027-04-02 模拟，同一申请把处分日从 2024-04-25 改为 2024-04-26。旧问卷沿用通用的范围确认，再分享回读仍为 `MET`。 | 保留拟取得资格的递交日绑定，另记通用课程答项所用省令的评估日。同一版本内改期可继续使用，切换版本时资格检查为 `UNKNOWN`，问卷提示重答，分享排除旧答。仅改期时保留答项，返回原版本恢复。旧档按原情景打开时保留结果，改变适用版本前记录原版本。定位为 SRC-673 第2节印刷第2页（PDF 第3页），SRC-725、SRC-741 本則表「家族滞在」和「留学」第1号イ・ロ・ハ，以及 SRC-741 改正附則第1、3、4条。原文未说明旧版确认如何证明新版分类，登记 PD-593。测试 `simultaneous COE reconfirms the Student sponsor course after an ordinance change`、`SRC-725/452: joint COE course confirmation follows the assessed ordinance version`。 |
| 3. 旧链接再分享 | 任务 177 的 17 组兼容用例原先保留编码指纹和原链接评估指纹。实际再分享回读在主线对照中通过。 | `baseline jp / engine, old draft and share` 的每组用例，分别从旧 `#s=`、`#draft=` 读取再分享，重新打开新链接后对照原链接的完整双语结果。政策来源不适用。 |
| 4. 本机结果缓存 | 无片段结果页在隐藏期间跨午夜，另一标签页保存新草稿后重新挂接，旧版仍显示原草稿结果。 | 日本本机缓存命中时核对实际保存的草稿内容。新草稿直接进入评估。同一草稿保留跨午夜前的提示，恢复可见时刷新。分享页仍以链接识别情景。测试 `Japanese local result remount across midnight accounts for another tab saving a new draft` 两组，并继续通过任务 178 现有 `Japanese shared comparison and editing keep their own scenario across another tab save and midnight` 用例。政策来源不适用。 |

## 2. 怎么验证的

- 分支起点与 `origin/main` 均为 `facede2bda8eb957564390e85ae7261e8b1c272d`。在该代码上用新增用例复现早期课程泄漏、COE 改期后仍 `MET`、无片段结果页显示旧草稿。17 组旧链接加上再次回读断言均通过。
- 用 `git archive origin/main` 在 `<scratchpad>` 独立生成 299 组旧样本，其中 282 组为日期、课程、同时申请、家属赴日和处分日组合，17 组来自既有链接。逐项比较两种语言的直接引擎、Web 评估、本机草稿、旧 `#s=` 和旧 `#draft=`，共 2,990 份完整结果一致。回归保留直接断言和既有基线。
- `pnpm baselines:update` 通过 Web 367 项、引擎 33 项、游戏 4 项。日本及其他国家既有评估、来源链接、旧档和游戏快照均无差异。日本旧游戏存档与结局链接由 `baseline jp / game save and ending link` 覆盖。
- 用 e-Gov 官方固定版 XML 核对令和6年法務省令第33号首次施行版，与 SRC-724、SRC-725、SRC-452 的表格逐项对照，并复核 SRC-673 的官方 PDF 存档。SRC-741 的 URL、定位及 SHA-256 已登记。
- 首轮全量测试发现 SRC-741 缺网页 URL 映射，已补入 `apps/web/lib/sources.ts`。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 重跑通过，共 12,598 项通过，1 项既有引擎测试跳过。`pnpm --filter web build` 通过，生成 84 个静态页面，含日本问卷和结果页。
- `git diff --check` 与 `node scripts/check-sensitive.mjs --all` 通过。新增报告另行核对。

## 3. 没做或没验证的

- 浏览器视觉检查和 e2e 由统筹执行，约定端口为 `4561`。提交由统筹代办。
- 首轮交付时 SRC-741 快照暂存于 `<scratchpad>`。审核修正时已在私有快照库核对该文件及 SHA-256。

## 4. 发现与建议

- 2016-07-22 前的完整施行版本仍待核实，相关结果沿用 PD-567 的 `UNKNOWN`。

## 审核修正（review183-1）

### 1. 做了什么

**建议的 commit** `Fix: 按课程条文变化核对日本留学担保答项（review183-1）`

- 文件为 `apps/web/app/japan/simulate/page.tsx`、`apps/web/i18n/countries/japan-form.ts`、`apps/web/lib/{japan-draft,japan-policy-rules,sources}.ts`、`apps/web/test/japan-questionnaire.test.tsx`、`apps/web/test/__snapshots__/source-page-links.test.ts.snap`、`packages/engine/src/{index,japan-full-family-stay}.ts`、`packages/engine/test/japan-family-stay.test.ts`、`packages/policy-data/src/parameters/japan-family-stay-2027-04.ts`、`docs/{SOURCES,pending-details}.md`、本报告与 `PROGRESS.md` 第 2623 行。

| 审核项 | 修正及原文定位 |
| --- | --- |
| 2026-04-01 漏版 | 登记 e-Gov 固定版 SRC-742。令和8年法務省令第12号附則规定施行日，同版本則表的「留学」第1号イ、ハ加入専修学校専攻科。「家族滞在」仍限第1号イ或ロ。旧代码把该日前后的范围确认视作同一版，现跨组时要重新核实。 |
| 通用排除跨版沿用 | 按 SRC-725、SRC-741、SRC-742 本則表的实际变化，通用范围内和范围外答项均绑定课程版本。跨组后资格为 `UNKNOWN`，无效答项和未用的家属赴日答项排除在分享之外，本机保留，改回原组可恢复。旧链接缺版本记录时按原情景回读，编辑时补记原依据。旧草稿里此前未参与评估的处分日开始适用时，仍按此前采用的版本核对旧答。已更新 PD-567、PD-593。 |
| 2023-08-01 不应重答 | 从 SRC-724 目录的 18 份 XML 抽取「家族滞在」条件栏和「留学」第1号イ・ロ・ハ正文。家族滞在栏逐版相同，留学第1号形成三组。2016-07-22 至 2023-08-01 的施行版同组，2024-04-26 至 2025-10-16 的施行版同组，2026-04-01 至 2027-04-01 的施行版同组。2023-08-01 仍可引用较晚的 SRC-725，原分类继续有效。 |
| 过渡窗口外无法输入处分日 | SRC-110 第7条第1項第2号、第7条の2第1項把上陆审查及 COE 审查指向省令基准。SRC-741 改正附則第1、3、4条及 SRC-742 改正附則没有为家族滞在的课程范围保留递交日旧例。已选择留学担保、且递交日和模拟日跨课程组时，可录入已知处分日，模拟核对当天生效的课程条文。该日期应落在递交日至模拟日之间。它只用于课程核对，担保状态日期与 2027 年过渡判断继续各自取证。缺少有效处分日时仍显示递交日的模拟核对。 |

### 2. 怎么验证的

- 引擎和问卷回归按日期及两种通用答项枚举相关版本边界，覆盖旧数据、问卷重填、无效日期、本机回读、两种分享链接及改回日期恢复。用例含 `course confirmation from %s to %s invalidates only on changed provisions`、`joint COE course $institution from $originalDecision to $otherDecision`、`Student course decision before the transition`、`legacy %s filed under the old course criteria`。
- 用 e-Gov XML 逐版比较正文，并重新校验 SRC-741 和新增快照的 SHA-256。实时 e-Gov 修订目录的 18 个 ID 与存档匹配。已确认 SRC-741 在私有快照库。来源链接逐项对照只增加 SRC-741、SRC-742，定向重算日本来源链接基线。
- 用独立的 `origin/main` 代码生成 551 组旧草稿和链接。共比较 7,714 份完整中英文结果，5,938 份逐项一致，1,536 份只更新课程依据或说明，240 份因本机旧数据中的处分日开始参与课程核对而更新状态。2,204 次旧链接再分享回读与各自的原链接结果一致。既有旧档及游戏的版本基线同步验证。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过，共 12,625 项通过、1 项既有引擎测试跳过。
- `pnpm --filter web build` 通过，生成 84 个静态页面，含日本问卷和结果页。`git diff --check` 与 `node scripts/check-sensitive.mjs --all` 通过。

### 3. 没做或没验证的

- 浏览器视觉检查、e2e 和提交由统筹执行。
- 私有快照目录拒绝写入。新增六份 XML 已按归档路径登记，文件暂存于 `<scratchpad>`，待统筹同步。
  - `2024-06-10-jp-egov-landing-criteria.xml`
  - `2025-09-30-jp-egov-landing-criteria.xml`
  - `2025-10-16-jp-egov-landing-criteria.xml`
  - `2026-04-01-jp-egov-landing-criteria.xml`
  - `2026-11-16-jp-egov-landing-criteria.xml`
  - `2027-04-01-jp-egov-landing-criteria.xml`

### 4. 发现与建议

- 2016-07-22 前的课程条文及境内个案的处理依据仍按 PD-567、PD-593 跟踪。
