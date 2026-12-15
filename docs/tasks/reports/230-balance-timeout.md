# 任务 230 报告：游戏平衡测试在 CI 上超时——本机确认不是代码变慢，调整两组种子策略的时限

分支 `fable/230-balance-timeout`（从 main `2911a6c3` 建）。PROGRESS 第 3870–3871 条。没有规则语义改动，判断、说明、PD、SRC 都没动。

结论：同一台机器上，477fb976（任务 225 前）、de2ecb29（任务 225）与 main 的 6 个种子策略用时相同，游戏全套各文件用时也相同，任务 225 没有让代码变慢。CI 上的超时来自运行机快慢：同一提交重跑即通过，任务 225 前也有慢到 91 秒的一次。按 brief 第 3 条只做最小调整：两组种子策略的单测时限由 135 秒改为 225 秒，种子数与覆盖面不变。

## 1. 做了什么（按 commit 列）

### `2ed6b379` Test：种子策略平衡测试时限由 135 秒改为 225 秒（PROGRESS 3870）

- 改动：`packages/game/test/balance.test.ts` 两处时限。
  - "v3 seeded strategies"：skilled-worker、hong-kong-bno、family-partner 各 fast-forward／active／casual，共 9 项。`135_000` 改为 `225_000`，注释由"CI takes about 3x as long"改为"CI has taken up to about 5x as long"。
  - "13.2 Graduate seeded strategies"：3 项。`135_000` 改为 `225_000`，注释写明与上一组同一预算。
- 取值理由：
  - 原注释按"本机目标 45 秒、CI 约 3 倍"定 135 秒。
  - 现在本机 skilled-worker fast-forward 约 32 秒。统筹从 CI 日志取的同一项为 45–148 秒，是本机的 1.4–4.6 倍；147.7 秒那次超时是 4.6 倍。
  - 沿用原写法，取"本机目标 45 秒 × 约 5 倍"＝225 秒：
    - 目前最慢的一次（147.7 秒）约占时限的 66%；
    - 本机用时涨到 45 秒的目标、CI 仍按 4.6 倍时约 207 秒，也在时限内。
  - Graduate 一组没有超时过，但 active 本机约 27 秒，按 4.6 倍约 124 秒，离 135 秒只差 8%。它也在 brief 的 6 个种子策略里，所以用同一预算。
- 不变的：
  - 种子数（1–20）、三种策略、每个测试的断言与输出都不动。
  - 时限只在超时时起作用，不改变通过的结果。
  - 其他游戏测试的时限不动（包脚本的 `--testTimeout=60000`、nz-pack 的 120 秒、au-pack 的 60 秒等）。

### 本提交 Docs：任务 230 报告（PROGRESS 3871）

- 本报告。

## 2. 怎么验证的

### 2.1 是不是代码变慢（brief 第 1 条）

- 做法：
  - 477fb976 与 de2ecb29 用临时 worktree 检出，放在 `<scratchpad>/t230/` 下；main 2911a6c3 用本 worktree。没有切换本 worktree 的分支。
  - 三版之间依赖没有变化（`pnpm-lock.yaml` 与各 `package.json` 无差异），也没有改动游戏包的源码。临时 worktree 的根 `node_modules` 链接到本 worktree 的依赖，`packages/*/node_modules` 复制工作区的相对链接，所以引擎与政策数据各用各的源码。没有下载或安装任何东西。
  - 核对临时 worktree 确实用的是自己的引擎：在 477fb976 上跑 `content-pack-baseline.test.ts`，按它自己的快照通过。该快照里 skilled-worker 的 `assessments` 为 `ec4386e1…`，main 的为 `91a8e982…`（任务 225 更新了这一快照）。
  - 同一台机器（Apple M5 Pro，18 核，Node 26.15.0）、同一个 vitest 5.1.0、同样 `--maxWorkers=4`。在各自的 `packages/game` 里只跑这 6 个种子策略：

    ```
    node ../../node_modules/vitest/vitest.mjs run test/balance.test.ts --maxWorkers=4 --silent -t '(skilled-worker|graduate): 20 seeds' --reporter=default --reporter=json --outputFile=<scratchpad>/t230/results/<label>.json
    ```

  - 按 main、477、de2、main、477、de2 的顺序交替各跑两轮，用时取 vitest JSON 报告里每个测试的用时。

- 结果（秒，每格为第 1 轮／第 2 轮）：

  | 提交 | sw ff | sw active | sw casual | grad ff | grad active | grad casual |
  |---|---|---|---|---|---|---|
  | 477fb976（任务 225 前） | 32.0／30.4 | 28.4／27.0 | 11.4／11.1 | 0.5／0.5 | 26.9／26.6 | 11.1／10.9 |
  | de2ecb29（任务 225） | 30.5／31.6 | 27.1／28.5 | 10.7／11.3 | 0.4／0.5 | 26.9／27.5 | 11.1／11.4 |
  | main 2911a6c3 | 32.3／31.8 | 28.5／27.6 | 11.7／10.8 | 0.5／0.5 | 27.3／26.6 | 11.6／10.8 |

  - 每项三版的两轮平均相差不超过 3.4%（grad ff 不到半秒，不计），小于同一版两轮之间的差（最大 8.5%），也没有固定方向。
  - 本机没有变慢，CI 上那种"约慢一倍"在本机不存在。

- 游戏全套：按 CI 4 核时 vitest 的默认（3 个 worker），在 477fb976 与 main 上各跑一轮 `vitest run --testTimeout=60000 --maxWorkers=3`。
  - 两版 1,633 个测试全部通过。47 个文件用时合计 324.7 与 333.9 秒，墙钟 222 与 227 秒。
  - 各文件用时相同（秒，477fb976／main）：

    | 文件 | 用时 |
    |---|---|
    | balance | 209.9／214.7 |
    | ie-pack | 17.1／17.7 |
    | gr-pack | 16.4／17.1 |
    | es-pack | 13.8／15.0 |
    | pt-pack | 12.3／13.4 |
    | de-pack | 10.9／11.8 |
    | nz-pack | 10.6／10.5 |

  - 与 balance 同时跑的其他文件在本机也没有变重，所以也不是任务 225 让它们在 CI 上多占了 CPU。
  - 全套里最长的单测（秒，477fb976／main）：skilled-worker fast-forward 33.6／35.1，skilled-worker active 29.8／29.6，graduate active 27.4／27.2，hong-kong-bno active 22.0／23.3，hong-kong-bno fast-forward 20.0／23.0，family-partner fast-forward 18.1／17.9。

- 与 CI 对照（brief 里统筹从 CI 日志取的用时）：
  - CI 的 skilled-worker fast-forward 为 45–148 秒，是本机约 32 秒的 1.4–4.6 倍。
  - 任务 225 前的 299f7f87（12-14 12:45）也到了 91 秒，是同期其他运行的约 1.8 倍。
  - 两次超时（main 1b9be9b2、PR #101）重跑都通过：同一份代码，运行机不同，结果不同。
  - 统筹取到的任务 225 之后 4 次都偏慢，这一点本机数据解释不了，但不是代码造成的：三版本机用时相同，游戏包源码与依赖也没有变化。

### 2.2 Profiler（参考，不据此修改）

- 在 main 上用 `--execArgv=--cpu-prof` 跑 skilled-worker fast-forward 一项（32 秒），按函数汇总：
  - `structuredClone` 自身占 55%：游戏每个动作都复制整个状态。
  - 游戏的英国规则评估 `ukRules.evaluate`（含子调用）占 37%：引擎 `evaluate` 24%，`settlementNotRefused` 调用的 `skilledWorkerFiveYearFields` 13%。
  - 引擎日期换算 `fromMs`、`parts` 自身合计约 22.5%（16.7% 与 5.8%），`gbp` 约 5.5%。
- 这些热点在任务 225 之前就有（本机用时三版相同），不在本任务的修正范围，记在第 4 节。

### 2.3 基线与门禁

- 改动后先按原样跑 `pnpm baselines:update`：
  - 退出码 0。三段为网页 367 个通过（其余按名称跳过）、引擎 33 个、游戏 4 个。
  - 之后 `git status` 只有本任务改的两个文件，没有快照差异：评估结果、游戏快照、来源链接都一样。
- 再跑门禁 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && VITEST_MAX_WORKERS=4 pnpm test && pnpm --filter web build`（`2ed6b379` 的内容，本报告当时未提交）：
  - 退出码 0（包装脚本另记的 `GATE EXIT 0`）；
  - lint、typecheck 全部通过；
  - 测试全部通过：error-report 3、policy-data 86、engine 8,170（跳过 1）、game 1,633、web 5,317，`node --test scripts/` 34；游戏包 4 个 worker 用时 218.6 秒；
  - web build 通过（96 个静态页）。
  - 本机负载：开始时 load average 约 3.8，结束时约 7.1。
- 时限改动的格式：`prettier --check packages/game/test/balance.test.ts` 通过。
- 临时 worktree 用完已删除（`git worktree remove`），`git worktree list` 只剩原有的两个。

## 3. 没做或没验证的

- 新时限没有在 CI 上验证。brief 要求不下载任何东西，没有拉取 CI 日志，所以 CI 运行机的 CPU、Node 补丁版本等也没有核对。统筹可在这个 PR 的 CI 上看这几项的用时。
- 没有做性能优化。本机用时三版相同，按 brief 第 3 条只做最小调整。
- 没有减少种子数或覆盖面。
- e2e 与浏览器验收与本改动无关，没有做。

## 4. 发现与建议（范围外，未实现）

1. 若想让 CI 更宽裕、缩短 check 用时，可另开任务做不改输出的性能优化。profile 显示的候选：
   - 游戏每个动作 `structuredClone(state)`，复制整个状态（含引擎结果全文与日志），自身占 55%；
   - 引擎 `addDays` 等经 `new Date(ms).toISOString().slice(0, 10)` 换算日期，`fromMs`、`parts` 自身合计约 22.5%；
   - `gbp` 每次调用 `toLocaleString('en-GB')`，约 5.5%，可复用一个 `Intl.NumberFormat`。
   - 每项都要确认输出不变（`pnpm baselines:update` 无差异）。
2. `balance.test.ts` 整个文件本机约 210 秒，13 个测试在同一个 worker 里串行跑；按 CI 的 1.4–4.6 倍约 5–16 分钟，是游戏包测试的长尾。若要缩短 CI 墙钟，可考虑把各角色的种子策略拆到不同文件并行（不减少覆盖面）。
3. 统筹可在 CI 日志里比较快慢两类运行，确认波动来源：
   - 同一次运行里引擎包、网页包的测试是否也一起变慢（一起变慢即运行机整体偏慢）；
   - Set up job 的运行机镜像版本，以及 setup-node 解析出的 Node 版本（`.nvmrc` 只写 `26`）。
