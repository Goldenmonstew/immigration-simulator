# 任务 238 报告：首次离线也能开游戏；离线 e2e 改为核对缓存

分支 `fable/238-offline-game`（从 main `2dc4b779` 建，已含任务 234 的 e2e 夹具）。PROGRESS 第 3940–3943 条。依据体检 `t231/audit-web.md` 的 P3-8 与 P2-2。没有规则语义改动，判断、说明、PD、SRC 都没动。

结论：

- 问题复现了，而且出错比体检推测的更早：从没在线开过游戏的人，离线打开游戏页直接停在错误页"这一页出了点问题"，连角色选择都出不来。原因是游戏客户端由 `next/dynamic` 懒加载，Service Worker 只预缓存页面 HTML 里引用的脚本。
- 修法：构建后列出 `/_next/static` 的全部文件和游戏文件（音乐、音效除外），SW 安装时一并预缓存。英国、马来西亚首次离线开局通过；12 国的懒加载分块与游戏文件由缓存核对逐项检查；按 GitHub Pages 镜像的 base path 构建后，英国同样能首次离线开局。
- 预缓存由 200 项 21.74 MiB 增至 397 项 25.55 MiB，多 3.81 MiB（gzip 估算由 5.15 增至 6.52 MiB）。
- 离线 e2e：86 次离线跳转换成一次缓存核对，本机约 2.4 秒。保留三个真实离线流程：存有草稿的结果页、爱尔兰问卷、两国离线开局。
- "An unknown error occurred when fetching the script"：本机 Chrome 跑 e2e 时没有出现；用 Chrome 只读打开 GitHub Pages 镜像，SW 能注册、接管页面并预缓存。没有改代码。
- 第 1 轮审核后：镜像上指向首页的页头、页脚链接改为带结尾斜杠。离线时从政策页点"所有国家"、从"我的进度"点"政策依据""方法说明"，都能打开首页。

## 1. 做了什么（按 commit 列）

### `0d1642ba` Fix：Service Worker 预缓存全部分块与游戏文件，首次离线也能开游戏（PROGRESS 3940）

- 先复现，再修：
  - 新用例 `the uk game starts on the first offline visit` 与 `the my game starts on the first offline visit`（`apps/e2e/tests/site.spec.ts`）。
  - 步骤：打开 `/`，等 SW 控制页面（这时安装已经预缓存完毕），离线，用现有的 `startGame` 打开游戏页并开局。
  - 断言：画布与开场卡片出现。夹具同时断言没有未捕获报错、没有错误页。
  - 修复前（main 的 SW）两例都失败：页面停在错误页"这一页出了点问题"（带"重试"），等不到角色按钮，90 秒超时。trace 里的报错是 `ChunkLoadError: Failed to load chunk /_next/static/chunks/1tpwc45lm4sit.js`。
- 原因：
  - `app/game-page.tsx` 用 `next/dynamic(..., { ssr: false })` 加载 12 国的游戏客户端。这类分块不写进页面 HTML，只出现在脚本里的分块清单中。
  - 原 SW（`public/sw.js:36-45`）只预缓存 HTML 里 `src`、`href` 引用的 `/_next/static` 文件。
  - 本次构建共 157 个分块，页面 HTML 引用 111 个。另外 46 个只在用到时加载，全是游戏的：12 国游戏客户端、英国 4 个角色的故事、各国小镇画布、Phaser（1.16 MiB）等，合计 3.31 MiB。
  - 游戏的图片和地图（`/game/...`）也不在预缓存里。游戏页横幅虽以 `<link rel="preload">` 写在 HTML 里，但 SW 只收 `/_next/static` 的路径。
- 修法：
  - 新脚本 `apps/web/scripts/list-offline-assets.mjs`，`build` 里排在 `stamp-sw.mjs` 之后。它列出 `out/_next/static` 下的全部文件，以及 `public/game` 下除 `.ogg` 以外的文件，写入 `out/offline-assets.json`。路径不带 base path，与 `offline-pages.json` 一样由 SW 的 `at()` 加前缀。
  - `sw.js` 安装时先照旧缓存页面与图标，再读 `offline-assets.json`，与按页面 HTML 扫出的资源合并后 `cache.addAll`。读两份清单共用一个小函数 `list()`。
  - 缓存名随构建变化的机制没动。
- 取舍：
  - 清单取 `_next/static` 的全部文件，不按引用关系只挑游戏分块。全部文件只比全部分块多 3 个几十字节的构建清单文件；按引用挑选要依赖 Turbopack 分块清单的格式，脚本更复杂。
  - 游戏文件从 `public/game` 列，不从 `out/game` 列：`out/game/` 里还混有旧链接 `/game` 跳转页的 RSC 文件（`__next.*.txt`）。
  - 不预缓存音乐与音效：14 个 `.ogg`，共 4.65 MiB，比这次其余新增加起来还多。游戏默认静音（`sound.ts` 的 `readMuted` 在没有设置时返回静音），只有玩家打开声音后才请求这些文件。离线时打开声音只是没有声音，不报错（`play()` 与环境音的 `fetch` 都有 `catch`）。
  - 保留按页面 HTML 补资源的扫描。GitHub Pages 镜像的文件是 `max-age=600`，安装时可能从 HTTP 缓存拿到上一版的页面。它引用的上一版文件已经不在，`addAll` 失败，这次安装作废，旧 worker 和与它一致的缓存留着，下次再装。删掉扫描的话，会装上一个脚本缺失的页面。Cloudflare 主站的页面是 `max-age=0, must-revalidate`，不受影响。
  - 开发模式（`next dev`）没有 `offline-assets.json`，SW 安装会失败，不接管页面。e2e 与线上都用构建产物，不受影响。
- 预缓存大小（同一次构建，按文件字节；gzip 是用 Node 的 zlib 逐个压缩后的估算）：

  | | 项数 | 大小 | gzip 估算 |
  | --- | --- | --- | --- |
  | 修复前：86 页、清单与 2 个图标、HTML 引用的 111 个文件 | 200 | 21.74 MiB | 5.15 MiB |
  | 修复后：再加 49 个 HTML 没引用的 `/_next/static` 文件、148 个游戏文件 | 397 | 25.55 MiB | 6.52 MiB |
  | 增加 | +197 | +3.81 MiB（+17.5%） | +1.37 MiB |

  - 增量里分块 3.31 MiB（46 个懒加载分块加 3 个构建清单文件），游戏文件 0.50 MiB。
  - 86 页 HTML 本身占 16.00 MiB。
- 两例离线开局另断言：开局过程中没有失败的 `/_next/static/`、`/game/` 请求（`page.on('requestfailed')`）。只看画布与卡片查不出缺图：Phaser 缺图时照样开局。Next 预取别页 RSC 数据（`.txt`）的失败不在此列。
- `apps/web/test/about-page.test.tsx` 里核对 SW 源码的一行，随写法改为 `list('/offline-pages.json')`。

### `71520911` Test：离线 e2e 改为一次核对缓存内容，保留三个真实离线流程（PROGRESS 3941）

- 删掉 `the service worker keeps the site pages available offline`。它离线逐个打开 86 页，只核对 HTML 的状态码。本机 22 秒；体检统计 CI 上 40–78 秒。
- 新用例 `the offline cache holds every page and every file they load`：装好 SW 后，一次 `page.evaluate` 打开 `uk-immigration-pwa-*` 缓存，核对下面每一项都在缓存里，缺的逐个列出：
  - `sitePagePaths` 的每一页；
  - 这些页 HTML 里出现的每个 `/_next/static/` 文件：`src`、`href`，以及内联的 RSC 数据；`data-href` 里的多个路径逐个算；
  - 从脚本里的分块清单（`"static/chunks/…"`）一路找到的分块。本次构建找到 46 个，就是游戏的懒加载分块，包括 12 国游戏客户端、英国角色故事、各国小镇画布与 Phaser。另断言至少 12 个，免得构建格式一变、扫描什么都找不到却照样通过；
  - `public/game` 下除 `.ogg` 以外的每个文件。测试直接读源目录，不读构建脚本的输出。
  - 本机约 2.4 秒。
- 保留的真实离线流程：
  - 新用例 `a saved result and the Ireland questionnaire work offline`：存一份英国草稿后离线，打开 `/uk/result`，两栏评估可见；再打开爱尔兰问卷，填第一步并继续（原用例的最后一段）。
  - 上一个提交的两国离线开局。
  - `legacy-urls.spec.ts` 里旧链接的首次离线访问没动。
- 装好 SW 的步骤提成 `installServiceWorker(page)`，4 个用例共用。

### `e4fafc2e` Docs：任务 238 报告（PROGRESS 3942）

- 本文件。

### Fix（第 1 轮审核）：镜像上指向首页的链接带结尾斜杠，离线也能打开（PROGRESS 3943）

- 问题（原第 4 节第 1 条）：
  - GitHub Pages 镜像的 base path 是 `/immigration-simulator`，SW 的作用域是 `/immigration-simulator/`。
  - 页头"所有国家"是 `<Link href="/">`。没有国家的页面（首页、我的进度、404 页）页头、页脚的"政策依据""方法说明"是 `<Link href="/#country-notes">`。
  - Next 给它们加上 base path，再按 `trailingSlash: false` 去掉路径末尾的斜杠，渲染成 `/immigration-simulator` 与 `/immigration-simulator#country-notes`。它们都在作用域之外，离线点击得到 Chrome 的断网页。线上镜像的 `/progress` 与 404 页 HTML 里正是这样：各有 1 个 `/immigration-simulator` 与 4 个 `/immigration-simulator#country-notes`；首页也有这 4 个。
- 用 grep 找全指向站点根的内部链接（`href="/"`、`'/'`、`'/#…'`、`asset('/')`、`router.push`、对 `location` 的赋值）：
  - 只有 `components/site-shell.tsx` 的 5 处："所有国家"，页头、页脚各一对"政策依据""方法说明"。
  - 页头站名已经是 `<a href={asset('/')}>`，镜像上是 `/immigration-simulator/`，本来就对。
  - 错误页的"回首页"是 `asset(countryPath('uk'))`，游戏结尾链到结果页，游戏页头链到本国首页，旧链接跳转页链到 `/uk/...`，都不是站点根。
  - 404 页和错误页的页头、页脚来自同一个 `SiteShell`，随这次修改一起改好。
- 修法：
  - `site-shell.tsx` 加一个小组件 `PageLink`。链接指向站点根（`/` 或 `/#…`）时渲染普通的 `<a href={asset(href)}>`，其余仍用 Next 的 `Link`。上面 5 处改用它。
  - `asset()` 在有 base path 时给出 `/immigration-simulator/`、`/immigration-simulator/#country-notes`；没有时仍是 `/`、`/#country-notes`，Cloudflare 主站的链接不变。
  - 没有改 `next.config`。
- 代价：这几个链接点击后整页加载，不再走 Next 的客户端路由。页头站名链接本来就是这样。在首页上点 `#country-notes` 是同一页里的锚点，浏览器直接滚动过去。
- 新单元测试 `apps/web/test/base-path-links.test.tsx`：
  - 照 GitHub Pages 的构建设两个环境变量：`__NEXT_ROUTER_BASEPATH`（Next 的 `Link` 加 base path 时读，`next/link` 载入时取值，所以用 `vi.hoisted` 在载入前设）与 `NEXT_PUBLIC_BASE_PATH`（`asset()` 读）；用 `vi.stubEnv` 设，测试结束后还原。
  - 渲染"我的进度"页的 `SiteShell`，断言指向首页的 6 个链接依次是 2 个 `/immigration-simulator/`（站名、所有国家）与 4 个 `/immigration-simulator/#country-notes`（页头、页脚的政策依据与方法说明）。
  - 没有 base path 时链接不变，由现有的 `page.test.tsx` 守着：首页 `<a href="/#country-notes">` 仍是 4 个。

## 2. 怎么验证的

- 本机没有 Playwright 自带的浏览器，用已装的 Chrome：`<scratchpad>` 里的包装配置沿用仓库的 `playwright.config.ts`，只给各项目加 `channel: 'chrome'`，端口 4338。构建、门禁与 e2e 都经 `gate-locked.sh` 排队。
- 复现：修复前两例离线开局都失败，见第 1 节。
- 第一个提交的状态：离线相关 4 例通过。原 86 页离线用例 22.3 秒，英国、马来西亚离线开局 3.9、3.8 秒，旧链接首次离线访问 2.6 秒。
- 第二个提交后，离线相关 5 例连跑两遍，都通过：

  | 用例 | 第一遍 | 第二遍 |
  | --- | --- | --- |
  | 缓存核对 | 2.4 秒 | 2.4 秒 |
  | 结果页与爱尔兰问卷 | 2.7 秒 | 2.6 秒 |
  | 英国离线开局 | 4.3 秒 | 4.3 秒 |
  | 马来西亚离线开局 | 3.8 秒 | 3.9 秒 |
  | 旧链接首次离线访问 | 2.4 秒 | 2.5 秒 |

- 反证：
  - 改构建产物里的 `offline-assets.json`，只跑相关用例；跑完重新生成清单，用 `cmp` 确认与原文件相同。
    - 删掉 `/game/assets/crops/potato.png`：缓存核对只报这一个文件。英国离线开局的画布与卡片照常出现，只因"没有失败的请求"断言失败（3 次 potato.png 请求）。
    - 删掉懒加载分块 `/_next/static/chunks/1tpwc45lm4sit.js`：缓存核对只报这一块。英国离线开局停在错误页，与修复前相同。
  - 把测试里分块清单的正则临时改成找不到任何东西：缺失列表为空，缓存核对只因"至少 12 个"失败（找到 0 个）。之后 `git checkout` 还原。
- 全量门禁（在 `71520911` 上，经锁）：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && VITEST_MAX_WORKERS=4 pnpm test && pnpm --filter web build`，退出码 0。
  - lint、typecheck 通过。
  - 测试：error-report 3、policy-data 86、engine 8,170（跳过 1）、game 1,645、web 5,328、scripts 34。快照基线随各包测试检查，没有差异；本任务不改评估输出，没有跑 `pnpm baselines:update`。
  - web build 96 页，`build` 末尾的 `list-offline-assets.mjs` 正常写出清单。
- 全部 e2e（同一构建，Chrome，desktop 与 mobile 两个项目）：246 例通过，4.5 分钟，没有重试。其中离线 4 例 2.2、2.5、4.3、3.9 秒；`game.spec.ts` 的"故事下载失败时重试会重载页面"照常通过。
- GitHub Pages 镜像的 base path（经锁）：`BASE_PATH=/immigration-simulator` 构建，用 `<scratchpad>` 里的小服务器把产物挂在 `/immigration-simulator/` 下，Chrome 打开后：
  - 缓存 397 项，全部在 `/immigration-simulator/` 下；
  - 离线打开 `/immigration-simulator/uk/game` 开局，出现早上的卡片，没有失败的脚本与游戏文件请求，没有页面报错。
  - 之后重新做了普通构建。
- 开发中另跑：`about-page.test.tsx` 9 例通过；`apps/e2e` 的 typecheck、改动文件的 ESLint 与 Prettier 通过。
- 线上两个站点都能取到清单里的非图片文件：`/game/assets/ATTRIBUTION.md`、两个 `LICENSE.txt`、`/game/home.json` 在 GitHub Pages 镜像与 pages.dev 都是 200；镜像上当前构建的 3 个构建清单文件也是 200。所以新清单不会让线上安装因 404 失败。
- "An unknown error occurred when fetching the script"：
  - 本机 Chrome 跑 e2e（含离线）时没有这条。我从失败用例的 trace 里统计了控制台消息，只有 `Failed to load resource` 与 `ChunkLoadError`。
  - 用本机 Chrome（Playwright 启动）只读打开 GitHub Pages 镜像：SW 注册、激活并接管页面，缓存 `uk-immigration-pwa-c169807` 有 200 项，与修复前的设计相符。在线打开首页、`/uk`、`/uk/simulate`、`/uk/game`、`/malaysia/game`，控制台没有报错。
  - 这条是 Chrome 取不到 worker 脚本 `sw.js` 时给的提示，例如断网或请求被拦。注册代码已经 `catch`，已装好的 worker 照常工作。与统筹的判断一致：多半是内置浏览器对外部站点的限制。没有改代码。
- 第 1 轮审核（`PageLink`）的验证：
  - 反证：把 `site-shell.tsx` 临时换回修改前的版本，新单元测试失败，得到的正是线上镜像那 5 个不带斜杠的地址；换回后通过。
  - 渲染 `SiteShell` 的 19 个单元测试文件（含新文件）1,885 例通过。
  - 经锁：`pnpm lint`、`pnpm typecheck` 通过。
  - 经锁，按镜像 base path（`BASE_PATH=/immigration-simulator`）构建，用 `<scratchpad>` 里的小服务器挂在子路径下。Chrome 装好 SW 后离线：
    - 从 `/uk/policy` 点页头"所有国家"（`/immigration-simulator/`）：打开首页，h1 是"选择国家，了解可能适用的移民路径"；
    - 从 `/progress` 点页头"政策依据"、页脚"方法说明"（`/immigration-simulator/#country-notes`）：都打开首页；
    - 从 `/uk/game` 点"← 返回模拟器"（`/immigration-simulator/uk`）：打开英国首页；
    - 没有页面报错。修改前，在线上镜像离线点"所有国家"得到的是 Chrome 的断网页（见第 4 节第 1 条）。
  - 经锁，普通构建后跑全部 e2e：246 例通过，4.0 分钟，没有重试；离线相关 5 例另跑一遍，也都通过。

## 3. 没做或没验证的

- 真正离线开局的只有英国和马来西亚（base path 构建另验了英国）。其余 10 国靠缓存核对保证：它们的懒加载分块和游戏文件都在缓存里。没有逐国离线开局。
- 音乐与音效不预缓存。离线时打开声音，没有声音。
- 没在 Safari、Firefox 上验证。没在 CI 的 Linux Chromium 上跑，由 PR 的 CI 跑。
- Playwright 的 `setOffline` 拦不住浏览器进程对 `sw.js` 的更新检查：我在镜像上离线时调用 `registration.update()`，仍然成功。所以 e2e 看不到真断网时 Chrome 更新检查失败的提示。
- 开发模式下 SW 安装会失败（没有 `offline-assets.json`），见第 1 节。
- 首次安装多下载约 1.4 MiB（gzip 估算），没有在真实慢网下量安装用时。
- 线上部署后的离线开局由统筹在浏览器里再验。
- 本地 e2e 不带 base path，测不到镜像上的链接；由新单元测试与上面的子路径实测守着。

## 4. 发现与建议（范围外，不实现）

1. （已在本任务处理，见第 1 节第 1 轮审核的提交。）GitHub Pages 镜像离线时，点页头的首页链接进不去。链接是 `/immigration-simulator`（没有结尾斜杠），不在 SW 作用域 `/immigration-simulator/` 里，离线直接出 Chrome 的断网页。我用 Chrome 在线上镜像离线点过，确认如此；直接打开不带斜杠的地址也一样。Cloudflare 主站的首页是 `/`，没有这个问题。可以把首页链接改成带斜杠的地址。
2. （已处理：2026-12-15 在旧网址仓库 `uk-immigration-simulator` 的 PR #1 修复，旧站的 `sw.js` 激活时只删旧站按日期命名的缓存，镜像按提交号命名的缓存不动。以下是当时的记录。）镜像与旧名字的跳转站同在 GitHub Pages 的同一个来源下。旧路径 `/uk-immigration-simulator/` 的自注销 `sw.js` 激活时删除这个来源的全部缓存（`caches.keys()` 全删），会连带删掉新镜像的离线缓存。只影响以前在旧路径装过 SW、又打开旧链接的浏览器；之后新镜像要等下一次发布换 SW，才会重新预缓存。它在另一个仓库，没改。两边缓存名前缀相同（`uk-immigration-pwa-`），要改得两边一起：旧站只删自己的缓存名，或新站换前缀。
3. （统筹决定不做。）离线时，Next 预取别页 RSC 数据（`__next.*.txt`）会失败，控制台出现 `Failed to load resource`。点链接时 Next 退回整页加载，页面仍从缓存打开，不影响使用。
4. （统筹决定不做。）预缓存里 86 页 HTML 占 16 MiB（每页约 190 KB，含内联 CSS 与 RSC 数据），比游戏分块大得多。若要减首次下载量，先看这一块。
