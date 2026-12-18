# Changelog / 更新日志

> 本项目遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/) 与语义化版本，标题格式固定为 `## <version> - YYYY-MM-DD`。  
> 官网更新日志视图：<https://hongmaple0820.github.io/skills/#changelog> · 未来规划见 [ROADMAP.md](ROADMAP.md)。

## 1.2.0 - 2026-12-18

### Added / 新增

- **零构建工程手册风双语官网（`docs/`）**：新增 `docs/index.html`、`docs/site.css`、`docs/site.js`、`docs/releases.js`，支持中英双语切换、浅/深双主题、7 个核心 Skill 目录、Antigravity / Claude Code 与双托管部署指南、`#roadmap` 状态筛选与 GitHub Milestones 只读同步、`<details>` FAQ、`390px` 窄屏兼容与公众号二维码灯箱。
- **三份开源 README 与路线图/日志**：补齐 `.github/README.md`、`.github/README.zh-CN.md`、`ROADMAP.md` 与 `CHANGELOG.md`，严格分列作者官网与项目官网。
- **CI-First 发版防线与双托管部署流水线（R12）**：新增 `scripts/release.mjs`、`release.ps1`、`scripts/release.test.mjs`、`scripts/deploy-site.mjs`、`deploy-site.ps1`、`scripts/setup-secrets.{mjs,cmd,test.mjs}`、`scripts/release-both.cmd`、`.github/workflows/release.yml`、`.github/workflows/pages.yml` 与 `.github/workflows/deploy-cloudflare-pages.yml`，固化「先本地轻量预检 → 推分支与 Tag 触发 CI → `waitCi` 等待绿灯 → `verifyGithubReleaseAssets` 核验 `SHA256SUMS.txt` 全量资产 → 最后发布且清理临时 `dist/`」；支持 GCM + PyNaCl 一键写入 Cloudflare Secrets 及 `push main` / `release-both` 双托管同步更新。

### Changed / 变更

- **技能升级**：`maple-dev-playbook` 升至 `v2.2.0`（补充 GitHub Pages + Cloudflare 双部署、`setup-secrets` + `release-both` 双端自动联动、CI-First + `SHA256SUMS.txt` 防线与绝对路径脚本交付并去重）；`open-source-release-surface` 升至 `v1.2.0`（模板升级 v2.4 扩充 R12 Secrets 初始化与双端联动，审计脚本新增 `plugin.json` 三方版本校验与 `r12-release-guard` 负向拦截）。

## 1.1.0 - 2026-12-18

### Added / 新增

- 新增 `computer-use-and-e2e` 与 `agentic-workflow-and-swarm` 两项核心 Skill 及各自静态审计脚本，补齐 7 个 Skill 的触发 + 行为双层 Eval。
- 新增 `plugin.json`、`.claude-plugin/plugin.json`、`scripts/install-plugin.mjs`、`scripts/skills-discover.mjs`、`scripts/curate-global-skills.mjs`（支持 `--preset agents|codex|migrated|all`）与 `.github/workflows/ci.yml`。
- 采用双轨 **Maple Skills Community License v2.0**，完成公私分层（`*.local.*` gitignored）与零本机路径泄漏门禁，发布首个 GitHub Release `v1.1.0`。
