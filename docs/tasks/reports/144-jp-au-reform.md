# 任务 144：日本与澳大利亚，改革文件调研查出的规则修正

实现者：Claude Opus 5.5（子 agent）。分支 `fable/144-jp-au-reform`。原文均于 2026-11-29 从官方渠道重新取得，快照放在私有快照库（`policy-sources/`），不进公开仓库。

## 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| 1700 | `Docs: 登记育成就労法施行期日与 2027-04-01 施行規則在留期间来源` | SRC-555、SRC-556；SRC-441 补定位。 |
| 1701 | `Feat: 日本参数补 2027-04-01 起企業内転勤2号与育成就労的最长在留期间` | `japanFull2026_11.longestPeriod`：`newStatusesFrom: '2027-04-01'`，`transfer2: 12`，`ikuseiShuro: 24`。 |
| 1702 | `Feat: 日本完整版永住按 2027-04-01 起的企業内転勤2号与育成就労判定` | 引擎与测试，见 §1.1。 |
| 1703 | `Feat: 日本完整版问卷加入企業内転勤2号与育成就労选项` | 问卷、文案、政策页来源链接与测试。 |
| 1704 | `Docs: 登记访客签证 8503 修正条例并补入籍居住要求部分豁免定位` | SRC-560；SRC-061 补 s22(2)；SRC-068 补 p16 §6.1。 |
| 1705 | `Feat: 澳大利亚参数补访客签证一律附 8503 的生效日与签证类别` | `auPublicCriteria.visitorNoFurtherStay`。 |
| 1706 | `Feat: 澳大利亚引擎补访客签证 8503 说明与入籍 s22(2) 部分豁免` | 引擎与测试，见 §1.2、§1.3。 |
| 1707 | `Feat: 澳大利亚问卷与政策页补访客签证 8503 说明与入籍 s22(2) 问题` | 问卷、政策页与测试。 |
| 1708 | `Docs: 任务 144 报告` | 本报告。 |

日本一组（1700–1703）与澳大利亚一组（1704–1707）分开提交，互不依赖；两组都改了 `apps/web/lib/sources.ts` 末尾，各加各的条目。

### 1.1 日本：2027-04-01 起的在留资格调整

**原文**

- 修正法：令和6年法律第60号（出入国管理及び難民認定法及び外国人の技能実習の適正な実施及び技能実習生の保護に関する法律の一部を改正する法律），公布 2024-06-21（SRC-555 入管厅「制度概要・関係法令」页；e-Gov 入管法修订列表同样记载）。
- 施行日：施行期日を定める政令（政令第三百四十号，SRC-555 PDF p1）定为令和9年（2027 年）4 月 1 日；附則第1条的部分规定另有施行日。PDF 未印公布日；同批的関係政令为令和7年政令第341号（e-Gov 记 2025-10-01 公布）。
- 修正后的入管法（SRC-441，已有快照）：別表第一の二 企業内転勤分为第1号（转勤从事技術・人文知識・国際業務的活动）与第2号（符合省令基准的机构为修得技能等而转勤，讲习并从事相关业务），新设育成就労；附則第7条：施行时持企業内転勤者视为持第1号，在留期间到原期满日；附則第8条：技能実習在留者的资格与期间なお従前の例。
- 施行規則 2027-04-01 版（SRC-556，令和7年法務省令第45号，2025-09-30 公布）別表第二：企業内転勤第1号 5年、3年、1年、3月；第2号 1年以内个别指定；育成就労 2年以内个别指定；技能実習一项删除。
- 永住指南现行文本（SRC-114 2026-10-01 改定，2027-04-01 起递交适用）注2：就労を目的とした在留資格不含「技能実習」「育成就労」「特定技能１号」「企業内転勤」及一部「特定活動」。企業内転勤没有分号，两号都排除。

**与调研摘要的差异**

- 摘要说"参数表没有反映"：属实的部分只有最长在留期间表（缺第2号与育成就労）。永住一般路径在新版指南下不计企業内転勤、育成就労已有实现（PD-134 与试点提示文字早已列出育成就労）；只是完整版问卷选不到这两类资格，引擎也只对企業内転勤做了排除。
- 摘要要求核对"育成就労在永住、高度専門職、归化各路径里是否计入就労资格年数"：
  - 永住一般路径：指南注2 明确不计，按此实现。
  - 高度専門職（70 点、80 点）与 J-Skip 路径：指南第3の6–8 只看持有点数或特别高度人才认定的年数，不涉及"就労資格"年数，育成就労与此无关，不需要新规则。
  - 归化：国籍法第5条与法务省 Q&A Q9（SRC-117）要求连续 5 年住所，且住所须合法，即须持有正当的在留资格；育成就労是合法在留资格，期间可计入这 5 年。政府答辩书（SRC-118）所说运用上原则在留 10 年的审查中，资格类型是否以及如何计入没有公开，这一点本就登记在 PD-137。本任务不新增 PD，也不改归化计算。

**规则改动**（`packages/engine/src/japan-full-pr.ts`）

- 现持资格为企業内転勤2号或育成就労、递交日早于 2027-04-01 的，"现持最长在留期间"不满足（该资格尚不存在）；之后按 12、24 个月判断。
- 一般路径（及国际保护路径借用的一般路径时间计算）：现持企業内転勤2号或育成就労的，与企業内転勤一样把新版范围的起点设为"尚未起算"（SRC-114 注2）。
- 现持企業内転勤（任一号）或育成就労的，最长期间一项的说明补"两类资格 2027-04-01 起才设立，此前的企業内転勤届时视为1号"。
- 问卷原有取值 `transfer` 不变（旧草稿、旧分享链接含义不变），标签改为"企業内転勤（2027-04-01 起视为1号）"；新增 `transfer2`、`ikuseiShuro` 两个选项。没有新增或改名问卷字段，日本游戏（工程师、配偶两个角色）不需要同步。

**测试**

- `packages/engine/test/japan-full.test.ts`：`%s, created on 2027-04-01, does not count under the revised guideline`（transfer2、ikuseiShuro）；`longest period for %s with %i months on %s (SRC-556 別表第二)`（8 组：两类资格施行日前后与各自上限，企業内転勤 60 个月仍满足）。改代码前先跑，10 条全部失败。
- `apps/web/test/japan-questionnaire.test.tsx`：`a shared %s status keeps its 2027-04-01 longest period and is not a qualifying work status`（transfer、transfer2、ikuseiShuro 三组：选项渲染、分享编码回读、最长期间满足、新版就労资格年数不满足）。

### 1.2 澳大利亚：访客签证一律附 8503（F2026L01503）

**原文**（SRC-560，正文与 Explanatory Statement）

- Migration Amendment (Preventing Further Stay for Visitor Visas) Regulations 2026，2026-11-12 制定，s 2：全文 2026-11-28 施行。
- Sch 1 items 1–3：600.611(3)(a)、(3)(b)、(4)，Tourist stream 一律附 8503；item 4：600.613 Business Visitor stream 必须附 8115、8201、8503；item 5：601.611（ETA）、651.611（eVisitor）加入 8503。Sponsored Family、Approved Destination Status、Frequent Traveller 三个 stream 原本就必须附（ES）。
- item 6（Sch 13 Part 171 item 17101）：适用于施行日或之后**提出申请**的签证；ES 说明不溯及现持签证者。
- 豁免：ES 写明不影响按 reg 2.05 豁免 8503 的权力，只有 protection visa 不受限制。reg 2.05(4)（获签后出现无法控制、导致情况重大改变的 compelling and compassionate circumstances，书面请求）与 (4AA)（打算申请技术类签证）见 SRC-200；ss 41(2)(a)、(2A)、46(1A) 见 SRC-069。引擎原有说明"若 8503 等条件限制本次申请，递交前须已获豁免"与此一致。

**与调研摘要的差异**

- 摘要说"访客签证一律附加"：原文覆盖 600 全部 stream、601 ETA 与 651 eVisitor 三类，不止 600。
- "按申请日还是签发日"：按申请日（2026-11-28 或之后提出的申请）。
- 例外：条例本身没有例外；唯一出口是 reg 2.05 豁免，及 protection visa。
- "境内转 820 须先获豁免"：原文不是专门针对 820，而是限制保护签证以外的所有实质签证；820 是其中之一。对普通访客而言，豁免依据是 reg 2.05(4)，(4AA) 只针对技术类签证；另有 (4AB) 等依据，见审核修正（review144-3）。

**规则改动**：引擎判定逻辑不变（仍按用户自报的 8503 状态）。`withNoFurtherStay`（`packages/engine/src/australia-check.ts`）在境内递交时的说明后补一句，日期与签证类别取参数 `visitorNoFurtherStay`，来源加 SRC-560 两条定位。问卷 8503 问题加提示（`au.form.noFurtherStayHint`）；政策页变更记录加 2026-11-28 一条（`au.policy.visitorChange`／`visitorSummary`），来源链接补 SRC-560。

**测试**：`packages/engine/test/australia-full.test.ts` `onshore lodgement notes that visitor visas applied for from 2026-11-28 always carry 8503`（境内有说明与 SRC-560，境外没有）；`apps/web/test/australia-questionnaire.test.tsx` `the no-further-stay question explains the 2026-11-28 visitor visa change`；`apps/web/test/australia.test.tsx` 政策页渲染加 SRC-560 与变更记录标题的断言。

### 1.3 澳大利亚：入籍一般居住要求 s22(2) 部分豁免

**原文**

- Australian Citizenship Act 2007 现行合订本：2026-11-29 经 legislation.gov.au 版本接口（`versions/find(titleId='C2007A00020',asAtSpecification='Latest')`）核对，Compilation No. 37（2026-06-04）仍是现行与最新版本，无未合并修正，与已有快照 SRC-061 相同，没有重新下载。
- s22(2)（标题 Partial exemption—person born in Australia or former Australian citizen）：(a) 在澳大利亚出生，或 (b) 申请前任何时候曾是澳大利亚公民的，s22(1)(a)（申请前 4 年在澳）与 (b)（其间不曾是 unlawful non-citizen）不适用。
- SRC-068 SOP p16 §6.1（印刷页 19/32，图像页）：适用部分豁免的申请人"只须满足 s22(1)(c)"，即申请前 12 个月以永久居民身份在澳；含丧失或放弃公民身份者。

**与调研摘要的差异**：摘要称"一般居住要求部分豁免"，与原文一致；条号是 s22(2)。豁免只针对 (1)(a)、(b)，(1)(c) 最后 12 个月永居与 (1B) 90 天出境上限照旧。原引擎的"未检查"清单把 s22(2) 列为不检查，属实。

**规则改动**

- 试点时间引擎（`AuRequest.citizenshipPartialExemption`）：为真时，4 年在澳、4 年出境合计、4 年合法居留三项不再作为条件（检查项写明"此项不适用（s22(2)）"，来源加 SRC-061 s22(2)、SRC-068 p16 §6.1）；最后 12 个月永居、90 天出境与年龄照旧。未检查清单改为只列部长裁量（s22(4A)–(11)、s22A–22C）。
- 完整版（`citizenship.bornInAustraliaOrFormerCitizen`）：经 `citizenshipTimeRequest` 传给时间引擎；监禁、收容一项（s22(1C)）在豁免下视为满足——(1C) 的效果只是"视为不满足 (1)(a)"，而 (1)(a) 已不适用，SOP 也写"只须满足 (1)(c)"。说明文字与定位相应改写。
- 问卷入籍一步加一问"在澳大利亚出生，或递交前曾是澳大利亚公民"。未回答按否：旧草稿、旧分享链接没有这一项，结论不变。澳大利亚游戏两个角色走 191，不涉入籍，游戏草稿不带这一项，回读一致，不需要同步。
- 政策页规则目录加一个 s22(2) 探针，使相应来源出现在目录里。

**测试**：`packages/engine/test/australia-family.test.ts` `s22(2): born in Australia or a former citizen (%s) needs only the final permanent residence year`（未答、否、是三组；是：三项时间检查与监禁一项满足、整体 MET；否与未答：4 年、合法居留与监禁不满足）、`s22(2) still requires 12 months as a permanent resident with at most 90 days away`；`apps/web/test/australia-questionnaire.test.tsx` `the s22(2) answer defaults to no, so older drafts and shares keep their citizenship result`（旧分享回读不含该项、结论不变；在问卷中答"是"后分享回读与结论）。改代码前先跑，"是"一组与 8503 说明一条失败，其余（否、未答、仍须 12 个月）按原结论通过。

## 2. 怎么验证的

- 改代码前后分别跑相关单测（见各节"测试"）。
- 完整验收：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build`，日志 `<scratchpad>/gate-144.log`，退出码 0。测试：policy-data 67、engine 6189（1 skipped）、game 1616、web 1385、scripts 28，全部通过；英国平衡测试未超时；build 完成静态导出。
- e2e：`cd apps/e2e && E2E_PORT=4514 npx playwright test tests/japan.spec.ts tests/japan-game.spec.ts tests/australia.spec.ts tests/australia-game.spec.ts --project=desktop --reporter=line`，日志 `<scratchpad>/e2e-144.log`，26 passed，退出码 0；跑前确认端口空闲，跑完删除 `apps/e2e/test-results`，端口已释放。
- 快照 SHA-256 用 `shasum -a 256` 计算后写入登记表。

## 3. 没做或没验证的

- 施行期日政令的公布日：PDF 未印，e-Gov 没有收录该政令，登记表只写政令号与施行日。
- 修正法本身（令和6年法律第60号原文 PDF、新旧对照条文）与法務省令整备省令（15 MB PDF）没有另存快照；条文以 e-Gov 合并后的 2027-04-01 施行版（SRC-441、SRC-556）为准。
- 没有在浏览器里做视觉验收（问卷只加了一个选项、一个是否问题和一段提示）。
- SOP §6.1 是图像页，靠渲染后人工阅读，没有文字层可供检索；其后一段按 s. 47E(d) 删节，内容未知。

## 4. 发现与建议（范围外，未实现）

- 2027-04-01 起，持企業内転勤第2号、特定技能1号、育成就労者的配偶与子女不能取得家族滞在（修正后別表第一の四 家族滞在）。日本完整版问卷的家族路径没有按主申请人资格核对这一点，可另开任务。
- 澳大利亚问卷的 8503 问题只问"是否受限"，不问访客签证的申请日；若要从签证历史自动推断 8503，需要在签证记录里加 600、601、651 与申请日，属于新功能。
- 归化"原则在留 10 年"是否有资格类型要求仍未公开（PD-137），育成就労的年数如何计入取决于此。

## 审核修正（review144-1）

### 做了什么

| PROGRESS | commit | 内容 |
|---|---|---|
| 1709 | `Fix: 日本两类新资格按生效日先行判定并不适用三年过渡（review144-1）` | 问题 1、风险 1、建议（日本部分）。 |
| 1710 | `Fix: 澳大利亚 s22(2) 豁免不依赖首次入境日，8503 文案按原文范围统一（review144-1）` | 问题 2、3、4，建议（澳大利亚部分与来源登记）。 |
| 1711 | `Docs: 任务 144 报告补审核修正（review144-1）` | 本节，以及上文归化一句的改写。 |

- **问题 1（日本）**：现持企業内転勤2号或育成就労、递交日早于 2027-04-01（SRC-555）时，资格还不存在。这一判断先于自报"资格有效"与"官署确认最长期间"：在日身份一项与最长期间一项都不满足。最长期间的说明改为"施行时仍持有旧企業内転勤资格的人视为第1号，沿用原到期日"（SRC-441 附則第7条）。
  - 测试：`%s cannot be held before 2027-04-01, whatever the self-report or confirmation says (review144-1)`（引擎）；`a %s status confirmed for a filing before 2027-04-01 is not met in a share or a what-if date change (review144-1)`（问卷，覆盖分享回读与对比页把递交日拨回 2027-03-31 两种入口）。
- **风险 1（日本）**：两类新资格不走三年过渡，只按 SRC-556 別表第二的上限（12、24 个月）判断。测试：`the three-year transition does not override the statutory maximum for %s (review144-1)`。
- **问题 2（澳大利亚）**：勾选 s22(2) 后，4 年在澳、4 年出境合计、4 年合法居留三项与监禁一项（s22(1C)）直接给出豁免结论，不依赖签证、出境或首次入境记录是否齐全。
  - 没填首次入境日时，以最早一份签证的起始日作为记录起点，只用永久签证与出境记录判断最后 12 个月永居与 90 天出境。
  - 问卷的首次入境日加提示"在澳出生、没有首次入境记录的可留空"；勾选豁免且首次入境日为空时，出境记录不再报"早于首次入境"。
  - 测试：`s22(2) without a first arrival date uses the permanent visa and trips only (review144-1)`（无出境为 MET；离境 95 天时 90 天一项为 NOT_MET）；`s22(2) exempt checks do not depend on the residence history being complete (review144-1)`；`with the s22(2) answer a first arrival date is optional and trips need none (review144-1)`（问卷）。
- **问题 3（澳大利亚）**：引擎说明、问卷提示与政策页摘要统一为：自最近一次入境以来持有过附 8503 签证的人（包括入境后在境内获批的），在境内申请保护签证以外的实质签证（substantive visa，如 820）须先获豁免；过桥签证不属于实质签证（SRC-069 s5(1)）。
  - 生效日与签证类别改为从参数 `visitorNoFurtherStay` 填入（`withVisitorPolicy`），文案里只留占位符。
  - 来源登记补上改革前 600.611(2)：Tourist stream 中经 cl 600.224 获批担保的申请人已经必须附 8503；同时补了限制范围的说明。
  - 测试：引擎 `onshore lodgement notes that visitor visas applied for from 2026-11-28 always carry 8503` 加中英文范围断言；问卷 `the no-further-stay question explains the visitor visa change from the policy parameters (review144-1)`；政策页渲染断言日期、类别与范围。
- **问题 4（澳大利亚）**：s22(2) 一问只在评估入籍或同时评估全部路径时显示、参与评估、进入分享链接。选了其他路径时，本地草稿保留答案，但不评估、不分享；这和问卷里按步骤隐藏答案的现有做法（`activeAustraliaAnswers`）一致。测试：`the s22(2) question for %s is shown, assessed and shared only when citizenship is assessed (review144-1)`（191 不显示也不进分享；入籍与全部路径都显示并分享）。
- **建议**：
  - 日本问卷选项不再在文案里重复生效日。
  - 日本政策页变更记录加"企業内転勤分为第1号与第2号，新设育成就労"一条，两类资格的最长在留期间从参数填入（测试 `Japan policy changelog describes the 2027-04-01 statuses with their maximum periods from the parameters (review144-1)`）。
  - `docs/SOURCES.md` SRC-061 里"s22(2) 起试点不建模"改为"s22(2) 部分豁免自任务 144 起建模，其余豁免与部长裁量不建模"。
  - 归化一句已区分 SRC-117 Q9 与 PD-137（见 §1.1）。
- **风险 2（日本家族滞在）**：按协调员决定不做，保留在 §4。

### 怎么验证的

- 每项先写测试并确认失败（日本：引擎 4 条、问卷 2 条、政策页 1 条；澳大利亚：引擎 3 条加 1 条断言补充，问卷 3 条，政策页断言），再改代码。
- 完整验收：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build`，日志 `<scratchpad>/gate-144-review1.log`。退出码 0；测试 policy-data 67、engine 6196（1 skipped）、game 1616、web 1392、scripts 28 全部通过，build 完成。
- e2e 四份 spec（端口 4514），日志 `<scratchpad>/e2e-144-review1.log`。26 passed，退出码 0；跑前确认端口空闲，跑完删除 `apps/e2e/test-results`。

### 没做或没验证的

- 没有做浏览器视觉验收。
- 风险 2 不做。
- 无首次入境日的人以最早签证起始日作为在澳起点。这对在澳出生的人只影响永久签证之前的日子，而豁免后这些日子不参与判断；对在境外出生、曾是公民、又没填首次入境日的人，可能把入境前的日子算作在澳。问卷提示已限定只有在澳出生的人才留空。

## 审核修正（review144-2）

### 做了什么

| PROGRESS | commit | 内容 |
|---|---|---|
| 1712 | `Feat: 日本问卷两类新资格选项按参数显示生效日（review144-2）` | 建议：企業内転勤2号、育成就労选项旁显示 `newStatusesFrom`（2027-04-01），文案只留占位符。测试：`a shared %s status keeps its 2027-04-01 longest period and is not a qualifying work status` 增加生效日断言。 |
| 1713 | `Fix: 澳大利亚 s22(2) 一问移到首次入境日旁并区分在澳出生与曾为公民，8503 豁免改引 reg 2.05（review144-2）` | 问题 1、问题 2、风险。 |
| 1714 | `Docs: 任务 144 报告补审核修正（review144-2）` | 本节。 |

- **问题 1（第一步拦住在澳出生者）**：
  - s22(2) 一问从入籍一步挪到第一步，紧挨首次入境日，只在评估入籍或全部路径时显示。答案仍存在 `citizenship.bornInAustraliaOrFormerCitizen`，字段名和存放位置不变，第一步的校验一并检查。
  - 选"在澳大利亚出生"后，首次入境日可留空，出境记录不再报"早于首次入境"。
  - 测试：`from a blank draft, someone born in Australia with a past trip and no first arrival reaches a citizenship result (review144-2)`。按审核的入口复现：空白草稿，选入籍，留空首次入境日，填一趟已结束的出境，先确认第一步报错；再在同一步回答豁免，逐步校验到最后一步都通过，分享回读后入籍五项时间检查都为 MET。
- **风险（境外出生的前公民漏填首次入境日）**：
  - 原先这一问是是否题，没有区分两种情形。现在改为三个选项："在澳大利亚出生"、"曾为澳大利亚公民"、"都不是"（`born-in-australia`／`former-citizen`／`none`）。
  - 引擎分不清永久签证是不是在境外获发，所以选"曾为公民"且首次入境日留空时，最后 12 个月永居与 90 天出境两项输出 `UNKNOWN`，说明里请用户填写首次入境日。"曾为公民"时出境记录仍要求先填首次入境日。
  - 首次入境日与这一问的提示都写明"境外出生者请填写首次入境日"。
  - 测试：`a former citizen with first arrival %s cannot have the final permanent residence year assumed (review144-2)`，用审核的例子：2025-06-01 境外获签，2026-04-01 首次入境，2026-11-23 递交。填首次入境日时最后 12 个月为 `NOT_MET`、整体为 FUTURE；留空时为 `UNKNOWN`。
  - 字段从是否题改成选项后，取值随之改变。这个字段只在本 PR 里出现，还没合并上线，线上没有用旧取值 `true` 保存的草稿或分享链接。
- **问题 2（8503 豁免条款）**：
  - 问卷提示（中英）改为引用 reg 2.05，分列两种情形：(4) 是获签后发生、本人无法控制并导致情况重大变化的 compelling and compassionate circumstances，适用于包括 820 在内的任何签证；(4AA) 是确有意申请 General Skilled Migration 签证（reg 1.03 定义含 189、190、485、491 等）或 186、187、188、191、482、494 类签证。
  - 模拟器覆盖的 186、189、190、191 都在 (4AA) 之内；820、858、155 不在 (4AA) 之内。（review144-3 更正：这里原写"只能走 (4)"不准确。reg 2.05(4AB) 为符合 reg 2.06AAB(2) 的 Safe Haven Enterprise visa 现持有人或前持有人另设豁免依据，2.06AAB(1) 的清单含 820、858。）
  - 引擎说明和政策页摘要同样注明 reg 2.05。
  - 原文核对：legislation.gov.au 版本接口显示最新合订本为 Compilation No. 293（F2026C01242，2026-11-13），reg 2.05 全文、reg 1.03 GSM 定义与 SRC-200 快照（Compilation 292）逐字一致。2026-11-28 起的现行版另含未合并的 F2026L01503、F2026L01607、F2026L01609，后两者的正文未涉及 reg 2.05。因此只在 SRC-560 备注里补定位，没有新存快照。
  - 测试：`the 8503 hint cites reg 2.05 and places (4) and (4AA) under their own circumstances in %s (review144-2)`；引擎 `onshore lodgement notes ...` 与政策页渲染加 reg 2.05 断言。

### 怎么验证的

- 每项先写测试并确认失败，再改代码。
- 完整验收：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build`，日志 `<scratchpad>/gate-144-review2.log`。退出码 0；测试 policy-data 67、engine 6199（1 skipped）、game 1616、web 1395、scripts 28 全部通过，build 完成。
- e2e 四份 spec（端口 4514），日志 `<scratchpad>/e2e-144-review2.log`。26 passed，退出码 0；跑前确认端口空闲，跑完删除 `apps/e2e/test-results`。

### 没做或没验证的

- 没有做浏览器视觉验收。
- F2026L01607（Onshore Application Charge and Other Measures）与 F2026L01609（Working Holiday 抽签 and Other Measures），都在 2026-11-28 进入现行版：只确认了两者正文没有改动 reg 2.05，其余内容没有核对。

### 发现与建议（范围外，不实现）

- F2026L01607 在 reg 1.03 加入 onshore application charge 定义（指向 reg 2.12C(10)），可能影响澳大利亚境内递交的收费；F2026L01609 的 "Other Measures" 部分也未核对。建议另开任务对照这两份条例检查澳大利亚的费用与各路径规则。

## 审核修正（review144-3）

### 做了什么

| PROGRESS | commit | 内容 |
|---|---|---|
| 1715 | `Fix: 澳大利亚 8503 豁免区分 reg 2.05(4) 与 (4AA) 并按 2.07AG 判定（review144-3）` | 问题 1、问题 2、风险、建议。 |
| 1716 | `Docs: 任务 144 报告补审核修正（review144-3）` | 本节，以及上文"820、858、155 只能走 (4)"的更正。 |

- **问题 1（(4AA) 豁免被用于境内 820）**：
  - 原文：reg 2.07AG(1) 规定，8503 按 reg 2.05(4AA) 获豁免的人，只能有效递交 General Skilled Migration 签证（reg 1.03 定义的 13 个类别）以及 186、187、188、191、482、494 类签证；(2) 对按 (5A) 豁免的 8534 作同样限制（SRC-200；Compilation 293 逐字一致）。
  - 现有答项结构允许不加新题，就把"已获正式豁免"拆成"按 reg 2.05(4) 等不限签证类别的依据获准"（`waived-general`）和"按 reg 2.05(4AA) 或 (5A) 获准（只可递交技术类签证）"（`waived-skilled`）。原取值 `waived` 保留，表示依据未说明。
  - 清单放进 policy-data 参数 `skilledWaiverVisas`，附 SRC-200 reg 1.03、2.05(4AA)、(5A)、2.07AG 定位。引擎的境内递交检查（`withNoFurtherStay`）按本次申请的签证类别判断：
    - `waived-skilled`：186、189、190、191 满足；820、858、155 不满足。
    - `waived-general`：都满足。
    - 旧取值 `waived`：对清单内的签证保持原结论（两种依据都有效，结论相同）；对清单外的签证回到"待确认"，以免把 (4AA) 豁免误判为有效。
  - 清单外的签证在结果说明里加一句："按 reg 2.05(4AA) 获准的豁免不适用于本签证（reg 2.07AG(1)）"。问卷提示和政策页摘要同步写明这项限制。
  - 测试：
    - 引擎 `a 186 lodged onshore accepts an 8503 waiver %s (review144-3)`（三种取值都满足）。
    - 引擎 `an 858 lodged onshore cannot rely on a (4AA) waiver (review144-3)`。
    - 820 的 `onshore-status` 用例：`waived-skilled` 不满足，`waived-general` 满足，`waived` 待确认。
    - 问卷 `an older answer "waived" keeps the result for %s only where a (4AA) waiver also counts (review144-3)`（旧分享回读：186 满足、858 待确认，问卷提供两个新选项）。
    - 原有两条把 `waived` 当作通用豁免的引擎测试，改用 `waived-general`。
- **问题 2（问卷把豁免写成只有两种）**：中英文提示改为"访客签证持有人常见的两项依据"，并注明另有 reg 2.05(4AB)（Safe Haven Enterprise visa 现持有人或前持有人）等依据，不在本模拟范围。(4AB) 与 2.06AAB(1)、(2) 已回原文核对，两版合订本逐字一致，SRC-560 备注补了这两条的定位。报告上文的绝对表述已更正。测试：`the 8503 hint lists the (4AA) visas from the parameters, is not exhaustive and limits a (4AA) waiver in %s (review144-3)`。
- **风险（新分支盖过已有居住豁免）**：已有的居住豁免 `residenceOverride`（未成年人，或已确认适用法定替代居住依据）现在优先于"曾是公民而缺首次入境日→`UNKNOWN`"。测试：`for %s, an existing residence override outranks a missing first arrival (review144-3)`（未成年人与已确认替代依据两个探针，最后 12 个月两项都为 MET）。
- **建议**：
  - 中英文 8503 提示与政策页摘要用占位符，由 `withAustraliaPolicy` 从参数填入 (4AA) 清单、访客签证生效日与类别；s22(2) 提示里的"12 个月"取自 `citizenshipPermanentMonths`。
  - 只评估 191 等非入籍路径时，首次入境日改用不指向"下一问"的提示（`au.form.firstArrivalHintPlain`）。测试：`the first arrival hint only points to the s22(2) question when it is shown (review144-3)`。
  - 原 review144-2 的提示断言改为按参数填入后的文字。
- 日本部分这一轮没有改动。

### 怎么验证的

- 每项先写测试并确认失败，再改代码。
- 完整验收：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build`，日志 `<scratchpad>/gate-144-review3.log`。退出码 0；测试 policy-data 67、engine 6208（1 skipped）、game 1616、web 1400、scripts 28 全部通过，build 完成。
- e2e 四份 spec（端口 4514），日志 `<scratchpad>/e2e-144-review3.log`。26 passed，退出码 0；跑前确认端口空闲，跑完删除 `apps/e2e/test-results`。

### 没做或没验证的

- 没有做浏览器视觉验收。
- (4AB) 依据（Safe Haven Enterprise visa）不建模。问卷没有对应选项；这类用户可以选"按 reg 2.05(4) 等不限签证类别的依据获准"。

## 审核修正（review144-4）

协调员已把最新 main 合入本分支（`148ad3d5`），本轮在其上修改。

### 做了什么

| PROGRESS | commit | 内容 |
|---|---|---|
| 1717 | `Fix: 澳大利亚技术类豁免在境外递交时按 PD-455 待确认，首次入境日提示与校验一致（review144-4）` | 问题、风险、建议（问卷标签）。 |
| 1718 | `Docs: 任务 144 报告补审核修正（review144-4）` | 本节，以及 §1.2 关于 820 加"普通访客"限定。 |

- **问题（境外递交绕过技术类豁免清单）**：
  - 原文核对结果：
    - Sch 8 condition 8503 写的是持有人"after entering Australia"不得获批保护签证以外的实质签证，"while the holder remains in Australia"。
    - s41(2)(a) 用同样的措辞；s46(1A)(a) 只在"the applicant is in the migration zone"时使申请无效。
    - reg 2.07AG(1)–(2) 规定，按 reg 2.05(4AA)、(5A) 获豁免的人提出的实质签证申请，只有属于所列签证时才有效，没有限定境内递交，也没有时限。
  - 结论：境外递交时，8503 本身不再限制；但 2.07AG 是否同样适用于境外递交，条文没有写明。按 brief 登记 PD-455，输出 `UNKNOWN`，不按递交地点直接放行。
  - 引擎（`withNoFurtherStay`）在境外递交时不再一律提前返回：答"按 (4AA) 或 (5A) 获准"且所申请签证不在清单内（858、309、155/157）时，原为满足的递交检查改为待确认，挂 PD-455，并加一句说明；清单内签证与其他答项不受影响。伴侣路径按 stream 区分 820 与 309。政策页规则目录为三个递交检查挂上 PD-455。
  - 测试：`a (4AA) or (5A) waiver and an application made outside Australia (review144-4)`。858、309 伴侣路径、RRV 在境外答"按 (4AA)"为 `UNKNOWN`（含 PD-455），答"按 (4) 等"为 `MET`；清单内的 186 在境外不受影响。改代码前 3 条失败。
- **风险（只评估 191 时提示与校验冲突）**：191 等非入籍路径带出境记录时仍需要首次入境日，所以只评估这些路径时，首次入境日不显示"可留空"的提示，回到原来没有提示的样子；上一轮新增的 `au.form.firstArrivalHintPlain` 已删除。只有评估入籍、选了"在澳大利亚出生"时，才提示可留空、也才放行校验。测试：`the first arrival hint only says it may be left blank where a blank date is accepted (review144-4)`（带行程提交：入籍放行，191 报错且不显示该提示）。
- **建议**：
  - 本题的旧答项 `waived` 改标"已获豁免，依据不明"（英文 "Waiver granted, basis unknown"）。做法是字段级的选项标签覆盖，其他题（如警察证明）里的"已获正式豁免"不变。测试：`an 8503 answer without its basis is labelled as such, other "waived" answers keep their label (review144-4)`。
  - §1.2 关于 820 的说明加了"对普通访客而言"，并指向 (4AB) 的更正。

### 怎么验证的

- 每项先写测试并确认失败，再改代码。
- 完整验收：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build`，日志 `<scratchpad>/gate-144-review4.log`。退出码 0；测试 policy-data 67、engine 6313（1 skipped）、game 1617、web 1431、scripts 28 全部通过（合入 main 后总数增加），build 完成。
- e2e 四份 spec（端口 4514），日志 `<scratchpad>/e2e-144-review4.log`。26 passed，退出码 0；跑前确认端口空闲，跑完删除 `apps/e2e/test-results`。

### 没做或没验证的

- 没有做浏览器视觉验收。
- 没有下载新快照：8503、s41、s46、2.07AG 的原文都已在 SRC-200、SRC-069 快照里，2.07AG 在 Compilation 293 中逐字一致（见 review144-3）。

## 审核修正（review144-5）

协调员已把最新 main 合入本分支（`a2ced877`），本轮在其上修改。

### 做了什么

| PROGRESS | commit | 内容 |
|---|---|---|
| 1719 | `Fix: 澳大利亚依据不明的旧豁免答项在境外递交清单外签证时待确认（review144-5）` | 问题、风险与建议。 |
| 1720 | `Docs: 任务 144 报告补审核修正（review144-5）` | 本节。 |

- **问题（境外递交时，旧答项仍让清单外签证判为满足）**：依据不明的旧答项 `waived` 可能就是按 (4AA)／(5A) 获准的豁免，所以境外递交清单外签证（858、309、155/157）时，它与"按 (4AA) 或 (5A) 获准"一样回到待确认并挂 PD-455，说明里注明"豁免依据不明"。清单内签证在境内外都保持原结论。PD-455 的"如何评估"一栏同步更新。

  8503 豁免答项的判定（`AU-lodgement-location`，清单内以 186 为例，清单外以 858 为例；309 伴侣路径与 RRV 的境外情形另有用例）：

  | 答项 | 境内·清单内 | 境外·清单内 | 境内·清单外 | 境外·清单外 |
  |---|---|---|---|---|
  | `waived-general`（按 (4) 等获准） | MET | MET | MET | MET |
  | `waived-skilled`（按 (4AA)／(5A) 获准） | MET | MET | NOT_MET | UNKNOWN + PD-455 |
  | `waived`（依据不明，旧答项） | MET | MET | UNKNOWN | UNKNOWN + PD-455 |

  - 测试：
    - 表驱动 `8503 answer %s, lodged %s, %s: %s (review144-5)`，12 格逐一写明预期，以及是否带 PD-455。
    - `a (4AA) or (5A) waiver and an application made outside Australia` 扩展为两种答项 × 858、309、RRV。
    - 问卷 `an older share of "waived" for an 858 lodged outside Australia is unresolved (review144-5)`：固定的旧分享链接字符串。`apps/web/lib/share.ts` 与 origin/main 相同，测试同时断言当前编码器生成的字符串与它一致。
    - 问卷 `an older local draft of "waived" ... (review144-5)`：本地存储里按旧格式写入的草稿。
  - 改代码前，表中"waived·境外·清单外"一格、扩展用例中 `waived` 的三条，以及两条回读测试都失败。
- **风险（RRV 留空获批地点时丢了 PD-455）**：境外因 2.07AG 待确认时，不论该检查是否已因别的缺答成为 `UNKNOWN`，都把 PD-455 加进待确认细节，与已有原因并列（`NOT_MET` 时不加）。改动只在 `withNoFurtherStay` 一处，结果结构不变。测试：`an RRV with no grant location keeps PD-455 among its pending details (review144-5)`。
- **建议（标签测试看实际渲染）**：`the "basis unknown" label appears only in the 8503 questions, not in the police documents question (review144-5)`。伴侣问卷的 8503 题渲染"已获豁免，依据不明"，警察证明题仍渲染"已获正式豁免"。这条测试在改代码前已经通过，因为上一轮的实现本就按字段覆盖标签，这里只是补上直接断言。

### 怎么验证的

- 先写测试并确认失败（见上），再改代码。
- 完整验收：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build`，日志 `<scratchpad>/gate-144-review5.log`。退出码 0；测试 policy-data 67、engine 6329（1 skipped）、game 1632、web 1476、scripts 28 全部通过，build 完成。
- e2e 四份 spec（端口 4514），日志 `<scratchpad>/e2e-144-review5.log`。26 passed，退出码 0；跑前确认端口空闲，跑完删除 `apps/e2e/test-results`。

### 没做或没验证的

- 没有做浏览器视觉验收。
- 旧分享链接字符串是按 origin/main 未变的编码格式在本地生成的，不是从线上截取的真实链接。
