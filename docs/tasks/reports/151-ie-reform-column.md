# 任务 151：爱尔兰——"修法草案"一栏（General Scheme 2026）

实现者：Claude Opus 5.5（子 agent）。分支 `fable/151-ie-reform-column`，基于 main `0bb28251`。

## 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| 2000 | `Docs: 核对爱尔兰入籍修法草案各 Head 原文，新增 PD-490 至 PD-497（任务 151）` | `docs/SOURCES.md` 的 SRC-098 一节补逐 Head 的页码定位与 2026-11-29 复核结果；`docs/pending-details.md` 新增 PD-490 至 PD-497，PD-119 改为指向第二栏。 |
| 2001 | `Feat: 爱尔兰入籍修法草案规则集参数（任务 151）` | 新参数文件 `packages/policy-data/src/parameters/ireland-general-scheme-2026.ts`（`ruleSetId: 'ie.general-scheme-2026-09'`，`basedOn: 'ie.current-law-2026-11'`，`asOf: 2026-11-29`），每个值带 SRC-098 页码。 |
| 2002 | `Feat: 爱尔兰引擎新增入籍修法草案一栏的评估（任务 151）` | 引擎（见下"逐项"）；问卷字段表加三个问题（字段表对引擎类型做编译期覆盖检查，必须与引擎类型同一提交）；问卷样本生成不再产生空分组；新增引擎测试 9 个。 |
| 2003 | `Feat: 爱尔兰结果页、对比页与政策页显示入籍修法草案一栏（任务 151）` | 结果页、对比页、政策页、首页范围说明、游戏面板；新增 web 测试 7 个、游戏测试 1 个。 |
| 2004 | `Test: 爱尔兰 e2e 覆盖修法草案一栏；任务 151 报告` | e2e 一条；本报告。 |

### 规则集与法律状态

- 规则集 `ie.general-scheme-2026-09`：`kind: 'ANNOUNCED'`、`status: 'ANNOUNCED_NOT_IN_FORCE'`、不填 `effectiveFrom`（SRC-098 Head 2(2)，p4：由部长令生效、可分批；截至 2026-11-29 仍未作为 Bill 提交）。结果页、对比页的徽章沿用共用组件，显示"已公布、未生效"；栏标题是"修法草案（General Scheme 2026，尚未立法）"；结果页与对比页顶部另有提示 `ie.result.draftBillNotice`（"「修法草案」一栏不是现行法律……草案尚未作为法案提交，条文与生效日都可能变化……现在递交以现行法律一栏为准"）。
- 第二栏只评估一般入籍（s15）与配偶入籍（s15A）。所选的其他路径在第二栏列为不适用的说明项，不评估：
  - `IE-DRAFT-OTHER-CITIZENSHIP` 在爱尔兰出生的未成年人入籍（SRC-091 s15B，p22）及酌情入籍（SRC-091 s16(1)，p25，如 Irish associations、难民、公共服务及由已入籍家长代办的未成年人入籍）。拟议 s16(1B) 明列 s15B 的良好品格条件（SRC-098 Head 8，p17），Head 9 修改入籍可计居住规则（pp18–20）。这些路径在第二栏统一提示"本栏没有评估，请看现行法律一栏"。
  - `IE-DRAFT-NOT-COVERED`：Stamp 4、Stamp 5、LTR、EU／WA 永久居留。草案没有修改这些许可，写"沿用现行法律一栏的结论"。
  - 英国的第二栏只有一条路径，没有"未变化路径"的先例可循；这里取"列出、不评估"，是为了让第二栏总是存在（两栏布局不变），也让读者知道其他路径为什么不在这一栏。
- 一般及配偶入籍的语言与公民知识标准均待另行规定，一般入籍还须等候最低收入标准（SRC-098 Heads 5–7，pp7–14）。因此第二栏的路径结论最多为"待确认"。草案路径另给 `timeStatus`／`timeEarliestDate`（结果页的"时间条件"行，共用组件已有），只看居住与婚姻年限。

### 逐项：第二栏的每项条件

页码均为 SRC-098 PDF 页序（与页脚印刷页码相同，封面为 p1）。

**1. 一般入籍的连续居住与累计居住（`IE-NAT-CONTINUOUS`、`IE-NAT-PRIOR`）**

- 原文：Head 5 subhead 1(a)（p7）新 s15(1)(c)："two year's continuous residence in the State immediately before the date of the application and, during the ten years immediately preceding that period, … a total residence in the State amounting to six years"。
- 与现行法律的差别：现行 s15(1)(c) 为 1 年连续加此前 8 年内累计 4 年（SRC-091 p19）。
- 实现：入籍计时（`evaluateIrelandTimeline`）改为按请求里的 `naturalisationClock` 取连续年数、回溯年数、累计天数与婚姻年数，缺省为现行法律（`IE_CURRENT_CLOCK`），草案一栏传 `IE_DRAFT_BILL_CLOCK`。累计 6 年按 2190 天、严格读法每个 2 月 29 日加 1 天（PD-492，同 PD-113）。计时起点、预测窗口、证据年份（A08 的 claim）都随之取草案年数。
- 测试：`two years continuous plus six of the ten before: the earliest date moves to 2029-01-02`（`packages/engine/test/ireland-draft-bill.test.ts`；Stamp 4 自 2021-01-01，现行法律当天满足，草案最早 2029-01-02，较宽读法 2028-12-31）。

**2. 连续居住期内的缺席（`IE-NAT-ABSENCES`）**

- **原文**　Heads 5、6 把一般及配偶入籍的连续居住改为两年（Head 5 subhead 1(a)，p7，及 Head 6 subhead 3，p11）。草案未修改 s15C(1)–(3)（SRC-091 p23）。该条适用于按 s15、s15B 在爱尔兰境内或按 s15A 在爱尔兰岛的一年连续居住。累计不超过 70 天的缺席仍可计入居住，部长认定例外情况时可再计入累计不超过 30 天的缺席。
- 差别：现行 70 天内满足、71 至 100 天须部长认定、超过不符合，只看最后一年。
- 实现：草案一栏严格读法不给缺席额度（没有缺席才满足），较宽读法每一年各按 s15C 的 70 + 30 天；有缺席但每年都不超过 100 天为 `UNKNOWN`（PD-491），任一年超过不满足。结果页这项的短标题改为"连续居住期内的缺席（草案未改 s15C）"。
- 测试：`absences: none needed for the strict reading, more than 100 in either year fails`（短行程现行满足、草案待确认；第二年前 103 天的行程现行不受影响、草案不满足）。

**3. 临时保护与 s16A 新增的不计入期间**

- **原文**　Head 9 subhead 1(b)（pp18–19）扩大入籍时在爱尔兰境内的不计居住期间。拟议 s16A(1)(e)–(f) 涵盖 IPA 2026 s237(8) 和 IPA 2015 s60(6) 的临时保护许可（Explanatory Note，p19）。(g)–(j) 分别涵盖 EU Treaty Rights 审查期间持临时许可但最终未获居留、复核期间持临时许可但最终被认定无权入境或居留、因欺诈或滥用权利被拒发或撤销许可，以及后来被认定原本无权行使该权利的居住期间。(k) 涵盖部长另行规定的临时或有限期许可。Subhead 2（p19）及 Explanatory Note（p20）说明 s16A 变更不适用于生效前已递交的入籍申请。
- 差别：现行法律一栏按 PD-460 把临时保护放在较宽读法里（不改）。
- 实现：草案一栏临时保护两种读法都不计入（PD-496），新冠自动延期也不再把临时保护带入较宽读法；(g)–(j) 本模拟器没有对应许可类别，在"未核对"里提示；(k) 清单未定，"其他"许可照旧待确认（PD-114）。
- 测试：`temporary protection is left out on both readings`。

**4. 配偶入籍的婚姻、连续与累计居住（`IE-SPOUSE-MARRIAGE` 等）**

- **原文**　Head 6 subheads 1–4（p11）把 s15A(1)(c)(i)–(ii) 的婚姻及民事伴侣关系年限由 3 年改为 5 年，把 (e) 的连续居住由 1 年改为 2 年，并把 (f) 改为在连续居住期之前的 5 年内在爱尔兰岛累计居住 3 年。
- 差别：现行婚姻 3 年、1 年连续、此前 4 年内累计 2 年。
- 实现：同第 1 项，婚姻 5 年、2 年连续、5 年内 1095 天；北爱尔兰与外派的处理沿用现行代码。
- 测试：`five years of marriage, two years continuous and three of the five before`（2023-11-23 结婚，现行满足，草案最早 2028-11-23）。

**5. 自足条件（只用于一般入籍）：`IE-DRAFT-INCOME`、`IE-DRAFT-WELFARE`、`IE-DRAFT-DEBTS`**

- **原文**　Head 5 subhead 1(c)（p7）拟增 s15(1)(f) 自足条件。Subhead 3（p8）拟增 s15(3)，要求递交当日及审理期间 (a) 收入不低于规定的最低收入、(b) 不领取规定的福利或住房支持、(c) 不欠 Revenue Commissioners 或 Department of Social Protection 的债务，也无未缴法院罚款。(b) 还要求递交前 2 年内未领取上述福利或支持。按拟议 s15(4)，部长在认定递交前 2 年内领取期累计不超过 6 个月时，可酌情批准不满足 (b) 的一般入籍申请。Head 7 拟增 s15F（pp13–14），由部长为 s15(3)(a)–(b) 另行规定最低收入、福利及住房支持项目。Head 6 的配偶入籍修订没有自足条件（p11）。
- 差别：现行没有这一条。
- 实现：最低收入总是 `UNKNOWN`；福利答"没有"满足，答"领取过、合计不超过 6 个月、现在没有"或"超过 6 个月或现在仍领取"都为 `UNKNOWN`（清单未定，前者另属部长酌情）；欠款答"有"不满足。都挂 PD-493。配偶路径不出现这三项，问卷也不问。
- 测试：`self-sufficiency, offences, language and civics`、`no self-sufficiency condition; offences, language and civics apply`（引擎）；`task 151: the draft bill questions are asked only on the pathways that read them`（web）。

**6. 附表 1 罪行（`IE-DRAFT-OFFENCES`）**

- 原文：Head 5 subhead 1(c)（p7）新 s15(1)(g)、Head 6 subhead 5（p11）新 s15A(1)(i)："has not committed any offences listed in the first schedule … at any point before or after an application"；附表 1（p22）列 7 类。
- 差别：现行只有良好品格（A02），没有这项明文禁止。
- 实现：按自报，"有"不满足，"没有"满足，未答 `UNKNOWN`（PD-495：是否以定罪为准、是否追溯到修法前，草案没写）。清单进参数 `scheduleOffences`，政策页显示。
- 测试：同第 5 项。

**7. 语言能力与公民知识（`IE-DRAFT-LANGUAGE`、`IE-DRAFT-CIVICS`）**

- **原文**　Head 5 subhead 1(c)（p7）拟增 s15(1)(h)–(i)，Head 6 subhead 5（p11）拟增 s15A(1)(j)–(k)。一般与配偶入籍均须具备爱尔兰语、英语或爱尔兰手语能力及爱尔兰公民知识，标准和核验方式由部长规定。Head 8（p17）拟增 s16(1A)，部长可在另行规定的情形下酌情豁免这两条路径的语言和公民知识条件。
- 实现：总是 `UNKNOWN`（PD-494），不提问。
- 测试：同第 5 项。

**8. 生效日与过渡（`IE-DRAFT-COMMENCEMENT`，信息项）与申请期间的持续条件**

- **原文**　Head 2(2)（p4）授权部长以命令分批指定生效日。Head 9 subhead 2 的过渡安排限于 s16A 的变更（pp19–20），Heads 5、6 的年限变化没有专门过渡条款。Head 5（p7，Explanatory Note 见 p9）拟增 s15(1)(j)，一般入籍申请人在决定作出前须继续在爱尔兰合法居住，并维持 (b)、(f)、(g) 的良好品格、自足及未犯附表 1 罪行条件。
- 实现：每条草案路径列一条信息项"草案生效日与过渡安排"，`UNKNOWN`，不影响结论（PD-490），摘要写明本栏假设递交时草案已按现文本生效；s15(1)(j) 写进一般入籍的"未核对"（PD-497）。
- 测试：`self-sufficiency, offences, language and civics`（信息项）、同上（"未核对"）。

### 与调研摘要不一致、以原文为准的地方

- 自足条件只加在 s15（一般入籍），Head 6 没有给配偶加；摘要未区分。
- 自足条件要求递交前 2 年、递交当日及审理期间均未领取规定的福利或住房支持。递交前 2 年内领取期累计不超过 6 个月，属于拟议 s15(4) 的部长酌情范围（Head 5，p8）。最低收入标准待按拟议 s15F(1) 另行规定（Head 7，p13）。
- Head 9 对已递交申请的保留只在 s16A 的范围内；年限变化（Head 5、6）没有任何过渡条款。
- Head 9 的临时保护排除包括 IPA 2026 s237(8) 及 IPA 2015 s60(6) 两类许可，另列 EU Treaty Rights 相关期间及部长可另行规定的临时或有限期许可（pp18–19）。
- Head 8（p17）拟增 s16(1B)，明确一般入籍 s15(1)(b)、配偶入籍 s15A(1)(b) 和在爱尔兰出生的未成年人入籍 s15B(1)(b) 的良好品格条件在任何情形均不得豁免。草案栏的一般及配偶入籍已通过 `A02` 核对品格，任一路径的品格判定不满足时返回 `NOT_MET`。配偶已获年限豁免时也须通过该检查。
- Head 4（p6）拟修改 s6B(4)，使 s6A 的出生取得国籍居住计算继续与 s16A(1) 的不计入规则一致。拟议 s6B(4A) 规定，生效前出生的人不适用拟议 s6B(4)。Head 10（p21）拟在 s19(1) 增加基于公共政策、公共秩序或国家安全利益撤销入籍证书的理由。这两项分别涉及出生取得国籍与入籍后的撤销，均在草案栏的评估范围外。

### 页面

- 结果页（`apps/web/lib/ireland-module.ts`）：每条路径各自用它的答案评估两栏，第二栏追加在 `result.columns` 之后；共用组件没有改动。现行法律一栏的计算与之前相同。
- 对比页：共用的 What-if 按 `result.columns` 两栏同时重算，不需要改。
- 政策页（`apps/web/lib/ireland-policy.ts`）：多一张规则集卡片（标题、徽章、SRC-098 来源）、草案规则（4 条时间规则用草案来源，7 条新条件）、草案参数；更新记录加"入籍修法草案（General Scheme）公布"（2026-09-21）。新条件只列在草案规则集下。
- 首页范围说明 `ie.scope` 改为说明有第二栏。
- 问卷：入籍一步新增一节"只用于「修法草案」一栏的问题"：附表 1 罪行（一般入籍与配偶）、所选递交日前 2 年及当日的福利与住房支持情况（只一般入籍）、所选递交日的国家债务与未缴法院罚款情况（只一般入籍）。走字段表的显隐（`paths`）与取值检查：不在所选路径时不显示、不进分享链接，取值不在选项内的分享与本机草稿拒收（回读用例 `a draft bill answer is outside its options`）。旧草稿与旧分享链接没有这三项，现行法律一栏结论不变，第二栏这三项为待确认（`task 151: an old link without the new answers keeps its current law result and leaves them to be confirmed`）。
- 游戏：游戏按现行法律评估，未改规则。游戏内的评估面板原来按 `displayedRuleSets` 的个数决定一栏还是两栏宽，第二个规则集出现后会变成半宽，所以面板改用只含现行法律规则集的模块副本（`apps/web/app/ireland/game/shell.tsx`），仍是整宽一栏。结局链接打开结果页时多出第二栏，第二栏缺答处为待确认（`task 151: the ending link also opens the draft bill column, with its new answers to be confirmed`）。

## 2. 怎么验证的

- 现行法律一栏不变的回归：改引擎前给 `evaluateIrelandFull` 临时加记录，跑引擎 `ireland-full`、`ireland`、游戏 `ie-pack`、web `ireland`、`ireland-game` 的现有测试，录下 5464 组请求与完整输出；改完后用临时测试逐组重算比较，5464 组完全相同（JSON 深比较）。临时记录代码与比较测试已删除，未提交。仓库里的回归断言：`the current law column ignores the draft bill answers`（引擎）、`task 151: the current law column is the same as assessing each pathway alone`（web，含 6 组随机问卷）。
- 完整验收（e2e 用例定稿前、其余改动之后）：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build` 退出码 0（`<scratchpad>/gate-151.log`）：error-report 3、policy-data 67、engine 6492 通过 1 跳过、game 1632、web 1636 项通过（英国平衡测试未超时），`next build` 成功。
- e2e：确认 4522 端口空闲后 `cd apps/e2e && E2E_PORT=4522 npx playwright test tests/ireland.spec.ts tests/ireland-game.spec.ts --project=desktop --reporter=line`：8 passed（`<scratchpad>/e2e-151.log`）。新用例 `naturalisation shows the draft bill column beside the current law, and the comparison updates both`：问卷填一般入籍与草案三问，结果页两栏与提示都出现，现行一栏的缺席（81 天）为待确认、草案一栏的缺席也为待确认并带 PD-491；对比页勾"假设没有出境记录"后两栏的"翻转为满足"都列出缺席一项。首轮这条失败一次：已满足的条件在折叠组里，断言改为存在而非可见，重跑通过。已删除 `apps/e2e/test-results`，服务已停、端口已释放。
- 截图（本地构建，Playwright 注入本机草稿：一般入籍与配偶入籍，Stamp 4 自 2021-01-01，2023-11-23 结婚）：`<scratchpad>/t151/result-{desktop,mobile}-{zh-CN,en}.png`（整页，1440 与 390 宽）与 `top-*.png`（页首）。看到：页首两枚徽章"现行法律""已公布、未生效"；黄色提示条说明第二栏不是现行法律；桌面两栏并排，左栏"现行法律与政策"（蓝色顶边、"现行法律"徽章），右栏"修法草案（General Scheme 2026，尚未立法）"（金色顶边、"已公布、未生效"徽章）；一般入籍左栏按现行法当天满足居住年限，右栏写最早 2029-01-02、"还差什么"列出此前回溯期累计居住，配偶入籍右栏列出婚姻满 5 年（2028-11-23 起）及语言、公民知识待确认；手机端两栏上下排列，页首有两栏的跳转按钮，每栏顶部有"跳到另一栏"链接，没有横向滚动。
- 提交均通过仓库的提交钩子。

## 3. 没做或没验证的

- gov.ie 的 General Scheme 发布页对命令行返回 403，未重新抓取；PDF 重新下载后 sha256 与登记一致。若要核对发布页，URL 为 `https://www.gov.ie/en/department-of-justice-home-affairs-and-migration/publications/general-scheme-of-the-irish-nationality-and-citizenship-amendment-bill-2026/`。
- 没有新登记来源，没有新下载的快照文件（已有快照足够）。2026-11-19 Joint Committee 立法前审查的会议记录（Oireachtas 开放数据 `https://data.oireachtas.ie/akn/ie/debateRecord/joint_committee_on_justice_home_affairs_and_migration/2026-11-19/debate/mul@/main.xml`）是证人意见，不是部门对草案的解释，没有引用。
- 第二栏评估 s15 和 s15A 的良好品格条件。s15B、s16 各路径、Head 4 的出生取得国籍及 Head 10 的入籍证书撤销在第二栏评估范围外。
- 第二栏没有单独的对比页控件（如福利答案）；对比页沿用现有控件，两栏同时重算。
- 第二栏会让有入籍路径的结果多算一遍计时，游戏结局链接测试改为 30 秒超时（本机约 6 秒）。

## 4. 发现与建议（范围外，不实现）

- LTR 路径对空分组（如 `ltr.burden: {}`）与未答的读法不同：问卷样本生成改变随机序列后，原有的"隐藏答案"测试在 LTR 上报差异，根因是样本里出现了问卷本身不会保存的空分组。本任务只改了样本生成（不生成空分组）；若分享链接被手工构造成带空分组，经整理后会被去掉，结果与问卷一致，但引擎层面空分组与未答不等价，可考虑统一。
- 草案成为 Bill 后，须重新核对 s15C 是否随连续居住改为两年、过渡条款、最低收入与福利清单的条例，届时 PD-490 至 PD-497 多数可以关闭，规则集按 `docs/versioning.md` §4 升版。
- 结果页顶部的"政策核对日期"仍取现行法律参数的 `asOf`（2026-11-23）；草案参数的 `asOf` 是 2026-11-29。英国按两栏较晚者显示（`docs/versioning.md` §5.2），是否对爱尔兰也这样做可另定。

## 审核修正（review151-1）

### 1. 做了什么

- 建议提交 `Fix: 修正爱尔兰入籍计时与草案条件说明（review151-1）`。文件为 `packages/engine/src/ireland.ts`、`packages/engine/src/ireland-full/{conditions,naturalisation}.ts`、`packages/engine/test/ireland-draft-bill.test.ts`、`docs/pending-details.md` 和 `PROGRESS.md` 第 2005–2008 行记录。
  - **问题 1**　现行栏按 SRC-091 s15C(1)–(3)、(5)（pp23–24）直接计算递交日前一年的缺席，恢复基线的闰日结果。草案的年度分桶从递交日倒推，覆盖到递交日前一天（SRC-098 Heads 5、6，pp7、11，PD-491）。
  - **问题 2**　一般与配偶入籍均按 Head 9 新 s16A(1)(e)–(f)（SRC-098 p18）排除临时保护。重叠的通用免登记证据在两种口径下均无法恢复可计天数。有独立可计许可的日期仍可计入（PD-496）。
  - **问题 3**　超限的缺席检查显示两种模拟口径均未通过，并明确两年期间的法定缺席额度仍待确认。较宽口径中额外天数须部长认可例外情况（SRC-091 s15C，SRC-098 Heads 5、6，PD-491）。
  - **问题 4**　过渡项保持 `UNKNOWN`，说明部长可分批令条款生效、年限变化的过渡安排未定，以及 Head 9 的 s16A 变更不适用于生效前已递交的入籍申请（SRC-098 Head 2 p4、Heads 5–6 pp7–12、Head 9 pp19–20，PD-490）。
  - **风险 1**　福利答项保持 `UNKNOWN`。说明与 PD-493 保留递交前领取累计在酌情范围内、递交时或审理中仍领取时的解释空间（SRC-098 Head 5 新 s15(3)(b)、(4)，pp8–10）。
  - **风险 2**　草案配偶路径的预测采用获批豁免后剩余的时间条件。固定回归中，仅婚姻年限获豁免时显示 `FUTURE` 和 `2030-11-30`，外派资料未确认时显示 `UNKNOWN` 且无日期。草案婚姻和居住年限见 SRC-098 Head 6（p11），配偶豁免依据见 SRC-091 s15A(2)（p21）。
- 建议提交 `Fix: 更新爱尔兰双栏页首政策核对日（review151-1）`。文件为 `apps/web/lib/ireland-module.ts`、`apps/web/test/ireland.test.tsx` 和 `PROGRESS.md` 第 2009 行记录。结果页和对比页显示两栏较晚的核对日 `2026-11-29`。同一测试文件固定闰日旧分享链接，验证两栏均统计 101 个缺席整日。
- 建议提交 `Docs: 记录爱尔兰修法草案首轮审核修正（review151-1）`。文件为本报告和 `PROGRESS.md` 第 2010 行记录。

### 2. 怎么验证的

- 修改前，新增及加强的定向断言重现了 7 处失败。固定回归覆盖闰日旧链接、临时保护叠加免登记证据、缺席上限说明、过渡说明、福利酌情、配偶部分豁免及页首日期。
- 从 `origin/main`（`b99862cd`）导出基线并独立回读旧分享链接。一般与配偶入籍的闰日和相邻缺席边界，加上普通日期对照，共 14 份中英文输出，现行法律整栏的序列化结果和分享载荷均与基线深比较相同。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 首轮的 lint、类型检查、error-report（3 项）、policy-data（67 项）、引擎（6,557 项通过、1 项跳过）和游戏（1,632 项）均通过。变量只传给了 lint，网页阶段有 4 项超时，整条命令退出 1。随后用 `VITEST_MAX_WORKERS=4 pnpm --filter web test && node --test scripts/` 串行复跑网页并补跑脚本测试，退出 0，网页 1,670 项及脚本 28 项全部通过。
- `node scripts/check-sensitive.mjs --all` 和 `git diff --check` 通过。

### 3. 没做或没验证的

- 浏览器截图和 e2e 由统筹验收。按本轮指定命令验收，生产构建未另跑。未下载新快照。
- 未暂存、提交或推送。工作分支为 `fable/151-ie-reform-column`，HEAD 为 `36f78235`，按上述分组由统筹提交。

### 4. 发现与建议

- 两年缺席的法定上限、Heads 5–6 的年限过渡安排和持续领取福利时的酌情适用范围，仍分别记录在 PD-491、PD-490 和 PD-493。

## 审核修正（review151-2）

### 1. 做了什么

- 建议提交 `Fix: 改期后重新确认爱尔兰草案福利与欠款（review151-2）`。文件为 `apps/web/lib/ireland-whatif.ts`、`apps/web/test/ireland.test.tsx` 的改期和分享回归、`docs/pending-details.md` 的 PD-493，以及 `PROGRESS.md` 第 2011 条。一般入籍在对比页改递交日时，草案栏的福利与欠款均回到 `UNKNOWN`，分享回读亦如此。只改出境记录时保留两项答案。依据为 SRC-098 Head 5 subhead 3，拟议 s15(3)(b)–(c)（p8）。
- 建议提交 `Fix: 修正爱尔兰草案条件与豁免说明（review151-2）`。文件为 `apps/web/i18n/countries/ireland-form.ts`、`apps/web/test/ireland.test.tsx` 的双语文案回归、`packages/engine/src/ireland-full/index.ts`、`packages/engine/src/ireland-full/naturalisation.ts`、`packages/engine/test/ireland-draft-bill.test.ts`、`docs/SOURCES.md`、`docs/pending-details.md` 的 PD-493 以外改动、本报告，以及 `PROGRESS.md` 第 2012–2014 条。
  - 附表 1 的问卷与草案结果以中英文说明认定标准待确认，包括是否需要定罪。评估继续采用自报，未答为 `UNKNOWN`。依据为 SRC-098 Head 5 subhead 1(c)（p7）和 Head 6 subhead 5（p11），见 PD-495。
  - 草案栏的 Head 9 说明写明复核后仍被认定无权入境或居住的临时许可期，并补上事后发现原本无权行使该权利的居住期。依据为 SRC-098 Head 9 subhead 1(b)(g)–(k)（pp18–19），见 PD-496。
  - 配偶入籍的草案时间预测在结果页与对比页提示，预测假设现行法律下已获批的豁免适用于草案对应条件。适用范围待确认，登记为 PD-498。依据为 SRC-091 s15A(2)（p21）和 SRC-098 Head 6（pp11–12）。

### 2. 怎么验证的

- 修改前，定向回归复现改期答案沿用、附表 1 认定文案和豁免提示缺失。修改后，`VITEST_MAX_WORKERS=4 pnpm --filter @uk-immigration/engine test test/ireland-draft-bill.test.ts` 通过 14 项，`VITEST_MAX_WORKERS=4 pnpm --filter web test test/ireland.test.tsx -t review151-2` 通过 5 项。固定回归核对改期与只改出境两种情景的现行法律整栏与原输入逻辑一致。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出 0。error-report 3 项、policy-data 67 项、引擎 6,559 项通过且 1 项跳过、游戏 1,632 项、网页 1,675 项、仓库脚本 28 项通过。
- `pnpm --filter @uk-immigration/engine --filter web --workspace-concurrency=1 build` 退出 0。确认静态产物包含爱尔兰问卷、结果和对比页。`node scripts/check-sensitive.mjs --all` 与 `git diff --check` 通过。
- 核对 SRC-091、SRC-098 的本地 PDF 原文。两个 SHA-256 均与 `docs/SOURCES.md` 一致。

### 3. 没做或没验证的

- 浏览器画面与 e2e 由统筹验收。未下载新来源快照，未暂存、提交或推送。

### 4. 发现与建议

- PD-495 的认定标准、PD-498 的既有豁免适用范围，可在最终法案、过渡条款或 ISD 指南明确后复核。

## 审核修正（review151-3）

### 1. 做了什么

- 建议提交 `Fix: 统一爱尔兰草案答项的递交日校验（review151-3）`。文件为 `apps/web/app/ireland/simulate/page.tsx`、`apps/web/lib/ireland-draft.ts`、`apps/web/lib/ireland-whatif.ts`、`apps/web/test/ireland.test.tsx`、本报告及 `PROGRESS.md` 第 2015 条。
- 问卷首步改期、对比页改期、草稿与分享回读共用递交日校验。福利、欠款只沿用对应递交日的答案。改期后两项回到 `UNKNOWN`，可按新日期重新作答。旧草稿和分享若缺少作答时对应的递交日，两项也回到 `UNKNOWN`。依据为 SRC-098 Head 5 subhead 3（p8），拟议 s15(3)(b)–(c)。
- 逐项核对草案栏。附表 1 题覆盖递交前后任何时点，改期时保留既有回答（SRC-098 Head 5 subhead 1(c)，p7，及 Head 6 subhead 5，p11）。最低收入、语言、公民知识和生效安排没有专用输入。婚姻、居住、缺席及许可按记录重算。

### 2. 怎么验证的

- 新增回归在修正前复现问卷改期、回读日期不符和旧数据无日期记录时沿用福利答案。修正后，`VITEST_MAX_WORKERS=4 pnpm --filter web test test/ireland.test.tsx -t 'review151-[23]|draft bill questions'` 通过 10 项。用例通过实际问卷字段回调改期及重新作答，对照本机草稿与分享结果，并逐项比较现行法律整栏。原对比页用例继续验证只改出境和切回原日期时沿用答案。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出 0。error-report 3 项、policy-data 67 项、引擎 6,559 项通过且 1 项跳过、游戏 1,632 项、网页 1,679 项、仓库脚本 28 项通过。
- `pnpm --filter web build` 退出 0，静态产物包含爱尔兰问卷、结果和对比页。`git diff --check` 与 `node scripts/check-sensitive.mjs --all` 通过。
- 已核对 SRC-098 本地 PDF 的相关条款，SHA-256 与 `docs/SOURCES.md` 登记一致。

### 3. 没做或没验证的

- 浏览器画面与 e2e 由统筹验收。暂存和提交由统筹执行。

### 4. 发现与建议

- 配偶入籍豁免的适用疑问已记录在 PD-498。本轮未发现其他需要登记的政策细节。

## 审核修正（review151-4）

### 1. 做了什么

- 建议提交 `Docs: 更正爱尔兰修法草案各 Head 的适用范围（review151-4）`。文件为 `docs/tasks/reports/151-ie-reform-column.md` 和 `PROGRESS.md` 第 2016 条。
- 更正报告两处误述。SRC-098 Head 8（p17）拟增的 s16(1B) 明确禁止豁免一般入籍 s15(1)(b)、配偶入籍 s15A(1)(b) 和在爱尔兰出生的未成年人入籍 s15B(1)(b) 的良好品格条件。草案栏已有 `A02` 品格检查，覆盖前两条路径。
- 逐条对照 SRC-098 核对报告里各 Head 的适用范围。补准 Head 4 的出生时点例外、Heads 5–7 的自足条件与时点、Head 8 的语言和公民知识豁免范围、Head 9 的不计居住期间及过渡安排。明确 Head 10 涉及撤销入籍证书。报告也注明福利及欠款按所选递交日作答，并统一 SRC-091 的物理页序，s15C 见 p23，s15A(2) 见 p21。

### 2. 怎么验证的

- 逐条核对本地 SRC-098 草案原文，并用 SRC-091 编纂版确认条文位置。两份 PDF 的 SHA-256 均与 `docs/SOURCES.md` 登记一致。
- `node scripts/check-sensitive.mjs --all` 和 `git diff --check` 均通过。

### 3. 没做或没验证的

- 本轮改动限于任务报告和进度记录，按要求仅运行文档检查。浏览器 e2e、暂存和提交由统筹执行。

### 4. 发现与建议

- 现行配偶入籍豁免能否用于草案对应条件仍待确认，已登记在 PD-498。
- 如果后续调整问卷文案，福利选项和欠款题可明确写「在所选递交日」。`docs/pending-details.md` 内的 SRC-091 页码可另按 PDF 物理页序统一。
