# 任务 130：爱尔兰完整版页面——Codex 补做复查的修正（recheck-89）

实现者：Claude Opus 5.5（子 agent）。来源：Codex gpt-6.2-sol 对 PR #89（任务 99）的补做复查，含问题 1 条、风险 2 条。

## 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| 1480 | `Fix: 爱尔兰回读拒收非日期题的空字符串（recheck-89 风险 1）` | `ireland-draft.ts` 的 `checkFields` 只把日期题（`date`、`datetime`）的 `""` 当作未答。问卷只在清空日期输入时留下 `""`，其他题型的输入都把空值存成 `undefined`。是否题、单选、多选、数字、分组、列表出现 `""` 时类型检查不通过：分享链接在 `decodeIrelandDraft` 里拒收，本机已完成的草稿经 `restoreStoredIrelandDraft` 退回到该题所在的步骤，不出结果。`willingToDeclare: ""` 不再被引擎读成明确否定。共用的回读文件没有改。 |
| 1481 | `Fix: 爱尔兰入籍居住证明按所申报居住期间的各年核对（recheck-89 问题）` | 见下文“问题的修法”。 |
| 1482 | `Fix: 爱尔兰居住证明只有强证明的年份改为待确认（recheck-89 风险 2）` | 某年有强证明、没有辅助证明，且分数已达 150 分（如两份强证明）时，该年为待确认，IE-A08 为 `UNKNOWN`。只有一份强证明、没有辅助证明的仍是 100 分，结果是 `NOT_MET`。差异登记在 PD-322，结果说明的中英文都写了这一点。 |
| 1483 | `Docs: 任务 130 报告` | 本报告。 |

### 问题的修法（1481）

- **来源**：SRC-381 Proof of residency 要求每个申报年份（“each year of residency claimed”）都达到 150 分。SRC-095 指南的 Residency Proofs – What you need to show 写明，一般入籍申报递交前 12 个月及此前 8 年中的 4 年，配偶入籍申报 12 个月及此前 4 年中的 2 年。法定期间见 SRC-091 s15(1)(c)、s15A(1)(e)–(f)；未成年人见 s15B(1)(c)，难民见 SRC-095 Reckonable Residence for Refugees。两份指引都没有定义“年”的边界。SRC-095 要求“a date from the correct year”，并建议按“2023 Bank Statement”的方式给文件命名，所以本任务按日历年核对，并把这个读法登记到 PD-322。
- **引擎**（`naturalisation.ts` 新增 `residenceEvidence`）按路径确定申报的居住期间，然后分三块核对：
  - 递交前一年涉及的每个日历年都要有合格证明（至少一份强证明，且满 150 分）。
  - 此前窗口内，有合格证明的日历年合计要覆盖法定天数。一般入籍是 8 年窗口、1460 天，配偶入籍是 4 年窗口、730 天，窗口内每个 2 月 29 日各加 1 天，与 NAT-PRIOR 的算法一致。申请人用哪几年凑够天数都可以。
  - ISD 另行点名的年份（原有的 `requiredYears` 字段）也必须合格。
- **判定规则**：
  - 缺少某年的资料时，结果为 `UNKNOWN`。
  - 已填年份明确不合格，且其余年份全部加上也凑不够天数时，结果为 `NOT_MET`。原有规则保留：附了宣誓书时，`NOT_MET` 改为 `UNKNOWN`。
  - 路径为 `FUTURE` 时，申报期间按预测递交日计算。模拟日所在年之后的年份算作预测假设的一部分，到了那一年再核对。
- **其他路径**：未成年（在爱尔兰出生）核对递交前一年，以及此前 8 年中的 2 年。难民核对递交前一年和认定后的此前期间，并按正式豁免逐项免除。三条酌情路径（Form 9、Irish associations、公共服务）核对递交前一年；豁免已获批时，只核对 ISD 点名的年份。
- **问卷**：结构不变。`requiredYears` 的含义仍然是“ISD 点名的年份”，标签改为“ISD 另行点名的年份 / Other year ISD names”。逐年证明的说明改为按日历年填写：递交前一年涉及的年份和此前申报的每一年各填一行。中英文都改了。旧草稿和旧分享链接照原样读入，字段含义不变。只填了一个年份的旧数据现在会显示待确认，这正是本次要修的情况。
- **测试**：
  - 引擎测试有三项：`residence evidence is checked for each year of the claimed residence, not only the years listed`（复查给出的最小复现：只填 2025 → IE-A08 与路径为 `UNKNOWN`，无递交日；另外覆盖 2022–2026 天数不足、跳过某年仍够、不合格年份、ISD 点名年份、配偶 2 年），`%s asks for evidence of each year it relies on`（其余 5 条路径），以及豁免登记预测用例里的 2027 年预测与当日核对。
  - 网页测试 `evidence for one listed year does not complete the residence years claimed` 断言本机结果页与分享回读的状态、日期和各项检查一致。
  - 各测试改代码前都失败过。原来把单年样例当作材料齐备的引擎与网页测试夹具，改为 2021–2026 逐年合格。

### 风险 1、风险 2 的测试

- 风险 1：`an empty string in a yes/no, choice or number answer is rejected, not read as no`。省略 `willingToDeclare` 时 A06 为 `UNKNOWN`。`willingToDeclare`、`intendToReside`、`refereeCount` 为 `""` 时，分享链接拒收、无结果，本机草稿回到第 2 步、无结果。
- 风险 2：在 1481 的引擎测试里加了三种情况：两份强证明、零份辅助证明 → `UNKNOWN`，无递交日；一份强证明、零份辅助证明 → `NOT_MET`；两份强证明、一份辅助证明 → `MET`。来源核对结果：SRC-095 指南 The 150-Point Rule (Back-End Scoring) 写的是“150 points or more, with at least one strong official document”；SRC-381 Proof of residency 写的是“one Type A and one Type B document for each year of residency claimed”。两者确有差异。

## 2. 怎么验证的

- 每项先写回归测试并确认失败，再改实现。风险 1 的网页测试在改代码前失败。问题 1 的引擎测试在改代码前失败；网页测试在改后的工作树中把引擎换回 HEAD 版本时失败，换回新版本后通过。风险 2 的引擎测试在改代码前失败。
- 定向测试：`packages/engine` 的 `ireland-full.test.ts` 128 项通过，`apps/web` 的 `ireland.test.tsx` 32 项通过。
- 完整验收：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build`。lint、typecheck 通过；error-report 3 项、policy-data 23 项、engine 6137 项（跳过 1 项）通过。game 1410 项中，1 项 `balance.test.ts` 的 `hong-kong-bno: 20 seeds, active` 超时（135 秒）。当时本机负载均值在 75–145 之间，本任务没有改 `packages/game`，该包也不引用爱尔兰引擎。按 brief 单独重跑 `balance.test.ts`，这次换成 `skilled-worker: 20 seeds, fast-forward` 失败。再单独跑这两项，2 项都通过，判断是负载导致的超时，没有改代码或超时设置。递归测试在 game 处停止，所以补跑了 `VITEST_MAX_WORKERS=4 pnpm --filter web test`（54 个文件 1157 项通过）和 `pnpm build`，退出码均为 0。
- e2e：先确认 4499 端口空闲，再跑 `cd apps/e2e && E2E_PORT=4499 npx playwright test tests/ireland.spec.ts --project=desktop --reporter=line`，2 项通过。服务随 Playwright 启停，跑完端口无监听，已删除 `apps/e2e/test-results`。

## 3. 没做或没验证的

- 没有判断证明材料是否落在可计居住的日子里（比如有证明的年份恰好是不可计的那几年）。可计天数仍由 NAT-PRIOR、NAT-CONTINUOUS 单独核对，IE-A08 只核对证明覆盖的日历年。
- 北爱、宣誓书和替代材料的口径没有变，仍按 PD-322 处理。
- 没有新增来源快照，也没有改 `policy-sources/`。
- 只跑了 `ireland.spec.ts` 的桌面端 e2e，没有在浏览器里做视觉检查（只改了说明文案，没有改版式）。

## 4. 发现与建议

- **与游戏分支（任务 109）的关系**：引擎对既有输入的输出有变化，合并时请核对以下几处。
  - **IE-A08**：所有入籍路径（一般、配偶、两条未成年、Irish associations、难民、公共服务）都受影响。原来只核对 `requiredYears` 列出的年份，现在还要核对申报期间的各日历年。原来 `MET` 的单年或少年份输入会变成 `UNKNOWN`，路径也随之从 `MET` 或 `FUTURE` 变成 `UNKNOWN`。某年只有强证明（≥2 份）、没有辅助证明时，原来是 `MET`，现在是 `UNKNOWN`。豁免已获批、只填了空 `requiredYears` 的酌情路径，原来是 `UNKNOWN`，现在是 `MET`。
  - IE-A06 等其他 condition 的引擎逻辑没有改。风险 1 只影响网页回读。
- 异常空字符串的统一校验按 brief 留给共用任务。本次只在爱尔兰自己的 `ireland-draft.ts` 里处理。

## 审核修正（review130-1）

### 1. 做了什么

| PROGRESS | commit | 内容 |
|---|---|---|
| 1484 | `Fix: 居住证明只计可计居住期间，难民核对认定后全部累计期（review130-1 问题 1、2 与风险）` | 见下文三条。 |
| 1485 | `Docs: 任务 130 报告加审核修正（review130-1）` | 本节。 |

- **问题 1：交集。** `IE-A08` 判定天数时，只取“合格证明年份”与“可计居住时间线”的交集。
  - 一般入籍和配偶入籍的可计居住与时间线一致：豁免登记者用已核实的免登记居住（持续中的居住延到预测日）；其他申请人用可计 Stamp 的有效期。配偶还计入北爱居住和外派期；一般入籍把北爱期间当作不在共和国。出境日按缺席扣除。
  - 待确认的许可（Stamp 1A、other）和未核实的居住只在“可能”一侧计入。
  - 只有已填证明不合格才判 `NOT_MET`。居住本身不足时为 `UNKNOWN`，交给 NAT-PRIOR、IE-A04、IE-A20 判断。
  - 来源：SRC-091 s16A(1)(b) 排除学习许可期间；SRC-095 按日历年归档材料。
  - 复查给出的两例（Stamp 4 自 2021-10-01 或 2022-06-01 起）现在本机结果、分享回读与引擎都是 `UNKNOWN`、无日期。2018–2026 年材料齐备时，分别回到 `MET` 和 `FUTURE`。
- **问题 2：难民累计期。** 难民路径此前期间的起点改为认定日（早于法定窗口时），与 IE-A20 用 `confirmedResidenceDays` 计入认定后、最后一年之前全部可计居住的口径一致。需要的天数仍取 SRC-095 Reckonable Residence for Refugees 的累计年数。复查给出的例子（2019 年认定，2023 年中断）现在 IE-A20、IE-A08 都是 `MET`，递交日为模拟日。
- **风险：出境年份。** 递交前一年内，某个日历年完全落在出境期里（按 s15C 计入连续居住），且该年没有填资料时：结果仍为 `UNKNOWN`，但说明里写“出境期内，是否需单列证明待确认”，不再报“缺资料”。这一边界登记在 PD-322。
- **建议（顺带）：** 说明里分三类列出：“缺资料”、“已填但只有强证明，两份指引口径不同”、“出境期待确认”，申请人能看出该补哪类材料。
- **回归测试：**
  - 引擎：`review130-1: evidence for student years does not count as reckonable residence (Stamp 4 from %s)`（2 例），`review130-1: refugee evidence covers the whole cumulative period accepted after recognition`，`review130-1: a calendar year spent wholly on a permitted trip is left to ISD, not reported as missing`。
  - 网页：`review130-1: evidence for student years is not proof of reckonable residence (Stamp 4 from %s)`，断言引擎、本机结果页、分享回读一致。
  - 改代码前都失败过：网页测试是把引擎换回改前版本时失败的。
  - recheck-89 的两条回归继续通过。
  - 原有豁免登记用例里，缺少免登记居住证明时，IE-A08 由 `MET` 改为 `UNKNOWN`：没有可确认的可计居住，证明就无从计入。

### 2. 怎么验证的

- 引擎 `ireland-full.test.ts` 132 项通过，网页 `ireland.test.tsx` 34 项通过。
- `pnpm lint`、`pnpm typecheck` 退出码为 0。
- 按统筹要求，没有重跑完整验收和 e2e。

### 3. 没做或没验证的

- 配偶入籍里北爱居住与出境的细分（整段行程覆盖北爱居住期时不算缺席）没有在交集里复刻。缺席按全部行程扣除，只会更保守。
- 没有在浏览器里看新说明文字的排版。

### 4. 发现与建议

- **给游戏分支（任务 109）：** IE-A08 的输出又有变化。
  - 有证明的年份落在不可计期间时，原来可能是 `MET`，现在是 `UNKNOWN`。
  - 难民有认定后的早年材料时，原来可能是 `UNKNOWN`，现在可能是 `MET`。
  - 豁免登记、没有免登记居住证明时，原来是 `MET`，现在是 `UNKNOWN`。
  - 已填证明全部合格、只是居住本身不足时，不再判 `NOT_MET`，改为 `UNKNOWN`。
- `UNCERTAIN` 许可类别从 `packages/engine/src/ireland.ts` 导出，供证明交集使用，行为不变。

## 审核修正（review130-2）

### 1. 做了什么

| PROGRESS | commit | 内容 |
|---|---|---|
| 1486 | `Fix: 居住证明复用居住计时的可计日，配偶北爱居住与外派按计时口径计入（review130-2）` | 见下文。 |
| 1487 | `Docs: 任务 130 报告加审核修正（review130-2）` | 本节。 |

- **问题与风险：同一套可计日。** `evaluateIrelandTimeline` 新增一个可选的第三个参数，用来带出各入籍计时实际计入的日子：严格读法下的可计居住日（已扣出境）、较宽读法下的可计日、出境日（类型 `IeResidenceDays`）。一般入籍和配偶入籍的 `IE-A08` 直接复用这些日子，不再自己另算一套。
  - 原有的入籍计时结果改用 `evaluateIrelandTimeline` 生成，同时带出这些日子；调用参数与原来的 `evaluateIreland` 相同，输出不变。
  - 配偶外派时，计时改用 `spouseClock`，也带出同样的日子。
  - 这样，配偶入籍的北爱居住（SRC-091 s15A）和合格外派（s15A(4)）与 NAT-PRIOR 用同一口径计入；只要出入境记录能说明是岛内迁居，就不会被扣掉。这也补上了上一轮报告里列为没做的北爱细分。
- **建议 1：** 只有当某年在窗口内的每一天都是实际出境日、且该年没填资料时，才提示“出境期内待确认”。没有可计许可但人在境内的年份，不再被说成出境。
- **建议 2：** 学生转 Stamp 4 的材料齐备对照现在同时断言状态和日期：`MET / 2026-11-23`、`FUTURE / 2027-06-02`。
- **回归测试：**
  - 引擎：`review130-2: a spouse's evidenced Northern Ireland residence counts as the residence checks count it`（覆盖两个复现）；在 `spouse relationship, island residence and posting or waiver are independent` 的外派用例里加断言 NAT-PRIOR、IE-A08 为 `MET`；新增 `review130-2: a year without reckonable residence is not reported as a year abroad`。
  - 网页：`review130-2: a spouse's evidenced Northern Ireland residence is counted for the evidence`，断言引擎、本机结果页、分享回读都是 `MET / 2026-11-23`。
  - 改代码前都失败过：网页测试是把引擎换回改前版本时失败的。

### 2. 怎么验证的

- 引擎爱尔兰测试 189 项通过（`ireland-full.test.ts` 134 项、`ireland.test.ts` 55 项）；网页 `ireland.test.tsx` 35 项通过。
- `pnpm lint`、`pnpm typecheck` 退出码为 0。

### 3. 没做或没验证的

- 未成年、难民和酌情路径没有单独的居住计时，仍按各自居住记录的交集计算，与它们的 IE-A04、IE-A20 口径一致。
- 按统筹要求，没有重跑完整验收和 e2e。

### 4. 发现与建议

- **给游戏分支：** 改的只是新增的一个可选参数，不传时 `evaluateIrelandTimeline` 和 `evaluateIreland` 的输出都不变。IE-A08 在配偶北爱居住、外派两种情形下，从 `UNKNOWN` 变回 `MET`。
