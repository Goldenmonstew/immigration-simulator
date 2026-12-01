# 任务 158：加拿大——审核中记下的两条跟进项

实现者：Claude Opus 5.5（子 agent）。输入：任务 148 报告第 4 节"发现与建议"的前两条。两条都先回官方原文核对，确有其事后再改。本节记录原实现，审核后的口径见文末。

## 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| 2160 | `Docs: 登记 SRC-660 MIFI 程序指南与 PD-530（任务 158）` | 新登记 SRC-660（MIFI《Guide des procédures d’immigration》第 3 章 3.10 节 PSTQ，2026-10-21 版）及登记备注、PD-530；`apps/web/lib/sources.ts` 加地址。 |
| 2161 | `Feat: 魁省法语中学文凭等级参数（任务 158）` | `quebecSelection.diplomaFrenchLevel` 9、`diplomaLevelFrom` 2025-08-14，来源 SRC-660。 |
| 2162 | `Fix: 配偶与伴侣担保检查 IRPR s.117(9)(d) 排除情形（任务 158）` | 事项 1。 |
| 2163 | `Test: 伴侣先前申请一题的回读用例去掉未用变量（任务 158）` | 2162 的网页用例里一个未用的解构变量（ESLint）。 |
| 2164 | `Fix: 魁省认可的法语中学文凭按 9 级判定、不再要求分数（任务 158）` | 事项 2。 |
| 2165 | `Fix: 政策页的魁省法语条件列出 PD-530（任务 158）` | CA-R64 的待定细节总列 PD-530，政策页随之列出。 |
| 2166 | `Docs: 任务 158 报告` | 本报告。 |

### 事项 1：CA-R73 没有检查配偶、伴侣是否属于 R117(9)(d)／R125(1)(d) 的排除情形——确有其事

- 原文（`policy-sources/2026-11-29-ca-irpr.xml`，SRC-261b，任务 148 已登记）：IRPR s.117(9) 引语为 "A foreign national shall not be considered a member of the family class by virtue of their relationship to a sponsor if"，(d) 款不限关系类别；s.125(1) 引语为 "A foreign national shall not be considered a member of the spouse or common-law partner in Canada class by virtue of their relationship to the sponsor if"，(d) 款与 s.117(9)(d) 同句。所以家庭类的配偶、同居伴侣、婚姻性伴侣与 SCLPC 类的配偶、同居伴侣同样适用这项排除，不只是子女。SRC-570（`policy-sources/2026-11-29-ca-family-r117-public-policy.html`）"Eligibility" 也把配偶、同居伴侣、婚姻性伴侣列为公共政策的适用对象。
- 规则改动：CA-R73 在伴侣类关系下多要求一项 `family.partnerPriorExamOrExceptionConfirmed`（答"是"表示不受这项排除）；关系为子女时 CA-R73 仍按"此分支免除此项"处理。标题改为"伴侣关系、年龄、真实性及先前检查"。法条早已生效，没有生效日分界；公共政策的时间条件与 CA-R74 一样只写在说明里，判定由用户的回答决定。
- 文字：CA-R74 说明里从"按 IRPR s.117(9)(d)（家庭类）……"起的排除条件、例外与 SRC-570 过渡说明（中英文）原样抽成共用的一段，CA-R73、CA-R74 都接这一段，所以两处与任务 148 报告"审核修正（review148-4）"对照表（已按 review148-5 修正）的结果说明一栏逐句相同，没有重新概括。CA-R73 来源加上 SRC-570 的两条定位（与 CA-R74 相同）。新题面照搬 CA-R74 已有题面，只把"该子女"换成"该配偶或伴侣"："担保人从未申请过永久居民身份（例如出生即为加拿大公民）；或担保人当年申请永久居民时，该配偶或伴侣随行、已作为不随行家庭成员接受检查或当时还不是其家庭成员；或例外已确认"（英文同理）。SRC-570 登记备注本来就是按被担保人写的，不用改。
- 问卷：新字段写进加拿大字段表"关系"一节，带 `shownWhen`：只在关系为配偶、同居伴侣或婚姻性伴侣时显示；关系为子女或未答时隐藏，不评估也不进分享（任务 129 的共用回读）。非布尔值整份草稿拒收。
- 旧草稿与旧分享链接：没有这一答项，回读后保持未答，伴侣类的 CA-R73 由原来的结论变为 `UNKNOWN`，等用户补答。没有做默认值转换：旧问卷从没问过这一项，不能替用户答"是"。
- 游戏：加拿大游戏的角色不走家庭担保（`packages/game/src/packs/ca/` 与 `apps/web/app/canada/game/` 没有 `family` 答案），不用改。
- 测试：`canada-family-full.test.ts` "task 158: R73 %s partner prior-application answer %s → %s"（配偶 是／否／未答 → MET／NOT_MET／UNKNOWN，同居伴侣 否 → NOT_MET，子女 → 仍免除）、"task 158: R73 and R74 share the R117(9)(d) wording"（中英文 CA-R73 说明包含 CA-R74 的整段排除说明，含对照表的过渡句，引用 SRC-570，题面中英文原句）；`apps/web/test/canada.test.tsx` "family partner prior-application question round-trips; older drafts await it; hidden for a child"。

### 事项 2：魁省法语证明选"认可的法语学历"时仍要求 Échelle 分数——确有其事

- 原文：
  - MIFI 网站英文页（SRC-273j）与法文页（SRC-278h，快照均为 2026-11-29）只列出认可的中学文凭（法国教育部颁发的普通、职业与技术 baccalauréat，比利时法语区政府颁发的 CESS，瑞士法语区学校的 certificat de maturité）；法文页写明这些文凭 "acceptés par le Ministère pour la connaissance du français oral et écrit"。两页都没有写这类文凭对应的等级，与 2026-11-23 旧快照相比这一节没有变化。分数对照表 PDF（Version du 29 novembre 2024）只列考试与 DELF／DALF，没有中学文凭。
  - 新取得的 MIFI 程序指南 PSTQ 一节（SRC-660，2026-10-21 版）§6.5.6 "Documents exigés pour la connaissance du français" p40–41："L’un des diplômes d’études secondaires réalisées entièrement en français acceptés par le Ministère. Ces diplômes correspondent à un niveau 9 à l’oral et à l’écrit"。这一条没有写年限（两年期限只写在考试与法语评估文凭一条）。指南序言说明它是解释性指引，与法律、条例冲突时以法律、条例为准；PSTQ 条例（SRC-278e）只规定所需等级，没有规定证明方式。
  - 指南的"Mise à jour de la section"（p5–6）最早一条为 2025-08-14，其后 2025-10-24 至 2026-10-21 各条都没有改动这一句。
- 规则改动（CA-R64）：证明类型为认可的中学文凭时，按 9 级与所需等级比较（高技能口语 7、书面 5，中级口语 5，随行伴侣口语 4，都不超过 9），不看分数、不设年限，撤销仍判不满足；主申请人与随行伴侣都适用（指南这一节不分主申请人、伴侣，原代码对伴侣也接受这一证明类型）。递交日（未递交时为模拟日）早于 2025-08-14 的，所依据的指南版本没有取得，为 `UNKNOWN`（PD-530）。CA-R64 说明（中英文）补一句文凭清单与 9 级口径，来源加 SRC-660 §6.5.6；待定细节总列 PD-530（与 PD-253 一样），政策页随之列出。
- 问卷：证明类型为中学文凭时，四项分数题用 `shownWhen` 隐藏，不评估也不进分享；选项题面改为列出三种文凭。旧本地草稿仍保留曾填写的隐藏分数。评估、生成分享链接及回读旧分享链接时会过滤这些分数，保留证明类型，结论按适用日期重新得出（原来分数低于要求的会由不满足变为满足——这正是本次要纠正的情形）。
- 对比页：本人法语证明为中学文凭时，不给"魁北克本人法语：四项等级"输入框，改为说明（新键 `ca.whatif.qcFrenchDiploma`），做法与任务 148 的职业公会文件一致。
- 游戏：加拿大游戏不走 PSTQ，不用改。
- 测试：`canada-quebec-full.test.ts` "task 158: an accepted French secondary diploma counts as level 9 without scores"（不填分数为满足、填低分仍满足、撤销为不满足、伴侣口语 3 分仍满足、2025-08-13 递交为 `UNKNOWN` 并列 PD-530、2025-08-14 递交为满足、说明与来源）；原用例里两处用"学历"类型测分数门槛的断言改为"认可的考试"类型（门槛本身未变）。`apps/web/test/canada.test.tsx` "Québec French diploma hides the score questions; older drafts with scores read back without them"（回读、隐藏分数、旧草稿剔除分数后为满足、改回考试类型后分数题重新显示、对比页说明、政策页列 PD-530 与 SRC-660）。

### 新快照（私有快照库，待 Fable 推送）

- `policy-sources/2026-11-29-ca-quebec-gpi-pstq.pdf`（SRC-660，sha256 `45efb0cca5e949088e2bde6dd1e3d3b9321bd292306ca0d5e65a7eef0d7f0dd2`）。

## 2. 怎么验证的

统筹确认原轮验收 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码为 0。本轮复验见文末。

## 3. 没做或没验证的

- 没有在浏览器里截图检查新增的伴侣题与魁省法语分数题的显示、隐藏，留给视觉验收。
- 2025-08-14 之前的 MIFI 程序指南版本没有取得（官方地址只提供现行版本），这之前递交的中学文凭为 `UNKNOWN`（PD-530）。
- 没有改职业公会文件下的分数题显示（任务 148 只在对比页处理过，问卷里仍显示分数题，但不参与判定），不在本次范围。

## 4. 发现与建议（范围外，不实现）

- SRC-660 §6.5.6 列出的 Stream 3 职业公会文件比网站（SRC-273j、SRC-278h）多一种："Attestation de satisfaction aux exigences linguistiques délivrée par un ordre professionnel"（两年内）；网站对 OQLF 证明要求"由职业公会或 OACIQ 规定"，指南没有写 OACIQ；指南还写明职业公会文件视为口语 7 级、书面 5 级。网站与指南不一致之处建议另开任务核对，必要时登记 PD。
- 指南另写：同时交考试成绩与中学文凭的以考试成绩为准，交了多份的以最近的为准。问卷每人只选一种证明类型，没有建模这两条。
- 证明类型为中学文凭或职业公会文件时，问卷仍显示"考试日期"一题（只对考试类型有用）；职业公会文件下也仍显示四项分数题。可以一并按证明类型隐藏。
- IRPR s.117(11)(b)（被担保人当时是担保人的配偶、分居且未受检时，s.117(10) 的例外不适用）专门针对配偶；CA-R73 题面的"例外已确认"已涵盖，但说明沿用对照表原句，没有单独写出。如需要，可在对照表加一行后再改三处文字。

## 审核修正（review158-1）

### 1. 做了什么（建议的 commit）

- **`Fix: 修正加拿大伴侣担保的排除题面与例外说明（review158-1）`**。CA-R73 按 IRPR s.1(3)、s.117(9)(d)–(11) 与 s.125(1)(d)–(3) 修正题面和法规链接。CA-R73／CA-R74 共用说明写清官员的免检认定和恢复排除的两种情况。按 SRC-570 的 “Transitional cases” 第 2 段与 “Cases where the public policy does not apply” 的附注补齐早期拒签重审和私人担保难民的财务情形。双语回归测试覆盖题面、限制、两个过渡说明与实际法规链接。
  - 文件包括 `packages/engine/src/canada-full/family.ts`、`packages/engine/test/canada-family-full.test.ts`，以及 `packages/policy-data/src/parameters/canada-2026-11.ts`、`apps/web/i18n/countries/canada-form.ts`、`apps/web/test/canada.test.tsx`、`docs/SOURCES.md` 的家庭担保部分和 `PROGRESS.md` 2167。
- **`Fix: 校正魁省法语文凭的历史分界与个案判定（review158-1）`**。按 SRC-661 物理页 1、3、19（Q45）与 SRC-660 §6.5.6 和更新记录，将文凭等级可回溯的分界调整到 2025-07-29。CA-R64 优先用模拟日已发生的完整申请收件日，其次用已到达的填写递交日，缺失时用模拟日。对比页复用这一日期口径，从参数读等级。中英文题面提示同时递交标准化考试成绩和认可中学文凭时选考试。仅当补足历史文凭等级能改变 CA-R64 结论时显示 PD-530，政策页继续收录。补上分界、日期优先级、双语对比页、考试优先题面与 PD-530 的回归用例。另用 `origin/main`（`b99862cd`）编码的旧链接验证回读行为。旧本地草稿保留隐藏分数，评估与分享过滤这些分数。
  - 文件包括 `packages/engine/src/canada-full/quebec.ts`、`packages/engine/src/index.ts`、`packages/engine/test/canada-quebec-full.test.ts`、`apps/web/app/canada/whatif/controls.tsx`、`apps/web/i18n/countries/canada.ts`、`apps/web/lib/canada-policy.ts`、`apps/web/lib/sources.ts`、`docs/pending-details.md`，以及 `packages/policy-data/src/parameters/canada-2026-11.ts`、`apps/web/i18n/countries/canada-form.ts`、`apps/web/test/canada.test.tsx`、`docs/SOURCES.md` 的魁省法语部分和 `PROGRESS.md` 2168。
- **`Docs: 记录任务 158 审核修正与复验（review158-1）`**。替换原报告门禁占位符，追加复验与归档状态。文件包括 `docs/tasks/reports/158-ca-followups.md` 和 `PROGRESS.md` 2169。

### 2. 怎么验证的

- 设置 `VITEST_MAX_WORKERS=4` 后串行运行 `pnpm lint && pnpm typecheck && pnpm test`，退出码 0。共 9949 项测试通过，1 项跳过。
- `pnpm build` 退出码 0，生成 84 个静态页面。`git diff --check` 和 `node scripts/check-sensitive.mjs --all` 均通过。
- 下载并回读 SRC-661 的官方 PDF。用 `pdfinfo` 核对共 52 页，用 `shasum -a 256` 核对原件哈希与来源登记一致。

### 3. 没做或没验证的

- 浏览器视觉检查和 e2e 由统筹执行。未暂存或提交。
- SRC-661 的官方 PDF 由实现者下载并校验，沙箱不能写入快照库，已由统筹存入私有快照库（文件名 `2026-12-01-ca-quebec-mifi-pstq-disclosure-29342.pdf`，SHA-256 与登记一致）。

### 4. 发现与建议

- 2025-07-29 是公开答复日期。答复确认可用的文凭，具体四项等级来自程序指南。两份官方材料支持本次模拟器分界，更早的文凭等级继续为 `UNKNOWN`。

## 审核修正（review158-2）

### 1. 做了什么（建议的 commit）

- **`Fix: 恢复魁省法语考试与执照的递交日判定（review158-2）`**。CA-R64 的考试与职业公会文件恢复使用截至模拟日已发生的递交日。完整收件日优先的口径只用于中学文凭。补了两条日期回归，中学文凭选项提示 DELF／DALF 选择「认可的考试」。SRC-661 更新为已归档，文件名与 SHA-256 沿用原值。[SRC-660 §6.5.6](https://cdn-contenu.quebec.ca/cdn-contenu/adm/min/immigration/publications-adm/gpi/02_GPI_ch3_sect1_PSTQ.pdf#page=40) · [SRC-278h](https://www.quebec.ca/immigration/permanente/travailleurs-qualifies/programme-selection-travailleurs-qualifies/exigences/connaissance-francais)
  - 文件包括 `packages/engine/src/canada-full/quebec.ts`、`packages/engine/test/canada-quebec-full.test.ts`，以及 `apps/web/i18n/countries/canada-form.ts`、`apps/web/test/canada.test.tsx`、`docs/SOURCES.md` 的魁省部分与 `PROGRESS.md` 第 2170 项。
- **`Fix: 明确加拿大伴侣担保的先前申请期间（review158-2）`**。中英文 CA-R73 题面和 CA-R73／CA-R74 共用说明明确从递交 PR 申请到成为永久居民的整个期间，覆盖递交后、取得 PR 前结婚的情形。回归用例覆盖该题面，并验证不随行、未受检且无适用例外的配偶填「否」时 CA-R73 为 `NOT_MET`。登记 SRC-662，结果页链接直达第 5 页。[SRC-662 第 7 章第 5 页及注 29](https://irb-cisr.gc.ca/en/legal-policy/legal-concepts/Documents/SpoPar07_e.pdf#page=5)
  - 文件包括 `packages/engine/src/canada-full/family.ts`、`packages/engine/test/canada-family-full.test.ts`、`apps/web/lib/sources.ts`，以及 `apps/web/i18n/countries/canada-form.ts`、`apps/web/test/canada.test.tsx`、`docs/SOURCES.md` 的家庭担保部分与 `PROGRESS.md` 第 2171 项。
- **`Docs: 记录任务 158 第二轮审核修正与复验（review158-2）`**。文件包括 `docs/tasks/reports/158-ca-followups.md` 与 `PROGRESS.md` 第 2172 项。

### 2. 怎么验证的

- 用 `git archive origin/main` 取出 `372df7be` 的引擎和政策数据，在临时目录用 `pnpm exec vitest run` 执行同一组日期回归。递交日为 2026-10-30、完整收件日为 2026-11-05 时，主分支与修正后分支均为考试 `MET`、执照 `NOT_MET`。修正前分支的两项结果相反。
- `pnpm --filter web exec vitest run test/canada.test.tsx test/policy-page.test.tsx` 通过 67 项。设置 `VITEST_MAX_WORKERS=4` 后，串行执行 `pnpm lint && pnpm typecheck && pnpm test`，全部通过，共 9951 项测试通过、1 项跳过。`pnpm build` 成功生成 84 个静态页面。
- 用 `pdfinfo`、`pdftotext -f 5 -l 5` 和 `shasum -a 256` 核对 SRC-662 的 17 页原件、第 5 页及注 29、登记哈希。SRC-661 私有快照的实算 SHA-256 与登记一致。
- `git diff --check` 与 `node scripts/check-sensitive.mjs --all` 均通过。

### 3. 没做或没验证的

- 风险一。首轮获邀后、2025-07-29 前递交的历史个案缺少明确等级的官方 PSTQ 指南。该等级影响 CA-R64 时仍为 `UNKNOWN`，见 PD-530。
- 风险二。旧草稿及分享链接使用同一个通用学历选项值，无法判定当时填写的是中学文凭还是 DELF／DALF。历史分数仍按旧值的现行中学文凭映射从评估与分享中过滤，题面已提示 DELF／DALF 选考试。
- 浏览器视觉检查、e2e 和 Git 暂存、提交由统筹处理。

### 4. 发现与建议

- 私有快照库拒绝写入。SRC-662 已下载并校验，按报告版本日期命名为 `2008-01-01-ca-irb-sponsorship-appeals-ch7.pdf`，留在 `<scratchpad>`，供统筹归档后更新来源状态。
