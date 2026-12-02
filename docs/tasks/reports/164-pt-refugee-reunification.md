# 任务 164 葡萄牙难民家庭团聚续期

## 1. 做了什么

| PROGRESS 行 | 建议的 commit | 文件 |
| --- | --- | --- |
| 2400 | `Feat: 实现葡萄牙难民家庭团聚续期豁免（任务 164）` | `PROGRESS.md`、`docs/{SOURCES,pending-details}.md`、本报告、`packages/policy-data/src/{index.ts,parameters/portugal-2026-11.ts}`、`packages/engine/src/{index,portugal-full-common,portugal-full-types,portugal-full-residence,portugal-full-investment}.ts`、`packages/engine/test/portugal-full.test.ts`、`apps/web/app/portugal/simulate/{page,evidence-fields}.tsx`、`apps/web/i18n/countries/{portugal-form,portugal-module}.ts`、`apps/web/lib/{portugal-fields,portugal-draft,portugal-policy-rules,portugal-whatif,sources}.ts`、`apps/web/test/{portugal.test.tsx,portugal-task164-compat.test.ts,fixtures/portugal-task164-main.json}` |

### 官方原文定位

页码按 PDF 物理页计。

| 来源 | 定位 | 核对结果 |
| --- | --- | --- |
| SRC-688 | Lei 18/2022 附件重新公布的 Lei 23/2007 art. 98(3)（p79）、art. 101(1)–(2)（pp80–81） | 第 101(2) 款免除难民家庭团聚的第 1 款住房与生计条件。旧第 98(3) 款指依庇护法获认可的难民。 |
| SRC-689 | Lei 61/2025 art. 2（pp4–5）、arts. 8–9（p9） | 原 art. 98(3) 移为第 5 款。修法保留 art. 101(2)。第 4 款以符合前几款的条件和措施为续期条件，因此住房与不计救助的生计随第 2 款豁免，融入及语言、宪法价值认识仍须评估。沿用原改革起点参数。 |
| SRC-690 | Lei 26/2014 art. 2 所修订的 Lei 27/2008 arts. 2(1)(b)、(i)–(j)（pp1–2）、68(1)（p10）；附录 art. 2(1)(j)（p14） | 难民及辅助保护均有依外国人法条件团聚的权利，两类资格独立。附录载难民身份完整定义。仅有辅助保护不足以触发第 101(2) 款。 |
| SRC-691 | Lei 62/2026 arts. 4、6、9，art. 6 所修订的 Lei 27/2008 art. 2(1)(i)–(j)（p21） | 继续区分辅助保护和获认可难民。修改或废止范围未涉及本案的第 101(2) 款。 |

### 与 origin/main 的差异

- 普通家庭团聚续期以及选择 ARI 家属续期、确认适用新版条件时新增同一问。适用日期由引擎判定，并用于问卷和分享。普通续期用递交日，缺递交日用模拟日。ARI 家属续期沿用模拟日，并先确认是否于修法施行前递交。变更日期仍保存旧证据，其判断限于已确认的日期。情景对比切回适用日期时可以重新使用原证据。
- 确认属于葡萄牙认可的难民家庭团聚时，`PT-E06-FAMILY-HOUSING` 或 `PT-D08-FAMILY-HOUSING` 显示不适用，`PT-E06-FAMILY` 或 `PT-D08-FAMILY` 继续核对融入及语言、宪法价值认识。明确答否时按原条件核对。缺答或答项缺少适用日期的证据时，豁免为待确认。仅在它影响结论时，相应检查输出 `UNKNOWN` 并引 PD-560。第 4 款原因不可归责于家属、第 5 款人道例外均沿用既有判定。
- 通用生计 `PT-E02`、`PT-D02` 原有检查继续适用。范围之外的检查用 `origin/main` 的完整输出核对。PD-441 已更新。

## 2. 怎么验证的

- 导出 `VITEST_MAX_WORKERS=4` 后执行 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test`，退出码 0。共 11,244 项通过（含 34 项脚本测试），1 项既有测试跳过。
- 针对最后的 Web 修改重跑 `pnpm --filter web lint` 与 `pnpm --filter web typecheck`。两项通过。随后串行执行 `pnpm --filter web... --workspace-concurrency=1 build`，四个相关目标构建通过，已核对葡萄牙问卷、政策和情景对比的静态页面文件。
- 用 `git archive origin/main` 将 `f118aa570eab9b0e2319ed90e877a905da025362` 导出到独立目录，运行旧版引擎、Web 模块、分享编码及葡萄牙游戏，生成 15 组旧输入和旧链接、一份旧存档与一条实际结局链接。回归测试比较中英文各路径未受影响检查的完整序列化输出，另断言有意修改的检查状态。覆盖直接引擎输入、本地 v1 草稿、两种链接片段、游戏存档及结局链接。
- 关键测试包括 `art. 101(2) exempts housing and means alone in $kind family renewals`、`refugee sponsor scope, date and old answer retention in $evidence`、`ordinary refugee sponsor evidence follows the filing date when the simulation date changes`、`refugee sponsor rejects the invalid enum %j in incomplete drafts and links`、`task 164 keeps every unaffected Portuguese check from origin/main: $name`、`task 164 reads an origin/main Portuguese game save and ending result link`。
- 四份官方 PDF 已联网重取，并用 `pdftotext` 核对法条。三个既有档案与重取文件 SHA-256 一致，新文件的 SHA-256 已登记到 SRC-690。四条登记哈希均已回读核对。
- `git diff --check` 通过。用仓库敏感信息扫描规则核对本次 24 个变动文件，未发现命中。

## 3. 没做或没验证的

- 浏览器视觉检查与 e2e 由统筹在端口 4535 执行。Git 暂存、提交及推送由统筹处理。本分支与采样时的 `origin/main` 已有 `pnpm-lock.yaml` 和 `PROGRESS.md` 差异，建议的提交只包含任务 164 的工作区改动。
- SRC-690 初次实现时存于 `<scratchpad>`。复审已从私有快照库回读并核对归档文件。

## 4. 发现与建议

- 条文未指定续期时核查难民身份的凭证或取证日期。PD-560 记录模拟器沿用的日期口径。实际程序以 AIMA 的证件与评估要求为准。

## 审核修正（review164-1）

### 1. 做了什么

建议的 commit 为 `Fix: 统一葡萄牙家庭团聚续期证据的适用判断（review164-1）`，对应 PROGRESS 2401。

- 引擎及测试 · `packages/engine/src/{index,portugal-full-common,portugal-full-investment,portugal-full-residence}.ts`、`packages/engine/test/portugal-full.test.ts`。
- 问卷、分享、情景对比和回归 · `apps/web/app/portugal/simulate/{page,evidence-fields}.tsx`、`apps/web/components/whatif-lab.tsx`、`apps/web/lib/{portugal-draft,portugal-fields,portugal-whatif,whatif}.ts`、`apps/web/test/{portugal.test.tsx,portugal-task164-compat.test.ts}`。
- 记录与来源 · `PROGRESS.md`、`docs/{SOURCES,pending-details}.md`、`docs/tasks/reports/164-pt-refugee-reunification.md`。

普通续期和 ARI 家属续期共用证据适用条件。日期不匹配或缺证据日期的难民答项留在本机，评估和分享只使用参考日期匹配的答项。缺少该日证据且豁免会改变结论时，检查为 `UNKNOWN`。同日明确答否按原条件评估。难民豁免生效时隐藏并过滤 art. 101(1) 的住房和生计答项，继续核对适用的融入条件。旧版、版本未定和 AIMA 已认可不可归责时，也只分享对应结果所用的答项。ARI 显式续期与从卡片推断的续期走同一判断。本机结果进入情景对比时，内部链接须与本机草稿编码完全匹配，才在新日期重新使用原有证据。

规则依据为 SRC-688 art. 98(3)（p79）、art. 101(2)（p81）和 SRC-689 art. 2（pp4–5）、arts. 8–9（p9）。中英文结果显示模拟采用的参考日期，核查材料及时点仍登记在 PD-560。SRC-690 补附录物理 p14 和已核对的归档路径。

### 2. 怎么验证的

- 导出 `VITEST_MAX_WORKERS=4` 并执行 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test`，退出码 0。11,248 项通过，1 项既有测试跳过。
- 对最终改动重跑 `pnpm lint && pnpm typecheck`，通过。`pnpm --filter @uk-immigration/engine exec vitest run test/portugal-full.test.ts` 通过 116 项。`pnpm --filter web test test/portugal.test.tsx test/portugal-task164-compat.test.ts` 按仓库配置的超时通过 66 项。
- `pnpm --filter web... --workspace-concurrency=1 build` 通过，葡萄牙问卷、结果和情景对比的静态页面均已生成。
- 使用 `origin/main` 原始生成的 15 组旧草稿与两种链接做 120 次输出对照，并回读原游戏存档和结局链接。当前 `origin/main` 相对夹具来源仅有文档变动。四组新编码按当前评估范围省略闲置答项，其余旧案例的链接编码逐字节一致。
- 重新计算 SRC-688 至 SRC-691 的 SHA-256，均匹配登记。用 `pdftotext` 核对 SRC-690 的附录物理 p14。
- `git diff --check` 与 `node scripts/check-sensitive.mjs --all` 通过。

### 3. 没做或没验证的

浏览器视觉检查、e2e 和 Git 暂存与提交由统筹执行。

### 4. 发现与建议

PD-560 仍待 AIMA 明确续期核查难民身份的材料与时点。

## 合入 main 的冲突处理

### 1. 做了什么

建议的 commit 为 `Fix: 解决任务 164 与本机草稿交接的合并冲突`，对应 PROGRESS 2402。

- `apps/web/components/whatif-lab.tsx` 采用 `main` 的 `readWhatIfDraft` 和片段监听，统一从任务 168 的入口读取对比草稿。
- `apps/web/lib/whatif.ts` 采用 `main` 的不透明标识查找完整本机草稿快照，移除任务 164 按普通 `#draft` 内容匹配当前草稿的重复逻辑。
- `apps/web/lib/portugal-whatif.ts` 删除重复逻辑的启用开关。`apps/web/test/portugal.test.tsx` 改用快照机制，验证改期后本机证据使续期住房及家庭团聚条件为 `MET`，公开分享改期后对应条件为 `UNKNOWN`，并核对旧链接及快照缺失时的回退。
- `PROGRESS.md` 与本报告记录冲突取舍及验证结果。

### 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码 0。11,262 项通过（含 34 项脚本测试），1 项引擎测试跳过。核对本轮运行记录，任务 168 的 `share-backup.test.tsx` 和任务 164 的 `portugal.test.tsx`、`portugal-task164-compat.test.ts`、`portugal-full.test.ts` 均通过。
- `pnpm --filter web build` 通过，葡萄牙结果页和对比页的静态文件均已生成。
- `git diff --check` 通过。两个冲突文件与 `main` 逐字节一致，已核对冲突标记与旧逻辑的引用均已移除。

### 3. 没做或没验证的

Git 索引仍标记两个文件待合并，暂存、合并提交及浏览器 E2E 由统筹执行。

### 4. 发现与建议

多个草稿即使有相同的公开答项，也可持有不同的本机证据。任务 168 的标识绑定生成链接时的草稿，旧链接按随附答项打开。
