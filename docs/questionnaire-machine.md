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

- 加拿大状态机的值导入只到达加拿大的引擎、参数、词典（`i18n/countries/canada*.ts`、`i18n/machine.ts`）与几个共享纯模块（`lib/dates.ts`、`lib/source-link.ts`、`lib/sources.ts`、`lib/source-pages.ts`、`lib/machine.ts`），不经 `lib/questionnaire.ts`、`i18n/index.ts`、what-if 或 React。`apps/web/test/canada-machine.test.ts` 第一项测试沿值导入核对这张清单；新增依赖要在测试里显式列出。
- 不用 `URL`、`URLSearchParams`、`structuredClone`、`window`（JavaScriptCore 没有）；测试在去掉这四个全局对象时跑一遍各函数。
- 引擎与政策参数包没有声明 `"sideEffects": false`（会改变网页的构建产物，见任务报告），改为提供按国家的子路径。加拿大引擎从子路径取参数，以 `@uk-immigration/engine/canada` 为入口单独打包时只含加拿大引擎、加拿大参数和 `dates`、`pilot`、`rule` 三个共享模块；`packages/engine/test/index.test.ts` 核对这一范围。
- `today` 一律由调用方传入（`YYYY-MM-DD`，设备本地日期）。加拿大用它做新草稿的评估日期和读不出的评估日期的回退值，其余函数不读当前时间。用到文案的函数另收 `locale`（`'zh-CN' | 'en'`）。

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
| `boolean` | `'yes'`、`'no'`，或 `options` 里的其他值（如加拿大的 `'not-required'`，表示该条件不适用） | `options`；`blankLabel?`：未答时显示的文字（爱尔兰） | `set` 选项值，`null` 清空 |
| `choice` | 选项值 | `options`；`blankLabel?` | 同上 |
| `multiChoice` | 选项值数组 | `options`（可带 `group` 分组标题）；`canConfirmNone?`：可确认"没有"（爱尔兰） | `set` 整个数组，`null` 清空；含未知选项时不改；可确认没有的题 `set` 空数组回到未答，`confirmNone` 记为"没有" |
| `date` | `YYYY-MM-DD` | `max`（`9999-12-31`）；`canConfirmNone?`：可确认没有这一日期（爱尔兰依亲居住） | `set` 字符串，前后空格去掉，空串、纯空白或 `null` 清空；可确认没有的题另有 `confirmNone` |
| `datetime` | `YYYY-MM-DDTHH:MMZ`（UTC，到分钟） | `max`（`9999-12-31T23:59Z`） | 同 `date` |
| `text` | 字符串 | | `set` 字符串，前后空格去掉，只剩空白即清空 |
| `number` | 数字 | `integer`、`min`、`max?` | `set` 数字或数字字符串，空串或 `null` 清空；非有限数不接受 |
| `group` | 可不适用的组为 `'yes'`/`'no'` | `children`；可不适用的组另有 `options`；`requiredHint?`：与组自己的 `hint` 分开的必填说明（爱尔兰） | `switchGroup` |
| `set` | — | `children`：一组同类答案（逐年报税、成绩、每周各天工时） | 对子项 `set` |
| `list` | — | `rows`：每行是 `group`（一条记录）、`date` 或 `number`（爱尔兰）；`canConfirmNone` | `addRow`、`removeRow`、`confirmNone` |

所有题目共有：`id`、`label`、`hint?`、`required`、`state`、`error?`。

- `state`：`unanswered`（未答）、`answered`（已答）、`none`（确认没有：列表确认没有记录，可不适用的组选了"不适用"，或可确认没有的多选题、日期题选了"没有"）。布尔题答"否"是 `answered`，值为 `'no'`。组、数值组、逐年报税和列表的行，按它显示出来的子题判断：有子题已答才算已答，隐藏的旧答案不算；可不适用的组选了"适用"本身就是已答。
- `required` 的题目，网页在标签后加 ` *`。组里有必填项时，组的 `hint` 说明"填了这一组的任一项时，标 * 的项目必填"。
- `error` 是该步当前的校验结果。App 可以只在用户尝试前进后显示。

### 题目 ID

与网页表单元素 ID 相同，也是校验错误的键：`ca-` 加答案路径，以 `-` 连接。

- 分段：`ca`（根）、`ca-residence`、`ca-federal`、`ca-federal-principal`、`ca-pnp`、`ca-pnp-ontario`、`ca-express`、`ca-quebec`、`ca-atlantic`、`ca-family`。
- 字段：`<分段>-<字段>`，组内 `<组>-<字段>`，列表行 `<列表>-<序号>`，行内 `<列表>-<序号>-<字段>`；成绩等数值组 `<字段>-<序号>`；逐年报税 `<字段>-<年份>`；"延至某日"的日期 `<字段>-until`；按路径重复的题 `<字段>-<路径 ID>`，例如 `ca-federal-applications-CA-PNP-signed`。

ID 由状态机给出，App 不要自己拼，也不要反解析（路径 ID 本身带 `-`）。

### 编辑动作

```ts
type EditAction =
  | { type: 'set'; id: string; value: string | number | string[] | null }
  | { type: 'addRow'; id: string }                    // 列表 ID
  | { type: 'removeRow'; id: string }                 // 行 ID
  | { type: 'confirmNone'; id: string; none: boolean } // 列表没有行时，或带 canConfirmNone 的题：确认没有 / 改回未答
  | { type: 'switchGroup'; id: string; option: string | null };
```

- 未知或当前不显示的题目（包括草稿不显示的步骤上的题目）、题目不接受的值：返回原草稿，不报错。
- 清空最后一个答案时，空的记录和上层对象一并去掉，引擎读为未答。
- 删掉列表的最后一行，列表回到未答，不是"确认没有"。
- 可不适用的组再次选"适用"不会清掉已填的详情；组标为适用后清空全部详情仍算适用（空对象）。
- 数值组全部清空即为未答。

## 5. 校验

`validateStep` 与 `advance` 的错误都是 `{ [questionId]: message }`。规则：必填、日期有效（四位年份）、非负数、整数、上限、结束日不早于开始日（`from`/`to`、`from`/`until`、`departed`/`returned`、`issued`/`expires` 等），只查可见的题。必填的数值组全空时报在组上，部分填写时报在第一个空项上。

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

## 8. 迁入其他国家时

- 新建 `<国家>-machine.ts` 满足 `QuestionnaireMachine`，网页问卷页改为按 `getQuestions` 渲染；组件里的显示条件、联动、作废与写回都移入状态机。
- 字段类型不够用时在 `machine.ts` 扩展，不要在国家模块里自定义渲染约定。
- 规则集元数据拆到 `<国家>-rule-sets.ts`；给引擎与参数补 `/<国家>` 子路径，单独打包时只含该国与共享模块。
- 结果里的日期逐个给出类型和回写判断，阻断项按国家显式列出。

## 爱尔兰（任务 212）

爱尔兰沿用上面的契约，下面只写它自己的部分。代码：`apps/web/lib/ireland-machine.ts`（`irelandMachine`），草稿与校验在 `ireland-draft.ts`，字段表在 `ireland-fields.ts`。

### 模块与导入

| 用途 | 模块 |
|---|---|
| 爱尔兰状态机 | `apps/web/lib/ireland-machine.ts` 导出的 `irelandMachine`；网页另用 `irelandResult`、`presentIrelandResult`（城镇游戏经 `ireland-module.ts` 转导出）与 `irelandSectionFieldIds`（问卷页判断分段是否因错误展开） |
| 爱尔兰引擎（按国家） | `@uk-immigration/engine/ireland`（`packages/engine/src/ireland-full/index.ts`），另转导出 `IE_PERMISSION_KINDS`、LTR 证据 helper、家庭首次登记的判定 `isFirstFamilyRegistration` 与 `IePermission`、`IeTrip` 等类型 |
| 爱尔兰参数（按国家） | `@uk-immigration/policy-data/ireland`（`packages/policy-data/src/parameters/ireland.ts`，只转导出现行法 `ireland-2026-11.ts` 与修法草案 `ireland-general-scheme-2026.ts`） |
| 规则集元数据 | `apps/web/lib/ireland-rule-sets.ts`（两栏的规则集与时间检查项的短标题） |

- 值导入只到达爱尔兰引擎与参数子路径、`i18n/countries/ireland*.ts`、`i18n/machine.ts`、`lib/ireland-{draft,fields,rule-sets}.ts` 与加拿大同样的共享纯模块；`apps/web/test/ireland-machine.test.ts` 第一项测试核对。以爱尔兰引擎为入口单独打包时只含 8 个 `ireland-full` 模块、`ireland.ts`、`dates`、`pilot`、`rule` 与爱尔兰参数，`packages/engine/test/index.test.ts` 核对。
- `today` 只用作新草稿的评估日期与读不出的评估日期的回退值。

### 草稿与范围

草稿就是网页的 `IrelandDraft`（第 1 版）：答案平铺在草稿顶层（`dateOfBirth`、`permissions`、`citizenship`、`ltr`……），`pathways` 即目标，`draftSelfSufficiencyDate` 记下草案福利、债务两题是按哪个递交日回答的。只新增可选 `scope`：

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
| 一般入籍 | `['IE-NATURALISATION']` | 0、1、2 | 结果另有修法草案栏（见下） |

### 步骤、分段与题目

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
- 改评估日期时清掉草案福利、债务两题的答案（SRC-098 Head 5 subhead 3，p8）；答这两题时 `draftSelfSufficiencyDate` 记为当时的评估日期。
- 爱尔兰没有可不适用的组，`switchGroup` 一律不改草稿。
- 规范化答案不含 `draftSelfSufficiencyDate`：只要显示这两题，它就等于评估日期。

### 结果

- 两栏都总有：现行法（`ie.current-law-2026-11`，`LAW`／`CURRENT_LAW`）与修法草案（`ie.general-scheme-2026-09`，`ANNOUNCED`／`ANNOUNCED_NOT_IN_FORCE`，没有生效日）。草案栏只评估一般入籍与配偶入籍，其他所选路径合成"本栏未评估的入籍路径"（`IE-DRAFT-OTHER-CITIZENSHIP`）或"草案未涉及的路径"（`IE-DRAFT-NOT-COVERED`）两行。
- `policyAsOf` 取两份参数较晚的核对日期；`resultNotes` 是草案栏说明（不是现行法律、新增标准尚未规定）；没有短路与 `advice`。
- 来源：爱尔兰用到的 40 个来源都是政府发布（法律、ISD、DETE、gov.ie、议会），逐条核对后没有登记为 `secondary`。
- 现行法栏的 `timeStatus` 与加拿大相同：路径未定局、只按时间条件的状态不是待确认，且状态或日期与路径不同时才给，日期只在时间条件尚未满足时给。草案栏总是给出（新增条件无法满足，时间单独显示）。不适用（`NOT_APPLICABLE`）的路径两栏都没有 `timeStatus`（网页草案栏仍按引擎原样显示）。
- 有时间条件的是一般入籍、配偶入籍（居住年限）、就业 Stamp 4 升级（受雇月数）、Stamp 5 首次申请（合格许可月数）与 LTR 主申请首次申请（C01，60 个月合格登记，`kind: 'time'`；推算时说明里写出日期）。

### 日期类型与回写

日期类型按路径自己那一步的"本次评估的是"（阶段答案）判断：首次登记在获批之后，续期按 IRP 线上续期开放日（`IRP-RENEWAL-WINDOW`），两者都不是申请日。两条家庭路径的首次登记取引擎的判定（`isFirstFamilyRegistration`，按传给引擎的请求）：直接以爱尔兰公民配偶身份登记（`spouse-registration`）只要不是续期，阶段答案为空或"申请"时也按首次登记评估；阶段选首次登记、但渠道没有首次登记的，按申请评估。问卷页的校验拦下这两种组合（`ie.error.familySpouseRegistration`、`ie.error.familyFirstChannel`），不经校验直接 `run` 时日期类型仍与引擎一致。

| 路径 | 日期 | 类型 | 回写 |
|---|---|---|---|
| 申请类（入籍各路径；就业 Stamp 4 升级；家庭转独立 Stamp 4、爱尔兰公民伴侣申请；Stamp 5、LTR 首次申请；EU／WA 永久居留证明） | 路径 `MET`（评估日）或 `FUTURE` 的最早日期：所有已评估条件在那天满足，含 IRP 续期开放日、下次续期、返爱日 | `filing` | 是 |
| `IE-NATURALISATION`、`IE-SPOUSE`、`IE-STAMP4-21`、`IE-STAMP4-57`（升级）、`IE-STAMP5`、`IE-LTR-PRINCIPAL`（首次申请） | 只按居住、受雇、合格许可或登记时间推算的日期（`timeEarliestDate`，尚未到的日子） | `timeOnly` | 是，除非被下表阻断 |
| `IE-STAMP4-21`、`IE-STAMP4-57`、两条家庭路径的首次登记 | 首次登记可办理的日期 | `approval` | 否 |
| 各路径的续期阶段 | 续期开放日或评估日 | `renewalWindow` | 否 |
| 其余入籍路径、LTR 家属、家庭、EU／WA | 不推算未来的时间条件，只有上面的 `filing`（多为评估日） | — | — |
| 不适用（`NOT_APPLICABLE`）的路径，草案栏"本栏未评估""草案未涉及"两行 | 不给日期 | — | — |

- 时间条件在评估日已满足时，不另给 `timeOnly`（同加拿大）。
- 修法草案栏同样归类（实际只会有 `timeOnly`，因为草案的最低收入、语言与公民知识标准尚未规定，路径最多是待确认）。它的 `ruleSet.status` 是 `ANNOUNCED_NOT_IN_FORCE`：App 只对现行法栏（`CURRENT_LAW`）的日期开提醒，草案栏的日期只显示，不提醒。

阻断项（`blockedBy`，只阻断 `timeOnly`；`filing` 那天全部已评估条件都满足）：

| 路径 | 阻断项 | 依据 |
|---|---|---|
| `IE-NATURALISATION`、`IE-SPOUSE` | `IE-A01`（成年且不是已有国籍或可循出生、血统、FBR 取得），`IE-A02`（品格与如实披露），`IE-A04`（递交时居住与合法身份） | SRC-091 ss14、15(1)(a)–(c)、15A(1)(a)–(b)、(e)–(f) |
| 草案栏的上述两条 | 另加 `IE-DRAFT-OFFENCES`（附表 1 罪行） | SRC-098 Head 5 subhead 1(c)、Head 6 subhead 5、Schedule 1 |
| `IE-STAMP4-21`、`IE-STAMP4-57` | `IE-B03`（在境内受雇并持对应的有效许可），`IE-B05`（遵守许可条件、未被撤销、品格） | SRC-096 Stamp 4 upgrades: Eligibility criteria；SRC-383 s4(6)；SRC-394 |
| `IE-STAMP5` | `IE-B24`（非 EEA、在境内合法递交并在办理期间维持许可），`IE-B25`（合规与品格） | SRC-097 Eligibility；SRC-383 s5 |
| `IE-LTR-PRINCIPAL` | `IE-C03`（在境内受雇、持有效许可并能持续受雇），`IE-C06`（品格、案情与披露） | SRC-398 Eligibility 与申请表 p1；SRC-398 定罪与待审 FAQ |

- 其余检查项不阻断：材料、费用、声明、e-vetting、证据等准备事项（如 A03、A06–A12、B04、B06、B27、LTR 的 C04），以及居住意愿（A05）、公帑负担（B26、LTR 的 C05）这类到递交时再核对的条件。配偶入籍的 `IE-A13` 同时核对关系与配偶法定声明、共同住址证明，后两者是准备事项，所以不列入；关系本身不合格（事实伴侣、已结束、对方不是爱尔兰公民、不获承认、不同住）因此不阻断 `timeOnly`，路径状态仍是 `NOT_MET`。就业 Stamp 4 的 `IE-B09` 同样不列入：它把研究员的 Hosting Agreement、多地点医师的许可与执业资格，和可选的 ICT 基础许可核对（职业、雇主、工资，与 B07、B08 同类）放在一项；研究员或医师资格本身不合格因此也不阻断 `timeOnly`，路径状态仍是 `NOT_MET`。
- LTR 主申请的推算（C01，SRC-398 Conditions、Eligibility，月数取 `ltr.months`）：评估日不满 60 个月、又没有待确认的续期空档时，按所填登记照常延续计算，没填结束日的视为继续，填了结束日的到那天为止，评估日当天或以后才开始的登记从起始日算起；推算到评估日后 10 年为止（`HORIZON_YEARS`，与其他爱尔兰计时相同），取第一个确定满足的日子（拆分时段的零头天数只是"可能凑满"时不算）。评估日当天的月数只算到前一日，C02 也只看已开始的登记。只靠未确认的登记、延期或空档才够的，待确认、不给日期；已确认的登记日后只差拆分时段的零头天数能否折成整月的，同样待确认，说明写明是零头折算未定（PD-335）。推算出日期、算上未确认时段会更早时，C01 说明另写较早日期；较早日期靠最后一次自动延期后的续期空档时，C01 与路径的 `pendingDetails` 列出 PD-555（C01 仍是 `NOT_MET`，日期不变）。其他条件都满足时路径为 `FUTURE`，日期是 `filing`；否则是 `timeOnly`。
- 不推算的（已知限制）：LTR 家属的 `C07` 把家属身份、主申请人已持 LTR、在境内与许可这些结构条件和同期居住月数合在一项，推算后它在评估日仍是 `NOT_MET`，分不出是月数未满还是身份不合格，所以家属只有评估日已满足时的 `filing`；EU／WA 永久居留的连续居住（D03、E02）也按评估日核对、不推算。
- 按日期当天核对：引擎按评估日判断，把评估日挪到那一天会让 IRP、许可记录过期而误判，所以只有年龄随日期重算：`IE-A01` 在评估日不满足时，按那一天再评估一次（未成年人到那天已成年就不阻断）；身份与禁令按现有答案判断。

### 本地存取

- `encodeStoredDraft` → `{ country: 'ie', draft }`。
- `decodeStoredDraft` 与网页的严格读取用同一套类型检查：严格读取有一处不合即整份不读；宽松恢复逐题丢弃并按问卷顺序列出 ID（值的类型不对、选项不存在、日期顺序颠倒、列表或日期列表的某一行读不了），整段被丢空的列表、日期列表与组回到未答。评估日期读不出时用 `today`；不是本递交日回答的草案福利、债务答案丢弃并列出；`scope` 与 `pathways` 不一致时改为范围并列出 `ie-pathways`；已完成但过不了现在校验的草稿改回未完成。不是爱尔兰草稿、版本不是 1 或范围无效时为 `unreadable`。
