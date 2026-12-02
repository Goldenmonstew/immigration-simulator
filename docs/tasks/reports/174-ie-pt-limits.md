# 任务 174｜爱尔兰 LTR 登记空档与葡萄牙续期分享

## 1. 做了什么

- **`Fix: 区分爱尔兰 LTR 自动延期后的登记空档（任务 174）`**（PROGRESS 2530）。在 `origin/main` 上向主申请人、担保人和家属时间线录入明确否认自动延期、登记仍有长空档的案例，C01／C07 为 `UNKNOWN`。首次 LTR 问卷现按当前登记和空档的起止日期询问整段情况。确认整段离境并以新许可返回，或留境但无有效合格护照章／IRP 且未凭及时续签回执等候时，排除空档。案例扣除空档后为 `NOT_MET`。凭回执等候、缺答、证据日期不匹配和不能用一个答项概括的混合情况，若可能决定门槛则仍为 `UNKNOWN`。问卷、评估和分享用同一空档范围，改期保留本机答项。旧档缺答时结果与 `origin/main` 一致。原文定位为 SRC-398 Conditions、Eligibility、家属 FAQ 第 2 项，以及 SRC-567 司法部 2022-05-27 声明中以 “If an employee’s Irish Residence Permit” 开头的段落。[ISD LTR 指引](https://www.irishimmigration.ie/my-situation-has-changed-since-i-arrived-in-ireland/long-term-residency/) · [司法部续签声明](https://www.gov.ie/en/department-of-justice-home-affairs-and-migration/press-releases/statement-from-the-minister-for-justice-on-the-arrangements-for-the-renewal-and-registration-of-immigration-permissions-post-31-may-2022/)
  - `packages/engine/{src/index.ts,src/ireland-full/ltr.ts,test/ireland-ltr-timeline.test.ts}`、`packages/policy-data/src/{index.ts,parameters/ireland-2026-11.ts}`、`apps/web/{app/ireland/simulate/fields.tsx,i18n/countries/ireland-form.ts,lib/ireland-draft.ts,lib/ireland-fields.ts,test/ireland-ltr-compat.test.tsx}`、`docs/pending-details.md`、`PROGRESS.md`。
- **`Fix: 过滤葡萄牙续期分享中的闲置住房答项并提示核查时点（任务 174）`**（PROGRESS 2531）。用 `origin/main` 编码已确认豁免的普通续期和 ARI 家属续期，复现载荷中的 `residence.accommodation`。新链接按所选手续和引擎共用的规则分支核对证据用途。所有所选路径都用不到住房答项时省略该字段，另有路径使用时保留。本机草稿和旧链接仍可读出原住房答项供改期比较，旧结果逐项一致。原文定位为 SRC-688 附录 art. 98(3)（PDF p79）和 art. 101(2)（PDF p81，印刷 p82）、SRC-689 art. 2（pp4–5）与 arts. 8–9（p9）。[Lei 18/2022](https://files.diariodarepublica.pt/1s/2022/08/16400/0000200137.pdf#page=81) · [Lei 61/2025](https://files.diariodarepublica.pt/1s/2025/10/20400/0000900017.pdf#page=5)
  - **PD-560**。以递交日以外的难民证据复现住房检查为 `UNKNOWN`，并核对原结果说明只有模拟参考日，适用的普通续期及 ARI 家属续期结果页现以中英文说明递交后身份变化的核查日待定。SRC-688 art. 101(2)、SRC-689 art. 2 及 SRC-690 附录 art. 2(1)(j)（p14）、Lei 27/2008 art. 68(1)（p10）均未规定变更时点。引擎检查与 `origin/main` 一致。[Lei 26/2014](https://files.diariodarepublica.pt/1s/2014/05/08500/0260602637.pdf)
  - `packages/engine/src/{index,portugal-full-common,portugal-full-investment,portugal-full-residence}.ts`、`apps/web/{i18n/countries/portugal-module.ts,lib/{country-module,portugal-draft,portugal-fields,portugal-module,share}.ts,test/portugal.test.tsx}`、`docs/{SOURCES,pending-details}.md`、`PROGRESS.md`。
- **`Docs: 登记爱尔兰第四次自动延期通知原件存档（任务 174）`**（PROGRESS 2532）。核对 SRC-567 中 INIS「Updates and Announcements 2020」页的 2020-08-18 通知。2020-08-20 至 09-20 到期的许可以原条件自动延一个月，包括前三次公告所延的许可，与 `covidExtensions` 第四项参数完全一致。向来源登记、参数引用与政策来源链接补入 `2020-08-18-ie-inis-covid-extension-4.html`，SHA-256 为 `c6d40226ed598b2302f5f03f527b37786797b58a057ad75c81d56dfc5977bc58`。与 `origin/main` 相比只增加来源记录，参数值一致。[INIS 原通知存档副本](https://web.archive.org/web/20210923000821id_/http://www.inis.gov.ie/en/INIS/Pages/updates-announcements-2020)
  - `docs/SOURCES.md`、`apps/web/lib/source-pages.ts`、`packages/policy-data/src/parameters/ireland-2026-11.ts`、`PROGRESS.md`。
- **`Test: 固定爱尔兰和葡萄牙旧档与分享兼容回归（任务 174）`**（PROGRESS 2533）。在 `HEAD` 与 `origin/main` 同为 `f1757bcb` 的原代码上生成双语结果、分享载荷、游戏存档和结局链接。
  - `apps/web/test/{ie-pt-task174-compat.test.ts,fixtures/ie-pt-task174-main.json}`、`docs/tasks/reports/174-ie-pt-limits.md`、`PROGRESS.md`。共享文件按所属改动暂存相应差异。

## 2. 怎么验证的

- 爱尔兰的 `an automatic-extension denial does not establish why the later registration gap occurred` 在主分支复现。新增 `a threshold-determining post-extension gap with %s gives %s for principal and family` 和 `renewal gap answers on %s share only the active dated evidence and survive local date edits`，覆盖四种答项、缺答、显隐、改期及回读、非法和空枚举。证据日期适用性分别与请求和分享核对。
- 葡萄牙的 `only a selected procedure that needs accommodation keeps the answer for %s refugee renewal` 覆盖单选和混合路径，现有 `local result comparisons can reuse retained family answers after changing the date` 验证本机改期。 `PD-560 result notice distinguishes the simulation date evidence from AIMA’s timing after filing` 核对两种语言的结果页提示、`UNKNOWN` 和适用范围。
- `task 174 preserves origin/main Irish checks and old drafts and links`、`task 174 preserves origin/main Portuguese checks and reads old drafts and links` 和游戏兼容项，用原版生成的夹具，对照爱尔兰 6 组、葡萄牙 21 组草稿、`#s=`、`#draft=`、引擎直接结果及两国游戏存档与结局链接。结果指纹包含每个检查的状态、解释、来源和路径汇总。四组确认豁免且住房闲置的新编码仅少住房字段。其他编码与原版逐字节一致。
- 使用 `shasum -a 256` 和 `pdftotext` 复核已归档的官方来源。六份快照的 SHA-256 均与登记值一致。`covidExtensions.value` 与 `origin/main` 逐字节一致。PD-555 与 PD-560 沿用现有编号，本次未分配新的 SRC 或 PD 编号。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码 0。12,065 项通过，1 项既有引擎测试跳过。十二国来源链接和输出指纹对照通过，指纹文件无需更新。
- `pnpm --filter web... --workspace-concurrency=1 build` 退出码 0。已核对爱尔兰和葡萄牙的问卷、结果和政策 HTML，以及静态脚本的登记空档、PD-560 提示和存档地址。
- `git diff --check` 与 `node scripts/check-sensitive.mjs --all` 通过。

## 3. 没做或没验证的

- Git 暂存、提交、浏览器视觉检查与 e2e 留给统筹，e2e 端口为 4545。本次复用已有快照。

## 4. 发现与建议

- PD-555 剩余政策问题是符合合法留境条件的续签回执等候期能否计入 LTR。ISD 原文未明确，门槛取决于该时段时显示 `UNKNOWN`。混合情形仍需要逐段的登记事实。
- PD-560 的递交后难民身份变更仍需 AIMA 明确核查材料与时点。结果页提示该不确定性，现有参考日和判断口径保留。
