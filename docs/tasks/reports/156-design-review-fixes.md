# 任务 156：页面设计评审（Gemini）意见的修正

实现者：Claude Opus 5.5（子 agent）。分支 `fable/156-design-review-fixes`。

只改样式与版式：规则、参数、评估逻辑与文案含义不变。新增界面文字（在留徽章短写、对比页结果摘要）中英文都走现有 i18n 文件。共用样式在共用文件里改一次。`app/game-shell/` 与 `components/questionnaire-shell.tsx` 只动了一处：问卷进度条外面包一层条件。

## 1. 做了什么（按 commit，编号对应评审"问题"一节）

| PROGRESS | commit | 评审编号 |
|---|---|---|
| 1900 | `Fix: 提示框紧跟按钮或卡片时保留 24px 上边距` | 2 |
| 1901 | `Fix: 游戏桌面端地点按钮不再溢出压住锁图标，工具栏按钮聚拢` | 1、10 |
| 1902 | `Fix: 游戏手机端进度卡单列、数值条加槽位轮廓、在留徽章补语境` | 5 |
| 1903 | `Fix: 手机端顶栏在 440px 以下分两行并拉开导航链接间距` | 4 |
| 1904 | `Fix: 十二国首页统一两栏英雄区、按钮行与区块顺序，英国标题标出国名` | 3 |
| 1905 | `Fix: 问卷单步不显示进度条、选框加深描边、日本路径分组分两列、文字链接补足点击高度` | 7 |
| 1906 | `Fix: 入口页英雄区与卡片同宽、路线标签最多 4 个，政策页与说明页栏宽和徽章重复修正` | 8 |
| 1907 | `Fix: 结果页手机端操作区收紧、去掉重复跳转，对比页手机端加结果摘要` | 6 |
| 1908 | `Fix: 对比页禁用控件可辨、前后值紧凑、规则状态不孤立分隔符，分享链接位置与对比页一致` | 9 |
| 1909 | `Fix: 结果页手机端顶部按钮英文界面也能同行` | 6（截图核对后补） |
| 1910 | `Test: 马来西亚对比页断言随规则状态标记调整` | 9（门禁发现：测试断言 `编号 ·`，改为 `编号 <span`，正反断言都跟着改，不让否定断言空过） |
| 1911 | `Docs: 任务 156 报告` | — |

### 逐项：改前现象 → 改后结果

下面"改后"都按本地构建的截图核对过（截图见第 2 节，文件名与评审截图一致）。

1. **游戏桌面端地点网格**（`app/uk/game/game.module.css`）
   - 改前：右侧列 250px，按钮 `word-break: keep-all`。"行政书士事务所"溢出，压在锁图标上；"社区日语教室"贴着锁图标。
   - 改后：右侧列改为 292px。按钮改为弹性居中，仍保留 `keep-all`（中文地名整词优先），另加 `overflow-wrap: anywhere`，放不下时折行、不再溢出。锁定地点右内边距 26px → 30px。网格同行按钮本来就拉伸等高，未改。
   - 核对：日本游戏中文界面里，"行政书士事务所"单行放下，与锁图标留有间隔。加拿大游戏英文界面里，"Maple Harbour Community College"等长地名正常折成 2–3 行，不压锁图标。
   - 画布尺寸逻辑没动，地图区随之窄 42px，由 Phaser 自适应。
2. **`.notice` 上边距被 `.body p` 覆盖**（`app/site.module.css`）
   - 改前：`.body p { margin-top: 0 }` 压过 `.notice { margin: 24px 0 }`。英国问卷"返回核对收入"按钮、说明页两张卡片下面的提示框都贴边。
   - 改后：外边距改由 `.body .notice` 设置，提示框前面是按钮或卡片时也保留 24px。截图核对了英国问卷第 9 步中英文与说明页。十二国共用。
3. **十二国首页统一**（11 国 `*-content.tsx`、`app/uk/home-content.tsx`、i18n）
   - 改前：其余 11 国是单栏 720px，游戏入口是撑满宽度的 3:1 大横幅。英国没有"政策依据"次入口，其他国家有。手机端主按钮只有英国是全宽。区块顺序也不一致：英国"本机保存的情景"在"开始前"之前，其他国家相反。英国主标题没有国名。
   - 改后：11 国套用英国的 `homeHero` 两栏，桌面端右侧 340px 放游戏入口卡，960px 以下与英国一样落到按钮行下面。十二国按钮行都加 `homeActions`（手机端主按钮全宽），都带"政策依据"文字链接（英国补上；手机端居中）。区块顺序统一为英国现在的顺序。英国标题改为"英国：了解可能适用的移民路径"／"United Kingdom: explore potentially relevant immigration pathways"。
   - 核对了日本、马来西亚、加拿大、希腊首页的桌面与手机截图，中英文都看过。
4. **手机端顶栏**（`app/site.module.css`）
   - 改前：390px 宽时品牌、三个导航链接、语言按钮挤在一行，链接间距 6px。
   - 改后：两行断点由 375px 放宽到 440px。第一行是品牌与语言按钮，第二行是导航链接，间距 20px。441–600px 仍为单行，链接间距 6px → 16px。
   - 核对：390px 中英文（"All countries · Policy · About"）都不挤、不溢出，全部截图无横向滚动。
5. **游戏手机端**（`game.module.css`、i18n）
   - 改前：两张进度卡并排各约 160px。数值条 5px，槽位与背景对比约 1.27:1。在留徽章只写"12月"。
   - 改后：
     - 760px 以下进度卡单列。
     - 数值条加 1px 浅色槽位轮廓（`rgb(255 249 236 / 45%)`，对背景约 3.7:1）。高度桌面 8px → 10px、手机 5px → 8px，扣掉轮廓后填充高度不比原来少。
     - 徽章短写改为"在留30月"／"27m left"（`game.visaShort`，读屏仍读完整的"在留期限剩余 N 个月"）。
   - 核对了日本、希腊游戏手机端中英文 HUD 截图，一行放得下。
6. **手机端结果页与对比页**（`site.module.css`、`result.module.css`、`gap-summary.tsx`、`whatif-lab.tsx`、`whatif.module.css`、i18n）
   - 改前：
     - "情景实验室"与"修改输入"各占一行。
     - 有顶部跳转栏时，卡片内还重复"跳到已公布改革"。
     - "更多"是灰色方块按钮。
     - 对比页手机端的结果卡片在约 1800px 的控件之下。
   - 改后：
     - 两个按钮放得下时同行（手机端内边距 10px 12px、字号 16px、间距 12px），中英文 390px 都已同行。
     - 用 CSS 兄弟选择器在有跳转栏时隐藏卡片内的跳转。对比页没有跳转栏，那里的卡片内跳转保留。
     - "更多／收起"改为文字链接样式，点击高度仍为 44px。
     - 对比页手机端在控件之后、卡片之前加"结果摘要"：每栏一项，写结论与日期前后变化，数据就是页面已算出的 `after` 结果，无新状态、不吸顶。每项带"查看……的对比详情"锚点链接。链接点击时只滚动，不改地址栏：对比页的地址 hash 存的是情景，改 hash 会重载情景。768px 及以上隐藏。新增 `whatif.summary`、`whatif.summaryJump` 中英文。
   - 评审第 6 项第（3）点"桌面端两栏下方小标题不能横向对齐"不在 brief 范围内，未改。
7. **问卷页**（`questionnaire-shell.tsx`、`form.module.css`、`app/japan/simulate/page.tsx`、`site.module.css`）
   - 改前：
     - 只有一步时也画满格进度条。
     - 日本问卷的总提示与子分组标题同样 1.2rem 粗体，26 个复选单列排下来。
     - 未选中的原生选框是细灰边。
     - 问卷"首页"文字链接没有点击高度。
   - 改后：
     - `sequence.length === 1` 时不渲染进度条，保留"步骤 1 / 1"文字。
     - 日本三组路径改为子分组：1rem 标题，上方 1px 分隔线，与总提示拉开层级。768px 以上复选列表分两列。
     - 未选中的复选框、单选框用 `outline: 2px solid #0b0c0c; outline-offset: -2px` 画出与输入框一致的深色边。仍是原生控件，键盘与读屏行为不变。获得焦点时让位给原有的黄色焦点框。单选框加 `border-radius: 50%`，让轮廓随圆形。
     - 按钮行里没有 class 的文字链接（问卷"首页"、首页"政策依据"、对比页"返回结果"）统一 `inline-flex`，最小高度 44px。
   - e2e 里 10 处"第 1 步断言进度条可见"改为断言步骤文字：日、美、新、加、德、西、爱、葡、马各 1 处，希腊 1 处改为断言"步骤 1"。
8. **入口页与政策页**（`site.module.css`、i18n、`page.test.tsx`、`policy-page.tsx`、`policy-status.tsx`、`policy.module.css`、`about-content.tsx`）
   - 入口页：
     - 改前：英雄区 720px，中文标题落单字"径"，宽度 720 → 1064 → 720 来回切换。
     - 改后：英雄区与卡片网格同宽（1064px），标题 `text-wrap: balance`，导语限 820px。中文标题一行放下，英文手机端分行均衡。
   - 路线标签：
     - 规则统一为"每张卡最多 4 个，按原顺序取前 4 个，其余已写在说明文字里"，数据仍在各国 i18n 的 `hub.xx.paths`。
     - 澳（6→4）、加（7→4）、马（7→4）、葡（7→4）、西（5→4）中英文各删去多出的标签。
     - 删掉的路线都在同卡说明文字里。西班牙的"欧盟自由流动永居"由说明里的"八条路径"概括。
     - `page.test.tsx` 补 ≤4 断言。
   - 政策页：
     - 只有一个规则集时单列、限宽 720px（日本等）。
     - 状态徽章与标题同名时不再显示徽章：英国"现行法律"卡；说明页同理。"已公布改革"卡的徽章是"已公布、未生效"，保留。为此把状态文字抽成 `ruleSetStatusText(ruleSet, locale)`，`RuleSetStatus` 组件改为调用它，输出不变。
     - 变更日志整个 `ol` 限宽 720px，标题与正文同宽。
     - 手机端来源链接最小高度 44px，行间距 4px，列间距 20px。
   - 英国说明页："如何理解结果的两栏"从 720px 窄栏移出，与结果页两栏同宽（卡片约 468px）。其后的提示框仍是 720px。
9. **对比页**（`whatif.module.css`、`whatif-lab.tsx`、`result-view.tsx`、`result-page.tsx`）
   - 禁用控件：
     - 改前：禁用的输入框、下拉框仍是 2px 黑边、白底、黑色粗体标签。
     - 改后：边框 #b1b4b6、底色 #f3f2f1、文字 #505a5f，滑块改为灰色。用 `:has(:disabled)` 让所在字段的标签同步变为 #505a5f 常规字重，对白底 7:1，不低于正文对比要求。
   - `.change`：
     - 改前：`1fr auto 1fr` 网格，短值与箭头之间空出约 100px。
     - 改后：弹性排列，间距 4px 12px，放不下时折行。
   - 规则编号与状态：
     - 改前：分隔符留在行尾。
     - 改后："· 状态"放进一个不折行的 `span`，折行时分隔符跟着状态走。
   - "复制分享链接"：
     - 改前：结果页里在标题之上。
     - 改后：`ResultView` 新增 `share` 插槽，结果页把分享控件放在标题与导语之下，与对比页一致。只有拦截结论、没有栏目时，也放在导语之下。
10. **游戏桌面端工具栏**（`game.module.css`）
    - 改前：`space-between` 把三个按钮拉到左、中、右。
    - 改后：去掉 `space-between`，桌面端（≥761px）"背包 / 镇民""收藏"聚拢在左，"换角色"靠右。手机端底栏不变。
    - 室内画布左右的深色留边来自 Phaser 的等比缩放，纯 CSS 改不了，按 brief 未处理。

## 2. 怎么验证的

- 视觉核对：
  - 本地构建：`pnpm --filter web build` + `E2E_PORT=4520 node apps/e2e/serve.ts`。
  - 截图脚本：`<scratchpad>/shoot-156.mjs`，使用 worktree 里的 Playwright。
  - 设备：桌面 1440×900（deviceScaleFactor 2）、手机 390×844（deviceScaleFactor 3），中文与英文各一遍。
  - 截图目录：`<scratchpad>/design156/after/`（英文在 `en/` 子目录），截图不进仓库。
  - 页面：评审的 15 个页面，加上日本游戏开场与第 1 天；另加加拿大、希腊的首页、问卷、选角页与游戏开场、第 1 天。
  - 每页记录 `scrollWidth > innerWidth`，全部 0 处横向溢出。逐项结果见第 1 节。
  - 截图核对后补了 1909：英文结果页两个按钮原先折成两行，改字号后同行。
  - 截图完成后已按 PID 停掉本地服务，4520 无残留监听。
- 门禁：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build` → 第一次退出码 1：`malaysia.test.tsx` 的对比页断言写死了 `编号 ·`，见 1910。修正后重跑 `GATE EXIT 0`：lint 通过、typecheck 通过；测试 engine 6174 通过 1 跳过，game 1616，web 1380，其余包 3 + 67，全部通过；build 通过。英国平衡测试这次没有超时。
- e2e：`cd apps/e2e && E2E_PORT=4520 npx playwright test tests/a11y.spec.ts tests/site.spec.ts tests/mobile.spec.ts tests/questionnaire.spec.ts tests/japan.spec.ts tests/japan-game.spec.ts --reporter=line` → desktop 与 mobile 两个项目共 103 项全部通过，`E2E EXIT 0`。本机默认 `ignoreSnapshots`，基线截图断言没有比对。跑之前与跑完后都确认 4520 无监听；跑完已删除 `apps/e2e/test-results`。
- 提交钩子（敏感信息检查）每次提交都通过，未用 `--no-verify`。

## 3. 没做或没验证的

- 视觉回归基线没有更新，也没有提交 `apps/e2e/tests/__screenshots__/` 下的任何文件。请协调员用基线工作流在分支上重生成：
  - `site.spec.ts`：`home.png`（英国首页标题带国名、多了"政策依据"链接）与 `simulate-step-1.png`（选框深色描边、按钮行文字链接高度）。这两张肯定会变。
  - `game.spec.ts`：`game-start.png`。
  - `mobile.spec.ts`：`mobile-game-start.png`。
  - 后两张截的是选角页，本次改动的游戏样式（地点列、工具栏、数值条、进度卡）都不在选角页上，预计不变；不过本机无法比对，建议一并重生成确认。`ending-memories.png` 不受影响。
- 其余国家的 e2e（`australia.spec.ts` 等 9 个国家的问卷、对比页 spec）本机没跑。改了其中 9 个文件的第 1 步断言，由 CI 的 e2e 覆盖。
- 评审第 6 项第（3）点（桌面结果页两栏下半部小标题横向对齐）、第 8 项的入口页特性徽章外观、第 10 项的室内画布留边与选角页提示小字，不在 brief 取舍范围内或纯 CSS 无法处理，未改。
- 游戏室外地图、多弹窗的手机端观感（评审"待确认"第 5 项）没有专门截图。

## 4. 发现与建议（范围外，不实现）

- 结果页与对比页卡片里，栏目标题"现行法律"与同名状态徽章同样重复（本次只按 brief 处理了政策页与说明页的规则集卡片），可以用同一个 `ruleSetStatusText` 比较后去掉。
- 对比页 `RuleSetStatus` 徽章与下面的"之前 → 之后"小字之间没有间距，紧贴在一起。
- `apps/e2e/tests/spain.spec.ts` 在 main 上就不符合 Prettier 格式（本次只改了一行断言，未整体格式化）。
- 首页游戏入口在 960px 以下仍是按钮行下面的整宽横幅（与英国现状一致）；如要进一步缩短手机首屏，可在窄屏改为左图右文的紧凑卡。

## 5. Gemini 复看后的修正（任务 156 复看）

依据 `<coordinator>/design2/review2.md` 与协调员的取舍。截图：`<scratchpad>/design156/after2/`（英文在 `en/`），本地构建，端口 4520，起停按 PID。截图脚本同时记录了每个第一步问卷有没有进度条、游戏地点面板与画布高度、工具栏底边、手机端滚到底时末行文字与吸底栏的位置。

### 5.1 做了什么（按 commit）

| PROGRESS | commit | 复看编号 |
|---|---|---|
| 1912 | `Fix: 结果与对比页去掉同名徽章、摘要日期整组换行、规则状态用间距分隔（任务 156 复看）` | 3、4、5 |
| 1913 | `Fix: 游戏桌面端地点面板与画布等高、工具栏在 900px 高内可见，手机徽章留出间距（任务 156 复看）` | 6、9（游戏） |
| 1914 | `Fix: 首页标题均衡换行、手机首页政策依据链接左对齐（任务 156 复看）` | 8、9（首页） |
| 1915 | `Docs: 任务 156 报告补复看修正一节` | — |

### 5.2 逐项：改前现象 → 改后结果

1. **美国问卷单步仍有满格进度条**：查证后没有代码改动。
   - 复看引用的 `after-*-us-simulate.png` 就是上一轮 `<scratchpad>/design156/after/desktop-us-simulate.png` 那批截图，图里"步骤 1 / 1"下面没有进度条。美国问卷也走 `QuestionnaireShell`，上一轮的条件判断已经覆盖。
   - 本轮逐国读了 DOM（`main [role=progressbar]`），中英文、桌面与手机都一致：
     - 第一步只有一步、不显示进度条的有 7 国：加、美、西、葡、日、德、马。
     - 第一步本来就有多步、照常显示进度条的有 5 国：英（9 步）、澳（1/7）、新（1/2）、希（1/3）、爱（1/2）。
   - 截图见 `after2/{desktop,mobile}-<国家>-simulate.png`。复看这一条应是误读。
2. **英国说明页两栏卡片仍在 720px 窄栏**：同样没有代码改动。上一轮 1906 已把这一节移出窄栏。本轮截图 `after2/desktop-uk-about.png` 里两张卡片各约 468px，与结果页两栏同宽（1064px 内两栏）。
3. **结果页与对比页"现行法律"卡片下的同名徽章**：
   - 改前：标题与徽章都是"现行法律"。
   - 改后：比照政策页，状态文字与栏目标题相同时不渲染徽章。改革栏的"已公布、未生效"保留。
   - 改动在 `CountryAssessmentColumns` 与对比页的栏目卡片，用 `ruleSetStatusText`。核对图：`after2/desktop-uk-result.png`。
4. **手机对比页摘要的日期在箭头后断行**：
   - 改前：`2028-12-18 →` 留在行尾。
   - 改后："前值 → 后值"放进一个 `white-space: nowrap` 的 `inline-block`，标签太长时整组换到下一行。核对图：`after2/mobile-uk-whatif.png`。
5. **规则条目"· 状态"换行后句首带点**：
   - 改前：字面圆点跟着状态折行，出现在行首。
   - 改后：编号与状态各放一个 `span`，`ruleMeta` 改为弹性换行，列间距 16px，不再有圆点。
   - 马来西亚对比页测试的正反断言改为匹配 `<span>编号</span>`。
   - 核对图：`after2/desktop-uk-whatif.png`。
6. **希腊等 19 个地点的国家，桌面端工具栏被裁**：
   - 先统计了十二国的地点数：西、希、马各 19 个，最多；澳、新、加、葡、日、德各 18；爱 17；英、美 16。
   - 地点面板：
     - 改前：面板比画布高约 40px。
     - 改后：桌面端地点面板加 `contain: size`、`align-self: stretch`、`overflow-y: auto`，自身内容不再撑高这一行。面板与画布区等高（三国都是 478px），放不下的约 30px 在面板内滚动。
     - 面板加 6px 内边距，列宽 292px → 304px，避免焦点框被裁。
   - 工具栏：
     - 改前：面板等高后工具栏仍会超出视口，因为下方进度卡的缺口说明很长。西班牙中文工具栏底边 934px，英文 978px；希腊、马来西亚英文约 912–914px。
     - 改后：把进度卡移到工具栏之后。这是 `game-client.tsx` 里移动一个 JSX 块，桌面端顺序变为地图 → 操作提示 → 工具栏 → 进度卡；手机端工具栏吸底，不受影响。
     - 结果：1440×900 下十二国游戏的工具栏底边都在 737px，西、希、马、日中英文都实测过。
7. **手机端游戏滚到底，末行被吸底栏挡住**：没有代码改动。
   - 实测滚到底时，页脚末行文字底边在 756px；吸底栏顶边中文 786px、英文 771px（英文"Change character"折两行，栏更高）。末行都在吸底栏之上，现有的 `siteFooter` 底部内边距（88px + 安全区）已足够。
   - 复看看到的是初始位置的截断。
   - 截图：`after2/mobile-{jp,ca}-game-bottom.png`，中英文各一张。
8. **首页大标题孤字**：
   - 改前：加拿大桌面端标题末尾孤字"拟"。
   - 改后：`.homeHero h1` 加 `text-wrap: balance`，不支持的浏览器保持现状。加拿大桌面端标题均衡为"加拿大永居、入籍 / 与移民路径模拟"。十二国首页截图都已核对，入口页标题上一轮已加同样规则。
9. **手机游戏徽章间距、手机首页链接对齐**：
   - 状态栏第二行 `hudBottom` 的间距由 4px 改为 8px，"在留30月"／"30m left"与存款图标之间留出 8px。
   - 手机首页"政策依据"链接去掉居中，与上下文一样左对齐。

### 5.3 怎么验证的

- 门禁：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build`，日志 `gate-156-r2.log`，`GATE EXIT 0`。测试数：engine 6174 通过 1 跳过，game 1616，web 1380，其余 3 + 67。
- e2e：brief 的 6 个 spec 加 `united-states.spec.ts`、`greece-game.spec.ts`、`canada-game.spec.ts`，desktop 与 mobile 两个项目共 115 项全部通过，`E2E EXIT 0`，日志 `e2e-156-r2.log`。跑前跑后 4520 都无监听，`apps/e2e/test-results` 已删除。
- 本轮截图全部页面无横向溢出。

### 5.4 没做的（协调员取舍）

- 桌面结果页两栏下半部小标题的横向对齐。
- 对比页中栏与右栏条目数不同造成的留白。
- 入口页下半部"开始前"等文字区保持 720px 阅读宽度。
- 澳大利亚卡片因单个标签较长仍占三行。
- 室内画布左右留边。
- 对比页摘要改成吸顶。

### 5.5 需要重生成的视觉基线（更新）

- `site.spec.ts` 的 `home.png`：英国首页标题均衡、"政策依据"左对齐。
- `site.spec.ts` 的 `simulate-step-1.png`。
- `game.spec.ts` 的 `game-start.png` 与 `mobile.spec.ts` 的 `mobile-game-start.png`：都截选角页，本轮改动不在选角页上，预计不变，建议一并重生成确认。

## 6. 代码审核修正（review156-1）

依据 `<coordinator>/t30/review156-1.md` 与协调员的取舍。起点：协调员合入 main 后的 `482ad852`。截图在 `<scratchpad>/design156/after3/`（英文在 `en/`），本地构建，端口 4520，起停按 PID。

### 6.1 做了什么（按 commit）

| PROGRESS | commit | 审核编号 |
|---|---|---|
| 1916 | `Fix: 对比页摘要跳转移动焦点到目标栏标题，摘要与详情共用配对（review156-1）` | 问题 1、建议（复用配对） |
| 1917 | `Test: 问卷 e2e 首步按单步与多步分别断言进度条（review156-1）` | 问题 2 |
| 1918 | `Fix: 西班牙入口卡说明补回欧盟自由流动永居，省略标签逐条可在说明里找到（review156-1）` | 问题 3 |
| 1919 | `Fix: 选框深色描边只用于未选状态（review156-1）` | 风险 2 |
| 1920 | `Fix: 中文在留徽章短写改为在留剩N月（review156-1）` | 建议（徽章短写） |
| 1921 | `Docs: 任务 156 报告补代码审核修正一节（review156-1）` | — |

### 6.2 逐项：改前 → 改后

1. **摘要跳转不移动焦点**：
   - 改前：手机对比页"结果摘要"的"查看……的对比详情"是只含标题片段的 `<a href="#…-heading">`，点击时阻止默认导航、只滚动，焦点留在原处。
   - 改后：
     - 改为按钮，调用结果页同一个 `jumpToAssessment`（由 `result-view.tsx` 导出）：滚动到目标栏标题，并把焦点移到 `tabIndex={-1}` 的标题。
     - 对比页栏标题补 `tabIndex={-1}`；它的焦点框沿用站点对 `h2[tabindex='-1']` 的处理。
     - 摘要与对比栏共用 `WhatIfLab` 里算好的同一份 `pairById` 配对结果。
   - 测试：新增 `test/whatif-summary.test.tsx`，中英文各 1 项，断言：
     - 不再出现 `href="#`；
     - 每栏一个按钮，触发后 `document.activeElement` 是该栏标题；
     - 地址 hash 不变。
   - 浏览器实测：点第一个按钮后，焦点在 `current-law-2026-11-heading`，hash 不变。
2. **问卷 e2e 首步回归检查**：上一轮改过的 10 处逐个核对，并给英国、澳大利亚补上首步断言：
   - 只有一步的加、美、德、日、马、葡、西：断言 `#form-progress-label` 的完整文字是 `步骤 1 / 1`（英文用例为 `Step 1 of 1`，按各用例的字典拼出），并且 `main` 里的 `progressbar` 数量为 0。
   - 首屏多步的爱（2 步）、新（2 步）：断言进度条可见且 `aria-valuenow` 为 1。
   - 希腊（3 步）：恢复为断言进度条可见且 `aria-valuenow` 为 1。
   - 英国 `questionnaire.spec.ts`（9 步）与澳大利亚 `australia.spec.ts`（7 步）：点"开始模拟"后补同样的首步断言。
   - 截图脚本读到的 DOM 与此一致：日、美、西 `步骤 1 / 1`、无进度条；爱、新 `1 / 2`、希 `1 / 3`，进度条值为 1。中英文、桌面与手机相同。
3. **西班牙卡片说明里没有被省略的路线**：
   - 中文说明改为"核对八条路径（含欧盟自由流动永居）的……"，英文在"across eight pathways"后补", including EU free movement permanent residence"。
   - 十二国核对结果：只有澳、加、西、马、葡五国省略过标签，其余七国标签本来就不超过 4 个。
   - `page.test.tsx` 新增数据断言：五国每个被省略的标签，其名称或等价说法逐条出现在该国中英文说明里。

| 国家 | 被省略的标签 | 说明里对应的文字（中文／英文） |
|---|---|---|
| 澳 | 返程 RRV、入籍 | 155/157 居民返程签证、公民身份／155/157 Resident Return、citizenship by conferral |
| 加 | 魁北克、大西洋、家庭担保 | 魁北克甄选、大西洋项目、配偶子女担保／Québec selection、Atlantic program、spouse or child sponsorship |
| 西 | 欧盟自由流动永居 | 欧盟自由流动永居／EU free movement permanent residence（本次补上） |
| 马 | RP-T、DE Rantau、就业准证 | 原文照列／RP-T、DE Rantau、Employment Pass |
| 葡 | 续期、自由流动、伴侣入籍 | 临时居留续期、欧盟自由流动永久权、伴侣取得国籍／temporary residence renewal、free movement、nationality through a Portuguese partner |

4. **已选控件也套深色描边**：
   - 改前：选择器只排除了键盘焦点，已选且失焦的控件也套着描边。
   - 改后：选择器改为 `:not(:checked, :focus-visible)`，描边只补在未选状态上。已选的复选框、单选框恢复原生外观（黑色填充，`accent-color` 不变）。
   - 特写截图：`after3/{desktop,mobile}-jp-checkboxes.png`、`after3/{desktop,mobile}-us-radios.png`，中英文都有。
5. **中文在留徽章短写**：
   - 改前："在留30月"。
   - 改后："在留剩30月"，与完整标签"在留期限剩余 N 个月"含义一致；英文"27m left"不变。
   - 390px 手机状态栏截图：一行放得下，与存款图标的 8px 间距仍在（`after3/mobile-jp-game-opening.png`）。

### 6.3 怎么验证的

- 门禁：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build`，日志 `gate-156-r3.log`，`GATE EXIT 0`。测试数：engine 6271 通过 1 跳过，game 1617，web 1410（含新增 2 项），其余 3 + 67。
- e2e：十二国问卷 spec，即 `questionnaire.spec.ts`、`site.spec.ts`、`mobile.spec.ts`、`a11y.spec.ts` 加十一国 `<country>.spec.ts`，desktop 与 mobile 两个项目共 117 项全部通过，`E2E EXIT 0`，日志 `e2e-156-r3.log`。本机默认不比对基线截图，所以没有基线断言失败。跑前跑后 4520 无监听，`apps/e2e/test-results` 已删除。
- 截图：
  - 手机对比页全页与摘要特写；
  - 日、美、西（单步）与爱、新、希（多步）问卷第一步，桌面与手机；
  - 入口页西班牙卡片；
  - 已选与未选的选框特写；
  - 手机游戏状态栏。
  - 以上中英文各一遍。

### 6.4 没做的（写明原因）

- 风险 1（440px 以下顶栏焦点跨行折返）：按协调员取舍不改 DOM 顺序。窄屏两行页眉的第一行是品牌与语言按钮，第二行是导航链接，DOM 顺序仍是品牌 → 导航 → 语言，键盘焦点会从第一行跳到第二行再回第一行。所有控件仍可达，焦点框可见；如要消除，需要把语言按钮移到导航之前，会改变桌面端的阅读顺序。

### 6.5 需要重生成的视觉基线（不变）

- `site.spec.ts` 的 `home.png` 与 `simulate-step-1.png`。
- `game.spec.ts` 的 `game-start.png` 与 `mobile.spec.ts` 的 `mobile-game-start.png`：都截选角页，预计不变，建议一并重生成确认。

## 7. 合入 main（葡萄牙、游戏外壳）

main 合入了葡萄牙改革修正（#8）与共用游戏外壳跟进（#9），到 `76c00e58`。协调员发起合并后，只有 `apps/web/components/whatif-lab.tsx` 冲突，由本任务解决；合并提交为 `Merge: 合入 main`。

- **冲突怎么解**：冲突块只在对比栏的渲染段。
  - main 一侧：给 `Comparison` 加了 `listRemoved={country.whatif.listRemoved}`，按国家开启"变为不适用"列表，葡萄牙用。
  - 本分支一侧：这一段已改为 `columns.map(...)`，即与手机摘要共用的那份 `pairById` 配对；栏标题带 `tabIndex={-1}`；同名徽章不显示。
  - 解法：以本分支一侧为准，补上 main 的 `listRemoved` 属性。`Comparison` 签名与 `diffPathways(..., listRemoved)` 在文件上方已自动合并。
  - 合并后：摘要与对比栏仍共用同一个 `columns`。"变为不适用"组与其他三组走同一段规则条目渲染，编号与状态用两个 `span`、靠间距分隔，没有前导圆点。
  - main 新增的 `· ${label}` 一类测试断言针对结果页与游戏的条目，不在对比页，合并后全部通过。
- **游戏外壳核对**（都是自动合并）：
  - `game-client.tsx`：#9 的 `visaPlaceOf`、`progressTitle`、`visaVisitLabels` 三处改动都在。本分支把 `ProgressBars` 挪到工具栏之后的改动也在，两边没有互相覆盖。
  - `hud.tsx`：只有 #9 改过（证件已过期也按 urgent 显示、`title` 用过期文案）。本分支的在留徽章与数值条改动在 i18n 与 `game.module.css` 里，不在 `hud.tsx`，同样都在。
  - `game.visaShort` 仍是"在留剩{count}月"／"{count}m left"，没有被国家覆盖。
- **证件已过期时的手机状态栏**：
  - 造法：日本游戏把存档日期改到 2029-06-01（在留期限 2027-03-31 已过）。
  - 截图：`<scratchpad>/design156/merge/{,en/}mobile-jp-game-expired.png`。
  - 结果：徽章按 urgent 样式显示红字白底"过期"／"Expired"，与右侧存款图标之间留有 8px，一行放得下；英文的 `aria-label` 与 `title` 都是"Period of stay expired"。
- **验收**：
  - 门禁：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build`，日志 `gate-156-merge.log`，`GATE EXIT 0`。测试数：engine 6275 通过 1 跳过，game 1632，web 1456，其余 3 + 67。
  - e2e：`questionnaire`、`site`、`mobile`、`a11y`、`portugal`、`game`、`life`、`greece-game`、`canada-game`、`japan-game`，desktop 与 mobile 两个项目共 123 项全部通过，日志 `e2e-156-merge.log`。跑前跑后 4520 无监听，`apps/e2e/test-results` 已删除。

## 8. 代码审核修正（review156-2）

依据 `<coordinator>/t30/review156-2.md`。上一轮的三项已由审核确认。截图在 `<scratchpad>/design156/after4/`（英文在 `en/`）。

### 8.1 做了什么（按 commit）

| PROGRESS | commit | 审核编号 |
|---|---|---|
| 1923 | `Fix: 手机游戏徽章共用短写改为中性的剩N月，在留剩只用于日本（review156-2）` | 问题 |
| 1924 | `Test: 摘要跳转单测改为渲染真实对比页并断言焦点落在真实栏标题（review156-2）` | 风险 |
| 1925 | `Docs: 任务 156 报告补代码审核修正一节（review156-2）` | — |

### 8.2 逐项：改前 → 改后

1. **徽章把旅行条件、证件有效期写成"在留"**：
   - 改前：上一轮（1920）把共用的 `game.visaShort` 改成了"在留剩{count}月"，各国手机徽章都回落到这一条。新西兰开局显示"在留剩17月"，完整标签却是"旅行条件剩余 17 个月"；加拿大显示"在留剩52月"，实际倒数的是身份证件有效期。
   - 改后：
     - 共用中文短写改为中性的"剩{count}月"，英文"{count}m left"不变。
     - 日本单独加 `jp.game.visaShort`："在留剩{count}月"，英文"{count}m left"，与完整标签"在留期限剩余 N 个月"一致。
     - 其余国家没有自己的 `visaShort`，都用中性短写。完整标签已经说明倒数的对象，短写不再另带名词。
   - 测试：`game-shell-countries.test.tsx` 新增 2 项，分别用日本与新西兰第一位角色的正常开局状态渲染手机状态栏，断言：
     - 完整标签（`aria-label`）与中文短写一致：日本"在留剩"，新西兰"剩"；
     - 新西兰不出现"在留剩"。
   - 截图实测（读状态栏 DOM）：

| 国家 | 中文完整标签（`aria-label`） | 中文短写 | 英文短写 |
|---|---|---|---|
| 日本 | 在留期限剩余 12 个月 | 在留剩12月 | 12m left |
| 新西兰 | 旅行条件剩余 17 个月 | 剩17月 | 17m left |
| 加拿大 | 身份证件剩余 52 个月 | 剩52月 | 52m left |

   - 十二国逐国核对（文案层面）：只有日本有自己的 `visaShort`，其余十一国都用共用短写。共用短写"剩N月"／"Nm left"只表达剩余月数，与各自完整标签的含义都一致。

| 国家 | 完整标签（中文） | 手机短写（中文／英文） | 是否一致 |
|---|---|---|---|
| 英国 | 签证剩余 N 个月（共用） | 剩N月／Nm left | 一致 |
| 澳大利亚 | 签证剩余 N 个月 | 剩N月／Nm left | 一致 |
| 新西兰 | 旅行条件剩余 N 个月 | 剩N月／Nm left | 一致（不再写"在留"） |
| 加拿大 | 身份证件剩余 N 个月 | 剩N月／Nm left | 一致（不再写"在留"） |
| 美国 | 绿卡有效期剩余 N 个月 | 剩N月／Nm left | 一致 |
| 西班牙 | 居留卡剩余 N 个月 | 剩N月／Nm left | 一致 |
| 希腊 | 居留卡剩余 N 个月 | 剩N月／Nm left | 一致 |
| 爱尔兰 | IRP 剩余 N 个月 | 剩N月／Nm left | 一致 |
| 葡萄牙 | 居留卡剩余 N 个月 | 剩N月／Nm left | 一致 |
| 日本 | 在留期限剩余 N 个月 | 在留剩N月／Nm left | 一致 |
| 德国 | 居留许可剩余 N 个月 | 剩N月／Nm left | 一致 |
| 马来西亚 | 准证剩余 N 个月 | 剩N月／Nm left | 一致 |

2. **摘要跳转单测只用假元素**：
   - 改前：测试为任意 ID 造一个可聚焦的假元素，抓不到真实标题丢了 `tabIndex` 或 ID 不匹配。
   - 改后：`whatif-summary.test.tsx` 改为渲染真实的英国对比页：用 `WhatIfView` 和英国家庭团聚样例草稿，并就地展开 `WhatIfView`→`WhatIfLab`→`MobileSummary`。测试从渲染树里取出：
     - 摘要按钮；
     - 页面里真实的栏标题，包括它的 `id` 与 `tabIndex`。
   - 模拟的 `document.getElementById` 只返回这些真实标题；只有带 `tabIndex` 的标题才会接受焦点，与浏览器一致。
   - 断言：
     - 每个按钮点击后，`document.activeElement` 是同 ID 的真实标题；
     - 该标题 `tabIndex` 为 -1；
     - HTML 里是 `<h2 id="…-heading" tabindex="-1">`；
     - 地址 hash 不变。中英文各 1 项。
   - 变异核对：分别去掉对比页标题的 `tabIndex`、把按钮指向错误的 ID，两种情况测试都失败；还原后通过。

### 8.3 怎么验证的

- `pnpm lint && pnpm typecheck` 退出码 0；web 包测试按包脚本（`--testTimeout=60000`）1458 项全部通过，日志 `gate-156-r4.log`。
- e2e：`mobile.spec.ts`、`japan-game.spec.ts`、`new-zealand-game.spec.ts`、`canada-game.spec.ts`，desktop 与 mobile 两个项目共 19 项全部通过，日志 `e2e-156-r4.log`。跑前跑后 4520 无监听，`apps/e2e/test-results` 已删除。
- 截图：日本、新西兰、加拿大手机游戏状态栏，中英文各一张，`after4/mobile-{jp,nz,ca}-game-hud.png`。徽章一行放得下，与存款图标仍有 8px。
- 这一轮按协调员要求没有跑完整验收。

### 8.4 视觉基线

- 不变：仍是 `site.spec.ts` 的 `home.png`、`simulate-step-1.png`，以及选角页的 `game-start.png`、`mobile-game-start.png`（预计不变，建议一并确认）。
