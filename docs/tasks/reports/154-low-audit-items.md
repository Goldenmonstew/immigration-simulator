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
