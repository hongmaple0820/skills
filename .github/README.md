# Maple Skills & Skills Platform

> **Author:** 鸿枫 / [hongmaple](https://scale-os.hongmaple.top/) · **Upstream:** [github.com/hongmaple0820/skills](https://github.com/hongmaple0820/skills)  
> **License:** [Maple Skills Community License v2.0](../LICENSE) (published artifacts free including commercial use; commercial source use requires authorization)  
> **Author Website:** https://scale-os.hongmaple.top/ · **Project Website:** https://hongmaple0820.github.io/skills/ · **Commercial Licensing:** `2496155694@qq.com`

Language: [English](README.md) · [简体中文](README.zh-CN.md) · [Root README](../README.md) | Docs Portal: <https://hongmaple0820.github.io/skills/> | [Changelog](../CHANGELOG.md) · [Roadmap](../ROADMAP.md)

---

## Part A · Agent Skills & `maple-skills` Dual-Host Plugin (9 Core Skills)

Zero-dependency engineering skill suite compliant with `agentskills.io/v1`, packaged as the `maple-skills` plugin (`v1.2.0`) for **Antigravity** and **Claude Code** with automated two-layer evals and discovery verification. See [SKILLS_INDEX.md](../SKILLS_INDEX.md).

| Skill ID | Category | Focus | Audit Script |
| :--- | :--- | :--- | :--- |
| [`maple-dev-playbook`](../skills/maple-dev-playbook/SKILL.md) | `engineering` | Cross-project delivery, CI-first release guards & dual-host deploy | `skills/maple-dev-playbook/scripts/workspace-audit.mjs` |
| [`computer-use-and-e2e`](../skills/computer-use-and-e2e/SKILL.md) | `testing` | Cross-OS UIA/SoM computer use & OSWorld post-state E2E discipline | `skills/computer-use-and-e2e/scripts/e2e-aci-audit.mjs` |
| [`agentic-workflow-and-swarm`](../skills/agentic-workflow-and-swarm/SKILL.md) | `workflow` | SWE-agent ACI search, 3-tier memory, compiled prompts & Anti-MAST swarms | `skills/agentic-workflow-and-swarm/scripts/workflow-contract-audit.mjs` |
| [`fe-design-discipline`](../skills/fe-design-discipline/SKILL.md) | `design` | Anti-template UI, multi-OS UX, double-submit/scroll locks & anti-scrape security | `skills/fe-design-discipline/scripts/fe-design-audit.mjs` |
| [`multi-provider-architect`](../skills/multi-provider-architect/SKILL.md) | `architecture` | L1/L2/L3 capability tiers, honest fallback intersections & cross-process smoke | `skills/multi-provider-architect/scripts/provider-config-audit.mjs` |
| [`enterprise-backend-architect`](../skills/enterprise-backend-architect/SKILL.md) | `backend` | Multi-lang APIs, idempotency, SQLi/RBAC, distributed locks/tx & Open API HMAC | `skills/enterprise-backend-architect/scripts/backend-enterprise-audit.mjs` |
| [`ops-telemetry-and-hygiene`](../skills/ops-telemetry-and-hygiene/SKILL.md) | `operations` | Web/app analytics, JSON TraceID logs, RED/USE alerts & retention cleanup | `skills/ops-telemetry-and-hygiene/scripts/ops-telemetry-audit.mjs` |
| [`open-source-release-surface`](../skills/open-source-release-surface/SKILL.md) | `release` | Open-source R1–R12 compliance, CI-first release & dual-host website audit | `skills/open-source-release-surface/scripts/release-surface-audit.mjs` |
| [`promo-video-2k`](../skills/promo-video-2k/SKILL.md) | `media` | 2K QHD CDP capture, GPU NVENC encoding & dual-track TTS QA | `skills/promo-video-2k/scripts/promo-qa-check.mjs` |

### Install, Release & Dual-Host Website Deploy (Node >= 18)

```bash
# Install dual-host plugin (Antigravity + Claude Code)
node scripts/install-plugin.mjs --target antigravity --target claude

# Run full health gate + negative self-tests + release-surface audit
node scripts/skills-health.mjs
node scripts/skills-health.mjs --negative-test
node skills/open-source-release-surface/scripts/release-surface-audit.mjs --root .

# CI-First Release & tests (local preflight -> push tag -> wait CI -> verify SHA256SUMS.txt)
node --test --test-reporter=spec scripts/release.test.mjs
node scripts/release.mjs --dry-run --skip-tests

# Deploy project website (GitHub Pages, Cloudflare + Custom Domain, or both)
node scripts/deploy-site.mjs --target both --project maple-skills --domain skills.hongmaple.top --dry-run
node scripts/setup-secrets.mjs --dry-run
node --test --test-reporter=spec scripts/setup-secrets.test.mjs
```

---

## Part B · Python Skills Platform v2.0

Local skill & YAML workflow platform powered by Pydantic v2 models, StorageManager, and multi-theme daily report rendering:

```bash
pip install -r requirements.txt
python -m src.cli.main --help
python -m pytest tests -q
```

---

## License Summary

- ✅ **Free — Artifact Usage:** Use published plugin packages, skills, and generated docs sites free (including commercial projects).
- 💼 **Paid — Source Commercialization:** Commercial redistribution, white-labeling, or paid hosting of modified source requires written authorization.
- 📌 **Attribution Required:** Preserve author credit (`鸿枫 / hongmaple`) and upstream links. Full text: [LICENSE](../LICENSE).

---

## Community

- **Copyright:** `Copyright 2026 鸿枫 (hongmaple)`
- **Author Website (More Products):** https://scale-os.hongmaple.top/
- **Project Website:** https://hongmaple0820.github.io/skills/ ([Catalog](https://hongmaple0820.github.io/skills/#catalog) · [Roadmap](https://hongmaple0820.github.io/skills/#roadmap) · [Changelog](https://hongmaple0820.github.io/skills/#changelog) · [FAQ](https://hongmaple0820.github.io/skills/#faq))
- **Commercial Licensing:** `2496155694@qq.com`
- **WeChat / QQ:** `mapleCx330` / `2496155694`
- **QQ Group:** `628043364` (technical discussion only)
- **X (Twitter):** https://x.com/hongmaple0820
- **Bilibili:** https://space.bilibili.com/435181713
- **WeChat Official Account:** 鸿枫技术栈

<img src="../docs/assets/wechat-mp.png" alt="WeChat Official Account: 鸿枫技术栈" width="180">

---

## ⭐ Star History

[![Star History Chart](https://api.star-history.com/svg?repos=hongmaple0820/skills&type=Date)](https://star-history.com/#hongmaple0820/skills&Date)
