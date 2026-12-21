# Changelog / 更新日志

> 本项目遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/) 与语义化版本，标题格式固定为 `## <version> - YYYY-MM-DD`。  
> 官网更新日志视图：<https://hongmaple0820.github.io/skills/#changelog> · 未来规划见 [ROADMAP.md](ROADMAP.md)。

## 1.2.2 - 2026-12-22

### Added / 新增

- **前端启动态（开机加载动画）规范与第 9 项审计**：`fe-design-discipline` 参考文档新增「启动态三段式：Splash → 骨架屏 → 真实内容」章节（单源片段 + 构建期占位符注入、`MIN_VISIBLE_MS` 最短展示、三通道跳过、满时长无条件交接、rAF 节流兜底定时器、双语阶段文案、`is-leaving` 交接与 `data-booting` 清理、z-index 分层与 flex 居中坑位、7 条 CI 契约清单），反模式清单补充 4 类启动屏反模式（无限干等 logo、以接口就绪为退出条件、splash 与骨架不同构、多入口各写一套）与「无头截图假阳性」两节（`--window-size` 被最小宽度覆盖导致误判横向溢出、动画中途截图误判错位）。随包审计脚本扩充至 **9 项检查**，新增 `boot-splash-contract`（检出启动屏时校验跳过通道、`MIN_VISIBLE_MS >= 1000`、按时间强制交接与收尾移除），坏样本与 `--negative-test` 同步扩至 9/9。
- **全平台安装/更新/卸载与部署发版规范**：`open-source-release-surface` 新增 `references/install-lifecycle-and-release.md`，覆盖 CLI 全局默认与 Raw-Mode TUI、Windows/macOS/Linux 桌面安装包签名与公证、Android/iOS/HarmonyOS 与小程序上架、Web 双托管与容器部署、i18n 与归档留存。

### Changed / 变更

- **技能升级**：`fe-design-discipline` 升至 `v2.2.0`（八条铁律第 4 条重写为「启动态三段式与加载纪律」，审计脚本 8→9 项，触发 Eval 补充开机动画场景并保持 7/7 召回、零误报）；`open-source-release-surface` 参考文档表补充安装生命周期入口。

## 1.2.1 - 2026-12-19

### Added / 新增

- **R7 满血交互式 CLI 全生命周期**：新增 `scripts/lib/cli-ux.mjs`、`scripts/update-plugin.mjs` 与 `scripts/uninstall-plugin.mjs`；无参数 `npx @hongmaple0820/maple-skills` 在 TTY 自动进入带品牌横幅的交互菜单（安装 / 更新 / 诊断发现 / 整理去重 / 安全卸载 / 退出），`install` 补充 `[1/3]`–`[3/3]` 步骤与社群页脚，非 TTY 与 `--json` 保持纯净机器输出，配套 `scripts/cli-ux.test.mjs` 单测并接入 CI。
- **R11 子包产物路径零泄漏审计**：`release-surface-audit.mjs` 新增 `r11-subpackage-hygiene` 核查，扫描 `packages/*/dist` 确保无硬编码本机开发路径。

### Changed / 变更

- **实战经验沉淀**：`maple-dev-playbook` 升至 `v2.3.0`（补充 Windows 并行测试/钩子 `git ETIMEDOUT` 单次 spawn 规避模式与 SemVer Tag 不可变纪律）；`open-source-release-surface` 升至 `v1.3.0`（补充独立子包 `portable` 离线运行时兜底、R7 CLI 全生命周期与首屏 30 秒宿主速查表规范）。

## 1.2.0 - 2026-12-18

### Added / 新增

- **Monorepo 分层与零构建工程手册风双语官网（`packages/` + `apps/` + `site/`）**：采用 Monorepo 三区隔离结构（`packages/agent-skills/`、`apps/workflow-platform/`、`site/`），并将公网静态官网（`site/index.html`、`site/site.css`、`site/site.js`、`site/releases.js`）与平台内部文档物理隔离，支持中英双语切换、浅/深双主题、10 个核心 Skill 目录、Antigravity / Claude Code 与双托管部署指南、`#roadmap` 状态筛选与 GitHub Milestones 只读同步、`<details>` FAQ、`390px` 窄屏兼容、回到顶部与公众号二维码灯箱。
- **企业级后端与全栈运维两大新 Skill**：新增 `enterprise-backend-architect`（多语言分层、四层幂等、防 SQL 注入与 RBAC/多租户、验证码防轰炸、缓存/多数据源、Redis 分布式锁、Outbox/Saga/TCC、微服务韧性、HMAC 开放接口与外部调用加固，配 6 项静态审计与负向自测）与 `ops-telemetry-and-hygiene`（网站/App 全端统计埋点、结构化日志 TraceID 脱敏、RED/USE 告警、生产大表/OSS/Redis/容器清理与 3-2-1 备份恢复演练，配 5 项静态审计与负向自测）。
- **三份开源 README 与路线图/日志**：补齐 `.github/README.md`、`.github/README.zh-CN.md`、`ROADMAP.md` 与 `CHANGELOG.md`，严格分列作者官网与项目官网。
- **npm CLI 分发（`@hongmaple0820/maple-skills`）与 Monorepo CI-First 发版防线（R12）**：在 `packages/agent-skills/` 新增 `package.json`、`bin/maple-skills.mjs`（支持 `install` / `discover` / `health` / `curate` / `list` / `doctor`、`--json`、`--version`、`NO_COLOR`）与双语包文档；`scripts/release.mjs` 与 `release.ps1` 支持 `--mode split|github|npm-only|pack` 与 `--scope`，固化「本地 `npm pack` 预检 → 推 `main` 与 `v<ver>` Tag 触发 CI → `waitCi` 等绿灯 → `verifyGithubReleaseAssets` 核验 `SHA256SUMS.txt` → 执行 `npm publish --access public` → 清理临时 `dist/`」；双托管站点部署（`site/`）支持 GitHub Pages 与 Cloudflare Pages + `setup-secrets` 一键写入。

### Changed / 变更

- **技能升级**：`maple-dev-playbook` 升至 `v2.2.0`（补充 GitHub Pages + Cloudflare 双部署、`setup-secrets` + `release-both` 双端自动联动、CI-First + `SHA256SUMS.txt` 防线与绝对路径脚本交付并去重）；`fe-design-discipline` 升至 `v2.0.0`（补充多端适配、回顶/吸底、防连点锁、骨架屏与前端安全防爬，审计脚本扩充至 8 项检查）；`open-source-release-surface` 升至 `v1.2.0`（模板升级 v2.4 扩充 R12 Secrets 初始化与双端联动，审计脚本新增 `plugin.json` 三方版本校验与 `r12-release-guard` 负向拦截）。

## 1.1.0 - 2026-12-18

### Added / 新增

- 新增 `computer-use-and-e2e` 与 `agentic-workflow-and-swarm` 两项核心 Skill 及各自静态审计脚本，补齐 7 个 Skill 的触发 + 行为双层 Eval。
- 新增 `plugin.json`、`.claude-plugin/plugin.json`、`scripts/install-plugin.mjs`、`scripts/skills-discover.mjs`、`scripts/curate-global-skills.mjs`（支持 `--preset agents|codex|migrated|all`）与 `.github/workflows/ci.yml`。
- 采用双轨 **Maple Skills Community License v2.0**，完成公私分层（`*.local.*` gitignored）与零本机路径泄漏门禁，发布首个 GitHub Release `v1.1.0`。
