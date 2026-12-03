# 任务 185 · 澳大利亚逐签证分享与新西兰同日再次离境

## 1. 做了什么

### 建议的 commit `Fix: 修正澳大利亚逐签证证据的改期和分享范围（任务 185）`

文件为 `packages/engine/src/australia-check.ts`、`apps/web/lib/australia-{draft,module,whatif}.ts`、`apps/web/test/australia-questionnaire.test.tsx`、`docs/pending-details.md` 的 PD-578，以及 `PROGRESS.md` 第 2660–2661 条。

1. **澳大利亚在访客签获批前分享。** 在主线确认原递交日未获 8503 豁免，再将对比日移到访客签获批前。读回链接并改回原日时，`AU-lodgement-location` 从原本的 `NOT_MET` 变为 `UNKNOWN`。现在对比分享保留所选路径在原递交日适用的访客签原申请日及日期绑定的豁免答复。原日恢复原评估，获批前的全部检查与未填这些证据时逐项一致。逐签证题的显隐及引擎仍按当前递交范围判断。对任务 173、179 的分享口径，例外仅覆盖该路径的日期绑定证据。原文见 SRC-560 Sch 1 items 1–6、Sch 13 cl 17101、SRC-069 ss 46(1A)(a)–(d)、82(2)、SRC-680 vol 1 regs 2.05(4)、(4AA)、(4AB) 及 SRC-681 的 *Check your visa*、*After you request a waiver*。用例为 `task 185 restores dated visitor evidence from a comparison shared before grant` 和 `task 185 retains a dated visitor waiver decision in the earlier comparison link`。它们覆盖确认未获准、已有正式决定、缺决定日期和再次分享。
2. **澳大利亚单路径确认日期。** 在主线先按历史 820 递交日确认，再按一般拟递交日确认，随后只评估 186。链接仍携带两个日期。新链接按所选路径过滤其他路径的确认日期，多路径评估及本机草稿保留两项。共用同一递交日且该日仍用于所选路径时保留该日。和主线相比，变化在链接内容，直接评估与新链接读回的结果逐项一致。原文见 SRC-069 s 46(1A)(a)–(d)、SRC-680 vol 1 Sch 1 item 1214C(2) 和 SRC-681 的正式决定指引。用例为 `task 185 shares only the selected lodgement confirmations and keeps both locally`。

### 建议的 commit `Fix: 将新西兰同日再次离境确认绑定到离境日（任务 185）`

文件为 `packages/engine/src/{index,new-zealand}.ts`、`packages/engine/test/new-zealand-resident.test.ts`、`apps/web/app/new-zealand/simulate/nz-fields.tsx`、`apps/web/lib/new-zealand-{draft,fields,whatif}.ts`、`apps/web/test/new-zealand-questionnaire.test.tsx`、`docs/pending-details.md` 的 PD-563、`PROGRESS.md` 第 2662 条及本报告。

3. **新西兰改正同日两次离境的日期。** 在主线确认先返境再离境，然后把两条行程改到另一个共同日期。本机及链接回读都沿用旧的「是」。现在主申请人与随同申请人的答复均按离境日保存。换日后该题重新询问，缺少新日期证据时，依赖行程先后的检查按 PD-563 回到 `UNKNOWN`。明确「否」和未答分别保存。改回原日可恢复原答复和完整结果，包括从分享链接读回后的场景。旧布尔答复按原行程日读取，首次编辑改用带日期记录。原文见 SRC-676 RV2.5(a)(ii)、RV2.5.1，SRC-679 RV1.15.5 及 SRC-705 的 *Tell us what you need*。用例为 `task 185 reopens the same-day departure question when the date changes`、`task 185 uses a same-day departure confirmation only on the recorded day` 和 `task 185 rejects invalid same-day departure answers`。日期改动后的完整结果等同于主线未确认该日的样本，`NZ-P2-1` 和 `NZ-P2-2` 的变化由引擎用例具体核对。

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
