# 无头问卷状态机契约（任务 206）

每个国家的问卷整理成一个不依赖 React、what-if 和浏览器 API 的状态机：取题、编辑、校验、导航、规范化答案、结果加工和本地存取都在里面。网页问卷页和 iOS App（经 JavaScriptCore 运行）都只渲染它给出的东西，用户的每次编辑作为动作交回给它。加拿大第一个迁入，其他国家迁入时沿用同一契约，需要时扩展字段类型。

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
| 居住期 helper | 引擎包入口导出的 `continuousRun`、`countedGracePeriod`、`replaceSuperseded`、`countsForSkilledWorker` |
| 德国状态机（任务 211） | `apps/web/lib/germany-machine.ts` 导出的 `germanyMachine` |
| 德国引擎（按国家） | `@uk-immigration/engine/germany`（`packages/engine/src/germany-index.ts`） |
| 德国参数（按国家） | `@uk-immigration/policy-data/germany`（`packages/policy-data/src/parameters/germany-2026-11.ts`） |

- 加拿大状态机的值导入只到达加拿大的引擎、参数、词典（`i18n/countries/canada*.ts`、`i18n/machine.ts`）与几个共享纯模块（`lib/dates.ts`、`lib/source-link.ts`、`lib/sources.ts`、`lib/source-pages.ts`、`lib/machine.ts`），不经 `lib/questionnaire.ts`、`i18n/index.ts`、what-if 或 React。`apps/web/test/canada-machine.test.ts` 第一项测试沿值导入核对这张清单；新增依赖要在测试里显式列出。
- 不用 `URL`、`URLSearchParams`、`structuredClone`、`window`（JavaScriptCore 没有）；测试在去掉这四个全局对象时跑一遍各函数。
- 引擎与政策参数包没有声明 `"sideEffects": false`（会改变网页的构建产物，见任务报告），改为提供按国家的子路径。加拿大引擎从子路径取参数，以 `@uk-immigration/engine/canada` 为入口单独打包时只含加拿大引擎、加拿大参数和 `dates`、`pilot`、`rule` 三个共享模块；`packages/engine/test/index.test.ts` 核对这一范围。
- `today` 一律由调用方传入（`YYYY-MM-DD`，设备本地日期）。加拿大用它做新草稿的评估日期和读不出的评估日期的回退值，其余函数不读当前时间。用到文案的函数另收 `locale`（`'zh-CN' | 'en'`）。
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

### 德国草稿与范围（任务 211）

德国的形状（`GermanyDraft`，草稿格式版本仍为 1）：

```json
{
  "version": 1,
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

### 标准字段类型

| `type` | 值（`value`） | 其他字段 | 编辑 |
|---|---|---|---|
| `boolean` | `'yes'`、`'no'`，或 `options` 里的其他值（如加拿大的 `'not-required'`，表示该条件不适用） | `options` | `set` 选项值，`null` 清空 |
| `choice` | 选项值 | `options` | 同上 |
| `multiChoice` | 选项值数组 | `options`（可带 `group` 分组标题） | `set` 整个数组，`null` 清空；含未知选项时不改 |
| `date` | `YYYY-MM-DD` | `max`（`9999-12-31`） | `set` 字符串，前后空格去掉，空串、纯空白或 `null` 清空 |
| `text` | 字符串 | | `set` 字符串，前后空格去掉，只剩空白即清空 |
| `number` | 数字 | `integer`、`min`、`max?` | `set` 数字或数字字符串，空串或 `null` 清空；非有限数不接受 |
| `group` | 可不适用的组为 `'yes'`/`'no'` | `children`；可不适用的组另有 `options` | `switchGroup` |
| `set` | — | `children`：一组同类答案（逐年报税、成绩、每周各天工时） | 对子项 `set` |
| `list` | — | `rows`：每行是 `group`（一条记录）或 `date`；`canConfirmNone` | `addRow`、`removeRow`、`confirmNone` |
| `month`（任务 211） | `YYYY-MM` | | `set` 字符串，前后空格去掉，空串或 `null` 清空 |
| `date` 的 `alternatives`（德国，任务 211；形状同澳大利亚） | 选了它时等于该选项的 `value` | `alternatives`：只有一个代替日期的答案（`Option`），如德国的"已确认有效期覆盖模拟日""无延期决定"；草稿里存 `null` | `set` 选项值选它，日期字符串填日期，`null` 清空 |
| `list` 的数字行、选项行（任务 211） | 每行一个数字或一个选项 | 行的类型是 `number` 或 `choice`；数字行新建时为空（草稿里 `null`），选项行新建时取第一个选项、没有空选项 | 对行 `set`（选项行不接受空值）；`addRow`、`removeRow` |

所有题目共有：`id`、`label`、`hint?`、`required`、`state`、`error?`。

- `state`：`unanswered`（未答）、`answered`（已答）、`none`（确认没有：列表确认没有记录，或可不适用的组选了"不适用"）。布尔题答"否"是 `answered`，值为 `'no'`。组、数值组、逐年报税和列表的行，按它显示出来的子题判断：有子题已答才算已答，隐藏的旧答案不算；可不适用的组选了"适用"本身就是已答。
- `required` 的题目，网页在标签后加 ` *`。组里有必填项时，组的 `hint` 说明"填了这一组的任一项时，标 * 的项目必填"。
- `error` 是该步当前的校验结果。App 可以只在用户尝试前进后显示。

### 题目 ID

与网页表单元素 ID 相同，也是校验错误的键：`ca-` 加答案路径，以 `-` 连接。

- 分段：`ca`（根）、`ca-residence`、`ca-federal`、`ca-federal-principal`、`ca-pnp`、`ca-pnp-ontario`、`ca-express`、`ca-quebec`、`ca-atlantic`、`ca-family`。
- 字段：`<分段>-<字段>`，组内 `<组>-<字段>`，列表行 `<列表>-<序号>`，行内 `<列表>-<序号>-<字段>`；成绩等数值组 `<字段>-<序号>`；逐年报税 `<字段>-<年份>`；"延至某日"的日期 `<字段>-until`；按路径重复的题 `<字段>-<路径 ID>`，例如 `ca-federal-applications-CA-PNP-signed`。

ID 由状态机给出，App 不要自己拼，也不要反解析（路径 ID 本身带 `-`）。

### 德国的步骤、分段与题目（任务 211）

- 步骤沿用 `germanySteps`，标题 `de.form.step0`…`step5`，各步提示 `de.form.optional`。分段：第 0 步 `scenario`（无标题：模拟日期、首次入境日、出生日期，未锁定范围时再加选路径的多选题 `de-routes`，选项按定居、入籍、许可存续与自由流动分组）；第 1 步 `history`（无标题，提示 `de.form.historyHint`：许可、出境与逐份文书）；第 2 步四个可折叠分段 `commonIdentity`、`commonLivelihood`、`commonPensionWork`、`commonLanguageHousing`；第 3 步每条有专用题的路径一个分段（`id` 为路径，标题 `de.route.<路径>`，不折叠，R05 与 R05-fast 共用 `R05`）；第 4 步可折叠的 `natIdentity`、`natLivelihood`、`natLanguageConduct`，再加 R08、R16、R17 各自的分段（不折叠）；第 5 步 `fees`（无标题，提示 `de.form.feesHint`）。
- 题目 ID 与网页表单元素 ID、校验错误键相同：`de-<字段>`（第 0、1 步，如 `de-simulationDate`、`de-permits-0-kind`、`de-titles-0-trips-0-outsideArea-0-from`）、`de-common-<字段>`、`de-route-<路径>-<字段>`、`de-nat-<字段>`、`de-nat-<R08|R16|R17>-<字段>`、`de-fees-<字段>`；组内 `<组>-<字段>`，列表行 `<列表>-<序号>`。网页把路径勾选框写作 `de-route-<路径>`。
- `required` 与网页的星号一致：许可的到期日在求职许可、机会卡与后续机会卡时必填；选路径的题网页不标星号，`required` 为 `false`，校验仍要求至少选一条。组里有必填项时组的 `hint` 为 `de.form.optionalGroup`。
- 折叠分段的展开：网页另用德国状态机自己导出的 `germanySectionQuestionIds(draft, step)`（不属于契约，App 可以不理会），得到各分段顶层全部题目的 ID（含当前隐藏的）；上次检查的错误落在其中任一题之下时分段保持展开，与原页面相同，改答案把报错的题隐藏后分段也不会突然收起。
- 编辑：清空草稿根上的答案时设为 `undefined`（网页按补丁合并草稿，这样也能清掉），模拟日期清空存 `''`；文本按原样保存，空串清空（网页逐键写回，去空格会吞掉词间空格）；组与列表行内编辑后，`when` 不再成立的子题从该记录删除，组清空后去掉；新许可行为 `{ "kind": "skilled" }`，其余记录行为 `{}`；逐份文书 `titles` 不能确认没有（没有文书会使依赖许可的路径都判为不满足），已是空列表时可以恢复为未答；选项列表没有行即未答，不提供"确认没有"。

### 编辑动作

```ts
type EditAction =
  | { type: 'set'; id: string; value: string | number | string[] | null }
  | { type: 'addRow'; id: string }                    // 列表 ID
  | { type: 'removeRow'; id: string }                 // 行 ID
  | { type: 'confirmNone'; id: string; none: boolean } // 列表没有行时：确认没有 / 改回未答
  | { type: 'switchGroup'; id: string; option: string | null };
```

- 未知或当前不显示的题目（包括草稿不显示的步骤上的题目）、题目不接受的值：返回原草稿，不报错。
- 清空最后一个答案时，空的记录和上层对象一并去掉，引擎读为未答。
- 删掉列表的最后一行，列表回到未答，不是"确认没有"。
- 可不适用的组再次选"适用"不会清掉已填的详情；组标为适用后清空全部详情仍算适用（空对象）。
- 数值组全部清空即为未答。

## 5. 校验

`validateStep` 与 `advance` 的错误都是 `{ [questionId]: message }`。规则：必填、日期有效（四位年份）、非负数、整数、上限、结束日不早于开始日（`from`/`to`、`from`/`until`、`departed`/`returned`、`issued`/`expires` 等），只查可见的题。必填的数值组全空时报在组上，部分填写时报在第一个空项上。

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
- 来源：`url` 已按定位解析到具体页面和 PDF 页码；官方地址失效时换成存档副本并给出 `officialUrl`，`kind: 'archive'`；登记为非政府机构发布的来源（`lib/sources.ts` 的 `secondarySources`）为 `secondary`。加拿大的来源都是官方来源。
- 短路：已是或可能按血统是加拿大公民时只有短路说明，没有栏，来源为 SRC-260 Citizenship Act s.3。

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

德国（任务 211）：只有现行法一栏（`de.current-law-2026-11`，`CURRENT_LAW`），规则集元数据来自 `lib/germany-rule-sets.ts`。结果只含草稿 `routes` 的路径；检查项 `kind` 与网页结果页相同（`classifyGermanyChecks`：费用为 `budget`，庄严声明与证书为 `afterApproval`，程序性说明为 `information`，年限项为 `time`）。德国没有短路，`resultNotes` 为空。

| 情形 | 类型 | 文案 | 回写 |
|---|---|---|---|
| R01–R08（含 R05-fast）、R15 的路径 `MET`（`earliestDate` 为模拟日）或 `FUTURE`（`earliestDate`） | `requirementsMet` | `de.result.earliest` | `MET` 是；`FUTURE` 时其他条件是按模拟日评估的，按那一天核对本路径的阻断项，有 `NOT_MET` 即否 |
| 上述路径给出 `timeEarliestDate`（只按时间条件，其他条件未满足或待确认） | `timeOnly` | `country.timeDate` | 按那一天核对本路径的阻断项，有 `NOT_MET` 即否 |
| 上述路径的时间条件在模拟日已满足（`timeStatus` 为 `MET`，引擎不给 `timeEarliestDate`） | 不给日期，只给 `timeStatus` | — | — |
| R00 的 `earliestDate`（及 `timeEarliestDate`） | `obligationMet` | `de.result.earliest`（及 `country.timeDate`） | 否 |
| R09–R14、R16–R18 | 不给日期 | — | — |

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

逐份文书（`titles`）是按模拟日核查的：模拟日之后才生效、`titles` 里又没有种类与生效日都相同的一行的许可，在那一天按只含种类与生效日的占位核查评估——失效事由与出境没有答案，`DE-C63-current`（R03 还有 `DE-C19`）按待确认处理，不阻断；许可本身的到期日与续期答案照常并入（那一天已过到期日、又答了没有续期时仍为 `NOT_MET`）。为这份许可单填的一行（带生效日）照常评估，有失效事由即阻断；`titles` 里已有同种类、没填生效日、又没匹配到模拟日许可的一行时，这一行就是将来许可的核查，不为该种类补占位行，由引擎照原样用这一行评估。`titles` 为空列表时按没有文书评估，不补占位行。这只是状态机按日核对的做法，引擎在模拟日的结果不变。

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

德国（任务 211）：`encodeStoredDraft(draft)` 给出 `{ country: 'de', draft }`，`draft` 与网页本机保存的形状相同（`storeGermanyAnswers`：各段里待答的是否题写为 `null`，数字列表的空行不存），所以网页存的草稿经 `decodeStoredDraft` 读出为 `intact`。

| 情形 | `status` | `dropped` |
|---|---|---|
| 严格读取（`decodeGermanyDraft`）通过，没有旧版答案，范围与 `routes` 一致 | `intact` | 空 |
| 没有版本号的旧时间线草稿，按 `migrateLegacyGermanyDraft` 换写 | `migrated`（换写后已完成却过不了现在校验而改回未完成时为 `partial`） | 空；旧迁移本来就略去读不了的行或数值，不逐项列出 |
| 旧版生计题（`livelihoodConfirmed`）、§ 51 旧题（`noListedExpulsionInterest`）答"是"，换写为现在的题 | `migrated` | 空 |
| 上述旧题答"否"，读作未答 | `partial` | `de-common-livelihoodAuthority`、`de-titles-<n>-noDisqualifyingExpulsionInterest` |
| 类型不对、选项不存在、读不了的行或列表项、无效日期 | `partial` | 按题目列出（列表行与列表项为 `<列表>-<序号>`）；模拟日期读不出时用 `today` 并列入 `de-simulationDate` |
| 已完成但过不了现在的校验 | `partial`，改回未完成并停在第一个有错的步骤 | 可以为空 |
| 有 `scope` 但 `routes` 与范围不一致 | `partial`，`routes` 改为范围 | `de-routes` |
| 不是德国草稿、版本不认识、答案格式不认识、五段中有不是对象的、范围无效 | `unreadable` | 空 |

- 一个组、列表或选项/数字列表，里面的内容全部被丢弃时回到未答，不会变成"确认没有"。宽松读取只保留问卷里有的题目；草稿不显示的步骤也一并读取，留作隐藏答案。
- 网页的分享链接与本机草稿仍用严格读取，严格读取不保留 `scope`。

## 8. 迁入其他国家时

- 新建 `<国家>-machine.ts` 满足 `QuestionnaireMachine`，网页问卷页改为按 `getQuestions` 渲染；组件里的显示条件、联动、作废与写回都移入状态机。
- 字段类型不够用时在 `machine.ts` 扩展，不要在国家模块里自定义渲染约定。
- 规则集元数据拆到 `<国家>-rule-sets.ts`；给引擎与参数补 `/<国家>` 子路径，单独打包时只含该国与共享模块。
- 结果里的日期逐个给出类型和回写判断，阻断项按国家显式列出。

## 9. 澳大利亚（任务 210）

`australiaMachine` 满足 `QuestionnaireMachine<AustraliaDraft, AuFullPathId>`，`country: 'au'`，草稿格式版本 `1`。网页 `australiaModule` 的新建草稿与结果加工调用它，问卷页 `app/australia/simulate` 按 `steps`、`getQuestions` 渲染，编辑都经 `applyEdit`。

- 值导入只到达澳大利亚引擎与参数的子路径、`lib/{australia-machine,australia-draft,australia-fields,australia-rule-sets,machine,dates,source-link,sources,source-pages}.ts`、`i18n/countries/australia*.ts` 与 `i18n/machine.ts`；`apps/web/test/australia-machine.test.ts` 第一项测试核对这张清单。以 `@uk-immigration/engine/australia` 为入口单独打包时只含 7 个澳大利亚引擎模块、澳大利亚参数和 `dates`、`pilot`、`rule`。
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
| 带字面答案的组（英语学历、考试、邀请、入籍考试、最近刑期等） | `type: 'group'`，`options` 是字面答案加 `details`（"填写具体情况"），选 `details` 时才有 `children` | `switchGroup` 选项值；再次选 `details` 保留已填详情；`null` 清空 |
| 成绩四元组 | `type: 'set'`，4 个 `number` 子题 | 对子题 `set`；四项都清空即未答 |
| 财年列表 | `type: 'list'`，行是 `number`（`integer`，`min` 1900，`max` 2100），空行值为空 | `addRow` 加空行，对行 `set`，`removeRow`；`confirmNone` |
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
- 路径自身的时间检查项（`kind: 'time'`，以该路径实际有的为准）也按那一天核对：`timeOnly` 日期只在这些项当天都满足时才成立，任一为 `NOT_MET` 即不回写并列入 `blockedBy`（例如 186 TRT 的 482 在那一天之前到期，`AU-186-TRT-time-current` 当天不满足）。现有引擎给出的日期本来就按当天仍持签推算，这一条是保护性核对。
- 阻断项用 `projectAustraliaPathway(request, id, date)` 按那一天核对（单条路径，评估日改为该日，回答日期仍为原评估日，与引擎的满期日复核同一做法）：例如入籍的严重刑期释放后两年禁期在评估日未过、到居住满足日已过时，不阻断那一天；189/190 仍在等邀请时，在锁定期满日前满 45 岁即按那一天阻断。

### 9.6 本地存取

`encodeStoredDraft` 给出 `{ country: 'au', draft }`。`decodeStoredDraft`：

- `intact`：逐项合乎题目，且按当前版本严格读取（有范围时按范围校验）通过；保留 `scope`。
- `migrated`：旧版无版本号的单页表单，与网页同一方法无损转换。
- `partial`：丢弃的答案以题目为单位列在 `dropped`（类型不对、选项不存在、日期无效、列表某行不是记录、财年某行不是整数等；评估日期读不出时用 `today` 并列 `au-simulationDate`；有范围的草稿带 `pathway` 时去掉并列 `au-pathway`）。列表、财年列表或组的内容全部被丢弃时回到未答；空的提名清单仍是"确认没有"。已完成的草稿过不了现在的校验时改回未完成。
- `unreadable`：不是澳大利亚草稿、版本不认识、范围无效（空、有重复或不认识的路径），没有恢复任何内容。
