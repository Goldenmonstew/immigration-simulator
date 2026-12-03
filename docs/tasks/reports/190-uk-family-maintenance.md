# 任务 190 · 英国指定福利供养与住宿测算

## 1. 做了什么

**建议的 commit** `Feat: 实现英国伴侣指定福利的供养与住宿测算（任务 190）`

- **参数与引擎** `packages/policy-data/src/{index.ts,parameters/uk-family-maintenance.ts}`、`packages/engine/src/{index.ts,types.ts,rules/current-law/family.ts,rules/current-law/family-maintenance.ts,rules/current-law/shared.ts}`。
- **问卷与分享** `apps/web/app/uk/simulate/{form-kit.tsx,steps/benefits.tsx,steps/family-maintenance.tsx}`、`apps/web/i18n/{en,zh-CN}.ts`、`apps/web/lib/{questionnaire,sources,uk-draft}.ts`。
- **测试与基线** `packages/engine/test/{current-law-routes.test.ts,__snapshots__/bilingual.test.ts.snap}`、`apps/web/test/{current-law-inputs.test.tsx,share.test.ts}`。
- **来源与交接** `docs/{SOURCES,pending-details}.md`、`docs/review/adviser-packet.md`、`PROGRESS.md` 第 2760 条、本报告。提交可附 `Co-Authored-By: Codex gpt-6.2-sol <noreply@openai.com>`。

| 项目 | 规则 ID、原文定位与实现 | 与主线输出的差异和测试 |
| --- | --- | --- |
| 供养金额 | `CL-FAMILY-FINANCIAL` 的指定福利替代分支。SRC-024 E-ILRP.1.3(1A)、E-LTRP.3.1(c)、3.3、3.7(c)，SRC-053 ¶11–12B、¶18–20 与 SRC-054 pp9–10、12–18。用已核对的当期周净收入及 FM-SE 合规现金储蓄，储蓄按定居规则除以 52 周并向下舍入至便士。扣每周有凭证的住房成本与 Council Tax 后，以便士比较，等于基准也达标。 | 指定福利替代分支从统一 `UNKNOWN` 改为按证据给出 `PASS`、`FAIL` 或 `UNKNOWN`。通过一般收入或储蓄路径的既有输出继续依原分支。测试 `adequate maintenance compares weekly pence at and below the decision-day benchmark`、`a partner’s specified benefit: adequate maintenance, unknown under PD-075 only when income and savings fall short`。 |
| 家庭费率与日期 | `CL-FAMILY-FINANCIAL`。按 SRC-054 p9 取决定日的费率，从 SRC-780 pp7–8、SRC-781/782 art. 1(3)(g)、art. 20(3)–(5) 及 Schedules 2–3 登记 2025/26 与 2026/27 成年伴侣、受抚养子女和已确认适用的 premiums。决定日缺答、未登记、年度切换起始日不确定或家庭档未确认时继续 `UNKNOWN`，见 PD-620、PD-621。 | 旧答项缺少这些字段时保持 `UNKNOWN`。新答项有独立决定日，跨生效期按适用档比较。测试 `adequate maintenance counts the qualifying children and confirmed premiums`、`adequate maintenance uses the decision date across the registered rate periods`。 |
| 福利证据与住宿 | `CL-FAMILY-FINANCIAL`。SRC-053 ¶12(i)–(ii)、¶12A(f) 与 ¶D，SRC-024 E-LTRP.3.3(b)、3.4、3.9，SRC-054 pp18、20、22–26。收集指定福利和财务证据的明确确认，并核对按申报的合法占有、家庭专用空间、无 public funds 依赖、居住密度及公共卫生合规。金额达标且两项均确认才通过。明确无法满足为 `FAIL`，证据或合规状态仍有待核对则为 `UNKNOWN`，见 PD-075、PD-622。 | 旧答项没有证据或住宿确认时保持待确认。测试 `adequate maintenance distinguishes missing confirmations from explicit no`。 |
| 答项显隐和旧链接 | 五年伴侣主申请路径且申报伴侣在领取指定福利时显示供养问卷。同一路径判断用于分享和引擎分支。改模拟日时保留原递交日与决定日，只有匹配原递交日才读取这组证据。明确答否与缺答分开，旧版载荷可读，非法日期、布尔值和 premium 键被拒收。 | 旧草稿及旧链接继续用既有读回格式。测试 `family financial controls follow eligible episodes on either timeline in %s`、`family maintenance shares dated confirmations and reuses them only for the matching application`、`UK draft and share decoders reject invalid family maintenance answers`。各路径的规则选择沿用现有聚合。五年路径因财务不满足退回 Long Residence 时，既有英语和 Life in the UK 说明可随候选路径切换。 |

## 2. 怎么验证的

- 定向执行 `pnpm --filter @uk-immigration/engine exec vitest run --maxWorkers=4 test/current-law-routes.test.ts` 通过 39 项。执行 `pnpm --filter web exec vitest run --maxWorkers=4 test/current-law-inputs.test.tsx test/share.test.ts` 通过 78 项。
- `pnpm baselines:update` 通过，Web 367 项、引擎 33 项、游戏 4 项。按国家与检查核对差异。英国旧例 `CL-FAMILY-FIVE-YEAR-PARTNER-BENEFIT` 的 `CL-FAMILY-FINANCIAL` 仍为 `UNKNOWN`，更新说明和来源，汇总去掉该分支已不使用的收入和普通储蓄假设。另以 `pnpm --filter @uk-immigration/engine exec vitest run --maxWorkers=4 --update=all test/golden.test.ts` 更新同一英国案例的 adviser packet，golden 结论 JSON 无变化。其他国家、Web 兼容基线及游戏基线没有差异，既有游戏存档与结局链接读回用例继续覆盖。未新增冻结主线输出的 JSON。
- 根目录 `pnpm lint` 和 `pnpm typecheck` 通过。修正 Web 来源目录中的 SRC-783 后，重跑 Web lint、typecheck 及来源目录和分享测试，定向 61 项通过。
- 按验收命令的包顺序串行完成测试。游戏多种子回归耗时较长，改用 `pnpm --filter @uk-immigration/game exec vitest run --testTimeout=60000 --maxWorkers=4 --reporter=verbose` 确认进度，再执行 `pnpm --filter web test`。Vitest 合计通过 12,843 项，跳过 1 项既有引擎测试。游戏通过 1,632 项，Web 通过 3,682 项。
- `node --test scripts/` 通过 34 项。`pnpm --filter web... --workspace-concurrency=1 build` 生成 84 个静态页面，英国问卷、结果和政策页面的 HTML 产物均存在且非空。
- `git diff --check`、`node scripts/check-sensitive.mjs --all` 和四个新增文件的敏感信息检查通过。
- 交叉核对两份年度命令、DWP 确定费率表与下一年度提案，复算四份快照 SHA-256，与 `docs/SOURCES.md` 一致。

## 3. 没做或没验证的

- Git 暂存和提交由统筹执行。浏览器视觉验收及 e2e 由统筹在端口 4581 执行。
- 私有来源目录只读，四份快照暂存于 `<scratchpad>`。已按归档文件名、URL 和 SHA-256 登记，待统筹归档。
  - SRC-780 `2026-02-16-uk-benefit-and-pension-rates.pdf`
  - SRC-781 `2025-03-12-uk-benefits-uprating-order.pdf`
  - SRC-782 `2026-03-02-uk-benefits-uprating-order.pdf`
  - SRC-783 `2026-11-11-uk-proposed-benefit-and-pension-rates.html`

## 4. 发现与建议

- 2027/28 年度费率仍为提案。切换周缺少同等家庭的 benefit week 起点，其他家庭档及个案证据或 EX.1 例外亦可能待核，见 PD-620 至 PD-622。工具依据用户已核对的适用 premiums 和住宿合规确认计算，保留这些项目的未确认状态。
