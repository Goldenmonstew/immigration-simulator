# 任务 212 报告：爱尔兰问卷迁入无头问卷状态机

分支 `claude/212-state-machine-ie-04e250`（从 main `b1b63622` 建）。把爱尔兰整份问卷（16 条路径、7 步）迁入无头问卷状态机，网页问卷页改为按状态机渲染，外观与行为不变；照任务 206（加拿大）的契约与做法。没有新增政策数字、SRC 或 PD 编号。引擎改了两处：现行法栏给出时间字段（统筹决定，第 `bf543966` 条）；统筹验收第 1 轮要求 LTR 主申请人推算 60 个月合格登记的满期日（规则语义改动，第 `1e21d649` 条）。契约见 [docs/questionnaire-machine.md](../../questionnaire-machine.md) 的"爱尔兰（任务 212）"一节。

合入 main 的提交号：（待统筹补）

## 1. 做了什么（按提交列）

### `2b5df1a9` `Feat: 引擎与政策参数提供爱尔兰子路径导出`

- 新增 `@uk-immigration/engine/ireland`（`src/ireland-full/index.ts`，另转导出 `IE_PERMISSION_KINDS`、`LTR_RENEWAL_GAP_ANSWERS`、`ltrCovidCoverage`、`ltrDependentResidenceStart`、`ltrEvidenceScopes`、`ltrRenewalGapEvidence` 与 `IePermission`、`IePermissionKind`、`IeTrip` 类型）与 `@uk-immigration/policy-data/ireland`（新入口 `src/parameters/ireland.ts`，只转导出 `ireland-2026-11.ts` 与 `ireland-general-scheme-2026.ts`）。爱尔兰引擎（`ireland.ts`、`ireland-full/*`）的参数改从子路径取；包入口 `src/index.ts` 的导出不变。两个 `package.json` 的 `exports` 各只加 `./ireland` 一行；没有加 `"sideEffects": false`（理由同任务 206）。
- 单国打包（bun，与 App 构建脚本相同的软链方式）：以爱尔兰引擎为入口，改动前经包入口带上 157 个包内模块、1.14 MB；改动后 15 个（8 个 `ireland-full` 模块、`ireland.ts`、`dates`、`pilot`、`rule`、参数入口与两个参数文件）、265 KB。4 份请求（全部路径的一般入籍、就业升级、LTR 与 Stamp 5、EU／WA）在两种语言、两栏下的 16 个结果，改动前后逐字节相同。
- 守护测试 `packages/engine/test/index.test.ts`：沿值导入核对爱尔兰入口只到达上述模块。

### `bf543966` `Feat: 爱尔兰现行法栏给出只按时间条件的状态与日期`

- `evaluateIrelandFull` 在现行法栏也给出 `timeStatus`／`timeEarliestDate`，条件与加拿大 `presentCanadaResult` 一致：路径不是 `MET`／`NOT_APPLICABLE`、时间条件不是 `UNKNOWN`，且状态或日期与路径不同时才给；日期只在时间条件尚未满足（`FUTURE`）时给，已满足时只给状态。修法草案栏照旧总是给出。只有调用 `a.time()` 的路径有时间条件：一般入籍、配偶入籍、就业 Stamp 4 升级、Stamp 5 首次申请。
- 引擎新测试 4 项。`pnpm baselines:update` 只改了爱尔兰 6 个快照条目，按用例说明见第 2 节。

### `32fe513d` `Refactor: 爱尔兰规则集元数据与政策 changelog 分开`

- 新建 `lib/ireland-rule-sets.ts`：现行法栏（`ie.current-law-2026-11`，`LAW`／`CURRENT_LAW`）与修法草案栏（`ie.general-scheme-2026-09`，`ANNOUNCED`／`ANNOUNCED_NOT_IN_FORCE`，没有生效日）的 ID、标题、`kind`、`status` 与来源，以及两栏时间检查项的短标题（原在 `ireland-policy.ts`，结果加工也要用，状态机不能引入政策页模块）；只依赖爱尔兰词典。`ireland-policy.ts` 引用它再加参数、条件与 changelog。改动前后 `irelandPolicy` 对象与中英文政策页 HTML 逐字节相同。

### `2f5bac31` `Feat: 爱尔兰无头问卷状态机`

- `lib/ireland-machine.ts`：`irelandMachine`（`ie`、第 1 版）。草稿沿用 `IrelandDraft`，只新增可选 `scope`；题目按原问卷页的步骤与分段给出，显示条件、联动、作废与写回全部在状态机里（改评估日期清掉草案福利与债务答案、答这两题记下 `draftSelfSufficiencyDate`、删最后一行或取消最后一项回到未答、组清空即去掉、LTR 三种带日期答案写回结构化对象）。
- `run`、`irelandResult`、`presentIrelandResult` 从 `ireland-module.ts` 移入（文案改用国家词典加 `i18n/machine.ts`），日期逐个给类型、回写与阻断项；网页 `irelandModule.run` 调同一个函数，城镇游戏经模块转导出照常用。
- `ireland-draft.ts`：`createIrelandDraft(date, scope)`、`irelandPathwayList`、按步骤校验 `irelandStepErrors`（草稿不显示的步骤没有错误；网页 `validateIrelandStep` 调它）、宽松恢复 `restoreIrelandDraft`（与严格读取共用类型检查）；严格读取 `decodeIrelandDraft` 去掉 `scope`。
- `machine.ts` 只做增量扩展：`FieldType` 加 `datetime`；选择题 `blankLabel?`；多选与日期题 `canConfirmNone?`；组的 `requiredHint?`；列表行可为 `number`；`confirmNone` 的注释扩到带 `canConfirmNone` 的题。
- 爱尔兰草稿、字段与三个词典文件改从 `/ireland` 子路径取引擎与参数；`ie.form.pathways` 去掉文案里的"*"（必填星号改由渲染加，与加拿大一致），旧页面在这一提交里暂在图例后补上，下一提交删掉。
- 新测试 `apps/web/test/ireland-machine.test.ts` 19 项。

### `775aab3e` `Refactor: 爱尔兰问卷页改用状态机渲染`

- `app/ireland/simulate/page.tsx` 按 `steps`、`getQuestions` 渲染，编辑都交给 `applyEdit`，原样返回同一草稿时不调 `update`；答案在草稿顶层，状态机去掉的键以 `undefined` 写进补丁（外壳按 `{ ...draft, ...patch }` 合并）。`fields.tsx` 只按标准字段类型渲染，保留原页面的 DOM 结构（组、记录列表、日期与数值行、多选的"确认没有"、依亲居住的勾选框、选路径的分组复选框 `ie-pathway-<路径>`）。`QuestionnaireShell` 用法不变。
- 测试只改引用了被删组件的三处，断言不变：`ireland.test.tsx` 的"取消最后一项"改为在问卷页上勾选；`ireland-ltr-compat.test.tsx` 的 `markup` 改为渲染问卷页第 5 步；`date-input-max.test.tsx` 改为按问卷页渲染带警方证明日期行与 WA 起始时间的草稿（ID 换成页面上的 `ie-family-application-policeCertificates-issueDates-0`、`ie-wa-wa-relevantStart`）。

### `12feab94` `Docs: 无头问卷状态机契约补爱尔兰`

- 字段类型表加增量字段；新增"爱尔兰（任务 212）"一节（模块与导入、scope、模板、步骤与题目、结果、日期类型与回写、阻断项、本地存取）。加拿大原文只改了共用的字段类型表。

### `7b5c1546` `Docs: 任务 212 报告`

### 统筹验收第 1 轮修正：LTR 补年限满期日

#### `1e21d649` `Feat: LTR 主申请人推算 60 个月合格登记的满期日`

- 依据：C01 现有来源 SRC-398（Conditions、Eligibility），月数取 `irelandFull2026_11.ltr.months`（60）；没有新增数字。
- 推算：评估日不满 60 个月、且没有待确认的续期空档（PD-555）时，按"所填登记照常延续"计算：没填结束日的登记视为继续，填了结束日的到那天为止（题目提示"仍在持续可留空"；第 2 轮改为 LTR 专用提示，见 `0ad197fc`），与其他爱尔兰计时的假设相同。取 `registeredMonths(...)` 第一个确定为 `true` 的日子（二分查找；拆分时段的零头天数只是"可能凑满"的 `undefined` 区间跳过）。到不了（已结束或结束日太早）就不给日期，C01 照旧不满足。
- 只能靠未确认的时段才够的：评估日已够（未确认证明的登记、未确认的新冠延期、续期空档）照旧待确认；评估日不够、日后也只有算上这些才够的，由原来的"不满足"改为"待确认"（与居住计时对"只有宽口径才满足"的处理一致），都不给日期，说明里写明原因。
- 路径：其他条件都满足时为 `FUTURE`、`earliestDate` 是推算日；否则照旧由其他条件决定，同时记下时间条件，现行法栏按 `bf543966` 的规则给出 `timeStatus`／`timeEarliestDate`。C01 在评估日的状态不变（未满即 `NOT_MET`），改为 `time` 类检查，结果页标"时间条件"，与其他爱尔兰时间条件一致；推算时说明末尾写出日期（"按所填登记计算（未填结束日的视为继续），最早 2028-01-01 满 60 个月"）。续期阶段不变。
- 共用的 `assessment` 新增 `timeRequirement`（就地核对的时间条件：等到推算日、记下时间条件），`timeResult` 的摘要与假设改为可选。
- LTR 家属的 C07 没有一并做，见第 4 节。

#### `55bab214` `Feat: 状态机给 LTR 主申请的推算日期定阻断项`

- 推算日在其他条件都满足时是 `filing`，否则是 `timeOnly`。阻断项定为 `IE-C03`（在境内受雇、持有效许可并能持续受雇）与 `IE-C06`（品格、案情与披露），见 1.2。

#### `ca86c7a8` `Docs: 契约文档爱尔兰日期表补 LTR 推算`

- 模板理由、日期表、阻断项表同步；删去"LTR 没有 timeOnly"；LTR 家属与 EU／WA 不推算写为已知限制。

#### 本报告的修订提交 `Docs: 任务 212 报告补第 1 轮修正`

### 审核修正第 2 轮（review212-1）

#### `102c1014` `Fix: 爱尔兰问卷分段按全部字段判断是否展开（review212-1）`

- 问卷页分段的展开条件改回旧页面的判断：上次检查的错误 ID 等于 `ie-<分段路径>-<字段名>` 或以它加 `-` 开头就展开，字段名取分段定义的全部字段，包括当前隐藏的。状态机导出 `irelandSectionFieldIds(step, sectionId)` 给页面用（同任务 206 加拿大的修正 `1268a06e`，爱尔兰另需覆盖隐藏的题）。

#### `0f9dfc01` `Test: 爱尔兰依赖守护测试也拦纯副作用导入（review212-1）`

- `apps/web/test/ireland-machine.test.ts` 与 `packages/engine/test/index.test.ts` 爱尔兰一项的依赖图正则也认出 `import './x'`、`export * from`／`export * as`、双引号与 `import()`。加拿大的测试未改。

#### `0ad197fc` `Fix: LTR 主申请登记提示写明推算条件（review212-1）`

- 分段提示 `ie.hint.registeredPeriods`（只有 LTR 主申请登记用）改为：填起始日；已结束的填原结束日；仍在持续的把结束日留空、不要填 IRP 到期日，才会推算；只有证明一题答"是"的登记计入推算。
- 主申请登记的结束日改用新键 `ie.hint.ltrTo`（"仍在持续的留空才会推算，填了日期的只算到该日"），证明题加新键 `ie.hint.grantEvidence`（答"是"才计入推算；留空只算未确认时段；"否"不计入；多地点 GEP 医生与"不确定"依据仍按未确认）。LTR 家属两个列表与其他列表仍用 `ie.hint.to`，文字未改。中英文都改了，没有政策数字。

#### `2131d8ec` `Feat: LTR 推算不出日期时 C01 说明写出原因（review212-1）`

- C01 在评估日不满、推算不出日期时，说明末尾按情况补原因：有计入的登记证明题留空（多地点 GEP 医生与"不确定"依据答"是"也不确认，除外），提示有证明的答"是"；有计入的登记填了评估日当天或以后的结束日，提示只算到该日、仍在持续的把结束日留空才会推算。结束日已过的不提示；推算出日期时都不加。只改说明，状态与日期不变。

#### `7479a3d5` `Feat: LTR C01 说明提示算上未确认时段可能更早满足（review212-1）`

- 推算出日期时，再按同样方法把未确认的登记、COVID 延期与续期空档一起算一次；较早的，说明末尾加"算上尚未确认的登记、延期或空档，最早可能在 {日期} 满足"。日期与路径状态仍只按确定时段。

#### 本报告的修订提交 `Docs: 任务 212 报告补审核第 1 轮记录（review212-1）`

### 1.1 可作 scope 的值与名称，App 模板建议

`scopes(locale)` 按评估顺序列出 16 条路径（名称取 `IRELAND_FULL_PATHWAY_TITLES`），任意非空、无重复的组合都可作 scope（存为评估顺序），无效或为空时 `createDraft` 抛错：`IE-NATURALISATION` 一般入籍、`IE-SPOUSE` 爱尔兰公民配偶／民事伴侣入籍、`IE-MINOR-BORN-IN-STATE` 在共和国出生的未成年人入籍、`IE-MINOR-NATURALISED-PARENT` 已入籍父母为子女申请入籍、`IE-IRISH-ASSOCIATIONS` Irish descent／Irish associations 入籍、`IE-PROTECTION` 难民或无国籍人入籍、`IE-PUBLIC-SERVICE` 境外爱尔兰公共服务人员入籍、`IE-STAMP4-21` 就业类 Stamp 4（CSEP、研究员、多地点 GEP 医师）、`IE-STAMP4-57` 就业类 Stamp 4（GEP、ICT）、`IE-STAMP4-INDEPENDENT-FAMILY` 家庭团聚转独立 Stamp 4、`IE-STAMP5` Stamp 5、`IE-STAMP4-IRISH-FAMILY` 爱尔兰公民伴侣直接家庭 Stamp 4、`IE-LTR-PRINCIPAL` LTR 主申请人、`IE-LTR-FAMILY` LTR 家属、`IE-EU-PERMANENT` EU Treaty Rights 永久居留、`IE-WA-PERMANENT` Withdrawal Agreement 永久居留。

| App 模板 | 建议的 scope | 步骤 | 理由 |
|---|---|---|---|
| 就业 Stamp 4 | `['IE-STAMP4-21', 'IE-STAMP4-57']` | 0、1、3 | 两条路径同一组题，按所持许可（`work.basis`）与许可记录区分：持 CSEP 一类许可时，57 个月一条的 B03 与它自己的受雇时间都不满足、没有日期，反之亦然；用户不必先知道自己属于哪一组 |
| 长期居留 | `['IE-LTR-PRINCIPAL']` | 0、1、5 | 60 个月合格登记（C01）按所填登记推算满期日，熬年限时也有可回写的日期。`IE-LTR-FAMILY` 是另一位申请人（主申请人须已持 LTR Stamp 4，C07），题目（`ltr.family`）也只对它显示，并入只会多出一组不相干的题和一条待确认的路径；家属可单独用 `['IE-LTR-FAMILY']`，但不推算 |
| 一般入籍 | `['IE-NATURALISATION']` | 0、1、2 | 结果连同修法草案栏（两栏总有） |

### 1.2 各 scope 的日期类型、回写与阻断项

| scope 中的路径 | 日期 | 类型 | 回写 |
|---|---|---|---|
| 申请类（入籍各路径；就业 Stamp 4 升级；家庭转独立 Stamp 4、爱尔兰公民伴侣申请；Stamp 5、LTR 首次申请；EU／WA 永久居留证明） | 路径 `MET`（评估日）或 `FUTURE` 的最早日期，全部已评估条件在那天满足（含 IRP 续期开放日、下次续期、返爱日） | `filing` | 是 |
| `IE-NATURALISATION`、`IE-SPOUSE`、`IE-STAMP4-21`／`57`（升级）、`IE-STAMP5`、`IE-LTR-PRINCIPAL`（首次申请） | 只按居住、受雇、合格许可或登记时间推算、尚未到的日期 | `timeOnly` | 是，除非被阻断 |
| `IE-STAMP4-21`／`57`、两条家庭路径的首次登记（阶段选"已获批，评估首次登记"） | 首次登记可办理的日期 | `approval` | 否 |
| 各路径的续期阶段 | IRP 续期开放日或评估日 | `renewalWindow` | 否 |
| 其余入籍路径、LTR 家属、家庭、EU／WA | 引擎不推算未来的时间条件，只有第一行的 `filing` | — | — |
| 不适用的路径；草案栏"本栏未评估""草案未涉及"两行 | 不给日期 | — | — |

| 路径 | 阻断项（`timeOnly` 那天有 `NOT_MET` 即不回写） | 依据 |
|---|---|---|
| `IE-NATURALISATION`、`IE-SPOUSE` | `IE-A01`（按那一天的年龄）、`IE-A02`、`IE-A04`；草案栏另加 `IE-DRAFT-OFFENCES` | SRC-091 ss14、15(1)(a)–(c)、15A(1)(a)–(b)、(e)–(f)；SRC-098 Head 5 subhead 1(c)、Head 6 subhead 5、Schedule 1 |
| `IE-STAMP4-21`、`IE-STAMP4-57` | `IE-B03`、`IE-B05` | SRC-096 Stamp 4 upgrades: Eligibility criteria；SRC-383 s4(6)；SRC-394 |
| `IE-STAMP5` | `IE-B24`、`IE-B25` | SRC-097 Eligibility；SRC-383 s5 |
| `IE-LTR-PRINCIPAL` | `IE-C03`、`IE-C06` | SRC-398 Eligibility 与申请表 p1；SRC-398 定罪与待审 FAQ |

- 与统筹初步建议的差别（逐项核对 `NOT_MET` 条件后定稿）：
  - 配偶入籍不加 `IE-A13`：它同时核对关系（配偶或民事伴侣、对方是爱尔兰公民、获承认、同住）与配偶法定声明、共同住址证明的月数和份数，后两者是准备事项，按规则不能阻断。代价是关系本身不合格时不阻断 `timeOnly`（路径状态仍是 `NOT_MET`）。
  - LTR 主申请（第 1 轮）：`C03`（不在境内、许可无效、自雇或失业、不能持续受雇）与 `C06`（未如实披露、官方认定不良品格）列入；`C01` 就是推算的时间条件本身，不列；`C04` 同时核对有效许可、合规与居住和申请材料（准备事项），不列（有效许可已由 C03 覆盖）；`C05` 的福利到递交时再核对，不列；`C10` 恒为满足。
  - 增加 Stamp 5 的 `IE-B24`、`IE-B25`：它也有 `timeOnly`。
- 按日期当天核对：引擎按评估日判断，把评估日挪到未来会让 IRP、许可记录过期而误判，所以只有年龄随日期重算：`IE-A01` 在评估日不满足时，按那一天再评估一次该路径（同一栏），到那天已成年就不阻断；身份、品格、禁令按现有答案判断。
- 时间条件在评估日已满足时不另给 `timeOnly`（同加拿大）。修法草案栏同样归类，实际只有 `timeOnly`（草案新增标准尚未规定，路径最多待确认）；该栏 `ruleSet.status` 为 `ANNOUNCED_NOT_IN_FORCE`，App 只对现行法栏开提醒（已写进契约）。

### 1.3 关 JIT 的 JavaScriptCore 耗时

bun 把状态机打成单文件（iife，browser 目标；29 个输入、0.60 MB），在 `jsc --useJIT=false` 里运行，第 1 轮修正后重测。先调用一次预热，取题、编辑、校验各 15 次，计算 7 次，单位毫秒（中位数／最大值）：

| 草稿 | 取题（最重的一步） | 编辑（`applyEdit`） | 校验（全部可见步骤） | 计算（`run`） |
|---|---|---|---|---|
| 全部 16 条路径，每题作答，各路径都按申请阶段 | 0.7／0.9（第 6 步） | 1.6／3.6 | 0.7／0.8 | 913／1,014 |
| 就业 Stamp 4 模板（升级，受雇时间推算） | 0.1／0.1（第 3 步） | 0.1／0.1 | 0.0／0.1 | 150／156 |
| 长期居留模板（见下） | 0.1／0.3（第 5 步） | 0.2／0.2 | 0.1／0.1 | 1.2／1.3 |
| 一般入籍模板（居住年限推算） | 0.2／0.3（第 2 步） | 0.2／0.3 | 0.1／0.1 | 133／137 |
| 一般入籍，未成年（按日期重算 A01） | 0.2／0.3 | 0.2／0.3 | 0.1／0.1 | 179／197 |

- 全部路径一份用 `ireland.test.tsx` 里每题作答的草稿生成器，去掉各阶段题，使每条路径都按申请评估。
- 长期居留一份是真实的首次申请：三段登记（一段排除的学生许可、一段带新冠延期回答与续期空档回答的 GEP 登记、一段持续中的 GEP 登记）、许可与出入境记录、IRP 登记、品格、福利、维持与费用都填上，评估日 2025-06-01，推算满期日 2026-06-01（居住与申请材料未备齐，所以是 `timeOnly`、可回写）。上一版报告里 0.1 ms 的长期居留草稿碰巧选了续期阶段，只走了续期清单。
- 开 JIT 时全部路径约 200 ms，就业与入籍模板约 32–39 ms，长期居留 0.6 ms。计算时间几乎都花在一般入籍、配偶入籍、Stamp 4 与 Stamp 5 的逐日计时上；LTR 推算只是对登记月数二分查找，约十几次 `registeredMonths`。

### 1.4 网页可见的变化

- 问卷页：迁移本身没有变化（新旧页面 DOM 逐字节相同，见第 2 节）；审核修正第 2 轮改了 LTR 主申请登记的三处提示文字（见下）。
- 结果页的现行法栏（第 `bf543966` 条，统筹决定）：一般入籍、配偶入籍、就业 Stamp 4 升级、Stamp 5 在其他条件未定或不满足、而时间条件的结论或日期与路径不同时，像加拿大一样多一行"时间条件"（如"最早 2027-06-02 满足条件"或"已满足条件"），尚未满足时再多一行"仅按时间条件推算的日期"。例：2022-06-01 起持 Stamp 4、评估日 2026-11-23、材料未备齐的一般入籍，路径"无法确定"，时间条件"最早 2027-06-02 满足条件"，推算日期 2027-06-02。修法草案栏不变。
- "我的进度"页：这些路径的时间线多一行"仅按时间条件推算的日期"；已存过摘要的爱尔兰草稿第一次打开时会把它列为变化。
- 对比页：任一侧有这一日期时多一行"仅按时间条件推算的日期"。
- 城镇游戏的爱尔兰结果同样多出时间条件一行（例：GEP 角色的一般入籍 2028-07-04、就业 Stamp 4 2028-04-03）。
- LTR 主申请（第 1 轮，规则语义改动）：C01 的标签从"申请条件"变为"时间条件"；登记还在持续、未满 60 个月时，路径由"未满足条件"变为"最早 {推算日} 满足条件"（其他条件都满足时），或在其他条件不满足、待确认时多出时间条件与推算日期两行；C01 说明末尾写出推算日。评估日不够、日后只有算上未确认证明的登记才够的，由"未满足"变为"无法确定"，说明写明原因。
- 审核修正第 2 轮：LTR 主申请登记的分段提示改写，结束日与证明题有了各自的提示（见 `0ad197fc`）；C01 推算不出日期时说明末尾写出"证明题留空"或"填了尚未到来的结束日"的原因，推算出日期而算上未确认时段会更早时多一句较早日期（见 `2131d8ec`、`7479a3d5`），路径状态与日期不变。问卷页：上次检查报错的题因改答案被隐藏后，所在分段保持展开（与旧页面相同）；其余 DOM 不变。

## 2. 怎么验证的

- 验收命令（全部完成后各跑一次，看退出码）：`pnpm lint` 0；`pnpm typecheck` 0；`VITEST_MAX_WORKERS=4 pnpm test` 0（网页 92 个文件 4,948 项、引擎 7,725 项（1 项原本跳过）、游戏 1,632 项、政策参数 69 项、`apps/error-report` 3 项、`node --test scripts/` 34 项）；`pnpm --filter web build` 0。
- 相关单测（每个提交前）：`VITEST_MAX_WORKERS=4 pnpm --filter web exec vitest run --testTimeout=60000` 跑 `ireland-machine`、`ireland`、`ireland-ltr-compat`、`ie-pt-task174-compat`、`date-input-max`、`ireland-game`、`share-backup`、`canada-machine`、`compare-snapshot-compat`、`source-page-links`、`progress-page` 等，全部通过（状态机提交时 12 个文件 636 项，页面提交时 10 个文件 585 项）；`pnpm --filter @uk-immigration/engine test` 7,725 项通过（1 项原本跳过），`pnpm --filter @uk-immigration/policy-data test` 69 项通过；游戏包 1,632 项通过。
- 第 1 轮修正：
  - 引擎新测试 5 项（持续登记推算并等到推算日；其他条件不满足或待确认时只给时间日期；结束日封顶、到不了不给日期；只靠未确认时段的待确认不给日期；拆分时段零头取第一个确定满足的日子 2026-01-02，跳过 2025-12-30 至 2026-01-01 的"可能凑满"区间），另把原有"什么都不加"测试里的 LTR 示例换成已结束的登记。改坏验证 4 处各有失败：不推算、取第一个"不为否"的日子、按未确认时段推算、不记下时间条件。
  - 状态机：LTR 模板的推算 filing、准备事项（C04）未满足仍可回写、被 C03 或 C06 阻断三例；改坏验证：去掉 C06 或加上 C04 时失败。
  - `pnpm baselines:update` 只改了 `ie-pt-task174-compat` 的 4 个 LTR 用例（"全部路径（非 LTR 的新冠历史）""首次 LTR 未填登记""首次 LTR 历史到期未确认""新冠延期被拒后的长空档"）：C01 的类别由 `requirement` 变为 `time`，"全部路径"一例另多 `timeStatus: 'MET'`（C01 已满足、路径待确认）。用改动前后的引擎对这些草稿逐条路径比对：路径状态与日期没有变化，其他检查项与其余字段相同。其他国家与其他爱尔兰快照没有变化。
  - 相关单测、引擎测试、`pnpm lint`、`pnpm typecheck` 退出码 0；本轮最后各跑一次：`pnpm lint` 0；`pnpm typecheck` 0；`VITEST_MAX_WORKERS=4 pnpm test` 0（网页 92 个文件 4,948 项、引擎 7,730 项（1 项原本跳过）、游戏 1,632 项、政策参数 69 项、`apps/error-report` 3 项、`node --test scripts/` 34 项）；`pnpm --filter web build` 0。
- 审核修正第 2 轮（review212-1）：
  - 每个提交前跑相关单测：网页 `ireland-machine`、`ireland`、`ireland-ltr-compat`、`ie-pt-task174-compat`、`date-input-max` 5 个文件全部通过（最后 226 项）；引擎 `index`、`ireland-full` 全部通过（最后 157 项）。
  - 新测试与改坏验证：分段展开（LTR 分段里隐藏的家属题报错仍展开；改回只按显示的题判断时失败）；守护测试（网页在 `ireland-rule-sets.ts` 加 `import './canada-machine'` 或 `export * as x from "./canada-machine"`，引擎在 `ireland-full/index.ts` 加 `import '../canada'` 或 `export * from '../canada'`，两处测试都失败，改回后通过）；LTR 提示（主申请结束日、证明题、分段提示，家属两个列表仍是 `ie.hint.to`）；C01 原因（去掉"结束日不早于评估日"或"不确定"依据的排除时失败）；较早日期（2018 年一段未答证明的登记让满足日由 2028-01-01 提前到 2027-01-01，路径仍为 FUTURE、日期 2028-01-01；去掉"较早"的比较时失败）。
  - 快照没有变化，不需要 `pnpm baselines:update`。
  - 最后各跑一次：`pnpm lint` 0；`pnpm typecheck` 0；`VITEST_MAX_WORKERS=4 pnpm test` 等价的 `pnpm -r --workspace-concurrency=1 test --maxWorkers=4` 0（网页 92 个文件 4,950 项、引擎 7,732 项（1 项原本跳过）、游戏 1,632 项、政策参数 69 项、`apps/error-report` 3 项）与 `node --test scripts/` 0（34 项）。本机权限不允许以环境变量前缀运行命令，所以把工作进程上限改用 `--maxWorkers=4` 传给 vitest。
- 基线（`bf543966`）：引擎改动后 `pnpm baselines:update`，只改了爱尔兰 6 个快照条目，其他国家没有变化。为确认差异只来自新增字段，在临时 setup 文件里把现行法栏的 `timeStatus`／`timeEarliestDate` 去掉，再对旧快照跑这三个测试文件，140 项全部通过。按用例：
  - `source-page-links` 的一般入籍档案（2025-11-21、2026-12-02、2027-07-01 三个日期，中英文）与 `compare-snapshot-compat` 的爱尔兰用例：`IE-NATURALISATION` 待确认，时间条件已满足（`timeStatus: 'MET'`，不带日期）。
  - `source-page-links` 的 task169 存档（2026-03-10）与 `ie-pt-task174-compat` 的游戏 GEP 角色存档（同一草稿）：一般入籍时间条件 `FUTURE 2028-07-04`，就业 Stamp 4（57 个月）`FUTURE 2028-04-03`。
  - `ie-pt-task174-compat`"全部路径（非 LTR 的新冠历史）"（2026-12-01）：一般入籍与配偶入籍 `MET`；"新冠延期被拒后的长空档"（2023-03-02）：一般入籍 `MET`、配偶入籍 `FUTURE 2023-07-01`、Stamp 5 `FUTURE 2030-06-01`。另三个 LTR 用例没有变化。
- 新旧问卷页对照（临时测试，不提交）：把 `main` 的问卷页放在临时目录（只把 `ie.form.pathways` 的图例补上"*"，并共用同一 CSS 模块，类名才一致），与新页面比较：
  - DOM：20 份草稿（新建、全部路径空白、6 份全路径作答或部分作答、LTR 新冠延期／续期空档／续期、家庭四种阶段、EU 与 WA、空行与"确认没有"、2 个游戏角色）的全部可见步骤、中英文、有无错误，共 348 次渲染，逐字节相同（不需要排序属性）。
  - 处理函数：沿元素树逐一触发全部输入框、下拉框、勾选框与按钮的处理函数（值取浏览器能给出且与当前值不同的），共 10,787 次，合并补丁后的草稿 JSON（含键顺序）全部相同，两边控件清单也相同。
  - 浏览器给不出的输入另跑一遍：数字框收到非数字（旧代码存入 `NaN`，现在不改）或纯空白（旧代码存入 0，现在清空）、日期带首尾空格（旧代码原样存入，现在去掉）、重填同一评估日期（旧代码把草稿改为未完成，现在不变）。下拉框重选同一项两边一样。
- 新增测试的改坏验证：
  - 引擎守护测试：把一个爱尔兰模块改回包入口导入、或引入 `country-result`，测试失败。
  - 现行法栏时间字段：旧代码下 4 项中 2 项失败；改成像草案栏一样总是给出时另 2 项失败。
  - 状态机 9 处：去掉 A04 阻断、不按阶段区分日期类型、不按日期重算年龄、引入 `i18n/index.ts`、取消最后一项时留下空数组、改评估日期不清福利答案、被丢空的列表记成"确认没有"、不适用的路径也给日期、时间条件已满足仍给 `timeOnly`，各有测试失败。
- JavaScriptCore：见 1.3；另在 jsc 里核对了各草稿的结果与 Node 下一致（路径状态、检查项数、日期）。
- 每次提交都经过仓库的敏感信息检查钩子。

### 审核记录

第 1 轮由 Claude Opus 经 API 只读审核，结论"通过"，0 问题、7 风险。按用户要求能修的都修了：

| # | 风险 | 处理 | 提交 |
|---|---|---|---|
| 1 | LTR 登记的结束日提示"仍在持续可留空"与分段提示"填写原登记起止日"不一致，用户把当前 IRP 到期日填进结束日就推算不出日期 | 改分段提示，主申请登记的结束日另设 `ie.hint.ltrTo`；C01 推算不出日期、且有计入的登记填了评估日当天或以后的结束日时，说明末尾写出原因 | `0ad197fc`、`2131d8ec` |
| 2 | "取得依据证明"留空时该段只算未确认时段，C01 待确认、不给日期 | 分段提示与新键 `ie.hint.grantEvidence` 写明答"是"才计入推算；C01 推算不出日期、且有证明题留空的登记时，说明末尾提示有证明的答"是" | `0ad197fc`、`2131d8ec` |
| 3 | 只用确定时段推算，算上未确认时段可能更早 | 较早时说明末尾给出那个较早日期；日期与路径状态不变 | `7479a3d5` |
| 4 | 草案栏的 `timeOnly` 照样 `writeBack: true` | 不改：既定设计，契约已写明 App 按 `ruleSet.status` 只对现行法栏开提醒 | — |
| 5 | 选路径题校验重复项，带重复路径的旧链接勾选会被退回 | 不改：不成立。严格读取 `decodeIrelandDraft`（`apps/web/lib/ireland-draft.ts` 第 636 行，main 上同样有）拒收重复的路径 ID；宽松恢复 `restoreIrelandDraft` 按 `IRELAND_PATHWAYS` 过滤去重。带重复路径的草稿进不了页面 | — |
| 6 | 分段只按显示的题判断是否展开，报错的题被隐藏后分段收起 | 改回旧页面的判断（分段全部字段，含隐藏的），补回归测试 | `102c1014` |
| 7 | 守护测试的正则漏掉纯副作用导入 | 网页与引擎两处爱尔兰守护测试都改了正则，并做改坏验证 | `0f9dfc01` |

第 2 轮（2026-12-12）由 Claude Opus 子 agent 只读审核第 2 轮的六个修正提交和合并提交 `0997f04d`。结论"通过"：0 问题，2 风险，5 建议。按用户安排审核只做一轮、没有阻断问题即过，各条处理如下：

| # | 意见 | 处理 |
|---|---|---|
| 风险 1 | C01 说明"结束日尚未到来"的原因也会对依据为多地点 GEP 医生或"不确定"的登记给出（这两种答"是"仍按未确认处理），条件 `>= a.day` 也包括评估日当天 | 只影响说明文字，状态与日期不变；记入已知限制 |
| 风险 2 | 新提示讲的是主申请首次申请的推算，但登记列表在只选 LTR 家属或续期阶段时也显示（与 main 相同） | 记入已知限制 |
| 建议 1 | 较早日期来自续期空档时没有列 PD-555 | 少见组合，记入已知限制 |
| 建议 2 | 加拿大两处守护测试仍用旧正则 | 范围外，记入发现与建议 |
| 建议 3 | 新正则的 `import(` 也会匹配类型位置写法，将来可能误报（误报只会让测试失败） | 记入已知限制 |
| 建议 4 | 契约漏列 `irelandSectionFieldIds` | 已补进契约文档 |
| 建议 5 | 报告第 5 节过时 | 已改写为当前进度 |

## 3. 没做或没验证的

- e2e 由统筹在开 PR 前跑，我没有跑。
- 审核修正第 2 轮没有重跑 `pnpm --filter web build`，没有在浏览器里抽查，也没有重做新旧问卷页 DOM 对照（LTR 主申请登记的三处提示文字有意改动，其余靠现有测试）；没有重测关 JIT 的 `jsc` 耗时（C01 推算出日期时多一次二分查找）。
- 没有在 iPhone 或 App 里运行；只在 Node 里去掉浏览器全局对象运行，并在 macOS 的 `jsc` 里关 JIT 运行 bun 打包的状态机。App 侧的入口模板（`engine-ie.template.ts`）是 App 仓库的改动，没有写。
- 网页的问卷外壳仍按原算法导航，校验用返回文案键的 `validateIrelandStep`（与 `validateStep` 同一份校验）；结果页仍渲染 `CountryResult`（由同一个 `irelandResult` 产生），没有改为渲染 `run` 的契约结果，两者的检查项由测试核对一致。
- `decodeStoredDraft` 的 `migrated` 不会出现（只有第 1 版草稿格式）。
- 网页外观没有逐步截图：新旧页面 DOM 逐字节相同，交互靠处理函数对照与现有测试。浏览器里只抽查了一遍：本地静态服务打开构建产物 `/ireland/simulate`，勾选一般入籍、继续、空着提交（两个列表报错，焦点落到第一个错误 `ie-permissions`）、添加并填写一条许可（本机草稿随之写入）、添加再删除出境记录（回到未答）、确认没有、在草案题回答福利（`draftSelfSufficiencyDate` 随之记下），查看结果：现行法栏出现"时间条件 最早 2027-06-02 满足条件"与推算日期，控制台没有错误。

## 4. 发现与建议（范围外，不实现）

1. **LTR 家属与 EU／WA 不推算（已知限制）。** 第 1 轮只做了主申请人的 C01。家属的 C07 把家属身份、主申请人已持 LTR、在境内与许可这些结构条件和同期居住月数合在一项：推算后 C07 在评估日仍是 `NOT_MET`，状态机分不出是月数未满（不应阻断）还是身份不合格（应阻断），所以没有干净的做法；建议先把同期居住月数拆成单独的时间检查项，再照 C01 推算。EU／WA 永久居留的连续居住（D03、E02）也按评估日核对、不推算；其余入籍路径（未成年、Irish associations、难民、公共服务）与家庭路径同样不推算。
2. **A13 把关系与准备事项合在一起。** 配偶入籍的关系不合格（事实伴侣、已结束、对方不是爱尔兰公民等）因此不能作为阻断项。建议在引擎里把配偶法定声明与共同住址证明拆成单独的检查项，A13 只留关系本身，再把它列入阻断项。
3. **草案栏对不适用的路径也给时间字段。** 例如已是爱尔兰公民时，现行法栏是"不适用"且没有时间行，草案栏仍给 `timeStatus`／`timeEarliestDate`（原有行为），网页草案栏会显示一行时间条件。状态机对不适用的路径不给日期；引擎可在草案栏同样略过。
4. **"我的进度"页会把新出现的时间日期报为变化。** 已保存了摘要的爱尔兰草稿，在本改动上线后第一次打开时，会把现行法栏新增的 `timeEarliestDate` 列为变化（这是统筹决定的网页变化，提醒一下用户可能看到"变化"）。
5. **单国打包还能再瘦身。** 状态机经 `source-link.ts` 带上全部国家的来源表，经词典带上城镇游戏文案，打包 0.60 MB（引擎部分 265 KB）。同任务 206 建议 2，可在更多国家迁入后按国家拆分来源表。
6. **全部路径一次计算在关 JIT 时约 0.8–1.2 秒。** App 的三个模板在 0.2 秒以内；若将来允许 App 选很多路径，可考虑只评估需要的栏，或把逐日计时改为按段计算。
7. **网页本机草稿仍用严格读取。** 与任务 206 建议 3 相同：`restoreIrelandDraft` 已能宽松恢复，网页可另开任务改用；严格读取也保留了未知键（例如旧档的 `ltr.registeredMonths`），宽松恢复与之一致，不影响评估。

8. **第 2 轮审核记下的已知限制。**
   - C01"结束日尚未到来"的原因说明，对依据为多地点 GEP 医生或"不确定"的登记也会给出，含评估日当天；
   - 登记列表的新提示只适用于主申请首次申请，而只选 LTR 家属或在续期阶段时这一列表也显示；
   - 较早日期来自续期空档时没有列 PD-555；
   - 守护测试的 `import(` 匹配将来可能误报（只会让测试失败）。

   这几条都只涉及说明文字或测试，不影响状态、日期与回写。加拿大两处守护测试仍用旧正则，可在下次改动加拿大时同步。

## 5. 当前进度与下一步（2026-12-12）

- **合入主线**：把 `origin/main`（含任务 215、216）合进分支，合并提交 `0997f04d`，没有冲突。随后跑 `pnpm baselines:update`，基线没有变化。
- **门禁**（合并后）：`pnpm lint`、`pnpm typecheck`、`pnpm test`、`pnpm --filter web build` 退出码都是 0。单测数：网页 4,988、引擎 7,828（1 项原本跳过）、游戏 1,633、政策参数 71、error-report 3、scripts 34。
- **e2e**：全量 `pnpm e2e`，243 项全部通过。
- **浏览器验收**：本地静态服务打开构建产物，走完一般入籍问卷：勾选路径、添加许可、确认没有出境记录、查看结果。现行法栏显示"时间条件 最早 2027-06-02 满足条件"和"仅按时间条件推算的日期"，草案栏显示 2030-06-02，控制台没有错误。
- **审核**：第 2 轮通过（见"审核记录"）。推分支、开 PR 之后，等 agy 额度恢复再做一轮正式审核（`AGENTS.md` 12-04 起的分工）。修到通过、CI 的 `check` 与 `e2e` 通过后才合并。
- **合并前**：如果 main 又合入了其他国家的状态机（任务 210、213 等），先把 `origin/main` 合进分支，解决 `apps/web/lib/machine.ts`、`docs/questionnaire-machine.md`、两个包 `exports` 与 `packages/engine/test/index.test.ts` 的冲突，重算基线再跑门禁。
- **合并后**：核对预发、冒烟与正式发布，确认线上爱尔兰问卷可用；在最终消息里给出合入 main 的提交号。
- **API 花费**：本任务经 `claude-api` 共约 6.97 美元（审核第 1 轮 1.95、修正第 2 轮 5.02）。其余工作走会话额度。
- **临时材料**：brief、审核与修正的输入输出、对照测试、jsc 脚本都在 `<scratchpad>/t212/`，不在仓库里。
