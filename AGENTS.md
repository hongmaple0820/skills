# AGENTS.md — 鸿枫个人 Skills 仓库协作与治理指南

本仓库包含两套互不干扰的资产：
1. **Python Skills Platform v2.0**（既有核心：`src/`、`templates/`、`data/`、`tests/`、`scripts/*.py`）——保持向后兼容，维护 Agent Skills 时**禁止改动既有 Python 代码与测试**。
2. **个人可复用 Agent Skills 注册库与 `maple-skills` 插件**（`skills/<skill-name>/SKILL.md` + `skills-catalog.json` + `SKILLS_INDEX.md` + `plugin.json` + `.claude-plugin/plugin.json` + `scripts/*.mjs`）——遵循 `agentskills.io/v1`，当前收录 7 个核心技能。

## 常用维护命令（零外部 npm 依赖，Node >= 18）

- 新建 Skill 脚手架：`node scripts/new-skill.mjs <skill-name> --desc "<一句话用途>" --category "<分类>" [--tags a,b]`
- 同步生成索引文档：`node scripts/skills-health.mjs --sync-index`
- 全量健康门禁（含两层 Eval 与泄漏扫描）：`node scripts/skills-health.mjs`（支持 `--json`）
- 门禁负向自测：`node scripts/skills-health.mjs --negative-test`
- 打包并安装插件（Antigravity / Claude Code）：`node scripts/install-plugin.mjs --target antigravity --target claude`
- 跨宿主可发现性自检：`node scripts/skills-discover.mjs --json`
- 清理 `~/.agents/skills` 旧联接：`node scripts/link-skills.mjs --unlink`
- 全局技能精选瘦身（多宿主无损可逆归档，支持 `--preset agents|codex|migrated|all` 与 `--restore`）：`node scripts/curate-global-skills.mjs --apply --preset all --scale-config "<scale-engine>/.scale/skills.json"`
- 单项目只读巡检：`node skills/maple-dev-playbook/scripts/workspace-audit.mjs --root "<项目根目录>"`

## 新增 / 迭代 Skill 铁律

1. **单一事实来源（SSOT）**：所有技能元数据登记在 `skills-catalog.json`，`SKILLS_INDEX.md` 由 `skills-health.mjs --sync-index` 确定性生成，**禁止手改生成物**。
2. **公私分层与零泄漏**：公开技能用 `<project-root>` 占位；本机路径、闭源台账与私有通道规则放入被 `.gitignore` 忽略的 `*.local.md` / `*.local.json`。
3. **上下文预算与双层 Eval**：`AGENTS.md <= 1,500 tokens`，`SKILL.md <= 160 行`、`description <= 1,024 字符`；每个 Skill 配 `evals/triggers.json`（召回率 `>= 0.8`、误报 `0`）与 `evals/expected.json` 行为门禁。
4. **脚本与品牌安全**：随包脚本坚持零依赖 ESM、`node --check` 必过；作者统一 `鸿枫 / hongmaple`（`author: hongmaple0820`，禁写 `huangmaple` / `黄枫`）；严禁写入 Token、密钥或本机隐私凭据。
5. **发布边界**：未经用户明确指令，禁止 `git push`、打标签或改动既有 Python 业务代码。
