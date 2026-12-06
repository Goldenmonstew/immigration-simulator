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

### 本提交 Docs: 任务 208 报告（PROGRESS 3012）

- 本报告与 PROGRESS 3012。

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

- 日本、爱尔兰、马来西亚显示两个规则集，两个规则集的 `asOf` 不同（日本 2026-11-23 与 2026-12-01、爱尔兰 2026-11-23 与 2026-11-29、马来西亚 2026-11-24 与 2026-11-29）。方法说明页沿用英国的算法，显示较晚的那个；而各国首页的 `PolicyStatus` 显示第一个规则集的 `asOf`，所以这三国首页与方法说明页的核对日期不一样。要统一的话，需要先决定用哪一种口径。
- 这三国的两张卡片各自带着同一段 `<id>.scope`（brief 要求复用该键），页面上会重复一次。如果以后要让卡片分别说明各规则集的范围，需要给各规则集写各自的范围文案。
- 英国页的注释"As wide as the two result columns it explains"沿用了下来；只显示一个规则集的国家只有一张卡片，宽度仍按原来的 `ruleSets` 网格排。政策依据页在只有一个规则集时用了 `singleRuleSet` 样式，方法说明页要不要同样处理，可以在视觉验收时看。
- `about.intro` 的"推算定居路径"、`about.localPrivacy` 的"保存的情景"这类说法，12 国目前都适用，所以没换成新键；以后哪国的功能不同了，需要回头核对这几句。
