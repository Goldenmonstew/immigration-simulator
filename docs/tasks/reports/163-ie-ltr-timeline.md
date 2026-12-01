# 任务 163 · 爱尔兰 Long Term Residency 许可时间线

## 1. 做了什么

**建议的 commit**  `Feat: 按许可时间线核对爱尔兰 LTR 与新冠自动延期（任务 163）`（PROGRESS 2380）。

| 内容 | 文件 |
|---|---|
| 公告生效日、到期窗口和延长期限由入籍与 LTR 共用。LTR 首办 C01 按主申请人的合格登记累计，C07 按家属和主申请人的合格时间交集累计。普通间隔不计，重叠日期只算一次，计时截至模拟日前一天。 | `packages/engine/src/{index.ts,ireland.ts,ireland-full/common.ts,ireland-full/ltr.ts}`、`packages/policy-data/src/{index.ts,parameters/ireland-2026-11.ts}` |
| 首办问卷按路径及原登记的日期显示可选的延期证据。明确确认、明确否认及缺答分别处理。证据绑定作答时的原登记起止日。改模拟日按当时的公告及已累计居住重新评估，改登记日期保留原证据，留待日期匹配或重新作答。分享过滤复用问卷的适用判断。 | `apps/web/app/ireland/simulate/fields.tsx`、`apps/web/i18n/countries/ireland-form.ts`、`apps/web/lib/{ireland-draft.ts,ireland-fields.ts,ireland-policy.ts,sources.ts}` |
| 新增计时、问卷、旧草稿和分享回归，登记来源与待定细节。 | `packages/engine/test/ireland-ltr-timeline.test.ts`、`apps/web/test/ireland-ltr-compat.test.tsx`、`apps/web/test/fixtures/ireland-task163-main.json`、`docs/{SOURCES.md,pending-details.md,tasks/reports/163-ie-ltr-timeline.md}`、`PROGRESS.md` |

### 原文定位

| 来源 | 原文位置与实现依据 |
|---|---|
| SRC-398 | ISD LTR 指引 Conditions、Which stamps count、重叠示例、家属 FAQ，申请表 §2.2（p5）。以登记的护照章或 IRP 日期累计合格时间，原许可依据决定合格性，主申请人与家属须同期合法居住。[ISD 指引](https://www.irishimmigration.ie/my-situation-has-changed-since-i-arrived-in-ireland/long-term-residency/) |
| SRC-567、SRC-685 | 各次公告的公布日、到期窗口、延长期限及原条件沿用。第九次纳入此前已延期的许可并延至 2022-05-31。现有入籍参数直接复用。企业部汇编的 2021-12-17 公告及 2021-12-24 通知独立核对了最后一次期限和条件。[企业部公告汇编](https://enterprise.gov.ie/en/what-we-do/workplace-and-skills/employment-permits/latest-updates/archived-employment-permits-notices.html) |
| SRC-568、SRC-684 | Dáil 2022-03-08 PQ 455 [12988/22]，XML paras 5326–5329。自动延期沿用原条件，合格延期日计入 LTR，60 个月可来自多段登记。para 5330 的 CSEP 两年表述未用于替换 ISD 的 LTR 门槛，ISD CSEP FAQ 在两年处说明 Stamp 4 转换。[PQ 455 官方 XML](https://data.oireachtas.ie/akn/ie/debateRecord/dail/2022-03-08/writtens/mul@/dbsect_422.xml) |
| SRC-567、SRC-686、PD-555 | ISD 12 月 FAQ Q9–10（p7）和 EMN §3.3（PDF p77、印刷 p48）确认第四次公告日期。FAQ Q114（pp29–30）确认到期窗口及从各自到期日起延长一个月。个案缺证的日期只进入可能计时，决定门槛时为 `UNKNOWN`。[ISD FAQ 存档副本](https://web.archive.org/web/20241107083812id_/https://www.irishimmigration.ie/wp-content/uploads/2021/12/Impact-of-COVID-19-on-Immigration-and-International-Protection-FAQs-Dec-21.pdf#page=29) |

### 与 origin/main 的差异

`5cd64678294a1b8b050d2a499bd53a2de67c3e5b` 已按 LTR 专用登记时间线去重算月，普通许可列表无法提供所有 Stamp 4 的 LTR 依据。此次继续使用 LTR 专用记录，为会影响首办 C01／C07 的历史期间补自动延期。原许可不合格的时间仍无法计入。已确认的延期可依 PQ 455 计入，后来是否发新卡不作为单独门槛。原时间线缺失的旧输入及只有总月数的载荷维持 `UNKNOWN`，明确没有任何登记则按既有逻辑判断。入籍、Stamp 5、LTR 续期及其余路径沿用现有口径。

## 2. 怎么验证的

- 修改前核对 `git ls-remote origin refs/heads/main`、`git rev-parse HEAD origin/main`，两者均指向上述提交。用当时的引擎和 Web 入口导出四组旧输入的逐项状态、完整检查摘要哈希及原编码链接。回归 `matches origin/main check by check for $name` 比较引擎、本地草稿、`#s=` 和 `#draft=` 回读，并覆盖中英文。历史空档样本只排除本次有意改变的 C01／C07 与相关路径汇总，再单独断言新状态。
- 引擎用例包括 `principal COVID evidence %s yields %s at the exact 60-month threshold`、`the notice publication date and final expiry bound the time counted`、`the original Stamp/IRP basis controls extension time and a new grant ends it`、`fourth-notice coverage %s yields %s for C01`、`dependant overlap requires coverage on both timelines (%s, %s)`、`a changed registration date leaves the original %s evidence unresolved`。
- Web 用例包括 `LTR COVID evidence is shown and shared only for the matching first application and dated record`、`moving the LTR date preserves evidence and counts only residence accrued by filing`、`stored records and old-format envelopes reject invalid COVID evidence %j`、`an older payload with a registration total and no dated proof stays readable and unknown`。游戏已有回归检查存档回读及结局链接到结果页。
- 已用 SHA-256 复核 SRC-398 指引、申请表与 SRC-567 第九次公告现有快照。在线重新下载的 PQ 455 XML 与私有快照逐字节一致，另两份下载的 SHA-256 已登记。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码 0。引擎 6,846 通过、1 跳过，游戏 1,632、Web 2,664、政策数据 67、错误报告 3、仓库脚本 34 通过。补齐网页来源链接表后，政策页及 LTR 定向复测 19 通过。
- `pnpm -r --workspace-concurrency=1 --filter web... build` 退出码 0。已核对爱尔兰问卷和政策静态产物及政策页的 SRC-684 链接。`git diff --check` 通过。

## 3. 没做或没验证的

- Git 暂存、提交、浏览器视觉检查与 e2e 交给统筹，e2e 端口 4534。
- ISD 指引、申请表和第九次公告的原站直取返回 403。联网核对了 ISD 官方页面及申请表索引的原文，另核对 SRC-398、SRC-567 的现有快照及可直取的官方 PQ 455 与企业部汇编。第四次公告新闻稿仍未取得，其日期、窗口和长度由 SRC-567 FAQ Q9–10、Q114 确认。

## 4. 发现与建议

- 私有快照路径拒绝写入。`<scratchpad>/ie-ltr-163/` 保留 `2026-12-01-ie-pq-455-covid-extension-ltr.xml`、`2026-12-01-ie-dete-archived-employment-notices.html`、`2022-07-20-ie-emn-migration-report-2020.pdf`。PQ 455 已有同字节快照，另两份交由统筹归档。
- SRC-567 的 2022-05-27 声明说明最后一次延期后的及时递交续签安排。PQ 455 确认的是已公告的自动延期，后续续签回执如何计入 LTR 无明示依据，留作以后核对。

## 审核修正（review163-1）

### 1. 做了什么

**建议的 commit** `Fix: 修正爱尔兰 LTR 延期、家属计时与分享证据（review163-1）`（PROGRESS 2381）。

- 引擎与政策参数 — `packages/engine/src/{index.ts,ireland.ts,ireland-full/ltr.ts}`、`packages/policy-data/src/{index.ts,parameters/ireland-2026-11.ts}`。第四次延期按 SRC-567 ISD FAQ Q9–10（p7）及 Q114（pp29–30）核对。已确认的覆盖可计入，个案缺证仍可能为 `UNKNOWN`。同依据且完全包含的重叠凭证只去重，能辨认的新许可仍截断原延期。
- 家属 C07 按 SRC-398 Introduction 和家属 FAQ 第 2 项，只计以该主申请人的配偶或受抚养家属身份合法居住的时间，并与主申请人的合格时间求交。每段家属登记可填写身份居住的实际开始日或明确确认整段不符合。证据绑定原登记起止日。旧档没有该项时，已有日期不足以证实达标的结果维持或变为 `UNKNOWN`，不会因旧时间线而新增 `MET`。
- 问卷与分享 — `apps/web/app/ireland/simulate/fields.tsx`、`apps/web/i18n/countries/ireland-form.ts`、`apps/web/lib/{ireland-draft,ireland-fields}.ts`。问卷、分享和引擎共用日期证据适用范围。改登记日期或模拟日后，本地草稿保留原答案，分享和请求只采用当前有效的证据。家属身份日期与自动延期分别核对，明确否认与缺答分别处理。
- 回归与记录 — `packages/engine/test/{ireland-full,ireland-ltr-timeline}.test.ts`、`apps/web/test/ireland-ltr-compat.test.tsx`、`apps/web/test/fixtures/ireland-task163-main.json`、`docs/{SOURCES,pending-details}.md`、`docs/tasks/reports/163-ie-ltr-timeline.md`、`PROGRESS.md`。按 SRC-567 司法部 2022-05-27 声明登记 PD-555。最后一次自动延期后的登记空档若可能决定门槛，输出 `UNKNOWN`，可能范围截至下一次登记或模拟日的前一天。

### 2. 怎么验证的

- 用与远端一致的 `origin/main`（`f118aa57`）运行原版本引擎、`draftStorage` 与 `encodeDraft`，生成五组旧草稿、旧链接和逐项结果。对照两种链接片段及中英文结果，保留本次有意改变的检查例外。旧家属案例覆盖原 `MET` 因缺身份材料变为 `UNKNOWN`，也覆盖较晚结婚的旧档原 `NOT_MET` 变为 `UNKNOWN`。
- 引擎回归覆盖第四次延期窗口、个案缺证、成为家属前后的日期、同一许可的重叠记录及最后一次延期后的续签空档。Web 表驱动回归覆盖三个登记列表，核对显隐、原始分享载荷、请求、回读和引擎对证据的实际读取，并验证原证据从草稿回读后可随日期恢复。
- 复核 SRC-398 指引、SRC-567 12 月 FAQ 和 5 月 27 日声明的现有归档，三项 SHA-256 与登记一致。FAQ 原站 HEAD 返回 403，本次用现有快照第 29–30 页核对 Q114。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码 0，11,318 项通过、1 项跳过。`git diff --check` 和 `node scripts/check-sensitive.mjs --all` 通过。
- `pnpm -r --workspace-concurrency=1 --filter web... build` 退出码 0。核对了问卷和政策静态产物，以及产物中的家属日期证据和续签待确认逻辑。

### 3. 没做或没验证的

- 暂存、提交、浏览器视觉检查与 e2e 由统筹执行。本轮复用已归档文件，无新增快照。

### 4. 发现与建议

- 2022-05-31 后的及时续签回执能否计入 LTR 仍取决于 ISD 的明确指引，已登记 PD-555。推演的等待范围用于判断门槛是否待确认，无法凭这段空档确认个案持有或符合续签回执。

## 审核修正（review163-2）

### 1. 做了什么

- **建议的 commit** `Fix: 限定爱尔兰 LTR 自动延期答案的日期范围（review163-2）`。三个 LTR 登记列表共用评估范围。原「是」或「否」只用于已核对的日期。扩大的范围如果决定 C01 或 C07，结果为 `UNKNOWN`。本地保留改期前的答案，分享仅携带当前评估会读取的日期证据。未记录作答范围的旧答案可回读，评估按缺证处理。依据为 SRC-567 FAQ Q114（pp29–30）、SRC-684 PQ 455（paras 5326–5329）及 SRC-567 的 2022-05-27 声明（以 “If an employee’s Irish Residence Permit” 开头的段落），待定口径记入 PD-555。
  - `packages/engine/src/ireland-full/ltr.ts`、`packages/engine/test/ireland-ltr-timeline.test.ts`、`apps/web/app/ireland/simulate/fields.tsx`、`apps/web/i18n/countries/ireland-form.ts`、`apps/web/lib/ireland-draft.ts`、`apps/web/test/ireland-ltr-compat.test.tsx`、`apps/web/test/fixtures/ireland-task163-main.json`、`docs/pending-details.md`、`PROGRESS.md` 第 2382 项。
- **建议的 commit** `Fix: 为爱尔兰失效的官方 FAQ 提供存档链接（review163-2）`。结果页和政策页显示 SRC-567 Q114 的文件名、版本、题号及页码，并链接标注为「官方地址已失效，存档副本」的 Internet Archive 副本。政策页 Q9–10、Q103 同样指向该存档。核对了爱尔兰参数与来源登记，其他已登记来源中未发现需要替换的失效地址。报告前半段已按 Q114 更新。
  - `apps/web/components/{source-citation,policy-page,result-view}.tsx`、`apps/web/lib/sources.ts`、`apps/web/test/ireland.test.tsx`、`packages/policy-data/src/parameters/ireland-2026-11.ts`、`docs/SOURCES.md`、`docs/tasks/reports/163-ie-ltr-timeline.md`、`PROGRESS.md` 第 2383 项。

### 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码 0，11,343 项通过、1 项跳过。差异与敏感信息检查通过。
- `pnpm -r --workspace-concurrency=1 --filter web... build` 退出码 0。核对了爱尔兰问卷、结果和政策页的静态导出，以及政策页实际生成的存档链接。
- 从与远端一致的 `origin/main`（`e2874c3c`）运行原版引擎、`draftStorage` 和 `encodeDraft`，重新生成五组旧草稿、旧链接和逐项结果。回归对照两种旧链接、中英文输出、三个登记列表的改期及回读，以及结果页和政策页的中英文来源。
- Internet Archive 返回 HTTP 200 和 PDF，下载内容与现有 SRC-567 快照逐字节一致，`shasum -a 256` 与登记值匹配。[FAQ 存档副本](https://web.archive.org/web/20241107083812id_/https://www.irishimmigration.ie/wp-content/uploads/2021/12/Impact-of-COVID-19-on-Immigration-and-International-Protection-FAQs-Dec-21.pdf#page=29)

### 3. 没做或没验证的

- Git 暂存、提交、浏览器视觉检查与 e2e 由统筹执行。本轮复用已有快照。

### 4. 发现与建议

- PD-555 涉及两种无法由现有问卷区分的情形。申请人可能凭及时续签回执留境等候，也可能离境后持新许可返回。等待期是否计入 LTR 仍待官方明确。登记空档决定门槛时保持 `UNKNOWN`，结果说明列出这两种情形。
