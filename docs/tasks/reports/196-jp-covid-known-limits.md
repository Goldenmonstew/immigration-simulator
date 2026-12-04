# 任务 196 · 日本新冠再入国特例的两项已知限制

来源：任务 193 第 10 轮审核的风险 1、3。没有新增 SRC 或 PD 编号。

## 1. 做了什么

### `5697b62b` `Fix: 取消永住时把持签证返日写为重新上陆日（任务 196）`

事项 1：取消永住后，归化不再失去推定的重新上陆日。

- 新增 `withJapanCovidLanding`。永住路线不再读取新冠特例组时，逐趟检查行程，四项条件都满足就把本趟返日写入 `newLandingOn`，成为显式答项：
  - 特例答项绑定的出境日、返日与当前行程一致；
  - 已确认许可届满并持有效签证返日（`covid-valid-visa`）；
  - 行程仍在特例范围内；
  - 重新上陆日留空。

  判断直接复用引擎的 `japanCovidVisaLandingOn`。任务 193 第 8、9 轮各路径共用推定（SRC-805 p1）时用的就是这个函数，所以写入的日期与取消前的推定日相同。`packages/engine/src/index.ts` 为此导出该函数。
- 补足有两个入口：
  - 问卷里取消永住复选框（`setRoutes`）。永住只剩「在日出生取得永住者资格」路线时，问卷同样不再读取特例组，也会补足。
  - `restoreStoredJapanDraft`，本机草稿、已存方案和链接读回共用。已经处于"未选永住、留有此类答项、重新上陆日留空"状态的旧草稿，读取时补足，并写回本机存储。
- 隐藏的特例答项只留在本机，不随链接分享，也不直接参与归化评估。归化读取补足后的显式重新上陆日，仍按 SRC-111 第5条第1項第1号、SRC-117 Q9 及 PD-136、PD-139 从该日重算。重新选回永住时，绑定日期一致的特例答项重新生效。`tripsForReentryOnly` 草稿不补足。
- 回归 `Japan removing permanent residence keeps a confirmed %s visa landing (same-trip re-entry route: %s)`，みなし和普通许可各跑有、无同趟再入国路线两种。用例是审核复现的案例：2015-06-01 起在留；2021-11-01 出境；许可 2022-01-15 届满；2022-02-20 申请签证；2022-03-15 持该签证返日；评估日 2026-12-04。
  - 取消永住前，归化 `jp.nat.domicile-years` 为 `NOT_MET`，从 2022-03-15 起算。
  - 取消后，行程的重新上陆日为 2022-03-15，本机仍保留特例答项。第一步显示该日期，不再显示特例组，校验通过。
  - 中英两种语言下，归化和同趟再入国路径的结果都与取消前相同。`#s`、`#draft` 和本机存储读回的结果一致。链接带重新上陆日，不带特例答项。
  - 重新选回永住，补填两项资格起始日。中英完整结果与取消前相同，两种分享回读一致，并重新带上特例答项。
- 回归 `Japan local drafts saved without permanent residence restore %s` 经 `draftStorage` 读取本机旧草稿，共 4 行。已确认持签证返日的那行补足并写回存储。明确答否、答项绑定其他返日、`tripsForReentryOnly` 这三行不补足。各行的归化结果都与选着永住时相同，两种分享回读一致。

本组文件：`apps/web/lib/japan-draft.ts`、`apps/web/app/japan/simulate/page.tsx`、`packages/engine/src/index.ts`、`apps/web/test/japan-questionnaire.test.tsx`、`PROGRESS.md` 第 2870 条。

### `32298f2a` `Fix: 新冠特例不影响结论时永住检查不附 SRC-805（任务 196）`

事项 2：在留期限留空时，疫情期间凭原许可正常返日的短途行程。题组的显示条件、在留期限留空时的届满区间推定都没有改。

- (a) 特例题组加中英提示："凭原再入国许可在许可届满前正常返日的，本组可直接留空。" / "If you returned on your original re-entry permit before it expired, you can leave this group blank." 题组字段定义加 `hint`，`EvidenceFields` 把它显示在题组标题下。
- (b) `evaluateJapanTimeline` 计算永住年限时，只有可能被 SRC-805 改变结论的行程才进入特例评估，分两类：
  - 特例已确认适用（`covidPrDeeming` 为 `true`）；
  - 特例尚未确认（`undefined`），且常规判断不是"未失效"。

  原许可未失效的行程，特例组未答或只填日期时，不再附 SRC-805，也不再附随附的再入国、在留期限来源。对这类行程，`lapseAfterCovidDeeming` 原样返回常规判断，永住的失效判断与常规判断本来就相同，所以起算日、状态和最早日期都不变。特例确认适用，或需要补证、结果为 `UNKNOWN` 时，照旧附上。

  从一般路径连续在留检查转引 SRC-805 与 PD-635 的地方随之一致，包括 J-Skip 及其他例外永住路线的连续在留，以及指定特别许可后的一般路径检查。结果摘要里的特例说明原本就按同一行程口径筛选，现在来源与说明一致。
- 引擎回归 `cites SRC-805 for continuous residence only where the concession counts: %s`，共 4 行：
  - みなし短途返日、在留期限留空，特例组未答或只填日期：`MET`，最早日期为评估日，不附 SRC-805；
  - 同一行程，已确认持签证返日：附 SRC-805；
  - 许可已失效、特例组未答：`UNKNOWN`，照旧附 SRC-805。
- Web 回归 `Japan COVID re-entry leaves SRC-805 off a short return on the original permit`。行程为 2020-03-01 至 2020-06-01 的みなし短途，在留期限留空，评估日 2026-12-04。依次检查三个状态：未答、只填两个日期、确认持签证返日。
  - 中英两种语言下，题组都显示并带新提示。
  - 状态和最早日期始终是 `NOT_MET`、2027-06-01，与 origin/main 相同。
  - 前两个状态下，连续在留来源和摘要都不含 SRC-805；确认后才含。
  - `#s`、`#draft` 回读结果一致。

本组文件：`packages/engine/src/japan.ts`、`packages/engine/test/japan-full.test.ts`、`apps/web/i18n/countries/japan-form.ts`、`apps/web/lib/japan-fields.ts`、`apps/web/app/japan/simulate/evidence-fields.tsx`、`apps/web/test/japan-questionnaire.test.tsx`、本报告、`PROGRESS.md` 第 2871 条。

### `8533efd7` `Fix: 未选永住时改动重新上陆日即丢弃隐藏的新冠答项（任务 196）`

按统筹对第 4 节第 3 个问题的决定修正。

- 新增 `withoutHiddenJapanCovidAnswer`。没有永住路线读取特例组、题组隐藏时，用户清空或改动某趟的重新上陆日，就丢弃该趟隐藏的新冠答项。之后读取本机草稿，`withJapanCovidLanding` 找不到答项，不再把日期补回；重新选回永住时，特例组从空白开始作答。
- 有两个入口。一是第一步行程历史里的重新上陆日。二是再入国步骤里同趟路线的重新上陆日，它与行程共用同一个答项。选着永住、题组显示时，改动该日期仍保留答项。
- 回归 `Japan editing a filled landing on the %s step without permanent residence drops the hidden concession answer (%s, value "%s")` 共 8 行：两个入口 × みなし与普通许可 × 清空与改为 2022-03-20。
  - 选着永住时改动该日期，答项保留。
  - 取消永住后改动，答项被丢弃。本机草稿读回后，日期保持用户填的值，清空的仍为空，不再补回。
  - 中英结果与 `#s`、`#draft` 回读一致。
  - 重新选回永住并补填两项资格起始日后，特例组显示且没有答项；两种分享回读一致。

本组文件：`apps/web/lib/japan-draft.ts`、`apps/web/app/japan/simulate/page.tsx`、`apps/web/test/japan-questionnaire.test.tsx`、本报告、`PROGRESS.md` 第 2872 条。

### `c914b02f` `Fix: 按编辑前的再入国路线定位要丢弃的新冠答项（review196-1）`

审核第 1 轮风险 1。

- 旧草稿的再入国路线可以不填返日，只靠重新上陆日与历史行程匹配。在再入国步骤清空该日后，原先的代码用编辑后的路线去匹配，找不到原行程，隐藏的新冠答项没有被丢弃，读取本机草稿时日期又被补回。现在改用编辑前的路线记录定位同趟行程。
- 回归 `Japan clearing a %s route landing that alone matched the history trip drops the hidden concession answer` 覆盖みなし与普通许可。路线没有返日，只有重新上陆日；取消永住后在再入国步骤清空该日，答项被丢弃，本机草稿读回仍为空，中英结果与 `#s`、`#draft` 回读一致。

本组文件：`apps/web/app/japan/simulate/page.tsx`、`apps/web/test/japan-questionnaire.test.tsx`、`PROGRESS.md` 第 2873 条。

### 本提交 `Fix: 同趟答项冲突时取消永住不补足重新上陆日（review196-1）`

审核第 1 轮风险 2 的前半。

- 历史行程与同趟再入国路线的共用答项不一致时（例如在留届满日不同），引擎不推定重新上陆日，但取消永住时问卷仍会写入。现在引擎导出原有的同趟冲突判断，改名为 `japanTripConflicts`，评估照常调用它；问卷补足前用同一个判断，有冲突就不写入。
- 回归 `Japan removing permanent residence fills no landing while the %s trip records disagree` 覆盖みなし与普通许可。两处的在留届满日不同，取消永住前归化 `jp.nat.domicile-years` 为 `UNKNOWN`。取消后不写入重新上陆日，隐藏答项保留，归化结果与取消前相同，本机草稿读回与两种分享回读一致。

本组文件：`packages/engine/src/{index,japan-full}.ts`、`apps/web/lib/japan-draft.ts`、`apps/web/test/japan-questionnaire.test.tsx`、本报告、`PROGRESS.md` 第 2874 条。

## 2. 怎么验证的

- 五次提交前各跑一遍完整门禁，均设 `VITEST_MAX_WORKERS=4`：
  - 事项 1 的状态（`5697b62b` 的内容）：`pnpm lint && pnpm typecheck && pnpm test` 退出码 0。Vitest 通过 13,296 项、跳过 1 项：error-report 3、policy-data 69、engine 7,651、game 1,632、web 3,941。仓库脚本 34 项通过。`pnpm --filter web build` 退出码 0，生成 84 个静态页面。
  - 事项 2 的状态（`32298f2a` 的内容）：同一组命令退出码 0。Vitest 通过 13,301 项、跳过 1 项，engine 7,655、web 3,942。仓库脚本 34 项通过。构建退出码 0，生成 84 个静态页面。
  - `8533efd7` 的内容：同一组命令退出码 0。Vitest 通过 13,309 项、跳过 1 项，web 3,950。仓库脚本 34 项通过。构建退出码 0，生成 84 个静态页面。
  - 统筹随后合入 main（`7ef64779`，只含美国任务 195 的改动），后两次门禁的 web 计数含其新增用例。`c914b02f` 的内容：退出码 0。Vitest 通过 13,319 项、跳过 1 项，web 3,960。仓库脚本 34 项通过。构建退出码 0，生成 84 个静态页面。
  - 最终状态（本提交）：退出码 0。Vitest 通过 13,321 项、跳过 1 项，web 3,962。仓库脚本 34 项通过。构建退出码 0，生成 84 个静态页面。
  - 来源链接、评估结果、旧档和游戏快照的基线比对都在 `pnpm test` 内，每次都全部通过。
- 新回归单独跑过，再做反向验证：
  - 让 `withJapanCovidLanding` 原样返回时，事项 1 的 4 个取消用例和本机草稿补足的那行失败，失败点是重新上陆日为空。另外 3 行不补足的用例仍然通过。
  - 把特例评估的行程筛选改回 origin/main 的写法（`covidPrDeeming(t, d) !== null`）后，事项 2 的引擎与 Web 用例只在 SRC-805 断言处失败。未答和只填日期两种状态下，状态与最早日期的断言都通过，说明这两项与 origin/main 一致。
  - 让 `withoutHiddenJapanCovidAnswer` 原样返回时，丢弃答项的 8 行全部失败。只去掉再入国步骤的处理时，再入国入口的 4 行失败，行程历史入口的 4 行通过。
  - 把再入国步骤改回用编辑后的路线匹配时，只靠重新上陆日匹配的两行失败。让补足跳过冲突判断时，冲突的两行失败，失败点是写入了 2022-03-15。
  - 第 5 至 10 轮的既有回归，包括第 6 轮的起算矩阵，都没有改写，全部通过。
- 用临时探针核对了"选永住和同趟再入国、未选归化"时取消永住的结果，见第 4 节已知限制第 1 条。探针文件已删除。
- `git diff --check`、`node scripts/check-sensitive.mjs --all` 通过，五次提交的 git hook 均通过。

## 3. 没做或没验证的

- 我没有 push、开 PR 或合并 main；统筹已合入 main 并推送分支。合入后的两次门禁中基线比对全部通过，没有需要重算的快照，所以没跑 `pnpm baselines:update`。
- 按 brief，dev server、e2e 和浏览器视觉验收留给统筹。题组提示是新增的可见文案，需要在问卷第一步的特例组里看一眼中英两版。
- 没有改 `docs/pending-details.md`。PD-635 写的是"各适用路径共用重新上陆日。该日留空时，评估以本趟返日补足。"问卷把这个日期写成显式答项后，这句仍然成立。

## 4. 发现与建议

统筹决定：

1. **事项 2(b) 的口径：保持按行程判断。** 实现按行程判断是否附 SRC-805，没有逐个比较有、无特例两套状态和最早日期。这样结果摘要里的特例说明与来源同一口径，第 5 至 10 轮的回归不用改写。由此，特例已确认、返日后年限本身已足时，永住检查仍附 SRC-805，摘要也照旧说明中断计入连续在留。第 6 轮矩阵里"返日后年限已足"的行就是这种情况。
2. **取消永住后手动清空或改动补足的日期：已修**，见第 1 节 `8533efd7`；再入国入口的漏洞（审核风险 1）见 `c914b02f`。
3. **同趟答项冲突时的补足（审核风险 2 前半）：已修**，见第 1 节最后一个提交。

已知限制（统筹决定不处理）：

1. **选永住和同趟再入国路线、未选归化时取消永住（审核风险 2 后半）。** 没有居留路线时，第一步行程历史不再参与评估，这是既有行为。再入国路线只读自己的答项，探针显示 `jp.reentry.return-continuity` 从 `NOT_MET` 变为 `UNKNOWN`，みなし与普通许可相同，与 origin/main 一致。补足写进行程的日期这时不起作用。行程历史里手填的其他共用答项，比如在留期限、续期待决，这种情况下同样不会传给再入国路线。
2. **分享与评估对停用答项的处理不同（审核风险 3）。** 这是任务 189 的日期绑定设计：保留适用的永住路线时，正常分享会带上在当前行程日期下不参与评估的旧绑定答项，改回原日期后答项恢复生效。另外，手工构造一个没有永住路线、却含隐藏确认的链接，`#s`、`#draft` 两个入口读取时都会触发补足，归化住所年限因此从 origin/main 的 `UNKNOWN` 变为 `NOT_MET`。正常的分享生成器在没有永住路线时会过滤掉隐藏答项，不会生成这种链接。

其他发现：

- 普通再入国路线还有一类冲突：行程填的"返日时许可是否有效"，与按路线许可记录算出的效力相反。引擎要做完路线评估才发现这类冲突，发现后同样不把推定日期写到行程上。问卷补足只复用评估前的冲突判断，所以这种情况下仍会写入。矛盾存在期间，连续在留因冲突为 `UNKNOWN`，取消前后结论相同；矛盾改正后，该日留作显式答项。以上是按代码分析的结论，没有专门测试；这种组合很少见，没有专门处理。
