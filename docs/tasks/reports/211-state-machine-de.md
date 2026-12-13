# 任务 211 · 德国迁入无头问卷状态机，网页问卷页改用状态机

德国整份问卷（20 条路径）迁入任务 206 定下的无头问卷状态机契约，网页 `/germany/simulate` 改为按状态机渲染，问卷逻辑只剩一份；iOS App 可以把状态机打包进 JavaScriptCore，为"定居许可""入籍"各建一个旅程模板。网页现有行为不变（见第 2 节的新旧页面对照）。没有改政策数字与引擎结论，没有新增 SRC 或 PD 编号。契约见 [docs/questionnaire-machine.md](../../questionnaire-machine.md)。

任务分两部分并行：引擎给德国路径补"仅按时间条件"的 `timeStatus`/`timeEarliestDate`（代号 engine，`635eaa0d`、`2c354b6e`，统筹以 `6cb17de0` 合入）；状态机、网页与文档（代号 machine，其余提交）。合入后补做了依赖引擎的 `timeOnly` 测试与 JavaScriptCore 计时，并按统筹验收修了两处（`run` 对未完成草稿不抛错、折叠分段的展开与原页面一致）。引擎第二轮由统筹以 `df6b2b19` 合入；状态机与网页部分经只读审核 review211-machine-1 后修了四处（第 1.5 节）。

## 1. 做了什么

### `0fbfbf89` `Feat: 引擎与政策参数提供德国子路径导出`

- 新增 `@uk-immigration/engine/germany`（新入口 `packages/engine/src/germany-index.ts`，导出 `evaluateGermanyFull`、`DE_FULL_ROUTES`、`DE_PROCEDURE_CHECKS`、`DE_PERMIT_KINDS`、`DE_UNLIMITED_KINDS`、`historicalResponsibilityApplies` 与类型 `DeFullRequest`、`DeFullRoute`、`DePermitKind`）与 `@uk-immigration/policy-data/germany`（`parameters/germany-2026-11.ts`）。
- 德国引擎 7 个模块（`germany.ts`、`germany-full*.ts`、`germany-settlement.ts`、`germany-mobility.ts`、`germany-citizenship.ts`、`germany-fees.ts`）的参数改从子路径导入，只改导入行；包入口 `src/index.ts` 的导出不变。
- `packages/engine/test/index.test.ts` 追加德国的打包范围测试：以 `/germany` 入口沿值导入只到达德国引擎、德国参数与 `dates`、`pilot`、`rule`，且与包入口导出的是同一函数。
- bun 单国打包（与 App 构建脚本相同：`bun build <入口> --format=iife --target=browser --metafile`）：入口只导入 `evaluateGermanyFull`。经包入口 158 个输入文件（128 个有输出字节）、1.19 MB；经 `/germany` 子路径 14 个（入口、`germany-index.ts`、德国引擎 8 个模块、`dates`、`pilot`、`rule`、德国参数）、249 KB。5 个请求（3 路径的样例、全部路径、8 条定居与自由流动路径加出境、空请求、R04 与 R09–R17）在改动前的包入口打包、改动后的包入口打包与子路径打包下的结果逐字节相同。

### `635eaa0d` `Feat: 德国引擎给出仅按时间条件的状态与日期`（engine）

- `packages/engine/src/germany-full.ts`：`evaluateGermanyFull` 先算出时间条件（本路径 `timing` 里的时间规则，以及累计月数：R01 的 `DE-C05`、R02 的 `DE-C17`、R03 的 `DE-C19-months`）。这些检查项在模拟日都满足给 `MET`（不带日期）；否则有晚于模拟日的日期给 `FUTURE`，日期即原有的 `date`（时间规则或月数待确认时没有）。只在路径状态不是 `MET`、`NOT_APPLICABLE`，且时间条件的状态或日期与路径不同时给出 `timeStatus`/`timeEarliestDate`，与加拿大 `timeDiffers` 同一口径。R00 与没有时间规则的路径不给。`timeCheck` 多返回一个 `due`，只用于 R07：覆盖规则判为未满足时带出，文书待核时不带出。
- `packages/engine/src/germany-citizenship.ts`：`citizenshipTimeOverride` 里 R07 的满期日抽成导出函数 `naturalisationDue(req)`（计入起点加 5 年，StAG § 10 Abs. 1 Satz 1，SRC-101），原判断不变。
- 新增 `packages/engine/test/germany-time-only.test.ts`（41 项）。不改任何路径的 `status`、`earliestDate`、`summary`、检查项与文字，不改政策参数；没有新增 SRC 或 PD。

| 路径 | 时间条件检查项 | 日期从哪里来 | 状态取值 |
|---|---|---|---|
| R01 | `DE-C13`（§ 9 Abs. 2 Nr. 1, Abs. 4）＋ `DE-C05` 养老月数 | 试点 `date`（年限与按月累计的月数中较晚的一天）；`DE-C05` 待确认时无日期 | MET / FUTURE |
| R02 | `DE-C15-time`（§ 18c Abs. 1）＋ `DE-C17` | 试点 `date`；`DE-C17` 待确认时无日期 | MET / FUTURE；changed 时不给 |
| R03 | `DE-C19-time`（§ 18c Abs. 2）＋ `DE-C19-months` | 试点 `date`；`DE-C19-months` 待确认时无日期 | MET / FUTURE；changed 时只给 MET |
| R04 | `DE-C22-time`（§ 28 Abs. 2） | 试点 `date` | MET / FUTURE |
| R05、R05-fast | `DE-C25-time`、`DE-C26-time`（§ 26 Abs. 3） | 试点 `date` | MET / FUTURE |
| R06 | `DE-C28`（§§ 9a, 9b） | 试点 `date` | MET / FUTURE；填了欧盟流动时只给 MET |
| R07 | `DE-C55`（StAG §§ 10, 12b） | 试点 `date`；覆盖规则判"已确认的计入起点尚未满 5 年"时用 `naturalisationDue` | MET / FUTURE |
| R08 | `DE-C56-time`（居住年限加婚姻年限） | 试点 `date` | MET / FUTURE；changed 时只给 MET |
| R15 | `DE-C42-time`（§§ 9, 31 Abs. 3） | 试点 `date` | MET / FUTURE |
| R00、R09–R14、R16–R18 | — | 不给 | — |

`changed` 各情形：

1. R02 改革生效前（模拟日早于 `skilledCurrentFrom`）：时间规则为 UNKNOWN，不给（旧版 § 18c 的期间引擎不计算）。
2. R02 德国培训未答、两种读法不一致：没有确定日期，不给。
3. R03 决定日持卡已核定且与试点判断不同：持卡且月数满足给 MET；持卡但月数不足不给（试点按许可记录判断持卡、推算月数，与核定结果对不上）；不持卡时路径本身 NOT_MET，不给；持卡待定不给。
4. R06 欧盟流动（`mobilityTime`）：境内计时或流动计时任一满足给 MET；都不满足时不给（流动计时只判断模拟日，算不出最早日期）。
5. R07 `citizenshipTimeOverride`：已确认计入起点满 5 年给 MET；不满 5 年且覆盖规则判为未满足（没有许可时间线，或文书冲突使试点结果作废）给 FUTURE，日期为 `naturalisationDue`；有许可时间线时交回试点，按试点日期给；模拟日早于 5 年制施行日、旧加速申请待决或在取消日之前（PD-129）、瑞士或永久居住权且没有确认起点时不给。
6. R08 `citizenshipTimeOverride`（已确认计入起点、配偶婚姻年限、公共利益缩短、婚姻已结束）：覆盖规则只回答模拟日当天，引擎没有算出日期；满足时给 MET，否则不给。
7. 文书冲突（`conflict`）：时间规则为 UNKNOWN（PD-353），不给；R07 有确认起点时按第 5 条，R08 按第 6 条只给 MET，R06 欧盟流动满足时给 MET。
8. 待核文书（`needsDocument`）：不给，包括 R07 覆盖规则已算出满期日的情形。

### `2c354b6e` `Test: 更新德国草稿的来源链接基线`（engine）

- `apps/web/test/__snapshots__/source-page-links.test.ts.snap` 只有 `baseline de / old draft and share assessment / de` 一条变化（saved、shared、legacyComparison 中英文共 6 个哈希）：该草稿的 R03 多了 `timeStatus: 'FUTURE'`、`timeEarliestDate: '2027-05-01'`。去掉这两个字段重算与原快照一致；其余快照（compare-snapshot-compat、引擎 bilingual、游戏内容包、希腊、美国）无变化。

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
- `machine.ts` 增量扩展：新类型 `month`；`date` 的可选 `alternative`（可空日期；合入澳大利亚后统一为 main 上的 `alternatives` 数组，德国只给一个选项）；列表行可为 `number`、`choice`。加拿大不受影响。
- 状态机要用的 `de.error.*`（6 个）与 `de.result.earliest` 移到 `germany-form.ts`，全站词典的键与文案不变。
- 新测试文件 `apps/web/test/germany-machine.test.ts`。

### `282173df` `Refactor: 网页德国模块改用状态机`

- `germanyModule` 新建草稿调用 `germanyMachine.createDraft`，`run` 用 `germanyResult`；`validateStep`、`activeAnswers`、`decodeDraft`、`restoreStoredDraft`、`storedAnswers` 行为不变。城镇游戏改从 `germany-machine.ts` 取 `classifyGermanyChecks`。

### `297f8edd` `Refactor: 德国问卷页改用状态机渲染`

- `app/germany/simulate/page.tsx` 按 `steps` 与 `getQuestions` 渲染，编辑都交给 `applyEdit`（原样返回草稿时不调用 `update`）；折叠分段按分段顶层题目 ID 前缀匹配错误，有错误时展开（照加拿大 `1268a06e`；第二轮改为连隐藏的题一起匹配，见 `e0f8159b`）。
- 新渲染组件 `app/germany/simulate/fields.tsx` 沿用原页面的 DOM；删去 `evidence-fields.tsx`。
- `germany.test.tsx` 的历史责任声明测试原用已删除的 `EvidenceFields`，改为按问卷页第 4 步渲染并取该题的提示段落，三条断言不变。新增 `apps/web/test/germany-questionnaire.test.tsx`。

### `b944ae96` `Docs: 无头问卷状态机契约补德国`

- `docs/questionnaire-machine.md` 第 1–7 节追加德国（加拿大原文不改）；`docs/contracts.md` §21 追加德国一行。状态机里阻断项注释的法条定位与引擎检查项对齐。

### `7c48d622` `Test: 德国两个 App 模板的端到端测试`

### `0248a385` `Docs: 任务 211 状态机与网页部分报告`（第一轮报告，本报告取代）

### `6cb17de0` `Merge: 合入任务 211 引擎分支`（统筹）

### `7461b066` `Test: 德国状态机只按时间条件日期的回写与按当日核对的阻断`

- 合入后样例草稿的 R07 给出只按时间条件的日期 2027-05-23（2022-05-23 首次入境加 5 年，StAG § 10 Abs. 1 Satz 1），原期望"没有日期"改为 `timeOnly`、可回写。
- 两个模板各给出 `timeOnly`（下表），排除事由与安全拒绝理由阻断回写，`DE-C46` 只在不是外国人时阻断。

### `bff36032` `Fix: 德国状态机评估未完成的草稿时不抛错`

- 统筹复现：`createDraft({ scope: ['DE-R00'] })` 后 `addRow de-titles` 再 `run`，引擎在按文书类别取名称时抛错。临时模糊测试（不提交）从全部路径、两个模板和一份各列表都有行的草稿出发，逐个施加 `applyEdit` 能做的编辑（加行、删行、确认没有、清空、各选项、无效日期与年月、负数与小数；加行后再改行内各题）：修前 197,072 次 `run` 有 9 种抛错——没有类别的文书、没有起始日的第二张许可（排序）、空出境行、读不出的日期（含清空的模拟日期）、罚金缺日额、混合刑缺日额、欧盟流动与自由流动期间缺起始日、首次技术人员许可缺申请日。
- 修法只在状态机：`run` 先按 `germanyStepErrors` 找出各可见步骤会拒收的答案，把它所在的整条顶层答案（整个列表或组）略去再评估，列表或组按未答处理；模拟日期读不出时按 `today`。已完成的草稿没有这样的答案，请求与网页的 `germanyResult` 相同，网页结果与快照不变（网页不走这条路）。修后同一模糊测试扩到 264,312 次 `run`，无抛错。
- 原"当天已不阻断"的例子（R15 共同生活在模拟日之后才结束）在问卷里会报"已发生事项晚于模拟日"，按校验略去后不成立，改为晚于模拟日才生效的蓝卡（R03）。

### `e0f8159b` `Fix: 德国问卷页折叠分段按全部顶层题目匹配错误，与原页面一致`

- 状态机另导出 `germanySectionQuestionIds(draft, step)`（不属于契约，App 可以不理会），给出各分段顶层全部题目的 ID（含隐藏的）；问卷页按它匹配上次检查的错误。改答案把报错的题隐藏后分段不再收起，与原页面一致。

### `273b8cc5` `Docs: 任务 211 报告（并入引擎部分与第二轮）`

### `927bff02` `Fix: R07 满期日遇计划中超过 § 12b 上限的出境时不给`（engine 第二轮）

- `packages/engine/src/germany-full.ts`：R07 按已确认计入起点给出的满期日（覆盖规则判为未满足、时间线没跑或因文书冲突作废时的 `due`）要看计划中的出境——晚于模拟日、在满期日之前出发、超过 StAG § 12b Abs. 1 Satz 1 出境上限（参数 `naturalisationAbsenceMonths`）的出境会中断惯常居住，这时不给日期；短于上限的、满期日当天或之后出发的、模拟日之前的出境不影响。模拟日的判断不变。
- 测试：审核复现的两例（瑞士权利只填出境、保留文书后有确认起点），计划中 8 个月出境不给日期、2 个月不变，满期日当天出发与模拟日前的出境不影响。

### `59468c14` `Fix: 给出时间条件日期时附推算前提，未答问题按较长期限推算时写明`（engine 第二轮）

- 给出 `timeEarliestDate` 时，路径 `assumptions` 附上这个日期依据的推算前提，与路径 FUTURE 时相同（时间线的 `assumptions`、R03 按月填报就业一句）；R07 由已确认计入起点算出的满期日附一句依据（StAG § 10 Abs. 1 Satz 1、§ 12b Abs. 1 Satz 1）；只按时间条件"已满足"（无日期）时不附。
- R02 未答"在德完成培训"（AufenthG § 18c Abs. 1 Satz 2）、R03 蓝卡档位未定或没有 B1 证明（§ 18c Abs. 2 Satz 3）而给出日期时，加一句日期按较长期限推算、回答后可能提前（期限取参数 `skilledYears`、`skilledContributionMonths`、`skilledTrainedYears`、`skilledTrainedContributionMonths`、`blueCardMonths`、`blueCardB1Months`）；`germany-mobility.ts` 的 `blueTier` 改为导出。路径 FUTURE 时 `assumptions` 一般不变；R02 未答"在德完成培训"或 R03 蓝卡档位未定（见下一条）时，路径 FUTURE 也与给出 `timeOnly` 日期时一样附上这句按较长期限推算的说明。

### `bb7a357b` `Fix: 蓝卡档位未定时只在就业月数决定日期时写明较长期限`（engine 第二轮）

- R03 蓝卡档位未定时，"按较长期限推算"一句只在就业月数还不够（`DE-C19-months` 为 `NOT_MET`，日期由月数决定）时附上；月数在两档都已足够、日期由将来生效的蓝卡决定时不附。R02 不变。

### `2d6d2266` `Test: 时间条件性质测试扩到多张许可、空档与出境`（engine 第二轮）

- 性质测试的生成器扩到每条路径 12 组：起点到模拟日分成至多三张许可、部分之间有空档，加一次过去的短途出境与一次至多十个月的计划出境，R02 随机不答或答"在德完成培训"，R03 随机不定蓝卡档位；另断言其他条件未满足或待确认时的 `assumptions` 与其他条件都满足时相同。

### `66fcdda3` `Test: 更新德国草稿的来源链接基线`（engine 第二轮）

- `source-page-links` 快照只有 `baseline de / old draft and share assessment / de` 一条变化（6 个哈希）：该草稿 R03（时间条件 2027-05-01）附上时间线的推算前提，R07 不变；其他快照无变化。

### `df6b2b19` `Merge: 合入任务 211 引擎分支第二轮（R07 满期日看计划出境、日期附推算前提）`（统筹）

### `f24a1609` `Docs: 任务 211 暂停，报告写明当前进度与下一步`

### `cdcafab1` `Merge: 合入 main（任务 215 英国 HC 791、任务 216 新西兰 RV2.5）`（统筹）

- `pnpm baselines:update` 退出码 0，基线没有变化。

### `87daf568` `Fix: 模拟日之后才生效、没有核查记录的许可在按日核对时按待确认处理`

- 状态机按某一天核对阻断项时，模拟日之后才生效、`titles` 里又没有种类与生效日都相同的一行的许可，补一条只含 `{kind, from}` 的占位核查：文书按模拟日核查，那一天还没拿到的文书没有核查答案，`DE-C63-current`（R03 还有 `DE-C19`）得到 `UNKNOWN`，不阻断；许可本身的到期日与续期照常并入。只改状态机，不改引擎。

### `558aef8c` `Fix: 路径 FUTURE 的满足日期也按那一天核对阻断项`

- 路径 FUTURE 时其他条件是按模拟日评估的，`requirementsMet` 日期也用同一个 `blockersOn` 按那一天核对；MET 的日期就是模拟日，不重算。

### `0bd5fa78` `Fix: 未完成的德国草稿不给可回写的日期`

- 草稿有任一可见步骤过不了校验时，所有日期 `writeBack: false`，`blockedBy` 照常列出；完成的草稿不变。契约第 6 节写明。

### `9174ffa8` `Fix: 德国规范化答案略去空的组，存取往返后不变`

- `activeAnswers` 的规范化把空的组（五段之下、不是列表行的对象）一律按未答略去；五段与列表行照旧保留。

### 本轮报告与契约的提交 `Docs: 任务 211 审核修正后的契约与报告`

### `87f4ff2a` `Test: 德国 e2e 结果页断言计入一般入籍的仅按时间条件日期（任务 211）`

- 见第 5 节。

### `3bcd1e64` `Docs: 任务 211 报告补门禁、e2e 与浏览器抽看结果`

### `fcd0aaad` `Merge: 合入 main（任务 217 来源复查）`

### `d22aecad` `Fix: 德国按日核对的占位核查不覆盖将来许可已有的核查行与空列表`

- `blockersOn` 只在 `titles` 非空时追加占位核查：`titles: []` 照引擎原义按没有文书核查。`titles` 里已有同种类、没填 `from`、又没匹配到模拟日许可（模拟日已生效、没被带同一生效日的行认领的同种类许可）的一行时，这一行就是将来许可的核查，不为该种类补占位行，由引擎照原样用这一行核查。契约第 6 节同步写明。

### `f6f6197f` `Fix: R07 满期日也排查模拟日当天出发与跨模拟日进行中的超限出境`（engine）

- R07 按已确认计入起点给出满期日时，出境排查从"模拟日之后出发"改为"返回日晚于模拟日"：模拟日当天出发、出发早于模拟日而返回晚于模拟日的出境也算；在满期日之前出发、返回日晚于出发日加 § 12b Abs. 1 Satz 1 StAG 上限月数（`naturalisationAbsenceMonths`）的，不给日期。判定口径不变，不改别的输出。

### `07eaa42d` `Fix: 德国宽松读取把选项列表里的 null 行列入丢弃的答案`

- `cleanField` 跳过 `null` 而不记入 `dropped` 只限 `number-list`、`integer-list`（草稿里数字列表的空行是 `null`；存储时这些空行不存，只有内存草稿、隐藏步骤残留或旧版 `NaN` 序列化后才会读到）；`choice-list` 的 `null` 行按题目 ID（`<题目>-<行号>`）列入 `dropped`。

### 本轮报告与契约的提交 `Docs: 任务 211 报告记 agy 正式审核的处理`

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
| R01–R08（含 R05-fast）、R15 路径 `MET`（`earliestDate` 为模拟日）或 `FUTURE` | `requirementsMet` | `de.result.earliest` | `MET` 是；`FUTURE` 按那一天单路径重算引擎，核对本路径阻断项，有 `NOT_MET` 即否 |
| 上述路径给出 `timeEarliestDate`（其他条件未满足或待确认） | `timeOnly` | `country.timeDate` | 按那一天单路径重算引擎，核对本路径阻断项，有 `NOT_MET` 即否 |
| 时间条件在模拟日已满足（`timeStatus: 'MET'`，引擎不给日期） | 不给日期，只给 `timeStatus` | — | — |
| R00 的 `earliestDate` | `obligationMet` | `de.result.earliest`（网页对 R00 也用这个键） | 否 |
| R09–R14、R16–R18 | 不给日期 | — | — |

测试里的实例（模拟日 2026-11-23，首次入境 2023-01-02，持技术人员许可，其他条件待确认）：

| 模板 | 路径 | 状态 | 日期 | 回写 |
|---|---|---|---|---|
| 定居许可 | R01 | NOT_MET，`timeStatus` FUTURE | `timeOnly` 2028-01-23（5 年为 2028-01-02，养老缴费还差 14 个月） | 是 |
| 定居许可 | R02 | UNKNOWN，`timeStatus` MET | — | — |
| 定居许可 | R06 | NOT_MET，`timeStatus` FUTURE | `timeOnly` 2028-01-02 | 是；有安全拒绝理由时否，`blockedBy: ['DE-C06']` |
| 入籍 | R07 | NOT_MET，`timeStatus` FUTURE | `timeOnly` 2028-01-02 | 是；StAG § 11 排除时否，`blockedBy: ['DE-C53']`；不是外国人时 `['DE-C46']` |
| — | R03（蓝卡 2027-01-04 才生效，0 个月蓝卡就业） | NOT_MET（模拟日 `DE-C19` 不满足） | `timeOnly` 2029-04-04（生效后 27 个月） | 是：那一天已持卡，不阻断 |

各路径阻断项（法条与 SRC 见契约第 6 节，状态机里逐项注释）：定居路径 R01–R06、R15 都有 `DE-C06`（安全方面的拒绝理由与驱逐利益）与 `DE-C63-current`（本路径所依赖的许可仍有效）；R03 另有 `DE-C19`（决定日持蓝卡），R04 另有 `DE-C22`（与德国公民的家庭关系），R05 与 R05-fast 另有 `DE-C24-title`、`DE-C24-notice`（保护身份未被撤回、BAMF 无撤销通知），R06 另有 `DE-C27`（不属于欧盟长期居留排除的身份），R15 另有 `DE-C42-family`（共同生活已结束且原配偶持永久许可）。R07 为 `DE-C46`（只在不是外国人或无国籍人时）、`DE-C47`、`DE-C52`、`DE-C53`、`DE-C53-bar`、`DE-C63-current`；R08 另加 `DE-C56`、`DE-C57`。`DE-C46` 混有身份证明与代理（准备事项），按 `NOT_MET` 的原因判断；`DE-C06-authority` 与 `DE-C06` 同条件失败，只列后者；`DE-C21-job`、`DE-C02` 按准备事项不列。`UNKNOWN` 不阻断。按那一天核对时，模拟日之后才生效、`titles` 里没有核查记录的许可按待确认处理（`87daf568`）。草稿有任一可见步骤过不了校验时，所有日期都不可回写（`0bd5fa78`）。

### 1.3 导出的函数与 JSON 形状

| 模块 | 导出 |
|---|---|
| `apps/web/lib/germany-machine.ts` | `germanyMachine`（契约全部函数），网页与城镇游戏用的 `germanyResult`、`classifyGermanyChecks`，问卷页用的 `germanySectionQuestionIds(draft, step)`（各分段顶层全部题目的 ID，不属于契约） |
| `apps/web/lib/germany-draft.ts` | 新增 `GermanyPathwayId`、`germanyScopeRoutes`、`germanyStepErrors`、`readEarlierAnswers`、`isRecord`；`createGermanyDraft(today, scope?)` |
| `apps/web/lib/germany-rule-sets.ts` | `germanyRuleSets` |
| `apps/web/lib/machine.ts` | `FieldType` 新增 `month`；`Question` 的 `date` 用 `alternatives?`（澳大利亚加入 main 的形状；德国原为 `alternative?`，合入后统一），新增 `month` 成员 |
| `@uk-immigration/engine/germany` | `evaluateGermanyFull`、`DE_FULL_ROUTES`、`DE_PROCEDURE_CHECKS`、`DE_PERMIT_KINDS`、`DE_UNLIMITED_KINDS`、`historicalResponsibilityApplies`，类型 `DeFullRequest`、`DeFullRoute`、`DePermitKind` |
| `@uk-immigration/policy-data/germany` | `germany2026_11`、`germanyFull2026_11` |

```jsonc
// createDraft({ today: '2026-12-09', scope: ['DE-R07'] })
{ "version": 1, "answerFormat": "explicit", "step": 0, "completed": false,
  "simulationDate": "2026-12-09", "routes": ["R07"], "common": {}, "settlement": {},
  "mobility": {}, "citizenship": {}, "fees": {}, "scope": ["DE-R07"] }

// activeAnswers：展开的草稿答案，含 routes、simulationDate，不含 scope（与加拿大的 { answers, goals, simulationDate } 不同）
{ "citizenship": {}, "common": {}, "fees": {}, "mobility": {}, "routes": ["R07"],
  "settlement": {}, "simulationDate": "2026-12-09" }

// 可空日期题与年月题
{ "id": "de-titles-0-validTo", "type": "date", "max": "9999-12-31",
  "alternatives": [{ "value": "validAtSimulation", "label": "已确认有效期覆盖模拟日（无须填具体到期日）" }],
  "value": "validAtSimulation", "state": "answered", "required": false, "label": "文书有效期截止日" }
{ "id": "de-route-R03-blueCard-employment-0-firstMonth", "type": "month", "value": "2025-02", … }

// 编辑动作
{ "type": "set", "id": "de-titles-0-validTo", "value": "validAtSimulation" }
{ "type": "addRow", "id": "de-common-housing-householdAges" }   // 新行为 null
{ "type": "set", "id": "de-common-housing-householdAges-0", "value": "5" }

// run 里路径的日期
{ "type": "requirementsMet", "date": "2027-05-23", "label": "预计满足评估条件的日期",
  "writeBack": true, "blockedBy": [] }
{ "type": "timeOnly", "date": "2028-01-02", "label": "仅按时间条件推算的日期",
  "writeBack": false, "blockedBy": ["DE-C53"] }
```

### 1.4 JavaScriptCore 计时

用 bun 把 `germany-machine.ts` 打成 iife（与 App 构建脚本相同：`bun build <入口> --format=iife --target=browser`，24 个有输出字节的输入文件，596 KB），入口把状态机挂到全局，另一个脚本计时；在 macOS 27.2.1 自带的 `/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc --useJIT=false` 里运行（Apple M5 Pro，机器上同时有其他会话，负载约 2），`preciseTime()` 计时，每项连续 7 次取中位数。草稿取记录最长的一份：构造的长时间线（8.9 KB：自 2023-06 起 1 张求职许可、2 次蓝卡续期与 1 张无期限蓝卡，40 次出境，1 份逐份文书核查含 12 次出境与 3 段离开申根区间，36 行逐月蓝卡工资，家庭成员与住房），分别锁定为两个模板的范围；两个游戏角色草稿（各约 1.7 KB）作对照。

| 项目 | 草稿 | 关 JIT 中位数 | 开 JIT 参考 |
|---|---|---|---|
| 最重的取题：第 3 步 `getQuestions`（487 题） | 定居长时间线 | 0.5 ms | 0.2 ms |
| 第 1 步 `getQuestions`（329 题） | 定居长时间线 | 0.4 ms | 0.1 ms |
| 编辑：逐份文书第 9 次出境第 1 段离开申根区间的起始日 `de-titles-0-trips-8-outsideArea-0-from` | 定居长时间线 | 0.8 ms | 0.3 ms |
| 编辑：第 36 行蓝卡工资 `de-route-R03-blueCard-employment-35-countableAnnualGross` | 定居长时间线 | 0.8 ms | 0.2 ms |
| 定居模板 `run`（R01 `timeOnly` 2028-07-23、R06 `timeOnly` 2029-11-16，各按当日单路径重算一次） | 定居长时间线 | 199.4 ms | 56.1 ms |
| 入籍模板 `run`（R07 `timeOnly` 2028-06-01，按当日重算一次） | 入籍长时间线 | 62.8 ms | 17.1 ms |
| `run`（R03 `timeOnly`、R07） | 游戏角色 bluecard | 138.2 ms | 41.9 ms |
| `run`（R04、R08 各 `timeOnly`） | 游戏角色 spouse | 152.6 ms | 41.6 ms |

取题与编辑都在 1 ms 内；`run` 在关 JIT 时为 0.06–0.2 秒，主要花在引擎评估与按日重算上（每个 `timeOnly` 日期多一次单路径评估）。

### 1.5 审核修正（review211-machine-1）

状态机与网页部分的只读审核 review211-machine-1 列出 1 条问题（P1）与若干风险和文档意见，逐条处理如下。

| 审核意见（要点） | 处理 |
|---|---|
| 问题（P1）：按某一天单路径重算时，当前许可换成以后才生效、种类不同的许可，`titles` 里没有这一种类，引擎得到 false，`DE-C63-current`（R03 还有 `DE-C19`）误判阻断。复现：定居模板，模拟日 2026-11-23，首次入境 2023-01-02，技术人员许可 2023-01-02、蓝卡 2027-06-01，`titles` 只有技术人员一行（`validTo: null`）→ R01 2028-01-23、R03 2029-09-01、R06 2028-01-02 都不可回写，去掉 `titles` 后可回写；入籍模板 R07 的 `titles` 行带生效日时同样 | `87daf568`：为这类许可补只含 `{kind, from}` 的占位核查，得到待确认，只有那一天当前文书真的失效才阻断；只改状态机。回归含两例；为蓝卡单填一行且有其他失效事由时仍阻断 |
| 路径 FUTURE 的 `requirementsMet` 只按模拟日判断，那一天可能已有结构性障碍：R04 父母一方、德国孩子 2009-03-01 出生、家庭团聚许可 2024-06-01 起，日期 2027-06-01 可回写，但那一天孩子已满 18 岁，`DE-C22` 为 `NOT_MET`；R08 的 `DE-C57` 同理 | `558aef8c`：FUTURE 时同样按那一天核对，MET 不重算。R04 回归（孩子 2012-03-01 出生时仍可回写）。R08：引擎对已终结的关系不推算日期（`citizenshipTimeOverride` 给出布尔值，路径不会是 FUTURE），关系存续时 `DE-C57` 恒为满足，构造不出回归，代码对 R08 一样生效 |
| 未完成的草稿略去会被拒收的整条答案，结构性 `NOT_MET` 可能变成 `UNKNOWN` 而放行回写（R07 `titles` 一行 `noOtherLossEvent: false` 被阻断，再加一行没选种类的文书后同一日期可回写） | `0bd5fa78`：任一可见步骤过不了校验时所有日期不可回写，`blockedBy` 照常列出；契约第 6 节写明 |
| `activeAnswers` 存取往返后改变：组里加一行空的数字行后 encode 再 decode，`common.housing` 从没有变成 `{}` | `9174ffa8`：查明往返前这些组因空行被规范化略去；往返时存储不存空行、待答的是否题写 `null`，读回只剩待答题的组时，宽松读取读成 `{}`，严格读取对普通组略去，但对 `mobility` 下直接读取的 `freedom`（R18）读回 `{}`。规范化答案改为空的组一律略去（五段与列表行保留）；回归含宽松读取（已完成但缺首次入境日的草稿改回未完成）与 R18 严格读取 |
| 文档：契约写明德国 `activeAnswers` 的形状、FUTURE 日期也按当天核对、未完成草稿不可回写；报告补写引擎第二轮各提交、导出表补 `germanySectionQuestionIds`、已知限制补宽松恢复两点 | 本轮文档提交：契约第 3、6 节；本报告第 1、1.2、1.3、3、4、5 节 |
| 建议 3：用户按问卷填了许可的实际到期日（即使已申请续期）时，R01、R03、R06、R07 多半没有只按时间条件的日期 | 不实现，记入第 4 节第 9 条 |

### 1.6 审核修正（review211-agy-1）

agy（Gemini）正式只读审核 review211-agy-1 结论"通过"，没有问题，列出 6 条风险与 3 条建议，逐条处理如下。

| 审核意见（要点） | 处理 |
|---|---|
| 风险 1：R02 的 `DE-C15`（§ 18 Abs. 3 AufenthG 的 Fachkraft 资格）不是阻断项，无学位凭 IT 经验的蓝卡（§ 18g Abs. 2）持有人在定居模板答"否"时，`timeOnly` 日期仍可回写 | 不修：这一题同时涵盖尚未取得认可的准备情形，属口径选择；记入第 3 节 |
| 风险 2 / 建议 1：将来许可的核查行没填 `from` 时，占位行抢先匹配那份许可，`noOtherLossEvent: false` 不再阻断；`titles: []` 也被占位行冲成 `UNKNOWN` | `d22aecad`：`titles` 非空才补占位行；已有同种类、没填 `from`、没匹配到模拟日许可的行时不为该种类补。回归：这样的一行写 `noOtherLossEvent: false` 时 R07 仍被 `DE-C63-current` 阻断，`titles: []` 加将来蓝卡同样阻断，原 P1 两例仍不阻断 |
| 风险 3：`citizenship.currentTitle`、`settlement.euExcludedStatus` 是模拟日的静态答案，按满期日重算时不随将来许可切换 | 不修，记入第 3 节 |
| 风险 4 第一点：R07 满期日只排查模拟日之后出发的超限出境 | `f6f6197f`：也算模拟日当天出发与跨模拟日进行中的出境。回归：两例超过 6 个月的不给日期，跨模拟日 4 个月的仍给 |
| 风险 4 第二点：文书冲突且当前许可早于满期日到期时引擎仍给 `due` | 不修：状态机以 `DE-C63-current` 阻断这一天回写；记入第 3 节 |
| 风险 5 第一点 / 建议 2：`choice-list` 里的 `null` 行被静默丢弃，不列入 `dropped` | `07eaa42d`：只有数字列表跳过 `null` 不记；回归含选项列表与数字列表各一行 `null` |
| 风险 5 第二点：严格读取只校验可见步骤，无范围草稿隐藏步骤里的非法选项保留为 `intact` | 不修，记入第 3 节 |
| 风险 6 / 建议 3：报告写"路径 FUTURE 时原有的 `assumptions` 不变"，实际 R02、R03 未答时也附较长期限的说明 | 本轮文档提交改写第 1 节 `59468c14` 一条的措辞 |

## 2. 怎么验证的

### 引擎部分（engine）

- `germany-time-only.test.ts` 41 项：10 条范围内路径各一例其他条件未满足或待确认时给 FUTURE 与日期、其他条件都满足时路径 FUTURE 不给；养老月数投影的日期；各路径模拟日已满足而路径 NOT_MET/UNKNOWN 时给 MET；月数未填（R01、R02、R03）不给；NOT_APPLICABLE、R00、无时间规则的路径不给；各 `changed` 情形；中英文相同；按种子生成的性质测试（每条路径 10 组输入 ×"其他条件未满足""待确认"两种；把其他条件改为满足后，路径 FUTURE 时原 `timeEarliestDate` 等于 `earliestDate`，路径 MET 时原为 MET，其余不给）。
- 改坏验证：去掉输出、`needsDocument` 守卫、R07 changed 日期、R00 排除、无时间规则排除、MET/NOT_APPLICABLE 排除、changed 改用试点日期，各有测试失败。
- 引擎 79 个文件 7,761 项通过；`pnpm -r typecheck`、`pnpm -r lint` 退出码 0。

### 状态机与网页部分（machine）

- 相关单测（每次提交前跑）：`pnpm --filter web exec vitest run --maxWorkers=4 test/germany test/canada-machine test/date-input-max test/compare-snapshot-compat test/task175-compat test/source-page-links` 与引擎 `test/index.test.ts`，另跑 `test/share-backup.test.tsx`、`test/game-drafts`、`test/progress-page`、`test/country-views`、`test/review129-1`，全部通过。
- 新测试：`germany-machine.test.ts` 26 项（依赖图清单；去掉 `window`、`URL`、`URLSearchParams`、`structuredClone` 后跑各函数；新草稿与范围抛错；两个模板的步骤、分段、题目与结果裁剪及端到端；单路径范围；步骤、提示与导航；各题型、值与状态；写回位置；嵌套作废；增删行、确认没有与恢复；年月、文本、可空日期与无效编辑；校验文案中英文；规范化答案；结果的规则集、日期类型与检查项；两个模板的 `timeOnly`；阻断回写与 `blockedBy`；"模拟日阻断、那一天不阻断"；未完成草稿不抛错；R00 与无日期路径；宽松恢复四种状态与 `dropped`；中英文文案完整），`germany-questionnaire.test.tsx` 3 项，引擎 `index.test.ts` 1 项。
- 改坏验证：每项新测试都在故意改坏的代码上跑过并失败——引擎模块改回包入口导入；状态机改从引擎包入口导入、写回时用 `structuredClone`、锁定范围仍出选路径题、`contributionMonths` 写进 `common`、`titles` 写在草稿根、去掉嵌套作废、新许可行为空记录、数字新行为 `NaN`、文本去空格、保留因空行变空的组、日期类型改为 `filing`、R18 给日期、宽松恢复一律 `partial`、不改回未完成、不保留范围、逐份文书允许确认没有、步骤序列不按范围裁剪；只按时间条件的日期按模拟日核对、去掉 `DE-C46` 的判断、不看阻断、类型改为 `requirementsMet`；`run` 不略去会被拒收的答案、读不出的模拟日期不改用今天；草稿模块不过滤 `null` 空行、严格读取保留范围、不显示的步骤也校验、网页模块不重建草稿；问卷页原样返回时也调用 `update`、错误只按题目 ID 精确匹配、只按可见题目匹配。
- 新旧问卷页对照（临时测试，不提交；照任务 206 报告第 2 节）：把 `main`（`b1b63622`）的问卷页与 `evidence-fields.tsx` 放在临时目录，与新页面在 7 份草稿（新草稿、3 路径样例、全部 20 条路径并覆盖各类字段与隐藏分支、确认没有的各类列表、难民与配偶入籍分支、2 个游戏角色草稿）的全部可见步骤、中英文、有无错误（与草稿一致的校验错误）下各渲染 148 次，属性排序后逐字节相同。拦截 JSX 运行时，把全部输入框、下拉框（取它自己的选项）、勾选框（切换）与按钮的处理函数在新旧页面上逐一触发 4,464 次，按补丁合并后的草稿只有 8 次不同：年月题（蓝卡逐月就业的起止月）收到带前后空格或纯空格的文本时，旧页面原样存，新版按任务说明去掉空格。"上次检查留下的错误"三种情形（报错的题被同分段另一题隐藏、报错的行已删、文书出境行已删）与原页面相同（第二轮 `e0f8159b` 之后重跑）。故意改坏新页面（按钮文案、写回补丁）时对照能查出差异。
- 未完成草稿的模糊测试（临时，不提交）：见 `bff36032` 一条，修前 197,072 次 `run` 有 9 种抛错，修后 264,312 次无抛错。
- bun 打包与结果比对：见 `0fbfbf89` 一条。JavaScriptCore：第 1.4 节；另在 `jsc --useJIT=false` 里跑通新建、编辑、逐步前进到完成、`run` 与本地存取往返（`intact`），该环境没有 `URL`、`URLSearchParams`、`structuredClone`。
- 来源：德国结果引用的来源（SRC-100–109、SRC-150、SRC-410–439、SRC-655–658）逐条对照 `docs/SOURCES.md`，都是法令、政府指引或议会记录，没有需要登记为 `secondary` 的来源。
- 全量门禁：第一轮（`7c48d622` 之后）`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 与 `pnpm --filter web build` 退出码都为 0。第二轮在 `e0f8159b` 之后（只差本报告与契约文档的一行表格）再跑一次：lint、typecheck 通过，`apps/error-report` 3 项，政策参数 69 项，引擎 80 个文件 7,762 项通过（1 项原本就跳过），游戏 1,632 项，网页 93 个文件 4,958 项，`node --test scripts/` 34 项，退出码 0；`pnpm --filter web build` 退出码 0（96 个静态页面）。快照只有引擎部分说明过的 `source-page-links` 一条变化（`2c354b6e`），状态机与网页部分没有改动快照。

### 审核修正（review211-machine-1）

- 相关测试：`pnpm --filter web exec vitest run --maxWorkers=4 --testTimeout=60000 test/germany test/source-page-links test/compare-snapshot-compat test/task175-compat test/progress-page test/share-backup test/game-drafts`，10 个文件 532 项通过，快照没有变化（网页 `germanyResult` 不受这几处修改影响）。`germany-machine.test.ts` 由 26 项增至 30 项。改动文件的 `eslint` 与 `prettier --check`、网页 `tsc --noEmit` 退出码 0。全量门禁与 e2e 由统筹跑。
- 改坏验证（每项先写回归、在修前的代码上跑过并失败，再修）：P1 两例修前为 `writeBack: false`，`blockedBy` 为 `DE-C63-current`（R03 另有 `DE-C19`）；R04 修前 `writeBack: true`、`blockedBy` 为空；未完成草稿加行后修前 `writeBack: true`；存取往返修前宽松读取得到 `common.housing: {}`、R18 严格读取得到 `mobility.freedom: {}`。
- 存取往返另用临时探针（不提交）核对了 15 种草稿：住房组与 R18 自由流动组各加空行，有无范围、已有其他答案、停在不显示的步骤、已完成而缺必填题等，改后规范化答案都与往返前相同；唯一不同的是含读不出的出生日期的那份，差在这条被丢弃并列入 `dropped` 的答案。

### 审核修正（review211-agy-1）

- 相关测试（每次提交前跑）：引擎 `pnpm --filter @uk-immigration/engine exec vitest run --maxWorkers=4 --testTimeout=60000 test/germany-time-only.test.ts test/germany-full.test.ts test/index.test.ts`，3 个文件 104 项通过；网页 `pnpm --filter web exec vitest run --maxWorkers=4 --testTimeout=60000 test/germany test/source-page-links test/compare-snapshot-compat test/task175-compat test/progress-page`，8 个文件 294 项通过；快照没有变化。改动文件的 `eslint` 与 `prettier --check`、引擎与网页的 `tsc --noEmit` 退出码 0。回归都加在既有测试里，测试项数不变。全量门禁与 e2e 由统筹跑。
- 改坏验证（每项先写回归、在修前的代码上跑过并失败，再修）：将来蓝卡的核查行没填 `from`、`titles: []` 两例修前都为 `writeBack: true`、`blockedBy` 为空；R07 当天出发、跨模拟日两例修前都给满期日 2027-05-01（两例分别单独确认）；选项列表的 `null` 行修前 `dropped` 为空。

## 3. 没做或没验证的

- 浏览器里只抽看了 `/germany/simulate` 第 0 步与一份结果页（"时间条件""仅按时间条件推算的日期"两行），没有逐步截图；其余步骤靠新旧页面 DOM 对照与 e2e。"我的进度"页只靠单测与 e2e。
- 规范化答案把空的组按未答略去（`9174ffa8`）：`initialSkilledPermit: {}` 与完全不填的摘要相同，但引擎对 `{}` 多出一项 UNKNOWN 的 `DE-C16-initial`。状态机自己的编辑不会留下空组，网页存取往返本来也把只剩待答题的组读成未答，只有手工数据会遇到。
- 与原页面的已知差异：
  1. 年月题去前后空格（任务说明要求），旧页面原样保存；纯空格清空。
  2. 数字列表空行在草稿里由 `NaN` 改为 `null`（存储与分享链接本来就不存空行，结果不变）。
- 文本题没有按契约表"前后空格去掉"：网页逐键写回，去空格会把词间空格吞掉（如岗位标识 "Job A"），所以德国文本按原样保存、空串清空，旧页面也是这样；契约第 4 节写明（统筹同意）。
- 选路径的题 `required` 为 `false`（与网页不标星号一致，统筹同意），但校验仍要求至少选一条；App 若按 `required` 画星号，这一题不会有。
- R16、R17 不给日期，所以没有为它们列阻断项（统筹同意）。
- 时间条件在模拟日已满足（`timeStatus` MET）时引擎不给日期，状态机也不给 `timeOnly`，只给 `timeStatus`。
- 未完成的草稿：`run` 略去会被拒收的整条顶层答案（例如一行出境缺返回日期时整个出境记录按未答），结果偏向"待确认"，不是按已填的部分逐行评估。
- 宽松恢复里没有版本号的旧时间线草稿换写为 `migrated`：`migrateLegacyGermanyDraft` 遇到读不了的行会把整个列表略去（按未答，不当作更少的记录），读不了的数值也略去，状态仍记 `migrated`，不逐项列入 `dropped`。`migrated` 只覆盖两道旧题与无版本的旧草稿；不认识的键（如更早的字段改名有遗漏）被宽松读取略去，也不列入 `dropped`。App 新建的草稿都有版本号、只含问卷里的题，不受影响。
- 审核修正一轮：没有跑全量门禁与 e2e（统筹跑）；R08 的 `DE-C57` 按那一天核对没有回归（构造不出路径 FUTURE，见第 1.5 节）；占位核查并入许可本身到期日与续期答案的情形没有专门回归。
- 引擎部分：R08 覆盖规则、R06 欧盟流动、R03 核定持卡几种 `changed` 情形不给日期。
- R02 的 `DE-C15`（§ 18 Abs. 3 AufenthG 的 Fachkraft 资格）不列为阻断项：这一题同时涵盖尚未取得认可的准备情形，属口径选择；无学位凭 IT 经验的蓝卡（§ 18g Abs. 2）持有人在定居模板答"否"时，R02 的 `timeOnly` 日期仍可回写（review211-agy-1 风险 1）。
- `citizenship.currentTitle`、`settlement.euExcludedStatus` 是模拟日的静态答案，按满期日重算时不随将来许可切换：模拟日持排除类许可（如学习许可）、又录入了将来许可的人，`DE-C47`（R07）或 `DE-C27`（R06）仍会阻断那一天回写（风险 3）。
- 文书冲突且当前许可早于满期日到期时，引擎的 R07 仍给满期日（`due`），但状态机按那一天核对时以 `DE-C63-current` 阻断回写（风险 4 第二点）。
- 严格读取只校验可见步骤：无范围草稿在隐藏步骤里留有非法选项时，宽松读取的快速路径仍返回 `intact` 并保留这个值，直到重新勾选对应路径、打开该步骤才报错（风险 5 第二点）。
- 审核修正二轮（review211-agy-1）：没有跑全量门禁与 e2e（统筹跑）。

## 4. 发现与建议（范围外，不实现）

1. 契约第 4 节的文本题约定（去前后空格）与网页逐键写回冲突：加拿大的文本题（如 NOC 代码）同样不能输入词间空格。建议契约改为"保存时去空格"或由渲染方在失焦时提交，统一各国做法。
2. 引擎：R07 覆盖规则给出满期日的情形（持瑞士权利或永久居住权只填了确认起点、文书冲突但有确认起点），即使其他条件全部满足，路径也停在 NOT_MET（`changed` 不进入 FUTURE）；结果页会同时显示"未满足条件"与"最早 X 满足"。要让路径也给 FUTURE 得改路径判断。
3. 引擎：R08 与 R06 欧盟流动可另立任务推算日期（婚姻满 2 年、确认起点加 3 年、公共利益缩短所需婚姻满 3 年、流动计时逐日推算），需先定口径。
4. 引擎："模拟日已满足"优先于试点日期，与路径本身的判断一致；只有 R03 按月填报就业、就业窗口晚于模拟日时两种口径不同，很难构造，没有专门用例。引擎测试数据复制了其他德国测试里的完整输入，没有抽成共用数据。
5. 引擎本身在未完成的输入上会抛错（没有类别的文书、缺起始日的期间、罚金缺日额、读不出的日期等）；状态机已在 `run` 前略去这些答案，其他直接调用引擎的地方（如 what-if）若可能收到未完成的草稿，也要先校验。
6. `run` 对没有路径的草稿仍让引擎评估全部 20 条路径再过滤（为与网页的 `germanyResult` 共用一份评估）；App 草稿都锁定范围，影响不大。
7. 状态机经 `source-link.ts` 带上全部国家的来源表（`sources.ts`、`source-pages.ts`），与加拿大相同，单国打包还能再瘦身（任务 206 报告第 4 节第 2 条）。
8. `de.error.months` 在全站词典里没有被引用，可以清理。
9. 审核建议 3：用户按问卷填了许可的实际到期日（即使已申请续期）时，R01、R03、R06、R07 多半没有只按时间条件的日期，App 回写对这种常见填法没有结果。建议 App 侧在没有日期时提示，或另立引擎任务按续期假设推算。

## 5. 当前进度与下一步（2026-12-12，开 PR 前）

- 2026-12-13：澳大利亚 #80、新西兰 #82 先合入 main，本分支两次合入 main（`c8c450f6`、`dc972f63`）。可空日期按主会话的决定统一为一种形状：`date` 与 `number` 都用 main 上澳大利亚的 `alternatives?: Option[]`，选中时 `value` 等于该选项的值；德国原来的 `alternative?: Option` 与新西兰的 `alternative`（带 `chosen`）都改掉，新西兰网页元素与行为不变（PROGRESS 3236–3238）。

- 统筹在合入 main（`cdcafab1`）与审核修正之后跑了全量门禁 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 与 `pnpm --filter web build`：GATE EXIT 0（引擎 7,864 项、网页 5,000 项、游戏 1,633 项、政策参数 71 项、error-report 3 项、scripts 34 项；96 个静态页面）。
- 全量 e2e：243 项中只有 `germany.spec.ts` 一项失败——结果页 2027-05-23 现在出现两次（一般定居许可的预计满足日期，加上一般入籍新出现的"仅按时间条件推算的日期"），原断言在严格模式下命中两个元素。按新行为改为断言出现两次（`87f4ff2a`），重跑德国与"我的进度"的 e2e 3 项通过。
- 浏览器抽看：结果页新出现"时间条件：最早 2027-05-23 满足条件"与"仅按时间条件推算的日期"两行，问卷页第 0 步正常，控制台无错误。
- 审核：引擎部分与状态机、网页部分各由 Claude Opus 子 agent 只读审核一轮（agy 额度用完期间代替），所列问题与可修的风险都已修正（第 1.5 节与引擎第二轮）。
- 2026-12-13：agy（Gemini）正式审核 review211-agy-1 结论通过、没有问题；可修的风险已修正（第 1.6 节：`d22aecad`、`f6f6197f`、`07eaa42d`），其余记入第 3 节。之后由统筹跑全量门禁与 e2e，再推分支更新 PR。
- 下一步（开 PR 前写）：推分支、开 PR、等 CI 的 `check` 与 `e2e`；agy（Gemini）额度恢复后做一轮正式审核，通过后合并（合并前若 main 有新提交，先合进分支并重算基线），核对线上德国问卷，在本报告补合入 main 的提交号与审核记录。
