# 任务 124：提交时的个人信息与敏感信息检查

## 1. 做了什么（按 commit 列）

- `Feat: 提交时的个人信息与敏感信息检查脚本与 git hook`
  - `scripts/check-sensitive.mjs`（Node，无依赖）：`--staged` 只看暂存区新增或修改的行和暂存的文件名；`--all` 看所有已跟踪的文本文件（含文件名）；`--message <文件>` 看 commit message（跳过 `#` 注释行和 `git commit -v` 剪刀线以下的 diff）。不检查 `policy-sources/`、`pnpm-lock.yaml`、二进制文件（前 8000 字节含 NUL）。命中逐条打印 `文件:行号 规则名 片段`，片段里所有命中（含拒绝清单词）打成 `*`，文件名命中写成 `文件:(文件名)`；有命中退出码 1，并提示"真的敏感就改掉、误报才加最窄放行、不要 `--no-verify`"。
  - 规则名：`local-path`（a）、`email`（b，放行 brief 列的 noreply 地址与 `example.com` / `example.org` 及其子域）、`credential`（c）、`private-ip` 与 `local-port`（d）、`phone`（e）、`denylist`（f，打印为"拒绝清单第 N 项"，环境变量 `SENSITIVE_DENYLIST` 的项在前、`<git 公共目录>/info/sensitive-denylist` 的项在后，内容不打印、也不进放行清单）。
  - `scripts/sensitive-allowlist.txt`：每行 `规则名<TAB>正则`，正则匹配 `文件:行号:命中内容`（拒绝清单命中的"命中内容"为空，所以放行条目里永远不需要写出被拒绝的词）。优先用当前仓库的 `scripts/sensitive-allowlist.txt`，没有时（旧分支）用 hook 目录里的副本。
  - `scripts/install-git-hooks.sh`：把脚本与放行清单复制到 `<git 公共目录>/hooks/`，写 `pre-commit`（`--staged`）与 `commit-msg`（`--message "$1"`），hook 调用这份副本；带生成标记，重复运行幂等；已有同名且不带标记的 hook 时报错退出、不覆盖。找不到 `node` 时 hook 报清楚的中文错误。不调用 `git config`。
  - `scripts/check-sensitive.test.mjs`（`node --test`，14 项）；根 `package.json` 的 `test` 末尾加 `&& node --test scripts/`，`pnpm test` 会跑到。
  - `PROGRESS.md` 1300。
- `Chore: CI 的 check 在 lint 之前跑全库敏感信息检查`：`.github/workflows/ci.yml` 的 `check` job 在 `pnpm lint` 前加 `node scripts/check-sensitive.mjs --all`；没有新增 job。`PROGRESS.md` 1301。
- `Docs: AGENTS.md 写明个人信息与敏感信息的提交要求`：在"## 完成时的报告"前新增"## 个人信息与敏感信息（用户明确要求，严格执行）"一节（五条，按 brief）；"不要过度工程化"那条末尾补"本节的提交检查是用户明确要求的例外"。其他内容未改。`PROGRESS.md` 1302。
- `Docs: 任务 124 报告`：本文件，`PROGRESS.md` 1303。

### 放行清单的合法条目（按类）

- `private-ip`：`docs/pending-details.md` 与 `docs/tasks/reports/69-germany.md` 各一处，是柏林外国人管理局《VAB》的段落号（形如四段数字），被当成 `10.x` 网段地址。条目限定到这两个文件和这一个号码。
- 其余类别（邮箱、凭据、`127.0.0.1:端口`、手机号）现有内容里没有需要放行的合法命中：仓库里没有提交官方联系邮箱，e2e 与文档用的是 `localhost` 写法。
- 手机号规则：首次全量扫描有 9 处命中，全部是 sha256 十六进制串里恰好夹着的 11 位数字（`docs/SOURCES.md` 两处与六份早期来源核对报告）。没有逐条放行，而是把规则的边界从"前后不是数字"收紧为"前后不是数字或字母"，十六进制哈希不再误报；中文、空格、标点、`tel:` 后面的号码仍会命中（单测覆盖）。

### 现有的个人信息与敏感信息命中（未修改，留给任务 122）

全部暂时记在放行清单"任务 122 清除后删除本段"一段，逐行放行（条目只写文件与行号，不写命中内容）。共 35 个文件、268 行：`local-path` 135 行（大多是 brief 里引用的带本机用户名的临时目录绝对路径；`docs/tasks/reports/` 里另有 16 行是不带用户名的系统临时目录路径），`denylist` 133 行（本机用户名与带姓名的自定义域名；CI 上没有拒绝清单，这一类只在本机检查）。下面只列文件、规则名与行号：

- `PROGRESS.md` denylist：39、118、172、174
- `apps/error-report/src/index.ts` denylist：2
- `apps/error-report/test/worker.test.ts` denylist：43、46
- `apps/web/lib/report.ts` denylist：24
- `apps/web/test/report.test.ts` denylist：92
- `docs/deploy.md` denylist：16、94
- `docs/research/2026-11-15-design-review-2.md` denylist：4
- `docs/research/2026-11-15-design-review-2.md` local-path：4
- `docs/research/2026-11-15-design-review.md` denylist：5
- `docs/research/2026-11-15-design-review.md` local-path：5
- `docs/research/2026-11-16-design-review-3.md` denylist：4、26、30、31、35、40、126、127
- `docs/research/2026-11-16-design-review-3.md` local-path：4、26、30、31、35、40、126、127
- `docs/research/2026-11-16-design-review-4.md` denylist：6
- `docs/research/2026-11-16-design-review-4.md` local-path：6
- `docs/tasks/14.1-browser-regression.md` denylist：8
- `docs/tasks/14.1-browser-regression.md` local-path：8
- `docs/tasks/22-banner-priority-cls.md` denylist：66
- `docs/tasks/22-banner-priority-cls.md` local-path：66
- `docs/tasks/32-policy-refresh.md` denylist：46
- `docs/tasks/32-policy-refresh.md` local-path：46
- `docs/tasks/33a-residence-dates.md` denylist：9、10、11、12、13、14、15、16、17、18、19、20、21、22、23、74、87、97、109、119
- `docs/tasks/33a-residence-dates.md` local-path：9、10、11、12、13、14、15、16、17、18、19、20、21、22、23、74、87、97、109、119
- `docs/tasks/33b-current-law-routes.md` denylist：11、12、13、14、15、16、17、18、19、20、21、22、23、24、25
- `docs/tasks/33b-current-law-routes.md` local-path：11、12、13、14、15、16、17、18、19、20、21、22、23、24、25
- `docs/tasks/33c-current-law-other.md` denylist：11、12、13、14、15、16、17、18、19、20、21、22、23、24、25
- `docs/tasks/33c-current-law-other.md` local-path：11、12、13、14、15、16、17、18、19、20、21、22、23、24、25
- `docs/tasks/33d-es-residence.md` denylist：11、12、13、14、15、16、17、18、19、20、21、22、23、24、25
- `docs/tasks/33d-es-residence.md` local-path：11、12、13、14、15、16、17、18、19、20、21、22、23、24、25
- `docs/tasks/33e-es-contribution.md` denylist：11、12、13、14、15、16、17、18、19、20、21、22、23、24、25
- `docs/tasks/33e-es-contribution.md` local-path：11、12、13、14、15、16、17、18、19、20、21、22、23、24、25
- `docs/tasks/33g-game-policy-text.md` denylist：9、10、11、12、13、14、15、16、17、18、19、20、21、22、23
- `docs/tasks/33g-game-policy-text.md` local-path：9、10、11、12、13、14、15、16、17、18、19、20、21、22、23
- `docs/tasks/48-design-polish-5.md` denylist：31、37、45
- `docs/tasks/48-design-polish-5.md` local-path：31、37、45
- `docs/tasks/50-game-playtest-fixes.md` denylist：36
- `docs/tasks/50-game-playtest-fixes.md` local-path：36
- `docs/tasks/phase-3-plan.md` denylist：3
- `docs/tasks/reports/10.2-lines-places-and-days.md` denylist：3
- `docs/tasks/reports/10.2-lines-places-and-days.md` local-path：3
- `docs/tasks/reports/10.4-qa-review.md` denylist：58
- `docs/tasks/reports/10.4-qa-review.md` local-path：58
- `docs/tasks/reports/11.1-people-and-stories.md` denylist：3
- `docs/tasks/reports/11.1-people-and-stories.md` local-path：3
- `docs/tasks/reports/12.0a-policy-research.md` denylist：1
- `docs/tasks/reports/12.0a-policy-research.md` local-path：1
- `docs/tasks/reports/12.2-sources-refresh.md` denylist：3
- `docs/tasks/reports/12.2-sources-refresh.md` local-path：3
- `docs/tasks/reports/3.1-isl-and-source-check.md` local-path：93
- `docs/tasks/reports/3.3-print-scenarios-pwa.md` local-path：29
- `docs/tasks/reports/4.1-current-law-sources.md` local-path：83
- `docs/tasks/reports/66-github-pages.md` denylist：3、23
- `docs/tasks/reports/7.2-mobile-adaptation.md` local-path：49、59
- `docs/tasks/reports/8.2-game-client.md` local-path：67、99
- `docs/tasks/reports/88-gr-rules.md` local-path：972、1026、1028、1068、1070、1111、1113、1161、1211
- `docs/tasks/reports/9.5-qa-review.md` denylist：23
- `docs/tasks/reports/9.5-qa-review.md` local-path：23

## 2. 怎么验证的（命令 + 结果）

- `node scripts/check-sensitive.mjs --all`：首次扫描（加放行清单前）在 35 + 9 个文件里报 296 处；逐条判断后按上节处理，之后退出码 0（本机有拒绝清单文件，拒绝清单规则也参与了这次检查）。
- `node --test scripts/`：14 项全部通过。覆盖 a–e 每条规则的命中（每个样例单独一行、行号对、输出里没有原文）与放行（`/home/runner/`、URL 里的 `/home/`、六类放行邮箱、`pnpm@版本号`、短密码、公网与边界外网段、不带端口的 `127.0.0.1`、12 位数字与十六进制串里的数字）；放行清单按"规则 + 文件 + 命中"窄匹配；`--staged` 只看新增行和暂存文件名、跳过未暂存文件、`policy-sources/`、`pnpm-lock.yaml` 与二进制文件；`--message` 跳过注释和剪刀线以下；拒绝清单从环境变量和 `info/sensitive-denylist` 读取、注释不算、大小写不敏感，输出（含文件名命中）里不出现被拒绝的词；安装脚本在临时仓库里：重复运行退出码 0、有敏感内容的提交与敏感 commit message 被拦、干净提交通过、另一个 linked worktree 里的提交同样被拦、已有非本脚本生成的 hook 时退出码 1 且原 hook 内容不变。
- 本 worktree 里实测 hook：
  1. `sh scripts/install-git-hooks.sh` → 退出码 0；git 公共目录的 `hooks/` 下出现 `pre-commit`、`commit-msg`、`check-sensitive.mjs`、`sensitive-allowlist.txt`；再运行一次仍为 0。
  2. 新建临时文件 `tmp-hook-check.md`，内容是一个虚构用户名的本机路径，`git add` 后 `git commit` → 退出码 1，打印 `tmp-hook-check.md:1 local-path see ************project/notes.md` 与中文提示。随后 `git reset` 并删除该文件，`git status` 里不再有它。
  3. 用含虚构邮箱的 commit message 提交 CI 改动 → `commit-msg` 拦下（`commit-message:1 email …***********`，退出码 1）；改用正常 message 后提交成功。
  4. 本任务的四个 commit 都是在 hook 生效下正常提交的（干净提交能通过）。
- 完整验收：`node scripts/check-sensitive.mjs --all; VITEST_MAX_WORKERS=2 pnpm lint && pnpm typecheck && pnpm test && pnpm build` → 敏感检查退出码 0，GATE EXIT 0（error-report 2 项、policy-data 23 项、engine 6131 项通过 1 项跳过、game 1382 项、web 1125 项、脚本 14 项；web 构建 70 个静态页面）。

## 3. 没做或没验证的

- 现有的个人信息命中一处没改（按 brief 留给任务 122），只在放行清单里逐行临时放行。
- CI 上的 `check` 新步骤没有在 GitHub 上实跑（本任务不 push）；CI 上没有本机拒绝清单，所以带姓名的域名与本机用户名这一类在 CI 上只靠 a–e 规则间接覆盖（本机路径能抓到，单独出现的域名抓不到）。
- 没有在没有 `node` 的环境里实测 hook 的报错分支。
- 没有改 README 与 CLAUDE.md（brief 不要求）。

## 4. 发现与建议（范围外，不实现）

- hook 用的是安装时复制到 `hooks/` 的脚本与放行清单副本。仓库里有 `scripts/sensitive-allowlist.txt` 的分支用自己的放行清单；旧分支用副本。main 以后改了脚本或放行清单（例如任务 122 删掉临时段）后，需要再运行一次 `sh scripts/install-git-hooks.sh` 刷新副本。
- 临时放行段按行号放行。若任务 122 之前有人在 `PROGRESS.md` 第 174 行以前插入行，本机的 `--all` 会对这几行的拒绝清单命中报错（CI 不受影响，因为 CI 没有拒绝清单）；任务 122 清除后整段删除即可。
- 现有命中里，`apps/error-report/src/index.ts`、`apps/web/lib/report.ts` 等源码里的带姓名域名会进线上包（审计第 6 项已提），建议任务 122 优先处理。
- 历史里的个人信息仍在（审计第 6 项），是否改写历史需要用户决定。

## 审核修正（review124-1）

Codex gpt-6.2-sol 第一轮审核判"需要修改"，7 个问题与 1 个风险按统筹决定全部处理。上文第 1–2 段描述的是第一版；放行清单格式、临时放行段和 hook 种类以本节为准。

### 1. 做了什么（按 commit 列）

- `Fix: 敏感信息检查与 hook 按审核修正（review124-1）`（PROGRESS 1304、1305）
  - 问题 1（日志泄露）：每行先在原文上求出全部命中区间（拒绝词用不区分大小写的正则直接在原文定位，不再先转小写，偏移不会错位），把这些区间打码后再截取命中前后各 16 个字符；URL 编码与跨行命中不给上下文。输出里不会出现命中内容或拒绝词。
  - 问题 2（暂存区）：不再解析补丁文本。用 `git diff --cached --raw -z -M --diff-filter=ACMRT` 取路径、模式与 blob，`git cat-file --batch` 读暂存 blob 与旧 blob，按行的多重集合差找新增行，扫描时用的是完整 blob，所以跨行判断有上下文。重命名、复制以 HEAD 中的源文件为基准；源文件在 `policy-sources/` 时整份检查；类型变更 `T` 也检查；子模块跳过。
  - 问题 3（提交留言）：按 Git 实际保存的正文检查。Git 运行 `commit-msg` 时还没清理，没用编辑器时会给 hook 设 `GIT_EDITOR=:`。所以：`commit.cleanup` 有配置就按它；否则用编辑器时按 `strip`，`-m` / `-F` 时按 `whitespace`（保留 `#` 行和剪刀线以下内容并检查）。用编辑器且为 `strip` / `scissors` 时在剪刀线处截断，然后用 `git stripspace [--strip-comments]` 得到正文（遵循 `core.commentChar`）。`verbatim` 原样检查。
  - 问题 4（排除项）：文件名一律检查，包括 `policy-sources/` 里的；`policy-sources/` 只跳过内容。`pnpm-lock.yaml` 不再排除（当前内容零命中，不需要放行条目）。带 BOM 的 UTF-16 LE/BE 与不带 BOM、但字节分布明显的 UTF-16 解码后检查；含 NUL 但是合法 UTF-8 的照常检查；已知二进制扩展名（图片、字体、音视频、PDF、压缩包、wasm）跳过内容；其余无法解码的报 `文件:(内容) unscannable` 并拦下。
  - 问题 5（漏报与误报）：补上大小写不敏感、允许正斜杠的 Windows 用户目录（含空格），`/Users/`、`/home/` 下含空格与非 ASCII 的名字，大写 file 协议前缀，URL 编码（对含 `%` 的行另扫一遍解码结果），跨行（相邻两行首尾相接后、两行各自都没有的命中），无引号的 key 赋值，短 JWT，`localhost:端口`、`[::1]:端口`、`0.0.0.0:端口`，带空格或连字符、带 `+86` 前缀的手机号。修掉误报：IPv4 每段限 0–255；手机号紧跟在 `=` 或 `:` 后（赋值数值位置）且前面没有电话语境时不报。
    - 手机号的取舍：电话语境（`tel:`、电话、手机、联系、致电、`+86`、phone、mobile、cell）出现在号码前 12 个字符内时一定报；不在赋值数值位置的独立 11 位号码也报（表格、正文里的号码）；`threshold=…`、`"amount": …` 这类赋值数值不报。代价是 `mobile_hint = 1…` 这种写在赋值里、又没有语境词的号码会漏。这样取舍是因为参数文件里有大量金额、日期等长数值。
    - 性能：所有正则的重复次数都加了上限，并用前向断言限定起点；64,000 字符的长行（纯字母、`a.` 交替、纯数字、`%41`、`eyJ` 开头、`token___…`、`a@` 交替）单测断言每种都在 100 ms 内扫完。
  - 问题 6（临时放行）：删掉"任务 122 清除后删除本段"整段，也删掉了按行号放行的机制。放行清单改为 `规则名<TAB>文件 glob<TAB>命中内容的正则`；拒绝清单命中不能放行；`--staged` 与 `--message` 读暂存区里的放行清单，暂存区没有时读 hook 副本，不读工作区未暂存的版本；`--all` 读当前检出的版本。现有合法条目只剩 VAB 段落号两条（`private-ip`，限定文件与号码）。
  - 问题 7（hook 覆盖）：新增 `pre-merge-commit`（`--staged`），自动生成的合并提交也检查合入的内容。安装目录改为 `git rev-parse --git-path hooks`：默认是 git 公共目录，已配置 `core.hooksPath` 时用配置的目录，脚本不改这项配置。安装后用 `git rev-parse --git-path hooks/<名字>` 自检三个 hook 都可执行。
- `Docs: AGENTS.md 个人信息一节按审核修正（review124-1）`（PROGRESS 1306）：改为三个 hook、Git 实际使用的 hooks 目录、main 更新脚本或放行清单后重跑安装脚本刷新副本、本机拒绝清单的位置与"不能放行、不进仓库或 CI（包括哈希）"、作者与提交者身份和 PR 标题正文评论同样不得含个人信息（hook 不查，提交者与审核者核对）、放行清单新格式、真实个人信息不能用放行清单豁免。
- `Docs: 任务 124 审核修正报告（review124-1）`（PROGRESS 1307）：本节。

### 2. 怎么验证的（命令 + 结果）

- 先写回归测试：用审核给的合成输入（`fixture.invalid` 域名的邮箱、`++ sample` 开头的新文件、`İ` 前缀的拒绝词、`threshold=…`、`10.999.44.555` 等）写成 `scripts/check-sensitive.test.mjs`，共 22 项。把测试指向第一版脚本（`git show 0368d27c:scripts/check-sensitive.mjs`）运行：18 项失败，4 项通过（原有的邮箱、内网 IP、拒绝清单用例，以及只调用新 `findHits` 的长行用例）。修正后 `node --test scripts/` 22 项全部通过。测试里的 git 设置都用 `GIT_CONFIG_COUNT` 环境变量传入，没有写任何 git 配置文件。
- `sh scripts/install-git-hooks.sh`：重新运行，退出码 0。共享 hooks 目录里有 `pre-commit`、`pre-merge-commit`、`commit-msg`（都可执行），检查脚本副本与工作区版本逐字节相同。`git config --get core.hooksPath` 没有返回值（未配置）。
- 在临时 worktree 与临时分支（验证后已删除，主仓库与本分支不受影响）里用已安装的 hook 实测四种情形：

  | 情形 | 拦截（退出码 1） | 放行（退出码 0） |
  |---|---|---|
  | 普通提交 | 新文件含虚构本机路径 → `t1.md:1 local-path` | 干净文件 |
  | `-m` 提交 | 第二段为 `# <虚构邮箱>`（`-m` 会保留）→ `commit-message:3 email` | `# just a note` |
  | 重命名提交 | 把 `policy-sources/` 里含虚构邮箱的文件 `git mv` 出来 → `moved.txt:1 email` | 重命名干净文件 |
  | 自动合并提交 | `git merge --no-ff` 合入含虚构邮箱的分支 → `pre-merge-commit` 报 `side.md:1 email` | 合入干净分支 |

  合并分支是用 `git commit-tree` 造的，没有用 `--no-verify`。
- 单测另覆盖：linked worktree 里的提交被拦；设置 `core.hooksPath` 时 hook 装进配置的目录且生效；已有非本脚本生成的 `pre-merge-commit` 时安装脚本退出码 1、原 hook 不变。
- `node scripts/check-sensitive.mjs --all`：退出码 1。清除前还剩 286 处命中，分布在 35 个文件，全部是本机路径与拒绝清单两类（第一版里临时放行的那些内容；新规则在同一行上多报了几处）。没有误报。
- 完整验收：`VITEST_MAX_WORKERS=2 pnpm lint && pnpm typecheck && pnpm test && pnpm build` → GATE EXIT 0（error-report 2、policy-data 23、engine 6131 通过 1 跳过、game 1382、web 1125、脚本 22；web 构建 70 个静态页面）。

### 3. 没做或没验证的

- 现有 286 处命中没有清除（统筹决定：任务 119 合入 main、本分支合入 main 后，由 Fable 在本分支运行清除脚本）。在那之前，本分支的 `--all` 和 CI 的 `check` 都会失败，这是预期结果。
- 用编辑器提交时，无法知道是否带了 `-v`，也无法知道命令行上的 `--cleanup=` 选项：编辑器提交一律在剪刀线处截断；命令行显式 `--cleanup` 的情形没有覆盖（`commit.cleanup` 配置有覆盖）。
- CI 新步骤还没在 GitHub 上实跑；没有装 node 的环境里 hook 的报错分支没有实测。

### 4. 发现与建议（范围外，不实现）

- 风险（CI 没有拒绝清单）：保持现状。不把个人标识以任何形式（包括哈希）放进公开仓库或 CI。CI 只检查当前快照，不检查"先引入后删除"的中间提交和逐条 commit message；单独出现的姓名、用户名或个人域名在 CI 上抓不到，只靠本机 hook 和审核。
- `--all` 现在约 10 秒（第一版约 3 秒），主要花在跨行与 URL 解码的二次扫描上；CI 上可以接受，暂不优化。

## 审核修正（review124-2）

Codex gpt-6.2-sol 第二轮审核判"需要修改"。Fable 已在本分支做了两个提交：清除 31 个文档里的本机路径与个人标识，删去问题 1 的两行本机网络信息。本节处理其余各条。诊断格式、合并检查、留言检查以本节为准。

### 1. 做了什么（按 commit 列）

- `Fix: 敏感信息检查按第二轮审核修正（review124-2）`（PROGRESS 1360）
  - 问题 1（规则）：
    - 新增"本机代理 / 本地代理 / local proxy / 代理端口 / proxy port / socks port / http(s)_proxy / all_proxy + 端口号"（规则 `local-port`）。
    - 新增 `local-network`：内网段片段（两到三段数字，可带 `x`、`*` 或 CIDR）前后 20 个字符内有 DNS、resolver、nameserver、fake-ip、Tailscale、tailnet、subnet、网段、子网、解析等词时命中。
    - 第一版"代理 + 任意数字"在仓库里误报了"代理人代办（§ 80）"等 6 处，已收窄为上面的写法。
  - 问题 2：诊断只输出 `脱敏文件名:行号 规则名`（拒绝清单为"拒绝清单第 N 项"），删掉了片段裁剪与打码代码。文件名里的命中换成 `***`；只在解码变体里才命中时，整个文件名末段换成 `***`。
  - 问题 3（合并）：
    - 父提交 = HEAD 加上 `MERGE_HEAD` 里的各行。对每个父提交分别跑 `git diff-index --cached --raw -z -M`（沿用重命名映射），只看对每个父提交都有变化的路径。新增行按合并结果的行号取交集；文件名只在对每个父提交都是新增、复制或重命名时检查。
    - 冲突解决后的 `pre-commit` 能读到 `MERGE_HEAD`。自动合并时 `pre-merge-commit` 阶段还没有 `MERGE_HEAD`（在本机 Git 2.54 上实测：`pre-merge-commit` 读不到，`commit-msg` 读得到），所以 `pre-merge-commit` 改跑 `--pre-merge`：没有 `MERGE_HEAD` 就直接放行，由 `commit-msg` 在提交落盘前做双父扫描。
  - 问题 4（留言）：只去掉能确认会被 Git 删除的部分，也就是用编辑器提交时 Git 自己写入的 `-v` / scissors 区块。判定条件是剪刀线后紧跟两行同前缀的说明，再往下是 diff、注释或结尾。其余内容，包括所有 `#` 注释行和手打的剪刀线以下的内容，一律检查。不再读 `commit.cleanup` 和 `core.commentChar`。代价是：用编辑器、按默认 `strip` 清理时，写在注释行里的敏感内容也会被拦（宁可多查）。
  - 问题 5：跨行命中对新 blob 与每个父提交的旧 blob 各算一遍，用（规则、内容）多重集合比较，取"对每个父提交都新增"的命中。删掉中间行、调整行序产生的新相邻都能查到；已有的跨行命中不重复报。
  - 问题 6：
    - 文件名与正文共用同一套解码变体检查。
    - 二进制判定改为看内容：PNG、JPEG、GIF、RIFF（WAV / WebP / AVI）、Ogg、FLAC、ID3、PDF、ZIP、gzip、WOFF / WOFF2、TTF / OTF、wasm、ICO、7z、ftyp（MP4 / AVIF / HEIC）的文件头跳过内容。其余先按 BOM / UTF-16 / UTF-8 解码，解不出来报 `unscannable`。不再看扩展名，纯文本存成 `.png` 也会检查。
  - 问题 7：
    - `git@host:路径` 形式的 SSH 远端不算邮箱；`git@host` 后面不是 `:路径` 时仍算。
    - `/Users/<名字>`、`/home/<名字>` 在行尾或空白、引号、括号前结束时也命中；名字首字符不能是空白，避免把"`/Users/ 目录`"这类说明当成路径。
    - 国际号码（`+国家码` 后 7–13 位）需要前 24 个字符内有电话语境词。
    - 新增联系方式字段规则：`phone`、`mobile`、`contact`、`tel`、`fax`、`wechat`、`whatsapp`（可带前缀与 `_no` / `_number` 后缀，也认 camelCase 写法）赋值为 7 位以上数字。`contact` 也加进了手机号的语境词。
  - 风险（相对 `core.hooksPath`）：安装脚本只读查询 `core.hooksPath`，是相对路径时报错退出并说明原因，不安装。绝对路径与未配置时照常安装。
  - 对抗性自测后补的规则：
    - 解码变体在 URL 解码之外，加上二次 URL 编码、HTML 字符引用（`&#64;`、`&#x40;`、`&commat;`）、`[at]` / `[dot]`、NFKC（全角字母数字与全角 `＠`）、去掉零宽字符与软连字符。
    - 新增 `Bearer` 令牌、IPv6 ULA / link-local（`fdxx:`、`fe80:`）、基准测试保留网段（RFC 2544）、IPv4 前导零。
    - 手机号允许点分。
  - 放行清单加一条：`local-path`、`docs/tasks/reports/121-docs.md`、`^\/private\/tmp\/$`（任务 121 报告里引用的 grep 模式本身）。合入 main 后清除脚本会改掉那一行，届时删除。
- `Docs: 修正清除占位后失效的文档链接（review124-2）`（PROGRESS 1361）
  - 用脚本检查全部 Markdown 的链接目标：含 `<repo>` 的 4 个（10.2、11.1、12.0a 报告）改为仓库内相对路径；`docs/research/2026-11-16-design-review-3.md` 里从文档目录解析不到的 8 个 `apps/…` / `docs/…` 链接改为 `../../…`。
  - 其中 `apps/web/app/game/game.module.css` 与 `art.ts` 已迁到 `apps/web/app/uk/game/`，链接指向新位置，并去掉了已失效的行号锚点。
  - 全仓库不再有链接目标含 `<repo>`、`<scratchpad>`、`<tmp>`；清除提交涉及的文档里也没有解析不到的相对链接了。
- `Docs: AGENTS.md 补充合并检查与 hooksPath 说明（review124-2）`（PROGRESS 1362）：写明相对 `core.hooksPath` 会报错，合并只查对每个父提交都新增的内容，自动合并在 `commit-msg` 检查，诊断不输出命中内容。
- `Docs: 任务 124 第二轮审核修正报告（review124-2）`（PROGRESS 1363）：本节。

### 2. 怎么验证的（命令 + 结果）

- **回归测试**：先按审核给的合成输入写测试，`node --test scripts/` 共 26 项。把测试指向上一版脚本（`git show a3148b5f:scripts/check-sensitive.mjs`）运行：23 项失败。修正后 26 项全部通过。新增测试包括：
  - 诊断格式断言：每行只能是"文件:行号 规则"。
  - 两个泄露复现：同一行 URL 编码邮箱加内网 IP；IP 加跨行邮箱。
  - 7,000 个密集短命中的 56k 字符长行，300 ms 内扫完。
  - 重排行 / 删中间行产生的跨行邮箱。
  - 文件名 URL 编码。
  - 纯文本 `.png`、真 PNG 头存成 `.dat`。
  - 编辑器模式下 `#` 行与手打剪刀线仍检查，Git 写入的 `-v` 区块不检查。
  - 合并：第二父已有内容与重命名通过；冲突解决新增内容被拦，干净解决通过；`--no-commit` 合并后 `--message` 与 `--pre-merge` 都能查到新文件。
  - 绝对、相对 `core.hooksPath`。
  - SSH 远端、`hotel = 1234567`、`threshold=…`、`100.100 元`、"代理人代办（§ 80）"、大额金额 `+10 000 000 元`、`DNS TTL 300 秒` 等不误报。
- **刷新 hook**：重新运行 `sh scripts/install-git-hooks.sh`，退出码 0。共享 hooks 目录里的脚本与放行清单副本和工作区逐字节相同；`pre-merge-commit` 调 `--pre-merge`。`core.hooksPath` 未配置。
- **在临时 worktree 与临时分支实测五种情形**（验证后已删除）。父提交里"已有内容"用 `git commit-tree` 造，没有用 `--no-verify`。

  | 情形 | 拦截（退出码 1） | 放行（退出码 0） |
  |---|---|---|
  | 普通提交 | 虚构本机路径 → `t1.md:1 local-path` | 干净文件 |
  | `-m` 提交 | `# <虚构邮箱>` → `commit-message:3 email` | `# just a note` |
  | 重命名提交 | 含虚构邮箱的文件移出 `policy-sources/` → `moved.txt:1 email` | 重命名干净文件 |
  | 自动合并 | （自动合并的内容都来自父提交，不会新增） | 合入第二父已有虚构邮箱的分支 |
  | 有冲突的合并 | 解决冲突时写入虚构邮箱 → `conf.md:1 email` | 干净解决后提交 |

  另外，在同一临时 worktree 里把 `origin/main` 合入本分支（冲突文件取 `origin/main` 版本）后跑 `--staged`，退出码 0：审核复现的"父提交已有路径被当作新增"不再发生。

- **对抗性自测**（合成值，结果"拦下"/"漏过"）：
  - 拦下：
    - 邮箱：大写邮箱、全角 `＠`、`&#64;`、`&#x40;`、零宽字符插入、`%40`、二次编码 `%2540`、跨行、`[at] / [dot]` 混淆、`mailto:`、`Signed-off-by` 尾注。
    - 本机路径：行尾无斜杠的 Mac 路径、含空格的 Mac 路径、Linux 路径、小写 Windows 路径、JSON 转义的 Windows 路径、正斜杠 Windows 路径、URL 编码路径、大写 file 协议前缀、临时目录。
    - 网络：内网 IP、前导零 IP、CIDR、IPv6 ULA、IPv6 link-local、DNS 网段片段、中文与英文的本机代理端口、`localhost:端口`、`[::1]:端口`。
    - 电话：空格分隔、点分、全角数字的手机号，带语境的国际电话，联系方式字段。
    - 凭据：GitHub 令牌、Bearer 令牌、无引号 key、短 JWT、OpenSSH 私钥块。
    - 拒绝词：大写、零宽拆分、全角、跨行、URL 编码，以及文件名含拒绝词。
    - 所有诊断里都没有出现命中内容或拒绝词。
  - 漏过（取舍，不修）：
    - Base64 编码的邮箱，字符串拼接的邮箱：本测试文件的夹具就靠拼接，属于有意为之。
    - `~/` 开头的路径：不含用户名。
    - 赋值位置、又没有电话语境的 11 位号码：为了不误拦参数文件里的长数值。
    - 没有电话语境的 `+国家码` 号码：为了不误拦以加号开头、空格分组的大额金额。
- **`node scripts/check-sensitive.mjs --all`**：退出码 1，只剩 `apps/error-report`、`apps/web` 的 5 处拒绝清单命中。这 5 处由任务 119 在 main 上处理，本分支合入 main 后消失。没有误报。
- **完整验收**：`VITEST_MAX_WORKERS=2 pnpm lint && pnpm typecheck && pnpm test && pnpm build` → GATE EXIT 0（error-report 2、policy-data 23、engine 6131 通过 1 跳过、game 1382、web 1125、脚本 26；web 构建 70 个静态页面）。

### 3. 没做或没验证的

- `--all` 与 CI 的 `check` 在本分支仍会失败（5 处 `apps/` 拒绝清单命中，等任务 119 合入 main、本分支合入 main 后消失）。
- `Base64`、字符串拼接、没有语境的国际号码与赋值位置的手机号不拦（见自测清单）。
- 文件头魔数列表之外的二进制格式会报 `unscannable` 并被拦；仓库当前只有 png、jpg、ogg 三种二进制，全部识别。
- 没有在 GitHub 上实跑 CI。

### 4. 发现与建议（范围外，不实现）

- 风险（长行耗时）：诊断不再建整行掩码，56k 字符、7,000 个命中的行在单测里 300 ms 内扫完；`--all` 约 17 秒（多了跨行与解码变体的扫描），对 CI 可以接受。
- 风险（CI 只查候选快照）：保持现状。CI 不查中间提交与逐条留言，也没有拒绝清单；不把个人标识以任何形式（包括哈希）放进仓库或 CI。单独出现的姓名、用户名或个人域名靠本机 hook 和审核。
- 放行清单里任务 121 那一条，在合入 main、清除脚本改掉那一行后删除。

## 审核修正（review124-3）

Codex gpt-6.2-sol 第三轮确认上一轮修正都成立，另提 5 个小问题与 3 条风险。本轮是最后一轮修正，每条都有回归测试。

### 1. 做了什么（按 commit 列）

- `Fix: 敏感信息检查按第三轮审核修正（review124-3）`（PROGRESS 1364）
  - 问题 1：诊断里的文件名按路径段遮蔽。任何一段（原文或解码变体）有命中，就把整段换成 `***`；命中只在跨段时出现，就把整条路径换成 `***`。父目录里的编码邮箱不再出现在诊断里。
  - 问题 2：提交留言按 Git 实际保存的正文检查。
    - 来源判断：Git 在没用编辑器时给 hook 设 `GIT_EDITOR=:`（`-m`、`-F`），用了编辑器时不设。
    - 清理模式：取 `commit.cleanup` 配置；没配置时，用编辑器按 `strip`，不用编辑器按 `whitespace`。
    - `strip`：按 `core.commentChar`（或 `core.commentString`）去掉注释行，与 `git stripspace --strip-comments` 的语义一致；用编辑器时再去掉 Git 为 `commit -v` 写入的区块。
    - `scissors`：用编辑器时从剪刀线起截断，注释保留。
    - `whitespace`、`verbatim`：全部检查。
    - 所以默认编辑器提交模板里的状态注释（例如删除文件时的 `deleted:` 行）不再误拦；`-m` 提交里的 `#` 行仍然检查。
    - 命令行上的 `--cleanup=` 选项 hook 看不到，以配置和默认值为准。
  - 问题 3：`ssh://user@host[:port]/path`（也认 `git+ssh://`、`ssh+git://`）、`user@host:path`、`user@host:/path` 不算邮箱；`user@host` 后面跟空格或句末时仍算。
  - 问题 4：联系方式字段的号码允许以括号区号开头。
  - 问题 5：
    - 新增 `proxy` 规则：`HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY`、`FTP_PROXY`、`SOCKS(5)_PROXY` 赋任何值都命中，大小写不限；`NO_PROXY` 不算。原来 `local-port` 里的 `http(s)_proxy` / `all_proxy` 关键词移到这条规则。
    - 完整的链路本地 IPv4（169.254/16）计入 `private-ip`。`--all` 仍为 0 命中，没有新增放行条目。
  - 风险第 3 条：测试夹具里的合成邮箱统一改用 `.invalid` 域名；合成手机号改为除号段前缀外全是 0 的写法，并用字符串拼接构造，英国号码用 Ofcom 留给影视剧的号段。
- `Docs: 任务 124 第三轮审核修正报告（review124-3）`（PROGRESS 1365）：本节。

### 2. 怎么验证的（命令 + 结果）

- 先按审核的复现输入写回归测试，在旧实现上运行：6 项失败（误报、手机号、链路本地 IP、代理、留言、父目录遮蔽）。修正后 `node --test scripts/` 28 项全部通过。
- 新增或改写的用例：
  - 路径段遮蔽：编码与未编码的邮箱目录名，断言输出里没有 `audit`、`%40`、`fixture`。
  - 留言：
    - `-m` 时 `#` 行被拦；`-m` 加 `commit.cleanup=strip` 时放行。
    - 编辑器默认模式下状态注释放行；同一段内容在 `-m`、`whitespace`、`verbatim` 下被拦。
    - `core.commentChar=;` 时 `;` 行放行、`#` 行被拦。
    - 手打剪刀线以下的正文被拦；`commit -v` 区块放行。
    - `scissors` 模式截断但保留注释。
  - 三种 SSH 写法与 `NO_PROXY` 不误报。
  - 括号区号、四种代理变量、完整链路本地 IPv4 命中。
- `node scripts/check-sensitive.mjs --all`：退出码 0。
- `sh scripts/install-git-hooks.sh`：退出码 0，共享 hooks 目录里的脚本与放行清单副本和工作区逐字节相同。
- `pnpm lint`：退出码 0。按要求没有重跑完整验收（脚本改动不影响其他包）。
- 对抗性自测清单重跑：结果与上一轮相同，漏过的只有已说明的五项取舍；输出无泄露。

### 3. 没做或没验证的

- 命令行 `--cleanup=` 选项无法从 hook 得知，以 `commit.cleanup` 配置和默认值为准。
- 没有重跑完整验收与 GitHub CI。

### 4. 发现与建议（范围外，不实现）

- 风险（剪刀线靠文本形状推断）：用编辑器、按 `strip` 清理时，如果正文恰好手写出"剪刀线 + 两行注释 + 空行"的布局，其后正文会被当作 `commit -v` 区块跳过，而 Git 会保留它。需要特定的多行布局，保持现状。
- 风险（跨行与解码没有组合）：URL 编码的邮箱前半段与后半段分居相邻两行时不会命中，需要编码与换行同时出现，保持现状。
