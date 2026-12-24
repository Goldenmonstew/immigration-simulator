# 任务 270：eCFR 链接、美国入籍三题提示与按答案展开追问、德国损坏存档

分支 `fable/270-ecfr-hints`，从 main `044a22a3` 起。第 4 项由统筹中途追加。四项各一个提交，PROGRESS 4290–4294。

## 1. 做了什么（按 commit）

- `c9232812` Fix: 美国 eCFR 来源链接改到同一日期的网页版并定位到条款
  - `apps/web/lib/source-link.ts` 新增 `readableUrl`，在 `sourceLink` 出口处换写，结果页、政策页各处来源和 App（经 `sourceView`）都用到。政策页末尾的来源列表原来直接画登记地址，一并换写。
  - 日期与 title 从接口地址取，定位到 locator 在该 part（或该条）引用的第一处条款：有款项的带锚点，款项范围锚到第一款；条文范围或没有这个 part 的条款时打开整个 part。
  - 参数文件、`sources.ts`、`source-pages.ts`、`docs/SOURCES.md` 里登记的接口地址没有动。
- `2c9df0a3` Feat: 美国入籍的党籍、刑事记录与兵役登记三题说明为什么问
  - 只加在入籍的 `characterFields` 上，数字取自参数 `party`、`selective`。措辞对照 8 U.S.C. 1424(a)(2)、(c)–(d)（SRC-294），12 USCIS-PM D.7(B)、(D)(1)–(2) 与 50 U.S.C. 3802（SRC-295），12 USCIS-PM F.5（SRC-293）。
- `f812683d` Fix: 读取损坏的德国存档时逐题丢弃，不再抛错
  - `decodeStoredDraft` 先查每个答案的类型（隐藏的也查），丢弃并列出，再做严格读取与步骤校验。除任务书写的两处外，`outsideArea`、欧盟蓝卡期间、自由迁徙期间与出境记录不是列表时也会抛错，一起修好。
  - 另有三种情形的结果跟着变，都只会来自损坏或手改的存档：列表里读不了的行原来读成一条空记录、状态 `intact`，现在按契约丢弃该行；空字符串的日期算无效，留着会让 `run` 抛 `Invalid Date`；`routes` 有重复路径时去重并列出 `de-routes`，原来算 `intact`。
- `deeb581b` Feat: 美国入籍品格一步按答案展开追问，刑事记录可一次确认没有
  - 入籍用自己的字段表；不予入境事由一步共用的 `crimeFields`、`partyFields` 没有动。引擎的 `partyCheck`、`statutoryGmc`、`selectiveService` 与誓词几处重新核过，与追加说明一致。
  - 小工具 `afterCount`：次数到了才问；次数没填、追问已有答案的旧草稿照样显示。
  - 刑事记录组带 `canConfirmNone`，`state` 与 `confirmNone` 按补充要求保持一致；网页的组显示"确认没有记录／撤销"按钮。
  - `us.intro.character` 加一句，契约第 12.3 节补两条，美国 e2e 在这一步点一次"确认没有记录"。

### 三条提示全文

- `us-naturalization-party`
  - 中文：入籍时会审查党籍。递交前 10 年内（到宣誓为止）是或曾是共产党或其他极权政党党员的，可能不能入籍。非自愿加入、16 岁前已退出、依法律自动成为党员，或为取得工作、口粮等生活必需而加入的除外。
  - English: Party membership is reviewed for naturalization. You may not be able to naturalize if you were a member of a communist or other totalitarian party at any time from 10 years before filing through the oath. Exceptions cover membership that was involuntary, ended before age 16, was automatic by law, or was needed for work, food rations or other essentials of living.
- `us-naturalization-statutoryPeriodCrime`
  - 中文：入籍要求法定期间内品格良好，这些记录会影响结论。没有任何记录的，点“确认没有记录”。有记录的按美国移民法的分类填写，没有的项目填 0。
  - English: Naturalization requires good moral character during the statutory period, and these records affect that finding. If you have no record at all, choose “Confirm there are none”. Otherwise use classifications under U.S. immigration law and enter 0 where there is nothing to report.
- `us-naturalization-selectiveService`
  - 中文：年满 18 岁、未满 26 岁时住在美国的男性须登记，明知须登记而故意不登记会影响入籍。2026-12-18 起改为自动登记。选“无须登记”的情形：女性；这段年龄没有住在美国；这段年龄在美国期间一直持有效的非移民身份。
  - English: Men living in the United States must register from age 18 until they turn 26. A knowing and willful failure to register affects naturalization. From 2026-12-18, registration is automatic. Choose “Not required to register” if you are a woman, did not live in the U.S. at those ages, or held lawful nonimmigrant status the whole time you were in the U.S. at those ages.

品格一步的说明新加的一句：

- 中文：这一步可以先不填，没填的列为待确认，不影响按时间算出的日期。
- English: You can leave this step blank for now. Anything unanswered is shown as still to be confirmed and does not change the date based on time requirements.

### 第 4 步的题数

空白草稿从 38 题降到 22 题（两个组各算一题，组内的题另算）。没有这些情况的人共答 15 次：14 道题各选一次，刑事记录点一次"确认没有记录"，之后品格相关检查项全部满足。原来最少要答 20 次，而且 38 题一直都在。

## 2. 怎么验证的

**门禁**（`gate-locked.sh` 排队）：`VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && VITEST_MAX_WORKERS=4 pnpm test && pnpm --filter web build && pnpm baselines:update`。最后一个代码提交前（同样的代码）与提交后（`deeb581b`，工作区干净）各跑一遍，退出码都是 0：engine 8784 项、game 1648 项、web 5535 项、policy-data 112 项、error-report 3 项、`scripts/` 34 项通过，构建成功，重算基线后没有任何文件变化。

**基线差异**：只有 `c9232812` 改了 `source-page-links.test.ts.snap`，美国一节 38 行，全是 eCFR 链接，逐行对照过引用与新网址。其他国家、评估结果、旧档与游戏快照零差异。

**1. eCFR 链接**
- 每个被引用的款项都在存档的 `2026-11-19-us-ecfr-*.xml` 里找到。
- 用构建产物在本机 Chrome 里看：美国结果页 12 个、政策页 118 个 eCFR 链接，指向接口的 0 个；点政策页来源列表的 SRC-080，请求的就是 `…/on/2026-11-19/title-8/part-316`（请求在本机截住，没有发出）。

**2. 三条提示**：入籍三条路径、中英文都显示；不予入境事由一步的党籍组没有提示，刑事组仍是原来那句。

**3. 德国存档**
- 随机损坏脚本（临时，不提交）：修复前 20 秒 12209 份里抛错 1232 份；修复后三个种子各 20 秒共 23287 份，没有一份抛错。读回的草稿再存再读都是 `intact`，范围不变，出题、校验、规范化答案与评估都不抛错。没有损坏的草稿，状态与内容同修复前。
- 任务 269 的脚本只跑德国 20 秒：修复前 127695 份抛错 1148 份，修复后 138195 份抛错 0 份。没有版本号的最早草稿同样损坏 5 秒，也不抛错。

**4. 品格一步**
- 结论不变的测试：入籍三条路径，按引擎一起读的几组答案逐项组合（共 1656 份，约 3 秒），"全部答案交给引擎"与"按显示裁剪后交给引擎"的全部检查项状态相同，含三种"次数没填、追问已填"的旧草稿；并核对四个相关检查项都出现过满足、未满足、待确认。
- 新旧状态机对照（临时脚本，随机草稿 13533 份，其中入籍 11678 份、给出日期的 3952 份、有阻断项的 1910 份）：步骤号、其他各步的题目 ID、第 4 步剩下题目的 ID 与顺序、状态、说明、日期与 `blockedBy` 全部相同。
- 美国 e2e 文件 2 项在本机 Chrome 通过；375 像素中文与 1280 像素英文截图看过空白、确认没有、追问展开三种状态，没有横向滚动，控制台没有报错。

**新测试确实有用**（临时改坏，确认失败，再改回）
- 链接：不识别条文范围、不看 part 取第一处、去掉锚点、换成别的日期、用 `URL` 对象、政策页列表用登记地址，6 种都失败。
- 提示：去掉党籍提示、刑事组改回共用提示、年数取错参数，3 种都失败。
- 德国：先做严格读取、不查隐藏答案、保留空字符串日期，3 种都失败。
- 品格一步：14 种都失败，包括去掉"次数没填仍显示"、两个次数门槛各差一、CIMT 改成多次才问、职务不问"生活必需"、例外只问前党员、未登记是否有意与誓词获批的条件写错、已有答案仍接受确认没有、因隐藏旧答案拒绝、"没有"的记录缺一项、确认后题目不收起、网页不显示或一直显示按钮。

### 换写后全部不同的 eCFR 网址（39 个）

- <https://www.ecfr.gov/on/2026-11-19/title-8/part-223>
- <https://www.ecfr.gov/on/2026-11-19/title-8/part-313>
- <https://www.ecfr.gov/on/2026-11-19/title-8/part-316>
- <https://www.ecfr.gov/on/2026-11-19/title-8/section-106.1#p-106.1(f)(4)>
- <https://www.ecfr.gov/on/2026-11-19/title-8/section-204.2#p-204.2(a)(1)(i)>
- <https://www.ecfr.gov/on/2026-11-19/title-8/section-204.5#p-204.5(d)>
- <https://www.ecfr.gov/on/2026-11-19/title-8/section-204.5#p-204.5(g)(2)>
- <https://www.ecfr.gov/on/2026-11-19/title-8/section-204.5#p-204.5(h)>
- <https://www.ecfr.gov/on/2026-11-19/title-8/section-204.5#p-204.5(i)(3)>
- <https://www.ecfr.gov/on/2026-11-19/title-8/section-204.5#p-204.5(k)(3)>
- <https://www.ecfr.gov/on/2026-11-19/title-8/section-209.2#p-209.2(b)>
- <https://www.ecfr.gov/on/2026-11-19/title-8/section-211.1#p-211.1(a)>
- <https://www.ecfr.gov/on/2026-11-19/title-8/section-211.1#p-211.1(a)(2)>
- <https://www.ecfr.gov/on/2026-11-19/title-8/section-211.1#p-211.1(a)(6)>
- <https://www.ecfr.gov/on/2026-11-19/title-8/section-213a.1>
- <https://www.ecfr.gov/on/2026-11-19/title-8/section-213a.2#p-213a.2(a)(2)(i)>
- <https://www.ecfr.gov/on/2026-11-19/title-8/section-216.1>
- <https://www.ecfr.gov/on/2026-11-19/title-8/section-216.4#p-216.4(a)(1)>
- <https://www.ecfr.gov/on/2026-11-19/title-8/section-216.4#p-216.4(a)(2)>
- <https://www.ecfr.gov/on/2026-11-19/title-8/section-216.6#p-216.6(a)(1)(i)>
- <https://www.ecfr.gov/on/2026-11-19/title-8/section-223.1#p-223.1(b)>
- <https://www.ecfr.gov/on/2026-11-19/title-8/section-223.2#p-223.2(b)>
- <https://www.ecfr.gov/on/2026-11-19/title-8/section-245.1#p-245.1(b)(4)>
- <https://www.ecfr.gov/on/2026-11-19/title-8/section-245.2#p-245.2(a)(2)(i)(A)>
- <https://www.ecfr.gov/on/2026-11-19/title-8/section-264.5#p-264.5(b)>
- <https://www.ecfr.gov/on/2026-11-19/title-8/section-315.2>
- <https://www.ecfr.gov/on/2026-11-19/title-8/section-316.2#p-316.2(a)(1)>
- <https://www.ecfr.gov/on/2026-11-19/title-8/section-316.2#p-316.2(a)(3)>
- <https://www.ecfr.gov/on/2026-11-19/title-8/section-316.2#p-316.2(a)(5)>
- <https://www.ecfr.gov/on/2026-11-19/title-8/section-316.5#p-316.5(b)(1)(i)>
- <https://www.ecfr.gov/on/2026-11-19/title-8/section-316.5#p-316.5(c)(1)(i)>
- <https://www.ecfr.gov/on/2026-11-19/title-8/section-316.5#p-316.5(c)(1)(ii)>
- <https://www.ecfr.gov/on/2026-11-19/title-8/section-334.2#p-334.2(b)>
- <https://www.ecfr.gov/on/2026-11-19/title-20/part-656>
- <https://www.ecfr.gov/on/2026-11-19/title-20/section-656.10#p-656.10(c)(1)>
- <https://www.ecfr.gov/on/2026-11-19/title-22/section-22.1>
- <https://www.ecfr.gov/on/2026-11-19/title-22/section-40.202>
- <https://www.ecfr.gov/on/2026-11-19/title-22/section-41.63#p-41.63(a)>
- <https://www.ecfr.gov/on/2026-11-19/title-42/part-34>

另有 8 个 `https://www.ecfr.gov/current/…` 链接原来就是网页版，没有变。

## 3. 没做或没验证的

- 上面的网址没有逐个打开（按要求不联网），只用存档的 XML 核过引用的款项都在。短地址 `part-<n>` 能不能打开、锚点能不能定位，请统筹在浏览器里核对。
- e2e 只跑了美国一个文件，用的是本机装好的 Chrome：这台机器没有 Playwright 固定版本的浏览器，按要求没有下载。全部 e2e 留给 CI。
- 没有在 App 里跑。App 的测试如果先填追问、再填控制它的题，追问那次 `set` 现在不会生效。

## 4. 发现与建议（范围外，没有实现）

- 网页的德国本机草稿有同样的损坏时，严格读取 `decodeGermanyDraft` 仍会抛错，由 `draftStorage` 接住，页面提示"无法使用本机存储"，而不是"本机保存的草稿无法读取"。不会崩溃，分享链接照常按无效处理。
- 一条引用列了几处条文的，链接只能打开第一处。例如 `8 CFR 216.1, 216.4(a)(1), (6), 216.6(a)(1), (5)` 打开的是定义条文 216.1。要各自定位，得拆成几条来源。
- （已改）刑事记录的提示原来写"没有记录可填 0"，统筹审核时改为提示点"确认没有记录"。

## 统筹审核

- 39 个 eCFR 网址在浏览器里逐个取过：都返回 200，带款项的锚点在页面里都找得到，不带款项的标题对得上。
- 新旧结论独立对照：入籍三条路径各种填法的随机草稿 20,950 份（含次数没填、追问填了的旧草稿），与 `044a22a3` 的状态、说明、时间日期、回写与 `blockedBy` 零差异。
- 德国、来源链接、状态机与页面的改动逐行读过，结论：通过。
