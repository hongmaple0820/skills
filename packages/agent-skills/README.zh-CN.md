# `@hongmaple0820/maple-skills`

**[English](README.md) · [简体中文](README.zh-CN.md)**

[![GitHub Stars](https://img.shields.io/github/stars/hongmaple0820/skills?style=social)](https://github.com/hongmaple0820/skills/stargazers)
[![version](https://img.shields.io/badge/version-1.4.0-d97706.svg)](#)
[![license](https://img.shields.io/badge/license-Community%20v2.0-10b981.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-339933.svg)](https://nodejs.org/)
[![i18n](https://img.shields.io/badge/i18n-English%20%7C%20%E4%B8%AD%E6%96%87-0ea5e9.svg)](#国际化)

> **⭐ 如果这套技能库帮你省了时间，欢迎点个 Star** —— [在 GitHub 一键 Star](https://github.com/hongmaple0820/skills/stargazers)，让更多开发者发现它，也告诉我们哪些能力值得继续打磨。免费，且不解锁任何功能。

> **作者**：鸿枫 / [hongmaple](https://scale-os.hongmaple.top/) · **上游仓库**：[github.com/hongmaple0820/skills](https://github.com/hongmaple0820/skills)  
> **许可证**：[Maple Skills Community License v2.0](LICENSE)（制品免费含商用 · 源码商用需授权）  
> **作者官网**：https://scale-os.hongmaple.top/ · **项目官网**：https://hongmaple0820.github.io/skills/ · **商业授权**：`2496155694@qq.com`

![Maple Skills 结构示意图](assets/preview-zh.svg)

> *结构示意图 —— 实际 CLI 输出与官网能力目录随本地工作区、语言和深浅主题自适应。*

## 插件阐述

`@hongmaple0820/maple-skills`（当前 `v1.4.0`，要求 Node `>=18`，**零 npm 运行时依赖**）是遵循 `agentskills.io/v1` 的双宿主工程技能与自动化静态门禁套件。共收录 **11 个核心 Skill**，每个 Skill 均由轻量 `SKILL.md` 规则入口、`references/` 领域手册、零依赖可执行静态审计脚本及双层 Eval 组成。

## 收录技能与静态审计（11 项）

| Skill ID | 版本 | 分类 | 随包资产 | 配套审计 / Eval 脚本 |
| :--- | :--- | :--- | :--- | :--- |
| [`maple-dev-playbook`](skills/maple-dev-playbook/SKILL.md) | `v2.8.0` | `engineering` | refs:7 / scripts:2 | `skills/maple-dev-playbook/scripts/desktop-prepack-gate.mjs` |
| [`promo-video-2k`](skills/promo-video-2k/SKILL.md) | `v1.2.0` | `media` | refs:4 / scripts:1 | `skills/promo-video-2k/scripts/promo-qa-check.mjs` |
| [`code-motion-video`](skills/code-motion-video/SKILL.md) | `v1.0.0` | `media` | refs:0 / scripts:0 | `skills/code-motion-video/evals/triggers.json` |
| [`open-source-release-surface`](skills/open-source-release-surface/SKILL.md) | `v1.6.0` | `release` | refs:5 / scripts:1 | `skills/open-source-release-surface/scripts/release-surface-audit.mjs` |
| [`multi-provider-architect`](skills/multi-provider-architect/SKILL.md) | `v1.1.0` | `architecture` | refs:3 / scripts:1 | `skills/multi-provider-architect/scripts/provider-config-audit.mjs` |
| [`fe-design-discipline`](skills/fe-design-discipline/SKILL.md) | `v2.8.0` | `design` | refs:7 / scripts:1 | `skills/fe-design-discipline/scripts/fe-design-audit.mjs` |
| [`computer-use-and-e2e`](skills/computer-use-and-e2e/SKILL.md) | `v1.2.0` | `testing` | refs:3 / scripts:1 | `skills/computer-use-and-e2e/scripts/e2e-aci-audit.mjs` |
| [`agentic-workflow-and-swarm`](skills/agentic-workflow-and-swarm/SKILL.md) | `v1.1.0` | `workflow` | refs:3 / scripts:1 | `skills/agentic-workflow-and-swarm/scripts/workflow-contract-audit.mjs` |
| [`enterprise-backend-architect`](skills/enterprise-backend-architect/SKILL.md) | `v1.0.0` | `backend` | refs:4 / scripts:1 | `skills/enterprise-backend-architect/scripts/backend-enterprise-audit.mjs` |
| [`ops-telemetry-and-hygiene`](skills/ops-telemetry-and-hygiene/SKILL.md) | `v1.3.0` | `operations` | refs:5 / scripts:1 | `skills/ops-telemetry-and-hygiene/scripts/ops-telemetry-audit.mjs` |
| [`enterprise-charter-bootstrap`](skills/enterprise-charter-bootstrap/SKILL.md) | `v1.0.0` | `governance` | refs:1 / scripts:1 | `skills/enterprise-charter-bootstrap/scripts/charter-bootstrap-audit.mjs` |

## 快速上手

1. 一键安装插件到 Antigravity 与 Claude Code（或在交互式终端直接运行无参数 `npx @hongmaple0820/maple-skills` 进入菜单）：

```bash
npx @hongmaple0820/maple-skills install --target antigravity --target claude
npx @hongmaple0820/maple-skills update --check-only --json
npx @hongmaple0820/maple-skills uninstall --dry-run
```

2. 核验双宿主可发现性与本地运行时诊断：

```bash
npx @hongmaple0820/maple-skills discover --json
npx @hongmaple0820/maple-skills list
npx @hongmaple0820/maple-skills doctor --json
```

3. 直接执行全量技能健康门禁与负向自测：

```bash
npx @hongmaple0820/maple-skills health
```

自然语言触发示例：
- *「按 R1–R13 检查这个开源仓库的 README、官网统计、双托管部署和 CI-First 发版防线。」*
- *「用企业级后端和全端运维技能审计当前服务的接口幂等、防注入、分布式锁和日志清理。」*

## 安装方式

- **`npx` 一键双端安装（推荐）**：`npx @hongmaple0820/maple-skills install --target antigravity --target claude`
- **通用 `~/.agents/skills` 目录**：`npx @hongmaple0820/maple-skills install --target agents`
- **全局 CLI 安装**：`npm install -g @hongmaple0820/maple-skills` 后执行 `maple-skills install`
- **本地克隆仓库安装**：`node scripts/install-plugin.mjs --target antigravity --target claude`

## 配置与数据

| 项目 | 位置 / 用途 | 说明 |
| :--- | :--- | :--- |
| 清单单一源 | `skills-catalog.json` | 维护全部 11 项 Skill 元数据与启用状态 |
| Antigravity 插件目录 | `~/.gemini/config/plugins/maple-skills` | 同步 `plugin.json`、`skills/`、双语 README 与 `assets/` |
| Claude Code 技能目录 | `~/.claude/skills/<skill-id>` | 为每个启用技能同步独立目录 |
| 共享目录 | `~/.agents/skills/<skill-id>` | 传入 `--target agents` 时同步 |
| 密钥与网络 | **无需任何密钥** | 全部静态审计与 Eval 均 100% 本地离线执行，不上报业务源码 |

## 自检与排查

- **环境体检与 ABI 校验**：`npx @hongmaple0820/maple-skills doctor --json`（对比 `engines.node` 最低版本、当前 ABI `process.versions.modules` 与宿主目录状态）。
- **只读演练（不写盘）**：`npx @hongmaple0820/maple-skills install --check --json`。
- **跨宿主重复副本治理**：`npx @hongmaple0820/maple-skills curate --apply --preset all`。
- **健康与负向验证**：`node scripts/skills-health.mjs` 与 `node scripts/skills-health.mjs --negative-test`。

## 国际化

- 提供完整的 `README.md`（英文）与 `README.zh-CN.md`（简体中文）互链。
- 全部 Skill 触发词与双宿主官网支持中英双语切换（遵循 `NO_COLOR=1`、`TERM=dumb` 与非 TTY `--json` 纯净输出契约）。

## ⭐ Star

**如果这套技能库帮你省了时间，欢迎点个 Star** —— [在 GitHub 一键 Star](https://github.com/hongmaple0820/skills/stargazers)。每个 Star 都会让更多开发者发现它，也是我们继续打磨能力的最直接信号。Star 免费，且不解锁任何功能。

为什么值得点一个 Star：

- **11 个工程级 Skill，零运行时依赖** —— 每个都配规则入口、领域手册、可执行的零依赖静态审计脚本与双层 Eval，100% 本地离线运行。
- **双宿主原生支持** —— 一条 `npx` 命令接入 Antigravity 与 Claude Code（以及通用 `~/.agents/skills`），自带 `doctor`、`update`、`uninstall` 与纯净 JSON 输出。
- **持续维护** —— 新技能、审计规则与修复持续合入，路线图与更新日志公开可查。

点完 Star 后，还有三件小事可以顺手做：

1. **认领一件事做** —— 筛选 [`good first issue` 开放 Issue](https://github.com/hongmaple0820/skills/issues?q=is%3Aissue+label%3A%22good+first+issue%22)，或 [新开 Issue](https://github.com/hongmaple0820/skills/issues/new) 提你想要的技能 / 审计规则；真实使用场景决定下一个版本。
2. **跟进新版本** —— 在仓库选择 **Watch → Custom → Releases only**，或收藏 [更新日志](https://github.com/hongmaple0820/skills/blob/main/CHANGELOG.md)，新版本第一时间可见。
3. **把帮助传下去** —— 把 [在线文档](https://hongmaple0820.github.io/skills/) 转给同事或群聊；[社区章节](https://hongmaple0820.github.io/skills/#community) 列出了作者渠道与自愿赞助方式 —— 完全可选，且不影响许可证。

> 感谢使用 `@hongmaple0820/maple-skills` —— 每一个 Star、Issue 与想法都算数。

## 进阶商业版 · Maple Skills Pro（闭源，独立可选）

本开源包保持完整、免费、不阉割核心功能。如需覆盖全生命周期交付的闭源商业版 **Maple Skills Pro v2.0**（18 项高阶技能 · 15 套可执行审计引擎 · 24 宿主矩阵 · Markdown 交付报告导出 · Ed25519 离线授权），涵盖九阶段闭环、功能歧义、小程序/游戏多平台适配、前端工艺去 AI 味、品牌灵魂与架构 ADR、部署与内网穿透安全、真实统计与 Hub、反脆 E2E 门禁、声明合规与 OPC/FDE 经营交付，详见 [作者官网](https://scale-os.hongmaple.top/) 或联系 `2496155694@qq.com`（微信 `mapleCx330`）。Pro 版不会内置或自动引入到开源工作流。

## 社区

- **版权归属**：`Copyright 2026 鸿枫 (hongmaple)`
- **双轨授权摘要**：直接使用已发布插件包与技能产物（含商业项目内部使用）免费；源码商业再分发或白标托管须提前联系 `2496155694@qq.com` 取得书面授权。完整条款见 [LICENSE](LICENSE)。
- **作者官网（公开知识库 & 更多产品）**：https://scale-os.hongmaple.top/
- **项目官网**：https://hongmaple0820.github.io/skills/（[能力目录](https://hongmaple0820.github.io/skills/#catalog) · [教程](https://hongmaple0820.github.io/skills/#learn) · [路线图](https://hongmaple0820.github.io/skills/#roadmap) · [更新日志](https://hongmaple0820.github.io/skills/#changelog) · [FAQ](https://hongmaple0820.github.io/skills/#faq) · [留言板](https://hongmaple0820.github.io/skills/#guestbook) · [社区](https://hongmaple0820.github.io/skills/#community)）
- **商业授权邮箱**：`2496155694@qq.com` · **微信号 / QQ 号**：`mapleCx330` / `2496155694` · **QQ 技术交流群**：`628043364`（仅限技术交流）
- **X (Twitter)**：https://x.com/hongmaple0820 · **B 站**：https://space.bilibili.com/435181713
- **微信公众号**：「鸿枫技术栈」

<img src="assets/wechat-mp.png" alt="微信公众号：鸿枫技术栈" width="180">

如果这套工程技能库帮你节省了排查与上线时间，欢迎到 [github.com/hongmaple0820/skills](https://github.com/hongmaple0820/skills) 点一个 Star。
