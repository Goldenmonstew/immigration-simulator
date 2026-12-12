# 任务 217：复查每周来源检查遗留的三项来源（SRC-271、SRC-247、SRC-435）

任务 216 分拣 2026-12-07 每周来源检查时，有三项当天无法比较：加拿大 IRCC 页（SRC-271 e，canada.ca 返回 HTTP/2 流错误，未归档）、新西兰 IRD 页（SRC-247，HTTP 503 维护页）、德国联邦行政法院两份判决页（SRC-435，Cloudflare 质询，HTTP 403）。2026-12-12 逐项复查。

## 1. 做了什么

- `403c497d` Docs: SRC-271 登记 IRCC CIO 非 Express Entry 经济类程序页 2026-12-08 版快照
  - canada.ca 恢复可抓取（用本项目来源检查脚本的 user-agent）。e 改登记 `2026-12-08-ca-pnp-federal-intake.html`，68,956 B，页面 dateModified 为 2026-12-08，sha256 `24f8335a10a37bbb7e50b687ad7a3176f3bb7598d4986c95a26491706502dea5`。快照已提交私有快照库。
  - 正文变化：
    - 删去 Atlantic Immigration Pilot Programs（AIPP）历史段。
    - 新增 Rural Community Immigration Pilot 的安排：2026-12-31 后停发推荐，2027-06-30 前须递交，2027-07-01 起停止收件，转为常设的 Rural Community Immigration Program，其推荐证书有效期为 12 个月。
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

- SRC-247（IRD 个人税务居民身份页）：脚本抓取与浏览器打开均返回 HTTP 503 "Website offline for maintenance"，IRD 全站仍在维护，无法比较。下次每周检查再看。
- SRC-435（BVerwG 1 C 12.10、1 C 21.09）：脚本抓取为 HTTP 403；在浏览器里打开，Cloudflare "Performing security verification" 持续刷新，几分钟后仍未出页面。按约定不绕过验证，未比较。两份判决分别为 2011、2010 年的终审判决，12-07 每周检查报告的变化大概率在页面导航，但没有核实。
- 正式审核：agy Gemini 额度用尽，按用户决定由统筹会话审核。

## 4. 发现与建议

- welcomebc 的维护公告在 12-16 之后应会撤下，届时 SRC-271 d 应回到一致；若仍报变化再分拣。
- SRC-435 只在本机受 Cloudflare 质询，2026-12-07 的每周检查（GitHub Actions）能抓到页面。如需核对变化内容，可在下次每周检查后由能通过验证的人工浏览器打开对照。
