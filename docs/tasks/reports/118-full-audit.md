# 任务 118：全量审计（可操作性与安全性）

审计日期：2026-11-28。审计者：Fable（Claude Fable 5.2），只读审计，未改动任何代码或线上配置。
审计对象：`origin/main` @ `4faac186`、GitHub 仓库设置、五个 workflow、两个线上地址与两个旧地址、本机工作环境。

## 结论

网站线上可用，构建可复现，发布链路的主干是稳的；没有发现泄露的密钥，也没有发现可直接利用的前端漏洞。

需要处理的问题共 19 项：高 4 项、中 7 项、低 8 项。高的四项里，三项是 2026-11-23 改名后留下的线上缺陷（隐私说明写错、错误上报失效、反馈链接指错仓库），一项是每周来源变更检查连续两周失败、没人处理。

## 发现

严重度：高＝用户可见的错误或监控失明，应尽快修；中＝有实际风险或会丢工作，本阶段内处理；低＝加固与整理。

### 高

**1. 首页隐私说明与实际不符，首页文案仍是旧范围**
- 现象：`hub.privacy` 写"其他国家的问卷在刷新页面后会重置"。实际上所有国家的草稿都存进 localStorage。
- 证据：`apps/web/i18n/zh-CN.ts:298-299`；`apps/web/lib/storage.ts` 对所有国家通用；线上打开 `/australia/simulate` 后，localStorage 立即出现 `au-immigration-draft-v1`。
- 影响：共用设备上的用户会以为非英国国家的答案不会留下。这是对用户的错误承诺。
- 同类问题：
  - `hub.intro`、`hub.badge.rules` 仍写"其他国家目前只检查时间条件"（`zh-CN.ts:283-285`），十个国家已是完整版。
  - 所有国家的"方法说明"都链到英国的 about 页（`site-shell.tsx:111,144`）。
  - `about.analyticsPrivacy` 称站点使用 Cloudflare Web Analytics（`zh-CN.ts:197-198`），但两个线上地址的 HTML 里都没有统计脚本。
- 建议：改正这几段文案（中英文）；统计要么在新 Pages 项目上开启，要么从说明里删掉。

**2. 改名后错误自动上报完全失效，线上没有任何监控信号**
- 证据：
  - 客户端 `apps/web/lib/report.ts:23-24` 的 `reportingHost` 只匹配旧域名，新域名下 `reportError` 直接返回。
  - Worker `apps/error-report/src/index.ts:1-2` 的 `allowedOrigin` 也只放行旧来源。实测：带旧来源的 POST 返回 204，带 `https://immigration-simulator.pages.dev` 的返回 403。
  - 统计脚本不存在（见第 1 项）。
- 影响：11-23 以来线上的前端错误不会被记录，也没有访问数据。出了问题只能等用户反馈，而反馈链接也是坏的（第 3 项）。
- 建议：两处都加入新域名（pages.dev 正式、staging、预览，以及 github.io 副本），重新部署 Worker，补一条覆盖域名清单的单测。

**3. 反馈链接指向旧仓库名，现在是只放跳转页的空仓库**
- 证据：`apps/web/components/site-shell.tsx:146`、`apps/web/app/uk/about/about-content.tsx:97`、`apps/web/lib/report.ts:3`（结果页"这条有误？"与错误页都用它）、`apps/web/public/game/assets/ATTRIBUTION.md:218`。目标仓库 `uk-immigration-simulator` 是 11-23 新建的跳转仓库：开着 Issues、没有 `feedback.md` 模板、目前 0 条 issue。构建产物里有 70 个文件带这个旧地址。
- 影响：用户的反馈和规则纠错会落到错误的仓库，模板也不生效。
- 建议：改为 `immigration-simulator`；把跳转仓库的 Issues 关掉。

**4. 每周来源变更检查连续两周失败，结果没人处理**
- 证据：`check-sources.yml` 最近两次定时运行都是失败。11-16 是脚本自身异常（`TypeError: Cannot read properties of undefined (reading 'split')`）；11-23 的结果是 161 未变、38 有变化、24 抓取失败、1 动态页。
  - 有变化的 38 个快照：爱尔兰 10、美国 9、澳大利亚 5、新西兰 5、葡萄牙 4、德国 3、加拿大 2。
  - 抓取失败的 24 个：德国 11、加拿大 5、葡萄牙 5、爱尔兰 2、西班牙 1。
- 影响：这个检查是发现官方政策变动的唯一机制。它持续报红又没有分诊，等于没有；38 个变化里是否有影响规则的，目前不知道。
- 另外：11-23 那次只覆盖了 224 个快照。第 20 阶段之后登记的快照有 970 个，下一次定时运行（11-30）的耗时和噪音都会成倍增加。
- 建议：先分诊这 38 个；把"抓取失败"和"内容变化"分开处理（前者告警、后者才失败）；已知的动态页单独标记。

### 中

**5. 本机开发环境的凭据范围（暂缓，细节不写入公开仓库）**
- 说明：这一项针对维护者本机的开发环境，不涉及仓库内容和线上站点。具体证据与建议已单独告知维护者；维护者决定暂缓处理（2026-11-28），留待之后再议。

**6. 公开仓库里有个人标识**
- 证据：仓库是公开的。29 个已提交文件含个人标识，共 138 处，主要是 `docs/tasks/` 里 brief 引用的本机临时目录绝对路径（102 处）和 `PROGRESS.md`；另有旧自定义域名出现在 `docs/deploy.md`、`PROGRESS.md`、`apps/error-report/` 的源码与测试，以及 `apps/web/lib/report.ts`——后者会打进线上的 JS 包。
- 已核实没有问题的部分：提交记录的作者与提交者邮箱全部是 noreply 地址；PR 正文和评论里没有这些内容；构建产物里没有本机路径，也没有 source map。
- 影响：这些标识能从仓库和线上脚本里读到。即使之后删掉，git 历史里仍然保留。
- 建议：今后的文档把临时目录写成占位符；修第 2 项时把旧域名从客户端正则里拿掉（旧域名只做跳转，不再需要上报）。是否清理历史需要你决定：这要改写已推送的历史，与本仓库的 git 约定冲突。

**7. `policy-sources/` 的再分发条件与 LICENSE 的说法不符**
- 证据：`LICENSE` 末尾写这些快照是英国皇家版权材料，按 OGL v3.0 与 Open Parliament Licence 转载。现在目录里有 978 个文件、500 MB，来自 11 个国家和欧盟，其中有非政府机构的页面，例如 ielts.org、塞万提斯学院、里斯本大学 CAPLE、make-it-in-germany.com、talentcorp.com.my、mdec.my。
- 影响：各来源的许可条件不同，有些未必允许公开转载。对公开仓库来说，这是下架请求和法律上的敞口。
- 建议：先把 LICENSE 的说明改成"各来源按其自身条款"。然后二选一：逐国核对许可；或者公开仓库只留网址、抓取日期和哈希，快照本体移到私有存储。后一种做法同时解决第 11 项的体积问题。

**8. 仓库的安全开关都没开**
- 证据：secret scanning 与 push protection 关闭（公开仓库免费）；Dependabot alerts 关闭；没有 `SECURITY.md`，私密漏洞报告关闭。
- 影响：这个仓库的提交大多由 agent 自动产生，没有任何机制拦住误提交的密钥。
- 建议：在仓库设置里打开 secret scanning、push protection 和 Dependabot alerts。这些是设置开关，不新增 CI job，不违反"不要过度工程化"。

**9. 进行中的工作容易丢**
- 证据：
  - 5 个 worktree 有未提交的文件：`105-ca-game`、`108-gr-game`、`109-ie-game`、`114-my-pages`、`31-audit`。其中两处是遗留的截图脚本 `zz-*.spec.ts`。
  - 审核记录、审核提示词、brief 和合并脚本共 800 多个文件，只存在于系统临时目录下的会话目录，重启就可能没了。PR 评论里只有各轮的摘要。
  - 10 个 PR（#92–#97、#99–#102）停在审核中途，其中 5 个与 main 冲突。
  - 按 `AGENTS.md` 的约定，Gemini 恢复后要补查由 Claude 终审合并的内容，共 7 个 PR：#82、#83、#84、#85、#89、#91、#98。目前都还没补查。
- 建议：先把未提交的改动提交到各自分支；把审核全文存进仓库或贴到对应 PR；再按顺序恢复 PR 队列和补查。

**10. 文档过期**
- `README.md` 仍是最初的脚手架说明，写着"目前只有仓库脚手架，不包含政策规则、数据表或问卷"，标题还是 UK Immigration Simulator。它是公开仓库的门面。
- `AGENTS.md` 开头是四次分工变更的流水账，看不出现在谁实现、谁审核。额度恢复后需要写明当前分工。
- `docs/deploy.md` 没有回滚步骤，也没有写明旧地址不能删除（见第 14 项）。
- `PROGRESS.md` 已是 463 KB 的单张表，有重复行号（780–782）和小数行号（如 1056.1），每个 PR 都在这里冲突。
- 根 `package.json` 的包名仍是 `uk-immigration-simulator`。

**11. 磁盘与分支**
- 证据：本机有 106 个 worktree，占 79 GB（每个都检出 500 MB 的快照，84 个带 `node_modules`，79 个带 `.next`）；磁盘已用 82%。远端 102 个分支里 90 个已合入 main。主检出目录的本地 `main` 落后 `origin/main` 557 个提交。
- 建议：清理已合并分支对应的 worktree 与远端分支，预计能收回 60 GB 以上；把本地 `main` 更新到最新。

### 低

**12. 没有安全响应头**
- 证据：pages.dev 只有 `x-content-type-options` 和 `referrer-policy`，没有 CSP、`X-Frame-Options`、`Permissions-Policy`；构建产物里没有 `_headers` 文件。GitHub Pages 不能自定义响应头。
- 评估：代码里没有找到 XSS 落点（见"已核实"），所以这是纵深防御；实际可做的是防止页面被别的网站嵌进 iframe。
- 建议：加 `apps/web/public/_headers`，至少 `X-Frame-Options: DENY` 和 `Content-Security-Policy: frame-ancestors 'none'; base-uri 'self'; object-src 'none'`。

**13. `deploy.yml` 的密钥暴露面偏大，action 用可变标签**
- 证据：`CLOUDFLARE_API_TOKEN` 和有写权限的 `GH_TOKEN` 设在 job 级 `env`，构建、Playwright 安装和冒烟测试这些步骤都能读到；所有 action 都用主版本标签（如 `pnpm/action-setup@v6`），没有固定到提交哈希。
- 建议：把两个密钥挪到实际用到它们的三个步骤上；action 是否固定哈希可以后议。

**14. 旧地址不能删，但文档里没写；也没有回滚步骤**
- 说明：浏览器按来源保存数据。旧的 Pages 项目、旧的自定义域名一旦被删除或过期，别人注册同名后可以读到老用户留在旧地址的草稿和存档，也能向旧书签投放内容。旧地址现在工作正常：301 跳转和自注销的 service worker 都已核实。
- 建议：在 `docs/deploy.md` 写明这三个旧入口必须长期保留，并补上回滚步骤（Cloudflare 后台回退，或重跑旧提交的 CI）。

**15. main 可以被并行合并打红**
- 证据：分支保护的 `strict` 为 false。11-25 两个各自通过 CI 的 PR 先后合并后，main 的 CI 失败过一次（最近 30 次里 1 次）。发布只在 main 的 CI 通过后才进行，所以线上没有受影响。
- 评估：打开 `strict` 会让每个 PR 都要先合一次 main，代价不小；个人账号的仓库用不了合并队列。可以维持现状，约定 main 一红就先修。

**16. 发布链路的几处细节**
- "Record release"步骤失败会把一次成功的发布标成失败（11-25 GitHub 故障期间出现两次）。可设为不阻断。
- 没有检查被发布的提交是不是 main 的最新提交：重跑一次旧的 CI 会把旧代码发到线上。
- 预发冒烟只有 4 条，覆盖英国游戏和站点壳，没有一条走非英国国家的问卷到结果。
- Cloudflare 与 GitHub Pages 各自发布，一边失败时两边版本会不一致（页脚有版本号可查）。

**17. 合并冲突热点**
- `sw.js` 的 `CACHE_NAME` 手工版本号（`about-page.test.tsx` 里还有一条对应断言）、`site-shell.tsx` 里写死的国家名单、`site-countries.ts`、`PROGRESS.md`。第 20 阶段的每个国家 PR 都在这四处冲突，解决冲突的脚本只在临时目录里。
- 建议：缓存名改为构建时由提交哈希生成；国家名单改读各国模块的 `scenarioLinks`；`PROGRESS.md` 按阶段拆分。

**18. 分享链接与错误页的两处细节**
- 英国的草稿解码只校验容器结构和部分枚举，其余靠问卷校验兜底；对数组长度没有上限。后果只限于打开恶意链接的那个标签页卡住或显示"没有结果"。
- 错误页预填的 issue 正文带完整的 `error.message`（`apps/web/app/error.tsx:28-35`），而 `error.privacy` 写"不包含你的输入"。错误信息理论上可能带出输入片段。

**19. 其他**
- service worker 首次访问会预缓存全站（59 个页面及其资源，约 167 项）。现在可以接受，但还有马来西亚和 9 个国家的游戏要上线，可考虑按访问过的国家缓存。
- 两个线上地址内容相同，页面没有 canonical 标记。
- `pnpm audit`：1 个中危，在 `eslint > minimatch`，只影响开发环境。

## 已核实、没有问题的部分

- **密钥**：对当前文件树和全部分支的完整历史做了凭据特征扫描（GitHub、OpenAI、AWS、Slack、Google、JWT、私钥、通用 key/secret/token 赋值），没有命中；扫描用的正则先用样例验证过能命中。仓库里只有两个 Actions secret。
- **CI 与发布**：`pull_request` 触发（不是 `pull_request_target`），外部 PR 拿不到密钥；默认令牌只读；发布由 main 上 CI 成功后的 `workflow_run` 触发；分支保护对管理员同样生效，必需检查绑定到 GitHub Actions 应用；依赖的安装脚本没有被放行。
- **依赖**：运行时依赖只有 next、react、react-dom、phaser，版本都是当前的；锁文件在 CI 里按 `--frozen-lockfile` 安装。
- **前端**：
  - 全站只有一处 `dangerouslySetInnerHTML`，内容是固定字符串的同源跳转脚本。
  - 没有 `eval`、`innerHTML`、`postMessage`。
  - 外链都带 `rel="noreferrer"`，链接地址来自固定的来源登记，没有由用户输入拼出的链接或跳转。
  - 页面不加载任何第三方脚本。
- **分享链接**：在线上用带 `<img onerror>`、`<script>`、`__proto__` 的恶意链接实测，没有脚本执行，没有原型污染，页面显示"还没有可显示的模拟结果"。
- **存档**：游戏存档只从 localStorage 读，读入时逐字段校验，没有导入功能。
- **构建与测试**：在 main 的全新 worktree 上，lint 11 秒、typecheck 25 秒、测试 291 秒（8,624 项全部通过）、构建 22 秒。main 上最近 30 次 CI 有 29 次通过。
- **线上**：两个地址都是 `4faac18`，即 main 的最新提交；59 个页面在两个地址上全部返回 200；首页、澳大利亚问卷、日本游戏、英国结果页的浏览器控制台没有报错；旧地址的 301 和自注销 service worker 正常。
- **来源可追溯**：登记了 461 个 SRC、379 个 PD；978 个快照文件全部有登记且存在；代码引用的 421 个 SRC 和 362 个 PD 都能在登记表里找到（只有一处注释写成了 `SRC-269e`）。页面显示政策核对日期，首页和结果页有免责说明。
- **素材许可**：游戏素材 79 项 CC0、1 项公有领域、1 项 OFL 字体，有 `ATTRIBUTION.md`。

## 没有审计的范围

- 11 个国家规则的逐条法律正确性。这部分由各轮审核负责，本次只核对了来源登记的完整性和测试是否通过。
- Cloudflare 后台的设置（统计是否开启、项目成员、自定义域名状态），从这里看不到。
- e2e 没有在本机重跑，采用的是 main 上 CI 的结果。
- 无障碍和性能没有做专项。

## 建议的处理顺序

1. 第 1、2、3 项合成一个小 PR：都是改名遗留，改动集中在 `report.ts`、`site-shell.tsx`、about 页、i18n 和 Worker。
2. 第 9 项：先保住进行中的工作（提交未提交的改动，保存审核记录）。
3. 第 4 项：分诊 38 个有变化的来源，再改检查脚本的失败条件。
4. 第 8 项：打开仓库的三个安全开关（需要你在 GitHub 设置里点，或授权我用 API 开）。
5. 第 5、6、7 项需要你先做决定：令牌范围、是否清理历史、快照是否移出公开仓库。
6. 其余按低优先级随相关改动一起做。
