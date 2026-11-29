# 任务 114 · 马来西亚完整版页面

## 1. 做了什么（按 commit）

| PROGRESS | commit message | 文件 |
|---|---|---|
| 960 | `Feat: 接入马来西亚十五条路径的完整版问卷、结果、对比与政策页` | `apps/web/lib/malaysia-{fields,draft,module,whatif,policy}.ts`，`apps/web/app/malaysia/{page.tsx,malaysia-content.tsx,simulate/,result/,whatif/,policy/}`，`apps/web/i18n/countries/malaysia{,-form}.ts`，`apps/web/i18n/{zh-CN,en}.ts`，`apps/web/lib/site-countries.ts`，`apps/web/components/site-shell.tsx`，`apps/web/public/sw.js`，`apps/web/test/{malaysia,about-page}.test.tsx` |
| 961 | `Test: 验证马来西亚双语问卷、分享、对比与政策页 e2e` | `apps/e2e/tests/malaysia.spec.ts` |
| 962 | `Docs: 任务 114 马来西亚完整版页面报告` | 本报告 |

各 commit 含 `PROGRESS.md` 对应行，尾注 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。没有改引擎和参数；共用组件只在 `site-shell.tsx` 的场景国家名单加了 `my`。

### 结构

照葡萄牙页面：`malaysia-fields.ts` 定义路径、七个步骤、各步分组与字段；`malaysia-draft.ts` 负责草稿（`version: 1`）、可见步骤、校验、解码、"只取仍显示的答案"和草稿到 `MyFullRequest` 的转换；`malaysia-module.ts` 实现 `CountryModule`，`run` 调用 `evaluateMalaysiaFull`，只评估所选路径（请求带 `pathways`）。

- 注册：`site-countries.ts` 登记 `{ id: 'my', slug: 'malaysia', hasGame: false }`，`pagesByCountry.my` 为五页，离线清单与 sitemap 由此生成。集合入口卡片文案 `hub.my.*` 在 `i18n/countries/malaysia.ts`；`hub.intro` 等全站文案未改。
- 存储与分享沿用框架：`my-immigration-draft-v1`、`my-immigration-scenarios-v1`，`/malaysia/result#s=…`，信封 `{country:"my", v:1, draft}`。`scenarioLinks: true`，结果、修改、对比之间带场景片段，打开分享链接不覆盖本机草稿；`site-shell.tsx` 的场景国家名单加 `my`。没有信封的裸对象和别国信封一律拒收。
- 字段除了按同一记录里另一答案显示（`when`），还按路径显示（`for`：只在读取它的路径被选中时出现）。一步里没有任何字段被所选路径读取时，整步不显示。隐藏的答案不参与评估、校验和分享；改答案时清掉随之隐藏（`when`）的子答案，其他路径的答案保留到路径重新选回。
- 名单（准证、出境记录）区分未答与确认没有：新草稿为未答；"没有记录"按钮才产生 `[]`；删除最后一行回到未答。显示时两者都必填（加记录或点"没有记录"）。
- 日期先后、负数、整数、"不得晚于模拟日期"只在提交该步时校验；解码只核对类型与选项（国籍须为列表中的 ISO 代码或 `stateless`）。进行中的草稿有这类错误时重开问卷原样保留、停在原步骤，不覆盖本机存储；已完成的结果有错时退回出错步骤。
- 只有模拟日期、至少一条路径、准证与出境名单（显示时）、各行的种类与起止日、"曾被拒"答是时的拒绝日、"持有永久居留"答是时的签发日为必填，其余留空即在结果里显示为待确认，不当作确定值送进引擎。
- 不问 `applicationDate`：模拟日期即递交日（与葡萄牙相同），对比页改日期时两者一起变。

### 问卷步骤与字段

字段 id 为 `my-` 加记录路径与字段名，例如 `my-family-tie`、`my-passes-0-kind`、`my-citizenship-permanentResidentSince`。路径简称：PR 为永久居留五类（妻、夫、子女、WAS、REP），CIT 为公民身份三类，RP 为 Residence Pass。

| 步骤 | 字段（括号内为读取它、使其显示的路径） |
|---|---|
| 1. 日期、国籍与路径 | 模拟日期（递交日，必填）；国籍（ISO 3166-1 代码下拉，按页面语言显示国名，另有"无国籍"，不含马来西亚；WAS、REP、LTSVP、DE Rantau）；出生日期（不得晚于模拟日期；PR 子女、REP、RP、三类公民身份、MM2H、DE Rantau）；护照到期日（PR 五类、RP、DE Rantau）；十五条路径分三组多选：永久居留、公民身份、长期准证。国籍与出生日期按路径显示是 review114-1 建议 2 的修正 |
| 2. 准证与出境记录 | 准证名单：种类（12 种）、开始日、最后有效日（PR 妻、夫、子女、WAS，RP，归化，公民之妻登记，RP-T）；出境名单：离开、回来、原因（归化、公民之妻登记） |
| 3. 家庭关系与担保人 | 与 REP 参与者的关系（REP）；与公民或永久居民的关系（PR 妻、夫、子女、WAS，RP、公民之妻、子女登记、公民配偶 LTSVP）；关系为配偶时：结婚日期（PR 妻、夫）、婚姻登记（PR 妻、夫、公民之妻登记、LTSVP）、是否已分居、是否已离婚（PR 妻、夫、RP、公民之妻登记、LTSVP）；关系为子女时：亲子关系（PR 子女、RP）。REP 关系为妻或夫时另显示结婚日期、是否已分居、是否已离婚，为子女时另显示亲子关系，不看上一题（review114-1 问题 1）。担保人：公民配偶或父母担保并到场（PR 妻、夫、子女、LTSVP）、Residence Pass 担保人（RP） |
| 4. 记录、证明与语言 | 移民记录（PR 五类）、刑事判决（PR 五类、归化、公民之妻登记）——都可留空；曾被拒绝永久居留申请及被拒决定日期（PR 妻、夫、子女、WAS）；公民推荐人人数（PR 妻、夫、WAS）；本人收入、担保人收入、马来西亚纳税记录（PR 四类、LTSVP）；马来语自评（PR 四类、归化）、英语自评（PR 四类） |
| 5. 永久居留类别条件 | WAS：监管机构认可、关键职业、公民担保人；REP：参与者已获 SATK、批准信有效期、递交 REP 前已结婚（配偶时）、参与者担保、推荐人人数 |
| 6. 公民身份 | 持有永久居留及 MyPR 上的签发日（归化、公民之妻登记）；永久居住意向（同上）；符合条件的推荐人人数（归化）；愿意宣誓并放弃原国籍（三类）；能交齐护照、有所得税或 BE 表、默迪卡日在联邦（归化） |
| 7. 长期准证条件 | MM2H：类别、外交关系、持牌业者、定存、住宅价值、每年在马天数、良民证、健康保险、受养人人数、需要工作；薪资：基本月薪（RP-T、就业准证）；RP-T：已纳税年数、学历或专业资格、总工作经验；DE Rantau：人才类别、年收入、工作方式、雇主在马注册（远程雇员）、境外客户（自由职业者）、合同开始日、受养人人数 |

PVIP 不读取任何答案（`my.pass.pvip-terms` 恒为待确认），只选 PVIP 时问卷只有第 1 步。

### 对规则报告"给页面任务的问题"的默认处理

| 规则报告的问题或建议 | 本任务的处理 |
|---|---|
| 问题 1：A1752 生效后是否另列一栏 | 不在本 brief 范围，未做。结果中 `my.cit.constitution-amendment` 照引擎说明；政策页变更记录列"2025 年宪法修正案刊宪（尚未生效）"。 |
| 问题 2：先问目标还是列出 15 条路径 | 第 1 步按"永久居留 / 公民身份 / 长期准证"三组列出 15 条路径，可多选；之后只显示所选路径读取的步骤与字段。 |
| 问题 3：国籍用 ISO 代码下拉 | 采用。选项为 CLDR 地区代码（`lib/countries.ts`）去掉 `MY`，加"无国籍"；国名用 `Intl.DisplayNames` 按页面语言显示；解码时不在列表里的代码视为无效草稿。 |
| 问题 4：敏感问题是否保留 | 保留为可留空的单选，提示"可留空，留空时结果显示待确认；不收集名单或案件细节"。留空不送引擎。 |
| 问题 5：官方说法不一的费用 | 引擎说明已写明冲突：`my.pr.fee`（REP 指南"每年 RM120"与一般指南一次性写法不同，PD-404）、`my.pass.security-bond`（移民局表与 MDEC 表冲突，PD-411）。页面原样显示说明并以徽标显示 PD，单测核对这两处说明含冲突内容。`my.pass.term`（PD-422）、`my.pass.fee`（PD-425、PD-427）是"原文未写"，说明照引擎。 |
| 分居与离婚 | 分开问两题，原样送引擎的 `family.separated`、`family.divorced`（review114-1 风险 2 后引擎改收两个字段，见审核修正一节）。 |
| 永久居留日期 | 先问是否持有 Permit Masuk，答"是"再问"MyPR 上的签发日"，提示不是批准信日期。答"否"送 `null`，答"是"未填日期为必填错误。 |
| 担保人按路径分开问 | 四处分开：`citizenSponsor`（PR 妻、夫、子女、LTSVP，"所称的公民配偶或父母"）、`was.citizenSponsor`、`rep.participantSponsor`、`residencePassSponsor`，各在读取它的路径下显示。 |
| 此前被拒日期 | 问"是否曾被拒"（否送 `null`）与决定日期（是时必填、不得晚于模拟日期）。按"留空显示待确认"的约定，整题可留空，未设为必答。 |
| 满足时的日期写成"自某日起满足" | 年限状态为满足且日期早于模拟日期时，摘要后加"按已录入资料，年限条件自某日起满足。"，结果页与对比页另有一条说明讲清两种日期含义（见下"日期标签"）。 |

### 检查项分组

引擎给出 `requirement`、`factor`、`information` 三类，`information` 不决定路径状态。模块的 `run` 在此基础上细分，只有申请条件与时间条件进"还差什么"：

| kind | 条件 |
|---|---|
| `budget` 费用预算 | 引擎为 `information` 的 `my.pr.fee`、`my.pr.deposit`、`my.pr.rep-ltsvp-fee`、`my.rp.fee`、`my.cit.application-fee`、`my.cit.certificate-fee`、`my.pass.fee`、`my.pass.fees`、`my.pass.security-bond`、`my.pass.participation-fee`、`my.pass.pass-fees`、`my.pass.annual-fee`、`my.pass.system-fee` |
| `afterApproval` 批准后事项 | `my.pr.after-approval`、`my.cit.after-grant`、`my.rp.rights`、`my.pass.duration`、`my.pass.work`、`my.pass.term`、`my.pass.benefits`、`my.pass.terms` |
| `information` 办理提示 | 其余引擎为 `information` 的条件（受理时间、有效地区、健康、特殊情形、修正案、与永久居留的关系等），以及不适用的条件 |
| `time` 时间条件 | 引擎为 `requirement` 的 `my.pr.marriage-duration`、`my.pr.spouse-pass`、`my.pr.qualifying-pass`、`my.rp.long-term-pass`、`my.cit.residence`、`my.pass.work-years` |
| `factor` 审查因素 | 引擎原样 |
| `requirement` 申请条件 | 其余 |

说明中 4 位以上的 RM、USD 金额按语言加千分位（RM1500 → RM1,500）；中文摘要去掉引擎在句号后加的空格。引擎说明没有原样重复条件标题的通用句，页面不改写说明。

### 日期标签

马来西亚引擎只在路径状态为"满足"时给 `earliestDate`，值是模拟日期（递交日）；年限另给 `timeStatus`、`timeEarliestDate`，满足时取当前连续满足段的起点，尚未满足时为最早满足日。

- `earliestLabel`：15 条路径都用本国标签"满足所评估条件的申请日"／"Application date on which the assessed requirements are met"。引擎只在全部所查条件满足时给出路径日期，且就是当次核验的申请日，不是最早可申请日（review114-4 问题 4 修正：此前只有七条路径用本国标签，其余用共用的"最早可申请日期（推算）"，就业准证等只核验当次递交日的路径因此被误称为"最早"）。年限日期另由"仅按时间条件推算的日期"显示，其含义见下一条说明。
- `resultNotes` 在结果页与对比页加一条说明：条件按模拟日期核对；年限已满足时，永久居留之妻、之夫、子女与完全外国人类、REP 配偶、Residence Pass 第 3、4 类与 RP-T 的"仅按时间条件推算的日期"是当前连续满足的起点，REP 子女、Residence Pass 第 5 类（前公民）与三类公民身份显示模拟日期本身；未满足时是最早满足日；永久居留与公民身份仍由主管机关裁量（review114-2 问题 2、review114-3 问题 1 改正：此前先后把 REP 子女、Residence Pass 第 5 类归入"起点"一组）。

### 对比旋钮

改动只作用于草稿副本；未改动的旋钮不改写基线，全部未动时各路径显示"与当前情景相同"。任何旋钮都不改路径、家庭关系、出生日期与国籍（单测逐个旋钮核对）。

| 旋钮 | 控件 id | 改写 | 显示条件 | 关联条件 |
|---|---|---|---|---|
| 模拟日期（递交日） | `my-whatif-date` | `simulationDate` | 总是 | 结婚年数、配偶准证、合资格准证、各类年龄、护照效期、被拒等待期、REP 批准信、RP 长期准证、RP-T 工作年数与就业准证剩余效期 |
| 假设没有出境记录 | `my-whatif-trips` | `trips` 改为 `[]` | 问卷有出境名单时 | — |
| 假设 MyPR 签发日 | `my-whatif-pr-since` | `citizenship.permanentResidentSince`，填日期时 `prHeld` 改为是；留空则按问卷所填（review114-1 问题 2） | 选了归化或公民之妻登记 | `my.cit.residence`（review114-1 建议 3，初版链到日期） |
| 基本月薪（马币） | `my-whatif-salary` | `work.basicMonthlySalaryRm` | 选了 RP-T 或就业准证 | `my.pass.salary`、`my.pass.salary-category` |
| DE Rantau 年收入（美元） | `my-whatif-de-rantau-income` | `deRantau.annualIncomeUsd` | 选了 DE Rantau | `my.pass.income` |
| MM2H 定期存款（美元） | `my-whatif-mm2h-deposit` | `mm2h.fixedDepositUsd` | 选了 MM2H | `my.pass.fixed-deposit` |

日期旋钮的提示写明：年龄、准证、居住与护照效期按新日期重算；已纳税年数、工作经验年数与每年在马天数按问卷所填，不随日期推进。改日期后仍按问卷各可见步骤校验（例如早于出生日期时报错、不生成分享链接）。

### 政策页

- 规则集 `my.current-law-2026-11`，标题"马来西亚现行规则"，页面标题 `my.policy.pageTitle`（"马来西亚政策依据"／"Policy basis for Malaysia"）；15 条路径、92 个条件、40 个参数、4 条变更（就业准证薪资门槛修订、DE Rantau 科技类门槛提高、MM2H 系统处理费、2025 年宪法修正案刊宪但未生效，金额与日期取自参数）、28 项来源（SRC-500–510、512–528；SRC-511 无引用，不显示）。
- 条件目录照美国、新西兰的做法在加载时用 7 组答案跑引擎（两种语言）取得标题、来源与 PD；同一条件在不同路径标题不同时列出全部标题（如"公民之妻／公民的子女"）。Node 中约 35–60 ms。单测用 4000 组固定序列的随机答案加两个随机难以命中的边界请求，核对目录与引擎引用逐条件完全一致。
- `displayParameter`：31 个嵌套参数全部换成中英文字段名，金额带 RM 或 USD（与数字之间不断行），比例显示为百分比；押金与担保金按国籍列成"国籍—金额"表（国名按页面语言），就业准证按"类别—修订后—修订前"列表；顶层 `prFeeRm` 显示为 RM 120。

## 2. 怎么验证的

- 完整验收：`(export VITEST_MAX_WORKERS=2; pnpm lint && pnpm typecheck && pnpm test && pnpm build)`，退出码 0。error-report 2、policy-data 23、engine 6,130（1 项既有跳过）、game 1,362、web 1,046 项（49 个文件）通过；构建生成 62/62 个静态页面，含 `/malaysia` 五页，`out/offline-pages.json` 与 sitemap 由注册表生成。
- e2e：先用 `lsof -nP -iTCP:4490 -sTCP:LISTEN` 确认端口空闲，在上面的构建上运行 `cd apps/e2e && E2E_PORT=4490 npx playwright test tests/malaysia.spec.ts tests/australia.spec.ts tests/site.spec.ts --project=desktop --reporter=line`，9 项通过，退出码 0；跑完删除 `apps/e2e/test-results`。完整验收前的一次构建上单独跑 `tests/malaysia.spec.ts` 也是 2 项通过。
  - 中文：首页→集合入口卡片→问卷；未选路径时报错并聚焦路径；加一行准证后删除，名单回到未答；进行中的颠倒出境记录刷新后保留、提交时报先后错误；"没有记录"才显示已确认；永久居留答"否"时签发日消失、改回"是"时为空；结果页归化"未满足条件"、年限最早 2027-03-01、就业准证"已满足条件"、PD-414；axe 无 serious/critical；保存情景、复制分享链接在新上下文还原同样文字；缺口里"去 What-if"聚焦日期控件。
  - 英文 375 宽：各步与结果页无横向滚动；对比页把 MyPR 签发日改为 2016-03-01 后，"Date based on time requirements alone"由 2027-03-01→2027-03-01 变为 2027-03-01→2026-11-25；政策页标题、SRC-500 链接、无 SRC-001、条件 `my.cit.residence` 可展开。
  - e2e 断言的日期、状态、标题、字段 id 都先在单测里算出或渲染核对（"the result page shows the end-to-end scenario…""changing the MyPR date moves…""the questionnaire renders the fields…"）。
- `apps/web/test/malaysia.test.tsx` 26 项：集合入口与首页双语；五页在离线清单与 sitemap；字段、选项、分组、步骤、路径都有中英文；步骤随路径；必填、名单未答与确认没有（引擎对未答与 `[]` 给出不同结论）、行内先后、不得晚于模拟日期、整数与非负；问卷渲染 e2e 用到的 id、按路径与按答案隐藏的字段；分居离婚、永久居留与被拒答案到请求的转换，留空不送确定值；离开路径或分支的答案不评估、不分享；改答案清掉随之隐藏的子答案、保留其他路径答案；进行中草稿带值错误原样重开、已完成草稿退回出错步骤；信封往返、拒收英国与葡萄牙信封和裸对象、拒收无效国籍代码；分享不覆盖本机草稿、场景片段；结果只含所选路径、年限日期与"自某日起"摘要、说明不重复标题、金额千分位；kind 分组与缺口、冲突费用说明；按路径的日期标签（双语渲染）；对比旋钮初值、未动不变、逐个旋钮不换路径与人、MyPR 旋钮改日期、只在读取它的路径下显示且链接的条件都能找到控件；政策目录与引擎逐条件一致（92 个条件）、只含马来西亚来源；嵌套参数全部带字段名、按国籍表与政策页双语渲染。
- 视觉：用 Playwright 无头截图（`serve.ts` 起在 4491 端口，用完按 PID 停止）查看中文 1280 宽问卷七步、结果、对比，英文 375 宽第 1 步、结果和展开全部分组的政策页，`scrollWidth` 均等于 `clientWidth`。截图发现中文摘要句号后多一个空格（引擎按空格连接），已在模块里去掉并加断言。另用 axe-core 扫描首页、七步、第 1 步报错状态、结果、对比、政策页，中英文共 24 页，无 serious/critical 问题，375 宽无横向溢出。
- `git diff --check` 通过；新文件经 Prettier 与 ESLint 检查。

## 3. 没做或没验证的

- 本地未 push、未开 PR（分支随后由统筹推送并开 PR #99）。
- A1752 生效后的另一栏未做（规则报告问题 1，不在 brief 范围）。
- 不问 `applicationDate`，模拟日期即递交日。
- "删除最后一行回到未答""没有记录才产生空名单"由 e2e 在浏览器里核对；web 单测没有 DOM 环境，只核对新草稿为未答、`[]` 与未答在引擎里的不同结论。
- e2e 只跑了 brief 指定的三个文件、desktop 项目；mobile 项目与其他国家 e2e 未跑。
- 初版时引擎的 `separatedOrDivorced` 仍是一个字段；review114-1 风险 2 已改为两个字段，见审核修正一节。

## 4. 发现与建议（范围外，未实现）

- 引擎把摘要各句用空格连接，中文出现"。 即使…"；页面只在马来西亚的中文结果里去掉。建议引擎按语言连接。
- 问卷已分开问分居与离婚，引擎可改收两个字段：离婚使婚姻终止，可直接判公民之妻登记等类别不满足，而不必待确认。（review114-1 风险 2 已实现。）
- 共用组件的"仅按时间条件推算的日期"标签对所有路径相同；马来西亚满足时是"自某日起"，现在靠摘要句与结果说明解释。若要逐路径改标签，需要共用组件支持类似 `earliestLabel` 的时间日期标签。
- 对比页"仍未满足"一组用共用的 `diffPathways`，会列出费用、批准后事项等不进缺口的条件；建议与 `gapRules` 一样按 `kind` 过滤。（review114-1 建议 1 已对马来西亚实现。）
- `site-shell.tsx` 的场景国家名单现为八国，建议改为读当前国家模块的 `scenarioLinks`（葡萄牙报告已提）。

## 审核修正（review114-1）

### 1. 做了什么（按 commit）

| PROGRESS | commit | 审核项 |
|---|---|---|
| — | `Merge: 合入 main（马来西亚规则 #91 等）` | 风险 1：合入 main（规则 #91、加拿大、爱尔兰、西班牙页面）。四处冲突：`site-shell.tsx` 场景国家名单取并集（jp、au、us、gr、de、nz、pt、es、ca、ie、my）；`sw.js` 与 `about-page.test.tsx` 缓存版本改为 `2026-11-25-my2`；`PROGRESS.md` 取并集，960–962 与 main 不重号。`site-countries.ts` 与中英文字典自动合并，每国一行 |
| 963 | `Fix: 马来西亚 REP 家属的婚姻与亲子问题按 REP 关系显示` | 问题 1、风险 3 |
| 964 | `Fix: 马来西亚对比页清空 MyPR 签发日时回到问卷答案` | 问题 2 |
| 965 | `Fix: 马来西亚结果说明按路径区分年限日期的含义` | 问题 3 |
| 966 | `Fix: 马来西亚引擎分开读取已分居与已离婚，离婚判婚姻不存续` | 风险 2（规则语义） |
| 967 | `Fix: 马来西亚对比页的分组只列申请与时间条件` | 建议 1 |
| 968 | `Fix: 马来西亚出生日期与国籍只在读取它们的路径下显示` | 建议 2 |
| 969 | `Fix: 马来西亚公民身份居住年限缺口链到 MyPR 签发日控件` | 建议 3 |
| 970 | `Fix: 马来西亚"曾被拒绝永久居留"提示写明留空的影响` | 建议 4 |
| 971 | `Docs: 任务 114 报告补审核修正（review114-1）` | 本节；正文中已过时的说明同步改正 |

建议 5（场景国家名单改读 `scenarioLinks`）按统筹安排未做。各 commit 含 `PROGRESS.md` 对应行，尾注 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。

逐条处理：

- **问题 1、风险 3**：字段定义加 `rep`：在 REP 路径被选中、且 REP 关系是所列值时也显示，不看"与公民或永久居民的关系"。结婚日期、是否已分居、是否已离婚对应参与者之妻或之夫，亲子关系对应参与者的子女；原来按关系显示的条件保留给其他路径。可见性判断改为带上 REP 关系（`MyScope`），评估、分享、校验与"改答案清掉隐藏子答案"用同一口径，所以改动关系不会清掉 REP 仍需要的字段。REP 关系从第 5 步移到第 3 步（家庭关系）开头，答完即在同一步显示要补的问题；只选 REP 时不再问 REP 不读的"与公民或永久居民的关系"。回归测试覆盖关系留空、"没有上述关系"、与 REP 关系矛盾（关系为公民的子女而 REP 为之妻；关系为公民之妻而 REP 为子女）的组合，REP 类别与结婚年数都为满足。
- **问题 2**：对比页 MyPR 控件清空时按问卷所填（持有时为问卷的签发日，未持有时仍为未持有），不再写入空日期；提示改为"留空则按问卷所填。填写日期即假设永久居留（MyPR）在该日签发"。该控件的无效日期错误只显示在它自己的输入框上（`aria-invalid="true"`，`aria-describedby` 指向提示与错误），模拟日期控件不受影响。
- **问题 3**：结果与对比页的说明分开写：永久居留各类（REP 子女除外，见 review114-2 问题 2）、Residence Pass 与 RP-T 满足时是当前连续满足的起点；归化、公民之妻登记与公民子女登记显示模拟日期本身（引擎 `earliestResidence` 从申请日起找第一个满足日）。本国日期标签当时只留七条路径，归化与公民之妻登记改用共用标签（review114-4 问题 4 后 15 条路径统一用本国标签）；模块注释与本报告正文同步。回归测试用审核的情景：签发日 2016-03-01，模拟日期 2026-06-01 时两条公民身份路径的年限日期都是 2026-06-01，且不加"自某日起满足"句。
- **风险 2（规则语义）**：引擎 `MyFullRequest.family` 以 `separated`、`divorced` 取代 `separatedOrDivorced`，页面原样送出。
  - 离婚：婚姻不再存续。公民之妻登记（SRC-500 Art. 15(1) p39"jika perkahwinan itu masih wujud"，已按快照物理页 39 核对；SRC-513 "That the marriage is still subsisting"）、公民配偶 LTSVP（SRC-509 清单要求婚姻仍存续的宣誓书）、REP 配偶（SRC-506 §4(a) p16）与 Residence Pass 第 4 类配偶的类别判不满足，路径为不适用，不挂 PD。
  - Residence Pass 第 3 类另列"Divorcee/widow/widower to citizens with a biological child who is a Malaysian citizen"（SRC-508 Residence Pass Categories），问卷不问有无公民子女，所以公民的离婚配偶在 Residence Pass 为待确认、不挂 PD，说明写明这一情形；永久居民的离婚配偶判不满足。
  - 只分居未离婚：婚姻在法律上仍存续，但分居是否影响这些类别未写明，仍为待确认并挂 PD-405。
  - 永久居留之妻、之夫：指南写"tanpa berpisah atau bercerai"（SRC-505 §5.1(c) p18、§5.2(c) p19），任一为是即结婚年数不满足，说明分别写"所填已离婚""所填已分居"。
  - "已离婚"答是时不论"已分居"如何都按离婚处理；"已分居"答是而"已离婚"未答、只答一项且答否、或都未答时为待确认、不挂 PD（第二轮审核前，"已分居"答是而"已离婚"未答时误挂 PD-405，见 review114-2 一节）。`docs/pending-details.md` 的 PD-405 处理说明同步改写。
- **建议 1**：共用 `CountryWhatIf` 加可选的 `compared`，`diffPathways` 只把它返回真的条件放进"翻转为满足""翻转为未满足／未知""仍未满足"；不适用一组不变。马来西亚设为申请条件与时间条件，与"还差什么"同口径。其他国家不设置，行为不变。
- **建议 2**：出生日期只在 PR 子女、REP、Residence Pass、三类公民身份、MM2H、DE Rantau 下显示；国籍只在 WAS、REP（押金）、公民配偶 LTSVP（担保金）、DE Rantau 下显示（按引擎读取 `dateOfBirth`、`nationality` 的位置核对）。
- **建议 3**：`my.cit.residence` 的"去 What-if"链到"假设 MyPR 签发日"（只出现在归化与公民之妻登记，两者都显示该控件）。
- **建议 4**：保持可留空，提示写明"留空时「此前被拒后的等待期」显示待确认，年限日期也不会计入被拒后的等待期"。

### 2. 怎么验证的

- 先失败后通过：每项先改或加测试，在改源码前运行并确认失败——问题 1（REP 之妻的 active family 为 `{}`）、问题 2（清空后 citizenship 不等于问卷答案）、问题 3（标签与说明两项）、风险 2（`malaysia-full.test.ts` 20 余项因新字段失败）、建议 1（对比页含 `my.pr.fee ·`）、建议 2（只选 PVIP 时出现国籍）、建议 3（两项仍为 `date`）、建议 4（无提示的 `aria-describedby`）；改后全部通过。
- 引擎：`packages/engine` 的 `tsc --noEmit`、ESLint、Prettier 通过；`test/malaysia-full.test.ts` 124 项通过（改写了用到 `separatedOrDivorced` 的各测试，新增离婚、只答其一与 Residence Pass 离婚配偶的断言）。
- 合入 main 后：web 52 个文件 1,132 项通过；构建后首页 12 张国家卡片，马来西亚卡片 7 个 `<li>`，`offline-pages.json` 与 sitemap 各含马来西亚五页、排在德国之后。
- 完整验收：`(export VITEST_MAX_WORKERS=2; pnpm lint && pnpm typecheck && pnpm test && pnpm build)` 在 970 之后运行，退出码 0。error-report 2、policy-data 23、engine 6,131（1 项既有跳过）、game 1,362、web 1,137 项通过；构建生成 74/74 个静态页面。
- e2e：确认 4490 端口空闲后运行 `cd apps/e2e && E2E_PORT=4490 npx playwright test tests/malaysia.spec.ts tests/site.spec.ts --project=desktop --reporter=line`（仓库没有 `offline.spec.ts`，离线清单由 `site.spec.ts` 覆盖），7 项通过；跑完删除 `apps/e2e/test-results`。e2e 改为先选路径再填出生日期并核对国籍不显示，缺口链接改为聚焦 MyPR 控件；新断言的值都在单测里先核对。

### 3. 没做或没验证的

- 建议 5 未做（统筹另做）。本地未 push、未开 PR（PR #99 由统筹开）。
- 公民的离婚配偶是否有马来西亚公民亲生子女（Residence Pass 第 3 类的另一情形）问卷没有问，该情形为待确认。
- 没有重新截图走查；可见变化（第 3 步多一题 REP 关系、对比页提示与分组、结果说明文字）由单测渲染与 e2e 覆盖。
- e2e 只跑了 desktop 项目的两个文件。

### 4. 发现与建议

- `compared` 目前只有马来西亚设置；其他已设 `kind` 的国家（澳大利亚、葡萄牙、新西兰等）的对比页仍列出费用与提示，可按同一做法统一。
- 引擎摘要中文句间空格仍由页面去掉（初版第 4 段已提）。

## 审核修正（review114-2）

### 1. 做了什么（按 commit）

| PROGRESS | commit | 审核项 |
|---|---|---|
| 972 | `2decc8df Fix: 马来西亚只在答"未离婚"时把分居列为 PD-405 待确认` | 问题 1、建议 3 |
| 973 | `7a5d4aaf Fix: 马来西亚结果说明把 REP 子女的年限日期列为申请日` | 问题 2 |
| 974 | `0f4ec705 Fix: 马来西亚家庭关系一步说明与 REP 共用的婚姻答案并提示矛盾` | 风险 1 |
| 975 | `2b2cf6f9 Fix: 马来西亚 Residence Pass 离婚配偶说明补法院监护权条件` | 风险 2 |
| 976 | `9dd513ef Fix: 马来西亚问卷不显示空的分节标题，路径列表移到第 1 步最前面` | 建议 1、2 |
| 977 | `Docs: 任务 114 报告补第二轮审核修正（review114-2）` | 本节 |

建议 4（共用 `compared` 推广到其他国家）按统筹决定保持不变。本轮开始时分叉点为当时的 main 顶端 dd7f4837（#91），未再合并；其后 main 合入 #98，第三轮合入（见 review114-3 一节）。

- **问题 1（采用第一种做法）**：`marriageSubsists` 只在"已分居"答是且"已离婚"明确答否时写"所填已分居但未离婚"并挂 PD-405。"已分居"答是而"已离婚"未答时写"所填已分居，未填是否已离婚。无法确认婚姻仍存续。"，待确认、不挂 PD。"已离婚"答是即不满足（Residence Pass 公民配偶为待确认，见风险 2）。PD-405 处理说明与上一节报告措辞同步改准。引擎测试补齐五种组合：分居是／离婚未答、分居未答／离婚是、分居否／离婚未答、分居未答／离婚否、分居是／离婚否。
- **建议 3**：新增 `apartMissing`。婚姻存续与永久居留配偶类结婚年数的说明分别写"未填是否已离婚""未填是否已分居""未填是否已分居或离婚"。
- **问题 2**：REP 子女满足年限时给出的是申请日（`malaysia-full-pr.ts` 未满年龄时 `earliest = date`）。结果说明改为：
  - 永久居留之妻、之夫、子女与完全外国人类、REP 配偶、Residence Pass 与 RP-T：当前连续满足的起点（其中 Residence Pass 第 5 类在 review114-3 问题 1 改归下一组）；
  - REP 子女、归化、公民之妻登记与公民子女登记：模拟日期本身。

  模块注释与报告同步。新单测对 11 种有年限的情形（REP 分配偶与子女）在 2026-11-25 与 2027-02-01 两个模拟日期核对：
  - "起点"组两次日期相同且早于模拟日期；
  - "申请日"组两次都等于模拟日期；
  - 另 5 条没有年限的路径不给日期；
  - 说明的两组与此一致。
- **风险 1**：家庭关系一步加 `familyNote`，评估不变。
  - 两题都显示且已作答、且对应同一关系时，说明"下面的婚姻与亲子答案同时用于两类路径"。只有另一路径也读这些答案时才显示，例如只选公民子女登记与 REP 时不显示。
  - REP 关系与"与公民或永久居民的关系"不一致时提示核对，例如永久居民的配偶与参与者之妻、公民的子女与参与者之夫、公民之妻与参与者的子女、公民之夫与参与者之妻。依据是 REP 参与者为马来西亚公民。
- **风险 2**：Residence Pass 公民离婚配偶的说明补上 SRC-508 "For Category 3(iii), divorcee / widow / widower to a Malaysian citizen who has been granted a full or joint custody of the biological child by the relevant court of law"：须经法院判给公民亲生子女的完全或共同监护权。状态仍为待确认，PD-405 说明同步。
- **建议 1**：某节按当前答案没有可见问题时整节不渲染。例如只选 REP、REP 关系未答或答"不是参与者的配偶或子女"时，不再出现空的"家庭关系"标题。
- **建议 2**：第 1 步顺序改为说明、路径列表、模拟日期，以及选了路径后才出现的国籍、出生日期、护照到期日。路径未选的错误先于其他字段写入，提交时最先聚焦。

### 2. 怎么验证的

- 每项先写测试并在改源码前确认失败，改后通过：
  - 问题 1：分居是、离婚未答时仍挂 PD-405；建议 3：说明仍写"未填是否已分居或离婚"。
  - 问题 2：说明里没有 REP 子女一组。
  - 风险 1：没有说明文字。
  - 风险 2：说明缺监护权。
  - 建议 1、2：出现空标题，路径列表在字段之后。
- 引擎 `test/malaysia-full.test.ts` 124 项通过；`tsc --noEmit`、ESLint、Prettier 通过。
- 完整验收：`(export VITEST_MAX_WORKERS=2; pnpm lint && pnpm typecheck && pnpm test && pnpm build)` 在 976 之后运行，退出码 0。error-report 2、policy-data 23、engine 6,131（1 项既有跳过）、game 1,362、web 1,140 项通过；构建 74/74 页。
- e2e：确认 4490 端口空闲后运行 `cd apps/e2e && E2E_PORT=4490 npx playwright test tests/malaysia.spec.ts tests/site.spec.ts --project=desktop --reporter=line`，7 项通过；跑完删除 `apps/e2e/test-results`。
- 截图走查：`serve.ts` 起在 4491，用完按 PID 停止，端口已释放。脚本跑完删除，截图留在 scratchpad `p20/my114/shots2/`。
  - 范围：中英文各在 1280 与 375 宽，截第 1 步（未选与已选路径）、只选 REP 的第 3 步、共用说明与矛盾提示两种第 3 步、第 4 步、结果、对比、展开全部分组的政策页，共 36 张。
  - 结果：全部无横向溢出（`scrollWidth` 等于 `clientWidth`），问卷中没有无输入的分节；目视核对了中文 1280 矛盾提示与英文 375 第 1 步。

### 3. 没做或没验证的

- 建议 4 按统筹决定未做；本地未 push、未开 PR（PR #99 由统筹开）。
- 共用说明与矛盾提示只是文字提示，不阻止提交，也不改评估。
- e2e 只跑了 desktop 项目的两个文件；本轮没有重跑 axe，可见变化（新提示段落、分节顺序）由单测渲染与截图覆盖。

### 4. 发现与建议

- 同一份 `family` 记录被两组关系共用，是问卷结构的限制。若以后要支持"永久居民的配偶"与"REP 参与者之妻"指向不同婚姻的情形，需要把 REP 的婚姻答案单独存放，并相应改引擎请求。

## 审核修正（review114-3）

### 1. 做了什么（按 commit）

| PROGRESS | commit | 审核项 |
|---|---|---|
| — | `2aaab339 Merge: 合入 main（共用游戏修正 #98）` | 风险 1：只有 `PROGRESS.md` 冲突，取并集（main 1220–1226，本分支 960–977） |
| 978 | `73d1fd82 Fix: 马来西亚结果说明把 Residence Pass 第 5 类的年限日期列为申请日` | 问题 1 |
| 979 | `a3548432 Fix: 马来西亚婚姻与亲子问题只在路径实际读取的关系下显示` | 建议 1 |
| 980 | `63f764e2 Fix: 马来西亚家庭关系提示只在两类路径读取同一组答案时出现` | 风险 2 |
| 981 | `1e061b78 Docs: 任务 114 报告与 PROGRESS 措辞改准` | 建议 2 |
| — | `0567070e Merge: 合入 main（美国游戏 #93）` | 暂停恢复后再次合入 main。`site-countries.ts` 冲突：美国保留游戏页，马来西亚一行照旧；`sw.js` 与 `about-page.test.tsx` 缓存版本改为 `2026-11-28-my3`；`site-shell.tsx` 场景国家名单与 `PROGRESS.md` 自动合并为并集。首页文案 `hub.intro`、`hub.badge.*`、`hub.privacy` 未改动 |
| 982 | `Docs: 任务 114 报告补第三轮审核修正（review114-3）` | 本节 |

- **问题 1**：引擎对 Residence Pass 第 5 类（前公民）只看申请日有效准证，年限满足时给出模拟日期本身；第 3、4 类按持长期准证年数，给出当前连续满足的起点。结果与对比页的说明拆开写："起点"一组为 Residence Pass 第 3、4 类，"模拟日期本身"一组加入第 5 类。模块注释与本报告正文同步。
  - 单测按会改变日期含义的每种关系逐一核对：Residence Pass 七种关系（公民之妻、之夫、子女、父母，永久居民的配偶、子女，前公民）与 REP 三种关系（之妻、之夫、子女）。
  - 每种关系各取 2026-11-25、2027-02-01 两个模拟日期。"起点"一组两次日期相同且早于模拟日期；"模拟日期本身"一组两次都等于模拟日期。
- **建议 1**：字段定义新增 `reads`，逐条列出"哪条路径在哪种关系下读取"，取代这几题原来的 `for` 加 `when`；隐藏清理、评估与分享同口径。
  - 结婚日期：永久居留之妻（关系为公民之妻）、之夫（公民之夫）、REP 配偶。
  - 婚姻登记：永久居留之妻与公民之妻登记（公民之妻）、永久居留之夫（公民之夫）、公民配偶 LTSVP（公民之妻或之夫）。
  - 是否分居、是否离婚：同婚姻登记，另加 Residence Pass（三种配偶关系）与 REP 配偶。
  - 亲子关系：永久居留子女（公民的子女）、Residence Pass（只限永久居民的子女，引擎只对第 4 类子女读取）、REP 子女。
  - 因此：Residence Pass 选公民的子女时不问亲子关系；公民之妻登记在关系为公民之夫时、公民配偶 LTSVP 在关系为永久居民的配偶时不问婚姻；永久居留之妻、之夫在关系不对应时也不问。隐藏清理按全部路径判断，所以其他路径在同一关系下仍会读取的答案会保留，例如永久居留子女读取的公民子女亲子关系。
- **风险 2**：`familyNote` 改为先看两边是否读取同一组答案：REP 配偶读婚姻答案，REP 子女读亲子关系；为"与公民或永久居民的关系"所选的路径也在该关系下读取同一组答案时，才给提示。关系对应为"同时用于两类路径"的说明，不对应为矛盾提示。关系不同、读取不同答案时不提示，例如公民的父母与参与者之妻、公民的子女与参与者之夫、公民之妻与参与者的子女；永久居留之妻配公民之夫这类不适用的组合也不提示。
- **建议 2**：
  - 报告三处"未 push，未开 PR"改为本地未推送、PR #99 由统筹开。
  - "分叉点已是最新 main"改为当时的分叉点与其后合入的说明。
  - PROGRESS 973 行"单测按 15 条路径逐一核对"改为实际覆盖的 11 种情形，并注明 Residence Pass 其余关系见 978。

### 2. 怎么验证的

- **先失败后通过**，每项先改或加测试，在改源码前运行确认失败：
  - 问题 1：引擎对七种 Residence Pass 关系的日期断言都通过，失败在说明分组断言上。
  - 建议 1：Residence Pass 选公民的子女时仍显示亲子关系。
  - 风险 2：公民的父母配参与者之妻等组合仍出现矛盾提示。
  - 改后全部通过。
- **完整验收**：`(export VITEST_MAX_WORKERS=2; pnpm lint && pnpm typecheck && pnpm test && pnpm build)` 在合入 #93 之后运行，退出码 0。error-report 2、policy-data 23、engine 6,131（1 项既有跳过）、game 1,382、web 1,160 项通过；构建 75/75 页。
  - 首页 12 张国家卡片，马来西亚卡片 7 个 `<li>`；离线清单与 sitemap 各含马来西亚五页，美国游戏页也在离线清单中。
  - 第一次运行在 e2e 包的 lint 一步失败：暂停时被中断的那次 e2e 在 `apps/e2e/test-results` 留下了 Playwright 追踪文件。删除后重跑通过，代码未改。
- **e2e**：确认 4490 端口空闲后运行 `cd apps/e2e && E2E_PORT=4490 npx playwright test tests/malaysia.spec.ts tests/site.spec.ts --project=desktop --reporter=line`，7 项通过。跑完删除 `apps/e2e/test-results`，端口已释放。
- 本轮新写的文件、报告与 commit 中没有本机绝对路径（对 `git diff origin/main` 与提交说明检索确认）。

### 3. 没做或没验证的

- 本地未 push、未开 PR（PR #99 由统筹开）。
- 本轮没有重新截图走查。可见变化只有两类：部分关系下少几道题、提示出现的条件变窄，都由单测渲染覆盖。
- e2e 只跑了 desktop 项目的两个文件。

### 4. 发现与建议

- 马来西亚问卷现在有两套显示条件：大多数字段用 `for` 加 `when`，婚姻与亲子几题用 `reads`。以后若再有"不同路径在不同答案下读取"的字段，可以统一改用 `reads`。

## 审核修正（review114-4）

审核者为 Codex gpt-6.2-sol（只读），依据审核意见 review114-4。

### 1. 做了什么（按 commit）

| PROGRESS | commit | 审核项 |
|---|---|---|
| — | `e1bfa825 Merge: 合入 main（日本游戏跟进 #101）` | 只有 `PROGRESS.md` 冲突，取并集（main 1230–1233，本分支 960–982）；main 只改了游戏文件与报告，与本分支不重叠 |
| 983 | `d672def0 Fix: 马来西亚 Residence Pass 类别说明随核验状态变化` | 问题 1 |
| 984 | `64e90d90 Fix: 马来西亚 Residence Pass 担保人问题写明"是"的含义` | 问题 2 |
| 985 | `03c80524 Fix: 马来西亚草稿中的空值按未答处理，不判成不满足` | 问题 3 |
| 986 | `35bc74a7 Fix: 马来西亚各路径的日期都标为满足所评估条件的申请日` | 问题 4 |
| 987 | `f2040fea Fix: 马来西亚政策目录补 Residence Pass 第 5 类的条件标题` | 问题 5 |
| 988 | `Docs: 任务 114 报告补第四轮审核修正（review114-4）` | 本节；正文日期标签一段同步改正 |

- **问题 1**：Residence Pass 类别说明按类别核验状态写：
  - 满足时写"按所填关系属第 X 类"；
  - 待确认时写"按所填关系可能属第 X 类，尚待确认"，例如永久居民子女未填亲子关系；
  - 不满足时不写，例如永久居民的离婚配偶、继子女；
  - 公民的离婚配偶不写这句，只由第 3 类（iii）的法院监护权一句说明（SRC-508）。

  引擎单测分中英文核对四种情形。
- **问题 2**：担保人题目改为"有符合条件的马来西亚公民担保并一同到场"。作答前的提示写明"是"的含义：担保人是年满规定年龄的马来西亚公民，递交材料时一同到场；在沙巴、砂拉越申请的还须是当地籍公民（SRC-508 Conditions to apply）。年龄由页面从 policy-data 的 `residencePass.sponsorMinAge` 填入，文案只有占位符。这样"是"与引擎 `residencePassSponsor` 的含义一致，引擎判定不变。
- **问题 3**：草稿里的空字符串与 `null` 一律按未答处理，校验与"只取仍显示的答案"用同一判断。
  - 分享链接回读：`decodeDraft` 之后取仍显示的答案，空值不再进入评估。
  - 本机存储回读：结果页经 `draftStorage` 直接读取，不调用 `decodeDraft`，评估时同样只取仍显示的答案。
  - 必填项的空值：已完成的结果缺必填项时退回修正；进行中草稿留空的行为不变。
  - 单测覆盖审核的两例：只选就业准证、月薪为空串，以及永久居留之妻、护照到期日为空串，在分享与存储两条路径上都是待确认。另逐题把 59 个问题（模拟日期与两个名单以外的全部问题）设为 `""` 与 `null`，核对评估结果与不填相同。
- **问题 4**：引擎只在全部所查条件满足时给出路径日期，且就是当次核验的申请日。所以 15 条路径的结果与对比行都改用"满足所评估条件的申请日"，不再有路径称"最早可申请日期（推算）"。
  - 单测逐条路径核对标签。
  - 用 1,500 组随机答案核对日期只在满足时出现、且等于模拟日期。
  - 就业准证在 2026-11-25、2027-02-01 两个模拟日期渲染结果页与对比页。
  - 本报告正文的日期标签一段同步改正。
- **问题 5**：目录样本补前公民。`my.rp.long-term-pass` 收录第 5 类的"有效长期准证"／"Valid long-term pass"，与"持长期准证居住年数"并列。目录一致性测试在 ID、来源、PD 之外，用同一组请求（两个边界请求加 4,000 组随机答案）按中英文逐条件比对标题。

### 2. 怎么验证的

- 先失败后通过：每项先写测试，在改源码前确认失败，改后全部通过。
  - 问题 1：永久居民离婚配偶的说明含"按所填关系属第 4 类"。
  - 问题 2：提示没有年龄占位符。
  - 问题 3：月薪为空串的分享草稿判为不满足。
  - 问题 4：归化等路径的标签仍是共用标签。
  - 问题 5：目录缺两条标题。
- 引擎 `test/malaysia-full.test.ts` 125 项、web `test/malaysia.test.tsx` 37 项通过。
- 完整验收：`(export VITEST_MAX_WORKERS=2; pnpm lint && pnpm typecheck && pnpm test && pnpm build)` 在 987 之后运行，退出码 0。error-report 2、policy-data 23、engine 6,132（1 项既有跳过）、game 1,385、web 1,162 项通过；构建 75/75 页。
- e2e：确认 4490 端口空闲后运行 `cd apps/e2e && E2E_PORT=4490 npx playwright test tests/malaysia.spec.ts tests/site.spec.ts --project=desktop --reporter=line`，7 项通过；跑完删除 `apps/e2e/test-results`，端口已释放。
- 本节、新写的文件与提交说明不含本机绝对路径。

### 3. 没做或没验证的

- 风险（两段家庭关系共用一组答案）按统筹决定保持现状。
  - "与公民或永久居民的关系"与"与 REP 参与者的关系"指向不同婚姻时，Residence Pass 与 REP 仍收到同一组分居、离婚答案。
  - 旧的 REP 关系留在草稿里时，切回该关系后，此前隐藏的婚姻答案会重新出现。
  - 评估与分享只用当时仍显示的答案。问卷已在两边读取同一组答案时给出说明或矛盾提示。
  - 把不同关系的婚姻答案分开存放留待以后扩展。
- 本轮没有重新截图走查：可见变化只有说明与提示文字、日期标签，由单测渲染覆盖。
- e2e 只跑了 desktop 项目的两个文件。本地未 push、未开 PR（PR #99 由统筹开）。

### 4. 发现与建议

- 引擎的 `residencePassSponsor` 是一个布尔值，担保人的年龄、籍贯条件现在由问卷题面说明。若以后要在结果里分别说明哪一项不符，需要把这几项拆成单独的问题和引擎字段。

## 审核修正（review114-5）

审核者为 Codex gpt-6.2-sol（只读），依据审核意见 review114-5。

### 1. 做了什么（按 commit）

| PROGRESS | commit | 审核项 |
|---|---|---|
| — | `956a7ff1 Merge: 合入 main（希腊游戏 #92）` | `sw.js` 与 `about-page.test.tsx` 缓存版本改为 `2026-11-28-my4`；`site-countries.ts` 自动合并，保留希腊游戏登记；`PROGRESS.md` 自动合并 |
| 989 | `12247032 Fix: 马来西亚回读时把空名单与名单行空值转为未答` | 问题 1 |
| 990 | `043ef948 Fix: 马来西亚 Residence Pass 的公民父母限亲生父母` | 问题 2 |
| 991 | `Docs: 任务 114 报告补第五轮审核修正（review114-5）` | 本节 |

- **问题 1**：分享解码（`decodeDraft`）与本机存储回读（`restoreStoredDraft`，结果页与问卷都经它）先把空字符串与 `null` 移除为未答，包括记录里的各项、准证与出境记录两个名单本身，以及名单行内各项。
  - `[]` 仍表示确认没有。
  - 模拟日期为空串或 `null` 时统一为空串，提交时报必填。
  - 名单为 `""` 时问卷不再抛 `rows.map is not a function`；为 `null` 时显示"没有记录"，不再显示"撤销没有记录"。
  - 已完成的结果遇到空名单时退回修正，结果页读本机存储也不会出错。
  - 上一轮对 59 个问题的逐题测试保留；本轮补上两个名单的 `""`、`null`、`[]` 三种值，模拟日期的两种空值，以及名单行内 6 项（准证种类、开始日、最后有效日、离开、回来、原因）的两种空值。
- **问题 2**：SRC-508 Category 3 只列"Biological mother/father to a Malaysian citizen"，引擎把"公民的父母"判为第 3 类满足。
  - 选项改为"马来西亚公民的亲生父母"／"Biological parent of a Malaysian citizen"。
  - 关系一题的提示注明养父母、继父母不属这一项，都不是就选"没有上述关系"。
  - 引擎第 3 类说明的"父母"改为"亲生父母"，英文为"biological parents"。
  - 引擎与页面单测分中英文核对。

### 2. 怎么验证的

- 先失败后通过：每项先写测试，在改源码前确认失败，改后通过。
  - 问题 1：名单为 `""` 时解码后仍是空串。
  - 问题 2：选项仍是"马来西亚公民的父母"，引擎说明不含"亲生父母"。
- 引擎 `test/malaysia-full.test.ts` 125 项、web `test/malaysia.test.tsx` 39 项通过。
- 完整验收：`(export VITEST_MAX_WORKERS=2; pnpm lint && pnpm typecheck && pnpm test && pnpm build)` 在 990 之后运行，退出码 0。error-report 2、policy-data 23、engine 6,132（1 项既有跳过）、game 1,410、web 1,186 项通过；构建 76/76 页。
- e2e：确认 4490 端口空闲后运行 `cd apps/e2e && E2E_PORT=4490 npx playwright test tests/malaysia.spec.ts tests/site.spec.ts --project=desktop --reporter=line`，7 项通过；跑完删除 `apps/e2e/test-results`，端口已释放。
- 本节、新写的文件与提交说明不含本机绝对路径。

### 3. 没做或没验证的

- 两条风险按报告保留，原因见上一节"没做或没验证的"：两段家庭关系共用一组答案；旧 REP 关系留在草稿时，切回后隐藏的婚姻答案会重新出现。
- 公民的公婆（SRC-508 Category 3 另列，须持有效准证）在问卷里没有单独的关系选项，只能选"没有上述关系"，沿用规则任务的范围。
- 本轮没有重新截图走查：可见变化只有选项与提示文字，由单测渲染覆盖。
- e2e 只跑了 desktop 项目的两个文件。本地未 push、未开 PR（PR #99 由统筹开）。

### 4. 发现与建议

- 无新增。

## 审核修正（review114-6）

审核者为 Codex gpt-6.2-sol（只读），依据审核意见 review114-6。

### 1. 做了什么（按 commit）

| PROGRESS | commit | 审核项 |
|---|---|---|
| 992 | `bc0a10c1 Fix: 马来西亚引擎把问卷未列的公民亲属关系判为待确认（review114-6）` | 问题：引擎判定与 PD-434 |
| 993 | `34977faf Fix: 马来西亚关系题分开"确无亲属关系"与"未覆盖的亲属关系"（review114-6）` | 问题：问卷选项；要求 2 的回读；要求 3 的回归测试 |
| 994 | `Docs: 任务 114 报告补第六轮审核修正（review114-6）` | 本节；要求 4 的两条风险 |

- **问题**：关系一题同时供 Residence Pass 与永久居留完全外国人类（WAS）使用。公民的法定养父母、公民配偶的父母只能选"没有上述关系"，问卷送出 `tie: 'none'`：WAS 的类别条件判为满足，Residence Pass 判为不适用。本轮不扩大规则覆盖范围，只把两种情形分开：
  - 引擎关系新增 `other-citizen-family`，表示与马来西亚公民有问卷未列的亲属关系；`none` 表示与马来西亚公民没有任何亲属关系，也不属其他选项。
  - WAS：遇到 `other-citizen-family` 时类别条件为 `UNKNOWN` 并挂 PD-434，路径待确认。说明写明指南没有定义"亲属关系"（hubungan kekeluargaan），这一关系是否使申请人不属此类别须按指南核对（SRC-505 §3.11 p14、§4 p17、§5.4 p21）。
  - Residence Pass：类别条件为 `UNKNOWN`、不挂 PD，路径待确认，不再是不适用。SRC-508 第 3 类已列出持有效准证的公民公婆等情形，只是问卷没有逐项询问，所以说明写"须按 SRC-508 核对"。"持长期准证居住年数"一项说明所需年数取决于所属类别。
  - 问卷新增一项"与马来西亚公民有上面未列的亲属关系（如养父母、公婆）"，英文为"Another family relationship to a Malaysian citizen not listed above (such as an adoptive parent or a parent-in-law)"。
  - 原"没有上述关系"改为"与马来西亚公民没有任何亲属关系，也不属上述情形"，英文为"No family relationship to a Malaysian citizen, and none of the above"。
  - 关系一题的提示写明养父母、公婆等选前一项，与马来西亚公民没有任何亲属关系才选最后一项。
  - 待定细节：PD-432 已由美国规则使用，PD-433 已由葡萄牙游戏分支使用，所以新登记为 PD-434。登记行写明 Residence Pass 遇到同一答案为何不挂本项。
  - 政策页：目录样本补一组 `other-citizen-family`，WAS 类别条件列出 PD-434。目录一致性测试的随机答案也会选到这一关系，缺这组样本时测试失败。
- **要求 2，旧草稿与旧分享链接里的 `none`**：保持原含义，即与马来西亚公民没有亲属关系；不改写，也不退回未答。
  - 与现有做法一致：上一轮把"公民的父母"收窄为"亲生父母"时，已存的 `parent-of-citizen` 也没有改写。
  - 退回未答需要按版本区分新旧草稿。本机存储只在草稿版本等于模块版本时读取（`lib/storage.ts`）：只升草稿版本，新草稿会读不回；升模块版本会更换存储键，并拒绝现有 v1 分享链接。
  - 马来西亚页面尚未合入 main，线上没有这类旧草稿或分享链接。
  - 回到问卷编辑时，已存的 `none` 显示为新文字，旁边就是"上面未列的亲属关系"一项，可以改选。
  - 测试：同一份 `none` 草稿经分享解码、`{country, v, draft}` 分享信封、结果页读本机存储三条路径，WAS 类别仍为 `MET`，Residence Pass 仍为不适用；编辑页选中 `none` 并列出新选项。
- **要求 3，回归测试**：页面单测从问卷草稿经 `malaysiaRequest` 转成请求，再调用 `evaluateMalaysiaFull`。
  - 公民的法定养父母走 WAS：类别为 `UNKNOWN` 并挂 PD-434，路径待确认；同一草稿改选"没有任何亲属关系"仍为 `MET`。
  - 公民配偶的父母（持其他长期社交访问准证，有担保人）走 Residence Pass：类别为 `UNKNOWN`，说明提到公婆，路径待确认，不是不适用。
  - 引擎单测另按中英文核对两条路径的状态、PD、来源与说明。

### 2. 怎么验证的

- 先失败后通过：新测试先写，在改源码前确认失败。
  - 引擎：未列关系在 WAS 与 Residence Pass 的类别条件上都是 `NOT_MET`。
  - 页面：问卷没有"上面未列的亲属关系"一项。
  - 改问卷后，政策目录一致性测试因目录缺 PD-434 失败，补样本后通过。
- 引擎：`VITEST_MAX_WORKERS=2 npx vitest run test/rules.test.ts test/malaysia-full.test.ts`，169 项通过（其中 `malaysia-full` 127 项）；`npx tsc --noEmit -p .` 通过。
- policy-data：`VITEST_MAX_WORKERS=2 npx vitest run`，23 项通过。
- web：`test/malaysia.test.tsx` 41 项通过；`npx tsc --noEmit -p .` 通过。
- web 整套：`VITEST_MAX_WORKERS=2 npx vitest run` 1,188 项通过。第一次运行时本机负载很高，`test/greece-game.test.tsx` 有 3 项超时，与本次改动无关；重跑 54 个文件全部通过。
- lint：两次提交改动的源码与测试文件过 ESLint 与 Prettier 检查；`docs/` 与 `PROGRESS.md` 在 `.prettierignore` 内。
- 页面：`pnpm --filter web build` 退出码 0。用静态服务器打开预置了新选项的关系一题，中英文各在 1,280 与 375 宽度截图，没有横向溢出。截图存在 `<scratchpad>`，没有提交。
- 三次提交都经过仓库已装的隐私检查钩子，没有用 `--no-verify`。本节、新写的文件与提交说明不含本机绝对路径。

### 3. 没做或没验证的

- 本轮按统筹要求只跑受影响的单测、typecheck 与 lint，没有跑完整验收与 e2e。
- 两条风险按审核意见写入报告，不改代码：
  - 含空必填名单的旧分享链接无法沿用原答案修正。例如 `completed: true`、`passes: null` 的分享链接：结果页提示补答，但不载入分享草稿，按钮打开本机问卷。共用的分享结果处理（`lib/page-result.ts`）遇到未完成的分享草稿时只显示补答提示、不导入草稿，澳大利亚、德国、希腊、爱尔兰、日本、葡萄牙、西班牙相同。同样的数据从本机存储回读时会保留其他答案，并定位到准证步骤。正常提交无法生成这类链接，影响限于异常分享数据。
  - REP 与 Residence Pass 指向不同婚姻时，仍共用一组分居、离婚答案；旧 REP 关系重新选回时，可能带回先前隐藏的婚姻答案。问卷会提示矛盾，评估与分享只取当时可见的值。
- 已存的 `none` 保持原含义：此前把养父母、公婆选成"没有上述关系"的草稿，要回到问卷改选后才会变成待确认。
- 新增的一项只给出待确认，不细分公婆、养父母等具体情形，规则覆盖范围不变。
- 本地未 push、未开 PR（PR #99 由统筹开）。

### 4. 发现与建议

- 第一条风险若要处理，可以让结果页把未完成的分享草稿带进问卷修正，并在覆盖本机草稿前询问。这会改动各国共用的分享结果处理，应另开任务。
- 第二条风险若要处理，需要按关系分别存放婚姻答案，涉及草稿结构与回读，也适合单独的任务。
- 若以后要细分公婆、养父母、法院监护等情形，可以把关系一题按 SRC-508 第 3 类逐项列出，由引擎分别判定。WAS 的"亲属关系"范围仍要等 PD-434 有官方说明。
