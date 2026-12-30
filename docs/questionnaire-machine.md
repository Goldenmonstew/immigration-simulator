# 无头问卷状态机契约（任务 206）

每个国家的问卷整理成一个不依赖 React、what-if 和浏览器 API 的状态机：取题、编辑、校验、导航、规范化答案、结果加工和本地存取都在里面。网页问卷页和 iOS App（经 JavaScriptCore 运行）都只渲染它给出的东西，用户的每次编辑作为动作交回给它。加拿大第一个迁入，其他国家迁入时沿用同一契约，需要时扩展字段类型。已迁入 8 国：加拿大、新西兰、德国写在第 1–8 节，澳大利亚、日本、爱尔兰、美国、葡萄牙各有一节（第 9–13 节）。

类型的唯一真相是代码：`apps/web/lib/machine.ts`（契约与标准字段类型）、`apps/web/lib/canada-machine.ts`（加拿大实现）。本文讲约定和 JSON 形状。

## 1. 模块与导入

| 用途 | 模块 |
|---|---|
| 契约类型与通用工具 | `apps/web/lib/machine.ts` |
| 加拿大状态机 | `apps/web/lib/canada-machine.ts` 导出的 `canadaMachine` |
| 加拿大引擎（按国家） | `@uk-immigration/engine/canada`（`packages/engine/src/canada-full/index.ts`） |
| 加拿大参数（按国家） | `@uk-immigration/policy-data/canada`（`packages/policy-data/src/parameters/canada-2026-11.ts`） |
| 澳大利亚状态机 | `apps/web/lib/australia-machine.ts` 导出的 `australiaMachine`（见第 9 节） |
| 澳大利亚引擎（按国家） | `@uk-immigration/engine/australia`（`packages/engine/src/australia-index.ts`） |
| 澳大利亚参数（按国家） | `@uk-immigration/policy-data/australia`（`packages/policy-data/src/parameters/australia-2026-11.ts`） |
| 日本状态机 | `apps/web/lib/japan-machine.ts` 导出的 `japanMachine`（见第 10 节） |
| 日本引擎（按国家） | `@uk-immigration/engine/japan`（`packages/engine/src/japan-entry.ts`） |
| 日本参数（按国家） | `@uk-immigration/policy-data/japan`（`packages/policy-data/src/parameters/japan.ts`） |
| 居住期 helper | 引擎包入口导出的 `continuousRun`、`countedGracePeriod`、`replaceSuperseded`、`countsForSkilledWorker` |
| 新西兰状态机 | `apps/web/lib/new-zealand-machine.ts` 导出的 `newZealandMachine` |
| 新西兰引擎（按国家） | `@uk-immigration/engine/new-zealand`（`packages/engine/src/new-zealand-entry.ts`，另导出网页草稿与字段用到的新西兰 helper） |
| 新西兰参数（按国家） | `@uk-immigration/policy-data/new-zealand`（`packages/policy-data/src/parameters/new-zealand-2026-11.ts`） |
| 德国状态机（任务 211） | `apps/web/lib/germany-machine.ts` 导出的 `germanyMachine` |
| 德国引擎（按国家） | `@uk-immigration/engine/germany`（`packages/engine/src/germany-index.ts`） |
| 德国参数（按国家） | `@uk-immigration/policy-data/germany`（`packages/policy-data/src/parameters/germany-2026-11.ts`） |
| 爱尔兰、美国的状态机、引擎与参数 | 见第 11.1、12.1 节 |
| 葡萄牙状态机 | `apps/web/lib/portugal-machine.ts` 导出的 `portugalMachine`（见第 13 节） |
| 葡萄牙引擎（按国家） | `@uk-immigration/engine/portugal`（`packages/engine/src/portugal-entry.ts`） |
| 葡萄牙参数（按国家） | `@uk-immigration/policy-data/portugal`（`packages/policy-data/src/parameters/portugal-2026-11.ts`） |

- 加拿大状态机的值导入只到达加拿大的引擎、参数、词典（`i18n/countries/canada*.ts`、`i18n/machine.ts`）与几个共享纯模块（`lib/dates.ts`、`lib/source-link.ts`、`lib/sources.ts`、`lib/source-pages.ts`、`lib/machine.ts`），不经 `lib/questionnaire.ts`、`i18n/index.ts`、what-if 或 React。`apps/web/test/canada-machine.test.ts` 第一项测试沿值导入核对这张清单；新增依赖要在测试里显式列出。
- 不用 `URL`、`URLSearchParams`、`structuredClone`、`window`（JavaScriptCore 没有）；测试在去掉这四个全局对象时跑一遍各函数。
- 引擎与政策参数包没有声明 `"sideEffects": false`（会改变网页的构建产物，见任务报告），改为提供按国家的子路径。加拿大引擎从子路径取参数，以 `@uk-immigration/engine/canada` 为入口单独打包时只含加拿大引擎、加拿大参数和 `dates`、`pilot`、`rule` 三个共享模块；`packages/engine/test/index.test.ts` 核对这一范围。
- `today` 一律由调用方传入（`YYYY-MM-DD`，设备本地日期）。加拿大用它做新草稿的评估日期和读不出的评估日期的回退值，其余函数不读当前时间。用到文案的函数另收 `locale`（`'zh-CN' | 'en'`）。
- 新西兰同样：状态机的值导入只到达新西兰的引擎、参数、词典（`i18n/countries/new-zealand*.ts`、`i18n/machine.ts`）与上面几个共享纯模块，`apps/web/test/new-zealand-machine.test.ts` 第一项测试核对；新西兰引擎各模块从参数子路径取参数，以 `@uk-immigration/engine/new-zealand` 为入口单独打包时只含新西兰入口与六个引擎模块、新西兰参数和 `dates`、`pilot`、`rule`，`packages/engine/test/index.test.ts` 核对。`today` 的用法与加拿大相同。

- 德国：状态机的值导入只到达德国引擎与参数的子路径、德国问卷词典 `i18n/countries/germany-form.ts`（状态机用到的校验文案 `de.error.*`、日期文案 `de.result.earliest` 与栏标题 `de.policy.title` 也在这里，全站词典的键与文案不变）、`i18n/machine.ts`，以及 `lib/dates.ts`、`lib/source-link.ts`、`lib/sources.ts`、`lib/source-pages.ts`、`lib/machine.ts`、`lib/germany-draft.ts`、`lib/germany-fields.ts`、`lib/germany-rule-sets.ts`；`apps/web/test/germany-machine.test.ts` 第一项测试核对这张清单。德国引擎各模块从子路径取参数；以 `@uk-immigration/engine/germany` 为入口单独打包时只含德国引擎、德国参数和 `dates`、`pilot`、`rule`（`packages/engine/test/index.test.ts`）。`today` 只用作新草稿的模拟日期和读不出的模拟日期的回退值；草稿与字段模块不读当前时间。

## 2. 草稿与范围

草稿是普通 JSON 对象，加拿大的形状（`CanadaDraft`）：

```json
{
  "version": 1,
  "step": 0,
  "completed": false,
  "simulationDate": "2026-12-05",
  "goals": ["CA-CITIZENSHIP"],
  "answers": {},
  "scope": ["CA-CITIZENSHIP"]
}
```

- `answers` 按引擎请求的键组织（`CaFullRequest`），隐藏起来的答案也留在草稿里，重新显示时还能看到；评估、校验和规范化答案只看可见部分。
- `scope`（可选）：新建时传入，把草稿锁定到一个或几个目标。锁定后 `goals` 恒等于 `scope`，第 0 步不问选目标的题，步骤、分段和结果都按范围裁剪。`scopes(locale)` 列出可用的值和名称。加拿大的目标就是路径：`CA-RESIDENCY`、`CA-CITIZENSHIP`、`CA-CIT-MINOR-52`、`CA-EE-FSW`、`CA-EE-CEC`、`CA-EE-FST`、`CA-PNP`、`CA-QC-PSTQ`、`CA-AIP`、`CA-FAMILY`。
- 例：`CA-CITIZENSHIP` 的范围只有第 0 步（日期、身份）、第 1 步（出境记录、成为永久居民前的身份、入籍居住计入与排除）和第 3 步（入籍条件）。

新西兰的草稿（`NzDraft`）形状相同，`goals` 是问卷的目标键，`scope` 是引擎路径 ID：

### 德国草稿与范围（任务 211）

德国的形状（`GermanyDraft`，草稿格式版本仍为 1）：

```json
{
  "version": 1,
  "step": 0,
  "completed": false,
  "simulationDate": "2026-12-09",
  "goals": ["smc", "green"],
  "answers": {},
  "scope": ["NZ-SMC", "NZ-GREEN-LIST"]
}
```

- 范围的值：`NZ-TRAVEL`（`travel`）、`NZ-PRV`（`prv`）、`NZ-CITIZENSHIP`（`citizenship`）、`NZ-SMC`（`smc`）、`NZ-GREEN-LIST`（`green`）、`NZ-SECTOR`（`sector`）、`NZ-P7`（`partner`）、`NZ-P8`（`parent`）、`NZ-P9`（`investor`）、`NZ-P10`（`religious`）。`scope` 按问卷顺序保存（App 按集合比较），锁定后 `goals` 恒为对应的目标键；步骤、分段与结果按目标裁剪。
- 例：`['NZ-SMC', 'NZ-GREEN-LIST']` 问第 0 步、工作岗位、技术移民、绿名单、递交、健康、英语与随行家属；绿名单的 Straight to Residence 与 Work to Residence 是同一条引擎路径，层级照常问。`['NZ-PRV']` 问第 0 步、居民签证与出入境、旅行条件、永久居民签证、递交、健康与随行家属；`['NZ-CITIZENSHIP']` 问第 0 步、居民签证与出入境、旅行条件、永久居民签证（三条居民路径共用一份记录）、入籍和递交（只问费用）。
- `answers` 按引擎请求的键组织（`NzFullRequest`）。与原网页一样，某个分段的答案全部清空后，该分段路径上留一个空对象；引擎、校验与规范化答案都读作未答。

  "answerFormat": "explicit",
  "step": 0,
  "completed": false,
  "simulationDate": "2026-12-09",
  "routes": ["R01", "R02", "R03", "R06"],
  "common": {},
  "settlement": {},
  "mobility": {},
  "citizenship": {},
  "fees": {},
  "scope": ["DE-R01", "DE-R02", "DE-R03", "DE-R06"]
}
```

- 答案按引擎请求（`DeFullRequest`）存放：`firstEntry`、`birthDate`、`permits`、`trips`、`contributionMonths`、`trainedInGermany`、`blueCardEmploymentMonths`、`germanB1`、`germanC1`、`marriedOn`、`spouseGermanSince` 在草稿根；逐份文书 `titles`、蓝卡 `blueCard`、自由流动 `freedom` 在 `mobility`；其余在 `common`、`settlement`、`citizenship`、`fees`。分段顶层隐藏起来的答案留在草稿里；评估、校验和规范化答案只看可见部分（`activeGermanyAnswers`）。
- 范围值是结果里的路径 ID：`DE-R00`…`DE-R18` 与 `DE-R05-fast`，共 20 个，任意非空子集都可以；为空、含未知或重复值时 `createDraft` 抛错。`scope` 原样保存；`routes` 是范围对应的路径（`R01` 等），按 `DE_FULL_ROUTES` 排序，锁定后不变，第 0 步不问选路径的题。`scopes(locale)` 按 `DE_FULL_ROUTES` 列出 20 个，名称用 `de.route.<route>`。
- 未锁定范围时，选路径的多选题按勾选先后保存路径，结果里的路径顺序随之，与原网页相同。
- App 的两个模板：
  - 定居许可 `["DE-R01", "DE-R02", "DE-R03", "DE-R06"]`（一般、技术人员、欧盟蓝卡定居，并入欧盟长期居留）：第 0、1、2 步，第 3 步的 R02、R03、R06 分段（R01 没有专用题），第 5 步。
  - 入籍 `["DE-R07"]`（一般入籍 5 年；StAG § 10 Abs. 3 的 3 年加速档已删除，引擎只按删除前提出、仍未决的旧申请处理，见参数 `turboAbolishedFrom` 与 PD-129）：第 0、1、4、5 步，不问定居通用条件和 R08、R16、R17 的专用题。

## 3. 函数

`canadaMachine` 满足 `QuestionnaireMachine<CanadaDraft, CaFullPathwayId>`：

| 函数 | 返回 | 说明 |
|---|---|---|
| `country`、`version` | `'ca'`、`1` | 草稿格式版本 |
| `scopes(locale)` | `{ id, label }[]` | 可作为范围的目标 |
| `createDraft({ today, scope? })` | 草稿 | 范围无效或为空时抛错 |
| `steps(draft, locale, today)` | `StepView[]` | 当前可见的步骤 |
| `resume(draft, today)` | 草稿 | 重新打开编辑：已完成或当前步不可见时回到第一步 |
| `advance(draft, locale, today)` | `{ draft, errors, done }` | 校验当前步后前进；最后一步重新检查全部可见步骤，停在第一个有错的步骤；全部通过时 `completed: true`、`done: true` |
| `back(draft, today)`、`goTo(draft, step, today)` | 草稿 | 后退；跳到某个可见步骤，不可见的步骤不跳 |
| `getQuestions(draft, step, locale, today)` | `QuestionSection[]` | 该步的分段和题目树，含当前校验错误；草稿不显示的步骤返回空数组 |
| `applyEdit(draft, action, today)` | 草稿 | 编辑动作；联动、清空和多层答案写回都在这里完成，草稿 `completed` 变为 `false` |
| `validateStep(draft, step, locale, today)` | `{ [questionId]: message }` | 本地化的错误；草稿不显示的步骤没有错误 |
| `activeAnswers(draft)` | `{ answers, goals, simulationDate }` | 规范化答案：去掉步骤、完成标记和隐藏答案，对象键按字母排序，可直接序列化后求摘要；只翻页不会改变它 |
| `run(draft, locale, today)` | `MachineResult` | 结果，见第 6 节 |
| `encodeStoredDraft(draft)` | `{ country: 'ca', draft }` | 本地保存的形状 |
| `decodeStoredDraft(value, today)` | `{ status, draft?, dropped }` | 宽松恢复，见第 7 节 |

网页的 `canadaModule`（`lib/canada-module.ts`）建立在同一份实现上：新建草稿、结果加工都调用状态机，问卷页 `app/canada/simulate` 按 `steps` 与 `getQuestions` 渲染，编辑都经 `applyEdit`。网页为了沿用各国共用的问卷外壳，校验仍用返回文案键的 `validateCanadaStep`，与 `validateStep` 是同一份校验。

`newZealandMachine` 满足 `QuestionnaireMachine<NzDraft, NzPathwayId>`，函数同上表（`country` 为 `'nz'`，`encodeStoredDraft` 给出 `{ country: 'nz', draft }`）。`newZealandModule`（`lib/new-zealand-module.ts`）同样调用状态机新建草稿与加工结果，问卷页 `app/new-zealand/simulate` 按 `steps` 与 `getQuestions` 渲染（渲染器 `questions.tsx` 输出与原组件相同的标记），编辑都经 `applyEdit`；校验仍用返回文案键的 `validateNzStep`，与 `validateStep` 同一份。

德国的 `germanyMachine` 满足 `QuestionnaireMachine<GermanyDraft, GermanyPathwayId>`（`country: 'de'`）。网页的 `germanyModule`（`lib/germany-module.ts`）新建草稿与结果加工（`germanyResult`）都调用它，问卷页 `app/germany/simulate` 按 `steps` 与 `getQuestions` 渲染，编辑都经 `applyEdit`；校验仍用返回文案键的 `validateGermanyStep`，与 `validateStep` 用的 `germanyStepErrors` 是同一份提交时的校验。网页的分享链接、本机草稿与保存的方案照旧用 `activeGermanyAnswers`、`storeGermanyAnswers` 与严格读取 `decodeGermanyDraft`。

德国的 `activeAnswers(draft)` 形状与加拿大的 `{ answers, goals, simulationDate }` 不同：是展开的草稿答案（`activeGermanyAnswers` 去掉 `version`、`answerFormat`、`step`、`completed`、`scope`），即草稿根上的答案（含 `routes`、`simulationDate`、`firstEntry`、`permits` 等）与 `common`、`settlement`、`mobility`、`citizenship`、`fees` 五段，不含 `scope`；只含可见的答案，去掉未定义的答案、数字列表的空行和空的组（五段与列表行即使为空也保留），对象键按字母排序。只翻页、经 `encodeStoredDraft` 与 `decodeStoredDraft` 存取往返（没有丢弃答案时）都不改变它。

## 4. 步骤、分段与题目

```ts
interface StepView { step: number; title: string; hint?: string; sections: SectionView[] }
interface SectionView { id: string; title?: string; hint?: string; collapsible: boolean }
interface QuestionSection extends SectionView { questions: Question[] }
```

- 第 0 步的第一个分段 `id: 'scenario'` 没有标题，放评估日期 `ca-simulationDate` 和（未锁定范围时）选目标的 `ca-goals`。
- `collapsible`：网页在第 0 步以外、分段多于一个时把分段折起，有错误时展开。App 可以不理会。
- 新西兰：第 0 步的 `hint` 是问卷说明，第一个分段 `scenario` 放 `nz-simulationDate` 和（未锁定范围时）`nz-goals`。分段都没有标题、不折叠，ID 为 `<步骤键>-<序号>`（如 `prv-1`）；整组可留空的分段（英语）有 `hint`。`QuestionSection` 可带 `notice`：所答的所在地与出入境记录对不上时，"居民签证与出入境"步骤放在 `resident.travel` 分段末尾，"递交"步骤放在 `common.residenceFiling` 分段末尾（网页为 `role="status"`）。
- 新西兰绿名单和行业清单每段工作的月数（`…-periods-<n>-monthsInWindow`）带 `max: 1800`（150 年），超过的那一步报 `nz.error.tooLong`；引擎从起算日往后加这个月数，数字极大时会算出无效日期（任务 293）。

### 标准字段类型

| `type` | 值（`value`） | 其他字段 | 编辑 |
|---|---|---|---|
| `boolean` | `'yes'`、`'no'`，或 `options` 里的其他值（如加拿大的 `'not-required'`，表示该条件不适用） | `options`；`blankLabel?`：未答时显示的文字（爱尔兰） | `set` 选项值，`null` 清空 |
| `choice` | 选项值 | `options`；`blankLabel?` | 同上 |
| `multiChoice` | 选项值数组 | `options`（可带 `group` 分组标题）；`canConfirmNone?`：可确认"没有"（爱尔兰） | `set` 整个数组，`null` 清空；含未知选项时不改；可确认没有的题 `set` 空数组回到未答，`confirmNone` 记为"没有" |
| `date` | `YYYY-MM-DD` | `max`（`9999-12-31`）；`canConfirmNone?`：可确认没有这一日期（爱尔兰依亲居住） | `set` 字符串，前后空格去掉，空串、纯空白或 `null` 清空；可确认没有的题另有 `confirmNone` |
| `datetime` | `YYYY-MM-DDTHH:MMZ`（UTC，到分钟） | `max`（`9999-12-31T23:59Z`） | 同 `date` |
| `text` | 字符串 | | `set` 字符串，前后空格去掉，只剩空白即清空 |
| `number` | 数字 | `integer`、`min`（美国可为负的金额没有这一项）、`max?` | `set` 数字或数字字符串，空串或 `null` 清空；非有限数不接受 |
| `group` | 可不适用的组为 `'yes'`/`'no'` | `children`；可不适用的组另有 `options`；`requiredHint?`：与组自己的 `hint` 分开的必填说明（爱尔兰） | `switchGroup` |
| `set` | — | `children`：一组同类答案（逐年报税、成绩、每周各天工时） | 对子项 `set` |
| `list` | — | `rows`：每行是 `group`（一条记录）、`date` 或 `number`（爱尔兰）；`canConfirmNone` | `addRow`、`removeRow`、`confirmNone` |
| `note` | — | 文字在 `label` 里 | 不接受编辑；`required: false`、`state: 'unanswered'`。题目之间的说明文字（任务 213） |
| `month`（任务 211） | `YYYY-MM` | | `set` 字符串，前后空格去掉，空串或 `null` 清空 |
| `date` 的 `alternatives`（德国，任务 211；形状同澳大利亚） | 选了它时等于该选项的 `value` | `alternatives`：只有一个代替日期的答案（`Option`），如德国的"已确认有效期覆盖模拟日""无延期决定"；草稿里存 `null` | `set` 选项值选它，日期字符串填日期，`null` 清空 |
| `list` 的数字行、选项行（任务 211） | 每行一个数字或一个选项 | 行的类型是 `number` 或 `choice`；数字行新建时为空（草稿里 `null`），选项行新建时取第一个选项、没有空选项 | 对行 `set`（选项行不接受空值）；`addRow`、`removeRow` |

所有题目共有：`id`、`label`、`hint?`、`required`、`state`、`error?`，新西兰另有 `windowNotice?`（见下）。

新西兰在上表之外追加的字段形态（类型定义只追加可选属性和编辑动作，加拿大的 JSON 不变）：

| 形态 | 题目 | 编辑 |
|---|---|---|
| 值列表 | `list` 带 `rowType: 'number'`，行是 `number` 题（`<列表>-<序号>`）；`canConfirmNone` 只在可以确认没有的列表为真（如安家承诺的随行家属在境天数），逐年天数不能确认为空 | `addRow` 加一个空值；`set` 行（空串或 `null` 留空这一项）；`removeRow`，删掉最后一个值回到未答；`confirmNone` |
| 日期或固定选项、数字或固定选项 | `date` 或 `number` 带 `alternatives`（各国同一形状，见上表与第 9.3 节），新西兰只给一个选项，如尚未以居民身份入境（`not-yet`，存为 `null`）、父母已完成首次入境（`completed`）、无固定期限（`indefinite`）；选了固定选项时 `value` 等于该选项的值（数字题的 `value` 此时是字符串），`state` 为 `answered` | `set` 选项值即选它；`set` 日期或数字改回填写；`null` 清空 |
| 多选的"以上都没有" | `multiChoice` 带 `canConfirmNone: true`；确认没有时值为空数组、`state: 'none'` | `confirmNone` 为真时取代已选项，为假时改回未答；`set` 空数组即清空 |
| 按区间作答的题 | 任何题可带 `windowNotice`：答案按另一个区间（原评估日或记录的事件日）作答，提示原区间的截止日 | `confirmWindow`：确认仍按当前区间作答，重新标注区间；改答案也按当前区间，但改值列表或记录列表的其中一项时保留原区间，确认后才换。两项税务答案按区间各留一份，改评估日时换回该区间的答案 |
| 四项一组 | 现有 `set`：成绩的子题为 `number`，OET 等级的子题为 `choice`（A、B、C+、C、D、E），子题 ID `<字段>-0`…`-3` | 对子项 `set`；四项全空即未答 |

- `state`：`unanswered`（未答）、`answered`（已答）、`none`（确认没有：列表确认没有记录，可不适用的组选了"不适用"，或可确认没有的多选题、日期题选了"没有"）。布尔题答"否"是 `answered`，值为 `'no'`。组、数值组、逐年报税和列表的行，按它显示出来的子题判断：有子题已答才算已答，隐藏的旧答案不算；可不适用的组选了"适用"本身就是已答。
- `required` 的题目，网页在标签后加 ` *`。组里有必填项时，组的 `hint` 说明"填了这一组的任一项时，标 * 的项目必填"。
- `error` 是该步当前的校验结果。App 可以只在用户尝试前进后显示。

可选属性（任务 213 加入，没有时不出现）：

| 属性 | 用于 | 含义 |
|---|---|---|
| `alternative: { value, label, chosen }` | `date`、`number` | 一个勾选框，用替代值作答（如"尚无""无期限""已确认尚未申报"）。`set` 它的 `value` 即选中，`null` 清空；选中时 `chosen: true`，题目没有 `value`，`state` 为 `answered` |
| `copy: { label, value }` | 可 `set` 的题 | 一个按钮，把另一题的答案填进本题：`set` 它的 `value` |
| `compact: true` | `multiChoice` | 网页把选项分组画得紧凑（小标题，宽屏两列）。App 可以不理会 |

网页的共享渲染器（`app/canada/simulate/fields.tsx`）另有两条画法：只有一个选项、没有分组的 `multiChoice` 画成单个勾选框；页面可传入自己的周边文案（`texts`：占位、添加、删除、确认没有等），默认是加拿大的键。

### 题目 ID

与网页表单元素 ID 相同，也是校验错误的键：`ca-` 加答案路径，以 `-` 连接。

- 分段：`ca`（根）、`ca-residence`、`ca-federal`、`ca-federal-principal`、`ca-pnp`、`ca-pnp-ontario`、`ca-express`、`ca-quebec`、`ca-atlantic`、`ca-family`。
- 字段：`<分段>-<字段>`，组内 `<组>-<字段>`，列表行 `<列表>-<序号>`，行内 `<列表>-<序号>-<字段>`；成绩等数值组 `<字段>-<序号>`；逐年报税 `<字段>-<年份>`；"延至某日"的日期 `<字段>-until`；按路径重复的题 `<字段>-<路径 ID>`，例如 `ca-federal-applications-CA-PNP-signed`。
- 担保群组 `ca-family-province-sponsoredGroups` 的每一行有一道选填的是非题 `…-<序号>-earlierUndertaking`（任务 296，答案是行里的 `earlierUndertaking`）：以前的承诺答“是”，本次新增的答“否”。递交后跨年才审查的，以前的承诺按审查那年的数额计。没有答的行，按“本次申请数”取总额最低的一种算；旧草稿没有这个键，含义不变。

ID 由状态机给出，App 不要自己拼，也不要反解析（路径 ID 本身带 `-`）。

新西兰的题目 ID 同样是网页元素 ID：`nz-` 加答案路径，如 `nz-resident-travel-currentlyInNz`、`nz-trips-0-departed`、`nz-common-dependants-0-prvApplication-trips-1-laterSameDayDeparture`；选目标为 `nz-goals`（网页的勾选框为 `nz-goal-<目标>`）。

### 德国的步骤、分段与题目（任务 211）

- 步骤沿用 `germanySteps`，标题 `de.form.step0`…`step5`，各步提示 `de.form.optional`。分段：第 0 步 `scenario`（无标题：模拟日期、首次入境日、出生日期，未锁定范围时再加选路径的多选题 `de-routes`，选项按定居、入籍、许可存续与自由流动分组）；第 1 步 `history`（无标题，提示 `de.form.historyHint`：许可、出境与逐份文书）；第 2 步四个可折叠分段 `commonIdentity`、`commonLivelihood`、`commonPensionWork`、`commonLanguageHousing`；第 3 步每条有专用题的路径一个分段（`id` 为路径，标题 `de.route.<路径>`，不折叠，R05 与 R05-fast 共用 `R05`）；第 4 步可折叠的 `natIdentity`、`natLivelihood`、`natLanguageConduct`，再加 R08、R16、R17 各自的分段（不折叠）；第 5 步 `fees`（无标题，提示 `de.form.feesHint`）。
- 题目 ID 与网页表单元素 ID、校验错误键相同：`de-<字段>`（第 0、1 步，如 `de-simulationDate`、`de-permits-0-kind`、`de-titles-0-trips-0-outsideArea-0-from`）、`de-common-<字段>`、`de-route-<路径>-<字段>`、`de-nat-<字段>`、`de-nat-<R08|R16|R17>-<字段>`、`de-fees-<字段>`；组内 `<组>-<字段>`，列表行 `<列表>-<序号>`。网页把路径勾选框写作 `de-route-<路径>`。
- `required` 与网页的星号一致：许可的到期日在求职许可、机会卡与后续机会卡时必填；选路径的题网页不标星号，`required` 为 `false`，校验仍要求至少选一条。组里有必填项时组的 `hint` 为 `de.form.optionalGroup`。
- 许可行的种类是庇护程序（`asylum`）时，到期日 `de-permits-<序号>-to` 带提示 `de.form.asylumEndHint`（任务 296）：填这次申请最后的决定日期（获准或被拒都一样），不确定可以留空，证明上的有效期不算；其他种类没有提示。按证明分几行填的，首尾相接或重叠的算同一次程序，四条路径（R05、R06、R07、R09）结果与填成一行相同。前一次被拒、紧接着另行申请的，两行相接，和同一次申请的两张证明分不出来，会连起来算，所以提示写明：申请过不止一次的，只填最后获准的那一次（持其他人道许可的，填签发许可之前的最后一次），以前没有获准的不用填。中间断开的只计签发许可之前的那一次。欧盟长期居留和入籍里，后面没有填因它签发的 `protection` 或 `subsidiary` 的那一次不计，中间接着别的许可也一样，说明请用户补填；那一次没有填决定日期（或勾了续期）、后面又有一次程序的，只有算作同一次才满足的为待确认，两个日期都给；难民定居（R05、R05-fast，SRC-100 § 26 Abs. 3 Satz 1 Nr. 1、Satz 3 Nr. 1）和人道定居（R09，SRC-100 § 26 Abs. 4 Satz 3；SRC-108 Nr. 26.4.8，p151）只计签发相应许可以前的那一次程序，更早、没有获准的程序即使紧接学习或职业培训许可也不计。人道定居可以计入签发许可以前最后一次未获准的程序。前一次没有填决定日期、中间隔着别的许可、后面又有一次程序的，只有算作同一次才满足的为待确认，两个日期都给，并请补填前一次的决定日期。按另一次计算的日期不计前一次。人道定居在最后一次庇护程序和人道许可之间也另有别的许可或中断时，同样比较两种计法，只计程序期间。最后一行留空的，它以前的几行确定计入。留空（或勾了续期）的看不出等待期从哪天开始，凡结论取决于这一点的为待确认，说明写明填上决定的日期可以判断，并给出两个日期：难民定居（R05）和人道定居（R09）是只有从申请日算起才满足的，欧盟长期居留（R06）是申请到签发之间有超过 6 个月的出境、或有在他国被发现无居留权的出境的。填了的，从这个日期到后面第一张庇护或难民许可（`protection`）或辅助保护（`subsidiary`）签发为止都算等待期，多久没有上限，中间另有别的许可行也一样：欧盟长期居留和入籍连等待期一起计入（求职、临时目的许可的日子除外，不计也不中断）；难民定居只计庇护程序，计入等待期的日期在说明里另列。等待期里 6 个月以内的出境不因时间长短中断，回来时没有许可的，说明写明入境资格看不出；其中在他国被发现无居留权的，欧盟长期居留从返回日重新起算，只写这个结论（§ 9b Abs. 1 Satz 5）；超过 6 个月的中断（欧盟长期居留和难民定居里，另持的许可没有因那次出境失效的除外），年限还没有满的，说明写明原因和从哪天起算，并请用户核对（PD-126）。人道定居（R09）的下一行可以是第 5 节的任何许可，只计庇护程序；空档期间有超过 6 个月出境的，或中间另有别的许可、许可断过而只有计入庇护程序才满足的，为待确认。
- 折叠分段的展开：网页另用德国状态机自己导出的 `germanySectionQuestionIds(draft, step)`（不属于契约，App 可以不理会），得到各分段顶层全部题目的 ID（含当前隐藏的）；上次检查的错误落在其中任一题之下时分段保持展开，与原页面相同，改答案把报错的题隐藏后分段也不会突然收起。
- 编辑：清空草稿根上的答案时设为 `undefined`（网页按补丁合并草稿，这样也能清掉），模拟日期清空存 `''`；文本按原样保存，空串清空（网页逐键写回，去空格会吞掉词间空格）；组与列表行内编辑后，`when` 不再成立的子题从该记录删除，组清空后去掉；新许可行为 `{ "kind": "skilled" }`，其余记录行为 `{}`；逐份文书 `titles` 不能确认没有（没有文书会使依赖许可的路径都判为不满足），已是空列表时可以恢复为未答；选项列表没有行即未答，不提供"确认没有"。

### 编辑动作

```ts
type EditAction =
  | { type: 'set'; id: string; value: string | number | string[] | null }
  | { type: 'addRow'; id: string }                    // 列表 ID
  | { type: 'removeRow'; id: string }                 // 行 ID
  | { type: 'confirmNone'; id: string; none: boolean } // 列表没有行时，或带 canConfirmNone 的题：确认没有 / 改回未答
  | { type: 'switchGroup'; id: string; option: string | null }
  | { type: 'confirmWindow'; id: string };             // 新西兰：确认答案按当前区间
```

- 未知或当前不显示的题目（包括草稿不显示的步骤上的题目）、题目不接受的值：返回原草稿，不报错。
- 清空最后一个答案时，空的记录和上层对象一并去掉，引擎读为未答。
- 删掉列表的最后一行，列表回到未答，不是"确认没有"。
- 可不适用的组再次选"适用"不会清掉已填的详情；组标为适用后清空全部详情仍算适用（空对象）。
- 数值组全部清空即为未答。
- 新西兰：随答案隐藏的题目，其答案在同一次编辑里去掉（个别题目隐藏后保留答案，例如未主张的承诺途径的证据）；普通组清空即删除；改出境日时，"同日再次出境"的答案按原出境日保留，改回原日期时恢复；新西兰没有可不适用的组，`switchGroup` 不改草稿。

## 5. 校验

`validateStep` 与 `advance` 的错误都是 `{ [questionId]: message }`。规则：必填、日期有效（四位年份）、非负数、整数、上限、结束日不早于开始日（`from`/`to`、`from`/`until`、`departed`/`returned`、`issued`/`expires` 等），只查可见的题。必填的数值组全空时报在组上，部分填写时报在第一个空项上。

**年份明显打错的日期，状态机不报错**（任务 296，英国问卷同样）。1900 年以前、2100 年以后的年份，例如 0019、2205 或 9999，`validateStep`、`advance` 和读取都照旧接受，已存的草稿、情景和链接才读得回来。但不要拿这样的答案去算：日期运算走不到 9999 年以后，`run` 和 `evaluate` 会抛错；英国离境的返回日是 9999-12-31 的，会逐日数下去，停不下来。网页这样处理：

- 问卷：点“继续”或“查看结果”时先看这一页的日期、月份和日期时间框（`stopAtWrongYears`）。年份在这个范围以外的，停在这一页，在那个框旁边提示，焦点移过去，改好才能继续。提示是 `error.year`；填的是 9999、这一题又可以留空的，用 `error.yearNoEnd`，多一句长期有效、没有到期日的可以留空。
- 已完成的答案（本机草稿、情景、分享链接）里有这样的年份的，当作还没有填完：不出结果，结果页和“假如”写明在哪一步、填的是什么日期（`result.yearToCorrect`），问卷打开到那一步，标出那一项（`mistypedYear`）。在哪一步、是哪一项，靠问卷自己的校验找：把那个日期换成不是日期的值，看 `validateStep` 在哪里多报一个错。隐藏的题不会报，也就不管。
- “假如”：日期框里敲了这样的年份就在旁边提示，改好以前不比较，也不拿它去算。

葡萄牙问卷决定问哪些题时，年份越界或还没敲完的模拟日期按留空处理（`enteredDate`，任务 297）。这包括根据卡片判断是否已到期、两张卡之间是否有空档，以及是否适用修订后的国籍条例。输入值保留，`steps`、`getQuestions`、`activeAnswers`、`resume` 不会因此抛错。模拟日期是这样的年份时，`run` 按 `today` 算。行程返回日等其他答案里的这种日期仍可能让 `run` 抛错，照上面的做法先查。

App 的问卷不经过这些。能选到这个范围以外的，要在进入下一步以前自己查，用同样的范围和文字；出结果以前，已存的答案也要查。不要在敲字的时候查：2029 会先经过 0002、0020、0202。

新西兰另查：填了一组里的任一项时组内必填项、四项一组须填齐或全空、未返境的行程之后不能有更晚的出境、同一离境日同时有返境与未返境的记录（可答"同日再次出境"）、首次入境早于出生日期、永久居民签证早于居民签证，以及前后步骤互相矛盾的答案（所在地、递交时的签证、驱逐责任），报在后一步的题目上。

德国用 `germanyStepErrors(draft, step)`（`lib/germany-draft.ts`），即网页提交时的校验：另有年月格式、已发生事项不晚于模拟日、考试题数 0–33、求职许可与机会卡的到期日；数字列表的空行报在列表上。草稿不显示的步骤没有错误。

## 6. 结果（`run`）

```ts
interface MachineResult {
  policyAsOf: string;                       // 参数核对日期
  shortCircuit?: { reason: string; message: string; sources: SourceView[] };
  columns: {
    id: string; title: string;
    ruleSet: { id: string; kind: 'LAW' | 'ANNOUNCED'; status: 'CURRENT_LAW' | 'ANNOUNCED_NOT_IN_FORCE' | 'IN_FORCE_FUTURE_VERSION'; effectiveFrom?: string };
    pathways: PathwayView[];
  }[];
  resultNotes: string[];
  advice?: { text: string; linkLabel: string; source: SourceView };
  renewedCards?: { to: string; until?: string }[];  // 推算日期时当作按时续期的证件，见下
}

interface PathwayView {
  id: string; title: string;
  status: 'MET' | 'FUTURE' | 'NOT_MET' | 'UNKNOWN' | 'NOT_APPLICABLE';  // 英国另用六态
  summary?: string;
  assumptions: string[]; notChecked: string[]; pendingDetails: string[];
  timeStatus?: 'MET' | 'FUTURE' | 'NOT_MET' | 'UNKNOWN' | 'NOT_APPLICABLE';  // 只按时间条件，与路径状态不同时给出
  dates: DateView[];
  checks: CheckView[];
  decidedBy?: string[];
}

interface DateView {
  type: 'filing' | 'requirementsMet' | 'timeOnly' | 'approval' | 'travel' | 'acquisition' | 'renewalWindow' | 'obligationMet';
  date: string; label: string;
  writeBack: boolean; blockedBy: string[];
}

interface CheckView {
  id: string; title: string;
  status: 'MET' | 'NOT_MET' | 'UNKNOWN';
  applicable: boolean;
  kind?: 'requirement' | 'factor' | 'information' | 'time' | 'budget' | 'afterApproval' | 'alternative';
  explanation: string;
  fee?: { currency: string; amount: number; possibleReducedAmount?: number };
  pendingDetails: string[];
  sources: SourceView[];
}

interface SourceView {
  srcId: string; locator: string;
  url?: string;            // 要打开的链接，已解析到页面和 PDF 页码
  officialUrl?: string;    // 官方地址已失效时被替换的原地址
  kind: 'official' | 'archive' | 'secondary';
}
```

- 结果只含草稿目标（或范围）内的路径。加拿大只有现行法一栏（`ca.current-law-2026-11`，`CURRENT_LAW`），规则集元数据来自 `lib/canada-rule-sets.ts`，与政策页的 changelog 分开存放。
- `kind` 决定网页的分组徽标：只有 `requirement` 与 `time` 是缺口；费用是 `budget`，宣誓是 `afterApproval`，安排就业是 `alternative`，其余指引是 `information`。
- 来源：同一检查项里 `srcId` 与 `locator` 都相同的只列一次。`url` 已按定位解析到具体页面和 PDF 页码，登记为接口地址的 eCFR 换成同一日期的网页版并定位到条款；官方地址失效时换成存档副本并给出 `officialUrl`，`kind: 'archive'`；登记为非政府机构发布的来源（`lib/sources.ts` 的 `secondarySources`）为 `secondary`。加拿大的来源都是官方来源。
- 短路：已是或可能按血统是加拿大公民时只有短路说明，没有栏，来源为 SRC-260 Citizenship Act s.3。

### 当作按时续期的证件（`renewedCards`，任务 283、287）

最后一张证件在评估日还有效、法律上又能续期的，推算日期时到期以后当作按时续期。`renewedCards` 列出这样处理的证件。把评估日期改到它的到期日以后再评估，引擎会当作证件已经过期，与原来结果里的日期对不上，这时要用到这个字段。

- `to` 是填写的到期日，一般不早于评估日。只有日本例外：在留届满后、续期还没处分的特例期间，结果页仍按可能持有处理，这时 `to` 早于评估日。所以只在日期改到比原来的评估日更晚时才问。`until` 是当作续到哪一天为止，没有就是一直续下去。目前只有葡萄牙黄金签证会有 `until`：按录入的出境，续过几次以后停留天数一定不够，推算只算到 `until` 那天。
- 没有这样的证件时没有这个字段：到期日没有填、评估日那天已经过期、证件属于不能续期的种类（如学习停留、国家签证、求职许可）、黄金签证已经续期无望，德国的许可因出境失效，或澳大利亚只评估香港类别、配偶这几条路径（它们按填写的到期日看，不按续期推算）。日本只在选了永住路径、又会用到届满日时才有：短期滞在、没有在留资格、已是永住者和出生后申请都没有。加拿大、新西兰和美国都没有这个字段。
- 德国不推算年限的路径（R09–R12、R14、R16、R17）也看许可是否有效，所以同样给出，首次入境没有填也一样；只评估 R13、R18 时没有，它们不看许可。
- 有的国家有两份证件记录，评估用到的各自的最后一张都会列出，到期日相同的只列一次：西班牙的许可（入籍、国内长居）与欧盟居留史（欧盟长居），爱尔兰的许可与 LTR 登记（LTR 主申请），希腊的许可与希腊蓝卡，英国随行家属本人与主申请人的许可。
- 许可的到期日留空、只在续期一项里填了的卡也会列出：希腊办续期时填的 `currentCardExpiresOn`、`tenYear.cardExpiresOn`、`greekFamily.priorCardExpiry`；爱尔兰评估 EU、WA 永久居留的非欧盟家属，还没有递交（`document.filedOn` 没填）时的 `document.currentCardExpiresOn`。
- 爱尔兰的 IRP 也单独算一张：选了就业、家庭、Stamp 5 或 LTR 路径（`PATHWAY_GROUPS.stamps`，它们读 IRP 的日期）、`registration.irpExpiresOn` 不早于评估日、最后一段许可又是能续期的种类时，列出 `irpExpiresOn`。许可的到期日留空、只填了 IRP 的，或两个日期不同的，都因此有；日期相同的仍只列一次。这一张由 `irelandResult`（状态机的 `run` 也用它）加上，直接调用爱尔兰引擎的结果里没有。
- 状态机的 `run` 照引擎结果（`CountryResult.renewedCards`）原样给出，只有爱尔兰另加 IRP 一张（见上）。西班牙、希腊、马来西亚和英国还没有迁入状态机，从引擎结果里读；英国的说明在 `docs/contracts.md` 第 24 节。

网页"假如"的做法：先用原来的日期、其余改动照算评估一次，从这份结果里读这个字段（例如同时假设没有出境的，停留天数不够的黄金签证又能续期）；新日期（日本是拟递交日期）晚于原来的日期和 `to`、又没有晚于 `until` 时，问是否"当作已按时续期"，默认勾上。不勾就照填写的答案评估。勾上时先照下表改答案再评估，分享链接带的也是改过的答案。

每份记录只改最后一张，也就是开始日最晚的一行，而且它的到期日要在 `renewedCards` 里；最后一张不是它的，这份记录不改。找最后一张时跳过不算证件的行：葡萄牙的 `visa`，以及另有许可在原评估日有效、或以后才开始时的 `protection-pending`（同引擎入口的 `ptRenewalCard`），西班牙 `permits` 里答了 `temporaryProtection` 的、`residence.periods` 里的 `asylum-wait` 与 `temporary-protection`（临时保护与普通许可重叠时，引擎只切掉那几天，普通许可在那以后继续），爱尔兰 `permissions` 里的 `protection-applicant`、`ni-residence`、`parent-covered`，马来西亚的 `unhcr`。同一张证件的到期日在别处又填了一次的，日期相同就一起清空，否则续期那几项仍按旧卡判逾期。

| 国家 | 证件记录 | 勾上时怎么改 |
|---|---|---|
| 葡萄牙 | `permits` | 清空 `to`；有 `until` 的改填 `until`。原来的到期日填进 `recordedTo`，已经有的保留原值，见表下 |
| 西班牙 | `permits`、`residence.periods` | 清空 `to` |
| 希腊 | `permits` 的 `to`、`blueCardMobility.greekBlueCardThrough`；同一张卡又填在 `currentCardExpiresOn`、`tenYear.cardExpiresOn`、`greekFamily.priorCardExpiry`、`euFamily.priorCardExpiry` 的 | 清空 |
| 爱尔兰 | `permissions`、`ltr.registeredPeriods`、`ltr.family` 的 `dependentRegisteredPeriods` 与 `principalQualifyingPeriods`；同一张卡又填在 `registration.irpExpiresOn`、`eu.document.currentCardExpiresOn`、`wa.document.currentCardExpiresOn` 的 | 清空。家属登记那一行的 `dependentResidenceEvidence.to` 跟着清空，这个答案按日期对应到行。`document.filedOn` 已填的，那张卡的到期日不清空：递交时用的就是它 |
| 德国 | `permits`、`mobility.titles`（到期日取两处较早的） | 清空许可的 `to`，同一份文书的 `validTo` 改为 `null`（有效期覆盖评估日；在这里空着表示没有回答）。这张是蓝卡的，`mobility.blueCard.cardHeldAtDecision` 答了"是"的保留。填的月数也要随日期增加，见表下 |
| 日本 | `permanentResidence.evidence.status.expiresOn` | 清空。`run` 核对日期时也这样看（第 10 节）：那天是否在日本、在留是否有效要重新确认，`jp.pr.lawful-filing-status` 是待确认，不是未满足 |
| 马来西亚 | `passes` | 最后有效日必填，不能清空：另加一段同种类的准证，从到期次日起。网页把它的最后有效日写成新日期之后一年；这是假设，只表示那天准证仍有效 |
| 英国 | `timeline.episodes`、`principal.episodes` 里开始日最晚的一段 | `validTo` 必填，不能清空：改到新日期之后 20 年，只表示那时许可仍在续接；原来的到期日填进 `recordedTo`。结果有 `principalSettles` 的，另填主申请人的 `takenAsSettledOn`。新日期晚于 2027-01-27 的，还要看 `skilledWorkerFiveYear.refused`；要多看几个 tax year 的，收入按 `incomeYears[].assumed` 沿用；绑定递交日的答案要重新问。后三项不论勾不勾都要做（都见 `docs/contracts.md` 第 24 节） |
| 澳大利亚 | `visas`（只有 457、482） | 清空 `to`。与香港类别一起评估时，`hongKongPrimaryVisaTerms` 改为"否"：香港类别只算原来那份签证，续签的不算（第 9.5 节）。结果里的 `AU-HK-primary-visa` 会因此未满足，要向用户说明是这个原因 |

葡萄牙的 `recordedTo`（任务 290，做法与英国的同名字段一样）记原来那张卡的到期日：续期不改它的含义，续期后的是另一张许可。

- 离境上限（Lei 23/2007 art. 85 n.º 2 a）按每张许可的有效期分别检查。不填 `recordedTo`，引擎就不知道哪天换的卡，跨续期的离境可能合在一张里（见第 13.4 节）。例：卡 2026-12-31 到期，2026-10-01 至 2027-04-03 离境，两张里各约三个月，没有达到上限；不填的，`PT-B01-CANCELLATION-RISK` 是待确认。次日起的那张以后又在哪天续期，仍是未知的，填了 `until` 也一样。
- 只有这一项检查读它，年限与其他路径不受影响。结果与用户自己录入次日起、到期日留空的续卡相同；有 `until` 的，与逐张录入那几年的续卡不一定相同，因为换卡日还是未知的。
- 问卷不问，也不显示。它留在草稿、分享链接和 `activeAnswers` 里；用户改了这张许可的 `to` 就清掉（`applyEdit` 已处理），新填的就是卡面到期日。不是有效日期的，分享链接整个读不回来，App 存的草稿只丢掉这个字段、不列入 `dropped`。

葡萄牙的 `longTerm.currentCategoryOn`（任务 293）记下"模拟日期当天的居留类别"是为哪个评估日答的，因为评估日改动以后，那天持的证件可能已经换了种类。

- 用 `applyEdit` 改 `pt-simulationDate` 时自动写上原来的评估日，已经有的不动；重新回答类别时清掉。App 直接改草稿里 `simulationDate` 的，类别已答、这个字段还没有时，要自己填上原来的评估日。
- 题目显示的、进评估与 `activeAnswers` 的，都是按现在的评估日换算过的答案（换算办法见第 13.4 节阻断项表 `PT-C01-CATEGORY` 一行）：不能申请的答案在换证以后回到未答，评估日改回去又恢复。
- 问卷不问，也不显示，只留在草稿里。不是有效日期的，分享链接整个读不回来，App 存的草稿只丢掉这个字段、不列入 `dropped`。

德国改了日期，以下几处不论勾不勾都要改，不改就与结果页推算的日期对不上：

- 日期往后改的，`contributionMonths`（养老缴费月数）填了就从原评估日到新日期每满一个月加 1。
- 日期往后改的，`blueCardEmploymentMonths`（蓝卡就业月数）填了、又没有逐月填 `mobility.blueCard.employment` 时，看新日期以前最后开始的一张许可：不是蓝卡的不加；是蓝卡的，从原评估日起每满一个月加 1，前后没有空档的几张蓝卡里最早一张在原评估日以后才开始的，从它的开始日起。加到哪天为止：勾上的，或这张蓝卡没有到期日、还没到期、答了"到期前已申请续期"（`renewing`）的，加到新日期；其余只加到它到期的次日。
- 日期往后、往前改都一样：只对原评估日成立的确认改为没有回答，包括 `mobility.titles` 里 `validTo` 为 `null` 的、`continuingUnder81` 答了"是"的，以及 `cardHeldAtDecision` 答了"是"的。当作已续期的那张证件照上表改。
- 日期往后改的，原评估日以后、到新日期那天已经生效的许可，`mobility.titles` 里没有它的核查时，补一行只含 `kind` 与 `from` 的占位核查。哪些要补、哪些不补，与下文德国"逐份文书（`titles`）"一段相同。

### 换了日期要重新回答的题（任务 289）

有些答案只对原来的评估日有效，例如当天是否在日本；有些材料到新日期已经太旧或到期，例如雇主信、护照。结果页推算日期时当作届时仍满足，把评估日改到那一天再评估，这些答案不能沿用，也不要替用户假设达到：改为没有回答，请用户按新日期再答，没有答的是待确认。原评估日的答案不受影响。

| 国家 | 换了日期不能沿用的 | 新日期才用得上的 |
|---|---|---|
| 爱尔兰 | `work.employerLetterOn`：晚于新日期，或到新日期已超过 `work.upgrade.employerLetterMonths`（3 个月，SRC-384 Stamp 4 Registrations and Renewals (1)–(2)）的；`citizenship.draftStateDebt`（SRC-826 s4(a)(iv)，状态机改日期时已清掉）；`currentLocation` 答了 `elsewhere` 的 | 填过 `citizenship.residenceEvidence` 的，原评估日（前一天所在的年）以后到新日期前一天的各年：新增 `years` 的行，每年至少一件强证明、一件辅助证明（SRC-095 150-Point Rule） |
| 日本 | 状态机改日期时清掉的那些（第 10.4 节）。`permanentResidence.evidence.status.valid` 原来留空、靠 `expiresOn` 判断的，到期日过了以后也要问 | — |
| 德国 | 上面“德国改了日期”第三条列出的确认：`mobility.titles` 的 `validTo`（原来是 `null`）与 `continuingUnder81`、`cardHeldAtDecision` | 同处第四条补上的占位核查：`validTo`、`continuingUnder81`、`noOtherLossEvent`、`trips` |
| 加拿大 | — | `residence.taxYears` 里原评估日没有问到的税年 |
| 马来西亚 | `passportExpiry`：到新日期剩余有效期不够所选路径要求的 | — |
| 英国 | 见 `docs/contracts.md` 第 24 节 | 同左 |

- 哪些题要重新回答，可以比较三份草稿的 `getQuestions`：原草稿、只改日期的草稿、再写进这一天的答案的草稿。只改日期以后是 `unanswered`、原来有答案或没有显示过的，就是要问的题；写进答案以后才出现的题也是。原来显示了、用户留空的不问（日本的 `status.valid` 除外）。
- 网页"假如"（`apps/web/lib/dated-questions.ts`）就是这样取题，放在日期下面，默认没有回答；答案用 `applyEdit` 写进比较用的草稿，跟着日期走：换一个日期重新问，换回来还在，"重置"清掉，分享链接带着。马来西亚的护照到期日、爱尔兰以后各年居住证明的勾选框不经 `applyEdit`，也按日期分别记，第一次换到的日期同样是没有回答。日本高度人材某一天的积分证据有三十来题，不在这里问，仍请用户到问卷填。
- 从结果页的日期（或按日期判断的条件）点进网页"假如"，日期控件直接填好那条路径给的日期：有 `earliestDate` 的用它，没有的用 `timeEarliestDate`；不晚于原评估日的不填。链接在新标签页里单独打开、不知道点了哪一条的，取第一条有日期可去的路径。各国一样（任务 293）。
- 护照、雇主信这类材料，用户填的日期到新日期还有效的，照用，不问。
- 不能靠回答解决的：政府还没有公布新日期那一年数额的（例如希腊最低工资、西班牙 IPREM），仍是待确认。

### 日期类型与回写

| 类型 | 含义 | 可回写 |
|---|---|---|
| `filing` | 所有已评估条件在这天都满足，可递交 | 是 |
| `requirementsMet` | 预计满足已评估条件的日期，不是可递交日 | 是 |
| `timeOnly` | 只按居住或在留年限算出的日期，其他条件另需满足 | 是 |
| `approval`、`travel`、`acquisition`、`renewalWindow`、`obligationMet` | 审批相关日、出入境日、取得日、续期窗口日、维持身份的义务重新满足的日期 | 否，只在结果页显示 |

可回写的三类，只有结构性障碍阻断回写：路径不适用、缺少或失去前置身份、法定禁令。准备事项不阻断：未签字、未缴费、材料未备齐、考试、尚未到来的税年。`blockedBy` 列出阻断的检查项。

加拿大：

| 路径 | 日期 | 类型 | 回写 |
|---|---|---|---|
| `CA-CITIZENSHIP` | 推算签署日这天全部条件都满足（路径 `FUTURE`） | `filing` | 是 |
| `CA-CITIZENSHIP` | 居住天数满足日（`timeStatus`，其他条件未满足或待确认） | `timeOnly` | 按那一天核对 `CA-R07`（永久居民身份及条件）、`CA-R12`（移除令、安全宣告、返加授权）、`CA-R13`（现行服刑、刑事程序、战争罪）、`CA-R14`（定罪、虚报、撤籍、特别禁项），有 `NOT_MET` 即阻断 |
| `CA-RESIDENCY` | 居住义务满足日、只按天数的满足日 | `obligationMet` | 否 |
| 其他 8 条 | 不给日期 | — | — |

阻断项按日期当天核对：例如定罪禁项看签署日前四年（Citizenship Act s.22(2)，SRC-260），评估日在禁期内、到居住天数满足日已过禁期时，不阻断那一天。

### 新西兰

一栏 `nz.current-law`（`CURRENT_LAW`），规则集元数据来自 `lib/new-zealand-rule-sets.ts`；没有短路；引擎引用的来源都是政府来源。检查项的 `kind` 与网页结果相同：费用与征费为 `budget`，不决定结论的宣誓与投资者获批后的条件为 `afterApproval`，较长旅行条件的依据为 `alternative`，其他不决定结论的条件为 `information`，其余为 `requirement` 或 `time`（只有这两类是缺口）；路径不另给 `decidedBy`。

| 路径 | 日期 | 类型 | 回写 |
|---|---|---|---|
| `NZ-PRV`、`NZ-CITIZENSHIP` | 全部条件满足（`MET` 当天或 `FUTURE` 推算日） | `filing` | 是 |
| `NZ-PRV`、`NZ-CITIZENSHIP` | 年限满期日（`timeStatus: 'FUTURE'`，其他条件未满足或待确认） | `timeOnly` | 按那一天核对下列结构性障碍，有 `NOT_MET` 即阻断 |
| `NZ-SMC`、`NZ-GREEN-LIST`、`NZ-SECTOR`、`NZ-P7`、`NZ-P8`、`NZ-P10`，以及申请居民签证或 Business Investor 工签的 `NZ-P9` | `MET` 当天 | `filing` | 是 |
| `NZ-P9`：Active Investor Plus 的投资条件目标 | `MET` 当天（获签后的投资条件已满足） | `obligationMet` | 否 |
| `NZ-TRAVEL` | 计划首次居民入境日（`FUTURE`）与 `MET` 当天 | `travel` | 否 |

年限满期日只按时间条件推算，日期取引擎已有的推算：永久居民签证为标准在境推算（持签与首次居民入境满 730 天、两个区间各 184 天，SRC-072 RV2.5、RV2.5.1），入籍为在境达标日（SRC-070 s8(2)(b)），澳大利亚依据从首次到埠获发居民签证之日起算。承诺证明（`NZ-P2-2`）在评估日已满足、持签或首日（`NZ-P2-1`）未满足（或宗教工作者首次居民入境后 5 年未满，SRC-073）时，按满足的方式取日期：只有投资、经营或旧投资者方式与区间天数无关，日期只按持签与首次居民入境各满 730 天（SRC-072 RV2.5(a)(i)、(b)，宗教工作者另须满首次居民入境后 5 年，SRC-073），且这一天须早于投资与经营的暂停日（RV2.5 Note，SRC-071 s72(1)，参数 `commitmentSuspendedFrom`），否则按下面的税务或标准推算；主张税务居民且 IRD 证明已满足时，按两个区间各 41 天推算（RV2.5.5）；靠普通天数或安家方式满足时用标准推算——区间按申请日往前数，日期后移区间也随之改变。几种方式都满足时取能确定的最早一天。单人按推算日给时，假定按区间作答的承诺证据在那一天仍成立：税务方式的 IRD 证明与协定居民答案，经营方式（RV2.5.15）连续成功经营的月数与认证账目。时间已满足（`NZ-P2-1`、`NZ-P2-2` 都满足，宗教工作者另须已满 5 年）、或路径已是 `MET`/`FUTURE` 时不给；投资类、随同者、澳大利亚到埠居民签、已失效的签证和失效之后（PD-088）没有这项推算。同表永久居民签证的日期取主申请人与每位按自己记录评估的随行家属（独立获签者）中最晚的一天：主申请人或家属今天已可递交（路径为 `MET`，不论路线，含投资类与澳大利亚依据）时按评估日，家属为 `FUTURE` 时按其推算日，否则按与主申请人相同的规则推算的年限满期日（家属不看澳大利亚依据：问卷只问主申请人这一项，家属的单独评估也按标准路线）；有一位家属这几种都没有时，同表路径不给。有单独评估的家属时，取出最晚的一天后再以那一天为评估日复核一次：主申请人与每位单独评估的家属的 `NZ-P2-1`、`NZ-P2-2`（投资类为 `NZ-P2-3`）都为 `MET` 才给，否则同表路径不给，也不往后另找日期——各人自己的日期可能靠投资、经营或旧投资者方式（只看持签，且早于暂停日），或按区间往前数天，到更晚的那一天未必仍满足。复核时所在地按下文"按那一天核对"的规则换成那一天的，其余答案按原样读，按区间作答的证据（如 IRD 税务居民证明、经营账目）在那一天读作未答，所以参与复核的人在那一天只能靠这类证据表明承诺时，同表路径也不给；没有单独评估的家属时只有主申请人自己的日期，不复核，仍假定这类证据在推算日成立。PRV 角色为随同者的家属（跟随同表主申请人或原主申请人，RV1.20）、没有自己的永居记录或须个案复核的家属不影响日期，其检查项待确认时同表路径本身仍是 `UNKNOWN`。`NZ-C2`、`NZ-RESIDENCE-FILING` 按全家判断，所以随行家属的品格禁令或递交资格也会阻断那一天的回写。

结构性障碍（只有这些阻断回写）：

- `NZ-PRV`：`NZ-P2-6` 原申请身份与首次居民入境（SRC-072 RV1.5(d)、RV1.20）、`NZ-P2-5` 驱逐责任与入境禁令（SRC-230 RV2.1(b)–(d)）、`NZ-RESIDENCE-FILING` 递交资格（SRC-071 s71、s150、s75A）、`NZ-C2` 未获特别指令的法定品格禁令或被拒的品格豁免（SRC-240 A5.5–A5.20）、`NZ-RV-FORMER` 前居民的不利记录（签证已失效时才有，SRC-230 RV1.25）。
- `NZ-CITIZENSHIP`：`NZ-P3-1-STATUS` 无限期居留权与签证条件已满足或取消（SRC-070 s8(2)(a)、s8(3)）、`NZ-P3-3` s9A 定罪禁止期与针对申请人本人仍有效的保护令（SRC-231 pp12–17）。

身份文件、费用、体检与警方证明、英语、居住意图、公民考试、承诺证据与永久居民签证的附加条件（`NZ-P2-4`）是准备事项，不阻断。按那一天核对：以年限满期日为评估日重算一次，只读该路径的阻断项；例如 s9A 非监禁定罪禁止期为 3 年，评估日在禁期内、到年限满期日已过禁期时，不阻断那一天。所在地的答案（"现在是否在新西兰"、递交地、宗教工作者的在境答案，随行家属的递交地与"现在是否在新西兰"）只说明评估日那天：重算时换成各人已录入行程推出的那一天所在地——行程之外与出入境当天按在新西兰（与推算的假定相同），行程中按在境外；推不出时（评估日答在境外或未答而没有已录入的行程覆盖评估日、那一天在未填返境日的出境中，或出入境记录冲突）去掉这些答案（引擎 `nzRequestOn`，读法同 `nzLocationOn`）。所以评估日正在已录入的短期出境中，不会被当作旅行条件到期时仍在境外而判签证失效。

入籍的附加条件阻断、永久居民签证的不阻断，口径不同的理由：入籍的 s8(2)(a) 要求有权无限期留在新西兰，s8(3) 规定附加条件既未完全满足也未取消时不视为有此权利（SRC-070 p12–13），附加条件是法定前置身份的一部分，未满足即尚无前置身份，与加拿大 `CA-R07` 同口径，所以随 `NZ-P3-1-STATUS` 阻断；永久居民签证的 `NZ-P2-4` 是 INZ 指引 RV2.5(d) 的申请条件（SRC-072），属于可以补足的准备事项。`NZ-P3-3` 合并了 s9A 的法定定罪禁止期（SRC-070 p16；SRC-231 p12）与 DIA 对良好品格（s8(2)(c)，SRC-231 pp12–13）的判断，针对申请人本人仍有效的保护令属于后者（SRC-231 p15），引擎把两者报在同一检查项里。重算那一天时，除所在地外答案按原样读：例如评估日仍在生效的保护令视为那天仍在生效，评估日未满足的附加条件视为那天仍未满足。

德国（任务 211）：只有现行法一栏（`de.current-law-2026-11`，`CURRENT_LAW`），规则集元数据来自 `lib/germany-rule-sets.ts`。结果只含草稿 `routes` 的路径；检查项 `kind` 与网页结果页相同（`classifyGermanyChecks`：费用为 `budget`，庄严声明与证书为 `afterApproval`，程序性说明为 `information`，年限项为 `time`）。德国没有短路，`resultNotes` 为空。

| 情形 | 类型 | 文案 | 回写 |
|---|---|---|---|
| R01–R08（含 R05-fast）、R15 的路径 `MET`（`earliestDate` 为模拟日）或 `FUTURE`（`earliestDate`） | `requirementsMet` | `de.result.earliest` | `MET` 是；`FUTURE` 时其他条件是按模拟日评估的，按那一天核对本路径的阻断项，有 `NOT_MET` 即否 |
| 上述路径给出 `timeEarliestDate`（只按时间条件，其他条件未满足或待确认） | `timeOnly` | `country.timeDate` | 按那一天核对本路径的阻断项，有 `NOT_MET` 即否 |
| 上述路径的时间条件在模拟日已满足（`timeStatus` 为 `MET`，引擎不给 `timeEarliestDate`） | 不给日期，只给 `timeStatus` | — | — |
| R00 的 `earliestDate`（及 `timeEarliestDate`） | `obligationMet` | `de.result.earliest`（及 `country.timeDate`） | 否 |
| R09–R14、R16–R18 | 不给日期 | — | — |

许可在模拟日已经失效（AufenthG § 51：离境，或撤回、废止、驱逐等事由）、又没有录入之后的许可时，没有许可可以持有到某一天，不给日期；录入了的，从那张许可起重新计算（任务 293）。企业经营（`DE-C34-time`）、子女（`DE-C36-time`）、配偶（`DE-C38-time`）、公务员（`DE-C41-time`）的时间条件，以及填了主管机关确认起算日的人道定居（`DE-C32-time`），按所填的起算日算，也一样：最后一张许可因撤回、废止、驱逐等失效（逐份文书里 `noOtherLossEvent` 为否，§ 51 Abs. 1 Nr. 2–5a）、后面没有新许可的不满足；后面录了新许可、所填起算日更早的，从新许可的生效日起算。人道定居确认的起算日不早于新许可以前最后一次庇护程序的开始日的，照用；更早的可能只计入了没有录入的庇护程序（§ 26 Abs. 4 Satz 3），子女填的国外上学天数可能都在新许可以前，结论取决于这一点的为待确认。人道定居未填确认起算日的也从新许可起算（SRC-100 § 51 Abs. 1 Nr. 2–5a），直接接在新许可以前的庇护程序仍按 § 26 Abs. 4 Satz 3 计入。庇护程序中的居留不属于居留许可（SRC-100 § 4 Abs. 1 Satz 2）。人道定居在许可失效后尚未录入新许可，或新许可尚未生效时，时间条件不满足，已填确认起算日的也一样。说明写明许可已失效、时间要从下一张许可起重新计算，并写明尚未录入或新许可的生效日。新许可已生效且确认起算日可以是其前的庇护程序开始日时，照确认日期算。网页“假如”的时间条件按录入的最后一张许可判断是否给换日期的链接，所以录了尚未生效的新许可也可以换日期。`DE-C63-current`、`DE-C64-settlement` 看模拟日当天或之前生效的最后一张许可，那张许可已因撤回等事由失效时不提供假设没有离境的链接。模拟日当天还在境外的：填了计划返回日的，返回以后的日期以那天返回为前提，写在该路径的 `summary` 里；逐份文书里的这次离境没有填返回日、出境记录里也没有的，不给模拟日以后的日期，时间条件的说明里请用户补计划返回的日期。

"按那一天核对"：照加拿大，用同一份答案、`simulationDate` 为该日期、`routes` 只含该路径重算一次引擎，读下表列出的检查项。只收结构性障碍：缺少或失去前置身份，以及法定禁令；生计、保险、养老月数、语言、知识考试、住房、证件与身份证明、声明、费用、尚待机关决定的事项、就业许可等准备事项不阻断，`UNKNOWN` 也不阻断。AufenthG 为 SRC-100，StAG 为 SRC-101。

| 路径 | 阻断项 |
|---|---|
| 各定居路径（R01–R06、R15） | `DE-C06` 安全方面的拒绝理由与驱逐利益（AufenthG §§ 5 Abs. 1 Nr. 2, Abs. 4, 9 Abs. 2 Nr. 4, 9a Abs. 2 Nr. 5, 54）；`DE-C63-current` 本路径所依赖的许可仍有效（AufenthG §§ 51 Abs. 1–4, 7, 9–10, 81 Abs. 4） |
| R03 | 另加 `DE-C19` 决定日仍持有效蓝卡（AufenthG § 18c Abs. 2 Satz 1） |
| R04 | 另加 `DE-C22` 与德国公民的亲属关系及在德实际家庭生活（AufenthG § 28 Abs. 1–3） |
| R05、R05-fast | 另加 `DE-C24-title` 现持保护或重新安置许可且没有撤回事由（AufenthG §§ 26 Abs. 3 Sätze 1, 3, 6, 104 Abs. 5）、`DE-C24-notice` BAMF 没有发出所列的剥夺、废止或撤回通知（AufenthG § 26 Abs. 3 Satz 1 Nr. 2, Satz 3 Nr. 2） |
| R06 | 另加 `DE-C27` 不属于欧盟长期居留排除的身份（AufenthG § 9a Abs. 3） |
| R15 | 另加 `DE-C42-family` 夫妻共同生活已结束且原配偶持指定永久许可（AufenthG §§ 28 Abs. 3, 31 Abs. 3） |
| R07 | `DE-C46` 外国人或无国籍人（StAG §§ 8 Abs. 1, 10 Abs. 1 Satz 1）；`DE-C47` 合法惯常居住与可入籍的居留身份（StAG § 10 Abs. 1 Satz 1 Nr. 2）；`DE-C52` 超出 StAG § 12a 的刑事记录（StAG §§ 8 Abs. 1 Nr. 2, 10 Abs. 1 Satz 1 Nr. 5, 12a）；`DE-C53` StAG § 11 排除事由与安全核查；`DE-C53-bar` 入籍禁止期（StAG § 35a，生效日见 SRC-150）；`DE-C63-current` |
| R08 | R07 各项，另加 `DE-C56` 与德国公民的婚姻或登记伴侣关系及家庭生活（StAG § 9 Abs. 1）、`DE-C57` 关系因死亡或依法终结后的例外（StAG § 9 Abs. 2） |

混有结构性与准备性事实的检查项，按它 `NOT_MET` 的原因判断：

- `DE-C46` 同时核对国籍、身份证明与行为能力或代理；只有回答不是外国人或无国籍人（`foreignNationalOrStateless` 为否）时阻断，身份证明与代理属于准备事项。
- `DE-C06-authority` 与 `DE-C06` 在同样情形下为 `NOT_MET`，前者是程序性说明，只列 `DE-C06`。
- `DE-C56` 的 `NOT_MET` 也可能来自机关拒绝不计长期分居期间的决定；分居影响的是与德国公民的共同生活，按结构性处理。
- `DE-C21-job`（岗位、合同、执业许可与 § 19f 排除）、`DE-C02`（入境签证）按准备事项处理，不列入。

阻断项按日期当天核对：例如蓝卡在模拟日之后才生效时，`DE-C19` 在模拟日为 `NOT_MET`，到只按时间推算的日期已持卡，就不阻断那一天；路径 `FUTURE` 时德国孩子在模拟日未成年、到 `requirementsMet` 那天已成年，R04 被 `DE-C22` 阻断。

逐份文书（`titles`）是按模拟日核查的：模拟日之后才生效、`titles` 里又没有种类与生效日都相同的一行的许可，在那一天按只含种类与生效日的占位核查评估——失效事由与出境没有答案，`DE-C63-current`（R03 还有 `DE-C19`）按待确认处理，不阻断；许可本身的到期日与续期答案照常并入（那一天已过到期日、又答了没有续期时仍为 `NOT_MET`）。例外是推算日期时按到期后按时续期计的最后一张许可（`germanyPermitToRenew`）：核对那一天时不看它的到期日和文书的到期日，因为日期本身就建立在按时续期上；求职许可、机会卡、临时目的等不能一直续期的许可不在此列。为这份许可单填的一行（带生效日）照常评估，有失效事由即阻断；`titles` 里已有同种类、没填生效日、又没匹配到模拟日许可的一行时，这一行就是将来许可的核查，不为该种类补占位行，由引擎照原样用这一行评估。`titles` 为空列表时按没有文书评估，不补占位行。引擎在模拟日的结果不变。网页"假如"把日期改到这张许可生效那天或以后时，也补同样的占位行（两处共用 `lib/germany-draft.ts` 的 `laterPermitReviews`）。

`run` 也接受还没完成的草稿（App 可能在完成前计算）：校验在前进时会拒收的答案（必填缺失、读不出的日期或年月、负数或非整数、未填完的行或记录等，即 `germanyStepErrors` 报错的题）连同它所在的整条答案略去再评估，列表或组按未答处理；模拟日期读不出时按 `today` 评估。略去的答案可能藏着结构性障碍（例如 `titles` 里一份有失效事由的文书，再加一行没选种类的文书后整条 `titles` 被略去），所以草稿有任一可见步骤过不了校验时，所有日期都不可回写（`writeBack: false`），`blockedBy` 照常列出。已完成的草稿没有这样的答案，结果与网页相同，回写按上面的规则判断。

## 7. 本地存取

```ts
encodeStoredDraft(draft) // → { country: 'ca', draft }
decodeStoredDraft(value, today) // → { status, draft?, dropped }
```

| `status` | 含义 |
|---|---|
| `intact` | 按当前版本原样读出 |
| `migrated` | 旧版本无损转换（加拿大目前只有第 1 版，不会出现） |
| `partial` | 有答案不再合乎题目，已丢弃并在 `dropped` 列出题目 ID；或已完成的草稿过不了现在的校验，已改回未完成（此时 `dropped` 可以为空） |
| `unreadable` | 不是加拿大草稿、版本不认识、范围无效，或 `answers` 不是对象，没有恢复任何内容；调用方保留原文 |

- 丢弃以题目为单位：值的类型不对、选项不存在、列表或日期列表的某一行读不了、逐年报税的某一年读不了。整段不是对象时丢弃整段（如 `ca-federal`）。评估日期读不出时用 `today`，并列入 `dropped`。
- 一个列表、日期列表、逐年报税、按路径重复的题或普通组，里面的内容全部被丢弃时回到未答，不会变成"确认没有"或空记录；可不适用的组仍算"适用"。
- 范围以草稿里的 `scope` 为准：`goals` 与范围不一致时改为范围并列入 `dropped`（`ca-goals`）。
- 网页的分享链接和本机草稿仍用严格读取（`decodeCanadaDraft`）：有一处不合即整份不读，已完成但过不了校验的草稿也不读；严格读取不保留 `scope`，带范围的链接在网页上按普通草稿打开。没有范围的草稿，严格读取通过时宽松读取必定是 `intact`。

新西兰（`{ country: 'nz', draft }`）：

- `intact`：本机草稿的严格读取（`decodeStoredNzDraft`：保留隐藏答案与区间历史，旧答案按 `upgradeAnswers` 升级，旧答案的区间按原评估日标注）通过，且目标与范围一致。
- `partial`：丢弃以题目为单位，结构检查与严格读取相同（值的类型不对、选项不存在、区间截止日不是日期）；组或列表本身不是对象或数组时整题丢弃，列表某一行不是对象时只丢该行（如 `nz-trips-1`），全部行被丢弃时回到未答；评估日期读不出时用 `today` 并列入 `nz-simulationDate`，目标读不出或与范围不一致时列入 `nz-goals`；已完成但过不了校验时改回未完成（与严格读取一样，同一离境日返境记录冲突不算）。与严格读取一样，草稿不显示的答案不检查。
- `unreadable` 与加拿大相同。网页的分享链接与本机草稿仍用严格读取（`decodeNzDraft`、`decodeStoredNzDraft`），行为不变，不保留 `scope`。

德国（任务 211）：`encodeStoredDraft(draft)` 给出 `{ country: 'de', draft }`，`draft` 与网页本机保存的形状相同（`storeGermanyAnswers`：各段里待答的是否题写为 `null`，数字列表的空行不存），所以网页存的草稿经 `decodeStoredDraft` 读出为 `intact`。

| 情形 | `status` | `dropped` |
|---|---|---|
| 每个答案的类型都对（含隐藏的），严格读取（`decodeGermanyDraft`）通过，没有旧版答案，范围与 `routes` 一致 | `intact` | 空 |
| 没有版本号的旧时间线草稿，按 `migrateLegacyGermanyDraft` 换写 | `migrated`（换写后已完成却过不了现在校验而改回未完成时为 `partial`） | 空；旧迁移本来就略去读不了的行或数值，不逐项列出 |
| 旧版生计题（`livelihoodConfirmed`）、§ 51 旧题（`noListedExpulsionInterest`）答"是"，换写为现在的题 | `migrated` | 空 |
| 上述旧题答"否"，读作未答 | `partial` | `de-common-livelihoodAuthority`、`de-titles-<n>-noDisqualifyingExpulsionInterest` |
| 类型不对、选项不存在、读不了的行或列表项、无效日期 | `partial` | 按题目列出（列表行与列表项为 `<列表>-<序号>`）；模拟日期读不出时用 `today` 并列入 `de-simulationDate` |
| 已完成但过不了现在的校验 | `partial`，改回未完成并停在第一个有错的步骤 | 可以为空 |
| 有 `scope` 但 `routes` 与范围不一致 | `partial`，`routes` 改为范围 | `de-routes` |
| 不是德国草稿、版本不认识、答案格式不认识、五段中有不是对象的、范围无效 | `unreadable` | 空 |

- 一个组、列表或选项/数字列表，里面的内容全部被丢弃时回到未答，不会变成"确认没有"。宽松读取只保留问卷里有的题目；草稿不显示的步骤也一并读取，留作隐藏答案。先查每个答案的类型（隐藏的也查），再判断步骤与校验，因为它们要读这些答案。空字符串的日期算无效（问卷清空日期时去掉这一项，只有模拟日期存空字符串）。
- 网页的分享链接与本机草稿仍用严格读取，严格读取不保留 `scope`。

## 8. 迁入其他国家时

- 新建 `<国家>-machine.ts` 满足 `QuestionnaireMachine`，网页问卷页改为按 `getQuestions` 渲染；组件里的显示条件、联动、作废与写回都移入状态机。
- 字段类型不够用时在 `machine.ts` 扩展，不要在国家模块里自定义渲染约定。
- 规则集元数据拆到 `<国家>-rule-sets.ts`；给引擎与参数补 `/<国家>` 子路径，单独打包时只含该国与共享模块。
- 结果里的日期逐个给出类型和回写判断，阻断项按国家显式列出。

## 9. 澳大利亚（任务 210）

`australiaMachine` 满足 `QuestionnaireMachine<AustraliaDraft, AuFullPathId>`，`country: 'au'`，草稿格式版本 `1`。网页 `australiaModule` 的新建草稿与结果加工调用它，问卷页 `app/australia/simulate` 按 `steps`、`getQuestions` 渲染，编辑都经 `applyEdit`。

- 值导入只到达澳大利亚引擎与参数的子路径、`lib/{australia-machine,australia-draft,australia-fields,australia-rule-sets,country-name-table,machine,dates,source-link,sources,source-pages}.ts`、`i18n/countries/australia*.ts` 与 `i18n/machine.ts`；`apps/web/test/australia-machine.test.ts` 第一项测试核对这张清单。以 `@uk-immigration/engine/australia` 为入口单独打包时只含 7 个澳大利亚引擎模块、澳大利亚参数和 `dates`、`pilot`、`rule`。
- 规则集元数据在 `lib/australia-rule-sets.ts`（一栏，`au.current-law-2026-11`，`CURRENT_LAW`）。

### 9.1 草稿与范围

草稿是扁平对象，答案就是引擎请求的键（`AuFullRequest` 去掉 `locale` 与 `pathways`），另有 `version`、`step`、`completed`，以及网页对比页才有的 `noTrips`、`visitorEvidenceFrom`：

```json
{
  "version": 1,
  "step": 0,
  "completed": false,
  "simulationDate": "2026-12-09",
  "scope": ["AU-189-PT", "AU-190"],
  "visas": [{ "subclass": "491", "from": "2023-12-01" }],
  "skills": { "invitations": { "AU-190": "awaiting" } }
}
```

可作 `scope` 的值（`scopes(locale)` 给出中英文名称）：

| 值 | 名称 |
|---|---|
| `AU-186-TRT` | 雇主担保永久居留（186 临时居留过渡） |
| `AU-186-DE` | 雇主担保永久居留（186 直接申请） |
| `AU-189-PT` | 独立技术移民（189 打分类） |
| `AU-190` | 州或领地提名技术移民（190） |
| `AU-191` | 偏远地区永久居留（191 临时签证转永居） |
| `AU-189-HK` | 独立技术移民（189 香港类别） |
| `AU-191-HK` | 偏远地区永久居留（191 香港类别） |
| `AU-PARTNER` | 配偶移民（820 → 801 或 309 → 100） |
| `AU-858` | 国家创新签证（858） |
| `AU-RRV` | 居民返程签证（155 或 157） |
| `AU-CITIZENSHIP` | 授予澳大利亚公民身份 |

推荐的 App 模板：

| 模板 | `scope` |
|---|---|
| 雇主担保 186 TRT | `['AU-186-TRT']` |
| 191 | `['AU-191']` |
| 配偶 820/801 | `['AU-PARTNER']` |
| 技术移民 189/190 | `['AU-189-PT', 'AU-190']` |
| 入籍 | `['AU-CITIZENSHIP']` |

191 不带 191 香港类别：两者的前置签证不同（491/494 与香港特区或 BN(O) 护照加 457/482/485），适用人群不重叠。香港护照持有人可另建 `['AU-189-HK', 'AU-191-HK']`。

- `createDraft({ today, scope })`：范围是非空、无重复的路径子集，按上表顺序保存；无效或为空时抛错。新草稿的评估日期就是 `today`。
- 有范围的草稿不问 `au-pathway`，评估集合就是范围（引擎请求的 `pathways`）。步骤、分段、题目、校验、规范化答案与结果都按范围裁剪：一个字段只在范围内至少一条路径读它时显示。"字段 → 读它的路径"对照表是 `lib/australia-fields.ts` 的 `australiaFieldPathways`，键为不带行号的答案路径，没列的子字段随所在记录或组。对照按网页的读法整理：网页一条路径的草稿保留它所显示步骤的全部答案，所以第 2–5 步只列这一步对应的路径。几处要注意：
  - 居民返程签证读配偶记录里的两项：没有逐签证证据、一般 8503 题未答时，引擎用 `partner.noFurtherStay` 代替，`partnerApplication.lodged` 决定是否同一递交日（`australia-check.ts` 的 `withNoFurtherStay`）。所以 `['AU-RRV']` 的第 5 步显示这两题。
  - 186 TRT 与直接申请都显示两类提名：提名清单里有任一记录时，没列的类别按"没有提名"处理。
  - 190 不读 `section48History`（SN 类列在 reg 2.12，境内递交不受 s 48 限制）。
  - `skills.points.regionalCampusAndResidence` 只有 190 读：2027-07-01 起的打分表只给州或领地提名者偏远地区学习加分。
- 打分题随递交日变化（任务 251，SRC-680 F2026L01742）。`au-skills-points` 在评估日早于 2027-07-01 时按现行打分表提问，该日及以后按新打分表提问（参数 `pointsReform.newTestFrom`；两张表各自独有的字段在 `australia-fields.ts` 的 `currentTestOnly`、`newTestOnly`，`australiaSkillsFields(draft)` 给出当天的题）。学历、澳洲学习和社区语言两张表共用，新表的学历选项后面带新分数。不问的那一套留在草稿里：提交时不检查，`activeAnswers` 和引擎请求里都没有；改回日期时照原样显示。网页的分享链接与对比页保留两套，跨过这一天再改回来仍能评估。邀请下的 `partnerPointsLost` 一题两张表都问，提示随之换：现行表的伴侣一项按现在的情况填，新表按获邀时的情况填（任务 274）。
- 没有范围的草稿就是网页草稿：第 0 步可选单条路径或全部，步骤按所选路径裁剪，步骤内不裁剪。网页不会产生带范围的草稿；分享链接与网页本机草稿用严格读取（`decodeAustraliaDraft`），不保留 `scope`。

多条路径的范围：

- 显示的步骤、分段与字段是各路径的并集；访客签证每行显示哪些证据题，按范围内各路径的递交日与豁免范围取并集（不带范围、评估全部路径时仍只用 858 与配偶两个上下文）；一般 8503 题在范围含配偶以外的签证路径时显示，只有配偶时按配偶递交日的规则判断。范围同时含配偶与其他签证路径时，第 0 步"已确认未获豁免"的提示与记下的日期是一般递交日（与评估全部路径时相同，配偶上下文排在最后）；配偶原合并递交日在第 5 步的 820 历史签证证据确认。
- 评估时引擎请求带 `pathways: scope`；满期日复核只评当条路径。每条路径的结果与它单独作范围时逐字节相同，只有一个例外：
  - 引擎对配偶以外的签证路径有回退（`australia-check.ts` 的 `withNoFurtherStay`）：一般 8503 题未答、签证记录里没有逐签证的访客签证证据、并且没有合并配偶申请或其递交日就是评估日时，这些路径的 8503 核对读 `partner.noFurtherStay`。范围含 `AU-PARTNER` 或 `AU-RRV` 时第 5 步保留这一题，于是同一范围里的其他签证路径（186、189、190、191、858 各类）可能读到它，与单独作范围时（这一题被裁掉）不同：例如 `['AU-186-TRT', 'AU-PARTNER']` 里 TRT 的 `AU-lodgement-location` 按配偶的 8503 答案判断，单独作范围时为待确认。这是引擎现有语义，状态机不改。
  - 一般 8503 题已答、有逐签证证据或合并申请在别的日子递交时没有差异；范围不含配偶与返程签证路径时也没有差异。`apps/web/test/australia-machine.test.ts` 固定这一行为。

### 9.2 题目 ID

与网页表单元素 ID 相同：`au-` 加答案路径，以 `-` 连接。顶层答案 `au-<字段>`（如 `au-firstArrival`、`au-visas-0-subclass`），记录内 `au-<记录>-<字段>`（如 `au-fees-additionalAdults`、`au-skills-invitations-AU-190-issued`），成绩 `au-english-test-components-<0–3>`（听、读、写、说），财年 `au-regional-assessmentYears-<i>`。

- 第 5 步重复显示的 820 历史签证证据（同一份 `visas`，按原合并递交日读）用 `au-partnerHistory-visas-<i>-<字段>`，不与第 0 步的 `au-visas-<i>-<字段>` 冲突；编辑写回同一份 `visas`。
- 186 提名清单 `au-employer-nominations`，两类提名 `au-employer-nominations-AU-186-TRT`、`au-employer-nominations-AU-186-DE`。
- 网页对比页带来的"没有离境记录"假设 `au-noTrips`（只在草稿有 `noTrips` 时显示）。

### 9.3 字段类型扩展

`machine.ts` 增量加了两个可选字段；其余用现有类型表达。

| 情形 | 题目 JSON | 编辑 |
|---|---|---|
| 可"确认没有"的日期（引擎值 `null`）与带状态的日期（日期或 `none`/`never`/`ongoing`） | `type: 'date'`，新增 `alternatives: Option[]`；`value` 是日期或其中一个选项值，例如 `{ "type": "date", "value": "none", "alternatives": [{ "value": "none", "label": "确认无此记录（或不符合该项期间）" }] }` | `set` 选项值即选它（可"确认没有"的日期存 `null`，带状态的日期存该值），`set` 日期字符串即填日期，`null` 或空串清空。选了选项时 `state` 为 `answered` |
| 可确认为空的记录（186 提名清单） | `type: 'group'`，新增 `canConfirmNone: true`；`state` 为 `none`（已确认没有提名）、`answered`（有任一类提名记录）或 `unanswered` | `confirmNone` `true` 写入空清单，`false` 清空；清单里已有记录时不接受 |
| 带字面答案的组（英语学历、考试、邀请、新打分表的伴侣情况、入籍考试、最近刑期等） | `type: 'group'`，`options` 是字面答案加 `details`（默认"填写具体情况"，伴侣一题另有文字），选 `details` 时才有 `children` | `switchGroup` 选项值；再次选 `details` 保留已填详情；`null` 清空 |
| 成绩四元组 | `type: 'set'`，4 个 `number` 子题 | 对子题 `set`；四项都清空即未答 |
| 财年列表 | `type: 'list'`，行是 `number`（`integer`，`min` 1900，`max` 2100），空行值为空 | `addRow` 加空行，对行 `set`，`removeRow`；`confirmNone`。没填完的草稿里带小数的年份照样读回，由那一步报错（任务 293） |
| 评估范围 `au-pathway` | `type: 'choice'`，第一个选项值为空串，名称是"同时评估全部 11 条路径" | 选空串即清空（评估全部） |
| 对比页假设 `au-noTrips` | `type: 'multiChoice'`，只有一个选项 `yes` | `set` `['yes']` 或 `[]`；`null` 撤回假设 |

删掉列表最后一行时回到未答，不是"确认没有"；清空组或记录的最后一项时去掉空记录。

### 9.4 校验

`validateStep` 用网页同一份校验（`checkAustraliaStep`）：必填、日期有效、非负数与整数、财年为四位年份、结束日不早于开始日、出生与首次入境、出境不早于首次入境等。有范围的草稿只查范围显示的字段：例如 `['AU-RRV']` 不查出生日期，配偶合并申请只查递交日。草稿不显示的步骤没有错误。

### 9.5 结果与日期

`run` 只含范围（或网页所选路径）内的路径。`resultNotes` 是 `au.result.timing` 的说明。检查项的 `kind` 同网页：费用 `budget`，入籍宣誓 `afterApproval`，返程签证的几种依据 `alternative`，时间检查项 `time`，其余 `requirement`。

引擎给每条路径补了只按时间条件的状态（`timeStatus`、`timeEarliestDate`）。时间检查项就是 `kind: 'time'` 的项：`<路径>-time-*`、`AU-CIT-time-*`、`AU-PARTNER-time`、`AU-regional-lock`。全部满足为 `MET`（不给日期），有待确认时不给，有不满足且都能给出满期日时为 `FUTURE`（取最晚者），其余为 `NOT_MET`；只在与路径状态或日期不同时给出。

| 路径 | 日期 | 类型 | 回写 |
|---|---|---|---|
| 全部 11 条 | 路径 `MET` 或 `FUTURE` 时的 `earliestDate`："预计满足评估条件的日期"，递交时和决定时的已评估条件都满足，不是可递交日 | `requirementsMet` | 是 |
| `AU-186-TRT` | 持 457/482（含相关过桥签证）与担保全职受雇的年限、递交时持签（`AU-186-TRT-time-*`，SRC-200 186.226–186.227） | `timeOnly` | 按那一天核对通用阻断项与 `AU-186-TRT-primary-visa`（SRC-064 Eligibility → Have this visa）、`AU-186-TRT-age`（递交时的年龄上限 SRC-200 vol 2 cl 186.221；豁免类别 SRC-203 ss 5–6）、`AU-186-TRT-sponsor-conduct`（SRC-200 vol 2 cl 186.212A：部长认定申请人过去 3 年内以利益换取担保、且未决定忽略；问卷不记录行为日期，那一天仍按这一认定） |
| `AU-186-DE`、`AU-189-PT`、`AU-190`、`AU-858` | 前置偏远地区签证锁定期满日（`AU-regional-lock`，SRC-200 186.232A、189.224A、190.215A、858.213） | `timeOnly` | 通用阻断项与各自的 `-age`：`AU-186-DE-age`（SRC-200 vol 2 cl 186.231；豁免类别 SRC-203 ss 5–6）、`AU-189-PT-age`（SRC-200 vol 1 Sch 1 item 1137(4B)）、`AU-190-age`（item 1138(4)）；186 DE 另有 `AU-186-DE-sponsor-conduct`（186.212A，同 TRT）；858 只有通用阻断项 |
| `AU-191` | 持当前 491/494 满 3 年（`AU-191-time-held`，SRC-200 Sch 1 item 1139(3)(c)） | `timeOnly` | 通用阻断项与 `AU-stream-open`（item 1139(3)(ba)）、`AU-prior-visa-compliance`（191.221(1)）、`AU-191-regional-activity`（191.221(2)–(3)，Sch 8 condition 8579）、`AU-191-change-notice`（191.221(1)，condition 8578）、`AU-191-evidence`（191.221(1)，conditions 8580–8581） |
| `AU-189-HK`、`AU-191-HK` | 持签、连续通常居住（191 香港类别另有只在指定地区）满期（`AU-189-HK-time-*`、`AU-191-HK-time-*`，SRC-200 items 1137(4L)(e)、1139(3)(ca)，189.242，191.231(2)、191.232） | `timeOnly` | 通用阻断项与 `AU-stream-open`（items 1137(4L)(b)、1139(3)(bb)(i)）、`AU-prior-visa-compliance`（189.241、191.231(1)）、`AU-HK-passport`、`AU-HK-primary-visa`（items 1137(4L)(e), (4M)、1139(3)(ca), (3A)） |
| `AU-PARTNER` | 永久阶段等待期满日（`AU-PARTNER-time`，SRC-200 reg 1.03、801.221(2)(d)、100.221(2)(c)）；尚未合并递交时另有锁定期满日（`AU-regional-lock`，Sch 1 item 1214C(3)(h)） | `timeOnly` | 通用阻断项与 `AU-PARTNER-relationship`（regs 2.03A(2)–(5)、309.211、820.211）、`-sponsor-status`（309.211–213、820.211(2)）、`-sponsor-offences`（regs 1.20KB–1.20KD）、`-sponsorship-history`（reg 1.20J）、`-parent-visa`（reg 1.20KA）、`-humanitarian-bar`（309.212、820.211(2B)）、`-temporary-stage`（801.221、100.221）、`-continuity`（801.221(2)–(6AB)、100.221、100.226）、`-onshore-status`（820.211(1), (2)(d)、Sch 3：境内递交时持 771 过境签证即不能有效递交 820；这一项也带境内递交时未获豁免的 8503，SRC-069 s 41(2)(a), (2A)） |
| `AU-CITIZENSHIP` | 一般居住要求满足日（`AU-CIT-time-*`，SRC-061 s 22(1)–(1B)） | `timeOnly` | `AU-CIT-pr`（SRC-061 ss 5(1)、21(2)(b)）、`-security`（s 24(4)–(4D)）、`-criminal-bars`（s 24(6)）、`-prior-cessation`（s 24(7)）、`-character`（s 21(2)(h)）、`-identity`（s 24(3)）、`-confinement`（s 22(1C), (5A)：收容期不计入居住，时间日期没有扣除它，那一天不满足时不能回写） |
| `AU-RRV` | 不给 `timeOnly`：155 的居住天数只是几种返澳依据之一 | — | — |

- 通用阻断项（路径含这些检查项时）：`AU-PIC-CHARACTER`（法定品格测试不合格，SRC-211 s 501(1), (6)–(7A)；SRC-200 Sch 4 PIC 4001）、`AU-PIC-SECURITY`（PIC 4002–4003）、`AU-PIC-TECHNOLOGY`（部长已认定申请人有不合理的关键技术转移风险，PIC 4003B；190、配偶与返程签证没有这一项）、`AU-PIC-INTEGRITY`（PIC 4020(1)–(4) 期限内的拒签及身份问题）、`AU-RETURN-5001`、`AU-RETURN-5002`、`AU-RETURN-5010`（Sch 5 cls 5001、5002、5010）、`AU-lodgement-s48`（SRC-069 ss 46、48；SRC-200 reg 2.12）。入籍路径没有这些检查项。
- 不阻断：体检、警方证明、联邦债务、价值观声明、护照、递交与批签地点（含 8503；配偶路径境内递交的 8503 随 `AU-PARTNER-onshore-status` 阻断）、费用与第二期费用、英语、考试、职业评估、邀请、提名、关系证据、尚未结束的财年与评税通知、宣誓。关键技术审查待定或属敏感领域、担保利益交换正在评估时是待确认，不阻断；只有已作出的不利认定阻断。
- 191 的变更通知与核查面谈：191.221(1) 要求实质遵守前置签证的条件（8579 除外），条件 8578、8580、8581 都在其中；确认"存在未获豁免的违反条件行为"与 `AU-prior-visa-compliance` 一样是已发生、等待也不能补正的法定不符，所以阻断；轻微违规是待确认，不阻断。
- 路径自身的时间检查项（`kind: 'time'`，以该路径实际有的为准）也按那一天核对：`timeOnly` 日期只在这些项当天都满足时才成立，任一为 `NOT_MET` 即不回写并列入 `blockedBy`（例如 186 TRT 那一天不再持有 482 或相关过桥签证，`AU-186-TRT-time-current` 当天不满足）。现有引擎给出的日期本来就按当天仍持签推算，这一条是保护性核对。
- 最后一份签证（后面没有别的签证）填了到期日时，推算日期与按那一天核对用同一口径，都以原评估日为准（任务 278）：457、482 在评估日仍有效（或之后才生效）的，到期日之后当作按时续期来计，香港类别仍只算原来那份签证；永久签证的到期日是旅行便利截止日，不论评估日时过没过，在澳大利亚境内都不终止，那天在境外或之后离境的才终止（SRC-069 s 82(5)–(6)）；485、491、494、600、601、651、820、309、过桥签证与其他临时签证只算到到期日。日期晚于到期日时，`AU-186-TRT-time-current`、`AU-CIT-pr`、`AU-lodgement-s48` 等因此不阻断。把评估日期本身改到 457、482 的到期日之后，仍按那天没有持签评估；要当作已按时续期，先按第 6 节 `renewedCards` 的表改答案。
- 最后一份永久签证的旅行便利已过、又答了最近入境后有撤签记录（`section48History` 为 `qualifying-cancellation`）的，被撤销的可能就是这一份，`AU-lodgement-s48` 为待确认；返程签证答了现持永久居民身份（`rrv.status` 为 `current-pr`）的仍为满足。
- 阻断项用 `projectAustraliaPathway(request, id, date)` 按那一天核对（单条路径，评估日改为该日，回答日期仍为原评估日，与引擎的满期日复核同一做法）：例如入籍的严重刑期释放后两年禁期在评估日未过、到居住满足日已过时，不阻断那一天；189/190 仍在等邀请时，在锁定期满日前满 45 岁即按那一天阻断。

### 9.6 本地存取

`encodeStoredDraft` 给出 `{ country: 'au', draft }`。`decodeStoredDraft`：

- `intact`：逐项合乎题目，且按当前版本严格读取（有范围时按范围校验）通过；保留 `scope`。
- `migrated`：旧版无版本号的单页表单，与网页同一方法无损转换。
- `partial`：丢弃的答案以题目为单位列在 `dropped`（类型不对、选项不存在、日期无效、列表某行不是记录、财年某行不是整数等；评估日期读不出时用 `today` 并列 `au-simulationDate`；有范围的草稿带 `pathway` 时去掉并列 `au-pathway`）。列表、财年列表或组的内容全部被丢弃时回到未答；空的提名清单仍是"确认没有"。已完成的草稿过不了现在的校验时改回未完成。
- `unreadable`：不是澳大利亚草稿、版本不认识、范围无效（空、有重复或不认识的路径），没有恢复任何内容。

## 10. 日本（任务 213）

日本整个问卷（永住 13 条、归化 10 条、再入国 3 条、家族滞在）已迁入。网页问卷页 `app/japan/simulate` 按 `steps` 与 `getQuestions` 渲染，编辑都交给 `applyEdit`；网页外壳仍用返回文案键的 `validateJapanStep`，与 `validateStep` 是同一份校验。

### 10.1 模块与导入

| 用途 | 模块 |
|---|---|
| 日本状态机 | `apps/web/lib/japan-machine.ts` 导出的 `japanMachine`（`country: 'jp'`、`version: 1`，满足 `QuestionnaireMachine<JapanDraft, JapanScope>`）；同文件另导出网页结果页与城镇游戏用的 `japanResult`、`japanFactCorrection`、`japanResultNotices` 和阻断项清单 `japanBlockers` |
| 日本引擎（按国家） | `@uk-immigration/engine/japan`（`packages/engine/src/japan-entry.ts`，转导出包入口里的全部日本导出） |
| 日本参数（按国家） | `@uk-immigration/policy-data/japan`（`packages/policy-data/src/parameters/japan.ts`，转导出 `japan2026_11`、`japanFull2026_11`、`japanImmigrationGuidance`、`japanRevocation2027_04`、`japanFamilyStay2027_04` 与家族滞在选项） |
| 规则集元数据 | `apps/web/lib/japan-rule-sets.ts` 的 `japanRuleSets`（政策页在 `japan-policy.ts` 引用） |

- 值导入只到达两个日本子路径、`i18n/countries/japan*.ts`、`i18n/machine.ts`、`lib/japan-{machine,draft,fields,stored-answers,rule-sets}.ts` 与 `lib/{dates,machine,source-link,sources,source-pages}.ts`；`apps/web/test/japan-machine.test.ts` 核对这张清单。日本引擎入口单独打包只含 `japan*.ts` 与 `dates`、`pilot`、`rule`（`packages/engine/test/index.test.ts`）。
- `today` 用于：新草稿的模拟日期；みなし再入国的出境是否已到期；编辑返日时是否记为已返回（早于 `today` 且不晚于模拟日期）；宽松恢复时读不出的模拟日期。草稿规则（`japan-draft.ts`）不读当前日期，网页在调用处传 `today()`。

### 10.2 草稿与范围

```json
{
  "version": 1,
  "answerFormat": "explicit",
  "step": 0,
  "completed": false,
  "simulationDate": "2026-12-09",
  "stayStart": "",
  "trips": [],
  "permanentResidence": { "routes": [], "evidence": {} },
  "naturalisation": { "routes": [], "evidence": {} },
  "reentry": [],
  "scope": ["jp.pr"]
}
```

- 草稿是引擎请求（`JpFullRequest`）加问卷的记录：所选路线在 `routes` 与 `reentry` 里（按勾选顺序），答案的日期绑定也写在草稿里（`residenceEvidenceOn`、`recordedReturnOn`、`revocationEvidenceOn`、家族滞在的 `…On` 与 `…ForFilingOn` 等）。隐藏的答案留在草稿里。App 把草稿当不透明 JSON 往返。
- 范围：

| `scope` | 名称 | 覆盖 |
|---|---|---|
| `jp.pr` | 永住 / Permanent residence | 全部 `jp.pr.*`：一般、配偶、子女、在日出生、定住者、难民、高度人才 70 与 80 点、J-Skip、国际保护、地域再生、构造改革特区、对日贡献；已持永住时第二栏的 `jp.pr.retention`（只说明，不给日期） |
| `jp.nat` | 归化 / Naturalisation | 全部 `jp.nat.*`：一般、配偶（第7条）、第6条三项、第8条四项、第9条 |

可同时传两者。锁定后：第 0 步的路线题只列范围内的路线，不问再入国路线与家族滞在；步骤只剩 `jp.pr` 的 0–4、`jp.nat` 的 0、1、5；结果两栏都只留范围内的路径，没有路径的栏去掉；`applyEdit` 不接受范围外的编辑。直接传入的带范围草稿若带着范围外的路线与答案（另一侧的路线与证据、再入国、家族滞在，如手工构造或旧数据），显示、编辑、校验、规范化答案与评估都当作没有，接受的编辑写回后草稿也不再带它们（review213-agy1）。用户在范围内仍选具体路线。不带范围的草稿就是网页的完整问卷。

### 10.3 步骤、分段与题目

| 步骤 | 标题 | 分段 |
|---|---|---|
| 0 | 模拟日期与申请路径 | `scenario`（无标题）：`jp-simulationDate`、`jp-stayStart`（选了永住或归化路线时）、`jp-applicationDate`、`jp-dateOfBirth`、`jp-routes`；`familyStay`（无标题，选了家族滞在时） |
| 1 | 出境记录 | `history`（无标题）：`jp-history-note`、`jp-tripsForReentryOnly`（情景对比写入过时）、`jp-trips` |
| 2 | 永住许可路径条件 | `filingDay`（无标题，`jp-filingDay-note`）；每条永住路线一个分段 `pr-<路线>` |
| 3 | 在留身份、品行与公共义务 | `filingDay`、`prIdentity`、`prConduct`（可折叠） |
| 4 | 永住的生计、语言与申请材料 | `filingDay`、`prFinances`、`prLanguage`、`prFiling` |
| 5 | 帰化条件与材料 | `filingDay`、每条归化路线 `nat-<路线>`、`natDomicile`、`natIntegration`、`natFiling` |
| 6 | 再入国与旅行证件 | `travel`（无标题，`jp-travel-note`）；每条再入国路线 `travel-<路线>` |

步骤出现的条件同网页：1 要有永住或归化路线，2–4 要有永住路线，5 要有归化路线，6 要有再入国路线。

题目 ID 与原网页表单元素 ID 相同：

- 基本 `jp-<字段>`；路线题 `jp-routes`，选项值 `pr-<路线>`、`nat-<路线>`、`travel-<路线>`、`family-stay`（网页勾选框 ID 仍是 `jp-route-<选项值>`）；家族滞在 `jp-family-stay-<字段>`。
- 行程 `jp-trips`，行 `jp-trips-<序号>`，行内 `jp-trips-<序号>-<字段>`，新冠特例组 `jp-trips-<序号>-covidReentry-<字段>`。
- 路线 `jp-pr-<路线>-<字段>`、`jp-nat-<路线>-<字段>`、`jp-travel-<路线>-<字段>`；组内再接字段（`jp-pr-hsp70-current-on`、`jp-travel-ordinary-permit-expiresOn`），列表行接序号（`jp-pr-general-excluded-0-to`）。
- 证据 `jp-pr-<字段>`、`jp-nat-<字段>`，如 `jp-pr-status-kind`、`jp-pr-affiliationNotices-0-notifiedOn`。
- 说明文字（`note`）：`jp-history-note`、`jp-filingDay-note`、`jp-travel-note`，路线前缀接 `-talent-note`、`-filingDay-note`、`-noExtra-note`、`-departure-note`，家族滞在 `jp-family-stay-pendingDates-note`、`-sponsorDate-note`、`-recheck-note`、`-jointCourse-note`。

| 日本字段 | 标准类型 |
|---|---|
| `boolean` | `boolean`（`yes`、`no`；"是否已出境"存 `null` 表示待确认，显示为未答） |
| `choice` | `choice` |
| `date` | `date` |
| `status-date`（`statusStart`、`newStatusStart`） | `date` + `alternative`（`none`："尚未持有符合条件的资格"，草稿存 `'none'`） |
| `notice`（申报日 `notifiedOn`） | `date` + `alternative`（`unreported`："已确认尚未申报"，草稿存 `null`） |
| `number`、`integer` | `number`（`integer` 为 `false`、`true`，`min: 0`） |
| `period`（`grantedPeriodMonths`） | `number`（整数）+ `alternative`（`indefinite`："无限期"） |
| `group` | `group`（有必填项时 `hint` 是"本组可留空……"） |
| `list` | `list`；行程与不计入期间（`excluded`）不能"确认没有"（`canConfirmNone: false`），删去最后一行留下空列表，空时为未答 |
| 路线勾选 | `multiChoice`，`compact`，必填 |
| 行程只用于再入国 | 只有一个选项（`yes`）的 `multiChoice` |
| 说明文字 | `note` |
| "与旧指南的起点相同"按钮 | `jp-pr-<路线>-newStatusStart` 的 `copy`（新版起点复制旧版起点） |

### 10.4 编辑

- 每次编辑后，草稿就是保存后再读回来的样子（`keepJapanRemovedAnswers`），`completed` 变为 `false`。网页交给问卷外壳时不带完成标记，外壳自己改为未完成。
- `jp-routes`：`set` 整个数组（只含列出的选项值，不重复），`null` 清空全部路线。与当前选择的差别逐项写回（先去掉，再按数组顺序加上），每一项与网页勾选一次相同；新加的みなし再入国路线带 `alreadyDeparted: null`。
- 替代值：`set` 题目的 `alternative.value`（`none`、`unreported`、`indefinite`），`null` 清空。
- 联动与作废同原网页：
  - 改模拟日期或拟递交日：只对原候选受理日成立的答案（在日、在留有效、人才积分当天证据与持续保持、配偶仍为日本国民配偶、普通再入国的合法在留与递交日答案等）重新绑定或清空，未确认的みなし出境声明清空。
  - 行程改出境日：清空出境方式、再入国许可效力、续期待决与特別永住身份；改出境方式：清空再入国许可效力与特別永住身份；改返日：清空再入国许可效力。返日早于 `today` 且不晚于模拟日期时记为已返回（`recordedReturnOn`）。
  - 再入国路线改出境日：清空与这次出境绑定的答案，みなし的"是否已出境"回到待确认；"是否已出境"改为否时清空出境声明，答了出境声明即视为已出境。
  - 同一趟行程在出境记录与再入国路线里共用的答案（在留届满日、续期是否待决、处分日、特別永住身份、实际重新上陆日），一处修改同步到对应记录（`editJapanTripAnswer`）；新冠特例组的答案记下所对应的出境日与返日，没有永住路线读特例时改实际重新上陆日会去掉隐藏的特例答案。
  - 人才积分快照改参考日时整组重填；在留资格类别改为经营・管理以外时清空经营・管理证据。
  - 家族滞在的答案、永住撤销栏五题（`criminalHistory`、`listedOffenceSentence`、`revocationDuties`、`unpaidReason`、`otherPublicChargeIssues`）都记下作答所对应的日期。
- 未知或当前不显示的题目、题目不接受的值：返回原草稿。

### 10.5 校验

`validateStep` 是网页的 `validateJapanStep`（`japanStepErrors`，草稿不显示的步骤没有错误），错误键是题目 ID。少数错误报在没有题目的记录上（如家族滞在的 `jp-family-stay-sponsorStatusOn`），只能在总提示里显示。`getQuestions` 的 `error` 和"当天是否已经出境？"是否给出都按当前草稿的校验；何时显示由 App 决定。网页同原页面：错误只显示外壳传入的上次检查结果；出境日在未来却答了"已出境"时，这一题只在上次检查的错误里有 `jp-travel-deemed-departureOn: jp.error.futureFact` 时显示。

### 10.6 结果

| 栏 | 规则集 | `status` | App 日期提醒 |
|---|---|---|---|
| `jp.current-law-2026-11` 日本现行及已公布规则 | `LAW` | `CURRENT_LAW` | 开 |
| `jp.pr-revocation-2027-04` 修正入管法 | `LAW` | `IN_FORCE_FUTURE_VERSION`，`effectiveFrom: 2027-04-01` | 不开 |

- 第二栏只在选了永住路线或家族滞在时出现：永住路径是现行栏同一份递交评估的副本，另加获批后才适用的取消事由（`kind: 'afterApproval'`）；已持永住时只有 `jp.pr.retention`。两栏的日期与回写判断相同。
- `resultNotes`：第二栏有永住路径时给"第二栏显示已立法的永住取消规则……"，有家族滞在时给家族滞在的说明（`jp.result.reformNotice`、`jp.result.familyStayReformNotice`）。
- 短路：问卷须先更正的事实（`departure-conflict`、`filing-after-permit`、`future-fact-date`、`renewal-before-departure`）给 `shortCircuit`，`sources: []`（这是问卷更正，不是法律结论），`columns: []`。
- 检查项的金额按语言分组（`Intl.NumberFormat`）；来源同第 6 节。

日期：

| 路径 | 日期 | 类型 | 回写 / 阻断项 | 所在栏与规则集状态 |
|---|---|---|---|---|
| `jp.pr.*`、`jp.nat.*` | `earliestDate`：已评估的条件在拟递交日（窗口休息时顺延）都满足 | `filing` | 是，不查阻断 | 永住两栏；归化只在现行栏（`CURRENT_LAW`） |
| `jp.pr.*`（13 条） | `timeEarliestDate`：只按在留年限 | `timeOnly` | 下表的阻断项在那一天有 `NOT_MET` 时不回写 | 两栏（`CURRENT_LAW`、`IN_FORCE_FUTURE_VERSION`），判断相同 |
| `jp.nat.general`、`jp.nat.spouse` | `timeEarliestDate`：只按住所、在留年限 | `timeOnly` | 同上 | 现行栏 |
| 其余归化路径（第6、8、9条） | 只有 `filing` | — | — | 现行栏 |
| `jp.reentry.ordinary` | `earliestDate`：再入国许可的递交日 | `filing` | 是 | 现行栏 |
| `jp.reentry.deemed` | 出境日（`travelDate` 的 `departure`） | `travel` | 否 | 现行栏 |
| `jp.reentry.refugee-travel-document` | 能确认时的返日期限（`returnDeadline`） | `travel` | 否 | 现行栏 |
| `jp.family-stay`、`jp.pr.retention` | 不给日期 | — | — | 第二栏 |

`jp.pr.retention`（已持永住）在 `jp.pr` 范围内，只是说明：不给日期，App 可作为说明显示。

- `timeOnly` 在路径状态为待确认或未满足时也给出；同一条路径已有 `filing` 时不另给（同加拿大）。路径 `NOT_APPLICABLE`（如已是日本国民、已持永住）时不给日期。
- 回写只被结构性障碍阻断：路径不适用、缺少或失去前置身份、法定要件中的品行与宪法条件。准备事项不阻断：材料、费用、保证人、日语与融入、收入与缴费、现持在留期间是否最长、考试、面谈等。

| 路径 | 阻断项 | 依据 |
|---|---|---|
| 全部永住路线 | `jp.pr.lawful-filing-status`：只看是否持有在留资格（答了没有资格或资格无效，或该资格当天尚未设立）；到期日在任何一天都按可续期、不计，在境与否不阻断 | 入管法第20条第6項、第22条、第22条の2（SRC-110）；永住許可申請手续（SRC-119） |
| 全部永住路线 | `jp.pr.good-conduct`：素行善良（配偶、子女依第22条第2項但书免除时为不适用） | 入管法第22条第2項（SRC-110 第22条第2項；2027-04-01 起 SRC-441）；SRC-113 1(1)；指南第2の3（SRC-114） |
| 配偶、子女 | `jp.pr.qualifying-family`：日本人、永住者或特別永住者的配偶、子女 | 第22条第2項（SRC-110 第22条第2項；2027-04-01 起 SRC-441）；SRC-113 2(1)；指南第3の1（SRC-114）；SRC-450 |
| 在日出生 | `jp.pr.birth-acquisition`：在日出生取得在留资格 | 入管法第22条の2・第22条の3（SRC-110）；国籍法第2条（SRC-111）；SRC-451 |
| 定住者 | `jp.pr.long-term-resident`：持定住者资格 | 旧指南 2(2)（SRC-113）；指南第3の2（SRC-114） |
| 难民 | `jp.pr.recognised-protection`：难民或补完的保护认定 | 入管法第61条の2・第61条の2の14（SRC-110）；SRC-113 2(3)；SRC-114 第3の3 |
| 国际保护 | `jp.pr.international-protection`：国际机构推荐与获准上陆 | 第22条第2項（SRC-110 第22条第2項；2027-04-01 起 SRC-441）；入管法施行规则第22条第4項（SRC-440） |
| 高度人才 70、80 点 | `jp.pr.hsp-current-points`、`jp.pr.hsp-history`：递交日与回溯日的积分 | 高度専門職省令与积分表（SRC-448）；SRC-113 2(6)–(7)；SRC-114 第3の6–7 |
| J-Skip | `jp.pr.j-skip-current`、`jp.pr.j-skip-history`：递交日与回溯日的基准或认定 | 特別高度人材省令（SRC-449）；SRC-113 2(8)；SRC-114 第3の8 |
| 地域再生、构造改革特区、对日贡献 | `jp.pr.regional-regeneration`、`jp.pr.structural-zone`、`jp.pr.recognised-contribution`：获认定的计划、特区事业或贡献 | SRC-113 2(4)–(5)；SRC-114 第3の4・5・9、第4；SRC-453；SRC-458 |
| 在日出生以外的永住路线 | `jp.pr.special-permission`：获指定的在留或上陆特别许可时，特例路线不适用新版特例；一般与国际保护路线须在许可后按一般路径连续在留满 10 年，那一天未满即阻断（review213-agy1）。2027-04-01 新版指南起才核对；没有特别许可或答"没有"时不会是 `NOT_MET` | 入管法第12・50条（SRC-110）；指南第3 注5（SRC-114） |
| `jp.nat.general` | `jp.nat.foreign-national`（外国人申请）、`jp.nat.lawful-domicile`（合法住所，只在证据日答了没有时）、`jp.nat.age-and-capacity`（年龄与本国法能力）、`jp.nat.good-conduct`（素行善良）、`jp.nat.constitutional-condition`（宪法遵守） | 国籍法第2–4・17条、第5–8条、第5条第1項第2・3・6号（SRC-111）；国籍Q&A Q9（SRC-117） |
| `jp.nat.spouse` | 同上但不含年龄与能力（第7条放宽），另加 `jp.nat.spouse-article-7`（日本国民的配偶） | 国籍法第7条（SRC-111） |

阻断项按日期当天核对：以该日期为递交日、只评该路线再算一次（不评第二栏与家族滞在），取现行栏的检查项，有 `NOT_MET` 即阻断。那一天落在周末、节假日或年末年初闭厅日时，同引擎顺延到下一个受理日（`nextCounterFilingDay`；窗口开放情况待确认时不顺延），按顺延后的日子判断是不是证据日（review213-agy1）。按另一递交日作答的答案（候选受理日的在日、在留有效、人才积分当天证据、配偶仍婚、在日住所等）在那一天读为待确认，不阻断；现持在留资格的到期日在任何一天（包括证据日，即拟递交日）都不计（续期是准备事项），"没有资格"等回答照常读入。`jp.pr.lawful-filing-status` 的状态还含递交当天在日本（证据日的回答、行程覆盖该日），这是递交的安排，不是结构性障碍：阻断只看顺延后那一天的在留资格（`japanPrStatusValid` 为 `false`），路径本身的状态与检查项不变。`jp.nat.lawful-domicile` 同理：引擎的合法住所还含当天在日本（证据日答不在日本、行程覆盖该日），阻断只在顺延后的递交日就是证据日、且答了没有合法住所（`lawfulDomicile: false`）时成立。`jp.nat.age-and-capacity`：申请人在证据日未满本国法成年年龄（路线的 `homeMajorityAge`，未填时用国籍法第5条第1項第2号的年龄参数）时，"无本国法行为能力"的回答只对证据日成立，在其他日子读为待确认（到那一天可能已成年）；在证据日已成年的人的这一回答在任何一天照常读入。`jp.nat.nationality-loss`（防止重国籍，国籍法第5条第1項第5号）不列为阻断项：第5条第2項允许法务大臣在本人意愿无法失去原国籍时放宽，是否认可在申请审查中决定，递交前无法确认，所以不是那一天的结构性障碍；放弃原国籍属递交后可办的准备事项。例：构造改革特区路线自 2027-04-01 新版指南起才有（SRC-114），在留年限在此前满足时，那一天被 `jp.pr.structural-zone` 阻断；在此后满足时不阻断。

### 10.7 本地存取

`encodeStoredDraft(draft)` → `{ country: 'jp', draft }`，草稿原样保存（JSON 往返无损）。

| `status` | 日本 |
|---|---|
| `intact` | 网页的本机读取规则（`decodeStoredJapanDraft`）原样读出，同网页会整理旧形状（未确认的出境声明、只有许可效力没有出境方式的旧行程、停在行程步的旧再入国草稿），不列入 `dropped` |
| `migrated` | 不出现（只有第 1 版） |
| `partial` | 范围外的答案已丢弃、有答案不再合乎题目已丢弃，或已完成的草稿过不了校验已改回未完成（此时 `dropped` 可以为空） |
| `unreadable` | 不是日本草稿、版本不是 1、`answerFormat` 不认识、范围无效或为空，或没有任何答案（行程、再入国、永住、归化都不是应有的形状） |

- 范围外的答案列为 `jp-routes`（选择改了）、有作答的路线 `jp-<组>-<路线>`、非空证据 `jp-pr` 或 `jp-nat`、有作答的家族滞在 `jp-family-stay`。
- 其余丢弃以题目为单位：类型不对、选项不存在、日期无效、列表某行不是记录（`jp-trips-1`）、未知或重复的路线（`jp-routes`）、撤销栏答案的日期记录无效（连同答案，`jp-pr-<字段>`）。列表、组的内容全部被丢弃时回到未答；模拟日期读不出时用 `today`。
- 装答案的容器形状不对时整段丢弃并列出（review213-agy1）：永住或归化一侧不是对象（`jp-pr`、`jp-nat`），路线不是数组（`jp-routes`，再入国路线同），撤销栏的日期记录整个不是对象（视为每个日期都无效，它所记的答案连同丢弃，`jp-pr-<字段>`；没有这些答案时没有可列的题目）。
- 范围以草稿里的 `scope` 为准。网页的分享链接与本机草稿仍用严格读取，并去掉 `scope`：带范围的草稿在网页上按普通草稿打开。

## 11. 爱尔兰（任务 212）

爱尔兰沿用上面的契约，下面只写它自己的部分。代码：`apps/web/lib/ireland-machine.ts`（`irelandMachine`），草稿与校验在 `ireland-draft.ts`，字段表在 `ireland-fields.ts`。

### 11.1 模块与导入

| 用途 | 模块 |
|---|---|
| 爱尔兰状态机 | `apps/web/lib/ireland-machine.ts` 导出的 `irelandMachine`；网页另用 `irelandResult`、`presentIrelandResult`（城镇游戏经 `ireland-module.ts` 转导出）与 `irelandSectionFieldIds`（问卷页判断分段是否因错误展开） |
| 爱尔兰引擎（按国家） | `@uk-immigration/engine/ireland`（`packages/engine/src/ireland-full/index.ts`），另转导出 `IE_PERMISSION_KINDS`、LTR 证据 helper、家庭首次登记的判定 `isFirstFamilyRegistration` 与 `IePermission`、`IeTrip` 等类型 |
| 爱尔兰参数（按国家） | `@uk-immigration/policy-data/ireland`（`packages/policy-data/src/parameters/ireland.ts`，只转导出现行法 `ireland-2026-11.ts` 与入籍法案 `ireland-bill-2026.ts`） |
| 规则集元数据 | `apps/web/lib/ireland-rule-sets.ts`（两栏的规则集与时间检查项的短标题） |

- 值导入只到达爱尔兰引擎与参数子路径、`i18n/countries/ireland*.ts`、`i18n/machine.ts`、`lib/ireland-{draft,fields,rule-sets}.ts` 与加拿大同样的共享纯模块；`apps/web/test/ireland-machine.test.ts` 第一项测试核对。以爱尔兰引擎为入口单独打包时只含 8 个 `ireland-full` 模块、`ireland.ts`、`dates`、`pilot`、`rule` 与爱尔兰参数，`packages/engine/test/index.test.ts` 核对。
- `today` 只用作新草稿的评估日期与读不出的评估日期的回退值。

### 11.2 草稿与范围

草稿就是网页的 `IrelandDraft`（第 1 版）：答案平铺在草稿顶层（`dateOfBirth`、`permissions`、`citizenship`、`ltr`……），`pathways` 即目标，`draftSelfSufficiencyDate` 记下法案欠款一题是按哪个递交日回答的。只新增可选 `scope`：

```json
{ "version": 1, "step": 0, "completed": false, "simulationDate": "2026-12-09",
  "pathways": ["IE-STAMP4-21", "IE-STAMP4-57"], "scope": ["IE-STAMP4-21", "IE-STAMP4-57"] }
```

- `scope` 的值是路径 ID，16 条路径中任意非空、无重复的组合，存为评估顺序；`scopes(locale)` 按评估顺序列出全部 16 条与名称（`IRELAND_FULL_PATHWAY_TITLES`）：`IE-NATURALISATION`（一般入籍）、`IE-SPOUSE`（爱尔兰公民配偶／民事伴侣入籍）、`IE-MINOR-BORN-IN-STATE`、`IE-MINOR-NATURALISED-PARENT`、`IE-IRISH-ASSOCIATIONS`、`IE-PROTECTION`、`IE-PUBLIC-SERVICE`、`IE-STAMP4-21`（就业 Stamp 4：CSEP、研究员、多地点 GEP 医师）、`IE-STAMP4-57`（就业 Stamp 4：GEP、ICT）、`IE-STAMP4-INDEPENDENT-FAMILY`、`IE-STAMP5`、`IE-STAMP4-IRISH-FAMILY`、`IE-LTR-PRINCIPAL`、`IE-LTR-FAMILY`、`IE-EU-PERMANENT`、`IE-WA-PERMANENT`。
- 未锁定范围时，选路径的题保持勾选顺序（与网页相同）；规范化答案的 `goals` 按评估顺序。
- 网页的严格读取（`decodeIrelandDraft`）去掉 `scope`，带范围的草稿在网页上按普通草稿打开。

App 三个模板建议的范围：

| 模板 | `scope` | 步骤 | 理由 |
|---|---|---|---|
| 就业 Stamp 4 | `['IE-STAMP4-21', 'IE-STAMP4-57']` | 0、1、3 | 两条路径同一组题（第 3 步），按所持许可（`work.basis`）和许可记录区分：持 CSEP 一类许可时 57 个月一条的 B03 与它自己的受雇时间都不满足，没有日期，反之亦然；用户不必先知道自己属于哪一组 |
| 长期居留 | `['IE-LTR-PRINCIPAL']` | 0、1、5 | 60 个月合格登记（C01）按所填登记推算满期日，熬年限时也有日期。家属路径（`IE-LTR-FAMILY`）是另一位申请人：主申请人须已持 LTR Stamp 4（C07），题目（`ltr.family`）也只对它显示，并入会给主申请人多出一组不相干的题和一条待确认的路径；家属可单独用 `['IE-LTR-FAMILY']`，但不推算（见下） |
| 一般入籍 | `['IE-NATURALISATION']` | 0、1、2 | 结果另有入籍法案栏（见下） |

### 11.3 步骤、分段与题目

- 7 步：0 日期与评估路径、1 许可出入境与登记、2 入籍、3 就业 Stamp 4、4 家庭、5 Stamp 5 与 LTR、6 EU／WA 永久居留；第 0、1 步总有，其余按所选路径显示。第 1 步在不需要许可与出境记录时（只选 EU／WA）换用另一段提示。
- 每步先是不带标题、不折叠的分段（第 0 步 `scenario`，其余 `step`），放该步直接作答的题：第 0 步是评估日期、出生日期、出生地、现居地，未锁定范围时最后是选路径 `ie-pathways`（选项带分组标题）；第 1 步是许可与出境记录；第 2–6 步是婚姻日期与各路径的"本次评估的是"（阶段）。其余分段带标题、`collapsible: true`，ID 是分段名（`registration`、`natEligibility`、`famChannel`、`ltr` 等），EU 与 WA 两组同名分段加前缀（`eu-treatyBasis`、`wa-treatyBasis`），标题后接"· EU Treaty Rights"或"· Withdrawal Agreement"。
- 题目 ID 是 `ie-` 加答案路径，与网页元素 ID 相同：`ie-<字段>`、`ie-<组>-<字段>`，列表行 `<列表>-<序号>`、行内 `<列表>-<序号>-<字段>`，如 `ie-family-application-channel`、`ie-ltr-registeredPeriods-0-covidExtensionEvidence`。选路径的复选框在网页上是 `ie-pathway-<路径>`，题目 ID 与错误键是 `ie-pathways`。
- 选择题都带 `blankLabel`：必填为"请选择"，选填为"不清楚／暂不回答"，各阶段题为"新申请"一类说明（如"升级为 Stamp 4 的申请"）。必填星号不在 `label` 里。
- 组可同时有自己的 `hint` 与 `requiredHint`（"本组可留空，填写时请完成标星号的项目"）。清空组里全部答案即去掉这一组；删掉列表最后一行回到未答；日期行与数值行新增时为空。
- 身份证明、豁免条件两类多选带 `canConfirmNone`：取消最后一项回到未答，`confirmNone` 记为"没有"（空数组）。这些多选与列表收到 `none: false` 时只把"没有"改回未答；未答时原样返回同一草稿。
- LTR 首次申请的三种带日期答案，只在引擎读这一行时显示，写回时带上这一行的登记日期；登记日期改动后旧答案不再适用，题目回到未答：
  - 新冠自动延期 `covidExtensionEvidence`（`boolean`）：提示写明核对的延期日期范围，答案写成 `{ from, to, covered, through }`；
  - 续期空档 `renewalGapEvidence`（`choice`）：提示写明空档日期，写成 `{ from, to, registrationFrom, registrationTo, answer }`；
  - 依亲居住起始 `dependentResidenceEvidence`（`date`，`canConfirmNone`）：写成 `{ from, to?, starts }`，`confirmNone` 时 `starts: false`（这段登记没有以该身份合法居住）。
- WA 的起始时间 `ie-wa-wa-relevantStart` 是 `datetime`。
- 入籍居住证明里的年份（`citizenship.residenceEvidence` 的 `requiredYears` 各行、`years` 各行的 `year`）是日历年，与澳大利亚的财年一样：数值题带 `integer: true`、`min` 1900、`max` 2100；提交这一步时，不是这个范围内整数的报 `ie.error.year`，没填完的行照旧可以留空（任务 297）。同一步的件数、月数等数值题不设这个上限。
- 改评估日期时清掉法案欠款一题的答案（SRC-826 s4(a)(iv)，p7）；答这一题时 `draftSelfSufficiencyDate` 记为当时的评估日期。换了日期还有哪些答案要重新问，见第 6 节“换了日期要重新回答的题”。
- 附表 1 罪行（`draftScheduleOffence`）与福利（`draftWelfare`）两题自任务 257 起不再有：法案没有前一项条件，后一项只是部长可以考虑的因素。旧草稿与旧链接里的这两个答案不影响读取，也不参与评估。
- 爱尔兰没有可不适用的组，`switchGroup` 一律不改草稿。
- 规范化答案不含 `draftSelfSufficiencyDate`：只要显示欠款一题，它就等于评估日期。

### 11.4 结果

- 两栏都总有：现行法（`ie.current-law-2026-11`，`LAW`／`CURRENT_LAW`）与入籍法案（`ie.citizenship-bill-2026-12`，`ANNOUNCED`／`ANNOUNCED_NOT_IN_FORCE`，没有生效日；任务 257 前为 `ie.general-scheme-2026-09`）。法案栏只评估一般入籍与配偶入籍，其他所选路径合成"本栏未评估的入籍路径"（`IE-DRAFT-OTHER-CITIZENSHIP`）或"法案未涉及的路径"（`IE-DRAFT-NOT-COVERED`）两行。
- `policyAsOf` 取两份参数较晚的核对日期；`resultNotes` 是法案栏说明（不是现行法律、进行到哪一步、新增标准尚未规定）；没有短路与 `advice`。
- 来源：爱尔兰用到的 40 个来源都是政府发布（法律、ISD、DETE、gov.ie、议会），逐条核对后没有登记为 `secondary`。
- 现行法栏的 `timeStatus` 与加拿大相同：路径未定局、只按时间条件的状态不是待确认，且状态或日期与路径不同时才给，日期只在时间条件尚未满足时给。法案栏总是给出（新增条件无法满足，时间单独显示）。不适用（`NOT_APPLICABLE`）的路径两栏都没有 `timeStatus`（网页法案栏仍按引擎原样显示）。
- 有时间条件的是一般入籍、配偶入籍（居住年限）、就业 Stamp 4 升级（受雇月数）、Stamp 5 首次申请（合格许可月数）与 LTR 主申请首次申请（C01，60 个月合格登记，`kind: 'time'`；推算时说明里写出日期）。

### 11.5 日期类型与回写

日期类型按路径自己那一步的"本次评估的是"（阶段答案）判断：首次登记在获批之后，续期按 IRP 线上续期开放日（`IRP-RENEWAL-WINDOW`），两者都不是申请日。两条家庭路径的首次登记取引擎的判定（`isFirstFamilyRegistration`，按传给引擎的请求）：直接以爱尔兰公民配偶身份登记（`spouse-registration`）只要不是续期，阶段答案为空或"申请"时也按首次登记评估；阶段选首次登记、但渠道没有首次登记的，按申请评估。问卷页的校验拦下这两种组合（`ie.error.familySpouseRegistration`、`ie.error.familyFirstChannel`），不经校验直接 `run` 时日期类型仍与引擎一致。

| 路径 | 日期 | 类型 | 回写 |
|---|---|---|---|
| 申请类（入籍各路径；就业 Stamp 4 升级；家庭转独立 Stamp 4、爱尔兰公民伴侣申请；Stamp 5、LTR 首次申请；EU／WA 永久居留证明） | 路径 `MET`（评估日）或 `FUTURE` 的最早日期：所有已评估条件在那天满足，含 IRP 续期开放日、下次续期、返爱日 | `filing` | 是 |
| `IE-NATURALISATION`、`IE-SPOUSE`、`IE-STAMP4-21`、`IE-STAMP4-57`（升级）、`IE-STAMP5`、`IE-LTR-PRINCIPAL`（首次申请） | 只按居住、受雇、合格许可或登记时间推算的日期（`timeEarliestDate`，尚未到的日子） | `timeOnly` | 是，除非被下表阻断 |
| `IE-STAMP4-21`、`IE-STAMP4-57`、两条家庭路径的首次登记 | 首次登记可办理的日期 | `approval` | 否 |
| 各路径的续期阶段 | 续期开放日或评估日 | `renewalWindow` | 否 |
| 其余入籍路径、LTR 家属、家庭、EU／WA | 不推算未来的时间条件，只有上面的 `filing`（多为评估日） | — | — |
| 不适用（`NOT_APPLICABLE`）的路径，法案栏"本栏未评估""法案未涉及"两行 | 不给日期 | — | — |

- 时间条件在评估日已满足时，不另给 `timeOnly`（同加拿大）。
- 入籍法案栏同样归类（实际只会有 `timeOnly`，因为法案没有写怎样算令人满意的移民记录，资源、语言与公民知识标准也没有规定，路径最多是待确认）。它的 `ruleSet.status` 是 `ANNOUNCED_NOT_IN_FORCE`：App 只对现行法栏（`CURRENT_LAW`）的日期开提醒，法案栏的日期只显示，不提醒。

阻断项（`blockedBy`，只阻断 `timeOnly`；`filing` 那天全部已评估条件都满足）：

| 路径 | 阻断项 | 依据 |
|---|---|---|
| `IE-NATURALISATION`、`IE-SPOUSE`（两栏相同） | `IE-A01`（成年且不是已有国籍或可循出生、血统、FBR 取得），`IE-A02`（品格与如实披露），`IE-A04`（递交时居住与合法身份） | SRC-091 ss14、15(1)(a)–(c)、15A(1)(a)–(b)、(e)–(f) |
| `IE-STAMP4-21`、`IE-STAMP4-57` | `IE-B03`（在境内受雇并持对应的有效许可），`IE-B05`（遵守许可条件、未被撤销、品格） | SRC-096 Stamp 4 upgrades: Eligibility criteria；SRC-383 s4(6)；SRC-394 |
| `IE-STAMP5` | `IE-B24`（非 EEA、在境内合法递交并在办理期间维持许可），`IE-B25`（合规与品格） | SRC-097 Eligibility；SRC-383 s5 |
| `IE-LTR-PRINCIPAL` | `IE-C03`（在境内受雇、持有效许可并能持续受雇），`IE-C06`（品格、案情与披露） | SRC-398 Eligibility 与申请表 p1；SRC-398 定罪与待审 FAQ |

- 其余检查项不阻断：材料、费用、声明、e-vetting、证据等准备事项（如 A03、A06–A12、B04、B06、B27、LTR 的 C04），以及居住意愿（A05）、公帑负担（B26、LTR 的 C05）这类到递交时再核对的条件。配偶入籍的 `IE-A13` 同时核对关系与配偶法定声明、共同住址证明，后两者是准备事项，所以不列入；关系本身不合格（事实伴侣、已结束、对方不是爱尔兰公民、不获承认、不同住）因此不阻断 `timeOnly`，路径状态仍是 `NOT_MET`。就业 Stamp 4 的 `IE-B09` 同样不列入：它把研究员的 Hosting Agreement、多地点医师的许可与执业资格，和可选的 ICT 基础许可核对（职业、雇主、工资，与 B07、B08 同类）放在一项；研究员或医师资格本身不合格因此也不阻断 `timeOnly`，路径状态仍是 `NOT_MET`。
- LTR 主申请的推算（C01，SRC-398 Conditions、Eligibility，月数取 `ltr.months`）：评估日不满 60 个月、又没有待确认的续期空档时，按所填登记照常延续计算，没填结束日的视为继续，最后一段填了尚未到来的结束日的，在那天之后当作按时续期来推算（说明写明该日期），其余填了结束日的到那天为止，评估日当天或以后才开始的登记从起始日算起；推算到评估日后 10 年为止（`HORIZON_YEARS`，与其他爱尔兰计时相同），取第一个确定满足的日子（拆分时段的零头天数只是"可能凑满"时不算）。评估日当天的月数只算到前一日，C02 也只看已开始的登记。只靠未确认的登记、延期或空档才够的，待确认、不给日期；已确认的登记日后只差拆分时段的零头天数能否折成整月的，同样待确认，说明写明是零头折算未定（PD-335）。推算出日期、算上未确认时段会更早时，C01 说明另写较早日期；较早日期靠最后一次自动延期后的续期空档时，C01 与路径的 `pendingDetails` 列出 PD-555（C01 仍是 `NOT_MET`，日期不变）。其他条件都满足时路径为 `FUTURE`，日期是 `filing`；否则是 `timeOnly`。
- 不推算的（已知限制）：LTR 家属的 `C07` 把家属身份、主申请人已持 LTR、在境内与许可这些结构条件和同期居住月数合在一项，推算后它在评估日仍是 `NOT_MET`，分不出是月数未满还是身份不合格，所以家属只有评估日已满足时的 `filing`；EU／WA 永久居留的连续居住（D03、E02）也按评估日核对、不推算。
- 按日期当天核对：引擎按评估日判断，把评估日挪到那一天会让 IRP、许可记录过期而误判，所以只有年龄随日期重算：`IE-A01` 在评估日不满足时，按那一天再评估一次（未成年人到那天已成年就不阻断）；身份与禁令按现有答案判断。

### 11.6 本地存取

- `encodeStoredDraft` → `{ country: 'ie', draft }`。
- `decodeStoredDraft` 与网页的严格读取用同一套类型检查：严格读取有一处不合即整份不读；宽松恢复逐题丢弃并按问卷顺序列出 ID（值的类型不对、选项不存在、日期顺序颠倒、列表或日期列表的某一行读不了），整段被丢空的列表、日期列表与组回到未答。评估日期读不出时用 `today`；不是本递交日回答的法案欠款答案丢弃并列出；`scope` 与 `pathways` 不一致时改为范围并列出 `ie-pathways`；已完成但过不了现在校验的草稿改回未完成。不是爱尔兰草稿、版本不是 1 或范围无效时为 `unreadable`。

## 12. 美国（任务 269）

美国整份问卷（9 条路径）已迁入，沿用上面的契约，下面只写它自己的部分。代码：`apps/web/lib/united-states-machine.ts`（`unitedStatesMachine`，`country: 'us'`、`version: 1`），草稿与校验在 `united-states-draft.ts`，字段表在 `united-states-fields.ts`，规则集元数据在 `united-states-rule-sets.ts`（一栏，`us.current-law-2026-11`，`CURRENT_LAW`）。

### 12.1 模块与导入

| 用途 | 模块 |
|---|---|
| 美国状态机 | `apps/web/lib/united-states-machine.ts` 导出的 `unitedStatesMachine`；网页与城镇游戏另用同文件的 `unitedStatesResult`、`presentUnitedStatesResult`、`pathwayOutcome`（经 `united-states-module.ts` 转导出） |
| 美国引擎（按国家） | `@uk-immigration/engine/united-states`（`packages/engine/src/united-states-full/index.ts`） |
| 美国参数（按国家） | `@uk-immigration/policy-data/united-states`（`packages/policy-data/src/parameters/united-states-2026-11.ts`） |

- 值导入只到达上面两个子路径、`lib/united-states-{machine,draft,fields,rule-sets}.ts`、`i18n/countries/united-states-form.ts`、`i18n/machine.ts` 与加拿大同样的共享纯模块；`apps/web/test/united-states-machine.test.ts` 第一项测试核对。以美国引擎为入口单独打包时只含 `united-states.ts`、`united-states-full/`、美国参数和 `dates`、`pilot`、`rule`（`packages/engine/test/index.test.ts`）。
- `today` 只用作新草稿的评估日期与读不出的评估日期的回退值。

### 12.2 草稿与范围

草稿就是引擎请求的形状（`UsFullRequest`），另有 `version`、`step`、`completed`；按月排期与不予入境事由两类表格在草稿里是行，评估时换成按键的记录。隐藏的答案留在草稿里。

```json
{ "version": 1, "step": 0, "completed": false, "simulationDate": "2026-12-24",
  "pathway": "US-NATURALIZATION", "scope": ["US-NATURALIZATION"] }
```

- 每份问卷只评一条路径，所以 `scope` 恰好一个路径 ID：`US-NATURALIZATION`（一般入籍）、`US-SPOUSE`（公民配偶入籍）、`US-MILITARY`（军人入籍）、`US-CONDITIONS`（取消条件）、`US-TRAVEL`（维持永居与返美）、`US-FAMILY`（亲属移民）、`US-EMPLOYMENT`（职业、投资与 Gold Card）、`US-ADJUSTMENT`（调整身份或领馆移民签证）、`US-HUMANITARIAN`（难民与受庇护者转永居）。为空、多于一个或不认识时 `createDraft` 抛错。
- 锁定后 `pathway` 恒为该路径，第 0 步不问 `us-pathway`，也没有讲怎样选路径的 `hint`。
- `US-NATURALIZATION` 与 `US-SPOUSE` 两个范围里：现住州或辖区起始日 `us-stateResidenceFrom` 与出境记录 `us-trips` 必填（出境记录确认没有即算已答），缺一项就算不出日期；费用一步不问 H.R. 1 附加费 `us-fees-hr1`（庇护、工卡、TPS、SIJ、假释与 I-94，与 N-400 无关）。没有范围的网页草稿不变。
- App 两个模板的步骤都是 0 日期、1 身份与出入境、3 入籍资格与考试、4 品格与宣誓、13 费用与递交方式。填 4 项就有日期：出生日期、绿卡日期、现住州起始日、出境记录（配偶另填结婚日期；配偶入籍的填入籍日期，出生即为公民的留空）。
- 规范化答案与加拿大同形：`{ answers, goals, simulationDate }`，`goals` 是所选路径（一项或空）。

### 12.3 题目

- 题目 ID 是 `us-` 加答案路径，与网页元素 ID 相同，如 `us-trips-0-departed`、`us-naturalization-spouse-validMarriage`；网页的路径单选钮为 `us-pathway-<路径>`。
- 分段不折叠；`id` 用分段标题键（如 `greenCard`、`trips`、`spouse`），没有标题的用步骤名加路径（如 `character-naturalization`），第 0 步第一个分段是 `scenario`。
- `choice`、`boolean` 都带 `blankLabel`（必填"请选择"，选填"不清楚／待确认"）。"已确认符合／已确认不符合／证据已提交，待审核"一类结论题也是 `choice`。
- 共享类型的两处扩展：`Option` 可带 `description`（选路径时每条的说明，网页把这样的 `choice` 画成单选列表）；可为负的金额（雇主净收入、净流动资产）的 `number` 没有 `min`。App 的两个范围用不到这两处。
- 年龄类的 `number`（担保人、受益人、关系成立时、CSPA、定罪和退党时的年龄）带 `max: 150`；超过的那一步报 `us.error.age`，否则引擎倒推出生日期会算出无效日期（任务 293）。
- 评估日期清空时草稿存空字符串，算未答；其他答案清空即去掉。带替代值的日期、数字也一样：网页选了“填写日期”还没填的状态由页面自己记着，不写进草稿。
- 入籍的品格一步（第 4 步）按答案展开追问：退党日期与年龄、党籍例外与职务、CIMT 刑期、合并刑期、大麻克数、酒驾推定、未登记是否有意、誓词获批，只在引擎会读到它时才问；入籍不读的几项（如 `cimtAgeAtOffense`、`rulingParty`、党籍豁免）不问，旧草稿里的留作隐藏答案。旧草稿里次数没填、追问已有答案的，引擎仍会用，所以照样显示；填了次数就按次数判断，清空这个答案就收起。结论与全部问出时相同。
- 刑事记录组 `us-naturalization-statutoryPeriodCrime` 带 `canConfirmNone: true`（第 9.3 节）。`state` 为 `unanswered` 时 `confirmNone: true` 写入一份全部为"没有"的记录，组里只剩隐藏的旧答案时也照写并覆盖。草稿里正好是这份记录时 `state` 为 `none`、`children` 为空，`confirmNone: false` 清空整组。组里有显示着的答案时 `state` 为 `answered`，两种都不接受。
- 加重重罪定罪日期 `us-naturalization-aggravatedFelonyConvictedOn` 是带 `alternatives` 的日期（没有、尚未分类）。`us-travel-admission-unlawfulDeparture`、`us-employment-investment-jobCreationPlan` 等带字面答案的组照第 9.3 节用 `switchGroup`。

### 12.4 结果与日期

检查项的 `kind` 同网页：`US-TIME-*` 为 `time`，费用为 `budget`，办理提示为 `information`，其余为 `requirement`。路径状态合并了递交与核准两个阶段（`pathwayOutcome`），核准阶段的情况写在 `summary`。没有短路，`resultNotes` 为空。

办理提示不参与判断：N-400 表格版次（`US-N400-EDITION`）、医学残障考试例外（`US-C05-N648`）、登记携证、地址申报与换卡（`US-C18-REGISTRATION`、`US-C19-*`），以及领馆程序（`admission.process` 为 `consular`）的面谈地点与安排进度（`US-NVC-INTERVIEW`）、75 国暂停签发移民签证已不再有效（`US-ISSUANCE-PAUSE`）和正式申请时的本国居住要求（`US-HOME-RESIDENCE-212E-APPLICATION`）。`US-NVC-INTERVIEW` 与 `US-ISSUANCE-PAUSE` 状态恒为 `MET`，另带 `pendingDetails`（PD-730、PD-731），说明里写明哪一点要看领馆网站或向领馆确认；路径的 `pendingDetails` 因此也列出这两项。

| 路径 | 日期 | 类型 | 回写 |
|---|---|---|---|
| `US-TRAVEL` | 计划返美日 | `travel` | 否 |
| 其余 8 条 | 递交阶段已评估的条件在这天都满足（评估日或推算的收件日） | `filing` | 是；两条入籍路径按下表核对 |
| `US-NATURALIZATION`、`US-SPOUSE` | 只按时间条件推算的最早递交日（`timeEarliestDate`） | `timeOnly` | 按下表核对 |

- 时间条件：永居满 5 年（配偶 3 年）前 90 天起、连续居住、实际在美天数、年满 18 岁、现住州或辖区住满 3 个月，配偶另有结婚与配偶公民身份各满 3 年；数字都在参数里。曾是党员、只因退党不满 10 年而不满足的，从满 10 年的次日起逐日重算上面各项（8 U.S.C. 1424(c)，SRC-294）；选了"依法律自动成为党员"或"为获取生活必需"、又曾任党内职务的，按没有例外算（8 CFR 313.3(c)(2)，SRC-294）。单次离境超过 6 个月推定中断时按推定中断算，能反驳时更早的日期写在 `assumptions`。提前递交的，辖区 3 个月可以到面谈前才住满，只要在满 5 年（3 年）之前走完（8 CFR 316.2(a)(5)，SRC-080；12 USCIS-PM D.6(D)，SRC-081；PD-096），`US-C14-DISTRICT` 的说明写出住满的日期。纸质递交顺延到 USCIS 工作日。
- `US-TIME-PARTY`：填了退党日期、没有确认适用例外（含未满 16 岁退党）的前党员都列，写明这一条从哪天起满足。到评估日已满 10 年的为 `MET`，未满的为 `NOT_MET`；例外没答，或选了上面两项而职务没答的，未满时为 `UNKNOWN`。从没入党、现党员、没填退党日期、有例外的不列。
- 答了现在是或曾是党员、党籍一项还待确认的，时间结论也为待确认：曾是党员没填退党日期，例外没答，或选了上面两项而职务没答。做法同没填现住州起始日：不给 `timeStatus` 和日期，`assumptions` 里的计时说明写缺的是哪一项、请先回答，填了退党日期的另写没有例外时的日期。填了退党日期、推算日不早于满 10 年次日的（按收件日比）照旧给日期；党籍整题没答的也照旧给。例外由申请人证明，答清之前两种可能都在（8 CFR 313.3(a)–(b)，SRC-294）。
- 时间条件在评估日已满足时只给 `timeStatus: 'MET'`，不给日期；没填现住州起始日或出境记录时都不给。算不出日期时，退党不满 10 年（`US-TIME-PARTY`）、未满 18 岁（`US-C01-AGE`）、辖区未满 3 个月（`US-C14-DISTRICT`）、配偶入籍未满 3 年（`US-C13-MARITAL-UNION`，见下面配偶路径一条）的检查项仍为 `NOT_MET`，但只是还没到，不让路径判不满足；没有别的不满足条件时，路径为待确认。
- 阻断项以那一天为评估日重算一次，`NOT_MET` 即不回写并列入 `blockedBy`，`UNKNOWN` 不阻断：

| 检查项 | 内容 | 依据 |
|---|---|---|
| `US-C02-LAWFUL-LPR` | 合法取得永久居民身份；有最终递解令或递解程序未结 | 8 U.S.C. 1429（SRC-290）；8 CFR 316.2(a)(2)（SRC-080）；12 USCIS-PM D.2（SRC-081） |
| `US-C06-GMC` | 良好品格的整体结论为不符合 | 8 U.S.C. 1427(a)(3)（SRC-079）；8 CFR 316.10(a)（SRC-080）；12 USCIS-PM F.2（SRC-293） |
| `US-C07-PERMANENT-GMC-BARS` | 谋杀、1990-11-29 起定罪的加重重罪、迫害等永久禁令 | 8 U.S.C. 1101(f)(8)–(9)（SRC-079）；8 CFR 316.10(b)(1)（SRC-080）；12 USCIS-PM F.4（SRC-293） |
| `US-C08-STATUTORY-GMC-BARS` | 法定期间内的品格禁令 | 8 U.S.C. 1101(f)（SRC-079）；8 CFR 316.10(b)(2)–(3)（SRC-080）；12 USCIS-PM F.5（SRC-293） |
| `US-C09-ATTACHMENT` | 拥护宪法；共产党或其他极权政党党籍（退党不满 10 年另由 `US-TIME-PARTY` 核对，日期已排在满 10 年之后，不在这里阻断；党籍待确认的没有日期，见上） | 8 U.S.C. 1424（SRC-294）、1427(a)(3)（SRC-079）；12 USCIS-PM D.7(A)、(D)（SRC-295） |
| `US-C10-SELECTIVE-SERVICE` | 确认明知故意不登记，仍在品格期间内 | 12 USCIS-PM D.7(B)（SRC-295） |
| `US-C11-MILITARY-BARS` | 战时逃兵、以外国人身份免除兵役 | 8 U.S.C. 1425、1426（SRC-294） |
| `US-C13-MARITAL-UNION`（配偶） | 婚姻有效并持续到宣誓、法定期间共同生活、配偶是公民 | 8 U.S.C. 1430(a)（SRC-079）；12 USCIS-PM G.2(C)–(D)（SRC-290）、G.3(A)–(B)（SRC-081） |

- 不阻断：英语与公民考试、医学例外、宣誓、如实填写、居住到宣誓、辖区居住、费用、递交渠道、表格版次。
- 问卷不记录法定期间内各项行为的日期，所以 `US-C06`、`US-C08` 按评估日的答案一直算到那一天；行为到那一天已在期间之外的，也不回写（保守取舍）。
- 配偶路径：评估日配偶入籍还没满法定年数时，"配偶在法定期间一直是美国公民"答否说的就是这件事，一律改由配偶入籍日期判断，算得出和算不出日期都是这一条规则（引擎的 `usSpouseCitizenAnswer`）。算得出的，`US-C13-MARITAL-UNION` 按那一天核对，这个"否"不判不满足，也不阻断；没填现住州起始日或出境记录而算不出的，它为 `NOT_MET`，只差这几年时说明第一句写出配偶哪天成为公民、哪天满 3 年，路径为待确认（见上）。日期到评估日早已满却答否、或没填日期却答否的，照答案判不满足并阻断。婚姻无效、没有在法定期间共同生活、婚姻和配偶公民身份持续不到宣誓的，也照答案，不看日期：时间日期只从结婚日起算，没有扣除分居。
- `run` 也接受还没完成的草稿：校验不过的答案连同它所在的整条答案略去再评估，草稿有任一可见步骤过不了校验时所有日期都不可回写。

### 12.5 本地存取

`encodeStoredDraft` 给出 `{ country: 'us', draft }`。`migrated`：旧草稿里几类申请共用的日期键（`admission.decisionOn`、`fees.filingOn`）按当时的办理方式换写。`partial`：丢弃以题目为单位，草稿里隐藏的答案也查类型（哪些题显示要看其他答案，类型不对时没法判断），整段不是对象时丢整段（如 `us-admission`），`pathway` 与范围不一致时改为范围并列 `us-pathway`。`unreadable`：不是美国草稿、版本不认识或范围无效。网页的分享链接与本机草稿仍用严格读取，去掉 `scope`。

## 13. 葡萄牙（任务 280）

葡萄牙整份问卷（7 条路径）已迁入，沿用上面的契约，下面只写它自己的部分。代码：`apps/web/lib/portugal-machine.ts`（`portugalMachine`，`country: 'pt'`、`version: 1`），草稿与校验在 `portugal-draft.ts`，字段表在 `portugal-fields.ts`，规则集元数据在 `portugal-rule-sets.ts`（一栏，`pt.current-law`，`CURRENT_LAW`）。

### 13.1 模块与导入

| 用途 | 模块 |
|---|---|
| 葡萄牙状态机 | `apps/web/lib/portugal-machine.ts` 导出的 `portugalMachine`；网页的结果用同文件的 `portugalResult`，城镇游戏用 `portugalPathwayView`（经 `portugal-module.ts` 转导出），问卷页另用 `portugalSectionQuestionIds` 判断分段是否因错误展开（不属于契约，App 可以不理会） |
| 葡萄牙引擎（按国家） | `@uk-immigration/engine/portugal`（`packages/engine/src/portugal-entry.ts`） |
| 葡萄牙参数（按国家） | `@uk-immigration/policy-data/portugal`（`packages/policy-data/src/parameters/portugal-2026-11.ts`） |

- 值导入只到达上面两个子路径、`lib/portugal-{machine,draft,fields,rule-sets}.ts`、`i18n/countries/portugal-form.ts`、`i18n/machine.ts` 与加拿大同样的共享纯模块；`apps/web/test/portugal-machine.test.ts` 第一项测试核对。以葡萄牙引擎为入口单独打包时只含 `portugal*.ts`、葡萄牙参数和 `dates`、`pilot`、`rule`（`packages/engine/test/index.test.ts`）。
- `today` 只用作新草稿的评估日期与读不出的评估日期的回退值。

### 13.2 草稿与范围

草稿就是网页的 `PortugalDraft`（第 1 版），只新增可选的 `scope`。答案按引擎请求的键存放：`route`、`birthDate`、`permits`、`trips`、`pendingApplication`、`residenceApplied`、`emancipation`、`emancipationFrom`、`permanentOperation` 在草稿根上，其余在 `nationality`、`residence`、`longTerm`、`investment`、`renewal`、`freeMovement`、`partner` 七段（空的也保留）。`targets` 是所选目标。隐藏的答案留在草稿里。

```json
{ "version": 1, "step": 0, "completed": false, "simulationDate": "2026-12-26",
  "targets": ["permanent", "long-term"], "scope": ["PT-PERMANENT", "PT-EU-LONG-TERM"],
  "nationality": {}, "residence": {}, "longTerm": {}, "investment": {}, "renewal": {}, "freeMovement": {}, "partner": {} }
```

- `scope` 的值是路径 ID，任意非空、无重复的组合，按问卷顺序保存（App 按集合比较）；为空、重复或不认识时 `createDraft` 抛错。`scopes(locale)` 按问卷顺序列出 7 条，名称用 `pt.target.<目标>`：`PT-NATURALISATION`（`naturalisation`）、`PT-PERMANENT`（`permanent`）、`PT-EU-LONG-TERM`（`long-term`）、`PT-GOLDEN-VISA`（`investment`）、`PT-TEMPORARY-RENEWAL`（`renewal`）、`PT-FREE-MOVEMENT-PERMANENT`（`free-movement`）、`PT-PARTNER-NATIONALITY`（`partner`）。
- 锁定后 `targets` 恒为范围对应的目标，第 0 步不问 `pt-targets`；步骤、分段和结果都按目标裁剪。
- App 三个模板：

  | 模板 | `scope` | 步骤 |
  |---|---|---|
  | 永久居留 | `["PT-PERMANENT", "PT-EU-LONG-TERM"]` | 0 日期与国籍、1 证件与出境、3 共同条件、4 欧盟长居 |
  | 黄金签证 | `["PT-GOLDEN-VISA", "PT-PERMANENT"]` | 0、1、3、5 投资居留；按续期办理时另有 6 续期递交与审查 |
  | 入籍 | `["PT-NATURALISATION"]` | 0、1、2 入籍条件 |

- 必填的只有评估日期、国籍类别 `pt-route`、居留许可 `pt-permits` 与出境记录 `pt-trips`（后两项确认没有即算已答；许可行里的类型与起始日、出境行里的两个日期必填）。其余都可以留空；添加了记录的，判决行的日期与刑期，工作派遣、离开欧盟等行的两个日期必填。
- 投资居留的"ARI 手续" `pt-investment-operation` 在网页上必填；有范围时不必填，`hint` 是 `pt.hint.investmentOperation`（写明留空时怎样判断，转永久要自己选）。留空时按引擎的推断显示后面（第 5、6 步）的题：有已生效的投资类永居为换发，有已生效的黄金签证卡为续期，否则为首次申请（`ptInvestmentProcedure`）。推断只决定显示哪些题，不写进草稿，也不进规范化答案。
  - 第 1、3 步里取决于手续的题（续期回执、两张卡之间是否一直在办理、住房）留空时与网页一样照问，因为后面还可能选转永久。
  - 推断随证件或日期变了时，已填的答案保留；自己把已选的手续清空时，推断出的手续不问的依赖题随之清掉。
- 规范化答案与加拿大同形：`{ answers, goals, simulationDate }`，`goals` 是所选目标，按问卷顺序。

### 13.3 步骤、分段与题目

- 步骤沿用 `portugalSteps`，标题 `pt.form.step*`；只有第 0 步有 `hint`（`pt.form.intro`）。
- 第 0 步一个分段 `scenario`（无标题）：评估日期、国籍类别、出生日期，未锁定范围时最后是选路径的多选题 `pt-targets`。第 1 步两个无标题、不折叠的分段 `history`、`receipt`（没有要问的题时 `receipt` 也在，题目为空）。其余分段带标题 `pt.section.<id>`、`collapsible: true`。
- 题目 ID 与网页元素 ID、校验错误键相同：`pt-` 加答案路径，如 `pt-permits-0-kind`、`pt-renewal-processedBetweenCards`、`pt-residence-criminalSentence-convictions-0-date`。选路径的复选框在网页上是 `pt-target-<目标>`。
- `boolean`、`choice` 都带 `blankLabel`：必填 `pt.form.choose`，选填 `pt.form.unknown`。选填的多选题（收入来源）的 `hint` 是 `pt.form.multiHint`，一项不选即未答，没有"确认没有"。
- 百分比（基金投向葡萄牙公司的比例）是 `number`，`value` 与 `set` 用百分数（60），`max: 100`，草稿里存小数（0.6）。
- 国籍判刑组的 `pt-nationality-crime-years` 填最长的一次刑期。选了有定罪，且所选入籍或伴侣取得国籍路径中有一项已递交、仍在审并适用旧法时，显示选填的 `pt-nationality-crime-totalYears`（多次判刑的合计刑期）。编辑时，所选伴侣路径的递交日在后面的步骤，尚未填完也先显示合计；评估和分享只在所选路径有适用旧法的在审申请时使用合计（SRC-120 arts. 7–8，p7）。只有一次的留空。合计只用于旧法的程序中止（SRC-121 art. 13(1)，p12，PD-703）。因日期或路径隐藏的答案留在草稿里，只把当前显示的答案用于评估与分享。旧草稿和分享链接里的 `years` 照原值读取。
- 许可类型 `pt-permits-<n>-kind` 有一项 `protection-pending`（任务 290），即等候国际保护决定期间的许可（autorização de residência provisória，Lei 27/2008 art. 27 n.º 1），排在 `visa` 后面，标题 `pt.option.permitKind.protection-pending`。以前存的草稿照常打开，填成 `temporary` 的含义和结果不变。不认识这个取值的旧版本读到它时，按读不懂的答案丢掉这张许可的类型。
- 紧接着的一项 `international-protection`（任务 290）是获得国际保护后的居留许可（难民身份或辅助保护，含按庇护法发给家属的，Lei 27/2008 art. 67），标题 `pt.option.permitKind.international-protection`。
- 再后一项 `temporary-protection`（任务 293）是临时保护证件（Título de Proteção Temporária，Lei 67/2003 art. 10，主要发给从乌克兰来的人），标题 `pt.option.permitKind.temporary-protection`。`to` 照证件填，决议延长的由引擎算。以前存的草稿照常打开，填成 `temporary` 的含义和结果不变；不认识这个取值的旧版本读到它时，按读不懂的答案丢掉这张许可的类型。
- 类型填 `temporary` 的行，`pt-permits-<n>-kind` 的 `hint` 总有 `pt.form.permitForTemporaryProtection`（任务 293），请持临时保护证件的人改选；显示的答案说到国际保护时（目标含欧盟长期居民，并且依据选了国际保护，或依据选了蓝卡又答了已获国际保护，或目前类别选了保护申请审理中），前面再加 `pt.form.permitForProtection`，提示可以改选 `protection-pending` 或 `international-protection`。不改也不影响校验。别的类型没有 `hint`。
- 居留连续性是否已核实 `pt-longTerm-protectionContinuityVerified` 有提示 `pt.hint.protectionContinuityVerified`（任务 290），写明怎样算核实过。依据：从申请日起合法、不间断居留，离境另按 n.º 4 判断（Lei 23/2007 art. 126 n.º 1 a、n.º 4，SRC-123 p101）；申请材料里有合法、不间断居留的证明（SRC-126 欧盟长期居民页）；从申请到发证的时间都计入（指令 2003/109 art. 4(2)，SRC-437）；AIMA 的居留年限证明（SRC-858）。
- 逾期递交的续期申请是否已获受理 `pt-renewal-lateSubmissionAccepted` 有提示 `pt.hint.lateSubmissionAccepted`（任务 296）：在期限内递交的、还没有递交的留空；已经逾期递交、AIMA 没有受理的选“否”，并填递交日期。题目 ID 与取值不变，以前存的答案照用；答了“否”又没有递交记录的，引擎按还没有递交算（见第 13.4 节）。
- 最终获保护的那次申请的日期 `pt-longTerm-protectionApplicationDate` 与居留连续性是否已核实，只在首次申请、选了国际保护依据、并且答案可能改变年限的状态或日期时出现（任务 293）。
  - 不问的情形：无论哪天提出申请，按居留许可算出的日期都已经是最早的。例如获得国际保护后的居留许可已持满五年；普通许可已连着满五年，以前也没有会打断居留的离境；离境满 6 个月以后，五年一律从回来那天重新数。
  - 判断由引擎入口的 `ptAsksProtectionApplication` 做：把申请日依次放在每张许可开始的那天，再放在第一次离境那天，看算出的日期是不是都与一直持有一张许可时相同。评估日以后还有离境的，也按最后一次回来那天看一遍，最后一张许可当作已续期。
  - 答了未获国际保护（`pt-longTerm-qualifyingProtectionGranted` 为"否"）的，两题都不问：申请与年限无关。
  - 不问时答案留在草稿里、不进评估，`PT-C01` 与普通依据一样按许可算，不要求填申请日。
  - 该问的没答时（申请日没填，或没答是否已获国际保护），引擎把没答的逐个代入：怎么答评估日都满足的，`PT-C01` 为 `MET`，都不满足的为 `NOT_MET`，其余为 `UNKNOWN`。居留连续性答"断过"只影响从申请日起算的年限，不会单独让 `PT-C01` 不满足。
  - 填了申请日以后，居留连续性单独判断（`ptAsksProtectionContinuity`）：答"是"与答"否"算出的日期相同就不问，例如离境已经打断了从申请日起算的居留。申请日还没填的，两题一起出现。
- 获得保护的日期 `pt-longTerm-protectionGrantedOn`（`date`，选填；答案在 `longTerm.protectionGrantedOn`，标题 `pt.field.protectionGrantedOn`，提示 `pt.hint.protectionGrantedOn`）在第 4 步，排在 `pt-longTerm-protectionContinuityVerified` 后面，平时不问。
  - 首次申请、选了国际保护依据、答了已获国际保护并填了申请日期，而且答案会改变年限的状态或日期时才出现（任务 293）；居留连续性没有答"断过"、离境也没有打断的，等候期间开始的许可满五年时从申请日起算也已满五年，通常不必问。判断由引擎入口的 `ptAsksProtectionGrant` 做：申请当天就获批与没有答，两者算出的确定日期或更早的可能日期不同才问；评估日以后还有离境的，也按最后一次回来那天看一遍（改用以后的评估日期时要用到）。
  - 因此下面这些不问：申请以后没有录入别的居留许可（居留签证与 `protection-pending` 不算；`PT-C01` 直接请人补填获批以后的许可）；申请以后开始的第一张就是 `international-protection` 许可；录入了 `protection-pending`，其余许可又前后接得上；从申请日起算的五年确定更早满。
  - 与别的题有关：两张卡之间的续期是不是一直在办理（`pt-renewal-processedBetweenCards`）没答、结果本来就悬着的，答了以后才可能出现。
  - 日期不能晚于评估日期（`pt.error.afterSimulation`），不能早于申请日期（`pt.error.beforeApplication`）。
  - 最后一张许可（居留签证与 `protection-pending` 不看）在申请以后、获批以前开始，又没有获批当天或以后开始的：保护的居留许可在获批以后才发（Lei 27/2008 art. 67 n.º 1–2，SRC-690 p29、SRC-691 p43），所以 `hint` 前面多一段 `pt.form.permitBeforeGrant`，请用户核对日期与类型。填的日期晚于 `international-protection` 许可起始日的，前面那段是 `pt.form.grantAfterPermit`，计算按这张许可的起始日。这不是错误，不影响校验和前进（引擎入口的 `ptTitleBeforeGrant`）。`PT-C01` 的说明请人补填许可时也写一句。
  - 隐藏时答案留在草稿里，不进评估，也不影响结果。换一个评估日期再评估时（如网页的"假如"），`longTerm` 要从原草稿取，不要从略去隐藏答案以后的草稿取：那一天可能要用到隐藏的答案。
  - 以前存的草稿没有这一题，照常打开，按没答处理。
- 担保人是否为难民一题（`pt-renewal-familyRefugeeSponsor`、`pt-investment-familyRefugeeSponsor`）按参考日期作答：写成 `{ recognised, assessedOn }`，参考日期变了就回到未答，`hint` 写明参考日期。
- 编辑：清空即去掉键，评估日期清空存 `''`；组清空后去掉整组；删掉列表最后一行回到未答；`confirmNone` 写空数组；同一条记录里依赖被改答案的题随之清掉，随手续、日期或目标隐藏的答案保留。`switchGroup` 不改草稿（没有可不适用的组）。

### 13.4 结果与日期

栏标题取引擎的（"葡萄牙适用法律"），检查项的 `kind` 与说明同网页（`portugalPathwayView`）。没有短路。涉及难民担保人的豁免时，`resultNotes` 为 `pt.result.refugeeSponsorTiming`，否则为空。

| 路径 | 日期 | 类型 | 回写 |
|---|---|---|---|
| `PT-NATURALISATION`、`PT-PERMANENT`、`PT-EU-LONG-TERM`、`PT-PARTNER-NATIONALITY` 的申请，`PT-GOLDEN-VISA` 的首次申请与转永久 | `earliestDate`：已评估的条件在这天都满足 | `filing` | 是 |
| 前四条的申请 | `timeEarliestDate`：只按时间条件，尚未到的日子 | `timeOnly` | 按下表核对 |
| `PT-GOLDEN-VISA` 续期、`PT-TEMPORARY-RENEWAL` | 续期窗口两端各一条，先早后晚：最早可以递交续期（`pt.result.renewalOpens`）、最晚递交续期（`pt.result.renewalDeadline`）；`label` 单独看就分得清是哪一端，要显示出来 | `renewalWindow` | 否 |
| `PT-FREE-MOVEMENT-PERMANENT` | `earliestDate`：永久居留权取得日；只有时间算得出来时不给日期，只给 `timeStatus`；取得后离境已使权利丧失或待确认的（`PT-F02-RETENTION`）不给 | `acquisition` | 否 |
| 已递交仍在审的申请（`pendingApplication`、`partner.pendingApplication`），已有永久或长期居民身份的保持与换卡，投资类永居换发，不适用的路径 | 不给日期 | — | — |

- **只看时间条件的日期**取现有计时结果，不另写规则。
  - 有两种读法时给确定的（较晚的）那个，较早的写在时间检查项的说明里。
  - 时间条件在评估日已满足时只给 `timeStatus: 'MET'`，不给日期；10 年内达不到、或只有宽读法才达得到时，两个都不给。
  - 填了出生日期、到时间条件满足日还没成年的，最早成年那天才能递交，年限的状态和日期都按成年那天算，因为从评估日到那天，许可可能到期，居留和离境也会进入或离开计算期间。
    - 那天年限确定满足的，日期就是成年那天。
    - 那天不能确定的，路径状态是待确认，日期只按时间给：计算期间里有离境的，仍是成年那天；要看许可到期后的时间算不算的，是不算也满足的那天。
    - 那天没有许可或年限不够的，日期往后推到确定满足的那天；成年后 10 年内没有的，不给日期。
    - 成年那天的结果与评估日不同时，`PT-A02` 显示成年那天的结果，说明第一句写明按那天算。
    - 评估日和成年那天都在旧国籍法施行期间的，按旧法看成年那天；那天不满足的不给日期。
    - 无国籍人不顺延：Lei 37/81 art. 6(3) 要求的条件不含第 1 款 a 项（成年）。
  - 等候国际保护决定期间的许可（`protection-pending`）：入籍按合法居留计入，新旧国籍法相同，受理以前与到期后的空档不计（PD-743）；永久居留不算；欧盟长期居民一律当作等候时间，不进确定的日期（PD-726）。它不顶替别的许可：普通许可照常按时续期来推算，续期与两张卡之间的题照常问。记录里最后只有它时，到期后当作按时续期，列入 `renewedCards`，`PT-A02` 所在路径的 `assumptions` 写明假设获得保护。
  - 获得国际保护后的居留许可（`international-protection`）：入籍计入；欧盟长期居民与普通许可一样计入，并且是等候时间的终点；永久居留算不算没有写（PD-744），确定的日期不算它，算进去更早的写进 `PT-B01` 的说明，模拟日只有算它才够的为 `UNKNOWN`。到期、续期与 `temporary` 一样推算，但不走 `PT-TEMPORARY-RENEWAL`，`PT-E01` 的说明写明按庇护法续期。它的许可期内离境达到 art. 85 上限的，`PT-B01-CANCELLATION-RISK` 为 `UNKNOWN`（与黄金签证一样）；同时有 `temporary` 许可也达到上限的，仍为 `NOT_MET`，说明写那一张。
  - 临时保护证件（`temporary-protection`，任务 293）：三条路径的确定日期都不算它，算进去更早的写进 `PT-A02`、`PT-B01`、`PT-C01` 的说明，模拟日只有算它才够的为 `UNKNOWN`（入籍与永久居留 PD-755，欧盟长期居民 PD-756）。持证当天不能申请永久居留和欧盟长期居民，`PT-C01-CATEGORY` 按记录判 `NOT_MET`（答了已获得国际保护的除外）。到期日早于 2027-03-04 的都算到那天。它和别的许可不并存：谁后开始就以谁为准，前一张算到前一天为止，不管填的到期日是哪天，也不推算续期；同一天开始的以别的许可为准。它不当作按时续期，不进 `renewedCards`，不做离境注销检查；评估日持它的，`PT-TEMPORARY-RENEWAL` 为 `NOT_MET`，也不问旧卡的续期是否在办理。
  - 离境可能导致注销的检查（`PT-B01-CANCELLATION-RISK`）按每张许可分别算。填了起止日的，边界就是已知的；到期日在 2020-02-22 至 2025-06-30 之间的，法令把效力延长到 2025-10-15（DL 85-B/2025 art. 2 n.º 1），按卡面日期没有达到上限、算到延长的止日或新卡开始前一天才达到的，为 `UNKNOWN`，说明写出两种算法各多少天（PD-146，任务 293）。没有填到期日的行，和由系统续下去的（推算的续卡、`recordedTo` 次日以后）还代表以后的续期，哪天换卡不知道：
    - 多久以内当一张：普通许可首张 2 年、续期 3 年（art. 75 n.º 1），学习 1 年（中学的最长 1 年，art. 92 n.º 2；类型不分中学、大学），黄金签证 2 年（art. 90-A n.º 2），国际保护 3 年（辅助保护的 3 年，Lei 27/2008 art. 67 n.º 2；类型不分难民与辅助保护）；可能在 2020-02-22 至 2025-06-30 之间到期的，延长到 2025-10-15（DL 85-B/2025 art. 2 n.º 1）。同类的上一张一直接到它开始前一天的，算续期，否则算首张。
    - 还没过这一天的，就是一张，照填写的算，可以是 `NOT_MET`：题目提示卡面日期还没到的可以留空，每张证件填一行，所以留空就表示这张卡到评估日仍有效。
    - 过了的，可能已经换过卡，把依法可能的换卡日都考虑进去：哪天都可能换；每张最长 3 年（家属的首张可以随担保人到 3 年，art. 107 n.º 1；高等教育 3 年，art. 91 n.º 2），黄金签证 2 年，国际保护 5 年（难民的，Lei 27/2008 art. 67 n.º 1），延长同上。不论怎么换都达不到上限的为 `MET`，其余为 `UNKNOWN`，说明请用户填上续期卡的起止日，没有换过的填这张的到期日。填了以后，累计天数仍可能因月数换算待确认（PD-146）。许可可以比最长期限短，所以这一段不会是 `NOT_MET`；`NOT_MET` 只来自边界已知的许可。
    - 预告以后的离境同理：到那天还当一张的，写它的许可期内在哪天达到上限；可能已经换过的，写到哪天可能达到，要看是哪天换的。
  - **入籍有离境记录时**（PD-144）照样给，说明写"国籍法没有规定离境怎么算，以登记机关认定为准"；路径状态仍是待确认。按居留许可年限已满的不给日期，`timeStatus` 是 `UNKNOWN`。
  - 伴侣入籍只有登记、对方国籍等关系条件都答了符合、只差年限时才给日期。伴侣、蓝卡与国际保护依据的年限由答案直接算，已满年限时不给 `timeStatus`。
  - 国际保护依据有两种算法，取较早满足的（PD-726）：
    - 从获得保护的那次申请之日起满 5 年，要没有被离境打断（单次满 6 个月，或合计超过 10 个月），并且居留连续性已核实。
    - 与普通依据一样，递交前 5 年按居留许可一直合法居留。算确定时间的许可只有两类：申请保护以前就开始的，连同在它到期当天或次日开始的续期；获得保护当天或以后开始的。录入了 `protection-pending` 的，其余许可就不会是等候期的，都算确定（任务 290）；只录入 `international-protection` 的不这样推断。从申请保护到后一类的第一张许可生效是等候时间，算不算没有写，等候期间开始的许可也不当作确定，算进去的日子只写进 `PT-C01` 的说明。例外（任务 293）：从申请日起也已满 5 年、录入的离境没有打断、居留连续性没有答"断过"的日子，录入的许可不论是哪一种都满 5 年，全部算确定。
    - 没答获得保护的日期（`pt-longTerm-protectionGrantedOn`），或者获得保护当天或以后开始的许可一张都没录入，又没有别的确定日期的，`PT-C01` 为 `UNKNOWN`、不给日期，说明第一句写要补什么。还要算进两张卡之间的空档才够、而那段续期（`pt-renewal-processedBetweenCards`）没答的，一并请人补答。
    - 已有确定日期的，说明里的"请……，日期可能会提前"只在补答以后确定日期真能提前时才写。
    - 从申请日起算确定能满足的，状态不因可能更早而变成待确认，更早的可能只写进说明。只用到这种算法的，已满年限时不给 `timeStatus`；用到居留许可的与普通依据一样给。
  - 不给的：已有在审的入籍申请（`pendingApplication`）；欧盟、欧洲经济区与瑞士国民的入籍（按自由流动登记的居留没有计入，PD-140；原因写在 `PT-A02` 说明的开头），永居、长居与黄金签证对他们不适用。
- **续期窗口**：到期前 90 天至 30 天，不早于这张卡的生效日。已在期限内递交（日期在窗口两端之间、不晚于评估日；看哪个日期见下面“怎样算递交”）、期限已过、许可已被注销、正在服刑并已被判附加驱逐（任务 296）、投资没有维持（`PT-D07` 为 `NOT_MET`）、卡的有效期只有 30 天或更短（没有一天可以按时递交），或卡上没有到期日（填到评估日 20 年以后的按没有算）时不给。
  - 黄金签证过了期限的（还没递交、逾期递交，或卡的有效期只有 30 天或更短），`PT-D07-WINDOW` 为 `UNKNOWN`（PD-149，任务 293）：法律对逾期申请只写罚款，没有写不受理（Lei 23/2007 art. 201）。2025-06-30 以前到期的，说明写上法令延长（DL 85-B/2025 art. 2）；2020-02-22 起到期、还没有递交的，写上只在 AIMA 的续期平台办理，并写明从 2026-02-16 起（`goldenVisaPortalFrom`，SRC-878，SRC-481 第 21 问）；还在期限内的也写（任务 296）。没到期的卡，各项年限照旧当作续期来推算，`assumptions` 写明没有在期限内申请续期、以 AIMA 仍给续期为前提。
  - 过了期限、结果为 `UNKNOWN` 的，两条路径说明的第一句都写明能不能续以 AIMA 的决定为准；这张卡名下没有递交记录的，再写明期限已过、按所填答案还没有递交（任务 296）。
  - 没有填递交日、只有回执或缴费凭证的签发日在期限以后的（任务 296），两条路径的说明都写“所填的回执签发日”或“所填的缴费凭证签发日”，不写成递交日期，并写明是否逾期看实际递交日（Lei 23/2007 art. 78 n.º 1、art. 201）。黄金签证最低停留的说明、其他路径里推算黄金签证的说明同样写。状态与日期仍按签发日算。有效期只有 30 天或更短的卡，哪天递交都已过期限，不写这一句。
  - 递交得早于窗口的，不论评估日在窗口以前、期间还是以后，`PT-E01` 与 `PT-D07-WINDOW` 都为 `UNKNOWN`，第一句写明条例的窗口（到期前 90 天至 30 天）、所填日期早了多少天、以 AIMA 的决定为准（PD-149，任务 296）；窗口日期在期限过去以前照给。怎样算递交：填了递交日的只看递交日，不看回执和缴费凭证；没有填的才看这两样，任一在窗口内的算按时，都不在的，期限以后的优先于窗口以前的。递交日早于当前卡生效日的，普通许可与黄金签证都按没有填写当前卡的递交日处理（任务 299）。普通许可在首句请用户补填当前卡的递交日。家庭团聚续期没有当前卡的递交日时，用 `PT-E01` 认可的当前卡回执或缴费凭证签发日判断适用规则；也没有这两种凭证时按评估日判断（SRC-689 arts. 8–9，p9，PD-441）。仍持原卡或填了以后的递交日时，普通许可照原办法判断。法律只规定该卡的递交期限（SRC-123 art. 78(1)，p66）。逾期递交一题不影响提早递交的情形。
  - 普通许可过了期限的，`PT-E01` 看有没有递交（递交日、回执或缴费凭证任一有了就算，任务 296）：还没有递交的为 `UNKNOWN`，与黄金签证一致，逾期递交一题答了“否”也一样；递交了的按这一题，没有受理的为 `NOT_MET`，没答的为 `UNKNOWN`，已经受理的看其余条件。除答了已经受理的以外，说明写上罚款（art. 201）；还没有递交的再写 AIMA 的申请办法（SRC-878，任务 293）：2020-02-22 至 2025-06-30 到期的在 services.aima.gov.pt/RAR/reqrenew，以后到期的在续期平台；两种都写明公告日期 2025-09-26（`endedPermitRenewalAnnounced`），模拟日期更早时看得出是后来才有的。还在期限内、没有递交的，2025-07-01 起到期的也写续期平台（任务 296）；更早到期的，AIMA 没有写期限内在哪里申请，不写。那天持的是后来的证件时，这些都不写。
  - 不能续期的，说明第一句写明原因，不再写窗口、罚款和申请办法（任务 296）。许可已注销的（两道题任一说已注销，Lei 23/2007 art. 85 n.º 5），普通许可写在 `PT-E01`，黄金签证写在 `PT-D08`；正在服刑并已被判附加驱逐的（同法 art. 79 n.º 1），普通许可写在 `PT-E01` 与 `PT-E05`，黄金签证写在 `PT-D08-CRIME`；两样都有的，`PT-E01` 写已注销。黄金签证写明原因的那一项排在申请条件的最前面，结果页的摘要不会把它折叠；`PT-D07-WINDOW` 状态仍只按日期算，也先写这一句，并注明只核对日期。
  - 黄金签证的最低停留（`PT-D07-STAY`，DR 84/2007 art. 65-C，SRC-124）：许可到期时已经结束的停留期没住满的，不满足，不给窗口。续期时还没结束的一期，条例没有写要不要先住满（PD-148）：窗口开始时（评估日更晚的按评估日，已递交的按递交日，逾期递交的也一样）还没住满的为 `UNKNOWN`，说明写还差几天、哪天住满、怎样更稳妥；窗口照给，最早一端不推后。卡面到期以后、逾期递交（没递交的按评估日）以前才结束、又没住满的一期，也是 `UNKNOWN`：条例没有写逾期续期时要不要算它。按录入的出境到结束都住不满的一期，此后续期无望：各项年限只推算到它结束时那张卡到期。
- **阻断项**以那一天为评估日重算（只重算下表的条件，不重算计时），`NOT_MET` 即不回写并列入 `blockedBy`，`UNKNOWN` 不阻断。它们的标题单独看也明白，可以直接接在"以下条件不满足"后面。许可是否已被注销有两道题（`pt-renewal-residencePermitCancelled` 与 `pt-residence-statusCancellation`），任一说已注销就算：

| 路径 | 检查项 | 内容 | 依据 |
|---|---|---|---|
| `PT-PERMANENT` | `PT-B01-TITLE` | 许可已被注销 | Lei 23/2007 arts. 80(1)(a)、85（SRC-123） |
| | `PT-B02` | 近 5 年刑期单独或合计超过 1 年，已超过就算，不看记录是否完整。逐条填了判决的，按那一天往前数；只填了合计的（判决列表确认为空时也看合计），要已核对在葡居住期间的判决日期才算，评估日在那一天往前数 5 年以外时不再计入 | 同法 art. 80(1)(b) |
| | `PT-B02-GENERAL` | 主管机关已认定有 SIS、判刑或 UCFE 拒绝事由 | 同法 art. 81(3)（SRC-491） |
| `PT-EU-LONG-TERM` | `PT-C01-TITLE` | 许可已被注销 | 同法 arts. 85、126(1)(a) |
| | `PT-C01-CATEGORY` | 学习、临时保护、季节工、派遣、外交等不能申请的类别；那天持临时保护证件的按记录判。答案说的是评估日持的证件，换一天时按记录看那天持的是不是同一类（引擎入口的 `ptCategoryOn`，任务 293）：同一类的（含同类续期）照用；换成学习类或临时保护证件的，不满足；换成别的，不能申请的答案不再用，为 `UNKNOWN`，答"合资格"的照旧。对比时改到别的日期、在问卷里改评估日，都这样换算，见"当作按时续期的证件"一节的 `currentCategoryOn` | 同法 art. 125(2) |
| | `PT-C02` | 国际保护被撤销或不续 | 同法 art. 127(3) |
| | `PT-C08` | 主管机关已认定有公序或公共安全障碍 | 同法 art. 127(1) |
| `PT-NATURALISATION` | `PT-A02-TITLE` | 许可已被注销。填了主管机关的结论，或续期时答了已被注销才出现；在审申请、旧法，以及欧盟、欧洲经济区与瑞士国民没有这一项 | Lei 37/81 arts. 6(1)(b)、(3)、15(1)（SRC-120）；Lei 23/2007 art. 85（SRC-123） |
| | `PT-A-STATELESS` | 按无国籍人申请，但没有获认定 | Lei 37/81 art. 6(3) |
| | `PT-A06` | 拒绝作出庄严声明 | 同法 art. 6(1)(e) |
| | `PT-A07` | 法律列明的重罪判刑：主管机关已认定构成障碍；或答案已写明终局、实际执行、超过 3 年、列明罪类且在葡萄牙可罚（法律推定构成障碍，可以反驳，检查项仍是待确认） | 同法 art. 6(1)(f)、(14)–(16) |
| | `PT-A08`、`PT-A09` | 安全威胁；联合国或欧盟限制措施 | 同法 art. 6(1)(g)、(h) |
| `PT-PARTNER-NATIONALITY` | `PT-G03-CRIME`、`PT-G03-SECURITY`、`PT-G03-SANCTIONS` | 同 A07–A09 | 同法 arts. 3(4)、6(1)(f)–(h) |

- 不阻断：语言、文化、公民知识、生计、住房、医保、税社保、材料、费用，以及离境可能导致注销的风险提示（`PT-B01-CANCELLATION-RISK`，只是"可以"注销）。伴侣入籍的 `PT-G04`（实际联系）与 `PT-G05`（外国公职或军役）是 Lei 37/81 art. 9 的异议事由，由检察院在取得登记以后提出，也不阻断。
- `run` 也接受还没完成的草稿：国籍类别没填时栏里没有路径（栏标题用规则集的 `pt.policy.title`）；校验不过的答案连同它所在的整条答案略去再评估，草稿有任一可见步骤过不了校验时所有日期都不可回写。

### 13.5 本地存取

`encodeStoredDraft` 给出 `{ country: 'pt', draft }`。`migrated` 不会出现。`partial`：丢弃以题目为单位，整段不是对象时丢整段（如 `pt-residence`），评估日期读不出时用 `today` 并列入 `pt-simulationDate`，`targets` 读不出或与范围不一致时改为范围（没有范围时去掉不认识的）并列入 `pt-targets`，已完成但过不了校验的改回未完成，并停在第一个有错的步骤；存着的步骤不在这份草稿里时回到第 0 步。隐藏的答案也查类型。`unreadable`：不是葡萄牙草稿、版本不认识或范围无效。网页的分享链接与本机草稿仍用严格读取，去掉 `scope`。
