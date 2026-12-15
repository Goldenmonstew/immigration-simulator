# 任务 233 报告：11 国游戏包内容契约测试

分支 `fable/233-game-pack-contract`（从 main `2911a6c3` 建），对应测试体检 audit-web P1-1，PROGRESS 第 3890–3892 条。没有发现内容错误，所以没有修正内容的提交，也没有改任何游戏包、引擎或网页代码。第 1 轮审核后，按统筹要求把原第 4 节第 1、2 条补进本任务（第三个提交）。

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

### `1cb93e62` Docs：任务 233 报告（PROGRESS 3891）

- 本报告。

### 本提交 Test：契约补全开场、系统事件与心动事件，加说话人、NPC 频道与条件 id 检查（第 1 轮审核，PROGRESS 3892）

- 依据：统筹第 1 轮审核。按用户"能修的风险都修"，把原第 4 节第 1、2 条补进本任务。代码只改了 `pack-contract.test.ts`，另同步本报告与 PROGRESS。
- 事件清单补全。每个角色在原有的 `pack.events` 与角色事件之外，再加三组：
  - `systemEvents`；
  - 开场 `opening`；
  - 心动事件 `heartEvents`：11 国里只有马来西亚有，共 4 个。照 `pool` 的写法，只取本角色能见到的居民，即没有 `characters` 的共用居民与本角色家人。
  - 这三组在新存档上直接 `resolve` 都不抛错，不需要另造状态。
- id 契约补全：
  - 事件 `when` 里的 `{ npc }` 在本包 `npcs` 里，`{ item }` 在本包 `items` 里。现有内容只有 1 处 `{ npc }`（葡萄牙 `pt-swallow-gift`），没有 `{ item }`；后一条防的是以后新写的内容。
  - `channel: 'npc:…'` 里的 id 在本包 `npcs` 里。
  - `speaker` 按代码实际允许的范围核对，要求在本角色能见到的居民里。依据如下：
    - 网页对话框（`apps/web/app/game-shell/life-overlays.tsx` 的 `Dialogue`）先在 `game.npcs` 里找这个人，再调用 `game.npcAt(state, npc)`。
    - `npcAt` 经 `npcOf` 只认 `townsfolk(state)`，即共用居民与本角色家人，其余一律抛出 `Unknown townsperson`（`packages/game/src/game.ts`）。
    - 这 11 个包都没有 `npcAvailable`，所以居民名单不随状态变化；代码里也没有 NPC 以外的固定说话人。
    - 临时测试核过：葡萄牙 worker 的新存档上 `npcAt(…, 'miguel')` 抛出 `Unknown townsperson: miguel`，partner 的新存档上不抛。
  - 心动事件的 `heart.npc` 先对整包 `npcs` 核对一次。原因：按居民过滤时，拼错的心动 NPC 会让这一幕从每个角色的事件池里消失，测试也随之跳过它（见第 2 节反证 4b）。
- 覆盖面：
  - 去重后 380 个事件、657 个选项，其中不是第一个的选项 277 个。
  - 公共事件与系统事件对两个角色各跑一次，实际共 608 次事件检查、1,042 次 `resolve`。
  - 按角色展开计数：说话人 42 次、NPC 频道 42 次、`when` 的属性 14 次、NPC 2 次。
- 内容错误：仍然没有发现。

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

### 第 1 轮审核后的验证

- 只跑这一个文件（`--maxWorkers=2`）：12 个用例通过。
- 覆盖核对：用临时副本计数（已删除），得到第 1 节的数字。
- 反证：每类新检查各改坏一次，跑这个文件，确认失败后用 `git restore` 复原。失败的都只有对应国家的那一个用例。

| # | 临时改动 | 结果 |
| --- | --- | --- |
| 1 | 开场：`pt/characters.ts:451`，worker 开场第二个选项 `study` 的 `key: 'portuguese'` 改为 `'portugese'` | `worker opening-worker study: expected [ 'money', 'mood', 'health', …(2) ] to include 'portugese'` |
| 2 | 系统事件：`jp/events.ts:553`，`system-debt` 第二个选项 `cheap` 的 `key: 'mood'` 改为 `'mod'` | `engineer system-debt cheap: expected [ 'money', 'mood', 'health', …(2) ] to include 'mod'` |
| 3 | 心动事件：`my/events.ts:437`，`heart-farid-2` 选项标签的英文改为空 | `ep heart-farid-2: expected [ { zhCN: '谢谢你，法里德', en: '' } ] to deeply equal []` |
| 4a | 心动 NPC：`my/events.ts:425` 的 `heart: { npc: 'farid' }` 改为 `'fared'` | `heart-farid-2: expected [ 'lim', 'selvam', 'kamala', …(5) ] to include 'fared'` |
| 4b | 同 4a，并临时删去测试里核对 `heart.npc` 的两行 | 12 个用例全部通过：这一幕被过滤掉，测试看不到它。可见这条检查是必要的 |
| 5 | `when` 的 NPC：`pt/events.ts:386` 的 `{ npc: 'fatima', heartsMin: 2 }` 改为 `'fatma'` | `worker pt-swallow-gift: expected [ 'fatima', 'joaquim', 'ines', …(6) ] to include 'fatma'` |
| 6a | `when` 的物品：同一行临时加 `{ item: 'sardinhas' }` | `worker pt-swallow-gift: expected [ 'turnip', 'seed-turnip', …(31) ] to include 'sardinhas'` |
| 6b | 对照：改加本包物品 `{ item: 'sardinha' }` | 12 个用例全部通过 |
| 7 | 说话人：`pt/events.ts:352`，`pt-consoada` 的 `speaker: 'fatima'` 改为 `'fatma'` | `worker pt-consoada: expected [ 'fatima', 'joaquim', 'ines', …(5) ] to include 'fatma'` |
| 8 | 说话人是另一角色的家人：同一行改为 partner 的丈夫 `'miguel'` | `worker pt-consoada: expected [ 'fatima', 'joaquim', 'ines', …(5) ] to include 'miguel'`。worker 的居民名单里没有 miguel，与 `npcAt` 的行为一致 |
| 9 | NPC 频道：`au/events.ts:423`，`au-doug-parcel` 的 `channel: 'npc:doug'` 改为 `'npc:dug'` | `nurse au-doug-parcel: expected [ 'bev', 'gazza', 'leilani', …(5) ] to include 'dug'` |

- 复原后 `git status` 只剩测试文件的本次改动；测试文件与改动前留存的副本逐字节相同。
- game 包的 `lint`（`eslint .`）与 `typecheck`（`tsc --noEmit`）通过；测试文件 `prettier --check` 通过。
- 用时：这时本机负载很高（load average 140–160，几位实现者同时在跑）。
  - 新文件整份 5.9–7.9 秒。同一时段交替运行提交前的版本，为 4.4–5.2 秒，新文件约为原来的 1.5 倍，仍在目标"十几秒以内"。
  - 单个包最慢的是 jp（第一个用例，含首次加载），其次 gr。
  - 负载低时原版本约 2.3 秒；新版本没能在低负载下测到。
- 按统筹安排，这次只改了测试文件，没有重跑全量门禁，由 CI 跑全部。

## 3. 没做或没验证的

- 第一个提交时，开场（44 个选项）、系统事件（74 个）与马来西亚心动事件（4 个）不在 brief 范围；第 1 轮审核后已纳入，见第 1 节。`datedEvents`、`letters`、`extraEvents` 只有英国用，11 国都没有，所以没有加。
- 第 1 轮审核的改动只跑了这个测试文件与 game 包的 lint、typecheck，没有重跑全量门禁（统筹安排，由 CI 跑全部）。
- 没有跑 `pnpm baselines:update`：本任务只改测试文件，没改内容、引擎或网页，不影响评估输出与快照；第一次门禁里的游戏与网页基线测试照常通过。
- e2e 与浏览器验收没有做：本任务不改页面。

## 4. 发现与建议（范围外，未实现）

1. （已在本任务处理：第 1 轮审核，PROGRESS 3892）开场、系统事件与马来西亚心动事件纳入契约。心动事件照 `pool` 按本角色居民过滤，并先对 `heart.npc` 做整包核对。
2. （已在本任务处理：第 1 轮审核，PROGRESS 3892）补上 `when` 的 `{ npc }`、`{ item }`、`speaker` 与 `channel: 'npc:…'` 的 id 检查。其中 `speaker` 按代码要求核对本角色能见到的居民，比原建议的"本包 NPC"更严。
3. 好感、`when` 的 NPC 与 NPC 频道按整包 `npcs` 核对，说话人按本角色居民核对。区别在于后果：
   - 说话人不是本角色居民时，事件一弹出，对话框就出错。
   - 另外三项指向别的角色的家人时，只是好感记在一个见不到的人身上、条件不成立或事件送不到，不会出错。公共事件也可以有意这样写，例如用 `channel: 'npc:<家人 id>'` 让它只在那个角色家里出现。
   - 现有内容按更严的口径也全部通过。若以后有公共事件用 `eventAvailable` 限定给某个角色，又以该角色的家人为说话人，说话人这条会对另一个角色报错；这时把事件移到该角色自己的事件里即可。
4. 体检 audit-web P3-3 提到的手写国家清单（`packages/game/test/festival-dates.test.ts:16-27` 漏了 ie，`apps/web/test/game-shell-countries.test.tsx:26-35` 只有 9 国）不在本任务，未改。前者可以改用本文件同样的 exports 派生。
5. 事件以外的内容 id 也不在契约里：
   - 动作的效果与 `when`：426 个动作，含 314 个属性效果；
   - NPC 礼物偏好里的 534 个物品引用，以及 NPC 台词与日程的 `when`；
   - 67 个食谱的材料与成品；
   - 64 种种子对应的作物。

   临时核对全部有效（脚本已删除）。要纳入的话，每类加一两行即可。
