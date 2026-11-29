# 任务 129 · 本机草稿与分享回读的统一校验

实现者：Claude Opus 5.5（Claude Code 子 agent）。分支 `fable/129-readback-validation`，从 2026-11-29 重建后的 main 建。

## 1. 做了什么（按 commit 列）

| PROGRESS | Commit | 要点 |
|---|---|---|
| 1580 | `Fix: 本机草稿与命名方案回读走分享相同的本国校验` | 共用层回读校验、未完成分享不出结果、异常命名方案、英国筛查空白、十二国回归 |
| 1581 | `Fix: 英国分享链接不再带出已隐藏的税年收入` | 英国 `activeAnswers` 与回归 |
| 1582 | `Docs: 任务 129 本机与分享回读校验报告` | 本报告、`PROGRESS.md` |

### 共用层（`apps/web/lib/storage.ts`、`page-result.ts`、`share.ts`、`country-module.ts`）

- 新增 `readStoredDraft(country, value)`：本机草稿（`draftStorage` 读取时）与命名方案（`readScenarios`，以及 `loadScenario` 对无 `restoreStoredDraft` 的国家补成已完成时）都先过它，再走各国原有的 `restoreStoredDraft`。它调用国家模块的校验入口：`decodeStoredDraft`（只有日本提供），否则就是分享用的 `decodeDraft`。输入是存储（分享）格式，德国、日本的 `storedAnswers` 由各自 `decodeDraft` 读入。
  - 已完成（`completed === true`）的草稿先按 `'show-correction'` 读，不再通过的退回对应步骤、标为未完成；该国不支持退回时再按默认模式读，仍不通过就拒收。未完成的草稿按默认模式只查结构。
  - 拒收时 `draftStorage` 返回无草稿：结果页显示现有空状态（"还没有可显示的模拟结果。请先填写问卷。"），问卷页按各国现有做法从新草稿开始；本机存储里的原值不删除，也不动其他键。
  - 读回结果与原存储不同（例如退回了步骤、日本清理了未确认的声明）时写回，和以前 `restoreStoredDraft` 改动时写回一致。
- `completed` 只认 `true`：各国 `decodeDraft` 都要求布尔值，结果页的判断也改成 `draft.completed !== true`。字符串 `"false"`、缺字段都拒收。
- 未完成的分享不出结果：结果页去掉了"英国未完成分享按 `completed: true` 副本校验后评估"的分支；`share.decodeDraft` 对 `completed` 不是 `true` 的信封不再用 `'show-correction'` 模式读，因此日本、爱尔兰、马来西亚、葡萄牙、西班牙不会在打开时把未完成的链接补成已完成。比较页（What-if）只在比较结果可评估时显示分享按钮，现在按已完成编码（`whatif-lab.tsx`），英国比较链接照常可读。
- 异常命名方案：`SavedScenario` 增加 `invalid: true` 标记，原值不读、原样保留（保存、删除其他方案时照写回）。卡片显示现有的"需要修正"提示、不显示日期与结果；"载入"不替换本机草稿，结果页显示空状态（`loadScenario` 返回 `undefined`，`result-page.tsx` 的 `onLoad` 相应处理）。
- `CountryModule` 的 `decodeDraft` 注释写明它同时用于本机回读；新增可选的 `decodeStoredDraft`。

### 各国接入的校验入口

| 国家 | 本机草稿与命名方案的校验入口 | `'show-correction'` 退回步骤 | 读后修正（原有） | 回归用例 |
|---|---|---|---|---|
| 英国 | `decodeUkDraft`（新增已完成草稿的筛查必答检查） | 是（第 1 步，主申请人为第 9 步） | — | `test/share.test.ts` |
| 澳大利亚 | `decodeAustraliaDraft` | 是 | — | `test/australia.test.tsx` |
| 加拿大 | `decodeCanadaDraft` | 否（拒收） | — | `test/canada.test.tsx` |
| 德国 | `decodeGermanyDraft`（含 `readGermanyAnswers`） | 是 | `restoreStoredGermanyDraft` | `test/germany.test.tsx` |
| 希腊 | `decodeGreeceDraft` | 是 | `restoreStoredGreeceDraft` | `test/greece.test.tsx` |
| 爱尔兰 | `decodeIrelandDraft` | 是 | `restoreStoredIrelandDraft` | `test/ireland.test.tsx` |
| 日本 | `decodeStoredJapanDraft`（同 `decodeJapanDraft`，另外总是清理未确认的出境声明，保持本机旧数据原有的读法） | 是 | `restoreStoredJapanDraft` | `test/japan.test.tsx`、`test/country-scenarios.test.ts` |
| 马来西亚 | `decodeMalaysiaDraft` | 是 | `restoreStoredMalaysiaDraft` | `test/malaysia.test.tsx` |
| 新西兰 | `decodeNzDraft` | 否（拒收） | `restoreStoredNzDraft` | `test/new-zealand.test.tsx` |
| 葡萄牙 | `decodePortugalDraft` | 是 | `restoreStoredPortugalDraft` | `test/portugal.test.tsx` |
| 西班牙 | `decodeSpainDraft`（含 `spainStructure`） | 是 | `restoreStoredSpainDraft` | `test/spain-links.test.tsx` |
| 美国 | `decodeUnitedStatesDraft` | 否，按默认模式退回 | — | `test/united-states.test.tsx` |

问卷页（`questionnaire-shell.tsx`）原本就对本机草稿再调一次 `decodeDraft`，现在读到的已是校验过的草稿；英国问卷（`form-kit.tsx`）经 `draftStorage` 同样走校验。

### 英国问卷

- 隐藏收入（隐私）：`questionnaire.ts` 新增 `activeUkAnswers`，只保留模拟日之前七个税年的收入行（本人与主申请人），英国模块以它作为 `activeAnswers`，分享编码与解码都经过它。本机草稿保留隐藏行，模拟日改回时仍可用。
- 必答空白：`decodeUkDraft` 对已完成草稿要求筛查三问都已作答（犯罪问题答"是"时问卷提前结束，不要求其余两问）；主申请人需要且已有筛查答案时同样检查。分享链接不通过时结果页显示空状态、不导入、不覆盖本机草稿；本机草稿退回第 1 步（主申请人为第 9 步）待补答。

### 测试

- `apps/web/test/readback-cases.ts`：表驱动的 `storedReadbackCases(country, valid, invalid)`，十二国各调用一次：
  - 正常的已完成草稿：本机读取、命名方案预览、分享链接三处结果与直接评估一致，分享往返得到 `activeAnswers` 后的草稿（即现有 v1 信封照常可读），命名方案载入后仍为已完成。
  - 未完成的分享：不评估、不导入。
  - 异常本机草稿（各国都测 `completed` 为字符串 `"false"` 和缺失，另加各国复查里的复现：西班牙未知目标 `X`、加拿大 `trips` 为对象、德国未知路径与 `trips` 为对象、爱尔兰 `willingToDeclare` 为空字符串、美国 `trips: [null]`、新西兰与马来西亚与葡萄牙未知目标或 `trips` 为对象、英国 `absences` 为对象与非法筛查值等）：`draftStorage` 无草稿，结果页为空状态，`run` 未被调用、不抛错，存储原值保留；同样的数据存为命名方案时标为无效、载入不改本机草稿；同样的数据作为分享也不评估。
- 英国两处回归（`test/share.test.ts`）：模拟日从 2026-11-28 改到 2025-11-28 后链接里没有 2025–26 税年与原金额；Skilled Worker 分享的政府欠款留空时结果页为空状态、`run` 未调用、本机草稿不变，本机草稿留空时退回第 1 步。去掉修正后这两条用例都会失败（已临时还原确认）。
- 现有用例的调整：英国的若干用例把 `createDraft()` 加 `completed: true` 当作已完成草稿，现在需要筛查已作答，夹具补了 `screening: no/no/no`；英国比较页的未完成分享改为"不出结果，按已完成编码的链接出结果"；英国分享往返与游戏导出的期望改为不含隐藏税年；西班牙未知目标的本机草稿期望从"补全提示"改为空状态；两处 `loadScenario` 返回值加了非空断言。

## 2. 怎么验证的（命令 + 结果）

- 两个 commit 之间：在只含第一个 commit 改动的工作树上跑 `apps/web` 的 `tsc --noEmit`、`eslint lib components test`、`vitest run`：63 个文件 1448 项通过。
- 完整验收（最终 HEAD，仓库根目录）：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build` 退出码 0。测试：error-report 3、policy-data 23、engine 6174 通过（1 跳过）、game 1616、web 1449 项全部通过（英国平衡测试未超时）；`next build` 成功。
- e2e：`cd apps/e2e && E2E_PORT=4490 npx playwright test tests/questionnaire.spec.ts tests/site.spec.ts --project=desktop --reporter=line`：7 项通过，退出码 0；之后删除了 `apps/e2e/test-results`，服务由 Playwright 自行启停，4490 端口已无监听。
- 英国两条回归在临时去掉修正后失败、恢复后通过。
- 隐私：提交经仓库的 pre-commit 与 commit-msg 检查，未使用 `--no-verify`。

## 3. 没做或没验证的

- 没做旧数据迁移：拒收的本机草稿与命名方案原样留在存储里，问卷页一旦保存新草稿会覆盖本机草稿键（与以前一致）。
- 游戏外壳与游戏存档读取（`apps/web/app/game-shell/`）未改，按 brief 留给任务 133。
- 只跑了 brief 指定的两个 e2e 文件；日本、西班牙等国家 e2e（含日本命名方案"需要修正"的流程）未跑，单测已覆盖对应读取路径。
- 加拿大、新西兰的 `decodeDraft` 不支持 `'show-correction'`，已完成但不再通过的本机草稿被拒收（问卷从新草稿开始），没有退回对应步骤；这是两国现有问卷页的做法，未改。
- 新西兰复查里"同居月数为字符串"的复现未单独写用例（同类型错误由 `trips` 为对象、未知目标覆盖，`decodeNzDraft` 的字段检查对两者走同一路径）。

## 4. 发现与建议（范围外，不实现）

- 希腊 `decodeGreeceDraft` 对未完成草稿只查顶层结构，步骤内字段到继续填写时才查；未完成草稿不会进入引擎，但问卷渲染异常字段的风险仍在，可另开任务对齐其他国家的结构检查。
- 各国 `decodeDraft` 的 `'show-correction'` 语义不一致（加拿大、新西兰忽略，美国在该模式下要求已完成），可考虑统一。
- 复查 84 提到的加拿大异常同分时间戳、复查 83 提到的德国旧草稿迁移丢行与额外顶层字段被再次分享，不属于本任务的回读校验范围，未处理。

## 审核修正（review129-1）

### 1. 做了什么

| PROGRESS | Commit | 要点 |
|---|---|---|
| 1583 | `Fix: review129-1 英国只分享与评估可见答案，回读查到行内字段，拒收草稿不被覆盖` | 下列 1–8 |
| 1584 | `Docs: 任务 129 报告补 review129-1 修正` | 本节、`PROGRESS.md` |

1. **打开自己的英国分享不丢隐藏收入**（`page-result.ts`）：导入前比较分享内容与本机草稿的可见部分（`activeAnswers`），一致时不改写本机草稿，隐藏的答案留在本机；不一致时照旧导入并显示现有的"已载入分享的情景"提示。
2. **英国所有按条件显示的答案都不进分享与引擎**（`questionnaire.ts` 的 `activeUkAnswers`，`uk-module.ts` 的 `run`／`principal` 也先经过它）：
   - 申请人不需要主申请人时，`principal`、`principalScreening`、`principalCompleted`、`principalStep` 都不带出；
   - 筛查违规未答"是"时清空违规记录；Article 31 只对非法入境保留；
   - 本人时间线上的 `settled` 不带出，主申请人的保留；
   - 庇护支持偿还只在有保护类路线时保留，保护身份撤销只在模拟日处于保护身份时保留；
   - 现金储蓄与伴侣福利只在五年家庭伴侣路线下保留；
   - 旧的 `protection` 筛查答案不带出；
   - 每段居留的追问按路线与身份保留：`dependantOf`（RELATIVE 只限 BN(O)）、Global Talent 背书与标准、家庭许可、Innovator 背书与标准、私人生活路线、安置计划、持续活动、SOC 与薪资（Skilled Worker）、ISL（Skilled Worker 主申请人）；
   - 模拟日之前七个税年以外的收入行（上一轮已做）。
3. **英国欠款留空的命名方案**（`storage.ts`）：已完成的方案读回后变成未完成、且该国结果页没有"补全提示"（英国、加拿大、新西兰、美国）时标为无效，卡片显示"需要修正"、不评估；载入不写本机草稿。比较页保存的未完成英国方案，只有按已完成也能通过校验时才预览。
4. **英国主申请人必答**（`uk-draft.ts`）：已完成的副申请人草稿必须有主申请人时间线与筛查、筛查已答，并且 `principalCompleted` 为 `true`（主申请人筛查答"是"提前结束时除外）；回读退到第 9 步时同时把 `principalCompleted` 改为 `false`。
5. **英国列表行内字段的类型**（`uk-draft.ts` 的 `rowChecks`）：
   - 日期字段只接受空串或合法日期，包括模拟日、出生日期与 `settled`；
   - 路线、身份、关系、违规类型必须是已知值；
   - SOC 必须是字符串，薪资与收入必须是有限数字；
   - 本人与主申请人两条时间线都查。
6. **拒收的本机草稿不被自动覆盖**：
   - `draftStorage` 对存储里有值却读不出的草稿返回 `rejected: true`，JSON 损坏或版本不符也这样处理，不再回退到内存里的旧草稿；
   - 通用问卷页（`questionnaire-shell.tsx`，覆盖加拿大、新西兰等）和英国问卷（`form-kit.tsx`）在这种情况下跳过首次自动保存，用户实际修改后才写入。
7. **德国、西班牙的旧格式迁移**：显式的 `completed: false` 保留原意，非布尔值拒收；没有这个字段的旧链接仍按已完成读。
8. **风险项**：命名方案逐条读取，版本坏的一条标为需要修正，其余照常显示；只有元数据（id、名称、时间）坏或整体不是数组时，才整表显示不可用。

**测试**
- 新增 `apps/web/test/review129-1.test.ts`，共 48 项，修代码前先跑确认全部失败：
  - 打开自己的分享后改回模拟日，隐藏收入仍在；
  - 条件显示字段的表驱动用例 24 项：隐藏时链接与引擎请求里都没有，显示时链接里有；
  - 欠款留空的方案不评估、不载入、本机草稿不变；
  - 主申请人筛查缺失或留空；
  - 行内字段类型错误 17 项，覆盖草稿与命名方案；
  - JSON 损坏不回退内存，拒收时返回 `rejected`；
  - 德国、西班牙旧格式显式未完成；
  - 一条方案版本坏不影响其他方案。
- 新增 e2e（`apps/e2e/tests/site.spec.ts`）：英国、加拿大、新西兰各一项，本机存一份被拒收的草稿后打开问卷页，确认原值未被改写。在修正前的构建上 3 项都失败。
- 现有英国分享用例改用 `expectRoundTrip`：解码器直接接受原始草稿（两条时间线的全部取值），分享往返得到 `activeUkAnswers` 的结果。家庭、保护、规则列用例的期望或夹具也相应调整：去掉旧 `protection` 答案，非副申请人不带主申请人，夹具补主申请人筛查与完成标记。

### 2. 怎么验证的

- 新回归先在修改前跑：48 项单测全部失败；3 项 e2e 在修正前的构建上全部失败。修改后全部通过。
- 完整验收（仓库根目录，日志用带任务号的文件名）：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build` 退出码 0，并确认日志里只有本 worktree 的路径。测试数：error-report 3、policy-data 67、engine 6174（1 跳过）、game 1616、web 1497，全部通过，英国平衡测试没有超时；`next build` 成功。
- e2e：`E2E_PORT=4490 npx playwright test tests/questionnaire.spec.ts tests/site.spec.ts --project=desktop --reporter=line` 共 10 项通过（含新增 3 项），退出码 0。之后删除了 `apps/e2e/test-results`，4490 端口已无监听。

### 3. 没做或没验证的

- 英国问卷里从不提问、只能经外部链接带入的字段（`englishFifteenYearException`、`sponsorshipCertificateDate`、`skilledWorkerSponsorshipException`、`earningsExemptHealth`、`criminalRecord`、`governmentDebt`）不算"按条件隐藏"，仍原样分享与评估。
- 被拒收的草稿只是跳过首次自动保存，没有另存备份键，也没有在页面上提示；用户一旦修改，新草稿会覆盖原值。
- 问卷页的这项行为只由 e2e 覆盖（单测环境没有 DOM）；开发模式下 React 严格模式会让 effect 执行两次，可能仍会写入，生产构建不受影响。

### 4. 发现与建议

- 英国问卷的条件显示规则现在分别写在步骤组件、`draftReducer` 与 `activeUkAnswers` 三处，可考虑由同一份描述生成，避免以后增加题目时漏掉。

## 审核修正（review129-2）

### 1. 做了什么

| PROGRESS | Commit | 要点 |
|---|---|---|
| 1585 | `Fix: review129-2 打开自己的分享不看步号，比较页跨身份日期恢复结果，已完成草稿需合法模拟日` | 下列 1–3 |
| 1586 | `Docs: 任务 129 报告补 review129-2 修正` | 本节、`PROGRESS.md` |

1. **打开自己的分享不看步号**（`page-result.ts`）：判断分享与本机草稿是否为同一份答卷时，只比可见答案，不比问卷所在步号和完成标记；主申请人编辑步 `principalStep` 也不再进入可见答案（`activeUkAnswers`），所以也不进分享。只点过"上一步"再打开自己的链接，不会改写本机草稿，隐藏收入仍在。
2. **比较页跨身份日期**（`uk-draft.ts`）：已完成的英国草稿如果**有**主申请人资料，仍要求主申请人筛查已答、`principalCompleted` 为 `true`（review129-1 的复现照常拒收）；如果完全**没有**主申请人资料（例如比较页把日期调回副申请人时期），不再拒收，由引擎按现有方式把主申请人条件给为待确认。比较页的预览和按已完成编码的分享链接都恢复与 main 一致：同一输入两列均为 `INSUFFICIENT_INFORMATION`。结构与类型检查不变。
3. **已完成草稿的模拟日**（`uk-draft.ts`）：已完成的英国草稿模拟日必须是合法日期，否则按无效草稿处理（不评估、不抛异常）；填写中的草稿仍允许空串。

**测试**：新增 `apps/web/test/review129-2.test.ts`，3 项，修改前先跑确认全部失败：
- 填收入 → 模拟日调早并生成链接 → 只退一步 → 打开链接 → 调回模拟日，原金额仍在；
- 时间线先副申请人后主申请人，比较日期调回副申请人时期：预览与分享都有两列结果，等于 main 的计算方式 `ukResult(runSimulation(...))`，状态固定为两列 `INSUFFICIENT_INFORMATION`；
- 模拟日为空串的已完成草稿，在本机、命名方案、分享三处都不评估。

### 2. 怎么验证的

- 新回归先在修改前跑：3 项全部失败；修改后通过，review129-1 的 48 项和十二国表驱动用例仍全部通过。
- 完整验收（仓库根目录，日志 `gate-129-review2.log`，只含本 worktree 的路径）：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build` 退出码 0。测试数：error-report 3、policy-data 67、engine 6174（1 跳过）、game 1616、web 1500，全部通过，英国平衡测试没有超时；`next build` 成功并重新导出了静态页面。
- e2e：`E2E_PORT=4490 npx playwright test tests/questionnaire.spec.ts tests/site.spec.ts --project=desktop --reporter=line` 共 10 项通过，退出码 0。之后删除了 `apps/e2e/test-results`，4490 端口已无监听。

### 3. 没做或没验证的

- 风险 2 按协调员决定不改：本机英国草稿已完成、但必答题留空时，读回会把这份草稿写回成未完成、第 1 步（主申请人的为第 9 步）。所有答案和其他存储键都保留，只有完成标记与步号被规范化，原始 JSON 因此改变。

### 4. 发现与建议

- 无新增。

## 审核修正（review129-3）

### 1. 做了什么

| PROGRESS | Commit | 要点 |
|---|---|---|
| 1587 | `Fix: review129-3 打开分享导入前把本机草稿自动备份为情景` | 导入前自动备份、提示文案、回归 |
| 1588 | `Docs: 任务 129 报告补 review129-3 修正` | 本节、`PROGRESS.md` |

**导入前自动备份（协调员的决定）**：打开分享链接并导入时替换当前草稿是既有设计。前三轮都是用"判断是不是同一份答卷"来避免丢失隐藏答案，但总有新变体（这次是自己生成、模拟日不同的比较链接）。所以改用一个不依赖判断的做法：导入前先保存原草稿，此前的草稿不再丢失。

- **做法**（共用导入路径 `apps/web/lib/page-result.ts`，十二国一致）：
  - 将要改写本机草稿、且本机已有草稿时，先把它原样（含隐藏答案）存进该国"本机保存的情景"里一个固定位置，然后照常导入；
  - 这个位置的 id 固定为 `before-share`，名称中文"打开分享前的草稿"、英文 "Draft before opening a link"（`scenarios.beforeShare`）；
  - 每次覆盖同一位置，不累积（`storage.ts` 的 `saveBeforeShare`）。
- **保留上一轮规则**：可见答案相同时不导入，也就不备份。
- **提示**：现有的"已载入分享的情景"提示后面加一句（`share.backedUp`，中英文），说明原草稿已另存，可在"本机保存的情景"里载入。
- **读回与上限**：备份位按情景的既有规则读回，无效的照样标"需要修正"。情景列表本来没有数量上限，所以不涉及名额。情景存储读不出（列表损坏）时不备份、照常导入，页面也不显示这句提示。
- **各国生效情况**：十二国都有情景存储，备份逻辑对十二国相同。但除英国外的十一国都设了 `scenarioLinks`，打开分享时只要本机已有草稿就不导入（原有设计），所以实际只有英国会触发备份。

**建议**：新西兰表驱动用例加入"同居月数为字符串 `"18"`"（`resident.travel.genuineCohabitationMonths`）；现有校验已拒收，加上后直接通过。

**测试**：新增 `apps/web/test/review129-3.test.ts`，共 4 项，其中前 3 项在修改前全部失败：
- 审核的复现：填 2025–26 税年收入 → 比较页把模拟日调早一年 → 打开该链接。本机草稿被链接内容替换，备份位是原草稿（含原金额），名称正确，用户自己的情景仍在；从备份载入后金额还在；
- 打开别人的链接，原草稿进了备份位；
- 连续打开两个不同链接，只有一个备份位，里面是第二次导入前的草稿；
- 本机没有草稿、或打开与本机相同的链接时，不产生备份。

### 2. 怎么验证的

- 新增 4 项中有 3 项在修改前失败（"没有本机草稿或链接相同"那一项本就成立）；修改后全部通过。前两轮的回归和十二国表驱动用例都仍通过。
- 完整验收（仓库根目录，日志 `gate-129-review3.log`，只含本 worktree 的路径）：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build` 退出码 0。测试数：error-report 3、policy-data 67、engine 6174（1 跳过）、game 1616、web 1505，全部通过，英国平衡测试没有超时；`next build` 生成了 84 个静态页面。
- e2e：`E2E_PORT=4490 npx playwright test tests/questionnaire.spec.ts tests/site.spec.ts --project=desktop --reporter=line` 共 10 项通过，退出码 0。之后删除了 `apps/e2e/test-results`，4490 端口已无监听。

### 3. 没做或没验证的

- 风险 1 按协调员决定不改：在副申请人时期开始填主申请人资料但没填完，之后切到主申请人时期完成问卷，再在比较页把日期调回副申请人时期。这时残留的主申请人资料会触发必答检查，两列结果和分享按钮都不显示。完全没有主申请人资料的情形已在 review129-2 修好。
- 风险 2 按协调员决定不改：先清空末步的模拟日，再退回筛查并把犯罪问题答"是"，问卷会写入一份模拟日为空的已完成草稿。结果页按无效草稿处理，只显示通用空状态，看不到犯罪筛查提示。
- 提示文案只由单测和类型检查覆盖，没有在浏览器里截图核对排版。

### 4. 发现与建议

- 无新增。

## 审核修正（review129-4）

### 1. 做了什么

| PROGRESS | Commit | 要点 |
|---|---|---|
| 1589 | `Fix: review129-4 备份位按原进度载入，同页导入后刷新情景列表，备份失败不导入` | 下列 1–3 |
| 1591 | `Docs: 任务 129 报告补 review129-4 修正` | 本节、`PROGRESS.md`（1590 已占用，跳过） |

1. **备份位按原进度载入**（`storage.ts`）：`before-share` 备份位读回时不按"结果用"重算完成标记（`restoreStoredDraft(…, false)`），载入时原样写回本机草稿，完成标记和步号都保留，不补成已完成，也不触发评估。未完成的备份，卡片上的"载入"直接进入问卷（`saved-scenarios.tsx`），停在原来那一步；已完成的备份照旧回到结果页。普通命名情景的载入行为不变。
2. **同页导入后刷新情景列表**（`saved-scenarios.tsx`、`result-page.tsx`）：情景列表新增 `refreshKey`，结果页把当前页面状态传进去；每次读取结果（包括同页 `hashchange` 导入）后列表都重读，显示和载入的都是最新一次备份。
3. **备份失败不导入**（`page-result.ts`）：备份写不进去时（存储配额错误，或情景列表本身读不出），不导入、不改写本机草稿，按"本机已有草稿时只显示分享结果"处理，不显示"已另存"提示。
   - 补充（PROGRESS 1592）：没有导入时，页面不再显示"已载入分享的情景"，改为新加的中英文提示"正在查看分享的情景，本机草稿未改动。"（`share.viewing`）。十二国的不导入路径共用这句：其他十一国本机已有草稿时，原先也显示"已载入"。页面状态新增 `kept`；同页刷新（`refresh`）时保留原提示。
   - 验证：`pnpm lint`、`pnpm typecheck` 退出码 0；web 包 `pnpm test` 67 个文件 1511 项全部通过。按协调员安排，这次没有重跑完整验收与 e2e。
   - 测试：review129-4 的两条备份失败用例改为断言页面上显示的就是这句提示；西班牙"本机已有草稿时打开分享"、日本"载入旧方案后打开分享"两条用例也相应断言 `kept`。

**各入口的备份与载入**（只有英国会导入；其他十一国本机已有草稿时不导入，也就不备份）

| 入口 | 本机已有不同的草稿时 | 备份位 | 载入备份 |
|---|---|---|---|
| 首次打开分享 | 先备份再导入，提示已另存 | 新建 | 恢复原草稿（含隐藏答案、步号、完成标记） |
| 同一结果页 `hashchange` 打开另一条分享 | 先备份再导入，列表立即重读 | 覆盖为这次导入前的草稿 | 恢复这次导入前的草稿 |
| 从比较页打开比较链接 | 与首次打开相同（链接按已完成编码） | 新建或覆盖 | 恢复原草稿 |
| 备份位已有内容时再次导入 | 先备份再导入 | 原位置覆盖，不累积 | 恢复最近一次导入前的草稿 |
| 情景列表本身损坏或写入失败 | 不导入，只显示分享结果，不提示 | 不写，原值不动 | 不适用 |
| 可见答案与本机草稿相同 | 不导入 | 不写 | 不适用 |
| 本机没有草稿 | 直接导入 | 不写 | 不适用 |

**测试**：新增 `apps/web/test/review129-4.test.tsx`，共 6 项。测试里用一个小的 hook 运行器渲染结果页和情景列表组件，从页面上点"载入"，而不是直接读存储。修改前跑，以下 4 项失败：
- 只答了部分筛查题的草稿 → 打开分享 → 载入备份 → 当前草稿与原草稿一致（含步号、未完成标记）；
- 筛查题已答完、停在签证经历页的草稿 → 同上，并且没有运行评估，问卷重开后停在原步；
- 同一结果页连续打开两条分享，列表里只有一张备份卡片，载入后恢复的是第二次导入前的草稿；
- 情景键写入时报配额错误：不导入、本机草稿不变、没有提示。

另加 2 项，修改前后都通过：
- 情景列表损坏时不导入，原值不动；
- 已完成的备份载入后回到结果页并显示结果。

### 2. 怎么验证的

- 新增 6 项中有 4 项在修改前失败，修改后 6 项全部通过；前几轮的回归和十二国表驱动用例仍全部通过。
- 完整验收（仓库根目录，日志 `gate-129-review4.log`，只含本 worktree 的路径）：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build` 退出码 0。测试数：error-report 3、policy-data 67、engine 6174（1 跳过）、game 1616、web 1511，全部通过，英国平衡测试没有超时；`next build` 生成了 84 个静态页面。
- e2e：`E2E_PORT=4490 npx playwright test tests/questionnaire.spec.ts tests/site.spec.ts --project=desktop --reporter=line` 共 10 项通过，退出码 0。之后删除了 `apps/e2e/test-results`，4490 端口已无监听。

### 3. 没做或没验证的

- （已在 1592 补上：不导入时显示"正在查看分享的情景，本机草稿未改动。"）
- "载入"入口只在组件层面测试，没有在浏览器里点击验证；未完成的备份进入问卷这一跳转也没有 e2e 覆盖。

### 4. 发现与建议

- 无新增。

## 审核修正（review129-5）

### 1. 做了什么

| PROGRESS | Commit | 要点 |
|---|---|---|
| 1593 | `Fix: review129-5 未完成的备份不预览，草稿写入失败或本机草稿损坏时不导入` | 下列 1–3 |
| 1594 | `Docs: 任务 129 报告补 review129-5 修正` | 本节、`PROGRESS.md` |

1. **未完成的备份不预览**（`saved-scenarios.tsx`）：未完成的 `before-share` 卡片不再做结果预览，也不调用引擎。卡片显示"尚未填完，载入后回到原来的步骤继续填写。"，按钮为"继续填写"（中英文），点击后回到问卷原来那一步；已完成的备份照旧预览并"载入"。
2. **草稿写入失败不算导入**（`page-result.ts`）：导入时检查 `draftStorage` 返回的写入状态，草稿键没写进去就不算导入，页面显示"正在查看分享的情景，本机草稿未改动"，不显示"已另存"。这时已写成功的备份位**保留不撤销**（取最简单的做法），它就是当前本机草稿的一份副本，载入它等于原样恢复。
3. **本机草稿读回为 `rejected` 时不导入**（`page-result.ts`）：本机草稿损坏（无效 JSON、版本不符或校验不通过）时视为"本机有草稿"，不导入、不改写、不备份，显示同一句"正在查看"。这与 review129-1 第 6 条"拒收的草稿在用户修改前不被覆盖"同一口径。

**打开分享这条路径上会写存储的地方**

| 写入 | 何时 | 是否检查结果 | 失败时 |
|---|---|---|---|
| 草稿键：读本机草稿时写回读取中的修正（`draftStorage` 读） | 英国导入前读本机草稿，读出的内容需修正时 | 不影响判断 | 读出的草稿照样使用，后续流程不变 |
| 情景键：读情景列表时写回规范化（`readScenarios`，在备份前调用） | 备份前 | 是 | 读不出或写回失败：不备份、不导入，提示"正在查看" |
| 情景键：写入备份位（`saveBeforeShare`） | 将替换本机已有的不同草稿时 | 是 | 不导入，原草稿不动，提示"正在查看" |
| 草稿键：写入分享草稿（`draftStorage(country, draft)`） | 备份成功，或本机没有草稿时 | 是（本轮新增） | 不算导入，提示"正在查看"，原草稿不动；已写成功的备份位保留 |
| 结果缓存（`rememberResult`） | 评估后 | 不写存储 | 无 |

草稿键写入失败时，内存里的草稿已经换成分享内容；本机存储可读时后续读取以本机存储为准，只有存储完全不可用时才会用到内存里这份。

**补进 review129-4 的入口表**

| 入口 | 本机草稿状态 | 结果 |
|---|---|---|
| 打开分享 | 读回为 `rejected`（损坏） | 不导入、不备份、不改写，提示"正在查看" |
| 打开分享 | 有不同草稿，备份成功，但草稿键写入失败 | 不导入，提示"正在查看"，备份位保留一份原草稿 |
| 备份卡片 | 备份为未完成 | 不预览，"继续填写"回到原步 |

**测试**：`apps/web/test/review129-4.test.tsx` 改名为 `share-backup.test.tsx`，承载本轮与上轮的组件层面用例。
- 未完成备份的两条用例：从打开分享之前就监测引擎调用，断言首次渲染只评估分享的答卷（调用 1 次）、卡片按钮为"继续填写"；点击后恢复原步号与完成标记，引擎不再被调用。
- 新增"只有草稿键写入失败"一条：页面提示"正在查看"，本机草稿原值不变。
- 新增"本机草稿为无效 JSON 时打开有效分享"一条：原值不变，不备份，提示"正在查看"。
- 修改前，未完成备份的 2 条与新增的 2 条共 4 项失败；修改后全部通过。

### 2. 怎么验证的

- 完整验收（仓库根目录，日志 `gate-129-review5.log`，只含本 worktree 的路径）：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build` 退出码 0。测试数：error-report 3、policy-data 67、engine 6174（1 跳过）、game 1616、web 1513，全部通过，英国平衡测试没有超时；`next build` 生成了 84 个静态页面。
- e2e：`E2E_PORT=4490 npx playwright test tests/questionnaire.spec.ts tests/site.spec.ts --project=desktop --reporter=line` 共 10 项通过，退出码 0。之后删除了 `apps/e2e/test-results`，4490 端口已无监听。

### 3. 没做或没验证的

- 草稿键写入失败时多出的备份位不撤销，会留在情景列表里，内容与当前本机草稿相同。
- 新的卡片文案和按钮没有在浏览器里截图核对。

### 4. 发现与建议

- 无新增。

## 合入 main（美国、西班牙、德国）

- **冲突**：只有 `apps/web/test/{germany,spain-links,united-states}.test.tsx` 三个文件。三处都是两边各在文件末尾追加了用例：本分支是 `storedReadbackCases` 表驱动用例，main 是任务 140、142、147 的新规则用例。解法是两边都保留，本分支的块在前、main 的块在后，不取舍任何一边的内容。
- **美国用例的预期调整**：main 的 review147-2 #1 用例原本断言"本机异常草稿读回为新草稿"。本分支的共用回读会先拒收这份草稿，所以改为断言 `draftStorage` 返回 `rejected`、存储原值保留（问卷修改前不覆盖）。同一用例里的其他断言照旧：结果页不评估、问卷不读入、分享不出结果。main 新增的美国 `restoreStoredDraft`（会清除已隐藏的入境暂停答案）在共用校验之后照常执行。
- **新字段核对**：三国新增的问卷字段都写在各自的字段表里，所以都经过 `decodeDraft` 的类型与取值检查，也都经过 `activeAnswers` 的显隐过滤，没有绕过共用回读校验。逐项加了断言：
  - 德国 `naturalisationBar.kind` 为未知值时，本机、情景、分享三处都拒收（加进表驱动用例）；
  - 德国许可行 `internationalProtection` 在非保护许可上不进分享；
  - 西班牙许可行 `temporaryProtection` 为字符串时拒收（加进表驱动用例）；
  - 美国 `entrySuspensionException` 为未知值时拒收，main 的用例已覆盖。
- **e2e 期望调整**（单独一个提交，PROGRESS 1596）：`apps/e2e/tests/germany.spec.ts` 里接收方本机已有自己的草稿，链接不替换它。自 1592 起这种情况显示"正在查看分享的情景，本机草稿未改动"，所以期望从 `share.loaded` 改为 `share.viewing`。其他国家的 e2e 接收方都没有本机草稿，链接会照常导入，仍显示 `share.loaded`。
- **验证**：
  - 完整验收（日志 `gate-129-merge.log`，只含本 worktree 的路径）：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build` 退出码 0。测试数：error-report 3、policy-data 67、engine 6271（1 跳过）、game 1617、web 1542，全部通过；`next build` 生成了 84 个静态页面。
  - e2e：`questionnaire`、`site`、`germany`、`spain`、`united-states` 五个 spec 在端口 4490 共 16 项通过。第一次跑时德国 1 项因上述期望失败，改后单独重跑与五个 spec 合跑都通过。之后删除了 `test-results`，4490 端口已无监听。

## 合入 main（葡萄牙、游戏外壳）

- **合并情况**：`git merge main`（main 为 `76c00e58`）自动完成，没有冲突，所以不需要协调员的行合并脚本。唯一要处理的是 `PROGRESS.md`：合并后有 3 行（1573、1574、1590）在两侧位置不同而各出现了一次，删去重复的那一份。合并提交的说明改为 `Merge: 合入 main`。
- **葡萄牙新字段**：家庭团聚住房、缴费凭证日期、无国籍认定依据、续签的家庭条件等新字段都写在葡萄牙的字段表里，经过 `decodePortugalDraft` 的取值检查，也经过 `activePortugalAnswers` 的显隐过滤（main 已有用例断言隐藏的认定依据不进有效答案）。新加一条断言：认定依据为未知值时，`decodeDraft`、v1 分享、本机读回都拒收（`rejected`）。
- **游戏存档**：#9 改的是 `apps/web/app/game-shell/` 的存档读回（日期不可用的处理、旧档读回），本任务没有改这部分。游戏外壳打开结果页用的分享链接仍经过同一个 `decodeDraft`，两者不重复，也不互相绕过。
- **审核建议补的两条断言**（`share-backup.test.tsx`）：
  - "继续填写"的链接目标固定为问卷页；
  - 草稿键写入失败后，备份位仍在，内容就是原草稿。
- **合并后的语义冲突**：main 新增的 `apps/web/test/game-drafts.test.ts` 断言"游戏草稿经分享原样读回"。英国游戏时间线里有当前（还没显示的）税年收入，本任务的分享会剔除它，所以这条期望改为 `module.activeAnswers?.(draft) ?? draft`；其他十一国的可见答案与草稿相同，结果不变。（与本节两条新断言同一提交，PROGRESS 1598。）
- **验证**：
  - 完整验收（日志 `gate-129-merge2.log`，只含本 worktree 的路径）：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build` 退出码 0。测试数：error-report 3、policy-data 67、engine 6275（1 跳过）、game 1632、web 1589，全部通过；`next build` 生成了 84 个静态页面。
  - e2e（日志 `e2e-129-merge2.log`，端口 4490）：`questionnaire`、`site`、`portugal`、`game`、`life`，另加 `portugal-game`、`germany-game` 两国游戏，共 43 项通过，退出码 0。之后删除了 `test-results`，4490 端口已无监听。

第六轮通过。
