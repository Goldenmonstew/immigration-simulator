# 任务 188 · 分享备份回滚与对比快照上限

## 1. 做了什么

- **建议的 commit `Fix: 保留英国分享提交前的备份直到草稿写入成功（任务 188）`**

  文件为 `apps/web/lib/storage.ts`、`apps/web/test/share-backup.test.tsx` 的英国分享用例及配额模拟辅助、`PROGRESS.md` 第 2720 项。

  任务 184 第二轮审核的备份条目定位到原 `apps/web/lib/storage.ts:424`。先保存较大的旧备份，再提交以较小草稿为备份的分享。模拟另一标签页增删情景并占满剩余配额后，主线写入新主草稿失败，原备份也未恢复。现在临时备份与旧备份并存，情景列表继续显示既有备份。主草稿写入成功后以较短的正式标识替换临时标识，并移除旧备份。失败时仅移除临时备份。两条路径都缩减存储，从收尾时读取的列表保留已完成的其他标签页增删。

  测试 `UK share preserves concurrent scenario edits (larger new backup: $larger, draft write fails: $failDraft)` 覆盖新备份较大和较小两种情形，交叉模拟主草稿成功和失败，并在收尾前用尽配额。另复跑 `UK share rollback keeps another tab’s new scenario (previous backup: %s)` 和 `editing a UK share keeps the latest local draft until explicit submission (%s)`。与主线的有意差异是备份暂存方式和失败后的保留结果。 [任务 184 报告](184-uk-rare-limits.md)

- **建议的 commit `Fix: 续期旧对比快照并及时回收至上限（任务 188）`**

  文件为 `apps/web/lib/whatif.ts`、`apps/web/test/share-backup.test.tsx` 的对比快照用例、`apps/web/test/compare-snapshot-compat.test.ts`、`PROGRESS.md` 第 2721 项和本报告。

  任务 184 第二轮审核的快照条目定位到原 `apps/web/lib/whatif.ts:164,224`。六份无时间戳旧快照加一份新快照时，主线在空间充足的情况下留下七份。旧快照按原对象格式添加时间戳会增大记录，满配额时依赖可能被新标签页错过的广播。现在旧快照首次续期时用三元素数组保留链接编码、完整草稿和时间戳。这次写入缩小记录，新标签页同步读取到续期时间。当次保存即可回收未续期的多余旧快照。配额不足时仍可回收旧快照并重试完整写入。

  测试 `a fresh tab caps legacy snapshots and keeps the oldest one read at full quota (writer at quota: %s)` 用两个独立模块实例覆盖读端满配额、写端配额充足和不足，以及新旧完整草稿回读。另复跑 `a fresh tab saves a full snapshot when only legacy snapshots are reclaimable (quota rejection: %s)` 和 `another tab can write at quota when it opens %s the failed legacy snapshot renewal`。十二国既有快照兼容测试逐项断言同一条旧链接在续期前后读出相同的数据。相较主线，变化仅发生在浏览器中的快照续期格式和回收时机。 [任务 184 报告](184-uk-rare-limits.md)

  两项均为本机存储改动。原文定位采用任务 184 的审核记录和代码，适用的政策条文、问卷字段及参数沿用主线，SRC 与 PD 编号段未使用。

## 2. 怎么验证的

- 在与 `origin/main` 一致的 `b58f4067` 上运行新增定向用例。四项失败复现了备份丢失、充足配额下超限以及新快照在满配额时无法完整保存。修复后定向验证通过。
- 在 `<scratchpad>` 独立导出 `origin/main`，生成十二国 28 组草稿和分享输入，对比直接输入、本机草稿、`#s=`、`#draft=`、旧快照读取及再次读取、旧备份载入。392 次双语入口比对的页面状态和适用的完整评估逐项一致。另回读主线生成的十二国游戏存档和结局链接，24 次双语比对一致。持久回归使用既有基线和直接断言。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过，12,779 项测试通过，1 项既有引擎测试跳过。
- `VITEST_MAX_WORKERS=4 pnpm baselines:update` 通过，十二国评估、来源链接、旧档与游戏基线均无改动。所有国家沿用 `source-page-links.test.ts` 的原有指纹。
- `pnpm --filter web build` 通过，生成 84 个静态页面。确认英国问卷、结果及对比，以及美国对比的 HTML 产物存在。
- `git diff --check`、Prettier 和敏感信息扫描通过，任务报告单独扫描。

## 3. 没做或没验证的

- 浏览器和 e2e 由统筹在端口 4572 执行。Git 暂存、提交和推送由统筹处理。

## 4. 发现与建议

- 分享备份暂存需要同时容纳两份备份。空间不足时，提交会在主草稿写入前停止，原草稿和原备份保留。情景增删若发生在收尾重新读取与写回之间，仍受 `localStorage` 缺少跨标签事务的限制。
- 六份旧快照中有可回收项时，超限只存在于同一次同步调用写入、清理之间，新标签页没有额外等待。若超过六份的快照都还受现有十分钟续期保护，保留原有行为，等保护期结束后的下一次保存再收敛。
- 本次版本同时读取旧对象和续期后的数组。仍运行旧版脚本的标签页读取已改写的本机快照时，可能暂时只看到链接内的答项，刷新到本次版本可读取完整快照。仅在浏览器拒绝缩减写入等存储不可用的情况下，续期才继续依赖失败广播。

## 审核修正（review188-1）

### 1. 做了什么

**建议的 commit `Fix: 保留对比快照兼容性并补齐分享备份恢复（review188-1）`**

文件为 `apps/web/lib/comparison-storage.ts`、`apps/web/lib/whatif.ts`、`apps/web/lib/storage.ts`、`apps/web/test/compare-snapshot-compat.test.ts`、`apps/web/test/share-backup.test.tsx`、`PROGRESS.md` 第 2722 至 2723 项，以及本报告。

- 旧快照续期写回 `{ encoded, draft, savedAt }`。配额不足时先腾出可回收快照的空间，再写入旧版脚本可完整读取的记录。此前分支已写成数组的快照也能读，并在续期时转回对象。
- 分享编辑在空间允许时让新旧备份并存。暂存或主草稿写入遇到配额限制时，先回收可回收的对比快照，仍放不下则沿用主线的原地替换和失败回滚。仍在续期保护期内的快照和其他已存情景保留。
- 保存新对比快照时每回收一份就重试，直到完整草稿写入，或可回收项用尽后返回链接中的答项。
- 临时备份在写主草稿前记录目标指纹。若浏览器拒绝收尾，恢复存储后的下一次情景读取或分享提交会核对落盘内容，提升已提交的备份，或移除未提交的临时记录。

本轮改动限于本机存储，政策条文和问卷答项沿用主线。

### 2. 怎么验证的

- 在修正前的 `d2a14549` 上复现四项风险，共有 11 个新回归案例按预期失败。修正后，`UK share fits at quota` 覆盖并存、回收、暂存和主草稿两阶段的回退，`UK share recovers a refused cleanup` 交叉覆盖主草稿写入成功或失败，以及重读或再次提交。`comparison reclaims` 覆盖连续回收两份、三份，另测回收用尽时的链接回退、显示中的快照和双标签页续期保护。
- 用 `origin/main`（`b58f4067`）生成无时间戳的旧快照和链接，以本次代码在满配额下续期，再交回主线旧脚本。原链接仍完整回读隐藏年度收入。十二国 28 组旧输入的 392 次双语问卷入口对照、24 次游戏存档和结局链接对照均一致。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过。12,790 项测试通过，1 项既有引擎测试跳过。
- `pnpm --filter web build` 生成 84 个静态页面，英国问卷、结果、对比及美国对比的 HTML 产物已核对。Prettier、`git diff --check` 和本次新增内容的敏感信息扫描通过。

### 3. 没做或没验证的

浏览器和 e2e 由统筹执行，Git 暂存、提交和推送由统筹处理。

### 4. 发现与建议

原地替换回退沿用主线的回滚机制。若另一标签页恰在替换释放空间后占满配额，失败回滚仍受 `localStorage` 跨键写入限制。

## 审核修正（review188-2）

### 1. 做了什么

**建议的 commit `Fix: 用提交标记恢复分享备份并保留对比快照（review188-2）`**

文件为 `apps/web/lib/storage.ts`、`apps/web/lib/comparison-storage.ts`、`apps/web/test/share-backup.test.tsx`、`PROGRESS.md` 第 2724 至 2725 项，以及本报告。

- 主草稿在同一次 `setItem` 写入暂存备份的标记，即使答项内容相同也写入。仅匹配标记的暂存备份可提升为正式备份。无标记的暂存记录满十分钟才可回收。收尾被拒绝后，普通草稿保存先尝试恢复已提交的备份，若收尾仍被拒绝就沿用标记保存本次编辑。
- 分享提交在空间允许时暂存新备份。暂存或带标记的主草稿遇到配额限制，就沿用主线的原地替换和失败回滚，对比快照由对比功能自行管理。
- 对比快照只读写已发布、旧版脚本可读的对象格式。本轮改动限于本机存储。

### 2. 怎么验证的

- 旧实现中有 12 个回归案例按预期失败。表驱动测试覆盖另一标签页在写入前读取情景、收尾被拒后从另一标签页编辑、无标记暂存过期、配额回退成功和失败，以及其他国家快照的逐字节保留。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过，12,796 项测试通过，1 项既有引擎测试跳过。Student 资金测试覆盖显隐与分享过滤、缺答与明确填零、改期后回读及证据不足时的 `UNKNOWN`。SRC-051 ST 12.7 与 SRC-715 FIN 1.1–1.3 的归档 SHA-256 与现有登记相符。
- 在 `<scratchpad>` 独立导出 `origin/main`（`bcc359b2`），用十二国 28 组旧输入和主线生成的草稿及链接完成 504 次双语问卷入口对照，另做 24 次双语游戏存档和结局链接对照，输出逐项一致。将主线旧对象交由新版在满配额时续期，再用主线脚本回读，隐藏年度收入完整保留。
- `pnpm --filter web build` 通过，Next 完成 84 项静态生成，英国问卷、结果和对比以及美国对比的 HTML 产物已核对。Prettier、`git diff --check` 和敏感信息检查通过。

### 3. 没做或没验证的

浏览器、e2e、Git 暂存、提交和推送由统筹执行。

### 4. 发现与建议

原地替换后若主草稿写入失败，另一标签页可在回滚前占满刚释放的空间，导致旧备份无法写回。这与主线相同，属于 `localStorage` 缺少跨键事务的固有限制。

## 审核修正（review188-3）

### 1. 做了什么

**建议的 commit `Fix: 剥离分享草稿中的本机提交标记（review188-3）`**

文件为 `apps/web/lib/share.ts`、`apps/web/lib/whatif.ts`、`apps/web/test/compare-snapshot-compat.test.ts`、`PROGRESS.md` 第 2726 项，以及本报告。

打开 `#s=`、`#draft=` 或对比快照时，在国家草稿解码前移除 `beforeShareCommit`。恢复旧分享编辑记录时也执行同样的清理。接收方保存的是问卷答项，同名暂存备份继续留待本机提交或过期。改动仅涉及分享草稿解码。

### 2. 怎么验证的

- 对照 `origin/main`（`01107863`）的十二国旧草稿、旧链接和冻结输出。给同一输入加上标记后，十二国中英文评估和对比结果一致，保存的本机草稿没有该字段，同名暂存备份保持原样。另验证英国早期无封套链接和旧分享编辑记录。
- `pnpm --filter web exec vitest run --maxWorkers=4 test/compare-snapshot-compat.test.ts test/share.test.ts test/australia.test.tsx test/share-backup.test.tsx` 通过，190 项测试通过。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test` 通过，12,809 项测试通过，1 项既有引擎测试跳过。
- `pnpm --filter web build` 通过，生成 84 个静态页面，已核对英国、澳大利亚和美国的问卷、结果及对比 HTML。`git diff --check` 和新增行的敏感信息检查通过。

### 3. 没做或没验证的

浏览器、e2e、Git 暂存、提交和推送由统筹执行。

### 4. 发现与建议

#### 已知取舍

- 满配额时，续期在用快照可回收最久未用且已过宽限期的冷快照。缓存按最近使用情况保留快照，兼容已发布的旧对象格式，并避免新标签页因宽限而持续超限。
- 数组格式仅出现在本分支未发布的中间提交，线上从未写入过该格式。读到数组时，按通用的无效快照处理，回退到链接中的答项。
