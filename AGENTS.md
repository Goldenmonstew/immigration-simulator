# AGENTS.md — 本仓库所有 agent 的工作约定

适用于在本仓库工作的所有 agent：Codex CLI（gpt-6.2-astra / gpt-6.2-sol）、agy CLI（Claude Opus / Sonnet 5.5、GPT-OSS 120B、Gemini 4 等模型）与 Claude Code。Claude Code 通过 `CLAUDE.md` 引入本文件。

2026-11-28 起（用户决定）：Fable（Claude Code 主会话）只做统筹——拆任务、写 brief、派发、验收、开 PR 与合并、核对线上。实现与修复由 Claude Opus 子 agent、Codex gpt-6.2-sol 与 agy 负责；代码审核由 Codex gpt-6.2-sol 只读进行，页面设计评审由 agy 的 Gemini 模型进行。2026-11-24 至 11-27 额度用完期间由 Claude 子 agent 终审后合并的 PR，由 Codex／Gemini 补做复查，查出的问题另开 PR 修正。（沿革：11-16 至 11-23 Fable 实现、Codex 审核；11-23 起 Codex 与 agy 实现；11-24 至 11-27 Fable 与 Claude 子 agent 实现并终审。）

2026-12-04 起（用户决定）：暂停使用 Codex，只用 Claude Opus 与 agy。实现与修复由 Claude Opus 子 agent 负责，代码只读审核与页面设计评审由 agy 的 Gemini 模型进行。恢复使用 Codex 前，下文给 Codex 的分工暂不适用。

2026-12-27 起（用户决定）：代码只读审核恢复由 Codex gpt-6.2-sol 进行，下文给 Codex 的审核分工重新适用。实现与修复仍由 Claude Opus 子 agent 负责，暂不使用 agy。

2026-12-30（用户决定，限任务 297 与接着做的 299）：剩下的少见情形由 agy 的 Claude 模型实现，额度用完后由 Codex gpt-6.2-sol 接着实现；代码审核仍由 Codex gpt-6.2-sol 只读进行，Codex 实现的部分另开会话审。其他任务的分工照上一条。

main 受分支保护：所有改动走 PR。CI 的 `check` 与 `e2e` 通过、审核意见处理完后才合并；合并后自动走预发、冒烟、正式发布。

## 角色与边界

- 实现者（Claude Opus 子 agent、Codex gpt-6.2-sol 与 agy 的模型）：在各自的 worktree / 分支上按 brief 实现，规则语义改动须附 SRC 定位与测试，每个逻辑改动更新 `PROGRESS.md` 一行（用 brief 分配的行号段）。Claude Opus 子 agent 与 agy 可以自己 commit；Codex 的沙箱写不了 `.git`，按 brief 在报告里分组列出改动，由 Fable 代为提交。
- Fable（Claude Code 主会话）：只做统筹——拆任务、写 brief、分配编号段、派发、跑门禁与 e2e、在浏览器里做视觉验收、推分支、开 PR、处理合并冲突、合并、核对线上。
- 审核者（Codex gpt-6.2-sol 只读审核代码；agy 的 Gemini 模型只读做页面设计评审）：按"问题 / 风险 / 建议"列出意见，不改文件、不提交。
- 每个任务只做约定的范围。范围外的问题写进报告的"发现与建议"，不要擅自实现。
- 审核者不要修改 `PROGRESS.md`、`AGENTS.md`、`CLAUDE.md`。

## 语言

- 与人沟通、commit message、文档：中文。
- 代码、注释、标识符、文件名：英文。法律术语保留英文原文（如 Skilled Worker、public funds、settlement）。

## 政策内容的硬规则

- 任何政策数字（门槛、年限、日期）必须能追溯到 `docs/SOURCES.md` 的 `SRC-xxx` + 页码或段落号；没有来源的数字不要写进代码、数据或文档。
- 规则语义改动由实现者按 brief 实现，须附 SRC 定位与测试，并经 Codex 只读审核；审核者发现规则问题只报告。
- 政府未定的细节输出 `UNKNOWN`，并登记到 `docs/pending-details.md`；不要猜。
- 不要在代码里硬编码裸数字门槛，一律走 `packages/policy-data` 的参数文件。
- 不要用律所、媒体页面替代官方来源；二手来源只能用于交叉验证。

## Git

- 在自己的 worktree / 分支上工作；改动推到分支并开 PR，不直接推 main；不要改 git 配置；不要 rebase 或改写已推送的历史。
- 一个逻辑改动一次 commit。格式：`Type: 简短描述`，Type 取 `Feat` / `Fix` / `Refactor` / `Test` / `Chore` / `Docs`；正文可写要点；末尾一行 `Co-Authored-By: <agent 名> <noreply@...>`，例如：
  - `Co-Authored-By: Codex gpt-6.2-astra <noreply@openai.com>`
  - `Co-Authored-By: Codex gpt-6.2-sol <noreply@openai.com>`
  - `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`（agy 或 Claude Code）
  - `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`
  - `Co-Authored-By: Gemini 4 Hydrogen <noreply@google.com>`
  - `Co-Authored-By: GPT-OSS 120B <noreply@openai.com>`
- 只 `git add` 本次改动相关的文件；不要提交 `node_modules`、构建产物、`.env`。
- commit 前必须通过 brief 里的验收命令。
- 审核者不改文件、不提交；审核意见写进它的最终消息，由 Fable 转给实现者处理并附在 PR 说明里。
- 仓库是公开的，文件、commit、PR 里不要写本机绝对路径、用户名或其他个人信息，临时目录写成 `<scratchpad>`。
- 2026-11-29 公开仓库重建过：main 从单个根提交重新开始，此前的提交历史、PR 与审核记录在私有归档仓库。`PROGRESS.md` 与任务报告里早于这一天的 PR 编号指归档仓库；新仓库的 PR 从 #1 重新编号。来源快照不在公开仓库里，放在私有快照库（本机克隆到仓库根的 `policy-sources/`，已被忽略）。

## 验证

- 改了会影响编译或行为的代码：改完就跑 build、typecheck、test；失败立即修，不要留着做别的。
- 不要同时启动多个重型进程（并行 build、多个 dev server）。
- 不信任"成功提示"：验证实际结果（文件真的存在、测试真的运行、命令退出码为 0）。
- 合并 main 进工作分支后，运行 `pnpm baselines:update` 重算来源链接、评估结果、旧档和游戏快照。
- 按国家和用例核对快照差异，只提交能由本次改动或主线合并解释的差异。CI 的 `check` 在测试中报告变化，重算与提交由分支负责人处理。

## 不要过度工程化（用户明确要求）

- 只实现 brief 要求的东西，用最直接的写法。不要为了"健壮"加额外的校验、防御性分支、抽象层、配置项或工具链。
- 除非 brief 明确要求，不要加：husky / lint-staged / commitlint 等提交钩子；自定义校验脚本；对内部调用的参数防御检查；为"将来可能需要"预留的接口或泛化；多余的 try/catch；把简单函数拆成多个文件；额外的 CI job（安全扫描、依赖审计等）。下面"个人信息与敏感信息"一节的提交检查（`scripts/check-sensitive.mjs` 与 git hook）是用户明确要求的例外。
- 判断标准：删掉这段代码，brief 的验收命令会不会失败？不会就别写。
- 校验只在系统边界做一次（用户输入、外部数据文件），内部信任类型系统。
- 配置文件保持最小：ESLint 用 recommended 规则集，tsconfig 只开 strict 与必要选项，不复制模板里用不到的字段。

## 个人信息与敏感信息（用户明确要求，严格执行）

- 仓库是公开的。文件、commit message、提交的作者与提交者身份、PR 标题正文与评论、报告里不得出现：本机用户名与绝对路径、真实姓名、邮箱（noreply 地址除外）、电话、带个人姓名的域名、内网地址与代理端口、账号 ID、令牌与密钥。需要指代时用 `<repo>`、`<scratchpad>`、"旧自定义域名"这类占位写法。hook 只查文件与 commit message；作者身份、PR 标题正文与评论由提交者和审核者自己核对。
- 仓库所属的 GitHub 账号名不在上面的禁止之列：它本来就出现在仓库地址与 GitHub Pages 地址里。提交的作者与提交者身份用这个账号名加平台的 noreply 邮箱；不要用真实姓名或个人邮箱。
- 每个本地仓库运行一次 `sh scripts/install-git-hooks.sh`：它把 `pre-commit`、`pre-merge-commit`、`commit-msg` 装进 Git 实际使用的 hooks 目录（git 公共目录，或已配置的绝对路径 `core.hooksPath`；相对路径的 `core.hooksPath` 在各 worktree 指向不同目录，安装脚本会报错退出；脚本不改这项配置），所有 worktree 与分支共用。合并提交只检查相对每个父提交都是新增的内容；自动合并的内容检查在 `commit-msg` 阶段做（那时 Git 才写入 `MERGE_HEAD`）。诊断只输出脱敏后的文件名、行号和规则名，不输出命中内容。hook 调用的是安装时复制的检查脚本与放行清单副本；main 更新了 `scripts/check-sensitive.mjs` 或 `scripts/sensitive-allowlist.txt` 后要重跑一次安装脚本刷新副本。
- 提交与合并必须通过这三个 hook，禁止 `--no-verify`；CI 的 `check` 会对全库再查一遍。
- 本机拒绝清单：`<git 公共目录>/info/sensitive-denylist`（每行一个字面量，`#` 开头为注释，不进版本库；也可用环境变量 `SENSITIVE_DENYLIST`），用来拦本机用户名、姓名、个人域名等。命中只报"拒绝清单第 N 项"，不能放行。CI 没有这份清单，也不要把清单内容或其哈希放进仓库或 CI。
- Codex 不能提交：Fable 代为提交前同样要过检查。审核者把"diff 里有没有个人信息或敏感信息"作为必查项，发现即判"需要修改"。
- 检查报错时：是真的敏感内容就改掉；确属误报，才往 `scripts/sensitive-allowlist.txt` 加最窄的放行条目（`规则名<TAB>文件 glob<TAB>命中内容的正则`，不写行号），并在报告里说明。真实的个人信息不能用放行清单豁免。
- 发现已经提交进历史的个人信息：停下并报告 Fable，不要自行改写历史。

## 完成时的报告

最后一条消息按下面四段写，并把同样内容写入 brief 指定的 `docs/tasks/reports/<task-id>.md` 一并提交：

1. 做了什么（按 commit 列）
2. 怎么验证的（命令 + 结果）
3. 没做或没验证的
4. 发现与建议（范围外，不实现）
