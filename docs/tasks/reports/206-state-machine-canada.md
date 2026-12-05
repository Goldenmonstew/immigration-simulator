# 任务 206 · 无头问卷状态机与加拿大迁入（U1）

来源：iOS App 多国接入方案里的上游任务 U1。在本仓库实现"无头问卷状态机"契约，把加拿大整份问卷（10 条路径）迁上去，网页改用状态机，行为不变。不改政策数字与引擎结论，没有新增 SRC 或 PD 编号。契约见 [docs/questionnaire-machine.md](../../questionnaire-machine.md)，`docs/contracts.md` §21 指向它。

编号说明：本任务开工时与 #72 同时取了"任务 204"，205 也已被英国 HC801 的分支占用，合并前改记为 206。此前的提交信息与审核编号写的是"任务 204""review206-N"，不改写历史；它们就是本报告的"任务 206""review206-N"。

## 1. 做了什么

### `4a55396c` `Refactor: 引擎去掉 structuredClone，日本撤销栏改用显式拷贝`

- 引擎里唯一的 `structuredClone`（日本 2027-04 撤销栏复制当前法栏的永住路径）改用 `copyPlain`：逐层复制数组与普通对象，保留值为 `undefined` 的键。
- 回归测试在去掉 `structuredClone` 时评估，并确认两栏不共用对象；旧代码下该测试失败。

### `521dd1f6` `Feat: 引擎入口公开导出居住期与 Skilled Worker helper`

- 包入口导出 `continuousRun`、`countedGracePeriod`、`replaceSuperseded`、`countsForSkilledWorker`；测试确认与内部模块是同一函数。

### `9c481969` `Feat: 引擎与政策参数提供加拿大子路径导出`

- 新增 `@uk-immigration/engine/canada`（`src/canada-full/index.ts`）与 `@uk-immigration/policy-data/canada`（`src/parameters/canada-2026-11.ts`）；加拿大引擎（`canada-full/*`、`canada.ts`）的参数改从子路径导入。
- 单国打包（bun，与 iOS App 的构建脚本相同）：以加拿大引擎为入口，原来经包入口带上 158 个输入文件、1.1 MB；现在 16 个（入口、10 个 `canada-full` 模块、`canada.ts`、`dates`、`pilot`、`rule`、加拿大参数）、198 KB，四个请求的结果逐字节相同。守护测试沿值导入核对加拿大入口只到达这些模块。
- 没有采用 `"sideEffects": false`。按任务要求先核对现有构建：两次无改动的 `next build` 逐字节相同，加上该声明后网页产物整体变化（chunk 由 145 个变为 159 个，每页首屏引用的 JS 约 4.1 MB → 2.7 MB），与"现有构建结果不变"冲突。子路径方案下网页构建只有含加拿大引擎的 1 个 chunk 变化（作用域提升合并方式不同，变量改名，语义相同），其余逐字节相同。

### `f8143bdf` `Refactor: 日期工具从英国问卷拆成独立模块`

- `today`、`validDate`、`MAX_DATE` 移到无依赖的 `lib/dates.ts`；英国以外 11 国的草稿、what-if、问卷组件与 `storage.ts` 改从这里导入，不再经英国问卷带入全部词典。`questionnaire.ts` 转导出这三项，英国页面与测试不变。

### `efc7d224` `Refactor: 来源链接不用 new URL()，改为字符串解析路径`

- `isPdfSource` 从字符串取路径。全部 965 个登记网址中，只有 2 个希腊非 PDF 网址因非 ASCII 字符未做百分号编码而与 `URL.pathname` 不同，PDF 判断全部一致。回归测试在去掉 `URL` 时判断并生成页码链接。

### `2b072564` `Refactor: 来源存档替换移出组件，新增结构化来源视图`

- 纯函数 `archivedLink` 取代 `SourceCitation` 里的存档替换，网页显示不变。
- `sourceView(source)` 给出要打开的链接（官方地址失效时为存档副本，另给 `officialUrl`）与类别 `official`/`archive`/`secondary`。`lib/sources.ts` 的 `secondarySources` 先登记 SRC-229（IELTS 成绩说明，非政府机构发布）。

### `fb3fee71` `Refactor: 加拿大规则集元数据与政策 changelog 分开`

- `lib/canada-rule-sets.ts` 只放栏的规则集 ID、标题、`kind`、`status`、生效日与来源，只依赖加拿大参数子路径与加拿大词典；`canada-policy.ts` 引用它再加参数、条件与 changelog，政策页不变。其他国家照此各拆一个 `<国家>-rule-sets.ts`，结果与 App 的规则版本只看它。

### `e8c7ae64` `Feat: 无头问卷状态机契约与加拿大状态机`

- `lib/machine.ts`：契约类型（第 1.1 节）与通用工具 `advanceSteps`、`ruleSetView`、`sortedKeys`。
- `lib/canada-machine.ts`：`canadaMachine`；从 `canada-module.ts` 移来 `presentCanadaResult`（城镇游戏经 `canada-module.ts` 转导出照常使用）。
- `lib/canada-draft.ts`：草稿新增可选 `scope`，按步骤校验的 `canadaStepErrors`，严格读取与宽松读取（`restoreCanadaDraft`）共用一套清洗规则。
- `canadaModule` 改为调用状态机（新建草稿、结果加工）。
- 状态机通用文案 `form.yes`、`form.no`、`result.earliest`、`country.timeDate` 拆到 `i18n/machine.ts`，再并入全站词典（键与文案不变），状态机不必引入全部国家的词典。

### `4c245874` `Refactor: 加拿大问卷页改用状态机渲染`

- `app/canada/simulate` 按 `steps`、`getQuestions` 渲染标准字段类型，编辑都交给 `applyEdit`；原组件里的显示条件、写回与联动全部移入状态机。
- `date-input-max` 测试原用已删除的 `CanadaFields` 组件，改为按问卷页渲染带"延至某日"与日期列表的草稿，断言不变。

### `4b0fc25a` `Docs: 无头问卷状态机契约文档`

- `docs/questionnaire-machine.md`：模块与按国家导入、草稿与范围、各函数、题目 ID、字段类型与编辑动作、校验、结果 JSON、日期类型与回写、宽松恢复、其他国家迁入时的做法；`docs/contracts.md` §21。

### `afe4c03b` `Refactor: 状态机复用草稿模块的辅助定义，补文案完整性测试`

- 新测试：全部路径的草稿在中英文下，每个步骤、分段、题目、选项与提示都有文案，英文不含中文。

### 审核修正（agy Gemini 4 Neon XHigh 只读审核）

- `1dd45b77`（review206-1 问题 1、2、5，风险 1–3）：宽松恢复里内容全部被丢弃的列表、日期列表、逐年报税、按路径重复的题与普通组回到未答，不再变成"确认没有"或空记录；日期列表逐行丢弃；`answers` 不是对象时为 `unreadable`；范围只由宽松恢复读取，`goals` 与范围不一致时改为范围并列入 `ca-goals`；网页的严格读取不保留 `scope`，与 `main` 相同。
- `f95991da`（问题 3、4）：草稿不显示的步骤没有题目、没有错误，也不能编辑；`ca-goals` 收到未知路径时不改，`null` 清空。
- `0af37417`（问题 6）：规范化答案不再留下只含隐藏答案的空记录。引擎对 `quebec.french: {}`、`residence: {}` 与不填的结果逐字节相同，所以网页结果不变，只是分享链接里少了这两种空记录。
- `25192cf2`（问题 7，建议 1、2）：组、数值组、逐年报税与列表行的 `state` 按显示出来的子题计算；网页在 `applyEdit` 原样返回草稿时不调用 `update`；多选题没有分组标题时不套内层 fieldset。
- `f0106185`（review206-2 建议 1、2）：日期题统一去前后空格；结构化来源只要换成存档副本就标为 `archive`。

### `1268a06e` `Fix: 删掉报错的行后分段保持展开`

- 浏览器复查时发现：上次检查报了错的行删掉后，新问卷页按题目树逐个 ID 匹配错误，分段随即折起；原页面按字段 ID 前缀匹配，分段保持展开。改回按分段顶层题目 ID 前缀匹配，与原页面相同，补回归测试。下文的新旧页面对照只用与草稿一致的错误渲染，没有覆盖这种"上次检查留下的错误"，所以是在浏览器里发现的。

### 合并准备

- `f9eb45b5` `Merge: 合入 main`：合入 #72（任务 204），文本没有冲突；按规定跑 `pnpm baselines:update`，基线没有变化。
- 改编号的提交（本报告随它提交）：见开头的编号说明；PROGRESS 本节改为任务 206，行号 2988–3006，移到 #72 一节之后。

### 1.1 导出的函数与 JSON 形状

| 模块 | 导出 |
|---|---|
| `apps/web/lib/machine.ts` | 类型 `QuestionnaireMachine`、`FieldType`、`AnswerState`、`Option`、`Question`、`SectionView`、`QuestionSection`、`StepView`、`EditAction`、`Errors`、`Advance`、`DateType`、`DateView`、`CheckView`、`PathwayView`、`RuleSetView`、`ColumnView`、`MachineResult`、`RestoreStatus`、`Restored`、`StoredDraft`、`SourceView`；函数 `advanceSteps`、`ruleSetView`、`sortedKeys` |
| `apps/web/lib/canada-machine.ts` | `canadaMachine`（`country`、`version`、`scopes`、`createDraft`、`steps`、`resume`、`advance`、`back`、`goTo`、`getQuestions`、`applyEdit`、`validateStep`、`activeAnswers`、`run`、`encodeStoredDraft`、`decodeStoredDraft`），以及网页用的 `presentCanadaResult`、`canadaResult`、`canadaEarliestLabel` |
| `@uk-immigration/engine/canada` | `evaluateCanadaFull`，类型 `CaFullRequest`、`CaFullResult`、`CaFullCheck`、`CaFullPathwayId` |
| `@uk-immigration/policy-data/canada` | `canadaFull2026_11`、`canada2026_11`、`canadaSourcePages` |
| `@uk-immigration/engine` | 新增 `continuousRun`、`countedGracePeriod`、`replaceSuperseded`、`countsForSkilledWorker` |
| `apps/web/lib/source-link.ts`、`sources.ts` | `sourceView`、`archivedLink`、类型 `SourceView`；`secondarySources` |
| `apps/web/lib/canada-rule-sets.ts` | `canadaRuleSets` |
| `apps/web/lib/dates.ts` | `today`、`validDate`、`MAX_DATE` |

JSON 形状（完整字段见契约文档第 4–7 节）：

```jsonc
// 草稿（createDraft({ today, scope: ['CA-CITIZENSHIP'] })）
{ "version": 1, "step": 0, "completed": false, "simulationDate": "2026-12-05",
  "goals": ["CA-CITIZENSHIP"], "answers": {}, "scope": ["CA-CITIZENSHIP"] }

// getQuestions 的一个分段
{ "id": "trips", "title": "出境记录", "hint": "…", "collapsible": true,
  "questions": [{ "id": "ca-trips", "type": "list", "label": "出境记录", "required": false,
    "state": "none", "rows": [], "canConfirmNone": true }] }

// 编辑动作
{ "type": "set", "id": "ca-trips-0-departed", "value": "2024-01-04" }
{ "type": "addRow", "id": "ca-trips" }   { "type": "removeRow", "id": "ca-trips-0" }
{ "type": "confirmNone", "id": "ca-trips", "none": true }
{ "type": "switchGroup", "id": "ca-pnp-ontario-recentGraduate", "option": "no" }

// run 结果里路径的日期
{ "type": "timeOnly", "date": "2027-06-01", "label": "仅按时间条件推算的日期",
  "writeBack": false, "blockedBy": ["CA-R12"] }

// decodeStoredDraft
{ "status": "partial", "draft": { … }, "dropped": ["ca-residence-prStatus", "ca-trips-0"] }
```

## 2. 怎么验证的

- 网页单测：终版代码（`1268a06e`）在 `apps/web` 下 `npx vitest run --testTimeout=60000`，88 个文件、4,766 项全部通过，含对照快照 `task175-compat`、`compare-snapshot-compat` 与 `source-page-links` 基线，快照没有改动。新测试 `test/canada-machine.test.ts` 18 项：依赖图只到加拿大与共享纯模块；去掉 `window`、`URL`、`URLSearchParams`、`structuredClone` 后各函数照常运行；范围、步骤导航、题目类型与状态、编辑写回、校验文案、规范化答案、结果的日期类型与回写（含定罪禁项按当日核对）、居住义务日期不回写、短路来源、宽松恢复的三种结果（`intact`、`partial`、`unreadable`）与丢弃清单、中英文文案完整。
- 其他包：引擎 7,675 项通过（1 项原本就跳过），政策参数 69 项，游戏 1,632 项，`apps/error-report` 3 项，`node --test scripts/` 34 项。审核修正只改了 `apps/web` 与文档，引擎与政策参数在 `9c481969` 之后没有改动。
- `pnpm -r --workspace-concurrency=1 typecheck`、`pnpm -r lint` 退出码 0；终版代码另跑 `pnpm --filter web typecheck`、`pnpm --filter web lint`，退出码 0。每次提交都经过仓库的敏感信息检查钩子。
- e2e：终版代码 `next build` 后 `playwright test` 208 项全部通过（审核修正前后各跑一次）。
- 浏览器复查：本机静态服务打开 `/canada/simulate`，选路径、进入下一步、添加出境记录、空着提交（错误显示在字段旁并聚焦第一个错误）、删除该行、确认没有记录，控制台无错误；由此发现并修正了 `1268a06e` 所述的分段折起问题。
- 新旧问卷页对照（临时测试，不提交）：把 `main` 的问卷页放在临时目录，与新页面在 6 份草稿（4 份构造、2 份游戏角色）的全部可见步骤、中英文、有无错误下各渲染 148 次，属性排序后逐字节相同，只有逐年报税的 fieldset 多了 `id` 与 `tabindex="-1"`。拦截 JSX 运行时，在 5 份草稿上把全部输入框、下拉框、勾选框与按钮的处理函数逐一触发（8,219 次），合并补丁后的草稿相同；不同的只有浏览器给不出的输入：数字框收到非数字或纯空白文本（旧代码会存入 `NaN` 或 0，现在不改），以及重选已选中的"延至某日"或"适用"（旧代码会清空已填详情，现在保持）。审核修正后重跑，结论相同。
- 构建：bun 单国打包与结果比对，Next 构建产物三次比对（见第 9c481969 条）。
- 新增的引擎测试都做了改坏验证：旧代码下 `structuredClone` 回归测试失败；把一个加拿大模块改回包入口导入，依赖范围测试失败。
- 审核：agy `gemini-4-neon-xhigh`，`--sandbox --mode plan` 只读，每轮结束后确认 worktree 干净。第 1 轮"需要修改"（7 项问题、4 项风险、3 项建议），逐条核实后修正，其余两项（风险 4、建议 3）记入第 4 节；第 2 轮"通过"，另有 2 项 P3 建议，已改；第 3 轮代码确认无误，指出本报告 2 处描述不符与几处措辞，已改；第 4 轮复核 `1268a06e`、本报告与契约文档，结论"通过"，没有问题、风险或建议。

## 3. 没做或没验证的

- 网页的问卷外壳 `QuestionnaireShell` 由 12 国共用，仍按原算法做步骤导航，校验用返回文案键的 `validateCanadaStep`；状态机的 `advance`、`back`、`goTo`、`validateStep` 是同一份校验与同样的算法，供 App 调用。其他国家迁入后可让外壳直接用 `advanceSteps`。
- 网页结果页仍渲染 `CountryResult`（由同一个 `presentCanadaResult` 产生），没有改为渲染 `run` 的契约结果；两者的检查项由测试核对一致。
- 没有在 JavaScriptCore 或 iPhone 上运行，只在 Node 里去掉浏览器全局对象后运行，并用 bun 打包核对模块范围；关 JIT 的耗时没有测。
- `secondarySources` 只登记了 SRC-229；其他国家的来源要在迁入时逐条核对。
- `decodeStoredDraft` 的 `migrated` 目前不会出现（加拿大只有第 1 版草稿格式）。
- 没有加 `"sideEffects": false`（理由见第 9c481969 条）。
- 网页外观只在浏览器里抽查了加拿大问卷的第 1、2 步，没有逐步截图；其余步骤靠新旧页面 DOM 对照（逐字节相同，上述 fieldset 属性除外）与 e2e。

## 4. 发现与建议（范围外，不实现）

1. 引擎与政策参数包声明 `"sideEffects": false` 后，网页每页首屏引用的 JS 从约 4.1 MB 降到约 2.7 MB（各页都经引擎包入口带上 12 国引擎）。值得另开任务，连同 service worker 预缓存、离线页清单和性能基线一起核对后上线。
2. 状态机经 `source-link.ts` 带上全部国家的来源表（`sources.ts`、`source-pages.ts`），经 `i18n/countries/canada.ts` 带上城镇游戏文案；单国打包还能再瘦身，可在更多国家迁入时按国家拆分（review206-1 建议 3）。
3. 网页本机草稿仍用严格读取，一处不合即整份不读（方案第 1 节指出的问题）。`restoreCanadaDraft` 已能宽松恢复，网页可另开任务改用，并显示被丢弃的题目。
4. 入籍居住天数满足日的回写判断会再评估一次全部 10 条路径；如关 JIT 后耗时敏感，可只评估入籍路径（review206-1 风险 4）。
5. App 的入口模板现在直接 import 引擎内部的 `residence` 与 `rules/current-law/shared`，可改从包入口导入；加拿大可改用两个 `/canada` 子路径。这是 App 仓库的改动。
