# AGENTS.md — 鸿枫 Monorepo 协作与治理指南

本仓库采用 **Monorepo 三区物理隔离**：
1. **`packages/agent-skills/`**：可复用 AI Agent Skills 注册库与 `maple-skills` 插件（10 个核心技能，零 npm 依赖 ESM，遵循 `agentskills.io/v1`）。
2. **`apps/workflow-platform/`**：Python Skills & Workflow 平台 v2.0（`src/`、`templates/`、`data/`、`config/`、`tests/`、`docs/`）——维护 Agent Skills 时**严禁误改其既有 Python 业务代码与未提交修改**。
3. **`site/`**：纯净零构建官网（`index.html`、`site.css`、`site.js`、`releases.js`、`assets/`），与 `apps/workflow-platform/docs/` 物理隔离。

## 常用维护命令（Node >= 18）

- 新建 Skill 脚手架：`node packages/agent-skills/scripts/new-skill.mjs <skill-name> --desc "<一句话>" --category "<分类>"`
- 同步生成索引文档：`node packages/agent-skills/scripts/skills-health.mjs --sync-index`
- 全量健康门禁与负向自测：`node packages/agent-skills/scripts/skills-health.mjs` / `--negative-test`
- 打包安装双端插件与自检：`node packages/agent-skills/scripts/install-plugin.mjs --target antigravity --target claude`、`node packages/agent-skills/scripts/skills-discover.mjs --json`
- 全局技能目录精选瘦身：`node packages/agent-skills/scripts/curate-global-skills.mjs --apply --preset all --scale-config "<scale-engine>/.scale/skills.json"`
- 单项目审计：`node packages/agent-skills/skills/maple-dev-playbook/scripts/workspace-audit.mjs --root "<项目根目录>"`
- 发版防线 / Secrets / 双部署：`node scripts/release.mjs --dry-run --skip-tests`、`node scripts/setup-secrets.mjs --dry-run`、`node scripts/deploy-site.mjs --target both --dry-run`

## 工程铁律

1. **单一事实来源（SSOT）**：技能元数据登记在 `packages/agent-skills/skills-catalog.json`，`SKILLS_INDEX.md` 由 `--sync-index` 确定性生成，禁手改生成物。
2. **公私分层与零泄漏**：公开文本用 `<project-root>` 占位；本机隐私与通道覆盖放被 `.gitignore` 忽略的 `*.local.md` / `*.local.json`。
3. **上下文预算与双层 Eval**：`AGENTS.md <= 1,500 tokens`，`SKILL.md <= 160 行`、`description <= 1,024 字符`；每个 Skill 配 `evals/triggers.json`（召回 `>= 0.8`、误报 `0`）与 `evals/expected.json`。
4. **品牌与安全边界**：作者统一 `鸿枫 / hongmaple`（`author: hongmaple0820`，禁写 `huangmaple` / `黄枫`）；严禁写入 Token 或本机路径；未经用户确认禁 `git push` 或打标签。
