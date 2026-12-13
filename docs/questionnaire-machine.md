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
| 居住期 helper | 引擎包入口导出的 `continuousRun`、`countedGracePeriod`、`replaceSuperseded`、`countsForSkilledWorker` |
| 新西兰状态机 | `apps/web/lib/new-zealand-machine.ts` 导出的 `newZealandMachine` |
| 新西兰引擎（按国家） | `@uk-immigration/engine/new-zealand`（`packages/engine/src/new-zealand-entry.ts`，另导出网页草稿与字段用到的新西兰 helper） |
| 新西兰参数（按国家） | `@uk-immigration/policy-data/new-zealand`（`packages/policy-data/src/parameters/new-zealand-2026-11.ts`） |

- 加拿大状态机的值导入只到达加拿大的引擎、参数、词典（`i18n/countries/canada*.ts`、`i18n/machine.ts`）与几个共享纯模块（`lib/dates.ts`、`lib/source-link.ts`、`lib/sources.ts`、`lib/source-pages.ts`、`lib/machine.ts`），不经 `lib/questionnaire.ts`、`i18n/index.ts`、what-if 或 React。`apps/web/test/canada-machine.test.ts` 第一项测试沿值导入核对这张清单；新增依赖要在测试里显式列出。
- 不用 `URL`、`URLSearchParams`、`structuredClone`、`window`（JavaScriptCore 没有）；测试在去掉这四个全局对象时跑一遍各函数。
- 引擎与政策参数包没有声明 `"sideEffects": false`（会改变网页的构建产物，见任务报告），改为提供按国家的子路径。加拿大引擎从子路径取参数，以 `@uk-immigration/engine/canada` 为入口单独打包时只含加拿大引擎、加拿大参数和 `dates`、`pilot`、`rule` 三个共享模块；`packages/engine/test/index.test.ts` 核对这一范围。
- `today` 一律由调用方传入（`YYYY-MM-DD`，设备本地日期）。加拿大用它做新草稿的评估日期和读不出的评估日期的回退值，其余函数不读当前时间。用到文案的函数另收 `locale`（`'zh-CN' | 'en'`）。
- 新西兰同样：状态机的值导入只到达新西兰的引擎、参数、词典（`i18n/countries/new-zealand*.ts`、`i18n/machine.ts`）与上面几个共享纯模块，`apps/web/test/new-zealand-machine.test.ts` 第一项测试核对；新西兰引擎各模块从参数子路径取参数，以 `@uk-immigration/engine/new-zealand` 为入口单独打包时只含新西兰入口与六个引擎模块、新西兰参数和 `dates`、`pilot`、`rule`，`packages/engine/test/index.test.ts` 核对。`today` 的用法与加拿大相同。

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

## 4. 步骤、分段与题目

```ts
interface StepView { step: number; title: string; hint?: string; sections: SectionView[] }
interface SectionView { id: string; title?: string; hint?: string; collapsible: boolean }
interface QuestionSection extends SectionView { questions: Question[] }
```

- 第 0 步的第一个分段 `id: 'scenario'` 没有标题，放评估日期 `ca-simulationDate` 和（未锁定范围时）选目标的 `ca-goals`。
- `collapsible`：网页在第 0 步以外、分段多于一个时把分段折起，有错误时展开。App 可以不理会。
- 新西兰：第 0 步的 `hint` 是问卷说明，第一个分段 `scenario` 放 `nz-simulationDate` 和（未锁定范围时）`nz-goals`。分段都没有标题、不折叠，ID 为 `<步骤键>-<序号>`（如 `prv-1`）；整组可留空的分段（英语）有 `hint`。`QuestionSection` 可带 `notice`：所答的所在地与出入境记录对不上时，"居民签证与出入境"步骤放在 `resident.travel` 分段末尾，"递交"步骤放在 `common.residenceFiling` 分段末尾（网页为 `role="status"`）。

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

所有题目共有：`id`、`label`、`hint?`、`required`、`state`、`error?`，新西兰另有 `windowNotice?`（见下）。

新西兰在上表之外追加的字段形态（类型定义只追加可选属性和编辑动作，加拿大的 JSON 不变）：

| 形态 | 题目 | 编辑 |
|---|---|---|
| 值列表 | `list` 带 `rowType: 'number'`，行是 `number` 题（`<列表>-<序号>`）；`canConfirmNone` 只在可以确认没有的列表为真（如安家承诺的随行家属在境天数），逐年天数不能确认为空 | `addRow` 加一个空值；`set` 行（空串或 `null` 留空这一项）；`removeRow`，删掉最后一个值回到未答；`confirmNone` |
| 日期或固定选项、数字或固定选项 | `date` 或 `number` 带 `alternative: { value, label, chosen }`，如尚未以居民身份入境（`not-yet`，存为 `null`）、父母已完成首次入境（`completed`）、无固定期限（`indefinite`）；选了固定选项时没有 `value`、`state` 为 `answered` | `set` 选项值即选它；`set` 日期或数字改回填写；`null` 清空 |
| 多选的"以上都没有" | `multiChoice` 带 `canConfirmNone: true`；确认没有时值为空数组、`state: 'none'` | `confirmNone` 为真时取代已选项，为假时改回未答；`set` 空数组即清空 |
| 按区间作答的题 | 任何题可带 `windowNotice`：答案按另一个区间（原评估日或记录的事件日）作答，提示原区间的截止日 | `confirmWindow`：确认仍按当前区间作答，重新标注区间；改答案也按当前区间，但改值列表或记录列表的其中一项时保留原区间，确认后才换。两项税务答案按区间各留一份，改评估日时换回该区间的答案 |
| 四项一组 | 现有 `set`：成绩的子题为 `number`，OET 等级的子题为 `choice`（A、B、C+、C、D、E），子题 ID `<字段>-0`…`-3` | 对子项 `set`；四项全空即未答 |

- `state`：`unanswered`（未答）、`answered`（已答）、`none`（确认没有：列表确认没有记录，或可不适用的组选了"不适用"）。布尔题答"否"是 `answered`，值为 `'no'`。组、数值组、逐年报税和列表的行，按它显示出来的子题判断：有子题已答才算已答，隐藏的旧答案不算；可不适用的组选了"适用"本身就是已答。
- `required` 的题目，网页在标签后加 ` *`。组里有必填项时，组的 `hint` 说明"填了这一组的任一项时，标 * 的项目必填"。
- `error` 是该步当前的校验结果。App 可以只在用户尝试前进后显示。

### 题目 ID

与网页表单元素 ID 相同，也是校验错误的键：`ca-` 加答案路径，以 `-` 连接。

- 分段：`ca`（根）、`ca-residence`、`ca-federal`、`ca-federal-principal`、`ca-pnp`、`ca-pnp-ontario`、`ca-express`、`ca-quebec`、`ca-atlantic`、`ca-family`。
- 字段：`<分段>-<字段>`，组内 `<组>-<字段>`，列表行 `<列表>-<序号>`，行内 `<列表>-<序号>-<字段>`；成绩等数值组 `<字段>-<序号>`；逐年报税 `<字段>-<年份>`；"延至某日"的日期 `<字段>-until`；按路径重复的题 `<字段>-<路径 ID>`，例如 `ca-federal-applications-CA-PNP-signed`。

ID 由状态机给出，App 不要自己拼，也不要反解析（路径 ID 本身带 `-`）。

新西兰的题目 ID 同样是网页元素 ID：`nz-` 加答案路径，如 `nz-resident-travel-currentlyInNz`、`nz-trips-0-departed`、`nz-common-dependants-0-prvApplication-trips-1-laterSameDayDeparture`；选目标为 `nz-goals`（网页的勾选框为 `nz-goal-<目标>`）。

### 编辑动作

```ts
type EditAction =
  | { type: 'set'; id: string; value: string | number | string[] | null }
  | { type: 'addRow'; id: string }                    // 列表 ID
  | { type: 'removeRow'; id: string }                 // 行 ID
  | { type: 'confirmNone'; id: string; none: boolean } // 列表没有行时：确认没有 / 改回未答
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

新西兰另查：填了一组里的任一项时组内必填项、四项一组须填齐或全空、未返境的行程之后不能有更晚的出境、同一离境日同时有返境与未返境的记录（可答"同日再次出境"）、首次入境早于出生日期、永久居民签证早于居民签证，以及前后步骤互相矛盾的答案（所在地、递交时的签证、驱逐责任），报在后一步的题目上。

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

### 新西兰

一栏 `nz.current-law`（`CURRENT_LAW`），规则集元数据来自 `lib/new-zealand-rule-sets.ts`；没有短路；引擎引用的来源都是政府来源。检查项的 `kind` 与网页结果相同：费用与征费为 `budget`，不决定结论的宣誓与投资者获批后的条件为 `afterApproval`，较长旅行条件的依据为 `alternative`，其他不决定结论的条件为 `information`，其余为 `requirement` 或 `time`（只有这两类是缺口）；路径不另给 `decidedBy`。

| 路径 | 日期 | 类型 | 回写 |
|---|---|---|---|
| `NZ-PRV`、`NZ-CITIZENSHIP` | 全部条件满足（`MET` 当天或 `FUTURE` 推算日） | `filing` | 是 |
| `NZ-PRV`、`NZ-CITIZENSHIP` | 年限满期日（`timeStatus: 'FUTURE'`，其他条件未满足或待确认） | `timeOnly` | 按那一天核对下列结构性障碍，有 `NOT_MET` 即阻断 |
| `NZ-SMC`、`NZ-GREEN-LIST`、`NZ-SECTOR`、`NZ-P7`、`NZ-P8`、`NZ-P10`，以及申请居民签证或 Business Investor 工签的 `NZ-P9` | `MET` 当天 | `filing` | 是 |
| `NZ-P9`：Active Investor Plus 的投资条件目标 | `MET` 当天（获签后的投资条件已满足） | `obligationMet` | 否 |
| `NZ-TRAVEL` | 计划首次居民入境日（`FUTURE`）与 `MET` 当天 | `travel` | 否 |

年限满期日只按时间条件推算，日期取引擎已有的推算：永久居民签证为标准在境推算（持签与首次居民入境满 730 天、两个区间各 184 天，SRC-072 RV2.5、RV2.5.1），入籍为在境达标日（SRC-070 s8(2)(b)），澳大利亚依据从首次到埠获发居民签证之日起算。五种承诺证明（`NZ-P2-2`）在评估日已满足、持签或首日（`NZ-P2-1`）未满足（或宗教工作者首次居民入境后 5 年未满，SRC-073）时，按满足的方式取日期：只有投资、经营或旧投资者方式与区间天数无关，日期只按持签与首次居民入境各满 730 天（SRC-072 RV2.5(a)(i)、(b)，宗教工作者另须满首次居民入境后 5 年，SRC-073），且这一天须早于投资与经营的暂停日（RV2.5 Note，SRC-071 s72(1)，参数 `commitmentSuspendedFrom`），否则按下面的税务或标准推算；主张税务居民且 IRD 证明已满足时，按两个区间各 41 天推算（RV2.5.5）；靠普通天数或安家方式满足时用标准推算——区间按申请日往前数，日期后移区间也随之改变。几种方式都满足时取能确定的最早一天。单人按推算日给时，假定按区间作答的承诺证据在那一天仍成立：税务方式的 IRD 证明与协定居民答案，经营方式（RV2.5.15）连续成功经营的月数与认证账目。时间已满足（`NZ-P2-1`、`NZ-P2-2` 都满足，宗教工作者另须已满 5 年）、或路径已是 `MET`/`FUTURE` 时不给；投资类、随同者、澳大利亚到埠居民签、已失效的签证和失效之后（PD-088）没有这项推算。同表永久居民签证的日期取主申请人与每位按自己记录评估的随行家属（独立获签者）中最晚的一天：主申请人或家属今天已可递交（路径为 `MET`，不论路线，含投资类与澳大利亚依据）时按评估日，家属为 `FUTURE` 时按其推算日，否则按与主申请人相同的规则推算的年限满期日（家属不看澳大利亚依据：问卷只问主申请人这一项，家属的单独评估也按标准路线）；有一位家属这几种都没有时，同表路径不给。有单独评估的家属时，取出最晚的一天后再以那一天为评估日复核一次：主申请人与每位单独评估的家属的 `NZ-P2-1`、`NZ-P2-2`（投资类为 `NZ-P2-3`）都为 `MET` 才给，否则同表路径不给，也不往后另找日期——各人自己的日期可能靠投资、经营或旧投资者方式（只看持签，且早于暂停日），或按区间往前数天，到更晚的那一天未必仍满足。复核时所在地按下文"按那一天核对"的规则换成那一天的，其余答案按原样读，按区间作答的证据（如 IRD 税务居民证明、经营账目）在那一天读作未答，所以参与复核的人在那一天只能靠这类证据表明承诺时，同表路径也不给；没有单独评估的家属时只有主申请人自己的日期，不复核，仍假定这类证据在推算日成立。PRV 角色为随同者的家属（跟随同表主申请人或原主申请人，RV1.20）、没有自己的永居记录或须个案复核的家属不影响日期，其检查项待确认时同表路径本身仍是 `UNKNOWN`。`NZ-C2`、`NZ-RESIDENCE-FILING` 按全家判断，所以随行家属的品格禁令或递交资格也会阻断那一天的回写。

结构性障碍（只有这些阻断回写）：

- `NZ-PRV`：`NZ-P2-6` 原申请身份与首次居民入境（SRC-072 RV1.5(d)、RV1.20）、`NZ-P2-5` 驱逐责任与入境禁令（SRC-230 RV2.1(b)–(d)）、`NZ-RESIDENCE-FILING` 递交资格（SRC-071 s71、s150、s75A）、`NZ-C2` 未获特别指令的法定品格禁令或被拒的品格豁免（SRC-240 A5.5–A5.20）、`NZ-RV-FORMER` 前居民的不利记录（签证已失效时才有，SRC-230 RV1.25）。
- `NZ-CITIZENSHIP`：`NZ-P3-1-STATUS` 无限期居留权与签证条件已满足或取消（SRC-070 s8(2)(a)、s8(3)）、`NZ-P3-3` s9A 定罪禁止期与针对申请人本人仍有效的保护令（SRC-231 pp12–17）。

身份文件、费用、体检与警方证明、英语、居住意图、公民考试、承诺证据与永久居民签证的附加条件（`NZ-P2-4`）是准备事项，不阻断。按那一天核对：以年限满期日为评估日重算一次，只读该路径的阻断项；例如 s9A 非监禁定罪禁止期为 3 年，评估日在禁期内、到年限满期日已过禁期时，不阻断那一天。所在地的答案（"现在是否在新西兰"、递交地、宗教工作者的在境答案，随行家属的递交地与"现在是否在新西兰"）只说明评估日那天：重算时换成各人已录入行程推出的那一天所在地——行程之外与出入境当天按在新西兰（与推算的假定相同），行程中按在境外；推不出时（评估日答在境外或未答而没有已录入的行程覆盖评估日、那一天在未填返境日的出境中，或出入境记录冲突）去掉这些答案（引擎 `nzRequestOn`，读法同 `nzLocationOn`）。所以评估日正在已录入的短期出境中，不会被当作旅行条件到期时仍在境外而判签证失效。

入籍的附加条件阻断、永久居民签证的不阻断，口径不同的理由：入籍的 s8(2)(a) 要求有权无限期留在新西兰，s8(3) 规定附加条件既未完全满足也未取消时不视为有此权利（SRC-070 p12–13），附加条件是法定前置身份的一部分，未满足即尚无前置身份，与加拿大 `CA-R07` 同口径，所以随 `NZ-P3-1-STATUS` 阻断；永久居民签证的 `NZ-P2-4` 是 INZ 指引 RV2.5(d) 的申请条件（SRC-072），属于可以补足的准备事项。`NZ-P3-3` 合并了 s9A 的法定定罪禁止期（SRC-070 p16；SRC-231 p12）与 DIA 对良好品格（s8(2)(c)，SRC-231 pp12–13）的判断，针对申请人本人仍有效的保护令属于后者（SRC-231 p15），引擎把两者报在同一检查项里。重算那一天时，除所在地外答案按原样读：例如评估日仍在生效的保护令视为那天仍在生效，评估日未满足的附加条件视为那天仍未满足。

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

## 8. 迁入其他国家时

- 新建 `<国家>-machine.ts` 满足 `QuestionnaireMachine`，网页问卷页改为按 `getQuestions` 渲染；组件里的显示条件、联动、作废与写回都移入状态机。
- 字段类型不够用时在 `machine.ts` 扩展，不要在国家模块里自定义渲染约定。
- 规则集元数据拆到 `<国家>-rule-sets.ts`；给引擎与参数补 `/<国家>` 子路径，单独打包时只含该国与共享模块。
- 结果里的日期逐个给出类型和回写判断，阻断项按国家显式列出。
