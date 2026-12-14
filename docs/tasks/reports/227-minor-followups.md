# 任务 227 报告：两处说明文字小修正（新西兰 NZ-P1-3 特别期限按依据写；英国删除清单后未填 CoS 的许可补 HC 791 读法与出处）

分支 `fable/227-minor-followups`（从 main `3c0a50e8` 建）。两项来自任务 226 报告"发现与建议"第 1、2 条，用户已同意修正。PROGRESS 第 3840–3842 条。没有新增 PD；状态、期限、行与 PD 都不变，只改说明文字。

## 1. 做了什么（按 commit 列）

### `9c63a642` Fix：新西兰 NZ-P1-3 特别期限说明的澳洲半句只对澳大利亚依据写（PROGRESS 3840）

- 现状：`packages/engine/src/new-zealand-resident.ts` 的 NZ-P1-3 在特别期限成立时，说明一律写"特别条款支持 24 个月，澳洲条款从当前居民签获批日起算。"（英文同）。可是后半句只对澳大利亚依据（RV3.20.1）有意义：期限自当前居民签证获批日起算。
- 改动：新增 `fromGrant = basis === 'australian'`，后半句只在这时写。投资类（RV3.15）、公民伴侣（RV3.20.5）、海外外派（RV3.20.10）只写"特别条款支持 24 个月。"／"The special provision supports 24 months."。
- 覆盖：中英文，以及"签证在递交日是否仍有效尚未确认……若仍有效"前缀的写法，都改了。
- 不变：状态、期限与出处（仍为 SRC-230 RV3.5、RV3.15、RV3.20.1–.10）。
- 测试：
  - `new-zealand-resident.test.ts` 新增"任务 227：特别期限说明按依据"一组（中英文）。伴侣、外派、投资类三种依据都是 `MET`，说明恰为"特别条款支持 24 个月。"；澳大利亚依据仍带后半句。这组在 main 上失败。
  - 任务 224 有三组断言这句，它们按外派、伴侣依据，改为不含后半句（含"若仍有效"一句）。按澳大利亚依据断言的两组不变。
  - 网页 `new-zealand-questionnaire.test.tsx` 的两处不是模拟数据，是伴侣、外派依据的旧草稿经引擎算出的真实说明，所以一并改为"特别条款支持 24 个月。"。

### `4486abd9` Fix：删除清单后未填 CoS 的许可，ISL 待确认说明写明 HC 791 读法并引 SRC-814（PROGRESS 3841）

- 状态：最近一次许可未填 CoS 签发日，起始日在 `skilledWorkerIslDeletedFrom`（2027-01-01，SRC-814 Implementation）当日或之后。
  - 删除前读法（`earlierSalaryList`）与 HC 791 读法（`hc791SalaryList`）不一致或都待定时，清单资格待定。
  - 这时 `islPending` 为空，说明落到 `settlementSalaryRows` 的通用说明。
  - 原说明只引各清单版本（SRC-060、SRC-816、SRC-019），没有提 HC 791。
- 改动：只针对这一状态（`deletionOpen`：未填 CoS 且 `afterSalaryListDeletion`）。
  - 新说明中文为："最近一次许可未填 CoS 签发日，起始日 ${validFrom} 在 HC 791 删除清单（${skilledWorkerIslDeletedFrom}）当日或之后：可能凭删除前签发的 CoS 按当时的清单获批，也可能按 HC 791 的 SW 11.1–11.2 获批，仅凭起始日不能确定，ISL 资格待确认。请补填 CoS 签发日，或确认最近一次许可的担保记录（SW 24.3 rows B/D，${listCitations}、SRC-814 APP SW9、APP SW14–SW15）。"英文对应。
  - 措辞：日期从参数取。没有写"两种读法结论不同"，因为两边也可能都待定（如 care worker 条目带条件）。
  - 出处：保留 `listCitations`，另加 SRC-814 APP SW9、APP SW14–SW15，写法与 `hc791List` 一支一致。
  - 结构化出处：`hc791List` 一支只在说明文字里引 SRC-814，没有结构化出处（规则的 `sources` 不变），所以这里同样不加。
- 不变：有 CoS 日期、起始日在删除前、已进 `hc791List` 一支等其他状态的说明一字未动；状态、行与 PD 都不变。
- 测试：
  - `uk-isl-hc217-225.test.ts` 新增"任务 227：删除清单后未填 CoS 的说明"一组（中英文），用 SOC 1232、£28,000（rows C/D），上一段许可 2021 年起。这组在 main 上失败。
    - 起始 2027-01-01 当日与 2028-01-15 各一例，说明为新写法，含 HC 791 与 SRC-814。
    - 起始 2026-12-31、未填 CoS 的对照例，仍为原通用说明（引 SRC-060、SRC-816、SRC-019）。
    - 有 CoS 日期的对照例（6135，CoS 2025-08-01），仍为原通用说明（引 SRC-019）。
  - `uk-hc791-215.test.ts` 有三组原先断言这一状态的通用说明，改为断言新说明：
    - review215-1 的 care worker 续签；
    - review221-2 问题 3b；
    - 任务 221 发现 3。

### 本提交 Docs：报告与 contracts（PROGRESS 3842）

- 本报告；`docs/contracts.md` §22 补"任务 227"一句（英国一项；`docs/contracts.md` 没有新西兰 NZ-P1-3 的对应章节，未加）。

## 2. 怎么验证的

- 反证：把引擎换回 main 版后，以下两组都失败；复原后都通过。
  - 新西兰"任务 227"一组（中英文 2 个测试）；
  - 英国"任务 227"一组（中英文 2 个测试）。
- 每个代码提交后：
  - 引擎全量（最后一次 8,162 个通过，跳过 1）；
  - 基线三段命令（与 `pnpm baselines:update` 相同，另加 `--testTimeout=60000`）；
  - 相关网页测试：新西兰五个测试文件；英国为任务 191、HC 791、现行法输入、HC 801、任务 175 兼容、对比快照兼容；
  - 游戏 `nz-pack`。
- 结束前按原样运行一次 `pnpm baselines:update`：通过，没有快照差异。本机负载这次不高（load average 约 9），没有出现单个测试超时，不需要加时限重跑。
- 快照差异（按国家和用例；状态与结论都不变）：
  - 新西兰：无。
  - 英国，审核包 `docs/review/adviser-packet.md`：G-SW-PRE-2024-SALARY-2035（起始 2033-01-15）、ES-OFFICIAL-P45-INDIVIDUAL-C（起始 2034-06-06）由通用说明改为新说明。正是 brief 举的两例；`golden-cases.json` 无差异。
  - 英国，引擎中文基线（`bilingual.test.ts.snap`）：ES-OFFICIAL-P45-INDIVIDUAL-C 两处，同上。
  - 游戏包、各国网页基线、来源链接页、任务 191 旧草稿指纹：无变化。
- 门禁：在 `4486abd9` 加本提交的文档上，先跑 `pnpm baselines:update`（无差异），再跑 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && VITEST_MAX_WORKERS=4 pnpm test && pnpm --filter web build`：

- 退出码 0（包装脚本另记的 `GATE EXIT 0`）；
- lint、typecheck 全部通过；
- 测试全部通过：error-report 3、policy-data 78、engine 8,162（跳过 1）、game 1,633、web 5,317，`node --test scripts/` 34；
- web build 通过（96 个静态页）。

## 3. 没做或没验证的

- 浏览器视觉验收与 e2e 未做，留给统筹。涉及新西兰 NZ-P1-3 在伴侣、外派、投资类依据下的说明，以及英国删除清单后未填 CoS 时的 ISL 待确认说明。
- 英国新说明只在说明文字里引 SRC-814，没有加结构化出处（理由见上）。

## 4. 发现与建议（范围外，未实现）

1. 英国新说明在删除前读法一侧仍按 `listVersions` 列 HC 217 版本与 SRC-019（起始日在删除之后时，"前一版本"是 HC 217 版本）。在删除之后很久才开始的许可（如 2033、2034 年），实际可能按 HC 217 版本签发 CoS 的机会很小。若要更准，可在删除之后只比较 SRC-019 与 HC 791，但这会改变状态判断，需另定口径。
2. 新西兰 NZ-P1-3 在 12 个月一般变更成立时写"在境或税务证明支持 12 个月"，没有区分依据是在境天数（RV3.5）还是税务居民（RV3.10）。可按实际依据写，与本任务同类。
