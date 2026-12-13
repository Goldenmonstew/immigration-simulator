# 任务 218：来源检查忽略 GOV.UK 的更新日期与 Content API 时间戳

每发布一次 Statement of Changes，GOV.UK 上整本 Immigration Rules（manual）所有分页的更新日期会一起变，每周来源检查因此一次报 26 项"正文变"，但规则正文没有变化。2026-12-10 HC 791 发布后实测：23 个 HTML 快照只有页面元数据里 "Updated:" 一项的日期从 30 November 2026 变为 10 December 2026；3 个 Content API JSON 快照（`https://www.gov.uk/api/content/guidance/immigration-rules/...`）只有顶层 `updated_at` 与 `links.manual[0].public_updated_at` 两个时间戳变化，`details.body`、`change_history`、顶层 `public_updated_at` 都没变。

## 1. 做了什么

- `18ca1adc` Fix: 来源检查忽略 GOV.UK 页面元数据的 Updated 日期与 Content API 更新时间戳（规则、测试与 PROGRESS 3154）
- 本报告与 PROGRESS 3155

改动内容：

- `packages/policy-data/scripts/check-sources.mjs`
  - `renderedElements` 为 `www.gov.uk` 添加页头日期规则（任务 223 收紧）。"Updated:" 项以 `data-ga4-link` 值含 `content history` 的 `dd.gem-c-metadata__definition` 识别。整个 `dd` 的归一化正文须恰好有两个文字节点，依次为日期加连字符和 `See all updates`，才略过独立节点中的日期。链接文字外包一层 `<span>` 仍可识别。含附加说明的条目及其他元数据项照常比较。
  - `govukContentBody(json)` 解析 JSON 后略过顶层 `updated_at` 与 `links.manual` 数组对象项的 `public_updated_at`。其他链接关系、顶层 `public_updated_at`、`details.body`、`details.change_history` 照常比较。`links` 缺失或为 `null`、`manual` 非数组、数组项为非对象时，保留这些数据继续比较。`normalizerFor` 的 `.json` 分支对 `https://www.gov.uk/api/content/` 开头的地址使用它。
- `packages/policy-data/test/check-sources.test.mjs`：新增两个测试。
  - 单独更新页头日期为 `markup-only`，链接文字包 `<span>` 时亦然。同一 "Updated:" 项里带说明的日期（包括说明与日期被 `<span>` 隔开）、"Applications close:" 和 "Published:" 等其他项的日期、正文日期及其他站点同样页面的日期变化均为 `changed`。
  - Content API 只改 `updated_at` 与 `links.manual[0].public_updated_at` 为 `markup-only`。`links` 结构异常时，只改顶层 `updated_at` 也为 `markup-only`。正文、变更记录、顶层和 `links.related` 的 `public_updated_at` 变化、`links.manual` 为对象时其中的 `public_updated_at` 变化，以及其他站点同名字段变化均为 `changed`。

## 2. 怎么验证的

- `pnpm --filter @uk-immigration/policy-data lint` 通过；`pnpm --filter @uk-immigration/policy-data test` 通过（7 个文件、74 个测试）；Prettier 检查通过（测试文件由统筹按 Prettier 重排）。
- 实测：用来源检查脚本的 `checkEntry` 对 26 个英国 Immigration Rules 快照（SRC-004、005、008、014、015、017–029、034×2、035×2、051、053、715、791）抓取现网页面比较，加规则后 26 项全部为"正文一致、标记变化"；规则前（main）这 26 项都是"正文变"，差别只是 Updated 日期（HTML）或两个时间戳（JSON）。
- 登记表里全部 3 个 GOV.UK Content API 快照都能由 `govukContentBody` 正常解析。

## 3. 没做或没验证的

- 没有改其他站点的规则。
- Content API 照常比较正文、变更记录和顶层 `public_updated_at`，也比较 `links.manual` 以外链接关系的 `public_updated_at`。

## 4. 发现与建议

- HC 791 将在 2026-12-31、2027-01-01、2027-01-27 分批生效，届时规则正文会变，应照常分拣并刷新快照；这条规则只消除日期噪音。
