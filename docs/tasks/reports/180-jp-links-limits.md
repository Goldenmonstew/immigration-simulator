# 任务 180 · 日本家族滞在、德国与美国来源链接、西班牙存档

## 1. 做了什么

| 建议的 commit | 文件与改动 |
| --- | --- |
| `Fix: 日本家族滞在分享仅携带有效的审理状态证据（任务 180）` | `packages/engine/src/{japan-full-family-stay,index}.ts`、`apps/web/lib/japan-draft.ts`、`apps/web/test/japan-questionnaire.test.tsx` 和 `PROGRESS.md` 2590。 |
| `Fix: 按历史省令评估日本留学担保课程（任务 180）` | `packages/policy-data/src/parameters/japan-family-stay-2027-04.ts`、`packages/engine/src/{japan-full-family-stay,index}.ts`、`packages/engine/test/japan-family-stay.test.ts`、`apps/web/app/japan/simulate/page.tsx`、`apps/web/i18n/countries/japan-form.ts`、`apps/web/lib/{japan-fields,japan-policy-rules,sources}.ts`、`apps/web/test/japan-questionnaire.test.tsx`、`apps/web/test/fixtures/source-links-task169-main.json` 的日本链接指纹、`docs/{SOURCES,pending-details}.md` 和 `PROGRESS.md` 2591。 |
| `Fix: 修正德国技术工人指引的物理页码（任务 180）` | `packages/engine/src/germany-full-common.ts`、`apps/web/lib/{germany-policy-rules,source-link}.ts`、`apps/web/test/{source-page-links,compare-snapshot-compat}.test.ts`、`apps/web/test/__snapshots__/source-page-links.test.ts.snap`、`apps/web/test/fixtures/source-links-task169-main.json` 的德国指纹、`docs/SOURCES.md` 和 `PROGRESS.md` 2592。 |
| `Test: 核对美国两条 eCFR 段落锚点（任务 180）` | `apps/web/test/source-page-links.test.ts` 和 `PROGRESS.md` 2593。 |
| `Docs: 核验西班牙 DELE 存档及新版文件发布（任务 180）` | `docs/SOURCES.md`、本报告和 `PROGRESS.md` 2594。 |

| 条目 | 在 `origin/main` 复现 | 修正、原文定位与回归 |
| --- | --- | --- |
| 日本处分证据 | 同一申请在处分之后、原审理状态确认日之前模拟。旧分享仍含原 `pendingOn`，日期移到处分日当天也一样。 | 引擎和分享复用有效审理证据。同日确认保留原日期。跨日已处分时由同一申请的有效处分日期支持「已不在审」，分享只去掉多余的 `pendingOn`，保留明确否答和递交日绑定。本机草稿保留原答，旧链接重开后结论保持一致。适用过渡依据仍是 SRC-672 附則第 8 条、SRC-555 政令第 340 号 p1 与 PD-565。测试 `family stay disposition and former Technical Intern evidence follow the application dates`。 |
| 日本留学历史分类 | 2024-04-25 的已确认イ／ロ范围外课程，家属赴日或同时申请 COE，原检查一律 `UNKNOWN`。旧问卷只能填日本語教育機関，无法确认属于旧版哪一项。 | SRC-724、SRC-725 本則表的「家族滞在」只接纳同表「留学」第 1 号イ或ロ。2016-07-22 起至改定前按旧版归类。旧版イ未排除专门的日语教育，单凭机构名称仍待确认。增加仅在适用旧版时显示的两项课程答项。确认在范围内，担保资格检查为 `MET`。确认在范围外且为家属赴日，检查为 `NOT_MET`。缺答、明确境内和更早未核实版本的限制见 PD-567。2024-04-26 起仍按 SRC-452 与 SRC-706 Q41。测试 `SRC-724/725/452 check a confirmed non-I/Ro course`、`Student Japanese-language course on %s`、`family stay uses former Student course options only for the applicable assessment date` 及历史课程分享用例。 |
| 德国 PDF 落点 | 政策和结果的 `DE-C07` 均用 `Druckseite 117`，跳到第 117 页。 | SRC-107 标题 `18c.1.1.5` 起于物理第 116 页，印刷号同为 116。第 117 页是该节续文和后续小节。政策和结果改指第 116 页，旧定位字符串也解析到第 116 页。测试 `German skilled employment opens SRC-107 Nr. 18c.1.1.5 on physical page 116` 和旧定位的 `resolves to`。逐条核对表见下。 |
| 美国条文锚点 | 删掉 SOURCES 内两处锚点后，原登记测试仍通过。 | 对 SRC-309 的 8 CFR §245.1(c)(2) 和 SRC-311 的 §212.7(c)(9)(iv) 核对完整链接与段落锚点，同时确认美国引用确实携带这些锚点。条文在 SRC-309 Part 245 和 SRC-311 Part 212 官方 XML 同段。测试 `every address, including entries without a selector, is registered under its own SRC`。运行时链接沿用既有地址。 |
| 西班牙存档与新版 | SRC-336 的旧官方 PDF 地址重定向到 Instituto Cervantes 的 DELE／CCSE 届次页。 | 直接获取 Internet Archive `20260521205136id_` 原始响应，HTTP 200、`application/pdf`、801730 字节。远端与本地分别复算均为 `dc9a9f33ff66b4f060ca3c988198abb7368d812996a356e7aa5e578dc5996aeb`，`cmp` 字节相同。物理第 4 页 España 行 A2 栏。现有回归 `the DELE fee citation opens the archived 2026 price list on page 4` 与 `N16 fee estimate uses only the outstanding sittings and their price table` 分别核对链接和 2027 年待确认的预算。 |

## 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码为 0。共 12,285 项通过，含 Web 3,223 项、游戏 1,632 项及脚本 34 项，另有 1 项既有引擎测试跳过。首轮全量 Web 测试发现任务 176 的德国历史指纹包含该引用标签，修正后重跑了整条验收命令。
- `pnpm --filter web build` 退出码为 0，生成 84 个静态页面。回读导出的日本和德国政策 HTML，确认两条 e-Gov 历史链接以及 BMI PDF 的 `#page=116`。
- 把任务改动应用到 `origin/main` 的独立导出后，`source-page-links`、`compare-snapshot-compat` 和 `japan-task172-compat` 共 112 项通过。德国历史评估额外只映射此条页码后，旧本机草稿、分享链接和对比链接在两种语言下的完整结果指纹与旧值相同。
- `git diff --check` 和 `node scripts/check-sensitive.mjs --all` 通过。新报告另外按同一敏感模式核对，无命中。

- 通过 HTTPS 核对远端 `origin/main` 为 `49a89a29a420e9906a9fc8f020fb79b5e8c99351`，用 `git archive origin/main` 在 `<scratchpad>` 生成旧数据。对照 3,021 条去重引用和 72 份双语评估。德国仅六份评估中的 SRC-107 定位变化，日本政策多两条历史引用，其余引用和评估相同。更新既有的日本链接指纹，以及德国在来源链接测试中的链接、评估和旧档结果指纹。旧对比快照回归在计算指纹时只将 SRC-107 此条新引用标签映射回历史值，继续对照任务 176 的存档。
- 日本按不同日期、机构、是否赴日及同时申请 COE 生成 121 组旧输入，共 968 个双语结果。逐项对照直接运行、本机草稿、旧 `#s=` 和旧 `#draft=` 的双语结果。差异集中在历史课程资格检查和相关汇总。有效历史赴日答项现在进入分享，跨日期的已处分样本排除旧 `pendingOn`。原有 `japan-task172-compat` 继续覆盖旧游戏存档和结局链接。新增回归在测试中直接断言结果。
- 历史版本用 e-Gov 的 revision ID 逐版下载 XML，按表行比较「家族滞在」下栏和「留学」第 1 号文字，再校验每份响应的 SHA-256。德国用 TypeScript AST 枚举引擎与政策的静态页码引用，再与所有路径取样结果去重。将每条解析的链接匹配至登记快照，用 `pdfinfo` 检查页数并用 `pdftotext -f N -l N -layout` 核对条目及续页。
- 美国在独立副本中删除锚点做复现。原测试在两个锚点同时移除时仍通过，改后的测试对单独移除任一锚点分别报出对应 SRC 和完整目标。
- 西班牙分别对 Internet Archive 原始响应和登记快照运行 `shasum -a 256`，再用 `cmp` 验证字节一致。普通重放地址也返回相同 PDF。

### 德国 PDF 页码核对表

物理页从文件第一页起算。共 49 条页码引用、21 份登记快照、58 个明确标出须核对的物理页。表中的页段含正文续页，多个文件合引的落点取当前所选文档中的页。

| SRC | 引用定位 | 解析出的物理页 | 快照核对 |
| --- | --- | ---: | --- |
| SRC-104 | BT-Drs. 21/537 (p6) | 6 | 物理 6 |
| SRC-105 | BT-Drs. 20/9044 (p39) | 39 | 物理 39 |
| SRC-105 | BT-Drs. 20/9044 (p40) | 40 | 物理 40 |
| SRC-105 | StARModG Art. 1 Nr. 6 Buchst. a Doppelbuchst. aa (bbb), Art. 6 Abs. 1 (pp2, 9) | 2 | 物理 2、9 |
| SRC-106 | Deckblatt (p1) | 1 | 物理 1 |
| SRC-106 | Nr. 10.1.0 Rdn. 1 (p44) | 44 | 物理 44 |
| SRC-106 | Nr. 10.1.1a Rdn. 39–44 (pp52–53); Rdn. 14, 137 | 52 | 历史基线原标签如左。BMI 指引节号为 10.1.1，Rdn. 39 从物理 p52 起、40–43 从 p53 起、44 从 p54 起。 |
| SRC-106 | Nr. 12a.1.3–4 Rdn. 8–10 (p95) | 95 | 物理 95 |
| SRC-106 | Nr. 12b.1.1 Rdn. 18 (p97) | 97 | 物理 97 |
| SRC-106 | Nr. 12b.1.5 Rdn. 23 (p98) | 98 | 物理 98 |
| SRC-106 | Nr. 12b.2.1 Rdn. 24 (p98) | 98 | 物理 98 |
| SRC-106 | Nr. 8.1.2 Rdn. 20–37 (pp24–28) | 24 | 物理 24–28 |
| SRC-106 | Nr. 9.0–9.1 Rdn. 1–8 (pp41–43) | 41 | 物理 41–43 |
| SRC-106 | Nr. 9.1 Rdn. 5 (p42) | 42 | 物理 42 |
| SRC-106 | Nr. 9.1 Rdn. 6 (p42) | 42 | 物理 42 |
| SRC-106 | Nr. 9.1 Rdn. 8; Nr. 10.2 Rdn. 138–145 (pp72–73) | 72 | 物理 72–73 为 Nr. 10.2，合引的 Rdn. 8 见物理 43 |
| SRC-106 | Nr. 9.2 Rdn. 9–10 (p43) | 43 | 物理 43 |
| SRC-107 | Nr. 18c.1.1.5, Druckseite 116 | 116 | 物理及印刷 116 起，117 续 |
| SRC-107 | Nr. 18c.1.2, p.117 | 117 | 物理 117 |
| SRC-107 | Nr. 18c.2.1.1 (p117) | 117 | 物理 117 |
| SRC-107 | Nr. 18c.2.1.1, p117 | 117 | 物理 117 |
| SRC-107 | Nr. 18c.2.1.1–2, pp117–118 | 117 | 物理 117–118 |
| SRC-107 | Nr. 18c.2.1.1–3, pp117–118 | 117 | 物理 117–118 |
| SRC-107 | Nr. 18c.2.1.3 (p117–p118) | 117 | 传统结果引用 117–118 页段，小节在物理 118 |
| SRC-107 | Nr. 18g.4.0, 18g.4.2–4, pp150–151 | 150 | 物理 150–151 |
| SRC-107 | Nr. 20a.5.7, 20a.6.1–20a.6.2 (p200–p201) | 200 | 物理 200–201 |
| SRC-108 | Nr. 28.2.3 (p165) | 165 | 物理 165 |
| SRC-108 | Nr. 28.2.3, p.165 | 165 | 物理 165 |
| SRC-108 | Nr. 51.1.6.6 (p236) | 236 | 物理 236 |
| SRC-108 | Nr. 51.1.6.6–7, pp236–237 | 236 | 物理 236–237 |
| SRC-108 | Nr. 51.1.6.7 (p236) | 236 | 物理 236 |
| SRC-108 | Nr. 9.4.1.3 (p69) | 69 | 物理 69 |
| SRC-108 | Nr. 9.4.2 (p69–p70) | 69 | 物理 69–70 |
| SRC-108 | Nr. 9a.2.1.1.1 (p71) | 71 | 物理 71 |
| SRC-150 | BGBl. 2025 I Nr. 364 Art. 3 Nr. 2 (p3) | 3 | 物理 3 |
| SRC-150 | BGBl. 2025 I Nr. 364 Art. 7 Satz 1 (p4), Ausgabedatum (p1) | 4 | 物理 1、4 |
| SRC-150 | BGBl. 2026 I Nr. 49, Berichtigung (p1) | 1 | 物理 1 |
| SRC-150 | BT-Drs. 21/3079, Zu § 35a (p11–p12) | 11 | 物理 11–12 |
| SRC-411 | BT-Drs. 20/8575, Antwort 34 (Druckseite 24) | 30 | 物理 30 对应印刷 24，Antwort 34 |
| SRC-420 | BAnz AT 04.12.2024 B2, 18.12.2025 B3, jeweils p1 | 1 | 两份公告各在物理 1，链接打开 2026 费率公告 |
| SRC-425 | BAnz AT 18.12.2025 B2 p.1 | 1 | 物理 1 |
| SRC-432 | ZQ DaZ, Abschluss des Integrationskurses, Druckseite 180 | 180 | 物理及印刷 180 |
| SRC-438 | BGBl. 2026 I Nr. 111 Art. 2 Nr. 3 (p27), Art. 13 Abs. 2 (p40) | 27 | 物理 27、40 |
| SRC-655 | Drs. 8/3609 pp1–2 | 1 | 物理 1–2 |
| SRC-655 | StenBer 8/58 pp28, 33–34 | 28 | 物理 28、33、34 |
| SRC-656 | PlPr 8/18 p60 | 60 | 物理 60 |
| SRC-656 | PlPr 8/19 pp33–34 | 33 | 物理 33–34 |
| SRC-657 | Erläuterungen zum 1041. BR, TOP 2, p22 | 22 | 物理 22 |
| SRC-658 | Stadt Neuss, declaration form, p1 | 1 | 物理 1 |

另核对两个公报的出版起始页。SRC-434 的 `BGBl. I 2017 S. 2350` 对应登记的公报目录，BT-Drs. 18/12050 是议案。SRC-438 的 `BGBl. 2022 I S. 2817` 对应历史 § 26 汇编网页。两条运行时入口都是 HTML，登记中缺这两份原刊 PDF 的物理页映射。

## 3. 没做或没验证的

- 2016-07-22 之前仍为 `UNKNOWN`。e-Gov 的目录和最早的固定版都止于该日，`asof=2016-07-21` 和 `asof=2010-07-01` 均返回 HTTP 400（API 日期过滤另有下限），平成 27 年法務省令第 59 号对应的固定版候选返回 HTTP 404。日本法令索引列有改正记录，文部科学省 2010 年资料是入管法的对照表和留学受入说明。未找到平成 27 年法務省令第 59 号施行后的最后一版及更早的连续版本中两栏完整文本。详情见 PD-567。[e-Gov 版本目录](https://laws.e-gov.go.jp/api/2/law_revisions/402M50000010016) [日本法令索引](https://hourei.ndl.go.jp/simple/detail?current=-1&lawId=0000076364) [文部科学省受入通知](https://www.mext.go.jp/a_menu/shougai/senshuu/1304830.htm)
- 2027 年 DELE 价目表与该年版考试指南未核实。Cervantes 届次页 HTTP 200，提供日程、报名入口及 CCSE 手册。旧 DELE 指南和试探的旧站 2027 价目表路径最终均返回届次页 HTML。新机构站指南路径返回 404，专业站两条文件路径返回 503。因此需要 2027 年价目的预算继续输出 `UNKNOWN`。[届次页](https://cervantes.org/es/examenes/dele) [旧站考试指南](https://examenes.cervantes.es/es/dele/preparar-el-examen-dele) [旧站价目表候选](https://examenes.cervantes.es/sites/default/files/ic-tabla-precios-dele-2027.pdf) [新机构站指南候选](https://cervantes.org/es/examenes/dele/preparar-el-examen-dele) [专业站 2026 路径](https://pro.cervantes.es/documents/d/global/ic-tabla-precios-dele-2026?download=true) [专业站 2027 路径候选](https://pro.cervantes.es/documents/d/global/ic-tabla-precios-dele-2027?download=true)
- `policy-sources/` 的符号链接目标拒绝写入。以下快照存于 `<scratchpad>/task180/snapshots`，文件名和校验值按归档惯例登记于 SOURCES，待统筹复制到私有快照库。
  - `2016-07-22-jp-egov-landing-criteria.xml`
  - `2017-06-01-jp-egov-landing-criteria.xml`
  - `2017-08-01-jp-egov-landing-criteria.xml`
  - `2017-09-01-jp-egov-landing-criteria.xml`
  - `2017-11-01-jp-egov-landing-criteria.xml`
  - `2019-04-01-jp-egov-landing-criteria.xml`
  - `2020-04-01-jp-egov-landing-criteria.xml`
  - `2020-08-29-jp-egov-landing-criteria.xml`
  - `2022-11-01-jp-egov-landing-criteria.xml`
  - `2022-11-14-jp-egov-landing-criteria.xml`
  - `2023-08-01-jp-egov-landing-criteria.xml`
  - `2026-12-03-jp-egov-landing-criteria-revisions.json`
- 浏览器、e2e（端口 4554）和 Git 暂存、提交由统筹执行。

## 4. 发现与建议

- 德国旧评估另有 SRC-107 `Nr. 18c.2.1.3 (p117–p118)` 的两页合引，链接按页段打开第 117 页，单独小节始于物理第 118 页。SRC-106 的 Rdn. 39–44 合引打开正确的首个物理页 52，页段尾部的 Rdn. 44 在物理第 54 页。两条旧引文的定位可另行细化。

## 合并 main（任务 177、175）

### 1. 做了什么

建议的 commit **`Test: 合入主线统一基线并重算日德快照（任务 180）`**（`Co-Authored-By: Codex gpt-6.2-sol <noreply@openai.com>`）。在 `224a464d` 的合并工作树中处理两处冲突。以下是本轮需由统筹纳入合并提交的文件。

- `apps/web/test/compare-snapshot-compat.test.ts`、`apps/web/test/fixtures/source-links-task169-inputs.json`。两份均采用主线统一结构。德国对比按实际输出计算指纹，历史输入夹具只存输入。已并入统一基线的旧夹具继续删除。
- `apps/web/test/__snapshots__/compare-snapshot-compat.test.ts.snap`、`apps/web/test/__snapshots__/source-page-links.test.ts.snap`。由 `pnpm baselines:update` 生成。
- `PROGRESS.md`（2595）、`docs/tasks/reports/180-jp-links-limits.md`。记录合并与回归核对。

### 2. 怎么验证的

- `pnpm baselines:update` 退出码为 0，执行 404 项定向测试。相对 `MERGE_HEAD` 仅两份快照文件的五组用例有差异。
- 德国四组为三日期双语评估、旧草稿与分享、对比快照和来源链接。日本一组为 SRC-724、SRC-725 两条新增历史来源链接。在 `<scratchpad>` 用定向 Vitest 回验，将德国 SRC-107 `Nr. 18c.1.1.5` 的引用和链接还原至第 117 页，并排除日本两条新增引用后，五组均复现主线原指纹。任务 175 的英美快照、美国现有链接与西班牙现有存档链接指纹均与 main 一致。美国 SRC-309、SRC-311 锚点检查及西班牙 SRC-336 存档链接回归通过。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 退出码为 0。共 12,366 项通过，含 Web 3,265 项，另有 1 项既有引擎测试跳过。
- 全文搜索只命中历史报告中的命令示例，行首冲突标记无命中。工作树及暂存区 `git diff --check`、`node scripts/check-sensitive.mjs --all` 通过。

### 3. 没做或没验证的

- Git 索引仍把两处列为冲突，工作树文件已解决。暂存、合并提交和 e2e 由统筹完成。浏览器未使用。

### 4. 发现与建议

- 本轮未发现范围外问题。
