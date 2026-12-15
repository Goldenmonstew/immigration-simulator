# 移民路径模拟（Immigration Simulator）

多国移民路径模拟器，用于核对永居、定居与入籍的法定条件及最早可申请日期，支持情景对比（What-if）、官方来源逐条核查与政府待定事项标注；部分国家另附像素小镇人生模拟游戏（Immigration Life）。

全站为纯浏览器本地计算的静态站点，无需账号，问卷输入、本地草稿与游戏进度仅保存在你的浏览器中，不会上传到服务器。

## 线上地址

- Cloudflare Pages 主站：<https://immigration-simulator.pages.dev>
- GitHub Pages 镜像：<https://goldenmonstew.github.io/immigration-simulator/>

## 免责说明

> 本网站提供一般政策信息、法定条件梳理与假设情景模拟，不判定你的法律移民身份，不构成移民或法律意见，也不保证任何申请结果。递交真实申请前，请核对各国移民部门的最新官方规定，或咨询具备相应资格的专业人士。

## 国家与功能覆盖

站点当前已上线 **11 个国家**（以 `apps/web/lib/site-countries.ts` 为准），各国均提供入口页、问卷（`simulate`）、结果（`result`）、情景对比（`whatif`）与政策依据（`policy`）页面；英国另含方法说明页（`/uk/about`）。其中 **英国、美国、日本** 共 3 个国家已上线像素小镇人生模拟游戏（对应 `packages/game/src/packs/{uk,us,jp}`）：

| 国家                   | 路径前缀         | 像素小镇游戏                |
| ---------------------- | ---------------- | --------------------------- |
| 英国（United Kingdom） | `/uk`            | 有（`/uk/game`）            |
| 澳大利亚（Australia）  | `/australia`     | 暂未上线                    |
| 新西兰（New Zealand）  | `/new-zealand`   | 暂未上线                    |
| 加拿大（Canada）       | `/canada`        | 暂未上线                    |
| 美国（United States）  | `/united-states` | 有（`/united-states/game`） |
| 西班牙（Spain）        | `/spain`         | 暂未上线                    |
| 希腊（Greece）         | `/greece`        | 暂未上线                    |
| 爱尔兰（Ireland）      | `/ireland`       | 暂未上线                    |
| 葡萄牙（Portugal）     | `/portugal`      | 暂未上线                    |
| 日本（Japan）          | `/japan`         | 有（`/japan/game`）         |
| 德国（Germany）        | `/germany`       | 暂未上线                    |

此外，**马来西亚**的完整规则引擎与政策参数已合入 `packages/engine/src/`（`malaysia-full*.ts`）与 `packages/policy-data/src/parameters/malaysia-2026-11.ts`，对应网页入口尚未上线。

## 目录结构

```text
apps/web/              Next.js App Router 静态导出前端应用，提供多国问卷、结果、What-if、政策依据页与 Phaser 像素小镇游戏（导出至 apps/web/out/）
apps/e2e/              Playwright 端到端回归测试、无障碍检查（axe-core）、截图基线与预发冒烟测试
apps/error-report/     Cloudflare Worker，接收前端运行时错误上报并写入 Workers Logs（不存储用户输入）
packages/engine/       纯 TypeScript 移民规则引擎，包含 12 国路径评估逻辑与单元测试
packages/policy-data/  各国政策参数、路线与职业／福利数据、测试 fixtures 及官方来源定期核对脚本
packages/game/         像素小镇人生模拟游戏的纯 TypeScript 状态机与各国内容包（uk、us、jp）
docs/                  项目规划、接口契约、部署手册、官方来源登记表（SOURCES.md）、未定事项登记表（pending-details.md）与任务报告
```

内部 workspace package 直接导出 TypeScript 源码供 `apps/web` 消费；执行 `build` 时通过 `tsc` 输出到各自的 `dist/`。

## 本地开发

- **Node.js**：见 `.nvmrc`（Node.js 26；根 `package.json` 声明 `engines.node >= 22`）
- **pnpm**：见根 `package.json`（`pnpm@10.34.4`）

### 常用命令

在仓库根目录执行：

```bash
pnpm install     # 安装 workspace 依赖
pnpm lint        # 运行全量 ESLint 检查
pnpm typecheck   # 按 workspace 顺序串行执行类型检查（web 会先运行 next typegen）
pnpm test        # 按 workspace 顺序串行运行 Vitest 单元测试
pnpm build       # 串行构建内部包并静态导出 apps/web/out
pnpm e2e         # 运行 Playwright 端到端测试（需先 build，并已安装 chromium）
pnpm format      # 运行 Prettier 格式化（跳过 .prettierignore 所列文档与快照）
```

首次在本机运行 `pnpm e2e` 前，先安装 Playwright Chromium：

```bash
pnpm --filter e2e exec playwright install --with-deps chromium
```

按单个包执行命令：

```bash
pnpm --filter @uk-immigration/engine test
pnpm --filter @uk-immigration/policy-data build
pnpm --filter @uk-immigration/policy-data test
pnpm --filter @uk-immigration/game test
pnpm --filter web dev
pnpm --filter web build
pnpm --filter error-report test
pnpm --filter e2e e2e
```

全量检查耗时参考（2026-11-28 审计在 `main` 全新 worktree 上实测）：`lint` 约 11 秒、`typecheck` 约 25 秒、`test` 约 291 秒（8,624 项全部通过）、`build` 约 22 秒。

自任务 122-A 起，来源快照存放在不公开的快照库中，不随本仓库分发；上述命令与 extract 脚本不需要它。需要对照原文或运行 `node packages/policy-data/scripts/check-sources.mjs` 等快照相关工作时，把快照库克隆到仓库根的 `policy-sources/`（该路径已被 `.gitignore` 忽略）。

## 协作与发布流程

- `main` 受分支保护，所有改动通过 Pull Request 合入。
- CI（`.github/workflows/ci.yml`）在 push 与 pull request 时运行，分支保护要求 `check` 与 `e2e` 两项检查通过。单元测试分三个 job 并行：`engine`（error-report、policy-data、engine 与 `scripts/` 的测试，另含敏感信息检查、`lint`、`typecheck`）、`game`、`web`；`check` 汇总这三个 job，任何一个没有成功就失败。端到端测试分两个并行分片 `e2e-shard`，Playwright 把测试文件按用例数对半分，每片各自 `build` 再测试；`e2e` 汇总两片，任何一片没有成功（含构建失败）就失败。
- PR 合并到 `main` 且 CI 通过后，自动触发：
  - `.github/workflows/deploy.yml`：构建产物 → 部署至 Cloudflare Pages 预发环境（`staging`）→ 运行 `@smoke` 冒烟测试 → 部署至正式环境 → 创建 GitHub Release。
  - `.github/workflows/github-pages.yml`：以仓库名为 `BASE_PATH` 构建并发布到 GitHub Pages 镜像。
- 详细部署、回滚与旧入口保留说明见 [docs/deploy.md](docs/deploy.md)；每周官方来源变更巡检在私有快照库的 GitHub Actions 中运行；自任务 122-A 起公开仓库不再有该工作流。
- 仓库内多 agent 协作与审核约定见 [AGENTS.md](AGENTS.md)。

## 政策内容规则

- 任何政策数字（门槛、年限、日期、费用等）必须可追溯到 [docs/SOURCES.md](docs/SOURCES.md) 中的 `SRC-xxx` 编号及具体页码或段落号；不得在代码里硬编码裸数字门槛，统一维护在 `packages/policy-data` 参数文件中。
- 政府尚未明确或原文存在歧义的细节，引擎输出 `UNKNOWN`（或显式标注建模假设），并登记在 [docs/pending-details.md](docs/pending-details.md)（`PD-xxx`），不用猜测填补。

## 许可

- **代码**：采用 MIT License，见 [LICENSE](LICENSE)。
- **游戏素材**：像素小镇图像、音频等素材的来源与许可（主要为 CC0 1.0 Universal）见 [apps/web/public/game/assets/ATTRIBUTION.md](apps/web/public/game/assets/ATTRIBUTION.md)。
- **官方来源材料**：来源快照不随本仓库分发，只保留两份英国 Immigration Rules 附录的正文摘录作测试夹具（`packages/policy-data/test/fixtures/`，已去掉 GOV.UK 页面模板与标志；Crown copyright，按 Open Government Licence v3.0 使用）；各来源的官方 URL 与 SHA-256 登记在 [docs/SOURCES.md](docs/SOURCES.md)。

## 反馈与安全问题

- **问题反馈与政策纠错**：请通过 [GitHub Issues](https://github.com/Goldenmonstew/immigration-simulator/issues) 提交（可使用 [反馈模板](https://github.com/Goldenmonstew/immigration-simulator/issues/new?template=feedback.md)）。Issue 为公开可见内容，请勿包含分享链接、个人信息或证件细节。
- **安全漏洞报告**：本仓库已开启 GitHub 私密漏洞报告（Private Vulnerability Reporting），请通过 [Security Advisories](https://github.com/Goldenmonstew/immigration-simulator/security/advisories/new) 私密提交，不要在公开 Issue 中披露未修复的安全问题。

## English Overview

**Immigration Simulator** is a static, client-side web application for checking statutory requirements and earliest eligible dates for permanent residence, settlement, and citizenship across multiple countries, alongside an optional pixel-town life simulation game (_Immigration Life_). All calculations run locally in the browser with no account required.

- **Live site**: [Cloudflare Pages](https://immigration-simulator.pages.dev) · [GitHub Pages mirror](https://goldenmonstew.github.io/immigration-simulator/)
- **Coverage**: 11 live countries on the site (UK, Australia, New Zealand, Canada, United States, Spain, Greece, Ireland, Portugal, Japan, Germany), with pixel-town life simulation games live for the UK, United States, and Japan. Malaysia is implemented in `packages/engine` and `packages/policy-data` and pending web pages.
- **Licensing**: Source code is MIT-licensed (`LICENSE`); game asset credits and licenses are documented in `apps/web/public/game/assets/ATTRIBUTION.md`; official source snapshots are not distributed with this repository, except body-text extracts of two UK Immigration Rules appendices kept as test fixtures under `packages/policy-data/test/fixtures/` (GOV.UK page template and logos removed; Crown copyright, Open Government Licence v3.0).
- **Disclaimer**: This site provides general policy information, statutory requirement checks and hypothetical scenario modelling. It does not determine your legal immigration status, is not immigration or legal advice, and does not guarantee the outcome of any application. Check the immigration authority’s official guidance or consult a qualified professional before applying.
