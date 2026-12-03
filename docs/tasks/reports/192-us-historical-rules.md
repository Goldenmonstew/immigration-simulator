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
