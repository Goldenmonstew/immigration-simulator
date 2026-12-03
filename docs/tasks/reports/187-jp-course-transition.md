# 任务 187 · 日本留学课程的叠加过渡

## 1. 做了什么

**建议的 commit** `Fix: 按处分日省令核对日本同时申请 COE 的留学课程（任务 187）`

- `packages/engine/src/{index,japan-full-family-stay}.ts`、`packages/engine/test/japan-family-stay.test.ts`、`packages/policy-data/src/parameters/japan-family-stay-2027-04.ts`
- `apps/web/app/japan/simulate/page.tsx`、`apps/web/i18n/countries/japan-form.ts`、`apps/web/lib/{japan-draft,sources}.ts`、`apps/web/test/japan-questionnaire.test.tsx`
- `docs/{SOURCES,pending-details}.md`、本报告及 `PROGRESS.md` 第 2700 行

| 项目 | 复现、改法及与主线的差异 | 原文定位与测试 |
| --- | --- | --- |
| 同时申请留学与家族滞在 COE，处分跨课程及入管法两次改定 | 先在与 `origin/main` 一致的代码上复现 2026-03-31 递交、2027-04-01 处分、2027-04-02 模拟。处分日保存在草稿和分享里，课程仍按递交日检查，按处分日版确认的范围内课程得到 `UNKNOWN`。修正后取处分日版，确认属于イ或ロ时课程检查为 `MET`，明确确认在范围外时为 `NOT_MET`。仍用递交日绑定拟取得的担保资格。缺答、课程答项来自旧组或旧档缺少新组确认时，课程检查为 `UNKNOWN`。问卷显示处分日，提示按该版确认。改期保留本机答项，分享带上有效处分日及有效课程确认。2027 年施行前后一旦课程正文相同，已按该组确认的答项可以沿用。 | SRC-110 第7条第1項第2号、第7条の2第1項；SRC-673 第2节印刷 p2（PDF p3）；SRC-724、SRC-725、SRC-741、SRC-742、SRC-760 的本則表「家族滞在」及「留学」第1号イ・ロ・ハ。SRC-741 改正附則第2至4条及 SRC-742 改正附則没有将本案课程分类固定到递交日。本次复现用例的处分日版为 SRC-760，相关课程文字自 SRC-742 起一致。测试 `joint Student COE filed $filing and decided $decision uses $source`、`joint COE across both reforms reconfirms %s under the decision-date criteria`。 |
| 普通跨施行日申请的整体处分依据 | 同一用例的整体路径与过渡检查仍为 `UNKNOWN`。路径解释说明课程核对使用处分日，同时提示向主管机关核对整体处分的过渡依据。若申请在施行前已有处分，整体仍按已确定的规则核对。 | SRC-672 附則第1、3、7、8、23条，SRC-760 的令和7年法務省令第45号附則第1、5、6条，以及 SRC-761 第13、14条和附則。第45号附則的上陆基准过渡条款涉及特定技能。原文未给出普通家族滞在 COE 在施行时未决的整体处置依据，登记 PD-605。上述两项测试均断言整体状态。 |

## 2. 怎么验证的

- 新增引擎日期矩阵在主线上先复现 10 组失败。矩阵覆盖 2023-08-01、2024-04-26、2026-04-01 和 2027-04-01 前后的 45 组按时序有效的递交和处分组合。Web 用例模拟实际问卷改期和重答，核对缺答、旧草稿、两类旧分享链接、重新分享及结果回读。
- 逐版抽取 e-Gov 存档中 18 个版本的本則表。家族滞在栏一致，留学第1号イ・ロ・ハ形成三组。2023 年版沿用此前分类，2024 年版和 2026 年版分别修改分类，2027 年版沿用 2026 年版。复核 SRC-724、SRC-725、SRC-741、SRC-742、SRC-760 的修订 ID 和 SHA-256，另核对 SRC-672 及 SRC-761 的过渡条文。
- 从独立的 `git archive origin/main`（`b58f4067`）生成 585 组旧草稿及其链接，并加上任务 172 的 17 组旧输入。逐项对照 6,020 份完整双语结果，覆盖直接引擎、Web 评估、本机草稿和两类旧分享。差异仅出现在本次指定的同时申请 COE 情形，限于课程检查、路径说明及相关待定事项。2,408 次双语再分享结果回读与原链接一致。日期矩阵直接断言既有规则和本次变更，无新增冻结 JSON。
- `pnpm baselines:update` 通过，Web 367 项、引擎 33 项、游戏 4 项。日本和其他国家的快照均无差异，旧游戏存档与结局链接仍由 `baseline jp / game save and ending link` 覆盖。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过，共 12,821 项通过，1 项既有引擎测试跳过。
- `pnpm --filter web build` 通过，生成日本问卷及结果页的静态产物。
- `git diff --check`、`node scripts/check-sensitive.mjs --all` 和新增报告的敏感信息检查通过。

## 3. 没做或没验证的

- 浏览器视觉验收和 e2e 由统筹执行，约定端口为 `4571`。Git 暂存与提交由统筹代办。
- 私有快照目录只读。SRC-760 使用已落档的快照。新下载的 SRC-761 快照 `2027-04-01-jp-egov-ikusei-transitional-order.xml` 暂存于 `<scratchpad>`，URL 与 SHA-256 已按归档路径登记。

## 4. 发现与建议

- PD-605 保留普通同时申请 COE 在施行时尚未处分的整体依据缺口。2016-07-22 前的历史课程和境内申请处理继续由 PD-567、PD-593 跟踪。

## 审核修正（review187-1）

### 1. 做了什么

**建议的 commit** `Fix: 保留日本留学课程确认及其省令版本（review187-1）`

- 文件为 `packages/engine/src/index.ts`、`packages/engine/src/japan-full-family-stay.ts`、`apps/web/lib/japan-draft.ts`、`apps/web/test/japan-questionnaire.test.tsx`、`PROGRESS.md` 第 2701 条及本报告。
- 按任务 189 的做法，有意放宽「分享只带当前评估用到的答项」。当前所选的留学担保路径及仍匹配的申请可分享原课程答复和确认日期。引擎按该日期对应的省令版本核对，版本不符时为 `UNKNOWN`，改回原处分日后与同一份本机草稿恢复相同的结果。
- 审核用例中，2026-03-25 递交、按 2027-04-01 的处分日确认「日本語教育機関」，处分日改为 2026-03-30 时课程检查为 `UNKNOWN`。从链接回读并改回 2027-04-01 后，课程检查恢复 `NOT_MET`，整体路径仍为 `UNKNOWN`（PD-605）。课程版本沿用 SRC-724、SRC-725、SRC-741、SRC-742、SRC-760 的本則表「家族滞在」及「留学」第1号イ・ロ・ハ。

### 2. 怎么验证的

- 定向测试 44 项通过，覆盖新旧链接格式、跨版本与同版本改期、范围内与范围外确认、缺答、无效枚举及日期拒收，以及切换路径或申请后过滤链接答项。修正前，同组回归复现了确认丢失或跨版本沿用的问题。
- 用 `origin/main`（`b58f4067`）生成旧草稿和分享，连同冻结样本回放 602 组输入。6,020 份完整双语评估与本轮修正前一致，对比主线的差异限于任务 187 已实现的叠加过渡行为。2,408 次双语再分享回读保持一致。复算的五份课程省令快照 SHA-256 均与 `docs/SOURCES.md` 一致。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过。Vitest 通过 12,793 项，跳过 1 项既有引擎测试。仓库脚本通过 34 项。`pnpm --filter web build` 通过，日本问卷及结果页的静态 HTML 均存在且非空。`git diff --check` 和 `node scripts/check-sensitive.mjs --all` 通过。

### 3. 没做或没验证的

- Git 暂存、提交及浏览器和 e2e 由统筹执行。本轮复用现有政策参数、来源档案和待确认条目。

### 4. 发现与建议

- 已生成且缺少确认日期的链接无法恢复该证据。发送方可从仍保存原确认的本机草稿重新分享。
