# Maple Skills & Workflow Monorepo

> **作者**：鸿枫 / [hongmaple](https://scale-os.hongmaple.top/) · **上游仓库**：[github.com/hongmaple0820/skills](https://github.com/hongmaple0820/skills)  
> **许可证**：[Maple Skills Community License v2.0](../LICENSE)（制品免费含商用 · 源码商用需授权）  
> **作者官网**：https://scale-os.hongmaple.top/ · **项目官网**：https://hongmaple0820.github.io/skills/ · **商业授权**：`2496155694@qq.com`

语言：[简体中文](README.zh-CN.md) · [English](README.md) · [根目录说明](../README.md) | 官网：<https://hongmaple0820.github.io/skills/> | [教程](../TUTORIALS.md) · [FAQ](../FAQ.md) · [更新日志](../CHANGELOG.md) · [路线图](../ROADMAP.md)

![Maple Skills 结构示意图](../site/assets/preview-zh.svg)

> *结构示意图 —— 实际 CLI 输出与官网能力目录随环境、语言和深浅主题自适应。*

---

## Monorepo 分层结构

- `packages/agent-skills/` — Part A · 零依赖 AI Agent Skills 插件包（`@hongmaple0820/maple-skills`，11 个核心技能）
- `apps/workflow-platform/` — Part B · Python Skills & Workflow 平台 v2.0（CLI / YAML 引擎 / 渲染器）
- `site/` — 纯净零构建官网（GitHub Pages 与 Cloudflare Pages 直出 + 站内文档阅读器）
- `scripts/` & `.github/workflows/` — 分作用域 CI-First 发版、静态预渲染、Secrets 初始化与双托管部署

---

## Part A · Agent Skills & `maple-skills` 插件（11 个核心技能）

遵循 `agentskills.io/v1` 规范的零依赖工程技能库（`packages/agent-skills/`），打包为 `maple-skills` 插件（`v1.4.0`），支持 **Antigravity** 与 **Claude Code** 等宿主一键部署与可发现性校验。详见 [packages/agent-skills/SKILLS_INDEX.md](../packages/agent-skills/SKILLS_INDEX.md) 与包文档 [packages/agent-skills/README.zh-CN.md](../packages/agent-skills/README.zh-CN.md)。

| Skill ID | 分类 | 定位 | 配套可执行审计脚本 |
| :--- | :--- | :--- | :--- |
| [`maple-dev-playbook`](../packages/agent-skills/skills/maple-dev-playbook/SKILL.md) | `engineering` | 跨项目全流程开发、发版防线、双托管部署与合规指南 | `scripts/workspace-audit.mjs` |
| [`computer-use-and-e2e`](../packages/agent-skills/skills/computer-use-and-e2e/SKILL.md) | `testing` | 跨系统电脑控制（UIA/SoM）与 OSWorld 后置状态 E2E 规范 | `scripts/e2e-aci-audit.mjs` |
| [`agentic-workflow-and-swarm`](../packages/agent-skills/skills/agentic-workflow-and-swarm/SKILL.md) | `workflow` | SWE-agent ACI 检索、三层记忆、编译提示词与反 MAST 多 Agent 治理 | `scripts/workflow-contract-audit.mjs` |
| [`fe-design-discipline`](../packages/agent-skills/skills/fe-design-discipline/SKILL.md) | `design` | 去 AI 模板味、多端交互（启动态三段式/骨架屏/回顶吸底/防连点、双语内容驱动折叠与 i18n 溢出防线）、沉浸式 3D 舞台/纯净模式/全屏小游戏纪律与前端安全防爬 | `scripts/fe-design-audit.mjs` |
| [`multi-provider-architect`](../packages/agent-skills/skills/multi-provider-architect/SKILL.md) | `architecture` | L1/L2/L3 能力分级、降级链交集诚实原则与跨进程烟测 | `scripts/provider-config-audit.mjs` |
| [`enterprise-backend-architect`](../packages/agent-skills/skills/enterprise-backend-architect/SKILL.md) | `backend` | 多语言后端契约、幂等、防注入与 RBAC、分布式锁/事务及开放接口规范 | `scripts/backend-enterprise-audit.mjs` |
| [`ops-telemetry-and-hygiene`](../packages/agent-skills/skills/ops-telemetry-and-hygiene/SKILL.md) | `operations` | 网站/App 全端统计埋点、第一方 Worker 与零后端单文件页真实计数、TraceID 日志脱敏与生产清理备份演练 | `scripts/ops-telemetry-audit.mjs` |
| [`open-source-release-surface`](../packages/agent-skills/skills/open-source-release-surface/SKILL.md) | `release` | 开源发布面 R1–R13 标准化升级、CI-First 发版防线与双部署规范 | `scripts/release-surface-audit.mjs` |
| [`promo-video-2k`](../packages/agent-skills/skills/promo-video-2k/SKILL.md) | `media` | 2K CDP Q96 录屏、GPU NVENC 编码、双轨 TTS 成片质检，以及无 GPU 的真实截图 + 确定性 HTML 时间轴竖横双版流水线 | `scripts/promo-qa-check.mjs` |
| [`code-motion-video`](../packages/agent-skills/skills/code-motion-video/SKILL.md) | `media` | 沙箱 SVG/Canvas 代码动效、KPI 仪表盘与高清中文矢量信息图 | `evals/triggers.json` |
| [`enterprise-charter-bootstrap`](../packages/agent-skills/skills/enterprise-charter-bootstrap/SKILL.md) | `governance` | 企业级仓库宪章（AGENTS.md）、动态画像、棘轮基线与四态 ADR 一键初始化 | `scripts/charter-bootstrap-audit.mjs` |

### 安装、CI-First 发版与双托管部署（Node >= 18）

```bash
npx @hongmaple0820/maple-skills install --target antigravity --target claude
npx @hongmaple0820/maple-skills doctor --json
node packages/agent-skills/scripts/build-package-docs.mjs --check
node scripts/build-site-docs.mjs --check
node packages/agent-skills/scripts/skills-health.mjs
node packages/agent-skills/scripts/skills-health.mjs --negative-test
node --test --test-reporter=spec scripts/release.test.mjs scripts/setup-secrets.test.mjs scripts/site-contract.test.mjs
node scripts/release.mjs --dry-run --skip-tests
node scripts/deploy-site.mjs --target both --project maple-skills --domain skills.hongmaple.top --dry-run
node scripts/setup-secrets.mjs --dry-run
```

---

## Part B · Python Workflow Platform v2.0（`apps/workflow-platform/`）

基于 Pydantic v2 与 YAML 工作流引擎的个人技能与日报渲染平台。详见 [apps/workflow-platform/README.md](../apps/workflow-platform/README.md)。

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
- 📌 **两种情形都适用（署名义务）**：保留 `LICENSE`、`Copyright 2026 鸿枫 (hongmaple)` 与上游链接。完整条款见 [LICENSE](../LICENSE)。

---

## 进阶商业版：Maple Skills Pro（闭源，独立可选）

开源版 **Maple Skills** 持续免费、完整、可用（11 项核心工程技能 + 零依赖审计）。如需面向商业产品与独立交付的全生命周期套件，可了解闭源商业版 **Maple Skills Pro v2.0**（18 项技能 · 15 套可执行审计引擎 · 24 宿主矩阵 · Markdown 交付报告导出 · Ed25519 离线授权），覆盖九阶段闭环、功能歧义审计、多形态/小程序/游戏矩阵、前端工艺去 AI 味与去技术泄露、品牌灵魂与架构 ADR、部署与内网穿透安全、零 Cookie 统计与 Hub 降级、反脆 E2E 门禁、声明合规与 OPC/FDE 体系。Pro 版**不内置、不自动引入开源工作流**。咨询：[作者官网](https://scale-os.hongmaple.top/) · `2496155694@qq.com` · 微信 `mapleCx330`。

---

## 📚 知识库（公开）与 🧩 更多产品

- **公开知识库**：<https://scale-os.hongmaple.top/> · 教程与问答：[TUTORIALS.md](../TUTORIALS.md) · [FAQ.md](../FAQ.md)
- **更多产品**：[SCALE Engine](https://github.com/hongmaple0820/scale-engine) · [Memloom](https://github.com/hongmaple0820/memloom) · [Magpie Plugin Pack](https://github.com/hongmaple0820/magpie-plugin-pack) · [DSH Plugin Pack](https://github.com/hongmaple0820/dsh-plugin-pack)

---

## 社区 / Community

- **版权归属**：`Copyright 2026 鸿枫 (hongmaple)`
- **作者官网（更多产品）**：https://scale-os.hongmaple.top/
- **项目官网**：https://hongmaple0820.github.io/skills/（[能力目录](https://hongmaple0820.github.io/skills/#catalog) · [实用教程](https://hongmaple0820.github.io/skills/#learn) · [路线图](https://hongmaple0820.github.io/skills/#roadmap) · [更新日志](https://hongmaple0820.github.io/skills/#changelog) · [FAQ](https://hongmaple0820.github.io/skills/#faq) · [留言板](https://hongmaple0820.github.io/skills/#guestbook) · [社区](https://hongmaple0820.github.io/skills/#community)）
- **公开知识库**：https://scale-os.hongmaple.top/
- **商业授权邮箱**：`2496155694@qq.com`
- **微信 / QQ**：`mapleCx330` / `2496155694`
- **QQ 技术交流群**：`628043364`（仅限技术交流，商业授权请走邮箱、官网或联系作者微信/QQ）
- **X (Twitter)**：https://x.com/hongmaple0820
- **B 站（Bilibili）**：https://space.bilibili.com/435181713
- **微信公众号**：「鸿枫技术栈」

<p>
  <img src="../site/assets/wechat-mp.png" alt="微信公众号：鸿枫技术栈" width="160">
  <img src="../site/assets/wxPay.jpg" alt="微信赞赏码（自愿赞助）" width="160">
  <img src="../site/assets/zfb.jpg" alt="支付宝赞赏码（自愿赞助）" width="160">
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
