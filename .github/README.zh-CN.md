# Maple Skills & Skills Platform

> **作者**：鸿枫 / [hongmaple](https://scale-os.hongmaple.top/) · **上游仓库**：[github.com/hongmaple0820/skills](https://github.com/hongmaple0820/skills)  
> **许可证**：[Maple Skills Community License v2.0](../LICENSE)（制品免费含商用 · 源码商用需授权）  
> **作者官网**：https://scale-os.hongmaple.top/ · **项目官网**：https://hongmaple0820.github.io/skills/ · **商业授权**：`2496155694@qq.com`

语言：[简体中文](README.zh-CN.md) · [English](README.md) · [根目录说明](../README.md) | 官网：<https://hongmaple0820.github.io/skills/> | [更新日志](../CHANGELOG.md) · [路线图](../ROADMAP.md)

---

## Part A · Agent Skills & `maple-skills` 插件（9 个核心技能）

遵循 `agentskills.io/v1` 规范的零依赖工程技能库，打包为 `maple-skills` 插件（`v1.2.0`），支持 **Antigravity** 与 **Claude Code** 等宿主一键部署与可发现性校验。详见 [SKILLS_INDEX.md](../SKILLS_INDEX.md)。

| Skill ID | 分类 | 定位 | 配套可执行审计脚本 |
| :--- | :--- | :--- | :--- |
| [`maple-dev-playbook`](../skills/maple-dev-playbook/SKILL.md) | `engineering` | 跨项目全流程开发、发版防线、双托管部署与合规指南 | `skills/maple-dev-playbook/scripts/workspace-audit.mjs` |
| [`computer-use-and-e2e`](../skills/computer-use-and-e2e/SKILL.md) | `testing` | 跨系统电脑控制（UIA/SoM）与 OSWorld 后置状态 E2E 规范 | `skills/computer-use-and-e2e/scripts/e2e-aci-audit.mjs` |
| [`agentic-workflow-and-swarm`](../skills/agentic-workflow-and-swarm/SKILL.md) | `workflow` | SWE-agent ACI 检索、三层记忆、编译提示词与反 MAST 多 Agent 治理 | `skills/agentic-workflow-and-swarm/scripts/workflow-contract-audit.mjs` |
| [`fe-design-discipline`](../skills/fe-design-discipline/SKILL.md) | `design` | 去 AI 模板味、多端交互（回顶吸底/防连点/骨架屏）与前端安全防爬 | `skills/fe-design-discipline/scripts/fe-design-audit.mjs` |
| [`multi-provider-architect`](../skills/multi-provider-architect/SKILL.md) | `architecture` | L1/L2/L3 能力分级、降级链交集诚实原则与跨进程烟测 | `skills/multi-provider-architect/scripts/provider-config-audit.mjs` |
| [`enterprise-backend-architect`](../skills/enterprise-backend-architect/SKILL.md) | `backend` | 多语言后端契约、幂等、防注入与 RBAC、分布式锁/事务及开放接口规范 | `skills/enterprise-backend-architect/scripts/backend-enterprise-audit.mjs` |
| [`ops-telemetry-and-hygiene`](../skills/ops-telemetry-and-hygiene/SKILL.md) | `operations` | 网站/App 全端统计埋点、TraceID 日志脱敏与生产数据清理备份演练 | `skills/ops-telemetry-and-hygiene/scripts/ops-telemetry-audit.mjs` |
| [`open-source-release-surface`](../skills/open-source-release-surface/SKILL.md) | `release` | 开源发布面 R1–R12 标准化升级、CI-First 发版防线与双部署规范 | `skills/open-source-release-surface/scripts/release-surface-audit.mjs` |
| [`promo-video-2k`](../skills/promo-video-2k/SKILL.md) | `media` | 2K CDP Q96 录屏、GPU NVENC 编码与双轨 TTS 成片质检 | `skills/promo-video-2k/scripts/promo-qa-check.mjs` |

### 安装、CI-First 发版与双托管部署（Node >= 18）

```bash
node scripts/install-plugin.mjs --target antigravity --target claude
node scripts/skills-health.mjs
node scripts/skills-health.mjs --negative-test
node --test --test-reporter=spec scripts/release.test.mjs
node scripts/release.mjs --dry-run --skip-tests
node scripts/deploy-site.mjs --target both --project maple-skills --domain skills.hongmaple.top --dry-run
node scripts/setup-secrets.mjs --dry-run
node --test --test-reporter=spec scripts/setup-secrets.test.mjs
```

---

## Part B · Python Skills Platform v2.0

基于 Pydantic v2 与 YAML 工作流引擎的个人技能与日报渲染平台：

```bash
pip install -r requirements.txt
python -m src.cli.main --help
python -m pytest tests -q
```

---

## 社区 / Community

- **版权归属**：`Copyright 2026 鸿枫 (hongmaple)`
- **作者官网（更多产品）**：https://scale-os.hongmaple.top/
- **项目官网**：https://hongmaple0820.github.io/skills/（[能力目录](https://hongmaple0820.github.io/skills/#catalog) · [路线图](https://hongmaple0820.github.io/skills/#roadmap) · [更新日志](https://hongmaple0820.github.io/skills/#changelog) · [常见问题](https://hongmaple0820.github.io/skills/#faq)）
- **商业授权邮箱**：`2496155694@qq.com`
- **微信 / QQ**：`mapleCx330` / `2496155694`
- **QQ 技术交流群**：`628043364`（仅限技术交流，商业授权请走邮箱、官网或联系作者微信/QQ）
- **X (Twitter)**：https://x.com/hongmaple0820
- **B 站（Bilibili）**：https://space.bilibili.com/435181713
- **微信公众号**：「鸿枫技术栈」

<img src="../docs/assets/wechat-mp.png" alt="微信公众号：鸿枫技术栈" width="180">

---

## ⭐ Star History

[![Star History Chart](https://api.star-history.com/svg?repos=hongmaple0820/skills&type=Date)](https://star-history.com/#hongmaple0820/skills&Date)
