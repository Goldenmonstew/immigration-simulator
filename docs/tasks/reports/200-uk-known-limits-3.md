# 任务 200 · 英国保留申请答案与 PD-640 的其余已知限制

来源：任务 197 审核意见 review197-1 的风险 2、3 与任务 197 报告，按 brief 里的统筹决定处理。没有新增 SRC 或 PD 编号，也没有改政策数字。

## 1. 做了什么

### `7235661a` `Fix: 许可行改起始日时清空 Tier 2 保留申请答案（任务 200）`（事项 1）

- 问卷 `draftReducer` 的 `episode` 分支新增 `startChanged`：改动带有 `validFrom`，且与该行原来的起始日不同时，清空该行的 `retainedTier2Application`，只清这一项。改路线、改身份原有的清空项不变。主申请人与 principal 的许可行都经这条分支：principal 的许可行在编辑 principal 时的许可步骤里改起始日。
- 保留申请题本来就按「这段许可」提问：题面问「这段许可是否……」，提示 `swRowE.retainedHint`、`swRowE.principalRetainedHint` 自 review191-2 起写明该行的起止日（`{from}`、`{to}`），本任务没有改文案。改起始日后，题目重新显示为未答，提示显示新的起止日。
- 只改结束日、递交日或该行其他字段时，答案照旧保留。再次填入相同的起始日不算改动。
- 引擎、分享过滤与解码器未改。旧草稿与旧链接里已有的答案照旧读取，结果与主线相同。
- `docs/contracts.md` 的 `retainedTier2Application` 说明补：问卷提示写明该行的起止日，改动该行的起始日时只清空此项；路线、身份与起始日都不变时，改该行其他字段（包括结束日）不影响此项。
- 新增回归（`apps/web/test/uk-sw-settlement-191.test.tsx`，主申请人与 principal 各一组，每组中英两项）：
  - `the %s’s permission row given another start date drops its retained application answer (%s)`：沿用任务 197 的 `expectRetainedDropped`。第一段答「否」、第二段答「是」时，两项薪资为 `UNKNOWN / UNKNOWN`。把第二段的起始日从 2023-01-01 改为 2022-12-15 后，第二段答案被清空；两段的保留申请题仍都显示，第二段为未答；两项薪资为 `PASS / FAIL`。另走一遍「先手动清空第二段答案，再改起始日」，草稿与结果都与前者相同。本机草稿、`#s`、`#draft` 回读都带第一段的「否」、不带第二段答案，结果与本机一致。改起始日后，最终步骤的保留申请提示写明新的起止日（2022-12-15 至 2027-01-01）。
  - `a new end date keeps the %s’s retained application answer (%s)`：第二段答「是」并填 Row E 证据，结果为 `PASS / PASS`。在许可步骤里再次填入同一起始日、把结束日改为 2027-03-01 后，答案保留，结果仍为 `PASS / PASS`。本机草稿、`#s`、`#draft` 回读都保留两段答案，结果与本机一致。
  - 只改递交日的情形由任务 197 的 `moving the filing date keeps the %s’s retained application answer (%s)` 覆盖（改递交日后再改结束日，答案保留）。该回归未改，照旧通过。
- 既有回归均未改写。
- `PROGRESS.md` 第 2910 条。

### 本次提交 `Docs: 在线核对 SI 2000/2629 与 DMG memo，PD-640 维持待确认（任务 200）`（事项 2）

按 brief 在线只读核对，只打开 HTML 页面，没有下载或打开任何 PDF、XML。

| 文件 | 所见 | 对 PD-640 的意义 |
| --- | --- | --- |
| SI 2000/2629 原文（made），legislation.gov.uk，reg. 2(c)(i) | 替换 Income Support Sch. 2 para. 6。(1)(b) 允许 “an enhanced disability premium to which paragraph 13A applies” 叠加；(2) 写 “An enhanced disability premium in respect of a person shall not be applicable in addition to” pensioner premium（para. 9、9A）或 higher pensioner premium（para. 10）。 | 与现行措辞相同，没有点明子女一项。 |
| 同上，reg. 3(b)(i)、4(b)(i)、5(c)(i)、5(c)(iv) | 给 Housing Benefit Sch. 2 para. 6(2)、Council Tax Benefit Sch. 1 para. 6(2)、JSA Sch. 1 paras. 7(2)、20C(2) 写入的条文开头相同，都没有出现 child 或 young person。 | 各制度写法一致，没有另作说明。 |
| 同上，reg. 2(c)(ii)–(iii) 与 reg. 2(a)–(b) | (c)(ii) 插入 para. 13A，其中 (2)(a) 写子女资本超额时不适用；(c)(iii) 在 para. 15 加入 (8) 一项。reg. 2(a) 把 reg. 44 的 “personal allowance and disabled child premium, if any,” 改为 “personal allowance, any disabled child premium and any enhanced disability premium”；reg. 2(b) 在 reg. 57(1)(b) 加入 “any enhanced disability premium in respect of such a child or young person;”。 | 子女一项只出现在子女的资格、子女收入与 liable relative payments 的计算里，没有与 pensioner premium 一起出现。 |
| 同上，Explanatory Note | 共三段，只说明 regs. 2–5 分别修订哪部规章、在附表增加这项 premium 并作相应修订。 | 没有提到 pensioner premium、family 或子女。 |
| gov.uk 的 DMG memos 发布页（HTML） | 附件全部是 PDF，没有 HTML 附件。更新记录：2022-08-30 “Published DMG 3/22: The Adult Disability Payment - IS, JSA, SPC, ESA and DLA.”；2024-01-11 “Removed DMG Memo 03/22 and DMG Memo 09/21 as these are now incorporated within the DMG chapters”；2025-04-16 增加 DMG memo 06/25（Legacy Benefits and State Pension Credit，关于 The Social Security (Scotland) Act 2018 (Disability Assistance) (Consequential Amendments) Order 2025），标 PDF、156 KB、14 页。 | DMG 23180–23181 标注的两份 memo 都没有 HTML 页面：3/22 已从该页移除，06/25 只有 PDF，未获下载授权，没有打开。 |

- 没有官方文字明确写到子女那一项，PD-640 保持 `UNKNOWN`。引擎、问卷文案与参数未改。没有登记新来源，SRC-813–814 与 PD-641–642 未用。
- `docs/pending-details.md`：PD-640 补上述核对的文件与条款，所在小节标题补任务 200。
- 本报告，`PROGRESS.md` 第 2911 条。

### 按 brief 不处理

- 旧草稿与旧链接里在本任务之前已经带着的过时答案：系统无从判断一个已存答案是否过时，解码器与分享过滤不清理，照旧读取，结果与主线相同。
- 另一段许可上隐藏的 Row E 答项在重新出现保留申请时恢复显示：这是任务 189 的日期绑定设计（隐藏答项保留，条件恢复时恢复），未改。改起始日清空唯一的「是」之后，同样适用这一设计。

## 2. 怎么验证的

- 事项 1：
  - 先写回归、后改代码。分支起点与 `origin/main` 相同（`d7fc3dd5`）。在未改的 reducer 上，起始日的 4 项回归全部失败，失败点是第二段仍带「是」（`[false, true]`）；结束日的 4 项通过，说明这条路径的结果与 `origin/main` 相同。改动后 `apps/web` 的 `pnpm exec vitest run test/uk-sw-settlement-191.test.tsx` 通过 85 项（原有 77 项与新增 8 项）。
  - 确认提示断言不是空转：把断言里的结束日临时改为 2027-01-02，起始日的 4 项全部失败；改回后通过。
  - 提交前 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && VITEST_MAX_WORKERS=4 pnpm test` 与 `pnpm --filter web build` 退出码 0：Vitest 通过 13,914 项、跳过 1 项（error-report 3、policy-data 69、engine 7,665、game 1,632、web 4,545），仓库脚本 `node --test` 通过 34 项，静态页面 84 个。
- 事项 2：
  - 用只读网页抓取工具打开 legislation.gov.uk 上 SI 2000/2629 的 made 全文页、regs. 2–5 分页与 Explanatory Note 页，以及 gov.uk 的 DMG memos 发布页，逐条追问原文短句。reg. 2(c)(i) 的 para. 6(2) 与 regs. 3–5 的对应条文各在分页上单独核对一次。没有保存页面。
  - 提交前同一组门禁命令退出码 0，数字与事项 1 相同：Vitest 通过 13,914 项、跳过 1 项，`node --test` 通过 34 项，静态页面 84 个。
- 每个提交前 `git diff --check`、改动的 TypeScript 文件的 Prettier 检查与 `node scripts/check-sensitive.mjs --all` 通过，提交经过仓库的 `pre-commit` 与 `commit-msg` hook。
- 事项 1 的第一次门禁日志用了 `<scratchpad>` 里的通用文件名，被同时运行的任务 201 的同名日志覆盖，读不出结果。停掉后改用带任务号的文件名重跑，上面的数字来自重跑。

## 3. 没做或没验证的

- e2e、浏览器截图与视觉验收由统筹执行。改起始日后保留申请题重新显示为未答、提示显示新的起止日，只在静态渲染的测试里核对，未在浏览器中查看。未推送、未开 PR、未合并 main。
- Memo DMG 06/25 只有 PDF，未获下载授权，没有打开。Memo DMG 3/22 已从 gov.uk 移除，没有去网页存档里找。
- 在线核对的页面没有归档。抓取工具返回的是按提问摘出的原文短句，不是整页保存。
- 按 brief 不处理的两项见第 1 节。

## 4. 发现与建议

- 要排除 Memo DMG 06/25，需用户本人授权下载：`https://assets.publishing.service.gov.uk/media/67ffaac1ed87b816085467a8/dmg-memo-06-25.pdf`（gov.uk 标 PDF、156 KB、14 页），拟用文件名 `2025-04-16-uk-dmg-memo-06-25.pdf`，要看的是它对 DMG 23180–23181 的改动。从标题看，它处理苏格兰残障补助的相应修订，未必涉及 premiums 叠加。归档后可登记为 SRC-813。
- 至此 SI 2000/2629 原文与 Explanatory Note、现行附表 2（SRC-811）与 DMG 第 23 章（SRC-812）都没有明写子女一项。要确定 PD-640，可能还要找上诉裁决或 DWP 的其他官方说明，超出本任务范围。
- 日期控件每次改动都会触发清空：起始日一改，答案即清空，改回原日期也不恢复。这与改路线、改身份后再改回的处理相同。
- 并行任务共用 `<scratchpad>` 与 git stash 列表：
  - 本任务曾用 git stash 暂存事项 2 的文档改动，让事项 1 单独过门禁。统筹提醒 stash 列表各 worktree 共用后，按哈希取回，只 drop 本任务那一条，此后不再使用 stash。
  - 第一次门禁日志被覆盖，见第 2 节。另外，任务开始时抽取的 DMG 第 18、19、49–51 页写进 `<scratchpad>/dmg/`，覆盖了任务 197 的同名逐页抽取。两者用同一 PDF 与同样的 `pdftotext -layout` 选项，内容应相同，任务 197 也已合并。
  - 建议 brief 要求临时文件名带任务号。
