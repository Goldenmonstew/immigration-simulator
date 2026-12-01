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
| SRC-567、SRC-686、PD-555 | ISD 12 月 FAQ Q9–10（p7）和 EMN §3.3（PDF p77、印刷 p48）确认第四次公告日期。完整窗口及长度仍缺原公告核对。第四次推定覆盖和缺证的延期只进入可能计时，决定门槛时为 `UNKNOWN`。[EMN 年报](https://emn.ie/wp-content/uploads/2022/07/ARM-2020-Ireland.pdf) |

### 与 origin/main 的差异

`5cd64678294a1b8b050d2a499bd53a2de67c3e5b` 已按 LTR 专用登记时间线去重算月，普通许可列表无法提供所有 Stamp 4 的 LTR 依据。此次继续使用 LTR 专用记录，为会影响首办 C01／C07 的历史期间补自动延期。原许可不合格的时间仍无法计入。已确认的延期可依 PQ 455 计入，后来是否发新卡不作为单独门槛。原时间线缺失的旧输入及只有总月数的载荷维持 `UNKNOWN`，明确没有任何登记则按既有逻辑判断。入籍、Stamp 5、LTR 续期及其余路径沿用现有口径。

## 2. 怎么验证的

- 修改前核对 `git ls-remote origin refs/heads/main`、`git rev-parse HEAD origin/main`，两者均指向上述提交。用当时的引擎和 Web 入口导出四组旧输入的逐项状态、完整检查摘要哈希及原编码链接。回归 `matches origin/main check by check for $name` 比较引擎、本地草稿、`#s=` 和 `#draft=` 回读，并覆盖中英文。历史空档样本只排除本次有意改变的 C01／C07 与相关路径汇总，再单独断言新状态。
- 引擎用例包括 `principal COVID evidence %s yields %s at the exact 60-month threshold`、`the notice publication date and final expiry bound the time counted`、`the original Stamp/IRP basis controls extension time and a new grant ends it`、`the inferred fourth notice leaves a material extension unknown`、`dependant overlap requires coverage on both timelines (%s, %s)`、`a changed registration date leaves the original %s evidence unresolved`。
- Web 用例包括 `LTR COVID evidence is shown and shared only for the matching first application and dated record`、`moving the LTR date preserves evidence and counts only residence accrued by filing`、`stored records and old-format envelopes reject invalid COVID evidence %j`、`an older payload with a registration total and no dated proof stays readable and unknown`。游戏已有回归检查存档回读及结局链接到结果页。
- 已用 SHA-256 复核 SRC-398 指引、申请表与 SRC-567 第九次公告现有快照。在线重新下载的 PQ 455 XML 与私有快照逐字节一致，另两份下载的 SHA-256 已登记。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码 0。引擎 6,846 通过、1 跳过，游戏 1,632、Web 2,664、政策数据 67、错误报告 3、仓库脚本 34 通过。补齐网页来源链接表后，政策页及 LTR 定向复测 19 通过。
- `pnpm -r --workspace-concurrency=1 --filter web... build` 退出码 0。已核对爱尔兰问卷和政策静态产物及政策页的 SRC-684 链接。`git diff --check` 通过。

## 3. 没做或没验证的

- Git 暂存、提交、浏览器视觉检查与 e2e 交给统筹，e2e 端口 4534。
- ISD 指引、申请表和第九次公告的原站直取返回 403。联网核对了 ISD 官方页面及申请表索引的原文，另核对 SRC-398、SRC-567 的现有快照及可直取的官方 PQ 455 与企业部汇编。仍未取得第四次公告原件，推定日期影响门槛时输出 `UNKNOWN`。

## 4. 发现与建议

- 私有快照路径拒绝写入。`<scratchpad>/ie-ltr-163/` 保留 `2026-12-01-ie-pq-455-covid-extension-ltr.xml`、`2026-12-01-ie-dete-archived-employment-notices.html`、`2022-07-20-ie-emn-migration-report-2020.pdf`。PQ 455 已有同字节快照，另两份交由统筹归档。
- SRC-567 的 2022-05-27 声明说明最后一次延期后的及时递交续签安排。PQ 455 确认的是已公告的自动延期，后续续签回执如何计入 LTR 无明示依据，留作以后核对。
