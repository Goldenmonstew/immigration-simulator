# 任务 246 报告：vite 升到 8.3.7，修复 Dependabot 严重级提醒

分支 `fable/246-vite-security`（基于 main `19cc5c16`）。PROGRESS 4030–4039，本报告为 4039。没有规则语义改动；`package.json` 不变，只改了锁文件。

## 1. 做了什么（按 commit 列）

### `b45220e9` Chore：vite 升到 8.3.7，修复 Dependabot 严重级提醒（4030）

- 提醒：Dependabot #4，critical，"Network-exposed development server permits remote code execution"，受影响 vite `>= 8.3.0, < 8.3.7`，修复版 8.3.7。
- vite 不是直接依赖：
  - 根 `package.json` 的 `vitest 5.1.0` 把它列为 peer 依赖，范围 `^6.4.0 || ^7.0.0 || ^8.0.0`；`@vitest/mocker 5.1.0` 也列为 peer，范围 `^6.0.0 || ^7.0.0 || ^8.0.0`。
  - 锁文件设置 `autoInstallPeers: true`，pnpm 自动装上了 8.3.5。
- 这个范围允许 8.3.7，所以按 brief 只刷新锁文件：不加 `pnpm.overrides`，不升级 vitest 或其他包。
- 锁文件差异 73 行增、73 行删，逐个列出：

  | 包 | 改前 | 改后 | 为什么变 |
  | --- | --- | --- | --- |
  | `vite` | 8.3.5 | 8.3.7 | 修复版 |
  | `rolldown` | 1.2.16 | 1.2.18 | vite 8.3.7 把依赖范围从 `~1.2.14` 改为 `~1.2.18`，1.2.16 不再满足 |
  | `@rolldown/binding-*` 15 个平台包 | 1.2.16 | 1.2.18 | rolldown 按精确版本引用的可选依赖，随 rolldown 一起变；engines、cpu、os、libc 各行不变 |
  | `vitest`、`@vitest/mocker` | 5.1.0 | 5.1.0 | 版本不变，只是锁文件里的 peer 后缀由 `vite@8.3.5` 改为 `vite@8.3.7` |

  - 15 个平台包：android-arm-eabi、android-arm64、darwin-arm64、darwin-x64、freebsd-x64、linux-arm-gnueabihf、linux-arm64-gnu、linux-arm64-musl、linux-ppc64-gnu、linux-s390x-gnu、linux-x64-gnu、linux-x64-musl、openharmony-arm64、win32-arm64-msvc、win32-x64-msvc。
  - 17 个包的 integrity 随版本更换。vite 8.3.7 与 rolldown 1.2.18 的值，与 npm 官方源的 `dist.integrity` 逐字相同。
  - 没有新增或删除任何包；锁文件里不再有 `8.3.5`、`1.2.16`。
- 没变的依赖：
  - vite 8.3.7 的其余依赖都用锁里现有版本：`postcss ^8.5.32`（原 `^8.5.30`，锁定的 8.5.32 仍满足）、`picomatch ^4.0.7`、`tinyglobby ^0.2.17`、`lightningcss ^1.33.0`、可选的 `fsevents ~2.3.3`。
  - vite 8.3.7 的 peer 依赖与 engines 与 8.3.5 完全相同。
  - rolldown 1.2.18 的依赖与 1.2.16 相同：`@oxc-project/types =0.156.0`、`@rolldown/pluginutils ^1.0.0`，加同样 15 个平台包。锁定的 0.156.0、1.0.1 不变。
- 为什么 rolldown 取 1.2.18，而不是 1.2.19：
  - pnpm 默认取范围内的最高版，`~1.2.18` 会得到 1.2.19（1.2.17 没有发布）。
  - 1.2.19 多一个可选依赖 `@rolldown/binding-wasm32-wasi`，锁文件会新增包。1.2.18 是满足 vite 8.3.7 的最低版，差异最小。
- 做法：
  1. 根 `package.json` 临时加 `pnpm.overrides`（`vite: 8.3.7`、`rolldown: 1.2.18`），跑 `pnpm install --lockfile-only`。
  2. `package.json` 恢复原样，再跑一次 `pnpm install --lockfile-only`。pnpm 去掉锁文件里的 `overrides` 段；8.3.7 与 1.2.18 仍满足原来的范围，保留不变。
  3. 跑 `pnpm install --frozen-lockfile`（与 CI 相同）：锁文件已是最新，跳过解析；pnpm 报告 +5 −5，下载 3 个、复用 2 个。
  - 没有用 `pnpm update vite`：它会取 vitest 范围内最高的 8.4.5。
- 从 npm 官方源取的：
  - 安装包只有 3 个：vite 8.3.7、rolldown 1.2.18、本机平台的 `@rolldown/binding-darwin-arm64` 1.2.18。
  - 元数据：用 `pnpm view` 查了 vite 与 rolldown 的版本和依赖，pnpm 解析时还读取了 15 个平台包的元数据。
  - 没有安装或升级其他包。

### Docs：任务 246 报告（4039）

- 本文件。

## 2. 怎么验证的

- **`pnpm why -r vite`**：
  - 改前只有 `vite@8.3.5`。
  - 改后只有 `vite@8.3.7`（"Found 1 version of vite"），经 `vitest 5.1.0` 与 `@vitest/mocker 5.1.0` 引入。
  - `pnpm why -r rolldown` 只有 1.2.18。
- **运行时**：从 vitest 实际所在的目录解析，得到 vitest 5.1.0 → vite 8.3.7 → rolldown 1.2.18。
- **全量门禁**（用锁）退出码 0：
  - lint、typecheck 通过。
  - 测试：error-report 3、policy-data 89、engine 8,269（跳过 1）、game 1,647、web 5,364、scripts 34。
  - web build 96 页。
- **`pnpm baselines:update`**（用锁）：重算 402 例（web 364、engine 34、game 4），零差异。
- **e2e**（用锁）：
  - 按 CI 的 e2e 步骤先跑 `pnpm build`（policy-data、engine、game、web，96 页），再跑 `site.spec.ts`：33 例全部通过，用时 22.0 秒。
  - 本机没有 Playwright 自带的浏览器，用已装的 Google Chrome 159。`<scratchpad>` 里的配置沿用仓库的 `playwright.config.ts`，只给各项目加 `channel: 'chrome'`，`webServer.cwd` 指回 `apps/e2e`，端口 4346。
- **提交**：`pre-commit`、`commit-msg` 两个 hook 都通过。

## 3. 没做或没验证的

- e2e 只跑了 `site.spec.ts`（desktop 项目）：
  - 没有跑其余用例和 mobile 项目。
  - 没有在 CI 的 Linux 与 Playwright 自带的 Chromium 上跑。
  - 网站由 Next.js 构建，不经过 vite，这次 e2e 只作回归检查。
- 提醒是否关闭由统筹在合并后核对，我没有查。
- 本机 worktree 的 `node_modules/.pnpm` 里还留着 8.3.5 等旧目录，没有任何链接指向它们，pnpm 以后会自动清理，不影响仓库。

## 4. 发现与建议（范围外，不实现）

1. 同一 8.3.x 线已有 8.3.8，最新版是 8.4.5。本任务的授权只到 8.3.7，没有再升；是否跟进由统筹决定。
2. 仓库里没有直接用 vite 的地方：
   - 没有 vite 或 vitest 的配置文件，没有 `vite` 脚本，也没有从 `vite` 导入的代码。
   - vite 只随 vitest 跑单元测试。
