# 任务 142：西班牙改革文件调研查出的规则修正——报告

执行者：Claude Opus 5.5（Claude Code 子 agent）。分支 `fable/142-es-reform`。

## 1. 做了什么（按 commit 列）

1. `e059d8d0 Docs: 登记西班牙 SEM 2/2026 来源与临时保护、特别 arraigo 待定细节`
   - 新登记 SRC-541：移民国务秘书处 Instrucciones SEM 2/2026（9 页，2026-06-22 签署），官方 URL `https://inclusion.gob.es/documents/d/migraciones/instrucciones_transicion_desde_la_proteccion_temporal.pdf`，从官方"Instrucciones"索引页取得；快照 `2026-06-22-es-sem2-2026-proteccion-temporal.pdf`，sha256 `9d2755e5…e2e29`。
   - PD-435：临时保护期间对入籍（Código Civil art. 22.3 未说明）、欧盟长居（Directiva 2003/109 art. 3.2.b 排除）以及 2026-06-22 之前国内长居的计入。
   - PD-436：RD 316/2026 新增 DA 21 特别 arraigo 的临时居住工作期间（SRC-338b，DA 21.4）能否计入长居与入籍。
2. `1f027d86 Feat: 西班牙临时保护计入国内长居的起始日参数`：`temporaryProtectionLongTermFrom = 2026-06-22`（SRC-541 Instrucción sexta.2 p8；签署日 p1）。
3. `3c7a58b7 Feat: 西班牙引擎新增乌克兰临时保护居住类别`
   - `EsEuPeriod.kind` 新增 `temporary-protection`；`EsPermit` 新增可选 `temporaryProtection`（问卷第一步的许可简表用）。两种录入互相换算。
   - L：临时保护许可计入 5 年（ES-L15，MET）；模拟日早于 2026-06-22 时 L 时间输出 UNKNOWN（ES-L15 UNKNOWN，PD-435）。
   - E：权重为 0，也不算递交时的居留许可；有此类期间时显示 ES-E10（来源 SRC-331 art. 3.2.b、SRC-083 art. 175 p128）。
   - N：分别按"计入"和"不计"评估；两者的状态、最早日期、候选日相同就照常输出，否则 N01 输出 UNKNOWN，并附 ES-N01-TP（PD-435）。PD-280 引出的一般年限备选评估也按同样方式处理。
   - 测试 `packages/engine/test/spain-temporary-protection.test.ts`：L 计入、E 不计、N UNKNOWN；第一步许可录入与期间录入结论一致；计入与否不影响时 N 照常判断；2026-06-21 时 L UNKNOWN，2026-06-22 时 MET；`protection` 与 `temporary-only` 含义不变。
4. `1cc3cecf Feat: 西班牙问卷、结果页与政策页接入乌克兰临时保护类别`
   - 问卷：许可简表加可选项"这是乌克兰临时保护许可（Decisión 2022/382）"；居住期间类别加"乌克兰临时保护"。
   - 结果页：ES-N01-TP、ES-L15、ES-E10 归入时间类。政策页：加这三条规则、SEM 2/2026 变更记录和 SRC-541 链接（`spain.test.tsx` 中规则数由 101 改为 104，变更记录数由 3 改为 4）。
   - 回读：新字段是可选项，新类别只是增加的选项，旧草稿和旧分享原样读回。`spain-links.test.tsx` 新增测试：本地草稿与分享链接里旧的 `protection` 期间和不带标记的许可行原样保留、结论不变；标了临时保护的草稿两处结论一致。
5. 本报告（与 PROGRESS 1664 行一同提交）。

### 与调研摘要的差异

- 第 1 项：原文第六条写的是"依 Decisión de Ejecución (UE) 2022/382 取得的居留许可"，即专指乌克兰临时保护，并非所有临时保护，所以类别和文案都限定为乌克兰临时保护。原文还写明这段时间与之后取得的许可累计计算。指令没有单独的生效条款，以签署日 2026-06-22 作为起始日（已登记进 PD-435）。欧盟长居不计，依据是指令 art. 3.2.b，与摘要一致。SEM 2/2026 没有提到入籍。
- 第 2 项：原文是"自开始办理的通知（comunicación de inicio）起"，摘要写的是"受理后"。原文还规定获批后效力回溯到递交日、被拒即失去临时工作资格、3 个月未通知决定视为驳回，这些已写进 PD-436。引擎不新增类别。

## 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build`：GATE EXIT 0（policy-data 23、engine 6183 + 1 跳过、game 1616、web 1381、scripts 28）。英国平衡测试没有超时。
- 确认 4512 端口空闲后，跑 `E2E_PORT=4512 npx playwright test tests/spain.spec.ts tests/spain-game.spec.ts --project=desktop --reporter=line`：7 passed。之后删除了 `apps/e2e/test-results`，端口已释放。
- 页码用 `pdftotext -f/-l` 逐页核对：RD 1155/2024 art. 175 在 p128、art. 183.1 在 p133、art. 177.6 在 p130、art. 184.6 在 p135；SEM 2/2026 第六条在 p8。

## 3. 没做或没验证的

- 第 3 项（可做可不做）没做：国内长居与欧盟长居 3 个月未决定视为批准（SRC-083 art. 184.6 p135、art. 177.6 p130），原文已核对，没写进页面。
- 游戏：西班牙角色的时间线不含临时保护，结局链接草稿不受影响，因此没改 `packages/game/src/packs/es/` 与 `apps/web/app/spain/game/`。游戏相关单元测试和 e2e 都已通过。
- 没在浏览器里截图看问卷新增的勾选项和下拉选项，交给 Fable 做视觉验收。
- SRC-541、PD-435、PD-436 是按当前 main 的最大号往后取的；并行分支（140/141/147）可能占用同样的编号，合并时需要核对。

## 4. 发现与建议（范围外，不实现）

- 问卷第一步的许可简表只有"学习停留"和"临时保护"两个标记；`temporary-only` 等其他类别只出现在 E 的期间列表里，N/L 在页面上看不到这些类别。以后要对 N/L 细分许可类型，可以考虑两份列表合并。
- SEM 2/2026 第二条还规定临时保护期间计入 arraigo 的 2 年（p6）；arraigo 不在本站范围，未建模。

## 审核修正（review142-1）

### 1. 做了什么（按 commit 列）

1. `e4e99530 Docs`：登记 SRC-542。
   - 理事会 Decisión de Ejecución (UE) 2022/382：art. 4 规定公布当日生效（DO L 71 de 4.3.2022，p6）。
   - Decisión 2026/1912：art. 1 延长至 2028-03-04（p4）。
   - 两份原文都取自 BOE 转载的 DOUE PDF，快照为 `2022-03-04-es-doue-decision-2022-382.pdf`、`2026-08-04-es-doue-decision-2026-1912.pdf`。
   - PD-435 改写：两份记录合并、冲突、签署日、决定有效期的口径。删去"此前一律 UNKNOWN"。
   - PD-436 补写：3 个月决定期从登记收件次日起算，可依 Ley 39/2015 art. 22 中止，中止期间临时许可仍有效。
2. `1e2700ca Feat`：决定有效期参数，在下一条 commit 中拆为 `temporaryProtectionFrom`（2022-03-04）和 `temporaryProtectionUntil`（2028-03-04）。
3. `6b48e040 Fix`：引擎。
   - 问题 1：许可简表与欧盟居住期间，任一处标了临时保护，就把另一处重叠的普通或未分类部分切分后一并标上，对 N、L、E 都生效。两处分类矛盾时，三条路径的时间都为 UNKNOWN，并显示 ES-TP-RECORDS。矛盾指：一处标临时保护，另一处标学习、蓝卡、国际保护等其他类别；或许可行明确选"不是"、选了学习停留。
   - 问题 2：ES-E10 改为要件，递交日仍持临时保护的不满足欧盟长居。
   - 问题 3：SEM 2/2026 签署日不再作为硬门槛。模拟日早于 2026-06-22 时，只有"计入"与"不计"的 L 结论不同才输出 UNKNOWN；ES-L15 改在评估器外层判断。
   - 问题 4：2022-03-04 之前标为临时保护的部分不计。计入时只用到 2028-03-04；若按录入的、更长的保护期间结论会不同，就输出 UNKNOWN，不给候选日。
   - 风险：比较 N 与 L 的结论时，纳入状态、日期和全部检查行（含 N01）。入籍的判断从 `spain-nationality.ts` 移到 `spain-full.ts`，前者恢复原样。
4. `ce2e26f1 Fix`：页面。
   - ES-TP-RECORDS 归入时间类，ES-E10 改归要件；政策页规则加 SRC-542 和 ES-TP-RECORDS（规则数 105）。
   - 采纳建议：标题和变更摘要不再写死年限。
   - 回读测试改用决定生效后的日期；新增"只在许可简表标临时保护"时，结果页、分享链接和对比页的 E01 都为 NOT_MET 的测试。

### 2. 怎么验证的

- 先按复现写回归测试，确认 8 条失败，再改代码；`packages/engine/test/spain-temporary-protection.test.ts` 现有 11 条，全部通过。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build`：GATE EXIT 0（policy-data 67、engine 6185 + 1 跳过、game 1616、web 1382、scripts 28）。英国平衡测试没有超时。
- 确认 4512 端口空闲后跑 `spain`、`spain-game` e2e（desktop）：7 passed。之后删除了 `apps/e2e/test-results`，端口已释放。

### 3. 没做或没验证的

- 两份记录的日期只部分重叠时，按日期切分；"冲突"只按上面列出的显式类别判断，`residence` 与 `unclassified` 视为与临时保护兼容。
- 没在浏览器里截图看页面。

### 4. 发现与建议（范围外，不实现）

- 同一段居留要在两份记录里各填一次，容易出现分歧。以后可以考虑只保留一份详细记录。
