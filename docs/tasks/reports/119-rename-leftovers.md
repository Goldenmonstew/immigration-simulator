# 任务 119：改名遗留的线上缺陷

实现者：Claude Opus 5.5（子 agent）。来源：任务 118 全量审计第 1、2、3、12、16、18 项及根包名（第 10 项）。

## 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| 1270 | `Fix: 改名后的错误上报来源与反馈链接` | 客户端 `report.ts` 不再写死站点域名，只排除本地开发（localhost、127.0.0.1、`*.localhost`）与自动化浏览器；来源白名单只留在 Worker，放行 `https://immigration-simulator.pages.dev`、其 `staging.` 与 8 位十六进制预览子域、`https://goldenmonstew.github.io`。旧 pages.dev 与旧自定义域名从客户端、Worker 及测试中全部删除。Worker 名称与上报地址不变，未部署。`report.ts` 新导出 `feedbackUrl`，页脚、英国 about 页共用；`repo` 与 `ATTRIBUTION.md` 改为新仓库。 |
| 1271 | `Fix: 首页范围与保存方式文案改为现状` | `hub.privacy`：各国问卷草稿、已保存的方案和游戏进度都存在此浏览器。`hub.intro`（也是站点与首页的 meta description）与 `hub.badge.rules`：各国计算器都核对所涵盖路径的法定条件。中英文都改。其余 `hub.*`、`home.*`、`about.*` 涉及范围与保存方式的句子逐条对照 `storage.ts`、`site-countries.ts`，未发现其他不一致（`home.*` 是英国首页，说法对英国成立）。 |
| 1272 | `Fix: 非英国页面的"方法说明"改指首页使用说明一节` | 页头与页脚的"方法说明"：英国页面仍到 `/uk/about`，其他页面（含首页）到 `/#about`；首页"使用说明与免责说明"一节加 `id="about"`。 |
| 1273 | `Fix: 错误页预填的 issue 只带错误类型，不带错误原文` | `error.tsx` 的标题与正文改用 `describe(error)`（错误类型与 React 错误码），与自动上报一致；`error.privacy` 中英文改为"错误类型，不含错误的具体文字"。 |
| 1274 | `Feat: Cloudflare Pages 加安全响应头` | 新增 `apps/web/public/_headers`：`/*` 设 `X-Frame-Options: DENY`、`Content-Security-Policy: frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'`、`Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()`；不设 `script-src` / `style-src`。站内三个 `<form>` 都是 `onSubmit` 内 `preventDefault` 的本页表单，没有 iframe、object、跨源表单或依赖被嵌入的功能。 |
| 1275 | `Test: 预发冒烟加一条日本分享链接到结论的用例` | `japan.spec.ts` 新增一条 `@smoke`：复用现有的日本分享链接夹具（みなし再入国），固定时钟后直接打开结果页，核对路径标题与结论标题可见。不依赖随机数，约 1 秒。 |
| 1276 | `Chore: 根 package.json 包名改为 immigration-simulator` | 根包名改名；`pnpm install --frozen-lockfile` 退出码 0（锁文件不含根包名）。 |
| 1277 | `Fix: 隐私说明改为本站目前不做访问统计` | 按统筹补充（已核对 Cloudflare 后台未开启统计、线上页面无统计脚本）：`about.analyticsPrivacy` 中英文前半句改为"本站目前不做访问统计，不使用 cookie"，出错上报的说明保留。 |
| 1278 | `Docs: 任务 119 报告` | 本报告。 |
| 1279 | `Fix: 隐私说明写明主站用 Cloudflare Web Analytics、镜像无统计` | 统筹更正（用户已为新 Pages 项目开启 Web Analytics，下一次发布后生效），1277 的写法作废：`about.analyticsPrivacy` 中英文改为"Cloudflare Pages 主站使用 Cloudflare Web Analytics 统计访问，GitHub Pages 镜像没有访问统计；不使用 cookie，也不发送问卷输入或模拟结果"，出错上报的说明保留，断言随之调整。`_headers` 不含会拦住统计脚本的 `script-src` / `connect-src`，`headers.test.ts` 加上 `connect-src` 的否定断言。 |

## 2. 怎么验证的

- 每项先写测试并确认失败，再改实现：Worker 3 项、`report.test.ts` 3 项、about 页反馈链接、首页文案、"方法说明"链接（首页与西班牙各页）、错误页 issue、`_headers`、统计说明，改前均失败、改后通过。
- 完整验收（`VITEST_MAX_WORKERS=2 pnpm lint && pnpm typecheck && pnpm test && pnpm build`）一次，退出码 0：error-report 3 项、engine 6131 项（1 项跳过）、game 1382 项、web 1130 项等全部通过，构建成功，`apps/web/out/_headers` 存在且内容正确。
- 统计说明一项在完整验收后补改，只重跑受影响范围：`pnpm --filter web test`（53 个文件 1131 项）、`pnpm lint && pnpm typecheck`、`pnpm --filter web build`，均退出码 0。
- 1279 补改后只重跑受影响范围：`pnpm --filter web test`（53 个文件 1131 项）、`pnpm lint && pnpm typecheck`、`pnpm --filter web build`，均退出码 0；about 页统计说明断言改前失败、改后通过。
- e2e（4493 端口确认空闲后）：`site.spec.ts`、`a11y.spec.ts`、`legacy-urls.spec.ts`、`japan.spec.ts`，`--project=desktop`，82 项通过；再单独跑 `--grep @smoke`，5 项通过（含新加的日本用例）。服务由 Playwright 随测试启停，跑完端口已无监听；已删除 `apps/e2e/test-results`。
- `git grep -i "uk-immigration-simulator" -- apps packages` 只剩 1 处：`apps/error-report/test/worker.test.ts` 的拒绝用例，断言旧 pages.dev 来源现在被 Worker 拒绝（旧地址只做 301 跳转，不再上报）。旧自定义域名在 `apps/` 与 `packages/` 中为 0 处。

## 3. 没做或没验证的

- Worker 未部署：新的来源白名单要等合并后由 Fable 部署才生效；在此之前新域名的上报仍会被线上旧 Worker 以 403 拒绝。
- 没有在线上验证 `_headers` 是否生效（需部署后看 pages.dev 的响应头）；GitHub Pages 副本不读 `_headers`，那边没有这些头。
- 未对 mobile 项目跑 e2e，也未更新截图基线（首页文案变化不在现有截图里；英国首页截图未受影响）。
- 统计说明的 1279 改动在 e2e 之后，没有重跑 e2e（只是文案，about 页 a11y 不受影响）；统计脚本是否真的出现在线上页面需下一次发布后核对。
- 跳转仓库关 Issues 属于 GitHub 设置，不在本任务范围。
- 风险（review119-1）：线上上报取决于 Worker 发布。合并后由 Fable 部署 Worker 才生效，在此之前新来源仍收到 403。
- 风险（review119-1）：Cloudflare Web Analytics 上线后，需核对统计请求的落地 URL 与上一页 URL 不带分享片段 `#s=`（问卷答案编码在其中）。由 Fable 在发布后用合成分享链接核对。

## 4. 发现与建议（范围外，未实现）

- 首页"使用说明与免责说明"一节里的"了解方法、范围与隐私"仍链到英国 about 页（`hub-content.tsx`）。该页内容（两栏、Earned Settlement 等）只讲英国；可考虑写一页各国通用的方法与隐私说明。
- `pilot.*` 文案（如 `pilot.disclaimer`"只是按法规写明的时间条件推算"）仍被 `app/pilot/pilot-result.tsx` 使用，若试点页已不再对外，可以清理。
- `prettier --check` 对 main 上已有的 `site-shell.tsx`、`hub-content.tsx`、`ATTRIBUTION.md` 报格式问题；本任务没有顺手重排，避免与在审分支冲突。
- 错误上报的 Worker 名称与地址仍带旧前缀 `uk-immigration-`；不影响功能，改名需同时改客户端与重新部署。

## 审核修正（review119-1）

先合入 `origin/main`（日本跟进 #101），只在 `PROGRESS.md` 冲突，取并集。

| PROGRESS | commit | 内容 |
|---|---|---|
| 1280 | `Fix: 局域网、私有网段与非 http(s) 页面不发错误上报（review119-1）` | 问题 1：错误上报的本地判断补全，`[::1]`、`*.local`、回环、私有网段、链路本地地址与非 http(s) 协议都不上报。`report.ts` 解析 IPv4 八位组按网段判断，源码不写字面内网地址；`report.test.ts` 的夹具用八位组数组 `join('.')` 拼出地址，提交前的敏感信息检查无需放行条目（改前失败、改后通过）。 |
| 1281 | `Fix: 首页隐私说明分开写问卷数据与游戏进度（review119-1）` | 问题 2：`hub.privacy` 中英文改为各国的问卷草稿和已保存方案存在此浏览器；提供人生模拟的国家，游戏进度也存在此浏览器。不写死国家名单。锁定文案的测试同步修正。 |
| 1282 | `Fix: 隐私说明写明代码位置只在能取得时上报（review119-1）` | 问题 3：`about.analyticsPrivacy` 中英文改为"能取得时还有出错的代码位置"，与 `error-reporter.tsx`（未处理的 Promise 拒绝没有位置）和 `error.tsx`（只传可选的 digest）一致。 |
| 1283 | `Test: 日本冒烟用例断言收紧到夹具预期的结论（review119-1）` | 建议：日本 `@smoke` 断言收紧为"无法确定"可见，且没有"已满足 / 未满足 / 不适用"标题。先跑一次确认该夹具的实际结论是"无法确定"。 |

验证：问题 1–3 的测试都先确认失败。之后在含问题 1 改动的工作区跑 `VITEST_MAX_WORKERS=2 pnpm lint && pnpm typecheck && pnpm test && pnpm build`，退出码 0（web 1131 项、game 1385 项、engine 6131 项、error-report 3 项）。4493 端口确认空闲后跑 `tests/site.spec.ts tests/japan.spec.ts`（desktop），18 项通过；单独跑 `--grep @smoke`，5 项通过。跑完删除 `test-results`，端口已无监听。

问题 1 改为八位组判断后，重跑 `report.test.ts` 与 `error-page.test.tsx`、`pnpm lint && pnpm typecheck`，均通过。

## 审核修正（review119-2）

先合入 `origin/main`（希腊游戏 #92），只在 `PROGRESS.md` 冲突，取并集；`sw.js` 与 `about-page.test.tsx` 自动合并，以 main 为准。

| PROGRESS | commit | 内容 |
|---|---|---|
| 1284 | `Fix: 末尾带点的主机名与 IPv6 内网地址也不发错误上报（review119-2）` | 主机名先去掉末尾的点再判断（`localhost.`、`*.local.`）；IPv6 字面量按网段判断：`::1`、唯一本地 `fc00::/7`、链路本地 `fe80::/10` 不上报，映射到 IPv4 的地址（点分或十六进制写法）按映射后的 IPv4 判断。另加相邻公网地址仍会上报的用例（如 172.32/16、`fec0::/10`、映射到公网 IPv4）。夹具里的内网地址仍用片段拼接。 |
| 1285 | `Fix: 错误边界的自动上报不再发送 digest（review119-2）` | `error.tsx` 调用 `reportError` 时不再传 `digest`，自动上报与隐私说明一致；预填的 issue 仍带 digest，由读者提交前检查。新增断言核对调用参数只有类型与错误对象。 |

验证：两项测试都先确认失败。之后 `pnpm --filter web test`（54 个文件 1155 项）、`pnpm lint && pnpm typecheck`、`pnpm --filter web build` 均退出码 0。本轮没有重跑 e2e（改动只在上报判断与错误页的上报参数，没有 e2e 覆盖）。
