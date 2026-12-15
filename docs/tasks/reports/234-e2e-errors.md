# 任务 234 报告：e2e 能分辨错误页并收集页面报错；游戏 e2e 去随机

分支 `fable/234-e2e-errors`（从 main `ed6664d7` 建）。PROGRESS 第 3900–3904 条。依据体检 `t231/audit-web.md` 的 P1-2、P2-1。没有规则语义改动，判断、说明、PD、SRC 都没动。

结论：

- 新夹具第一次运行就抓到一个真问题：`/malaysia/policy` 每次打开都水合失败（React #418），已修好。第 1 轮审核后，国籍名改为固定名称表，不再依赖 ICU 数据。其余页面和用例没有未捕获报错，也没有停在错误页，没有加白名单。
- 游戏 e2e 改为在开局那一刻固定种子，12 份游戏 spec 两次运行的整季事件链逐一相同；快进改为按 45 秒预算推进。brief 写的"开局并关掉开场卡片后写死 randomState"我先用游戏包模拟核对过，做不到"每次事件链一样"，所以改了做法，理由见第 1 节第 3 个提交。

## 1. 做了什么（按 commit 列）

### `bbb51b0e` Fix：马来西亚政策页国籍名改用短名，消除水合报错（PROGRESS 3900）

- 怎么发现的：新夹具第一次跑 `site.spec.ts`，失败两例：`/malaysia/policy renders`，以及也会打开这一页的 Service Worker 离线用例。报错是 `Minified React error #418`（服务端渲染的文字与客户端不一致）。页面看上去正常，因为 React 丢掉这段服务端 HTML，在客户端重新渲染。
- 统筹也在线上 main（GitHub Pages）中文首次加载这一页时看到同一报错，同一构建下 `/uk/policy`、`/japan/policy` 没有。所以这是 main 上已有的问题，不是哪个分支新引入的。
- 原因：`apps/web/lib/malaysia-policy.ts` 的 `displayParameter` 用 `new Intl.DisplayNames([locale], { type: 'region' })` 写永久居留押金、保证金两张表的国籍名。
  - 静态页在构建时由 Node 渲染中文。Node 26.15（ICU 79.1）把 HK、MO 写成"中国香港特别行政区""中国澳门特别行政区"；Chrome 159 给"香港""澳门"。
  - 我用脚本在两边逐一比对了参数文件里的 42 个国家代码：长名只有这两个不同，中英文都一样；短名 42 个全部一致。
- 影响：
  - 用 Chrome 打开这一页，每次都在客户端整段重渲染。
  - React 把可恢复错误交给 `window.reportError`。站点的 `ErrorReporter` 监听 window 的 error 事件，所以线上每次这样打开都会向错误上报接口发一条 `Error react#418`。本机和 webdriver 下不发。
- 修法：中文改用 `style: 'short'`，英文不变。
  - 中文只有 HK、MO 两个名字变化，变成 Chrome 用户现在看到的"香港""澳门"。
  - 英文只在切换语言后由客户端渲染，不会遇到水合。英文短名会把 US 变成"US"、MM 变成"Myanmar"，所以英文保持长名。
- 没有加单元测试：单元测试跑在 Node 里，看不出 Node 与浏览器的差别。守住它的是 e2e：`site.spec.ts` 的 `/malaysia/policy renders`、无障碍扫描这一页，以及新夹具。
- 第 1 轮审核指出：短名仍然依赖各浏览器的 ICU 数据，Safari、Firefox 可能给出别的中文短名。已改为固定名称表，见本节最后一个提交（PROGRESS 3904）。

### `9bf1fd1c` Test：e2e 收集页面报错并识别错误页，页面用例断言本页标题（PROGRESS 3901）

- 新文件 `apps/e2e/tests/fixtures.ts`：
  - 用 `test.extend` 加一个 `auto: true` 的夹具 `pageErrors`。
  - 默认 context 用 `context.on('weberror')` 收集未捕获报错。它与 `page.on('pageerror')` 是同一事件，另外还覆盖同一 context 里另开的页面（日本、问卷的 spec 有 4 处 `context.newPage()`）。这一点与 brief 的字面写法不同，所以在这里说明。
  - 测试里用 `browser.newContext()`、`browser.newPage()` 另开的 context，由 `browser.on('context')` 在创建时挂上同样的 `weberror` 监听。11 份国家 spec 有这种接收端 context（日本 3 处）。
  - 收尾断言收集到的报错为空，每条写明页面地址与报错消息。
  - 收尾再对默认 context 里仍打开的每个页面断言：没有错误页标题（`error.title` 的中文、英文）。
  - 文件里 `export * from '@playwright/test'`，只覆盖 `test`。30 份 spec 的改动只是把 import 来源从 `@playwright/test` 换成 `./fixtures`。
- `helpers.ts` 加 `pageHeading(path)`：按页面类型从 i18n 键取该页的 h1，取键方式与各页面组件相同。
  - 站点首页取 `hub.title`，我的进度取 `site.progress`。
  - 各国首页取 `<id>.title`，英国取 `home.title`。
  - 问卷取第一步的标题键。12 国各一个，表里写的是键，不是文字。
  - 结果页取 `result.title`，What-if 取 `whatif.title`。
  - 政策页取 `<id>.policy.pageTitle`，英国取 `policyPage.title`。
  - 方法说明页取 `about.country.title` 并填入国名，英国取 `about.title`。
  - 游戏页取 `<id>.game.title`，英国取 `game.title`。
- `site.spec.ts:46-54`（政策页、方法说明页 24 例）与 `a11y.spec.ts:13-22`（84 页）：先断言 `page.goto` 的响应状态为 200，再断言 `level: 1`、`exact` 的本页标题可见。a11y 原来的 `.first()` 去掉了，各页只有一个同名 h1。
- `site.spec.ts` 读不出的本机草稿 3 例：原来断言"有个 h1"，改为断言 `form.draftUnreadable` 提示可见。之后照旧等 500 毫秒，再查存储没变。
- 没动 `site.spec.ts` 的 Service Worker 离线用例（任务 238 会重写）。夹具对它同样生效。

### `d4953b31` Test：游戏 e2e 固定开局种子，快进按时间预算推进（PROGRESS 3902）

- 与 brief 的差别：brief 写"开局并关掉开场卡片后写死 randomState（与 seed）"，并把 `patchSave` 泛化。动手前我按 e2e 的流程，用游戏包在 Node 里做了模拟：开局，每张卡选第一项，写死 randomState 与 seed，再快进到季末。每国取 40 个时钟种子，结果是：
  - 快进事件链仍有 7–22 种：英国 22、葡萄牙 14、德国 11、西班牙 16、新西兰 11、澳大利亚 19、加拿大 7、希腊 9、爱尔兰 12、日本 16、马来西亚 10、美国 10。原因是一季的事件队列、当天的送达与布告栏，在 `newGame` 里就按时钟种子抽好了。开局后再改 randomState，只影响之后的抽取。
  - 英文界面开局后的余额，12 国里有 8 国仍随种子变。例如葡萄牙有 8,998 与 9,000 两种，新西兰有 5 种。这样精确值改不回来。
  - 所以改为在开局那一刻固定种子：
    - 新游戏的种子是 `Date.now() % 2 ** 31`（`game-client.tsx:378`）。
    - `startGame` 在点开局按钮前，让页面的 `Date.now()` 返回 2；画布出现后，恢复成 `new Date().getTime()`。
    - 只覆盖开局这一段，钓鱼咬钩时限等其他用到 `Date.now()` 的地方照旧。
    - 只改测试，没有在应用里留入口。
  - 因此没有泛化 `patchSave`：其他 11 国用不到它，英国用例照旧用。
  - 为什么是种子 2：同一模拟里，从 1 起找到的第一个同时满足两条的种子：12 国英文角色开局后余额都等于起始余额；12 个快进角色这一季都至少有一张卡。
- `startGame` 加国家参数，默认英国；清存档的前缀和页面地址按国家取。11 国 spec 的开局函数原来各约 20 行，改为一行调用它，角色名与参数照旧。
- 新函数 `fastForwardToSummary(page)`：
  - 点快进，再点确认。
  - 用 `expect(...).toPass({ timeout: 45_000, intervals: [500] })` 推进：每轮先看小结标题出没出来；没出来就记下当前对话框文字，点第一个可用、且不是"关闭""显示整句"的按钮。
  - 超时时报错信息带最后一个对话框的文字。
  - 12 份快进用例原来的 20 次或 30 次点击循环，都换成了它。
- 9 国英文界面用例的余额，由格式匹配改回精确值：

  | 国家 | 原来 | 现在 |
  |---|---|---|
  | 葡萄牙 | `/^€\d,\d{3}$/` | €9,000 |
  | 德国 | `/^€1\d,\d{3}$/` | €15,000 |
  | 西班牙 | `/^€5,\d{3}$/` | €5,200 |
  | 新西兰 | `/^NZ\$1\d,\d{3}$/` | NZ$14,000 |
  | 希腊 | `/^€1\d,\d{3}$/` | €14,000 |
  | 爱尔兰 | `/^€\d{1,2},\d{3}$/` | €9,000 |
  | 日本 | `/^¥1,\d{3},\d{3}$/` | ¥1,800,000 |
  | 马来西亚 | `/^RM\d{2},\d{3}$/` | RM60,000 |
  | 澳大利亚 | 读存档余额再格式化 | $15,000 |

  加拿大、美国原来就是精确值，没动。

### `2131a6e5` Docs：任务 234 报告（PROGRESS 3903）

- 本报告。

### 本提交 Fix：马来西亚政策页国籍名改用固定名称表（第 1 轮审核，PROGRESS 3904）

- 第 1 轮审核的风险：上一版的短名只核对了 Node 与 Chrome。Safari（含 iPhone）、Firefox 的 ICU 若给出不同的中文短名，这一页照样水合失败，而且每次打开都上报一次。
- 改法：国籍名不再经 `Intl.DisplayNames`，统一取 i18n 里的固定名称表。
  - 表放在 `apps/web/i18n/countries/malaysia.ts`，紧接同一张表的栏目名 `my.param.*` 之后。键为 `my.nationality.<代码>`，中英文各 42 条。
  - 这 42 个代码是参数文件里两张表（永久居留押金、保证金含 MDEC 表）与 DE Rantau 不受理国籍用到的全部代码。"无国籍"照旧取 `my.form.stateless`。
  - 名称取改前 Chrome 的显示：中文港、澳为"香港""澳门"，其余与现在中文界面一致；英文也与 Chrome 用户现在看到的一致，例如 "Hong Kong""Macao""Myanmar (Burma)"。
  - 英文也用这张表。`myEn` 的类型要求与 `myZh` 同键，所以英文本来就要写；统一后这一页不再有任何依赖 ICU 数据的名字。
  - `apps/web/lib/malaysia-policy.ts` 的 `country()` 改为 `t('my.nationality.<代码>')`，删掉 `Intl.DisplayNames`。
- 新的失败方式与守护：以后参数文件若加了新国家而名称表没加，表里这一格会是空的，类型检查拦不住，因为键是拼出来的。
  - 所以在 `malaysia.test.tsx` 现有的"政策页显示嵌套参数"用例（中英各一）里加一条：每个参数展示出来的值都不是 undefined。
  - 证明有用：临时把 `my.nationality.MO` 改名，中英两例都失败，报 `prDepositRm: expected [...] to not include undefined`；改回后通过。

## 2. 怎么验证的

### 2.1 本机 e2e 的跑法

- 本机没有 Playwright 自带的浏览器（`~/Library/Caches/ms-playwright` 不存在）。按约定不下载，改用已装的 Google Chrome 159.0.8154.59；Playwright 1.65.1 自带的是 Chrome for Testing 159.0.8154.6，大版本相同。
- 在 `<scratchpad>` 写了一个只在本机用的配置 `pw-chrome.config.ts`：导入仓库的 `playwright.config.ts`，只改两处，各 project 的 `channel` 设为 `chrome`，`webServer.cwd` 指回 `apps/e2e`。端口用 4334。
- 没有设 CI，所以重试 0 次、3 个 worker，截图按配置跳过。凡是构建与 e2e，都经 `gate-locked.sh` 排队。

### 2.2 运行记录

| 运行 | 内容 | 结果 |
|---|---|---|
| run1 | 修复前构建；`portugal-game`、`spain-game`、`site` 三份 spec | 38 passed、2 failed（都是马来西亚政策页的 React #418，见第 1 节） |
| run2 | 修复后构建；全量 e2e | 243 passed（4.3 分钟） |
| 探针 | 见 2.3，改动已全部还原 | 按预期失败 |
| 门禁 | `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && VITEST_MAX_WORKERS=4 pnpm test && pnpm --filter web build` | 退出码 0 |
| 最终全量 | 用门禁里的构建跑全量 e2e | 243 passed（4.2 分钟） |
| games1、games2 | 12 份游戏 spec 再连跑两遍 | 各 70 passed（2.7 与 2.6 分钟），没有失败，没有重试 |
| chain1、chain2 | 12 个快进用例，临时记录存档的种子与已触发事件（记录已删） | 各 12 passed，两次输出逐行相同，种子都是 2 |

- 门禁明细：
  - error-report 3 例、policy-data 86 例、engine 8,170 例通过（1 例跳过）、game 1,633 例、web 5,317 例全部通过；`node --test scripts/` 34 例通过。
  - 来源链接、评估输出、旧档与游戏的快照测试都在其中，全部按原快照通过。本任务不影响评估输出，所以没跑 `pnpm baselines:update`，差异为零。
- 两次运行记录的整季已触发事件（开场卡之后都至少一张卡）：

  | 国家 | 角色 | 事件 |
  |---|---|---|
  | 英国 | skilled-worker | opening-skilled-worker、sw-partner-letter-sketch、common-bus-small-talk、common-keys |
  | 澳大利亚 | graduate | opening-graduate、au-flu-shot |
  | 加拿大 | graduate | opening-graduate、ca-sorry |
  | 德国 | spouse | opening-spouse、de-tax-return |
  | 西班牙 | exporter | opening-exporter、exporter-tutoria、es-heat-wave |
  | 希腊 | spouse | opening-spouse、sp-client-visit、gr-tax-season |
  | 爱尔兰 | spouse | opening-spouse、sp-mother-in-law、ie-bus-chat |
  | 日本 | spouse | opening-spouse、jp-pension-letter、jp-rubbish-day |
  | 马来西亚 | spouse | opening-spouse、my-tax-reminder、sp-sister-call、my-thunderstorm |
  | 新西兰 | partner | opening-partner、nz-small-quake、nz-recycling-day |
  | 葡萄牙 | partner | opening-partner、cl-birth-certificate、pt-full-tram |
  | 美国 | spouse | opening-spouse、us-street-sweeping |

- 快进用时：最终全量里 12 个快进用例为 3.1–5.4 秒，葡萄牙 5.4 秒。体检报告记的 CI 数据：葡萄牙原来中位 11.5 秒，出事时 54.6 秒。
- 单元测试另跑：`malaysia.test.tsx` 79 例，`country-about-pages.test.tsx` 与 `policy-page.test.tsx` 共 119 例，都是 `--maxWorkers=2`，全部通过。

### 2.3 夹具与新断言的有效性（临时改动，跑完已还原）

- 一次构建里放了三个临时探针：
  - A：政策页组件在 effect 里，遇到葡萄牙就抛错，错误边界换成错误页。
  - B：方法说明页组件遇到希腊时，在 `setTimeout` 里抛错。这个报错没人接，页面看上去正常。
  - C：问卷外壳与英国问卷不再显示 `form.draftUnreadable` 提示。
- 另加了一份临时 spec，在同样两页上用改动前的写法检查（只看"有个 h1"），分为不经夹具和经夹具两种。

| 用例 | 结果 | 失败原因 |
|---|---|---|
| 不经夹具，`/portugal/policy` 只看有 h1 | 通过 | 错误页也有 h1，就是体检指出的漏洞 |
| 经夹具，同上 | 失败 | 夹具：错误页标题"这一页出了点问题"数量为 1 |
| 不经夹具，`/greece/about` 只看有 h1 | 通过 | — |
| 经夹具，同上 | 失败 | 夹具：`/greece/about: e2e probe B` |
| `site.spec` `/portugal/policy renders` | 失败 | 找不到标题"葡萄牙政策依据"；夹具同时报错误页标题 |
| `site.spec` `/greece/about renders` | 失败 | 本页标题正常，夹具报 `e2e probe B` |
| `a11y` `/portugal/policy`、`/greece/about` | 都失败 | 原因同上两行 |
| `site.spec` 读不出的草稿（uk、ca、nz） | 3 例都失败 | 找不到 `form.draftUnreadable` 提示。改动前的写法只查 h1 与存储，会照样通过 |
| `site.spec` 其余政策页、方法说明页 | 通过 | — |

- 快进 helper：临时把按钮过滤改成什么都不点，让葡萄牙快进卡在第一张卡上。
  - 结果：用例在 50.3 秒时失败，其中 45 秒是预算。
  - 报错为 `No quarter summary yet. Last dialog:`，后面跟着那张卡的全文：标题"明德卢寄来的信封"、正文、选项"把证明夹进国籍声明的文件夹 心情 +4"、"处理完事件后继续快进"。
- 还原核对：探针跑完后，`git status` 只剩本任务的测试改动，`helpers.ts` 与改动前的副本逐字节相同。随后的门禁重新构建了网页。

### 2.4 其他 11 国的政策页与方法说明页有没有同类问题（统筹补充要求）

- e2e：每次全量运行里，12 国的政策页、方法说明页每页都经过下面三个用例，夹具都在其中生效。run2 与最终全量两次都通过，没有 #418，也没有其他报错。
  - `site.spec` 的 24 个 renders 用例；
  - 无障碍扫描里这 24 页；
  - Service Worker 离线用例，它逐页打开全部 86 页。
  - 修复前的 run1 里，只有 `/malaysia/policy` 报错。
- 代码：这两类页面用到 ICU 数据的地方，只有下面三种。
  - 地区名：只有马来西亚政策页用过 `Intl.DisplayNames`，现已改为固定名称表（3904）。别处的地区名都在问卷里，只在客户端渲染。
  - 数字格式：各国参数表里金额的千位分隔、两位小数，以及百分比。
  - 德国 i18n 模块加载时算的 en-GB "月份 年份"。
  - 我取了这些写法的 107 个样例值，在 Node 与 Chrome 两边逐一比对，全部相同。
- 这两类页面渲染时都不取当天日期（`today()` 只用在问卷草稿和"我的进度"的条目里），所以不会因为构建日与访问日不同而出现同类问题。
- 统筹提到 GitHub Pages 上出现过"An unknown error occurred when fetching the script"。本机各次运行里夹具没有收到这条，按约定留给任务 238。

### 2.5 第 1 轮审核的修改（3904）

- Node 渲染与改前 Chrome 的比对：
  - 用临时 vitest 文件（跑完已移到 `<scratchpad>`），从 `displayParameter` 取出两张表与 DE Rantau 的全部国籍名，中英各得 43 个：改前 Chrome 显示的 42 个名字全部在内，一字不差，另一个是"无国籍"／"Stateless"。
  - 构建出的静态页 `malaysia/policy.html` 就是 Node 的渲染。42 个中文名都在其中：41 个各占一格，以色列在 DE Rantau 那一格的文字里；"中国香港特别行政区""中国澳门特别行政区"都没有出现。
- `malaysia.test.tsx` 79 例通过，包括新加的检查。
- `pnpm --filter web lint`、`pnpm --filter web typecheck`、`pnpm --filter e2e typecheck` 通过。
- 基线：web 的基线用例（`baselines:update` 用的同一组：`compat.test`、`source-page-links`、`greece`、`united-states`，只跑不更新）367 例通过，快照无变化。engine、game 没有改动，所以没跑 `baselines:update`。
- e2e：用锁构建后跑 `site.spec` 与 `a11y.spec`，116 例全部通过。其中有 `/malaysia/policy renders`、无障碍扫描这一页，以及打开全部 86 页的 Service Worker 离线用例。

### 2.6 截图基线

- 没有改 `apps/e2e/tests/__screenshots__`。
- 本机按配置不比截图；基线在 Linux 上生成，只在 CI 比较。
- 4 张截图里，只有 `ending-memories.png` 在开局之后拍。它的内容来自测试写进存档的旗标与好感。按同一模拟，种子 2 下英国 skilled-worker 开局只触发 opening-skilled-worker，没有聊天旗标和好感，余额 9,000，与不出随机晨卡的常见情况相同，所以预期不变。这一点要等 CI 确认。

## 3. 没做或没验证的

- 没在 CI 环境验证：Linux、Playwright 自带的 Chromium、2 个 worker、重试 1 次。截图比较也只在 CI 做。本机只用系统 Chrome 159 跑过，见 2.1。
- 没有泛化 `patchSave`，也没有在开局后写 randomState。理由见第 1 节第 3 个提交。
- 夹具没用 `page.on('pageerror')`，统一用 context 的 `weberror`。事件相同，覆盖面更大。
- 夹具不看 `console.error`。被错误边界接住的错误只进 `console.error`，这种情况由错误页标题检查兜住。
- 马来西亚国籍名改为固定名称表后，不再依赖浏览器；Safari、Firefox 上没有实际打开过这一页。
- 体检报告说 CI 上葡萄牙快进出过 5 次事，具体卡在哪张卡仍不知道：当时没有 trace，新种子下的事件链也与当时不同。以后若再出事，新 helper 的报错会带出那张卡的文字。
- 种子模拟用的是放在 `packages/game/test` 的临时 vitest 文件，跑完已移到 `<scratchpad>`，没有提交。

## 4. 发现与建议（范围外，不实现）

- 马来西亚政策页已不再用 `Intl.DisplayNames`。它还用在英国问卷的国籍列表、澳大利亚问卷与马来西亚问卷：这几处都只在客户端渲染，没有水合问题，但显示的名字随环境不同（Chrome 显示"香港"，Node 显示"中国香港特别行政区"，其他浏览器未核对）。若希望各浏览器一致，要由产品决定用哪套名字，再像政策页这样改成固定的名称表。
- 静态导出的页面若要渲染依赖 ICU 数据的文字（地区名、语言名、按语言格式化的日期等），都会遇到同类问题，建议避免。这类问题单元测试看不出来，只能靠 e2e 夹具发现。
- 本机没有 Playwright 自带的浏览器，2.1 的配置只放在 `<scratchpad>`。若希望各实现者在本机跑 e2e 的方式一致，可以二选一：一次性运行 `pnpm --filter e2e exec playwright install chromium`（需要下载），或者把用 `channel: 'chrome'` 跑的办法写进文档。
- 遇到错误页时，夹具的标题检查用 `toHaveCount(0)`，要等满 15 秒才失败。只影响失败的用例，所以没改。
- `dismissCards`（固定 6 轮，每轮等 300 毫秒）与 `walkTo`（固定 3 次）仍按次数循环。固定种子后它们每次走的路径相同，所以这次没动。
- Service Worker 离线用例（任务 238）：夹具让它对所访 86 页的未捕获报错都会失败，本任务里它就和 `/malaysia/policy` 一起失败过。重写时，若把跳转换成核对缓存，这层顺带的检查就没了；依据只剩各页自己的用例与无障碍扫描。
