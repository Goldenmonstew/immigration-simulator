# 任务 121：README 与项目文档更新（审计第 10、14 项）

实现者：agy（Gemini 4 Neon）。对应审计报告 `118-full-audit.md` 第 10、14 项。

## 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
| --- | --- | --- |
| 1290 | `084ea024` `Docs: 重写 README 为多国移民路径模拟器项目说明` | 重写 `README.md`（中文为主，文末附英文简介）：更新项目定位为纯浏览器本地计算的多国移民路径模拟器与像素小镇人生模拟游戏；列出 Cloudflare Pages 与 GitHub Pages 两个线上地址；补齐与 `apps/web/i18n/zh-CN.ts`（`hub.disclaimer`）一致的免责说明；按 `apps/web/lib/site-countries.ts` 与 `packages/engine/src/` 如实列出 11 个已上线国家（其中英国、美国、日本 3 国已上线游戏）及引擎已合入但网页未上线的马来西亚；逐一说明 8 个主要目录职责、Node/pnpm 版本、常用及单包命令、审计参考耗时、PR/CI/发布与协作流程、政策溯源与未定事项规则、MIT/素材署名/官方来源各自条款的许可说明，以及 GitHub Issue 与私密漏洞报告入口。 |
| 1291 | `21c44cbf` `Docs: 更新 AGENTS.md 当前分工与公开仓库隐私约定` | 更新 `AGENTS.md`：将开头按日期罗列的两段分工沿革（2026-11-23 起、2026-11-24 起）替换为 2026-11-28 最新分工原文，保留适用范围与 `main` 分支保护两段；同步修正“角色与边界”中与之矛盾的表述（实现者补入 Claude Opus 子 agent、Fable 去掉“2026-11-24 起也负责实现”、审核者去掉“暂停中”并明确 Codex 审代码 / Gemini 审页面设计）；其余章节保持原样，仅在“Git”一节末尾新增公开仓库隐私约定（不写本机绝对路径、用户名或其他个人信息，临时目录写成 `<scratchpad>`）。 |
| 1292 | `0a341b5a` `Docs: 更新 docs/deploy.md，补充回滚、旧入口保留与错误上报白名单说明` | 更新 `docs/deploy.md`：开头及第 2、3、4、5 节改为以当前项目 `immigration-simulator` 及多国路径为准，旧项目仅在文末“改名”一节说明；将全文原带个人姓名的旧自定义域名全部改写为“旧自定义域名”且不保留原文；补充 `.github/workflows/deploy.yml` 的预发、冒烟、正式发布与 Release 链路说明；新增错误上报 Worker 来源白名单（`apps/error-report/src/index.ts`）随域名变化同步修改并重部署的提示；新增“6. 回滚”（Cloudflare 后台回退、GitHub Actions 重跑旧提交 CI、GitHub Pages 副本同理及页脚版本号核对）与“7. 不能删除的旧入口”两节。 |
| 1293 | 本次提交 `Docs: 添加任务 121 报告` | 写入 `docs/tasks/reports/121-docs.md` 并更新 `PROGRESS.md`（#1293）。 |

## 2. 怎么验证的

1. **格式检查（Prettier）**：
   - 执行 `npx prettier --check README.md AGENTS.md docs/deploy.md`，退出码 0，输出 `All matched files use Prettier code style!`。
   - 核对 `.prettierignore`：`AGENTS.md` 与 `docs/`（含 `docs/deploy.md`）均在忽略名单内，`README.md` 经 Prettier 3.9.10 校验通过。
2. **隐私与旧域名检查**：
   - 执行 `git grep -n -I -E "/Users/|<tmp>/" -- README.md AGENTS.md docs/deploy.md`：无输出（退出码 1）。
   - 执行本机用户名与 `\.uk` 匹配检查（`git grep -n -I -i "$(whoami)"` 与 `git grep -n -I "\.uk"` 针对上述三个文件及新增文档）：无输出（退出码 1），确认不再残留本机路径、用户名或旧自定义域名原文。
   - 检查本分支相对 `origin/main` 的全部新增内容与 commit message，确认不含本机路径、用户名或旧自定义域名。
3. **README 与仓库实际一致性逐条核对**：
   - **国家与游戏清单**：逐条对照 `apps/web/lib/site-countries.ts`（`siteCountries` 11 项及 `hasGame` 标志）、`apps/web/app/<country>/` 子目录、`packages/game/src/packs/`（`uk`、`us`、`jp`）、`packages/engine/src/` 及 `packages/policy-data/src/parameters/`（共 12 国，其中 `malaysia-full*.ts` 与 `malaysia-2026-11.ts` 已入引擎与参数，尚未列入 `siteCountries`），全部一致。
   - **目录结构**：逐一验证 `apps/web`、`apps/e2e`、`apps/error-report`、`packages/engine`、`packages/policy-data`、`packages/game`、`docs`、`policy-sources` 全部存在，并按各自目录与配置文件（`next.config.*`、`playwright.config.ts`、`wrangler.toml`、各 `package.json`）核对一句话职责描述。
   - **版本与命令**：逐条核对 `.nvmrc`（`26`）、根 `package.json`（`packageManager: pnpm@10.34.4`、`engines.node: >=22`、`scripts`: `build`/`deploy:pages`/`test`/`lint`/`typecheck`/`format`/`e2e`）以及 6 个子包 `package.json` 的 `name` 与 `scripts`（`web`、`e2e`、`error-report`、`@uk-immigration/engine`、`@uk-immigration/policy-data`、`@uk-immigration/game`），确认所有根命令和单包 `--filter` 命令均可与仓库实际脚本一一对应。
   - **站内相对链接与免责文案**：脚本校验 `README.md` 与 `docs/deploy.md` 中所有相对链接（`docs/deploy.md`、`AGENTS.md`、`docs/SOURCES.md`、`docs/pending-details.md`、`LICENSE`、`apps/web/public/game/assets/ATTRIBUTION.md`、`tasks/phase-2-plan.md`）均指向真实存在的文件；免责说明与 `apps/web/i18n/zh-CN.ts` 的 `hub.disclaimer` 及 `apps/web/i18n/en.ts` 的 `hub.disclaimer` 一致；发布与 CI 流程对照 `.github/workflows/{ci,deploy,github-pages,check-sources}.yml` 核实无误。

## 3. 没做或没验证的

- 按任务范围，未修改任何代码、测试、workflow、`LICENSE` 或 `package.json`；未执行 `pnpm install`、`pnpm lint`、`pnpm typecheck`、`pnpm test`、`pnpm build`、`pnpm e2e`（本次改动均为纯 Markdown 文档）。
- 未 push 分支，未开 PR。
- 未访问外部网络验证 GitHub 仓库的 Issues / Private Vulnerability Reporting 线上开关状态（以任务 brief 与审计报告为准）。

## 4. 发现与建议（范围外，不实现）

- `LICENSE` 末尾目前仍写 `policy-sources/` 为英国皇家版权材料（OGL v3.0 / Open Parliament Licence），与实际收录多国及非政府来源页面的情况不符（见审计报告第 7 项）；本次仅在 `README.md` 中如实写明“按各来源自身条款”，`LICENSE` 需按单独任务更新。
- 根 `package.json` 的包名仍为 `uk-immigration-simulator`（见审计报告第 10 项），子包 scope 仍为 `@uk-immigration/*`，`apps/error-report/wrangler.toml` 的 Worker 名仍为 `uk-immigration-error-report`；若后续统一更名，需同步更新 `README.md` 中的单包 `--filter` 示例命令。
- `apps/web/components/site-shell.tsx` 页脚反馈链接、`apps/web/public/game/assets/ATTRIBUTION.md` 第 218 行仍指向旧仓库名，以及 `apps/error-report/src/index.ts` 来源白名单仍只包含旧域名（见审计报告第 2、3 项），待对应修复 PR 一并处理。
- `PROGRESS.md` 当前已接近 491 KB，后续可按审计报告第 10、17 项建议按阶段拆分，降低并行 PR 的合并冲突。
