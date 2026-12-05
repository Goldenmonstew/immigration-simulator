# 任务 205 · 登记 HC 801（政府对内政委员会 Earned Settlement 报告的回应），逐条对照英国规则与待定事项

来源：统筹经用户授权归档的 `policy-sources/2026-12-04-uk-hac-earned-settlement-government-response-hc801.pdf`（sha256 `fb3384a363a123d37c144b1a4da488f62e963d55dc63918862b6e54f7f9244e5`，248,662 字节，`pdfinfo` 22 页），本任务没有下载任何文件。编号：SRC-813；PD-650、PD-651；PROGRESS 第 2980–2983 条。`p<N>` 不带编号时指 SRC-001，SRC-813 的页码为 PDF 物理页序。

## 1. 做了什么

### `947498fc` `Docs: 登记 SRC-813 政府对内政委员会 Earned Settlement 报告的回应（HC 801，任务 205）`（事项 1）

- `docs/SOURCES.md` 一级来源表登记 SRC-813（POLICY，archived）：URL 列用网页地址 `https://committees.parliament.uk/publications/56172/standard/pdf/`（与 SRC-041 同一写法），发布日 2026-12-04（2026-12-01 下令印行，政府回应 2026-11-30 送达），抓取日 2026-12-05（私有快照库归档提交日）。
- 登记备注：快照取自 Committees API 文件接口（JSON 的 `data` 字段 base64 解码即 PDF）；PDF 创建与修改时间 2026-12-02；`p<N>` 按 PDF 物理页序逐页 `pdftotext -f/-l` 取，p1–p3 无印刷页码，p4 起印刷页 = PDF 页序 − 3（p4 印 1，p22 印 19）；各附录与 Recommendation 1–17 所在页；引用格式 `Appendix 4, Recommendation N Response, p<N>`。
- 来源性质：Appendix 4 的 Response 是政府对委员会报告的正式书面回应，代表政府立场，与 SRC-001 同为 POLICY 级；各条 Response 之前的 Recommendation 原文是委员会建议；Appendix 1、3 部长信只概括政府立场；Appendix 2 委员会主席的信只是提问与催促，不作规则依据。
- `apps/web/lib/sources.ts` 英国来源表补地址。PROGRESS 第 2980 条。

### `8af79945` `Docs: 按 SRC-813 逐条交叉印证英国待定事项、过渡安排与参数出处（任务 205）`（事项 2：一致与仍未写明）

- `docs/pending-details.md`：PD-001–PD-004、PD-009、PD-010、PD-012、PD-013、PD-026、PD-027、PD-036–PD-038、PD-040、PD-042、PD-051、PD-057、PD-059、PD-061 补 SRC-813 要点与定位，引擎处理不变。其中：
  - PD-003 预计时间：首批规则 2026-12 提交、2027-01 生效（SRC-003；SRC-813 Rec 17 p22），2027、2028 年继续修改，生效日仍以 Statement of Changes 为准。
  - PD-027 预计时间：在英国长大的儿童与青年在 2027 年的指引中说明（Rec 8 p16、Rec 14 p20 明写 2027）；丧偶伴侣与家暴受害者的安排正在复审，未给时间（Rec 16 p21）。强化要求如何适用仍未写明，`UNKNOWN` 不变。
  - PD-042：Rec 2 的回应写明最低经济贡献要求按个人开始缴纳 NICs 的那一点设定，Rec 3 写家庭门槛为两倍，与 p52、p17 一致。两门槛数值相同，结论不变；引擎没有按挂钩税种分支的代码，参数文件按此记录依据。p15 的所得税说法未见正式更正，以届时的 Rules 为准。
  - PD-010：Rec 3 说按收入取得路径时主申请人仍须达到相应的个人门槛，这里是否包括最低收入要求未写明，所以主申请人本人未达个人门槛、只靠合计时仍为 `UNKNOWN`。3 年、5 年路径只看本人收入，与 SRC-813 一致。
  - PD-013：补 Rec 12 列举的豁免情形（获准使用 public funds，包括为防止赤贫、保护儿童福利），范围与条件仍未写明，SRC-813 未给时间。
- `docs/transitional-arrangements.md`：文件头说明 SRC-813 交叉印证的写法；§1 两行、§2.1 四行、§2.3、§3.1 BN(O) 补 SRC-813；§3.0 补儿童与青年 2027 年指引、丧偶伴侣与家暴受害者安排复审中。
- `packages/policy-data/src/parameters/earned-settlement-2026-11.ts`：`independentAge`、`exemptionAge`、`earningsThresholdMinimum`、`householdEarningsThreshold`、`publicFundsLookbackYears`、`whitePaperPublished`、`pathwayYears5`、`pathwayYears10`、`pathwayYears20` 的 `sources` 补 SRC-813（8 个不同定位），两个收入门槛的注释写明 NICs 起缴点与两倍关系。数值不变。
- `packages/engine/src/aggregate.ts`：Family and Private Life 不走 3、5 年路径的注释补 Rec 13 p19，只改注释。
- 规则元数据与结果文本未改。只有政策页来源链接基线变化：`baseline uk / source link targets` 由 274 条变为 282 条（新增上述 8 个参数定位）。PROGRESS 第 2981 条。

### `b049337e` `Fix: RQF6 以下医疗与教育过渡按 SRC-813 说明强化要求，时间条件冲突登记 PD-650（任务 205）`（事项 2：更明确与冲突）

- `ES-TRANSITIONAL-HEALTH-EDUCATION`（`packages/engine/src/rules/es-transitional.ts`）：
  - 该职业的 Skilled Worker 许可早于截止点：仍为 `PASS`。原假设"p44 本节未提强化最低要求；按 Table 1 处理"改为：Rec 4 的回应写明这一群体须满足 Earned Settlement 普遍适用的强化最低要求，与 Table 1（p46）一致；同一回应的薪资、担保与雇佣要求及 p44 的"满足签证要求"本工具未核实。结果出处在规则出处后加 `SRC-813 Appendix 4, Recommendation 4 Response, p13`。
  - 最早一段许可早于截止点、该职业许可晚于截止点：仍为 `UNKNOWN`。解释写明 p44 以截止前"来到英国"为条件，Rec 4、16 的回应写截止前"加入"或"进入或转入"该路线，两处对这类人的结论不同；`pendingDetails` 由 `['PD-039']` 改为 `['PD-039', 'PD-650']`；出处加 Rec 4 p13、Rec 16 p21。
  - 最早一段许可不早于截止点：两份文件都不适用，`FAIL` 未改。
  - 规则元数据 `pendingDetails` 加 PD-650；元数据 `sources` 未改，只在上面两个分支的结果里加 SRC-813，免得所有跑到这条规则的结果都多出出处。
- `docs/pending-details.md`：新增小节"英国 HC 801 政府回应对照（任务 205）"与 PD-650；PD-039 补 SRC-813 并指向 PD-650。`docs/transitional-arrangements.md` §2.2 两行、§4.1、§4.2 第 2b 行与 `docs/contracts.md` §9 同步。
- PROGRESS 第 2982 条。

### `06b537b3` `Fix: 25 岁及以上子女的结果说明保障措施待定（PD-651），补任务 205 报告`（事项 2：仍未写明，新登记）

- `ES-DEPENDANT-PATHWAY`（`packages/engine/src/rules/es-dependant.ts`）：家庭首次符合资格时已满 25 岁的子女仍为 `FAIL`。`assumptions` 加一条：一般须独立满足定居要求或转入自己的路线；p30 与 Rec 8 的回应另说，对情况使这一要求不合理者（包括残障青年）有适当保障，范围与条件未公布，本工具也不采集这类情况（PD-651）。结果出处加 `SRC-813 Appendix 4, Recommendation 8 Response, p16`，规则元数据 `pendingDetails` 加 PD-651。
- `docs/pending-details.md` 新增 PD-651，PD-060 补 SRC-813；`docs/contracts.md` §8 的 25 岁一行同步。
- `docs/SOURCES.md` SRC-813 登记备注补指向本报告与 PD-650、PD-651；删去第一个提交写下的"粗体"说法（文本抽取看不出版式，未经核实）。
- 本报告；PROGRESS 第 2983 条。

### 逐条对照表

| 回应（SRC-813 Appendix 4） | 原文要点 | 对照的 PD／规则／参数 | 结论 | 处理 |
| --- | --- | --- | --- | --- |
| Introduction，p9–p10 | 框架按贡献决定定居年限；不满足强制犯罪要求者不能定居；护工有针对性过渡；HK BN(O) 留在框架外、按现行安排定居，但须满足新的强制犯罪与英语要求；分阶段实施，先发布政策细节、Rules 与指引 | `transitional-arrangements.md` §3.1；`ES-ROUTE-GROUP` 框架外解释；PD-001 | 与 SRC-001 p25、p8–p10 一致 | §3.1、PD-001 补出处，行为不变 |
| Rec 1，p11 | 豁免与保障包括部分残障者、超过领取养老金年龄者与其他特定弱势者；eligible couples 可合并收入 | PD-009、PD-010；`ES-EARNINGS-10Y` | 一致；豁免范围仍未写明 | PD-009、PD-010 补出处，保持原处理 |
| Rec 2，pp11–12 | 最低经济贡献要求按个人开始缴纳 NICs 的那一点设定；门槛参考 MAC 分析后确定 | PD-042；`earningsThresholdMinimum` | 更明确：个人门槛挂钩 NICs，与 SRC-001 p52、p17 一致（p15 写所得税） | PD-042 写明已由 SRC-813 确定，参数出处与注释补 SRC-813；数值相同，结论不变 |
| Rec 3，p12 | 家庭门槛 £25,142 为个人 £12,571 的两倍；按收入取得路径时主申请人仍须达到相应的个人门槛；双方都须完成适用的合格期 | PD-010、PD-056、PD-057；`householdEarningsThreshold`；`ES-EARNINGS-10Y`、`ES-EARNINGS-3Y/5Y` | 数字与 3、5 年只看本人收入一致；"主申请人的个人门槛"是否包括最低收入要求仍未写明 | PD-010、PD-057 补出处；主申请人只靠合计时仍 `UNKNOWN`；参数补出处；review205-1 起结果解释写明这一未明之处（`e375b65a`） |
| Rec 4，p13 | 不实施 RQF 6 以下的 15 年路径；达不到 5 年门槛者一般走 10 年；RQF 6 及以上合格卫生与教育公共服务岗位 5 年；White Paper 前加入这些路线的护工与 RQF 6 以下卫生、教育公共部门工作者保留 5 年，须满足薪资、担保、雇佣要求与强化最低要求 | §1、§2.1、§2.2；`ES-PUBLIC-SERVICE`、`ES-TRANSITIONAL-HEALTH-EDUCATION`；PD-012、PD-038、PD-039 | 15 年、10 年、RQF 6+ 5 年一致；RQF 6 以下群体须满足强化最低要求由引擎假设变为原文明写（更明确）；"加入这些路线"与 SRC-001 p44 的"来到英国"冲突 | 引擎改动见第 1 节 `b049337e`；新登记 PD-650；review205-1 起截止点后起始的第一段许可按护工规则口径（`455d1ffd`） |
| Rec 5，pp13–14 | 不改变担保原则；研究方便更换担保方；与 Fair Work Agency 合作 | 无对应规则 | 无规则内容 | 不处理 |
| Rec 6，pp14–15 | 不对护工实施 15 年；White Paper 前进入或转入的护工满足薪资、担保、雇佣与强化最低要求时保留 5 年；2027-02-01 起担保执照被撤销而失业的护工有 120 天找工作、再 60 天处理签证 | `ES-TRANSITIONAL-CARE-WORKER`；§2.1；PD-036、PD-037；`whitePaperPublished` | 与 SRC-001 p42–p43 一致；PD-036、PD-037 仍未写明 | 出处补 SRC-813，行为不变 |
| Rec 7，p15 | 已关闭海外招聘护工，境内转换的过渡期 2028 年结束；继续评估影响 | 现行法 Immigration Salary List 6135、6136 的 `removalDate` 2028-07-22 | 年份一致，不涉及定居规则 | 不处理 |
| Rec 8，p16 | 在英长大的儿童与青年留在现行安排，2027 年发布指引；18–24 岁保留 child-dependant 身份者随家庭定居，须满足成人强制要求、免个人收入；25 岁起一般须独立申请，对情况使其不合理者有适当保障；照顾残障儿童与青年 | PD-026、PD-027、PD-055、PD-059、PD-060；`ES-DEPENDANT-PATHWAY`、`ES-EARNINGS-10Y`；`independentAge` | 18–24 岁一致；PD-027 补 2027 时间点；25 岁以上的保障与残障青年仍未写明 | PD-026、PD-027、PD-059、PD-060 补出处；25 岁以上的改动见第 1 节 `06b537b3`；新登记 PD-651；review205-1 起已申报身心状况、申请日已满 25 岁两种情形为 `UNKNOWN`（`01530919`） |
| Rec 9，p17 | 子女不因一方父母先定居而自动定居，按适用于其本人的规定处理 | PD-061；`ES-DEPENDANT-PATHWAY` | 与 SRC-001 p31 Individual D 一致 | PD-061 补出处，假设不变 |
| Rec 10，p17 | home fee status：与教育部及各地政府继续研究 | 无对应规则 | 无规则内容 | 不处理 |
| Rec 11，p18 | 将发布经济与平等影响评估（含对儿童的影响）；对弱势家庭有适当保障 | PD-002、PD-013 | 一致 | 出处补 |
| Rec 12，p18 | 3、5、10 年路径一般须证明申请前 5 年未使用 public funds；违反 NRPF 条件按现行 Rules 处理；获准使用的情形（包括防止赤贫、保护儿童福利）适用适当豁免与保障 | `ES-PUBLIC-FUNDS`；`publicFundsLookbackYears`；PD-013、PD-004 | 回看期与适用路径一致；豁免范围仍未写明；实施前的申领是否计入仍未逐项写明 | PD-013、PD-004 补出处，结论不变；review205-1 起结果假设写明获准使用的方向（`e375b65a`） |
| Rec 13，p19 | Family and Private Life 10 年，有违规的 20 年，不适用 3、5 年加速路径；技术细节在指引中说明 | `aggregate.ts` 的 `shortPathways`；`pathwayYears10`、`pathwayYears20`；PD-001 | 与 SRC-001 p23–p24 一致 | 注释与参数补出处，行为不变 |
| Rec 14，pp19–20 | 符合条件的儿童与青年留在现行安排，本阶段不纳入 Earned Settlement，2027 年发布指引 | PD-027；§3.3 | 一致；补时间点 | PD-027 "预计何时明确"补 2027 |
| Rec 15，p20 | 子女入籍登记费的减免；2026 年 4 月从 £1,214 降至 £1,000 | 无对应规则（入籍费不在英国引擎范围） | 无规则内容 | 不处理 |
| Rec 16，pp21–22 | 不按抵达日期豁免；申请一般按递交与决定时有效的 Rules 审理；护工与 RQF 6 以下合格卫生、教育公共服务工作者在 White Paper 前进入或转入路线的保留 5 年；2024 年 4 月前的 Skilled Worker 可按现有条件续签至 2035；丧偶伴侣、家暴受害者与特定弱势儿童和青年留在现行安排，安排正在复审；65 岁及以上与因身心状况无法满足者免英语与 Life in the UK；儿童、65 岁及以上与因身心状况无法满足者免最低收入 | §1、§2.1–§2.3、§3.3；PD-004、PD-009、PD-027、PD-036、PD-038、PD-039、PD-040、PD-051；`exemptionAge`；`ES-ENGLISH-B2`、`ES-KOL`、`ES-EARNINGS-10Y` | 除 RQF 6 以下群体的时间条件外均一致 | 出处补；PD-650；review205-1 见 Rec 4 一行 |
| Rec 17，p22 | 分阶段实施：第一阶段 2026 年 12 月提交 Rules、2027 年 1 月生效，2027、2028 年继续修改 | PD-003；`aggregate.ts` 的 Earned Settlement 时间表假设 | 与 SRC-003 一致，仍无具体生效日 | PD-003 补出处与时间点，引擎文案不变 |
| Appendix 1，p4；Appendix 3，pp7–8 | 部长信：最终模型已于 2026-11-02 公布（SRC-001）；不实施 15 年、保留现有护工 5 年、为儿童青年与弱势者设保障 | — | 概括，与上列一致 | 不另作依据 |
| Appendix 2，pp5–6 | 委员会主席追问回应延迟及儿童、public funds 豁免等问题 | — | 只是提问 | 不作规则依据 |

### 结果改变的情形

1. RQF6 以下国家薪级医疗 / 教育岗位（示例 SOC 6131、6112），该职业的 Skilled Worker 许可早于 2025-05-12：`ES-TRANSITIONAL-HEALTH-EDUCATION` 仍为 `PASS`，假设改为引 SRC-813 Rec 4，出处多一条 SRC-813。
2. 同一职业，最早一段许可早于截止点、该职业许可晚于截止点：仍为 `UNKNOWN`，解释改写，`pendingDetails` 多 PD-650，出处多两条 SRC-813。
3. 子女 dependant 在家庭首次符合资格日已满 25 岁：`ES-DEPENDANT-PATHWAY` 仍为 `FAIL`，假设多一条（PD-651），出处多一条 SRC-813。

三处的结论、路径年限、日期与其他规则都没有变，问卷结构与分享过滤未改。

## 2. 怎么验证的

- 原文：逐页 `pdftotext -layout -f N -l N` 抽取 SRC-813 全部 22 页，按页核对页码与各条所在页；与 SRC-001 的 p15–p18、p21、p23–p26、p28–p35、p41–p44、p52 逐处对读。
- 改动前基线：`apps/web` 与 `packages/engine` 各跑一次完整测试。engine 78 个文件 7,672 项通过；web 那次没带项目的 `--testTimeout=60000`，`portugal.test.tsx` 一项在 5 秒默认超时下失败，与本任务无关，之后各次门禁按项目脚本运行，均通过。
- 差分：在 `<scratchpad>` 用临时测试把 56 个 golden 用例与英国 fixture 各按中英两种语言跑一遍、存成 JSON（临时测试未提交）。改动前后比较：
  - 第三个提交后 112 份输出与改动前逐字相同（没有用例走到 RQF6 以下医疗 / 教育的两个改动分支）。
  - 第四个提交（`06b537b3`）后只有 `ES-OFFICIAL-P31-INDIVIDUAL-E` 的中英两份变化；去掉新增的 SRC-813 出处与含 PD-651 的假设后，与改动前逐字相同。
- 基线：`pnpm baselines:update` 在第二个提交只改了 `baseline uk / source link targets`（274 → 282），第四个提交只改了 `bilingual.test.ts.snap` 中 Individual E 的出处与假设；`golden.test.ts -u` 只改了 `docs/review/adviser-packet.md` 中 Individual E 一条的出处、假设与来源清单，`golden-cases.json` 未变。其余英国引擎快照、Web 旧草稿 / 旧链接与各国 compat 基线、游戏内容包基线均未变。
- 新增回归：
  - `packages/engine/test/es-transitional.test.ts`：`task 205: the government response says joined the route, p44 says came to the UK`（中英）、`task 205: the government response confirms the strengthened minimum requirements`（中英）、`task 205: both documents agree when the job began before the cut-off or the person came after it`。改写一条既有回归：`in the UK before the cut-off but in the job only after it is pending` 的 `pendingDetails` 期望由 `['PD-039']` 改为 `['PD-039', 'PD-650']`，测试名补 PD-650。
  - `packages/engine/test/es-dependant.test.ts`：`task 205: at 25 the failure notes the safeguards that remain undefined (PD-651)`（中英；24 岁那天照旧随家庭定居、不带这条假设与出处）。
  - `apps/web/test/uk-hc801-205.test.ts`（新文件）：上面三种情形各中英一项，每项把同一份答案经本机草稿、`#s=`、`#draft=` 读回，四份评估的规则结果相同，结果页 `readPageResult` 的输出带上新文字或 PD-650。
- 每个提交前 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && VITEST_MAX_WORKERS=4 pnpm test` 与 `pnpm --filter web build` 退出码 0（门禁日志在 `<scratchpad>/t205/`）：
  - 第一、二个提交：error-report 3、policy-data 69、engine 7,672（跳过 1）、game 1,632、web 4,745，`node --test` 34，静态页面 84 个。
  - 第三个提交：engine 7,677、web 4,749，其余相同。
  - 第四个提交：engine 7,679、web 4,751，其余相同。
- 每个提交前 `git diff --check` 与 `node scripts/check-sensitive.mjs --all` 通过，提交经过仓库的 `pre-commit` 与 `commit-msg` hook。

## 3. 没做或没验证的

- 没有登记或下载新来源；HC 1409（委员会报告本身）没有登记，本任务只用政府回应。
- 委员会主席的信（Appendix 2）与委员会建议原文没有作规则依据。
- 没有改问卷：SRC-813 没有明确改变需要用户回答的事实（Rec 12 的豁免情形、Rec 8 的保障措施都只给方向，没有条件）。
- 规则元数据的 `sources` 没有加 SRC-813，只在改动的结果分支与参数里加；与 SRC-001 一致的规则（如 `ES-TRANSITIONAL-CARE-WORKER`、`ES-PUBLIC-FUNDS`、`ES-PUBLIC-SERVICE`、框架外解释、Earned Settlement 时间表假设）只在 PD 与过渡安排文件里补出处，结果文字不变。
- 未在浏览器里查看结果页；e2e、视觉验收、推送、开 PR 由统筹执行。
- 每周来源核对在私有快照库里运行，没有核对它对 `committees.parliament.uk/publications/…/standard/pdf/` 地址的比较结果（SRC-041 用的是同一类地址）。
- `docs/review/wording-2026-11.md` 的文案导出没有重新生成（该文件自 2026-11-29 起未随后续任务更新）。

## 4. 发现与建议（范围外，未实现）

- Rec 12 说获准使用 public funds 的情形（包括防止赤贫、保护儿童福利）适用适当的豁免与保障。问卷现在只问用过哪些福利，不问使用是否获准、为何获准；`ES-PUBLIC-FUNDS` 对用过 public funds 者仍按 20 年路径给 `FAIL`，只在假设里提 PD-013。等指引写明豁免条件后，可考虑加一问（例如是否因 change of conditions 获准领取），命中时改为 `UNKNOWN`。
- Rec 16 写"申请一般按递交与决定时有效的 Immigration Rules 审理"，SRC-001 p41 写"按定居决定作出之日"。引擎只有一个申请日，不受影响；Statement of Changes 出来后应核对过渡条款按递交日还是决定日划分。
- Rec 1 写豁免包括"超过领取养老金年龄者"，Rec 16 写"65 岁及以上"。两处都只是举例，引擎按 65 岁（SRC-001 p15、p21），未变。
- Rec 7 说境内转入护工路线的过渡期 2028 年结束，与现行法数据里 SOC 6135、6136 的 Immigration Salary List `removalDate` 2028-07-22 一致，不涉及定居规则，未改。
- Rec 15 说 2026 年 4 月子女入籍登记费由 £1,214 降至 £1,000；英国部分没有入籍费用的建模，未登记。
- PD-042 已由 SRC-813 写明挂钩 NICs，但 SRC-001 p15 的所得税说法没有正式更正；Statement of Changes 出来后可关闭这一条。

## 审核修正（review205-1）

第 1 轮审核（agy）结论"通过"，统筹另跑 e2e 208 项通过。统筹按用户"能修的都修完"的要求，决定在同一分支修掉风险 1–5 与建议 1–4。PROGRESS 第 2984–2987 条，没有新登记 PD。

### 1. 做了什么

#### `01530919` `Fix: 25 岁边界按 Recommendation 8 对已申报身心状况与申请日已满 25 岁两种情形输出 UNKNOWN（review205-1）`（风险 1、3）

- 风险 1：家庭首次符合资格时已满 25 岁的子女，时间线带 `earningsExemptHealth: true`（申报因身心状况无法满足最低收入要求）时，`ES-DEPENDANT-PATHWAY` 由 `FAIL` 改为 `UNKNOWN`（PD-651，出处加 SRC-813 Rec 8 p16），与 `ES-PUBLIC-FUNDS` 对同一申报改为 `UNKNOWN`（PD-013）的做法一致。只改引擎，网页问卷不采集这一项，网页结果不变。其余 25 岁以上仍 `FAIL`，假设里原来的"本工具也不采集这类情况"改为"未申报身心状况豁免时按一般规则判断，问卷不采集其他相关情况"。
- 风险 3：子女在家庭首次符合资格日未满 25 岁、在申请日（`simulationDate`）已满 25 岁时，由 `PASS` 改为 `UNKNOWN`（PD-060）。走到这一步时主申请人尚未定居（已定居的在前面按 PD-063 处理），即子女"尚未随家庭定居"。解释引 Rec 8 Response p16 的"From the age of 25, those who have not settled with their family"。其余情形仍按 PD-060 的家庭首次符合资格日口径。
- PD-060、PD-651 与契约 §8 同步。
- 回归：引擎 `review205-1: at 25 with a declared health exemption the dependant pathway is pending`、`review205-1: under 25 when the family became eligible but 25 or over when applying is pending`（各中英两项）；网页 `review205-1: a child dependant who turned 25 after the family became eligible`（中英，本机草稿、`#s`、`#draft` 读回相同，结果页带新解释）。改写两条既有回归的对照年龄：`25 on the day the family became eligible fails; …` 与任务 205 的 `at 25 the failure notes …` 原来用"家庭符合资格日 24 岁"的子女验证仍可随家庭定居，但这名子女在申请日 2026-11-04 已 27 岁，按风险 3 现为 `UNKNOWN`；改用申请日仍 24 岁的出生日 2001-11-05，原意不变。

#### `455d1ffd` `Fix: RQF6 以下医疗与教育过渡在截止点后起始的许可改用护工规则口径（review205-1）`（风险 2）

- 输入核对：两条规则读同一份时间线的许可行。护工规则排除"截止前申请"的证据是许可行上的 CoS 签发日 `sponsorshipCertificateDate`（SRC-004 SW 1.2(d)：CoS 在申请前签发），健康 / 教育规则可以直接读到，无须新输入。网页问卷不采集 CoS 签发日（只有旧草稿与游戏存档可能带），所以在网页上，第一段许可就是该职业、起始日不早于截止点的人一律为 `UNKNOWN`。
- 新口径（最早一段许可不早于截止点时）：
  - 第一段许可就是该职业，CoS 签发日不早于截止点 → `FAIL`，解释引 SW 1.2(d)，出处为 SRC-001 p44、SRC-004 SW 1.2(d)、SRC-813 Rec 16 p21。
  - 第一段许可就是该职业，没有这样的 CoS 日期 → `UNKNOWN`（PD-036、PD-650）：p44 的"来到英国"不满足，Rec 16 的"进入或转入"只凭许可起始日无法排除截止前申请，与护工规则的 PD-036 同一口径。
  - 先以其他路线或其他职业来英、之后才转入该职业 → 仍 `FAIL`。护工规则不区分这一情形；这里两份文件都不适用（截止后才来英，也只能在截止后才转入），所以不改为 `UNKNOWN`。
  - 当前 Skilled Worker 许可未填 SOC、且可能属第二种情形时，由 `FAIL` 改为请补 SOC 的 `UNKNOWN`（原来只在最早许可早于截止点时请补）。
- 规则元数据加 PD-036。PD-036、PD-650、过渡安排 §2.2 与 §4.1、契约 §9 同步。
- 回归：引擎 `review205-1: a first permission in the job on or after the cut-off follows the care worker rule`（中英）；网页 `review205-1: a nursing auxiliary whose first permission starts after the cut-off`（中英，含带 CoS 日的读回，本机草稿、`#s`、`#draft` 结果相同）。改写两条既有回归：`cut-off: 2025-05-11 applies, 2025-05-12 does not` 与任务 205 的 `both documents agree …` 原来在 2030-06-01 评估一段 2029-12-31 到期的许可，当天没有当前许可，`FAIL` 来自"当前不是该职业"，没有测到截止点；改为在许可有效期内评估，并按新口径断言。另一条把"截止日起始、缺 SOC"的期望由 `FAIL` 改为请补 SOC，并补"带截止后 CoS 日"为 `FAIL`。

#### `e375b65a` `Fix: public funds 与家庭合并收入的待定说明补 Recommendation 12、3（review205-1）`（风险 4、建议 4）

- `ES-PUBLIC-FUNDS` 的 PD-013 假设补：SRC-813 Rec 12 Response（p18）说获准使用 public funds 的情形（如为防止赤贫或保护儿童福利）可能适用豁免与保障，条件未公布，问卷不问是否获准。
- `ES-EARNINGS-10Y` 因可合计伴侣收入而待定（PD-010）时，解释补：Rec 3 Response（p12）说按收入取得的路径主申请人仍须达到相应的个人门槛，未写明是否包括最低收入门槛。
- 中英同改，结论不变，问卷不加题。PD-010、PD-013 同步。
- 回归：引擎各中英两项，网页 `review205-1: the public funds and combined earnings notes`（中英，本机草稿、`#s`、`#draft`）。

#### 本次提交 `Docs: PD-042 改回以 Statement of Changes 为准，同步 PD-051、过渡安排与报告页码（review205-1）`（风险 5、建议 1–3）

- 风险 5：PD-042 的"对引擎的影响"改为：SRC-813 Rec 2 Response 确认最低门槛按 NICs 起缴点设定，与 SRC-001 p17、p52 一致，p15 的所得税表述未正式更正；两门槛现为同一数值，引擎不分支；若生效前脱钩，以 Statement of Changes 为准，受影响的收入判断输出 `UNKNOWN`。删去"不再需要为两种税种分离时另设 `UNKNOWN`"。参数注释同步。
- 建议 1：过渡安排 §4.1 第 2b 步"强化最低要求按假设适用"改为"由 SRC-813 Rec 4 写明"。
- 建议 2：本报告对照表 Rec 8 一行的页码改为 p16（Response 所在页）。
- 建议 3：PD-051 末列补"丧偶伴侣的安排正在复审（SRC-813 Rec 16 Response，p21），未给时间"，与 PD-027 一致。
- 对照表 Rec 3、4、8、12、16 的"处理"一列注明本轮改动与提交号。

### 2. 差分结论

用临时测试（未提交）在每个提交前后比较 56 个 golden 与英国 fixture 用例的中英输出，风险 2 另用定制探针：

| 提交 | golden 与 fixture | 定制探针或其他基线 |
| --- | --- | --- |
| `01530919` | 只有 Individual E 的 PD-651 假设文字变化（中英） | 两种新 `UNKNOWN` 情形没有用例覆盖，由新增回归验证；Web 与游戏基线不变 |
| `455d1ffd` | 全部不变 | 19 种许可组合 × 两种收入（£60,000、£26,000）× 两个申请日（2027-01-01、2031-01-01）共 76 种，24 种的规则由 `FAIL` 变 `UNKNOWN`，其余 52 种不变 |
| `e375b65a` | G-UNIVERSAL-CREDIT、ES-OFFICIAL-INDIVIDUAL-C、ES-OFFICIAL-INDIVIDUAL-D 只差这两句（中英） | 游戏内容包 hong-kong-bno、family-partner 的逐季输出把两句换回原文后逐字相同，事件与结局不变；Web 基线不变 |
| 本次提交 | 只改文档与参数注释 | 不变 |

由 `FAIL` 变 `UNKNOWN` 的情形，逐条：

1. 25 岁及以上子女 dependant、已申报身心状况豁免最低收入（只有引擎输入）：`ES-DEPENDANT-PATHWAY` `FAIL` → `UNKNOWN`（PD-651），结论不再是 `LIKELY_NOT_ELIGIBLE`。
2. 家庭首次符合资格日未满 25 岁、申请日已满 25 岁的子女 dependant：`PASS` → `UNKNOWN`（PD-060），结论由 `LIKELY_ELIGIBLE` 变为 `POTENTIALLY_ELIGIBLE`。
3. 第一段许可就是 SOC 6131 或 6112、起始日为 2025-05-12、2025-06-01 或 2026-01-01，没有 CoS 日或 CoS 日早于截止点（探针 5 种组合 × 2 收入 × 2 申请日 = 20 种）：`ES-TRANSITIONAL-HEALTH-EDUCATION` `FAIL` → `UNKNOWN`（PD-036、PD-650）。其中按 £26,000 收入、2027-01-01 申请的 5 种，Earned Settlement 投影由 10 年（2035–2036 年）变为 5 年（2030–2031 年），结论仍为 `LIKELY_NOT_ELIGIBLE`；按 £60,000 收入的本来就是 5 年收入路径，结论、年限、日期不变；2031-01-01 申请的因收入年度不全，本来就是 `INSUFFICIENT_INFORMATION`。
4. 第一段许可是未填 SOC 的 Skilled Worker、起始日 2025-06-01、无 CoS 日（4 种）：`FAIL` → 请补 SOC 的 `UNKNOWN`，结论、年限、日期不变（护工规则本来就在这种情形下请补 SOC）。

CoS 日在截止点当日或之后、先以 Student 或其他职业来英再转入、SOC 不在 Table 3a 或不是示例职业的组合，结果都不变。

### 3. 怎么验证的

- 每个提交前 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && VITEST_MAX_WORKERS=4 pnpm test` 与 `pnpm --filter web build` 退出码 0，error-report 3、policy-data 69、game 1,632、`node --test` 34、静态页面 84 个：
  - `01530919`：engine 7,683（跳过 1）、web 4,753。
  - `455d1ffd`：engine 7,685、web 4,755。
  - `e375b65a`：engine 7,689、web 4,757。
  - 本次提交：数字与 `e375b65a` 相同（只改文档与注释）。
- 每个提交前跑 `pnpm baselines:update` 与 `golden.test.ts -u`，只提交上表所列的基线变化；`git diff --check`、`node scripts/check-sensitive.mjs --all` 通过，提交经过 `pre-commit` 与 `commit-msg` hook。

### 4. 没做或没验证的

- 按统筹决定没有加问卷题：身心状况豁免最低收入、public funds 是否获准、CoS 签发日在网页上都不采集。
- 风险 1 与风险 2 中带 CoS 日的 `FAIL` 只能经引擎或带这些字段的旧草稿、游戏存档触发。
- 未在浏览器里查看；e2e 与推送由统筹执行。

## 审核修正（review205-2）

第 2 轮审核（agy）结论"通过"，统筹另跑 e2e 208 项通过。统筹决定修风险 1、3、4 与建议 1、2；风险 2（网页不采集 CoS 日、截止后起始的健康 / 教育岗位按 5 年投影）与护工规则既有行为一致，属既定设计，不改。PROGRESS 第 2988–2991 条，没有新登记 PD。

### 1. 做了什么

#### `4bfc9687` `Fix: 投影日期时保持被投影规则本身的 UNKNOWN（review205-2）`（风险 1）

- `aggregate.ts` 的 `showProjected()` 只在这三处调用：`ES-DEPENDANT-PATHWAY`（随行申请）、`ES-RESIDENCE`（主申请人；该规则本身为 `UNKNOWN` 时原本就不调用）、现行法律栏的 `CL-SW-PARTNER-5Y`、`CL-SW-CHILD`。改为：被投影的规则本身为 `UNKNOWN` 时保持 `UNKNOWN`、保留 `pendingDetails`，只追加"截至申请日尚未满期"的说明；原为 `PASS` 或 `FAIL` 的照旧显示为 `FAIL`。投影的结论、年限与日期由 `decide()` 先算好，不受影响。
- 契约 §8 同步。
- 回归：引擎 `review205-2: 25 or over with a declared health exemption stays UNKNOWN`、`review205-2: an adult child who used public funds stays UNKNOWN`（各中英）与 `a dependant pathway that would pass still shows as not yet due`；网页 `review205-2: an adult child who used public funds before the family is due`（中英，本机草稿、`#s`、`#draft`）。新回归在改动前的代码上失败 4 项。

#### `2a735c71` `Fix: 25 岁两条 UNKNOWN 分支合并伴随待定项（review205-2）`（风险 3、建议 2 的一半）

- 家庭符合资格时已满 25 岁、申报身心状况豁免的分支：`pendingDetails` 由 `['PD-651']` 改为 `['PD-651', …主申请人的待定项]`（去重）。
- 家庭符合资格时未满 25 岁、申请日已满 25 岁的分支不再提前返回，改为设定解释后照常走 public funds 与 breach 检查：用过 public funds 或成年后有 breach 时合并 PD-062 并续写原有句子；public funds 待定时合并 PD-013、PD-014；申报身心状况豁免时加 PD-651 并补一句；最后合并主申请人的待定项。结论仍为 `UNKNOWN`，出处仍含 SRC-813 Rec 8 p16。选这一写法是因为它复用已有的检查和解释句，不另抄一份判断。
- PD-060、PD-651 与契约同步。
- 回归：引擎 4 组（中英共 7 项，在改动前的代码上全部失败）；网页 `review205-2: a child who turned 25 after the family became eligible and used public funds`（中英）。

#### `986203e4` `Fix: RQF6 以下医疗与教育过渡只算主申请许可，缺 SOC 时按已知首段判断（review205-2）`（风险 4、建议 2 的另一半）

- 两处 `continuousRun` 的回调加 `e.role === 'MAIN'`，与 `isCareWorker` 一致。职业许可那一处原本就要求 SOC 相同，dependant 许可没有 SOC，实际不受影响。
- 缺 SOC 入口：连续主申请许可的首段已知为 Table 3a 以外的职业（如 2136），或之前只以 dependant 身份持有、截止后才有主申请许可时，不再请补 SOC，改为 `FAIL`，解释写明"即使属该职业，也是截止点之后才进入该路线"及原因（截止后才来英，来英时为其他路线、其他职业或 dependant；或这段许可的 CoS 签发日不早于截止点，SW 1.2(d)）。首段为 Table 3a 职业或同样未填 SOC 时照旧请补。原来缺 SOC 而已为 `FAIL` 的情形，解释由"当前不是该职业的 Skilled Worker 签证"改为上述原因。
- PD-650、契约同步。
- 回归：引擎 `review205-2: a missing SOC after a first permission in another occupation or as a dependant fails`（中英）、`a missing SOC after a first permission that may be this job still asks for it`；网页 `review205-2: a missing SOC after arriving as a dependant after the cut-off`（中英）。

#### 本次提交 `Fix: 引 SRC-813 Rec 3、Rec 12 的结果在出处中列出，补 review205-2 报告`（建议 1）

- `ES-EARNINGS-10Y` 因可合计伴侣收入而待定（解释含 Rec 3 一句）时，结果出处加 `SRC-813 Appendix 4, Recommendation 3 Response, p12`；`ES-PUBLIC-FUNDS` 带 PD-013 假设（回看期内有任何申报福利）的各分支，出处加 `SRC-813 Appendix 4, Recommendation 12 Response, p18`。只多出处，结论与文字不变。
- PD-010、PD-013 同步。回归：引擎 `review205-2: combined earnings pending on PD-010 cite Recommendation 3`、`benefits in the lookback cite Recommendation 12`（各中英，含不带这两句时出处不变的对照）；网页 `review205-2: the public funds and combined earnings results cite SRC-813`（中英，本机草稿、`#s`、`#draft`）。
- 本报告这一节；PROGRESS 第 2991 条。

### 2. 差分结论

| 提交 | 56 个 golden 与 fixture（中英） | 定制探针与其他基线 |
| --- | --- | --- |
| `4bfc9687` | 不变 | 48 种随行探针（3 种主申请人 × 8 种随行人 × 2 个申请日）中 2 种变化：主申请人 2029-01-01 满期时，已满 25 岁且申报身心状况豁免的子女（PD-651）与成年后用过 public funds 的子女（PD-062），`ES-DEPENDANT-PATHWAY` 由被覆写的 `FAIL` 回到 `UNKNOWN`，结论、年限、日期不变；48 种随行探针中现行法律栏无变化，但 `CL-SW-PARTNER-5Y`、`CL-SW-CHILD` 在投影的联合申请日本身有待定项（`UNKNOWN`）时，同样保持 `UNKNOWN` 而不被覆写为 `FAIL`。Web 与游戏基线不变 |
| `2a735c71` | 不变 | 48 种随行探针不变；变化只在新增回归覆盖的组合，只多待定项与解释句，状态仍为 `UNKNOWN`。Web 与游戏基线不变 |
| `986203e4` | 不变 | 104 种许可探针中 8 种由请补 SOC 的 `UNKNOWN` 改为 `FAIL`（2025-05-12 起先持 Skilled Worker dependant 或 SOC 2136、2026-01-01 转入未填 SOC 的主申请许可，£24,000 薪资）；其中 £26,000 收入、2027-01-01 申请的 2 种，Earned Settlement 投影由 5 年变回 10 年（2030-05-12 → 2035-05-12）。另 8 种原已 `FAIL` 的缺 SOC 情形（CoS 日 2025-05-20、先持 Student）只改解释。Web 与游戏基线不变 |
| 本次提交 | G-UNIVERSAL-CREDIT、ES-OFFICIAL-INDIVIDUAL-C、ES-OFFICIAL-INDIVIDUAL-D 只多 SRC-813 出处，去掉新出处后与改动前逐字相同 | 引擎快照与审阅包只有这几例的出处；游戏内容包 hong-kong-bno、family-partner 的摘要变化，逐季输出去掉新出处后逐字相同，事件与结局不变；Web 基线不变 |

结论变化只在原本为 `UNKNOWN` 被投影覆写的两种随行情形（状态改回 `UNKNOWN`，结论不变），以及缺 SOC 而已知首段在截止后转入的 8 种探针（`UNKNOWN` → `FAIL`，其中 2 种投影 5 → 10 年）。

### 3. 怎么验证的

- 每个提交前 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && VITEST_MAX_WORKERS=4 pnpm test` 与 `pnpm --filter web build` 退出码 0，error-report 3、policy-data 69、game 1,632、`node --test` 34、静态页面 84 个：
  - `4bfc9687`：engine 7,694（跳过 1）、web 4,759。
  - `2a735c71`：engine 7,701、web 4,761。
  - `986203e4`：engine 7,704、web 4,763。
  - 本次提交：engine 7,708、web 4,765。
- 每个提交前跑 `pnpm baselines:update` 与 `golden.test.ts -u`，只提交上表所列的变化；`git diff --check`、`node scripts/check-sensitive.mjs --all` 通过，提交经过 `pre-commit` 与 `commit-msg` hook。

### 4. 没做或没验证的

- 风险 2 按统筹决定不改。
- 风险 1 的已申报身心状况情形只能经引擎触发（网页问卷不采集该项）；问卷未加题。
- 未在浏览器里查看；e2e 与推送由统筹执行。

## 审核修正（review205-3）

第 3 轮审核（agy）结论"通过"，统筹另跑 e2e 208 项通过。统筹决定修风险 1、2 与建议 1、2；风险 3（网页不采集 CoS 日、截止后起始的健康 / 教育岗位按 5 年投影）仍为既定设计，不改。PROGRESS 第 2992–2994 条，没有新登记 PD。

### 1. 做了什么

#### `a915e27a` `Fix: 家庭符合资格时已满 25 岁且申报身心状况的分支照常经 public funds 与 breach 检查（review205-3）`（风险 1）

- "家庭符合资格日已满 25 岁 + 申报身心状况豁免"的分支与"申请日才满 25 岁"的分支对称：设定解释与 PD-651 后不再提前返回，照常经 public funds 与 breach 检查，合并 PD-062、PD-013、PD-014 与 `ES-PUBLIC-FUNDS` 的出处，再合并主申请人的待定项；结论仍为 `UNKNOWN`。未申报身心状况豁免的 25 岁以上照旧 `FAIL`。
- PD-651、契约同步。网页问卷不采集该项，只补引擎回归 `review205-3: 25 on the family date with a health exemption keeps public funds and breach details`（中英，改动前的代码上失败 2 项）。
- 这次提交前的 `pnpm baselines:update` 在 Web 阶段有一项日本兼容测试（`baseline jp / … / game ending: engineer`）在脚本默认的 5 秒超时下失败，后续引擎、游戏两步因此没有跑；随后的完整门禁（60 秒超时）全部通过，说明引擎、游戏与 Web 基线都没有变化。

#### `39a36ea8` `Fix: 随行申请的 public funds 待定句按语言拼接，breach 叠加待定时合并其出处（review205-3）`（建议 2）

- `ES-DEPENDANT-PATHWAY` 把 `ES-PUBLIC-FUNDS` 的待定句接在解释后面时按语言拼接：中文直接相接，英文照旧空一格。全部 Earned Settlement 与现行法律规则里只有这一处用半角空格拼接解释。
- 成年后有 breach 且 public funds 同时待定（PD-013、PD-014）时，出处一并合并 `ES-PUBLIC-FUNDS` 的出处。
- 回归：引擎 `review205-3: the principal’s public funds sentence is joined in the locale’s style`（中英）、`a breach with the principal’s public funds detail cites the public funds sources`（改动前的代码上失败 2 项）；网页 `review205-3: a partner whose principal used public funds`（中英，本机草稿、`#s`、`#draft`）。

#### 本次提交 `Fix: RQF6 以下医疗与教育过渡的截止后进入先于示例职业判断，缺 SOC 时写实际原因，补 review205-3 报告`（风险 2、建议 1）

- 风险 2a：缺 SOC 而判 `FAIL` 的解释不再统一写"来英时是其他路线、其他职业或 dependant 身份"，改按实际原因写：首段 Skilled Worker 主申请许可就是来英时的第一段许可、职业已知且不属 Table 3a 时，写"最早一段许可自某日起、不早于截止点，当时的职业为 SOC xxxx，不属 Table 3a，当前岗位是之后才转入的"；否则写"最早一段许可自某日起、不早于截止点，当前这段连续的 Skilled Worker 主申请许可到某日才开始"（覆盖许可断档、先持 dependant、先持 Student 等情形）。CoS 一句不变。
- 风险 2b：已能确定截止后才进入该路线时（最早一段许可不早于截止点，且该职业的连续主申请许可不是首段，或首段的 CoS 签发日不早于截止点），先给出 `FAIL`，再检查是否为原文举例的职业（PD-038）。这样缺 SOC 与补填 6133 等非示例职业的结论一致。日期定不了的组合（首段即为该职业而无截止后 CoS 日、截止前来英、截止前已在该职业）照旧先按示例职业判断。
- 建议 1：本报告 review205-2 差分表 `4bfc9687` 一行改为"48 种随行探针中现行法律栏无变化"，并写明 `CL-SW-PARTNER-5Y`、`CL-SW-CHILD` 在投影的联合申请日本身有待定项时同样保持 `UNKNOWN`。
- PD-650、契约同步。回归：引擎 `review205-3: a missing SOC after a break in permission names the real reason`、`a Table 3a occupation outside the examples entered after the cut-off fails`（各中英）；改写 review205-2 的一条（缺 SOC 两例的期望改为新解释）；网页 `review205-3: after-the-cut-off entry with a non-example occupation or a break`（中英，本机草稿、`#s`、`#draft`），并改写 review205-2 网页回归的期望解释。
- 本报告这一节；PROGRESS 第 2994 条。

### 2. 差分结论

| 提交 | 56 个 golden 与 fixture（中英） | 定制探针与其他基线 |
| --- | --- | --- |
| `a915e27a` | 不变 | 48 种随行探针不变；变化只在新增回归覆盖的组合（只多待定项、出处与解释句，状态仍为 `UNKNOWN`）。Web 与游戏基线不变 |
| `39a36ea8` | 不变 | 48 种随行探针、Web 与游戏基线不变；变化只在中文解释含 public funds 待定句的随行申请（如主申请人领过 public funds 的伴侣，PD-014）及 breach 叠加 public funds 待定时的出处 |
| 本次提交 | 不变 | 136 种许可探针（34 种许可组合 × 两种收入 × 两个申请日）中 12 种由 `UNKNOWN`（PD-038）改为 `FAIL`，都是"截止后进入 + 非示例职业"：先持 Student 自 2025-06-01、2026-01-01 转入 SOC 6133；SOC 6133 自 2025-06-01 起而 CoS 日为 2025-05-20；SOC 6133 自 2025-05-12 起、断档后 2025-11-01 重获 6133。其中 £26,000 收入、2027-01-01 申请的 3 种，Earned Settlement 投影由 5 年变为 10 年（2031-01-01 → 2036-01-01、2030-06-01 → 2035-06-01、2030-11-01 → 2035-11-01）。另 16 种原已 `FAIL` 的缺 SOC 情形（断档后重获、先持 dependant、先持 SOC 2136、先持 Student）只改解释。其余 108 种不变；Web 与游戏基线不变 |

### 3. 怎么验证的

- 每个提交前 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && VITEST_MAX_WORKERS=4 pnpm test` 与 `pnpm --filter web build` 退出码 0，error-report 3、policy-data 69、game 1,632、`node --test` 34、静态页面 84 个：
  - `a915e27a`：engine 7,710（跳过 1）、web 4,765。
  - `39a36ea8`：engine 7,713、web 4,767。
  - 本次提交：engine 7,717、web 4,769。
- 每个提交前跑 `pnpm baselines:update` 与 `golden.test.ts -u`（第一个提交的超时见上），均无基线变化；`git diff --check`、`node scripts/check-sensitive.mjs --all` 通过，提交经过 `pre-commit` 与 `commit-msg` hook。

### 4. 没做或没验证的

- 风险 3 按统筹决定不改。
- 风险 1 与 2b 中带 CoS 日的组合只能经引擎或带这些字段的旧草稿、游戏存档触发；网页问卷不采集身心状况豁免最低收入与 CoS 日，问卷未加题。
- 未在浏览器里查看；e2e 与推送由统筹执行。
