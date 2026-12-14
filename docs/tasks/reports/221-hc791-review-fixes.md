# 任务 221 · 任务 215（Statement of Changes HC 791）合入后复查的修正

审核来源：agy Gemini 对任务 215（PR #78）的合入后复查，4 项问题、6 项风险、3 项建议，结论"需要修改"。每一条先用临时 vitest 文件按审核给出的输入复现（文件已删除），再对照代码与原文处理。原文：SRC-814（HC 791 规则正文，页码为 PDF 页序，同任务 215）、SRC-815（EM，只作解释），另引 SRC-008 CR 1.1（Appendix Continuous Residence）与 SRC-060 APP SOL1、APP ISL1（HC 590 删除 Appendix Shortage Occupation List、插入 Appendix Immigration Salary List，2024-04-04 起）。

编号：PROGRESS 第 3610–3624 条。brief 原定 3170–3189，与主线其他会话已合入的行号冲突，统筹改为 3610 起；已提交的 3170 一行由 `0643c915` 改号，未改写历史。本轮没有新增 PD（理由见第 3 节）。

## 1. 做了什么（按提交）

- `dd90e441` 问题 1：`skilledWorkerFiveYearFields` 先做 `replaceSuperseded`，与 `evaluate` 读同一组许可。`activeSkilledWorkerFiveYear` 与游戏的 `settlementNotRefused` 都经它判断，一并修正。
  - 效果：提前换岗转 care worker 时问 row A 收入并保留答项；提前续签、原许可已截断到期时，不再问、也不再分享"此前被拒"。
  - 回归：引擎 2 组、网页 1 组（中英文）。
- `0643c915` PROGRESS 行号改用 3610 起。
- `00a87cb8` 问题 2：
  - `fiveYearRows` 按 CR 1.1(b) 计合格期组成：合格期可从申请日起 28 天内对申请人最有利的一天倒数（SRC-008 CR 1.1 "counting back from whichever of the following dates is the most beneficial"）。逐个可能的起点（申请日前 5 年，以及其间各许可结束的次日）判断 rows A、B，任一起点适用即适用。只有一个起点时与改动前完全相同。
  - 靠较晚起点才适用时，`CL-SW-FIVE-YEAR` 的假设写明"自某日起计 5 年"，出处加 SRC-008 CR 1.1。
  - `skilledWorkerFiling` 的 HC 791 5 年递交日不通过时，除许可变更日外，也试"5 年合格期移过各变更日"之日（提前 28 天）。
  - 效果（审核复现）：Global Talent 或 SOC 2136 至 2024-06-30、护士（Table 3）自 2024-07-01 起，模拟日 2027-02-01 由 10 年 2031-12-04 改为 5 年 2029-06-03；模拟日 2029-06-15 时按 row B（SW 21.3）判断，不再因窗口含前一段许可判 `FAIL`。
- `8de4b2f9` 风险 4：`atFiveYearFiling` 取 5 年候选实际使用的递交日（`skilledWorkerFiling` 的结果；找不到时仍按模拟日或推算的满期日）。
  - 跟着这个日期的有：`CL-SW-FIVE-YEAR`、`CL-SW-ONE-OFF`、5 年连续期的段落号（SW 21.4／21.2）、SW 24.3 的 HC 791 说明、问卷"此前被拒"、伴侣的期限判断。
  - 审核复现（模拟日 2026-12-20，旧规薪资不通过，2027-02-01 起新许可）：两条规则由"早于生效日，PASS"改为按预计申请日 2027-02-01 的 row C 与 2027-02-12 的期限。问题 2 的例子同时显示 2029-06-03 的 SW 21.3 申请，不再问"此前被拒"。
  - 防递归：`skilledWorkerFiling` 检查递交日所用的上下文登记在 `filingContexts` 里，在这些上下文中不再回头搜索。
  - 性能：多条规则各自搜索会使游戏 SW 整局慢约五成（一项游戏测试 3.1 s → 4.7 s）。默认调用改为按上下文对象只算一次（`ownFilings`）后为 3.0 s。
- `d7b2b823` 问题 3、风险 6（改革栏）：
  - `ES-TRANSITIONAL-CARE-WORKER`、`ES-TRANSITIONAL-HEALTH-EDUCATION` 按 5 年候选实际计算的合格期整体判断 SW 21.2。合格期指 Earned Settlement 合格居留截至模拟日的最近 5 年，与汇总用的起点一致；"模拟日即递交日"不变。
  - 合格期内有非 Skilled Worker 主申请人许可，或已知职业不属 SW 21.2(b) 的许可：`FAIL`，新解释写明是哪一段。
  - 有未填 SOC 的许可：`UNKNOWN` 并提示补填，不再误判 `FAIL`。SW 21.2(a) 同按这一合格期判断，含未填 SOC 的许可。
  - 当前许可未填 SOC 时，合格期已能排除（含其他职业，或全部许可申请不早于截止点）即 `FAIL`，不再因"截止前来英"（PD-650 时代的分支）先问 SOC。该分支失败出处由 SRC-813 Recommendation 16 Response 改为 SRC-814 SW 21.2。care worker 规则未填 SOC 的分支同样处理。
  - 审核复现 A（2136 两年后转 6135／6112，模拟日 2027-02-01）由 5 年 `LIKELY_ELIGIBLE` 改为过渡规则 `FAIL`；复现 B（前一段未填 SOC）由 `FAIL` 改为 `UNKNOWN`；风险 6 两例为 `FAIL`，出处为 SW 21.2。
- `053930f4` 风险 3：`CL-SW-ONE-OFF` 已过期限或已被拒、只因 Table 3 与 3a 混合（PD-654）而可能豁免时挂 PD-654，解释写明原文未定，元数据补 PD-654。审核复现两例由 `INSUFFICIENT_INFORMATION` 回到 `POTENTIALLY_ELIGIBLE`（5 年）。PD-654"对引擎的影响"同步。
- `f5d75272` 问题 4：`hc791SalaryList` 不再因 SOC 不在 SRC-019 就判否。
  - SW 11.1 也涵盖旧 Appendix Shortage Occupation List：上一段 Skilled Worker 许可按清单岗位担保（问卷答"是"等）且 SOC 相同（SW 11.1(b)）即满足。审核复现由 row C `FAIL` 改为 row D `PASS`；删除前获批、两段都答"是"时不再多挂 PD-655。
  - 按 HC 791 获批的许可（CoS 不早于 2027-01-01），若上一段许可在 2024-04-04 前获批、SOC 不在 SRC-019、且未答清单问题：本工具没有旧清单，判为未定（`UNKNOWN`），假设写明可在上一段许可补答。
  - 问卷"是否在清单上"的提示补一句：2024-04-04 前签发的 CoS 按当时的 Shortage Occupation List 核对（中英文，日期取参数）。
- `89a29646` 风险 5：已确认的 Option D／I 只对按 HC 791 获批的许可视为满足 SW 11.1／11.2（APP SW4–SW5）。删除前获批的许可按 PD-655 第三种读法复算时，仍看上一段许可。审核复现（单段 Option D、CoS 2024-12-01、2035-01-01 递交）由 `PASS` 改为 `UNKNOWN`（PD-655）。
- `5d827fae` 风险 1：伴侣按 SW 39.1(b) 推算时，伴侣最后一段许可与其他推算日期一样假设续签到本人递交日。审核复现（双方签证同日到期）由 10 年 Long Residence 2034-12-04 改为 5 年 2029-12-04。
- `d0589fa6` 风险 2：主申请人走 HC 791 10 年路线时：
  - 伴侣解释写"按本人 5 年、主申请人 10 年的合格期"；5 年时文案不变。
  - 子女候选的 `pathwayYears` 与推算起点按主申请人路线（`principalSkilledWorkerRoute` 导出供汇总用）。审核复现由 `pathwayYears: 5`、起点 2027-01-04 改为 10、2022-01-04。
  - "尚未满期"标注改按结论是否依据伴侣或子女规则判断（原按 5 年判断，10 年时漏标）。
- `8d0c9096` 建议 1：rows C、D 对 Table 3a 职业也按 Tables 3–5 的全国薪级说明 going rate；状态同为 `UNKNOWN`，结论不变。
- `ec85a46b` 建议 2：`CL-SW-ONE-OFF` 中文期限措辞改为"须在到期当日或之前申请""即某日当日或之前申请"；英文不变。基线差异见第 2 节。
- `706e4f68` 建议 3：日期一步三问全改回"未知"时清除 `skilledWorkerFiveYear`，改模拟日后不再提示"此前的答复对应其他日期"。
- `b85b5fcb` 按 Prettier 格式化本轮改动过的四个文件（只改排版；主线上这些文件原本符合 Prettier，CI 不查格式）。
- `3810459a` 刷新任务 191 兼容测试的中文固定指纹（`uk-task191-main-inputs.json`），差异只来自建议 2 的措辞，见第 2 节。这组指纹不在 `pnpm baselines:update` 范围内，第一次跑门禁时才发现。
- 本提交：`docs/contracts.md` §22 补本轮行为；本报告；PROGRESS 第 3624 条。

### 逐条处理表

| 条目 | 复现 | 处理 | 提交 | 回归（除注明外中英文各一遍） |
| --- | --- | --- | --- | --- |
| 问题 1 | 复现 A、B 均成立 | 修正 | `dd90e441` | 引擎 `task 221 problem 1`；网页 `task 221 › problem 1`（另核对本机草稿、`#s`、`#draft` 读回一致） |
| 问题 2 | 成立；2029-06-15 一例需把护士许可延到该日之后才在持签状态，延长后同样误判 | 修正（窗口读法，不挂 PD） | `00a87cb8`（显示随 `8de4b2f9`） | 引擎 `task 221 problem 2` |
| 问题 3 | 复现 A、B 均成立 | 修正 | `d7b2b823` | 引擎 `es-transitional` `task 221 problem 3` |
| 问题 4 | 两种情形均成立 | 修正：答"是"且同 SOC 时满足 SW 11.1；按 HC 791 获批、上一段在 2024-04-04 前且未答时 `UNKNOWN`（不挂 PD） | `f5d75272` | 引擎 `task 221 problem 4`；网页 `problem 4`（提示） |
| 风险 1 | 成立 | 修正 | `5d827fae` | 引擎 `task 221 risk 1` |
| 风险 2 | 成立 | 修正 | `d0589fa6` | 引擎 `task 221 risk 2` |
| 风险 3 | 成立 | 修正（挂 PD-654） | `053930f4` | 引擎 `task 221 risk 3` |
| 风险 4 | 成立 | 修正 | `8de4b2f9` | 引擎 `task 221 risk 4` |
| 风险 5 | 成立 | 修正 | `89a29646` | 引擎 `task 221 risk 5`；改写 `current-law-33b` review53-4 一处 |
| 风险 6 | 成立 | 修正（care worker 规则同样处理） | `d7b2b823` | 引擎 `es-transitional` `task 221 risk 6`；改写 review205-2 一处出处断言 |
| 建议 1 | 成立（只影响文案） | 采纳 | `8d0c9096` | 引擎 `task 221 suggestion 1` |
| 建议 2 | 成立（只影响中文） | 采纳 | `ec85a46b`，指纹 `3810459a` | 引擎 `task 221 suggestion 2`（中文） |
| 建议 3 | 成立 | 采纳 | `706e4f68` | 网页 `suggestion 3`（英文界面；逻辑与语言无关） |

## 2. 怎么验证的

- **复现**：临时文件 `packages/engine/test/zz-review221-repro.test.ts` 按审核输入逐条打印两栏结论与相关规则。第 1 节写明各条改动前后的结论；临时文件已删除。
- **反证**：以下修正临时还原过，新回归随即失败，复原后通过：
  - 问题 1：去掉 `replaceSuperseded`；
  - 问题 2：去掉新增的重试日与 CR 1.1(b) 起点；
  - 风险 4：关闭按候选取日；
  - 风险 1：去掉续签投射；
  - 建议 3：用改动前的组件。

  问题 3、风险 6 的新回归先于实现写好，实现前失败 12 项。问题 4、风险 2、3、5 与建议 1、2 的回归断言的正是复现里改动前不成立的结论或文案（例如风险 3 改动前为 `INSUFFICIENT_INFORMATION`，风险 5 改动前为 `PASS`），没有另做还原。
- **每个代码提交后**都跑了引擎全量测试（`npx vitest run --maxWorkers=4 --testTimeout=60000`，含 golden）与 `pnpm baselines:update`，并跑相关的网页测试文件。golden 与审核包（`docs/review/adviser-packet.md`）全程无变化。
- **基线差异**：只有建议 2 的措辞改变了快照与指纹，都只在中文：
  - `ec85a46b` 随提交更新：双语快照 ES-OFFICIAL-P45-INDIVIDUAL-A、B、C 的 `CL-SW-ONE-OFF` 中文解释各一处；网页 `source-page-links` 的英国旧草稿与分享指纹三处；任务 175 兼容指纹两例（SKILLED_WORKER MAIN；STUDENT MAIN → SKILLED_WORKER）。
  - `3810459a` 补更新：任务 191 fixture 的 new-worker、confirmed-post-closure-cos、unmapped-current-soc、below-row-e-floor、ordinary-no-cos-renewals 与游戏结尾链接的 zh-CN 指纹。核对方法：把这些结果里的新措辞换回旧措辞再算指纹，与原值逐一相同；英文指纹全部未变。

  其余提交在 `pnpm baselines:update` 与 golden 下无差异，来源链接计数、游戏内容包未变。
- **游戏**：风险 4 提交后与最后一个代码提交后各跑一次游戏全量（`--testTimeout=60000`）。中途我第一次运行漏了该包的超时参数，两项因默认 5 秒超时失败；按包内参数单独重跑通过。
- **门禁**（`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && VITEST_MAX_WORKERS=4 pnpm test && pnpm --filter web build`）：见文末"门禁结果"。

## 3. 没做或没验证的

- **浏览器视觉验收与 e2e 未做**，留给统筹。涉及：日期一步三问的显隐与清除、清单问题的新提示、结果页新文案。
- **问题 2 没有新增 PD**：
  - brief 举例说"SW 21.3 的 5 年连续期可由哪些较早时间组成"可能是原文未定之处。我认为原文已定：SW 21.1(a) 的 5 年连续期就是 Appendix Continuous Residence 的合格期，CR 1.1 写明按申请日、申请后 28 天内某日或决定日中"对申请人最有利"的一天倒数计算。倒数 5 年以外的 Global Talent 或其他职业时间不在合格期内。窗口内若有这类时间，SW 21.3（"consists entirely of time with permission as a Skilled Worker … Table 3"）就不满足。
  - 任务 215 起引擎本来就按"递交日前 5 年"截取合格期（`windowFrom`），本轮只补了 CR 1.1(b) 的 28 天和日期搜索。若统筹认为窗口读法本身也应列为待定，需另定。
  - CR 1.1(c) 的决定日问卷没有，未用（与其他路线相同）。
- **问题 4 没有新增 PD**：SW 11.1 写明涵盖旧 Shortage Occupation List，不是原文未定，而是本工具没有那份清单。
  - 用户可以在上一段许可回答清单问题，所以按"缺答"处理为 `UNKNOWN`（信息不足），与 Tables 3–5 全国薪级等本工具无法核对之处同一做法。挂 PD 会把结论变成"可能符合"，反而不提示用户补答。
  - 旧清单的空缺只在"按 HC 791 获批的许可"这条路径上处理。PD-655 第三种读法、第一种读法与旧规则（旧 row D 也涵盖 SOL）仍按 SRC-019 推断 2024-04-04 前的许可。只在第三种读法里改，会把三种读法共同的数据空缺误报成"读法不同"（PD-655），并使大量 2027 年后的旧许可结果加上长段假设。需要完整处理时应补旧清单数据，见第 4 节。
- **风险 6 的处理范围**：审核只点了 Table 3a 规则。care worker 规则未填 SOC 的分支有同样的问题，一并处理；该分支此前的答案为 `UNKNOWN` 的，若合格期已能排除则改为 `FAIL`。
- 改革栏仍按"模拟日即递交日"截取 5 年合格期（任务 189 的既定口径，未改）。改革栏不推算"前段许可移出合格期"之后的日期，与本轮现行法律栏的问题 2 不同；这是该口径的直接结果。

## 4. 发现与建议（范围外，未实现）

1. **SW 19.2(e)(ii)(1) 的"满 5 年"**：连续期较早一段为其他职业、后来转为 care worker 或 Table 3a 的人，rows A、B 的 5 年合格期要等较晚的 5 年才全部为这些职业。期限从哪一天起算原文未写明：从连续期首次满 5 年起算，还是从这一合格期满 5 年起算。引擎沿用任务 215 的写法，按连续期首次满 5 年（`residence.completion`）计算期限；这类人是否已过期限，取决于 2027-01-27 当日所持许可的到期日。本轮的新重试日不改变这一点。建议统筹决定是否列为新的 PD。
2. **SW 11.1(b) 后半句**："a job that was listed in Appendix Immigration Salary List under the rules in force before 31 December 2026"，可读作删除前最后一版，也可读作此前任何一版（2024-04 至 2025-07 的版本条目更多）。本工具只有 SRC-019（2025-11-11 版）。不同 SOC、又不在 SRC-019 的岗位目前判否。可留意指引。
3. **旧 Shortage Occupation List 数据**：旧 row D 与 PD-655 各读法对 2024-04-04 前的许可都按 SRC-019 推断清单资格。若要完整，需归档 HC 590 之前的 Appendix Shortage Occupation List（与 2024-04 至 2025-07 的 ISL 版本），按 CoS 日期取版本。
4. **row E 的问卷辅助函数**（`skilledWorkerSettlementFields`、`activeSkilledWorkerRowE`）同样直接读原始许可，没有先做 `replaceSuperseded`。本轮未核对它们在"较早许可比后续许可更晚到期"时是否与引擎不一致。
5. 子女候选的推算起点仍是"同时申请日减去年数"（5 年时原本如此，本轮只改年数），不是主申请人合格期的实际起点；只影响结果假设里"自某日起持续居留"一句。

## 门禁结果

`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && VITEST_MAX_WORKERS=4 pnpm test && pnpm --filter web build` 在 `3810459a` 加本提交的文档上运行，退出码 0：

- lint、typecheck 全部通过；
- 测试全部通过：error-report 3、policy-data 74、engine 7,958（跳过 1）、game 1,633、web 5,258，`node --test scripts/` 34；
- web build 通过（96 个静态页）。

第一次运行（在 `b85b5fcb` 上）web 有 6 项失败，都是任务 191 兼容测试的中文固定指纹；补 `3810459a` 后重跑，全部通过。

## 审核修正（Codex review221-1）

审核：Codex gpt-6.2-sol 只读审核本分支（HEAD `1f34630b`，统筹已合入 main），结论"需要修改"，5 项问题、1 项风险、1 项建议，统筹要求全部修正。每一条先用临时文件 `packages/engine/test/zz-review221b-repro.test.ts` 按审核输入复现（已删除）。新 PD：PD-662。PROGRESS 第 3625–3633 条。

### 做了什么（按提交）

- `ee305025` 问题 2：`fiveYearRows` 的每个 CR 1.1(b) 倒数日，合格期两端同按该日：申请日之后、倒数日之前已录入的许可也在合格期内。
  - 审核复现（6135 至 2027-02-01、2136 自 2027-02-02 起，2027-01-28 递交）由 row A `PASS`、5 年 `LIKELY_ELIGIBLE` 改为 row C `FAIL`。
  - Table 3 护士同样转出时，不再得到 SW 21.3 的期限豁免；答"已被拒"即 `FAIL`。
- `c600eb93` 问题 1：登记 PD-662。SW 19.2(e)(ii)(1) 的"满 5 年"可读作连续居留首次满 5 年，也可读作 rows A、B 所需职业的 5 年合格期满期。
  - `fiveYearRows` 返回职业许可起点 `occupationStart`；新函数 `oneOffDeadlines` 按两种读法分别算期限。
  - 只按前一种已过期时，`CL-SW-ONE-OFF` 为 `UNKNOWN`（PD-662），解释写出两个期限。
  - `missesOneOffWindow` 只在两种读法都过期时排除候选递交日；"此前被拒"只在两种读法都过期时不问。
  - 审核复现（2022 年起普通职业，2024-01-01 转 6135，2029-01-05 递交）由 `FAIL`（10 年）改为 `UNKNOWN`（PD-662）、可能 5 年。同一人模拟日 2027-06-01 时，由推算 10 年改为 5 年 2028-12-04。两种读法都过期（2029-03-01）仍为 `FAIL`。
- `e996dc9d` 建议：
  - 只适用 rows A、B 时，`CL-SW-RESIDENCE-5Y` 写 SW 21.2、"所需职业（rows A、B）的 Skilled Worker 许可"，自职业许可起点计；假设改为只计相应职业的 Skilled Worker 许可。SW 21.4 的合并路线说明只用于 rows C、D。
  - 新函数 `fiveYearBasis` 给出 5 年候选递交日的行与起点；5 年候选的推算起点同此。
  - 原护士例（模拟日 2027-02-01）由"自 2022-01-01 起（SW 21.4），已满 5 年"改为"自 2024-07-01 起（SW 21.2），预计 2029-07-01 满 5 年，按 CR 1.1 最早于 2029-06-03"；推算假设也改为自 2024-07-01 起。
- `d259c892` 问题 3：新函数 `answersDate` 决定 HC 791 答项（此前被拒、2025-05-12 前申请、row A 收入）绑定哪一天。
  - 5 年合格期在模拟日已满时，绑定 5 年候选使用的递交日（薪资不通过推进到下一段许可时即该日）。推算到满期日的仍按模拟日，不问 row A 与 SW 21.2(a)（任务 189 的写法不变）。
  - `skilledWorkerFiveYearFields` 按该日判断显隐并返回 `date`；日期一步按该日显示题目文字、保存答项；`CL-SW-ONE-OFF` 按该日读"此前被拒"；游戏 `settlementNotRefused` 同按该日。
  - 审核复现（2027-01-28 年薪 £23,000，2027-02-01 起 £26,500）：问卷改问"截至递交日 2027-02-01"的收入并按该日保存；答"是"后 `CL-SW-FIVE-YEAR` 由 `UNKNOWN` 改为 `PASS`。按模拟日保存的旧答项不再被读，日期一步提示按新日期重新确认。
- `3b9d5cf8` 问题 4：改革栏 `ES-TRANSITIONAL-HEALTH-EDUCATION` 的"截止后才来英"判否（review205-3）只用于合格期里全是来英之后获批的许可。合格期包含来英时的第一段许可时，它可能就是 Table 3a 职业、也可能在截止前申请，先按整个合格期判断。
  - 审核复现（首段 2025-06-01 起、CoS 2025-04-01、未填 SOC，次段 6112）由 `FAIL` 改为 `UNKNOWN` 并提示补 SOC，与补填 6112 后一致；首段 CoS 不早于截止点时为 `FAIL`。
  - review205-3 的中断例（首段许可在合格期外）仍为 `FAIL`，原解释不变。
- `dff22963` 问题 5：按 HC 791 获批的许可复核 SW 11.1(a) 时，上一段许可在 2024-04-04 前获批、未答清单问题且未确认 Option D／I 的，一律按未定处理，不再要求 SOC 不在 SRC-019。SRC-019 是之后的清单，证明不了旧 Shortage Occupation List 上的资格。
  - 审核复现（砖瓦工 5313，首段 CoS 2022-12-01）由 row D `PASS` 改为 `UNKNOWN`（不挂 PD，假设提示补答）；答"否"为 row C `FAIL`，答"是"为 row D `PASS`。
- `d9ca3fc3` 风险：子女候选的推算起点改用主申请人这次同时申请所依据的合格期起点（`principal.start`），不再用"同时申请日减去年数"，5 年与 10 年路线同此。原例由"自 2022-01-04 起持续居留"改为"自 2022-02-01 起"。
- `36065c67` 按 Prettier 格式化本轮改动的两个文件（只改排版）。
- 本提交：本节、`docs/contracts.md` §22、PROGRESS 第 3633 条。

### 逐条处理表

| 条目 | 复现（改动前） | 处理 | 提交 | 回归（中英文） |
| --- | --- | --- | --- | --- |
| 问题 1 | 成立：2029-01-05 为 `FAIL`、10 年 | 修正，新 PD-662 | `c600eb93` | 引擎 `review221-1 problem 1` |
| 问题 2 | 成立：row A `PASS`；护士得豁免 | 修正 | `ee305025` | 引擎 `review221-1 problem 2` |
| 问题 3 | 成立：问 2027-01-28 的收入，引擎核对 2027-02-01 | 修正 | `d259c892` | 引擎 `review221-1 problem 3`；网页 `review221-1 › problem 3`（另核对本机草稿、`#s`、`#draft`） |
| 问题 4 | 成立：未填 SOC 为 `FAIL`、补填后 `UNKNOWN` | 修正 | `3b9d5cf8` | 引擎 `es-transitional` `review221-1 problem 4` |
| 问题 5 | 成立：row D `PASS` | 修正（`UNKNOWN`，不挂 PD） | `dff22963` | 引擎 `review221-1 problem 5` |
| 风险 | 成立：自 2022-01-04 起 | 修正 | `d9ca3fc3` | 引擎 `task 221 risk 2`（改写）、`review221-1 risk`（5 年） |
| 建议 | 成立：SW 21.4、自 2022-01-01、已满 5 年 | 采纳 | `e996dc9d` | 引擎 `review221-1 suggestion` |

改写的旧断言只有一条：任务 221 风险 2 的子女推算起点，由 2022-01-04 改为 2022-02-01（风险，测试内注明）。

### 怎么验证的

- **复现**：七条都按审核输入复现，结果与审核描述一致（见上表"复现"列）。
- **反证**：问题 3、4、5 与风险的新回归，在临时换回改动前的代码后失败，复原后通过。问题 1、2 与建议的回归断言的正是复现里改动前不成立的结论或文案。
- **每个代码提交后**：跑引擎全量（`--maxWorkers=4 --testTimeout=60000`，含 golden）与 `pnpm baselines:update`；建议、问题 3、风险三个提交后另跑任务 191 兼容与 family 网页测试，问题 3 另跑网页 HC 791 测试。
- **基线与快照**：只有 `e996dc9d`（建议）改变快照，都是那几句文字，golden 结论不变：
  - 双语快照：ES-OFFICIAL-P45-INDIVIDUAL-A、B 的 `CL-SW-RESIDENCE-5Y`（段落号改 SW 21.2、主语与假设改写）；
  - 审核包（英文）：G-SW-HC791-NURSE、G-SW-HC791-CARE-TRANSITIONAL、ES-OFFICIAL-P45-INDIVIDUAL-A、B 的同一组文字。

  其余提交在 `pnpm baselines:update`、golden 与任务 191 固定指纹下无差异。
- **门禁**：见本节末"门禁结果"。

### 没做或没验证的

- 浏览器视觉验收与 e2e 未做，留给统筹。涉及：日期一步按推进后的递交日显示题目、结果页一次性期限与连续期的新文案。
- 问题 3 只把"5 年合格期在模拟日已满、候选因薪资等推进到较晚递交日"的答项绑到该日。合格期尚未满、推算到满期日的，仍按任务 189 的写法不问 row A 与 SW 21.2(a)（届时再确认）。
- 问题 5 只处理 2024-04-04 前（旧清单时期）的上一段许可。2024-04-04 至 2025-11 的许可仍按 SRC-019 推断：SRC-019 是同一份 Appendix Immigration Salary List 的较后版本，此前版本的条目差异本工具未收录。PD-655 的第一、第三种读法照旧，理由见第 3 节。
- 问题 1 的第二种读法只用于受期限约束的 rows A、B（SW 21.2(b)(i)、(ii)）；Table 3／3a 混合的情形仍按 PD-654 处理。

### 门禁结果

在 `36065c67` 加本提交的文档上，先跑 `pnpm baselines:update`（无差异），再跑 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && VITEST_MAX_WORKERS=4 pnpm test && pnpm --filter web build`，退出码 0：

- lint、typecheck 全部通过；
- 测试全部通过：error-report 3、policy-data 74、engine 7,975（跳过 1）、game 1,633、web 5,260，`node --test scripts/` 34；
- web build 通过（96 个静态页）。

## 审核修正（Codex review221-2）

审核：Codex gpt-6.2-sol 只读复审 `origin/main...HEAD`（HEAD `09db2554`，PR #95），结论"需要修改"：3 项问题（问题 3 含两个分支）、2 项风险、1 项建议，统筹要求全部修正。每一条先用临时文件 `packages/engine/test/zz-review221c-repro.test.ts` 按审核输入复现（已删除）。没有新 PD。PROGRESS 第 3634–3639、3710–3712 条。

### 做了什么（按提交）

- `db087889` 问题 1：`fiveYearRows` 判断 rows A、B 时，对相应职业的 Skilled Worker 许可单独跑 CR 1.1 连续居留（`currentResidence`，倒数日至申请日后 28 天），一并核对职业、许可空档与缺席。
  - 未填 SOC 的许可只计入宽松一组，使该行待定；SW 21.2(a) 按这段合格期判断。原先逐个窗口检查职业组成的写法（`or3`、`every3`）删去。
  - 推算到最后一段已录入许可之后的递交日，与 `timelineAtFiling` 一样假设续签到倒数日。
  - 审核复现（护士许可间 2029-06-16 至 2029-06-25 空档，模拟 2029-06-03）：不再按 SW 21.3 通过；Table 3 合格期自 2029-06-26 重新起算，5 年推算为 2034-05-29。无空档的原护士例仍为 2029-06-03。
- `9b5443ed` 问题 2：答项绑定日 `answersDate` 改按去掉 HC 791 答项后的候选递交日求出；`skilledWorkerFiveYearFields` 的题目显隐同样不读这些答项（新函数 `unanswered`）。
  - 收入答"否"使候选推进到下一段许可时，题目与答项仍留在原日期。
  - 审核复现（两段 6135，模拟 2027-02-01）：依次答未被拒、收入"否"、改答"是"，日期始终为 2027-02-01、答项不丢；"否"时为 5 年 2027-02-15（届时待确认），"是"时为 5 年可申请。
- `ba7e5f46` 问题 3a：SRC-019 只代表 2025-07-22 起的清单。GOV.UK 版本记录（2026-12-13 复核）为 2024-04-04（HC 590）、2024-10-08（HC 217）、2025-07-22（HC 997）、2025-11-11（HC 1333），其中 HC 1333 只改了 6131 行的措辞（SRC-716 APP ISL1）。
  - 上一段许可的 CoS（未填时按起始日）早于该日、只能靠 SRC-019 确认在清单上时，SW 11.1(a) 改为待确认，说明请用户就上一段许可作答，不挂 PD。`earlierListOpen` 改为 `earlierList`，返回 'SOL' 或 'ISL'，两种情形各给说明。
  - 新参数 `skilledWorkerIslVersionFrom`（2025-07-22，SRC-019 版本记录、SRC-716 APP ISL1、SRC-060 APP ISL1）。SOURCES.md 补 SRC-019 版本沿革与 SRC-716 APP ISL1。
  - 审核复现（两段 SOC 1232，首段 CoS 2024-05-01 未答）：由 row D `PASS` 改为 `UNKNOWN`。首段答"否"为 row C `FAIL`；答"是"或首段 CoS 在 2025-07-22 或之后，为 row D `PASS`。
  - `current-law-33b` 的 review33b-1 续签断言（SOC 2112，上一段 CoS 2024-05-01）改为就上一段许可答"是"，另加一条未答时为 `UNKNOWN`。
- `bc07024e` 问题 3b：最近一次许可未填 CoS、且在删除 ISL 之日（2027-01-01）或之后开始时，可能按 HC 791 获批。`wasSponsoredOnIsl` 同时按删除前清单与 HC 791 SW 11.1 判断，两者不一致即待确认；`earlierList` 的前提相应放宽到"可能在删除日或之后获批"。
  - 审核复现（两段 SOC 2134，首段确认属旧 SOL，次段 CoS 留空，模拟 2033-01-01、£28,000）：由 row C `FAIL` 改为 `UNKNOWN`（不挂 PD，假设提示补 CoS 签发日）。补填 2027-01-15 为 row D `PASS`；填 2026-12-15 仍为 PD-655 的三种读法。
- `f83e7cd3` 风险 1：新函数 `principalPeriodStart` 在共同递交日按主申请人的 SW 23A.3 行判断。只适用 rows A、B 时，取其所需职业的许可起点；`aggregate` 的子女候选起点改用它。主申请人走 10 年或适用 rows C、D 时不变。
  - 审核复现（主申请人 2024-07-01 转护士，子女自 2022-01-01，模拟 2027-02-01）：两页都推算 2029-06-03，子女页起点由 2022-01-01 改为 2024-07-01。
- `98f68580` 风险 2：`searchFiling` 读取按绑定日确认的"此前被拒"答项。不属 SW 21.3 的 5 年候选因 SW 19.2(e)(i) 跳过，继续找之后的 SW 21.3 递交日，找不到才落到 10 年（`missesOneOffWindow` 增加 `refused` 参数）。
  - 审核复现（2024-07-01 转护士、£60,000，模拟 2027-02-01 答曾被拒）：由 10 年 2031-12-04 改为 5 年 2029-06-03（SW 21.3，自 2024-07-01 起）。"此前被拒"一题与答项仍留在 2027-02-01；没有换到 Table 3 职业的，仍为 10 年。
- `077d1478` 建议：确认被拒、且合格期不可能属 SW 21.3 时，`CL-SW-ONE-OFF` 的 `FAIL` 说明只写拒签限制（SW 19.2(e)(i)）与 10 年出路，不再列满期日、另一截止日与 PD-662 读法。可能属 SW 21.3 时说明不变。
- `5d402fba` 按 Prettier 格式化本轮新增的引擎回归测试（只改排版）。
- 本提交：本节、`docs/contracts.md` §22、PROGRESS 第 3712 条。

### 逐条处理表

| 条目 | 复现（改动前） | 处理 | 提交 | 回归（中英文） |
| --- | --- | --- | --- | --- |
| 问题 1 | 成立：2029-06-03 的居留与 SW 21.3 豁免都 `PASS` | 修正 | `db087889` | 引擎 `review221-2 problem 1` |
| 问题 2 | 成立：答"否"跳到 2027-02-15，改答"是"后跳回原日期、收入题变空，`INSUFFICIENT_INFORMATION` | 修正 | `9b5443ed` | 引擎 `review221-2 problem 2`；网页 `review221-2 › problem 2`（组件回调加 reducer 逐题作答，再核对本机草稿、`#s`、`#draft`） |
| 问题 3a | 成立：row D `PASS` | 修正（`UNKNOWN`，不挂 PD） | `ba7e5f46` | 引擎 `review221-2 problem 3a`；`current-law-33b` 续签断言改写 |
| 问题 3b | 成立：row C `FAIL` | 修正（`UNKNOWN`） | `bc07024e` | 引擎 `review221-2 problem 3b` |
| 风险 1 | 成立：子女页自 2022-01-01 | 修正 | `f83e7cd3` | 引擎 `review221-2 risk 1` |
| 风险 2 | 成立：10 年 2031-12-04 | 修正 | `98f68580` | 引擎 `review221-2 risk 2` |
| 建议 | 成立：`FAIL` 说明仍有另一截止日与 PD-662 | 采纳 | `077d1478` | 引擎 `review221-2 suggestion`（逐字） |

改写的旧断言只有一条：review33b-1 的续签例改为就上一段许可答"是"（问题 3a，测试内注明）。

### 怎么验证的

- **复现**：七处都按审核输入复现，结果与审核描述一致（见上表"复现"列）。
- **反证**：每条新回归（含问题 2 的网页回归）在临时换回改动前的代码后都失败，复原后通过。
- **每个代码提交后**：跑引擎全量（`--maxWorkers=4 --testTimeout=60000`，含 golden）与 `pnpm baselines:update`，另跑任务 191 兼容测试（固定指纹不在 baselines 里）与网页 HC 791 测试。问题 3b 后另跑网页全量；风险 1 后另跑 family 网页测试。
- **性能**：问题 1 多跑几次连续居留，游戏整局基准（`balance` 的 full games）由约 3.9 秒变为约 4.3 秒。
- **基线与快照**，按提交与用例：
  - `ba7e5f46`（问题 3a）：来源链接页 UK 的链接目标由 322 变为 325，即新参数的三条出处。
  - `bc07024e`（问题 3b）：
    - golden：G-SW-PRE-2024-SALARY-2035 的 `CL-SW-SALARY` 由 `FAIL` 改为 `UNKNOWN`。这一例结论由长期居留决定，仍为 `LIKELY_ELIGIBLE`。
    - 审核包（英文）：G-SW-PRE-2024-SALARY-BEFORE-CUTOFF、AFTER-CUTOFF、2035-DAY-BEFORE 状态不变，薪资说明多列 row D，并加"ISL 待确认、请核对 CoS 签发日"的假设；2035 同上，改列 rows A、B 并为 `UNKNOWN`。这几例的许可都没有 CoS 签发日，且有 2027 年后开始的许可。
    - 游戏 skilled-worker 包：结果与存档哈希变化。逐季核对后，只有 2027-01-15 起 22 个季度的 `CL-SW-SALARY` 说明多列 row D，状态、结论与事件序列都不变。
    - 任务 191 游戏结局链接的中英文固定指纹更新；`CL-SW-SALARY`、`CL-SW-GOING-RATE` 仍为 `PASS`。
  - 其余提交在 `pnpm baselines:update`、golden 与任务 191 固定指纹下无差异。最终一次 `pnpm baselines:update` 无差异。
- **门禁**：见本节末"门禁结果"。

### 没做或没验证的

- 浏览器视觉验收与 e2e 未做，留给统筹。涉及：日期一步作答时题目日期不再跳转；结果页的拒签说明、子女推算起点、薪资行的新假设。
- 问题 3a 只改 SW 11.1(a) 对上一段许可的核对。HC 590 版本（2024-04-04 至 2024-10-07）的清单在 SRC-060 APP ISL1 里，本可逐条证明，但 HC 217 版本（2024-10-08 至 2025-07-21）没有存档。为不分段处理，2025-07-22 前的一律待确认。
- 问题 3b：两种读法不一致时，说明沿用"ISL 资格待确认，请核对 CoS 签发日"一句，没有改用 HC 791 的专门说明。上一段也在删除之后获批的，补填 CoS 签发日后才挂 PD-656。
- 风险 2 只影响 5 年候选；10 年候选不读"此前被拒"。

### 发现与建议（范围外，未实现）

1. 删除前的 SW 24.3 rows B、D 核对当前许可自己的 CoS 时（`earlierSalaryList`），对任何 CoS 日期都用 SRC-019。SOC 1232、6131 在 2025-07-22 前签发 CoS 的许可因此被当作在清单上，与问题 3a 同源，但不在 SW 11.1。建议同样处理，或把 HC 590、HC 217 两版清单收为来源后逐段判断。
2. `hc791SalaryList` 对"上一段在删除之后获批"一律给未定（PD-656 的近似），不追查整条许可链里是否有任何一段可能在清单上。问题 3b 之后，2027 年后未填 CoS 的续签也会显示这条假设，即使薪资已过所有行（如游戏结局例 2134 转 2136）。逐段追查可以排除整条链都不可能在清单上的情形。
3. 本机负载高时（其他进程），澳大利亚 `australia-machine`、葡萄牙 `portugal` 各有一个网页测试曾超过 5 秒默认时限，加长时限即通过，最终门禁中也通过，与本任务无关。

### 门禁结果

在 `5d402fba` 加 `docs/contracts.md` 的改动上，先跑 `pnpm baselines:update`（无差异），再跑 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && VITEST_MAX_WORKERS=4 pnpm test && pnpm --filter web build`，退出码 0：

- lint、typecheck 全部通过；
- 测试全部通过：error-report 3、policy-data 74、engine 7,989（跳过 1）、game 1,633、web 5,262，`node --test scripts/` 34；
- web build 通过（96 个静态页）。

## 范围外发现的修正

统筹要求在送 Codex 第 3 轮前修正 review221-2 一节第 4 段（发现与建议）列出的三项。每项先用临时文件 `packages/engine/test/zz-review221d-repro.test.ts` 复现（已删除）。没有新 PD。PROGRESS 第 3713–3715 条。

### 做了什么（按提交）

- `33baece3` 发现 3：清单资格未定时，按清单岗位与不按清单岗位分别算一般薪资和 going rate（新函数 `listMatters`）。两种算法结果相同且确定时，CL-SW-SALARY 不再附"ISL 资格待确认"一类说明。只有结果取决于清单资格、或其中一种本身待定时才保留（`settlementSalaryRows` 返回 `islOpen`）。
  - 复现：游戏结局例（2134 转 2136，模拟 2035-01-15）在 £48,000 时为 `PASS` 仍附这条说明。改后不再附。£28,000 时 row C、row D 结论不同，仍为 `UNKNOWN` 并附说明；£20,000 为 `FAIL`，不附。
- `f8bcbdad` 发现 1、2：许可的清单资格改按其 CoS 签发日（未填时按起始日）当时有效的清单版本判断（新函数 `listVersion`）：
  - 2024-04-04 前：旧 Appendix Shortage Occupation List；
  - 2024-04-04 至 2024-10-07：HC 590 插入的清单原文（SRC-060 APP ISL1，收为 `immigrationSalaryListHc590`，23 行）；
  - 2024-10-08 起、2025-07-22 前：HC 217 修改后的版本；
  - 2025-07-22 起：SRC-019。

  旧清单与 HC 217 版本本工具都未收录，未作答即待确认（是否在清单上两个方向都未定），不挂 PD。最近一次许可自身（SW 24.3 rows B、D）与 SW 11.1(a) 的上一段许可都用这一判断。原 `earlierList` 只剩说明文字的作用，改为 `unheldList`，并按版本给出说明。
  - 新参数 `skilledWorkerIslHc217From`（2024-10-08，SRC-019 版本记录）。SOURCES.md 补 SRC-060 APP ISL1 的定位和 SRC-019 版本沿革。
  - 复现，CoS 在 HC 217 期间（2024-11-15）：1232 由 row D `PASS` 改为 `UNKNOWN`，2136 由 row C `FAIL` 改为 `UNKNOWN`。
  - 复现，CoS 在 HC 590 期间（2024-06-01）：1232 由 row D `PASS` 改为 row C `FAIL`（HC 590 清单无 1232）；2112 仍为 row D `PASS`，说明改引 SRC-060。
  - review221-2 问题 3a 的复现（上一段 CoS 2024-05-01）因此由 `UNKNOWN` 改为 row C `FAIL`（HC 590 清单可证明 1232 不在其上）；上一段 CoS 在 HC 217 期间时仍为 `UNKNOWN`。
- 本提交：本节、`docs/contracts.md` §22、PROGRESS 第 3715 条。

### HC 217 原文出处（未下载）

官方出处只查了 GOV.UK Content API 的附件元数据和 HEAD 响应头，没有下载正文：

- 发布页：https://www.gov.uk/government/publications/statement-of-changes-to-the-immigration-rules-hc-217-10-september-2024
- accessible HTML：https://www.gov.uk/government/publications/statement-of-changes-to-the-immigration-rules-hc-217-10-september-2024/statement-of-changes-to-the-immigration-rules-hc-217-10-september-2024-accessible-version（HEAD 的 content-length 为 501,782 字节）
- Web Accessible PDF：https://assets.publishing.service.gov.uk/media/6874b77a2cfe301b5fb67b13/E03196141_-_HC_217_-_Immigration_Rules_Changes__Web_Accessible___1_.pdf（711,521 字节，78 页）

收录 HC 217 版本后，2024-10-08 至 2025-07-21 的 CoS 也可按原文判断。

### 逐条处理表

| 条目 | 复现（改动前） | 处理 | 提交 | 回归（中英文） |
| --- | --- | --- | --- | --- |
| 发现 1 | 成立：CoS 2024-11-15 的 1232 为 row D `PASS`，2136 为 row C `FAIL` | 修正（`UNKNOWN`，不挂 PD） | `f8bcbdad` | 引擎 `task 221 follow-up findings 1–2` |
| 发现 2 | 成立：CoS 2024-06-01 的 1232 为 row D `PASS` | 修正（按 SRC-060 判断，row C `FAIL`） | `f8bcbdad` | 同上；`review221-2 problem 3a` 改写；policy-data 清单测试 |
| 发现 3 | 成立：全部行都通过仍附"ISL 资格待确认" | 修正 | `33baece3` | 引擎 `task 221 follow-up finding 3` |

改写的旧测试按原意保留了测试的重点，都在测试里注明了原因。它们原先默认 SRC-019 能推断较早的 CoS。
- 不涉及清单的测试，改为就那段许可答"否"，或把 CoS 移到 2025-07-22 之后：
  - 引擎：`current-law` 的 CL-SW-SALARY 默认许可；`current-law-33b` 的 A1#4；`skilled-worker-settlement-191` 的 row E 例；`uk-hc791-215` 的 review215-1。
  - 网页：任务 191 的 `worker()` 草稿与两例构造草稿。
- review33b-1 的续签例不再需要作答：HC 590 清单可证明 2112。

### 怎么验证的

- **复现**：三项都按上面的输入复现，结果与发现描述一致。
- **反证**：新回归在换回改动前的代码后失败，复原后通过。任务 191 旧草稿指纹先用改动前的代码重算，与原值逐一相同，再更新为新值。
- **每个代码提交后**：跑引擎全量、`pnpm baselines:update`、任务 191 与 HC 791 网页测试。发现 1、2 之后另跑网页全量和游戏全量，并逐例对比改动前后的状态与说明。
- **基线与快照**，按提交与用例：
  - `33baece3`（发现 3），状态都不变，只少"ISL 资格待确认"这条说明：
    - 双语快照：ES-OFFICIAL-P45-INDIVIDUAL-B 的 CL-SW-SALARY；
    - 审核包：G-SW-PRE-2024-SALARY-BEFORE-CUTOFF、AFTER-CUTOFF、2035-DAY-BEFORE、G-SW-HC791-CARE-AFTER-CUTOFF-HIGH、ES-OFFICIAL-P45-INDIVIDUAL-B；
    - 游戏 skilled-worker 包：22 个季度；
    - 任务 191 游戏结局链接：中英文指纹更新。
  - `f8bcbdad`（发现 1、2）：
    - 来源链接页：UK 链接目标由 325 变为 326，多出的是新参数的出处。
    - 审核包，状态都不变：
      - G-SW-HC791-50270、DAY-BEFORE、ON-DAY 多列 row D；
      - G-SW-HC791-CARE-AFTER-CUTOFF 的说明改为 HC 217 版本；
      - G-SW-HC791-WINDOW-OPEN、NO-REFUSAL-ANSWER 增加 PD-655"各读法结论相同"的说明。原因：这两例的上一段许可在旧清单时期，第三种读法现在未定，但三种读法结论相同。
    - 网页 UK 对比快照、任务 175 兼容、来源链接页旧档、游戏 skilled-worker 包：逐例核对，状态不变，只有多列 row D 或换成按版本的说明。
    - 任务 191 旧草稿 11 例：中英文指纹更新。其中 tier2-outside-window、retained-mapped-soc、retained-r-and-d-manager 的 CL-SW-SALARY 由 `FAIL` 改为 `UNKNOWN`：最近一次许可在旧清单时期，薪资介于 row C 与 row D 之间。其余 8 例只有文字变化。
  - golden 结论（`golden-cases.json`）两个提交都不变。
- **门禁**：见本节末"门禁结果"。

### 没做或没验证的

- 浏览器视觉验收与 e2e 未做，留给统筹。
- HC 217 版本未收录，按统筹要求先保持待确认，等用户同意下载后再按原文判断。
- 未填 CoS 签发日时，按许可起始日判断版本，与 SW 11.1(a) 和问题 3a 的写法一致。起始日刚过某个分界日的许可，CoS 可能落在前一个版本；补填 CoS 签发日即可。
- SW 24.3 row B 只认 Appendix Immigration Salary List，row D 才含旧 Shortage Occupation List；工具仍用同一个清单资格判断这两行。最近一次许可在旧清单时期时，到 2035-04-04 前都按 SW 4.2(b)(ii) 适用 rows C、D，row B 不起作用。只有许可期长到跨过 2035-04-04 时两者才会不同，现实中不会出现；current-law-33b 的 A1#4 正是这种人为的长许可，已改为作答"否"。

### 门禁结果

在 `f8bcbdad` 加本提交的文档上，先跑 `pnpm baselines:update`（无差异），再跑 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && VITEST_MAX_WORKERS=4 pnpm test && pnpm --filter web build`，退出码 0：

- lint、typecheck 全部通过；
- 测试全部通过：error-report 3、policy-data 75、engine 7,993（跳过 1）、game 1,633、web 5,262，`node --test scripts/` 34；
- web build 通过（96 个静态页）。

## 审核修正（Codex review221-3）

审核：Codex gpt-6.2-sol 只读复审 `origin/main...HEAD`（HEAD `b9d64041`），结论"需要修改"，4 项问题、1 项风险、1 项建议，统筹要求全部修正。每一条先用临时文件 `packages/engine/test/zz-review221e-repro.test.ts` 按审核输入复现（已删除）。没有新 PD。HC 217 原文已存入私有快照库，按统筹要求本任务不接入，留给任务 225。PROGRESS 第 3716–3719、3721–3723 条（原 3720–3722，因与任务 220 的 3720 重号顺延一位）。

### 做了什么（按提交）

- `4b25be59` 问题 3：`settlementSalaryRows` 的 `previous` 改为最近一次许可之前、开始日最晚的那段许可（任何路线）。它是 Skilled Worker 主申请人许可时才按其担保核对 SW 11.1(a)／SW 11.2(a)；连续持签只用于 SW 4.2(b)(ii)。
  - 审核复现（两段 2112，上一段至 2027-01-01，新许可自 2027-02-01）：由 row A `FAIL` 改为 row B `PASS`，与无空档时一致。
- `1e0f42b0` 问题 2：未填 CoS 签发日时，许可起始日不能排除按前一清单版本签发的 CoS。清单资格改按起始日所在版本与前一版本分别判断，结论不同即待确认（`listVersions`、`listedUnder`）。
  - 旧 Shortage Occupation List 与 HC 217 版本未收录，所以未填 CoS 时实际都待确认，除非作答或已确认 Option D／I。
  - 说明按版本给出（`unheldListNote`）：未填 CoS 时写明起始日不能确定适用哪一版、哪一版未收录，并请补填 CoS 签发日。
  - 审核复现（三段 2134，中段 2024-05-01 起、CoS 留空）：由 row C `FAIL` 改为 `UNKNOWN`；中段 CoS 填 2024-04-10 为 row C `FAIL`，填 2024-04-01 为 `UNKNOWN`，再确认在旧清单上为 row D `PASS`。
- `ba9f061a` 建议：最近一次许可按 HC 791 获批（或无法排除）且按 rows B、D 计时，说明改写实际依据（`hc791ListBasis`）：
  - care worker 岗位按 SW 11.2；
  - 其他岗位写上一段许可如何在清单上（已作答、Option D／I，或其 CoS 当时的清单版本），以及这次是同一 SOC 代码还是删除前列在 SRC-019 上，满足 SW 11.1。
  - 复现的说明由"SRC-019 的全国全岗位条目"改为"上一段许可已确认在当时的清单上，这次保持同一 SOC 代码，满足 SW 11.1"。
- `8bc1ab50` 问题 4：改革栏 ES-TRANSITIONAL-CARE-WORKER 在年薪低于 care worker 过渡门槛时，先判 `FAIL`，再看较早许可是否缺 SOC。审核复现（首段 SOC 留空、次段 6135 £24,000）由 `UNKNOWN` 改为 `FAIL`，与早期 SOC 填 6135 或 2136 时一致。
- `cb4e1d16` 风险：混合 Table 3／3a 合格期只因缺 SOC 而待定时，仍算可能成立（`mixed` 改为"不能排除"，另返回 `mixedOpen`），保留 row B 的混合候选。CL-SW-FIVE-YEAR、CL-SW-ONE-OFF 注明有许可未填 SOC、补填后才能确定。
  - 审核复现（6131、留空、2237）：由跳到 2028-12-04、无 PD-654，改为当天的 5 年候选并挂 PD-654，与留空段填 6131 时一致。
- `23741951` 问题 1：HC 791 答项新增 `later`，按日期记后续递交日的 SW 21.2(a) 与 row A 收入答项。`skilledWorkerFiveYearFields` 按已作答的答项逐个求出引擎改查的后续递交日，把该日的题目放进 `later`，原日期答项不动。
  - 生效日改按引擎核对的递交日判断；模拟日早于 2027-01-27、候选在其后时也问 row A 收入。
  - `activeSkilledWorkerFiveYear` 保留仍会问到的后续答项；网页日期一步逐组显示，草稿校验接受 `later`。
  - 审核复现：两段 6135、模拟 2027-02-01 答收入"否"后，问卷出现 2027-02-15 的收入题，答"是"即 5 年 2027-02-15、CL-SW-FIVE-YEAR `PASS`，2027-02-01 的答项保留。跨生效日例（模拟 2027-01-26）出现 2027-02-01 的收入题，答"是"后 `PASS`。
- 本提交：本节、`docs/contracts.md` §22、PROGRESS 第 3723 条。

### 逐条处理表

| 条目 | 复现（改动前） | 处理 | 提交 | 回归（中英文） |
| --- | --- | --- | --- | --- |
| 问题 1 | 成立：引擎查 2027-02-15 收入但问卷无题；跨生效日时问卷隐藏收入题 | 修正 | `23741951` | 引擎 `review221-3 problem 1`；网页 `review221-3 › problem 1`（组件回调加 reducer 逐题作答，再核对本机草稿、`#s`、`#draft`） |
| 问题 2 | 成立：中段 CoS 留空为 row C `FAIL` | 修正（`UNKNOWN`，不挂 PD） | `1e0f42b0` | 引擎 `review221-3 problem 2` |
| 问题 3 | 成立：有空档时 row A `FAIL` | 修正 | `4b25be59` | 引擎 `review221-3 problem 3` |
| 问题 4 | 成立：`UNKNOWN`、请补早期 SOC | 修正 | `8bc1ab50` | 引擎 `es-transitional` `review221-3 problem 4` |
| 风险 | 成立：跳到 2028-12-04、无 PD-654 | 修正 | `cb4e1d16` | 引擎 `review221-3 risk` |
| 建议 | 成立：说明称由 SRC-019 证明 | 采纳 | `ba9f061a` | 引擎 `review221-3 suggestion` |

改写的旧测试按原意保留了测试的重点，都在测试里注明了原因：
- `current-law-33b` 的 review33b-1 #3：一天空档结束旧薪资组。第三种读法现在也看空档前那段许可，改为就那段许可答"否"。
- `residence-dates` 的 review33a-4 #1：新许可未填 CoS，改为就该许可答"否"。

### 怎么验证的

- **复现**：六条都按审核输入复现，结果与审核描述一致（见上表）。
- **反证**：每条新回归（含问题 1 的网页回归）在换回改动前的代码后都失败，复原后通过。任务 191 旧草稿指纹先用改动前的代码重算，与原值逐一相同，再更新。
- **每个代码提交后**：跑引擎全量、`pnpm baselines:update`、任务 191 与 HC 791 网页测试。问题 2、问题 1 之后另跑网页全量；问题 2 之后逐例对比游戏与任务 191 旧草稿改动前后的状态；问题 1 之后另跑游戏的 UK 相关测试。
- **基线与快照**：只有 `1e0f42b0`（问题 2）改变快照，状态都不变，golden 结论不变：
  - 双语快照：ES-OFFICIAL-P31-INDIVIDUAL-B、P45-INDIVIDUAL-A 的清单说明改为未填 CoS 一句。
  - 审核包 14 例只有文字变化：ES-OFFICIAL-P31-INDIVIDUAL-B、P45-INDIVIDUAL-A、G-OVERSTAY-BREACH、G-STUDENT-GRADUATE-SW、G-SW-5Y-DAY-BEFORE、G-SW-5Y-ON-DAY、G-SW-AGED-66-NO-ENGLISH、G-SW-CARE-WORKER、G-SW-HC791-CARE-AFTER-CUTOFF、CARE-TRANSITIONAL、NO-REFUSAL-ANSWER、WINDOW-MISSED、WINDOW-OPEN、G-UNIVERSAL-CREDIT。变化分三类：
    - 多列 row D；
    - 说明换成未填 CoS 一句，或 HC 217 一句去掉括注；
    - WINDOW-OPEN、NO-REFUSAL-ANSWER 的 PD-655 读法说明去掉，因为最近一次许可的清单资格本身待定。

    来源清单因新说明引用而增列 SRC-060。
  - 游戏 skilled-worker 包：11 个季度多列 row D。
  - 任务 191 旧草稿 later-grant-with-old-cos、later-grant-with-new-cos：中英文指纹更新，只有文字变化。

  其余提交在 `pnpm baselines:update`、golden 与任务 191 固定指纹下无差异。
- **门禁**：见本节末"门禁结果"。

### 没做或没验证的

- 浏览器视觉验收与 e2e 未做，留给统筹。涉及：日期一步的后续递交日题组、未填 CoS 时的清单说明。
- HC 217 原文按统筹要求未接入（任务 225）。在此之前，HC 217 期间签发、或未填 CoS 签发日的许可，清单资格都待确认。
- 问题 1 的后续递交日题组只在合格期于模拟日已满时出现。合格期未满、推算到满期日的，仍按任务 189 的写法不问 row A 与 SW 21.2(a)。

### 门禁结果

在 `23741951` 加本提交的文档上，先跑 `pnpm baselines:update`（无差异），再跑 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && VITEST_MAX_WORKERS=4 pnpm test && pnpm --filter web build`，退出码 0：

- lint、typecheck 全部通过；
- 测试全部通过：error-report 3、policy-data 78、engine 8,028（跳过 1）、game 1,633、web 5,273，`node --test scripts/` 34；
- web build 通过（96 个静态页）。

## 审核修正（Codex review221-4）

审核：Codex gpt-6.2-sol 只读复审 `origin/main...HEAD`（HEAD `0e1745ec`），结论"需要修改"，1 项问题、2 项风险、1 项建议，统筹要求全部修正。每一条先用临时文件 `packages/engine/test/zz-review221f-repro.test.ts` 按审核输入复现（已删除）。没有新 PD；HC 217 不接入（任务 225）。PROGRESS 第 3724–3728 条（原 3723–3727，顺延一位）。

### 做了什么（按提交）

- `187993da` 问题：结果页、`#s`、`#draft` 用的答项过滤（`activeSkilledWorkerFiveYear`）有两种情形。
  - 答项日期正是模拟日问卷所问的递交日：按模拟日算出的题组保留。原先改用答项日期重新模拟；预计递交日晚于最后一段已录入许可时，原始许可在当天查不到许可，整组答项因此被丢弃。
  - 答项属于其他日期：仍按该日期判断，以便改回日期时恢复（任务 189）。
  - 审核复现（2136 转 6135，£26,000，模拟 2027-06-01，预计 2028-12-04）：过滤后收入为 `PASS`，一次性窗口仍为 PD-662 的 `UNKNOWN`，与直接评估一致。
- `20868847` 风险 1：模拟日改为已作答的后续递交日后，这一天成为首个核对日。
  - `fiveYearAnswers` 取后续递交日答项时，带上首个递交日的"是否被拒"答项。
  - 过滤器保留三类题组问到的后续答项：模拟日的首个核对日、模拟日的后续题组、答项原日期的后续题组。
  - 审核复现：模拟日改为 2027-02-15 后，由 `UNKNOWN` 改为 `LIKELY_ELIGIBLE`，问卷、结果页与两个链接一致；改回 2027-02-01 仍为 5 年 2027-02-15。
- `833e100f` 风险 2：伴侣按 SW 39.1(b) 推算时，主申请人的递交期限改取 `oneOffFacts` 的两种读法（PD-662）。
  - 主申请人最早可递交日到较早期限之间，伴侣没有许可、只在较晚期限内有许可时，也保留这条路径（`principalWider`）。
  - 此时 CL-SW-PARTNER-5Y 为 `UNKNOWN` 并挂 PD-662，说明写明较晚期限与读法分歧。
  - 审核复现（伴侣 2028-12-20 起）：由 `FAIL`、转十年，改为 5 年 2033-11-22、`UNKNOWN`（PD-662）。自 2028-12-04 起时不需该读法，不挂 PD-662。
- `b7cd8176` 建议：签证历史里的清单链接按这次 CoS 的签发日决定指向。
  - 2024-04-04 起、2024-10-08 前：指向 HC 590 插入清单的原文（SRC-060 `#insertion-of-appendix-immigration-salary-list`，新文案）。
  - 其余情形：仍指向 SRC-019。
- 本提交：本节、`docs/contracts.md` §22、PROGRESS 第 3728 条。

### 逐条处理表

| 条目 | 复现（改动前） | 处理 | 提交 | 回归（中英文） |
| --- | --- | --- | --- | --- |
| 问题 | 成立：过滤后整组答项被丢弃，收入 `UNKNOWN` | 修正 | `187993da` | 引擎 `review221-4 problem`；网页 `review221-4 › problem`（组件回调逐题作答，再核对本机草稿、`#s`、`#draft`） |
| 风险 1 | 成立：改日后 `UNKNOWN` | 修正 | `20868847` | 引擎 `review221-4 risk 1`；网页 `review221-4 › risk 1`（问卷回显、本机草稿、`#s`、`#draft`） |
| 风险 2 | 成立：伴侣 `FAIL`、转十年 | 修正（`UNKNOWN`，PD-662） | `833e100f` | 引擎 `review221-4 risk 2` |
| 建议 | 成立：链接一律指向 SRC-019 | 采纳 | `b7cd8176` | 网页 `review221-4 › suggestion` |

### 怎么验证的

- **复现**：四条都按审核输入复现，结果与审核描述一致。
- **反证**：每条新回归在换回改动前的代码后都失败，复原后通过。
- **每个代码提交后**：跑引擎全量、`pnpm baselines:update`、任务 191 与 HC 791 网页测试；风险 2 后另跑 family 网页测试，建议后另跑 i18n 相关测试。
- **基线与快照**：四个提交在 `pnpm baselines:update`、golden 与任务 191 固定指纹下都没有差异。中途一次 `baselines:update` 因本机负载高，日本游戏结局例超过 5 秒时限，重跑即通过，与本任务无关。
- **门禁**：见本节末"门禁结果"。

### 没做或没验证的

- 浏览器视觉验收与 e2e 未做，留给统筹。
- 链接只在 HC 590 窗口换成 SRC-060；HC 217 期间与旧清单时期仍指向 SRC-019（统筹要求，HC 217 留给任务 225）。

### 门禁结果

在 `b7cd8176` 加本提交的文档上，先跑 `pnpm baselines:update`（无差异），再跑 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && VITEST_MAX_WORKERS=4 pnpm test && pnpm --filter web build`，退出码 0：

- lint、typecheck 全部通过；
- 测试全部通过：error-report 3、policy-data 78、engine 8,034（跳过 1）、game 1,633、web 5,279，`node --test scripts/` 34；
- web build 通过（96 个静态页）。

## 审核修正（Codex review221-5）

审核：Codex gpt-6.2-sol 只读复审 `origin/main...HEAD`（HEAD `1ce6857a`），结论"需要修改"，1 项问题、2 项风险，没有建议，统筹要求全部修正。每一条先用临时文件 `packages/engine/test/zz-review221g-repro.test.ts` 按审核输入复现（已删除）。没有新 PD。PROGRESS 第 3729、3760–3763 条。

### 做了什么（按提交）

- `7415bcd4` 整理：任务 221 的 PROGRESS 行 3720–3727 与主线任务 220 的 3720 重号，按原顺序顺延为 3721–3728，报告里引用的行号同步更新（第 3729 条）。
- `c4420b09` 问题：改革栏两条过渡规则在日期证据定不了 SW 21.2(a) 时，读取问卷保存的"5 年内是否有一段许可在 2025-05-12 前递交申请"答项。新函数 `appliedBeforeAnswer` 只在两个条件都满足时读取：
  - 答项日期就是改革栏的模拟日；
  - 现行栏核对 SW 21.2(a) 的许可与改革栏合格期的许可相同（`fiveYearRows` 返回 `appliedGrants`）。

  按答复判定时，FAIL 与 PASS 说明写"按你的答复"。审核复现（两段 6135 自 2025-06-01 起，CoS 2025-04-01／2028-05-01，£26,000，模拟 2030-06-01）：答"是"由 `UNKNOWN` 改为 `PASS`，答"否"改为 `FAIL`；Table 3a 的 6112 同样；答项属于其他日期时不读。
- `11b10754` 风险 1：模拟日设为已作答的后续递交日时，网页日期一步的编辑回调只改原答项 `later` 里该日的条目；"是否被拒"改在原答项上，各递交日共用。不再把后续答项写成整组答案。
  - 审核复现：在 2027-02-15 把拒签答项改为"是"再改回"否"，回到 2027-02-01 后原答项仍在，CL-SW-FIVE-YEAR 与 CL-SW-ONE-OFF 均 `PASS`。
- `878ef598` 风险 2：按 CR 1.1(b) 取 rows A、B 的职业合格期时，有两个可选期间：不含缺 SOC 许可的较晚期间，和往前包含该许可的较早期间。较晚期间因 SW 21.2(a) 判否、较早期间仍可能满足时，改用较早期间，该行待定，直到补填 SOC。
  - 审核复现：由 row C `FAIL`、转十年改为 row A 待定的 `UNKNOWN`；留空段填 6135 时为 row A `PASS`。
- 本提交：本节、`docs/contracts.md` §22、PROGRESS 第 3763 条。

### 逐条处理表

| 条目 | 复现（改动前） | 处理 | 提交 | 回归（中英文） |
| --- | --- | --- | --- | --- |
| 问题 | 成立：改革栏始终 `UNKNOWN` | 修正 | `c4420b09` | 引擎 `es-transitional` `review221-5 problem`；网页 `review221-5 › problem`（组件回调作答，再核对本机草稿、`#s`、`#draft` 的改革栏） |
| 风险 1 | 成立：编辑后原日期答项丢失 | 修正 | `11b10754` | 网页 `review221-5 › risk 1`（组件回调编辑、改回日期，再核对本机草稿、`#s`、`#draft`） |
| 风险 2 | 成立：row C `FAIL`、转十年 | 修正（`UNKNOWN`） | `878ef598` | 引擎 `review221-5 risk 2` |

### 怎么验证的

- **复现**：三条都按审核输入复现，结果与审核描述一致。
- **反证**：每条新回归在换回改动前的代码后都失败，复原后通过。
- **每个代码提交后**：跑引擎全量、`pnpm baselines:update`、任务 191 与 HC 791 网页测试。
- **基线与快照**：三个修正提交在 `pnpm baselines:update`、golden 与任务 191 固定指纹下都没有差异。
- **门禁**：见本节末"门禁结果"。

### 没做或没验证的

- 浏览器视觉验收与 e2e 未做，留给统筹。
- 改革栏只在答项日期与模拟日相同、许可组完全一致时才读答项；现行栏按 CR 1.1(b) 倒数改变了合格期范围时，不读答项，仍按日期证据判断。

### 门禁结果

在 `878ef598` 加本提交的文档上，先跑 `pnpm baselines:update`（无差异），再跑 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && VITEST_MAX_WORKERS=4 pnpm test && pnpm --filter web build`，退出码 0：

- lint、typecheck 全部通过；
- 测试全部通过：error-report 3、policy-data 78、engine 8,038（跳过 1）、game 1,633、web 5,283，`node --test scripts/` 34；
- web build 通过（96 个静态页）。

## 审核修正（Codex review221-6）

审核：Codex gpt-6.2-sol 只读复审 `origin/main...HEAD`（HEAD `6f45ddf2`），结论"需要修改"，1 项问题、1 项风险，没有建议，统筹要求全部修正。每一条先复现（引擎例用临时文件 `packages/engine/test/zz-review221h-repro.test.ts`，已删除；网页例先写回归、确认在改动前失败）。没有新 PD。PROGRESS 第 3764–3766 条。

### 做了什么（按提交）

- `cfb7c42d` 问题：`appliedBeforeAnswer` 核对两栏是否用了同一组许可时，改按许可起始日与 SOC 识别，不再包含到期日。原先模拟日正是末段许可到期日时，现行栏 CR 1.1(b) 的续签投影会延长这段许可计算用的到期日，同一组许可被当成不同的两组，改革栏就不读答项。
  - 审核复现（6135，末段至 2030-06-01，模拟 2030-06-01）：改革栏答"是"由 `UNKNOWN` 改为 `PASS`，答"否"改为 `FAIL`；Table 3a 的 6112 同样。
- `6488cd60` 风险：模拟日改为原答项之后会问到的后续递交日时，即使该日还没有 `later` 条目，网页日期一步也按后续递交日处理。判断时除已有条目外，再看原答项日期的题组（`skilledWorkerFiveYearQuestions(…, stored.date).later`）里是否有该日；首次作答新建该日条目，不再整组覆盖。
  - 审核复现（2027-02-01 答未被拒、收入"否"，改到 2027-02-15 首答收入"是"，再改回）：原日期答项保留；2027-02-15 当天为 `LIKELY_ELIGIBLE`，改回后为 5 年 2027-02-15，CL-SW-FIVE-YEAR 与 CL-SW-ONE-OFF 均 `PASS`。
- 本提交：本节、`docs/contracts.md` §22、PROGRESS 第 3766 条。

### 逐条处理表

| 条目 | 复现（改动前） | 处理 | 提交 | 回归（中英文） |
| --- | --- | --- | --- | --- |
| 问题 | 成立：到期日当天改革栏 `UNKNOWN` | 修正 | `cfb7c42d` | 引擎 `es-transitional` `review221-6 problem`；网页 `review221-6 › problem`（组件回调作答，再核对本机草稿、`#s`、`#draft` 的改革栏） |
| 风险 | 成立：首答覆盖原日期，改回后 `UNKNOWN` | 修正 | `6488cd60` | 网页 `review221-6 › risk`（组件回调作答与改日，再核对本机草稿、`#s`、`#draft`） |

### 怎么验证的

- **复现**：两条都按审核输入复现，结果与审核描述一致。
- **反证**：新回归在换回改动前的代码后都失败，复原后通过。
- **每个代码提交后**：跑 `pnpm baselines:update`、任务 191 与 HC 791 网页测试，问题一条另跑引擎全量。
- **基线与快照**：两个修正提交在 `pnpm baselines:update`、golden 与任务 191 固定指纹下都没有差异。
- **门禁**：见本节末"门禁结果"。

### 没做或没验证的

- 浏览器视觉验收与 e2e 未做，留给统筹。
- 模拟日停在后续递交日、尚未作答时，"是否被拒"一题先显示为未答；首次作答新建该日条目后，才沿用原日期的拒签答复。

### 门禁结果

在 `6488cd60` 加本提交的文档上，先跑 `pnpm baselines:update`（无差异），再跑 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && VITEST_MAX_WORKERS=4 pnpm test && pnpm --filter web build`，退出码 0：

- lint、typecheck 全部通过；
- 测试全部通过：error-report 3、policy-data 78、engine 8,040（跳过 1）、game 1,633、web 5,287，`node --test scripts/` 34；
- web build 通过（96 个静态页）。

### 统筹补充：后续递交日尚未作答时沿用拒签答复

统筹要求修正第 6 轮报告里提到的显示问题，PROGRESS 第 3767 条：模拟日停在原答项的后续递交日、该日还没有答项时，"是否被拒"一题原先显示为未答。改动如下：
- 新函数 `withChainedFiveYear`：检查模拟日所核对的递交日。如果它在原答项日期的题组里属于后续递交日、又还没有自己的答项，就在评估用的时间线上为它补一条空的后续条目，原答项的拒签答复因此在该日生效（`fiveYearAnswers` 本来就会把拒签答复带给后续条目）。
- `evaluate` 评估前套用这个函数；`skilledWorkerFiveYearFields` 的回显也套用，问卷显示的和引擎使用的是同一个值。
- 保存的答项与分享链接都不改动。
- 原先的题组计算改名为内部函数 `fiveYearQuestions`，避免递归。

复现（2027-02-01 答未被拒、收入"否"，把模拟日改到 2027-02-15、尚未作答）：
- 改动前：拒签题显示未答，CL-SW-ONE-OFF 为"须确认是否被拒"的 `UNKNOWN`。
- 改动后：拒签题显示"否"，CL-SW-ONE-OFF 为 `PASS`；该日收入未答，CL-SW-FIVE-YEAR 仍为 `UNKNOWN`。
- 本机草稿、`#s`、`#draft` 一致。

验证：
- 新增引擎与网页回归（中英文），换回改动前的代码后失败，复原后通过。
- 引擎全量、任务 191 与 HC 791 网页测试、`pnpm baselines:update` 均通过，基线无差异。
- 游戏整局基准约 3.9–4.2 秒，改动前 3.9 秒，没有明显变化。
- 门禁见下。

门禁：先跑 `pnpm baselines:update`（无差异），再跑 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && VITEST_MAX_WORKERS=4 pnpm test && pnpm --filter web build`，退出码 0：

- lint、typecheck 全部通过；
- 测试全部通过：error-report 3、policy-data 78、engine 8,042（跳过 1）、game 1,633、web 5,289，`node --test scripts/` 34；
- web build 通过（96 个静态页）。

## 审核修正（Codex review221-7）

审核：Codex gpt-6.2-sol 只读复审 `origin/main...HEAD`（HEAD `8e20cf52`），结论"需要修改"：1 项问题、2 项风险、1 项建议。统筹要求修正问题与建议。两项风险已是后续递交日答项链连续第四轮的边界情形，统筹要求不再逐条修补，而是重构这条链，使三条约定普遍成立：

- (a) 拒签答复是所有递交日共用的一个答复；
- (b) 任一模拟日，问卷恰好显示引擎从该日起核对的每个递交日的逐日问题，按顺序；
- (c) 逐日答项按递交日存放、切换模拟日不丢失，引擎、问卷、本机草稿、`#s`、`#draft` 读同一份。

每一条先复现：引擎例用临时文件 `packages/engine/test/zz-review221i-repro.test.ts`（已删除），网页例先写回归、确认在改动前失败。没有新 PD。PROGRESS 第 3768–3769、3810 条。

### 做了什么（按提交）

- `f1a7be77` 问题：`fiveYearRows` 的 `inJobs` 按 CR 1.1(b) 找到合格期后，再核对倒数所用参考日持有的许可是否为 SW 21.2(b)(i) 要求的末段职业（care worker），不是则这一组不成立。原先只在递交日核对末段职业（`appliesOn`），参考日已换成护士的许可仍当作较早的 Table 3 许可计入。5 年候选读同一结果，因此也排除这类递交日。
  - 审核复现（6135 自 2023-06-01 至 2028-05-19，£26,000；接 2237 护士，自 2028-05-20 起，£35,000；模拟日 2028-05-05，未被拒、收入达标）：改动前 row A `PASS`、`LIKELY_ELIGIBLE`；改动后 row A 不适用，结论 `LIKELY_NOT_ELIGIBLE`，最早 2033-04-22 按 row B（护士许可满 5 年）。
  - 对照例：护士许可自 2028-07-01 起、参考日仍持 care worker 许可时，仍为 row A `PASS`。
- `3e0bc57a` 风险 1、2（重构）：
  - 存放：`SkilledWorkerFiveYear` 沿用主线的 `{ date, refused?, appliedBefore?, careEarnings? }`。本分支独有的 `later` 改为 `filings`，存其余递交日的 `{ date, appliedBefore?, careEarnings? }`，不再限于"后续"日期。`refused` 只存一处，各日共用。
  - 引擎读取：
    - `answersOn` 按递交日取 SW 21.2(a) 与 row A 答项，供 `fiveYearRows`、`appliedBeforeAnswer` 与 row A 收入使用。
    - `CL-SW-ONE-OFF` 与 `skilledWorkerFiling` 直接读共用的 `refused`。
    - 删除 `answersDate`、`withChainedFiveYear`、`fiveYearAnswers`；`evaluate` 不再预处理答项。
  - 题组链：
    - 起点：`firstFiveYearQuestions` 求模拟日的首个核对日，计算时不含答项，所以作答不改变题目所属的日期（同 review221-2 问题 2）。
    - 展开：`skilledWorkerFiveYearFields` 从起点开始，依次加上已答日期的逐日答项，取引擎（`atFiveYearFiling`）改查的递交日。某日未答、答案不再使引擎前移、或该日没有逐日问题时停止。答项不论在哪个模拟日给出，都参与展开。
    - 拒签答复不参与展开：确认被拒时，rows A 与 SW 21.2(b)(ii) 在各日都不可用，逐日答项改变不了结论；题目仍保留，改回"否"时答项不丢失。
  - 问卷：
    - 拒签题回显并保存共用答复。
    - 每组问题回显并保存该组日期的答项（`withFiling`），全部改回"未知"时清除。
    - "此前的答复对应其他日期"只在首组日期没有逐日答项、而其他日期有时显示。
  - 答项过滤（结果页、`#s`、`#draft`）：保留模拟日各题组所问的逐日答项，以及各答项日期作为模拟日时首组所问的答项（任务 189）。拒签答复只要有一个题组问到就保留。
  - 分享校验：`filings` 每条只接受有效日期与布尔值；主线旧档照常读取。本分支此前推送的 `later` 键不再读取（该写法未进主线）。
  - 两项风险的复现：
    - 风险 1（两段 6135；2027-02-01 答未被拒、收入"否"；改到 2027-02-15 后把拒签改答"是"）：改动前拒签题变回空白，CL-SW-ONE-OFF 为 `UNKNOWN`；改动后拒签题显示"是"，CL-SW-ONE-OFF 为 `FAIL`。结果页、本机草稿、`#s`、`#draft` 一致。
    - 风险 2（三段 6135；2027-02-01 答未被拒、收入"否"；改到 2027-02-15 后答当日收入"否"）：改动前只有 2027-02-15 一组；改动后接着显示 2027-02-20 一组，答"是"后为 5 年、2027-02-20 `PASS`。
  - 与主线行为的差异（按约定 (a)）：主线把拒签答复绑在答项日期上，模拟日核对别的递交日时不读。现在各日共用，两条主线断言随之改写：
    - 引擎 `one-off window › a refusal since 2027-01-27 ends the 5-year route…`："其他日期的答复不读"改为读取，未被拒为 `LIKELY_ELIGIBLE`，被拒为 `FAIL`。
    - 网页 `a moved simulation date keeps the answers with their date…`：CL-SW-ONE-OFF 由 `UNKNOWN` 改为 `PASS`，不再提示"答复对应其他日期"。另补一个仍会提示的情形：只有其他日期的收入答项。
- 本提交：本节、`docs/contracts.md` §22、删除报告末尾空行（建议）、PROGRESS 第 3810 条。

### 逐条处理表

| 条目 | 复现（改动前） | 处理 | 提交 | 回归（中英文） |
| --- | --- | --- | --- | --- |
| 问题 | 成立：row A `PASS`、`LIKELY_ELIGIBLE` | 修正 | `f1a7be77` | 引擎 `review221-7 problem`（含参考日仍为 care worker 的对照例） |
| 风险 1 | 成立：改答"是"后拒签题变空，CL-SW-ONE-OFF `UNKNOWN` | 重构 | `3e0bc57a` | 网页 `review221-7 › risks 1 and 2: refusal first` |
| 风险 2 | 成立：2027-02-15 答"否"后不显示 2027-02-20 的题 | 重构 | `3e0bc57a` | 网页 `review221-7 › risks 2 and 1: earnings first` |
| 建议 | 成立：`git diff --check` 报末尾空行 | 修正 | 本提交 | `git diff --check origin/main...HEAD` 无输出 |

### 怎么验证的

- **复现**：三条都按审核输入复现，结果与审核描述一致。
- **走查测试**（统筹要求）：用三段 6135 许可（自 2022-02-01、2027-02-15、2027-02-20 起，£26,500），中英文各走两遍：
  - 第一遍先答拒签再答收入（风险 1 后接风险 2）；
  - 第二遍先答收入，三个日期都答"否"，再在最后一日答拒签（风险 2 后接风险 1）。
  - 每一步（作答或改模拟日）都核对三条约定：
    - (a) 拒签题回显存放的那一个答复；结果页、本机草稿、`#s`、`#draft` 的 CL-SW-ONE-OFF 随之为 `FAIL`、`PASS` 或 `UNKNOWN`。
    - (b) 问卷恰好按顺序显示从模拟日起每个核对日的收入题，各显示该日答项；引擎评估的收入日期是链上最后一日（全部不可用或确认被拒时为首日）。
    - (c) 存放的逐日答项与走查中给出的全部答项一致，四处读取的结果相同。
- **反证**：问题的回归与两遍走查在换回改动前的代码后失败，复原后通过。走查分别失败在风险 1 的拒签回显（应为"是"、实际为空）和风险 2 缺少第三日题组。
- **引擎探针**：同一三段许可在 3 个模拟日、多种答项组合下打印题组、回显与结论，与手推的链一致。题组与过滤每次耗时 1–5 毫秒。
- **基线与快照**：两个代码提交后各跑一次 `pnpm baselines:update`，均无差异；golden 与任务 191 固定指纹也无差异。
- **门禁**：见本节末"门禁结果"。

### 没做或没验证的

- 浏览器视觉验收与 e2e 未做，留给统筹。
- 确认被拒时，问卷仍按不看拒签答复的链显示逐日问题。这些答项此时改变不了结论，保留是为了改回"否"时不丢失。
- 本分支此前推送的分享链接里的 `later` 答项不再读取（该写法未进主线）。

### 发现与建议（范围外，未实现）

- 改革栏 `ES-TRANSITIONAL-CARE-WORKER` 按模拟日当天持有的职业判断 SW 21.2(b)(i)。问题一例（模拟日 2028-05-05 仍持 care worker 许可，2028-05-20 起转护士）中，改革栏仍为 `PASS`；现行栏本轮起按 CR 1.1(b) 参考日的职业判断，row A 不适用。改革栏按截至模拟日的最近 5 年判断，不含递交后 28 天的倒数，所以两栏口径不同未必是错误；是否需要统一，请统筹决定。

### 门禁结果

在 `3e0bc57a` 加本提交的文档上跑 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && VITEST_MAX_WORKERS=4 pnpm test && pnpm --filter web build`，退出码 0。此前两个代码提交后跑过的 `pnpm baselines:update` 均无差异。

- lint、typecheck 全部通过；
- 测试全部通过：error-report 3、policy-data 78、engine 8,044（跳过 1）、game 1,633、web 5,293，`node --test scripts/` 34；
- web build 通过（96 个静态页）。

## 审核修正（Gemini review221-8）

审核：用户已停用 Codex，本轮起由 agy 的 Gemini 4 Neon 只读静态复审，统筹另做浏览器核对。Gemini 复审 `origin/main...HEAD`（HEAD `e3826299`），没有运行探针，结论"需要修改"：1 项问题、2 项风险、1 项建议。统筹要求先对照代码逐条核实，能复现的修正，不能复现的在报告里说明理由。

四条都先用临时探针（`packages/engine/test/zz-review221j-repro.test.ts` 等，已删除）在改动前的代码上复现，全部成立，全部修正。没有新 PD。PROGRESS 第 3811–3815 条。

### 做了什么（按提交）

- `04af9669` 风险 1：`currentResidence` 加 `endsOn` 选项：期间在某个倒数日已满 5 年、但当天持有的许可不符时，改试 28 天内下一次换证的日子。`fiveYearRows` 的 rows A、B 改用它核对 SW 21.2(b)(i) 的末段职业，取代第 7 轮在 `inJobs` 里的事后核对；第 7 轮的问题例（转护士后不再回到 care worker）结论不变。
  - 审核复现（6135 至 2028-05-19，2237 自 2028-05-20 至 2028-06-05，6135 自 2028-06-06 起；模拟日 2028-05-15）：改动前 2028-06-01（护士）倒数时 row A 不适用，5 年候选改到 2028-06-06；改动后按 2028-06-06 倒数适用 row A，递交日为 2028-05-15，作答后 `LIKELY_ELIGIBLE`。
- `9984988e` 问题：新增 `withAskedFiveYear`，`evaluate` 对申请人与主申请人的时间线都套用，只保留问卷在模拟日所问的 SW 21.2(a) 与 row A 答项，拒签答复照留。
  - 5 年未满、只问拒签时，为推算递交日保存的答项不读：现行栏、改革栏与家属所依的主申请人结论都同未作答。答项照常保存与分享（约定 (c)），模拟日到该递交日时再读。
  - 引擎从此只读问卷当日显示的逐日答项，约定 (b) 由构造保证，不再依赖逐条推理。
  - 审核复现（6135 自 2023-03-01 至 2029-02-28，£28,000；在 2028-02-02 答未被拒，再改回 2027-06-01）：
    - 收入答"否"：改动前转 10 年（2033-02-01）；改动后同未作答，为 5 年、2028-02-02，CL-SW-FIVE-YEAR `UNKNOWN`。
    - 收入答"是"：改动前 CL-SW-FIVE-YEAR 为 `PASS`；改动后为 `UNKNOWN`。
    - 两段许可时：改动前改查 2028-03-15；改动后仍为 2028-02-02。
    - SW 21.2(a)（6135 或 6112，CoS 2025-04-01，自 2025-06-01 起，满期递交日 2030-05-04）：答"否"改动前转 10 年（2035-05-04），改动后同未作答。到 2030-05-04 再读：答"否"时现行栏 10 年、改革栏相应过渡规则 `FAIL`，答"是"时改革栏 `PASS`。
    - 家属：伴侣所依的主申请人同样受影响，改动前最早日变为 2033-02-01、或 CL-SW-PARTNER-5Y 变为 `FAIL`；改动后同未作答。
- `619ef9c5` 风险 2：答项过滤 `activeSkilledWorkerFiveYear` 改为：模拟日问到任一 HC 791 题时，保留全部答项（拒签答复与各递交日的逐日答项），不再按"在其本身日期是否会问"逐日删减。引擎只读模拟日所问的答项（上一条），多留的答项不影响结论。
  - 审核复现（6135 自 2022-05-20 至 2027-06-01，£26,500；2027-05-20 答未被拒、收入"否"，引擎改查最后一段许可之后的 2027-06-02，答"是"；再改到未作答的 2027-05-21）：改动前 `#s`、`#draft` 丢掉 2027-06-02 的答项；改动后两种链接都保留，打开后改回 2027-05-20 仍为 5 年、2027-06-02 `PASS`。
- `eeaf1325` 建议：日期一步只显示共用的拒签题时，不再提示"此前的答复对应其他日期"；只有当日也问逐日题、答项却只给在其他日期时才提示。
- 本提交：本节、`docs/contracts.md` §22、PROGRESS 第 3815 条。另补回第 7 轮文档提交（`e3826299`）误删的 `docs/contracts.md` 文末换行，`git diff --check` 不报这类问题。

### 逐条处理表

| 条目 | 复现（改动前） | 处理 | 提交 | 回归（中英文） |
| --- | --- | --- | --- | --- |
| 问题 | 成立：只问拒签的日期读了推算递交日的收入或 SW 21.2(a) 答项，转 10 年、改判 `PASS` 或改查别的递交日，家属同样受影响 | 修正 | `9984988e` | 引擎 `review221-8 problem`（row A 收入；SW 21.2(a)，两栏；家属所依的主申请人）；网页 `review221-8 › problem`（组件作答与改日，核对本机草稿、`#s`、`#draft`） |
| 风险 1 | 成立：28 天内较晚的倒数日回到 care worker 时 row A 不适用 | 修正 | `04af9669` | 引擎 `review221-8 risk 1` |
| 风险 2 | 成立：改到未作答的日期后，链接丢掉最后一段许可之后递交日的答项 | 修正 | `619ef9c5` | 网页 `review221-8 › risk 2`（两种链接打开后改回原日期再评估） |
| 建议 | 成立：只显示拒签题时仍提示答复对应其他日期 | 修正 | `eeaf1325` | 网页 `review221-8 › suggestion` |

### 怎么验证的

- **复现**：四条都按审核输入在改动前的代码上复现，结果与审核描述一致。
- **反证**：每个新回归在换回改动前的代码后失败，复原后通过。
- **第 7 轮走查**：三段许可走查测试（约定 (a)–(c)）在每个提交后仍通过。
- **改动后再跑审核复现**：只问拒签的日期与未作答时结论相同；风险 1 递交日为 2028-05-15；风险 2 的过滤保留 2027-06-02 的答项。
- **基线与快照**：`pnpm baselines:update` 无差异；golden 与任务 191 固定指纹无差异。
- **门禁**：见本节末"门禁结果"。

### 没做或没验证的

- 浏览器视觉验收与 e2e 未做，留给统筹。
- 过滤不再按日期删减，分享链接可能带上时间线改动后不会再问到的旧答项。引擎只读模拟日所问的答项，所以不影响结论；这是为了让约定 (c) 对任何递交日都成立。
- 家属模拟中，主申请人在共同递交日的检索也只读主申请人问卷在模拟日所问的逐日答项，其余日期按未作答处理。

### 门禁结果

在 `eeaf1325` 加本提交的文档上，先跑 `pnpm baselines:update`（无差异），再跑 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && VITEST_MAX_WORKERS=4 pnpm test && pnpm --filter web build`，退出码 0：

- lint、typecheck 全部通过；
- 测试全部通过：error-report 3、policy-data 78、engine 8,052（跳过 1）、game 1,633、web 5,299，`node --test scripts/` 34；
- web build 通过（96 个静态页）。
