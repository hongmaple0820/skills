# Tutorials / 实用教程（中英双语）

> **作者**：鸿枫 / [hongmaple](https://scale-os.hongmaple.top/) · **项目官网**：<https://hongmaple0820.github.io/skills/#learn>  
> **许可证**：[Maple Skills Community License v2.0](LICENSE)（制品免费含商用 · 源码商用需书面授权）

本教程按真实使用场景组织，每节包含**前置条件、可复制命令、预期结果与注意事项 / 回滚方式**。所有本地路径均以 `<project-root>` 占位符表示。

---

## 1. 5 分钟上手：双宿主安装与环境体检（npx / 本地仓）

- **前置条件**：Node.js `>= 18`；目标机器已使用 Antigravity 或 Claude Code（可选）。
- **可复制命令**：

```bash
# 方式 A：通过 npm 一键安装插件到 Antigravity 与 Claude Code
npx @hongmaple0820/maple-skills install --target antigravity --target claude
npx @hongmaple0820/maple-skills discover --json
npx @hongmaple0820/maple-skills doctor --json

# 方式 B：在克隆的仓库目录 <project-root> 内执行
cd <project-root>
node packages/agent-skills/scripts/install-plugin.mjs --target antigravity --target claude
node packages/agent-skills/scripts/skills-discover.mjs --json
```

- **预期结果**：
  - Antigravity 宿主目录写入完整插件包（含 `plugin.json`、`skills/`、双语包 `README` 与 `assets/`）；
  - Claude Code 宿主目录写入全部 10 个核心 Skill；
  - `discover --json` 输出 `discoveredCount: 10`，`doctor --json` 返回 `ok: true`。
- **注意事项 / 回滚**：如需在不动真实宿主目录的情况下预演，先加 `--check --json`（如 `npx @hongmaple0820/maple-skills install --check --json`）。

---

## 2. 执行 10 个核心 Skill 的静态审计与负向自测

- **前置条件**：Node.js `>= 18`，当前目录位于 `<project-root>` 或待审计的目标业务仓库。
- **可复制命令**：

```bash
cd <project-root>

# 全量技能健康门禁（frontmatter / 词法触发与行为双层 Eval / 零泄漏）
node packages/agent-skills/scripts/skills-health.mjs
node packages/agent-skills/scripts/skills-health.mjs --negative-test

# 对任意目标仓库 <target-repo> 分别跑开源发布面、前端设计与后端运维门禁
node packages/agent-skills/skills/open-source-release-surface/scripts/release-surface-audit.mjs --root <target-repo>
node packages/agent-skills/skills/fe-design-discipline/scripts/fe-design-audit.mjs --root <target-repo>
node packages/agent-skills/skills/enterprise-backend-architect/scripts/backend-enterprise-audit.mjs --root <target-repo>
node packages/agent-skills/skills/ops-telemetry-and-hygiene/scripts/ops-telemetry-audit.mjs --root <target-repo>
```

- **预期结果**：每条审计命令返回退出码 `0`；每个 `--negative-test` 确认故意构造的脏样本被精准拦截（证明门禁不是摆设）。
- **注意事项 / 修复**：若 `release-surface-audit.mjs` 报错 `R1/R2/R6/R9/R10/R12`，先执行 `node scripts/build-site-docs.mjs` 与 `node packages/agent-skills/scripts/build-package-docs.mjs` 重建同步产物后再重跑。

---

## 3. CI-First 发版与双托管站点同步（GitHub Pages + Cloudflare Pages）

- **前置条件**：已安装 Git 与 `gh` CLI 并登录（`gh auth status`）；若启用 Cloudflare Pages 自动部署，仓库已通过 `scripts/setup-secrets.mjs` 写入 `CLOUDFLARE_API_TOKEN` 与 `CLOUDFLARE_ACCOUNT_ID`。
- **可复制命令**：

```bash
cd <project-root>

# 1. 发版单测与 CI-First 演练（先本地打包预检，不直接盲发 npm）
node --test --test-reporter=spec scripts/release.test.mjs scripts/setup-secrets.test.mjs scripts/site-contract.test.mjs
node scripts/release.mjs --dry-run --skip-tests

# 2. Cloudflare Secrets 一键初始化预演与双端部署预演（无 Wrangler 走 cf CLI）
node scripts/setup-secrets.mjs --dry-run
node scripts/deploy-site.mjs --target both --project maple-skills --domain skills.hongmaple.top --dry-run
```

- **预期结果**：`release.mjs --dry-run` 按 `pack preflight -> push tag -> waitCi -> verify SHA256SUMS.txt -> npm publish` 顺序演练通过，并自动清理临时 `dist/`；`deploy-site.mjs` 分别输出 GitHub Pages 与 Cloudflare 路径。
- **注意事项 / 回滚**：若 `npm publish` 遇到 `EOTP`（npm 2FA），在交互终端传入当次动态口令 `--otp <6位验证码>` 重跑 `node scripts/release.mjs --mode npm-only --otp <6位验证码>`；切勿使用 `--no-wait-ci` 绕开 GitHub Release 校验。

---

## 4. 多宿主全局目录去重治理与 Python Workflow 平台

- **前置条件**：使用全局目录时先备份自定义本地 Skill；运行工作流平台需 Python `>= 3.12`。
- **可复制命令**：

```bash
cd <project-root>

# 全局技能目录幂等整理（dry-run 预览后 --apply 执行）
node packages/agent-skills/scripts/curate-global-skills.mjs --preset all
node packages/agent-skills/scripts/curate-global-skills.mjs --apply --preset all

# Python Skills Workflow Platform v2.0
cd <project-root>/apps/workflow-platform
python -m pip install -r requirements.txt
python -m pytest tests -q
```

- **预期结果**：`curate-global-skills.mjs` 清理冗余副本并保留白名单；`pytest tests -q` 全部测试通过。
- **注意事项 / 恢复**：`curate-global-skills` 会将隔离的重复目录归档到外部缓存区，如需恢复可对照输出路径还原，避免宿主上下文窗口过载。

---

## English Quick Guide (5-Minute Overview)

1. **Install dual-host plugin**: `npx @hongmaple0820/maple-skills install --target antigravity --target claude` then verify with `npx @hongmaple0820/maple-skills doctor --json`.
2. **Audit your repo**: run `skills-health.mjs`, `release-surface-audit.mjs --root <target-repo>`, `fe-design-audit.mjs --root <target-repo>`, `backend-enterprise-audit.mjs --root <target-repo>`, and `ops-telemetry-audit.mjs --root <target-repo>` (plus `--negative-test` to prove every gate fails on dirty fixtures).
3. **CI-First Release & Dual Hosting**: run `node scripts/release.mjs --dry-run --skip-tests` for `pack -> tag -> waitCi -> SHA256SUMS.txt -> npm publish` validation, and `node scripts/setup-secrets.mjs --dry-run` / `node scripts/deploy-site.mjs --target both --dry-run` for GitHub Pages + Cloudflare Pages (`cf` CLI by default when no Wrangler config exists).
