# 任务 207：处理 Dependabot 告警 #3（minimatch 11.0.9 → 11.0.10）

实现者：Claude Opus 5.5（Claude Code 子 agent）。告警：GitHub Dependabot #3，low，`minimatch`（`pnpm-lock.yaml`），"Proto Key Bypasses Cache-Key Weighting in minimatch's Shared Matcher Cache"（GHSA-3924-r96c-gp9w），受影响 `>=11.0.6 <=11.0.9`，修复版本 11.0.10。

## 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
| --- | --- | --- |
| 3008 | `Chore: 锁文件的 minimatch 升到 11.0.10，修复 Dependabot #3` | 只改 `pnpm-lock.yaml` 里 `minimatch` 的版本与完整性校验值，`package.json` 不变，没有用 `pnpm.overrides`；附本报告。 |

做法与取舍：

- 范围：`@eslint/config-array@0.23.7` 与 `eslint@10.15.0` 要求 `minimatch ^11.0.5`，`@typescript-eslint/typescript-estree@8.73.0` 要求 `^11.0.1`，都已允许 11.0.10，不需要升级上游 eslint／typescript-eslint。11.0.10 是 npm 上最新的 11.x（registry 的版本列表到 11.0.10 为止），依赖与 11.0.9 相同（`brace-expansion ^5.0.12`、`@isaacs/nonrecursive-glob-match ^1.1.0`），引擎要求同为 `20 || >=22`。
- 先按 brief 试了 `pnpm update -r minimatch`（以及 `--lockfile-only --depth Infinity`）：`minimatch` 确实升到 11.0.10，但同一次重新解析还把 vite 的依赖一起改了——`rolldown` 1.2.16 → 1.2.19（连同 15 个平台 binding，并新增 `@rolldown/binding-wasm32-wasi`、`@napi-rs/wasm-runtime`、`@emnapi/*`、`@tybys/wasm-util`）、`@rolldown/pluginutils` 1.0.1 → 1.1.1、`postcss` 8.5.32 → 8.5.34（并新增它改用的 `source-map-js@1.3.0`），锁文件 145 增 79 删。这些与告警无关，按 brief "不要升级与本告警无关的包"放弃，还原锁文件（同一锁文件上 `pnpm install --lockfile-only` 本身不产生任何改动，所以多出的变化来自 `update` 的重新解析，而不是锁文件原本过期）。
- 改为直接在锁文件里把 `minimatch@11.0.9` 换成 `minimatch@11.0.10`：`packages` 与 `snapshots` 两处键名、三个依赖方的引用，以及 `resolution.integrity` 换成 registry 给出的 11.0.10 值（同时核对 registry 给出的 11.0.9 值与原锁文件一致）。随后 `pnpm install --lockfile-only` 不再改动锁文件（与编辑后的副本逐字节相同），`pnpm install --frozen-lockfile` 按新锁文件安装成功，pnpm 安装时按锁文件里的 integrity 校验包内容。

锁文件实际变化（`git diff --stat`）：

```
 pnpm-lock.yaml | 12 ++++++------
 1 file changed, 6 insertions(+), 6 deletions(-)
```

变化的包：只有 `minimatch` 11.0.9 → 11.0.10（`packages` 条目的键与 integrity、`snapshots` 条目的键、`@eslint/config-array@0.23.7`、`@typescript-eslint/typescript-estree@8.73.0`、`eslint@10.15.0` 三处依赖引用）。其他包的版本与条目没有变化。

不进线上产物：`minimatch` 只经根 `package.json` 的开发依赖 eslint 与 typescript-eslint 引入，站点是 `next build` 的静态导出，运行时不加载它（与任务 154 报告的说明相同）。

## 2. 怎么验证的

- 锁文件：`pnpm install --lockfile-only` 后锁文件与编辑后的副本逐字节相同（`cmp` 无差异）；`pnpm install --frozen-lockfile` 退出码 0。
- 依赖树：`pnpm -r why minimatch` 只有 `minimatch@11.0.10` 一个版本（"Found 1 version of minimatch"），经 `@eslint/config-array@0.23.7`、`@typescript-eslint/typescript-estree@8.73.0`、`eslint@10.15.0` 引入；三处 `node_modules/.pnpm/.../node_modules/minimatch` 都链接到 `minimatch@11.0.10`，安装的 `package.json` 版本为 11.0.10。vite 的 `rolldown`、`postcss` 仍链接到锁文件里的 1.2.16、8.5.32。
- 告警：`pnpm audit` 在新锁文件上为 "No known vulnerabilities found"；把原锁文件与各 `package.json` 复制到 `<scratchpad>` 下单独跑 `pnpm audit`，报 1 条 low：minimatch "Proto Key Bypasses Cache-Key Weighting…"，受影响 `>=11.0.6 <=11.0.9`，修复 `>=11.0.10`，路径 `.>eslint>minimatch`，GHSA-3924-r96c-gp9w。
- 门禁：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码 0。测试数：error-report 3、policy-data 69、engine 7720（1 项跳过）、game 1632、web 89 个文件 4792 项，`scripts/` 的 node 测试 34 项，全部通过。
- 构建：`pnpm --filter web build` 退出码 0；`git status` 只有本次的三个文件改动，构建没有产生要提交的文件。

## 3. 没做或没验证的

- 没有 push、没有开 PR；GitHub 上 Dependabot #3 是否自动关闭，要等合并进 main 后由统筹核对。
- 没跑 e2e（本次只改开发依赖 `minimatch`，网页构建产物不加载它；按 brief 只跑了单测门禁与网页构建）。
- brief 分配的 PROGRESS 行号 3000–3004 在 origin/main 上已被任务 206 占用（206 的行号为 2988–3007），本次顺延用 3008，小节标题按 brief 为 `## 2026-12-06 任务 207`。

## 4. 发现与建议（范围外，未实现）

- `pnpm update <包名>` 在本仓库会连带重新解析 vite 的 `rolldown`、`postcss` 等无关依赖，今后处理传递依赖告警时，若只想升一个包，直接改锁文件再用 `pnpm install --lockfile-only`（应无改动）与 `pnpm install --frozen-lockfile` 核对，比 `pnpm update` 更窄。
- PROGRESS.md 里任务 205 与 206 的行号 2988–2994 重复（两节各用了一遍）；更早的 780–782、1620–1625、1800–1803 也有重复。是否重新编号由统筹决定，本任务不动。
