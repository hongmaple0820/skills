#!/usr/bin/env node
/**
 * 单一事实来源生成 `@hongmaple0820/maple-skills` 包内双语文档与矢量示意图（R11）：
 *   - packages/agent-skills/README.md（英文）
 *   - packages/agent-skills/README.zh-CN.md（简体中文）
 *   - packages/agent-skills/assets/preview-en.svg & preview-zh.svg（并同步镜像至 site/assets/）
 *
 * 用法：
 *   node packages/agent-skills/scripts/build-package-docs.mjs          # 生成/同步全部包文档与示意图
 *   node packages/agent-skills/scripts/build-package-docs.mjs --check  # 仅校验包文档与 SVG 逐字节一致性
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PKG_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(PKG_ROOT, '..', '..');

const PKG_JSON_PATH = path.join(PKG_ROOT, 'package.json');
const CATALOG_PATH = path.join(PKG_ROOT, 'skills-catalog.json');
const ASSETS_DIR = path.join(PKG_ROOT, 'assets');
const SITE_ASSETS_DIR = path.join(REPO_ROOT, 'site', 'assets');

const REPO_SLUG = 'hongmaple0820/skills';
const REPO_URL = `https://github.com/${REPO_SLUG}`;
const STAR_URL = `${REPO_URL}/stargazers`;
const SITE_URL = 'https://hongmaple0820.github.io/skills/';

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function listDirFiles(dir, prefix) {
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) return [];
  return fs.readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isFile() && !/\.local\./i.test(e.name))
    .map((e) => `${prefix}/${e.name}`)
    .sort();
}

function collectSkillRows(catalog) {
  return (catalog.skills || []).map((s) => {
    const skillDir = path.join(PKG_ROOT, 'skills', s.id);
    const refs = listDirFiles(path.join(skillDir, 'references'), 'references');
    const scripts = listDirFiles(path.join(skillDir, 'scripts'), 'scripts');
    const primaryScript = scripts[0] || (fs.existsSync(path.join(skillDir, 'evals', 'triggers.json')) ? 'evals/triggers.json' : 'SKILL.md');
    const parts = String(s.summary || '').split(/(?=适用于)/);
    return {
      id: s.id,
      version: s.version || '1.0.0',
      category: s.category || 'engineering',
      title: s.title,
      enSummary: parts[0].trim(),
      zhSummary: (parts.slice(1).join('') || s.title || '').trim(),
      refsCount: refs.length,
      scriptsCount: scripts.length,
      auditPath: `skills/${s.id}/${primaryScript}`,
    };
  });
}

function buildPreviewSvg(lang, version, skills) {
  const isZh = lang === 'zh';
  const count = skills.length;
  const title = isZh
    ? `Maple Skills v${version} — ${count} 项工程技能与双宿主架构（结构示意图）`
    : `Maple Skills v${version} — ${count} Engineering Skills & Dual-Host Suite (Schematic Diagram)`;
  const subtitle = isZh
    ? '结构示意图 · 零 npm 依赖（Node >= 18）· Antigravity & Claude Code 自动发现与静态审计'
    : 'Schematic Diagram · Zero npm Deps (Node >= 18) · Antigravity & Claude Code Discovery + Static Audits';
  const caption = isZh
    ? '示意图 — 实际命令输出与站点卡片随本地环境及主题/语言自适应'
    : 'Schematic Diagram — Live CLI output & portal cards adapt to your workspace, locale, and theme';

  const rowCount = Math.max(5, Math.ceil(skills.length / 2));
  const dividerY = 112 + rowCount * 72 + 6;
  const footerY = dividerY + 24;
  const svgHeight = dividerY + 62;
  const frameHeight = svgHeight - 32;

  const cards = skills.map((s, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 36 + col * 452;
    const y = 112 + row * 72;
    return [
      `<rect x="${x}" y="${y}" width="436" height="60" rx="8" fill="#ffffff" stroke="#cfc6b2" stroke-width="1.2"/>`,
      `<rect x="${x + 10}" y="${y + 12}" width="84" height="20" rx="4" fill="#9f2f21"/>`,
      `<text x="${x + 52}" y="${y + 26}" text-anchor="middle" font-family="ui-monospace,Consolas,monospace" font-size="11" fill="#f4efe3">${s.category.toUpperCase()}</text>`,
      `<text x="${x + 104}" y="${y + 26}" font-family="ui-monospace,Consolas,monospace" font-size="13" font-weight="700" fill="#1c2b25">${s.id} (v${s.version})</text>`,
      `<text x="${x + 12}" y="${y + 47}" font-family="sans-serif" font-size="11.5" fill="#4b5a53">${isZh ? s.title : `refs:${s.refsCount} scripts:${s.scriptsCount} · ${s.auditPath}`}</text>`,
    ].join('\n  ');
  }).join('\n  ');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 ${svgHeight}" width="960" height="${svgHeight}" role="img" aria-label="${title}">
  <rect width="960" height="${svgHeight}" fill="#f4efe3"/>
  <rect x="16" y="16" width="928" height="${frameHeight}" rx="14" fill="#ece5d5" stroke="#cfc6b2" stroke-width="1.5"/>
  <text x="36" y="54" font-family="Georgia,serif" font-size="22" font-weight="700" fill="#1c2b25">${title}</text>
  <text x="36" y="80" font-family="ui-monospace,Consolas,monospace" font-size="12" fill="#9f2f21">${subtitle}</text>
  <line x1="36" y1="96" x2="924" y2="96" stroke="#cfc6b2" stroke-width="1"/>
  ${cards}
  <line x1="36" y1="${dividerY}" x2="924" y2="${dividerY}" stroke="#cfc6b2" stroke-width="1"/>
  <text x="36" y="${footerY}" font-family="ui-monospace,Consolas,monospace" font-size="11" fill="#4b5a53">${caption}</text>
  <text x="924" y="${footerY}" text-anchor="end" font-family="ui-monospace,Consolas,monospace" font-size="11" fill="#9f2f21">https://hongmaple0820.github.io/skills/</text>
</svg>
`;
}

function buildEnglishReadme(pkg, skills) {
  const ver = pkg.version;
  const minNode = pkg.engines?.node || '>=18';
  const rows = skills.map((s) =>
    `| [\`${s.id}\`](skills/${s.id}/SKILL.md) | \`v${s.version}\` | \`${s.category}\` | refs:${s.refsCount} / scripts:${s.scriptsCount} | \`${s.auditPath}\` |`,
  ).join('\n');

  return `# \`${pkg.name}\`

**[English](README.md) · [简体中文](README.zh-CN.md)**

[![GitHub Stars](https://img.shields.io/github/stars/${REPO_SLUG}?style=social)](${STAR_URL})
[![version](https://img.shields.io/badge/version-${ver}-d97706.svg)](#)
[![license](https://img.shields.io/badge/license-Community%20v2.0-10b981.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-339933.svg)](https://nodejs.org/)
[![i18n](https://img.shields.io/badge/i18n-English%20%7C%20%E4%B8%AD%E6%96%87-0ea5e9.svg)](#internationalization)

> **⭐ Star this project if it saves you time** — [one click on GitHub](${STAR_URL}) helps more developers discover these skills and shows us what to keep building. Free, and nothing is locked behind it.

> **Author:** 鸿枫 / [hongmaple](https://scale-os.hongmaple.top/) · **Upstream:** [github.com/hongmaple0820/skills](https://github.com/hongmaple0820/skills)  
> **License:** [Maple Skills Community License v2.0](LICENSE) (published artifacts free including commercial use; commercial source redistribution requires authorization)  
> **Author Website:** https://scale-os.hongmaple.top/ · **Project Website:** https://hongmaple0820.github.io/skills/ · **Commercial Licensing:** \`2496155694@qq.com\`

![Maple Skills Schematic Diagram](assets/preview-en.svg)

> *Schematic Diagram — Actual CLI output and portal cards adapt dynamically to your environment, language, and theme.*

## Overview

\`@hongmaple0820/maple-skills\` (\`v${ver}\`, Node \`${minNode}\`, **0 npm runtime dependencies**) is a modular \`agentskills.io/v1\` engineering skill pack for **Antigravity** and **Claude Code**. Each of the **${skills.length} skills** pairs actionable rules with domain reference guides, executable zero-dependency static audit scripts, and two-layer lexical + behavioral evals.

## Included Skills & Audits (${skills.length})

| Skill ID | Version | Category | Assets | Primary Audit / Eval |
| :--- | :--- | :--- | :--- | :--- |
${rows}

## Quick Start

1. Install the dual-host plugin bundle (or run \`npx @hongmaple0820/maple-skills\` with no arguments in TTY for the interactive menu):

\`\`\`bash
npx @hongmaple0820/maple-skills install --target antigravity --target claude
npx @hongmaple0820/maple-skills update --check-only --json
npx @hongmaple0820/maple-skills uninstall --dry-run
\`\`\`

2. Verify host discovery and runtime environment health (clean JSON mode available):

\`\`\`bash
npx @hongmaple0820/maple-skills discover --json
npx @hongmaple0820/maple-skills list
npx @hongmaple0820/maple-skills doctor --json
\`\`\`

3. Run static audits directly inside any repository:

\`\`\`bash
npx @hongmaple0820/maple-skills health
\`\`\`

Example prompts once installed:
- *"Audit this repository's release surface against R1–R13 and check 390px mobile navigation."*
- *"Review our backend endpoints for idempotency, SQLi safety, Redis lock fences, and Open API HMAC."*

## Installation

- **Antigravity + Claude Code via \`npx\` (recommended):** \`npx @hongmaple0820/maple-skills install --target antigravity --target claude\`
- **Generic \`~/.agents/skills\` directory:** \`npx @hongmaple0820/maple-skills install --target agents\`
- **Global CLI install:** \`npm install -g @hongmaple0820/maple-skills\` then run \`maple-skills install\`
- **From local clone:** \`node scripts/install-plugin.mjs --target antigravity --target claude\`

## Configuration & Data

| Item | Location / Purpose | Notes |
| :--- | :--- | :--- |
| Manifest SSOT | \`skills-catalog.json\` | Authoritative registry for all ${skills.length} skills |
| Antigravity plugin dir | \`~/.gemini/config/plugins/maple-skills\` | Receives full \`plugin.json\`, \`skills/\`, docs & \`assets/\` |
| Claude Code skills dir | \`~/.claude/skills/<skill-id>\` | Receives self-contained per-skill folders |
| Shared agent dir | \`~/.agents/skills/<skill-id>\` | Opt-in via \`--target agents\` |
| Cloud / API keys | **None required** | 100% offline local audits; no telemetry uploaded |

## Diagnostics & Troubleshooting

- **Environment & host paths:** \`npx @hongmaple0820/maple-skills doctor --json\` (checks \`engines.node\` requirement \`${minNode}\`, \`NODE_MODULE_VERSION\` ABI, platform/arch, and host plugin presence).
- **Dry-run preview before writing:** \`npx @hongmaple0820/maple-skills install --check --json\`.
- **De-duplicate global copies across hosts:** \`npx @hongmaple0820/maple-skills curate --apply --preset all\`.
- **Health & negative-test verification:** \`node scripts/skills-health.mjs\` and \`node scripts/skills-health.mjs --negative-test\`.

## Internationalization

- Bilingual documentation pairing: \`README.md\` (English) and \`README.zh-CN.md\` (Simplified Chinese).
- Bilingual skill trigger keywords and portal UI (\`EN / 中文\`, persistent \`localStorage\` preference).
- Terminal diagnostics respect \`NO_COLOR=1\`, \`TERM=dumb\`, and non-TTY \`--json\` outputs.

## ⭐ Star

**Star this project if it saves you time** — [one click on GitHub](${STAR_URL}). Every Star makes the pack easier to find for the next developer who needs it, and it is the clearest signal of what to keep sharpening. Starring is free and unlocks nothing extra.

Why developers star it:

- **${skills.length} production-grade skills, zero runtime dependencies** — each pairs actionable rules with domain references, executable static audit scripts and two-layer evals that run 100% offline.
- **Dual-host by design** — one \`npx\` install wires Antigravity and Claude Code (plus a generic \`~/.agents/skills\` target), with \`doctor\`, \`update\`, \`uninstall\` and clean JSON output.
- **Actively maintained** — new skills, audit rules and fixes ship continuously against a public roadmap and changelog.

After starring, three small things you can do next:

1. **Pick up something to work on** — filter [open issues by \`good first issue\`](${REPO_URL}/issues?q=is%3Aissue+label%3A%22good+first+issue%22), or [open an issue](${REPO_URL}/issues/new) for a skill or audit rule you want; real use cases shape the next release.
2. **Follow new releases** — choose **Watch → Custom → Releases only** on the repository, or bookmark the [changelog](${REPO_URL}/blob/main/CHANGELOG.md); new versions land there first.
3. **Pass the support on** — send the [live docs](${SITE_URL}) to a teammate or your group chat; the [community section](${SITE_URL}#community) lists author channels and voluntary sponsorship options — always optional and never changes the license.

> Thank you for using \`${pkg.name}\` — every Star, issue and idea counts.

## Commercial Edition · Maple Skills Pro (Closed-Source, Optional)

This open-source package stays complete and free. If you need the full commercial lifecycle suite — **Maple Skills Pro v2.0** (18 skills, 15 executable audit engines, 24-host install matrix, Markdown delivery reports, offline Ed25519 licensing) covering 9-stage gates, copy-vs-feature ambiguity audits, multi-form/mini-program/game parity, anti-slop FE craft, brand soul & stack ADRs, deploy & secure tunneling, real analytics/Hub fallbacks, anti-flake E2E gates, legal declarations, and OPC/FDE operating contracts — see [scale-os.hongmaple.top](https://scale-os.hongmaple.top/) or email \`2496155694@qq.com\` (WeChat \`mapleCx330\`). Pro is strictly closed-source and never auto-imported into open-source workflows.

## Community

- **Copyright:** \`Copyright 2026 鸿枫 (hongmaple)\`
- **License Summary:** Artifacts (npm package, dual-host bundles, built docs portal) are free including commercial internal use; commercial source redistribution or white-labeling requires written authorization. Full terms: [LICENSE](LICENSE).
- **Author Website (Knowledge Base & More Products):** https://scale-os.hongmaple.top/
- **Project Website:** https://hongmaple0820.github.io/skills/ ([#catalog](https://hongmaple0820.github.io/skills/#catalog) · [#learn](https://hongmaple0820.github.io/skills/#learn) · [#roadmap](https://hongmaple0820.github.io/skills/#roadmap) · [#changelog](https://hongmaple0820.github.io/skills/#changelog) · [#faq](https://hongmaple0820.github.io/skills/#faq) · [#guestbook](https://hongmaple0820.github.io/skills/#guestbook) · [#community](https://hongmaple0820.github.io/skills/#community))
- **Commercial Licensing:** \`2496155694@qq.com\` · **WeChat / QQ:** \`mapleCx330\` / \`2496155694\` · **QQ Group:** \`628043364\` (technical discussion only)
- **X (Twitter):** https://x.com/hongmaple0820 · **Bilibili:** https://space.bilibili.com/435181713
- **WeChat Official Account:** 鸿枫技术栈

<img src="assets/wechat-mp.png" alt="WeChat Official Account: 鸿枫技术栈" width="180">

If this package saves your engineering team time, a Star on [github.com/hongmaple0820/skills](https://github.com/hongmaple0820/skills) is warmly appreciated.
`;
}

function buildChineseReadme(pkg, skills) {
  const ver = pkg.version;
  const minNode = pkg.engines?.node || '>=18';
  const rows = skills.map((s) =>
    `| [\`${s.id}\`](skills/${s.id}/SKILL.md) | \`v${s.version}\` | \`${s.category}\` | refs:${s.refsCount} / scripts:${s.scriptsCount} | \`${s.auditPath}\` |`,
  ).join('\n');

  return `# \`${pkg.name}\`

**[English](README.md) · [简体中文](README.zh-CN.md)**

[![GitHub Stars](https://img.shields.io/github/stars/${REPO_SLUG}?style=social)](${STAR_URL})
[![version](https://img.shields.io/badge/version-${ver}-d97706.svg)](#)
[![license](https://img.shields.io/badge/license-Community%20v2.0-10b981.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-339933.svg)](https://nodejs.org/)
[![i18n](https://img.shields.io/badge/i18n-English%20%7C%20%E4%B8%AD%E6%96%87-0ea5e9.svg)](#国际化)

> **⭐ 如果这套技能库帮你省了时间，欢迎点个 Star** —— [在 GitHub 一键 Star](${STAR_URL})，让更多开发者发现它，也告诉我们哪些能力值得继续打磨。免费，且不解锁任何功能。

> **作者**：鸿枫 / [hongmaple](https://scale-os.hongmaple.top/) · **上游仓库**：[github.com/hongmaple0820/skills](https://github.com/hongmaple0820/skills)  
> **许可证**：[Maple Skills Community License v2.0](LICENSE)（制品免费含商用 · 源码商用需授权）  
> **作者官网**：https://scale-os.hongmaple.top/ · **项目官网**：https://hongmaple0820.github.io/skills/ · **商业授权**：\`2496155694@qq.com\`

![Maple Skills 结构示意图](assets/preview-zh.svg)

> *结构示意图 —— 实际 CLI 输出与官网能力目录随本地工作区、语言和深浅主题自适应。*

## 插件阐述

\`@hongmaple0820/maple-skills\`（当前 \`v${ver}\`，要求 Node \`${minNode}\`，**零 npm 运行时依赖**）是遵循 \`agentskills.io/v1\` 的双宿主工程技能与自动化静态门禁套件。共收录 **${skills.length} 个核心 Skill**，每个 Skill 均由轻量 \`SKILL.md\` 规则入口、\`references/\` 领域手册、零依赖可执行静态审计脚本及双层 Eval 组成。

## 收录技能与静态审计（${skills.length} 项）

| Skill ID | 版本 | 分类 | 随包资产 | 配套审计 / Eval 脚本 |
| :--- | :--- | :--- | :--- | :--- |
${rows}

## 快速上手

1. 一键安装插件到 Antigravity 与 Claude Code（或在交互式终端直接运行无参数 \`npx @hongmaple0820/maple-skills\` 进入菜单）：

\`\`\`bash
npx @hongmaple0820/maple-skills install --target antigravity --target claude
npx @hongmaple0820/maple-skills update --check-only --json
npx @hongmaple0820/maple-skills uninstall --dry-run
\`\`\`

2. 核验双宿主可发现性与本地运行时诊断：

\`\`\`bash
npx @hongmaple0820/maple-skills discover --json
npx @hongmaple0820/maple-skills list
npx @hongmaple0820/maple-skills doctor --json
\`\`\`

3. 直接执行全量技能健康门禁与负向自测：

\`\`\`bash
npx @hongmaple0820/maple-skills health
\`\`\`

自然语言触发示例：
- *「按 R1–R13 检查这个开源仓库的 README、官网统计、双托管部署和 CI-First 发版防线。」*
- *「用企业级后端和全端运维技能审计当前服务的接口幂等、防注入、分布式锁和日志清理。」*

## 安装方式

- **\`npx\` 一键双端安装（推荐）**：\`npx @hongmaple0820/maple-skills install --target antigravity --target claude\`
- **通用 \`~/.agents/skills\` 目录**：\`npx @hongmaple0820/maple-skills install --target agents\`
- **全局 CLI 安装**：\`npm install -g @hongmaple0820/maple-skills\` 后执行 \`maple-skills install\`
- **本地克隆仓库安装**：\`node scripts/install-plugin.mjs --target antigravity --target claude\`

## 配置与数据

| 项目 | 位置 / 用途 | 说明 |
| :--- | :--- | :--- |
| 清单单一源 | \`skills-catalog.json\` | 维护全部 ${skills.length} 项 Skill 元数据与启用状态 |
| Antigravity 插件目录 | \`~/.gemini/config/plugins/maple-skills\` | 同步 \`plugin.json\`、\`skills/\`、双语 README 与 \`assets/\` |
| Claude Code 技能目录 | \`~/.claude/skills/<skill-id>\` | 为每个启用技能同步独立目录 |
| 共享目录 | \`~/.agents/skills/<skill-id>\` | 传入 \`--target agents\` 时同步 |
| 密钥与网络 | **无需任何密钥** | 全部静态审计与 Eval 均 100% 本地离线执行，不上报业务源码 |

## 自检与排查

- **环境体检与 ABI 校验**：\`npx @hongmaple0820/maple-skills doctor --json\`（对比 \`engines.node\` 最低版本、当前 ABI \`process.versions.modules\` 与宿主目录状态）。
- **只读演练（不写盘）**：\`npx @hongmaple0820/maple-skills install --check --json\`。
- **跨宿主重复副本治理**：\`npx @hongmaple0820/maple-skills curate --apply --preset all\`。
- **健康与负向验证**：\`node scripts/skills-health.mjs\` 与 \`node scripts/skills-health.mjs --negative-test\`。

## 国际化

- 提供完整的 \`README.md\`（英文）与 \`README.zh-CN.md\`（简体中文）互链。
- 全部 Skill 触发词与双宿主官网支持中英双语切换（遵循 \`NO_COLOR=1\`、\`TERM=dumb\` 与非 TTY \`--json\` 纯净输出契约）。

## ⭐ Star

**如果这套技能库帮你省了时间，欢迎点个 Star** —— [在 GitHub 一键 Star](${STAR_URL})。每个 Star 都会让更多开发者发现它，也是我们继续打磨能力的最直接信号。Star 免费，且不解锁任何功能。

为什么值得点一个 Star：

- **${skills.length} 个工程级 Skill，零运行时依赖** —— 每个都配规则入口、领域手册、可执行的零依赖静态审计脚本与双层 Eval，100% 本地离线运行。
- **双宿主原生支持** —— 一条 \`npx\` 命令接入 Antigravity 与 Claude Code（以及通用 \`~/.agents/skills\`），自带 \`doctor\`、\`update\`、\`uninstall\` 与纯净 JSON 输出。
- **持续维护** —— 新技能、审计规则与修复持续合入，路线图与更新日志公开可查。

点完 Star 后，还有三件小事可以顺手做：

1. **认领一件事做** —— 筛选 [\`good first issue\` 开放 Issue](${REPO_URL}/issues?q=is%3Aissue+label%3A%22good+first+issue%22)，或 [新开 Issue](${REPO_URL}/issues/new) 提你想要的技能 / 审计规则；真实使用场景决定下一个版本。
2. **跟进新版本** —— 在仓库选择 **Watch → Custom → Releases only**，或收藏 [更新日志](${REPO_URL}/blob/main/CHANGELOG.md)，新版本第一时间可见。
3. **把帮助传下去** —— 把 [在线文档](${SITE_URL}) 转给同事或群聊；[社区章节](${SITE_URL}#community) 列出了作者渠道与自愿赞助方式 —— 完全可选，且不影响许可证。

> 感谢使用 \`${pkg.name}\` —— 每一个 Star、Issue 与想法都算数。

## 进阶商业版 · Maple Skills Pro（闭源，独立可选）

本开源包保持完整、免费、不阉割核心功能。如需覆盖全生命周期交付的闭源商业版 **Maple Skills Pro v2.0**（18 项高阶技能 · 15 套可执行审计引擎 · 24 宿主矩阵 · Markdown 交付报告导出 · Ed25519 离线授权），涵盖九阶段闭环、功能歧义、小程序/游戏多平台适配、前端工艺去 AI 味、品牌灵魂与架构 ADR、部署与内网穿透安全、真实统计与 Hub、反脆 E2E 门禁、声明合规与 OPC/FDE 经营交付，详见 [作者官网](https://scale-os.hongmaple.top/) 或联系 \`2496155694@qq.com\`（微信 \`mapleCx330\`）。Pro 版不会内置或自动引入到开源工作流。

## 社区

- **版权归属**：\`Copyright 2026 鸿枫 (hongmaple)\`
- **双轨授权摘要**：直接使用已发布插件包与技能产物（含商业项目内部使用）免费；源码商业再分发或白标托管须提前联系 \`2496155694@qq.com\` 取得书面授权。完整条款见 [LICENSE](LICENSE)。
- **作者官网（公开知识库 & 更多产品）**：https://scale-os.hongmaple.top/
- **项目官网**：https://hongmaple0820.github.io/skills/（[能力目录](https://hongmaple0820.github.io/skills/#catalog) · [教程](https://hongmaple0820.github.io/skills/#learn) · [路线图](https://hongmaple0820.github.io/skills/#roadmap) · [更新日志](https://hongmaple0820.github.io/skills/#changelog) · [FAQ](https://hongmaple0820.github.io/skills/#faq) · [留言板](https://hongmaple0820.github.io/skills/#guestbook) · [社区](https://hongmaple0820.github.io/skills/#community)）
- **商业授权邮箱**：\`2496155694@qq.com\` · **微信号 / QQ 号**：\`mapleCx330\` / \`2496155694\` · **QQ 技术交流群**：\`628043364\`（仅限技术交流）
- **X (Twitter)**：https://x.com/hongmaple0820 · **B 站**：https://space.bilibili.com/435181713
- **微信公众号**：「鸿枫技术栈」

<img src="assets/wechat-mp.png" alt="微信公众号：鸿枫技术栈" width="180">

如果这套工程技能库帮你节省了排查与上线时间，欢迎到 [github.com/hongmaple0820/skills](https://github.com/hongmaple0820/skills) 点一个 Star。
`;
}

export function buildPackageDocs({ check = false } = {}) {
  const pkg = JSON.parse(fs.readFileSync(PKG_JSON_PATH, 'utf8'));
  const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));
  const skills = collectSkillRows(catalog);

  const outputs = [
    { path: path.join(PKG_ROOT, 'README.md'), content: buildEnglishReadme(pkg, skills) },
    { path: path.join(PKG_ROOT, 'README.zh-CN.md'), content: buildChineseReadme(pkg, skills) },
    { path: path.join(ASSETS_DIR, 'preview-en.svg'), content: buildPreviewSvg('en', pkg.version, skills) },
    { path: path.join(ASSETS_DIR, 'preview-zh.svg'), content: buildPreviewSvg('zh', pkg.version, skills) },
    { path: path.join(SITE_ASSETS_DIR, 'preview-en.svg'), content: buildPreviewSvg('en', pkg.version, skills) },
    { path: path.join(SITE_ASSETS_DIR, 'preview-zh.svg'), content: buildPreviewSvg('zh', pkg.version, skills) },
  ];

  const errors = [];
  if (check) {
    for (const item of outputs) {
      if (!fs.existsSync(item.path)) {
        errors.push(`缺少生成文件: ${path.relative(REPO_ROOT, item.path)}`);
      } else {
        const cur = fs.readFileSync(item.path);
        const exp = Buffer.from(item.content, 'utf8');
        if (sha256(cur) !== sha256(exp)) {
          errors.push(`包文档或示意图已过期: ${path.relative(REPO_ROOT, item.path)}，请运行 node packages/agent-skills/scripts/build-package-docs.mjs`);
        }
      }
    }
    return { ok: errors.length === 0, errors, count: outputs.length, skillsCount: skills.length };
  }

  for (const item of outputs) {
    fs.mkdirSync(path.dirname(item.path), { recursive: true });
    fs.writeFileSync(item.path, item.content, 'utf8');
  }
  return { ok: true, errors: [], count: outputs.length, skillsCount: skills.length };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const check = process.argv.includes('--check');
  const res = buildPackageDocs({ check });
  if (!res.ok) {
    console.error('[build-package-docs] FAIL:');
    for (const e of res.errors) console.error(`  - ${e}`);
    process.exit(1);
  }
  console.log(`[build-package-docs] ${check ? 'CHECK PASS' : 'GENERATED'} (${res.count} files, ${res.skillsCount} skills)`);
}
