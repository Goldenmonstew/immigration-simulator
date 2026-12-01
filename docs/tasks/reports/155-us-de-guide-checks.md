# 任务 155 · 美国 INA § 212(e) 与德国入籍声明

## 1. 做了什么

前任的五笔提交已在本分支。美国来源、参数、规则、问卷与政策目录分别见 `eae5ac46`、`095cd935`、`50e7ca83`、`f456d5f2`，德国议会记录与待定细节见 `62fbf502`。

### 建议的 commit

- **Feat: 核实并补齐德国入籍历史责任声明**
  `packages/policy-data/src/parameters/germany-2026-11.ts`、`packages/engine/src/germany-citizenship.ts`、`packages/engine/test/germany-citizenship.test.ts`、`apps/web/app/germany/simulate/page.tsx`、`apps/web/i18n/countries/germany-form.ts`、`apps/web/i18n/countries/germany-module.ts`、`apps/web/lib/germany-draft.ts`、`apps/web/lib/germany-fields.ts`、`apps/web/lib/germany-policy-rules.ts`、`apps/web/lib/germany-policy.ts`、`apps/web/test/germany.test.tsx`、德国部分的 `apps/web/lib/sources.ts`、`docs/SOURCES.md`、`docs/pending-details.md` 和 `PROGRESS.md` 2125。
- **Fix: 补齐美国交流访问者居住要求的阶段判断与来源**
  `packages/policy-data/src/parameters/united-states-2026-11.ts`、`packages/engine/src/united-states-full/admission.ts`、`packages/engine/src/united-states-full/types.ts`、`packages/engine/test/united-states-full.test.ts`、`apps/web/i18n/countries/united-states-form.ts`、`apps/web/lib/united-states-fields.ts`、`apps/web/test/united-states.test.tsx`、`apps/web/test/united-states-game.test.tsx`、美国部分的 `apps/web/lib/sources.ts`、`docs/SOURCES.md`、`docs/pending-details.md` 和 `PROGRESS.md` 2126。
- **Docs: 记录任务 155 的核实结果与验收**
  `docs/tasks/reports/155-us-de-guide-checks.md`、`PROGRESS.md` 2127。

德国联邦规则定位为 SRC-101 StAG § 10 Abs. 1 Satz 1 Nr. 1a。Satz 3 规定反犹、种族主义等动机的行为违反自由民主基本秩序。SRC-105 BGBl. 2024 I Nr. 104 Art. 1 Nr. 6 和 Art. 6 Abs. 1 给出联邦要件的施行日，SRC-106 Nr. 10.1.1a Rdn. 39–44 说明承认以色列安全与生存权属于历史责任声明的涵义，Rdn. 14、137 说明行为能力豁免。引擎按模拟日期判断，现有问卷用原字段显示该声明和说明。旧答案保持原含义，联邦要件尚未生效或所选路径不评估该项时，答案不进入评估或分享。

两州一律要求书面声明的线索只得到部分证实。萨克森-安哈尔特议会记录和州驻联邦代表处说明确认了交付证书前的书面声明、建议用语以及拒签时不交付证书，州内政部长将其描述为对后来联邦明确的声明内容的提前落实。勃兰登堡州政府证实入籍程序要求承认以色列生存权，书面形式、确切生效日和拒签处理仍待确认。北莱茵-威斯特法伦州诺伊斯市公开了注明联邦 Nr. 1a 的签字表格，证据覆盖该市。州和市县程序写入政策说明与 PD-525，联邦入籍判断按该项法定要件执行。 [SRC-655 州议会全会记录](https://www.landtag.sachsen-anhalt.de/fileadmin/files/plenum/wp8/058stzg.pdf) · [SRC-656 勃兰登堡州议会记录](https://www.parlamentsdokumentation.brandenburg.de/parladoku/w8/plpr/18.pdf) · [SRC-657 州驻联邦代表处说明](https://lv.sachsen-anhalt.de/fileadmin/Bibliothek/Politik_und_Verwaltung/Landesvertretung/LV/Bundesrat_Erlaeuterungen_Ergebnisse/2024/Erlaeuterungen_der_Vertretung_des_Landes_Sachsen-Anhalt_beim_Bund_zum_1041._BR.pdf) · [SRC-658 诺伊斯市表格](https://serviceportal-neuss.de/suche/-/egov-bis-detail/dokument/1562161/download?_9_WAR_vrportlet_priv_r_p_action=bisview-dienstleistung-show)

美国线索证实。SRC-311 8 U.S.C. § 1182(e)、8 CFR § 212.7(c)(1)–(4)、(9) 和 SRC-650 22 CFR §§ 40.202、41.63，以及 9 FAM 302.13-2(A)、(B)、(D) 覆盖政府资助、技能清单、研究生医学教育或培训，受约束的 J-2 配偶和子女，以及政府机构请求、特殊困难、迫害、无异议声明和州卫生部门请求等豁免途径。INA 212(e) 本文列 H、L，国务院法规另列 K。SRC-314 8 CFR § 209.2(b) 和 7 USCIS-PM L.2 确认 INA 209 难民／庇护调整的例外。SRC-309 8 CFR §§ 103.2(b)(1)、245.1(c)(2) 要求核对 I-485 收件时及裁决时的资格。SRC-652 9 FAM 504.11-2(A) 区分 NVC 预处理和向领事官正式申请。SRC-651 89 FR 97693–97694 规定新版技能清单和移除国家的过渡处理。SRC-653 § 109(b)–(c) 追溯 INA 212(e) 的生效日。已收件案填写当时的状态，缺证据时相应阶段输出 `UNKNOWN`（PD-520）。美国游戏角色已持绿卡，结局链接回读测试验证这些路径不携带新增回答。 [SRC-650 国务院 FAM](https://fam.state.gov/FAM/09FAM/09FAM030213.html) · [SRC-651 Federal Register](https://www.govinfo.gov/content/pkg/FR-2024-12-09/pdf/2024-28718.pdf) · [SRC-652 国务院领事拒签说明](https://fam.state.gov/FAM/09FAM/09FAM050411.html) · [SRC-653 Statutes at Large](https://www.govinfo.gov/content/pkg/STATUTE-75/pdf/STATUTE-75-Pg527.pdf)

## 2. 怎么验证的

- 修改规则前运行两个引擎测试文件。德国声明生效日、德国州别说明、美国领事说明和历史 I-485 收件的四项新增断言按预期失败。
- 核对 SRC-650 至 SRC-658 已登记的 13 份快照，SHA-256 均与登记一致，包括已存入私有快照库的五份新增文件。
- 测试覆盖 `the historical-responsibility declaration distinguishes federal and local practice`、`the federal historical-responsibility declaration starts on the StARModG effective date`、`the policy page cites the Israel recognition sources for DE-C48`、`the existing German declaration question explains Israel and still reads old answers`、`a later waiver cannot establish INA 245 eligibility at an earlier I-485 receipt`、`the INA 212(e) check starts on its statutory effective date`、美国新旧问卷回读、政策页来源及两名角色的结局链接。
- 设置 `VITEST_MAX_WORKERS=4` 后运行 `pnpm lint && pnpm typecheck && pnpm test && pnpm build`。修正德国参数类型后，lint、typecheck 和前四个测试包通过。error-report 3 项、policy-data 67 项、engine 6,558 项（跳过 1 项）、game 1,632 项。Web 的来源白名单断言仍只接受 SRC-650，导致链路退出 1。
- 补齐白名单后运行 `pnpm --filter web lint && pnpm --filter web typecheck && pnpm --filter web test && node --test scripts/ && pnpm build`，退出码 0。Web 1,664 项、scripts 28 项通过，构建导出 84 个静态页面，确认美德问卷、结果、对比、政策和游戏路由的产物存在。日志见 `<scratchpad>/gate-155.log` 和 `<scratchpad>/gate-155-web-recheck.log`。
- `git diff --check` 和仓库敏感信息检查通过，另用同一检查脚本扫描尚未添加到 Git 的任务报告。

## 3. 没做或没验证的

- Fable 负责 Git 提交和浏览器、Playwright e2e 验收。美国 H、L、K 签证范围已说明，现有模拟器没有这三类非移民签证申请入口。8 CFR § 245.1(c)(2) 提及的 IMMACT 1990 § 133 特别立法申请也在现有入口之外。
- 五份新增来源已校验并存入私有快照库，文件名如下。
  - `1961-09-21-us-pl87-256-exchange-visitor.pdf`
  - `2024-12-09-us-exchange-visitor-skills-list.pdf`
  - `2026-12-01-us-9fam504.11.html`
  - `2024-02-02-de-st-1041-bundesrat.pdf`
  - `2026-12-01-de-neuss-israel-declaration.pdf`
- 前任新增的八份快照已在 `policy-sources/`，本次回读并核对了散列。按 SRC-650 的记录，国务院的豁免指南页面对命令行返回 HTTP 403，已有 FAM 与法规覆盖相关原文。USCIS Policy Manual 的实时请求也返回 403，已核对 SRC-314 的本地官方快照。 [国务院豁免说明](https://travel.state.gov/content/travel/en/us-visas/study/exchange/waiver-of-the-exchange-visitor.html) · [7 USCIS-PM L.2](https://www.uscis.gov/policy-manual/volume-7-part-l-chapter-2)
- 萨克森-安哈尔特州政府站、州法规库和州议会库，以及勃兰登堡州内政部、BRAVORS 法规库和州议会库均未找到内部指示的官方发布地址。现有结论基于政府及议会在官方站点公布的记录。

## 4. 发现与建议

- 后续取得勃兰登堡官方指示时，按 PD-525 核对签字形式、确切生效日及拒签处理。诺伊斯表格的适用范围应按各地国籍机关公布的文件核实。

## 审核修正（review155-1）

### 1. 做了什么（建议的 commit）

- **Fix: 恢复德国入籍声明的旧草稿和分享兼容性（review155-1）**

  R07、R08、R16 的字段显隐、评估与分享采用同一适用范围。保留 `origin/main` 的 DE-C48 判定，包括联邦 Nr. 1a 生效前的旧模拟器口径。同期问卷和结果标明旧版口径，联邦说明按生效日显示。问卷补全各民族和平共处、禁止发动侵略战争的内容。勃兰登堡按议会记录写明自 2025 年 6 月初起要求承认以色列生存权，确切日期、书面形式和拒签处理仍待确认。对应问题 1。定位为 SRC-101 StAG § 10 Abs. 1 Satz 1 Nr. 1a、Abs. 2，SRC-105 Art. 1 Nr. 6、Art. 6 Abs. 1，以及 SRC-656 PlPr 8/18 p60。 [StAG § 10](https://www.gesetze-im-internet.de/stag/__10.html) · [勃兰登堡州议会记录](https://www.parlamentsdokumentation.brandenburg.de/parladoku/w8/plpr/18.pdf#page=60)

  文件为 `apps/web/i18n/countries/germany-form.ts`、`apps/web/i18n/countries/germany-module.ts`、`apps/web/lib/germany-fields.ts`、`apps/web/test/germany.test.tsx`、`packages/engine/src/germany-citizenship.ts`、`packages/engine/test/germany-citizenship.test.ts`、`PROGRESS.md` 2128。

- **Fix: 分阶段判断美国交流访问者居住与豁免条件（review155-1）**

  I-485 收件与核准各自判断，收件的 `NOT_MET` 或 `UNKNOWN` 同时计入核准汇总。领事正式申请和签发分别记录，NVC 预处理独立判断。正式申请时的限制单独显示，领事可凭后续有效豁免重新审查签发资格。州卫生部门豁免的规定服务未完成时，调整身份及领事移民签证均受限制。旧 `waived` 答案可回读，服务条件没有证据时为 `UNKNOWN`。问卷说明最后合法永久居住国的优先规则和政府外派的个案确认，结果明确 H、L、K 覆盖申请和取得。1961-09-21 至 2006-06-15 前的阶段，对可能涉及 J 身份的个案按 PD-526 输出 `UNKNOWN`。对应问题 2–6 与外派风险。依据为 SRC-309 8 CFR §§ 103.2(b)(1)、245.1(c)(2)，SRC-311 8 CFR § 212.7(c)(9)(iv)，SRC-650 22 CFR § 40.202 和 9 FAM 302.13-2(B)(1)(c)–(d)，SRC-652 9 FAM 504.11-2(A)、504.11-4(B)–(C) 和 22 CFR § 42.81(e)，SRC-653 § 109(c)（PDF p9），SRC-654 71 FR 34519、34521（PDF pp1、3），以及 SRC-659 国务院豁免 FAQ。 [I-485 递交及裁决](https://www.ecfr.gov/current/title-8/section-103.2#p-103.2(b)(1)) · [州卫生部门豁免](https://www.ecfr.gov/current/title-8/section-212.7#p-212.7(c)(9)(iv)) · [领事居住要求](https://www.ecfr.gov/current/title-22/section-40.202) · [FAM 领事裁决](https://fam.state.gov/FAM/09FAM/09FAM050411.html) · [现行文本生效日](https://www.govinfo.gov/content/pkg/FR-2006-06-15/pdf/E6-8165.pdf) · [国务院豁免 FAQ](https://travel.state.gov/content/travel/en/us-visas/study/exchange/waiver-of-the-exchange-visitor/exchange-waiver-faqs.html)

  文件为 `apps/web/i18n/countries/united-states-form.ts`、`apps/web/lib/sources.ts`、`apps/web/lib/united-states-fields.ts`、`apps/web/test/united-states.test.tsx`、`packages/engine/src/united-states-full/admission.ts`、`packages/engine/src/united-states-full/types.ts`、`packages/engine/test/united-states-full.test.ts`、`packages/policy-data/src/parameters/united-states-2026-11.ts`、`PROGRESS.md` 2129。

- **Docs: 更新来源归档状态并记录任务 155 验收（review155-1）**

  更新 SRC-651–653、SRC-657–658 的归档状态，登记 SRC-654 和 SRC-659，补 PD-520、PD-525、PD-526，清理任务报告的行尾空格。文件为 `docs/SOURCES.md`、`docs/pending-details.md`、`docs/tasks/reports/155-us-de-guide-checks.md`、`PROGRESS.md` 2130。

### 2. 怎么验证的

- 用 `git archive origin/main` 取基线代码，分别载入基线和本次代码。用基线编码并回读 45 份旧草稿、45 条旧链接，覆盖 R07、R08、R16、R17 和 R16 与 R17 混选，以及生效日前、生效日、现行日期和是、否、缺答。两版的路径与检查状态全部一致。
- 回读私有快照库的已提交版本，核对 SRC-651–653、SRC-657–658 共五份快照的 SHA-256，均与登记一致。核对 SRC-654 原文生效日和修订指令，另核对下载文件 SHA-256。
- 设置 `VITEST_MAX_WORKERS=4` 后运行 `pnpm lint && pnpm typecheck && pnpm test`，退出码 0。error-report 3 项、policy-data 67 项、engine 6,575 项（跳过 1 项）、game 1,632 项、Web 1,668 项、scripts 28 项通过。六条审核意见均有回归用例，覆盖收件与核准汇总、领事两阶段、州卫生部门豁免服务状态、履行地及签证范围、历史边界，以及德国字段显隐、存档和分享回读。
- `pnpm build` 退出码 0，导出 84 个静态页面。回读美德问卷、结果及政策页产物，确认美国政策页包含两个新增阶段检查，德国政策页包含 DE-C48。
- `git diff origin/main --check` 和 `node scripts/check-sensitive.mjs --all` 均通过。

### 3. 没做或没验证的

- Git 提交、浏览器视觉验收和 Playwright e2e 由 Fable 负责。
- SRC-654 的原始 PDF `2006-06-15-us-fr-22cfr40.202-dhs.pdf` 已校验并存入私有快照库。SRC-659 已核对在线官方原文，命令行下载返回 HTTP 403，登记为动态来源。 [SRC-654 Federal Register](https://www.govinfo.gov/content/pkg/FR-2006-06-15/pdf/E6-8165.pdf) · [SRC-659 国务院 FAQ](https://travel.state.gov/content/travel/en/us-visas/study/exchange/waiver-of-the-exchange-visitor/exchange-waiver-faqs.html)

### 4. 发现与建议

- PD-525 保留勃兰登堡州指示的确切日期、书面形式和拒签处理待确认。PD-526 记录尚未建模的 INA § 212(e) 历史版本。


## 审核修正（review155-2）

### 1. 做了什么（建议的 commit）

- **Fix: 统一美国 § 212(e) 阶段问题的适用判断（review155-2）**

  问卷、分享和引擎共用阶段日期与适用判断。核对了任务 155 新增的四个字段：`exchangeVisitor`、`homeResidence`、`homeResidenceAtFiling`、`homeResidenceAtApplication`。顺序有效的面谈日可单独用于领事正式申请评估。签发日期无效或缺失时，对曾持 J 身份者的签发状态仍为 `UNKNOWN`。I-485 收件问卷复用引擎对纸件、返美和既有收件记录的判断。结果页加入 8 CFR §§ 103.2(b)(1)、245.1(c)(2)、212.7(c)(9)(iv) 的直达链接。依据为 SRC-652 9 FAM 504.11-2(A)、504.11-4(B)–(C)，SRC-309 8 CFR §§ 103.2(b)(1)、245.1(c)(2)，以及 SRC-311 8 CFR § 212.7(c)(9)(iv)。 [SRC-652 领事程序](https://fam.state.gov/FAM/09FAM/09FAM050411.html) · [递件与裁决](https://www.ecfr.gov/current/title-8/section-103.2#p-103.2(b)(1)) · [调整身份](https://www.ecfr.gov/current/title-8/section-245.1#p-245.1(c)(2)) · [州卫生部门豁免](https://www.ecfr.gov/current/title-8/section-212.7#p-212.7(c)(9)(iv))

  文件为 `packages/engine/src/united-states-full/index.ts`、`packages/engine/src/united-states-full/admission.ts`、`packages/engine/src/index.ts`（美国导出）、`apps/web/lib/united-states-fields.ts`、`packages/policy-data/src/parameters/united-states-2026-11.ts`、`packages/engine/test/united-states-full.test.ts`、`apps/web/test/united-states.test.tsx`、`PROGRESS.md` 2131。

- **Fix: 对齐德国历史责任声明的行为能力判断及州提示（review155-2）**

  R07、R08、R16 的历史责任声明共用引擎的行为能力判断。确认豁免时，问卷隐藏声明，分享剔除答案，DE-C48 为 `MET`。行为能力待确认时保留问卷与原判定。勃兰登堡提示按议会记录从 2025 年 6 月显示，精度取到月。PD-525 继续记录确切实施日、书面形式和拒签处理待核。依据为 SRC-101 StAG § 10 Abs. 1 Satz 2、Abs. 2、§ 34，SRC-106 Rdn. 14、137，以及 SRC-656 PlPr 8/18 p60。 [StAG § 10](https://www.gesetze-im-internet.de/stag/__10.html) · [BMI 适用指引](https://www.bmi.bund.de/SharedDocs/downloads/DE/veroeffentlichungen/themen/verfassung/anwendungshinweise-staatsangehoerigkeitsgesetz.html) · [勃兰登堡州议会记录](https://www.parlamentsdokumentation.brandenburg.de/parladoku/w8/plpr/18.pdf#page=60)

  文件为 `packages/engine/src/germany-citizenship.ts`、`packages/engine/src/index.ts`（德国导出）、`packages/policy-data/src/parameters/germany-2026-11.ts`、`apps/web/app/germany/simulate/page.tsx`、`apps/web/lib/germany-fields.ts`、`apps/web/lib/germany-draft.ts`、`apps/web/lib/germany-policy-rules.ts`、`apps/web/i18n/countries/germany-module.ts`、`packages/engine/test/germany-citizenship.test.ts`、`apps/web/test/germany.test.tsx`、`docs/pending-details.md`、`PROGRESS.md` 2132。

- **Docs: 更新来源归档状态并记录二轮审核修正（review155-2）**

  SRC-654 标记为已归档，文件名与 SHA-256 保持原值。任务报告更新此前已归档的来源。文件为 `docs/SOURCES.md`、`docs/tasks/reports/155-us-de-guide-checks.md`、`PROGRESS.md` 2133。

### 2. 怎么验证的

- 导出 `VITEST_MAX_WORKERS=4` 后，`pnpm lint && pnpm typecheck && pnpm test` 退出码 0。error-report 3 项、policy-data 67 项、engine 6,581 项（跳过 1 项）、game 1,632 项、Web 1,687 项、scripts 28 项通过。
- `VITEST_MAX_WORKERS=4 pnpm --filter web test test/germany.test.tsx test/united-states.test.tsx` 定向测试 156 项通过。完整验收还覆盖后补的面谈日晚于裁决日用例。美国新增回归覆盖领事缺日期、仅有面谈、历史面谈、NVC 日期冲突、适用版本边界、纸件收件和职业移民已有收件记录，核对问卷显隐、分享回读及相应检查状态。德国覆盖 R16 生日边界、无行为能力和行为能力待确认。结果页渲染验证三个 CFR 直达链接。
- 回读私有快照库 `HEAD` 和工作树的六份归档，SRC-651–654、SRC-657–658 的 SHA-256 均与登记一致。核对 SRC-656 PlPr 8/18 p60 的“seit Anfang Juni”及 SRC-106 Rdn. 14、137 的声明豁免。
- `pnpm build` 退出码 0，生成 84 个静态页面。回读美德问卷、结果及政策页产物，确认对应页面和政策检查存在。
- `git diff --check` 和 `node scripts/check-sensitive.mjs --all` 通过。

### 3. 没做或没验证的

- Git 提交、浏览器视觉验收和 Playwright e2e 由统筹负责。

### 4. 发现与建议

- 勃兰登堡提示采用月精度。确切实施日、书面形式和拒签处理仍按 PD-525 待核。

## 审核修正（review155-3）

### 1. 做了什么（建议的 commit）

- **Fix: 隔离美国 § 212(e) 领事阶段日期并恢复旧链接兼容（review155-3）**

  曾持 J 身份的申请人缺少面谈日时，正式申请为 `UNKNOWN`，有效裁决日可独立用于签发评估。问卷隐藏缺少日期依据的答项，分享时剔除对应旧答案。NVC 授权尚未确认且确认开放日不早于模拟日时，面谈或签发日期与开放日冲突的阶段为 `UNKNOWN`，涵盖开放日等于模拟日的情况。I-864、可入境性及其他既有检查沿用 `origin/main` 的日期传递逻辑。新增回归固定 12 条基线旧链接及全部既有检查状态。依据为 SRC-652 9 FAM 504.11-2(A)、504.11-4(B)–(C)，以及 SRC-312 DOS Applicant Interview（Step 11）。个案日期缺失及冲突的处理已记入 PD-520。 [SRC-652 领事正式申请和重新审查](https://fam.state.gov/FAM/09FAM/09FAM050411.html#M504_11_2_A) · [SRC-312 NVC 与面谈顺序](https://travel.state.gov/content/travel/en/us-visas/immigrate/the-immigrant-visa-process/step-10-prepare-for-the-interview/step-11-applicant-interview.html)

  文件为 `packages/engine/src/united-states-full/index.ts`、`packages/engine/src/united-states-full/admission.ts`、`packages/engine/src/united-states-full/types.ts`、`packages/engine/test/united-states-full.test.ts`、`apps/web/test/united-states.test.tsx`、`apps/web/test/fixtures/united-states-legacy-links.json`、`docs/pending-details.md`、`PROGRESS.md` 2134。

- **Fix: 从政策参数生成勃兰登堡提示的年月（review155-3）**

  DE-C48 结果与德国政策页的中英文年月均从 `citizenshipBrandenburgDeclarationFromMonth` 生成。依据为 SRC-656 PlPr 8/18 p60。 [SRC-656 勃兰登堡州议会记录](https://www.parlamentsdokumentation.brandenburg.de/parladoku/w8/plpr/18.pdf#page=60)

  文件为 `packages/engine/src/germany-citizenship.ts`、`apps/web/i18n/countries/germany-module.ts`、`PROGRESS.md` 2135。

- **Docs: 记录第三轮审核修正与验收（review155-3）**

  文件为 `docs/tasks/reports/155-us-de-guide-checks.md`、`PROGRESS.md` 2136。

### 2. 怎么验证的

- 用 `git archive origin/main`（`415e581a`）在 `<scratchpad>` 生成 12 条合成旧链接，覆盖亲属和职业移民各 3 个领事、3 个境内情景。回归逐项比对 230 个既有检查状态，覆盖输入、旧草稿与旧分享。另用中英文逐字段比对 1,380 个完整检查对象，包括 I-864 收入检查，全部一致。
- 修复前运行 `VITEST_MAX_WORKERS=4 pnpm --filter web test test/united-states.test.tsx -t 'legacy US checks|questionnaire, share and stage'`，两条历史面谈旧链接和三条 § 212(e) 日期用例按预期失败。
- 导出 `VITEST_MAX_WORKERS=4` 后运行 `pnpm lint && pnpm typecheck && pnpm test`，退出码 0。error-report 3 项、policy-data 67 项、engine 6,583 项（跳过 1 项）、game 1,632 项、Web 1,703 项、scripts 28 项通过。
- `pnpm --filter web build` 退出码 0，导出 84 个静态页面。确认美国和德国的问卷、结果、政策页面均已生成，政策页分别包含 § 212(e) 正式申请检查和 DE-C48。
- 核对 SRC-652 及 SRC-656 已登记快照的 SHA-256，与登记一致。
- `git diff --check`、变更代码与夹具的 Prettier 检查和 `node scripts/check-sensitive.mjs --all` 通过。新夹具原文和解码后的内容也通过敏感信息检查。

### 3. 没做或没验证的

- Git 提交、浏览器视觉验收和 Playwright e2e 由统筹负责。

### 4. 发现与建议

- 勃兰登堡的确切实施日、书面形式和拒签处理仍按 PD-525 待核。
