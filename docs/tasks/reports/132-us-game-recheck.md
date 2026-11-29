# 任务 132：美国生活模拟游戏——Codex 补做复查的修正

实现者：Claude Opus 5.5（子 agent）。来源：PR #93（任务 106）的 Codex gpt-6.2-sol 补做复查 recheck-93（基于 main `3d1d5f32`）。

## 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| 1500 | `Fix: 美国游戏绿卡详情按结果页规则显示日期（recheck-93）` | 问题 1。`apps/web/app/united-states/game/shell.tsx` 的进度详情不再直接读 `earliestDate`，改用结果页同一个 `pathwayDate(pathway, unitedStatesModule.earliestLabel)`：`presentUnitedStatesResult` 把已完成返美的 `travelDate` 置为 `null`，详情随之省略"计划返美日"这一行；其他路径的标签与日期与结果页相同。只改美国游戏外壳，共用外壳与英国、日本、希腊未动。 |
| 1501 | `Fix: 晓雯不再预设 I-751 免面谈决定（recheck-93）` | 问题 2。SRC-080 8 CFR 216.4(b)(1) 由 USCIS 审查后决定是否免面谈：`characters.ts` 去掉晓雯的 `interviewRequirement: 'cleared'`。C16 的递交阶段仍是 MET（`checkStatus(filing)`），核准阶段 `reviewed(undefined)` 为 UNKNOWN。`usRequest` 同时丢弃时间线里的 `interviewRequirement`（游戏从不设置它），线上已有存档里旧的 `'cleared'` 不再进入引擎。俊浩没有条件身份，不经过 C16；他其余的 `'cleared'` 预设是角色背景事实（无犯罪、品行等），不是 USCIS 在核准时才作的裁量决定。 |
| 1502 | `Fix: I-751 说明写明游戏把寄件日视作送达日（recheck-93）` | 问题 3。`town.ts` 的 I-751 说明（中英文）改为：纸本申请以 USCIS 实际收到那天为递交日（SRC-081, 1 USCIS-PM B.6 注 1），收到合格申请后条件身份自动延续到裁定（SRC-080, 8 CFR 216.4(a)(1)），游戏把寄件日视作送达日；免面谈由 USCIS 审查后决定（SRC-080, 8 CFR 216.4(b)(1)），游戏不预设、不模拟，递交阶段记为申请待决、核准阶段无法确定。游戏仍在寄件当天记录 `filed.i751`。`rules.ts` 对应注释同步；`docs/SOURCES.md` 的 SRC-080、SRC-081 条目各补一行定位（216.4(b)(1)；Vol 1 Part B Ch 6 注 1）。 |
| 1503 | `Fix: 损坏存档的 I-751 记录不再跳过条件身份到期（recheck-93）` | 风险第 2 条。`rules.ts` 新增 `isDay` / `filedBy`：到期判断只把 `YYYY-MM-DD` 格式的 `filed.i751` 算作已寄件；`greenCardPathway` 与 `usRequest` 的 `by()` 同样只认 `YYYY-MM-DD` 格式（与共用读档校验用的同一个正则；1508 起进一步限定为真实日历日、且不晚于当前日期）。非法值按未寄件处理，存档照常读入，快进到 12 月进入 `overstayed`。 |
| 1504 | `Test: e2e 跟随晓雯开局绿卡栏改为无法确定（recheck-93）` | 问题 2 的连带：晓雯开局绿卡进度条的结论从"最早 2027-06-17"变为"无法确定"（与俊浩入籍栏 FUTURE + 核准 UNKNOWN 的排法一致，百分比不变），`united-states-game.spec.ts` 的断言随之调整。 |
| 1505 | `Docs: 任务 132 报告` | 本报告。 |
| 1506 | `Fix: I-90 说明同样写明游戏把寄件日视作送达日（recheck-93）` | 统筹跟进：`town.ts` 的 I-90 换卡说明（中英文）去掉"按寄出那天算"，改为纸本申请以 USCIS 实际收到之日为递交日（SRC-081, 1 USCIS-PM B.6 注 1，该注适用于所有纸本申请，已在 SOURCES 的 SRC-081 条目登记），游戏把寄件日视作送达日；加文案测试。统筹决定：晓雯的 `bonaFide: 'cleared'` 保留为角色事实（婚姻真实是申请人自己的事实陈述，不是 USCIS 的裁量结论），不改代码。 |

### 对已有存档的影响（角色初始设定有改动）

- 存档格式、存档键与读档校验都没变，线上已有的美国游戏存档照常可读。
- 已有晓雯存档的时间线里仍留着 `interviewRequirement: 'cleared'`，但 `usRequest` 会丢弃它：读档时重新评估，结果与新开局同一时点完全相同（`a saved spouse game no longer presets the I-751 interview decision` 断言 `toEqual`）。玩家会看到绿卡栏的核准阶段从"已满足"变为"无法确定"；开局到寄件前的绿卡进度条结论从最早日期变为"无法确定"。
- 俊浩存档不受问题 2 影响；问题 1 只改显示。

## 2. 怎么验证的

- 每个问题先写回归测试并确认失败，再改代码：
  - 问题 1：`the green card detail shows the date the result page shows`（zh-CN、en），改前详情含"计划返美日 / Planned return date"而失败。
  - 问题 2：`USCIS decides whether the I-751 needs an interview, so approval stays open`（game）与 `a saved spouse game no longer presets the I-751 interview decision`（web，旧存档），改前核准为 MET / 预设仍在而失败。
  - 问题 3：`the I-751 note treats the mailing day as the day USCIS receives it`，改前说明含"按寄出那天算"而失败。
  - 风险 2：`a damaged I-751 record does not keep conditional residence`（game，`'invalid'`、`'1'`、`0`、`true`）与 `a save with a damaged I-751 record reaches the lapse ending`（web，经 `previewGameSave` 读档），改前没有进入 `overstayed` 而失败。
- 结局链接草稿经结果页同一入口回读的一致性测试（`the ending link opens the same %s timeline on the US result page`）保持通过。
- 完整验收 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build` 跑了一次：lint、typecheck 通过；error-report 3 项、policy-data 23 项、engine 6131 项（1 项跳过）通过；game 1413 项中 1412 项通过，1 项超时——英国的 `balance.test.ts > skilled-worker: 20 seeds, fast-forward`（135 s 超时，与本改动无关；当时本机负载均值 76–160，其他 worktree 有约 10 个 vitest 同时在跑）。该文件单独重跑 13 项全部通过；`pnpm test` 因此中断，web 测试与构建随后单独补跑：web 54 个文件 1159 项通过，`pnpm build` 退出码 0。
- e2e（4494 端口确认空闲后）：`game.spec.ts`、`life.spec.ts`、`united-states-game.spec.ts`，`--project=desktop`，首轮 25 项通过、1 项因问题 2 的预期变化失败（晓雯绿卡栏不再显示"最早 2027-06-17"）；修改断言后重跑 `united-states-game.spec.ts` 5 项通过。服务由 Playwright 随测试启停，跑完端口无监听；已删除 `apps/e2e/test-results`。

## 3. 没做或没验证的

- 已发出的旧版结局链接（风险，统筹决定不改代码）：旧版游戏生成的晓雯结局链接带着预填的 `interviewRequirement: 'cleared'`，分享格式不记录答案来自游戏还是问卷，无法与玩家在问卷里自己填的"已免面谈"区分，所以结果页照原样回读，C16 明细显示 `MET`；路径总判定仍为 `NOT_MET`，与本分支生成的链接一致。三类数据的处理分别是：旧游戏存档读入后由 `usRequest` 丢弃预设、重新评估（C16 为 `UNKNOWN`）；已发出的旧结局链接是当时游戏结论的快照，照原样回读；普通问卷草稿与分享链接里玩家自己填的答案不受影响。1507 的测试固定这一现状。

- 风险第 1 条（本机问卷草稿未经美国问卷解码校验就进入引擎：`completed: "false"` 被当成已完成，`trips: [null]` 抛 `TypeError`）涉及各国共用的回读文件 `apps/web/lib/storage.ts`、`apps/web/lib/page-result.ts`，按 brief 不在本任务。
- 没有在浏览器里截图做视觉验收（详情少一行、进度条结论文字变化），留给 Fable。
- 五个 commit 只在最终状态跑过完整验收，中间 commit 没有逐个单独验证。

## 4. 发现与建议（范围外，不实现）

- I-90 换卡说明同类问题已按统筹决定在 1506 一并修正。
- 晓雯的 `bonaFide: 'cleared'`：统筹决定保留为角色事实，不改代码（见 1506）。
- 风险第 1 条建议另开任务：本机草稿读入时走各国问卷解码校验（与分享链接回读同一路径）。

## 审核修正（review132-1）

| PROGRESS | commit | 内容 |
|---|---|---|
| 1507 | `Test: 旧版结局链接照原样回读（review132-1）` | 问题 1，统筹决定不改代码：测试用旧版游戏会写入的 `interviewRequirement: 'cleared'` 构造晓雯 2027-12 的结局链接，经结果页同一入口回读，断言草稿照原样保留、C16 为 `MET`（本分支生成的链接为 `UNKNOWN`），两者路径总判定都是 `NOT_MET`。 |
| 1508 | `Fix: 递交记录只认真实且不晚于当前的日期（review132-1）` | 风险 1：`rules.ts` 的 `filedBy` 只认真实存在的日历日（`2027-02-29` 不算）且不晚于给定日期（未来日期按未寄件处理）。到期判断按新季度日期、绿卡栏与评估按评估日、`hooks.ts` 的寄件选项（`conditional`）按当天、宣誓前的"只剩 I-751 待决"按评估日、游戏顶栏的待决状态（`visaStatus.pending`，I-751 与 I-90）按当天，统一用它。损坏存档读入后不显示待决，窗口内的寄件选项照常提供，快进到 12 月进入 `overstayed`。 |
| 1509 | `Docs: 任务 132 报告补审核修正（review132-1）` | 本节；第 1 节 1503 的描述按实际范围更正；第 3 节补旧结局链接的风险说明。 |

验证：回归测试先确认失败再改代码——game 的 `a damaged I-751 record does not keep conditional residence` 加 `'2027-02-29'`、`'2028-01-01'` 并断言窗口内仍有寄件选项（改前选项被隐藏而失败）；web 的 `a save with a damaged I-751 record reaches the lapse ending` 覆盖 `'invalid'`、`'2027-02-29'`、`'2028-01-01'` 并断言 `pending` 为 false（改前为 true 而失败）。旧链接测试固定现状，改前改后都通过。`us-pack.test.ts` 24 项、`united-states-game.test.tsx` 与 `united-states.test.tsx` 84 项通过；`pnpm lint`、`pnpm typecheck` 退出码 0。按统筹安排未重跑完整验收与 e2e。风险 2（异常本机问卷草稿）仍留给共用任务。
