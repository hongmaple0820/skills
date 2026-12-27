<!-- AUTO-GENERATED from skills-catalog.json via scripts/skills-health.mjs --sync-index. Do NOT edit manually. -->

# 个人 Agent Skills 索引（SKILLS_INDEX）

- **维护者**：鸿枫 / hongmaple（GitHub: `hongmaple0820` · 官网: https://scale-os.hongmaple.top/）
- **单一事实来源**：`skills-catalog.json`（本文件由 `node scripts/skills-health.mjs --sync-index` 确定性生成，受门禁逐字节校验）
- **全局联接目录**：`~/.agents/skills`（通过 `node scripts/link-skills.mjs` 同步，供 Local MCP Hub、Claude Code、Codex、Antigravity 自动发现）

---

## 1. 已上线 Skills（10 个）

| Skill ID | 版本 | 分类 | 标题 | 参考文档 / 脚本 | 全局联接 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| [`maple-dev-playbook`](./skills/maple-dev-playbook/SKILL.md) | `v2.6.0` | `engineering` | 跨项目端到端工程开发与发版指南 | refs: 5 / scripts: 2 / templates: 1 | ✓ 已启用 |
| [`promo-video-2k`](./skills/promo-video-2k/SKILL.md) | `v1.2.0` | `media` | 2K 产品宣传片自动化制作工坊 | refs: 4 / scripts: 1 | ✓ 已启用 |
| [`code-motion-video`](./skills/code-motion-video/SKILL.md) | `v1.0.0` | `media` | 代码动效视频与高清中文矢量信息图规范 | refs: 0 / scripts: 0 | ✓ 已启用 |
| [`open-source-release-surface`](./skills/open-source-release-surface/SKILL.md) | `v1.6.0` | `release` | 开源发布面 R1–R13 升级与门禁审计 | refs: 5 / scripts: 1 / templates: 1 | ✓ 已启用 |
| [`multi-provider-architect`](./skills/multi-provider-architect/SKILL.md) | `v1.1.0` | `architecture` | 多供应商容错与能力分级设计器 | refs: 3 / scripts: 1 | ✓ 已启用 |
| [`fe-design-discipline`](./skills/fe-design-discipline/SKILL.md) | `v2.6.0` | `design` | 去 AI 模板味、启动态动效与前端安全规范 | refs: 6 / scripts: 1 / templates: 1 | ✓ 已启用 |
| [`computer-use-and-e2e`](./skills/computer-use-and-e2e/SKILL.md) | `v1.1.0` | `testing` | 跨系统电脑控制与端到端自动化验收 | refs: 2 / scripts: 1 | ✓ 已启用 |
| [`agentic-workflow-and-swarm`](./skills/agentic-workflow-and-swarm/SKILL.md) | `v1.0.0` | `workflow` | 百倍效能智能体工作流与多 Agent 治理 | refs: 2 / scripts: 1 | ✓ 已启用 |
| [`enterprise-backend-architect`](./skills/enterprise-backend-architect/SKILL.md) | `v1.0.0` | `backend` | 企业级后端多语言架构、安全与分布式规范 | refs: 4 / scripts: 1 | ✓ 已启用 |
| [`ops-telemetry-and-hygiene`](./skills/ops-telemetry-and-hygiene/SKILL.md) | `v1.3.0` | `operations` | 全端数据统计、可观测性与生产运维清理 | refs: 5 / scripts: 1 / templates: 2 | ✓ 已启用 |

### 技能明细与文档清单

#### `maple-dev-playbook`（v2.6.0）
- **定位**：End-to-end engineering playbook covering project scoping, asset licensing, multi-platform builds, multi-repo federated single-copy sync, idempotent Cloudflare Pages domain binding (8000018) and Wrangler --commit-dirty deployment, dual-channel releases, telemetry, temporary residue cleanup, and 360px/HTTP 200 delivery checklists. Use when planning a repository workflow, auditing workspace hygiene, preparing multi-repo or multi-channel deployment, or reviewing engineering standards. 适用于跨项目全流程开发规范、多站联邦单副本自同步、Cloudflare 幂等部署发版、Windows 跨平台构建、数据统计、临时脚本清理与上线前巡检。
- **标签**：`engineering` · `playbook` · `multi-platform` · `release` · `multi-provider` · `compliance` · `i18n` · `promo-video` · `federated-sync` · `cloudflare-pages` · `cross-platform-build`
- **参考文档**：[`references/compliance-and-promotion.md`](./skills/maple-dev-playbook/references/compliance-and-promotion.md)、[`references/engineering-standards.md`](./skills/maple-dev-playbook/references/engineering-standards.md)、[`references/project-catalog.md`](./skills/maple-dev-playbook/references/project-catalog.md)、[`references/release-and-multiplatform.md`](./skills/maple-dev-playbook/references/release-and-multiplatform.md)、[`references/sourcing-and-architecture.md`](./skills/maple-dev-playbook/references/sourcing-and-architecture.md)
- **配套脚本**：[`scripts/desktop-prepack-gate.mjs`](./skills/maple-dev-playbook/scripts/desktop-prepack-gate.mjs)、[`scripts/workspace-audit.mjs`](./skills/maple-dev-playbook/scripts/workspace-audit.mjs)
- **随包模板**：[`templates/multi-repo-federated-deploy-prompt.md`](./skills/maple-dev-playbook/templates/multi-repo-federated-deploy-prompt.md)
- **上游权威源**：`https://github.com/hongmaple0820/scale-engine`、`https://github.com/hongmaple0820/skills`

#### `promo-video-2k`（v1.2.0）
- **定位**：2K QHD product promo video production workflow using Chrome CDP screencast, GPU NVENC encoding, dual-track narration/TTS audio mastering, HUD overlays, automated QA gates, plus a GPU-free route using real UI screenshots and a deterministic HTML timeline stage rendered frame-by-frame for vertical and landscape cuts. Use when recording high-resolution product demos, fixing blurry captures, tuning voiceover loudness, or running promo video QA checks. 适用于制作 2K/1080p 双版产品宣传片、无 GPU 下的真实截图确定性时间轴渲染、高码率录屏、配音与字幕双轨合成、成片画质/响度/二维码质检及五平台发布文案。
- **标签**：`promo-video` · `2k-cdp` · `nvenc` · `tts` · `qa` · `deterministic-html-stage` · `screenshot` · `vertical-video` · `qr-decode` · `release-copy`
- **参考文档**：[`references/capture-and-encoding.md`](./skills/promo-video-2k/references/capture-and-encoding.md)、[`references/deterministic-html-stage.md`](./skills/promo-video-2k/references/deterministic-html-stage.md)、[`references/narration-and-audio.md`](./skills/promo-video-2k/references/narration-and-audio.md)、[`references/visuals-and-qa-gate.md`](./skills/promo-video-2k/references/visuals-and-qa-gate.md)
- **配套脚本**：[`scripts/promo-qa-check.mjs`](./skills/promo-video-2k/scripts/promo-qa-check.mjs)
- **上游权威源**：`https://github.com/hongmaple0820/skills`

#### `code-motion-video`（v1.0.0）
- **定位**：Sandboxed SVG/Canvas code-rendered motion graphics and high-DPI Chinese infographic workflow using node:vm, sharp vector rasterization, and RTX 4060 NVENC encoding. Use when choosing between code-rendered animation vs generative video models, designing kinetic typography, animated data charts, KPI cards, or workflow diagrams. 适用于代码制作动效视频、数据对比动画、KPI 仪表盘、动能大字片头及矢量信息图设计。
- **标签**：`code-render` · `motion-graphics` · `svg` · `nvenc` · `infographic`
- **上游权威源**：`https://github.com/hongmaple0820/skills`

#### `open-source-release-surface`（v1.6.0）
- **定位**：Standardizes open-source release surfaces (R1-R13) including dual-track Community License v2.0, synced READMEs, zero-build docs sites, interactive CLIs, roadmaps, guestbooks, plugin docs, CI-first release with dual-host deploy, and federated pure-data partner/sponsor rails (<=5 sliding dots, inactive slide visibility isolation, 0ms instant local QR with live master hot-swap) with non-sticky local announcement bars. Use when upgrading a repo's licensing, README family, docs portal, federated sponsors/QR sync, CI-first release guard, or pre-release compliance audit. 适用于开源项目发布面升级、双轨授权、三份 README、纯数据联邦赞助与0ms秒显三码热更新、伙伴轮播防叠压、CI-First 发版防线与双托管部署及合规审计。
- **标签**：`open-source` · `release-surface` · `license` · `readme` · `docs-site` · `cli` · `i18n` · `qa` · `sponsor-rail` · `federation` · `instant-qr` · `cloudflare-pages`
- **参考文档**：[`references/cli-plugins-and-gates.md`](./skills/open-source-release-surface/references/cli-plugins-and-gates.md)、[`references/install-lifecycle-and-release.md`](./skills/open-source-release-surface/references/install-lifecycle-and-release.md)、[`references/license-and-readme.md`](./skills/open-source-release-surface/references/license-and-readme.md)、[`references/partner-rail-and-notice.md`](./skills/open-source-release-surface/references/partner-rail-and-notice.md)、[`references/site-and-docs.md`](./skills/open-source-release-surface/references/site-and-docs.md)
- **配套脚本**：[`scripts/release-surface-audit.mjs`](./skills/open-source-release-surface/scripts/release-surface-audit.mjs)
- **随包模板**：[`templates/upgrade-prompt.md`](./skills/open-source-release-surface/templates/upgrade-prompt.md)
- **上游权威源**：`https://github.com/hongmaple0820/magpie-plugin-pack`、`https://github.com/hongmaple0820/dsh-plugin-pack`、`https://github.com/hongmaple0820/scale-engine`

#### `multi-provider-architect`（v1.1.0）
- **定位**：Designs resilient multi-provider architectures with L1/L2/L3 capability tiers, honest fallback chain intersections, single-source failure isolation, async media state machines, and cross-process rehearsals. Use when building LLM gateways, memory backends, weather/media aggregators, or auditing provider fallback configs. 适用于多供应商路由容错、能力分级、降级链交集校验、凭据隔离与跨进程烟测。
- **标签**：`multi-provider` · `capability-tier` · `fallback` · `resilience` · `rehearsal` · `arbitration`
- **参考文档**：[`references/capability-tiers-and-abstraction.md`](./skills/multi-provider-architect/references/capability-tiers-and-abstraction.md)、[`references/provider-rehearsal-and-gates.md`](./skills/multi-provider-architect/references/provider-rehearsal-and-gates.md)、[`references/resilience-media-and-secrets.md`](./skills/multi-provider-architect/references/resilience-media-and-secrets.md)
- **配套脚本**：[`scripts/provider-config-audit.mjs`](./skills/multi-provider-architect/scripts/provider-config-audit.mjs)
- **上游权威源**：`https://github.com/hongmaple0820/scale-engine`、`https://github.com/hongmaple0820/magpie-plugin-pack`

#### `fe-design-discipline`（v2.6.0）
- **定位**：Anti-template frontend design system, 360px/390px responsive UX, and HTML/CSS security discipline: engineering-manual and liquid-glass aesthetics, safe-area/back-key adaptation, Grid minmax overflow defense, overflow-x:clip, floating-rail anti-overlap, QR outer-frame zero-distortion, inactive carousel visibility isolation, bilingual content-driven nav collapse, skippable boot splash with skeleton hand-off, back-to-top/streaming UX, double-submit locks, XSS/CSP/target_blank/reduced-motion/anti-scraping, and immersive 3D theme stages with pure-view free camera, fullscreen mini-games, DPR cap, visibility pause, and context-loss recovery. Use when designing or auditing websites, mobile layouts, QR cards, carousels, bilingual sites, 3D pages, or frontend security. 适用于前端去AI模板味、360px/390px防溢出重叠、二维码零畸变、非激活轮播隔离、中英文折叠、开机骨架屏、3D纯净模式与全屏小游戏、回顶吸底防连点及前端安全防爬验收。
- **标签**：`frontend` · `design-system` · `engineering-manual` · `liquid-glass` · `responsive` · `ux` · `security` · `anti-scrape` · `multi-platform` · `a11y` · `qa` · `boot-splash` · `loading` · `i18n` · `immersive-3d` · `webgl` · `pure-view` · `fullscreen-game` · `mobile-360` · `qr-aspect` · `floating-rail` · `carousel-isolation`
- **参考文档**：[`references/anti-patterns-and-qa.md`](./skills/fe-design-discipline/references/anti-patterns-and-qa.md)、[`references/design-systems.md`](./skills/fe-design-discipline/references/design-systems.md)、[`references/enterprise-ux-and-multiplatform.md`](./skills/fe-design-discipline/references/enterprise-ux-and-multiplatform.md)、[`references/frontend-security-and-antiscrape.md`](./skills/fe-design-discipline/references/frontend-security-and-antiscrape.md)、[`references/immersive-3d-experience.md`](./skills/fe-design-discipline/references/immersive-3d-experience.md)、[`references/narrow-viewport-and-a11y.md`](./skills/fe-design-discipline/references/narrow-viewport-and-a11y.md)
- **配套脚本**：[`scripts/fe-design-audit.mjs`](./skills/fe-design-discipline/scripts/fe-design-audit.mjs)
- **随包模板**：[`templates/mobile-360-audit-prompt.md`](./skills/fe-design-discipline/templates/mobile-360-audit-prompt.md)
- **上游权威源**：`https://github.com/hongmaple0820/scale-engine`、`https://github.com/hongmaple0820/magpie-plugin-pack`

#### `computer-use-and-e2e`（v1.1.0）
- **定位**：Cross-OS computer-use and end-to-end browser/desktop testing discipline using accessibility/DOM trees, Set-of-Mark ID grounding, and execution-based post-state verification. Use when automating Windows/macOS/Web GUIs, writing Playwright E2E suites, debugging flaky UI tests, or auditing visual scripts. 适用于跨系统电脑控制、浏览器与桌面端到端自动化测试、UI 视觉定位与稳定性门禁审计。
- **标签**：`computer-use` · `e2e` · `playwright` · `grounding` · `osworld` · `qa`
- **参考文档**：[`references/e2e-verification-patterns.md`](./skills/computer-use-and-e2e/references/e2e-verification-patterns.md)、[`references/perception-and-grounding.md`](./skills/computer-use-and-e2e/references/perception-and-grounding.md)
- **配套脚本**：[`scripts/e2e-aci-audit.mjs`](./skills/computer-use-and-e2e/scripts/e2e-aci-audit.mjs)
- **上游权威源**：`https://github.com/hongmaple0820/scale-engine`、`https://github.com/hongmaple0820/skills`

#### `agentic-workflow-and-swarm`（v1.0.0）
- **定位**：High-velocity agentic engineering workflow integrating ACI hierarchical code search, 3-tier cognitive-procedural memory, compiled prompt primitives, and MAST-proof multi-agent swarm governance. Use when orchestrating multi-agent swarms, optimizing prompts or context budgets, designing memory pipelines, or auditing repo AGENTS.md rules. 适用于多智能体协作编排、ACI 代码检索定位、三层记忆演进、提示词工程优化与仓库工程治理审计。
- **标签**：`aci` · `memory` · `prompt-engineering` · `swarm` · `cortex` · `governance`
- **参考文档**：[`references/aci-search-and-memory.md`](./skills/agentic-workflow-and-swarm/references/aci-search-and-memory.md)、[`references/prompt-and-swarm-governance.md`](./skills/agentic-workflow-and-swarm/references/prompt-and-swarm-governance.md)
- **配套脚本**：[`scripts/workflow-contract-audit.mjs`](./skills/agentic-workflow-and-swarm/scripts/workflow-contract-audit.mjs)
- **上游权威源**：`https://github.com/hongmaple0820/scale-engine`、`https://github.com/hongmaple0820/memloom`、`https://github.com/hongmaple0820/skills`

#### `enterprise-backend-architect`（v1.0.0）
- **定位**：Enterprise multi-language backend engineering standard covering Java, Go, Node, Python, and Rust API contracts, idempotency, SQL injection and attack defense, RBAC multi-tenant authorization, captcha anti-abuse, caching and query optimization, dynamic multi-datasources, Redis distributed locks, Outbox/Saga/TCC distributed transactions, microservices resilience, HMAC Open APIs, and outbound call hardening. Use when designing backend services, reviewing API security, or running backend audits. 适用于企业级后端多语言接口设计、幂等防重、防 SQL 注入与 RBAC 鉴权、验证码防刷、分布式锁与事务、多数据源及开放接口审计。
- **标签**：`backend` · `api-design` · `idempotency` · `security` · `rbac` · `distributed-lock` · `distributed-transaction` · `microservices` · `open-api` · `qa`
- **参考文档**：[`references/api-contract-and-idempotency.md`](./skills/enterprise-backend-architect/references/api-contract-and-idempotency.md)、[`references/distributed-perf-and-datasources.md`](./skills/enterprise-backend-architect/references/distributed-perf-and-datasources.md)、[`references/openapi-and-external-calls.md`](./skills/enterprise-backend-architect/references/openapi-and-external-calls.md)、[`references/security-rbac-and-antifraud.md`](./skills/enterprise-backend-architect/references/security-rbac-and-antifraud.md)
- **配套脚本**：[`scripts/backend-enterprise-audit.mjs`](./skills/enterprise-backend-architect/scripts/backend-enterprise-audit.mjs)
- **上游权威源**：`https://github.com/hongmaple0820/scale-engine`、`https://github.com/hongmaple0820/skills`

#### `ops-telemetry-and-hygiene`（v1.3.0）
- **定位**：Full-stack analytics telemetry, observability, and production maintenance standard covering first-party multi-site Cloudflare Worker + KV visit counters (PV/UV/today/online presence, ?site= whitelist, read/write split), zero-backend static-page counters via Abacus public API with honest degradation, web/app event tracking schemas, privacy consent gates, RED/USE golden metrics, structured JSON logging with TraceID and PII masking, log rotation, batched DB partition sweeps, OSS orphan file cleanup, Redis TTL hygiene, and backup restore drills. Use when designing app/web analytics, self-hosted or serverless online/PV/UV counting, logging/alerting pipelines, or auditing production retention and cleanup scripts. 适用于网站与 App 全端事件埋点统计、自建多站点或零后端单文件页访问计数（PV/UV/今日/在线人数）、隐私合规、结构化日志 TraceID 与脱敏、运维告警、冷热归档、大表与孤儿文件清理及备份恢复演练。
- **标签**：`telemetry` · `analytics` · `logging` · `tracing` · `alerting` · `cleanup` · `retention` · `backup` · `operations` · `qa` · `cloudflare-worker` · `kv` · `online-presence` · `pv-uv` · `abacus` · `static-page` · `zero-backend` · `honest-degradation`
- **参考文档**：[`references/analytics-web-and-app.md`](./skills/ops-telemetry-and-hygiene/references/analytics-web-and-app.md)、[`references/logging-tracing-and-alerting.md`](./skills/ops-telemetry-and-hygiene/references/logging-tracing-and-alerting.md)、[`references/production-cleanup-and-maintenance.md`](./skills/ops-telemetry-and-hygiene/references/production-cleanup-and-maintenance.md)、[`references/self-hosted-stats-worker.md`](./skills/ops-telemetry-and-hygiene/references/self-hosted-stats-worker.md)、[`references/static-page-third-party-counters.md`](./skills/ops-telemetry-and-hygiene/references/static-page-third-party-counters.md)
- **配套脚本**：[`scripts/ops-telemetry-audit.mjs`](./skills/ops-telemetry-and-hygiene/scripts/ops-telemetry-audit.mjs)
- **随包模板**：[`templates/adopt-singlefile-stats-prompt.md`](./skills/ops-telemetry-and-hygiene/templates/adopt-singlefile-stats-prompt.md)、[`templates/adopt-stats-worker-prompt.md`](./skills/ops-telemetry-and-hygiene/templates/adopt-stats-worker-prompt.md)
- **上游权威源**：`https://github.com/hongmaple0820/scale-engine`、`https://github.com/hongmaple0820/skills`

---

## 3. 维护与迭代常用命令

```powershell
# 1. 脚手架创建新 Skill（自动登记 skills-catalog.json 并同步本索引）
node scripts/new-skill.mjs <skill-name> --title "<中文标题>" --desc "<用途说明>" --category "<分类>" --link-global

# 2. 同步本索引文档（修改 skills-catalog.json 或增删 references/scripts 后运行）
node scripts/skills-health.mjs --sync-index

# 3. 运行全量健康门禁 + 负向自测
node scripts/skills-health.mjs
node scripts/skills-health.mjs --negative-test

# 4. 核查 / 同步 ~/.agents/skills 全局目录联接
node scripts/link-skills.mjs --check
node scripts/link-skills.mjs
```
