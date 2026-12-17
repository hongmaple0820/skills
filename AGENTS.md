# AGENTS.md — 鸿枫个人 Skills 仓库协作与治理指南

本仓库（`E:\project\maple\skills`）包含两套互不干扰的资产：
1. **Python Skills Platform v2.0**（既有核心：`src/`、`templates/`、`data/`、`tests/`、`scripts/*.py`）——保持向后兼容，维护 Agent Skills 时**禁止改动既有 Python 代码与测试**。
2. **个人可复用 Agent Skills 注册库**（`skills/<skill-name>/SKILL.md` + `skills-catalog.json` + `SKILLS_INDEX.md` + `scripts/*.mjs`）——遵循 `agentskills.io/v1`，面向全项目群持续沉淀与迭代。

## 常用维护命令（零外部 npm 依赖，Node >= 18）

- 新建 Skill 脚手架：`node scripts/new-skill.mjs <skill-name> --desc "<一句话用途>" --category "<分类>" [--tags a,b] [--link-global]`
- 同步生成索引文档：`node scripts/skills-health.mjs --sync-index`
- 全量健康门禁：`node scripts/skills-health.mjs`（支持 `--json`）
- 门禁负向自测：`node scripts/skills-health.mjs --negative-test`
- 同步全局目录联接（`~/.agents/skills/<name>`）：`node scripts/link-skills.mjs`（只读核查加 `--check`）
- 单项目只读巡检：`node skills/maple-dev-playbook/scripts/workspace-audit.mjs --root "<项目根目录>"`

## 新增 / 迭代 Skill 铁律

1. **单一事实来源（SSOT）**：所有技能元数据登记在 `skills-catalog.json`，`SKILLS_INDEX.md` 由 `skills-health.mjs --sync-index` 确定性生成，**禁止手改生成物**。
2. **上下文预算**：本文件与各 Skill 的 `SKILL.md` 保持精炼（`AGENTS.md <= 1,500 tokens`，`SKILL.md <= 160 行`），长篇细则拆入 `references/*.md` 按需加载。
3. **脚本与门禁**：随包脚本坚持零依赖 ESM、`node --check` 必过、支持 `--json`；改完必跑 `skills-health.mjs` 与 `--negative-test`。
4. **品牌与安全**：作者统一 `鸿枫 / hongmaple`（`author: hongmaple0820`，禁写 `huangmaple` / `黄枫`）；严禁写入 Token、密钥或本机隐私凭据。
5. **发布边界**：未经用户明确指令，禁止 `git push`、打标签或改动既有 Python 业务代码。
