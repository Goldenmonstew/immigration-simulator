# 规则集版本化流程（任务 4.7，2026-11-04）

Statement of Changes 落地时怎么把新规则引入引擎而不弄乱旧结论。只写流程与约定，不预先实现任何版本切换代码（用户决定：等 12 月的 Statement of Changes 真正提交后再开实现任务）。任务 4.8 已实现其中需要代码支撑的机制（`RULE_SET_IDS`、`effectiveFrom`、`withRuleSet`、`PARAMETERS`、`basedOn`、`evaluate` 的 `registry` 参数），没有新增真实规则集，见 `docs/contracts.md` §13。

## 1. 现状

- 两个规则集：`current-law-2026-11`（`kind: 'LAW'`、`status: 'CURRENT_LAW'`）与 `earned-settlement-2026-11`（`kind: 'ANNOUNCED'`、`status: 'ANNOUNCED_NOT_IN_FORCE'`），定义在 `packages/engine/src/evaluate.ts` 的 `RULE_SETS`；ID 的唯一入口是 `packages/policy-data/src/types.ts` 的 `RULE_SET_IDS`（`RuleSetId` 由它推导），`RULE_SETS`、`RULES`、`PARAMETERS` 都按它建键（4.8）。
- 每个规则集一个参数文件（`packages/policy-data/src/parameters/<rule-set-id>.ts`，`ruleSetId` + `asOf` + `values`，每个值带 `SRC-xxx` 定位），规则在 `meta.ruleSetId` 上归属规则集，fixtures 的 `expected.ruleSetId` 指明断言哪一栏。
- web 的 `apps/web/lib/policy.ts` 把 `RULE_SETS` 的全部值当作结果页的栏，`policyAsOf` 取 `earnedSettlement2026_11.asOf`；结果页两栏的标题与徽章来自 `kind` / `status`。
- `RuleSet.status` 已预留 `'IN_FORCE_FUTURE_VERSION'`（已立法、未生效），此时 `effectiveFrom` 必填（4.8）。
- 时间表（SRC-002 / SRC-003）：Immigration Rules 的修改自 2026-12 起分批提交（laid），2027-01 起陆续生效，2027–2028 还有后续批次；具体生效日以届时的 Statement of Changes 为准，在它出现前引擎把生效日视为 `UNKNOWN`。

## 2. 触发与发现

每周来源核对（`node packages/policy-data/scripts/check-sources.mjs`，在私有快照库的 **Check sources** 工作流里每周一 06:00 UTC 运行，结果同时写进 job summary）把登记表每个快照的官方 URL 重新抓一遍，与快照分两层比较：

1. **字节**：不做任何归一化，连换行符也不统一。完全一致 → `unchanged`；这是唯一会得出 `unchanged` 的情况。
2. **读者看到的内容**：只对 HTML、data.oireachtas.ie 的 XML（只比文字节点）和 Hansard、书面问答、GOV.UK Content API 的 JSON 做这一层；PDF、其他 XML、纯文本和其他 JSON 只按字节比较，只有 `unchanged`／`changed` 两种结果。
   - 文字不同 → `changed`；
   - 文字相同但字节不同 → `markup-only`。

   HTML 的文字这样取：
   - **编码**：两份页面各自确定编码后分别严格解码。旧快照用它自己的 BOM 或 `<meta charset>`；新响应用 BOM、HTTP 头、它自己的 `<meta charset>`；都没有时，用脚本里为该站点登记的编码（`siteEncodings`，目前只有 www.pgdlisboa.pt：页面不声明编码，HTTP 头为 iso-8859-1），再没有就按 UTF-8。任一方解不了，就按字节比较，不同即 `changed`。
   - **逐词通读的文字**：取整个文档的全部文字。只去掉注释，以及 `script`、`style`、`noscript`、`template` 的内容；站点导航、页头、页脚、SVG 里的文字都算。解码实体（只解一层，`&amp;euro;` 显示为字面的 `&euro;`，与 `€` 不同），去掉零宽字符，再从头到尾拆成词：连着的字母和数字算一个词，其他符号各算一个词，空白和标签只当分隔。链接在词中间开始或结束的不拆词（`77</a>a` 读作 77a）。所以字句和次序不变，只是在别的标签处断开的（例如把引文改成链接），是 `markup-only`；词并在一起或拆开的（`may be` 变 `maybe`，`1500` 变 `15 00`）是 `changed`。每个 `<td>`／`<th>` 都占一个位置，空单元格也算，文字从一个单元格移到另一个（包括相邻的空单元格）仍是 `changed`。`textarea`、`title` 里的 `<` 按文字处理，不当作标签；内层多出来的 `<body>`／`</body>` 不会截断比较。
   - **版权声明的年份**：同一段文字里跟着 © 的年份不比较，如 "© 2026"、"© 1996-2026"、"© Crown copyright 2026"、"2026 ©"。© 与年份之间只能隔着权利人的名称，不能隔着句号等标点；写在 © 前面的，只认排在这段文字开头的年份。别处的年份照常比较，包括同一句声明里后面的更新日期。
   - **藏在页面数据里的正文**：immi.homeaffairs.gov.au 的多数页面把正文以 JSON 放在隐藏字段里，由脚本显示，HTML 里只有页头、页尾和更新日期。对这个站点，JSON 里的全部文字（含其中的 HTML）也取成文本节点一起比较；JSON 解析不了时报 `changed`，明细写"无法解析正文"。
   - **已登记的动态部分**（脚本里的 `renderedElements`）：每条限定一个站点、一个按真实 `id`／`class` 属性选定的元素，只把该元素文字里符合登记模式的部分去掉（日期、时间、计数、版本说明、处理时长、表格跳转链接的文字等），元素里其余文字照常比较；bmas.de 页面日期 `<time>` 里的月名不去掉，而是把德文、英文两种写法读作同一个月，日、年与月份本身照常比较。例如 BAMF 标题旁 `span.c-meta` 只略过日期，格式和主题仍比较；laws-lois 的 `p#assentedDate` 只略过 "current to <日期>"，"last amended on" 之后的修订日期照常比较。站点外壳里每周都变的文字，也只能这样按站点、按元素登记（写明理由），例如 BAMF 全站轮换的弹出横幅 `div#infobanner`、SEPE 的主菜单 `nav.se-navmain` 整段不比；或把来源标成 `dynamic`；不按标签整体剥离外壳。

代价是：站点导航或页脚文字变化，也会报 `changed`。这是有意的取舍，宁可误报红灯，不让正文文字的改动降级。

登记的是固定版本的法规，官方出了新版本，登记网址的内容也不变，上面两层都报不出来。所以每次运行另外逐行核对 `docs/SOURCES.md`「法规版本核对」，见 §2.1。

| 结果 | 含义 | 是否让本次运行失败（退出码 1） |
|---|---|---|
| `unchanged` | 原始字节与登记的快照完全一致；法规版本值与登记值相同的行也计在这里 | 否 |
| `changed` | 文本节点序列变了；只按字节比较的来源（PDF、其他 XML、纯文本、其他 JSON）是字节变了。跳转到其他地址的会在明细里写出跳转目标 | 是 |
| `new law version` | 「法规版本核对」里某一行现在的版本值与登记值不同，或者正则没有匹配到内容（取不到版本值）。单独成组，排在报告最前，写出登记值、现值和地址 | 是 |
| `markup-only` | 文字没变，但字节有变化：标签结构、属性、内嵌脚本或数据、引文改成链接、链接地址与锚点（如 `#page=7` 改 `#page=8`）、表格跨列、`ol`／`ul` 互换、换行符、或者只是 © 后的年份或已登记的动态部分（日期、时间、计数、轮换的横幅或菜单等）变了。可能包含结构性改动。按站点合并成一行计数，加 `--markup-details` 列出每个快照 | 否，告警；按站点抽查 |
| `register mismatch` | 登记表与快照不一致：登记的 SHA-256 缺失或格式错误（不是 64 位小写十六进制）、快照文件不存在、快照的 SHA-256 与登记不符、登记里找不到该快照的 URL | 是 |
| 地址失效（`fetch failed` 的一组） | HTTP 404／410（跳转后才 404／410 的写出最终地址），或 PDF 地址返回的内容不以 `%PDF-` 开头（写出跳转目标）。单独成组 | 否，告警，但要人工处理 |
| `fetch failed`（其余） | 其他非 200 响应（含 AWS WAF 的 202 质询）、超时、TLS、DNS 等，以及返回了人机验证页（标题是验证页标题，或者有不在注释里的验证脚本／iframe、且除此之外页面正文没有任何文字）。非 200 响应带 `cf-mitigated: challenge` 头或正文就是验证页的（如 Cloudflare 托管质询的 403），原因也记为"人机验证页"，不记 HTTP 状态码。www.pgdlisboa.pt 数据库查询失败时会以 200 返回只有一行 "A query falhou!" 的页面，也归在这里。按站点与原因合并成一行，列出涉及的 SRC | 否，告警 |
| `dynamic` | 登记表标为无法自动核对的来源，只做本地一致性检查 | 否 |

另有两种情况直接以退出码 1 结束：仓库根没有 `policy-sources/`（快照库未克隆，任务 122-A 的约定）；没有任何一条来源完成联网比较（断网、被整体拦截，或登记表里没有可联网核对的来源，例如没有 SRC 行或全部是 `dynamic`；汇总前有一句说明，本次结果无效）。快照文件存在与 SHA-256 一致的本地检查不依赖网络，每次都做。脚本不记跨周状态：同一个地址连续几周失效，每周都只会出现在告警里。

1. **红灯**（`changed`、`new law version`、`register mismatch`、快照目录缺失或零比较）就要有人看：`new law version` 按 §2.1 处理；`changed` 先在浏览器里打开该 URL 对照快照，确认改了什么；属于规则相关的变化按下面 §3 登记新快照，例如某个 Appendix 的正文变化，或 gov.uk "Statement of changes to the Immigration Rules" 出现新的 HC 编号（SRC-011 / Content API 的 `change_history` 也能看到）。只是导航、页脚、公告条这类站点外壳文字的变化，也要刷新快照与登记，让下周回到绿灯；同一处外壳文字每周都变的，按上面的办法登记站点级、元素级的动态部分，或标 `dynamic`。
   - laws-lois 条文页（SRC-075 等）的法案级"last amended on"日期照常比较：整部法案另有 XML 快照（SRC-260／261）核对，但条文页的修订日期变了也应报红，提示去看整部法案。
2. **告警**不让运行变红，但要处理。`markup-only`：按站点抽查几个（`--markup-details` 列出明细），看是否只是改版、脚本或统计代码；发现结构性改动（列表编号、表格、链接指向的文件或页码）就按内容变化处理并刷新快照。`fetch failed`："地址失效"一组每次出现都要有人跟进，找到新地址后改登记的 URL（必要时重新抓快照），官方确已撤下的在登记备注里写明；其余告警同一站点连续几周出现时再处理，只能在浏览器里访问、对运行器整体拦截或每次重新生成的来源，标成无法自动核对。
   - 只拦 GitHub 的运行器、本机读得到的站点，每周核对后在本机补查一次，再下"没有变化"的结论。2026-12-28 那次要补查的有 www.pgdlisboa.pt 的 5 行版本值，以及 www.gesetze-im-internet.de、www.verwaltungsvorschriften-im-internet.de、service.berlin.de、aspe.hhs.gov、inclusion.gob.es 和 www.tribunalconstitucional.pt；SRC-100（AufenthG）的新修订就是本机补查时才发现的。
   - fam.state.gov 的 https 端口没有响应，脚本改用 http，运行器和本机都读得到；哪一周又读不到，同样在本机补查。
3. **标成无法自动核对**：在 `docs/SOURCES.md` 该行"状态"列加 `dynamic（理由）`，例如 `archived；dynamic（只能在浏览器里访问）`；只涉及该行部分快照时，在括号里写出这些快照，例如 ``dynamic（`policy-sources/<文件名>`：每次重新生成）``（理由里不要再用全角右括号）。这类来源要按理由里说的方式定期人工核对；本机能抓到、只是运行器抓不到的站点不要标，留在告警里。
4. **更新快照与登记**：新快照文件按 `YYYY-MM-DD-<slug>.<ext>` 命名，提交到私有快照库（不进公开仓库，旧文件不删）；公开仓库只改 `docs/SOURCES.md` 该行的快照文件名、SHA-256、抓取日与"登记备注"。登记前用 `shasum -a 256` 核对 SHA-256，再在本机跑一次核对脚本确认该行回到 `unchanged`。
5. 先登记，再判断影响面；不要在确认来源前改任何规则。
6. **更新核对日与例外清单**：一次来源核对分拣、处理完后，把各国显示中的规则集的 `asOf` 改为核对那天；还有内容变化没处理完的国家保留原日期。
   - 当天没能核对、而显示中的规则以它为依据的官网，写进该国 `CountryPolicy` 的 `uncheckedSites`（`apps/web/lib/<国家>-policy.ts`）；重新核对过的站点从清单里删去。
   - `checkedOn` 先对该站每一页取"最近一次比较成功的日子"与抓取日中较晚的一个，再取各页中最早的。
   - 内容不会再变的不列：已撤下只留存档的文件、有固定版本的历史公报与判决、固定版本的欧盟法规合并文本。
   - 新西兰父母类担保收入的中位数表（SRC-243 F4.35.5.1）最后一行没有截止日，核实到哪天单列在 `parentMedianIncomeVerifiedThrough`：在那之后结束的收入期为待确认。当天核对过、没有新一行的，把它一起后移到核对日；有新一行的，先补进 `parentMedianIncome`。
   - 改完跑 `pnpm baselines:update`，差异应只有日期。

### 2.1 法规版本核对

2026-12-21 发现漏了两件大事：澳大利亚打分改革（F2026L01742）和葡萄牙国籍条例修订（DL 234/2026）。两部法规登记的都是固定版本，网址内容没变，每周核对一直是 `unchanged`。

`docs/SOURCES.md`「法规版本核对」给这类法规各写了一个官方查版本的地址、取值正则和登记值，各国的值怎么读写在该节各国的开头。每行抓取前停 2 秒；抓取失败的，在同一站点其他地址之后再试一次，仍失败才记为 `fetch failed`（葡萄牙 PGDL 的网站请求太密会断开连接，它自己的数据库查询偶尔也会失败）。

报 `new law version` 时：

1. 打开报告里的地址，看多出来的是哪部修订法规、哪天生效，有没有改到我们引用的条文（引用了哪些见登记备注）。
2. 改到了，按 §3 登记修订法规或新的合并版，再判断影响面。没改到，在登记备注写一句"有更新、不影响结论"，不用重抓快照。
   - 澳大利亚的收费条款要当周处理：网站在下一次年度调整（`auCharges.nextIndexation`）之前一直按现行费率给结论，中途改动靠这里发现。没改到收费的，把 `auCharges.verifiedThrough` 后移到核对日。
3. 两种情况都把该行的登记值改成报告里的现值，并更新说明。澳大利亚、日本的地址带起始日期，可以一起改成新的现行版日期，让值短一些。
4. 明细写"取不到版本值"的，先在浏览器里打开地址：可能是官网改版，也可能是法规状态变了，正则不再匹配（例如爱尔兰的行政法规被废止、葡萄牙的法律第一次被修订）。按实际情况改地址、正则或登记值。

以后登记固定版本的法规时，官方有脚本能正常访问、返回小、同一天抓两次值相同的接口或目录页的，同时在表里加一行；没有的，写进 §2.2。

### 2.2 没有接口、要人工定期看的来源

每月第一次处理核对结果时一起看；写明月份的只在那个月看，写明每周的每次处理核对结果时都看。

| 国家 | 来源 | 为什么不能自动核对 | 怎么看 | 频率 |
|---|---|---|---|---|
| 英国 | BN(O) 审理指南（SRC-861） | 每版换一个新的 PDF 地址，旧地址的内容不变 | [发布页](https://www.gov.uk/government/publications/hong-kong-british-national-overseas-route)的版本号；现登记 v15.0（2026-10-08） | 每月 |
| 英国 | BN(O) 定居的英语改为 B2（SRC-862，PD-728）、新的犯罪记录要求（SRC-864，PD-729） | 现在只有议会答复里的预计时间；规则一改，每周核对会报 SRC-020 有变化，但到期没有改就不会报 | 看 2027 年 3 月的 Statement of Changes 有没有改 Appendix Hong Kong BN(O)；没有就查最新的书面答复，改 `hongKongBnoEnglishRulesChangeMonth`、`hongKongBnoEnglishB2FromMonth` | 2027 年 4 月 |
| 爱尔兰、新西兰、美国、德国 | irishimmigration.ie、www.govt.nz、www.legislation.govt.nz、travel.state.gov、www.make-it-in-germany.com 上登记的现行页面 | 每周核对的脚本打不开，返回人机验证，不绕过 | 在浏览器里把每页各存一份，用 `check-sources.mjs` 的 `normalizedHtml` 与快照比文字，变了的按内容变化处理；没核对到的站点按 §2 第 6 条写进 `uncheckedSites`。上次核对 2026-12-22，都核对到了；2026-12-29 没有重做，前四个站点已写进 `uncheckedSites`（make-it-in-germany 的页面没有显示中的规则引用）。fam.state.gov 由脚本改用 http 每周核对，justica.gov.pt 的 3 页网站不再依赖（任务 281）。美国移民签证的三页 2026-12-27 存回，各看一件事：SRC-865 看 75 国暂停签发是不是仍不再有效，法院命令若被推翻，这一页会变，要改提示 `US-ISSUANCE-PAUSE`、政策变更日志和 PD-731；SRC-866 看面谈安排在哪里；SRC-867 的月份表每月都换，只比说明文字，留意使领馆营业状态的说法（PD-730） | 每月 |
| 葡萄牙 | 临时保护证件的延长（SRC-874，PD-755） | 每次延长另发一份部长会议决议，地址是新的；现延到 2027-03-04，欧盟已延到 2028-03-04 | 在 diariodarepublica.pt 查延长 "títulos de proteção temporária" 的新决议；有了就登记，并改 `temporaryProtectionUntil` | 2027 年 2、3 月每周，之后随新的截止日 |
| 葡萄牙 | www.gov.pt 的入籍页（SRC-859） | 正文由脚本显示，HTML 里看不到，每周核对比不出变化 | 在浏览器里打开，看年限、条件与申请方式有没有变 | 每月 |
| 德国 | 下一年数额：养老保险缴费上限（SRC-425）、内政部蓝卡与专业人才工资公告（SRC-420、425） | 每年各发一份新文件，没有可以查版本的接口 | recht.bund.de 与 bundesanzeiger.de | 每年 12 月 |
| 德国 | 基本生活标准（SRC-426） | 每次调整发一份新条例；现行数额用到 2028-06-30，下次调整在 2028-07-01（SGB XII § 134） | [RBEG 2027 进度页](https://www.bmas.de/DE/Service/Gesetze-und-Gesetzesvorhaben/regelbedarfsermittlungsgesetz-2027.html)：通过后核对沿用期内的数额、生效日和 § 134 有没有改；2028 年的调整条例在 recht.bund.de，最迟 2028-04-30 定（SGB XII § 40） | RBEG 2027 公布前每月；2028 年 5 月 |
| 德国 | gesetze-im-internet.de 上不在「法规版本核对」表里的法律（SRC-102、103、413、423、424、426、433、436） | 登记的是现行地址，但每周核对的运行器经常连不上（`connect timeout`） | 在本机跑一次 `check-sources.mjs`（§2 第 2 条） | 每周 |
| 希腊 | 移民法典、国籍法典、总统令与部长决定（SRC-086–088、350–363、370、375、378、379、671、847） | 政府公报只有各期原文，没有合并版；search.et.gr 的关联查询不全，移民法典（ΦΕΚ Α΄ 81/2023）名下没有列出已登记的 Α΄ 49/2024、17/2026、90/2026 | 在 search.et.gr 按法规编号检索之后的公报 | 每月 |
| 希腊 | 法定最低工资（SRC-363） | 每年一份新的部长决定；现行数额只用到 2027-03-31，之后待确认（PD-694） | 同上 | 2027 年 3 月；此后每年 12 月（劳动法典第 141 条第 11(β) 项） |
| 希腊 | 待批期间出入境的年度决定（SRC-846，结果页提示） | 每年一份新的部长决定，现行的用到 2027-12-31 | 同上 | 每年 12 月 |
| 加拿大魁省 | 移民法规（SRC-278） | 登记的是公报原文；legisquebec.gouv.qc.ca 拒绝脚本访问（HTTP 403） | Gazette officielle du Québec 第 2 部分目录 | 每月 |
| 加拿大魁省 | 下一年的费用、担保收入表与自足数额表（SRC-273、275、830） | 费用表每年另发一份，地址是新的；自足金合同附表与担保收入页在原地址换成新一年的数，每周核对会报内容变化 | 正式通知登在年底一期 [Gazette officielle du Québec 第 1 部分](https://www.publicationsduquebec.gouv.qc.ca/gazette-officielle/partie-1-avis-juridiques/)的 Avis d’indexation，费用和附件 B、C、D 都在里面（2027 年的见 SRC-830）；[MII 的 NPI 目录页](https://www.quebec.ca/gouvernement/ministeres-organismes/immigration/publications/guide-procedures-immigration/notes-procedures-immigration)（SRC-856，每周核对会报它的变化）登出 2027 年的 “Indexation des barèmes” 后，按 PD-680 复核几格 | 每年 12 月中旬至 1 月初 |
| 加拿大 | 埃博拉暂停令的延期（SRC-831） | 每次延期另发一份修订令，登在新一期公报 | [Canada Gazette 第一部分](https://gazette.gc.ca/rp-pr/publications-eng.html)的移民部公告；现到 2027-02-25，延期就改 `ebolaVisaSuspension` | 2027 年 2 月，之后随新的截止日 |
| 加拿大 | 入籍的豁免理由页（SRC-263 c） | 2026-12-29 起旧地址 404，官网自己的链接也还指着旧地址，快照标了 `dynamic`，每周核对不会报 | 看[成人申请材料](https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-citizenship/adult-minor/how/adult-forms-documents.html#waiver-documents-details) “Waiver (exemption) documents” 一节里的 “Check if you qualify for a waiver” 指到哪里；有了新页就比对豁免理由、换登记 | 每月 |
| 加拿大 | Express Entry 新轮次（SRC-833） | 每一两周就有一轮，放进每周核对会经常变红，所以两份轮次数据的快照标了 `dynamic`；没登记的轮次在网站上按已核对的指令给结论，新条件只能靠这里发现 | [轮次一览](https://www.canada.ca/en/immigration-refugees-citizenship/corporate/mandate/policies-operational-instructions-agreements/ministerial-instructions/express-entry-rounds.html)：逐轮看类别、最低分、并列时间和当轮指令，没有新条件就补登记并后移 `caRoundsRegisteredThrough`（PD-246）；有新条件的先改规则 | 每周 |
| 马来西亚 | 联邦宪法修订与 Act 155（SRC-501–504） | lom.agc.gov.my 的修订表是 POST 请求返回的加密数据 | 浏览器打开 LOM 的联邦宪法页与 Act 155，看修订表和 A1752 是否生效 | 每月 |
| 马来西亚 | 现有外籍人士怎么适用就业准证雇佣期上限的过渡规定（PD-700） | 内政部说另行公布，到 2026-12-22 没有查到 | [ESD 公告页](https://esd.imi.gov.my/portal/latest-news/announcement/)的新公告 | 每月 |
| 马来西亚 | GBS 母语岗位按旧门槛审理的过渡（SRC-855，PD-723） | 现写到 2027-06-01；延期会另发公告，不改已登记的那一页 | [MDEC 外籍人士公告](https://www.mdec.my/expats-announcements)：延期就改 `category3Pay.gbsUntil` | 2027 年 4、5 月 |
| 爱尔兰 | ISD 的家庭团聚收入表（SRC-386、387，PD-331） | irishimmigration.ie 拒绝脚本访问；2027 年表还没看到，网站先按 Working Family Payment 限额推算 | 浏览器打开家庭团聚政策的收入表，看到 2027 年的就替换推算数 | 2027 年 1 月；此后每年 1 月 |
| 爱尔兰 | 就业许可最低报酬（SRC-393、394、829，PD-328） | 每次调整发一份新条例；现行数额只确认到 2027-01-31 | 就业部的[许可更新页](https://enterprise.gov.ie/en/what-we-do/workplace-and-skills/employment-permits/latest-updates/)和 MAR 总览；没有新规定就把 `iePermitPayConfirmedThrough` 往后移 | 2027-02-01 之前；之后每月 |
| 葡萄牙 | PGDL 没有收录的部令和法令（SRC-473、477、479、480、489、490、546）；国籍法、国籍条例、外国人法在 PGDL 收录前的新修订 | diariodarepublica.pt 靠 JavaScript 显示，PGDL 又比公报晚 | 浏览器打开 diariodarepublica.pt 上该法规的页面，看后续修改 | 每月 |
| 葡萄牙 | 下一年最低工资（SRC-474） | 每年一份新法令 | 同上 | 每年 12 月 |
| 葡萄牙 | 2027 年预算法的投资居留 ARI 条款（SRC-844，PD-584） | 总统 2026-12-23 已宣布签署（SRC-857），等公报公布 | files.diariodarepublica.pt 第一系列各期及副刊的目录 | 公布前每周；公布后改为现行法 |
| 美国 | HHS 贫困线（SRC-304） | 每年 1 月一份新公告 | Federal Register 按 "Annual Update of the HHS Poverty Guidelines" 检索：刊出后加新一年的表，按刊出日延 `poverty.i864Through`（I-864 从刊出日之后第二个月的第一天起换表），减免按生效日换表；还没刊出时，把 `poverty.feeReliefThrough` 移到核对那天（PD-260、PD-276） | 每年 1 月，刊出前每周 |
| 美国 | EB-5 投资额的下一次调整（SRC-868，PD-264） | 每 5 年调整一次，现行数额用到 2031-12-31，下一次的数额另在 Federal Register 公布；USCIS 页有快照，更新时每周核对会报 | Federal Register 检索 "EB-5"；[USCIS EB-5 页](https://www.uscis.gov/working-in-the-united-states/permanent-workers/employment-based-immigration-fifth-preference-eb-5/about-the-eb-5-visa-classification)：公布后在 `eb5.amounts` 加一档，`nextAdjustment` 往后移 5 年 | 2031 年 12 月 |
| 美国 | CDC 埃博拉入境暂停命令（SRC-835） | 每次 30 天，续期是一份新命令；命令页有快照，更新时每周核对会报 | [CDC 命令页](https://www.cdc.gov/port-health/legal-authorities/evdorder.html)：有新命令就改 `cdcEntryOrder` 的起止日，不再续期就删掉提示（PD-685） | 每月；这一期到 2027-01-09 |
| 日本 | 入管厅"家族滞在"页的提交资料清单（PD-699） | 2026-12-22 看时还是旧清单，没有引用，也没有登记快照；新省令（SRC-849）2027-03-19 施行，哪天换清单没有公布 | 浏览器打开[该页](https://www.moj.go.jp/isa/applications/status/dependent.html)：现在只要扶养者的职业、收入和住民税证明，看有没有加上社保文件和家属本人的文件，有没有写施行前已递交的怎么办；有了就登记来源并更新 PD-699 | 2027 年 3 月 |
| 西班牙 | 下一年数额：最低工资（SRC-840）、非缴费型养老金与 IPREM（SRC-326、841）、DELE 与 CCSE 价格（SRC-843） | 每年各发一份新法令；价格页由脚本显示 | 在 boe.es 按标题查 "salario mínimo interprofesional" 和 "revalorización de las pensiones"；价格按 SRC-843 备注的步骤在浏览器里看 | 每年 11、12 月 |
| 新西兰 | Citizenship Act 1977、Immigration Act 2009（SRC-070、071） | www.legislation.govt.nz 对脚本返回人机验证，不绕过 | 浏览器打开登记的 `latest` 地址，看 "Version as at" 日期；换了就把全文存回，与登记的版本逐条比对。2026-12-22 看到的是 2026-06-06 版（SRC-070）和 2026-11-27 版（SRC-071） | 每月 |
| 新西兰 | INZ 修订通函（Amendment Circular，SRC-821–825） | 未来生效的改动先发通函，到生效日才写进操作手册，每周核对手册页看不到；官网有时对脚本返回人机验证页（2026-12-22 用 curl 下载通函 PDF 被拦，每周核对的脚本能取到） | 在浏览器里按编号打开 `https://www.immigration.govt.nz/assets/inz/documents/amendment-circulars/Amendment-Circular-2026-43.pdf`（下一号 2026-43），打不开就是还没发；编号会空缺（2026-20、24、29 都打不开），所以再往后试三号；每年从 01 起编。看 p2 的改动说明与生效日，看完把这里的下一号改掉 | 每周 |

## 3. 登记（sol）

1. Statement of Changes 本体与 Explanatory Memorandum 各登记为新 `SRC-xxx`（LAW；PDF 快照 + sha256；"常用定位"记：生效日条款、涉及的 Appendix 清单、过渡条款段号）。
2. 受影响的 Appendix 重新抓快照：**不覆盖旧快照**（文件名带版本日，旧文件留在私有快照库），`docs/SOURCES.md` 该 SRC 行改指新版本（版本日、Statement of Changes 编号、新 sha256），"登记备注"里保留旧版本的文件名与版本日一行，方便旧规则集继续引用。
3. 段落号若重排（例如 SW 24.3 变成 SW 24.4），在该 SRC 的"常用定位"写一张"旧段号 → 新段号"对照，只列引擎引用过的段。
4. `apps/web/lib/sources.ts` 同步加行；`policy-changelog.ts` 加一条（日期为提交日或生效日，各一条也可），中英各一份。

## 4. 新规则集（Opus，契约先行）

1. 命名：`<kind>-<生效年月>`。规则**生效**后进入现行法律：`current-law-2027-01`；只是**提交但未生效**：仍用 `current-law-2026-11` 作现行法律，另建 `current-law-2027-01` 并标 `status: 'IN_FORCE_FUTURE_VERSION'`（`effectiveFrom` 写生效日，必填）；Earned Settlement 中**尚未立法**的部分保留在 `earned-settlement-2026-11`（或按新政策文件升版为 `earned-settlement-<年月>`）。同一时刻 `RULE_SETS` 里可以有三个规则集。
2. `RULE_SET_IDS` 加一项（`RULE_SETS`、`RULES`、`PARAMETERS` 漏加会 typecheck 报错）。新参数文件写 `basedOn: '<旧版本>'`，用 `...旧参数.values` 展开沿用，逐项核对来源后只覆盖改动的值并换成新 SRC 定位；`asOf` 为核对日（写法见 `docs/contracts.md` §13.5）。
3. 规则：按规则集一份。没有变化的规则**不复制代码**——用 `withRuleSet(rule, '<新 ID>')` 注册到新规则集，check 不变。注意：规则仍直接 import 本版本参数，**参数按规则集注入尚未实现**（等真实版本出现再做，改法见 `docs/contracts.md` §13.4），在那之前沿用的规则读的是旧参数，数字有变化的规则要另写新版本。语义变了的规则在新规则集下写新版本，旧版本不动。聚合按 `RuleSet.kind` 选（`LAW` 按现行法律、`ANNOUNCED` 按 Earned Settlement）；候选路径或短路有变化时在契约里写。测试可用 `evaluate(request, registry)` 注入未注册的规则集。契约（`docs/contracts.md` 新一节）先列：哪些规则沿用、哪些新写、候选路径表有无变化、短路有无变化。
4. fixtures：旧 fixtures 的 `expected.ruleSetId` 指向旧规则集，继续通过；新规则集按官方案例或自拟各加 fixture；`bilingual.test.ts` 的快照按规则集分节。
5. `docs/pending-details.md`：被新规则解决的 PD 标"已关闭（<SRC>）"，不删行；新出现的未定事项照常登记。
6. 全文案导出（`pnpm --filter @uk-immigration/engine export:wording`）按规则集分节重新生成。

## 5. web（astra）

1. 结果页仍只显示**两栏**：`kind: 'LAW'` 且 `status: 'CURRENT_LAW'` 的那个，和"用户关心的下一版"——有 `IN_FORCE_FUTURE_VERSION` 时显示它（多个时取 `effectiveFrom` 最早的；徽章"已立法，YYYY-MM-DD 起生效"，键 `policy.IN_FORCE_FUTURE_VERSION.effectiveFrom`），否则显示最新的 `ANNOUNCED`（`RULE_SET_IDS` 里靠后的）。选择逻辑放在 `apps/web/lib/policy.ts`，不改引擎；评估时 `ruleSetIds` 只传这两个（`docs/contracts.md` §13.6）。
2. `policyAsOf` 改为所显示两栏 `PARAMETERS[id].asOf` 的较晚者；/policy 页列出全部规则集（含未显示的），标明状态与来源。
3. What-if 与本机情景不需要改：它们按当前显示的两栏重算。
4. 旧规则集被移除时（见 §6），分享链接与本机情景里只有输入、没有规则集 ID，不受影响。

## 6. 保留与退役

- 新规则集合并后，旧规则集**至少保留到下一个阶段结束**（给用户一个"之前 / 之后"的对照期，也给 fixtures 一个过渡期）；退役时一次 commit 删除：`RULE_SETS` 条目、参数文件、只属于它的规则与 fixtures、快照里对应的分节。快照文件（私有快照库）永不删除。
- `RuleSetId` 的旧成员删除后，`docs/contracts.md` 相应小节加一行"已退役（日期、commit）"，不删正文。

## 7. 一次版本升级的检查清单

1. [ ] Statement of Changes 与 Explanatory Memorandum 已登记（SRC、sha256、生效日）。
2. [ ] 受影响 Appendix 新快照已登记，旧快照保留，段号对照已写。
3. [ ] 契约评审通过（规则集 ID、参数文件、沿用 / 新写规则清单、候选路径、短路）。
4. [ ] 新参数文件每个值都有新 SRC 定位或"沿用"注释。
5. [ ] 旧 fixtures 不变；新 fixtures 覆盖官方案例；快照分节。
6. [ ] `policy-changelog.ts` 有条目；PD 关闭与新增已登记；全文案重新导出。
7. [ ] web 两栏选择逻辑与徽章文案（中英）更新；/policy 列出全部规则集。
8. [ ] gate 全过；Fable 在浏览器核对两栏标题、徽章、`policyAsOf`；合并后自动部署，在 `*.pages.dev` 复核。
