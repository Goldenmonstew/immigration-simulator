# 任务 185 · 澳大利亚逐签证分享与新西兰同日再次离境

## 1. 做了什么

### 建议的 commit `Fix: 修正澳大利亚逐签证证据的改期和分享范围（任务 185）`

文件为 `packages/engine/src/australia-check.ts`、`apps/web/lib/australia-{draft,module,whatif}.ts`、`apps/web/test/australia-questionnaire.test.tsx`、`docs/pending-details.md` 的 PD-578，以及 `PROGRESS.md` 第 2660–2661 条。

1. **澳大利亚在访客签获批前分享。** 在主线确认原递交日未获 8503 豁免，再将对比日移到访客签获批前。读回链接并改回原日时，`AU-lodgement-location` 从原本的 `NOT_MET` 变为 `UNKNOWN`。现在对比分享保留所选路径在原递交日适用的访客签原申请日及日期绑定的豁免答复。原日恢复原评估，获批前的全部检查与未填这些证据时逐项一致。逐签证题的显隐及引擎仍按当前递交范围判断。对任务 173、179 的分享口径，例外仅覆盖该路径的日期绑定证据。原文见 SRC-560 Sch 1 items 1–6、Sch 13 cl 17101、SRC-069 ss 46(1A)(a)–(d)、82(2)、SRC-680 vol 1 regs 2.05(4)、(4AA)、(4AB) 及 SRC-681 的 *Check your visa*、*After you request a waiver*。用例为 `task 185 restores dated visitor evidence from a comparison shared before grant` 和 `task 185 retains a dated visitor waiver decision in the earlier comparison link`。它们覆盖确认未获准、已有正式决定、缺决定日期和再次分享。
2. **澳大利亚单路径确认日期。** 在主线先按历史 820 递交日确认，再按一般拟递交日确认，随后只评估 186。链接仍携带两个日期。新链接按所选路径过滤其他路径的确认日期，多路径评估及本机草稿保留两项。共用同一递交日且该日仍用于所选路径时保留该日。和主线相比，变化在链接内容，直接评估与新链接读回的结果逐项一致。逐签证确认日期的分享范围由应用定义。递交时核对豁免的依据见 SRC-069 s 46(1A)(a)–(d) 与 SRC-681 的 *After you request a waiver*。用例为 `task 185 shares only the selected lodgement confirmations and keeps both locally`。

### 建议的 commit `Fix: 将新西兰同日再次离境确认绑定到离境日（任务 185）`

文件为 `packages/engine/src/{index,new-zealand}.ts`、`packages/engine/test/new-zealand-resident.test.ts`、`apps/web/app/new-zealand/simulate/nz-fields.tsx`、`apps/web/lib/new-zealand-{draft,fields,whatif}.ts`、`apps/web/test/new-zealand-questionnaire.test.tsx`、`docs/pending-details.md` 的 PD-563、`PROGRESS.md` 第 2662 条及本报告。

3. **新西兰改正同日两次离境的日期。** 在主线确认先返境再离境，然后把两条行程改到另一个共同日期。本机及链接回读都沿用旧的「是」。现在主申请人与随同申请人的答复均按离境日保存。换日后该题重新询问，缺少新日期证据时，依赖行程先后的检查按 PD-563 回到 `UNKNOWN`。明确「否」和未答分别保存。在本机草稿里改回原日可恢复原答复和完整结果。分享链接只带生成时仍适用的确认，从改期后生成的链接改回已被过滤的日期需要重新确认。旧布尔答复按原行程日读取，首次编辑改用带日期记录。原文见 SRC-676 RV2.5(a)(ii)、RV2.5.1，SRC-679 RV1.15.5 及 SRC-705 的 *Tell us what you need*。用例为 `task 185 reopens the same-day departure question when the date changes`、`task 185 uses a same-day departure confirmation only on the recorded day` 和 `task 185 rejects invalid same-day departure answers`。日期改动后的完整结果等同于主线未确认该日的样本，`NZ-P2-1` 和 `NZ-P2-2` 的变化由引擎用例具体核对。

## 2. 怎么验证的

- 在与 `origin/main` 一致的 `facede2b` 逐条复现，观察到三种预期失败。为澳大利亚 44 组、新西兰 23 组样本在主线生成旧链接和逐项结果指纹。以两种语言核对直接引擎评估、本机草稿、`#s=` 和 `#draft=`，776 份结果一致。回归测试在代码中断言行为，临时主线输出留在 `<scratchpad>`。既有护士与配偶游戏存档及结局链接用例纳入基线检查。
- `pnpm baselines:update` 通过。Web、引擎和游戏分别通过 367、33 和 4 项。澳大利亚、新西兰及其他国家的既有结果指纹、旧档、游戏与来源链接快照均无差异。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过。Vitest 通过 12,567 项、跳过 1 项，仓库脚本通过 34 项。
- `pnpm --filter @uk-immigration/engine build && pnpm --filter web build` 通过。已核对澳大利亚、新西兰的问卷、结果和对比共六个静态 HTML 文件，均存在且非空。
- `git diff --check` 与 `node scripts/check-sensitive.mjs --all` 通过，另用同一检查器核对新报告。
- 核对 SRC-069、SRC-560、SRC-680、SRC-681、SRC-676、SRC-679 和 SRC-705 的七份相关官方归档，SHA-256 均匹配登记。复用现有政策参数及来源。个案证据不足沿用 PD-550、PD-578 和 PD-563。

## 3. 没做或没验证的

- Git 暂存和提交、浏览器视觉验收及 e2e（端口 4563）由统筹执行。

## 4. 发现与建议

- 旧澳大利亚链接若在生成时已经丢失逐签证证据，需从仍有原答复的草稿重新分享。新西兰旧链接缺少该离境日的确认时，仍按 PD-563 待确认。

## 审核修正（review185-1）

### 1. 做了什么

- 建议的 commit `Fix: 按所选路径过滤澳大利亚逐签证确认日期（review185-1）`。问卷的未获豁免选项、引擎与分享按同一递交范围核对。分享保留所选路径实际读取的当前递交日、对比起点和预计资格复核日。历史 820 与 186 共用日期时，从对比链接改回原日仍能恢复原结论。无当日有效确认时，受影响的核对沿用 PD-550、PD-578。文件为 `packages/engine/src/{australia-check,australia-full}.ts`、`apps/web/lib/australia-{draft,fields,module,whatif}.ts`、`apps/web/test/australia-questionnaire.test.tsx`、`docs/pending-details.md` 的 PD-578 和 `PROGRESS.md` 第 2663 条。依据为 SRC-069 s 46(1A)(a)–(d) 与 SRC-681 的 *After you request a waiver*。
- 建议的 commit `Fix: 保留新西兰旧离境确认并过滤分享日期（review185-1）`。主申及随同家属的普通链接只携带当前行程适用的当日答复。读取旧草稿时即把布尔答复绑定到原离境日。改动另一行、重载草稿、再改回原日后，原答复可恢复，明确「否」与缺答仍可区分。文件为 `packages/engine/src/new-zealand.ts`、`apps/web/lib/new-zealand-{draft,fields}.ts`、`apps/web/test/new-zealand-questionnaire.test.tsx`、`docs/pending-details.md` 的 PD-563 和 `PROGRESS.md` 第 2664 条。依据为 SRC-676 RV2.5(a)(ii)、RV2.5.1，SRC-679 RV1.15.5 和 SRC-705 的 *Tell us what you need*。
- 建议的 commit `Docs: 更正澳大利亚豁免确认的来源定位（review185-1）`。报告用 SRC-069 与 SRC-681 定位递交时的豁免核对，并注明分享范围由应用定义。文件为 `docs/tasks/reports/185-au-nz-rare-limits.md`、`apps/web/test/source-page-links.test.ts` 和 `PROGRESS.md` 第 2665 条。

### 2. 怎么验证的

- 新增回归覆盖五项审核风险。在修正前的 `038a0c5f` 上运行相关用例，复现 15 项预期失败。
- 从 `origin/main` 的 `facede2b` 重新生成澳大利亚 44 组、新西兰 23 组旧草稿和旧链接。直接评估、本机草稿、`#s=` 和 `#draft=` 的 776 份双语结果一致。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过。Vitest 通过 12,587 项、跳过 1 项，仓库脚本通过 34 项。
- 引擎和 Web 串行构建通过。澳大利亚、新西兰的问卷、结果和对比共六个静态 HTML 文件均存在且非空。
- `git diff --check` 与 `node scripts/check-sensitive.mjs --all` 通过。已核对六份既有官方快照的定位与 SHA-256。

### 3. 没做或没验证的

- Git 暂存与提交、浏览器验收和 e2e 由统筹执行。

### 4. 发现与建议

- 新西兰行程改期后生成的链接只带该行程适用的确认。从链接回到旧日期时，缺少当日答复的检查仍按 PD-563 待确认。有历史答复的本机草稿可恢复原确认。

## 审核修正（review185-2）

### 1. 做了什么

建议的 commit `Fix: 过滤澳新分享中不适用的同日答复（review185-2）`。

- **澳大利亚**按引擎实际核对的日期过滤。获批与递交同日且先后不明时，链接省略 `not-waived` 及其确认日期数组，受影响检查仍为 `UNKNOWN`。本机草稿保留答复。依据为 SRC-069 s 46(1A)(a)–(d)、SRC-681 的 *After you request a waiver* 和 PD-550、PD-578。
- **新西兰**主申请人与随同家属补填返境日后，问卷和链接省略已不适用的同日离境「否」。从本机草稿移除返境日可恢复该答复。对比页仍用有效的「是」识别同日较晚的一段行程。依据为 SRC-676 RV2.5(a)(ii)、RV2.5.1，SRC-679 RV1.15.5 和 PD-563。
- 文件为 `apps/web/lib/australia-draft.ts`、`packages/engine/src/new-zealand.ts`、`apps/web/test/australia-questionnaire.test.tsx`、`apps/web/test/new-zealand-questionnaire.test.tsx`、`PROGRESS.md` 第 2666–2667 条及本报告。

### 2. 怎么验证的

- 用表驱动回归断言链接载荷、完整双语评估和本机草稿回读。使用 `origin/main` 的 `facede2b` 生成澳大利亚 47 组、新西兰 29 组旧草稿和旧链接。直接评估、旧草稿以及 `#s=`、`#draft=` 回读共 848 份双语结果一致。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过。Vitest 通过 12,594 项、跳过 1 项，仓库脚本通过 34 项。
- `pnpm --filter @uk-immigration/engine build && pnpm --filter web build` 通过。澳新问卷、结果和对比的六个静态 HTML 文件均存在且非空。
- `git diff --check` 与 `node scripts/check-sensitive.mjs --all` 通过。
- 核对五份相关官方归档的 SHA-256，均与 `docs/SOURCES.md` 一致。

### 3. 没做或没验证的

- Git 暂存与提交、浏览器验收和 e2e 由统筹执行。

### 4. 发现与建议

- 从分享链接继续编辑时，如果再次出现已滤除的题目，需要重新确认。
