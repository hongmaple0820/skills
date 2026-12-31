# Frequently Asked Questions / 常见问题解答（FAQ）

> **官网交互版 FAQ**：<https://hongmaple0820.github.io/skills/#faq> · **实用教程**：[TUTORIALS.md](TUTORIALS.md)  
> **许可协议**：[Maple Skills Community License v2.0](LICENSE) · **商业授权**：`2496155694@qq.com`

---

### 1. Maple Skills 包含几个 Skill？各管什么？ / What is inside Maple Skills?
共包含 **11 个零依赖工程 Skill**（均带 `SKILL.md`、参考手册与静态门禁/Eval）：
1. `maple-dev-playbook`（跨项目研发全流程、发版防线与双托管部署）
2. `computer-use-and-e2e`（跨系统电脑控制 UIA/SoM、Windows 原生 CUA 安全与 OSWorld 后置状态 E2E）
3. `agentic-workflow-and-swarm`（ACI 分层检索、全双工与注意力台账、三层记忆采纳闭环、动态 Profile/棘轮与反 MAST Swarm）
4. `fe-design-discipline`（去 AI 味美学、三档动效物理红线与去 AI 腔文案、360px/390px 多端交互、双语内容驱动折叠、开机骨架屏与安全信任面隔离）
5. `multi-provider-architect`（L1/L2/L3 能力分级、降级链交集校验与跨进程烟测）
6. `enterprise-backend-architect`（多语言 API、四层幂等、防注入/RBAC、分布式锁/事务与 HMAC 开放接口）
7. `ops-telemetry-and-hygiene`（Web/App 统计埋点、TraceID 日志脱敏、RED/USE 告警与生产清理/备份演练）
8. `open-source-release-surface`（开源发布面 R1–R13 合规规范与自动化门禁）
9. `promo-video-2k`（2K QHD CDP 录屏、GPU NVENC 与双轨 TTS 成片质检）
10. `code-motion-video`（沙箱 SVG/Canvas 动效与高清中文信息图）
11. `enterprise-charter-bootstrap`（企业级仓库宪章 AGENTS.md、动态画像、棘轮基线与四态 ADR 一键初始化与体检）

Inside `packages/agent-skills/skills/`, Maple Skills ships **11 zero-dependency skills** covering end-to-end delivery, cross-OS computer use & E2E, full-duplex & Anti-MAST agentic swarms, frontend UX/motion/copy & security, multi-provider resilience, enterprise backend architecture, full-stack telemetry/ops hygiene, open-source R1–R13 release surfaces, enterprise charter bootstrapping, 2K promo video QA, and code-motion graphics.

---

### 2. 这个仓库与 `scale-engine` 是什么关系？ / How does Maple Skills relate to `scale-engine`?
`maple/skills` 是独立、零 npm 依赖的 `@hongmaple0820/maple-skills` 工程技能与静态门禁包（`packages/agent-skills/`）加 Python Skills Workflow 平台（`apps/workflow-platform/`）；`scale-engine` 则是可执行 TypeScript 治理引擎（GateCatalog、Shield Hooks、Orchestrator、Cortex）。两者均采用鸿枫双轨许可与 R1–R13 发布面标准，并通过同样的 Cloudflare / GitHub 双托管流水线联动。

Maple Skills is a standalone zero-dependency skill & audit suite packaged as `@hongmaple0820/maple-skills` (plus the Python workflow platform), whereas `scale-engine` is the executable TypeScript governance engine. Both follow the same R1–R13 standards and release pipelines.

---

### 3. 运行时是否需要联网或 LLM API Key？ / Does it require internet access or API keys?
**Agent Skills 插件包与所有静态门禁脚本 100% 离线零依赖运行**（只需 Node.js `>= 18`），不上传代码也不需要任何 API Key。仅在执行 GitHub Release / GitHub Pages / Cloudflare Pages 线上发布或浏览器访问外部 API（Milestones / 留言板 / Vercount 与第一方统计 Worker `stats.hongmaple.top`）时才发起公开网络请求。

The plugin, CLI (`doctor`/`discover`/`install`), and all static audit scripts work 100% offline with zero npm dependencies and zero API keys required. Network access is only used during remote release/deploy commands or optional client-side mirrors on the website.

---

### 4. 支持哪些 AI 宿主与安装方式？ / Which agent hosts are supported?
原生支持 **Antigravity**（写入 `~/.gemini/config/plugins/maple-skills`）与 **Claude Code**（写入 `~/.claude/skills/<id>`），也支持通用 `~/.agents/skills`。可通过 `npx @hongmaple0820/maple-skills install`、`npm install -g @hongmaple0820/maple-skills` 或在本地仓库运行 `node packages/agent-skills/scripts/install-plugin.mjs` 安装。

Supports Antigravity, Claude Code, and `~/.agents/skills` via `npx @hongmaple0820/maple-skills install`, global npm install, or local `install-plugin.mjs`.

---

### 5. 为什么强调 CI-First 发版与 `SHA256SUMS.txt` 核验？ / Why CI-First release guards?
先在本地用 `npm pack` 做白名单与体积预检（早失败），再推分支与 Tag 触发 GitHub Actions 云端产包；`waitCi` 默认开启，待 CI 绿灯且拉取 Release `SHA256SUMS.txt` 逐项核对通过后才允许 `npm publish`，彻底避免「npm 已发但 GitHub Release 资产还没生成导致 404」的时间窗口。

CI-first ordering runs lightweight preflight locally, pushes tag to trigger GitHub Actions, waits for CI (`waitCi`), verifies every asset inside `SHA256SUMS.txt`, and only then publishes to npm — eliminating broken 404 release links.

---

### 6. 官网同时支持 GitHub Pages 与 Cloudflare Pages 吗？ / Does the website support both hosts?
支持。静态官网物理隔离在 `site/` 目录（零构建、不引入打包框架），仓库同时配置了 `.github/workflows/pages.yml` 与 `.github/workflows/deploy-cloudflare-pages.yml`，本机脚本 `scripts/deploy-site.mjs` / `scripts/release-both.cmd` 默认在无 Wrangler 配置时优先调用 `cf` CLI，有 `wrangler.toml`/`wrangler.jsonc` 时走 `wrangler`，并支持 `--domain` 与 `--pages-domain` 分开绑定自定义域名。

Yes. `site/` is an isolated zero-build portal deployed automatically to GitHub Pages and Cloudflare Pages (via `setup-secrets.cmd` + `wrangler-action@v3` in CI, or `cf` CLI locally unless a Wrangler config file exists).

---

### 7. 个人与企业商用授权边界是什么？ / What is the dual-track license boundary?
遵循 **Maple Skills Community License v2.0**（见 [LICENSE](LICENSE)）：
- **制品免费（含商用）**：个人与企业内部直接使用发布的 npm 包、插件与网站产物完全免费；
- **源码商用付费**：对源码进行商业再分发、二次包装售卖或白标托管须联系 `2496155694@qq.com` 取得书面授权；
- **署名义务**：两种情形均需保留 `Copyright 2026 鸿枫 (hongmaple)` 与上游仓库链接。

Under Community License v2.0, published plugin packages and artifacts are free for personal and commercial internal use; commercial source redistribution or white-labeling requires written authorization from `2496155694@qq.com`.

---

### 8. 如何卸载、排查故障或查看全套教程？ / How to uninstall, troubleshoot, or learn more?
- 查看环境诊断：`npx @hongmaple0820/maple-skills doctor --json` 或 `node packages/agent-skills/scripts/skills-health.mjs`。
- 卸载/清理冗余：`npx` / 本地仅在显式运行安装脚本时更新宿主目录；如需清理跨平台重复技能，运行 `node packages/agent-skills/scripts/curate-global-skills.mjs --apply --preset all`。
- 教程入口：[TUTORIALS.md](TUTORIALS.md) 或官网 `#learn`。

---

### 9. 开源版 Maple Skills 与闭源商业版 Maple Skills Pro 有什么区别？ / Free vs Pro Edition?
开源版 **Maple Skills** 持续免费、完整、不阉割核心工程能力（11 项技能 + 零依赖静态审计），适合所有开发者日常研发与开源发布面治理。商业闭源版 **Maple Skills Pro v2.0** 是独立重写的高阶交付操作系统（18 项技能 + 15 套可执行审计引擎 + 24 宿主矩阵 + Markdown 交付报告导出 + Ed25519 离线授权），进一步覆盖九阶段闭环、功能歧义审计、小程序/游戏多平台适配、前端工艺与去技术泄露、品牌灵魂与架构 ADR、部署与内网穿透安全、真实统计与 Hub 降级、反脆 E2E 门禁、法律声明矩阵及 OPC/FDE 经营交付。Pro 版不会内置或自动引入到开源工作流中。咨询：[scale-os.hongmaple.top](https://scale-os.hongmaple.top/) · `2496155694@qq.com` · 微信 `mapleCx330`。

Open-source Maple Skills remains complete and free (11 skills). Maple Skills Pro v2.0 is a separate closed-source commercial lifecycle suite (18 skills, 15 audit engines, 24-host matrix, Markdown delivery reports, offline Ed25519 licensing) covering end-to-end product shipping, anti-ambiguity, multi-form/game parity, FE craft, brand/arch tradeoffs, deploy/tunnel security, analytics/Hub, E2E gates, legal compliance, and OPC/FDE operations. It is never auto-imported into open-source workflows. Inquiries: `2496155694@qq.com`.
