# 任务 251 报告：澳大利亚技术移民打分改革（F2026L01742）

2026-12-22，Claude Opus 5.6 子 agent；分支 `fable/251-au-points-reform`（第一部分经 `fable/251a-au-invitation-day` 先行合并，PR #119）。报告由统筹按实现者的回报存档。

## 1. 做了什么

**A 部分：2026-12-16 生效的规则（PR #119，已合并）**
- `e63f647c`：三份官方文件登记到 SRC-680 和新来源 SRC-819，新开 PD-668、PD-669。PD-210 和 SRC-225 注明只用于 2026-12-16 之前递交的申请。
- `f12580ef`：
  - 2026-12-16 及以后递交的，获邀日之后才取得、或获邀日已过仍在等的职评，改为不满足。
  - 职评说明加一句部长可以按职业另定有效期，结论不变。
  - 书面邀请下加一道关系变化的是非题。答“是”且差额不超过损失的伴侣加分，由不满足改为待确认（PD-669）。
- `62a0f4fd`：政策页加 2026-12-16 日志。

**B 部分：2027-07-01 起的新打分表**
- `0a9981c5`（参数与判断）：
  - 按递交日选表，更早递交的仍用现行表。
  - 确认分数加上所有可能的加分仍低于 65 的为不满足，其余为待确认。说明写出已确认的分数、还可能加多少和原因。
  - 新开 PD-665（及格分）、PD-666（州与领地分组）、PD-667（优先技能）。
  - 邀请在新表生效前发出的，写明 60 天和 2027-06-30 两个期限。
  - 所有等待邀请的人都会看到更新 EOI 的提醒。
- `c4c69d21`（问卷）：打分题随递交日切换。另一张表的答案留在草稿、链接和对比页里，但不检查也不评估。对比页的英语加分标签也按日期显示。
- `5dc72bc5`（政策页）：列出新表和各个日期，加 2027-07-01 日志。
- `b2104a30`：合入 main，没有冲突。
- `da990ea6`：学历选项改短，下拉框收起时看得到分数。

**对照原文，与 brief 不同的地方**
- reg 2.31 只适用于 2026-12-16 及以后递交的申请（cl 17401(1)），不包括此前未决的。
- “lift the bar”出自 Explanatory Statement，不在内政部说明页，而且说的是获邀门槛。
- 偏远地区学习（6D71）不再排除远程学习，所以另设一题。
- 同一 Part 只计最高一项（reg 2.26AC(4)），优先技能与学历不叠加。

**“获邀时”项目查过哪些**
- 只有职评用过“邀请有效期内取得都算”的口径，已改。
- 年龄、Competent English 和英语加分，程序本来就按获邀日算。
- 工作月数和职业年，题目问的就是获邀前的月数。
- 学历、澳洲学习、社区语言、伴侣和职业清单，问卷不问取得日期。
- 858 不在 Division 2.6 内，不受影响。

## 2. 怎么验证的

- **全量门禁**（用锁，`da990ea6`）：退出码 0。policy-data 107、engine 8,370（跳过 1）、game 1,647、web 5,422 项通过，网站 96 页。
- **基线**：在 `da990ea6` 上重算零差异。B 部分与 main 相比只有澳大利亚变化：
  - 189 和 190 的 2027-07-01 样例各一行，及格线加上 PD-665。
  - 出处链接新增 7 条、改写 1 条。
- **新表计分**：另写脚本，直接从法规正文读出各项分值，算 20,000 份随机答案，与网站结果全部一致。
- **与含 A 部分的 main 逐项比较**：

| 递交日 | 问卷数 | 检查项 | 差异 |
|---|---|---|---|
| 早于 2027-07-01 | 6,000 | 1,733,141 | 只有 EOI 提醒，以及 283 条按新表复核满期日的路径 |
| 2027-07-01 及以后 | 2,500 | 722,172 | 只有 189／190 的邀请、及格线、邀请分数、提名四项 |

- **那 283 条路径**：3 条由 `FUTURE` 变为 `UNKNOWN`，2 条由 `NOT_MET` 变为 `UNKNOWN`，278 条仍是 `UNKNOWN`，只多了说明和 PD。
- **反证**：临时改坏 A 部分 14 处、B 部分 68 处，每处都有测试失败，已全部恢复。
- **浏览器**：在构建好的网站上把递交日改到 2027-07-01，答完新题得 102 分；改回 2027-06-30 后旧答案还在，仍是 65 分满足。中英文、桌面和 375 px 都看过，没有横向溢出和页面报错。
- **三份快照联网核对**：法规和 Explanatory Statement 为 unchanged，说明页为 markup-only。
- **官方登记接口**（2026-12-22 查，登记到 12-21）：及格分、州分组、优先技能、职评有效期的文书都还没有公布。

## 3. 没做或没验证的

- 本机没有 Playwright 自带的浏览器，没跑 e2e，留给 CI。
- 按要求没动 `asOf` 和 `australia-fees.ts`，所以政策页仍写“核对截至 2026-11-23”。
- 网站没有 491 路径，新表的 491 提名加分（Part 6D.10）没有录入。
- 网站没有新西兰通道，也没有残留文字。

## 4. 发现与建议

1. F2026L01690（Bridging Visa Reform，2026-12-05 生效）还没登记，也没核对影响。
2. 网站引用的是 Compilation 292／293，官方已到 295，但 295 还没并入 F2026L01742。
3. 内政部说明页说细节会在 2027 年上半年陆续公布。每周来源检查发现不了新文书，建议 2027-04-02 前再查一次登记接口。
4. 内政部职评页（SRC-225）仍是旧口径，与 reg 2.31 不一致，网站以法规为准。
5. 189.224(1A) 条文没有限定差额，只有 Explanatory Statement 说仅限关系变化造成的部分。现在按后者判断，已写进 PD-669。
6. 手机结果页的出处链接高 23.6 px，略低于 WCAG 2.2 的 24 px。这是共用样式，B 部分之前就有。

## 附：新字段名与中英文用词

新字段都在 `skills` 下。

| 字段 | 中文 | English |
|---|---|---|
| `invitations[189／190].partnerPointsLost`（是非） | 获邀后关系变化，是否使邀请分数里的伴侣加分不再适用 | A change of relationship since the invitation means its partner points no longer apply |
| `points.skillLevel1Months` | 技能等级 1（Skill Level 1）的相关工作月数 | Months of relevant work at Skill Level 1 |
| `points.skillLevel2Months` | 技能等级 2（Skill Level 2）的相关工作月数 | Months of relevant work at Skill Level 2 |
| `points.priorityOccupation`（是非） | 提名职业是否可能属于优先技能（priority skills） | Nominated occupation may count as priority skills |
| `points.regionalCampusAndResidence`（是非，仅 190） | 190：上述澳洲学习的校区和期间住处是否都在指定偏远地区 | 190: campus and home during that Australian study were both in designated regional areas |
| `points.partnerAtInvitation` | 获邀时的伴侣情况 | Partner situation at invitation |
| `…partnerAtInvitation.under45`（是非） | 获邀时伴侣是否未满 45 岁 | Partner was under 45 at invitation |
| `…partnerAtInvitation.education` | 伴侣的最高学历 | Partner’s highest qualification |
| `…partnerAtInvitation.english` | 伴侣的英语水平 | Partner’s English level |

**选项**
- `partnerAtInvitation`：
  - `singleOrAustralian`：单身，或伴侣为澳大利亚公民 / 永居（20 分）／Single, or partner is an Australian citizen or permanent resident (20 points)
  - `notIncluded`：伴侣不一起申请／Partner not applying with me
  - 填写详情（对象）：伴侣一起申请，且不是公民或永居（填写具体情况）／Partner applying with me, not a citizen or permanent resident (enter details)
- 伴侣学历：
  - `doctorate`：博士学位／Doctorate degree
  - `bachelor`：学士或硕士学位／Bachelor or master’s degree
  - `other`：没有学士或以上学位／No bachelor or higher degree
- 伴侣英语：
  - `superior`：Superior English
  - `proficient`：Proficient English
  - `other`：未达到 Proficient English／Below Proficient English
- 本人学历（原字段 `points.education`，新表下换文字）：
  - `none`：无 / 不适用／None / not applicable
  - `diplomaTradeOrAssessed`：澳大利亚文凭 / 技工资格或职评认可学历（10 分）／Australian diploma / trade qualification or assessed award (10 points)
  - `bachelor`：学士或硕士学位（20 分）／Bachelor or master’s degree (20 points)
  - `doctorate`：博士学位（50 分）／Doctorate degree (50 points)

**固定用词**

| 中文 | English |
|---|---|
| 新打分表／现行打分表 | new points test／current (points) test |
| 及格分 | pass mark |
| 获邀时 | time of invitation |
| 职评 | skills assessment |
| 部长可以不要求达到邀请分数，但没有义务考虑 | the Minister may waive the invited score but does not have to consider it |
| 请在 SkillSelect 按新表更新 EOI | update your EOI in SkillSelect for the new test |

**给 App**
- 递交日在 2027-07-01 及以后时，`overseasMonths`、`australianMonths`、`professionalMonths`、`specialistStudyYears`、`regionalCampusAndResidenceNoDistanceStudy`、`partner` 六题不再提问，草稿里保留。
- 题目提示的全文在 `apps/web/i18n/countries/australia-form.ts` 的 `au.form.*Hint`。
- 新参数是 `skilledPointsReform`（日期与天数）和 `skilledPoints2027`（新表）。
