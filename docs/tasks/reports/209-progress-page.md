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

统筹在 401a7394 前运行完整门禁（lint、typecheck、test、web build 退出码 0，网页测试 4,918 项），e2e 243 项通过。审核修正（review209-1）后统筹再次运行门禁通过并提交 3197bb90，e2e 243 项通过。实现者本人没有构建或运行测试，门禁与 e2e 均由统筹运行。

## 3. 没做或没验证的

- 门禁与 e2e 由统筹运行（见第 2 节）；实现者没有在浏览器里看过页面与手机布局。
- 已消失路径的名称按保存摘要时的界面语言显示（review209-2 风险 1）：在一种语言下确认摘要、路径随后消失、再用另一种语言打开时，“不再出现在结果中”一条的路径名是先前语言的名称，点“知道了”后消失。统筹决定不改：要保存两种语言的名称，就得在每次打开页面时把 12 国各多算一遍，代价大于这个跨语言且路径消失的少见情形。
- “点‘知道了’后消失”在单测里通过调用按钮所用的 `acknowledgeChanges` 后重读验证；写入失败时的点击与输入见“审核修正（review209-2）”。
- 时间线里递交或出行日期按结果页 `pathwayDate` 的规则取：`travelDate === null`（如美国已完成返程）时不列 `earliestDate`，与结果页一致；摘要里仍比较这三个原始字段（审核修正后改为只比较页面显示的日期，见下节）。
- 不做账号、后端、通知、提醒、分享或日记；其他页面不显示进度。

## 4. 发现与建议（范围外，不实现）

- 页头多了一个链接，`site.spec.ts` 的桌面截图 `home.png`、`simulate-step-1.png` 的页头会变化，CI 比对可能超出 1% 阈值，需要按 `e2e-baselines.yml` 重新生成基线。
- `/progress` 一次导入 12 国模块，页面脚本会比单个国家页大，可在门禁的构建输出里留意体积。
- 页面没有沿用结果页的“设备日期跨过午夜时重算”（日本结果依赖设备日期）；页面重新打开或切换语言时会重算。

## 审核修正（review209-1）

按统筹决定修掉审核列出的风险 1–7 与建议 1–3（风险 8 为门禁说明，由统筹处理）。未构建、未运行测试、未提交，由统筹运行门禁并提交。没有新增政策数字、日期或来源。

### 改动（PROGRESS 3034–3037）

1. **余量项（风险 1、3）**：`progressChecks` 只收 `kind === 'budget'` 且 `applicable !== false` 的项；每项写成“路径名：**标题**”，路径名与时间线同一取法（`pathwayName`，多栏含栏目标题）；有 `check.fee` 时写出金额。金额写法原在 `result-view.tsx` 的 `RuleGroups` 里，抽成导出组件 `CheckFee({ fee })`，结果页改为 `{rule.fee && <CheckFee fee={rule.fee} />}`，输出的 HTML 与原来逐字相同；本页复用它，没有另写格式。
2. **待定细节（风险 2）**：PD 取每条路径的 `pendingDetails` 与该路径各检查项 `pendingDetails` 的并集，用 `Set` 去重并保持出现顺序。英国（PD 只挂在检查项上）因此显示 PD。
3. **待确认计数（风险 4 第二点）**：与结果页“还缺什么”（`GapSummary`）同一口径——只在结果页会列出缺口的路径上计数（状态不是需专业复核、未生效、不适用、可能符合、已满足），复用 `lib/gap-summary.ts` 的 `gapRules`（按 `decidedBy` 与 `kind` 取缺口），取其中状态为 UNKNOWN 的条件；同一路径 id + 检查 id 跨栏只计一次。文案改为“待确认的条件 N 项”（`progress.toConfirm`，英文 “N requirement(s) still to be confirmed”），删去 `progress.unknownChecks`。`GapSummary` 里“哪些路径列缺口”的状态判断写在组件内部、且不在授权文件内，本页在 `lib/progress.ts` 按同样的状态列表写了一份。
4. **核对日期（风险 4 第一点）**：`PolicyStatus` 的判断抽成导出函数 `policyCheckDates(policy, result, asOf)`（`PolicyStatus` 改用它，渲染不变）。卡片按本结果显示的规则集写核对日期：日期相同写一行“政策核对截至 日期”，不同则逐个写“政策核对截至 日期 · 规则集标题”，与结果页相同。摘要的 `policy` 改存 `{ ruleSetId: asOf }`（显示的日期），比较时按规则集逐个比较（两边都有的规则集），提示写成“规则集标题：政策核对日期从 X 变为 Y”。
5. **页面显示的日期（风险 5、风险 6 第二、三点，建议 3）**：新增 `shownDates`，取结果页实际显示的日期与文案键——主日期按 `pathwayDate`（`travelDate === null` 时没有；结果页在没有 `earliestDate` 时以 `pathwayCompletionDate` 代替主日期，这里同样处理），结果页“还缺什么”列出的 `pathwayCompletionDate`（`result.completion`），`timeEarliestDate`（`country.timeDate`），`publicFundsReassessmentDate`（`result.reassessment`）。时间线与摘要都用它：摘要每条路径存这些 `{ label, date }`，比较时按文案键逐个比较日期，所以日期变化和种类变化（如出境日改为返日期限）都会提示；美国已完成返程时摘要里没有主日期，改模拟日期不再误报。同一路径同一天的多个日期合并为一项，列出各自说明（用 `punct` 的顿号/逗号连接）。
6. **消失的路径（风险 6 第一点）**：摘要每条路径另存保存时的显示名 `name`（只用于显示，不参与比较），消失的路径用它，不再显示内部 ID。新增与状态、日期变化也直接用摘要里的当前名称。
7. **修正提示（风险 6 第四点）**：`readPageResult` 返回 `correction`（结果页第 303 行显示的同一文字）而没有结果时，本页在提示区显示“国名：修正提示 修改输入”（链到该国问卷），不再静默跳过。注意：与结果页一致，有 `incompleteResultMessage` 的 8 国（澳大利亚、西班牙、希腊、爱尔兰、葡萄牙、日本、德国、马来西亚）中尚未完成的问卷草稿也会显示“请完成问卷”类提示；英国、美国、新西兰、加拿大没有这一提示，未完成草稿仍不显示。
8. **写入失败（风险 7）**：首次存摘要失败时 `loadProgress` 把 `available` 置为 `false`；`ProgressPage` 在 `saveNote`、`acknowledgeChanges` 返回 `false` 时把页面状态改为存储不可用（显示现有 `form.storageUnavailable`，备注框禁用），“知道了”失败时保留变化列表。
9. **今天（建议 1）**：天数为 0 时显示“今天” / “today”（新键 `progress.today`）。
10. **样式（建议 2）**：`.progressNote` 加 `resize: vertical`；提示、卡片列表与空状态放进页顶的 `.narrow` 容器，与简介、页底隐私段同宽；`@media screen and (max-width: 600px)` 下 `.progressCard` 内边距 20px。

摘要格式不兼容第一版（本页未发布）：旧格式没有 `policy` 字段，读取时视为没有摘要，直接存下新格式且不显示变化。

### 测试（`apps/web/test/progress-page.test.tsx`）

原有用例按新口径改写：

- 英国、美国、日本三份草稿（中英文）：核对日期改为按 `policyDates` 断言（一行或逐个规则集）；时间线断言合并后的说明列表；相对天数含“今天”；余量项断言“路径名：标题”与金额；待确认与 PD 改为不加守卫地断言“显示与否 = 数量是否大于 0”；英国明确断言 PD 非空且英国路径本身没有 `pendingDetails`（PD 来自检查项）；另断言没有修正提示。
- 构造的两栏结果（中英文）：改为六项时间线逐字断言——返日期限、时间条件日期、当天两个日期合并为一项并显示“今天”、递交日期、重评日期、满年限日期；无日期一行；余量项带路径名与金额（`CheckFee` 输出含两个金额），不适用的余量项不显示；`information` 类 UNKNOWN 不计入、跨栏同一检查只计一次（计 1）；PD 为路径与检查项并集（PD-012、PD-013）。原“不适用的 UNKNOWN 不计数”的断言按结果页口径删去（`gapRules` 不按 `applicable` 过滤）。
- 空状态：状态对象多了 `corrections: []`。
- 摘要变化（中英文）：改为修改一个规则集的核对日期、第一条路径的状态与第一个显示日期，去掉第二条路径并加一条已消失的路径；断言五条变化（政策带规则集标题、状态、日期带文案键、新增、消失的路径显示保存的名称而不是 ID），不确认再打开仍显示，“知道了”后消失。

新增：

- 马来西亚（中英文）：逐个规则集写核对日期且不出现单行写法；按规则集的政策变化提示；带 `fee` 的余量项都写出金额（断言至少有一项）。
- 美国已完成返程：两次模拟日期的结果 `travelDate` 都为 null，摘要比较没有日期变化。
- 修正提示（中英文）：澳大利亚刚开始的问卷草稿显示 `au.result.finishQuestionnaire` 与“修改输入”链接，不出卡片、不算拒收。
- 写入失败（中英文）：存储可读但拒绝写入时，首次摘要未写入，页面显示存储提示、备注框禁用，`saveNote` 与 `acknowledgeChanges` 返回 `false`。

`ProgressPage` 在写入失败与“知道了”失败时的界面状态更新（保留变化列表）没有在单测里模拟点击，只测了 `lib` 的返回值与首次写入失败的路径。

### 需要统筹在门禁里留意

- 结果页与 `PolicyStatus` 的渲染应逐字不变（`CheckFee`、`policyCheckDates` 只是抽出）：各国结果页快照、`country-about-pages.test.tsx`、`page.test.tsx` 等。
- 新单测依赖的真实结果：马来西亚上述草稿有带 `fee` 的余量项且两个规则集日期不同；美国已返程草稿 `travelDate` 为 null；英国检查项上有 PD；澳大利亚空草稿能读回并给出完成问卷提示。
- e2e 未改；`/progress` 的空状态与英国卡片的 axe 检查仍由 `a11y.spec.ts` 与 `progress.spec.ts` 覆盖。

## 审核修正（review209-2）

第 2 轮审核结论“通过”。按统筹决定修以下各项，未构建、未运行测试、未提交，由统筹运行门禁与 e2e 并提交。没有新增政策数字、日期或来源。

1. **风险 2（PD 汇总）**：`progressChecks` 汇总检查项的 `pendingDetails` 时跳过 `applicable === false` 的检查项；路径自身的 `pendingDetails` 照旧全部列出，仍去重并保持出现顺序。现有引擎不在不适用检查项上挂 PD，当前显示不变。
2. **风险 3（组件交互单测）**：`progress-page.test.tsx` 新增中英文各一组：
   - 摘要有变化时，存储改为拒绝写入后点击卡片里的“知道了”按钮（取渲染出的按钮的 `onClick` 调用）：变化列表仍在，页顶显示 `form.storageUnavailable`，备注框禁用，已确认摘要未被改写。
   - 存储改为拒绝写入后在备注框输入（调用渲染出的文本框的 `onChange`）：显示存储不可用提示，备注框禁用，备注键未写入。
   - 写法：测试文件里 mock `react` 的 `useState`/`useEffect` 与 `useTranslation`，只在测试挂载 `ProgressPage` 时由测试代答（状态存在测试里，打开页面的 effect 跑一次），其余渲染仍用 React 本身；拒绝写入沿用现有测试里让 `localStorage.setItem` 抛 `QuotaExceededError` 的写法。审核指出的“写入失败时未保存的输入仍写进组件状态”保持不变：随后文本框即被禁用并显示存储提示。
3. **建议 1（模块分层）**：纯数据函数 `policyCheckDates` 从 `components/policy-status.tsx` 移到 `lib/policy.ts`，`PolicyStatus` 与 `lib/progress.ts` 都从 `lib/policy.ts` 导入，函数体不变，行为不变。
4. **建议 2（报告）**：第 2 节补记 3197bb90 的门禁与 e2e；第 3 节删去过时的“没有构建、运行单测或 e2e”一句，改为门禁与 e2e 由统筹运行，并写入风险 1 不改的说明。
5. **风险 1（不改）**：已消失路径的名称按保存摘要时的界面语言显示，统筹决定不改，原因见第 3 节。

需要统筹留意：新增的两组交互单测在文件级 mock 了 `react` 与 `../i18n/locale`（未挂载时回落到原实现），同文件其余用例（`renderToStaticMarkup`、`SiteShell`、首页）应不受影响；`PolicyStatus` 改为从 `lib/policy.ts` 导入后渲染应逐字不变（`country-about-pages.test.tsx` 等）。

## 审核修正（review209-3）

第 3 轮审核结论为通过，没有问题项。建议 1：测试里不适用的余量检查项加占位 PD 编号 `PD-999`，待定细节链接的逐字断言因此直接覆盖过滤分支。风险 1 为统筹决定不改的既有限制（见第 3 节）。统筹另在浏览器里验收：英国卡片时间线与相对天数、待确认与 PD 链接、备注刷新后仍在，500px 宽页头两行且无横向溢出。
