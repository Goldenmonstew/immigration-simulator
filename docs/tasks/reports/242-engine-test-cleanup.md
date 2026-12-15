# 任务 242 引擎与政策数据测试的 P3 清理

依据测试体检报告 audit-engine 的 P3-1 至 P3-5、P3-7。只改了测试文件、`docs/contracts.md` 一行、`PROGRESS.md` 与本报告。引擎、参数、网页代码和文案都没有动，产品输出不变。

## 1. 做了什么（按 commit 列）

### `ed0ecdb7` Test：六个按国家的引擎入口共用一套依赖图检查（P3-1，PROGRESS 3990）

`packages/engine/test/index.test.ts` 原有三套遍历，合成一个 `reached()`，写法取新西兰那套：

- 沿值导入与 `import './x'` 走，`import type` 不算；任一文件出现 `import()` 就失败。
- 经 policy-data 子路径跟进它背后的参数文件。原来新西兰的参数文件路径是手写的，现在用 `require.resolve` 按两个包的 `exports` 解析。（跟进的写法在第 1 轮审核后改过，见下面 3997。）
- 入口清单取自引擎 `package.json` 的 `exports`，以后加新国家的入口会自动纳入。

六个入口用同一条断言：包只有本国的 policy-data 子路径；文件只有路径含本国名的模块与参数文件，外加 `dates.ts`、`pilot.ts`、`rule.ts`。

两处与原来不同：

- **日本、新西兰原来列出整份文件清单，现在并入上面的规则。** 我逐条拿掉这两个入口的 12 条转出语句试过，清单只能发现其中 2 条（`./japan-full`、`./new-zealand-full`，即主评估函数）。网页状态机从同一子路径导入这些函数；拿掉这两条后网页 typecheck 都在状态机文件报错，所以没有少查东西。
- **德国"与包入口是同一函数"** 原来和依赖图写在一条测试里，现在单列一条，断言不变。

### `2d3ee45a` Test：删去三条抓不到错误的测试（P3-2，3991）

删之前先确认：

| 测试 | 确认结果 |
|---|---|
| `versioning.test.ts`"spreading the earlier values keeps them; one value is overridden" | 只验证对象展开语法。永居年限 10 改 11、Skilled Worker 5 改 6、来源改成 SRC-999，都仍通过 |
| `policy-data/test/index.test.ts`"exports the placeholder version" | 钉住占位版本号 `0.0.0`，全库没有代码读它。整个文件只有这一条，文件删除 |
| `engine/test/index.test.ts`"returns the engine version" | 拿常量比它自己，常量改成 `9.9.9` 仍通过 |

第一条另有一个编译期作用：`satisfies ParameterSet` 要求类型里有可选字段 `basedOn`。试着去掉这个字段，只有这条测试类型报错；删掉测试后再去掉它，各包 typecheck 全部通过。契约 §13.1 写明它只作文档、引擎不读；以后真正的新参数文件也写 `satisfies ParameterSet`，届时编译器自会检查。所以一并删除，`docs/contracts.md` §13.7 描述这条测试的一行同步删去。

### `e568a633` Test：校对网页文案和登记备注的断言移出引擎与政策数据测试（P3-3，3992）

先对九处断言各改坏一次：只有引擎或 policy-data 的测试失败，网页对应的两个测试文件照常通过。所以全部移过去，没有当成重复删掉。

| 原位置 | 现在的位置 |
|---|---|
| `canada-family-full.test.ts`"task 148: R117(9)(d) wording matches in the result, question and register"（读 `canada-form.ts` 与 SRC-570 备注） | `apps/web/test/canada.test.tsx`"R117(9)(d) wording matches in the result, question and register"。题面按词典键分别取中英文；结果说明与登记备注用同一组断言比对 |
| 同文件 R73 一条末尾的四句伴侣题面 | 并进 `canada.test.tsx` 已有的"family partner prior-application question …" |
| `sources.test.ts`"review166-1: the I-829 child mailing address …" | `apps/web/test/source-page-links.test.ts`，挨着葡萄牙 SRC-730 的同类登记页码断言。"物理 p6、Items 7.a–7.h"已对照官方 PDF 核对 |

引擎自己的 R73、R74 说明仍由引擎测试核对。引擎与 policy-data 的测试现在没有一处读 `apps/web`。

### `68702480` Test：共用日期工具补直接单测（P3-4，3993）

放在 `packages/engine/test/dates.test.ts`，以任务 236 之后的代码为准：

- `afterYears`：2 月 29 日起算，平年落在 3 月 1 日，闰年仍是 2 月 29 日。
- `Days`：首尾两天都计；起止日超出范围时截到范围内；不给结束日则标到末日。
- `monthSpan`：1、12、24 个月的最少与最多天数，分别为 28–31、365–366、730–731。
- `taxYearsFrom`：4 月 6 日起算的含当年，4 月 7 日起的不含；4 月 5 日当天本税务年度还没结束。

测试里的期望值都用 Python `datetime` 另算过，体检报告给的几个也在内，全部一致。

### `321e3522` Test：来源登记表每个快照条目都须有 sha256 与 https 地址（P3-5，3994）

`packages/policy-data/test/check-sources.test.mjs` 用 `parseRegister` 读真实的 `docs/SOURCES.md`。今天共 1,162 个快照条目、525 个 SRC，0 处问题。只读登记表文本，不读快照文件。有 8 个快照由两个 SRC 共用，测试允许。

### `5191d6b2` Test：澳洲 s 48 配偶材料、PIC 4010 与英国学生资金栏补断言（P3-7，3995）

- **`AU-PARTNER-s48-documents`**（`australia-full.test.ts`，六行表）。依据 SRC-200 Sch 1 item 1124B(3)(e)，这些材料只要求 s 48 适用的人递交：
  - s 48 适用：材料齐备、不齐、未答，依次为满足、不满足、待定；
  - s 48 不适用：一律满足；
  - 是否适用未答：材料不齐为待定，齐备为满足。
- **`AU-PIC-ESTABLISHMENT`**（`australia-common.test.ts`，四行表）。189.211(1)(3) 只对副申请人适用 PIC 4010，189.225(1) 另对打分通道的主申请人适用：
  - 189 香港通道没有副申请人：不必回答即满足；有成年或未成年副申请人：待定；
  - 189 打分通道没有副申请人：仍待定。
- **`adaptUkResult`**（`country-result.test.ts`）。学生资金检查只附在现行法一栏末尾，类别为说明；已公布改革一栏不变。

法条都对照 `policy-sources/` 的快照核对过。

### `b4124750` Docs：任务 242 报告（3996）

### 第 1 轮审核修正（按 commit 列）

统筹按"能修的风险都修"，把本报告第 4 节原来的第 1、3 条收进本任务。

#### `9d7ff6ba` Test：六国网页状态机的依赖图检查与引擎共用一个函数（审核 1，3997）

- 新文件 `packages/engine/test/import-graph.ts`，函数 `reached(root, entry)`。引擎 `index.test.ts` 与六个 `apps/web/test/*-machine.test.ts` 都用它，各测试的清单断言不变。网页测试引用引擎的测试文件已有先例（`japan-pr-fixture`）。
- 审核点名的是澳、加、德、日四国，爱尔兰、新西兰一并换用。否则还留着两份各自的遍历，而且爱尔兰原来的写法漏 `import(变量)`。
- 函数只列出包，不跟进包；引擎测试对本国参数文件再查一次。`ed0ecdb7` 的写法会跟进包，引入别国模块时先报"找不到 `parameters.ts`"，看不出原因。现在直接列出多出来的文件或包；动态导入会报出是哪个文件，不再打印整份源码。

#### `f16114c7` Test：登记检查认出德国 `src(416, …)` 的数字写法（审核 2，3998）

先用 TypeScript 语法树扫了 engine 与 policy-data 的全部源码，各国的引用写法是：

| 写法 | 用在哪里 | 原检查 |
|---|---|---|
| `srcId: 'SRC-xxx'` | 各国引擎与参数文件，1,581 处 | 认得 |
| 完整编号经辅助函数、数组或对照表传入，如 `ref('SRC-xxx', …)`、`src('SRC-xxx', …)`、`['SRC-xxx', …]` | 澳、加、爱、日、马、新、葡、西的引擎，希腊、葡萄牙、美国的参数文件 | 认得 |
| `src(416, …)`，由数字拼成编号 | 只有德国：91 处直接写数字（含跨行），1 处是 `src(natural ? 101 : 100, …)` | 认不出 |

- 去掉所有完整编号后，除注释外剩下的 `SRC`、`PD` 字样只有德国的模板、一个匹配 `PD-数字` 的正则和希腊总统令的名称。所以没有别处拼编号，PD 也没有数字写法。
- 检查改为另取 `src(` 第一个参数里不带引号的数字。英国 `es-protection.ts` 也有 `src('p37')`，第一个参数是页码，带引号，所以不会误读。
- 德国 29 个编号全部取到，与语法树的结果相同，都已登记。

#### 本提交 Docs：报告补第 1 轮审核修正（3999）

## 2. 怎么验证的

### 反证（临时改坏 → 跑对应测试文件 → 改回）

| 条目 | 改坏 | 改动前 | 改动后 |
|---|---|---|---|
| P3-1 | 六国各 5 种，共 30 处：值导入、副作用导入、动态导入西班牙模块，导入整个 policy-data，参数文件转出西班牙参数 | 漏 13 处 | 30 处全部失败，且只有该国那一条失败 |
| P3-3 | 九处网页文案或登记备注 | 引擎、policy-data 各失败一条，网页全通过 | 引擎、policy-data 全通过，网页各失败一条 |
| P3-3 | 引擎 R74 说明两处 | — | 引擎仍失败两条，网页失败一条 |
| P3-4 | 14 处：`afterYears` 2、`Days` 7、`monthSpan` 2、`taxYearsFrom` 3 | 没有直接测试 | 14 处各使对应的一条失败 |
| P3-5 | 5 处：sha256 少一位、含非十六进制字母、整段缺失，地址改成 http、删掉 | policy-data 测试都不失败 | 都只有新测试失败 |
| P3-7 | 13 处：s 48 材料 4、PIC 4010 5、学生资金栏 4 | 引擎漏 11 处 | 13 处全部失败 |
| 审核 1，网页 | 六国各 5 种，共 30 处：副作用导入、`import('./x')`、`import(变量)`、值导入，导入整个引擎包 | 漏 13 处 | 30 处全部失败 |
| 审核 1，引擎 | 上面 P3-1 的 30 处，加每国一处 `import(变量)`，共 36 处 | — | 36 处全部失败 |
| 审核 2 | 德国三种写法（单行、跨行、条件）各改成未登记的 999 | 都通过 | 都失败，指出文件 |
| 审核 2 | 德国 PD、加拿大完整写法、日本参数各改一处 | 都失败 | 都失败 |

- P3-1 改动前漏的 13 处：澳、加、德、日四国的副作用导入与动态导入（8 处），除新西兰外五国的参数文件（5 处）。
- 审核 1 改动前网页漏的 13 处：澳、加、德、日的副作用导入与两种 `import()`（12 处），爱尔兰的 `import(变量)`（1 处）。
- P3-7 的学生资金栏，网页测试原来也漏两种：两栏都附、当成要求项。
- 改坏用一个临时脚本完成：要替换的文字必须恰好出现一次，跑完一律按原字节写回。每组之后 `git status` 都只剩本次改动的测试文件。

### 其他核对

- P3-1：六个入口到达的文件与包，和用 TypeScript 语法树遍历的结果逐项相同（澳 12、加 15、德 13、爱 15、日 18、新 11 个文件，都没有动态导入）。在临时副本的 `exports` 里加一项 `./spain`，测试自动多出 spain 一条并失败（西班牙引擎从包入口取参数），说明新入口会被纳入。
- P3-5：在没有 `policy-sources/` 的临时副本里跑 policy-data 全部测试，85 项通过。
- 每次提交前跑过相关的单个测试文件、eslint 与 prettier；全库 typecheck 由门禁覆盖。

### 门禁与基线

- 全量门禁（经排队脚本，`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && VITEST_MAX_WORKERS=4 pnpm test && pnpm --filter web build`），在最后一个代码提交 `5191d6b2` 上跑，退出码 0：
  - lint、typecheck 通过；
  - 测试 error-report 3、policy-data 85、engine 8,269（另跳过 1）、game 1,645、web 5,331、scripts 34，全部通过；
  - web build 96 页。
- 测试数与改动对得上（对照 main `431b04e9` 的 CI 运行 49561472172）：engine 8,256 → 8,269（删 2、移走 1、新增 16），policy-data 86 → 85（删 1、移走 1、新增 1），web 5,329 → 5,331（移入 2），game 不变。
- `pnpm baselines:update`（经排队脚本，同一提交）退出码 0，四步共重算 421 个用例，`git status` 没有任何快照变化，零差异。
- 第 1 轮审核修正后，在 `f16114c7` 上经排队脚本再跑一次全量门禁，退出码 0：lint、typecheck 通过；测试 error-report 3、policy-data 85、engine 8,269（另跳过 1）、game 1,645、web 5,331、scripts 34，全部通过，数目与上次相同（只改了已有测试的写法）；web build 96 页。两处修正只动测试，没有再跑 `pnpm baselines:update`；快照基线随各包测试检查，没有差异。

## 3. 没做或没验证的

- **P3-6（拆慢测试文件）按 brief 不做。** 任务 236 之后，引擎全量在这次门禁里用时 14.7 秒（4 个 worker），main 的 CI 上 39.0 秒（体检时约 112 秒），已经没有必要。
- `import()` 按新西兰原来的写法一律判失败，不区分导入的是哪国模块。引擎的六个国家入口和六国网页状态机现在都没有动态导入。
- 没有查 App 仓库是否用到 `ENGINE_VERSION`、`getEngineVersion`、`POLICY_DATA_VERSION`，所以只删测试，没有删这三个导出。

## 4. 发现与建议（范围外，不实现）

1. 网页侧的同类检查还有四套旧写法。**已处理**：第 1 轮审核收进本任务（3997）。
2. **三个版本导出没有用处。** `ENGINE_VERSION`、`getEngineVersion`、`POLICY_DATA_VERSION` 在本仓库已无人读；确认 App 也不用后可以删掉。涉及 App 仓库，统筹会告诉用户，本任务不动。
3. 引擎的登记检查认不出德国的数字写法。**已处理**：第 1 轮审核收进本任务（3998）。
