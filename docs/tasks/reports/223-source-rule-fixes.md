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

## 6. 审核修正（review223-1，Codex）

| 审核意见 | 处理 | 建议提交说明 |
| --- | --- | --- |
| 问题 1 · GOV.UK 页头规则吞掉政策生效日期 | 3605。整个 `Updated:` 项须恰好有 `日期 -`、`See all updates` 两个归一化文字节点，才略过独立节点中的日期。说明文字被 `<span>` 隔开时，生效日期变化为 `changed`。删除已无调用方的 `followedBy`。 | `Fix: 按完整元数据项识别 GOV.UK 更新日期` |
| 风险 · 更新链接内多一层标签会报正文变化 | 3605。链接文字外包 `<span>` 后，单独改 `Updated:` 日期仍为 `markup-only`。任务 218 报告已同步。 | 同问题 1 |
| 问题 2 · BVerwG 正文中的完整引文被当作引用建议 | 3606。SRC-435 两份快照的引用建议均在 `li` 中，见 1 C 12.10 快照第 419–424、536–541 行及 1 C 21.09 快照第 471–476 行。规则要求 `li` 恰好有 `Zitiervorschlag`、引文、ECLI 三个归一化文字节点，只略过引文末尾独立的 `BVerwG-RD`。在 `Gründe` 中的相同引文和 ECLI，或在缺少标题的 `li` 中增删后缀，均为 `changed`。任务 217 报告已同步。 | `Fix: 按引用建议列表项识别 BVerwG 后缀` |
| 问题 3 · SRC-271 e 的证书有效期表述 | 3607。来源登记和任务 217 报告写明常设 RCI Program 推荐证书有效期最长 12 个月，签发的经济发展机构可撤销。依据为 SRC-271 e 的 2026-12-08 快照第 606 行。 | `Docs: 更正常设 RCI Program 推荐证书有效期` |
| 建议 · 直接测试非数组的 `links.manual` | 3608。`links.manual` 为对象时，单独把其中的 `public_updated_at` 从 `a` 改为 `b`，验证结果为 `changed`。任务 218 报告已同步。 | `Test: 核对非数组 manual 的时间戳变化` |

- 建议将本节及 PROGRESS 3609 归入 `Docs: 记录任务 223 第一轮审核修正`。
- `pnpm --filter @uk-immigration/policy-data exec vitest run test/check-sources.test.mjs -t 'task 21[78]'` 在代码修正前复现两组失败。修正后，`pnpm --filter @uk-immigration/policy-data lint`、`pnpm --filter @uk-immigration/policy-data test`（7 个文件、74 个测试）及 `npx prettier --check packages/policy-data/scripts/check-sources.mjs packages/policy-data/test/check-sources.test.mjs` 均通过。
- `node --input-type=module` 用 `parseRegister` 选择并核对本地快照的 SHA-256，再用 `compare` 模拟比对。23 份 Immigration Rules HTML 只改 Updated 日期（含链接文字内嵌 `<span>` 的变体）、3 份 Content API JSON 只改两个时间戳、2 份 BVerwG HTML 在共 3 处引用建议中只加后缀，均为 `markup-only`。附加说明中的生效日期、非数组 `links.manual` 的时间戳、`Gründe` 内完整引文的后缀及无 `Zitiervorschlag` 标题时的后缀变化均为 `changed`。另核对 SRC-271 e 快照的登记哈希与有效期原文。
- `git diff --check` 通过。差异限于指定的 7 个文件，`PROGRESS.md` 只追加 3605–3609，新增行敏感信息检查无命中。
- 本轮只使用本地快照，未联网抓取或保存页面，未运行全仓测试或重算基线。实现者未暂存、提交或推送，由统筹按上表提交。
