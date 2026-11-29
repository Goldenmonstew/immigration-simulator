# 任务 103 · 澳大利亚人生模拟游戏

## 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| 520 | `Feat: 澳大利亚人生模拟内容包与规则适配` | `packages/game/src/packs/au/` 内容包与 `@uk-immigration/game/au`、`au/presentation` 入口；评估适配器把时间线交给 `evaluateAustraliaFull`；单测 `packages/game/test/au-pack.test.ts`。 |
| 521 | `Feat: 接入澳大利亚人生模拟页面、地图与美术` | `/australia/game` 页面；`app/australia/game/` 的国家配置、场景子类与场景绘制、音效；金合欢湾地图与原创横幅；注册表 `hasGame: true`、澳大利亚首页游戏入口、离线清单与缓存版本；中英文案；网页单测 `apps/web/test/australia-game.test.tsx`。 |
| 522 | `Fix: 澳大利亚游戏的无犯罪证明与体检说明对齐引擎` | 邮局活动说明按 SRC-220 参数写"超过 17 岁、通常要求"；体检说明不写死 PIC 编号（191 适用的健康条件由引擎按路径给出）。 |
| 523 | `Test: 澳大利亚人生模拟 e2e` | `apps/e2e/tests/australia-game.spec.ts`。 |
| 524 | `Docs: 任务 103 报告` | 本报告。 |

共用外壳 `apps/web/app/game-shell/` 没有改动。英国与日本的内容包、页面和存档没有改动。

### 角色（原创）

| ID | 名字 | 起点 | 评估路径 | 起始日期 |
|---|---|---|---|---|
| `nurse` | 玛丽塞尔·迪松 / Maricel Dizon | 菲律宾宿务人，2024-11-04 持 491 偏远地区技术临时签证抵达金合欢湾，镇医院注册护士；491 批文到 2029-11-03（角色事实） | `AU-191`（191 Regional Provisional Visas stream） | 2026-03-01 |
| `graduate` | 刘嘉欣 / Kayan Lau | 香港人，2022-02-14 来金合欢湾的大学分校读生物医学，2024-07-15 起以主申请人持 485（香港类别条款），在医院化验室工作；485 到期日按 `hongKongVisaYears` 算出为 2029-07-14 | `AU-191-HK`（191 Hong Kong (Regional) stream） | 2026-03-01 |

时间线直接用 `AuFullRequest`（去掉 `simulationDate`、`locale`），带 `pathway`，结局时原样拼回问卷草稿。两人开局都还差移民体检（`publicInterest.health: 'no-known-condition'`）和无犯罪证明（`policeDocuments: 'outstanding'`）；护士另差两个财年的 ATO 评税通知（开局只有 2025 财年）。护照、品格、安全、债务、价值观声明、递交与批签地点、前签履约等按"已确认"开局。各有开场事件与 6 张专属事件卡（护士：夜班加给、报税季、宿务来电、病人谢卡、墨尔本招聘信与 8579 条件、同乡聚餐；毕业生：晚到的样本、香港来电、同学邀约与 191.231(2)、丝袜奶茶、婚礼请柬与 PD-108、采血短训班）。

### 地点（18）

木板屋 `home`、金合欢湾医院 `work`、邻里之家 `college`（英语聊天小组）、镇图书馆 `library`、海湾全科诊所 `gp`、鹈鹕酒店 `pub`、盐角咖啡馆 `cafe`（下午三点关门）、街角牛奶吧 `shop`、移民代理 `council`（查看评估）、政府服务中心 `visa`（ImmiAccount 自助电脑，递交 191）、邮局 `post`（无犯罪证明）、金合欢湾站 `station`（去墨尔本体检、回家探亲、离开）、社区菜园 `allotment`、码头 `pond`（钓鱼）、社区公告板 `board`、海滨草坪 `green`（节日、公共烧烤台）、瞭望长椅 `bench`、巡逻海滩 `beach`（在红黄旗之间游泳）。

### 镇民（8）

贝芙·卡特赖特（退休老师、社区菜园召集人）、加里"加扎"·诺兰（鹈鹕酒店老板、码头钓鱼）、莱拉妮·陶法（汤加裔咖啡馆老板、晨泳）、罗莎·比安基（意大利裔注册移民代理、周末种番茄）、萨姆·奥卡福医生（尼日利亚出身的全科医生、足球俱乐部队医）、凯·沃克（十岁、码头鱼类专家、小救生员）、道格·皮尔斯（骑红色摩托车的邮差、下午在邮局柜台）、格蕾丝·门萨（加纳出身的护士长、去年澳大利亚日入籍）。每人有工作日、周末、雨天、节日排班，7–9 句对话（含南半球季节、天气、心数、节日台词，罗莎按角色路径各有一句），礼物偏好与反应。

### 节日（日期按惯例或小镇设定，不涉及政策）

游戏从 3 月 1 日开局，季度正好对上南半球四季：第 2 季秋（3–5 月）、第 3 季冬、第 4 季春、第 1 季夏；HUD 的季节名用 `au.game.season1–4` 改写。

| 季 | 节日 | 日期 | 专属活动 | 节日食物 |
|---|---|---|---|---|
| 秋 | 澳新军团日纪念（`anzac-day`） | 4 月 25 日 | 在纪念碑前放一枝迷迭香（07:00 起） | 澳新军团饼干 |
| 冬 | 海鸥队总决赛（`footy-final`） | 小镇设定：8 月最后一个周六 | 中场休息时下场踢球（14:00 起） | 肉派 |
| 春 | 金合欢湾农业展（`show-day`） | 小镇设定：10 月第三个周六 | 把菜园里最好的菜送去评比 | 果酱奶油司康 |
| 夏 | 澳大利亚日海滨早餐（`australia-day`） | 1 月 26 日 | 在草坪上打一局沙滩板球（另得一棵本土树苗） | 香肠面包 |

### 活动

休息、午睡、看本地剧练口语（家、图书馆）、在 myGov 报上一财年的税（退税为游戏设定，评税通知按财年记入 `regional.assessmentYears`）、搬到海景木板屋/退租、上班、加一个班、英语聊天小组（金币捐款）、看全科医生、帕玛鸡排和啤酒、flat white、添置藤编扶手椅/遮光窗帘/台灯、请移民代理看评估、邮局申请无犯罪证明、坐火车去墨尔本做移民体检、递交 191 申请、回家探亲 1/3/6 个月、离开澳大利亚、租社区菜园、看公告板、坐着看海湾、海滨晨跑团、在红黄旗之间游泳（冬季为冬泳）、公共烧烤台烤香肠、逛节日摊位与四个节日专属活动；另有共用的钓鱼（乔治王鳕鱼、鲬鱼、真鲷、黑鲷）、种菜（南半球播种季）、做菜（6 道：鲬鱼薯条、烤土豆、烧烤玉米、冬日蔬菜汤、司康用草莓酱、番茄黄瓜沙拉）、买东西、送礼、收信。

**日常事件（16）**：哪个桶（垃圾桶之夜）、喜鹊护巢季、墙上的长脚蜘蛛、五金店门口的烤香肠、全面禁火日、海边的圣诞、一天四季、听不懂的澳式口语、例行查房、凤头鹦鹉来访、黄昏的袋鼠、流感疫苗、冬季暴风、救生队招人、墨尔本杯那天、道格的包裹；另有 3 张系统卡（病倒、想家、账户见底）。

### 规则交给引擎

`auRules`（`packs/au/rules.ts`）：

- `evaluate`：`evaluateAustraliaFull`，时间线带角色的 `pathway`，只评估这一条路径，与问卷选单一路径时一致。
- `progress`：一列 `pr`。状态取引擎路径状态；进度条终点取引擎的 `earliestDate`，路径尚未满足其他条件时取时间引擎 `evaluateAustralia` 对同一路径算出的时间里程碑（完整版引擎内部复用的同一时间规则）。缺的条件列出引擎里未满足的检查标题（费用预算除外）。
- `taxReturn`：按 `auRegionalParameters.incomeYearEnd` 判断最近结束的财年，记入评税通知；`health`、`police` 把体检与无犯罪证明记为已完成。
- `canTravel` 要求在当前签证到期前回来；`expired`：当前签证过期以 `overstayed` 结束。
- 191 申请在路径为 `MET` 时开放，申请费取 `auCharges.regional` 或 `auCharges.regionalHk` 的主申请人第一期费率，标签写明 SRC-200 定位。
- 薪资、生活费、退税等都是游戏设定（`packs/au/balance.ts`）；每次升职按共用的 `promotionMultiplier` 计入年薪。

### 地图草图

56×40 格，`public/game/australia/town.json`，全部用 `modern-city/tiles.png` 的瓦片拼成；海滩、码头、浴场小屋、救生塔、凉亭、纪念碑、烧烤棚、公告板、晾衣架、酒店铁花回廊、招牌和节日装饰由澳大利亚场景子类绘制，这些道具所在格在碰撞层里挡住。

```
北  诺福克松   晾衣架                         诺福克松
   [木板屋·铁皮回廊] [邻居]  ‖ [金合欢湾医院 H] [邻里之家] ‖ [政府服务中心] [邮局]
        人行道 · 红色邮筒 · 路灯
══════════════════════ 主街 ══════════════════════
   [牛奶吧][咖啡馆] ‖ [鹈鹕酒店·铁花回廊][全科诊所] ‖ [图书馆][移民代理]
══════════════════════ 滨海路 ══════════════════════
   [金合欢湾站·月台雨棚] 公告板 [海滨草坪：纪念碑/凉亭/烧烤棚] 长椅 ‖ [社区菜园 6 块地]
   ─────────────── 海滨步道 ───────────────
   沙滩：红黄旗 · 救生塔 · 海鸥        ║码头║        彩色浴场小屋
~~~~~~~~~~~~~~ 海湾（鸭子、飞过的海鸥，码头尽头站着一只鹈鹕）~~~~~~~~~~~~~~
```

木板屋门在 (5,10)、出生点 (5,12)，与英国和日本地图一致。季节色：夏季草地晒成金黄、秋季行道树转褐、春季树冠是金合欢的金色；冬季保留瓦片原色（墨尔本一带冬雨后草最绿）。节日在草坪上画彩旗和摊位：澳大利亚日绿金彩旗、观礼椅、板球柱门和烧烤烟；澳新军团日纪念碑前的罂粟花圈、半旗和座椅；总决赛的黑白彩旗与四根球门柱；农业展的摩天轮（入夜亮灯）和评比丝带。原创横幅 `public/game/australia/town-banner.png`：木板屋、两层铁花回廊的鹈鹕酒店、条纹遮阳篷的牛奶吧、红邮筒、白色树干的鬼桉、海滨凉亭、盛开的金合欢、救生会馆与救生塔、诺福克松、彩色浴场小屋、码头与鹈鹕、海湾。

## 2. 怎么验证的

- `export VITEST_MAX_WORKERS=2` 后运行 `pnpm lint && pnpm typecheck && pnpm test && pnpm build`，整条命令退出码 0（在第 521 项提交之后）：error-report 2、policy-data 23、engine 6,006（既有文案导出用例按默认跳过 1 项）、game 1,364、web 854 项通过，构建生成 38 个静态页面，`apps/web/out/australia/game.html` 已生成。第 522 项只改两段说明文字，之后重跑了 game 包的 typecheck、eslint、`test/au-pack.test.ts`（8 项通过）和 `pnpm build`（退出码 0）。
- 内容包单测 `packages/game/test/au-pack.test.ts`（8 项）：两位角色的开场、起始日期 2026-03-01（第 2 季，秋）与首个工作日 2026-03-10；引擎列 `au.current-law-2026-11`，护士只评估 `AU-191`、毕业生只评估 `AU-191-HK`；开局进度护士 `NOT_MET`、时间里程碑 2027-11-04、44%，毕业生 2027-07-15、54%，485 到期日 2029-07-14；护士开局未满足的检查依次为持签年限、评税通知、健康、警方证明（另有费用预算）；去墨尔本体检、到邮局申请无犯罪证明后只剩时间与评税通知；2026-03-01 当季不能报 2025–26 财年，2026-09-01 季报税后评税通知为 [2025, 2026]、退税 $650，2027-09-01 季补齐第三份后为 `FUTURE` 2027-11-04；2026-04-25 澳新军团日、迷迭香活动得到澳新军团饼干与到访旗标、草坪摊位只卖饼干；探亲一个月记入行程 2026-03-10→2026-04-10，季末日期 2026-06-01，存档 JSON 往返后下一季与不往返完全一致；护士 2027-12-01、毕业生 2027-09-01 路径为 `MET`，游戏结果与直接调用 `evaluateAustraliaFull` 一致，递交扣除的申请费分别等于 `auCharges.regional` 与 `auCharges.regionalHk` 的主申请人费率，结局 `settled`；签证过期以 `overstayed` 结束。
- 网页单测 `apps/web/test/australia-game.test.tsx`（7 项）：注册表与离线清单含 `/australia/game`，存档只写 `au-immigration-life-v3:nurse`，静音写 `au-immigration-life-muted`；两位角色的结局链接 `/australia/result#s=…` 经澳大利亚模块解码为完整草稿，结果页的路径、状态与每项检查和游戏内一致；中英文状态栏显示澳元、澳式口语、秋季和签证剩余月数，进度条显示 44% 与「未满足条件」，英文状态栏与进度条无中文，移民代理显示澳大利亚评估列；所有物品、角色、镇民、横幅和招牌的图都存在；地图包含内容包的全部地点、镇民排班用到的全部锚点和 6 块菜地，出生点在木板屋门下。
- 浏览器 e2e（本机静态构建，`E2E_PORT=4421`）：`npx playwright test tests/game.spec.ts tests/life.spec.ts tests/japan-game.spec.ts tests/australia-game.spec.ts --project=desktop --reporter=line`，31 项全部通过（英国 21 项、日本 5 项、澳大利亚 5 项），退出码 0。跑完已删除 `apps/e2e/test-results`。
- 第 1009 项（统筹追加）：先写测试并确认失败——内容包单测「the diary casts a line off the jetty, not at a pond」修前日志是「在池塘抛竿」；网页单测「the kitchen hint and ending furniture use Australian wording in %s」修前空厨房提示等于英国文案。修后两个测试文件各 11 项通过；之后 `pnpm typecheck && pnpm lint` 退出码 0，`pnpm --filter web build` 重新生成静态页后，确认 4484 端口空闲再跑 `tests/australia-game.spec.ts`（desktop）5 项通过，`apps/e2e/test-results` 已删除。这一项没有重跑整链与其他 e2e spec。
- 视觉检查：用临时 Playwright 脚本（未入库）截图看过角色选择页、木板屋室内与门前、主街（牛奶吧、咖啡馆、酒店、医院、邻里之家、服务中心、邮局）、海滨草坪、沙滩、码头、社区菜园、车站、夜里的酒店，以及四个节日（农业展夜景、澳新军团日、总决赛、澳大利亚日）的草坪。据此补画了社区公告板，把「移民代理事务所」缩短为「移民代理」，并把节日道具从凉亭和烧烤棚旁边挪开。内置浏览器面板与其他 agent 共用，这次只用无头截图。

## 3. 没做或没验证的

- 澳大利亚没有专属立绘和行走图：两位角色和 8 位镇民借用现有的图（`auGameArt.cast`：护士 priya、毕业生 hong-kong-bno、贝芙 margaret、加扎 dave、莱拉妮 maeve、罗莎 helen、萨姆 ade、凯 ka-ning-child、道格 gareth、格蕾丝 lina），名字与身份都是新的，样貌与英国角色重复。邮局没有门牌（现有招牌里没有邮局），车站没有铁轨。
- 没有心事件、地图惊喜和长期支线；内容量只做到能玩通四季与两条 191 路径。
- 没有配偶（820→801）或雇主担保（186）角色：共用外壳的签证栏和快进提醒要求当前签证有到期日，820 与永居都没有，按"共用外壳尽量不改"选了两个有到期日的临时签证起点。游戏在 191 递交时结束，不继续到入籍。
- 491 持有人的 14 天地址变更通知（condition 8578）没有单独建模：搬家活动的说明写明游戏把在线通知算进搬家手续，问卷里的 `changeNotice` 保持「已遵守」。
- 移民体检和无犯罪证明不收费（仓库参数表没有这两项费用），只花时间；191 递交时按当前费表扣主申请人第一期费用。
- 护士的 491 到期日 2029-11-03 是角色的批文事实；参数表没有 491 的有效期，游戏没有引用年限。
- 香港类别角色出境后，引擎把通常居住判为待确认（PD-108），路径变为 `NOT_MET`/`UNKNOWN`、进度条没有日期；这是引擎既有结论，游戏只在探亲活动说明里提示。
- 只跑了 brief 指定的四个游戏 spec（desktop project，含其中 375 宽度用例）；没有跑 `a11y.spec.ts` 等其他 spec，也没有比对截图基线（本机默认忽略）。

## 4. 发现与建议

- 共用外壳的 `VisaStatus` 只描述"会到期的签证"：没有 `validTo` 时快进会提示"没有有效签证"，签证栏固定是「签证剩余 N 个月」。820 配偶临时签、各国永居（澳大利亚的旅行权限、新西兰、加拿大永居卡）都需要另一种文案或"无到期日"的状态；建议在需要的国家出现时再给 `VisaStatus` 加一个可选字段，一处改动供各国共用。
- 共用外壳的季节默认北半球：`visibleAnimals` 在第 1 季藏起鸭子、第 3 季藏起知更鸟，`Landscapes` 以第 3 季为原色。澳大利亚用 3 月 1 日开局让季度对上南半球季节，第 3 季（冬）保留原色正好合适，但鸭子会在夏天消失；新西兰等南半球国家可考虑按国家配置动物的季节。
- `game.prepare-<菜谱 ID>` 文案键是全站共用的，澳大利亚菜谱用了带特色的 ID（`flathead-and-chips`、`bbq-corn` 等）以免与其他国家冲突；建议其他国家也避开 `fish-and-chips`、`salad` 这类通用 ID。
- `public/sw.js` 的缓存版本改为 `2026-11-24-v7`（新增离线页 `/australia/game`），`about-page.test.tsx` 同步；新西兰、加拿大合并时会在这一行冲突，按最后合并的版本号处理即可。
- 建议在 `policy-data` 补 491 签证的停留期限（SRC-200 Sch 2 第 491 类）及移民体检、警方证明的官方收费来源，游戏即可按参数设置到期日与收费。

## 合入 main 与试点修正跟进

brief：`brief-103c`。本分支原本建在日本试点（任务 111）与澳大利亚页面（任务 93）的早期版本上，两者合入 main 后分别又经过 review111-1 至 111-3 与 review93-1、93-2 的修正。本节先合入 main，再按 brief 列的五项与 Fable 补充的两点（来自美国游戏任务 106 的跟进）逐项核对澳大利亚游戏。第 1–4 节里与本节不符的说法以本节为准：PROGRESS 行号 520–524 改为 1000–1004（与 main 上任务 93 审核修正的同号行冲突，内容不变）；菜谱做法键现为 `au.game.prepare-<ID>`（不是共用的 `game.prepare-<ID>`）；缓存版本现为 `2026-11-25-augame`；游戏内评估与进度详情现在经结果页同一后处理显示。PROGRESS 新行从 1005 起，提交前查过所有本地与远端分支及各 worktree 的 PROGRESS（10xx 段只有本分支的 1000–1004 与任务 107 的 1040–1043），1005–1010 没有被占用。

### 1. 做了什么（按 commit）

| PROGRESS | commit | 对应 | 内容 |
|---|---|---|---|
| — | `Merge: 合入 main` | brief 第 1 项 | 冲突 4 处：`site-countries.ts` 的 `pagesByCountry` 每国一行，澳大利亚取带 `'game'` 的那行，其余照 main；`sw.js` 与 `about-page.test.tsx` 缓存版本改为 `2026-11-25-augame`；`PROGRESS.md` 取并集，本分支的 520–524 依次改号为 1000–1004，main 的 514–522 保留。共用外壳（`app/game-shell/`）、`game.ts`、`content-pack.ts`、`model.ts` 没有冲突，以 main 为准；本分支对外壳本来就没有改动（五项属性都用外壳已有的图标），不需要重加。`game-page.tsx`、`lib/game-country.ts`、`packages/game/package.json` 的国家登记自动合并为日本与澳大利亚的并集，i18n 自动合并。 |
| 1005 | `Fix: 澳大利亚菜谱做法文案改用国家前缀键` | review111-1 问题 3 | 6 道菜的做法键由 `game.prepare-<ID>` 改为 `au.game.prepare-<ID>`，外壳 `gameKey` 优先取用，不会再被英国或别国同 ID 的不带前缀文案覆盖。 |
| 1006 | `Fix: 澳大利亚结局链接按结果页回读，游戏内评估与结果页一致` | review111-1 问题 1、review111-2 问题 1、补充两点 | 澳大利亚结果页经 review93-1 修正后，会给每个检查项标上分类（时间条件、费用预算等），日期标签为「预计满足评估条件的日期」；游戏内原来直接显示引擎原始结果，没有分类，进度详情的日期标签是共用的「最早可申请日期（推算）」。`australia-module.ts` 把分类这段抽成 `presentAustraliaResult`（`run` 改为评估后调用它，结果页行为不变）；游戏的移民代理评估、结局评估与进度详情都经它显示（`shownResult`），进度详情的日期标签用 `earliestLabelFor(pathway, australiaModule.earliestLabel)`。澳大利亚结果页不改路径结论（没有多阶段取舍），所以进度条结论直接取引擎状态即与结果页一致，单测逐状态核对。 |
| 1007 | `Test: 澳大利亚递交 191 与签证过期结局的文案和评估` | review111-1 问题 2、review111-3 | 两项核对后不需要改代码，补单测。问题 2：每位角色只有一种申请（护士 191、毕业生 191 香港类别，路径开局即定），`endingText` 的 `settled` 直接取角色自己的文案、不读任何申请旗标，不存在"`ending` 效果先定稿、`actionFlags` 后写旗标"的错位，所以没有加 `beforeAction`。review111-3：时间线里没有单独的"身份有效""续签待决"字段，签证的到期日（`visas` 最后一项的 `to`）就是身份状态；过期结局在新季首日评估，引擎按 Sch 1 item 1139(3) 不再认定递交时持有合资格签证，把持签年限判为未满足，路径为未满足，结果页对同一草稿也是未满足。游戏没有建模过桥签证，所以没有"续签待决"要写为否。 |
| 1008 | `Docs: 任务 103 合入 main 与试点修正跟进报告` | brief 第 3 项 | 本节与 PROGRESS。 |
| 1009 | `Fix: 澳大利亚补齐仍带英国语境的共用文案` | review111-1 建议 1（统筹追加） | 内容包设 `fishingSpot`（码头 / the jetty），日记与旅程写「在码头抛竿」「码头抛竿 N 次」；家具名抽成 `auFurnishingNames`（藤编扶手椅、遮光窗帘、台灯），商店标签与结局「一点点布置的家」同源，商店显示不变；新增 `au.game.kitchenNoIngredients`「现在凑不齐任何一道菜的食材：蔬菜来自社区菜园的收成，鲬鱼要去码头钓。」及英文。共用外壳与 `game.ts` 未改，只用 main 已有的两个可选字段。 |
| 1010 | `Docs: 任务 103 报告补英国语境文案的修改` | — | 本节第 1、2、4 段相应更新与 PROGRESS。 |
| — | `Merge: 合入 main（加拿大完整版页面 #84）` | brief 第 1 项 | 跟进期间 main 又合入了加拿大完整版页面，提交完整验收前再合一次。冲突同样 4 处：`pagesByCountry` 澳大利亚保留带 `'game'` 的行、加拿大照 main；缓存版本保持 `2026-11-25-augame`；`PROGRESS.md` 取并集。加拿大改动不涉及澳大利亚模块与共用游戏外壳。 |

brief 第 2 项第 3 条（季中按当天日期写进时间线的事）核对结果：澳大利亚时间线里带日期的只有出境记录，而出境由共用 `game.ts` 在回国所在季的季首才写入（`recordReturn` 要求 `state.date ≥ trip.to`），所以写进时间线时返回日不晚于评估日；体检、无犯罪证明、评税通知都是不带日期的状态，季中办完后游戏立即按季首日期重新评估，结局草稿用同一份时间线与同一模拟日期。游戏内评估（`auRules.evaluate`）与结局链接草稿（`gameDraft`）本来就是同一份评估日时间线，第 1006 项的回读单测覆盖了"同季办完体检和无犯罪证明后离开"与"探亲回来"两种状态。补充第 2 点（只留该路径问卷会问的答案）：191 的问卷显示第 0、1、4、6 步，时间线只有这四步的字段，各步内的字段不按路径再隐藏；分享编码本身也会按 `activeAustraliaAnswers` 去掉隐藏步骤的答案，回读得到的草稿与 `gameDraft` 完全相等，说明没有被剪掉的答案，所以没有加裁剪代码。

### 2. 怎么验证的

- 每项先写回归测试并确认失败，再修：
  - 1005：网页单测「Australian recipes keep their own cooking steps in %s」，修前 `gameKey('au', 'game.prepare-flathead-and-chips')` 返回不带前缀的键；修后中英文通过，澳大利亚沙拉是「切块，挤一点柠檬汁」，英国沙拉仍是「轻轻拌匀 / Toss gently」。
  - 1006：网页单测「the ending link opens the same %s timeline on the Australia result page」按角色循环：开局、探亲一个月回来（下一季）、同季在车站体检并到邮局办无犯罪证明后离开、证件齐全在路径满足时递交 191（护士 2027-12-01，毕业生 2027-09-01）、证件齐全却在签证到期前没有递交（护士 2029-09-01 季，毕业生 2029-06-01 季）。每个状态用结果页同一入口 `readPageResult(australiaModule, 'zh-CN', 片段, 'result')` 回读：无更正提示，草稿等于 `gameDraft(state)`、模拟日期等于季首日期、停在第 6 步；路径 status、earliestDate、timeEarliestDate 与各检查项的 status、kind 和游戏内显示（`shownResult`）一致，进度条结论等于结果页结论；递交为满足，过期为未满足。修前（合入 main 后）草稿与回读一致、无更正提示，但每个检查项的分类游戏内是空、结果页是 `time`/`requirement`/`budget`。状态栏用例补两条断言：移民代理的评估里有「时间条件」「费用预算」分类，进度详情的日期标签是「预计满足评估条件的日期」；把 `shell.tsx` 临时恢复原样运行，这两个用例与回读用例共 4 项失败，恢复修改后通过。
  - 1007：内容包单测「the %s lodges once the engine finds the stream met」补断言结局日志只有一条 `settled`、文案是角色自己的；新增「when the %s visa ends unlodged, the ending assessment shows the 191 not met」：证件齐全、到期前一季路径为满足，睡到季末得到 `overstayed`，结局评估的持签年限（`AU-191-time-held` / `AU-191-HK-time-held`）与路径都是未满足，进度条为未满足。首次运行即通过（核对项，代码未改）。
  - 每个 commit 前跑了受影响包的 `tsc --noEmit`、ESLint、Prettier 检查与 `au-pack`、`australia-game` 测试文件；1006 另跑了澳大利亚页面单测 `australia.test.tsx`、`australia-questionnaire.test.tsx`（与游戏单测共 42 项通过），确认抽出 `presentAustraliaResult` 后结果页不变。
- 整链（HEAD `4d52d8ee`，即第二次合入 main 之后、本报告提交前）：`export VITEST_MAX_WORKERS=2` 后 `pnpm lint && pnpm typecheck && pnpm test && pnpm build`，`GATE EXIT 0`：error-report 2、policy-data 23、engine 6,006（既有 1 项按默认跳过）、game 1,372（澳大利亚内容包单测 8 → 10）、web 1,097（澳大利亚游戏网页单测 7 → 9）项通过，英国与日本游戏既有单测全部通过；构建生成 66 个静态页面，`apps/web/out/australia/game.html` 已生成。
- 浏览器 e2e：确认 4484 端口空闲后 `cd apps/e2e && E2E_PORT=4484 npx playwright test tests/game.spec.ts tests/life.spec.ts tests/japan-game.spec.ts tests/australia-game.spec.ts --project=desktop --reporter=line`，31 项全部通过（英国 `game.spec.ts` 14、`life.spec.ts` 7，日本 5，澳大利亚 5），退出码 0；服务由 Playwright 的 webServer 起停，跑完端口已释放，`apps/e2e/test-results` 已删除。
- 视觉检查：用临时 Playwright 脚本（放在 `apps/e2e/tests/` 下跑完即删，未入库）无头截图。护士开局点开 191 进度条：详情里「时间条件最早满足 2027-11-04」「预计满足评估条件的日期 尚无法确定」，与结果页的日期标签一致。在金合欢湾站离开澳大利亚后的结局评估：「还差什么」列持签年限、ATO 评税通知、移民体检、警方证明，日期标为「预计满足评估条件的日期」，每个检查项后标「时间条件」「申请条件」「费用预算」，与结果页的分组写法相同。弹窗标题仍是共用外壳的「进入新一年前 → 进入新一年后」（见第 4 段第 2 条）。脚本里从结局点「在模拟器里打开这条时间线」那一步没有点到链接（超时），结果页本身没有截图，回读一致性由第 1006 项单测核对。

### 3. 没做或没验证的

- 试点"其他国家照做的要点"第 6 条里其余不在本 brief 范围内的做法没有逐条再核对；英国语境文案三处已按统筹追加的要求在第 1009 项改完。
- 游戏按季首日期评估，季中可玩日晚于签证到期日时理论上会出现"签证已过期仍可递交"。核对后澳大利亚不会出现：政府服务中心只在工作日开门，每季唯一的工作日是季首第 8 天之后的第一个周二（季首后第 9–15 天，见 `game.ts` 的 `firstWeekday(addDays(date, 7), 2)`；review103g-1 建议 5 更正了原来写的"第 8–14 天"），两位角色签证到期的那一季（护士 2029-09-01 季，到期 2029-11-03；毕业生 2029-06-01 季，到期 2029-07-14）工作日都在到期日前。没有为此加单测。这里只核对了工作日，不够：毕业生那一季的总决赛（2029-08-25）在签证到期之后，当天仍显示签证有效、路径满足，见下文"审核修正（review103g-1）"风险 1。
- 没有跑 a11y 等其他 e2e spec 与 mobile project；英国 e2e 截图基线本机仍忽略，没有比对。

### 4. 发现与建议（范围外，未实现）

1. （已做，第 1009 项）试点 review111-1 建议 1 的三处英国语境：日记与旅程的抛竿地点（`fishingSpot` 设为码头）、空厨房提示（`au.game.kitchenNoIngredients`，鲬鱼与码头）、结局"一点点布置的家"的家具名（`furnishingNames` 与商店的藤编扶手椅、遮光窗帘、台灯同源）。
2. 共用外壳点开进度条时，详情弹窗的标题是 `game.progressChanges`「进入新一年前 → 进入新一年后」，与弹窗内容（某条路径的当前结论）不符；英国、日本、美国、澳大利亚都一样（美国任务 106 已报告），属共用外壳，本任务未改。
3. `sw.js` 缓存版本每次合并都会冲突，按最后合并的版本号处理即可。

## 审核修正（review103g-1）

审核意见：未参与实现的 Claude 只读审核第 1 轮（`review103g-1`，结论"通过"，无问题，风险 3 条、建议 6 条）。统筹要求罕见组合也做：风险 1–3 与建议 1、2、4、5 全做；建议 3 只做澳大利亚自己的部分（`au.game.councilDetails` 的地点名、自动退租与"搬到更便宜的合租房"时的 8578 说明），共用 `game.ts` 里菜园与"明亮住处"的文案、建议 6 的结局按钮对比度由统筹在共用修正里做。起点是统筹合入爱尔兰 main 后的 `7237fbb9`（PR #95）。共用外壳、`game.ts`、`content-pack.ts` 本轮仍没有改动。PROGRESS 从 1011 起，提交前查过所有本地与远端分支及各 worktree 的 PROGRESS（10xx 段其他任务只用到 1040–1052、1060–1073），1011–1017 没有被占用。第 1–4 节与上一节里与本节不符的说法以本节为准：护士开局的签证剩余月数现为 43（从首个可玩日 2026-03-10 算起，原来从季首算是 44）；香港类别探亲后只剩 PD-108 待确认时可以递交；探亲须赶得上签证到期前的工作日。

### 1. 做了什么（按 commit）

| PROGRESS | commit | 对应审核 | 内容 |
|---|---|---|---|
| 1011 | `Fix: 澳大利亚签证有效期与过期按当天日期判断（review103g-1 风险 1）` | 风险 1 | `visaMonthsLeft` 改为从当天（`state.day.date`）算到签证到期日，到期后为 0。新增 `assessedOn`：通常仍按季首评估（共用约定），若当天已晚于签证到期日，则按当天评估；`currentResult` 给出当天的评估（与季首相同时直接取 `state.result`）。`auRules.evaluate`、进度条、"还差"、移民代理与结局评估（`shownResult`）、进度详情的时间条件日期、递交开放判断与结局链接草稿的 `simulationDate` 都用它。毕业生 2029-06-01 季（485 到 2029-07-14）的总决赛 2029-08-25 当天：顶栏「签证剩余 0 个月」，评估与进度条为未满足；当天在车站离开，结局评估与链接回读都按 2029-08-25 评估、未满足。护士最后一季的农业展（2029-10-20）早于到期日，不受影响。e2e 的开局月数由 44 改为 43。 |
| 1012 | `Fix: 香港类别探亲后只剩 PD-108 待确认时可递交 191（review103g-1 风险 2）` | 风险 2 | 照日本试点 `longestPending` 的做法：评估为待确认、且除费用预算外只剩 `AU-191-HK-time-residence`（`pendingDetails` 含 PD-108）未满足时，政府服务中心开放 191 递交；标签补"连续通常居住由内政部核对"，说明写明 PD-108 由内政部在审理时核对。`beforeAction` 在递交时记下 `lodged-residence-pending`，`settled` 结局在角色文案后补一句"还待内政部个案核对（PD-108）"。香港类别的探亲说明如实写明：回来后的 3 年内这一项待确认、进度条不给日期，其他条件满足后仍可递交（原写"一直待确认"，review103g-2 建议 1 更正）。时间条件本身未满足（如 2026-12-01）时仍不开放。 |
| 1013 | `Fix: 澳大利亚探亲须赶得上签证到期前的工作日（review103g-1 风险 3）` | 风险 3 | 共用游戏在返程日之后的第一个季首把玩家带回，并从该季的工作日开始；`canTravel` 改为要求这个工作日不晚于签证到期日（返程日按当天日期加月数），赶不上的行程不提供。护士 2029-06-12、毕业生 2029-03-13 只能探亲 1 个月（3 个月会跳过下一季、直接过期）；回来后当季工作日仍可递交。探亲说明改为"回来后要赶得上签证到期前的一个工作日，赶不上的行程不提供"。 |
| 1014 | `Fix: 澳大利亚报税说明按路径写，申请费说明按费表生效日估算（review103g-1 建议 1、4）` | 建议 1、4 | 毕业生（191 香港类别）的报税说明改为"香港类别不看评税通知，报税只换来退税（游戏设定）"，护士仍写 3 份评税通知的要求；申请费说明改为"按 2026-07-01 生效的费率估算"，日期取 `auCharges.effectiveFrom`。 |
| 1015 | `Fix: 香港来电与圣诞邀请按季节和日期触发（review103g-1 建议 2）` | 建议 2 | `grad-home-call`（"这边三十四度，你那边冬天"）加 `season: 3`；`au-christmas` 加 `when: [{ dayKind: 'weekend' }]`，只在第 1 季的周末（12 月中旬）打来。 |
| 1016 | `Fix: 澳大利亚移民代理按钮名与各处换住址的 8578 说明（review103g-1 建议 3）` | 建议 3（澳大利亚部分） | `au.game.councilDetails` 改为「去移民代理那里看详情」；491 的 8578 说明抽成 `addressNotice`，搬去海景木板屋（另写"季末余额低时自动退租也一样"）、主动退租、"账户见底→搬到更便宜的合租房"三处都附上。 |
| 1017 | `Docs: 任务 103 审核修正报告（review103g-1）` | 建议 5 | 本节；第 3 段"第 8–14 天"更正为季首后第 9–15 天（第 8 天之后的第一个周二），并注明只核对工作日不够（风险 1）。 |

### 2. 怎么验证的

- 每项先写回归测试并确认失败，再改：
  - 1011：内容包单测「a festival after the visa has ended shows the lapse, and leaving is assessed that day」修前 `visaMonthsLeft` 为 1；网页单测「leaving on a festival after the visa has ended links the lapse on that day」修前顶栏没有「签证剩余 0 个月」。修后当天评估与 `evaluateAustraliaFull(..., simulationDate: '2029-08-25')` 相等，离开后链接用 `readPageResult` 回读：无更正提示、草稿等于 `gameDraft`、模拟日期 2029-08-25、各项与 `shownResult` 一致、未满足。
  - 1012：内容包单测「after a trip home, the Hong Kong stream can be lodged once only usual residence (PD-108) is pending」修前 2027-09-01 季政府服务中心没有 `settle`；修后可递交、结局叙述含 PD-108，2026-12-01（时间未满）仍不开放。网页单测补"带着 PD-108 待确认递交后的结局链接"回读，结论为待确认且与游戏内一致。
  - 1013：内容包单测「the %s cannot take a trip that would miss the last workday before the visa ends」修前车站列出 `travel-1`、`travel-3`；修后只有 `travel-1`，回来后当季仍可递交。
  - 1014：内容包单测「the tax and application notes follow each stream and the fee table date」修前毕业生的报税说明含"3 completed income years"。
  - 1015：内容包单测「the summer call from Hong Kong and the Christmas invitation come at their time of year」（毕业生 20 个种子玩到 2028-03-01）：把两处数据改动临时撤回运行，来电出现在第 4 季（种子 1，2027-10-16）而失败；恢复后通过。
  - 1016：内容包单测「every change of address says the game files the 491 notice」修前"搬到更便宜的合租房"没有说明；网页单测「the details button names the migration agent as the map does」修前文案含"事务所"。
  - 每个 commit 前跑了受影响包的 `tsc --noEmit`、ESLint、Prettier 检查与 `au-pack`（11 → 18 项）、`australia-game`（11 → 14 项）两个测试文件。
- 整链（HEAD `21821d34`，本报告提交前）：`export VITEST_MAX_WORKERS=2` 后 `pnpm lint && pnpm typecheck && pnpm test && pnpm build`，`GATE EXIT 0`：error-report 2、policy-data 23、engine 6,007（既有 1 项按默认跳过）、game 1,380、web 1,120 项通过；构建生成 70 个静态页面。
- 浏览器 e2e：确认 4484 端口空闲后 `cd apps/e2e && E2E_PORT=4484 npx playwright test tests/game.spec.ts tests/life.spec.ts tests/japan-game.spec.ts tests/australia-game.spec.ts --project=desktop --reporter=line`，31 项全部通过，退出码 0；跑完已删除 `apps/e2e/test-results`。
- 视觉检查：临时 Playwright 脚本（跑完即删）无头截图，护士开局顶栏「签证剩余 43 个月」，进度详情的按钮为「去移民代理那里看详情」。

### 3. 没做或没验证的

- 签证过期本身仍由共用游戏在下一季首日判为 `overstayed`（内容包没有"每天开始时"的钩子）。风险 1 修正后，签证到期后的那几天顶栏、评估、进度条和当天离开的结局都按当天显示失效，但当天仍可在镇上活动（政府服务中心不开门，探亲也不可选），季末才以过期结束。
- `state.result` 仍是共用游戏按季首（或某次行动后）缓存的评估；澳大利亚各处改读 `currentResult`，只有签证到期后的那几天会另算一次。
- 建议 6（结局主按钮对比度）与建议 3 的共用部分（英文日记的 allotment、季末自动退租日志的"明亮住处"）按统筹安排未改。
- 香港类别探亲后，进度条为"无法确定"、没有日期（引擎对 PD-108 的结论），本轮只在探亲说明里写明，没有另给时间条件的日期。
- 没有跑 a11y 等其他 e2e spec 与 mobile project；英国 e2e 截图基线本机仍忽略。

### 4. 发现与建议（范围外，未实现）

1. 如果希望签证到期当天就结束这一局，需要共用游戏在每天开始时调用 `rules.expired`（或给内容包一个按天的钩子）；这会影响所有国家，建议在共用修正里统一考虑。
2. 风险 3 的判断复制了共用 `beginDay` 里"季首第 8 天之后的第一个周二"这条规则（`rules.ts` 的 `workdayAfter` 注释里写明了出处）；若共用游戏以后改工作日的取法，需要同步。
3. 共用外壳点开进度条时，详情弹窗的标题仍是「进入新一年前 → 进入新一年后」（第 4 段"合入 main 与试点修正跟进"第 2 条）。

## 审核修正（review103g-2）

审核意见：未参与实现的 Claude 只读审核第 2 轮（`review103g-2`，结论"通过"，无问题，风险 1 条、建议 3 条）。统筹要求罕见组合也做，四项都处理。起点是统筹合入马来西亚规则后的 `b9996f4d`。共用外壳、`game.ts`、`content-pack.ts` 本轮仍没有改动。PROGRESS 从 1018 起：1018、1019 空着，但 1020–1029 已被任务 104 用掉，所以之后几行用小数号 1019.1–1019.3，提交前查过所有本地与远端分支及各 worktree。

### 1. 做了什么（按 commit）

| PROGRESS | commit | 对应审核 | 内容 |
|---|---|---|---|
| 1018 | `Fix: 澳大利亚探亲途中不送达要求到场的来电（review103g-2 风险 1）` | 风险 1 | 内容包加已有钩子 `eventAvailable`：出境期间（`state.trip`）不送达本包的电话卡。本包的四张电话卡（圣诞海滩邀请、同乡周日聚餐、宿务家里来电、香港来电）都来自金合欢湾或角色家里，邀请类要求到场；探亲途中送不出的电话由共用游戏照常记为"出行延后"，回来后若还在时机内再送达，过了时机就不再出现。 |
| 1019 | `Fix: 香港类别探亲说明写明待确认的年数，进度详情说明 0% 时仍可递交（review103g-2 建议 1）` | 建议 1 | 探亲说明改为"回来后的 3 年内这一项显示为待确认"（引擎只计递交前 3 年内回来的出境，年数取 `hongKongRegionalYears`，SRC-200 191.232），不再说"一直"。内容包导出 `residencePending`，进度详情在只剩 PD-108 待确认时加一句"进度条显示 0%，但政府服务中心开门的工作日就能递交"。PROGRESS 1012 与上一节 1012 行的"一直待确认"同步更正。 |
| 1019.1 | `Fix: 签证过期后快进警告改说本局将在季末结束（review103g-2 建议 2）` | 建议 2 | 当天晚于签证到期日时，澳大利亚 `visaStatus` 不再给 `validTo`（已没有签证在生效），共用外壳的快进警告因此改用 `au.game.fastVisaWarningNone`，文案改为「签证已到期，这一季结束时本局结束。」。澳大利亚两位角色的签证都有到期日，这条文案只会在过期后出现。警告下的「去政府服务中心」按钮由共用外壳无条件显示，只改内容包去不掉，按统筹的要求没有改共用外壳。 |
| 1019.2 | `Test: 澳大利亚 e2e 英文顶栏金额改按存档核对` | 验收中发现 | 本轮第一次跑四个游戏 e2e 时，`the English interface shows the visa, Aussie English and dollars` 失败 1 次：顶栏找不到写死的 `$15,000`。第一天的早间卡可能改动余额（例如护士的夜班加给首选项 +$420），而网页新游戏的种子是随机的；失败那次的 trace 已随 `test-results` 删除，没有留下实际金额，原因是按卡面推断的。改为读存档里的余额、按 en-AU 千分位核对；同一 spec 连跑 4 遍（20 项）通过。这个写法问题从本任务第一版 e2e 就有，与本轮改动无关。 |
| 1019.3 | `Docs: 任务 103 审核修正报告（review103g-2）` | — | 本节与 PROGRESS。 |

建议 3（顶栏不足一个月写"不足 1 个月"、过期写"已到期"）没有改：顶栏由共用 `hud.tsx` 用 `withCount(t('game.visa'), 'count', months)` 生成，只取 `visaStatus` 的月数，文案里只有 `{count}` 替换，没有按条件换句子的入口；只改澳大利亚的文案或配置做不到。需要共用外壳给 `VisaStatus` 加一个可选字段（例如过期、不足一个月两种状态），顶栏据此取 `<国家>.game.visaExpired`、`<国家>.game.visaUnderMonth` 一类的键，见第 4 段。

### 2. 怎么验证的

- 每项先写回归测试并确认失败，再改：
  - 1018：内容包单测「no call asks the player to turn up while they are away on a trip」（护士种子 1–40 中抽到圣诞来电的前 3 局，2026-12 季工作日出发探亲 1 个月）修前途中接到 3 次来电（第一次是种子 4 的 `au-christmas`）；修后途中没有任何来电。
  - 1019：内容包单测「after a trip home, the Hong Kong stream can be lodged…」补断言说明含"回来后的 3 年内"、不含"一直"，修前失败；网页单测「a Hong Kong application lodged with usual residence pending…」补断言：2027-09-01 季进度条为 0%，中英文进度详情含 `au.game.residencePending`，开局的详情不含，修前失败。
  - 1019.1：网页单测「leaving on a festival after the visa has ended…」补断言：2029-08-25 那天 `visaStatus` 为 `{ months: 0, renewed: false }`（没有 `validTo`），开局仍是 2029-07-14；`au.game.fastVisaWarningNone` 中英文为新文案。修前 `validTo` 仍是 2029-07-14。
  - 每个 commit 前跑了受影响包的 `tsc --noEmit`、ESLint、Prettier 检查与 `au-pack`（18 → 19 项）、`australia-game`（14 项）两个测试文件。
- 整链（HEAD `1f90f78b`，即 1019.1 之后）：`export VITEST_MAX_WORKERS=2` 后 `pnpm lint && pnpm typecheck && pnpm test && pnpm build`，`GATE EXIT 0`：error-report 2、policy-data 23、engine 6,131（既有 1 项按默认跳过；马来西亚规则合入后增加）、game 1,381、web 1,120 项通过；构建生成 70 个静态页面。1019.2 只改 e2e，之后没有重跑整链。
- 浏览器 e2e：确认 4484 端口空闲后跑四个游戏 spec（desktop）。第一次 30 项通过、1 项失败（见 1019.2）；修正后 `tests/australia-game.spec.ts` 用 `--repeat-each=4` 连跑 20 项通过，再跑一次四个 spec，31 项全部通过，退出码 0。跑完已删除 `apps/e2e/test-results`，端口已释放。

### 3. 没做或没验证的

- 建议 3 没有改（原因见第 1 段末）。
- 建议 2 的「去政府服务中心」按钮仍会显示（共用外壳）。
- 1018 只按"出境期间"拦电话，没有逐张判断哪些选项要求到场：本包四张电话卡在出境时都不合情理，整类拦下比给每张卡另写"出境时的选项"简单。
- 本地 `origin/main` 在统筹合入后又前进了（共用游戏外壳小修正 #98，含进度详情弹窗标题的修正），本分支没有再合入，按统筹安排由统筹合并。
- 没有跑 a11y 等其他 e2e spec 与 mobile project；英国 e2e 截图基线本机仍忽略。

### 4. 发现与建议（范围外，未实现）

1. 共用 `VisaStatus` 可加一个可选状态（如 `'expired' | 'under-month'`），顶栏与快进警告据此换文案、过期时不显示「去政府服务中心」按钮。日本、澳大利亚等签证有到期日的国家都能用；英国与日本不设时行为不变。

## 审核修正（review103g-3）

审核意见：Codex gpt-6.2-sol 只读审核第 3 轮（`review103g-3`，结论"需要修改"，问题 3 个、风险 2 个、建议 2 个），统筹要求先合入 main（含美国人生模拟 #93），再逐项修正。起点是统筹合入共用游戏修正后的 `b3d95d81`（PR #95）。PROGRESS 接在 1019.3 之后用 1310 起的整数，提交前查过所有本地与远端分支及各 worktree 的 PROGRESS，1310–1316 没有被占用。共用外壳、`game.ts`、`content-pack.ts` 本轮仍没有改动。

前面各节里与本节不符的说法以本节为准：

- 体检不再记为"满足健康要求"，只记办理日；健康一项一直是引擎的"待确认"，所以材料齐全后两位角色的路径显示为"待确认"（`UNKNOWN`），不是"满足"。191 的递交照日本做法，在"只剩由内政部核对的事项"时开放。
- 无犯罪证明、评税通知都是办理当季记下、下一季起计入问卷答案。
- 已递交的 191 按递交当天评估，结局链接的模拟日期是递交日。
- 缓存版本是 `2026-11-28-augame`。

### 1. 做了什么（按 commit）

| PROGRESS | commit | 对应审核 | 内容 |
|---|---|---|---|
| — | `Merge: 合入 main（美国人生模拟游戏 #93）` | 建议 2 | 冲突 6 处：`game-page.tsx`、`lib/game-country.ts`、`packages/game/package.json` 的国家登记取澳大利亚与美国的并集；`sw.js` 与 `about-page.test.tsx` 缓存版本改为 `2026-11-28-augame`；`PROGRESS.md` 取并集。`site-countries.ts` 自动合并，每国一行，澳大利亚与美国都保留 game 行。共用外壳新增的 `VisaStatus.pending` 与紧凑状态栏短文案以 main 为准，没有冲突。 |
| 1310 | `Fix: 澳大利亚报税按当天选财年，评税通知下一季起计入（review103g-3 问题 1）` | 问题 1 | 报税的开放判断、菜单标签、结果文案和评税通知记录都按办理当天（`state.day.date`）选财年。时间线加游戏专用的 `records`（不是问卷答案）：评税通知记为"财年 + 报税日"。`answersAt(timeline, 季首)` 生成问卷答案，只计入季首之前办好的事；游戏内评估和结局链接草稿都经它取答案，证据日期一致。护士 2026-08-29（总决赛）可以报 2025–26 财年，这份通知从 2026-09-01 季起计入。 |
| 1311 | `Fix: 澳大利亚无犯罪证明下一季才算收到，体检结果交给内政部（review103g-3 问题 2）` | 问题 2 | 申请无犯罪证明只记申请日（`records.police`），下一季起问卷才算"已提供"，当天不能凭它递交。体检只记办理日（`records.medical`），健康一项保持引擎的待确认，不再固定记为通过。照日本"只剩个案判断项待确认时仍允许递交"：除费用预算外，只剩体检结果（体检在本季之前已做）或香港类别的连续通常居住（PD-108）待确认时，政府服务中心开放递交。标签和说明写明由内政部核对，结局在角色文案后列出递交时待核对的事项。进度详情提示改为列出这些事项。活动说明与结果文案如实写明；"材料齐了"成就改为体检已做、证明已到。 |
| 1312 | `Fix: 澳大利亚 191 按实际递交日评估，结局链接用同一天（review103g-3 问题 3）` | 问题 3 | 递交时在 `beforeAction` 记下当天日期（`records.lodged`），`assessedOn` 对已递交的游戏返回这一天。以下几项都按递交当天的评估（`resultOn`：当天日期，加季首时已有的证据）判断：递交是否开放、标签、结局要补写的待核对事项。结局评估与结局链接草稿共用这一天的 `simulationDate` 与证据；递交后存档里的评估也更新为同一结果。 |
| 1313 | `Fix: 只剩内政部核对事项时的进度提示写明申请费条件（review103g-3 风险 1）` | 风险 1 | 进度详情提示补上"付得起申请费（金额）时"。金额取 `auCharges`，经内容包导出的 `lodgementFee` 读取。 |
| 1314 | `Fix: 探亲途中自动退租，回国那一季补记 8578 住址通知（review103g-3 风险 2）` | 风险 2 | 季末余额不足时，共用游戏会自动退掉海景木板屋，但内容包没有对应的搬家效果。澳大利亚为此加 `afterQuarter`：持 491 时，自动退租后第一个不在国外的季首，记一条住址变更与同日在线通知（`records.addresses`，SRC-200 Sch 8 condition 8578），日记写明日期。探亲途中退租的，在回国那一季记。485 没有 8578，不记。 |
| 1315 | `Fix: 签证到期前已无可递交工作日时，快进警告说明窗口已关（review103g-3 建议 1）` | 建议 1 | 内容包新增 `lodgingDayLeft`，判断签证到期前是否还有政府服务中心开门的工作日（当天营业中，或之后某季的工作日）。没有时，澳大利亚 `visaStatus` 不给 `validTo`（共用外壳只在快进警告里读它），快进警告改用 `au.game.fastVisaWarningNone`："来不及递交 191 了……签证到期所在的季度结束时，本局结束"。 |
| 1316 | `Docs: 任务 103 审核修正报告（review103g-3）` | — | 本节与 PROGRESS。 |

建议 1 的另一半没有做：顶栏区分"不足 1 个月"和"已到期"。main 的共用外壳只新增了 `VisaStatus.pending`，含义是"已递交的申请待决"，设上后会关掉倒计时、到期提醒和快进警告，也只有一种替代文案。拿它表示"已到期"会丢掉上面这条快进警告，"不足 1 个月"也表达不了。所以顶栏没改，只改了澳大利亚的快进警告文案。

### 2. 怎么验证的

- 每项先写回归测试并确认失败，再改：
  - 1310：内容包单测「a tax return lodged on the day picks the income year of that day and counts from the next quarter」，修前 2026-08-29 家里没有报税动作。网页单测「a tax return lodged mid-quarter joins the ending link from the next quarter」，修前报税不可用（抛出"Activity is not available"）。修后，同季离开的结局链接草稿只有 2025 的通知，与游戏内一致，草稿里没有 `records`。原有报税用例改为在 2027-08-28 总决赛当天报 2026–27 财年，2027-09-01 季起才满 3 份。
  - 1311：内容包单测「the visa medical is recorded as done; its result stays with Home Affairs」修前健康一项为满足；「police certificates applied for today cannot back a 191 lodged today」（毕业生 2027-09-14 申请，13:00 去政府服务中心）修前当天可递交。修后当天不开放，2027-12-01 季开放。原有用例里直接把健康写成"通过"、警证写成"已提供"的准备步骤，全部改为游戏自己的记录（首季办理），预期相应改为待确认、只剩体检结果。
  - 1312：内容包单测「a 191 is assessed on the day it is lodged, with the evidence of its quarter」，修前没有递交日。网页回读用例要求递交结局的模拟日期为递交日（护士 2027-12-14、毕业生 2027-09-14），修前分别是 2027-12-01、2027-09-01。
  - 1313：网页单测里香港类别"只剩待核对事项"的进度详情要含 `AUD 6,135`，修前不含。
  - 1314：内容包单测「a lease that runs out while the nurse is away is reported under 8578 when she is back」（护士种子 1 租房后探亲 6 个月），修前没有记录；另加「a 485 holder has no 8578 notice to file when a lease runs out」。
  - 1315：网页单测「the fast-forward warning says when no workday is left to lodge before the visa ends」，修前毕业生 2029-06-16（周末，签证到 07-14，当季工作日 06-12 已过）仍给 `validTo`。修后：06-12 营业中有 `validTo`，当天 18:00 后与 06-16 没有；2029-03 季仍有。
  - 每个 commit 前都跑了受影响包的 `tsc --noEmit`、ESLint、Prettier 检查，以及 `au-pack`（19 → 25 项）、`australia-game`（14 → 16 项）两个测试文件。
- 整链（HEAD `eaffae0f`，即 1315 之后、本报告提交前）：`export VITEST_MAX_WORKERS=2` 后 `pnpm lint && pnpm typecheck && pnpm test && pnpm build`，`GATE EXIT 0`。error-report 2、policy-data 23、engine 6,131（既有 1 项按默认跳过）、game 1,407、web 1,141 项通过；构建生成 71 个静态页面，含 `/australia/game` 与 `/united-states/game`。
- 浏览器 e2e：确认 4484 端口空闲后，`cd apps/e2e && E2E_PORT=4484 npx playwright test tests/game.spec.ts tests/life.spec.ts tests/japan-game.spec.ts tests/united-states-game.spec.ts tests/australia-game.spec.ts --project=desktop --reporter=line`，37 项全部通过（英国 `game.spec.ts` 14、`life.spec.ts` 7，日本 6，美国 5，澳大利亚 5），退出码 0。跑完已删除 `apps/e2e/test-results`，端口已释放。
- 视觉检查：用内容包生成两份毕业生存档，经临时 Playwright 脚本（跑完即删，未入库）读档后无头截图。
  - 2027-09-14，探亲过、体检与警证已办：进度详情显示「只剩要由内政部核对的事项（体检结果 · 连续通常居住，PD-108）：……付得起申请费（AUD 6,135）时，政府服务中心开门的工作日就能递交。」
  - 2029-06-16 周末按快进：警告显示「来不及递交 191 了：……签证到期所在的季度结束时，本局结束。」，下面仍有共用外壳的「去政府服务中心」按钮。

### 3. 没做或没验证的

- 顶栏的"不足 1 个月 / 已到期"没有区分（原因见第 1 段末）。签证过期后快进警告下的「去政府服务中心」按钮仍由共用外壳显示。
- 体检结果交给内政部后，引擎没有"体检已做、结果待评估"这个答案，所以：
  - 游戏内和结果页对健康一项都显示待确认，体检做没做看不出区别。
  - 材料齐全后进度条显示"无法确定"，可递交要看进度详情的提示和政府服务中心的标签。
- 递交按当天评估，进度条和"还差"仍按季首评估（共用约定）。毕业生的探亲行程在季首与工作日之间移出 3 年窗口时，两边会不一致：进度条仍是待确认，政府服务中心按当天已满足，标签不再提 PD-108。本轮没有为这种情形单独加测试。
- 风险 2 只给自动退租补了住址通知记录。主动租房、退租和"账户见底→搬到更便宜的合租房"仍按说明里"在线通知算进搬家手续"处理，没有逐次记日期。
- 没有跑 a11y 等其他 e2e spec 与 mobile project；英国 e2e 截图基线本机仍忽略。

### 4. 发现与建议（范围外，未实现）

1. 共用 `VisaStatus` 可加一个与 `pending` 分开的状态（例如过期、不足一个月），顶栏和快进警告据此换文案，过期时不显示「去政府服务中心」按钮。
2. 澳大利亚问卷与引擎可考虑给健康一项加"已体检、待内政部评估"的答案。这样游戏和结果页都能区分"还没体检"和"等结果"；属于引擎与问卷改动。
3. `lodgingDayLeft` 与风险 3 的 `workdayAfter` 都复制了共用 `beginDay` 里"季首第 8 天之后的第一个周二"的规则；共用游戏若改工作日的取法，需要同步。

## 审核修正（review103g-4）

审核意见：Codex gpt-6.2-sol 只读审核第 4 轮（`review103g-4`，结论"需要修改"，问题 2 个、风险 1 个、建议 2 个）。统筹要求先合入 main（日本游戏跟进 #101、希腊人生模拟 #92、文档 #103），再逐项修正，只修常见情形下可复现的问题。起点是 `1cbe4e40`（PR #95）。

PROGRESS 从 1317 起，提交前查过所有本地与远端分支及各 worktree：1317–1319 空着，1320–1326 已被任务 107 用掉，所以之后几行当时用了小数号 1319.1、1319.2；统筹随后把这两行改成整数 1352、1353，下表与 PROGRESS 一致。共用外壳、`game.ts`、`content-pack.ts` 本轮仍没有改动；提交前的敏感信息检查每次都通过。

前面各节里与本节不符的说法以本节为准：

- 进度详情按当天评估，与政府服务中心一致。
- 签证到期前已没有可递交工作日时，季初签证提醒与快进警告用共用 `visaNotice` 换文案，`visaStatus.validTo` 恢复为签证真实到期日。
- 缓存版本是 `2026-11-28-augame2`。

### 1. 做了什么（按 commit）

| PROGRESS | commit | 对应审核 | 内容 |
|---|---|---|---|
| — | `Merge: 合入 main（日本游戏跟进 #101、希腊人生模拟游戏 #92、文档 #103）` | 建议（同步 main） | 冲突 6 处：游戏注册三处（`game-page.tsx`、`lib/game-country.ts`、`packages/game/package.json`）取澳大利亚、希腊、美国的并集；`sw.js` 与 `about-page.test.tsx` 缓存版本改为 `2026-11-28-augame2`；`PROGRESS.md` 取并集（main 新加的 union 合并属性在第一次合入时仍冲突）。`site-countries.ts` 自动合并，有游戏的国家都保留 game 行。共用外壳新增的 `GameCountry.visaNotice` 以 main 为准。 |
| 1317 | `Fix: 澳大利亚读档兼容没有日期记录的旧存档（review103g-4 问题 1）` | 问题 1 | 共用外壳读档时先调用国家的 `evaluate`。澳大利亚在这里经 `restoreRecords` 给没有 `timeline.records`（或缺 `addresses`）的存档补上空记录；答案里已有的进度（警证、体检、评税年份等）原样保留，读档后可继续玩。 |
| 1318 | `Fix: 可递交窗口按递交耗时计算截止时刻（review103g-4 问题 2）` | 问题 2 | `lodgingDayLeft` 判断当天能否递交时，按 `settle` 动作的分钟数算截止时刻，与共用菜单"做完要在关门前"的规则一致。签证到期前最后一个工作日：16:00 时快进警告和递交选项都还开着，16:01 起两者同时关闭。 |
| 1319 | `Fix: 进度详情按当天评估，与政府服务中心一致（review103g-4 风险）` | 风险 | 新增 `assessedToday`（当天日期，或更晚的评估日）。进度详情的路径结论、时间条件日期和"只剩内政部核对事项"的列表，都取这一天的评估，也就是政府服务中心递交时用的那一份。旧行程在季首与工作日之间移出三年窗口时，进度详情不再多列 PD-108。进度条和"还差"仍按共用约定取季首评估。 |
| 1352 | `Fix: 可递交窗口关闭的提示改用共用 visaNotice（review103g-4 建议）` | 建议（`visaNotice`） | 签证到期前已没有可递交工作日时，季初签证提醒与快进警告都换成内容包的 `lodgingClosed` 文案。`visaStatus.validTo` 恢复为签证真实到期日（上一轮为了换警告文案把它去掉过），`au.game.fastVisaWarningNone` 恢复原文。 |
| 1353 | `Docs: 任务 103 审核修正报告（review103g-4）` | — | 本节与 PROGRESS。 |

建议里有三件事没有做，原因如下：

- **状态栏区分"不足 1 个月"和"已到期"**：`visaNotice` 只替换季初提醒和快进警告的文字，状态栏（`hud.tsx`）不读它；状态栏只读 `visaStatus` 的月数与 `pending`，`pending` 表示"申请待决"，设上后会关掉提醒和快进警告。
- **快进警告不再带「去政府服务中心」按钮**：按钮由 `game-client.tsx` 在快进警告里无条件渲染，`visaNotice` 只换文字。
- **结局旁白的"菜地"改成"社区菜园"**：这句"菜地收成 N 次"写死在共用 `game.ts` 的结局旁白里。内容包只能改抛竿地点（`fishingSpot`），收成没有对应的入口。

三件都要改共用代码，本轮未改。

### 2. 怎么验证的

- 每项先写回归测试并确认失败，再改：
  - 1317：网页单测「a save from before the game kept dated records still continues」，存档是去掉 `records`、警证与体检写在答案里的毕业生旧格式。修前 `previewGameSave` 返回 `available: false`；修后可读，记录补成空的，警证、评税年份与属性不变，能睡到下一季（2026-06-01）。
  - 1318：内容包单测「the last day to lodge closes when a 191 no longer fits before the centre shuts」（毕业生 2029-06-12）。修前 16:01 时 `lodgingDayLeft` 仍为真，但递交已不在菜单里；修后 16:00 两者都开、16:01 两者都关。
  - 1319：网页单测「the progress detail lists what the service centre would check that day」（毕业生 2026-03-10 探亲 3 个月，2029-06-12）。修前进度详情列出 PD-108，而政府服务中心标签只写体检结果；修后两边一致。
  - 1352：原有用例改为核对 `visaNotice`。修前 `visaNotice` 不存在，用例失败。修后：2029-06-12 营业时没有提示，`validTo` 为 2029-07-14；18:00 后与 06-16 显示"来不及递交 191 了"；签证过期后的总决赛当天 `validTo` 仍是 07-14，提示写"签证到期所在的季度结束时，本局结束"。
  - 每个 commit 前都跑了受影响包的 `tsc --noEmit`、ESLint、Prettier 检查，以及 `au-pack`（25 → 26 项）、`australia-game`（16 → 18 项）两个测试文件。
- 整链（HEAD `e64cd6ff`，即 1352 之后、本报告提交前）：`export VITEST_MAX_WORKERS=2` 后 `pnpm lint && pnpm typecheck && pnpm test && pnpm build`，`GATE EXIT 0`。error-report 2、policy-data 23、engine 6,131（既有 1 项按默认跳过）、game 1,436、web 1,165 项通过；构建生成 72 个静态页面。
- 浏览器 e2e：确认 4484 端口空闲后，`cd apps/e2e && E2E_PORT=4484 npx playwright test tests/game.spec.ts tests/life.spec.ts tests/japan-game.spec.ts tests/united-states-game.spec.ts tests/greece-game.spec.ts tests/australia-game.spec.ts --project=desktop --reporter=line`，42 项全部通过（英国 `game.spec.ts` 14、`life.spec.ts` 7，日本 6，美国 5，希腊 5，澳大利亚 5），退出码 0。跑完已删除 `apps/e2e/test-results`，端口已释放。
- 视觉检查：用上一轮生成的两份毕业生存档，经临时 Playwright 脚本（跑完即删，未入库）读档后无头截图。2029-06-16 按快进，警告经 `visaNotice` 显示「来不及递交 191 了……」；2027-09-14 的进度详情列出待核对事项与申请费，与上一轮显示一致。

### 3. 没做或没验证的

- 状态栏的"不足 1 个月 / 已到期"、快进警告下的按钮、结局旁白的"菜地"三项没改（原因见第 1 段末）。
- 读档兼容只补空记录，不把旧格式里写在答案中的体检"通过"改成新的"待内政部评估"。旧存档读入后保留原来的有利结果；体检与警证动作因没有记录会再次出现。
- 进度详情按当天评估，进度条与"还差"仍按季首。在审核指出的边界情形下，两者列出的待确认事项可能不同。
- 没有跑 a11y 等其他 e2e spec 与 mobile project；英国 e2e 截图基线本机仍忽略。

### 4. 发现与建议（范围外，未实现）

1. 共用外壳可让状态栏也读 `visaNotice`，或给 `VisaStatus` 加与 `pending` 分开的状态，并在提示不需要时不渲染「去政府服务中心」按钮。日本、美国、希腊、澳大利亚的签证都有到期日，都能用上。
2. 共用 `game.ts` 的结局旁白可仿照 `fishingSpot` 加一个收成地点（如 `gardenSpot`），各国把"菜地"换成自己的地点名。

## 审核修正（review103g-5）

审核意见：Codex gpt-6.2-sol 只读审核第 5 轮（`review103g-5`，结论"需要修改"，问题 3 个、风险 1 个、建议 1 个）。起点是 `c75eaabc`：统筹已把上一轮的 PROGRESS 1319.1、1319.2 改成整数 1352、1353，上一节已同步改号。本轮 PROGRESS 用 1354 起的整数，1360 起已被任务 124 使用，本轮只用到 1358。共用外壳、`game.ts`、`content-pack.ts` 本轮仍没有改动，提交前的敏感信息检查每次都通过。

问题 1、2 的取舍：两条都出在 PR 预览期的旧存档上（读入后体检仍判通过、已递交的旧档结果页用季首日期）。澳大利亚游戏还没上过 main，旧存档只存在于用过 PR 预览的浏览器里。统筹决定不迁移预览期旧档：

- 存档键换成新版本，旧键下的存档读入时按"没有存档"处理。
- 删掉上一轮为旧档补空记录的迁移（`restoreRecords`）及其测试。
- 上一节 1317 的读档兼容以本节为准，已撤销。

### 1. 做了什么（按 commit）

| PROGRESS | commit | 对应审核 | 内容 |
|---|---|---|---|
| 1354 | `Fix: 澳大利亚换存档键，PR 预览期旧存档按没有存档处理（review103g-5 问题 1、2）` | 问题 1、2 | 澳大利亚配置的 `storageKey` 加 `r2-` 前缀，存档键变为 `au-immigration-life-r2-v3:<角色>`。旧键 `au-immigration-life-v3:<角色>` 下的存档不再读取，玩家看到的是新游戏。静音键 `au-immigration-life-muted` 不变；e2e 读存档的键同步更新。删掉 `restoreRecords` 及其单测，改为一条"旧版本存档按没有存档处理"的网页单测。 |
| 1355 | `Fix: 墨尔本杯医院事件改为赛前活动（review103g-5 问题 3）` | 问题 3 | 医院只在每季唯一的工作日开门，春季那天在 9 月，比赛在 11 月。事件改为赛前活动："墨尔本杯抽签表"：休息室贴出抽签表，护士长预告到时评最佳头饰。选项改成"先用手术帽和纱布做一顶"和"在抽签表上写个名字就好"，中英文都不再说当天是比赛日或在看直播，效果不变。 |
| 1356 | `Fix: 递交窗口关闭后进度详情改为提示来不及递交（review103g-5 风险）` | 风险 | 进度详情用与快进警告同一个判断（`lodgingDayLeft`）。还能递交时，照旧提示"只剩由内政部核对的事项……工作日就能递交"；最后一个工作日错过截止后，改为显示"来不及递交 191 了"。 |
| 1357 | `Fix: 主动搬家、退租与债务搬家也按当天记 8578 住址通知（review103g-5 建议）` | 建议 | 复用自动退租那套记录（抽成 `recordMove`）：持 491 时记 `records.addresses`（变更日与通知日都是当天）并写日记，485 不记。搬去海景木板屋与主动退租在 `afterAction` 里记；"账户见底→搬到更便宜的合租房"经内容包新加的 `afterChoice` 记。 |
| — | `Merge: 合入 main（改名遗留的线上缺陷 #104）` | 统筹第 5 点 | 合入 `3d1d5f32`，没有冲突。游戏登记仍是英、日、澳、希、美五国（`game-page.tsx`、`lib/game-country.ts`、`packages/game/package.json` 都核对过），缓存版本保持 `2026-11-28-augame2`。 |
| 1358 | `Docs: 任务 103 审核修正报告（review103g-5）` | — | 本节、上一节改号与 PROGRESS。 |

### 2. 怎么验证的

- 每项先写回归测试并确认失败，再改：
  - 1354：网页单测「a save from the PR preview, before the dated records, counts as no save」，修前读档返回经迁移的旧状态；「…its own save and sound keys」要求新存档写到 `au-immigration-life-r2-v3:nurse`，修前是旧键。
  - 1355：内容包单测「the Melbourne Cup card in September is set before the race」（护士种子 18，2026-09-15 15:00 进医院），修前标题"墨尔本杯那天"命中。
  - 1356：网页单测「the progress detail says when the last day to lodge has passed」（毕业生 2029-06-12），修前 16:01 的详情没有窗口关闭的提示；修后 16:00 仍提示可递交，16:01 起只显示"来不及递交"。
  - 1357：内容包单测「the nurse’s own moves record the new address and its notice on the day」，修前 `records.addresses` 为空；修后租房、退租、债务事件各记一条同日通知，485 的毕业生租房不记。自动退租用例的记录随之多出开局租房那一条。
  - 每个 commit 前都跑了受影响包的 `tsc --noEmit`、ESLint、Prettier 检查，以及 `au-pack`（26 → 28 项）、`australia-game`（18 → 19 项，旧档迁移用例换成"按没有存档处理"）两个测试文件。
- 整链（HEAD `480f1622`，即合入 main 之后、本报告提交前）：`export VITEST_MAX_WORKERS=4` 后 `pnpm lint && pnpm typecheck && pnpm test && pnpm build`，`GATE EXIT 0`。error-report 3、policy-data 23、engine 6,131（既有 1 项按默认跳过）、game 1,438、web 1,174 项通过；构建生成 72 个静态页面。没有出现超时。
- 浏览器 e2e：确认 4484 端口空闲后，`cd apps/e2e && E2E_PORT=4484 npx playwright test tests/game.spec.ts tests/life.spec.ts tests/japan-game.spec.ts tests/united-states-game.spec.ts tests/greece-game.spec.ts tests/australia-game.spec.ts --project=desktop --reporter=line`，42 项全部通过（英国 `game.spec.ts` 14、`life.spec.ts` 7，日本 6，美国 5，希腊 5，澳大利亚 5，含用新存档键读档的用例），退出码 0。跑完已删除 `apps/e2e/test-results`，端口已释放。
- 视觉检查：本轮可见的改动只有事件卡和进度详情里的文字，都由网页与内容包单测按渲染结果核对，没有另外截图。

### 3. 没做或没验证的

- 用过 PR 预览的浏览器里的澳大利亚旧存档不再读取，玩家要重新开始（统筹决定）。
- 上一轮列出的三项共用外壳事项仍没改：状态栏区分"不足 1 个月 / 已到期"、快进警告下的按钮、结局旁白的"菜地"。
- 没有跑 a11y 等其他 e2e spec 与 mobile project；英国 e2e 截图基线本机仍忽略。

### 4. 发现与建议（范围外，未实现）

1. 新西兰分支在共用外壳里加的存档 `clientVersion` 进入 main 后，澳大利亚可以改用它表示存档版本，去掉 `r2-` 键前缀；届时需要处理一次键名迁移，或接受 `r2-` 键下的存档也按"没有存档"处理。
