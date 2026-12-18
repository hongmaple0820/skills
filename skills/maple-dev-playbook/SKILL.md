---
name: maple-dev-playbook
description: End-to-end engineering playbook covering project scoping, asset licensing, multi-platform builds, dual-channel releases, telemetry, temporary residue cleanup, and delivery checklists. Use when planning a repository workflow, auditing workspace hygiene, preparing multi-channel deployment, or reviewing engineering standards. 适用于跨项目全流程开发规范、立项调研、多端打包发布、数据统计、临时脚本清理与上线前巡检。
license: SEE LICENSE IN LICENSE
compatibility: Node.js 18+（零 npm 依赖，支持任意 agentskills.io 兼容宿主与 Local MCP Hub）
metadata:
  author: hongmaple0820
  version: "2.2.0"
  homepage: https://scale-os.hongmaple.top/
  standard: agentskills.io/v1
---

# maple-dev-playbook

覆盖「立项调研 → 产品与方案权衡 → 分层规范开发 → 临时产物治理 → 多端构建 → 发版上线与观测 → 开源/闭源合规与推广增长」的跨项目工程总指南。

> **冲突裁决铁律**：单仓内权威文档（`AGENTS.md`、`DEPLOY.md`、`docs/DEPLOY.md`、`docs/RELEASE.md`、`LICENSE`）优先于本 Skill 与跨项目总手册；规则演进后同步回写总手册避免漂移。

## 1. 五条底层工程铁律

1. **纠错倒金字塔**：投入产出比排序为 **调整代码架构 > 类型/Lint/单测/Shield 拦截 > 实证验收（实测数据/截图） > 纯文字规则 > 人工逐行审查**；所有门禁必须配**负向自测**，否则等于装饰。
2. **先读后写，禁止臆造**：动手前核实真实源码行号、函数签名与后端 API 契约；用 `git log --oneline -10` 对齐提交风格；汇报坚持「相对路径 + 行号 + 真实命令输出」。
3. **单一事实来源（SSOT）**：改源不改生成物（版本号←`package.json`、市场清单←`catalog/source.json`、技能索引←`skills-catalog.json`）；生成物不带随机时间戳，支持逐字节比对。
4. **常驻上下文预算（`<= 1,500 tokens`）与提示词五原语**：`AGENTS.md`/`GEMINI.md` 等常驻规则严控在 1,500 tokens 以内，长手册按需加载；善用 pstack 2.0 五原语：`align`（3 句对齐目标/矛盾/非目标）→ `reframe`（工程术语收敛）→ `sharpen`（纵深修根因）→ `/bro`（30 秒同步拍板）→ `arena`（同基线量化选优）。
5. **零新增依赖与架构诚实性**：Node 项目优先原生 ESM、`node:test`、`node --check`；严禁造假壳、伪造统计、把失败源吞成空数组或残留 Loading 僵尸态。

## 2. 按任务意图按需加载参考文档

> 若存在 `references/project-catalog.local.md` 或 `references/release-and-multiplatform.local.md`（gitignored 本机私有扩展），执行本地跨项目任务时请一并加载。

| 当前任务 | 加载文档 |
| :--- | :--- |
| 查全部项目根目录、权威文档索引、作者与社区唯一常量 | `references/project-catalog.md` |
| 外部项目/论文/文章三层调研、素材许可分层、多供应商容错、产品 4 步收敛与方案 5 件套权衡 | `references/sourcing-and-architecture.md` |
| 跨语言与多栈规范（TS/Rust/Java/Vue/UniApp）、i18n 键树门禁、多 Agent 分工与临时产物治理 | `references/engineering-standards.md` |
| 共享内核多端构建、5 种发版通道、线上核验回滚、访问统计三方案与运行时可观测性 | `references/release-and-multiplatform.md` |
| 开源 R1–R11 与双轨授权、闭源云端编译与安全审计、零跳出官网与 2K 宣传片推广闭环 | `references/compliance-and-promotion.md` |

## 3. 跨项目硬红线（违反即阻断）

- **链接与身份不变**：严禁删改发布平台绑定记录、固定项目名与宿主标识（如存在 `references/release-and-multiplatform.local.md`，以其中本机通道约束为准）。
- **安全与权限边界**：严禁提交 `.env`、`secrets/`、Token、Cookie 与本机隐私路径；本地管理端默认仅绑 `127.0.0.1`；未经用户明确确认不擅自 `git push`、打标签或发正式包。
- **CI-First 发版与双托管部署**：分拆/GitHub 发版必须先本地轻量预检 → 推分支与 Tag 触发 CI（`waitCi` 默认开启，缺 `gh` CLI 拒绝盲发 npm）→ 校验 Release `SHA256SUMS.txt` 必需资产齐全后再 `npm publish` → 清理临时 `dist/`，配 `release.ps1` 及 `<project-root>/scripts/release.{mjs,test.mjs}`；站点支持 GitHub Pages 与 Cloudflare 直接部署 + 自定义域名（无 Wrangler 配置用 `cf` CLI，有配置用 `wrangler`），并配 `<project-root>/scripts/setup-secrets.{mjs,cmd}`（GCM 校验 admin + 隐藏输入 CF Token + PyNaCl 公钥加密写 `CLOUDFLARE_API_TOKEN`/`CLOUDFLARE_ACCOUNT_ID` + 触发 CF Pages workflow + `--dry-run`）与 `push main` / `<project-root>/scripts/release-both.cmd` 双端自动联动。
- **绝对路径脚本交付**：向用户汇报可执行脚本命令时必须展开真实绝对路径；仓库可公开提交的源码与文档内仍用 `<project-root>` 占位符守住零泄漏门禁。
- **品牌与命名一致**：作者统一署名「鸿枫 / hongmaple」，严禁误写为 `huangmaple` / `黄枫`；作者官网与项目官网必须分列；「协议 + 作者 + 知识库 + 更多产品 + 赞赏 + 社群」统一命名「社区 / Community」。

## 4. 交付前标准闭环

1. 运行自带只读巡检脚本 `scripts/workspace-audit.mjs` 检查目标项目（支持 `--json`）：
   ```bash
   node scripts/workspace-audit.mjs --root "<项目根目录>"
   ```
2. 执行项目自有门禁（`npm run preflight` / `docs:health` + 负向自测 / `check-site-sync` / `npm test` / 发版脚本 `node --test` 单测）。
3. 清理 `_tmp_*` / `_verify_*` / `_probe_*` / `_diag*` / `vite*.timestamp-*` / `*.bak-*` 与临时 `dist/` 残留，核验 `git status --short` 仅含预期改动。
