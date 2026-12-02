# 任务 161 · 新西兰到埠居民签证转永居与所在地提示

## 1. 做了什么

### `Fix: 按同一张到埠居民签证核对永居持签期（任务 161）`（PROGRESS 2340）

- `packages/engine/src/{index,new-zealand-resident}.ts`、`packages/engine/test/new-zealand-resident.test.ts`
- `apps/web/lib/{new-zealand-draft,new-zealand-fields,sources}.ts`、`apps/web/i18n/countries/new-zealand-form.ts`、`apps/web/test/new-zealand-questionnaire.test.tsx` 中的永居字段相关改动
- `apps/web/test/{new-zealand-task161-compat.test.ts,fixtures/new-zealand-task161-main.json}`、`docs/{SOURCES,pending-details}.md`、本报告、`PROGRESS.md` 第 2340 行号

普通永居本人评估新增到埠签证依据和可核实日期。RV2.5(a) 连续持签从同一张签证获批日起算。有效旅行条件保住同一张签证时沿用原获批日。离境失效并获新签后，持签期从新签获批日起算。曾持有人按实际失效日核对持续持有和申请宽限。RV2.5.1 的两个窗口可各自累计已核实的实际居民在境日，包括入境日和出境日。税务居民或安家方式需要居民在境天数时使用同一份计数。持签期、两段窗口、在境天数及宽限全部复用现有 `packages/policy-data` 参数。

问卷、分享过滤和引擎共用适用条件。答使用其他签证时走既有评估。旧档只给过澳大利亚旅行条件或入籍依据时，永居所用签证待确认。缺少适用日期的签证或在境证据时分别挂 PD-545、PD-546。新签未达持签条件且仍可能有一张在宽限内失效的合资格前签时挂 PD-547。调整模拟日保留所填日期，由引擎按证据覆盖范围评估。

| 官方定位 | 核对结果 |
| --- | --- |
| SRC-676 · RV2.5(a)(i)–(ii)、(b)、RV2.5.1、RV2.5.5(a)、RV2.5.20(a) | (a) 核对同一张居民签证的连续持有，(b) 另查首个居民在境日，承诺方式按居民在境日。 [INZ 原文](https://opmanual.immigration.govt.nz/content/en/30505.html) |
| SRC-677 · RV3.20.1(a)–(b) | 旅行条件变更从当前签证获批日算起，按 RV2 申请永居仍适用 RV2.5 的条件。 [INZ 原文](https://opmanual.immigration.govt.nz/content/en/30498.html) |
| SRC-678 · R5.30.1(a)–(b) | 持有效澳大利亚护照、永久居民签证或居民返程签证者可在到埠时获发居民签证，受入境资格条款约束。 [INZ 原文](https://opmanual.immigration.govt.nz/content/en/30996.html) |
| SRC-679 · RV1.15.5 | 核对实际持居民签证或居留许可的各段在境时间，出入境日均计。 [INZ 原文](https://opmanual.immigration.govt.nz/content/en/45649.html) |
| SRC-575 · While you are in New Zealand → Travel；SRC-073 · Visa Pak 588 pp1–2 | 核对离境失效及旅行条件变更，并沿用按天计算的持签期、两个窗口和递交日边界。 [到埠居民签证](https://www.immigration.govt.nz/visas/australian-resident-visa/) · [Visa Pak 588](https://www.immigration.govt.nz/assets/inz/documents/visa-paks/visa-pak-588.pdf) |
| SRC-230 · RV1.25 导言 | former-holder 不利事由的导言描述已不再持居民签证的人。重新获签后能否依前签在宽限内申请，见 PD-547。 [INZ 原文](https://opmanual.immigration.govt.nz/content/en/48291.html) |

INZ 面向澳大利亚旅客的官方网页另确认，保住连续居民身份需事先获批旅行条件变更。 [INZ 旅客指引](https://www.immigration.govt.nz/visit/what-you-need-to-visit-new-zealand/australian-citizens-and-permanent-residents-travelling-to-new-zealand/)

### `Fix: 提示新西兰所在地与出入境记录矛盾（任务 161）`（PROGRESS 2341）

- `apps/web/app/new-zealand/simulate/page.tsx`、`apps/web/lib/new-zealand-draft.ts`、`apps/web/i18n/countries/new-zealand-form.ts`、`apps/web/test/new-zealand-questionnaire.test.tsx` 中的所在地提醒相关改动、`PROGRESS.md` 第 2341 行号

问卷在位置答项与已填行程矛盾时显示双语提示。编辑中只有离境日、尚未填返回日的行程也会显示提醒，原有返回日校验照常执行。提示解释各路径现行优先顺序。澳大利亚到埠居民签证的居民在境计数、澳大利亚身份入籍的行程判断与改期对比在行程可判断时按行程。普通居民签证的当前状态先取递交地点，再取当前位置答案，在境计数仍看行程。

## 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 复跑退出码 0。error-report 3 项，policy-data 67 项，引擎 6,837 项（1 项跳过），游戏 1,632 项，网页 2,668 项，脚本 34 项，合计 11,241 项通过。
- `git diff --check` 通过。使用仓库检查器核对已跟踪文件，并用同一检查逻辑核对三份新增文件，均无命中。
- 从 `git archive origin/main` 的 `f118aa57` 运行旧实现，生成 11 份输入、旧草稿与旧链接，以及两种新西兰角色的存档和结局链接。回归逐个检查 ID 比较完整检查的指纹，包括状态、说明、来源与 PD，另比对路径状态和日期；两个旧澳大利亚案例仅允许永居 `NZ-P2-1`、`NZ-P2-2` 及其路径汇总按上述规则变化。
- 测试名包含 `task 161 Australian resident visas issued on arrival (RV2.5, RV3.20.1)`、`task 161 Australian PRV questions share their scope with engine input and links`、`task 161 history warns about an unfinished or conflicting trip without blocking a complete trip`、`task 161 matches origin/main per check, old draft and old link`、`task 161 reads the origin/main … game save and ending link`。
- 首轮验收发现网页来源目录使用的手册阅读链接缺少对应登记，已在四条 SRC 同时登记原文下载与网页阅读地址。
- 官方原文抓取后用 `shasum -a 256` 核对，并与私有快照库内已归档的相同页逐个 `cmp`，四份内容均一致。

## 3. 没做或没验证的

- Git 暂存和提交由统筹执行。浏览器、视觉验收和端口 4532 的 e2e 由统筹执行。
- 私有快照目录为只读链接。四份原文在 `<scratchpad>`，文件分别为 `2026-12-01-nz-ops-rv2-5.html`、`2026-12-01-nz-ops-rv3-20.html`、`2026-12-01-nz-ops-r5-30.html`、`2026-12-01-nz-ops-rv1-15.html`。
- 新证据字段用于问卷主填写人的永居评估。现有同表伴侣与子女的个人评估仍沿用既有问卷。同日先出再入的具体时刻需要签证记录核实。

## 4. 发现与建议

- 若需处理近期重新获签、希望引用前一张签证宽限的个案，向 INZ 核对 PD-547。当前资料还无法确认两次签证的衔接依据，相关检查保持 `UNKNOWN`。

## 审核修正（review161-1）

### 1. 做了什么

建议的 commit 为 `Fix: 修正新西兰永居证据、行程与改期核对（review161-1）`，对应 PROGRESS 2342。

- 未返境的行程可以留空返境日并完成问卷，在旧版 v1 格式和新分享中都能回读。到埠居民签证按实际离境日、核实日期和签证失效日期计算，在境日计入有居民身份的离境日。持签期和宽限仍由原政策参数核对。见 SRC-676 RV2.5(a)–(b)、RV2.5.1 和 SRC-679 RV1.15.5。
- 安家方式分别核对主申最近 12 个月的居民在境日和原居民签证申请中每位随同家属的两年在境总数。两段主申记录中有一段待确认时，另一段可供适用的承诺方式使用。见 SRC-676 RV2.5.20(a)(i)–(ii)、(d)。
- 缺永居签证依据时，依据旧有获批、首入与行程记录判断能否排除到埠获签。仍有可能时，持签期及依赖这份记录的在境评估为 `UNKNOWN`。独立成立的其他承诺方式仍可给结论。明确选择其他签证按原方式评估。旅行条件与入籍的选择各用于本身的路径。见 SRC-678 R5.30.1(a) 和 PD-545、PD-546。
- 居住记录和递交步骤都会提示只填写递交地点时的行程冲突，普通居民签证的所在地仍优先取递交地点。永久居民签证的税务确认和协定答案分别保存作答时的窗口截止日。改期后缺新窗口证据时，该方式待确认，返回原日期可用原答项。问卷及分享按适用范围过滤，暂不适用的答项留在本机草稿。见 SRC-676 RV2.5.5(b)、SRC-679 RV1.15.10(a)–(d) 和 PD-222。

文件归组

- 引擎和游戏类型涉及 `packages/engine/src/{index,new-zealand,new-zealand-checks,new-zealand-full,new-zealand-resident}.ts`、`packages/game/src/packs/nz/rules.ts`。
- 网页涉及 `apps/web/app/new-zealand/simulate/{nz-fields,page}.tsx`、`apps/web/i18n/countries/new-zealand-form.ts`、`apps/web/lib/new-zealand-{draft,fields,module,policy,whatif}.ts`。
- 回归涉及 `packages/engine/test/new-zealand-resident.test.ts`、`apps/web/test/{new-zealand,new-zealand-questionnaire}.test.tsx`、`apps/web/test/new-zealand-task161-compat.test.ts`、`apps/web/test/fixtures/new-zealand-task161-main.json`。
- 记录涉及 `docs/{SOURCES,pending-details}.md`、`docs/tasks/reports/161-nz-australians.md`、`PROGRESS.md`。

### 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码 0，共 **11,266 项通过，1 项跳过**。引擎 6,852 项、游戏 1,632 项、网页 2,678 项，其余 104 项来自 error-report、policy-data 和脚本。网页定向 ESLint、网页类型检查、引擎与游戏包的独立构建也通过。
- `git diff --check`、`node scripts/check-sensitive.mjs --all` 与建议提交信息的敏感检查均通过。
- 用 `git archive origin/main` 从 `f118aa57` 生成 3 组只选永居的输入、完成草稿与旧分享。连同已有 11 组案例和两个游戏角色存档、结局链接回归。逐项比对检查指纹，依据仍不明的案例允许相关永居检查和路径汇总变化。
- 表驱动用例覆盖未返境的离境日和宽限边界、主申与多名家属的天数、签证依据缺答和答否、两种所在地答项与行程冲突、改期分享时签证证据最后覆盖日及次日、四项签证日期回读，以及两个税务答项独立更新。
- 用 `shasum -a 256` 复核 SRC-676 至 SRC-679 的四份现有快照，与登记一致。

### 3. 没做或没验证的

- Git 暂存、提交、浏览器视觉验收及 e2e 由统筹执行。本轮复用了已归档的官网快照。

### 4. 发现与建议

- 重新获签后能否在宽限内援引前一张签证仍按 PD-547 待确认，应以 INZ 的前签与新签记录核实。

## 审核修正（review161-2）

### 1. 做了什么

建议提交 `Fix: 修正新西兰到埠签证核对与滚动窗口证据（review161-2）`，对应 PROGRESS 2343。

- 旧档缺答时，只在已有获批与入境事实能排除到埠获签时沿用普通签证的判定。首次持临时签证入境，后来境内获批且旧行程缺获批日的返境记录，仍需核实签证依据。明确使用其他签证时沿用普通规则。 [SRC-678 · R5.30.1(a)–(b)](https://opmanual.immigration.govt.nz/content/en/30996.html)
- INZ 核实了同一张签证的持有期间与实际失效日，且行程显示在拟递交日前尚未返境时，按实际失效日核对持签期和宽限，并计入已核实的居民在境日。主申与同表家属的行程表均会标出早于另一笔出行的未返境记录。 [SRC-676 · RV2.5(a)(ii)、RV2.5.1](https://opmanual.immigration.govt.nz/content/en/30505.html) · [SRC-679 · RV1.15.5](https://opmanual.immigration.govt.nz/content/en/45649.html)
- 各窗口答项分别记录作答窗口。本机保留原答，改回原日期即可再用。改期后问卷可重新核对或作答，分享和网页评估通过同一判断过滤旧窗口。家属在境天数、工期表等多项证据须确认整份记录，修改一行后其余旧值仍待核对。普通在境等其他承诺方式可独立满足。 [SRC-676 · RV2.5.5(a)–(b)、RV2.5.15(a)–(c)、RV2.5.20(a)(i)–(ii)、(d)](https://opmanual.immigration.govt.nz/content/en/30505.html) · [SRC-679 · RV1.15.10](https://opmanual.immigration.govt.nz/content/en/45649.html)
- 旧游戏存档按故事中已知的普通居民签证继续评估，新生成的结局链接携带该依据。旧结局链接采用普通 v1 问卷格式，回读时缺依据的永居检查为 `UNKNOWN`。

滚动窗口答项由问卷字段定义枚举，包含主申及适用的同表家属。

| 路径 | 答项 | 官方定位 |
| --- | --- | --- |
| 永居 | IRD 确认、税收协定居住地、经营月数、认证账目、每名随同家属在境天数、合格就业月数 | SRC-676 RV2.5.5、RV2.5.15、RV2.5.20 和 SRC-679 RV1.15.10 |
| 旅行条件与入籍 | 年度旅行变更的税务确认、入籍例外在境天数、两个海外居住回溯期的月数 | SRC-230 RV3.5、SRC-231 pp7–11、SRC-232 Character requirements → Police clearances |
| 技术居留 | SMC 滚动期的积分月数、直接相关与境内月数、额外境内月数、该段最低时薪、经历及技工列表核实，Green List／行业类别的窗口内工期表和不重复月数及收入确认 | SRC-236 SR3.10(f)–(i)、SR3.10.5、SR3.25.1–SR3.25.25、SR3.35.1–SR3.35.10、SR3.40.1–SR3.40.15 与附录 21–23，SRC-237 SR5.15，SRC-238 SR6.15／SR7.15 |
| 家庭与投资 | 公民伴侣逐年在境月数、担保伴侣的海外警方证明、父母类担保人合资格身份年数及逐年在境天数、商业投资者工签破产回溯期 | SRC-242 F2.5、R5.95.1、SRC-243 R4.5(b)(ii)–(iii)、SRC-245 BD2.1 |
| 通用递交 | 警方证明覆盖范围及各国回溯期居住月数 | SRC-240 A5.5 |

公民伴侣在境内时按已填的返新日结束回溯，商业投资者按已填的工签申请日结束回溯。投资期内在境日、经营期内逐年在境日、以及各段有明确起止日期的证据沿用各自的事件日期。

建议提交包含以下文件。

- 引擎 `packages/engine/src/{index,new-zealand-resident}.ts`、`packages/engine/test/new-zealand-resident.test.ts`
- 网页 `apps/web/app/new-zealand/simulate/nz-fields.tsx`、`apps/web/i18n/countries/new-zealand-form.ts`、`apps/web/lib/new-zealand-{draft,fields,whatif}.ts`
- 游戏 `packages/game/src/packs/nz/{index,rules}.ts`、`packages/game/test/nz-pack.test.ts`、`apps/web/app/new-zealand/game/shell.tsx`
- 回归 `apps/web/test/new-zealand-questionnaire.test.tsx`、`apps/web/test/new-zealand-task161-compat.test.ts`、`apps/web/test/new-zealand.test.tsx`、`apps/web/test/fixtures/new-zealand-task161-main.json`
- 记录 `PROGRESS.md`、`docs/{SOURCES,pending-details}.md`、`docs/tasks/reports/161-nz-australians.md`

### 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码 0，11,321 项通过、1 项跳过。
- 在独立的 `origin/main`（`f118aa57`）快照运行旧问卷和引擎，生成缺返境记录的旧草稿与链接。用新分支按检查项对照 15 组旧输入、草稿和链接，以及两种角色的旧游戏存档和结局链接。
- 回归覆盖失效核实早于拟递交日、已知返境、宽限边界、仅改期与重填后的永居承诺检查、行程顺序，以及每个窗口字段的本机保留、原始链接过滤、回读和重新确认。
- 引擎、游戏包及网页的 `pnpm --filter … build` 依次通过。新西兰问卷、结果及对比页静态文件已生成。`git diff --check`、`node scripts/check-sensitive.mjs --all` 及四份归档快照的 SHA-256 核对均通过。

### 3. 没做或没验证的

Git 暂存、提交、浏览器视觉验收和 e2e 由统筹执行。条文以现有官方归档快照核对，本轮复用已有来源。

### 4. 发现与建议

PD-547 仍需 INZ 确认，即重新获签后能否援引前一张在宽限内失效的签证。旧游戏链接本身无法提供故事中的签证依据，可从旧存档重新生成结局链接。

## 审核修正（review161-3）

### 1. 做了什么

建议提交 `Fix: 改期时保留新西兰原居民签证无随同家属的确认（review161-3）`，对应 PROGRESS 2344。

- 明确确认原居民签证无随同家属后，问卷、草稿、分享与引擎都将其视为原签证的固定事实。家庭住宅及主申请人的在境证据仍适用时，改期及分享回读后 `NZ-P2-2` 保持 `MET`。未回答家属问题仍待确认。家属在境天数、合格就业月数及税务确认按各自窗口核对，所需证据未补齐时仍可返回 `UNKNOWN`。沿用现有政策参数和来源快照。 [SRC-676 · RV2.5.5(a)–(b)、RV2.5.20(a)(i)–(ii)、(d)](https://opmanual.immigration.govt.nz/content/en/30505.html)
- 引擎 `packages/engine/src/{index,new-zealand-resident}.ts`。
- 问卷与草稿 `apps/web/app/new-zealand/simulate/nz-fields.tsx`、`apps/web/lib/new-zealand-{draft,fields}.ts`。
- 回归 `apps/web/test/new-zealand-questionnaire.test.tsx`、`apps/web/test/new-zealand-task161-compat.test.ts`、`apps/web/test/fixtures/new-zealand-task161-no-family-main.json`。
- 记录 `PROGRESS.md`、`docs/tasks/reports/161-nz-australians.md`。

### 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码 0，11,343 项通过、1 项跳过。
- `pnpm --filter @uk-immigration/engine build` 与 `pnpm --filter web build` 串行通过。已确认生成新西兰问卷、结果与对比页的静态文件。
- 用 `origin/main`（`55a80968`）生成旧草稿、旧链接和结果指纹。以原日期及前后两个申请日，对照引擎、读回本机草稿、旧链接和新分享的永居检查及路径汇总。定向回归 92 项通过，覆盖缺答、家属天数、就业证据和税务证据随窗口变化的处理。
- `git diff --check`、仓库敏感信息检查、新增夹具及解码链接检查通过。按 `docs/SOURCES.md` 核对 SRC-676 官方归档正文与 SHA-256，登记一致。

### 3. 没做或没验证的

当时的联合验证在包含两边变更的 `<scratchpad>` 副本执行。任务 168 已通过 #36 合入 `origin/main`（`55a80968`），亦包含于任务 170 的基线 `f1757bcb`。暂存、提交、浏览器验收和 e2e 由统筹执行。

### 4. 发现与建议

**当时的已知限制**（修复及验证见 [任务 170 报告](170-nz-draft-evidence.md)）

- 审核问题 1。改期后重开本机问卷会经分享解码过滤旧窗口的税务证据并写回，再改回原日期时证据无法恢复。
- 同一离境日若同时录入一条未返境记录和一条已返境记录，未返境记录可能掩盖已知返境，影响旧签证宽限及在境核对。
