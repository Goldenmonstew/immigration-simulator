# 任务 237 马来西亚来源定位改用官方文件自己的语言与标题

依据测试体检报告 audit-engine P2-4。马来西亚有一部分来源定位写成中文，英文界面原样显示。本任务把这些定位改写成所引官方文件自己的语言与标题：马来文文件用马来文标题，英文文件用英文标题。判断、参数数值与说明文字都没有改；`policy-sources/` 只读，未改动。

## 1. 做了什么

### `Fix: 马来西亚来源定位改用官方文件自己的语言与标题（任务 237）`（PROGRESS 3930，`f7155176`）

**范围。** 按 `apps/web/test/source-page-links.test.ts` 的 `references()` 口径收集，即规则集、规则、参数、变更日志与 12 国画像的评估输出。马来西亚共有 192 个不同的来源引用（来源编号加定位），其中 75 个含中文：65 个含汉字，10 个只含中文标点（、；，（））。体检报告写的是"98 个中 61 个"，统计口径与此不同；这里按全部引用统计。这 75 个引用分布在 90 处字符串：

- `packages/policy-data/src/parameters/malaysia-2026-11.ts` 41 处，`malaysia-a1752.ts` 1 处；
- `packages/engine/src/malaysia-full-citizenship.ts` 13 处，`malaysia-full-passes.ts` 18 处，`malaysia-full-pr.ts` 13 处（含 `sponsorParagraph.was`）；
- `apps/web/lib/malaysia-policy.ts` 政策页规则集来源 4 处。

**写法。**

- 标题、表名与小节名照快照原文，全大写的标题改为首字母大写。马来文文件用马来文：SRC-500 宪法马来文译本、SRC-505 Permit Masuk 指南、SRC-509 新申请页、SRC-512 与 SRC-513 的 JPN 清单、SRC-517 至 SRC-519 与 SRC-522、SRC-523 的 MOTAC 文件。其余是英文文件，用英文。
- 清单与表格的编号写作 "item N"，与其他国家的 'Sch 3 items 5–18'、'…, item 2' 一致；页码仍写 "pN"。原来的中文顿号、分号改为英文逗号、分号。
- 页码与条款号一律沿用原定位。核对中发现几处页码不够准，没有顺手改，见第 4 节。
- 不含中文的定位一律不动，例如 SRC-500 原有的 'Art. 19(1) p44'（译本原文作 "Perkara"），所以同一来源里会同时出现 'Art.' 与 'Jadual Kedua'。

**逐条对照快照。** PDF 用 `pdftotext -f N -l N` 按物理页读；SRC-505 附录 A2、C1、C3 是图片，用 `pdftoppm` 渲染后目读；网页快照提取正文与各级标题。

| 来源 | 原定位 | 新定位 | 快照依据 |
|---|---|---|---|
| SRC-500 | `附表一 p359` | `Jadual Pertama p359` | p359 "Jadual Pertama"（誓词） |
| SRC-500 | `附表二第三部分 s.20 p372–373` | `Jadual Kedua, Bahagian III, s.20 p372–373` | p365 起 Jadual Kedua 的 "Bahagian III"；s.20 在 p372–373。附注写法 "Jadual Kedua, Bahagian III, seksyen 18" |
| SRC-500 | `附表二第三部分 s.20(1)–(3) p372–373` | `Jadual Kedua, Bahagian III, s.20(1)–(3) p372–373` | 同上，(1) 在 p372，(2)、(3) 在 p373 |
| SRC-500 | `附表二第三部分 s.20(2)(c) p373` | `Jadual Kedua, Bahagian III, s.20(2)(c) p373` | 同上，p373 |
| SRC-500 | `Part III、附表一、附表二第三部分` | `Bahagian III; Jadual Pertama; Jadual Kedua, Bahagian III` | p36 "Bahagian III KEWARGANEGARAAN"；其余同上（政策页） |
| SRC-501 | `s.1(2) p3、ss.2–3 p3–4、s.5 p4、s.6 p5、s.8 p6、s.12 p8` | `s.1(2) p3, ss.2–3 p3–4, s.5 p4, s.6 p5, s.8 p6, s.12 p8` | 各节页码逐一核对 |
| SRC-502 | `修订表 A1752 COMMENCEMENTREMARK` | `List of Amendments A1752 COMMENCEMENTREMARK` | 页面快照的分页标签 "List of Amendments"；COMMENCEMENTREMARK 是修订表响应的字段名，页面脚本按它填 "Date of Commencement" 栏 |
| SRC-503 | `s.8(3) p12–14、s.10 p18` | `s.8(3) p12–14, s.10 p18` | s.8(3) p12 起至 p14，s.10 p18（政策页） |
| SRC-504 | `reg. 2，附表三 V(vii)–(viia) p5–6` | `reg. 2, Third Schedule item V(vii)–(viia) p5–6` | 英文本 p5 "Amendment of Third Schedule"，"in item V" 的 subitem (vii)、(viia) 在 p5–6 |
| SRC-505 | `附录 C1 第 10 项 p59` | `Lampiran C1 Dokumen Mandatori item 10 p59` | p59 "LAMPIRAN C1"，"DOKUMEN MANDATORI" 表第 10 行为 2 名公民推荐人的 MyKad |
| SRC-505 | `附录 C3 第 6 项 p61` | `Lampiran C3 Dokumen Mandatori item 6 p61` | p61 "LAMPIRAN C3"，"DOKUMEN MANDATORI" 表第 6 行同上 |
| SRC-505 | `附录 C3 第 4–5 项 p61` | `Lampiran C3 Dokumen Mandatori items 4–5 p61` | 同表第 4、5 行为担保人 MyKad 与担保声明 |
| SRC-505 | `附录 C1 辅助文件第 3 项 p59` | `Lampiran C1 Dokumen Sokongan item 3 p59` | "DOKUMEN SOKONGAN (JIKA PERLU)" 表第 3 行为收入、资产与股份证明 |
| SRC-505 | `附录 C3 辅助文件第 7 项 p61` | `Lampiran C3 Dokumen Sokongan item 7 p61` | 同名表第 7 行为近 3 个月收入、资产与股份证明 |
| SRC-505 | `附录 A2 第 3 节 p44` | `Lampiran A2, 3. Kemahiran Bahasa p44` | p44 "LAMPIRAN A2" 申请表样本，第 3 节 "3. KEMAHIRAN BAHASA" |
| SRC-505 | `附录 C1、C3 p59、p61` | `Lampiran C1, C3 p59, p61` | p59、p61 |
| SRC-505 | `免责声明 p15` | `Penafian p15` | p15 "PENAFIAN"：半岛、纳闽与沙巴、砂拉越的效力 |
| SRC-505 | `附录 C2 p60` | `Lampiran C2 p60` | p60 "LAMPIRAN C2" |
| SRC-505 | `附录 B1–B2 p53–56` | `Lampiran B1–B2 p53–56` | p53 "LAMPIRAN B1"，p54–56 "LAMPIRAN B2" |
| SRC-505 | `附录 B3 p57` | `Lampiran B3 p57` | p57 "LAMPIRAN B3" 押金表 |
| SRC-507 | `页面正文` | `Entry Permit ¶2` | 标题 "Entry Permit" 下第 2 段 "…the highest privilege granted by the Government of Malaysia…" |
| SRC-508 | `Residence Pass Categories、Conditions to apply、Payment Rates` | `Residence Pass Categories, Conditions to apply, Payment Rates` | 三个小节标题都在 |
| SRC-509 | `LTSVP Introduction、Conditions and Regulations for Permission to Work` | `LTSVP Introduction, Conditions and Regulations for Permission to Work` | LTSVP 页两个小节标题都在 |
| SRC-509 | `公民配偶新申请清单及注` | `Permohonan Baru Isteri Atau Suami Kepada Warganegara, Nota` | 马来文新申请页同名小节（含"Suami atau Isteri mesti hadir bersama"与文件清单）及 "Nota"（中国与非洲国家公民到总部递交） |
| SRC-509 | `"Husband / Wife to Citizen" 清单` | `Husband / Wife to Citizen` | LTSVP 页按类别列出的清单小节 "Husband / Wife to Citizen"（"Latest Affidavit – the marriage exists and is still valid"）；链接问题见第 4 节 |
| SRC-509 | `续签清单` | `Applications for extension of visit for citizen’s spouses, Note` | 续签页标题与 "Note"（夫妻须一同到场；中国与非洲国家公民到总部递交） |
| SRC-510 | `费率表及 NOTE` | `Security Bond/Bank Guarantee Rates, NOTE` | 页面标题与 "NOTE"（其他国家 RM1500） |
| SRC-512 | `Conditions；清单第 4 项` | `Conditions; Senarai Semak item 4` | 网页 "Conditions"；清单 "SENARAI SEMAK…PERKARA 19" 第 4 项 "DOKUMEN (2) ORANG PENYOKONG" |
| SRC-512 | `Conditions；清单第 2 项` | `Conditions; Senarai Semak item 2` | 清单第 2 项 "DOKUMEN PEMOHON"（含 12 年内的全部护照） |
| SRC-512 | `清单第 2、5 项及注 7` | `Senarai Semak items 2, 5; Peringatan 7` | 清单第 2、5 项（5(f) 近 5 年所得税或 BE 表），"PERINGATAN" 第 7 点（虚假陈述可被检控） |
| SRC-513 | `Description；清单第 2(d) 项` | `Description; Senarai Semak item 2(d)` | 网页 "Description"；清单 "PERKARA 15(1)" 第 2(d) 项 "Dokumen Perkahwinan (mandatori)" |
| SRC-513 | `清单第 2(a) 项及注 5` | `Senarai Semak item 2(a); Peringatan 5` | 第 2(a) 项 MyPR "(mandatori)"，"PERINGATAN" 第 5 点 "Mandatori" 的定义 |
| SRC-513 | `Conditions、Procedure` | `Conditions, Procedure` | 两个小节标题都在 |
| SRC-514 | `Conditions、Procedure` | `Conditions, Procedure` | 两个小节标题都在 |
| SRC-515 | `appeal 一问` | `I have fulfilled all application requirements, but why was my application unsuccessful and can I submit an appeal?` | 常见问题原文（登记表备注写的就是这一问） |
| SRC-516 | `p2、p4` | `p2, p4` | p2 安全审查与 UPBM，p4 SOP 建议 |
| SRC-517 | `一般条件 (i) p1` 等 4 条 | `Syarat-Syarat Am (i) p1`；`(ii)`、`(iii)–(iv)`、`(iv)` 同 | p1 "SYARAT-SYARAT AM" (i)–(iv) |
| SRC-517 | `财务条件 p2、p7、p12` | `Syarat Kewangan p2, p7, p12` | 三类的 "SYARAT KEWANGAN" 分别在 p2、p7、p12 |
| SRC-517 | `参与费 p2、p7、p12` | `Fi Penyertaan p2, p7, p12` | "FI PENYERTAAN (ONE-OFF)" |
| SRC-517 | `购房 p2–3、p7–8、p12–13` | `Pembelian Rumah Kediaman p2–3, p7–8, p12–13` | "PEMBELIAN RUMAH KEDIAMAN"（Silver 只在 p13，见第 4 节） |
| SRC-517 | `最低停留 p3、p8、p13` | `Tempoh Tinggal Minima p3, p8, p13` | "TEMPOH TINGGAL MINIMA" |
| SRC-517 | `准证 p4、p9、p14` | `Pas MM2H p4, p9, p14` | "PAS MM2H" |
| SRC-517 | `受养人 p4、p9、p14` | `Tanggungan p4, p9, p14` | "TANGGUNGAN"（标题起页见第 4 节） |
| SRC-517 | `健康检查 p5` | `Saringan Kesihatan p5` | "SARINGAN KESIHATAN" |
| SRC-517 | `经商与工作 p5、p10、p15` | `Kegiatan Perniagaan/Pelaburan, Peluang Pekerjaan p5, p10, p15` | "KEGIATAN PERNIAGAAN/ PELABURAN"、"PELUANG PEKERJAAN" |
| SRC-517 | `续签 p6、p11、p16` | `Terma Pembaharuan (Renewal) Pas p6, p11, p16` | "TERMA PEMBAHARUAN (RENEWAL) PAS" |
| SRC-518 | `年龄、定存 p1` | `Syarat Umur Penyertaan, Syarat Kewangan p1` | p1 "SYARAT UMUR PENYERTAAN"、"SYARAT KEWANGAN" |
| SRC-518 | `财务条件 p1`、`参与费 p1–2`、`购房 p2`、`最低停留 p2`、`准证 p3`、`续签 p5`、`经商与工作 p4` | `Syarat Kewangan p1`、`Fi Penyertaan p1–2`、`Pembelian Rumah Kediaman p2`、`Tempoh Tinggal Minima p2`、`Pas MM2H p3`、`Terma Pembaharuan (Renewal) Pas p5`、`Kegiatan Perniagaan/Pelaburan, Peluang Pekerjaan p4` | 同名标题，页码逐一核对（续签一节见第 4 节） |
| SRC-519 | `第 5 项` | `Senarai Semak item 5` | "SENARAI SEMAK PERMOHONAN" 表第 5 项良民证 |
| SRC-520 | `p12（印刷 p22–23）、p26` | `p12 (printed pp.22–23), p26` | 物理 p12 印刷页 22–23（60 岁及以下的健康保险），p26 印刷页 50–51 |
| SRC-522 | `第 A–B 点 p1` | `A–B p1` | p1 第 A、B 点（购房期限、Forest City） |
| SRC-522 | `第 E(i) 点 p2` | `E(i) p2` | p2 "E. LAIN-LAIN" (i) PDRM 面谈 |
| SRC-523 | `公告正文` | `Hebahan` | 单页公告，标题 "HEBAHAN"，生效日与 "Fi proses: RM500" |
| SRC-524 | `申请规定 03；总表 Minimum Days` | `Requirements and Regulations 03; Overview: Minimum Days in Malaysia per Year` | 申请规定页标题 "REQUIREMENTS AND REGULATIONS" 第 "03. Minimum Length of Stay"；总表页 "OVERVIEW" 的 "MINIMUM DAYS IN MALAYSIA PER YEAR" 两行 |
| SRC-524 | `总表 Renewal Fee`、`总表 Processing Fee` | `Overview: Renewal Fee`、`Overview: Processing Fee` | 总表 "RENEWAL FEE"、"PROCESSING FEE" 行 |
| SRC-525 | `Eligibility 及权益 01–04` | `Eligibility, Highlights 01–04` | "Eligibility" 与 "Highlights" 01–04 |
| SRC-526 | `权益第 04 项` | `Highlights 04` | "Highlights" 第 04 项（外籍配偶与子女的 PR、只限半岛） |
| SRC-527 | `At a Glance、EP 特征 p3` | `At a Glance, Key Characteristics of the Employment Pass (EP) p3` | p3 两个标题 |
| SRC-527 | `主要变化 p4` | `Key Changes To Employment Pass Policy p4` | p4 标题 |
| SRC-527 | `雇佣期 p5` | `Employment Duration & Existing Employment Pass (EP) p5` | p5 标题 |
| SRC-527 | `分类表 p6` | `EP Categories – Changes in Policy p6` | p6 标题 |
| SRC-528 | 3 条，只有中文顿号 | 改为英文逗号 | Section A 第 4–12 问在 p2、第 13–18 问在 p3；Section B 第 3 问 p4 起、第 4 问 p5 |
| SRC-540 | `第 16 问、第 19 问附注 p3` | `Q16, Q19 Note p3` | p3 第 16 问与第 19 问答案里的 "Note:" |

**链接选择。** `apps/web/lib/source-pages.ts` 有 5 个来源按定位开头的中文选子页，改成对应的新开头：

- SRC-502：`^修订表` 改为 `^List of Amendments`；
- SRC-509：`公民配偶新申请` 改为 `^Permohonan Baru`，`^续签清单` 改为 `^Applications for extension`；
- SRC-512、SRC-513：`^清单` 改为 `^Senarai Semak`；
- SRC-524：`^申请规定` 改为 `^Requirements and Regulations`。

这些规则匹配的仍是原来那些定位。例如 'Conditions; Senarai Semak item 4' 不以 Senarai Semak 开头，照旧打开 JPN 网页。所以每个引用打开的地址与页码都与改前相同（第 2 节逐一核对）。

**登记表。** `docs/SOURCES.md` 里与代码定位相同的几处备注同步改写：SRC-500 常用定位、SRC-505 物理页对照（免责声明与附录 A2）、SRC-507、SRC-519、SRC-524、SRC-525、SRC-526、SRC-527、SRC-540。SRC-524 备注所列编号小节名与快照不符（"01 Fixed Deposit"、"03 Minimum Stay"），按快照改为 "01 Financial Requirements"、"03 Minimum Length of Stay"。其他中文说明是文档，未改。

**测试与快照。** `packages/engine/test/malaysia-full.test.ts` 中 WAS 担保人一例的期望定位同步改写。`pnpm baselines:update` 只更新了马来西亚的 4 项网页基线，见第 2 节。

### `Test: 各国来源定位不含中文字符与标点，日本除外（任务 237）`（3931，`eb8adc07`）

`apps/web/test/source-page-links.test.ts` 新增 `$id locators have no Chinese characters or punctuation`。对日本以外的 11 国，用文件里现有的 `references()` 收集全部引用，断言定位不含 CJK 标点、汉字与全角字符。字符范围与 `bilingual.test.ts`、`malaysia-full.test.ts` 的英文检查相同。

马来西亚政策页的规则表由覆盖全部来源的样本生成（`malaysia-policy.ts`；`malaysia.test.tsx` 用随机答案核对过），所以引擎里每个检查项的定位都在收集范围内。改前，马来西亚收集到的 192 个引用里有 75 个不合格。其他 10 国为 0，所以新测试只对马来西亚的旧数据失败。

反证（都在本分支改完定位后做，事后已改回，`git diff` 确认无残留）：

- 把 REP"结婚时间早于 REP 申请"一项的 'Highlights 04' 改回 '权益第 04 项'：新测试失败，报出 `SRC-526 权益第 04 项`；
- 把 'p2, p4' 改回 'p2、p4'（只有中文标点），同时把参数里的 'Hebahan' 改回 '公告正文'：新测试失败，报出 `SRC-516 p2、p4` 与 `SRC-523 公告正文`；
- 改回后 11 国全部通过。

### `Docs: 任务 237 报告`（3932）

本报告与 `PROGRESS.md`。

## 2. 怎么验证的

- **只改了定位文字。** 用临时测试文件（放在 `<scratchpad>`，未提交）在改前、改后各跑一遍，比较 6,007 份输出：
  - 1,500 组随机答案 × 中英文 × 两栏（现行法、Act A1752），共 6,000 份；
  - 马来西亚政策对象（规则集、规则、参数、变更日志）1 份；
  - `source-page-links` 画像 3 个日期 × 中英文，共 6 份。

  结果：
  - 把所有 `locator` 置空后，6,007 份 JSON 逐一相同；
  - 按出现位置对出的新旧定位是一一对应的，与上表完全一致；
  - 192 个引用全部出现在样本中，改后仍是 192 个，没有中文定位；
  - 192 个引用用 `sourceLink` 解析出的地址与 `#page` 全部与改前相同。
- **单个测试文件**（`--maxWorkers=2`）：
  - engine `malaysia-full`、`malaysia-amendment`：174 个通过；
  - web `malaysia`、`policy-page`、`malaysia-game`：106 个通过；
  - game `my-pack`：19 个通过；
  - web `source-page-links`：新测试 11 国通过，其余只有下面 3 项马来西亚基线在更新前失败。
- **`pnpm baselines:update`**（经锁脚本）：第一次运行时，网页一步里日本 `japan-task172-compat` 的 `game ending: engineer` 一例超过默认 5 秒时限（本机有其他实现者在跑测试，与本任务无关），脚本在网页一步退出，引擎与游戏两步没有执行；网页一步已写入马来西亚的 4 项快照。随后在锁内按同样三条命令加 `--testTimeout=60000` 重跑：网页 367 个、引擎中文基线 33 个、游戏包基线 4 个全部通过，没有新的快照变化。差异只在马来西亚：
  - `apps/web/test/__snapshots__/source-page-links.test.ts.snap`：`my keeps the origin/main assessment output` 的 6 个指纹（3 个日期 × 中英文）；`baseline my / old draft and share assessment / my` 的 6 个指纹（saved、shared、legacyComparison × 中英文）；`baseline my / source link targets` 的 sha256，数量仍为 192；
  - `apps/web/test/__snapshots__/compare-snapshot-compat.test.ts.snap`：`baseline my / result and comparison snapshot compatibility` 的 20 个结果指纹（result 4 个，before、after 各 8 个），草稿、分享链接与页面状态的指纹不变；
  - 其他 11 国的网页基线、引擎中文基线与游戏包基线都没有差异。

  这些差异都来自定位文字：上面的改前改后对比表明，输出除定位外逐字相同。
- **全量门禁**（经锁脚本，`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && VITEST_MAX_WORKERS=4 pnpm test && pnpm --filter web build`）：lint、typecheck 通过；测试 error-report 3、policy-data 86、engine 8,170（跳过 1）、game 1,633、web 5,328（新增的 11 个即本任务的新测试）、scripts 34；web build 96 页；退出码 0。
- 改动的源文件都经过 `prettier --write`。`packages/engine/test/malaysia-full.test.ts` 在 main 上就不符合 prettier，只手工按 prettier 写法改了这一处，没有格式化全文件。

## 3. 没做或没验证的

- 浏览器验收由统筹做。
- 页码只核对、不改动；第 4 节列出的几处不准没有修。
- SRC-509 'Husband / Wife to Citizen' 的链接仍打开马来文新申请页，与改前相同，问题见第 4 节。
- `docs/pending-details.md` 的中文说明与游戏包的中文文本里仍有中文写法的出处（如 PD-405 "SRC-509 "Husband / Wife to Citizen" 清单"、PD-411 "SRC-505 附录 B3 p57"、PD-413 "SRC-500 附表二第三部分 s.20(2)(c) p373"）。它们是中文文档或中文界面文字，不在 brief 范围内，未改。
- 只对照了私有快照库里的快照，没有联网核对现网页面。

## 4. 发现与建议（范围外，未实现）

1. **SRC-509 一处链接指错页。** 'Husband / Wife to Citizen'（公民配偶 LTSVP"公民的配偶"一项）因 `source-pages.ts` 的 `Husband \/ Wife to Citizen` 规则打开马来文新申请页。但这一清单，包括说明文字引用的 "Latest Affidavit – the marriage exists and is still valid"，在 LTSVP 英文页（SRC-509 默认地址）上，新申请页里没有。建议删去规则里的 `Husband \/ Wife to Citizen|`，链接即回到 LTSVP 页。
2. **几处页码不够准（原定位如此，本任务沿用）：**
   - SRC-517 Silver 的 "PEMBELIAN RUMAH KEDIAMAN" 只在 p13，定位写 p12–13；
   - SRC-517 "TANGGUNGAN" 的标题在 p3、p8（Gold 的配偶一项在 p8），定位写 p4、p9；
   - SRC-518 "TERMA PEMBAHARUAN (RENEWAL) PAS" 在 p4–5，每 5 年续签一句在 p4，定位只写 p5。

   都不影响链接首页（首个页码不变）。可另开小任务改。
3. 游戏马来西亚包的英文文字写 "SRC-505 Appendix C1 item 10 p59"、"Appendix C3 items 4–5 p61"、"SRC-509 renewal checklist"，与新定位（Lampiran C1 Dokumen Mandatori item 10 等）用词不同。意思没错，需要时可对齐。
4. `apps/web/components/policy-page.tsx:34` 在英文下把定位里的 "版本" 换成 "version"。现在任何国家的定位都不含 "版本"（已查参数、引擎与网页数据），这行可以删去。
