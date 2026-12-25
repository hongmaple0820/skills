# Roadmap / 路线图

> **Current Version / 当前版本**：`v1.3.0` · **Updated / 更新日期**：`2026-12-25`  
> 官网交互式路线图与 GitHub Milestones 镜像：<https://hongmaple0820.github.io/skills/#roadmap>  
> 已上线变更统一归档于 [CHANGELOG.md](CHANGELOG.md)。

## Now（进行中）

- **全双语零构建官网与 CI-First 发版闭环 / Zero-Build Bilingual Portal & CI-First Release**（`[WIP]` / active）：上线工程手册风官网（`site/index.html`），并固化 GitHub Pages 与 Cloudflare（`cf` CLI / `wrangler`）双托管自动部署与自定义域名校验。
- **跨平台全局技能目录防反弹治理 / Idempotent Multi-Root Skill Hygiene**（`[WIP]` / active）：完善 `curate-global-skills.mjs --preset all` 与客户端同步冲突隔离，守护宿主的上下文预算。

## Next（近期规划）

- **Skill 双层 Eval 语义评测增强 / Semantic Model-in-the-Loop Skill Evals**（`[PLAN]` / planned）：在零依赖词法基准外接入可选 CLI/API 语义评测变体（A/B 对比 `overallScore` 回归），联动 `scale prompt eval`。
- **2K 宣传片纯静态配置检查模式 / Offline Metadata Check for `promo-video-2k`**（`[DONE]` / released，v1.3.0）：`promo-qa-check.mjs --timeline` 已支持无 `ffmpeg` 的时间轴连续性/双轨文案/配音区间/编码参数静态校验，并补齐坏样本行为 Eval。

## Later（远期演进）

- **多宿主一键在线安装器与遥测面板 / Multi-Host Installer & Skill Telemetry**（`[PLAN]` / planned）：结合 `.scale/skills.lock.json` 与 GitHub Releases 资产校验，提供跨端零配置拉取与版本锁定。
