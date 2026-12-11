# 政府未定事项登记表（Pending Details）

> 范围：Earned Settlement、相关预算提案与现行规则中，政府**明确推迟**、**尚未规定**或原文存在歧义的事项，以及明确登记的建模假设。引擎遇到已建模的这些事项时输出 `UNKNOWN`（或按本表声明假设），不得自行补全；仅登记新提案不表示引擎已实现对应判断。
>
> 基础来源：SRC-001，《A Fairer Pathway to Settlement: Government Response to the Consultation》（CP 1707，2026-11）；后续现行 Rules、议会材料与预算案分别在各行注明 SRC 与定位，完整快照及 sha256 见 `docs/SOURCES.md`。SRC-001 的 PDF 页码与其补充 HTML 锚点分开使用。
>
> 初始登记：2026-11-04；本次来源与范围说明更新：2026-11-15（任务 12.2，sol）。

## 页码约定

- 表中 `p<N>` 一律指 **PDF 页序**：封面为 p1，按 `pdftotext -layout` 输出的换页符切分计数。
- SRC-001 PDF 实际为 **62 页**（`pdfinfo` 结果）；早期任务 brief 的 60 页记法已校正：p2 为空白页，p60–p61 为空白页，p62 为封底条码。
- 文档内印刷页码 = PDF 页序 − 4（印刷第 1 页即目录页 = p5）。
- **注意**：`docs/00-project-analysis-and-plan.md` §3 与任务 brief 中引用的页码比 PDF 页序**小 1**（疑似计数时跳过了空白的 p2）。例如 brief 的 "p14 至少 3 年" 在本表为 p15，"p45 Table 1" 在本表为 p46，"p40 过渡一般原则" 在本表为 p41。本表全部按 PDF 页序重新核对。

## 字段说明

- **原文怎么说**：自己的话概括，不超过 2 句；不是引文。
- **对引擎的影响**：什么输入组合下输出 `UNKNOWN`；在不输出 `UNKNOWN` 的地方，必须在结果页声明的假设。
- **预计何时明确**：只写原文给出的时间点；原文没说写"原文未提及"。
- "原文未提及"表示该行所引文件中找不到相关表述，不代表政府不会规定。除非另列 SRC，前六节的 `p<N>` 均指 SRC-001 PDF。

## 一、明确推迟或尚未规定的事项

### A. 实施与总体

| ID | 事项 | 原文怎么说 | 出处 | 对引擎的影响 | 预计何时明确 |
|---|---|---|---|---|---|
| PD-001 | 技术与操作指引 | 实施前政府会发布进一步指引，补充技术和操作层面的细节，并会继续与受影响群体沟通。 2026-11-04 的议会答复继续承诺发布技术与操作指引，未给完整细节。 SRC-813 的政府回应重申分阶段实施，事先发布进一步的政策细节、Immigration Rules 与指引；Family and Private Life 的技术与操作细节也另在指引中说明。 | p10；SRC-037，39721 Answer ¶4；SRC-813 Appendix 4, Introduction, p10；Recommendation 13 Response, p19 | 所有依赖操作细节的判断（证据形式、计算口径、豁免认定）在指引发布前都只能基于本回应文件；结果页统一声明"规则依据为政府回应文件，非已生效的 Immigration Rules"。 | 实施前（p10），具体日期原文未提及 |
| PD-002 | 完整影响评估（Impact Assessment） | SRC-001 说完整影响评估随实施发布；后续议会答复承诺在实施前发布经济、平等、儿童影响评估，另说改革对未来定居数量的影响将列入 accompanying Impact Assessment。 SRC-813 对 Recommendation 11 的回应承诺发布经济与平等影响评估，包括对儿童影响的考虑，未给日期。 | SRC-001 p54、p9；SRC-037，39721 Answer ¶4；SRC-039，41453 Answer ¶4；SRC-813 Appendix 4, Recommendation 11 Response, p18 | 不影响资格判断。影响评估、咨询结果与 Targeted Research 均未在 `SOURCES.md` 登记，引擎不得引用其中数字。 | 后续答复承诺实施前（SRC-037 Answer ¶4）；具体日期未给出 |
| PD-003 | 实施时间表 | PDF 内没有 Earned Settlement 的生效日期或分阶段时间表；文内出现的具体日期只有 2026-03-02（庇护申请分界）、2027-02-01（care worker 失去担保的宽限期）、2027-04-06（Legacy URS 分界）、2035（2024 前 Skilled Worker 续签期限）。议会陈述（2026-11-04 核实）：下议院称改动从 2026 年 12 月的那批 Immigration Rules 修改开始提交、2027 年内实施（SRC-002 col 593）；上议院称第一阶段 12 月开始、2027 年 1 月生效，2027、2028 年还有进一步修改（SRC-003 cols 1423–1424）；后续 39721 答复重申适用方向和评估／指引承诺，未补足每批条款的确切适用日。 2026-11-30 送达的政府书面回应（SRC-813）对 Recommendation 17 写明分阶段实施：第一阶段由 2026 年 12 月提交的 Immigration Rules 引入、2027 年 1 月生效，2027、2028 年还有进一步修改；同样没有给出具体生效日，也没说第一阶段包括哪些要求。 | p26、p38、p43、p44；SRC-002 col 593；SRC-003 cols 1423–1424；SRC-037，39721 Answer ¶2、¶4；SRC-813 Appendix 4, Recommendation 17 Response, p22 | 两院说法给出了大致时间表，但没有生效日，也没说哪些要求进入第一阶段。Earned Settlement 规则集不设 `effectiveFrom`，按"假设在申请日适用"评估；每个 Earned Settlement 结果都附上述时间表作为假设。`POLICY_NOT_YET_IN_FORCE` 在 Statement of Changes 给出生效日之前不使用。 | 首批规则修改 2026-12 起提交、2027-01 生效（SRC-003；SRC-813 Recommendation 17 Response，p22），2027、2028 年继续修改；生效日以届时的 Statement of Changes 为准 |
| PD-004 | 新要求对实施前事件的追溯 | 原文只说申请按决定日有效的规则审理、在英不代表有权按旧规则定居；没有说实施前发生的 immigration breach、public funds 使用、犯罪记录是否按新标准计入。 39721 答复重申多数未定居在英者受改革影响、指定群体获一次性过渡，但没有逐项说明实施前事件的计入口径。 委员会建议不因新政策前的福利申领处罚，SRC-813 对 Recommendation 12 的回应只重申 3、5、10 年路径一般须证明申请前 5 年未使用 public funds；对 Recommendation 16 的回应说申请一般按递交与决定时有效的 Immigration Rules 审理，此前在合格路线上的合法居留与贡献继续承认。两处都没有逐项说明实施前的事件如何计入。 | p41；SRC-037，39721 Answer ¶2；SRC-813 Appendix 4, Recommendation 12 Response, p18；Recommendation 16 Response, p21 | 申请人在规则生效前有 breach / public funds 使用 / 轻微犯罪记录时，"是否适用新后果"输出 `UNKNOWN`；如要给出结论，假设为"按决定日规则整体回看，含实施前事件"并声明。 | 原文未提及 |

### B. Contribution（收入、公共服务、家庭收入、public funds）

| ID | 事项 | 原文怎么说 | 出处 | 对引擎的影响 | 预计何时明确 |
|---|---|---|---|---|---|
| PD-005 | qualifying earnings 的定义 | 原文只用 "earn / earnings" 描述门槛，没有定义哪些收入计入（工资、奖金、自雇利润、股息、海外收入、多份工作合计等），也没有说是税前还是税后。 | p15、p16、p46 | 用户收入构成只有英国雇佣工资时，按"税前年收入"计算并声明假设；含自雇、股息、海外收入或奖金占比显著时，"是否达标"输出 `UNKNOWN`。 | 原文未提及（推定在 PD-001 指引中） |
| PD-006 | 收入年度口径与证据形式 | 原文说按申请前若干 "years" 计算 best years，但没有说是 tax year 还是滚动 12 个月，也没有说用何种证据（如 HMRC 记录）。 | p16 | 引擎按完整英国 tax year 录入与计数。申请日不在税年首日时，若最早一个税年或已申报的当期税年收入归属会改变是否达标，规则为 `UNKNOWN`。没有足够的年度金额时仍显示缺少输入。滚动年度的明细归属与证据形式未建模。 | 原文未提及 |
| PD-007 | 门槛变动后各年份用哪个门槛 | 门槛与所得税门槛挂钩、会随之变动，但没有说历史年份按当年门槛还是申请时门槛比较。 | p15 | 参数文件只有现行一套门槛；历史各年份统一按现行门槛比较（`ES-EARNINGS-*`），并在结果中声明假设（与 PD-005 / PD-006 合为一条）。门槛将来按 tax year 版本化后，再考虑"按该年度当年门槛"的口径。 | 原文未提及 |
| PD-008 | 苏格兰纳税人的门槛 | Annex B 把 £50,271 与 £125,141 描述为 England 的 higher / additional rate 门槛；正文与 Table 1 只给数字，未说明苏格兰税率带不同时如何处理。 | p52；p15；p46 | 统一使用 Table 1 的数字，并对苏格兰纳税人声明"按原文数字，未按苏格兰税率带调整"的假设。 | 原文未提及 |
| PD-009 | 收入要求豁免的完整范围 | 豁免"将包括"儿童、65 岁及以上、因身心状况无法满足者；用的是 "will include"，未说是否穷尽，也未说身心状况如何认定。 SRC-813 对 Recommendation 1 的回应说豁免与保障包括部分残障者、超过领取养老金年龄者与其他有特定弱势的人，对 Recommendation 16 的回应重申儿童、65 岁及以上、因身心状况无法满足者继续免最低收入要求；仍未穷尽列举，也没有认定标准。 | p15；SRC-813 Appendix 4, Recommendation 1 Response, p11；Recommendation 16 Response, p22 | 只对这三类豁免建模；用户声明其他理由（如全职照护者）时输出 `UNKNOWN`；身心状况豁免由用户自报并声明"未核实认定标准"。 | 原文未提及 |
| PD-010 | 家庭合并收入的适用条件 | 合格的伴侣可合并收入达到 £25,142，须为 genuine and subsisting 关系，且只能一方依赖另一方收入；"eligible couples" 未定义。 SRC-813 对 Recommendation 1、3 的回应重申 eligible couples 可合并收入达到家庭门槛 £25,142（个人门槛 £12,571 的两倍），并说按收入取得某条路径时主申请人仍须达到相应的个人门槛、双方都须完成适用的合格期；“eligible couples”仍未定义，这里的个人门槛是否包括最低收入要求，原文没有写明。 | p17；SRC-813 Appendix 4, Recommendation 1 Response, p11；Recommendation 3 Response, p12 | 达到个人门槛即可独立通过；若结论依赖合计、且只有金额而没有足够的合并资格资料，则输出 `UNKNOWN`。已录入主申请人的伴侣 dependant 按 PD-056 的假设合并同一 tax year 的金额。 主申请人本人未达个人门槛、只靠合计达到家庭门槛时仍为 `UNKNOWN`：SRC-813 所说“主申请人仍须达到个人门槛”若包括最低收入要求则不能合计，若只指加速路径则可以合计。3 年、5 年路径只看本人收入，与 SRC-813 一致。审核修正（review205-1）起，`ES-EARNINGS-10Y` 因可合计而待定时，结果解释同时写明 Rec 3 的这一未明之处；review205-2 起结果出处同时列 SRC-813 Recommendation 3 Response（p12）。 | 原文未提及 |
| PD-011 | Highest Talent Group 的范围与资格 | Table 1 把 "通过 Highest Talent Group" 列为 3 年路径的方式之一，但注 16 说该项待 MAC 报告审查；正文只在注 10 列出 "high talent permission" 路线，没说怎样凭此进入 3 年路径。 2026-11-12 补充 HTML 的 In summary 表注仍将该资格留待 MAC 审查，不能把预算案 Global Talent 扩容当作定义。 | p46 注 16；p23 注 10；SRC-001 HTML #in-summary；SRC-032 §5.6 #access-to-talent | 3 年路径只按 £125,141（4 年中 3 年）计算；凭 Highest Talent Group 走 3 年一律输出 `UNKNOWN`。注 10 中 Global Talent / Innovator Founder 须"最近一次许可即为该路线"的条件照常建模。 | MAC 报告后，日期原文未提及 |
| PD-012 | 公共服务 5 年路径的工作年限要求 | 正文说 Annex C 职业的合格人员 5 年可定居；Table 1 表述为"在合格公共服务职业工作满 5 年"。未说明中途换入 / 换出合格职业、或部分年份在非合格职业时怎样计算。 SRC-813 对 Recommendation 4 的回应重申 RQF 6 及以上合格卫生与教育公共服务职业 5 年可定居，同样未说明换入或换出合格职业。 | p16；p46 注 17；p58–p59；SRC-813 Appendix 4, Recommendation 4 Response, p13 | 当前在 Annex C 职业，连续服务满 5 年或从合格期起点一直从事该职业时，评估五年路径。中途转入、或已连续服务满 5 年后转出时，输出 `UNKNOWN`。 | 原文未提及 |
| PD-013 | specified public funds 的最终范围与弱势群体豁免 | 先沿用现行 public funds 定义；之后政府再决定哪些福利计入、哪些弱势群体可获保障或豁免，细节在实施前公布。 委员会仍追问残障者可使用而不影响定居的支持范围及豁免制定方式；问题本身不确立豁免。 SRC-813 对 Recommendation 12 的回应重申 3、5、10 年路径一般须证明申请前 5 年未使用 public funds，获准使用 public funds 的情形（包括为防止赤贫或保护儿童福利）适用适当的豁免与保障，违反 no recourse to public funds 条件仍按现行 Immigration Rules 处理；对 Recommendation 11 的回应说对弱势家庭有适当保障。豁免与保障的范围、条件仍未写明。 | p18；SRC-041 p4，问题 8–9；SRC-813 Appendix 4, Recommendation 11 Response, p18；Recommendation 12 Response, p18 | 以现行定义（SOURCES.md SRC-006）为假设判断。已申报因身心状况豁免最低收入、且在回看期内领过 public funds 时，输出 `UNKNOWN`。其他弱势身份未另行采集。审核修正（review205-1）起，`ES-PUBLIC-FUNDS` 的 PD-013 假设写明 Rec 12 所说获准使用（如为防止赤贫或保护儿童福利）可能适用豁免与保障、条件未公布；问卷不问是否获准，用过 public funds 者仍按 20 年路径处理；review205-2 起带这条假设的结果，出处同时列 SRC-813 Recommendation 12 Response（p18）。 | 实施前（p18）；SRC-813 未给时间 |
| PD-014 | 伴侣使用 public funds 是否影响申请人 | 原文只说申请人本人在申请前 5 年不应使用 specified public funds；未说明家庭成员（伴侣、子女）领取的福利是否计入。 | p18 | 申请人本人使用时按 PD-013 判断。仅已录入的家庭成员（目前为 dependant 的主申请人）使用时，`ES-PUBLIC-FUNDS` 为 `UNKNOWN`。成年 dependant 的随行评估也保留该待定项。 | 原文未提及 |

### C. Character（犯罪、债务、违规）

| ID | 事项 | 原文怎么说 | 出处 | 对引擎的影响 | 预计何时明确 |
|---|---|---|---|---|---|
| PD-015 | qualifying immigration breach 的完整清单 | 清单将在 Immigration Rules 中列明，"将包括" 逾期居留、违反许可条件、申请中欺骗、妨碍移民管制；仅适用于成年后发生的违规。 | p13 | 四类已列明违规（成年后）→ 20 年路径；其他类型违规输出 `UNKNOWN`；违规发生时是否已满 18 岁不明 → `UNKNOWN`。 | 随 Immigration Rules 发布，日期原文未提及 |
| PD-016 | 违规后 20 年的起算与回看期 | 原文说成年违规会使申请人进入 20 年路径；未说 20 年从何时起算，也未说违规有无时效（多久以前的违规不再计入）。 | p13；p46 | 按 Table 1 的写法假设"在 qualifying route 上累计满 20 年"，不设时效，并声明假设。 | 原文未提及 |
| PD-017 | 犯罪记录要求中的酌情空间 | 成年人在英有任何犯罪记录即拒绝；但海外定罪在法律体系差异情形下、以及未满 18 岁时的犯罪，保留酌情处理。未提及犯罪记录有无时效（如 spent convictions）。 | p12 | 英国境内成年后犯罪记录 → 拒绝（不设时效，声明假设）；海外定罪且行为在英是否构成犯罪不明 → `UNKNOWN`；未满 18 岁时的犯罪 → `UNKNOWN`（酌情）。 | 原文未提及 |
| PD-018 | Government debt 的范围与还款计划 | 无欠政府债务是强制要求，"将包括" NHS 债务、税款与 NI 欠款、欠 Home Office 的诉讼费用；只有 asylum support 偿还明确允许"遵守还款计划"。未提及金额下限。 | p12；p8 注 1；p39 | 有未清偿的列明债务 → 拒绝；非 asylum support 债务正在按还款计划偿还 → `UNKNOWN`；其他类型政府债务 → `UNKNOWN`。 | 原文未提及 |

### D. Integration（英语、Life in the UK）

| ID | 事项 | 原文怎么说 | 出处 | 对引擎的影响 | 预计何时明确 |
|---|---|---|---|---|---|
| PD-019 | B2 英语要求的生效日期 | B2 成为定居的标准英语要求，现有豁免（儿童、65 岁及以上、身心状况）保留；文内未给生效日期。SRC-007（HC 1691）核实（2026-11-04）：现行 Rules 已规定申请日 ≥ 2027-03-26 的定居申请须 B2，覆盖 Skilled Worker（SW 22A.1）、Long Residence（LR 13.1(b)）等多条路线（EM 5.60–5.62）。 | p21；SRC-007 p24、EM 5.60–5.62；SRC-004 SW 22A.1；SRC-005 LR 13.1 | Earned Settlement 栏：按规则集的口径，B2 视为在申请日适用（`ES-ENGLISH-B2`），Earned Settlement 自身的 B2 生效日仍未知（同 PD-003）。现行法律栏（`CL-ENGLISH`）：申请日 ≥ 2027-03-26 一律 B2；之前 Long Residence 为 B1，Skilled Worker 主申请人的定居规则不另设英语要求。因 2027-03-26 起现行规则也要求 B2，此后的申请两栏结论一致。 | 现行规则：2027-03-26（已定）；Earned Settlement：原文未提及 |
| PD-020 | Life in the UK 考试改版 | 考试要求与现有豁免继续，政府正在审查考试内容使其更贴合当代英国。 现行预约页继续提供考试预约与备考说明，未据该页确认新版考试已推出。 | p21；SRC-045，Book the Life in the UK Test／#prepare-for-the-test | 不影响"是否需要考试"的判断；考试版本不建模。 | 原文未提及 |
| PD-021 | A2 版 Life in the UK 考试（UK Resettlement Scheme 难民） | URS 难民只需 A2 英语，并在出现合适的 A2 版考试前免考。 现行预约页不是 UKRS A2 版推出公告，不能据此关闭本项。 | p9 注 3；p21 注 8；p39；SRC-045，Book the Life in the UK Test | URS 难民：Life in the UK = 当前免考，结果页注明"A2 版考试推出后可能改变"；推出日期 `UNKNOWN`。 | 原文未提及 |

### E. Residence（路线计入与组合）

| ID | 事项 | 原文怎么说 | 出处 | 对引擎的影响 | 预计何时明确 |
|---|---|---|---|---|---|
| PD-022 | Leave Outside the Rules（LOTR）群体 | LOTR 被列入"不计入定居"的路线，但注 12 承认部分 LOTR 是否本意通向定居并不清楚，政府将进一步考虑并适时公布做法。 | p24 注 12 | 任何 LOTR 时间：计入与否输出 `UNKNOWN`，不按"不计入"直接给结论。 | "in due course"，日期原文未提及 |
| PD-023 | 两张路线清单之外的路线 | 原文给出"计入"与"不计入"两张清单，并在注 9、10 中定义 core / high talent permission；未声明清单是否穷尽现行 Immigration Rules 的全部路线。 | p23 注 9、10；p24 | 路线分类表只收录两张清单与注脚中点名的路线；其余路线（例如 Domestic Worker in a Private Household、Adult Dependent Relative 等原文未点名的路线）一律输出 `UNKNOWN`。 | 原文未提及 |
| PD-024 | Long Residence 关闭的时点与在途者 | Long Residence 路线将关闭，临时路线时间不再因累计满 10 年而计入；未给关闭日期，也没有为已在累计 Long Residence 的人设专门过渡。 40262 答复另强调定居合格期不等于同长度的合法停留许可；不能把拟议合格期当作已获续签。 | p23；p41；SRC-038，40262 Answer ¶2 | 关闭日期 = `UNKNOWN`（同 PD-003）；在途者按 p41 一般原则（按决定日规则）处理，并在结果页提示"原文无针对性过渡安排"。 | 原文未提及 |
| PD-025 | 路线组划分（切换即重新起算） | 保护类或人权类路线（例如难民、Article 8）的时间不能与工作或家庭路线合并，换组时新路径重新起算；未列出各路线分属哪一组。 | p25 | Family and Private Life 内部（Appendix FM 伴侣 vs Article 8 private life）之间切换是否重置，输出 `UNKNOWN`；工作 ↔ 保护的切换按重置建模。 | 原文未提及 |

### F. Dependants

| ID | 事项 | 原文怎么说 | 出处 | 对引擎的影响 | 预计何时明确 |
|---|---|---|---|---|---|
| PD-026 | 18–24 岁 dependant 的条件 | 保留 child-dependant 身份的 18–24 岁青年可随家庭定居，满足成人强制要求但免个人收入要求；案例称其只能在"父母双方"都定居时随同定居。 SRC-813 对 Recommendation 8 的回应重申 18–24 岁保留 child-dependant 身份者可随家庭定居，须满足成人强制要求、不需个人收入。 | p29；p31；SRC-813 Appendix 4, Recommendation 8 Response, p16 | "保留 child-dependant 身份"的认定不建模，由用户自报；单亲家庭或仅一方父母定居的情形输出 `UNKNOWN`。 | 原文未提及 |

### G. 弱势群体与框架外群体

| ID | 事项 | 原文怎么说 | 出处 | 对引擎的影响 | 预计何时明确 |
|---|---|---|---|---|---|
| PD-027 | 弱势群体的详细安排 | 政府将与受影响群体及相关机构沟通，详细安排在明年的指引中公布；这些群体"在适当情况下"仍须满足强化的犯罪与英语要求。 委员会继续询问 care leavers 路径与 migrant domestic abuse 受害者的支持，尚非政府实施答复。 SRC-813 对 Recommendation 8、14 的回应说在英国长大的儿童与青年留在现行安排、本阶段不纳入 Earned Settlement，与受影响者和支持机构沟通后在 2027 年的指引中说明今后的做法；对 Recommendation 16 的回应说丧偶伴侣、家暴受害者与特定弱势儿童和青年留在现行安排，这些安排正在复审。都没有说强化的犯罪与英语要求怎样适用。 | p33；p34；p26；SRC-041 p2 问题 5、p4 问题 10；SRC-813 Appendix 4, Recommendation 8 Response, p16；Recommendation 14 Response, p20；Recommendation 16 Response, p21 | 框架外弱势群体（丧偶伴侣、UASC、local authority care 儿童、在英长大的青年、家暴受害者）：短路到"现行安排"，但"是否须满足 B2 / 新犯罪要求"输出 `UNKNOWN`。 | 在英国长大的儿童与青年：2027 年指引（SRC-813 Recommendation 8 Response，p16；Recommendation 14 Response，p20）；其余群体：原文 "next year"，即 2027 年（以回应发布于 2026-11 推算），丧偶伴侣与家暴受害者的安排正在复审（SRC-813 Recommendation 16 Response，p21），未给时间 |
| PD-028 | 强化要求对 Afghan schemes 与 Windrush 的适用 | 框架外一节开头概括说这些路线上的个人须满足强化的犯罪与 B2 要求（除非有现有豁免或保障）；而 Afghan schemes 为按资格立即定居，Windrush 为确认既有身份，二者如何叠加强化要求，原文没有逐项说明。 | p25；p26 | Afghan schemes 与 Windrush：短路到现行安排；"是否须满足强化要求"输出 `UNKNOWN`。 | 原文未提及 |

### H. 难民（任务 3.4 起建模，见 `docs/contracts.md` §11）

| ID | 事项 | 原文怎么说 | 出处 | 对引擎的影响 | 预计何时明确 |
|---|---|---|---|---|---|
| PD-029 | Protection Work and Study 推出前已在英的时间 | 对于 Protection Work and Study 推出前已获保护身份的人，政府将进一步说明已在英时间是否以及如何计入。 | p38 | `ES-PROTECTION-PATHWAY` 按用户填写的片段起止日计算、照常 `PASS`，在假设中声明并列出 PD-029 / PD-034 / PD-043，不输出 `UNKNOWN`（否则 p40 案例无法复现）。（任务 3.4） | 原文未提及 |
| PD-030 | Protection Work and Study 的 contribution 口径 | 通过工作证明 contribution 的须在三个 qualifying years 内年收入达 £12,571；未定义三年的观察窗口，也未定义"sustained work, education or training"及教育 / 培训者的 contribution 标准。 | p38；p47 | `ES-PROTECTION-CONTRIBUTION`：工作者数 Protection Work and Study 合格期内完整的 tax year（起点所在 tax year 不计，4 月 6 日起算除外），按"合格期内任意 3 年"计算并在假设中声明；不足而合格期未满 → `UNKNOWN`（PD-030）；满期仍不足 → `FAIL`；教育 / 培训 → `UNKNOWN`（PD-030）。（任务 3.4） | 原文未提及 |
| PD-031 | 难民的 public funds 与偿还安排细则 | 先沿用现行 public funds 定义；难民哪些福利可不计入、偿还义务与保障措施的细节在实施前公布。须清偿 asylum support 或遵守还款计划。 | p39 | `ES-PUBLIC-FUNDS`：Protection Work and Study 照常按现行 public funds 定义判断，用过则只剩 20 年兜底，假设提 PD-031；Safe and Legal 豁免，Core Protection 不要求。asylum support 偿还由 `asylumSupportRepayment` 自报，`ES-ASYLUM-SUPPORT` 判断。（任务 3.4） | 实施前（p39） |
| PD-032 | Article 31 保障如何运作 | 受 Refugee Convention Article 31 保护者不加 10 年；保障的具体运作在实施前公布。 | p39 | 成年后非法入境且全部声称 Article 31 → `ES-PROTECTION-PATHWAY` 输出 `UNKNOWN`（PD-032），候选按基础年限（不加 10 年）投影，解释另给加 10 年的年限与日期。（任务 3.4） | 实施前（p39） |
| PD-033 | designated Safe and Legal Routes 的清单 | 用于定居目的的 designated Safe and Legal Routes 包括 UK Resettlement Scheme 及"specified"的安置与担保路线；具体清单未列出。 | p37；p47 | `resettlementScheme = OTHER_DESIGNATED` 按用户申报视为 Safe and Legal（5 年），假设说明清单未公布、Community Sponsorship 等属 Legacy；缺省 → `UNKNOWN`。（任务 3.4） | 原文未提及 |
| PD-034 | Protection Work and Study 与 Core Protection 的启用日期 | 2026-03-02 前申请庇护且非 Safe and Legal 的难民将转入 Core Protection；Protection Work and Study 的启用日期未给出。 | p38 注 14 | 启用日未知：按所填片段日期计算，在 `ES-PROTECTION-PATHWAY` 的假设中声明（同 PD-029）。（任务 3.4） | 原文未提及 |

### I. 过渡安排细节（详见 `docs/transitional-arrangements.md`）

| ID | 事项 | 原文怎么说 | 出处 | 对引擎的影响 | 预计何时明确 |
|---|---|---|---|---|---|
| PD-035 | 过渡截止点的精确日期 | 截止点为 "Immigration White Paper 于 2025 年 5 月发布"；PDF 内没有具体日期。SRC-012 已归档核实（2026-11-04）：White Paper 封面只写 "May 2025"；gov.uk 出版页的发布日为 2025-05-12（SOURCES.md），PDF 元数据修改日同为 2025-05-12。 | p42；p43；p44；SRC-012 封面 | 截止日取 2025-05-12，记为参数 `whitePaperPublished`（来源 SRC-001 p42、SRC-012）；care worker 许可起始日 < 2025-05-12 → 适用。"进入 / 转入"以哪个日期为准仍见 PD-036。 | 已按 SRC-012 确定为 2025-05-12 |
| PD-036 | care worker 群体的认定口径 | 适用于在 White Paper 发布前"进入或转入该路线"的 care worker；未定义"该路线"对应哪些职业代码，也未说"进入 / 转入"以申请日、获批日还是入境日为准。 SRC-813 对 Recommendation 6、16 的回应沿用“White Paper 发布前进入或转入该路线”的写法，仍未定义职业范围与日期口径。 | p42；p43；SRC-813 Appendix 4, Recommendation 6 Response, p14；Recommendation 16 Response, p21 | 用户的入境 / 转入日期都明确早于截止点 → 适用；申请在截止前、获批在截止后等跨截止点情形 → `UNKNOWN`；职业是否属"care worker"由用户自报并声明。审核修正（review205-1）起，RQF6 以下医疗 / 教育过渡群体按 SRC-813 Recommendation 16 Response（p21）同一写法，第一段许可即为该职业、起始日不早于截止点且 CoS 签发日未落在截止点当日或之后时，`ES-TRANSITIONAL-HEALTH-EDUCATION` 也按本条输出 `UNKNOWN`（PD-036、PD-650）。 | 原文未提及 |
| PD-037 | care worker 失去担保宽限期的适用范围 | 自 2027-02-01 起，因担保方被吊销执照而失业的 care worker 有 120 天找到工作、再加 60 天处理签证与雇佣状态；未明确是否仅限截止点前的过渡群体，也未说"担保被撤销"之外的失业是否适用。 SRC-813 对 Recommendation 6 的回应重申 2027-02-01 起 120 天加 60 天，同样没有限定于过渡群体，也未提其他原因的失业。 | p43；SRC-813 Appendix 4, Recommendation 6 Response, p14 | 宽限期作为提示信息输出，不影响定居年限；截止点后进入的 care worker 是否适用 → `UNKNOWN`。 | 原文未提及 |
| PD-038 | RQF6 以下国家薪级医疗 / 教育岗位的职业清单 | 举例为 nursing auxiliaries 与 teaching assistants，要求岗位"为 Immigration Rules 目的处于国家薪级"；Annex C 只列 RQF6 及以上职业，RQF6 以下的清单未给出。 SRC-813 对 Recommendation 4、16 的回应写作 RQF 6 以下的合格卫生与教育公共服务职业，仍未给清单。 | p44；p58–p59；SRC-813 Appendix 4, Recommendation 4 Response, p13；Recommendation 16 Response, p21 | 用户职业为两个举例之一 → 适用；其他 RQF6 以下职业 → `UNKNOWN`，直到登记 Appendix Skilled Occupations（新来源，见报告）。 | 原文未提及 |
| PD-039 | RQF6 以下医疗 / 教育群体的时间条件 | 条件写作"在 White Paper 发布前来到英国"并满足签证要求；与 care worker 的"进入或转入该路线"写法不同，未说明截止前已在英、截止后才转入该职业的人是否适用。 SRC-813 对 Recommendation 4 的回应写作截止前“加入”这些路线，对 Recommendation 16 的回应写作截止前“进入或转入”这些路线，与 p44 的“来到英国”冲突，另登记 PD-650。 | p44；p17；SRC-813 Appendix 4, Recommendation 4 Response, p13；Recommendation 16 Response, p21 | 截止前已在该职业 → 适用；截止前在英但截止后才转入 → `UNKNOWN`（PD-039、PD-650）。是否须满足强化最低要求，p44 本节未提及；SRC-813 Recommendation 4 Response 写明须满足（任务 205 起结果的假设按此说明），见 transitional-arrangements.md §2.2。 | 原文未提及 |
| PD-040 | 2024 年 4 月前 Skilled Worker 群体的细则 | 2024 年提高薪资门槛时的过渡安排原定 2030 年到期，现在允许该群体按现有条件续签至 2035 年；未给群体的精确界定日期、2035 年的具体日期，也未说其定居年限是否因此改变。 SRC-813 对 Recommendation 16 的回应重申该群体可按现有条件续签至 2035 年，仍无具体日期。 SRC-814 的 APP SW2 把 SW 4.2(b)(ii) 的 "4 April 2030" 改为 "4 April 2035"，APP SO1 同改 Table 2a 的说明，2027-01-27 起递交的申请适用（Implementation p6）。 | p44；SRC-813 Appendix 4, Recommendation 16 Response, p21；SRC-814 APP SW2, p13；APP SO1, p20；Implementation, p6 | 群体界定取现行规则 SW 4.2(b)(ii)（SRC-004）：2024-04-04 前按旧规则获批 Skilled Worker 并此后连续持有（参数 `preApril2024CohortBefore`、`skilledWorkerPre2024RulesBefore`），现行规则下申请日须早于 2030-04-04（`skilledWorkerPre2024ApplicationsBefore`；HC 791 起为 2035-04-04，见本行末）。现行法律栏按此判断 SW 24.3 row C / D；Earned Settlement 栏只在假设中说明"可按旧薪资条件续签至 2035（p44）"，定居年限按标准路径计算，不因此保留 5 年；2035 年具体截止日 `UNKNOWN`。 任务 215 起现行法律栏的 `skilledWorkerPre2024ApplicationsBefore` 取 2035-04-04（2027-01-27 前的申请都早于两个日期，结论不受影响）。 | 已定：申请须早于 2035-04-04（SRC-814 APP SW2）；Earned Settlement 栏的处理不变 |

## 二、原文内部不一致

以下条目在 SRC-001 内部存在两种或以上说法。引擎的处理原则：以**更具体、更晚出现的结构化表述**（Table 1 / Table 2）为主口径，并在结论受影响时输出 `UNKNOWN` 或声明假设；不在两种说法之间自行裁决。

| ID | 事项 | 原文怎么说（各处概括） | 出处 | 对引擎的影响 | 预计何时明确 |
|---|---|---|---|---|---|
| PD-041 | 10 年路径的收入年数 | Contribution 一章先说须"至少 3 年"达到 £12,571，Annex B 也说"至少 3 年"；但同章 best years 段落与 Table 1 都写"申请前 7 年中 5 年"。 补充 HTML 的 Earnings／Annex B 与 How earnings will be assessed／In summary 仍保留上述分歧，不因格式更新关闭。 | p15、p52 vs p16、p46；SRC-001 HTML #earnings、#how-earnings-will-be-assessed、#in-summary、#annex-b-the-economic-case-for-change- | 按 Table 1 的"申请前 7 年中 5 年"判断（`ES-EARNINGS-10Y`，参数 `bestYears10Year`）：达标 < 5 年即 `FAIL`，不因 p15 的"至少 3 年"输出 `UNKNOWN`；结果中声明该假设并指出 p15 的另一说法。 | 原文未提及 |
| PD-042 | 收入门槛挂钩的税种 | 个人门槛 £12,571 在正文说与所得税 basic rate 挂钩，Annex B 却说与 2026/27 NICs 门槛一致；家庭门槛 £25,142 说随 National Insurance 门槛变动。 补充 HTML 仍保留正文与 Annex B 的挂钩税种差异。 2026-11-30 送达的政府书面回应（SRC-813）对 Recommendation 2 写明最低经济贡献要求按个人开始缴纳 National Insurance contributions 的那一点设定，对 Recommendation 3 写明家庭门槛为个人门槛的两倍，与 p52、p17 一致。 | p15 vs p52；p17；SRC-001 HTML #earnings、#household-income、#annex-b-the-economic-case-for-change-；SRC-813 Appendix 4, Recommendation 2 Response, pp11–12；Recommendation 3 Response, p12 | SRC-813 Recommendation 2 Response 确认最低门槛按 NICs 起缴点设定，与 p17、p52 一致，p15 的所得税表述未正式更正。两种门槛现为同一数值，引擎不按挂钩税种分支，结论不受影响；参数文件（`earningsThresholdMinimum`、`householdEarningsThreshold`）记录这一依据。若生效前两者脱钩，以 Statement of Changes 为准，受影响的收入判断输出 `UNKNOWN`。£50,271、£125,141 仍按 p15 挂钩所得税税档。 | 个人与家庭门槛：已由 SRC-813（Recommendation 2 Response，pp11–12）写明按 NICs 起缴点设定；p15 的所得税说法未见正式更正，以届时的 Immigration Rules 为准 |
| PD-043 | 难民在新路线推出前的时间是否计入 | 注 14 说 2026-03-02 前申请庇护的（非 Safe and Legal）难民转入 Core Protection，有难民身份的时间"都会计入"；正文同页又说 Core Protection 时间不计入 Protection Work and Study 的 10 年，且已在英时间如何计入"将另行说明"。 | p38 注 14 vs p38 正文 | 同 PD-029：按片段日期计算并声明。注 14 支持把 2026-03-02 前申请庇护者的现有难民许可按 `CORE_PROTECTION` 自获保护之日起填写。（任务 3.4） | 原文未提及 |
| PD-044 | 非法入境的后果：20 年 breach 路径还是加 10 年 | 第 1 章把成年时非法入境与 qualifying breach 并列，暗示进入 20 年路径，同时说第 7 章的非法入境处理适用于所有移民；第 7 章则说非法入境者无论走哪条路线都"额外加 10 年"。 | p13 vs p38；p47–p48 | 非难民路线 + 成年后非法入境：短路 `IMMIGRATION_BREACH`，不作结论。保护类路线：按 Table 2 由 `ES-PROTECTION-PATHWAY` 加 10 年，不计入 `ES-BREACH`、不短路（任务 3.4）。 | 原文未提及 |
| PD-045 | 2027-04-06 前 URS 难民的英语标准 | Legacy Safe and Legal Routes（含 2027-04-06 前抵达的 URS 难民）属框架外，框架外群体一般须满足 B2（除非有现有豁免）；第 7 章又说 URS 难民只需 A2。 | p25、p26 注 13 vs p37、p39 | 由 `resettlementScheme = UK_RESETTLEMENT_SCHEME` 与连续 Safe and Legal 段的起点推导：早于 2027-04-06 → Legacy Safe and Legal（框架外，短路 `OUTSIDE_FRAMEWORK`），`ES-ENGLISH-B2` 输出 `UNKNOWN`（PD-045）。2027-04-06 及以后抵达者按 A2。（任务 3.4） | 原文未提及 |
| PD-046 | care worker 二次 Health and Care 签证后的定居年限 | 第 8 章说未达标者可再获 5 年 Health and Care 签证，之后"再次申请定居"；Annex A 把这部分人放在 10 年路径下估算，案例 B 只说会支持其转入真实的担保工作。 | p43、p45 vs p50 | 二次签证后的定居：按"总计满 10 年"展示并声明假设；是否仍属保留的 5 年 qualifying period 规则、是否适用 £25,000 等条件，输出 `UNKNOWN`。 | 原文未提及 |
| PD-047 | public funds 回看期是否要求在 qualifying route 上 | 正文写"申请前紧接的 5 年"未使用 specified public funds；案例 D 写须在 qualifying route 上"连续 5 年"未使用。 | p18 vs p19 | 已知回看期内使用了 public funds 时按 PD-013 和 PD-014 判断。从未申报 public funds 时按 p18 直接通过。曾经领过（已在回看期外）、而已录入的合格许可没有连续覆盖整个回看期时（案例 D 的情形），输出 `UNKNOWN`。 | 原文未提及 |
| PD-048 | 3 年 / 高人才的命名 | 第 4 章注 10 使用 "high talent group / high talent permission"（含 Skilled Worker）；Table 1 使用 "Highest Talent Group" 并注明待 MAC 审查。二者是否同一概念不明。 补充 HTML 仍保留两种命名及 MAC 审查说明，未给出可统一二者的新定义。 | p23 注 10 vs p46 注 16；SRC-001 HTML Ch.4 注 10／#in-summary 表注 | 路线分类表使用 "high talent permission"（注 10）；"Highest Talent Group" 资格按 PD-011 输出 `UNKNOWN`；持 Skilled Worker 不等于可走 3 年路径。 | MAC 报告后（p46），日期原文未提及 |
| PD-049 | Protection Work and Study 的名称 | "计入定居"的路线清单写作 "Core Protection Work and Study"；第 7 章与 Table 2 均写 "Protection Work and Study"。 | p23 vs p37、p38、p47 | 视为同一路线，路线枚举使用 "Protection Work and Study"，别名记录 "Core Protection Work and Study"。 | 原文未提及 |
| PD-050 | 5 年路径是否"不受影响" | Annex B 称 5 年路径上的人不受 Earned Settlement 影响、仍为 5 年；但正文的强化最低要求（任何犯罪记录即拒绝、B2、无政府债务）适用于所有路径。 | p54 vs p12、p21、p46 | 以正文与 Table 1 为准：5 年路径仍须满足强化最低要求；Annex B 该句不作为规则依据。 | 原文未提及 |
| PD-051 | 丧偶伴侣须满足的要求 | 第 4 章概括说框架外弱势群体"在适当情况下"须满足强化的犯罪与英语要求；第 6 章对丧偶伴侣只说须满足 suitability 与 character 要求，未提英语。 SRC-813 对 Recommendation 16 的回应只说丧偶伴侣留在现行安排、该安排正在复审，未提英语。 | p26 vs p34；SRC-813 Appendix 4, Recommendation 16 Response, p21 | 丧偶伴侣：英语要求输出 `UNKNOWN`；suitability / character 按须满足处理（同 PD-027）。 | 2027 年指引（p33 "next year"）；丧偶伴侣的安排正在复审（SRC-813 Recommendation 16 Response，p21），未给时间 |
| PD-052 | "No debt" 小标题下的内容 | 第 7 章 "No debt" 小标题下第一段讲的是 public funds，之后才讲 asylum support 偿还。属于排版 / 标题问题，不构成规则冲突。 | p39 | 无规则影响；规则作者引用时按段落内容（public funds / 债务）分别引用，不按小标题。 | — |

## 三、引擎假设（任务 1.1 新增）

原文未规定、引擎为给出结论而采用的口径。每条都会出现在结果页的 `assumptions` 中。

| ID | 事项 | 原文怎么说 | 出处 | 对引擎的影响 | 预计何时明确 |
|---|---|---|---|---|---|
| PD-053 | qualifying residence 的连续性 | 原文只说哪些路线计入（p23）、哪些不计入（p24），以及保护 / 人权路线与工作 / 家庭路线切换时重新起算（p25）；没有说不计入路线上的时间或许可之间的空隙是"只扣除"还是"打断连续性"。 | p23–p25 | 合格期 = 截至申请日连续处于同一类计入路线的最后一段；中间夹有不计入路线（如 Student、Graduate）或许可之间空隙超过 1 天，都视为中断、从下一段起重新起算。若政府采用"只扣除"口径，日期可能提前。 | 原文未提及 |
| PD-054 | Earned Settlement 的缺席口径 | 原文没有规定 Earned Settlement 下缺席多少天会打断连续居留。 | p22–p25 | 沿用现行 Appendix Continuous Residence CR 3.1（SRC-008）：任意 12 个月缺席不超过 180 天，超过则自该次缺席结束次日重新起算；缺席天数按含出境与入境当日计（偏保守）。CR 3.4 的可豁免缺席理由不建模。 | 原文未提及 |
| PD-055 | dependant 随主申请人定居 | 同时到达的伴侣可与主申请人同时定居（须各自满足相关要求），后到的伴侣须完成同样的合格期；18 岁以下子女随父母定居并豁免收入、债务、英语、Life in the UK；18–24 岁保留 child-dependant 身份者须满足成人强制要求、不需个人收入；家庭符合资格时已满 25 岁者须独立符合资格。 | p29–p31 | **已建模**：Earned Settlement 的 `ES-DEPENDANT-PATHWAY` 见 `docs/contracts.md` §8；现行法律已注册 `CL-SW-PARTNER-5Y`、`CL-SW-CHILD`、`CL-HKBNO-DEPENDANT`、`CL-GT-DEPENDANT`、`CL-FAMILY-CHILD`（§9、§15、§16.5），Appendix Children 已登记为 SRC-018，Skilled Worker 主申请人已定居后的 SW 39.1(b)(i) 亦已支持。HK BN(O) 伴侣／成年子女按 `CL-HKBNO-RESIDENCE-5Y` 判断。缺少 `principal`／`dependantOf` 时仍可能信息不足；不递归评估主申请人本身也是 dependant 的情形。SW 39.1(b)(ii) 已由 `CL-SW-CHILD` 实现，含无当前 dependant 许可的入口、出生证件、年龄、照护及另一位家长的判断。测试 `UK-born child can settle without holding dependant permission`、`child evidence distinguishes no, missing, discretionary and dated answers`。剩余个案证据和裁量见 PD-625；Earned Settlement 主申请人已定居后的缺口见 PD-063，原文未定口径见 PD-056–PD-062。 | 原文规则已定；剩余为建模范围 |

## 四、家庭建模假设（任务 2.2 新增）

dependant 随主申请人定居（SRC-001 Ch.5）时，原文未规定、引擎为给出结论而采用的口径。dependant 的请求须带主申请人的时间线（`SimulationRequest.principal`，见 `docs/contracts.md` §8）。

| ID | 事项 | 原文怎么说 | 出处 | 对引擎的影响 | 预计何时明确 |
|---|---|---|---|---|---|
| PD-056 | dependant 伴侣须满足的收入要求 | 同时到达的伴侣"满足相关要求"即可与主申请人同时定居；Table 1 说强制要求适用于所有路径；没有说伴侣须满足哪一档收入要求，也没有说能否与主申请人合并收入。 | p29；p46 | 伴侣按最低收入要求判断（`ES-EARNINGS-10Y`：7 年中 5 年个人达到 £12,571，或与伴侣合计达到 £25,142），不按主申请人的加速门槛；已录入主申请人且当前以 partner dependant 身份持证时，合计用伴侣本人申报的 `partnerEarnings`，并声明同一税年、真实持续关系及单向依赖的假设。其余合计收入适用 PD-010。 | 原文未提及 |
| PD-057 | 后到伴侣的"同样合格期"取几年 | 后到的伴侣须完成"同样的合格居留期"；p31 Individual B 只举了主申请人走 5 年、伴侣也满 5 年的例子。主申请人走 3 年或 10 / 20 年路径时是否同样取主申请人的年限，原文未说。 SRC-813 对 Recommendation 3 的回应说伴侣双方都须完成适用的合格期，没有说取几年。 | p29；p31；SRC-813 Appendix 4, Recommendation 3 Response, p12 | 后到伴侣的年限取主申请人实际所在路径的年限，最早日期 = 伴侣为同一主申请人的连续 partner dependant 合格居留起点 + 该年限（不早于主申请人的定居时点）。此前的独立许可或其他 dependant 身份不计入。现有输入将连续申报的 partner dependant 许可按同一主申请人处理，并声明假设。 | 原文未提及 |
| PD-058 | 后到的子女 | 原文只讲后到的伴侣须完成同样的合格期；对后到的子女只说 18 岁以下子女随父母定居。 | p29；p31 | 子女不论何时加入，都按主申请人的定居时点随家庭定居，不另计自己的合格期，并声明假设。 | 原文未提及 |
| PD-059 | "保留 child-dependant 身份"的认定 | 18–24 岁"保留 child-dependant 身份"者可随家庭定居；没有说怎样才算保留（是否须持续依赖父母、在学、未独立生活等）。 SRC-813 对 Recommendation 8 的回应沿用“retain child-dependant status”，同样没有认定标准。 | p29–p30；p31；SRC-813 Appendix 4, Recommendation 8 Response, p16 | 当前 episode 为 `DEPENDANT` 且 `dependantOf = 'PARENT'` 即视为保留，不输出 `UNKNOWN`；在 `assumptions` 声明。 | 原文未提及 |
| PD-060 | 25 岁按哪一天的年龄 | 在"家庭符合定居资格时"已满 25 岁者须独立符合资格；没有说"符合资格时"是主申请人首次满足条件之日，还是家庭实际申请之日。 SRC-813 对 Recommendation 8 的回应写作“从 25 岁起，未随家庭定居者”一般须独立申请，同样没有说按哪一天算年龄。 | p30；p31；SRC-813 Appendix 4, Recommendation 8 Response, p16 | 按家庭首次符合资格日计算年龄：主申请人的合格居留起点 + 其路径年限（过去或未来都按这一天），不按模拟日；在 `assumptions` 声明。若按实际申请日，已过资格日才申请的家庭中，部分子女可能已不能随家庭定居：审核修正（review205-1）起，子女在家庭首次符合资格日未满 25 岁、在申请日已满 25 岁且家庭尚未定居时，`ES-DEPENDANT-PATHWAY` 为 `UNKNOWN`（PD-060），解释引 SRC-813 Recommendation 8 Response（p16）"From the age of 25, those who have not settled with their family"。审核修正（review205-2）起，这一分支照常进行 public funds 与 breach 检查，合并 PD-062、PD-013、PD-014，已申报身心状况豁免时另加 PD-651，并合并主申请人的待定项。 | 原文未提及 |
| PD-061 | "父母双方都定居"与单主申请人 | Individual C 是"父母双方都符合资格并一起申请"，Individual D 是"只有在父母双方都定居时"才能作为 dependant 定居；引擎只接收一个主申请人。 委员会追问单亲、父母进入较长路径、能否第一位父母定居即随同的安排；本次只补证据，现有假设保持。 SRC-813 对 Recommendation 9 的回应不同意子女只因一方父母定居就自动定居，子女继续按适用于其本人的规定处理，与 Individual D 一致；仍未说明单亲或父母分处不同路径时怎样定居。 | p31；SRC-041 p1，问题 2–3；SRC-813 Appendix 4, Recommendation 9 Response, p17 | 子女的结论只按一位主申请人评估，假设另一位家长同时定居，或就是主申请人的随行伴侣；在 `assumptions` 声明。单亲家庭、另一位家长不在英或另有路线的情形未建模。 | 原文未提及 |
| PD-062 | 成年 dependant 本人用过 public funds 或有 breach | 原文对主申请人规定：用过 specified public funds 或成年后有 qualifying breach 进入 20 年路径；对 dependant 只说随主申请人定居，没有说 dependant 本人的 public funds 或 breach 是否让其另走 20 年。 | p13；p18；p29–p30 | 伴侣或 18 岁及以上子女本人的 `ES-PUBLIC-FUNDS` 或 `ES-BREACH` 为 `FAIL` 时，`ES-DEPENDANT-PATHWAY` 输出 `UNKNOWN`（PD-062），结论最多为 `POTENTIALLY_ELIGIBLE`。 | 原文未提及 |

## 五、现行法律补全与剩余过渡安排（任务 2.5 新增）

| ID | 事项 | 原文怎么说 | 出处 | 对引擎的影响 | 预计何时明确 |
|---|---|---|---|---|---|
| PD-063 | 主申请人已定居后其 dependant 如何定居 | Ch.5 只讲 dependant 与主申请人同时定居、后到伴侣须完成同样的合格期、18 岁以下子女随父母定居；没有说主申请人已经定居（或入籍）后，其伴侣 / 子女按什么路径与年限定居。现行规则对此有 SW 39.1(b)。 | p29–p31 | 主申请人时间线带 `settled`（且不晚于申请日）时，`ES-DEPENDANT-PATHWAY` 输出 `UNKNOWN`（PD-063），不给年限与日期；没有其他 `FAIL` 或用户漏填时结论为 `POTENTIALLY_ELIGIBLE`。现行法律栏按 SW 39.1(b) 照常判断。 | 原文未提及 |

## 六、难民路径建模（任务 3.4 新增）

| ID | 事项 | 原文怎么说 | 出处 | 对引擎的影响 | 预计何时明确 |
|---|---|---|---|---|---|
| PD-064 | 从 Protection Work and Study 回到 Core Protection | 原文只说从 Core Protection 转入 Protection Work and Study 时 10 年自转入起算、Core Protection 时间不计入；没有说失去工作等原因回到 Core Protection 后，此前的保护类时间如何计入 20 年。 | p38；p40 | 当前为 Core Protection 且紧接其前是 Protection Work and Study 时，`ES-RESIDENCE` 输出 `UNKNOWN`（PD-064）；年限仍按自回切起算的 20 年投影。 | 原文未提及 |
| PD-065 | 有其他 qualifying breach 的难民 | 第 1 章说成年后的 qualifying breach（逾期停留、违反条件、欺骗、妨碍管制）让任何申请人进入 20 年路径，Table 1 注明"所有强制要求适用于所有路径"；Table 2 只列非法入境的后果，没有提其他 breach。 | p13；p46；p47–p48 | 保护类路线上的成年后非法入境只按 Table 2 加 10 年，不算 `ES-BREACH`；其他 breach 照常让 `ES-BREACH` `FAIL`：Safe and Legal 与 Protection Work and Study 落到 20 年兜底（叠加非法入境的 10 年），Core Protection 本来就是 20 年；兜底自当前保护类路线的合格期起点起算。 | 原文未提及 |
| PD-066 | Protection Work and Study 用过 public funds 后的 20 年从何时起算 | 原文说难民须 5 年未用 public funds 才能走"短于 20 年"的路径，没有说这 20 年是否把此前的 Core Protection 时间算进去。 | p39；p38 | 按 p25 / p38 的"转入新路线重新起算"，20 年兜底自 Protection Work and Study 的合格期起点起算，假设说明。 | 原文未提及 |
| PD-067 | 难民的 dependant | 第 7 章与 Table 2 只讲获保护的本人，没有说其伴侣、子女（如 family reunion）按什么路径定居；第 5 章的 dependant 规则是否适用于保护类路线未说明。 | p36–p40；p47–p48；p28–p31 | 申请日持保护类路线 `DEPENDANT` 许可：短路 `PROTECTION`，Earned Settlement 栏 `REQUIRES_REGULATED_REVIEW`，现行法律栏照常评估。 | 原文未提及 |
| PD-068 | Safe and Legal 难民的 asylum support 偿还 | p8 注 1 与 p39 说领过 asylum support 且须偿还者须已偿还或按计划还款；Table 2 只在 Protection Work and Study 与 Core Protection 两行列出这一要求，Safe and Legal 一行没有。 | p8 注 1；p39；p47 | `ES-ASYLUM-SUPPORT` 在保护类路线里只对 Protection Work and Study 与 Core Protection 运行；Safe and Legal 不评估（不出现在 `rules[]`）。4.5 起非保护类路线按 p8 注 1 也运行（申报了才判断，缺省按未领取处理），Safe and Legal 仍不评估。 | 原文未提及 |

## 七、现行法律栏扩展（任务 4.2 新增）

以下条目的出处是现行 Immigration Rules 的 Appendix（SRC-020 Hong Kong BN(O)、SRC-021 Global Talent、SRC-022 Settlement Family Life），段号为 Rules 段落号，不是 SRC-001 的页码；"原文未提及"指该 Appendix 未作规定。

| ID | 事项 | 原文怎么说 | 出处 | 对引擎的影响 | 预计何时明确 |
|---|---|---|---|---|---|
| PD-069 | 合并"可定居路线"的时间 | HK 62.1(b) 要求连续 5 年持"可定居路线"（a route under which a person can settle）的许可；SETF 3.2 允许 10 年路线在满足条件时补计"任何含定居规则的其他路线"的时间。两处都没有列出哪些路线属于此类。 | SRC-020 HK 62.1(b)；SRC-022 SETF 3.2 | 只计本路线（BN(O) 段；家庭伴侣 10 年路线为 SETF 3.1 列出的许可）；紧接之前有其他路线的许可时，居留规则在假设里说明"若该路线可定居，实际日期可能更早"。结论按只计本路线的年限给出，可能偏晚。 | 原文未提及（需逐条路线核对其 Appendix 是否为 route to settlement） |
| PD-070 | 5 年伴侣路线的"连续居住"如何因缺席中断 | E-ILRP.1.3 要求在英国连续居住至少 5 年（60 个月）；Appendix FM 没有引用 Appendix Continuous Residence，也没有规定多长的缺席会中断连续居住（E-ILRP.1.5 只对 FM-SE 26A 的期间免除"在英国"）。 | SRC-024 E-ILRP.1.3、E-ILRP.1.5 | `CL-FAMILY-RESIDENCE` 的 5 年路线不因缺席重新起算；填了缺席时在假设里说明（PD-070）。 | 原文未提及 |

本节的范围说明按当前规则注册表更新；以下区分已支持条件与仍保留的建模取舍，不为后者另设政府未定 PD。

- **后续已支持的 dependant**：HK BN(O) 伴侣／成年子女按 `CL-HKBNO-RESIDENCE-5Y`；未成年子女与 adult dependant relative 按 `CL-HKBNO-DEPENDANT`。Global Talent 的伴侣／子女按 `CL-GT-DEPENDANT`；家庭路线子女按 `CL-FAMILY-CHILD`，其中 10 年路线走 Appendix Settlement Family Life，5 年伴侣路线的子女走 Part 8 para 298（PD-074 已关闭）。依赖主申请人的分支须提供其时间线；各规则仍保留关系、年龄、照护与许可连续性等假设，不能概括成所有家属情形均已覆盖。
- Global Talent 的 GT 10.1（背书未被撤回）与 GT 10.2（上一段许可期间在背书或奖项领域有收入）：按满足处理，写进 `CL-GT-RESIDENCE` 的假设。
- GT 11.3(f)(h) 的 Tier 1 与 Representative of an Overseas Business：`Route` 中没有，不计入，写进假设。
- 家庭伴侣 10 年路线的 SETF 3.1(e)（基于 Article 8 的 Leave Outside the Rules）：无法与其他 Leave Outside the Rules 区分，不计入；SETF 7.2–7.3（关系真实持续、以当前关系持许可满 1 年）按满足处理。
- 家庭伴侣 5 年路线的财务要求按申请日前最近一个完整纳税年度的本人加伴侣收入判断；收入不足时可用储蓄补足（E-LTRP.3.1(b) / 3.7(b)，任务 6.4 起建模，见 `docs/contracts.md` §17），伴侣领取 E-LTRP.3.3(a) 所列福利时见 PD-075；Appendix FM-SE 证据规则、E-LTRP.3.2 的来源种类与住宿要求（E-LTRP.3.4）未建模；过渡门槛以最早一段已申报的五年伴侣许可生效日近似首次成功申请的递交日（SRC-024 E-LTRP.3.5–3.6）；同一伴侣（E-ILRP.1.4、E-LTRP.3.6）与关系真实持续（E-LTRP.1.7–1.10）按满足处理。
- HC 1691 不覆盖 Appendix Hong Kong BN(O)：已由 SRC-007 EM 5.60 确认（列出升 B2 的 Appendix 中没有它），HK 60.1 一律 B1，不是待定事项。

## 八、现行法律栏扩展二（任务 5.2 新增）

以下条目的出处是现行 Immigration Rules 的 Appendix（SRC-023 Settlement Protection），段号为 Rules 段落号；"原文未提及"指该 Appendix 未作规定。

| ID | 事项 | 原文怎么说 | 出处 | 对引擎的影响 | 预计何时明确 |
|---|---|---|---|---|---|
| PD-071 | 难民 5 年"连续期间"如何因缺席中断 | STP 3.1 要求在英国连续至少 5 年持 refugee status 或 humanitarian protection；该 Appendix 没有引用 Appendix Continuous Residence，也没有规定多长的缺席会中断连续期间。 | SRC-023 STP 3.1 | `CL-PROTECTION-RESIDENCE-5Y` 不因缺席重新起算；填了缺席时在假设里说明（PD-071）。 | 原文未提及 |
| PD-072 | 难民定居的英语与 Life in the UK 要求 | Appendix Settlement Protection 的主申请人定居要求（STP 1.1–STP 5.3）没有英语等级、Appendix English Language、Appendix KOL UK 或 2027-03-26 起 B2 的条款。 | SRC-023 STP 1.1–STP 5.3 | 难民 5 年候选不含 `CL-ENGLISH` / `CL-KOL`；两条规则照常运行但只用于 Long Residence 10 年候选，解释写明 STP 未设要求（PD-072）。不从其他路线照搬。 | 原文未提及 |
| PD-073 | 2022-06-28 及以后申请庇护而获 humanitarian protection 者的许可类别 | STP 1.3(a) 对 2022-06-28 前的庇护申请列出 refugee 与 humanitarian protection 许可；STP 1.3(b) 对此后的申请只列 refugee permission to stay。 | SRC-023 STP 1.3 | 本工具不区分 refugee 与 humanitarian protection，`CL-PROTECTION-RESIDENCE-5Y` 按持有所列许可处理，在假设里说明（PD-073）。 | 原文未提及 |

本任务另有以下未建模的点。它们是引擎范围的取舍，不是政府未定的细节，所以不设 PD 编号；结果页通过规则的解释或假设说明。

- 难民的 dependant（STP 6.1–STP 10）：`CL-SCOPE` 输出 `UNKNOWN`，解释"只建模该路线的主申请人"（任务 5.4）。
- STP 2.1 的 suitability：与 Part Suitability 一样未建模，写进现行法律栏的建模范围说明。
- STP 4.1 持续保护身份按用户申报（`protectionStatusRevoked`，缺省按仍持有）；STP 4.2 的 safe return review 结果无法预判；STP 5.2 不满足定居时再获至少 30 个月保护许可：都写进 `CL-PROTECTION-STATUS` 的假设。
- 现行法律下不区分 Earned Settlement 的三条保护类路线：`CORE_PROTECTION`、`PROTECTION_WORK_AND_STUDY`、`SAFE_AND_LEGAL`、`LEGACY_SAFE_AND_LEGAL` 的主申请人片段连续计入 STP 3.1；作为 dependant 的时间不计。
- UK Ancestry（SRC-026）：UKA 10.3（申请日为 Commonwealth citizen）与 UKA 12.1（仍满足 UKA 4.1–6.1）按满足处理，写进 `CL-ANCESTRY-RESIDENCE-5Y` 的假设；dependant（UKA 18–UKA 36）由 `CL-SCOPE` 输出 `UNKNOWN`。
- Innovator Founder（SRC-027）：INNF 17.1(f) 各项由用户自报（`innovatorSettlementCriteria`），金额与岗位数不由引擎判断；INNF 17.1(a)–(e)、INNF 15.2(e)、INNF 17.3、INNF 17.4 写进 `CL-INNOVATOR-ENDORSEMENT` 的假设。主申请人定居没有英语要求是原文写明的（INNF 15.1–21.6；EM 5.60 涉及的是 dependant 的 INNF 39.1），不是待定事项。dependant 由 `CL-SCOPE` 输出 `UNKNOWN`。
- Private Life（SRC-028）：PL 13（英国出生的儿童）、PL 14.1A / PL 14.2(b) / PL 14.2A（2022-06-20 前的过渡安排）、PL 12.3–12.5（suitability 事由要求 10 年）未建模，PL 14.3(e) 的 Article 8 Leave Outside the Rules 不计入，都写进 `CL-PRIVATE-LIFE-RESIDENCE` 的假设；PL 14.4 的其他可定居路线归入 PD-069。dependant（PL 19–PL 33）由 `CL-SCOPE` 输出 `UNKNOWN`。

## 九、现行法律栏 dependant（任务 5.4 新增）

| ID | 事项 | 原文怎么说 | 出处 | 对引擎的影响 | 预计何时明确 |
|---|---|---|---|---|---|
| PD-074 | Appendix FM 5 年路线伴侣的子女如何定居 | D-LTRC.1.1 末句：随按 Appendix Settlement Family Life 申请的伴侣或父母定居的子女适用该 Appendix；否则适用 Immigration Rules Part 8 第 298 段。Part 8 已于任务 6.1 登记为 SRC-029。 | SRC-024 D-LTRC.1.1；SRC-029 para 298 | **已关闭（SRC-029，任务 6.2）**：按 para 298 建模（`docs/contracts.md` §16.5）。`CL-SCOPE` 对这类子女为 `PASS`；`CL-FAMILY-CHILD` 判断主申请人已定居或同时获批定居（298(i)），时点为主申请人现行法律栏的日期，子女本人没有合格期；已满 18 岁按 Appendix KoLL 核英语与 Life in the UK（298(vii)）。298(i) 的具体情形与 298(iii)–(v) 写进假设。不再输出 PD-074。 | 已明确：SRC-029（2026-08-03，HC 259） |

## 十、现行法律栏家庭财务（任务 6.4 新增）

以下条目以现行 Immigration Rules Appendix FM（SRC-024）及 Appendix FM-SE（SRC-053）为准，计算程序见 Home Office 指引（SRC-054）。

| ID | 事项 | 原文怎么说 | 出处 | 对引擎的影响 | 预计何时明确 |
|---|---|---|---|---|---|
| PD-075 | 伴侣领取指定福利时的 adequate maintenance 及 accommodation | 当期可计每周净收入加合规储蓄的周等值，扣除每周住房成本及 Council Tax，与决定日同等英国家庭的 Income Support 比较。等于基准满足金额测试。另核指定福利及财务证据、住宿权属或专用空间、拥挤及公共卫生要求。 | SRC-024 E-LTRP.3.1(c)、3.3、3.4、3.7(c)、3.9、E-ILRP.1.3(1A)；SRC-053 ¶11–12B、¶18–20；SRC-054 pp9–10、12–19、22–26；SRC-780 至 SRC-783 | **任务 190 已实现 `CL-FAMILY-FINANCIAL` 的指定福利分支**。测试 `adequate maintenance compares weekly pence at and below the decision-day benchmark`、`adequate maintenance distinguishes missing confirmations from explicit no`。缺少可能改变结论的答项或改期后证据待复核时仍为 `UNKNOWN`。住宿依据自报的合规和证据结论，EX.1 或个案证据采纳待核时留空（PD-622）。费率和家庭档未定见 PD-620、PD-621。 | 2026-12-03 |

## 十一、预算提案与既有规则歧义（任务 12.2 新增）

本节仅登记待定内容，不修改引擎、参数或现有规则集的生效范围。预算案给出的方向／季节／年份不等于精确生效日；现行已明确的 Graduate 申请日分界和 HPI cap 不列为政府未定。

| ID | 事项 | 原文怎么说 | 出处 | 对引擎的影响 | 预计何时明确 |
|---|---|---|---|---|---|
| PD-076 | 新 work visa 薪资门槛、折扣与过渡 | 预算拟调整 occupation-specific 与一般门槛、年度更新、统一 new entrant 折扣并移除 PhD 折扣；议会答复重述方向和春季窗口，但没有列出新金额、完整资格或过渡边界。 | SRC-032 §7.9，Implementing Migration Advisory Committee (MAC) recommendations on visa salary requirements；SRC-033，40064 Answer ¶2–6、¶10（Budget ¶6.94） | 新一般门槛、各 SOC going rate、折扣数值、在途适用与是否涉及 settlement 表均为 `UNKNOWN`；保留 SRC-004 SW 24.3／SRC-017 的现行数据，不把 MAC 建议或旧工资数据计算结果当新法。 | 计划 2027 年春季；确切日期与细节原文未提及（SRC-033 Answer ¶2、¶10） |
| PD-077 | Graduate 大学例外的认定与申请边界 | 预算拟让高合规且就业结果良好的大学毕业生获得两年 Graduate 许可；未定义新条件、认定大学名单或适用申请日。 | SRC-032 §5.6 #access-to-talent、§7.9 Extending the graduate visa from 18 months to two years for eligible universities；SRC-034 GR 4.1、GR 8.1 | 预算例外资格及适用日为 `UNKNOWN`，不覆盖已入法的 GR 8.1：非博士在 2027-01-01 前申请两年、自该日起申请 18 个月，博士三年（SRC-034 GR 8.1）。现引擎未实现 Graduate 发签时长判断。 | 新例外确切实施日原文未提及 |
| PD-078 | HPI 扩容后的名单、cap 与实施边界 | 预算拟扩大名单并按比例增加 cap。Home Office 书面答复明确，院校须在相关年份 THE、QS、ARWU 三个榜单中至少两个进入前 150。 | SRC-032 §5.6 #access-to-talent、§7.9 Expanding the High Potential Individual visa；SRC-058，40091 Answer ¶1 后的榜单及 ¶2；SRC-035 HPI 1.6A、5.1–5.3；SRC-036 正文首段与大学表 | 扩容名单、新申请 cap 和生效日为 `UNKNOWN`。现行 8,000 年度申请 cap（SRC-035 HPI 1.6A）和按学位授予日匹配年度名单（HPI 5.2）继续适用。现引擎不判断 HPI 入境／发签资格。 | 筛选方法已明确（SRC-058，2026-11-04）。正式扩容名单、新申请 cap 和生效日仍待公布。 |
| PD-079 | 最长六个月 curtailment 的适用与分档 | 预算和议会答复拟让 highest skilled workers 获最长六个月找新工作的 curtailment 期间，时长取决于此前高薪岗位的工作年限；未给完整 eligible cohort、起算、分档或过渡。 | SRC-032 §7.9 Extending visa curtailment to six months；SRC-033，40064 Answer ¶9–10（Budget ¶6.95） | 资格、具体时长与边界为 `UNKNOWN`；不等同所有 Skilled Worker 自动享有六个月，不与 SRC-001 的 care worker 专门安排合并，现引擎不新增该判断。 | 计划 2027 年；确切日期与细节原文未提及（SRC-033 Answer ¶9–10） |
| PD-080 | SW 24.3 row E 在 SW 14.5(c) 截止后的表格引用 | SW 24.3 row E 引用 SW 14.5(c) 的表，SW 24.4(a) 将 SW 14.1–14.5 用于定居薪资。Home Office 指引明确将 2026-12-01 前的申请日限制用于 settlement，并要求满足 SW 14.5(c) 的全部条件才能用该过渡安排。 | SRC-004 SW 14.5(c)(iii)、SW 24.3 row E、SW 24.4(a)；SRC-050 §13.5 `#transitional-arrangement-for-phd-level-roles`、§22.4 `#sponsorship-and-salary` 表后首段 | 已实现 `CL-SW-SALARY`、`CL-SW-GOING-RATE`。2026-12-01 起按 Tables 2、2aa、2a、3、3a、4、5 核对适用 going rate；此前满足全部条件才用 SW 14.5(c) 全额表。测试 `uses full SW 14.5(c) rate for %s from %s only before the cutoff`、`Tables 3, 3a, 4 and 5 select the published rate and its own working basis`。未核实的定居递交日、担保工作和薪级资料见 PD-626。 | 已实现；递交日的个案证据须补齐 |

## 十二、Skilled Worker 新入职者期限（任务 32 新增）

| ID | 事项 | 原文怎么说 | 出处 | 对引擎的影响 | 预计何时明确 |
|---|---|---|---|---|---|
| PD-081 | 境内提前换签时 SW 12.3 的逐日核算 | SW 12.3 看获批后的合计许可。Skilled Worker 指引把已持 Graduate 时间列入，并以境内决定日作为新许可起日。取消许可指引明确新许可获批后原许可已被替代。合读可推导原 Graduate 许可的未用时间不再累计，具体日期计入哪一段及 section 3C 延续期间在该上限下怎么计仍待核。 | SRC-004 SW 12.3、18.1–18.1A；SRC-050 §16.1 `#year-time-limit`、§23.1 `#dates-granted`；SRC-059 `#premature-end-of-employment-or-study-cancellation-process` 首个列表项 | 后续以有证据的许可有效区间、拟决定日及 CoS 起止日期核算。缺乏决定日、CoS 或关键边界足以改变判定时，保持 `UNKNOWN`。任务 35 的申请检查按此实现：section 3C 延续期计入与否会改变结论时为 `UNKNOWN`。 | 许可替代已有依据（SRC-059）。逐日边界与 section 3C 的计法待 Home Office 明确或公布算例。 |

## 十三、护工过渡的居留合并（任务 33d）

| ID | 事项 | 原文怎么说 | 出处 | 对引擎的影响 | 预计何时明确 |
|---|---|---|---|---|---|
| PD-082 | 护工过渡合格期能否合并普通 Appendix FM 伴侣许可 | 政府回应保留现有合格期，案例 A 要求符合现有路线要求，但没有列可合并的许可，也未说明过渡期是否沿用 SW 21.2。普通 Appendix FM 伴侣许可不在 SW 21.2(a)–(h) 清单中，(i) 仅有指定时期的等候例外。 | SRC-001 p42，Care workers；p45，Individual A；SRC-004 SW 21.1–21.2 | 现有改革过渡候选使用通用改革居留起点。若日期依赖合并普通伴侣许可，官方口径仍未定，待实施规则确认。任务 33d 只登记。 | 原文未提及 |

## 十四、改革贡献与保护路线（任务 33e）

| ID | 事项 | 原文怎么说 | 出处 | 对引擎的影响 | 预计何时明确 |
|---|---|---|---|---|---|
| PD-083 | Protection Work and Study 仅贡献不达标时能否按较长期限定居 | Table 2 将持续贡献列为 Protection Work and Study 的要求。书面答复只确认非 Safe and Legal 难民的一般 20 年合格期，并说明工作或学习可缩短期限。两处均未说明仅贡献不达标时能否沿用 Protection Work and Study 的许可累计 20 年、需否转回 Core Protection，或应从哪一天起算。 | SRC-001 p38、p47 Table 2；SRC-038 Answer ¶2 | 贡献未满足时，其贡献规则维持 `FAIL`，并说明较长期限的资格与起算尚待明确。已确认的成年违规或 public funds 使用仍按 PD-065／PD-066 处理。 | 原文未提及 |

## 十五、澳大利亚试点（第 17 阶段）

| ID | 事项 | 原文怎么说 | 出处 | 对引擎的影响 | 预计何时明确 |
|---|---|---|---|---|---|
| PD-084 | 入籍出境天数中出入境当天的计法 | 法条只规定出境合计上限，没有说出入境当天怎么算。内部 SOP 正文称两天都计为在澳，但同页示例的天数等于入境日减出境日，每次出境多算一天。 | SRC-061 s22(1A)–(1B)；SRC-068 p6 | 不输出 `UNKNOWN`。引擎按 SOP 正文计（两天都在澳），另按示例算法再算一次；两者最早日期不同时，摘要列出按示例算出的日期并标 PD-084。合计接近上限时，按示例须等出境记录移出窗口，日期可能晚出很多，不止一天。 | 原文未提及 |
| PD-085 | 186 TRT"合计至少 2 年"跨多段签证时的天数 | 条例只写 3 年内合计至少 2 年，官方页面也没有换算成天数。窗口内连续一段时按日历 2 年即可；分成多段时，2 年是 730 还是 731 天不明。 | SRC-062 186.226(1)、186.227(1)；SRC-064 | 不输出 `UNKNOWN`。窗口内有一段连续满 2 个日历年即满足；否则要求各段合计不少于 731 天（2 年最多的天数），门槛最多比按 730 天计多一天；但若多出的那天已不再持合格签证，可递交日期会推到下一次满足的时候，可能晚得多。结果页声明此假设。 | 原文未提及 |

## 十六、新西兰试点（第 18 阶段，任务 60）

| ID | 事项 | 原文怎么说 | 出处 | 对引擎的影响 | 预计何时明确 |
|---|---|---|---|---|---|
| PD-086 | 入籍在境天数中出入境当天的计法 | 法条只写在新西兰的天数；govt.nz 说明没有写计法。内政部依 OIA 21/22-0423 公开的在境计算器规格，示例把离境日与返回日都计为在境。 | SRC-070 s8(2)(b)；SRC-073 OIA 21/22-0423 p9–p10 | 引擎按计算器规格把出入境当天都算在境，不再另列其他计法。 | 已明确（2026-11-21，第三轮审核时补登计算器规格） |
| PD-087 | 旅行条件与首次入境期限的最后一天 | R5.66 写"自首次以居民身份在新西兰之日起 2 年""获批后 1 年内首次入境"，没有说周年当天是否还在期限内。签证上会印出具体日期。 | SRC-072 R5.66.1、R5.66.5 | 不输出 `UNKNOWN`。表单可填签证上印的旅行条件到期日，填了即按该日计；没填时按现行 R5.66.5 推算，周年前一天为最后一天（与澳洲"自批准日起 5 年"同一计法）。早年获批的签证适用当时的规则，结果提示以签证为准。 | 签证上的日期即可确认 |
| PD-088 | 居民签证因旅行条件失效之后的情况 | RV1.5 规定旅行条件到期时人在境外，或离境时没有有效旅行条件，居民签证失效。失效后能否按 RV2.5(a)(ii) 在 90 天内以前持有人身份申请永久居民签证，或按 RV4 再获居民签证，取决于适用条件和个案材料。**失效时点备注。** 旅行条件到期后才离境时，s63(2)(a) 所列时点是离境日与时刻。Visa Pak 588 p2 的示例则把 2024 年 3 月 1 日无有效旅行条件离境记为 3 月 2 日失效，并指向 Visa Pak 194。 | SRC-071 p85 s63(2)；SRC-072 RV1.5、RV2.5(a)(ii)；SRC-230 RV4；SRC-073 Visa Pak 588 p2 | 按录入的行程签证会失效、而那时还没有永久居民签证的：旅行条件一项判为无法满足；永久居民签证与入籍在失效日之前达不到的，输出 `UNKNOWN`。两处现有引擎在旅行条件到期后才离境时均取离境次日。若申请日卡在日期边界，两种口径可能影响失效后申请的判断，包括 RV2.5(a)(ii) 的 90 天窗口。 | 失效时点的两种口径待复核 |

## 十七、加拿大试点（第 18 阶段，任务 61）

| ID | 事项 | 原文怎么说 | 出处 | 对引擎的影响 | 预计何时明确 |
|---|---|---|---|---|---|
| PD-089 | 永居满 5 年后，居住义务窗口是否包含审查当天 | s28(2)(b)(ii) 写"审查前的 5 年"；PDI 以收件日为审查日，示例把两端日期都写上，没说收件当天算不算。 | SRC-075 s28(2)(b)(ii)；SRC-078 | 不输出 `UNKNOWN`。引擎按审查日（模拟日）前 5 年计、不含审查当天，结果声明此假设。差别最多一天。 | 原文未提及 |
| PD-090 | 入籍"申请日"指哪一天 | 法条写 date of application，没有定义；IRCC 公开的资格页与计算说明按签署日计，纸质申请签署日不得早于收件日 90 天以上；待核的是网上申请时账户内计算器实际取哪一天。 | SRC-074 s5(1)(c)(i)；SRC-076；SRC-077 | 不输出 `UNKNOWN`。引擎把算出的日期称为"最早签署日"，结果声明此假设；网上申请以账户内官方计算器为准。 | 原文未提及 |
| PD-091 | 审查日或申请日为 2 月 29 日时"5 年前"取哪天 | 法条与指引都没写。 | SRC-074 s5(1)(c)(i)；SRC-075 s28(2)(b)(ii) | 不输出 `UNKNOWN`。引擎取 5 年前的 2 月 28 日（窗口多一天），结果声明此假设。 | 原文未提及 |

## 十八、美国试点（第 18 阶段，任务 62）

| ID | 事项 | 原文怎么说 | 出处 | 对引擎的影响 | 预计何时明确 |
|---|---|---|---|---|---|
| PD-092 | 提前递交时，窗口里取得永居之前的日子算不算实际在美 | 法条写递交日前 5 年（3 年）内在美一半时间，没限于永居之后；N-400 说明写"递交前所需连续居住期间内"。 | SRC-079 8 U.S.C. 1427(a)、1430(a)；SRC-081 Vol 12 Part D Ch 4；SRC-082 N-400 填表说明 p18 | 不输出 `UNKNOWN`。引擎只算取得永居之后的日子（偏保守），结果声明此假设。 | 原文未提及 |
| PD-093 | "超过 6 个月""不满 1 年"按天还是按月 | PM 给出 180、365 天，同时汇总表又写"4 年 6 个月""4 年零 1 天"，按月与按天的日期差 1 至 4 天。 | SRC-080 8 CFR 316.5(c)(1)；SRC-081 Vol 12 Part D Ch 3(C) | 不输出 `UNKNOWN`。PM 正文写"超过 180 天"，示例与汇总表按日历月计（8 个月示例：2018-08-01 返美、2023-02-01 起可递交；表：返美后 4 年零 6 个月）。两种读法都不推定中断才算无须反驳；按月计更早的日期在摘要另列。"满 1 年"按 365 天计，与"4 年零 1 天"一致。 | 原文未提及 |
| PD-094 | 取消条件递交期的最后一天，以及 2 月 29 日起算的两周年 | 法条写两周年前 90 天内；两周年当天能否递交没写。USCIS 一般规则：以天数表述的递交期最后一天是周末或联邦假日的，纸质递交顺延到下一个工作日，网上递交不顺延。 | SRC-079 8 U.S.C. 1186a(d)(2)(A)；SRC-080 8 CFR 216.4(a)(1)；SRC-081 Vol 1 Part B Ch 6(E)；SRC-082 | 以两周年前一天为最后一天；最后一天是周末或联邦假日（5 U.S.C. 6103）时，I-751 到下一个工作日为止输出 `UNKNOWN`（纸质可按时、网上不行）；I-829 只能纸质递交（SRC-082），最早与最晚送达日都取工作日，顺延期间算按时；2 月 29 日起算的两周年取 3 月 1 日。SRC-318 91 FR 61940、61985 的 8 CFR 216.6(a)(1)(ii) 自 2026-11-30 起明确单独递交 I-829 的家属适用投资人的窗口。缺投资人取得条件居留的日期时为 `UNKNOWN`。 | 原文未提及 |
| PD-095 | 绿卡返美的"不满 1 年"与"超过 180 天"怎么计 | 8 CFR 211.1(a)(2) 写不满 1 年，INA 101(a)(13)(C)(ii) 写超过 180 天，都没说出入境当天。 | SRC-079 8 U.S.C. 1101(a)(13)(C)(ii)；SRC-080 8 CFR 211.1(a)(2) | 不输出 `UNKNOWN`。"不满 1 年"按返美日早于离境日的周年计；"超过 180 天"按整天在境外的天数计。满 1 年的输出 `UNKNOWN`（须回美证或 SB-1）。 | 原文未提及 |
| PD-096 | 州或辖区居住的日历月算法、提前递交及面谈日 | 法规允许符合提前递交的申请按面谈前 3 个月核对，辖区居住期须落在适用的法定居住期内。确切面谈日按个案通知确定。 | SRC-079 8 U.S.C. 1427(a)、1430(a)；SRC-080 8 CFR 316.2(a)(5)、316.5(b)(1)(i)、334.2(b)；SRC-081 12 USCIS-PM D.6(D) | 完整版按日历月计。适用面谈规则且尚未住满时可递交，缺面谈日则核准条件为 `UNKNOWN`。非提前递交按递交日核对。缺起住日时辖区项为 `UNKNOWN`。旧时间入口继续按递交前住满计算。 | 原文未提及 |

## 十九、西班牙试点（第 18 阶段，任务 63）

| ID | 事项 | 原文怎么说 | 出处 | 对引擎的影响 | 预计何时明确 |
|---|---|---|---|---|---|
| PD-097 | 长期居留出境上限的计法：月数怎么换算、出入境当天算不算在西班牙 | art. 183.2 只写"6 个月""10 个月"；只有免签短期停留（art. 48.2）规定入境、出境当天都算停留。 | SRC-083 art. 183.2、art. 48.2；SRC-084 art. 5.1 | 单次出境按离境日起 6 个日历月判断；合计出境按天数：不超过 10 个日历月可能的最少天数算满足，超过最多天数算不满足，其间不作为最早日期、在摘要另列；出入境当天按在西班牙计。 | 原文未提及 |
| PD-098 | 学习停留（estancia por estudios）是否算合法居留 | 国内长期居留一章没有提学习停留；条例把学习列为 estancia 而非 residencia。入籍方面，官方说明只认居留许可。 | SRC-083 art. 183.1、art. 176；SRC-085 | 长期居留与入籍都不计学习停留；长期居留把计入学习停留后的日期在摘要另列，只有计入学习停留才能满足的输出 `UNKNOWN`。 | 原文未提及 |
| PD-099 | 两张许可之间的空档 | 条例允许居留许可到期后 3 个月内补交续期（如 art. 64.1）；长期居留申请在到期后 3 个月内递交的，原许可延长至决定（art. 184.2）。续期空档是否算合法居留没写。 | SRC-083 art. 64.1、art. 184.2；SRC-090 art. 30 | 不输出 `UNKNOWN`。录入的许可之间有空档即中断，结果声明此假设；按时续期的许可请连续录入。到期后 3 个月的最后一天是周六、周日的顺延到下一个工作日（Ley 39/2015 art. 30.5）；国家与自治区节假日不建模，节假日顺延的那天仍判不满足（偏保守）。 | 原文未提及 |
| PD-100 | 入籍"连续居留"允许多少缺席 | 民法典 art. 22.3 只要求居留连续，没有缺席天数；官方说明也没有。 | SRC-084 art. 22.3；SRC-085 | 年限内有出境记录的，入籍输出 `UNKNOWN`，摘要给出不计出境时的日期与出境合计天数。 | 原文未提及 |

## 二十、希腊试点（第 18 阶段，任务 64）

| ID | 事项 | 原文怎么说 | 出处 | 对引擎的影响 | 预计何时明确 |
|---|---|---|---|---|---|
| PD-101 | 黄金签证（Β.5）期间能否计入长期居留的 5 年 | άρθ. 144 不计 άρθ. 143 παρ. 2 ε 的"临时居留身份"，法典把凭国家签证的居留（Ζ）定为临时居留（άρθ. 4 κθ、67），投资类许可没有被明文排除，也没有找到现行指引（移民部 2015 年的旧制通函允许旧制黄金签证累计，未存档）。 | SRC-086 άρθ. 4 κθ、67、143 παρ. 2；SRC-087 ν. 5307/2026 άρθ. 179 | 国家签证期间不计；黄金签证期间不作为满足条件的依据，计入后的日期在摘要另列，只有这类期间时输出 `UNKNOWN`。 | 原文未提及 |
| PD-102 | 长期居留出境上限的计法 | 法条写"短于 6 个连续月""合计不超过 10 个月"，没有换算成天数，也没说出入境当天。 | SRC-087 ν. 5307/2026 άρθ. 179（άρθ. 144 παρ. 3） | 单次按离境日起 6 个日历月判断；合计不超过 10 个日历月可能的最少天数算满足、超过最多天数算不满足，其间另列；出入境当天按在希腊计。 | 原文未提及 |
| PD-103 | 学习期间"按一半计"怎么换算 | 条文只给比例，没有说怎样折算与取整。 | SRC-087 ν. 5307/2026 άρθ. 179（άρθ. 144 παρ. 2） | 长期居留按半天精确折算：不间断许可期间内普通许可每天记 2 个半天、学习每天记 1 个，合计须达 5 年天数的 2 倍，达到即算满足；折算后的期间超过 5 年时，出境上限按整段期间检查。入籍不计学习期间：移民法典 άρθ. 123 παρ. 6（SRC-086 p82）规定学生、志愿者的居留不计入取得其他权利；职业培训未点名，也按不计处理，结果声明此假设。 | 原文未提及 |
| PD-104 | 黄金签证续期期间的边界与新许可的起算日 | 法条写到期前 2 个月、到期后 3 个月，没说当天是否包含；续期后的新许可从哪天起算没写。 | SRC-087 ν. 5275/2026 άρθ. 12 | 不输出 `UNKNOWN`。按日历月计、到期日当天仍在期间内；新许可起算日以许可卡为准。 | 原文未提及 |
| PD-105 | 新法 Β.5 是否属于入籍认可的居留身份 | 国籍法典清单（άρθ. 5 παρ. 1 ε αθ）只点名旧法投资者许可：ν. 4251/2014 άρθ. 16、20 与 ν. 3386/2005 άρθ. 36Α；内政部指引按通称列入投资者永久居留许可。 | SRC-088；SRC-089 编纂版 p9 | 不输出 `UNKNOWN`。按指引把 Β.5 期间计入入籍年限，结果声明此假设。 | 待部长决定更新清单 |
| PD-106 | 入籍"连续居留"允许多少缺席 | άρθ. 5 只写"连续"，没有缺席天数；内政部把持续居住列为社会融入的证明事项。 | SRC-088；SRC-089 | 年限内有出境记录的，入籍输出 `UNKNOWN`，摘要给出不计出境时的日期与出境合计天数。 | 原文未提及 |
| PD-109 | 国家签证（Ζ）期间能否计入希腊入籍的合法居留年限 | 国籍法典 άρθ. 5 παρ. 1 δ 只写"合法居留"；内政部通函区分历史合法居留与递交时证件，但没有逐类确认凭国家签证的停留是否计入；移民法典把凭国家签证的居留定为临时居留（άρθ. 4 κθ、67）。 | SRC-088；SRC-089；SRC-086 άρθ. 4 κθ、67 | 不计国家签证期间时有确定日期的照常给出，计入后更早的日期在摘要另列；只有计入国家签证才满足的输出 `UNKNOWN`。 | 原文未提及 |
| PD-107 | 两张许可之间的空档 | 逾期续期在宽限期内递交的，空档是否算合法、不间断居留没写；只有部分积压续期另有规定：从递交续期到新许可生效的期间计入 Μ1。 | SRC-087 ν. 5275/2026 άρθ. 12、άρθ. 52 | 不输出 `UNKNOWN`。录入的许可之间有空档即中断，结果声明此假设；属于积压续期的，请把等待新卡期间也录入为许可。 | 原文未提及 |

## 二十一、澳大利亚香港类别（第 18 阶段，任务 65）

| ID | 事项 | 原文怎么说 | 出处 | 对引擎的影响 | 预计何时明确 |
|---|---|---|---|---|---|
| PD-108 | 189、191 香港类别的"连续通常居住"允许多少出境 | 条文只写递交前 4 年（189）或 3 年（191）"usually resident in Australia for a continuous period"，没有定义，也没有出境天数。 | SRC-062 189.242、191.232 | 从首次入境起算；年限内有出境记录的输出 `UNKNOWN`，摘要给出不计出境时的候选递交日与出境次数。 | 原文未提及 |

## 二十二、爱尔兰试点（第 19 阶段，任务 68）

| ID | 事项 | 原文怎么说 | 出处 | 对引擎的影响 | 预计何时明确 |
|---|---|---|---|---|---|
| PD-110 | "递交日"指哪一天，递交当天算不算居住 | 法条写"immediately before the date of the application"，没有定义递交日（线上提交、受理还是签署法定声明）；ISD 示例 2025-11-11 递交看 2024-11-11 至 2025-11-10，官方计算器却把递交当天也算 1 天，连续年阈值写成"> 364"。 | SRC-091 s15(1)(c)、s15A(1)(e)；SRC-095 Guide `70 Days Absence Rule`、计算器脚本 | 不输出 `UNKNOWN`。按法条与指南示例：1 年窗口为递交日往回到上一年同一日、不含递交当天，递交当天须持计入的许可；计算器的差异写进报告，结果声明此假设。 | 原文未提及 |
| PD-111 | 71–100 天缺席能否获部长认可 | s15C 在 70 天外可再加不超过 30 天，须部长认定缺席出于所列"exceptional circumstances"；ISD 称超过 100 天无裁量、不合格。 | SRC-091 s15C(3)(b)、(5)；SRC-095 Guide `70 Days Absence Rule` | 连续年内缺席 71–100 天的不作为满足，该检查项待确认；模拟日本身只差部长认定时输出 `UNKNOWN`（review68-1），缺席回到 70 天以内的确定日期写在摘要；超过 100 天不满足。 | 部长个案决定 |
| PD-112 | 此前 8 年（配偶 4 年）里的出境是否减少"累计居住" | s15C 只管连续一年；前几年的"total residence"怎样对待出境，法条、ISD 指南都没写，官方计算器只数许可天数。 | SRC-091 s15(1)(c)、s15A(1)(f)；SRC-095 | 严格读法扣除境外的整日，较宽读法不扣；严格读法达标才算满足，只有较宽读法达标的日期在摘要另列；模拟日本身只在较宽读法下满足、或只有较宽读法可达时输出 `UNKNOWN`（review68-1）。 | 原文未提及 |
| PD-113 | 1460／730 天之外的闰日怎样加 | ISD 写"Leap years add an extra day""plus 1 day for years that include 29 February"，没说按窗口还是按许可期数 2 月 29 日；计算器按许可覆盖的 2 月 29 日加、表只到 2020-02-29。 | SRC-095 Guide `What is 'Reckonable Residency'`、计算器页 Guidelines 与脚本 | 严格读法按此前 8 年（配偶 4 年）窗口内的每个 2 月 29 日各加 1 天，较宽读法不加；差 1–2 天的日期按 PD-112 同样另列。 | 原文未提及 |
| PD-114 | ISD 未列明的许可是否计入 | 入籍：ISD 指南与 Stamp 页只列 Stamp 0、1（含 ICT）、1G（毕业生计划、CSEP 持有人或研究员的配偶伴侣）、1H、3、4、5；不计入的只列学生 Stamp 2／2A、无有效许可、等待保护决定（与 s16A(1) 一致）。Stamp 1A 兼有会计培训与受雇，s16A(1)(b) 的学习类排除是否适用没写；其他身份也没写；临时保护见 PD-460。Stamp 5：SRC-097 明列 1、1H、1G、3、4、4D、4S 计入，0、1A、4 EUFam、ICT 的 Stamp 1、ICT 家属的 1G 不计，清单注明仅为示例。 | SRC-091 s15(1)(c)、s16A(1)；SRC-095 Guide `Time That Does Not Count`；SRC-096；SRC-097；SRC-098 Head 9 | 入籍：在境内持有效许可、不属 s16A(1) 与 ISD 不计入清单的居住都计入，包括 Stamp 4 EUFam、4D、ICT 持有人配偶的 1G（review68-3）；只有 Stamp 1A 与"其他"不作为满足依据，计入后的日期在摘要另列，只有计入才能满足时输出 `UNKNOWN`。Stamp 5 按 SRC-097 的两份清单计或不计，只有"其他"按待确认处理。 | 原文未提及 |
| PD-115 | 配偶路径在北爱尔兰的居住与出行 | s15A 按"爱尔兰岛"计居住，ISD 写"lived legally on the island of Ireland"；s15C(2)–(3) 按不在爱尔兰岛的日子计缺席。北爱尔兰的居住须满足什么条件、怎样证明没有写。 | SRC-091 s15A(1)(e)–(f)、s15C(2)–(3)、s16A(1)；SRC-095 Guide `Reckonable Residence for Spouses/Civil Partners` | 不输出 `UNKNOWN`。许可类型可选"在北爱尔兰合法居住"，只计入配偶路径（review68-1）。出境记录覆盖整段北爱尔兰居住的，视为岛内搬迁，这段时间不算缺席（review68-2）；住在北爱尔兰期间离开爱尔兰岛的出行照常算缺席（review68-3）；只是去北爱尔兰的短途行程也按缺席计（较严）。录入北爱尔兰居住的日子，重叠的爱尔兰许可不再算在国家居住，一般入籍与 Stamp 5 不计（review68-4）；家庭团聚配偶转 Stamp 4 的 5 年与 Stamp 4 升级的递交当天同样不计（任务 72）；北爱尔兰居住期只覆盖重叠的日子，不会结束没填到期日的爱尔兰许可（review72-2）。结果声明此假设。 | 原文未提及 |
| PD-116 | Stamp 4 升级"满 21／57 个月"的边界 | ISD 只写"Upon completion of 21 months from commencement of employment … on the basis of"该许可，没说从月末起算到较短月份时在哪天届满；许可中断或换雇主后是否重新起算、两类"not interchangeable"的方向也没写。 | SRC-096 `Information on Stamp 4 upgrades`；SRC-094 s18(h)、附表"month" | 按日历月、开始受雇当天算第一天，只计持该许可（Stamp 1 或 1H，57 个月一类含 ICT）的日子；从填写的开始日到转为 Stamp 1 之前，凭其他合法许可（如毕业生 1G）的日子也计入，递交当天须持该许可（review68-2）。开始工作后许可有空档的，确定日期从空档后重新起算；空档前后的持有天数累加达到对应日历月天数的日期另列，仅此可达时输出 `UNKNOWN`（review68-1）。对应日不存在时，当月最后一天输出 `UNKNOWN`，次月 1 日起算满足。两类不可互换：表单把 Stamp 1 分为 CSEP 一类（CSEP、研究员、NCHD 医生）、GEP 与其他 Stamp 1（经营、打工度假等），21 个月只计 CSEP 一类、57 个月只计 GEP 与 ICT（review72-1），另一类的时间在两条路线上都不计，也不算转 Stamp 1 之前的"其他许可"（任务 72）；同一类内换雇主不计算，结果声明此假设。存档来源中 57 个月规则对 GEP 最早见于 ISD 2024-04-03 通告，对 ICT 只能确认到升级页现行文本的修改日 2026-02-25（dateModified；2024 年通告只列 GEP，datePublished 2025-07-22 不能证明当时已列 ICT，review72-1）；满 57 个月所需的最后 57 个月里含 ICT 时间的，按 ICT 的日期（review72-2）；此前的规则未收录：早于该日满 57 个月的输出 `UNKNOWN`，摘要称该日为"按 57 个月规则满足的最早日期"（review68-5、任务 72）。 | 原文未提及 |
| PD-117 | Stamp 5 的"每年缺席不超过 4 个月" | ISD 在 Stamp 5 获批后的许可条件里写"does not exceed more than 4 months in a year"；申请资格只要求 96 个月合法居留，申请前的出境是否减少这 96 个月没写。 | SRC-097 `Eligibility`、FAQ `What are the conditions attached to my Stamp 5 permission` | 不输出 `UNKNOWN`。4 个月上限只作获批后的条件提示，不用于申请日期（review68-1）；申请前的出境不扣除，结果声明此假设。 | 原文未提及 |
| PD-118 | Stamp 1G 满 5 年与 Stamp 5 的 96 个月是否须连续 | ISD 只写"after 5 years on a Stamp 1G""completed 8 years (96 months) legal residency"，许可之间有空档时能否累加没写（长期居留页说空档不计，但没说是否重新起算）。 | SRC-096 Stamp 1G；SRC-097 `Introduction` | 连续持有达到年限的日期为确定日期；空档前后累加达到年限、递交当天仍持有的日期另列，仅此可达时输出 `UNKNOWN`（review68-1）；Stamp 5 满期时在境外、回国当天许可有空档的，回国日同样作为累加读法下的递交日另列（review72-2）。家庭团聚配偶转 Stamp 4 的 5 年计家庭团聚许可的时间（配偶伴侣类 1G 与家庭团聚下所持的 Stamp 3）：2024-05-15 起 GEP、ICT 持有人的配偶伴侣改发 1G，ISD 家庭团聚 FAQ 第 30 问写的是"5 years or more in Ireland on a family reunification permission"、满期后在下一次网上续期时申请；2024 年通告写明这些配偶伴侣的家庭团聚许可原为 Stamp 3，因此表单单列"家庭团聚的 Stamp 3"，与配偶伴侣类 1G 一起计入 5 年，其他原因的 Stamp 3 不计（任务 72）。 | 原文未提及 |
| PD-119 | 2026 年入籍修法草案 | General Scheme 拟把一般入籍改为 2 年连续居住加此前 10 年内累计 6 年，配偶改为婚姻 5 年、2 年连续加此前 5 年内累计 3 年，并扩大 s16A；仍在立法前审查，最终文本、生效日与过渡安排未定，也没有修改 s15C 的"one year's continuous residence"。 | SRC-098 Head 5、Head 6、Head 9 | 不进入现行法律一栏的计算。入籍与配偶入籍的摘要提示草案年限并注明按现行法；任务 151 起结果页另列"修法草案"一栏，按草案文本计算一般入籍与配偶入籍，原文未写清的细节见 PD-490 至 PD-498。草案成为法律后须重新调研 s15、15A、15C、16A 与过渡条款。 | 立法进程未定 |

## 二十三、日本试点（第 19 阶段，任务 70）

| ID | 事项 | 原文怎么说 | 出处 | 对引擎的影响 | 预计何时明确 |
|---|---|---|---|---|---|
| PD-130 | "引き続き N 年"从哪天起算、满期取周年当日还是次日；递交日须在日本 | 入管法、国籍法与两版永住指南都没有计日规则；民法第140条初日不算入、第143条按历计算，严格读法下满期在周年当日终了，即次日才满 N 年；入管厅、法务局实际怎么数没有公开。帰化须本人亲自到法务局递交；永住申请是在日外国人的在留资格变更，原则上本人递交，取次者代为递交时本人是否须在日本，手续页只在在留期间更新处写明。 | SRC-112 民法第140、143条；SRC-113；SRC-114；SRC-117 Q10；SRC-119 申請提出者；SRC-110 第22条第1項 | 不输出 `UNKNOWN`。从填写的起算日（上陆日、资格取得日、结婚日等）起按周年计，周年当天算满足（2 月 29 日起算的取 3 月 1 日），结果声明可能晚一天；搜索上限同样按周年。年龄按年齢計算ニ関スル法律，生日当天满岁。在日本出生取得在留资格的"30 日以内"按初日不算入，到出生后第 30 天为止（SRC-110 第22条の2第2項、SRC-119 申請期間）；交叉核对：东广岛市外国人住民页面（二手，未存档，https://www.city.higashihiroshima.lg.jp/jpn/3/40144.html ）按含出生日计，3 月 1 日出生须在 3 月 30 日前，比试点早一天；两种读法（各自按行政机关休日顺延后）给出的期限不同时，落在两者之间的日子输出 `UNKNOWN`，早于含出生日的期限算满足。期限落在行政机关休日（周六、周日、国民の祝日、12-29 至 01-03）的顺延到其后第一个开放日（SRC-112 行政機関の休日に関する法律第1、2条）；国民の祝日按国立天文台暦要項收录 2019–2027 年（含 2019–2021 年按特别法改动的休日）；之后的年份按祝日法第2、3条推算，春分日、秋分日只有国立天文台的计算预测，结果取决于它们时输出 `UNKNOWN`；2018 年及以前未收录，期限落在工作日、模拟日又在其后的输出 `UNKNOWN`。满足年限的日期与递交日分开：落在行政机关休日的，结果另给窗口最早可递交的平日（SRC-119 受付時間；永住不在网上申请范围内）。整天在境外的日子（出境日与返回日之间）不作为递交日；模拟日在境外时另列"模拟日在日本"一项标不满足，其余检查项按计划返回日计算。 | 原文未提及 |
| PD-131 | 2027-04-01 起永住指南出境标准的计法 | 指南写申请时起过去 10 年内，无合理理由"一回の出国で半年以上不在"或"通算して２年６月以上不在"的原则上消极评价；没有说半年、2 年 6 个月是历月还是天数、出入境当天算不算不在、开始于 10 年之前的长行程怎样算；"合理的な理由"按个案判断。 | SRC-114 第2の5(6)（p7）；SRC-115 第48号（p5） | 窗口为递交日前 10 年，出入境当天按在日本计。单次：6 个历月是 181–184 天，境外整天 184 天以上且整段在窗口内的算达到，连出入境当天也不满 181 天的算未达到，其间与开始于窗口之前的长行程待确认；合计：连出入境当天也少于 911 天算未达到 30 个月，境外整天 915 天以上算达到，其间待确认。模拟日仍在境外时，检查项按计划返回日计算（与最早日期的预测一致）。达到或可能达到的不作为最早日期，结果输出 `UNKNOWN` 并给出候选日。 | 原文未提及 |
| PD-132 | 截至 2027-03-31（含当日）递交的永住申请怎样看出境 | 2026-02-24 版指南只写"原則として引き続き１０年以上本邦に在留"，没有出境天数标准；网上流传的天数都是实务说法。 | SRC-113 1(3)ア、2 | 计入的在留年限内有出境的，输出 `UNKNOWN` 并给出候选日；有再入国许可失效的按 PD-136 重新起算。 | 原文未提及 |
| PD-133 | 新版出境标准是否适用于 10 年特例 | 出境标准写在第2の5(6)"これらの期間"（10 年、5 年）之下；第3 的配偶者、实子等、定住者、难民、高度人才特例没有提到。 | SRC-114 第2の5(6)、第3 | 特例路径同样按 PD-131 计算，达到或可能达到的输出 `UNKNOWN`，检查项标待确认。 | 原文未提及 |
| PD-134 | 哪些在留资格算"就労資格又は居住資格"、哪些期间计入 10 年 | 两版都没有定义"居住資格"；新版注2 把技能実習、育成就労、特定技能1号、企業内転勤与部分特定活動排除在就労资格外；第5の1 规定特例性、临时性的特定活動（继续就职活动、就职内定者、难民认定等手续中等）不计入"10 年"，但没有说这些期间前后的在留能否接续；旧版没有这一条；留学、家族滞在等是否计入 10 年也没写。 | SRC-113 1(3)ア；SRC-114 第2の5(6) 注2、第5の1（p12） | 一般路径由用户填写连续持就労或居住资格的开始日，也可勾选目前还没有旧版认可的资格（如只持过特定技能1号，截至 2027-03-31 的候选日不满足）；并必须选择新版范围（不含企業内転勤等）下的起点：与前者相同、另填日期，或目前持有的资格新版不认可；2027-04-01 起的候选日按所选起点计 5 年，选"不认可"的这些候选日都不满足（摘要说明，SRC-114 注2）；并逐段填写不计入 10 年的期间。新版下按这些期间之后重新起算的日期为确定日期，只扣除这些天数的日期输出 `UNKNOWN`；旧版下按其后重新起算为确定日期，把这些期间计入的日期输出 `UNKNOWN`。 | 原文未提及 |
| PD-135 | 配偶者特例的"实体婚姻生活"从哪天起算 | 永住指南写"実体を伴った婚姻生活が３年（新版５年）以上継続"，没有说以登记日还是同居日起算、在国外的婚姻期间是否计入；国籍法第7条后段明确写"婚姻の日"。 | SRC-113 2(1)；SRC-114 第3の1（p9）；SRC-111 第7条 | 不输出 `UNKNOWN`。永住按用户填写的"开始实际婚姻生活的日期"，帰化按单独填写的结婚登记日；表单提示两者不同时填较晚的一个结果更保守。 | 原文未提及 |
| PD-136 | 再入国许可失效与连续在留 | 未使用再入国许可或日本签发的難民旅行証明書出境，或所用许可、证件在返日时失效，原在留中断。みなし自出境起通常为 1 年，特別永住者为 2 年，含届满日。普通许可自生效起通常最长 5 年，特別永住者为 6 年。境外延长一次最多 1 年，自生效起合计分别不超过 6、7 年。有在留期限的还须核对在留期限。按期申请更新或变更且原期限届满时仍待决的，特别期间到处分日与原期限届满后 2 个月中的较早日。官方未规定重新起算的具体日期。 | SRC-110 第20条第6項、第26条第3–6項、第26条の2第1–3項、第61条の2の15第3–9項，SRC-461「難民旅行証明書」第3–4节，SRC-442 第23条第1–2項，SRC-116「再入国許可」第2–4段、「みなし再入国許可」、Q61及「永住者の在留資格について」p5 | 模拟器从确认失效后的返日重新起算。旧 `evaluateJapan` 缺少出境方式时，把有效普通许可标记为真的行程按普通许可处理，其余按みなし。旧记录没有特別永住身份时沿用普通期限。出境方式明确选“无”时从返日重算。旧入口省略续期答案且返日仅可能落在特别期间内时为 `UNKNOWN`。完整版按各次出境的方式、普通许可返日时效力、みなし出境当时身份或同趟難民旅行証明書的效力及指定入境期限判断。同一趟返日明确以新身份重新上陆时，原在留中断，按该上陆日重新起算。所填重新上陆日与返日不一致且不能另行确定中断时，两项连续性均为 `UNKNOWN`。同趟行程共用原在留届满日、出境时按期续期待决、续期处分日、出境时特別永住身份及实际重新上陆日。返日在原期限之后，且特别期间取决于未填的处分日时，连续性为 `UNKNOWN`。共同历史的出境方式与实际みなし声明互相矛盾、返日时普通许可的有效性与证件证据相反，或两处对同一事实有不同明确答案时，列出待核事项，相关连续性为 `UNKNOWN`，依赖该结论的递交日留空。确认没有作声明且出境方式与此一致时不能凭みなし接续。另有普通许可出境记录时按普通许可与出境证件判断。方式、许可效力、特別身份、按期续期或延期证据留空且会改变结论时为 `UNKNOWN`，返日已超过所有可能上限时判中断。通常返日效力的共同历史未填在留期限时，沿用返日前未届满的默认。永住新冠特例另按 PD-635 核对实际许可届满日。SRC-805 p1 的永住连续在留拟制计入已确认符合条件的中断，规则 `jp.pr.continuous-stay`，测试 `counts a qualifying %s break for PR only, with a timely visa used after the deadline`。明确不符时按常规返日重新起算；只有 COE 或新上陆手续的资料仍须核对独立的永住特例。归化和旧资格效力按原规则。剩余证据、历史版本及其他子条件见 PD-635、PD-636。 | 新冠连续性特例已实现；个案起算与证据边界待核实 |
| PD-137 | 帰化"原则在留 10 年"运用的范围 | 2026-04-01 起"帰化の審査において"原则要求在留 10 年以上，以满足国籍法 5 年住所条件为前提；没有说是否适用于第6–8条的简易帰化（含日本人配偶者）、10 年怎样计、有无资格类型要求、此前递交而届时尚未审结的申请是否适用；判断基准不予公开。 | SRC-117 Q9；SRC-118 | 一般帰化 2026-04-01 起递交的按 10 年计最早日期，摘要另列只按国籍法的日期；此前递交、只满足国籍法的日期与日本人配偶者只满足第7条的日期输出 `UNKNOWN`，摘要给出按国籍法与按 10 年的两个日期。 | 原文未提及 |
| PD-138 | 帰化"引き続き"允许多少出境 | 国籍法第5、7条只写"引き続き"，国籍Q&A、リーフレット与政府答辩都没有出境天数。 | SRC-111 第5条、第7条；SRC-117；SRC-118 | 前 10 年（10 年运用的年限）内有出境的输出 `UNKNOWN`，日本人配偶者同样；摘要给出候选日与出境次数、天数，相应的住所、第7条与 10 年检查项标待确认，摘要不写"已满足"；摘要里"若适用 10 年运用"的日期在 10 年内仍有出境时同样写作候选日。 | 原文未提及 |
| PD-139 | 帰化的"住所""居所"与在留开始日 | 国籍法第5条要求住所，第7条前段为住所或居所；国籍Q&A 说住所须合法、持正当在留资格；没有说明住所从上陆日还是其他日子起算。 | SRC-111 第5条、第7条；SRC-117 Q9 | 不输出 `UNKNOWN`。住所、居所与在留都从用户填写的本次在留开始日起算，不作区分，结果声明此假设。 | 原文未提及 |

## 二十四、德国试点（第 19 阶段，任务 69）

| ID | 事项 | 原文怎么说 | 出处 | 对引擎的影响 | 预计何时明确 |
|---|---|---|---|---|---|
| PD-120 | 持有年限、出境期限的起止日与判定时点 | 法条只写"持有满 N 年""6 个月内返回"；行政程序期限准用 BGB §§ 187–193，但居留年限是否属于这种期限、起点当天计不计（会差 1 天）没有说明。定居许可、入籍以批准或入籍日为准，欧盟长期居留以申请日为准；能否提前递交没写。 | SRC-102 BGB §§ 187、188、VwVfG § 31；SRC-108 Nr. 9a.2.1.1.1、51.1.6.6；SRC-106 Nr. 10.1.0 Rdn. 1 | 不输出 `UNKNOWN`。年限从许可生效日（在首次入境前生效的，从首次入境日）起算、到周年日（或月份对应日）满足，即起点当天计入；没有对应日的（如从 2 月 29 日、月末起算），从下月 1 日起满足；出入境当天按在德国计；出境期限到对应日当天返回仍算按时。结果声明"若起点当天不计入，晚 1 天"，并以最早满足日作为结果。这些都是试点约定（review69-1 风险项）。 | 原文未提及 |
| PD-121 | 折半与非连续期间怎么换算 | § 9 Abs. 4 Nr. 3、§ 9b Abs. 1 Nr. 4 只说学习期间"折半"；旧定居最多折算 4 年、入籍旧居住最多 3 年、§ 12b 过半规则都没有换算成天数。BGB § 191 规定不必连续计算的年按 365 天。 | SRC-100 § 9 Abs. 4、§ 9b Abs. 1；SRC-101 § 12b；SRC-102 BGB § 191 | 不输出 `UNKNOWN`。按半天精确折算：许可期间每天记 2 个半天、学习每天记 1 个，合计须达所需年限日历天数的 2 倍；4 年、3 年上限与"所需年限的一半"按每年 365 天计。 | 原文未提及 |
| PD-122 | 各类许可的计入与排除范围 | § 26 Abs. 3 明文准用 § 9 Abs. 4，§ 18c、§ 28 Abs. 2 没有引用；§ 16b Abs. 4 Satz 2 学习期间不适用 § 9，§ 16a Abs. 1 Satz 3 企业内培训期间也不适用（此前持 § 18a、§ 18b 的除外），学校职业培训（Abs. 2）没有这句，§ 16d、§ 16f、§ 20a 等也排除 § 9（§ 20a 只排除找工作用的机会卡，含再次签发的，后续机会卡不排除，两者期间都计入：SRC-107 Nr. 20a.5.7、20a.6.1–20a.6.2，p200–p201；review73-2、review73-3）；第 5 节（人道）许可的定居许可另由 § 26 Abs. 3、Abs. 4 规定（联邦行政法院 BVerwG 1 C 16.24 Rn. 11–12 认为不再适用 § 9，判决未存档，只作交叉核对）；§ 9a Abs. 3 Nr. 1 排除第 5 节许可（国际保护除外），Nr. 5 的临时目的只列"insbesondere"几例；入籍时不能持有的许可见 StAG § 10 Abs. 1 Satz 1 Nr. 2 的清单（含 § 25 Abs. 3–5、§ 20，不含 § 25a、§ 25b），几份清单不一致。 | SRC-100 §§ 9a、9b、16a、16b、18c、26 Abs. 3–4、28 Abs. 2；SRC-101 § 10 Abs. 1 Satz 1 Nr. 2；SRC-108 Nr. 9.4 | 技术工人、欧盟蓝卡、德国人家属路径不计学习期间，每次出境按 § 9 Abs. 4 Nr. 2 类推最多计 6 个月（偏保守）。持学习许可时一般定居许可不满足；持职业培训许可（此前没有技术工人许可）或临时目的许可、只在这类许可下才满足的输出 `UNKNOWN`。模拟日持第 5 节许可（庇护、难民、辅助保护、其他人道）的，一般定居路径输出 `NOT_APPLICABLE`（review69-4）。持临时目的或其他人道许可的，欧盟长期居留不能申请（临时目的期间也不计）；人道许可在任务 73 中按条文分为 § 23 Abs. 2、融入类（§ 23 Abs. 1、§ 25a、§ 25b）、其他（§ 22、§ 23a、§ 25 Abs. 3、Abs. 4 Satz 2、Abs. 5）与临时保护或临时停留（§ 24、§ 25 Abs. 4 Satz 1）四类，欧盟长期居留的计入见 PD-155（指令 2003/109 Art. 3(2)(b) 只作交叉核对）；入籍只在这两类许可下才满足的输出 `UNKNOWN`。 | 原文未提及 |
| PD-123 | 欧盟蓝卡 27／21 个月的计法 | § 18c Abs. 2 写"至少 27 个月从事 § 18g 的就业"并为这段期间缴费；换蓝卡前持其他许可、但已达到 § 18g 条件的就业算不算，失业或换雇主的空档前后能否合计、换发间隙怎么算，联邦条文都没写。BMI 指引只说旧法蓝卡和此前的国家签证期间计入、缴费允许补缴；柏林外国人管理局服务页明说持其他许可期间符合条件的就业也计入（https://service.berlin.de/dienstleistung/326556/ ，未存档，只作交叉核对）。 | SRC-100 § 18c Abs. 2；SRC-107 Nr. 18c.2.1.1 p117、Nr. 18c.2.1.3 p118 | 由用户填写截至模拟日"符合 § 18g 条件就业并缴费"的月数，按柏林的读法包括换蓝卡前持其他许可期间的这类就业（review69-3）；之后只在持蓝卡期间按每月 +1 推算，模拟日后才换成蓝卡的从换卡日起算，蓝卡中断后从新一段起算（review69-2）；递交当天须持蓝卡；未填时输出 `UNKNOWN`。结果声明这些假设。 | 原文未提及 |
| PD-124 | 许可之间的空档与等待续期的期间 | § 85 允许不计不超过 1 年的合法性中断（裁量）；§ 81 Abs. 4 Satz 1 到期前申请续期或新许可的，原许可在决定前视为继续有效，但这段时间能否计入定居等所需年限取决于续期最终获批（联邦行政法院 BVerwG 1 C 34.18 Rn. 42–43）；入籍方面，这段时间算合法居留（BVerwG 1 C 9.15 Rn. 17，柏林外国人管理局 VAB 10.1.1.2 第 929 页），但入籍当天只凭这一延续效力算不算持有 StAG § 10 Abs. 1 Satz 1 Nr. 2 要求的许可有争议（柏林 VAB 认可，VG Köln 判决第 51 段不认可）；判决与 VAB 都未存档，只作交叉核对；入籍方面迟交续期最终获批的中断不计（§ 12b Abs. 3）。 | SRC-100 § 81 Abs. 4、§ 85；SRC-101 § 12b Abs. 3；SRC-108 Nr. 85.3 | 表单的"到期前已申请续期"勾选后，该许可一直延续到下一张许可生效，期间出境也按原许可判断（review69-4）。录入了下一张许可（续期已获批）的，等待期间照常计入；没有下一张许可（还在等待决定）的，定居许可和欧盟长期居留只在计入等待期间才满足时输出 `UNKNOWN`（review69-5）；入籍把等待期间按合法居留计入年限（review69-6），但入籍当天只凭等待中的续期持有许可、或要靠模拟日之后的等待才满足的，输出 `UNKNOWN`（review69-7、review69-8）。计划在模拟日之后、原许可到期之后返回且续期还在等待的，最晚返回日只是条件性的（续期获批或仍在等待时按 6 个月，欧盟蓝卡 12 个月），出境卡输出 `UNKNOWN`（review69-8）；模拟日或之前已返回、当时仍在等待的，按原许可判断（review69-9）。不勾选的，录入的许可之间有空档即中断，出境期间到期的以到期日为最晚返回日（§ 51 Abs. 1 Nr. 1）。依法律或法规整体延长的许可，表单提示填延长后的法定到期日。 | 原文未提及 |
| PD-125 | 欧盟长期居留出境合计 10 个月的计法 | § 9b Abs. 1 Satz 1 Nr. 1 b 写单次不超过 6 个连续月、"在该期间内"合计不超过 10 个月的计入；超过时是整次不计还是只扣超出部分、期间是否就是递交前 5 年，都没写；不连续的月按 BGB § 191 每月 30 天，10 个月为 300 天，而 10 个日历月可跨 303–306 天。 | SRC-100 § 9b Abs. 1；SRC-102 BGB § 191 | 计入期间内短期出境合计不超过 300 天（§ 191）时全部计入；超过时按全部不计入（计时暂停、不中断）给出确定日期；按 10 个日历月最多天数（306 天）的较宽读法才满足的日期在摘要另列，模拟日只在较宽读法下满足、或只有较宽读法才满足时输出 `UNKNOWN`（review69-2 起 301–306 天不再算满足）。 | 原文未提及 |
| PD-126 | 庇护程序从哪天起算、哪些保护身份计入 | § 26 Abs. 3 计入"此前庇护程序的期间"（只限 § 25 Abs. 1、Abs. 2 Satz 1）；§ 9b Abs. 1 Nr. 5 与 AsylG § 55 Abs. 3 对获国际保护者（含辅助保护）计入，写"申请国际保护之日"；欧盟程序条例 VO (EU) 2024/1348 区分提出、登记、正式递交三个时点，对应哪一个未核实。 | SRC-100 § 26 Abs. 3、§ 9b Abs. 1 Nr. 5；SRC-103 § 55 | 不输出 `UNKNOWN`。按用户录入的"庇护程序中"开始日计；记录里有庇护、难民或辅助保护许可时，欧盟长期居留与入籍计入庇护程序期间，难民定居路径只认庇护或难民许可。结果声明此假设。 | 原文未提及 |
| PD-127 | 入籍过半规则的期间与重新起算点 | § 12b Abs. 1 Satz 5 写境外合计超过所需年限一半时惯常居住"通常"终止；指引说回溯累加所有境外停留，从最近一次重新建立惯常居住起算；草案理由说从使合计超过一半的那次中断之后起算；回看多远没写。 | SRC-101 § 12b Abs. 1 Satz 5；SRC-105 BT-Drs. 20/9044 p40；SRC-106 Nr. 12b.1.5 Rdn. 23 | 不输出 `UNKNOWN`。在当前不中断的居住期间内，按所需年限的滑动窗口累计出境天数，超过一半（每年 365 天）时从那次出境返回日重新起算；结果声明此假设。按指引"回溯累加全部"的读法，长期反复出境的人会更早被判中断，试点未采用。 | 原文未提及 |
| PD-128 | 入籍中断前居住的酌情折算 | § 12b Abs. 2 允许把中断前的居住最多折算 3 年，属裁量；指引对德国人配偶写最多折算所需年限的三分之二（2 年），且须当时已婚并共同生活。 | SRC-101 § 12b Abs. 2；SRC-106 Nr. 9.1 Rdn. 5、Nr. 12b.2.1 Rdn. 24 | 不计入时给出确定日期；只有按上限折算才满足时输出 `UNKNOWN`，模拟日只在折算后满足时也输出 `UNKNOWN`，折算后的日期在摘要另列。配偶路径只折算结婚日之后的居住（按婚后一直共同生活处理）。 | 原文未提及 |
| PD-129 | 2025-10-30 前已递交、尚未决定的 3 年快速入籍申请 | BGBl. 2025 I Nr. 256 删除 § 10 Abs. 3、公布次日生效，没有过渡条款；StAG § 40a 只涉及生计条件；BMI 立法页未提及。 | SRC-104；SRC-101 § 40a | 试点只按现行法计算，不计算 3 年路径。模拟日在 2024-06-27 至 2025-10-29 之间时，结果注明当时还有 3 年路径、过渡处理未明；早于 2024-06-27 时只注明当时适用 StARModG 之前的旧法。 | 原文未提及 |

## 二十五、葡萄牙试点（第 19 阶段，任务 71）

| ID | 事项 | 原文怎么说 | 出处 | 对引擎的影响 | 预计何时明确 |
|---|---|---|---|---|---|
| PD-140 | 入籍年限从哪天起算；欧盟公民的居留登记怎么计 | 现行法废止了"自申请临时居留许可之日起算"，只计合法居留期间；合法居留包括持外国人法规定的任何证件、签证或许可（法条）。宪法法院的理由写"取得居留证件即开始计算"（判决理由），没有说是批准日、制卡日还是证件起始日，也没有说居留签证期间算不算。欧盟公民不持外国人法的许可，法条只说欧盟的特别居留制度不受影响（art. 15 n.º 2）。 | SRC-120 LO 第 5 条、art. 15 n.º 1–2；SRC-122 D.5；SRC-123 art. 4 n.º 2 a；SRC-127 部长会议公报 | 按录入的居留许可生效日起算（试点假设），结果把法条、判决理由与假设分开写；居留签证期间不作为满足条件的依据，计入后的日期在摘要另列；只有计入才够的（包括模拟日只在这种读法下满足）输出 `UNKNOWN`，摘要给出确定的日期。欧盟公民（7 年）与挪威、冰岛、列支敦士登、瑞士公民（10 年，入籍不算欧盟国民）单列选项，外国人法的三项路径显示不适用（art. 4 n.º 2 a；法条不点名瑞士，按"与欧盟有人员自由流动协定的国家"处理），入籍一律输出 `UNKNOWN`，摘要说明表单无法录入自由流动登记，并给出按录入证件算的候选日期。 | 新国籍条例已于 2026-10-29 由部长会议通过，公布日期原文未提及 |
| PD-141 | 区间规则（art. 15 n.º 3）怎么算 | 中断的合法居留期间可以相加，须落在 6、9 或 12 年的区间内；没有说区间是否以递交日为终点，也没有说相加时年怎么换算成天。 | SRC-120 art. 15 n.º 3（p5） | 连续居留按日历计；有空档时取递交日前的 6、9 或 12 年，把其中各段的天数相加（每段起算日不计），达到该年数可能的最多天数算满足，介于最少与最多天数之间的不作为满足条件的依据、在摘要另列日期（模拟日只在这种读法下满足的输出 `UNKNOWN`）。旧法（15 年区间）同样计。 | 原文未提及 |
| PD-142 | "满 N 年"的当天边界 | 国籍法与外国人法只写"há pelo menos N anos""紧邻的 5 年"；民法典规定期间起算的事件当天不计、按年计的期间止于对应日 24 时（没有对应日的止于该月末日），法定期间同样适用，但行政机关是否这样审查没有指引。 | SRC-125 Código Civil art. 279、296；SRC-120 art. 6；SRC-123 art. 80、126 | 不输出 `UNKNOWN`。入籍、永久居留、欧盟长期居民都按起始日当天不计：满 N 年对应日的次日起可以递交（2021-02-28 起算 7 年的，2028-02-29 起；2020-02-29 起算的止于 2 月末日，次日起）；结果声明可能早一天。 | 原文未提及 |
| PD-143 | 新旧法分界当天与更早的在审申请 | LO 1/2026 公布次日（2026-05-19）施行，施行时在审的程序适用旧文本；恰在 2026-05-19 当天递交的属于哪一边没有明文。DRE 修改记录把它注为"自 5 月 18 日起生效"，与公报第 8 条不一致。旧文本（LO 1/2024）自 2024-04-01 施行（第 9 条），宪法法院也按这一日期说明"自申请居留之日起算"的适用范围。 | SRC-120 LO 第 7 条 n.º 2、第 8 条（p7）；SRC-121 LO 1/2024 第 9 条（p5）；SRC-122 D.5；SRC-127 司法部新闻 | 2024-04-01 至 2026-05-18 递交、施行时在审的按旧文本判断递交日当时的条件；2024-04-01 前递交的适用更早的文本，试点没有建模，输出 `UNKNOWN`；2026-05-19 当天递交的输出 `UNKNOWN`；网页不接受勾选"在审"却填写 2026-05-19 之后或模拟日之后的递交日，勾选项写明当天递交的待确认。 | 原文未提及 |
| PD-144 | 缺席对入籍年限的影响 | 国籍法没有缺席天数上限；合法居留的定义写"身在此地、身份合法"的人，没有量化。 | SRC-120 art. 15 n.º 1（p14） | 计入的居留日（含递交当天，离境日与返回日按在葡萄牙计）里有出境的，入籍输出 `UNKNOWN`，模拟日的检查项同为待确认，摘要给出不计出境时的候选日期与出境次数、天数；完全落在未计入的空档里的出境不算；结果只在待确认读法（居留签证、卡到期后 6 个月、年天换算）下成立时，同样列出这一读法计入期间里的出境。 | 新国籍条例公布时可能规定，原文未提及 |
| PD-145 | 居留卡到期后的 6 个月与许可之间的空档 | AIMA 说明临时居留卡到期后 6 个月内居留权仍然保留（依据条例 art. 63 n.º 14；2025-06-30 前到期的卡另延至 2026-04-15）；art. 80 写"持临时居留许可满 5 年"，没说到期后这段时间或续期空档算不算持有、算不算入籍与欧盟长期居民的合法居留。永久居留许可与欧盟长期居民身份本身没有期限，证件定期换发（art. 76 n.º 1–2、art. 130 n.º 2）。 | SRC-126 Direito de Residência；SRC-125 DR 84/2007 art. 63 n.º 14；SRC-123 art. 76 n.º 1–2、80 n.º 1 a)（p65、p67） | 永久居留卡与欧盟长期居民卡的到期日不影响身份，已持有的各自显示"已持有"。临时居留卡（含黄金签证、学习）到期后 6 个月内的期间不作为满足条件的依据；学习许可到期后的这段时间只保持连续，不算递交欧盟长期居民申请时持有的许可（art. 125 n.º 2 a）；其他许可到期后的这段时间，一旦有更新的许可生效即由新许可取代，不再作为申请时持有的许可；这段时间只填补没有任何有效许可的日子，有许可的日子按当天实际持有的许可计（如学习期间仍按一半计），计入后的日期在摘要另列；只有计入才够的（包括模拟日只在这种读法下满足）输出 `UNKNOWN`。超过 6 个月的空档即重新起算；2025-06-30 前到期的特别延长没有建模。 | 原文未提及 |
| PD-146 | 临时、永久居留的缺席注销怎么计 | 无正当理由出境达到连续 6 个月或累计 8 个月（临时）、连续 24 个月或 3 年内累计 30 个月（永久）的，许可"可以"被注销；月数没有换算成天数，也没说出入境当天；条款保留"特别规定"，黄金签证的最低停留是否排除它不明。 | SRC-123 art. 85 n.º 2、4（p69）；SRC-124 art. 65-C | 只作风险提示，不改变任何日期或状态。投资类永久居留（由黄金签证转来）不适用 art. 85 n.º 2 b、n.º 3–4（DR 84/2007 art. 65-K，Lei 56/2023 art. 42 n.º 4，AIMA ARI 页面），不做注销检查与预告。临时、永久居留的注销检查与已持欧盟长期居民身份的丧失检查（art. 131 n.º 1 c、e）都只看模拟日以前的出境，计划中的出境在摘要里预告达到上限的日期。按每张许可的有效期分开计，跨续期的出境只算落在该许可内的部分；单次按离境日起的日历月判断；累计按天数，介于最少与最多天数之间的提示待确认；黄金签证许可超出时也只标待确认；出入境当天按在葡萄牙计。 | 原文未提及 |
| PD-147 | 欧盟长期居民的折半与缺席换算 | 学习、无薪实习、志愿期间按一半计入 5 年，没说怎样折算与取整；缺席单次少于 6 个连续月、合计不超过 10 个月，没有换算成天数。 | SRC-123 art. 126 n.º 3–4（p101） | 学习等期间按半天精确折算：不间断许可期间内其他许可每天记 2 个半天、学习每天记 1 个，合计达到窗口天数的 2 倍即满足，不输出 `UNKNOWN`；折算后的期间超过 5 年时出境上限按整段期间检查。出境只算到递交日前一天，递交时仍在外的出境按已出境的时间判断，计划中的出境会在以后达到 6 个月的在摘要里预告。合计出境不超过 10 个月可能的最少天数算满足，超过最多天数算不满足，其间另列，模拟日只在较宽口径下满足的输出 `UNKNOWN`。 | 原文未提及 |
| PD-148 | 黄金签证最低停留的期间怎么对应许可卡 | 条例写第 1 年 7 天、此后每个 2 年期 14 天，沿用当时首张 1 年、续期 2 年的许可期限；现行首张为 2 年，两者怎么对应没写。AIMA 常见问题第 24 问同样写每个 2 年期 14 天；AIMA 概览页"此后各年 14 天"只是简写。 | SRC-124 art. 65-C（p3）；SRC-126 ARI 页面、常见问题第 24 问（未存档，仅交叉核对） | 从第一张黄金签证卡的生效日（作为授予日）起按日历划分：第 1 年，之后每 2 年一期，只算在本次续期期限（到期前 30 天，art. 78 n.º 1）之前开始的期间；从期限当天或之后开始的期间（包括从卡到期日开始的期间）属于下一张卡。在期限前不久才开始的期间仍要求在期限前达到 14 天，偏保守。首张 2 年卡续期时，第二期（2 年）还没结束：截至模拟日只算实际停留，未满的按之后一直在葡萄牙（已录入出境除外）推算达到的日期，须在续期期限前达到，最早日期取它与续期期间开始中较晚的一个；期间结束或续期期限前仍达不到的算不满足。这一对应方式是试点假设，官方说明对应方式后复核。出入境当天按在葡萄牙计。 | 原文未提及 |
| PD-149 | 续期最早何时可以申请 | 法律只规定最迟在到期前 30 天申请；"到期前 90 至 30 天"见于条例 art. 63 n.º 16。该款由 DR 9/2018 第 2 条加入，公报原文已存档为 SRC-472，核对见 PDF p6（公报第 4723 页）；同一公报的重刊附件 PDF p29 文字相同。DR 1/2024 未改其内容；里斯本检察院的编纂版（SRC-125）只作交叉核对。逾期申请的后果不在试点范围。 | SRC-123 art. 78 n.º 1（p66）；SRC-472 DR 9/2018 art. 2（DR 84/2007 art. 63 n.º 16，p6）；SRC-125 编纂版 | 不输出 `UNKNOWN`。续期期间按到期前 90 天至 30 天计；过了 30 天的期限算不满足。参数 `renewalWindowDays` 引 SRC-472 与 SRC-125；黄金签证续期的结果说明写明 90 天见条例 art. 63 n.º 16，公报原文见 SRC-472。 | 原文已存档；逾期申请的后果待官方说明 |

## 二十六、日本试点后续（第 19 阶段，任务 74）

| ID | 事项 | 原文怎么说 | 出处 | 对引擎的影响 | 预计何时明确 |
|---|---|---|---|---|---|
| PD-160 | 在日本出生的孩子在出生后出境时，按出生取得永住者资格的申请怎样处理 | 第22条の2第1項：因出生等未经上陆手续在日本在留的外国人可不持在留资格在留 60 日；第2項要求超过 60 日在留的在 30 日内申请取得。入管厅 Q&A Q28：出生后 60 日内出境的（持再入国许可含みなし出境的除外）不需要申请。持再入国许可须已有在留资格；出境前没有可递交的日子却勾选了持再入国许可时，返回方式没有写明。 | SRC-110 第22条の2第1、2項、第61条の2の15第4項；SRC-116 Q&A Q28；SRC-119 申請提出者 | 出生后 60 日内的第一次出境须选择出境方式：选"不持再入国许可"的，本路线输出 `NOT_APPLICABLE`（不需要申请，回国时重新上陆）；选再入国许可或みなし再入国许可的，递交日须在出境当天或之前、在日本的开放日（出境当天才递交可能来不及取得在留资格，结果提示），已没有这样的日子时输出 `UNKNOWN`；没有选择的输出 `UNKNOWN`。Q28 没有说明新生儿使用日本签发的難民旅行証明書时是否须在出境前申请取得在留资格，该组合输出 `UNKNOWN` 并提示向地方入管确认。 | 原文未提及 |
| PD-161 | 2022-04-01 前递交、之后才审结的帰化申请按哪个年龄审 | 国籍Q&A Q9 的注只写 2022-04-01 起"20歳以上"改为"18歳以上"，没有说此前递交、届时尚未审结的申请适用哪一个。 | SRC-117 Q9（注）；SRC-111 第5条第1項第2号 | 2022-04-01 前的递交日按 20 岁计；那时已满 18 岁（及本国法成年年龄）但未满 20 岁的，输出 `UNKNOWN` 并说明；年龄检查项写明所描述的递交日适用的门槛，并附 2022-04-01 起的门槛。 | 原文未提及 |

## 二十七、德国试点后续（第 19 阶段，任务 73）

| ID | 事项 | 原文怎么说 | 出处 | 对引擎的影响 | 预计何时明确 |
|---|---|---|---|---|---|
| PD-155 | 哪些许可算欧盟长期居留的"临时目的" | § 9a Abs. 3 Nr. 5 只以"insbesondere"列举几例（按就业条例有最长期限的 § 19c 就业、按 § 8 Abs. 2 不得延期的许可、随临时目的者的家属），其期间按 § 9b Abs. 1 Satz 2 不计。§ 20 求职许可最长 18 个月、法律规定不得超期延长（§ 20 Abs. 2 Satz 4）；§ 24 写"zum vorübergehenden Schutz"，§ 25 Abs. 4 Satz 1 写"für einen vorübergehenden Aufenthalt"。条文没有点名它们是否属于临时目的。第 5 节的其他人道许可按 § 9a Abs. 3 Nr. 1 只是持有时不能申请（§ 23 Abs. 2 除外），§ 9b Abs. 1 Satz 2 没有把其期间排除。 | SRC-100 § 9a Abs. 3 Nr. 1、Nr. 5，§ 9b Abs. 1 Satz 2，§ 20 Abs. 2，§ 23 Abs. 2，§ 24，§ 25 Abs. 4 | § 20 求职、§ 20a 机会卡（review73-3 起分为找工作用与后续两个选项）、§ 24 临时保护与 § 25 Abs. 4 Satz 1 临时停留按临时目的处理：欧盟长期居留不计其期间，持有时不能申请；这些期间不计但不中断，此前可计入的期间照常保留（§ 9b Abs. 1 Satz 1 Nr. 4、Satz 2–4；柏林 VAB 第 105–106 页，未存档，只作交叉核对，review73-1）。§ 24 与 § 25 Abs. 4 Satz 1 的期间若计入会改变结果，计入后的日期另列，只有计入才满足模拟日时输出 `UNKNOWN`（review73-1）。§ 22、§ 23 Abs. 1、§ 23a、§ 25 Abs. 3、Abs. 4 Satz 2、Abs. 5、§ 25a、§ 25b 的期间照常计入、持有时不能申请；§ 23 Abs. 2 可以申请。结果声明此读法。定居许可与入籍按各自条文处理（入籍当天持 § 20、§ 20a、§ 22、§ 23a、§ 24、§ 25 Abs. 3–5 不满足，持 § 23、§ 25a、§ 25b 可以）。 | 原文未提及 |

## 德国改革文件修正（任务 140）

| ID | 事项 | 原文怎么说 | 出处 | 对引擎的影响 | 预计何时明确 |
|---|---|---|---|---|---|
| PD-156 | 入籍 Sperrfrist：生效前的撤回，以及触发决定之前已递交的申请 | § 35a 自 2025-12-24 起排除 10 年内的入籍，修改法没有过渡条款；立法理由只说 Nr. 1 从撤回不可撤销时起算、Nr. 2 从认定决定作出时起算，期内的申请按不合法驳回，没有说生效前已不可撤销的撤回算不算，也没有说触发决定之前已递交、期满时仍未决定的申请怎样处理。BMI 2026-05-15 的执行函未能从官方渠道取得。 | SRC-150 BGBl. 2025 I Nr. 364 第 3 条第 2 项、第 7 条（p3–p4），BT-Drs. 21/3079 p12；SRC-101 § 35a | 问卷问是否收到依据 § 35 的不可撤销撤回或依据 § 35a Satz 1 Nr. 2 的正式认定，以及最近一次有效决定的日期；未回答或缺日期时 `UNKNOWN`。撤回在 2025-12-24 前已不可撤销的、认定早于 2025-12-24 的输出 `UNKNOWN`。期满按 BGB § 187 Abs. 1、§ 188 Abs. 2 计：事件当天不计，到 10 年后的对应日届满，次日起可以递交。模拟日在期内的不满足（入籍不能获准，不论何时递交）；期满后，申请在期内递交的不满足，在期满后递交的满足，在触发决定之前递交的输出 `UNKNOWN`。决定日期晚于模拟日的按尚未作出处理（对比页拨回日期时也一样）。模拟日早于 2025-12-24 的不检查这一项。 | 原文未提及 |
| PD-157 | 受国际保护者在其他成员国被发现无居留权的中断规则：2026-06-12 前的出境与"国际保护"的范围 | § 9b Abs. 1 Satz 5 自 2026-06-12 起规定这类出境中断欧盟长期居留的计时、这段时间不计入，修改法没有过渡条款，没写生效前发生的出境算不算；条文写"在德获国际保护"，没有点名按《基本法》第 16a 条获庇护者。 | SRC-438 BGBl. 2026 I Nr. 111 第 2 条第 3 项（p27）、第 13 条第 2 款（p40）；SRC-100 § 9b Abs. 1 Satz 5 | 只在出境时已享有国际保护（§ 2 Abs. 13：辅助保护许可，或问卷确认基于难民身份的庇护或难民许可；只按《基本法》第 16a 条获庇护的不适用），出境标明"被发现且在当地没有居留权"，且递交日在 2026-06-12 或之后时确定适用：计时在这次出境中断，从返回日重新起算，当日往返或过夜的出境也中断。离境日早于 2026-06-12、出境没有回答（含旧草稿与旧分享）、或庇护或难民许可没有说明是否基于难民身份的，按中断给出确定日期，不中断的日期另列，模拟日只在不中断时满足的输出 `UNKNOWN`；明确回答"否"的照原计时。 | 原文未提及 |

## 日本完整版（第 20 阶段，任务 91）

既有时间及年龄口径继续见 PD-130–139、PD-160、PD-161。

| ID | 事项与来源 | 当前结果与解锁条件 |
|---|---|---|
| PD-360 | 国益的权重、生活本拠与意向的证明、长出境理由的认定，SRC-114 第1、第2の5(1)(6)(11)，SRC-115 第1、7–8、48号 | 缺个案决定时整体国益为 `UNKNOWN`。单次或累计出境可能达到新版指南标准、入管尚未核定合理理由时，相应出境检查为 `UNKNOWN`。海外派驻等事由由入管个案判断。 |
| PD-361 | 独立生计和收入的确切金额、更新方式、统计与税前税后、持续期间、5 人以上增量、特殊在留和亲属收入边界，SRC-114 第2の4(1)(2)，SRC-115 第17、34–36、38号 | 金额及官方每年调整口径未公开。可以展示已知家庭构成及收入口径；不把公共统计直接代替隐藏基准。 |
| PD-362 | 预计养老金和补填金融资产的阈值、年龄函数、资产类别及持续证据，SRC-114 第2の4(3)，SRC-115 第17、25–31、37号 | 可展示官方预测与用户输入；是否达到内部标尺 `UNKNOWN`。 |
| PD-363 | 公共负担项目、风险与特段事情，SRC-114 第2の5(7)，SRC-115 第39–41号 | 已知生活保護准用受领作为事实，其余给付及人道裁量待主管确认。 |
| PD-364 | 永住日语 B1 认定、豁免、制度理解指定方式、学习项目和各自费用，SRC-114 第2の5(8)(9)，SRC-115 第15、49–55、68号；帰化会读写及会话的认定、面谈/评估方法、各地豁免与意向评价，SRC-117 Q9、SRC-445、SRC-118、SRC-445 | 官方拟公布判定及指定方法。公布前自报可用于情景，材料换算、豁免边界、考试和课程本身 `UNKNOWN`。；用自报技能在实验室做情景；正式判断及统一考试/费用 `UNKNOWN`。已有 PD-137 继续处理简易帰化十年口径。 |
| PD-365 | 素行、罚金刑、交通类处分、少年处分和过往记录的期限、域外等效，SRC-113 1(1)(3)イ；SRC-114 第2の3、5(4)(5)，SRC-115 第59号 | 已知定罪等列事实或负面因素；权重、康复期与最终评价 `UNKNOWN`。 |
| PD-366 | 税、保、年金、地址和所属机构迟报等负面记录，SRC-110 第19条の7–16，SRC-114 第2の5(2)(3)，SRC-115 第19号，SRC-450 | 证明年数可逐路线显示。申报日期缺失且申报状态未确认时，按期申报为 `UNKNOWN`。较早记录、公司差错、合法免除及迟报补缴的评价依个案。 |
| PD-367 | 健康、入境拒绝、安全与特别许可的个案边界，SRC-113 1(3)オ、SRC-114 第2の5(1)(5)、第3注5，SRC-110 第5、12、50条 | 用官方决定及确切处分类型触发；单靠敏感自报或一般疾病类别时 `UNKNOWN`。 |
| PD-368 | 当前身份合规，含经管更新过渡能否用于永住、资格告示/实务差异，SRC-114 第2の5(5)注3，SRC-452、SRC-452 | 按资格返回对应官方判据。例外和过渡无明确可移用原文时 `UNKNOWN`。 |
| PD-369 | 最长期间过渡、特例适用及先后判断，SRC-113 1(3)ウ，SRC-114 第2の5(6)注4、第3注5，SRC-114 | 将原许可期间、首次申请和处分日分开。无法核实受益范围或未知处分日时 `UNKNOWN`，原在留年限继续单独显示。 |
| PD-370 | 身元保証人非惯常身份、替代或省略材料、代理确认及永住、归化和普通再入国的递交日期，SRC-440 第22、25条，SRC-116 Q53，SRC-119「受付時間」，SRC-112 行政機関の休日に関する法律第1条，SRC-117 Q10，SRC-461 再入国許可申請「申請期間」「受付時間」「オンライン申請」 | 申请局批准的省略可记录，其他材料及代理处理待主管机关确认。候选日的窗口是否开放待确认时，可递交日期留空。普通再入国未选渠道且在线资格待确认时，如果原候选日已知窗口开放且早于出境日，保留当天。其他递交条件满足时，以下情形返回 `UNKNOWN` 并留空最早递交日期。（1）未选渠道且在线资格待确认，同时原候选日窗口关闭或开放情况待确认。（2）按窗口递交时，候选日的开放情况待确认且可能仍赶得上出境。（3）候选递交日与出境日相同，无法判断当天先后。归化实际递交日由管辖法务局安排，普通再入国实际受理时段由管辖入管官署确认。 |
| PD-371 | 就学类型、特支教育、外国人学校、在家学习和特殊情事，SRC-114 第2の5(10)，SRC-115 第57、68号，SRC-454 第17条 | 记录学龄、在籍和通学。个案学校等效、通学例外与国益效力 `UNKNOWN`。 |
| PD-372 | 永住减额具体困难与适用的人道情由，SRC-110 第67条第3項，SRC-443 第25条，SRC-444、SRC-444 | 筛查法定群组，显示普通与已批准减额。指南的变更/更新示例不能保证永住减额。缺官方决定 `UNKNOWN`。 |
| PD-373 | 第22条的“子”与指南実子等边界，出生直接取得、等候期间或被拒后身份，SRC-110 第22条、第22条の2，SRC-440 第24、25条，SRC-113/SRC-114、SRC-119、SRC-450；第6条第2号本人境外出生但生父母一方在日出生的解释，SRC-111 第6条第2号，SRC-460 第6条参考译文 | 已认可亲属关系按对应豁免；普通收养、关系/父母生效时点、特殊待审衔接由官署核验。既有出生出境歧义见 PD-160。；保留当事人和生父母各自出生地。日文及参考英文均未释明该交界情形，缺主管确认时 `UNKNOWN`。 |
| PD-374 | 国际组织保护、特区/地域计划及具体贡献证明，SRC-110 第22条第2項但书，SRC-440 第22条第4項，SRC-114 第3の4・5・9、第4，SRC-453、SRC-458 | 要有上陆或项目、活动和主管机关证据。单凭职业、地区和奖项名称不完成分支确认。 |
| PD-375 | 高度人材历史积分及 J-Skip 参考日、变更雇主和收入、证据与版本，SRC-113 2(6)–(8)，SRC-114 第3の6–8，SRC-449/SRC-448/SRC-448/SRC-449/SRC-449/SRC-450/SRC-449 | 支持现时与回溯双方证据，积分未核验、跨期版本及特殊计入项用 `UNKNOWN`。 |
| PD-376 | 帰化素行、宪法遵守的认定，纳税/社保全国回溯、各险种及迟缴权重，SRC-111 第5条第1項第3・6号，SRC-117 Q9、SRC-118/SRC-118、SRC-459/SRC-459 | 本地材料年数依公开清单输出。“无记录”仅为自报，确认期和非公开裁量 `UNKNOWN`。 |
| PD-377 | 帰化生计、住房证据及公保特殊安排，SRC-111 第5条第1項第4号，SRC-117 Q9、SRC-445 印刷页3–4、19；外国法的行为能力、收养时未成年、多国籍/无国籍、国籍喪失及法定例外，SRC-111 第5条和第8条 | 看共同生计亲属及实际生活，金额和住房/保险非标准证据的认定 `UNKNOWN`。；以本国法和官署记录核定。个案无法由国名、生日、婚姻或单一护照推定；证据不足 `UNKNOWN`。 |
| PD-378 | 特別功労的类别、认定及国会承认过程，SRC-111 第9条 | 路线入口留人工确认，不按奖励名称或分数判定。 |
| PD-379 | 再入国例外文件、期限证明、境外延期及领区费用，SRC-110 第26条、第26条の2、第61条の2の15，SRC-116–SRC-461、SRC-462/SRC-462 | 依据实际证印、领馆公布与审批更新。没有对应文件、特例细节或当地费率时 `UNKNOWN`。 |

## 德国完整版（第 20 阶段，任务 90）

| PD | 待核问题 | 官方锚点及落地处理 |
|---|---|---|
| PD-340 | 身份、护照替代、签证及家属代理 | SRC-100 §§ 3、5、80；SRC-101 §§ 10、34；SRC-410 §§ 39、41。证件替代、是否有必须免补办事由及外国代理权由机关认定。未给适用条款时保留 UNKNOWN。 |
| PD-341 | 生计家庭范围与未来持续性 | SRC-100 §§ 2、5、9c、21、26、28；SRC-101 §§ 8、10；SRC-415、426、435。分清当地 Bedarfsgemeinschaft、扶养权、个人例外、可计暖租、保费及预测。未有完整输入或可信确认时 UNKNOWN。机关尚未核定不等于认定不足：问卷分开「已确认」「尚未核定」「已认定不足」，尚未核定时按家庭预算与福利判断，只有机关认定不足才不满足（§ 9 Abs. 2 Satz 1 Nr. 2）。 |
| PD-342 | 公共福利、担保及扶养款的计入 | SRC-100 §§ 2 Abs. 3、68；SRC-101 § 10 Abs. 1 Nr. 3；SRC-106 Nr. 10.1.3。需按路径核定实际领取／潜在资格、款项可执行性与持续性；特殊福利组合 UNKNOWN。 |
| PD-343 | 私保、境外险及护理险等效 | SRC-100 §§ 2 Abs. 3、9c Nr. 3；SRC-429“Krankenversicherung”；SRC-108 Nr. 9c.1.3。当地未确认等效、期限或家庭风险覆盖则 UNKNOWN。适用 § 9 Abs. 2 Satz 6 的路径核对生计医疗豁免的范围，§ 9c 单独核保险。 |
| PD-344 | 等值养老、补缴及豁免 | SRC-100 §§ 9、9c、18c、26；SRC-107 Nr. 18c.2.1.3 p118。私人／在外养老估值、照护可计月、§ 18c 独立养老门槛的疾病豁免及配偶适用按个案，未确认输出 UNKNOWN。本人缴费不足且同住配偶的记录缺失时，保留 UNKNOWN，直至任一方单独满足或其他替代条件成立。 |
| PD-345 | 安全审查、调查和轻刑例外 | SRC-100 §§ 5、9、73、79；SRC-101 §§ 11、12a、37；SRC-106 Nr. 12a.1.4 Rdn. 10（印刷页 95）；SRC-424。罚金仅在超过 90 日额且超额不多于 21 日额时可个案忽略，待决定时 UNKNOWN。分别处理多个刑种、境外和法定排除。不得用单一布尔值判定机关审查。 |
| PD-346 | 职位合格、职业资格与实际雇佣 | SRC-100 §§ 18、18c、18g；SRC-107 Nr. 18c.1.1.5；SRC-430、431。依职业规管、期限、BA 或资格决定判断，未确认 UNKNOWN。SRC-100 § 18g Abs. 4、§ 82 Abs. 1 Satz 6 及 SRC-107 Nr. 18g.4.0、18g.4.2–4：蓝卡换岗已通报，首次就业的 12 个月已满且无暂停或拒绝记录时，无需另行确认。适用窗口内尚待审查、通报事实不明或已暂停而结论未明时，保留 UNKNOWN；30 天拒绝期从实际通知暂停日起算。 |
| PD-347 | 语言／知识证明及豁免 | SRC-100 § 9 Abs. 2、§ 18c；SRC-101 § 10 Abs. 4–6；SRC-107 Nr. 18c.1.1.4–5、18c.2.3。证书可接受性、面谈、早档豁免或因果证明未知时 UNKNOWN。已达及格线的 LiD 成绩即满足知识要求，审理中的替代证明不使其降为待确认。 |
| PD-348 | 地方住房及实际住址 | SRC-100 § 2 Abs. 4；SRC-108 Nr. 2.4.0–2.4.3；SRC-413 BMG。住房地方最低线、合住面积及未登记的其他有效证明按当地，数据不足 UNKNOWN。 |
| PD-349 | 旧居留文件和过渡条款 | SRC-100 § 104 Abs. 1、2、5、7、8。年代、旧法条或欧盟长期居留现行附表兼容性未能定位时 UNKNOWN。 |
| PD-350 | 蓝卡工资与合格就业月数 | SRC-100 § 18c Abs. 2、§ 18g，SRC-107 Nr. 18c.2.1.1–3（第 117–118 页），另见 PD-123。原工资已达线，仅因年度上调而暂时不足，后续同一就业恢复达线且决定日仍达线的，可计该段。工资构成、连续性、恢复达线或跨就业空档合并尚待核实，且影响结果时保留 UNKNOWN。每段按实际入职日和最后工作日取就业与同期缴费的交集。连续就业按对应日届满（PD-120）；机关确认可合计的非连续期间用 SRC-102 BGB § 191 的月天数折算。同月或相邻缴费月之间也可能有空档。缺日期或缺跨空档认定时分别算可确认与最多可计的月数；门槛介于两者之间时为 UNKNOWN，无法确定届满日时不预测。 同一实际工作的多条工资记录共用入职、离职日，工资与缴费分别限于各自覆盖月。逐月问卷没有到账日，只有模拟日前结束且已确认的工资月进入下限，已结束月份的待核缴费仅进入上限。当月和以后按持续合格就业、相应月份结束后缴费得到确认来预测；候选决定日仍须有合格岗位。 |
| PD-351 | 难民生计比例与保护通知 | SRC-100 § 26 Abs. 3，SRC-428“Voraussetzungen”。比例仅柏林有官方量化，另核普通和加速档医疗／退休例外、医保与分母，以及 BAMF 内部通知。全国缺口不使用柏林作默认。SRC-438 所列旧版 § 26 Abs. 3 自 2023-01-01 起适用，更早模拟日涉及旧身份批次的通知要求，保留 UNKNOWN。 |
| PD-352 | 共同生活、关系承认及特殊家庭收入范围 | SRC-100 §§ 9、28、31；SRC-101 § 9；SRC-106 Nr. 9；SRC-435 1 C 12.10。异址／间歇、伴侣承认、监护、单独算个人收入的事实未清时 UNKNOWN。 |
| PD-353 | 他国期间、许可失效及双证 | SRC-100 §§ 9b Abs. 2、51 Abs. 1、1a、2–4、7、9–10、81 Abs. 4；SRC-101 § 10 Abs. 1 Satz 1 Nr. 2；SRC-437 Art. 4、9。多国许可等效、非暂时离境、同时两种永久证及例外事实必须分别确认。逐证记录与许可时间线须能对应到同一份文书，才可合并期限、续期及失效事实。同类文书对应不明，或同一事实的确认记录相互矛盾而影响存续判断时，该文书待核；依赖它的路径保留 UNKNOWN，不预测日期。 R07 将已填报的非暂时性离境定位到对应文书。无适用例外时从离境日起失效，短期返德不能恢复旧证；例外待核且影响日期时返回 UNKNOWN。后续新证按其生效日、已核定的居住期间按核定起点分别评估（另见 SRC-101 § 12b Abs. 2–3）。 |
| PD-354 | 人道定居与企业定居裁量 | SRC-100 §§ 21 Abs. 4、26 Abs. 4；SRC-416、417。“可”授予、经营前景、企业／自由职业混合或只依部分豁免时给 UNKNOWN。 |
| PD-355 | 在读、工时与配偶扶养特殊情形 | SRC-100 §§ 9 Abs. 3a、31 Abs. 3、35 Abs. 1–4。跨境学期、资质认可、大学与青年援助并存、非固定周工时或可执行扶养未获确认则 UNKNOWN。 |
| PD-356 | 高资质、“多年”、实际公务员任用 | SRC-100 §§ 18c Abs. 3、19c Abs. 4；SRC-107 Nr. 18c.3。州同意和无全国数字的岗位门槛，普通公共就业与法定任用需审文书。 |
| PD-357 | 自由流动早档、合法性与永久权丧失 | SRC-422 §§ 2–6、12。跨国通勤、离职前类别、前后家庭权源、因重要理由离开及主管机关失权判断应有证据。 |
| PD-358 | 入籍生计豁免和语言／声明边界 | SRC-101 §§ 10、40a；SRC-106 Nr. 10.1.3–10.1.8。全职、接近门槛的中断、历史劳务个案、持续性、未成年人／行为能力及疾病适用按办案。 |
| PD-359 | 入籍裁量、缩期、收费边界及历史日期 | SRC-101 §§ 8–10、38；SRC-410 §§ 44–53；SRC-106 Nr. 8、9、10.2；SRC-411、432、434。家属缩期和个案减免不能从金额倒推，部分历史收费生效日和地方考试报价未核则 UNKNOWN。 |

## 澳大利亚完整版（第 20 阶段，任务 83）

| ID | 事项 | 出处 | 如何评估 |
|---|---|---|---|
| PD-200 | 单科重考、拼分及旧版 TOEFL iBT 口语的认可 | SRC-205 ss 6–8；SRC-206 ss 7–11、Sch 2，特别是 s 10(5)(c)；SRC-226 表 2 TOEFL iBT 行 | 旧版口语法定线为 18，内政部表 2 为 21。若其余单科达标、口语为 18–20，且仅凭该成绩证明 Competent English，输出 `UNKNOWN`。2023-07-26 至 2024-05-04（含首尾）停认的 TOEFL iBT 不作英语证明。适用性未确认的重考或拼分仍待核对。 |
| PD-201 | PIC 4007 中 undue cost / prejudice 的个案判断 | SRC-200 Sch 4 PIC 4007(2)；SRC-218、SRC-219 | 自报病史不能代替医官意见。已知费用风险也不能预测豁免决定。 |
| PD-202 | 品格测试及未通过测试后的部长裁量 | SRC-211 s 501(1)、(6)–(7A)；SRC-220 | 区分已知刑期、其他不利事项和最终决定。未决个案保留待确认。 |
| PD-203 | 关键技术转移风险认定 | SRC-200 Sch 4 PIC 4003B | 指定机关的意见无法从职业或学科推断。 |
| PD-204 | 前置签证的实质遵守，迟报变更、赴区外工作或研究 | SRC-200 189.241、191.221、191.231，Sch 8 conds 8578–8581；SRC-202 | 一般条件的轻微违规留待审查。191.221(2) 对 8579 另有明确的遵守要求；只有适用文书列明的类别才可例外。 |
| PD-205 | 入籍后身处海外时与澳洲的紧密持续联系 | SRC-061 s 21(2)(g)、(4)(e)，s 24(5) | 有海外计划但主张保持联系，或主张境外批准例外时，须核对法定分支与裁量。 |
| PD-206 | 186 TRT 高薪年龄豁免用到的 Fair Work High Income Threshold | SRC-203 ss 4–5；SRC-212 reg 2.13 | 已存档指数化公式；缺少 2026–27 年度金额的官方快照。申请高薪豁免时保留待确认。 |
| PD-207 | 186 TRT 跨雇主、无薪假及境外工作的时间归属 | SRC-200 186.226–227；SRC-064 Eligibility | 现有全程担保全职的计算可复用。混合经历需核对具体聘用及休假记录。 |
| PD-208 | 雇主提交的 annual market salary rate 证据是否获认可 | SRC-200 reg 5.19；SRC-210；SRC-214 | 使用保证年收入核对适用门槛。市场证据未确认时保留待核对。 |
| PD-209 | SkillSelect 实际竞争与获邀时间 | SRC-200 Sch 1 items 1137(4B)、1138(4)，189.224、190.214；SRC-201 | 达到法定分数不能确定下一轮书面邀请。已有邀请时另核对邀请所载分数和期限。 |
| PD-210 | 189／190 获邀后仍待职评结果 | SRC-200 189.222(1)、190.212(1)；SRC-225 General Skilled Migration (GSM) visas | 条文以获邀时为基准。内政部按 *Thapa* 接受在 60 天邀请期内取得的合格职评。已取得的按实际日期核对，仍待出具时不能预测结果。 |
| PD-211 | 各州、领地提名的动态挑选标准 | SRC-200 Sch 1 item 1138(4)，190.211、190.215 | 以实际提名及是否撤回为准。尚待州决定时不能预测提名。 |
| PD-212 | 191 最低应税收入文书、跨财年很短的持签期 | SRC-200 191.111、191.222；SRC-063 Satisfy the income requirement | 现行无最低收入额。财年须在申请前结束；仅持签部分时间也可计入。对通知或关联持签期有争议时列待核实。 |
| PD-213 | 事实伴侣年限例外与真实持续关系的证据 | SRC-200 regs 1.09A、1.15A、2.03A | 关系证据与 compelling and compassionate circumstances 的待审决定不能从月份推定。 |
| PD-214 | 境内伴侣的 Schedule 3 豁免 | SRC-200 820.211(2)(d)，Sch 3 cls 3001、3003、3004 | 迫切理由须按个案认定。 |
| PD-215 | 858 书面邀请与国际杰出成就认定 | SRC-200 Sch 1 item 1113(3A)，858.211–212 | 尚待邀请、杰出成就或特殊年龄贡献审查时，不能预测决定。 |
| PD-216 | RRV 实质联系、长期离境理由与 157 迫切同情理由 | SRC-200 155.212(3)–(4)、157.212–213；SRC-066 | 分别核对替代路径。尚无裁定的实质联系和迫切理由由审理机关判断。 |
| PD-217 | 入籍考试多次未过后的重考安排 | SRC-061 s 23A；SRC-215 Pass the test | 可判断单次分数，不能推断重考后果或将单次失败视为永久失格。 |
| PD-218 | 入籍 good character 审查 | SRC-061 s 21(2)(h)、(3)(f)、(4)(f)；SRC-067 | 与签证 s 501 分开。轻微犯罪或交通记录无统一清除年限，等待品格核查。 |
| PD-219 | 入籍居住豁免、特殊居住或国防服役替代 | SRC-061 ss 21(2)(c)、22(5A)–(11)、22A–23 | 一般居住天数可算。主张特殊规则、羁押例外或部长裁量时，须核对适用资格与决定。 |

原有 PD-084（入籍出入境日计法）、PD-085（186 TRT 分段持签与工作）和 PD-108（香港通道通常居住）继续适用。

## 西班牙完整版（第 20 阶段，任务 87）

沿用 PD-097 至 PD-100。来源编号后的字母对应来源登记备注中的具体文书。

| ID | 涉及条件／官方未明确的内容 | 引擎口径和核实触发点 |
|---|---|---|
| PD-280 | N03/N04。SRC-084 arts. 20、22，SRC-322a art. 10.2、anexo §§2.b/g。更换国籍后的居留名义、非典型原始国籍／塞法迪凭证，及旧案、外国个人法和支持措施下选择权何时真正届满。 | 证据明确时分支可算；缺官方资料时用 UNKNOWN，显示可并行评估的一般分支。接到司法部明确分类或当事人资格文书时核实。 |
| PD-281 | N06。SRC-084 art. 22.2.d 和 SRC-322a anexo §2.d 未在此明示配偶婚后归化、结婚已满一年而西籍较短的起算。 | 问两日期。距两者均满一年可按证据判断；结果仅在婚期起算成立时满足标 UNKNOWN。以司法部／Registro Civil 明确当事人规则或适用判例核实。 |
| PD-282 | N09/N13/N17。SRC-084 arts. 20–23，SRC-321 arts. 4–6，SRC-323d。年龄端点及残障现行支持文书与旧条例的 capacidad modificada 表述适用。司法部已明确未满 14 岁代表一致时无需事前民事登记授权。 | 依生日、解放及支持决定，缺证时 UNKNOWN。N13 依 SRC-322a art. 10.6、SRC-341a art. 4.2 核实义务教育学龄或适用机构登记。小学从满六岁自然年的学年开始（SRC-341b art. 5.1–2）。入学年九月递交且是否开学会左右结论时，缺当地首个授课日输出 UNKNOWN，按自治区校历核实（SRC-341c §4.1，Organisation of the school year 第 1–2 段）。所需机构证明未查清时也输出 UNKNOWN。恰满 14 周岁、个人无法声明等有版本或文书适用争议时向主管机关核。 |
| PD-283 | N10/L12/E08/R05。SRC-084 arts. 21.2、22.4，SRC-083 arts. 177.5、184.5、187.4、189.5及 Hoja 49/50/53。证书与品格或实际安全威胁之间的判断；长居指引对公共健康的列法较专条宽。 | 自报无刑事记录、证明齐备及机关实质决定分别展示。无最终决定或法源边界影响结果 UNKNOWN。以法定的理由及个案决定为准。 |
| PD-284 | N12/N17。SRC-322a art. 10.4、SRC-321 art. 12、SRC-343b pp. 2–4。CCSE 优先证书所列有效期，成绩批准日与签发日不一致时如何核验；获批后迟收到通知、公证申请停钟或 Registro Civil 预约跨期的证明。 | 有注明的证书有效期直接使用。公证申请按司法部指引暂停届满期间，等实际证明。没有可靠出证日、通知日或停钟证据时 UNKNOWN，勿把所有预约一概视为停钟。 |
| PD-285 | L01/L11/E01–03/E07。SRC-083 arts. 176.a、183.2 没写混合旅游与工作缺席的总额算法；折半累计后的五年缺席窗口、向半日或边界取整、蓝卡最近两年内的旅行如何具体处理。 | 普通离境累计月数换算为天的边界见 PD-097。月份换算、混合离境或折半的取整影响模拟日结论时保留 UNKNOWN；可单列较严格读法下能复核的居留候选日。E 的两种缺席计算窗口分开展示，保留出境原因及全部日期。完整版 L 对已明确的学习停留依 SRC-320 arts. 30 bis、32.2、33 排除。L/E 依 SRC-090 art. 30.4–6 使用适用的官方假日表；逾期递交是否有效取决于尚未提供的假日表或机关认定时为 UNKNOWN。PD-098/099 中原时间评估器的处理继续适用于原页面。 |
| PD-286 | L04/R06。SRC-083 arts. 183.3.b、187.3.a 分别要求类比给付够维生或固定定期资源，原文和 Hoja 54 未给同一具体门槛。 | 可标证据及稳定性，金额充足性 UNKNOWN，避开自动套 E05。以主管机关书面所用标准或个案决定核实。 |
| PD-287 | L05/L07。SRC-083 art. 183.3.c/e 所用达到成年时及申请前分别是哪日，对已成年一段时间的递交没有给窗口。 | 询问生日、申请日及临界日前后文书。年龄解释决定结果时 UNKNOWN，待当地书面规则。 |
| PD-288 | L13。SRC-083 art. 184.3.c、4，SRC-341a art. 4.2、341b art. 5.1–2、341c §4.1 第 1–2 段。境外学龄子女、特殊学制、特例及刚达到学龄时证明范围。 | 按孩子满六岁当年的入学届别核对，入学年九月需要当地首个授课日才能判断时为 UNKNOWN。居留候选日也要核入学证明；已到学龄、缺证明且未有补件结论时为 UNKNOWN，已过补件期限仍未入学则不满足。境外或特殊学制按个案核实。 |
| PD-289 | E01/E04。SRC-083 art. 176.a、SRC-331a arts. 3–4。具体临时／保护或特殊跨国许可归类，以及蓝卡 100% 所指「该期间」遇非典型双重身份的适用。 | 合法取得保护且有案卷起止的期间照条文。结论依赖不明确许可或双重身份时 UNKNOWN；取得许可决定、官方计入说明后核。 |
| PD-290 | E05/F03。SRC-083 arts. 67.1、176.b、180.3.d，Hoja 50/52。找不到单人统一百分比；家庭减额及 SMI 指引与 IMV 法条的关系、IMV 基准、资产可动用折算、汇率日、来自第三方的资源定期性。 | 按已发布的标准家庭额度列参照。条件仅靠边界和例外成立时标 UNKNOWN。以现行补充规章、适用欧盟判例或个案认定落定。 |
| PD-291 | E06/M03/F04/R07。SRC-083 arts. 176.c、179.3.d、180.3.e、187.3.b，Hoja 50/54。不同公共资格、境外保单、候保期和免赔能否被接受。 | 区分有公保资格、在西授权保单和实际覆盖。保险有缺项或有领馆额外要求时 UNKNOWN，核主管机构或领馆的对应指引。 |
| PD-292 | M02。SRC-083 arts. 179.3.d、61–62，SRC-345 Hoja 51。住宿证明形式及应备资金覆盖多久未按该长期居留分支统一公开。 | 有居所但适用的证明方式待确认时 UNKNOWN，明确无居所时为 NOT_MET。按月显示门槛及所选期间的金额；期数或跨币种折算影响结果时 UNKNOWN。 |
| PD-293 | M04/M07–09。SRC-083 arts. 74、84、88–89、179.3.d、179.6。跨境各从业分支采用何种当地集体协议、是否另出用工许可／另收费，以及依法免工作许可的社保生效证据。 | 已有雇佣或行业文书时按条文判该项；需要的文件、职业许可、价格或生效条件不明 UNKNOWN。 |
| PD-294 | F02/F05/T01。SRC-320 art. 17.1.b、d，SRC-083 arts. 66.1.c、179.7、180.1、180.7–8，SRC-325 anexo 4。共同监护时条文明列另一监护人同意，未说明单凭法院迁居许可是否足够。直系尊亲属恰满 65 岁当天的适用待核。F 的实际卡名、费目，及部分更新或年龄边界在发卡决定中的适用。 | 共同监护仅录有法院许可时为 UNKNOWN，须核文书效力或补充另一监护人的同意。年龄端点决定资格时为 UNKNOWN，核对主管机关的认定。原则列公开费用档位，待明确卡类后输出具体收费。区分政府许可和卡面名称。 |
| PD-295 | R01/T02。SRC-083 arts. 186、188、201–203，SRC-348。普通 EU 长居合格短返按欧盟判决中断连续不在 EU；国内长居、蓝卡特殊 **24 个月**与离开西班牙恰满 **6 年**的细节边界仍需核实。 | 保存实际入出境证据及失效决定。边界或六年例外受裁量时 UNKNOWN。 |
| PD-296 | R03/R04/R05/R08。SRC-083 arts. 187–189、38，SRC-333c。R-N 自愿返乡承诺期间访西可获准延期（art. 189.4），完整版输入无法记录批准及其期限。领馆材料有旧法编号、不同护照剩余期限、体检或费目；另一成员国居留的入境例外和领馆是否还要求签证需按本人确认。 | R03 当前按普通三个月上限判断，获准超期也可能显示 NOT_MET；按延期文书人工复核。采用现行 art. 38.a–e、h 和恢复专条；官方办事材料冲突、境外签证费用或免签未证 UNKNOWN。待对应领馆确认其现行要求。 |
| PD-297 | U01。SRC-327、SRC-328a、SRC-328b。西籍亲属行使自由流动、旧 EU 家属卡过渡及 EX24 的转换。 | 从原许可依据、真实跨境及最新决定判断；无明确依据 UNKNOWN，附独立 L/E 结果。 |
| PD-298 | U04/U05/U07–U11/U13。SRC-327 arts. 7、10–14、15.3，SRC-330 arts. 16–17、21。按 art. 16.3，普通临时离境每年合计最多六个月，欧委会指引按合法居留周年分年累计。另需核实提前取得时的卡件窗口，以及过渡期间的财力与医保凭据。[欧委会自由流动指引 §9.2](https://eur-lex.europa.eu/eli/C/2023/1392/oj/eng) | 审核用例自 2021-09-01 合法居留，唯一一次普通离境为 2023-05-01 至 2024-01-01，跨两个居留年度，各约四个月。当前 U04 按整段返回 NOT_MET，待按周年分年复核。U07、U08、U09 和 U11 的居住年限从最近一次恢复合资格居留或超限离境返西后计算。U07/U08 只填居住日与就业日时，就业前的合法居留依据仍待核。若停工日能否提前取得取决于该期间，则提前取得依据为 UNKNOWN。没有其他已证实的取得途径时，两个日期均留空。合资格依据、离境事由或累计月数折算待核，且会改变结果时为 UNKNOWN。U11 须核死亡工人本人的历史和行程，仅有工人首次居住日不足以证明连续性。跨境工作者或随工家属已提前取得永久权，但无法确定长假是否发生在取得后，维持条件为 UNKNOWN（SRC-327 arts. 10.2.c、10.3、10.7）。历史居住与证件费分开算。特殊临界、非标准医保与财力凭据未获认可时 UNKNOWN。 |
| PD-299 | U06–U08、U11。SRC-327 arts. 9、10，SRC-330 arts. 12、13、17–18。死亡前居住和独立保留、退休配偶豁免涵盖哪些工作时长。 | 国内及指令两端均满足可显示已具对应证据。只满足一端时 UNKNOWN，待个案决定或适用解释。同一死亡事件下，U06 的保留依据待核时，家属仍可依已证实的 U11 在死亡日取得永久权（SRC-327 art. 10.5，SRC-330 arts. 17.4、18）。离婚生效与启动诉讼分别记录；缺启动日且无其他可证保留事由时，三年婚期分支按待核处理（SRC-327 art. 9.4.a）。 |
| PD-435 | N01/L01/E01/E10（任务 142）。乌克兰临时保护（Decisión de Ejecución (UE) 2022/382，2022-03-04 生效）。期限：初始一年并每 6 个月自动延长、最长一年（SRC-543 Directiva 2001/55/CE art. 4.1 p3），之后由理事会各次延长，最新至 2028-03-04（SRC-542）；再往后是否延长未定。国内长居：SRC-541 第六条第 2 款（p8）规定全额计入 5 年，并与后续许可累计；该指令 2026-06-22 签署，文内没有规定生效分界，签署前是否计入未见官方说明。入籍：SRC-084 art. 22.3 的"合法居留"是否包括这段时间，没有官方说明。欧盟长居分两件事：递交时仍凭临时保护居留、或正在等该身份决定的，指令不适用（SRC-331 Directiva 2003/109/CE art. 3.2.b）；转为其他许可后，既往临时保护期间能否计入 5 年没有直接规定——art. 4.2 明确不计的只有 art. 3.2.e、f 的期间，SRC-083 RD 1155/2024 art. 176.a 只写"合法连续居留"，SEM 2/2026 只处理国内长居。 | 两份居留记录（许可简表、欧盟居住期间）里标为临时保护的日子合成一条按日时间线，N、L、E 与 ES-E10 都读这条时间线；只出现在一份表里的日子按那份算。同一天一处标临时保护、另一处标其他具体类别或明确选"不是"的，为冲突：三条路径的时间输出 UNKNOWN 并显示 ES-TP-RECORDS，冲突落在递交日时 ES-E10 也为 UNKNOWN。2022-03-04 之前的部分不计；超出模拟日当时已公布期限的部分不作依据，计入它会改变结论时输出 UNKNOWN。L：计入；签署日前仅在计入与否改变结论时 UNKNOWN。N：计入与不计的结论不同时 N01 为 UNKNOWN（ES-N01-TP）。E：递交日持临时保护的不满足（ES-E10）；既往期间计入与不计结论不同时为 UNKNOWN（ES-E11）。待司法部、移民国务秘书处的说明、法院判例或理事会新的延长决定。 |
| PD-436 | 任务 142。RD 316/2026 新增的 DA 21 特别 arraigo（SRC-338b，DA 21.4）：自开始办理的通知（comunicación de inicio）起至作出决定，申请人临时获准居住与工作；获批后许可效力回溯到递交日，被拒即自动失去临时工作资格。决定期最长 3 个月，从主管机关登记收件次日起算，可依 Ley 39/2015 art. 22 中止，中止期间临时许可仍有效；期满未通知视为驳回。临时期间（尤其最终被拒或仍待决时）能否计入国内长居、欧盟长居与入籍，原文未写。 | 引擎不新增类别。已获批的，按回溯效力从递交日起录入许可；仍待决或被拒的不录入，结果偏保守。待移民国务秘书处或司法部说明。 |

## 加拿大完整版（第 20 阶段，任务 85）

沿用时间引擎 PD-089–091。表内来源数字后的字母按调研档案区分同组文件，具体快照与官方网址见来源登记备注。

| PD | 未决事项及正式来源 | 判定与何时可关闭 |
|---|---|---|
| PD-240 | IRPR ss.61–62 对派驻企业、通常同住和执法后计日需要个案证据。s.28(2)(c) 是 H&C 裁量。SRC-075、261b、265d。 | 显示实地基线。只有可计境外日、报告后计日或 H&C 会改变结论时，将整体资格标 `UNKNOWN`。收到合规认定、派驻/同住等文件才能更新。 |
| PD-241 | Crown service、借调、身份/不可计日以及 minor presence waiver 的法律事实取决于官方证明。SRC-260a ss.5, 21、260c s.2、262a。 | 保留普通时间基线。受争议期间决定过线，或以豁免/军队特别条款申请时显示 `UNKNOWN`，待 IRCC/CAF 或相关法院文件。 |
| PD-242 | 部分税年、跨境税务居民、豁免或追补报税不能用国籍/居留日数推断。SRC-074 s.5(1)(c)(iii)、262a/g。 | 只采用逐年应报/已报或依法无须报的可确认状态。涉及不明且影响 3 税年门槛时 `UNKNOWN`。 |
| PD-243 | 等效境外刑事分类、rehabilitation、记录暂停、青年处分、审查、上诉与裁量。SRC-260a ss.19–22、261a ss.33–42.1、261b ss.17–19、133。 | 无法由自述预测。只有已确认法条和裁定后才设明确状态，不录入案情细节。 |
| PD-244 | 体检复用、完成期限延期或接受补做、医疗可接受性与 mitigation 的个案认定。EE 常规体检在获邀后、递交前完成，IRCC 指南未明确获邀前已做的体检是否获接受。SRC-261b ss.20, 24, 30–34、266b（When to get your medical exam，Express Entry）、266d/f。 | 获邀前体检且无适用复用或豁免决定时为 `UNKNOWN`。缺邀请日期，或体检与获邀、递交同日且无法核实先后时，也保留 `UNKNOWN`。其他类别逾期时列出原截止日。延期、接受补做、豁免或结果待决定时输出 `UNKNOWN`，依 IRCC 通知更新。 |
| PD-245 | 未随行子女、单独监护、无法体检/警证及既有未申报家庭成员，相关类别适用可有差异。SRC-261b ss.23, 30, 117, 125、266g–k、274b/c/g、277c、279b/e。 | 有正式免检/例外证据时采纳。旧政策过渡或特殊证件仍待决定时 `UNKNOWN`。现居国警证随申请提交时按本路径联邦收件日核效期。AIP 首次递交时，SRC-266g “For the country where you currently reside” 第 1 段的六个月签发窗口与 SRC-279e “Police certificates and clearances” 第 2 段的通常一年效期如何适用，IRCC 未作说明。证书符合签发机关效期时，签发不超过六个日历月为 `MET`，超过六个月至满一年当日为 `UNKNOWN`。首次递交超过一年或已过证载末日为 `NOT_MET`。补件按 IRCC 收到该份警证的日期核对。AIP 应要求补交的现居国警证通常自签发日起有效一年，仍受签发机关效期限制（SRC-279e “Police certificates and clearances” 第 1–2 段）。补件恰满一年且证上末日不明，或超过通常一年且没有 IRCC 接受较长效期的确认时，为 `UNKNOWN`。其他路径沿用六个日历月的签发窗口（SRC-266g/k）。PNP 模式缺失且两种清单结论有别时为 `UNKNOWN`。迪拜警方仅列三个月有效期；收件恰在满三个月当天且证上末日未知时为 `UNKNOWN`。需要 IRCC 索证信时，已随申请上传说明等待发信、已获信待补、只有未来回执均为 `UNKNOWN`。香港警方直送且本人无签发日时，IRCC 对该份警证的回执可确认补件。已知补件时已过期的现居国警证为 `NOT_MET`。普通补件仍核签发日和回执。随行子女按该路径完整申请锁龄，未能确认相关阶段收件或逐人受抚养条件时为 `UNKNOWN`（SRC-261b ss.2, 25.1、274c “Definitions of dependent children”）。直接担保的主申请子女以完整收件日判断是否未满 18 岁（SRC-274c Guide 5289，Step 5 “If you’re sponsoring dependent children” 第 3 项）。直接担保及随行的未成年人如需监护同意，缺同意或准许迁居的法院文件、仅附说明待审或迁居权限不明时为 `UNKNOWN`，已有明确禁止迁居的决定则为 `NOT_MET`（SRC-274g 第 6 页第 3 项、266h/i 第 3 页第 10 项、279b 第 4 页第 18 项）。 |
| PD-246 | EE 当前及未来轮次类别、分数和生效版 MI，不能预测 ITA。SRC-261a ss.10.3, 11.2、269d/e、276a。 | 历史对比用该轮指令和已公布 cutoff/tiebreak。未来轮次为 `UNKNOWN`。R29 依据本项目 ITA 或正式更改的期限与实际电子收件日核对。缺收件日时，截止日前后均为 `UNKNOWN`（SRC-269e §6、277b 第 1、4 节）。 |
| PD-247 | 2026-11 EE 临时政策对具体 offer 的真实性/许可豁免、技术职责、付费医师与 NOC 41200 非工资款项。项目最低资格与 CRS 指令的法律依据不同，线上 profile 过渡也可能未反映变化。SRC-267a–c、269b/c/e/f、279c。 | 记录 ITA 生效分区、来源和书面结果。若依赖官员豁免或线上分数未匹配，只出条件式估计，关键项 `UNKNOWN`。FST 的职业资格证以主管机关确认为准（SRC-261b，IRPR s.87.2(3)(d)(i)）。如届满后能否继续持证不明，证书条件保留待确认，另核是否有合资格 offer。 |
| PD-248 | 资金表虽按 LICO 机制年度发布，官网 EE/AIP/IMM 1283 仍显示各自 2025 版。具体更新日、银行可用性、FSW/FST 新 offer 豁免与 AIP 有授权但无工签的情形。SRC-261b ss.76, 87.2, 87.3, 134、268a、270c、274d、277a。 | 现行表按项目参考并明确版本。未来年度无正式参数或资金/豁免证据不够则 `UNKNOWN`，以官方新表或书面意见关闭。 |
| PD-249 | IRPR s.87.1(2)(e) 用经历最多的职业。来自不同阈值的职业经验完全同量时，未找到明确的 tie-break。SRC-261b、267b、268b。 | 两阈值都过或都不过可稳健输出。只过一个则 `UNKNOWN`，待当前指令澄清。 |
| PD-250 | 真实定居意图、各省 nomination、目标省/工作地点/跨省雇佣和通知条件。SRC-261b ss.75, 86, 87–87.3、271a–f、272b、273b/m。 | 省提名与联邦分开。未来邀请、意图文件冲突或安省外地方 stream 未建模时输出 `UNKNOWN`。省方可决定是否延长提名，以实际签发的证书或延长函为据。若无法确定原证是否覆盖本次收件，或省方是否维持提名，需补联邦收件及省方记录。 |
| PD-251 | OINP 岗位、Job Bank 本地工资/集体合同覆盖、强制办理 CVOR/许可、特定 NOC 学历和工作经验例外的优先级。SRC-272a/b/d、279a。 | 记录对应申请日官方工资依据。驾驶岗如同时落入通用技工例外则以条例与省书面答复复核。缺其中决定性资料为 `UNKNOWN`。 |
| PD-252 | AIP 的 IRPR s.87.3(6)(d)(iii)、(7) 将 TEER 2 与 3 列为同级，但 IRCC 报价表只列 TEER 3、4 经验可配 TEER 3 报价。医护例外另有代码差异，s.87.3(6)(d)(ii) 列 32101，IRCC 指南列 31201，两者均列 31301。另有毕业学习方式及指定雇主审批。SRC-261b、270a–i。 | 对照法规层级和医护代码，模型在网站/法规有相反判定的输入同时显示条文结果及 `UNKNOWN` 人工复核提示。地方认定以 endorsement 等正式证据。 |
| PD-253 | PSTQ stream 3 需求页与申请页分别写从收邀和接受起算，以及受规管场景、外学历等值、伙伴 opinion、价值观家庭成员混合状态。SRC-273b/c/d/g/i/j/m、278e/f。 | 信件期限、有权机关文件、主管部门答复优先。两种起算日会改变结果且无正式期限时为 `UNKNOWN`。本人或随员 CSQ 的签发、历史效期或撤销情况无法确定时，按联邦收件与 MIFI 记录核实。 |
| PD-254 | 2026 PSTQ 自足金 PDF 成人依赖子女增量只列在双成人部分。共同条文还含加拿大公民依赖子女。SRC-273f p.1、278e art.32.1 para.3。 | 单成人+成年子女、公民子女或其他未明确组合，有适用合同/官方书面额才判，否则 `UNKNOWN`。 |
| PD-255 | 担保关系真实性、障碍、既有不合规、缺合法身份豁免及 Indian Act 登记担保人与 IRPR s.130 文字差异。SRC-261b ss.4–5, 117, 124, 130–137、274a–f、275e/g。 | 定性或例外不明 `UNKNOWN`，项目只出已证实要素。依据对应个案的受理/批准通知更新。 |
| PD-256 | 魁省配偶 undertaking 批次表末档按已发布的联邦信日期，超出范围和剩余名额不能预测。SRC-275c、276c。 | 显示目前公告的适用批次，未来截止/名额或境内收件信是否满足要求未知时显示 `UNKNOWN`，等待 MIFI 更新或直接受理。 |
| PD-257 | Québec 汇编法规 Règlement sur l’immigration au Québec 的官方 HTML/PDF 请求返回 403。当前政府业务页和 Québec Gazette 已核，可定位初始条文。未完成至基准日的汇编逐条复核，尤其 stream 1/2 魁省学历学时/个别跨境家庭口径。SRC-273b、278e/g。 | 主要求以现政府指南与 Gazette 共同找依据，具体只有旧法和新指南措辞不一且决定结果时 `UNKNOWN`。待以现行汇编逐条核销差异。 |
| PD-258 | 联邦永久居留费按 IRPR ss.294(d), 303(1.1) 定期调整。入籍费、魁省家庭担保费亦有各自的生效期。未公布的费率及联邦调价当日适用价须按正式费表核对（SRC-261、264、275）。 | 已有费表期内按付款日和家庭组成计算；未覆盖的日期或换档时点只提示补查费表与回执。 |
| PD-259 | Citizenship Act s.5(3) 的语言、知识或宣誓豁免取决于个案决定（SRC-260、263）。 | 申请豁免且尚无书面决定、该豁免又会改变结论时保留 UNKNOWN；记录准予或拒绝后重算。 |
| PD-465 | OINP Workforce Priority：指南（Updated 2026-11-18）与 O. Reg. 422/17（e-Laws，合订期间 2026-06-25 起，currency date 2026-11-25，浏览器核对 2026-11-29）一致之处——TEER 0–3 为申请前 12 个月内、在安省合法居留并工作期间同岗带薪全职连续 6 个月（应届安省毕业生连续 3 个月），TEER 4–5 为申请前两年内累计 9 个月；不同之处——条例对全职岗位的定义是 12 个月内不少于 1,560 小时且每周不少于 30 小时，指南 11-18 起只写每周至少 30 小时，删去了原"12 个月内 780／390／1,170 小时"的表述。指南与条例都没有写这次改写的过渡安排或适用日期。SRC-272b、571。 | 引擎只收符合上述限定的月数，不收小时数；同样的月数输入在新旧指南下结论相同，所以不输出 `UNKNOWN`，说明与题面写明两种全职定义。接近旧累计工时门槛的个案模型无法区分，由用户按条例口径填月数。OINP 公布适用安排或条例修订后关闭。 |
| PD-466 | PSTQ 职业公会法语文件：英文页 "Knowledge of French"（SRC-273j，Last update 2026-11-27）与法文页 "Connaissance du français"（SRC-278h，Dernière mise à jour 2026-11-25）都只在 Stream 3 接受，都明确接受由魁省职业公会或 OACIQ 规定的 OQLF 考试合格证明，都没有写适用日期，也没有写随行伴侣能否使用。 | 按页面现行文字判定：Stream 3 主申请人可用；随行伴侣用页面接受的文件时 CA-R64 为 `UNKNOWN`，用页面已排除的文件（其他执照、AMF／CCQ 许可、过期或签发晚于递交日的执照、过期的证明）为不满足；OACIQ 规定的考试证明只在递交日早于两页中较早的更新日（2026-11-25）时为 `UNKNOWN`。MIFI 写明伴侣口径或适用日期后关闭。 |
| PD-530 | 2025-07-29 前，PSTQ 认可的全法语中学文凭所对应的等级有待官方档案确认。SRC-661 PDF pp.1、3、19（Q45）确认该日已公开受理这些甄选证明。SRC-660 §6.5.6 pp.40–41 给出听说读写 Échelle 9 级，pp.5–6 的更新记录显示 2025-08-14 更新仅涉及 §7。以 2025-07-29 作为目前可从公开官方材料回溯的分界。 | 用模拟日已发生的完整甄选申请收件日，缺失时用已到达的填写递交日，再缺则用模拟日。自分界日起按 9 级评估。更早的文凭等级为 `UNKNOWN`，仅在该未知等级影响 CA-R64 结论时列出此项。 |

## 爱尔兰完整版（第 20 阶段，任务 89）

| ID | 事项及官方定位 | 对结果的影响 | 明确条件 |
|---|---|---|---|
| PD-320 | `full age` 的特殊未满龄婚姻。SRC-091 s15/s15A 与 SRC-401 s2(1)–(2) 保留成年定义，SRC-095 一般写 18 岁以上。 | 未满 18 岁且主张爱尔兰法承认的特殊婚姻仅走 `UNKNOWN`，不以年龄字段代替外国婚姻承认。 | ISD 或个案法律认定。 |
| PD-321 | 旧 IRP 已到期且续期待决，或只有许可记录、没有可确认的当前 IRP 到期日。SRC-383 ss4–5、9，SRC-384 在线续期 When should I submit a Renewal Application?，SRC-096 Stamp 4 upgrades 的 Eligibility criteria，SRC-095 避免空档。 | 共和国境内线上续期在 IRP 到期前 12 周开放。优先用卡面到期日，只有一段当前居留许可且有结束日时通常可据该日计算。先统一按既有时间线推断记录中省略的结束日。EU／WA 永久证件续期须核对现卡到期日。普通就业续期和 Stamp 5 续期还核对现有 Stamp 类别。类别不能确认、到期日缺失、记录冲突或旧卡过期后的递交资格未确认时给 `UNKNOWN`。卡面日期不能覆盖明确无效的许可。预测递交日超过本次使用的到期日时，须届时持有有效许可或正式延续证明。 | 卡面到期日、新卡或正式延续证明。 |
| PD-322 | 身份和居住证据边缘。SRC-095 scorecards 的过期护照两档未涵盖正好 365 日；SRC-381 专页有时仍链旧版 PDF。官方也没有为所有 affidavit、支持住所、北爱证明公布等同规则。居住证明须覆盖“each year of residency claimed”（SRC-381 Proof of residency；SRC-095 Residency Proofs – What you need to show 列出递交前 12 个月及此前 8 年中的 4 年，配偶为 4 年中的 2 年），指引未定义“年”的边界，也没有说明此前期间可申报哪几年。只用强证明的口径两份指引不同：SRC-095 The 150-Point Rule (Back-End Scoring) 要求每年至少一份强证明且合计 150 分（两份强证明即可），SRC-381 Proof of residency 写每个申报年份须各有一份 Type A 和一份 Type B。 | 证据分可给明示档位；刚满一天界线、无标准证明的代替安排或个案例外 `UNKNOWN`。居住证明按日历年核对：递交前一年涉及的每个日历年都要有合格证明，此前窗口内有合格证明的日历年合计须覆盖法定天数，ISD 另行点名的年份也要合格；缺年份为 `UNKNOWN`。预测递交日之后的年份按预测假设处理，届时重新核对。某年有两份以上强证明、没有辅助证明时为 `UNKNOWN`。只计入可计居住与合格证明年份的交集，可计日与居住计时（NAT-PRIOR 等）完全相同，配偶入籍含北爱居住及合格外派（SRC-091 s15A、s15A(4)）；不可计期间（如 SRC-091 s16A(1)(b) 的学习许可）即使有证明也不计；难民按认定后、最后一年之前的全部可计居住核对。递交前一年内某个日历年在窗口内的每一天都是实际出境日、且在许可范围内（s15C）时，指引未说明是否仍需单列该年证明，该年未填时为 `UNKNOWN` 并标为待确认，不报为缺资料。 | 现行评分表补充说明、个案审核。 |
| PD-323 | 保护类别映射、免登记的合法居住证明、入籍旅行缺口、难民最后一年居住及豁免范围。SRC-091 ss15B、15C、16(1)、16A，SRC-095 的 EEA、瑞士及英国公民可计居住、难民专项居住、Time That Does Not Count 及 70 Days Absence Rule，SRC-405 未成年人登记及旅行，SRC-381 难民政策变更，SRC-380 reg. 13(2)、SRC-383 reg. 4，SRC-408 ss203、286。 | 明确难民身份者分开核递交前一年与更早的累计期。合并或拆段录入时，对照出入境日两侧可计居住及覆盖整个行程的可计许可或经核实的无 IRP 合法居留区间。缺席按出境整日计算。免登记或当前许可状态本身不足以证明历史行程，缺连续佐证时按适用分支给 `UNKNOWN`。一般及配偶入籍按证据实际覆盖的日期核对截至模拟日的免登记居住。证据覆盖模拟日且可计居住区间仍开放时，可以在继续合法居住的前提下预测最早递交日。届时重新核对证据。缺可计合法居住佐证时，按适用条件给 `UNKNOWN`，逐年材料分数另核。超出通常缺席额度且待认定或豁免范围未明时仍待确认。无国籍人与附属保护的通用年限及减免仍待确认。 | 连续许可或经 ISD 接受的其他合法居住证明、ISD 确认 s16 缺席口径、正式豁免范围、保护认定或新费用条例。 |
| PD-324 | s15B 与指南的 14/16 岁表述和未成年不参加典礼的办理口径。SRC-091 s15B(1)–(4)；SRC-095 “Good Character”；SRC-381 旧页。 | 法规适用年龄按 14；声明方式、部长个案豁免及儿童 vetting 操作细节 `UNKNOWN`。 | 现行未成年人流程指南或指定方式。 |
| PD-325 | s16 waiver 的证据权重、服务类别和不同酌情路径的居住口径。SRC-091 ss15–16、SRC-095 Form 9 与 SRC-400 associations 指引。 | Form 9、Irish associations 和本人境外公共服务路径单列递交前一年的居住检查。适用的正式豁免可满足这项检查。缺少居住记录或不满足常规居住且豁免待决时为 `UNKNOWN`。 | 正式决定及公开细化。 |
| PD-326 | 就业 Stamp 4 是否按提交、IRP 到期或其他日期核满月，ICT 材料及雇主更换追溯。SRC-096 升级页与 SRC-384 Stamp 4 (1)–(2)。 | 维持 PD-116 时间。单列可提早发起续期与正式资格日期；当前表缺 ICT 独立材料清单，矛盾场景 `UNKNOWN`。 | 更新后的办理清单及 ISD 对三个日期的口径。 |
| PD-327 | 就业 Stamp 4 的品格、许可合规与独立升级费用。SRC-394 CSEP 页的说明与 SRC-096 升级及 SRC-384 登记页。 | CSEP 有明示的品格与过往遵守要求；其他组复杂个案给 `UNKNOWN`。沿用登记费，未列的专项行政费用不编造。 | ISD 补充资格清单、实际通知。 |
| PD-328 | 2026 职工报酬的官方差额、边界。SRC-393 S.I. 643/2025 Schedule 8 与 SRC-394 MAR 总览给不同档。法定 CSEP €40,904 / €36,848、ICT €49,523；总览对应 €40,909 / €36,849 / €49,522；个别职业页比较字眼有出入。 | 默认取生效条例，并核 CSEP 高额档具体职业限制、小时数和现行行业例外。落在临界争议或缺少法规依据的未来费率 `UNKNOWN`，不回写升级工资硬门槛。 | eISB 修正、主管部门改正或书面答复。 |
| PD-329 | 家庭 Stamp 4 的历史版本、续时、成年及担保人变动。SRC-387 §§6.6、16、Appendix C，SRC-096 FAQ 27–30、2024 通告，SRC-384 续期清单，SRC-388 境内 de facto 的 What happens next?。 | 分开 5 年分支与入籍分支；担保人提前入籍时还要检查 3 年附注。符合年限但下次线上续期日未确认、续期时已成年、家属政策版本或子女许可未明、许可逾期及过渡证明不完整给 `UNKNOWN`。普通续期须确认申请人持有对应家庭许可，按适用清单及批准信核对。许可类别或附加条件缺材料时给 `UNKNOWN`。 | ISD 批准信或年龄、过渡、续期指引。 |
| PD-330 | 境内爱尔兰公民配偶的两种入口、配偶事务组的个案判断、de facto 境内外指引差异及首次登记清单。SRC-384 首次登记及登记 FAQ 的 Travel and Re-Entry Visas，SRC-388 的 Am I eligible?、How do I apply?，SRC-385 修订说明，SRC-387 §§3.5、5.5、7.11、9–10、16。 | 持有效 IRP 的境内配偶线上换签按本入口核对财力和共同住址等材料，并按 SRC-384 在线续期的 Introduction 和 When should I submit a Renewal Application? 计算窗口。SRC-388 的 How do I apply? 要求该入口持有现行已登记许可。许可明确无效或 IRP 已过期且无待决续期时，所选线上入口为 `NOT_MET`。续期待决且现行许可未证实，或不能确认 IRP 到期日时，为 `UNKNOWN`，无递交日（见 PD-321）。首次登记按 SRC-384 Stamp 4 (3) 的 First Time Registrations 核对保险。无有效许可等专页列明的情形走配偶事务组，过去三年 €40,000 收入不计国家福利，过度负担由 ISD 个案评估。入口、转介或个案负担无法确认时为 `UNKNOWN`。适用 June 政策的普通境外 A 类新案用 €75,000，并核对住房。B5 境外 de facto 专页的 €40,000 及既往担保 7 年与六月政策冲突未确认时为 `UNKNOWN`。境内 de facto 要求双方已合法居住。境内配偶及 de facto 转换若涉及另一段关系的既往担保获批，专门流程未说明如何处理该记录，B15 为 `UNKNOWN`，由 ISD 个案确认。§7.11 的等待期用于该政策覆盖的团聚申请。境内配偶与 de facto 均须在共和国递交。短期出境时核对返爱当日的许可或另外确认的入境及转换依据，同一行程实际返爱当天仍采信对应的日期证据。返爱依据欠缺时为 `UNKNOWN`，无递交日。获准家庭入境后按获准 Stamp 登记，未确认获准入境或适用清单时为 `UNKNOWN`。 | ISD 确认申请入口、专门流程、旧担保影响或个案负担，核实批准信、登记清单及适用返爱依据。 |
| PD-331 | 家庭团聚的 savings 计价、`mainly reliant` 和继续维持的具体口径、混合税年及收入认可。SRC-387 §§9–10、SRC-386。 | 能算标准单人税年收入及福利持续期；自报储蓄不足以通过门槛，复杂比较 `UNKNOWN`。 | ISD 公开量化规则或个案认定。 |
| PD-332 | C 类住房指导与 s63 的边缘。SRC-387 Appendix E；SRC-402 s63。政策示例与法条不同龄同卧写法，HAP 等住房支持需个案。 | 记录卧室、年龄、居住人、RTB、法条体积及正式补件时间，清楚冲突报告证据缺口；10 岁边界、较小异性儿童同卧与其他公共住房支持的认可 `UNKNOWN`。 | 官方解释、最终住址资料和户型证据。 |
| PD-333 | WCATT / LTR 的 `undue burden`。SRC-097 WCATT FAQ 未给项目表，SRC-398 LTR FAQ 只说明 PRSI、非保险福利和个案。 | 保留区别，只有福利类型和自报评估，个案 `UNKNOWN`，不以团聚金额或收入比例判。 | 方案各自清单或书面决定。 |
| PD-334 | Stamp 5 每年 4 个月及 LTR 通常 90 日的边界。SRC-097 权利条件 FAQ，SRC-398 LTR 条件 FAQ。 | Stamp 5 获批后执行 PD-117；LTR 获批后用历年 90 日的一般读法及理由。是否应应用于初次申领、跨年边界、例外认定 `UNKNOWN`，不把获批维持条件前移。 | 明确初次计时与年度边界的指引。 |
| PD-335 | LTR 特殊就业许可、Stamp 4 由 GEP/Hosting/Multi-Site 转来、旧 CSEP 流程、家属 Stamp 3/1G 及费。SRC-398 Eligibility、重叠登记示例、Hosting、医生、家属及 LTR 续期 FAQ，SRC-387 Appendix C，SRC-384 在线续期。多段登记的零头遇到不同月长或闰日时没有统一折算口径。 | 首办登记去重后先累计整月，若零头折算跨过 60 个月门槛，C01／C07 为 `UNKNOWN`。续期核申请人当前主申请人或家属 LTR 许可的有效性和上一许可期证明。无法确认现有 LTR 时给 `UNKNOWN`，普通有效许可不足以通过。家属个案所需的证明以批准信和适用续期清单为准，无法确认时为 `UNKNOWN`。首办家属只计以该主申请人的配偶或受抚养家属身份合法居住的同期时段（SRC-398 家属 FAQ 第 2 项）；旧件未记录该时段且缺证会影响门槛时为 `UNKNOWN`。旧指导与当前工作 Stamp 的冲突、家属和续期 €500、需由 LTR 主管部门另行审批的递交日继续待确认。线上 IRP 续期窗口按 SRC-384。 | ISD 确认零头折算，并更新 LTR 许可、收费、家属材料及专门续期入口。 |
| PD-336 | EU/EEA/Swiss 的具体自由流动权基础、回流爱尔兰、双重国籍或仅为求职者。SRC-390 regs. 3、6、12，SRC-389 资格页。 | 合规活动有证据才计；非常规分支可识别但 `UNKNOWN`，不由于卡名就推定有权。 | 法律适用事实或 EU Treaty Rights 认定。 |
| PD-337 | EU 永久居留的 sufficient resources/CSI、非整月旅行和重要原因。SRC-390 regs. 2(3)、6、12(5)，SRC-391 说明。 | 无公开统一资金总额，不能据领取某一待遇、拥有一张保险卡或一次航程自动判；边界给 `UNKNOWN`。 | 保单、实际活动及适用机关认定。 |
| PD-338 | EU/WA 实体权利与卡片关系、无卡历史、先办 Retention、复杂 WA 关系。SRC-390 regs. 8–15，SRC-389 网页 §Permanent Residence Card，SRC-391 EUTR3，SRC-392 WA regs. 2–3、10–12，SRC-384 Stamp 4EUFAM 与 Withdrawal Agreement Beneficiary 的 Renewals 清单。 | 永久证件续期须确认已持有相应永久证件。普通卡、明确无效或材料明确缺项为 `NOT_MET`；类别或材料无法确认则为 `UNKNOWN`，均无递交日。卡已过期的递交资格见 PD-321。无卡历史、保留权或跨过渡关系不清时按个案给 `UNKNOWN`。WA 长期离境失权后，返爱居留的 WA 适用范围未确认时给 `UNKNOWN`；仅有 CTA 权利或失权前的确认不足以重新取得永久权。 | ISD 确认实体权利、返爱后适用范围与办理入口。 |
| PD-339 | EU 证书/永久卡未公开另收的申请费、WA 特殊收费、无明文历史费率。SRC-383 reg. 4，SRC-389、391、392。 | 指定登记豁免按明文；无当前官方书面收费明细的项目报价不上数，收到额外费用时 `UNKNOWN` 待确认。 | 当前费率表或门户/使领馆文书。 |
| PD-460 | 临时保护期间是否计入入籍居住，几份官方材料口径不一。部门口径：SRC-590 的 2026-02-10 PQ 782 称"existing policy"是临时许可不计入，拟修法明确排除临时保护；2026-10-01 PQ 385 称临时保护期间"is not reckonable for naturalisation purposes"、"The legislation will be clarified"；SRC-565 2026-09-30 新闻稿 Notes for Editors 写临时保护期间"is not reckonable"（复述既有口径，不是生效日）。法条：SRC-091 s16A(1) 现行文本没有列临时保护（(d)(iv) 只指 SRC-408 s236(1)(e) 的临时性 programme refugee；临时保护是 s237(8) 的许可）。草案：SRC-098 Head 9 subhead 1(b)(e)（p18）拟新增排除，Explanatory Note（p19）写"move … from being reckonable"，subhead 2 说明（p20）拟不适用于修法生效前已递交的申请。原文没说部门口径在现行法下的法律效力，也没说临时保护是否计入 Stamp 5、long term residency。过渡计划的 Stamp 4（SRC-566）自批准信日期起计入入籍。 | 入籍（s15、s15A）：严格读法不计临时保护、较宽读法计入，这段居住决定结论时输出 `UNKNOWN`；结果先写部门口径（明确不计，按此申请很可能被拒），再写法条未写明、草案拟写入并保留已递交申请。两种读法结论相同时照常给结论。不设日期分界。Stamp 5：临时保护按待确认处理。 | 修法通过并生效，或 ISD 入籍指南、Stamp 5 页写明。 |
| PD-461 | COVID-19 自动延期期间的入籍计入范围与条件。SRC-568 PQ 688（2021-03-03）与 SRC-567 ISD COVID-19 FAQ 12 月版 Q103（p27）写延期期间在原许可计入时计入；PQ 488（2021-09-21）对前八次延期另附"has relied on the eight emergency extensions"与"there are no reasons why that permission should not be renewed"的条件，只写到 2022-01-15；第 9 次延期（至 2022-05-31）后的入籍口径没有单独答复（PQ 455 只写 long term residence，不作入籍依据）。ISD FAQ Q9–10（p7）证实第 4 次公告日期（2020-08-18），Q114（pp29–30）证实 2020-08-20 至 09-20 到期的许可自到期日起延长一个月。自动延期结束后，司法部 2022-05-27 声明允许在 2022-05-31 前已申请续期、能出示申请凭证、仍在等候处理的人继续合法居留（雇员可继续工作），这段时间是否计入入籍没有说明。 | 只用于入籍（s15、s15A）计时：各次延期自公告公布日起计入（模拟日即假定递交日在公布日当天及以后）；原许可在卡面到期日前已被新许可取代的不补；延期按原类别延至该次公告的期限或下一段许可开始前一天，原许可不计时延期也不计。延期结束后一天之内接上的、且在模拟日或之前已开始的一条有效居留许可（可计入的 Stamp，或同类许可的续期）确认延期，计入严格读法；后续记录是等待国际保护决定这类非许可状态、不可计的其他类别（如学生）、起始日在模拟日之后，或没有后续记录的，延期只进较宽读法，决定结论时输出 `UNKNOWN`。2022-05-31 之后凭续期申请凭证继续居留的期间不建模，按空档处理。Stamp 5、未成年人等其他路径不套用。 | ISD 入籍指南或计算器写明延期期间的处理。 |
| PD-462 | 18 至 23 岁受扶养青年的学生许可期间与由父母许可覆盖的期间。SRC-095 Guide "Permissions that do not count" 写未成年时合法来到爱尔兰并在境内继续学业的年轻申请人"limited periods of Stamp 2 or 2A may be considered at the Minister’s discretion"；"Reckonable Residence for Young Adults" 列条件（递交时 18–23 岁、随家庭合法入境、在读中学或中学毕业直接升读第三级教育、住宿与生活费依靠父母）；SRC-569 Form 8 p5 写受扶养子女"may be covered by their parent’s permission"至 23 岁。"limited"的长度与覆盖期间如何证明都没写。 | 问卷答"是"（题面含未成年时随家庭合法入境）、出生日期已填且递交日在 18 岁至 24 岁生日前一天之间时，一般入籍把学生许可期间与许可记录里"由父母的许可覆盖"的期间只计入较宽读法，居住计时与居住证明（A08）按各自核对的同一递交日判断年龄并用同一读法，决定结论时输出 `UNKNOWN`；"由父母的许可覆盖"按申报计入：选项与提示按 Form 8 写明只填在爱尔兰读中学的期间，以及此后持续受扶养、直接升读第三级教育至 23 岁的期间，小学阶段不填，引擎不按年龄推断学段（没有官方年龄界线）；其他情形这些期间不计。配偶路径不适用。不收集父母资料。 | ISD 公开酌情标准或个案决定。 |
| PD-463 | 临时保护过渡计划 Stamp 4 在 Stamp 5 里从哪天起算。SRC-566 FAQ p9 写许可自批准信日期起两年；Policy §11.1（p14）写年满 16 岁须在批准信日期后 90 天内登记，§11.2（p14）写未满 16 岁不须登记；SRC-097 的 Stamp 5 凭护照印章或 IRP 计算居住期。登记期限与登记豁免都只是登记安排，不构成这段时间可计入 Stamp 5 的证明；批准信至登记之间的天数是否计入没写。 | 入籍自批准信日期起计入，不受影响。Stamp 5：每条过渡计划记录各自按自己的登记日期判断（前一条不影响续期记录），再合并可计天数；填了 IRP 登记日期的，严格读法自登记日期起计入，批准信至登记之间只进较宽读法；没填的（包括按 §11.2 不须登记的未满 16 岁者），自批准信日期起的整段只进较宽读法。决定结论时输出 `UNKNOWN`。登记日期只在评估 Stamp 5 且该行是过渡计划 Stamp 4 时询问，不得早于批准信日期；旧草稿与旧分享链接没有登记日期，按"没填"处理。 | ISD 在 Stamp 5 页或过渡计划材料写明。 |
| PD-490 | 修法草案的生效日与过渡安排。SRC-098 Head 2(2)（p4）：由部长令生效，可按条款分批；Head 5、Head 6 没有过渡条款；只有 Head 9 subhead 2（p19）在 s16A(3) 加入修法生效日，Explanatory Note（p20）说明 s16A 的修改不适用于生效前已递交的申请。草案尚未作为 Bill 提交（2026-11-29 复核）。 | "修法草案"一栏假设模拟日（递交日）时草案已按现文本生效；一般入籍与配偶入籍各列一条"生效日与过渡安排"信息项，状态 `UNKNOWN`，不影响现行法律一栏。生效前已递交的申请按哪套年限审，不推断。 | 法案文本与生效令。 |
| PD-491 | 两年连续居住里的缺席天数。现行 s15C(1)–(3)（SRC-091 p22）只对"one year's continuous residence"给 70 天、另加 30 天（例外情况）的缺席额度；SRC-098 Head 5 subhead 1(a)（p7）与 Head 6 subhead 3（p11）把连续居住改为两年，但草案没有修改 s15C。 | 草案一栏：递交前两年里没有缺席时满足；有缺席但每一年都不超过 70 + 30 天时为 `UNKNOWN`（严格口径不给额度，较宽口径逐年套用 s15C，额外 30 天须部长认可例外情况）；任一年超过时，本项显示两种模拟口径均未通过。两年期间的法定缺席额度仍待确认。 | 法案对 s15C 的相应修改或 ISD 指南。 |
| PD-492 | 累计居住"six years"、"three years"按天数怎么算。SRC-098 Head 5 subhead 1(a)（p7）、Head 6 subhead 4（p11）只写年数；现行的 4 年、2 年由 ISD 按天数计算（SRC-095 Guide 与计算器）。 | 草案一栏沿用现行做法：每年 365 天（一般入籍 2190 天、配偶 1095 天），严格读法期间内每个 2 月 29 日加 1 天、较宽读法不加（同 PD-113）。 | 法案文本或 ISD 计算器更新。 |
| PD-493 | 自足条件的数额与清单。SRC-098 Head 5 subhead 3（p8）新 s15(3)：(a) 申请时及申请过程中收入不低于 s15F(1) 规定的最低收入；(b) 申请时及过程中不领取规定的社会福利或住房支持，递交前 2 年内也未领取；(c) 不欠 Revenue、社会保障部的债务或未缴法院罚款；新 s15(4)：2 年内累计不超过 6 个月的，部长可批准。s15(4) 的授权引用整个 s15(3)(b)；若递交前累计不超过 6 个月、递交时或审理期间仍在领取，能否酌情批准仍不明确（Head 5 pp8–10）。Head 7（p13–p14）新 s15F：最低收入、福利与住房支持（含司法部提供或协助的住房、慈善住房支持）都由部长另行规定。草案没有给 s15A（配偶）加这一条（Head 6，p11）。 | 只用于一般入籍的草案一栏：最低收入一项总是 `UNKNOWN`；福利与住房支持答"没有"满足，答领取过（不论是否在 6 个月以内）为 `UNKNOWN`（清单未定，6 个月以内另属部长酌情）；欠款答"有"不满足、"没有"满足、未答 `UNKNOWN`。对比页改递交日时，原答案未覆盖新日期，福利与欠款两项均为 `UNKNOWN`，分享新情景时也按未答。配偶路径不问这些问题。 | s15F 的条例。 |
| PD-494 | 语言能力与公民知识的标准、核验方式与豁免。SRC-098 Head 5 subhead 1(c)（p7）新 s15(1)(h)、(i)，Head 6 subhead 5（p11）新 s15A(1)(j)、(k)：标准与核验方式"as may be prescribed by the Minister"；Head 8（p17）新 s16(1A)：可按规定的情形豁免。 | 草案一栏的两项总是 `UNKNOWN`，不提问。 | 部长的条例。 |
| PD-495 | 附表 1 所列罪行的认定。SRC-098 Head 5 subhead 1(c)（p7）新 s15(1)(g)、Head 6 subhead 5（p11）新 s15A(1)(i)："has not committed any offences listed in the first schedule … at any point before or after an application"；附表 1（p22）列 7 类移民相关罪行。"committed" 是否以定罪为准、是否包括修法生效前的行为，草案没有写。 | 草案一栏按自报：答"有"不满足，答"没有"满足，未答 `UNKNOWN`。问卷与草案结果提示认定标准待确认，包括是否需要定罪。 | 法案文本或 ISD 指南。 |
| PD-496 | s16A 新增的不计入期间。SRC-098 Head 9 subhead 1(b)（p18–p19）：(e) IPA 2026 s237(8) 许可（临时保护）、(f) 2015 年法 s60(6) 许可、(g) EU Treaty Rights 审查期间获临时许可但之后未获居留、(h) 等待复核期间获临时许可但复核后仍被认定无权入境或居住、(i) 因欺诈或滥用权利而被拒发或撤销许可的居住期、(j) 事后发现原本无权行使该权利的居住期、(k) 部长另行规定的临时或有限期许可。 | 草案一栏里临时保护两种读法都不计入（现行法律一栏仍按 PD-460）；通用免登记证据与临时保护重叠的日期，须有独立的可计居住依据才可计入；(g)–(j) 本模拟器没有对应的许可类别，不计算，在"未核对"里提示；(k) 清单未定，"其他"许可仍按待确认（PD-114）。 | 法案文本与 (k) 的条例。 |
| PD-497 | 申请期间的持续条件。SRC-098 Head 5 subhead 1(c)（p7）新 s15(1)(j)：在部长决定前继续居住于国家并维持 (b)、(f)、(g) 的条件；Head 5 subhead 3 的 s15(3)(a)–(c) 也要求"during the application process"。 | 递交后的情况无法按模拟日判断：不计算，在一般入籍草案一栏的"未核对"里提示。 | 法案文本。 |
| PD-498 | 现行配偶入籍豁免能否用于草案对应条件。SRC-091 s15A(2)（p20）允许部长在规定情形下豁免 s15A(1)(c)、(e)、(f) 或 (g)。SRC-098 Head 6（pp11–12）拟修改婚姻或民事伴侣及居住年限，未说明已获批的豁免如何适用于修订后的条件。 | 草案栏的时间预测假设现行法律下已获批的豁免同样适用于草案对应条件，并在配偶入籍摘要提示适用范围待确认。 | 法案文本、过渡条款或 ISD 指南。 |
| PD-555 | LTR 的 COVID 自动延期覆盖及最后一次自动延期后的续签等候。SRC-684 PQ 455 paras 5326–5329 确认延期沿用原许可条件且合格期间可计；SRC-567 第四次 INIS 通知及 ISD FAQ Q114（pp29–30）确认窗口与时长。SRC-398 Conditions、Eligibility 和家属 FAQ 第 2 项按境内合法居住及合格护照章／IRP 有效期计时。SRC-567 司法部 2022-05-27 声明（以 “If an employee’s Irish Residence Permit” 开头的段落）确认符合条件的雇员凭续签回执可合法留境等候，未说明该等待能否计入 LTR。 | C01／C07 累计合格登记及确认的自动延期；未核对的延期日期仅作可能计入，明确否认的日期不计。最后一次延期后的登记空档按上一登记和所问起止日核对。明确确认整段离境并以新许可返回，或留境但无合格登记也无续签回执时，排除空档。混合情况、缺答、日期证据不匹配或凭及时续签回执等候，只在空档可能决定门槛时维持待确认。主申请人、家属分别核对，按同期交集累计。 | 待 ISD 说明满足合法留境条件的回执等待期是否可计入 LTR；旧档与不能确定整段情况的个案仍须补事实证据。 |

### PD-555 官方复查（2026-12-03）

- ISD LTR 指引的 `Eligibility`、`Conditions`、`Which stamps count` 和家属 FAQ 按合格登记起止日核对，Conditions 说明缺少护照盖章或有效 IRP 的期间不计。申请表 p1 要求现有居留许可，§§2.1–2.2（pp4–5）填写合格登记起止日，§6（p12）列材料。两处均未说明可凭原卡合法等候的区间，是否视为有效 IRP 期间。网页及表格通过官方索引文本与在库原件交叉核对。 [ISD LTR 指引](https://www.irishimmigration.ie/my-situation-has-changed-since-i-arrived-in-ireland/long-term-residency/) · [ISD LTR 申请表](https://www.irishimmigration.ie/wp-content/uploads/2023/07/Long-Term-Residency-Application-Form.pdf)
- 司法部 2022-05-27 声明（SRC-567）、ISD 续签页与雇主通知、2026-07-13 临时通知，以及 ISD 2023-02 COVID FAQ Q25、Q103，分别说明续签收件、合法工作／留境、临时措施或入籍计时。回执与获批后的注册确认分开，均未给出新一段合格 LTR 登记的起止日期。 [司法部声明](https://www.gov.ie/en/department-of-justice-home-affairs-and-migration/press-releases/statement-from-the-minister-for-justice-on-the-arrangements-for-the-renewal-and-registration-of-immigration-permissions-post-31-may-2022/) · [ISD 续签页](https://www.irishimmigration.ie/registering-your-immigration-permission/how-to-renew-your-current-permission/renewing-your-registration-permission-if-you-live-in-the-republic-of-ireland/) · [雇主通知](https://www.irishimmigration.ie/notice-to-employers-regarding-employees-awaiting-renewal-of-their-irp-card/) · [临时通知](https://www.irishimmigration.ie/pl/minster-announces-interim-notice-to-employers-regarding-renewal-of-registration/) · [ISD 2023-02 FAQ](https://www.irishimmigration.ie/wp-content/uploads/2023/03/Impact-of-COVID-19-on-Immigration-and-International-Protection-FAQs-February-2023.pdf)
- Oireachtas 以 `renewal pending`、`receipt`、`reckonable residence`、`Long Term Residency` 检索，并核对 2026-10-01 至复核日公开可取的 Dáil 书面答复 XML。SRC-732 的 2026-11-04 PQs 96–97 para 2601、2026-11-10 PQ 702 para 6839 确认及时申请的雇员可限期凭原卡留境，没有讨论 LTR。SRC-684 2022-03-08 PQ 455 paras 5326–5329 的明确计时答复仅涉及 COVID 自动延期。故仅凭回执的等待期若决定 C01／C07 门槛，继续 `UNKNOWN`。 [PQ 455](https://data.oireachtas.ie/akn/ie/debateRecord/dail/2022-03-08/writtens/mul@/dbsect_422.xml) · [PQs 96–97](https://data.oireachtas.ie/akn/ie/debateRecord/dail/2026-11-04/writtens/mul@/dbsect_114.xml) · [PQ 702](https://data.oireachtas.ie/akn/ie/debateRecord/dail/2026-11-10/writtens/mul@/dbsect_524.xml)


第三轮审核保留的接口风险见 [任务 89 报告](tasks/reports/89-ie-rules.md)。成年前后依亲升级的路径状态见 PD-329。爱尔兰页面仍使用时间评估入口，英国政策页遍历共用来源表而列出本任务的 28 个爱尔兰来源，留待页面接线时处理。

## 葡萄牙完整版（第 20 阶段，任务 92）

沿用 PD-140–149。SRC-481 FAQ 24 和 SRC-472 DR 9/2018 art. 2 补足 PD-148、PD-149 的原文归档。

| ID | 事项与官方现有依据 | 产品暂行输出 | 等待依据 |
|---|---|---|---|
| PD-380 | 新入籍语言／文化／历史／象征和公民知识的证书、CEFR、考试合并或分开、分数、等效旧证、特殊适配、考试费。SRC-120 art. 6(1)(c)–(d)、(10)；SRC-127 2026-10-29 公报第 2 项。旧制语言推定另需核对出生地与国籍（SRC-470 RNP art. 25(9)，公报 p42）。 | 仅已认可的新制证明才作为相应条件证据。旧考试依旧版登记。旧制仅缺出生地且可能适用推定时输出 `UNKNOWN`。 | 已刊国籍条例、细则、主管机关考试指南及证明推定所需的个案事实。 |
| PD-381 | 新庄严声明的格式、时点、签署、代理和线上办理；新增生物识别的启动。SRC-120 art. 6(1)(e)；SRC-127 2026-10-29 公报第 2 项。 | 愿声明与已完成声明分别问，未正式核验先 `UNKNOWN`。 | IRN 表格或新条例。 |
| PD-382 | 新旧刑事裁判映射、延期执行或消除记录、多个刑期如何处置；新法检察院可反驳推定在 art. 3 路线中的移用及外国证明例外。SRC-120 art. 3(4)、6(1)(f)、(11)、(14)–(16)；SRC-121 art. 6。 | 仅运算明定刑期边界及已知终局结论；境外定性和可反驳事项留 `UNKNOWN`。 | 新条例、检察机关／法院公开口径或个人正式决定。 |
| PD-383 | 新入籍生计金额、计算期间、资产或家属担保、福利、扣除方式。SRC-120 art. 6(1)(i)；SRC-127 公报第 2 项。 | 记录来源和证明，资格 `UNKNOWN`。 | 已刊国籍条例、实施指南。 |
| PD-384 | 无国籍资格依据、未成年代表手续和各证明获取，新旧过渡期间的程序性费用。SRC-120 art. 6(3)、(12)；SRC-470 RNP arts. 6、18、44。 | 经确认的专门自然化申请显示免程序费；国籍未知与无国籍分别处理。 | IRN 新流程、官方认定文件、RERN 后续更新。 |
| PD-385 | Portaria 1563/2007 的社保净额、岛屿基数、月数和非标准家庭／担保、不同许可收入证据。SRC-473 arts. 2、5、7–9、11；SRC-475；SRC-481 FAQ 12。 | 显示适用法律明说的因子和有明示的覆盖月数。个体扣缴、保人转移、自由提款资产及给付类型未核实 `UNKNOWN`；不把工作工资和稳定资源画成同一个字段。 | AIMA 明确基数、扣缴、可接受担保和按许可目的的统一计算。 |
| PD-386 | 住房非标准证明、无房东申明、亲友提供地址或临时住宿的可接受性。SRC-471 arts. 63、64、74；SRC-126 AIMA 清单。 | 收集占用方式及现有证据，未见官方接受给 `UNKNOWN`。 | AIMA 替代材料规则或认可决定。 |
| PD-387 | B、C 葡语等效证、C “quando aplicável”具体豁免，B 国外证书在 C 是否可用。SRC-123 arts. 80(1)(e)、126(1)(e)；SRC-126 B／C 清单。 | 已列有效证据可过，特殊申请另列举证待确认。 | AIMA 2026 指引或书面确认。 |
| PD-388 | B／E 缓刑、外国刑期、最近居住期及刑期累计和 art. 81(3) 一般拒绝的交互。SRC-123 arts. 78(2)(d)、80(1)(b)；SRC-491 art. 2。 | 单列刑期与国家数据库拒绝项；两条适用结果不同时 `UNKNOWN`，保留明确法定门槛。 | AIMA 法条适用口径、判决或原案决定。 |
| PD-389 | Blue Card 的多成员国连续期、高教期折半与各许可等价；申请前葡萄牙居留证据、家属特别规则。SRC-491 art. 2 改 art. 121-I；SRC-123 arts. 125–126。 | 显示确定的特别期限，混合段需要确认时禁止按五年全计，也不把仅在另一国持卡视为葡萄牙卡。 | AIMA 或成员国机关的期限及跨境证明说明。 |
| PD-390 | C、D 可接受的 SNS 覆盖证明、保单承保、是否覆盖全家和跨境保单。SRC-123 art. 126(1)(c)；SRC-471 art. 74(1)(d)；SRC-126、SRC-481。 | 录入保障起止及证明。仅有编号或保单说明不清给 `UNKNOWN`。 | AIMA／SNS 对材料的解释或收件决定。 |
| PD-391 | ARI 有效申根签证与合法免签、首次入境的定义及 90 天触发动作。SRC-123 art. 90-A(1)(b)–(c)；SRC-126 ARI。 | 显示法律和办件口径，免签及多次入境起点待确认。 | AIMA 对免签及起止事件的明确说明。 |
| PD-392 | ARI 外国刑事证明原籍及长期居住国范围，材料时效的递件／DUC 起点，家属首办的团聚渠道和资格及续期的停留、年龄、受扶养证据。SRC-123 Lei 18/2022 附件 art. 103(1)、(3)（p81）、Lei 61/2025 art. 2 修订 arts. 98–99、103(2)（pp4–6）；SRC-126 ARI `Reagrupamento Familiar`；SRC-481 FAQ 11、23–25。 | 依境内或境外渠道核对团聚递交资格。渠道无法判定、首次主案待批、仅有历史获批记录而当前许可有效性未知，或资料欠缺时输出 `UNKNOWN`。已知主案获批后许可失效，或主案被拒且无有效许可时为 `NOT_MET`。 | 确认家属递交渠道、主案决定与当前许可状态，或取得 AIMA 阶段清单及个案认可材料。 |
| PD-393 | ARI 低密度统计期／地理单位；企业岗位维持的 3 年起点、职位属性、换工及资金转移的经济实质。SRC-123 Lei 56/2023 art. 44；SRC-471 arts. 65-A、65-D/E；SRC-490。 | 未确认折减以原门槛展示情景，岗位及其地域资格 `UNKNOWN`。 | 投资相关主管部门的书面认定。 |
| PD-394 | 旧 ARI 转创业居留的已废止交叉引用、获发投资类永久许可后何时可出售以及换项目。SRC-123 Lei 56/2023 arts. 42–43；SRC-471 art. 5(5)–(8)；SRC-486 art. 3；SRC-471 art. 65-K；SRC-481 FAQ 26–29。 | 旧路径、改投或出售后按主管机关的具体批件和有效许可判定；不从最短持有期推导。 | 歧义修法、AIMA 明确口径或个案批复。 |
| PD-395 | 普通临时居留各子类的目的维持、跨用途变更、旧许可和担保方式。SRC-123 art. 78；SRC-471 art. 63；SRC-473 arts. 5、7、12。 | 请求法律类别及其特定证据。只满足通用项时，该子类资格仍待确认。 | 相应许可法条及 AIMA 现行续期资料。 |
| PD-396 | 自由流动权的提前取得证据、无卡证明、Andorra 单独适用法源、派生居留权起点及家属合资格居留重叠的证明和普通缺席的月／天换算。其他亲属依 art. 3(2)–(3) 需个案审查。第三国家属永久权在连续离境超过两年且未超过 30 个月时，art. 10(5) 与 art. 17(4) 的效果不同。SRC-478 arts. 3、8–13、17(4)、21（缺席见 pp5719、5721）；SRC-484 永久证书与家属卡材料段；SRC-493 §§36–38、47；SRC-494 §§2.2.2.1、2.2.2.3–2.2.2.4、9.2。 | 除获认可的必要兵役外，先按居留周年累计离境。需要例外时，核对一次正当离境能否适用豁免。其他亲属缺个案准许、派生起点或受扶养事实不足以确定家属资格、合资格居留重叠未确认、同一居留年度的普通缺席累计取决于月／天换算或豁免资格时，相关检查输出 `UNKNOWN`。第三国家属触及取得后缺席重叠期时，维持条件输出 `UNKNOWN`。 | AIMA 对个案的证据认定、art. 10(5)／17(4) 的适用，以及提前取得、安道尔和认定期间的说明。 |
| PD-397 | 自由流动阶段资源参考点、各原籍国医保互惠，以及退休、永久失能停工和转至另一成员国工作时的资格证据。SRC-478 arts. 2(f)、7、10(4)、11(1)–(6)（pp5719–5720）；SRC-494 §9.2（pp45–46）；SRC-495 §§38–39、44。 | 资源与保障按填报证据处理。提前取得按退休日、永久失能停工日或在另一成员国开始工作日，核对当时适用的工作、居留年限及连续性。依 art. 11(4) 核对伴侣豁免，依 art. 11(6) 核对永久失能的工伤或职业病待遇豁免。离境换算及例外证据沿用 PD-396。触发日、视同就业和跨境计入期是否合资格、或其他必要证据不足且无法确认资格时输出 `UNKNOWN`。 | 对应年度适用社会福利和退休依据、医保互惠及主管机关对提前取得证据的认定。 |
| PD-398 | 自由流动费表正好 25 岁的字面空档、各 AIMA 现场与数字渠道落栏、CPLP 相关具体豁免及 ARI 永居收费组合。SRC-476 III、VI、XIV 及豁免段，SRC-479 art. 2。 | 按费目展示两栏；不能确认实际渠道／配套费或豁免时以 DUC 为准，金额 `UNKNOWN`。 | 费表勘误、新费表、AIMA 渠道收费及豁免说明。 |
| PD-399 | 伴侣后取得葡籍时关系年限起点、跨国婚姻登记或事实伴侣法院认可和新法对实际联系、异议的证明。SRC-120 arts. 3、9–10；SRC-470 arts. 14、56；SRC-483。 | 问伴侣取得国籍日期、法院和婚姻来源、共同子女，边界或未公开程序 `UNKNOWN`。 | 新国籍条例、IRN 或葡萄牙司法解释。 |
| PD-433 | 临时居留续期待决期间的身份与 art. 80 的持有期限：art. 78 n.º 7 规定续期申请回执在 60 天内与居留证件效力相同、可续；AIMA 说明把卡到期后 6 个月居留权的期限限于尚未申请续期的人。回执是否一直续展到作出决定、待决期间是否算 art. 80 n.º 1 a) 的“持临时居留许可”，原文未写。SRC-123 Lei 23/2007 art. 78 n.º 7（Lei 18/2022 重新公布 p67）；SRC-126 Esclarecimento: Direito de Residência。 | 引擎不读续期回执，永久居留仍按卡面日期评估（卡到期后 6 个月内按 PD-145 为 `UNKNOWN`，之后不满足）。葡萄牙人生模拟（任务 112）：按时递交续期后只记递交与缴费，不写新到期日、不预设获批；待决期间不因卡到期结束；只剩持有期限与生计待确认时开放永久居留递交，写明由 AIMA 核对。 | AIMA 对待决期间回执续展与 art. 80 年限计算的说明。 |
| PD-440 | 无国籍入籍路径（国籍法 art. 6(3)）与 Lei 47/2026 认定程序的衔接：Lei 47/2026 自 2026-09-01 起设无国籍身份认定程序（AIMA 主管，art. 3；由主管移民事务的政府成员决定，可授权 AIMA 理事会，art. 13(1)；art. 21 施行），没有修改国籍法，也没写此前在境外、经联合国难民署或其他方式取得的认定能否在入籍时替代；程序期间的 6 个月临时许可（art. 9(1)(a)，p3）与认定后的 2 年临时许可（art. 17(1)，p6）是否算国籍法 art. 15 的合法居留，也未写。SRC-545 arts. 3–4（p1）、9（p3）、13（p5）、17（p6）、21（p7）；SRC-120 art. 6(3)、(12)、15。 | 按入籍递交日（未递交按模拟日）：早于 2026-09-01 沿用原口径，已获正式认定即满足；2026-09-01 起只有按 Lei 47/2026 程序取得的认定（部长决定或获授权的 AIMA 理事会决定）才满足，依据是其他方式、或没答依据的输出 `UNKNOWN`，未获认定（含程序进行中）不满足。免费只在满足时显示 EUR 0。许可期间照问卷所填计时，不另判断上述两类临时许可。 | 新国籍条例、IRN 或 AIMA 对认定证明与许可计入的说明。 |
| PD-441 | 家庭团聚许可续期的条件（Lei 61/2025 修订的 art. 101）：第 1 款 (a) 的住房须自有或租赁、按同地区可比家庭的通常标准并符合安全卫生规定，标准由部长令（portaria）界定，未找到已公布的部长令，由谁认定也未写；融入措施（葡语、宪法原则价值培训，未成年人义务教育）由 decreto regulamentar 规定（第 3 款），未找到已公布的条例；第 4 款另列的语言与宪法价值认识没有标准；“不计社会救助”没有定义可计与不可计的给付；art. 8 写“施行后开始的程序”，当天是否算在内未写；ARI 家属持家庭团聚许可（art. 98），条文未把他们排除；第 2 款规定第 1 款不适用于难民的家庭团聚。SRC-688 art. 101(2)（p81）、SRC-689 Lei 61/2025 arts. 2、8–9（pp5、9）。 | 普通续期递交日（未递交按模拟日）在 2025-10-23 及以后、选“家庭团聚”时加 `PT-E06-FAMILY-HOUSING` 与 `PT-E06-FAMILY`。普通续期始终按 SRC-123 art. 78(2)(b)（PDF p66）和 SRC-471 art. 63(1)(c)（PDF p22）另核对一般住房及证明（`PT-E03`）。ARI 续期也始终核对一般住房（`PT-D02-HOUSING`），依据为 SRC-123 art. 78(2)(b)、SRC-481 FAQ 23 及 SRC-476 III.3(a)（PDF p2，列明 ARI 家属续期适用 art. 78）。ARI 家属续期在模拟日 2025-10-23 及以后询问是否在施行前递交：答「否」时另加 `PT-D08-FAMILY-HOUSING` 与 `PT-D08-FAMILY`，未答时这两项为 `UNKNOWN`，答「是」时沿用原条件。第 101 条的住房标准以“葡萄牙住房”一题的证明为前提：证明为“没有”或标准不符合时不满足，有证明且标准符合才满足，其余 `UNKNOWN`。AIMA 已认可原因不可归责于家属（n.º 4 例外）时两项 art. 101 检查都满足，普通及 ARI 家属续期的一般住房仍按实际证据判断；否则融入措施须已完成或经 n.º 5 人道豁免（只免措施），语言与宪法价值认识须已获认可，生计须不计社会救助仍足够，任一为否不满足，未答 `UNKNOWN`。按适用评估日确认属于葡萄牙认可的难民家庭团聚时，第 1 款的住房标准及不计救助的生计按第 2 款豁免，继续核对融入措施及语言和宪法价值认识。第 2 款的认定与证据日期见 PD-560。更早开始的程序沿用原条件。 | 住房部长令、融入措施的 decreto regulamentar 与 AIMA 续期材料说明。 |
| PD-442 | DL 85-B/2025 的续期缴费凭证：art. 2(1) 列出 2020-02-22 至 2025-06-30 届满的许可，接受至 2025-10-15；art. 2(2) 写此后凭 AIMA 签发的续期缴费凭证接受、自签发起 180 天有效，没有重述到期区间，也没写这份凭证与 art. 78(7) 的续期回执是否同一文件。区间之外的卡持缴费凭证时效力如何，现有原文不足以判断；是否再有延长或废止也未核到。SRC-546 arts. 2–3（p2）；SRC-123 art. 78(7)（p67）。 | 续期回执签发日只按 art. 78(7) 的 60 天核对。缴费凭证另设一题，由 `PT-E01-PAYMENT-PROOF` 判断：区间内到期的卡在模拟日 2025-07-01 至 2025-10-15（含）满足；此后凭证签发起 180 天内满足，超出不满足，未填为 `UNKNOWN`。区间之外的卡填了缴费凭证时为 `UNKNOWN`。填了回执正式延长日的仍以延长日为准。 | AIMA 续期程序说明或公报后续修订。 |
| PD-560 | 难民家庭团聚续期的豁免证据。SRC-688 art. 98(3)（PDF p79）、art. 101(2)（PDF p81，印刷 p82）及 SRC-689 art. 2（pp4–5）限定于依庇护法获认可的难民家庭团聚，未列续期核查身份的材料或日期，也未规定递交后身份变化时以哪个时点为准。SRC-690 Lei 27/2008 arts. 2(1)(b)、(i)–(j)、68(1)（pp1–2、10，难民身份完整定义见附录物理 p14）区分难民和辅助保护，并将团聚条件交由外国人法规定。SRC-691 art. 6（p21）维持该区分。 | 模拟采用的参考日期为普通续期递交日（未录入则按模拟日）及确认适用新版条件的 ARI 家属续期模拟日。证据日期变化保留原答，缺答或缺该日期的证据时豁免待确认。若住房或生计本身已满足，仍可判满足。仅持辅助保护本身不触发第 2 款豁免。结果页说明模拟参考日期与 AIMA 实际核查时点的区别。 | AIMA 对续期的材料与身份核查时点说明，以及只有辅助保护时如有适用的其他个案依据。 |

| PD-584 | ARI 另行改革后一栏的刊登状态。截至 2026-12-03 本次复核，未在 Diário da República 查到另行改革的刊登文本。Lei 56/2023 arts. 42–44、55（SRC-123）和 Decreto Regulamentar 1/2024 art. 2、art. 5(5)–(8)（SRC-471）已刊登，已用于现行栏的新申请及旧案过渡。检索入口及对照见下文。 | 保留日期驱动的现行栏。另行改革的条件和生效日待确认，暂不生成改革后一栏。 | Diário da República 正式刊登的法令、过渡条款及生效依据。 |

### PD-560 官方复查（2026-12-03）

- Lei 23/2007 公报合并文本 arts. 78、98、101、103、107 核对一般续期、难民团聚权、豁免、团聚首办和家属许可。Art. 101(2)、(4) 未指定续期递交后担保人身份变化的核查时点。Decreto Regulamentar 84/2007 的现行修订见 SRC-471 DR 1/2024 art. 2 下 arts. 63（PDF p22）、65-E（p25）、67（p26），分别为一般续期、ARI 续期与团聚申请文件，也未单列 art. 101(2) 续期的难民身份凭证。 [外国人法合并文本](https://diariodarepublica.pt/dr/legislacao-consolidada/lei/2007-67564445) · [art. 101](https://diariodarepublica.pt/dr/legislacao-consolidada/lei/2007-67564445-946245949) · [DR 84/2007](https://diariodarepublica.pt/dr/detalhe/decreto-regulamentar/84-2007-629434) · [DR 1/2024](https://files.diariodarepublica.pt/1s/2024/01/01200/0000600050.pdf)
- Lei 27/2008 的保护终止原因和救济见 SRC-691 art. 6 对 art. 41（物理 pp38–39）与 art. 44（物理 p39）的修订。决定效力见 SRC-690 附件 art. 42（物理 p25），其中 art. 42(2) 指回普通外国人法。Lei 62/2026 art. 10（物理 p51）的过渡限于 Lei 27/2008 下的申请和程序。保护居留许可见 SRC-691 art. 6 对 art. 67（物理 pp43–44）的修订，家庭团聚见 SRC-690 附件 art. 68（物理 p30）。保护居留许可的规则未指定外国人法下团聚续期应锁定递交日、决定日或其他日期。SRC-731 Despacho 10322/2025 n.º 2(a)(iv)–(v)、(vii) 仅分配相关决定权限。 [庇护法合并文本](https://diariodarepublica.pt/dr/legislacao-consolidada/lei/2008-74902145) · [保护终止章](https://diariodarepublica.pt/dr/legislacao-consolidada/lei/2008-74902145-74902876) · [授权令](https://files.diariodarepublica.pt/2s/2025/09/167000000/0002100023.pdf)
- AIMA 表格目录、Modelo 1 p1、国际保护 FAQ Q13 p10、Q14 pp11–12（团聚 Q14(a) p12）、Q15 p13、Q16 p14（PDF 物理页）、家庭团聚联系表和条例 FAQ（SRC-730 及下列入口）说明通用表格、保护许可与团聚渠道。未见专用于续期豁免的担保人凭证清单或身份变化核查日。结果继续用已有模拟参考日，只有该日缺证且影响住房或生计时保留 `UNKNOWN`。 [表格目录](https://aima.gov.pt/pt/impressos-e-minutas) · [Modelo 1](https://aima.gov.pt/media/pages/documents/22249a7763-1752595470/modelo-1.pdf) · [国际保护 FAQ](https://aima.gov.pt/media/pages/documents/65bdef72e3-1738778874/pi_portugues.pdf#page=12) · [团聚联系表](https://aima.gov.pt/pt/noticias/formulario-de-contacto-reagrupamento-familiar) · [条例 FAQ](https://aima.gov.pt/pt/decreto-regulamentar-da-lei-de-estrangeiros-alteracoes/perguntas-frequentes)

### PD-584 官方复查（2026-12-03）

- 以 `autorização de residência para atividade de investimento`、`ARI`、`vistos gold`、`90.º-A` 和 `Decreto Regulamentar 84/2007` 查公报索引、现行法 arts. 3、90-A、法律修改索引及公报一期目录。现行第 90-A 条列原有申请与续期框架。能直接取回的最新一期第一系列目录为 2026-12-02 n.º 233，其目录没有新 ARI 法令。公报搜索和修改页的直连返回校验页，结论以可查的官方索引、条文和 PDF 为限。 [公报检索](https://diariodarepublica.pt/dr/pesquisa) · [art. 3 所在章](https://diariodarepublica.pt/dr/legislacao-consolidada/lei/2007-67564445-67557037) · [art. 90-A](https://diariodarepublica.pt/dr/legislacao-consolidada/lei/2007-67564445-200304180) · [条例修改索引](https://diariodarepublica.pt/dr/analise-juridica/modificacoes/decreto-regulamentar/84-2007-629434) · [n.º 233 公报](https://files.diariodarepublica.pt/gratuitos/1s/2026/12/23300.pdf)
- AIMA 的 art. 90-A 页面和 FAQ 仍列现行方式及续期。议会 Projeto de Lei 68/XVII/1.ª 的取消 ARI 提案已被否决（2025-07-04 DAR I n.º 9 p97）。已刊 Lei 56/2023 与 DR 1/2024 是现有方案及过渡的依据。 [AIMA ARI](https://aima.gov.pt/pt/viver/autorizacao-de-residencia-para-investimento-art-90-o-a) · [AIMA ARI FAQ](https://aima.gov.pt/pt/a-aima/perguntas-frequentes-faqs/autorizacao-de-residencia-para-investimento-ari) · [Lei 56/2023](https://diariodarepublica.pt/dr/detalhe/lei/56-2023-222477692) · [DR 1/2024](https://diariodarepublica.pt/dr/detalhe/decreto-regulamentar/1-2024-837022979) · [议会表决](https://debates.parlamento.pt/catalogo/r3/dar/01/17/01/009/2025-07-04/97)


## 新西兰完整版（第 20 阶段，任务 84）

下表采用 2026-11-23 的档案。各项均无官方确定的解决日期。欠缺个人资料只需补答，机关个案决定以书面结果为准。预估费用、获批后的义务和购房资格分别标明适用阶段。

| 编号 | 条文与尚待明确的事项 | 引擎处理 |
|---|---|---|
| PD-220 | R2.1(b)、R2.1.10–35、R2.1.45–50、R2.40、R2.40.1、RV1.10（SRC-230），E4.1（含 E4.1.15）、E4.50、BD3.1（SRC-251）。须核对所在地及失效日、实际递交时应缴费是否已付或已作认可安排、每名随行人的关系和适用依赖资料、未满 16 岁随行子女的迁居权或同意证明、每份证书的类型及日期。 | 漏答适用事实为 UNKNOWN。空名单仅确认无人随行。普通居民类别递交须另答是否漏列已持有或正在申请关系类临时签证的伴侣或受抚养子女（SRC-230 R2.40(d)、条例第 20(2A) 条）。明确漏列为 NOT_MET，未答为 UNKNOWN。明确未支付应缴费、关系不符或未满足适用年龄或依赖条件为 NOT_MET。 居民类递交逐人核对所在地、现持签证和法定限制（SRC-071 s71(1)(a)–(c)、(3A)–(5)，SRC-230 RA5(a)–(b)、R2.40.2）。境外为赴新定居递交可无新西兰签证。境内需有合资格的临时签证或居民签证，并核清 s150。持 Interim、Limited、Transit Visa、负有驱逐责任或曾按 s75A 被取消居民签证，普通递交为 NOT_MET。管制区的 RV4 单人申请还须确认适用免签。影响结果的签证类别、所在地、法定限制或免签资格未核清时为 UNKNOWN。境内递交绿名单 Tier 2、护理或运输行业转居留时，签证只填“其他”或漏填，共用递交资格与行业持签条件均为 UNKNOWN（SRC-237 SR5.5(b)(i)，SRC-238 SR6.5(b)(i)、SR7.5(b)(i)）。 |
| PD-221 | RV3.15 未明确将 Active Investor Plus 纳入旧投资类别的旅行延期。RV3.20、RV4.1–20 的特别期限、历史资格和例外须有证据（SRC-230）。 | 遇适用范围或获准期限不明时保留 UNKNOWN；失效后的获签依再次申请结果。未选择要办理的旅行事项（首次入境、RV3 变更或 RV4 再次申请）时 `NZ-TRAVEL` 为 UNKNOWN（`NZ-P1-ACTION`），首次居民入境已明确未满足的仍为 NOT_MET。 |
| PD-222 | RV1.20、RV2.5.20、RV2.10（SRC-072）、RV1.25（SRC-230）、IRD 税务居民证明（SRC-247）。生活基地的随行家属条文没有单身例示，独立申请、投资条件解除及税务证据均与个案有关。 | 明确原申请无随行者时按空名单处理；家庭情况、税务证明、投资条件或独立申请资格未明时保留 UNKNOWN。同表伴侣与每名子女按本人原申请角色评估。独立获签者须核对本人记录；确认属于 RV1.20(a)(ii) 的投资者子女按随同者评估。候选递交日重查全家纳入资格及每人的永居条件。原申请角色、适用依赖或共同递交日未能确认时保留 UNKNOWN、日期留空；届时已有子女超龄或已过失效宽限则为 NOT_MET。 获签与离境同日时，须核实获签时所在地或实际首次凭居民签获准入境的日期。先离境再获签从实际首入日起算。仅有日历日期无法辨明先后时，首入条件为 UNKNOWN，永居预测日期留空（SRC-072 R5.66.5(b)、RV2.5(b)）。当前位置在境外或未填时，仅凭获签前曾抵新和一张空的已返程行程表，无法排除获签时已在境外。返新与获签同日且顺序未明时，可填实际首次凭该居民签获准入境的日期确认首入。缺少决定性资料时首入为 UNKNOWN，初始旅行路径不给最早日期。确认错过首入期限时，多次往返条件从未生效，即使后来凭其他签证抵新也为 NOT_MET（SRC-072 R5.66.1(a)、(c)，R5.66.5(b)–(c)）。 |
| PD-223 | Citizenship Act s8–9A（SRC-070、SRC-231 的能力、品格、在境、语言与意图章节）、DIA 儿童与品格说明（SRC-232）。批准日跨年龄档、近期违章或家暴、英语沟通能力、特殊在境及困难豁免均无统一分数或等待期。 | 按批准日核实年龄；待裁量、缺乏适用的警方证明、能力或跨龄资料时保留 UNKNOWN。 |
| PD-224 | DIA Citizenship test（SRC-232）、DIA 收费 CRIS（SRC-234）。拟于 2027 年底引入考试，正式开始日、收费、部分年龄边界、考点和学习资料有待最终公告。 | 模拟进入档案约定的监测期时标出 UNKNOWN；监测期起点仅用于提示。 |
| PD-225 | MBIE Stage 2 CRIS Annex 6 是历史提案（SRC-233）。INZ 1028《Fees Guide》2026 年 5 月版 pp1、3（SRC-249）分列申请费及移民征费。按 Band A/C 且无豁免合计，AIP 为 NZ$27,470，BI 工签为 NZ$12,380，BI 居民签为 NZ$14,890。Band B、豁免及汇率可改变实付金额。入籍费用另见 DIA（SRC-234）。 | 预算单列。依实际费区、国籍、适用豁免及递交时的费表核对。应缴费的实付或认可付款安排由递交条件核对。 |
| PD-226 | SR3.10.5、附录 21–23（SRC-236），SR5.15.1、附录 13（SRC-237），SR6.15、SR7.15（SRC-238）。工资修订日、护理协议未来调整、职业表变动、职业逐项资质、旧制邀请及历史期间的工资证明需核实。 | 使用适用日期和相应表格，按档案基准推算未来时声明假设。旧制或缺少适用证据时保留 UNKNOWN。 |
| PD-227 | F2.15.1 采用 2026-09-25 版，成年前的证据依该版处理（SRC-242）。父母 EOI 流程采用 2026-10-27 版 F4.5（SRC-243）。F2.30.1、F2.40、F4.25、F4.35 另有分居、此前遗漏、英语及担保收入期末规则。 | 此规则集以 2026-11-23 为基准，更早模拟日仍使用上述两版，不能据此判断当时的历史资格。分居或证据待认可、EOI 待邀请及收入资料不足时为 UNKNOWN。 |
| PD-228 | BN6.5、BN8、BN9（SRC-244），BD2、BI2、BI4（SRC-245）。外汇管制地资金跨境安排须由 INZ 核实；档案缺 BD2.5、BD2.10、BD9 中的完整行业、目标企业准入和清偿力细则。 | 未确认的合法转汇、投资分类、目标企业准入、资产和持续经营资料保留 UNKNOWN。新获批与投资期检查分开。 |
| PD-229 | RW5、RW7.5(h)、RW7.10（SRC-246）。旧法引文与现行福利项目的对应关系、特定资助或税收抵免是否构成 welfare assistance，以及部分背景英语、担保资格由机关认定。 | 已知违反条文按实际情况判断；仅报税收抵免、给付性质不明或证明待决定时保留 UNKNOWN。 |
| PD-230 | A4.10、A4.20(b)(ii)、(f)、A4.60(a)–(d)、A4.70（SRC-239），R5.96（SRC-242）。普通 F2 申请使用限定体检表，R5.96 情形使用普通表。签证官可决定采纳普通表上相当于限定表的内容。强制医疗豁免取决于其余 F2 条件。 | 对应表型或旧表复用所需资料漏答为 UNKNOWN。只提交普通表不能自动满足限定表要求。已转交签证官决定时为 UNKNOWN。尚无已批豁免、其余 F2 条件待核或不满足时，医疗豁免条件保留 UNKNOWN。 |
| PD-231 | A5.20、A5.25、A5.30、A5.35、R5.100（SRC-240）。安全审查触发标准与周期未公开，品格豁免、制裁和未决案件须分别确认。 | 未决的许可、豁免或调查为 UNKNOWN。以每位家庭成员申报的、可依法披露的记录核对。 |
| PD-232 | SR2.10.1、SR2.10.10（SRC-241）、F4.25（SRC-243）、RW5.1（SRC-246）。官员可要求背景免考者另交考试成绩；非标准背景证明的认可没有统一门槛。 | 已有明确补考要求时按该要求处理。未经认可或资料不足的证明为 UNKNOWN。 |
| PD-233 | 财政部政策分析（SRC-248）后的修法于 2026-03-06 生效。LINZ 2026-03-26 版投资者购房指引 pp1–2（SRC-250）列明 AIP、Investor 1/2 及由其取得 PRV 者可就一处符合条件的住宅申请许可。详细指引要求合资格购买价或购买加建造成本超过 NZ$5,000,000。 | 成交前须取得 LINZ 许可。标的、金额及个人许可须个案核实，购房提示不参与 AIP 居民签资格或日期。 |
| PD-234 | SRC-252 R5.125(a)–(c) 自 2026-11-12 生效。须核对任一申请人的亲生或收养受抚养子女是否在新西兰非法居留，包括未随行者。未满 16 岁时，须证明申请人无权将子女迁出监护或探视权授予国，未授予这些权利时核对居住国。 | 子女资料待核且影响结论时为 UNKNOWN；空名单确认所有申请人都没有此类子女。RV2、RV4 获豁免。R5.125(c)(iii) 适用于 R2.40.2 规定的管制区居民签申请，澳籍或澳永居人士的到埠居民签见 SRC-252 R5.30.1。所选常规居民类别仍须检查这些子女。Tier 1 依 SRC-237 SR4.5(c) 使用指定在线表格，申报在管制区递交该类别时，递交条件为 NOT_MET。 |
| PD-470 | SRC-231 p8 写获发新西兰居民签证（"have been issued a New Zealand resident visa"）的澳大利亚永久居民明确符合 Citizenship Act s8(2)(a)；INZ Australian Resident Visa 页面（SRC-575）写每次离开新西兰居民签证即失效，可申请变更旅行条件。人在境外、到埠签证已随离境失效时，DIA 是否仍按"曾获发"认定其有无限期居留权，原文没有写明。 | 按某一天判断（当前、预测与对比页改日期都一样）：该日在已填境外行程内、或位置无法从行程推断的澳大利亚永久居民，没有永久居民签证、也没有确认仍有居留依据（如已变更旅行条件）时，`NZ-P3-1-STATUS` 为 UNKNOWN；该日在新西兰或确认有居留依据时为满足；首次到埠获签之前为不满足。澳大利亚公民按 p8 直接满足。 |

## 希腊完整版（第 20 阶段，任务 88）

下列条目涵盖调研档案的 23 个待定点。括号内为原档案编号；同一部令或同一计算所涉问题合并登记。个人尚未作答时，结果提示需要哪项资料；仅在规则或个案认定本身未明时引用 PD。

| ID | 事项与法源定位 | 在完整版中的处理 |
|---|---|---|
| PD-300 | 护照覆盖至预计离境后多久、长期居留如何确定离境基准，以及客观无护照认定（01）。SRC-086 第 8(a)、172 条，SRC-356 第 2(a) 条。 | 有法定基准日时核算三个月。基准不清、委员会认定待批时待确认。常规移民法典路径的模拟日早于 2024-03-31 时，历史版本须另行核实（SRC-086，ν. 5079/2023 第 97(3) 条）。 |
| PD-301 | 境外犯罪对应的希腊罪名、长期居民或家属的现实威胁、国家安全个案意见（02）。SRC-086 第 8(c)、147 条，SRC-087 第 93Α(3) 条，SRC-350 第 21 条，SRC-089 国籍法典第 5、5Β 条。 | 有终审裁决时按适用标准分流。境外罪名尚未对应、威胁和比例判断尚待决定时为 UNKNOWN。 |
| PD-302 | 有关传染病的细则（03）。SRC-086 第 8(d)、31(1)(στ)、88(1)(β)、176(11) 条，SRC-366 条件 5、SRC-367 条件 7、SRC-368 条件 11、SRC-376 条件 5。 | Β.5、Ε.1、Ε.4 与 Ο.1 首签均核对公共卫生，包括持有效居留许可在境内申请。可能的公共卫生风险须由主管机关认定，待认定时为 UNKNOWN。 |
| PD-303 | 私保标准的后续部令及工作许可公保断档的不可抗力（04、05）。SRC-352 第 1 条 B–D，SRC-356 第 2(d) 条，SRC-086 第 176(10) 条。 | 按已存档保额核对私保。工作续期只有私保或尚待认可的断档证明时待确认。 |
| PD-304 | 上一纳税年度的净最低工资与四月调薪跨年度口径（06、07）。SRC-359 第 2、3 条，SRC-361、363 决定第 1 条。 | 税前工资可作充分上界，不能当成净额拒绝线。净额或适用年度可能改变结果时待确认。SRC-359 第 7(1) 条从 2024-09-17 生效，此前的历史净额标准另行核实。 |
| PD-305 | 以十二年连续居留证明融入时的学习、续期空档（08）。SRC-087 ν. 5275/2026 第 37 条。 | 按模拟日核对原第 145(2)(γ) 条或修订后的融入凭证要求。以连续居留证明融入时，如资格窗口内有离境，须核实该居留段是否仍获认可，或提供另一项充分凭证。蓝卡跨国累计适用 SRC-086 第 43(2)–(3) 条；累计离境月数未规定统一的日数换算，在换算边界输出 UNKNOWN。 |
| PD-306 | Β.5 区位与用途变更的档位认定（09）。SRC-087 ν. 5100/2024 第 64 条重述第 100(2)(a)–(c) 条，SRC-371 第 I.B 节，SRC-375 第 2 条第 2.6(ε) 项及第 3–4 条。 | 其他岛屿按普查人口确定普通档。用途变更部令已核实。现行档位取决于行政文件日期时，核对工程师报告所据的签发、更新或修订日。部令生效前递件的个案按当时适用的竣工条件处理。影响结果的区位或日期无法确定时为 UNKNOWN。 |
| PD-307 | Β.5 代付款人身份、亲属关系及付款证明（10）。SRC-086 第 100 条，SRC-087 ν. 5100/2024 第 64 条。旧旅游租约的 ΕΟΤ 知悉证明见 SRC-356 第 31 条第 2.2(ε) 项、SRC-375 第 2 条第 2.2(ε) 项和第 3–4 条。 | 需许可的付款人关系、可追查的支付方式及足额付款。2025-11-11 前递交首签，旧清单明确要求分时租约提供 ΕΟΤ 知悉证明，对综合旅游住宿长期租约未列明此项。若无法出示证明且个案属于或可能属于后者，GV-03 为 UNKNOWN。 |
| PD-308 | 限制短租对按旧制或过渡条款取得房产的溯及适用（11）。SRC-087 ν. 5100/2024 第 64 条、第 100(7Α) 条。 | SRC-371 第 I.Δ(β) 节已确认旧制及符合过渡规定的房产豁免；仅在交易能否落入豁免范围尚不清楚时待确认。原过渡交割期限由 SRC-370 第 37(1) 条延长。转租的期限和性质不明时按 SRC-371 第 I.Δ(α) 节待确认。 |
| PD-309 | 入籍考试的百分比与分数折算、残障口试旧部令与后法衔接（12、13）。SRC-089 国籍法典第 7 条，SRC-360 考试与评分条款，SRC-362 第 96 条。 | 笔试语言满分 60，国籍法典第 7(2) 条的 66% 为 39.6 分。SRC-360 决定 10802/2025 第 7(1) 款为笔试评分，第 7(2) 款列出口试 40/60。决定 21536/2026 第 8(1)–(2) 款沿用这一结构。其他门槛已达、语言在 [39.6,40) 时须核实小数分口径。按考试日选择部令；早于已登记的原件且只有原始分数时待确认。仅具口试资格仍需考试结果。 |
| PD-310 | 入籍收入年度表只到 2022 年（14）；内政部 52779/2026 通函适用范围（15）已核实。SRC-089 指南 pp3–4，SRC-353 第 1 条、SRC-354 修订第 3 项，SRC-372 pp2–6。 | 年度表不外推。通函适用于待决和新案：应综合持续合法经济活动、家庭生活资源及税保合规。个案资料相互冲突、支出差额无充分解释时仍待确认。 |
| PD-311 | 入籍经济融入残障优惠边界，部令与指南对恰好 67% 的措辞不同（16）。SRC-353 第 1 条，SRC-089 指南 pp3–4。 | 分开核对经认证的残障程度和收入；位于分歧边界时说明适用依据。 |
| PD-312 | Μ.2 连续持有确定性许可期间中的学生卡及续期空档（17），以及出生／学籍首签的连续离境。SRC-086 原第 161(2)(β) 条，SRC-087 ν. 5275/2026 第 38 条所订第 161(1)(α)、(3)(β) 条（PDF 第 40 页），SRC-356 第 58(1)(ζ) 项（PDF 第 35 页）。 | 按模拟日选择原第 161 条或修订条文。第 52(1) 条已明确从合格的积压续期申请日至新卡生效日均计入 Μ.1 和 Μ.2。其余十年资格依赖未明确期间时待确认。窗口内的离境若只有卡期佐证，须补实际合格居留的证明。普通卡到期转换适用第 161(5) 条。出生／学籍首签须提交递件前两年的旅行证件。已知一次离境截至递件日连续满两年，而证件期内的部分未满两年时，两种回溯口径会改变结论，TY-05 为 UNKNOWN。在证件期内已连续离境满两年时为 NOT_MET。 |
| PD-313 | Μ.2、Μ.3 类别重排与第 171 条缴费交叉引用（18）。SRC-086 第 171 条，SRC-087 ν. 5275/2026 第 28、38 条。 | 按对应实体类别提示费用；个案类别无法对应时请主管机关核对。 |
| PD-314 | Μ.3 取得前的连续共同居住，短暂离境容许幅度（19）。SRC-087 ν. 5275/2026 第 28 条、第 93Α(1) 条。 | 没有确认共同居住连续性的离境情形待确认。 |
| PD-315 | Ν 永久权取得、保有及卡片迟交（20）。SRC-350 第 13(1)–(3) 条（PDF 第 7 页）、原第 17(4) 条及修法 ν. 4071/2012 第 42(10)、47 条，SRC-377 第 9.1–9.3 节。 | 2012-04-11 起，旧卡到期超过一年仍未申请罚 €50，迟交本身不致丧失永久权。修法前旧条文与欧盟实体权衔接仍待确认。一次重大事由离境跨过共同合法居留五周年，全程超过十二个月而周年前的部分在限内时，条文未明确该次离境如何适用取得前上限和取得后保有规则。资格取决于该窗口时，EF-03 为 UNKNOWN。可独立证明已取得并保有权利的期间另行核对。 |
| PD-316 | 欧盟家属保留居留权时的足额资源和对最低养老金的个案参照（21）。SRC-350 第 7、11、12 条，SRC-356 第 59(2) 条。 | 只有未核定的个人金额无法证明满足要求。 |
| PD-317 | 蓝卡当年平均工资与职类减免数值（22）。SRC-086 第 31 条，SRC-364 薪资章节。 | 官方门户所给金额只适用于 2024 年；其他年度没有适用的官方数值或个案证明时待确认。SRC-358 部令第 4 条自 2024-05-02 生效，此前的雇主财力标准需另核。 |
| PD-318 | Ο.1 家庭住房适足性（23）。SRC-086 第 84(2)(a) 条，SRC-356 第 23 条。 | 核对税务登记凭证与住房是否经确认适足，缺少确认不能按人均面积推算。 |
| PD-319 | Ο.1 家属的特别程序与首签递件时点。国际保护见 SRC-086 第 83 条及 SRC-356 第 23 条。特殊就业和投资者家属随行见 SRC-086 第 60(2)、95(2) 条及 SRC-087 ν. 5275/2026 第 20、29 条。 | 已获难民身份的担保人须核对国际保护专门程序与豁免。特殊就业或投资者与家属同时首签、主许可仍待批时，随行和同日到期条款未明确各子类是否一律同步审理。第 10(11) 条另有特定投资申请人及家属境外授权递件的规定。只知担保大类和同步递件时，FT-01 为 UNKNOWN，须按个案核实具体程序。蓝卡完整申请可依 SRC-086 第 42(3) 条同步审理。SRC-376 条件 2–3、材料 1–3 面向已持蓝卡者的家属。主卡待批时，合法短停能否用于同步首签尚待确认，C-02 为 UNKNOWN。 |
| PD-445 | Β.5 旧门槛首次申请涉及多处房产：SRC-550 附件第 1、2、4 行写明不论房产数，说明 1（p4）却称现行第 100 条下各类投资均须为单一房产，这些情形适用哪一项未写明。SRC-550 pp4、8–9、24 | 旧门槛首次申请（`earlier-completed`）的房产数为 1 时照常核对；多于 1 处、仍可能落入第 1、2、4 行（含原高价区订金或预合同资料未知）的为 `UNKNOWN` 并挂本项。只能落入原高价区 €500,000 一档（附件明写单处）时，多处为 `NOT_MET`。房产数未填不属本项，GV-10 与 GV-04 都保持 `UNKNOWN`。GV-04 的短租豁免以某一档旧门槛成立为前提；GV-10 只因本项（已填多于 1 处）待定时，GV-04 按取得时间判断（任务 143 登记，review143-1、review143-3 修正）。第 64(4) 条的过渡投资按附件第 8–9 行单独判断（SRC-550 p25），原其他地区可购买或换购多处，GV-10 不挂本项（review159-1）。 |
| PD-446 | 旧卡失效者以买卖合同和付清价款的公证书替代公证人证明（SRC-550 说明 6，p9）的做法，没有文件表明在通函签发日 2026-04-21 之前已经适用。SRC-550 pp1、9 | 旧门槛首次申请缺公证人证明、旧卡失效且无法取得公证人证明、两份替代文件齐备时：递件日（无递件日取模拟日）在 2026-04-21 或之后为满足；早于该日（包括早于 2024-04-05 的修法前递件）为 `UNKNOWN` 并挂本项（任务 143 review143-1 登记，review143-2 修正）。 |
| PD-535 | 投资者许可的保险补交：SRC-550 说明 19（p21）要求递件时提交有效私人保险（或明确覆盖希腊的境外保险），缺交的由主管部门发补件通知、限 30 个自然日补交，逾期驳回；保险已及时签发而未提交的可申请复议，递件后才签发的须重新申请。SRC-086 第 10(11) 条（p4120）允许境外授权递件在缺第 8(ε) 条保险时也发回执，自递件起 12 个月内入境并补交。说明 19 没有提到第 10(11) 条，两者如何衔接未写明。SRC-550 p21；SRC-086 第 8(ε)、10(11) 条，SRC-669 第 III 节（pp3–4） | 拟在境外授权首签时，C-05 允许按第 10(11) 条先领回执。自通函签发日起，尚在法定补证期内且合规私保待证实时，GV-06 为 `UNKNOWN` 并挂本项。已递件的 C-05 同样为 `UNKNOWN` 并挂本项。按期完成后，C-05 与 GV-06 分别核对实际保险答项，缺答或凭证资料不全为 `UNKNOWN`，明确无保险为 `NOT_MET`。超过期限且未填写完成日时，C-07 的状态仍为 `UNKNOWN`。境外例外的通知期限、复议和重新递件均待核实（review159-2）。 |
| PD-536 | 只有登记申请凭证时能否发证的起始日：SRC-550 说明 4（p6）就移民部 265272/25.10.2024 文件第 II 点解释，律师证明只证实已申请登记、或申请人提交登记申请凭证时，可以照常发证，登记完成证明在五年许可期内或续期时补交。移民部官网的原件（SRC-666 p2）只明确律师证明的效力，未写明仅凭登记申请发证的做法自哪天起适用；ΚΥΑ 214926/2025（SRC-375，2025-11-11 起）明文接受。SRC-550 p6；SRC-666 p2；SRC-375 第 3–4 条 | 购房首签只有登记申请回执或律师登记申请证明时，以评估时点核对。自 SRC-666 文件日 2024-10-25 起至 SRC-375 生效前，登记证据为 `UNKNOWN`，GV-03 因此待确认时在结构化结果及说明列本项。此前须有已完成登记的证明。自 2025-11-11 起接受申请证明，包括未审结的较早递件（review159-3）。 |
| PD-537 | 俄罗斯、白俄罗斯国籍同时持有其他国籍者的申请暂停：SRC-550 说明 22（pp22–23）与 SRC-665（p2）只写"俄罗斯联邦和白俄罗斯公民"，同时持有其他国籍、以其他国籍办理的是否受暂停未写明（说明 12 要求投资者始终以选定的同一国籍办理）。SRC-550 pp17、22–23；SRC-665 p2 | 首签答"持俄罗斯或白俄罗斯国籍之一，同时以其他国籍办理"时 GV-11 为 `UNKNOWN` 并挂本项（任务 159）。 |
| PD-538 | 白俄罗斯公民新申请暂停的起始日。SRC-665 p1 引用此前两份部长决定，p2(δ) 确认继续暂停。SRC-670 首段证实俄罗斯自 2022-02-28 停止受理新申请，公告未提白俄罗斯。 | 按首次递件日（未填取模拟日），白俄罗斯及旧俄白合并答案在 2022-02-28 至 2022-03-31 为 `UNKNOWN` 并挂本项，2022-04-01 起为 `NOT_MET`。俄罗斯答案从 2022-02-28 起为 `NOT_MET`。双国籍以另一国籍递件仍按 PD-537，若同处历史窗口则同时列本项（review159-1）。 |
| PD-150 | 蓝卡等许可逾期续期罚款“每逾期一个月”的零头怎样计（人生模拟游戏任务 108 登记；希腊 PD-300–319 已用满、PD-320 起属其他国家，故取未用的 PD-150）。SRC-087 ν. 5275/2026 第 12 条所订第 11(1) 条（p18）只写到期后 3 个月内可逾期递交、每逾期一个月罚款 €100，没有写不足一个月的部分怎样计。 | 完整版引擎只提示每月金额，不计算罚款总额。希腊人生模拟游戏按“不足一个月按一个月”收：从到期日次日起到满一个月的当天计 1 个月，以此类推；逾期月数与逾期补交截止都按办理当天计算。官方口径明确前，这只是游戏设定。 |

## 美国完整版（第 20 阶段，任务 86）

| ID | 事项 | 原文与适用范围 | 出处 | 对引擎的影响 |
|---|---|---|---|---|
| PD-260 | I-864P 地区表与首表冲突 | USCIS 首表列旧值。HHS 与标明地区的 2026 表一致。 | SRC-304 91 FR 1797–1798、I-864P 地区表 | 采用 HHS 与分地区表。其他年度须取得对应有效标准。 |
| PD-261 | DHS 公共负担与保证金 | 新规采用全貌审查。资检福利范围及保证金具体金额取决于个案。 | SRC-313 91 FR 45324、8 USCIS-PM G.11 | 无确定的个案结论时为 `UNKNOWN`，申领福利本身不等于否决。 |
| PD-262 | GMC 福利、扶养与新版 N-400 | PM-602-0201 未给出故意规避自足的工资或工时线，也未公布新版表单日期。 | SRC-293 PM-602-0201 pp2–5 | 有意减工维持福利，或资料不足时须审查。 |
| PD-263 | GMC 全貌权衡 | 需评估正面证据、期外行为、改过或推翻多次 DUI 推定的证据。 | SRC-293 PM-602-0188 pp3–5、12 USCIS-PM F.2、F.5 | 缺少全貌或推定未处理时为 `UNKNOWN`。 |
| PD-264 | EB-5 首次 CPI-U 金额确认 | 法定自动调整日期已定，快照未载新的实际门槛。 | SRC-302 8 U.S.C. §1153(b)(5)(C)(iii) | 本版只算 RIA 现行金额期间。调整日后本金项为 `UNKNOWN`。 已递交的 I-526／I-526E 按实际请愿收件日识别适用的本金门槛。收件日或适用年度门槛缺失，且无同案请愿审批认定时，本金条件为 `UNKNOWN`。 |
| PD-265 | EB-5 费规切换与修订表格 | 新费按生效日及之后邮戳适用。旧链接的通用修订答案无法确认是 I-526E 还是 I-527。 | SRC-316 Form G-1055 edition 11/30/26 pp18–19、27；SRC-318 91 FR 61940、61984–61985 | 按该表的邮戳择档。未填邮戳时，若评估日或该表预计收件日已到生效日，新旧档都仍可能适用，含生效日当天及之后的回查。两档不同时输出 `UNKNOWN` 并列出两档；I-527 生效前无费率。境内调整与领馆程序共用同一个 EB-5 请愿邮戳字段。I-485 邮戳和 I-829 邮戳分别采集。旧领馆 EB-5 答卷的通用日期按保存时的用法读取为 EB-5 邮戳。旧境内调整混合答卷的通用日期按 I-485 日期读取，EB-5 邮戳缺失时按前述规则判断是否待确认。旧链接的通用修订仅在明确适用旧档时沿用旧 I-526E 费率。 |
| PD-266 | Gold Card 法定分类与排期 | 现有档案不足以确认个案分类与排期。I-140G 说明已列明随行配偶或子女的赠与额。 | SRC-308 EO 14351 §§2–3、I-140G Instructions p3 Items 1–3 | 分类与排期未知时为 `UNKNOWN`。赠与按赠与方和随行人数计算。 |
| PD-267 | USCIS 网申开放范围 | USCIS 按表格、类别和提交方式开放网申。I-130 与 I-485 同包网申要求律师或获认可的代表提交。 | SRC-082 Forms Available to File Online 的 N-400、I-485、I-751 栏及 I-829 表格页；SRC-081 1 USCIS-PM B.6(E)；SRC-316 G-1055 I-485 | 渠道留空时，已知只收纸件按工作日。I-130 同包未确认代表可网申时采用自行纸申日历。其余 I-485 的类别或提交方式未确认时为 `UNKNOWN`，省略递交和核准日期。已确认可网申才保留周末收件日。明确选网申且已知不可用为 `NOT_MET`，网申可用性待确认则为 `UNKNOWN`。 I-485 已正式收件时沿用原收件事实，省去渠道、预计纸件或返美收件日，以及该次递交的 I-485 费用和费用减免计划。依赖相同原收件事实的法定随件资格仍按原日期核对。 |
| PD-268 | 外交豁免子女的外国人登记 | USCIS 页面记录司法禁制令与暂缓实施范围。 | SRC-299 Alien Registration Requirement | 此类登记结论为 `UNKNOWN`，继续核对 USCIS 与法院现况。 |
| PD-269 | 刑事定罪分类与移民后果 | CIMT、aggravated felony、毒品及无须刑事定罪的法定事由需要个案资料。 | SRC-079 §1101(a)(43)、SRC-301 §1227(a)、SRC-311 §1182(a)(2)、(h)，其中未成年例外见 (a)(2)(A)(ii)(I)；SRC-309 Civil Documents 与 22 CFR §42.67(a)(3) | 罪名或相关证据未确认时为 `UNKNOWN`。 领馆的 C38 待审只影响签证核准，所需法院、监狱或警方文件在 NVC 递件时单独核对。需依赖未成年 CIMT 例外且无正式申请日时为 `UNKNOWN`。 已报告的 CIMT 发生日晚于境内递解评估日时，单项 C21 留到该日核对。加重重罪定罪日晚于 N-400 收件日时，仍按收件时的已知案卷判断。缺宣誓阶段证据时 C07 核准为 `UNKNOWN`。见 SRC-301，8 U.S.C. §1227(a)(2)(A)(i)，SRC-293，12 USCIS-PM F.2、F.4(B)。 |
| PD-270 | 调整身份裁量 | INA 245(a) 及 PM-602-0199 无客观通过阈值。 | SRC-309 §1255(a)、SRC-310 PM-602-0199 pp2–5 | 裁量结论由 USCIS 作出，缺少结论时为 `UNKNOWN`。 |
| PD-271 | 公民考试题库及重考 | 新旧题库、65/20 简版资格及 50/20、55/15 英语豁免按 N-400 收件日核对。当地办公室的重考日未预定。 | SRC-082 N-400 Instructions p8、SRC-291 8 U.S.C. §1423(b)(2) 与 8 CFR 312.5(a)、SRC-292 PA-2025-24 p2、12 USCIS-PM E.2(A)(2)、(B)(1)、(C)(2) | 交件渠道待定且纸件与电子收件跨越题库切换日，或影响简版考试或英语豁免的年龄资格时，相关结果为 `UNKNOWN`，按实际收件日确认。提示重考窗口，等通知及考试结果。 |
| PD-272 | 排期双表、NVC 递件、基础请愿案与 CSPA | 月度公告决定签证可用性及境内交表的指定表。NVC 逐案开放递件并安排面谈。领馆核实缺件说明是否适用于签发。 | SRC-302 §§1151(f)(1)–(2)、1153(h) 与 9 FAM 502.1-1(D)(7)；SRC-309 §1255(a)、(h)(1)、(n)、8 CFR 245.2(a)(2)(i)、7 USCIS-PM A.6(A)、(C)(4)–(5)、I-485 Instructions pp2、21、DOS National Visa Center、NVC Processing Step 2、Pay Fees、Online Application Step 6、CEAC FAQs、Submit Documents、Civil Documents FAQs、22 CFR §42.67(a)(3)；SRC-312 Applicant Interview | 收件月或裁决月缺适用排期表时，对应阶段为 `UNKNOWN`。领馆未填授权或未来排期未确认时，授权条件为 `UNKNOWN`。明确未授权且无已确认开放日时，授权条件为 `NOT_MET`。DS-260 提交状态或民事文件状态未填为 `UNKNOWN`，明确未提交 DS-260、必需文件缺失且无说明时为 `NOT_MET`。已备缺件说明可递交，核准待领馆确认。NVC 已开放时仍须提供面谈后的裁决日。未来 NVC 开放日只用于递交，须提供更晚的面谈后裁决日。裁决日缺失或早于递件日时，尚无明确不满足条件的案件核准为 `UNKNOWN`。依赖基础请愿的境内案按同时递交规则核对递交，包括名额可用的 SIJ。缺请愿获批证据时，核准为 `UNKNOWN`，无核准日期，历史收件日有无均适用。领馆案同时具备 NVC 递件授权和 DS-260 提交记录时，可确认同一基础请愿已获批。缺完整记录且请愿状态留空时，基础请愿条件为 `UNKNOWN`。请愿明确待决或仅报告与 I-485 同件递交且缺完整 NVC 记录时，领馆递交前置条件未满足。基础请愿的实际收件日晚于模拟日时，请愿案时点为 `UNKNOWN`。领馆裁决可与正式签证申请同日。若两日不同，须另外提供正式提出申请的面谈日。已知有效面谈日时可单独核对正式申请日所涉条件，核准仍待裁决日。明确给出的面谈和裁决日期顺序不成立时，核准时点待确认。 类别留空时，按本案亲属或职业资料、请愿证据推断。无法确认是否依赖基础请愿且缺获批证据时，核准为 `UNKNOWN`。行程留空且未确认无相关行程时，境内 I-485 收件时是否在美国为 `UNKNOWN`。按日期推算从返美当日起可收件，返美当日仍须在实际入境后递交。 公民父母递交的 I-130 用实际收件日或同时递交的候选收件日核对年龄。父母以永久居民身份递交后入籍，按入籍日核对通常的 F2A 转类年龄。入籍日缺失且可能改变即时亲属资格时为 `UNKNOWN`。已知历史 I-130 收件日，但请愿人当时身份未提供且无法从入籍日推导时，若即时亲属资格取决于该身份，相关排期判断为 `UNKNOWN`。已确认适用的巡回区转类例外可提供按该案规则及及时寻求取得身份所确认的 CSPA 年龄。已知需复核而未确认时填 `cspaAge: 'pending'`，仅在结果依赖该结论时待确认。只有模拟日年龄且无法确定收件日或入籍日是否跨生日时，相关判断为 `UNKNOWN`。亲属与职业证据同时存在且未指定依据时，分类待确认。 已知合法递交的 I-485 按实际收件月核对当月指定表。缺历史月份记录时，递交排期为 `UNKNOWN`。裁决月仍独立用 Final Action Dates。 I-485 实际或候选收件日与明确给出的裁决日分别用于递交表和 Final Action Dates。裁决日早于收件日、或请愿收件日与已收件或裁决时点冲突时，缺乏独立明确不满足条件的阶段为 `UNKNOWN`。回溯裁决需核实该日的请愿效力、类别及口径。已知入籍日或已有锁龄资料时按相应日期推导。 基础请愿转换时分录原请愿在原收件日的资格及指定表、USCIS 准予转换日、替换请愿的裁决资格及当月 Final Action Dates。依据 SRC-309，7 USCIS-PM A.8(A)、(C)、(E)。原请愿资料不足时递交为 `UNKNOWN`，转换未确认、日期冲突或缺替换请愿裁决资料时核准为 `UNKNOWN`，已知适用阶段的不利事实仍按其依据判断。 换基案件中，首次递交须以实际原 I-485 收件日、原请愿、原收件月指定表和原查验入境依据为准。原请愿或其所需支持证据无法确认时为 `UNKNOWN`。替换请愿的分类、担保和资格材料用于核准阶段。见 SRC-309，7 USCIS-PM A.8(A)、(C)、(E)。 |
| PD-273 | DHS 与领馆的 Public Charge 口径 | 领馆 FAM 与 DHS 新规在快照时点尚未同步。 | SRC-313 91 FR 45324、9 FAM 302.8-2(B) | 领馆结果按 DOS 口径待确认。 |
| PD-274 | 原始案卷、关系、身份及返美 | 前置合法性、关系与诚实披露、收件与递解、保留居留意图、历史违规、具体豁免等须查档或核对事实。 | SRC-290、SRC-297–302（回美证见 SRC-300 8 CFR 223.2(b)(1)）、SRC-309 §1255(c)(7)、(h)(2)、(k)、8 CFR §245.1(b)(9) 与 I-485 Instructions pp2、21、SRC-311 §1182(a)(5)–(10)，其中非法居留及再入境例外见 (9)(B)(iii)(IV) 与 (9)(C)(iii)、SRC-314 §1159(c) | 缺少资料或个案判断时为 `UNKNOWN`。按法律分类过滤已知不适用的准入事由。综合审查待定时，仅完整排除所有适用分项或已有适用豁免才可确认通过。空表、条目缺失或仍有待确认分项时为 `UNKNOWN`。SIJ 可在分类待决时按适用规则递交 I-485。官方材料未说明仅凭待决分类能否确认个案准入例外，依赖法定例外的 C40 递交及核准审查均为 `UNKNOWN`，获批后再适用例外。分项覆盖并解释综合结论时，以分项为准。综合结论为不准入且无法确认是否还有独立事由时，C40 两阶段均为 `UNKNOWN`。C37 公共负担例外同样待确认。已确认的独立准入障碍仍按该事由判定。已获批 VAWA 的非法居留禁令可能因虐待关联而不适用，缺所需关联证据时待核。非法再入境豁免按个案核实。领馆路径按签证裁决日核对 C40，缺必要裁决时点或禁令事实时，该项待核。I-751／I-829 逾期时，正当理由尚未确认的递交条件为 `UNKNOWN`。条件绿卡已有效延续且移除条件申请待决时，入籍核准条件为 `UNKNOWN`。保留旧时间规则的 PD-092–096。 回美证须核对历史 I-131 收件日在美国的证据或记录。缺足够地点资料时为 `UNKNOWN`。难民／庇护 I-485 行程留空且未确认无相关行程时，境内递交地点为 `UNKNOWN`。 §245(k) 需确认适用的职业分类、合法入境与违规天数。行程日期用于推算递交地点及收件日，并识别待决期间的离境。没有身份或任职时间线时，无法仅凭行程重新推算违规持续时间。 职业调整按递交时的非移民身份单独核对 §245(c)(7)。仅有 parole 且已确认不适用 §245(k) 时为 `NOT_MET`，即使累计违规为零或其他禁令留空。所需例外证据缺失时为 `UNKNOWN`。可另外提供递交时已确认的合法非移民身份。 同案 I-130 批准可支持原请愿关系证据、当时的年龄门槛和请愿禁令审查。C23 仍核对关系和当前分类。已知的冲突或新的不利事实继续核对。明确选择 VAWA／SIJ 时，可在相应专门入口或通用入口沿用 I-360 分类，C33 继续核对基础有效性、名额和其余适用条件。见 SRC-302 §1154(b)、(c)、(g)、8 CFR §§204.2(a)(1)、204.11(b)–(d)、(j) 及 SRC-309 7 USCIS-PM A.6(A)–(B)。 INA 209 的累计在美时间以裁决日为准。若只填模拟日累计天数，回溯期间可减少的天数范围跨过门槛时，C41 为 `UNKNOWN`，须提供裁决时的在美记录。见 SRC-314，7 USCIS-PM L.2(B)、M.2(A)。 查验入境或查验记录缺失无法单独证明职业调整所需的合法非移民身份。无明确身份或适用例外结论时，C34 为 `UNKNOWN`。I-751 方式未填且可能适用单独或豁免递交时，联名逾期理由被拒不构成该案正式的逾期结论，递交时点为 `UNKNOWN`。见 SRC-082 When to File、SRC-297，6 USCIS-PM I.2–I.3、SRC-309 §1255(c)(7)、(k) 与 8 CFR §245.1(b)(9)。 待决旅行按每次离境核对。缺少离境前授权、合资格返美、适用身份例外或 INA §209 个案结论时，核准为 `UNKNOWN`。缺少待决事件的法律结论、适用就业例外或可核实的累计违规记录时同样为 `UNKNOWN`。换基时原案的准入豁免依原分类与证据判断，仍待确认的 SIJ 分类不能先使用其法定豁免。见 SRC-309，I-485 Instructions p14、8 CFR §§103.2(b)、245.2(a)(4)(ii)、7 USCIS-PM A.6(B)、A.8(A)、B.6、B.8(E)，SRC-300，8 CFR §223.2(b)(2)，SRC-314，INA §209。 已收件 I-485 缺少待决旅行资料时，核准为 `UNKNOWN`。同日离境、返美或资格事件在阶段先后会改变结论时，须查收件、裁决或出入境记录。换基案按事由发生时点核对原递交和裁决，复合记录须标明对应事由。§245(k) 累计记录以相关合法入境及明确覆盖截止日为准。INA §209 在美总数按所填截止日与裁决日核对。若日期间的可能变化跨越门槛，均为 `UNKNOWN`。见 SRC-309，8 CFR §§103.2(b)(1)、245.2(a)(4)(ii) 及 7 USCIS-PM B.8(E)，SRC-314 7 USCIS-PM L.2(B)、M.2(A)。 同一次相关合法入境后的 §245(k) 较晚累计是较早裁决的上界。较晚累计减两日间隔天数（下限为零）是下界。下界已超限时为 `NOT_MET`，上界未超限时为 `MET`，区间横跨上限或累计记录相互冲突时为 `UNKNOWN`。回美证的 I-131 收件日晚于签发或所评估的返美日时，须确认同一证件的日期及收件地点。见 SRC-309，INA §245(k)、7 USCIS-PM B.8(E)，SRC-300，8 CFR §§223.1(a)、223.2(b)(1)、223.3(a)。 |
| PD-275 | 面谈、医学、宣誓及豁免证据 | 考试、N-648、服役禁令例外、宣誓修正、体检疫苗、国家安全及 INA 209(c) 均可能需医生或主管机关结论。CDC 技术指引的原始抓取受阻。 | SRC-291–296、SRC-309 I-485 Instructions p11 Item 9、SRC-311 §1182(a)(3)(D)(ii)–(iv)、9 FAM 504.8-3、SRC-312 Form I-693 页首生效说明、PA-2025-08 pp1–2、DOS Appointment / Medical Examination、SRC-314 7 USCIS-PM L.3(C)–(D)、M.3 | 自 2024-12-02 收件起，境内缺适用的 I-693 或疫苗记录时，递交和核准均为 `UNKNOWN`。更早收件可补交，体检证据、Class A 健康结论及疫苗结论待定均只影响核准。领馆体检在收到面谈通知后进行，待体检或待安全审查只影响核准。需人道豁免时分别确认材料和决定。待决豁免可确认已递交材料，核准仍为 `UNKNOWN`，另外核对缺失或未决的独立事由。 领馆体检结果或签发时有效性无个案依据时为 `UNKNOWN`。原党籍例外所需的正式申请日、退党资料或安全结论缺失时为 `UNKNOWN`，已确认适用其他例外或豁免的情形按其依据判定。 历史 I-485 用原收件日决定是否须随附所需体检材料，按裁决日复核材料有效性。历史案的体检和豁免个案结论仍待核。 按本案原收件日核对首次随附的 I-693，按裁决日核对当时有效的版本。若仅填在原收件后签署的版本，首次随附证据仍为 `UNKNOWN`。已明确不合规的材料按相应阶段判断。 难民或庇护衍生申请人只需部分 I-693 时，同样核对所需部分在收件日与裁决日的签署和个案绑定。部分或完整表的适用范围不明，或无法确认相应阶段的个案有效性时，按该阶段输出 `UNKNOWN`。见 SRC-312，I-693 Instructions pp7–8 FAQ Items 1–5、PA-2025-08 pp1–2。 回溯裁决时，签字日晚于裁决的 I-693 补件留到对应阶段。原件仍须按历史裁决日核对有效性。届时没有可核的报告且无其他已确定的不合格条件时，结果为 `UNKNOWN`。见 SRC-312，PA-2025-08 pp1–2。 |
| PD-276 | I-864 及费减免证据 | 家庭人口、地址、资产流动性、合资格季度、联合担保、Gold Card 登记、赠与方／人数／资金及减免证据因案而异。 | SRC-303–304、SRC-308、SRC-316–319 | 缺少证据、表单及渠道时提示待核，费用提示不改变路径条件状态。 同件 I-864 按适用递交日期核对受益人年龄及年度指引。顺延进入本版未覆盖的指引年度时，收入门槛待确认。 EB-5 及已确认自行递交的 I-140 无需担保。雇主递交的职业移民分别核对适格亲属是否请愿、是否达到持股门槛。两项都能排除时免核 I-864，缺会改变适用性的资料时为 `UNKNOWN`。主担保人的身份、年龄可用本案亲属请愿人资料。两种可能收入标准的结论不同时，仍须确认现役优惠资格。 Gold Card 原登记、资金与处理费可沿用有效 I-140G 批准。按 SRC-308 I-140G Instructions pp1–2，签发前未确认足额汇款及凭证时，C32 核准为 `UNKNOWN`。 I-864 收入通常按实际或候选 I-485 收件日、或领馆正式申请日所适用的年度规则。领馆正式申请日待排定时，NVC 阶段可按候选日期估算。8 CFR §213a.2(a)(1)(v)(B) 所涉更新收入资料及另行通知需按案核实。境内调整和领馆案件的 H.R. 1 首次工卡、TPS 登记附加费按各自纸件邮戳或网申提交日择档，留空时按评估日估算。见 SRC-319，91 FR 62540 DATES、62541–62542。庇护待决年费由 USCIS 个别通知列明金额和缴期，未采集通知时为 `UNKNOWN`。假释费自 2025-10-16 起适用于实际获准的假释（SRC-319，90 FR 48317 DATES、48318 III）。生效前实际获准时该费不适用。境内假释或重新假释可先接有条件批准缴费通知。按本次实际获准假释日期绑定答项，确认该次假释是否发生在临时旅行后返美时，且当时为依 INA §245 合法提出调整身份申请的人。确认两项均适用时显示本项免缴。明确答否只排除此项，缺答、日期不符或无法确认时为 `UNKNOWN`。旧题关于申领旅行文件或曾凭 advance parole 返美的答案均须重新确认。其他假释例外及应缴金额依主管机关认定和通知。庇护待决年费及假释费均不采用申请递交日或评估日。见 SRC-316 Form G-1055 11/30/26 p19、Appendix B pp49–50 与 SRC-319 91 FR 22957–22959 IV.C、90 FR 48318–48319 III–IV。 |
| PD-277 | PERM、工资支付及职业自申终审 | 招聘结果、跨年或多受益人财务证据、Schedule A、EB-1A 终局审查及 NIW 国家利益均需相应实证。 | SRC-302 8 CFR §204.5(g)(2)、(k)(3)–(4)、(l)(3)，SRC-305 20 CFR §§656.10(d)(1)、(d)(3)(iv)、656.12(b)、656.15(b)、(e)、656.17(e)、656.24(b)–(d)、656.30(b)(1)、6 USCIS-PM E.6(B)(1)，SRC-306，SRC-309 8 CFR §245.25(a)、7 USCIS-PM A.6(B) | I-140 尚未获批时，普通 PERM 的招聘及通知用 ETA-9089 实际或候选收件日。PERM 有效期及 Schedule A 通知窗口用 I-140 实际收件日。首次 I-140 与 I-485 同件递交时，按返美和渠道调整后的候选收件日重算。Schedule A 依据适用方式提交实际工会通知日，或同一次连续张贴所覆盖的实际工作日。缺日期、适用方式或其他所需证明时为 `UNKNOWN`。已知通知期不符或合规结论为否时为 `NOT_MET`。有效的同案 I-140 批准覆盖原劳工认证、通知／招聘、费用、原工资标准及分类资格。核对现行工作邀约及持续支付能力。工作邀约或持续支付能力无法确认时，对应条件为 `UNKNOWN`。 普通 DOL 认证涵盖所认证职位的原招聘、通知、雇主费用和工资标准。尚无 I-140 批准时仍核对认证是否及时用于同案 I-140、职业资格、当前邀约和支付能力。有效 EB-1A 或 NIW 批准涵盖原分类和终审，继续从事相关领域或工作计划的意向及证据缺失时为 `UNKNOWN`。NIW 医师等分类若需额外服务证明，应在 C33 核对。INA §204(j) 职业转换须确认递交时原邀约、符合待决期间的 Supplement J 收件、同类或相似职业和可接受的新邀约。缺证据时为 `UNKNOWN`。支付能力在已获批且适格转换时沿用历史 I-140，待决转换用优先日至 I-140 递交日的证据。见 SRC-302 §1154(j)、SRC-305 6 USCIS-PM E.4(D)(5)、SRC-309 8 CFR §245.25(a)(2)–(3)、(b) 与 I-485 Instructions pp10、19。 核对明确申报的不利事实，包括汇总或招聘明细中的雇主费用违规。已确认违规时该项为 `NOT_MET`。按 20 CFR §656.12(b)–(c)，认证效力待主管机关确认时，用 `permCertificationValidity` 将 C28 留在 `UNKNOWN`。请愿作为当前基础的效力按 C33 核对。按 SRC-309 I-485 Instructions p10 Item 8，工作邀约类主申请人在 I-140 获批后首次递交 I-485 时须随附签妥的 Supplement J，未确认随附时为 `UNKNOWN`。I-140 同缴或仍待决适用首次随件例外。 职业大类已知但缺职业子类时，两入口的分类条件均为 `UNKNOWN`，须先确认子类和首次 Supplement J 是否适用。I-485 裁决日须达到 INA §204(j) 的待决期限，适格 Supplement J 须在此前或当天递交。原邀约仍按 I-485 收件日核对。I-140 同件或待决可推迟提交签署声明，明确不拟继续原领域或工作计划的 EB-1A／NIW 调整案在适用阶段均为 `NOT_MET`。见 SRC-309，I-485 Instructions p10 Item 8。 年度证明范围不完整或金额不足以确定某年度能否补足时，C29 按未确认处理；已知年度缺口且其他途径也明确不成立时，仍为 `NOT_MET`。见 SRC-302 8 CFR §204.5(g)(2) 与 SRC-305 6 USCIS-PM E.4(A)–(B)。已收件的职业转换缺原邀约时，C28 使用原邀约证据，当前邀约单独核对。 换基案件的 C28 和 C29 原递交分别核对原邀约与原雇主支付其承诺工资的结论。可沿用原请愿资格已确认的汇总，但明确提供的否定或待决个案结论优先。替换请愿的邀约、PERM 工资及支付证明只用于核准。替换 I-140 如需按换基请求重计职业转换时间，须明确其起日，未确认则该替代途径为 `UNKNOWN`。见 SRC-302 8 CFR §204.5(g)(2)、SRC-305 20 CFR §656.10(c)(1)、SRC-309 7 USCIS-PM A.8(C)–(E)。 逐年财务记录可填覆盖截止日。记录覆盖不足且无适用的独立支付能力证据时，超出覆盖范围的阶段为 `UNKNOWN`。既有年度明确短缺仍依该年度与主管机关认定核对。见 SRC-302，8 CFR §204.5(g)(2)，SRC-305，6 USCIS-PM E.4(A)–(B)、(D)(5)。 以每行 `year` 或金额的 `through` 将工资、税表或财务资料归入相应阶段。仅有日历年时，使用该年度末日或落在当年的总表截止日。同年度的数据晚于评估日且无法分拆时为 `UNKNOWN`。按优先日所在年度至评估年度逐年核对。缺任一必需年度，或缺确切优先日致无法证实带日期记录覆盖全部年度，且无独立通过依据时，C29 为 `UNKNOWN`。工资期间完整勾选用于确认法定初始财务材料。可确定至少跨年时，无日期条目须补各必需年度。旧单年汇总继续用于无明确跨年证据的个案。优先日首年按比例核算须确认 USCIS 接受，并提供从优先日起的实付工资或净收入。在月中起算若缺已确认的按比例工资金额，或缺适用期间的证明，按 `UNKNOWN` 处理。净流动资产使用优先日年度末余额。多名受益人或雇主承继所需的案卷结论同属待核。见 SRC-302，8 CFR §204.5(d)、(g)(2)，SRC-305，6 USCIS-PM E.4(A)、(C)、(D)(1)–(5)。 同年分开提供的工资、损益及财务状况按该记录的实际覆盖范围核对。已证实的实付工资可用于该年度，适用期内足够的净收入或期末净流动资产可补足差额。首年按比例时，须有适用期间的工资或净收入证明，并在需要时核对同年年末的净流动资产。只有部分净收入、期间有缺口，或重叠资料无法分拆出完整适用金额且无其他足够证据时为 `UNKNOWN`。已收件的 Schedule A 或无需 DOL 劳工认证的 I-140 若缺实际收件日或本请愿优先日，须按案卷确认。见 SRC-302，8 CFR §204.5(d)、(g)(2)，SRC-305，6 USCIS-PM E.4(C)(1)–(2)、(D)(1) 与注 24。 |
| PD-278 | EB-5 资本与就业证据 | 符合资格的资金路径、持续在险、合理时间内就业、保留既有岗位及区域中心模型需个案审定。 | SRC-079 §1186b、SRC-298 6 USCIS-PM G.7(A) 注 4、SRC-302 §1153(b)(5)、SRC-307 | 初次申请用有依据的预计在险年限和招聘计划。RIA 前的 I-829 以条件居留周年日核对完整投资期，日期推算假设资金持续在险。就业与例外按个案证据核对。未获认定的证据或例外为 `UNKNOWN`。 有效 I-526 或 I-526E 批准涵盖原本金、项目及就业证据。已有重大变化或无法确认持续适格时，在 C33 核对当前投资基础。按 SRC-309 7 USCIS-PM A.6(A)–(B)，证据不足为 `UNKNOWN`。I-829 仍按 SRC-298 独立审查。 I-829 的原请愿收件日期须与取得条件居留的时间顺序相符。若所填原请愿晚于取得条件居留或评估日，适用投资规则为 `UNKNOWN`。见 SRC-298，I-829 Instructions「Who May File Form I-829?」、6 USCIS-PM G.7(A)。SRC-318 91 FR 61957–61958、61961 关于区域中心终止或 NCE／JCE 被取消资格后继续适格的答复，保留原优先日，进一步的 TEA、重新关联、资金和就业认定由 USCIS 按个案处理。缺少个案结论时按现有资本、项目、就业和持续资格检查输出 `UNKNOWN`。 |
| PD-279 | 军人入籍档案及居住抵算 | 荣誉服役、退役性质、入伍时地点、背景及迟交的居住抵算按案卷核实。 | SRC-315 INA 328–329、12 USCIS-PM I.2–I.3 | 日期可读 U.S. 武装部队认定的敌对期。军方、LPR 与抵算资料缺失时为 `UNKNOWN`。 按 N-400 收件日核对在役或离役证明。服役尚未结束时，按在役证据核对。见 SRC-315，Naturalization Through Military Service「Application Process」。 |
| PD-432 | I-751、I-90 待决期间绿卡的有效证明 | 合格的 I-751 送达后，条件永久居民身份自动延续到 USCIS 裁定；USCIS 的收件通知可延长绿卡作为身份和返美证件的有效期，但延长多久不在已登记的来源与 policy-data 参数中。I-90 待决期间同理。 | SRC-080 8 CFR 216.4(a)(1)；SRC-299 8 CFR 264.5 | 引擎不受影响。人生模拟游戏（任务 106）：寄出 I-751 后按"取消条件申请待决且身份有效"记录、不写新卡，入籍核准显示 `UNKNOWN`；寄出 I-90 后只记递交日与"续卡"事由、不写新卡。卡面日期过后不安排出境，状态栏显示申请待决。补上收件通知延长期限的来源与参数后再放开出境。 |

## 美国入境暂停公告（任务 147）

| ID | 事项 | 原文与适用范围 | 出处 | 对引擎的影响 |
|---|---|---|---|---|
| PD-235 | Proclamation 10998 生效日范围与待确认事实 | §6(a) 要求生效时身处美国境外且无有效签证。国务院签发说明确认生效时持有效签证者不受该公告限制。§8(c) 同时保障生效前已签发的签证不会因公告被撤销。 | SRC-280 Proclamation 10998 §6(a) p10、§8(c) p12；[国务院签证签发说明](https://travel.state.gov/en/newsroom/visas/2026/suspension-of-visa-issuance-to-foreign-nationals-to-protect-the-security-of-the-united-states.html) 的适用范围段落 | 已确认生效时身处美国境内或持有效美国签证，`US-ENTRY-SUSPENSION` 为 `MET`。证据不足、无法确认范围或例外（含国家利益豁免待决定）时留空，评估为 `UNKNOWN`。 |
| PD-236 | 公告此前与此后的版本 | SRC-281 适用 2025-06-09 至 2025-12-31。SRC-280 自 2026-01-01 生效并变更国别和类别例外。SRC-795 的 Federal Register 总统文件检索在这段期间找到 10949、10998 和沿用既有限制的难民接收决定。 | SRC-281 §§2–4、6、8 pp3–8；SRC-280 §§6(c)、7(a)、10 pp11–12；SRC-795 90 FR 49005–49006 及检索结果 | `US-ENTRY-SUSPENSION` 按已知日期判断。签发日期未定时，逐一评估与可能签发日期相交的时段。没有上界时评估到最后一个已登记的版本。下界早于 10949 时，比较无公告限制、10949 及 10998 三种情形。所有时段的结论一致且有足够证据时采用该结论，否则为 `UNKNOWN`，并列出各时段的条件。NVC 开放日不早于评估日且尚未确认授权提交时，以开放日的下一日约束下界。问卷和分享使用同一时段判断，再按公告分别确认名单覆盖和例外。签发暂停与 NVC 递件独立。测试 `an undated issuance before 10949 considers all periods` 和 `Senegal consular visa questions and share readback at issuance date`，塞内加尔见 SRC-280 §5(k) p9。10949 个案余项见 PD-630，10998 后续修改按新公告登记。 |
| PD-630 | Proclamation 10949 的个案豁免与生效日范围 | §4(a) 同时要求生效时身处美国境外且无有效签证。已确认当时在美国境内或持有效签证者不在暂停范围内。§6(c) 规定此前签发的签证不会因公告被撤销。§4(c)–(d) 的国家利益豁免由司法部长或国务卿个案决定。 | SRC-281 §4(a)、(c)–(d) p7、§6(c) p8、国务院同期公告范围段落 | 确认生效时在美国境内或持有效签证、确定不在名单、符合类别例外或已获适用豁免时，`US-ENTRY-SUSPENSION` 为 `MET`。名单适用、确定满足两项范围条件且无例外时为 `NOT_MET`。适用事实缺少证据或个案豁免待决定时为 `UNKNOWN`。10998 的相应范围条件与待确认事实见 PD-235，各按其生效日判断。 |

## 美国 INA § 212(e)（任务 155）

| ID | 事项 | 原文与适用范围 | 出处 | 对引擎的影响 |
|---|---|---|---|---|
| PD-520 | § 212(e) 的个案状态及各阶段证据 | 核实所属项目、适用技能清单、居住期、豁免批准与适用服务条件。I-485 分收件和核准，领事分正式申请和签发。项目结束后应本国政府要求在美国或第三国服务的时间可能计入，由国务院审核政府书面证明并个案认定。 | SRC-311 8 U.S.C. § 1182(e)、8 CFR § 212.7(c)(9)(iv)；SRC-309 8 CFR §§ 103.2(b)(1)、245.1(c)(2)；SRC-650 22 CFR § 40.202、9 FAM 302.13-2(B)(1)(c)–(d)；SRC-651 pp1–2；SRC-652 9 FAM 504.11-2(A)、504.11-4(B)–(C)；SRC-312 DOS Applicant Interview（Step 11）；SRC-659 Exchange Visitors not returning to their home countries | 各阶段缺证据时为 `UNKNOWN`。I-485 收件情况计入核准汇总。曾持 J 身份的个案缺少面谈日时，领事正式申请状态为 `UNKNOWN`，签发仍按有效裁决日独立评估。NVC 尚未确认授权且开放日不早于模拟日时，若面谈或签发日期不晚于开放日，无法确认 NVC 预处理已先完成，相关阶段为 `UNKNOWN`。签发前可重新审查是否已解除限制，NVC 预处理独立判断。 |
| PD-526 | INA § 212(e) 的历史适用版本 | 1961 原文涵盖符合当时资格的 1948 交流访问身份，并包括国务卿认定的第三国居住。1970 改为资助或技能清单，删除一般第三国条款；1977 增加医学培训事由。其后按州／联邦医疗豁免及服务条件、领事居住地认定、ICA／USIA／国务院推荐及 INS／DHS 审批的历史日期判断。 | SRC-653 §109(b)–(c) pp8–9、批准日 p12、26 FR 9549–9550；SRC-796–804 的法条、Federal Register 与年度 22 CFR；SRC-654 71 FR 34519、34521 pp1、3；SRC-810 Pub. L. 101-649 §§132–133（物理 pp23–24）、Pub. L. 102-232 §302(b)(6)(E)(iii)（物理 p12）及 8 U.S.C. §1153 历史注释 | `US-HOME-RESIDENCE-212E`、`US-HOME-RESIDENCE-212E-RECEIPT`、`US-HOME-RESIDENCE-212E-APPLICATION` 分阶段读取规则与同日确认。测试 `historical scope uses the first Skills List and the medical transition`、`historical medical waivers respect the service and cohort transitions` 及 `historical 212(e) links retain dated stage evidence and reject invalid choices`。原始技能清单逐国逐专业匹配、多期或改变既有目标的项目、不同国籍与居住地的个案认定、旧第三国认定跨入新法后的效力、政府派驻折算、豁免条件或机关记录冲突仍需档案证据；无法确定时为 `UNKNOWN`。早期部分领事细则先后版本（含 K 首次适用日）待核，全站目前只对移民签证及适用的 I-485 执行历史检查。1990 年法案经修订的 §132(e) 对符合该过渡条款的签证申请及入境排除 INA §212(e) 限制，§133(2)(B) 允许符合条件的旧 NP-5 入选者获得过渡名额。模拟器没有这两条过渡路径，使用通用领事或调整身份路径时会按一般规则评估。 |

## 德国两州入籍时承认以色列生存权（任务 155）

| ID | 事项 | 原文与适用范围 | 出处 | 对引擎的影响 |
|---|---|---|---|---|
| PD-525 | 州与市县如何提交承认以色列生存权的声明 | 萨克森-安哈尔特州驻联邦代表处确认，内政部指示要求交付证书前签署，拒签不交付，措辞供地方机关采用。勃兰登堡州政府确认自 2025 年 6 月初起要求承认，指示原文、确切生效日、是否必须单独书面签署及拒签处理待确认。诺伊斯市公布签字表格，该州其他地方以及各州是否有统一表格仍待确认。 | SRC-655 Drs. 8/3609 pp1–2、StenBer 8/58 pp28、33–34；SRC-656 PlPr 8/18 p60、8/19 pp33–34；SRC-657 p22；SRC-658 p1；SRC-106 Nr. 10.1.1 Rdn. 39 p52、Rdn. 40–43 p53、Rdn. 44 p54 | `DE-C48` 沿用原有评估。联邦 Nr. 1a 的说明按生效日显示，州和地方程序以说明呈现。勃兰登堡提示按记录所述的月份显示，确切实施日及其他未证实细节为 `UNKNOWN`。 |

## 澳大利亚改革文件修正（任务 144）

| ID | 事项 | 出处 | 如何评估 |
|---|---|---|---|
| PD-455 | 8503 按 reg 2.05(4AA)（或 8534 按 (5A)）获豁免后，在澳大利亚境外递交非所列签证是否受 reg 2.07AG 限制 | SRC-200 reg 2.07AG(1)–(2)、Sch 8 condition 8503（"while the holder remains in Australia"）；SRC-069 ss 41(2)(a)、46(1A)(a) | 8503 与 s46(1A) 只在申请人身处 migration zone 时起作用；reg 2.07AG 规定按 (4AA)、(5A) 获豁免的人提出的实质签证申请，只有属于所列技术类签证（GSM、186、187、188、191、482、494）时才有效，但没有限定境内递交，也没有时限。境内递交非所列签证判为不满足；境外递交非所列签证（858、309、155/157 等）且答"按 (4AA) 或 (5A) 获准"或旧答项"已获豁免，依据不明"的，递交检查输出 `UNKNOWN` 并挂本项（同一检查另有缺答时并列）；境外递交所列签证不受影响。 |

## 马来西亚完整版（第 20 阶段，任务 113）

调研档案的 PD-MY-01–29 依次登记为 PD-400–428，PD-429 为引擎的计日口径。PDF 页码按物理页序，换算见 `docs/SOURCES.md` 马来西亚登记备注。

| ID | 事项与来源 | 当前结果与解锁条件 |
|---|---|---|
| PD-400 | 永久居留（Permit Masuk）为移民总监裁量授予，未公开审批标准或打分；内政部上诉文件第 3 栏标题写"Kategori Sistem Mata"（积分制），指南未提积分。SRC-503 s.10(2) p18；SRC-505 §§6.3–6.5 p22；SRC-511 上诉文件 | 门槛满足后批准结果恒为 `UNKNOWN`。须移民局公布积分或评分规则后才可细化。 |
| PD-401 | 永久居留的收入、资产、投资额门槛（含 WAS 投资者类）均无官方数字，只列证明文件。SRC-505 附录 C1 p59、C3 p61；SRC-503 s.8(3)(a) p12 | 只采集有无证据，作审查因素展示，不判 `NOT_MET`。 |
| PD-402 | 永久居留申请的语言要求：附录 A2 只有马来语、英语四档自评，面谈语言与评价标准未公开。SRC-505 附录 A2 p44 | 审查因素，`UNKNOWN`。 |
| PD-403 | 永久居留是否须体检：法定禁止类别含特定疾病与拒绝体检，申请清单未列体检报告。SRC-503 s.8(3)(b)–(c) p13；SRC-505 附录 C1、C3 | 提示"官方可要求"，不判。 |
| PD-404 | Permit Masuk 费 RM120 是一次性（SRC-505 §9.1 p26）还是每年（SRC-506 §11.1 p25"RM120 setahun"） | 按一次性展示并注明 REP 指南的不同写法，待移民局澄清。 |
| PD-405 | "tanpa berpisah atau bercerai"（未分居、未离婚）的定义；境外缔结的婚姻是否须先在马来西亚登记（附录 C1 辅助文件列 Sijil Daftar Perkahwinan Luar Negara）。SRC-505 §5.1(b)–(c) p18、§5.2(b)–(c) p19、附录 C1 p59；SRC-500 Art. 15(1)、(5) p39–40；SRC-513 Description；SRC-506 §4(a)、§5.3 p16；SRC-509 "Husband / Wife to Citizen" 清单；SRC-508 Category 3–4 | 永久居留配偶类已分居或离婚为 `NOT_MET`（SRC-505 §5.1(c) p18、§5.2(c) p19 "tanpa berpisah atau bercerai"）；只在境外登记的婚姻为 `UNKNOWN`。问卷与引擎分开记"已离婚""已分居"（审核 review114-1 风险 2）：离婚使婚姻终止（SRC-500 Art. 15(1) p39 "jika perkahwinan itu masih wujud"；SRC-513 Description），公民之妻登记、公民配偶 LTSVP（SRC-509 清单要求婚姻仍存续的宣誓书）、REP 配偶（SRC-506 §4(a) p16）与 Residence Pass 第 4 类配偶的类别为 `NOT_MET`，不挂本项；公民的离婚配偶有马来西亚公民亲生子女、并经法院判给该子女的完全或共同监护权时属 Residence Pass 第 3 类（iii）的另一情形（SRC-508 Residence Pass Categories 及 Category 3(iii) 申请须知），问卷未问，类别为 `UNKNOWN`、不挂本项。"已分居"答是、"已离婚"答否（只分居未离婚）时婚姻在法律上仍存续，但分居是否影响上述类别未写明，类别为 `UNKNOWN` 并挂本项；REP 指南 §5.3 只要求结婚年数，不加未分居条件（审核 review113-1）。"已离婚"答是时不论"已分居"如何作答都按离婚处理。其余组合缺资料："已分居"答是而"已离婚"未答、只答一项且答否、或两项都未答时，类别或结婚年限为 `UNKNOWN`、不挂本项，说明写出未填哪一项（审核 review113-2、review114-2）；永久居留配偶类任一答是即为 `NOT_MET`，否则此时年限状态为 `UNKNOWN`。 |
| PD-406 | 妻类"持公民之妻 LTSVP 超过 12 个月"、子女类"持相关准证超过 12 个月"是否须连续、中断如何处理。SRC-505 §5.1(d) p18、§5.3(d) p20 | 当前连续持有超过 12 个月为 `MET`；只有累计超过 12 个月时为 `UNKNOWN`。 |
| PD-407 | 夫类与 WAS 类"连续 5 年、中断不得超过 6 个月"指单次空档还是累计；境外停留、换雇主的空档是否算中断。SRC-505 §5.2(d) p19、§5.4(b) p21；SRC-527 p5 | 单次空档超过 6 个月从空档后重新起算；6 个月以内的空档不重新起算：不计空档的持有日数已不少于申请日前 5 年的日数时为 `MET`，须把空档也算作持有才满 5 年时为 `UNKNOWN`，最早日期按不计空档推算（审核 review113-1）。多次空档各不超过 6 个月但合计超过 6 个月时，按单次计已满、按累计计未满为 `UNKNOWN`；按累计读法只取其后空档合计不超过 6 个月的起点，最早日期取两种读法都满足之日（审核 review113-2）。 |
| PD-408 | WAS 类的领域认可：由哪个监管机构出具何种证明、附录 B2 关键职业是否必须、投资者标准。SRC-505 §5.4(c) p21、附录 B1–B2 p53–56 | 有监管机构认可证明为 `MET`，其余 `UNKNOWN`。 |
| PD-409 | 子女类只限亲生子女（"anak kandung"）：依法收养的子女是否视同亲生，指南未写明；子女类清单没有收养或继亲文件，WAS 清单却列有 JPN 收养证明。SRC-505 §4 p17、§5.3(c) p20、附录 C2 p60、附录 C3 辅助文件第 16 项 p61；SRC-506 §4(b) p16；SRC-508 Category 3 | 永久居留子女类与 REP 子女：继子女不是亲生子女，为 `NOT_MET`；养子女为 `UNKNOWN`（审核 review113-1），提示 Residence Pass Category 3。 |
| PD-410 | 永久居留的 2 名公民推荐人资格未列；担保人在审理中死亡或离婚的处理只见上诉阶段表格。SRC-505 附录 C1 p59、C3 p61；SRC-511 更换担保人表 | 只检查人数与担保人能否同到场；更换担保人不建模。这两点不改变判定，不挂在条件上；未填人数或担保人时为 `UNKNOWN`（审核 review113-3）。 |
| PD-411 | WAS 押金表（SRC-505 附录 B3 p57，REP 指南 Lampiran 9 p36 同表）与担保金表分档不同。移民局担保金表（SRC-510）把日本、韩国、澳门、香港同时列在 RM1,000 与 RM750 两档，没有列孟加拉、印度、巴基斯坦、菲律宾、缅甸、斯里兰卡、尼泊尔，也未写适用的准证类别；MDEC 同名的 Personal/Security Bond 费率表（SRC-528 v11 Section D Q2 p15）把这四地列为 RM1,000、这七国列为 RM750，其余档位与 SRC-510 相同；押金表 B3 与 Lampiran 9 也把这七国列为 RM750 | 押金按 B3（WAS 与 REP 家属）取值。公民配偶 LTSVP 担保金：两表一致的档位给金额，这十一个国家或地区属冲突档位，不给金额、结果 `UNKNOWN`（审核 review113-1）。DE Rantau 担保金只按 MDEC 表取值。 |
| PD-412 | 永久居留持有人在境外超过 6 个月，新的 Permit Masuk 通知印章暂缓并调查，没有固定的注销规则。SRC-505 §11.6 p29 | 获批后事项提示"暂缓印章并调查"。 |
| PD-413 | 永久居留地域效力：指南免责声明说沙巴、砂拉越登记者只在两州有效（p15），§14.5 又说可在半岛与纳闽居留（p33）。归化居住计算中凭准证居留的期间须部长同意才计入，部长的一般同意未公开（SRC-500 附表二第三部分 s.20(2)(c) p373）；为教育或其他原因的出境须部长批准才计入（s.20(1)(b)、(e) p372–373）；Art. 19(2) 特殊情形无公开准则（SRC-516 p2–3） | 公民身份居住按永久居留期间计算，永久居留自 Permit Masuk 签发日起算（获批后先改现持准证效期、缴费后才签发，期间仍凭准证居留：SRC-503 s.10(2) p18；SRC-505 §9.3 p26、§10.1–10.5 p28）；教育与其他原因的长期出境同样处理，只有计入准证期间或须部长批准、指定的出境才满足时为 `UNKNOWN`；未填出境记录，或未持永久居留而未填准证时也为 `UNKNOWN`（审核 review113-1）。未持永久居留时，按已录入的准证以后经部长同意可能满足的，年限状态为 `UNKNOWN`、不给日期，连同全部已录入准证也永远不满足时才为 `NOT_MET`（审核 review113-4）。地域效力在获批后事项中注明冲突。 |
| PD-414 | 马来语知识测试（UPBM）的形式、及格线、费用与豁免。SRC-500 Art. 19(1)(c) p44；SRC-516 p2 | `UNKNOWN`，只展示自评。 |
| PD-415 | "berkelakuan baik"（品格良好）没有定义；境外记录、交通罚款、轻罪的影响与期限。SRC-500 Art. 15(1)(b) p39、Art. 19(1)(b) p44；SRC-503 s.8(3)(d) p13 | 已知判决提示风险，结果 `UNKNOWN`。 |
| PD-416 | 官方资料未给出公民身份申请处理时限或最晚登记日期（SRC-515 “How can I expedite my citizenship application?”）。Art. 18(1) 以实际登记年龄确定是否须先宣誓（SRC-500 p42）。永久居留 6 个月为目标而非法定期限（SRC-505 §7.1 p24）。 | 时间线只作参考，批准结果 `UNKNOWN`。修正案栏的新登记申请以模拟递交日为可能登记日的下界，仍在审的申请以模拟日为下界，缺答时兼顾两者。所有可能登记日均已达宣誓门槛时按宣誓意愿核对。无最晚登记日时，递交时未达门槛者可能在门槛前或达门槛后登记，结果会因登记日而异时输出 `UNKNOWN` 并说明两种情形。 |
| PD-417 | Act A1752 已御准刊宪，生效日未定（SRC-502 修订表"NOT YET IN FORCE"）。生效后 Art. 15(1) 加马来语、15(2)、15A、19 年龄 21→18、26(2) 改自取得公民身份起算（SRC-501 ss.2–3、6、8 p3–6）；生效前已递交、生效时仍待审的申请按旧法（s.12(2) p8） | 现行法律一栏：生效日公布前一律按旧法判断，结果附修正案说明。任务 153 起结果页另列"修正案生效后"一栏（规则集 `my.constitution-amendment-2025`，`ANNOUNCED_NOT_IN_FORCE`，不填 `effectiveFrom`），假设修正案在模拟日期已生效；s.1(2) 允许不同条文分别指定生效日，本栏假设各条同日生效。实际生效日为 `UNKNOWN`。本栏对模拟日当天或之后递交的申请按新申请评估；仅对原递交日早于模拟日且仍在审的申请按 s.12(2) 作保留评估。待最高元首刊宪公布生效日。 |
| PD-418 | Art. 15(1) 宪法未写须先取得永久居留，JPN 清单把 MyPR 标为"mandatori"，注 5 又把"mandatori"定义为曾持有者须交（SRC-513 清单第 2(a) 项）；放弃原国籍的时限与证明（SRC-516 p3 建议设期限） | 居住按永久居留期间计算，只有计入准证期间才满足时为 `UNKNOWN`，以后才可能如此满足时年限状态也为 `UNKNOWN`（审核 review113-4）；放弃时限 `UNKNOWN`。 |
| PD-419 | Art. 19 证书费 RM200（默迪卡日 1957-08-31 在联邦）与 RM300 的区分，JPN 页面无生效日期或调整规则；规定表格与收费的 Citizenship Rules 1964 未取得官方原文，公民身份各项费用只据 JPN 页面。SRC-512 Fees；SRC-513 Fees；SRC-514 Fees | 未答"默迪卡日在联邦"时按 RM300 展示，并标待确认。 |
| PD-420 | MM2H 50 岁以上是否免每年 90 天停留：官网写 50 岁以下须停留（SRC-524 申请规定 03、总表），资格条件原文未单列 50 岁以上（SRC-517 p3、p8、p13） | 50 岁及以上每年在马达 90 天为 `MET`；未达 90 天或未填为 `UNKNOWN` 并注明出处差异（审核 review113-1）。每年达 90 天时不论年龄、未填生日也为 `MET`（审核 review113-2）。只在已填天数且不足 90 天时挂本项，未填天数时为 `UNKNOWN`、不挂（审核 review113-4）。 |
| PD-421 | MM2H 子女上限 34 岁（SRC-517 p4、SRC-524）与 35 岁（SRC-521）；定存提取"获批后"（SRC-517 p2）与"1 年后"（SRC-521） | 采用 SRC-517，注明冲突。 |
| PD-422 | MM2H 各项费用的叠加关系（参与费、条例准证费、系统处理费、续签费）与健康保险最低保额。SRC-517、SRC-518、SRC-504 p5–6、SRC-523、SRC-520 p12 | 分项展示，各项不相加；条例准证费拆成签发处理费与年费两项，同一项按主申请人与所填受养人人数相加（审核 review113-1），金额确定时为 `MET`，只在未填受养人人数时为 `UNKNOWN`、不挂本项。续签费原文写"untuk prinsipal dan tanggungan"（SRC-517 p6、p11、p16；SRC-518 p5），按人还是合计、续签时是否另收条例准证费未写明，`my.pass.term` 为 `UNKNOWN` 并挂本项。健康保险原文只要求马来西亚或外国保险公司承保、全球保障（SRC-520 p12 注），未写最低保额，按有无判断（审核 review113-2）。 |
| PD-423 | SEZ/SFZ 类购房底价由柔佛州政策决定，无公开数字。SRC-518 p2；SRC-522 第 B 点 p1 | 购房价 `UNKNOWN`。 |
| PD-424 | PVIP 的参与费、定存、收入门槛、准证期限、受养人等全部参数：官网 pvip.imi.gov.my 无法连接，没有官方快照。永久居留指南只确认 PVIP 持有人不得申请 WAS 类、持有期间不计入（SRC-505 §2.5 p12、§3.15 p14） | 不写数字，路径为 `UNKNOWN`。 |
| PD-425 | RP-T 申请费；RM15,000 薪资门槛在 2026-06-01 EP 新政后是否调整；RP-T 续期规则。SRC-525；SRC-527 p6 | 用 SRC-525 现行值，费用 `UNKNOWN`。 |
| PD-426 | DE Rantau 科技类新门槛 USD36,000 按递交日还是续签日适用（第 11 版页眉"Nov 1, 2026"，第 10 版为 USD24,000）；DE Rantau（专业访问准证）期间能否与后续 EP 合并计入 WAS 的 5 年。SRC-528；SRC-505 §5.4(b) p21 | 递交日在 2026-11-01 或之后用 USD36,000，之前用 USD24,000；合并计算 `UNKNOWN`。问卷不区分 DE Rantau 与其他专业访问准证，WAS 年限按专业访问准证单独、或其余准证合并分别计算；只有把专业访问准证与其余准证合并才满 5 年时为 `UNKNOWN`，只有合并才更早的日期不作最早日期，改在说明里列出（复查 recheck-91 问题 1）；分组计算时，已录入另一组准证接续的，不假设原准证续签；合并还要靠 6 个月以内的中断时同时挂 PD-407（审核 review131-1）。 |
| PD-427 | 公民配偶 LTSVP 首次与续签获批期限的实际规则；RM90／年是否适用于普通公民配偶（只见于 REP 指南）。SRC-509 LTSVP Introduction；SRC-506 §11.1 p25 | 期限按用户填写；费用注明"REP 指南所载"。 |
| PD-428 | 公民之妻、之夫改持 Residence Pass Category 3 后，是否仍算持公民配偶 LTSVP（妻须超过 12 个月且递交时有效，夫须连续 5 年）。SRC-505 §5.1(d) p18、§5.2(d) p19；SRC-508 | 两类同口径（审核 review113-1）：只有把 Residence Pass 期间与公民配偶 LTSVP 合并后申请日仍有效且达到所需时间（妻超过 12 个月，夫连续 5 年、中断按 PD-407）时为 `UNKNOWN`；合并后申请日没有有效准证或仍不足时按原文为 `NOT_MET`；申请日只持 Residence Pass 时年限状态为 `UNKNOWN`、不给日期（审核 review113-2）。提示两条路线并行的风险。 |
| PD-429 | 引擎的计日口径：出境"少于 6 个月"按历月判断，返回日早于出境日加 6 个月为短期出境；"至少 N 年""超过 12 个月"按周年日判断；归化"12 年内累计 10 年"按申请日前 10 个历年的日数比较；Residence Pass 的长期准证年数是否须连续未写。SRC-500 Art. 19(3) p46、附表二第三部分 s.20(1)(a) p372；SRC-505 §5.1(d) p18；SRC-508 | 按上述口径计算，不因口径本身输出 `UNKNOWN`；Residence Pass 年数只在累计满足、连续不满足时为 `UNKNOWN`。 |
| PD-430 | DE Rantau 年龄与收入的边界：Section A Q8 写主申请人须"over eighteen (18) years old"，18 岁生日当天是否符合未写明；Section A Q3 写"The minimum annual income is USD36,000 / USD60,000"（第 10 版为 USD24,000），Section B Q3–Q4 写">USD36,000 / >USD60,000"（第 10 版">USD24,000"），收入恰为门槛时前后不一致。SRC-528 v11 Section A Q3 p1、Q8 p2、Section B Q3 p4、Q4 p5；v10 Section A Q3 p1、Section B Q3 p4 | 18 岁生日之后、收入高于门槛为 `MET`；18 岁生日当天、收入恰为门槛为 `UNKNOWN`（审核 review113-1）。 |
| PD-431 | RP-T"Has worked in Malaysia for a minimum of three (3) consecutive years"未限定准证种类；持公民配偶 LTSVP、Residence Pass 等可工作的准证期间能否计入，引擎也不问持其他准证期间是否实际工作。SRC-525 Eligibility | 连续持就业准证满 3 年为 `MET`；连同其他准证连续在马满 3 年而就业准证不足 3 年为 `UNKNOWN`（审核 review113-1）。 |
| PD-434 | 完全外国人类（WAS）"tiada hubungan kekeluargaan dengan warganegara Malaysia"中"亲属关系"的范围：指南未定义，公民的养父母、公婆等问卷未逐项列出的亲属关系是否使申请人不属 WAS 未写明。SRC-505 §3.11 p14、§5.4 p21 | 问卷"与马来西亚公民有上面未列的亲属关系"一项送 `other-citizen-family`，WAS 类别为 `UNKNOWN` 并挂本项；Residence Pass 遇到同一答案时类别为 `UNKNOWN`、不挂本项（SRC-508 第 3 类已列出公婆等情形，只是问卷未逐项询问）。答"与马来西亚公民没有任何亲属关系"仍为 `MET`（审核 review114-6）。 |

## 日本永住取消与职权变更（任务 152）

自 2027-04-01 起施行的入管法第22条の4第1項第8・9号与第22条の6（SRC-441、SRC-555），运用见 SRC-630、SRC-631。

模拟器按作答时的维持评估日或拟递交日与模拟日中较早的一天保存每项证据日（E）。无事由答项（含第二栏使用的「无刑事记录」）只有在当前评估日 ≤ E ≤ 当前模拟日时可用。已报告的事实须在当前评估日和模拟日均已到 E 时才可用。时间覆盖不足时为 `UNKNOWN`。改期、保存、分享和回读保留原答案与 E，重填时才更新。旧档缺 E 时沿用原模拟日保守判断，无事由答项仅用于原模拟日的评估且该日须已到，较早评估中的已报告事实须有独立的施行前或获批前时间依据。

| ID | 事项 | 出处 | 如何评估 |
|---|---|---|---|
| PD-500 | 永住者在 2027-04-01 前已被判处第9号所列罪名的拘禁刑，施行后是否构成第9号取消事由。修正法附則没有经过措置；指南对第8号写明施行前的故意不缴可该当（注2），对第9号只把永住许可后（含施行前）的拘禁刑前科作为取消与变更判断的考虑因素。 | SRC-441 第22条の4第1項第9号、附則；SRC-630 第2の2 注2（p6）、第4の2(3)（p11） | 施行后评估"持永住期间、2027-04-01 前被判"的记录时，第9号一项为 `UNKNOWN`。 |
| PD-501 | 第8或第9号事由成立后，是否拟取消、最终职权变更还是取消、变更后的在留资格与期间由法务大臣个案判断。适用第8号两种事由时须充分考虑过往缴费和当前生活等情况。 | SRC-441 第22条の6第1項、附則第25条；SRC-630 第4の1–3（p9–p11）；SRC-631 Q12、Q17 | 有事由成立时，处分为 `UNKNOWN`。事由本身待确认时携带该事由对应的 PD；适用范围内，只有两项第8号和第9号都在有效证据覆盖下确认无事由时，第22条の6才标为不适用。明确除外和施行前的维持评估沿用不适用。 |
| PD-502 | 取得永住后、施行前已结束的第8号前段义务违反，施行后如何处理。指南的注2只处理故意不缴公租公課。 | SRC-441 第22条の4第1項第8号、附則；SRC-630 第2の1（p3–p5）、第2の2 注2（p6） | 施行后评估此类记录时，义务一项为 `UNKNOWN`。 |
| PD-503 | 持永住期间的具体义务是否适用、未履行是否有正当理由，以及发生时间。单一在留卡答案不能覆盖第8号前段。 | SRC-441 第22条の4第1項第8号、第23条第1–3項、第5項；SRC-630 第2の1（p3–p5）；SRC-631 Q8 | 事实不足时为 `UNKNOWN`，提示核对义务范围、适用例外与时间。「未违反」要求评估日 ≤ 证据日 ≤ 模拟日，「施行后已确认违反」还要求证据日已到施行日。评估日已到施行日且有可用的施行前已结束违反记录时，适用 PD-502。 |
| PD-504 | 持永住期间的欠缴范围与故意认定，包括知悉支付义务、支付意愿、个人申报、实际掌管的法人和欠缴经过。 | SRC-441 第22条の4第1項第8号、附則第25条；SRC-630 第2の2（p5–p7）；SRC-631 Q9、Q10、Q17 | 三项个人缴费和欠缴原因不能单独排除或证明故意不缴。其他公租公課与欠缴原因各按自身的证据日核对。没有其他问题、按约分期等可排除事由的答项要求评估日 ≤ 证据日 ≤ 模拟日。已报告的其他问题或可能故意不缴的事实在评估日或模拟日回退到证据日前时为 `UNKNOWN`。旧档可依据持永住者已确认在获批前结清的记录排除该笔，其他公租公課须另行核对。 |
| PD-505 | 申请阶段无法确认第8号所需的持永住期间事实。指南注2仅明确覆盖永住许可后至施行前的故意不缴，于施行后判明的情况。 | SRC-441 第22条の4第1項第8号；SRC-630 第2の1（p3–p5）、第2の2 注2（p6） | 尚未持有永住且未被明确除外时，第8号两项批准后检查为 `UNKNOWN`。获批前已结清的欠缴不会归入获批后的取消事由。 |
| PD-506 | 当事人是否在持永住期间因第9号所列罪名被判拘禁刑，现有记录未确认刑罚种类、罪名、判处时间或当时的在留资格。 | SRC-441 第22条の4第1項第9号；SRC-630 第2の3（p7）；SRC-631 Q11 | 信息不足时为 `UNKNOWN`。第二栏凡得出没有第9号事由的刑事记录答项，均要求评估日 ≤ 证据日 ≤ 模拟日。拘禁刑采用罪名与时间子答项的证据日。缺证据日的旧答项仅在原模拟日可确认没有事由，并且该日不能晚于当前模拟日。「施行后被判」还要求证据日已到施行日。评估日已到施行日且有可用的施行前持永住期间判刑记录时，另见 PD-500。申请阶段这一项为 `MET` 时仅描述当前已知记录，获批后按届时事实判断。 |

## 马来西亚宪法修正案一栏（任务 153）

"修正案生效后"一栏（Act A1752，SRC-501）新增的待定事项。原文逐条核对于 2026-11-29。

| ID | 事项与来源 | 当前结果与解锁条件 |
|---|---|---|
| PD-510 | 保留条款 s.12(1) 的适用范围。原文写生效前出生者"status of citizenship"在生效日按未修正的第三部分处理（SRC-501 s.12(1) p8），没写这是否只指出生时依法取得的公民身份（附表二第二部分），还是也包括生效后才提出的登记与归化申请；若是后者，生效时已出生的人（包括未满 18 岁时登记、受新 Art. 18(1a) 约束的人）仍按 21 岁、无马来语要求等旧条文。生效日未定（PD-417），也无法判断申请人是否在生效前出生。s.12(2)（已递交、仍待审的申请按旧法）写得清楚，不在此列。 | 第二栏的三条公民身份路径各算两种读法：按修正后的条文，和按未修正的条文。两种读法结论相同的条件照常给结论；不同的（如 18–20 岁的归化年龄、18–20 岁的子女登记年龄、公民之妻的马来语要求）输出 `UNKNOWN` 并列出两种结论；年限与最早日期在两种读法下不同时也为 `UNKNOWN`。获批后发生的事实（子女登记的新宣誓义务、公民之妻褫夺期限的起算点）适用哪种条文，s.12 也没写明：获批后说明与 Art. 15A 的年龄按两种条文并列并附本 PD。没有在审申请时，两种读法的年限日期不同时分别说明最早日期、无可申请日期或日期待确认。问卷答该路径已有在审申请且原递交日早于模拟日时，按 s.12(2) 用未修正的条文，以原递交日核对年龄与居住年限（SRC-500 Art. 15(1)–(2) p39、Art. 19(1) p44 和 Art. 19(3) p46）。原申请的时间条件保留递交日判定，不推算未来达标日。原递交日为模拟日当天或之后时，按新申请评估并说明 s.12(2) 的日期边界。缺原递交日时核对模拟日以前的可能递交时点；缺是否在审时再与两种新申请读法核对。各情形都支持同一结论时保留该结论，有分歧或证据不足时输出 `UNKNOWN`，仅在日期也一致时显示日期。Art. 18(1) 宣誓门槛在两种条文下均按实际登记年龄判断（SRC-500 p42，登记日期未定见 PD-416）。待政府公告、国民登记局指引或法院解释。 |
| PD-511 | 新 Art. 15(1)(c)"adequate knowledge of the Malay language"对公民之妻如何评估：是否同样用马来语知识测试（UPBM）、及格线与豁免均未公布（SRC-501 s.2(a)(iii) p4；归化的同类要求见 PD-414）。 | 第二栏公民之妻登记的马来语条件为 `UNKNOWN`。问卷供模拟器记录自评，并提示官方评估方式尚未公布。待国民登记局公布评估方式。 |

## 澳大利亚访客签证原申请日与入籍费用（任务 162）

| ID | 待确认项 | 原文定位 | 引擎处理 |
|---|---|---|---|
| PD-550 | 访客签证原申请日、最近入境后的持有记录、8503 豁免时点及旧待批答案对应的签证 | SRC-560 s 2、Sch 1 items 1–6、Sch 13 cl 17101 规定按原申请日判断强制附加 8503。SRC-069 ss 41(2A)、46(1A)(a)–(d)、82(2) 与 SRC-680 vol 1 regs 2.05(4)、(4AA)、(4AB)、2.07AG(1) 分别规定近期持签和获豁免后的类别限制。SRC-681 Check your visa、After you request a waiver 指向批签信、VEVO 和正式决定。 | 缺失、矛盾、日内先后不明或旧待批答案无法对应同一份签证时，受影响的检查为 `UNKNOWN`。例如，拟境内递交日同日出境返澳，且递交在返澳前后会改变最近入境后的持签结论；或正式豁免决定与递交同日。正式决定能明确对应旧待批签证时按决定日核对。只要一份已知适用的签证明确在该次递交时未获豁免，即为 `NOT_MET`。唯一相关签证且已明确待批时，不要求批准证据日期。逐签证的“已确认未获豁免”涵盖从未请求、请求被拒及仍在等候决定，前提是该次递交时确认无适用的已批准豁免。状态或获准依据未确认可留空。获准日期用于核对已批准决定是否在递交前生效；旧版随“未获豁免”填写的获准日期保留在本机，评估与分享均略过。未获准的确认日期见 PD-578。改革前的 600 仍需核对个案 8503 条件。reg 2.07AG(1) 独立于最近入境日期，境外适用性见 PD-455。 |
| PD-551 | 入籍重申是否因前次仅在居住要求上被拒且及时重申而免缴 | SRC-209 Sch 3 items 7–8、10、13–18。免缴须核对新旧申请类别、前次拒绝原因，以及拒绝日和首次满足居住条件的日期。Item 8 没有参加过入籍考试的要求。 | 原问卷只记录带考试的前次申请，无法排除 items 7–8。预算推进的日期中，金额为正且重申免缴未能排除时保持 `UNKNOWN`，金额作为未适用该免缴时的预算。已有证据确认 items 5、6、9 或 15 免缴时，费用为零。 |
| PD-552 | 155／157 纸质递交附加费豁免 | SRC-680 vol 1 reg 2.12C(7)–(9)、Sch 1 item 1128(2)，SRC-700 p 1 para 2(a)–(b)、p 2 Schedule items 1–2、5、7–10。 | 已知为前澳大利亚公民，或确认拟递交日符合任一豁免时，只计基础费。纸质递交且确认当日排除全部豁免时才计附加费。缺答、未核实或证据日与拟递交日不一致时，纸质递交预算为 `UNKNOWN`。 |
| PD-553 | 配偶签一般费档及特殊递交类别 | SRC-680 vol 1 reg 2.12C(2)、Sch 1 items 1124B(2)、1129(2)、1214C(2)、1220A(2)，SRC-600 reg 2.12C(10)–(11)。 | 预算核对日推进区间内，境内或境外一般费档需要对应合并递交日的确认，包含排除 subclass 445 免缴和其他特殊费档。未确认时只给一般费档估算，状态为 `UNKNOWN`。 |
| PD-554 | 技术类签证主申请人第二期费用证据 | SRC-680 vol 1 Sch 1 items 1114B(2)(b)、1137(4)、(4K)、1138(2)(b)、1139(2)(b)、1113(2)(b)，同版 vol 2 cls 186.311、189.311、190.311、191.311 和 vol 3 cl 858.321 列副申免费条件。 | 预算核对日推进区间内，按拟递交时的年龄及 Functional English 证据核对主申。186 可另用适用宗教提名豁免或正式应缴评定。未确认收费评定、缺少免费证据或只确认尚未收到应缴评定时，家庭总额为 `UNKNOWN`。 |

## 日本 · 家族滞在的担保资格（任务 160、172、180、183、187）

| PD | 待定事项 | 来源 | 对引擎的影响 |
|---|---|---|---|
| PD-540 | 施行前递交、施行时在审的普通家族滞在申请，由哪套规则作出处分。 | SRC-672 附則第1、3、7、8、23条，SRC-555 政令第340号 p1，SRC-673 第2节印刷 p2（PDF p3）。 | 施行时未处分且无明确过渡依据时，无论模拟日仍在审或已获处分，路径汇总与过渡检查均为 `UNKNOWN`。递交日的资格检查仍供参考。确认施行前已处分，按处分日适用的规则核对；同时申请 COE 时取该次递交时拟取得的担保资格，其他情形取处分日实际持有的资格。缺适用的担保资格证据时，资格检查为 `UNKNOWN`。旧技能実習申请特例见 PD-566；同时申请 COE 又跨课程条文变更的情形见 PD-605。 |
| PD-565 | 施行前递交，模拟日答已获处分，但未能确认处分日期。 | SRC-672 附則第1、8条，SRC-555 政令第340号 p1。 | 处分日期应介于递交日和模拟日之间，含边界。日期缺失或与该申请日期不符时，不能判断施行时是否在审，汇总与过渡检查为 `UNKNOWN`。 |
| PD-566 | 家属申请人本人从旧技能実習申请变更时，怎样将施行后新设立的担保资格放进旧例。 | SRC-672 第1条（別表第一の二及第一の四），附則第7条、第8条第2項第1号。 | 已确认家属申请人以旧技能実習在日居留、施行前申请变更且施行时尚未处分时，按旧例核对担保资格。处分时担保人只持施行后新设立资格且原文未明示其在旧例下的处理时，资格核对为 `UNKNOWN`。 |
| PD-567 | 留学担保人课程的历史归类及上陆基准未明确的个案。 | SRC-724、SRC-725、SRC-452 本則的表「家族滞在」、「留学」第1号イ・ロ・ハ；SRC-741 令和6年法務省令第33号附則第1、3、4条；SRC-742 本則表及改正附則；SRC-706 Q41。 | 2016-07-22 至 2024-04-26 改定前按当时第1号イ、ロ核对。仅知「日本語教育機関」时，旧规下须核实课程类别。2024-04-26 起按评估日对应的分类和 Q41。2026-04-01 版区分専攻科的第1号イ与第1号ハ情形。已确认在适用范围外且家属赴日时为 `NOT_MET`。缺课程分类、此类担保人的家属赴日事实不清或办理境内申请时仍为 `UNKNOWN`。e-Gov 未列出 2016-07-22 前各日期的完整施行版本，日本法令索引列出相关修订，查到的文科省资料为入管法对照及留学分类，缺平成27年法務省令第59号施行后的最后一版及更早的连续版本中「家族滞在」和「留学」两栏的完整原文，评估日早于已核实版本时为 `UNKNOWN`。 |
| PD-593 | 按另一版上陆基准省令确认过留学担保人课程在家族滞在的范围内或范围外，或缺少跨版个案的适用依据。 | SRC-110 第7条第1項第2号、第7条の2第1項；SRC-724、SRC-725、SRC-741、SRC-742 本則的表「家族滞在」及「留学」第1号イ・ロ・ハ；SRC-741 改正附則第1、3、4条；SRC-742 改正附則；SRC-673 第2节印刷 p2（PDF p3）。 | 跨课程条文有改动的版本时，范围内与范围外的旧答均不能证明新版本的分类，担保资格为 `UNKNOWN`，可核实后重答。仅改期保留原答，回到条文相同的版本时可沿用。无版本记录的旧草稿和链接按原情景打开时沿用已有答项，编辑改变适用版本前记录原情景的版本。递交日至模拟日跨课程版本时，已知处分日可用于核对当天的课程条文。处分日缺失继续显示递交日的模拟检查。境内申请或个案适用规则缺证据时仍待主管机关确认。叠加过渡见 PD-605。 |
| PD-605 | 同时申请留学和家族滞在 COE，递交与处分跨课程改定和 2027 年入管法施行日，普通家族滞在整体处分适用哪套过渡规则。 | SRC-110 第7条第1項第2号、第7条の2第1項；SRC-672 附則第1、3、7、8、23条；SRC-673 第2节印刷 p2（PDF p3）；SRC-742 本則表及附則；SRC-760 本則表及令和7年法務省令第45号附則第1、5、6条；SRC-761 第13、14条及附則。 | 案例的处分日课程条文与 SRC-742 同组，可按处分日版确定范围内或范围外；课程答项未按该组确认时，课程子检查为 `UNKNOWN` 并提示重新确认。原文未明确普通跨施行日申请的整体处分过渡规则，路径及过渡检查仍为 `UNKNOWN`，须查主管机关实际依据。缺有效处分日时见 PD-540、PD-565。 |

## 新西兰澳大利亚到埠居民签证转永居（任务 161）

| ID | 事项与来源 | 当前结果与解锁条件 |
|---|---|---|
| PD-545 | RV3.20.1(b) 提到可按 RV2 申请永久居民签证，但没有把多次到埠获签变成一段连续持签期，也没有给出仅凭出入境日推算准予变更、生效、签证失效和重新获签的办法。RV2.5(a) 要求连续持同一张签证。见 SRC-676 RV2.5(a)–(b)、SRC-677 RV3.20.1、SRC-678 R5.30.1 及 SRC-575。 | 缺申请依据且已有的获批与入境记录无法排除澳大利亚到埠签证时，`NZ-P2-1` 为 `UNKNOWN`。仅有境内获批且行程里没有获批日的返境记录时，仍可能是首次以居民身份到埠获签。旅行条件题和入籍题各用于自身判断。按 INZ 的获批、旅行条件和实际失效记录核实。已核实实际失效日且行程显示此后至拟递交日仍在境外时，可核对同一张签证的持签期和宽限；若超出核实范围且无法排除其后返境，相关核对为 `UNKNOWN`。 |
| PD-546 | RV2.5.1、RV2.5.5(a)、RV2.5.20(a) 与 RV1.15.5 按实际在境且持居民身份的日期计数，条文没有规定每次入境都可视为居民，也没有赋予行程本身证明签证类别或批准变更的作用。见 SRC-676、SRC-678、SRC-679。 | 两段窗口分别核实居民在境日。按 RV1.15.5 计入合资格的离境日，已离境尚未返回时可留空返境日。窗口涉及最近一张到埠签证获批前的居留时，须核对相应的返境和居民身份记录。RV2.5.20(a) 的主申在境条件只看最近一段，原申请随同家属另按各自的两年总天数核对。可用 INZ 的签证和出入境记录补齐资料。 |
| PD-547 | RV2.5(a)(ii) 明确了已失效签证的持签期和申请宽限。RV1.25 用不再持居民签证的人描述 former-holder 场景，未明说已获新签、仍在旧签宽限内的人可否按该条援引已失效的前一张签证。见 SRC-676 RV2.5(a)(ii)、SRC-230 RV1.25。 | 若新签自身不达连续持签要求，且按日期仍可能有一张满足持签期、在宽限内失效的前签，`NZ-P2-1` 为 `UNKNOWN`。待 INZ 确认重新获签后的适用范围及核对前签记录。 |

永居承诺证明的滚动窗口资料不足沿用 PD-222。SRC-676 RV2.5.5(b) 和 SRC-679 RV1.15.10(a)–(d) 要核对税务确认和双重征税协定。SRC-676 RV2.5.15(a)–(c) 要核对递交前的经营期间及认证账目，RV2.5.20(a)(i)、(d) 要核对递交前的随同家属在境及合格就业。各答项分别记录截至日期。改期后仍缺对应决定性证据时保留 `UNKNOWN`，其他已满足的承诺方式仍可独立成立。

## 英国 Student 资金证明（任务 175）

| 编号 | 待确认事项 | 来源与处理 |
| --- | --- | --- |
| PD-573 | 早于已核对档位的 Student 申请 | SRC-716 Implementation、APP ST3–ST5 与 SRC-048 Implementation、APP ST8–ST10 给出已覆盖的两次修订及过渡。更早的申请须核对其时适用的规则和过渡，超出两档时为 UNKNOWN，避免把 HC 584 的直接前一档套到所有历史记录。 |
| PD-574 | 资金证明资料不全 | SRC-051 ST 12.1–12.6、SRC-715 FIN 1–5、7–9。按已确认的合资格金额、证据日期、CAS 及缴款凭证核对递交日。旧答卷若只有余额截止日，依赖账户资金时须补填同一份证明的文件日期。分享按原情景保留适用答项，切换至新情景后如缺决定性资料，提示补填并输出 `UNKNOWN`。SRC-051 ST 22.1 的差异化举证只影响递交时是否附证明，主管机关仍可索取。文件日期与余额截止日的窗口差异见 PD-590，换汇见 PD-591，决定日余额见 PD-592。 |

## 英国 Student 账户证明日期（任务 182）

| 编号 | 待确认事项 | 来源与处理 |
| --- | --- | --- |
| PD-590 | Student 账户证据窗口的两端 | SRC-715 FIN 7.1 按字面以最新文件日期核对递交前 31 天，包括递交前第 31 天，截至递交前一日。FIN 7.2–7.3 以同一文件的余额截止日确认完整持有期。Home Office 通用指引 SRC-740 §10（`#bookmark51`）的文件日期可读作覆盖递交当天，Student 个案指引 SRC-052（`#student-financial-requirement`）另以持有期结束日核对窗口远端。并行核对两种口径；文件日期等于递交日或持有期在窗口远端以外而使资金汇总结论不同时，列出各自结论及 `UNKNOWN`，待主管机关核实。 |
| PD-591 | 改期后的外币账户余额 | SRC-715 FIN 1.1–1.3（`#currency`）按实际递交日的适用汇率换算。外币折算只在确认日期与当前递交日一致时计入，英镑原额可按其证据日期独立核对。改期保留原金额及确认，回到原日可恢复。若在别的递交日修改该金额，原确认失效，回到原日也需重新确认。缺确认且其他资金不足时为 `UNKNOWN`。旧草稿和旧分享若同时缺少 `cashAmountBasis` 与 `cashAmountOn`，为兼容既有结果，在原递交日仍按其中填报的英镑金额及其他证据判断。新表单明确选择金额待确认时，若其他资金不足，显示 `UNKNOWN`。旧记录实际采用的币种与汇率仍需核实。 |
| PD-592 | 决定日账户余额显著低于所需金额 | 递交日资金达标且结论依赖账户资金时，结果附上 SRC-051 ST 12.7 的双语提示。若决定日申请人账户中的资金降至显著低于 ST 12.3 所需金额，决定者须确认支出用于未付学费、住宿订金或拟在英国就读课程的其他相关费用。原文及 SRC-052 的资金要求段未规定金额或比例阈值，显著程度与支出用途仍由决定者按个案核实。递交日资金判定沿用原有状态。 |

## 新西兰改期后的证据与矛盾行程（任务 170）

| ID | 事项与来源 | 当前结果与解锁条件 |
|---|---|---|
| PD-563 | 同一离境日记录既有已返境行程，又有未返境行程，但缺少证据确认它们是否为两次离境。SRC-676 RV2.5(a)(ii)、RV2.5.1 和 SRC-679 RV1.15.5 要核对实际失效和居民在境期间，未规定两条矛盾自报记录孰先。SRC-705 的 Tell us what you need → I would like to request 提供查询本人出入境记录的渠道。 | 一行显示当天已返境，且申请人确认在其后再次离境，按两次出行核对。确认只用于对应的离境日。更正到另一个共同日期时重新询问。分享保留所选路径的日期答复，包括改期或补填返境日后暂不适用的记录。选 PRV 时，随同人的确认按随同关系和原申请角色保留，包括主申已获 PRV、回拨到获批前才重新评估的成员。本机草稿也保留当前路径、关系或角色不适用的随同人的答复。恢复原行程且确认仍适用时，可从本机草稿或已携带确认的链接恢复原答复。旧草稿与旧链接仍可读取。依赖该人的行程才能确定的宽限、居民在境天数等为 `UNKNOWN`，保留可独立判断的条件。按 INZ 出入境及签证记录更正。 |
| PD-564 | 改期后原税务证据是否覆盖新的拟递交窗口。SRC-676 RV2.5.5(b)、SRC-679 RV1.15.10(a)–(d) 要核对整段期间内的税务居民身份和税收协定影响，单凭原窗口的确认无法得知证据的实际覆盖范围。 | 本机独立保留 IRD 确认及税收协定答项，只在匹配窗口时参与评估及分享。新窗口缺少决定性证据时，沿用 PD-222 的 `UNKNOWN`；可按新窗口重核证据，或按其他已满足的承诺方式判断。 |

## 澳大利亚逐签证未获豁免的确认日期（任务 179）

| ID | 待确认项 | 原文定位 | 引擎处理 |
|---|---|---|---|
| PD-578 | 某次拟递交时确认未获 8503 豁免，改期后是否仍未获准。 | SRC-069 s 46(1A)(a)–(d)、SRC-680 vol 1 regs 2.05(4)、(4AA)、(4AB)；SRC-681 Check your visa、After you request a waiver。须核对本次递交时是否已有适用的正式决定，原文无法确定个案在另一日期的状态。 | 对同一签证按该次递交日核对确认。改期后若缺该日的决定性证据，受影响检查为 `UNKNOWN` 并提示重新确认。对比分享保留所选路径的带日期证据。改到获批前时，评估仍按当日适用的签证与证据核对，改回已确认的日期可恢复结论。分享按所选路径保留当前评估、对比起点及实际预计资格复核会用到的确认日期。同一签证获批与所选路径递交同日时，已有的当日确认及日期也随链接保留。日内先后无法确定时，受影响的检查仍为 `UNKNOWN`。历史 820 与拟递交共用日期时，任一所选路径仍用到便保留。本机草稿保留全部确认。已有可独立判断的限制继续生效。 |

## 英国指定福利供养测算的待确认项（任务 190、194、197、200）

| ID | 事项与原文定位 | 当前处理 |
| --- | --- | --- |
| PD-620 | SRC-054 p9 要求比较决定日费率。SRC-781、SRC-782 art. 1(3)(g) 在各领取人的首个 benefit week 生效。文书没有指定假设家庭的 benefit week 首日。SRC-783 的 2027/28 数字仍为提案。 | 改档起始日到全体周起点均完成切换前，以及登记的决定日期间之外，`CL-FAMILY-FINANCIAL` 的指定福利分支为 `UNKNOWN`。 |
| PD-621 | SRC-054 pp9、11、14–15 按同等家庭比较；SRC-780 pp7–8 列个人项、子女项和多种 premiums。单凭领取的福利或移民问卷的亲属身份无法确定适用档、子女资格或 premiums 的叠加。SRC-781、SRC-782 Schedule 3 pp33–34 的 para. 15(5)(b)(i)–(ii) 对同一伴侣家庭规定互斥的 severe disability premium 档。SRC-811 Schedule 2 para. 3(1) 的 family premium 须有至少一名 child 或 young person，周额见 SRC-781、SRC-782 p14 art. 20(4)；Schedule 3 para. 15(2)–(3)、15(4)(b)、15(5)(b)、15(8)(c)（pp33–35）为伴侣的单项周额；para. 15(6)、15(8)(a)（p34）按每名符合条件的子女计；para. 15(7)（p34）按满足 SRC-811 para. 14ZA(1) 的申请人、伴侣各计；SRC-780 pp7–8 按伴侣与子女分列相应费率。 | 已覆盖成年伴侣与已核对适用档的受抚养子女。家庭档尚未核对、其他受抚养家庭结构、无法归类或同时填写 severe disability premium 的高低两档时，供养金额留待核对，返回 `UNKNOWN`。任务 194 起，family premium 在受抚养子女为 0 时不能计入，否则最多计一次；pensioner、disability、伴侣 enhanced disability 及 severe disability 各档最多计一次；disabled child 与子女 enhanced disability premium 不超过受抚养子女数；carer premium 最多两项（申请人、伴侣）。普通财务口径未达标、供养分支参与评估时，问卷对超出的项数及同时填写的 severe disability 高低两档报错，与引擎和分享过滤的判断相同；普通财务口径已达标时两者都不阻止继续；旧草稿或旧链接超出时不计入基准，供养分支返回 `UNKNOWN` 并提示核对，分享只带超出项及所需子女数。同时满足多项 premium 时按 SRC-811 paras. 5–6 只计较高一项，见 PD-640。 |
| PD-622 | SRC-024 E-ILRP.1.3(1A)、E-LTRP.3.1(c)、3.4、3.7(c)、3.9、EX.1 与 SRC-053 ¶D。SRC-054 pp22–26 要求按适用地区的住房规则核对房间、实际入住者和公共卫生。 | 供养分支按用户针对本次递交日确认的材料及住宿合规性判断。作答时绑定当前递交日。首次提交适用的供养题组时，即使全部留空也记录该递交日。改期后原答留在本机，日期步骤就地复核。证据答项只用于供养口径。住宿明确答否时两个口径均无法满足。已有带递交日的供养记录时，普通财务达标也须核对本次住宿，待确认或原确认日期不符时为 `UNKNOWN`。没有该记录的旧草稿与旧链接沿用原结果。工具无法自行审查文件、认定 EX.1、判断证据酌情接受或检验实际物业。供养口径的个案合规或例外待核时留空并保持 `UNKNOWN`（如周金额已独立不达标，则显示金额不达标）。 |
| PD-640 | SRC-811 Schedule 2 para. 6(2) 规定 “an enhanced disability premium in respect of a person” 不与 pensioner premium（para. 9、9A）或 higher pensioner premium（para. 10）同时适用，没有点明是否包括子女的 enhanced disability premium（SRC-781、SRC-782 Schedule 3 para. 15(8)(a)）。包括时按 para. 5 只计两项中金额较高的一项，不包括时按 para. 6(1)(b) 叠加，两种读法的周基准不同。任务 197 按归档快照复核 paras. 6、13A 与 Part IV para. 15(8)：para. 13A(2) 写 “the person to whom sub-paragraph (1) refers is (a) a child or young person”，para. 15(8)(b) 写 “each person who is neither (i) a child or young person”，附表 2 所说的 person 包括子女，para. 6(2) 可读作也涵盖子女一项；但现行 para. 13A(1)（2013 年替换）只列申请人和未达 state pension credit 领取年龄的伴侣，子女只见于 para. 13A(1A)、13A(2)(a) 与 15(8)(a)，子女一项所依据的条件不在现行文本里。SRC-781、SRC-782 的 para. 15(8) 结构相同，脚注只说明该项由 SI 2000/2629 加入、经 SI 2003/455 修订。原文不能单独确定。 | 同时填写 pensioner premium 与子女 enhanced disability premium 时，供养分支返回 `UNKNOWN`（PD-075、PD-640），分享只带这两项。其余组合按 SRC-811 paras. 5–6 计算：pensioner 与 disability premium 只计较高的 pensioner premium，伴侣 enhanced disability premium 不与 pensioner premium 叠加，severe disability、enhanced disability、disabled child 与 carer premium 可叠加；family premium 属 Part II，不受 para. 5 影响。carer premium 人数与 family premium 的子女条件已确定（PD-621）。问卷的 premiums 提示说明计算已按 paras. 5–6 处理叠加，只注明此项仍待确认。任务 197 另在线只读查阅 legislation.gov.uk：SI 2000/2629 原文的 para. 13A(1) 为申请人或 “a member of the claimant’s family” 未满 60 岁，SI 2003/455 Sch. 1 para. 20(c)(i) 把其中的 “a member of the claimant’s family” 改为 “the claimant’s partner (if any)”；两者只作背景，未登记。任务 197 第 1 轮收尾按归档的 SRC-812（DWP Decision Makers' Guide 第 23 章，物理页）逐段核对，DMG 以 PP、EPP、HPP、DP、EDP、DCP 简称 pensioner、enhanced pensioner、higher pensioner、disability、enhanced disability 与 disabled child premium：DMG 23052（p18）按 para. 5 只计 PP、EPP、HPP、DP 中最高的一项；23053（pp18–19）以 “The claimant may be entitled to” 起句，列出可另行叠加的 premiums，第 3 项写 “DP at the enhanced rate (EDP) but not in addition to PP, EPP or HPP”，脚注 para. 6，没有区分是谁的 EDP，23180（p49）也只指向 23052；23181（pp49–50）的第 2–5 项只写申请人和未达 state pension credit 领取年龄的伴侣，第 6 项写 “they are not entitled to PP, EPP or HPP”；23184（p50）列子女 EDP 不适用的情形，只有资本超过 £3,000 与长期住院（para. 13A(2)(a)）；23185（p50）写计算子女收入时计入其 EDP，“in addition to the personal allowance and DCP”。全章检索 EDP、enhanced disability、PP、EPP、HPP、pensioner premium、in addition、highest 与 child，没有一段直接写子女 EDP 能否与 PP、EPP、HPP 同时适用。23053 的概括写法可读作也涵盖子女一项；23181 把这项排除写在成人条件里，23184 列子女的排除情形时没有提 PP，又可读作子女一项不受限制。两种读法都只能从结构或沉默推断，仍为 `UNKNOWN`。任务 200 在线只读核对 legislation.gov.uk 上 SI 2000/2629 原文（made，HTML）与 Explanatory Note：reg. 2(c)(i) 替换的 para. 6(2) 与现行措辞相同，写 “An enhanced disability premium in respect of a person shall not be applicable in addition to” pensioner premium（para. 9、9A）或 higher pensioner premium（para. 10）；reg. 3(b)(i)、4(b)(i) 与 5(c)(i)、5(c)(iv) 给 Housing Benefit、Council Tax Benefit 与 JSA（Sch. 1 paras. 7(2)、20C(2)）写入的对应条文开头相同，都没有出现 child 或 young person。子女一项只见于 reg. 2(c)(ii) 插入的 para. 13A(2)(a)（子女资本超额时不适用）、reg. 2(c)(iii) 写入的 para. 15(8)，以及 reg. 2(a)、2(b) 对 regs. 44、57(1)(b) 的修订（把子女的 enhanced disability premium 加进子女收入与 liable relative payments 的计算）。Explanatory Note 共三段，只说明各条修订哪部规章，没有提到 pensioner premium 或子女。DMG 23180–23181 标注的两份 memo 在 gov.uk 上都没有 HTML 页面：DMG memos 发布页的更新记录写明 Memo DMG 3/22 已并入 DMG 各章并从该页移除；Memo DMG 06/25（Legacy Benefits and State Pension Credit，关于 The Social Security (Scotland) Act 2018 (Disability Assistance) (Consequential Amendments) Order 2025）只以 PDF 发布，未获下载授权，没有打开。仍不能确定。官方原文或 DWP 指引写明子女一项是否受 para. 6(2) 限制后再改为确定。 |

## 英国 Skilled Worker 定居（任务 191）

| ID | 事项与来源 | 当前结果与解锁条件 |
|---|---|---|
| PD-625 | 出生与主申请人定居发生在同一天的先后、另一位家长例外的裁量，以及成年申请人过期许可适用的 Exceptions for Overstayers。SRC-004 SW 39.1(b)(ii)；SRC-018 CHI 1.2(a)、CHI 4.3(b)。 | 若只知同日或需审理人行使裁量，`CL-SW-CHILD` 为 `UNKNOWN`。须核实实际先后、过期例外的个案事实或审理决定。另有已知不满足的独立条件时可判 `FAIL`。 |
| PD-626 | 个案适用 Row E 的 Tier 2 (General) 合格期、SW 14.5(c) 的担保连续性、可计薪资、工时及薪级。SRC-004 SW 6.1、SW 14.1–14.5、SW 24.2–24.4；SRC-017 Tables 2–5；SRC-050 §13、§22.4–22.5；SRC-792 Implementation（物理 pp. 4–5）。 | 有合格期内的 Tier 2 担保记录时才核对 Row E。时间线将 Tier 2 (General) 与 Skilled Worker 合并。许可严格早于关闭日生效，或用户确认许可基于英国时间 2020-12-01 09:00 前按 Tier 2 (General) 规则实际递交的申请，才视为已知 Tier 2 历史。HC 813 未规定最晚获批日或许可顺序（任务 194），连续期内于关闭日或之后生效、仍落在五年窗口、且 CoS 签发日不晚于关闭日或未知的每段 Skilled Worker 类许可都各自显示该选答题。CoS 晚于关闭日的许可不问。关闭前签发的 CoS 本身不足以确认适用旧规。缺答与答否均按普通工签处理。历史担保以当时的 SOC 2010 判断。职业变更或换码后以当前担保职业查 going rate，SW 14.5(c) 对照仅用于过渡表。若可选费率给出相同结论，缺连续担保证据不影响该结果。其余影响结论的工时、可计薪资、薪级、全职比例或支付周期缺答为 `UNKNOWN`。SW 14.3 的每周 48 小时参考点仅用于一般薪资；按 SW 14.4(d)，going rate 按全部实际工时折算。过渡期后低于一般门槛可以固定一般薪资结论，going rate 仍可能因兼职折算通过。已确认合格期无指定担保工作且更晚日期未加入新的 Tier 2 担保记录时，可沿用该确认。休假及近期复工按 SW 24.4(b) 采用担保方确认的复工薪资，并按 SRC-050 §22.5 核对休假日期及必要的更早 PAYE 记录。 |

## 日本 · 新冠期间再入国与连续在留（任务 193）

| PD | 待定事项 | 来源 | 对引擎的影响 |
|---|---|---|---|
| PD-635 | 新冠不能及时返日、许可实际届满日、签证申请日或入境时签证效力缺证或互相矛盾；早于 2022-10-07 的个案递交如何适用当时通知；境外代理领卡后个案是否确以续接身份上陆。 | SRC-805 p1 正文、对象、末段及 2021 版脚注；SRC-809 p1 §2–3；SRC-116 Q58、Q60–61；SRC-110 第20条第6項、第26条第3–5項、第26条の2第2、3項；SRC-442 第23条第1、2項。 | 有明确证据满足新版通知时，永住连续在留计入中断。符合问卷特例行程范围，且本趟已确认因新冠未能在许可届满前返回并持有效签证入境时，各适用路径共用重新上陆日。该日留空时，评估以本趟返日补足。SRC-805 p1 正文及对象段以许可届满和签证入境为准，无须改换在留资格类别。连续在留拟制仅适用于永住。帰化仍按 SRC-111 第5条第1項第1号及 SRC-117 Q9 核对连续合法住所，依 PD-136、PD-139 从此趟重新上陆日起重算中断的期间。仅当结论取决于中断前起点时提示补填，年限待确认。按中断前或返日起算时，若缺少特例确认、许可届满日、签证申请日或续期特别期间的处分日等所需证据，且特例仍可能适用、中断前期间会影响结论，连续在留为 `UNKNOWN`，时间条件的最早日期留空，并提示补证。明确答否、已有证据排除特例或返日后年限已足时，按已知事实评估。普通许可按已知在留期限及可能适用的特别期间最迟仍在通知窗口前届满时，沿用通常起算。非特別永住者的みなし许可缺在留期限时，按照 SRC-110 第26条の2第2項，以出境日和法定届满上限界定可能区间。许可可能在 SRC-805 通知窗口内且在返日前届满时询问特例证据。用户填写的实际届满日可早于法定上限，仍须核对出境日、已知在留期限及通知条件。已填届满日与许可法定期限或在留期限及适用特别期间冲突时，提示核对记录。签证申请已超期时，按通常在留规则评估。未能排除特例且核对届满日可能改变连续在留结论时，连续在留为 `UNKNOWN`，时间条件的最早日期留空。若历史递交处于通知初版至现存修订版之间，需要该时点的期限依据。代理领卡只证明可办理上陆申请，仍须核对该趟有效许可与实际入境身份。 |
| PD-636 | 拟制连续在留能否接续中断前后按指南须持续持有的指定资格或持续维持的点数。 | SRC-805 p1 正文；SRC-113 1(3)ア、2(2)、2(6)–(8)；SRC-114 第2の5(6) 注2、第3の2・6–8。 | 一般路径的指定资格年限、定住者资格年限，以及高度人材路径须持续维持的点数或资格年限，若须接续中断前的期间才满足，保持 `UNKNOWN`。难民或补完的保护对象者从正式认定日与适用在留起点中较晚的一天起算，认定后的连续在留按 SRC-805 核对，正式认定仍单独检查。出境按实际记录和既有合理理由规则核对，见 PD-131 至 PD-133。 |

## 英国 HC 801 政府回应对照（任务 205）

以下条目对照 SRC-813（HC 801 所附政府对内政委员会 Earned Settlement 报告的书面回应）与 SRC-001。逐条对照的结论见 `docs/tasks/reports/205-uk-hc801-response.md`。

| ID | 事项 | 原文怎么说 | 出处 | 对引擎的影响 | 预计何时明确 |
|---|---|---|---|---|---|
| PD-650 | RQF6 以下医疗 / 教育过渡群体的时间条件：两份政府文件写法冲突 | SRC-001 要求这一群体在 White Paper 发布前来到英国并满足签证要求（p17、p42 也写"已在英国"）；SRC-813 对 Recommendation 4 的回应写作在发布前加入这些路线，对 Recommendation 16 的回应写作在发布前进入或转入这些路线。截止前已在英、截止后才进入该职业的人，按前者可以适用，按后者不适用。 | SRC-001 p17、p42、p44；SRC-813 Appendix 4, Recommendation 4 Response, p13；Recommendation 16 Response, p21 | `ES-TRANSITIONAL-HEALTH-EDUCATION`：最早一段许可早于截止点、该职业的连续 Skilled Worker 许可晚于截止点时为 `UNKNOWN`（PD-039、PD-650），解释写明两处写法并引两处出处。该职业许可早于截止点仍为 `PASS`。审核修正（review205-1）起，最早一段许可不早于截止点时按 care worker 规则的同一口径分三种：第一段许可即为该职业且 CoS 签发日不早于截止点（SRC-004 SW 1.2(d)）→ `FAIL`；第一段许可即为该职业、没有这样的 CoS 日期 → `UNKNOWN`（PD-036、PD-650：p44 的"来到英国"不满足，Rec 16 的"进入或转入"仅凭许可起始日无法排除截止前申请）；先以其他路线或其他职业来英、之后才转入该职业 → `FAIL`（两份文件都不适用）。当前 Skilled Worker 许可未填 SOC、且属第二种情形时，请补 SOC（`UNKNOWN`）；审核修正（review205-2）起，连续的 Skilled Worker 主申请许可首段已知为 Table 3a 以外的职业，或之前只以 dependant 身份持有时，不再请补，按截止后才转入为 `FAIL`，两处取连续许可时都只算主申请人许可。审核修正（review205-3）起，能确定截止后才进入该路线的（最早一段许可不早于截止点，且该职业的连续主申请许可不是首段，或首段 CoS 签发日不早于截止点）先判 `FAIL`，再检查是否为原文举例的职业（PD-038），缺 SOC 与补填 6133 等非示例职业的结论一致；缺 SOC 的 `FAIL` 解释按实际原因写（首段职业不属 Table 3a，或当前连续主申请许可在之后才开始）。 | 原文未提及（以实施该过渡安排的 Immigration Rules 为准） |
| PD-651 | 25 岁及以上 dependant 的保障措施与残障青年 | SRC-001 说家庭符合资格时已满 25 岁者一般须独立符合资格或转入自己的路线，同时保留适当保障；SRC-813 对 Recommendation 8 的回应补充说，对情况使这一要求不合理者有适当保障，新模式也会照顾残障儿童与青年，承认他们走向独立的进程可能不同。两处都没有说明保障的对象、条件与内容。 | SRC-001 p30、p31 Individual E；SRC-813 Appendix 4, Recommendation 8 Response, p16 | 网页问卷不采集"情况使独立申请不合理"的事实。`ES-DEPENDANT-PATHWAY` 对家庭符合资格时已满 25 岁的子女按 p30 的一般规则为 `FAIL`，任务 205 起在结果的 `assumptions` 声明保障措施的范围待定（PD-651），并引 SRC-813。审核修正（review205-1）起，时间线已申报因身心状况无法满足最低收入要求（`earningsExemptHealth`，目前只有引擎输入，网页问卷不采集）时改为 `UNKNOWN`（PD-651），与 `ES-PUBLIC-FUNDS` 对同一申报的处理（PD-013）一致；review205-2 起同时合并主申请人的待定项；review205-3 起与"申请日才满 25 岁"的分支对称，照常经 public funds 与 breach 检查，合并 PD-062、PD-013、PD-014 及其出处。 | 原文未提及 |

## 英国 Statement of Changes HC 791（任务 215）

以下条目来自 SRC-814（HC 791 规则改动正文）与 SRC-815（其 Explanatory Memorandum）。逐条对照与建模见 `docs/tasks/reports/215-uk-hc791.md`。

| ID | 事项 | 原文怎么说 | 出处 | 对引擎的影响 | 预计何时明确 |
|---|---|---|---|---|---|
| PD-652 | Skilled Worker 10 年合格期由哪些许可组成 | 新的 SW 21.1 把合格期分为适用 SW 23A.3 时的 5 年与其他情形的 10 年；SW 21.2 规定 rows A、B 的 5 年只能是 Skilled Worker 时间，SW 21.4 对 rows C、D 列出可合并的路线（与此前 SW 21.2 的清单相同）。10 年合格期可由哪些许可组成，没有条文写明。 | SRC-814 APP SW11, SW 21.1–21.4, pp16–17 | `CL-SW-RESIDENCE-10Y` 沿用 SW 21.4 所列路线计算连续期，在结果的 `assumptions` 声明（PD-652）；不因此输出 `UNKNOWN`。只持其他路线许可、靠 Long Residence 计 10 年的情形另由 `CL-LR-RESIDENCE-10Y` 判断。 | 原文未提及（以后续 Statement of Changes 或指引为准；SRC-815 §8.1 说指引在改动生效时更新） |
