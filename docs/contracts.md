# 引擎契约（Phase 0.2；Phase 1.1 补充规则、数据表与路径聚合；Phase 2.2 补充家庭）

给 astra（`apps/web`）和 sol（fixtures 工具链）看的接口说明。类型的唯一真相是代码：`packages/engine/src/types.ts` 与 `packages/policy-data/src/{types,routes}.ts`；本文只讲关系和约定。

## 1. 数据流

```text
SimulationRequest { timeline: PersonTimeline, simulationDate, ruleSetIds?, principal?, locale? }
        │
        ▼  evaluate(request)          packages/engine
SimulationResult {
  policyAsOf,                          参数集核对日期，UI 必须显示
  byRuleSet: {                         一栏一个规则集
    'current-law-2026-11':       SettlementAssessment,
    'earned-settlement-2026-11': SettlementAssessment,
  },
  shortCircuit?                        高风险短路：有它时以它为准，各栏不作结论
  renewedCards?                        推算申请日时当作续接的最后一段许可（§24）
  principalSettles?                    推算随行家属的申请日时假定主申请人已定居的日子（§24）
}
```

- `PersonTimeline` 是时间线，不是现状快照：签证片段 `episodes`、缺席、按 tax year 的收入、福利片段、家庭关系、英语、Life in the UK、收入要求的健康豁免、犯罪 / 违规 / 政府债务。犯罪、违规、债务只有能触发短路或 20 年路径的粗粒度字段，细节交给受监管建议。
- 可选字段缺省 = 用户没提供（规则输出 `UNKNOWN`，结果多为 `INSUFFICIENT_INFORMATION`）；数组为空 = 用户声明没有。
- `RULE_SETS`（engine 导出）给每个规则集的 `kind`、`status`（三态）和来源。UI 用 `status` 给每栏打标签，比如"已公布、未生效"。

## 2. 输出：六态与规则清单

`SettlementAssessment`：`outcome`、`routeGroup?`（只有 Earned Settlement 有）、`pathwayYears?`、`earliestDate?`、`rules: RuleOutcome[]`（每条跑过的规则：`id`、`title`、`status: PASS | FAIL | UNKNOWN`、`explanation`、`sources`，按执行顺序；结果页的"为什么"就来自这里）、`assumptions`。满足 / 未满足 / 未知的规则 ID 从 `rules` 按 `status` 过滤即可，不单独存。`title`、`explanation`、`assumptions`、`shortCircuit.message` 都是面向用户的句子，语言由 `SimulationRequest.locale` 决定（缺省中文，见 §10），UI 直接显示；UI 自身的文案走 i18n。

| `DecisionOutcome` | 含义 |
|---|---|
| `LIKELY_ELIGIBLE` | 该规则集下全部规则 `PASS` |
| `LIKELY_NOT_ELIGIBLE` | 有规则 `FAIL`，且补充信息也改变不了 |
| `POTENTIALLY_ELIGIBLE` | 没有 `FAIL`；`UNKNOWN` 来自政府未定细节（`PD-xxx`），不是用户漏填 |
| `INSUFFICIENT_INFORMATION` | 用户输入不足以判断（含现行规则未建模的路线，见 §7） |
| `POLICY_NOT_YET_IN_FORCE` | 结论取决于尚未生效的规则何时、如何生效；只在规则集有已知 `effectiveFrom` 且晚于模拟日、或结论取决于未定生效日的过渡情形时使用（MVP-0 尚无触发情形） |
| `REQUIRES_REGULATED_REVIEW` | 必须由受监管顾问判断 |

已公布未生效的规则集（`ANNOUNCED_NOT_IN_FORCE`）按"假设它在 `simulationDate` 适用"来评估；"未生效"由 `RuleSet.status` 表达，不塞进 `outcome`。

## 3. 规则 = TS 函数 + 元数据

```ts
interface Rule {
  meta: RuleMeta; // { id, ruleSetId, title, sources: SourceRef[], pendingDetails: string[] }
  evaluate: (ctx: RuleContext) => RuleResult; // { status: PASS | FAIL | UNKNOWN, explanation, sources }
}
```

- 为什么不用 DSL：连续居留窗口、路线切换重置（SRC-001 p25）、伴侣合并收入、豁免覆盖、前向推算，YAML 都表达不了，自研 DSL 本身就是一个项目。TS 函数可测、可调试，类型检查免费。
- 每条规则 `meta.sources` 至少一条 `SourceRef`；依赖政府未定细节时把 `PD-xxx` 写进 `pendingDetails`，结果给 `UNKNOWN`，不要猜。
- 规则 ID 用大写短横线，前缀标规则集：`ES-…`（Earned Settlement）、`CL-…`（现行法律）。fixture 的 `mustFail / mustUnknown` 引用的就是这些 ID。
- engine 导出 `RULES: Record<RuleSetId, Rule[]>`：每个规则集的全部规则，按执行顺序。测试与 UI 可以用它列出规则的 `meta`（标题、来源、PD）。规则代码在 `packages/engine/src/rules/`。
- `RuleResult` 有两个可选字段（1.1 新增）：`pendingDetails`——只用于 `UNKNOWN`，列出导致未知的 `PD-xxx`；`UNKNOWN` 不带它表示用户没填够。`assumptions`——该结果依赖的假设，会汇总进 `SettlementAssessment.assumptions`（去重）。
- 英国随行家属的五条规则（`CL-SW-PARTNER-5Y`、`CL-SW-CHILD`、`CL-GT-DEPENDANT`、`CL-FAMILY-CHILD`、`CL-HKBNO-DEPENDANT`）另有可选字段 `principalNeeds?: { id: RuleId; title: string; status: 'FAIL' | 'UNKNOWN' }[]`（任务 293）：主申请人在所给的那天还差哪几项。
  - 内容就是说明里"前提是主申请人的「……」得到满足或确认"的那份列表（`restsOn`），`title` 随 `locale`；`FAIL` 是到那天已知不够，`UNKNOWN` 是没填或待确认。没有缺项时不给。
  - 评估日家属人在境外、说明换成位置判断的，照样给。没有日期、说明写"主申请人目前不能……（「……」还没有满足或确认）"的，不给：那是主申请人自己的缺项，不对应某一天。
  - `adaptUkResult` 原样带进 `checks[]`。

## 4. 来源与参数

- `SourceRef { srcId, locator }`：`srcId` 是 `docs/SOURCES.md` 的 `SRC-xxx`；`locator` 对 PDF 用物理页码（`p16`，CP 1707 的物理页 = 印刷页 + 4），对 Rules 用段落号（`SW 4.2`）。
- 政策数字只出现在 `packages/policy-data/src/parameters/*.ts`，每个值都是 `{ value, sources }`。规则代码按名字引用，不写裸数字：

```ts
import { earnedSettlement2026_11 as es } from '@uk-immigration/policy-data';
const threshold = es.values.earningsThreshold5Year.value; // 50271, SRC-001 p15/p46
```

- 参数集用 `satisfies ParameterSet` 声明，名字保持字面量类型，拼错直接编译失败。门槛随税制变动时只改参数文件。
- `asOf` 是政策核对日，页面写作"政策核对截至 D"：在 D 这天，该国结果所依据的登记来源都与官网核对过，变化已处理；例外的官网单独列出（`CountryPolicy.uncheckedSites`），并写上次核对到的日期。`asOf` 只用于显示，不参与规则判断；费用等数额核实到哪天另有参数（如 `auCharges.verifiedThrough`、加拿大入籍权利费的 `citRightFeeThrough`）。澳大利亚的费用在核实日之后、下一次年度调整（`auCharges.nextIndexation`）之前仍按现行费率给结论，说明写核对日。
- 路线分类在 `policy-data/src/routes.ts`：`ROUTE_GROUPS` 把每条 `Route` 映射到一个或多个 `RouteGroup`（Skilled Worker 同时是 core 和 high talent），`ROUTE_GROUP_SOURCES` 给每组来源。表外路线填 `OTHER`。
  - `TIER_1`（Entrepreneur、Investor、General）与 `OVERSEAS_BUSINESS_REPRESENTATIVE`（Representative of an Overseas Business）是给**以前的**许可用的（任务 293）。Tier 1 (Exceptional Talent) 仍填 `GLOBAL_TALENT`，Tier 1 (Graduate Entrepreneur) 不计入，仍填 `OTHER`。
    - 现行法律：以主申请人身份持有的，计入 Skilled Worker（SRC-004 SW 21.2(f)–(g)；HC 791 起 SW 21.4(f)–(g)）与 Global Talent（SRC-021 GT 11.3(f)、(h)）的连续期，条文写明 "not as a dependant"；计入 BN(O) 的连续期，不论身份（SRC-861 p54）；Long Residence 按合法居留计入。Innovator Founder、UK Ancestry、难民保护、5 年家庭路线的条文没有列，不计入；10 年家庭路线与 Private Life 照其他可定居路线的写法，只在假设里提醒（PD-069）。
    - 改革方案：两份清单（SRC-001 p23、p24）都没有列，`ROUTE_GROUPS` 为空。紧接在工作或家庭许可之前的，`ES-RESIDENCE` 为 `UNKNOWN`（PD-747），与 LOTR 同一做法：日期不计入这段时间，写在 `pathwayCompletionDate`。之后转到人权或保护类路线的，本来就不能合并（p25）。
    - 评估日仍持这两类许可的：`CL-SCOPE` 为 `UNKNOWN`，说明写本工具还没有收录这条路线自己的定居条件，只看长居的话最早是哪天（§23）。
    - 原来选 `OTHER` 的含义不变，这几条路线仍不计入（长居照样计入，SRC-005 LR 11.1(a) 没有排除）；紧接其前、年限又还没满的，`CL-SW-RESIDENCE-5Y`、`CL-GT-RESIDENCE`、`CL-HKBNO-RESIDENCE-5Y` 的假设提醒可以改选。假设在结果页默认收起，网页另在结果页上方提示（`result.olderVisaNotice`）：只在把 `OTHER` 换成 `TIER_1` 后现行法律栏的日期会提前时显示，写明是哪一段或哪几段（起止日期，主申请人的写明是主申请人的）。有几段时，本人和主申请人各自从最晚的一段往回，一段一段加上试算，取日期最早的一种，再去掉不影响那一天的；段数不设上限，改了也没有用的不提。以后才开始的许可同样试算。
  - 旧签证在问卷里怎么填，写在签证列表上方一处默认收起的说明里（`episodes.olderVisas`，本人和主申请人的问卷各出现一次；主申请人定居时所持的路线另用 `principal.settledRouteHint`，不写短期英语课程和是否计入）。Tier 2 (General) 填 `SKILLED_WORKER`（SRC-050 §22.1），Tier 1 (Exceptional Talent) 填 `GLOBAL_TALENT`，Innovator 填 `INNOVATOR_FOUNDER`，Tier 1 (Entrepreneur／Investor／General) 填 `TIER_1`，Representative of an Overseas Business 填 `OVERSEAS_BUSINESS_REPRESENTATIVE`（任务 293 起）。Short-term Student (English language) 及其前身填 `VISIT`：Long Residence 不计这段时间（SRC-005 LR 11.1(a)），填 `STUDENT` 或 `OTHER` 会让长居的日期偏早；普通 Student 签证的短期课程仍填 `STUDENT`。
  - 两段许可之间空了 1 天到 12 个月的，问卷在后一段旁边提示（`episodes.gap`，由 `gapBefore` 判断，本人和主申请人都一样；任务 293）。后一段的申请是在上一段到期前、在境内递交的，从上一段到期到后一段开始一直在等决定（包括及时申请的行政复核，s 3C(2)(d)）、没有撤回，人也没有离开英国的，原来的许可一直有效（SRC-055 s 3C(1)–(3)），这段时间算作持有原来的许可（SRC-057 Time spent on 3C or 3D leave）：把上一段的 `validTo` 填到下一段 `validFrom` 的前一天。其他情况照证件填，例如上一段到期以前就批了、只是后一段晚些才开始，到期以后才递交，按时递交后又撤回、另外申请，或离开英国后在境外申请入境签证。只提示，不改答案；引擎仍按所填的日期算，有空档就重新起算。12 个月是估计的上限：官方指引举例的审理时间是 6 个月（SRC-057 Overstaying exceptions），有的更久；再长的，多半是离开过英国。
- 数据表在 `policy-data/src/data/`，从包入口导出：
  - `publicFundsBenefits`：`{ publicFunds, notPublicFunds }`，每项 `{ benefitType, name, source }`，来自 SRC-006 各小节。**`benefitType` 命名约定**：SRC-006 上的英文福利名，去掉撇号与括号说明，转大写蛇形（`Universal Credit` → `UNIVERSAL_CREDIT`，`Carer’s Allowance` → `CARERS_ALLOWANCE`，`Statutory Maternity Pay` → `STATUTORY_MATERNITY_PAY`）；原文一条列了两种福利的拆成两项（`CHILD_TAX_CREDIT`、`WORKING_TAX_CREDIT`），英格兰 / 北爱尔兰重复列出的 Social Fund 支付只保留一项；`Job Seekers` / `Jobseeker’s` 统一为 `JOBSEEKERS`，`&` 写作 `AND`；按法条描述的长条目用简称（`COUNCIL_TAX_REDUCTION`、`LOCAL_AUTHORITY_DISCRETIONARY_PAYMENT`、`SCOTTISH_WELFARE_FUND_PAYMENT` 等）。取值以数据表为准。`BenefitEpisode.benefitType` 填这里的值；不在两张表里的值，`ES-PUBLIC-FUNDS` 给 `UNKNOWN`（PD-013）。问卷下拉直接用 `name` 显示。
  - `annexCOccupations`、`careWorkerOccupations`：`{ sources, occupations: { socCode, title }[] }`。Annex C 原文只有职业名，SOC 2020 代码按同名职业取自 Appendix Skilled Worker SW 16.1。`ImmigrationEpisode.socCode` 填 4 位 SOC 2020 代码字符串。

## 5. Fixture 怎么写

一个 fixture 一个文件，放 `packages/policy-data/fixtures/`，在 `fixtures/index.ts` 的数组里登记：

```ts
import type { Fixture } from '../../engine/src/types';

export const esIndividualC: Fixture = {
  id: 'ES-OFFICIAL-INDIVIDUAL-C',
  title: 'Individual C: combined household income',
  source: { srcId: 'SRC-001', locator: 'p19' }, // 案例出处
  request: { simulationDate: '2026-11-04', timeline: { /* … */ } },
  expected: {
    ruleSetId: 'earned-settlement-2026-11', // 检查 byRuleSet 的哪一栏
    outcome: 'LIKELY_ELIGIBLE',
    pathwayYears: 10,
  },
};
```

- `expected` 只写原文能确定的东西。原文没给的日期、年限不写；为了把案例落成具体时间线而补的事实，在文件注释里说明。
- fixture 用相对路径 `import type` 引 engine 的类型：engine 依赖 policy-data，反向声明包依赖会成环（pnpm 会告警）。`import type` 编译后消失，没有运行时依赖。
- `packages/engine/test/evaluate.test.ts` 遍历全部 fixture，断言 `expected` 的 outcome、`pathwayYears`、`earliestDate`（有则查）、`mustFail` / `mustUnknown`。

## 6. 不在 MVP-0 契约里

What-if、前向推算的结构化假设，都等用到时再加字段，不提前预留。难民路径见 §11（Phase 3.4）。

## 7. 路径聚合（`packages/engine/src/aggregate.ts`）

规则只回答"这一条是否满足"，聚合把它们组合成结论。每个规则集先列出**候选路径**：一组必须全部 `PASS` 的规则 + 年限 + 居留起点。

- Earned Settlement（SRC-001 p46 Table 1）：强制要求 = `ES-CRIMINALITY`、`ES-DEBT`、`ES-ENGLISH-B2`、`ES-KOL`、`ES-ROUTE-GROUP`、`ES-RESIDENCE`，以及 `ES-ASYLUM-SUPPORT`（p8 注 1 列为所有申请人的最低要求；4.5 起非保护类路线与 dependant 也运行，保护类路线按 §11.4）。
  - 3 年：强制 + `ES-BREACH` + `ES-PUBLIC-FUNDS` + `ES-EARNINGS-3Y`
  - 5 年：强制 + `ES-BREACH` + `ES-PUBLIC-FUNDS` + 以下任一：`ES-EARNINGS-5Y`、`ES-BRITISH-CONNECTION`、`ES-PUBLIC-SERVICE`、`ES-TRANSITIONAL-CARE-WORKER`、`ES-TRANSITIONAL-HEALTH-EDUCATION`（2.5）
  - 10 年：强制 + `ES-BREACH` + `ES-PUBLIC-FUNDS` + `ES-EARNINGS-10Y`
  - 20 年：强制 + `ES-EARNINGS-10Y`（用过 public funds 或有 breach 时只剩这条）
  - 当前为 Family and Private Life 时只有 10 / 20 年（p23）。居留起点都是 `ES-RESIDENCE` 的合格期起点。
- 现行法律：建模范围无法确定时，只输出 `CL-SCOPE` 的 `UNKNOWN`，结论为 `INSUFFICIENT_INFORMATION`。在建模范围内，适用境内申请的路线会显示申请日的位置判断，明确在境外为 `FAIL`，位置无法确定为 `UNKNOWN`。仍显示相关路线规则。出境当天递交时的位置不明：有返回日期、出发前本来也申请不了的，和已经在境外一样给以后的日期，结论是 `LIKELY_NOT_ELIGIBLE`（任务 296，`RuleContext.asIfAway`：把当天出发的行程都改成第二天出发，再算一遍来判断，主申请人的行程一起改）；出发前可能已经能申请的，或没有填返回日期的，结论为 `INSUFFICIENT_INFORMATION`。现持 UK Ancestry 许可的，位置写在 `CL-ANCESTRY-RESIDENCE-5Y` 里（SRC-026 UKA 10.2(d)），同样处理。本人留在英国、只有主申请人当天出境的随行家属，有靠主申请人的以后日期的，看不出主申请人出发前有没有递交，结论同样为 `INSUFFICIENT_INFORMATION`，随行规则写成 `UNKNOWN`，并加入主申请人路线的境内申请条文。说明先写行程无法确认主申请人递交时是否在英国，后接各路线原有的说明。例如，Global Talent 主申请人可与子女同时按该路线获批（SRC-021 GT 27.1(a)），按 Long Residence 定居的须等主申请人获批后子女才能申请（GT 27.1(b)）。主申请人当天出境但没有填写返回日期、随行规则因此待定的，说明请补填返回日期，有其他未填的条件时保留原有说明。靠自己的条件今天就能申请的不受影响。这两种人与本人出境的一样，只有以后那天其他条件都通过、没有待确认的（主申请人待确认的随行规则除外），才保留那个日期（任务 297）。只能靠长居的临时签证也核对人在不在英国（SRC-005 LR 9.3），`CL-SCOPE` 照旧先写怎样才能定居。已知返英日且候选的其他要求都通过时，保留可确认的未来日期和对应路线，供随行申请在同一天核对双方。候选如 Skilled Worker 5 年（`CL-SW-SALARY`、`CL-SW-GOING-RATE`（2.5）、`CL-ENGLISH`、`CL-KOL`，起点为连续 Skilled Worker 段）与 Long Residence 10 年（`CL-ENGLISH`、`CL-KOL`，起点为连续合法居留段；英语按 LR 13.1 的等级单独核对，与当前路线的等级不同时只改该候选里的状态，`rules[]` 仍只显示按当前路线的一条，差异写进 `assumptions`（4.5））。候选与居留规则共用可申请日的计算。Long Residence 的 `CL-LR-RESIDENCE-10Y` 也显示 LR 9.3 的申请日位置判断。

贡献规则（任务 33e）：

- Best years 以已结束的英国 tax year 计算。申请日不在税年首日时，最早一个税年或已申报的当期税年收入若可能改变是否达标，则保留 `UNKNOWN`（SRC-001 p16；PD-006）。合计收入决定最低收入时，只有金额、无合并资格资料则为 `UNKNOWN`（p17；PD-010），已录入主申请人的伴侣 dependant 依 PD-056。
- British connection 按许可所依据的关系判断（SRC-001 p18、Annex A p50；SRC-024 E-LTRP.1.2(a)–(b)、E-LTRPT.2.2(c)）。`familyPermission` 为伴侣时查伴侣，为父母时查子女。旧输入缺许可类别时用不冲突的相关家庭记录推定，并声明假设。已经连续完成 Annex C 公共服务年限再转出时，能否沿用该路径为 `UNKNOWN`（p16、p46 注 17；PD-012）。
- 福利回看从申请日倒推，涵盖首日。已知福利原可通过、但合格许可未连续覆盖整个窗口时为 `UNKNOWN`（SRC-001 p18、p19 Individual D；PD-047）。身心状况已申报且本人领过 public funds 时保留弱势豁免的不确定性（PD-013）。已知的结束日按同一倒推口径计算首个清出日。

候选日期以实际申请日为比较基准。引用 Appendix Continuous Residence 的现行路径按 SRC-008 CR 1.1(a)–(b) 从申请日及其后最多 28 天内的可计入日期回溯。预测日期使用已录入的许可、到期与转签。出境当天恢复未来候选时，在该候选日核对主申请人的条件。Skilled Worker 按实际递交日生效的许可核对 general salary 和 going rate，随行人推后共同日期时再次核对（SRC-004 SW 24.2–24.3、39.1(a)）。普通预测可给出居留日期并列出届时仍待满足或确认的条件，例如 B2 英语或 Life in the UK（SW 22A.1、23.1）。已录入许可在候选日的 general salary 或 going rate 为 `FAIL` 时顺延到下一段许可；英语与 Life in the UK 在候选日未达标或缺资料时保留该日，作为届时待满足的条件。共同递交日同理：随行人的预测日期与主申请人一致，说明写明主申请人当日待满足或确认的条件；到该日仍未满足时，当日结论不是可申请。出境当天位置不明时恢复的日期，仍须双方各项条件通过。重叠期间逐段采用当日最近生效的许可，回溯合格期与判定当日许可使用同一口径。候选申请日晚于最后一段已录入许可时，推算以合格许可连续续接为前提。许可到期前递交、参考日超过到期日的，可按 Immigration Act 1971 section 3C 有条件计算，并披露申请有效、人在英国且至参考日仍待决定、未撤回的假设（原来只有 BN(O)，任务 293 起适用于各路线，见第 23 节"许可在满期以前到期的"）。共同日期依赖主申请人的 section 3C 时，随行结果也明确指出主申请人和相应参考日。问卷没有决定日。

缺席限额在可计合格期内核对，CR 3.2 的旧许可窗口按实际申请日周年分隔。以前持 UK Ancestry 许可、按 CR 1.1(d) 从到期日倒算的，合格期不变，但申请日不同，这些窗口的分界也不同：今天不成立的，往后逐日核对一年以内的申请日，取第一个成立的（任务 288）。Long Residence 按每趟行程的出发日确定适用规则，单次上限与出入境时的许可按原行程核对，累计天数对重叠日期取并集（CR 3.3、4.1(d)(iii)）。有境内申请要求的路线按候选申请日核对位置，已申报的返英日可在抵达后递交。随行申请在同一天分别核对双方，取双方都符合的最早日期。免本人居留年限的子女按候选日核对位置、子女许可及随行条件。其历史缺席天数不设上限（SRC-020 HK 62.1(b)、63.1，SRC-004 SW 41A.1–43.1，SRC-021 GT 29A.1–31.1，SRC-022 SETF 12.1–14.1）。BN(O) 子女在共同递交日前已成年时，从成年日起按本人的五年连续居留、英语和 Life in the UK 条件计算候选日（SRC-020 HK 57.1、60.1–63.1）。Appendix FM 五年伴侣按 E-ILRP.1.3 满期，候选日须满足 R-ILRP.1.1(a)、E-ILRP.1.2 的境内与许可要求。若返英日落在许可空档，继续核对已录入的后续伴侣许可。没有可确认例外时，一个无许可日也会中断连续期。预测和当日判断均从后续许可重新计算满期日（SRC-024 E-ILRP.1.2–1.3、1.5A；已建模的合法停留宽限期见 SRC-008 CR 4.1(d)(v)、4.3）。Appendix Settlement Protection 按该路线的条文计算。Earned Settlement 用连续起点加路径年限。

判定（两个规则集共用）：

1. 有候选全部 `PASS` 且该候选的可申请日 ≤ 实际申请日 → `LIKELY_ELIGIBLE`，`pathwayYears` 取最短，`earliestDate` = 申请日。
2. 否则，有候选在实际申请日满足相应的居留时点且只有 `UNKNOWN`、没有 `FAIL` → 这些 `UNKNOWN` 都带 `pendingDetails` 时 `POTENTIALLY_ELIGIBLE`，`pathwayYears` 取该候选；否则 `INSUFFICIENT_INFORMATION`，不给 `pathwayYears`。两种都不给 `earliestDate`。上文出境当天的位置不明另行处理，可保留后续已知的境内候选。时点未知的候选不算在这一步：第 3 条给得出日期的，照第 3 条；给不出的，才按这里的办法给结论（任务 293，两栏相同；现行法律栏哪些算"今天只剩待确认"，见第 23 节"主日期用哪一天"）。
3. 否则 `LIKELY_NOT_ELIGIBLE`；若还有未 `FAIL` 的候选，取可申请日最早的一条给出 `pathwayYears` 与 `earliestDate`，并加假设"这个日期按……持续居留、收入等状况不变、其余要求届时仍满足推算"。所选路线到那天英语已知不够的（现行法律栏），不写"其余要求届时仍满足"，改写到那天还要达到哪一级；Life in the UK 也没填的一起写（任务 288）。强制要求 `FAIL` 时所有候选都失败，不给年限与日期。

短路（`SimulationResult.shortCircuit`）：`CRIMINALITY`（任何犯罪记录）与 `IMMIGRATION_BREACH`（成年后非法入境）让两栏都是 `REQUIRES_REGULATED_REVIEW`；`PROTECTION` 与 `OUTSIDE_FRAMEWORK`（当前路线）只让 Earned Settlement 一栏是 `REQUIRES_REGULATED_REVIEW`，现行法律照常评估。短路时规则照常运行、出现在 `rules` 里，但该栏不给 `pathwayYears` / `earliestDate`。保护类路线的短路自 Phase 3.4 起按 §11.5。

## 8. 家庭（Phase 2.2）

dependant 不单独挣定居，而是随主申请人定居（SRC-001 Ch.5，p28–p31；现行法律 Appendix Skilled Worker SW 38–SW 46）。所以 dependant 的请求要带上主申请人。

```text
SimulationRequest {
  timeline,                 dependant 本人（当前 episode role = DEPENDANT，dependantOf 指明身份）
  principal?,               主申请人的完整 PersonTimeline
  simulationDate,
}
        │
        ▼  evaluate(request)
  1. 先按同一个 simulationDate 评估 principal（作为主申请人；principal 自己的 principal 不存在，不递归）
  2. 再评估 dependant：路径年限、定居时点、routeGroup 取自 principal 那一栏的结果
```

字段：

- `SimulationRequest.principal?: PersonTimeline`：主申请人的完整时间线，和普通申请人填法一样。不另设"主申请人摘要"：用户通常不知道主申请人的路径年限，那正是引擎要算的。缺省时 dependant 仍是 `INSUFFICIENT_INFORMATION`，解释说"填写主申请人信息后可判断"。当前 episode 不是 `DEPENDANT` 时 `principal` 被忽略。
- `ImmigrationEpisode.dependantOf?: 'PARTNER' | 'PARENT'`：只对 `role = 'DEPENDANT'` 有意义。`PARTNER` = 主申请人是此人的伴侣；`PARENT` = 主申请人是此人的父 / 母（此人是 child dependant）。缺省 → 分支未知，dependant 路径规则 `UNKNOWN`。`role` 的取值不变。
- 参数 `independentAge`（25，SRC-001 p30）；18 岁沿用 `adultAge`。
- `SettlementAssessment` 不加字段：dependant 的依据写在 `rules[]`（`ES-DEPENDANT-PATHWAY`、`CL-SW-PARTNER-5Y`）的解释与 `assumptions` 里，主申请人自己的规则清单不并入 dependant 的结果。

Earned Settlement 栏的 dependant 候选路径（只有一条）：

- 规则 = 强制要求（`ES-CRIMINALITY`、`ES-DEBT`、`ES-ENGLISH-B2`、`ES-KOL`、`ES-ROUTE-GROUP`、`ES-RESIDENCE`）+ `ES-EARNINGS-10Y`（最低收入）+ `ES-DEPENDANT-PATHWAY`。按身份的豁免写在各规则里（见下表），豁免时规则 `PASS` 并引 p29 / p30。dependant 的 `rules` 另外只列 `ES-PUBLIC-FUNDS` 与 `ES-BREACH`（成年 dependant 本人 `FAIL` 时按 PD-062 保留待定。本人潜在弱势豁免或只有已录入的主申请人使用福利时，随行路径也保留 PD-013 或 PD-014）；3 / 5 年收入、British connection、公共服务与过渡安排规则不对 dependant 运行。
- 年限 = 主申请人该栏的 `pathwayYears`；`routeGroup` = 主申请人的。
- `earliestDate` = max(主申请人的定居时点, dependant 自己的 dependant 居留起点 + 年限)。同时到达 → 与主申请人同日。伴侣自己的起点取当前连续 partner dependant 合格许可段，排除此前的主申请人许可及其他 dependant 身份，居留缺席仍按现有规则检查（p29、p31 Individual B；PD-057）。子女随主申请人的时点。
- 伴侣或子女的预计申请日晚于主申请人的定居时点时，`ES-DEPENDANT-PATHWAY` 的假设写明用来推算的主申请人申请日和路径年限。主申请人现在即可申请时取评估日。如果到家属的预计申请日主申请人仍未定居，要用那时的收入重评，合格期可能变长。主申请人先定居后，随行家属的条件还没有公布（SRC-001 p29、p31 Individual B，PD-063）。同日申请时仍说明采用同一申请日的评估结果。
- 主申请人该栏：`LIKELY_ELIGIBLE` 或带日期的 `LIKELY_NOT_ELIGIBLE` → 按上面取年限与时点；`POTENTIALLY_ELIGIBLE` → 同样取年限，`ES-DEPENDANT-PATHWAY` 为 `UNKNOWN` 并带上主申请人的 `pendingDetails`（dependant 也是 `POTENTIALLY_ELIGIBLE`）；强制要求不满足、没有日期的 `LIKELY_NOT_ELIGIBLE` → `FAIL`；`INSUFFICIENT_INFORMATION`、`REQUIRES_REGULATED_REVIEW` → `UNKNOWN`（不带 PD）。
- 居留不够时（主申请人尚未满期，或伴侣后到）由 `ES-DEPENDANT-PATHWAY` 显示为 `FAIL` 并写明可申请日期（主申请人用 `ES-RESIDENCE`）。该规则本身为 `UNKNOWN`（如 PD-062、PD-651）时保持 `UNKNOWN` 并保留其待定项，只追加"截至申请日尚未满期"的说明（review205-2）；现行法律栏投影时的 `CL-SW-PARTNER-5Y`、`CL-SW-CHILD` 同样处理。
- 规则通过 `RuleContext.principal`（`{ timeline, result }`，`evaluate` 先算好）读取主申请人的时间线与结果；只在请求带 `principal`，且当前 episode 为 `DEPENDANT` 或登记了以后的随行许可时设置（§23“以后登记的随行许可”）。

| 身份（按年龄与 `dependantOf`） | 适用的强制要求 | 收入 | 来源 |
|---|---|---|---|
| 伴侣 | criminality、debt、B2、KOL | 最低收入（个人或家庭口径，假设，见 PD） | p29、p46 |
| 子女，18 岁以下 | 只有 criminality（与 suitability） | 豁免 | p29 |
| 子女，18–24 岁 | criminality、debt、B2、KOL | 豁免（p29） | p29–p30 |
| 子女，家庭首次符合资格日（主申请人合格期起点 + 其年限）已满 25 岁 | 不能作为 dependant 定居，`ES-DEPENDANT-PATHWAY` 为 `FAIL`，须独立符合资格或转入自己的路线；`assumptions` 声明对情况使其不合理者（包括残障青年）的保障范围待定（任务 205）；已申报身心状况豁免最低收入（`earningsExemptHealth`）时为 `UNKNOWN`（PD-651，review205-1），并照常合并 public funds、breach 与主申请人的待定项（review205-2、review205-3） | — | p30、p31 Individual E；SRC-813 Recommendation 8 Response p16；PD-060、PD-651 |

年龄分支：是否满 18 岁按申请日（`simulationDate`）；25 岁按家庭首次符合资格日（PD-060）。家庭首次符合资格日未满 25 岁、申请日已满 25 岁且家庭尚未定居时，`ES-DEPENDANT-PATHWAY` 为 `UNKNOWN`（PD-060；SRC-813 Recommendation 8 Response p16，review205-1），并照常合并 public funds、breach、身心状况豁免与主申请人的待定项（PD-062、PD-013、PD-014、PD-651，review205-2）。

现行法律栏：Skilled Worker 主申请人的 dependent partner（当前 episode `SKILLED_WORKER` + `DEPENDANT` + `dependantOf = 'PARTNER'`，且有 `principal`）进入 `CL-SCOPE`。任务 296 起，这里和第 9、15 节说的随行许可，路线按主申请人那时的路线看，不要求两人登记的是同一条，例外也写在第 23 节"主日期用哪一天"第 4 条。候选路径 = `CL-SW-PARTNER-5Y` + `CL-ENGLISH` + `CL-KOL`，5 年，起点 = max(伴侣连续 dependant 许可的起点, 主申请人连续 Skilled Worker 期的起点)，即不早于主申请人满 5 年（SW 39.1(a)、SW 42.1、SW 43.1）；没有薪资要求；英语 2027-03-26 前 B1、此后 B2（SW 44.1），KOL 按 SW 45.1。主申请人该栏没有 Skilled Worker 5 年路径（`pathwayYears` 不是 5）时：其结论为 `LIKELY_NOT_ELIGIBLE` → `FAIL`，否则 `UNKNOWN`。Long Residence 候选照常。dependent child 与主申请人已定居（SW 39.1(b)）见 §9（Phase 2.5）。

短路：先看 dependant 本人的时间线（本人有犯罪记录照常短路，优先）；本人没有短路而主申请人有、且今天就是随行时，把主申请人的 `shortCircuit` 复制到 dependant 的 `SimulationResult`，`reason` 不变，`message` 前加"主申请人："。`CRIMINALITY` / `IMMIGRATION_BREACH` 通常使两栏进入 `REQUIRES_REGULATED_REVIEW`。如主申请人确认已按 Skilled Worker 定居，且伴侣在该日持有其伴侣许可，现行栏按伴侣本人评估 suitability（SRC-004 SW 38.1–38.2、39.1(b)），主申请人的筛查仍影响 Earned Settlement 栏。`PROTECTION` / `OUTSIDE_FRAMEWORK` 影响 Earned Settlement 栏。

## 9. 现行法律补全与剩余过渡安排（Phase 2.5）

只新增可选字段，已有字段不变。

字段：

- `ImmigrationEpisode.immigrationSalaryList?: boolean`：用于 Skilled Worker 主申请人的每段许可。SW 24.3 rows B / D 看最近一次许可获批时的担保岗位。未申报时，SRC-019 只用于确认适用全英国及该 SOC 全部岗位的条目。CoS 须在移除日之前签发，许可起始日早于移除日也可作为佐证。限岗位、限地区或日期不足时保留不确定性。
- `PersonTimeline.settled?: { date: IsoDate; route: Route }`：填在**主申请人**的时间线上，表示主申请人已经定居（或已入籍），`date` 为获批日，`route` 为获批时所持许可的路线（SW 39.1(b)）。申请人本人时间线上的 `settled` 不被规则读取。缺省 = 未定居。
- 不新增 `newEntrant`：SW 24.3 row C / D 引用的 SW 4.2(b) 不是"新入行"定义，而是 options F–J 的适用条件——(i) Health and Care ASHE salary job（SW A1.1），或 (ii) 2024-04-04 前按旧规则获批 Skilled Worker、此后连续持有、申请日早于 2030-04-04。ASHE 的担保事实使用下述明示假设；旧规获批以首段许可的 CoS 或规则时间分界核对。"新入行"只出现在 options E / J（入境 / 续签积分），SW 24.3 不用。

参数（`currentLaw2026_11.values`）：

| 名称 | 值 | 来源 |
|---|---|---|
| `skilledWorkerGeneralSalaryThreshold`（已有） | 41,700 | SW 24.3 row A |
| `skilledWorkerSettlementSalaryRowB` | 33,400 | SW 24.3 row B |
| `skilledWorkerSettlementSalaryRowC` | 31,300 | SW 24.3 row C |
| `skilledWorkerSettlementSalaryRowD` | 25,000 | SW 24.3 row D |
| `skilledWorkerPre2024RulesBefore` | 2024-04-04 | SW 4.2(b)(ii)；SRC-017 Table 2a |
| `skilledWorkerPre2024ApplicationsBefore` | 2030-04-04 | SW 4.2(b)(ii) |
| `skilledWorkerPre2025RulesBefore` | 2025-07-22 | SW 6.1(d)；SRC-017 Table 1a / 2aa |

`earnedSettlement2026_11.values.preApril2024CohortBefore` = 2024-04-04（SRC-001 p44 + SW 4.2(b)(ii)；p44 本身没给日期，见 PD-040）。

新数据表（`policy-data/src/data/occupations.ts`，形状同 `careWorkerOccupations`）：

- `healthAndCareAsheOccupations`：SW A1.1 列出的 10 个 SOC 2020 代码（1171、1231、1232、2113、2114、3111、3211、3212、6135、6136）。
- `nationalPayScaleBelowRqf6Occupations`：SRC-017 Table 3a 的 8 个 RQF 3–5 国家薪级职业（3213、3219、3231、6112、6113、6131、6132、6133）。
- `healthEducationTransitionalExamples`：p44 点名的 nursing auxiliaries（6131）与 teaching assistants（6112），SOC 取自 Table 3a 同名行。

`CL-SW-SALARY` 选行（SW 24.3，按 E → D → C → B → A 的排除顺序；"SW 4.2(b)" 下称 4.2(b)）：

| 行 | 条件（当前 Skilled Worker 段） | general salary | going rate 查表顺序 |
|---|---|---|---|
| E | 递交日已确认五年合格期含 SW 24.3 row E 所列的 Tier 2 (General) SOC 2010 担保工作 | 25,000 | 2026-12-01 前且满足 SW 14.5(c) 时查其全额表；其余查适用的 Tables 2、2aa、2a、3、3a、4、5（SRC-004、017、050） |
| D | `socCode` 在 `nationalPayScaleOccupations`（Table 3），或 `immigrationSalaryList` 且满足 4.2(b) | 25,000 | Table 3 职业 → `UNKNOWN`（区分表内金额和 Table 4 / 5 薪级）；其余 `2` → `2aa` → `2a` |
| C | 满足 4.2(b)：`socCode` 在 `healthAndCareAsheOccupations`（担保、雇用或服务安排按符合 SW A1.1(a)–(m) 假设），或首段连续 Skilled Worker 许可按旧规获批且申请日 < 2030-04-04 | 31,300 | `2` → `2aa` → `2a` |
| B | `immigrationSalaryList` | 33,400 | `1` → `1a` |
| A | 其余 | 41,700 | `1` → `1a` |

- `CL-SW-SALARY` 和 `CL-SW-GOING-RATE` 检查同一组可适用薪资行。缺证据而各行结论不一致时返回 `UNKNOWN`。所有可能的行都达到各自门槛时，薪资可以通过。
- `ImmigrationEpisode.sponsorshipCertificateDate` 可记录该许可实际使用的 CoS 签发日。HC 590 Implementation 规定，使用分界前签发的 CoS 仍按旧规决定。分界前已开始的首段许可可确认旧规，分界后开始且没有该 CoS 日期时保留不确定性。
- `ImmigrationEpisode.skilledWorkerSponsorshipException` 可记录已确认的 `OPTION_D`、`OPTION_I` 或 `TEMPORARY_SHORTAGE_LIST` 担保依据。Table 1a / 2aa 接受相应的例外，或 SW 6.1(d)–(e) 的连续许可条件。填报的有效 ISL 担保可以佐证对应附加表的使用。Table 2a 仍按 SW 6.1(f) 明示同一 sponsor 假设。
- A–D 沿用原标准工时全额与 `salary`。Row E 只在五年合格期内有已识别的 Tier 2 (General) 担保许可时询问历史担保职业。该段必须严格早于关闭日生效，或已确认是保留申请。历史 SOC 2010 用于判定 Row E，当前 SOC 用于查 going rate。薪资答项 `skilledWorkerRowE` 绑定递交日，按 SW 14.1–14.5 复核可计年薪、实际担保工时与支付周期。SW 14.3 的每周 48 小时参考点用于一般薪资，going rate 依 SW 14.4(d) 计入全部担保工时，全国薪级按适用表折算。缺答会改变该项结果时为 `UNKNOWN`。过渡期后，低于 Row E 一般门槛可直接判定一般薪资，going rate 仍可因兼职折算通过（PD-626）。
- `retainedTier2Application` 记录单段许可是否基于 HC 813 关闭时点前递交的 Tier 2 (General) 申请。引擎、问卷显示和分享共同筛查连续期内在关闭日或之后生效的每段 Skilled Worker 类许可。各段仍在五年窗口内，且 CoS 签发日不晚于关闭日或未知时各自可选答；HC 813 未规定最晚获批日或许可顺序，不只看第一段。CoS 晚于关闭日的许可不使用此项。关闭前签发的 CoS 本身不足以确认适用旧规。未作答与答「否」均按普通 Skilled Worker 处理。此项属于该段许可本身，问卷提示写明该行的起止日：改动该行的路线时随 `socCode`、`salary`、`skilledWorkerRowE` 一并清空，改动该行的身份（主申请人与 dependant 互换）时随 `skilledWorkerRowE` 一并清空，改动该行的起始日时只清空此项；路线、身份与起始日都不变时改该行其他字段（包括结束日）不影响此项。改递交日会重新判断合格期，原答项保留在本机草稿；Row E 路径仍适用时，旧日期的薪资答项连同绑定日期随链接保留。

`CL-SW-RESIDENCE-5Y` 合并（SW 21.2）：连续期可由以下 `MAIN` 许可任意组合构成：`SKILLED_WORKER`、`GLOBAL_TALENT`、`INNOVATOR_FOUNDER`、`MINISTER_OF_RELIGION`、`INTERNATIONAL_SPORTSPERSON`、`SCALE_UP`、`OVERSEAS_BUSINESS_REPRESENTATIVE`、`TIER_1`（后两个任务 293 加）；SW 21.2(i) 不建模。当前段仍须是 `SKILLED_WORKER`（`CL-SCOPE` 不变）。Skilled Worker 5 年候选的起点即这个合并起点；伴侣路径的"主申请人起点"随之改用合并起点。4.2(b)(ii) 与附加表的日期条件仍只看纯 Skilled Worker 段。

dependent child（`CL-SW-CHILD`，SRC-018 Appendix Children）：当前 episode `SKILLED_WORKER` + `DEPENDANT` + `dependantOf = 'PARENT'` 且有 `principal` 时进入 `CL-SCOPE`。候选 = `CL-SW-CHILD` + `CL-ENGLISH` + `CL-KOL`，与主申请人同时定居（SW 39.1(a)），日期 = 主申请人 Skilled Worker 5 年候选的日期；子女本人没有居留年限要求。`CL-SW-CHILD` 判断 SW 41A.1：age（CHI 1.1 / 1.2：申请日未满 18，或当前许可就是 dependent child 许可；推算以后日期的，年龄按预计申请那天算，照护安排的假设也是，任务 296）、independent life（CHI 1A.1）、care（CHI 2.1，未满 18 时）。英语 SW 44.1、KOL SW 45.1（18 岁以上），未满 18 沿用 `settlementMinorAge` 豁免。

主申请人已定居（SW 39.1(b)）：`principal.settled` 存在、`route = 'SKILLED_WORKER'`，且 dependant 在 `settled.date` 当天持有 `SKILLED_WORKER` + `DEPENDANT` 许可、`dependantOf` 与当前一致时：

- 伴侣：起点 = 伴侣自己的连续 dependant 起点（不再受主申请人起点约束），满 5 年（SW 42.1）。
- 子女：无居留年限要求，申请日即可（仍须满足 `CL-SW-CHILD`）。
- `settled.route` 须是 `SKILLED_WORKER`。定居时没有相应许可的子女另可按 SW 39.1(b)(ii) 判断。
- Earned Settlement 栏：原文没写已定居主申请人的 dependant 如何定居 → `ES-DEPENDANT-PATHWAY` 为 `UNKNOWN`（PD-063），不给年限与日期；dependant 没有其他 `FAIL`、也没有不带 PD 的 `UNKNOWN` 时结论为 `POTENTIALLY_ELIGIBLE`。
- `settled.date` 晚于申请日时视为尚未定居。SW 39.1(b)(ii) 适用时，支持无子女许可的专门入口，核对主申请人定居路线、实际在英国出生且早于定居、完整出生证件、CHI 1–2 和 CHI 4.3、英国境内递交（SRC-004 SW 37.2、39.1–39.4、41A.1；SRC-018、790）。照护、非独立生活和另一位家长按递交日确认。确知不满足为 `FAIL`，缺证据为 `UNKNOWN`（PD-625）。

Earned Settlement 栏新规则 `ES-TRANSITIONAL-HEALTH-EDUCATION`（SRC-001 p44，§2.2）加入 5 年候选的"以下任一"：当前 `SKILLED_WORKER` 且 `socCode` 在 `healthEducationTransitionalExamples`、该职业连续段起点 < `whitePaperPublished` → `PASS`；首段入境早于截止点但该职业段晚于截止点 → `UNKNOWN`（PD-039；任务 205 起另引 SRC-813 Recommendation 4、16 Response 与 PD-650，SRC-001 p44 与 SRC-813 的时间条件写法冲突）；`socCode` 在 `nationalPayScaleBelowRqf6Occupations` 但不在示例 → `UNKNOWN`（PD-038）；首段入境不早于截止点时按 `ES-TRANSITIONAL-CARE-WORKER` 的口径（review205-1）：首段许可即为该职业、CoS 签发日不早于截止点 → `FAIL`（SW 1.2(d)），首段许可即为该职业而无此 CoS 日 → `UNKNOWN`（PD-036、PD-650），先走其他路线 → `FAIL`；当前 Skilled Worker 许可缺 SOC 而可能属第二种情形时请补 SOC（首段主申请许可已知为 Table 3a 以外职业或之前只以 dependant 身份持有时不请补，为 `FAIL`，review205-2）；连续许可只算 `role = 'MAIN'`；能确定截止后才进入该路线的 `FAIL` 先于示例职业（PD-038）检查（review205-3）；其余 `FAIL`。强制要求照常适用（`PASS` 的假设说明 SRC-813 Recommendation 4 Response 已写明，并引该处）。

§2.3 前 2024-04 群体：不改年限，也不是规则；Earned Settlement 栏在当前 `SKILLED_WORKER` 段且连续 Skilled Worker 段起点 < `preApril2024CohortBefore` 时，在 `assumptions` 加一句"可按旧薪资条件续签至 2035（p44），本工具按标准路径计算定居年限"。

## 10. 双语输出（Phase 2.9）

只新增可选字段，已有字段与中文输出不变。

字段：

- `SimulationRequest.locale?: Locale`，`Locale = 'zh-CN' | 'en'`；缺省 = `'zh-CN'`。只影响文案，不影响任何判断、年限、日期或 `sources`。
- `RuleContext.locale?: Locale`：`evaluate` 从请求带入；评估 dependant 时，主申请人的嵌套 `evaluate` 用同一 locale。缺省 = `'zh-CN'`（直接构造 `RuleContext` 的测试不必填）。
- `RuleMeta.titleEn?: string`：英文标题。`title` 仍是中文、不改。类型上可选，但每条规则都填，由测试保证；UI 列规则（政策页）时按界面语言取 `title` 或 `titleEn`。
- `PolicyChange.titleEn?` / `summaryEn?`（`policy-data`）：变更日志五条都填，`title` / `summary` 仍是中文。

数据流：

```text
SimulationRequest.locale ──► RuleContext.locale ──► 规则 check：explanation、assumptions
                                     │             runRule：RuleOutcome.title = locale === 'en' ? meta.titleEn : meta.title
                                     │             aggregate：基础假设、投影说明、showProjected 附加句
                                     └──────────► evaluate：shortCircuit.message（dependant 的"主申请人："前缀 → "Principal applicant: "）
```

约束：

- 机制保持最直接：每次评估从 `ctx.locale` 得到一个选择函数，中英文并排写在同一处；不引入 i18n 库、消息目录或占位符模板。数字、日期、金额照常从参数插值。
- 英文文案：法律术语保留原文（Skilled Worker、public funds、settlement、Life in the UK），引用用原文段号（SW 24.3、p29），金额 `£50,271`，日期 ISO（YYYY-MM-DD）。
- `SettlementAssessment.assumptions` 的去重逻辑不变（按所选语言的字符串去重）。
- `RuleOutcome.id`、`status`、`sources`、`pendingDetails` 与 locale 无关；fixtures 用默认 locale，结论不变。

## 11. 难民路径（Phase 3.4）

依据 SRC-001 Chapter 7（p36–p40，案例 p40）与 Table 2（p47–p48）。只新增可选字段，已有字段与取值不变；`Route`、`RouteGroup`、`role` 不改。`SettlementAssessment` 不加字段：依据写在 `rules[]` 的解释与 `assumptions` 里。现行法律栏不变（`CL-SCOPE` 仍只建模 Skilled Worker 与 Long Residence）。

### 11.1 字段

| 字段 | 取值 | 含义 | 何时读取 |
|---|---|---|---|
| `ImmigrationEpisode.resettlementScheme?` | `'UK_RESETTLEMENT_SCHEME'` \| `'OTHER_DESIGNATED'` | 经哪条 designated Safe and Legal Route 入境（p37、p47）。`OTHER_DESIGNATED` = 原文"specified resettlement and sponsorship routes"，清单未公布（PD-033），按用户申报处理 | 申请日当天的 `SAFE_AND_LEGAL` 片段 |
| `ImmigrationEpisode.sustainedActivity?` | `'WORK'` \| `'EDUCATION'` \| `'TRAINING'` | 转入 Protection Work and Study 所依据的持续活动（p38、p47） | 申请日当天的 `PROTECTION_WORK_AND_STUDY` 片段 |
| `ImmigrationBreach.article31?` | `boolean` | 只对 `ILLEGAL_ENTRY` 有意义：用户声称受 Refugee Convention Article 31 保护（p39、p48）。缺省 = 未声称 | 保护类路线上的成年后非法入境 |
| `PersonTimeline.asylumSupportRepayment?` | `'NOT_REQUIRED'` \| `'REPAID'` \| `'ON_PLAN'` \| `'OUTSTANDING'` | asylum support 偿还（p8 注 1、p39、p47）。`NOT_REQUIRED` = 未领取或无需偿还；`REPAID` = 已全额偿还；`ON_PLAN` = 按约定还款计划履行中；`OUTSTANDING` = 欠款且未还、未按计划 | 当前为 `PROTECTION_WORK_AND_STUDY` 或 `CORE_PROTECTION`；4.5 起有值时任何路线都读取（Safe and Legal 除外，§11.3） |

- 缺省一律 = 用户没提供：读取它的规则输出不带 PD 的 `UNKNOWN`（结论多为 `INSUFFICIENT_INFORMATION`），`article31` 除外（缺省 = 未声称，按加 10 年处理）。
- 显示名（`policy-data` 导出）：`resettlementSchemeNames`、`sustainedActivityNames`、`asylumSupportRepaymentNames`，形状同 `breachTypeNames`。
- 推出前的时间：Core Protection / Protection Work and Study 尚未推出（PD-034）。用户按"获保护之日起为 `CORE_PROTECTION`、转入工作 / 学习之日起为 `PROTECTION_WORK_AND_STUDY`"填写片段；现有难民许可（2026-03-02 前申请庇护者，p38 注 14）也按 `CORE_PROTECTION` 自获保护之日起填。引擎按片段起止日计算，见 11.3。

### 11.2 参数（`earnedSettlement2026_11.values`）

| 名称 | 值 | 来源（SRC-001 物理页） |
|---|---|---|
| `protectionPathwayYearsSafeAndLegal` | 5 | p37、p40、p47 |
| `protectionPathwayYearsWorkAndStudy` | 10 | p38、p40、p47 |
| `protectionPathwayYearsCore` | 20 | p38、p40、p47 |
| `illegalEntryAdditionalYears` | 10 | p38、p39、p48 |
| `protectionWorkQualifyingYears` | 3 | p38、p47 |
| `ukrsEnglishLevel` | `'A2'` | p21 注 7–8、p37、p39、p47 |
| `legacySafeAndLegalArrivalsBefore` | `'2027-04-06'` | p26 注 13 |

- 工作者的年收入门槛复用 `earningsThresholdMinimum`（£12,571），来源补 p38、p47。
- 用过 public funds 或有其他 breach 时的 20 年兜底复用 `pathwayYears20`，来源补 p39（"a settlement pathway less than 20 years"）。

### 11.3 规则

保护类路线的 Earned Settlement 栏只运行：强制要求（`ES-CRIMINALITY`、`ES-DEBT`、`ES-ENGLISH-B2`、`ES-KOL`、`ES-ROUTE-GROUP`、`ES-RESIDENCE`）+ `ES-BREACH` + `ES-PUBLIC-FUNDS` + 下面三条新规则（按路线取用）；`ES-EARNINGS-*`、`ES-BRITISH-CONNECTION`、`ES-PUBLIC-SERVICE`、过渡安排规则不运行、不出现在 `rules[]`。非保护类路线不运行 `ES-PROTECTION-PATHWAY` 与 `ES-PROTECTION-CONTRIBUTION`；`ES-ASYLUM-SUPPORT` 自 4.5 起作为强制要求运行（§7）。

| 规则 | 适用 | 判断 |
|---|---|---|
| `ES-PROTECTION-PATHWAY`（新） | 三条保护类路线 | 给出基础年限：Safe and Legal 5、PWS 10、Core Protection 20。截至申请日已发生的成年后 `ILLEGAL_ENTRY`（`article31 !== true`）→ 年限 +10，解释点名 Table 2 对应行（p48）。全部成年后非法入境都 `article31: true` → `UNKNOWN`（PD-032），解释同时给出不适用 Article 31 时的年限与日期。Safe and Legal：`resettlementScheme` 缺省 → `UNKNOWN`；`OTHER_DESIGNATED` → `PASS` + 假设"指定路线清单未公布，按你的申报处理；若为 Community Sponsorship、Mandate Resettlement Scheme 或其前身则属 Legacy Safe and Legal Routes（框架外）"（PD-033）。PWS / Core Protection：`PASS` + 假设"两条路线尚未推出，按所填片段日期计算；推出前已有时间是否及如何计入未定"（PD-029、PD-034、PD-043）。 |
| `ES-PROTECTION-CONTRIBUTION`（新） | 仅 PWS | `sustainedActivity = 'WORK'`：数 PWS 合格期（`ES-RESIDENCE` 的起点）内**完整的** tax year——起点在合格期起点当天或之后、且在申请日所在 tax year 之前结束；起点所在的那个 tax year 不算（除非合格期恰从 4 月 6 日开始），因为年收入无法拆出转入前的部分。年收入 ≥ £12,571 的年数 ≥ 3 → `PASS`；不足但合格期尚未满 10 年（+10）→ `UNKNOWN`（PD-030，解释写"已有 n 年达标，需 3 年"）；已满仍不足 → `FAIL`。观察窗口原文未定义，按"合格期内任意 3 年"建模并在假设里声明（PD-030）。`EDUCATION` / `TRAINING` → `UNKNOWN`（PD-030）；缺省 → `UNKNOWN`（不带 PD）。 |
| `ES-ASYLUM-SUPPORT`（新） | PWS、Core Protection；4.5 起也用于非保护类路线 | `NOT_REQUIRED` / `REPAID` / `ON_PLAN` → `PASS`；`OUTSTANDING` → `FAIL`（任何路线）；缺省 → PWS / Core Protection 为 `UNKNOWN`（不带 PD），其他路线 `PASS`，解释"未申报，按未领取 asylum support 处理"（p8 注 1）。Safe and Legal 不运行（Table 2 未列，PD-068）。 |
| `ES-ENGLISH-B2`（改） | — | `resettlementScheme = 'UK_RESETTLEMENT_SCHEME'` 的 Safe and Legal → A2（`ukrsEnglishLevel`）；其他一律 B2。推导出的 Legacy UKRS → `UNKNOWN`（PD-045）；已有 B2、凭国籍满足或申报豁免的，A2、B2 两种都够 → `PASS`（任务 288）。解释写明适用等级。规则 ID 不变，标题改为等级中性（"定居英语要求（B2；UKRS 难民 A2）"）。 |
| `ES-KOL`（改） | — | UKRS 的 Safe and Legal → `PASS`（当前免考），假设"A2 版考试推出后可能改变"（PD-021）；其他不变。 |
| `ES-PUBLIC-FUNDS`（改） | — | Safe and Legal → `PASS`（豁免，p37、p47）；Core Protection → `PASS`（20 年路径本身不要求，p39）；PWS → 照常评估，用过则只剩 20 年兜底（p39）。弱势群体保障与可不计入的福利未定 → 假设里提 PD-031。 |
| `ES-BREACH`（改） | — | 当前为保护类路线时，`ILLEGAL_ENTRY` 不计入（由 `ES-PROTECTION-PATHWAY` 的 +10 处理）；其他类型的成年后 breach 照常 `FAIL`、进 20 年兜底（p13、p46 "apply to all"；Table 2 未提，新 PD）。非保护类路线不变（成年后非法入境仍 `UNKNOWN` + PD-044 并短路）。 |
| `ES-ROUTE-GROUP`（改） | — | 保护类路线 → `PASS`，解释写明属保护类分组、走 Table 2 路径。UKRS 且连续 `SAFE_AND_LEGAL` 段的起点早于 `legacySafeAndLegalArrivalsBefore` → 推导为 Legacy Safe and Legal Routes，按 `LEGACY_SAFE_AND_LEGAL` 处理：`UNKNOWN`（框架外）+ 短路 `OUTSIDE_FRAMEWORK`，假设提 PD-045；`rules[]` 与其他框架外路线相同。 |
| `ES-RESIDENCE`（改） | — | 保护类路线的合格期 = **同一条**保护类路线的连续片段（原来按"保护类"整体连续）：Core Protection → PWS 在转入日重新起算（p38；p40 Individual B）；当前为 Core Protection 而之前紧接的是 PWS（回切）→ `UNKNOWN`（原文未提，新 PD）。起点仍经 `restartAfterAbsences`。 |

### 11.4 候选路径（§7 的补充）

M = 强制要求；P = `ES-PROTECTION-PATHWAY`；+10 = 成年后非法入境且未声称 Article 31。起点都是 `ES-RESIDENCE` 的合格期起点。只检查截至申请日已发生的非法入境。

| 当前路线 | 候选 | 年限 |
|---|---|---|
| `SAFE_AND_LEGAL` | M + P + `ES-BREACH` | 5（+10） |
| | M + P（有其他 breach 时，p13） | 20（+10） |
| `PROTECTION_WORK_AND_STUDY` | M + P + `ES-BREACH` + `ES-PUBLIC-FUNDS` + `ES-PROTECTION-CONTRIBUTION` + `ES-ASYLUM-SUPPORT` | 10（+10） |
| | M + P + `ES-ASYLUM-SUPPORT`（用过 public funds 或有其他 breach 时，p39） | 20（+10） |
| `CORE_PROTECTION` | M + P + `ES-ASYLUM-SUPPORT` | 20（+10） |

- Article 31 声称时 P 为 `UNKNOWN`，候选年限按基础年限（不加 10）：未满期 → `LIKELY_NOT_ELIGIBLE` 投影到基础年限的日期；满期 → `POTENTIALLY_ELIGIBLE`。加 10 年的读法写在 P 的解释里。
- PWS 只有在 `ES-BREACH` 或 `ES-PUBLIC-FUNDS` 确认为 `FAIL` 时才加入较长候选。若仅贡献不达标，资格和起点尚待澄清（PD-083，SRC-001 p38、p47 Table 2；SRC-038 Answer ¶2），在贡献规则解释中显示。较长候选在它给出的申请日再核对一次（含非法入境加 10 年的，以及因别的条件晚于满期日的）：那天 `ES-PUBLIC-FUNDS`、`ES-BREACH` 都不再是 `FAIL`，而 `ES-PROTECTION-CONTRIBUTION` 是 `FAIL` 的，不给这个日期，原因写在贡献规则解释的开头（SRC-001 p39；任务 297）。持续贡献等其他条件允许在 public funds 退出回看期后重评较短路径的，较长路径只给 `pathwayCompletionDate`，英语或 Life in the UK 今天未达标时也按 §19 处理。
- 20 年兜底路径给出 `earliestDate` 或 `pathwayCompletionDate` 时，若在该日 `ES-PROTECTION-CONTRIBUTION` 因收入漏填为 `UNKNOWN`，`assumptions` 列出漏填的税年，并提示如果补填后到那天只剩持续贡献不达标，所示日期不成立（PD-083）。
- 判定按 §7 的 1–3 条，`routeGroup` 输出 `PROTECTION`。

### 11.5 短路（替换 §7 中关于 `PROTECTION` 与非法入境的部分）

- `IMMIGRATION_BREACH`（成年后非法入境）：只在申请日当天的路线**不是**保护类时触发（非保护类路线维持 PD-044 的"不作结论"，两栏都 `REQUIRES_REGULATED_REVIEW`）。保护类路线上不短路，两栏照常评估。
- `PROTECTION`：取值保留，只在申请日当天是保护类路线上的 `DEPENDANT` 时触发（Chapter 7 与 Table 2 未提难民的 dependant，新 PD）；只影响 Earned Settlement 栏。保护类主申请人不再短路。
- `OUTSIDE_FRAMEWORK`：不变，另含 11.3 推导出的 Legacy UKRS；其短路文案不说"B2 英语要求仍适用"，改为写明框架外一般 B2 与第 7 章 UKRS A2 不一致（PD-045）（4.5）。
- `CRIMINALITY`：不变，优先。

### 11.6 给 3.5（问卷与结果页）

- 当前片段为 `SAFE_AND_LEGAL` 时问 `resettlementScheme`；为 `PROTECTION_WORK_AND_STUDY` 时问 `sustainedActivity`（`WORK` 时收入按 tax year 照常填 `incomeYears`，合格期内的税年都问，见第 24 节）；当前为 PWS 或 Core Protection 时问 `asylumSupportRepayment`；违规里选了 `ILLEGAL_ENTRY` 时问 `article31`。
- "寻求受监管建议"提示：Earned Settlement 栏 `routeGroup === 'PROTECTION'`（或当前片段路线属 `PROTECTION` 分组）时显示，文案由 web 自己的 i18n 提供；引擎另在 `assumptions` 里带一句同义提示。
- `ES-ENGLISH-B2` 的 ID 与标题不变，实际等级（A2 / B2）看解释。

### 11.7 新增 PD

PD-064（PWS → Core Protection 回切）、PD-065（保护类路线上的其他 breach）、PD-066（PWS 用过 public funds 后 20 年的起点）、PD-067（难民的 dependant）、PD-068（Safe and Legal 的 asylum support），见 `docs/pending-details.md` 第六节。

### 11.8 fixtures

`packages/policy-data/fixtures/` 新增 p40 Individual A–D 四个（日期为补充事实，文件头注明）：A（UKRS 2027-06-01 抵达、A2、用过 Universal Credit；2032-06-01 → `LIKELY_ELIGIBLE`、5 年）；B（2027-03-01 Core Protection → 2028-03-01 PWS；2030-01-01 → `LIKELY_NOT_ELIGIBLE`、10 年、2038-03-01）；C（同 B，成年后 2026-08-10 非法入境 → 20 年、2048-03-01）；D（同 C 但一直 Core Protection → 30 年、2057-03-01）。原有 fixture 的状态 / 年限 / 日期不变。

## 12. 现行法律栏：HK BN(O)、Global Talent 与家庭伴侣（Phase 4.2）

把 Hong Kong BN(O) 与 Global Talent 两条路线的**主申请人**纳入现行法律栏（12.1–12.7）；家庭伴侣主申请人见 12.8（范围变更后追加）。只新增可选字段，已有字段与取值不变；`SettlementAssessment` 不加字段。Earned Settlement 栏不变（HK BN(O) 仍 `OUTSIDE_FRAMEWORK` 短路，Global Talent 仍按核心许可 / 高人才评估）。

段号已按 4.1 / 4.4 登记的快照核对：SRC-020 Appendix Hong Kong British National (Overseas)（2026-10-08）、SRC-021 Appendix Global Talent（2026-08-03）、SRC-022 Appendix Settlement Family Life（2026-08-03）、SRC-024 Appendix FM（2026-10-08）、SRC-025 Appendix KoLL（2026-03-26）。

### 12.1 字段

| 字段 | 取值 | 含义 | 何时读取 |
|---|---|---|---|
| `ImmigrationEpisode.globalTalentEndorsement?` | `'RESEARCH_BODY'` \| `'ARTS_COUNCIL_ENGLAND'` \| `'TECH_NATION'` \| `'PRIZE'` | 首次 Global Talent 许可依据的背书 / 奖项（GT 11.1–11.2）。`RESEARCH_BODY` = Royal Society、British Academy、Royal Academy of Engineering 或 UKRI 背书；`ARTS_COUNCIL_ENGLAND` / `TECH_NATION` = 该机构背书（标准看下一字段）；`PRIZE` = Appendix Global Talent: Prestigious Prizes 所列奖项 | 申请日当天的 `GLOBAL_TALENT` + `MAIN` 片段 |
| `ImmigrationEpisode.globalTalentCriteria?` | `'EXCEPTIONAL_TALENT'` \| `'EXCEPTIONAL_PROMISE'` | Arts Council England / Tech Nation 背书所依据的标准（GT 11.1(b)、GT 11.2） | 同上，且 `globalTalentEndorsement` 为 `ARTS_COUNCIL_ENGLAND` 或 `TECH_NATION` |

- 缺省 = 用户没提供：`CL-GT-RESIDENCE` 输出不带 PD 的 `UNKNOWN`。背书机构不是 GT 11 点名的六个机构之一时，用户留空（同样 `UNKNOWN`，解释列出 GT 11 点名的机构）。
- HK BN(O) 不加字段：BN(O) Status Holder、BN(O) Adult Child 与 BN(O) Household Child（HK 15.1–15.3）等的定居条款是同一组（HK 55.1–HK 64.2），合格期都是 HK 62.1(b)；本任务只建模 `MAIN`。

### 12.2 参数（`currentLaw2026_11.values`，规则 commit 时加）

| 名称 | 值 | 来源（预期段号） |
|---|---|---|
| `hongKongBnoQualifyingYears` | 5 | SRC-020 HK 62.1(b) |
| `hongKongBnoSettlementEnglish` | `'B1'` | SRC-020 HK 60.1；SRC-007 EM 5.60（列出升 B2 的 14 个 Appendix，不含 Appendix Hong Kong BN(O)） |
| `globalTalentQualifyingYearsShort` | 3 | SRC-021 GT 11.1 |
| `globalTalentQualifyingYearsLong` | 5 | SRC-021 GT 11.2 |
| `globalTalentSettlementEnglishBefore` | `'B1'` | SRC-021 GT 13.1(a) |
| `globalTalentSettlementEnglish` | `{ cefrLevel: 'B2', applicationsFrom: '2027-03-26' }` | SRC-021 GT 13.1(b)；SRC-007 EM 5.60 |

HK BN(O) 的英语只有一个等级（HK 60.1 没有按申请日分段），所以是标量，不用"等级 + 生效日"的形状。

### 12.3 规则

| 规则 | 适用 | 判断 |
|---|---|---|
| `CL-SCOPE`（改） | — | 申请日当天的 episode 为 `HONG_KONG_BNO` + `MAIN` 或 `GLOBAL_TALENT` + `MAIN` → `PASS`，解释写明按哪条 Appendix 与 Appendix Long Residence 评估。两条路线的 `DEPENDANT` → `UNKNOWN`（不带 PD），解释"现行法律栏只建模该路线的主申请人"；其余不变。来源补 HK 62.1、GT 11.1。 |
| `CL-HKBNO-RESIDENCE-5Y`（新） | 当前 `HONG_KONG_BNO` + `MAIN` | 起点 = 申请日所在的连续 `HONG_KONG_BNO` 段（任意 `role`）的起点，经 `restartAfterAbsences`（CR 3.1，HK 63.1）。起点 + 5 ≤ 申请日 → `PASS`；否则 `FAIL`，解释写到期日（写法同 `CL-SW-RESIDENCE-5Y`）。HK 62.1(b) 允许合并"可定居路线"（a route under which a person can settle）的时间，本工具只计 BN(O) 段：紧接该段之前有其他路线的许可时，加假设"此前 X 的时间若属可定居路线也可计入，实际日期可能更早"（新 PD）。HK 62.1(a)（最近一次许可为 BN(O)）由 `CL-SCOPE` 保证。 |
| `CL-GT-RESIDENCE`（新） | 当前 `GLOBAL_TALENT` + `MAIN` | 年限：`RESEARCH_BODY`、`PRIZE`、(`ARTS_COUNCIL_ENGLAND` \| `TECH_NATION`) + `EXCEPTIONAL_TALENT` → 3（GT 11.1(a)–(c)）；(`ARTS_COUNCIL_ENGLAND` \| `TECH_NATION`) + `EXCEPTIONAL_PROMISE` → 5（GT 11.2）；`globalTalentEndorsement` 缺省，或为 ACE / Tech Nation 而 `globalTalentCriteria` 缺省 → `UNKNOWN`（不带 PD）。起点 = 申请日所在的、由 GT 11.3 路线的 `MAIN` 许可任意组合构成的连续段起点，经 `restartAfterAbsences`（CR 3.1，GT 12.1）。GT 11.3 的列表与 SW 21.2 相同（Global Talent、Innovator Founder、Skilled Worker、T2 Minister of Religion、International Sportsperson、Scale-up、Tier 1（Graduate Entrepreneur 除外）、Representative of an Overseas Business），复用 `SW_QUALIFYING_ROUTES`。满期 → `PASS`，未满 → `FAIL` 写到期日。GT 10.1（背书未被撤回）与 GT 10.2（上一段许可期间在背书领域有收入）不建模，按满足处理并写进假设。 |
| `CL-ENGLISH`（改） | — | 当前 HK BN(O) 主申请人 → 一律 B1（HK 60.1），解释注明 HC 1691 的 B2 不覆盖该 Appendix（EM 5.60）；当前 Global Talent 主申请人 → 申请日 < 2027-03-26 为 B1（GT 13.1(a)），此后 B2（GT 13.1(b)）。豁免与其余路线不变。来源补 HK 60.1、GT 13.1、EM 5.60。 |
| `CL-KOL`（改） | — | 判断不变（HK 61.1、GT 14.1 都引 Appendix KOL UK）；来源补这两段，解释写明按哪条 Appendix。 |

### 12.4 候选路径（§7 现行法律部分的补充）

| 当前 | 候选 | 年限 | 起点 |
|---|---|---|---|
| `HONG_KONG_BNO` + `MAIN` | `CL-ENGLISH` + `CL-KOL` | 5 | `CL-HKBNO-RESIDENCE-5Y` 的起点 |
| `GLOBAL_TALENT` + `MAIN` | `CL-GT-RESIDENCE` + `CL-ENGLISH` + `CL-KOL` | 3 或 5（按 12.3）；`CL-GT-RESIDENCE` 为 `UNKNOWN` 时不给起点 | `CL-GT-RESIDENCE` 的起点 |
| 两者 | Long Residence 10 年候选照常并列 | 10 | 不变 |

- `CL-HKBNO-RESIDENCE-5Y` 与 `CL-SW-RESIDENCE-5Y` 一样只用于展示，年限由起点计算。`CL-GT-RESIDENCE` 只在 `UNKNOWN`（背书未填）时进候选，让结论落到 `INSUFFICIENT_INFORMATION`（§7 判定第 2 条：起点未知且 `UNKNOWN` 不带 PD；别的路线有日期的，先给那个日期，见第 23 节"主日期用哪一天"第 4 条），不按 3 年或 5 年猜；年限已知时与其他居留规则一样只用于展示（否则未满期的 `FAIL` 会让候选失败、无法投影到期日）。
- 判定（§7 的 1–3 条）不变：满期且英语、KOL 都 `PASS` → `LIKELY_ELIGIBLE`；未满期 → `LIKELY_NOT_ELIGIBLE` 投影到期日。
- 聚合里"投影日期在 2027-03-26 之后、届时须 B2"的假设只对 Skilled Worker、Global Talent 与 Long Residence 加；HK BN(O) 5 年路径不加（HK 60.1 没有 B2）。
- `clBaseAssumption` 的建模范围说明补上 HK BN(O) 与 Global Talent 的主申请人。

### 12.5 不建模（登记 `docs/pending-details.md` 新一节"现行法律栏扩展（任务 4.2）"）

- 两条路线的 dependant（HK 57、HK 59 的子女与 adult dependant relative；GT 25–GT 34 的伴侣 5 年与子女）：`CL-SCOPE` `UNKNOWN`，见 12.3。
- HK 62.1(b) 中 BN(O) 以外"可定居路线"的时间（含 BN(O) concession 下的 Leave Outside the Rules）：只计 BN(O) 段，见 12.3。任务 285 起计入，见 §23。
- GT 10.1 / GT 10.2：按满足处理，见 12.3。
- HC 1691 不覆盖 HK BN(O)：已由 EM 5.60 确认，不是 PD；写在 `CL-ENGLISH` 的解释与参数来源里。

### 12.6 给 4.6（问卷）

- 当前片段为 `GLOBAL_TALENT` + `MAIN` 时问 `globalTalentEndorsement`；选了 `ARTS_COUNCIL_ENGLAND` 或 `TECH_NATION` 时再问 `globalTalentCriteria`。背书机构不在这四项里时提示留空。
- HK BN(O) 不新增问题。

### 12.7 fixtures

`packages/policy-data/fixtures/` 新增两个自拟 fixture（文件头注明事实依据为规则条款，不是官方案例）：`cl-hkbno-five-years.ts`（2021-02-01 起持 `HONG_KONG_BNO` 主申请人许可，申请日 2026-02-01 → 现行法律栏 `LIKELY_ELIGIBLE`、5 年；Earned Settlement 栏 `OUTSIDE_FRAMEWORK` 短路）；`cl-global-talent-three-years.ts`（`ARTS_COUNCIL_ENGLAND` + `EXCEPTIONAL_TALENT`，3 年到期当天 → `LIKELY_ELIGIBLE`、3 年；Earned Settlement 栏照常）。原有 fixture 的状态 / 年限 / 日期不变。

### 12.8 家庭伴侣主申请人（范围变更后追加）

**来源结构**（与任务书的假定不同，需先定来源）：Appendix Settlement Family Life（SRC-022，gov.uk 现行版 2026-08-03）**只有 10 年路线**（SETF 1–SETF 17），且没有财务要求。**5 年路线在 Appendix FM**：合格期 E-ILRP.1.3（"5 years (60 months)"）、伴侣身份 E-LTRP.1.2、财务 E-LTRP.3.1–3.8（经 E-ILRP.1.3(1A) 适用于定居）、英语与 KOL 经 E-ILRP.1.6 引 **Appendix KoLL**（KoLL 2.2 的 B1 / B2 按 2027-03-26 分段，HC 1691 EM 5.60 列有 Appendix KoLL）。Appendix FM 与 Appendix KoLL 已在 4.4 登记为 SRC-024 / SRC-025（SRC-015 是 Appendix KOL UK，不是 KoLL）。**分两步**：10 年路线（SRC-022）随 HK BN(O) 与 Global Talent 一起写；5 年路线与 `CL-FAMILY-FINANCIAL` 在 4.4 登记 SRC-024（Appendix FM）与 SRC-025（Appendix KoLL）后写（已完成）。5 年路线的连续居住：Appendix FM 不引用 Appendix Continuous Residence，所以**不**经 `restartAfterAbsences`，填了缺席时写假设（PD-070）；下表 `CL-FAMILY-RESIDENCE` 中"两者都经 `restartAfterAbsences`"只适用于 10 年路线。

#### 字段

| 字段 | 取值 | 含义 | 何时读取 |
|---|---|---|---|
| `ImmigrationEpisode.familyPermission?` | `'PARTNER_FIVE_YEAR'` \| `'PARTNER_TEN_YEAR'` \| `'PARENT'` | Appendix FM 许可的类型：5 年路线伴侣（D-ECP.1.1 / D-LTRP.1.1）、10 年路线伴侣、parent of a child | 申请日当天的 `FAMILY_PARTNER_OR_PARENT` + `MAIN` 片段 |

- 用一个字段同时区分"伴侣 / 父母"和"5 年 / 10 年"，不从 `relationships` 推断是伴侣还是父母：父母路线的申请人也可能有 `PARTNER` 关系。
- 缺省 → `CL-FAMILY-RESIDENCE` 为不带 PD 的 `UNKNOWN`（结论"信息不足"，别的路线有日期的除外，见第 23 节"主日期用哪一天"第 4 条）。`PARENT` → `CL-SCOPE` 为 `UNKNOWN`，解释写"父母路线未建模"（Long Residence 已满 10 年时照常 `PASS`）。
- 复用现有字段：伴侣身份用 `relationships` 里 `type = 'PARTNER'` 的 `otherPartyStatus`；收入用 `incomeYears` 的 `earnings` + `partnerEarnings`；子女数用 `relationships` 里 `type = 'CHILD'` 且 `otherPartyStatus = 'OTHER'` 的条数（E-LTRP.3.7 的"child"不含 British citizen 与 settled）。

#### 参数（`currentLaw2026_11.values`）

| 名称 | 值 | 来源（预期段号） |
|---|---|---|
| `familyPartnerQualifyingYearsFive` | 5 | SRC-024 E-ILRP.1.3 |
| `familyPartnerQualifyingYearsTen` | 10 | SRC-022 SETF 3.1 |
| `familyPartnerMinimumIncome` | 29,000 | SRC-024 E-LTRP.3.1(a)、E-LTRP.3.8 |
| `familyPartnerTransitionalBefore` | `'2024-04-11'` | SRC-024 E-LTRP.3.5 |
| `familyPartnerTransitionalIncome` | 18,600 | SRC-024 E-LTRP.3.7(a)(i) |
| `familyPartnerTransitionalFirstChild` | 3,800 | SRC-024 E-LTRP.3.7(a)(ii) |
| `familyPartnerTransitionalAdditionalChild` | 2,400 | SRC-024 E-LTRP.3.7(a)(iii) |
| `familyPartnerSettlementEnglishBefore` | `'B1'` | SRC-022 SETF 5.1(a)；SRC-025 KoLL 2.2(b)–(c) |
| `familyPartnerSettlementEnglish` | `{ cefrLevel: 'B2', applicationsFrom: '2027-03-26' }` | SRC-022 SETF 5.1(b)；SRC-025 KoLL 2.2(b)–(c)；SRC-007 EM 5.60 |

#### 规则

| 规则 | 适用 | 判断 |
|---|---|---|
| `CL-SCOPE`（改） | — | 当前 `FAMILY_PARTNER_OR_PARENT` + `MAIN` 且 `familyPermission` 不是 `PARENT` → `PASS`（缺省也进入，由下一条给 `UNKNOWN`）；`PARENT` → `UNKNOWN`（见上）；该路线的 `DEPENDANT` → `UNKNOWN`，同 12.3。 |
| `CL-FAMILY-RESIDENCE`（新） | 当前 `FAMILY_PARTNER_OR_PARENT` + `MAIN` | `PARTNER_FIVE_YEAR`：起点 = 申请日所在的连续 `FAMILY_PARTNER_OR_PARENT` + `MAIN` 段起点，满 5 年（E-ILRP.1.3）；fiancé(e) 时间不计（E-ILRP.1.3(2)，本工具无此取值）、同一伴侣（E-ILRP.1.4）按满足假设。`PARTNER_TEN_YEAR`：起点 = 由 `FAMILY_PARTNER_OR_PARENT`（任意 `role`，SETF 3.1(a)(d)）与 `FAMILY_AND_PRIVATE_LIFE`（SETF 3.1(c)）组成的连续段起点，满 10 年；SETF 3.1(e) 的 Article 8 Leave Outside the Rules 无法区分，不计；SETF 3.2（合并其他可定居路线）不建模，紧接之前有其他路线时加假设（与 HK 62.1(b) 同一个新 PD）。两者都经 `restartAfterAbsences`（CR 3.1；SETF 4.1）。满期 `PASS`，未满 `FAIL` 写到期日；`familyPermission` 缺省 → `UNKNOWN`（不带 PD）。片段内各段按与当前片段同一类许可假设。 |
| `CL-FAMILY-RELATIONSHIP`（新） | 同上 | `relationships` 里有 `PARTNER` 且 `otherPartyStatus` 为 `BRITISH_CITIZEN` 或 `SETTLED` → `PASS`（E-LTRP.1.2(a)(b)；SETF 7.1(a)(b)）；为 `OTHER` → `UNKNOWN`（不带 PD；10 年路线另有 SETF 7.1(c)"同时申请定居"，5 年路线 E-LTRP.1.2(c)–(f) 在定居阶段不能用）；没有 `PARTNER` → `UNKNOWN`（不带 PD）。关系真实且持续（Appendix Relationship with Partner、SETF 7.3 的 1 年）按满足假设。 |
| `CL-FAMILY-FINANCIAL`（新） | 当前为 `PARTNER_FIVE_YEAR` | 门槛：按同一伴侣首次成功申请的递交日判断，早于 2024-04-11 → 过渡门槛 £18,600 + 首个子女 £3,800 + 其后每个 £2,400，最高 £29,000（E-LTRP.3.5–3.8）；否则 £29,000（E-LTRP.3.1(a)）。收入 = 申请日前最近一个完整 tax year（`taxYearsBefore(simulationDate, 1)`）的 `earnings` + `partnerEarnings`（E-LTRP.3.2(a)(b)）。≥ 门槛 → `PASS`；< 门槛 → `FAIL`；该年 `earnings` 与 `partnerEarnings` 都缺 → `UNKNOWN`（不带 PD）。储蓄（E-LTRP.3.1(b)）、E-LTRP.3.3（伴侣领特定福利）、Appendix FM-SE 证据规则不建模，写进假设；问卷以最早一段已申报的五年伴侣许可生效日近似首次成功申请的递交日，假设为同一伴侣。许可空档可以重置居留起点，财务过渡资格仍按原申请历史判断。10 年路线不运行（SETF 没有财务要求）。 |
| `CL-ENGLISH`（改） | — | 当前家庭伴侣 → 申请日 < 2027-03-26 为 B1，此后 B2（SETF 5.1；5 年路线 KoLL 2.2）。 |
| `CL-KOL`（改） | — | 判断不变；来源补 SETF 6.1（Appendix KOL UK）与 KoLL 2.3（5 年路线）。 |

#### 候选路径

| `familyPermission` | 候选 | 年限 | 起点 |
|---|---|---|---|
| `PARTNER_FIVE_YEAR` | `CL-FAMILY-RESIDENCE` + `CL-FAMILY-RELATIONSHIP` + `CL-FAMILY-FINANCIAL` + `CL-ENGLISH` + `CL-KOL` | 5 | `CL-FAMILY-RESIDENCE` 的起点 |
| `PARTNER_TEN_YEAR` | `CL-FAMILY-RESIDENCE` + `CL-FAMILY-RELATIONSHIP` + `CL-ENGLISH` + `CL-KOL` | 10 | 同上 |
| 缺省 | `CL-FAMILY-RESIDENCE`（`UNKNOWN`） | —（不给起点） | — |
| 都有 | Long Residence 10 年候选照常并列 | 10 | 不变 |

- `CL-FAMILY-RESIDENCE` 进候选，理由同 `CL-GT-RESIDENCE`（12.4）。"投影到 2027-03-26 后须 B2"的假设对家庭伴侣也加。
- 新 PD（登记到"现行法律栏扩展（任务 4.2）"）：HK 62.1(b) / SETF 3.2 的"可定居路线"合并（同一条）；家庭伴侣的储蓄与 E-LTRP.3.3 不建模属引擎假设，不另设 PD。

#### fixture 与给 4.6

- `cl-family-partner-five-years.ts`：`PARTNER_FIVE_YEAR`，伴侣 `BRITISH_CITIZEN`，2021-03-01 起，申请日 2026-03-01（5 年到期当天）；连续段起点早于 2024-04-11 → 过渡门槛 £18,600（无子女），上一 tax year 合并收入达标；英语 B1、KOL 已过 → `LIKELY_ELIGIBLE`、5 年。Earned Settlement 栏照常。随第二步（SRC-024 合并后）加入；第一步用单测覆盖 10 年路线。
- 问卷：当前片段为 `FAMILY_PARTNER_OR_PARENT` + `MAIN` 时问 `familyPermission`；伴侣路线时提示填写伴侣身份（`relationships`）与上一 tax year 的本人及伴侣收入。

## 13. 规则集版本化（Phase 4.8）

把 `docs/versioning.md` §4 里需要代码支撑的部分定下来：Statement of Changes 落地时只需"加一个规则集 + 参数文件 + 规则差异"。本任务**不新增真实规则集、参数或规则**，机制用测试内的合成规则集证明；现有两栏的输出与 `bilingual` 快照不变。

### 13.1 字段

| 位置 | 字段 | 取值 / 含义 |
|---|---|---|
| `policy-data` `types.ts` | `RULE_SET_IDS`（新，常量） | `['current-law-2026-11', 'earned-settlement-2026-11'] as const`，按加入顺序。**加一个规则集 = 在这里加一项**。 |
| | `RuleSetId`（改） | 由 `RULE_SET_IDS` 推导（`(typeof RULE_SET_IDS)[number]`），不再手写联合类型；定义只在这一处。 |
| | `ParameterSet.basedOn?: RuleSetId`（新） | 本参数文件的值与来源沿用自哪个版本，只作文档用途，引擎不读。 |
| `engine` `types.ts` | `RuleSet.effectiveFrom`（改） | `RuleSet` 改为按 `status` 区分的联合：`IN_FORCE_FUTURE_VERSION`（已提交、未生效）时**必填**，为生效日；`CURRENT_LAW` / `ANNOUNCED_NOT_IN_FORCE` 时不能填（`never`）。`evaluate` 不读它，哪两栏显示由 web 决定（13.5）。`effectiveTo` / `supersedes` 不变（仍未使用）。 |
| | `RuleSetRegistry`（新） | `{ ruleSets: Record<RuleSetId, RuleSet>; rules: Record<RuleSetId, Rule[]> }`：`evaluate` 评估的规则集与各自的规则，键相同。 |

### 13.2 注册方式

- `RULE_SET_IDS` 是唯一入口；下面三张表都是 `Record<RuleSetId, …>`，加了 ID 而漏了哪张，typecheck 会报错：
  - `RULE_SETS`（engine，`evaluate.ts`）：规则集元数据，web 用它列栏与徽章。
  - `RULES`（engine，`rules/index.ts`）：各规则集的规则，按执行顺序。
  - `PARAMETERS`（policy-data，新）：`Record<RuleSetId, ParameterSet>`，各规则集的参数文件；web 用它取各栏的 `asOf`（13.5）。规则仍直接 import 本版本的参数文件，不经 `PARAMETERS`（13.4）。
- 聚合按 `RuleSet.kind` 选：`LAW` 按现行法律栏的候选路径（§7、§12），`ANNOUNCED` 按 Earned Settlement（§7、§11）；规则取 `registry.rules[id]`，不再写死 ID。短路时 `PROTECTION` / `OUTSIDE_FRAMEWORK` 只停 `kind: 'ANNOUNCED'` 的栏（原来写死 `earned-settlement-2026-11`），`CRIMINALITY` / `IMMIGRATION_BREACH` 停所有栏。新版本若改了候选路径或短路，在它自己的契约小节里写，不在本节预留。
- `SimulationResult.policyAsOf` 不变（仍为 `earnedSettlement2026_11.asOf`），web 的显示用 13.5 的算法。

### 13.3 测试注入：`evaluate(request, registry?)`

- 签名改为 `evaluate(request: SimulationRequest, registry: RuleSetRegistry = { ruleSets: RULE_SETS, rules: RULES })`。现有调用不传第二个参数，行为不变；`request.ruleSetIds` 缺省时取 `registry.ruleSets` 的全部键，给了时照常过滤；主申请人的递归评估传同一个 `registry`。
- 合成规则集只在测试里构造：ID 写成 `'current-law-test-future' as RuleSetId`（类型上借用，生产代码与 `RULE_SET_IDS` 不出现它），`registry = { ruleSets: { ...RULE_SETS, [id]: … }, rules: { ...RULES, [id]: … } }`。
- 不选"可替换的模块级 `RULES`"或 `vi.mock`：显式参数最直接，测试里能在同一个用例中对比"不传 / 传合成 registry"两次结果。

### 13.4 同一规则挂到多个规则集：`withRuleSet(rule, ruleSetId)`

- `rule.ts` 新增 `withRuleSet(rule: Rule, ruleSetId: RuleSetId): Rule`，返回 `meta.ruleSetId` 换成新 ID、`evaluate`（即 check）不变的规则；`defineRule` 不变。沿用的规则用它注册到新规则集，不复制代码；语义变了的规则在新规则集下另写新版本，旧版本不动（`docs/versioning.md` §4.3）。
- **参数按规则集注入：等真实版本出现再做（同意任务书的倾向）**。理由：
  1. 没有第二个参数文件，无法测出"同一 check 在不同版本下取到不同值"是对的。
  2. 现有规则在模块顶层 import `currentLaw2026_11 as cl` / `earnedSettlement2026_11 as es`，引用约数百处。现在改成从 `ctx` 取值，是一次全量重写，却换不来可验证的收益。
  3. 12 月的 Statement of Changes 是改数字、改段号还是改结构，现在不知道。若主要是新段落与新条件，规则本来就要新写，注入用处有限。
- 代价：在注入做出来之前，`withRuleSet` 沿用的规则读的仍是 2026-11 的参数。所以新版本里**只要有数字变化的规则，都要另写**，或在那时先做注入。
- 届时的改法（只记在这里，不实现）：`RuleContext` 加 `values`，由 `evaluate` 按 `PARAMETERS[id]` 填入；规则把 `cl.values.x` 机械替换为 `ctx.values.x`；两个参数文件的值类型须一致（`basedOn` 展开保证同形）。范围：`packages/engine/src/rules/**` 与 `aggregate.ts`，快照应不变。

### 13.5 参数文件的"沿用"写法

```ts
export const currentLaw2027_01 = {
  ruleSetId: 'current-law-2027-01',
  basedOn: 'current-law-2026-11',
  asOf: '2027-01-05',
  values: {
    ...currentLaw2026_11.values,          // 沿用：值与 SRC 定位不变
    skilledWorkerSettlementSalaryRowA: {  // 覆盖：新值 + 新 SRC 定位
      value: /* 新 Statement of Changes 的值 */,
      sources: [{ srcId: 'SRC-0xx', locator: 'SW 24.3' }],
    },
  },
} satisfies ParameterSet;
```

- 前提：`'current-law-2027-01'` 已加进 `RULE_SET_IDS`。`satisfies ParameterSet` 下逐项覆盖仍保留各值的具体类型。沿用的值不必逐项写"沿用"注释，`basedOn` 说明来源版本（`docs/versioning.md` §4.2 按此改）。

### 13.6 给 astra（web 部分，另做）

- **两栏选择**（`apps/web/lib/policy.ts`，按 `RULE_SET_IDS` 顺序遍历 `RULE_SETS`）：
  - 左栏：`kind: 'LAW'` 且 `status: 'CURRENT_LAW'` 的那个。
  - 右栏：有 `status: 'IN_FORCE_FUTURE_VERSION'` 时取它；有多个时取 `effectiveFrom` 最早的。没有时取 `kind: 'ANNOUNCED'` 中最后加入的（`RULE_SET_IDS` 里靠后）。
  - 评估时 `ruleSetIds` 只传这两个。
- **徽章文案键**：保留 `policy.<status>`；新增 `policy.IN_FORCE_FUTURE_VERSION.effectiveFrom`，用于 `IN_FORCE_FUTURE_VERSION` 栏，按 web 现有插值写法带日期。
  - 中文："已立法，{date} 起生效"
  - 英文："Laid, in force from {date}"
- **`policyAsOf`**：所显示两栏 `PARAMETERS[id].asOf` 的较晚者。
- **/policy**：列出 `RULE_SET_IDS` 的全部规则集（含未显示的），写明状态、生效日（若有）与来源。

### 13.7 测试（合成规则集）

`packages/engine/test/versioning.test.ts`：

- 合成规则集 `current-law-test-future`：复用 `RULES['current-law-2026-11']` 的全部规则（经 `withRuleSet`），`kind: 'LAW'`、`status: 'IN_FORCE_FUTURE_VERSION'`、`effectiveFrom: '2027-01-01'`。
- 对每个 fixture：
  - 传合成 registry 时出三栏；
  - 现有两栏与不传 registry 时逐字节相同；
  - 合成栏与 `current-law-2026-11` 栏相同（同一组规则与参数）。
- `ruleSetIds: [合成 ID]` 只出这一栏。
- 合成规则的 `meta.ruleSetId` 都是合成 ID，原规则不变。
- 所有 fixture 的 `expected.ruleSetId` 都在 `RULE_SET_IDS` 里，且没有合成 ID。
- `RULE_SETS`、`RULES`、`PARAMETERS` 的键都等于 `RULE_SET_IDS`，`PARAMETERS[id].ruleSetId === id`。
- `bilingual` 快照不变（合成规则集只在测试里）。

## 14. 现行法律栏扩展二：难民、UK Ancestry、Innovator Founder 与 Private Life（Phase 5.2）

把四类**主申请人**纳入现行法律栏。只新增可选字段，已有字段与取值不变；`Route`、`SettlementAssessment` 不改。Earned Settlement 栏不变。这些路线的 dependant 留给 5.4（`CL-SCOPE` `UNKNOWN`，同 12.3）。

来源：SRC-023 Appendix Settlement Protection（2026-04-08，已登记）；SRC-026 Appendix UK Ancestry（2026-08-03）、SRC-027 Appendix Innovator Founder（2026-08-03）、SRC-028 Appendix Private Life（2026-10-08）由 5.1 登记。下表段号按 5.1 取得的快照核对；SRC-026–028 合并前只写难民。

### 14.1 字段

| 字段 | 取值 | 含义 | 何时读取 |
|---|---|---|---|
| `PersonTimeline.protectionStatusRevoked?` | `boolean` | refugee status 或 humanitarian protection 已被撤销（revoked）或本人放弃（renounced）（STP 4.1）。缺省 = 未撤销、未放弃 | 申请日当天为保护类路线（14.3）+ `MAIN` |
| `ImmigrationEpisode.innovatorSettlementCriteria?` | `('INVESTMENT' \| 'CUSTOMERS' \| 'RESEARCH_AND_IP' \| 'REVENUE' \| 'EXPORT_REVENUE' \| 'JOBS' \| 'JOBS_WITH_SALARY')[]` | 业务已满足的 INNF 17.1(f)(i)–(vii) 各项（定居背书须至少两项）；`[]` = 一项都没满足；缺省 = 未提供 | 申请日当天的 `INNOVATOR_FOUNDER` + `MAIN` 片段 |
| `ImmigrationEpisode.privateLifeRoute?` | `'CHILD'` \| `'YOUNG_ADULT'` \| `'ADULT'` | Appendix Private Life 许可的依据：`CHILD` = 作为儿童获批（PL 3.1：未满 18 岁、连续居住 7 年；或首次获批时未满 18 岁，PL 10.1）；`YOUNG_ADULT` = 18–24 岁、未满 18 岁入境且半生在英国（PL 4.1）；`ADULT` = 其余（PL 5.1：连续居住超过 20 年或融入有"very significant obstacles"） | 申请日当天的 `FAMILY_AND_PRIVATE_LIFE` + `MAIN` 片段 |

- `protectionStatusRevoked` 缺省按"仍持有"处理（写进假设），不输出 `UNKNOWN`：撤销 / 放弃是少数情形，问卷可以只在用户主动勾选时填。
- `innovatorSettlementCriteria` 缺省 → `CL-INNOVATOR-ENDORSEMENT` 为不带 PD 的 `UNKNOWN`。同一项不能算两次（INNF 17.2），数组按去重计数。
- `privateLifeRoute` 缺省 → `CL-PRIVATE-LIFE-RESIDENCE` 为不带 PD 的 `UNKNOWN`（结论"信息不足"，别的路线有日期的除外，见第 23 节"主日期用哪一天"第 4 条）。路线枚举沿用 `FAMILY_AND_PRIVATE_LIFE`（web 的"家庭与私人生活"），与 Appendix FM 的 `FAMILY_PARTNER_OR_PARENT` 区分。
- UK Ancestry 不加字段：UKA 12.1 要求定居时"仍满足"UKA 4.1–6.1（祖父母生于英国、自给自足、能工作并打算工作），UKA 10.3 要求申请日为 Commonwealth citizen，都按满足处理、写进假设。
- 给 5.5（问卷）的 INNF 17.1(f) 各项原文要点（数字均出自该段）：(i) 至少 £50,000 投入业务并已用于推进业务；(ii) 最近 3 年客户数至少翻倍，且高于同类英国企业的平均客户数；(iii) 有显著研发活动并已在英国申请知识产权保护；(iv) 最近一个完整会计年度年总营收至少 £1,000,000；(v) 最近一个完整会计年度年总营收至少 £500,000，其中至少 £100,000 来自出口；(vi) 为 settled workers 创造至少 10 个全职等效岗位；(vii) 为 settled workers 创造至少 5 个全职等效岗位、平均年薪至少 £25,000。

### 14.2 参数（`currentLaw2026_11.values`，规则 commit 时加）

| 名称 | 值 | 来源 |
|---|---|---|
| `protectionQualifyingYears` | 5 | SRC-023 STP 3.1 |
| `ukAncestryQualifyingYears` | 5 | SRC-026 UKA 13.1 |
| `ukAncestrySettlementEnglishBefore` | `'B1'` | SRC-026 UKA 15.1(a) |
| `ukAncestrySettlementEnglish` | `{ cefrLevel: 'B2', applicationsFrom: '2027-03-26' }` | SRC-026 UKA 15.1(b)；SRC-007 EM 5.60 |
| `innovatorFounderQualifyingYears` | 3 | SRC-027 INNF 18.1 |
| `innovatorFounderSettlementCriteriaMinimum` | 2 | SRC-027 INNF 17.1(f) |
| `privateLifeQualifyingYearsFive` | 5 | SRC-028 PL 14.1 |
| `privateLifeQualifyingYearsTen` | 10 | SRC-028 PL 14.2(a) |
| `privateLifeSettlementEnglishBefore` | `'B1'` | SRC-028 PL 16.1(a) |
| `privateLifeSettlementEnglish` | `{ cefrLevel: 'B2', applicationsFrom: '2027-03-26' }` | SRC-028 PL 16.1(b)；SRC-007 EM 5.60 |

- INNF 17.1(f) 各项的金额与岗位数只出现在问卷文案与规则解释所引的段号里，引擎不按金额判断（用户自报满足哪几项），所以不设参数。
- 难民与 Innovator Founder 主申请人没有定居英语参数：STP 未列英语要求；Appendix Innovator Founder 的定居段（INNF 15–21）只有 KOL（INNF 20.1），英语只在首次许可（INNF 11.1，B2）与 dependant 定居（INNF 39.1，HC 1691 改为 B1 / B2 分段，EM 5.60 列入的正是这一段）出现。

### 14.3 规则

"保护类路线" = `CORE_PROTECTION`、`PROTECTION_WORK_AND_STUDY`、`SAFE_AND_LEGAL`（含 11.3 推导出的 Legacy UKRS）、`LEGACY_SAFE_AND_LEGAL`：现行法律下都是 refugee status 或 humanitarian protection 的许可（11.1 让现有难民自获保护之日起填 `CORE_PROTECTION`），不区分 Earned Settlement 的三条路线。

| 规则 | 适用 | 判断 |
|---|---|---|
| `CL-SCOPE`（改） | — | 申请日当天为保护类路线 + `MAIN`、`UK_ANCESTRY` + `MAIN`、`INNOVATOR_FOUNDER` + `MAIN`、`FAMILY_AND_PRIVATE_LIFE` + `MAIN`（`privateLifeRoute` 缺省也进入）→ `PASS`，解释写明按哪条 Appendix 与 Appendix Long Residence 评估。这些路线的 `DEPENDANT` → `UNKNOWN`（不带 PD），同 12.3。来源补 STP 1.3、UKA 13.1、INNF 18.1、PL 14.1。 |
| `CL-PROTECTION-RESIDENCE-5Y`（新） | 当前保护类路线 + `MAIN` | 起点 = 申请日所在的、由保护类路线 `MAIN` 片段任意组合构成的连续段起点；STP 3.1 未引用 Appendix Continuous Residence，**不**经 `restartAfterAbsences`，填了缺席时写假设（新 PD）。起点 + 5 ≤ 申请日 → `PASS`；否则 `FAIL` 写到期日。只用于展示（同 `CL-HKBNO-RESIDENCE-5Y`）。假设：STP 1.3 按申请庇护日期列明许可类别（2022-06-28 前：refugee 或 humanitarian protection；此后：refugee permission to stay），本工具不区分 refugee 与 humanitarian protection，按持有所列许可处理；2022-06-28 及以后申请庇护而获 humanitarian protection 者 STP 1.3(b) 未列（新 PD）。 |
| `CL-PROTECTION-STATUS`（新） | 同上 | `protectionStatusRevoked === true` → `FAIL`（STP 4.1）；否则 `PASS`，假设"未申报撤销或放弃，按仍持有保护身份处理；STP 4.2 的 safe return review 会核查个人情况与原籍国状况是否已变化，结果无法预判"。两种情况都加假设"不满足定居要求但仍有权受保护时，会再获至少 30 个月保护许可（STP 5.2）"。 |
| `CL-ANCESTRY-RESIDENCE-5Y`（新） | 当前 `UK_ANCESTRY` + `MAIN` | 起点 = 申请日所在的连续 `UK_ANCESTRY` + `MAIN` 段起点（UKA 13.1 "as a person with UK Ancestry"），经 `restartAfterAbsences`（UKA 14.1）。满 5 年 `PASS`，未满 `FAIL` 写到期日；只用于展示。假设：UKA 12.1、UKA 10.3（见 14.1）。 |
| `CL-INNOVATOR-RESIDENCE-3Y`（新） | 当前 `INNOVATOR_FOUNDER` + `MAIN` | 起点 = 申请日所在的连续 `INNOVATOR_FOUNDER` + `MAIN` 段起点（INNF 18.1 "with permission as an Innovator Founder"），经 `restartAfterAbsences`（INNF 19.1）。满 3 年 `PASS`，未满 `FAIL` 写到期日；只用于展示。 |
| `CL-INNOVATOR-ENDORSEMENT`（新） | 同上 | 去重后的 `innovatorSettlementCriteria` 项数 ≥ 2 → `PASS`；< 2 → `FAIL`（解释"已满足 n 项，INNF 17.1(f) 须至少 2 项"，并列出已满足项的段号）；缺省 → `UNKNOWN`（不带 PD）。假设：INNF 17.1(a)–(e)（显著成就、Companies House 登记且为董事或成员、仍在经营、未来 12 个月可持续、在日常管理中起关键作用）由 endorsing body 判断，按满足处理；背书信须在申请前 3 个月内签发且未撤回（INNF 15.2(e)）；团队成员不能共用同一项（INNF 17.3）、岗位须满 12 个月等（INNF 17.4）未核实。 |
| `CL-PRIVATE-LIFE-RESIDENCE`（新） | 当前 `FAMILY_AND_PRIVATE_LIFE` + `MAIN` | 年限：`CHILD` / `YOUNG_ADULT` → 5（PL 14.1）；`ADULT` → 10（PL 14.2(a)）；缺省 → `UNKNOWN`（不带 PD）。起点 = 由 PL 14.3 所列许可任意组合构成的连续段起点：`FAMILY_PARTNER_OR_PARENT`（任意 `role`，PL 14.3(a)(b)(d)）与 `FAMILY_AND_PRIVATE_LIFE`（任意 `role`，PL 14.3(c)），复用 `countsForFamilyTenYear`（与 SETF 3.1 同一张列表）；PL 14.3(e) 的 Article 8 Leave Outside the Rules 无法区分，不计；经 `restartAfterAbsences`（PL 15.1）。满期 `PASS`，未满 `FAIL` 写到期日。PL 14.4（其他可定居路线的时间，须已持 Private Life 许可满 1 年且非非法入境）不建模，紧接之前有其他路线时加假设（PD-069）。假设：PL 13（英国出生、连续居住 7 年的儿童可直接定居）、PL 14.1A / PL 14.2(b) / PL 14.2A（2022-06-20 前的 Appendix FM 或 Leave Outside the Rules 过渡安排）与 PL 12.3–12.5（suitability 事由迫使走 10 年）未建模。 |
| `CL-ENGLISH`（改） | — | UK Ancestry → 申请日 < 2027-03-26 为 B1，此后 B2（UKA 15.1）；Private Life → 同样分段（PL 16.1），未满 18 岁由现有 `ageExempt` 豁免。保护类路线与 Innovator Founder 主申请人：该 Appendix 的定居段没有英语要求，本规则按 Long Residence 的等级核对（只用于 10 年候选），解释写明"Appendix Settlement Protection / Appendix Innovator Founder 未对定居设英语要求，此等级只适用于 Long Residence"。来源补 UKA 15.1、PL 16.1。 |
| `CL-KOL`（改） | — | 判断不变；解释写明依据：UKA 16.1、INNF 20.1、PL 17.1（未满 18 岁豁免，已由 `ageExempt` 覆盖）；保护类路线写"Appendix Settlement Protection 未设 KOL 要求，此项只适用于 Long Residence"。来源补这三段。 |

### 14.4 候选路径（§7、§12.4 的补充）

| 当前 | 候选 | 年限 | 起点 |
|---|---|---|---|
| 保护类路线 + `MAIN` | `CL-PROTECTION-STATUS` | 5 | `CL-PROTECTION-RESIDENCE-5Y` 的起点 |
| `UK_ANCESTRY` + `MAIN` | `CL-ENGLISH` + `CL-KOL` | 5 | `CL-ANCESTRY-RESIDENCE-5Y` 的起点 |
| `INNOVATOR_FOUNDER` + `MAIN` | `CL-INNOVATOR-ENDORSEMENT` + `CL-KOL` | 3 | `CL-INNOVATOR-RESIDENCE-3Y` 的起点 |
| `FAMILY_AND_PRIVATE_LIFE` + `MAIN` | `CL-ENGLISH` + `CL-KOL`；`privateLifeRoute` 缺省时为 `CL-PRIVATE-LIFE-RESIDENCE`（`UNKNOWN`）+ `CL-ENGLISH` + `CL-KOL`，不给起点 | 5 或 10（按 14.3） | `CL-PRIVATE-LIFE-RESIDENCE` 的起点 |
| 以上都有 | Long Residence 10 年候选照常并列（保护类许可属合法居留） | 10 | 不变 |

- 难民候选不含 `CL-ENGLISH` / `CL-KOL`；Innovator Founder 候选不含 `CL-ENGLISH`。两者在 Long Residence 候选里照常使用，`lrEnglish` 的比较不变。
- 判定（§7 的 1–3 条）不变。`CL-INNOVATOR-ENDORSEMENT` 的 `FAIL` 与 `CL-FAMILY-FINANCIAL` 一样让该候选失败（按"状况不变"推算，不投影 3 年日期）。
- 聚合里"投影日期在 2027-03-26 之后、届时须 B2"的假设：UK Ancestry（UKA 15.1(b)）与 Private Life（PL 16.1(b)）加；难民 5 年与 Innovator Founder 3 年路径不加（与 HK BN(O) 同理）。
- `clBaseAssumption` 的建模范围补上四条路线的主申请人；另说明 STP 2.1 / Part Suitability 等未建模（现有一句已覆盖 Part Suitability，补 STP 2.1）。
- 短路无变化：保护类主申请人本来就不因成年后非法入境短路（11.5），现行法律栏照常评估；`PROTECTION`、`OUTSIDE_FRAMEWORK` 只停 Earned Settlement 栏（13.2）。

### 14.5 不建模与新 PD（登记 `docs/pending-details.md` 新一节"现行法律栏扩展二（任务 5.2）"）

- 新 PD：STP 3.1 的"连续期间"如何因缺席中断（同 PD-070 的写法）；STP 未列英语 / KOL 要求（原文未提及，不从其他路线照搬）；STP 1.3(b) 未列 2022-06-28 及以后申请庇护而获 humanitarian protection 者。
- 不设 PD 的引擎取舍（写进假设或解释）：四条路线的 dependant（5.4）；STP 4.2 safe return review；STP 5.2 的 30 个月续期；UKA 10.3、UKA 12.1；INNF 17.1(a)–(e)、15.2(e)、17.3、17.4；PL 13、PL 14.1A、PL 14.2(b)、PL 14.2A、PL 12.3–12.5；PL 14.4 归入 PD-069。

### 14.6 给 5.5（问卷）

- 当前片段为保护类路线 + `MAIN` 时，可选勾选"保护身份已被撤销或我已放弃"（`protectionStatusRevoked`）。
- 当前片段为 `INNOVATOR_FOUNDER` + `MAIN` 时，多选 `innovatorSettlementCriteria`（文案按 14.1 的 INNF 17.1(f) 要点，标注段号），允许"一项都没有"（`[]`）。
- 当前片段为 `FAMILY_AND_PRIVATE_LIFE` + `MAIN` 时问 `privateLifeRoute`（三选一，文案按 14.1）。
- UK Ancestry 不新增问题。

### 14.7 fixtures

`packages/policy-data/fixtures/` 新增四个自拟 fixture（文件头注明事实依据为规则条款，不是官方案例），各在满期当天 → 现行法律栏 `LIKELY_ELIGIBLE`：难民（`CORE_PROTECTION` 主申请人满 5 年，未填英语与 KOL）、UK Ancestry（满 5 年，B1、KOL 已过，申请日早于 2027-03-26）、Innovator Founder（满 3 年，两项 INNF 17.1(f)、KOL 已过，未填英语）、Private Life（`YOUNG_ADULT` 满 5 年，B1、KOL 已过）。原有 fixture 的状态 / 年限 / 日期不变。

## 15. 现行法律栏的 dependant：HK BN(O)、Global Talent 与家庭伴侣的子女（Phase 5.4）

把三组 dependant 纳入现行法律栏，机制沿用 §8 / §9（`SimulationRequest.principal`，主申请人先按同一申请日评估）。Earned Settlement 栏、短路（§8 末段的复制规则）不变。保护类、UK Ancestry、Innovator Founder、Private Life 的 dependant 仍由 `CL-SCOPE` 给 `UNKNOWN`（§14）。

段号按快照核对：SRC-020 Appendix HK BN(O)（2026-10-08）HK 55–64；SRC-021 Appendix Global Talent（2026-08-03）GT 25–34；SRC-022 Appendix Settlement Family Life（2026-08-03）SETF 10–17；SRC-024 Appendix FM（2026-10-08）D-LTRC.1.1；SRC-018 Appendix Children CHI 1–4；SRC-014 EL 1.1。

### 15.1 字段

| 字段 | 取值 | 含义 | 何时读取 |
|---|---|---|---|
| `ImmigrationEpisode.dependantOf?`（改） | 增加 `'RELATIVE'` | HK BN(O) 的 adult dependant relative：主申请人是此人的子女、孙子女、兄弟姐妹或父母（HK 59.1） | 申请日当天的 `HONG_KONG_BNO` + `DEPENDANT` 片段；其他路线上为 `RELATIVE` → `CL-SCOPE` `UNKNOWN` |

- 不加其他字段：
  - 年龄从 `dateOfBirth` 按申请日算；
  - "最近一次许可为 dependent child / partner"由当前片段的 `role` + `dependantOf` 推出；
  - 主申请人已定居用 `principal.settled`，即 `{ date, route }`，含"已成为英国公民"（同 SW 39.1(b) 的做法）；
  - 家庭子女所随的伴侣是 10 年还是 5 年路线：读主申请人当前片段的 `familyPermission`。主申请人已定居时，读其最后一个 `FAMILY_PARTNER_OR_PARENT` + `MAIN` 片段的 `familyPermission`。
- "在英国出生的子女"（GT 25.2(e)(ii)、GT 27.2(b)、SETF 10.3）不建模，写进假设。

### 15.2 参数（`currentLaw2026_11.values`，规则 commit 时加 / 改）

| 名称 | 值 | 来源 |
|---|---|---|
| `globalTalentPartnerQualifyingYears`（新） | 5 | SRC-021 GT 30.1 |
| `hongKongBnoQualifyingYears`（沿用） | 5 | 已有 HK 62.1(b)；dependant 也按此段，不另设参数 |
| `hongKongBnoSettlementEnglish`（沿用） | `'B1'` | 已有 HK 60.1（适用于该路线所有申请人） |
| `globalTalentSettlementEnglishBefore` / `globalTalentSettlementEnglish`（沿用，补来源） | `'B1'` / `{ B2, 2027-03-26 }` | 来源补 SRC-021 GT 32.1(a) / GT 32.1(b) |
| `familyPartnerSettlementEnglishBefore` / `familyPartnerSettlementEnglish`（沿用，补来源） | 同上 | 来源补 SRC-022 SETF 15.1(a) / SETF 15.1(b) |

### 15.3 规则

"主申请人时点" = 主申请人本路线的起点 + 其年限，只在主申请人现行法律栏的 `pathwayYears` 等于本路线年限时成立，否则不成立。写法同 `principalSkilledWorkerStart`：
- HK BN(O)：`hongKongBnoStart` + 5；
- Global Talent：`globalTalentQualifying` 的起点 + 3 或 5；
- 家庭 10 年：`familyTenYearStart` + 10。

不成立时按 `withoutPrincipalPathway` 的写法：主申请人不在该路线 → `UNKNOWN`；其结论为 `LIKELY_NOT_ELIGIBLE` → `FAIL`；否则 `UNKNOWN`。

| 规则 | 适用 | 判断 |
|---|---|---|
| `CL-SCOPE`（改） | — | 下列 `DEPENDANT` → `PASS`：HK BN(O) 的 `PARTNER`，或申请日已满 18 岁的 `PARENT`（不需要 `principal`）；HK BN(O) 未满 18 岁的 `PARENT` 与 `RELATIVE`、Global Talent 的 `PARTNER` / `PARENT`、`FAMILY_PARTNER_OR_PARENT` 的 `PARENT`（这些需要 `principal`）。缺 `principal` → `UNKNOWN`，解释"填写主申请人信息后可判断"（同 SW）。`dependantOf` 缺省 → `UNKNOWN`（同 SW）。`FAMILY_PARTNER_OR_PARENT` 的 `PARTNER` / `RELATIVE` 与其他路线的 `RELATIVE` → `UNKNOWN`。家庭子女所随主申请人为 `PARTNER_FIVE_YEAR` → `UNKNOWN` + `pendingDetails: ['PD-074']`，解释写"D-LTRC.1.1 末句：不随 Appendix Settlement Family Life 申请的子女按 Part 8 第 298 段定居，该段未登记"。结论"信息不足"，不给年限与日期。来源补 HK 57.1、GT 27.1、SETF 12.1、D-LTRC.1.1。 |
| `CL-HKBNO-RESIDENCE-5Y`（改） | 当前 `HONG_KONG_BNO` + `MAIN`，或 `DEPENDANT` 中除"未满 18 岁的 `PARENT`"以外的情形 | 判断不变：本人连续 `HONG_KONG_BNO` 段（任意 `role`）起点经 `restartAfterAbsences`（HK 62.1(b)、HK 63.1），dependant 许可本身即"可定居路线"的许可。未满 18 岁的子女不运行（HK 62.1(b) 豁免）。 |
| `CL-HKBNO-DEPENDANT`（新） | 当前 `HONG_KONG_BNO` + `DEPENDANT`，且为未满 18 岁的 `PARENT` 或 `RELATIVE` | 主申请人须当前持 `HONG_KONG_BNO`（`MAIN`，或作为 `PARTNER` 的 `DEPENDANT`）。未满 18 岁子女（HK 57.2–57.3、HK 58.1）：主申请人时点成立 → `PASS`，解释写到时点（HK 57.3(a)）；主申请人已定居（任意路线，或已成为英国公民）→ `PASS`，可立即申请（HK 57.3(b)）。`RELATIVE`（HK 59.1）：主申请人时点成立 → `PASS`（59.1(a)）；已定居且 `settled.route = 'HONG_KONG_BNO'` → `PASS`（59.1(b)）；已定居但路线不同 → `UNKNOWN`，解释写"只有主申请人已是英国公民时才满足（59.1(c)），本工具无法区分"。假设：HK 57.4（另一位父母）、HK 58.1 / CHI 2.1（照护）按满足；HK 59.1 的亲属关系按申报。 |
| `CL-GT-DEPENDANT`（新） | 当前 `GLOBAL_TALENT` + `DEPENDANT` + `PARTNER` / `PARENT` | 主申请人须当前为 `GLOBAL_TALENT` + `MAIN`，或已于 `settled.route = 'GLOBAL_TALENT'` 定居且本人当时持其同一身份的 GT dependant 许可（GT 27.1(b)(i)）。已定居但条件不符 → `FAIL`（同 SW 39.1(b)）。`PARTNER`：本人连续 GT dependant 段起点经 `restartAfterAbsences`，须满 5 年（GT 30.1、GT 31.1；任务 293 起并入主申请人在别的路线上时的伴侣许可，见 §23）；时点 = max(本人起点 + 5, 主申请人时点)；主申请人已定居时只看本人 5 年。`PARENT`：没有合格期，时点 = 主申请人时点；主申请人已定居 → 可立即申请。主申请人时点不成立 → 同 `withoutPrincipalPathway`。假设：Appendix Relationship with Partner（GT 27.4）；CHI 4.1–4.3（GT 27.3，含另一位父母）、CHI 1.1–1.2、1A.1、2.1（GT 29A.1）按满足；在英国出生的子女未建模。 |
| `CL-FAMILY-CHILD`（新） | 当前 `FAMILY_PARTNER_OR_PARENT` + `DEPENDANT` + `PARENT`，且主申请人不是 5 年路线（5 年路线由 `CL-SCOPE` 处理） | 主申请人当前为 `FAMILY_PARTNER_OR_PARENT` + `MAIN` + `PARTNER_TEN_YEAR`：时点 = 主申请人时点（SETF 12.1(a)），子女没有自己的合格期。主申请人已于 `FAMILY_PARTNER_OR_PARENT` 定居，且最后一个 FM 片段为 `PARTNER_TEN_YEAR` → `PASS`，可立即申请（SETF 12.1(b)）。主申请人已于其他路线定居 → `FAIL`。主申请人为 `PARENT`，或 `familyPermission` 缺省 → `UNKNOWN`（不带 PD，同主申请人的处理）。年龄：未满 18 岁，或最近一次为 dependent child 许可（SETF 13.1，当前片段即满足），解释写明。假设：SETF 10.3 的在英国出生例外未建模；SETF 12.2（另一位父母）、SETF 13.2（16 岁以上不独立生活）、SETF 14.1（照护）按满足；SETF 11.3–11.6（suitability 事由要求 10 年）未建模。 说明里的年龄（SETF 13.1）按预计申请那天算（任务 296）。 |
| `CL-ENGLISH`（改） | — | 按路线取等级：HK BN(O) 的 dependant → B1（HK 60.1）；GT dependant → B1，2027-03-26 起 B2（GT 32.1）；家庭子女 → 同样分段（SETF 15.1）。年龄豁免沿用 `ageExempt`（EL 1.1(a)(b)：未满 18 岁或已满 65 岁）。来源补 GT 32.1、SETF 15.1。 |
| `CL-KOL`（改） | — | 判断与年龄豁免不变；解释写依据：HK 61.1（18–64 岁，与 `ageExempt` 一致）、GT 33.1、SETF 16.1。来源补 GT 33.1、SETF 16.1。 |

### 15.4 候选路径（§12.4、§12.8 的补充）

| 当前（`DEPENDANT`） | 候选 | 年限 | 起点 |
|---|---|---|---|
| HK BN(O) `PARTNER`，或已满 18 岁的 `PARENT` | `CL-ENGLISH` + `CL-KOL` | 5 | `CL-HKBNO-RESIDENCE-5Y` 的起点（本人） |
| HK BN(O) 未满 18 岁的 `PARENT` | `CL-HKBNO-DEPENDANT` + `CL-ENGLISH` + `CL-KOL` | 5（主申请人的） | 主申请人 HK 起点；主申请人已定居 → 申请日 − 5 年 |
| HK BN(O) `RELATIVE` | 同上 | 5 | max(本人起点, 主申请人 HK 起点)；主申请人已定居 → 本人起点 |
| GT `PARTNER` | `CL-GT-DEPENDANT` + `CL-ENGLISH` + `CL-KOL` | 5 | max(本人起点, 主申请人时点 − 5 年)；主申请人已定居 → 本人起点 |
| GT `PARENT` | 同上 | 主申请人的 3 或 5 | 主申请人 GT 起点；主申请人已定居 → 申请日 − 年限 |
| 家庭 `PARENT`（主申请人 10 年路线） | `CL-FAMILY-CHILD` + `CL-ENGLISH` + `CL-KOL` | 10 | 主申请人 `familyTenYearStart`；主申请人已定居 → 申请日 − 10 年 |
| 以上都有 | Long Residence 10 年候选照常并列 | 10 | 不变 |

- 起点不成立（缺 `principal`、主申请人时点不成立）时候选不给起点，结论按新规则的状态落到"信息不足"或"不符合"，同 `CL-SW-CHILD`。
- 本人 5 年（HK `PARTNER` / 已满 18 岁的 `PARENT` / `RELATIVE`）的起点与缺席重算来自 `CL-HKBNO-RESIDENCE-5Y`（`hongKongBnoStart`）；该规则与主申请人的同名规则一样只用于展示、不进候选（§12.4）：未满期的 `FAIL` 若进候选，会让候选失败、无法投影到期日。
- 新规则的 `FAIL` / `UNKNOWN` 都进候选；`PASS` 时年限与起点由上表给出。
- 投影日期在 2027-03-26 之后、届时须 B2 的假设：GT dependant 写 GT 32.1(b)，家庭子女写 SETF 15.1(b)；HK BN(O) 的 dependant 不加。
- 年龄按申请日分支（同 `CL-SW-CHILD`）。HK 未满 18 岁子女的投影日期若已满 18 岁，届时应改按本人 5 年（HK 62.1(b)），只写进假设，不另算。
- `clBaseAssumption` 的建模范围补上这三组 dependant。

### 15.5 不建模与新 PD

- 新 PD-074（登记到 `docs/pending-details.md` 第八节后的新一节"现行法律栏 dependant（任务 5.4）"）：Appendix FM 5 年路线伴侣的子女定居，依据为 Part 8 第 298 段（D-LTRC.1.1 末句），本仓库未登记该来源。
- 不设 PD 的引擎取舍（写进假设）：
  - 在英国出生的子女；
  - HK 57.4、GT 27.3（CHI 4.3）、SETF 12.2 的另一位父母；
  - 照护与独立生活要求（CHI 1A.1、CHI 2.1、SETF 13.2、SETF 14.1）；
  - Appendix Relationship with Partner；
  - HK 59.1 的亲属关系、59.1(c) 英国公民与已定居无法区分；
  - SETF 11.3–11.6；
  - 子女在投影期间满 18 岁。

### 15.6 fixtures 与测试

- `packages/policy-data/fixtures/` 新增三个自拟 fixture，文件头注明不是官方案例：
  - HK BN(O) 未满 18 岁子女：随主申请人在其 5 年到期当天 `LIKELY_ELIGIBLE`、5 年；
  - GT 伴侣：dependant 5 年到期当天，主申请人已以 Global Talent 定居（`principal.settled`）→ `LIKELY_ELIGIBLE`、5 年；
  - SETF 10 年路线子女：随主申请人在其 10 年到期当天 `LIKELY_ELIGIBLE`、10 年。
- 原有 fixture 的状态、年限、日期不变。
- `packages/engine/test/current-law-dependants.test.ts`：
  - 每组覆盖"到期当天 / 差一天 / 缺 `principal` → `UNKNOWN`"；
  - HK 18 岁以上伴侣不需要 `principal`；
  - 5 年路线子女 → `CL-SCOPE` `UNKNOWN` + PD-074。

### 15.7 给 5.5b（问卷）

- 当前片段为 `HONG_KONG_BNO` + `DEPENDANT` 时，`dependantOf` 增加"adult dependant relative（主申请人是我的子女、孙子女、兄弟姐妹或父母）"选项（`'RELATIVE'`）。
- 这三条路线的 dependant 需要填主申请人信息，HK BN(O) 18 岁以上伴侣 / 子女除外。

## 16. 引擎一致性与 PD-074（Phase 6.2）

收掉 Phase 5 报告 §4 的四处一致性问题（16.1–16.4），并按 Immigration Rules Part 8 第 298 段建模 Appendix FM 5 年路线伴侣的子女（16.5，关闭 PD-074）。只新增一个可选输出字段 `SettlementAssessment.decidedBy`；输入字段、`Route`、`RouteGroup`、规则 ID 都不变。§8 的"`SettlementAssessment` 不加字段"与 §13.2 的"`policyAsOf` 不变"由本节取代。Earned Settlement 栏的判断不变：只多出 `decidedBy`，另有 16.3 的短路原因变化。原有 fixture 的 `expected` 不改。`bilingual` 快照的变化限于三类：各栏多出 `decidedBy`（16.1）；16.5 给 `CL-SCOPE`、`CL-ENGLISH`、`CL-KOL`、`CL-FAMILY-CHILD` 补的来源（结果默认引用 `meta.sources`）；现行法律栏的建模范围句补上 5 年路线子女。结论、年限、日期与规则状态都不变。

来源：SRC-029 Immigration Rules Part 8（2026-08-03，HC 259；6.1 已登记）para 298、298A；SRC-024 D-LTRC.1.1 末句；SRC-025 Appendix KoLL 2.2、2.3、3.1。段号已按快照核对。

### 16.1 结论依据：`SettlementAssessment.decidedBy`

| 字段 | 取值 | 含义 |
|---|---|---|
| `SettlementAssessment.decidedBy?` | `RuleId[]` | 该栏结论所依据的那条候选路径（§7）的规则 ID，按该栏 `rules[]` 的顺序，不重复 |

`decide()` 除结论外返回所选的候选：

| `outcome` | `decidedBy` |
|---|---|
| `LIKELY_ELIGIBLE` | 全部 `PASS` 且已满期的候选中年限最短的一条（给出 `pathwayYears` 的那条） |
| `POTENTIALLY_ELIGIBLE` | 只剩待确认的候选中年限最短的一条（给出 `pathwayYears` 的那条） |
| `LIKELY_NOT_ELIGIBLE`，有 `earliestDate` | 投影出该日期的候选 |
| `LIKELY_NOT_ELIGIBLE`，无 `earliestDate` | 缺省 |
| `INSUFFICIENT_INFORMATION` | 缺省 |
| `REQUIRES_REGULATED_REVIEW`（短路栏） | 缺省：与 `pathwayYears`、`earliestDate` 一起删除 |

缺省的理由：这几种结论不落在某一条候选上。无日期的 `LIKELY_NOT_ELIGIBLE` 是每条候选都有 `FAIL`（或没有起点）。`INSUFFICIENT_INFORMATION` 有两种来源：没有可评估的候选（`CL-SCOPE` 不通过，或 dependant 缺主申请人 / `dependantOf`）；或几条候选都缺用户输入，补哪一项会改变适用哪条候选（`decide()` 本来就看全部 `maybe` 候选的 `UNKNOWN`）。只取其中一条会漏掉其他候选的 `FAIL` / `UNKNOWN`，所以这几种结论的依据就是整个 `rules[]`。短路栏不作结论。由此 `decidedBy` 与 `pathwayYears` 总是同时出现、同时缺省。

现行法律栏有些居留规则"只用于展示"（§12.4、§14.4、§15.4：不进候选，年限由起点计算）。它们给出候选的起点，所以列入该候选的 `decidedBy`，但不参与候选的状态判断：

| 候选 | 一并列入的居留规则 |
|---|---|
| Skilled Worker 5 年 | `CL-SW-RESIDENCE-5Y` |
| Skilled Worker 10 年（HC 791，§22） | `CL-SW-RESIDENCE-10Y` |
| HK BN(O) 本人 5 年（主申请人、伴侣、已满 18 岁的子女）；adult dependant relative | `CL-HKBNO-RESIDENCE-5Y` |
| Global Talent 主申请人（背书已填） | `CL-GT-RESIDENCE` |
| 家庭伴侣 5 年 / 10 年（`familyPermission` 已填） | `CL-FAMILY-RESIDENCE` |
| 难民 5 年 | `CL-PROTECTION-RESIDENCE-5Y` |
| UK Ancestry 5 年 | `CL-ANCESTRY-RESIDENCE-5Y` |
| Innovator Founder 3 年 | `CL-INNOVATOR-RESIDENCE-3Y` |
| Private Life（`privateLifeRoute` 已填） | `CL-PRIVATE-LIFE-RESIDENCE` |
| Long Residence 10 年 | `CL-LR-RESIDENCE-10Y` |

- 背书、`familyPermission`、`privateLifeRoute` 缺省时，对应的居留规则本来就在候选里（`UNKNOWN`）。Skilled Worker、HK BN(O) 未满 18 岁子女、Global Talent 与家庭子女这几类 dependant 候选没有单独的居留规则：时点已经在 `CL-SW-PARTNER-5Y`、`CL-SW-CHILD`、`CL-HKBNO-DEPENDANT`、`CL-GT-DEPENDANT`、`CL-FAMILY-CHILD` 里。Earned Settlement 栏的 `ES-RESIDENCE` 本来就在每条候选里，不需要补。
- 补上居留规则后，每条现行法律候选都能由 `decidedBy` 区分。只看候选规则时，Long Residence、HK BN(O)、UK Ancestry 都是 `CL-ENGLISH` + `CL-KOL`。16.2 据此判断主申请人走哪条路线。差距摘要也能列出"居留未满"这一条：未满期时该规则为 `FAIL`。
- Long Residence 候选的英语按 LR 13.1 单独核对（§7）。`decidedBy` 里的 `CL-ENGLISH` 指 `rules[]` 中按当前路线核对的那一条；两者状态不同时，`assumptions` 里已有说明，写明以模拟日期为准（任务 294）；推算到以后的长居，那天要哪一级看 `summary`。历史上的 UK Ancestry 许可（CR 1.1(d)）那一句以可以递交的那天为准，也写出日期。

实现：`Candidate` 加可选字段 `residence?: RuleId`，取值见上表；`decide()` 返回所选候选的规则 ID 加 `residence`；`toAssessment` 按 `rules[]` 过滤并排序。不另建候选 ID。Earned Settlement 的 dependant（§8）只有一条候选；主申请人年限未知时（`esDependantSettlement` 无结果），结论不经 `decide()`，没有 `decidedBy`，此时也没有 `pathwayYears`。

性质（由测试断言；6.7 扩展随机测试时照此写）：

- 有值时非空、不重复，每个 ID 都在该栏 `rules[]` 里，顺序与 `rules[]` 相同；
- 有 `pathwayYears` 当且仅当有 `decidedBy`；
- `LIKELY_ELIGIBLE` 时，`decidedBy` 里的规则在 `rules[]` 中都是 `PASS`；
- 与 `locale` 无关，中英输出相同。

`Fixture.expected` 不加这个字段。

给 6.3（web 差距摘要）：有 `decidedBy` 时只列其中的 `FAIL` / `UNKNOWN` 规则，其他候选的失败不再出现在"还差什么"里；没有时保持现状，即按整个 `rules[]` 列。"为什么"列表仍显示完整的 `rules[]`。

"还差什么"的顺序（任务 296，12 国相同，`gapRules`）：先列不满足的，再列待确认的，各自保持 `rules[]` / `checks[]` 里的顺序，因为页面先只显示前几条。只有一处例外：英国改革栏没有 `decidedBy` 的，还没有定下走哪条路径，这时只代表某一条路径的规则（例如 `ES-BRITISH-CONNECTION`、`ES-TRANSITIONAL-*`）不满足，只说明那条走不通，不是还差的条件，排在最后。现行法律栏没有例外，也是不满足的在前。

### 16.2 dependant 判断主申请人走哪条路线

§9、§15.3 的"主申请人时点"原来在"主申请人现行法律栏的 `pathwayYears` 等于本路线年限"时成立。SETF 10 年与 Long Residence 10 年无法用年限区分（5.4 报告 §4）。现改为读主申请人该栏的 `decidedBy`。`principal.result` 已经带着这个字段，所以不另在 `RuleContext.principal` 里传候选。

| dependant | 主申请人时点成立的条件：主申请人现行法律栏的 `decidedBy` 含 |
|---|---|
| Skilled Worker 的伴侣、子女（`principalSkilledWorkerStart`） | `CL-SW-RESIDENCE-5Y`；HC 791 下按 10 年定居时为 `CL-SW-RESIDENCE-10Y`（§22） |
| HK BN(O) 未满 18 岁的子女、adult dependant relative | `CL-HKBNO-RESIDENCE-5Y`；任务 285 起，结论走其他路线时也有日期（§23） |
| Global Talent 的伴侣、子女 | `CL-GT-RESIDENCE` |
| 家庭 10 年路线的子女（主申请人为 `PARTNER_TEN_YEAR`） | `CL-FAMILY-RESIDENCE` |

- 起点算法不变，仍是主申请人本路线的起点。
- 任务 288 起，上表只决定能不能与主申请人同日申请。Skilled Worker、Global Talent 的伴侣、子女与家庭 10 年路线的子女，主申请人按别的路线先定居时也有日期（§24"主申请人先定居"）。
- 主申请人没有日期时的处理不变（`withoutPrincipalPathway` / `principalNotReady`；主申请人今天就只差英语、家属自己的日子在以后的除外，见 §23"主日期用哪一天"第 6 条）：主申请人不在该路线 → `UNKNOWN`；其结论为 `LIKELY_NOT_ELIGIBLE` → `FAIL`；否则 `UNKNOWN`。最后一种情形下，如果主申请人该栏有 `decidedBy`，说明其结论依据的是其他路径（例如 Long Residence）。这时解释改写为"主申请人的现行法律结论不是按本路线得出的（例如按 Long Residence），本人随其按本路线定居的时间无法判断"，不再说"主申请人的信息不足"。
- 5 年路线的子女（16.5）不看主申请人走哪条路线：para 298 只要求父母已定居或同时获批定居。
- 主申请人已定居时，有两处读其"最后一个主申请人片段"，写进对应规则的假设（只在实际读取时加）：
  - `CL-GT-DEPENDANT`（子女）：按主申请人最后一个 Global Talent 主申请人片段的背书定年限（GT 11.1–11.2）；
  - `CL-FAMILY-CHILD`：按主申请人定居日前最后一个 Appendix FM 主申请人片段的 `familyPermission`，判断其走 10 年路线（SETF 12.1(b)）还是 5 年路线（para 298）。
  - HK BN(O) 只读用户填的 `settled.route`，不读片段，不加假设。
- 回归用例：主申请人为 `PARTNER_TEN_YEAR`，SETF 候选不通过，而 Long Residence 恰满 10 年。主申请人 `LIKELY_ELIGIBLE`，`decidedBy` 含 `CL-LR-RESIDENCE-10Y`。子女的 `CL-FAMILY-CHILD` 为 `UNKNOWN`，不判为同日随行；任务 288 起解释写主申请人按长居现在就可以申请、获批以后子女可以申请（SETF 12.1(b)）。

### 16.3 Legacy Safe and Legal 的成年后非法入境：只短路改革栏

`shortCircuitOf` 的 `IMMIGRATION_BREACH`（成年后非法入境，§11.5）原来只放过 Earned Settlement 的 `PROTECTION` 组。Legacy Safe and Legal Routes 属 `OUTSIDE_FRAMEWORK` 组，所以两栏都被短路，现行法律栏没有结论。这与现行法律下同属保护类路线（§14.3）的其他路线不一致（5.2 报告 §4）。

- 改为：申请日当天的 Earned Settlement 路线（`esRouteOn`）为 `LEGACY_SAFE_AND_LEGAL` 时，也不触发 `IMMIGRATION_BREACH`。这包括两种情形：用户填的 `LEGACY_SAFE_AND_LEGAL` 片段，以及由 UKRS 推导出的 Legacy（`legacyUkrsArrival`，§11.3）。两者在现行法律下都是保护类路线。与 `PROTECTION` 组一样不看 `role`。
- 其他 `OUTSIDE_FRAMEWORK` 路线（HK BN(O)、Afghan schemes 等）的成年后非法入境照旧两栏短路。
- 不再触发 `IMMIGRATION_BREACH` 后，结果落到 `OUTSIDE_FRAMEWORK`，文案不变：推导出的 Legacy UKRS 用提到 PD-045 的那段，用户填的 `LEGACY_SAFE_AND_LEGAL` 用一般的框架外文案。`CRIMINALITY` 仍优先。

| 情形 | Earned Settlement 栏 | 现行法律栏 |
|---|---|---|
| Legacy 主申请人，成年后非法入境 | `REQUIRES_REGULATED_REVIEW`（`OUTSIDE_FRAMEWORK`）。规则照常运行：`ES-ROUTE-GROUP` 为 Legacy / 框架外的 `UNKNOWN`，`ES-BREACH` 为 PD-044 的 `UNKNOWN`。不给年限、日期与 `decidedBy` | 照常评估：`CL-SCOPE` `PASS`，STP 5 年候选与 Long Residence 并列，给出结论。非法入境不在现行法律栏判断（Part Suitability 未建模），同其他保护类路线 |
| Legacy dependant，成年后非法入境 | 同上 | 照常评估：`CL-SCOPE` `UNKNOWN`（保护类路线的 dependant 未建模，§14），结论 `INSUFFICIENT_INFORMATION` |
| 上述 Legacy 主申请人的 dependant | 复制主申请人的 `OUTSIDE_FRAMEWORK`（§8 复制规则不变），只停改革栏 | 照常评估 |

测试：Legacy 主申请人成年后非法入境 → `shortCircuit.reason` 为 `OUTSIDE_FRAMEWORK`，改革栏 `REQUIRES_REGULATED_REVIEW`，现行法律栏给出 STP 结论（满 5 年 → `LIKELY_ELIGIBLE`、5 年）。分两例：UKRS 于 2027-04-06 前抵达；用户直接填 `LEGACY_SAFE_AND_LEGAL`。另测 HK BN(O) 主申请人成年后非法入境仍为 `IMMIGRATION_BREACH`。

### 16.4 `SimulationResult.policyAsOf`

- 改为本次评估的规则集（经 `ruleSetIds` 过滤）的 `PARAMETERS[id].asOf` 中较晚的一个。原来固定取 `earnedSettlement2026_11.asOf`。web 按所显示两栏自行计算（§13.6），不受影响。
- 测试注入的合成规则集（§13.3）没有参数文件，不参与比较。如果本次评估的规则集都没有参数文件（`ruleSetIds: []`，或只评估合成规则集），取全部参数文件中较晚的一个。合成规则集的规则读的就是现有参数文件（§13.4）。
- 两个参数文件现在都是 `2026-11-04`，输出值不变。
- 测试：只评估一栏时取该栏参数的 `asOf`；在测试内把一个参数文件的 `asOf` 临时改晚（用后恢复），默认评估取到它，只评估另一栏时取不到；传合成 registry 时结果与不传时相同。

### 16.5 PD-074：Appendix FM 5 年路线伴侣的子女（Part 8 para 298）

D-LTRC.1.1 末句：伴侣或父母的子女申请 indefinite leave to remain 时，若随按 Appendix Settlement Family Life 申请的父母定居，适用该 Appendix；否则适用 para 298。5 年路线的伴侣按 Appendix FM（E-ILRP）定居，不经 SETF，所以其子女适用 para 298。

para 298 要点（SRC-029）：

- (i) 与父母或近亲同住，属下列情形之一：(a) 父母双方已定居；(b) 一方已定居、另一方已去世；(c) 一方已定居，且独自抚养，或子女通常与其同住；(d) 一方已定居**或同时获批定居**，另一方未持、也不在获批英国限期许可（另有 serious and compelling reasons 例外）；(e) 近亲已定居，且英国没有其他家人可照料。
- (ii) 持有或曾持有限期许可，并且 (a) 未满 18 岁；或 (b) 以定居为目的获批 para 302 或 Appendix FM 许可；(c)–(f) 为难民子女（319R、319X）、298A、Appendix Adoption。
- (iii) 未独立生活、未婚、未另组家庭；(iv)、(v) 由所投靠的父母或近亲提供住宿与生活费，不依赖 public funds；(vi) Part Suitability。
- (vii) 已满 18 岁、且按 para 302 / Appendix FM / 319R / 319X 入境者，须按 Appendix KoLL 满足英语与 Life in the UK。
- 子女本人没有合格期。另有 298A：仅因 (vi) 中 SUI 5.3 所述情形、或已满 18 岁不满足 (vii) 而不符合时，可获不超过 30 个月的限期许可。

适用：申请日当天为 `FAMILY_PARTNER_OR_PARENT` + `DEPENDANT` + `dependantOf = 'PARENT'`，带 `principal`，且主申请人的 Appendix FM 许可为 `PARTNER_FIVE_YEAR`。主申请人的许可由 `principalFamilyPermission` 读取：未定居时读当前片段，已定居时读定居前最后一个 FM 主申请人片段（16.2）。

| 规则 | 判断 |
|---|---|
| `CL-SCOPE`（改） | 上述子女 → `PASS`，解释"按 Immigration Rules Part 8 第 298 段（D-LTRC.1.1 末句）与 Appendix Long Residence 评估"。缺 `principal` → `UNKNOWN`，解释"填写主申请人信息后可判断"，同其他 dependant。不再输出 PD-074，`meta.pendingDetails` 去掉 PD-074。来源补 SRC-029 para 298。 |
| `CL-FAMILY-CHILD`（改；ID、标题不变） | 主申请人为 `PARTNER_FIVE_YEAR` 时按 para 298 判断。主申请人已定居 → `PASS`，可立即申请（298(i)，具体情形见假设）。未定居、但其现行法律栏有 `earliestDate` → `PASS`，时点是该日期起、子女仍持这条路线的许可时，主申请人能获批定居的第一天（298(i)(d)：同时获批定居，不论主申请人按哪条路线；他后来换了路线的，按那时能申请的算，`firstWhileHeld`）。没有这样一天的 → `FAIL`，写明按已申报的许可和行程排不出同一天。其结论为无日期的 `LIKELY_NOT_ELIGIBLE` → `FAIL`。其余（`INSUFFICIENT_INFORMATION`、短路）→ `UNKNOWN`。年龄：申请日未满 18 岁 → 298(ii)(a)；已满 18 岁 → 当前的 Appendix FM 子女许可视为以定居为目的获批（298(ii)(b)，写进假设）；现在持别的随行许可的，以前持有过也算（任务 296）。10 年路线（SETF）、主申请人为 `PARENT` 或缺省、主申请人不在该路线这几种情形的处理不变。`meta.pendingDetails` 去掉 PD-074；来源补 SRC-029 para 298(i)、(ii)、(iii)、(iv)、(v)、(vii) 与 para 298A。 |
| `CL-ENGLISH`（改） | 上述子女申请日已满 18 岁（且未满 65 岁）时按 298(vii) → Appendix KoLL 2.2：2027-03-26 前为 B1，此后为 B2。复用 `familyPartnerSettlementEnglishBefore` / `familyPartnerSettlementEnglish`，两者来源已含 KoLL 2.2，补 SRC-029 para 298(vii)。解释写"Part 8 第 298(vii) 段、Appendix KoLL 2.2"。未满 18 岁时 298(vii) 不适用，沿用 `ageExempt`（与 KoLL 3.1(a)(b) 一致）→ `PASS`。规则来源补 SRC-029 para 298(vii)、SRC-025 KoLL 3.1。 |
| `CL-KOL`（改） | 同上：已满 18 岁按 KoLL 2.3，解释写"298(vii)、Appendix KoLL 2.3"；未满 18 岁 → `PASS`。来源补 SRC-029 para 298(vii)、SRC-025 KoLL 3.1。 |

候选（§15.4 的补充）：

| 当前（`DEPENDANT`） | 候选 | 年限 | 起点 |
|---|---|---|---|
| 家庭 `PARENT`，主申请人在 5 年路线 | `CL-FAMILY-CHILD` + `CL-ENGLISH` + `CL-KOL` | 主申请人现行法律栏的 `pathwayYears`；主申请人已定居 → 5（`familyPartnerQualifyingYearsFive`） | 主申请人的 `earliestDate` 减去年限，即时点等于主申请人的 `earliestDate`；主申请人已定居 → 申请日减 5 年 |
| 都有 | Long Residence 10 年候选照常并列 | 10 | 不变 |

- 不成立（缺 `principal`，或主申请人没有日期）时候选不给起点，同 `CL-SW-CHILD`。
- 投影日期在 2027-03-26 之后、届时须 B2 的假设，依据写"KoLL 2.2"（经 298(vii)）。
- `clBaseAssumption` 与 `CL-SCOPE` 的范围外解释补上"Appendix FM 5 年路线伴侣的子女（Immigration Rules Part 8 第 298 段）"。

`CL-FAMILY-CHILD` 的假设（5 年路线）：

- 298(i)：主申请人已定居时，按 (a)–(d) 之一满足处理（另一位父母已定居或为英国公民、已去世、由主申请人独自抚养或子女与其同住，或另一位父母未持也不在获批英国限期许可）。尚未定居时只有 (d)（同时获批）适用，假设另一位父母未持、也不在获批英国限期许可，例如是主申请人的英国公民或已定居伴侣。(e) 近亲情形未建模。
- 298(ii)(b)：已满 18 岁的子女，当前的 Appendix FM 子女许可视为以定居为目的获批。现在持别的随行许可、以前持有过的（任务 296），以前那段同样视为，并视为凭它入境（298(vii)）。(ii) 写的是持有或曾持有，(ii)(b)、(vii) 都没有限定获批时的年龄。
- 298(iii)–(v) 按满足处理：未独立生活、未婚、未另组家庭；父母提供足够的住宿与生活费，不依赖 public funds。298(vi) 的 Part Suitability 已由建模范围句覆盖。
- 已满 18 岁、仅因英语或 Life in the UK 不满足 298(vii) 时，可按 298A 获不超过 30 个月的限期许可，但仍不符合定居。
- 按申请日年龄判断，推算以后日期的按预计申请那天的年龄写（任务 296）；如果到预计日期已满 18 岁，届时须满足 298(vii)。
- 主申请人已定居时的读法见 16.2。

现行法律栏另对评估日已满 18 岁、曾持有 Appendix FM 子女许可且当前持 `MAIN` 许可的人，在 `assumptions` 中提示第 298 段可能适用。仍靠父母供养、未独立生活，且父母一方已在英国定居或按 5 年伴侣路线同时获批定居的，须再核对第 298 段的条件（SRC-029 para 298(i)(a)–(d)、298(ii)(b)、298(iii)–(vii)；SRC-024 D-LTRC.1.1、E-ILRP.1.3）。这条提示不参与评估。

不建模（写进假设，不设 PD）：298(ii)(c)–(f)（难民子女、298A、Adoption 的既往许可）与 para 297（入境）不适用于本路径。10 年路线的主申请人改按 Long Residence 等其他路线定居时，依 D-LTRC.1.1 其子女同样适用 para 298；本任务不改这部分，仍按 16.2 输出 `UNKNOWN`（写进 6.2 报告 §4）。

PD-074 在 `docs/pending-details.md` 中标"已关闭（SRC-029，任务 6.2）"，不删行；"对引擎的影响"改写为现在的建模方式。不新增 PD。

fixtures（自拟，文件头注明不是官方案例）与测试：

- `cl-family-five-year-child-projected.ts`：主申请人为 `PARTNER_FIVE_YEAR`，差一天满 5 年，其他要求都满足，结论为 `LIKELY_NOT_ELIGIBLE` 并投影到次日。未满 18 岁的子女 → `LIKELY_NOT_ELIGIBLE`、5 年、同一日期。
- `cl-family-five-year-adult-child-english.ts`：主申请人已满 5 年（`LIKELY_ELIGIBLE`）；子女已满 18 岁，已通过 Life in the UK，未填英语 → `INSUFFICIENT_INFORMATION`，`mustUnknown: ['CL-ENGLISH']`。
- `current-law-dependants.test.ts`：原用例"5 年路线子女 → `CL-SCOPE` `UNKNOWN` + PD-074"改为新行为。补充用例：到期当天同时获批；主申请人已定居；缺 `principal`；主申请人为无日期的 `LIKELY_NOT_ELIGIBLE` → `FAIL`；18 岁以上英语 B1 → `PASS`；未满 18 岁豁免。

## 17. 5 年伴侣路线的储蓄与福利替代（Phase 6.4）

`CL-FAMILY-FINANCIAL`（§12.8）原来只按收入判断；储蓄（E-LTRP.3.1(b) / 3.7(b)）与伴侣领取特定福利（E-LTRP.3.3）写在假设里，标为"未建模"。本节补上这两项。只新增两个可选输入字段与一个参数；规则 ID、候选路径、`decidedBy`（§16.1）都不变。Earned Settlement 栏不变；10 年路线不变（SETF 没有财务要求）。

来源：SRC-024 Appendix FM（快照 2026-10-08）的 E-LTRP.3.1(a)–(c)、E-LTRP.3.2(g)、E-LTRP.3.3(a)–(b)、E-LTRP.3.7(a)–(c)、E-LTRP.3.8、E-ILRP.1.3(1A)。段号已按快照核对。要点：

- E-LTRP.3.1：须以指定证据证明以下之一。(a) 年毛收入至少 £29,000；(b) 指定储蓄，为 (i) £16,000，加 (ii) 额外储蓄，金额为缺口的 2.5 倍（缺口 = (a) 的要求减去 E-LTRP.3.2(a)–(f) 来源的年毛收入）；(c) 满足 E-LTRP.3.3（EX.1 适用时除外）。
- E-LTRP.3.7（过渡要求）：(a) £18,600，首名子女加 £3,800，其后每名加 £2,400，可单独满足，也可与 (b) 组合（"alone or in combination with"）；(b) 储蓄的写法同 3.1(b)；(c) 满足 E-LTRP.3.3。E-LTRP.3.8：子女多到要求超过 £29,000 时，只需 £29,000。
- E-ILRP.1.3(1A)：定居申请适用 E-LTRP.3.1(b)(ii) / E-LTRP.3.7(b)(ii) 时，去掉 "2.5 times"。所以定居阶段储蓄 ≥ £16,000 + 缺口即可。
- E-LTRP.3.3：(a) 伴侣领取所列福利之一（(i)–(xiv)：Disability Living Allowance、Severe Disablement Allowance、Industrial Injuries Disablement Benefit、Attendance Allowance、Carer's Allowance、Personal Independence Payment、Armed Forces Independence Payment / Guaranteed Income Payment、War Pensions Scheme 下的 Constant Attendance Allowance / Mobility Supplement / War Disablement Pension、Police Injury Pension，以及苏格兰的 Child Disability Payment、Adult Disability Payment、Carer's Support Payment、Pension Age Disability Payment、Scottish Adult Disability Living Allowance）；(b) 申请人须证明伴侣能在不依赖 public funds 的情况下，充分供养与安置其本人、申请人与 dependants。没有数字门槛。

### 17.1 字段

| 字段 | 取值 | 含义 | 何时读取 |
|---|---|---|---|
| `PersonTimeline.cashSavings?` | `number`（GBP） | 申请人与伴侣合计的现金储蓄，含 E-LTRP.3.2(g) 所列 18 岁以上 dependent child 的储蓄。缺省 = 未填写 | 申请日当天为 `FAMILY_PARTNER_OR_PARENT` + `MAIN` + `PARTNER_FIVE_YEAR`，且收入未满足门槛 |
| `PersonTimeline.partnerSpecifiedBenefit?` | `boolean` | 伴侣领取 E-LTRP.3.3(a) 所列福利之一。缺省 = 否，不输出 `UNKNOWN` | 同上，且收入与储蓄都不满足 |

- 两个字段都放在 timeline 上，与片段无关。不加别的字段。
- 储蓄的持有期与证据规则（Appendix FM-SE）、E-LTRP.3.2 的来源种类都不核对，写进假设。
- `partnerSpecifiedBenefit` 缺省按"未领取"处理，不单独加假设；只在 `FAIL` 的解释里提示可改按 E-LTRP.3.3 判断。
- 非负数等输入校验在 web 边界做（6.5），引擎不另外校验。

### 17.2 参数（`currentLaw2026_11.values`）

| 名称 | 值 | 来源 |
|---|---|---|
| `familyPartnerSavingsBase`（新） | 16,000 | SRC-024 E-LTRP.3.1(b)(i)、E-LTRP.3.7(b)(i) |

不设倍数参数。去掉 2.5 倍的依据 E-ILRP.1.3(1A) 已在 `CL-FAMILY-FINANCIAL` 的 `sources` 里。

### 17.3 `CL-FAMILY-FINANCIAL`（改）

适用范围不变：当前为 `PARTNER_FIVE_YEAR` 的伴侣主申请人；其他情形照旧 `FAIL`。门槛与收入的算法也不变：
- 门槛由 `familyIncomeThreshold` 给出：一般 £29,000；过渡为 £18,600 加子女，按 E-LTRP.3.8 封顶；
- 收入取申请日前最近一个完整 tax year 的 `earnings` + `partnerEarnings`。

E-LTRP.3.1 与 3.7 的 (a)(b)(c) 是并列的替代，满足任一即可。所以先看给定的数据能否满足 (a) 或 (b)，再看 (c)，最后看缺了什么。下表中，缺口 = 门槛 − 收入：

| 顺序 | 情形 | 结果 |
|---|---|---|
| 1 | 收入已填，且 ≥ 门槛 | `PASS`（3.1(a) / 3.7(a)），解释不变 |
| 2 | `cashSavings` 已填，且 ≥ `familyPartnerSavingsBase` + 缺口；收入未填时，缺口按整个门槛计（即收入为 0 也满足） | `PASS`（3.1(b) / 3.7(b)）。解释写收入、缺口与储蓄，并注明定居阶段按 E-ILRP.1.3(1A) 不乘 2.5 |
| 3 | `partnerSpecifiedBenefit === true` | `UNKNOWN` + `pendingDetails: ['PD-075']`（3.1(c) / 3.7(c)、3.3(b)）。解释写：福利按申报，按 3.3(a) 处理；须证明 adequate maintenance and accommodation，没有数字门槛，计算口径本工具未登记 |
| 4 | 收入未填 | `UNKNOWN`（不带 PD）。现有解释后补一句："也可用储蓄补足，至少 £16,000 加收入缺口（E-LTRP.3.1(b) / 3.7(b)）" |
| 5 | 收入不足，`cashSavings` 缺省 | `UNKNOWN`（不带 PD）。解释写出缺口，并说明"储蓄至少 £16,000 加缺口即可满足，未填写储蓄" |
| 6 | 收入不足，储蓄已填但不够 | `FAIL`。解释写还差的金额（£16,000 + 缺口 − 储蓄），并提示伴侣领取 3.3(a) 所列福利时可改按 E-LTRP.3.3 判断 |

与任务书的两处不同，请评审：

- **第 2 条里"收入未填也可 PASS"是新增的**：储蓄已覆盖整个门槛时，不论收入多少都满足 (b)，不必再要收入。
- **第 3 条的位置**：
  - 排在第 1、2 条之后（任务书放在最前）：(c) 是 (a)(b) 之外的另一种满足方式，收入或储蓄已满足时就该 `PASS`；只有两者都不满足时才落到 (c)。
  - 排在第 4、5 条之前：伴侣领福利时，申请人可以直接走 (c)；补填收入或储蓄最多把结果改成 `PASS`，不会改成 `FAIL`。

其余规定：

- PD：只有第 3 条带 PD-075；其他规则都通过时，结论为 `POTENTIALLY_ELIGIBLE`、5 年（§7 判定第 2 条）。第 4、5 条是用户可以补填的输入，不带 PD，结论为 `INSUFFICIENT_INFORMATION`。
- `meta.pendingDetails` 加 PD-075；`sources` 补 E-LTRP.3.3。
- 假设：替换原来"储蓄、E-LTRP.3.3 与 Appendix FM-SE 未建模"那句，改为三条：
  - 储蓄按申报的合计现金储蓄计；Appendix FM-SE 的持有期与证据规则、E-LTRP.3.2 的来源种类未核对；
  - 过渡门槛超过 £29,000 时，缺口按 E-LTRP.3.8 封顶后的门槛计算；
  - 伴侣领取的福利按申报；住宿要求（E-LTRP.3.4、E-LTRP.3.9）与 EX.1 未建模。
- 不做：E-LTRP.3.2 的来源校验、Appendix FM-SE、EX.1、10 年路线、Earned Settlement 栏、问卷（6.5 由 astra 做）。

### 17.4 新 PD

PD-075 登记到 `docs/pending-details.md` 新的第十节"现行法律栏家庭财务（任务 6.4 新增）"：伴侣领取 E-LTRP.3.3(a) 所列福利时 adequate maintenance 的口径。Appendix FM 没有给出数字或算法；算法见 Appendix FM-SE 与内政部指引，本仓库未登记。第七节"未建模的点"里关于储蓄与 E-LTRP.3.3 的那句，在实现 commit 里改写。

### 17.5 受影响的现有测试与输出

- engine `current-law-routes.test.ts`：
  - "£29,000 from 2024-04-11 …"：有两处收入比门槛少 £1（`28999`，以及两名子女时的 `24799`），原断言 `FAIL`；储蓄缺省后会变成 `UNKNOWN`。改为在这两处申报 `cashSavings: 0`（无储蓄），仍断言 `FAIL`，门槛边界的检验不变。
  - "combined income below the threshold fails the pathway …"：低收入原断言 `FAIL` / `LIKELY_NOT_ELIGIBLE`。改为两例：申报 `cashSavings: 0` → `FAIL` / `LIKELY_NOT_ELIGIBLE`；不填储蓄 → `UNKNOWN` / `INSUFFICIENT_INFORMATION`。收入缺省那一例不变。
- engine `helpers.ts` 的 `SAMPLES.familyPartnerFiveYear`（收入 £27,000，低于 £29,000，未填储蓄）：`CL-FAMILY-FINANCIAL` 由 `FAIL` 变为 `UNKNOWN`。该样例只用于双语检查与文案导出，没有状态断言，不改。
- **web `apps/web/test/whatif-focus.test.tsx` 会失败**：用例 "family focus reuses the engine threshold … makes the financial rule pass" 把 fixture 的收入改为 0 后，断言 `before` 为 `FAIL`。按新语义（未填储蓄）应为 `UNKNOWN`。
  - `apps/web` 不归 Opus 改，需要 astra 把断言改为 `UNKNOWN`，或在 draft 上申报 `cashSavings: 0`。
  - 在那之前，本任务的实现 commit 过不了 gate。由 Fable 决定由谁改、何时合并。
- fixtures：原有 fixture 的 `expected` 都不变。`CL-FAMILY-PARTNER-FIVE-YEARS` 收入 £22,000 ≥ £18,600，仍 `PASS`。`bilingual` 快照只变 `CL-FAMILY-FINANCIAL` 的来源（补 E-LTRP.3.3）与假设句。

### 17.6 fixtures 与测试（实现时）

三个自拟 fixture，文件头注明不是官方案例。都用一般门槛 £29,000（伴侣许可自 2024-06-01 起），申请日为满 5 年当天 2029-06-01（英语 B2），上一完整 tax year 为 2028-29：

- `cl-family-five-year-savings-pass.ts`：收入 £20,000，储蓄 £25,000（缺口 £9,000 = £25,000 − £16,000）→ 财务规则 `PASS`，结论 `LIKELY_ELIGIBLE`、5 年。
- `cl-family-five-year-savings-short.ts`：储蓄 £24,000 → `LIKELY_NOT_ELIGIBLE`，`mustFail: ['CL-FAMILY-FINANCIAL']`。
- `cl-family-five-year-partner-benefit.ts`：伴侣领 Carer's Allowance（`partnerSpecifiedBenefit: true`），收入 £20,000，未填储蓄 → `POTENTIALLY_ELIGIBLE`、5 年，`mustUnknown: ['CL-FAMILY-FINANCIAL']`。

单测覆盖：
- 储蓄刚好够 / 差 £1 / 缺省；
- 过渡门槛下的缺口；
- 收入未填，但储蓄覆盖整个门槛；
- 福利替代，且 PD 只出现在福利这一条；
- 收入已达门槛时，福利与储蓄不影响 `PASS`。


## 18. 任务 33b 的现行法条件

- Skilled Worker 伴侣的合格期只计同一主申请人的 dependent partner 许可（SRC-004 SW 42.1、43.1）；主申请人当时在别的路线上的也计入，见 §23“伴侣的 5 年合并计算”。假设已填报的伴侣片段都属于同一人。明确的 child 许可中断伴侣合格期，以前的许可没写明身份的见同一节。
- 现行法缺席只计出境与返英之间的整天，重叠日期只计一次。Long Residence 按实际出境日区分 CR 3.3 过渡。SETF 伴侣若在行程后有已填报的 Appendix FM 伴侣或父母许可，按 CR 3.6 排除分界日前的缺席整天。现有许可类型无法确认旧 paragraph 276ADE / 276BE(2) 的获批依据。（SRC-008 CR 3.1、3.3、3.6）
- SRC-014 EL 4.1 与 SRC-025 KoLL 2.2(a)(i)、4.8–4.10 的国籍分支使用 `nationality`，假设申请人能提交规则接受的国籍证明。英国海外领土公民使用护照国籍代码 `GBD`。Long Residence 单独按其适用等级和证据核对英语。
- `PersonTimeline.englishFifteenYearException` 可记录为指定申请日核对过的在英居留、A2 资格和教师证据。EL 1.1(d)／KOL 1.1(d) 按合格在英许可期限，KoLL 3.2、4.14 另核对适用的许可类别与国籍。缺证据时保留 `UNKNOWN`。问卷沿用现有步骤，分享校验接受可选证据字段。
- 现行法投影的 `earliestDate` 表示条件性居留日期。入选候选适用的英语与 Life in the UK 规则按该日期、该路线和同日适用的豁免重算。仍待满足或确认的规则同时写入 `assumptions`，由结果页面使用。
- 网页按英语与 Life in the UK 到那天是否满足，区分这一天的叫法（任务 289，`unmetOnDate`）。入选候选里 `CL-ENGLISH` 或 `CL-KOL` 是 `FAIL` 的，以及随行家属日期所依据的那条规则（在 `decidedBy` 里）的 `principalNeeds` 有这两项之一是 `FAIL` 的：“还差什么”写“{date} 起满足时间条件”，并点名要另外满足的是哪一条、是不是主申请人的；结果页、分享、打印、“假如”页（含手机摘要）和进度页把日期叫作“仅按时间条件推算的日期”，不叫“最早可申请日期”。“假如”里两侧的日期各用各的叫法：调整前是这种日期的，点进那一天以后仍写着它，不改叫“最早可申请日期”；另一侧有可申请日期的（例如把英语调到 B2），分两行写。只是没填的（`UNKNOWN`）叫法不变。`earliestDate` 的取值不变。

## 19. 改革栏居留与基本要求（任务 33d）

- `ES-RESIDENCE` 保留历史 LOTR（PD-022）、分类未定的 Appendix FM 许可转 Private Life（PD-025）、以及 Protection Work and Study 回切 Core Protection（PD-064）的 `UNKNOWN`。最新已确认的起点仍可作条件推算。已知的普通五年伴侣许可转 Private Life 按跨组重算。合并后的居留也按同一缺席口径检查。
- `ES-ENGLISH-B2` 凭国籍满足（任务 285，PD-732）：国籍在 SRC-014 EL 4.1 名单上的，没填英语或等级不够也是 `PASS`，与现行法律栏共用 `nationalityMeetsEnglish`。说明写凭国籍满足，引用与现行法律栏相同（`nationalityEnglishSource`）：Appendix FM 5 年伴侣及其子女引 KoLL 2.2(a)(i)、4.8–4.10（E-ILRP.1.6，Part 8 第 298(vii) 段），其余引 EL 4.1，10 年家庭路线也是（SETF 5.2、15.2）；BN(O) 另引 HK 60.2。公布的 B2 没有提到这种办法，`assumptions` 写明按现行规则继续适用处理。2028 年 3 月以前递交的 BN(O) 就是现行规则，没有这条假设。已有 B2（UKRS 难民 A2）或申报了豁免的照原来的说明。Legacy UKRS（PD-045）与 `outsideFrameworkRequirementDetails` 的群体仍为 `UNKNOWN`。
- 改革栏的日期怎么推算（各路径按自己满期的那天核对收入、年龄和许可），见第 24 节“已公布改革一栏的日期”。
- `SettlementAssessment.pathwayCompletionDate`（可选）记录所选改革路径在既定条件下的未来满期日。居留口径未定，或已停止使用的 public funds 会在所选路径满期前退出回看期并可重评较短路径时，使用该字段。对应的 `earliestDate` 留空。判断较短路径能否重评时，英语和 Life in the UK 可以在未来通过考试或满 65 岁豁免而满足（SRC-001 p21）。政府债务要求的年龄豁免仅适用于未满 18 岁的随行子女（SRC-001 p29），不按同样方式处理。`publicFundsReassessmentDate`（可选）表示当前使用记录在无新增领取时退出回看窗口的首日，取最后领取日的回看期周年后一天。仍在领取时无该日期。两个字段仅用于改革栏，结果页的显示由任务 49 处理。
- `SettlementAssessment.shorterPathwaysNotUsed`（可选，任务 49）按候选顺序（年限从短到长）逐个列出比所选路径更短、状态为 `FAIL` 或 `UNKNOWN` 的候选路径：`years`；标准路径的 3 年与 5 年候选带 `entry`（收入、British connection、公共服务、两项过渡安排），保护路线的候选不带；`status` 为候选状态；`ruleIds` 为该候选中同一状态、且不在 `decidedBy` 内的规则，按 `rules` 顺序。没有更短候选时省略：Core Protection 与随行人只有一条路径；Family and Private Life 与 Article 8 十年伴侣路线没有 3 年、5 年候选，选中 10 年时省略，选中 20 年时仍列出 10 年候选。转专业复核时与其他路径字段一并删除。结果页用它说明较短路径为何未采用。
- `ES-HIGHEST-TALENT` 对 high talent permission 的主申请人单列 Table 1 的人才资格为 `UNKNOWN`（PD-011）。人才资格待 MAC 审查，当前候选选择及收入路径日期继续使用有明确门槛的规则。
- 申报犯罪记录继续触发两栏的受监管审核。现有犯罪记录只含日期，犯罪地或海外行为在英国是否构成犯罪未定时，改革明细为 `UNKNOWN`（PD-017）。未清偿债务的布尔申报未提供债务类别或还款计划，明细为 `UNKNOWN`（PD-018）。须偿还的 asylum support 仍用专门规则。成年违规或所计入的 public funds 影响年限时，双语结果声明将实施前事件纳入回看的假设（PD-004）。
- 缺少 Safe and Legal 安置计划时，只有确实依赖计划的英语要求或考试适用性为 `UNKNOWN`。框架外群体按 PD-027、PD-028、PD-051 给出强化要求适用性，丧偶伴侣仍提示 suitability 与 character。
- 工签主申请人缺 SOC 且其他已知条件允许过渡时，对应规则为 `UNKNOWN`，提示补 SOC。护工许可起始日在截止当日或之后，现有输入无法排除截止日前提交的申请，按 PD-036 保留 `UNKNOWN`。二次 Health and Care 签证提示保留真实行业工作条件。问卷输入和分享格式沿用现有字段。

## 20. Skilled Worker 申请的新入职者档（任务 35）

- `skilledWorkerApplication(input)` 只供游戏的 Graduate 转签使用，网站问卷不调用，也不进入任何规则集的定居结论。
- 输入：申请前的许可时间线、申请日、预计决定日、CoS（起止日期、年薪、每周工时、SOC）。缺决定日或 CoS 时相应检查为 `UNKNOWN`。
- 输出：`optionA`、`optionE` 各自的 `status` 与说明，`status` 在任一档 `PASS` 时为 `PASS`，`grantedUntil` 为 CoS 结束后 14 天（SW 18.1）。
- Option A：年薪不低于 SW 4.2 Option A 的门槛，且不低于 SRC-017 Table 1 的 going rate（按每周工时相对 37.5 小时折算）。
- Option E：年薪不低于新入职者门槛与 SRC-017 Table 1 公布的 Option E 列（going rate 的 70%，含每小时最低额，按工时折算）；SW 12.2(f) 最近一次非访客许可为 Graduate，已到期的须距申请日不足 2 年；SW 12.3 获批后 Graduate 与 Skilled Worker 许可的实际有效期间合计不超过 4 年（空档不计，决定日仍有效的许可在决定日截断）。section 3C 延续期计入与否、或有空档时合计与上限只差一天以内，为 `UNKNOWN`（PD-081）。CoS 缺起止日期时合计为 `UNKNOWN`。

## 21. 无头问卷状态机（任务 206）

各国问卷整理成不依赖 React、what-if 与浏览器 API 的状态机，网页与 iOS App 共用：取题、编辑、校验、导航、规范化答案、结果加工（规则集状态、带类型与回写标志的日期、结构化来源）和本地存取都在状态机里。契约函数、参数与 JSON 形状见 [questionnaire-machine.md](questionnaire-machine.md)；类型以 `apps/web/lib/machine.ts` 为准。加拿大第一个迁入（`apps/web/lib/canada-machine.ts`），并提供按国家的子路径 `@uk-immigration/engine/canada` 与 `@uk-immigration/policy-data/canada`。

年份明显打错的日期（1900 年以前、2100 年以后，包括用 9999 表示长期有效的），状态机和读取都不拒绝，但不能拿去算，引擎可能抛错或算不完。网页的表单和“假如”会提示；已完成的答案里有的，当作还没有填完，退回到那一项。App 要自己查，见 `docs/questionnaire-machine.md` 第 5 节（任务 296）。

日本整个问卷已迁入（`apps/web/lib/japan-machine.ts`，任务 213），子路径 `@uk-immigration/engine/japan` 与 `@uk-immigration/policy-data/japan`；范围 `jp.pr`（永住）与 `jp.nat`（归化）、日期类型与阻断项、新增的 `note` 题型与 `alternative`、`copy`、`compact` 属性见 [questionnaire-machine.md](questionnaire-machine.md) 第 4、10 节。

- 德国（任务 211）：`apps/web/lib/germany-machine.ts`，子路径 `@uk-immigration/engine/germany` 与 `@uk-immigration/policy-data/germany`。

## 22. Statement of Changes HC 791：Skilled Worker 定居的 5 年与 10 年（任务 215）

- 依据 SRC-814（规则正文）与 SRC-815（EM，只作解释）。递交日不早于 `skilledWorkerEarnedSettlementFrom`（2027-01-27，Implementation p6）的 Skilled Worker 主申请人定居申请按新条件判断；更早的递交日按原 SW 24.3，结果与此前一致。递交日指 `simulationDate`，或模拟日尚未满 5 年时 CR 1.1 推算出的申请日。
- 现行法律规则集不另设版本：参数文件加 `skilledWorkerEarnedSettlementFrom`、`skilledWorkerQualifyingYearsTen`、`skilledWorkerFiveYearSalary`、`skilledWorkerTransitionalSalary`、`skilledWorkerCareEarnings`、`skilledWorkerTransitionalApplicationsBefore`、`skilledWorkerCareOccupations`、`skilledWorkerOneOffWindowDays`，规则按递交日分支（同 HC 1691 的 B2 英语写法）。英国只显示两栏，新增 `IN_FORCE_FUTURE_VERSION` 规则集会替换改革栏（`uk-policy.ts`），所以不用。
- 新规则（只在 5 年递交日适用 HC 791 时运行与显示）：
  - `CL-SW-FIVE-YEAR`：按 SW 21.2–21.4 与 SW 23A.3 选行并核对薪资。row A：合格期全为 Skilled Worker、最近一段为 care worker（SOC 2020 6135、6136）、之前为 care worker 或 Table 3／3a 卫生教育职业，且合格期含 2025-05-12 前申请获批的许可（SW 21.2(a)）→ 年薪 £25,000、Table 2aa（或 1a）going rate、申请前 12 个月来自担保方的收入 £25,000，自雇的按申请日前最近一个完整的 financial year 计（SW 23A.5），因 SUI 36.1 所列原因无薪或减薪的先按 SW 23A.7 折算。row B：合格期全为 Table 3 职业（SW 21.3，不要求 21.2(a)），或全为 Table 3a 职业且满足 21.2(a) → 年薪 £25,000，going rate 按全国薪级，本工具 `UNKNOWN`。其余为 row C（满足 SW 4.2(b)，Tables 2–2a）或 row D（Tables 1–1a），年薪 £50,271；Table 3 职业的 going rate `UNKNOWN`。合格期按递交日前 5 年与连续期起点中较晚者截取。21.2(a) 由许可起始日早于截止日（是），或 CoS 签发日、紧接其前的许可起始日不早于截止日（否）推定；都推不出时读问卷答项，缺答 `UNKNOWN`（评估日还没开始的许可除外，见下文任务 285）。可能的行结论不一致时 `UNKNOWN`。审核修正（review215-1）：合格期为 SW 21.2(b) 职业但不含截止前申请的许可时按 rows C、D 评估，通过时 `UNKNOWN`（PD-653），不通过仍 `FAIL`；审核修正（review215-2）：rows C、D 本身待定时也挂 PD-653，解释与 PD 同时出现；合格期混有 Table 3 与 Table 3a 职业时 row B 列为可能的一行（`BM`），都不通过才 `FAIL`，否则 `UNKNOWN`（PD-654）。
  - `CL-SW-ONE-OFF`：SW 19.2(e)–(f)。合格期全为 Table 3 职业时不适用。期限 = 5 年合格期满期日 + 28 天；若满期日不晚于 2027-01-27 当日所持许可（按已录入许可，不含推算的续签）的到期日，期限取该到期日与前者中较晚者。递交日晚于期限为 `FAIL`。模拟日晚于 2027-01-27、合格期不全为 Table 3 职业且未过期限时，须回答此前是否有该日起递交的 Skilled Worker 定居申请被拒：是为 `FAIL`，缺答 `UNKNOWN`；其余情形不读这一答项（`oneOffFacts`，问卷显隐与分享过滤同用）。合格期混有 Table 3 与 3a 职业时视同可能豁免（PD-654）。
  - `CL-SW-RESIDENCE-10Y`：SW 21.1(b) 的 10 年连续期，路线沿用 SW 21.4（PD-652）。连续期合并了其他 SW 21.4 路线、且只计 Skilled Worker 许可时满 10 年的申请日不同，为 `UNKNOWN`（PD-652）并进入 10 年候选；否则只用于展示。
  - 2027-01-27 起的递交，连续期的假设与解释写 SW 21.4、SW 21.4(i)（此前为 SW 21.2）；`CL-SW-RESIDENCE-5Y` 出处加 SRC-814 APP SW11。
- 候选：5 年候选在 HC 791 下为 `CL-SW-FIVE-YEAR` + `CL-SW-ONE-OFF` + 英语 + Life in the UK；另加 10 年候选（`CL-SW-RESIDENCE-10Y`）= `CL-SW-SALARY` + `CL-SW-GOING-RATE`（SW 24.3，HC 791 起只用于 10 年，APP SW13）+ 英语 + Life in the UK。`skilledWorkerFiling(ctx, jointFrom, years)` 在 5 年递交日检查 SW 23A.3，并把晚于一次性期限的递交日排除；10 年同 5 年旧写法。5 年递交日早于 2027-01-27、按原规则薪资不通过时，10 年递交日适用 HC 791 的也给出 10 年候选（review215-1 风险 6）。两种候选的薪资都按各自的递交日核对，不论那时有没有新的许可（任务 288）：过渡门槛到期、许可续期涨薪的，以那天为准，那天已知不够的不给日期。所选的是这两种候选、日期在评估日以后时，`rules` 里的 `CL-SW-SALARY`、`CL-SW-GOING-RATE` 也是那天的结果，说明以"按预计申请日……判断"开头，与 `CL-ENGLISH` 相同；居留年限到评估日已满、日期等的就是薪资时，后面再写评估日当天差在哪里（"……还没有满足或确认：……"），否则每一项都写满足、看不出为什么要等。没有选中的仍按评估日；但这条路线本来不晚于所给的日期（或没有日期可给），只因那天薪资已知不够才没有选的，写那天的结果和金额，说明以"按技术工作者（10 年）最早的申请日……判断"开头。所以给出日期的主申请人路线，到那天明确不满足的只可能是 `CL-ENGLISH`、`CL-KOL`。
  - 5 年到评估日已满、日期推后只因为薪资的（新许可在期限内开始、薪资更高），`CL-SW-FIVE-YEAR` 写完预计申请日的情形，再写评估日还差哪一项、差多少，例如"2027-06-01 还没有满足或确认：……年薪 £45,000，低于一般薪资门槛 £50,271"（任务 293；与 `CL-SW-SALARY`、`CL-SW-GOING-RATE` 同一写法）。薪资低于 going rate 的写"低于 going rate"，达到的写法不变。
- 给出日期时，`decidedBy` 里另外两类检查项也可能是 `FAIL`，意思不同，App 照此解读：
  - 居留年限一类（`CL-…-RESIDENCE-…`）和家属一类（`CL-SW-PARTNER-5Y`、`CL-SW-CHILD`、`CL-HKBNO-DEPENDANT`、`CL-GT-DEPENDANT`、`CL-FAMILY-CHILD`）的 `FAIL`，说的是到评估日还没有满期，或评估日人在境外，不是到所给的日期不满足。
  - 家属的日期可以以主申请人的英语、Life in the UK 为前提。主申请人到那天不够或待确认的，写在家属检查项的说明里，或写在"预计申请日……仍待满足或确认"里，不算家属自己的条件。
- dependant：主申请人结论依据 `CL-SW-RESIDENCE-10Y` 时，伴侣、子女的同时申请日按主申请人 10 年递交日计算。主申请人未定居时先判断同时申请（SW 39.1(a)）；一次性期限过后主申请人不能再按 5 年与之同时申请（任务 288 起，凡是不能同日申请的都按主申请人先定居算，见 §24）；这时若伴侣申请日适用 HC 791，假设主申请人自其最早递交日起在期限内先定居，伴侣当日持有其 partner 许可的按 SW 39.1(b) 于本人满 5 年时申请（`principalSettles`，review215-1 决定 5）。review215-2：伴侣的 partner 许可按主申请人可递交的整个区间（最早递交日至一次性期限）核对，任一日持有即可；解释改为中性写法"同日申请不能满足 HC 791 的条件"，主申请人最早递交日早于 2027-01-27 时假设里不写一次性期限。review215-3：只有主申请人受一次性期限约束（最早递交日适用 HC 791 且合格期不全为 Table 3 职业）才用期限截断这一区间；按旧规则递交或 SW 21.3 的，最早递交日之后伴侣持有 partner 许可即可（`principalWindow`）。
- Immigration Salary List（APP SW9、SW14–SW15、ISL1，CoS 自 `skilledWorkerIslDeletedFrom` = 2027-01-01 签发起）：清单删除，SW 24.3 rows B、D 改指"符合 SW 11.1 或 SW 11.2 的岗位"。care worker（6135、6136）岗位按 SW 11.2 计入；其他岗位须曾在清单上、上一段 Skilled Worker 许可按清单岗位担保（SW 11.1，不再要求同一担保方）；上一段不确定时 `UNKNOWN` 并在假设中说明。之前签发的 CoS 按原判断。删除前按清单获批、删除后递交定居时，按三种读法（CoS 日；递交日、"最近一次许可"为当前许可，结论同 CoS 日；递交日、"最近一次许可"为上一段许可）分别算结论，只在结论不同时 `UNKNOWN`（PD-655），相同时按该结论；问卷对最近一段许可答"是"或"否"的，SW 24.3 同样按三种读法复算（review215-2、review215-3）；第三种读法推不出来时按未定处理，第一种已定而第三种未定时同样挂 PD-655；按清单与否两侧有一侧本身未定时按留空口径合并各行，两侧可能不同时挂 PD；两侧结论相同时解释写明"各读法结论相同"并列出两侧依据；上一段许可也在删除后获批时其清单资格按未定处理（PD-656）。SW 4.2(b)(ii) 与 Table 2a 的旧薪资申请期限 `skilledWorkerPre2024ApplicationsBefore` 改为 2035-04-04（APP SW2、APP SO1）。Appendix Temporary Shortage List 只影响许可申请，定居判断仍按已确认的 `TEMPORARY_SHORTAGE_LIST` 担保例外。
- 字段：`PersonTimeline.skilledWorkerFiveYear = { date, refused?, appliedBefore?, careEarnings?, filings? }`。`refused` 是所有递交日共用的一个答复；`appliedBefore`、`careEarnings` 按递交日绑定（任务 189 的写法）：`date` 一组，其余递交日在 `filings`（`{ date, appliedBefore?, careEarnings? }[]`），引擎只读与所核对递交日相同日期的这两项，且只读问卷在模拟日所问的（review221-7、review221-8 起，见下）。`skilledWorkerFiveYearFields(timeline, date)` 是问卷显隐、分享过滤（`activeSkilledWorkerFiveYear`）与引擎共用的判断：主申请人当前为 Skilled Worker、递交日不早于 2027-01-27；`refused` 只在 `CL-SW-ONE-OFF` 会读它时问（见上）；`appliedBefore`、`careEarnings` 只在递交日当天已满 5 年、相应的过渡行可能适用时问。问卷在日期一步显示（主申请人另显示一组），分享校验只接受布尔值与有效日期。 递交期限（SW 19.2(e)(ii)）按每种读法都已过的，不再问 `careEarnings`（任务 288），row A 的说明写"期限已过，所以没有再问"。
- 结果页：Skilled Worker 主申请人的现行法律结论由 5 年连续期决定、最早递交日早于 2027-01-27 时，结果提示加 `result.swHc791Notice`（该日起递交适用 HC 791 的新条件，SRC-814 Implementation p6）。
- Earned Settlement 栏（review215-1 决定 4）：`ES-TRANSITIONAL-CARE-WORKER` 与 `ES-TRANSITIONAL-HEALTH-EDUCATION` 的群体认定按 SW 21.2(a)–(b)：职业为 care worker（此前可为 Table 3／3a）或全为 Table 3a，连续期首段早于截止点即属群体；否则按申请日推断（CoS 签发日或紧接其前的许可起始日不早于截止点为 `FAIL`，其余 `UNKNOWN`）。PD-036、PD-038、PD-039、PD-650 关闭。review215-2：SW 21.2(a) 改按模拟日前 5 年与连续期起点中较晚者截取的合格期认定（与 `CL-SW-FIVE-YEAR` 同一做法）：合格期内有起始日早于截止点的许可即属群体，全部可推定为截止后申请为 `FAIL`，其余 `UNKNOWN`；`UNKNOWN` 且有许可未填 CoS 签发日时，解释提示补填。
- 政策核对日期：本任务把两套英国规则集的 `asOf` 改为 2026-12-11（review215-1 决定 3）；以后随每次来源核对更新（`docs/versioning.md` §2）。
- 任务 221（任务 215 合入后复查）：
  - `skilledWorkerFiveYearFields` 先做 `replaceSuperseded`，问卷、分享过滤、游戏答项与 `evaluate` 读同一组许可（问题 1）。
  - 5 年合格期的组成按 CR 1.1(b)：可从申请日起 28 天内对申请人最有利的一天倒数，逐个可能的起点判断 rows A、B，任一起点适用即适用；靠较晚起点才适用时，`CL-SW-FIVE-YEAR` 的假设写明自哪天起计，出处加 SRC-008 CR 1.1。`skilledWorkerFiling` 的 5 年递交日不通过时，除许可变更日外，也试"5 年合格期移过各变更日"之日（提前 28 天）（问题 2）。
  - `CL-SW-FIVE-YEAR`、`CL-SW-ONE-OFF`、5 年连续期段落号、SW 24.3 的 HC 791 说明、问卷"此前被拒"与伴侣的期限判断，都按 5 年候选实际使用的递交日（`skilledWorkerFiling` 的结果；找不到时仍按模拟日或推算的满期日）。`skilledWorkerFiling` 检查递交日的上下文不再回头搜索；默认调用按上下文对象只算一次（风险 4）。
  - `CL-SW-ONE-OFF` 过期或被拒、只因 Table 3 与 3a 混合（PD-654）可能豁免时挂 PD-654（风险 3）。rows C、D 对 Table 3a 职业也按全国薪级说明 going rate（建议 1）。中文期限写"当日或之前"（建议 2）。
  - SW 11.1（问题 4）：SOC 不在 SRC-019 时，上一段 Skilled Worker 许可按清单岗位担保（含 2024-04-04 前的 Appendix Shortage Occupation List）且 SOC 相同即满足；按 HC 791 获批的许可，上一段在 2024-04-04 前获批且未答清单问题时为未定（不挂 PD，可在上一段许可补答），假设写明本工具未收录旧清单（review221-1 起不论 SOC 是否在 SRC-019）。PD-655 第三种读法仍按 SRC-019 推断上一段许可（第一种读法与旧规则同此推断）。已确认的 Option D／I 只对按 HC 791 获批的许可视为满足 SW 11.1／11.2；删除前获批的许可按第三种读法复算时仍看上一段许可（风险 5）。
  - dependant：伴侣按 SW 39.1(b) 推算时，伴侣最后一段许可假设续签到本人递交日（风险 1）。主申请人走 10 年路线时，伴侣解释写"本人 5 年、主申请人 10 年"，子女候选的年数与推算起点按主申请人路线；"尚未满期"标注按结论是否依据伴侣或子女规则判断（风险 2）。
  - Earned Settlement 栏两条过渡规则按 5 年候选实际计算的合格期（Earned Settlement 合格居留截至模拟日的最近 5 年）整体判断 SW 21.2：含非 Skilled Worker 主申请人许可或已知职业不属 SW 21.2(b) 的许可为 `FAIL`，有未填 SOC 的许可为 `UNKNOWN` 并提示补填；SW 21.2(a) 同按这一合格期。当前许可未填 SOC 时，合格期已能排除即 `FAIL`，失败出处为 SRC-814 SW 21.2（问题 3、风险 6）。评估日还在境外、返英后才重新起算，而当前许可在那之前到期的（任务 285）：合格期从那时起最早一段已申报的许可开始；没有申报的，合格期里没有截止点前申请获批的许可，为 `FAIL`。
  - 网页日期一步：三问全改回"未知"时清除 `skilledWorkerFiveYear`（建议 3）。
- 审核修正（Codex review221-1）：
  - CR 1.1(b) 的每个倒数日，合格期两端同按该日：申请日之后、倒数日之前已录入的许可也在合格期内（问题 2）。
  - 一次性期限的"满 5 年"有两种读法（PD-662）：连续居留首次满 5 年，或 rows A、B 所需职业的合格期满 5 年（`fiveYearRows` 的 `occupationStart` 起算）。只按前者已过期时 `CL-SW-ONE-OFF` 为 `UNKNOWN`（PD-662）；`skilledWorkerFiling` 只在两种读法都过期时排除递交日；"此前被拒"只在两种读法都过期时不问（问题 1）。
  - 只适用 rows A、B 时，`CL-SW-RESIDENCE-5Y` 写 SW 21.2、自所需职业的许可起点计，SW 21.4 的合并路线只用于 rows C、D；5 年候选的推算起点同此（`fiveYearBasis`，建议）。
  - HC 791 答项的绑定日（`answersDate`）：5 年合格期在模拟日已满时为 5 年候选使用的递交日，否则为模拟日（任务 189）。`skilledWorkerFiveYearFields` 返回 `date`，日期一步按它显示与保存，`CL-SW-ONE-OFF` 按它读"此前被拒"，游戏答项同此（问题 3）。
  - 改革栏 `ES-TRANSITIONAL-HEALTH-EDUCATION` 的"截止后才来英"判否只用于合格期里全是来英之后获批的许可（问题 4）。
  - SW 11.1(a)：按 HC 791 获批的许可，上一段在 2024-04-04 前获批、未答清单问题且未确认 Option D／I 的，清单资格未定，不论 SOC 是否在 SRC-019（问题 5）。
  - 子女候选的推算起点取主申请人这次同时申请所依据的合格期起点（风险）。
- 审核修正（Codex review221-2）：
  - rows A、B 的合格期按相应职业的 Skilled Worker 许可单独跑 CR 1.1 连续居留（倒数日至申请日后 28 天），一并核对职业、空档与缺席；未填 SOC 的许可只在宽松一组计入，使该行待定（问题 1）。
  - HC 791 答项的绑定日与 `skilledWorkerFiveYearFields` 的显隐都按去掉这些答项后的候选递交日求出，作答不会改变题目所属的日期（问题 2）。
  - SW 11.1(a)：SRC-019 只代表 2025-07-22 起的清单（参数 `skilledWorkerIslVersionFrom`）。上一段许可的 CoS（未填时按起始日）早于该日、只能靠 SRC-019 确认在清单上的，清单资格未定，不挂 PD（`earlierList` 返回 'ISL'，问题 3a）。
  - 最近一次许可未填 CoS、且在删除 ISL 之日或之后开始的，同时按删除前清单与 HC 791 SW 11.1 判断，不一致即未定（问题 3b）。
  - 子女候选的推算起点：主申请人在共同递交日只适用 rows A、B 时，取其所需职业的许可起点（`principalPeriodStart`，风险 1）。
  - 已按绑定日确认"此前被拒"的，`skilledWorkerFiling` 跳过不属 SW 21.3 的 5 年候选，继续找之后的 SW 21.3 递交日（风险 2）；确认被拒且不可能属 SW 21.3 时，`CL-SW-ONE-OFF` 只写拒签限制与 10 年出路（建议）。
- 范围外发现的修正（review221-2 报告第 4 段）：
  - 许可的清单资格按其 CoS 签发日（未填时按起始日）当时有效的清单版本判断（`listVersion`）：2024-04-04 前的旧 Shortage Occupation List 与 2024-10-08 起、2025-07-22 前的 HC 217 版本本工具未收录，未作答即待确认，不挂 PD；2024-04-04 至 2024-10-07 按 HC 590 原文（`immigrationSalaryListHc590`，SRC-060 APP ISL1）；2025-07-22 起按 SRC-019。最近一次许可自身（SW 24.3 rows B、D）与 SW 11.1(a) 的上一段许可同用这一判断（发现 1、2）。
  - 清单资格未定时，只在按清单岗位与不按清单岗位算出的 SW 24.3 结果（一般薪资或 going rate）不同、或其中一种本身待定时，才保留"待确认"说明（`listMatters`，发现 3）。
- 审核修正（Codex review221-3）：
  - HC 791 答项可带后续递交日的答项（`SkilledWorkerFiveYear.later`）：答项使 5 年候选改到后续递交日时，问卷按引擎实际改查的日期再问 SW 21.2(a) 与 row A 收入，原日期答项保留；生效日按引擎核对的递交日判断，模拟日早于 2027-01-27 而候选在其后时也问（问题 1）。
  - 未填 CoS 签发日时，许可的清单资格按起始日所在版本与前一版本分别判断，结论不同即待确认（`listVersions`，问题 2）。
  - SW 11.1(a)／SW 11.2(a) 的"最近一次许可"是最近一次许可之前、开始日最晚的那段许可，不要求连续（问题 3）。
  - 改革栏 care worker 过渡安排在年薪低于门槛时先判 FAIL，不因较早许可缺 SOC 待定（问题 4）。
  - Table 3／3a 混合合格期只因缺 SOC 待定时仍算可能成立，保留 PD-654 候选（风险）。
  - 按 HC 791 获批、且按清单采用 rows B、D 时，说明写明依据（SRC-814 APP SW9）：care worker 岗位用 SW 11.2，须看上一段 Skilled Worker 许可的用 SW 11.1（`hc791ListBasis`）。
- 审核修正（Codex review221-4）：
  - 答项过滤（结果页、`#s`、`#draft`）在答项日期正是模拟日问卷所问的递交日时，按模拟日的题组保留答项；属于其他日期的仍按该日期判断（问题）。
  - 模拟日改为已作答的后续递交日时，该日的后续答项与首个递交日的"是否被拒"答项一并保留（风险 1）。
  - 伴侣按 SW 39.1(b) 推算时，主申请人的递交期限按 PD-662 两种读法取较晚者；只落在较晚期限内时 CL-SW-PARTNER-5Y 为 UNKNOWN 并挂 PD-662（风险 2）。
  - 签证历史的清单链接按 CoS 签发日指向 HC 590 原文（2024-04-04 至 2024-10-07）或 SRC-019（建议）。
- 审核修正（Codex review221-5）：
  - 改革栏两条过渡规则在日期证据定不了 SW 21.2(a) 时，读取问卷为同一递交日、同一组许可保存的答项（`appliedBeforeAnswer`；问题）。
  - 模拟日是原答项的后续递交日时，网页编辑只改该日的后续答项，"是否被拒"改在原答项上（风险 1）。
  - 按 CR 1.1(b) 取职业合格期时，不含缺 SOC 许可的较晚期间因 SW 21.2(a) 判否、而包含它的较早期间仍可能满足时，该行待定（风险 2）。
- 审核修正（Codex review221-6）：
  - 两栏是否用了同一组许可按许可起始日与 SOC 识别，末段许可到期日当天也读 SW 21.2(a) 答项（问题）。
  - 模拟日改为原答项之后会问到的后续递交日时，首次作答也记入 `later`，不覆盖原日期答复（风险）。
  - 统筹补充：模拟日停在原答项的后续递交日、该日尚无答项时，评估与问卷回显都沿用原答项的拒签答复（`withChainedFiveYear`）。
- 审核修正（Codex review221-7）：
  - SW 21.2(b)(i) 的"最后一段许可为 care worker"在 rows A、B 合格期倒数所用的 CR 1.1 参考日核对：参考日持有的许可已不是 care worker 时 row A 不适用，5 年候选随之排除该递交日（问题）。
  - 后续递交日答项链按统筹要求重构（风险 1、2），取代此前 `answersDate`、`later`、`withChainedFiveYear` 的写法：
    - `refused` 是所有递交日共用的一个答复：问卷显示这一题时回显它，引擎在读它的每个递交日都用它（`CL-SW-ONE-OFF`、`skilledWorkerFiling`）。
    - `appliedBefore`、`careEarnings` 按递交日分别存放，切换模拟日不丢失；在别的递交日作答只新增或修改该日一组，不覆盖其他日期。引擎、问卷回显与保存、答项过滤读同一份逐日答项。
    - 问卷从模拟日的首个核对日（不含答项求出）起，依次加上各日答项、取引擎改查的递交日，逐组显示其 SW 21.2(a) 与 row A 问题，不论模拟日是否等于原答项日期。展开不看拒签答复：确认被拒时 rows A 与 SW 21.2(b)(ii) 在所有递交日都不可用，逐日答项改变不了结论。
    - 答项过滤（结果页、`#s`、`#draft`）保留模拟日各题组所问的逐日答项，以及各答项日期作为模拟日时首个题组所问的答项（任务 189）；拒签答复在其中任一题组问到时保留。
    - 主线旧档 `{ date, refused?, appliedBefore?, careEarnings? }` 照常读取，其拒签答复按共用答复读。
- 审核修正（Gemini review221-8）：
  - CR 1.1(b) 的倒数日可取申请后 28 天内任一天：最早满 5 年那天持有的许可不是 SW 21.2(b)(i) 要求的末段职业，而 28 天内较晚的某天又回到 care worker 时，按那天倒数适用 row A（`currentResidence` 的 `endsOn` 选项，风险 1）。
  - 引擎只读问卷在模拟日所问的 SW 21.2(a) 与 row A 答项（`withAskedFiveYear`，`evaluate` 对申请人与主申请人的时间线都套用）。5 年未满、只问拒签时，为推算递交日保存的答项不读：现行栏、改革栏与家属所依的主申请人结论同未作答；模拟日到该递交日时再读（问题）。
  - 答项过滤改为：模拟日问到任一 HC 791 题时，保留全部答项（拒签答复与各递交日的逐日答项），取代第 7 轮按日期删减的写法；最后一段许可之后的后续递交日答项因此也随分享保留（风险 2）。
  - 日期一步只显示拒签题时，不提示"此前的答复对应其他日期"（建议）。
- 任务 285，返英前许可已到期（SW 21.2(a)）：推算以后的递交日时，工具假设最后一段许可续期（`timelineAtFiling`），续期后的许可保留原来申报的到期日（`recordedEnd`）。离境使合格期从返英日重新起算、而申报的许可在那之前都已到期的，合格期里没有 2025-05-12 前申请获批的许可：续期要另外申请，不沿用原许可的起始日。row A 与 row B 的 Table 3a 情形因此不适用，按 rows C、D 判断；row B 的 Table 3 情形不受影响（SW 21.3）。`CL-SW-FIVE-YEAR` 的说明写明原因。已申报下一段许可的，按那一段的起始日、CoS 与答项判断。返英当天仍在期内的许可算在合格期里，两栏相同。
- 任务 285，起始日在截止点或以后、日期上定不下来的许可是不是截止点前申请的（SW 21.2(a)），两栏按同一次序判断（`openGrants`）：
  1. 问卷的答案（`appliedBefore`）优先，答是答否都算。推算以后的递交日时，按为那一天给的答案（`atFiveYearFiling` 的 `answered`）。问哪些题不变。
  2. 没有答案、评估日还没开始的许可（`evaluate` 用 `notePlanned` 标出）：申请还没有递交，不算截止点前申请的，除非填了早于截止点的 CoS 签发日。申报以后的续签因此不会把 10 年变回 5 年。
  3. 没有答案、评估日已经开始的：`UNKNOWN`。起始日在截止点后 3 个月以上（2025-08-12 及以后，参数 `skilledWorkerCertificateStartMonths`）、没填 CoS 签发日的，说明写 CoS 上的开工日不得晚于申请后 3 个月（SRC-004 SW 5.1(c)），多半不是截止点前申请的，请补填 CoS 签发日或直接回答。不据此判否：SW 5.1(c) 限制的是 CoS 上的开工日，许可从批准那天起算（SRC-050 §23.1），审批拖延会让它晚开始。3 个月以内的，只提示可补填 CoS 签发日。填了早于截止点的 CoS 签发日的仍是 `UNKNOWN`，早 3 个月以上也不直接判是（原因见 `docs/SOURCES.md` 的 SRC-004 登记）。
- 任务 225（Appendix Immigration Salary List 的 HC 217 版本）：
  - 2024-10-08 至 2025-07-21 签发 CoS 的许可，清单资格按 HC 590 插入的清单判断（`immigrationSalaryListHc590`，SRC-060 APP ISL1）：HC 217 APP ISL1–ISL2 只改了 2112、5235 两条的职业名称（SRC-816 p57），不再因"HC 217 版本未收录"待确认。版本边界（`versionOn`：2024-04-04、2024-10-08、2025-07-22）与未填 CoS 时按起始日所在版本与前一版本比较（`listVersions`）不变；只有 2024-04-04 前的旧 Shortage Occupation List 仍未收录。
  - 未填 CoS、起始日在 2025-07-22 起的许可，比较 HC 217 版本与 SRC-019：结论相同即按该结论，不同才待确认，说明写明两版对该 SOC 结论不同（`openList`，取代 `unheldList`）。SW 11.1(a) 的上一段许可同此；上一段许可在删除清单之后获批时只按 PD-656，不附清单版本说明。
  - 参数 `skilledWorkerIslHc217From` 的出处改为 SRC-816 Implementation p5、APP ISL1–ISL2 p57 与 SRC-818 变更记录，`skilledWorkerIslVersionFrom` 改为 SRC-817 Implementation、APP ISL1 与 SRC-818 变更记录；签证历史的清单链接在 2024-04-04 至 2025-07-21 都指向 SRC-060。
- 审核修正（Gemini review225-1）：
  - 未填 CoS 时与起始日所在版本比较的是前一份不同的清单（`EARLIER_LIST`）：HC 217 版本就是 HC 590 的清单，起始日在 2024-04-04 至 2025-07-21 的都与旧 Shortage Occupation List 比较（未收录），清单能改变结论时仍待确认，同任务 225 之前；起始日在 2025-07-22 起仍比较 HC 217 版本与 SRC-019。2024-10-08 只用于区分两版的名称（风险）。
  - 未填 CoS、起始日在 SRC-019 某条目的移除日当日或之后时，不说"两版结论不同"，用通用的"请核对 CoS 签发日"说明（`removalUnknown`，建议 1）。
  - 签证历史的清单链接只在 CoS 为 2024-10-08 起时附"HC 217 只改了两条职业名称"（`episodes.immigrationSalaryListHc217Link`），2024-04-04 至 2024-10-07 用原 HC 590 文案（建议 2）。
- 任务 226：
  - 清单资格待确认时的通用说明按适用的清单版本引出处：CoS 在 2024-04-04 至 2024-10-07 引 SRC-060 APP ISL1，2024-10-08 至 2025-07-21 另引 SRC-816 APP ISL1–ISL2，2025-07-22 起引 SRC-019；未填 CoS 时引所比较的各版本（`LIST_SOURCES`）。
  - Table 3 职业 SW 24.3 只按 row D，不挂 PD-655，也不列三种读法。
- 任务 227：最近一次许可未填 CoS 签发日、起始日在删除清单当日或之后、落到通用说明时，说明写明可能凭删除前签发的 CoS 按当时的清单获批，也可能按 HC 791 的 SW 11.1–11.2 获批，仅凭起始日不能确定；出处在各清单版本之外另加 SRC-814 APP SW9、APP SW14–SW15（只在说明文字里引）。
- 任务 228：未填 CoS、起始日在删除清单当日或之后的许可，删除前读法只用 SRC-019（删除是版本边界，按 review221-3 问题 2 的规则，前一版本为 SRC-019；SRC-814 Implementation p5），不再一并比较 HC 217 版。状态、行与 PD 都不变（SRC-019 各条目的移除日都已过，HC 217 版的职业是其子集），任务 227 的说明只引 SRC-019 与 SRC-814 APP SW9、APP SW14–SW15。

## 23. 英国 BN(O) 定居；选哪条路线与提醒（任务 285、288）

依据：审理指南 v15.0（SRC-861）与内政部 2026 年 11 月至 12 月的书面答复（SRC-862 至 864）。§12、§15 里与本节不同的，以本节为准。`evaluate`、`adaptUkResult` 的签名、`shortCircuit.reason` 与现行法律栏的 `earliestDate`、`decidedBy`、`checks[].id` 不变。

- `SettlementAssessment.summary`（可选；改革栏只在下面写明的情况下有）：结论旁边要让人看到的话，每件事一句，不写 `SRC-`、`PD-` 编号（App 原样显示，出处在检查项里）。经 `adaptUkResult` 落到 `CountryPathway.summary`，网页显示在结论框里；没有要说的就没有这个字段，该栏被短路时也不带。
- **检查项说明的第一句要写出差什么**（任务 296）：网页“还差什么”只显示第一句（`firstSentence`）。中英文都一样；英文的开头语用冒号或分号接下去，不单独成句，例如 "Assessed for the projected application on 2029-08-04: You haven’t indicated whether you passed the Life in the UK test."
- **预计的 B2**（PD-728）：
  - 两个月份是 Earned Settlement 参数 `hongKongBnoEnglishRulesChangeMonth`、`hongKongBnoEnglishB2FromMonth`（`YYYY-MM`，官方没有给到日）。
  - 现行法律栏照 HK 60.1 按 B1 判断。递交日在该月及以后、没有 B2 也没有豁免的，`CL-ENGLISH` 的说明加提醒并引 SRC-862；结论依据 BN(O)、或提醒里说到 BN(O) 的日期在该月及以后的，`summary` 写同一句（`bnoB2Reminder`）。英语不到 B1、因此没有日期的，按满 5 年那天看。长居等别的路线的英语不引 SRC-862。
  - Earned Settlement 栏的 `ES-ENGLISH-B2` 对 BN(O)：该月之前要 B1，之后要 B2；当月只有 B1 的为 `UNKNOWN`（PD-728），没填英语的不说要哪一级，不到 B1 或已有 B2 的写明两种要求都不够、都够。凭国籍满足的见 §19。BN(O) 按现行规则定居，所以这一条和 `ES-KOL` 按 BN(O) 这条路线可以递交的那天判断（`bnoFilingDate`，`evaluate` 算出后传给 `assess`）：现行法律栏按 BN(O) 给了日期的用那个日期；按别的路线给日期、或英语不够没有日期的，用 BN(O) 各候选里最早的一天；子女随父母的日期还不能确定、或现行法律栏被短路的，用评估日。说明写"某日递交 BN(O) 定居"，和现行法律栏的日期区分开。该栏照旧因 `OUTSIDE_FRAMEWORK` 短路。
  - 新来源只写在 BN(O) 的结果里。共用规则的 `meta.sources` 会出现在每个人的结果中，不加。
- **犯罪记录**（PD-729）：`ES-CRIMINALITY` 对 BN(O)（主申请人和随行）引 SRC-864。没有申报记录的为 `PASS`，说明写以后的要求；有记录的为 `UNKNOWN`：输入只有犯罪日期，说明按在英国定罪、在境外定罪分开写。`CRIMINALITY` 短路的文案对 BN(O) 用同一段（`bnoCriminalityText`）。网页问卷在筛查一步答有犯罪记录就停止，多半还没有填许可：当前许可是 BN(O) 或还不知道时，通用提示后面附同一段（不带来源编号），不知道时冠以"持 BN(O) 签证的人"。不加输入字段，别的路线不变。
- **五年年限、没有收入要求**（SRC-863）：BN(O) 不在 Earned Settlement 框架内。该栏对 BN(O)（主申请人和随行）只运行对定居普遍适用的强制要求：`ES-CRIMINALITY`、`ES-DEBT`、`ES-ENGLISH-B2`、`ES-KOL`、`ES-ROUTE-GROUP`、`ES-RESIDENCE`；收入、British connection、公共服务、public funds、违规、asylum support、过渡安排和随行路径不再列。栏目照旧短路。`ES-RESIDENCE` 仍为 `UNKNOWN`，说明写仍是连续 5 年、怎么算见现行规则栏，不在这一栏另算一遍。
- **合并可定居路线的时间**（HK 62.1(b)，PD-069）：`CL-HKBNO-RESIDENCE-5Y` 从当前的 BN(O) 许可往前，连续计入下表"计入"的路线，不论以什么身份持有；遇到别的路线、断档或缺席超限，照 `currentResidence` 重新起算。最近一次许可须是 BN(O)（HK 62.1(a)）。另按只计 BN(O) 许可算一遍，取较早能递交的：长时间离境跨过换成 BN(O) 那天的，只看 BN(O) 那段离境较少，可能更早满 5 年。BN(O) 续签不重新起算。主申请人、伴侣、已满 18 岁的子女与 adult dependant relative 共用。计入了别的路线的，说明写出是哪些，来源加上该路线的依据；5 年还没满、紧接之前的许可没有计入的，假设写明原因。

  | 归类 | 问卷里的路线 | 依据 |
  |---|---|---|
  | 计入 | `SKILLED_WORKER`、`GLOBAL_TALENT`、`INNOVATOR_FOUNDER`、`MINISTER_OF_RELIGION`、`INTERNATIONAL_SPORTSPERSON`、`OVERSEAS_BUSINESS_REPRESENTATIVE`、`TIER_1`、`UK_ANCESTRY`、`FAMILY_PARTNER_OR_PARENT`、`FAMILY_AND_PRIVATE_LIFE`、`BEREAVED_PARTNER`、`DOMESTIC_ABUSE_VICTIM` | SRC-861 p54 的清单 |
  | 计入 | `GREW_UP_IN_UK` | 即以儿童或年轻成人身份获批的 Private Life（SRC-861 p54 列有 Private life）：SRC-028 PL 14.1，SRC-001 p26 |
  | 计入 | `SCALE_UP` | SRC-007 p31 APP SCU1；SRC-004 SW 21.2(h) |
  | 计入 | `STATELESS` | SRC-716 APP S1 |
  | 计入 | `SAFE_AND_LEGAL`、`CORE_PROTECTION`、`PROTECTION_WORK_AND_STUDY`、`LEGACY_SAFE_AND_LEGAL` | SRC-023 STP 1.3、3.1；2022-06-28 起申请庇护而获 humanitarian protection 的见 PD-073，假设写明 |
  | 不计入 | `STUDENT`、`YOUTH_MOBILITY`、`LEAVE_OUTSIDE_THE_RULES` | SRC-861 p55 |
  | 不计入 | `GRADUATE`；`HIGH_POTENTIAL_INDIVIDUAL` | SRC-034、SRC-035 的 Introduction |
  | 不计入 | `VISIT`、`GLOBAL_BUSINESS_MOBILITY`、`SEASONAL_WORKER`、`UKRAINE_SCHEME` | SRC-001 p24 的临时路线清单 |
  | 说不准，不计入，写明可能更早 | `OTHER` | 分不出是哪条路线；若是清单上的 Representative of an Overseas Business 或 Tier 1，提醒改选单独的选项 |
  | 说不准，不计入，写明可能更早 | `ARMED_FORCES` | SRC-060 APP HMAF1：HM Armed Forces 可以定居，International Armed Forces 不可以，问卷分不出 |
  | 说不准，不计入，写明可能更早 | `TEMPORARY_WORKER`、`OVERSEAS_DOMESTIC_WORKER` | SRC-057 列有可以定居的 International Agreement Worker，以及按 2012-04-06 以前的规则入境的 Domestic Worker in a Private Household；问卷分不出 |
  | 说不准，不计入，写明可能更早 | `AFGHAN_SCHEMES`、`WINDRUSH`、`UNACCOMPANIED_ASYLUM_SEEKING_CHILD`、`CHILD_IN_LOCAL_AUTHORITY_CARE` | 存档的 Rules 里没有对应条款 |

- **自己的定居条件没有收录的路线**（`scope.ts` 的 `otherRoute`，任务 296）：现行栏按四类写，随行家属和主申请人一样。先看其他情形：长居今天已满的，照旧评估；Skilled Worker、Global Talent、BN(O)、Appendix FM 的随行家属没有填主申请人的，照旧写填了以后才能判断。

  | 类别 | 路线 | `CL-SCOPE` | 结论与日期 |
  |---|---|---|---|
  | 本身不能定居，时间计入长居（SRC-001 p24，SRC-005 LR 11.1） | 学生、毕业生、高潜力人才、青年流动、全球商务流动；临时工作者、海外家庭雇员也归这里，写明少数例外（International Agreement Worker、按旧规则入境的家庭雇员，SRC-057） | `PASS`，写怎样才能定居：长居，或以后换到能定居的签证 | 和已建模的路线一样按候选取日期：长居，加上以后登记的路线。没有满的是不符合加日期 |
  | 能定居，条件没有收录 | 高增长企业、宗教人士、国际运动员、无国籍、Tier 1、海外企业代表、Appendix FM 的父母许可、丧偶伴侣、家暴受害者、在英国长大；保护类、UK Ancestry、Innovator Founder、Private Life 的随行家属 | `UNKNOWN` | 信息不足，没有主日期：他们自己的路线往往早得多，可能今天就满足。说明里写只看长居的话最早是哪天 |
  | 说不准是哪一种 | "其他"、规则外许可、军人、阿富汗计划、Windrush、无人陪伴的庇护儿童、地方政府照护的儿童 | `UNKNOWN` | 同上 |
  | 不能定居，时间也不计入长居（LR 11.1(a)） | 访问（含短期学英语）、季节性工作者、乌克兰计划 | `FAIL`，写以前的时间会断开、换到计入的签证以后重新起算 | 不符合，没有日期；登记了以后的许可的，按那些推算，`CL-SCOPE` 改为 `PASS` |

  - 第一类主日期靠长居的，`summary` 先写两句："这个日期按长居推算：到 2029-08-04 要一直有合法许可、中间不断开，递交那天在当时的签证上满 12 个月。政府已宣布改革后取消长居路线，还没有公布从哪天起。"那天持有的许可是 2024-04-11 以前获批的（LR 11.4，以许可起始日近似），不写满 12 个月，改写"那天的签证是 2024-04-11 以前获批的，不用在上面满 12 个月（LR 11.4）"（`heldOnEarlierGrant`）；登记的许可到那天已经到期、当作续签的，不算以前获批，照写 12 个月。已知限制：LR 11.4 看的是获批日，问卷只有许可起始日；2024-04-11 以前获批、起始日在那天或以后的，仍按要满 12 个月算，只影响把评估日设在 2024 至 2025 年的人。第一段许可还没有开始、以后登记的是这类签证的，同样写。英语、满 65 岁等照下面“主日期用哪一天”。
  - **长居路线要取消**（`longResidenceCloses`，SRC-001 p23；PD-003、PD-024）：`decidedBy` 里有 `CL-LR-RESIDENCE-10Y` 的结果，不论持哪种许可、是今天已满还是以后，那一条的 `assumptions` 和 `sources` 都写明。内容只照原文：从哪天起没有公布（SRC-003 cols 1423–1424）；公布的过渡安排只给护工、部分医疗与教育岗位和 2024 年 4 月前的技术工作者，没有提到已经在累计长居年限的人（SRC-001 p42–p44）；没有另定过渡规则的，通常按作出决定那天的规则（SRC-001 p41）。有自己路线的人不写进 `summary`。
  - 长居排不出日期的（例如登记了以后的访问许可），长居不算一条候选，不会因为英语或 Life in the UK 没有填而变成信息不足。
  - 例：学生 2019-09-01 起，2026-12-30 评估，英语 B2。不符合，2029-08-04。原来是信息不足，没有日期。
- **改革栏没有日期的，写明时间不计入**（`notCounting`，SRC-001 p24）：
  - 今天持不计入的许可的，`summary` 写"学生许可的时间在改革后不计入定居，所以这一栏没有日期：换到计入的签证（例如技术工作者）以后，才从那天起算"。
  - 今天的许可计入、登记了以后换到不计入的，写"你登记的 2027-09-01 起的学生许可在改革后不计入定居，本工具按合格期在那天断开来算：……"（断开是本工具的假设，PD-053）。第一段许可还没有开始的，不写断开。
  - 现行栏的日期靠长居的，再写"现行法律一栏的日期靠的是长居路线，改革会取消这条路线"。只请求改革栏的，也照现行规则算出来再写。
  - 登记了以后换到计入的许可、按它推算又因为最低收入没有日期的（SRC-001 p16，第 24 节），接着写"按你登记的 2027-09-01 起的技术工作者许可也没有日期：以后各税年的收入按 2025-26 税年推算（本人 £5,000），不满足「最低收入：7 年中 5 年达到 £12,571（或家庭合计 £25,142）」。收入变了，结果也会变"。最近一个税年没有填、以前几年已知不够的，不写按哪个税年推算。检查项照旧显示今天的情形，那几年没有填的仍是待确认。
  - 有日期的，和还有什么要先填写或确认的（没有填主申请人的随行家属、规则外许可），不写。
  - 下面以后登记的路线的两句接在后面。
- **以后登记的路线不在改革框架内的**（`outsideFrameworkLater`，SRC-001 p25–p26）：今天在框架内的路线上，登记了以后换到 BN(O) 等框架外的路线，改革栏又没有日期（`earliestDate`、`pathwayCompletionDate` 都没有）的，该栏的 `summary` 写"你登记的 2027-01-31 起的香港英国国民（海外）许可不在改革框架内：换过去以后仍按这条路线现有的安排定居，不适用这一栏的年限和收入要求"。取以后登记的第一条框架外的路线。是 BN(O) 的，再写它自己的日期："按 BN(O) 推算，最早是 2028-07-04，那时还要满足那条路线的其他条件"。日期由 `bnoFilingDate` 在 BN(O) 许可开始那天按现行规则算，有几段的取最早的，英语不够的是其余条件满足的那天。不写"见现行法律一栏"：那一栏的主日期可能是换签以前那条路线的（Skilled Worker 2022-08-01 起、登记了 2028-01-31 换成 BN(O) 的，主日期是 Skilled Worker 的 2027-07-04，BN(O) 是 2028-01-31）。结论不变；当前已经在框架外的照旧短路，不带 `summary`。

- **伴侣的 5 年合并计算**（SRC-004 SW 42.1、SRC-021 GT 30.1）：两条原文都只要求连续 5 年持有作为同一人的 dependent partner 的许可，没有限定路线；SRC-790 写明以前的许可可以在另一条路线上，SRC-057 的合格期表列出计入哪些。`CL-SW-PARTNER-5Y`、`CL-GT-DEPENDANT` 共用 `countsForPartner`。
  - 计入：主申请人在 `SKILLED_WORKER`、`GLOBAL_TALENT`、`INNOVATOR_FOUNDER`、`MINISTER_OF_RELIGION`、`INTERNATIONAL_SPORTSPERSON`、`SCALE_UP`、`TIER_1` 上时的 dependent partner 许可。表里没有的（学生、BN(O)、UK Ancestry、海外企业代表等）不计。
  - 也计入：以前作为他的配偶或伴侣持有的 Appendix FM 许可（SRC-790 "5-year permission requirement: partners"：Dependant partner can include time as a spouse on family routes），5 年、10 年路线都算，父母许可不算。要是同一个人：那段许可获批那天，主申请人的记录须显示他能担保，即已经定居，或以主申请人身份持有保护身份、无国籍许可（SRC-024 E-LTRP.1.2）。他当时持工签、学生签等担保不了，记录里没有那段时间的也不算，不会是他的配偶许可。计入时假设就是由他担保的，由前任担保的不能算；表单没有以前的担保人，写进该条的假设。
  - 主申请人那时的许可选的是"其他"的，看不出能不能担保。其中能担保的只有两种（SRC-024 E-LTRP.1.2(d)–(e)、GEN.1.3(d)–(e)）：(d) 在英国的 EEA 国民，持有按 Appendix EU 第 EU3 段、因符合第 EU14 段条件 1(a)(i) 而获批的有效的有限入境或居留许可，非 EEA 家属的不在内；(e) 以工作者或经商人士身份在英国，有限许可是按 Appendix ECAA Extension of Stay，或按 2021-01-01 以前支撑欧共体与土耳其联系协定的 1973 年规则（或 Decision 1/80）获批的。问卷里都只能选"其他"。那段 Appendix FM 许可不计入，日期照已知的给，说明只引这几条、不举例，写属于其中能担保的种类的日期可能更早；它的种类也没填的，再提示确认是同一主申请人的伴侣许可（SRC-790）。这一点补填不了，所以算上它今天就够的也这样写。
  - 随行许可假设都是同一主申请人，不拿他的记录核对。以子女身份持有的不计。
  - 以前的许可没写明是不是伴侣许可的（随行许可没填身份，Appendix FM 许可的种类没填或选"不知道"），两条路线都不计入（`partnerRoute`、`withOpenTime`）：写明的许可足以确定日期，没写明的只可能让它更早。
    - 算上它会更早，但在评估日还不够的：日期照写明的给，说明加"以前有一段许可没有写明是不是伴侣许可，没有计入；补填它的种类以后，日期可能更早"。
    - 算上它在评估日就够的：该条 `UNKNOWN`，结论 `INSUFFICIENT_INFORMATION`，说明写要确认什么、只算写明的最早是哪天。
    - 只算写明的排不出日期的：该条 `UNKNOWN`，说明写"可能排得出日期"。
    - 主申请人自己还有待确认的，先提示他的那一项。
  - 长时间离境跨过换路线那天的，只算现在这条路线可能更早满 5 年，取较早的（`soonerPeriod`，BN(O) 也用）。BN(O) 的伴侣按上一条，可定居路线的时间不论身份都计入。
  - 伴侣、子女比主申请人晚换路线的，按主申请人那时的路线算，不用等本人换（任务 296，见下面"主日期用哪一天"第 4 条的"随行家属不必和主申请人在同一条路线上"）。
  - 没有做：主申请人定居以后，伴侣从随行许可换成 Appendix FM 的，SRC-790 说不必换回来就可以按原路线定居，但问卷不问持 Appendix FM 许可的人的主申请人。
  - 例：夫妻 2023-08-01 起持 Skilled Worker 与伴侣许可，2027-01-31 一起换成 Global Talent（奖项）。主申请人 2027-01-31 就可以定居，伴侣 2028-07-04。反过来换的，两人都是 2028-07-04。

- **主日期用哪一天**（现行法律栏的 `earliestDate`，任务 293 起的完整规则，按先后顺序；第 22、24 节只讲每条路线自己的日期怎么推算）：
  1. **每条路线先各算一个日期**：年限和其他条件都满足、可以递交的第一天。英语与 Life in the UK 以外有已知不满足（`FAIL`）的路线没有日期，例如薪资、财务要求不够；评估日人在境外的，日期从返英那天算起。Skilled Worker 5 年、10 年找不到能递交的日子的，按年限满了以后最早那天的薪资核对，那天已知不够就是 `FAIL`，不拿评估日的薪资当作待确认。
  2. **先看今天**：有路线今天全部满足的，结论是可能符合，日期就是评估日。没有这样的、但有路线今天只剩待确认（`UNKNOWN`）的，结论是信息不足（待确认的都是政府未定事项的，是有可能符合），没有日期。
     - 今天只剩待确认，是说年限今天已经满了，只剩下待确认的。年限本身要看没填的资料的（Global Talent 的背书与标准、Appendix FM 伴侣许可是 5 年还是 10 年路线、Private Life 许可的依据），按最短的年限今天已满就算。随行家属等主申请人的信息的，主申请人今天可以定居或只剩待确认、而且假设他今天已经定居的话本人今天就能递交的，也算；主申请人已经定居、只差确认他当时持哪种许可的（Appendix FM 的子女），同样算。
     - 不算的，就是排不出日期的路线，见第 4 条。
  3. **今天就只差英语的，不再给更晚的、也差英语的日期**：某条路线除英语外今天已经满足（或只剩待确认）、英语已知不够的，别的路线到那天也差英语的日期不给，`summary` 写"达到某级的话，哪条路线现在就可以递交"。不差英语的路线照第 4 条取。
     - 例：Skilled Worker 5 年要到 2028-06-03，长居 10 年今天已满，英语 A2。没有日期，写"达到 B1 的话，长居现在就可以递交"。
  4. **以后的日期**：
     - 有一条路线到那天没有已知不够的（全部满足，或只有待确认），本人到那天只差英语的路线都让位，在其余的里取最早的。
       - 例：难民保护 2028-07-01（没有英语要求），长居 2027-06-03 要 B2，本人 B1。日期是 2028-07-01，长居写进 `summary`。
     - 没有这样的路线，就取最早的一条，包括只差英语的：日期是其余条件都满足的第一天（时间条件日），`CL-ENGLISH` 为 `FAIL`。
       - 例：Global Talent、A2，日期 2028-05-04，写"达到 B2 的话，全球人才 2028-05-04 就可以递交"。评估日在 2027-03-26（B2 开始要求）之前还是之后，结果一样。
     - 同一天有几条的，先取不倚仗主申请人（先定居，或达到还不够的英语）的，再取年限短的。
     - **排不出日期的路线让位**：缺资料的、等主申请人信息的，不挡别的路线，也不让整栏变成信息不足。别的路线有日期的，照上面取，结论是不符合，`summary` 最后写"按全球人才路线定居，还排不出日期，原因见「Global Talent 连续 3 年或 5 年」一项"，随行的写"按……路线随主申请人定居，还排不出日期"。随行的自己有日期、而主申请人有一条路线排不出日期的，写"主申请人按全球人才路线定居，还排不出日期；补齐主申请人的信息以后，你随主申请人定居的日期可能更早"（`ForDependants.undated`）。没有一条路线有日期的，才按第 2 条的办法给结论。Life in the UK 没填不影响日期：年限以后才满的路线照给，`CL-KOL` 为 `UNKNOWN`，写进"仍待满足或确认"。
       - 例：2018-01-01 起是学生许可，2024-01-25 起是 Global Talent、没有填背书，2026-12-27 评估。按最短的 3 年今天也没满，所以日期是长居的 2027-12-04。Global Talent 早一天开始的，按 3 年今天已满，结论是信息不足。
       - 例：Skilled Worker 三段都是年薪 £30,000（2023-10-08 起），2027-03-26 评估，英语和 Life in the UK 都够。10 年最早 2033-09-10 才满，那天薪资已知不够；日期是长居的 2033-09-10。
     - **以后登记的另一条路线一起比较**（`recordedRoutes`）：登记在评估日以后开始的许可，换了路线、身份或年限依据（Global Talent 的背书、伴侣许可是 5 年还是 10 年、Private Life 的依据）的，把评估日挪到它开始那天重新算一遍（`contextOn`，算法见下面 `summary` 第 3 点），得到的路线和今天的各条一起按本条取。主日期以后才开始的、那天的路线不在建模范围内的不看；依据和今天的、也和前一天的都相同的，是续期，不算另一条路线，原来那条的推算里已经有了。中途换走、以后又换回来的照样看。
       - 英语等级、路线的叫法、主申请人还差哪几项，都按那天所在的路线读（`Candidate.ctx`）。第 7 条的特例也看候选自己的路线：以后才换到 BN(O) 的从那条起适用，今天是 BN(O)、以后换走的那条不适用。
       - 选中的，`summary` 先写"这个日期按你登记的某日起的某某许可推算"。它的检查项也列出来，居留年限那条写"你登记的某某许可某日才开始，按那时判断：……"，今天还没有持有，所以是 `FAIL`；今天的许可也用同一条检查项的，后面再写"按现在的许可判断：……"。`decidedBy`、`pathwayYears` 是那条路线的。
       - 那条路线排不出日期的，同上一点写进 `summary`，写明是登记的哪一段，检查项列出原因。
       - 同一路线以后换了年限不同的依据的（Global Talent、Private Life），原来的年限不能用到换了以后；那一段没有填依据的，当作没有变。
       - 例：Skilled Worker 2023-08-01 起，登记了 2027-01-31 换成 Global Talent（奖项），2026-12-30 评估。日期是 2027-01-31（SRC-021 GT 11.1(c)、GT 11.3(c)），不是长居的 2033-07-04。
       - 已知限制：今天的路线年限已满、只差英语，登记了先换走、再换回来，满 65 岁又正好落在换走的那一段的，日期偏晚。换回来的那段和今天是同一条路线，没有另算。例：英语 A2，2030-03-13 满 65 岁；Global Talent（奖项）2023-07-12 起，2028-09-28 换成年薪 £33,699 的 Skilled Worker，2030-11-15 换回来。2028-04-25 评估给的是长居的 2033-04-20，其实换回来那天就可以递交。倚仗这样的主申请人的随行家属也一样。
     - **今天的许可判断不了的，以后登记的照样看**（四类路线见上面“自己的定居条件没有收录的路线”）：
       - 今天没有什么可以定居的：持时间不计入长居的许可，或第一段许可还没有开始（`scopeOfLater`）。按以后登记的许可取日期，结论是不符合，`CL-SCOPE` 为 `PASS`，写明这样推算。
       - 今天能不能申请判断不了的，结论仍是信息不足，没有日期：自己的路线可能通向定居而没有收录，是没有填主申请人的随行家属，或许可已经到期、可能还有申请待决定。`CL-SCOPE` 的说明加一句"按你登记的 2027-09-01 起的技术工作者许可推算，最早是 2028-08-04，那时还要满足那条路线的其他条件"。那是长居的日期、今天又持有许可的，不再重复写。
       - 以后登记的也都不在建模范围内的，不变。
       - 已知限制：主申请人属于上面第二种的，他以后登记的路线不用来推算随行家属的日期。
       - 例：学生 2024-09-01 起，登记了 2027-01-01 换成 Skilled Worker、2030-01-01 换成 Global Talent（奖项），2026-12-27 评估。日期是 2030-01-01（SRC-021 GT 11.1(c)、GT 11.3(c)）。
     - **随行家属不必和主申请人在同一条路线上**（`onPrincipalsRoute`，任务 296）：伴侣、子女比主申请人晚换签的，按主申请人那时的路线算，不用等本人换。
       - 依据：SW 39.2(a)（SRC-004）、GT 27.2(a)（SRC-021）只要求最近一次是作为主申请人的伴侣或子女获批，SETF 10.3（SRC-022）、第 298 段 (ii)(a)（SRC-029）对子女也没有限定路线。
       - 主申请人持 Skilled Worker、Global Talent 的，伴侣和子女都这样算；持 Appendix FM 伴侣许可的，只有子女。主申请人已定居的，看他定居时的路线。
       - 伴侣的 5 年照旧只计 SRC-057 列出的路线，所以本人登记的是学生等随行许可的不算。子女没有年限要求，学生、毕业生、UK Ancestry 等随行许可也可以。
       - 第 298 段对已满 18 岁的，要持有或持有过以定居为目的的 Appendix FM 子女许可（298(ii)(b)、(vii)）。所以主申请人走 5 年伴侣路线时，子女申请那天已满 18 岁、登记的许可里到那天为止又没有以子女身份持有的 Appendix FM 许可的，`CL-FAMILY-CHILD` 为 `FAIL`；有过的照第 298 段算。主申请人还没有定居的，看他能申请的那天；已经定居的，看评估日。`CL-SCOPE` 把两种年龄的要求都写出来。
       - 两人最后一段许可都当作续签。只登记了主申请人接着换的许可、没有登记本人的，本人也按他的新路线算。
       - 主申请人在离开本人那条路线以前就能定居的，仍按原来那条路线算：假设他先定居，后来登记的许可就用不上了。
       - `evaluate` 给现行栏的时间线里，随行许可的 `route` 换成主申请人那时的路线，本人登记的记在 `ImmigrationEpisode.heldAs`（只由引擎填，问卷、网页、App 都不填）。长居的"当前路线满 12 个月"（LR 11.3）和改革栏仍看本人登记的许可。
       - 文字：`CL-SCOPE` 和随行那一条的 `assumptions` 写"登记的是技术工作者随行许可，主申请人持全球人才许可：……没有限定路线（GT 27.2(a)），所以不用先换到主申请人的路线"。日期靠主申请人以后换签的，`summary` 写"这个日期按主申请人登记的 2027-06-01 起的全球人才许可推算"；本人在那天以前也登记换到同一条路线的，仍写本人的。
       - 例：主申请人 2026-03-01 由 Skilled Worker 换成 Global Talent，伴侣 2023-09-01 起的 Skilled Worker 随行许可还没有到期。日期是 2028-08-04，原来是长居的 2033-08-04。
       - 不适用：BN(O) 要求持有该路线的许可（HK 57.2、59.1），主申请人在 BN(O) 上、本人不在的照旧算不了。已知限制：反过来，本人持 BN(O) 随行许可、主申请人已换到上面几条路线的，只算本人自己的 BN(O) 年限。
       - 已知限制：今天还不是随行、以后才以子女身份持学生等随行许可的，不问主申请人（`permissionWithPrincipal`，见下一点），所以不按这一点算，给的是长居的日期。今天就持这种随行许可的会问，也会算。
     - **以后登记的随行许可，按主申请人推算**（`permissionWithPrincipal`）：今天不是随行、登记了以后以随行身份持有的许可的，也读 `principal`，那条路线和今天就是随行的一样算。
       - `permissionWithPrincipal(timeline, date)` 从包的入口导出，网页、App 与引擎用同一个判断：要不要问主申请人，问的是哪一份许可。今天持随行许可的，返回今天这一份；否则返回 `date` 以后第一份、有一栏会按主申请人推算的随行许可；都没有的返回 `undefined`，不用问。返回的许可 `validFrom` 晚于 `date` 的，就是以后才随行。
       - 以后的随行许可，现行栏会按主申请人推算的：Skilled Worker、Global Talent，Appendix FM 的子女，BN(O) 的子女与 adult dependant relative。BN(O) 的伴侣和那时已满 18 岁的子女按自己的 5 年，不用问（§15.3）。改革栏还会按主申请人推算其他计入的路线（高增长企业、UK Ancestry、Private Life 等），也要问。学生等不计入的路线、保护类、Tier 1、"其他"不用问。
       - 在英国出生、主申请人已定居的子女（`skilledWorkerSettledChild`）是另一个条件，照旧。
       - 主申请人自己的停止原因（`shortCircuit`）只在今天就是随行时用到本人头上。以后才随行的，本人自己的路线照常给日期；倚仗他的那条不推算，`summary` 写"按你登记的 2027-09-01 起的技术工作者许可随主申请人定居，这里没有推算：主申请人的情况要先由受监管的移民顾问判断"。他领过公共福利的（PD-014），改革栏同样只在随行时才算待确认。
       - 请求没有带 `principal` 的，`summary` 写"……，填写主申请人的信息后才能推算"。这两句只在现行栏会按主申请人推算、那份许可又比主日期早开始时写。
       - 今天不是随行的人，`rules` 里也会出现 `CL-SW-PARTNER-5Y`、`CL-GT-DEPENDANT` 等项和 `principalNeeds`，结果里也会有 `principalSettles`，含义不变；说明写"你登记的某某许可某日才开始，按那时判断：……"。
       - 人今天正好出境的，不倚仗主申请人的路线（长居等）按本人自己核对，今天就是随行的也一样；原来会因为带了 `principal` 而没有日期。
       - **问卷**（`laterDependant`、`activePrincipal`）：今天不需要主申请人、登记了以后随行许可的，也问主申请人，并写明只用来推算那天以后的日期，可以先不填。问不问按最后填的模拟日期判断：日期改早以后才用得到主申请人的，填写的入口就放在填日期的最后一步，同样可以不填。没有填、没有填完的，问卷照样可以完成，草稿仍算已完成，也不带进分享链接；填完的才作为 `principal` 传入。主申请人的筛查答有犯罪记录的，他的部分到这里为止，不停本人的问卷：传入 `criminalRecord` 不为空、其余没有填的 `principal`（填了一半的签证不要传），由上面那句 `summary` 说明没有推算。
       - 假设比较把日期改到需要主申请人的那天，没有填完的同样当作没有填。
       - 例：学生 2024-09-01 起，登记了 2027-09-01 起的 Skilled Worker 伴侣许可；主申请人 2024-09-01 起持 Skilled Worker。2026-12-27 评估，日期是 2032-08-04，原来是信息不足。
     - **落选的路线写一句**：本来会比主日期早、但有条件已知不满足，或者按登记的许可和行程没有能递交的日子的，`summary` 写"按技术工作者（5 年）定居，条件不满足，原因见「Skilled Worker 5 年定居的依据与薪资（HC 791）」一项"，指到写明原因的那项（两项不满足的都写）；年限本身没有日子的，指到居留年限那项。只写候选里的第一条，今天的路线在前，以后登记的在后。
       - 不写的：年限满了也不比主日期早的（没有主日期时，和今天只差英语的那条比）；主日期已经按登记的下一段许可给、原来那条中途离开的；长居；已经写了"主申请人达到某级的话，你某日就可以递交"的；人今天在境外、那一项只显示在境外的。
       - 5 年伴侣路线与难民保护不按 Appendix Continuous Residence 计年限，登记的许可中途有空档或换了路线的，居留那项写明从哪天重新起算，或连续期间会中断（`completesFrom`）。
       - 例：2027-06-01 评估，Skilled Worker 2022-06-15 起、年薪 £30,000。日期是长居的 2032-05-18，并写上面这一句（SRC-814 SW 23A.3）。
  5. **等出来的豁免不算第 4 条说的"没有已知不够"**：那天已满 65 岁（EL 1.1(a)），或在英国已满 15 年、可能适用例外（EL 1.1(d)）的，不会让较早的时间条件日让位，那一天写进 `summary`。没有更早的日期时才用它作主日期，例如第 3 条的人、或只差英语的路线已经因第 4 条让位的人。
     - 例：Global Talent、A2、2029-09-01 满 65 岁。日期是 2028-05-04，写"等到 2029-09-01 再递交的话，你已满 65 岁，免英语和 Life in the UK"。
  6. **随行家属的日期倚仗主申请人、他到那天英语已知不够的**：照第 4 条参加比较，不因此让位，也不能让别的路线让位。结果写明前提：依据的那条规则为 `UNKNOWN`，`principalNeeds` 里 `CL-ENGLISH` 为 `FAIL`，`summary` 写"主申请人达到某级的话，你某日就可以递交"。
     - 主申请人今天就只差英语的，他自己没有日期（第 3 条），或日期是他满 65 岁那天。家属自己的日子在以后的，仍给那个日子，写明同样的前提；算出来就是今天的不给，写"主申请人达到某级的话，你现在就可以递交"。
     - 主申请人今天只剩待确认、因此没有日期的，同样处理：家属自己的日子在以后的，照给，写明前提是主申请人的哪几项得到确认；算出来就是今天的，仍是信息不足（第 2 条）。
  7. **当前许可是 BN(O) 的人（主申请人和随行）不同的地方**：
     - 第 5 条不适用：满 65 岁或满 15 年的那天算作"没有已知不够"，只差英语的时间条件日让位给它。主申请人是 BN(O)、日期是他满 65 岁那天的，第 6 条第二句也不适用，家属照旧随那天。
     - BN(O) 只要 B1，长居从 2027-03-26 起要 B2，所以按第 4 条比较时，只有 B1 的人常常是 BN(O) 优先于更早的长居。
  - 实现：`firstSkilledWorkerFiling`（第 1 条的薪资）、`canProject`（第 1、3 条）、`undecidedDay` 与 `withShortestPeriods`（第 2、4 条说的排不出日期）、`settles` 与 `exemptByThen`（第 4、5 条）、`leavesOpen`（同一天）、`withHeldPrincipal`（第 6 条第二、三句，`ForDependants.short` 与 `waiting`），比较在 `decide`。结论、检查项的名称和取值不变。
- **许可在满期以前到期的**（任务 293，`residence.ts` 的 `underSection3C`）：合格期可以从申请日后最多 28 天的任一天倒数（SRC-008 CR 1.1(b)）。在许可到期前递交的，申请待决定期间原许可照样延续（SRC-055 s 3C(1)–(2)），这段时间算作在相关路线上有许可的时间，不分哪条路线（SRC-057"Time spent on 3C or 3D leave"）。所以倒数的那天可以在到期日以后，日期不因为许可早几天到期而推后。
  - 适用于按 Appendix Continuous Residence 计年限的各条路线：Skilled Worker 5 年与 10 年（护工、Table 3 岗位单独计的合格期也一样）、Global Talent、BN(O)、UK Ancestry、Innovator Founder、Private Life、10 年家庭路线（SETF 4.1）、长居，以及 Skilled Worker、Global Talent 的伴侣和 BN(O) 的亲属。Appendix FM 5 年路线（E-ILRP.1.3）和难民保护各有自己的条文，不适用。
  - 递交日当天仍须持有这条路线的许可。到期日早于能递交的第一天的，照原来的假设：已经续期。
  - 到倒数的那天以前要离开英国的，不适用（s 3C(3)），日期照原来的算法。
  - 登记在后面的许可：同一条路线紧接着的下一段（续期、换岗位）照登记的算。换到别的路线的、隔了空档的，当作还没有取得，假设写"你登记的某日起的学生许可当作还没有取得：递交定居申请以后、决定以前，假设你不再申请别的许可"。
  - 日期倚仗这一点的，假设写明申请到哪一天须仍待决定，那条规则的 `sources` 另加 SRC-055、SRC-057（`citingSection3C`）；不倚仗的都不写。一同递交而倚仗主申请人的，家属的结果写主申请人的假设。
  - 一次性申请机会（SW 19.2(e)(ii)）的期限从满期日起算，提前递交的都在期限内，不受影响。
  - 例：各路线 2023-08-01 开始的，2028-08-01 满 5 年。最后一段许可不论在 2028-07-15、2028-07-31 还是更早、更晚到期，日期都是 2028-07-04；到期后转学生的也是。
- **各路线的日期、另一条路线的提醒**：
  - 等到能豁免的那天（各路线都适用，任务 288）：每条候选路线在自己最早可以递交那天英语已知不够的，再加同一路线的候选。把评估日挪到豁免能开始的那天重新算一遍，取那天以后能递交的第一天（`routesFrom`，算法见下面 `summary` 第 3 点）：
    - 65 岁生日（EL 1.1(a)、KOL 1.1(a)；2 月 29 日出生的，平年从 3 月 1 日算，`exemptAgeFrom`）；
    - 在英国满 15 年那天（EL 1.1(d)、KOL 1.1(d)，`fifteenYearsFrom`）：例外要另外确认，所以那天英语是 `UNKNOWN`。只用于 BN(O) 的伴侣、子女；其他路线的随行家属，主申请人要等到 65 岁（在那以前的各条路线英语都不够）的，或不晚于两人能一同递交那天（主申请人不先定居的话，`togetherOn`）的，也用。
    - 只看评估日起一个长居年限（10 年）以内，再远会给出几十年后的日期。有英语没有已知不够、推算到更远的候选的（长途离境使长居重新起算），看到其中最晚的日期为止；主申请人要等到 65 岁的，看到那天以后 10 年；`togetherOn` 更远的，看到那天。Life in the UK 在问卷里只有已通过、豁免、没填，没有已知不够，所以实际由英语触发。
    - 选中这种候选时，检查项写那一天的情形（"按预计申请日某日判断"）。
  - 随 BN(O) 主申请人定居的子女与 adult dependant relative：HK 57.3(a)、59.1(a) 要求主申请人同时按 BN(O) 路线获批，所以用主申请人 BN(O) 这条路线自己的日期（`principalDate`），主申请人的结论改走更早的长居时也一样，假设写明这一点以及主申请人先定居后本人再申请的可能（HK 57.3(b)、59.1(b)）。子女在主申请人的两个日期之间满 18 岁、排不出同一天申请日的，`CL-HKBNO-DEPENDANT` 仍为 `FAIL`，说明写出主申请人另一条路线的日期，以及获批后子女未满 18 岁就可以申请。§16.2 里 HK BN(O) 一行以本条为准。
  - 子女评估当天在境外、主申请人到返英那天已经定居的（`childBack`）：子女没有居留年限要求，回到英国就能申请，所以子女那一条规则按返英那天重新判（`rulesAtFiling`，主申请人是否已定居、子女年龄都按那天算），不是 `FAIL` 的给返英那天。英语与 Life in the UK 和其他预计日期一样按那天核对，那天已满 18 岁而没填或不够的写进"仍待满足或确认"。规则为 `FAIL` 的不给，假设写按那天核对的结果；BN(O) 子女那天已满 18 岁就属于这种，改按本人满 5 年（`adultBack`，主申请人有没有定居都一样），英语或 Life in the UK 没填、不够的也照给日期，写进"仍待满足或确认"。一直在英国、或返英以后才满 18 岁的也一样。主申请人返英那天还没定居的照原来的一同申请。Skilled Worker、Global Talent 与 Appendix FM 10 年路线的子女同样处理（`CHILD_RULES`）；Part 8 第 298 段（5 年路线）的子女这里不要求申请时在英国，不受影响。
  - `summary` 的写法（`otherRouteNote`）：
    - 顺序：先写差哪一级英语、哪条路线哪天可以递交，再写预计的 B2（`bnoB2Reminder`，说的是只有 B1 不够），最后写豁免的那一天（65 岁、15 年例外）或另一条路线（`otherRouteNote` 的 `then`）。提醒跟在豁免后面，会让人以为豁免也受影响。所选的就是凭 B1 的 BN(O) 时，提醒跟在"有 B1 就够"后面。
    - 说到的路线里有两条以上还没填 Life in the UK 的，先说这几条都要通过（`testForAll`），再比英语：只在其中一条后面写，会让人以为别的不用考。已通过、豁免的不提；等 15 年例外的路线可能连 Life in the UK 也免（KOL 1.1(d)），不算在内。
    1. 有比所选的早、只差英语的路线，或者有这样的路线而没有日期（各路线都适用）：写"达到某级的话，哪条路线从哪天起就可以递交"，那天另有待确认的一并列出（所选的是同一条路线、也有这一项待确认的，照样写；任务 294），有第二条的只写要求更低的。有日期的，再写所选的为什么用这一天（按现行规则等级已够、没有英语要求、那时已满 65 岁，或已满 15 年、有 A2 英语证书的话可能适用例外，EL 1.1(d)(ii)）。
    2. 否则，所选路线的英语或 Life in the UK 还没满足时，取下面最早的一种：满 65 岁以后能递交的路线（各路线都适用）；在英国满 15 年、可能适用例外的同类候选（任务 293）；另一条路线两项都够或不要求（各路线都适用，它还有别的条件待确认的一并列出）；BN(O)、英语没有填时，要求更低的路线。
    3. 满 65 岁以后能递交的路线，是把评估日挪到满 65 岁那天（那天不在英国或正好出境的，挪到返英那天）重新算出来的（`contextOn`：到那天已经到期的最后一段许可假设一直续签，仍有效的照申报的来，最近一个纳税年度的收入沿用），所以提醒里的日期引擎当天都认。
       - 重算是推算，不是真的在那天评估：`projectedFrom` 记着原来的评估日，不倚仗不晚于 2027-01-27 获批的续期，也不读那时还不可能有的拒签（第 24 节）。
       - 主申请人不重新评估，沿用原来推算的路线和日子，早于重算那天的，当作那天仍可递交，或已在原来那天先定居（第 24 节）。他没有答的题不会让随行家属的路线消失，包括他的长居早于 BN(O)、BN(O) 的日子要另外推算的（`principalDate`）。
       - 所选路线有递交期限的（SW 19.2(e)(ii)），过期后写另一条，例如"技术工作者（10 年）"。等到那天再递交、比主日期多出待确认条件的，也写"还要确认"；主日期本身就有的不重复。
       - 随行家属的日子倚仗主申请人先定居的（第 24 节），提醒写"前提是主申请人先按时定居（推算某日起可以申请）"；那天主申请人也能一同递交、要确认的不更多的（`alsoTogether`），不写这个前提。
       - 同一天有几条的，先取不需要这个前提的，再取没有待确认条件的，再取所选路线。
    4. 随行家属，主申请人只差英语（和没填的 Life in the UK）的（`principalNote`）：当作主申请人已经达到，把家属的路线重算一遍，比家属自己的各条路线都早的，写"主申请人达到某级的话，你某日就可以递交"；家属自己也差的，一并写出要到哪一级。主申请人要到的一级，两人一同递交的按那天算，他先定居的按他自己递交那天算；他别的待确认的接着写"还要确认：主申请人的「……」"（任务 294）。主申请人因此等到 65 岁、家属的日期就落在那天的，再写主申请人那时已满 65 岁。主申请人今天就只差英语、但还有别的待确认的，不按今天算：达到以后他的结果是信息不足，不是一个日期。
    5. 以上都没有写、而主日期本身要靠还不够的英语的，写清楚差哪一级（任务 288，`onDate`），与没有日期时的写法相同：
       - 只在到那天已知不够时写，没有填的、可能适用 15 年例外的不写。
       - 本人不够：写"达到 B2 的话，哪条路线主日期就可以递交"。所选的是长居、还有更晚但只要 B1 的 BN(O) 的，也写上，例如"达到 B2 的话，长居 2027-06-03 就可以递交；只到 B1 的话，BN(O) 2028-06-03 起可以递交"。
       - 随行家属的日期倚仗主申请人、他到那天英语不够：写"主申请人达到 B2 的话，你主日期就可以递交"，本人也差的一并写，本人可能适用 15 年例外的写"你适用满 15 年的英语例外"。上面第 1、2 点已经写了别的路线或豁免的，这句照写（任务 293）；第 2 点那句"按某路线，英语不够"由它代替。主申请人以后满 65 岁的，再写"主申请人等到某日再递交的话，已满 65 岁，免英语和 Life in the UK"。主申请人已定居的不写。
       - 另有待确认条件的接着写"还要确认：……"，主申请人的写"还要确认：主申请人的「……」"，写出是哪几项（`principalNeeds`），不写家属那条规则的标题；倚仗他先定居的只写那个前提。
  - 路线的叫法：长居、历史上的 UK Ancestry 许可（CR 1.1(d)）、BN(O)，其余用当前路线在问卷里的名称；Skilled Worker 有 5 年和 10 年两种，加注年限。

## 24. 推算时的四个假设：最后一段许可续接、主申请人先定居、定居申请没有被拒过、收入不变（任务 287）

推算以后的申请日时，两栏都把最后一段许可当作没有间断地续接；现行法律栏的写法是 `timelineAtFiling`，假设说明里写作"合格许可连续续接"。`SimulationResult.renewedCards?: { to }[]` 给出它的到期日，经 `adaptUkResult` 原样落到 `CountryResult.renewedCards`。字段的共同含义见 `docs/questionnaire-machine.md` 第 6 节。

- 随行的另给主申请人的最后一段；两人同一天到期只列一次。主申请人已定居的只给本人的。
- 只有最后一段这样续接。它以前登记的许可之间有空档、或换了路线的，推算照登记的算，与那天再评估一致（任务 293）：
  - 长居：LR 11.3 的"当前路线满 12 个月"看递交日持有的那条路线，不看评估日的。例如 10 年在 2029-04-08 满，2029-01-28 转到 Innovator Founder，日期是 2030-01-28，写进 `CL-LR-RESIDENCE-10Y` 的 `assumptions`。
    - 已知限制：一次长途离境期间换了许可、新许可又在返英以前到期的，日期可能偏早：推算时从换许可那天起算，到那天再评估时从返英日起算。例：2027-05-10 至 2029-02-12 在境外，2028-11-10 换成到 2029-01-27 为止的许可；2028-01-25 评估给 2038-10-13，应当是 2039-01-15。
  - 难民保护：满 5 年以前有空档、或转到别的路线的，从后来那段保护许可重新起算，那条规则的说明写明；后来没有保护许可的，没有日期（STP 1.3、STP 3.1，`protectionFiling`）。
  - 满 15 年的英语例外：空档以后重新起算，只空一天也一样（`fifteenYearsFrom`、`mayBeExcepted`）。EL 1.1(d)(i)（SRC-014，KOL 1.1(d) 跟着它）要求在英国连续 15 年持有许可，KoLL 3.2（SRC-025）写的是连续 15 年的 leave；Appendix Continuous Residence 只管它开头列出的各条路线的合格期，CR 4.1(d) 不算中断的几种情形（SRC-008）不能用在这里。到期前递交续签、等决定期间按 section 3C 延续的，那几天本来就有许可；登记成空档的按没有许可算，与同一个人的居留年限一致。难民保护与这一项的重新起算共用 `firstDue`。
- 最后一段许可在评估日已经过期的没有。路线是 `VISIT`、`SEASONAL_WORKER`、`UKRAINE_SCHEME` 的也没有：Long Residence 都不计（LR 11.1(a)，`LR_EXCLUDED`），没有一条路径会续接它们。
- 把评估日改到 `to` 以后再评估，当天没有许可，`CL-SCOPE` 是 `UNKNOWN`。要沿用推算时的假设，先改开始日最晚的那段许可，主申请人的同样处理：
  - `validTo` 改到足够晚的日期。不能只改到新的评估日：居留可以在申请后 28 天内满期（SRC-008 CR 1.1(b)），那几天要离境的不能倚仗 section 3C，离结束日不到 28 天的日期会被推后。网页"假如"写成新日期后 20 年，是现行规则最长的 10 年的两倍：新日期以后还有长时间离境的，10 年要从返英重新起算。这是假设，只表示那时许可仍在续接。
  - 原来的 `validTo` 填进可选字段 `recordedTo`，已经有 `recordedTo` 的保留原值。推算时 `timelineAtFiling` 也这样记，它把 `validTo` 改到递交日后 28 天：只续到递交日当天，从那天看又要多等一天才满期，同一句话里会出现两个相差一天的日期（任务 288）。有两条规则问的是原来那张许可本身到哪天为止（`recordedEnd`），续期后的是另一张许可：
    - Skilled Worker 5 年定居的申请期限，按 2027-01-27 持有的那张许可的到期日（SRC-814 SW 19.2(e)(ii)）。原来那张在 2027-01-27 以前就到期的，见下一条。
    - 两栏的过渡安排，要求合格期里有 2025-05-12 前申请获批的许可（SRC-814 SW 21.2(a)）。
  - 最后一段许可在 2027-01-27 以前到期的，那天持有的是续期后的许可：续期不晚于那天获批的，期限是新许可的到期日（SRC-815 §5.12"already holds"）；那天以后才获批的，是满期后 28 天。新许可的到期日不知道，所以说明里两种都写。评估日在满期 28 天以后的，按那时已经获批、新许可还没有到期算，最晚算到 2032-05-11：开工日不晚于申请后 3 个月，担保证书最长 5 年，许可再加 14 天（SRC-004 SW 5.1(c)、SW 18.1）。推算以后的申请日时不倚仗这次续期，按后一种算：选路线、`CL-SW-ONE-OFF` 的状态和第 23 节的提醒都是这样，说明里仍写两种情形，再写明按哪一种。所以推算出来的日子已过满期后 28 天的，`CL-SW-ONE-OFF` 是 `FAIL`；把评估日改到那一天，它就是递交日，不再是推算，才按那时已经获批算。原评估日与改日期以后是同一口径，不用另填什么。
  - 所以最后一段是 Skilled Worker 主申请人许可的（包括随行家属的主申请人），一定要填 `recordedTo`。不填，引擎把 `validTo` 当作许可本身的结束日，等于说原来那张许可一直没有到期：许可 2023-08-01 至 2028-07-31、年薪 £60,000 的，评估日改到 2028-08-30 仍是"可能符合，5 年"，而 5 年的申请期限 2028-08-29 已经过了，应当是 10 年。没有别的规则问这个日期，其他路线填不填结果一样。
- `recordedTo` 只在这样改答案时才填，问卷不问，用户自己填的许可没有这个字段。它会留在草稿和分享链接里；用户在问卷里改了这段许可的 `validTo`，就要把它清掉，新填的日期就是许可本身的结束日。题目或说明里要写这段许可到哪天的，写 `recordedTo`。模拟日期改回 `recordedTo` 或更早，或者用户在它后面又加了一段许可时，不需要这个假设：当作 `validTo` 就是 `recordedTo`、没有这个字段（网页 `neededAssumptions`）。这要按当前的日期推导，提交时才写回草稿；日期框里逐段键入会先出现别的日期，一变就改写会把假设丢掉。网页在这段许可的到期日旁边说明这不是用户填的、原来填的是哪天。

- 原评估日还没有开始的 Skilled Worker 许可，要带上可选字段 `planned: true`（主申请人的也一样）。引擎把评估日还没有开始的许可判为不是 2025-05-12 前申请的（SRC-814 SW 21.2(a)）；它只看新评估日，改到这段许可开始以后就会当作已经开始，`CL-SW-FIVE-YEAR` 与两条 `ES-TRANSITIONAL-*` 又变回待确认，与原来的结果不同。问卷不问这个字段；用户改了这段许可的开始日就把它清掉。用户答过"是否 2025-05-12 前申请"或填了 CoS 签发日的，仍以那个为准。

**主申请人先定居。** Skilled Worker 与 Global Talent 的随行伴侣、子女，Appendix FM 10 年路线的子女，与主申请人同日按本路线申请不了时，现行法律栏按主申请人先定居推算日期（SRC-004 SW 39.1(b)、SRC-021 GT 27.1(b)、SRC-022 SETF 12.1(b)；任务 288 前只有伴侣，且只算主申请人按 5 年定居的）。这几条只要求主申请人定居时持有本路线的许可，没有要求按本路线定居，所以主申请人按 10 年或长居先定居也算；Skilled Worker、Global Talent 的家属那时还要持有自己的随行许可；SETF 12.1(b) 没有这一条，推算时也取那时持有子女许可的一天，子女自己的日期不受影响。BN(O) 的亲属另有 HK 57.3、59.1，仍用主申请人 BN(O) 的日子（第 23 节）。

- 日期取主申请人最早能定居那天（任一路线，即主申请人自己的 `earliestDate`；他今天就只差英语的见第 23 节"主日期用哪一天"第 6 条）以后，家属本人最早能递交的那天。
- 到家属那天为止，主申请人可能有几次可以递交的申请（`ForDependants.applications`，各路线一次）。家属依据待满足、待确认最少的那一次，一样多的取最早的。例如 5 年定居还差薪资依据，但家属满 5 年以前主申请人的长居已经可以递交、什么都不缺，就依据长居。
- 主申请人的结论本来就按本路线、家属那天也能按同一年限一同递交、要确认的也不更多的，算一同申请，不用这个假设。主申请人今天就能申请、家属本人也已够条件的，没有日期：规则是 `UNKNOWN`，写明主申请人获批以后就可以申请。
- 主申请人在某条路线上的申请，只在还持有那条许可时才能递交（`PrincipalApplication.route`）；长居和按以前的 UK Ancestry 许可申请（CR 1.1(d)）不限。所以主申请人登记了以后换路线的（第 23 节），在原路线上能申请的日子，不能当作换了以后仍可申请。
  - 他能申请以后，登记的许可或行程又有变化的（换了路线、有空档、离境），不当作还能申请，改问他那天起能申请什么（`applicationsFrom`，把他的评估日挪到那天算）。
     - 长居：递交日要在当时的路线上满 12 个月（LR 11.3，SRC-005），中间有空档的，10 年也重新起算。
     - 其他路线：离开了那条路线就不能再按它申请；有空档、离境太久的，年限重新起算。
     - 推迟到以后才能递交的，当作另一次申请，那天还差哪几项也按那天算（`theirApplications`）。只是续期、短途出行的不受影响。最后一段许可到期以后按续上处理。
     - 例：主申请人 2025-01-01 起持 Global Talent（奖项），登记的许可在 2028-03-07 至 03-11 有空档。子女 2028-04-01 起才以子女身份随行的，日期是 2031-02-12，不是 2028-04-01。
  - 家属从主申请人最早能申请的那天往后找；能一同递交的日子以前，他还有别的申请的，再从那一次往后找，取最早的（`principalNext`）。
  - 例：主申请人 2017-03-01 起是学生，登记了 2027-09-01 换成 Skilled Worker，子女同时换成随行许可。他 2027-02-01 起可以按长居申请，但那时是学生，子女不能随他定居；换签以后要到 2028-09-01 才又能按长居申请，子女的日期就是 2028-09-01。
- Global Talent 主申请人以后换了年限不同的依据的，家属按他递交那天的依据算。
- `earliestDate` 用到这个假设的，`SimulationResult.principalSettles?: IsoDate` 给出假定的定居日：上面那一次申请最早可以递交、两人又都持有上述许可的第一天；没有用到的没有这个字段。它原样落到 `CountryResult.principalSettles`。
- 把评估日改到这一天或以后再评估，答案里主申请人还没有定居，家属的日期会推后，例如 5 年的期限过后变成主申请人满 10 年的那天。要沿用推算时的假设，把 `principalSettles` 填进主申请人的可选字段 `takenAsSettledOn`。这与许可有没有到期无关：两人的许可都还有效时也要填。引擎取主申请人从那天起按任一路线最早能递交的一次申请，同一天有几条的取待确认最少的（`withSettling`）。他已经当作定居，新评估日那天在别的路线上只差英语或只剩待确认的（第 23 节"主日期用哪一天"第 6 条），不再影响家属。主申请人在定居日以后、新评估日以前转到别的路线的，家属仍按定居日那天主申请人所持的许可判断（SW 39.1(b)、GT 27.1(b)、SETF 12.1(b)）；家庭路线是 10 年还是 5 年，也看那天的许可（`principalFamilyPermission`）。
- 假定的只是时间。主申请人其余的条件（英语、Life in the UK、薪资依据、是否被拒过）仍在那一天逐条核对，没有满足或待确认的列在家属那条规则（`CL-SW-PARTNER-5Y`、`CL-SW-CHILD`、`CL-GT-DEPENDANT`、`CL-FAMILY-CHILD`）的说明里，这条规则保持 `UNKNOWN`，与原来的结果相同（见下面"主申请人还差哪几项"）。是否被拒过也在内，所以主申请人的 `skilledWorkerFiveYear.refused` 要一起带上，新评估日不再问这一题也一样。
- 结果用到这个假设时，现行法律栏的 `summary` 写明假定的定居日，并说明主申请人自己的评估仍按还没有定居算。要显示在看得见的地方，不要收进折叠的条件里。
- 关于主申请人的题，问的是他定居那天的申请。填了 `takenAsSettledOn` 时，`skilledWorkerFiveYearFields(主申请人的时间线, 新评估日)` 给出的就是那一天的题，返回的 `date` 是那一天：是否被拒过、是否 2025-05-12 前申请（SW 21.2(a)）、来自担保方的收入（SW 23A.5）；`evaluate` 也只读那一天的答案。那天不晚于 2027-01-27 的，不会有被拒过这一题（SW 19.2(e)(i)）。
  - 答案让那次申请不成立的，例如被拒过、收入没有达到又没有别的依据，这个假设不起作用，按主申请人还没有定居算；只是推迟几天的，按推迟后的那一天算。
- 不要填 `settled`。那是用户答的事实，已公布改革一栏会改按主申请人已定居处理（PD-063），与原来的结果不同；`takenAsSettledOn` 只有现行法律栏里上面四条家属规则当作已定居。已公布改革一栏仍按还没有定居算，只是 SW 21.2(a) 的回答也取那一天的，前提是问的是同几段许可。评估日早于这一天，或者那天两人没有持有上述许可的，它不起作用。
- 问卷同样不问。主申请人的答案一改，包括筛查那一步的，就把它清掉；只有上面那次申请的题（`skilledWorkerFiveYear`）除外，改了仍留着。模拟日期早于这一天时当作没有。网页在"主申请人是否已定居"旁边说明这个假设（`principalSettledFirst`）：主申请人自己在那一天的结果看得出按哪条居留年限定居的（只有一条满期，或已符合条件、依据的就是那一条），写出那一条的标题，例如"Long Residence 连续合法居留 10 年"；看不出的只写已先定居。"此前没有被拒过"和"那次申请需要回答的题在问卷最后一步"，只在按 Skilled Worker 5 年定居、那一天又会问是否被拒过时写。那次申请的题列在问卷最后一步；"假如"里它与"当作已按时续期"是两个勾选框，可以分别取消，答案让它不成立时不显示。

**主申请人还差哪几项。** 各路线的随行家属（上面四条规则和 `CL-HKBNO-DEPENDANT`），日期随主申请人的，写出主申请人那天还有哪几项没有满足或待确认，用检查项的标题，整条规则为 `UNKNOWN`；整体结论和日期不因此改变。已公布改革一栏的 `ES-DEPENDANT-PATHWAY` 一样（SRC-001 p21、p29–p31；`principalToConfirm`）：主申请人有推算的日期时，列出他那条路径（`decidedBy`）在自己那天待确认的几项，已知不满足的没有日期，所以只会是待确认。到家属那天他已经豁免的（满 65 岁）不列；居留（`ES-RESIDENCE`）待确认的也不列，假设里另写着只是条件满期日。两栏都填 `principalNeeds`。

- 结果页写"前提是主申请人的「…」得到满足或确认"。一同递交的，按那一天核对主申请人在本路线上的条件（`ForDependants.openOn`；Skilled Worker 用 `pendingOnJointDay`，2027-01-27 以后问过是否被拒过、没有答的也算一项）；先定居的，按主申请人自己那一次申请核对。
- 到那天再评估，主申请人仍没有满足的，家属那条规则写"主申请人目前不能……定居（「…」还没有满足或确认）"，信息不足的写"待确认「…」"，是同样几项（`ForDependants.lacks`）：各条路线里取没有满足的最少、再取待确认最少的一条；居留年限只在没有别的缺项时才列。主申请人那时已有另一条缺项更少的路线的，只列那一条的。

**定居申请没有被拒过。** 2027-01-27 起递交的 Skilled Worker 定居申请被拒过的，不能再按 5 年申请（SRC-814 SW 19.2(e)(i)）。答案是 `skilledWorkerFiveYear.refused`，随行家属看主申请人的。

- 评估日不晚于 2027-01-27 时还不可能有这样的拒签，问卷不问，引擎也不读；推算以后的申请日时当作没有被拒过，`CL-SW-ONE-OFF` 仍可以是 `PASS`。评估日在这以后的读答案，没有答是 `UNKNOWN`。
- 这时推算出来的 5 年申请在 2027-01-27 以后的，把这个假设写进 `assumptions`（任务 288）：主申请人的写在 `CL-SW-ONE-OFF`，随行家属的写在 `CL-SW-PARTNER-5Y`、`CL-SW-CHILD`，指主申请人那一次申请。合格期全部为 Table 3 职业的（SW 21.3）不受拒签影响，不写。
- 所以把评估日改到 2027-01-27 以后再评估：用户答过的照用；原评估日没有问过的，填 `refused: false` 才与推算时相同；原评估日问过、用户没有答的不填，原来的结果也写着待确认。新评估日问不问，看 `skilledWorkerFiveYearFields(timeline, date)?.refused`。
- 这个答案是各人自己的（任务 296）。登记了以后随行许可的人，原评估日看的是本人，改到随行以后看的是主申请人，反过来也一样：各用各在问卷里的答案，不把一个人的带给另一个人。例：本人的申请被拒过、主申请人没有被拒过，以后随行，最早日期不受本人那次的影响。
- 这样填的 `refused: false` 另标 `refusedAssumed: true`，与用户自己的回答分开。引擎不读这个标记；分享链接带着它，问卷在这一题旁边说明"否"是假设，用户一改就清掉。再改日期时，带标记的当作没有答过。
- 网页"假如"把这一题放在日期下面，写明默认的"没有被拒过"是假设，用户可以改。改成被拒过的，主申请人不能再按 5 年定居，"主申请人先定居"随之不起作用。主申请人按别的路线先定居、那天各项条件都已满足的（例如长居），是否被拒过没有影响，不问，也不填（任务 293，`settlesDespiteRefusal`）；还有待确认的照旧问。

**收入不变。** 推算以后的申请日时，5 年伴侣路线的财务要求和已公布改革一栏的收入，都按最近一个已结束的 tax year 沿用（`withIncomeCarried`，两栏共用）。把评估日往后改，要看的 tax year 跟着往后挪，多出来的几年问卷没有问过，不处理就是"未填写收入"。

- 原评估日以前最近一个已结束的 tax year，本人或伴侣的收入填了任一项的，把那一行（`taxYear`、`earnings`、`partnerEarnings`）放进以后各年空着的行的可选字段 `assumed`，那几行自己的 `earnings`、`partnerEarnings` 仍留空。随行家属的主申请人同样处理。引擎读一年的收入时，空着的那一项取 `assumed` 里的（`incomeOf`），不用另外补数。
- 最近一年自己空着、但带着 `assumed` 的，不算没有填，照样往后沿用：取引擎读出来的数（`incomeOf`）。例如从 2029-02-01 的分享链接再推到 2030-02-01。
- 那一年问过、用户没有填的，以后各年照旧空着，不往前找更早的一年。用户自己填过的年度不动。
- `assumed` 不是答案，问卷不问。分享链接带着它；问卷里那几年仍是空的，旁边写明比较时当作多少、不是用户填的。用户改了任何一年的收入，就把这个人各年的 `assumed` 都清掉。
- 网页"假如"只在新评估日要看问卷没有问过的 tax year、又有收入可以沿用时，给一个勾选框，默认勾上。本人的收入改写启用时以它为准，伴侣的仍取 `assumed`。
- 改革栏用到沿用的收入时，`assumptions` 写明是哪个税年、多少钱（以后换了许可、再往后推算的，仍写用户填的那个税年），例如"以后各税年的收入按 2025-26 税年推算：本人 £40,000。收入变了，日期也会变。"登记的第一段许可在那个税年里才开始的（不是 4 月 6 日当天），那一年不满十二个月：达到最低收入的照样沿用，写明推算会偏低；没有达到的（个人 £12,571，或与伴侣合计 £25,142），改革栏不拿它推算，以后各年当作没有填，收入写待确认，说明原因（`isShortFirstYear`、`esIncomeOf`，任务 293）。判断放在读收入的地方，所以网页"假如"填的 `assumed` 不用另改，两处一致。

**已公布改革一栏的日期。** 今天有路径全部满足、或只剩待确认的，结论与说明照评估日。今天都不成立的，每条路径（3、5、10、20 年和难民的各条）按自己可以用的那天核对（任务 293，`earnedPaths`）：

1. **满期日**：那天所持许可的合格期（`esQualifyingResidence`）满该路径年限的第一天；今天已满的，就是评估日。以后登记的许可有空档、换了不能合并的路线（p25），或离境太久的，从后来那段重新起算（`firstDue`），`ES-RESIDENCE` 写明；那天所持的路线不能与今天的合并、或身份变了的，这条路径没有日期，见第 7 点。
2. **在满期日核对随申请日变的几项**，收入照上面沿用：
   - 年龄：`ES-ENGLISH-B2`、`ES-KOL` 与最低收入（未满 18 岁、已满 65 岁豁免，p15、p21），`ES-DEBT`（未满 18 岁的 child dependant 豁免，p29）。随行子女到那天已成年的，按成年人的要求核对，`ES-DEPENDANT-PATHWAY` 也按那天写。
   - 收入：3、5、10 年路径申请前的 4、5、7 个 tax year（p16），Protection Work and Study 合格期内的 3 个（p38）。
   - 那天的工作与许可：`ES-BRITISH-CONNECTION`、`ES-PUBLIC-SERVICE`、两条 `ES-TRANSITIONAL-*`；那天持 10 年伴侣许可或 Family and Private Life 的，没有 3、5 年路径（p23）。
   - 其他各项仍按评估日，public funds 另有 `publicFundsReassessmentDate`。
3. **满期日有一项不满足的**，取以后第一个都没有不满足的日子（`laterDays`）：每年 4 月 6 日（多一个已结束的税年，看到回看的各年都是沿用的为止）、以后登记的许可变化的那天、满 65 岁那天（评估日起 10 年以内，或不晚于各路径里最晚的满期日）。
   - 例：5 年居留已满，2025-26 税年才涨到 £60,000。日期是 2028-04-06，第三个达标的税年结束后的第一天。
   - 只因那天的税年还没有结束而待确认的（PD-006），不算不满足，仍取满期日，说明里另写"只算已结束的税年的话，某日起就够"。
   - 最近一个税年没有填的，以后各年空着；今天已知收入不够的路径不因此变成待确认，按以后换的许可推算时（第 7 点）也一样，主申请人同样（`staysShort`）；来英那一年不满十二个月的人例外，最低收入那一项仍是待确认。
4. **取最早的一条**。同一天有几条的，先取没有待确认项的，再取年限短的。几条 5 年路径总是同一天满期：英国公民的配偶没有填最近的收入，依据是 `ES-BRITISH-CONNECTION`，不是待确认的 `ES-EARNINGS-5Y`。20 年路径只给 public funds 或违规排除了较短路径的人（Table 1，p46）。都没有的，没有日期，例如最近一个税年的收入低于最低收入门槛、到满期日凑不够 5 年的。
5. **说明**：所选路径的几项写"按预计申请日某日判断"，别的路径写"按 5 年路径满期的某日判断"；与评估日结果相同的照旧，不重复。评估日够、到那天不够的（例如收入降了），接着写评估日的情形和原因；等到以后才够的，写满期日还差什么。`shorterPathwaysNotUsed` 按各路径满期日的结果列。
6. **随行家属**：满期日取本人年限与主申请人那天两者中较晚的；主申请人自己要等收入或年龄的，`familyEligible` 是他等到的那天。其余同上。
7. **以后换了身份或路线的，按那时的算**（`onLaterBasis`，任务 296）：登记在评估日以后开始的许可，和今天的相比身份变了（自己持有，或作为随行家属）、时间不能合并（p25），或从 10 年伴侣许可换到别的（3、5 年路径那时才开放，p23 注 9）的，今天那份许可的路径只算到换的那天；再把评估日挪到新许可开始那天重新算一遍，取最早的日期。
   - 选中以后那份的，结论是不符合，日期、`pathwayYears`、`decidedBy` 和检查项都是那份的，`summary` 写"这个日期按你登记的 2028-04-22 起的技术工作者许可推算"，和现行栏同一句。随行的按主申请人算（§23“以后登记的随行许可”），所以今天不是随行的人也会有 `ES-DEPENDANT-PATHWAY`。
   - 那份许可还没有持有，所以它的关键一项（`ES-DEPENDANT-PATHWAY`，不是随行的为 `ES-RESIDENCE`）是 `FAIL`。这一项和今天不满足的 `ES-ROUTE-GROUP`、`ES-RESIDENCE` 写"你登记的技术工作者许可 2028-04-22 才开始，按那时判断：……"，今天不满足的后面再写"按现在的许可判断：……"。
   - 年限到那天已经满、只剩别的待确认的，日期就是那份许可开始那天。
   - 两边都没有日期，以后那份又还判断不了的（例如没有填主申请人），`summary` 写"按你登记的 2027-09-01 起的技术工作者许可，还排不出日期，原因见「随主申请人定居（dependant）」一项"，并列出那一项。
   - 今天还有待确认的，结论照今天，不看以后的；第一段许可还没有开始的除外。
   - 不看的：不计入的路线（p24）、框架外的路线（另写一句，§23）、难民的随行家属（PD-067）。
   - 例：Skilled Worker 2023-05-20 至 2028-04-21，2028-04-22 起以子女身份随行，主申请人 2025-05-25 起持 Skilled Worker。日期是 2030-05-25。原来给本人满 5 年的 2028-05-20，改到那天再评估却变成 2030-05-25。
   - **主申请人以后换了的，随行家属同样按那时的算**（`principalKeeps`、`earnedOnLater`，任务 296）。主申请人今天的结果只用到他换的那天，两种情形算换了：
     - 时间不能与今天的合并（p25），或 3、5 年路径的有无不同（p23），或今天的时间不计入、以后才换到计入的路线。
     - 他最早能申请的那天以后，登记的许可换了路线、身份、职业（SOC）或有空档：登记了新的许可，说明那时还没有定居。只是续期的不算；那天以前就换的，已经算在他自己的结果里。
     - 换了的，把他的评估日也挪到新许可开始那天重新算，家属再从那天算起。`summary` 写"这个日期按你登记的 2028-05-17 起的宗教人士许可、主申请人登记的 2027-07-13 起的家庭与私人生活许可推算"，只写换了的那几份；两人同一天换到同一条路线的只写本人的。`ES-DEPENDANT-PATHWAY` 写"主申请人登记的……许可某日才开始，按那时判断"，或在本人那份后面写"主申请人某日起持……许可，这里按那时的路线算"。本人的居留和路线分组不受影响，照旧。
     - 没有日期、主申请人那时又没有可用的路径（例如换成学生），`summary` 同样写"还排不出日期，原因见……"。今天的检查项已经这样写的，不重复。
     - 例：本人 2028-05-17 起以伴侣身份随行，主申请人 2020-08-09 起是宗教人士，2027-07-13 换成 Private Life。日期是 2038-05-17（10 年）。原来把他今天的 5 年用在换路线以后的时间上，给 2033-05-17，改到那天再评估却变成 2038-05-17。
8. 改到那天再评估，结论一致。已知的例外：
   - 已知限制：主申请人先满期、伴侣晚几年才满期的（p31，Individual B），本栏没有"主申请人当作已定居"的假设。到伴侣那天再评估时，主申请人的收入按沿用已不够的（例如已满 65 岁，或 5 年内的工作不再符合），结果会变成不成立；结果页给的日期按主申请人自己那天先申请来算。他满期以后登记了新许可的见第 7 点。
   - 已停用的 public funds 到那天可能已移出回看期，可以走较短的路径。
   - Protection Work and Study 看整个合格期，问卷把合格期内的税年都问到（网页的 `visibleIncomeYears`，任务 293）：当天以 `MAIN` 身份持这条路线、`sustainedActivity` 为 `WORK` 的，除申请前 7 个税年，还往前列到这条路线的连续许可（`continuousRun`）开始后的第一个完整税年。多出来的几年标为选填，没有填的仍算没有填。随行家属、从事教育或培训的和其他路线只问 7 个。填过的都要传给引擎，分享链接也带着。离境太久、合格期重新起算的，会多列重算以前的几年，引擎不计。

**改评估日后要重新问的答案。** 这几组答案只对一个递交日有效，改日期以后不能沿用，也不要替用户假设达到。结果页推算日期时把它们写成待确认，或当作届时仍满足；改到那一天没有答，就是"信息不足"，或者没有日期。

- `skilledWorkerFiveYear` 的 `careEarnings`（SW 23A.5）与 `appliedBefore`（SW 21.2(a)），按递交日各存一份；`episodes[].skilledWorkerRowE`、`skilledWorkerChildBirth.filing` 和 `familyMaintenance`，各自只存一个日期的。新评估日问哪些，看问卷用的同几个函数（`skilledWorkerFiveYearFields`、`skilledWorkerSettlementFields`、`skilledWorkerChildBirthFields`、`familyMaintenanceFields`），随行家属连主申请人的一起看。
- 其他国家按同一办法处理的题，见 `docs/questionnaire-machine.md` 第 6 节“换了日期要重新回答的题”。
- 网页"假如"把问卷最后一步的这些题照样放在日期下面，默认"未填 / 不确定"。答案跟着日期走，换一个日期重新问，换回来还在；原评估日的答案不受影响。分享链接带着它们，回到问卷可以看到、可以改。供养与住宿里，"财务证据"和"住宿"两个是非题都带，没有影响结果的金额和家庭构成不带。
