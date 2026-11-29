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
- 影响：引擎原来的法语证明只有"认可的考试／认可的法语学历／未获认可"三类，Stream 3 主申请人用职业公会文件时只能选"未获认可"而被判不满足，这与新旧原文都不符。按 273j 新增证明类型 `professional-order`：`orderDocument` 为 `regular-licence`（执照到期日不早于递交日前 2 年）、`oqlf-order`／`oqlf-oaciq`（证明日期在递交日前 2 年内）、`other`（临时执照、AMF／CCQ 许可等，不接受）；只对 `stream: 'regulated'` 的主申请人有效，其他类别为不满足；随行伴侣用这类文件时原文没写，为 `UNKNOWN`；OACIQ 一类在 2026-11-27 页面才出现，此前递交的为 `UNKNOWN`（PD-466）。参数 `quebecSelection.orderDocumentYears` 2、`orderOaciqFrom` 2026-11-27。CA-R64 说明补一句职业公会文件的口径。删去英语一节、受规管职业说明的改写不影响已建模的规则；审理费参数 $940 未变。
- 问卷：魁省法语的"证明类型"加"职业公会文件"，新增"职业公会文件"与"执照到期日或 OQLF 证明日期"两题。新字段都是可选项，旧草稿与旧分享链接里没有它们，回读不变；非法的 `orderDocument` 值整份草稿拒收（与其他选项题一致）。
- 测试：`canada-quebec-full.test.ts` "task 148: Stream 3 professional-order French documents"；`apps/web/test/canada.test.tsx` "Québec professional-order French documents round-trip and older drafts read back unchanged"。

**事项 3：SRC-261 IRPA／IRPR**（XML，current 2026-11-12，last amended 2026-11-03）

- 变化（逐节比较 `Body`）：IRPA 新增 s.6.1、ss.100.1、102.1–102.2，修改 ss.24、25、99–100、110、111.1、112、161、170，废除 s.109.1；IRPR（SOR/2026-218）修改 s.10(1)（引语改为 "Subject to paragraphs 28(b) to (e)"，"shall" 改 "must"，其余各款未变）、s.12.1（新增 (k.1)：按 s.28(e) 提交文件或信息视为申请时须采集生物识别）、s.12.2、s.28（新增 (e)：在境内提出难民申请前向部长提交文件或信息）、s.37、s.206，新增 ss.13.4–13.9、159.001–159.002、159.71，修改 ss.159、159.4–159.5、159.8–159.92。
- 影响：全部与难民申请（受理、撤回、恢复、生物识别、工作许可）有关，未建模。`federal.ts` CA-R20 引用的 IRPR ss.1(3)、2、10–12 中，s.10(1) 只是引语多了 28(e)、措辞改为 "must"，(a)–(e) 申请要件不变；ss.1、2、11、12 未变；s.12.1 新增的 (k.1) 只适用于难民申请前的提交。IRPA ss.28、31 正文再次确认未变；IRPR s.61 未变。规则与参数不改。
- SRC-075（IRPA s.28 单页）：只有法案级"last amended on 2026-03-26 → 2026-11-03"与目录里难民申请各节标题变化，s.28 正文未变；刷新快照，标题更新为 current to 2026-11-12、last amended 2026-11-03。

**事项 4：SRC-264 费用**（264a fees.asp、264b fee-changes.asp，均为 2026-11-25）

- 变化：264b 新增 "2026-12-01: Inadmissibility fees increase"（Authorization to return $492.50 → $501.00；TRP、criminality、恢复身份 $246.25 → $250.50；serious criminality $1,231.00 → $1,252.00；恢复身份含许可费 $401.25 → $405.50、$396.25 → $400.50）与 IEC 费用 $184.75 → $187.75；264a 相应各行加注 "increasing December 1, 2026"，另有大小写与措辞统一。
- 影响：`federalFees`（经济类 $990／$270、RPRF $600、家庭类各项、生物识别 $85／$170）与公民身份费（$530、$123、$100）各行未变。参数、页面与游戏都没有显示不准入、TRP、恢复身份或 IEC 费用（检索 `246.25`、`492.5`、`1231`、`184.75` 等无结果），不改。264c 只有标记变化，未刷新。

**事项 5：SRC-274 与新登记的 SRC-570**

- 变化：274e 目录里 "Pilot program to exempt … from paragraph R117(9)(d) or R125(1)(d) exclusion" 改称 "Public policy …"。按链接取政策正文（SRC-570，Date modified 2026-11-26）：这项公共政策 2019-05-31 宣布、先后延长，最后一期 2023-09-10 至 2026-09-10，"As of September 11, 2026, the public policy is expired"；2026-09-10 及以前收件（含其后发回重审）的仍适用，此后收件的按 R117(9)(d)／R125(1)(d) 审，只能靠 H&C（IRPA ss.25、25.1）或 R117(10)／R125(2) 例外。适用条件：担保人以重新安置难民、受保护人、家庭类或 SCLPC 类配偶、伴侣或受抚养子女身份取得 PR，且该成员若当时申报不会使担保人失去资格。
- 判断：不是转为长期政策，而是已失效。`family.ts` CA-R74 已按用户回答 `priorDisclosureExamOrExceptionConfirmed`（先前申报、检查或例外已确认）判定，模型不另建一条规则；在 CA-R74 说明里写明这项政策只适用于 2026-09-10 及以前收件，以及其后可用的例外（参数 `undeclaredMemberPolicyLastReceipt`，来源 SRC-570）。判定逻辑不变。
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
