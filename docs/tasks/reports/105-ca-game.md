# 任务 105 · 加拿大人生模拟游戏

## 1. 做了什么（按 commit）

| PROGRESS | commit | 内容 |
|---|---|---|
| 580 | `Feat: 加拿大人生模拟内容包与规则适配` | `packages/game/src/packs/ca/` 内容包与 `@uk-immigration/game/ca`、`ca/presentation` 入口；评估适配器把时间线交给 `evaluateCanadaFull`；单测 `packages/game/test/ca-pack.test.ts`。 |
| 581 | `Feat: 接入加拿大人生模拟页面、地图与美术` | `/canada/game` 页面；`app/canada/game/` 的国家配置、场景子类与场景绘制、音效；枫港地图与原创横幅；注册表 `hasGame: true`、加拿大首页游戏入口、离线清单与缓存版本；中英文案；内容包补 `nextStep`（IRCC 办公室的下一步提示）；网页单测 `apps/web/test/canada-game.test.tsx`。 |
| 582 | `Test: 加拿大人生模拟 e2e` | `apps/e2e/tests/canada-game.spec.ts`。 |
| 583 | `Fix: 野生蓝莓改用通用物品图标` | 截图检查时发现蓝莓借用了鱼的图标，改用通用物品图。 |
| 584 | `Docs: 任务 105 报告` | 本报告。 |

照日本试点的结构做：内容包 `index.ts` 按英国同名导出，网页 `app/canada/game/` 有 `country.ts`、`sound.ts`、`shell.tsx`、`scene.ts`、`scene-art.ts`、`town-canvas.tsx`、`game-client.tsx`、`page.tsx`。

### 共用外壳与共享文件的改动

- `apps/web/app/game-shell/`：没有改动。
- 只加一行或一项登记（与澳大利亚、新西兰合并时会在同一位置冲突，按并集处理）：`app/game-page.tsx`（`gameClients.ca`）、`lib/game-country.ts`（`gameArt.ca`）、`lib/site-countries.ts`（`ca` 的 `hasGame: true` 与 `pagesByCountry.ca` 加 `game`）、`public/sw.js` 与 `test/about-page.test.tsx`（缓存版本 `2026-11-24-v6` → `2026-11-24-v7`，按最后合并的版本号处理）、`packages/game/package.json`（`./ca`、`./ca/presentation`）。
- `PROGRESS.md` 行号 580–584 插在 577 之后；brief 分配的 580–589 在本分支没有被占用。

### 角色（原创）

| ID | 名字 | 起点 | 评估路径（两列进度） | 起始日期 |
|---|---|---|---|---|
| `citizen` | 周婉宁 / Wanning Zhou | 成都人，2022-08-25 持学签到哈利法克斯读海洋科学硕士，留在港湾医院检验科，2025-06-02 成为永久居民；2025 年底回国过节 20 天 | 居住义务 `CA-RESIDENCY`、普通入籍 `CA-CITIZENSHIP` | 2026-03-01 |
| `graduate` | 阿迪蒂·拉奥 / Aditi Rao | 浦那人，2023-08-25 来读两年制护理课程，2025-06-13 毕业，持毕业生工作许可（至 2028-06-30）在港湾医院做护理助理（NOC 33102，TEER 3），和魁北克室友合租 | 大西洋移民项目 `CA-AIP`、普通入籍 `CA-CITIZENSHIP` | 2026-03-01 |

时间线就是加拿大问卷的答案（`CaFullRequest` 去掉 `simulationDate`、`locale`），另带几项游戏字段：`goals`（两列对应的路径）、`arrived`（进度条起点）、`document`（顶栏倒计时的 PR 卡或工作许可，及印在上面的虚构到期日）、`annualIncome`、`job`（在职经历，评估时按"到前一天为止"计入 `atlantic.workHistory`）。`caRequest` 去掉这些字段后交给引擎，结局链接用同一函数拼回问卷草稿。所有出入境、报税、证件日期和收入都是虚构的个人事实，不是政策数字。各有开场事件与 5 张专属事件卡。

### 地点（18）

彩色排屋公寓 `home`、港湾医院 `work`、枫港社区学院 `college`（英语晚课、CELPIP）、公共图书馆 `library`（练听力、读《发现加拿大》、春季免费报税诊所、在线申请无犯罪证明）、家庭诊所 `gp`、咸海鸥酒馆 `pub`（donair 与本地啤酒、周末厨房派对）、晨潮咖啡 `cafe`（双糖双奶与枫糖甜甜圈，可外带）、海港杂货铺 `shop`、移民顾问事务所 `council`（查看评估）、安家服务中心 `newcomer`（安家计划、英语角、入籍考试辅导课）、IRCC 办公室 `visa`（入籍签署、入籍考试、宣誓仪式、AIP 递交）、渡轮码头 `station`（探亲、坐渡轮去达特茅斯、离开加拿大）、海港农夫市集 `market`（周末与节日上午，燕麦饼、野生蓝莓、枫糖浆、花，街头小提琴）、社区菜园 `allotment`、钓鱼码头 `pond`、社区告示板 `board`、海滨广场 `green`（节日）、海滨长椅 `bench`（看船、健走会）。

### 镇民（7 + 1 位室友）

多琳·麦克艾萨克（布雷顿角来的退休老师，菜园与百家宴召集人）、格里·布德罗（退休阿卡迪亚龙虾渔民，天天在码头钓鱼）、迈克·杜塞特（咸海鸥酒馆老板，周末办厨房派对）、邦妮·夏松（晨潮咖啡老板，周末在市集摆果酱摊）、法蒂玛·海达里（安家服务中心顾问，十几年前从喀布尔来）、夸梅·门萨（造船厂焊工，周末在广场教孩子踢球，2019 年入籍）、利奥·特朗布莱（小学生，鲭鱼专家与冰球右边锋）；克洛伊·加尼翁（魁北克来的海洋生物学学生）只在 `graduate` 局出现。每人有工作日、周末、雨雪天、节日排班，6–10 句对话（含季节、天气、心数和节日台词）、礼物偏好与反应。

### 节日（日期按惯例，不涉及政策）

冬季新斯科舍传统日（2 月第三个周一）冰上会：海滨冰场溜冰、雪上枫糖太妃；春季维多利亚日（5 月 25 日前的周一）风筝会与龙虾卷；夏季加拿大日（7 月 1 日）：国旗横幅、纳奈莫条，21:00 起港口烟花；秋季感恩节（10 月第二个周一）百家宴：长桌、南瓜派。各有专属活动（溜冰、放风筝、看烟花、带一道菜）、节日食物与结果文案。

### 活动、道具与菜谱

休息、午睡、练英语听力、读《发现加拿大》、搬到港景公寓/退租、上班、加晚班、问人事部转长期全职（AIP 聘书）、请人事部申请省担保、英语晚课、CELPIP、看家庭医生、donair 与啤酒、厨房派对、咖啡、买马斯科卡木椅/保暖窗帘/台灯、请移民顾问看评估、做安家计划、英语角、入籍考试辅导课、春季报税、申请无犯罪证明、签署入籍申请、入籍考试、宣誓入籍、递交 AIP 申请、回家探亲 1/3/6 个月、坐渡轮、离开加拿大、听街头小提琴、租菜地、看告示、看船、健走会、逛节日摊位与四个节日活动；另有共用的钓鱼（鲭鱼、青鳕、比目鱼、条纹鲈，按季节与天气）、种菜（土豆、芜菁、草莓、番茄、黄瓜、甜玉米；冬天菜园盖雪不种）、做菜（7 道：自制 poutine、鱼饼、海鲜玉米浓汤、水煮甜玉米、草莓酱、番茄黄瓜沙拉、黄油芜菁泥）、买东西、送礼、收信。

### 事件

日常 16 张：收垃圾的早上、雾里的渡轮、大雪封门、咖啡跑腿、厨房派对邀请、邻里聚餐邀请、利奥的冰球赛、码头上的龙虾笼、风暴后停电、自摘草莓、两句对不起、图书馆什么都能借、海岸清洁日、罂粟花、港口外的鲸鱼喷水、对岸的周六。来信 4 张（省担保信、无犯罪证明、入籍考试通知、宣誓仪式通知），都在下一季的工作日寄到；系统卡 5 张（英语考试未过、入籍考试未过、病倒、想家、账户见底）。

### 规则交给引擎

`caRules`（`packs/ca/rules.ts`）：

- `evaluate`：`evaluateCanadaFull(caRequest(timeline, date))`，结果列 `ca.current-law-2026-11`。
- `progress`：`pr` 列是角色的第一条路径（居住义务或 AIP），`cit` 列是普通入籍。路径 `MET` 为 100%；有实地居住时钟（R02/R08 的 `timeBaseline`）且为 `FUTURE` 时显示最早日期与"抵加日到最早日期"的时间进度；初次 PR 没有时钟，按已满足的非提示条件数显示。
- "今天递交"假设（`filedToday`、`readyToFile`）：入籍按今天签署并缴费核对，只留 IRCC 受理后才安排的公民考试（CA-R11，SRC-263）；AIP 按今天递交、缴联邦费用并录生物识别核对，只留收件后按指示做的体检（CA-R24，SRC-266）。其余非提示条件全部 `MET` 才开放递交。
- 加拿大专用效果：报税（上一税年记为 `filed`）、CELPIP（四项按聘书岗位要求的等级记录，`atlanticWork.higherLanguage`/`otherLanguage`）、聘书、安家计划、省担保（游戏设定的证书到期日，见第 4 节）、无犯罪证明、入籍签署、入籍考试（通过记 `passed`，未过记 `retry`）、宣誓（`oath: 'taken'`、授予日、授予时仍合资格）、AIP 递交。
- 费用一律取 `policy-data`：入籍 `citAdultProcessingFee + citRightFee`（CA$653，SRC-264）；AIP `federalFees.economicAdult + right + biometric`（CA$1,675，SRC-264）。笔记里的 1,095 天、5 年、半天折算与 365 天上限、3 个税年、20 题 15 题及格、警证 18 岁与 6 个月都从参数读出。
- `canTravel`：回来那天 PR 卡或工作许可仍有效；出境写入 `trips`，入籍最早日期随之后移。`expired`：工作许可过期且未递交即以 `overstayed` 结束；PR 卡到期不结束 PR 身份。
- 结局：入籍在宣誓后以 `settled` 结束，结局评估为 `MET`；AIP 在递交后以 `settled` 结束，结局评估只剩 CA-R24 待确认。

### 地图草图

56×40 格，`public/game/canada/town.json`，全部用 `modern-city/tiles.png` 的瓦片拼成；装饰由加拿大场景子类绘制。

```
北  云杉·枫树   [彩色排屋 黄|青|珊瑚] ‖ [港湾医院 H] [社区学院] ‖ [IRCC 办公室]🇨🇦[移民顾问]
        路灯 · 红色加拿大邮政信箱 · 公交站牌
═══════════════════════ 东西向马路 ═══════════════════════
   [杂货铺][晨潮咖啡] ‖ [咸海鸥酒馆] [家庭诊所] ‖ [公共图书馆] [安家服务中心·彩旗]
═══════════════════════ 东西向马路 ═══════════════════════
   [渡轮码头] 马斯科卡椅 长椅 ‖ 农夫市集（条纹棚、农产品箱） 海滨广场草坪🇨🇦 告示板 ‖ 社区菜园 6 块地
────────────────── 木栈道（木板纹）──────────────────
~~~ 港口：渡轮栈桥 · 钓鱼码头（龙虾笼）· 龙虾船 · 鸭子 · 往返渡轮 · 灯塔礁石 ~~~
```

公寓门在 (5,10)、出生点 (5,12)，与英国、日本地图一致。排屋按三户涂成黄、青、珊瑚色护墙板并给屋顶上色；医院门口有蓝底白 H；IRCC 办公室和海滨广场各有一面枫叶旗。季节色：冬季白雪地与深色云杉，屋顶积雪；春季新绿；秋季红枫；夏季保留瓦片原色。天黑后灯塔亮灯并扫光，渡轮全天往返（减少动态时停在栈桥）。节日在广场搭摊位、挂红白彩旗：传统日浇冰场并摆枫糖太妃雪槽，维多利亚日天上飘风筝，加拿大日挂大幅国旗、21:00 后放烟花，感恩节摆百家宴长桌、南瓜与干草垛。原创横幅 `public/game/canada/town-banner.png`：彩色排屋、红枫、钟楼、枫叶旗、咖啡馆、马斯科卡椅、龙虾笼、达特茅斯天际线、渡轮、龙虾船与灯塔。

## 2. 怎么验证的

- `export VITEST_MAX_WORKERS=2` 后运行 `pnpm lint && pnpm typecheck && pnpm test && pnpm build`，整条命令退出码 0：error-report 2、policy-data 23、engine 6,006（既有文案导出用例按默认跳过 1 项）、game 1,363（原 1,356 + 加拿大 7）、web 859 项通过，构建生成 38 个静态页面（含 `/canada/game`）。这次整链运行时，第 583 项的一行图标改动已在工作区，随后原样提交。开发中 game 包的声明构建报过一次 TS4023（`pathwayOf` 的推断类型引用了引擎未导出的类型），补返回类型后并入第 580 项提交。
- 内容包单测 `packages/game/test/ca-pack.test.ts`（7 项）：两位角色的开场、起始日期 2026-03-01、首个工作日 2026-03-10、属性与开场选项效果；PR 卡剩 52 个月、工作许可剩 27 个月；室友只在 `graduate` 局出现。引擎列 `ca.current-law-2026-11`；婉宁的居住义务 `MET`，入籍 `FUTURE`、最早 2027-06-22、进度 73%，未满足的只有 CA-R08、R11、R17；阿迪蒂的 AIP 进度 50%、待确认 R20、R24、R26、R55、R56、R58。2026-05-18 维多利亚日：广场活动 `festival`、`kite`，放风筝得到龙虾卷并记到访；市集货架。探亲 1 个月写入 `trips`，入籍最早日期推到 2027-07-22，季末日期 2026-06-01，存档 JSON 往返后下一季与不往返完全一致。AIP 全流程：聘书 TEER 3、安家计划、省担保申请、警证申请、CELPIP 四项按 `atlanticWork.higherLanguage` 记录；当季不能递交，下一季来信写入担保（2026-06-01）和警证后可递交，扣除的费用等于 `federalFees` 三项之和，结局 `settled`、只剩 CA-R24。入籍全流程：2027-06-01 不能签署、2027-09-01 可以，扣除 `citAdultProcessingFee + citRightFee`，签署后只剩 CA-R11；下一季收到考试通知，公民知识不足记 `retry` 并出未过卡，够了即 `passed`、路径 `MET`；再下一季宣誓，结局 `settled`，直接调用引擎复核为 `MET`。工作许可过期以 `overstayed` 结束。e2e 断言的日期与月数都来自这些单测的实际计算。
- 网页单测 `apps/web/test/canada-game.test.tsx`（8 项）：注册表与离线清单含 `/canada/game`，存档只写 `ca-immigration-life-v3:citizen`，静音写 `ca-immigration-life-muted`；两位角色的结局链接 `/canada/result#s=…` 经加拿大模块解码后与游戏草稿完全相同（问卷逐项校验通过），结果页两条路径的状态与游戏内一致；中英文状态栏显示加元、英语与身份证件月数，进度条显示「最早 2027-06-22 满足条件」，英文状态栏与进度条无中文，移民顾问事务所显示加拿大评估列；IRCC 办公室列出阿迪蒂的下一步（含 CELPIP），婉宁的提示带最早日期；所有物品、角色、镇民、横幅和招牌的图都存在；地图包含内容包的全部 18 个地点、镇民排班用到的全部锚点和 6 块菜地，出生点在公寓门下。
- 浏览器 e2e（本机静态构建，`E2E_PORT=4423`）：`npx playwright test tests/game.spec.ts tests/life.spec.ts tests/japan-game.spec.ts tests/canada-game.spec.ts --project=desktop --reporter=line`，31 项全部通过（英国 21、日本 5、加拿大 5），用时 2.0 分钟；跑完删除了 `apps/e2e/test-results`。
- 视觉检查：用 Playwright 无头截图（不占用共用内置浏览器）看过公寓内景、出门后的彩色排屋、海港街（杂货铺、咖啡馆、红色邮筒）、钓鱼码头与龙虾船、农夫市集、海滨广场、IRCC 办公室与旗杆、医院 H 标、社区菜园与夜里的灯塔，以及四个节日（传统日夜晚的冰场、维多利亚日风筝、加拿大日夜晚的横幅与烟花、感恩节长桌与秋季红枫）。据此把广场改成草坪、重画枫叶、把烟花移到广场上空、修正蓝莓图标。截图与生成脚本留在 scratchpad，未入库。

## 3. 没做或没验证的

- 截图基线未比对：本机 Playwright 默认忽略截图，按 brief 也没有新增基线。
- 没跑手机项目（`--project=mobile`）和 Axe；375 宽度只由 `canada-game.spec.ts` 的手机用例覆盖。
- 没有加拿大专属立绘和行走图：2 位角色和 8 位镇民借用现有 17 人的图（`caGameArt.cast`），名字与身份是新的。招牌沿用通用的 8 个图标（IRCC 办公室用签证中心的牌子；移民顾问、安家服务中心、医院没有牌子）。缺的素材见第 4 节。
- AIP 的体检在 IRCC 收件后按指示进行，游戏在递交时结束，所以 AIP 结局的评估里 CA-R24 仍为待确认；递交后的 PR 确认没有做。
- 入籍考试只记 `passed` / `retry`，不计次数；政策参数里的 3 次机会与最终未通过没有进入游戏。
- PR 卡没有续办：仓库参数没有 PR 卡有效期，婉宁的卡印着虚构的 2030-07-15 到期。到期不影响 PR 身份和游戏进行，但若玩家拖到 2030 年还不入籍，顶栏会一直提示证件即将到期。
- 公民知识 `civics` 是隐藏属性，只在相关活动的说明、结果和属性变化里出现，不在顶栏。
- 共用外壳的顶栏文案对两位角色共用一个模板，所以写成中性的「身份证件剩余 N 个月」（婉宁是 PR 卡，阿迪蒂是工作许可）。

## 4. 发现与建议

- 省担保（endorsement）证书的有效期没有官方参数：游戏按「证书上印的到期日 = 签发后 6 个月」处理（`caBalance.endorsementMonths`，标为游戏设定），过期后可再申请。建议在 `policy-data` 登记新斯科舍省 AIP endorsement 的有效期来源。同理建议登记 PR 卡有效期，游戏即可做续卡。
- 菜谱做法文案按 `game.prepare-<菜谱>` 合并进同一个字典，英国的键排在国家字典之后，同名键以英国为准：日本的 `game.prepare-salad` 写了「切块，拌上芝麻酱」，实际显示的是英国的「轻轻拌匀」。加拿大只给新菜谱写了做法，草莓酱沿用英国文案。建议国家菜谱改用带国家前缀的键，或在外壳里按 `<国家>.game.prepare-*` 优先读取。
- CELPIP 报名费 CA$280、各种物价与收入都是游戏设定，不是政策数字；考试的 CLB 等级按聘书岗位要求记录。
- 其他国家合并时注意：`app/game-page.tsx`、`lib/game-country.ts`、`lib/site-countries.ts`、`public/sw.js` 与 `test/about-page.test.tsx` 的缓存版本、`packages/game/package.json` 的入口、`PROGRESS.md` 都是一行一项的登记，按并集合并即可。
- 缺的素材：加拿大角色与镇民的 64×64 三表情立绘和 16px 行走图；IRCC、医院、安家服务中心、移民顾问的招牌；海鱼（鲭鱼、青鳕、比目鱼、条纹鲈）、蓝莓、枫糖浆、枫糖太妃、龙虾卷、纳奈莫条、南瓜派、poutine 的图标；冬季冰面、雪堆与木栈道瓦片；海鸥、海豹等本地动物。

## 合入 main 与试点修正跟进

brief：`brief-105c`。本分支原本建在日本试点（任务 111）与加拿大页面（任务 95）的早期版本上，两者合入 main 后分别又经过 review111-1 至 111-3 与 review95-1、95-2 的修正。本节先合入 main，再按 brief 列的五项、Fable 补充的五点（来自美国任务 106、澳大利亚任务 103 的跟进）与途中追加的一点（行程不得错过必须在国内当天办的手续，来自希腊、美国第二轮审核）逐项核对加拿大游戏。第 1–4 节里与本节不符的说法以本节为准：

- PROGRESS 行号 580–584 改为 1120–1124（main 上任务 95 审核修正已用 578–589，同号重复），内容不变；新行从 1125 起，提交前查过所有本地与远端分支及各 worktree 的 PROGRESS（11xx 段只有任务 106 的 1100–1105），1120–1133 没有被占用。brief 的补充说原有行"与 main 不冲突，保留"，合并时发现同号，按澳大利亚任务 103 的做法改号。
- 缓存版本现为 `2026-11-25-cagame`；菜谱做法键现为 `ca.game.prepare-<ID>`。
- CELPIP 成绩日、入籍签署日、宣誓日与 AIP 递交日现在是当天日期（例如签署 2027-09-14、递交 2026-06-09、宣誓 2028-03-14），不是季首日期；签署、宣誓、递交记在游戏字段 `filed`，不直接写进问卷答案。
- 开局入籍进度条现在是"无法确定"（结果页对同一草稿的结论），不是"最早 2027-06-22 满足条件"；2027-06-22 只出现在进度详情的时间条件行和移民局的下一步提示里。签署后本季的入籍评估仍是签署前的状态，下一季才只剩 CA-R11。

### 1. 做了什么（按 commit）

| PROGRESS | commit | 对应 | 内容 |
|---|---|---|---|
| — | `Merge: 合入 main` | brief 第 1 项 | 冲突 4 处：`site-countries.ts` 的 `pagesByCountry` 每国一行，加拿大取带 `'game'` 的那行，其余照 main；`sw.js` 与 `about-page.test.tsx` 缓存版本改为 `2026-11-25-cagame`；`PROGRESS.md` 取并集，本分支 580–584 改号为 1120–1124。共用外壳（`app/game-shell/`）、`game.ts`、`content-pack.ts` 没有冲突，以 main 为准；本分支对共用外壳本来就没有改动（蓝莓图标改在加拿大自己的 `shell.tsx`），不需要重加。`game-page.tsx`、`lib/game-country.ts`、`packages/game/package.json` 的国家登记与 i18n 自动合并为日本与加拿大的并集。合并后加拿大问卷经 review95-1 只读可见答案（`activeAnswers`），原有的结局链接单测因此失败（草稿里多了问卷不问的空 `federal.applications`），在第 1128 项修好。 |
| 1125 | `Fix: 加拿大菜谱做法文案改用国家前缀键` | review111-1 问题 3 | 7 道菜的做法键由 `game.prepare-<ID>` 改为 `ca.game.prepare-<ID>`，外壳 `gameKey` 优先取用；美国也有 `garden-salad`，两国合并后不再互相覆盖。草莓酱原先沿用英国「搅一搅，熬成酱」，补本国做法「加糖慢熬，装进梅森罐」。 |
| 1126 | `Fix: 加拿大当天办理的事按当天日期记录，评估与结局链接取同一评估日时间线` | review111-1 风险 2、review111-2 问题 1、补充第 3 点 | 原来 CELPIP 成绩日、入籍签署日、宣誓授予日、AIP 递交与缴费日都记季首 `state.date`。改为当天 `state.day.date`：CELPIP 成绩日直接写进问卷答案；签署、宣誓、递交记在游戏字段 `filed`（`citizenship`、`oath`、`aip`）。`caRequest(timeline, date)` 是唯一的"评估日视图"：成绩日晚于评估日的语言成绩先不放入，`filed` 里晚于评估日的事先不展开成问卷答案（签署日与费用、宣誓与授予日、AIP 递交日、申请表与生物识别）。游戏内评估（季首）与结局链接草稿都经它取答案，季中办的事下一季进入评估。能否签署或递交改为按当天评估"今天递交"的假设（`filingToday`），居住天数、担保有效期、语言成绩两年有效期都按当天判断；CELPIP 重考原来看季首评估里的 CA-R58，而未递交时这一项恒为待确认，过期成绩永远不能重考，现改看当天递交假设里的 CA-R58；担保过期后重新申请与下一步提示也按当天日期。在小镇里结束的一局（宣誓、递交 AIP、离开加拿大）在 `beforeAction` 记下结束日 `endedOn`，最后一次评估与结局链接按这一天（`assessedOn`），所以 AIP 结局仍只剩收件后才安排的体检 CA-R24；过期与到时结局仍按季首。 |
| 1127 | `Fix: 加拿大工作许可过期结局反映身份失效` | review111-3 | `caRules.expired` 判定工作许可过期时，把时间线写为身份失效：工作随许可结束（在职经历记到许可到期日，不再延到评估前一天并标为有授权），`workingInCanada` 与安家资金豁免依据 `fundsExemptionAuthorization`（持有有效工作许可）写为否，逾期停留是否构成不合规交官员认定（`federal.protectionAndCompliance: 'under-review'`，SRC-261 IRPA ss.39–42）。结局评估里 AIP 的 CA-R25（不合规等）、CA-R59（安家资金）由已满足变为待确认。 |
| 1128 | `Fix: 加拿大结局链接按结果页回读，游戏内结论与结果页一致` | review111-1 问题 1、补充第 1、2 点 | 加拿大结果页经 review95-1、95-2 后对引擎结果有后处理：只留所选路径、时间条件行按 CA-R03/R08、已满足或不推算日期的路径不显示日期行、检查项分类。`canada-module.ts` 把这段抽成 `presentCanadaResult`，`run` 改为评估后调用它（结果页行为不变，页面单测 39 项照常通过）。游戏的移民顾问评估、结局评估与进度详情都经它显示（`shownResult`）；进度详情的行与结果页相同（时间条件、按 `earliestLabel` 的日期标签），删去不再使用的 `ca.game.timeDate`。进度条结论原来在居住天数未到时显示时间条件的 `FUTURE`，现取路径本身的结论（结果页不改结论，内容包直接取引擎状态即等价，回读单测逐状态核对），仍按居住天数填充；进度百分比与移民局提示的日期改取居住天数检查本身的日期（结果页时间行用的那个，`presenceCheck`）。`gameDraft` 经 `activeCanadaAnswers` 只留所选路径问卷会问的答案。 |
| 1129 | `Test: 加拿大宣誓与 AIP 递交结局的文案` | review111-1 问题 2（核对） | 每位角色只能递交一种申请：婉宁只能签入籍、以宣誓结束，阿迪蒂只能递交 AIP、以递交结束（两组动作分别 `when: [citizen]`、`when: [atlantic]`）。`endingText` 的 `settled` 直接取角色自己的文案、不读申请旗标，不存在 `ending` 效果先定稿、`actionFlags` 后写旗标的错位，所以没有另记申请种类（`beforeAction` 现在只记结束日）。补单测核对两条结局各只有一条 `settled` 日志、文案是角色自己的。 |
| 1130 | `Fix: 加拿大补齐仍带英国语境的共用文案` | 补充第 5 点 | 内容包设 `fishingSpot`（钓鱼码头 / the fishing wharf），日记与旅程不再写"池塘抛竿"；导出 `caFurnishingNames`（马斯科卡木椅、保暖窗帘、台灯），商店标签同源、显示不变，`GameCountry.furnishingNames` 用它，结局"一点点布置的家"不再写阅读椅、厚窗帘；新增 `ca.game.kitchenNoIngredients`（社区菜园、青鳕和比目鱼、钓鱼码头）。 |
| 1131 | `Fix: 加拿大当天递交假设补返回类型，game 包声明构建通过` | — | 第一次完整验收在 `pnpm build` 报 TS4058：`filingToday` 的推断返回类型引用引擎未导出的 `CaFullPathway`（与原第 580 项 `pathwayOf` 同类），补返回类型。 |
| 1132 | `Fix: 加拿大持工作许可的行程赶得上最后一个可递交 AIP 的工作日` | Fable 跟进补充（希腊、美国第二轮审核） | 共用外壳里行程要到季首日期不早于回程日才结束，回程落在季中时整季都在国外。`canTravel` 原来只要求回程日不晚于 PR 卡或工作许可到期日；持工作许可时现在还要求行程在"许可到期前最后一个工作日所在季度"开头之前结束，否则不提供。例如许可 2028-06-30 到期，2028-03-14 只能探亲 1 个月，原来 3 个月（回程 06-14）也提供，整季错过 06-13 这个最后可以递交 AIP 的工作日，下一季直接以逾期结束。行程说明写明这一点，以及整个春季在外会错过当年的免费报税诊所（报税只在春季开放，`tax-return`）。加拿大其余在国内办的手续没有当天期限：入籍考试与宣誓在收到通知后的任何一季都能办（通知在 `afterQuarter` 里每季补发，直到读到为止），担保与 CELPIP 过期可以重办；PR 卡到期不关闭任何手续，婉宁的行程只受卡的到期日限制。 |
| 1133 | `Docs: 任务 105 合入 main 与试点修正跟进报告` | brief 第 3 项 | 本节与 PROGRESS。 |

补充第 4 点（个案裁量不预设最有利）核对结果：AIP 在递交时结束，游戏不预设 PR 获批；入籍的签署由引擎按当天判断全部条件（只留收件后才安排的考试），考试按游戏内公民知识判定，通过后的宣誓邀请与授予时仍合资格（`stillEligibleAtGrant`）对应 Citizenship Act s.5(1) 合资格即授予（SRC-260），没有另设裁量结果。省担保在申请后的下一季寄到，这是省里的决定，游戏没有办法交给引擎（引擎只判断担保在递交时是否有效、是否被撤销）；不寄到 AIP 就无法递交，所以保留，见第 3 段。工作许可过期后的合规审查原来默认"无问题"，现在按待决记录（第 1127 项）。

### 2. 怎么验证的

- 每项先写回归测试并确认失败，再改：
  - 1125：网页单测「Canadian recipes keep their own cooking steps in %s」，修前 `gameKey('ca', 'game.prepare-poutine')` 返回不带前缀的键。修后中英文通过，加拿大沙拉是「切块，淋上枫糖油醋汁」，英国沙拉仍是「轻轻拌匀 / Toss gently」，7 道菜的文案都不等于共用键的文案。
  - 1126：内容包单测「what the player does on a day carries that day and joins the next quarter」：阿迪蒂 2026-03-10 考 CELPIP，成绩日为 2026-03-10，本季（2026-03-01）的问卷答案里没有语言成绩，下一季有；婉宁 2027-09-14 签署，本季入籍评估仍缺 CA-R11、CA-R17，下一季只缺 CA-R11。修前成绩日是 2026-03-01。「day-count limits are checked on the day itself」：居住天数最早 2027-06-22 满足，2027-06-01 季的可玩日为 2027-06-21 时不能签、2027-06-22 时可以签；2026-03-10 的 CELPIP 成绩在 2028-03-09 不能重考、2028-03-14 可以重考；2026-06-01 签发、2026-12-01 到期的担保，当天 2026-12-01 不能重新申请、2026-12-08 可以。修前 2027-06-22 仍不能签署（用例停在第一个断言）；为确认后两组断言本身有效，又把重考、担保两处判断分别临时改回原写法运行这条用例，分别在「expected [] to include 'exam'」与「expected [ 'work' ] to include 'endorsement-request'」失败，随后恢复。原有 AIP 与入籍全流程用例改为断言 `filed` 与 `endedOn`（递交 2026-06-09、宣誓 2028-03-14），AIP 结局仍只剩 CA-R24，宣誓结局入籍为 `MET`。网页单测「a story that ends in town opens on the result page as of its last day」：阿迪蒂当天考 CELPIP 后离开，链接草稿的模拟日期为 2026-03-10、带当天的成绩，结果页 AIP 各检查项与游戏内一致；修前模拟日期是 2026-03-01。
  - 1127：内容包单测「a lapsed work permit ends the story, and the assessment shows the lapse」：证件齐全但许可 2026-07-30 到期，2026-09-01 以 `overstayed` 结束，时间线 `job` 已删、在职经历到 2026-07-30、`workingInCanada` 与 `fundsExemptionAuthorization` 为否、`protectionAndCompliance` 为 `under-review`，AIP 未满足项包含 CA-R25、CA-R59，路径不是 `MET`。修前 `job` 仍在。
  - 1128：网页单测「the citizen’s / graduate’s ending links open the same timeline on the result page」。婉宁：开局、探亲一个月回来、2027-09-14 签署后当天离开、考试通过后宣誓；阿迪蒂：当天办齐聘书、安家计划、担保申请、警证申请与 CELPIP（未结束）、同日离开、下一季递交 AIP、许可过期。每个状态用结果页同一入口 `readPageResult(canadaModule, 'zh-CN', 片段, 'result')` 回读：无更正，草稿等于 `gameDraft(state)`，模拟日期等于 `assessedOn(state)`；所选路径的 status、earliestDate、timeStatus、timeEarliestDate、travelDate 与每个检查项的 status、kind 和游戏内显示（`shownResult`）一致；两列进度条结论等于结果页对应路径的结论。宣誓结局入籍为 `MET`，递交结局 AIP 的申请条件只剩 CA-R24，过期结局 AIP 不是 `MET`。修前（合入 main 后）婉宁开局就不一致（游戏内是引擎原始结果：10 条路径、检查项没有分类），阿迪蒂开局草稿与回读不等（多了问卷不问的空 `federal.applications`）。状态栏用例改为断言入籍条是「无法确定」、不含 2027-06-22，进度详情含「时间条件：最早 2027-06-22 满足条件」；内容包开局用例的入籍条改为 `UNKNOWN`、73%。加拿大页面单测 `canada.test.tsx` 39 项照常通过，确认抽出 `presentCanadaResult` 后结果页不变。
  - 1129：两条 settled 结局的日志断言第一次运行即通过（核对项，代码未改）。
  - 1130：内容包单测「the diary casts a line off the fishing wharf, not at a pond」与网页单测「the kitchen hint and ending furniture use Canadian wording in %s」，修前抛竿日志写"池塘"、厨房提示等于英国文案。修后日志为「在钓鱼码头抛竿」「钓鱼码头抛竿 1 次。」，结局家具为马斯科卡木椅、保暖窗帘、台灯，与商店标签一致。
  - 1131：第一次完整验收（HEAD `778faf28`）lint、typecheck、test 全部通过，`pnpm build` 在 game 包的声明构建报 TS4058；补返回类型后 `tsc -p tsconfig.build.json` 退出码 0。
  - 1132：内容包单测「a trip on a work permit is back for the last workday to file」：阿迪蒂在 2028-03-14 的渡轮码头只有 `travel-1`，2027-12-14 有 `travel-1`、`travel-3`（6 个月回程 2028-06-14 不提供）；婉宁在 2030-03-12 仍有 1 个月与 3 个月探亲。修前 2028-03-14 也提供 `travel-3`。
  - 每个 commit 前跑了受影响包的 `tsc --noEmit`、ESLint、Prettier 检查与 `ca-pack`、`canada-game` 两个测试文件。
- 整链：`export VITEST_MAX_WORKERS=2` 后 `pnpm lint && pnpm typecheck && pnpm test && pnpm build`。第一次（HEAD `778faf28`）在 build 失败，见第 1131 项；第二次（HEAD `0b653b01`）`GATE EXIT 0`；收到跟进补充、提交第 1132 项后在 HEAD `fe333df6` 再跑一次，`GATE EXIT 0`：error-report 2、policy-data 23、engine 6,007（既有 1 项按默认跳过）、game 1,373（加拿大内容包单测 7 → 11）、web 1,119（加拿大游戏网页单测 8 → 13）项通过，英国与日本游戏既有单测全部通过；构建生成 70 个静态页面，`apps/web/out/canada/game.html` 已生成。
- 浏览器 e2e：确认 4489 端口空闲后 `cd apps/e2e && E2E_PORT=4489 npx playwright test tests/game.spec.ts tests/life.spec.ts tests/japan-game.spec.ts tests/canada-game.spec.ts --project=desktop --reporter=line`，在 `0b653b01` 与 `fe333df6` 的构建上各跑一次，都是 31 项全部通过（英国 `game.spec.ts` 14、`life.spec.ts` 7，日本 5，加拿大 5），退出码 0；服务由 Playwright 的 webServer 起停，跑完端口已释放，`apps/e2e/test-results` 已删除。
- 视觉检查：用临时 Playwright 脚本（放在 `apps/e2e/tests/` 下跑完即删，未入库）在 `fe333df6` 的构建上无头截图。婉宁开局：入籍条「无法确定」，下方「还差：实际居住及例外 · 公民知识考试 · 入籍费用」，永久居民条「已满足条件」；点开入籍条，详情为「普通入籍（s.5(1)）· 无法确定」「时间条件 最早 2027-06-22 满足条件」「预计满足条件的日期 尚无法确定」，与结果页对同一草稿的行一致；英文界面同样三行、无中文。弹窗标题仍是共用外壳的「进入新一年前 → 进入新一年后」（见第 4 段第 2 条）。

### 3. 没做或没验证的

- 结束日评估是本国的取舍，需要统筹确认：日本、美国、澳大利亚的结局评估与链接都按季首日期；加拿大在小镇里结束的一局（宣誓、递交 AIP、离开）按结束那天评估（`endedOn`），因为 AIP 在递交当天结束，按季首评估会把刚递交的申请排除在外，结局评估就成了"未递交"（签名、费用、收件时担保与语言成绩有效等都待确认），与结局文案不符。过期与到时结局仍按季首。
- 没有日期的问卷答案仍在办完当天就进入本季评估：聘书、安家计划、春季报税（`taxYears` 只记"已报"）、入籍考试结果（`test.outcome`）。问卷没有这些事的日期，与澳大利亚的体检、无犯罪证明同样处理。省担保信与无犯罪证明寄到时按季首日期记签发日（请求在上一季提出，信在本季工作日寄到），没有改。
- 工作许可过期结局里 AIP 是"待确认"，不是 brief 写的"未满足"：加拿大引擎对 AIP 没有"在境内持有效临时身份"的条件（联邦申请的说明写"另行维持临时身份"），身份失效在问卷里能反映的是失去安家资金豁免与合规待审，引擎据此判为待确认。要判为未满足，得把逾期停留预设为官员已认定的不合规（`protectionAndCompliance: 'inadmissible'`），这属于预设个案结果，没有这样做。
- 补充第 4 点里省担保的签发保留为申请后下一季寄到；入籍宣誓时 `stillEligibleAtGrant` 仍记为是（邀请只在考试通过后寄出，此时引擎已判入籍各条件满足）；聘书的 `genuine` 等事实答案仍按角色设定。
- 入籍考试只记 `passed` / `retry`、不计次数，PR 卡不能续办，沿用第 3 段原有说明，本轮未改。
- 没有跑 mobile project 与 a11y e2e；英国 e2e 截图基线本机仍忽略，没有比对。

### 4. 发现与建议（范围外，未实现）

1. `timeout` 结局文案固定为"申请表还在抽屉里"。婉宁签署入籍后在等考试或宣誓时到了时间上限，文案与事实不符；可按 `cit-applied`、`cit-test-passed` 选文案（美国任务 106 报告第 4 段第 2 条同类）。
2. 共用外壳点开进度条时，详情弹窗标题是 `game.progressChanges`「进入新一年前 → 进入新一年后」，与弹窗内容（某条路径的当前结论）不符；美国、澳大利亚已报告，加拿大同样，属共用外壳。
3. 季度唯一工作日的规则（季首后第 8 天起的第一个周二）写在共用 `game.ts` 的 `beginDay` 里，没有导出；英国内容包与本轮加拿大的 `canTravel` 各自照写一份。建议在 `calendar.ts` 导出这一函数，共用规则改动时各国不会走样。
4. 若 IRCC 对在境内递交 AIP 的人另有"持有效临时身份"的要求，建议在 `policy-data` 与引擎登记来源；届时工作许可过期结局就能由引擎判为未满足，游戏不必改。
5. 报税只在春季开放，整个春季在外的那一年永远报不了；可考虑让报税诊所在之后的季度也能补报上一年（问卷按年份记"已报"即可）。

## 审核修正（review105g-1）

审核意见：未参与实现的 Claude 只读审核第 1 轮（`review105g-1`，结论"需要修改"）。问题 1–3、风险 1–2、建议 1–2 全部处理；建议 3（其他季度补报）按来源没有实现，理由见第 3 段；建议 4（再合一次 main）先做；建议 5、6 是对上一节取舍的同意，没有改动。统筹已先把马来西亚规则的 main 合入本分支（`2f3edb7a`，PR #100）。本轮中途暂停过一次，恢复后 main 又合入了美国人生模拟游戏（#93），所以又合了一次。上文与本节不符的说法以本节为准：缓存版本现为 `2026-11-28-cagame`；入籍考试现在计次，3 次未过即为最终结果；工作许可失效的答案现在由 `caRequest` 按评估日写入，`expired` 不再改时间线；探亲现在还受省担保证书有效期限制。PROGRESS 行号从 1134 起，提交前查过所有本地与远端分支及各 worktree 的 PROGRESS：11xx 段另有美国任务 106 的 1100–1119（已在 main）、葡萄牙游戏的 1160–1162、德国游戏的 1180–1185，main 另有 1220–1226，1134–1142 没有被占用。

### 1. 做了什么（按 commit）

| PROGRESS | commit | 对应 | 内容 |
|---|---|---|---|
| — | `Merge: 合入 main（共用游戏修正 #98）` | 建议 4 | 只在 `PROGRESS.md` 冲突，取并集（本分支 1120–1133，main 1220–1226）。缓存版本没有冲突，保持 `2026-11-25-cagame`。main 的任务 116 改了共用外壳：进度弹窗标题、日记 `naturalise` 分组、60 秒测试超时、链接按钮白字。 |
| 1134 | `Fix: 加拿大签署入籍计入日记的申请分组` | 建议 4 后半 | 合入后阿迪蒂的 `settle` 会触发日记"文件夹越装越厚"，婉宁签署入籍（`apply-citizenship`）不会。共用分组加入 `apply-citizenship`。先确认过英国、日本以及其他各国游戏分支都没有这个行动 ID，只有加拿大用，所以别国日记不受影响；宣誓是结局，不加入。 |
| 1135 | `Fix: 加拿大入籍考试按 3 次机会计次（review105g-1 问题 2）` | 问题 2 | 每次考试记 `attemptsUsed`，没过记 `retry`；按 `citTestFormat.attempts` 用满（SRC-263 存档原文 "You’ll have 3 chances to pass the test"）记 `finally-failed`，引擎判 CA-R11 未满足。之后不再提供考试、辅导课与公民知识自修，例行安排也不再安排自修。来源只写了 3 次机会，没写用满以后能否重新申请，所以没有提供重新签署、再缴费，IRCC 办公室的提示写明"之后怎么处理，游戏没有收录"。未过卡与结果文案按剩余次数写（`eventView`），用满时出新卡 `system-test-final`；考试说明显示剩余次数。 |
| 1136 | `Fix: 加拿大时间上限结局按入籍进度写文案（review105g-1 问题 1）` | 问题 1 | `timeout` 按进度选文案：已收到宣誓通知、考试已通过、3 次机会用完、已签署未通过，各有如实的一句；还没签署时仍是"申请表还在抽屉里"。阿迪蒂的工作许可在时间上限前到期，只会用到最后这一句。 |
| 1137 | `Fix: 加拿大省担保说明分开来源与游戏设定，来信写出到期日（review105g-1 问题 3）` | 问题 3 | 申请担保的说明拆成两句：SRC-270 只引在"由雇主向新斯科舍省申请担保"上；另起一句"游戏设定：省里会批准，担保信下一季寄到，证书在签发后 `endorsementMonths` 个月到期"。来信经 `eventView` 写出证书到期日与同一句设定，"批下来了"改为"已经签发"。 |
| 1138 | `Fix: 加拿大评估日晚于工作许可到期日时按身份失效作答（review105g-1 风险 1）` | 风险 1 | 失效答案改由 `caRequest` 按评估日写入：评估日晚于许可到期日时，在职经历记到到期日、`workingInCanada` 与安家资金豁免为否、合规审查待官员认定；`expired` 只判断是否结束。阿迪蒂在许可到期次日（2028-07-01 加拿大日）离开时，结局评估与链接也反映失效，与季首过期结局一致。 |
| 1139 | `Fix: 加拿大持担保证书时不提供会让证书失效的探亲（review105g-1 风险 2）` | 风险 2 | 持有当天仍有效的担保证书时，`canTravel` 另要求行程在"证书到期前最后一个工作日所在季度"开头之前结束，否则不提供。证书已过期时只受工作许可限制。行程说明写明这一点，以及证书过期要请雇主重新申请。 |
| 1140 | `Fix: 加拿大 CELPIP 过期时 IRCC 提示重考（review105g-1 建议 1）` | 建议 1 | 当天递交假设里 CA-R58 未满足时，IRCC 办公室的下一步写"CELPIP 成绩已超过 2 年有效期（SRC-268），到社区学院重考"。与社区学院重新提供考试用同一判断（`languageLapsed`），年数取 policy-data。 |
| 1141 | `Fix: 加拿大 PR 卡到期不触发身份提醒，快进警告如实写明（review105g-1 建议 2）` | 建议 2 | PR 卡到期不影响永久居民身份（SRC-265 存档原文 "You won’t lose your PR status when your PR card expires"）。`visaStatus` 对 PR 卡报 `renewed`，不再触发季初身份提醒和顶栏警示色；季初提醒文案只写工作许可。快进警告由共用外壳按 `validTo` 判断，PR 卡在有效期最后一季及之后仍会出现，所以只改加拿大文案：去掉"跨过这一天"，写明 PR 卡过期不影响身份、只是出境回来那天要持有效的卡。 |
| — | `Merge: 合入 main（美国人生模拟游戏 #93）` | 统筹恢复时的补充 | 冲突 7 处：`game-page.tsx`、`lib/game-country.ts`、`packages/game/package.json` 的国家登记取并集；`site-countries.ts` 每国一行，加拿大与美国都保留有游戏的那行（`hasGame: true` 与 `pagesByCountry` 的 `game`）；`sw.js` 与 `about-page.test.tsx` 缓存版本改为 `2026-11-28-cagame`；`PROGRESS.md` 取并集。美国这次给共用外壳的 `VisaStatus` 加了可选的 `pending`（申请待决时不倒计时、不提醒、不警告），加拿大没有用它（PR 卡不是待决申请），第 1141 项的做法不变。美国内容包没有 `apply-citizenship` 行动，第 1134 项的日记分组对美国没有影响。 |
| 1142 | `Docs: 任务 105 审核修正报告（review105g-1）` | — | 本节与 PROGRESS。 |

### 2. 怎么验证的

- 每项先写回归测试并确认失败，再改：
  - 1134：内容包单测「the diary counts the citizenship signing as paperwork」。修前婉宁签署后，日记里没有"文件夹越装越厚"那句。修后通过，日本内容包单测（含帰化日记那句）14 项照常通过。
  - 1135：内容包单测「the citizenship test gives three chances, then the outcome is final」：
    - 第 1 次未过记 `{ outcome: 'retry', attemptsUsed: 1 }`，未过卡写"一共 3 次机会，还剩 2 次"。
    - 第 3 次未过记 `finally-failed`、出 `system-test-final`，CA-R11 为 `NOT_MET`。
    - 下一季 IRCC 办公室不再有考试，提示写明这是最终结果；安家中心不再有辅导课。
    - 修前第 1 次未过记的是不带次数的 `{ outcome: 'retry' }`。
    - 原有入籍全流程用例的未过断言随之补上 `attemptsUsed: 1`。
  - 1136：内容包单测「the time-limit ending tells how far the citizenship application got」，五种进度各取一次 `timeout` 文案。修前已签署时仍是"still in the drawer"。
  - 1137：内容包单测「the endorsement is sourced for the request only; …」：
    - 申请担保的说明与新写法逐字相等。
    - 2026-03-01 季的来信写"expires on 2026-09-01"，处理来信后记下的到期日也是 2026-09-01。
    - 修前说明是旧的一句。
  - 1138：内容包单测「past the work permit’s end, the answers show the lapse on any day」：
    - 2028-06-30 的答案仍是在职、有资金豁免、合规无问题。
    - 2028-07-01 的答案为失效：在职经历到 06-30，`workingInCanada`、资金豁免为否，合规待审。
    - 当天离开的结局评估里，CA-R25、CA-R59 不是已满足。
    - 修前 2028-07-01 仍是 `workingInCanada: true`。
    - 原有过期结局用例改为读 `caRequest` 的答案（时间线本身不再改写）。
    - 网页回读单测加入"2028-07-01 离开"这一状态。
  - 1139：内容包单测「a trip with an endorsement in hand is back for the last workday it is valid」：
    - 2027-12-14 持 2028-06-01 到期的证书时只有 `travel-1`。
    - 证书已过期时有 `travel-1`、`travel-3`。
    - 行程说明提到担保证书。
    - 修前持证书时也有 `travel-3`。
  - 1140：原有「day-count limits are checked on the day itself」用例补断言：2028-03-09 的下一步不提重考，2028-03-14 写"retake CELPIP at the community college"。修前 03-14 仍是"去移民顾问事务所看看还差什么"。
  - 1141：网页单测「a PR card ending raises no status reminder in %s」：
    - PR 卡已过期时，没有季初提醒，顶栏也不显示"即将到期"。
    - 快进警告的中英文不含"跨过这一天 / runs past that date"，并写明 PR 卡与身份的关系。
    - 工作许可快到期时仍提醒。
    - 修前 PR 卡过期时 `needsVisaReminder` 为真。
  - 每个 commit 前跑了受影响包的 `tsc --noEmit`、ESLint、Prettier 检查，以及 `ca-pack`、`canada-game` 两个测试文件。加拿大内容包单测 11 → 17 项，网页单测 13 → 15 项。
- 整链：在两次合并都完成后的 HEAD `a860d7c6` 上，`export VITEST_MAX_WORKERS=2` 后运行 `pnpm lint && pnpm typecheck && pnpm test && pnpm build`，结果 `GATE EXIT 0`：
  - 通过项数：error-report 2、policy-data 23、engine 6,131（既有 1 项按默认跳过）、game 1,399、web 1,140。英国、日本、美国游戏的既有单测全部通过。
  - 构建生成 71 个静态页面，含 `/canada/game` 与 `/united-states/game`。
- 浏览器 e2e：确认 4489 端口空闲后运行 `cd apps/e2e && E2E_PORT=4489 npx playwright test tests/game.spec.ts tests/life.spec.ts tests/japan-game.spec.ts tests/united-states-game.spec.ts tests/canada-game.spec.ts --project=desktop --reporter=line`：
  - 37 项全部通过：英国 `game.spec.ts` 14、`life.spec.ts` 7，日本 6，美国 5，加拿大 5。退出码 0。
  - 服务由 Playwright 的 webServer 起停，跑完端口已释放，`apps/e2e/test-results` 已删除。

### 3. 没做或没验证的

- 建议 3（报税诊所在其他季度补报上一年）没有实现。存档的 SRC-074 s.5(1)(c)(iii) 要求"met any applicable requirement under the Income Tax Act to file a return"，逾期补报算不算满足，存档来源没有写；问卷的报税年份只有"已报 / 无须报 / 未报 / 不确定"，没有报税日期。补报记成"已报"等于预设有利的解读，记成"不确定"又会让签署永远无法满足，所以维持只在春季报税。审核者核对过，漏报一年只会推迟签署，不会永久卡死。
- 3 次考试机会用满后能否重新申请、是否另有面谈，存档来源没有写，游戏不提供重新签署，只如实提示。
- 快进警告是否出现由共用外壳按 `validTo` 判断，加拿大只能改文案。PR 卡在有效期最后一季及之后，快进时仍会看到这条（现在文案对两种证件都如实）。
- 省担保仍是申请后下一季必定寄到。按审核要求，游戏内现在写明这是游戏设定，没有改成可能被拒。
- 本轮没有截图：改动是文案、行动是否提供与评估答案。界面上可见的文字由单测按中英文核对。

### 4. 发现与建议（范围外，未实现）

1. 共用的 `VisaStatus` 没有办法表达"这张证件到期不结束身份"。加拿大只能借 `renewed` 关掉提醒，快进警告关不掉。可以考虑加一个可选字段，让 `needsVisaReminder` 与 `visaExpiresThisSeason` 都跳过这类证件；美国的绿卡也有同样情况。
2. 如果补存 IRCC 关于逾期报税、考试 3 次未过后安排（面谈或重新申请）的官方页面，游戏就可以按来源开放补报或重新申请。
3. 季度唯一工作日的规则仍在共用 `game.ts` 里没有导出（上一节第 4 段第 3 条）；本轮 `lastQuarterBy` 也照写了一份。

## 审核修正（review105g-2）

审核意见：Codex gpt-6.2-sol 只读审核第 2 轮（审核意见 review105g-2，结论"需要修改"）：5 个问题、3 条风险、1 条建议，全部处理。先合入 main（日本游戏跟进 #101）。上文与本节不符的说法以本节为准：

- 季中办的事（聘书、安家计划、报税、每次入籍考试）现在都按当天记在 `filed`，季首评估不提前计入。上一节说"没有日期的答案仍当场进入评估"已不成立。
- 宣誓结局现在按宣誓前一天评估，草稿里没有宣誓。
- AIP 递交结局还剩体检 CA-R24 与生物识别 CA-R26 两项待确认。
- 省担保与警证在申请当天就按下一季开头签发记下。

PROGRESS 从 1143 起，提交前查过所有本地与远端分支及各 worktree 的 PROGRESS，1143–1153 没有被占用。

本节提交后，Fable 决定接着处理上一版本节第 3 段的两点：再合入 main（希腊游戏 #92、文档 #103），以及不再预设阿迪蒂的印度警证已备齐。见下表最后三行。上文的有关说法（"申请印度警证"只能办一次、不申请也能递交、入籍停留从出发次日算起）以这三行为准。

### 1. 做了什么（按 commit）

| PROGRESS | commit | 对应 | 内容 |
|---|---|---|---|
| — | `Merge: 合入 main（日本游戏出行与自动退租跟进 #101）` | 统筹第 1 点 | 只在 `PROGRESS.md` 冲突，取并集；缓存版本没有冲突，保持 `2026-11-28-cagame`。 |
| 1143 | `Fix: 加拿大季中办的事一律按当天记录，季首评估不提前计入（review105g-2 问题 1、风险 3）` | 问题 1、风险 3 | 聘书、安家计划在 `filed.offer`、`filed.settlementPlan` 记下当天，晚于评估日时 `caRequest` 不放入。报税改记 `filed.taxReturns`（按税年记当天）。每次入籍考试记在 `filed.tests`（日期与是否通过），`caRequest` 只用评估日及以前的考试算出问卷的考试结果与次数。所以 2026-03-10 的聘书、2027-12-14 通过的考试都在下一季才进入评估，宣誓通知也正是在那一季寄到。旧存档只存了最后一次结果时，已考次数按日志里的考试行动数恢复，下次考试时一并记进 `filed.tests`。 |
| 1144 | `Fix: 加拿大省担保与警证按申请后的下一季签发，不随读信顺延（review105g-2 风险 2）` | 风险 2 | 申请当天就记下证书：签发日为下一季开头，担保另记到期日（签发后 `endorsementMonths` 个月，游戏设定）。签发日之前 `caRequest` 不放入。来信只是通知，申请后出境、晚几季才读信，证书日期也不再顺延。印度警证用同一写法（审核只点了担保，警证是同一机制，一并改）。旧存档里还没记下的申请，读信时仍按原写法补上。 |
| 1145 | `Fix: 加拿大 AIP 递交不预设生物识别已完成，警证仍在递交时核对（review105g-2 问题 2）` | 问题 2 | 递交答案只记缴了生物识别费，生物识别为待办（`pending`），结局评估里 CA-R26 与体检 CA-R24 一样待确认。CA-R26 同时管警证，所以"今天递交"的判断把收件后才安排的生物识别当作已办，只让警证决定 CA-R26；拿不到的警证仍会挡住递交。递交说明与阿迪蒂的结局文案改为"生物识别和体检还要等 IRCC 的通知"（SRC-270 aip-program「After you apply」写明递交后包括生物识别与体检）。 |
| 1146 | `Fix: 加拿大连续在外 183 天以上的探亲写入入籍警证停留（review105g-2 问题 3）` | 问题 3 | 探亲回来时，把出发次日到回程前一天当作在本国的一次连续停留。满 `citPoliceSingleStayDays`（183 天，SRC-262 CIT 0002 Q16）就写入 `policeStays`，4 年回溯与成年起算交给引擎判断 CA-R15。婉宁因此需要中国的无犯罪证明：新增图书馆"在线申请中国无犯罪证明"（只在 CA-R15 因此未满足时提供），游戏设定为下一季开头签发并寄信，签发日记在 `filed.citizenPolice`，从签发日起此前的停留记为已有警证。IRCC 办公室提示先申请或等信，行程说明也写明。 |
| 1147 | `Fix: 加拿大宣誓结局按宣誓前一天回顾入籍申请，身份不再矛盾（review105g-2 问题 4）` | 问题 4 | 宣誓后她是公民、不再是永久居民（SRC-265）。这一局的最后评估与结局链接取宣誓前一天（`endedOn` 为宣誓日前一天），回顾入籍申请本身：草稿里没有 `oath`、`grantDate`，仍是"非公民、持有效永久居民身份"；入籍路径满足，宣誓列为批准后事项。宣誓不再写进问卷答案（去掉 `filed.oath` 与 `oath` 效果）。 |
| 1148 | `Fix: 加拿大快进警告与行程说明如实写 PRTD，返加持卡限制写明为游戏设定（review105g-2 问题 5）` | 问题 5 | 快进警告与行程说明如实写出 SRC-265：PR 卡过期不影响身份，没有有效卡的永久居民可以先申请永久居民旅行证件（PRTD）再搭乘商业交通返回。"探亲要在 PR 卡到期前回来"写明是游戏设定，`canTravel` 的注释同样改写。 |
| 1149 | `Fix: 加拿大最后一个可递交工作日当天不提供探亲（review105g-2 风险 1）` | 风险 1 | 工作许可或省担保证书到期前已没有下一季的工作日时，原来 `lastQuarterBy` 找不到就不限制。现在若今天正是这一季的工作日、且仍在期限内，当天不提供任何探亲；过了这个工作日就不再限制。行程说明写明。 |
| 1150 | `Test: 加拿大结局链接回读加上日期、身份与手续状态的独立断言（review105g-2 建议）` | 建议 | 回读单测在"游戏与结果页一致"之外，逐个状态断言链接的模拟日期、当天身份、各手续进到哪一步，不依赖游戏自身的判断。 |
| 1151 | `Docs: 任务 105 审核修正报告（review105g-2）` | — | 本节与 PROGRESS。 |
| — | `Merge: 合入 main（希腊人生模拟游戏 #92、文档 #103）` | Fable 决定第 1 点 | 冲突 6 处：`game-page.tsx`、`lib/game-country.ts`、`packages/game/package.json` 的国家登记取并集（加拿大、美国、希腊都保留）；`site-countries.ts` 自动合并，每国一行、三国都保留有游戏的那行；`sw.js` 与 `about-page.test.tsx` 缓存版本改为 `2026-11-28-cagame2`；`PROGRESS.md` 取并集。合并提交通过了仓库新装的提交前敏感信息检查，没有拦下 main 上的内容。希腊这次给共用外壳加了可选的 `visaNotice`（可替换季初提醒与快进警告的文案），加拿大没有用它；希腊内容包也没有 `apply-citizenship` 行动，第 1134 项的日记分组对希腊没有影响。 |
| 1152 | `Fix: 加拿大不预设印度警证已备齐，探亲写入 AIP 境外停留，警证可按需再办` | Fable 决定第 2 点 | 角色数据去掉 `definitiveChecklistSatisfied: true`，改由逐项事实（每段境外停留的警证签发日）判断，引擎在没申请警证时 CA-R26 不再判满足。探亲写入 AIP 的境外停留（出发日到回程日，`currentCountry: false`），由引擎判断是否满 6 个月（SRC-266）。"申请印度警证"改为按需提供：当天递交假设里 CA-R26 未满足、且没有待签发的证明时才有；新证明只补签还没被覆盖的停留，来信按签发日寄出，旧存档的请求仍按原写法寄信。为与此一致，入籍的停留也改为从出发当天算起、到回程前一天（第 1146 项原来从出发次日算起）。下一步提示与申请说明写明"回印度住满 6 个月要再申请一份"。 |
| 1153 | `Docs: 任务 105 报告补合入 main 与印度警证跟进` | — | 本节补充与 PROGRESS。 |

### 2. 怎么验证的

- 每项先写回归测试，确认在修改前失败，再改：
  - 1143 问题 1：内容包单测「the offer, settlement plan, tax return and test sitting join the assessment from their day」：
    - 2026-03-10 的聘书、安家计划，在 2026-03-01 的答案里没有，2026-06-01 有。
    - 2025 年的报税，2026-03-01 没有、2026-06-01 为"已报"。
    - 2027-12-14 通过的考试，2027-12-01 仍是"未考"、CA-R11 未满足；2028-03-01 为通过、1 次。
    - 修前 2026-03-01 的答案已有聘书。
  - 1143 风险 3：单测「a save from before sittings were recorded keeps the chances it used」：只存了 `{ outcome: 'retry' }`、日志里有一次考试的旧存档，考试说明写"2 left"，再考一次后 `filed.tests` 有 2 条、未过卡写"1 left"。
    - 把 `rules.ts`、`hooks.ts` 临时换回修改前的版本单独运行，这条用例与上一条都失败（说明写"3 left"），随后恢复。
  - 1144：单测「a requested endorsement and police certificate are issued the quarter after the request, even while abroad」：
    - 2026-03-10 申请后，担保记为 2026-06-01 签发、2026-12-01 到期，警证签发日 2026-06-01。2026-03-01 的答案里都没有。
    - 同日出境三个月、2026-09-01 那一季才读信，日期不变。
    - 旧存档读信时补上担保，来信写出 2026-12-01。
    - 修前申请当天没有记下担保。
    - 原有"来信写出到期日"用例的预期日期随之改为 2026-12-01。
  - 1145：单测「the Atlantic filing leaves the biometrics to do; police certificates are still checked at filing」：
    - 证件齐全时仍可递交。
    - 警证标为拿不到（`missing`）时不能递交。
    - 递交后的答案为 `biometrics: 'pending'`，未满足项为 CA-R24、CA-R26。
    - 修前递交后是 `provided-for-pr`。
    - 原有 AIP 全流程单测与网页回读单测的未满足项随之改为 CA-R24、CA-R26。
  - 1146：单测「a six-month stay home needs a police certificate for citizenship」：
    - 一个月探亲不写入停留。
    - 2026-03-10 到 09-10 的半年探亲写入 `{ from: 2026-03-11, to: 2026-09-09 }`。
    - 2028-03-14 当天递交时 CA-R15 未满足、不能签署，IRCC 提示申请警证，图书馆提供申请，申请后同季不再提供。
    - 下一季起停留标为已有警证，可以签署。
    - 修前停留列表为空，同日可以签署。
  - 1147：原有入籍全流程单测改为断言宣誓结局：`endedOn` 为 2028-03-13，答案里是非公民、持有效永久居民身份、没有宣誓与授予日，入籍路径满足。修前 `endedOn` 是 2028-03-14。
  - 1148：网页单测「a PR card ending raises no status reminder in %s」补断言：快进警告中英文不含"要持有效的卡 / need a valid card on the day"，含 PRTD 与"游戏设定 / Game setting"。内容包单测核对行程说明含 PRTD。修前两处都还是旧说法。
  - 1149：单测「a trip with an endorsement in hand…」补断言：
    - 证书 2028-06-01 到期时，2028-03-14 当天没有行程，2028-03-18 有一个月的行程。
    - 许可 2028-08-25 到期时，2028-06-13 当天没有行程。
    - 修前 2028-03-14 仍提供一个月行程。
  - 1150：回读单测加的独立断言，把内容包换回本轮修改前（`b8c5afa3`）的版本运行会失败：宣誓结局的日期是 2028-03-14，季首草稿里已有聘书。原有"两边一致"的断言在旧版本上照样通过，说明独立断言补上了缺口。
  - 每个 commit 前跑了受影响包的 `tsc --noEmit`、ESLint、Prettier 检查，以及 `ca-pack`、`canada-game` 两个测试文件。加拿大内容包单测 17 → 22 项，网页单测 15 项（只补断言）。
  - 1152：内容包单测「the Atlantic filing waits for the Indian police certificate」：
    - 除警证外都办齐时，当天递交假设里 CA-R26 不满足、不能递交，IRCC 提示申请警证。
    - 申请后同季不再提供申请，下一季 CA-R26 满足。
    - 修前没申请警证 CA-R26 已满足。
  - 1152：单测「six months home in India after the certificate needs a new one」：
    - 2026-06-01 拿到证明后，2026-06-09 到 12-09 回印度半年，境外停留里多了这一段，CA-R26 不再满足，图书馆重新提供申请，提示也写明。
    - 再申请后下一季满足。
    - 修前境外停留里没有这次探亲。
  - 1152：入籍停留的单测预期随之改为从 2026-03-10 起（184 天）。加拿大内容包单测 22 → 24 项。
- 整链（第一次）：HEAD `136edad6`（本节报告提交前）上，`export VITEST_MAX_WORKERS=2` 后运行 `pnpm lint && pnpm typecheck && pnpm test && pnpm build`，结果 `GATE EXIT 0`：
  - 通过项数：error-report 2、policy-data 23、engine 6,131（既有 1 项按默认跳过）、game 1,407、web 1,140。英国、日本、美国游戏的既有单测全部通过。
  - 构建生成 71 个静态页面。
- 浏览器 e2e：确认 4489 端口空闲后运行 `cd apps/e2e && E2E_PORT=4489 npx playwright test tests/game.spec.ts tests/life.spec.ts tests/japan-game.spec.ts tests/united-states-game.spec.ts tests/canada-game.spec.ts --project=desktop --reporter=line`：
  - 37 项全部通过：英国 `game.spec.ts` 14、`life.spec.ts` 7，日本 6，美国 5，加拿大 5。退出码 0。
  - 服务由 Playwright 的 webServer 起停，跑完端口已释放，`apps/e2e/test-results` 已删除。
- 整链（第二次，合入 #92、#103 并提交第 1152 项后）：HEAD `04283af2` 上同样的命令，`GATE EXIT 0`：
  - 通过项数：error-report 2、policy-data 23、engine 6,131（既有 1 项按默认跳过）、game 1,434、web 1,162。英国、日本、美国、希腊游戏的既有单测全部通过。
  - 构建生成 72 个静态页面，含 `/greece/game` 与 `/canada/game`。
- 浏览器 e2e（第二次）：确认 4489 端口空闲后运行 `cd apps/e2e && E2E_PORT=4489 npx playwright test tests/game.spec.ts tests/life.spec.ts tests/japan-game.spec.ts tests/united-states-game.spec.ts tests/greece-game.spec.ts tests/canada-game.spec.ts --project=desktop --reporter=line`：
  - 42 项全部通过：英国 14、7，日本 6，美国 5，希腊 5，加拿大 5。退出码 0。
  - 跑完端口已释放，`apps/e2e/test-results` 已删除。

### 3. 没做或没验证的

- 阿迪蒂的 AIP 境外停留与"不预设印度警证已备齐"原列在这里，已由第 1152 项处理。
- 3 次考试机会用满后的处理、补报税，沿用上一节的说明，没有改。
- 本轮改动主要在评估答案、行动是否提供和文案。可见文字由单测按中英文核对，没有截图。

### 4. 发现与建议（范围外，未实现）

1. 原第 1、2 条（AIP 的境外停留、`definitiveChecklistSatisfied`）已由第 1152 项处理。
2. 希腊给共用外壳加的 `visaNotice` 可以给 PR 卡单独写季初提醒与快进警告。加拿大现在用一句对两种证件都如实的文案（第 1141、1148 项），改不改由统筹决定。
3. 来信改成通知后，`ca-endorsement-letter`、`ca-police-letter` 与新加的 `ca-cit-police-letter` 都是同一套"下一季签发、读信只是通知"的写法。以后若还有类似手续，可以照这套写。

## 审核修正（review105g-3）

审核意见：Codex gpt-6.2-sol 只读审核第 3 轮（审核意见 review105g-3，结论"需要修改"）：1 个问题、2 条风险、1 条建议。问题与建议已处理；风险 2 是几行的改动，顺手修并补了测试；风险 1 记在第 3、4 段。随后合入 main（#104）。PROGRESS 用 1154–1155，提交前查过各分支与 worktree，没有被占用。

### 1. 做了什么（按 commit）

| PROGRESS | commit | 对应 | 内容 |
|---|---|---|---|
| 1154 | `Fix: 加拿大印度警证旧信不再为新停留补写签发日，CELPIP 重考保留旧成绩（review105g-3）` | 问题、建议、风险 2 | **警证来信**：只通知申请时已记下的签发，不再为没申请过的停留补写签发日。先申请警证、当天回印度半年、回来才读到旧信时，新停留不再被当成已有警证，CA-R26 与"申请印度警证"入口在读信前后保持原状（原来读信会补写读信那一季的签发日，CA-R26 变成满足，入口消失）。补写只留给一条签发日都没有的旧存档。**CELPIP 重考**：旧成绩过期后重考时，旧成绩移入 `filed.earlierLanguage`，`caRequest` 取评估日当天最新的一条，季首评估不再丢掉旧成绩。 |
| — | `Merge: 合入 main（改名遗留的线上缺陷 #104）` | 统筹第 4 点 | 没有冲突。缓存版本保持 `2026-11-28-cagame2`；英国、日本、加拿大、希腊、美国五国的游戏登记（页面入口、美术、包导出、`hasGame` 与 `game` 页）都在。合并提交通过了提交前的敏感信息检查。 |
| 1155 | `Docs: 任务 105 审核修正报告（review105g-3）` | — | 本节与 PROGRESS。 |

### 2. 怎么验证的

- 先写回归测试，确认在修改前失败，再改：
  - 「an old police letter read after a long stay home does not cover that stay」：
    - 2026-03-10 申请警证（2026-06-01 签发），当天出发回印度半年，2026-12-01 那一季回来，信箱里有警证来信。
    - 读信前：当天递交评估的 CA-R26 不满足，图书馆提供"申请印度警证"。
    - 读信后：新停留仍没有签发日，CA-R26 仍不满足，入口仍在。
    - 修前读信后新停留多了 2026-12-01 的签发日，断言失败。
  - 「a CELPIP retaken as the old result lapses keeps the old one for the quarter’s assessment」：2026-03-10 的成绩在 2028-03-14 重考后，2028-03-01 的答案仍是旧成绩，2028-03-14 的是新成绩。修前 2028-03-01 没有成绩。
  - 加拿大内容包单测 24 → 26 项，网页单测 15 项照常通过。提交前跑了 game 包的 `tsc --noEmit` 与声明构建、ESLint、Prettier 检查。
- 整链：合入 #104 后的 HEAD `4bc04988` 上运行 `VITEST_MAX_WORKERS=4 pnpm lint && pnpm typecheck && pnpm test && pnpm build`。
  - lint、typecheck 通过；error-report 3、policy-data 23、engine 6,131（既有 1 项按默认跳过）全部通过。
  - game 1,435 项通过、1 项失败：`balance.test.ts` 的「skilled-worker: 20 seeds, fast-forward」超过 135 秒超时。当时其他 agent 并行跑测试，本机负载平均约 330。整链因此在 game 停下，退出码 1。
  - 按统筹要求没有改代码，先单独重跑该文件：`VITEST_MAX_WORKERS=4 npx vitest run test/balance.test.ts --testTimeout=60000`，13 项全部通过，退出码 0。
  - 再补跑整链没跑到的两步：`pnpm --filter web test` 1,170 项通过，`pnpm build` 生成 72 个静态页面，退出码 0。
  - 本机负载一直很高（重跑时仍有约 30 个他人的测试进程），所以没有再从头跑一遍整链。
- 浏览器 e2e：确认 4489 端口空闲后运行 `cd apps/e2e && E2E_PORT=4489 npx playwright test tests/game.spec.ts tests/life.spec.ts tests/japan-game.spec.ts tests/united-states-game.spec.ts tests/greece-game.spec.ts tests/canada-game.spec.ts --project=desktop --reporter=line`：
  - 42 项全部通过：英国 14、7，日本 6，美国 5，希腊 5，加拿大 5。退出码 0。
  - 跑完端口已释放，`apps/e2e/test-results` 已删除。

### 3. 没做或没验证的

- **风险 1（预览期旧存档）**：第 1152 项（`04283af2`）之前结束的印度行程只记在 `trips`，没有写入 AIP 境外停留。读档时直接重算评估，所以已有警证的旧存档可能跳过这段停留的补证检查。统筹决定：PR 预览期的旧存档不迁移（加拿大游戏还没上 main），这条风险只记在这里，代码没有改。
- 旧存档的其他兼容（考试次数按日志恢复、旧请求读信时补写签发日）沿用前几节的做法，本节没有扩大。
- 本节改动只涉及评估答案与来信效果，没有可见界面变化，没有截图。

### 4. 发现与建议（范围外，未实现）

1. 如果日后要让预览期存档在正式上线后继续可玩，可以在读档时用 `trips` 补出缺少的 AIP 境外停留与入籍停留（与本轮"按日志恢复考试次数"同类）。按统筹决定，现在不做。
2. 加拿大现在有三封"申请时已记下签发、读信只是通知"的来信（省担保、印度警证、中国警证）。以后若还有补件类手续，照这套写，避免再出现读信顺手改答案的情况。
