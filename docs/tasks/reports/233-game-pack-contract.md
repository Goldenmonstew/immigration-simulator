# 任务 233 报告：11 国游戏包内容契约测试

分支 `fable/233-game-pack-contract`（从 main `2911a6c3` 建），对应测试体检 audit-web P1-1，PROGRESS 第 3890–3891 条。没有发现内容错误，所以没有修正内容的提交，也没有改任何游戏包、引擎或网页代码。

## 1. 做了什么（按 commit 列）

### `171c7d55` Test：11 国游戏包内容契约测试（PROGRESS 3890）

- 新增 `packages/game/test/pack-contract.test.ts`（约 70 行，12 个用例）。
- 包清单：读 `packages/game/package.json` 的 `exports`，取值形如 `./src/packs/<国家>/index.ts` 的条目，得到 jp、nz、ca、au、de、pt、gr、us、my、es、ie 共 11 个包，再按 `<国家>GameContent` 动态导入。
  - 没有手写清单。以后新加的国家只要登记在 exports 里，就会进入测试。
  - 英国的入口是 `.`，不匹配。英国已有 `game.test.ts` 的完整契约，这里不重复。
  - 另有一个用例断言清单含 `ie`，派生规则失效时不会整组空跑。
- 每个包一个用例。先对全部角色 `loadCharacter`，再给每个角色建一次新存档 `newGame(角色, 1)`，然后对 `pack.events` 与 `characterOf(角色).events` 的每个事件、每个选项检查：
  - 标题、正文与各选项标签，中英文去掉空白后都非空；失败时列出空的那几段文本。
  - 事件 `when` 里的 `{ stat }`，以及选项里 `stat` 效果的 `key`，都在该角色新存档的 `stats` 键里。
  - `friendship` 效果的 `npc` 在本包 `npcs` 里（共用居民与各角色家人都算）；`item` 效果的 `item` 在本包 `items` 里。
  - 在 `{ ...新存档, pendingEvent: 事件 id }` 上 `resolve(选项 id)` 不抛错。
  - 结果的每项属性都是有限数，金钱以外都在 0–100。
  - 结果经 JSON 往返后与原值相等。
  - 失败信息带角色、事件与选项 id，例如 `worker pt-recycling help: expected [ 'fatima', … ] to include 'fatma'`。
- 用时：
  - 每个角色只建一次新存档，引擎评估在这里跑。
  - `resolve` 只在效果改了时间线时重算引擎（这 11 个包都没有 `afterEffects`），检查本身不另算引擎。
  - 本机整个文件 2–4 秒（视机器负载）；单个包 0.03–0.6 秒，最慢的 jp 是第一个用例，含首次加载。
- 覆盖面：
  - 去重后 302 个事件、535 个选项，其中不是第一个的选项 233 个；含 634 个属性效果、142 个好感效果。
  - 公共事件对两个角色各跑一次，实际共 474 次事件检查、842 次 `resolve`。
- 内容错误：没有发现。11 个包在这些检查下全部通过，与体检用静态脚本得到的"现有内容暂时没有这类错误"一致。

### 本提交 Docs：任务 233 报告（PROGRESS 3891）

- 本报告。

## 2. 怎么验证的

- 开发中只跑这一个文件（在 `packages/game` 下运行 `pnpm exec vitest run --maxWorkers=2 --testTimeout=60000 test/pack-contract.test.ts`）：12 个用例通过。
- 覆盖核对：在用例里临时计数（已撤回），确认每个包、每个角色都遍历到全部事件与选项，数字见第 1 节。
- 反证：每次只改一处，跑这个文件，确认失败后用 `git restore` 复原。每次都只有对应国家的那一个用例失败，其余 11 个通过。

| # | 临时改动 | 失败信息 |
| --- | --- | --- |
| 1 | brief 场景一：`pt/events.ts:25` 的 `npc: 'fatima'` 改为 `'fatma'` | `worker pt-recycling help: expected [ 'fatima', 'joaquim', 'ines', …(6) ] to include 'fatma'` |
| 2 | brief 场景二：`pt/events.ts:60`，即 `pt-full-tram` 第二个选项 `squeeze` 的 `key: 'mood'`，改为 `'mod'` | `worker pt-full-tram squeeze: expected [ 'money', 'mood', 'health', …(2) ] to include 'mod'` |
| 3 | 物品：`jp/events.ts:218` 的 `'omamori'` 改为 `'omamore'` | `engineer jp-hatsumode charm: expected [ 'turnip', 'seed-turnip', …(31) ] to include 'omamore'` |
| 4 | 双语：`pt/characters.ts:193` 选项标签的英文改为空 | `worker zx-ciple-group: expected [ { zhCN: '加入小组', en: '' } ] to deeply equal []` |
| 5 | 条件：`pt/characters.ts:189` 的 `{ stat: 'portuguese' }` 改为 `'portugese'` | `worker zx-ciple-group: expected [ 'money', 'mood', 'health', …(2) ] to include 'portugese'` |
| 6 | `resolve` 抛错：`pt/characters.ts:98` 角色事件 `zx-salary-review` 的 id 改成公共事件的 `pt-recycling`（模拟复制事件忘改 id） | `Error: Choice is not available: thanks` |
| 7 | 属性范围：沿用第 2 项的 `'mod'`，同时临时删去测试里核对属性键的那一行 | `worker pt-full-tram squeeze: expected [ [ 'mod', NaN ] ] to deeply equal []` |
| 8 | JSON 往返：在第 7 项基础上再删去范围断言 | `worker pt-full-tram squeeze: expected { version: 3, …(22) } to deeply equal { version: 3, …(22) }`（NaN 经 JSON 变成 null） |

- 第 7、8 项说明：即使键检查漏了，范围检查与 JSON 往返也各自能拦住写错的属性。
- 复原后 `git status` 只剩新测试文件；测试文件与改动前留存的副本逐字节相同。测试最后一次改写涉及双语检查的写法，第 4 项在改写后又做了一次，结果相同。
- `packages/game` 下 `tsc --noEmit` 通过；新文件的 `eslint` 与 `prettier --check` 通过。
- 门禁：经共用锁脚本运行 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && VITEST_MAX_WORKERS=4 pnpm test && pnpm --filter web build`。
  - 退出码 0（包装脚本另记的 `GATE EXIT 0`），跑在与 `171c7d55` 相同的代码上（门禁通过后没有再改代码）。
  - lint、typecheck 全部通过。
  - 测试全部通过：error-report 3、policy-data 86、engine 8,170（跳过 1）、game 1,645（原 1,633 个加本任务 12 个）、web 5,317，`node --test scripts/` 34。
  - web build 通过（96 个静态页）。
  - 门禁期间机器负载很高（load average 约 290，几位实现者同时在跑），game 一段用了约 375 秒，没有测试超时。
  - 第一次门禁启动约一分钟后，我又改了两处写法（一句注释、双语检查的一行），于是停掉那次门禁（锁随之释放），改完重跑。上面是重跑的结果。

## 3. 没做或没验证的

- 范围按 brief 只含 `pack.events` 与各角色的 `events`。以下事件不在契约里，现有各包测试的推进函数也只取第一个选项：
  - 各角色的开场 `opening`：22 个事件、44 个选项，不是第一个的 22 个；
  - 各包 `systemEvents`：52 个事件、74 个选项，不是第一个的 22 个；
  - 马来西亚 `heartEvents`：4 个事件、4 个选项。
- 上面这些事件，我用同样的检查临时跑过一次（脚本临时放在 `packages/game/test` 下，已删除），没有问题。
- 没有跑 `pnpm baselines:update`：本任务只新增一个测试文件，没改内容、引擎或网页，不影响评估输出与快照；门禁里的游戏与网页基线测试照常通过。
- e2e 与浏览器验收没有做：本任务不改页面。

## 4. 发现与建议（范围外，未实现）

1. 要把开场、系统事件与马来西亚心动事件也纳入契约，只需改事件清单那一行，例如加上 `character.opening` 与 `...pack.systemEvents!`。心动事件要按 `pool` 的写法，只取本角色看得到的居民，否则 `resolve` 找不到事件。临时核对全部通过；系统事件里有改时间线的效果要重算引擎，用时会多一些，临时脚本覆盖全部事件组时约 3.7 秒。
2. 同一类 id，体检没有列，契约也没查：事件 `when` 里的 `{ npc }`、`{ item }` 条件，事件的 `speaker`，以及 `channel: 'npc:…'`。临时核对，现有内容都没问题；每项加一行即可。
3. 好感的 NPC 现在按整包 `npcs` 核对。更严的写法是每个角色只认共用居民与本角色家人（与 `pool` 里心动事件的过滤相同），现有内容按这个口径也全部通过。没有采用的原因：公共事件以后若用 `eventAvailable` 限定给某个角色，再给这个角色的家人加好感，更严的写法会误报。
4. 体检 audit-web P3-3 提到的手写国家清单（`packages/game/test/festival-dates.test.ts:16-27` 漏了 ie，`apps/web/test/game-shell-countries.test.tsx:26-35` 只有 9 国）不在本任务，未改。前者可以改用本文件同样的 exports 派生。
