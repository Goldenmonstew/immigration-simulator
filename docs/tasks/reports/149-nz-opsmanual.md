# 任务 149：新西兰——Operational Manual 迁址后的重新登记

实现者：Claude Opus 5.5（子 agent）。分支 `fable/149-nz-opsmanual`。抓取日 2026-11-29，抓取串行、每次间隔 0.6 秒以上。

## 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| 1800 | `Docs: 新西兰 Operational Manual 迁址后重新登记快照与链接（任务 149）` | 事项 1、3（见 §1.1、§1.3） |
| 1801 | `Docs: 刷新 IRD 税务居民页与宗教工作者签证页快照（任务 149）` | 事项 4（见 §1.4） |
| 1802 | `Fix: 新西兰入籍按 DIA 指引处理澳大利亚居留依据与已解除的保护令（任务 149）` | 事项 5（见 §1.5） |
| 1803 | `Docs: 任务 149 报告` | 本报告 |

### 1.1 逐页重新登记（事项 1）

- 原文出处：新站正文片段 `https://opmanual.immigration.govt.nz/content/en/<id>.html`（命令行用核对脚本的 User-Agent 即返回 200，无需浏览器 User-Agent）；目录 `content/en/toc.json`；发布批次 `content/en/info.txt`（Job 27841，2026-11-26 发布）；旧站 immigration.govt.nz 的 opsmanual 路径首页（现为跳转页）内嵌 5,666 条旧编号到新地址的映射。
- 登记表里 137 个旧站 opsmanual 路径的快照（SRC-072、230、233、235–246、251、252）对应 136 页（SRC-072 的两份 R5.66 快照是同一页，合并为一份）。新快照 136 个，命名 `2026-11-29-nz-opmanual-<id>.html`。
- **换了编号的 9 页**（旧编号不在 `toc.json`，新站片段 404）：

  | 旧编号 | 条文 | 新编号 | 依据 |
  |---|---|---|---|
  | 90257 | SR3.35 Skilled Work Experience Pathway | 89966 | 旧站跳转页映射 |
  | 90261 | SR3.40 Trades and Technician Pathway | 89967 | 同上 |
  | 90266 | Appendix 21 Amber List | 89664 | 同上 |
  | 90267 | Appendix 22 Red List | 89665 | 同上 |
  | 90268 | Appendix 23 Trades and Technician occupations | 89666 | 同上 |
  | 90550 | BN6.5 | 89936 | 同上 |
  | 90551 | BN7.10 | 89938 | 同上 |
  | 91283 | SR2.15 | 89954 | 同上 |
  | 91747 | R5.125 | 91965 | 跳转页没有这一条；`toc.json` 里同名的现行条目（R5 下），`Effective 12/11/2026` 与旧快照一致 |

  没有被撤销或并入别处的页：136 页都在 `toc.json` 里，且都是现行条目（名称不带"(dd/mm/yyyy)"历史版本后缀）。
- **逐段对比**：旧快照取标题段到 `Effective` 段（跳过旧站导航、"IN THIS SECTION"／"PREVIOUS IMMIGRATION INSTRUCTIONS" 列表与页脚），新片段取全文，去标签、解实体后去掉全部空白逐字符比较：136 页全部一致（不做引号、破折号归一化也一致），`Effective` 日期全部不变。差异只有链接标签前后的换行（片段把 `</a>` 前后排版成多行）。
- `data-modifieddate`：114 页晚于旧快照文件名里的生效日，其中 36 页是 2026-10-27、17 页是 2026-11-19，晚于旧快照抓取日（2026-11-23）的只有 SR7.15（79670，2026-11-26）。条文文字都没变，这个日期是新站内容管理的修改日（随发布批次与内部链接改写变化），不是条文生效日。登记备注里写明了这一点。
- `docs/SOURCES.md`：各行 URL 改为片段地址（顺序不变），新增"网页版"地址；抓取日加"2026-11-29 迁址重抓"；快照与 SHA-256 换成新快照；各 SRC 登记备注逐个快照写一行 `` `policy-sources/<新快照>` → <片段地址> 条文号；网页版 <…>；此前版本：`<旧文件名>` ``，换号的写明旧编号；SRC-072 写总说明，其余各条引用。旧快照文件保留。SRC-072 备注里"`Effective` 日期即快照文件名中的日期"一句改为分前后两种命名。

### 1.2 正文有变化的（事项 2）

没有。136 页条文文字与此前快照一致，不影响 `packages/engine/src/new-zealand-*.ts` 与 `packages/policy-data` 的新西兰参数。（brief 写的 `packages/engine/src/new-zealand-full/` 目录不存在，新西兰引擎在 `packages/engine/src/new-zealand-*.ts`。）

| 来源 | 页数 | 正文变化 | 是否影响规则 |
|---|---|---|---|
| SRC-072 | 6（7 个旧快照） | 无 | 不影响：RV2.5、RV2.10、RV1.15、R5.66、RV1.5、RV1.20 文字与生效日不变 |
| SRC-230 | 22 | 无 | 不影响：同上 |
| SRC-233 | 2（A6.10、A6.11） | 无 | 不影响 |
| SRC-235–246、251、252 | 106 | 无（含换号的 9 页） | 不影响：换号只是新站编号，条文与生效日相同 |

### 1.3 给用户看的链接（事项 3）

- 给人看的地址用 `https://opmanual.immigration.govt.nz/#/showid/<id>`。新站路由里 `#/showid/<id>` 会跳到 `#/home/<id>/10/11`（片段里的站内链接也用 `#showid/<id>`），在浏览器里用 R5.125（91965）验证过：打开后跳到该编号的 `#/home/<id>/10/11` 页面，显示该条与 `Effective 12/11/2026`。
- 没有用跳转页给的 `#/home/<id>/10/11`：仓库的敏感信息检查把其中的 `/home/<数字>/` 当成本机路径（`local-path` 规则）拦下提交；brief 不允许改放行清单，所以换成同样有效的 `#/showid/<id>`。
- 改动：`apps/web/lib/sources.ts` 16 条；`docs/SOURCES.md` 正文里的旧链接；`docs/research/2026-11-20-six-country-research.md` 1 条；`docs/tasks/reports/84-nz-rules.md` 6 条。`docs/tasks/reports/120-source-check.md` 里的旧地址是在描述迁址本身，保留。`apps/web/test/policy-page.test.tsx` 断言 `sources.ts` 的地址出现在登记行里，所以登记行 URL 列末尾加了"网页版：<地址>"（核对脚本按快照逐个用备注映射，不受这个多出来的地址影响）。

### 1.4 同批其他新西兰来源（事项 4）

- **SRC-247**（ird.govt.nz）：此前快照页头带"Planned system test"横幅（11-28 15:00 至 11-29 09:00 停机），现在横幅已撤下，文本节点只少了这 3 段，其余相同（183 天、325 天、永久住所测试等）。刷新为 `2026-11-29-nz-ird-tax-residency.html`，不影响规则。
- **SRC-073 宗教工作者居民签证页**：现在用命令行取得到完整页面（200，约 855 KB；以前是 Incapsula 拦截）。此前的浏览器节选里每一段文字在完整页面里都原样存在。换成完整快照 `2026-11-29-nz-religious-worker-resident-visa.html`，去掉该快照的 dynamic 标记。两次请求字节不同（页尾 Incapsula 脚本地址的参数），文字相同，核对结果为 markup-only。不影响规则。
- **SRC-070、071**（legislation.govt.nz）：现行版页面、`whole.html`、PDF（`/en/2026-06-06.pdf`）与 XML（`/subscribe/…/latest/DLM443684.xml`）全部返回 AWS WAF 202 空响应，换浏览器 User-Agent 也一样；`api.legislation.govt.nz` 要 API key。保持原状（dynamic），URL 见 §3。

### 1.5 对照第三方指南的两条核实项（事项 5）

**(a) 澳大利亚公民的在境天数。** 确有其事，已实现。

- 原文：Citizenship Act 1977 s8(2)(a)–(b)（SRC-070 快照，Version as at 6 June 2026）要求"entitled in terms of the Immigration Act 2009 to be in New Zealand indefinitely"，在境天数只算有这项资格的日子；s8 没有针对澳大利亚人的特别规定。DIA Citizenship Guidance（SRC-231，2026 年 10 月版）p8 1(a)：澳大利亚公民、获发新西兰居民签证的澳大利亚永久居民明确符合 s8(2)(a)；p9 2(a)：在境按"present in New Zealand with the right to remain indefinitely"计算。govt.nz 在境要求页（SRC-073，2026-11-29 重抓与快照文字一致）单列澳大利亚公民或永久居民。R5.30.1（SRC-252）：持澳大利亚护照、澳大利亚永居或居民返程签证的人在入境时获发居民签证。
- 问题：问卷无法表明居留依据是澳大利亚身份。引擎把"居民签证获批日"当成一张有两年旅行条件的居民签证，2 年后出境即判失效，此后的在境天数不再计，`NZ-P3-1-STATUS` 判 NOT_MET；而澳大利亚人每次入境都会重新获发居民签证。
- 改动：入籍问题新增 `australianBasis`（"凭澳大利亚公民身份或澳大利亚永久居民签证在入境时获发居民签证"）。为是时：`NZ-P3-1-STATUS` 的居留资格判满足（仍可由"无限期居留权已确认"覆盖，s49 条件照常核对）；`NZ-P3-1-PRESENCE` 按首次入境获发居民签证之日起、不在行程内的日子计算（出入境当天计入，与原算法一致），不套用旅行条件失效；人在境外且没有返回日时为 UNKNOWN。s8(7) 的 20 个月 450 天也用同一算法。`NZ-P3-1-STATUS` 的来源加 SRC-231 p8，说明里写了澳大利亚情形。
- 其他"按特殊方式计算在境天数的人群"（s8(4)(b) 库克群岛、纽埃、托克劳，s8(5)–(6) Crown service，s8(7) 例外情形，s9 随父母入籍的子女）问卷原来就有（`presenceException`、`parentCitizenOrAboutToBe`），不改。
- 测试：引擎 `counts presence for Australian citizens and residents from their first resident visa on arrival (s8(2)(b), SRC-231 p8)`（2019-01-01 起，2021–2026 每年 3 月出境 30 天：不答为 NOT_MET；答是则资格、在境与路径都 MET；最后一年离开 125 天为 MET、126 天为 NOT_MET；首张居民签证在 2022-06-01 为 NOT_MET；人在境外无返回日为 UNKNOWN）。网页 `an Australian basis counts every day present since the first resident visa on arrival`（本机结果与分享链接回读一致）。

**(b) 保护令解除后的品格审查。** 确有其事，已实现；但依据不是 brief 写的 Immigration Act ss15–17 与 A5。

- Immigration Act ss15–17：现行文本取不到（WAF），用 Operational Manual A5.20（新快照 `2026-11-29-nz-opmanual-35057.html`，转述 ss15、16、17）核对：签证的排除情形是特定刑期、驱逐、禁止入境、部长有理由相信的风险等，没有保护令；A5.25、A5.30、A5.35 同样没有。引擎的签证品格本来就不涉及保护令，不改。
- 引擎里"有保护令一律不合格"的是**入籍**品格（`NZ-P3-3`）。DIA 指引（SRC-231）p15 Family violence：家暴施害者在承担责任、处理成因、"any protection order has been discharged"、暴力确已过去之前不符合 good character；p16 把曾被签发保护令列为须请申请人解释的不利信息。即：保护令仍有效时不合格；解除后回到个案判断。
- 改动：选项 `protection-order` 拆成 `protection-order-in-force`（"有仍然有效的保护令"，NOT_MET）与 `protection-order-discharged`（"曾有保护令，已解除"，UNKNOWN，沿用 PD-223）。旧草稿与旧分享链接里的 `protection-order` 不知道是否仍有效，回读时清空该题，改为未答（结果为 UNKNOWN），让用户重答。
- 测试：引擎 `keeps a protection order in force as a bar and sends a discharged one to review (SRC-231 pp15–16)`；原有儿童用例改用新值；网页 `an older "protection order" answer is asked again; the new answers split a bar from a review`（改前格式的分享链接与本机回读一致、该题被清空、三种答案的 `NZ-P3-3`）。

两条都先写测试并确认失败，再改代码。

## 2. 怎么验证的

- 对比脚本（放在 `<scratchpad>`，不进仓库）：136 页逐字符一致；`toc.json` 核对 136 个现行条目；第二次抓取 3 页字节相同。
- 敏感信息检查：`node scripts/check-sensitive.mjs --staged` 退出码 0；三次提交均通过钩子。
- `node packages/policy-data/scripts/check-sources.mjs`（日志 `<scratchpad>/check-sources-149.log`）：Summary 544 unchanged / 89 changed / 291 markup-only / 0 register mismatch / 8 fetch failed（8 个地址失效，都是 uscis.gov、mjusticia.gob.es、cervantes.es）/ 39 dynamic，退出码 1（来自其他国家的 changed）。本任务涉及的来源：136 个 opmanual 快照与 SRC-247 不在 changed、地址失效或 register mismatch 里；SRC-073 宗教工作者页为 markup-only；SRC-070、071 为 dynamic。唯一相关的 changed 是 SRC-233 的 regulation.govt.nz HTML 页（见 §4）。
- 单项测试：引擎新西兰 5 个测试文件 301 项通过；网页 `new-zealand.test.tsx`、`new-zealand-questionnaire.test.tsx`、`policy-page.test.tsx` 通过；`pnpm typecheck` 退出码 0。
- 完整验收 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build`（日志 `<scratchpad>/gate-149.log`）：退出码 0；error-report 3 项、67 项、engine 6176 项（1 项跳过）、game 1616 项、web 1382 项通过，构建生成 84 页。
- e2e：确认端口 4518 空闲后跑 `cd apps/e2e && E2E_PORT=4518 npx playwright test tests/new-zealand.spec.ts tests/new-zealand-game.spec.ts --project=desktop --reporter=line`：7 项通过，退出码 0；服务由 Playwright 随测试启停，跑完端口无监听，已删除 `apps/e2e/test-results`。

## 3. 没做或没验证的

- 命令行取不到、需要协调员在浏览器里取的 URL（SRC-070、071 保持 dynamic）：
  - https://www.legislation.govt.nz/act/public/1977/61/en/latest/ （及 PDF https://www.legislation.govt.nz/act/public/1977/61/en/2026-06-06.pdf ）
  - https://www.legislation.govt.nz/act/public/2009/51/en/latest/ （ss15–17、s71、ss73–74）
- Immigration Act ss15–17 没有直接核对现行法条，用 A5.20 的转述代替。
- 没有在浏览器里看问卷的新题与新选项（只加了一个是否题、改了两个选项的文字）。
- 澳大利亚居留依据只改了入籍路径；永居（RV2.5）、旅行条件（RV3.20.1 的 24 个月变更已有）等路径对这类申请人仍按单一居民签证计算，见 §4。

## 4. 发现与建议

- SRC-233 `2024-09-19-nz-mfr-cris-immigration-fees.html` 与 SRC-234 `2026-06-17-nz-mfr-cris-citizenship-fees-2026.html`：regulation.govt.nz 仍有"Having trouble creating a RegRoom account?"临时横幅（任务 120 报告已记）。这是临时公告，现在刷新会把横幅写进快照、撤下后又报 changed，所以没刷新；建议横幅撤下后再刷新。
- 新站的 `data-modifieddate` 会随发布批次变，可能导致片段字节变化、文字不变，届时报 markup-only，属正常。
- 澳大利亚人申请永久居民签证时，每次入境重新获发的居民签证如何累计 RV2.5 的"持有 24 个月"与在境天数，原文（RV2.5、RV3.20.1）没有直接写，引擎目前仍按单一居民签证处理。建议另开任务核对。
- 敏感信息检查的 `local-path` 规则会把 URL 片段里的 `#/home/<数字>/` 当成本机路径。本任务已经绕开；以后其他单页应用的地址也可能被拦。

## 审核修正（review149-1）

来源：Codex gpt-6.2-sol 第一轮审核（review149-1），5 个问题、1 条风险、1 条建议；按协调员的决定处理。

### 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| 1804 | `Fix: 入籍的澳大利亚居留依据与保护令按审核意见修正（review149-1）` | 问题 1–4、风险、建议（见下） |
| 1805 | `Docs: 迁址说明去掉旧站完整地址，SRC-073 改称完整页面（review149-1）` | 问题 5 |
| 1806 | `Docs: 任务 149 报告补审核修正（review149-1）` | 本节 |

- **问题 1（澳大利亚永久居民离境后被误判）**：原文出处：INZ Australian Resident Visa 页面（新登记 **SRC-575**，快照 `2026-11-29-nz-inz-australian-resident-visa.html`）写明澳大利亚公民或永久居民只能到埠获发居民签证；"each time you leave New Zealand your resident visa will expire"，离境后可申请最长 24 个月的旅行条件变更。SRC-231 p8：澳大利亚公民明确符合 s8(2)(a)；澳大利亚永久居民须"have been issued a New Zealand resident visa"。引擎改动：`australianBasis` 由布尔改为 `none`／`australian-citizen`／`australian-permanent-resident`。公民的居留资格按 p8 判满足（人在境外也一样）；永久居民在模拟日人在新西兰、持永久居民签证，或答"无限期居留权已确认"时为满足，答"否"为不满足；人在境外、到埠签证已随离境失效、又没有确认其他居留依据时，p8 的"曾获发"能否继续成立原文没写，输出 UNKNOWN 并登记 **PD-470**。
- **问题 2（多次获签的用户不知道填哪天）**：新增 `firstAustralianResidentVisaOn`（"首次凭澳大利亚身份到埠获发居民签证的日期"），只在选了澳大利亚身份时出现，提示写明不是最近一张签证上的日期；澳大利亚分支只用这个日期起算，没填为 UNKNOWN。共用的"获批日期"在其他路径里含义不变。
- **问题 3（最早申请日沿用旧模型）**：`australianPresence` 一个函数用前缀和算出当前在境、5 年窗口计数和 10 年内的最早达标日（之后假定只有已填的行程）。当前在境、s8(7) 的 20 个月 450 天、最早申请日 `FUTURE` 与考试适用日（`NZ-P3-4`）都用它。审核的复现：2022-10-01 首次获签、2026-11-23 模拟，没有出境和 2025 年 1 月往返两周两种情况都为 `FUTURE`，日期 2027-05-29。
- **问题 4（受保护的一方会被带入不合格分支）**：选项改为"针对你本人签发的保护令仍然有效"／"曾有针对你本人签发的保护令，已解除"（英文"A protection order against you …"）；新增品格题提示"保护令只算法院针对你本人签发的；你是受保护的一方时不要选"；`NZ-P3-3` 结果说明写明"针对申请人本人签发的保护令（申请人是受保护的一方不算）"，保护令仍有效时另加一句不合格的理由（SRC-231 p15）。
- **风险（有效保护令被 s9A 例外待决掩盖）**：`citizenshipCharacter` 把 s9A 定罪限制、保护令和其他个案审查分开判断，再三值相与：保护令仍有效时，例外待决也为 NOT_MET，说明里同时写出"部长例外申请待决"和"保护令仍有效"。
- **建议**：补了经由本机存储读取旧保护令答案的测试（本机草稿与保存的方案都清空旧值、`NZ-P3-3` 为 UNKNOWN、草稿写回后不再含旧值）。
- **旧值回读**：未上线的布尔 `australianBasis` 在分享链接与本机草稿回读时删除（未答），用户重答；没有做迁移。
- 测试：引擎 `counts presence for Australian citizens from their first resident visa on arrival (s8(2)(b), SRC-231 p8)`、`checks an Australian permanent resident still holds a resident visa on the day (SRC-231 p8, SRC-575)`（11-10 离境、12-01 返回、11-23 模拟：永久居民为 UNKNOWN 且带 PD-470；确认有居留依据为 MET；答否为 NOT_MET；人在新西兰或持永居签证为 MET；公民在境外为 MET）、`projects the earliest Australian date on the same count as presence today`（含首次获签 2023-01-01、预测日 2027-08-29 晚于考试日 2027-07-01 时 `NZ-P3-4` 为 UNKNOWN）、`keeps a protection order against the applicant in force as a bar and sends a discharged one to review (SRC-231 pp15–16)`（含中英文说明）、`reflects an order in force even while a s9A conviction exception is pending`。网页 `an Australian basis counts every day present since the first resident visa on arrival, asked separately`（按审核复现：共用获批日期填最近一张签证为 NOT_MET；选澳大利亚公民并填首次日期为 MET；本机结果与分享链接回读一致；选"都不是"时首次日期题隐藏）、`an earlier yes-or-no Australian answer reads back unanswered`、`protection order answers and results name an order made against the applicant`、`an older protection order answer in a local draft or saved scenario is asked again`。
- 先写测试后改代码的情况：引擎五项都先确认失败再改。网页的文案断言是在改完中英文文字后补写的，所以没有先失败；本机存储迁移测试一写就通过（这一行为已在上一轮实现，这次是补覆盖）。
- **问题 5**：(a) SOURCES.md 迁址说明与本报告 §1.1 改为"旧站 immigration.govt.nz 上 opsmanual 路径"这类描述。全库搜旧站完整地址（命令见 §2）排除 `docs/tasks/reports/120-source-check.md` 后没有结果；那份是已合并任务 120 的历史报告，按协调员决定不改。(b) SRC-073 表格的"Religious Worker Resident Visa 页面（节选）"改为"（完整页面）"。

### 2. 怎么验证的

- 引擎新西兰 5 个测试文件 304 项、网页 `new-zealand.test.tsx`／`new-zealand-questionnaire.test.tsx`／`policy-page.test.tsx` 54 项、`new-zealand-game.test.tsx` 17 项通过；`pnpm typecheck` 退出码 0。
- 完整验收 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build`（日志 `<scratchpad>/gate-149-review1.log`）：退出码 0；error-report 3 项、67 项、engine 6179 项（1 项跳过）、game 1616 项、web 1385 项通过，构建生成 84 页。
- e2e：端口 4518 确认空闲后跑新西兰两份 spec（日志 `<scratchpad>/e2e-149-review1.log`）：7 项通过，退出码 0；跑完端口无监听，已删除 `apps/e2e/test-results`。
- 全库搜旧站完整地址：`git grep -n "immigration.govt.nz/""opsmanual" -- . ':!docs/tasks/reports/120-source-check.md'`（搜索词在 shell 里拼接，报告本身不含完整的字面串）。这一句当时写成完整字面串，命中了本报告自己的两处命令文本，review149-2 指出后改写，见下一节。

### 3. 没做或没验证的

- 永久居民离境后申请变更旅行条件（RV3.20.1）的情形，问卷没有单独的题，用"无限期居留权已确认"表达；永居签证（RV2.5）路径对澳大利亚人仍按单一居民签证计算（见 §4）。
- 新题的页面没有在浏览器里做视觉检查。

### 4. 发现与建议

- PD-470 的口径（离境后的澳大利亚永久居民是否仍按"曾获发"认定）可向 DIA 求证。

## 审核修正（review149-2）

来源：Codex gpt-6.2-sol 第二轮审核（review149-2），3 个问题、1 条风险、1 条建议；按协调员的决定处理。

### 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| 1807 | `Fix: 澳大利亚永久居民的入籍居留资格按日期判断（review149-2）` | 问题 1、2 与建议 |
| 1808 | `Docs: 任务 149 报告补审核修正（review149-2）` | 问题 3、风险、本节 |

- **问题 1、2（居留资格只按模拟日当下的答案判断）**：新增 `australianEntitlementAt(ctx, r, c, on)`，按某一天求 s8(2)(a)。依据：SRC-231 p8（公民明确符合；永久居民须"have been issued a New Zealand resident visa"），SRC-575（到埠获发，每次离境即失效）。判断顺序：
  1. 答了"无限期居留权已确认"时按答案；
  2. 澳大利亚公民，或该日已持永久居民签证，为满足；
  3. 没填首次到埠获签日为 UNKNOWN；首签日晚于该日为不满足（这一依据还不成立）；
  4. 该日落在已填境外行程内（离境之后、返回之前）为 UNKNOWN（PD-470）；
  5. 该日就是模拟日时，人在新西兰为满足，位置不明为 UNKNOWN；以后的日子，人在境外且没有返回日为 UNKNOWN，否则为满足。

  当前判断（`NZ-P3-1-STATUS`）、最早申请日预测、考试适用日（`NZ-P3-4`）都调用它。预测只取在境天数达标、且该日居留资格为满足的日子，所以会跳过境外行程内的日子。对比页改日期时引擎按新日期重算：行程先于"人在境内"的答案判断，所以不沿用原来的境内答案。澳大利亚公民不受影响。
- **建议**：从结果页的链接进入对比页、只改日期的回归（审核的复现：首签 2022-10-01，模拟日 2026-11-23，计划 2027-05-20 离境、2027-06-02 返回）。
- 表驱动测试（引擎 `Australian entitlement on the day: %s, %s, other basis %s`；模拟日 2026-11-23；"已填行程内"为 2026-11-10 离境、2026-12-01 返回；"首签之前"为 2026-12-01 才首次到埠获签，模拟日人在新西兰持其他签证；永居签证 2024-01-01 获批）：

  | 身份 | 该日位置 | 其他依据：无 | 永久居民签证 | 已确认无限期居留权 |
  |---|---|---|---|---|
  | 澳大利亚公民 | 境内 | MET | MET | MET |
  | 澳大利亚公民 | 已填行程内 | MET | MET | MET |
  | 澳大利亚公民 | 首签之前 | MET | MET | MET |
  | 澳大利亚永久居民 | 境内 | MET | MET | MET |
  | 澳大利亚永久居民 | 已填行程内 | UNKNOWN（PD-470） | MET | MET |
  | 澳大利亚永久居民 | 首签之前 | NOT_MET | MET | MET |

  公民一列按 SRC-231 p8 直接满足。公民在"首签之前"时，在境天数仍从首签日起算，这张表只看居留资格一项。
- 其他测试：引擎 `projects a permanent resident past a listed trip abroad on the projected date (review149-2)`（永久居民 `FUTURE`、2027-06-02；公民 `FUTURE`、2027-05-29；同一答案在 2027-05-20、05-29、06-02 评估分别为 MET、UNKNOWN、MET）；网页 `the comparison page reassesses an Australian permanent resident on a trip planned past the projected date (review149-2)`（结果 `FUTURE`／2027-06-02；对比页改到出境日为 `FUTURE`／2027-06-02，境外日为 UNKNOWN 且在境 MET，返境日为 MET；三次对比校验都无错误；本机结果与分享链接回读一致）。
- 先写测试的情况：表中只有"永久居民 × 首签之前 × 无"一格在改前失败，其余 17 格的行为上一轮已经正确，这次是补覆盖。预测测试改前失败。网页对比页回归是在引擎改好后写的，我把引擎文件临时换回改前的版本重跑，确认它失败，再换回。
- **问题 3（旧地址搜索结果无法复现）**：上一节写的搜索命令里带了完整旧地址，排除任务 120 报告后仍命中本报告自己的两行。已改为描述和拼接写法 `git grep -n "immigration.govt.nz/""opsmanual" -- . ':!docs/tasks/reports/120-source-check.md'`：shell 会把两段拼成完整搜索词，文件里却没有完整的字面串。现在复跑无结果，退出码 1。

### 2. 怎么验证的

- 引擎 `new-zealand-resident.test.ts` 94 项通过（含表的 18 格）；网页对比页回归通过；引擎 `tsc --noEmit` 通过。
- 上面的拼接搜索命令无结果。
- 完整验收 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build`（日志 `<scratchpad>/gate-149-review2.log`）：退出码 0；error-report 3 项、67 项、engine 6198 项（1 项跳过）、game 1616 项、web 1386 项通过，构建生成 84 页。
- e2e：端口 4518 确认空闲后跑新西兰两份 spec（日志 `<scratchpad>/e2e-149-review2.log`）：7 项通过，退出码 0；跑完端口无监听，已删除 `apps/e2e/test-results`。

### 3. 没做或没验证的

- **风险（已获批旅行条件变更、只填了签证上的旅行条件到期日）**：按协调员决定不建模。澳大利亚永久居民离境后已获批 RV3.20.1 旅行条件变更的，用户需要答"无限期居留权已确认"；只填了签证上的旅行条件到期日、没答这一项时，人在境外的那几天仍为 UNKNOWN（PD-470）。
- 新题的页面没有在浏览器里做视觉检查。

### 4. 发现与建议

- 对比页改日期时，问卷里"目前是否在新西兰"的答案仍是原模拟日的答案。入籍路径已经先按行程判断；其他读取这项答案的路径（旅行条件、永居）在对比日落在行程内时是否需要同样处理，建议另开任务核对。

## 审核修正（review149-3）

来源：Codex gpt-6.2-sol 第三轮审核（review149-3），1 个问题、1 条建议。本分支已由协调员合入最新 main（HEAD `9bdc712b`），在此之上修改。

### 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| 1809 | `Fix: 某一天是否在新西兰按行程统一求值，对比页改日期时不再沿用原日期的位置答案（review149-3）` | 问题与建议 |
| 1810 | `Docs: 任务 149 报告补审核修正（review149-3）` | 本节 |

- **问题（原模拟日人在境外，对比页改到返境日及以后仍为 UNKNOWN）**：新增引擎函数 `nzLocationOn(trips, answeredOn, answeredInNz, on)`，回答"某一天人在不在新西兰"。居留资格（`australianEntitlementAt`）、在境天数与最早申请日预测都用它；对比页改日期时也用它重写位置答案，包括"目前是否在新西兰"，以及填了的话宗教工作者和递交地点里的同一问。口径：
  1. 该日在已填行程内（离境之后、返回之前）→ 境外；
  2. 该日是某段行程的离境日或返回日 → 境内（与在境天数把出入境当天计为在境一致）；
  3. 原模拟日答"在新西兰"，或原模拟日落在某段已填行程内 → 行程外的日子都是境内（之后假定只有已填的行程）；
  4. 原模拟日答"不在新西兰"（或没答），又没有已填行程覆盖原模拟日 → 原模拟日及以后位置未知；原模拟日之前，最后一段已填行程返回日之后的日子也未知（不知道哪天离开）；
  5. 答案与行程矛盾时（答在境内但原模拟日落在行程内）以行程为准。问卷现在没有校验这一项矛盾；入籍的居留资格在上一轮已经按"行程优先"判断，这次统一沿用。
- 在境天数：计数范围内只要有一天位置未知，该段计数就为未知（UNKNOWN），不再把整个在境计算挂在"模拟日人是否在境内已知"上。
- **建议**：补了从原模拟日人在境外开始的对比回归（下表）。
- 表驱动测试（网页 `comparison date from %s: %s as %s gives entitlement %s, presence %s, pathway %s (review149-3)`；原模拟日 2026-11-23，首次到埠获签 2019-01-01，2021–2026 每年 3 月出境 30 天；从结果页链接进入对比页，只改日期，校验无错误，本机结果与分享链接回读一致）：

  | 起点（原模拟日） | 对比日 | 身份 | 居留资格 | 在境天数 | 路径 |
  |---|---|---|---|---|---|
  | 境内；2026-12-10 至 2027-01-05 出境 | 2026-11-30（行程前） | 永久居民 | MET | MET | MET |
  | 同上 | 2026-12-20（行程中） | 永久居民 | UNKNOWN（PD-470） | MET | UNKNOWN |
  | 同上 | 2027-01-05（返境当天） | 永久居民 | MET | MET | MET |
  | 同上 | 2027-01-06（返境次日） | 永久居民 | MET | MET | MET |
  | 境外；2026-11-10 至 2026-12-01 出境 | 2026-11-05（行程前） | 永久居民 | MET | MET | MET |
  | 同上 | 2026-11-25（行程中） | 永久居民 | UNKNOWN（PD-470） | MET | UNKNOWN |
  | 同上 | 2026-12-01（返境当天） | 永久居民 | MET | MET | MET |
  | 同上 | 2026-12-02（返境次日） | 永久居民 | MET | MET | MET |
  | 境外，没有已填行程覆盖 | 2026-11-30 | 永久居民 | UNKNOWN | UNKNOWN | UNKNOWN |
  | 境内；2026-12-10 至 2027-01-05 出境 | 2026-12-20（行程中） | 公民 | MET | MET | MET |
  | 境外；2026-11-10 至 2026-12-01 出境 | 2026-11-25（行程中） | 公民 | MET | MET | MET |
  | 同上 | 2026-12-02（返境次日） | 公民 | MET | MET | MET |
  | 境外，没有已填行程覆盖 | 2026-11-30 | 公民 | MET | UNKNOWN | UNKNOWN |

  哪些日期能从行程推断位置：表里前 8 行和公民的前 3 行都能（行程内为境外，出入境当天与行程外为境内）。最后两行的起点是"境外而没有已填行程"，原模拟日及以后的位置推断不出，只有公民的居留资格不依赖位置。上一轮引擎里按模拟日的 18 格表保留不变，仍通过。
- 先写测试的情况：13 行先写，改前 4 行失败（审核复现的返境当天和次日、从境外起点往前改到行程前的一天、公民返境次日），其余 9 行改前已经通过。

### 2. 怎么验证的

- 引擎新西兰 5 个测试文件 323 项、网页新西兰与对比页相关测试 127 项通过；引擎与网页 `tsc --noEmit` 通过。
- 完整验收 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build`（日志 `<scratchpad>/gate-149-review3.log`）：退出码 0；error-report 3 项、67 项、engine 6295 项（1 项跳过）、game 1617 项、web 1425 项通过（数量包含合入的 main），构建生成 84 页。
- e2e：端口 4518 确认空闲后跑新西兰两份 spec（日志 `<scratchpad>/e2e-149-review3.log`）：7 项通过，退出码 0；跑完端口无监听，已删除 `apps/e2e/test-results`。

### 3. 没做或没验证的

- 问卷没有校验"目前是否在新西兰"与已填行程的矛盾；引擎和对比页按"行程优先"处理，没有加提示。
- 对比页重写位置答案后，旅行条件和永居路径读到的也是新日期的位置。现有测试全部通过，但没有为这两条路径单独补改日期的用例。
- 页面没有在浏览器里做视觉检查。

### 4. 发现与建议

- 问卷可以考虑加一条校验：答"在新西兰"时，模拟日不应落在某段已填行程内（反之亦然）。

## 审核修正（review149-4）

来源：Codex gpt-6.2-sol 第四轮审核（review149-4），1 个问题（上一轮"对比页重写位置答案"带出来的回归）、1 条建议。

### 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| 1811 | `Fix: 对比页改日期时保留宗教工作者的境内递交答案（review149-4）` | 问题与建议 |
| 1812 | `Docs: 任务 149 报告补审核修正（review149-4）` | 本节 |

- **问题**：上一轮对比页改日期时，只从递交地点和"目前是否在新西兰"读取原日期的位置；推断不出新日期的位置时，又把宗教工作者自己的"递交时在新西兰"改成了空值。现在改为：
  - 原日期的位置按引擎同样的顺序读取（`new-zealand-full.ts`）：先看通用递交地点；没填时，"目前是否在新西兰"和宗教工作者"递交时在新西兰"两者一致才用；
  - 行程能推断新日期的位置时，只重写用户答过的那几项；推断不出时，所有答案保留原样，不再写入空值。
- 读取位置答案的路径与回归（网页 `moving the comparison date by one day keeps the %s conclusion (review149-4)`：从结果链接进入对比页，模拟日 2026-11-23 改到 2026-11-24，对比校验无错误，路径状态与每一项条件的状态改前改后一致，本机结果与分享链接回读一致）：

  | 路径 | 读取的位置答案 | 回归用的场景 | 改前（上一轮代码） |
  |---|---|---|---|
  | 入籍 `NZ-CITIZENSHIP` | "目前是否在新西兰"（无递交地点时）；澳大利亚身份另按行程 | 2020 年获签、今年出境 166 天、答在境内 | 通过 |
  | 永居 `NZ-PRV` | 同上 | 2020 年获签、无出境、答在境内 | 通过 |
  | 旅行条件 `NZ-TRAVEL` | 同上 | 当天境内获签、首次入境 | 通过 |
  | 居民类签证的通用递交条件（以伴侣 `NZ-P7` 为例） | 通用递交地点 `filingFromOverseas` | 伴侣类、递交地点答在境内 | 通过 |
  | 宗教工作者 `NZ-P10` | 通用递交地点；没填时用宗教工作者"递交时在新西兰" | 审核复现：只选宗教工作者，该路径答在境内，递交地点留空；另断言 `NZ-P10-1` 为 MET | 失败（`NZ-P10-1` 由 MET 变 UNKNOWN） |

  其他居民类别（技术移民、绿名单、护理与运输、父母、投资）的通用递交条件读同一个递交地点答案，与伴侣路径同一处代码，没有逐条加用例。旧草稿里绿名单的 `filingFromOverseas` 不在现在的问卷字段里，回读时会被清掉，对比页不再处理它。
- 先写测试的情况：五条回归先写，改前只有宗教工作者一条失败（审核复现），其余四条改前就已通过，是补覆盖。上一轮的 13 行对比表照常通过。

### 2. 怎么验证的

- 网页新西兰与对比页相关测试 132 项通过；网页 `tsc --noEmit` 与 ESLint（改动文件）通过。
- 完整验收 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build`（日志 `<scratchpad>/gate-149-review4.log`）：退出码 0；error-report 3 项、67 项、engine 6295 项（1 项跳过）、game 1617 项、web 1430 项通过，构建生成 84 页。
- e2e：端口 4518 确认空闲后跑新西兰两份 spec（日志 `<scratchpad>/e2e-149-review4.log`）：7 项通过，退出码 0；跑完端口无监听，已删除 `apps/e2e/test-results`。

### 3. 没做或没验证的

- 技术移民、绿名单、护理与运输、父母、投资各路径没有逐条加改日回归。它们和伴侣路径读同一个递交地点答案、走同一段代码。
- 页面没有在浏览器里做视觉检查。

### 4. 发现与建议

- 无新增。
