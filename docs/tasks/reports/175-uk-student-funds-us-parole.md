# 任务 175 · 英国 Student 资金证明、美国旧假释答卷与 SRC-421

## 1. 做了什么

### 建议的 commit · Fix: 按递交日核对英国 Student 资金证明（任务 175）

- 资金参数与政策变更提示：`packages/policy-data/src/parameters/uk-student-funds.ts`、`packages/policy-data/src/index.ts`、`packages/policy-data/src/data/policy-changelog.ts`。
- 引擎与输入：`packages/engine/src/rules/current-law/student-funds.ts`、`packages/engine/src/{country-result,types,index}.ts`。
- 问卷与来源链接：`apps/web/app/uk/simulate/steps/{episodes,student-funds}.tsx`、`apps/web/i18n/{en,zh-CN}.ts`、`apps/web/lib/{questionnaire,uk-draft,sources}.ts`。
- 回归与登记：`packages/engine/test/uk-student-funds.test.ts`、`apps/web/test/uk-student-funds.test.tsx`、`docs/{SOURCES,pending-details}.md`、`PROGRESS.md` 第 2540 行。主分支旧答卷对照随下一组的共用回归提交。

**复现。** 在 `origin/main` 选择英国居留记录的 Student 主申请人，原问卷只存路线、角色及许可日期，现行法 Long Residence 可以计入该段居住，Earned Settlement 将 Student 归入不计时路线。引擎、问卷与政策页之前没有 Student 资金核对。用当前及历史 Student、后转 Skilled Worker、Student dependant 和纯 Skilled Worker 的历史记录捕获主分支结果。

**改法与来源。** 在既有 Student 主申请人居留记录下添加可选答项。每段记录的资金核对列在现行法详情，属于独立信息项，定居结果和日期沿用原计算。伦敦、伦敦外月额和住宿订金上限按实际递交日择档。寄宿制私立学校使用未付学费和寄宿费。其他课程使用 CAS 所列未付课程费与生活费，按月向上取整并设上限。只扣除已向学生担保人支付且未重复冲减的合资格住宿订金。账户资金按最新证据截止余额日核对连续持有及证据日期窗口，合资格官方资助与贷款可组合；贷款证明另核对函件日期。境内持许可居住满规定时长及 Student Union Sabbatical Officer 适用 ST 12.1–12.2。

| 核对项 | 参数或处理 | 原文定位 |
| --- | --- | --- |
| 直接前一档 | 2025-11-11 起至 2026-11-29，伦敦 £1,529／月、伦敦外 £1,171／月、住宿订金上限 £1,529。 | SRC-716 `#implementation`、`#changes-to-appendix-student` APP ST3–ST5、SRC-048 `#implementation` |
| 新档 | 2026-11-30 起，伦敦 £1,570／月、伦敦外 £1,203／月、住宿订金上限 £1,570。生效前已递交保留旧规则。 | SRC-048 `#implementation`、APP ST8–ST10；SRC-051 ST 12.3–12.4 |
| 所需资金及免出示 | ST 12.1 境内持许可居住 12 个月、ST 12.2 Sabbatical Officer，课程月数上限 9 个月，合资格学费及订金凭据按 CAS 和担保人收据。 | SRC-051 ST 12.1–12.5；SRC-052 Student: financial requirement 的 Course fees、Accommodation deposits、Boarding students |
| 金额和期限证据 | 账户余额覆盖连续 28 天，最新证据距递交不超过 31 天。可组合合资格账户、官方资助、贷款。贷款函距递交不超过 6 个月。 | SRC-051 ST 12.6；SRC-715 FIN 1–5、7.1–7.3、8.1–8.3、9.1–9.2 |

**与 main 的差异。** 仅 Student 主申请人的现行法详情增加资金检查，旧记录没有递交日则显示 `UNKNOWN`。问卷、分享和引擎通过共用条件选择资金字段，改递交日保留本机数据并重新核对日期。定居检查逐项与主分支一致。资金检查由网页问卷调用，游戏内评估和序列化存档继续只用原定居引擎。英国政策页增加带来源的 HC 584 提示。测试包括 `Student rates and deposit caps for filing on %s in %s`、`Student account evidence from %s through %s is %s at filing`、`Student proof combines dated account funds, eligible sponsorship, and a valid loan`、`Student exemptions, missing answers and out-of-range historical applications stay distinct`、`Student funds questions, share and engine follow the same Student main record`、`Student filing-date edits keep local evidence and reevaluate the date windows` 和 `task 175 preserves UK settlement checks from origin/main`。

### 建议的 commit · Fix: 要求美国旧答卷重新确认实际假释返美（任务 175）

- 引擎：`packages/engine/src/united-states-full/{fees,index,types}.ts`、`packages/engine/src/index.ts`。
- 问卷与草稿：`apps/web/i18n/countries/united-states-form.ts`、`apps/web/lib/{united-states-draft,united-states-fields}.ts`。
- 回归与登记：`packages/engine/test/united-states-full.test.ts`、`apps/web/test/united-states.test.tsx`、`apps/web/test/task175-compat.test.ts`、`apps/web/test/fixtures/{uk,us}-task175-origin-main.json`、`docs/pending-details.md` 的 PD-276、`PROGRESS.md` 第 2541 行。

**复现。** 用 `origin/main` 编码含 `pendingI485AdvanceParole` 的旧草稿和分享链接。旧答是的假释费为 `MET`，金额说明为零。旧答否输出 `UNKNOWN`，但文案已排除该项例外。两个结果都把一项旧的文件申领事实当成了返美事实。

**改法与来源。** 新题 `returnedOnAdvanceParoleWithPendingI485` 询问在 I-485 待决期间临时出境并实际凭 advance parole 返美。问卷显隐、分享及引擎通过同一判断限定为选择 H.R. 1 假释费时启用。旧答是和答否均不可沿用，申领经历无论怎样回答都无法确定是否曾按本次法律条件返美。缺新版答案输出 `UNKNOWN` 并提示重新确认。新版答否则明确排除此项例外，实际假释及其他例外仍按现有 `UNKNOWN` 处理。依据 SRC-319，90 FR 48318–48319，III 第 7 项 `#p-34` 与 IV，以及 SRC-316 G-1055，Appendix B 物理 pp49–50。

**与 main 的差异。** 假释费用检查的旧答是由免缴变为待确认，旧答否与留空均显示新版确认提示。其他 H.R. 1 金额、路径状态、日期和检查逐项一致。测试包括 `task 175 preserves US origin/main checks and reconfirms legacy parole`、`task 175 rejects malformed US parole confirmation`、`task 175 opens the US game save and ending link generated on origin/main` 和既有 `review166-4: H.R. 1 date applicability` 表驱动测试。新答是、明确答否、缺答、切换费用后本机保留和分享过滤均有覆盖。

### 建议的 commit · Docs: 更新 SRC-421 正文快照并核对德国定居门槛（任务 175）

- 文件：`docs/SOURCES.md` 的 SRC-421 行与说明、`PROGRESS.md` 第 2542 行和本报告。共同文件按各组对应的导出、来源登记、PD 与进度小节分开暂存。

**复现及改法。** 旧快照标题为 `Radware Page`，没有指南正文。新快照含原德文标题与各路线小节，已回算 SHA-256 为 `94aa485d056dd68503a72035170ec79e65ef7406e9eb2568d9adce133326399a`。登记改指 2026-12-02 的浏览器渲染 DOM 序列化副本，旧验证页仅留抓取记录。逐项回读参数与检查，德国评估的代码和规则沿用主分支。

| 路径 | 指南正文 SRC-421 | 现有参数与检查 | 法律依据 SRC-100 |
| --- | --- | --- | --- |
| 一般定居 R01 | 指南未单列 § 9 一般定居标准。文末五年及 60 个月属于 Daueraufenthalt-EU 小节。 | `generalYears` 5 年、`generalContributionMonths` 60 个月、`settlementGerman` B1。 `DE-C13`、`DE-C05`、`DE-C08` 与法条一致。 | §§ 9 Abs. 2 Satz 1 Nr. 1、3、7、2 Abs. 11 |
| Fachkräfte R02 通常档 | Fachkräfte 资格段列 3 年、36 个月、B1。 | `skilledYears` 3 年、`skilledContributionMonths` 36 个月、`settlementGerman` B1。 `DE-C15-time`、`DE-C17`、`DE-C08` 一致。 | §§ 18c Abs. 1 Satz 1 Nr. 1、3、4、2 Abs. 11 |
| Fachkräfte R02 德国毕业档 | Ausbildung oder Studium 小节列 2 年、24 个月、B1。 | `skilledTrainedYears` 2 年、`skilledTrainedContributionMonths` 24 个月、`settlementGerman` B1。同组检查一致。 | §§ 18c Abs. 1 Satz 2、Satz 1 Nr. 4、2 Abs. 11 |
| Blaue Karte EU R03 | Blaue Karte EU 小节列合格就业并缴费 27 个月配 A1，B1 缩短至 21 个月。 | `blueCardMonths` 27、`blueCardB1Months` 21、`blueCardLanguage` A1／B1。 `DE-C19-time`、`DE-C19-months`、`DE-C20` 一致。 | §§ 18c Abs. 2 Sätze 1、3、2 Abs. 9、11 |

## 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 与 `pnpm --filter web build` 均退出 0。error-report 3 项、policy-data 69 项、engine 7,280 项、game 1,632 项、web 3,064 项及仓库脚本 34 项通过。engine 有 1 项既有跳过。构建生成 84 个静态页面，包含英国问卷与政策页、美国问卷和结果页。
- `git diff --check`、`node scripts/check-sensitive.mjs --all` 与使用同一检查器扫描新增文件均通过。
- `origin/main` 与工作树干净 HEAD 同为 `f1757bcb0e04a67d8c0670c49316b04237dab14f` 时，用原问卷编码、存档和评估入口捕获 8 组英国和 24 组美国答卷、旧链接及一份美国游戏旧存档和对应结局链接。测试对照原答卷、本机草稿、`#s=` 和 `#draft=` 的每项检查、来源、解释、路径及日期，并单独断言本次有意差异。
- 定向引擎 1,026 项通过，定向 Web 263 项通过。十二国在 `source-page-links.test.ts` 中的评估输出指纹全数匹配，原快照无须更新。英国游戏 `graduate matches the pre-pack quarterly results, event sequence and final save` 的既有指纹也保持一致。
- 从官方 HTML 定位 HC 584、HC 1333、Appendix Finance 及 90 FR 假释公告。分别回算新旧德国快照及英国新增快照的 SHA-256，回读德国指南各小节、AufenthG 法条及本仓库现有检查。

## 3. 没做或没验证的

- e2e（端口 4546）及浏览器验收由统筹执行。Git 暂存、提交和推送由统筹办理。
- `2026-12-02-uk-immigration-rules-appendix-finance.html` 与 `2026-12-02-uk-hc1333-statement-of-changes.html` 已归档。审核修正时从 `policy-sources/` 回算两份 SHA-256，均与 SRC-715、SRC-716 登记一致。
- 更早的 Student 历史费档需核对当时规则与过渡，早于所建档位时为 `UNKNOWN`（PD-573）。ST 12.7 对递交后资金大幅下降的程度没有量化标准，保留个案核实（PD-574）。已填英镑金额须是按递交日适用汇率核对的金额。美国其他假释例外和实际缴款通知仍依个案核对（PD-276）。

## 4. 发现与建议

- SRC-421 的德国毕业档把合格许可列为 §§ 18a、18b、18d，§ 18c Abs. 1 Satz 2 缩短第 1 句第 1 项的期限，该项另含 § 18g。Fachkräfte 与蓝卡小节的简述也省略了法条允许的同等养老保障，蓝卡就业须按 § 18g 核对并匹配同期缴费。保持现有法条口径，具体证据按主管机关认定。
- Student 资金检查使用已有主申请人居留记录。Student dependant、Child Student 和完整签证资格核对属于单独路径。

## 审核修正（review175-1）

### 1. 做了什么

- **建议的 commit · `Fix: 修正英国 Student 资金计算与分享（review175-1）`**。普通住宿订金只冲减生活费，寄宿制私校直接按一个学年的未付学费和寄宿费核算。按最新证明的文件日期核对 31 天窗口，按同一文件的余额截止日倒算连续持有 28 天。缺少会影响结论的材料时为 `UNKNOWN`。问卷、分享和引擎共用字段分支，本机保留已填答案。补上跨地点择档、ST 22.1 差异化举证，以及递交日改动后的外币重算提示。依据 SRC-051 ST 12.3–12.6、ST 22.1，SRC-052 的 `Partially paid course and accommodation fees` 与 `Location of study`，以及 SRC-715 FIN 1、7.1–7.3。
  - 文件为 `apps/web/app/uk/simulate/steps/student-funds.tsx`、`apps/web/i18n/{en,zh-CN}.ts`、`apps/web/lib/questionnaire.ts`、`apps/web/test/uk-student-funds.test.tsx`、`packages/engine/src/types.ts`、`packages/engine/src/rules/current-law/student-funds.ts`、`packages/engine/test/uk-student-funds.test.ts`、`packages/policy-data/src/parameters/uk-student-funds.ts`、`docs/SOURCES.md` 英国段、`docs/pending-details.md` PD-574 和 `PROGRESS.md` 2543。
- **建议的 commit · `Fix: 将美国假释费例外绑定到本次获准假释（review175-1）`**。按本次实际获准假释日期绑定确认，核对该次是否因临时旅行返美而获准假释，以及当时是否为依据 INA §245 合法提出调整身份申请的人。旧题的答是、答否及与当前日期不符的答案均须重新确认。明确答否则排除此项例外，其他例外及金额仍待核实。只更改日期后再切回原值，可恢复本机的原确认。确认没有条件绿卡、因此取消条件路径不评估费用时，本机假释资料也会从分享省略。依据 SRC-319，90 FR 48318，III 第 7 项（`#p-34`）和 IV，以及 SRC-316 G-1055 Appendix B 第 7 项（物理 pp49–50）。
  - 文件为 `apps/web/app/united-states/simulate/fields.tsx`、`apps/web/i18n/countries/united-states-form.ts`、`apps/web/lib/united-states-{draft,fields}.ts`、`apps/web/test/{task175-compat.test.ts,united-states.test.tsx}`、`packages/engine/src/index.ts`、`packages/engine/src/united-states-full/{fees,index,types}.ts`、`packages/engine/test/united-states-full.test.ts`、`packages/policy-data/src/parameters/united-states-2026-11.ts`、`docs/SOURCES.md` 美国段、`docs/pending-details.md` PD-276、`PROGRESS.md` 2544 和本报告。

### 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过，共 12,157 项通过、1 项既有跳过。`pnpm --filter web build` 生成 84 个静态页面。`git diff --check` 与 `node scripts/check-sensitive.mjs --all` 通过。
- 用当前 `origin/main`（`8e193884`）重新生成 8 组英国和 24 组美国旧链接，逐字节匹配原夹具。也核对了美国旧结局链接。修正分支仍从原输入、本机草稿和两种旧链接入口逐项对照结果。英国定居检查保持一致，美国有意差异限于假释费例外。
- 定向 Web 测试通过 224 项，覆盖被隐藏字段的分享过滤、境内居住豁免、订金和账户证明、假释日期匹配与切换、取消条件路径明确不适用、两代旧美国答项及新题缺答和答否。
- 从 `policy-sources/` 复算 SRC-715、SRC-716 快照的 SHA-256，均与登记一致。

### 3. 没做或没验证的

- 浏览器截图和 e2e 验收由统筹完成。两组代码合为提交 `dd281ad2`，本节补记的验收结果已进入 `f01e6095`。
- 外币金额仍须按实际递交日人工核对（PD-574）。美国其他假释例外和实缴金额依主管机关认定及通知（PD-276）。

### 4. 发现与建议

- 仅凭分享链接改日期或改变分支时，若新情景需要先前省略的证据，应补填对应答项。本机草稿保留这些材料。旧英国资金答卷如果只填过余额截止日，依赖该笔账户资金时须补填证明文件日期。

## 审核修正（review175-2）

### 1. 做了什么

- **建议的 commit · `Fix: 按实际获准日核对美国假释费生效日（review175-2）`**。H.R. 1 假释费自 2025-10-16 起适用于实际获准的假释。更早获准时，结果显示费用不适用，问卷隐藏 INA §245 例外题，分享保留获准日期并省略例外答案及其绑定日期。本机草稿保留已填答案，切回原日期时恢复使用。获准日缺失仍为 `UNKNOWN`。依据 SRC-319，90 FR 48317 DATES（`#p-4`）、48318 III（`#p-26`）。[DHS 公告](https://www.govinfo.gov/content/pkg/FR-2025-10-16/pdf/2025-19564.pdf)
  - 文件为 `packages/policy-data/src/parameters/united-states-2026-11.ts`、`packages/engine/src/united-states-full/fees.ts`、`packages/engine/test/united-states-full.test.ts`、`apps/web/i18n/countries/united-states-form.ts`、`apps/web/test/united-states.test.tsx`、`docs/SOURCES.md`、`docs/pending-details.md`、`PROGRESS.md` 第 2545 项和本报告。

### 2. 怎么验证的

- 表驱动测试覆盖生效日前一天及当天，分别验证例外缺答、答否和答是。修正前生效日前三组均能复现错误。Web 回归验证改期后的题目显隐、分享、本机草稿及切回原日期。
- 从 `origin/main`（`0d1e14db`）的独立源码副本复核 8 组英国和 24 组美国旧链接及原结果指纹、美国旧结局链接，共 34 项通过。
- 首轮全仓验收发现新增参数的 PDF 链接未列入站内来源登记。改用 SRC-319 登记公告的 DATES 锚点后，266 项定向 Web 测试全部通过。
- 设置 `VITEST_MAX_WORKERS=4` 后重跑 `pnpm lint && pnpm typecheck && pnpm test`，12,163 项通过，1 项既有跳过。
- `pnpm --filter web build` 导出 84 个静态页面。`git diff --check` 和 `node scripts/check-sensitive.mjs --all` 通过。

### 3. 没做或没验证的

- 浏览器验收、e2e 和 Git 提交由统筹办理。SRC-319 已有归档快照，本轮复用并核对 SHA-256。
- 英国 Student 账户证据仍按 SRC-715 FIN 7.1–7.3，以证明文件日期核对 31 天窗口，以余额截止日倒算持有期。SRC-052 个案指引用持有期结束日描述 31 天窗口。若文件日期在窗口内、余额截止日在窗口外，实际材料仍需个案确认。这一差异作为已知限制保留。[Appendix Finance](https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-finance#dates-of-financial-evidence) · [Home Office 个案指引](https://www.gov.uk/government/publications/student-route-caseworker-guidance/student-and-child-student#student-financial-requirement)

### 4. 发现与建议

- 美国其他法定假释例外及实际应缴金额仍依主管机关认定和通知，详见 PD-276。

## 合并 main 后更新基线

### 1. 做了什么

建议提交 **`Test: 合入主分支后更新英美来源链接基线（任务 175）`**。

- `apps/web/test/fixtures/source-links-task169-main.json` 更新 `untouchedLinks.uk` 和 `untouchedLinks.us`。
- `PROGRESS.md` 第 2546 项和本节记录差异归因及验收结果。

### 2. 怎么验证的

- 首轮 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 的 lint 和类型检查通过。Web 3,284 项中，只有 `source-page-links.test.ts` 的英美链接指纹两项失败。单独补跑被中断的 `node --test scripts/`，34 项通过。
- 用 `git archive` 分别导出合并后的 `origin/main`（`53f75e0b`）和任务分支（`96b7c5f9`），在 `<scratchpad>` 用任务 169 的同一采样方式导出十二国的引用与实际链接。main 的十二国指纹均匹配旧夹具。任务分支的去重引用由 3,014 条增至 3,021 条。两边共有引用的链接与顺序相同，其余十国的引用清单逐项相同。
- 英国新增六条引用，来自任务 175 的 Student 资金政策变更记录。对应 SRC-048 Implementation、APP ST8–ST10，SRC-716 Implementation、APP ST3–ST5，SRC-051 ST 12.3–12.5 和 ST 12.6，SRC-052 Partially paid course and accommodation fees，以及 SRC-715 FIN 1–5、7.1–7.3、8.1–8.3。
- 美国细化 SRC-316 G-1055 Appendix B pp49–50 第 (7) 项与 SRC-319 90 FR 48318 III 第 (7) 项及 IV 的引用定位，两条链接各自的落点均与 main 一致。新增 SRC-319 90 FR 48317 DATES 及 48318 III 的生效日引用，链接定位到 `#p-4`。三处均对应任务 175 已审核的假释费改动。
- 任务 169 的 72 组评估快照和 16 个旧档场景、任务 170、172、173、174、175 的旧档兼容测试，以及任务 176 的对比页兼容测试均通过。夹具沿用旧档基线提交、输入及评估指纹。
- 导出 `VITEST_MAX_WORKERS=4` 后重跑完整验收，退出码为 0，共 12,369 项通过，1 项既有引擎测试跳过。Web 3,284 项全部通过，包含首轮失败的两项。`git diff --check` 和 `node scripts/check-sensitive.mjs --all` 均通过。

### 3. 没做或没验证的

- 本次文件差异限于两条链接指纹和记录。e2e、远端 CI 和 Git 暂存、提交、推送由统筹处理。

### 4. 发现与建议

- 逐条核对的差异均来自任务 175 已审核的引用改动。
