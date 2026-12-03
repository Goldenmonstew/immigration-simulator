# 任务 189 · 分享中的日期相关答项

## 1. 做了什么

| 建议的 commit | 文件与改动 |
| --- | --- |
| `Fix: 保留葡萄牙旧分享导入时的改期住房证据（任务 189）` | `apps/web/components/{questionnaire-shell,result-page}.tsx`、`apps/web/lib/page-result.ts`、`apps/web/test/share-backup.test.tsx`、`PROGRESS.md` 第 2740 条。共有的分享读回范围继续由葡萄牙的 `comparisonAnswers` 决定。 |
| `Fix: 保留澳大利亚分享中的同日未获豁免确认（任务 189）` | `apps/web/lib/australia-draft.ts`、`apps/web/test/australia-questionnaire.test.tsx`、`docs/pending-details.md` 的 PD-578、`PROGRESS.md` 第 2741 条。只在所选路径适用的递交范围内增加同日确认。 |
| `Fix: 保留新西兰分享中的同日再次离境确认（任务 189）` | `apps/web/lib/new-zealand-draft.ts`、`apps/web/test/new-zealand-questionnaire.test.tsx`、`docs/pending-details.md` 的 PD-563、`PROGRESS.md` 第 2742 条、本报告。保留已记录日期及明确的「是」「否」。 |

各组附 `Co-Authored-By: Codex gpt-6.2-sol <noreply@openai.com>`。共有文件按表中相应条目暂存。

| 条目 | 主线复现、改法、原文定位与回归 |
| --- | --- |
| 葡萄牙旧永居链接 | 在获卡后的旧版 v1 保留链接中带入住房答项，从结果页导入空存储或点继续编辑，改到获卡前。主线在导入及编辑时丢掉住房，直接从原链接做情景对比可读到住房。现在导入及编辑与情景对比共用 `comparisonAnswers`，有意撤回任务 186 审核后仅导入当前评估答项的取舍。回归 `task 189 imports and compares Portuguese legacy housing $accommodation with an $local local draft` 核对已证明、明确没有、替代证明及缺答，覆盖空本机草稿、已有本机草稿、编辑、对比和日期回切。当前保留评估与主线逐项一致，获卡前 `PT-B04` 可按实际住房答复恢复。原文见 SRC-123 art. 80(1)(d)（物理 p67）及 SRC-471 中 DR 84/2007 art. 64(1)(c)（物理 p23）。缺证明或无法判定替代证明是否可接受仍为 `UNKNOWN`，见 PD-386。 |
| 澳大利亚逐签证确认 | 让已有明确 `not-waived` 且带确认日期的访客签证获批日与所选路径的递交日重合。主线分享滤掉状态及日期。现在分享可带 `visitorWaiver: 'not-waived'` 和 `visitorWaiverConfirmedOn` 内的该确认日期，覆盖所选路径的当前递交、对比起点或预计资格复核。此为有意撤回任务 185 第一、二轮对此类答复的过滤。回归 `task 189 shares a dated negative without assuming grant and lodgement order` 核对当前同日仍为 `UNKNOWN`，改变递交日后只用相应日期的证据，以及在更正获批日、改回已确认递交日后恢复 `NOT_MET`。SRC-069 s 46(1A)(a)–(d) 与 SRC-681 的 *Check your visa*、*After you request a waiver* 要求按个案核对签证及豁免，无法推定日内时序，见 PD-550、PD-578。 |
| 新西兰同日再次离境 | 确认同日返境后是否再次离境，移动行程日期或给未返境行程补上返境日。主线链接滤掉历史日期或已不适用的「否」。现在链接可带保留行程的 `laterSameDayDeparture` 日期到布尔值记录，包含已改期和补返境日后暂不适用的确认，覆盖主申请人及所选 PRV 路径的随同申请人。此为有意撤回任务 185 第一、二轮对此类答复的过滤。回归 `task 189 shares dated confirmations for the retained trips`、`task 189 restores a dated confirmation after clearing an added return date` 和既有 `task 185 reopens the same-day departure question when the date changes` 核对当前结果与主线一致、改回日期或撤掉返境日后恢复答复、所选路径和保留申请人的范围。SRC-676 RV2.5(a)(ii)、RV2.5.1 与 SRC-679 RV1.15.5 以实际居留和出入境记录为依据。个案日内顺序缺证继续按 PD-563 输出 `UNKNOWN`，可按 SRC-705 的 *Tell us what you need → I would like to request* 查询记录。 |

## 2. 怎么验证的

- 在应用实现与 `origin/main` 的 `b58f4067` 一致时运行针对性用例，复现上述三处证据丢失。用该版本为 75 组输入生成旧链接，逐项重放双语的评估、旧草稿、`#s=` 和 `#draft=` 回读。2,398 份现有评估结果和两处无结果状态均一致。回归直接断言评估、载荷、导入、改期和回切行为，临时对照输出留在 `<scratchpad>`。
- 已逐页核实葡萄牙两份 PDF 与澳新官方原文的对应段落，七份归档文件的 SHA-256 与 SOURCES 登记一致。
- `pnpm baselines:update` 通过，Web 367 项、引擎 33 项、游戏 4 项。葡萄牙、澳大利亚、新西兰及其他国家的既有指纹、旧草稿和游戏快照均无差异。
- 全量初跑发现随同申请人删除用例读取空列表时出错。修正测试辅助代码后，新西兰相关 8 项通过。重跑 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码为 0，Vitest 通过 12,739 项，跳过 1 项既有测试，仓库脚本通过 34 项。
- `pnpm --filter web... --workspace-concurrency=1 build` 退出码为 0，生成 84 个静态页面。三国各自的问卷、结果及对比页面共九份 HTML，均存在且非空。
- `git diff --check`、`node scripts/check-sensitive.mjs --all` 及新报告文本的单独扫描均通过。

## 3. 没做或没验证的

- Git 暂存、提交及浏览器和 e2e（端口 4573）交由统筹。复用现有官方档案、政策参数和待确认记录，本次无需新分配 SRC 或 PD。

## 4. 发现与建议

- 已经生成且未携带相关确认的旧链接仍可评估。若接收方改期后缺少证据，需补答，或由发送方从仍有确认的原草稿重新分享。

## 审核修正（review189-1）

### 1. 做了什么

**建议的 commit** · `Fix: 限定新西兰随同人日期确认的分享范围（review189-1）`

- 仅选伴侣居留时，分享省略随同人的 PRV 同日再次离境确认。选 PRV 时，仅保留引擎实际评估行程的伴侣或子女的确认。问卷确认题、同日行程冲突校验和分享复用引擎条件。本机草稿保留答复，符合条件的分享仍携带原确认日期。
- 沿用 SRC-072 RV1.20(a)–(b) 及同表伴侣示例。行程顺序证据不足继续按 SRC-676 RV2.5(a)(ii)、RV2.5.1 和 SRC-679 RV1.15.5 输出 `UNKNOWN`，已更新 PD-563 的分享范围说明。
- 文件为 `apps/web/app/new-zealand/simulate/{nz-fields,page}.tsx`、`apps/web/lib/new-zealand-{draft,fields}.ts`、`apps/web/test/new-zealand-questionnaire.test.tsx`、`packages/engine/src/{index,new-zealand-resident}.ts`、`docs/pending-details.md`、`PROGRESS.md` 第 2743 条和本任务报告。

### 2. 怎么验证的

- `review189-1 shares confirmations only for assessed PRV itineraries` 修正前复现载荷泄漏，修正后通过。表驱动覆盖所选路径、关系、原申请角色、已持 PRV、明确的「是」和「否」、本机草稿与两种链接的结果及对比回读。新西兰问卷和兼容性共 126 项通过。
- 用 `origin/main` 的 `b58f4067` 为 600 组样本生成旧草稿和旧链接。6,000 份双语评估逐项一致，新生成链接回读也与主线结果一致。
- 三份 INZ 原文快照的 SHA-256 与来源登记一致。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过。Vitest 通过 12,744 项、跳过 1 项，仓库脚本通过 34 项。
- `pnpm --filter web... --workspace-concurrency=1 build` 通过，生成 84 个静态页面。新西兰问卷、结果和对比页的 HTML 均存在且非空。
- `git diff --check` 和 `node scripts/check-sensitive.mjs --all` 通过。

### 3. 没做或没验证的

Git 暂存、提交、浏览器验收和 e2e 由统筹执行。

### 4. 发现与建议

从省略确认的链接加选 PRV，或更正随同关系使该成员纳入评估后，接收方需要补答对应日期的确认。

## 审核修正（review189-2）

### 1. 做了什么

**建议的 commit** · `Fix: 保留新西兰 PRV 获批前可用的随同人确认（review189-2）`

- 新西兰分享写入与回读按所选路径、随同关系和原申请角色筛选随同人的同日再次离境确认。符合范围的伴侣或子女即使只在获批前接受评估，其确认也随链接保留。问卷显隐、冲突校验和评估继续按所选日期判断是否采用确认。
- 回归覆盖明确答「是」、明确答「否」和缺答。获批后 PRV 为 `NOT_APPLICABLE`。回拨到获批前，测试中明确确认再次离境的伴侣为 `NOT_MET`，行程顺序仍缺证的为 `UNKNOWN`（PD-563）。原申请角色与行程证据沿用 SRC-072 RV1.20(a)–(b)、SRC-676 RV2.5(a)(ii) 和 SRC-679 RV1.15.5。
- 文件为 `apps/web/lib/new-zealand-draft.ts`、`apps/web/test/new-zealand-questionnaire.test.tsx`、`docs/pending-details.md`、`PROGRESS.md` 第 2744 条和本报告。

### 2. 怎么验证的

- `pnpm --filter web exec vitest run --maxWorkers=4 test/new-zealand-questionnaire.test.tsx -t 'review189-2|selected PRV scope'`。修正前两项失败，复现载荷缺少确认及获批前 `NZ-P2-PARTNER` 从 `NOT_MET` 变为 `UNKNOWN`。修正后 8 项通过。
- 用 `origin/main` 的 `b58f4067` 生成三组旧草稿及旧链接。逐项对照获批前后两日期、`#s=` 和 `#draft=` 及本机草稿的 36 份双语评估结果。旧输入回读和本次新生成的链接均与主线结果一致。
- 对照三份既有 INZ 原文及其 SHA-256，均与来源登记一致。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过。Vitest 通过 12,747 项，跳过 1 项既有测试，仓库脚本通过 34 项。
- `pnpm --filter web... --workspace-concurrency=1 build` 通过，生成 84 个静态页面。新西兰问卷、结果及对比页的 HTML 均存在且非空。
- `git diff --check` 和 `node scripts/check-sensitive.mjs --all` 通过。

### 3. 没做或没验证的

Git 暂存、提交、浏览器验收和 e2e 由统筹执行。

### 4. 发现与建议

已经发出且省略该确认的链接可由发送方从还保有确认的原草稿重新分享。
