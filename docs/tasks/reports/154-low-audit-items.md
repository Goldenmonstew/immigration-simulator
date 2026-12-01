# 任务 154：全量审计的低危项与依赖安全告警

实现者：Claude Opus 5.5（Claude Code 子 agent）。来源：`docs/tasks/reports/118-full-audit.md` 第 13、16、17、18 条与 Dependabot 的 `minimatch` 告警。

## 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
| --- | --- | --- |
| 1940、1941 | `Chore: 收窄发布工作流的密钥范围，只发布 main 最新提交，冒烟加非英国问卷用例` | 第 1、2 项。`deploy.yml`：`CLOUDFLARE_API_TOKEN`、`CLOUDFLARE_ACCOUNT_ID` 从 job 级 `env` 挪到两次 `wrangler pages deploy`；`GH_TOKEN` 只给版本检查与 "Record release"；`checkout` 设 `persist-credentials: false`，构建、Playwright 安装与冒烟步骤读不到任何令牌；`permissions` 仍只有 `contents: write`。两个发布工作流（`deploy.yml`、`github-pages.yml`）第一步用 `gh api repos/$GITHUB_REPOSITORY/commits/main` 查 main 最新提交，与 `workflow_run.head_sha` 不同就输出 notice 并跳过其余步骤（GitHub Pages 的 deploy job 以 build job 的输出为条件）。"Record release" 设 `continue-on-error: true`。`@smoke` 加「日本再入国问卷到结果」用例（`japan.spec.ts`，直接打开问卷页，选普通再入国許可，两次提交，看到结果标题），CI 的 e2e 运行全部用例，所以它同样在 CI 里跑。`docs/deploy.md` 同步发布流程，回滚说明改为撤销 PR（见第 4 段）。 |
| 1942、1943 | `Refactor: 离线缓存名由构建时的提交哈希生成，场景页名单改读国家注册表` | 第 3 项。`sw.js` 的 `CACHE_NAME` 改为 `${CACHE_PREFIX}__CACHE_VERSION__`；`apps/web` 的 `build` 改为 `next build && node scripts/stamp-sw.ts`，把 `out/sw.js` 的占位符换成 `BUILD_SHA` 前 7 位，没有 `BUILD_SHA` 时为 `dev`。旧缓存仍由 `activate` 按前缀清理；base path 逻辑与旧地址的自注销 service worker 没动。`about-page.test.tsx` 改为断言源码里是占位符、替换后为哈希或 `dev`。`docs/deploy.md` 第 4 节写明缓存名不用手工改。国家名单：`site-shell.tsx` 里确有第二份写死的名单（11 个国家 id，用于决定跳到正文用按钮还是 `#main` 链接），改用 `site-countries.ts` 的 `nonUkCountries`；没有把各国模块引入站点外壳（外壳在根布局里，引入会让每页都加载 12 国的规则代码），改在 `game-drafts.test.ts` 加一条测试：各国模块的 `scenarioLinks` 恰好是"英国以外都有"。 |
| 1944 | `Chore: 升级 eslint 与 typescript-eslint，修复 minimatch 拒绝服务告警` | 第 5 项。见下方说明。 |
| — | `Merge: 合入 main（任务 129 等，批次 #16）` | `sw.js` 与 `about-page.test.tsx` 的冲突取本分支的构建时缓存名，丢掉 main 的手工版本号 `2026-11-29-reform2`。 |
| 1945 | `Fix: 分享链接与英国草稿的列表长度设上限，错误页报告只带类型、路径与版本` | 第 4 项。任务 129 已给英国草稿加了各列表行的字段类型校验，但没有长度上限；其他国家的解码也都没有。`share.ts` 新增 `MAX_LIST_ROWS = 1000` 与 `withinListLimit`（递归检查所有数组）：`decodeDraft` 解析 JSON 后先检查，覆盖所有国家的分享链接；英国 `decodeUkDraft` 开头同样检查，覆盖链接、本机草稿与保存的情景。超过上限返回 `undefined`，即按无效草稿处理。上限取 1000 而不是 brief 举例的 200：日本永住、英国出境记录等列表十年内上百条是可能的，1000 条正常使用达不到，而链接已长到几十 KB。错误页：main 上的 `error.tsx` 已不带 `error.message`（只带 `describe()` 的错误类型与 React 错误码），本次再去掉 `digest` 与浏览器 UA，只留页面路径（`usePathname()`，不含查询串与 hash）、错误类型与版本号，与 `error.privacy`「页面地址、版本号和错误类型」一致；测试断言正文恰好是这三行。 |
| 1946 | `Docs: 任务 154 报告` | 本报告。 |

`minimatch` 说明：`pnpm why minimatch -r` 显示只有一个版本 10.2.6，经 `eslint@10.14.0`（`@eslint/config-array@0.23.5`）与 `typescript-eslint@8.72.1`（`@typescript-eslint/typescript-estree`）引入，都是根 `package.json` 的开发依赖。升级直接依赖：`eslint` 10.15.0（11-13 发布，依赖 `minimatch ^11.0.5`、`@eslint/config-array ^0.23.6`）、`typescript-eslint` 8.73.0（11-16 发布，`typescript-estree` 依赖 `minimatch ^11.0.1`）。锁文件里现在只有 `minimatch@11.0.9`，没有用 `pnpm.overrides`；`pnpm audit` 无告警。不进线上产物的依据：站点是 `next build` 的静态导出（`output: 'export'`），`apps/web` 的 `dependencies` 只有 next、react、react-dom、phaser 与三个工作区包，`minimatch` 只在运行 eslint 与 typescript-eslint 时加载。

## 2. 怎么验证的

- 第 1、2、3、5 项提交前：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build` 退出码 0。
- 合入 main、做完第 4 项后：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && BUILD_SHA=abc1234 pnpm build` 退出码 0。测试数：error-report 3、policy-data 67、engine 6483（1 项跳过）、game 1632、web 70 个文件 1629 项、`scripts/` 28 项，全部通过；英国平衡测试没有超时。`apps/web/out/sw.js` 里为 `${CACHE_PREFIX}abc1234`；之后不设 `BUILD_SHA` 重跑 `pnpm --filter web build`，为 `${CACHE_PREFIX}dev`。
- e2e（确认 4521 端口空闲；Playwright 自带的 webServer 跑完自行退出，端口无残留）：`E2E_PORT=4521 npx playwright test tests/site.spec.ts tests/questionnaire.spec.ts tests/legacy-urls.spec.ts --project=desktop --reporter=line` 14 项通过（含离线用例）；`E2E_PORT=4521 npx playwright test --grep @smoke --project=desktop --reporter=line` 6 项通过（含新用例）。跑完删除 `apps/e2e/test-results`。
- 工作流：本机没有 `actionlint`，用 YAML 解析确认两个文件语法正确，并逐步核对 `if:` 表达式（统一为 `steps.latest.outputs.current == 'true'` 与 `needs.build.outputs.current == 'true'`）、`env` 与 `secrets.*` 引用。
- 单测：`share.test.ts` 新用例覆盖英国直接解码与链接在 1000 / 1001 条出境记录的边界，以及日本链接 1000 / 1001 条行程；`error-page.test.tsx` 断言正文只有三行。

## 3. 没做或没验证的

只能在 main 上的实际发布中验证（验证方法）：

- **只发布最新提交**：合并后看 Actions → Deploy to Cloudflare Pages 与 Deploy to GitHub Pages 的 "Check this is the latest main" 步骤，正常发布时没有 notice，后续步骤都执行。要验证跳过：等 main 前进后重跑较早一次 CI，两个发布工作流的该步骤应出现 `Not deploying <sha>: main is now at <sha>.` / `Not publishing ...` 的 notice，其余步骤显示为跳过，GitHub Pages 的 deploy job 跳过，运行结论为成功。
- **密钥范围**：Deploy 运行日志里，构建、Playwright 安装、冒烟步骤展开的 env 中不应出现 `CLOUDFLARE_API_TOKEN`、`CLOUDFLARE_ACCOUNT_ID`、`GH_TOKEN`；两次 deploy 步骤成功说明密钥已传到；"Record release" 成功并生成 `deploy-<日期>-<sha>` 的 Release 说明 `gh` 在不保留检出令牌时仍可用。
- **Record release 不阻断**：只有该步骤失败时才能看到（步骤红叉加注释，job 与运行为绿）。
- **预发冒烟**：Smoke-test staging 步骤应列出 6 项，含「a Japanese re-entry questionnaire reaches its result」。
- **缓存名**：发布后打开线上 `/sw.js`，`CACHE_NAME` 应以该提交前 7 位结尾；页脚版本号同为这 7 位。

其他：

- action 固定到提交哈希按 brief 不做。`PROGRESS.md` 按阶段拆分按 brief 不做。
- `next dev` 直接服务 `public/sw.js`，开发服务器下的缓存名是占位符原文 `uk-immigration-pwa-__CACHE_VERSION__`（也是固定值，没有影响）；构建产物里才是 `dev` 或哈希。
- 其他国家的本机草稿与情景读取没有加长度上限（它们不经过 `share.ts` 的 `decodeDraft`）；本机数据只来自本站自己的写入。

## 4. 发现与建议（范围外，不实现）

- 回滚方式变了：原来 `docs/deploy.md` 写的"重跑旧提交的 CI 即可回滚"与本次"只发布 main 最新提交"直接冲突，已改为 Cloudflare 后台回退或在 main 上开 `git revert` 的 PR；GitHub Pages 副本只能用撤销 PR。如果需要不经 PR 的紧急回滚，可以考虑给发布工作流加 `workflow_dispatch` 并显式指定提交，本次没做。
- 缓存名随每次发布变化后，每次上线老用户都会重新预缓存全站（约 170 项，审计第 19 条）。之前只在页面变化时手工改版本号；上线频繁时流量会增加，可与第 19 条"按访问过的国家缓存"一起考虑。
- 审计第 16 条最后一点（Cloudflare 与 GitHub Pages 各自发布、一边失败时版本不一致）本次没有处理，brief 未要求。

## 审核修正（review154-1）

Codex 第一轮审核结论"需要修改"：7 个问题、3 条风险、2 条建议。按协调员的决定逐条处理（PROGRESS 1947–1951）。

### 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
| --- | --- | --- |
| 1947 | `Fix: 每次上传前重新核对最新提交，发布排队不互相取消，Release 拆成独立写权限 job（review154-1）` | 问题 1–4。新增 `.github/scripts/latest-main.sh`，"是否最新"只在这一处实现：比较 `gh api repos/$GITHUB_REPOSITORY/commits/main` 与传入的 SHA，相同输出 `current=true`，否则留 notice、输出 `current=false`。Cloudflare 在构建前、预发上传前、正式上传前各调一次，每段步骤都以前一次核对的输出为条件；GitHub Pages 在构建前与 deploy job 开始时各调一次（deploy job 为此稀疏检出 `.github/scripts`，权限加 `contents: read`）。两个工作流的 `concurrency` 改为 `group` + `queue: max`（文档依据见下）。`deploy` job 改为 `contents: read`，只读的 `GH_TOKEN` 只给核对步骤；"Record release" 移到新的 `release` job：`needs: deploy`，只在正式上传步骤成功时运行（`deploy` 的 `outputs.released`），唯一有 `contents: write`，步骤仍为 `continue-on-error`。没有上一条 Release 时用 `git log -20 "$SHA"`。`docs/deploy.md` 第 3 节同步。 |
| 1948 | `Fix: 手工上传带提交 SHA，缓存盖章改为普通脚本并在构建末尾核对（review154-1）` | 问题 5、6 与建议 1。根 `package.json` 的 `deploy:pages` 改为 `BUILD_SHA=$(git rev-parse HEAD) pnpm build && …`（工作区不干净时照样带 `HEAD`，文档写明应从干净的提交上传）。`scripts/stamp-sw.ts` 换成 `scripts/stamp-sw.mjs`：普通 ESM，只用 `node:fs`、`String.prototype.replaceAll` 与 `import.meta.url`，Node 22.0 起可运行；替换后读回文件，缓存名不是 `uk-immigration-pwa-<版本>` 或占位符残留就以退出码 1 结束，`pnpm build` 随之失败。这项检查就在构建里，CI 的 `check`、`e2e` 与两个发布工作流的构建都会跑，没有新增 job。`about-page.test.tsx` 直接运行同一脚本：带 SHA 得到前 7 位且占位符消失，不带得到 `dev`，对已盖章的文件再运行则失败。 |
| 1949 | `Fix: 草稿大小检查带深度与总量预算，链接先限长度，本机读取统一检查（review154-1）` | 问题 7。`share.ts` 的 `withinSizeLimits` 一次遍历同时限制单个列表 1000 行、嵌套 32 层、总值 20000 个，任何超限返回 `false`，深度上限保证不会因递归抛 `RangeError`。分享解码先检查编码长度不超过 `MAX_LINK_LENGTH`（100000 字符）。依据：十二国所有游戏角色玩满一年后的问卷草稿，最长的链接约 4300 字符、嵌套 7 层、几百个值；1000 条出境记录的链接约 5 万字符，仍在长度上限内，由行数上限判定。检查放在两处：`share.ts` 的 `decodeDraft`（各国链接）与 `storage.ts` 的 `readStoredDraft`（各国本机草稿与保存的情景）；`decodeUkDraft` 不再自己遍历，英国链接只检查一次。测试：1001 行、5000 层嵌套、25 个各 900 项的列表（每个都在行数上限内、总量超限）三种输入，各自都能通过英国的字段校验、也都在链接长度内；它们作为链接打开时是无效草稿；作为本机草稿读取时结果是 `{ draft: undefined, available: true, rejected: true }`（不是存储不可用）；作为保存的情景时只有这几条标为无效，正常的情景照常列出、`available` 为真。日本链接同样在 1000 / 1001 行处分界。 |
| 1950 | `Test: 国家一致性测试直接比对注册表（review154-1）` | 建议 2。测试里的模块 ID 集合等于 `siteCountries`，启用 `scenarioLinks` 的模块 ID 集合等于 `nonUkCountries`；测试名单或注册表漏收国家都会失败。 |
| 1951 | `Docs: 任务 154 报告补审核修正（review154-1）` | 本节。 |

### 问题 2 的文档核实

[GitHub Docs：Workflow syntax › concurrency](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#concurrency) 的原文（摘句）：

- 默认行为："By default, any existing `pending` job or workflow in the same concurrency group will be canceled" "and the new queued job or workflow will take its place."
- `queue` 属性："To allow more than one `pending` job or workflow run to wait in the same concurrency group, use the optional `queue` property."；"`single` (default): At most one job or workflow run can be `pending` in the concurrency group."；"`max`: Up to 100 jobs or workflow runs can be `pending` in the concurrency group." "When the queue is full, any additional jobs or workflow runs are canceled."
- 顺序："Jobs or workflow runs in the same concurrency group are processed in first-in-first-out (FIFO) order according to the time each one started waiting on the concurrency group"
- 限制："The combination of `queue: max` and `cancel-in-progress: true` is not allowed"（本仓库没有用 `cancel-in-progress`）。

语义正是"保留全部排队的运行（最多 100 个）、按开始等待的先后串行执行"，所以采用 `queue: max`，不改用"发布 main 最新且 CI 已成功的提交"的做法。

### 四种时序的推演（`queue: max` + 三次核对）

以 A 先合并、B 后合并为例；"核对"指 `latest-main.sh`。两个发布工作流各自串行，推演对两者相同（GitHub Pages 的第二次核对在 deploy job 开始时）。

1. **A、B 先后合并，CI 按序完成。** A 的发布运行先开始。B 在 A 的哪次核对之前合入，A 就在那次核对处跳过其后的步骤（运行成功、留 notice、不创建 Release）；B 合入时 A 已过正式上传前的核对，则 A 上线。B 的运行排在 A 之后（不会被取消），核对通过后发布 B。结果：线上是 B。
2. **B 的 CI 先完成。** B 的运行先开始，核对通过，发布 B。A 的运行在队列里等待（默认的 `single` 下，若此前还有一次运行在进行，较晚到达的 A 会取消排队中的 B，两者都不发布——这正是审核指出的问题；`queue: max` 下 B 保留）。轮到 A 时第一次核对发现 main 是 B，跳过。结果：线上是 B，A 从未上线。
3. **A 发布途中 B 合入。** A 在下一次核对（预发上传前或正式上传前，GitHub Pages 为 deploy job 开始时）发现 main 已是 B，跳过其后的步骤；若 B 在 A 正式上传前的核对之后才合入，A 会上线。B 的运行排在后面，发布 B。结果：线上最终是 B；旧代码最多在 B 的运行完成前短暂在线，且不会在 B 之后再被发上去。
4. **重跑一次旧的 CI。** 旧提交的发布运行第一次核对就发现不是 main 最新，跳过全部后续步骤，运行成功。结果：线上不变。

剩余情形：B 的 CI 失败时，A 的运行已因不是最新而跳过，线上停在更早的版本，直到修复 main 的提交通过 CI 并发布；这与"main 一红就先修"的约定一致。核对与上传之间仍有几秒的窗口，但同一工作流的运行是串行的，较新的运行总在其后上传，线上最终总是较新的提交。

### 2. 怎么验证的

- 每项改动后先跑受影响的单测：`about-page.test.tsx`（9 项）、`share.test.ts`、`country-scenarios.test.ts`、`share-backup.test.tsx`（共 63 项）、`game-drafts.test.ts` 的注册表用例。
- `stamp-sw.mjs`：在 `<scratchpad>` 的副本上带 `BUILD_SHA=abcdef123456` 运行得到 `abcdef1`，对已盖章的副本不带 `BUILD_SHA` 再运行以退出码 1 结束并打印原因。
- 两个工作流 YAML 解析通过，`sh -n .github/scripts/latest-main.sh` 通过；逐条核对 `if:` 链（`latest` → `before-staging` → `before-production` → `production`，GitHub Pages 为 `latest` → `needs.build.outputs.current` → deploy job 的 `latest`）。本机没有 actionlint。
- 完整验收 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && BUILD_SHA=abc1234def pnpm build`：退出码 0。本轮开工时 main 没有新提交；改完后 main 合入了批次 #18，再合一次（`sw.js`、`about-page.test.tsx` 取本分支的占位符，丢掉 `2026-11-29-reform3`），合并后重跑。测试数：error-report 3、policy-data 67、engine 6537（1 项跳过）、game 1632、web 1659、`scripts/` 28，全部通过，英国平衡测试没有超时。构建末尾的盖章核对通过，`apps/web/out/sw.js` 为 `${CACHE_PREFIX}abc1234`。
- e2e（合并后重跑；4521 端口先确认空闲，跑完无残留，已删除 `apps/e2e/test-results`）：site、questionnaire、legacy-urls 三个文件 14 项通过（含离线用例）；`--grep @smoke` 6 项通过。

### 3. 没做或没验证的

"只能在实际发布中验证"清单更新为：

- **正常发布**：Deploy to Cloudflare Pages 的三次核对步骤都没有 notice，预发、冒烟（6 项）、正式上传依次执行，`release` job 运行并创建 `deploy-<日期>-<sha>`，Release 的目标是该 SHA。Deploy to GitHub Pages 的两次核对都没有 notice。
- **首次 Release**：仓库还没有任何 Release 时，说明应列出最近 20 个非合并提交，不报 `SHA~20` 解析错误。
- **跳过**：main 前进后重跑较早的 CI，两个发布工作流都只执行第一次核对并留 `Not publishing …: main is now at ….`，其余步骤、`release` job 与 GitHub Pages 的 deploy job 都显示跳过，运行为成功。
- **排队**：短时间内合并两个 PR 时，Actions 里两次发布运行都应先后执行（第二次在第一次结束后才开始），不出现"Canceling since a higher priority waiting request exists"一类的取消。
- **权限**：`deploy` job 日志开头的 GITHUB_TOKEN Permissions 只有 `Contents: read`；`release` job 为 `Contents: write`。构建、Playwright 安装、冒烟步骤的 env 里没有 Cloudflare 密钥与 `GH_TOKEN`。
- **Release 失败不阻断**：只有它真的失败时才看得到：`release` job 里该步骤红叉加注释，job 与运行为绿。
- **缓存名**：发布后线上 `/sw.js` 的 `CACHE_NAME` 以该提交前 7 位结尾，与页脚版本号一致。
- **手工上传**：`pnpm deploy:pages` 本次没有运行（不连接 Cloudflare）。

### 4. 发现与建议（范围外，不实现）

- `queue: max` 最多保留 100 个排队运行，超过时新到的运行被取消；本仓库的合并频率远低于此。
- 审核的三条风险（实际发布与跳过状态、Release 的写入与呈现、预发耗时）都只能在 main 上的实际发布中核对，已并入上面的清单。

## 审核修正（review154-2）

Codex 第二轮审核结论"需要修改"：1 个问题、3 条风险、1 条建议。开工时 HEAD 为协调员合入加拿大 #15 后的 `510167cd`。PROGRESS 1953–1955。两项改动都先写测试、确认失败后再改。

### 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
| --- | --- | --- |
| 1953 | `Fix: 第一次核对用工作流自身版本的脚本，重跑旧 CI 也能正常跳过（review154-2）` | 问题与建议。原来两个工作流先检出待发布提交、再从它的树里运行 `latest-main.sh`；本任务合入之前的提交没有这个脚本，重跑那时的 CI 会因 `sh` 找不到文件（退出码 127）而失败。现在每个 job 的第一步不带 `ref` 稀疏检出 `.github/scripts` 到 `release-gate/`（`workflow_run` 触发的工作流按默认分支的工作流文件运行，不带 `ref` 的检出取默认分支在触发时的提交，即工作流自身的版本），第一次核对把脚本复制到 `$RUNNER_TEMP` 再运行；核对通过后才检出待发布提交（带 `ref`）。Cloudflare 后两次核对与 GitHub Pages deploy job 的核对都运行 `$RUNNER_TEMP` 里同一份脚本。构建与上传仍用并核对目标 SHA。脚本改为：最新提交取 `LATEST_MAIN`（未设时调 GitHub API），相同输出 `current=true`；不同时只留 notice、不输出、退出码 0。新增 `scripts/release-gate.test.mjs`（`pnpm test` 末尾的 `node --test scripts/` 会跑，不新增 CI job）：相同与不同两种结果；逐行读取两个工作流（没有 YAML 库，按缩进拆出各 job 的步骤），断言第一次核对之前的步骤不检出其他提交、每次核对都运行 `$RUNNER_TEMP` 的脚本、第一次核对之后的每一步都有 `steps.<id>.outputs.current == 'true'` 条件、每次上传（两次 wrangler、`upload-pages-artifact`、`deploy-pages`）等待紧邻它之前的那次核对。改前四项全部失败；改后通过。另做了一次变异检查：把正式上传的条件改成预发前的核对，测试报"does not wait for the check right before it"。`docs/deploy.md` 同步。 |
| 1954 | `Fix: 超大的保存情景以占位呈现、不再序列化，单条异常不影响其余情景（review154-2）` | 风险 2。`readScenarios` 逐条读取，单条抛异常只把该条标为无效；被大小检查拒绝的情景把 `draft` 换成占位 `{}`（界面对无效情景只显示名称与日期，不读 `draft`），这次读取不回写存储，原文保留。测试：一条 10,000 层的坏情景与一条正常情景并存时，`available` 为真，正常情景照常显示，坏情景标为无效、`draft` 为 `{}`，没有写回存储。说明：本机 Node 26 下 10,000 层（直到 100,000 层）的 `JSON.stringify` 并不抛异常，所以改前这条测试只在"占位、不回写"的断言上失败；浏览器的栈更小时才会出现审核描述的整列不可用，改后不再对这类条目做深度序列化。 |
| 1955 | `Docs: 任务 154 报告补审核修正（review154-2）` | 本节。 |

### 时序推演补充

在 review154-1 一节的四种时序之后补一行：

5. **重跑本任务合入之前的旧 CI。** 第一次核对用的是工作流自身版本（默认分支）的脚本，不依赖旧提交的树：旧提交不是 main 最新，核对留下 notice、不输出 current；其后的检出、构建、上传、`release` job 与 GitHub Pages 的 deploy job 全部跳过，运行成功结束。

### 2. 怎么验证的

- `node --test scripts/release-gate.test.mjs`：改前 4 项失败，改后 4 项通过；变异检查见上。
- `share.test.ts` 的大小限制用例：改前在占位断言处失败，改后通过；`share.test.ts`、`country-scenarios.test.ts`、`share-backup.test.tsx` 共 63 项通过。
- 两个工作流 YAML 解析通过。
- 完整验收 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && BUILD_SHA=abc1234def pnpm build`（日志 `<scratchpad>/gate-154-review2.log`）：退出码 0。测试数：error-report 3、policy-data 67、engine 6545（1 项跳过）、game 1632、web 1662、`scripts/` 32（含新增 4 项），全部通过，英国平衡测试没有超时；`apps/web/out/sw.js` 为 `${CACHE_PREFIX}abc1234`。开工前与验收前各 `git fetch`，main（`b99862cd`）已在本分支内，无需再合。
- e2e（日志 `<scratchpad>/e2e-154-review2.log`；4521 端口先确认空闲，跑完无残留，已删除 `apps/e2e/test-results`）：site、questionnaire、legacy-urls 三个文件 14 项通过；`--grep @smoke` 6 项通过。

### 3. 没做或没验证的

"只能在实际发布中验证"清单在 review154-1 的基础上补充：

- **重跑合入前的旧 CI**：两个发布工作流的第一次核对步骤留 `Not publishing …` notice，其余步骤与 job 显示跳过，运行为成功（不再出现退出码 127）。
- **稀疏检出**：核对第一步检出的 SHA 对应发布事件触发时的默认分支快照，确认核对脚本取自 `release-gate/.github/scripts/latest-main.sh`。默认 cone 模式也会检出仓库根目录的文件。随后带 `ref` 的检出应对应待发布的 `workflow_run.head_sha`。

已知限制（风险 1、3，按协调员决定不改）：

- 最后一次核对与实际上传之间仍有几秒的窗口：新提交恰在这时合入，旧提交会短暂上线，随后新提交自己的运行（排在同一并发组里）再发布它，线上最终是新提交。两次相近的合并后核对排队、跳过状态与两站最终的 SHA。
- 实际发布仍待核对：Release 的目标 SHA 与正文、日本冒烟用例与预发耗时。`release` job 的检出如遇 GitHub 故障失败，会让整次运行显示失败（站点已上线）；步骤级 `continue-on-error` 只覆盖 "Record release" 本身。

### 4. 发现与建议（范围外，不实现）

- `release` job 的检出失败也会让运行变红；如需完全不阻断，可把 `continue-on-error` 提到 job 级，本次按协调员上一轮的决定维持步骤级。

## 审核修正（review154-3）

### 1. 做了什么（建议的 commit）

- `Fix: 保留未操作情景的存储原文（review154-3）`（1956）

  `apps/web/lib/storage.ts`、`apps/web/test/share.test.ts`、`PROGRESS.md`。读取超限和无效情景时返回无效标记，以 `{}` 作为草稿占位。保存、删除、新建或覆盖分享前备份时，逐条沿用其余记录的 JSON 原文。单独读取时仍可回写有效草稿的既有修正，同批其他记录保留原文。
- `Test: 锁定两个发布 job 的启动条件（review154-3）`（1957）

  `scripts/release-gate.test.mjs`、`PROGRESS.md`。断言 GitHub Pages 的 `deploy` 等待 `build.outputs.current` 为真，Cloudflare 的 `release` 等待 `deploy.outputs.released` 为真。
- `Docs: 更新任务 154 审核修正报告（review154-3）`（1958）

  `docs/tasks/reports/154-low-audit-items.md`、`PROGRESS.md`。稀疏检出验收核对脚本路径与两次检出的 SHA，说明默认 cone 模式会一并检出根目录文件。

### 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm --filter web test test/share.test.ts -t 'preserves untouched stored scenario records'`。修复前四个用例均复现 1001 条英国出境记录被写成空草稿。修复后，保存、删除、新建及覆盖备份均保留未操作记录原文，复读仍返回无效占位。覆盖格式合法但超限、字段无效和 10,000 层嵌套。
- `VITEST_MAX_WORKERS=4 pnpm --filter web test test/share.test.ts test/scenarios.test.ts test/country-scenarios.test.ts test/share-backup.test.tsx`。71 项通过。
- `node --test scripts/release-gate.test.mjs`。6 项通过。在 `<scratchpad>` 的工作流副本里逐一删除两个 job 条件，分别触发对应测试失败。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && BUILD_SHA=abc1234def pnpm build`。首轮 lint 发现测试夹具多余转义，修正后完整重跑退出码为 0。共 9,947 项测试通过，另有 1 项引擎测试跳过。回读本次构建的 `apps/web/out/sw.js`，缓存名以 `abc1234` 结尾，版本占位符已替换。
- `git diff --check` 通过。

### 3. 没做或没验证的

浏览器 E2E 和提交由统筹执行。以下两项留待实际发布核对：

- **发布排队与旧 CI 重跑。** 最后一次核对与上传之间仍有短窗口。观察两次相近合并的排队顺序及两站最终 SHA，再重跑合入前的旧 CI，确认两个工作流均成功跳过发布。
- **首轮实际发布产物。** 核对 GitHub Release 的目标 SHA 和正文、预发冒烟六项的结果与耗时、两站 `/sw.js` 的缓存名。`release` job 的 checkout 仍可能令运行失败，步骤级 `continue-on-error` 只覆盖 `Record release`。

### 4. 发现与建议

本轮未发现需要另行处理的事项。
