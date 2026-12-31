---
name: maple-dev-playbook
description: End-to-end engineering playbook covering project scoping, asset licensing, multi-platform builds, multi-repo federated single-copy sync, idempotent Cloudflare Pages domain binding (8000018) and Wrangler --commit-dirty deployment, dual-channel releases, telemetry, temporary residue cleanup, portable cross-site federation layer injection (nav descriptions, scrollable dropdowns, viewport clamp, self-healing on host locale switch and SPA re-render), site-wide external link safety checks, federated works matrix and friends feed display defect checks (dead hosts, nested subdomains, absent GitHub star metrics), and 360px/HTTP 200 delivery checklists. Use when planning a repository workflow, auditing workspace hygiene, preparing multi-repo or multi-channel deployment, or reviewing engineering standards. 适用于跨项目全流程开发规范、多站联邦单副本自同步、跨站共享联邦层注入与全站外链安全检测、子站作品矩阵与友链显示异常排查（失效域名/星标缺失/菜单覆盖溢出）、Cloudflare 幂等部署发版、Windows 跨平台构建、数据统计、临时脚本清理与上线前巡检。
license: SEE LICENSE IN LICENSE
compatibility: Node.js 18+（零 npm 依赖，支持任意 agentskills.io 兼容宿主与 Local MCP Hub）
metadata:
  author: hongmaple0820
  version: "2.8.0"
  homepage: https://scale-os.hongmaple.top/
  standard: agentskills.io/v1
---

# maple-dev-playbook

覆盖「立项调研 → 产品与方案权衡 → 分层规范开发 → 临时产物治理 → 多端构建 → 发版上线与观测 → 开源/闭源合规与推广增长」的跨项目工程总指南。

> **冲突裁决铁律**：单仓内权威文档（`AGENTS.md`、`DEPLOY.md`、`docs/DEPLOY.md`、`docs/RELEASE.md`、`LICENSE`）优先于本 Skill 与跨项目总手册；规则演进后同步回写总手册避免漂移。

## 1. 五条底层工程铁律

1. **纠错倒金字塔**：投入产出比排序为 **调整代码架构 > 类型/Lint/单测/Shield 拦截 > 实证验收 > 纯文字规则 > 人工逐行审查**；所有门禁必须配**负向自测**，否则等于装饰。
2. **先读后写，禁止臆造**：动手前核实真实源码行号、函数签名与后端 API 契约；用 `git log --oneline -10` 对齐提交风格；汇报坚持「相对路径 + 行号 + 真实命令输出」。
3. **单一事实来源（SSOT）**：改源不改生成物（版本号←`package.json`、技能索引←`skills-catalog.json`）；生成物不带随机时间戳，支持逐字节比对。
4. **常驻上下文预算与提示词五原语**：`AGENTS.md`/`GEMINI.md` 等常驻规则严控 1,500 tokens 内，长手册按需加载；pstack 2.0 五原语：`align`（对齐目标/矛盾/非目标）→ `reframe`（术语收敛）→ `sharpen`（修根因）→ `/bro`（拍板）→ `arena`（选优）。
5. **零新增依赖与架构诚实性**：Node 项目优先原生 ESM、`node:test`、`node --check`；严禁造假壳、伪造统计、把失败源吞成空数组或残留 Loading 僵尸态。

## 2. 按任务意图按需加载参考文档

> `references/*.local.md` 为 gitignored 本机私有扩展，执行本地跨项目任务时请一并加载。

| 当前任务 | 加载文档 |
| :--- | :--- |
| 项目根目录、权威文档索引、作者与社区常量 | `references/project-catalog.md` |
| 外部项目/论文调研、素材许可分层、多供应商容错、产品 4 步收敛与方案权衡 | `references/sourcing-and-architecture.md` |
| 跨语言与多栈规范（TS/UTS/Rust/Java/Vue/uni-app x）、Windows/GPU 工程防坑、i18n 键树门禁、多 Agent 分工与临时产物治理 | `references/engineering-standards.md` |
| 共享内核多端构建、四阶段硬卡点、桌面四门禁、5 种发版通道与多站联邦 Cloudflare 实战防坑（§2.8） | `references/release-and-multiplatform.md` |
| 开源 R1–R13 与双轨授权、闭源云端编译与安全审计、零跳出官网与 2K 宣传片 | `references/compliance-and-promotion.md` |
| 跨站联邦层注入、弹层与外链守卫 | `references/federation-shared-layer.md` |
| 作品矩阵/友链显示异常（失效域名、星标缺失）、子站菜单覆盖/错位/溢出、OCR+Playwright 与证书巡检 | `references/federation-data-and-display.md` |
| **多站联邦自同步、360px 验收与双托管发版通用提示词模板（v1.0）** | `templates/multi-repo-federated-deploy-prompt.md` |

## 3. 跨项目硬红线（违反即阻断）

- **链接与身份不变**：严禁删改发布平台绑定记录、固定项目名与宿主标识（本机通道约束见 `references/*.local.md`）。
- **安全与权限边界**：严禁提交 `.env`、`secrets/`、Token、Cookie 与本机隐私路径；本地管理端默认仅绑 `127.0.0.1`；未经用户明确确认不擅自 `git push`、打标签或发正式包。
- **多站联邦自同步与 Cloudflare 幂等部署**：子站发版前跑非阻塞单副本 `sync-master-bundle.mjs`（主站断网不阻断）；Wrangler 锁版本并加 `--commit-dirty=true`，自定义域名 REST API 绑定将 `8000018` 视为幂等成功；跨平台构建用 Node `fs.cpSync` 替代 POSIX `cp -r`；动态资产接口配边缘 SWR（`s-maxage=3600, stale-while-revalidate=86400`）+ 静态 `?v=` 戳记；共享层注入须白名单/黑名单/可见宿主/自愈。
- **CI-First 发版与双托管部署**：分拆/GitHub 发版先本地轻量预检 → 推分支与 Tag 触发 CI（`waitCi` 默认开启，缺 `gh` CLI 拒绝盲发 npm）→ 校验 Release `SHA256SUMS.txt` 齐全后再 `npm publish` → 清临时 `dist/`；站点同时支持 GitHub Pages 与 Cloudflare 直部署 + 自定义域名（无 Wrangler 配置用 `cf` CLI，有配置用 `wrangler`），配 `release.ps1`、`scripts/release.{mjs,test.mjs}`、`scripts/setup-secrets.{mjs,cmd}`（GCM 校验 + 隐藏输入 Token + PyNaCl 写两项 Secrets + 触发 workflow + `--dry-run`）与 `release-both.cmd`。
- **静态门禁优先与桌面打包前四卡点**：改动按 `tsc --noEmit` → 平台 LSP → `node --check` 前置拦截，合入前必跑全目标端生产构建（不轻信 Dev Server 热更新）；桌面端打包前强制过「种子库清洗 `VACUUM` → 符号链接零残留 → 内置 `node`/`ffmpeg`/`sharp` 真烟测 → 黑名单瘦身 + NTFS 冒号/0 字节分片扫描」。
- **单卡显存互斥与进程树回收**：消费级单卡（8GB VRAM）本地 GPU 推理统一接入串行互斥锁（`acquireGpuLock`），Windows 停用多层 Python 子进程必用 `taskkill /F /T /PID` 清理整棵进程树；工具链探针须 `statSync` + `-version` 校验退出码，拒绝裸命令名假阳性回退。
- **绝对路径脚本交付**：向用户汇报可执行脚本命令时必须展开真实绝对路径；仓库可公开提交的源码与文档内仍用 `<project-root>` 占位符守住零泄漏门禁。
- **品牌与命名一致**：作者统一署名「鸿枫 / hongmaple」，严禁误写为 `huangmaple` / `黄枫`；作者官网与项目官网必须分列；「协议 + 作者 + 知识库 + 更多产品 + 赞赏 + 社群」统一命名「社区 / Community」。

## 4. 交付前标准闭环

1. 运行自带只读巡检脚本 `scripts/workspace-audit.mjs` 检查目标项目（14 项门禁，支持 `--json`/`--negative-test`）：
   ```bash
   node scripts/workspace-audit.mjs --root "<项目根目录>"
   node scripts/workspace-audit.mjs --negative-test
   ```
2. 桌面端（Tauri / Electron / NSIS）在 `makensis` / 打包前运行随包通用四门禁模板 `scripts/desktop-prepack-gate.mjs`（四门禁定义见上节红线）：
   ```bash
   node scripts/desktop-prepack-gate.mjs --bundle "<project-root>/src-tauri/bundled-server" --require-seed-db --require-node
   node scripts/desktop-prepack-gate.mjs --negative-test
   ```
3. 执行项目自有门禁（`npm run preflight` / `docs:health` + 负向自测 / `check-site-sync` / `npm test` / 发版脚本 `node --test` 单测）；精准暂存（`git add -- <files>`），提交前拦截密钥、运行期 DB/样片、临时脚本与打包缓存目录。
4. 清理 `_tmp_*` / `_verify_*` / `_probe_*` / `_diag*` / `vite*.timestamp-*` / `*.bak-*` 与临时 `dist/`，核验 `git status --short` 仅含预期改动。
