# `@hongmaple0820/maple-skills`

**[English](README.md) · [简体中文](README.zh-CN.md)**

[![GitHub Stars](https://img.shields.io/github/stars/hongmaple0820/skills?style=social)](https://github.com/hongmaple0820/skills/stargazers)
[![version](https://img.shields.io/badge/version-1.4.0-d97706.svg)](#)
[![license](https://img.shields.io/badge/license-Community%20v2.0-10b981.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-339933.svg)](https://nodejs.org/)
[![i18n](https://img.shields.io/badge/i18n-English%20%7C%20%E4%B8%AD%E6%96%87-0ea5e9.svg)](#internationalization)

> **⭐ Star this project if it saves you time** — [one click on GitHub](https://github.com/hongmaple0820/skills/stargazers) helps more developers discover these skills and shows us what to keep building. Free, and nothing is locked behind it.

> **Author:** 鸿枫 / [hongmaple](https://scale-os.hongmaple.top/) · **Upstream:** [github.com/hongmaple0820/skills](https://github.com/hongmaple0820/skills)  
> **License:** [Maple Skills Community License v2.0](LICENSE) (published artifacts free including commercial use; commercial source redistribution requires authorization)  
> **Author Website:** https://scale-os.hongmaple.top/ · **Project Website:** https://hongmaple0820.github.io/skills/ · **Commercial Licensing:** `2496155694@qq.com`

![Maple Skills Schematic Diagram](assets/preview-en.svg)

> *Schematic Diagram — Actual CLI output and portal cards adapt dynamically to your environment, language, and theme.*

## Overview

`@hongmaple0820/maple-skills` (`v1.4.0`, Node `>=18`, **0 npm runtime dependencies**) is a modular `agentskills.io/v1` engineering skill pack for **Antigravity** and **Claude Code**. Each of the **11 skills** pairs actionable rules with domain reference guides, executable zero-dependency static audit scripts, and two-layer lexical + behavioral evals.

## Included Skills & Audits (11)

| Skill ID | Version | Category | Assets | Primary Audit / Eval |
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

## Quick Start

1. Install the dual-host plugin bundle (or run `npx @hongmaple0820/maple-skills` with no arguments in TTY for the interactive menu):

```bash
npx @hongmaple0820/maple-skills install --target antigravity --target claude
npx @hongmaple0820/maple-skills update --check-only --json
npx @hongmaple0820/maple-skills uninstall --dry-run
```

2. Verify host discovery and runtime environment health (clean JSON mode available):

```bash
npx @hongmaple0820/maple-skills discover --json
npx @hongmaple0820/maple-skills list
npx @hongmaple0820/maple-skills doctor --json
```

3. Run static audits directly inside any repository:

```bash
npx @hongmaple0820/maple-skills health
```

Example prompts once installed:
- *"Audit this repository's release surface against R1–R13 and check 390px mobile navigation."*
- *"Review our backend endpoints for idempotency, SQLi safety, Redis lock fences, and Open API HMAC."*

## Installation

- **Antigravity + Claude Code via `npx` (recommended):** `npx @hongmaple0820/maple-skills install --target antigravity --target claude`
- **Generic `~/.agents/skills` directory:** `npx @hongmaple0820/maple-skills install --target agents`
- **Global CLI install:** `npm install -g @hongmaple0820/maple-skills` then run `maple-skills install`
- **From local clone:** `node scripts/install-plugin.mjs --target antigravity --target claude`

## Configuration & Data

| Item | Location / Purpose | Notes |
| :--- | :--- | :--- |
| Manifest SSOT | `skills-catalog.json` | Authoritative registry for all 11 skills |
| Antigravity plugin dir | `~/.gemini/config/plugins/maple-skills` | Receives full `plugin.json`, `skills/`, docs & `assets/` |
| Claude Code skills dir | `~/.claude/skills/<skill-id>` | Receives self-contained per-skill folders |
| Shared agent dir | `~/.agents/skills/<skill-id>` | Opt-in via `--target agents` |
| Cloud / API keys | **None required** | 100% offline local audits; no telemetry uploaded |

## Diagnostics & Troubleshooting

- **Environment & host paths:** `npx @hongmaple0820/maple-skills doctor --json` (checks `engines.node` requirement `>=18`, `NODE_MODULE_VERSION` ABI, platform/arch, and host plugin presence).
- **Dry-run preview before writing:** `npx @hongmaple0820/maple-skills install --check --json`.
- **De-duplicate global copies across hosts:** `npx @hongmaple0820/maple-skills curate --apply --preset all`.
- **Health & negative-test verification:** `node scripts/skills-health.mjs` and `node scripts/skills-health.mjs --negative-test`.

## Internationalization

- Bilingual documentation pairing: `README.md` (English) and `README.zh-CN.md` (Simplified Chinese).
- Bilingual skill trigger keywords and portal UI (`EN / 中文`, persistent `localStorage` preference).
- Terminal diagnostics respect `NO_COLOR=1`, `TERM=dumb`, and non-TTY `--json` outputs.

## ⭐ Star

**Star this project if it saves you time** — [one click on GitHub](https://github.com/hongmaple0820/skills/stargazers). Every Star makes the pack easier to find for the next developer who needs it, and it is the clearest signal of what to keep sharpening. Starring is free and unlocks nothing extra.

Why developers star it:

- **11 production-grade skills, zero runtime dependencies** — each pairs actionable rules with domain references, executable static audit scripts and two-layer evals that run 100% offline.
- **Dual-host by design** — one `npx` install wires Antigravity and Claude Code (plus a generic `~/.agents/skills` target), with `doctor`, `update`, `uninstall` and clean JSON output.
- **Actively maintained** — new skills, audit rules and fixes ship continuously against a public roadmap and changelog.

After starring, three small things you can do next:

1. **Pick up something to work on** — filter [open issues by `good first issue`](https://github.com/hongmaple0820/skills/issues?q=is%3Aissue+label%3A%22good+first+issue%22), or [open an issue](https://github.com/hongmaple0820/skills/issues/new) for a skill or audit rule you want; real use cases shape the next release.
2. **Follow new releases** — choose **Watch → Custom → Releases only** on the repository, or bookmark the [changelog](https://github.com/hongmaple0820/skills/blob/main/CHANGELOG.md); new versions land there first.
3. **Pass the support on** — send the [live docs](https://hongmaple0820.github.io/skills/) to a teammate or your group chat; the [community section](https://hongmaple0820.github.io/skills/#community) lists author channels and voluntary sponsorship options — always optional and never changes the license.

> Thank you for using `@hongmaple0820/maple-skills` — every Star, issue and idea counts.

## Commercial Edition · Maple Skills Pro (Closed-Source, Optional)

This open-source package stays complete and free. If you need the full commercial lifecycle suite — **Maple Skills Pro v2.0** (18 skills, 15 executable audit engines, 24-host install matrix, Markdown delivery reports, offline Ed25519 licensing) covering 9-stage gates, copy-vs-feature ambiguity audits, multi-form/mini-program/game parity, anti-slop FE craft, brand soul & stack ADRs, deploy & secure tunneling, real analytics/Hub fallbacks, anti-flake E2E gates, legal declarations, and OPC/FDE operating contracts — see [scale-os.hongmaple.top](https://scale-os.hongmaple.top/) or email `2496155694@qq.com` (WeChat `mapleCx330`). Pro is strictly closed-source and never auto-imported into open-source workflows.

## Community

- **Copyright:** `Copyright 2026 鸿枫 (hongmaple)`
- **License Summary:** Artifacts (npm package, dual-host bundles, built docs portal) are free including commercial internal use; commercial source redistribution or white-labeling requires written authorization. Full terms: [LICENSE](LICENSE).
- **Author Website (Knowledge Base & More Products):** https://scale-os.hongmaple.top/
- **Project Website:** https://hongmaple0820.github.io/skills/ ([#catalog](https://hongmaple0820.github.io/skills/#catalog) · [#learn](https://hongmaple0820.github.io/skills/#learn) · [#roadmap](https://hongmaple0820.github.io/skills/#roadmap) · [#changelog](https://hongmaple0820.github.io/skills/#changelog) · [#faq](https://hongmaple0820.github.io/skills/#faq) · [#guestbook](https://hongmaple0820.github.io/skills/#guestbook) · [#community](https://hongmaple0820.github.io/skills/#community))
- **Commercial Licensing:** `2496155694@qq.com` · **WeChat / QQ:** `mapleCx330` / `2496155694` · **QQ Group:** `628043364` (technical discussion only)
- **X (Twitter):** https://x.com/hongmaple0820 · **Bilibili:** https://space.bilibili.com/435181713
- **WeChat Official Account:** 鸿枫技术栈

<img src="assets/wechat-mp.png" alt="WeChat Official Account: 鸿枫技术栈" width="180">

If this package saves your engineering team time, a Star on [github.com/hongmaple0820/skills](https://github.com/hongmaple0820/skills) is warmly appreciated.
