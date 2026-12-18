# `@hongmaple0820/maple-skills`

**[English](README.md) · [简体中文](README.zh-CN.md)**

> **作者**：鸿枫 / [hongmaple](https://scale-os.hongmaple.top/) · **上游仓库**：[github.com/hongmaple0820/skills](https://github.com/hongmaple0820/skills)  
> **许可证**：[Maple Skills Community License v2.0](LICENSE)（制品免费含商用 · 源码商用需授权）  
> **作者官网**：https://scale-os.hongmaple.top/ · **项目官网**：https://hongmaple0820.github.io/skills/ · **商业授权**：`2496155694@qq.com`

遵循 `agentskills.io/v1` 的零 npm 依赖工程技能库（共 **10 个核心技能**），打包为 `maple-skills` 跨宿主插件，内置可执行静态安全/运维审计脚本与双层 Eval。完整索引见 [SKILLS_INDEX.md](SKILLS_INDEX.md)。

## 快速上手（npx / 全局 CLI）

```bash
# 1. 一键安装插件到 Antigravity 与 Claude Code
npx @hongmaple0820/maple-skills install --target antigravity --target claude

# 2. 核验可发现性、查看技能列表与运行环境诊断
npx @hongmaple0820/maple-skills discover --json
npx @hongmaple0820/maple-skills list
npx @hongmaple0820/maple-skills doctor --json
```

## 收录技能（10 项）

| Skill ID | 分类 | 定位 | 配套可执行审计脚本 |
| :--- | :--- | :--- | :--- |
| [`maple-dev-playbook`](skills/maple-dev-playbook/SKILL.md) | `engineering` | 跨项目全流程开发、发版防线、双托管部署与合规指南 | `skills/maple-dev-playbook/scripts/workspace-audit.mjs` |
| [`computer-use-and-e2e`](skills/computer-use-and-e2e/SKILL.md) | `testing` | 跨系统电脑控制（UIA/SoM）与 OSWorld 后置状态 E2E 规范 | `skills/computer-use-and-e2e/scripts/e2e-aci-audit.mjs` |
| [`agentic-workflow-and-swarm`](skills/agentic-workflow-and-swarm/SKILL.md) | `workflow` | SWE-agent ACI 检索、三层记忆、编译提示词与反 MAST 多 Agent 治理 | `skills/agentic-workflow-and-swarm/scripts/workflow-contract-audit.mjs` |
| [`fe-design-discipline`](skills/fe-design-discipline/SKILL.md) | `design` | 去 AI 模板味、多端交互（回顶吸底/防连点/骨架屏）与前端安全防爬 | `skills/fe-design-discipline/scripts/fe-design-audit.mjs` |
| [`multi-provider-architect`](skills/multi-provider-architect/SKILL.md) | `architecture` | L1/L2/L3 能力分级、降级链交集诚实原则与跨进程烟测 | `skills/multi-provider-architect/scripts/provider-config-audit.mjs` |
| [`enterprise-backend-architect`](skills/enterprise-backend-architect/SKILL.md) | `backend` | 多语言后端契约、幂等、防注入与 RBAC、分布式锁/事务及开放接口规范 | `skills/enterprise-backend-architect/scripts/backend-enterprise-audit.mjs` |
| [`ops-telemetry-and-hygiene`](skills/ops-telemetry-and-hygiene/SKILL.md) | `operations` | 网站/App 全端统计埋点、TraceID 日志脱敏与生产数据清理备份演练 | `skills/ops-telemetry-and-hygiene/scripts/ops-telemetry-audit.mjs` |
| [`open-source-release-surface`](skills/open-source-release-surface/SKILL.md) | `release` | 开源发布面 R1–R12 标准化升级、CI-First 发版防线与双部署规范 | `skills/open-source-release-surface/scripts/release-surface-audit.mjs` |
| [`promo-video-2k`](skills/promo-video-2k/SKILL.md) | `media` | 2K CDP Q96 录屏、GPU NVENC 编码与双轨 TTS 成片质检 | `skills/promo-video-2k/scripts/promo-qa-check.mjs` |
| [`code-motion-video`](skills/code-motion-video/SKILL.md) | `media` | 沙箱 SVG/Canvas 代码动效、KPI 仪表盘与高清中文矢量信息图 | `evals/triggers.json` |

## 社区 / Community

- **版权归属**：`Copyright 2026 鸿枫 (hongmaple)`
- **作者官网（更多产品）**：https://scale-os.hongmaple.top/
- **项目官网**：https://hongmaple0820.github.io/skills/
- **商业授权邮箱**：`2496155694@qq.com` · **微信 / QQ**：`mapleCx330` / `2496155694` · **QQ 群**：`628043364`（仅限技术交流）
- **X / B 站**：<https://x.com/hongmaple0820> · <https://space.bilibili.com/435181713>
- 如果这套技能包帮你的工程工作流提效不少，欢迎前往 [github.com/hongmaple0820/skills](https://github.com/hongmaple0820/skills) 点一个 Star。
