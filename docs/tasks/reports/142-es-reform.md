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
