# 任务 219：SRC-082 定位与新西兰积极投资者提示

任务 216 刷新来源快照后，报告"发现与建议"第 4、5 条留下两处小修正。一是 SRC-082 USCIS "Forms Available to File Online" 页（快照 `2026-12-07-us-forms-file-online.html`）把 N-400 所在的小节 "Fill Out Form Online" 改名为 "Fill Out and File a Form Online Using a Guided Workflow"，"Upload Completed PDF Online" 小节不变。二是 SRC-244 新西兰 Active Investor Plus：BN6（快照 `2026-11-24-nz-opmanual-78333.html`，Effective 24/11/2026）新增一句，提名的资金或资产须真实打算变现、经银行系统转入（BN8.10）并投向 BN7.10 的认可投资；BN7.10（快照 `2026-12-07-nz-opmanual-89938.html`）新增一句，管理基金投向 Build-to-Rent 住房开发项目、而主申请人或申请所含任何人的家人或亲属住在其中时，对该申请不算认可投资（Note 列出家人或亲属的范围：partners、parents、children、grandparents、grandchildren、uncles、aunts、nephews、nieces、adult siblings）。本任务只改定位文字与两条检查的中英文提示，不改判断逻辑。

## 1. 做了什么

- `bd51f813` Fix: SRC-082 定位改为 USCIS 新小节名，新西兰积极投资者提示补 BN6 与 BN7.10 新增要求（含两份快照指纹与 PROGRESS 3156）
- `f9c5543a` Docs: 任务 219 报告（PROGRESS 3157）
- `857ddb80` Fix: 新西兰 Build-to-Rent 提示措辞，报告与 PROGRESS 文件列表改正（review219-1，PROGRESS 3158）
- `edf0a149` Docs: 报告的测试描述与提交列表改正（review219-2，PROGRESS 3159）：见第 6 节；review219-3 通过，只建议把这里的节号改为第 6 节，已改

改动内容：

- `packages/policy-data/src/parameters/united-states-2026-11.ts`：`unitedStatesFullSources.onlineFiling` 的 SRC-082 定位由 "Fill Out Form Online (N-400)" 改为 "Fill Out and File a Form Online Using a Guided Workflow (N-400)"；"Forms Available to File Online"、"Upload Completed PDF Online (I-485, I-751)" 与网址不变。
- `packages/engine/src/new-zealand-family.ts`：
  - NZ-P9-1（投资金额及合规资产）：中英文提示在第一句（档位、资金、获认可标的、慈善捐赠上限）之后、"该签证无年龄或英语门槛"之前补一句 Build-to-Rent 排除：
    - 中文："管理基金若投向 Build-to-Rent 住房开发项目，而主申请人本人，或同一申请中任何人的家人或亲属住在该项目里，就该申请而言不算认可投资（BN7.10）。"
    - 英文："A managed fund investing in a Build-to-Rent housing development is not an acceptable investment for an application if the principal applicant, or the family or relatives of anyone included in it, resides in the development (BN7.10)."
  - NZ-P9-1-FUNDS（资金来源、转移与商业品格）：中英文提示在第一句之后、"跨境来源与估值未经审验时需复核"之前补一句：
    - 中文："提名的资金或资产须真实打算变现、经银行系统转入（BN8.10）并投向 BN7.10 的认可投资（BN6）。"
    - 英文："Nominated funds or assets must be genuinely intended to be liquidated, transferred through the banking system (BN8.10) and invested in acceptable investments under BN7.10 (BN6)."
  - 新句放在各自第一句之后，使要求类句子连在一起，原有的结尾句（无年龄或英语门槛、需复核）仍在最后。判断逻辑、`ref` 定位（NZ-P9-1 仍为 `BN3(a),(c), BN7.1; BN7.10`，NZ-P9-1-FUNDS 仍为 `BN6, BN6.5, BM1–2`，已含所引条文）与待定细节 PD-228 都不变。
- `packages/engine/test/new-zealand-family.test.ts`：BN Active Investor Plus 一组新增一个测试，断言两条检查（NZ-P9-1、NZ-P9-1-FUNDS）的中文（默认语言）与英文（`locale: 'en'`）提示都含新增句子的整句。
- 快照：`apps/web/test/__snapshots__/source-page-links.test.ts.snap` 与 `apps/web/test/__snapshots__/united-states.test.tsx.snap` 由统筹重算，只有美国结果与来源链接的指纹随定位文字变化。
- 美国定位文字没有测试或快照直接断言文字本身（仓库内检索旧文字 "Fill Out Form Online"，除本次改动外只在 `docs/SOURCES.md` 记录改名的备注与任务 86、216 报告里出现），不需要改断言。

## 2. 怎么验证的

统筹运行门禁与基线重算，结果见下。

实现时在本 worktree 根目录跑的定向检查：

- `pnpm --filter @uk-immigration/engine exec vitest run test/new-zealand-family.test.ts`：1 个文件、92 个测试全部通过（含新增 1 个）；另用 `-t "Build-to-Rent"` 单独运行新测试，通过。新增断言的片段在改动前的源码里不存在（`git show HEAD:packages/engine/src/new-zealand-family.ts` 检索为 0 处），改动前该测试会失败。
- `pnpm --filter @uk-immigration/engine typecheck`（`tsc --noEmit`）：退出码 0。
- `pnpm --filter @uk-immigration/engine exec eslint src/new-zealand-family.ts test/new-zealand-family.test.ts`：退出码 0。
- `npx prettier --check` 改动的三个代码文件：通过。
- 英文提示两行只含 ASCII 字符（无全角标点）。
- 对照本地快照核对原文：`2026-12-07-us-forms-file-online.html` 的小节名与 N-400 所在小节；`2026-11-24-nz-opmanual-78333.html` BN6 新增句；`2026-12-07-nz-opmanual-89938.html` BN7.10 新增句与亲属范围 Note。

统筹结果：
- `pnpm baselines:update`：更新 `apps/web/test/__snapshots__/source-page-links.test.ts.snap` 与 `apps/web/test/__snapshots__/united-states.test.tsx.snap`，差异只是美国结果与来源链接的指纹（SRC-082 定位文字变化所致）；新西兰快照没有变化（现有用例不含积极投资者路径）。重算时 `japan-task172-compat` 有一例因机器负载超时（5 秒），与本任务无关，之后的完整门禁通过。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && VITEST_MAX_WORKERS=4 pnpm test && pnpm --filter web build`：退出码 0（engine 7,922 项通过、1 项跳过，game 1,633，web 5,253，policy-data 74）。

## 3. 没做或没验证的

- 判断逻辑未改：两条检查仍由用户确认认可投资（`qualifyingInvestments`）与资金来源（`cleanFundsAndTransfer`），提示只写出新增要求；Build-to-Rent 自住与"真实打算变现"不单独设问，不影响结论。
- BN7.10 里 Invest NZ 由"撤销"（may revoke）改为"暂停或撤销"（may suspend or revoke）认可资格（并增"存在不再符合标准的重大风险"情形），未建模。
- SRC-245 BD2.25 新增"BD2.25(a)(i) 的自雇按 BD9.60 定义"，未建模（三年经验要求未变）。
- 没有在本地跑 e2e（只改结果说明与来源定位文字，不改交互）；CI 的 e2e 照常运行。
- 没有在浏览器里做视觉验收（只改结果说明文字与来源定位文字，不改版面）。

## 4. 发现与建议

- `docs/SOURCES.md` SRC-244 的 2026-12-11 备注写"NZ-P9-1 与 NZ-P9-1-FUNDS 由用户确认认可投资与资金来源，未枚举这些情形"。本任务后判断仍未枚举，但两条提示已写出 Build-to-Rent 排除与 BN6 新增要求；如需要，可在下次改 SOURCES.md 时补一句"提示已写出（任务 219）"。本任务按约定未改 SOURCES.md。
- `docs/tasks/reports/86-us-rules.md` 的渠道表仍写旧小节名 "Fill Out Form Online"，属历史报告，未改。

## 5. 审核修正（review219-1，agy Gemini）

- 问题 1–3（报告与 PROGRESS 的一致性）：第 1 节提交列表改正并列出两份快照文件；第 3 节删去与统筹结果矛盾的"没有跑全量测试与基线重算"一句，只保留确实未做的本地 e2e；PROGRESS 3156 的涉及文件补上两份快照。
- 建议 1：中文改为"而主申请人本人，或同一申请中任何人的家人或亲属住在该项目里"，避免误读为"主申请人的家人"；英文 "lives in" 改为与手册一致的 "resides in"。条文引用保持 BN7.10、BN6：快照可见文字里不带列表编号，无法逐字核对到 BN7.10.10(f)、BN6(e) 这一级。
- 建议 2：英文 NZ-P9-1 的断言改为整句。
- 第 1 轮修正后重跑：`pnpm --filter @uk-immigration/engine exec vitest run test/new-zealand-family.test.ts`（92 个测试通过）、`pnpm --filter @uk-immigration/engine typecheck`（退出码 0）、Prettier 检查通过；措辞改动不涉及任何快照（仓库快照里没有这两条提示）。

## 6. 审核修正（review219-2，agy Gemini）

- 问题 1：第 1 节对测试的描述改为"两条检查的中英文提示都断言整句"，与测试及第 5 节一致。
- 建议 1：第 1 节补上 review219-1 的提交号与 PROGRESS 编号；第 5 节补第 1 轮修正后的重跑结果。
