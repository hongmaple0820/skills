# Maple Skills & Workflow Monorepo

> **作者**：鸿枫 / [hongmaple](https://scale-os.hongmaple.top/) · **上游仓库**：[github.com/hongmaple0820/skills](https://github.com/hongmaple0820/skills)  
> **许可证**：[Maple Skills Community License v2.0](LICENSE)（制品免费含商用 · 源码商用需授权）  
> **作者官网**：https://scale-os.hongmaple.top/ · **项目官网**：https://hongmaple0820.github.io/skills/ · **商业授权**：`2496155694@qq.com`

语言：[简体中文](README.md) · [English](.github/README.md) · [中文镜像](.github/README.zh-CN.md) | 官网：<https://hongmaple0820.github.io/skills/> | [教程](TUTORIALS.md) · [FAQ](FAQ.md) · [更新日志](CHANGELOG.md) · [路线图](ROADMAP.md)

![Maple Skills 结构示意图](site/assets/preview-zh.svg)

> *结构示意图 —— 实际 CLI 输出与官网能力目录随环境、语言和深浅主题自适应。*

---

## Monorepo 目录结构（方案 C · 职责物理隔离）

```text
.
├── packages/agent-skills/     # Part A · AI Agent Skills 插件包（11 个核心技能，零依赖 Node >= 18）
├── apps/workflow-platform/    # Part B · Python Skills & Workflow 平台 v2.0（CLI/YAML 引擎/渲染/控制台）
├── site/                      # 纯净零构建工程手册官网（GitHub Pages & Cloudflare Pages 直出 + 站内文档阅读器）
├── scripts/                   # 跨仓发版防线（release.mjs）、预渲染（build-site-docs.mjs）、Secrets 与双托管部署
└── .github/workflows/         # 分作用域 CI、双托管站点发布（GitHub Pages + Cloudflare Pages）与 Tag Release
```

---

## Part A · Agent Skills & `maple-skills` 插件（11 个核心技能）

遵循 `agentskills.io/v1` 规范的零依赖工程技能库（`packages/agent-skills/`），打包为 `@hongmaple0820/maple-skills` 插件（`v1.4.0`），支持 **Antigravity** 与 **Claude Code** 一键部署、双层 Eval 与可发现性校验。完整明细见 [packages/agent-skills/SKILLS_INDEX.md](packages/agent-skills/SKILLS_INDEX.md) 与包文档 [packages/agent-skills/README.zh-CN.md](packages/agent-skills/README.zh-CN.md)。

| Skill ID | 分类 | 定位 | 配套可执行审计脚本 |
| :--- | :--- | :--- | :--- |
| [`maple-dev-playbook`](packages/agent-skills/skills/maple-dev-playbook/SKILL.md) | `engineering` | 跨项目全流程开发、发版防线、双托管部署与合规指南 | `scripts/workspace-audit.mjs` |
| [`computer-use-and-e2e`](packages/agent-skills/skills/computer-use-and-e2e/SKILL.md) | `testing` | 跨系统电脑控制（UIA/SoM）与 OSWorld 后置状态 E2E 规范 | `scripts/e2e-aci-audit.mjs` |
| [`agentic-workflow-and-swarm`](packages/agent-skills/skills/agentic-workflow-and-swarm/SKILL.md) | `workflow` | SWE-agent ACI 检索、三层记忆、编译提示词与反 MAST 多 Agent 治理 | `scripts/workflow-contract-audit.mjs` |
| [`fe-design-discipline`](packages/agent-skills/skills/fe-design-discipline/SKILL.md) | `design` | 去 AI 模板味、多端交互（启动态三段式/骨架屏/回顶吸底/防连点、双语内容驱动折叠与 i18n 溢出防线）、沉浸式 3D 舞台/纯净模式/全屏小游戏纪律与前端安全防爬 | `scripts/fe-design-audit.mjs` |
| [`multi-provider-architect`](packages/agent-skills/skills/multi-provider-architect/SKILL.md) | `architecture` | L1/L2/L3 能力分级、降级链交集诚实原则与跨进程烟测 | `scripts/provider-config-audit.mjs` |
| [`enterprise-backend-architect`](packages/agent-skills/skills/enterprise-backend-architect/SKILL.md) | `backend` | 多语言后端契约、幂等、防注入与 RBAC、分布式锁/事务及开放接口规范 | `scripts/backend-enterprise-audit.mjs` |
| [`ops-telemetry-and-hygiene`](packages/agent-skills/skills/ops-telemetry-and-hygiene/SKILL.md) | `operations` | 网站/App 全端统计埋点、第一方 Worker 与零后端单文件页真实计数、TraceID 日志脱敏与生产清理备份演练 | `scripts/ops-telemetry-audit.mjs` |
| [`open-source-release-surface`](packages/agent-skills/skills/open-source-release-surface/SKILL.md) | `release` | 开源发布面 R1–R13 标准化升级、CI-First 发版防线与双部署规范 | `scripts/release-surface-audit.mjs` |
| [`promo-video-2k`](packages/agent-skills/skills/promo-video-2k/SKILL.md) | `media` | 2K CDP Q96 录屏、GPU NVENC 编码、双轨 TTS 成片质检，以及无 GPU 的真实截图 + 确定性 HTML 时间轴竖横双版流水线 | `scripts/promo-qa-check.mjs` |
| [`code-motion-video`](packages/agent-skills/skills/code-motion-video/SKILL.md) | `media` | 沙箱 SVG/Canvas 代码动效、KPI 仪表盘与高清中文矢量信息图 | `evals/triggers.json` |
| [`enterprise-charter-bootstrap`](packages/agent-skills/skills/enterprise-charter-bootstrap/SKILL.md) | `governance` | 企业级仓库宪章（AGENTS.md）、动态画像、棘轮基线与四态 ADR 一键初始化 | `scripts/charter-bootstrap-audit.mjs` |

### 安装、门禁、发版与双托管部署（Node >= 18）

```bash
# 0. 通过 npm 直接使用（无需克隆仓库）
npx @hongmaple0820/maple-skills install --target antigravity --target claude
npx @hongmaple0820/maple-skills discover --json
npx @hongmaple0820/maple-skills doctor --json

# 1. 本地仓打包、安装插件与预渲染同步
node packages/agent-skills/scripts/build-package-docs.mjs
node scripts/build-site-docs.mjs
node packages/agent-skills/scripts/install-plugin.mjs --target antigravity --target claude
node packages/agent-skills/scripts/curate-global-skills.mjs --apply --preset all
node packages/agent-skills/scripts/skills-discover.mjs --json

# 2. 运行全量健康门禁、负向自测、发布面审计与前端审计
node packages/agent-skills/scripts/skills-health.mjs
node packages/agent-skills/scripts/skills-health.mjs --negative-test
node packages/agent-skills/skills/open-source-release-surface/scripts/release-surface-audit.mjs --root .
node packages/agent-skills/skills/fe-design-discipline/scripts/fe-design-audit.mjs --root .

# 3. CI-First 发版与单元测试
node --test --test-reporter=spec scripts/release.test.mjs scripts/setup-secrets.test.mjs scripts/site-contract.test.mjs
node scripts/release.mjs --dry-run --skip-tests

# 4. Cloudflare Secrets 一键初始化与双托管站点发布（site/）
node scripts/setup-secrets.mjs --dry-run
node scripts/deploy-site.mjs --target both --project maple-skills --domain skills.hongmaple.top --dry-run
```

> Windows 一键入口：`release.ps1`、`deploy-site.ps1`、`scripts/setup-secrets.cmd`、`scripts/release-both.cmd`。教程与排查详见 [TUTORIALS.md](TUTORIALS.md) 与 [FAQ.md](FAQ.md)。

---

## Part B · Python Workflow Platform v2.0（`apps/workflow-platform/`）

个人技能管理与 YAML 工作流操作系统，以 `Pydantic` v2 模型、`StorageManager`、YAML 工作流引擎与多主题日报渲染器为核心。详见 [apps/workflow-platform/README.md](apps/workflow-platform/README.md)。

```bash
cd apps/workflow-platform
pip install -r requirements.txt
python -m src.cli.main --help
python -m pytest tests -q
```

---

## 官网访问统计与留言说明（R10 规范）

- **访问统计**：静态官网 `site/` 概览区静态卡采用**双源分项**——`全站访问 / 独立访客` 由公共计数接口 **Vercount** 提供（兼容不蒜子 `vercount_value_site_pv/site_uv` span；本页浏览 `page_pv` 按产品选择不展示，脚本异步注入，主备端点 `events.vercount.one/js` → `cn.vercount.one/js` 自动降级，两端不可达时该两项保留中性占位 `—`）；`在线` 人数与 `今日` 访客（快照 `todayUv`）由第一方多站点计数 Worker（`stats.hongmaple.top`，站点账本 `?site=skills`，与其他站共用同一 Worker + KV 但数据互相独立）提供。`GET /api/stats` 纯读不计数，新会话 `POST /api/hit`（body `{ vid }`，`localStorage` 随机 UUID，无 Cookie）登记在线，快照带回 `heartbeat` 秒数后定时 `POST /api/ping` 续在线并在切回前台时补发；在线为 0 时圆点置灰停呼吸动画，封顶显示 `1000+`；带本地只读/预渲染/webdriver/会话去重四道防污染闸与 `sessionStorage` 60 秒缓存，统计域不可达时仅在线与今日两格降级为 `—` 并附提示，绝不写死或本地自增。仅采集聚合计数，不采集留言表单内容。
- **GitHub Star**：概览区第二张卡主读 shields.io 服务端缓存 JSON（`img.shields.io/github/stars/<owner>/<repo>.json`，不占用访客 IP 的 GitHub 匿名配额），失败回落公开 GitHub API 的 `stargazers_count` 展示真实 Star 数，`sessionStorage` 30 分钟短缓存，两端都失败保留 `—` 并保留直达 Star 引导，绝不写死或本地自增。
- **在线留言**：`#guestbook` 同步聚合 GitHub（`hongmaple0820/skills`）与 Gitee（`hongmaple/skills`）带 `[Guestbook]` 前缀的公开 Issues（单源失败隔离 + GitHub 403 Search API 自动回退）。

---

## 开源协议（双轨模型）

- ✅ **免费——使用制品，无需任何授权**：使用已发布的插件包、Skills 产物与官网文档站点（含企业内部与商业项目）完全免费。
- 💼 **付费——使用源码进行商业活动**：商业再分发、白标托管或售卖基于源码改造的衍生平台须获得书面授权。
- 📌 **两种情形都适用（署名义务）**：保留 `LICENSE`、`Copyright 2026 鸿枫 (hongmaple)` 与上游链接。完整条款见 [LICENSE](LICENSE)。

---

## 进阶商业版：Maple Skills Pro（闭源，独立可选）

开源版 **Maple Skills** 持续免费、完整、可用（11 项核心工程技能 + 零运行时依赖审计）。若你需要面向商业产品与接单交付的**全生命周期闭环套件**，可了解闭源商业版 **Maple Skills Pro v2.0**（**18 项高阶技能 · 15 套可执行审计引擎 · 24 宿主矩阵 · Markdown 交付审计报告 · Ed25519 离线授权**）：

- **覆盖开源版之外的商业闭环**：需求→方案→规划→开发→MVP→打磨→上线→推广→社区九阶段总控、文案与功能歧义审计、Web/App/桌面/小程序/游戏多平台能力矩阵、前端去 AI 味/独立滚动/双端分页/去技术泄露、品牌灵魂与后端选型 ADR、免费/付费部署与内网穿透安全、零 Cookie 统计与 Hub 降级、反脆 E2E 门禁、法律与第三方出处合规、以及 OPC 一人公司与 FDE 前置交付方法论。
- **边界透明**：Pro 版为闭源商业软件，**不会内置或自动引入到开源仓库与开源工作流**中；采购与授权咨询见 [作者官网](https://scale-os.hongmaple.top/) · 邮箱 `2496155694@qq.com` · 微信 `mapleCx330` · QQ `2496155694`。

---

## 📚 知识库（公开）

- 作者公开技术知识库与工程方法论专栏：<https://scale-os.hongmaple.top/>
- 仓库内可读教程与问答：[TUTORIALS.md](TUTORIALS.md) · [FAQ.md](FAQ.md)（支持在官网 `#learn` / `#faq` / 站内文档阅读器直接打开）

## 🧩 更多产品

- **SCALE Engine** — 可执行 AI Agent 工程治理系统：<https://github.com/hongmaple0820/scale-engine>
- **Memloom** — 跨 12+ 宿主的零 SQLite 认知与程序记忆操作系统：<https://github.com/hongmaple0820/memloom>
- **Magpie Plugin Pack** — AI CLI 多端配置与工具生态插件包：<https://github.com/hongmaple0820/magpie-plugin-pack>
- **DSH Plugin Pack** — 多宿主生产力与工程插件套件：<https://github.com/hongmaple0820/dsh-plugin-pack>

---

## 社区 / Community

- **版权归属**：`Copyright 2026 鸿枫 (hongmaple)`
- **作者官网（更多产品）**：https://scale-os.hongmaple.top/
- **项目官网**：https://hongmaple0820.github.io/skills/（[能力目录](https://hongmaple0820.github.io/skills/#catalog) · [实用教程](https://hongmaple0820.github.io/skills/#learn) · [路线图](https://hongmaple0820.github.io/skills/#roadmap) · [更新日志](https://hongmaple0820.github.io/skills/#changelog) · [FAQ](https://hongmaple0820.github.io/skills/#faq) · [留言板](https://hongmaple0820.github.io/skills/#guestbook) · [社区](https://hongmaple0820.github.io/skills/#community)）
- **公开知识库**：https://scale-os.hongmaple.top/
- **商业授权邮箱**：`2496155694@qq.com`
- **微信号 / QQ 号**：`mapleCx330` / `2496155694`
- **QQ 技术交流群**：`628043364`（仅限技术交流，商业授权请走邮箱、官网或联系作者微信/QQ）
- **X (Twitter)**：https://x.com/hongmaple0820
- **B 站（Bilibili）**：https://space.bilibili.com/435181713
- **微信公众号**：「鸿枫技术栈」 · 若本项目帮你的工作流提效，欢迎前往仓库点一个 Star。

<p>
  <img src="site/assets/wechat-mp.png" alt="微信公众号：鸿枫技术栈" width="160">
  <img src="site/assets/wxPay.jpg" alt="微信赞赏码（自愿赞助）" width="160">
  <img src="site/assets/zfb.jpg" alt="支付宝赞赏码（自愿赞助）" width="160">
</p>

---

## 贡献者 / Contributors

感谢所有参与共建与反馈的开发者，欢迎通过 Issue / PR 一起完善技能库：

<table>
  <tr>
    <td align="center">
      <a href="https://github.com/hongmaple0820">
        <img src="https://github.com/hongmaple0820.png?size=96" width="64" height="64" alt="鸿枫 (hongmaple)" /><br />
        <sub><b>鸿枫 (hongmaple)</b></sub>
      </a><br />
      <sub>核心作者 / 维护者</sub>
    </td>
  </tr>
</table>

[![All Contributors](https://contrib.rocks/image?repo=hongmaple0820/skills)](https://github.com/hongmaple0820/skills/graphs/contributors)

---

## ⭐ Star History

[![Star History Chart](https://api.star-history.com/svg?repos=hongmaple0820/skills&type=Date)](https://star-history.com/#hongmaple0820/skills&Date)
