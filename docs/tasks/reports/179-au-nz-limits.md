# 任务 179 · 澳大利亚与新西兰问卷限制修正

## 1. 做了什么（建议的 commit）

### `Fix: 拒收澳大利亚草稿与分享链接中的非法枚举（任务 179）`

- 在主线手工构造链接，两个空字符串分别使 `AU-lodgement-location` 和 `AU-FEES-APPLICATION` 从 `UNKNOWN` 变成 `MET`。读回时统一校验枚举、枚举与日期混合字段、布尔答项及旧版配偶签递交地点，拒收空字符串和未知值。缺答仍按既有规则评估。
- 这是输入校验修正。豁免检查依据 SRC-069 s 46(1A)，配偶签费用分档见 SRC-680 vol 1 Sch 1 items 1124B(2) 和 1214C(2)。
- 测试为 `task 179 rejects empty and unknown enum answer $name on both draft readers`、`task 179 rejects legacy partner stream %j` 和 `task 179 keeps omitted stay and partner tariff answers unknown`。
- 文件为 `apps/web/lib/australia-draft.ts` 和 `apps/web/test/australia-questionnaire.test.tsx` 的枚举部分，以及 `PROGRESS.md` 第 2580 条。

### `Fix: 按递交日核对澳大利亚 8503 否答并匹配选项提示（任务 179）`

- 主线把旧日期的逐签证否答沿用到新的拟递交日，相关检查仍为 `NOT_MET`。现在按对应递交日记录确认，改期时保留原记录，缺新日期证据时提示重新确认并返回 `UNKNOWN`，改回已确认日期恢复。保留历史配偶签实际递交日及其证据，旧草稿和旧链接的原日期结论相同。单选 186 样本只有 `AU-lodgement-location` 变化，全部路径样本只有适用的 8503 条件检查变化，历史配偶签检查原样通过对照。时点依据 SRC-069 s 46(1A)(a)–(d)、SRC-680 vol 1 regs 2.05(4)、(4AA)、(4AB) 和 SRC-681 的 Check your visa、After you request a waiver。新日期缺证据登记为 PD-578。 [Migration Act 1958](https://www.legislation.gov.au/C1958A00062/2026-10-08/2026-10-08/text/original/epub/OEBPS/document_1/document_1.html) [Home Affairs 指引](https://immi.homeaffairs.gov.au/visas/already-have-a-visa/check-visa-details-and-conditions/waivers-and-permissions/no-further-stay-waiver)
- 主线在境外 858 路径只提供技术类豁免，逐签证提示却含一般豁免。双语提示现按选项区分技术类、两种获准依据、两种获准依据加否答三种情况。境外豁免适用性仍按 PD-455 核对。依据 SRC-680 vol 1 regs 2.05(4)、(4AA)、(4AB)、2.07AG(1)。 [Migration Regulations 1994](https://www.legislation.gov.au/F1996B03551/2026-11-13/2026-11-13/text/original/epub/OEBPS/document_1/document_1.html)
- 测试为 `task 179 compares a confirmed non-grant only on its lodgement date`、`editing the historical 820 date exposes and saves the needed visa evidence on that step` 和 `task 179 offers only the skilled waiver and matching hint offshore in %s`。
- 文件为 `packages/engine/src/{australia,australia-check}.ts`、`apps/web/app/australia/simulate/evidence-fields.tsx`、`apps/web/i18n/countries/australia-form.ts`、`apps/web/lib/australia-{draft,fields,whatif}.ts`、`apps/web/test/australia-questionnaire.test.tsx` 的豁免部分、`docs/pending-details.md` 的 PD-550 与 PD-578，以及 `PROGRESS.md` 第 2581–2582 条。

### `Fix: 区分新西兰当天返境后的再次离境（任务 179）`

- 主线把一行当天返境和另一行当天离境未返视为矛盾。现在主申请人和随同申请人的未返境行程，仅在另有当天返境记录时，可明确确认返境后再次离境。确认后两种行序都可读回。对比页填写最近一次返境日时会更新第二次离境的行程，重新分享后仍可辨别该次行程。明确否答或缺答仍保留 PD-563 的处理，跨日未返与其他出行的原有矛盾校验也保留。SRC-676 RV2.5(a)(ii)、RV2.5.1 与 SRC-679 RV1.15.5 以真实签证和出入境记录为准，在境天数仍含出入境日。已核对 SRC-705 的归档文件和 SHA-256，并改正任务 170 报告。 [INZ RV2.5](https://opmanual.immigration.govt.nz/content/en/30505.html) [INZ RV1.15.5](https://opmanual.immigration.govt.nz/content/en/45649.html) [INZ 出入境记录](https://www.immigration.govt.nz/formshelp/request-personal-information-about-me)
- 对照主线后，确认两次离境的样本恢复 `NZ-P2-1`、`NZ-P2-2`、`NZ-P3-1-PRESENCE` 为 `MET`，`NZ-P1-4` 为 `NOT_MET`，`NZ-P3-1-STATUS` 仍为 `UNKNOWN` 并移除矛盾提示，条件性检查 `NZ-RV-FORMER` 恢复显示为 `UNKNOWN`。其余检查逐项一致。
- 测试为 `task 179 accepts a confirmed second departure after a same-day return (dependant: %s)`、`task 179 uses a confirmed second departure for visa grace and resident presence` 和 `task 179 changes only the checks that depend on resolving a second same-day departure`。
- 文件为 `packages/engine/src/{index,new-zealand}.ts`、`packages/engine/test/new-zealand-resident.test.ts`、`apps/web/app/new-zealand/simulate/nz-fields.tsx`、`apps/web/i18n/countries/new-zealand-form.ts`、`apps/web/lib/new-zealand-{draft,fields,whatif}.ts`、`apps/web/test/{new-zealand-questionnaire.test.tsx,new-zealand-task170-compat.test.ts}`、`docs/pending-details.md` 的 PD-563、`docs/tasks/reports/{170-nz-draft-evidence,179-au-nz-limits}.md`，以及 `PROGRESS.md` 第 2583 条。

## 2. 怎么验证的

- 在 `origin/main`（`49a89a29`）复现四处限制，定向运行得到六个预期失败。用主线重新生成澳大利亚 24 组、新西兰 20 组旧样本的链接。两种语言、直接评估、本机草稿、`#s=` 和 `#draft=` 共 352 份完整结果逐项一致。临时基线留在 `<scratchpad>`，仓库内用不变量断言覆盖有意变化。
- 来源页面各国输出指纹以及澳大利亚护士、新西兰护士和配偶旧游戏存档与结局链接通过既有回归。
- 首轮完整验收发现新西兰测试按检查 ID 去重，合并了不同路径共用的检查。修正为按路径顺序逐项比较后，定向回归通过。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 重跑退出码 0。Vitest 通过 12,395 项、跳过 1 项，仓库脚本通过 34 项。整个测试过程将 Vitest 工作进程上限设为 4。
- `pnpm --filter @uk-immigration/engine build && pnpm --filter web build` 退出码 0。澳大利亚和新西兰的问卷、结果及对比页静态文件已生成。
- `git diff --check` 和敏感信息检查通过。
- 复核 SRC-069、SRC-680、SRC-681、SRC-676、SRC-679 和 SRC-705 的六份官方快照，SHA-256 均匹配登记。本任务复用现有来源和政策参数。

## 3. 没做或没验证的

- Git 暂存、提交、浏览器视觉验收及 e2e（端口 4553）由统筹执行。工作树基于 `53f75e0b`，与用于对照的 `origin/main` 在澳、新实现上相同。

## 4. 发现与建议

- 改期后仍缺澳大利亚该次递交的正式豁免证据，按 PD-578 待确认。缺少新西兰同日两次离境的先后证据时，旧记录仍可打开，依赖该行程的结果按 PD-563 待确认。

## 合并 main（任务 177）

### 1. 做了什么（建议的 commit）

**`Fix: 合入任务 177 的统一基线并保留任务 179 回归`**

- 删除 `apps/web/test/new-zealand-task170-compat.test.ts`。旧夹具保留 main 的删除结果。
- 修改 `apps/web/test/new-zealand-compat.test.ts`，复用统一夹具，核对新西兰同日两次离境在确认前后的双语结果及 `#s=`、`#draft=` 回读。未确认时保留 PD-563，确认后核对六项相关检查和其余检查的逐项一致性。
- 澳大利亚的逐签证 8503 改期、历史递交与其余检查不变量已经在 `apps/web/test/australia-questionnaire.test.tsx` 中覆盖。
- 修改 `PROGRESS.md`（2584）和本报告。

### 2. 怎么验证的

- 合并目标 `de7ba3fb` 与本地 `main`、`origin/main` 一致。`git status --porcelain=v1` 只有上述旧测试的 `UD` 项，全文搜索只在三份既有报告中找到冲突标记的文字引用。
- `pnpm baselines:update` 通过，Web、引擎、游戏分别通过 367、33、4 项。重算后与 `MERGE_HEAD` 对比，所有快照及基线夹具一致，涵盖澳大利亚、新西兰、其他国家、来源链接和游戏。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过。Vitest 通过 12,509 项、跳过 1 项，仓库脚本通过 34 项。
- `pnpm --filter web build` 通过。确认澳大利亚和新西兰的问卷、结果及对比共六个静态 HTML 文件均已生成且非空。
- `git diff --check`、`git diff --cached --check` 和敏感信息检查通过。

### 3. 没做或没验证的

- 工作树已删除旧测试，索引仍为 `UD`。由统筹确认删除、暂存本组改动并完成合并提交。浏览器及 e2e 由统筹验收。

### 4. 发现与建议

- 无额外发现。
