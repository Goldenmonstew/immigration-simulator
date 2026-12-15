# 任务 235 CI 测试拆并行 job，保留 e2e 不稳定用例的证据

依据测试体检 audit-web 的 P2-3（check 里三个包的测试串行）与 P2-4（不稳定的证据被丢掉）。只改了 `.github/workflows/ci.yml`、README 一行与 `PROGRESS.md`，没有改代码，也没有改分支保护设置。

## 1. 做了什么

### `Chore: CI 单元测试拆成 engine、game、web 三个并行 job，check 改为汇总 job（任务 235）`（PROGRESS 3910，`4104e0a3`）

原 `check` job 的每一步都有去处：

| 原 `check` job 的步骤 | 现在的位置 |
|---|---|
| checkout、pnpm、Node 设置、`pnpm install --frozen-lockfile` | `engine`、`game`、`web` 各一份（每个 job 自己装依赖，有缓存，约 1 秒） |
| `node scripts/check-sensitive.mjs --all` | `engine` |
| `pnpm lint` | `engine` |
| `pnpm typecheck` | `engine` |
| `pnpm test` 中 error-report 的 `vitest run` | `engine`：`pnpm --filter error-report test` |
| `pnpm test` 中 policy-data 的 `vitest run` | `engine`：`pnpm --filter @uk-immigration/policy-data test` |
| `pnpm test` 中 engine 的测试（含 `test/bilingual.test.ts` 基线） | `engine`：`pnpm --filter @uk-immigration/engine test`（第 2 个提交加 `--maxWorkers=4`） |
| `pnpm test` 中 game 的测试（含 `test/content-pack-baseline.test.ts` 基线） | `game`：`pnpm --filter @uk-immigration/game test` |
| `pnpm test` 中 web 的测试（含 `source-page-links`、各 `*compat.test.ts`、`greece`、`united-states` 基线） | `web`：`pnpm --filter web test`（第 2 个提交加 `--maxWorkers=4`） |
| `pnpm test` 末尾的 `node --test scripts/` | `engine` |
| `pnpm build` | `engine`，放在最后 |

- **基线检查不是单独的命令。** 它是各包测试里的快照断言，正是 `pnpm baselines:update` 重算的那几个文件。CI 下 vitest 不写快照：`isCI` 且没传 `--update` 时 `updateSnapshot` 为 `none`，快照不符或缺失就失败。所以基线检查随各包测试分到三个 job。原步骤名 "Run tests and check baselines" 拆成三个同义步骤名：`Run engine/game/web tests and check baselines`。
- **静态检查与构建为什么放进 `engine` job。**
  - 用时依据：main 上最近 4 次成功运行里，敏感信息检查 13–24 秒、lint 17–26 秒、typecheck 36–61 秒、build 42–68 秒。
  - 同一运行（快机器）各包测试：error-report 0.1 秒、policy-data 0.8 秒、engine 112 秒、game 367 秒、web 379 秒、`scripts/` 3.6 秒。
  - 合计下来 `engine` job 约 4.2 分钟，`game` 约 6.3 分钟，`web` 约 6.5 分钟。原 `check` 在这次运行里约 16.6 分钟。
  - 体检记的慢机器约慢 1.7 倍，三个 job 同比变长，`engine` 仍是最短的。
- **原顺序保留。** `engine` job 里按原 job 的相对顺序：敏感信息检查 → lint → typecheck → 测试 → build。
  - 被其他包引用的 engine、game、policy-data 三个包，`exports` 都指向 `src/*.ts`；原 job 里测试本来就在 build 之前。所以测试不依赖构建产物。
  - 测试也不读 `next typegen`、`.next`、`out`、`dist` 的产物，所以 game、web 两个 job 不需要先跑 typecheck 或 build。
- **汇总 job `check`。**
  - `needs: [engine, game, web]`，`if: always()`，唯一一步把 `join(needs.*.result, ' ')` 逐个比对，全是 `success` 才通过。
  - 失败、取消、跳过都会让它失败。GitHub 把被跳过的 job 当作通过，所以它不能被跳过，用 `always()`。
  - 没有设显示名，检查名就是 `check`，与分支保护要求的名字一致。
  - `e2e` 不在 `needs` 里：它本来就是单独的必需检查，加进来只会让 `check` 等 e2e 跑完，并重复报 e2e 的失败。
- **部署链核对（brief 第 2 条）。** 工作流名 `CI` 与触发条件不变。
  - `deploy.yml` 与 `github-pages.yml` 都由 `workflow_run`（`workflows: [CI]`，completed，main）触发，第一个 job 要求 `conclusion == 'success'` 且事件为 `push`。
  - 新的五个 job 里 `engine`、`game`、`web`、`e2e` 没有条件，`check` 总会运行。任何一个失败或取消，整次运行的结论都不是 success，部署不会开始。
  - "跳过过期合并"的门（`.github/scripts/latest-main.sh`，构建前、上传前各查一次 main 的最新提交）在这两个部署工作流里，没有改动。
  - 重跑失败的 job 时，GitHub 连同依赖它的 `check` 一起重跑。结论变为 success 后照常触发部署，过期提交照样由这道门拦下。
  - `e2e-baselines.yml` 只能手动运行，不部署，与 CI 无关。
  - `scripts/release-gate.test.mjs` 只解析这两个部署工作流，不读 `ci.yml`。
- README "协作与发布流程"一节的 CI 说明同步改为新的结构。

### `Chore: CI 的 engine 与 web 测试加 --maxWorkers=4（任务 235）`（3911，`2b6f48cd`）

- vitest 5.1.0 的 `getDefaultMaxWorkers` 在 run 模式下是 `availableParallelism() - 1`，4 核的 CI 机器上只开 3 个进程。
- `engine`、`web` 两步加 `--maxWorkers=4`，由 pnpm 接在包脚本后面：`vitest run --testTimeout=60000 --maxWorkers=4`。
- game 不加：它的用时由最长的单文件 `balance.test.ts` 决定（任务 230）。
- CI 机器上的实际效果要在 PR 的 CI 运行里量。

### `Chore: e2e 结果与报告在运行未取消时都上传，保留 3 天（任务 235）`（3912，`16de3e63`）

- 上传 `apps/e2e/playwright-report` 与 `apps/e2e/test-results` 的条件，由 `failure()` 改为 `${{ !cancelled() }}`。保留期由 7 天改为 3 天。
- CI 上 Playwright 是 `retries: 1`、`trace: 'retain-on-failure'`：第一次失败、重试通过的用例整次运行是绿灯，那次失败的 trace 只留在这份产物里。
- CI 下 HTML 报告每次都生成，所以通过的运行也有文件可传，不会出现"没找到文件"的警告。

### `Chore: ci.yml 两处注释改准（任务 235）`（3913，`be906c59`）

- 页首注释原写"失败的包不遮挡其他包的结果"，改为"失败的 job 不遮挡其他 job"。`engine` 一个 job 里各步仍在第一个失败处停下。
- `engine` job 的注释原称"小包"，改为列出它跑的四组测试。

### `Docs: 任务 235 报告`（3914，`5e777175`）

本报告。

### `Fix: e2e 产物名带尝试次数，五条 pnpm --filter 测试命令加 --fail-if-no-match（任务 235）`（3915，本提交）

统筹第 1 轮审核提出两处风险，按要求修：

- **重跑时 e2e 产物同名冲突。** 产物名由 `e2e-results` 改为 `e2e-results-${{ github.run_attempt }}`，注释写明原因。
  - 用 `gh run rerun --failed` 重跑时，同一运行的第二次尝试不再上传同名产物。
  - 两次尝试的证据都保留，下载时名字为 `e2e-results-1`、`e2e-results-2`……
- **`pnpm --filter` 匹配不到包时静默通过。** 第 1 节表里的五条 `pnpm --filter … test` 都加了 `--fail-if-no-match`。
  - 参数放在脚本名 `test` 之前，所以是 pnpm 的参数，不会传给 vitest。
  - 第一处加了一句注释说明原因。
- 本报告第 1 至 4 节随之更新。

## 2. 怎么验证的

1. **YAML 语法。** 用本机已有的 PyYAML 6.0.3（`yaml.safe_load`）解析 `.github/workflows/` 下四个文件，全部通过：ci、deploy、e2e-baselines、github-pages。
2. **结构与命令集合。** 写了一个一次性脚本，放在 `<scratchpad>`，没有提交。它对照 main（`2911a6c3`）的 `ci.yml` 检查：
   - 工作流名 `CI` 与触发条件不变。
   - `check` 没有显示名，`needs` 恰好是其余三个测试 job，`if` 为 `always()`。`e2e` 存在，没有改名。
   - 旧 `check` 的 `pnpm test` 展开为各包 `test` 脚本加 `node --test scripts/`，新 job 的 `pnpm --filter X test 参数` 展开为 X 的 `test` 脚本。两边命令集合相同。
   - 除每个 job 各自的 `pnpm install` 外，没有命令重复。新增的参数只有 engine、web 的 `--maxWorkers=4`。
   - e2e 除上传一步外，各步都不变。
   - 反证：分别删掉 `pnpm lint`、从 `needs` 去掉 `web`、把 `always()` 改成 `success()`，脚本三次都报错。恢复后文件的 SHA-256 与改前相同，再跑通过。四个提交后各跑一次，都通过。
3. **汇总 job 的脚本。** 从 YAML 取出原文，用 GitHub Linux 默认的 `bash --noprofile --norc -eo pipefail` 运行。`success success success` 退出 0；`success failure success`、`cancelled success success`、`success success skipped`、`failure cancelled skipped` 都退出 1。
4. **pnpm 过滤与传参。**
   - 五个 `--filter` 各自匹配到一个包：用 `pnpm --filter X exec node -e` 打印包名核对。
   - 对 engine、web 运行 `pnpm --filter <包> test --maxWorkers=4 --passWithNoTests no-such-test-file-235`，pnpm 打出的命令是 `vitest run --testTimeout=60000 --maxWorkers=4 …`，参数确实传到了 vitest。过滤词不匹配任何文件，所以没有运行测试。
5. **vitest 5.1.0 源码（`node_modules`）。** 默认进程数是 `availableParallelism() - 1`；命令行的 `maxWorkers` 经 `resolveMaxWorkers` 生效；CI 下 `updateSnapshot` 为 `none`。
6. **跨步依赖。**
   - grep 测试，没有读取 `.next`、`out`、`dist` 的。
   - 写文件的测试只有 `about-page`（写临时目录）和 `export-wording`（未设 `EXPORT_WORDING=1` 时跳过）。
7. **用时。** 只读的 `gh run list`、`gh run view --json jobs`、`gh run view --log`，取 main 上 12-14 至 12-15 最近 4 次成功运行的步骤用时，以及最新一次的各包测试用时（数字见第 1 节）。
8. **分支保护。** 用只读的 `gh api` 查看：main 用经典分支保护，要求 `check` 与 `e2e` 两项（不限 app），`strict` 为 false，没有规则集。设置没有改。
9. **格式与 hook。**
   - `pnpm exec prettier --check .github/workflows/ci.yml README.md` 通过，`git diff --check` 通过。
   - 每次提交的 pre-commit、commit-msg hook 都通过，没用 `--no-verify`。
   - 本任务不改代码，按 brief 没跑全量门禁。
10. **第 1 轮审核修正（3915）。**
    - `pnpm --filter no-such-package-235 --fail-if-no-match test` 打印 "No projects matched the filters"，退出码 1。
    - 从 YAML 取出五条命令原文，各接上 `--passWithNoTests no-such-test-file-235` 运行：
      - 都匹配到各自的包，退出码 0；
      - vitest 的命令行里没有 `--fail-if-no-match`，engine、web 仍带 `--maxWorkers=4`；
      - 过滤词不匹配任何文件，所以没有运行测试。
    - 一次性脚本改为要求五条命令都带这个参数。去掉 game 一条的参数时它报错；恢复后文件的 SHA-256 与改前相同，再跑通过。
    - YAML 解析、`prettier --check`、`git diff --check` 通过。

## 3. 没做或没验证的

- **没有在 GitHub 上运行过。** 按约定不推送、不开 PR。以下几项要看 PR 的 CI 运行：
  - 拆分后的实际墙钟；
  - `--maxWorkers=4` 在 CI 机器上的效果；
  - `check` 是否被分支保护认作必需检查；
  - 通过的运行上传的产物大小。
- **GitHub 表达式没用专门工具检查。** 本机没有 actionlint，按要求不装。`always()`、`join(needs.*.result, ' ')`、`${{ !cancelled() }}`、`${{ github.run_attempt }}` 只按 GitHub 文档的写法核对；汇总 job 在真实失败、取消、跳过下的表现，只在本机用 bash 模拟过。
- **重跑时的同名产物：已用 `run_attempt` 规避（3915）。** 产物名改为 `e2e-results-${{ github.run_attempt }}`，每次尝试的名字不同，不再依赖 GitHub 怎样处理同一运行里的同名产物。
- **没有新增仓库内的测试或校验脚本。** 本任务只改 YAML，brief 没有要求；按 AGENTS.md，也不加自定义校验脚本。

## 4. 发现与建议（范围外，不实现）

1. **`pnpm --filter` 匹配不到包时静默通过——已在本任务处理（3915）。** pnpm 10.34.4 下，过滤名写错或包改名时，只打印 "No projects matched the filters"，退出码 0，CI 那一步会变绿但一个测试都没跑。五条 `pnpm --filter … test` 都已加 `--fail-if-no-match`，不匹配时退出码 1。
2. **`engine` 的 `pnpm build` 与 e2e 的构建重复**（体检 P3-2）。拆分后 `engine` 不在关键路径上，删掉它只省运行时长，不缩短墙钟。brief 要求每步都保留，所以没删。
3. **重跑时的产物名——已在本任务处理（3915）。** 产物名改为 `e2e-results-${{ github.run_attempt }}`，两次尝试的证据都保留。没有用 `overwrite: true`，因为它会删掉上一次尝试的产物。
4. **并发占用翻倍。** 每次 CI 运行由 2 个长 job 变为 4 个（engine、game、web、e2e），外加几秒的 `check`。批量合并、多个 PR 同时更新时，若触到账号的并发 job 上限，会出现排队。
5. **统筹测量的口径。**
   - `check` 现在只是汇总，几秒钟。单元测试用时分别在 `engine`、`game`、`web` 三个 job 里。
   - 若有按 job 名 `check` 统计用时或抓日志的脚本，需要改看这三个 job。CI 的关键路径约等于三者中最长的那个。
6. **flaky 提醒没做。** 体检 P2-4 提到的可选做法：list 报告出现 `flaky` 时写一条 `::warning::`。brief 没有要求。
7. **game 暂不加进程数。** 等任务 230 处理完 `balance.test.ts` 的单文件用时，再看 game 加 `--maxWorkers=4` 有没有收益。
8. **AGENTS.md 不用改。** 其中三处"CI 的 `check`"（第 9、54、69 行）仍然准确：基线与敏感信息检查失败时，`check` 都会随之失败。
