# 任务 213 · 日本问卷迁入无头问卷状态机

来源：iOS App 多国接入的上游任务（日本）。把日本整个问卷（永住 13 条、归化 10 条、再入国 3 条、家族滞在）迁入任务 206 的无头问卷状态机，网页日本问卷页改为按状态机渲染，问卷逻辑只剩一份。App 会为"永住"和"归化"各建一个旅程模板，以 `scope` 新建草稿。不改政策数字与引擎结论，没有新增 SRC 或 PD 编号。契约见 [docs/questionnaire-machine.md](../../questionnaire-machine.md) 第 4、10 节，`docs/contracts.md` §21 指向它。

合入 main 的提交号：`6a9b0a31`（PR #81，2026-12-13 合并）。

## 当前状态

- 实现 7 个提交（`2a2266be`…`78896387`）。Claude Opus 只读审核两轮：第 1 轮"需要修改"，修正 6 个提交（`7009faf3`…`f4cceaf3`）；第 2 轮"通过"，两条建议在 `6148c451` 处理。修正后重跑新旧问卷页对照，只剩三类保留差异。
- 分支已合入 main（`e485da01`，带上任务 215、216），PR #81 已开，CI 的 `check` 与 `e2e` 通过，本机全量 e2e 243 项通过。
- agy（Gemini 4 Neon XHigh）正式审核两轮：第 1 轮"需要修改"（2 项问题、5 项风险、3 项建议），修正见文末"审核修正（review213-agy1）"；第 2 轮"通过"，只剩风险 1 项，即按统筹决定保留的 `jp.nat.nationality-loss` 不阻断（理由见契约第 10.6 节），已记入"已知限制"。之后再合入 main（`f16cf1af`，带上任务 217、218），基线无变化。再合入 main（带上任务 210 澳大利亚）时，契约里两国都新增了第 9 节：澳大利亚先合并，保留第 9 节，日本一节顺延为第 10 节，本报告与 `docs/contracts.md` 的引用随之改为第 10 节。
- 合并前又三次合入 main（任务 210 澳大利亚、214 新西兰、211 德国先合并），每次解决冲突、重算基线（均无变化）后重跑 CI。冲突在契约文档、`apps/web/lib/machine.ts`（日本的 `note` 与德国的 `month` 两种题型都保留）、两个包的子路径导出与引擎入口范围测试；契约里澳大利亚保留第 9 节，日本一节顺延为第 10 节。第三次 CI 通过后合并（`6a9b0a31`）。
- 线上核对：main 的 CI 与 Cloudflare Pages、GitHub Pages 两个部署都成功；`https://immigration-simulator.pages.dev/japan/simulate` 与 GitHub Pages 镜像的页脚都是"版本 6a9b0a3"。用 Playwright 对正式站跑日本 e2e（`E2E_BASE_URL=https://immigration-simulator.pages.dev`，`japan.spec.ts`，desktop），16 项全部通过。应用内浏览器面板拦截了站点脚本（`ERR_BLOCKED_BY_CLIENT`，面板侧限制），所以没有在面板里手动操作。

新旧页面对照与 JavaScriptCore 计时的临时脚本放在 `<scratchpad>/t213/`（`harness/`、`compare/`、`jsc/`），没有提交，临时目录可能已被系统清理。

## 1. 做了什么

### `2a2266be` `Feat: 引擎与政策参数提供日本子路径导出`

- 新增 `@uk-immigration/engine/japan`（新入口 `packages/engine/src/japan-entry.ts`，转导出包入口里的全部日本导出）与 `@uk-immigration/policy-data/japan`（新入口 `packages/policy-data/src/parameters/japan.ts`，转导出三份日本参数与 `japanImmigrationGuidance`），文件不搬家，不加 `"sideEffects": false`。
- 日本引擎模块（`japan.ts`、`japan-full*.ts`）的参数改从子路径导入，`SourceRef` 仍从包入口做类型导入；网页日本模块（草稿、字段、模块、政策、what-if、问卷页）改从两个子路径做值导入。
- 单国打包（bun，同 App 的构建方式）：以日本引擎入口单独打包只含 17 个日本与共享模块（300 KB；原经包入口为 132 个、1.22 MB），两个请求（全部路线、已持永住）的结果逐字节相同。`packages/engine/test/index.test.ts` 新增一项，沿值导入核对日本入口只到达 `japan*.ts` 与 `dates`、`pilot`、`rule`。

### `b4e07edf` `Refactor: 日本草稿规则显式传入 today，不读真实"今天"`

- 已知的三处都改为参数：`createJapanDraft(today)`、`japanDepartureStatus(draft, route, today)`（评估时用）、问卷页编辑返日时的 `recordedReturnOn`。参数一路传到上游：`clearUnconfirmedJapanDeclaration`、`japanAssessmentItineraries`、`japanCovidHistoryRows`、`japanCovidTrips`（`'assessment'` 需要；`'share'` 不需要，用重载区分）、`keepJapanRemovedAnswers`、`withJapanFilingDate`（模拟日期也改为必传）、步骤校验、`validateJapanStep`、`invalidJapanFactStep`、`restoreStoredJapanDraft`、`decodeJapanDraft`、`decodeStoredJapanDraft`。`japan-draft.ts` 不再导入 `today`。
- 逐一核实：状态机的值导入范围（契约第 10.1 节的清单）里，只有 `lib/dates.ts` 的 `today()` 读当前日期，状态机及其依赖都不调用它；引擎的 `new Date(...)` 只做日期运算（`dates.ts`、`japan.ts` 的星期计算），不读当前时间。
- 网页在调用处传 `today()`：`japanModule` 各函数、what-if、问卷页；城镇游戏的草稿改用游戏日期新建（模拟日期本来就被游戏日期覆盖，草稿不变）。
- 测试里直接调用 `withJapanFilingDate` 的 4 处补传 `today()`，断言不变。

### `24584633` `Refactor: 日本规则集元数据与政策 changelog 分开`

- 新文件 `apps/web/lib/japan-rule-sets.ts`（照 `canada-rule-sets.ts`，只依赖日本参数子路径与日本词典）：现行法栏 `jp.current-law-2026-11`（`CURRENT_LAW`）与 2027 年新法栏 `jp.pr-revocation-2027-04`（`IN_FORCE_FUTURE_VERSION`，`effectiveFrom: 2027-04-01`）。`japan-policy.ts` 引用它再加参数、条件与 changelog，`japanPolicy` 序列化后逐字节相同，政策页不变。

### `cab8471d` `Feat: 日本问卷无头状态机`

- `apps/web/lib/japan-machine.ts` 导出 `japanMachine`（`QuestionnaireMachine<JapanDraft, JapanScope>`）。原问卷页 `page.tsx` 与 `evidence-fields.tsx` 的显示条件、联动、作废与写回整体移入：基本日期与递交日（`withJapanFilingDate`）、路线勾选、家族滞在各题及其日期绑定（含 `decisionForFilingOn` 等）、行程改日作废、已返回记录（按传入的 `today`）、各路线（含再入国的 `editTravelField` 与行程共享答案）、每次编辑后的 `keepJapanRemovedAnswers`/`datedJapanAnswers`、`residenceEvidenceOn`、永住撤销栏证据日期、COVID 行程、替代值勾选、"与旧指南的起点相同"按钮；提示性文字作为 `note` 题。题目 ID 与原表单元素 ID 相同。
- 结果加工（原 `japanModule.run`：事实修正短路、假设递交日与返日说明、金额格式化、みなし出境提示）移入 `japanResult`，新法栏提示进 `resultNotes`；`japanModule.run` 调用它并传 `today()`，网页结果页、我的进度与城镇游戏照常。`run` 给出两栏的规则集状态、逐个日期的类型与回写判断（见 1.2）。
- `japan-draft.ts`：范围（`japanScopes`、`japanScopeList`、草稿的 `scope`、按范围裁剪的 `japanSteps`）、按步骤校验 `japanStepErrors`（不显示的步骤没有错误）、宽松恢复 `restoreJapanDraft`；网页严格读取去掉 `scope`。
- `machine.ts` 只做增量：`note` 题型，题目可选属性 `alternative`、`copy`、`compact`（加在末尾，以接口合并写在文件尾）。`country.departure`、`country.returnDeadline` 从全站词典移到 `i18n/machine.ts`（键与文案不变）；新键 `jp.scope.pr`（永住 / Permanent residence）、`jp.scope.nat`（归化 / Naturalisation）。
- `japanModule` 改为调用状态机新建草稿与加工结果。
- 新测试 `apps/web/test/japan-machine.test.ts` 16 项，见第 2 节。

### `71fb3587` `Refactor: 日本问卷页改用状态机渲染`

- `app/japan/simulate/page.tsx` 按 `steps` 与 `getQuestions` 渲染（照加拿大页面），编辑都交给 `applyEdit`；交给问卷外壳时不带完成标记（外壳自己改为未完成，原页面的补丁也不带）；上次检查留下的路线错误在已选路线后不再显示（同原页面）。删去 `evidence-fields.tsx`。
- 共享渲染器 `app/canada/simulate/fields.tsx` 没有移动或改名，只增量加分支：下拉框显示提示、日期与数字题的替代值勾选（选中时输入框禁用、不再必填）、"复制"按钮、`note` 文字、只有一个选项且没有分组的多选题画成单个勾选框、`compact` 分组（小标题、宽屏两列，同原日本页样式）、`jp-routes` 的勾选框沿用 `jp-route-<组>-<路线>` ID、"已确认没有记录"只在可确认的列表显示、页面可传入自己的周边文案（`texts`，默认是加拿大原来的键；日本页传 `jp.form.*`）。加拿大问卷页用新旧渲染器逐字节相同（临时测试，不提交）。
- 测试：`japan-questionnaire.test.tsx` 的 `toggleRoute` 辅助函数原来只在页面组件返回的元素树里找勾选框，现在路线勾选框由共享题目组件画出，改为进入函数组件继续查找；断言不变。

### `751db6ee` `Docs: 无头问卷状态机契约补日本`

- `docs/questionnaire-machine.md`：第 4 节字段类型表加 `note`，新增可选属性表与共享渲染器的两条画法；新增第 10 节"日本"（模块、范围、步骤与题目 ID、字段对照、编辑与联动、校验、两栏与日期表、阻断项与 SRC 定位、本地存取）。`docs/contracts.md` §21 补一段。

### 本报告的提交

- `docs/tasks/reports/213-state-machine-jp.md`，`PROGRESS.md` 第 3406 行。

### 1.1 范围（scope）的值与名称

| `scope` | 名称（中 / 英） | 覆盖的路径 |
|---|---|---|
| `jp.pr` | 永住 / Permanent residence | 全部 `jp.pr.*`：一般、日本人等的配偶、子女、在日出生、定住者、难民、高度人才 70 点、80 点、J-Skip、国际保护、地域再生、构造改革特区、对日贡献；已持永住时第二栏的 `jp.pr.retention` |
| `jp.nat` | 归化 / Naturalisation | 全部 `jp.nat.*`：一般、配偶（第7条）、第6条三项、第8条四项、第9条特別功労 |

可同时传两者；无效或空范围时 `createDraft` 抛错。锁定后第 0 步只列范围内的路线（不问再入国与家族滞在），步骤、分段、题目与结果两栏都按前缀筛，`applyEdit` 不接受范围外的编辑，`decodeStoredDraft` 丢弃范围外的答案并列入 `dropped`。不带范围的草稿就是网页的完整问卷。

### 1.2 每个范围的步骤、路径、日期类型与回写

| 范围 | 步骤 | 路径 | 日期 | 类型 | 回写 |
|---|---|---|---|---|---|
| `jp.pr` | 0 日期与路线、1 出境记录、2 永住路线条件、3 在留身份与品行、4 生计语言与材料 | 13 条永住路线（两栏） | 已评估的条件在拟递交日都满足 | `filing` | 是 |
| `jp.pr` | 同上 | 13 条永住路线（两栏） | 只按在留年限的满足日（路径待确认或未满足时也给；有 `filing` 时不另给） | `timeOnly` | 按那一天核对：`jp.pr.lawful-filing-status`、`jp.pr.good-conduct`，路线的依据项（配偶与子女 `qualifying-family`、在日出生 `birth-acquisition`、定住者 `long-term-resident`、难民 `recognised-protection`、国际保护 `international-protection`、高度人才 `hsp-current-points`/`hsp-history`、J-Skip `j-skip-current`/`j-skip-history`、地域再生 `regional-regeneration`、特区 `structural-zone`、对日贡献 `recognised-contribution`），以及在日出生以外路线的 `special-permission`（一般与国际保护路线自 review213-agy1 起列入）；有 `NOT_MET` 即不回写 |
| `jp.pr` | 同上 | `jp.pr.retention`（第二栏，已持永住） | 不给日期 | — | — |
| `jp.nat` | 0、1、5 帰化条件与材料 | 10 条归化路线（现行栏） | 已评估的条件在拟递交日都满足 | `filing` | 是 |
| `jp.nat` | 同上 | `jp.nat.general`、`jp.nat.spouse` | 只按住所、在留年限的满足日 | `timeOnly` | 按那一天核对：`jp.nat.foreign-national`、`lawful-domicile`（只在证据日答了没有合法住所时，review213-agy1）、`good-conduct`、`constitutional-condition`；一般另加 `age-and-capacity`，配偶另加 `spouse-article-7` |
| 不带范围（网页） | 另有 6 再入国 | `jp.reentry.ordinary` / `deemed` / `refugee-travel-document`、`jp.family-stay` | 普通再入国许可的递交日（`filing`，回写）；みなし出境日、难民旅行证明的返日期限（`travel`，不回写）；家族滞在不给日期 | | |

两栏：现行法栏 `CURRENT_LAW`，App 对其日期开提醒；2027 年新法栏 `IN_FORCE_FUTURE_VERSION`（2027-04-01 生效），不提醒。第二栏的永住路径是现行栏同一份递交评估的副本，日期与回写判断相同；获批后才适用的取消事由（`afterApproval`）不阻断回写。

阻断项按日期当天核对（照加拿大）：以该日期为递交日、只评该路线再算一次（不评第二栏与家族滞在），取现行栏的检查项，有 `NOT_MET` 即阻断；按另一递交日作答的答案在那一天读为待确认；现持在留资格的到期日在任何一天都不计（续期是准备事项）；`jp.pr.lawful-filing-status` 只看是否持有在留资格，在境与否不阻断（review213-1）；那一天同引擎顺延到下一个受理日后再判断是不是证据日，归化的合法住所只在证据日答了没有时阻断，证据日未成年者答的"无本国法行为能力"不带到其他日子（review213-agy1）。每项的理由与 SRC 定位见契约第 10.6 节。

### 1.3 导出的函数与 JSON 形状

| 模块 | 导出 |
|---|---|
| `apps/web/lib/japan-machine.ts` | `japanMachine`（`country`、`version`、`scopes`、`createDraft`、`steps`、`resume`、`advance`、`back`、`goTo`、`getQuestions`、`applyEdit`、`validateStep`、`activeAnswers`、`run`、`encodeStoredDraft`、`decodeStoredDraft`），以及网页与游戏用的 `japanResult`、`japanFactCorrection`、`japanResultNotices`，阻断项清单 `japanBlockers`，金额格式化 `formatCheckAmounts`（review213-1，供测试） |
| `@uk-immigration/engine/japan` | 包入口里的全部日本导出（`evaluateJapanFull`、各类日本 helper 与类型；review213-1 新增 `japanPrStatusValid`） |
| `@uk-immigration/policy-data/japan` | `japan2026_11`、`japanFull2026_11`、`japanImmigrationGuidance`、`japanRevocation2027_04`、`japanFamilyStay2027_04`、`japanFamilyStayIntendedOptions`、`japanFamilyStaySponsorOptions` |
| `apps/web/lib/japan-rule-sets.ts` | `japanRuleSets` |
| `apps/web/lib/japan-draft.ts` | 新增 `japanScopes`、`japanScopeList`、`JapanScope`、`japanStepErrors`、`restoreJapanDraft` |
| `apps/web/lib/machine.ts` | 新增 `note` 题型；题目可选属性 `alternative`、`copy`、`compact` |
| `apps/web/app/canada/simulate/fields.tsx` | 新增类型 `MachineTexts`，`MachineQuestions` 的可选属性 `texts` |

```jsonc
// 草稿（createDraft({ today: '2026-12-09', scope: ['jp.pr'] })）
{ "version": 1, "answerFormat": "explicit", "step": 0, "completed": false,
  "simulationDate": "2026-12-09", "stayStart": "", "trips": [],
  "permanentResidence": { "routes": [], "evidence": {} },
  "naturalisation": { "routes": [], "evidence": {} }, "reentry": [], "scope": ["jp.pr"] }

// 替代值与复制
{ "id": "jp-pr-general-newStatusStart", "type": "date", "required": true, "state": "answered",
  "alternative": { "value": "none", "label": "尚未持有符合条件的资格", "chosen": true },
  "copy": { "label": "与旧指南的起点相同", "value": "2019-01-01" } }

// 编辑动作
{ "type": "set", "id": "jp-routes", "value": ["pr-general", "pr-spouse"] }
{ "type": "set", "id": "jp-pr-affiliationNotices-0-notifiedOn", "value": "unreported" }

// run 结果里路径的日期
{ "type": "timeOnly", "date": "2028-01-01", "label": "仅按时间条件推算的日期",
  "writeBack": false, "blockedBy": ["jp.pr.good-conduct"] }

// decodeStoredDraft
{ "status": "partial", "draft": { … }, "dropped": ["jp-routes", "jp-nat-general", "jp-trips-1"] }
```

## 2. 怎么验证的

- `pnpm -r --workspace-concurrency=1 typecheck`（6 个包）、`pnpm -r lint`：退出码 0。每次提交都经过仓库的敏感信息检查钩子。
- `pnpm --filter @uk-immigration/engine test`：78 个文件、7,721 项通过（1 项原本就跳过）；`pnpm --filter @uk-immigration/policy-data test`：69 项通过。
- 网页单测（`apps/web` 下 `VITEST_MAX_WORKERS=4 npx vitest run --testTimeout=60000`）：92 个文件、4,945 项全部通过，含 `japan-questionnaire.test.tsx` 973 项、`japan.test.tsx`、`japan-reform-column.test.tsx`、`japan-game.test.tsx`、对照快照 `japan-task172-compat`、`compare-snapshot-compat`、`source-page-links`、`date-input-max`、`share-backup`、`progress-page` 与加拿大的全部测试，快照没有改动。
- `pnpm baselines:update`：退出码 0，基线没有任何变化（`git status` 只剩本报告）。
- `pnpm --filter web build`：成功，96 个静态页；`node --test scripts/` 34 项通过。
- 新测试 `apps/web/test/japan-machine.test.ts` 16 项：沿值导入核对依赖清单；去掉 `window`、`URL`、`URLSearchParams`、`structuredClone` 后各函数照常运行；两个范围的步骤、路线选项、范围外编辑被拒、结果两栏按前缀筛、无效范围抛错；导航（前进、最后一步重查、后退、跳步、重新打开）；字段类型与 `state`（日期、多选、`note`、列表能否确认没有、替代值三种、复制按钮、组、数字）；编辑联动（行程改出境日作废、按传入 `today` 记已返回、家族滞在日期绑定、替代值勾选与清空、加删行与确认没有、多条路线一次写回、不显示或不接受的编辑原样返回）；校验文案与网页的键；规范化答案翻页不变、键已排序；结果的栏状态与 `effectiveFrom`、`filing` 日期、检查项与网页一致、金额分组；`timeOnly` 在路径未满足时也给出且可回写（在留资格到期不阻断）；素行、无在留资格、亲属关系、宪法条件阻断；特区路线按当天核对（2027-04-01 前满足的那天阻断、之后不阻断）；出行日期不回写；事实更正短路；宽松恢复 `intact`、`partial`（范围外与读不了的答案，列出 ID）、已完成却过不了校验改回未完成、`unreadable` 八种；中英文文案完整（英文只在括号里保留日文法律用语）。
- 改坏验证：把一个日本引擎模块改回从参数包入口导入，引擎入口测试失败；把 `japan-rule-sets.ts` 改回从参数包入口导入，依赖清单测试失败；去掉"在留资格到期按可续期处理"，`timeOnly` 测试失败；阻断项改为按原递交日核对，"按当天核对"测试失败。每次都恢复原文件。
- 单国打包：见 `2a2266be`；状态机连同 App 的桥单独打包只有日本与共享模块（见下面的耗时一节）。

- 新旧问卷页对照（临时测试，不提交）：把改动前的日本问卷页（`page.tsx`、`evidence-fields.tsx`，取 `24584633`，与 main 只差显式传入 `today`，行为相同）放在临时目录，与新页面在 23 份草稿上对照：新建草稿、城镇游戏的两个角色、新冠特例行程 5 份（みなし与普通许可、有无同一行程的再入国路线、旧版确认）、撤销栏证据（含日期记录）、家族滞在 6 份（处分窗口内待决、已决、同时申请 COE、改日后需重新确认、留学课程、施行前）、只有再入国路线、"行程只用于再入国"两份、みなし已出境、出境日在未来却答已出境、覆盖全部 13 条永住、4 条归化、3 条再入国路线与家族滞在的综合草稿。覆盖 445 个不同的表单元素 ID。
  - DOM：全部可见步骤、中英文、有无错误各渲染一次（672 次，336 对），属性排序、去掉 React 文本分隔注释后 190 对逐字节相同。审核修正（review213-1）后保留的差异只有三类：路线题标签后加 " *"（该题必填）；删除按钮带上行名（共享渲染器的写法，如"删除这条记录 · 出境记录 1"）；"行程只用于再入国"的勾选框多了 ID `jp-tripsForReentryOnly-yes`。首次对照时另有两类（撤销栏提示移到分段开头、"当天是否已经出境？"按当前校验显示），已在 review213-1 改回原样，由单测核对（见下文"审核修正"一节；对照脚本是临时的，修正后没有重跑）。
  - 处理函数：拦截 JSX 运行时，把两页的全部输入框、下拉框、勾选框与按钮按元素 ID（没有 ID 的按其前一个 ID 与类别）配对，逐一触发（下拉框逐个选项，日期框 4 个值，数字框 5 个值，勾选框翻转，按钮点击），有无错误各一遍，共 15,199 次，合并补丁后的草稿全部相同；首次对照时没有配对的只有"当天是否已经出境？"（review213-1 已改回原页面的显示条件）。
- 加拿大问卷页：用改动前后的共享渲染器，在 3 份构造草稿与城镇游戏角色的全部可见步骤、中英文、有无错误下渲染，逐字节相同（临时测试，不提交）。
- 浏览器复查：本机静态服务打开构建产物的 `/japan/simulate`：路线分组两列紧凑排列、标签带 " *"；勾选一般永住后出现在留开始日，前进到出境记录；添加一行、空着提交，错误显示在字段旁并聚焦第一个错误，删除按钮为"删除这条记录 · 出境记录 1"；第 2 步勾选"尚未持有符合条件的资格"后输入框禁用，"与旧指南的起点相同"把旧版起点填入；第 3 步两个可折叠分段；本机草稿随编辑保存，控制台无错误。

### JavaScriptCore 关 JIT 耗时

bun 把 iOS App 的桥（App 仓库的 `engine-machine.template.ts`，与加拿大同一份）加上日本状态机打成单文件（35 个输入、0.64 MB，只有日本与共享模块），在 `/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc --useJIT=false` 里运行，经桥函数（草稿以 JSON 往返）计时，取 7 次的中位数。机器 Apple M5 Pro，macOS 27.2.1；脚本放 `<scratchpad>`，不提交。

| 操作 | 草稿 | 关 JIT | 开 JIT |
|---|---|---|---|
| 取题（`steps` + `getQuestions`） | 综合草稿：12 条永住、4 条归化、3 条再入国路线与家族滞在，5 趟行程（含新冠特例），模拟日 2027-05-01、拟递交日 2027-05-10；第 2 步 13 个分段、181 个题目 | 每步 0.3–0.5 ms | 0.1–0.3 ms |
| 编辑（`applyEdit`） | 同上：改返日、改新冠行程上陆日、加一行、改再入国返日、改拟递交日、改永住证据 | 1.3–2.2 ms | 0.3–0.5 ms |
| 编辑：路线题一次去掉 19 项（只留一般永住） | 同上（逐项写回） | 22 ms | 3.6 ms |
| 前进（最后一步重查全部步骤） | 同上 | 0.4 ms | 0.1 ms |
| `run` | 同上（2 个 `timeOnly` 日期要核对阻断项） | 632 ms | 157 ms |
| `run` | 同上，行程改为不影响年限，11 条永住路线给出 `timeOnly`（两栏共 22 个日期，每条路线核对一次） | 695 ms | 196 ms |
| `run` | App 式：`jp.pr` 范围，一般与高度人才 80 点两条路线 | 96 ms | 27 ms |

拆开看（关 JIT，另一次运行）：综合草稿只做引擎评估与结果加工（`japanResult`）约 630 ms，整个 `run` 约 810 ms；行程改过的那份分别约 430 ms 与 680 ms。回写判断每个 `timeOnly` 日期另需约 25–90 ms：只评该路线，但行程与再入国记录照常读入，所以行程越复杂越慢。只有一条永住与一条归化路线时整个 `run` 约 65 ms。两次运行之间的差异来自同机的其他负载。

## 3. 没做或没验证的

- 网页的问卷外壳 `QuestionnaireShell` 仍按原算法导航，校验用返回文案键的 `validateJapanStep`；状态机的 `advance`、`back`、`goTo`、`validateStep` 是同一份校验与同样的算法，供 App 调用。
- 网页结果页仍渲染 `CountryResult`（由同一个 `japanResult` 产生），没有改为渲染 `run` 的契约结果；两者的检查项由测试核对一致。网页不用 `run`，所以回写判断的额外评估只在 App 发生。
- 没有在 iPhone 上运行，只在 Mac 的 `jsc` 里关 JIT 计时。e2e 由统筹在开 PR 前跑（本机全量 243 项通过），PR #81 的 CI `e2e` 通过；review213-agy1 的修正没有重跑 e2e（见该节）。
- `decodeStoredDraft` 的 `migrated` 不会出现（日本只有第 1 版）；严格读取对旧形状的整理计为 `intact`（同加拿大的严格读取）。
- 宽松恢复只按字段定义逐题丢弃；问卷自己写下的日期绑定记录（`residenceEvidenceOn`、`recordedReturnOn` 等）除撤销栏日期外不逐项校验，交给网页的读取规则（与网页本机草稿相同）。
- 网页的本机草稿与分享链接仍用严格读取（一处不合即整份不读）。

## 4. 发现与建议（范围外，不实现）

1. 一般永住路线的特别许可"许可后满 10 年"（`jp.pr.special-permission` 的时间写法）不在年限推算（`timeEarliestDate`）里：获指定特别许可的人，`timeOnly` 日期可能早于这条要求满足的日期。review213-agy1 起它是一般与国际保护路线的阻断项，那一天未满时不回写；年限推算本身仍不含它（不改引擎）。
2. 回写判断在 `timeOnly` 日期等于拟递交日（年限已满足）时，可以直接用主评估的检查项，省去一次评估；综合草稿关 JIT 时约可省 250 ms。App 的草稿多为一两条路线，本次没有做。
3. 综合草稿关 JIT 的 `run` 约 0.6–0.7 秒，主要是引擎逐日推算年限（10 年视野）。若 App 允许在一个范围里勾很多条路线，可考虑分批评估或在后台线程运行。
4. 状态机经 `source-link.ts` 带上全部国家的来源表（`sources.ts`、`source-pages.ts` 约 120 KB），经 `i18n/countries/japan.ts` 带上城镇游戏文案（约 6 KB），同任务 206 的建议，可在更多国家迁入后按国家拆分。
5. `jp.pr.retention`（已持永住者在 2027 栏的维持）以 `jp.pr.` 开头，划入永住范围；它不给日期，只是说明。若永住模板不该显示已持永住者的维持评估，可在 App 侧按路径 ID 隐藏。
6. "当天是否已经出境？"：状态机按当前草稿的校验给出这一题，网页（review213-1 起）同原页面只按上次提交的错误显示；App 可自行决定。
7. 一趟行程覆盖 `timeOnly` 日期时，引擎的"在日本递交"年限检查当天不满足，不会给出那一天的 `timeOnly` 日期，所以 review213-1 风险 1 的"行程覆盖该日"在现有输入下测不到；代码照样只看在留资格。归化一般与配偶路线同样（review213-agy1 核实：行程覆盖该日、周六或模拟日时都不给 `timeOnly`），改测行程覆盖周六顺延到的受理日。
8. `apps/web/test/japan-questionnaire.test.tsx` 在 main 上不是 prettier 格式（如第 15 行的长 import），本次没有整体重排，只改了用到的几行。
9. 日期题的"替代值"：日本用单个 `alternative: { value, label, chosen }`；澳大利亚、德国后来用 `alternatives: Option[]`（`value` 为日期或选项值）。两种写法并存，App 要各支持一种。建议另开小任务，把日本改为 `alternatives`，统一契约。

## 审核修正（review213-1）

| 意见 | 改了什么 | 提交 |
|---|---|---|
| 问题 1（阻断） | `blockersOn` 在任何一天（含证据日即拟递交日）都去掉现持资格的 `expiresOn`，其余回答（`kind: 'none'`、`valid` 等）照常读入。原复现（`stayStart: 2016-01-01`、拟递交日 2027-06-01、到期 2027-01-31）现在 `writeBack: true`、`blockedBy: []`；证据日答"没有资格"仍阻断，非证据日到期不阻断（原有测试） | `7009faf3` |
| 风险 1 | 引擎抽出 `japanPrStatusValid(status, date)`（原 `validStatus` 表达式，行为不变），经包入口与 `engine/japan` 导出。阻断核对中 `jp.pr.lawful-filing-status` 只在该日在留资格为 `false`（答了没有资格或资格无效，或资格当天尚未设立；非证据日先按引擎清掉当天答案，到期日不计）时阻断，证据日答"不在日本"或行程覆盖该日都不阻断；路径本身的状态与检查项不变。测试：证据日答"不在日本"不阻断、答资格无效仍阻断 | `50320777` |
| 风险 2 | 年金检查项按 `' / '` 拆开，每段只格式化紧挨斜杠的数字（中间段首尾都格式化、整段是数字时只格式化一次），不用后行断言。状态机打包会带上的引擎、政策参数与网页模块里没有其他 `(?<=`、`(?<!`。`formatCheckAmounts` 导出；测试把旧写法写在测试里，对年金检查项（中英文、全部待填、部分待填、无斜杠）与 JPY/CNY 金额（含区间）在 `en`、`zh-CN` 两种格式下断言相同 | `c3bf6a21` |
| 风险 3 | `jp-tripsForReentryOnly` 收到 `null` 写 `false`（同原网页的取消勾选），题目不消失。测试：清空后为 `false`、题目仍在且值为空，再勾选为 `true` | `bea8377d` |
| 网页两处 | 日本问卷页把分段提示画在题目之后（撤销栏提示回到 `</details>` 前，同原页面）；出境日在未来却答"已出境"时，当前校验有 `jp.error.futureFact` 而外壳错误没有，就不画"当天是否已经出境？"（外壳在草稿变化时清空错误，所以外壳错误里有它时当前校验必然也有，显示条件与原页面相同）。状态机不变。测试：提示紧挨 `</details>`、无上次错误时不显示该题、有时显示 | `059561fc` |
| 建议 | 系统时钟测试：设 2025-03-01 与 2028-09-15，同一 `today` 下 `createDraft`、各步 `getQuestions`、`applyEdit`（行程返日、再入国返日、永住证据）、`run`、`decodeStoredDraft` 输出相同；契约第 10.5 节写明出境确认题由 App 决定何时显示，第 10.6 节写明递交资格阻断只看是否持有在留资格、`jp.pr.retention` 只是说明 | 本节所在的提交（与本报告一并提交） |

验证：`pnpm --filter web typecheck`、`pnpm --filter web lint` 退出码 0；引擎 `test/japan*`（4 个文件、574 项）与 `test/index` 通过，引擎 typecheck 通过；指定 6 个网页测试文件 1,201 项通过；网页全量单测 92 个文件、4,948 项通过；`pnpm baselines:update` 无变化；`pnpm --filter web build` 成功（输出直接看末尾几行，没有写入 `<scratchpad>` 日志：写临时目录需要额外授权）。没有重跑新旧页面 DOM 对照脚本与 JavaScriptCore 计时。

## 审核修正（review213-2）

第 2 轮审核结论"通过"，没有问题与风险，两条建议都已处理：

- 系统时钟测试原先用的返日与みなし出境日都晚于模拟日期，读不读真实时钟结果都一样，测试区分不出。改为模拟日期 2027-06-01，两个日期都不晚于它。改坏验证：把 `recordedReturnOn` 或 `japanDepartureStatus` 改为读真实时钟，该测试都失败；恢复后通过。
- 修正后重跑新旧页面对照（同第 2 节的临时脚本与 23 份草稿）：DOM 672 次渲染，336 对里 196 对逐字节相同，其余只剩保留的三类差异（路线题标签后的 " *"、删除按钮带行名、"行程只用于再入国"勾选框的 ID）；处理函数 15,199 次调用，写回后的草稿全部相同。

## 审核修正（review213-agy1）

agy（Gemini）正式审核第 1 轮：2 个问题、5 个风险、3 条建议，逐条处理如下。

| 意见 | 改了什么 | 提交 |
|---|---|---|
| 问题 1 | `blockersOn` 用 `nextCounterFilingDay` 把那一天顺延到下一个受理日（窗口开放情况待确认时不顺延），与引擎 `scheduleFiling` 相同；按顺延后的日子判断是不是证据日，`japanPrStatusValid` 也按这一天核对。原复现（周六的 `timeOnly` 2027-06-05、证据日为下周一 2027-06-07、答资格无效）现在被 `jp.pr.lawful-filing-status` 阻断；资格有效、答不在日本仍不阻断。另核实改拟递交日为该周六时，草稿的 `residenceEvidenceOn` 记为下周一 | `5030471e` |
| 问题 2 | `jp.nat.lawful-domicile` 只在顺延后的递交日就是证据日、且答了没有合法住所（`lawfulDomicile: false`）时阻断；当天不在日本（证据日答不在日本、行程覆盖）是递交的安排，与永住 `lawful-filing-status` 同一口径。测试：一般与配偶归化答不在日本但有合法住所不阻断，行程覆盖周六顺延到的受理日不阻断，答没有合法住所阻断（含周六顺延到证据日）。行程覆盖 `timeOnly` 当天时引擎不给出那一天（一般与配偶归化都核实过：行程覆盖该日、该周六或模拟日时都没有 `timeOnly`），所以测的是行程覆盖受理日的情形 | `5030471e` |
| 风险 1 | 新函数 `scopedJapanDraft`（`japan-draft.ts`）：带范围的草稿去掉范围外的另一侧路线与证据、再入国、家族滞在，没有这些时原样返回；状态机的 `steps`、步骤序列（`resume`、`advance`、`back`、`goTo`）、`advance` 与 `validateStep` 的校验、`getQuestions`、`applyEdit`、`activeAnswers`、`run` 都先取它。接受的编辑写回后草稿也不再带范围外答案；被拒的编辑仍原样返回。测试在 `mixed` 用例补：第 0 步只有 `scenario` 分段、家族滞在编辑被拒、规范化答案没有家族滞在且再入国与归化为空、评估与去掉范围外答案的草稿相同；只有范围外路线时步骤只剩第 0 步，并报路线未选 | `f5c3217c` |
| 风险 2 | `jp.pr.special-permission` 列入一般与国际保护路线的阻断项（现为在日出生以外的全部永住路线；在日出生时引擎把这一项记为不适用）。先核实：没有特别许可（未答，或答"没有"、"其他"）时该项是 `UNKNOWN` 或 `MET`，不会是 `NOT_MET`；只有指定的在留或上陆特别许可、且那一天许可后未满一般路径年限时为 `NOT_MET`，2027-04-01 前不核对。测试：两条路线 2018-01-01 获在留特别许可、`timeOnly` 2027-06-01 时阻断，2017-01-01 获上陆特别许可时不阻断，答"没有"不阻断 | `5030471e` |
| 风险 3 | 核对证据日以外的日子时，申请人在证据日未满本国法成年年龄（路线的 `homeMajorityAge`，未填用 `japan2026_11` 的 `naturalisationAge`，即国籍法第5条第1項第2号）时，`capacityUnderHomeLaw: false` 不带到那一天（读为待确认）；在证据日已成年的人的回答照常阻断。成年日按出生日所在年份加成年年龄、以 ISO 文本比较（2 月 29 日出生的结果与引擎 `afterYears` 相同）。测试：2010-06-01 出生（证据日 16 岁），未填或 18 岁时 2028-06-01 不阻断；2007-06-01 出生、本国法 20 岁时 2027-06-01 不阻断，本国法 18 岁（证据日已成年）时证据日当天阻断；1990 年出生者在 2033-01-01 仍阻断 | `5030471e` |
| 风险 4 | `cleanJapanDraft` 与 `cleanRoutes`：永住或归化一侧不是对象列 `jp-pr`、`jp-nat`；永住、归化路线或再入国路线不是数组列 `jp-routes`；撤销栏日期记录整个不是对象时，视为每个日期都无效，有答案的撤销栏题目连同丢弃并列 `jp-pr-<字段>`（同单个日期无效时的处理；没有这些答案时没有可列的题目）。状态为 `partial`。测试补五种，并核对保留下来的路线与丢弃后的证据 | `dceb4baf` |
| 风险 5 | 统筹决定不改代码：`jp.nat.nationality-loss` 保持不阻断。契约第 10.6 节写明理由：第5条第2項允许法务大臣在本人意愿无法失去原国籍时放宽，是否认可在申请审查中决定，递交前无法确认，不是那一天的结构性障碍；放弃原国籍属递交后可办的准备事项 | 本节所在的提交 |
| 建议 1 | 上面各条的回归测试都在 `apps/web/test/japan-machine.test.ts`（新增一项"naturalisation is blocked by no lawful domicile, not by being abroad, and a minor may gain capacity"，其余补在原有用例里） | `5030471e`、`f5c3217c`、`dceb4baf` |
| 建议 2 | 契约第 10.6 节的 SRC 定位对照快照原文核实后修正：SRC-113 的 2(6)、2(7)、2(8) 依次是高度人才 70 点、80 点、特別高度人材，SRC-114 第3の6、7、8 相同，所以高度人才一行改为 `SRC-113 2(6)–(7)；SRC-114 第3の6–7`，J-Skip 补 `SRC-113 2(8)`。SRC-110（现行入管法）第22条第2項已有素行善良、独立生计两号，配偶子女免除两号、国际机构认定需要保护者免除第2号，所以好品行、配偶子女、国际保护三行补 `SRC-110 第22条第2項`（2027-04-01 起为 SRC-441），并列 SRC-113 1(1)（素行善良）、2(1)（配偶子女的特例）。原文与审核的说法一致 | 本节所在的提交 |
| 建议 3 | 报告开头改为当前状态；第 1.2 节的阻断项、第 3 节的 e2e、第 4 节第 1、7 条同步 | 本节所在的提交 |

另：`apps/web/lib/japan-draft.ts` 原有一行（新冠特例的 `visaReturn` 条件，review193-1 时写入）不合 prettier，门禁的 `prettier --check` 包含该文件，随 `5030471e` 按 prettier 重排，只改换行。

验证：

- `pnpm --filter web typecheck`；`pnpm --filter web exec eslint lib/japan-machine.ts lib/japan-draft.ts test/japan-machine.test.ts`；`pnpm --filter web exec prettier --check lib/japan-machine.ts lib/japan-draft.ts test/japan-machine.test.ts`：退出码 0。
- `pnpm --filter web exec vitest run --maxWorkers=2 test/japan-machine.test.ts test/japan-questionnaire.test.tsx test/japan.test.tsx test/japan-reform-column.test.tsx`：4 个文件、1,124 项通过（`japan-machine.test.ts` 20 项）。
- 网页全量单测（`cd apps/web && npx vitest run --maxWorkers=4 --testTimeout=60000`）：93 个文件、4,987 项通过。
- 改坏验证（每次恢复原文件）：证据日改按未顺延的日子判断、去掉合法住所的证据日条件、能力回答照常带到其他日子、特别许可仍排除一般与国际保护路线、`scopedJapanDraft` 原样返回、损坏容器不列入 `dropped`，各自让对应测试失败。
- 三个代码提交分别从同一份改动按块拆出；中间状态（`5030471e`、`f5c3217c`）各跑过 typecheck、eslint、prettier 与 `japan-machine.test.ts`。
- 没有重跑 e2e 与 `pnpm baselines:update`（没有合并 main）：阻断核对只在 `run` 里（网页结果页不用 `run`）；`scopedJapanDraft` 对不带范围的草稿原样返回，网页问卷页调用的 `steps`、`getQuestions`、`applyEdit` 不变；宽松恢复只给 App 的 `decodeStoredDraft` 用，网页用严格读取。

## 已知限制

- 阻断项按契约原则取舍（契约第 10.6 节逐条列出依据），经 agy 正式审核两轮复核通过。`jp.nat.nationality-loss`（国籍法第5条第1項第5号）按统筹决定不阻断：第5条第2項的放宽在申请审查中决定，递交前无法确认。所以少数"保留原国籍、本人意愿无法失去、未获认可"的申请人，`timeOnly` 仍可回写。
- 一般永住与国际保护路线的 `timeOnly` 年限推算不含"特别许可后满 10 年"，日期可能早于这一条满足的日子；这种情形由 `jp.pr.special-permission` 阻断回写，不会被写成目标日期。
- 普通再入国许可的 `filing` 日期也标为可回写（契约对 `filing` 的统一规则）；App 的日本模板只有永住与归化，不会用到。
- 关 JIT 的 JavaScriptCore 里，勾选全部路线的综合草稿 `run` 约 0.6–0.8 秒（App 式的 `jp.pr` 两条路线约 0.1 秒），App 宜在后台线程计算。
