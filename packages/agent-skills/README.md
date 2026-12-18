# `@hongmaple0820/maple-skills`

**[English](README.md) · [简体中文](README.zh-CN.md)**

> **Author:** 鸿枫 / [hongmaple](https://scale-os.hongmaple.top/) · **Upstream:** [github.com/hongmaple0820/skills](https://github.com/hongmaple0820/skills)  
> **License:** [Maple Skills Community License v2.0](LICENSE) (published artifacts free including commercial use; commercial source redistribution requires authorization)  
> **Author Website:** https://scale-os.hongmaple.top/ · **Project Website:** https://hongmaple0820.github.io/skills/ · **Commercial Licensing:** `2496155694@qq.com`

Zero-dependency `agentskills.io/v1` engineering skill suite (10 curated skills) packaged for **Antigravity** and **Claude Code** with executable static audits, two-layer evals, and CLI diagnostics. See [SKILLS_INDEX.md](SKILLS_INDEX.md).

## Quick Start (npx / Global CLI)

```bash
# 1. Install plugin into Antigravity & Claude Code
npx @hongmaple0820/maple-skills install --target antigravity --target claude

# 2. Verify host discovery & inspect catalog / runtime environment
npx @hongmaple0820/maple-skills discover --json
npx @hongmaple0820/maple-skills list
npx @hongmaple0820/maple-skills doctor --json
```

## Included Skills (10)

| Skill ID | Category | Focus | Audit Script |
| :--- | :--- | :--- | :--- |
| [`maple-dev-playbook`](skills/maple-dev-playbook/SKILL.md) | `engineering` | Cross-project delivery, CI-first release guards & dual-host deploy | `skills/maple-dev-playbook/scripts/workspace-audit.mjs` |
| [`computer-use-and-e2e`](skills/computer-use-and-e2e/SKILL.md) | `testing` | Cross-OS UIA/SoM computer use & OSWorld post-state E2E checks | `skills/computer-use-and-e2e/scripts/e2e-aci-audit.mjs` |
| [`agentic-workflow-and-swarm`](skills/agentic-workflow-and-swarm/SKILL.md) | `workflow` | SWE-agent ACI search, 3-tier memory & Anti-MAST swarm contracts | `skills/agentic-workflow-and-swarm/scripts/workflow-contract-audit.mjs` |
| [`fe-design-discipline`](skills/fe-design-discipline/SKILL.md) | `design` | Anti-template UI, multi-OS UX, double-submit/scroll locks & anti-scrape security | `skills/fe-design-discipline/scripts/fe-design-audit.mjs` |
| [`multi-provider-architect`](skills/multi-provider-architect/SKILL.md) | `architecture` | L1/L2/L3 capability tiers, honest fallback intersections & rehearsal gates | `skills/multi-provider-architect/scripts/provider-config-audit.mjs` |
| [`enterprise-backend-architect`](skills/enterprise-backend-architect/SKILL.md) | `backend` | Multi-lang APIs, idempotency, SQLi/RBAC, Redis locks, Outbox/Saga & Open API HMAC | `skills/enterprise-backend-architect/scripts/backend-enterprise-audit.mjs` |
| [`ops-telemetry-and-hygiene`](skills/ops-telemetry-and-hygiene/SKILL.md) | `operations` | Web/app analytics, JSON TraceID logs, RED/USE alerts & retention cleanup | `skills/ops-telemetry-and-hygiene/scripts/ops-telemetry-audit.mjs` |
| [`open-source-release-surface`](skills/open-source-release-surface/SKILL.md) | `release` | Open-source R1–R12 compliance, CI-first release & dual-host website audit | `skills/open-source-release-surface/scripts/release-surface-audit.mjs` |
| [`promo-video-2k`](skills/promo-video-2k/SKILL.md) | `media` | 2K QHD CDP capture, GPU NVENC encoding & dual-track TTS QA | `skills/promo-video-2k/scripts/promo-qa-check.mjs` |
| [`code-motion-video`](skills/code-motion-video/SKILL.md) | `media` | Sandboxed SVG/Canvas motion graphics & high-DPI Chinese infographics | `evals/triggers.json` |

## Community

- **Copyright:** `Copyright 2026 鸿枫 (hongmaple)`
- **Author Website (More Products):** https://scale-os.hongmaple.top/
- **Project Website:** https://hongmaple0820.github.io/skills/
- **Commercial Licensing:** `2496155694@qq.com` · **WeChat / QQ:** `mapleCx330` / `2496155694` · **QQ Group:** `628043364` (tech discussion only)
- **X / Bilibili:** <https://x.com/hongmaple0820> · <https://space.bilibili.com/435181713>
- If this package helps your engineering workflow, a Star on [github.com/hongmaple0820/skills](https://github.com/hongmaple0820/skills) is appreciated.
