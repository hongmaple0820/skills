# 企业级工程宪章、项目画像与棘轮治理蓝图

> 融合 `deepseek-harness`、`orca`、`dsh-Go`、`Coopanion`、`magnitude` 与 `SCALE Engine` 的仓库初始化最佳实践。

---

## 1. 六大项目画像（`.scale/workflow.profile.json`）

| 画像 ID | 典型仓库特征 | 默认核心技能 | 默认必跑门禁与护栏 |
| :--- | :--- | :--- | :--- |
| `web-app` | React / Vue / Next / Vite 应用 | `planning`, `code-review`, `tdd`, `frontend-design` | `docs:health`, `standards:ratchet`, `typecheck`, `lint`；390px + 桌面视口零 `pageerror` |
| `desktop-native` | Tauri / Electron / Win32 原生应用 | `planning`, `code-review`, `tdd`, `frontend-design` | `desktop-prepack-gate`、`BACKGROUND_LAUNCH=1`、零抢焦点、零孤儿进程 |
| `agent-runtime` | MCP / Agent Kernel / CLI 运行时 | `planning`, `code-review`, `tdd` | `docs:health`, `learning:health`, `standards:ratchet`；构建产物须用普通 `node` 实测 |
| `backend-service` | Go / Java / Python / Node API 服务 | `planning`, `code-review`, `tdd`, `api-design`, `security-audit` | 严格外部边界校验、幂等副作用键、参数化 SQL |
| `static-site` | 零构建 HTML/CSS/JS 文档与官网 | `planning`, `code-review`, `frontend-design`, `update-docs` | `docs:health`, `docs:i18n-layout`、`?v=` 缓存戳与中英键树一致 |
| `monorepo` | pnpm workspaces / 多包仓 | `planning`, `code-review`, `tdd` | 受影响包聚焦检查 + Lane 文件互斥边界 |

---

## 2. 宪章四大核心公理与 Anti-Slop 铁律

1. **Widest First**：在问题真实归属的最宽作用域根治整类缺陷，拒绝给症状打补丁。
2. **Minimal Entropy（SSOT）**：一份状态有且只有一个所有者、一条读取路径、一处权威定义。
3. **Correct by Construction**：用判别联合、`assertNever` 与 `Branded<T>` 让非法状态不可表示。
4. **Capability Seams**：可替换能力按 `Contract + Provider + Consumer` 拆分，OS/供应商差异下沉到边界适配器。
5. **Anti-Slop 边界信任**：
   - 只在真实外部边界（用户输入、HTTP/WS/IPC、配置、文件系统、DB 反序列化、LLM JSON、外部子进程、原生 FFI）做强校验；
   - 信任同进程静态类型，严禁堆砌无意义空值兜底、假 fallback、空壳转发包装、新增 `any`/`as unknown` 与静默空 `catch`；
   - 注释只写 **Why / 不变量 / 边界坑点**，禁复述 What，禁留 `Phase 2 / W14` 波次标签。

---

## 3. 棘轮基线（Ratchet）与三态门禁成熟度

- **三态成熟度**：
  - `experimental` → `info`（新规则上线观测，不阻断）；
  - `soak` → `warn`（浸泡期验证低误报与零抖动）；
  - `blocking` → `fail`（新增即阻断）。
- **单调棘轮规则**：
  - 存量旧债登记于 `.scale/engineering-standards-baseline.json`，文件级条目受 `maxCount` 封顶（避免同一文件再塞新违规被静默吞掉）；
  - 清理旧债后运行 `scale standards ratchet --tighten` 仅移除/下调已减少条目；若存在任何新增阻塞违规，`--tighten` 必须拒绝写盘。

---

## 4. 四态 ADR、即时升级指南与诚实交付

- **四态目录**：`.agents/notes/{proposed,implemented,rejected,archived}/yyyy-mm-dd-topic.md`，目录与 `Status:` 行一致，强制包含 `## Alternatives considered`；`implemented` 用现在时描述已交付现实，清理 `Proposal`/`TBD`。
- **即时升级指南**：破坏性变更在同一提交内附 `<= 500` 词迁移步骤与验证命令。
- **诚实四态汇报**：验收明确区分「已查无发现 / 已修复 / 未修复 / 未检查（附原因）」，剔除伪对比与空洞安抚等 AI 腔文案。
