# 任务 159 希腊 Β.5 投资者居留通函跟进

## 1. 做了什么

分支已有 `2162e4c9`（SRC-665、PD-445 与 PD-535 至 PD-538）和 `a5a9cc67`（过渡投资改动前的 36 格边界表）。本次建议提交以下各组，并分别纳入对应的 `PROGRESS.md` 行。

| 行 | 建议的 commit | 文件 |
| --- | --- | --- |
| 2202 | `Docs: 补齐希腊投资者通函的来源和待定细节` | `docs/SOURCES.md`、`docs/pending-details.md` |
| 2203 | `Fix: 核对希腊投资者过渡条件与递件限制` | `packages/policy-data/src/parameters/greece-2026-11.ts`、`packages/engine/src/greece-common.ts`、`packages/engine/src/greece-full.ts`、`packages/engine/src/greece-property-family.ts`、`packages/engine/test/greece-property-family.test.ts`、`packages/engine/test/greece-projection.test.ts` |
| 2204 | `Feat: 同步希腊投资者问卷、结果和政策页` | `apps/web/i18n/countries/greece-form.ts`、`apps/web/i18n/countries/greece.ts`、`apps/web/lib/greece-fields.ts`、`apps/web/lib/greece-policy.ts`、`apps/web/lib/greece-whatif.ts`、`apps/web/lib/sources.ts`、`apps/web/test/greece.test.tsx` |
| 2205 | `Test: 核对希腊游戏结局链接与结果页一致` | `apps/web/test/greece-game.test.tsx` |
| 2206 | `Docs: 记录希腊投资者通函核对与验收结果` | `docs/tasks/reports/159-gr-followups.md` |

### 附件第 8–9 行

SRC-550 p25 第 8 行确认原高价区的原房与换购均为单处。第 9 行明确原其他地区可涉及多处，与说明 1（p4）的单处表述发生冲突，沿用 PD-445。现行引擎在过渡制度适用时，原高价区多处或任一区位填 0 处，GV-10 为 `NOT_MET`。原其他地区多处且其余条件尚可能满足，或区位未填且填了多处，GV-10 为 `UNKNOWN` 并列 PD-445。数量没填为 `UNKNOWN`，也不列 PD-445。已知原其他地区且只剩处数存在冲突时，GV-04 依其他过渡条件判断短租豁免。交割、起算和改革前分支沿用既有日期。第 64(4) 条、延期与过渡适用范围见 SRC-087、SRC-370，换购也可参见 SRC-669 第 I 点。

### SRC-550 说明 1–23 对照表

页码为 PDF 物理页。通函正文的编号条目第 6 点与后文“说明 6”分别对应授权书和旧门槛首签。

| 说明 | 位置 | 与现有规则对照及处理 |
| --- | --- | --- |
| 1 | p4、附件 pp24–25 | 现行单一房产与 GV-01 一致。正文与旧门槛和过渡表的多处房产表述存在冲突。任务 143 处理第 1–4 行，本次按 PD-445 补第 8–9 行。 |
| 2 | pp4–5 | 同楼、同契约的辅助车位和储藏室可随主房产计价，主面积不计这些辅助空间。GV-01、GV-02 的计入金额和主面积口径一致。增加房产数填写提示。 |
| 3 | pp5–6 | GV-03 一致地无需独立无负担或无争议证明。补说明，通函亦将该处理用于旧法下尚未审结的首签。 |
| 4 | p6 | 确有其事。移民部官网的 265272 第 II 点（SRC-666 p2）明确律师证明效力，未明确只有登记申请时的发证做法始于哪天。GV-03 在该指引日到 SRC-375 生效前，对购房只有申请回执或律师申请证明时给 `UNKNOWN` 和 PD-536。从 SRC-375 生效起接受，包括尚未审结的较早递件。说明补实务上的后续登记证明提交，GV-08 续期补证检查已存在。 |
| 5 | pp6–8 | GV-01 的工程行政文件日期、许可证更新或修订与厂房停用条件一致。原本为住宅后绕道转换、修法后才获准的新建项目等具体事实见第 4 节。 |
| 6 | pp8–9 | 一致，任务 143 已实现 GV-10 的旧门槛首签和 GV-03 的前旧卡持有人证明例外，签发前的后者见 PD-446。 |
| 7 | pp11–12 | 任务 143 已用说明 7(β) 处理旧制豁免。旧制与合格过渡豁免、用途变更档营业地址限制及长租与带服务旅游转租的分类口径一致。本次 GV-04 增加过渡出处，修正依赖房产数的豁免判断。 |
| 8 | pp12–14 | GV-02 对有建筑许可的项目和已建房查主面积，未领许可空地豁免。共同或各自份额的金额与主面积口径一致。日后在原地建造或处分部分单位的实务见 GV-08 的通知与保留条件说明。 |
| 9 | pp14–15 | 通函明确原房已按改住宅档或保护建筑档获批后，同一特殊档不能再用，并举由保护建筑改住宅等转用不同依据的例子。GV-03 已要求查旧卡记录，缺少按原档位及新交易细分的引擎判断，见第 4 节。 |
| 10 | p15 | GV-09 已按成员与投资者关系、监护及材料判断，与配偶另办卡无关。补双方子女和尊亲属可直接依附、境外登记伴侣以及姻亲依据因死亡或离婚消失的说明。 |
| 11 | pp15–17 | GV-08 已查持续持有合格投资。补先完成新投资、报主管机关核实再卖旧房的次序，先卖后买走重新入境与首签。改建、扩建、承包或换建后需核实剩余资产的面积和投资额。 |
| 12 | pp17–18 | 原来没有选定国籍一致性与换发说明。GV-11、GV-08 补同一国籍用于投资、授权、入境与申请，及原国籍依法丧失或发卡后新取得国籍时的证据。与俄白暂停叠加的不明情形见 PD-537。 |
| 13 | p18 | GV-05 的无工作权口径一致。补显式提示，转为就业等其他许可时由主管机关先审新条件，再处理投资者或家属旧许可。 |
| 14 | p18 | GV-09 对年龄和已持家属卡转独立卡的判断一致。补旧家属卡的发证机关负责独立卡、可适用投资者家属授权例外。 |
| 15 | pp18–19 | 原说明未覆盖异地办理。GV-09 补迟递件未成年子女已采生物信息且主卡由其他机关签发时，收件机关可以发卡。 |
| 16 | p19 | GV-08 对产权或租约持续和 Ε9 材料的要求一致。补产权可凭近期 Ε9 或地籍摘录证明、租约须证明仍有效的说明。 |
| 17 | pp19–20 | 确有其事。既有入境与证件检查未区分保护授予国。GV-12 核对希腊待决国际保护申请或已授希腊国际／辅助保护，境外授予保护仍按通常条件处理。补 TDV 和 D 签刑事记录说明。依据 SRC-086 第 3(3)(ε)、(ζ) 条及 SRC-667 pp1–2。 |
| 18 | pp20–21 | GV-05 的就业限制一致。补持股、设立公司及非执行董事可行使公司权利，实际工作、法定代表人与执行董事不在许可授权内。 |
| 19 | p21 | GV-06 的合标私保与境外保单明示覆盖希腊一致。补缺件通知的自然日补交期限及复议、重新递件分支。通函起现行 Β.5 续期核对递件时保险，C-05 与 GV-06 同步。首次境外递件回执依 SRC-086 第 10(11) 条。依赖延后交保险时，该例外与说明 19 如何衔接未写明，GV-06 自通函签发日起给 `UNKNOWN` 与 PD-535。相关旧指引见 SRC-668 p16、SRC-669 p4。 |
| 20 | pp21–22 | 一致，GV-03 未要求公用设施已接通。补说明，继续用法定施工及完工材料判断。 |
| 21 | p22 | C-FILING 原来统称身份证件副本。补全套有效护照或认可旅行证件及所需签证、公共机关或授权律师认证，以及获准的无护照例外。 |
| 22 | pp22–23 | 确有其事。SRC-665 pp1–2 核实首次申请含随同家属、在新法下含转换用途的暂停，以及家属例外和续期解禁。GV-11 处理以俄白国籍递件、兼持且以另一国籍递件及已知历史窗口（PD-537、PD-538）。旧法日期的全路径结果仍显示原覆盖范围说明，并运用已有明确证据的暂停检查。 |
| 23 | p23 | GV-01、GV-03 对金额与付款的现有核对一致。补实际交易、付款证据及规避门槛可撤销的说明，执法机关的移送由主管机关处理。 |

通函正文第 6 点（SRC-550 pp9–11）补到 C-FILING 和问卷提示，涵盖境外首次递件授权的 Apostille 或领事认证、境内授权与 gov.gr 在希证明、境外续期的未撤销声明及换律师、通过 Ολομέλεια 门户递件。材料是否齐备沿用同一答项。

### SRC-368 的三月日期

前任记录逐期核对 Α′ 40–62（2026-03-16 至 04-24）与 Β′ 1640–1900（03-24 至 04-02），并比对 Μίτος 875145、943894、858644 的法规清单。我复核了官网仍显示该日期，公开 API 没有对应日期字段。另查 et.gr、议会法规库与移民部目录中的第 100 条、Β.5、日期及部令关键词，找到的对应部令仍是 SRC-375。未能把 27/03/2026 对应到具体修法、部令或登记变更，所以该日期未用作参数。[政府公报](https://search.et.gr/) · [移民部法令目录](https://migration.gov.gr/nomothesia-1-2/nomothesia-ypiresia-nomimis-metanasteysis/) · [SRC-375 政府公报](https://api.et.gr/apiFEK/2/2025/6014/pdf)

### 页面、回读和游戏

问卷新增投资者首签国籍与保护状态，不收集具体其他国籍。旧草稿和旧链接仍可读取，缺少新答案时相应检查待确认。未知选项拒收，续期隐藏的首签答案不进入计算或分享。结果与对比共用引擎，对比页可跳到会改变结论的模拟日。政策页展示新条件、来源和待定项。已上线的两个希腊游戏角色没有 Β.5 路径，结局链接走既有的字段过滤。测试核对每个角色的链接回读与游戏结果一致。

## 2. 怎么验证的

- `pnpm --filter @uk-immigration/engine exec vitest run test/greece-property-family.test.ts` 已通过。测试包括 `Β.5 transition property count (task 159)` 的 36 格、`GV-10 keeps the historical investment test before the reform` 及 `Β.5 Circular 1/2026 follow-ups (task 159)`。后者核对 GV-03、GV-06、GV-11、GV-12 的状态、日期与 PD，以及 C-FILING、GV-05、GV-08、GV-09 的说明。
- `pnpm --filter web exec vitest run test/greece.test.tsx test/greece-game.test.tsx` 共通过 70 项。测试包括 `task 159 investor answers read back, reject unknown values and leave old links open`、`task 159 compares the suspension across filing dates and links its policy sources`、`task 159 existing Greek game saves and ending links keep investor questions out`。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 的三项均通过。各工作区共通过 9972 项，另有 1 项跳过。脚本测试另通过 28 项，见 `<scratchpad>/gate-159.log`。
- 门禁过程中把暂停日期拆成两个符合参数类型的标量，为既有预测测试补齐新答项，并使网页来源表与全部新 SRC 登记对齐。政策页专项测试 8 项通过。
- `pnpm build` 退出码 0，见 `<scratchpad>/build-159.log`。
- `git diff --check` 和仓库敏感信息扫描通过。
- 用 `shasum -a 256` 核对，SRC-550、SRC-665 的已有文件与登记一致，SRC-666、SRC-667 的下载文件摘要已登记。SRC-668、SRC-669 的公开索引可读到对应段落。

## 3. 没做或没验证的

- 浏览器视觉验收及希腊问卷、游戏 e2e 由统筹运行。本次工作树改动由统筹按上述分组提交。
- SRC-665 的 `2022-04-01-gr-migration-ru-by-suspension-186958.pdf` 已在本机快照库，需由统筹确认私有库归档。新下载并校验的 SRC-666 `2024-10-25-gr-migration-investor-evidence-265272.pdf`、SRC-667 `2025-01-30-gr-migration-foreign-protection-19522.pdf` 在 `<scratchpad>`，写入私有快照目录被沙箱拒绝，待统筹归档。
- 两份辅助原件直接下载均返回 404。待取 `2024-06-04-gr-migration-circular6-2024.pdf` 和 `2024-12-30-gr-migration-investor-transition-309573.pdf`。SRC-550、SRC-086、SRC-370 的已归档原文支持本次相关判断。[SRC-668 官方 PDF](https://migration.gov.gr/wp-content/uploads/2024/10/6%CE%95%CE%B3%CE%BA%CF%8D%CE%BA%CE%BB%CE%B9%CE%BF%CF%82-3JUN2024-%CE%BD_5038_2023-%CE%B7-1%CE%B7-%CE%BC%CE%B5%CE%B3%CE%B1%CE%BB%CE%B7-%CE%9D%CF%8C%CE%BC%CE%BF%CF%85.pdf) · [SRC-669 官方 PDF](https://migration.gov.gr/wp-content/uploads/2025/03/DEC2024_%CE%94%CE%B9%CE%B5%CF%85%CE%BA%CF%81%CE%B9%CE%BD%CE%B9%CF%83%CF%84%CE%B9%CE%BA%CF%8C-%CE%AD%CE%B3%CE%B3%CF%81%CE%B1%CF%86%CE%BF-%CF%83%CF%87%CE%B5%CF%84%CE%B9%CE%BA%CE%AC-%CE%BC%CF%8C%CE%BD%CE%B9%CE%BC%CE%B7-%CE%AC%CE%B4%CE%B5%CE%B9%CE%B1-%CE%B4%CE%B9%CE%B1%CE%BC%CE%BF%CE%BD%CE%AE%CF%82-%CE%B5%CF%80%CE%B5%CE%BD%CE%B4%CF%85%CF%84%CE%AE_FINAL4.pdf)
- SRC-665 引用而仍未取得的早期部长决定为 118257/28.2.2022 与 158343/18.3.2022，已用 PD-538 标明不能确定的区间。Μίτος 页面修改历史需要账号。[Diavgeia 公开检索](https://diavgeia.gov.gr/) · [SRC-368 手续页](https://mitos.gov.gr/index.php/ΔΔ:Μόνιμη_άδεια_διαμονής_επενδυτή_(αλλαγή_χρήσης)_–_Αρχική_χορήγηση)

## 4. 发现与建议

- 通函说明 5、9 另有两个与现行特殊档有关的分支。说明 5 区分先为住宅后绕道转换及新建非住宅再转换。说明 9 区分同一档位重复使用与满足不同特殊档位。这些条件涉及独立的物业用途及原许可历史，留给现行特殊档的后续核对。
- 授权、换房先后、亲属材料、办件机关及保险补件均使用现有资格和材料问卷。程序细节列在相应的结果说明中。当前任务没有为换发国籍、主管机关流转或保险通知送达建新的流程。

## 审核修正（review159-1）

### 1. 做了什么

以下为建议的 commit。共用文件按对应改动分块暂存，`PROGRESS.md` 随各组带上对应行。

| 行 | 建议的 commit | 文件 |
| --- | --- | --- |
| 2207 | `Fix: 修正希腊投资者过渡购房与换购条件（review159-1）` | `PROGRESS.md`、`docs/SOURCES.md`、`docs/pending-details.md`、`packages/policy-data/src/parameters/greece-2026-11.ts`、`packages/engine/src/greece-property-family.ts`、`packages/engine/test/greece-property-family.test.ts`、`apps/web/app/greece/simulate/evidence-fields.tsx`、`apps/web/app/greece/simulate/page.tsx`、`apps/web/i18n/countries/greece-form.ts`、`apps/web/lib/greece-draft.ts`、`apps/web/lib/greece-fields.ts`、`apps/web/test/greece.test.tsx` |
| 2208 | `Fix: 核对希腊投资者首签国籍与保护答项（review159-1）` | `PROGRESS.md`、`docs/SOURCES.md`、`docs/pending-details.md`、`packages/policy-data/src/parameters/greece-2026-11.ts`、`packages/engine/src/greece-property-family.ts`、`packages/engine/test/greece-property-family.test.ts`、`apps/web/app/greece/simulate/page.tsx`、`apps/web/i18n/countries/greece-form.ts`、`apps/web/lib/greece-draft.ts`、`apps/web/lib/greece-fields.ts`、`apps/web/lib/sources.ts`、`apps/web/test/greece.test.tsx` |
| 2209 | `Fix: 修正希腊投资者私保与境外补证判断（review159-1）` | `PROGRESS.md`、`docs/SOURCES.md`、`docs/pending-details.md`、`docs/tasks/reports/159-gr-followups.md`、`packages/policy-data/src/parameters/greece-2026-11.ts`、`packages/engine/src/greece-common.ts`、`packages/engine/src/greece-property-family.ts`、`packages/engine/src/greece-rules.ts`、`packages/engine/test/greece-full.test.ts`、`packages/engine/test/greece-property-family.test.ts`、`apps/web/i18n/countries/greece-form.ts`、`apps/web/lib/greece-fields.ts`、`apps/web/lib/greece-policy.ts`、`apps/web/lib/sources.ts` |

- **问题 1。** SRC-550 p4 说明 1 指向现行第 100(2) 条，p25 第 8–9 行分别列出第 64(4) 条过渡的两个区位档。原其他地区合格的 €250,000 多处购买或换购恢复与 `origin/main` 一致的 `MET`，GV-04 按实际满足的过渡条件核对豁免。PD-445 限于附件第 1、2、4 行的旧门槛首签。
- **问题 2。** SRC-087 第 64(4) 条（p50，公报 p1200）及 SRC-550 p25 用于核对锁定和完成材料。问卷现可记录过渡锁定的协议与付款凭证，或按时付清议定价款的付款凭证。交割日定义为最终合同签署且付清价款的日期，首签最晚在递件当日完成，依据 SRC-087 第 64(1) 条所订第 100(1) 条（p48，公报 p1198）及 SRC-086 第 10(11) 条（p18，公报 p4120）。`origin/main` 曾允许订金日期合规但锁定材料明确不齐的案例，也曾允许记载的递件日早于交割日的案例。现在两者为 `NOT_MET`，锁定材料缺答的通常为 `UNKNOWN`。原高价区换购新增原房数量，原房与最终购房分别核对。旧草稿可读回，缺少必要原房数量时结果待确认。
- **问题 3。** SRC-670 首段确认俄罗斯自 2022-02-28 停止受理新的投资居留申请。SRC-665 pp1–2 确认白俄罗斯最迟在 2022-04-01 已受暂停限制。早期窗口内的白俄罗斯及旧俄白合并答项维持 `UNKNOWN`（PD-538），新问卷分别提供俄罗斯和白俄罗斯选项。
- **问题 4。** SRC-668 第 IV 节第 1 点（pp15–16）明确 Β.5 续期免查原卡全期连续保险，核对递件时有效的保险。SRC-671 第 1–2 条（pp1–2）支持自 2024-05-10 按有效保单、年度保额、自付比例和条款核对，移除适用该部令后的固定保单月数门槛。C-05 和 GV-06 使用相同的 Β.5 保险规则。
- **问题 5。** SRC-086 第 10(11) 条、SRC-669 第 III 节（pp3–4）与 SRC-550 p21 说明 19 分别用于回执与补证。已从境外授权递件、在法定期限内待补私保时，C-05 和 GV-06 为 `UNKNOWN`，与通函通知期限的衔接仍列 PD-535。期限已过且证据未补齐，或已记录完成日但发卡保险证据仍欠缺时，两项为 `NOT_MET`。补齐期限、可领回执及实际保险证据分别核对。
- **问题 6–7。** 按 GV-11、GV-12 的实际日期和首签阶段显示问卷、构造引擎输入及分享。保护检查覆盖日取 SRC-086 第 3(3)(ε)、(ζ) 条与施行日期，并核对 SRC-667 pp1–2。带空字符串保护答项的已完成分享返回问卷修正，直接评估该值为 `UNKNOWN`。
- **来源表。** SRC-666、SRC-667 在私有快照库已受 Git 跟踪，摘要一致。SRC-668、SRC-669 通过移民部法规目录找到可下载的原件，并核对页码。新增 SRC-670、SRC-671，四份下载均已登记官方 URL 与 SHA-256。

### 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码 0。Vitest 共通过 10007 项，跳过 1 项。脚本测试另通过 28 项。
- `pnpm build` 退出码 0，希腊问卷、结果、对比和政策页已静态生成。
- `git diff --check` 和 `node scripts/check-sensitive.mjs --all` 均通过。
- 校对官方快照的指定页和公告首段。用 `shasum -a 256` 核对 SRC-666 至 SRC-671 的文件摘要。
- 新增七项问题的回归覆盖，包括多处购买及换购、两组高价区房产数量、锁定材料与递件先后、俄白日期分界、续期过去断保及短保单、境外递件补证边界、实际分享片段的字段以及空字符串回读。

### 3. 没做或没验证的

- 浏览器视觉验收、e2e 和 Git 提交由统筹执行。
- 快照目录只读。四份已校验的新下载保存在 `<scratchpad>`，文件为 `2024-06-04-gr-migration-circular6-2024.pdf`、`2024-12-30-gr-migration-investor-transition-309573.pdf`、`2022-02-28-gr-migration-russian-investor-suspension.html`、`2024-05-10-gr-fek-b2724-2024-kya133692.pdf`。

### 4. 发现与建议

- 白俄罗斯暂停确切起点、双国籍以另一国籍递件及境外递件与保险通知期的衔接仍分别按 PD-538、PD-537、PD-535 处理。
