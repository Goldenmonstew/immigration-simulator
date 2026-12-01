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

SRC-550 p25 附件第 8–9 行分别规定第 64(4) 条过渡的原高价区和原其他地区。原高价区核对原房和换购各为单处，原其他地区可买或换购多处。GV-10 核对锁定材料、法定交割期限和首签前完成投资。锁定资料或必要处数缺答时待确认。PD-445 只用于附件第 1–4 行的旧门槛首签判断。GV-04 仅在核对短租豁免时采用同一套过渡投资取得条件。第 64(4) 条和过渡延期见 SRC-087 p50、SRC-370 第 37(1) 条和 SRC-669 第 I 节。

### SRC-550 说明 1–23 对照表

页码为 PDF 物理页。通函正文的编号条目第 6 点与后文“说明 6”分别对应授权书和旧门槛首签。

| 说明 | 位置 | 与现有规则对照及处理 |
| --- | --- | --- |
| 1 | p4、附件 pp24–25 | 说明 1 的单一房产指现行第 100(2) 条。附件第 8–9 行按第 64(4) 条区别过渡区位。正文与附件第 1–4 行的旧门槛多处房产问题继续列 PD-445。 |
| 2 | pp4–5 | 同楼、同契约的辅助车位和储藏室可随主房产计价，主面积不计这些辅助空间。GV-01、GV-02 的计入金额和主面积口径一致。增加房产数填写提示。 |
| 3 | pp5–6 | GV-03 一致地无需独立无负担或无争议证明。补说明，通函亦将该处理用于旧法下尚未审结的首签。 |
| 4 | p6 | 移民部官网的 265272 第 II 点（SRC-666 p2）明确律师证明效力，未明确只有登记申请时的发证做法始于哪天。在 SRC-666 发文至 SRC-375 生效前的历史窗口内，产权购买首签仅有登记申请凭证时，GV-03 返回 `UNKNOWN` 并附结构化 `PD-536`。自 SRC-375 第 3–4 条生效起接受登记申请凭证，包括尚未审结的较早递件。GV-08 核对续期应补的已完成登记证明。 |
| 5 | pp6–8 | GV-01 的工程行政文件日期、许可证更新或修订与厂房停用条件一致。原本为住宅后绕道转换、修法后才获准的新建项目等具体事实见第 4 节。 |
| 6 | pp8–9 | 一致，任务 143 已实现 GV-10 的旧门槛首签和 GV-03 的前旧卡持有人证明例外，签发前的后者见 PD-446。 |
| 7 | pp11–12 | GV-04 依据说明 7(β)，仅在短租豁免中核对过渡投资的锁定、房产数与交割条件。长期旅游转租、营业地址及其余用途的 GV-04 结果与 `origin/main` 一致。说明 7(α) 说明了可允许的带服务长期旅游转租及用途变更档的营业地址限制。首签递件是否早于交割由 GV-10 核对。 |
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
| 19 | p21 | C-05 和 GV-06 按 SRC-668 第 IV(1) 节核对续期递件时的有效保险，按 SRC-671 的施行日期核对年度保额、自付比例及条款。符合要求的境外保单可明示涵盖希腊或全球。首次境外递件回执依 SRC-086 第 10(11) 条。依赖延后补保险时，说明 19 的通知期限、复议和重新递件怎样适用于境外例外仍待确认（PD-535）。按期完成补证后，保险缺答和明确无保险的判定分别为 `UNKNOWN` 和 `NOT_MET`。 |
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
- SRC-665 至 SRC-671 的快照已在本机私有快照库受 Git 跟踪，SHA-256 与登记一致。远端归档状态未核对。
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
- **问题 5。** SRC-086 第 10(11) 条、SRC-669 第 III 节（pp3–4）与 SRC-550 p21 说明 19 分别用于回执与补证。已从境外授权递件、在法定期限内待补私保时，C-05 和 GV-06 为 `UNKNOWN`，与通函通知期限的衔接仍列 PD-535。本轮曾将已记录完成日但保险证据仍欠缺视为 `NOT_MET`，review159-2 改为区分缺答与明确不合规。补齐期限、可领回执及实际保险证据分别核对。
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
- review159-2 已核实 SRC-668 至 SRC-671 的四份快照在本机私有快照库归档，摘要与来源表相符。

### 4. 发现与建议

- 白俄罗斯暂停确切起点、双国籍以另一国籍递件及境外递件与保险通知期的衔接仍分别按 PD-538、PD-537、PD-535 处理。

## 审核修正（review159-2）

### 1. 做了什么

以下为建议的 commit。共用文件按对应改动分块暂存，`PROGRESS.md` 跟随对应行。

| 行 | 建议的 commit | 文件 |
| --- | --- | --- |
| 2210 | `Fix: 区分希腊境外保险缺答与补证结果（review159-2）` | `packages/engine/src/greece-common.ts`、`packages/engine/test/greece-property-family.test.ts`、`apps/web/lib/greece-fields.ts`、`apps/web/i18n/countries/greece-form.ts`、`apps/web/test/greece.test.tsx`、`docs/pending-details.md`、`PROGRESS.md` |
| 2211 | `Fix: 保持希腊房产用途与登记检查兼容（review159-2）` | `packages/engine/src/greece-property-family.ts`、`packages/engine/test/greece-property-family.test.ts`、`apps/web/lib/greece-fields.ts`、`apps/web/i18n/countries/greece-form.ts`、`apps/web/test/greece.test.tsx`、`docs/pending-details.md`、`PROGRESS.md` |
| 2212 | `Fix: 统一希腊投资者首签答项范围与回读校验（review159-2）` | `packages/engine/src/greece-full.ts`、`packages/engine/src/greece-property-family.ts`、`packages/engine/src/greece-rules.ts`、`packages/engine/src/index.ts`、`apps/web/lib/greece-draft.ts`、`apps/web/lib/greece-fields.ts`、`apps/web/test/greece.test.tsx`、`PROGRESS.md` |
| 2213 | `Test: 固定希腊旧输入与旧链接的逐项对照（review159-2）` | `apps/web/test/greece-task159-compat.test.ts`、`apps/web/test/fixtures/greece-task159-main.json`、`docs/SOURCES.md`、`docs/tasks/reports/159-gr-followups.md`、`PROGRESS.md` |

- 境外按期完成补件后，C-05 与 GV-06 的保险缺答或资料不全为 `UNKNOWN`，明确无保险为 `NOT_MET`，已证实合规保险为 `MET`。C-07 沿用基线的日期判断，完成日缺答时保留 `UNKNOWN`，已填日期逾期或尚未到达时为 `NOT_MET`。说明 19 的补件通知、复议和重新递件在境外例外下如何适用继续列 PD-535。根据 SRC-550 p21，在中英文保单题提示明示全球保障且覆盖在希居住风险与给付时可以选“是”。[SRC-086 第 10(11) 条](https://api.et.gr/apiFEK/1/2023/81/pdf#page=18) · [移民部通函目录](https://migration.gov.gr/egkyklioi-yma/)
- GV-04 按 SRC-550 p12 说明 7(β) 核对过渡投资的取得与用途。按期完成的原其他地区两处房产仍可通过 GV-04，提前递件则由 GV-10 判 `NOT_MET`。GV-03 保留 `origin/main` 的登记证明状态，SRC-375 生效后接受申请凭证，包括尚未审结的较早递件。更早的历史实践按 SRC-666 p2 和 SRC-550 p6 保留 PD-536 说明。换购题提示原交易未在原交割截止前完成的前提。[SRC-087 第 64(4) 条](https://api.et.gr/apiFEK/1/2024/49/pdf#page=50) · [SRC-375 第 3–4 条](https://api.et.gr/apiFEK/2/2025/6014/pdf)
- 问卷显隐、分享、请求构造和引擎共用申请人、路径、首签阶段及日期判断。申请人改为欧盟、欧洲经济区／瑞士或希腊类别后，投资者路径只显示 `GR-APPLICANT`，国籍与保护答项从分享及请求中移除。草稿和链接回读拒收空字符串枚举，也覆盖隐藏答项和枚举数组。已完成且可定位到可见问题的坏链接可打开问卷纠正。
- 以 `origin/main` 的 `86b91fd6` 运行旧引擎、草稿保存和分享编码，固定 38 个场景，覆盖 8 条希腊路径和基线中的 708 个逐项状态。回归重放旧引擎输入、旧本地草稿及 `#s=`／`#draft=` 旧链接。每个例外按场景显式登记，下表列出相对基线出现的全部状态变化。

| 检查 | 基线场景中的状态变化 | 官方依据 |
| --- | --- | --- |
| GV-10 | `MET → UNKNOWN`：过渡锁定材料缺答，原高价区换购还缺原房处数。 `MET → NOT_MET`：首签早于完成投资，或原高价区买多处。 | SRC-087 第 64(1)、64(4) 条，pp48–50，所订第 100(1) 条与过渡锁定规定。SRC-550 附件第 8–9 行，p25。 |
| GV-11 | 缺少旧版从未收集的国籍答案时，由无此检查变为 `UNKNOWN`。 | SRC-670 首段及 SRC-665 pp1–2，说明 22 见 SRC-550 pp22–23。俄白窗口和双国籍边界见 PD-537、PD-538。 |
| GV-12 | 缺少旧版从未收集的保护答案时，由无此检查变为 `UNKNOWN`。 | SRC-086 第 3(3)(ε)、(ζ) 条，公报 pp4108–4109。SRC-667 pp1–2 和 SRC-550 说明 17，pp19–20。 |
| C-05、GV-06 | `NOT_MET → MET`：符合新部令的短期有效保单，或原卡期内曾断保但递件时已有合规保险。 | SRC-668 第 IV(1) 节，pp15–16。SRC-671 第 1–2 条，pp1–2。 |
| C-05、GV-06 | `NOT_MET → UNKNOWN`：已境外递件且仍在补证期限内，尚未证明持有合规保险。GV-06 的 `MET → UNKNOWN` 另见拟在境外授权递件的发卡条件。 | SRC-086 第 8(ε)、10(11) 条，公报 p4120。SRC-669 第 III 节，pp3–4。SRC-550 说明 19，p21，衔接见 PD-535。 |

### 2. 怎么验证的

- 希腊投资与家属引擎专项通过 443 项。希腊网页及旧输入逐项回归通过 104 项。
- 已核对 SRC-665 至 SRC-671 在本机私有快照库受 Git 跟踪且 SHA-256 与来源表一致。SRC-668 至 SRC-671 的归档状态已同步。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码 0。Vitest 通过 10062 项，跳过 1 项，脚本测试通过 28 项。
- `pnpm build` 退出码 0。已确认希腊问卷、结果、对比和政策页生成静态 HTML。
- `git diff --check` 和敏感信息扫描均通过。另用相同扫描器核对两个未暂存的新测试文件。

### 3. 没做或没验证的

- 换购题能记录是否换购和房产数，无法独立核查原交易是否已经完成后再买房。题面已提示过渡换购仅适用于原交易未按期完成的情形。该限制来自 SRC-087 第 64(4) 条 p50 及 SRC-669 第 I 节 p1。
- 浏览器视觉验收、e2e 和 Git 提交由统筹执行。私有快照库的远端状态未核对。

### 4. 发现与建议

- 境外延期与通函通知、复议和重新递件的衔接继续列 PD-535。仅凭登记申请凭证能否在 SRC-375 生效前发证，继续列 PD-536。

## 审核修正（review159-3）

### 1. 做了什么

建议按下表提交。共用文件按对应改动分块，旧情景的状态预期随规则修正，截止日与待定项预期随 2217。

| 行 | 建议的 commit | 文件 |
| --- | --- | --- |
| 2214 | `Fix: 统一希腊过渡投资与短租豁免判断（review159-3）` | `packages/engine/src/greece-property-family.ts`、`packages/engine/test/greece-property-family.test.ts`、`apps/web/test/fixtures/greece-task159-main.json`、`PROGRESS.md` |
| 2215 | `Fix: 标出希腊历史登记凭证待确认（review159-3）` | `packages/engine/src/greece-property-family.ts`、`packages/engine/test/greece-property-family.test.ts`、`apps/web/test/fixtures/greece-task159-main.json`、`docs/pending-details.md`、`PROGRESS.md` |
| 2216 | `Fix: 统一希腊投资者答项范围与枚举回读（review159-3）` | `packages/engine/src/greece-property-family.ts`、`packages/engine/src/index.ts`、`apps/web/lib/greece-draft.ts`、`apps/web/lib/greece-fields.ts`、`apps/web/test/greece.test.tsx`、`PROGRESS.md` |
| 2217 | `Test: 补验希腊旧情景截止日与待定项（review159-3）` | `apps/web/test/greece-task159-compat.test.ts`、`apps/web/test/fixtures/greece-task159-main.json`、`docs/tasks/reports/159-gr-followups.md`、`PROGRESS.md` |

- GV-04 和 GV-10 共用第 64(4) 条的投资判断，核对锁定材料、原高价区单处限制和交割期限。只有 GV-10 核对首签递件时序。依据 SRC-087 第 64(4) 条（公报 p1200）和 SRC-550 说明 7(β)（p12）、附件第 8–9 行（p25）。
- 自 2024-10-25 起至 2025-11-11 生效前，购房首签仅有登记申请回执或律师的登记申请证明时，登记材料为 `UNKNOWN`。GV-03 因此待确认时，检查和路径的结构化结果列出 PD-536。自生效日起接受两类申请凭证，包括尚未审结的较早递件。日期沿用政策参数。依据 SRC-550 说明 4（p6）、SRC-666 第 II 点（p2）和 SRC-375 第 3–4 条（pp7–8）。
- 逐一核对了任务 159 新增的三个字段。三者均受申请人类别和是否选择投资者路径约束，再按各自条件筛选。

  | 字段 | 额外显示与分享条件 |
  | --- | --- |
  | `investorNationality` | 首签，且递件日在暂停检查覆盖期内 |
  | `protectionStatus` | 首签，且模拟日与递件日均在保护检查覆盖期内 |
  | `originalPropertyCount` | 原高价区过渡换购 |

- 草稿和分享回读共用枚举校验。未完成草稿可缺答，已填的空字符串或非法枚举会被拒收，包括隐藏字段与多选值。旧输入对照补验了境外补证截止日，以及登记、房产用途和保险检查的结构化待定项。

### 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码 0。Vitest 通过 10,073 项，跳过 1 项。脚本测试通过 28 项。
- `pnpm build` 退出码 0。希腊问卷、结果、对比和政策页均已静态生成。
- `git diff --check` 和 `node scripts/check-sensitive.mjs --all` 通过。
- 对照 SRC-087、SRC-375、SRC-550、SRC-666、SRC-669 的归档原文，并校验快照 SHA-256 与来源表一致。
- 回归覆盖过渡投资的 36 格边界、锁定材料、原房与新房数量、递件时序、两类登记凭证的历史窗口、三个字段从问卷到实际分享片段的显隐，以及未完成草稿中的非法枚举。
- 38 个旧情景继续逐项比对直接求值、本地草稿及两种旧链接，相关情景同时核对截止日及结构化待定项。境外补证期限依据 SRC-086 第 10(11) 条（公报 p4120），截止日从原递件日计算。

### 3. 没做或没验证的

- 浏览器视觉验收、e2e 和 Git 提交由统筹执行。本次改动保留在工作区。

### 4. 发现与建议

- SRC-669 第 I 节（p1）要求原房未按期完成交割才可按过渡规则换购。只保存换购标记的旧草稿缺少这项独立证据，其余条件齐备时仍可能按过渡换购判断。此类个案须用原交易记录核对。

## 审核修正（review159-4）

### 1. 做了什么

| 行 | 建议的 commit | 文件 |
| --- | --- | --- |
| 2218 | `Fix: 将希腊过渡投资条件限定到短租豁免（review159-4）` | `PROGRESS.md` 第 2218 行、`packages/engine/src/greece-property-family.ts` 的 GV-04 用途判断与来源、`apps/web/test/greece-task159-compat.test.ts`、`apps/web/test/fixtures/greece-gv04-main.json` |
| 2219 | `Fix: 按引擎读取条件同步希腊投资者答项（review159-4）` | `PROGRESS.md` 第 2219 行、`packages/engine/src/greece-property-family.ts` 的原房产处数适用条件、`packages/engine/src/greece-full.ts`、`packages/engine/src/greece-rules.ts`、`packages/engine/src/index.ts`、`apps/web/lib/greece-draft.ts`、`apps/web/lib/greece-fields.ts`、`apps/web/test/greece.test.tsx`、`docs/tasks/reports/159-gr-followups.md` |

- GV-04 按 SRC-550 p12 说明 7(β) 核对短租豁免。三个短租选项共用锁定、房产数和交割条件。依据说明 7(α)，恢复长期旅游转租、营业地址及其他用途在 `origin/main` 的 GV-04 输出。锁定材料和首签交割时序继续由 GV-10 核对，见 SRC-087 第 64(4) 条（p50）及 SRC-550 p25。
- 原房产处数的题面、校验、引擎请求和分享均使用引擎读取该字段时的判断。适用情形为 Β.5 范围内、处于首签或续期、适用过渡规定的原高价区换购。候选续期日跨过修法时，以原模拟日确定可用答项，缺少处数时换购检查待确认。首签国籍和国际保护继续共用已有引擎判断。同步更新报告开头的说明 4 和说明 7，明确历史登记凭证的结构化 `PD-536` 和短租豁免的适用范围。

### 2. 怎么验证的

- 在 `<scratchpad>` 解包 `origin/main` 的 `faee416a6603`，用旧编码器生成 48 条链接，覆盖六组过渡输入、七种用途和用途留空。逐格检查回读和双语 GV-04 输出，明确短租豁免的预期差异，并对旧链接再填明确齐备或不齐备的锁定材料，核对 GV-10 与 GV-04。
- 字段测试遍历五种申请人类别及留空、八条路径、首签与续期及阶段留空，共 144 组。逐字段核对引擎实际读取、题面、请求、分享片段和链接回读，另测过渡档位、区位、换购选项以及修法前的候选续期。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码 0。Vitest 通过 10268 项，跳过 1 项，脚本测试另通过 28 项。
- `pnpm --filter @uk-immigration/engine --filter web --workspace-concurrency=1 build` 退出码 0，希腊问卷和结果页已静态导出。
- `git diff --check` 和 `node scripts/check-sensitive.mjs --all` 通过。另扫描未跟踪的新增夹具和解码后的 48 条旧链接。SRC-550 和 SRC-669 的本地快照摘要与来源登记一致。

### 3. 没做或没验证的

- 浏览器视觉验收、e2e 和 Git 提交由统筹执行。

### 4. 发现与建议

- SRC-669 第 I 节（p1）要求原房未在原交割截止前完成才可按过渡规则换购。旧草稿若把已完成原交易后的另购标成换购，其余条件齐备时仍可能获得过渡认定。需要用原交易记录核对。

## 审核修正（review159-5）

### 1. 做了什么

建议按下表提交。共用文件按改动分块，`PROGRESS.md` 随各组带上对应行。

| 行 | 建议的 commit | 文件 |
| --- | --- | --- |
| 2220 | `Fix: 修正希腊过渡房产用途与全款锁定提示（review159-5）` | `PROGRESS.md`、`packages/engine/src/greece-property-family.ts`、`packages/engine/test/greece-property-family.test.ts`、`apps/web/i18n/countries/greece-form.ts`、`apps/web/test/greece-task159-compat.test.ts`、`apps/web/test/fixtures/greece-gv04-main.json` |
| 2221 | `Fix: 统一希腊投资者答项读取、显隐与分享（review159-5）` | `PROGRESS.md`、`packages/engine/src/greece-common.ts`、`packages/engine/src/greece-property-family.ts`、`packages/engine/src/index.ts`、`apps/web/app/greece/simulate/page.tsx`、`apps/web/lib/greece-draft.ts`、`apps/web/lib/greece-fields.ts`、`apps/web/test/greece.test.tsx`、`docs/tasks/reports/159-gr-followups.md` |

- 在 `origin/main` 的 `6d7caf626252` 隔离副本中，用同一旧链接输入复现。原其他地区两处普通房产合计 €250,000，2024-08-30 签最终合同并付清，材料齐备且未另付订金。两种用途的 GV-04 在主分支均为 `UNKNOWN`，本次有意修正为 `MET`。SRC-550 p12 说明 7(α) 允许符合条件的带服务长期旅游转租，营业地址限制适用于按第 100(2)(γ) 条用途变更档取得的房产。说明 7(β) 的过渡取得条件用于短租豁免。GV-10 单独核对过渡投资资格，交割逾期仍可判 `NOT_MET`。旧链接夹具保留主分支观察值，并逐格登记本次预期及依据。[SRC-550 说明 7](https://diavgeia.gov.gr/doc/%CE%A8%CE%A3%CE%99746%CE%9C%CE%94%CE%A8%CE%9F-%CE%94%CE%A7%CE%9C)
- 按 SRC-087 第 64(4) 条（PDF p50，公报 p1200），双语题面明确过渡期截止前付清、稍后签最终合同时的填写方法。在订金栏填全额比例和付清日，有按期付清的付款凭证时在锁定材料题选“是”。回归覆盖证据留空 `UNKNOWN` 与确认齐备 `MET`。截止日前已付清并签最终合同的情形可直接满足锁定条件。[SRC-087 第 64(4) 条](https://api.et.gr/apiFEK/1/2024/49/pdf#page=50)
- Β.5 问卷题面、校验、评估请求和新分享按引擎的字段适用条件处理，涵盖过渡锁定材料、订金、原房处数、首签国籍和保护、境外授权及投资者家属等答项。申请阶段清空或申请人改为欧盟类别后，锁定材料答项从题面、请求和分享移除。境外授权题移到投资者步骤，选定首签后可在同一步填写。字段回归自动枚举问卷字段与家属子字段，用实际引擎属性读取记录核对显隐、请求、分享片段与回读。其他路径继续可使用直接引擎输入中的原居留卡证据，现有家庭团聚判断继续通过回归。

### 2. 怎么验证的

- 在 `<scratchpad>` 解包 `origin/main` 并重放审核输入，确认两种用途的 GV-04 原为 `UNKNOWN`。当前分支以双语重放，核对 GV-03、GV-04、GV-10 均为 `MET`。
- 用 `pdftotext` 核对 SRC-550 说明 7、SRC-087 第 64(4) 条及 SRC-669 第 I 节，使用 `shasum -a 256` 确认快照与来源登记一致。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码 0。Vitest 通过 10,288 项，跳过 1 项，脚本测试另通过 28 项。境外授权题移到投资者步骤后复跑网页 lint 与 typecheck。
- `pnpm --filter @uk-immigration/engine --filter web --workspace-concurrency=1 build` 通过，希腊问卷、结果、对比及政策页完成静态导出。`git diff --check` 与 `node scripts/check-sensitive.mjs --all` 通过。

### 3. 没做或没验证的

- 浏览器视觉验收、e2e 和 Git 提交由统筹执行。

### 4. 发现与建议

- 旧草稿的换购标记无法证明原交易未在原交割截止前完成。已完成原交易后另购，若旧档误标换购且其余条件齐备，仍可能被判符合过渡换购。应查原交易记录。依据 SRC-087 第 64(4) 条 p50 及 SRC-669 第 I 节 p1。

## 审核修正（review159-6）

### 1. 做了什么

建议的 commit 为 `Fix: 恢复希腊投资者旧答项并保留续期预测材料（review159-6）`，对应 `PROGRESS.md` 第 2222 行。

- 引擎文件为 `packages/engine/src/{greece-full,greece-property-family,greece-rules,index}.ts`。网页文件为 `apps/web/app/greece/simulate/page.tsx` 和 `apps/web/lib/{greece-draft,greece-fields}.ts`。
- 回归文件为 `apps/web/test/{greece.test.tsx,greece-task159-compat.test.ts,fixtures/greece-review159-6-main.json}`。记录文件为 `PROGRESS.md` 和 `docs/tasks/reports/159-gr-followups.md`。
- 恢复 Ε9、登记、用途声明、家属答项等现有字段的主分支题面、引擎输入和分享行为，境外授权题回到共同材料步骤。审核复现的模拟日为 2025-11-01，卡片于 2026-03-20 到期。材料齐备时，旧草稿、旧链接和新分享均返回 `FUTURE`，最早递件日为 2026-01-20，`GV-08 = MET`。产权 Ε9、登记及用途声明依 SRC-375 PDF p7 第 2 条第 3(δ)、(ε)、(ζ) 项，生效依 PDF p8 第 4 条。[SRC-375](https://api.et.gr/apiFEK/2/2025/6014/pdf#page=7)
- 对本任务新增的国籍、保护、原房产处数和扩展到过渡投资的锁定材料题，问卷、评估和分享使用实际规则检查读取的字段，覆盖模拟日及引擎访问过的全部候选日。过渡换购的锁定材料和原房产处数可以在候选续期日才适用。锁定材料缺答时，过渡短租与原批条件检查仍为 `UNKNOWN` 并保有 PD-308。确认锁定材料后，其他条件齐备的样例恢复主分支的预测日期。依据 SRC-087 第 64(4) 条及 SRC-550 p12 说明 7(β)。[SRC-087](https://api.et.gr/apiFEK/1/2024/49/pdf#page=50)
- 主分支尚未收集的新首签信息继续按既有来源处理。国籍资格缺答的 GV-11 为 `UNKNOWN`，含旧法覆盖期的首签。保护资格缺答的 GV-12 为 `UNKNOWN`。依据 SRC-670 首段、SRC-665 pp1–2 和 SRC-086 第 3(3)(ε)、(ζ) 条（公报 pp4108–4109）、SRC-667 pp1–2。补齐合格答项后，两组首签用例恢复原路径状态。

### 2. 怎么验证的

- 在 `<scratchpad>` 解包 `origin/main` 的 `678f0dead5458`，由该版本生成 18 份合成旧草稿及旧分享片段，并记录题面字段。覆盖五种申请人类别及留空、未选投资者路径、首签、续期、材料新规前已可续期和跨新规生效日的续期预测。
- 在当前分支逐项对照两种语言的路径状态、最早递件日、每项检查状态及检查和路径的待定详情。覆盖本地存档、`#s=`、`#draft=` 和重新分享，并核对旧字段、评估请求及新分享内容。原分支对审核样例复现 `GV-08 = UNKNOWN`、路径 `UNKNOWN` 与最早递件日缺失。修复后两份网页专项测试通过 361 项。
- 用 `pdftotext` 核对 SRC-375 第 2 条第 3 款和第 4 条，以及 SRC-087 第 64(4) 条与 SRC-669 第 I 节。SRC-375、SRC-087、SRC-550、SRC-669 快照的 SHA-256 与来源表一致。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码 0。Vitest 通过 10,325 项，跳过 1 项，脚本测试通过 28 项。
- `pnpm --filter @uk-immigration/engine --filter web --workspace-concurrency=1 build` 退出码 0。确认希腊问卷、结果、对比和政策页均已重新生成非空静态 HTML。
- `git diff --check`、`node scripts/check-sensitive.mjs --all` 及新增夹具与 18 条解码分享的敏感信息扫描均通过。

### 3. 没做或没验证的

- 浏览器视觉验收、e2e 和 Git 提交由统筹执行。

### 4. 发现与建议

- 旧草稿的换购标记无法证明原交易未按期交割。已完成原交易后另购，若误标为换购且其余材料齐备，仍可能被判符合过渡换购。应核对原交易记录。依据 SRC-087 第 64(4) 条（PDF p50）及 SRC-669 第 I 节（p1）。
