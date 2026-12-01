# 任务 148：加拿大——官方来源变化的跟进

实现者：Claude Opus 5.5（子 agent）。输入：任务 120 每周来源核对 §1.3 (a) 表中的加拿大各行。所有原文于 2026-11-29 从登记的官方 URL 重新抓取，与 `policy-sources/` 旧快照按核对脚本的文本节点序列逐段比较后再判断影响；IRPA／IRPR 按 XML 的 `Body` 逐节比较。

## 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| 1780 | `Docs: 加拿大 11 个来源刷新快照并登记 SRC-570（任务 148）` | 20 份新快照登记到原行（文件名、SHA-256、抓取日、登记备注写变化要点与"此前版本"），新增 SRC-570 与 `sources.ts` 地址。 |
| 1781 | `Fix: 安省 Workforce Priority 工作经验按新页面写明全职与同岗口径（任务 148）` | 事项 1。 |
| 1782 | `Feat: 魁省 PSTQ Stream 3 接受职业公会法语证明（任务 148）` | 事项 2。 |
| 1783 | `Fix: 家庭担保说明写明 R117(9)(d) 豁免公共政策已于 2026-09-11 失效（任务 148）` | 事项 5。 |
| 1784 | `Fix: 居住义务写明陪同父母的子女按 IRPR s.61(6) 定义（任务 148）` | 事项 7。 |
| 1785 | `Test: e2e 居住义务可计入期间改用新题面（任务 148）` | e2e 的居住义务一节按新题面键 `ca.field.prCredits` 找按钮。 |
| 1786 | `Docs: 任务 148 报告` | 本报告。 |

### 逐项结论

**事项 1：SRC-272 Ontario Workforce Priority**（272b，`https://www.ontario.ca/page/ontario-workforce-priority-stream`，Updated 2026-11-18）

- 变化："Work experience" 三处 "Full-time work experience means … at least 780／390／1,170 hours of paid work in a 12-month period and at least 30 hours … per week" 改为两条定义："Full-time work experience means at least 30 hours of paid work experience per week"，"Work experience in the employment position … means you have worked full-time for at least 6／3／9 months in the same job (same employer, NOC code and location)"。要求本身（TEER 0–3：12 个月内连续 6 个月，近期安省毕业生 3 个月，或近五年相关 NOC 累计 2 年；TEER 4–5：2 年内累计 9 个月）未变。Express Entry 一节改为"须保持 Express Entry 档案有效直到 IRCC 发出邀请，失效后须重新登记 EOI"，与旧文"提名后让档案过期须重新开始"意思相同。
- 影响：月数参数（`sameJobMonths` 6、`graduateJobMonths` 3、`relatedJobMonths` 24、`lowerTeerMonths` 9）与新文一致，不改。引擎只收月数、不收小时数，新旧定义下 CA-R50、CA-R52 结论相同；只把说明与问卷题面补上"全职（每周至少 30 小时）""同一雇主、NOC 代码与地点"。30 小时进新参数 `ontarioWorkforce.experienceHoursPerWeek`（与雇主岗位要求的 `hoursPerWeek` 来源不同，分开登记）。
- 生效日：页面没有写过渡安排；因结论不受影响，不输出 `UNKNOWN`，登记 PD-465 记下无过渡安排与条例是否同步修订未核。EE 档案一句不影响已建模的规则（提名的有效、撤回与到期按 SRC-271 建模）。
- 测试：`canada-pnp-full.test.ts` "task 148: experience counts full-time months in the same employer, NOC and location"。

**事项 2：SRC-273／SRC-278 Québec PSTQ**（273b requirements、273j knowledge-french、278g exigences）

- 变化：273j "Documents from a professional order" 改为"只在 Stream 3 接受"：魁省职业公会颁发的正式执照（"regular licence … issued by a professional order of Quebec exclusively, valid or expired for two years or less"），其他执照一律不接受，并写明 AMF、CCQ 不是职业公会；OQLF 考试证明须两年内，且"admissible only if the test was prescribed by a professional order of Quebec or by the … OACIQ"。删去 "Knowledge of English" 一节（原本就说 PSTQ 没有英语要求）。273b 与 278g：受规管职业说明重写（列表说明、Arrima 只能选一份认可文件、一年内补交认可证明），删去"注意某些职业可能要求公民身份或魁省学历"一段，278g 另删去"不必在职"一条注意事项；Stream 3 条件（列表、认可文件 5 年内、一年期限）未变。273d 处理进度改为审理 2026 年 3–4 月收件。273c、g、h、i 只有更新日期或站点页脚变化。
- 影响（第一轮实现；OACIQ 的 2026-11-27 分界与执照只看到期日已由 review148-1、review148-2 的审核修正取代，见文末）：引擎原来的法语证明只有"认可的考试／认可的法语学历／未获认可"三类，Stream 3 主申请人用职业公会文件时只能选"未获认可"而被判不满足，这与新旧原文都不符。按 273j 新增证明类型 `professional-order`：`orderDocument` 为 `regular-licence`（执照到期日不早于递交日前 2 年）、`oqlf-order`／`oqlf-oaciq`（证明日期在递交日前 2 年内）、`other`（临时执照、AMF／CCQ 许可等，不接受）；只对 `stream: 'regulated'` 的主申请人有效，其他类别为不满足；随行伴侣用这类文件时原文没写，为 `UNKNOWN`；OACIQ 一类在 2026-11-27 页面才出现，此前递交的为 `UNKNOWN`（PD-466）。参数 `quebecSelection.orderDocumentYears` 2、`orderOaciqFrom` 2026-11-27。CA-R64 说明补一句职业公会文件的口径。删去英语一节、受规管职业说明的改写不影响已建模的规则；审理费参数 $940 未变。
- 问卷：魁省法语的"证明类型"加"职业公会文件"，新增"职业公会文件"与"执照到期日或 OQLF 证明日期"两题。新字段都是可选项，旧草稿与旧分享链接里没有它们，回读不变；非法的 `orderDocument` 值整份草稿拒收（与其他选项题一致）。
- 测试：`canada-quebec-full.test.ts` "task 148: Stream 3 professional-order French documents"；`apps/web/test/canada.test.tsx` "Québec professional-order French documents round-trip and older drafts read back unchanged"。

**事项 3：SRC-261 IRPA／IRPR**（XML，current 2026-11-12，last amended 2026-11-03）

- 变化（逐节比较 `Body`）：IRPA 新增 s.6.1、ss.100.1、102.1–102.2，修改 ss.24、25、99–100、110、111.1、112、161、170，废除 s.109.1；IRPR（SOR/2026-218）修改 s.10(1)（引语改为 "Subject to paragraphs 28(b) to (e)"，"shall" 改 "must"，其余各款未变）、s.12.1（新增 (k.1)：按 s.28(e) 提交文件或信息视为申请时须采集生物识别）、s.12.2、s.28（新增 (e)：在境内提出难民申请前向部长提交文件或信息）、s.37、s.206，新增 ss.13.4–13.9、159.001–159.002、159.71，修改 ss.159、159.4–159.5、159.8–159.92。
- 影响：除 IRPR s.13.4(1)(a)（执行遣返令的程序中须为当事人指定代表人，对应 IRPA 新 s.6.1）外，都与难民申请或保护（受理、撤回、恢复、生物识别、工作许可）有关，模拟器都没有建模（review148-1 建议后收窄）。`federal.ts` CA-R20 引用的 IRPR ss.1(3)、2、10–12 中，s.10(1) 只是引语多了 28(e)、措辞改为 "must"，(a)–(e) 申请要件不变；ss.1、2、11、12 未变；s.12.1 新增的 (k.1) 只适用于难民申请前的提交。IRPA ss.28、31 正文再次确认未变；IRPR s.61 未变。规则与参数不改。
- SRC-075（IRPA s.28 单页）：只有法案级"last amended on 2026-03-26 → 2026-11-03"与目录里难民申请各节标题变化，s.28 正文未变；刷新快照，标题更新为 current to 2026-11-12、last amended 2026-11-03。

**事项 4：SRC-264 费用**（264a fees.asp、264b fee-changes.asp，均为 2026-11-25）

- 变化：264b 新增 "2026-12-01: Inadmissibility fees increase"（Authorization to return $492.50 → $501.00；TRP、criminality、恢复身份 $246.25 → $250.50；serious criminality $1,231.00 → $1,252.00；恢复身份含许可费 $401.25 → $405.50、$396.25 → $400.50）与 IEC 费用 $184.75 → $187.75；264a 相应各行加注 "increasing December 1, 2026"，另有大小写与措辞统一。
- 影响：`federalFees`（经济类 $990／$270、RPRF $600、家庭类各项、生物识别 $85／$170）与公民身份费（$530、$123、$100）各行未变。参数、页面与游戏都没有显示不准入、TRP、恢复身份或 IEC 费用（检索 `246.25`、`492.5`、`1231`、`184.75` 等无结果），不改。264c 只有标记变化，未刷新。

**事项 5：SRC-274 与新登记的 SRC-570**

- 变化：274e 目录里 "Pilot program to exempt … from paragraph R117(9)(d) or R125(1)(d) exclusion" 改称 "Public policy …"。按链接取政策正文（SRC-570，Date modified 2026-11-26）：这项公共政策 2019-05-31 宣布、先后延长，最后一期 2023-09-10 至 2026-09-10，"As of September 11, 2026, the public policy is expired"；2019-05-31 至 2026-09-10 收件的（含其后发回重审的）适用；时间条件以文末“审核修正（review148-4）”一节的原句对照表（已按 review148-5 修正）为准：2019-05-31 前收件、且在该日前尚无最终决定的申请，符合时间条件；2019-05-31 至 2026-09-10 收件的申请，符合时间条件，包括在 2026-09-10 后发回重审的申请；该期间内待重新考虑，或经上诉或司法复核发回 IRCC 作新决定的申请，也符合时间条件；2026-09-11 起收件的按 R117(9)(d)／R125(1)(d) 审，只能靠 H&C（IRPA ss.25、25.1）或例外（家庭类 R117(10)、SCLPC 类 R125(2)）。适用条件（须同时满足）：被担保人是家庭类的配偶、同居伴侣、婚姻性伴侣或受抚养子女，或 SCLPC 类的配偶或同居伴侣；担保人以重新安置难民、受保护人、家庭类被担保的配偶、同居伴侣、婚姻性伴侣或受抚养子女，或 SCLPC 类被担保的配偶或同居伴侣身份取得 PR；该家庭成员若当时申报并受检，不会使担保人失去原类别资格。排除条件本身按条文：担保人以往申请并成为 PR，而在那次申请时被担保人是其不随行家庭成员且未接受检查（是否申报不是要件）。（本段为 review148-3 时的摘要；过渡条件的最终口径以 review148-5 修正后的对照表为准。）
- 判断（本条与下一条测试说明均为第一轮实现；CA-R74 说明里的排除条件、担保人类别、例外与过渡条件写法已由 review148-1、review148-2、review148-3 的审核修正取代，见文末）：不是转为长期政策，而是已失效。`family.ts` CA-R74 已按用户回答 `priorDisclosureExamOrExceptionConfirmed`（先前申报、检查或例外已确认）判定，模型不另建一条规则；在 CA-R74 说明里写明这项政策只适用于 2026-09-10 及以前收件，以及其后可用的例外（参数 `undeclaredMemberPolicyLastReceipt`，来源 SRC-570）。判定逻辑不变。
- 测试：`canada-family-full.test.ts` "task 148: R74 notes the expired R117(9)(d) public policy (SRC-570)"。

**事项 6：SRC-077、078、265、271**（IRCC 操作手册各页）

- 077 PDI、078 两页、265d、271e：只有页首固定说明 "It is posted" 改为 "It’s posted"，正文未变，刷新快照。不影响规则。
- 271d（welcomebc.ca for-nominees）这次也报 changed：页首多了一条"12 月 1 日 10–11 时（PT）网站临时停机"的公告。这是临时横幅，撤下后页面会重新与旧快照一致，所以没有刷新这一份（见第 3 节）。

**事项 7：居住义务里"随父母在境外的子女"**

- 原文：IRPA s.28(2)(a)(ii)、(iv) 只写 "in the case of a child, their parent"；IRPR s.61(6)（未变）："For the purposes of subparagraphs 28(2)(a)(ii) and (iv) of the Act, child means a child who is not a spouse or common-law partner and is less than 22 years of age"。这里用的是 s.61(6) 的专门定义，不是 s.2 的 "dependent child"：没有"22 岁以上因身心状况不能自立"的例外。第三方指南把它写成 s.2 定义，与原文不符。s.61(4) 另规定陪同按"通常同住"的每一天计。
- 影响：引擎与问卷原来都没有写这个定义。CA-R03 说明补一句（参数 `prAccompanyingChildAge` 22，来源 IRPR s.61(6)），问卷居住义务一组的"在境外但依法可计入的期间"改用单独题面并引 s.61(6)（入籍的同名题不变，字段名不变，草稿回读不受影响）。时间版（`canada.ts`，参数 `canada2026_11` 保留原版本）不改。
- 测试：`canada-residence-full.test.ts` "task 148: a child accompanying a parent abroad is under 22 and not a spouse (IRPR s.61(6))"。

### 新快照（私有快照库，待 Fable 推送）

`2026-11-29-ca-irpa-s28.html`、`2026-11-29-ca-ircc-pdi-citizenship-how-physical-presence-calculated.html`、`2026-11-29-ca-ircc-pdi-pr-status-determination.html`、`2026-11-29-ca-ircc-pdi-pr-terms-definitions.html`、`2026-11-29-ca-irpa.xml`、`2026-11-29-ca-irpr.xml`、`2026-11-29-ca-fee-list.html`、`2026-11-29-ca-fee-changes.html`、`2026-11-29-ca-pr-residency-pdi.html`、`2026-11-29-ca-pnp-federal-intake.html`、`2026-11-29-ca-ontario-workforce.html`、`2026-11-29-ca-quebec-requirements.html`、`2026-11-29-ca-quebec-invitations.html`、`2026-11-29-ca-quebec-apply.html`、`2026-11-29-ca-quebec-values.html`、`2026-11-29-ca-quebec-values-test.html`、`2026-11-29-ca-quebec-examination.html`、`2026-11-29-ca-quebec-french.html`、`2026-11-29-ca-family-status-policy.html`、`2026-11-29-ca-family-r117-public-policy.html`（新，SRC-570）、`2026-11-29-ca-quebec-req-fr.html`。共 21 份；旧快照都保留。

## 2. 怎么验证的

- 比较方法：用核对脚本导出的 `normalizedHtml`／`decodeHtml` 把新旧快照转成文本节点序列逐段 diff；XML 只取 `Body` 下的 `Section` 逐节比较。新快照保存后再与审阅时抓到的副本比较一次文字，全部一致；登记的 SHA-256 用 `shasum -a 256` 核对。
- 先写测试：4 项"task 148"引擎测试先在旧代码上运行，全部失败，改后通过；网页的草稿回读测试依赖新的证明类型（旧代码下这份草稿会被拒收），没有单独在旧代码上跑。
- 完整验收跑了一次：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build`，退出码 0（error-report 3 项、policy-data 67 项、engine 6178 项通过 1 项跳过、game 1616 项、web 1381 项；英国平衡测试没有超时）。日志在 `<scratchpad>/gate-148.log`。
- e2e：确认 4517 端口空闲后，`cd apps/e2e && E2E_PORT=4517 npx playwright test tests/canada.spec.ts tests/canada-game.spec.ts --project=desktop --reporter=line`。第一次 2 项失败：e2e 按旧题面"在境外但依法可计入的期间"找居住义务一节的按钮，题面改成单独的 `ca.field.prCredits` 后找不到；改 e2e 选择器（commit 1785）后重跑 7 项全部通过。两次都删除了 `apps/e2e/test-results`，端口已释放。日志在 `<scratchpad>/e2e-148.log`。
- 来源核对：worktree 根目录 `node packages/policy-data/scripts/check-sources.mjs`（日志 `<scratchpad>/check-sources-148.log`），汇总 419 unchanged／71 changed／298 markup-only／0 register mismatch／145 fetch failed（均为地址失效组）／40 dynamic，退出码 1。本任务涉及的 SRC-075、077、078、261、264、265、271、272、273、274、278、570 中，只有 SRC-271d（welcomebc.ca 临时停机横幅，见第 3 节）仍报 changed，没有地址失效或 register mismatch；其余 changed 都属于 brief 之外的来源（见第 4 节）。
- 提交钩子（隐私检查）每次都通过，没有使用 `--no-verify`。

## 3. 没做或没验证的

- SRC-271d（welcomebc.ca）的临时停机横幅：没有刷新快照，本周核对这一份仍报 `changed`，横幅在 12 月 1 日后撤下即回到一致。如果要让本周回到绿灯，可以改为刷新，但撤下横幅后又会报一次 `changed`。
- O. Reg. 422/17（SRC-272a，e-Laws 要靠 JavaScript 渲染，已标 dynamic）是否随 11-18 的页面改动同步修订，命令行取不到，未核：`https://www.ontario.ca/laws/regulation/170422`，请协调员在浏览器里看 s.1 的工作经验定义与修订记录。
- 没有在浏览器里截图检查问卷新增的两题和改写的题面，由 Fable 做视觉验收。
- 没有改 `check-sources.mjs`。

## 4. 发现与建议（范围外，不实现）

- `family.ts` CA-R73（配偶、伴侣）没有检查 R117(9)(d)：未经申报和检查的配偶同样被排除，目前只有 CA-R74 对子女问先前申报。建议另开任务补上配偶的先前申报题。
- 魁省法语"认可的法语学历"目前仍要求填入 Échelle 分数才判满足；273j 列出的学历证明本身就是认可方式，是否应免填分数值得另查。
- What-if 的"魁省法语等级"控件在证明类型为"职业公会文件"时移动分数不会改变结论（这类证明不看分数）。如需要，可在这种情况下不给 CA-R64 链到该控件。
- 本次核对另有加拿大 brief 外的来源报 changed：SRC-266（Dubai 警证页）、SRC-275 的 11 份与 SRC-276 的 1 份 quebec.ca 页面（同一批站点页脚改动很可能也在其中），建议下一个来源任务一并刷新。
- 第三方指南把居住义务的子女写成 IRPR s.2 受抚养子女（含身心状况例外），与 s.61(6) 不符；如项目文档或游戏文案引用过这一说法，应以 s.61(6) 为准。

## 审核修正（review148-1）

第一轮 Codex 审核：3 个问题、2 条风险、3 条建议，按协调员的决定处理。每项先写测试并确认在修改前失败（引擎 3 项、网页 2 项），再改代码。

### 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| 1787 | `Fix: 魁省职业公会法语文件核对执照签发日并按英法两页口径判定（review148-1）` | 问题 1：问卷新增"执照签发日期"（`licenceIssued`，与同组其他日期字段一致），CA-R64 先核对执照在递交时已签发，再判断有效或过期年限；缺答为 `UNKNOWN`。复现用例：2026-10-30 递交、到期 2027-11-15、签发 2026-11-15，改前为 `MET`，改后为 `NOT_MET`。问题 2：取消 2026-11-27 分界。新登记法文页快照 SRC-278h（`connaissance-francais`，Dernière mise à jour 2026-11-25）：英法两页都明确接受由魁省职业公会或 OACIQ 规定的 OQLF 考试合格证明，都没有写适用日期。现在按页面现行文字接受，只在递交日早于两页中较早的更新日（2026-11-25）时为 `UNKNOWN`；两个更新日作为来源信息进参数 `orderPageUpdatedEn`、`orderPageUpdatedFr`。风险 1：文件本身的判定先于角色，页面已排除的文件（其他执照、AMF／CCQ 许可、过期或签发晚于递交日的执照、过期的证明）对随行伴侣也判不满足，页面接受的文件伴侣能否用才为 `UNKNOWN`。建议：OQLF 两个选项写明"通过考试的证明"；对比页在证明类型为职业公会文件时不显示法语分数输入框，改为说明（"这类证明不看法语分数"）。PD-466 重写。 |
| 1788 | `Fix: CA-R74 说明补全两类法定例外与公共政策的适用条件（review148-1）` | 问题 3：截止日之后收件的申请写家庭类 s.117(10)、SCLPC 类 s.125(2) 与人道理由；截止日及以前收件的申请分别写家庭类（配偶、同居伴侣、婚姻性伴侣或受抚养子女）与 SCLPC（配偶或同居伴侣）的被担保人范围，担保人取得 PR 的类别（重新安置难民、受保护人、家庭类被担保的配偶等或 SCLPC 类被担保的配偶或同居伴侣），以及"该家庭成员若当时申报并受检，不会使担保人失去原类别资格"。SRC-570 登记备注按正文各节重写（含过渡情形与不适用情形）。判定不变。 |
| 1789 | `Fix: 安省工作经验按 O. Reg. 422/17 写明回看窗口、连续与合法居留限定（review148-1）` | 风险 2：按协调员在浏览器里的核对登记 SRC-571（O. Reg. 422/17，e-Laws 合订期间 2026-06-25 起，currency date 2026-11-25，last amendment O. Reg. 204/26，核对日 2026-11-29；状态 `dynamic（只能在浏览器里访问）`，不存快照字节）。原来的问卷与引擎只问月数，题面写了"递交前一年""连续""两年"，没写"只计在安省合法居留并工作期间"。现在 CA-R50、CA-R52 的说明与两道题面写明：递交前 12 个月内连续 6 个月（毕业生连续 3 个月）、递交前两年内累计 9 个月、只计在安省合法居留并工作期间；月数字段的含义即"符合这些限定的月数"。说明同时列出指南（每周至少 30 小时）与条例（每年不少于 1,560 小时且每周不少于 30 小时）两种全职定义。1,560 小时／年已是参数 `hoursPerYear`（原用于雇主岗位，来自 O. Reg. s.1），加上 SRC-571 的定位；新参数 `experienceWindowMonths` 12。PD-465 改写为页面与条例一致之处、不同之处与未写的过渡安排。建议：题面文字里的 `{experienceHoursPerWeek}`、`{experienceWindowMonths}`、`{prAccompanyingChildAge}` 由 `fieldText` 从参数填入，问卷直接显示"每周至少 30 小时有偿工作""递交前 12 个月内""未满 22 岁"；e2e 按填好的题面找按钮。 |
| 1790 | `Test: 旧分享回读用例去掉未使用的变量（review148-1）` | 第一次完整验收的 lint 报网页测试里未使用的解构变量，改为显式列字段。 |
| 1791 | `Docs: 任务 148 报告补审核修正一节（review148-1）` | 建议：SRC-261 登记备注与本报告把"全部与难民申请有关"收窄，写明 IRPR s.13.4(1)(a) 也涵盖执行遣返令时的指定代表人程序（模拟器不判定，规则不改）。本节。 |

新下载的快照：`2026-11-29-ca-quebec-french-fr.html`（SRC-278h，sha256 已登记；待推送到私有快照库）。

### 测试

- `canada-quebec-full.test.ts` "task 148: Stream 3 professional-order French documents (SRC-273j, SRC-278h)"：签发日晚于递交日为不满足、缺签发日为 `UNKNOWN`；OACIQ 证明 11-24 递交为 `UNKNOWN`，11-25 与 11-27 为满足；随行伴侣用其他执照、过期执照、签发晚于递交日的执照为不满足，用有效执照为 `UNKNOWN`。
- `canada-family-full.test.ts` "task 148: R74 notes the expired R117(9)(d) public policy (SRC-570)"：中英文说明含 s.117(10)、s.125(2)、分类的被担保人范围与"不会使担保人失去资格"。
- `canada-pnp-full.test.ts` "task 148: experience counts full-time months …"：说明含递交前 12 个月内、连续、合法居留并工作、1560 与 SRC-571。
- `apps/web/test/canada.test.tsx`："Québec professional-order French documents round-trip …" 加了没有签发日期的旧分享回读（答案不变、CA-R64 为 `UNKNOWN`）、OQLF 选项文字与对比页说明；新增 "Ontario experience and residency credit questions show the hour and age limits"。

### 怎么验证的

- 修改前：新加与改写的测试在改代码前运行，引擎 3 项（魁省、家庭、安省）与网页 2 项全部失败；改后通过。
- 完整验收：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build`。第一次 lint 报网页测试里一个未使用的变量（commit 1790 修正），重跑退出码 0：error-report 3 项、policy-data 67 项、engine 6178 项通过 1 项跳过、game 1616 项、web 1382 项，英国平衡测试没有超时。日志 `<scratchpad>/gate-148-review1.log`。
- e2e：确认 4517 端口空闲后，`cd apps/e2e && E2E_PORT=4517 npx playwright test tests/canada.spec.ts tests/canada-game.spec.ts --project=desktop --reporter=line`，7 项通过；已删除 `apps/e2e/test-results`，端口已释放。日志 `<scratchpad>/e2e-148-review1.log`。
- 新快照 `2026-11-29-ca-quebec-french-fr.html` 用 `shasum -a 256` 核对后登记；SRC-571 不存快照，`parseRegister` 不为它生成核对项。
- 提交钩子每次都通过，没有使用 `--no-verify`。

### 没做或没验证的

- O. Reg. 422/17 的节号（ss.1、5(1)、6）沿用 SRC-272a 已有的定位，条文内容按协调员的浏览器核对写入，我没有在浏览器里逐节确认。
- 没有在浏览器里截图检查新增的"执照签发日期"、改写的题面与对比页说明，留给视觉验收。
- SRC-271d 的临时横幅与第一轮相同，未刷新。

### 发现与建议

- 第一轮报告第 4 节的建议（CA-R73 配偶的 R117(9)(d)、"认可的法语学历"要求分数）仍未处理。

## 审核修正（review148-2）

第二轮 Codex 审核：2 个问题、1 条风险、1 条建议，按协调员的决定处理。分支先已由协调员合入最新 main（`a56a2959`）。每项先写测试并确认修改前失败（引擎 2 项、网页 2 项），再改代码。

### 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| 1792 | `Fix: 魁省职业公会正式执照可答没有到期日（review148-2）` | 问题 1。MIFI 英法两页的原文是"regular licence … valid or expired for two years or less"／"valide ou expiré depuis deux ans ou moins"，只要求有效，没有说执照必须有到期日；OIIQ 的执照类型只作例子理解，没有写成规则。问卷新增"执照没有到期日（长期有效）"（`licenceNoExpiry`，与问卷已有的"长期（没有固定结束日）"一样用是／否题）。选了按有效处理，签发日校验照旧；到期日留空且没选仍为 `UNKNOWN`。复现用例（2026-11-26 递交、2026-04-01 签发、未被撤销、无到期日）改前为 `UNKNOWN`，改后为 `MET`；签发晚于递交日仍为不满足。旧草稿与旧分享没有这一答项，回读不变、结果不变。 |
| 1793 | `Fix: 本任务引用的来源子页链接到各自原文（review148-2）` | 问题 2。结果页和政策页的来源链接原来一律取 `sources.ts` 里该 SRC 的第一个地址，所以 278h 打开 Gazette PDF、273j 打开 PSTQ 通用要求页。核对了本任务新增或改动的全部来源定位：SRC-570、SRC-571 与 SRC-272a（条例）的定位本来就落在正确页面；需要改的是 273j（英文法语证明页）、278h（法文法语证明页）、272b（安省 Workforce Priority 指南，原来落在条例页）与 IRPR s.61(6)（原来落在 IRPA XML）。新增 `canadaSourcePages`（各页地址与 `docs/SOURCES.md` 登记一致），引擎 `ref` 可带第三个参数 `url`，参数里的这几条来源也带 `url`；R52 原来把条例与指南写在同一条定位里，拆成两条。 |
| 1794 | `Fix: CA-R74 说明补公共政策对早期收件的过渡条件（review148-2）` | 风险。按公共政策正文 "Applications received on or before September 10, 2026" 第 1 点与 "Transitional cases"：2019-05-31 前收件的申请，须当日仍在审，或此后有适用的重新考虑或发回重审，不能单凭收件日适用。新参数 `undeclaredMemberPolicyFrom`；只改说明，判定不变。 |
| 1795 | `Docs: 任务 148 报告补审核修正一节（review148-2）` | 建议：前文第一轮的 11 月 27 日分界与家庭担保类别两处标明"第一轮实现，已由审核修正取代"；去掉文末空行。本节。 |

### 测试

- `canada-quebec-full.test.ts` "task 148: Stream 3 professional-order French documents"：无到期日且 2026-04-01 签发为满足，签发晚于递交日为不满足，到期日留空又没选为 `UNKNOWN`。
- `canada-family-full.test.ts` "task 148: R74 notes …"：中英文说明含 2019-05-31 与"发回重审"／"sent back for redetermination"。
- `canada-residence-full.test.ts`：IRPR s.61(6) 来源带 IRPR XML 地址。
- `apps/web/test/canada.test.tsx`：round-trip 用例加"没有到期日"的草稿回读与结果；新增 "French evidence, Ontario guidance and IRPR s.61(6) citations open their own pages"，在结果页（273j、278h）与政策页（四条）上逐条断言链接地址，并核对登记表列有这些地址。

### 怎么验证的

- 修改前：新加与改写的测试在改代码前运行，引擎 2 项（魁省、家庭）与网页 2 项全部失败；改后通过。
- 完整验收：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build`，退出码 0：error-report 3 项、policy-data 67 项、engine 6275 项通过 1 项跳过、game 1617 项、web 1409 项（合入 main 后数量增加），英国平衡测试没有超时。日志 `<scratchpad>/gate-148-review2.log`。
- e2e：确认 4517 端口空闲后，`cd apps/e2e && E2E_PORT=4517 npx playwright test tests/canada.spec.ts tests/canada-game.spec.ts --project=desktop --reporter=line`，7 项通过；已删除 `apps/e2e/test-results`，端口已释放。日志 `<scratchpad>/e2e-148-review2.log`。
- `git diff --check origin/main...HEAD` 无输出。
- 提交钩子每次都通过，没有使用 `--no-verify`。

### 没做或没验证的

- 本任务之前就有的来源定位里，也有引用多页来源中某一页但链接到第一个地址的情形（例如 SRC-272 的 "Workforce Priority: Job offer requirements"、SRC-273 各节），不在本次核对范围内，没有改。
- 没有在浏览器里截图检查新增的"执照没有到期日"一题，留给视觉验收。

### 发现与建议

- 建议另开任务，把各国引用多页来源中某一页的定位都补上页面地址（`ref` 已支持第三个参数）。

## 审核修正（review148-3）

第三轮 Codex 审核：1 个问题、2 条风险、1 条建议，按协调员的决定处理。分支先已由协调员合入最新 main（`eccfc950`）。每项先写测试并确认修改前失败（引擎 2 项、网页 1 项），再改代码。

### 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| 1796 | `Fix: CA-R74 说明按 IRPR 条文写排除条件并限定过渡期（review148-3）` | 问题：逐句对照 IRPR s.117(9)(d)、s.125(1)(d) 英文原文（"the sponsor previously made an application for permanent residence and became a permanent resident and, at the time of that application, the foreign national was a non-accompanying family member of the sponsor and was not examined"），中英文说明改为：担保人以往申请并成为 PR，而在那次申请时被担保人是其不随行家庭成员且未接受检查的，不能被担保；是否申报不是条文要件，已申报但未受检同样会被排除。不再用"未经申报"概括。风险 1：回 SRC-570 "Applications received on or before September 10, 2026" 与 "Transitional cases" 核对后写明：2019-05-31 前收件的，须当日仍在审，或在 2019-05-31 至 2026-09-10 期间待重新考虑或经上诉、司法复核发回重审；2026-09-10 之后才发回重审的不适用（2019-05-31 至 2026-09-10 收件、之后才发回重审的仍适用）。问卷题面：原来问"以往已申报并审查，或例外已确认"，按条文改为"担保人当年申请永久居民时，该子女随行、已作为不随行家庭成员接受检查或当时还不是其家庭成员，或例外已确认"。取舍：字段名与取值含义不变，答"是"仍表示不受这项排除；原来按"已申报并审查"答"是"的，在新问法下仍为"是"；只有"当时还不是其家庭成员"一类在旧问法下可能答了"否"或留空，新问法更贴近条文，旧答案不做转换。判定不变。 |
| 1797 | `Fix: 魁省执照的到期日与没有到期日不再并存（review148-3）` | 风险 2：问卷已有的条件显示只到分节（`when`），这次给字段加 `shownWhen`（按所在记录决定是否显示），`activeCanadaAnswers` 同步略过不显示的字段，所以它们不进评估与分享。"没有到期日"只在证明类型为正式执照且没填到期日时显示；填了到期日就隐藏，并从评估与分享中剔除（编辑中的草稿仍保留隐藏值，清空到期日后该答项会重新显示），选了"没有到期日"的人自然不会再填到期日。引擎在两项同时存在时也以到期日为准。旧值同时带过期到期日与"没有到期日"时，结果为不满足，不再得出 `MET`。 |
| 1798 | `Docs: 任务 148 报告补审核修正一节（review148-3）` | 建议：事项 5 的来源摘要改为最终口径（SCLPC 担保人的原类别只有配偶或同居伴侣，补排除条件与过渡条件），"第一轮实现"的标记覆盖到判断与测试两段。本节。 |

### 测试

- `canada-family-full.test.ts` "task 148: R74 notes …"：中英文说明不再含"未经申报"，含"不随行家庭成员且未接受检查""已申报但未受检"、条文英文原句与 "declared but not examined"；含"之后才发回重审的不适用"与 "sent back only after"。
- `canada-quebec-full.test.ts` "task 148: Stream 3 professional-order French documents"：同时带过期到期日与"没有到期日"为不满足。
- `apps/web/test/canada.test.tsx` round-trip 用例：两项并存的草稿分享后不带"没有到期日"，结果为不满足；填了到期日时问卷不显示该题，没填时显示。

### 怎么验证的

- 修改前：新加的断言在改代码前运行，引擎 2 项（家庭、魁省）与网页 1 项全部失败；改后通过。
- 完整验收：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build`，退出码 0：error-report 3 项、policy-data 67 项、engine 6279 项通过 1 项跳过、game 1617 项、web 1413 项，英国平衡测试没有超时。日志 `<scratchpad>/gate-148-review3.log`。
- e2e：确认 4517 端口空闲后，`cd apps/e2e && E2E_PORT=4517 npx playwright test tests/canada.spec.ts tests/canada-game.spec.ts --project=desktop --reporter=line`，7 项通过；已删除 `apps/e2e/test-results`，端口已释放。日志 `<scratchpad>/e2e-148-review3.log`。
- `git diff --check origin/main...HEAD` 无输出。
- 提交钩子每次都通过，没有使用 `--no-verify`。

### 没做或没验证的

- 没有在浏览器里检查"没有到期日"一题随到期日显示、隐藏的交互，留给视觉验收。
- `shownWhen` 目前只用在这一题；问卷校验（`validateStep`）对不显示的字段没有另加处理，因为它被隐藏时值已不进评估与分享。

## 审核修正（review148-4）

第四轮 Codex 审核：2 个问题（都在 CA-R74 的文字上）、1 条风险、1 条建议。分支先已由协调员合入最新 main（`44f8283d`）。CA-R74 的三处文字（结果说明、问卷题面、SRC-570 登记备注）这次从下面同一张对照表出，逐句核对后再改。先写测试：三处文字一致性的断言在改前失败；出生即为公民的担保人回归（答"是"为满足、"否"为不满足、留空为 `UNKNOWN`）在改前也通过，因为判定逻辑没变，变的是题面能否照实答"是"。

### 原句对照表

英文原句摘自 `policy-sources/2026-11-29-ca-irpr.xml`（SRC-261b）与 `policy-sources/2026-11-29-ca-family-r117-public-policy.html`（SRC-570）。"—"表示该处不涉及这一句。

| 原文 | 结果说明（CA-R74，中文） | 问卷题面（`priorDisclosureExamOrExceptionConfirmed`，答"是"表示不受排除） | 登记备注（SRC-570） |
|---|---|---|---|
| IRPR s.117(9)(d)："subject to subsection (10), the sponsor previously made an application for permanent residence and became a permanent resident and, at the time of that application, the foreign national was a non-accompanying family member of the sponsor and was not examined." | 按 s.117(9)(d)（家庭类）与 s.125(1)(d)（SCLPC 类），担保人以往申请并成为永久居民，而在那次申请时被担保人是担保人的不随行家庭成员且未接受检查的，不能被担保；是否申报不是条文要件，已申报但未受检同样会被排除。 | "是"包括：担保人从未申请过永久居民身份（例如出生即为加拿大公民）；或担保人当年申请时该子女随行、已作为不随行家庭成员接受检查或当时还不是其家庭成员。 | 担保人曾申请并取得 PR，而被担保人在那次申请时是其不随行家庭成员且未接受检查的，终身不能被担保（是否申报不是条文要件）。 |
| IRPR s.117(10)："Subject to subsection (11), paragraph (9)(d) does not apply in respect of a foreign national referred to in that paragraph who was not examined because an officer determined that they were not required by the Act or the former Act, as applicable, to be examined." | 2026-09-10 以后收件的申请，只能按家庭类 s.117(10)、SCLPC 类 s.125(2) 的例外或人道理由处理。 | "或例外已确认"。 | R117(10)、R125(2)：官员认定当时依法无须检查的除外，R117(11)、R125(3) 另有限制。 |
| IRPR s.125(1)(d)：与 s.117(9)(d) 同句，"subject to subsection (2)"，适用于 SCLPC 类。 | 同第一行。 | 同第一行。 | 同第一行。 |
| IRPR s.125(2)：与 s.117(10) 同句，"Subject to subsection (3), paragraph (1)(d) does not apply …"。 | 同第二行。 | 同第二行。 | 同第二行。 |
| SRC-570 "Applications received on or before September 10, 2026"："applications received before May 31, 2019, that remained in process as of May 31, 2019 (i.e. no final decision made before that date)"；"applications received between May 31, 2019, and September 10, 2026 … This includes applications that were received in this timeframe that are sent back to IRCC for redetermination after September 10, 2026."；"applications pending reconsideration between May 31, 2019, and September 10, 2026"（review148-5 后的最终口径） | 2019-05-31 前收件、且在该日前尚无最终决定的申请，符合时间条件。2019-05-31 至 2026-09-10 收件的申请，符合时间条件，包括在 2026-09-10 后发回重审的申请。该期间内待重新考虑，或经上诉或司法复核发回 IRCC 作新决定的申请，也符合时间条件。 | — | 2019-05-31 前收件、且在该日前尚无最终决定的申请，符合时间条件。2019-05-31 至 2026-09-10 收件的申请，符合时间条件，包括在 2026-09-10 后发回重审的申请。该期间内待重新考虑，或经上诉或司法复核发回 IRCC 作新决定的申请，也符合时间条件。 |
| SRC-570 "Transitional cases"："The public policy applies to applications that were received before May 31, 2019, but were still in process as of May 31, 2019."；"The public policy also applies if an appeal before the Immigration Appeal Division (IAD) or a judicial review at the Federal Court has been allowed and an application has been sent back to IRCC for a new decision between May 31, 2019, and September 10, 2026."；"Cases received between May 31, 2019 and September 10, 2026 that were refused and litigated/appealed, and that were sent back for redetermination after September 10, 2026, are to be processed under the public policy." | 同上一行（三句分别对应第一、三、二句）。 | — | 同上一行。 |
| SRC-570 "Applications received after September 10, 2026"："unless Humanitarian & Compassionate (H&C) considerations under sections A25 or A25.1 … or an exception as outlined under R117(10) or R125(2) apply." | 同第二行。 | — | 2026-09-11 起收件的按 R117(9)(d)／R125(1)(d) 审，除非适用 H&C（IRPA ss.25、25.1）或例外：家庭类 R117(10)、SCLPC 类 R125(2)。 |
| SRC-570 "Eligibility"："The foreign national has applied as either of the following: a spouse or a common-law partner under the SCLPC class; a spouse, a common-law partner, conjugal partner or a dependent child under the family class"；"The sponsor was granted permanent residence status in Canada as any of the following: a resettled refugee …; a protected person; a sponsored spouse, a common-law partner, a conjugal partner or a dependent child under the family class; a sponsored spouse or a common-law partner under the SCLPC class"；"The foreign national, if declared and examined at the time their sponsor immigrated to Canada, would not have made their sponsor ineligible in the class under which the sponsor applied and was granted permanent residence." | 2026-09-10 及以前收件的适用豁免这一排除的公共政策，须同时满足：被担保人是家庭类的配偶、同居伴侣、婚姻性伴侣或受抚养子女，或 SCLPC 类的配偶或同居伴侣；担保人以重新安置难民、受保护人、家庭类被担保的配偶、同居伴侣、婚姻性伴侣或受抚养子女，或 SCLPC 类被担保的配偶或同居伴侣身份取得 PR；该家庭成员若当时申报并受检，不会使担保人失去原移民类别的资格。 | — | 同左，另记受抚养子女按 IRPR s.2 定义，家庭类按 IRPR s.25.1 收件日锁龄。 |

题面的"是"在原先三种情形之外补了"担保人从未申请过永久居民身份"：这类担保人不存在"当年申请时不随行"的家庭成员，s.117(9)(d)／s.125(1)(d) 不适用。字段名和取值含义不变，旧答案不做转换。

### 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| 1799 | `Fix: CA-R74 结果说明、题面与登记备注按条文对照表对齐（review148-4）` | 问题 1：SRC-570 登记备注首段按条文改写，不再把"未申报"和"未接受检查"写成两个独立的排除条件，补 R117(10)／R125(2) 与 (11)／(3)；过渡一条按原文分开写各类适用情形。问题 2：题面"是"的情形补"担保人从未申请过永久居民身份（例如出生即为加拿大公民）"（中英文）。风险："之后才发回重审的不适用"限定为 2019-05-31 当日已结案、只靠这期间的重新考虑或发回重审取得资格的早期收件；当日仍在审的早期收件已满足时间条件，之后再发回重审不影响（中英文结果说明与登记备注同步）。判定不变。 |
| 1800 | `Docs: 任务 148 报告补审核修正一节（review148-4）` | 建议：1797 一行的"隐藏并丢弃"改为"隐藏，并从评估与分享中剔除（编辑中的草稿仍保留隐藏值，清空到期日后该答项会重新显示）"。本节与上面的对照表。 |

### 测试

- `canada-family-full.test.ts` "task 148: citizen-by-birth sponsor of a partner and accompanying child, prior-application answer …"：配偶担保带一名随行未成年子女、其他子女条件齐备，按题面答"是"为满足、"否"为不满足、留空为 `UNKNOWN`。
- `canada-family-full.test.ts` "task 148: R117(9)(d) wording matches in the result, question and register"：SRC-570 登记备注不再含"未申报或未接受检查"、含"不随行家庭成员且未接受检查"；题面中英文含"担保人从未申请过永久居民身份（例如出生即为加拿大公民）"；结果说明含"不随行家庭成员且未接受检查""只靠重新考虑或发回重审取得适用资格""当日仍在审的早期收件已满足时间条件"。

### 怎么验证的

- 修改前：三处文字一致性的断言在改前失败，改后通过；出生即为公民的担保人回归在改前改后都通过（判定逻辑未变）。
- 完整验收：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build`，退出码 0：error-report 3 项、policy-data 67 项、engine 6283 项通过 1 项跳过、game 1632 项、web 1455 项（合入 main 后数量增加），英国平衡测试没有超时。日志 `<scratchpad>/gate-148-review4.log`。
- e2e：确认 4517 端口空闲后，`cd apps/e2e && E2E_PORT=4517 npx playwright test tests/canada.spec.ts tests/canada-game.spec.ts --project=desktop --reporter=line`，7 项通过；已删除 `apps/e2e/test-results`，端口已释放。日志 `<scratchpad>/e2e-148-review4.log`。
- 对照表里结果说明一栏的中文句子逐句用 `grep -F` 在 `family.ts` 中核对存在。
- `git diff --check origin/main...HEAD` 无输出。
- 提交钩子每次都通过，没有使用 `--no-verify`。

### 没做或没验证的

- 对照表里"当日仍在审的早期收件，之后再发回重审不影响"一句是按协调员的口径写的：过渡条款原文只写了 2019-05-31 至 2026-09-10 收件、之后发回重审的仍适用，没有单独写早期收件之后发回重审的情形。
- 没有在浏览器里截图检查加长后的题面。

## 审核修正（review148-5）

第五轮 Codex 审核：1 个问题、1 条风险、1 条建议，都在 CA-R74 过渡说明的日期边界。分支先已由协调员合入最新 main（`d7920875`）。改之前回 `policy-sources/2026-11-29-ca-family-r117-public-policy.html` 再对了一遍 "Applications received on or before September 10, 2026" 与 "Transitional cases" 两段原句（见上方对照表第五、六行，已按原文重写）。

- 问题：SRC-570 的边界是"2019-05-31 之前是否已作出最终决定"（"no final decision made before that date"），上一轮写成了"当日已结案"／"closed by that date"，把 2019-05-31 当天作出最终决定的申请错放到另一类。
- 风险：上一轮"当日仍在审的早期收件已满足时间条件，之后再发回重审不影响"一句已删除。原因：SRC-570 只明文写了 2019-05-31 至 2026-09-10 收件、在 2026-09-10 后发回重审的仍适用，没有写早期收件之后发回重审的情形；这句是转述时加的，原文不支持。
- 中文结果说明、SRC-570 登记备注与对照表三处统一为："2019-05-31 前收件、且在该日前尚无最终决定的申请，符合时间条件。2019-05-31 至 2026-09-10 收件的申请，符合时间条件，包括在 2026-09-10 后发回重审的申请。该期间内待重新考虑，或经上诉或司法复核发回 IRCC 作新决定的申请，也符合时间条件。"英文结果说明按原句对应："An application received before 2019-05-31 with no final decision made before that date meets the time condition. An application received from 2019-05-31 to 2026-09-10 meets it, including one sent back for redetermination after 2026-09-10. An application pending reconsideration, or sent back to IRCC for a new decision after an appeal or judicial review was allowed, between 2019-05-31 and 2026-09-10 also meets it."（日期取自参数 `undeclaredMemberPolicyFrom`、`undeclaredMemberPolicyLastReceipt`。）判定不变。

### 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| 1801 | `Fix: CA-R74 过渡说明以 2019-05-31 之前的最终决定为界（review148-5）` | 结果说明（中英文）、SRC-570 登记备注、测试，见上。 |
| 1802 | `Docs: 任务 148 报告补审核修正一节（review148-5）` | 对照表第五、六行按原句重写；本节。 |

### 测试

- `canada-family-full.test.ts` "task 148: R74 notes …"：中文锁定"2019-05-31 前收件、且在该日前尚无最终决定的申请，符合时间条件"、"2019-05-31 至 2026-09-10 收件的申请，符合时间条件，包括在 2026-09-10 后发回重审的申请"与"该期间内待重新考虑……也符合时间条件"；英文锁定 "received before 2019-05-31 with no final decision made before that date" 与 "received from 2019-05-31 to 2026-09-10 meets it, including one sent back for redetermination after 2026-09-10"；中英文都不再含"当日已结案""当日仍在审""不影响""closed by that date""does not change that"。去掉了固定"早期收件已满足时间条件"一段的断言。
- "task 148: R117(9)(d) wording matches in the result, question and register"：登记备注的过渡一条含同一句中文、不含"当日已结案"。
- 改断言后先运行，两项失败；改文字后通过。

### 怎么验证的

- `pnpm lint && pnpm typecheck` 通过。
- `cd packages/engine && pnpm exec vitest run test/canada-family-full.test.ts`：40 项通过。
- `cd apps/web && pnpm exec vitest run test/canada.test.tsx`：57 项通过。
- `git diff --check origin/main...HEAD` 无输出。按协调员要求，本轮只改说明文字、登记与测试，没有跑完整验收与 e2e。
- 提交钩子每次都通过，没有使用 `--no-verify`。

第六轮 Codex 审核（review148-6）结论：通过，没有问题。
