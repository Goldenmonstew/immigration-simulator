# 任务 208 报告：11 国各自的"方法说明"页，首页按国家给出政策依据与方法说明

分支 `fable/208-country-about-pages`（从 origin/main `dce70117` 建）。没有新增政策数字、日期或来源；各国评估结果、分享内容、读取规则不变。

## 1. 做了什么（按 commit 列）

### `1d4c129f` Feat: 11 国各加方法说明页，英国页改用按国家渲染的共用组件（PROGRESS 3010）

- 新增 `apps/web/components/about-page.tsx`：`AboutPage({ country })`，参照 `PolicyPage` 接收 `{ id, policy }`。小节顺序与原英国页相同：标题与简介、局限声明；"如何理解结果的栏目"（按 `country.policy.displayedRuleSets` 逐个出卡片，标题用 `ruleSetTitle`，状态徽标与英国页同一判断，ANNOUNCED 卡片加 `announcedCard` 与 `announced` 徽标样式）；信息不足的说明；数据来源与政策核对日期（规则集标题与 id、核对日期，链到该国政策依据页）；待定事项（链到该国政策依据页 `#rules-heading`）；隐私；反馈。
- 英国页 `app/uk/about/about-content.tsx` 改为 `<AboutPage country={ukModule} />`，`page.tsx` 与 metadata 不变。改动前先对 origin/main 的英国页拍了中英文 HTML 快照（`test/__snapshots__/country-about-pages.test.tsx.snap`），改动后快照逐字一致。英国规则集没有 `title`，`ruleSetTitle` 回落到原来的 `policy.<kind>`，所以标题与列表文字不变；核对日期取所显示规则集 `asOf` 的最晚一个，与英国 `policyAsOf`（两项排序后取第二项）是同一算法。
- 其余 11 国各加 `app/<slug>/about/page.tsx`（服务端，导出 metadata）与 `about-content.tsx`（客户端，传入该国模块）。metadata 的 description 与 openGraph 标题都含国名。
- 文案：英国仍用原键；别国不用英国专用的 `about.columnsTitle`（"两栏"）、`about.currentLaw`／`about.reforms`（Immigration Rules、Earned Settlement）、`about.currentLawScope`／`about.reformScope`、`about.informationGaps`（"信息不足"，别国结果写作"无法确定"）、`about.sources`（Immigration Rules）。新增中英文通用键 `about.country.title`、`.description`、`.columnsTitle`、`.law`、`.announced`、`.informationGaps`、`.sources`，只描述本站做法（依据登记的政府文件、核对日期的含义、UNKNOWN），不写任何国家的政策内容。卡片的范围文字直接用该国 `<id>.scope`。简介、局限、待定事项（PD 含义）、隐私、反馈这些本来就是通用说法，12 国共用原键。
- `lib/site-countries.ts`：`about` 并入 `calculatorPages`，12 国都有；英国页序不变。`sitePagePaths`、离线页清单（`offline-pages.json`）、站点地图各从 74 条增到 85 条（多 11 个 `/<country>/about`）；静态导出 95 页。service worker 的 `/about` → `/uk/about` 重定向（`public/sw.js`、`public/_redirects`）没动。
- `components/site-shell.tsx`：在某国页面里，页头与页脚的"方法说明"链到该国 `/<country>/about`；"政策依据"仍链该国政策依据页。
- `components/result-view.tsx`：结果页免责说明原来写的是"有方法说明页就链过去，否则链政策依据页"；现在 12 国都有方法说明页，删掉另一分支，于是 11 国结果页的"了解方法、范围与隐私"从链该国政策依据页改为链该国方法说明页（英国不变）。
- 测试：新增 `test/country-about-pages.test.tsx`（见第 2 节）；`canada.test.tsx`、`country-views.test.tsx` 原来断言结果页免责说明链到 `/canada/policy`，改为断言链到 `/canada/about`；`spain-links.test.tsx` 的页头"方法说明"从 `/#about` 改为 `/spain/about`。
- e2e：`apps/e2e/tests/site.spec.ts` 第 42 行的 `/uk/policy`、`/uk/about` 检查扩到 12 国的政策依据页与方法说明页（24 个）。`a11y.spec.ts` 与离线用例按 `sitePagePaths` 遍历，自动带上 11 个新页面，没改。

### `422c9943` Feat: 首页按国家列出政策依据与方法说明，页头链接不再只指向英国（PROGRESS 3011）

- `app/hub-content.tsx`：首页 `#about` 一节加小标题"各国政策依据与方法说明"（`id="country-notes"`）与 12 国清单：国名用 `nameKey`，每国"政策依据""方法说明"两个链接，`aria-label` 带国名（新键 `hub.countryNotesTitle`、`hub.policyAria`、`hub.aboutAria`，中英文）。原来那句链到 `/uk/about` 的"了解方法、范围与隐私"删去，因为清单就在它下面。
- `components/site-shell.tsx`：没有当前国家的页面（首页）里，页头与页脚的"政策依据""方法说明"四个链接都指向 `/#country-notes`。原来按 `sitePagePaths` 判断、回落到英国政策依据页的写法删掉，不再导入 `sitePagePaths`。
- 英国首页 `/uk` 的"了解方法、范围与隐私"仍链 `/uk/about`（`about-page.test.tsx` 原有断言照常通过）。
- 测试：`page.test.tsx` 的首页用例改为断言四个链接指向 `/#country-notes`，首页不再出现 `/uk/policy`、`/uk/about` 的页头链接，也不再出现"了解方法、范围与隐私"；清单正好 12 项，按 `siteCountries` 顺序，每项 2 个链接都在 `sitePagePaths` 里。`policy-page.test.tsx` 原来不设路径，靠页头回落到英国政策依据页才通过，现在把路径设为 `/uk/policy`。

### `63d861bf` Docs: 任务 208 报告（PROGRESS 3012）

- 本报告初版与 PROGRESS 3012。

统筹验收后的三个修正提交与本报告的补充见文末"统筹验收修正"一节。

## 2. 怎么验证的（命令与结果）

- 两个 Feat 提交前，都在工作目录根运行 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm --filter web build`，退出码均为 0：
  - error-report 3 项、policy-data 69 项、引擎 7,720 项（另有 1 项原本就跳过）、game 1,632 项、网页 90 个文件 4,854 项、`node --test scripts/` 34 项，全部通过；
  - `next build` 生成 95 个静态页，`out/<slug>/about.html` 11 国齐全，`out/sitemap.xml` 含 12 个 about 地址。
- 基线：`pnpm test` 里各基线快照（compat、source-page-links、greece、united-states、引擎双语、game content pack）都没有报变化，所以没有运行 `pnpm baselines:update`。
- 英国页逐字相同：改动前先在 origin/main 代码上运行 `country-about-pages.test.tsx`，写出中英文快照；改用共用组件后同一快照通过。
- `test/country-about-pages.test.tsx` 对 12 国 × 中英文逐一检查：卡片数等于 `displayedRuleSets` 数；每张卡片的标题与状态徽标；ANNOUNCED 卡片带 announced 样式，其他卡片不带；别国卡片含通用说明与 `<id>.scope`；所有规则集 id；核对日期（最晚的 `asOf`）；链到 `/<slug>/policy` 与 `/<slug>/policy#rules-heading`；别国页不出现英国专用文案，也不出现 `/uk/` 链接；页头与页脚两个链接指向该国；英文页没有中文字符与中文标点。每国另有三项：该国政策依据页在 `sitePagePaths` 里，且渲染出 `id="rules-heading"`；方法说明页在 `sitePagePaths`、离线页清单与站点地图里；metadata 含国名（英国仍是原来的 metadata）。共 62 项通过。
- e2e（用本地构建产物，桌面 Chromium）：`pnpm exec playwright test --project=desktop tests/site.spec.ts tests/a11y.spec.ts --grep "renders|/about|on /$|offline"`，38 项通过，包括 12 国政策依据页与方法说明页能打开并显示 h1、首页与 12 个方法说明页没有 serious 或 critical 的 axe 问题、离线时 85 个页面都能打开。

## 3. 没做或没验证的

- 没有在浏览器里逐页人工看排版（首页清单与各国方法说明页）。首页清单是一个普通 `ul`，没加新 CSS；视觉验收留给 Fable。
- e2e 只跑了上面这些相关用例，没有跑全套，也没有跑 mobile 项目；截图基线本地不比对（配置在非 CI 环境忽略截图）。
- 没有 push，没有开 PR，没有合并 main。

## 4. 发现与建议（范围外，没实现）

- 日本、爱尔兰、马来西亚显示两个规则集，两个规则集的 `asOf` 不同（日本 2026-11-23 与 2026-12-01、爱尔兰 2026-11-23 与 2026-11-29、马来西亚 2026-11-24 与 2026-11-29）。方法说明页沿用英国的算法，显示较晚的那个；而各国首页的 `PolicyStatus` 显示第一个规则集的 `asOf`，所以这三国首页与方法说明页的核对日期不一样。要统一的话，需要先决定用哪一种口径。（统筹验收后，方法说明页改为逐个规则集写出各自的日期，见"统筹验收修正"；首页 `PolicyStatus` 没有改。）
- 这三国的两张卡片各自带着同一段 `<id>.scope`（brief 要求复用该键），页面上会重复一次。如果以后要让卡片分别说明各规则集的范围，需要给各规则集写各自的范围文案。（统筹验收后已改为卡片下方只出现一次，见"统筹验收修正"。）
- 英国页的注释"As wide as the two result columns it explains"沿用了下来；只显示一个规则集的国家只有一张卡片，宽度仍按原来的 `ruleSets` 网格排。政策依据页在只有一个规则集时用了 `singleRuleSet` 样式，方法说明页要不要同样处理，可以在视觉验收时看。（统筹验收后已改用 `singleRuleSet`，见"统筹验收修正"。）
- `about.intro` 的"推算定居路径"、`about.localPrivacy` 的"保存的情景"这类说法，12 国目前都适用，所以没换成新键；以后哪国的功能不同了，需要回头核对这几句。

## 统筹验收修正

Fable 在浏览器里验收后，认可首页清单与结果页免责链接改到方法说明页的做法，要求修正第 4 节前三条。改动都在 `apps/web/components/about-page.tsx` 与 `apps/web/test/country-about-pages.test.tsx`，没有新增文案键、政策数字、日期或来源。

### 1. 做了什么（按 commit 列）

- `ec5e4b69` Fix: 别国方法说明页的范围文字只在卡片下方出现一次（PROGRESS 3013）。英国以外的国家，`<id>.scope` 不再放进每张规则集卡片，改在卡片下方、"信息不足"说明之前出现一次（`<p>`，与说明同样窄栏）；日本、爱尔兰、马来西亚不再重复。英国页仍逐张卡片写各自的范围。
- `5f9ba038` Fix: 方法说明页各规则集核对日期不同时逐个写出（PROGRESS 3014）。所显示规则集的 `asOf` 不同时，"数据来源与政策核对日期"的规则集清单每项写成"标题：`id`（政策核对截至：日期）"（英文 "Title: `id` (Policy checked as of: date)"，沿用 `policy.asOf` 与 `punct` 的括号），并去掉单独的"政策核对截至"一行；日期都相同时仍是原来的单行写法。目前走逐项写法的只有日本、爱尔兰、马来西亚。
- `dd301c62` Fix: 方法说明页只有一个规则集时卡片区用单列样式（PROGRESS 3015）。参照 `components/policy-page.tsx`，只显示一个规则集时卡片区加 `singleRuleSet`（单列、最宽 720px）。为了让英国页 `class` 逐字不变（政策依据页的写法在两个规则集时会留一个尾随空格），这里写成三元表达式：一个规则集时两个类名，否则只有 `ruleSets`。
- 本提交 Docs: 任务 208 报告补统筹验收修正（PROGRESS 3016）。

### 2. 怎么验证的（命令与结果）

- 三个 Fix 提交前，都在工作目录根运行 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm --filter web build`，退出码均为 0：error-report 3 项、policy-data 69 项、引擎 7,720 项（另有 1 项原本就跳过）、game 1,632 项、网页 90 个文件 4,866 项、`node --test scripts/` 34 项全部通过，`next build` 生成 95 个静态页。git hook 均通过。
- 基线快照没有报变化，没有运行 `pnpm baselines:update`。
- 英国页逐字不变：三个提交后，改动前拍的英国页中英文快照仍然通过。
- `test/country-about-pages.test.tsx`（74 项）新增或改动的断言，12 国 × 中英文：
  - 范围：别国卡片里不含 `<id>.scope`，全页正好出现一次，位置在最后一张卡片之后、"信息不足"说明之前；日本、爱尔兰、马来西亚另有一项，先断言显示两个规则集，再断言范围文字只出现一次。
  - 日期：各规则集日期相同时，断言单行"政策核对截至：日期"且全页只有一个 `<time>`；不同时，断言没有单行，每个规则集的 `<li>` 以"`id`（政策核对截至：日期）"结尾。日本、爱尔兰、马来西亚另有一项，断言两个规则集日期不同，来源清单两项各带自己的 `<time>`，全页共两个 `<time>`。日期从各国参数文件读取，测试里没有写日期字面量。
  - 单列：一个规则集的国家卡片区 `class` 为 `ruleSets singleRuleSet`，两个规则集的国家（英国、日本、爱尔兰、马来西亚）只有 `ruleSets`。
- 构建产物核对：`out/<slug>/about.html` 里，澳大利亚、加拿大、德国、希腊、新西兰、葡萄牙、西班牙、美国 8 国卡片区带 `singleRuleSet`；英国、日本、爱尔兰、马来西亚不带。日本、爱尔兰、马来西亚页各有两个 `<time>`，其余 9 国各一个。

### 3. 没做或没验证的

- 没有在浏览器里重新看排版，也没有重跑 e2e；视觉验收留给 Fable。
- 没有 push，没有开 PR，没有合并 main。

### 4. 发现与建议（范围外，没实现）

- 日本、爱尔兰、马来西亚的首页 `PolicyStatus` 仍只显示第一个规则集的 `asOf`，与方法说明页的逐项日期口径不同；要不要让首页也逐项写出，留待决定。（第 1 轮审核后已改为逐项写出，见"审核修正（review208-1）"。）

## 审核修正（review208-1）

第 1 轮审核提出的风险 1–4 与建议，分两批处理。没有新增政策数字、日期或来源；新增文案键只描述本站做法。

### 1. 做了什么（按 commit 列）

风险 1–4 修正：

- `7dda5ece` Fix: 别国方法说明页范围段落与卡片之间留出间距（风险 1、建议 1，PROGRESS 3017）。卡片下方的 `<id>.scope` 段落加 `afterCards` 样式（`.body .afterCards { margin-top: 24px }`，与英国页卡片下方 notice 的间距相同）。英国页不出这一段，快照不变。
- `65a7b140` Fix: 美国方法说明页在范围之后显示排除范围（风险 2、建议 4 后半，PROGRESS 3018）。`us.scope` 之后接 `us.outOfScope`，与美国首页"建模范围"一致；其他国家首页没有排除范围文案，不加。
- `7f055223` Fix: 方法说明页说明结果栏目按所选路径显示（风险 3 第一点，PROGRESS 3019）。国家模块带 `useResultRuleSets` 时（目前只有日本），卡片下方加通用说明（新键 `about.country.resultRuleSets`，中英文）。
- `48b06e05` Fix: 日本、爱尔兰、马来西亚第二个规则集卡片复用结果页的栏目说明（风险 3 第二点，PROGRESS 3020）。第二张卡片改用结果页已有的说明：日本 `jp.result.reformNotice` 与 `jp.result.familyStayReformNotice`，爱尔兰 `ie.result.draftBillNotice`，马来西亚 `my.result.amendmentNotice`；其余卡片仍用通用句。
- `6f434b33` Fix: 只有一个规则集的国家方法说明页小节标题用单数说法（风险 3 第三点，PROGRESS 3021）。新键 `about.country.columnTitle`；日本、爱尔兰、马来西亚仍用复数标题，英国仍用原键（快照不变）。
- `27ef48b4` Fix: 别国方法说明页的分享隐私说明不再提主申请人（风险 4，PROGRESS 3022）。别国改用新键 `about.country.sharePrivacy`；英国仍用 `about.sharePrivacy` 原文（快照不变）。

`4a0513ef` Fix: 三国首页逐个规则集核对日期、首页清单间距与 11 国首页免责链（PROGRESS 3023–3025）。实现者改了可写的文件，各国首页部分由统筹按下面的写法补齐，跑完门禁后一并提交：

- 三国首页核对日期逐个写出（PROGRESS 3023；参数与写法已在第 2 轮审核后改掉，见"审核修正（review208-2）"）。`components/policy-status.tsx` 的 `PolicyStatus` 加可选参数 `ruleSetDates`。传入且所显示规则集的 `asOf` 不同时，每个规则集写一段"规则集标题（政策核对截至：日期）"（英文 "Title (Policy checked as of: date)"）：标题用 `ruleSetTitle`，日期取 `country.policy.parameters[ruleSet.id].asOf`，括号与冒号用 `punct`，与方法说明页的写法相同；日期相同或不传参数时仍是原来的单行"政策核对截至 日期"。只有日本、爱尔兰、马来西亚首页传这个参数；结果页（`result-view.tsx`）、情景对比页（`whatif-lab.tsx`）、英国与其余 8 国首页不传，渲染不变。
- 首页清单间距（PROGRESS 3024）。`app/hub-content.tsx` 的 `#country-notes` 清单 `ul` 加 `className={styles.countryNotes}`；`app/site.module.css` 加 `.countryNotes li + li { margin-top: 8px; }`，只作用于这份清单。
- 11 国首页免责说明链到方法说明页（PROGRESS 3025）。英国以外 11 国首页的 `home.disclaimer` 段落末尾与英国首页一样加 `{' '}<Link href={countryPath('<id>', 'about')}>{t('about.link')}</Link>`。
- 测试（`test/country-about-pages.test.tsx`）：12 国 × 中英文渲染首页，取顶部 `PolicyStatus` 一节：日本、爱尔兰、马来西亚先断言两个规则集日期不同，再断言没有单行写法、每个规则集一段"标题（政策核对截至：日期）"、共两个 `<time>`；英国（日期取 `policyAsOf`）与其余 8 国（取第一个规则集的 `asOf`）断言单行且只有一个 `<time>`。日期都从参数读取，没有日期字面量。12 国免责说明段落断言为"`home.disclaimer` + 指向 `/<country>/about` 的 `about.link` 链接"。首页中英文断言清单 `ul` 带 `countryNotes` 类、样式表有 `.countryNotes li + li` 规则。

### 2. 怎么验证的（命令与结果）

- 风险 1–4 的六个提交各自附了测试（见 PROGRESS 3017–3022），提交时由当时的实现者跑门禁并通过 git hook。
- `4a0513ef` 提交前，统筹在工作目录根跑完整门禁：lint、typecheck、test、web build 退出码均为 0，网页测试 4,895 项全部通过。

### 3. 没做或没验证的

- 三国首页逐项日期与首页清单间距的排版，视觉验收由统筹在浏览器里做。

### 4. 发现与建议（范围外，没实现）

- 无新增。

## 审核修正（review208-2）

第 2 轮审核结论为通过，提了风险 1–3 与建议 1–3。本轮按统筹决定处理风险 1–3 与建议 1、3；建议 2 不改。没有新增政策数字、日期、来源或文案键。

### 1. 做了什么

- 核对日期一律按显示的规则集判断（风险 1、2，PROGRESS 3026）。`components/policy-status.tsx` 的 `PolicyStatus` 去掉 `ruleSetDates` 参数，总是按本页显示的规则集 `resultRuleSets(country.policy, result)` 判断（有结果时按结果，没有时就是 `displayedRuleSets`，与下方徽标同一组规则集）：这些规则集的 `asOf` 相同时仍是原来的单行（日期取传入的 `asOf`），不同时逐个写出。只显示一个规则集（或没有）时不读取 `parameters`。于是日本、爱尔兰、马来西亚的首页、结果页、情景对比页口径一致；日本结果只按所选路径显示一栏时为单行。三国首页（`app/japan/japan-content.tsx`、`app/ireland/ireland-content.tsx`、`app/malaysia/malaysia-content.tsx`）去掉 `ruleSetDates` 属性。英国与其余 8 国的规则集只有一个或日期相同，渲染与 origin/main 相同。
- 不再出现相邻括号（建议 1，PROGRESS 3027）。逐个写出时，`PolicyStatus` 每段写成"政策核对截至 日期 · 规则集标题"（英文 "Policy checked as of date · title"）；方法说明页来源清单每项写成"政策核对截至 日期 · 规则集标题：`id`"。原来的"标题（政策核对截至：日期）"在爱尔兰、马来西亚以括号结尾的标题后面会出现"）（"或 ") ("。单行写法不变，英国页快照不变。
- 测试（`test/country-about-pages.test.tsx`）：
  - 三国首页中英文：先断言两个规则集日期不同，再断言没有单行写法、每个规则集一段"日期 · 标题"、这一节不出现"）（"或 ") ("、共两个 `<time>`。英国与其余 8 国首页断言规则集日期相同、单行且只有一个 `<time>`。
  - 三国结果页与情景对比页：直接渲染 `PolicyStatus` 并传入该国的结果（每个显示的规则集一栏），中英文断言与首页相同的逐个写法；日本结果只有第一栏或没有栏目时断言单行。
  - 方法说明页：日期不同的国家，来源清单每项按"政策核对截至 日期 · 标题：`id`"断言，来源一节不出现相邻括号。
  - 日期都从参数读取，没有日期字面量。
- 报告（风险 3、建议 3）："审核修正（review208-1）"一节改为最终状态，补记 `4a0513ef` 与门禁结果。

### 2. 怎么验证的

- 统筹在提交 `b897bc2c` 前运行门禁：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 与 `pnpm --filter web build` 退出码 0（网页测试 4,903 项）；新测试里两处"不是单行"的断言原写作不含"政策核对截至 <time"，与逐个写出的每一行同样开头冲突，统筹改为断言不含单行结尾 `</time></p>`。e2e 241 项通过。
- 代码里确认：`PolicyStatus` 的调用点只剩 `country`、`asOf`、`result` 三个参数，全库没有其他地方用 `ruleSetDates`；只有日本带 `useResultRuleSets`，所以爱尔兰、马来西亚的结果页与情景对比页总是显示两个规则集。

### 3. 没做或没验证的

- 建议 2（日本方法说明页第二张卡片两段结果页说明的收尾重复）不改：卡片原样复用结果页已在用的说明，改写就要新写政策描述。
- 没有在浏览器里看三国首页、结果页、情景对比页与方法说明页的新写法，视觉验收留给统筹。

### 4. 发现与建议（范围外，没实现）

- `test/rule-set-columns.test.tsx` 用模拟数据给英国加了一个核对日期更晚的未来版本规则集，与现行规则同时显示；在这个模拟里，英国结果页、情景对比页与首页顶部也会逐个写出两个日期（与方法说明页已有的做法一致），该测试只断言较晚的日期出现，写法上仍应通过。以后英国真的出现这种版本时，顶部会变成两行。

## 审核修正（review208-3）

第 3 轮审核结论为通过，没有问题项。

- 建议 2：日本单栏用例补上只显示第二栏（家族滞在等）的情形，三种单栏情形（只第一栏、只第二栏、没有栏目）都断言为单行。
- 建议 1：上一节"怎么验证的"补记 `b897bc2c` 的门禁与 e2e 结果。
- 风险 1（日本只评估永住取消时，结果页第二栏写该规则集的核对日期 2026-12-01，而不是只取永住取消参数文件的 2026-11-29）：不改。规则集的核对日期按它的全部参数文件取较晚的一个（`lib/japan-policy.ts`），首页、政策依据页、方法说明页、结果页同一口径；不涉及规则、结论或法定日期。
