# 任务 122-A：把来源快照移出公开仓库

实现者：Claude Opus 5.5（子 agent）。

## 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| 1380 | `Refactor: 两份英国附录快照移入 policy-data 测试夹具` | SRC-017、SRC-019 的 HTML 快照用 `git mv` 原样移到 `packages/policy-data/test/fixtures/`，加 `README.md`（来源、Crown copyright、OGL v3.0 链接）；两个测试与两个 extract 脚本改读新路径，脚本生成的头注释改指新路径，重跑两个脚本后生成文件只有头注释一行变化。 |
| 1381 | `Chore: 删除公开仓库中的来源快照并忽略 policy-sources` | `git rm -r policy-sources`（移走夹具后剩 976 个文件）；`.gitignore` 加 `policy-sources`（不带斜杠，软链接也被忽略）；`.prettierignore` 原有的 `policy-sources/` 保留。 |
| 1382 | `Chore: 来源核对工作流移出公开仓库` | 删除 `.github/workflows/check-sources.yml`；`check-sources.mjs` 开头检查 `policy-sources/` 是否存在，不存在时输出一句说明并以退出码 1 结束（原先会逐个请求远端，再把读本地文件的 ENOENT 记成 "fetch failed"）。比较逻辑未动。 |
| 1383 | `Docs: 文档改为快照存于私有快照库` | `LICENSE` 尾部改为：快照不随仓库分发，只保留两份 OGL 测试夹具（新路径），删去 Open Parliament Licence 一句（已无对应文件）；`README.md` 目录结构删 `policy-sources/` 行，中英文许可说明改写，协作流程里每周巡检改为在私有快照库运行，补一段本机把快照库克隆到 `policy-sources/` 的说明；`docs/SOURCES.md` 头部改写每周核对位置与 `archived` 含义，加一句快照库不公开、URL 与 SHA-256 仍登记在本表；`docs/versioning.md`、`docs/transitional-arrangements.md`、`docs/00-project-analysis-and-plan.md` 的现状描述改为私有快照库。各 SRC 行的快照文件名未改。 |
| 1384 | `Docs: 任务 122-A 报告` | 本报告。 |

私有快照库的工作流（不在本分支，未提交、未推送）：写在 `<scratchpad>/sources-repo/.github/workflows/check-sources.yml`。每周一 06:00 UTC 与手动触发；`permissions: contents: read`；先把公开仓库的 `main` 检出到 `site/`，再用 `actions/checkout` 的 `path: site/policy-sources` 把快照库自身检出到脚本期望的位置（不用软链接）；`actions/setup-node` 读 `site/.nvmrc`；在 `site/` 下运行 `node packages/policy-data/scripts/check-sources.mjs`。不装依赖（脚本只导入 `node:` 内置模块，已核实），不用任何 secret（公开仓库无需 token 即可检出）。

`git grep -n "policy-sources" -- ':!docs/tasks' ':!PROGRESS.md' ':!policy-sources'` 显示读取该目录的代码只有上述两个测试、两个 extract 脚本和 `check-sources.mjs`，没有其他代码或测试依赖它。

## 2. 怎么验证的

- 夹具 SHA-256 移动前后一致：
  - `2025-11-11-immigration-rules-appendix-immigration-salary-list.html`：`eae72b67984b14187821976ca618e81008755e6cab99266bec8dbf002b8c883a`
  - `2025-11-11-immigration-rules-appendix-skilled-occupations.html`：`80e31318ea53831fff90635abc64a4d8ca5eaef574bef66421045410b12818c7`
  - 与 `docs/SOURCES.md` SRC-017、SRC-019 行登记的值相同；git 记为 100% 重命名。
- `git ls-files policy-sources | wc -l` 为 0；`git ls-files packages/policy-data/test/fixtures` 为两份夹具与 `README.md`。
- 重跑两个 extract 脚本，`git diff` 只有生成文件第 4 行头注释。
- 缺快照目录时：`node packages/policy-data/scripts/check-sources.mjs` 输出 `policy-sources/ not found: clone the private source snapshot repository to policy-sources/ at the repository root first.`，退出码 1。
- 有快照目录时：本机把快照库软链接到 `policy-sources`（`git status` 未显示，确认被忽略），运行脚本约 45 秒后中止，前几条 SRC-001／SRC-002 输出 `unchanged`，包括需要读本地 HTML 做正文比对的条目，说明工作流里的目录布局可用；软链接已删除。
- 完整验收在 `policy-sources` 目录不存在的状态下运行（`git rm` 之后该目录已不存在，运行前 `ls -d policy-sources` 报 No such file or directory）：`pnpm lint && pnpm typecheck && pnpm test && pnpm build`，结果见下一行。
- 结果：退出码 0。lint 6 个包通过；测试 error-report 3 项、policy-data 6 个文件 23 项、engine 6131 项（1 项跳过）、game 1410 项、web 1155 项全部通过；build 成功（71 个静态页面）。worktree 原先没有 `node_modules`，先跑了 `pnpm install --frozen-lockfile`（锁文件未变）。

## 3. 没做或没验证的

- 私有快照库的工作流只写了文件，没有在 GitHub Actions 实际运行；由 Fable 复核后推送并手动触发一次。
- 没跑完整的 `check-sources.mjs`（全部来源需要几分钟网络请求），只验证了开头若干条。
- 没跑浏览器 e2e（brief 不要求）。
- 公开仓库历史里仍有快照；按 brief 之后用单个根提交重建，本任务只管当前树。

## 4. 发现与建议（范围外，未实现）

- `docs/SOURCES.md` 中 SRC-017、SRC-019 行的快照路径仍写 `policy-sources/...`（brief 要求不改），这两份文件在公开仓库里另有夹具副本；如需让读者找到，可以在这两行的登记备注里加一句夹具位置。
- `check-sources.mjs` 第 26 行注释 "The Check sources workflow runs this file without installing dependencies" 现在指私有快照库的工作流，含义仍然成立，未改。
- `docs/tasks/` 旧报告与 `PROGRESS.md` 旧条目里大量 `policy-sources/` 引用与 `check-sources.yml` 提法按 brief 保留，属历史记录。

## 审核修正（review122a-1）

### 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| 1385 | `Fix: Prettier 忽略原样测试夹具（review122a-1）` | 问题 1：`.prettierignore` 加 `packages/policy-data/test/fixtures/*.html`。 |
| 1386 | `Fix: 夹具裁成正文摘录并改准许可说明（review122a-1）` | 问题 2：选了首选做法，把两份夹具裁成正文摘录。每份只保留快照的 `<main>` 元素原文（逐字节截取，末尾补一个换行），去掉了 GOV.UK 页眉标志、页脚皇冠与许可标志、导航、表单和脚本。选这种做法的理由：两个 extract 脚本和测试只读正文表格（`<table>`、`<tbody>` 与 `id="table-…"` 小节），而表格全在 `<main>` 内，裁剪后表格数与原文相同（1 个、11 个），`<main>` 内没有 `<svg>`、`<img>`、`logo`、`crown` 或 `<script>`，可以裁得干净。`<main>` 里还剩一个 "Print this page" 按钮，不含标志，没有再删。夹具 README 写明是 SRC-017／SRC-019 快照的正文摘录、页面模板已去掉、完整快照及其 SHA-256 见来源登记表并存于私有快照库；LICENSE 与 README 中英文许可句改为同一说法。 |
| 1387 | `Docs: 快照存放与每周核对说明限定为自任务 122-A 起（review122a-1）` | 问题 3：README 与 `docs/SOURCES.md` 的快照存放说明加上"自任务 122-A 起"；每周核对改为"在私有快照库的 GitHub Actions 中运行；自任务 122-A 起公开仓库不再有该工作流"。 |
| 1388 | `Docs: 任务 122-A 报告加审核修正（review122a-1）` | 问题 4：报告中公开仓库的完整 slug 改为"公开仓库"；追加本节。 |

- 私有快照库工作流：两处 `actions/checkout` 都加了 `persist-credentials: false`。仍然只改了文件，没有在那个仓库里 commit 或 push。
- 风险第 2 条：`docs/tasks/4.4-source-check-and-isl-dates.md` 是已完成任务的旧验收命令，按统筹意见不改。

### 2. 怎么验证的

- 裁剪后的 SHA-256：
  - `2025-11-11-immigration-rules-appendix-immigration-salary-list.html`：`312fc0bdcda546b7d30b734b1f3cd3b9d04a32876d4052fd6b0642e73d855573`（9,138 字节）
  - `2025-11-11-immigration-rules-appendix-skilled-occupations.html`：`2b46b5fc60952a20f9e06a040d098c3381ec743d0065ae4d1b05f168404941eb`（337,065 字节）
  - 完整快照的哈希不变，仍按登记表记录在私有快照库中。
- 每份裁剪结果（去掉末尾换行）都是原夹具的逐字节子串；表格数与原文一致。
- 重跑两个 extract 脚本，`git status` 下 `src/` 无任何变化（头注释也不变）；两个测试 19 项通过。
- `pnpm exec prettier --check packages/policy-data/test/fixtures/*.html` 输出全部通过（文件被忽略、不处理）；对照组 `--ignore-path /dev/null` 下这两份文件报格式差异，说明忽略规则确实生效；`prettier --list-different .` 不再列出夹具。
- 私有工作流用 YAML 解析确认两处 checkout 都带 `persist-credentials: false`。
- `pnpm lint && pnpm typecheck && pnpm test`（`policy-sources` 不存在）：lint、typecheck 通过；error-report 3 项、policy-data 23 项通过；engine 有 1 项（`malaysia-full.test.ts` 的马来西亚入籍时序用例）超过 20 秒用例超时，同机有其他 agent 在跑测试，且本轮没改 engine。随后串行重跑 `VITEST_MAX_WORKERS=2 pnpm --filter @uk-immigration/engine test`、`pnpm --filter @uk-immigration/game test`、`pnpm --filter web test`，退出码 0：engine 6131 项（1 项跳过）、game 1410 项、web 1155 项全部通过。

### 3. 没做或没验证的

- 私有库工作流仍未推送、未运行，由 Fable 推送后手动跑一次。
- 公开仓库此前的 git 历史仍含完整快照（包括两份夹具的完整页面版本），本次只管当前树。
- 本轮没有重跑 `pnpm build`（夹具只被测试与 extract 脚本读取，不进构建）。

### 4. 发现与建议（范围外，未实现）

- 审核建议在 `docs/SOURCES.md` SRC-017、SRC-019 两行补充公开夹具的位置，本轮未改（不在统筹列出的修正项内）。
