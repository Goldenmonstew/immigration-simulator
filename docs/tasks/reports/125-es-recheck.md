# 任务 125：西班牙完整版页面——Codex 补做复查的修正（recheck-82）

实现者：Claude Opus 5.5（Claude Code 子 agent）。来源：Codex gpt-6.2-sol 对 PR #82（任务 97）的补做复查。

## 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| 1400 | `Fix: U 路径普通取得也合并简表与详细出境记录（recheck-82 问题 1）` | **问题 1。** 原来 `withRecordedTravel` 只在选了提前取得事由（`earlyBasis`）时合并三份出境记录；普通 U 路径直接用 U 详细表 `freeMovement.trips` 整表替代简表 `trips`，详细表只补一部分行程时，其余行程被漏掉。现在不论是否有提前事由都按起止日期合并简表、长居详细出境表（`residence.tripDetails`）与 U 详细表，同一趟行程保留 U 表填的事由；没在 U 表确认事由的行程按"事由未确认"处理，结果为 `UNKNOWN`。依据：SRC-327 art. 10.1（五年内所有离境计入连续居留判断）、SRC-330 art. 16.3。回归：engine `ordinary U keeps simple-list trips that the detailed U list leaves out`（简表两趟、U 表只补第二趟，结果 `UNKNOWN`；两趟都标普通出境时为 `FUTURE / 2028-10-01`）；web `a partial U trip list keeps the earlier simple-list trip on the result page and share link`（本机结果页与分享回读的状态、日期一致）。两条测试在改代码前均失败（`MET`）。 |
| 1401 | `Fix: 长居问卷刑事记录证明改为原籍国或居住国（recheck-82 问题 2）` | **问题 2。** 国内及欧盟长居问卷 `es.field.criminalCertificatesWhereRequired` 中英文由"原籍国**及**过去 5 年居住国"改为"如机关要求，原籍国**或**过去 5 年居住国"的证明。依据：SRC-083 art. 177.3.f、art. 184.3.e（"del país de origen o del país o países en que haya residido durante los últimos cinco años"），Hoja 49、Hoja 50 文件清单同为"o"。引擎 `ES-L12-CERT`／`ES-E08-CERT` 的条件说明本来就写"原籍或申请前 5 年居住国"，与改后的问卷一致，未改引擎。回归：web `the L/E criminal certificate question asks for origin or residence countries`（改前失败）。 |
| 1402 | `Fix: 西班牙旧表单迁移先按版本 1 结构校验原始字段（recheck-82 风险 1）` | **风险 1。** 旧版单页表单（无 `version`）迁移时原来会丢掉非字符串的 `to`、把非布尔的 `study` 强转为 `false`、丢掉无效的结婚日期。现在原样带入 `from`、`to`（空串视为未填）、`study`（缺省为 `false`，与旧表单默认一致）、出境日期与结婚日期，交给版本 1 已有的分步结构校验（`checkStep`），异常值直接拒绝回读，分享链接不运行引擎。正常旧表单的迁移结果不变。回归：web `legacy Spanish forms with malformed permit fields are not migrated`（`to: 123`、`study: "true"`、无效日期、无效结婚日期；直接解码与分享结果页都不出结果；改前失败）。 |
| 1403 | `Fix: 本机西班牙草稿回读先做完整结构校验（recheck-82 风险 2）` | **风险 2。** 把 `decodeSpainDraft` 里的顶层结构校验抽成 `spainStructure`，本机草稿回读 `restoreStoredSpainDraft` 先过同一校验；结构不合法（如 `targets: ["L","X"]`）按未答处理，回到空白问卷，结果页显示"请先完成问卷"，不进入引擎。字段级错误仍由原有的分步校验处理（已完成标记撤回、提示修正）。回归：web `a stored Spanish result draft with an unknown target is not assessed`（本机存储与直接传入草稿两条入口；改前抛 `TypeError`）。 |
| 1404 | `Docs: 任务 125 报告（recheck-82）` | 本报告。 |

**共用文件：** 没有改 `apps/web/lib/storage.ts`、`apps/web/lib/page-result.ts`、`apps/web/lib/share.ts` 或其他各国共用文件。两条风险都在西班牙模块自己的钩子里修（`decodeDraft` 与 `restoreStoredDraft`，均在 `apps/web/lib/spain-draft.ts`），其他国家行为不变。

## 2. 怎么验证的

- 每个问题先写回归测试并确认在改代码前失败，改后通过（见上表）。问题 1 的 web 测试另外把 engine 改动临时还原确认失败，再恢复。
- engine 西班牙相关 7 个测试文件 152 项通过；web 西班牙相关 4 个测试文件 46 项通过。
- 完整验收：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build`。lint、typecheck 通过；engine 6,132 项通过（1 项默认跳过），policy-data 23 项、error-report 3 项通过；game 1,410 项中 1,409 项通过，`balance.test.ts > skilled-worker: 20 seeds, fast-forward` 超时（本机负载均值约 315，单测跑了 191 秒；本任务未改 game 包），单独重跑该文件 13 项全部通过。门禁在 game 处停下，之后补跑 `pnpm --filter web test`（54 个文件 1,159 项通过）与 `pnpm build`（71 个静态页面），退出码 0。
- e2e：确认 4495 端口空闲后跑 `cd apps/e2e && E2E_PORT=4495 npx playwright test tests/spain.spec.ts --project=desktop --reporter=line`，2 项通过，退出码 0；跑完删除 `apps/e2e/test-results`，端口已释放。

## 3. 没做或没验证的

- 没有新增来源快照；问题 2 用的 SRC-083 与 Hoja 49/50 都已在 `policy-sources/` 归档。
- 本机草稿结构不合法时直接回到空白问卷，没有尝试保留其中仍有效的部分答案（属于篡改或损坏的存储，按 brief"按未答处理"）。
- 共用层（`storage.ts` 读出后、`page-result.ts` 运行引擎前）没有加统一的结构校验；德国、加拿大、新西兰复查里的同类问题留给之后的共用任务。

## 4. 发现与建议（范围外，未实现）

- **引擎行为变化（供西班牙游戏分支 107 合并时核对）：** 只影响 `ES-U` 路径。凡是简表 `trips` 或长居 `residence.tripDetails` 有、U 表 `freeMovement.trips` 没列的行程，现在在普通取得（无 `earlyBasis`）时也计入，受影响的条件为 `ES-U04`（含 `ES-U04-retention` 的取得后离境）以及由它决定的路径状态与 `earliestDate`。原来 U 表为空数组或未填、简表有行程时，结果也可能从 `MET` 变为 `UNKNOWN`／`FUTURE`。有提前取得事由时原本已合并，行为不变。
- **共用任务的建议起点：** 西班牙的做法是国家模块的 `restoreStoredDraft` 先跑与分享解码相同的结构校验（`spainStructure`），失败返回空白草稿。共用层可以要求每个模块提供同一校验函数，`draftStorage` 读出后与 `readPageResult` 运行前统一调用，避免各国各修一次。
- `ES-L12-CERT` 的结果页标题"国内长居五年居住国刑事记录证明"只提居住国，没提原籍国，可在之后文案整理时改为"原籍国或五年居住国"。

## 审核修正（review125-1）

### 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| 1405 | `Fix: U 路径已确认的超限出境不因未确认行程退回 UNKNOWN（review125-1 问题 2）` | **问题 2。** `tripsMet` 原来只在没有未确认行程时才判断确定超限。现在先用已确认事由的出境天数判断：只要已确认的出境在同一年内已超过上限，就是 `NOT_MET`，未确认的行程推翻不了；只有结论取决于未确认行程时才是 `UNKNOWN`。依据 SRC-327 art. 10.1、SRC-330 art. 16.3，没有新增数字。回归：engine `confirmed ordinary trips already over the yearly limit stay NOT_MET beside an unconfirmed trip (review125-1)`；web `confirmed ordinary trips over the limit stay NOT_MET beside an unconfirmed short trip (review125-1)`，覆盖本机存储、直接传草稿、分享三个入口。 |
| 1406 | `Fix: 西班牙旧表单异常值拒收，缺失区块的草稿各入口一致（review125-1 风险）` | **风险 1。** 旧许可只在 `study` 缺省时补 `false`，`null` 等异常值原样交给结构校验拒收；`marriedOn` 为空串时改用 `marriedToSpaniard`。**风险 2。** `restoreStoredSpainDraft` 改用 `spainStructure` 补齐区块后的草稿，缺失 `freeMovement` 等区块的 v1 草稿在三个入口结果一致、不抛错。回归：`legacy forms reject null study and keep a valid marriage date behind a blank one (review125-1)`、`a draft missing a section reads back the same from every entry and does not throw (review125-1)`。 |
| 1407 | `Fix: 长居刑事记录证明旧答案"否"回到未答（review125-1 问题 1）` | **问题 1。** 这道题换成新字段 `residence.criminalCertificateOriginOrResidence`（SRC-083 arts. 177.3.f、184.3.e）。旧字段 `criminalCertificatesWhereRequired` 读回时，"是"迁到新字段，"否"、`null` 等丢弃为未答并删除旧字段，`ES-L12-CERT`／`ES-E08-CERT` 为 `UNKNOWN`，提示重新确认。迁移放在 `spainStructure` 里，本机草稿与分享解码共用。引擎先读新字段，仍接受旧字段，供游戏等直接调用方使用。对比页 `conduct` 旋钮与 e2e 题号同步改名。回归：`an old criminal certificate answer of "no" reads back unanswered; "yes" is kept (review125-1)`，覆盖本机草稿与旧分享链接。 |
| 1408 | `Docs: 任务 125 报告加审核修正（review125-1）` | 本节。 |

共用文件仍未改动（`storage.ts`、`page-result.ts`、`share.ts` 无差异）。

### 2. 怎么验证的

- 新增的 5 条回归在改代码前都失败（问题 2 为 `UNKNOWN`；问题 1 读回仍带旧字段且为 `NOT_MET`；风险 1 被迁成有效答案；风险 2 各入口不一致）。问题 2 的 web 测试另外把引擎改动临时还原，确认会失败后再恢复。改后全部通过。
- engine 西班牙相关测试 298 项、web 西班牙相关 5 个文件 51 项通过；`pnpm lint`、`pnpm typecheck` 退出码 0。按协调说明，没有重跑完整验收与 e2e（e2e 只改了题号，留给 CI）。

### 3. 没做或没验证的

- 审核建议里 `ES-U04-retention` 取得后恰好离境两年的边界回归没有加，不在这次要修的范围内。
- e2e 只同步了题号，本机没有重跑。

### 4. 发现与建议（范围外，未实现）

- 西班牙游戏分支 107 如果直接调用引擎并写旧字段 `criminalCertificatesWhereRequired`，行为不变；如果沿用网页问卷的字段定义，需要同步新字段名。
- 问题 2 的修法也影响有提前取得事由的 U 路径：已确认的超限现在同样不会因未确认行程而退回 `UNKNOWN`。这只把原来的 `UNKNOWN` 改成 `NOT_MET`，不会出现新的 `MET`。

## 合入西班牙游戏后的对齐

### 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| — | `Merge: 合入 main（四国生活模拟游戏与来源快照移出，#107）` | 合入 main（含西班牙游戏任务 107，`policy-sources/` 移出公开仓库），没有冲突。 |
| 1409 | `Fix: 西班牙游戏角色改用新的刑事记录证明字段（recheck-82）` | 两个游戏角色（厨师、出口商）的长居问卷答案原来还写旧字段 `criminalCertificatesWhereRequired`。结局链接经结果页回读时，旧字段被丢弃为未答，与游戏内评估不一致。现在改用 `criminalCertificateOriginOrResidence`。两个角色只走 N、L 路径，没有 `freeMovement`，不受 U 路径出境合并口径影响。回归为已有的 `the ending link opens the same cook／exporter timeline on the Spain result page`：改前 2 项失败，改后通过。 |
| 1410 | `Docs: 任务 125 报告加合入游戏后的对齐` | 本节。 |

### 2. 怎么验证的

- `spain-game.test.tsx`、其余西班牙页面测试共 67 项通过，`es-pack.test.ts` 24 项通过。
- 完整验收 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build` 退出码 0：engine 6,136 项（1 项默认跳过）、game 1,507 项、web 1,271 项、policy-data 23 项、error-report 3 项通过，这次英国平衡测试没有超时。
- e2e：确认 4495 端口空闲后跑 `tests/spain.spec.ts tests/spain-game.spec.ts --project=desktop`，7 项通过；跑完删除 `apps/e2e/test-results`，端口已释放。

### 3. 没做或没验证的

- 无。

### 4. 发现与建议（范围外，未实现）

- 游戏角色直接构造问卷草稿，问卷字段一改名就要同步。可以考虑加一个单测：游戏角色的草稿经 `decodeSpainDraft` 往返后保持不变，提前发现字段漂移。
