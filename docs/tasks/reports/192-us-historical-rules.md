# 任务 192 · 美国入境公告与 INA § 212(e) 历史规则

## 1. 做了什么

- **建议的 commit `Feat: 实现美国入境公告 10949 历史检查（任务 192）`**。文件为 `packages/policy-data/src/parameters/united-states-2026-11.ts`、`packages/engine/src/index.ts`、`packages/engine/src/united-states-full/{admission,index,types}.ts`、`packages/engine/test/united-states-full.test.ts`、`apps/web/{lib/united-states-fields.ts,lib/united-states-policy.ts,i18n/countries/united-states-form.ts,test/united-states.test.tsx}`、`docs/{SOURCES,pending-details}.md`、`PROGRESS.md`。共享文件按本项区块暂存。
  - SRC-281 §§2–3 pp3–6 给出完全与部分暂停国家及签证类别，§4 pp6–7 给出适用范围、类别例外与个案国家利益豁免，§6(c)–(d) p8 给出既有签证及保护身份条款，§8 p8 为生效日。SRC-280 §6(c)、§10 pp11–12 从 2026-01-01 改用 10998。SRC-795 检索 2025-06-09 至 2025-12-31 的 Federal Register 总统文件，结果为 10949、10998 及沿用 10949 的 90 FR 49005–49006 难民接收决定。期间适用一个 10949 版本。 [Proclamation 10949](https://www.govinfo.gov/content/pkg/FR-2025-06-10/pdf/2025-10669.pdf) · [Proclamation 10998](https://www.govinfo.gov/content/pkg/FR-2025-12-19/pdf/2025-23570.pdf) · [难民接收决定](https://www.govinfo.gov/content/pkg/FR-2025-10-31/pdf/2025-19752.pdf)
  - `US-ENTRY-SUSPENSION` 复用最早可能核准日选择公告和领事签发汇总。两份名单均覆盖领事移民签证。问卷按公告分别确认名单覆盖和例外，保留 IR／CR、收养、阿富汗 SIV、保护身份及其他适用例外，区别已批准及待决定的个案豁免。两个公告的答项彼此独立。相对 `origin/main`，原先绕过的 10949 期间按所填资料返回 `MET`、`NOT_MET` 或 `UNKNOWN`。试例直接验证 NVC 递件与其他检查，对应 `10949 assesses the effective date and confirmed coverage or exception`、`a same-day NVC opening can start 10949 without changing NVC submission` 和 `historical 10949 answers round-trip and stay separate from the 10998 answers`。

- **建议的 commit `Feat: 实现美国 INA 212(e) 历史居住与豁免检查（任务 192）`**。文件为 `packages/policy-data/src/parameters/united-states-2026-11.ts`、`packages/engine/src/index.ts`、`packages/engine/src/united-states-full/{admission,historical-home-residence,index,types}.ts`、`packages/engine/test/united-states-full.test.ts`、`apps/web/{lib/source-pages.ts,lib/sources.ts,lib/united-states-fields.ts,lib/united-states-policy.ts,i18n/countries/united-states-form.ts,test/united-states.test.tsx,test/__snapshots__/source-page-links.test.ts.snap}`、`docs/{SOURCES,pending-details}.md`、`PROGRESS.md` 和本报告。共享文件按本项区块暂存，来源链接基线随本组交付。
  - `US-HOME-RESIDENCE-212E-RECEIPT`、`US-HOME-RESIDENCE-212E-APPLICATION`、`US-HOME-RESIDENCE-212E` 分别检查 I-485 收件、领事正式申请和核准／签发。历史答案附阶段日期，分享和引擎读取同一组可见条件。已知历史事实可将 `origin/main` 的 `UNKNOWN` 改为确定结果。豁免按签发决定日期选择机关与适用条件，收件时缺失的证据不能由后续批准补足。旧答项缺证据时保持 `UNKNOWN`，明确无适用交流身份的答案按相应阶段处理。
  - SRC-653 §109(b)–(c) pp8–9、26 FR 9549–9550 的 22 CFR 41.91(d) 和 42.91(c)，以及 28 FR 1630–1633 的 §§63.1(g)、63.6–63.8，支持 1961 版的历史身份范围、国籍国／最后居住国和国务院已认定的第三国居住。SRC-796 §2、35 FR 6124–6126 支持 1970 年政府资助或技能清单门槛、H／L 范围、第三国条款删除及新增豁免依据。SRC-802 的 37 FR 7156、8099、17470–17471 支持 1972 年首份技能清单和领事适用国认定。对应 `1961 original rule covers the 1948 cohort and accepts State-approved third-country residence` 和 `1970 narrows coverage and removes the general third-country option`。 [1961 法案](https://www.govinfo.gov/content/pkg/STATUTE-75/pdf/STATUTE-75-Pg527.pdf) · [1970 修法](https://www.govinfo.gov/content/pkg/STATUTE-84/pdf/STATUTE-84-Pg116.pdf)
  - SRC-797 §601(c)、(f)、§307(q) 及 43 FR 13504–13508 区分 1977 年医学培训事由和 1978 年另行生效的入境规定，旧项目继续与观察、研究等情形按适用事实处理。SRC-798 的重组方案 §7(a)(8)、EO 12048 §§1、9–10、Pub. L. 97-241 §303、Pub. L. 100-525 §9(i)(2) 与 §§1301、1311–1312 支持国务卿、ICA、USIA、再回国务院的推荐职权变化。SRC-803 的 52 FR 42590、42596、42607–42608 与 SRC-804 的 56 FR 30422、30427、61 FR 59183–59184 支持已核实的领事 H／K／L 条文和编号变化。对应 `historical scope uses the first Skills List and the medical transition`、`historical waiver recommendation changed authorities` 和 `historical consular visa terms use the effective CFR version`。 [医学培训过渡法规](https://www.govinfo.gov/content/pkg/FR-1978-03-31/pdf/FR-1978-03-31.pdf) · [重组职权](https://www.govinfo.gov/content/pkg/USCODE-2023-title22/html/USCODE-2023-title22-chap18-subchapV-sec1461.htm)
  - SRC-799 §220(a)–(c) 和 60 FR 16787–16788、53125–53127 支持州卫生部门的医疗豁免。SRC-800 §622、§11018 与 62 FR 19221–19223、28801–28804 支持联邦医疗豁免服务条件和州项目入境日期延展。SRC-803 所登记的 §514.44 年度文本、64 FR 54538–54540 和 67 FR 77159–77160 支持程序规则、移转到 §41.63 及勘误。SRC-801 的 Homeland Security Act §§451、471、1512、1517 及 68 FR 10922–10924 确认 DHS 自 2003-03-01 接任审批。SRC-654 71 FR 34519、34521 指令 18 为 2006-06-15 领事文本边界。对应 `historical waivers use the original ground and approval authority`、`historical medical waivers respect the service and cohort transitions` 和 `historical 212(e) links retain dated stage evidence and reject invalid choices`。 [州医疗豁免法案](https://www.govinfo.gov/content/pkg/STATUTE-108/pdf/STATUTE-108-Pg4305.pdf) · [DHS 职权移交](https://www.govinfo.gov/content/pkg/FR-2003-03-06/pdf/03-5146.pdf) · [2006 领事法规](https://www.govinfo.gov/content/pkg/FR-2006-06-15/pdf/E6-8165.pdf)

## 2. 怎么验证的

- `pnpm baselines:update`。美国来源链接基线从 208 条增至 219 条，差异来自两项历史检查的官方引用。美国旧草稿和旧分享评估、各国既有评估及游戏内容包基线通过。
- `pnpm --filter web exec vitest run --maxWorkers=4 test/source-page-links.test.ts test/united-states.test.tsx` 通过，246 项测试通过。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过。引擎 7,493 项、游戏 1,632 项、Web 3,682 项、policy-data 69 项、error-report 3 项及脚本 34 项通过，另有 1 项引擎测试按套件配置跳过。
- `pnpm build` 通过。美国模拟、政策、结果及游戏路由完成静态构建。
- `git diff --check` 与 `node scripts/check-sensitive.mjs --all` 通过，新报告及历史引擎文件也通过同一检查器的内容检测。分支起点与本地 `origin/main` 均为 `1d5f9c96`。

## 3. 没做或没验证的

- e2e 和浏览器验收由统筹在端口 4583 执行。按约定由统筹暂存与提交。
- 私有 `policy-sources/` 符号链接拒绝写入。35 份完整下载文件位于 `<scratchpad>`，URL 和 SHA-256 已登记并逐份核对，待统筹归档。文件如下。

```text
1961-10-10-us-fr-41-91-42-91.pdf
1963-02-21-us-fr-exchange-residence.pdf
1970-04-07-us-pl91-225-212e.pdf
1970-04-15-us-fr-41-91-42-91.pdf
1972-04-11-us-fr-41-65.pdf
1972-04-25-us-fr-first-skills-list.pdf
1972-08-29-us-fr-41-65.pdf
1976-10-12-us-pl94-484-212e.pdf
1977-08-01-us-pl95-83-212e.pdf
1978-03-27-us-eo12048-and-reorg.html
1978-03-31-us-fr-medical-exchange-transition.pdf
1982-08-24-us-pl97-241-usia.pdf
1987-11-05-us-fr-part41.pdf
1988-10-24-us-pl100-525-212e.pdf
1991-07-02-us-fr-part40.pdf
1994-10-25-us-pl103-416-212e.pdf
1995-04-03-us-fr-514-44-state-waiver.pdf
1995-10-12-us-fr-514-44-state-waiver.html
1996-09-30-us-pl104-208-212e.pdf
1996-11-21-us-fr-part40-renumber.pdf
1997-04-01-us-cfr-514-44.html
1997-04-21-us-fr-514-44-federal-waiver.pdf
1997-05-28-us-fr-514-44-federal-waiver.pdf
1998-10-21-us-pl105-277-usia-transfer.pdf
1999-10-07-us-fr-41-63-redesignation.pdf
2002-11-02-us-pl107-273-212e.pdf
2002-11-25-us-pl107-296-ins-transfer.pdf
2002-12-17-us-fr-41-63-correction.pdf
2003-03-06-us-fr-ins-transfer.pdf
2004-12-03-us-pl108-441-212e.pdf
2006-04-01-us-cfr-40-202.pdf
2006-04-01-us-cfr-41-63.pdf
2007-01-12-us-pl109-477-212e.pdf
2025-10-31-us-fr-refugee-determination.pdf
2025-12-31-us-fr-proclamation-10949-search.json
```

## 4. 发现与建议

- PD-630 保留生效时在美／持有效签证者后来另办移民签证、尚待个案豁免的情况。美国模拟器现有入口为领事移民签证及适用的 I-485，历史非移民签证类别呈现在原文说明中。
- PD-526 保留档案才能判定的历史技能清单对应项、多个项目、复杂居住地、旧第三国认定跨版本效力和服务条件争议。已核实 1987 年领事规则列 K 类，它此前首次适用的准确日期仍待核查。

## 审核修正（review192-1）

### 1. 做了什么

- **建议提交 `Fix: 修正美国入境公告的生效日范围与签发日期判断（review192-1）`**。10949 生效时在美国境内或持有效签证即为 `MET`。适用事实无法确认或个案豁免待决时为 `UNKNOWN`。签发日期未定且最早可能签发日落在 10949 期间时，问卷、分享和引擎使用两版各自的国别及例外答项。两版的确定结论相同时返回该结论，其余情况为 `UNKNOWN` 并显示两种签发日期下的条件。NVC 递件仍独立判断。依据 SRC-281 §4(a)、(c)–(d) p7、§6(c) p8、国务院同期公告范围段，以及 SRC-280 §6(c) p11、§10 p12。更新 PD-236／630。 [10949 §4](https://www.govinfo.gov/content/pkg/FR-2025-06-10/pdf/2025-10669.pdf#page=7) · [国务院同期公告](https://travel.state.gov/en/newsroom/visas/2025/suspension-of-visa-issuance-to-foreign-nationals-to-protect-the-united-states-from-foreign-terrorists-and-other-national-security-and-public-safety-threats.html) · [10998 §6](https://www.govinfo.gov/content/pkg/FR-2025-12-19/pdf/2025-23570.pdf#page=11)
  - 文件为 `packages/engine/src/{index.ts,united-states-full/{admission,index}.ts}`、`packages/engine/test/united-states-full.test.ts`、`apps/web/{lib/united-states-fields.ts,i18n/countries/united-states-form.ts,test/united-states.test.tsx}`、`docs/{SOURCES,pending-details}.md`、`PROGRESS.md` 记录 2803。共享文件取公告相关区块。
- **建议提交 `Fix: 省略历史 212(e) 评估未使用的居住证据（review192-1）`**。按阶段共用适用事由判断。资助、技能、医学培训均明确排除时，该阶段为 `MET`，保留本机证据，问卷和链接省略居住及豁免答项。仍需该组答项时，确认和绑定日期一同分享，改日后按当时证据评估。依据 SRC-796 §2 及 SRC-797 §601(c)、(f) 和 §307(q)。
  - 文件为 `packages/engine/src/united-states-full/{admission,historical-home-residence,index}.ts`、`apps/web/test/united-states.test.tsx`、`PROGRESS.md` 记录 2804。共享文件取历史阶段和分享显隐区块。
- **建议提交 `Fix: 拒绝美国历史规则分享中的空枚举（review192-1）`**。普通链接回读与严格校验均拒绝可见的 10949 例外及历史 212(e) 结论、豁免机关和豁免依据的空字符串。缺答仍可回读并由引擎评估。
  - 文件为 `apps/web/{lib/united-states-draft.ts,lib/united-states-fields.ts,test/united-states.test.tsx}`、`PROGRESS.md` 记录 2805。共享文件取枚举验证区块。
- **建议提交 `Docs: 补齐美国历史原文链接与过渡例外说明（review192-1）`**。结果页的 SRC-802 分别直达 37 FR 7156、8099、17470–17471 对应 PDF 的物理 p20、p49、p18。PD-526 按 SRC-810 登记多元化移民过渡例外，包括 1990 年法案 §133(2)(B) 和 1991 年修法加入 §132(e) 的 INA §212(e) 例外。 [1990 年法案 §§132–133](https://www.congress.gov/101/statute/STATUTE-104/STATUTE-104-Pg4978.pdf#page=23) · [1991 年修法 §302(b)(6)(E)(iii)](https://www.govinfo.gov/content/pkg/STATUTE-105/pdf/STATUTE-105-Pg1733.pdf#page=12)
  - 文件为 `packages/policy-data/src/parameters/united-states-2026-11.ts`、`packages/engine/src/united-states-full/historical-home-residence.ts`、`apps/web/lib/{source-pages,sources}.ts`、`apps/web/test/{united-states.test.tsx,__snapshots__/source-page-links.test.ts.snap}`、`docs/{SOURCES,pending-details}.md`、本报告和 `PROGRESS.md` 记录 2806。共享文件取来源和 PD-526 区块。

### 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过。引擎 7,504 项、游戏 1,632 项、Web 3,684 项、policy-data 69 项、error-report 3 项及脚本 34 项通过，共 12,926 项。另有 1 项引擎测试按配置跳过。
- `pnpm build` 通过，生成美国问卷、政策及结果页。`git diff --check` 和 `node scripts/check-sensitive.mjs --all` 均通过。
- 引擎表驱动覆盖生效日在美国境内或持有效签证、已知签发日期和跨切换日的九种结论组合。Web 断言问卷显隐、分享回读、日期绑定与恢复、空枚举拒收，以及结果页三条原文直达链接。
- 仅更新美国来源链接基线，引用数由 219 增至 221。复核 SRC-802 的三个快照与 SRC-810 的两个快照，SHA-256 均与登记一致。
- `pnpm --filter web exec vitest run --maxWorkers=4 test/policy-page.test.tsx test/source-page-links.test.ts test/united-states.test.tsx` 通过，256 项测试通过。
- 用 `git archive origin/main`（`1d5f9c96`）和当前版本各自运行 `<scratchpad>` 中的 Vitest 回读探针。主线生成的 48 组草稿及链接以中英文共对照 192 次。36 组完整结果一致，另 12 组分别排除有意改动的入境公告或历史 212(e) 检查与由其汇总的状态后，其余检查均一致。

### 3. 没做或没验证的

- Git 暂存、提交及浏览器 e2e 由统筹执行。国务院同期归档公告已通过官方页面正文核查，直连下载返回 HTTP 403。
- 两份新增 PDF 留在 `<scratchpad>`，由统筹归档至只读快照目录。文件为 `1990-11-29-us-pl101-649-diversity-transition.pdf`、`1991-12-12-us-pl102-232-diversity-transition.pdf`。

### 4. 发现与建议

- 同时评估两版的条件是签发日未定，且日期下界落在 10949 期间。日期下界早于 10949 的旧历史场景沿用既有处理。
- 10998 的生效日范围继续沿用 PD-235 的个案确认流程。国务院 10998 签证签发公告也写明生效日持有效签证者不受公告限制，可单独复核 PD-235。 [国务院 10998 签发公告](https://travel.state.gov/en/newsroom/visas/2026/suspension-of-visa-issuance-to-foreign-nationals-to-protect-the-security-of-the-united-states.html)
- 多元化移民过渡例外仅登记覆盖限制。通过通用领事或调整身份入口填报这种历史申请时，仍会按一般规则评估。

## 审核修正（review192-2）

### 1. 做了什么

- **建议的 commit `Fix: 校正首版技能清单生效日（review192-2）`**。首版 Skills List 自 1972-05-25 生效。SRC-802 保留 37 FR 8099（PDF p49）的清单起始页，并补上 37 FR 8117（PDF p67）的生效条款。回归验证清单生效前取得 J 身份时，旧答项留在本机且不随链接发送。生效后区分已列入、明确未列入和缺答。文件为 `packages/policy-data/src/parameters/united-states-2026-11.ts`、`packages/engine/src/united-states-full/historical-home-residence.ts`、`packages/engine/test/united-states-full.test.ts`、`apps/web/i18n/countries/united-states-form.ts`、`apps/web/lib/source-pages.ts`、`apps/web/test/united-states.test.tsx`、`apps/web/test/__snapshots__/source-page-links.test.ts.snap`、`docs/SOURCES.md`、`PROGRESS.md` 第 2807 条。 [清单起始页](https://www.govinfo.gov/content/pkg/FR-1972-04-25/pdf/FR-1972-04-25.pdf#page=49) · [生效条款](https://www.govinfo.gov/content/pkg/FR-1972-04-25/pdf/FR-1972-04-25.pdf#page=67)
- **建议的 commit `Fix: 修正 10998 公告的生效日适用范围（review192-2）`**。确认生效时在美国境内或持有效美国签证，10998 单独评估及双版评估中的该分支均为 `MET`。不能确认范围或例外时保留 `UNKNOWN`。依据 SRC-280 §6(a) p10 及国务院签证签发说明，更新 PD-235／630。文件为 `packages/engine/src/united-states-full/admission.ts`、`packages/engine/test/united-states-full.test.ts`、`apps/web/i18n/countries/united-states-form.ts`、`apps/web/test/united-states.test.tsx`、`docs/pending-details.md`、`PROGRESS.md` 第 2808 条。 [10998 §6(a)](https://www.govinfo.gov/content/pkg/FR-2025-12-19/pdf/2025-23570.pdf#page=10) · [国务院签证签发说明](https://travel.state.gov/en/newsroom/visas/2026/suspension-of-visa-issuance-to-foreign-nationals-to-protect-the-security-of-the-united-states.html)
- **建议的 commit `Fix: 比较 10949 生效日前后的未定签发条件（review192-2）`**。签发日期未定且下界早于 2025-06-09 时，问卷显示 10949 答项，链接采用同一显隐判断。结果同时说明生效日前及 10949 适用期间的条件。两种情况均通过时为 `MET`，结论不同或有一项待确认时为 `UNKNOWN`。依据 SRC-281 §8 p8，更新 PD-236，政策页同步说明两项公告修正。文件为 `packages/engine/src/united-states-full/admission.ts`、`packages/engine/test/united-states-full.test.ts`、`apps/web/i18n/countries/united-states.ts`、`apps/web/test/united-states.test.tsx`、`docs/pending-details.md`、`docs/tasks/reports/192-us-historical-rules.md`、`PROGRESS.md` 第 2809 条。共享文件按对应区块暂存。 [10949 §8](https://www.govinfo.gov/content/pkg/FR-2025-06-10/pdf/2025-10669.pdf#page=8)

### 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过。共 12,951 项测试通过，另有 1 项引擎测试按套件配置跳过。`pnpm build` 通过，生成美国问卷、政策及结果页。`git diff --check` 与 `node scripts/check-sensitive.mjs --all` 通过。
- 从 `git archive origin/main`（`1d5f9c96`）运行 `<scratchpad>` 的回读测试，以主线代码生成 60 组旧草稿和分享链接，在当前版本以中英文对照 240 次。42 组完整结果一致。12 组仅排除入境公告检查及其汇总字段，另 6 组仅排除历史 212(e) 检查及其汇总字段，其余结果一致。
- 美国来源链接基线从 221 条增至 222 条，新增条目直达 37 FR 8117（PDF p67）。复核 SRC-802 首版 Skills List、SRC-280 和 SRC-281 的已有 PDF 快照，SHA-256 均与登记一致。

### 3. 没做或没验证的

- Git 暂存、提交及浏览器 e2e 由统筹执行。国务院 10998 签发说明已核对官方正文，文件直连下载返回 HTTP 403。本轮复用已归档的 Federal Register 快照。

### 4. 发现与建议

- 签发日期未定且下界早于 10949 时，本轮比较无公告限制与 10949 两个阶段。跨至 10998 的条件由下界落在 10949 期间或填入对应签发日期时的评估覆盖。
- 按既定设计，历史 212(e) 证据随链接带确认日期，日期改动后由引擎核对绑定。缺少 J 身份日期时，技能清单答项及部分豁免服务答项仍可填写和分享，相应事由或豁免资格需补齐身份日期后核实。多元化移民过渡例外仍按 PD-526 登记为覆盖限制。

## 审核修正（review192-3）

### 1. 做了什么

- **建议的 commit `Fix: 按全部可能签发时段评估美国入境公告（review192-3）`**。文件为 `packages/engine/src/united-states-full/admission.ts`、`packages/engine/test/united-states-full.test.ts`、`apps/web/test/united-states.test.tsx`、`docs/pending-details.md`、`docs/tasks/reports/192-us-historical-rules.md`、`PROGRESS.md` 第 2810 条。
- 问卷、分享与引擎共用时段判断。签发日期留空时，从最早可能签发日评估到最后一个已登记的版本，可同时覆盖无公告、10949 和 10998。各时段的结论明确且一致时采用该结论，结论不一致或缺证据时为 `UNKNOWN`，说明列出各时段条件。填入签发日期时沿用单时段判断。PD-236 已同步更新。依据 SRC-281 §8 p8、SRC-280 §6(c) p11、§10 p12，塞内加尔依据 SRC-280 §5(k) p9。 [10949 生效条款](https://www.govinfo.gov/content/pkg/FR-2025-06-10/pdf/2025-10669.pdf#page=8) · [10998 生效条款](https://www.govinfo.gov/content/pkg/FR-2025-12-19/pdf/2025-23570.pdf#page=12) · [塞内加尔条款](https://www.govinfo.gov/content/pkg/FR-2025-12-19/pdf/2025-23570.pdf#page=9)

### 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过，共 12,990 项测试通过，1 项按套件配置跳过。`pnpm build` 通过，生成 84 个静态页面。`git diff --check` 和 `node scripts/check-sensitive.mjs --all` 通过。
- 修复前复现了 10998 答项漏显。修复后，公告引擎定向测试通过 85 项，覆盖缺答、明确排除、例外和跨时段汇总。美国 Web 测试通过 171 项。塞内加尔个案回读在签发日留空、10949 期间签发、10998 生效后签发且无例外时分别为 `UNKNOWN`、`MET`、`NOT_MET`。明确在首份公告前签发的场景也通过。
- 用 `origin/main`（`1d5f9c96`）生成 66 组旧草稿和分享链接，经 Vitest 在当前版本以中英文回放 264 次。45 组完整结果一致。另 15 组排除入境公告检查及其核准汇总，6 组排除历史 212(e) 检查及其相关汇总，其余结果一致。
- 本轮沿用 SRC-280 和 SRC-281 的 Federal Register PDF，已核对两份 SHA-256 与登记一致。

### 3. 没做或没验证的

- Git 暂存、提交及浏览器 e2e 由统筹执行。

### 4. 发现与建议

- 历史 212(e) 证据按任务 189 的设计随链接带上绑定日期。日期不符而缺少有效证据时为 `UNKNOWN`，改回原日期即可按原证据评估。

## 审核修正（review192-4）

### 1. 做了什么

- **建议的 commit `Fix: 统一领馆裁决与签发日期文案（review192-4）`**。问卷和对比页统一为「预计领馆裁决／签发日」和 “Expected visa adjudication / issuance date”，同步修改提示及日期格式错误文案，说明模型用同一个日期评估两个时点。
- 文件为 `apps/web/app/united-states/simulate/fields.tsx`、`apps/web/app/united-states/whatif/controls.tsx`、`apps/web/i18n/countries/united-states-form.ts`、`apps/web/i18n/countries/united-states.ts`、`apps/web/test/united-states.test.tsx`、`PROGRESS.md`（2811）和本报告。
- 公告按可能签发日评估（SRC-281 §8 p8、SRC-280 §6(c) p11 和 §10 p12），Final Action Dates 读取所填日期所在月（SRC-309，国务院 Visa Bulletin 的 Final Action Dates 说明），212(e) 用它核对签发阶段（SRC-650，22 CFR §40.202；SRC-652，9 FAM 504.11-2(A)）。C40 用同一天核对领馆裁决时非法居留禁令是否届满（SRC-311，8 U.S.C. §1182(a)(9)(B)(i)(I)–(II)；仓库 SRC-311 对照说明及引擎的面谈早于裁决回归）。因此文案同时保留裁决和签发两种用途。
- 还核对了该日期在引擎内部的传递。它是整体核准阶段的日期，也用于该阶段的基础请愿及即时亲属判断、职业类持续支付能力，以及缺面谈日时部分既有准入和 I-864 检查的回退。212(e) 的正式申请阶段单独用有效面谈日。

### 2. 怎么验证的

- `pnpm --filter web exec vitest run --maxWorkers=4 test/united-states.test.tsx -t 'uses the consular date wording'` 通过两项双语回归，覆盖问卷及对比页的标签、提示、日期错误和 I-485 对照。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过，共 12,992 项测试通过，1 项按套件配置跳过。
- 在 `<scratchpad>` 用 `origin/main`（`1d5f9c96`）生成 36 组本机旧草稿及分享链接，涵盖 Final Action Dates 月界、非法居留禁令届满、签发日留空及境内调整。以中英文经两个入口回放，144 次完整评估结果均一致。
- `git diff --check` 和 `node scripts/check-sensitive.mjs --all` 通过。

### 3. 没做或没验证的

- 本轮交付限于文案和对应测试断言。浏览器 e2e、Git 暂存和提交由统筹执行。

### 4. 发现与建议

- 本轮无新增范围外建议。历史 212(e) 证据随链接带绑定日期，沿用报告中记录的既定设计。
