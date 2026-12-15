# 任务 245 报告：来源检查能看到藏在页面数据里的正文；澳洲入籍"未核对"说明改准

2026-12-15，Claude Opus 5.5 子 agent；分支 `fable/245-hidden-page-text`，基于 main `9767fd34`。含第 1 轮审核修正。PROGRESS 4020–4024，本报告为 4029。报告由统筹按实现者的回报存档。

## 1. 做了什么（按 commit）

### `83b27a63` 每周来源检查比较 immi.homeaffairs.gov.au 隐藏字段里的正文（PROGRESS 4020）

- **做法**：`normalizedHtml` 对这个站点读出隐藏字段里的 JSON，把其中全部文字（含 HTML）放回字段所在位置，再照原来的办法取文本节点。写法同现有的 uscode.house.gov 处理，共 17 行。
- **不变的情况**：没有这个字段或字段没有值的页面，以及其他站点，结果不变。
- **JSON 损坏**：报 `changed`，明细为"无法解析正文"。
- **没有排除任何字段**：15 份快照与当日现网逐个字段比较，全部相同，没有随抓取变化的字段。
- 新增四条测试（合成样例）；`docs/versioning.md` §2 与 `docs/SOURCES.md` 页首各加一处说明。

### `31af7cb8` 澳洲入籍"未核对"说明分开写特殊居住要求与国防服役要求（4021）

- **中文**："一般居住要求的部长裁量（s22(4A)–(11)）、特殊居住要求（s22A–22C）与国防服役要求（s23），以及 SCV 444 持有人、部分新西兰 189 签证持有人的特殊起算（SRC-067）"。
- **英文**：同义，各项用分号隔开。用逗号会读成部长裁量管到后面几项。
- **依据（SRC-061）**：s21(2)(c) 把三种居住要求并列，满足其一即可；s22(4A)–(11) 的裁量只针对一般居住要求。
- 不改判断。没有找到第二处同样的归类错误；旧报告 `57-59-australia.md` 有类似写法，属历史记录，没改。

### `1068c981` 入籍问卷的英文题目用法条原名（4022，第 1 轮审核）

- `au.field.otherResidenceBasis` 改为 "Official finding on the special residence requirement or the defence service requirement (s 22A / 22B / 23)"。中文不变。

### `9a49c9d3` immi.homeaffairs.gov.au 来源的定位改成页面原标题（4023，第 1 轮审核）

从隐藏字段与 HTML 列出 15 页的标题，逐条对照代码、参数与登记。改前 28 条不同的定位里有 10 条不是页面标题；改后合并为 26 条，全部对得上。

| 来源 | 原定位 | 现定位 |
|---|---|---|
| SRC-066 | Step by step → Apply on paper | Step by step → Apply for the visa |
| SRC-214 | Core Skills Income Threshold → ENS nominations | Core Skills Income Threshold, ENS nominations by date lodged |
| SRC-215（参数） | About the test; Pass the test | Citizenship test |
| SRC-215（考试） | Pass the test; Citizenship Act ss 21(2A), 23A | Citizenship test; Citizenship Act ss 21(2A), 23A |
| SRC-215（费用） | Citizenship test → Cost | Citizenship test; After the test → If you fail the test |
| SRC-216（两处） | Direct pathway to Australian citizenship（一处另有 for SCV holders） | Applying for Australian citizenship |
| SRC-218 | Significant cost threshold | Significant healthcare and community service costs |
| SRC-219 | Health waiver → When a health waiver is available | Health waivers → Overview |
| SRC-221 | Current visa pricing | Current visa pricing table |

- 登记备注改 7 处（SRC-215 至 221）。其中 SRC-217 的 PDF 只有 1 页，原写 p1–2；SRC-218 的评估期限在 "How the SCT is used to determine if a visa applicant meets the health requirement" 一节。
- PD-217 的 "Pass the test" 改为讲重考的 "After the test → If you fail the test"。
- 旧游戏存档夹具里的旧定位是历史数据，没改。

### `e4435b2a` SRC-434 的 bgbl.de 目录快照标 `dynamic`（4024，第 1 轮审核）

- 理由写"HTML 只有外壳，目录由脚本加载，需在浏览器中核对"。同一行另三份 PDF 照常比较；标 `dynamic` 的快照由 56 份变为 57 份。

### 那句"未核对"说明用户在哪里看得到

**目前哪里都看不到。** 完整版 `evaluateAustraliaFull` 内部也运行生成这句话的函数，用来算天数，但不取它的 `notChecked`。下表都是实际输出，并以早期版本 `evaluateAustralia` 作对照，对照里能找到这句话。

| 入口 | 怎么确认的 | 结果 |
|---|---|---|
| 网站结果页 | 22 份测试草稿 × 中英文，跑结果数据并渲染结果页组件 | 124 条路径（入籍 12 条）都没有"未核对"内容 |
| 游戏 | 两个角色 × 中英文 × 12 个种子，共 48 局、696 次季度评估 | 不显示；游戏只从早期版本取一个日期 |
| iOS App | App 现有的引擎包，以及用本分支打的包，都在 JavaScriptCore 里跑同样的草稿 | 两次都是 124 条路径，都没有 |

### 同类排查

对登记的全部 HTML 快照（740 条，738 个文件，82 个站点）做了四项离线检查：

- 找出只在脚本、数据块、属性等处出现的成句文字。
- 把引用的小节名和引文逐条到可见文字里找。
- 找运行时才加载内容的写法。
- 用另一个 HTML 解析器复算每页可见文字的长度，738 页都相符。

**本项目引用的正文藏在页面数据里的，只有这一个站点。** 另有几处内容不在 HTML 里，由脚本另行加载，同样的办法处理不了：

| 来源 | 检查看不到的内容 | 本项目是否依赖 |
|---|---|---|
| SRC-221 | 整张签证价目表；SRC-063、064、066 正文里的签证价格也是接口填的 | 否，费率按 SRC-200 |
| SRC-502 联邦宪法页 | 修订、重印、附属法例三张表和内嵌 PDF | 依赖修订表；该表另有快照，已标 `dynamic`，按登记备注人工复核 |
| SRC-434 的 bgbl.de 目录 | 整个目录 | 引用页码 S. 2350；属 1949–2022 年存档，本任务已标 `dynamic` |
| SRC-269 d | 最近一轮邀请的日期、分数、名额与候选池分布 | 否，轮次数据由用户填写 |
| SRC-265 b、270 d、271 a–c、274 c、276 b | 部分费用与审理时间 | 否，费用按 SRC-264 |
| SRC-076、262 资格页 | 未成年人"永久居民""宣誓"两段 | 否，按 SRC-260 |

原先已标 `dynamic` 的来源（如 SRC-277）不在表里。

## 2. 怎么验证的

**来源检查**

- **现网核对**（21:21–21:22Z）：15 份联网比较的快照，逐个抓取，只在内存里比较。全部 `markup-only`，没有 `changed`。
- **新旧脚本离线对照**（740 条）：
  - 14 条多出隐藏正文，原有节点不变；多出的文字与另写的 Python 提取相同。
  - 725 条逐字节相同。
  - 1 条（SRC-279）无法解码，本来就按字节比较。
- **反证**（真实快照，只在内存里改）：

| 改动 | 旧脚本 | 新脚本 |
|---|---|---|
| SRC-067 的 90 天改为 60 天 | `markup-only` | `changed` |
| SRC-214 的 AUD79,423 改为 AUD81,000 | `markup-only` | `changed` |
| SRC-067 只给 `<li>` 加属性 | `markup-only` | `markup-only` |
| SRC-067 的 JSON 去掉一个冒号 | `markup-only` | `changed`（无法解析正文） |

- **引用内容**：这些来源被引用的数字和内容，新文字里都找得到。旧脚本看不到的有 CSIT 三档金额、191 持签 3 年、RRV 730 天、入籍考试 75% 等。
- **测试有用**：把新代码改坏 8 种，每种都至少有一条新测试失败，然后改回。

**第 1 轮审核修正**

- **定位**：核对脚本改前报 10 条不符，改后 0 条。统筹另写脚本抽查了 7 个来源，标题都在快照里。
- **新旧代码对照**：27 份输入 × 中英文，评估结果只有定位文字不同，也没有出现重复来源。
- **真实页面**：在构建产物上用无头 Chrome 打开问卷与政策页。1280 px 和 375 px 宽下新措辞换行正常，没有横向溢出；政策页上新定位都在，旧写法没有残留。
- **SRC-434**：用检查脚本自己的解析函数确认，只有目录这一份变为 `dynamic`。

**全量**（都经 `gate-locked.sh`）

- 门禁两轮各跑一次，退出码都是 0。lint、typecheck 通过；测试 error-report 3、policy-data 89、engine 8,269（跳过 1）、game 1,647、web 5,364、scripts 34；web build 96 页。
- `pnpm baselines:update`：第一轮零差异。第二轮只有澳大利亚来源链接变化，10 行换成 8 行：
  - 删去的 10 行就是上面定位表里的旧写法（SRC-215 三行，SRC-216 两行，其余各一行）。
  - 新增 8 行：SRC-066、218、219、221 各一行，SRC-215 三行，SRC-216 一行。
  - 少两行，是因为 SRC-214 并入已有的一行，SRC-216 两行并成一行。
  - 470 个来源的链接目标都没变。
- 提交 hook 与 `check-sensitive.mjs --all` 通过。

## 3. 没做或没验证的

- 没有改 `policy-sources/`，没有保存官方文件。
- 没有跑 e2e，由 PR 的 CI 覆盖。
- 同类排查里，定位中的条款号和中文概述没法自动查找，这部分靠其余三项覆盖。定位与标题的逐条核对只做了 immi.homeaffairs.gov.au，其他站点没有普查。
- 官方若只把某个标签页设为隐藏（JSON 里的 `hidden` 开关），文字没变，仍报 `markup-only`，与其他站点用样式隐藏内容时一样。

## 4. 发现与建议（范围外，不实现）

1. 早期版本 `australia.ts` 各路径的 `notChecked` 没有界面显示。统筹已决定保留：它是结果结构的一部分，App 也带着同一类型。
2. App 现有的引擎包仍是旧的英文题目和旧定位，要等 App 下次更新引擎包才会换成新写法。

第一轮提出的其余三条（问卷英文措辞、定位与标题不符、SRC-434）已在本分支修好。
