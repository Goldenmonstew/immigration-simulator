# 任务 191 · Skilled Worker 英国出生子女与定居薪资 row E

## 1. 做了什么

建议的提交标题为 `Feat: 补齐 Skilled Worker 英国出生子女定居与薪资 E 行（任务 191）`。

| 条目 | 原文定位及实现 | 与 origin/main 的输出差异 |
| --- | --- | --- |
| PD-055 · `CL-SW-CHILD`、`CL-SCOPE`、`CL-ENGLISH` | SRC-004 SW 37.1–37.2、39.1(b)(ii)、39.2(b)、39.4、41A.1、44.1–44.2、45.1；SRC-018 CHI 1.1–1.2、1A.1、2.1、4.1–4.4；SRC-790 `#lead-applicant-immigration-status`、`#parental-relationship`。核对主申请人定居时持 Skilled Worker 许可、子女此前在英国出生、完整出生证件、年龄与上次许可、非独立生活、照护、另一位家长或例外，以及英国境内递交。问卷支持没有当前子女许可的申请人。证据不足或须经个案裁量时给出 `UNKNOWN`，见 PD-625。 | 可评估没有当前子女许可的英国出生子女。已有当前许可、但主申请人定居时没有该许可的个案，以前因该事实失败，现在根据出生分支给出 `PASS`、`FAIL` 或 `UNKNOWN`。SW 39.1(b)(i) 的资格判定沿用既有结果。 |
| PD-080 · `CL-SW-SALARY`、`CL-SW-GOING-RATE` | SRC-004 SW 6.1(d)–(f)、14.1–14.5、24.3 row E、24.4(a)；SRC-017 Tables 2、2aa、2a、3、3a、4、5；SRC-050 §13.3–13.5、§22.4–22.5。按递交日确认五年合格期内的指定 Tier 2 (General) 担保工作，优先使用 row E。2026-12-01 前仅对符合全部条件的申请用 SW 14.5(c) 全额表，并可计入 SW 14.5(a) 合资格津贴。其余用适用的普通表。全国薪级按实际岗位、地区、薪带及工时或全职比例折算。一般薪资按可计工时上限，going rate 按全部担保工时及支付周期。 | 有 row E 答项的个案可以使用对应门槛和 going rate。过渡期限后，旧的 SOC 匹配或津贴答项不能开启该优惠。普通 A–D 行与既有薪资状态一致。英国评估、顾问包、旧草稿及分享/对比的评估指纹去掉过时的 row E 未建模说明，英国来源页加入新定位。其他国家的基线无差异。 |
| 问卷、旧草稿与分享 | 两个路径共用引擎的显隐条件与分享过滤。递交日相关答项和确认日期一同保留，改期复核，改回原日可恢复。新枚举只接受已列值，旧档缺少决定性证据时可显示 `UNKNOWN`。既有仅有常规工签薪资的表单沿用 A–D 逻辑。 | 旧档及链接版本兼容。英国游戏 Skilled Worker 角色的季度评估与最终保存状态指纹因评估说明更新，仍是 40 季度、72 个事件及同一 `timeout` 结局，事件序列相同。其他角色和结局链接基线无差异。 |

建议一并提交以下文件。

- `packages/engine/src/{aggregate,evaluate,index,types}.ts`、`packages/engine/src/rules/current-law/{english,scope,shared,skilled-worker,skilled-worker-child-birth,skilled-worker-row-e}.ts`
- `packages/policy-data/src/index.ts`、`packages/policy-data/src/parameters/current-law-2026-11.ts`、`packages/policy-data/src/data/skilled-worker-national-pay.ts`
- `apps/web/app/uk/simulate/form-kit.tsx`、`apps/web/app/uk/simulate/steps/{episodes,principal,skilled-worker-settlement}.tsx`、`apps/web/i18n/{en,zh-CN}.ts`、`apps/web/lib/{questionnaire,sources,uk-draft}.ts`
- `packages/engine/test/{current-law,skilled-worker-settlement-191}.test.ts`、`apps/web/test/uk-sw-settlement-191.test.tsx`
- `apps/web/test/__snapshots__/{compare-snapshot-compat,source-page-links,task175-compat}.test.ts.snap`、`packages/engine/test/__snapshots__/bilingual.test.ts.snap`、`packages/game/test/__snapshots__/content-pack-baseline.test.ts.snap`、`docs/review/adviser-packet.md`
- `docs/{SOURCES,contracts,pending-details}.md`、`PROGRESS.md`、`docs/tasks/reports/191-uk-sw-dependants-row-e.md`

## 2. 怎么验证的

- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过，共 12,891 项通过、1 项跳过。首次生产构建发现薪级类型需要从依赖包入口显式导出。修正类型后 `pnpm build` 通过，生成 84 个静态页面，核对英国问卷、结果页和政策页产物存在。逐字节比较受类型修正影响的两个模块编译后的 JavaScript，与全量测试时一致。修正后复跑 lint、typecheck 与 45 项相关测试，均通过。
- GOV.UK 正文、Content API 及 Statement of Changes 集合与现有官方快照交叉核对。SW 14.1–14.5、24.1–24.4、37.1–41A.1 及 CHI 1–4 逐段一致，最近一次相关 Appendix Skilled Worker 更新为 HC 584。将 SRC-017 Tables 3–5 中新录入的 150 项年额逐项与快照比对，一致。
- 子女测试覆盖 `UK-born child can settle without holding dependant permission`、`SW 39.1(b)(i) retains eligibility and its own assumptions`、`a legacy child grant starting after settlement needs birth evidence`、`parent route, birth order and filing in the UK matter`、`child evidence distinguishes no, missing, discretionary and dated answers`、`adult child needs a last child grant within the CHI 1.2 window`。
- 薪资测试覆盖 `uses full SW 14.5(c) rate for %s from %s only before the cutoff`、`row E ordinary rates include Tables 2, 2aa, 2a and national pay scales`、`Tables 3, 3a, 4 and 5 select the published rate and its own working basis`、`an unknown pre-cutoff transition is material only if applicable rates disagree`、`row E prorates going rates for all hours and caps general pay separately`、`SW 14.5(a) adds only confirmed eligible allowances before the cutoff`、`row E rejects stale evidence and leaves the ordinary salary rows unchanged`。
- 问卷测试覆盖 `task 191 reopens dated UK-born child evidence and ignores it outside its branch`、`task 191 shares row E confirmations with their original dates across the cutoff`、`task 191 filters national pay inputs by the active pay table and honours explicit no`、`task 191 rejects malformed enums and accepts legacy UK links with absent evidence`。原 A–D 薪资状态与原 b(i) 结论由直接断言及既有基线交叉检查。
- `pnpm baselines:update` 与 `pnpm --filter @uk-immigration/engine exec vitest run --maxWorkers=4 --update=all test/golden.test.ts` 已完成。逐项回读差异，现有 golden 结论 JSON 无变化。英国工签薪资说明、英国来源链接及游戏评估指纹是本次基线差异。
- `node scripts/check-sensitive.mjs --all` 与同规则的未跟踪文件检查通过，`git diff --check` 通过。两份新快照的 SHA-256 均与登记值一致。

## 3. 没做或没验证的

- 浏览器视觉验收和端口 4582 的 e2e 由统筹执行。问卷显隐及链接回读已通过自动测试覆盖。
- 暂存、commit、push 由统筹处理。来源快照在 `<scratchpad>`，登记了 URL 和 SHA-256，待移入只读参考库对应位置。
  - `2026-12-03-uk-dependent-family-members-in-work-routes.html`（SRC-790）
  - `2026-12-03-uk-appendix-skilled-worker-content-api.json`（SRC-791）

## 4. 发现与建议

- 同日出生与定居的真实先后、严重且令人信服理由的审理结论、过期许可的个案例外仍需核实（PD-625）。Row E 使用担保方确认的可计薪资和支付周期证据，出现影响结果的缺项时提示重新核对（PD-626）。Earned Settlement 子女定居的未定口径继续见 PD-063。
