# 任务 209 报告：“我的进度”页（只存在本机）

分支 `fable/209-progress-page`（从 origin/main `0178847d` 建）。没有新增政策数字、日期或来源；各国问卷、结果页、分享格式、读取规则与评估结果不变。页面只重新组织引擎已经给出的结果。

## 1. 做了什么（按逻辑改动列；提交由统筹完成）

### 新页面 `/progress`（PROGRESS 3030）

- `apps/web/lib/progress.ts`：
  - `progressModule(id)`：12 国模块的对照表。
  - `loadProgress(locale)`：按 `siteCountries` 顺序对每国调用 `readPageResult(country, locale)`（与结果页读取本机草稿的方式相同，含日本按设备日期重算），只收有结果的已完成草稿；没有结果且 `draftStorage(country).rejected` 的国家记入 `rejected`，草稿不读取、不改写。每国读一次备注键，读不出时 `available = false`。
  - 摘要：`summarize(result)` 取 `policyAsOf` 与每条路径的栏目 id、`id`、状态、`earliestDate`、`timeEarliestDate`、`travelDate`；`compareSummaries` 只比较这些字段（按“栏目 id + 路径 id”对应），得出政策核对日期、状态、三种日期的变化与新增/消失的路径。第一次打开（没有已确认摘要）直接存下当前摘要、不显示变化；`acknowledgeChanges` 把当前摘要存为已确认摘要。
  - `progressTimeline`：每栏每条路径的日期按先后排列。递交（或出行）日期沿用结果页的 `pathwayDate`（有 `travelDate` 时用出境日或返日期限，`travelDate === null` 时不显示，否则按该国 `earliestLabel` 说明 `earliestDate`），另加 `timeEarliestDate`（文案沿用 `country.timeDate`）；没有任何日期的路径单列。路径名称：多栏结果前加栏目标题，与路径标题相同时只写一次。
  - `progressChecks`：`kind === 'budget'` 的检查项；状态为 UNKNOWN 且适用（`applicable !== false`，与结果页分组一致）的检查项数量；各路径 `pendingDetails` 去重。
  - `daysFrom`：设备日期到某日的整天数。
  - 新 localStorage 键：`<id>-immigration-progress-note-v1`（备注）、`<id>-immigration-progress-summary-v1`（已确认摘要）。
- `apps/web/components/progress-page.tsx`：`ProgressPage`（在浏览器里读取，语言切换时重算；备注输入即保存）与纯展示的 `ProgressView`。
  - 卡片：国名（`h2`）；有变化时紧接着列出“自上次确认以来的变化”与“知道了”按钮；“按模拟日期 X 计算 · 政策核对截至：`policyAsOf`”；“查看结果”“修改输入”链到该国结果页与问卷（不带分享链接，`aria-label` 带国名）。
  - 时间线：每项为日期、日期说明、路径名称、状态徽标（文案为结果页的 `pathwayTitle`，配色用结果页的 `success`/`failure`/`unknown` 样式加 `badge`）、“还有/已过 N 天”；无日期的路径列在“暂无日期”一行。结果需专业复核（`shortCircuit`）时另显示引擎给出的说明。
  - 余量与待确认：预算类检查项原样显示标题与说明；无法确定的检查项数量；待定细节编号链到该国政策依据页 `#rules-heading`。
  - 备注：带标签与提示的多行文本框；存储不可用时禁用，并在页顶显示现有提示 `form.storageUnavailable`。
  - 被拒收的草稿：显示现有提示 `result.draftUnreadable`，前加国名。
  - 空状态：说明本页汇总各国问卷保存的草稿，列出 12 国“开始模拟”链接（链到各国问卷）。
  - 页底隐私说明。
- `apps/web/app/progress/page.tsx`：服务端页面与 metadata。
- 文案（中英文）：`site.progress`、`hub.progress`、`progress.intro`、`progress.simulatedOn`、`progress.viewResultAria`、`progress.editAria`、`progress.timeline`、`progress.daysLeft`、`progress.daysAgo`、`progress.noDate`、`progress.checksTitle`、`progress.unknownChecks`、`progress.note`、`progress.noteHint`、`progress.changesTitle`、`progress.acknowledge`、`progress.change.policy`、`progress.change.status`、`progress.change.date`、`progress.change.added`、`progress.change.removed`、`progress.emptyTitle`、`progress.empty`、`progress.startAria`、`progress.privacyTitle`、`progress.privacy`。复用的现有键：`form.results`（查看结果）、`result.edit`、`home.start`、`policy.asOf`、`pilot.pending`、`result.loading`、`result.draftUnreadable`、`form.storageUnavailable`、`country.timeDate`、`country.departure`/`country.returnDeadline` 与各国 `earliestLabel`。
- `apps/web/app/site.module.css`：`progressCard`、`progressTimeline`、`progressNoteLabel`、`progressNote`。

### 导航与页面清单（PROGRESS 3031）

- `components/site-shell.tsx`：页头导航在“政策依据”“方法说明”后加“我的进度”（`/progress`），所有非游戏页面都显示（游戏页本来就没有导航）。
- `lib/site-countries.ts`：`sitePagePaths` 加 `/progress`，离线页清单与站点地图随之包含。
- `app/hub-content.tsx`：首页“开始之前”一节加一行入口链接。
- `app/site.module.css`：页头多一个链接后，441–540px 宽度单行放不下（估算中文约 272px、英文约 305px，可用约 261px），把“品牌与语言一行、链接另起一行”的断点由 440px 改为 540px。

### 测试（PROGRESS 3032）

- `apps/web/test/progress-page.test.tsx`：
  - 英国、日本、美国各一份已完成草稿（构造方式同 `share-backup.test.tsx`），中英文：卡片按站点顺序、国名、模拟日期与核对日期、两个链接且不带分享链接、时间线日期与 `progressTimeline` 一致且升序、每项的路径名、状态文案与“还有/已过 N 天”、预算项、无法确定数量、PD 链接、备注框可用。
  - 构造的两栏结果，中英文逐字断言时间线三项的顺序与内容（出行日期、时间条件日期、递交日期）、“暂无日期”一行、余量列表、不适用的 UNKNOWN 不计数、PD 链接。
  - 日本草稿被拒收：不出卡片、显示现有提示、存储原样保留、不写摘要。
  - 空状态（只开始未完成的草稿也不显示）：说明与 12 国链接；英文页无中文字符与全角标点。
  - 备注：保存后重读仍在，不出现在 `encodeDraft` 输出、草稿与情景里。
  - 存储不可用：备注禁用、显示现有提示。
  - 摘要：首次打开存下且不显示变化；改动已确认摘要的政策核对日期、第一条路径的状态与日期后列出三条变化（文案逐字断言），不确认再打开仍显示；“知道了”（`acknowledgeChanges`）后消失。
  - 页头在首页、国家页、结果页、方法说明页、本页都链到 `/progress`；首页入口；离线页清单、站点地图、metadata；加载前显示标题与读取提示。
- `apps/e2e/tests/progress.spec.ts`：写入一份英国已完成草稿后打开 `/progress`，看到英国卡片、时间线、“查看结果”链接与可编辑的备注框，无 serious/critical 的 axe 问题。`a11y.spec.ts` 与离线用例按 `sitePagePaths` 遍历，会自动带上 `/progress` 的空状态。

## 2. 怎么验证的

由统筹运行门禁（build、typecheck、lint、test、e2e）。实现时没有构建或运行测试。

## 3. 没做或没验证的

- 没有构建、运行单测或 e2e，也没有在浏览器里看过页面与手机布局；以上断言（包括英国、日本、美国真实草稿是否产生日期、预算项）未经运行确认。
- “点‘知道了’后消失”在单测里通过调用按钮所用的 `acknowledgeChanges` 后重读验证，没有模拟点击。
- 时间线里递交或出行日期按结果页 `pathwayDate` 的规则取：`travelDate === null`（如美国已完成返程）时不列 `earliestDate`，与结果页一致；摘要里仍比较这三个原始字段。
- 不做账号、后端、通知、提醒、分享或日记；其他页面不显示进度。

## 4. 发现与建议（范围外，不实现）

- 页头多了一个链接，`site.spec.ts` 的桌面截图 `home.png`、`simulate-step-1.png` 的页头会变化，CI 比对可能超出 1% 阈值，需要按 `e2e-baselines.yml` 重新生成基线。
- `/progress` 一次导入 12 国模块，页面脚本会比单个国家页大，可在门禁的构建输出里留意体积。
- 页面没有沿用结果页的“设备日期跨过午夜时重算”（日本结果依赖设备日期）；页面重新打开或切换语言时会重算。
