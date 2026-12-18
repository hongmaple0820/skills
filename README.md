# Maple Skills & Workflow Monorepo

> **作者**：鸿枫 / [hongmaple](https://scale-os.hongmaple.top/) · **上游仓库**：[github.com/hongmaple0820/skills](https://github.com/hongmaple0820/skills)  
> **许可证**：[Maple Skills Community License v2.0](LICENSE)（制品免费含商用 · 源码商用需授权）  
> **作者官网**：https://scale-os.hongmaple.top/ · **项目官网**：https://hongmaple0820.github.io/skills/ · **商业授权**：`2496155694@qq.com`

语言：[简体中文](README.md) · [English](.github/README.md) · [中文镜像](.github/README.zh-CN.md) | 官网：<https://hongmaple0820.github.io/skills/> | [更新日志](CHANGELOG.md) · [路线图](ROADMAP.md)

---

## Monorepo 目录结构（方案 C · 职责物理隔离）

```text
.
├── packages/agent-skills/     # Part A · AI Agent Skills 插件包（10 个核心技能，零依赖 Node >= 18）
├── apps/workflow-platform/    # Part B · Python Skills & Workflow 平台 v2.0（CLI/YAML 引擎/渲染/控制台）
├── site/                      # 纯净零构建工程手册官网（GitHub Pages & Cloudflare Pages 直出）
├── scripts/                   # 跨仓发版防线（release.mjs）、Secrets 初始化与双托管站点部署
└── .github/workflows/         # 分作用域 CI、双托管站点发布与 Tag Release 流水线
```

---

## Part A · Agent Skills & `maple-skills` 插件（10 个核心技能）

遵循 `agentskills.io/v1` 规范的零依赖工程技能库（`packages/agent-skills/`），打包为 `maple-skills` 插件（`v1.2.0`），支持 **Antigravity** 与 **Claude Code** 一键部署与可发现性校验。完整明细见 [packages/agent-skills/SKILLS_INDEX.md](packages/agent-skills/SKILLS_INDEX.md)。

| Skill ID | 分类 | 定位 | 配套可执行审计脚本 |
| :--- | :--- | :--- | :--- |
| [`maple-dev-playbook`](packages/agent-skills/skills/maple-dev-playbook/SKILL.md) | `engineering` | 跨项目全流程开发、发版防线、双托管部署与合规指南 | `scripts/workspace-audit.mjs` |
| [`computer-use-and-e2e`](packages/agent-skills/skills/computer-use-and-e2e/SKILL.md) | `testing` | 跨系统电脑控制（UIA/SoM）与 OSWorld 后置状态 E2E 规范 | `scripts/e2e-aci-audit.mjs` |
| [`agentic-workflow-and-swarm`](packages/agent-skills/skills/agentic-workflow-and-swarm/SKILL.md) | `workflow` | SWE-agent ACI 检索、三层记忆、编译提示词与反 MAST 多 Agent 治理 | `scripts/workflow-contract-audit.mjs` |
| [`fe-design-discipline`](packages/agent-skills/skills/fe-design-discipline/SKILL.md) | `design` | 去 AI 模板味、多端交互（回顶吸底/防连点/骨架屏）与前端安全防爬 | `scripts/fe-design-audit.mjs` |
| [`multi-provider-architect`](packages/agent-skills/skills/multi-provider-architect/SKILL.md) | `architecture` | L1/L2/L3 能力分级、降级链交集诚实原则与跨进程烟测 | `scripts/provider-config-audit.mjs` |
| [`enterprise-backend-architect`](packages/agent-skills/skills/enterprise-backend-architect/SKILL.md) | `backend` | 多语言后端契约、幂等、防注入与 RBAC、分布式锁/事务及开放接口规范 | `scripts/backend-enterprise-audit.mjs` |
| [`ops-telemetry-and-hygiene`](packages/agent-skills/skills/ops-telemetry-and-hygiene/SKILL.md) | `operations` | 网站/App 全端统计埋点、TraceID 日志脱敏与生产数据清理备份演练 | `scripts/ops-telemetry-audit.mjs` |
| [`open-source-release-surface`](packages/agent-skills/skills/open-source-release-surface/SKILL.md) | `release` | 开源发布面 R1–R12 标准化升级、CI-First 发版防线与双部署规范 | `scripts/release-surface-audit.mjs` |
| [`promo-video-2k`](packages/agent-skills/skills/promo-video-2k/SKILL.md) | `media` | 2K CDP Q96 录屏、GPU NVENC 编码与双轨 TTS 成片质检 | `scripts/promo-qa-check.mjs` |
| [`code-motion-video`](packages/agent-skills/skills/code-motion-video/SKILL.md) | `media` | 沙箱 SVG/Canvas 代码动效、KPI 仪表盘与高清中文矢量信息图 | `evals/triggers.json` |

### 安装、门禁、发版与双托管部署（Node >= 18）

```bash
# 0. 通过 npm 直接使用（无需克隆仓库）
npx @hongmaple0820/maple-skills install --target antigravity --target claude
npx @hongmaple0820/maple-skills discover --json
npx @hongmaple0820/maple-skills doctor --json

# 1. 本地仓打包并安装插件到 Antigravity 与 Claude Code
node packages/agent-skills/scripts/install-plugin.mjs --target antigravity --target claude
node packages/agent-skills/scripts/curate-global-skills.mjs --apply --preset all
node packages/agent-skills/scripts/skills-discover.mjs --json

# 2. 运行全量健康门禁、负向自测、发布面审计与前端审计
node packages/agent-skills/scripts/skills-health.mjs
node packages/agent-skills/scripts/skills-health.mjs --negative-test
node packages/agent-skills/skills/open-source-release-surface/scripts/release-surface-audit.mjs --root .
node packages/agent-skills/skills/fe-design-discipline/scripts/fe-design-audit.mjs --root .

# 3. CI-First 发版与单元测试（支持 --scope all|agent-skills|workflow-platform）
node --test --test-reporter=spec scripts/release.test.mjs scripts/setup-secrets.test.mjs
node scripts/release.mjs --dry-run --skip-tests

# 4. Cloudflare Secrets 一键初始化与双托管站点发布（site/）
node scripts/setup-secrets.mjs --dry-run
node scripts/deploy-site.mjs --target both --project maple-skills --domain skills.hongmaple.top --dry-run
```

> Windows 一键入口：`release.ps1`、`deploy-site.ps1`、`scripts/setup-secrets.cmd`、`scripts/release-both.cmd`。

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

## 开源协议（双轨模型）

- ✅ **免费——使用制品，无需任何授权**：使用已发布的插件包、Skills 产物与官网文档站点（含企业内部与商业项目）完全免费。
- 💼 **付费——使用源码进行商业活动**：商业再分发、白标托管或售卖基于源码改造的衍生平台须获得书面授权。
- 📌 **两种情形都适用（署名义务）**：保留 `LICENSE`、`Copyright 2026 鸿枫 (hongmaple)` 与上游链接。完整条款见 [LICENSE](LICENSE)。

---

## 社区 / Community

- **版权归属**：`Copyright 2026 鸿枫 (hongmaple)`
- **作者官网（更多产品）**：https://scale-os.hongmaple.top/
- **项目官网**：https://hongmaple0820.github.io/skills/（[能力目录](https://hongmaple0820.github.io/skills/#catalog) · [路线图](https://hongmaple0820.github.io/skills/#roadmap) · [更新日志](https://hongmaple0820.github.io/skills/#changelog) · [常见问题](https://hongmaple0820.github.io/skills/#faq)）
- **📚 公开知识库与 🧩 更多产品**：见作者官网 <https://scale-os.hongmaple.top/>
- **商业授权邮箱**：`2496155694@qq.com`
- **微信号 / QQ 号**：`mapleCx330` / `2496155694`
- **QQ 技术交流群**：`628043364`（仅限技术交流，商业授权请走邮箱、官网或联系作者微信/QQ）
- **X (Twitter)**：https://x.com/hongmaple0820
- **B 站（Bilibili）**：https://space.bilibili.com/435181713
- **微信公众号**：「鸿枫技术栈」

<img src="site/assets/wechat-mp.png" alt="微信公众号：鸿枫技术栈" width="180">

---

## ⭐ Star History

[![Star History Chart](https://api.star-history.com/svg?repos=hongmaple0820/skills&type=Date)](https://star-history.com/#hongmaple0820/skills&Date)
