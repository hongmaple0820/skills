# `@hongmaple0820/maple-skills` · Agent Skills Plugin (`packages/agent-skills`)

> **作者**：鸿枫 / [hongmaple](https://scale-os.hongmaple.top/) · **主仓**：[github.com/hongmaple0820/skills](https://github.com/hongmaple0820/skills)  
> **许可证**：[Maple Skills Community License v2.0](LICENSE)（制品免费含商用 · 源码商用需授权）

遵循 `agentskills.io/v1` 的零 npm 依赖（Node >= 18）工程技能套件，当前包含 **10 个核心 Skill**，打包为 `maple-skills` 跨宿主插件。详见 [SKILLS_INDEX.md](SKILLS_INDEX.md)。

## 常用命令（在仓库根目录执行）

```bash
# 打包并安装到 Antigravity 与 Claude Code
node packages/agent-skills/scripts/install-plugin.mjs --target antigravity --target claude

# 多宿主可发现性与仓库全量健康门禁（含两层 Eval 与零路径泄漏扫描）
node packages/agent-skills/scripts/skills-discover.mjs --json
node packages/agent-skills/scripts/skills-health.mjs
node packages/agent-skills/scripts/skills-health.mjs --negative-test

# 单包与全仓开源发布面合规审计
node packages/agent-skills/skills/open-source-release-surface/scripts/release-surface-audit.mjs --root .
```
