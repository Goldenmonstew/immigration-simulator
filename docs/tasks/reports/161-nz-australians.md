# 任务 161 · 新西兰到埠居民签证转永居与所在地提示

## 1. 做了什么

### `Fix: 按同一张到埠居民签证核对永居持签期（任务 161）`（PROGRESS 2340）

- `packages/engine/src/{index,new-zealand-resident}.ts`、`packages/engine/test/new-zealand-resident.test.ts`
- `apps/web/lib/{new-zealand-draft,new-zealand-fields,sources}.ts`、`apps/web/i18n/countries/new-zealand-form.ts`、`apps/web/test/new-zealand-questionnaire.test.tsx` 中的永居字段相关改动
- `apps/web/test/{new-zealand-task161-compat.test.ts,fixtures/new-zealand-task161-main.json}`、`docs/{SOURCES,pending-details}.md`、本报告、`PROGRESS.md` 第 2340 行号

普通永居本人评估新增到埠签证依据和可核实日期。RV2.5(a) 连续持签从同一张签证获批日起算。有效旅行条件保住同一张签证时沿用原获批日。离境失效并获新签后，持签期从新签获批日起算。曾持有人按实际失效日核对持续持有和申请宽限。RV2.5.1 的两个窗口可各自累计已核实的实际居民在境日，包括入境日和出境日。税务居民或安家方式需要居民在境天数时使用同一份计数。持签期、两段窗口、在境天数及宽限全部复用现有 `packages/policy-data` 参数。

问卷、分享过滤和引擎共用适用条件。答使用其他签证时走既有评估。旧档只给过澳大利亚旅行条件或入籍依据时，永居所用签证待确认。缺少适用日期的签证或在境证据时分别挂 PD-545、PD-546。新签未达持签条件且仍可能有一张在宽限内失效的合资格前签时挂 PD-547。调整模拟日保留所填日期，由引擎按证据覆盖范围评估。

| 官方定位 | 核对结果 |
| --- | --- |
| SRC-676 · RV2.5(a)(i)–(ii)、(b)、RV2.5.1、RV2.5.5(a)、RV2.5.20(a) | (a) 核对同一张居民签证的连续持有，(b) 另查首个居民在境日，承诺方式按居民在境日。 [INZ 原文](https://opmanual.immigration.govt.nz/content/en/30505.html) |
| SRC-677 · RV3.20.1(a)–(b) | 旅行条件变更从当前签证获批日算起，按 RV2 申请永居仍适用 RV2.5 的条件。 [INZ 原文](https://opmanual.immigration.govt.nz/content/en/30498.html) |
| SRC-678 · R5.30.1(a)–(b) | 持有效澳大利亚护照、永久居民签证或居民返程签证者可在到埠时获发居民签证，受入境资格条款约束。 [INZ 原文](https://opmanual.immigration.govt.nz/content/en/30996.html) |
| SRC-679 · RV1.15.5 | 核对实际持居民签证或居留许可的各段在境时间，出入境日均计。 [INZ 原文](https://opmanual.immigration.govt.nz/content/en/45649.html) |
| SRC-575 · While you are in New Zealand → Travel；SRC-073 · Visa Pak 588 pp1–2 | 核对离境失效及旅行条件变更，并沿用按天计算的持签期、两个窗口和递交日边界。 [到埠居民签证](https://www.immigration.govt.nz/visas/australian-resident-visa/) · [Visa Pak 588](https://www.immigration.govt.nz/assets/inz/documents/visa-paks/visa-pak-588.pdf) |
| SRC-230 · RV1.25 导言 | former-holder 不利事由的导言描述已不再持居民签证的人。重新获签后能否依前签在宽限内申请，见 PD-547。 [INZ 原文](https://opmanual.immigration.govt.nz/content/en/48291.html) |

INZ 面向澳大利亚旅客的官方网页另确认，保住连续居民身份需事先获批旅行条件变更。 [INZ 旅客指引](https://www.immigration.govt.nz/visit/what-you-need-to-visit-new-zealand/australian-citizens-and-permanent-residents-travelling-to-new-zealand/)

### `Fix: 提示新西兰所在地与出入境记录矛盾（任务 161）`（PROGRESS 2341）

- `apps/web/app/new-zealand/simulate/page.tsx`、`apps/web/lib/new-zealand-draft.ts`、`apps/web/i18n/countries/new-zealand-form.ts`、`apps/web/test/new-zealand-questionnaire.test.tsx` 中的所在地提醒相关改动、`PROGRESS.md` 第 2341 行号

问卷在位置答项与已填行程矛盾时显示双语提示。编辑中只有离境日、尚未填返回日的行程也会显示提醒，原有返回日校验照常执行。提示解释各路径现行优先顺序。澳大利亚到埠居民签证的居民在境计数、澳大利亚身份入籍的行程判断与改期对比在行程可判断时按行程。普通居民签证的当前状态先取递交地点，再取当前位置答案，在境计数仍看行程。

## 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 复跑退出码 0。error-report 3 项，policy-data 67 项，引擎 6,837 项（1 项跳过），游戏 1,632 项，网页 2,668 项，脚本 34 项，合计 11,241 项通过。
- `git diff --check` 通过。使用仓库检查器核对已跟踪文件，并用同一检查逻辑核对三份新增文件，均无命中。
- 从 `git archive origin/main` 的 `f118aa57` 运行旧实现，生成 11 份输入、旧草稿与旧链接，以及两种新西兰角色的存档和结局链接。回归逐个检查 ID 比较完整检查的指纹，包括状态、说明、来源与 PD，另比对路径状态和日期；两个旧澳大利亚案例仅允许永居 `NZ-P2-1`、`NZ-P2-2` 及其路径汇总按上述规则变化。
- 测试名包含 `task 161 Australian resident visas issued on arrival (RV2.5, RV3.20.1)`、`task 161 Australian PRV questions share their scope with engine input and links`、`task 161 history warns about an unfinished or conflicting trip without blocking a complete trip`、`task 161 matches origin/main per check, old draft and old link`、`task 161 reads the origin/main … game save and ending link`。
- 首轮验收发现网页来源目录使用的手册阅读链接缺少对应登记，已在四条 SRC 同时登记原文下载与网页阅读地址。
- 官方原文抓取后用 `shasum -a 256` 核对，并与私有快照库内已归档的相同页逐个 `cmp`，四份内容均一致。

## 3. 没做或没验证的

- Git 暂存和提交由统筹执行。浏览器、视觉验收和端口 4532 的 e2e 由统筹执行。
- 私有快照目录为只读链接。四份原文在 `<scratchpad>`，文件分别为 `2026-12-01-nz-ops-rv2-5.html`、`2026-12-01-nz-ops-rv3-20.html`、`2026-12-01-nz-ops-r5-30.html`、`2026-12-01-nz-ops-rv1-15.html`。
- 新证据字段用于问卷主填写人的永居评估。现有同表伴侣与子女的个人评估仍沿用既有问卷。同日先出再入的具体时刻需要签证记录核实。

## 4. 发现与建议

- 若需处理近期重新获签、希望引用前一张签证宽限的个案，向 INZ 核对 PD-547。当前资料还无法确认两次签证的衔接依据，相关检查保持 `UNKNOWN`。
