# 任务 141：葡萄牙——改革文件调研查出的规则修正

实现者：Claude Opus 5.5（Claude Code 子 agent）。分支 `fable/141-pt-reform`。

## 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
| --- | --- | --- |
| 1640 | `Docs: 葡萄牙改革文件来源与待定细节（任务 141）` | 登记 SRC-545（Lei 47/2026）、SRC-546（DL 85-B/2025），SRC-123 备注补 Lei 61/2025 修订的 art. 101 定位；登记 PD-440～442。 |
| 1641 | `Feat: 葡萄牙无国籍认定、过期许可凭证与家庭团聚续期参数（任务 141）` | `packages/policy-data` 新增 `statelessProcedureFrom`、`expiredPermitRenewal`、`familyRenewalIntegrationFrom`，均附 SRC 定位；`renewalReceiptDays`（60 天）核对原文后不改。 |
| 1642 | `Feat: 葡萄牙引擎按 Lei 47/2026、DL 85-B/2025、Lei 61/2025 修正规则（任务 141）` | 三项规则改动与单测，见下文逐项。 |
| 1643 | `Feat: 葡萄牙问卷、结果与政策页同步改革规则（任务 141）` | 问卷新题、条件名、政策页来源与参数表、变更记录，旧草稿与分享链接回读测试。 |
| 1644 | `Docs: 任务 141 报告` | 本报告。 |

### 第 1 项：Lei 47/2026 无国籍身份认定程序

- **原文出处**：Lei n.º 47/2026, de 17 de agosto，DR 1.ª série n.º 158/2026，官方 PDF <https://files.diariodarepublica.pt/1s/2026/08/15800/0004000046.pdf>（7 页）。先从同日整期公报 `gratuitos/1s/2026/08/15800.pdf` 的目录找到页码，再取单篇 PDF。议会开放数据（IniciativasXVII）只用来确认公布时间（2026-07-09 最终表决，2026-08-17 送国家印刷局）。
- **与调研摘要的差异**：生效日一致（art. 21：公布后次月第一日，即 2026-09-01）。摘要写 4 年无国籍入籍路径"依赖"这个认定；原文是认定程序法（AIMA 主管，arts. 3–4、13），**没有修改国籍法**。国籍法 art. 6(3)（SRC-120）只写"apátridas"，没有写必须经哪种程序认定。所以本次的口径是：程序施行后以按该程序取得的认定为准，以其他方式取得的认定待确认（PD-440），不判为不满足。
- **规则改动**：`PT-A-STATELESS` 按入籍递交日（未递交按模拟日）判断。早于 2026-09-01 沿用原口径，已获正式认定即满足；2026-09-01 起，依据为"AIMA 按 Lei 47/2026 程序认定"才满足，依据为"其他方式"或没答依据的为 `UNKNOWN`，未获认定的不满足。来源加 SRC-545，待定细节加 PD-440。免费（`A11-FEE` EUR 0）沿用这项结论。
- **测试**：`portugal-full.test.ts` › `A · ordinary, stateless and pending naturalisation` › `from 2026-09-01 the stateless branch needs recognition under the Lei 47/2026 procedure`；原有的 `the stateless branch requires recognition and omits adult and means requirements` 的夹具补上认定依据。

### 第 2 项：Lei 61/2025 修订的家庭团聚续期条件（art. 101）

- **原文出处**：Lei n.º 61/2025，DR 1.ª série n.º 204/2025，官方 PDF <https://files.diariodarepublica.pt/1s/2025/10/20400/0000900017.pdf>。仓库已有的快照 `2025-10-22-pt-lei-61-2025-dr204.pdf` 和重新下载的文件 SHA-256 相同，没有另存。art. 2 修订的 art. 101 在 PDF p5，art. 8（适用于施行后开始的程序）与 art. 9（公布次日施行，即 2025-10-23）在 p9。Lei 62/2026 没改 art. 101。
- **与调研摘要的差异**：摘要写"第 101 条"，指的是 Lei 61/2025 修订后的 Lei 23/2007 art. 101，不是 Lei 61/2025 本身的条号。引擎原来**没有专门的家庭团聚续期条件**：普通续期只能选"其他"目的，按 art. 78(2) 的通用条件评估；ARI 家属续期只核对关系存续与家属证明（`PT-D08`）。两处都没有 art. 101(4) 新加的条件：融入措施（葡语、宪法原则价值培训，未成年人义务教育）、对葡语与宪法价值的认识，以及不计社会救助的生计。另外，融入措施由 decreto regulamentar 规定，没找到已公布的条例（PD-441）。
- **规则改动**：普通续期目的新增"家庭团聚"（`family-reunification`）。续期递交日（未递交按模拟日；ARI 续期按模拟日）在 2025-10-23 及以后时，家庭团聚续期加 `PT-E06-FAMILY`，ARI 家属续期加 `PT-D08-FAMILY`，两项同一口径：问卷问 AIMA 对融入要求的认定（已认可符合，含 n.º 5 人道豁免或原因不可归责；未符合；待认定），并核对"依赖社会救助"。已认可且不依赖救助才满足，未符合或依赖救助不满足，其余 `UNKNOWN`（PD-441）。更早开始的程序不加这一项。
- **测试**：`E · ordinary temporary renewal` › `family reunification renewals started from 2025-10-23 need the art. 101 integration finding`。`D · investment residence` › `renewal preserves stay calculations but still requires continued investment and family eligibility` 补上融入认定与救助答案，并新增待认定为 `UNKNOWN`、投资人本人不加此项的断言。这个用例原来不答融入认定也是满足，现在必须作答，属于本项预期内的行为变化。

### 第 3 项：DL 85-B/2025 续期缴费凭证

- **原文出处**：Decreto-Lei n.º 85-B/2025, de 30 de junho，DR 1.ª série n.º 123/2025 suplemento，官方 PDF <https://files.diariodarepublica.pt/1s/2025/06/12301/0000700008.pdf>（2 页）。先用官方 ELI 地址确认文件存在，再从当日增刊整期 PDF 的目录取到单篇。
- **与调研摘要的差异（重要）**：摘要写"续期缴费收据的有效期为 180 天，引擎一律按 60 天算——改参数"，这与原文不符。DL 85-B/2025 是过渡安排：art. 2(1) 规定有效期在 2020-02-22 至 2025-06-30 之间届满的居留许可接受至 2025-10-15；art. 2(2) 规定此后凭 AIMA 签发的续期缴费凭证接受，自签发起 180 天有效；art. 3 规定 2025-07-01 起施行。它没有修改 Lei 23/2007 art. 78(7)：续期回执"在 60 天内与居留证件效力相同、可续"仍是现行条文（Lei 18/2022 重新公布 p67；Lei 62/2026 art. 4 只废止 art. 78 第 6 款、改第 8 款）。所以 `renewalReceiptDays` 保持 60，另加 `expiredPermitRenewal` 参数。
- **规则改动**：`PT-E01-RECEIPT` 只在续期的卡于 2020-02-22 至 2025-06-30 之间到期、且模拟日在 2025-07-01 及以后时，按 180 天核对，并把问卷的回执签发日当作缴费凭证签发日；这时来源改为 SRC-546，说明里注明 PD-442。其他情形仍按 60 天。填了"回执正式延长至"的照旧以延长日为准。问卷的回执签发日加一条提示。
- **测试**：`E · ordinary temporary renewal` › `permits that ended from 2020-02-22 to 2025-06-30 rely on a 180-day AIMA payment proof (DL 85-B/2025)`。范围内满 180 天、范围外仍 60 天、施行前仍 60 天都有断言；原有的 `a renewal receipt has 60 days of equivalent effect, unless formally extended` 不变并通过。
- **游戏核对**：葡萄牙人生模拟只在续期说明文字里引用 `renewalReceiptDays`（`packages/game/src/packs/pt/town.ts`），引用的是 art. 78(7) 的 60 天，与原文一致。两位角色的卡都在 2025-06-30 之后到期（最早 2025-08-31），游戏开局在 2026 年，DL 85-B 的区间不会出现。游戏只记续期的递交与缴费，不读回执日期（PD-433），所以续期流程不用改。`pt-pack.test.ts` 33 项、`portugal-game.test.tsx` 通过。

### 页面

- 问卷：已获无国籍认定时显示"认定依据"（AIMA 按 Lei 47/2026 程序认定／其他方式）；续期目的加"家庭团聚"；普通续期选"家庭团聚"时，以及 ARI 续期且申请人为家属时，显示"AIMA 对融入要求的认定"；回执签发日加 DL 85-B 提示。提示中的日期由参数替换（`{statelessProcedureFrom}`、`{familyRenewalFrom}`、`{expiredFrom}`、`{expiredUntil}`），文案里不写死日期。
- 结果页：新增条件名 `PT-E06-FAMILY`、`PT-D08-FAMILY`。
- 政策页：规则目录更新 `PT-A-STATELESS`、`PT-E01-RECEIPT` 的来源与待定细节，新增两条家庭团聚续期规则；`expiredPermitRenewal` 参数按字段显示；变更记录加三条（无国籍认定程序、家庭团聚续期融入条件、过期许可改凭缴费凭证）；`apps/web/lib/sources.ts` 补 SRC-545、546 地址。
- 旧草稿与旧分享链接：新问题都是可选的。旧草稿里"已获认定"的答案含义不变，只是"认定依据"未答，2026-09-01 起该项为 `UNKNOWN`、此前仍满足；旧的续期目的"其他"照旧读回，不加新的一项；隐藏的认定依据、融入认定不评估、不分享。测试：`portugal.test.tsx` › `earlier drafts read back with the stateless basis and family renewal questions unanswered`。
- 游戏的结局链接草稿：新题只在已获认定或特定续期目的下显示，两位角色都不触发（打工人 `statelessRecognized: false`，路线不是无国籍；游戏不走续期或 ARI 目标），所以 `packages/game/src/packs/pt/` 与 `apps/web/app/portugal/game/` 无需改动。现有的"游戏草稿与结果页回读一致"测试照常通过。

## 2. 怎么验证的

- 原文：两份新快照用 `pdfinfo`、`pdftotext -layout` 逐页核对条文与物理页码，SHA-256 写进 SRC 行；Lei 61/2025 的现有快照与重新下载的官方文件 SHA-256 一致。
- 先写测试：葡萄牙引擎的 4 个新用例和改过的用例在改代码前失败（`vitest run test/portugal-full.test.ts`：4 failed），实现后 `portugal-full.test.ts` 与 `portugal.test.ts` 共 186 项通过；`packages/engine` 全部 6177 项通过（1 项跳过）。
- 页面：`apps/web` 的 `portugal.test.tsx`、`policy-page.test.tsx`、`portugal-game.test.tsx` 通过。政策页规则目录一致性测试补了一组走到新条件的答案，条件数 108 → 110，嵌套参数 28 → 29。游戏：`packages/game` 的 `pt-pack.test.ts` 33 项通过。
- 完整验收 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build`：退出码 0。error-report 3、policy-data 23、engine 6177（1 跳过）、game 1616、web 1381 项通过，`node --test scripts/` 28 项通过，`next build` 成功。第一次跑的日志文件与另一个 worktree 的验收共用了文件名，内容混在一起，所以换了一个独立的日志文件重跑一遍，以重跑结果为准。
- 确认端口 4511 空闲后，`cd apps/e2e && E2E_PORT=4511 npx playwright test tests/portugal.spec.ts tests/portugal-game.spec.ts --project=desktop --reporter=line`：7 项通过。随后删除 `apps/e2e/test-results`，端口无残留监听。

## 3. 没做或没验证的

- 融入措施的 decreto regulamentar：命令行没法检索公报全部后续文件，没找到已公布的条例（PD-441）。在浏览器里可以到 DR 检索页 <https://diariodarepublica.pt/dr/pesquisa> 搜 "reagrupamento familiar" "medidas de integração"。
- DL 85-B/2025 之后是否再有延长或废止，未核到（PD-442）。可以在浏览器里看 DR 详情页 <https://diariodarepublica.pt/dr/detalhe/decreto-lei/85-b-2025-923131698> 的"alterações"栏。
- 没有建模 Lei 47/2026 程序期间的临时许可（art. 9(1)(a)）及认定后的 2 年许可（art. 17(1)），也没判断它们算不算国籍法 art. 15 的合法居留，只登记为 PD-440。
- 没有在浏览器里逐页看问卷与政策页，只由页面单测和 e2e 覆盖。
- 没有改游戏代码，理由见上文。

## 4. 发现与建议

- 调研摘要第 3 项不准确：180 天只适用于 DL 85-B/2025 所列期间到期的许可，不是普遍替换 art. 78(7) 的 60 天。其他国家的改革文件摘要如果也是这样写成的，建议同样按原文逐条核对。
- 问卷"续期回执签发日"现在一题两用：范围外的卡是 art. 78(7) 回执，范围内的卡是 DL 85-B 缴费凭证。AIMA 如果说明两者是不同文件，可以拆成两题，并处理旧答案的回读。
- ARI 家属续期按模拟日判断是否适用 art. 101(4)，因为 ARI 续期问卷没有递交日。以后如果给 ARI 续期加递交日，可以和普通续期统一用递交日判断。
- 主分支部分葡萄牙源文件与测试没有按 prettier 格式化（例如 `portugal-full-free-movement.ts`、`portugal-full.test.ts` 的个别行）。本次没有顺手格式化，以免改动无关代码。
