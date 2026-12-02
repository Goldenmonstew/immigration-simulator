# 任务 162 · 澳大利亚预算费率核对日与访客签证原申请日

## 1. 做了什么

建议的 commit 分两组。

- `Fix: 更新澳大利亚预算费率核对日（任务 162）`。文件为 `packages/policy-data/src/parameters/australia-2026-11.ts` 的 `verifiedThrough`，`packages/engine/src/australia-fees.ts`，`packages/engine/test/australia-common.test.ts`，`apps/web/test/australia-task162-compat.test.ts`，`apps/web/test/fixtures/australia-task162-main.json`，`apps/web/lib/sources.ts` 与 `docs/SOURCES.md` 的 SRC-680、SRC-682、SRC-683，以及 `PROGRESS.md` 第 2360 行记录。
- `Feat: 按访客签证原申请日核对境内递交限制（任务 162）`。文件为 `packages/policy-data/src/parameters/australia-2026-11.ts` 的访客类别清单类型，`packages/engine/src/{australia,australia-check,australia-family,australia-full,index}.ts`，`packages/engine/test/australia-full.test.ts`，`apps/web/app/australia/simulate/{evidence-fields,page}.tsx`，`apps/web/i18n/countries/australia-form.ts`，`apps/web/lib/{australia-draft,australia-fields,australia-policy-rules}.ts`，`apps/web/test/australia-questionnaire.test.tsx`，`apps/web/lib/sources.ts` 的 SRC-681，`docs/SOURCES.md` 的 SRC-069、SRC-681，`docs/pending-details.md`，`docs/tasks/reports/162-au-asof.md`，以及 `PROGRESS.md` 第 2361 行记录。

任务 150 §4 第 1 点记录费用核对日。访客申请日的建议见任务 144 §4 第 2 点。澳大利亚 Federal Register 的 All versions 在本次核对时显示 Compilation 293 覆盖至 2026-11-27，另列 2026-11-28 生效的三份修订。按卷 1 对应段落逐项核对费率，再叠加三份修订。雇主 SAF 与入籍另查各自文书的现行版本。将各项预算的核对日统一推进至实际核对日 2026-12-01。整套规则和游戏沿用原有的通用 `policyAsOf`，因为这次核对的日期仅覆盖预算参数和本任务的访客条文。

### 官方原文定位

| 参数或判断 | 原文定位 | 核对结果 |
|---|---|---|
| `effectiveFrom`、太平洋护照清单 | SRC-680 vol 1 reg 1.03、Sch 1，SRC-200 vol 1 同条，SRC-066 的费率优惠小节，SRC-217 p1 | 本批预算的基准费率生效日仍是 2026-07-01。护照优惠使用既有清单。 |
| `employer`、`employerPrimarySecond` | SRC-680 vol 1 Sch 1 item 1114B(2)(a)–(b)，对照 SRC-200 vol 1 | 186 TRT 和 Direct Entry 的第一期、主申第二期与成年副申第二期金额均一致。 |
| `independent`、`nominated`、`regional`、`regionalHk`、`innovation` | SRC-680 vol 1 Sch 1 items 1137(3)–(4)、(4J)–(4K)，1138(2)，1139(2)，1113(2) | 189 两类、190、191 两类与 858 的标准／优惠第一期及适用第二期均与 SRC-200 一致。 |
| `partner`、`currentProspectiveMarriage`、`formerProspectiveMarriage`、`onshoreApplication` | SRC-680 vol 1 Sch 1 items 1124B(2)、1129(2)、1214C(2)、1220A(2)，SRC-600 Sch 1 items 7、11、17–18（reg 2.12C(10)–(11)、表 item 4、Sch 13 cl 16901） | 820/801、309/100 与 300 有关境内类别的基准费率一致。自 2026-11-28 起按已实现的 Class BS 规则计境内附加费。SRC-600 的其他类别及 Subclass 202 调价均不属于本预算。 |
| `returnVisa` | SRC-680 vol 1 reg 2.12C(7)–(9)、Sch 1 item 1128(2)，SRC-066 Apply on paper | 155/157 标准及优惠费、获准纸质递交附加费均一致。 |
| `nomination`、`trainingLevy` | SRC-680 vol 1 reg 5.37(2)–(3)，SRC-682 Details 指向现行 C02，正文 SRC-204 s 6(2) | 雇主提名收费及适用豁免、SAF 费率及营业额界线均一致。 |
| `citizenship` | SRC-683 Details 指向现行 C23，正文 SRC-209 Sch 3 items 5–18，SRC-061 s 21(4)(a)(i)，SRC-217 p1 | 核对普通／优惠、其他类别、法定免缴、子女随同与重新申请分项。金额均一致。 |
| 对预算无影响的修订 | SRC-680 vol 4 与 All versions，SRC-560 Sch 1 items 1–6，SRC-601 Schs 1–3 | C293 引入的 F2026L01500 主要改 485 递交与获批条件。SRC-560 改访客签证条件。SRC-601 涉及 417／462。它们未改本表所核对的费率。 |
| 访客签证原申请日 | SRC-560 s 2、Sch 1 items 1–6、Sch 13 cl 17101，Explanatory Statement Attachment B。改革前对照 SRC-680 vol 2 cls 600.611–600.615、601.611、651.611 | 从 2026-11-28 起申请的 600（全部类别）、601、651 强制附 8503。界线是这份签证的原申请日。改革前部分 600 本来就强制或可能附 8503，仍须看个案记录。 |
| 最近一次入境、持有及豁免 | SRC-069 ss 41(2A)、46(1A)(a)–(d)、82(2)，SRC-680 vol 1 regs 2.05、2.07AG 与 vol 3 Sch 8 cl 8503，SRC-681 Check your visa、After you request a waiver、表格 1447 p1 | 境内递交看最近入境以来是否持有相关签证及递交前有无适用的豁免。签证在递交时已经届满，也可能在最近一次入境之后持有过。豁免申请正在等待审批不构成已获豁免。已获技术类限定豁免还要核对拟申请的类别。 |

### 与 origin/main 的有意差异

| 样本或判断 | origin/main | 任务 162 |
|---|---|---|
| 2026-11-24 至 2026-12-01 的适用收费，费用资料完整 | 预算金额照列，状态因预测为 `UNKNOWN` | 第一、二期及雇主／入籍等预算按核对金额给 `MET`。费用答案不足仍为 `UNKNOWN`。 |
| 普通境内配偶，主申加一成年、一未成年副申，标准费率 | 11-27 的 AUD 20,505 与 11-28 的 AUD 25,005 均为预测 | 同额。11-28 的估算已含每人 AUD 1,500。按 review162-2 补齐合并递交日的费档确认后才为 `MET`。 |
| 境外配偶或太平洋护照优惠 | 样本的 AUD 20,505 或 AUD 16,810 为预测 | 核对期内同额。按实际合并递交日判费，一般费档需补该日确认（review162-2）。 |
| 费率生效日前与核对日之后 | 生效日前以旧费表或收据为准，核对日之后只作预测 | 仍为 `UNKNOWN`。预测文案引用新的核对日。 |
| 只有旧签证记录、旧 8503 自报题 | 按相关递交条件及自报题评估 | 逐项回归与旧结果一致，费用差异见上文。 |
| 新访客记录 | 无访客原申请日与按签证记录的豁免证据 | 在相关境内路径可填原申请日、豁免类别及证据日期。明示未豁免且证据覆盖递交日可判 `NOT_MET`。记录不齐、日期矛盾或日内先后不明时为 `UNKNOWN`（PD-550）。有效豁免可满足访客项，仍需各自的递交条件和其他限制证据。 |

2026-11-24 的主分支样本覆盖全部 11 条路径。186 TRT／DE、189 打分类／香港类及 190 的样本家庭预算均为 AUD 10,745。191 偏远地区及香港类分别为 AUD 1,105、AUD 10,735。858 为 AUD 10,915，网上递交 RRV 为 AUD 1,475。186 两条路径的雇主预算各为 AUD 5,540。上述样本的材料足以确认金额。入籍的 AUD 595 是排除重申免缴前的估算，状态为 `UNKNOWN`（PD-551）。配偶样本见上表。

访客字段的问卷显隐、分享过滤及引擎读取复用相同条件。改模拟日保留原证据。已递交的境内配偶按原合并递交日，其他境内路径按这次评估的拟递交日。无新记录的旧路径使用原 8503 自报题。填了访客记录但没有完整的近期出入境、签证或豁免证据时，引擎保守判断。既有手填的 2.07AG 跨境及其他签证限制继续按原有逻辑判断。

## 2. 怎么验证的

- 用 `git archive origin/main`（`f118aa570eab9b0e2319ed90e877a905da025362`）在隔离目录运行源分支测试，生成 9 组旧输入、旧草稿及旧链接，并生成旧游戏存档和结局链接。对照测试 `task 162 preserves origin/main outputs for … except verified budgets` 按 11 条路径和样本比较结果元数据、全部检查、说明、来源和待定项，仅允许上表所列费用差异。另跑 `task 162 opens an Australia game save and ending link created on origin/main`。
- 引擎测试 `verified fees distinguish the old cutoff, surcharge commencement, and first unverified day`。访客测试 `uses the original … application date at the SRC-560 cutoff, even after the visa expires`、`distinguishes no visitor application date, absent waiver evidence and confirmed no waiver`、`rechecks dates without clearing a visitor waiver or applying it before it is effective`、`holds the 8503 check to the last entry and accounts for replacement by another substantive visa`、`checks the original onshore partner date and the scope of a skilled waiver`。
- 问卷测试 `visitor fields use the same scope for the questionnaire, share and evaluation`、`visitor waiver readback rejects empty and unknown enum values on both draft and share boundaries`，含中英文服务端静态渲染和分享链路回读。
- 来源登记解析器校验 17 份相关快照的 HTTPS URL 与 SHA-256。法规卷 1 的 15 项对应段落与旧版逐字比对。SRC-560 条例与说明、SRC-204、SRC-209 的复抓字节与既有快照一致。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码 0。Vitest 通过 11,206 项，跳过 1 项。脚本测试另通过 34 项。
- `git diff --check` 通过。`node scripts/check-sensitive.mjs --all` 通过，新增文件用同一检查器的规则另行核验。

## 3. 没做或没验证的

- 由统筹代为提交并运行浏览器视觉检查及 e2e，端口 4533。实现过程中只执行只读 Git 命令。
- 快照库符号链接只读。新增快照存于 `<scratchpad>/162-au-sources/snapshots`，登记表已附官方 URL 和 SHA-256。请统筹将这些文件纳入私有快照库。

  - `2026-12-01-au-migration-regulations-register.html`
  - `2026-12-01-au-migration-regulations-c293-vol1.html`
  - `2026-12-01-au-migration-regulations-c293-vol2.html`
  - `2026-12-01-au-migration-regulations-c293-vol3.html`
  - `2026-12-01-au-migration-regulations-c293-vol4.html`
  - `2026-12-01-au-migration-act-review-amendment.html`
  - `2026-12-01-au-home-affairs-no-further-stay-waiver.html`
  - `2026-12-01-au-no-further-stay-waiver-form.pdf`
  - `2026-12-01-au-saf-charges-register.html`
  - `2026-12-01-au-citizenship-regulation-register.html`

## 4. 发现与建议

- 这次核对也确认 Compilation 293 的 F2026L01500 调整 485 的首次递交及家属要求，SRC-601 调整 417／462。问卷目前从已持有的前置签证开始计算，申请这些前置签证本身属另项范围。
- 早期 600 的不同类别可能强制或酌情附加 8503。继续以批签信、VEVO 与原有问卷自报核对。需自动还原早期 600 条件时，可另行核对类别、旧条文及特殊个案。

## 审核修正（review162-1）

### 1. 做了什么

建议的 commit 分三组。

- `Fix: 仅确认可判定的澳大利亚预算费档（review162-1）`，涉及 `packages/engine/src/australia-fees.ts`、`packages/engine/test/australia-common.test.ts`。入籍重申可能免缴时保留 `UNKNOWN`（PD-551）。合并配偶申请缺递交类别时同样待确认。新核对区间的预算附 `verifiedThrough.sources`。
- `Fix: 分开核对访客签证持有期和豁免范围（review162-1）`，涉及 `packages/engine/src/{australia,australia-check,australia-family,australia-full,index}.ts`、`packages/engine/test/australia-full.test.ts`、`apps/web/i18n/countries/australia-form.ts`、`apps/web/lib/{australia-draft,australia-fields,australia-whatif}.ts`、`apps/web/test/australia-questionnaire.test.tsx`。旧「等待豁免」能唯一对应逐签证决定时按获准日评估，无法对应或同日先后会改变结论时按 PD-550 输出 `UNKNOWN`。SRC-069 s 46(1A) 单独核对境内递交的最近入境范围。SRC-680 vol 1 reg 2.07AG(1) 的类别限制在再次入境后仍适用，境外清单外递交按 PD-455 待确认。逐签证选项只列 reg 2.05(4)、(4AA)、(4AB)。引擎、题面和分享共用逐路径、逐递交日的判断。改日期保留本机证据。
- `Test: 补澳大利亚旧草稿和分享回归（review162-1）`，涉及 `apps/web/test/{australia-task162-compat.test.ts,fixtures/australia-task162-main.json}`、`docs/{SOURCES,pending-details}.md`、`docs/tasks/reports/162-au-asof.md`、`PROGRESS.md`（2362–2364）。补入籍重申和旧豁免答案的主分支夹具，登记法条定位。

2026-11-24 至 2026-12-01 核对区间逐项确认如下。表中的「可确定」以该费档的答项具备为前提，缺少对金额有影响的答项时保留 `UNKNOWN`。主分支先前已覆盖的费率日期沿用其输出。

| 预算项 | 可确定／仍待确认 | 依据 |
|---|---|---|
| 186 TRT／Direct Entry 第一期 | 可确定，按主申护照与合并申请人数及年龄档 | SRC-680 vol 1 Sch 1 item 1114B(2)(a)，reg 1.03 |
| 186 TRT／Direct Entry 第二期 | 可确定，按内政部对主申及成年副申的应缴评定和适用免缴情形 | SRC-680 vol 1 Sch 1 item 1114B(2)(b) rows 1–4 |
| 189 打分类第一、二期 | 可确定，按第一期护照与家属档，以及成年副申的第二期应缴人数 | SRC-680 vol 1 Sch 1 item 1137(3)–(4) |
| 189 香港类第一、二期 | 可确定，按第一期护照与家属档，以及主申与成年副申的第二期应缴情况 | SRC-680 vol 1 Sch 1 item 1137(4J)–(4K) |
| 190 第一、二期 | 可确定，按第一期护照与家属档，以及成年副申的第二期应缴人数 | SRC-680 vol 1 Sch 1 item 1138(2) |
| 191 偏远地区类第一、二期 | 可确定，按第一期护照与家属档，第二期为零 | SRC-680 vol 1 Sch 1 item 1139(2)(a)(i)–(ii)、(b) |
| 191 香港类第一、二期 | 可确定，按第一期护照与家属档，以及主申与成年副申的第二期应缴情况 | SRC-680 vol 1 Sch 1 item 1139(2)(a)(iii)–(iv)、(b) |
| 858 第一、二期 | 可确定，按第一期护照与家属档，以及主申与成年副申的第二期应缴情况 | SRC-680 vol 1 Sch 1 item 1113(2) |
| 820／801 普通、符合条件的现持 300 或曾持 300，及 309／100 普通合并递交 | 可确定，按递交类别、护照及家属档。境内合并递交还按生效日与护照档计附加费。缺递交类别或另行递交的副申缺个案条件时仍待确认 | SRC-680 vol 1 Sch 1 items 1124B(2)、1129(2)、1214C(2)、1220A(2)，SRC-600 Sch 1 items 7、11、17–18 |
| 155／157 返程费及纸质附加费 | 基础费按护照档逐人计算。纸质附加费按下文 review162-2 的法定豁免规则判断 | SRC-680 vol 1 Sch 1 item 1128(2)，reg 2.12C(7)–(9)，SRC-700 PDF p 2 |
| 186 TRT／Direct Entry 雇主提名费 | 可确定，TRT 按岗位地区，186 Direct Entry 按 ENS 档 | SRC-680 vol 1 regs 5.19(10)、5.37(2)–(3) |
| 186 TRT／Direct Entry SAF 培训税 | 可确定，按雇主营业额档 | SRC-204 s 6(2)，现行版本登记 SRC-682 |
| 入籍已确认的服役、合格历史儿童移民、无国籍或子女随同免缴 | 可确定，费用为零 | SRC-209 Sch 3 items 5、6、9、15，现行版本登记 SRC-683 |
| 入籍普通、优惠、其他类别及前次参加考试的重申 | 仍待确认。现有答项无法排除前次仅因居住要求被拒且及时重申的免缴。前次考试日期只用于估算费档 | SRC-209 Sch 3 items 7–8、10、13–18，PD-551 |

### 2. 怎么验证的

- 在隔离目录从 `origin/main`（`e2874c3c`）生成 13 组旧输入及编码链接，覆盖 11 条路径。对照直接评估、本地草稿、两种链接入口和旧游戏存档及结局。结果逐项比对检查、说明、来源、最早日期与待定项，限定差异为费率核对及其待定项。
- 表驱动与枚举用例覆盖旧待批与逐签证证据的对应关系、日期前后及同日、再次入境、全部签证路径的类别限制、逐签证 8503 双语选项、未来及已失效签证的题面与分享过滤、改期和对比后回读，以及入籍免缴和配偶费档缺答。
- 重新计算 22 份已有官方快照的 SHA-256，均与 `docs/SOURCES.md` 一致。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过。Vitest 通过 11,246 项，跳过 1 项。脚本测试另通过 34 项。
- `pnpm --filter web build` 通过，确认澳大利亚问卷、结果和对比页的静态产物已生成。
- `git diff --check`、`node scripts/check-sensitive.mjs --all` 通过。

### 3. 没做或没验证的

- Git 提交、浏览器视觉验收及 e2e 由统筹执行。本轮复用已归档的官方快照。

### 4. 发现与建议

- 逐签证题可登记已经获准的 reg 2.05(4AB) 8503 豁免。Safe Haven Enterprise visa 持有人是否符合 reg 2.06AAB(2) 的资格仍属个案核对范围。


## 审核修正（review162-2）

### 1. 做了什么

- 建议的 commit **`Fix: 核实澳大利亚纸质返程签与其他预算的适用费档（review162-2）`**。涉及 `packages/engine/src/{australia-fees,index}.ts`、`packages/engine/test/australia-common.test.ts`、`packages/policy-data/src/parameters/australia-2026-11.ts`、`apps/web/app/australia/simulate/{evidence-fields,page}.tsx`、`apps/web/i18n/countries/{australia-form,australia-module}.ts`、`apps/web/lib/{australia-draft,australia-fields,sources}.ts`、`apps/web/test/{australia-questionnaire.test.tsx,australia-task162-compat.test.ts,fixtures/australia-task162-main.json}`、`docs/{SOURCES,pending-details}.md`、本报告和 `PROGRESS.md` 第 2365 条。
- 将 155／157 获准纸质递交和附加费豁免分别判断。SRC-700 PDF p 2 Schedule items 1、2、5、7、8、9、10 逐项列入问卷。前澳大利亚公民依 item 7 直接免收。已依 reg 2.05 获指定签证条件正式豁免等情形可在纸质附加费题确认。有明确的当日证据排除所有豁免时才加收 AUD 80。缺答或改期后证据未覆盖拟递交日时，保持 `UNKNOWN`（PD-552）。旧链接中的纸质许可独立保留为递交方式。新确认字段按引擎的适用范围过滤分享，完整答项留在本机。
- 核对日推进覆盖两个预算检查 ID，分布在以下 13 个路径与检查组合。只有满足表中条件才可由 `UNKNOWN` 升为 `MET`。表内为已核对区间，历史和未来预测仍按各自日期判断。

| 费用输出 | 可确认的适用费档与全部豁免 | 原文定位 |
|---|---|---|
| 186 TRT 家庭预算 | 第一期按护照及同表成年、未成年人数。第二期按拟递交日年龄、Functional English、正式应缴评定或宗教提名免缴，副申须填排除免缴情形后的应缴人数。仅回答「未评定须缴」而没有其他证据时为 `UNKNOWN`。 | SRC-680 vol 1 Sch 1 item 1114B(2)(a)–(b)，vol 2 cl 186.311(3)–(5)，PD-554 |
| 186 Direct Entry 家庭预算 | 与 TRT 同一套申请费档及第二期豁免要求。 | 同上 |
| 189 打分类家庭预算 | 第一期按护照及同表人数。第二期还须确认主申的年龄或 Functional English，并明确副申应缴人数。获邀时的 Competent English 与递交时的收费适用口径分别核对。 | SRC-680 vol 1 Sch 1 item 1137(3)–(4)，vol 2 cl 189.311(3)–(5)，PD-554 |
| 189 香港类家庭预算 | 第一期按护照及同表人数。第二期确认主申免费证据及副申应缴人数，未确认主申应缴评定时为 `UNKNOWN`。 | SRC-680 vol 1 Sch 1 item 1137(4J)–(4K)，vol 2 cl 189.311(3)–(5)，PD-554 |
| 190 家庭预算 | 第一期按护照及同表人数。第二期还须确认主申的年龄或 Functional English，并明确副申应缴人数。 | SRC-680 vol 1 Sch 1 item 1138(2)，vol 2 cl 190.311(3)–(5)，PD-554 |
| 191 偏远地区类家庭预算 | 第一期按护照及同表人数，第二期为零。 | SRC-680 vol 1 Sch 1 item 1139(2)(a)(i)–(ii)、(b) |
| 191 香港类家庭预算 | 第一期按护照及同表人数。第二期确认主申免费证据及副申应缴人数。 | SRC-680 vol 1 Sch 1 item 1139(2)(a)(iii)–(iv)、(b)，vol 2 cl 191.311(3)–(5)，PD-554 |
| 858 家庭预算 | 第一期按护照及同表人数。第二期确认主申免费证据及副申应缴人数。 | SRC-680 vol 1 Sch 1 item 1113(2)，vol 3 cl 858.321(3)、(3A)、(4)，PD-554 |
| 820／801 及 309／100 家庭预算 | 境内现持或曾持 300 的优惠按选定的法定类别。境内外一般费档要确认对应路径和合并递交日，明确排除 subclass 445 免缴及其他特殊费档，未确认时展示估算并保持 `UNKNOWN`。境内附加费按递交日、护照及同表人数。 | SRC-680 vol 1 reg 2.12C(2)、Sch 1 items 1124B(2)、1129(2)、1214C(2)、1220A(2)，SRC-600 reg 2.12C(10)–(11)，PD-553 |
| 155／157 返程预算 | 按护照确定基础费。网上递交或已确定免附加费时只收基础费。纸质递交的七项豁免全数排除才加收。许可本身无法确定附加费。 | SRC-680 vol 1 reg 2.12C(7)–(9)、Sch 1 item 1128(2)，SRC-700 pp 1–2，PD-552 |
| 入籍申请预算 | 已确认适用服役、合格历史儿童移民、无国籍或随家长同表免缴时可确认零费用。其余费档的已有答项无法排除重申免缴，保持 `UNKNOWN`。 | SRC-209 Sch 3 items 5–18，PD-551 |
| 186 TRT 雇主预算 | 提名费由岗位是否位于偏远地区确定。SAF 按提名前已结束年度的法定营业额分档，缺岗位或营业额资料时为 `UNKNOWN`。 | SRC-680 vol 1 reg 5.37(2)，SRC-204 ss 4、6(2)–(3) |
| 186 Direct Entry 雇主预算 | 186 Direct Entry 适用 ENS 提名费，SAF 按法定营业额分档。SRC-204 s 6(3) 的免缴只适用 Labour Agreement，不属于这两条 186 路径。 | SRC-680 vol 1 regs 5.19(10)、5.37(3)，SRC-204 ss 4、6(2)–(3) |

### 2. 怎么验证的

- 用 `git archive origin/main`（`39baa082`）生成 15 组旧输入及旧链接，覆盖直接评估、本机草稿、两种链接入口和旧游戏存档及结局。新增的旧链接样本中，main 对两份纸质申请都给 `UNKNOWN / AUD 1,555`。本轮前公民样本给 `MET / AUD 1,475`，其他缺豁免答项的纸质样本仍为 `UNKNOWN`。
- 引擎的一张表覆盖上述 13 个预算输出的确认及待确认分支。Web 回归覆盖纸质费答项的空值、否、是，改期和旧证据，本机回读与分享过滤，以及配偶标准费档证据随实际递交日和境内外路径切换。
- SRC-700 PDF 和登记页的 SHA-256 已与 `docs/SOURCES.md` 登记核对。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过。Vitest 通过 11,322 项，跳过 1 项。脚本测试另通过 34 项。首次全量测试发现政策页 URL 与登记不一致，统一 URL 后重新运行整套验收。
- `pnpm --filter web build` 通过，核实澳大利亚问卷、结果和对比页的静态产物已生成。
- `git diff --check`、`node scripts/check-sensitive.mjs --all` 以及 16 个解码后旧链接的敏感内容检查均通过。

### 3. 没做或没验证的

- Git 暂存、提交，浏览器视觉验收及 e2e 由统筹执行。
- 快照库符号链接写入受限，两份原件在 `<scratchpad>/162-au-review2/`，待统筹归档。
  - `2026-12-02-au-immi-16-099-non-internet-charge.pdf`
  - `2026-12-02-au-immi-16-099-register.html`

### 4. 发现与建议

#### 已知限制

- 境外 858 等只需要核对技术类豁免范围的路径，逐签证的 `not-waived` 或一般豁免枚举仍可能进入分享。审核已验证这些值对该路径结果无影响。
- 历史 820 原递交日在较后步骤填写。若该日期使前一步的访客原申请日重新变得适用，用户可能需要返回前一步补答。
- SRC-681 归档 HTML 缺少 `Check your visa` 和 `After you request a waiver` 正文。表格 1447 p 1 和可读的官方网页仍可交叉核对。
- 除本轮支持的费档外，少见配偶费率、单独的永久阶段申请和分开递交的副申费用仍需按个案核实。问卷未收集非 186 主申的第二期正式应缴评定，相关个案的家庭总额保持待确认。雇主预算按拟发生的提名估算，已付金额以原提名日期和收据为准。

## 审核修正（review162-3）

### 1. 做了什么

- `Fix: 按逐签证证据判定澳大利亚 8503 豁免（review162-3）`。涉及 `packages/engine/src/{australia,australia-check,australia-family,australia-full,index}.ts`、`packages/engine/test/australia-{8503,full}.test.ts`、`apps/web/{app/australia/simulate/{evidence-fields,page}.tsx,i18n/countries/australia-form.ts,lib/australia-draft.ts,lib/australia-fields.ts,test/australia-questionnaire.test.tsx,test/fixtures/australia-task162-main.json}`、`docs/{SOURCES,pending-details}.md` 与 `PROGRESS.md` 的 2366 号记录。SRC-069 s 46(1A)(a)–(d)、SRC-560 Sch 1 item 6（Sch 13 cl 17101）、SRC-680 vol 1 regs 2.05(4)、(4AA)、2.07AG(1) 和 SRC-681 的 `Check your visa`、`After you request a waiver`。对唯一的相关 601 签证，境内 820 的总题及配偶题均答待批、逐签证明示未获豁免时，证据日留空仍为 `NOT_MET`。已获批的豁免按决定日核对。只剩 reg 2.07AG(1) 类别判断的路径仅询问和分享技术类豁免及其日期。把历史 820 的相关签证题放到原递交日所在步骤，改日期保留本机答案。旧记录由未获豁免改答已获批时，须补正式决定日期。
- `Fix: 在澳大利亚对比页改期后重算费用证据（review162-3）`。涉及 `apps/web/lib/australia-whatif.ts`、`apps/web/test/australia-whatif.test.ts`、`packages/engine/src/australia-fees.ts` 与 `PROGRESS.md` 的 2367 号记录。对比从完整本机草稿应用改期，再按新情景过滤。回到证据日后，纸质返程签附加费的“免收”和“应收”均恢复确认，境内外配偶普通费档也可恢复。费档依据仍为 SRC-680 vol 1 reg 2.12C(7)–(11)、Sch 1 items 1124B、1128、1129、1214C、1220A，及 SRC-600、SRC-700 第 1–2 页。
- `Docs: 记录 8503 判断表与审核验收（review162-3）`。涉及本报告与 `PROGRESS.md` 的 2368 号记录。

#### 8503 判断表

表中的 `M` 为 `MET`，`N` 为 `NOT_MET`，`U` 为 `UNKNOWN`。以本次递交的其他条件满足为前提。先确定本次递交使用哪道题，再按该题的答案和逐签证证据交叉读取。两道总题各有以下七种答案。拟递交 820 优先读同一拟递交的配偶题，配偶题空白时使用同地点的总题。已填原合并递交日且有逐签证证据的 820 读配偶题。其他有逐签证证据的路径读总题。两道题均有答案时，各自仍描述自己的递交。无逐签证证据的旧草稿保留旧版同日共享及不同日期分开核对的行为。

| 有效总题（总题或配偶题） | 已证明阻碍 | 已报批准，时点未定 | 一份，逐签证豁免缺答 | 多份，有缺答 | 一份，批准已生效 | 多份，所有批准已生效 |
| --- | --- | --- | --- | --- | --- | --- |
| 逐签证答案与日期 | 适用 8503 且明确未获豁免，日期填写与否均成立。或者批准日期晚于递交，或者已生效的技术类豁免不适用本类别 | 答已获批准但无有效日期，或批准与递交同日 | 一份相关签证的豁免答项留空，已有日期不作批准证据 | 至少一份缺答，其余允许已批准生效 | 一般豁免在递交前获批，或适用本类别的技术类豁免在递交前获批 | 每份都达到左格条件，允许一般与技术类豁免混用 |
| 多份不同证据的归并次序 | 任一份满足即用此列 | 无前列情况，任一份批准时点未定 | — | 无前两列情况，仍有缺答 | — | 其余情况 |
| 境内两题都缺有效答复 | N① | U② | U③ | U③ | U④ | U④ |
| 境内答无限制 | N① | U② | U③ | U③ | M⑤ | M⑤ |
| 境内答已获一般豁免 | N① | U② | M⑥ | U③ | M⑤ | M⑤ |
| 境内答已获技术类豁免，类别不在清单 | N① | N⑦ | N⑦ | N⑦ | N⑦ | N⑦ |
| 境内答已获技术类豁免，类别在清单 | N① | U② | M⑥ | U③ | M⑤ | M⑤ |
| 境内答已获豁免但依据不明，类别不在清单 | N① | U② | U⑧ | U③ | M⑥ | U⑧ |
| 境内答已获豁免但依据不明，类别在清单 | N① | U② | M⑥ | U③ | M⑤ | M⑤ |
| 境内答已申请、等待决定 | N① | U② | N⑨ | U⑩ | M⑥ | U⑩ |
| 境内答受限制且未获豁免 | N① | N⑪ | N⑪ | N⑪ | N⑪ | N⑪ |
| 境外递交清单内类别，任一总题组合 | M⑫ | M⑫ | M⑫ | M⑫ | M⑫ | M⑫ |
| 境外递交清单外类别，任一总题组合 | 逐份只检查技术类豁免。已有递交前生效的技术类豁免，或有效总题答技术类豁免／豁免依据不明时为 U⑬ | 逐份技术类豁免已报批准但无有效日期或与递交同日时为 U②，可与 U⑬ 并列 | 无前两格技术类证据时 M⑫ | 同左 | 生效的技术类豁免走 U⑬，一般豁免走 M⑫ | 任一份有同样技术类证据则用 U⑬ 或 U②，其他为 M⑫ |

① SRC-069 s 46(1A) 或 SRC-680 reg 2.07AG(1) 已证明至少一个独立阻碍。明确未获豁免不要求日期。② 缺正式生效时点或无法确定同日先后（PD-550）。③ 相关签证缺可对应的豁免证据。④ 逐签证只提供该份签证的 8503 资料，缺对其他相关限制的总题答复。⑤ 对已知 8503 均有适用且已生效的豁免，总题也已给出适用的答复。⑥ 可把总题和唯一相关签证对应起来，或者用唯一正式决定确认依据与时点。⑦ SRC-680 reg 2.07AG(1) 独立限制所选类别。⑧ 现有信息不能确认依据是否适用于递交类别。⑨ 待批在 SRC-681 指引下不构成已豁免，且可对应唯一已知适用的签证。⑩ 多份可能相关，无法可靠地把旧待批答项对应到一份签证（PD-550）。⑪ 总题已明确声明存在独立的适用限制且未获豁免。⑫ SRC-069 s 46(1A)(a) 的境内门槛不适用，reg 2.07AG(1) 对清单内类别不构成类别障碍，清单外无此证据时保留原境外口径。⑬ reg 2.07AG(1) 的境外效力沿用 PD-455。

### 2. 怎么验证的

- 从 `git archive origin/main`（`31c77293`）重新生成 18 组旧草稿及旧链接，含三组补充的 820 总题／配偶题相同或不同日期对照。测试回读直接评估、本机草稿、`#s=` 和 `#draft=` 两种入口的逐项结果，费用沿用此前登记的预期差异。另回读已有主分支游戏存档及结局链接。
- `packages/engine/test/australia-8503.test.ts` 枚举七种总题 × 七种配偶题 × 四种逐签证答案 × 四个日期档，逐份遍历一份或两份相关签证的组合。境内分别覆盖拟递交 820、历史 820 及清单内类别。境外覆盖 309、858 和清单内类别。每个入口包含 13,328 个组合，共 79,968 个判定。Web 测试从实际题目操作复现 review162-3 的 601 待批案例，检查本机和两个链接入口，并补历史改期和费用改期回归。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码为 0。Vitest 通过 11,338 项，跳过 1 项。仓库脚本测试另通过 34 项。
- 最终工作树另跑 `pnpm lint`、`pnpm typecheck` 和三份澳大利亚 Web 回归，69 项通过。`pnpm --filter web build` 通过，确认澳大利亚问卷、结果与对比页的静态 HTML 已生成。
- `git diff --check`、`node scripts/check-sensitive.mjs --all`、两份新增测试及 19 个解码后旧链接的敏感内容检查均通过。

### 3. 没做或没验证的

- Git 暂存、提交、浏览器视觉验收及 e2e 由统筹执行。
- 新快照已登记并核对 SHA-256。`policy-sources/` 的符号链接目标只读，`2026-12-02-au-home-affairs-no-further-stay-waiver.html` 待从 `<scratchpad>/162-au-review3/` 归档。新旧 HTML 的内嵌折叠栏数据均有两节正文，直接提取可独立复核。

### 4. 发现与建议

#### 已知限制

- 豁免决定与递交同日、日内出入境先后不明、旧待批涉及多份可能相关签证，以及无法核实改革前 subclass 600 的实际条件时，仍需补证或核对官方记录（PD-550）。技术类豁免在境外的效力继续按 PD-455。
- 旧答项没有签证编号，也没有独立保存总题证据日期。两道总题不同的历史旧档按既有日期和答项优先级回读。未获豁免的答复表示本次情景递交时的状态，变更事实后应更新答复。
- 历史 820 的逐签证证据可在原递交日所在步骤补填。首次入境及出入境记录仍在基本资料步骤维护。
- 分享链接只带分享当时参与评估的证据。对比页能恢复完整本机草稿中日期匹配的证据，单独打开分享链接时，改回原证据日仍需要重新补答被过滤的证据。
