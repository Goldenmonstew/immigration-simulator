# 任务 191 · Skilled Worker 英国出生子女与定居薪资 row E

Tier 2 (General) 的许可生效日与 CoS 判定以本报告的「审核修正（review191-7）」为准。

## 1. 做了什么

建议的提交标题为 `Feat: 补齐 Skilled Worker 英国出生子女定居与薪资 E 行（任务 191）`。

| 条目 | 原文定位及实现 | 与 origin/main 的输出差异 |
| --- | --- | --- |
| PD-055 · `CL-SW-CHILD`、`CL-SCOPE`、`CL-ENGLISH` | SRC-004 SW 37.1–37.2、39.1(b)(ii)、39.2(b)、39.4、41A.1、44.1–44.2、45.1；SRC-018 CHI 1.1–1.2、1A.1、2.1、4.1–4.4；SRC-790 `#lead-applicant-immigration-status`、`#parental-relationship`。核对主申请人定居时持 Skilled Worker 许可、子女此前在英国出生、完整出生证件、年龄与上次许可、非独立生活、照护、另一位家长或例外，以及英国境内递交。问卷支持没有当前子女许可的申请人。证据不足或须经个案裁量时给出 `UNKNOWN`，见 PD-625。 | 可评估没有当前子女许可的英国出生子女。已有当前许可、但主申请人定居时没有该许可的个案，以前因该事实失败，现在根据出生分支给出 `PASS`、`FAIL` 或 `UNKNOWN`。SW 39.1(b)(i) 的资格判定沿用既有结果。 |
| PD-080 · `CL-SW-SALARY`、`CL-SW-GOING-RATE` | SRC-004 SW 6.1(d)–(f)、14.1–14.5、24.3 row E、24.4(a)；SRC-017 Tables 2、2aa、2a、3、3a、4、5；SRC-050 §13.3–13.5、§22.4–22.5。按递交日确认五年合格期内的指定 Tier 2 (General) 担保工作，优先使用 row E。2026-12-01 前仅对符合全部条件的申请用 SW 14.5(c) 全额表，并可计入 SW 14.5(a) 合资格津贴。其余用适用的普通表。全国薪级按实际岗位、地区、薪带及工时或全职比例折算。一般薪资按可计工时上限，going rate 按全部担保工时及支付周期。 | 有 row E 答项的个案可以使用对应门槛和 going rate。过渡期限后，旧的 SOC 匹配或津贴答项不能开启该优惠。普通 A–D 行与既有薪资状态一致。英国评估、顾问包、旧草稿及分享/对比的评估指纹去掉过时的 row E 未建模说明，英国来源页加入新定位。其他国家的基线无差异。 |
| 问卷、旧草稿与分享 | 两个路径共用引擎的显隐条件与分享过滤。递交日相关答项和确认日期一同保留，改期复核，改回原日可恢复。新枚举只接受已列值，旧档缺少决定性证据时可显示 `UNKNOWN`。既有仅有常规工签薪资的表单沿用 A–D 逻辑。 | 旧档及链接版本兼容。英国游戏 Skilled Worker 角色的季度评估与最终保存状态指纹因评估说明更新，仍是 40 季度、72 个事件及同一 `timeout` 结局，事件序列相同。其他角色和结局链接基线无差异。 |

建议一并提交以下文件。

- `packages/engine/src/{aggregate,evaluate,index,types}.ts`、`packages/engine/src/rules/current-law/{english,scope,shared,skilled-worker,skilled-worker-child-birth,skilled-worker-row-e}.ts`
- `packages/policy-data/src/index.ts`、`packages/policy-data/src/parameters/current-law-2026-11.ts`、`packages/policy-data/src/data/skilled-worker-national-pay.ts`
- `apps/web/app/uk/simulate/form-kit.tsx`、`apps/web/app/uk/simulate/steps/{episodes,principal,skilled-worker-settlement}.tsx`、`apps/web/i18n/{en,zh-CN}.ts`、`apps/web/lib/{questionnaire,sources,uk-draft}.ts`
- `packages/engine/test/{current-law,skilled-worker-settlement-191}.test.ts`、`apps/web/test/uk-sw-settlement-191.test.tsx`
- `apps/web/test/__snapshots__/{compare-snapshot-compat,source-page-links,task175-compat}.test.ts.snap`、`packages/engine/test/__snapshots__/bilingual.test.ts.snap`、`packages/game/test/__snapshots__/content-pack-baseline.test.ts.snap`、`docs/review/adviser-packet.md`
- `docs/{SOURCES,contracts,pending-details}.md`、`PROGRESS.md`、`docs/tasks/reports/191-uk-sw-dependants-row-e.md`

## 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过，共 12,891 项通过、1 项跳过。首次生产构建发现薪级类型需要从依赖包入口显式导出。修正类型后 `pnpm build` 通过，生成 84 个静态页面，核对英国问卷、结果页和政策页产物存在。逐字节比较受类型修正影响的两个模块编译后的 JavaScript，与全量测试时一致。修正后复跑 lint、typecheck 与 45 项相关测试，均通过。
- GOV.UK 正文、Content API 及 Statement of Changes 集合与现有官方快照交叉核对。SW 14.1–14.5、24.1–24.4、37.1–41A.1 及 CHI 1–4 逐段一致，最近一次相关 Appendix Skilled Worker 更新为 HC 584。将 SRC-017 Tables 3–5 中新录入的 150 项年额逐项与快照比对，一致。
- 子女测试覆盖 `UK-born child can settle without holding dependant permission`、`SW 39.1(b)(i) retains eligibility and its own assumptions`、`a legacy child grant starting after settlement needs birth evidence`、`parent route, birth order and filing in the UK matter`、`child evidence distinguishes no, missing, discretionary and dated answers`、`adult child needs a last child grant within the CHI 1.2 window`。
- 薪资测试覆盖 `uses full SW 14.5(c) rate for %s from %s only before the cutoff`、`row E ordinary rates include Tables 2, 2aa, 2a and national pay scales`、`Tables 3, 3a, 4 and 5 select the published rate and its own working basis`、`an unknown pre-cutoff transition is material only if applicable rates disagree`、`row E prorates going rates for all hours and caps general pay separately`、`SW 14.5(a) adds only confirmed eligible allowances before the cutoff`、`row E rejects stale evidence and leaves the ordinary salary rows unchanged`。
- 问卷测试覆盖 `task 191 reopens dated UK-born child evidence and ignores it outside its branch`、`task 191 shares row E confirmations with their original dates across the cutoff`、`task 191 filters national pay inputs by the active pay table and honours explicit no`、`task 191 rejects malformed enums and accepts legacy UK links with absent evidence`。原 A–D 薪资状态与原 b(i) 结论由直接断言及既有基线交叉检查。
- `pnpm baselines:update` 与 `pnpm --filter @uk-immigration/engine exec vitest run --maxWorkers=4 --update=all test/golden.test.ts` 已完成。逐项回读差异，现有 golden 结论 JSON 无变化。英国工签薪资说明、英国来源链接及游戏评估指纹是本次基线差异。
- `node scripts/check-sensitive.mjs --all` 与同规则的未跟踪文件检查通过，`git diff --check` 通过。两份新快照的 SHA-256 均与登记值一致。

## 3. 没做或没验证的

- 浏览器视觉验收和端口 4582 的 e2e 由统筹执行。问卷显隐及链接回读已通过自动测试覆盖。
- 暂存、commit、push 由统筹处理。来源快照在 `<scratchpad>`，登记了 URL 和 SHA-256，待移入只读参考库对应位置。
  - `2026-12-03-uk-dependent-family-members-in-work-routes.html`（SRC-790）
  - `2026-12-03-uk-appendix-skilled-worker-content-api.json`（SRC-791）

## 4. 发现与建议

- 同日出生与定居的真实先后、严重且令人信服理由的审理结论、过期许可的个案例外仍需核实（PD-625）。Row E 使用担保方确认的可计薪资和支付周期证据，出现影响结果的缺项时提示重新核对（PD-626）。Earned Settlement 子女定居的未定口径继续见 PD-063。

## 审核修正（review191-1）

### 1. 做了什么

建议的 commit 为 `Fix: 修正英国工签定居递交日复核与 Row E 缺答判定（review191-1）`。

- 在步骤 8 选择递交日后可就地确认英国出生子女的照护等资料，以及本人或主申请人的 Row E 资格与薪资证据。旧日期的答项保存在本机，明确换到新日期作答时重新填写新日期的相关证据。步骤 8 和 9 继续对应日期和主申请人。
- 按 SRC-004 SW 21.1–21.2、SW 24.3 row E、SRC-008 CR 1.1 和 SRC-792 Implementation（物理 pp. 4–5），从递交日往前检查五年窗口内的有效许可。沿用英国工签定居对合格路线和许可断档的判定，按已知 CoS 日期或许可起始日识别可能的 Tier 2 (General) 许可。Row E 可能适用且普通薪资或 going rate 检查原有明确结论时，未作答和明确留为未知都给出 `UNKNOWN`。这也是旧草稿、旧链接相对 `origin/main` 有意变化的范围。明确答「否」采用 A–D。关闭后记录的「否」在没有新增潜在 Tier 2 许可的更晚日期仍有效，避免预计申请日再提示确认。
- 既有定居年薪和 Row E 可计年薪均提示正处于适用休假中，或递交前一个月内从该类休假复工时，填写担保方确认的复工薪资（SRC-004 SW 24.4(b)、SRC-050 §22.5）。递交日、SOC 清单和工时使用带占位符的双语完整句子及各自标点。

建议一并提交以下文件。

- `apps/web/app/uk/simulate/steps/{date,episodes,skilled-worker-settlement}.tsx`、`apps/web/i18n/{en,zh-CN}.ts`、`apps/web/lib/{questionnaire,sources}.ts`
- `packages/engine/src/rules/current-law/{global-talent,shared,skilled-worker,skilled-worker-child-birth,skilled-worker-row-e}.ts`、`packages/policy-data/src/parameters/current-law-2026-11.ts`
- `apps/web/test/uk-sw-settlement-191.test.tsx`、`apps/web/test/fixtures/uk-task191-main-inputs.json`、`apps/web/test/__snapshots__/source-page-links.test.ts.snap`、`packages/engine/test/{aggregate,current-law,skilled-worker-settlement-191}.test.ts`、`packages/engine/test/helpers.ts`
- `docs/{SOURCES,contracts,pending-details}.md`、`PROGRESS.md`（2781）、本报告

### 2. 怎么验证的

- 从 `origin/main`（`1d5f9c96`）实际生成五组旧草稿、旧分享链接和中英文评估。逐项覆盖纯新规许可、已滑出窗口的 Tier 2、仍在窗口的 Tier 2，以及关闭后生效但分别持关闭前与关闭后 CoS 的情况。两组具备潜在 Tier 2 记录的普通薪资和 going rate 检查按预期变为 `UNKNOWN`；另外三组完整评估一致（对照时排除任务 191 已删除的「Row E 未建模」旧说明）。
- 问卷回归通过实际表单处理函数改递交日、补录本人或主申请人的 Row E 与子女答项，并检查结果、双语文案、数字验证、明确答「否」和改回答的恢复逻辑。引擎回归覆盖缺答、明确答否、日期与路线边界、预计申请日、复工薪资有无与金额差异。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过，共 12,912 项通过、1 项跳过。`pnpm build` 通过，生成 84 个静态页面，已核对英国问卷、结果页和政策页 HTML 产物。`git diff --check` 和敏感信息检查通过，新旧档样本文件也纳入检查。
- 已核对 HC 813 原文页码和快照 SHA-256，并核对现行 SW 24.4(b) 与办案指引 §22.5。定向重算 `baseline uk / source link targets`，唯一快照差异为英国来源链接从 273 增至 274 条。测试确认 Row E 待确认结果的 SRC-792 链接直达 PDF 物理第 4 页。

### 3. 没做或没验证的

- 浏览器视觉验收、e2e、暂存、commit 和 push 由统筹处理。
- 来源目录只读。新快照 `2020-10-22-uk-hc-813.pdf` 在 `<scratchpad>`，URL 与 SHA-256 已登记为 SRC-792，待归档。

### 4. 发现与设计说明

- 沿用任务 189 的分享设计。所选路径的日期答项携带最初绑定日期。引擎在评估时判断有效性，日期不符且证据能影响评估时为 `UNKNOWN`，改回原日期可恢复与本机草稿一致的结果。确认规则允许沿用的 Row E「否」仍有效。
- HC 813 关闭的是新申请，截止前递交的个案随后仍可获批。现有模型将两种许可合用一个路线，关闭以后才生效的旧规许可若缺旧 CoS 日期，无法仅凭起止日期识别。此限制已登记 PD-626。

## 审核修正（review191-2）

### 1. 做了什么

建议的 commit 为 `Fix: 补齐 Tier 2 保留申请与 Row E 休假提示（review191-2）`。

- 依 SRC-792 Implementation（PDF 物理 pp. 4–5）、SRC-004 SW 21.1–21.2、SW 24.3 row E 与 SRC-008 CR 1.1，在相关许可上询问是否按关闭前递交的 Tier 2 (General) 申请获批。问卷、引擎与分享共用合格期和薪资筛查。确认后分别核对历史担保职业和 Row E 薪资资料。明确否定全部候选许可时按 A–D 评估，能改变结论的缺答给出 `UNKNOWN`。PD-626 已更新。
- 支付周期的中英文提示依 SRC-050 §22.5 和 SRC-004 SW 24.4(b) 说明复工薪资口径，以及核实适用休假的日期、必要时查阅更早 PAYE 记录的方法。
- 建议提交 `packages/engine/src/{index,types}.ts`、`packages/engine/src/rules/current-law/skilled-worker{,-row-e}.ts`、`packages/engine/test/skilled-worker-settlement-191.test.ts`、`packages/policy-data/src/parameters/current-law-2026-11.ts`、`apps/web/app/uk/simulate/steps/{date,episodes,skilled-worker-settlement}.tsx`、`apps/web/i18n/{en,zh-CN}.ts`、`apps/web/lib/{questionnaire,uk-draft}.ts`、`apps/web/test/uk-sw-settlement-191.test.tsx`、`docs/{SOURCES,contracts,pending-details}.md`、`PROGRESS.md`（2782）和本报告。

### 2. 怎么验证的

- 从空白问卷验证关闭当日及其后开始的许可，覆盖 `UNKNOWN`、A–D 失败及 Row E 通过，另核对多段许可、家属的主申请人、筛查边界、改期、分享回读和双语休假提示。
- 重放由 `origin/main`（`1d5f9c96`）生成的五组草稿和分享。旧 Tier 2 许可刚滑出合格期的样例中，仍在合格期内的另一段许可现在需要核实是否属保留申请，这是本轮预期差异。其余四组沿用上一轮薪资判定。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过，12,932 项通过、1 项跳过。英国及其他国家既有结果快照无需更新。
- `pnpm build` 通过，生成 84 个静态页面，已核对英国问卷、结果和政策页的 HTML 产物。`git diff --check` 和 `node scripts/check-sensitive.mjs --all` 通过。
- 用 `pdftotext` 核对 SRC-792 物理 pp. 4–5，回读 SRC-050 §22.5，并用 `shasum -a 256` 核对两份存档，均与来源登记一致。

### 3. 没做或没验证的

- 浏览器视觉验收、e2e、暂存、commit 和 push 由统筹处理。复用已归档的官方快照。

### 4. 发现与设计说明

- 许可起止日无法证明历史申请日期及当时受担保的 SOC 2010，具体证据仍由当事人核实。新题按本轮限定的 SOC 和薪资范围触发。绑定递交日的既有答项继续随链接携带确认日期。新题记录的是单段许可的获批依据，随改期重新筛选，离开评估范围后其答案仍保存在本机。

## 审核修正（review191-3）

### 1. 做了什么

建议的 commit 为 `Fix: 修正保留申请的历史职业筛查与 Row E 工时比较（review191-3）`。

- 依 SRC-792 Implementation（PDF 物理 pp. 4–5）、SRC-004 SW 21.1–21.2、SW 24.3 row E 与 SRC-008 CR 1.1，沿用对合格期内主申请人许可的筛查。当前 SOC 命中历史清单或可经 SRC-004 SW 14.5(c) 的已有对照映射到清单时，可询问关闭前递交的保留申请。确认获批依据后另问合格期内是否有清单所列的历史 Tier 2 (General) 担保工作。已有带日期的 `qualifying` 记录这一确认，`transitionSoc` 继续记录过渡表所需的连续担保。
- 按 SRC-004 SW 24.3、SW 24.4(a)、SW 14.4 和 SRC-017 Tables 2–5，确认 Row E 适用后用当前职业查表并按实际工时折算。A–D 与 Row E 任一方向的薪资差异都能触发筛查。缺答且结论可能变化的检查为 `UNKNOWN`，已有资料给出相同结论的检查沿用 A–D。问卷和分享共用引擎筛查。选择否时保留本机的旧证据。
- 建议一并提交 `packages/engine/src/rules/current-law/skilled-worker{,-row-e}.ts`、`packages/engine/test/skilled-worker-settlement-191.test.ts`、`apps/web/app/uk/simulate/steps/skilled-worker-settlement.tsx`、`apps/web/i18n/{en,zh-CN}.ts`、`apps/web/test/uk-sw-settlement-191.test.tsx`、`apps/web/test/fixtures/uk-task191-main-inputs.json`、`docs/{SOURCES,contracts,pending-details}.md`、`PROGRESS.md`（2783）和本报告。

### 2. 怎么验证的

- 从空白问卷及引擎复现两例。历史 SOC 2010 2119 可映射到当前 SOC 2020 2162，按当前职业每周 27 小时折算到 £26,928，两项检查通过。当前 SOC 2114、年薪 £43,000、每周 40 小时的样例在 A–D 两项通过，确认 Row E 后一般薪资仍通过，going rate 门槛约 £44,266.67，检查失败。补测两项都相同和仅一项有差异的情况，以及从缺答到答否或答是、改期和链接回读。
- 用 `origin/main`（`1d5f9c96`）实际重生原五组和新增六组旧草稿、旧链接及双语评估。原五组链接及评估指纹可重现。当前回归逐一重放 11 组，核对不受影响情形的完整评估，以及可能受 Row E 影响情形的两项薪资状态。明确有关闭后 CoS、当前职业无可用对照及关闭后年薪低于 Row E 门槛的样例均无新增保留申请题。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过，共 12,947 项通过、1 项跳过。现有评估和游戏快照无需更新。
- `pnpm build` 通过，生成 84 个静态页面，确认英国问卷、结果页和政策页 HTML 均已生成。`git diff --check` 和 `node scripts/check-sensitive.mjs --all` 通过。
- 回读 SRC-004 SW 14.4、SW 14.5(c) 和 SW 24.3–24.4、SRC-017 Table 2 的两个回归职业 going rate 及 SRC-792 PDF 物理 pp. 4–5。SRC-017、SRC-791 和 SRC-792 的 SHA-256 均与登记值一致。

### 3. 没做或没验证的

- 浏览器视觉验收、e2e、暂存、commit 和 push 由统筹处理。复用已归档官方快照。

### 4. 发现与设计说明

- 职业已变动、现有 SOC 对照无法从当前职业识别的保留申请仍须按历史担保记录核实，已更新 PD-626。确认属于保留申请后仍须独立核对历史职业。
- 合格期内无 CoS 日期的关闭后许可仍可能触发筛查。取消 A–D 必须失败的限制后，原来薪资通过的 `new-worker` 和 `later-grant-with-new-cos` 样例也属于此情形，后者的最新一段许可缺 CoS 日期。已有证据可排除保留申请的对照样例输出一致。
- 沿用任务 189 的分享设计。有效路径的带日期答项随链接保留绑定日期，改期由引擎重新判断；回到原日期时链接与本机草稿得到相同结论。

## 审核修正（review191-4）

### 1. 做了什么

建议的 commit 为 `Fix: 按历史担保筛查 Row E 保留申请（review191-4）`。

- 依据 SRC-004 SW 21.1–21.2、SW 24.3 Row E、SW 24.4(a)、SRC-008 CR 1.1 和 SRC-792 Implementation（PDF 物理 pp. 4–5），在合格期内按许可记录筛查保留申请，再由申请人核实实际受 Tier 2 (General) 担保时的 SOC 2010 职业。问卷、分享与引擎复用该筛查。当前 SOC 用于选择 Row E 的 going rate，按 SW 14.4 折算工时。补充了 SRC-017 Table 2 对研发经理 `2150 → 2161` 的定位，并更新 PD-626。
- 引擎和测试文件为 `packages/engine/src/rules/current-law/skilled-worker{,-row-e}.ts`、`packages/engine/test/{aggregate,current-law,current-law-33b,residence-dates,skilled-worker-settlement-191}.test.ts`、`packages/engine/test/golden/cases.ts`。
- Web 回归及基线为 `apps/web/test/uk-sw-settlement-191.test.tsx`、`apps/web/test/fixtures/uk-task191-main-inputs.json`、`apps/web/test/__snapshots__/{source-page-links,task175-compat}.test.ts.snap`。
- 既有政策示例的许可假设补入 `packages/policy-data/fixtures/{es-p19-individual-a-public-service,es-p31-individual-b-partner-arrives-later,es-p45-individual-a-care-worker-eligible,es-p45-individual-c-care-worker-after-cutoff,p31-principal}.ts`。文档文件为 `docs/{SOURCES,contracts,pending-details}.md`、`docs/review/adviser-packet.md`、`PROGRESS.md`（2784）及本报告。
- 英国游戏评估和导出共用游戏内已知的许可事实。游戏脚本中的 Skilled Worker 获批依据明确为普通申请，保存中的时间线保留原结构。文件为 `packages/game/src/packs/uk/{assessment,rules}.ts`、`packages/game/test/{game,life,life-in-the-uk,policy-life-events}.test.ts`、`apps/web/test/game-page.test.tsx`。

### 2. 怎么验证的

- 从空白问卷填写研发经理个案。关闭前递交的申请于 2021 年 1 月获批，拟于 2026-12-03 申请定居，年薪 £30,000、每周 25 小时。验证许可步骤、递交日步骤、评估和分享回读。少了保留申请确认或历史担保确认时，两项检查为 `UNKNOWN`。明确答「否」时按 A–D 评估。证据齐全时两项均为 `PASS`，门槛分别为 £25,000 和约 £26,666.67。表驱动覆盖当前 SOC `2121`、`2134`、`2161` 和未填当前 SOC 的筛查场景。
- 从 `origin/main`（`1d5f9c96`）重生 12 组旧草稿、旧链接及双语结果。兼容测试按原有口径省去主线已过时的 Row E 未建模说明，逐一核对无需补答或已明确排除 Row E 时的完整评估。原样回读新增筛查的 `2134` 和 `2161` 样例时，两项薪资因缺少历史记录确认而为 `UNKNOWN`。
- 对假设持普通 Skilled Worker 许可的既有测试和政策示例，把获批依据写成明确答「否」，保留原评估和测试目标。核对生成的审阅材料，只增加该项许可信息。任务 169 和 175 的旧数据维持原载荷。核对受影响的 5 条英国评估基线，覆盖中英文。原样回读的两项薪资为 `UNKNOWN`，明确答「否」后与上轮基线一致。
- 游戏定向测试 85 项、Web 定向测试 337 项通过，覆盖英国游戏结局导出、存档回读、问卷及旧链接。四个英国角色的季度评估、事件序列和最终存档指纹均与原基线一致，Skilled Worker 样例仍为 40 个季度、72 个事件及 `timeout` 结局。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过，共 12,952 项通过、1 项跳过。`git diff --check` 和 `node scripts/check-sensitive.mjs --all` 通过。
- `pnpm build` 通过，生成 84 个静态页面。核对英国问卷、结果页和政策页的 HTML 产物均已生成。
- 核对 SRC-004、SRC-017、SRC-792 归档条文及 SHA-256，均与来源登记一致。

### 3. 没做或没验证的

- 浏览器视觉验收、e2e 和提交由统筹处理。复用已归档的官方来源。

### 4. 发现与设计说明

- 沿用绑定递交日的薪资与子女照护答项随链接携带的设计。修正前后均复现一项既有限制。若改期使获批依据已确认的历史许可移出合格期，分享会省略该段不绑定日期的保留申请答案，同时保留绑定原日的薪资答案。从该链接改回原日需要重新核实获批依据，本机草稿仍有原确认。

## 审核修正（review191-5）

### 1. 做了什么

**建议的 commit**

`Fix: 分开筛查 Row E 一般薪资与 going rate（review191-5）`

- 一般薪资和 going rate 分别比较 A–D 与 Row E。问卷和分享使用引擎的同一判断。过渡期后，已申报薪资低于 £25,000 时，一般薪资可照常判为 `FAIL`，going rate 仍按实际担保工时核对。已有保留申请确认时，其他许可上无须再读的答案留在本机草稿。依据 SRC-004 SW 14.3–14.5、SW 24.3 Row E、SW 24.4(a)，SRC-017 Tables 2–5 及 SRC-792 Implementation（PDF 物理 pp. 4–5）。
- 撤回黄金用例、政策示例和通用测试夹具中因过度询问而补的否定答项。测试明确针对普通许可，且 Row E 仍可能影响结论时，保留该许可事实。重算评估基线和顾问审阅材料。未确认的实质差异仍进入对应检查，包括任务 169／175 的旧工签结果，以及政策示例 P45-B 的 going rate。P45-B 的一般薪资与整体结论照常判定。

#### 涉及文件

- `packages/engine/src/rules/current-law/{skilled-worker,skilled-worker-row-e}.ts`
- `packages/engine/test/{aggregate,current-law,current-law-33b,residence-dates,skilled-worker-settlement-191}.test.ts`、`helpers.ts`、`golden/cases.ts`、`__snapshots__/{bilingual.test.ts.snap,golden-cases.json}`
- `packages/policy-data/fixtures/{es-p19-individual-a-public-service,es-p31-individual-b-partner-arrives-later,es-p31-individual-e-dependant-at-25,es-p45-individual-c-care-worker-after-cutoff,p31-principal}.ts`
- `apps/web/test/uk-sw-settlement-191.test.tsx`、`fixtures/uk-task191-main-inputs.json`、`__snapshots__/{source-page-links,task175-compat}.test.ts.snap`
- `docs/{SOURCES,contracts,pending-details}.md`、`docs/review/adviser-packet.md`、`PROGRESS.md`（2785）及本报告

### 2. 怎么验证的

- 用点选用例的同一组答项在内存中走完 G-SW-5Y-ON-DAY。许可和递交日步骤均无新增问题，两个栏位均为「可能符合条件」，最早日期为 2026-06-01。表驱动覆盖 48 小时筛查参考点两侧和实际工时超过该参考点的情形。
- 对 `2150 → 2161`、£24,000、每周 20 小时的个案，从问卷填答到分享回读。缺答为 `FAIL / UNKNOWN`，明确答否按 A–D 为 `FAIL / FAIL`，证据齐全按 Row E 为 `FAIL / PASS`，going rate 约 £21,333.33（SRC-017 Table 2，SRC-004 SW 14.4）。复核同一岗位 £30,000、每周 25 小时的前轮用例，并覆盖 £43,000、每周 40 小时的 going rate 由通过变失败。
- 和 `origin/main`（`1d5f9c96`）生成的 13 组旧草稿与分享链接对照，核对规定的实质缺答及已过时的 Row E 未建模说明。重放该提交生成的 Skilled Worker 旧存档，分别从旧链接和重新导出的链接回读，双语结果一致，两项薪资检查均通过。定向 Web 验证 246 项通过，含旧存档重放和对比基线。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过，共 12,961 项通过、1 项跳过。
- `pnpm build` 通过，生成 84 个静态页面。英国问卷、结果和政策页的 HTML 产物均已生成。
- `git diff --check` 与 `node scripts/check-sensitive.mjs --all` 通过。
- 核对 SRC-004、SRC-017、SRC-792 归档条文和 SHA-256。三份快照与登记一致。

### 3. 没做或没验证的

- 浏览器视觉验收、e2e 和 Git 提交由统筹执行。本轮复用来源快照。

### 4. 发现与设计说明

- 普通薪资足以通过时，缺 Row E 薪资证据的 ASHE going rate 筛查采用已申报薪资和 SW 14.3 的每周 48 小时参考点。普通薪资输入无法核对更长工时、扣减或支付周期。已有 Row E 证据时按 SW 14.4 使用全部实际担保工时，超过 48 小时仍全数计入。该筛查假设已记录于 PD-626。
- 绑日期的薪资及子女照护答项随适用路径分享，评估核对绑定日期。改期使历史许可移出合格期时，分享会省略该段未绑定日期的保留申请答案，从链接改回原日须重新确认。原答项仍保留在本机草稿。

## 审核修正（review191-6）

### 1. 做了什么

**建议的 commit**

`Fix: 按已知 Tier 2 历史核对 Row E 全部工时（review191-6）`

- 保留申请改为首段关闭后许可的可选属性。问卷、分享和引擎共用五年窗口及同类许可顺序。Row E 只在窗口内有已识别的 Tier 2 (General) 担保时出现，独立核对历史 SOC 2010、一般薪资与当前职业的 going rate。
- 去掉 going rate 的 48 小时筛查。一般薪资仍按 SW 14.3–14.3A 核对，going rate 按 SW 14.4(d) 计入全部实际担保工时。影响结论的 Row E 缺答为 `UNKNOWN`。过渡期后低于一般薪资门槛可固定该项为 `FAIL`，兼职仍可能满足 going rate。
- 撤回黄金用例、政策示例、通用夹具和游戏转换层中为维持普通工签基线而加的 `retainedTier2Application: false`。对确有旧许可且用于测试其他规则的通用夹具，明确记录五年窗口内没有指定职业担保。黄金用例结论的 JSON 与 `origin/main` 一致。

#### 涉及文件

- `packages/engine/src/rules/current-law/{skilled-worker,skilled-worker-row-e}.ts`
- `apps/web/app/uk/simulate/steps/skilled-worker-settlement.tsx`、`apps/web/i18n/{en,zh-CN}.ts`、`apps/web/lib/questionnaire.ts`
- `packages/engine/test/{helpers.ts,residence-dates.test.ts,skilled-worker-settlement-191.test.ts,golden/cases.ts}`、`packages/engine/test/__snapshots__/{bilingual.test.ts.snap,golden-cases.json}`
- `apps/web/test/uk-sw-settlement-191.test.tsx`、`apps/web/test/fixtures/uk-task191-main-inputs.json`、`apps/web/test/__snapshots__/{source-page-links,task175-compat}.test.ts.snap`
- `packages/game/src/packs/uk/{assessment,rules}.ts`、`packages/game/test/game.test.ts`、`packages/policy-data/fixtures/{es-p31-individual-e-dependant-at-25,es-p45-individual-a-care-worker-eligible,es-p45-individual-c-care-worker-after-cutoff}.ts`
- `docs/{contracts,pending-details}.md`、`docs/review/adviser-packet.md`、`PROGRESS.md`（2786）及本报告

### 2. 怎么验证的

- 从空白问卷录入已知 Tier 2 历史。SOC 2114、£54,000 的 going rate 在缺工时时为 `UNKNOWN`。填写每周 50 小时后，going rate 按约 £55,333.33 判为 `FAIL`。补齐一般薪资的限时工时可计金额后，一般薪资为 `PASS`。原问卷与分享回读结果一致。
- 从空白问卷录入 2022 年起的普通工签、SOC 2134、£41,500 和两次续签，CoS 日期留空。只显示首段的保留申请可选题，两项薪资均为 `PASS`，分享回读一致。表驱动同时覆盖历史 SOC 换码、低于一般门槛但达到 going rate 的兼职、续签上已有的隐藏答案及改期。G-SW-5Y-ON-DAY 保留原内存问卷流程，两栏均为「可能符合条件」，最早日 2026-06-01。
- 从 `origin/main`（`c5329b1a`）重新生成并回读 14 组旧草稿与分享链接，核对双语评估。12 组保持原结论；两组有已知 Tier 2 历史而缺 Row E 证据，薪资检查为 `UNKNOWN`，明确排除指定职业担保后恢复与主线一致。另对任务 169／175 英国旧分享做双语比对，核对 Skilled Worker 旧游戏结局链接。对比仅排除主线已过时的 Row E 未建模说明。
- 核对 SRC-792、SRC-004 与 SRC-017 的归档条文及 SHA-256，三份快照均与登记一致。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过，12,965 项通过、1 项跳过。
- `pnpm build` 通过，核实英国问卷、结果及政策页的静态 HTML 已生成。
- `git diff --check` 与 `node scripts/check-sensitive.mjs --all` 通过。

### 3. 没做或没验证的

- 浏览器截图、e2e 和 Git 提交由统筹执行。本轮复用已有归档。

### 4. 发现与建议

- HC 813 保留关闭前实际递交的申请，未规定最晚获批日。当轮用关闭日或之前的许可生效日、关闭日或之前的 CoS 或用户确认识别 Tier 2 担保。此处的生效日与 CoS 判定已由下方 review191-7 取代。可选题仍只在连续期内首段符合条件的许可上使用。缺答与答否都按普通工签处理，是本次有意的例外。保留申请须由历史证据确认，不能仅从 CoS 缺失或获批较晚推定，因此留空维持主线的普通工签结论。依据 SRC-792 Implementation（PDF 物理 pp. 4–5）、SRC-004 SW 24.3 Row E。
- 已确认历史担保后，当前 SOC 决定 going rate 表。48 小时口径只用于一般薪资，going rate 核对全部担保工时。依据 SRC-004 SW 14.3–14.4(d)、SW 24.4(a) 及 SRC-017 Tables 2–5。其余证据缺口见 PD-626。
- 薪资和子女照护继续按递交日绑定。路径仍匹配时，分享携带绑定日期和原答案，改回原日可恢复已确认结论。历史 Tier 2 许可移出合格期时，Row E 答案从分享省略，本机草稿仍保留。
- Table 2a 的同一担保方问题沿用既有选表逻辑。旧规期限已过或已知不符合旧规资格时，引擎可直接判定该项，问卷仍可能显示同一担保方问题。

## 审核修正（review191-7）

### 1. 做了什么

**建议的 commit**

`Fix: 按实际递交确认 Tier 2 保留申请（review191-7）`

- Row E 只把严格早于关闭日生效的许可，以及经确认按旧规递交的首段关闭日或之后生效的许可，视为已知 Tier 2 (General) 历史。CoS 晚于关闭日则隐藏保留申请题，CoS 不晚于关闭日或留空则可选答。问卷显隐、校验、分享和引擎沿用同一判断。留空和明确答「否」都走普通 Skilled Worker，链接保留明确答「否」。
- 双语提示明确申请须在 2020-12-01 英国时间 09:00 前按 Tier 2 (General) 规则实际递交。关闭前签发的 CoS 可用于关闭后递交的 Skilled Worker 申请。依据 SRC-792 Implementation（PDF 物理 pp. 4–5）与 SRC-004 SW 24.3 Row E，HC 813 官方说明第 7.86 段用于交叉核对。
- 同步 PD-626 和规则契约，在进度表登记 2787。

#### 涉及文件

- `packages/engine/src/rules/current-law/skilled-worker-row-e.ts`、`packages/engine/test/skilled-worker-settlement-191.test.ts`
- `apps/web/i18n/{en,zh-CN}.ts`、`apps/web/test/uk-sw-settlement-191.test.tsx`
- `docs/{contracts,pending-details}.md`、`PROGRESS.md` 及本报告

### 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm exec vitest run apps/web/test/uk-sw-settlement-191.test.tsx packages/engine/test/skilled-worker-settlement-191.test.ts` 通过 99 项。覆盖许可关闭日前、当天及之后生效，CoS 关闭日前、当天、之后及留空的边界。
- SOC 2114、£54,000、2026-12-03 递交的两组探针分别使用旧 CoS 的 2021-01-15 许可与关闭日生效许可。留空和答「否」的两项薪资均为 `PASS`，`#s` 和 `#draft` 回读保留明确答「否」。答「是」但缺薪资证据时，两项均为 `UNKNOWN`。确认历史担保并补齐每周 50 小时等资料后，Row E 一般薪资通过，going rate 失败。第六轮的已知 Tier 2 长工时和普通工签多次续签回归继续通过。
- 核对 SRC-792 归档的 Implementation 及 SHA-256，另读取 HC 813 官方说明第 7.86 段。复用现有日期和时间参数及来源登记。
- 用 `git archive origin/main`（`34754b51`）在 `<scratchpad>` 独立回读 14 组旧草稿、重生成链接并比较中英文结果。排除过时的 Row E 未建模说明后，双语指纹均与已存夹具一致。此次分支回读中，13 组结果与主线一致，含 `later-grant-with-old-cos`。余下 1 组确有 Tier 2 历史但证据不全，薪资仍按既定行为留待确认。两组边界探针在主线也均为 `PASS / PASS`，临时对照共 16 项通过。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过，13,124 项通过、1 项跳过。
- `pnpm --filter 'web...' --workspace-concurrency=1 build` 通过，生成 84 个静态页面。已核对英国问卷、结果页和政策页的 HTML 产物。`git diff --check` 与 `node scripts/check-sensitive.mjs --all` 通过。

### 3. 没做或没验证的

- 浏览器截图、e2e 和 Git 提交由统筹执行。本轮复用现有来源登记。

### 4. 发现与建议

- 仅询问连续期内首段符合条件的关闭日或之后生效许可，留空按普通工签处理。这是问卷取舍。HC 813 未设最晚获批日，历史资料不全时，实际按旧规获批的许可可能漏掉 Row E。任务 194 已改为逐段询问五年窗口内全部符合条件的许可，见 `194-uk-known-limits.md`。
- 日期绑定答项在路径仍匹配时随链接携带原答案及日期。引擎按递交日核对，证据不足时输出 `UNKNOWN`，改回原日可恢复。历史许可移出合格期时，相关答项仍留在本机草稿。
- Table 2a 的同一担保方题仍可能显示于旧规期限或资格已足以决定 going rate 的个案，沿用已登记的限制。
