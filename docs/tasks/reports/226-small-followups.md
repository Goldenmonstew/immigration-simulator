# 任务 226 报告：三项小的后续修正（英国清单说明的出处、Table 3 不列 PD-655 读法、新西兰 RV3.15 按日历月）

分支 `fable/226-small-followups`（从 main `de2ecb29` 建）。前两项是任务 225 报告"发现与建议"的第 2、3 条，第三项由统筹提出。PROGRESS 第 3830–3833 条。没有新增 PD；PD-655 的"对引擎的影响"补了一句 Table 3 的处理。

## 1. 做了什么（按 commit 列）

### `48f718fb` Fix：清单资格待确认的通用说明按适用清单版本引出处（PROGRESS 3830）

- 适用范围：条目带条件、本工具判断不了的情形（如 6135、6136 的 CQC 条件，或只列 Scotland 的 5235 等）。这时 CL-SW-SALARY 附通用说明（CL-SW-GOING-RATE 不附，只在 `listMatters` 中参与判断这条说明是否保留；review226-1 建议 2 更正）："最近一次许可的 ISL 资格待确认。请核对 CoS 签发日、岗位和工作地区，或确认最近一次许可的担保记录（SW 24.3 rows B/D，……）"。
- 改动前：括号里一律只引 SRC-019。
- 改动后：按适用的清单版本引出处（`skilled-worker.ts` 新增 `LIST_SOURCES`，按 `listVersions` 取版本）：

  | 情形 | 引用 |
  |---|---|
  | CoS 在 2024-04-04 至 2024-10-07 | SRC-060 APP ISL1 |
  | CoS 在 2024-10-08 至 2025-07-21 | SRC-060 APP ISL1、SRC-816 APP ISL1–ISL2（HC 217 改名的这段才引） |
  | CoS 在 2025-07-22 起 | SRC-019（不变） |
  | 未填 CoS | 所比较的各版本；起始日在 2025-07-22 起时为三者都引 |

- 只改说明文字，状态不变。
- 回归：`uk-isl-hc217-225.test.ts` 新增"任务 226：待确认说明的出处"一组（中英文），覆盖以下情形，在 main 上失败：
  - 6135，CoS 2024-06-01；
  - 6135 与 5235，CoS 2024-11-15；
  - 6135，CoS 2025-07-22；
  - 6135，未填 CoS、起始 2025-08-01。
- 同文件任务 225 一组原断言"HC 217 期间 6135 的说明与 HC 590 期间相同"，改为去掉 SRC-816 一项后相同。

### `68f3326b` Fix：Table 3 职业不挂 PD-655，也不列三种读法说明（PROGRESS 3831）

- 原因：Table 3 职业 SW 24.3 只按 row D（SRC-004 SW 24.3），清单资格改变不了一般薪资的结论；going rate 对 Table 3 职业一律因全国薪级待定，也不看清单。
- 做法：`settlementSalaryRows` 的 `islPending` 对 Table 3 职业不加 PD-655。
- PD-656 未动：它的说明只在非 Table 3 一段里出现，挂 PD 也只在两种读法结论不同时发生，Table 3 职业本来就不会显示。（review226-1 起 Table 3 职业的 `islPending` 整体为空，PD-656 也不再进入，没有行为变化，见文末。）
- 复现：SOC 2231、CoS 2024-06-01、上一段许可 2021 年起、2027-02-15 递交。
  - 改动前：CL-SW-SALARY（row D `PASS`）和 CL-SW-GOING-RATE（`UNKNOWN`）都附三种读法说明。
  - 改动后：两条都不附，状态不变。
  - 对照：非 Table 3 的 2136（£30,000）照旧为 `UNKNOWN` 并挂 PD-655。
- 回归：同文件新增"任务 226：Table 3 不列 PD-655 读法"一组（中英文），在 main 上失败。

### `b62e4ec4` Fix：新西兰 RV3.15 的 24 个月按日历月计，不再用 730 天（PROGRESS 3832）

- 依据：SRC-230 RV3.15（`policy-sources/2026-11-29-nz-opmanual-30497.html`）要求首次以居民身份在新西兰的日期 "at least 24 months before the current application"。
- 做法：`new-zealand-resident.ts` 的 `case 'old-investor'` 由 `daysBetween(r.first, ctx.date) >= time.prvFirstDayDays.value`（730 天，RV2 的 Visa Pak 588 换算）改为 `addMonths(r.first, travel.extendedMonths) <= ctx.date`，与任务 224 对 RV3.5、RV4 的写法一致。
- 范围：`prvFirstDayDays` 仍用于 RV2（NZ-P2-1 等），未动。参数 `travel` 的出处已含 SRC-230 "RV3.5, RV3.10, RV3.15, RV3.20; …"，没有另加。
- 复现：
  - 首日 2023-03-01（中间跨 2024-02-29）：730 天在 2025-02-28 满，24 个日历月在 2025-03-01 满。2025-02-28 由给 24 个月改为只给 RV3.5 的 12 个月；2025-03-01 起给 24 个月。
  - 首日 2024-03-01：2026-02-28 未满、2026-03-01 满，两种算法相同。
- 回归：`new-zealand-resident.test.ts` 新增"任务 226：RV3.15 按日历月"一组（中英文，上述两组边界），在 main 上失败（2023-03-01 一例）。

### 本提交 Docs：报告与文档同步（PROGRESS 3833）

- 本报告；`docs/contracts.md` §22 补"任务 226"；`docs/pending-details.md` PD-655 的"对引擎的影响"补"Table 3 职业不挂 PD-655、也不列三种读法"。

## 2. 怎么验证的

- 反证：把引擎换回 main 的版本后，以下各组都失败；复原后都通过：
  - 英国两组（中英文共 4 个测试）；
  - 新西兰一组（中英文共 2 个测试）。
- 每个代码提交后：
  - 引擎全量（最后一次 8,158 个通过，跳过 1）；
  - `pnpm baselines:update`；
  - 相关网页测试：英国为任务 191、HC 791、现行法输入、HC 801、任务 175 兼容、对比快照兼容；新西兰为 new-zealand 五个测试文件；
  - 游戏 `nz-pack`。
- 快照差异（按国家和用例；状态与结论都不变，只有第一项有差异）：
  - 审核包 `docs/review/adviser-packet.md`（`golden-cases.json` 无差异）：
    - 引用改为三者（SRC-060 APP ISL1、SRC-816 APP ISL1–ISL2、SRC-019）：G-SW-PRE-2024-SALARY-2035、G-SW-HC791-CARE-TRANSITIONAL、ES-OFFICIAL-P45-INDIVIDUAL-A、ES-OFFICIAL-P45-INDIVIDUAL-C。这几例都未填 CoS、起始日在 2025-07-22 起。
    - 引用改为 SRC-060 与 SRC-816：G-SW-HC791-CARE-AFTER-CUTOFF（CoS 2025-06-01）。
    - 文末来源索引新增 SRC-816。
  - 引擎中文基线（`bilingual.test.ts.snap`）：ES-OFFICIAL-P45-INDIVIDUAL-A、-C 各两处，同上。
  - 游戏包、网页各国基线、来源链接页、任务 191 旧草稿指纹：无变化。
  - 第二、三项：没有快照变化，现有用例没有走到这两处。
- 门禁：在 `b62e4ec4` 加本提交的文档上，先跑 `pnpm baselines:update`（无差异），再跑 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && VITEST_MAX_WORKERS=4 pnpm test && pnpm --filter web build`：

- 退出码 0（包装脚本另记的 `GATE EXIT 0`）；
- lint、typecheck 全部通过；
- 测试全部通过：error-report 3、policy-data 78、engine 8,158（跳过 1）、game 1,633、web 5,317，`node --test scripts/` 34；
- web build 通过（96 个静态页）。

## 3. 没做或没验证的

- 浏览器视觉验收与 e2e 未做，留给统筹：英国只是说明括号里的出处变了；新西兰是投资类变更在边界日的期限。
- 第一项只改说明文字里的引用。规则的出处列表照旧，仍是 CL-SW-SALARY、CL-SW-GOING-RATE 的固定出处（含 SRC-019），与任务 221、225 在说明文字里引 SRC-060、SRC-816 的做法一致。
- 第一项"HC 217 改名要紧时才引 SRC-816"一句，按"CoS 在 2024-10-08 起（HC 217 版本适用）时引"实现，不再按 SOC 区分（只有 2112、5235 两行改了名）。

## 4. 发现与建议（范围外，未实现）

1. 新西兰 NZ-P1-3 在特别期限成立时的说明一律写"特别条款支持 24 个月，澳洲条款从当前居民签获批日起算"。投资类（RV3.15）、伴侣与外派（RV3.20.5、RV3.20.10）也用这句，后半句只对澳大利亚依据（RV3.20.1）有意义。可按变更依据分写。
2. 英国：未填 CoS、起始日在删除清单（2027-01-01）之后的许可，通用说明也按所比较的版本引 SRC-060、SRC-816 与 SRC-019。这是 `listVersions` "起始日所在版本与前一版本"一法的结果。这类许可也可能按 HC 791 获批（PD-655、PD-656），引用并不完整；如要细分，需另定口径。

## 审核修正（Gemini review226-1）

审核：agy 的 Gemini 只读复审本 PR（#98，HEAD `97effe17`），结论"通过"：没有问题，1 项风险、4 项建议。统筹另在浏览器中核对了 2231 Table 3 一例：页面不再显示 PD-655，薪资说明为 row D。PROGRESS 第 3834–3835 条。

### 逐条处理表

| 条目 | 处理 | 提交 |
| --- | --- | --- |
| 风险：首日 2024-02-29 时，正向加 24 个月为 2026-02-28；若按申请日倒推 24 个月（2024-02-28），在 2026-02-28 当天差一天 | 保留现有实现：正向对应日计法与同一文件的 RV3.5、RV4 一致，也与审核所引新西兰 Legislation Act 的对应日规则一致 | — |
| 建议 1：Table 3 的 `islPending` 一并排除 PD-656 | 采纳：`table3 ? [] : [...]`，免去重复评估，没有行为变化 | `60af8b1b` |
| 建议 2：报告称通用说明用于 CL-SW-SALARY 与 CL-SW-GOING-RATE 两条 | 采纳：只挂在 CL-SW-SALARY 上，CL-SW-GOING-RATE 只在 `listMatters` 中参与判断是否保留；第 1 节已更正 | 本提交 |
| 建议 3：未填 CoS、起始日在 2027-01-01 之后的许可，引用未含 HC 791（SRC-814） | 已登记在第 4 节第 2 条，不改 | — |
| 建议 4：在任务 226 一组补版本切分日的断言 | 不另加：通用说明的引用与清单判断用同一 `versionOn`。任务 225 的引擎测试已覆盖 2024-04-03、2024-10-08、2025-07-21、2025-07-22，网页链接测试另覆盖 2024-04-04、2024-10-07 | — |

### 怎么验证的

- 建议 1：引擎全量通过（8,158 个，跳过 1），`golden-cases.json` 与审核包无差异。
- `pnpm baselines:update`：本机负载很高（其他项目的进程，load average 约 40），两次都因日本 `japan-task172-compat` 的 "game ending: engineer" 一例超过 5 秒默认时限（约 5.2 秒）而退出，与本任务无关。按该脚本的同样三段命令加 `--testTimeout=60000` 重跑，全部通过，没有快照差异（这一例也通过）。
- 门禁：在 `60af8b1b` 加本提交的文档上，先跑上述基线重算（无差异），再跑 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && VITEST_MAX_WORKERS=4 pnpm test && pnpm --filter web build`：

- 退出码 0（包装脚本另记的 `GATE EXIT 0`）；
- lint、typecheck 全部通过；
- 测试全部通过：error-report 3、policy-data 78、engine 8,158（跳过 1）、game 1,633、web 5,317，`node --test scripts/` 34；
- web build 通过（96 个静态页）。
