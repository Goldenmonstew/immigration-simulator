# 任务 204 · 审核遗留的三处小改

来源：review201-6 建议 1、review200-1 建议 1、任务 201 报告第 4 节最后一条，按 brief 里的统筹决定处理。没有新增 SRC 或 PD 编号，也没有改政策数字、读取规则、分享内容或评估结果。

## 1. 做了什么

### `0f2077d6` `Fix: 美国降级月份框带着未输完的文字提交时题旁保留格式提示（review201-6 建议 1）`（事项 1）

- `apps/web/app/united-states/simulate/fields.tsx`：题旁错误的取法改为——框里有未输完的文字（`typing !== undefined`），且该题没有提交错误或提交错误是 `us.error.required` 时，显示 `us.error.monthFormat`；其他提交错误（`form.yearDigits`、`us.error.duplicate` 等）照旧优先；`visaDecisionOn` 的专用日期文案不变。`aria-invalid`、`aria-describedby` 与 `<Field error>` 仍用同一个 `error`，指向同一条提示。
- 拦下提交的判断不变：问卷外壳里该题的错误仍是 `us.error.required`，顶部摘要（`form.fixErrors`，「请检查标出的字段。」）照旧显示，跳转仍到这一题。未输完的文字照旧不写入草稿。
- 新增回归（`apps/web/test/share-backup.test.tsx`，`a US month text box submitted with partial text keeps the format note in %s (task 204)`，英文、中文各一项）：
  - 用真实的 `QuestionnaireShell`（美国模块与 `unitedStatesSteps`）打开停在「申请」步骤的本机草稿，`visaAtDecisionByMonth` 两行：第一行 `2026-01`，第二行月份未答；外壳的 `children` 按美国步骤的写法渲染每行的月份题（`UsFields` + `updateAnswer`）。
  - 第二行键入 `2026-0` 后点提交：外壳的错误为 `{ …-1-month: 'us.error.required' }`，没有跳到结果页，跳转到该题，顶部摘要显示；题旁显示「Enter the month as YYYY-MM.」／「请按 YYYY-MM 填写月份。」，`aria-invalid` 为 true，`aria-describedby` 指向 `…-error`，框里仍是 `2026-0`。本机草稿与 `#s`、`#draft` 读回的两行都不带未输完的文字（第二行仍无月份）。
  - 改为 `2026-13` 再提交，同上。清空后题旁为「Answer this question.」／「请回答这一项。」，再提交仍是这句。
  - 再键入 `2026-0`，随后被拦下的超长年份 `12026-0`：错误为 `form.yearDigits`，题旁显示年份提示。
  - 键入与第一行相同的 `2026-01` 后提交：错误为 `us.error.duplicate`；再改为未输完的 `2026-0`，题旁仍显示重复提示；再提交回到 `us.error.required`，题旁为格式提示。
- 既有回归均未改写。
- `PROGRESS.md` 第 2970 条。

### `5905f89d` `Test: 英国改起始日清空保留申请答案的回归补原答「否」与改回原起始日的断言（review200-1 建议 1）`（事项 2）

- 只补测试，产品代码未改。在 `apps/web/test/uk-sw-settlement-191.test.tsx` 的 `the %s’s permission row given another start date drops its retained application answer (%s)`（主申请人与 principal、中英文共 4 项）末尾补一段：第一段答「否」，第二段分别答「否」与「是」，
  - 第二段起始日从 2023-01-01 改为 2022-12-15 后，第二段答案清空为 `undefined`（原答「否」同样清空）；
  - 再改回 2023-01-01（断言该行起始日确实回到 2023-01-01）后，答案不恢复，仍为 `undefined`；本机草稿、`#s`、`#draft` 读回同样是 `[false, undefined]`。
- 断言全部通过，产品行为与任务 200 报告一致。
- `PROGRESS.md` 第 2971 条。

### 本次提交 `Chore: 删除无引用的 apps/web/app/pilot/ 目录（任务 201 报告第 4 节）`（事项 3）

- 删除 `apps/web/app/pilot/pilot-form.tsx`、`pilot-result.tsx`、`pilot.module.css`（目录随之消失；没有 `page.tsx`，不是路由）。
- 删除前的引用核对（`git grep`，全库已跟踪文件）：
  - 代码、测试：没有任何文件导入这三个文件或其导出（`PilotDate`、`PilotErrorSummary`、`PilotDateRows`、`PilotErrors`、`PilotResult` 组件），也没有测试按目录读取 `app/` 下的文件。
  - `apps/e2e`、`scripts`、`.github`、ESLint、tsconfig、`next.config.ts`、`apps/web/scripts`：没有出现 `pilot`。
  - 文档：只有历史叙述提到这个路径——`docs/tasks/phase-18-plan.md` 第 5 行（第 18 阶段计划）、`docs/tasks/reports/60-new-zealand.md`、`61-canada.md`、`119-rename-leftovers.md`、`201-web-link-notice-dates.md`，以及 `PROGRESS.md` 的旧记录。都是当时工作的记录，不是链接或构建依赖，按历史记录保留未改。
- 本报告，`PROGRESS.md` 第 2972 条。

## 2. 怎么验证的

- 每个提交前都运行 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 与 `pnpm --filter web build`，三次退出码均为 0。三次的测试数相同：error-report 3、policy-data 69、engine 7,672（另 1 项跳过）、game 1,632、web 87 个文件 4,747 项、`scripts/` 的 node 测试 34 项，全部通过。事项 1 的两项新测试计入 web 的 4,747；事项 2 的断言补在既有测试里，项数不变。
- 事项 1 的新测试先在未改的 `fields.tsx`（HEAD 版本）上运行：两项都失败，英文得到 "Answer this question."、中文得到「请回答这一项。」，期望为格式提示；换回改动后通过。
- 事项 2：把"改回原起始日后"的期望临时改成"答案恢复"，4 项都失败（实际为 `[false, undefined]`），确认补的断言确实执行；恢复后 4 项通过。
- 事项 3：删除前后各构建一次，Next 都生成 84 个静态页，`apps/web/out` 下都是 82 个 HTML 文件，文件列表逐行相同；构建产物里没有 `pilot` 页面。
- 三个提交都通过了仓库的 `pre-commit`、`commit-msg` 敏感信息检查（没有用 `--no-verify`）；提交后另运行 `node scripts/check-sensitive.mjs --all`，退出码为 0。
- `share-backup.test.tsx` 与 `uk-sw-settlement-191.test.tsx` 只提交了本任务的改动；Prettier 检查本次改动的部分（`share-backup.test.tsx` 在 HEAD 里另有 Prettier 未处理过的旧段落，未顺带重排）。

## 3. 没做或没验证的

- 没有在真实浏览器（Firefox、Safari 桌面的月份文本框）里实测题旁提示与读屏，由统筹做视觉验收；测试环境没有真实 DOM，新回归在外壳里按美国步骤的写法直接渲染月份题，与 review201 一组回归的做法相同，没有渲染整个 `UnitedStatesStep`。
- 没有跑 e2e（由统筹负责）。
- 删除 `app/pilot/` 后随之无人使用的 i18n 键与引擎类型导出只在下一节列出，按 brief 未删。

## 4. 发现与建议

- 删除 `app/pilot/` 后不再有使用者的项（当时未删，留待统筹决定；其中的文案键已按统筹决定删除，见文末"统筹追加"）：
  - i18n 键（`apps/web/i18n/en.ts`、`zh-CN.ts` 各一份）：`pilot.resultTitle`、`pilot.policyAsOf`、`pilot.status.MET`、`pilot.status.FUTURE`、`pilot.status.NOT_MET`、`pilot.status.UNKNOWN`、`pilot.status.NOT_APPLICABLE`、`pilot.checks`、`pilot.met`、`pilot.notMet`、`pilot.unknownCheck`、`pilot.assumptions`、`pilot.disclaimer`。`pilot.notChecked`、`pilot.pending` 仍被结果页等使用。
  - 引擎入口 `packages/engine/src/index.ts` 对 `PilotResult` 类型的再导出：web 与其他包不再从 `@uk-immigration/engine` 引用它；引擎内部各国结果类型仍从 `./pilot` 直接使用，`pilot.ts` 本身不受影响。
  - 删除前就已无人使用：`pilot.entryTitle`（两种语言），与本次删除无关。
- `docs/tasks/phase-18-plan.md` 第 5 行写着结果组件"已抽到 `apps/web/app/pilot/`"，现在这个目录已不存在。它是第 18 阶段的历史计划，本任务未改；若希望文档不留过时路径，可另加一句注记。

## 统筹追加：删除无人使用的 `pilot.*` 文案键

统筹认可上面三个提交后追加：删除第 4 节列出的 `pilot.*` 文案键，含删除 `app/pilot/` 前就已无人使用的 `pilot.entryTitle`。引擎 `PilotResult` 再导出与 `docs/tasks/phase-18-plan.md` 按统筹要求不动。

### 做了什么

- 本次提交 `Chore: 删除已无人使用的 pilot.* 文案键（任务 204 统筹追加）`：`apps/web/i18n/en.ts` 与 `zh-CN.ts` 各删除 14 个键——`pilot.entryTitle`、`pilot.resultTitle`、`pilot.policyAsOf`、`pilot.status.MET`、`pilot.status.FUTURE`、`pilot.status.NOT_MET`、`pilot.status.UNKNOWN`、`pilot.status.NOT_APPLICABLE`、`pilot.checks`、`pilot.met`、`pilot.notMet`、`pilot.unknownCheck`、`pilot.assumptions`、`pilot.disclaimer`。保留仍在使用的 `pilot.notChecked`（结果页）与 `pilot.pending`（结果页、政策页、差距摘要与 4 份测试）。
- 删除前的引用核对（`git grep`，全库已跟踪文件，不含两份词典本身）：
  - 逐个键名搜索：代码、测试、`apps/e2e`、`scripts` 都没有以文案键形式出现。唯一的同名文字是引擎里名为 `pilot` 的变量的属性访问（`pilot.checks`、`pilot.status`、`pilot.assumptions`，见 `packages/engine/src/japan-full-*.ts`、`portugal-full-*.ts`、`spain-*.ts` 与 `packages/engine/test/greece-full.test.ts`），不是文案键，与词典无关。
  - 动态拼接：apps 与 scripts 里没有以 `pilot.` 开头的模板字符串或 `'pilot.' +` 拼接（以 `pilot.` 开头的字面量只有上面保留的两个键），没有 `'pilot'` 字面量作键名前缀，也没有 `${…}.status.`、`${…}.met` 这类可能拼出这些键名的写法。原来唯一的动态键 `pilot.status.${pathway.status}` 在已删除的 `pilot-result.tsx` 里。
  - 文档里只有历史报告提到 `pilot.disclaimer`（任务 119 报告）与本报告，未改。
- `PROGRESS.md` 第 2973 条。

### 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 与 `pnpm --filter web build` 退出码为 0：error-report 3、policy-data 69、engine 7,672（另 1 项跳过）、game 1,632、web 87 个文件 4,747 项、`scripts/` 的 node 测试 34 项全部通过；`TranslationKey` 由 `zh-CN.ts` 的键推出（`keyof typeof zhCN`），typecheck 通过即说明没有代码以静态键名再用这些键。构建仍为 84 个静态页，`out` 下 82 个 HTML 的列表与删除 `app/pilot/` 前逐行相同。
- 两份词典的改动 Prettier 检查通过；提交通过 git hook，`node scripts/check-sensitive.mjs --all` 退出码为 0。

### 没做或没验证的

- 引擎 `PilotResult` 再导出与第 18 阶段计划按统筹要求未动。

### 发现与建议

- 无。
