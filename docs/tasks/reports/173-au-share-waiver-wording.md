# 任务 173 · 澳大利亚分享费用证据与豁免措辞

## 1. 做了什么

- **建议的 commit `Fix: 恢复澳大利亚分享链接改期后的费用证据（任务 173）`**。文件为 `packages/engine/src/australia-fees.ts`、`apps/web/lib/australia-draft.ts`、`apps/web/test/australia-whatif.test.ts`、`apps/web/test/australia-questionnaire.test.tsx` 的费用用例、`apps/web/test/australia-task173-compat.test.ts`、`apps/web/test/fixtures/australia-task173-main.json` 和 `PROGRESS.md` 第 2520 条。
  - **复现与修复**。在 `origin/main` 保存纸质返程签附加费豁免的肯定或否定答复，或保存境内／境外配偶签一般费档的确认日期。改到另一日生成链接，再单独从链接打开对比页，改回证据日仍为 `UNKNOWN`。新的分享包保留所选路径内可用的带日期费用证据。返程签共用纸质递交及豁免适用判断。配偶签共用类别、合并递交地点和费率核对区间判断，对比评估只读取与实际或拟递交日一致的证据。缺答仍待确认。
  - **原文与差异**。返程签见 SRC-680 vol 1 reg 2.12C(7)–(9)、Sch 1 item 1128(2) 和 SRC-700 pp 1–2。配偶签见 SRC-680 vol 1 reg 2.12C(2)、Sch 1 items 1124B(2)、1129(2)、1214C(2)、1220A(2) 和 SRC-600 reg 2.12C(10)–(11)。同一输入和同一递交日的原有估费规则都保留。新链接改回证据日的四组对照中，只有 `AU-FEES-APPLICATION` 从 `UNKNOWN` 恢复为 `MET`，相应预算待定项也随之更新。
  - **测试**。`local and shared comparisons restore …` 覆盖两种纸质费答复、境内外配偶费档、核对区间内外生成链接和再次分享。问卷用例 `RRV paper expiry, sharing and local retention …` 与 `the %s standard partner tariff confirmation follows the actual combined lodgement` 覆盖显隐、日期不符、非所选路径、其他递交地点、特殊费档和缺答。`task 173 matches origin/main for every check on old inputs, drafts and links` 对照所有受影响及兼容性输入。
- **建议的 commit `Fix: 统一澳大利亚 8503 豁免题的双语提示（任务 173）`**。文件为 `apps/web/i18n/countries/australia-form.ts`、`apps/web/test/australia-questionnaire.test.tsx` 的豁免用例、`docs/SOURCES.md`、`docs/pending-details.md`、本报告和 `PROGRESS.md` 第 2521 条。
  - **复现与修复**。旧中文逐签证提示只举待批，旧总题把 reg 2.05(4AB) 写为范围外，逐签证选项却接受此依据。新提示按原递交时点区分已正式获准、确认尚未获准及未确认，并明确从未申请、被拒、待批均可在知悉该次递交时未获准的前提下选「已确认未获豁免」。总题保留专门的待批选项，说明一般、技术类、已获准但依据不明、无限制、受限制未获豁免和留空的含义。两处都说明如何记录 (4AB) 的正式决定。
  - **原文与差异**。SRC-680 vol 1 regs 2.05(4)(a)–(c)、(4AA)、(4AB)(a)–(b)、(5A)、2.06AAB(2) 和 2.07AG(1)–(2)，以及 SRC-681 `Check your visa`、`After you request a waiver`、表格 1447 p 1。官方汇编及随后生效的三项修订没有 brief 所引的 reg 2.05(5) 和 (5AB)。现行 (5A) 对应 8534。改动是表单文案，依据或时点未确认时继续按 PD-550／PD-455 的既有规则处理。 [Federal Register 原文](https://www.legislation.gov.au/F1996B03551/2026-11-13/2026-11-13/text/original/epub/OEBPS/document_1/document_1.html) [Home Affairs 指引](https://immi.homeaffairs.gov.au/visas/already-have-a-visa/check-visa-details-and-conditions/waivers-and-permissions/no-further-stay-waiver)
  - **测试**。`the %s 8503 questions distinguish formal waivers, known non-grants and unknown status` 在两种语言渲染并核对提示。既有 8503 回归继续覆盖技术类名单、逐签证选项及非法枚举。

## 2. 怎么验证的

- 修改实现前从与 `origin/main` 相同的 `f1757bcb` 生成 22 组旧输入对应的链接和逐项结果指纹，两种语言覆盖直接评估、载入本机草稿及 `#s=`／`#draft=` 两种入口。四组费用用例另保存 main 的旧链接改期输出及完整草稿在原证据日的输出。复现运行出现预期的费用恢复和双语措辞失败。最终回归还读回护士游戏旧存档和旧结局链接。各国结果指纹沿用原值。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过。Vitest 通过 12,021 项，跳过 1 项。仓库脚本测试另通过 34 项。
- `pnpm --filter web build` 通过，问卷、结果和对比页的静态 HTML 均已生成。
- `git diff --check` 和 `node scripts/check-sensitive.mjs --all` 通过。新报告、新用例、新夹具与夹具解码后的 23 个链接也通过敏感信息检查。
- 核对 SRC-600、SRC-680、SRC-681、SRC-700 的五份已有快照，SHA-256 均匹配登记。复用这些来源及原有待定项编号。

## 3. 没做或没验证的

- Git 暂存、提交、浏览器视觉验收及 e2e（端口 4544）由统筹执行。

## 4. 发现与建议

- 已生成的分享链接保留原有输出。通过链接恢复费用结论需要链接中有原始日期证据，因此早期生成且已过滤该证据的链接需从完整草稿重新分享。
