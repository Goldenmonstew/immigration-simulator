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
| SRC-690 | Lei 26/2014 art. 2 所修订的 Lei 27/2008 arts. 2(1)(b)、(i)–(j)（pp1–2）、68(1)（p10） | 难民及辅助保护均有依外国人法条件团聚的权利，两类资格独立。仅有辅助保护不足以触发第 101(2) 款。 |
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
- 私有快照库写入被沙箱拒绝。SRC-690 的 `2014-05-05-pt-lei-26-2014-dr85.pdf` 已保存在 `<scratchpad>`。

## 4. 发现与建议

- 条文未指定续期时核查难民身份的凭证或取证日期。PD-560 记录模拟器沿用的日期口径。实际程序以 AIMA 的证件与评估要求为准。
