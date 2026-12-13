# 任务 223 来源检查规则修正

## 1. 做了什么

实现：Codex gpt-6.2-sol（沙箱不能提交，由统筹提交）。实际提交：

- `e94589e2` Fix: 按合并后补审收紧 GOV.UK、BVerwG 与 Content API 三条来源检查规则，SRC-271 截止日写明含当日（PROGRESS 3600–3603；同一文件内三条规则无法按区块分开暂存，合为一次提交）
- 本报告与 PROGRESS 3604 另一提交；PROGRESS 行号原拟 3200 起，与另一会话已合入 main 的 3200–3206 冲突，改到 3600 段

下表为各项改动：

| 记录 | 建议提交说明 | 文件与改动 |
| --- | --- | --- |
| 3600 | `Fix: 收紧 GOV.UK 页头更新日期识别` | `check-sources.mjs`、`check-sources.test.mjs`、任务 218 报告。通过 `data-ga4-link` 的 `content history` 识别 `Updated:` 项，只略过紧邻 `See all updates` 链接的独立日期。 |
| 3601 | `Fix: 限定 BVerwG 引用建议后缀识别` | `check-sources.mjs`、`check-sources.test.mjs`、任务 217 报告第 6 节。以引文和 ECLI 两个文字节点识别引用建议，只略过引文末尾独立的 `BVerwG-RD`。 |
| 3602 | `Fix: 限定 GOV.UK Content API 时间戳归一化` | `check-sources.mjs`、`check-sources.test.mjs`、任务 218 报告。略过顶层 `updated_at` 与 `links.manual` 对象项的 `public_updated_at`，其余内容照常比较。 |
| 3603 | `Docs: 澄清 SRC-271 递交截止日与 AIPP 说明` | `docs/SOURCES.md` 的 SRC-271 e、任务 217 报告第 1 节。2026-12-31 是最后发证日，当日获发推荐证书者可在 2027-06-30 当日递交，2027-07-01 起停止收件。AIPP 小节仍保留，删去的是页首的历史说明。 |
| 3604 | `Docs: 记录任务 223 审核修正与验证` | 本报告与对应的 `PROGRESS.md` 记录。 |

## 2. 怎么验证的

- `pnpm --filter @uk-immigration/policy-data exec vitest run test/check-sources.test.mjs -t 'task 21[78]'` 在实现前复现三组误判。修正后，`pnpm --filter @uk-immigration/policy-data test` 通过，共 7 个文件、74 个测试，含原有 `markup-only` 断言及新增回归。
- `pnpm --filter @uk-immigration/policy-data lint` 通过。`npx prettier --check packages/policy-data/scripts/check-sources.mjs packages/policy-data/test/check-sources.test.mjs` 在格式化后通过。
- `node --input-type=module` 内存探针通过 `parseRegister` 选取登记快照，验证原始 SHA-256 与登记一致。23 份英国 Immigration Rules HTML 只改 `Updated:` 日期，3 份 Content API JSON 分别试改顶层 `updated_at` 及同时改 `links.manual[0].public_updated_at`，均为 `markup-only`。2 份 SRC-435 HTML 分别在 2 处和 1 处新增独立的 `BVerwG-RD` 后缀，均为 `markup-only`。
- 核对 SRC-271 e 的本地快照。最后发证日、递交截止日和停止收件日见 2026-12-08 快照第 304–309 行，保留的 AIPP 小节见第 539–544 行。2026-11-29 快照第 304 行载有原页首 AIPP 历史说明。
- `git diff --check` 通过。本次 7 个文件的差异复核与敏感信息检查通过，确认 `PROGRESS.md` 只追加新节。

## 3. 没做或没验证的

- 未联网抓取或保存页面，真实快照仅用于本地模拟比对。未运行 `pnpm baselines:update`、全量测试或构建。
- 实现者未暂存、提交或推送（由统筹提交）。历史 `PROGRESS.md` 条目保留，任务 223 的新节记录修正。

## 4. 发现与建议

| 审核意见 | 处理 |
| --- | --- |
| 问题 1 · GOV.UK HTML 吞掉具有政策含义的日期 | 3600。限制元数据项和紧邻链接的日期节点。同一项内带正文或位于别处的日期，以及 `Applications close:` 的日期变化，均为 `changed`。 |
| 问题 2 · BVerwG 规则吞掉判决正文和长标记的一部分 | 3601。按两个文字节点锚定整个引用建议块。判决正文中出现 ECLI 及 `BVerwG-RD`、引文中出现 `BVerwG-RD-Archiv` 的回归均为 `changed`。 |
| 问题 3 · SRC-271 e 的截止日及 AIPP 描述有歧义 | 3603。登记与任务 217 报告明确截止日包含当天，并指出删去的是页首说明。 |
| 风险 1 · `links` 形状异常会中断比较 | 3602。覆盖 `links` 缺失、为 `null`、`manual` 为对象及数组项为 `null`。仅变更顶层 `updated_at` 时为 `markup-only`，同时变更标题时为 `changed`。 |
| 风险 2 · 其他链接关系的 `public_updated_at` 被忽略 | 3602。只略过 `links.manual` 对象项的公开更新时间，`links.related[0].public_updated_at` 变化为 `changed`。 |
| 建议 · 复用现有 HTML 规则和 JSON 分流，补回归并检查差异 | 保留 `renderedElements` 和 `normalizerFor`，在原三组测试内补齐回归，用登记快照验证原有分类，并复核本次差异。 |

## 5. 统筹复核

- `pnpm --filter @uk-immigration/policy-data lint` 通过；`pnpm --filter @uk-immigration/policy-data test` 通过（7 个文件、74 个测试）；Prettier 检查通过。
- 现网实测：英国 26 个 Immigration Rules 快照对照现网页面，全部为"正文一致、标记变化"。
- 模拟：两份 BVerwG 快照的引用建议加上后缀为"正文一致、标记变化"，同时改动其他正文为"正文变"。
