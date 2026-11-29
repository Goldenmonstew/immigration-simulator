# Cloudflare Pages 部署

本项目把 Next.js 静态导出目录 `apps/web/out` 直接上传到 Cloudflare Pages（主站 `https://immigration-simulator.pages.dev`），并由 GitHub Actions 同步发布一份副本到 GitHub Pages（`https://goldenmonstew.github.io/immigration-simulator/`）。Cloudflare Pages 支持本机直传，也由 GitHub Actions 上传到同一个 Direct Upload 项目。

## 1. 准备账号与本机环境

- 安装 `.nvmrc` 指定的 Node.js 26，以及根 `package.json` 指定的 pnpm 10.34.4。
- 登录 Cloudflare，选择承载 Pages 项目和已有域名的账号。
- 在 Cloudflare 的 API Tokens 页面选择 **Create Token → Custom Token → Get started**。权限选 **Account → Cloudflare Pages → Edit**，Account Resources 限定为该账号，然后创建并保存 token。
- 打开该账号下已有域名的 **Overview**，在右侧 **API** 区域复制 **Account ID**。

官方步骤：[Use Direct Upload with continuous integration](https://developers.cloudflare.com/pages/how-to/use-direct-upload-with-continuous-integration/#get-credentials-from-cloudflare)。

## 2. 创建 Direct Upload 项目并首次部署

当前正式项目名为 `immigration-simulator`（2026-11-23 改名后启用，线上地址 `https://immigration-simulator.pages.dev`；改名前的旧项目见文末“2026-11-23 改名为 immigration-simulator”一节）。下面用 Wrangler 创建空的 **Direct Upload** 项目，并将 production branch 设为 `main`。项目名若不可用，替换为自己的名称；项目已创建时跳过 `pages project create` 那一行。

在已合并交付内容的本地仓库 `main` 分支执行以下命令。Wrangler 会自动读取当前 Git 分支；从任务分支上传会生成该分支的预览部署，因此首次检查 `https://<项目名>.pages.dev` 时应使用 `main`。

下面命令使用 Bash；macOS 默认使用 zsh 时可先执行 `bash`。将第一行路径换成本地仓库路径，按提示输入 Account ID 与 token；token 输入不回显，也不写入命令历史或仓库文件。

```bash
cd /path/to/immigration-simulator
git branch --show-current # Must print main
pnpm install --frozen-lockfile

export CF_PAGES_PROJECT=immigration-simulator
read -rp 'Cloudflare Account ID: ' CLOUDFLARE_ACCOUNT_ID
export CLOUDFLARE_ACCOUNT_ID
read -rsp 'Cloudflare API token: ' CLOUDFLARE_API_TOKEN
printf '\n'
export CLOUDFLARE_API_TOKEN

pnpm dlx wrangler@4.157.0 pages project create "$CF_PAGES_PROJECT" --production-branch main --force
pnpm deploy:pages

unset CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID
```

`pages project create` 必须带 `--force`：wrangler 4.157 默认把新项目委托给"新版 Pages（Workers 静态资源）"，在 monorepo 根目录会报 "application detection logic has been run in the root of a workspace" 并且什么都不创建；`--force` 直接创建经典的 Direct Upload Pages 项目，之后的 `pages deploy` 不再需要它（2026-11-04 实测）。

`deploy:pages` 会先以当前提交（`git rev-parse HEAD`）为 `BUILD_SHA` 运行 `pnpm build`，让离线缓存名与页脚版本号对应这次提交；工作区有未提交的改动时也照样用 `HEAD`，所以应从干净的提交上传。再用固定版本 `wrangler@4.157.0` 上传 `apps/web/out`。此版本由 2026-11-04 的 `npm view wrangler version` 查询确定，不添加项目依赖。Wrangler 自行读取 `CLOUDFLARE_ACCOUNT_ID` 与 `CLOUDFLARE_API_TOKEN`；项目名未设置或为空时，构建后会明确报错 `CF_PAGES_PROJECT: set CF_PAGES_PROJECT` 并退出。

部署成功后，打开 `https://<项目名>.pages.dev`（例如 `https://immigration-simulator.pages.dev`），以控制台给出的实际地址为准。Fable 再用浏览器检查首页与各国页面（如 `/uk/simulate`、`/uk/result`），并直接打开、刷新这些 clean URL。

官方说明：[Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/#wrangler-cli)、[Wrangler Pages 命令](https://developers.cloudflare.com/workers/wrangler/commands/pages/#pages-project-create)。此类项目之后仍通过 Wrangler 上传；GitHub Actions 采用下节工作流，无需切换 Cloudflare 内置 Git integration。

## 3. GitHub 远端就绪后自动部署

在仓库 **Settings → Secrets and variables → Actions** 配置：

| 位置 | 名称 | 内容 |
|---|---|---|
| Secrets → New repository secret | `CLOUDFLARE_API_TOKEN` | 上面创建的 Pages 编辑 token |
| Secrets → New repository secret | `CLOUDFLARE_ACCOUNT_ID` | 同一个 Cloudflare 账号的 Account ID |
| Variables → New repository variable | `CF_PAGES_PROJECT` | 已创建的 Pages 项目名，当前为 `immigration-simulator` |

配置好之后，每当 `main` 分支的 CI（`.github/workflows/ci.yml`）通过，`.github/workflows/deploy.yml` 会自动安装锁文件依赖并构建产物，先部署到预发环境（`https://staging.<项目名>.pages.dev`）运行 `@smoke` 冒烟测试，通过后再部署到正式环境并创建 GitHub Release。在 GitHub **Actions → Deploy to Cloudflare Pages** 查看运行结果，再打开 `https://<项目名>.pages.dev` 确认更新。

- 只发布仍是 `main` 最新提交的那次运行：`.github/scripts/latest-main.sh` 在构建前、预发上传前、正式上传前各查一次（GitHub Pages 副本在构建前与 deploy job 开始时各查一次）。核对脚本取自发布工作流自身的版本（默认分支），先稀疏检出到 `release-gate/` 再复制到 `$RUNNER_TEMP`，三次核对用的是同一份；待发布的提交在第一次核对通过后才检出，所以重跑本机制出现之前的旧 CI 也能正常跳过。不是最新就跳过其后的步骤，日志里留一条 `Not publishing <提交>: main is now at <最新提交>.` 的提示，运行仍为成功。本机可用 `node --test scripts/release-gate.test.mjs` 检查脚本（`LATEST_MAIN` 环境变量代替 API 返回的最新提交）以及两个工作流里每个发布步骤是否都带核对条件。这样重跑一次旧的 CI，或发布途中又合入了新提交，都不会把旧代码发到线上；新提交自己的运行随后发布它。
- 两个工作流的 `concurrency` 设 `queue: max`：运行按开始等待的先后串行执行，排队中的运行不会被后来的运行取消。
- 检出、构建、部署所在的 job 只有 `contents: read`；Cloudflare 的两个密钥只给两次 `wrangler pages deploy`，只读的 `GH_TOKEN` 只给版本检查，构建、安装 Playwright 和冒烟测试读不到它们，检出时也不把令牌留在 git 配置里。
- 创建 GitHub Release 是单独的 `release` job：只在正式上传成功后运行，是唯一有 `contents: write` 的 job。失败不阻断：网站此时已经发布，"Record release" 步骤显示为失败并留下注释，整次运行仍为成功。没有上一条 Release 时，说明列出最近 20 个提交。

错误上报 Worker 的来源白名单在 `apps/error-report/src/index.ts`，站点域名变化时要同步修改并重新部署（2026-11-23 改名后漏改过一次）。

## 4. clean URL、尾斜杠与缓存

Cloudflare Pages 的 [Serving Pages：Route matching](https://developers.cloudflare.com/pages/configuration/serving-pages/#route-matching) 说明，匹配的 HTML 文件会直接服务于对应路径，显式 `.html` URL 会重定向到省略扩展名的 URL。因此本项目的 `out/uk/simulate.html` 对应 `/uk/simulate`，访问 `/uk/simulate.html` 会重定向到 `/uk/simulate`。

尾斜杠随文件布局区分：`uk/simulate.html` 的规范 URL 是 `/uk/simulate`；目录形式 `uk/simulate/index.html` 的规范 URL 则是 `/uk/simulate/`（文档中的例子为 `/about/index.html` → `/about/`）。按这一规则推得，本项目使用不带尾斜杠的路径，`/uk/simulate/` 会归一到 `/uk/simulate`；首次真实部署时需用浏览器实际响应确认上述重定向。

离线缓存名不用手工改：`apps/web/public/sw.js` 里的 `CACHE_NAME` 以占位符 `__CACHE_VERSION__` 结尾，`apps/web` 的 `build` 在 `next build` 之后运行 `scripts/stamp-sw.mjs`（普通 ESM 脚本，Node 22 起都能运行），把 `out/sw.js` 里的占位符换成 `BUILD_SHA` 的前 7 位，再读回核对：缓存名不是这个值、或占位符还在，构建失败。没有 `BUILD_SHA` 的普通本地构建为 `dev`；`pnpm deploy:pages` 与两个发布工作流都带上提交的 SHA，`dev` 不会发到线上。每次发布缓存名都会变，新的 service worker 激活时删除其他以 `uk-immigration-pwa-` 开头的旧缓存。

`_next/static` 无需新增 `apps/web/public/_headers`：采用 Pages 默认 CDN 缓存与浏览器 ETag 重验证即可，本次没有额外的长期浏览器缓存需求。依据：[Serving Pages：Caching and performance](https://developers.cloudflare.com/pages/configuration/serving-pages/#caching-and-performance)（官方建议通常保留默认缓存，避免自定义域名上的缓存规则导致旧资源残留）。

## 5. 绑定已有 Cloudflare 域名

**绑定正式域名前，请先由用户安排 IAA 注册顾问复核结果页措辞。** 这是项目 [Phase 2 规划 §4 第 2 条](tasks/phase-2-plan.md#4-待用户决定) 的上线要求；`*.pages.dev` 预览可先用于验收。

复核完成后：

1. 在 Cloudflare **Workers & Pages** 打开 `immigration-simulator` 项目。
2. 进入 **Custom domains → Set up a domain**。
3. 输入要绑定的根域名或子域名，选择 **Continue**。根域名须位于同一 Cloudflare 账号，且 nameservers 已指向 Cloudflare。
4. 按页面提示确认 DNS 记录；域名已由 Cloudflare 托管时，确认后会自动添加所需 CNAME。先在 Pages 关联域名，再确认 DNS。
5. 等待 Custom domains 中域名状态与 HTTPS 证书就绪，打开 `https://<自定义域名>`，检查首页、`/uk/simulate`、`/uk/result` 和页面刷新。

官方步骤：[Custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/#add-a-custom-domain)。

## 6. 回滚

- **Cloudflare Pages 后台回退**：在 Cloudflare **Workers & Pages** 打开 `immigration-simulator` 项目的 **Deployments**，找到上一个正常的生产部署并执行回退（Rollback），把生产环境直接切回上一个部署。
- **在 main 上撤销有问题的改动**：用 `git revert` 开 PR 撤销出问题的提交，合并后照常走 CI、预发冒烟和两处发布。重跑旧提交的 CI 不再能回滚：两个发布工作流都只发布 `main` 的最新提交，旧提交会被跳过。
- **GitHub Pages 副本**：没有后台回退，只能用上面的撤销 PR。
- **核对两个地址**：回滚完成后，打开 `https://immigration-simulator.pages.dev` 与 `https://goldenmonstew.github.io/immigration-simulator/`，用页脚显示的版本号核对两个地址是否都已切回目标版本。

## 7. 不能删除的旧入口

改名前留下的旧 Cloudflare Pages 项目（及其绑定的旧自定义域名）与旧名字的 GitHub 跳转仓库（详见文末“改名”一节）必须长期保留，不要删除或释放域名。

原因：浏览器按来源（origin）保存 `localStorage` 等本地数据；旧入口一旦被删除或过期后由他人接管，接管方可以读到老用户留在旧地址的草稿与存档，也能向仍保留旧书签的用户投放内容。这三个旧入口应长期维持 301 跳转与自注销 service worker。

## 附：GitHub Pages 镜像

2026-11-23 起，`.github/workflows/github-pages.yml` 在 main 的 CI 通过后另建一份副本到 GitHub Pages：<https://goldenmonstew.github.io/immigration-simulator/>。用于 pages.dev 或自定义域名打不开的网络，地址里不含个人姓名。

- 仓库 Settings → Pages 的 Source 为 **GitHub Actions**（已用 `gh api -X POST repos/<owner>/<repo>/pages -f build_type=workflow` 开启）。
- 项目站点挂在 `/<仓库名>` 子路径下：构建时设 `BASE_PATH=/<仓库名>`，Next 的 `basePath` 处理页面链接与脚本，游戏素材等普通资源路径用 `apps/web/lib/asset.ts` 的 `asset()` 加前缀，`sw.js` 从注册范围取前缀，`manifest.webmanifest` 用相对路径。
- 不设 `BASE_PATH` 时与原来完全相同，Cloudflare 部署不受影响。

## 附：2026-11-23 改名为 immigration-simulator（第 20 阶段，任务 82）

- 网站改为多国集合入口后改名：Cloudflare Pages 新项目 `immigration-simulator`（<https://immigration-simulator.pages.dev>，仓库变量 `CF_PAGES_PROJECT` 已改为它），GitHub 仓库改名为 `Goldenmonstew/immigration-simulator`，GitHub Pages 副本随仓库名变为 <https://goldenmonstew.github.io/immigration-simulator/>（`github-pages.yml` 用仓库名作 base path，无需改动）。
- 旧地址保留并跳转：
  - Cloudflare 旧项目 `uk-immigration-simulator`（含旧自定义域名）只部署一个跳转站：`_redirects` 把 `/*` 301 到新域名同一路径；`/sw.js` 改写到一个自行注销的 service worker，清掉老用户浏览器里的离线缓存。
  - GitHub 新建仓库 `Goldenmonstew/uk-immigration-simulator`，只放跳转页（`index.html`、`404.html` 保留路径、查询串与 `#` 片段跳到新地址）和同样的自注销 `sw.js`。注意：旧名字的仓库已重新创建，GitHub 不再把旧仓库网址自动转到改名后的仓库，本地 remote 已改为新地址。
- 新旧网站是不同的源（origin），浏览器里保存在旧地址的英国问卷草稿、方案与游戏存档不会带到新地址。
