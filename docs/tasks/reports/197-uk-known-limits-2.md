# 任务 197 · 英国两项已知限制（续）与来源表空行

来源：审核意见 review194-2 的风险 1、2，以及任务 194 报告「发现与建议」中一级来源表的空行。

## 1. 做了什么

### `13203676` `Fix: 许可行改动路线时清空 Tier 2 保留申请答案（任务 197）`（事项 1）

- 问卷 `draftReducer` 的 `episode` 分支：`routeChanged` 时把 `retainedTier2Application` 与 `socCode`、`salary`、`immigrationSalaryList`、`skilledWorkerRowE` 一并清空。主申请人与 principal 的许可都经这条分支：principal 的许可行在编辑 principal 时的许可步骤里改路线，保留申请题在最终步骤以 `principal: true` 作答，一处改动两处生效。
- 只改模拟递交日，或路线不变时改该行其他字段（包括再次选择同一路线、改结束日），答案照旧保留。改身份（MAIN 与 DEPENDANT 互换）不属于路线改动，本提交未处理；第 1 轮收尾按统筹决定一并清空。
- 引擎、分享过滤与解码器未改。旧草稿与旧链接里已有的答案照旧读取，结果与主线相同。
- `docs/contracts.md` 的 `retainedTier2Application` 说明补一句：此项属于该段许可本身，问卷改动该行的路线时随 `socCode`、`salary`、`skilledWorkerRowE` 一并清空，路线不变时改该行其他字段不影响此项。
- 新增回归（`apps/web/test/uk-sw-settlement-191.test.tsx`，主申请人与 principal 各一组，每组中英两项）：
  - `the %s’s permission row switched to another route and back drops its retained application answer (%s)`：审核复现。第一段答「否」、第二段答「是」时，两项薪资为 `UNKNOWN / UNKNOWN`。把第二段改为 Global Talent 再改回 Skilled Worker，并填入另一段许可的日期、SOC 与薪资后，第二段答案被清空，保留申请题重新显示为未答，两项薪资为 `PASS / FAIL`。另走一遍「先手动清空第二段答案，再改日期」，草稿与结果都与前者相同。本机草稿、`#s`、`#draft` 回读都带第一段的「否」、不带第二段答案，结果与本机一致。
  - `moving the filing date keeps the %s’s retained application answer (%s)`：第二段答「是」并填 Row E 证据，结果为 `PASS / PASS`。递交日改为 2026-12-15，再在许可步骤里重新选择同一路线、改结束日，答案保留，结果为 `UNKNOWN / UNKNOWN`（Row E 证据绑定原递交日，任务 189 的既定设计）。改回 2026-12-03 后恢复 `PASS / PASS`。两个日期下，本机草稿、`#s`、`#draft` 回读都保留两段答案，结果与本机一致。
- 既有回归均未改写。
- `PROGRESS.md` 第 2881 条。

### `19df934e` `Docs: 复核附表 2 第 6(2) 段的子女项，PD-640 维持待确认（任务 197）`（事项 2）

按归档快照重新核对后，原文不能单独确定 para. 6(2) 是否涵盖子女的 enhanced disability premium。可查的 DWP 指引只有 PDF，未获下载授权。结果保持 `UNKNOWN`，代码与文案未改。

| 条文 | 快照所见 | 对 PD-640 的意义 |
| --- | --- | --- |
| SRC-811 Sch. 2 para. 6(1)(b)、6(2) | 6(1)(b) 允许 enhanced disability premium 叠加，受 6(2) 限制。6(2) 写 “An enhanced disability premium in respect of a person shall not be applicable in addition to” pensioner premium（paras. 9、9A）或 higher pensioner premium（para. 10）。 | 没有点明子女一项。涵盖时按 para. 5 只计两项中较高的一项，不涵盖时按 6(1)(b) 叠加，两种读法的周基准不同。 |
| SRC-811 para. 13A(1)、(1ZA) | 2013 年（SI 2013/388、2013/591）替换后的条件只列申请人和未达 state pension credit 领取年龄的伴侣。 | 现行文本里没有子女满足 13A 条件的依据。 |
| SRC-811 para. 13A(1A)、13A(2)(a) | (1A) 处理子女死亡后的延续。(2) 写 “the person to whom sub-paragraph (1) refers is (a) a child or young person”。 | 13A 所说的 person 包括子女。 |
| SRC-811 Part IV para. 15(8)(a)–(c) | (a) 按每名子女计。(b) 写 “each person who is neither (i) a child or young person; nor (ii) a member of a couple”。 | 附表 2 的 person 包括子女，支持把 6(2) 读作也涵盖子女一项，但仍属推断。 |
| SRC-781、SRC-782 Sch. 3 para. 15(8) 与 art. 20(2)(b) | 结构与 SRC-811 相同。脚注只说明该项由 SI 2000/2629 加入、经 SI 2003/455 修订。art. 20(2)(b) 保留 13A(2)(a) 的 £3,000。 | 没有关于叠加的说明。 |
| SRC-780 pp7–8 | 只列 enhanced disability 的单身、子女、伴侣三档周额。 | 没有关于叠加的说明。 |

- 在线只读核对（未下载文件，未登记来源）：legislation.gov.uk 上 SI 2000/2629 原文（made）reg. 2(c) 插入的 para. 13A(1) 为 “(a) the claimant; or (b) a member of the claimant’s family, who is aged less than 60”，para. 6(2) 的措辞与现行相同。SI 2003/455 Sch. 1 para. 20(c)(i) 把 13A(1)(b) 的 “a member of the claimant’s family” 改为 “the claimant’s partner (if any)”。可见子女一项来自 2000 年原文，但两者都没有说明 6(2) 的范围。
- DWP Decision Makers' Guide 第 4 卷第 23 章（Normal amount payable，Income Support 与 JSA 的适用额及 premiums）是可能写明这一点的官方指引。gov.uk 发布页显示第 4 卷的附件全部是 PDF，第 23 章 761 KB、188 页，2026-04-22 更新。读取须下载文件，未获用户本人授权，没有打开，也没有登记 SRC-812。
- `docs/pending-details.md`：PD-640 写入上述核对的条文与文件、两种读法的差别和解锁条件，所在小节标题补任务 197。
- `PROGRESS.md` 第 2882 条。

### 本次提交 `Docs: 删去一级来源表 SRC-462 与 SRC-200 之间的空行并补任务报告（任务 197）`（事项 3）

- 删去 `docs/SOURCES.md` 一级来源表中 SRC-462 与 SRC-200 之间的空行，自 SRC-200 起的各行回到表格内。其余内容未改。
- 本报告，`PROGRESS.md` 第 2883 条。

## 2. 怎么验证的

- 事项 1：
  - 先写回归、后改代码。在未改的 reducer 上，路线往返的 4 项回归全部失败：第二段仍带「是」，两项薪资为 `UNKNOWN / UNKNOWN`，与审核复现相同。改递交日的 4 项与该文件既有的 65 项全部通过，说明这条路径与主线行为一致（HEAD 只比 `origin/main` 多一个 AGENTS.md 文档提交，代码相同）。改动后 `apps/web` 的 `pnpm exec vitest run test/uk-sw-settlement-191.test.tsx` 通过 73 项。
  - 用 `<scratchpad>` 里的临时测试副本打印未改代码下的回读：本机草稿、`#s`、`#draft` 都带回第二段的「是」，结果均为 `UNKNOWN / UNKNOWN`。
- 事项 2：
  - `shasum -a 256` 复算 SRC-780、SRC-781、SRC-782、SRC-811 快照，与 `docs/SOURCES.md` 登记一致。
  - SRC-811 快照用 `<scratchpad>` 里的临时 Python HTML 转文本脚本读出 Part III paras. 4–14B 与 Part IV para. 15。SRC-781 用 `pdftotext -layout -f/-l` 读 p14、pp33–35，SRC-782 读 pp14–15、pp33–35，SRC-780 读 pp7–8。
  - 在线只读打开 gov.uk 的 DMG 第 4–7 卷发布页（HTML），以及 legislation.gov.uk 上 SI 2000/2629 reg. 2 与 SI 2003/455 Sch. 1 para. 20 的原文页（HTML）。没有打开任何 PDF。
- 事项 3：用 `<scratchpad>` 里的临时脚本调用 `packages/policy-data/scripts/check-sources.mjs` 的 `parseRegister`，比较 HEAD 与改后的 `docs/SOURCES.md`。两次都解析出 1,149 条快照、514 个 SRC 编号，逐条相同。一级来源节共 522 行 SRC，按 Markdown 连续表格计，改前只有 191 行在表内（到 SRC-462 为止），改后 522 行全部在表内，节内不再有空行。
- 每个提交前 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 与 `pnpm --filter web build` 退出码 0：Vitest 通过 13,349 项、跳过 1 项（error-report 3、policy-data 69、engine 7,661、game 1,632、web 3,984），仓库脚本 `node --test` 通过 34 项，静态页面 84 个。三次的数字相同。
- 每个提交前 `git diff --check`、改动文件的 Prettier 检查与 `node scripts/check-sensitive.mjs --all` 通过，提交经过仓库的 `pre-commit` 与 `commit-msg` hook。
- 来源链接、各国评估、旧档与游戏快照的基线测试均通过，没有快照差异，未运行 `pnpm baselines:update`。

## 3. 没做或没验证的

- e2e、浏览器截图与视觉验收由统筹执行。事项 1 会改变问卷上可见的行为（路线往返后保留申请题显示为未答），未在浏览器中查看。未推送、未开 PR、未合并 main。
- DWP Decision Makers' Guide 第 4 卷第 23 章没有读取，PD-640 仍为 `UNKNOWN`。没有使用 SRC-812–813 与 PD-641–642。
- 没有另建 `origin/main` 检出。改递交日路径「结果与 origin/main 相同」的依据，是把 reducer 换回 HEAD 版本后同一组回归通过。
- 此前在路线往返中留下旧答案的旧草稿与旧链接照旧读取，解码器不清理，结果与主线相同。改身份的处理见第 1 轮收尾。

## 4. 发现与建议

- 要确定 PD-640，可经用户授权归档 DMG 第 4 卷第 23 章（<https://assets.publishing.service.gov.uk/media/69e0f95b98c6c9802f7ed9c7/dmg-Ch-23.pdf>，拟用文件名 `2026-04-22-uk-dmg-vol4-ch23.pdf`，归档时按 PDF 内的版本日核对），核对其中 enhanced disability premium 与 pensioner、higher pensioner premium 叠加的段落。指引写明子女一项也受 para. 6(2) 限制时，可把 `enhancedDisabledChild` 从 `incomeSupportPremiumOverlaps.unsettledWithPensioner` 移到 `notWithPensioner`；写明不受限制时，从 `unsettledWithPensioner` 移除，按 para. 6(1)(b) 叠加。两种情形都要相应改写引擎说明、premiums 提示与 PD-640。
- 本计算器按 SRC-054 计入子女额，依据保留这些项目的版本。现行 para. 13A(1) 不再列子女，子女 enhanced disability premium 依据的 2000 年原文不在 SRC-811 快照里。若要从原文层面记录这一点，可考虑归档 SI 2000/2629 与 SI 2003/455 的原文页。

## 第 1 轮收尾（统筹决定）

统筹决定许可行改身份时也清空保留申请答案，与改路线同样处理。本轮仍在当前分支修改，未推送，未合并 main。

### 1. 做了什么

#### 本次提交 `Fix: 许可行改身份时同样清空 Tier 2 保留申请答案（任务 197）`

- 问卷 `draftReducer` 的 `episode` 分支：`roleChanged` 时也清空 `retainedTier2Application`，与这条分支在改身份时已清空的 `skilledWorkerRowE`、`immigrationSalaryList` 相同；改路线时照旧清空。主申请人与 principal 的许可行共用这条分支。
- 原因：Skilled Worker 行从 MAIN 改为 DEPENDANT 时，从属许可不问保留申请，答案隐藏但留在草稿里；改回 MAIN 后旧答案重新生效。现在改身份后，该行的保留申请题重新显示为未答。
- 只改递交日，或路线与身份都不变时改该行其他字段（包括再次选择同一路线与同一身份、改结束日），答案照旧保留。引擎、分享过滤与解码器未改，旧草稿与旧链接里已有的答案照旧读取。
- `docs/contracts.md` 的说明改为：问卷改动该行的路线时随 `socCode`、`salary`、`skilledWorkerRowE` 一并清空，改动该行的身份（主申请人与 dependant 互换）时随 `skilledWorkerRowE` 一并清空；路线与身份不变时改该行其他字段不影响此项。
- 回归（`apps/web/test/uk-sw-settlement-191.test.tsx`）：
  - 路线往返回归的步骤提取为 `expectRetainedDropped`，断言不变。
  - 新增 `the %s’s permission row switched to DEPENDANT and back to MAIN drops its retained application answer (%s)`，主申请人与 principal 各一组，每组中英两项。第一段答「否」、第二段答「是」时，两项薪资为 `UNKNOWN / UNKNOWN`。把第二段改为 DEPENDANT 再改回 MAIN 后，第二段答案被清空，保留申请题重新显示为未答，两项薪资为 `PASS / FAIL`。另走一遍「先手动清空第二段答案」，草稿与结果都与前者相同。本机草稿、`#s`、`#draft` 回读都带第一段的「否」、不带第二段答案，结果与本机一致。
  - 改递交日回归在许可步骤里另外重新选择同一身份（MAIN），答案照旧保留。
- `PROGRESS.md` 第 2884 条。

### 2. 怎么验证的

- 把 `apps/web/lib/questionnaire.ts` 临时换回 `7b93d719` 的版本时，新增的身份往返 4 项全部失败，失败点是第二段仍带「是」；路线往返与改递交日的 8 项通过。换回本次改动后 12 项全部通过。
- 提交前 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 与 `pnpm --filter web build` 退出码 0：Vitest 通过 13,353 项、跳过 1 项（error-report 3、policy-data 69、engine 7,661、game 1,632、web 3,988，web 比上一轮多出新增的 4 项），仓库脚本 `node --test` 通过 34 项，静态页面 84 个。
- `git diff --check`、改动文件的 Prettier 检查与 `node scripts/check-sensitive.mjs --all` 通过，提交经过 `pre-commit` 与 `commit-msg` hook。

### 3. 没做或没验证的

- e2e、浏览器截图与视觉验收由统筹执行。改身份后保留申请题重新显示为未答，未在浏览器中查看。未推送、未开 PR、未合并 main。
- 此前在身份往返中留下旧答案的旧草稿与旧链接照旧读取，解码器不清理，结果与主线相同。

### 4. 发现与建议

- 无新增。
