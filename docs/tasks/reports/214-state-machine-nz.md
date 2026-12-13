# 任务 214 · 新西兰问卷迁入无头问卷状态机

分支 `claude/214-state-machine-nz-7408ea`（从 main `b1b63622` 建）。新西兰整份问卷（10 条路径）迁入状态机契约，网页问卷页改为按状态机渲染，问卷逻辑只剩一份。引擎只在 `NZ-PRV`、`NZ-CITIZENSHIP` 上另给年限满期日（第 6 条，日期取引擎已有的推算）；没有新增政策数字、SRC 或 PD 编号。契约见 [docs/questionnaire-machine.md](../../questionnaire-machine.md)。

合入提交号：PR #82 的合并提交（合并后由统筹在下一份进度记录中补写）

## 0. 当前进度（2026-12-09 按用户要求暂停，2026-12-12 续做）

- 已完成：实现 7 个提交；审核修正 review214-1、review214-2、review214-3（各 4 个提交）；合入 `origin/main`（见下条）；分支已推送到 `6fe11160`，PR #82 已开。agy 审核修正 agy214-1（5 个提交，见第 1 节）在本地分支提交，尚未推送。
- 2026-12-12 续做：合入 `origin/main`（任务 215、216，合并提交 `57bf19f2`）。任务 216 给投资与经营承诺加了暂停日（2027-05-30，RV2.5 Note）与获批日界限；PRV 年限满期日只看持签的那一档现在还须早于暂停日，否则退回税务或标准推算（测试改用 2025-05-01 获签的情形，另补暂停后退回标准推算的断言）。任务 216 在原问卷组件里加的提示日期替换移进状态机。合并后 `pnpm baselines:update` 改了新西兰 6 例指纹，去掉两个新字段后与 main 逐项相同。
- 审核：独立 Claude Opus 只读审核第 1 轮"通过"（列 5 项风险，能修的 4 项已在 review214-1 修正）；第 2 轮"需要修改"（PRV 年限满期日在承诺证明靠区间天数满足时可能偏早，及 3 项风险），已在 review214-2 修正；第 3 轮独立审核（review214-2 与合入 main 之后）"需要修改"：同表年限满期日没有在那一天复核各人的时间条件、宗教工作者 5 年被"今天已满足"的捷径跳过，以及宗教工作者测试与文档，已在 review214-3 修正。agy（Gemini）合并前正式审核（含 review214-3）第 1 轮"需要修改"（2 项问题、7 项风险、4 条建议），能修的已在 agy214-1 修正，其余按统筹决定记入 1.7 与第 4 节；合入 main（任务 217、218，`257ebd80`）后 agy 第 2 轮复核"通过"（无问题，风险只剩待 CI 验证与已登记的既有边界）。
- 验证：review214-1 之后的代码上 `pnpm build` 通过、全量 e2e 243 项通过；浏览器里走通新西兰问卷 8 步，结果页 PRV、入籍的"仅按时间条件推算的日期"一行显示正常，控制台无错误。review214-2 之后只跑了相关单测、引擎全部单测、typecheck 与 lint（全部通过），没有重新构建与 e2e，没有跑 `apps/web` 全部单测。review214-3 之后只跑了相关单测（引擎新西兰与 `index` 6 个文件、网页新西兰 4 个文件）、typecheck 与 lint（全部通过），没有构建、e2e 与全量单测。agy214-1 之后跑了相关单测、typecheck、lint 与 `apps/web` 全部单测（全部通过，见第 2 节），没有构建与 e2e。
- 接着做（按顺序）：
  1. agy 复核 agy214-1 的 5 个提交（`6fe11160` 之后），有问题再修。
  2. 推送，等 CI 的 `check` 与 `e2e`（本机没有跑构建与 e2e）。
  3. 合并后核对线上新西兰问卷，补本报告的合入提交号。

## 1. 做了什么（按 commit 列）

### `c93045c0` `Feat: 引擎与政策参数提供新西兰子路径导出`

- 新增 `@uk-immigration/engine/new-zealand`（`packages/engine/src/new-zealand-entry.ts`）：导出 `evaluateNewZealandFull`、`NzFullRequest` 与各答案类型，以及 `apps/web/lib/new-zealand-*.ts` 从包入口导入的全部新西兰 helper（`nzAlreadyHoldsPrv`、`nzLaterSameDayDepartureAnswer`、`NZ_RESIDENT_CATEGORIES`、`nzPrvWindowEnds`、`nzLocationOn` 等）。现有文件不搬动。
- 新增 `@uk-immigration/policy-data/new-zealand`（`src/parameters/new-zealand-2026-11.ts`）；新西兰引擎六个模块与 `apps/web/i18n/countries/new-zealand-form.ts` 的参数改从子路径导入（`SourceRef` 等类型仍从包入口 `import type`）。
- 守护测试（`packages/engine/test/index.test.ts` 新增一项，加拿大那项不改）：沿值导入核对新西兰入口只到达新西兰模块与 `dates`、`pilot`、`rule`，包只有 `@uk-immigration/policy-data/new-zealand`。把 `new-zealand.ts` 改回包入口导入时该测试失败。
- 不加 `"sideEffects": false`。

### `966bd4ba` `Feat: 新西兰永居与入籍在其他条件未满足时另给年限满期日`

- `NZ-PRV`、`NZ-CITIZENSHIP` 只按时间条件尚未满足（未来某天满足）、且路径为 `NOT_MET` 或 `UNKNOWN` 时，另给 `timeStatus: 'FUTURE'` 与 `timeEarliestDate`；路径为 `FUTURE`（全部满足，日期即 `earliestDate`）或 `MET`、或时间已满足时不给。
- 日期取已有推算，不新写规则：试点函数改名 `newZealandTimeline`，在原结果之外一并返回 PRV 的标准在境推算（原 `earliest`：持签与首次居民入境满 730 天、两个区间各 184 天，SRC-072 RV2.5、RV2.5.1）与入籍的在境达标日（原 `presence`，SRC-070 s8(2)(b)），推算日在居民签证失效之后时不给（PD-088）；`evaluateNewZealand` 仍只返回原结果，输出不变。澳大利亚依据用已有的 `australianPresence(...).earliest`。
- PRV 只在标准推算适用时给：投资类、随同者、澳大利亚到埠或未确认依据、已失效的签证没有这项推算；持签或天数已由其他承诺方式满足（`NZ-P2-1`、`NZ-P2-2` 都是 `MET`）时不给；同表 PRV 给主申请人自己的日期。入籍在 `NZ-P3-1-PRESENCE` 已满足（含法定例外）时不给。
- 测试（`new-zealand-resident.test.ts` 4 项）：其他条件未满足或待确认时给、全部满足时不重复给、已满足时不给、没有标准推算时不给、同表给主申请人日期。改坏验证：把附加日期去掉时其中 2 项失败。
- 基线：`pnpm baselines:update` 改了 `new-zealand-compat` 5 例与 `source-page-links` 新西兰一例的指纹。核对方法：把旧基线放回，指纹计算时去掉 `timeStatus`、`timeEarliestDate` 两个字段，27 项新西兰基线全部与旧基线相同，所以变化只来自这两个字段。

### `c1921e6d` `Refactor: 新西兰规则集元数据与政策 changelog 分开`

- `apps/web/lib/new-zealand-rule-sets.ts`（照 `canada-rule-sets.ts`）只放栏的规则集 ID、标题、`kind`、`status` 与来源，只依赖新西兰参数子路径与新西兰词典；`new-zealand-policy.ts` 引用它，政策页不变（标题文案与原 `t('nz.policy.title')` 相同，政策页测试通过）。

### `47bcb971` `Feat: 无头问卷状态机契约扩展与新西兰状态机`

- `apps/web/lib/machine.ts` 只追加（每处注明"New Zealand"）：`QuestionBase.windowNotice?`、新类型 `Alternative`（`Option` 加 `chosen`）、`date`/`number` 的 `alternative?`、`multiChoice` 的 `canConfirmNone?`、`list` 的 `rowType?: 'number'`、`QuestionSection.notice?`、编辑动作 `{ type: 'confirmWindow'; id }`（联合类型末尾）。`list.rows` 与 `confirmNone` 的注释补上新西兰的用法。
- `apps/web/lib/canada-machine.ts` 改一行：编辑动作的最后一个分支原来默认是 `switchGroup`，新增 `confirmWindow` 后改为显式判断 `switchGroup`，其他动作原样返回草稿；加拿大的行为与 JSON 不变（加拿大状态机测试通过）。
- `apps/web/lib/new-zealand-machine.ts` 导出 `newZealandMachine: QuestionnaireMachine<NzDraft, NzPathwayId>`，16 个成员照契约实现。组件里的逻辑全部移进 `applyEdit`：显示条件与随之作废的答案（`withoutHidden`，`retainWhenHidden` 例外）、区间戳与税务区间历史（`keepNzTaxWindow`、`windowEnd`、`confirmWindow`）、编辑行程时按出境日保留"同日再次出境"的历史答案（`editTripRow`）、改评估日时按新区间换回已存答案（`withNzSimulationDate`）、列表与值列表的增删和确认没有、多选"以上都没有"、日期或固定选项、组清空即删除、选目标。题目 ID 与网页元素 ID 相同。文案只引入新西兰词典与 `i18n/machine.ts`：字段 `nz.f.<label>`、提示 `nz.h.<label>`（有才给）、选项 `nz.o.<set>.<option>`。
- `presentNewZealandResult` 移入状态机（`new-zealand-module.ts` 转导出，城镇游戏照常使用）；`newZealandModule` 的新建草稿与结果加工改为调用状态机；网页校验仍用返回文案键的 `validateNzStep`，与 `validateStep` 同为 `nzStepErrors`（不显示的步骤没有错误）。
- `new-zealand-draft.ts`：草稿可带 `scope`（引擎路径 ID），`createNzDraft(date, scope?)`（默认仍为 `today()`，状态机总是传入），`nzScopeGoals`，宽松恢复 `restoreNzDraft`；新西兰 helper 改从 `@uk-immigration/engine/new-zealand` 值导入。严格读取 `decodeNzDraft`、`decodeStoredNzDraft` 只把"已完成草稿须通过校验"抽成 `failsStep`，行为不变，不保留 `scope`。
- 测试 `apps/web/test/new-zealand-machine.test.ts` 19 项（见第 2 节）。

### `cc8e9a19` `Refactor: 新西兰问卷页改用状态机渲染`

- `app/new-zealand/simulate/page.tsx` 按 `steps`（第 0 步的说明）与 `getQuestions`（分段提示、题目、`notice`）渲染，编辑都经 `applyEdit`，只把 `simulationDate`、`goals`、`answers` 交给问卷外壳（与原页面的补丁一样不带 `completed`、`step`）。渲染器 `app/new-zealand/simulate/questions.tsx` 按原组件的标记逐类型输出，评估日期保留原有标记；`app/canada/simulate/fields.tsx` 未动。旧组件 `nz-fields.tsx` 删除。
- 状态机的分段写回与原页面一致，保留分段路径上的空记录（`withRecordAt`）：原测试"清空英语方法"断言 `answers.family.parent` 仍是对象。引擎、校验与规范化答案都把空记录读作未答。
- 测试断言都不改。`new-zealand-questionnaire.test.tsx` 有一项改了取数方式：查看父母步骤"逐年天数不能确认为空"的草稿目标只有 `prv`，那一步在页面上本来到不了；状态机对草稿不显示的步骤不给题目（契约），所以给这份草稿补上 `parent` 目标，断言不变。

### `b7129de9` `Docs: 无头问卷状态机契约补新西兰`

- `docs/questionnaire-machine.md` 第 1–5、7 节补新西兰；第 6 节在加拿大表之后新增"新西兰"小节（日期类型与回写、年限满期日、结构性障碍及 SRC 依据、按当天核对）。加拿大原文不改。

### 本报告的提交 `Docs: 任务 214 报告`

- `docs/tasks/reports/214-state-machine-nz.md`：本报告，含 scope 的值与名称、各路径的日期类型与回写、结构性障碍、契约扩展、打包范围、关 JIT 耗时与已知限制。

### 审核修正（review214-1）

第 1 轮审核结论"通过"，列出的风险按统筹要求修掉 4 项。

- `d729025a` `Fix: 主张其他承诺方式时 PRV 年限满期日只按持签与首日计`：`NZ-P2-2` 已由税务、投资、经营或安家等方式满足、`NZ-P2-1` 未满足时，PRV 年限满期日改为持签与首次居民入境各满 730 天的第一天（SRC-072 RV2.5(a)(i)、(b)）。`newZealandTimeline` 新增 `prvHeldDate`，用标准推算里同一个 `heldFrom`、`firstDayFrom`，推算日在居民签证失效之后不给（PD-088）；`NZ-P2-2` 不是 `MET` 时仍给标准路线日期。判断抽成 `prvTimeDateOf`。测试：投资承诺已满足、今年有长期出境时给 2027-11-01，按前一天与当天重算 `NZ-P2-1` 分别为 `NOT_MET`、`MET`；不主张其他方式时给更晚的标准路线日期，按那天重算路径为 `MET`。
- `8e4cb751` `Fix: 同表 PRV 年限满期日取全体单独评估者中最晚的一天`：同表时取主申请人日期与每位 `includedPrv` 有结果的随行家属自己日期中最晚的一天——家属结果为 `MET` 按评估日、`FUTURE` 按 `earliestDate`、否则按同一个 `prvTimeDateOf`；有一位都没有时不给；`includedPrv` 不评估的家属（没有自己的永居记录或须个案复核）不影响日期。`assessPrv` 一并返回 `timeDate`，`jointPrvPath` 接收主申请人日期后套 `withTimeDate`，原判断原样移到 `jointPrvResult`。测试：独立获签的伴侣晚于主申请人时给伴侣的日期、伴侣按原主申核对但结果待确认时不给、经同一主申获签的随同伴侣时仍给主申请人的日期（原有"无记录的伴侣给主申请人日期"一项照旧通过）。
- `584fa1d7` `Test: 新西兰依赖图守护测试认副作用导入与动态导入`：引擎 `index.test.ts` 的新西兰一项与网页 `new-zealand-machine.test.ts` 的依赖图测试，正则也认 `import './x';` 并沿着走，任一文件出现动态 `import(` 即失败；引擎那项沿 `@uk-immigration/policy-data/new-zealand` 往下核对参数文件自己的值导入（目前只有 `import type`）。加拿大那项不动。
- 本报告的提交 `Docs: 入籍阻断项口径的依据与审核修正报告`：契约文档新西兰小节与本报告 1.3 写明入籍附加条件与保护令按那一天阻断、PRV 附加条件不阻断的依据（只改文档）；本节、1.7、第 2–4 节按本轮更新。

### 审核修正（review214-2）

第 2 轮独立审核判"需要修改"：1 项问题、2 项风险，本轮全部修掉。

- `1f6bf2cb` `Fix: PRV 年限满期日按承诺方式选推算日，不再一律只看持签`：上一轮在 `NZ-P2-2` 为 `MET` 时一律用 `prvHeldDate`，但普通路线（两个区间各 184 天）、税务路线（各 41 天）、安家路线（RV2.5.20(a)(i)–(ii)）的区间都按申请日往前数，日期后移后区间会变，给出的日期可能早于实际满足日。现在只有投资、经营、旧投资者方式满足时用 `prvHeldDate`；主张税务且 IRD 证明满足（`taxResidenceConfirmedForWholePeriod`、不是协定他国居民）时用 `newZealandTimeline` 新给的 `prvTaxDate`（试点已有的 `tax = firstDate(ok(prvTaxPortionDays))`，含持签、首日、宗教工作者 5 年，失效后不给）；普通天数或安家方式用标准推算 `prvTimeDate`。按这个顺序取，正好是能确定的最早一天（持签日 ≤ 税务日 ≤ 标准日）。`commitmentMet` 加一个 `only` 参数：只判所列方式、不看区间天数，`prvTimeDateOf` 用它判断是哪种方式满足，不另写规则。测试：审核给的复现（2025-06-01 获签、2026-12-09 评估、2026-06-01→07-31 与 2026-12-10→2027-05-20 两次出境、`conditions: 'outstanding'`）给标准推算日（晚于 2027-06-01），按那天重算 `NZ-P2-1`、`NZ-P2-2` 都是 `MET`、路径为 `MET`，按 2027-06-01 重算 `NZ-P2-2` 不满足；税务路线加未来出境，按 2027-06-01 重算 `NZ-P2-2` 不满足，给的日期前一天 `NOT_MET`、当天两项都 `MET`，标准路线日期更晚；原投资路线测试保留。
- `2751b046` `Fix: 同表 PRV 年限满期日不让随同者参与比较`：家属的 PRV 角色为随同者（`role: 'linked'`，即现有 `isLinkedPrv` 判断；含 `linkedToJointPrincipal` 与按原主申请人核对两种）时不参与日期比较（RV1.20）。之前随同者的路径为 `UNKNOWN`（如驱逐责任或警方证明待填）时走到 `own.timeDate`，而随同者固定没有自己的日期，于是同表日期整个消失。测试：两种随同者路径为 `UNKNOWN` 时仍给主申请人的 2027-11-01；单独评估的伴侣路径为 `NOT_MET`（附加条件未满足）、`UNKNOWN`（驱逐责任待填）时取其自己的日期；伴侣自己没有日期（投资类）时同表不给。上一轮"伴侣按原主申核对但结果待确认时不给"一项按新口径改为给主申请人日期。
- `9280f65c` `Fix: 只看持签的 PRV 年限满期日计入宗教工作者 5 年`：`prvHeldDate` 与 `ok()` 同口径，也须满 `religiousFrom`（首次居民入境后 5 年，SRC-073）。测试：宗教工作者 2025-11-01 首日、投资方式已满足时给 2030-11-01，按前一天与当天重算路径分别为 `NOT_MET`、`MET`。
- 本报告的提交 `Docs: PRV 年限满期日按承诺方式取日期的口径与审核修正报告`：契约文档新西兰小节改写为与代码一致的说法；本节、1.7、第 2–4 节按本轮更新。

### 审核修正（review214-3）

第 3 轮独立审核（review214-2 与合入 main 之后）判"需要修改"：P1 同表年限满期日没有在那一天复核（必须修）、P2 宗教工作者的 5 年被"今天已满足"的捷径跳过、P3 测试与文档，本轮全部修掉。审核的探针脚本留在 `<scratchpad>`，没有放进仓库。

- `3c71672d` `Fix: 同表 PRV 年限满期日按那一天复核各人的时间条件（review214-3）`：`jointPrvPath` 取主申请人日期与每位单独评估家属日期中最晚的一天，原先不看那一天各人的时间条件是否仍满足——某人自己的日期可能靠投资方式（只看持签，且早于暂停日），而最晚的一天落在暂停日之后；或按区间往前数天，到那一天区间已变。现在有单独评估的家属、且这一天晚于评估日时，以它为评估日复核一次：主申请人按那一天重算其 PRV，每位单独评估的家属用 `includedPrv(ctx, member, 那一天)`，`NZ-P2-1`、`NZ-P2-2`（投资类为 `NZ-P2-3`）都为 `MET` 才给，否则同表路径不给，不往后另找日期。随同者与不单独评估的家属照旧不参与；没有单独评估的家属时仍是主申请人自己的日期，不复核。按共同日期重算抽成 `jointPrvOn`，`jointPrvResult` 原来的写法改为调用它（行为不变）。测试：审核 probe3/6 的情形（主申请人 2025-01-01 获签、2025-03-01→2026-02-15 出境、投资方式，独立获签伴侣 2025-07-01 获签，评估日 2026-11-23；原给 2027-07-01，那天主申请人 `NZ-P2-2` 不满足）与 probe8 的情形（区间路线，原给 2028-05-24，那天主申请人较早一段区间天数不足）改为不给；任务 216 的暂停日用例（probe9 的输入，原给 2027-11-01）补断言不给。
- `b971d2c4` `Fix: 宗教工作者 5 年未满时 PRV 年限满期日不取今天（review214-3）`：`prvTimeDateOf` 里"持签与承诺今天都满足就给今天"的捷径漏了宗教工作者首次居民入境后满 5 年（SRC-073，`prvPath` 把它算进 `NZ-P2-4`）：单人得不到年限满期日，同表时主申请人的日期被当作今天，结果偏早。现在这个捷径只在 5 年也已满（或不是宗教工作者）时适用，否则走按承诺方式取推算日的分支（三个推算日都已含 `religiousFrom`）；判断抽成 `religiousYearsPending`，与 `prvPath` 共用。测试（probe1/7 的输入：宗教工作者 2023-06-01 获签并首次入境、评估日 2026-11-23、附加条件已确认、一直在境）：单人给 2028-06-01，前一天与当天重算路径为 `NOT_MET`、`MET`；加 2026-03-01 获签的独立伴侣（自己的日期 2028-02-29）时同表给 2028-06-01（原给 2028-02-29）。
- `bbe785ba` `Test: 宗教工作者 5 年的投资一项改用早于暂停日的时间线（review214-3）`：合入 main 后原测试（2025-11-01 获签）的 `prvHeldDate` 为 2030-11-01、不早于暂停日，已不再经过只看持签的分支（probe5）。改为首日与获签 2022-03-01、评估日 2023-06-01，5 年满期 2027-03-01 早于暂停日，给 2027-03-01，前一天与当天重算路径为 `NOT_MET`、`MET`。
- 本报告的提交 `Docs: 同表年限满期日按那一天复核的口径与审核修正报告（review214-3）`：契约文档新西兰小节写明同表取最晚的一天后按那一天复核、不满足就不给，以及宗教工作者的 5 年；本节、第 0 节、1.7、第 2–4 节按本轮更新。PROGRESS 3517–3520；3516 一行原在文件末尾任务 216 的表里，移回任务 214 一节。

### 审核修正（agy214-1）

agy（Gemini）合并前正式审核第 1 轮判"需要修改"：2 项问题、7 项风险、4 条建议。本轮修掉 2 项问题、风险 1 与 4、建议 3，风险 3 只改文档；风险 2、5 与建议 4 按统筹决定只记录（1.7、第 4 节）；风险 6 补跑了 `apps/web` 全部单测，构建与 e2e 留给 CI；风险 7 原已记在 1.7。

- `d4764477` `Fix: 按那一天重算时所在地按已录入行程读，不沿用评估日的答案（agy214-1）`（问题 1、风险 1）：评估日正在已录入的短期出境中（`currentlyInNz: false`，或答了 `filingFromOverseas: true`）时，`blockersOn` 以年限满期日重算仍带着这些答案，引擎在那天找不到覆盖的行程，当作旅行条件到期后仍在境外而判签证失效，`NZ-P3-1-STATUS`（入籍）或已答不利记录时的 `NZ-RV-FORMER`（PRV）为 `NOT_MET`，错误阻断回写；`jointPrvOn` 的同表复核同一根因，`NZ-P2-1` 变 `UNKNOWN`，同表日期不给。核对引擎实际读取的所在地答案：`new-zealand-full.ts` 合并递交地（`common.residenceFiling.filingFromOverseas`，未答时取旧的 `skilled.green.filingFromOverseas`、宗教工作者 `family.religious.inNz` 与 `resident.travel.currentlyInNz` 中一致的那个），`residentRecord` 先读合并后的递交地，没有时读 `currentlyInNz`；随行家属在 `includedPrv` 里同样读自己的 `residenceFiling.filingFromOverseas` 或 `prvApplication.travel.currentlyInNz`，`NZ-RESIDENCE-FILING` 也读家属的递交地。改法：这些答案只说明评估日那天，按另一天重算时换成各人已录入行程推出的那一天所在地（引擎已有的 `nzLocationOn`：行程之外与出入境当天按在新西兰，即推算的假定；行程中按在境外），推不出时去掉，其余答案照旧。引擎新增 `nzRequestOn(request, date)`（新西兰入口导出；合并递交地的读法抽成函数，与 `evaluateNewZealandFull` 共用），`blockersOn` 改用它；`jointPrvOn` 在引擎内按人重算，经 `assessPrv` 把原评估日传给 `residentRecord`，那一天按同一规则读所在地（`jointPrvResult` 按共同日期的重算也用它）。两处共用 `nzLocationOn`，没有另写所在地规则。
  - 与 brief 的差别（按"不错误阻断、不给偏早日期"先做，请统筹确认）：brief 写的是去掉这些答案，让引擎按"除已录入行程外都在新西兰"判断那一天。核对引擎：去掉后那一天的所在地是"未知"而不是"在新西兰"（`residentRecord` 的 `onshore` 为 `undefined`，签证是否失效与在境天数都待确认），入籍复现只从 `NOT_MET` 变成 `UNKNOWN`，同表复核仍不给日期；对评估日答"在新西兰"的人，去掉还会让现在能给的同表日期消失、让那天本应阻断的递交资格变成待确认而不阻断。所以改为换成那一天的所在地（与 what-if 改评估日时的做法相同），只在行程推不出时去掉。
  - 测试：网页经 `run`，审核的入籍复现（2025-11-01 获签、评估日在 2026-11-01→12-01 的出境中、`currentlyInNz: false`，再加答 `filingFromOverseas: true` 各一遍）给 2030-06-29，`writeBack: true, blockedBy: []`（原为 `NZ-P3-1-STATUS` 阻断）；PRV 同类情形（附加条件未满足、已答前居民不利记录）给 2027-11-01，不再被 `NZ-RV-FORMER` 阻断；引擎同表复核：主申请人评估日在短期出境中、共同日期为伴侣的 2028-02-29（晚于主申请人旅行条件到期日 2027-10-31），以及伴侣评估日在短期出境中、共同日期 2027-11-01（晚于伴侣的到期日），都仍给共同日期（原都不给）。
- `d9003cb5` `Fix: 同表随行家属的年限满期日不做澳大利亚依据检查（agy214-1）`（问题 2）：`prvTimeDateOf` 无条件调用 `australianPrvEvidence`，而 `assessPrv` 对家属本不做这项检查、问卷也不问家属的 `australianPrvBasis`，经问卷提交的境内获批普通类别独立伴侣因此没有自己的日期，同表日期整个丢失。现在 `assessPrv` 把已算出的结果（家属为 `undefined`）传给 `prvTimeDateOf`，`residentPathways` 传入主申请人的结果，与 `prvPath` 一致。测试：引擎两组同表测试里随行家属的 `prv` 夹具去掉 `australianPrvBasis`（新增 `memberPrv`，与问卷输出一致），原"家属其他条件未满足时取其日期"一项即成为复现（2028-02-29）；补审核的另一复现（伴侣 2020 年获签、时间早已满、附加条件未满足或驱逐责任未答时给主申请人的 2027-11-01）；网页经 `newZealandMachine.run` 的同表 PRV（境内获批独立伴侣、`conditions: 'outstanding'`）给 2028-02-29、可回写。
- `cf7e3eda` `Fix: 主申请人今天已可递交时同表按评估日参与比较（agy214-1）`（风险 4）：`prvTimeDateOf` 开头判断路径今天已是 `MET` 就给评估日，不论路线；`residentPathways` 传入实际的主申请人路径（澳大利亚依据时为按该依据评估的路径）。投资类或澳大利亚依据的主申请人今天已满足、独立伴侣尚未满期时，同表按伴侣的日期参与比较，照常按那一天复核。测试：投资类（`migrant-investor`）主申请人今天 `MET`、境内获批独立伴侣附加条件未满足时，同表给伴侣的 2028-02-29（原不给）。
- `d4fcc367` `Test: 新西兰依赖图守护测试同时认单双引号导入（agy214-1）`（建议 3）：两项新西兰依赖图测试的正则引号改为单双引号之一并用反向引用配对，加拿大那项不动。
- 本报告的提交 `Docs: 所在地按那一天读与同表日期的口径及 agy 审核修正报告（agy214-1）`：契约文档新西兰小节写明重算与同表复核时所在地按那一天的行程读、主申请人今天已可递交时按评估日、家属不看澳大利亚依据，以及单人按推算日给时税务与经营方式（RV2.5.15）证据的假定（风险 3）；本节、第 0 节、1.7、第 2–4 节按本轮更新。PROGRESS 3521–3525。

### 1.1 可作 scope 的值与名称

| scope | 目标键 | 名称（中文） | 名称（English） |
|---|---|---|---|
| `NZ-TRAVEL` | `travel` | 旅行条件：首次入境、变更或失效后再次申请 | Travel conditions: first entry, variation or a new visa after expiry |
| `NZ-PRV` | `prv` | 永久居民签证（PRV） | Permanent resident visa |
| `NZ-CITIZENSHIP` | `citizenship` | 入籍（Citizenship by grant） | Citizenship by grant |
| `NZ-SMC` | `smc` | Skilled Migrant Category | Skilled Migrant Category |
| `NZ-GREEN-LIST` | `green` | Green List（Tier 1 / Tier 2） | Green List (Tier 1 / Tier 2) |
| `NZ-SECTOR` | `sector` | 护理或运输行业工签转居民 | Care or transport work to residence |
| `NZ-P7` | `partner` | 伴侣居民签证（Partner of a New Zealander） | Partner of a New Zealander resident visa |
| `NZ-P8` | `parent` | 父母居民签证（Parent Resident Visa） | Parent Resident Visa |
| `NZ-P9` | `investor` | Active Investor Plus 或 Business Investor | Active Investor Plus or Business Investor |
| `NZ-P10` | `religious` | 宗教工作者居民签证（Religious Worker） | Religious Worker resident visa |

草稿的 `scope` 按问卷顺序保存传入的这些 ID（与加拿大一样规整顺序，App 按集合比较），`goals` 恒为对应的目标键，草稿格式仍是第 1 版。App 的三个模板与一个跨组合（测试覆盖）：

| scope | 步骤 | 结果路径 |
|---|---|---|
| `['NZ-SMC', 'NZ-GREEN-LIST']` | 日期与路径、工作岗位、技术移民、绿名单（层级照常问）、递交、健康、英语、随行家属 | `NZ-SMC`、`NZ-GREEN-LIST` |
| `['NZ-PRV']` | 日期与路径、居民签证与出入境、旅行条件、永久居民签证、递交、健康、随行家属 | `NZ-PRV` |
| `['NZ-CITIZENSHIP']` | 日期与路径、居民签证与出入境、旅行条件、永久居民签证（三条居民路径共用一份记录）、入籍、递交（只问费用） | `NZ-CITIZENSHIP` |
| `['NZ-CITIZENSHIP', 'NZ-PRV']` | 上两者之和（含随行家属），保存为 `['NZ-PRV', 'NZ-CITIZENSHIP']` | `NZ-PRV`、`NZ-CITIZENSHIP` |

### 1.2 每个 scope 的路径、日期类型与回写

| 路径 | 日期 | 类型 | 回写 |
|---|---|---|---|
| `NZ-PRV`、`NZ-CITIZENSHIP` | 全部条件满足（`MET` 当天或 `FUTURE` 推算日） | `filing` | 是 |
| `NZ-PRV`、`NZ-CITIZENSHIP` | 年限满期日（`timeStatus: 'FUTURE'`） | `timeOnly` | 按那一天核对结构性障碍，有 `NOT_MET` 即阻断 |
| `NZ-SMC`、`NZ-GREEN-LIST`、`NZ-SECTOR`、`NZ-P7`、`NZ-P8`、`NZ-P10`；`NZ-P9` 申请居民签证或 Business Investor 工签 | `MET` 当天 | `filing` | 是 |
| `NZ-P9`：Active Investor Plus 的投资条件目标（`goal: 'investment-conditions'`） | `MET` 当天 | `obligationMet` | 否 |
| `NZ-TRAVEL` | 计划首次居民入境日（`FUTURE`）与 `MET` 当天 | `travel` | 否 |

与统筹初拟表不同的一处：`NZ-P9` 的投资条件目标。核对引擎：这一目标下 `NZ-P9-2`（获签后的投资期、在境与检查点，SRC-244 BN）成为决定条件，递交类检查（`NZ-RESIDENCE-FILING`、`NZ-FAMILY-FILING`、`NZ-R5-125`）被去掉，`MET` 表示获签后的投资条件已满足，不是一次申请的递交日，所以为 `obligationMet`、不回写，标签用 `nz.result.earliest`（"预计满足条件的日期"）。其余技术、家庭类路径引擎只给 `MET` 当天的日期，没有 `FUTURE`。

### 1.3 结构性障碍及 SRC 依据

只有这些检查项为 `NOT_MET` 时阻断年限满期日的回写；以年限满期日为评估日重算一次（照加拿大 `citizenshipBlockersOn`；所在地按那一天的已录入行程读，见 1.7），只读该路径的检查项。

| 路径 | 检查项 | 依据 |
|---|---|---|
| `NZ-PRV` | `NZ-P2-6` 原申请身份与首次居民入境（前置身份） | SRC-072 RV1.5(d)、RV1.20(b)、RV1.20.1–.20；R5.66.5(b) |
| | `NZ-P2-5` 驱逐责任与入境禁令 | SRC-230 RV2.1(b)–(d) |
| | `NZ-RESIDENCE-FILING` 居民类签证递交资格（s71、s150、s75A，持 Interim、Limited、Transit 签证） | SRC-071 s71(1)(a)–(c)、(3A)、(4)–(5)；SRC-230 RA5、R2.40.2 |
| | `NZ-C2` 未获特别指令的法定品格禁令、被拒的品格豁免 | SRC-240 A5.5、A5.10、A5.20 |
| | `NZ-RV-FORMER` 前居民的不利记录（签证已失效时才有） | SRC-230 RV1.25(a)–(f)、RV1.25.1 |
| `NZ-CITIZENSHIP` | `NZ-P3-1-STATUS` 无限期居留权，签证条件已满足或取消 | SRC-070 s8(2)(a)、s8(3)；SRC-231 p8 |
| | `NZ-P3-3` s9A 定罪禁止期、针对申请人本人仍有效的保护令 | SRC-231 pp12–17、s9A |

不阻断的准备事项：身份文件、费用与征费、体检与警方证明、英语、居住意图、公民考试、承诺证据（`NZ-P2-2` 的税务、投资、经营、安家证据）、PRV 的附加条件（`NZ-P2-4`）。初拟清单逐条对照了引擎引用与 SOURCES.md，未增减。

口径不同的依据（review214-1，代码不变）：入籍的 s8(2)(a) 要求有权无限期留在新西兰，s8(3) 规定附加条件既未完全满足也未取消时不视为有此权利（SRC-070 p12–13），附加条件是法定前置身份的一部分，未满足即尚无前置身份，与加拿大 `CA-R07` 同口径，所以随 `NZ-P3-1-STATUS` 阻断；PRV 的 `NZ-P2-4` 是 INZ 指引 RV2.5(d) 的申请条件（SRC-072），属于可以补足的准备事项，不阻断。`NZ-P3-3` 合并了 s9A 的法定定罪禁止期（SRC-070 p16；SRC-231 p12）与 DIA 对良好品格（s8(2)(c)，SRC-231 pp12–13）的判断，针对申请人本人仍有效的保护令属于后者（SRC-231 p15：施暴方在保护令解除之前不符合良好品格），引擎把两者报在同一检查项里。页码按快照 PDF 核对。

### 1.4 契约扩展与 JSON 例子

| 扩展 | 题目上的字段 | 编辑 |
|---|---|---|
| 值列表 | `list` + `rowType: 'number'`，行是 `number` 题 | `addRow` 加空值；`set` 行（空串或 `null` 留空）；`removeRow`；`canConfirmNone` 为真的才有 `confirmNone` |
| 日期或固定选项、数字或固定选项 | `date`/`number` + `alternative: { value, label, chosen }` | `set` 选项值即选它；`null` 清空 |
| 多选"以上都没有" | `multiChoice` + `canConfirmNone: true`，确认没有时 `value: []`、`state: 'none'` | `confirmNone` |
| 按区间作答 | `windowNotice`（原区间的说明） | `{ type: 'confirmWindow', id }` |
| 分段动态提示 | `QuestionSection.notice` | — |
| 四项一组 | 现有 `set`，OET 等级子题为 `choice` | 对子项 `set` |

```jsonc
// createDraft({ today: '2026-12-09', scope: ['NZ-SMC', 'NZ-GREEN-LIST'] })
{ "version": 1, "step": 0, "completed": false, "simulationDate": "2026-12-09",
  "goals": ["smc", "green"], "answers": {}, "scope": ["NZ-SMC", "NZ-GREEN-LIST"] }

// 日期或固定选项（选了"尚未以居民身份入境"，存为 null）
{ "id": "nz-resident-travel-firstResidentEntry", "label": "以这份居民签证首次入境的日期",
  "required": false, "hint": "…", "type": "date", "max": "9999-12-31",
  "alternative": { "value": "not-yet", "label": "尚未以居民身份入境", "chosen": true },
  "state": "answered" }

// 多选，可确认"以上都没有"
{ "id": "nz-resident-prv-otherCommitments", "type": "multiChoice", "options": [ … ],
  "value": [], "canConfirmNone": true, "state": "none", … }

// 值列表，答案按 2026-11-23 的区间作答、评估日已改
{ "id": "nz-resident-prv-includedFamilyDaysInTwoYears", "type": "list", "rowType": "number",
  "rows": [{ "id": "nz-resident-prv-includedFamilyDaysInTwoYears-0", "label": "第 1 项",
             "type": "number", "integer": false, "min": 0, "value": 184, "state": "answered", … }],
  "canConfirmNone": true, "windowNotice": "原答案针对截至 2026-11-23 的窗口。", "state": "answered", … }

// 编辑动作
{ "type": "set", "id": "nz-resident-travel-firstResidentEntry", "value": "not-yet" }
{ "type": "confirmNone", "id": "nz-resident-prv-otherCommitments", "none": true }
{ "type": "addRow", "id": "nz-resident-prv-includedFamilyDaysInTwoYears" }
{ "type": "confirmWindow", "id": "nz-resident-prv-includedFamilyDaysInTwoYears" }

// run：年限满期日被驱逐责任阻断
{ "id": "NZ-PRV", "status": "NOT_MET", "timeStatus": "FUTURE",
  "dates": [{ "type": "timeOnly", "date": "2027-11-01", "label": "仅按时间条件推算的日期",
              "writeBack": false, "blockedBy": ["NZ-P2-5", "NZ-RESIDENCE-FILING"] }] }

// decodeStoredDraft
{ "status": "partial", "draft": { … }, "dropped": ["nz-simulationDate", "nz-trips-0", "nz-resident-prv-role"] }
```

### 1.5 单国打包范围与体积（bun，与 iOS App 构建脚本相同的 `--format=iife --target=browser`）

| 入口 | 输入文件 | 体积 |
|---|---|---|
| 新西兰引擎经包入口 `@uk-immigration/engine` | 158 | 1,151,312 字节 |
| 新西兰引擎经子路径 `@uk-immigration/engine/new-zealand` | 12：打包入口、`new-zealand-entry`、六个新西兰引擎模块、`dates`、`pilot`、`rule`、新西兰参数 | 213,581 字节 |
| 状态机 `newZealandMachine` | 25：打包入口、上一行除打包入口外的 11 个，加状态机、契约、草稿、字段、规则集、`lib/dates`、`source-link`、`sources`、`source-pages`、新西兰三个词典与 `i18n/machine` | 523,314 字节 |

经子路径与经包入口打包，20 份旧草稿中英文 40 次结果逐字节相同。状态机包里最大的输入是新西兰问卷词典（88,928 字节）、`new-zealand-resident`（64,692）、全部国家的 `source-pages`（62,003）与 `sources`（58,310）。

### 1.6 JavaScriptCore 关 JIT 耗时

macOS 自带 `jsc --useJIT=false`，bun 把状态机打成单文件后加载；脚本放 `<scratchpad>`，不提交。草稿取最重的：10 条路径全选、30 次出境、3 名随行家属（各带自己的 PRV 记录与 10 次出境）、各类值列表与记录列表、按旧区间作答的税务与家属天数，PRV 与入籍都有需要重算阻断项的年限满期日。每项在新的 jsc 进程里测首次与之后 9 次的中位数（本机同时有别的会话在跑，数字有波动）：

| 操作 | 首次 | 中位 |
|---|---|---|
| `getQuestions`，最重的一步（随行家属） | 2.3 ms | 1.0 ms |
| `getQuestions`，居民签证与出入境（30 次出境） | 1.8 ms | 0.7 ms |
| `applyEdit`（随行家属里的一题，会构建全部可见步骤的题目） | 2.7 ms | 1.5 ms |
| `advance`（最后一步，重查全部 17 步） | 4.9 ms | 4.2 ms |
| `decodeStoredDraft` | 1.3 ms | 0.7 ms |
| `run`（含两个年限满期日的阻断项重算） | 244–303 ms | 237–294 ms |
| 同一请求只跑一次引擎（对照） | 145–159 ms | 141–159 ms |

`run` 的耗时主要是引擎本身；两个年限满期日各重算一次引擎，合计约多 100–140 ms。

### 1.7 已知限制

- PRV 年限满期日只来自标准在境推算：投资类（RV2.10）、随同者（RV1.20）、澳大利亚到埠或未确认依据的居民签证、已失效的签证、推算日在居民签证失效之后（PD-088）都不给。`NZ-P2-2` 在评估日已满足时按满足方式取日期（review214-2）：投资、经营、旧投资者方式只按持签与首次居民入境（宗教工作者另须满 5 年），且这一天须早于投资与经营的暂停日（2027-05-30，RV2.5 Note），否则按税务或标准推算；税务方式按每段 41 天；普通天数或安家方式用标准路线日期。持签与承诺今天都已满足、宗教工作者 5 年未满时同样按满足方式取推算日（review214-3）。税务方式按那一天的区间推算时，假定 IRD 证明与协定居民答案在那一天仍成立；经营方式（RV2.5.15）走只看持签的日期时，同样假定连续成功经营的月数与认证账目在那一天仍成立（按区间作答的这几项与其他阻断项一样按原样读，agy214-1 风险 3）。`NZ-P2-2` 在评估日尚未满足时一律用标准路线日期，即使答案里主张了税务居民路线也不按那条路线另算；安家方式也没有单独推算。
- 同表 PRV 的年限满期日为全体单独评估者中最晚的一天，今天已可递交的人（含投资类、澳大利亚依据的主申请人）按评估日（agy214-1）；`NZ-C2`、`NZ-RESIDENCE-FILING` 按全家判断，所以随行家属的品格禁令或递交资格（含驱逐责任 `liable`）也会阻断那一天的回写。随行家属的驱逐责任暂缓（`deportationLiability: 'suspended'`）或入境限制（`restrictedEntry`）只反映在家属检查项（`NZ-P2-PARTNER`、`NZ-P2-CHILD-n`）上，不阻断同表日期的回写（主申请人仍可单独申请，属随行家属的细节；agy214-1 风险 5）。PRV 角色为随同者的家属与不单独评估的家属不影响日期，但其检查项待确认时同表路径本身也是 `UNKNOWN`。
- 有单独评估的家属时，取出最晚的一天后以那一天为评估日复核主申请人与这些家属的 `NZ-P2-1`、`NZ-P2-2`（投资类为 `NZ-P2-3`），有一人不满足就不给，也不往后另找大家都满足的日期，所以可能有更晚的可行日期而不显示（review214-3）。复核时按区间作答的证据（如 IRD 证明、经营账目）在那一天读作未答：参与复核的人在那一天只能靠这类证据表明承诺时，同表也不给，即使最晚的一天正是他自己的日期；单人和没有单独评估家属的同表不复核，仍按推算日给，假定证据在那一天成立（见第 4 节第 12 条，统筹决定接受）。澳大利亚依据的主申请人按那一天复核时，到埠居民签的持有记录只核实到 `australianPrvVerifiedOn`，那一天晚于核实日时 `NZ-P2-1` 待确认，同表仍不给。
- 入籍的非澳大利亚推算只在标准时间线可用时给（已知在境、标准首次入境类别等）；太平洋配额、AIP 子女等特殊首次入境类别没有。
- 阻断项按那一天重算与同表复核时，所在地的答案换成各人已录入行程推出的那一天所在地（行程之外与出入境当天按在新西兰），推不出时去掉（agy214-1）；其余答案按原样读（递交时的签证、品格、附加条件等视为那天仍是同一答案；例如评估日仍在生效的保护令视为那天仍在生效，评估日未满足的入籍附加条件视为那天仍未满足），按区间作答的答案在另一日期读作未答（不会阻断）。
- `NZ-TRAVEL` 的日期一律不回写（见第 4 节第 1 条）。
- `decodeStoredDraft` 不会出现 `migrated`（只有第 1 版）；旧答案按 `upgradeAnswers` 升级后严格读取通过的，计为 `intact`。
- 与严格读取一样，宽松恢复不检查草稿不显示、但规定隐藏后保留的答案（如未主张的承诺途径的证据）。

## 2. 怎么验证的

- 收尾门禁（终版代码，串行）：`pnpm --filter web typecheck`、`pnpm --filter web lint`、`pnpm --filter @uk-immigration/engine typecheck` 退出码 0；引擎全部单测 78 个文件 7,725 项通过（1 项原本跳过）；`apps/web` 全部单测 92 个文件 4,948 项通过；另跑游戏 1,632 项、政策参数 69 项通过。`pnpm baselines:update` 后基线没有变化（第 2 个提交的基线变化见上，已核对只来自两个新字段）。每次提交都经过仓库的敏感信息检查钩子。
- 新测试 `apps/web/test/new-zealand-machine.test.ts` 19 项：依赖图只到新西兰与共享纯模块；去掉 `window`、`URL`、`URLSearchParams`、`structuredClone` 后各函数照常运行；scope 的 10 个值与名称、三个模板与跨组合的步骤和结果、锁定后不能改目标、不显示的步骤没有题目错误与编辑、无效范围抛错；步骤导航（最后一步重查、`resume`）；各题型的标签、值与 `state`（布尔、数字选项、多选以上都没有、日期或固定选项、包装成对象的日期、组、列表、值列表、四项一组、区间提示、文本）；分段 `notice`；编辑写回（同日再次出境按出境日保留与恢复、区间确认、作废隐藏答案、改评估日换回税务答案、值列表与以上都没有、日期或固定选项、列表增删与确认没有、未知或隐藏的题目与不接受的值原样返回）；校验文案中英文与网页的文案键；规范化答案；结果的栏、日期类型与回写（`filing`、`timeOnly`、`travel`、`obligationMet`），阻断项按当天核对（s9A 禁期在年限满期日前结束时不阻断）；网页结果与 `run` 的检查项一致；宽松恢复的 `intact`、`partial`、`unreadable` 与丢弃清单、全部行被丢弃的列表回到未答；中英文文案完整、英文不含中文。
- 原有测试 `new-zealand-questionnaire.test.tsx`、`new-zealand.test.tsx`、`date-input-max.test.tsx`、`share-backup.test.tsx`、`new-zealand-game.test.tsx`、`new-zealand-compat.test.ts` 全部通过，断言不改（取数方式的一处改动见 `cc8e9a19`）。
- 新旧问卷页对照（临时测试，不提交）：把 `main` 的问卷页与 `nz-fields.tsx` 放在临时目录，与新页面在 28 份草稿（旧草稿夹具 21 份、游戏角色 2 份、构造 5 份：全目标多记录、它改到另一评估日后的区间提示、全目标空白、无目标无日期、已持 PRV）的全部可见步骤、中英文、有无错误下各渲染一次，共 1,028 次，静态标记逐字节相同。按原测试的办法展开组件，在全部输入框、下拉框、勾选框与按钮上逐一触发浏览器能给出的值（下拉框的每个选项、日期框空与两个日期、数字框空与 0、5、184.5、文本框空与带空格的代码、勾选框取反、按钮点击），共 15,588 次，合并补丁后的草稿（评估日、目标、答案）全部相同。
- 打包与耗时：见 1.5、1.6。
- 改坏验证：守护测试（子路径）、年限满期日测试（见各提交）。
- 审核修正（review214-1）：
  - 相关单测：`packages/engine` 下 `npx vitest run test/new-zealand*.test.ts test/index.test.ts` 370 项通过；`apps/web` 下新西兰的 `new-zealand-machine`、`new-zealand-questionnaire`、`new-zealand`、`new-zealand-compat` 四个文件随全量一并通过。
  - 收尾门禁（串行）：`pnpm --filter @uk-immigration/engine typecheck`、`pnpm --filter web typecheck`、`pnpm --filter web lint` 退出码 0；引擎全部单测 78 个文件 7,729 项通过（1 个文件、1 项原本跳过；比上轮多 4 项新测试）；`apps/web` 全部单测 92 个文件 4,948 项通过。
  - `pnpm baselines:update` 在两个引擎提交后各跑一次，基线都没有变化：现有新西兰基线里没有主张其他承诺方式又缺持签天数的例子，也没有带单独评估随行家属且有年限满期日的例子。
  - 守护测试改坏验证 4 次，各临时加一行再删掉：参数文件加 `import '../routes';`（引擎那项失败，多出 `policy-data/src/routes.ts`）；`new-zealand-full.ts` 加 `void import('./canada');`（引擎那项失败，报动态导入）；网页 `new-zealand-draft.ts` 加 `import './canada-machine';`、改为 `void import('./sources');`（网页那项各失败一次）。删掉后两项都通过，`git status` 无残留。
  - 引擎改动的测试按构造会在旧代码下失败：第 1 项断言 2027-11-01，旧代码给更晚的标准路线日期；第 2 项断言伴侣日期晚于 2027-11-01，旧代码给主申请人的 2027-11-01。
  - 依据页码按快照核对：SRC-070 PDF p12–13（s8(2)(a)、(c)、s8(3)）、p16（s9A，见 SOURCES.md 登记备注）；SRC-231 PDF p12（s9A）、pp12–13（s8(2)(c)）、p15（保护令）；SRC-072 RV2.5(d) 按 SOURCES.md 登记备注。
- 审核修正（review214-2）：
  - 相关单测：`packages/engine` 下 `npx vitest run test/new-zealand*.test.ts test/index.test.ts --testTimeout=60000` 6 个文件 375 项通过；`apps/web` 下 `new-zealand-machine`、`new-zealand-compat`、`new-zealand` 三个文件 102 项通过。
  - 收尾门禁（串行）：`pnpm --filter @uk-immigration/engine typecheck`、`pnpm --filter web typecheck`、`pnpm --filter web lint` 退出码 0；引擎全部单测 78 个文件 7,734 项通过（1 个文件、1 项原本跳过；比上轮多 5 项新测试）。
  - `pnpm baselines:update` 在三个引擎提交后各跑一次，基线都没有变化（现有新西兰基线里没有承诺方式已满足而持签未满、且带未来出境或宗教工作者的例子，也没有带随同者家属的同表年限日）。第一次跑时网页那步里日本的一项基线测试超过 5 秒默认时限（与本轮无关的机器负载），之后三步都按脚本原命令加 `--testTimeout=60000` 分别跑完。
  - 改坏验证：把第 1、2 项的判断临时改回旧逻辑（`NZ-P2-2` 为 `MET` 就用 `prvHeldDate`；随同者照旧参与比较），普通路线复现、税务路线、随同者三项失败；把 `religiousFrom` 条件临时去掉，宗教工作者一项失败；改回后全部通过，`git diff` 无残留。"单独评估家属 `NOT_MET`/`UNKNOWN` 时取其日期"与"家属无日期时不给"两项在旧代码下也通过（补覆盖，不是复现）。
- 审核修正（review214-3）：
  - 相关单测：`packages/engine` 下 `npx vitest run test/new-zealand*.test.ts test/index.test.ts --testTimeout=60000` 6 个文件 393 项通过（比合入 main 后多 4 项新测试）；`apps/web` 下 `npx vitest run test/new-zealand-machine.test.ts test/new-zealand-compat.test.ts test/new-zealand.test.tsx test/new-zealand-questionnaire.test.tsx --testTimeout=60000` 4 个文件 216 项通过。
  - 收尾门禁（串行）：`pnpm --filter @uk-immigration/engine typecheck`、`pnpm --filter web typecheck`、`pnpm --filter web lint` 退出码 0；另跑引擎 lint，退出码 0。
  - `pnpm baselines:update` 在两个引擎提交后各跑一次，基线都没有变化。
  - 改坏验证：去掉同表复核（条件恒真），新增两例与任务 216 暂停日用例（中英文各一）共 4 项失败；恢复原捷径（不看宗教工作者 5 年），新增的单人与同表两项失败；临时去掉 `prvHeldDate` 的 `religiousFrom`，改写后的宗教工作者投资一项失败。改回后全部通过，`git diff` 无残留。
  - 审核的探针在新代码上：probe3、probe6、probe8、probe9 不再给年限满期日（原分别为 2027-07-01、2027-07-01、2028-05-24、2027-11-01）；probe1、probe7 单人给 2028-06-01（原不给），加独立获签伴侣时同表给 2028-06-01（原 2028-02-29），回写后路径为 `MET`；probe5 的原时间线照旧给 2030-11-01（走标准推算）。
- 审核修正（agy214-1）：
  - 相关单测：`packages/engine` 下 `npx vitest run test/new-zealand*.test.ts test/index.test.ts --testTimeout=60000` 6 个文件 396 项通过（比 review214-3 多 3 项新测试）；`apps/web` 下 `npx vitest run test/new-zealand-machine.test.ts test/new-zealand-compat.test.ts test/new-zealand.test.tsx test/new-zealand-questionnaire.test.tsx --testTimeout=60000` 4 个文件 218 项通过（多 2 项）。
  - 收尾门禁（串行）：`pnpm --filter @uk-immigration/engine typecheck`、`pnpm --filter web typecheck`、`pnpm --filter web lint`、`pnpm --filter @uk-immigration/engine lint` 退出码 0；`apps/web` 全部单测 `npx vitest run --testTimeout=60000 --maxWorkers=4` 93 个文件 4,988 项通过。
  - `pnpm baselines:update` 在三个引擎提交后各跑一次，退出码 0，基线都没有变化（现有新西兰基线里没有评估日在已录入出境中且有年限满期日的例子，也没有带境内获批独立家属或今天已满足的投资类主申请人的同表年限日）。
  - 改坏验证（各临时改一处再改回，`git diff` 无残留）：`blockersOn` 改回原样带答案重算，网页新增一项失败（`writeBack: false`，入籍被 `NZ-P3-1-STATUS`、PRV 被 `NZ-RV-FORMER` 阻断）；`residentRecord` 不按那一天读所在地，引擎同表复核一项的两组断言各自失败；`prvTimeDateOf` 恢复无条件看澳大利亚依据，引擎 2 项与网页 1 项失败；去掉"路径今天已是 `MET` 就给评估日"，引擎风险 4 一项失败；在 `new-zealand-full.ts`、`new-zealand-draft.ts` 开头各加一行双引号的副作用导入，两项依赖图测试各自失败（原正则会漏掉双引号导入）。
  - 审核复现在新代码上：入籍 `timeOnly` 为 2030-06-29（审核写的 2030-07-28 是约数），`writeBack: true, blockedBy: []`；同表伴侣 2026-03-01 获签时给 2028-02-29，2020 年获签、非时间项未满足时给主申请人的 2027-11-01。

## 3. 没做或没验证的

- 没有跑 e2e 与 `next build`（按要求，统筹开 PR 前跑）；没有在浏览器里看新问卷页，只靠新旧页面的标记与处理函数对照。
- 没有在 iPhone 上运行，只在 macOS 的 `jsc` 关 JIT 下计时，在 Node 里去掉浏览器全局对象后运行。
- 网页结果页仍渲染 `CountryResult`（同一个 `presentNewZealandResult` 产生），没有改为渲染 `run` 的契约结果；两者的检查项由测试核对一致。网页结果页会显示新的"时间条件"与"仅按时间条件推算的日期"两行（与加拿大相同），没有截图核对。
- 问卷外壳 `QuestionnaireShell` 仍按原算法导航，网页校验用 `validateNzStep`；状态机的 `advance`、`back`、`goTo` 是同一份校验与同样的算法。
- 新西兰引擎引用的 32 个来源都是政府来源（立法、INZ、DIA、govt.nz、IRD、LINZ、MBIE），`secondarySources` 不变。
- 审核修正（review214-1）没有跑 e2e 与 `next build`；没有重测 jsc 耗时（同表时多算各家属的年限日，复用已有的单独评估与标准推算，不多跑引擎）；没有改动入籍阻断项的代码（第 3 项只改文档）。
- 审核修正（review214-2）没有跑 e2e、`next build` 与 `apps/web` 全部单测（只跑了新西兰三个文件）；没有重测 jsc 耗时（`prvTaxDate` 用试点里已算出的 `tax`，`commitmentMet` 只多判一两次）。
- 审核修正（review214-3）没有跑 e2e、`next build` 与全量单测（按要求，本机另有会话），没有在浏览器里看；没有重测 jsc 耗时（同表且有单独评估家属、日期晚于评估日时，多算一次主申请人与这些家属在那一天的 PRV，不多跑整个引擎）。同表复核不满足时不往后另找日期（按要求）。
- 审核修正（agy214-1）没有跑 e2e 与 `next build`（按要求），没有在浏览器里看；没有重测 jsc 耗时（`nzRequestOn` 只按日期改写几项答案，不多跑引擎；主申请人今天已满足时可能多一次同表复核）。风险 2、5 与建议 4 按统筹决定不改代码。

## 4. 发现与建议（范围外，不实现）

1. `NZ-TRAVEL` 选"变更旅行条件"或"失效后再次申请"时，`MET` 当天实际是可以递交这份申请的日期，比 `travel` 更像 `filing`。按统筹的表与最保守的做法先一律记为 `travel`、不回写；若 App 要回写，可按 `resident.travel.action` 分开。
2. 网页结果页给 Active Investor Plus 投资条件目标的 `MET` 日期仍用通用标签"最早可申请日期（推算）"，状态机用"预计满足条件的日期"。网页的 `earliestLabel` 按路径固定，要对齐需按草稿给标签。
3. 契约扩展可能与别国会话冲突：澳大利亚问卷也有"日期或固定选项"（`null-date`、`status-date`），合并时宜统一成同一种 `alternative` 形态；`machine.ts`、`packages/engine/test/index.test.ts`、两个 `package.json` 的 `exports` 与 `canada-machine.ts` 的编辑动作分支都会有文本冲突。
4. 年限满期日的阻断项重算每次跑整个引擎（关 JIT 约 50–70 ms 一次）。技术与家庭类答案也会影响递交资格的回退值（`evaluateNewZealandFull` 用 Green List、行业与投资者答案补递交时的签证与所在地），所以不宜只算居民路径；PRV 与入籍的日期相同时可共用一次（agy214-1 建议 4，统筹决定本轮不做）。
5. 状态机包带上了全部国家的来源表（`sources.ts`、`source-pages.ts`，约 120 KB），与任务 206 的发现相同，可按国家拆分。
6. 严格读取与宽松恢复都不检查"隐藏后保留"的答案（`retainWhenHidden`），格式不对的旧值会一直留在草稿里，重新显示时才由校验报出。可在两种读取里一并检查。
7. 网页本机草稿仍用严格读取，一处不合即整份不读；`restoreNzDraft` 已能宽松恢复，网页可另开任务改用（与任务 206 第 4 节第 3 条相同）。
8. 新西兰的分段记录清空后保留空对象（原页面行为，原测试依赖），与加拿大"空记录与上层一并去掉"不同；引擎与规范化答案不受影响，契约文档已写明。若要统一，需同时改那一项测试的取数方式。
9. 引擎的入籍 `NZ-P3-1-STATUS` 不读驱逐责任，所以驱逐责任不阻断入籍的年限满期日；s8(2)(a) 的"可无限期留在新西兰"与驱逐责任的关系可由规则审核确认。
10. （review214-1，review214-2 更新）`NZ-P2-2` 在评估日已靠税务方式满足时，现在按每段 41 天推算（`prvTaxDate`）；评估日尚未满足但主张了税务居民路线时，仍用标准路线（每段 184 天）。若要给，须同时判断税务证明是否覆盖那一天的区间，属于规则口径，留待规则审核。安家方式（RV2.5.20(a)(i)–(ii)）的区间日期同样没有单独推算。
11. （review214-1；agy214-1 已修）原写"随行家属是澳大利亚依据（未确认依据）时年限满期日不给"。agy 指出影响远不止于此：问卷不问家属的 `australianPrvBasis`，经问卷提交的境内获批普通类别独立家属都会因此丢失日期。现在家属的年限满期日与其单独评估一致，不看澳大利亚依据（`d9003cb5`）。若要让家属也按澳大利亚依据评估，需在问卷里问家属这一项并同时改单独评估。
12. （review214-3；agy214-1 风险 2，统筹决定接受）同表复核按原样读答案，按区间作答的证据（IRD 证明、经营账目等）在复核那天读作未答。于是只靠税务等方式表明承诺的主申请人（或单独评估的家属）一旦与单独评估的家属同表，即使最晚的一天正是他自己的日期也不给；单人时却按推算日给（假定证据在那一天成立）。按"不给偏早日期"先这样做。若要与单人一致，可让日期正是最晚一天的人不复核，或复核时按单人同样的假定读这类证据。统筹决定：接受（agy214-1 风险 2）。
13. （agy214-1）网页 what-if 改评估日时（`apps/web/lib/new-zealand-whatif.ts`）也按行程改写所在地答案，与 `nzRequestOn` 的读法相同，但行程推不出时保留原答案、也不改随行家属的答案。两处可统一为引擎的 `nzRequestOn`；what-if 是否该在推不出时保留原答案，属于界面口径，本轮不动。
