# 任务 211 · 德国迁入无头问卷状态机，网页问卷页改用状态机

德国整份问卷（20 条路径）迁入任务 206 定下的无头问卷状态机契约，网页 `/germany/simulate` 改为按状态机渲染，问卷逻辑只剩一份；iOS App 可以把状态机打包进 JavaScriptCore，为"定居许可""入籍"各建一个旅程模板。网页现有行为不变（见第 2 节的新旧页面对照）。没有改政策数字与引擎结论，没有新增 SRC 或 PD 编号。契约见 [docs/questionnaire-machine.md](../../questionnaire-machine.md)。

本报告是状态机与网页部分（代号 machine）。引擎补"仅按时间条件"的 `timeStatus`/`timeEarliestDate` 由另一位实现者在引擎分支完成，统筹合并后并入本报告；依赖它的 `timeOnly` 回写测试与 JavaScriptCore 计时在合并后补做（见第 3 节）。

## 1. 做了什么

### `0fbfbf89` `Feat: 引擎与政策参数提供德国子路径导出`

- 新增 `@uk-immigration/engine/germany`（新入口 `packages/engine/src/germany-index.ts`，导出 `evaluateGermanyFull`、`DE_FULL_ROUTES`、`DE_PROCEDURE_CHECKS`、`DE_PERMIT_KINDS`、`DE_UNLIMITED_KINDS`、`historicalResponsibilityApplies` 与类型 `DeFullRequest`、`DeFullRoute`、`DePermitKind`）与 `@uk-immigration/policy-data/germany`（`parameters/germany-2026-11.ts`）。
- 德国引擎 7 个模块（`germany.ts`、`germany-full*.ts`、`germany-settlement.ts`、`germany-mobility.ts`、`germany-citizenship.ts`、`germany-fees.ts`）的参数改从子路径导入，只改导入行；包入口 `src/index.ts` 的导出不变。
- `packages/engine/test/index.test.ts` 追加德国的打包范围测试：以 `/germany` 入口沿值导入只到达德国引擎、德国参数与 `dates`、`pilot`、`rule`，且与包入口导出的是同一函数。
- bun 单国打包（与 App 构建脚本相同：`bun build <入口> --format=iife --target=browser --metafile`）：入口只导入 `evaluateGermanyFull`。经包入口 158 个输入文件（128 个有输出字节）、1.19 MB；经 `/germany` 子路径 14 个（入口、`germany-index.ts`、德国引擎 8 个模块、`dates`、`pilot`、`rule`、德国参数）、249 KB。5 个请求（3 路径的样例、全部路径、8 条定居与自由流动路径加出境、空请求、R04 与 R09–R17）在改动前的包入口打包、改动后的包入口打包与子路径打包下的结果逐字节相同。

### `2317fd61` `Refactor: 德国规则集元数据与政策 changelog 分开`

- `apps/web/lib/germany-rule-sets.ts` 只放栏的规则集 ID、标题、`kind`、`status` 与来源，只依赖德国参数子路径与德国问卷词典；`germany-policy.ts` 引用它再加参数、条件与 changelog。
- `de.policy.title` 从 `i18n/countries/germany-module.ts` 移到 `germany-form.ts`，全站词典的键与文案不变。政策页中英文渲染与政策对象的序列化在改动前后逐字节相同。

### `7a72d7b6` `Refactor: 德国草稿由调用方传入日期，新增范围与按步校验`

- `createGermanyDraft(today, scope?)`：网页模块传 `today()`，城镇游戏传游戏日期，旧时间线草稿的迁移传它自己的模拟日期；草稿与字段模块不再读真实"今天"。
- 草稿新增可选 `scope`（路径 ID，原样保存）与 `germanyScopeRoutes`：`routes` 为范围对应的路径，按 `DE_FULL_ROUTES` 排序；范围为空、含未知或重复值时抛错。
- 导出 `germanyStepErrors(draft, step)`（提交时的 `checkStep`，草稿不显示的步骤没有错误）。
- 严格读取 `decodeGermanyDraft` 不保留 `scope`；本机存储去掉数字列表空行时 `null` 与 `NaN` 一样不存；`restoreStoredGermanyDraft` 遇到分享链接会拒收的草稿返回 `undefined`，由网页模块按设备日期新建草稿（行为不变）。
- 德国草稿与字段模块改从 `/germany` 子路径导入。

### `f0c8f113` `Feat: 德国无头问卷状态机`

- `apps/web/lib/germany-machine.ts` 导出 `germanyMachine: QuestionnaireMachine<GermanyDraft, GermanyPathwayId>`（`country: 'de'`，`version: 1`），以及网页与城镇游戏用的 `germanyResult`、`classifyGermanyChecks`。
- 步骤沿用 `germanySteps`；分段、题目 ID、`required`、提示与原页面相同（契约第 4 节"德国的步骤、分段与题目"）。原组件里的显示条件、联动、作废与多层写回全部在 `applyEdit` 里：`contributionMonths`、`trainedInGermany`、`blueCardEmploymentMonths`、`germanB1`、`germanC1`、`marriedOn`、`spouseGermanSince` 写在草稿根，`titles`、`blueCard`、`freedom` 写在 `mobility`，其余写在 `common`、`settlement`、`citizenship`、`fees`；组与列表行内编辑后删去 `when` 不再成立的子题，组清空即去掉；新许可行为 `{ kind: 'skilled' }`；逐份文书不能确认没有、已有空列表可恢复；数字列表新行为 `null`；年月去前后空格；模拟日期清空存 `''`。
- `machine.ts` 增量扩展：新类型 `month`；`date` 的可选 `alternative`（可空日期）；列表行可为 `number`、`choice`。加拿大不受影响。
- 状态机要用的 `de.error.*`（6 个）与 `de.result.earliest` 移到 `germany-form.ts`，全站词典的键与文案不变。
- 新测试文件 `apps/web/test/germany-machine.test.ts`。

### `282173df` `Refactor: 网页德国模块改用状态机`

- `germanyModule` 新建草稿调用 `germanyMachine.createDraft`，`run` 用 `germanyResult`；`validateStep`、`activeAnswers`、`decodeDraft`、`restoreStoredDraft`、`storedAnswers` 行为不变。城镇游戏改从 `germany-machine.ts` 取 `classifyGermanyChecks`。

### `297f8edd` `Refactor: 德国问卷页改用状态机渲染`

- `app/germany/simulate/page.tsx` 按 `steps` 与 `getQuestions` 渲染，编辑都交给 `applyEdit`（原样返回草稿时不调用 `update`）；折叠分段按分段顶层题目 ID 前缀匹配错误，有错误时展开（照加拿大 `1268a06e`）。
- 新渲染组件 `app/germany/simulate/fields.tsx` 沿用原页面的 DOM；删去 `evidence-fields.tsx`。
- `germany.test.tsx` 的历史责任声明测试原用已删除的 `EvidenceFields`，改为按问卷页第 4 步渲染并取该题的提示段落，三条断言不变。新增 `apps/web/test/germany-questionnaire.test.tsx`。

### `b944ae96` `Docs: 无头问卷状态机契约补德国`

- `docs/questionnaire-machine.md` 第 1–7 节追加德国（加拿大原文不改）；`docs/contracts.md` §21 追加德国一行。状态机里阻断项注释的法条定位与引擎检查项对齐。

### `7c48d622` `Test: 德国两个 App 模板的端到端测试`

### 1.1 可作范围的值与名称

`scopes(locale)` 按下表顺序给出 `{ id, label }`，名称取 `de.route.<路径>`：

| 范围值 | 中文 | English |
|---|---|---|
| `DE-R00` | 许可存续与出境（§ 51 AufenthG） | Residence title retention and absences (§ 51 AufenthG) |
| `DE-R01` | 一般定居许可（§ 9 AufenthG） | General settlement permit (§ 9 AufenthG) |
| `DE-R02` | 技术人员定居（§ 18c Abs. 1 AufenthG） | Skilled worker settlement (§ 18c Abs. 1 AufenthG) |
| `DE-R03` | 欧盟蓝卡定居（§ 18c Abs. 2 AufenthG） | EU Blue Card settlement (§ 18c Abs. 2 AufenthG) |
| `DE-R04` | 德国公民家属定居（§ 28 Abs. 2 AufenthG） | Settlement for family of a German citizen (§ 28 Abs. 2 AufenthG) |
| `DE-R05` | 难民定居 · 普通档（§ 26 Abs. 3 Sätze 1–2 AufenthG） | Refugee settlement · ordinary tier (§ 26 Abs. 3 Sätze 1–2 AufenthG) |
| `DE-R05-fast` | 难民定居 · 加速档（§ 26 Abs. 3 Sätze 3–4 AufenthG） | Refugee settlement · accelerated tier (§ 26 Abs. 3 Sätze 3–4 AufenthG) |
| `DE-R06` | 欧盟长期居留（Daueraufenthalt-EU，§§ 9a–9c AufenthG） | EU long-term resident status (Daueraufenthalt-EU, §§ 9a–9c AufenthG) |
| `DE-R07` | 一般入籍（StAG § 10） | Ordinary naturalisation (StAG § 10) |
| `DE-R08` | 德国公民配偶或登记伴侣入籍（StAG § 9） | Naturalisation of a German citizen’s spouse or registered partner (StAG § 9) |
| `DE-R09` | 辅助保护及其他人道定居（§ 26 Abs. 4 AufenthG） | Humanitarian settlement including subsidiary protection (§ 26 Abs. 4 AufenthG) |
| `DE-R10` | 企业经营者定居（§ 21 Abs. 4 AufenthG） | Entrepreneur settlement (§ 21 Abs. 4 AufenthG) |
| `DE-R11` | 在德长大的家庭居留子女定居（§ 35 AufenthG） | Settlement for a child raised in Germany (§ 35 AufenthG) |
| `DE-R12` | 技术人员定居许可持有人的配偶（§ 9 Abs. 3a AufenthG） | Spouse of a settled skilled worker (§ 9 Abs. 3a AufenthG) |
| `DE-R13` | 高资质学术人才定居（§ 18c Abs. 3 AufenthG） | Settlement for highly qualified academics (§ 18c Abs. 3 AufenthG) |
| `DE-R14` | 德国公务员定居（§ 19c Abs. 4 AufenthG） | Civil servant settlement (§ 19c Abs. 4 AufenthG) |
| `DE-R15` | 共同生活结束后的配偶定居（§ 31 Abs. 3 AufenthG） | Settlement after the marital community ends (§ 31 Abs. 3 AufenthG) |
| `DE-R16` | 家属随同入籍（StAG § 10 Abs. 2 / § 9 Abs. 1 Satz 3） | Naturalisation with a family member (StAG § 10 Abs. 2 / § 9 Abs. 1 Satz 3) |
| `DE-R17` | 裁量入籍（StAG § 8） | Discretionary naturalisation (StAG § 8) |
| `DE-R18` | 自由流动永久居住权（§ 4a FreizügG/EU） | Permanent residence under free movement law (§ 4a FreizügG/EU) |

### 1.2 两个模板、日期类型与回写

| 模板 | 范围 | 步骤与分段 |
|---|---|---|
| 定居许可 | `DE-R01`、`DE-R02`、`DE-R03`、`DE-R06`（一般、技术人员、欧盟蓝卡定居，并入欧盟长期居留） | 第 0 步（日期，不问选路径）、第 1 步（许可、出境与逐份文书）、第 2 步（四个通用条件分段）、第 3 步（R02、R03、R06 分段；R01 没有专用题）、第 5 步（费用） |
| 入籍 | `DE-R07`（一般入籍 5 年；StAG § 10 Abs. 3 的 3 年加速档已删除，引擎只按删除前提出、仍未决的旧申请处理，见参数 `turboAbolishedFrom` 与 PD-129） | 第 0、1 步，第 4 步（入籍三个分段，没有 R08、R16、R17），第 5 步 |

| 情形 | 类型 | 文案 | 回写 |
|---|---|---|---|
| R01–R08（含 R05-fast）、R15 路径 `MET`（`earliestDate` 为模拟日）或 `FUTURE` | `requirementsMet` | `de.result.earliest` | 是 |
| 上述路径给出 `timeEarliestDate`（引擎分支补上） | `timeOnly` | `country.timeDate` | 按那一天单路径重算引擎，核对本路径阻断项，有 `NOT_MET` 即否 |
| R00 的 `earliestDate`（及 `timeEarliestDate`） | `obligationMet` | `de.result.earliest`（网页对 R00 也用这个键；时间日期用 `country.timeDate`） | 否 |
| R09–R14、R16–R18 | 不给日期 | — | — |

各路径阻断项（法条与 SRC 见契约第 6 节，状态机里逐项注释）：定居路径 R01–R06、R15 都有 `DE-C06`（安全方面的拒绝理由与驱逐利益）与 `DE-C63-current`（本路径所依赖的许可仍有效）；R03 另有 `DE-C19`（决定日持蓝卡），R04 另有 `DE-C22`（与德国公民的家庭关系），R05 与 R05-fast 另有 `DE-C24-title`、`DE-C24-notice`（保护身份未被撤回、BAMF 无撤销通知），R06 另有 `DE-C27`（不属于欧盟长期居留排除的身份），R15 另有 `DE-C42-family`（共同生活已结束且原配偶持永久许可）。R07 为 `DE-C46`（只在不是外国人或无国籍人时）、`DE-C47`、`DE-C52`、`DE-C53`、`DE-C53-bar`、`DE-C63-current`；R08 另加 `DE-C56`、`DE-C57`。`DE-C46` 混有身份证明与代理（准备事项），按 `NOT_MET` 的原因判断；`DE-C06-authority` 与 `DE-C06` 同条件失败，只列后者；`DE-C21-job`、`DE-C02` 按准备事项不列。`UNKNOWN` 不阻断。

### 1.3 导出的函数与 JSON 形状

| 模块 | 导出 |
|---|---|
| `apps/web/lib/germany-machine.ts` | `germanyMachine`（契约全部函数），网页与城镇游戏用的 `germanyResult`、`classifyGermanyChecks` |
| `apps/web/lib/germany-draft.ts` | 新增 `GermanyPathwayId`、`germanyScopeRoutes`、`germanyStepErrors`、`readEarlierAnswers`、`isRecord`；`createGermanyDraft(today, scope?)` |
| `apps/web/lib/germany-rule-sets.ts` | `germanyRuleSets` |
| `apps/web/lib/machine.ts` | `FieldType` 新增 `month`；`Question` 的 `date` 新增 `alternative?`，新增 `month` 成员 |
| `@uk-immigration/engine/germany` | `evaluateGermanyFull`、`DE_FULL_ROUTES`、`DE_PROCEDURE_CHECKS`、`DE_PERMIT_KINDS`、`DE_UNLIMITED_KINDS`、`historicalResponsibilityApplies`，类型 `DeFullRequest`、`DeFullRoute`、`DePermitKind` |
| `@uk-immigration/policy-data/germany` | `germany2026_11`、`germanyFull2026_11` |

```jsonc
// createDraft({ today: '2026-12-09', scope: ['DE-R07'] })
{ "version": 1, "answerFormat": "explicit", "step": 0, "completed": false,
  "simulationDate": "2026-12-09", "routes": ["R07"], "common": {}, "settlement": {},
  "mobility": {}, "citizenship": {}, "fees": {}, "scope": ["DE-R07"] }

// 可空日期题与年月题
{ "id": "de-titles-0-validTo", "type": "date", "max": "9999-12-31",
  "alternative": { "value": "validAtSimulation", "label": "已确认有效期覆盖模拟日（无须填具体到期日）" },
  "value": "validAtSimulation", "state": "answered", "required": false, "label": "文书有效期截止日" }
{ "id": "de-route-R03-blueCard-employment-0-firstMonth", "type": "month", "value": "2025-02", … }

// 编辑动作
{ "type": "set", "id": "de-titles-0-validTo", "value": "validAtSimulation" }
{ "type": "addRow", "id": "de-common-housing-householdAges" }   // 新行为 null
{ "type": "set", "id": "de-common-housing-householdAges-0", "value": "5" }

// run 里路径的日期
{ "type": "requirementsMet", "date": "2027-05-23", "label": "预计满足评估条件的日期",
  "writeBack": true, "blockedBy": [] }
```

## 2. 怎么验证的

- 相关单测（每次提交前跑）：`pnpm --filter web exec vitest run --maxWorkers=4 test/germany test/canada-machine test/date-input-max test/compare-snapshot-compat test/task175-compat test/source-page-links` 与引擎 `test/index.test.ts`，另跑 `test/share-backup.test.tsx`、`test/game-drafts`、`test/progress-page`、`test/country-views`、`test/review129-1`，全部通过，对照快照没有变化。
- 新测试：`germany-machine.test.ts` 22 项（依赖图清单；去掉 `window`、`URL`、`URLSearchParams`、`structuredClone` 后跑各函数，含记录与组的写回和宽松恢复；新草稿与范围抛错；两个模板的步骤、分段、题目与结果裁剪及端到端；单路径范围；步骤、提示与导航；各题型、值与状态；写回位置；嵌套作废；增删行、确认没有与恢复；年月、文本、可空日期与无效编辑；校验文案中英文；规范化答案；结果的规则集、日期类型与检查项；R00 与无日期路径；宽松恢复四种状态与 `dropped`；中英文文案完整），`germany-questionnaire.test.tsx` 2 项，引擎 `index.test.ts` 1 项。
- 改坏验证：每项新测试都在故意改坏的代码上跑过并失败——引擎模块改回包入口导入；状态机改从引擎包入口导入、写回时用 `structuredClone`、锁定范围仍出选路径题、`contributionMonths` 写进 `common`、`titles` 写在草稿根、去掉嵌套作废、新许可行为空记录、数字新行为 `NaN`、文本去空格、保留因空行变空的组、日期类型改为 `filing`、R18 给日期、宽松恢复一律 `partial`、不改回未完成、不保留范围、逐份文书允许确认没有、步骤序列不按范围裁剪；草稿模块不过滤 `null` 空行、严格读取保留范围、不显示的步骤也校验、网页模块不重建草稿；问卷页原样返回时也调用 `update`、错误只按题目 ID 精确匹配。
- 新旧问卷页对照（临时测试，不提交；照任务 206 报告第 2 节）：把 `main`（`b1b63622`）的问卷页与 `evidence-fields.tsx` 放在临时目录，与新页面在 7 份草稿（新草稿、3 路径样例、全部 20 条路径并覆盖各类字段与隐藏分支、确认没有的各类列表、难民与配偶入籍分支、2 个游戏角色草稿）的全部可见步骤、中英文、有无错误（与草稿一致的校验错误）下各渲染 148 次，属性排序后逐字节相同。拦截 JSX 运行时，把全部输入框、下拉框（取它自己的选项）、勾选框（切换）与按钮的处理函数在新旧页面上逐一触发 4,464 次，按补丁合并后的草稿只有 8 次不同：年月题（蓝卡逐月就业的起止月）收到带前后空格或纯空格的文本时，旧页面原样存，新版按任务说明去掉空格。故意改坏新页面（按钮文案、写回补丁）时对照能查出差异。
- 另测"上次检查留下的错误"：错误所在的行已删掉时新旧页面相同；错误所在的题因分段顶层另一题改动而隐藏时（如 `incomeException` 改为"无"后 `fullTime` 的错误），旧页面让该折叠分段保持展开，新页面按任务说明只用可见顶层题目的 ID 前缀匹配，分段收起（见第 3 节）。
- bun 打包与结果比对：见 `0fbfbf89` 一条。
- JavaScriptCore 冒烟：用 bun 把 `germany-machine.ts` 打成 iife（与 App 构建脚本同法，24 个有输出字节的输入文件：德国引擎与参数、`dates`、`pilot`、`rule`、德国问卷词典、`i18n/machine.ts` 与本节列出的 `lib` 模块），在 macOS 自带的 `jsc --useJIT=false` 里新建定居许可模板草稿、编辑、逐步前进到完成、`run` 与本地存取往返（`intact`），全部跑通；该环境没有 `URL`、`URLSearchParams`、`structuredClone`。计时在引擎分支合入后做。
- 来源：德国结果引用的来源（SRC-100–109、SRC-150、SRC-410–439、SRC-655–658）逐条对照 `docs/SOURCES.md`，都是法令、政府指引或议会记录，没有需要登记为 `secondary` 的来源。
- 全量门禁（`7c48d622` 之后、报告提交前跑一次）：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码 0——`apps/error-report` 3 项，政策参数 69 项，引擎 7,721 项通过（1 项原本就跳过），游戏 1,632 项，网页 93 个文件 4,953 项，`node --test scripts/` 34 项；对照快照没有变化。随后 `pnpm --filter web build` 退出码 0（96 个静态页面）。

## 3. 没做或没验证的

- 第 7 节 JavaScriptCore 计时与依赖引擎分支的 `timeOnly` 测试（回写、按当日核对阻断、"当天已不阻断"的例子）没有做：引擎分支合入后补。在合入前用模拟引擎给出 `timeEarliestDate` 的临时测试核对过映射与阻断（R03 的 `DE-C19`、R05 的 `DE-C24-title`、R07/R08 的 `DE-C46`/`DE-C52`/`DE-C53`、定居路径的 `DE-C06`，以及 R15 原配偶共同生活在该日已结束时不阻断），没有提交。入籍禁止期（StAG § 35a，自 2025-12-24 起适用、10 年）在现有模拟日下不会在只按时间推算的日期前届满，"当天已不阻断"的提交测试准备改用 R15 或晚于模拟日才生效的文书。
- 没有跑 e2e（统筹跑），没有在浏览器里看页面：新旧页面 DOM 逐字节相同（上一节），视觉验收由统筹做。
- 与原页面的已知差异：
  1. 年月题去前后空格（任务说明要求），旧页面原样保存；纯空格清空。
  2. 折叠分段的展开：上次检查报错的题因同一分段里另一题的改动而隐藏时，新页面分段收起（旧页面保持展开）。只影响入籍第 4 步"家庭生计与法定例外"分段（`natLivelihood`）里随 `incomeException`、`languageException` 显示的题，按任务说明用加拿大的匹配方式，没有改。
  3. 数字列表空行在草稿里由 `NaN` 改为 `null`（存储与分享链接本来就不存空行，结果不变）。
- 文本题没有按契约表"前后空格去掉"：网页逐键写回，去空格会把词间空格吞掉（如岗位标识 "Job A"），所以德国文本按原样保存、空串清空，旧页面也是这样；契约第 4 节写明。
- 选路径的题 `required` 为 `false`（与网页不标星号一致），但校验仍要求至少选一条；App 若按 `required` 画星号，这一题不会有。
- 宽松恢复里没有版本号的旧时间线草稿换写为 `migrated`，`migrateLegacyGermanyDraft` 本来就会略去读不了的旧行或数值，没有逐项列入 `dropped`。
- R16、R17 不给日期，所以没有为它们列阻断项（任务说明里的入籍前提对 R07、R08 生效）。
- `run` 按网页口径假定草稿已通过校验：逐份文书缺少文书类别等未完成的草稿可能让引擎报错（网页只对已完成草稿计算）。
- `decodeStoredDraft` 的 `migrated` 只覆盖两道旧题与无版本的旧草稿；更早的字段改名如有遗漏，会作为不认识的键被宽松读取略去（不列入 `dropped`）。

## 4. 发现与建议（范围外，不实现）

1. 契约第 4 节的文本题约定（去前后空格）与网页逐键写回冲突：加拿大的文本题（如 NOC 代码）同样不能输入词间空格。建议契约改为"保存时去空格"或由渲染方在失焦时提交，统一各国做法。
2. 折叠分段的展开规则只看可见顶层题目，隐藏题目上的旧错误会让分段收起。可考虑网页保留"上次检查打开过的分段"状态，或由状态机在 `QuestionSection` 里给出该分段全部题目 ID 前缀。
3. `run` 对没有路径的草稿仍让引擎评估全部 20 条路径再过滤（为与网页的 `germanyResult` 共用一份评估）；App 草稿都锁定范围，影响不大。
4. 状态机经 `source-link.ts` 带上全部国家的来源表（`sources.ts`、`source-pages.ts`），与加拿大相同，单国打包还能再瘦身（任务 206 报告第 4 节第 2 条）。
5. `de.error.months` 在全站词典里没有被引用，可以清理。
6. 未完成的草稿里逐份文书没有文书类别时，`run` 会在引擎里抛错（`titleChecks` 按类别取名称；JavaScriptCore 里复现过，校验先报该题必填）。App 只在 `advance` 完成后调用 `run` 就不会遇到；也可以让引擎跳过没有类别的文书。
