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

- **原文出处**：Lei n.º 47/2026, de 17 de agosto，DR 1.ª série n.º 158/2026，官方 PDF <https://files.diariodarepublica.pt/1s/2026/08/15800/0004000046.pdf>（7 页）。先从同日整期公报 `gratuitos/1s/2026/08/15800.pdf` 的目录找到页码，再取单篇 PDF。议会立法记录只用来确认立法进程：2026-07-03 最终表决，07-09 送委员会确定最终文本，08-11 送国家印刷局，08-17 公报刊登（review141-3 改正，原先误记为 07-09 最终表决、08-17 送国家印刷局）。
- **与调研摘要的差异**：生效日一致（art. 21：公布后次月第一日，即 2026-09-01）。摘要写 4 年无国籍入籍路径"依赖"这个认定；原文是认定程序法（AIMA 主管，arts. 3–4、13），**没有修改国籍法**。国籍法 art. 6(3)（SRC-120）只写"apátridas"，没有写必须经哪种程序认定。所以本次的口径是：程序施行后以按该程序取得的认定为准，以其他方式取得的认定待确认（PD-440），不判为不满足。
- **规则改动**：`PT-A-STATELESS` 按入籍递交日（未递交按模拟日）判断。早于 2026-09-01 沿用原口径，已获正式认定即满足；2026-09-01 起，依据为"AIMA 按 Lei 47/2026 程序认定"才满足，依据为"其他方式"或没答依据的为 `UNKNOWN`，未获认定的不满足。来源加 SRC-545，待定细节加 PD-440。免费（`A11-FEE` EUR 0）沿用这项结论。（review141-1 已修正，见文末“审核修正”一节。）
- **测试**：`portugal-full.test.ts` › `A · ordinary, stateless and pending naturalisation` › `from 2026-09-01 the stateless branch needs recognition under the Lei 47/2026 procedure`；原有的 `the stateless branch requires recognition and omits adult and means requirements` 的夹具补上认定依据。

### 第 2 项：Lei 61/2025 修订的家庭团聚续期条件（art. 101）

- **原文出处**：Lei n.º 61/2025，DR 1.ª série n.º 204/2025，官方 PDF <https://files.diariodarepublica.pt/1s/2025/10/20400/0000900017.pdf>。仓库已有的快照 `2025-10-22-pt-lei-61-2025-dr204.pdf` 和重新下载的文件 SHA-256 相同，没有另存。art. 2 修订的 art. 101 在 PDF p5，art. 8（适用于施行后开始的程序）与 art. 9（公布次日施行，即 2025-10-23）在 p9。Lei 62/2026 没改 art. 101。
- **与调研摘要的差异**：摘要写"第 101 条"，指的是 Lei 61/2025 修订后的 Lei 23/2007 art. 101，不是 Lei 61/2025 本身的条号。引擎原来**没有专门的家庭团聚续期条件**：普通续期只能选"其他"目的，按 art. 78(2) 的通用条件评估；ARI 家属续期只核对关系存续与家属证明（`PT-D08`）。两处都没有 art. 101(4) 新加的条件：art. 101(1)(a) 的住房标准（review141-2 补上）、融入措施（葡语、宪法原则价值培训，未成年人义务教育）、对葡语与宪法价值的认识，以及不计社会救助的生计。另外，融入措施由 decreto regulamentar 规定，没找到已公布的条例（PD-441）。
- **规则改动**：普通续期目的新增"家庭团聚"（`family-reunification`）。续期递交日（未递交按模拟日；ARI 续期按模拟日）在 2025-10-23 及以后时，家庭团聚续期加 `PT-E06-FAMILY`，ARI 家属续期加 `PT-D08-FAMILY`，两项同一口径：问卷问 AIMA 对融入要求的认定（已认可符合，含 n.º 5 人道豁免或原因不可归责；未符合；待认定），并核对"依赖社会救助"。已认可且不依赖救助才满足，未符合或依赖救助不满足，其余 `UNKNOWN`（PD-441）。更早开始的程序不加这一项。（review141-1 已修正，见文末“审核修正”一节。）
- **测试**：`E · ordinary temporary renewal` › `family reunification renewals started from 2025-10-23 need the art. 101 integration finding`。`D · investment residence` › `renewal preserves stay calculations but still requires continued investment and family eligibility` 补上融入认定与救助答案，并新增待认定为 `UNKNOWN`、投资人本人不加此项的断言。这个用例原来不答融入认定也是满足，现在必须作答，属于本项预期内的行为变化。

### 第 3 项：DL 85-B/2025 续期缴费凭证

- **原文出处**：Decreto-Lei n.º 85-B/2025, de 30 de junho，DR 1.ª série n.º 123/2025 suplemento，官方 PDF <https://files.diariodarepublica.pt/1s/2025/06/12301/0000700008.pdf>（2 页）。先用官方 ELI 地址确认文件存在，再从当日增刊整期 PDF 的目录取到单篇。
- **与调研摘要的差异**：摘要写"续期缴费收据的有效期为 180 天，引擎一律按 60 天算——改参数"。原文与此不完全一致。DL 85-B/2025 是过渡安排：art. 2(1) 规定有效期在 2020-02-22 至 2025-06-30 之间届满的居留许可接受至 2025-10-15；art. 2(2) 规定此后凭 AIMA 签发的续期缴费凭证接受，自签发起 180 天有效，但没有重述到期区间；art. 3 规定 2025-07-01 起施行。art. 78(7) 的续期回执 60 天没有被修改（Lei 18/2022 重新公布 p67；Lei 62/2026 art. 4 只废止 art. 78 第 6 款、改第 8 款），所以 `renewalReceiptDays` 保持 60，另加 `expiredPermitRenewal` 参数。区间之外的卡持缴费凭证时效力如何，现有原文不足以判断（PD-442）。
- **规则改动**（按审核修正后的现状）：`PT-E01-RECEIPT` 只按 art. 78(7) 的 60 天核对，问卷的"续期回执签发日"保持原义，不当作缴费凭证。缴费凭证另设一题，由 `PT-E01-PAYMENT-PROOF` 判断（SRC-546）：只在模拟日不早于 DL 85-B/2025 生效日（2025-07-01）时评估；区间内到期的卡接受至 2025-10-15（含），此后看凭证签发后 180 天；区间外的卡填了凭证为 `UNKNOWN`（PD-442）。这一项是证件效力的手续说明，不计入续期资格缺口。最初版本把回执签发日读成缴费凭证签发日，这个做法已在 review141-1 撤销，详见文末两节"审核修正"。
- **测试**：`E · ordinary temporary renewal` › `permits that ended from 2020-02-22 to 2025-06-30 rely on a 180-day AIMA payment proof (DL 85-B/2025)`。范围内满 180 天、范围外仍 60 天、施行前仍 60 天都有断言；原有的 `a renewal receipt has 60 days of equivalent effect, unless formally extended` 不变并通过。
- **游戏核对**：葡萄牙人生模拟只在续期说明文字里引用 `renewalReceiptDays`（`packages/game/src/packs/pt/town.ts`），引用的是 art. 78(7) 的 60 天，与原文一致。两位角色的卡都在 2025-06-30 之后到期（最早 2025-08-31），游戏开局在 2026 年，DL 85-B 的区间不会出现。游戏只记续期的递交与缴费，不读回执日期（PD-433），所以续期流程不用改。`pt-pack.test.ts` 33 项、`portugal-game.test.tsx` 通过。

### 页面

- 问卷：已获无国籍认定时显示"认定依据"（AIMA 按 Lei 47/2026 程序认定／其他方式）；续期目的加"家庭团聚"；普通续期选"家庭团聚"时，以及 ARI 续期且申请人为家属时，显示"AIMA 对融入要求的认定"；回执签发日加 DL 85-B 提示。提示中的日期由参数替换（`{statelessProcedureFrom}`、`{familyRenewalFrom}`、`{expiredFrom}`、`{expiredUntil}`），文案里不写死日期。（review141-1 已修正，见文末“审核修正”一节。）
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

- 调研摘要第 3 项不准确：art. 78(7) 的 60 天回执并未被替换；180 天写在 DL 85-B/2025 art. 2(2)，对区间之外的卡是否适用，原文不足以判断（PD-442）。其他国家的改革文件摘要如果也是这样写成的，建议同样按原文逐条核对。
- （review141-1 已改为续期回执与缴费凭证分两题，此条不再适用。）
- ARI 家属续期按模拟日判断是否适用 art. 101(4)，因为 ARI 续期问卷没有递交日。以后如果给 ARI 续期加递交日，可以和普通续期统一用递交日判断。
- 主分支部分葡萄牙源文件与测试没有按 prettier 格式化（例如 `portugal-full-free-movement.ts`、`portugal-full.test.ts` 的个别行）。本次没有顺手格式化，以免改动无关代码。

## 审核修正（review141-1）

### 1. 做了什么

| PROGRESS | commit | 内容 |
| --- | --- | --- |
| 1645 | `Fix: 葡萄牙续期回执、缴费凭证、家庭团聚续期与无国籍认定按原文拆分（review141-1）` | 引擎部分，对应问题 2–5 与风险一条，见下。 |
| 1646 | `Fix: 葡萄牙问卷与政策目录按审核拆分缴费凭证、家庭团聚与无国籍认定（review141-1）` | 问卷、条件名、政策目录与回读测试。 |
| 1647 | `Fix: 葡萄牙对比页列出调整后不再适用的条件（review141-1）` | 问题 6。 |
| 1648 | `Docs: 任务 141 审核修正的待定细节与报告（review141-1）` | PD-440～442 改写，本节。 |

- **问题 1**（提交身份邮箱）：统筹确认是平台 noreply 地址，不处理。
- **问题 2**（180 天提前生效，旧回执被读成缴费凭证）：`PT-E01-RECEIPT` 恢复为只按 art. 78(7) 的 60 天（SRC-123），旧字段"续期回执签发日"保持原义。另设问卷一题"AIMA 续期缴费凭证签发日期"（`paymentProofIssuedOn`），新增 `PT-E01-PAYMENT-PROOF`（SRC-546）。区间内到期的卡，模拟日在 2025-07-01 至 2025-10-15（含）时满足（原卡仍被接受）；此后凭证签发起 180 天内满足、超出不满足、未填为 `UNKNOWN`；DL 施行前不出现。复现（卡 2025-06-30 到期、回执 2025-04-20、模拟日 2025-09-01）现在回执为 `NOT_MET`、来源只有 SRC-123，缴费凭证一项为 `MET`。
- **问题 3**（180 天适用范围写成定论）：区间之外的卡填了缴费凭证时，`PT-E01-PAYMENT-PROOF` 为 `UNKNOWN`（PD-442）；政策目录给这项挂上 PD-442。PD-442 与本报告第 3 项改成与证据相称的说法。没有引用 AIMA 公告，所以没有新增来源与快照。
- **问题 4**（art. 101(4)、(5) 合成一个答案）：原来的单选拆成四问。(1) AIMA 是否已认可未满足的原因不可归责于家属：已认可即满足整项（n.º 4 例外）。(2) 融入措施：已完成、经人道理由豁免（n.º 5，只免措施）或未完成。(3) 对葡语与宪法原则价值的认识是否已获认可。(4) 不计社会救助时生计是否仍足够；替代原来借用的"依赖团结子系统给付"。不适用例外时，(2)–(4) 任一为否就不满足，未答为 `UNKNOWN`（PD-441）。
- **问题 5**（无国籍认定漏掉部长决定）：选项改为"按 Lei 47/2026 程序取得的认定（部长决定或获授权的 AIMA 理事会决定）"，说明、提示、政策变更记录与 PD-440 都按 art. 3、art. 13(1) 改写。
- **问题 6**（对比页漏列退出适用的条件）：`apps/web/lib/whatif.ts` 的 `diffPathways` 加可选参数 `listRemoved`（对应 `CountryWhatIf.listRemoved`）。打开时，调整前仍适用、调整后被引擎去掉的条件列入"变为不适用"；调整前已不适用、或调整后仍保留的条件不受影响。只有葡萄牙打开。起初改成对所有国家生效，完整验收里日本的对比测试失败：日本换申请日后，两项缺席检查被另一个编号的检查取代，也会列进"变为不适用"。为保持其他国家的对比结果不变，改为按国家开启。
- **风险**（ARI 家属历史递交日）：ARI 家属续期加一问"本次续期是否在 Lei 61/2025 施行前已递交"（`filedBeforeFamilyRule`）。答"是"不加 `PT-D08-FAMILY`；答"否"按新条件；未答（含旧链接）时该项为 `UNKNOWN`；模拟日早于 2025-10-23 时不加。
- 这几项新问题都只在本分支出现过、没有上线，所以 `familyIntegration` 字段直接去掉，不需要旧答案迁移。

### 2. 怎么验证的

- 先写回归测试并确认失败：引擎新改的 5 个用例在改代码前失败（`vitest run test/portugal-full.test.ts`：5 failed），实现后葡萄牙引擎 187 项通过。用例名：
  - `a card that ended from 2020-02-22 to 2025-06-30 is accepted until 2025-10-15, then with a 180-day payment proof (DL 85-B/2025)`，含 10 月 15 日、16 日和 review 的旧回执复现；
  - `a payment proof for a card outside the DL 85-B/2025 range is pending its validity (PD-442)`；
  - `family reunification renewals started from 2025-10-23 follow art. 101(1), (3)–(5)`；
  - ARI 家属续期用例补上施行前递交三种答案；
  - 无国籍用例补 art. 13(1) 说明。
- 页面：问题 6 的复现 `the comparison lists a family renewal condition that stops applying` 在改 `whatif.ts` 前失败（得到空列表）、改后通过。旧链接测试 `earlier links keep the receipt meaning and leave the ARI family version pending` 通过。另外两个测试有改动并通过：政策目录一致性测试（条件 111 个，挂 PD-442）和旧草稿回读测试。
- 其他国家的对比：日本、澳大利亚、马来西亚的对比测试与共用的 `whatif-page` 测试，连同葡萄牙页面测试共 194 项通过；默认不开 `listRemoved` 时葡萄牙复现也得到空列表，有断言。
- 完整验收与 e2e：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build` 退出码 0：error-report 3、policy-data 23、engine 6178（1 跳过）、game 1616、web 1383 项通过，`node --test scripts/` 28 项通过，`next build` 成功（日志用带任务号的独立文件名）。上一轮完整验收里日本对比测试失败，原因见问题 6，改为按国家开启后重跑通过。确认端口 4511 空闲后跑 `portugal`、`portugal-game` e2e，7 项通过，随后删除 `apps/e2e/test-results`，端口无残留监听。

### 3. 没做或没验证的

- 审核建议里的"按路线和日期收集新问题"没做：认定依据仍在已获认定时显示（不限无国籍路线），家庭团聚四问在选"家庭团聚"时显示（不看递交日）。这些答案不参与当前判断。问卷的显示条件只能看同一记录里的答案，看不到路线和日期，要改需要扩展显示条件，超出本次范围。
- 区间之外缴费凭证的效力、融入措施的条例仍待官方明确（PD-441、PD-442）。

### 4. 发现与建议

- 其他国家的引擎也会在调整后去掉条件（例如日本换申请日后，缺席检查换成另一个编号），这些条件在对比页上不会出现。是否对它们打开 `listRemoved`，可以按国家另行决定。美国任务 147 在同一文件改同类问题，合并时可以直接复用这个开关。
- 旧普通续期选"其他"的用户，原本属于家庭团聚的，需要自己改选"家庭团聚"才会看到新条件；这是保留原答案含义的代价。

## 审核修正（review141-2）

### 1. 做了什么

| PROGRESS | commit | 内容 |
| --- | --- | --- |
| 1649 | `Fix: 葡萄牙家庭团聚续期补住房标准，缴费凭证不早于法令生效（review141-2）` | 引擎：问题 1、2 与建议中的说明出处。 |
| 1650 | `Fix: 葡萄牙问卷补家庭团聚住房题，缴费凭证不列为续期缺口（review141-2）` | 页面：问题 1、3。 |
| 1651 | `Docs: 任务 141 第二轮审核修正的待定细节与报告（review141-2）` | PD-441 补写，本节。 |

- **问题 1**（遗漏 art. 101(1)(a) 住房标准）：
  - 回原文核对（Lei 61/2025 PDF p5）：第 1 款 (a) 要求自有或租赁的住房，按同地区可比家庭的通常标准，并符合安全卫生的一般规定，由移民与住房主管部长的部长令（portaria）界定。第 4 款要求续期证明符合"前几款所指的条件与措施"，所以住房标准也在其中。
  - 家庭团聚续期单设一项住房条件：普通续期为 `PT-E06-FAMILY-HOUSING`，受新条件约束的 ARI 家属续期为 `PT-D08-FAMILY-HOUSING`。答"符合"满足，答"不符合"不满足，"无法判断"或未答为 `UNKNOWN`（PD-441）。AIMA 已认可原因不可归责于家属时，这一项和融入一项一样满足。
  - 适用新条件时，这一项取代通用的"有住房及合法占用证明"（`PT-E03`、`PT-D02-HOUSING`）。其他续期目的、施行前开始的程序照旧用通用检查。ARI 家属续期适用版本未答时，两项都保留，住房标准一项为 `UNKNOWN`。
  - 审核的复现（只填通用住房证明的家庭团聚续期）现在总评不是 `MET`。旧草稿和旧分享没有这项答案时为 `UNKNOWN`，有回读测试。
- **问题 2**（填了凭证就绕过生效日）：DL 85-B/2025 生效日成为 `PT-E01-PAYMENT-PROOF` 的硬前提，模拟日早于 2025-07-01 时不评估，填了凭证也一样。复现：卡 2025-06-30 到期、凭证 2025-10-01；模拟日 2025-11-01 为 `MET`，改到 2025-06-30 后这一项不出现，不再误称卡在区间外。
- **问题 3**（缴费凭证被列成续期缺口）：`PT-E01-PAYMENT-PROOF` 与续期回执同列为手续说明（`information`），不进缺口摘要。复现：卡 2025-06-30 到期、模拟日 2025-11-01、AIMA 已受理逾期续期、生计待确认、凭证留空。现在缺口里只有生计，没有缴费凭证。
- **风险**（难民家庭团聚的 art. 101(2) 例外）：
  - 回原文核对：art. 101(2) 规定第 1 款（住房与生计）不适用于难民的家庭团聚（Lei 18/2022 重新公布，PDF p81；Lei 61/2025 对第 2 款写"[...]"，未改）。
  - 问卷里没有能识别"担保人是难民"的答案：已有的保护类别只用于申请人本人的欧盟长期居民路径，不在续期里。
  - 按决定没有新增题目，也就没法在这一组合下单独输出 `UNKNOWN`。只在 PD-441 写明：这类家属续期时住房与不计救助的生计两项可能不适用，结果须由 AIMA 核对。
- **建议**：说明文字改为"融入措施由 decreto regulamentar 规定（art. 101(3)）；对葡语与宪法价值的认识是第 4 款另列的要求，原文没有定出标准"。报告第 3 项"规则改动"一条已改为现状，最初把回执签发日读成缴费凭证的做法注明已撤销。

### 2. 怎么验证的

- 先写回归测试并确认失败：
  - 引擎 3 个用例改代码前失败（住房标准、ARI 家属住房、填凭证后回到生效前）。
  - 页面用例 `the payment proof is a procedural note and family housing starts unanswered` 改前失败。
  - 改后葡萄牙引擎 113 项、页面 34 项（`portugal.test.tsx`）通过，政策目录条件数 111 → 113。
- 本机负载很高（load average 约 90），葡萄牙引擎测试在 vitest 默认的 5 秒超时下有 2 项超时；按包脚本的 `--testTimeout=60000` 重跑全部通过。
- 完整验收与 e2e：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build` 退出码 0（日志 `<scratchpad>/gate-141-review2.log`）：error-report 3、policy-data 23、engine 6178（1 跳过）、game 1616、web 1384 项通过，`node --test scripts/` 28 项通过，`next build` 成功。确认端口 4511 空闲后跑 `portugal`、`portugal-game` e2e，7 项通过，随后删除 `apps/e2e/test-results`，端口无残留监听。

### 3. 没做或没验证的

- 难民家庭团聚（art. 101(2)）的识别需要新增问卷题目（担保人是否为难民），按决定没做。只在 PD-441 写明，结果须由 AIMA 核对。
- 住房标准的部长令、融入措施的条例仍未找到（PD-441）。

### 4. 发现与建议

- 继续缩小问卷收集范围：只在答案参与判断时收集并写进分享链接。例如无国籍认定依据只在无国籍路线显示，施行前已递交的家庭续期不显示新题。这需要让显示条件能看到路线与日期，本次未做。
- 如果以后要处理难民家庭团聚，可以在家庭团聚续期下加一题"担保人是否以难民身份获得居留"：答"是"时住房与生计两项不适用（art. 101(2)）。

## 审核修正（review141-3）

### 1. 做了什么

| PROGRESS | commit | 内容 |
| --- | --- | --- |
| 1652 | `Docs: 改正 Lei 47/2026 立法日期并补 art. 19 摘要（review141-3）` | 问题 2 与建议。 |
| 1653 | `Fix: 葡萄牙家庭团聚住房项须先有住房证明（review141-3）` | 问题 1。 |
| 1654 | `Docs: 任务 141 第三轮审核修正的待定细节与报告（review141-3）` | PD-441 补写，本节。 |

- **问题 1**（缺住房证明仍可判满足）：art. 101(1)(a) 既要求证明住房为自有或租赁，又要求符合标准。家庭团聚住房项（`PT-E06-FAMILY-HOUSING`、`PT-D08-FAMILY-HOUSING`）现在把通用的"葡萄牙住房"答案作为前提叠加进来，普通续期和 ARI 家属续期一致。
  - 住房证明为"没有"、或标准"不符合"：不满足。
  - 有证明且标准"符合"：满足。
  - 证明不明（未答或"其他证明"），或标准"无法判断"、未答：`UNKNOWN`（PD-441）。
  - AIMA 认可原因不可归责于家属的例外照旧。
  - 通用住房检查仍不单独列出（避免同一证明出现两次），它的答案已在住房项里使用。
  - 题面改为"以自有或租赁的住房为前提，住房是否符合家庭团聚的标准"（英文同步），提示指向前面的"葡萄牙住房"一题。
  - 审核的复现（葡萄牙住房选"没有"、家庭团聚住房选"符合"、其余满足）现在住房项为 `NOT_MET`、总评不是 `MET`；普通续期与 ARI 家属续期各有一条测试。
- **问题 2**（立法日期记错）：按议会立法记录页（BID=315771）和公报原文 p7 核对后改正 SRC-545 与本报告第 1 项。2026-07-03 最终表决（公报"Aprovada em 3 de julho de 2026"），07-09 送委员会确定最终文本，08-11 送国家印刷局，08-17 公报刊登，2026-09-01 生效不变。原先的错误来自读议会开放数据时把阶段名和日期错配了一位。
- **建议**：SRC-545 的 art. 19 摘要补上"另一国家给予类似身份也终止"；报告末尾多余空行已删，`git diff --check origin/main...HEAD` 无输出。

### 2. 怎么验证的

- 先写测试并确认失败：普通续期与 ARI 家属续期两条复现改代码前失败（2 failed），改后葡萄牙引擎 187 项通过（`--testTimeout=60000`），网页葡萄牙与游戏测试 51 项通过。
- 完整验收与 e2e：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build` 退出码 0（日志 `<scratchpad>/gate-141-review3.log`）：error-report 3、policy-data 23、engine 6178（1 跳过）、game 1616、web 1384 项通过，`node --test scripts/` 28 项通过，`next build` 成功。确认端口 4511 空闲后跑 `portugal`、`portugal-game` e2e，7 项通过，随后删除 `apps/e2e/test-results`，端口无残留监听。

### 3. 没做或没验证的

- 风险（单个"原因不可归责"答案覆盖无关缺项）按决定不改：AIMA 若只认可某一项（例如课程未能开办）的原因不可归责，而住房另有不符合，`familyNotAttributable: true` 仍会让住房与融入两项都满足。要区分，需要按缺项分别询问例外。
- 议会立法记录页只用来交叉核对日期，没有存快照。

### 4. 发现与建议

- 如果要处理上面的风险，可以把"原因不可归责"拆成按项（住房、融入措施、认识、生计）分别回答，各项只豁免自己。

## 审核结论（review141-4）

第四轮审核通过，没有问题。合并前的文档收尾：SRC-545 中 art. 9(1)(a) 的定位按快照改为 p3，PD-440 补齐各条页码，不改行为。
