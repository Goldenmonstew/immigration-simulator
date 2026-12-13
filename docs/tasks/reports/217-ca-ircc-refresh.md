# 任务 217：复查每周来源检查遗留的三项来源（SRC-271、SRC-247、SRC-435）

任务 216 分拣 2026-12-07 每周来源检查时，有三项当天无法比较：加拿大 IRCC 页（SRC-271 e，canada.ca 返回 HTTP/2 流错误，未归档）、新西兰 IRD 页（SRC-247，HTTP 503 维护页）、德国联邦行政法院两份判决页（SRC-435，Cloudflare 质询，HTTP 403）。2026-12-12 逐项复查。

## 1. 做了什么

- `403c497d` Docs: SRC-271 登记 IRCC CIO 非 Express Entry 经济类程序页 2026-12-08 版快照
  - canada.ca 恢复可抓取（用本项目来源检查脚本的 user-agent）。e 改登记 `2026-12-08-ca-pnp-federal-intake.html`，68,956 B，页面 dateModified 为 2026-12-08，sha256 `24f8335a10a37bbb7e50b687ad7a3176f3bb7598d4986c95a26491706502dea5`。快照已提交私有快照库。
  - 正文变化：
    - 删去页首的 Atlantic Immigration Pilot Programs（AIPP）历史说明（AIPP 小节仍保留）。
    - Rural Community Immigration Pilot 的最后发证日为 2026-12-31。当日获发推荐证书者最迟可在 2027-06-30 当日递交，2027-07-01 起停止收件。随后转为常设的 Rural Community Immigration Program，其推荐证书有效期最长 12 个月（签发的经济发展机构可撤销，见 SRC-271 e 快照第 606 行）。
    - 收件清单与核对表的措辞随之调整。
  - 本项目引用的 "Confirmation of provincial nomination" 有效期段与 "Atlantic Immigration Program (AIP)" 背书有效期段未变。逐句比较按来源检查脚本的正文归一化进行，所有含 endorse、expir、valid 的句子中，变化只在 Rural Community Immigration Pilot/Program 的推荐证书。
  - 项目未建模 Rural Community Immigration Pilot/Program，规则、结果与基线不变。
  - SRC-271 d（welcomebc）正文仍报变化，只是页首多了一条 "A temporary WelcomeBC.ca site outage will occur on December 16…" 网站维护公告（任务 216 分拣为 A 类），不登记新快照。a、b、c、f 只有标记变化。
- 本报告与 PROGRESS 3151。

## 2. 怎么验证的

- 用 `packages/policy-data/scripts/check-sources.mjs` 的 `parseRegister` 与 `checkEntry` 只跑这三项：
  - SRC-271：登记更新后，e 为"正文一致、标记变化"（几分钟内两次抓取的原始字节不同，正文相同）；a、b、c、f 为标记变化；d 为正文变化，原因见上。
  - SRC-247：HTTP 503。
  - SRC-435：两份均为 HTTP 403。
- `shasum -a 256` 核对新快照与登记一致，大小 68,956 B。
- `pnpm baselines:update`：无差异。
- `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm --filter web build`：通过（engine 7,816、game 1,633、web 4,967）。

## 3. 没做或没验证的

- SRC-247（IRD 个人税务居民身份页）：脚本抓取与浏览器打开均返回 HTTP 503 "Website offline for maintenance"，IRD 全站仍在维护，无法比较。（同日稍后已复查，见第 5 节。）
- SRC-435（BVerwG 1 C 12.10、1 C 21.09）：脚本抓取为 HTTP 403；在浏览器里打开，Cloudflare "Performing security verification" 持续刷新，几分钟后仍未出页面。按约定不绕过验证，未比较。两份判决分别为 2011、2010 年的终审判决，12-07 每周检查报告的变化大概率在页面导航，但没有核实。（同日稍后已复查，见第 5 节。）
- 正式审核：agy Gemini 额度用尽，按用户决定由统筹会话审核。

## 4. 发现与建议

- welcomebc 的维护公告在 12-16 之后应会撤下，届时 SRC-271 d 应回到一致；若仍报变化再分拣。
- SRC-435 只在本机受 Cloudflare 质询，2026-12-07 的每周检查（GitHub Actions）能抓到页面。变化内容已在第 5 节核对。

## 5. 补充复查（2026-12-12，同日稍后）

- SRC-247（IRD 个人税务居民身份页）：IRD 网站恢复后，用来源检查脚本重抓（HTTP 200）。按脚本的正文归一化比较，正文只在页首多了 "End-of-year closedown" 公告（2026-12-24 下午 2 点至 2027-01-05 电话与办公室关闭），税务居民身份的说明未变，不登记新快照。
- SRC-435（BVerwG 1 C 12.10、1 C 21.09）：本机脚本仍为 HTTP 403，内置浏览器仍卡在 Cloudflare 验证。改由用户在自己的浏览器里打开两页（验证由用户本人完成）并另存为网页，统筹会话读取另存文件比对。
  - 另存文件是浏览器渲染后的页面，不是服务器返回的原始字节，所以只用于比对，不作为快照登记。
  - 比对方法：两侧都先把 HTML 实体（如 `&sect;`、`&auml;`）解码为字符、去掉脚本与软连字符，再逐行比较正文。
  - 结果：判决正文（Leitsätze、Tenor、Gründe）与快照逐字相同。唯一差别是页面上每个 "Zitiervorschlag"（引用建议）末尾新增 "BVerwG-RD"，1 C 12.10 页两处（含同页的 1 PKH 12.10 决定），1 C 21.09 页一处。这就是 2026-12-07 每周检查报告的变化来源。不登记新快照，规则与结果不变。
- 发现与建议：
  - IRD 年末公告预计 2027-01-05 后撤下，届时 SRC-247 应回到一致。
  - SRC-435 不重新归档时，每周检查会一直报"正文变"（引用建议后缀）。若要消除，可在能通过验证的环境重新归档原始页面，或加误报规则（已在第 6 节加上）。

## 6. 后续：bverwg.de 引用建议后缀的误报规则

- `packages/policy-data/scripts/check-sources.mjs` 的 `renderedElements` 为 www.bverwg.de 添加引用建议规则（PROGRESS 3153，任务 223 收紧）。`li` 的原始内层标记须为 `<h5>Zitiervorschlag</h5>` 紧接 `div.text-wrapper` 内一个 `<p>`、引文后接 `span.inconsolata` 的 ECLI（任务 223 第 2 轮收紧），且归一化正文须恰好有三个文字节点，依次为 `Zitiervorschlag`、含裁判类型、日期和案号的 `BVerwG,` 引文、`[ECLI:DE:BVerwG:…]`。只略过引文文字节点末尾独立的 `BVerwG-RD`。
- `packages/policy-data/test/check-sources.test.mjs` 验证新增独立后缀为标记变化。引用建议的日期或案号变化、`Gründe` 中的相同引文和 ECLI 增删后缀、缺少 `Zitiervorschlag` 标题的 `li` 增删后缀、`BVerwG-RD-Archiv` 的变化及其他站点出现同样的后缀变化，均为正文变化。
- 怎么验证：
  - `pnpm --filter @uk-immigration/policy-data lint` 通过；`pnpm --filter @uk-immigration/policy-data test` 通过（7 个文件、72 个测试）；Prettier 检查通过。
  - 模拟比对：在两份 SRC-435 快照的每个引用建议里插入 " BVerwG-RD"（1 C 12.10 页两处、1 C 21.09 页一处），用 `compare` 与原快照比较：加规则后为"正文一致、标记变化"，同时改动正文其他文字仍为"正文变"；未加规则的 main 上两页都是"正文变"。本机抓取仍受 Cloudflare 拦截，规则对线上原始页面的效果要看下次每周检查（GitHub Actions）。
- SRC-435 两页只新增引用建议后缀时会报「正文一致、标记变化」。
