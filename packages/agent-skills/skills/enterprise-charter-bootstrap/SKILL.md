---
name: enterprise-charter-bootstrap
description: Bootstraps an enterprise repository charter (AGENTS.md <= 1,500 tokens), dynamic .scale/workflow.profile.json preset, Ratchet baseline (.scale/engineering-standards.json + baseline), 4-state ADR lifecycle scaffolding, and lefthook pre-commit checks without overwriting existing user-owned AGENTS.md. Use when bootstrapping a new repo charter, initializing enterprise coding standards, scaffolding AGENTS.md and workflow.profile.json, or auditing charter readiness and Ratchet baseline health. 适用于新建或改造仓库时一键初始化企业级工程宪章（AGENTS.md）、项目画像配置、棘轮基线、四态 ADR 目录与预提交门禁，并执行宪章合规体检。
license: SEE LICENSE IN LICENSE
compatibility: Node.js 18+（零 npm 依赖，支持任意 agentskills.io 兼容宿主与 SCALE Engine）
metadata:
  author: hongmaple0820
  version: "1.0.0"
  homepage: https://scale-os.hongmaple.top/
  standard: agentskills.io/v1
---

# enterprise-charter-bootstrap

面向全栈 Web、桌面原生、AI Agent 与多语言后端仓库的一键企业级工程宪章初始化与体检技能，消除新仓库从零拼凑 `AGENTS.md`、动态编排画像与棘轮基线的熵增。

## 1. 五步初始化闭环

1. **识别项目画像（6 种内置预设）**：按仓库特征识别 `web-app`、`desktop-native`、`agent-runtime`、`backend-service`、`static-site` 或 `monorepo`，写入 `.scale/workflow.profile.json`（含 `intentOverlays`、`riskEscalation` 与 `patches`）。
2. **生成精简企业级 `AGENTS.md`（<= 1,500 tokens）**：复用随包模板 `templates/AGENTS.enterprise-template.md`，收口四大架构公理（`Widest First` / `Minimal Entropy` / `Correct by Construction` / `Capability Seams`）、Anti-Slop 边界信任铁律、高信噪比测试纪律与安全红线；**若仓库已存在用户自管 `AGENTS.md`，严禁静默覆盖**。
3. **锁定 Ratchet 棘轮基线**：初始化 `.scale/engineering-standards.json`（`mode: "block"` + `ratchet.enabled: true` + `enforcePerFileCounts: true` + `experimental/soak/blocking` 三态成熟度表）与 `.scale/engineering-standards-baseline.json`，实现“存量旧债只减不增、新增违规立刻阻断”。
4. **建好四态 ADR 与升级指南骨架**：规划 `.agents/notes/{proposed,implemented,rejected,archived}/`（强制 `## Alternatives considered`）与破坏性变更 `<= 500` 词即时升级指南；同步接入 `lefthook` 或 pre-push 类型检查，严禁 `--no-verify`。
5. **实跑宪章体检门禁**：执行 `scripts/charter-bootstrap-audit.mjs` 验证预算、核心条款、Profile 结构、棘轮配置与零 AI 腔文案全绿后方可交付。

## 2. 按需加载参考文档与模板

| 任务场景 | 加载文件 |
| :--- | :--- |
| 6 大项目画像矩阵、棘轮三态成熟度、四态 ADR 与 Anti-Slop 宪章细则 | `references/charter-and-ratchet-blueprint.md` |
| **可复用的精简企业级 `AGENTS.md` 工程宪章模板（<= 1,500 tokens）** | `templates/AGENTS.enterprise-template.md` |

## 3. 随包零依赖宪章初始化与体检脚本（6 项检查）

支持只读体检、非破坏性一键初始化（绝不覆盖已有 `AGENTS.md`）与内置负向自测：

```bash
# 只读宪章与棘轮体检
node scripts/charter-bootstrap-audit.mjs --root "<project-root>"
node scripts/charter-bootstrap-audit.mjs --root "<project-root>" --json

# 非破坏性初始化（自动探测或显式指定画像，跳过已有用户文件）
node scripts/charter-bootstrap-audit.mjs --root "<project-root>" --init --profile agent-runtime --name "<ProjectName>"

# 运行 6 项门禁负向自测（验证脏样本精准阻断）
node scripts/charter-bootstrap-audit.mjs --negative-test
```
