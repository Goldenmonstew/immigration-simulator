# 任务 131：马来西亚完整版规则引擎——Codex 补做复查的修正（recheck-91）

实现者：Claude Opus 5.5（Claude Code 子 agent）。对应 PR #91（任务 113）的 Codex gpt-6.2-sol 补做复查。

## 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
| --- | --- | --- |
| 1540 | `Fix: 马来西亚 WAS 不把 DE Rantau 与就业准证合并的年限算作最早日期（recheck-91）` | **问题 1**。SRC-505 §5.4(b) p21 列 Pas Penggajian / Pas Pelajar / Pas Lawatan Ikhtisas / Pas Residen"selama lima (5) tahun berterusan"，专业访问准证（含 DE Rantau）能否与之后的就业准证合并计算未写明（PD-426）。问卷的"专业访问准证（含 DE Rantau）"不区分 DE Rantau，`my.pr.qualifying-pass` 改为分两种口径计算：专业访问准证单独，及其余三种准证合并；两者都按原有的 6 个月中断规则（PD-407）。只有把专业访问准证与其余准证合并才满 5 年时，该项为 `UNKNOWN` 并挂 PD-426；只有合并才更早的日期不作最早日期，改在说明里写出合并后的日期。不涉及专业访问准证、或只有专业访问准证时，结果与原来相同。复现（模拟日 2026-11-28，DE Rantau 2023-01-01 至 2024-12-31，EP 至 2029-12-31）：`FUTURE` 2028-01-01 → `FUTURE` 2030-01-01（附续签假设），该项 `NOT_MET`，说明列出合并后 2028-01-01；到 2028-01-01 重算为 `UNKNOWN`（PD-426），最早日期仍为 2030-01-01。PD-426 处理方式同步补写。回归测试：`recheck-91 > WAS does not date permanent residence on DE Rantau time joined to an Employment Pass (#1)`、`WAS still counts five years on one kind of pass, or on passes the guideline lists together (#1)`（同一次提交里还加了问题 2 的测试，下一次提交修好）。 |
| 1541 | `Fix: 马来西亚公民配偶准证的永久居留提示补结婚年限并与配偶路径一致（recheck-91）` | **问题 2**。`my.pass.spouse-ltsvp` 的 `my.pass.pr-link` 中英文补上结婚年限（妻 3 年、夫 5 年，取 `prWife.marriageYears`、`prHusband.marriageYears`）与"未分居、未离婚"（SRC-505 §5.1(c)–(d) p18、§5.2(c)–(d) p19，来源定位由 §5.1(d)、§5.2(d) 改为 (c)–(d)）。关系为公民之妻、之夫时，再按永久居留配偶路径（`assessPrSpouse`）的年限判定写明已满足、最早满足日或无法满足，两处结论一致。复现（2025-01-01 结婚、2025-02-01 起持证、模拟日 2026-11-28）：提示写最早 2028-01-01，与 `my.pr.wife` 的 `FUTURE` 2028-01-01 一致。回归测试：`recheck-91 > the spouse pass names the marriage years the permanent residence route needs (#2)`。 |
| 1542 | `Fix: 马来西亚政策页条件目录补 WAS 合并专业访问准证的待确认事项（recheck-91）` | 问题 1 跟进：政策页条件目录一致性测试的随机答案会走到新的 PD-426，目录样本补一组专业访问准证后接就业准证、合并才满 5 年的完全外国人类答案，`my.pr.qualifying-pass` 在政策页列出 PD-426。 |
| 1543 | `Docs: 任务 131 报告（recheck-91）` | 本报告。 |

**风险（Residence Pass 与 RP-T 长期离马）**：核对后不改代码，只写进报告。SRC-508 Conditions 写"has resided in Malaysia for at least three (3) years / five (5) years on a valid long term pass"，SRC-525 Eligibility 写"Has worked in Malaysia for a minimum of three (3) consecutive years"。两份原文都要求在马居住或工作，但都没有给出离境多久算中断的口径；问卷的出境记录也只在归化与公民之妻登记两条路径下询问（`apps/web/lib/malaysia-fields.ts` 的 `trips` 字段 `for: ['cit-naturalisation', 'cit-wife']`），只选 Residence Pass 或 RP-T 时引擎拿不到出境记录。按 brief，不满足"来源有可操作口径且问卷已收集出境记录"，未改引擎、未登记 PD。

## 2. 怎么验证的

- 先写测试：`cd packages/engine && npx vitest run test/malaysia-full.test.ts -t recheck-91`，改代码前 2 项失败（WAS 实际 `2028-01-01`；配偶准证提示不含结婚年限），1 项（不合并的情形）通过；修好后马来西亚引擎 130 项全过，原有用例的预期没有改。
- `packages/engine` 的 `tsc --noEmit` 通过。
- 完整验收 `VITEST_MAX_WORKERS=2 pnpm lint && pnpm typecheck && VITEST_MAX_WORKERS=4 pnpm test && pnpm build`：lint、typecheck 通过；test 中 error-report 3 项、policy-data 23 项、engine 6137 项（1 项跳过）通过；game 的 `test/balance.test.ts` 有 2 项在本机高负载下超时（135 s），单独重跑该文件 13 项全过，未改代码。之后 web 单测发现政策页条件目录一致性测试失败（缺 PD-426，见 1542），修正后 `test/malaysia.test.tsx` 41 项通过，web 其余 54 个文件此前已通过；`pnpm --filter web lint`、`typecheck` 与 `pnpm build` 退出码 0。
- 端口 4491 确认空闲后 `cd apps/e2e && E2E_PORT=4491 npx playwright test tests/malaysia.spec.ts --project=desktop --reporter=line`：2 项通过；随后删除 `apps/e2e/test-results`，端口无残留进程。

## 3. 没做或没验证的

- 风险一条按上面的理由只写进报告，没改 Residence Pass 与 RP-T。
- 没有在浏览器里看页面：改动只改变 WAS 的准证年限一项与配偶准证一项说明的文字和状态，由页面单测与马来西亚 e2e 覆盖。完整验收因 game 超时中断，web 单测与 build 是之后分开补跑的，没有再从头跑一遍完整链。
- 没有新增问卷选项，旧草稿与分享链接的回读不受影响；共用回读与分享文件未改。
- 未往 `policy-sources/` 加文件，也不需要新的来源快照。

## 4. 发现与建议

- **对游戏分支（任务 115）的影响**：行为变化的 condition 只有两处。
  - `my.pr.was` / `my.pr.qualifying-pass`：准证记录同时含专业访问准证与就业、学生或 Residence Pass，且只有合并才满 5 年时，由 `MET` 改为 `UNKNOWN`（PD-426）；只有合并才更早时，路径最早日期改为不合并的日期（可能改为续签假设下的日期，或在不合并就没有日期时变为 `UNKNOWN`）。只含专业访问准证、或不含专业访问准证时不变。
  - `my.pass.spouse-ltsvp` / `my.pass.pr-link`：状态不变（仍为已知的信息项），只改说明文字与来源定位。
- 问卷可以把 DE Rantau 从"专业访问准证"中分出来，这样普通专业访问准证与就业准证合并时就不必待确认；这要改问卷选项与旧答案回读，本次未做。
- 若日后要处理风险一条，需要先在问卷里对 Residence Pass、RP-T 也询问出境记录，并等官方给出居住中断的口径。

## 审核修正（review131-1）

### 1. 做了什么

| PROGRESS | commit | 内容 |
| --- | --- | --- |
| 1544 | `Fix: 马来西亚 WAS 按已录入的换证时间线计算分组年限，合并跨中断时挂 PD-407（review131-1）` | **问题 1**：分组计算时，如果某组最后一段准证到期后，已录入另一组的准证接着有效，该组就不再假设原准证续签（该组单独计算没有日期）。复现（模拟日 2026-11-28，专业访问准证 2025-01-01 至 2026-12-31，EP 2027-01-01 至 2031-12-31）：最早日期由 `FUTURE` 2030-01-01（不带提示）改为 `FUTURE` 2032-01-01（附续签假设），合并才达到的 2030-01-01 只写进说明（PD-426）；模拟日移到 2027-01-01 时同样是 2032-01-01。**风险 1**：只有合并、且把 6 个月以内的中断也算作持有才满 5 年时，说明写明要靠中断，同时挂 PD-407 与 PD-426（SRC-505 §5.4(b) p21）。PD-426 的处理方式同步补写。 |
| 1545 | `Fix: 马来西亚配偶准证的永久居留提示带续签前提并分开重申等待期（review131-1）` | **问题 2**：配偶路径的日期依赖续签假设时，提示里的日期注明"前提是最后一段准证到期后续签、不中断"。通用说明补上妻类准证"递交时仍有效"（SRC-505 §5.1(d) p18 "masih sah laku semasa permohonan dilakukan"），以及夫类"中断不得超过 6 个月"（§5.2(d) p19 "tidak boleh terputus melebihi enam (6) bulan"），数字取参数文件。没有关系、结婚日或持证记录时只显示通用说明，不推算日期。**风险 2**：年限日期不再计入重申等待期；曾被拒且还在等待期内时，另写"上次于某日被拒，须满 1 年、即某日起才可重新申请"（§8.4 p25，来源列入该项）。 |
| 1546 | `Test: 马来西亚 WAS 换证与配偶准证提示的回归测试（review131-1）` | 引擎 `review131-1` 组 4 项：`WAS does not assume a professional visit pass is renewed once a switch to an Employment Pass is entered (#1)`、`WAS joining passes across a break names both pending details (risk 1)`、`the spouse pass date carries the renewal the permanent residence route assumes (#2)`、`a refusal waiting period is not given as the marriage and pass years (risk 2)`。网页 1 项：`WAS and spouse pass dates read back from a share link as the engine gives them (review131-1)`，用问卷草稿与分享链接回读两种方式断言状态、日期、续签假设和说明。 |

### 2. 怎么验证的

- 改代码前，引擎 4 项新测试全部失败，失败原因与复现一致（2030-01-01；只挂 PD-426；没有续签前提；把 2027-11-01 当作年限满足日）。网页新测试在改动前的引擎上也失败（2030-01-01）。
- 改完后：`packages/engine` 的 `test/malaysia-full.test.ts` 134 项通过，`tsc --noEmit` 通过；`apps/web` 的 `test/malaysia.test.tsx` 42 项通过，其中政策页条件目录一致性测试通过（配偶准证一项多列 SRC-505 §8.4 p25，这是固定来源，目录随引擎更新）。
- `pnpm lint`、`pnpm typecheck` 退出码 0。

### 3. 没做或没验证的

- 按要求没有重跑完整验收和 e2e。现有马来西亚 e2e 的分享往返用的是归化和就业准证，不覆盖 WAS 或配偶准证；这两条的分享回读只由上面那 1 项网页单测覆盖。
- Residence Pass 与 RP-T 长期离马的风险一条按原范围不改。

### 4. 发现与建议

- 对游戏分支的影响，在前一节基础上再加：`my.pr.was` 已录入换证时间线时，最早日期可能更晚或变为待确认；`my.pr.qualifying-pass` 合并跨中断时多挂 PD-407；`my.pass.pr-link` 只改说明文字，并多列一个来源。

## 审核修正（review131-2）

1. **做了什么**：PROGRESS 1548 `Fix: 马来西亚 WAS 说明按申请日有效的准证写，多次中断写明单次还是累计（review131-2）`。
   - 问题：两个分组同为 `NOT_MET` 时，说明改为取申请日持有有效准证的那一组。以上一轮的换证复现为例，说明写"当前不间断持有自 2025-01-01 起"，不再误称申请日没有有效准证；最早日期仍为 `FUTURE` 2032-01-01（附续签假设），2030-01-01 仍只出现在待确认说明里。
   - 风险：合并跨多次中断、只按每次中断计才满 5 年时，说明改写为"不得中断超过 6 个月"指单次还是累计待确认，PD-407 与 PD-426 照挂（SRC-505 §5.4(b) p21）。
   - 回归测试：引擎 `review131-2 > WAS describes the professional visit pass valid on the application date (#1)`、`WAS joined across several breaks names the per-break or total question (risk)`；网页 `WAS and spouse pass dates read back from a share link as the engine gives them (review131-1)` 补当前持证状态的断言（直接计算与分享回读）。
2. **怎么验证的**：改代码前，新断言 3 处失败；改完后引擎马来西亚 136 项、网页 `test/malaysia.test.tsx` 42 项通过，其中含政策页条件目录一致性测试；`pnpm lint`、`pnpm typecheck` 退出码 0。
3. **没做或没验证的**：没有重跑完整验收和 e2e；网页用例断言的是条件说明的数据，没有另做渲染断言。
4. **发现与建议**：审核建议在 SOURCES.md 写明 SRC-505 引用的是 PDF 页序（p18、p19、p21、p25 对应页脚印刷页 16、17、19、23）。现有条目已写"物理页 = 印刷页 + 2"，本次未改。
