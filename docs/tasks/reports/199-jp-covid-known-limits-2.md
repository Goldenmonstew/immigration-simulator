# 任务 199 · 日本新冠再入国特例的其余已知限制

来源：任务 196 第 2 轮审核（review196-2）的风险 1–4，按 brief 里的统筹决定处理。没有新增 SRC 或 PD 编号，也没有改政策数字。

提交顺序是事项 4、1、3、2：事项 2 的补足要遵守事项 4 的冲突判断，也要靠事项 3 让链接不补足。

## 1. 做了什么

### `ba912744` `Fix: 普通许可效力冲突在补足前用与引擎相同的判断（任务 199 事项 4）`

- 行程填的「返日时普通许可是否有效」（`reentryPermit`）可能与按普通再入国路线许可记录算出的效力相反。这类冲突原来在 `evaluateJapanFull` 做完路线评估后才追加。现在并入同趟冲突判断 `japanTripConflicts`：
  - 函数多收一个评估上下文参数；
  - 对按出境方式实际使用的普通许可路线，调用同一个 `assessJapanReentry`，只按路线的许可记录和本趟返日算出 `permitValidOnReturn`，与行程答项相反就记为冲突；
  - 引擎在评估前一次得出全部冲突，删去评估后的追加。
- 引擎输出不变，理由有两点：
  - `permitValidOnReturn` 只取决于路线的许可记录和返日，不受推定上陆日、出境方式等其他选项影响；
  - 这类冲突存在时，原代码先算的推定上陆日和首次评估都不进结果：行程按冲突显示，路线在随后的循环里带全部冲突重评。

  引擎全部测试和 `pnpm test` 里的评估基线都通过。
- 问卷 `withJapanCovidLanding` 补足前调用同一函数，有这类冲突就不写入。事项 2 的补足也用这个函数。
- 引擎回归 `checks an ordinary permit record %s against the trip before inferring a visa landing`，共 2 行。行程是永住读取的新冠特例行程，未填重新上陆日：
  - 许可记录显示返日时仍有效（与行程相反）：`japanTripConflicts` 返回 `reentryPermit`，再入国连续性为 `UNKNOWN`，提示核对两处记录；
  - 许可在返日前已届满（与行程一致）：无冲突，`NOT_MET`。
- Web 回归 `Japan removing permanent residence fills no landing while the ordinary permit record contradicts the trip`，用审核复现的行程：2021-11-01 出境，2022-03-15 持签证返日，行程填许可已失效，路线许可记录 2022-06-01 届满。
  - 取消永住前，再入国连续性为 `UNKNOWN`，中英文都提示核对两处记录；
  - 取消后不写入重新上陆日，特例答项保留；
  - 归化与普通许可两条路径的中英结果与取消前相同，本机草稿与 `#s`、`#draft` 回读一致。

本组文件：`packages/engine/src/japan-full.ts`、`packages/engine/test/japan-full.test.ts`、`apps/web/lib/japan-draft.ts`、`apps/web/test/japan-questionnaire.test.tsx`、`PROGRESS.md` 第 2900 条。

### `ca04e41c` `Fix: 从路线改动只靠上陆日匹配的日期时同步行程上的显式日期（任务 199 事项 1）`

- 在再入国步骤改动或清空路线的重新上陆日时，按改动前的路线找同趟历史行程。任务 196 丢弃隐藏特例答项时用的就是这个匹配。行程本身存有显式重新上陆日的，写入同样的改动：清空就删除，改动就改为新日期。这样两处保存同一个日期。
- 行程没有显式日期的，不新写入。路线有返日、改动后仍与行程匹配的，照旧由 `editJapanTripAnswer` 处理：删除被取代的行程答项，由共用答项显示，结果不变。
- 回归 `Japan editing a %s route landing that alone matched the trip edits the explicit landing on the trip too (permanent residence kept: %s, value "%s")`，共 8 行：两种许可 × 保留或取消永住 × 清空或改为 2022-03-20。用旧草稿的形态：行程和一条没有返日、只有重新上陆日的路线都存 2022-03-15。
  - 改动后两处日期相同，第一步显示同一个日期；
  - 保留永住时特例答项保留，取消永住时丢弃；
  - 中英结果在本机草稿与 `#s`、`#draft` 回读中一致。

本组文件：`apps/web/app/japan/simulate/page.tsx`、`apps/web/test/japan-questionnaire.test.tsx`、`PROGRESS.md` 第 2901 条。

### `d1c0e823` `Fix: 链接读取不做取消永住后的补足（任务 199 事项 3）`

- `restoreStoredJapanDraft` 增加 `fromLink` 参数。`readJapanDraft` 经 `decodeJapanDraft` 读链接时传入，跳过补足。本机草稿和已存方案经 `decodeStoredJapanDraft` 与 `restoreStoredDraft` 读取，仍按任务 196 补足。
- 这样做等同于"先按正常分享的过滤规则去掉隐藏答项，再读取"：
  - 没有读取特例组的永住路线时，分享过滤（`japanCovidTrips(…, 'share')`）会删掉全部特例答项，过滤后无从补足；
  - 有这类永住路线时，补足本来就不执行；
  - 行程历史隐藏时，分享不带行程，事项 2 的补足同样无从发生。

  没有真的在读取前过滤，是因为问卷外壳打开时会用链接模式重读本机草稿（`questionnaire-shell.tsx` 的 `country.decodeDraft(stored?.draft)`），在那里过滤会丢掉本机保留的隐藏答项。读取后的分享过滤和链接校验都与 origin/main 相同。
- 回归 `Japan links without permanent residence fill no landing from a hidden %s concession answer`，共 2 行。草稿未选永住、保留归化，行程带已确认的持签证返日答项。
  - 手工构造的链接绕过分享过滤，经 `#s`、`#draft` 读取，不补出重新上陆日。读取结果与同一草稿正常生成的链接完全相同，中英结果也相同。
  - みなし的归化住所年限为 `UNKNOWN`，与 origin/main 相同。普通许可的行程本来就因许可失效为 `NOT_MET`。
  - 同一状态的本机草稿仍补足为 2022-03-15，两种许可的归化住所年限都是 `NOT_MET`，并与两种链接回读一致。

本组文件：`apps/web/lib/japan-draft.ts`、`apps/web/test/japan-questionnaire.test.tsx`、`PROGRESS.md` 第 2902 条。

### 本提交 `Fix: 取消最后一条居留路线时把同趟行程的共用答项写到再入国路线（任务 199 事项 2）`

- 新增 `withJapanTripAnswersOnRoutes`。永住、归化都未选时，第一步行程历史退出评估。这时对每条再入国路线，按出境日和返日找同趟历史行程（与评估相同的 `sameJapanTrip`），把行程自己的共用答项写成路线的显式答项，路线该项留空时才写。
- 共用答项就是评估时行程与同趟路线互相补足的 5 项（`japanTripAnswerFields`，引擎为此导出）：在留届满日、出境时续期是否待决、续期处分日、出境时的特別永住者身份、重新上陆日。路线都有对应题目。
- 同趟记录有冲突时不写，判断用 `japanTripConflicts`，含事项 4 的普通许可效力冲突，与评估相同。
- `keepJapanRemovedAnswers` 先做任务 196 的重新上陆日补足，再做上面的写入。入口有两个：
  - 问卷里取消永住或取消归化的复选框。取消归化也要补足：永住已不在时，取消归化同样让行程历史退出评估；只在永住入口补足的话，读取本机草稿时又会补足，前后不一致。
  - `restoreStoredJapanDraft`，用于本机草稿和已存方案。已处于这种状态的旧草稿，读取时补足并写回本机存储。链接不补，见事项 3。
- 隐藏的行程答项不直接参与评估，评估只读路线上的显式答项。
- 行程历史隐藏时，再入国步骤的编辑同样作用到隐藏行程：`editJapanTripAnswer` 删除被取代的行程答项，改动重新上陆日时按事项 1 同步并丢弃隐藏的特例答项。不这样做，用户清空补足的答项后，读取本机草稿会从隐藏行程再补回来。这里只改行程，不改其他路线；行程显示时，同趟其他路线的旧答项也会一并删除。
- 回归如下，都覆盖两种许可、中英文，本机草稿与 `#s`、`#draft` 回读一致：
  - `Japan removing the last residence route gives the %s same-trip route the history answers it read (removed: %s)`，共 6 行。用审核复现的行程，另填在留届满日 2022-01-15 和续期未待决，按三种顺序取消：只取消永住、先永住后归化、先归化后永住。
    - 取消前，再入国连续性为 `NOT_MET`；
    - 取消后第一步隐藏，路线得到在留届满日 2022-01-15、续期未待决、重新上陆日 2022-03-15，みなし另有特別永住者身份「否」；
    - 再入国路径的中英完整结果与取消前相同。
  - `Japan local drafts saved with the %s history left out give the same-trip route its answers; links do not`，共 2 行。直接保存"未选永住、行程隐藏"的旧草稿，连续性为 `UNKNOWN`；读取本机草稿补足后，与取消前相同。同一状态的手工链接读取结果与正常链接相同，仍按路线自身记录得出 `UNKNOWN`。
  - `Japan removing permanent residence %s history answers to an ordinary route whose permit record %s the trip`，共 2 行。行程的许可效力与路线许可记录相反时，取消永住不写任何答项，也不补足重新上陆日；两者一致时写入，普通许可路径的中英结果与取消前相同。
  - `Japan clearing %s route answers copied from the left-out history does not copy them back`，共 2 行。取消永住后在再入国步骤清空补足的在留届满日和重新上陆日，隐藏行程的这两项和特例答项一并删除，读取本机草稿不再补回。

本组文件：`apps/web/lib/japan-draft.ts`、`apps/web/app/japan/simulate/page.tsx`、`packages/engine/src/index.ts`、`apps/web/test/japan-questionnaire.test.tsx`、本报告、`PROGRESS.md` 第 2903 条。

## 2. 怎么验证的

- 四次提交前各跑一遍完整门禁，都设 `VITEST_MAX_WORKERS=4`：
  - `pnpm lint && pnpm typecheck && pnpm test` 退出码 0；
  - `pnpm --filter web build` 退出码 0，生成 84 个静态页面；
  - Vitest 计数每次相同的有：error-report 3、policy-data 69、engine 7,663（跳过 1）、game 1,632；web 依次为 3,977、3,985、3,987、3,999；
  - 仓库脚本 34 项通过；
  - 来源链接、评估结果、旧档和游戏快照的基线比对都在 `pnpm test` 里，每次都通过，没有需要重算的快照。
- 新回归先单独跑通，再做反向验证，每次改完即恢复：
  - 事项 4：用改动前的源码，Web 用例在写入 2022-03-15 处失败，引擎用例因旧函数签名失败。
  - 事项 1：用改动前的 `page.tsx`，8 行全部失败，行程仍为 2022-03-15。
  - 事项 3：用改动前的 `japan-draft.ts`，2 行都在链接补出 2022-03-15 处失败。
  - 事项 2：
    - 去掉写入，12 行里 11 行失败；没失败的是冲突不写的那行，本就应该通过；
    - 去掉冲突判断，冲突那行失败；
    - 读取时不写入，本机旧草稿的 2 行失败；
    - 隐藏行程不随路线编辑，清空的 2 行失败；
    - 取消归化时不补足，"先永住后归化"的 2 行失败。
- 任务 193 第 5 至 10 轮和任务 196 的既有回归都没有改写，全部通过。既有测试只动了引擎测试文件的一行 import，多引入两个名字。
- 用临时探针核对了三件事，探针文件已删除：
  - 普通许可行程未填重新上陆日时，归化住所年限有无该日都是 `NOT_MET`，所以事项 3 的回归按许可分开写预期；
  - 第 4 节"不补的答项"第 1 条所举的情形；
  - 第 4 节"不补的答项"第 5 条的旧路线：两种许可下取消永住后，再入国路径与取消前完全相同。
- `git diff --check`、`node scripts/check-sensitive.mjs --all` 通过，四次提交的 git hook 都通过。

## 3. 没做或没验证的

- 没有 push、开 PR 或合并 main。
- 按 brief，dev server、e2e 和浏览器视觉验收留给统筹。本任务没有新增文案或题目。取消永住或归化后，再入国步骤会显示补足的答项（在留届满日等），可以在浏览器里看一眼。
- 没有改 `docs/pending-details.md` 和 `docs/SOURCES.md`。
- 第 4 节"已知限制"列的几种情形只按代码分析，没有专门回归。

## 4. 发现与建议

需要统筹确认的做法（都已按下面的方式实现）：

1. **取消归化也补足。** brief 写的是"因取消永住而退出评估"。永住已不在时取消归化，行程历史同样退出评估；本机草稿读取又按状态补足。只在永住入口补足的话，问卷与读回不一致，所以两个入口都补。
2. **事项 3 用"链接读取时跳过补足"实现**，没有在读取前真的过滤。两者对补足的效果相同，理由见第 1 节；读取前过滤会让问卷外壳重读本机草稿时丢掉隐藏答项。
3. **行程隐藏时，再入国步骤的编辑作用到隐藏行程。** 只删被取代的行程答项，不改其他路线。这是为了让清空的答项在读取本机草稿时不被补回。
4. **只写行程自己的答项。** 两条再入国路线匹配同一趟行程、某项只有其中一条路线作答而行程留空时，不把这一项写到另一条路线。行程显示时两条路线共用该答项；隐藏后各读各的，与 origin/main 相同。brief 写的是"历史行程上的答项"，所以没有扩大。
5. **没有在每次编辑时都按读取规则补足。** 因此存在下面"已知限制"里"问卷不立即补足、读取本机草稿时才补足"的差异。如果每次编辑都补，既有回归 `deselecting residence gives the same shared and compared return assessment as a fresh ordinary permit questionnaire` 的预期会改变：它要求行程历史退出后编辑路线时，路线不从隐藏行程得到答项。

路线上没有对应题目、不补的行程答项，以及对结论的影响（事项 2 要求列明）：

1. **出境方式（`departure`）。** 行程参与评估时，它决定本趟实际使用的是哪条路线；隐藏后，路线不再知道实际出境方式。行程填"未取得许可出境"或其他方式时，原来按"记录显示未使用此路径"判为 `NOT_MET` 的路线，取消后按自身记录判断，可能变为 `MET` 或 `UNKNOWN`。例如上面那条既有回归的情形：探针确认，取消永住后连续性由 `NOT_MET` 变为 `MET`，路径与新填的问卷完全相同。续期处分日虽被写入，但不影响结论。这与 origin/main 相同。
2. **返日时普通许可是否有效（`reentryPermit`）。** 路线只有许可记录。行程参与评估时，许可记录不足以判断返日效力，就用这道题补位；隐藏后不再补位。许可记录不全、又没有重新上陆日的普通许可路线，连续性可能由 `NOT_MET` 变为 `UNKNOWN`。本次复现的行程补足了重新上陆日，仍为 `NOT_MET`。
3. **新冠特例题组（`covidReentry`）。** 只有永住读取。它对再入国的作用只有推定重新上陆日，这一项先由任务 196 写到行程，再由本项写到路线。
4. **记录返日（`recordedReturnOn`，行程的隐藏字段）。** みなし路线未答「是否已出境」时，行程的记录返日可以确认已经出境；隐藏后只看路线自己的记录。路线填返日时会记下自己的记录返日，所以只影响旧草稿里未答该题、路线也没有记录返日的情形。
5. **返日本身。** 它是匹配两处记录的依据，不是共用答项，不写到路线。旧草稿里没有返日、只靠重新上陆日匹配的路线，评估时以行程返日作本趟返日；探针确认，这种路线取消永住后，再入国路径与取消前完全相同。

已知限制（按代码分析，没有专门测试）：

1. 取消时同趟记录有冲突，就不补足。行程隐藏期间在路线上改正冲突后，问卷不立即补足，下次读取本机草稿时才补足。任务 196 的冲突也是这样，见其报告第 4 节。
2. 行程隐藏期间，把路线的出境日或返日改成与隐藏行程不同再改回，或者新选一条与隐藏行程同趟的路线，问卷不立即写入，读取本机草稿时才写入。行程显示时，这些情形下路线也要重新匹配后才得到行程的答项，结论相同，只是写入的时点不同。
3. 对比路线（what-if 改了返日，靠原返日 `comparisonHistoryReturnOn` 匹配行程）在行程隐藏时同样会被写入行程的答项。没有专门验证对比场景下的结论是否与取消前相同。
