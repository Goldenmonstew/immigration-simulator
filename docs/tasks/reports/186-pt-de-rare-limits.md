# 任务 186 · 葡萄牙旧分享与德国引文

## 1. 做了什么

| 建议的 commit | 文件与改动 |
| --- | --- |
| `Fix: 恢复葡萄牙旧分享的改期住房证据并拒收无效枚举（任务 186）` | `apps/web/components/result-page.tsx`、`apps/web/lib/{country-module,portugal-draft,portugal-module,share}.ts`、`apps/web/test/{portugal,share-backup}.test.tsx`、`PROGRESS.md` 2680–2681。 |
| `Docs: 修正葡萄牙团聚法条与 FAQ 的引用落点（任务 186）` | `docs/{SOURCES,pending-details}.md` 的葡萄牙段落、`docs/tasks/reports/181-pt-ie-pending.md`、`apps/web/test/source-page-links.test.ts` 的葡萄牙引文用例、`PROGRESS.md` 2682。 |
| `Fix: 拆分德国历史责任与蓝卡指引的跨页引文（任务 186）` | `packages/policy-data/src/parameters/germany-2026-11.ts`、`packages/engine/src/{germany,germany-mobility}.ts`、`packages/engine/test/{germany,germany-citizenship}.test.ts`、`apps/web/lib/{germany-policy-rules,source-link}.ts`、`apps/web/test/{germany.test.tsx,source-page-links.test.ts}` 中德国改动、`apps/web/test/__snapshots__/{source-page-links,compare-snapshot-compat}.test.ts.snap`、`docs/{SOURCES,pending-details}.md` 的德国段落、`PROGRESS.md` 2683 和本报告。 |

建议提交均附 `Co-Authored-By: Codex gpt-6.2-sol <noreply@openai.com>`。

| 条目 | 主线复现、改法、原文定位与回归 |
| --- | --- |
| 葡萄牙永居住房 | 用 `origin/main` 的 v1 信封生成带住房证明的永居保留旧链接。把日期从获卡后移到获卡前，旧链接的 `PT-B04` 为 `UNKNOWN`，同一输入从本机草稿改期为 `MET`。保留旧链接自带的住房答项供日期对比，改期时由原有手续判断决定是否评估。原文为 SRC-123 art. 80(1)(d)（物理 p67）和 SRC-471 中 DR 84/2007 art. 64(1)(c)（物理 p23）。回归 `Portuguese permanent retention comparison restores legacy housing %s before card issue` 逐项比较缺答、明确没有、替代证明和有效证明，也核对发卡日回切、两种旧片段及本机草稿。 |
| 葡萄牙枚举 | 主线的已完成普通团聚续期链接把空白 `familyMeasures` 当作 `MET`。永居保留链接可载入未知的住房枚举，随后过滤掉该字段。新版在筛选显隐前用完整问卷定义校验草稿与链接，覆盖列表行、嵌套字段及多选成员。SRC-689 art. 2 修订的 art. 101(3)–(5)（物理 p5）规定融入措施及豁免。有效答项按原规则评估，缺答为 `UNKNOWN`，明确未完成为 `NOT_MET`。回归 `Portugal rejects empty and unknown enum values at decode for %s` 和 `Portugal rejects a blank family integration answer before assessing a completed link`。 |
| 葡萄牙引文 | 主线 PD-560 的 art. 101 链接使用审核记下的 art. 107 落点，SRC-730 将 FAQ Q13–16 合标为物理 pp10–12。官方公报的独立条文入口题名与正文确认为 art. 101。AIMA 快照中 Q13 在 p10，Q14 从 p11 起，团聚段 Q14(a) 在 p12，Q15 在 p13，Q16 在 p14。修正任务 181 报告、SOURCES 与 PD-560。续期身份凭证与递交后核查日仍欠官方规定，既有 `UNKNOWN` 保留在 PD-560。回归 `Portugal PD-560 and SRC-730 point to art. 101 and the physical FAQ pages`。[官方公报 art. 101](https://diariodarepublica.pt/dr/legislacao-consolidada/lei/2007-67564445-946245949) · [AIMA 国际保护 FAQ p12](https://aima.gov.pt/media/pages/documents/65bdef72e3-1738778874/pi_portugues.pdf#page=12) |
| 德国 SRC-106 | 主线把 Rdn. 39–44 标成 pp52–53，并把 Rdn. 14、137 放在同一链接。逐页确认 Rdn. 39 从物理 p52 起，Rdn. 40–43 从 p53 起，Rdn. 44 从 p54 起。行为能力豁免的 Rdn. 14、137 分别在 p46、p72。按起始页拆开并更新 PD-525。回归 `German historical responsibility and Blue Card guidance link to each physical start page` 及现有德国历史责任引擎、政策页测试。 |
| 德国 SRC-107 | 主线的蓝卡合引和旧引擎的单节引文都先打开物理 p117。逐页确认 Nr. 18c.2.1.1、18c.2.1.2 均从 p117 起，第二节续到 p118。Nr. 18c.2.1.3 自 p118 起，拆出单独链接并纠正旧单节定位。回归同上，另核对旧定位解析及 `27 months of Blue Card employment` 保留既有计算。 |

## 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码为 0。12,677 项通过，其中 Web 3,559 项、引擎 7,380 项、游戏 1,632 项。另有 1 项既有引擎测试跳过。
- 确认分支起点、跟踪引用及远端 `origin/main` 均为 `facede2b`，用 `git archive origin/main` 在 `<scratchpad>` 生成旧输入和 v1 分享。取样 56 组葡萄牙、4 组德国输入，逐项对照 1,288 个双语输出，覆盖直接评估、本机草稿、旧链接、结果页和改期。葡萄牙 1,242 项相同，另 16 项仅因 `PT-B04` 恢复旧住房答案及其派生总评而变动，2 条畸形链接被拒收。德国 28 项仅有引文定位变化，按本次修正映射引文后完整输出一致。新增回归直接断言检查和读回行为。
- `pnpm baselines:update` 通过，执行 404 项。仅重算德国四组快照，分别为定位链接、三日期双语评估、历史草稿与分享、情景对比。葡萄牙及其余国家的指纹与游戏内容包基线均相同。旧游戏存档及结局链接由既有兼容测试覆盖。
- 用 `pdftotext -f N -l N -layout` 逐页核对 SRC-106、SRC-107、SRC-730 及葡萄牙法条和条例，复算两份德国指引、AIMA FAQ 和三份葡萄牙公报 PDF 的 SHA-256，与来源登记一致。公报官方索引返回 art. 101 的独立条文标题与内容。 [官方公报 art. 101](https://diariodarepublica.pt/dr/legislacao-consolidada/lei/2007-67564445-946245949)

- `pnpm --filter web... --workspace-concurrency=1 build` 退出码为 0，导出 84 个静态页面。回读两国政策、结果及情景对比的六份 HTML，确认德国政策页 Rdn. 44 的链接落到物理第 54 页，Nr. 18c.2.1.3 落到第 118 页。
- `git diff --check`、`node scripts/check-sensitive.mjs --all` 与新报告文本的单独扫描均通过。

## 3. 没做或没验证的

- Git 暂存和提交由统筹执行。浏览器和 e2e 由统筹在端口 4564 执行。
- 本次复用已存档的原件及现有挂起项编号，未下载新快照或分配新 SRC、PD 编号。

## 4. 发现与建议

- 住房答项在旧链接已缺失时，改到初次申请仍为 `UNKNOWN`。PD-386 继续记录替代住房证明的个案认定，PD-560 继续记录难民团聚豁免的身份核查时点。
- SOURCES、pending-details 和来源链接测试在两组引文提交中共用。统筹可按国家分组暂存相应段落或用例。

## 审核修正（review186-1）

### 1. 做了什么

| 建议的 commit | 文件与改动 |
| --- | --- |
| `Fix: 旧葡萄牙分享仅导入当前评估答项（review186-1）` | `apps/web/components/result-page.tsx`、`apps/web/lib/{share,whatif}.ts`、`apps/web/test/share-backup.test.tsx`、`PROGRESS.md` 2684。结果页导入和编辑旧分享时按当前评估过滤住房。情景对比仍可从原链接读取住房，在获卡前按 SRC-123 art. 80(1)(d)（物理 p67）和 SRC-471 art. 64(1)(c)（物理 p23）评估，结果与原始本机草稿一致。 |
| `Fix: 更正德国历史责任指引节号（review186-1）` | `packages/policy-data/src/parameters/germany-2026-11.ts`、`packages/engine/test/germany-citizenship.test.ts`、`apps/web/test/{germany.test.tsx,source-page-links.test.ts}`、`apps/web/test/__snapshots__/{compare-snapshot-compat,source-page-links}.test.ts.snap`、`docs/{SOURCES,pending-details}.md` 的德国段落、`docs/tasks/reports/{155-us-de-guide-checks,180-jp-links-limits}.md`、`PROGRESS.md` 2685。BMI 指引的节号为 `10.1.1`，StAG 条文项号为 `Nr. 1a`。Rdn. 39、40–43、44 分别从物理 p52、p53、p54 开始。 |
| `Docs: 收窄 PD-560 庇护法引文页码（review186-1）` | `docs/pending-details.md` 的 PD-560 段落、`docs/tasks/reports/181-pt-ie-pending.md`、`apps/web/test/source-page-links.test.ts` 的葡萄牙用例、`PROGRESS.md` 2686 和本节。SRC-691 art. 6 修订 art. 41（物理 pp38–39）、art. 44（物理 p39）、art. 67（物理 pp43–44）。SRC-690 附件的 art. 42、68 分别在物理 p25、p30。 |

建议提交均附 `Co-Authored-By: Codex gpt-6.2-sol <noreply@openai.com>`。

### 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码为 0，12,681 项测试通过，1 项既有引擎测试跳过。葡萄牙回归覆盖四种住房答项与两种本机草稿状态，核对导入、编辑入口、改期和回切。
- 用 `git archive origin/main` 的实现生成旧草稿和旧链接，重放 1,288 个双语输出。葡萄牙 1,242 项一致，16 项是本任务预期的改期住房修正，2 条畸形链接按预期拒收。德国 28 项差异限于引文。单独从空存储打开旧永居链接，导入的草稿与 `origin/main` 逐字节一致。
- 用 `pdftotext -f N -l N -layout` 逐页核对 SRC-106、SRC-690、SRC-691，三份已存档快照的 SHA-256 与登记一致。`pnpm baselines:update` 通过 404 项，最终 diff 只更新德国四组引用相关快照。
- `pnpm --filter web... --workspace-concurrency=1 build` 退出码为 0，导出 84 个静态页面。回读两国政策、结果和情景对比页面，确认德国政策页上的更正标签和三个 PDF 跳页链接。`git diff --check` 和 `node scripts/check-sensitive.mjs --all` 均通过。

### 3. 没做或没验证的

- Git 暂存、提交、浏览器和 e2e 由统筹执行。三份引用快照均来自现有归档。

### 4. 发现与建议

- PD-560 继续记录 AIMA 续期核查凭证与时点的不确定性。旧分享缺少住房证据时，改到获卡前的 `PT-B04` 仍为 `UNKNOWN`。
- 两组引文共用 `docs/pending-details.md` 和 `apps/web/test/source-page-links.test.ts`，按国家暂存相应段落和用例。
