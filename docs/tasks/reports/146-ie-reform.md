# 任务 146：爱尔兰——改革文件调研查出的规则修正

实现者：Claude Opus 5.5（子 agent）。分支 `fable/146-ie-reform`，基于 main `e7cf997a`。

> 阅读提示：第 1–4 节是初版。其中"临时保护 2026-09-30 起不计入"和"COVID 延期自 2021-12-17 起统一计入"两处统一分界已被文末"审核修正（review146-1）""审核修正（review146-2）"两节取代：临时保护不设日期分界、按严格／较宽两种读法处理；COVID 延期按各次公告自己的公布日生效，并区分已确认与未确认。现行规则以各审核修正节为准；review146-2 中过渡计划 Stamp 4 在 Stamp 5 里的两条推定（没填登记日期时自批准信后第 91 天起计、未满 16 岁自批准信日期起计）已被"审核修正（review146-3）"取代。

## 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| 1740 | `Docs: 登记爱尔兰临时保护过渡计划与 COVID 延期来源，新增 PD-460 至 PD-462（任务 146）` | `docs/SOURCES.md` 新增 SRC-565 至 SRC-569（行与登记备注）；`docs/pending-details.md` 在"爱尔兰完整版"一节新增 PD-460、PD-461、PD-462，PD-114 的"临时保护也没写"改为指向 PD-460；`apps/web/lib/sources.ts` 补 5 条 URL。 |
| 1741 | `Feat: 爱尔兰参数补临时保护与 COVID 延期日期（任务 146）` | `ireland2026_11.values` 新增 `temporaryProtectionExcludedFrom`（2026-09-30）、`covidExtensionExpiringFrom`（2020-03-20）、`covidExtensionTo`（2022-05-31）、`covidExtensionKnownFrom`（2021-12-17），各附 SRC 定位；`irelandFull2026_11.naturalisation.age` 的来源补 SRC-095 Stamp 2 例外与 SRC-569 Form 8 p5。 |
| 1742 | `Feat: 爱尔兰入籍计时处理临时保护、COVID 延期与受扶养青年（任务 146）` | 引擎（见下"逐项"）；新增测试 10 个。 |
| 1743 | `Feat: 爱尔兰问卷与政策页同步临时保护、COVID 延期与受扶养青年（任务 146）` | 问卷新增许可选项"临时保护"，"其他"选项去掉"临时保护等"字样；入籍新增是否题"以受扶养青年身份申请"（只对一般入籍显示）；许可与到期日提示补过渡计划 Stamp 4 与 COVID 延期的填法；政策页 NAT-CONTINUOUS、NAT-PRIOR、WCATT-TIME 补来源与 PD，更新记录补"临时保护期间不计入入籍"一条；`IrelandFullRequest` 不暴露引擎内部字段 `dependentYoungAdultBorn`；新增测试 2 个。 |
| 1744 | `Docs: 任务 146 报告` | 本报告。 |

### 逐项：原文出处、与调研摘要的差异、规则改动与测试

**1. 临时保护与入籍计入居住**

- 原文：SRC-565 司法、内政与移民部 2026-09-30 新闻稿 Notes for Editors："Time living in Ireland under the new permission will count towards naturalisation, whereas time under Temporary Protection is not reckonable for this purpose."；SRC-566 专页（Last updated 2026-11-04）写过渡计划"provided on a Stamp 4 basis"、"Time on the permission will count towards naturalisation"，FAQ p9 写两年期从批准信日起算，Policy §9.1（p13）发 Stamp 4 许可信。SRC-091 s16A(1)（p26，截至 2026-06-12 的编纂版）只列 (a) 无许可、(b) 学习、(c) 保护申请人、(d) IPA 2026 下的申请人、遣返决定、撤销保护、s236(1)(e) 的许可；SRC-408 显示 s236(1)(e) 是临时性 programme refugee，临时保护是 s237(8) 的许可，不在其中。SRC-098 Head 9（p18）拟新增 (e) 项"in accordance with a permission given … under subsection (8) of section 237"。
- 与摘要的差异：摘要正确。补充两点：现行 s16A(1)(d)(iv) 指的不是临时保护（容易误读为已排除）；原文没提 2026-09-30 前已递交申请如何处理，也没提 Stamp 5 和 long term residency。gov.ie 与 irishimmigration.ie 当前的入籍指南（SRC-095，dateModified 2026-11-09，与已存档版本文字完全相同）与 Stamp 页（SRC-096，dateModified 2026-06-05，同样未变）都没有提到临时保护。
- 规则：新增许可类别 `temporary-protection`。模拟日在 2026-09-30 及以后，入籍（s15、s15A）不计这段时间（严格和较宽读法都不计），结果的假设说明写明这是部门口径、s16A 尚未修改（PD-460）；模拟日更早时与"其他"一样按待确认处理（PD-114）。Stamp 5 仍按待确认处理（PD-460）。过渡计划的许可按 Stamp 4 录入、计入，问卷提示写明从批准信日起填。过渡计划本身的资格没有建模（见第 3 段）。
- 测试：`from 2026-09-30 temporary protection is not reckonable; the scheme Stamp 4 is`、`before 2026-09-30 temporary protection stays uncertain (PD-114)`、`Stamp 5 still treats temporary protection as uncertain (PD-460)`（`packages/engine/test/ireland.test.ts`）；`an old draft with an "other" permission keeps its meaning; temporary protection has its own option`（`apps/web/test/ireland.test.tsx`）。

**2a. 18 至 23 岁受扶养青年**

- 原文：SRC-095 Guide "Reckonable Residence for Young Adults"列条件：递交时 18–23 岁、随家庭合法入境、在读中学或中学毕业直接在境内升读第三级教育、住宿与生活费依靠父母；"Permissions that do not count"写这类申请人"limited periods of Stamp 2 or 2A may be considered at the Minister’s discretion"。SRC-569 Form 8（CTZ3）v7.2 p5："may be covered by their parent’s permission … and may continue to be covered up to age 23"。
- 与第三方说法的差异：原文不是"借用父母的计入居住"（父母的居住天数并不转给子女），而是子女本人的居住可以由父母的许可覆盖，并且是"may"、部长酌情；"limited"多长没写。因此只按"学生许可期间待确认"实现，不按"满足"。
- 规则：问卷答"是"、填了出生日期、递交日在 18 岁生日至 24 岁生日前一天之间时，一般入籍把学生许可期间计入较宽读法，只有计入才能满足时输出 `UNKNOWN`（PD-462）。配偶路径不适用；没有答"是"或年龄不符时学生许可照旧不计。
- 测试：`student time is uncertain, not excluded, for a dependent young adult`、`without the answer, or from age 24 on filing, student time does not count`、`the spouse route does not use it`（`packages/engine/test/ireland-full.test.ts`）；`the dependent young adult answer is asked only for ordinary naturalisation and reaches the clock`（web）。

**2b. COVID 期间自动延期的许可**

- 原文：SRC-567 九次延期公告（存档第 1–3、5–9 次新闻稿与 ISD 2021-09-14 公告后的 FAQ），各次都写"on the same basis as your existing permission"，第 9 次（2021-12-17）把 2022-01-15 至 05-31 到期、含此前已延期的许可延至 2022-05-31。SRC-568 Dáil 书面答复：2021-03-03 PQ 688 写延期期间"will count as reckonable residence for citizenship purposes in circumstances where the person already held a permission that counted"；2021-09-21 PQ 488 写 2020-03-20 持有效且可计入的许可、依靠八次延期、"there are no reasons why that permission should not be renewed"的，2020-03-20 至 2022-01-15 计入；2022-03-08 PQ 455 写延期期间计入 long term residence。
- 与第三方说法的差异：确有其事，但官方明确的入籍口径带条件（原许可可计入、没有不应续期的理由），且 PQ 488 只写到 2022-01-15；第 9 次延期后的入籍口径靠 PQ 688 的一般表述与第 9 次公告"包括此前已延期的许可"推出，登记为 PD-461。司法部当年没有在 ISD 入籍指南里写这一条。
- 规则：模拟日在 2021-12-17 及以后，2020-03-20 至 2022-05-30 之间到期的许可（北爱尔兰居住除外），在没有接上新许可的日子里按原类别延至 2022-05-31 或下一段许可开始前一天，只用于入籍计时（s15、s15A，含出境期间的合法覆盖判断）；原许可不可计（如学生许可）时延期也不计。结果写明"没有不应续期的理由"本计算无法核实（PD-461）。模拟日更早时沿用旧读法（空档不计）。Stamp 5 与 long term residency 不套用（LTR 引擎不按许可时间线计算）。
- 测试：`a reckonable permission that lapsed during the extensions counts until the next one`、`before the last extension notice the gap still breaks the year`、`extensions stop on 2022-05-31 and do not reach permissions ending before 2020-03-20`、`an extended student permission is still not reckonable`（`packages/engine/test/ireland.test.ts`）。

### 问卷与旧数据

- 旧草稿与旧分享链接：许可类别列表只新增 `temporary-protection`，没有改名或删除；旧数据里的 `other` 原样读回，仍按待确认处理（PD-114），即保持原含义。用户若想按新规则计算，需要把那段改选为"临时保护"。新是否题是可选字段，旧数据没有它即为未答。
- 游戏：游戏角色的许可与入籍字段（`packages/game/src/packs/ie/characters.ts`）不涉及临时保护、学生许可或 2020–2022 年的许可，新增字段都是可选的，未改游戏；`ireland-game` 单元测试与 e2e 照常通过，已上线存档的读法未变。

## 2. 怎么验证的

- 测试与代码在同一轮写成，先写测试再写实现，但没有单独跑一次确认改代码前失败；首轮运行时有一个期望日期写错（窗口内有两个 2 月 29 日），已按计算改为 2031-10-16。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build`：退出码 0（`<scratchpad>/gate-146.log`，引擎 6184 通过 1 跳过，game 1616、web 1382、policy-data 67 通过）。此前单独跑引擎全量时有一次 1 个失败、重跑通过，属负载下的超时，未复现。
- 确认 4516 端口空闲后 `cd apps/e2e && E2E_PORT=4516 npx playwright test tests/ireland.spec.ts tests/ireland-game.spec.ts --project=desktop --reporter=line`：7 passed（`<scratchpad>/e2e-146.log`）；已删除 `apps/e2e/test-results`，端口已释放。
- 提交均通过仓库的提交钩子。

## 3. 没做或没验证的

- 第 4 次 COVID 延期（2020-08-20 至 09-20 到期）的新闻稿没有取得；gov.ie 搜索未找到。规则按第 5、9 次公告"包括此前各次已延期的许可"连续计（PD-461）。如需存档，请在浏览器里在 gov.ie 司法部新闻稿列表中找 2020 年 8 月的"temporary extension of immigration permissions"。
- oireachtas.ie 网页对命令行返回人机验证，书面答复改从官方开放数据 API 取得 data.oireachtas.ie 的 XML（与网页同一份 Official Report）；如需网页版快照，URL 为 `https://www.oireachtas.ie/en/debates/question/2021-03-03/688/`、`.../2021-09-21/488/`、`.../2022-03-08/455/`。
- 模拟日在 2020-03-20 至 2021-12-16 之间时，不按当时已公布的各次延期逐次计算，统一沿用旧读法。
- 临时保护过渡计划本身（一年临时保护、六个月就业且年薪 €29,432、不住国家安置住房、2027-03-30 截止）没有作为路径建模。
- 没有在浏览器里截图做视觉检查（问卷只多一个选项和一个是否题，由 Fable 视觉验收）。

## 4. 发现与建议（范围外，不实现）

- 每周来源核对：新登记的 gov.ie 新闻稿与专页页面含反馈表、Cookie 设置等站点公共部分，若出现仅标记变化，可考虑把 gov.ie 的站点级动态内容加入核对规则。
- SRC-569 Form 8 是 2023 年 10 月版；ISD 现行入籍改为线上申请，若有更新版表格可替换。
- PQ 455 写 COVID 延期期间计入 long term residence；LTR 引擎目前只核对登记月数、不按许可时间线计算，若以后改为按许可计时，需要同样处理。
- 临时保护是否计入 Stamp 5、过渡计划 Stamp 4 是否计入 Stamp 5 的 96 个月，官方都没写，待 ISD 更新 Stamp 5 页后再处理。
- SRC-095 写受扶养青年"limited periods of Stamp 2 or 2A"，若 ISD 公开酌情标准（时长、在读证明），可把 PD-462 收窄。

## 审核修正（review146-1）

审核结论"需要修改"（6 个问题、2 条风险、2 条建议），按协调员的决定逐条修正。基于 `c0b2a147`。

### 1. 做了什么

| PROGRESS | commit | 内容 |
|---|---|---|
| 1745 | `Docs: 补登临时保护书面答复与 COVID 延期材料，改写 PD-460 至 PD-462、新增 PD-463（review146-1）` | 新登记 SRC-590；SRC-567 补材料；PD-460 至 PD-462 改写，新增 PD-463。 |
| 1746 | `Fix: 爱尔兰临时保护、COVID 延期与受扶养青年按审核意见修正（review146-1）` | 参数、引擎、页面与测试。 |
| 1747 | `Docs: 任务 146 报告补审核修正（review146-1）` | 本节。 |

逐条：

- **问题 1（临时保护的日期分界）**：回原文核对属实。SRC-590 的 2026-02-10 PQ 782 已称"existing policy"是临时许可不计入，并说拟修法明确排除临时保护；2026-10-01 PQ 385 称临时保护期间"is not reckonable for naturalisation purposes. The legislation will be clarified to reflect this position."；SRC-098 Head 9 subhead 1(b)(e)（p18）、Explanatory Note（p19）"move … from being reckonable"、subhead 2 说明（p20）拟不适用于修法生效前已递交的申请。2026-09-30 新闻稿只是复述，不是生效日。改为：去掉 `temporaryProtectionExcludedFrom` 参数与日期分界；临时保护归入待确认类别，严格读法不计、较宽读法计入，决定结论时 `UNKNOWN`，两种读法结论相同时照常给结论；结果说明先写部门口径（明确不计、按此申请很可能被拒），再写 s16A(1) 未写明、草案拟写入并保留已递交申请。PD-460 记全各份材料的差异。政策页去掉"临时保护期间不计入入籍"的更新记录（它没有生效日）。审核给的 prelive 网页地址分别是 section/549 与 section/310，对应开放数据里的 dbsect_557（PQ 782）与 dbsect_322（PQ 385），内容与审核引述一致。
- **过渡计划 Stamp 4**：新增许可类别 `stamp4-tpts`（"Stamp 4（临时保护过渡计划，自批准信日期起）"），入籍按 Stamp 4 自批准信日期起计入（SRC-566）。
- **问题 2（用第九次公告关闭此前的延期）**：属实。参数 `irelandFull2026_11.naturalisation.covidExtensions` 列出九次公告的公布日、到期窗口、延长期限（前四次为延长月数，后五次为延至某日）与是否续接此前已延期的许可，各附 SRC-567 定位；模拟日在某次公告公布日当天及以后，该次延期才计入。延期计入入籍的依据为 PQ 688、PQ 488 与 ISD FAQ Q103；PQ 455 只用于说明 LTR，不再作为入籍依据。
- **问题 3（已被取代的许可；无法确认的延期）**：(a) 另一段许可的起始日晚于旧许可起始日、且不晚于旧许可到期日的，旧许可不补延期；(b) PQ 488 的条件里，时间线能表达的是"延期结束前续上了许可"：延期结束后一天之内有新许可开始的按已确认计入严格读法，其余（没有接上，或接上前已过延期期限）只进较宽读法，决定结论时 `UNKNOWN`（PD-461）。"没有不应续期的理由"仍无法核实，写在说明里。
- **问题 4（A08 与计时口径不一）**：引擎把受扶养青年在递交日适用时的较宽天数交给居住证明检查，A08 与计时用同一读法，有材料支持的天数可能达标时为 `UNKNOWN`。
- **问题 5（未成年入境）**：是否题题面改为"以受扶养青年身份申请（18 至 23 岁，未成年时随家庭合法来到爱尔兰）"，说明列出四项条件（含"未满 18 岁时随家庭合法来到爱尔兰"），要求都符合才答"是"；没有新增入境日期或父母资料字段。
- **问题 6（说明与链接）**：连续居住明细按实际情况写：有 COVID 延期时写"新冠自动延期期间按原许可计入（PD-461）"，评估受扶养青年时写学生期与父母许可覆盖的期间待确认（PD-462），有临时保护时写部门口径与法条未写明（PD-460）；结果页与对比页读同一段文字。政策页引用的每条书面答复都带自己的官方 XML 地址（PQ 688 → dbsect_601，PQ 488 → dbsect_423，PQ 782 → dbsect_557，PQ 385 → dbsect_322）；PQ 455 不再出现在入籍规则的来源里，只在 SOURCES 的 SRC-568 登记。
- **风险 1（由父母许可覆盖的期间）**：新增许可类别 `parent-covered`（"由父母的许可覆盖（未成年或受扶养期间）"）：只在受扶养青年答"是"且年龄符合时进较宽读法，决定结论时 `UNKNOWN`（PD-462）；其他情形不计，Stamp 5 不计。不收集父母资料。旧草稿与旧分享链接不含这个值，照常读回。
- **风险 2（共用辅助函数）**：COVID 延期只用于 s15、s15A 计时；`residenceWithTrips` 只在一般入籍与配偶入籍时把已确认的延期算作出境期间的合法覆盖，未成年人、Irish associations、难民、公共服务路径不再读取；Stamp 5 不使用延期。过渡计划 Stamp 4 在 Stamp 5 里：最早一段 `stamp4-tpts` 自起始日起 90 天（Policy §11.1 的登记期限）只进较宽读法，决定结论时 `UNKNOWN`（PD-463）。
- **建议 1（第四次延期）**：ISD COVID-19 FAQ 2021 年 12 月版 p7 Q9–10 写明有 2020-08-18 的通知，登记进 SRC-567；其窗口（2020-08-20 至 09-20 到期）与延长一个月按前后两次窗口相接推定，写入 PD-461。该 FAQ 的官方地址现在返回 404，快照字节取自 Internet Archive 对官方地址的原样存档，已在 SOURCES 登记备注写明，是否接受由协调员决定。司法部 2022-05-27 声明一并登记。
- **建议 2（问卷数字取参数）**：是否题的年龄范围与到期日提示里的 COVID 年份改为从 `irelandFull2026_11` 取值。

### 2. 怎么验证的

- 引擎：先写测试并运行，确认 6 个失败后再改：`temporary protection is out on the strict reading and in on the wider one, with no date boundary (review146-1 #1)`、`Transition Scheme Stamp 4 counts for naturalisation from the grant letter`、`Stamp 5: days between the scheme grant letter and registration are uncertain (PD-463)`、`each extension counts from the day its notice was published (review146-1 #2)`（含审核复现：2021-06-30 到期、2021-12-01 续上，模拟日 12-16 与 12-17 都为满足）、`a permission replaced before its card expiry is not extended (review146-1 #3)`、`an extension with no later permission is uncertain, not confirmed (review146-1 #3)`；`residence evidence reads student time the same way as the clock (review146-1 #4)` 与 `time covered by a parent's permission counts only on the wider reading (review146-1 risk 1)` 也先失败。`Stamp 5 does not use the extensions` 与 `the COVID-19 extensions do not change the minor route` 改前已通过，作为回归保护（见第 3 段）。一个期望日期按窗口内两个 2 月 29 日改正为 2022-03-02。
- web：`review146-1: the young adult question names entry as a minor, and parent-covered time reads back`、`review146-1: each written answer links to its own record, and PQ 455 is not cited for naturalisation`、`review146-1: the continuous residence detail says when COVID-19 extensions count`，以及改写的旧草稿回读测试。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build` 退出码 0（`<scratchpad>/gate-146-review1.log`）：引擎 6191 通过 1 跳过，game 1616、web 1385、policy-data 67 通过。
- 确认 4516 端口空闲后跑爱尔兰两份 e2e（desktop）：7 passed（`<scratchpad>/e2e-146-review1.log`），已删除 `apps/e2e/test-results`，端口已释放。
- 提交均通过仓库的提交钩子。

### 3. 没做或没验证的

- web 的三个新测试与页面改动同时写成，没有单独在改动前跑一次确认失败。
- 没能构造出"COVID 延期改变未成年人路径输出"的实例：该路径的计数本就扣除出境天数，出境期间的合法覆盖只影响出入境当天，在试过的数据里结果相同。代码已收窄，测试作为回归保护。
- 第 4 次延期的新闻稿仍未取得，窗口与时长是推定的（PD-461）。
- 没有在浏览器里截图做视觉检查。

### 4. 发现与建议（范围外，不实现）

- ISD COVID-19 FAQ 12 月版的官方地址已失效；如需只收官方渠道直取的快照，可在私有库里把该份标为 URL 登记、不存字节。
- 过渡计划 Stamp 4 的续期（每两年）是否同样有批准信到登记的空档，原文没写；目前只对最早一段处理。

## 审核修正（review146-2）

审核结论"需要修改"（4 个问题、1 条风险、2 条建议），上一轮各项已确认。基于 `26b946f6`。

### 1. 做了什么

| PROGRESS | commit | 内容 |
|---|---|---|
| 1748 | `Docs: 登记 COVID FAQ 存档为 dynamic，改写 PD-461 至 PD-463（review146-2）` | SRC-567 里的 ISD COVID FAQ 12 月版快照在状态列标为 `dynamic`，理由是官方地址已返回 404、快照取自 Internet Archive 对官方地址的原样存档，按登记备注人工核对；SRC-566 补 Policy §§11.1–11.2（p14）定位（初版误写为 p13）。PD-461、PD-462、PD-463 按下文改写。 |
| 1749 | `Fix: 爱尔兰 A08 递交日、COVID 延期确认、过渡计划登记日期与父母许可覆盖按审核修正（review146-2）` | 引擎、参数定位、问卷与测试。 |
| 1750 | `Docs: 任务 146 报告补审核修正（review146-2）` | 本节与开头的阅读提示。 |

逐条：

- **问题 1（A08 的日期）**：属实。上一轮由计时函数按"严格读法的最早日期"选读法，A08 实际核对的递交日在结论为待确认时是模拟日，两者不一致。现在计时把受扶养青年的较宽天数与适用年龄区间（18 岁生日至 24 岁生日前一天）一起交出，A08 用它自己核对的递交日判断年龄、选择读法。审核复现（出生 2001-09-01、模拟日 2025-07-01）现为 A08 `UNKNOWN`、路径 `UNKNOWN`。
- **问题 2（延期确认）**：属实。"已确认"收紧为：延期结束后一天之内开始、起始日不晚于模拟日、且是有效居留许可的一条记录（可计入的 Stamp，或与原许可同类的续期；等待国际保护决定、北爱尔兰居住、父母许可覆盖不算许可）。不满足的，延期只进较宽读法，决定结论时 `UNKNOWN`（PD-461）。
- **问题 3（父母许可覆盖）**：属实。选项改为"由父母的许可覆盖（在爱尔兰读中学期间，或此后受扶养并直接升读第三级教育至 23 岁；小学阶段不填）"，许可记录的提示按 Form 8 p5 写明两种可填期间与"小学阶段不填"。引擎不按年龄推断学段（没有官方年龄界线），仍按申报计入较宽读法。
- **问题 4（登记日期）**：（其中"没填时自批准信后第 91 天起""未满 16 岁自批准信日期起"两条推定已被 review146-3 取代，见下节。）属实，且初版把 §11 的页码写错（应为 p14）。许可记录新增选填的"IRP 登记日期"（只对过渡计划 Stamp 4 有意义）。Stamp 5：填了登记日期的，严格读法自登记日期起计入，批准信到登记之间只进较宽读法；批准信日期时未满 16 岁（§11.2 不须登记，按出生日期判断）的，自批准信日期起计入；都没有的，最早一段严格读法自批准信后第 91 天起（§11.1 的 90 天期限），此前只进较宽读法。入籍仍自批准信日期起计入。审核的例子（2026-10-15 获批、2026-11-01 登记）Stamp 5 最早 2034-11-01。
- **风险（2022-05-31 之后的续期凭证）**：不建模。PD-461 补记司法部 2022-05-27 声明的安排（及时申请续期、凭申请凭证继续合法居留）与"是否计入入籍未说明"，这段时间仍按空档处理。
- **建议 1（摘要指出实际原因）**：入籍较宽读法摘要按实际存在的原因列出 PD：Stamp 1A／"其他"→ PD-114，临时保护 → PD-460，未确认的 COVID 延期 → PD-461，受扶养青年的学生期或父母许可覆盖期 → PD-462。Stamp 5 摘要按原因列出"其他"类许可（PD-114）、临时保护（PD-460）、过渡计划 Stamp 4 登记前的日子（PD-463）与空档累加（PD-118）。Stamp 5 计时项的待确认细节也按计时结果给出，不再固定为 PD-114。
- **建议 2**：报告开头加阅读提示，说明初版的两处统一分界已被审核修正取代。

### 2. 怎么验证的

- 引擎：先写测试、确认失败后再改。失败的有：`A08 judges age on the filing date it checks (review146-2 #1)`；延期确认表里 `a student permission`、`waiting for a protection decision`、`a renewal still to come`；`the wider reading names the COVID-19 extension, not PD-114 (review146-2 suggestion)`；`Stamp 5 counts the scheme Stamp 4 from the IRP registration date`、`without a registration date, Stamp 5 counts from 90 days after the grant letter and names PD-463`、`a child under 16 on the grant letter need not register: Stamp 5 counts from the letter`。延期确认表里 `the same Stamp renewed`、`another reckonable Stamp` 与 `nothing after it` 改前已通过，作为对照。上一轮的 `each extension counts from the day its notice was published` 中 2020-12-22 的用例按新规则改写：后续许可尚未开始，延期只进较宽读法，严格最早日期不变、较宽日期提前并点名 PD-461。
- web：`review146-2: the parent-covered option follows Form 8 p5, secondary school only`、`review146-2: a scheme Stamp 4 keeps its IRP registration date, and an old draft without it reads as blank`。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build` 退出码 0（`<scratchpad>/gate-146-review2.log`）：引擎 6202 通过 1 跳过，game 1616、web 1387、policy-data 67 通过。
- 确认 4516 端口空闲后跑爱尔兰两份 e2e（desktop）：7 passed（`<scratchpad>/e2e-146-review2.log`），已删除 `apps/e2e/test-results`，端口已释放。
- 提交均通过仓库的提交钩子。

### 3. 没做或没验证的

- "由父母的许可覆盖"是申报口径：引擎相信申请人只按 Form 8 填了中学及此后受扶养、直接升读第三级教育的期间，不按年龄核对学段。
- 2022-05-31 之后凭续期申请凭证继续合法居留的期间不建模，按空档处理（PD-461）。
- 已填登记日期时，批准信到登记之间的日子仍只进较宽读法（Stamp 5 是否计入这段没有写明，PD-463），所以审核例子的结论是最早 2034-11-01 的未来日期，摘要另列较宽日期。
- web 的两个新测试与文案改动同时写成，没有在改动前单独跑一次确认失败。
- 没有截图做视觉检查。

### 4. 发现与建议（范围外，不实现）

- （已补，PROGRESS 1751）"IRP 登记日期"原先对每一行许可都显示。现在只在该行选了过渡计划 Stamp 4 时显示：问卷原有的条件显示只按所选路径（`paths`），行内字段没有按同行答案显示的机制，按改动最小的方式给字段定义加了 `when`（同一记录里某个答案等于某值时才显示），问卷渲染、提交校验和整理答案（分享链接、评估请求都经过它）共用这一判断。其他类别的行即使带有这个值也不显示、不进分享链接与评估请求；旧草稿与旧分享没有这个字段，不受影响。测试 `review146-2: the IRP registration date is asked only on a scheme Stamp 4 row and stays out of other rows` 去掉条件时失败、加上后通过；验证跑了 `pnpm lint && pnpm typecheck`、web 包测试（1388 通过）、爱尔兰引擎测试（217 通过）与爱尔兰两份 e2e（7 passed，`<scratchpad>/e2e-146-review2b.log`），未再跑完整验收。

## 审核修正（review146-3）

审核结论"需要修改"（3 个问题、1 条风险、1 条建议），都在过渡计划 Stamp 4 与 Stamp 5 的登记日期上；第二轮的 A08、COVID 确认、Form 8 提示已确认。基于协调员合入 main 后的 `1303b5f9`。协调员改正了上一轮自己给的口径：review146-2 中"没填登记日期时严格读法自批准信后第 91 天起""未满 16 岁自批准信日期起"两条推定没有依据，本节取代。

### 1. 做了什么

| PROGRESS | commit | 内容 |
|---|---|---|
| 1752 | `Fix: 过渡计划 Stamp 4 在 Stamp 5 里只凭登记日期计入，登记日期只为 Stamp 5 询问（review146-3）` | 引擎、参数、问卷、测试与 PD-463。 |
| 1753 | `Docs: 任务 146 报告补审核修正（review146-3）` | 本节与开头阅读提示。 |

- **问题 1（缺少登记证据的期间进了严格结果）**：属实。SRC-097 凭护照印章或 IRP 计算 Stamp 5 的居住期；SRC-566 Policy §11.1（p14）的 90 天是登记期限、§11.2（p14）是未满 16 岁的登记豁免，都不证明这段时间可计入。改为：填了 IRP 登记日期的，严格读法自登记日期起计，批准信至登记之间只进较宽读法；没填的（包括按 §11.2 不须登记的未满 16 岁者），自批准信日期起的整段只进较宽读法，决定结论时 `UNKNOWN`（PD-463 改写，写明登记期限与豁免都不构成可计入的证明）。引擎不再读取出生日期（`IeRequest.dateOfBirth` 已删去）。入籍不变，仍自批准信日期起计入。
- **问题 2（只做入籍时仍收集登记日期）**：属实。"IRP 登记日期"同时按路径（`paths: ['IE-STAMP5']`，同时评估全部路径时也包含 Stamp 5）与本行许可类别（`when`）显示；只选入籍时不显示，也不进分享链接与评估请求。
- **问题 3（16 岁硬编码）**：登记年龄 `schemeRegistrationAge: 16` 与 90 天一起放进 `irelandFull2026_11.naturalisation.temporaryProtection`，附 SRC-566 Policy §§11.1–11.2（p14）定位。新口径下引擎不再按年龄判断，这个参数只用于问卷提示。
- **风险（登记日早于批准信日期）**：复用现有的日期先后校验，新增一对 `from`／`registeredOn`，早于批准信日期的登记日报"日期顺序"错误。
- **建议（摘要按真正的原因）**：做了。入籍"此前累计居住"按较宽口径计时，摘要也列出实际原因（如未确认的 COVID 延期 → PD-461），不再只写 PD-112、PD-113；Stamp 5 摘要只在许可之间确有空档时列 PD-118。

### 2. 怎么验证的

- 先写测试、确认失败后再改。失败的有：`Stamp 5 counts the scheme Stamp 4 from the IRP registration date`（加了"无空档不列 PD-118"的断言）、`without a registration date the scheme Stamp 4 is not counted on the strict reading (review146-3 #1)`（含审核复现：成年、登记日留空、模拟到 2035-01-13 不得 `MET`）、`Stamp 5 counts a scheme Stamp 4 from the recorded registration even for a child`（审核复现：获批时未满 16 岁、登记日 2028-01-04，2034-10-15 不得 `MET`、2036-01-04 `MET`）、`a COVID-19 extension that only decides the earlier years is named in the summary (review146-3)`、`review146-3: the IRP registration date is asked only when Stamp 5 is assessed, and not before the grant letter`（只选一般入籍时不显示、不进分享与评估请求；登记日早于批准信报错；提示取参数里的年龄）。`a registration date years after the letter counts from that date (review146-3 #1)`（成年人）改前已通过。上一轮把推定写成预期的两项测试已改正：没填登记日期的用例改为 `UNKNOWN`、无严格最早日期；"未满 16 岁自批准信起算"的用例删去，由上面的未满 16 岁用例取代。review146-2 的两个 web 测试改为在评估 Stamp 5 时检查。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build` 退出码 0（`<scratchpad>/gate-146-review3.log`）：引擎 6301 通过 1 跳过，game 1617、web 1415、policy-data 67 通过（合入 main 后的数字）。
- 确认 4516 端口空闲后跑爱尔兰两份 e2e（desktop）：7 passed（`<scratchpad>/e2e-146-review3.log`），已删除 `apps/e2e/test-results`，端口已释放。
- 提交均通过仓库的提交钩子。

### 3. 没做或没验证的

- 过渡计划 Stamp 4 每两年续期后的登记，原文没写如何影响 Stamp 5；现在每一行都按自己的登记日期处理，没填即整段待确认。
- 没有截图做视觉检查。

### 4. 发现与建议（范围外，不实现）

- 无。

## 审核修正（review146-4）

审核结论"需要修改"（2 个问题、1 条风险、2 条建议）；第三轮的 Stamp 5 计时修正已确认。基于协调员合入 main（含葡萄牙）后的 `7eae4fa1`。

### 1. 做了什么

| PROGRESS | commit | 内容 |
|---|---|---|
| 1754 | `Fix: 隐藏的登记日期不再参与校验，Stamp 5 空档与过渡计划逐行登记按审核修正（review146-4）` | 问卷校验、引擎、测试与 PD-463 一句。 |
| 1755 | `Docs: 任务 146 报告补审核修正（review146-4）` | 本节。 |

- **问题 1（隐藏字段仍阻止提交）**：属实。逐项校验已按 `shownField(field, draft, record)` 跳过隐藏字段，但"日期先后"校验在循环外单独运行，没有跟上。现在先后校验也用同一判断：成对的两个字段任一因路径或同行答案隐藏，就不比较。核对了 `when` 的三处用法：问卷渲染（`IrelandFieldsView` 传入同一行的答案）、提交校验（逐项与先后两处）、整理答案（分享链接与评估请求经过的 `prune`）现在都用同一个判断。
- **问题 2（学生许可打断时摘要缺原因）**：属实。"有没有空档"原先看的是有没有任何许可，学生许可把 Stamp 5 可计时间的中断掩盖了。现在按较宽读法里可能计入 Stamp 5 的期间判断：两段之间有不计入的日子（学生许可也算）才列 PD-118。另加保护：Stamp 5 摘要原因列表为空时不输出这句；入籍摘要的"计入了待确认的期间"同样在没有原因时不输出。
- **风险（前一段盖掉续期行）**：属实。现在每条过渡计划记录各自判断：有登记日期的，自登记日期起到该行的末日（末日留空时按下一行推断，与其他许可相同）计入严格读法，再把各行的可计天数合并；没有登记日期的行不再影响别的行。
- **建议**：Stamp 5 说明里的"未满 16 岁"改为取 `schemeRegistrationAge`；`apps/web/test/ireland.test.tsx` 末尾多出的空行已删，`git diff --check origin/main...HEAD` 无输出。

### 2. 怎么验证的

- 先写测试、确认失败后再改：`a student permission between two Stamp 4s is a gap for Stamp 5 (review146-4 #2)`（审核复现，中英文都断言含 PD-118、不出现空括号与"若，"）、`an unregistered first scheme row does not hide a registered renewal (with its end date)` 与 `(with its end date left blank)`（严格最早日期 2036-10-14）、`review146-4: a hidden IRP registration date does not block the step`（可见时报日期顺序错误；(a) 改成普通 Stamp 4、(b) 只选一般入籍后不再报）。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build` 退出码 0（`<scratchpad>/gate-146-review4.log`）：引擎 6308 通过 1 跳过，game 1617、web 1420、policy-data 67 通过。
- 确认 4516 端口空闲后跑爱尔兰两份 e2e（desktop）：7 passed（`<scratchpad>/e2e-146-review4.log`），已删除 `apps/e2e/test-results`，端口已释放。
- 提交均通过仓库的提交钩子；`git diff --check origin/main...HEAD` 无输出。

### 3. 没做或没验证的

- 没有截图做视觉检查。

### 4. 发现与建议（范围外，不实现）

- 无。
