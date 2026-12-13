# 任务 210 报告：澳大利亚问卷迁入无头问卷状态机

分支 `claude/210-state-machine-au-cb3411`（从 `main` 的 `b1b63622` 建）。澳大利亚整份问卷（11 条路径）迁入状态机，网页 `/australia/simulate` 改为按状态机渲染，问卷逻辑只剩一份。引擎支持多路径范围、只按时间条件的日期、按日期核对的单路径投影与 `/australia` 子路径。没有改政策数字、检查项的状态与说明，没有新增 SRC 或 PD。契约见 [docs/questionnaire-machine.md](../../questionnaire-machine.md) 第 9 节。

合入 main 的提交号：PR #80 的合并提交（见文末"agy 复审（第 2 轮）与合并前验收"）

编号说明：统筹分给本任务的 PROGRESS 行号段是 3100–3199。本分支合并前，任务 215–218 已先合入 main，用掉了 3100–3155，所以本任务的 PROGRESS 记录改为 3160–3186（原记 3100–3126，按原顺序整体顺延）；各节提到的行号按此换算。

## 1. 做了什么（按 commit）

### `9fb54603` `Feat: 澳大利亚引擎支持多路径范围（pathways），网页改按路径集合判断`

- `AuFullRequest` 新增可选 `pathways?: AuFullPathId[]`：非空时取代 `pathway`。导出 `australiaPathwaySet(r)`（按评估顺序给出被评估的路径），引擎内部另有 `australiaNamedPathways(r)`（给出 `pathways` 或 `pathway` 指定的路径，都未指定时为 `undefined`；"未指定即全部"是 `australiaPathwaySet` 的行为）。
- 改用路径集合的地方：`assess` 的 `ids`；`australiaVisitorVisaFields`（指定路径时按各路径的递交日与豁免范围取并集，全部路径仍只用 858 与配偶两个上下文）；`australiaActiveVisitorVisas`（经前者）；`australiaGeneralNoFurtherStayField`（含配偶以外的签证路径即显示，只有入籍不显示，只有配偶时照旧按配偶递交日判断）；`australiaPaperReturnFeeFields`、`australiaPartnerStandardFeeField`。
- 满期日复核改为 `projectedRequest(r, id, date)`：`pathway: id`、`pathways: undefined`，访客签证按该路径在原递交日取，不继承外层 `pathways`。
- 网页：`australiaSteps` 按路径集合判断第 2–5 步；`assessesCitizenship(draft)`、820 历史签证证据（`australiaHistoricalPartnerVisaFields`）与 what-if 的英语考试日期改按集合判断。现有草稿行为不变。

### `67c89a14` `Feat: 澳大利亚引擎给出只按时间条件的状态与日期`

- 时间检查项与网页 `checkKind` 的 `time` 同一判断，导出为 `australiaTimeCheck(id)`（`id.includes('-time-')`、`AU-PARTNER-time`、`AU-regional-lock`），网页 `checkKind` 改用它。
- `assess` 抽出 `dueOf(check)`（与 `dates` 同一取法：时间记录 `pilotDue`、`partnerWaitDate`、`lock.due`），新增 `timeOf`：全部满足为 `MET`（不给日期，同加拿大），有 `UNKNOWN` 不给，有 `NOT_MET` 且都能给出到期日时为 `FUTURE`、取最晚者（须晚于评估日），其余为 `NOT_MET`。只在与路径状态不同、或同为 `FUTURE` 而日期不同时给出（与 `presentCanadaResult` 的 `timeDiffers` 同一口径）。
- 实际效果：时间条件已满足或有满期日、而其他条件不满足或待确认时，结果页与"我的进度"页多出"时间条件"与"仅按时间条件推算的日期"两行；路径本身为 `MET`/`FUTURE` 时不变。
- 基线：`pnpm baselines:update` 后只有澳大利亚的结果指纹变化（task 162、task 173 与来源链接测试中的澳大利亚条目，17 处）。临时把指纹函数改为去掉 `timeStatus`、`timeEarliestDate` 两个字段后，与原快照逐一相同；其他国家、游戏内容包与引擎双语基线没有差异。

### `e5068bbb` `Feat: 澳大利亚引擎导出按日期核对单条路径的投影函数`

- `evaluateAustraliaFull` 的预处理（原合并递交的 s 48 历史）抽成 `prepared(r)`；导出 `projectAustraliaPathway(r, id, date)`：`assess(projectedRequest(prepared(r), id, date), false, r.simulationDate)` 的那条路径。与满期日复核同一做法：单条路径、评估日改为该日、访客签证按该路径在原递交日取、回答日期仍为原评估日。

### `7db7b058` `Feat: 引擎与政策参数提供澳大利亚子路径导出`

- `@uk-immigration/engine/australia` → `packages/engine/src/australia-index.ts`（`AU_FULL_PATHWAYS`、`australiaPathwaySet`、`australiaTimeCheck`、`evaluateAustraliaFull`、`projectAustraliaPathway`、访客签证与费用字段的 4 个函数、签证类别常量、`AuFullPathId`/`AuFullRequest`/`AuVisa`/`AuSubclass`/`AuTrip` 与 `CountryCheck`/`CountryPathway`/`CountryResult`/`IsoDate`/`Locale` 类型）。
- `@uk-immigration/policy-data/australia` → `src/parameters/australia-2026-11.ts`；澳大利亚 7 个引擎模块改从这里取参数。包入口照旧导出全部内容。
- bun 单国打包（同 App：`--format=iife --target=browser`）：以子路径为入口 13 个输入文件（入口、7 个澳大利亚模块、澳大利亚参数、`dates`、`pilot`、`rule`）、208 KB；经包入口 158 个、1.15 MB。3 份请求 × 中英文 × 4 种路径范围共 24 个请求，两种打包的结果逐字节相同。

### `fe924732` `Refactor: 澳大利亚规则集元数据与政策 changelog 分开`

- `lib/australia-rule-sets.ts`：一栏 `au.current-law-2026-11`（标题、`LAW`、`CURRENT_LAW`、4 个来源），只依赖澳大利亚参数子路径与澳大利亚词典；`australia-policy.ts` 引用它，政策页不变。

### `f2d0b310` `Feat: 澳大利亚问卷状态机`

- `lib/australia-machine.ts` 的 `australiaMachine`（`country: 'au'`，版本 1）：`scopes`、`createDraft`、`steps`、`resume`、`advance`、`back`、`goTo`、`getQuestions`、`applyEdit`、`validateStep`、`activeAnswers`、`run`、`encodeStoredDraft`、`decodeStoredDraft`。所有函数显式接收 `today`，用文案的另收 `locale`，不读真实"今天"。
- 草稿：`AustraliaDraft` 新增顶层 `scope`（类型去掉了引擎请求的 `pathways`），`createAustraliaDraft(date, scope)`。有范围时：不问 `au-pathway`，引擎请求带 `pathways: scope`；步骤、分段、字段、校验（`checkAustraliaStep` 按路径过滤并先裁剪答案）、规范化答案（`scopedAnswers`）与结果都按 `australiaFieldPathways` 裁剪。对照表按引擎代码逐项整理，放在 `lib/australia-fields.ts`，并有 `australiaStepRecords`（每步问哪些记录与字段）。
- 编辑：页面组件里的写回全部移入 `applyEdit`——顶层与记录的分流写回、清空最后一项时去掉空记录（逐层）、186 提名清单（确认没有、两类提名）、列表增删与确认没有（访客签证新行默认 482）、访客签证行的 `editRow`（`not-waived` 记下所确认的递交日；改为其他答案时去掉确认日期，原为"已确认未获豁免"时一并去掉豁免日期）、带字面答案的组、可确认没有的日期、带状态的日期、成绩四元组、财年列表、第 5 步配偶费用确认与 820 历史签证证据（按配偶上下文写回同一份 `visas`）、对比页的 `noTrips`。
- 字段类型：标准类型之外，`machine.ts` 增量加两个可选字段——日期题 `alternatives`、组 `canConfirmNone`（加拿大行为不变）。成绩四元组用 `set`，带字面答案的组用带 `options` 的 `group`，财年列表用行为 `number` 的 `list`，`au-pathway` 的空串选项表示评估全部，`au-noTrips` 用只有一个选项的 `multiChoice`。
- 结果：`run` 给出栏（规则集取自 `australia-rule-sets.ts`）、路径、检查项（`kind` 同网页，来源用 `sourceView`）、`resultNotes`（`au.result.timing`）、`policyAsOf`。日期：`MET`/`FUTURE` 的 `earliestDate` 为 `requirementsMet`（可回写，`blockedBy: []`，标签"预计满足评估条件的日期"）；`timeEarliestDate` 为 `timeOnly`，用 `projectAustraliaPathway` 核对那一天的阻断项（`australiaBarriers`），有 `NOT_MET` 即不回写并列入 `blockedBy`。
- 宽松恢复（`restoreAustraliaDraft`）：逐字段清洗，与严格读取的格式检查同一口径；以题目 ID 列出丢弃项；列表、财年或组的内容全被丢弃时回到未答，空提名清单仍是"确认没有"；旧版无版本号表单为 `migrated`。严格读取（`decodeAustraliaDraft`，分享链接与网页本机草稿）去掉 `scope`。
- 网页模块：`createDraft` 调用状态机，`run` 用 `australiaResult`（与状态机同一份），`presentAustraliaResult` 移入状态机并经模块转导出给城镇游戏。
- 新文案键：`au.field.nominations`（"186 雇主提名记录"）、`au.field.citizenshipFees`（"入籍申请费用"：费用里的入籍组原来用了不存在的 `au.field.citizenship`，旧页面显示空标题）。
- 测试 `apps/web/test/australia-machine.test.ts`（见第 2 节）。

### `a8d3ec0a` `Refactor: 澳大利亚问卷页改用状态机渲染`

- `app/australia/simulate/page.tsx` 按 `steps`、`getQuestions` 渲染，编辑都交给 `applyEdit`；外壳把补丁并入草稿，所以被去掉的键显式写成 `undefined`（`patchOf`）。渲染组件 `app/australia/simulate/fields.tsx` 只按标准字段类型渲染（日期选项为勾选框、可确认为空的组带确认按钮），不按题目 ID 分支；没有改动 `app/canada/simulate/fields.tsx`。删去 `evidence-fields.tsx`。
- 测试调整：820 历史证据改用 `au-partnerHistory-visas-*`；财年行输入框的属性顺序；对比页假设的勾选框 `au-noTrips-yes`；`date-input-max` 改渲染新组件。

### `3a6b8a0e` `Docs: 无头问卷状态机契约补澳大利亚一节`

- 模块表加三行；第 9 节：草稿与范围、推荐模板、多路径范围、题目 ID、字段类型扩展、校验、日期类型与回写表、本地存取。

### 本报告的提交

- `docs/tasks/reports/210-state-machine-au.md` 与 PROGRESS 3168。

### 1.1 可作 scope 的值与推荐模板

`scopes(locale)` 给出 11 条路径，名称为 `au.pathway.<id>` 的中英文：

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

推荐模板：

| 模板 | `scope` | 显示的步骤 |
|---|---|---|
| 雇主担保 186 TRT | `['AU-186-TRT']` | 0、1（英语与费用）、2、6（公共利益） |
| 191 | `['AU-191']` | 0、1（费用）、4、6 |
| 配偶 820/801 | `['AU-PARTNER']` | 0、1（费用）、5（配偶）、6 |
| 技术移民 189/190 | `['AU-189-PT', 'AU-190']` | 0、1、3（打分）、6 |
| 入籍 | `['AU-CITIZENSHIP']` | 0、1（入籍费用）、6（入籍） |

191 没有带上 191 香港类别：两者的前置签证不同（491/494 与香港特区或 BN(O) 护照加 457/482/485），人群不重叠；香港护照持有人可另建 `['AU-189-HK', 'AU-191-HK']`。

### 1.2 推荐模板的日期类型、回写与阻断项

所有路径：路径 `MET`/`FUTURE` 时的 `earliestDate` 为 `requirementsMet`，可回写。通用阻断项（路径含这些检查项时）：`AU-PIC-CHARACTER`、`AU-PIC-SECURITY`、`AU-PIC-TECHNOLOGY`（review210-agy1 补）、`AU-PIC-INTEGRITY`、`AU-RETURN-5001`、`AU-RETURN-5002`、`AU-RETURN-5010`、`AU-lodgement-s48`。

| 模板 | `timeOnly` 日期 | 阻断项（按那一天核对，任一 `NOT_MET` 即不回写） |
|---|---|---|
| 186 TRT | `AU-186-TRT-time-held`/`-work`/`-current` 的满期日 | 通用 + `AU-186-TRT-primary-visa`、`AU-186-TRT-age`、`AU-186-TRT-sponsor-conduct`（review210-agy1 补） |
| 191 | `AU-191-time-held`（持当前 491/494 满 3 年） | 通用 + `AU-stream-open`、`AU-prior-visa-compliance`、`AU-191-regional-activity`、`AU-191-change-notice`、`AU-191-evidence` |
| 配偶 | `AU-PARTNER-time`（永久阶段等待期）；未合并递交时另有 `AU-regional-lock` | 通用 + `AU-PARTNER-relationship`、`-sponsor-status`、`-sponsor-offences`、`-sponsorship-history`、`-parent-visa`、`-humanitarian-bar`、`-temporary-stage`、`-continuity`、`-onshore-status`（review210-1 补） |
| 189/190 | `AU-regional-lock`（前置偏远地区签证锁定期满日） | 通用 + `AU-189-PT-age` / `AU-190-age` |
| 入籍 | `AU-CIT-time-*`（一般居住要求满足日） | `AU-CIT-pr`、`-security`、`-criminal-bars`、`-prior-cessation`、`-character`、`-identity`、`-confinement` |

此外，路径自身的时间检查项（`kind: 'time'`）那一天任一为 `NOT_MET` 也不回写并列入 `blockedBy`（review210-1）。

其余路径：186 DE、858 为锁定期满日（186 DE 加 `AU-186-DE-age`、`AU-186-DE-sponsor-conduct`，858 只有通用），189/191 香港类别为持签与通常居住满期（加 `AU-stream-open`、`AU-prior-visa-compliance`、`AU-HK-passport`、`AU-HK-primary-visa`），RRV 不给 `timeOnly`。各项的 SRC 定位见契约第 9.5 节。

对统筹清单的两处取舍：

- 191 的 `AU-191-change-notice`、`AU-191-evidence` 列为阻断项。191.221(1)（SRC-200，已在本机快照核对原文）要求实质遵守前置签证除 8579 以外的条件，8578、8580、8581 都在其中；确认"存在未获豁免的违反条件行为"与 `AU-prior-visa-compliance` 一样是已发生、等待不能补正的法定不符。轻微违规为待确认，不阻断。`AU-191-tax-notices` 不阻断。
- RRV、858 按同一原则补齐：RRV 为通用 + `AU-RRV-status`、`AU-RRV-valid-application`（只在代码与文档里列出，RRV 不给 `timeOnly`）；858 的五项创新签证条件都是材料、认定或邀请，没有结构性阻断项，只有通用阻断项。

## 2. 怎么验证的

- 新测试 `apps/web/test/australia-machine.test.ts`（初版 78 项，review210-1 后 122 项，review210-agy1 后 187 项）与 `apps/web/test/australia-machine-time-barrier.test.ts`（1 项，review210-1 新增）：
  - 依赖图只到澳大利亚引擎与参数的子路径、14 个列出的网页文件；去掉 `window`、`URL`、`URLSearchParams`、`structuredClone` 后各函数照常运行。
  - 范围（单路径、多路径、无效范围抛错：空、未知、重复）、新草稿用传入的 `today`、范围外的步骤没有题目、错误与编辑。
  - 5 个推荐模板逐步逐分段列出全部题目 ID；有范围的步骤都在网页同一路径显示的步骤内；每个字段都在对照表里有条目；`['AU-RRV']` 只显示配偶的两项。
  - 各标准类型与扩展的题目形状、`state`；全草稿题目 ID 唯一（含 820 历史证据）；各控件的编辑写回与隐藏、未知题目、不接受的值原样返回；访客签证行的确认日期联动（范围同时含配偶与 858 或返程签证时第 0 步确认一般递交日，review210-agy1）；186 提名清单（有范围的草稿保留确认没有的空清单，review210-agy1）；配偶费用确认；校验文案中英文与范围内校验；规范化答案（与网页一致、键排序、翻页不变、范围裁剪）。
  - 结果：栏、检查项 `kind` 与来源、`requirementsMet`；4 个单路径模板各有可回写与被阻断的 `timeOnly`，189/190 两条路径各自的日期与在锁定期满日前满 45 岁按那一天阻断；入籍刑期两年禁期在评估日未过、到满足日已过时不阻断，晚半年释放则阻断；配偶担保间隔同理；186 两条路径在关键技术或担保利益交换的不利认定时不回写，待定与已忽略时照常回写（review210-agy1）；阻断项清单不含准备事项；RRV 不给 `timeOnly`。
  - 宽松恢复的 `intact`、`migrated`、`partial`（丢弃清单、改回未完成、空提名清单保留）、`unreadable`；严格读取去掉 `scope`；中英文文案完整（全部路径与 11 条单路径范围）。
  - 裁剪正确性：11 条单路径 × 5 份基础草稿（全部答案按两种取值各一份，带临时签证或永居史；一份几乎不答，触发回退读法；review210-agy1 加两份：费用核对延长期内的全部答案（成年申请人，评估日取 `auCharges.verifiedThrough`），覆盖 189/190 读 Functional English 答案与配偶读标准费率确认日的分支，另有守护测试断言它走到这两个分支；确认没有的答案（空列表、空提名清单、`null` 日期与字面答案））。把网页该路径显示的步骤里、范围隐藏的每个字段逐一改成另一取值（空白时改成两端取值），断言网页该路径的评估结果不变（请求本身不变的跳过）；有范围草稿的 `australiaResult` 与 `run` 与网页同一路径草稿逐字节相同；规范化答案不含隐藏字段。5 个模板 × 5 份草稿：每条路径与单独作范围时逐字节相同（这几个模板不含配偶与返程签证同其他签证路径的组合，所以没有碰到下面的例外）。多路径范围（review210-1 改写）：`['AU-189-PT','AU-190']` 与 `['AU-186-TRT','AU-PARTNER']` × 5 份草稿，在没有范围、按 `pathways: S` 评估的全部路径草稿上逐个改 S 隐藏的字段，断言 S 内各路径结果不变（`varied > 0` 守护，按步骤拆成 70 项）。多路径范围与单独作范围的唯一差异是配偶 8503 回退（见契约第 9.1 节），有专门测试固定。这组测试找出了两处对照表遗漏：TRT 与 DE 互相读对方提名记录是否存在、RRV 读配偶的两项回退答案（见第 4 节），已改正。
  - 本机负载很高（load average 60–100）时单项最长 7.9 秒（RRV、永居史），其余在 5 秒以内。review210-agy1 新增的测试本机单项最长约 1.4 秒；负载约 4 时下一节所列 6 个网页测试文件 473 项约 95 秒。超过 vitest 默认的 5 秒，所以单独跑这个文件要像 `pnpm --filter web test` 一样加 `--testTimeout=60000`。
- 引擎：`packages/engine/test/australia-scope.test.ts`（11 条路径在 5 份请求上 `pathways: [X]` 与 `pathway: X` 的结果及 5 个辅助函数逐字节相同；多路径、全部路径中每条路径与单独评估相同；投影只带单条路径；访客签证上下文与一般 8503 题）；`australia-full.test.ts` 新增时间日期各分支与投影函数；`australia-scope.test.ts` 另固定指定路径集合时配偶上下文排在最后（review210-agy1）；`index.test.ts` 新增澳大利亚入口的值导入范围与包入口导出相同。
- 新旧页面对照（临时测试，没有提交）：把 `main` 的问卷页、`evidence-fields.tsx`、`australia-fields.ts`、`australia-draft.ts` 放在临时目录，与新页面比较。6 份构造草稿（空白、几乎全部答案、820 历史证据、带日期的访客签证、对比页假设、返程签证纸质递交）与 2 份游戏角色草稿（护士与毕业生），在全部可见步骤、中英文、有无错误下各渲染 148 次，属性排序、去掉文本分隔注释后只有这些差异：
  1. 186 提名：原来提示与按钮在两个带 `h2` 的分段之前，现在是"186 雇主提名记录"字段组（legend），两类提名为其中的子组；确认按钮用通用的"确认无记录 / 改为未确认"，并且只在没有提名记录时出现（原来有记录时显示"提名情况改为未确认"，点了会清掉记录）。
  2. 820 历史签证证据的 ID 改为 `au-partnerHistory-visas-*`。
  3. 对比页假设：勾选框放进带标题"假设在澳期间没有离境记录"的字段组，ID 为 `au-noTrips-yes`。
  4. 费用里的入籍组有了标题"入籍申请费用"（原来为空）。
  5. 含必填项的字段组，"本组可留空……"提示带 id，字段组用 `aria-describedby` 指向它。
  
  拦截 JSX 运行时，逐一触发旧页面全部输入框、下拉框、勾选框与按钮的处理函数 6,933 次（数字框另试非数字文本），新旧写回只在三处不同：删除列表最后一行时原来变成"确认没有"，现在回到未答（契约规定）；对已是"填写具体情况"的组再选一次，原来清空详情，现在保留（浏览器不会触发）；数字框收到非数字文本，原来存入 `NaN`，现在不改（浏览器不会送出）。
- 门禁（终版代码，逐个运行，vitest 用 `--maxWorkers=4`）：`pnpm -r --workspace-concurrency=1 typecheck`、`pnpm -r lint` 退出码 0；引擎全量 80 个文件 7,740 项通过（1 项原本跳过）；政策参数 69 项；网页全量（`--testTimeout=60000`）92 个文件 5,007 项；游戏 47 个文件 1,632 项；`node --test scripts/` 34 项，全部通过。`pnpm baselines:update` 在 `67c89a14` 之后只有澳大利亚指纹变化（见该条），终版再跑一次没有任何快照变化。每次提交都经过仓库的敏感信息检查钩子。
- JavaScriptCore 关 JIT 耗时（`/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc --useJIT=false`，本机 Mac，bun 打包的 IIFE 0.53 MB、27 个输入文件，各取中位数）。草稿：评估全部 11 条路径，12 段签证（含访客签证、过桥签证、偏远地区签证与永居）、40 次出境，几乎所有题目都有答案：

  | 操作 | 耗时 |
  |---|---|
  | `getQuestions` 最重一步（第 0 步，12 行签证） | 0.7 ms（其余步骤 ≤ 0.2 ms） |
  | `applyEdit`（签证行访客豁免、深层答案、新增出境） | 1.7–2.1 ms |
  | `advance`（最后一步重查全部步骤） | 0.2 ms |
  | `run` 全部 11 条路径（含满期日复核） | 57 ms |
  | `run` 入籍范围，`timeOnly` 按那一天核对阻断项 | 31 ms（最长 54 ms） |
  | `decodeStoredDraft` | 0.5 ms |

  开 JIT 时 `run` 全部路径约 20 ms。iPhone 上可能慢数倍，App 侧需实测。

## 3. 没做或没验证的

- 全量 e2e 按 brief 由统筹跑；我没有在浏览器里打开问卷页做视觉检查，只做了上面的新旧 DOM 对照。review210-agy1 的组内子分段样式也只用静态渲染核对样式类，没有截图。
- 网页外壳 `QuestionnaireShell` 仍按原算法导航，校验用返回文案键的 `validateAustraliaStep`（与 `validateStep` 同一份 `checkAustraliaStep`）；网页结果页仍渲染 `CountryResult`（与 `run` 同一份 `australiaResult`）。
- 没有在 iPhone 上运行，只在 Mac 的 jsc（关 JIT）与 Node 里去掉浏览器全局对象后运行。
- 已知限制：
  - RRV 不给 `timeOnly`（155 居住天数只是几种依据之一）。
  - 入籍 `timeOnly` 没有扣除 s 22(1C) 的收容期；那一天 `AU-CIT-confinement` 不满足时不回写。
  - 时间状态为 `MET` 时不给日期（同加拿大），`timeOnly` 只来自 `FUTURE`。
  - 范围草稿的校验与规范化答案只按对照表裁剪；访客签证证据题、一般 8503 题等动态隐藏的字段照旧由原有规则处理（网页本来就这样）。
  - 宽松恢复会丢掉草稿里不属于任何题目的旧键（例如很早的 `hongKong`）；App 草稿不会有。
  - `scope` 重复时判为无效（加拿大会去重后接受）。
  - 多路径范围含 `AU-PARTNER` 或 `AU-RRV` 时，其他签证路径可能经引擎的配偶 8503 回退与单独作范围时不同（契约第 9.1 节，review210-1）。
  - `timeOnly` 按那一天核对路径自身时间检查项是保护性核对：现有引擎给出的日期本来都满足，只用替换的投影测过（review210-1）。
  - 186 的担保利益交换认定（186.212A）只回溯 3 年，问卷不记录行为日期，`timeOnly` 那一天仍按评估日的不利认定阻断；回溯期在那一天之前届满时也不回写（review210-agy1，保守取舍）。
- 删除列表最后一行改为回到未答，网页上的操作与原来不同（见第 2 节对照）。

## 4. 发现与建议（范围外，不实现）

1. 居民返程签证读配偶记录：没有逐签证访客证据、一般 8503 题未答且没有不同日期的合并递交时，签证路径的 8503 检查用 `partner.noFurtherStay` 代替（`australia-check.ts` `withNoFurtherStay`，注释说明是为旧版输入）。网页只在第 5 步保留配偶记录，所以只有 RRV 受影响，状态机为此在 RRV 范围的第 5 步显示"已递交的合并配偶申请（递交日）"与"原合并递交时的 8503 状态"两题。若这一回退只为旧草稿，可考虑在引擎里限定为配偶路径（规则语义改动，需按规定审核），RRV 模板即可去掉这两题。
2. 186 TRT 与直接申请互相读对方提名记录是否存在（清单里有任一记录即视为完整清单），所以两个模板都显示两类提名。若 App 只想问本类提名，可让"确认没有"之外再有"只有另一类提名"的答法，或在引擎里把每类提名改为独立的"有 / 没有"答案（规则语义改动）。
3. 旧页面"提名情况改为未确认"在已有提名记录时会一并清掉记录；新页面在有记录时不提供这个按钮，要逐项清空。旧键 `au.form.noNominations`、`au.form.resetNominations` 已在 review210-1 删除，提示改为提到实际的"确认无记录"按钮。
4. App 的规则版本归类：澳大利亚包含 `packages/engine/src/(australia.*|dates|pilot|rule).ts`、`packages/policy-data/src/parameters/australia-2026-11.ts` 与 `apps/web/lib/(australia-(machine|draft|fields|rule-sets)|machine|dates).ts`；其余为词典与来源表（App 已按"各国都不计入"处理）。
5. 引擎时间线每次评估都推算全部路径的时间（含入籍逐日判断），永居史的单路径评估在测试里约 30 ms；关 JIT 后全部路径约 57 ms。若 iPhone 上嫌慢，可只为评估集合内的路径推算时间线。
6. 网页本机草稿仍用严格读取，一处不合即整份不读；`restoreAustraliaDraft` 已能宽松恢复，网页可另开任务改用。

## 审核修正（review210-1）

| # | 意见 | 处理 | 提交 |
|---|---|---|---|
| 1 | 风险 1：多路径范围"逐字节相同"的说法不准 | 不改引擎。契约第 9.1 节写明例外：`withNoFurtherStay` 对配偶以外的签证路径有回退，一般 8503 题未答、没有逐签证访客证据、没有合并配偶申请或其递交日就是评估日时读 `partner.noFurtherStay`；范围含 `AU-PARTNER` 或 `AU-RRV` 时这一题保留，所以其他签证路径可能与单独作范围时不同（`AU-RRV` 也保留这一题，审核只提到配偶，一并写明）。测试固定：`['AU-186-TRT', X]`（X 为配偶或返程签证）与 `['AU-186-TRT']` 只在 `AU-lodgement-location` 上不同（待确认 → 不满足），一般题已答或合并申请在别的日子递交时逐字节相同；由 186 TRT、186 DE、189、190、191、858 与入籍组成、不含这两条路径的范围里，每条路径与单独作范围时逐字节相同 | `9c5bdc07` |
| 2 | 风险 2：配偶阻断项缺 `AU-PARTNER-onshore-status` | 加入配偶阻断清单。该项在境内递交持 771 过境签证时不满足（SRC-200 820.211(1), (2)(d)、Sch 3）；它也经 `withNoFurtherStay` 带境内递交时未获豁免的 8503（SRC-069 s 41(2)(a), (2A)），同样是有效递交的法定障碍。契约按路径的阻断表与"不阻断"一行同步；测试覆盖过境签证 | `05bbebd1` |
| 3 | 风险 3：路径自身的时间检查项也应阻断 | `timeOnly` 按那一天核对时，`kind: 'time'` 的检查项为 `NOT_MET` 也阻断并列入 `blockedBy`。现有引擎的 186 TRT 日期本来就要求当天仍持 457/482（`australia.ts` 的 `ready(d)` 含 `holds(d)`；482 早于满期日到期时引擎不给日期），真实输入构造不出审核举的例子，所以新测试文件替换投影函数，让 `AU-186-TRT-time-current` 当天不满足，核对不回写；准备事项当天不满足仍不阻断 | `ac799199` |
| 4 | 风险 5：多路径裁剪断言不会失败 | 改为与单路径同等做法（见第 2 节），去掉原断言。临时把可见判断改成只看范围第一条路径时 42 项中 11 项失败，说明测试能发现漏显示的字段。本机单项最长约 3 秒 | `ee7516c5` |
| 5 | 建议 1：报告第 11 行 | 改正（`australiaNamedPathways` 未指定时为 `undefined`） | 本报告 |
| 6 | 建议 2 + 浏览器复查：提名提示与按钮不一致 | `au.form.nominationsHint` 中英文改为提到"确认无记录 / Confirm no records"，删去 `au.form.noNominations`、`au.form.resetNominations`；测试核对提示含按钮文案 | `0daf0cce` |
| 7 | 浏览器复查：提名状态"已批准"显示成英语考试文案 | 新键 `au.option.nomination-approved`（"已获批准 / Approved"），经字段表 `labels` 只用于提名状态；英语考试形式不变；测试覆盖两处 | `7f0ccf4c` |
| 8 | 建议 3：`createAustraliaDraft` 默认读真实今天 | 去掉默认参数，评估日期必须传入。状态机照旧传 `today`；网页模块经状态机传 `today()`；城镇游戏的 `gameDraft` 原来调用时不传参数、随后覆盖 `simulationDate`，现在直接传游戏的评估日 | `4279be31` |

另有 `f2d707a4`：修正第 6、7 条新增测试的类型与格式。

验证（逐个运行，vitest 用 `--maxWorkers=4 --testTimeout=60000`）：`pnpm --filter web exec vitest run test/australia-machine.test.ts test/australia-machine-time-barrier.test.ts test/australia-questionnaire.test.tsx test/australia.test.tsx test/canada-machine.test.ts` 5 个文件 399 项通过；`pnpm --filter web typecheck`、`pnpm --filter web lint` 通过。没有改引擎，没有跑引擎测试；全量门禁、基线与 e2e 由统筹跑。不加 `--testTimeout` 时，负载高的本机上原有的单路径裁剪测试（RRV、永居史）会超过 vitest 默认的 5 秒。


## 审核（第 2 轮）与统筹验收

- 只读审核用 Claude Opus 5.5 headless（API 额度），不给实现者与统筹的结论：第 1 轮"通过"，5 项风险、3 条建议，连同统筹浏览器复查的两处文案问题都已修正（见上一节）；第 2 轮核对 8 项修正后"通过"，没有问题。
- 第 2 轮的两条风险记为已知限制，不改代码：
  1. 配偶阻断项里经 `AU-PARTNER-onshore-status` 带入的 8503 只在已合并递交后起作用（未递交时 `partnerWaitDate` 为空，不会有 `timeOnly`）。将来引擎若对尚未递交的申请也给等待期日期，要重新判断未获豁免的 8503 是否仍算结构性障碍（s 41(2A) 的豁免可在递交前申请）。
  2. 入籍的 `AU-CIT-time-*` 在投影当天由引擎重新计算，日期取 pilot 的 `earliestDate`；两者一致靠现有模板测试保证，没有逐分支核对。
- 统筹验收（提交 `09147ead`，未合入 main，main 当时为 `b1b63622`）：
  - `pnpm lint`、`pnpm typecheck`、`pnpm test` 退出码 0：引擎 7,740 项（1 项原本跳过）、政策参数 69 项、游戏 1,632 项、网页 5,052 项、`apps/error-report` 3 项、`node --test scripts/` 34 项。
  - `pnpm baselines:update` 后没有任何快照变化。
  - `next build` 通过；e2e（`playwright test`）243 项全部通过。
  - 浏览器复查（本地构建）：第 0 步文本与线上页逐字相同；按 186 TRT 走完 4 步到结果页，控制台无错误；482 自 2025-06-01 起的草稿在结果页显示"仅按时间条件推算的日期 2027-06-01"；提名组"确认无记录 / 改为未确认"可用。
- API 花费：审核第 1 轮 4.09 美元、修正 3.95 美元、审核第 2 轮 1.00 美元，合计 9.04 美元（实现由会话内子 agent 完成，不计在内）。

## 审核修正（review210-agy1）

合入 main 之后，agy Gemini 正式只读审核，结论"需要修改"：1 个问题、3 项风险、3 条建议。逐条对照代码核实后全部照改。

| # | 意见 | 处理 | 提交 |
|---|---|---|---|
| 1 | 问题 1：有范围的草稿确认"没有 186 提名"后，`scopedAnswers` 丢掉空的 `nominations`，提名检查由 NOT_MET 变成 UNKNOWN | 核实成立：`scopedAnswers` 只按 `australiaStepRecords` 的记录裁剪，第 2 步的 `employer` 记录不含 `nominations`，空清单又取不到 TRT / DE 子记录。改为范围显示提名组时保留空清单（与 `cleanDraft` 一致）。排查其他"确认没有"的值：空列表（`visas`、`trips`、`regional.assessmentYears`）、`null` 日期、字面答案与选"填写具体情况"后的空组本来就保留；去掉修正时，新加的"确认没有"基础草稿只有 TRT、DE 两项裁剪测试失败。测试：`['AU-186-TRT']`、`['AU-186-DE']` 确认没有后（另加雇主字段），`activeAnswers` 含 `nominations: {}`，提名检查 NOT_MET，`run` 与网页同一路径草稿逐字节相同 | `0c5709e6` |
| 2 | 风险 1：阻断项漏了 `AU-PIC-TECHNOLOGY` 与 `AU-186-*-sponsor-conduct` | 照改。`AU-PIC-TECHNOLOGY`（SRC-200 Sch 4 PIC 4003B，已在本机快照核对原文）加入通用阻断项；`AU-186-TRT-sponsor-conduct`、`AU-186-DE-sponsor-conduct`（SRC-200 vol 2 cl 186.212A）加入 186 两条路径。问卷不记录行为日期，推不出 3 年回溯期满日，那一天仍按评估日的认定阻断（见第 3 节）。只有不利认定阻断，审查待定、敏感领域、正在评估与已忽略不阻断。契约第 9.5 节阻断表、通用阻断项与"不阻断"说明同步；测试覆盖 TRT 与 DE | `bb8af7f7` |
| 3 | 风险 2：范围同时含配偶与 858 或 RRV 时，第 0 步的 8503 证据绑到配偶历史递交日 | 核实成立（`createDraft` 按评估顺序保存范围，配偶在 858 与 RRV 之前）。`australiaVisitorVisaFields` 对指定的路径集合把配偶上下文排在最后，与评估全部路径时一致；单路径与全部路径不变。契约第 9.1 节写明两个日期分别在第 0 步与第 5 步（820 历史证据）确认。引擎测试覆盖 `['AU-PARTNER','AU-858']`、`['AU-PARTNER','AU-RRV']`；网页测试覆盖第 0 步提示日期与写入的 `visitorWaiverConfirmedOn`，第 5 步再确认原合并递交日后两条路径都不再有 PD-578 | `d1868662` |
| 4 | 风险 3：裁剪测试没有费用核对延长期内的日期 | 加一份延长期内的基础草稿（评估日取 `auCharges.verifiedThrough`）。原有"全部答案"草稿的出生日期被逐项填值覆盖为 2016 / 2026 年，主申请人未成年，不读第二期费用；这份草稿改回成年。守护测试断言它确实走到 189/190 的 Functional English 与配偶标准费率确认两个分支；临时把这两类字段对 189/190、配偶隐藏时，只有这份草稿的 5 项失败 | `91e93586` |
| 5 | 建议 1：what-if 改用 `australiaDraftPathways` | 照改，网页行为不变 | `0d933fcc` |
| 6 | 建议 2：契约 186 年龄阻断项补年龄上限的条款 | 照改：`AU-186-TRT-age` 补 SRC-200 vol 2 cl 186.221，`AU-186-DE-age` 补 cl 186.231（与参数 `australiaSkilledParameters.employer` 的定位一致，已在本机快照核对原文） | `18d80aa5` |
| 7 | 建议 3：选项组转发 `hint`；组里的组改用 `.subFieldset` / `.subLegend` | 照改。只按题型与嵌套层级判断：渲染在组里的组（186 提名的 TRT / DE 两段、189 / 190 两类邀请）用子分段样式，外层照旧 `.entry`。测试用静态渲染核对样式类与提示的 `aria-describedby` | `9005a205` |

验证（逐个运行，vitest 用 `--maxWorkers=4 --testTimeout=60000`）：

- `pnpm --filter web exec vitest run test/australia-machine.test.ts test/australia-machine-time-barrier.test.ts test/australia-questionnaire.test.tsx test/australia.test.tsx test/australia-whatif.test.ts test/canada-machine.test.ts`：6 个文件 473 项通过（状态机测试 187 项）。
- 引擎 7 个澳大利亚测试文件（`australia-8503`、`-common`、`-family`、`-full`、`-scope`、`-skilled` 与 `australia.test.ts`）397 项通过。
- `pnpm --filter web typecheck`、`pnpm --filter web lint`、`pnpm --filter @uk-immigration/engine typecheck`、`pnpm --filter @uk-immigration/engine lint` 退出码 0。
- 每条修正都临时撤掉改动跑过新测试，确认会失败。
- 全量门禁、基线、e2e 与浏览器视觉验收由统筹跑。引擎只改了指定路径集合时访客签证上下文的顺序，网页草稿与游戏不会产生这种集合，预计基线不变。

没做：

- 英语考试组里的成绩四元组（`set`）仍是 `.entry` 套 `.entry`；建议 3 只针对组里的组，没有扩到 `set`。
- 本报告"当前进度与下一步"一节仍是 2026-12-09 暂停时的状态，由统筹更新。

## agy 复审（第 2 轮）与合并前验收

- agy Gemini（`gemini-4-neon-xhigh`）续接第 1 轮复审 `7f594509..HEAD`：问题 1、风险 1–3、建议 1–3 都已落实，没有问题、没有风险，结论"通过"。两条建议不采纳，记在这里：
  1. 共用样式 `.entry legend`（`apps/web/app/simulate/form.module.css`）的权重高于 `.subLegend`，组里的组的小标题仍是外层字号并带左内边距。浏览器里看过：子分段有分隔线，层级可分，读起来没有问题；改它要动各国共用的选择器，这次不改。
  2. 可再补"敏感领域""正在评估"两种不阻断取值的测试；引擎对二者都给 UNKNOWN，不构成风险。
- 合并前验收（提交 `e27495c6`，已含 `origin/main` 的任务 215–218）：`pnpm lint`、`pnpm typecheck`、`pnpm test` 退出码 0（引擎 7,836 项、网页 5,156 项、游戏 1,633 项、政策参数 74 项、`apps/error-report` 3 项、`node --test scripts/` 34 项，`pnpm test` 含基线比对）；`next build` 通过；e2e 243 项全部通过；工作区干净。
- 浏览器复查（本地构建）：第 2 步"186 雇主提名记录"里 TRT / DE 两段按子分段显示。
- 合入 main：PR #80（https://github.com/Goldenmonstew/immigration-simulator/pull/80）的合并提交；提交号在合并后的交接说明里给出（main 受保护，合并后再改本报告要另开 PR）。

