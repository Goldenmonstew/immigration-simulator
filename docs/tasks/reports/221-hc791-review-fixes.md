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
