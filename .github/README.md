# Maple Skills & Workflow Monorepo

> **Author:** 鸿枫 / [hongmaple](https://scale-os.hongmaple.top/) · **Upstream:** [github.com/hongmaple0820/skills](https://github.com/hongmaple0820/skills)  
> **License:** [Maple Skills Community License v2.0](../LICENSE) (published artifacts free including commercial use; commercial source use requires authorization)  
> **Author Website:** https://scale-os.hongmaple.top/ · **Project Website:** https://hongmaple0820.github.io/skills/ · **Commercial Licensing:** `2496155694@qq.com`

Language: [English](README.md) · [简体中文](README.zh-CN.md) · [Root README](../README.md) | Website: <https://hongmaple0820.github.io/skills/> | [Tutorials](../TUTORIALS.md) · [FAQ](../FAQ.md) · [Changelog](../CHANGELOG.md) · [Roadmap](../ROADMAP.md)

![Maple Skills Schematic Diagram](../site/assets/preview-en.svg)

> *Schematic Diagram — Live CLI outputs and portal cards adapt to your workspace, locale, and theme.*

---

## Monorepo Layout

- `packages/agent-skills/` — Part A · Zero-dependency AI Agent Skills plugin (`@hongmaple0820/maple-skills`, 11 core skills)
- `apps/workflow-platform/` — Part B · Python Skills & Workflow Platform v2.0 (CLI, YAML engine, renderers)
- `site/` — Zero-build public portal (GitHub Pages & Cloudflare Pages + in-site Markdown doc reader)
- `scripts/` & `.github/workflows/` — CI-first release pipeline, static doc pre-renderer, secrets bootstrapping, and dual-host deploy

---

## Part A · Agent Skills & `maple-skills` Dual-Host Plugin (11 Core Skills)

Zero-dependency engineering skill suite (`packages/agent-skills/`) compliant with `agentskills.io/v1`, packaged as the `maple-skills` plugin (`v1.4.0`) for **Antigravity** and **Claude Code** with automated two-layer evals and discovery verification. See [packages/agent-skills/SKILLS_INDEX.md](../packages/agent-skills/SKILLS_INDEX.md) and [packages/agent-skills/README.md](../packages/agent-skills/README.md).

| Skill ID | Category | Focus | Audit Script |
| :--- | :--- | :--- | :--- |
| [`maple-dev-playbook`](../packages/agent-skills/skills/maple-dev-playbook/SKILL.md) | `engineering` | Cross-project delivery, CI-first release guards & dual-host deploy | `scripts/workspace-audit.mjs` |
| [`computer-use-and-e2e`](../packages/agent-skills/skills/computer-use-and-e2e/SKILL.md) | `testing` | Cross-OS UIA/SoM computer use & OSWorld post-state E2E discipline | `scripts/e2e-aci-audit.mjs` |
| [`agentic-workflow-and-swarm`](../packages/agent-skills/skills/agentic-workflow-and-swarm/SKILL.md) | `workflow` | SWE-agent ACI search, 3-tier memory, compiled prompts & Anti-MAST swarms | `scripts/workflow-contract-audit.mjs` |
| [`fe-design-discipline`](../packages/agent-skills/skills/fe-design-discipline/SKILL.md) | `design` | Anti-template UI, bilingual content-driven nav collapse & i18n overflow defense, skippable boot splash with skeleton hand-off, scroll/race locks, immersive 3D stage/pure-view/fullscreen-game discipline & anti-scrape security | `scripts/fe-design-audit.mjs` |
| [`multi-provider-architect`](../packages/agent-skills/skills/multi-provider-architect/SKILL.md) | `architecture` | L1/L2/L3 capability tiers, honest fallback intersections & cross-process smoke | `scripts/provider-config-audit.mjs` |
| [`enterprise-backend-architect`](../packages/agent-skills/skills/enterprise-backend-architect/SKILL.md) | `backend` | Multi-lang APIs, idempotency, SQLi/RBAC, distributed locks/tx & Open API HMAC | `scripts/backend-enterprise-audit.mjs` |
| [`ops-telemetry-and-hygiene`](../packages/agent-skills/skills/ops-telemetry-and-hygiene/SKILL.md) | `operations` | Web/app analytics, first-party Worker & zero-backend static-page real counters, JSON TraceID logs, RED/USE alerts & retention cleanup | `scripts/ops-telemetry-audit.mjs` |
| [`open-source-release-surface`](../packages/agent-skills/skills/open-source-release-surface/SKILL.md) | `release` | Open-source R1–R13 compliance, CI-first release & dual-host website audit | `scripts/release-surface-audit.mjs` |
| [`promo-video-2k`](../packages/agent-skills/skills/promo-video-2k/SKILL.md) | `media` | 2K QHD CDP capture, GPU NVENC encoding, dual-track TTS QA & GPU-free deterministic HTML timeline stage for vertical/landscape cuts | `scripts/promo-qa-check.mjs` |
| [`code-motion-video`](../packages/agent-skills/skills/code-motion-video/SKILL.md) | `media` | Sandboxed SVG/Canvas motion graphics & high-DPI Chinese infographics | `evals/triggers.json` |
| [`enterprise-charter-bootstrap`](../packages/agent-skills/skills/enterprise-charter-bootstrap/SKILL.md) | `governance` | One-step enterprise AGENTS.md charter, dynamic workflow.profile.json, Ratchet baseline & 4-state ADR bootstrap | `scripts/charter-bootstrap-audit.mjs` |

### Install, Audits, Release & Dual-Host Website Deploy (Node >= 18)

```bash
npx @hongmaple0820/maple-skills install --target antigravity --target claude
npx @hongmaple0820/maple-skills doctor --json
node packages/agent-skills/scripts/build-package-docs.mjs --check
node scripts/build-site-docs.mjs --check
node packages/agent-skills/scripts/skills-health.mjs
node packages/agent-skills/scripts/skills-health.mjs --negative-test
node packages/agent-skills/skills/open-source-release-surface/scripts/release-surface-audit.mjs --root .
node --test --test-reporter=spec scripts/release.test.mjs scripts/setup-secrets.test.mjs scripts/site-contract.test.mjs
node scripts/release.mjs --dry-run --skip-tests
node scripts/deploy-site.mjs --target both --project maple-skills --domain skills.hongmaple.top --dry-run
node scripts/setup-secrets.mjs --dry-run
```

---

## Part B · Python Workflow Platform v2.0 (`apps/workflow-platform/`)

Local skill & YAML workflow platform powered by Pydantic v2 models, StorageManager, and multi-theme daily report rendering. See [apps/workflow-platform/README.md](../apps/workflow-platform/README.md).

```bash
cd apps/workflow-platform
pip install -r requirements.txt
python -m src.cli.main --help
python -m pytest tests -q
```

---

## Telemetry & Guestbook Architecture (R10)

- **Site Telemetry:** The static Overview card splits each metric by source. **Site visits / visitors** stay on **Vercount** (legacy-compatible `vercount_value_site_pv` / `vercount_value_site_uv` spans; per-page `page_pv` is intentionally not rendered; async script injection with primary `events.vercount.one/js` -> fallback `cn.vercount.one/js`, degrading those cells to `—` when both are unreachable). **Online presence and today visitors (`todayUv`)** come from the shared first-party stats Worker (`stats.hongmaple.top`, ledger scoped with `?site=skills`; read-only `GET /api/stats`, `POST /api/hit` once per session, `POST /api/ping` heartbeat to keep presence alive). The online dot only pulses when someone is online, capped counts render as `1000+`, only the online/today cells degrade to `—` when the Worker is unreachable, and no hardcoded counters, cookies or `localStorage` inflation are used.
- **GitHub Stars:** A second Overview card reads the real count primarily from shields.io's server-cached JSON (`img.shields.io/github/stars/<owner>/<repo>.json`, which does not consume the visitor IP's GitHub anonymous quota), falling back to the public GitHub API `stargazers_count`, with a 30-minute `sessionStorage` cache; when both fail it keeps `—` and the direct Star CTA instead of faking numbers.
- **Guestbook:** Aggregates real public `[Guestbook]` issues across GitHub (`hongmaple0820/skills`) and Gitee (`hongmaple/skills`) with single-source failure isolation and GitHub 403 Search API fallback.

---

## License Summary

- ✅ **Free — Artifact Usage:** Use published plugin packages, skills, and generated docs sites free (including commercial projects).
- 💼 **Paid — Source Commercialization:** Commercial redistribution, white-labeling, or paid hosting of modified source requires written authorization.
- 📌 **Attribution Required:** Preserve author credit (`鸿枫 / hongmaple`) and upstream links. Full text: [LICENSE](../LICENSE).

---

## Commercial Edition: Maple Skills Pro (Closed-Source, Optional)

Open-source **Maple Skills** stays complete, free, and fully maintained (11 zero-dependency engineering skills). For solo founders, OPCs, and FDE teams seeking a full commercial lifecycle suite, **Maple Skills Pro v2.0** ships **18 skills, 15 executable audit engines, 24-host targeting, Markdown delivery audit exports, and offline Ed25519 licensing**—covering 9-stage delivery gates, copy-vs-feature ambiguity audits, Web/App/desktop/mini-program/game parity, anti-slop frontend craft & scroll/pagination discipline, brand soul & stack ADR tradeoffs, deploy & secure tunneling, real zero-cookie analytics/Hub fallbacks, anti-flake E2E gates, legal declarations, and OPC/FDE contracts. Pro is strictly closed-source and **never bundled or auto-imported into open-source workflows**. Inquiries: [Author Website](https://scale-os.hongmaple.top/) · `2496155694@qq.com` · WeChat `mapleCx330`.

---

## 📚 Public Knowledge Base & 🧩 More Products

- **Public Knowledge Base:** <https://scale-os.hongmaple.top/> · Repo Guides: [TUTORIALS.md](../TUTORIALS.md) · [FAQ.md](../FAQ.md)
- **More Products:** [SCALE Engine](https://github.com/hongmaple0820/scale-engine) · [Memloom](https://github.com/hongmaple0820/memloom) · [Magpie Plugin Pack](https://github.com/hongmaple0820/magpie-plugin-pack) · [DSH Plugin Pack](https://github.com/hongmaple0820/dsh-plugin-pack)

---

## Community

- **Copyright:** `Copyright 2026 鸿枫 (hongmaple)`
- **Author Website (More Products):** https://scale-os.hongmaple.top/
- **Project Website:** https://hongmaple0820.github.io/skills/ ([Catalog](https://hongmaple0820.github.io/skills/#catalog) · [Tutorials](https://hongmaple0820.github.io/skills/#learn) · [Roadmap](https://hongmaple0820.github.io/skills/#roadmap) · [Changelog](https://hongmaple0820.github.io/skills/#changelog) · [FAQ](https://hongmaple0820.github.io/skills/#faq) · [Guestbook](https://hongmaple0820.github.io/skills/#guestbook) · [Community](https://hongmaple0820.github.io/skills/#community))
- **Public Knowledge Base:** https://scale-os.hongmaple.top/
- **Commercial Licensing:** `2496155694@qq.com`
- **WeChat / QQ:** `mapleCx330` / `2496155694`
- **QQ Group:** `628043364` (technical discussion only)
- **X (Twitter):** https://x.com/hongmaple0820
- **Bilibili:** https://space.bilibili.com/435181713
- **WeChat Official Account:** 鸿枫技术栈

<p>
  <img src="../site/assets/wechat-mp.png" alt="WeChat Official Account: 鸿枫技术栈" width="160">
  <img src="../site/assets/wxPay.jpg" alt="WeChat Pay QR (Voluntary Sponsorship)" width="160">
  <img src="../site/assets/zfb.jpg" alt="Alipay QR (Voluntary Sponsorship)" width="160">
</p>

---

## Contributors

Thanks to everyone who contributes to and improves this repository. Issues and PRs are welcome!

<table>
  <tr>
    <td align="center">
      <a href="https://github.com/hongmaple0820">
        <img src="https://github.com/hongmaple0820.png?size=96" width="64" height="64" alt="hongmaple (鸿枫)" /><br />
        <sub><b>hongmaple (鸿枫)</b></sub>
      </a><br />
      <sub>Creator &amp; Maintainer</sub>
    </td>
  </tr>
</table>

[![All Contributors](https://contrib.rocks/image?repo=hongmaple0820/skills)](https://github.com/hongmaple0820/skills/graphs/contributors)

---

## ⭐ Star History

[![Star History Chart](https://api.star-history.com/svg?repos=hongmaple0820/skills&type=Date)](https://star-history.com/#hongmaple0820/skills&Date)
