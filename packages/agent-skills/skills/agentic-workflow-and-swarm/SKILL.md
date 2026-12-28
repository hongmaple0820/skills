---
name: agentic-workflow-and-swarm
description: High-velocity agentic engineering workflow integrating ACI hierarchical code search, full-duplex agent contracts (C1-C6, followup/steer/inject/preempt, Host Attention Ledger, idempotent inbox/outbox), Memloom 3-tier memory adoption closed-loop (M1-M8), dynamic workflow.profile.json orchestration with Ratchet gates, compiled prompt primitives, and MAST-proof multi-agent swarm governance. Use when orchestrating multi-agent swarms, designing full-duplex or always-on agents, fixing agent memory recall/adoption loops, optimizing prompts or context budgets, or auditing repo workflow governance. 适用于多智能体协作编排、全双工与常驻在线 Agent 架构、注意力台账、Memloom 三层记忆召回与采纳闭环、动态 Profile 与棘轮门禁治理、ACI 代码检索及提示词工程优化。
license: SEE LICENSE IN LICENSE
compatibility: Node.js 18+（审计脚本零 npm 依赖，支持任意 agentskills.io 兼容宿主与 SCALE Engine）
metadata:
  author: hongmaple0820
  version: "1.1.0"
  homepage: https://scale-os.hongmaple.top/
  standard: agentskills.io/v1
---

# agentic-workflow-and-swarm

融合 **SWE-agent ACI**、**Agentless**、**DeepSeek Harness 全双工事件契约**、**Memloom / dsh-mnemon 三层记忆采纳闭环**、**orca 棘轮治理**、**DSPy / TextGrad** 与 **MAST** 失效预防的企业级动态智能体工程工作流指南。

## 1. 五大核心支柱

1. **ACI 分层检索与批量编辑（探索轮次从 15+ 降至 2–3）**：
   - 先广度收敛（`files_with_matches` / CodeGraph 爆炸半径）→ 读符号骨架（`quick_outline`）→ 并行读取 `<=200` 行精准切片 → 合并批量编辑并紧跟内联校验；
   - 严格守住常驻规则上下文预算（`AGENTS.md` / `GEMINI.md` `<= 1,500` tokens），长篇规范按需拆入 `references/` 或 `docs/`。
2. **全双工协作与常驻在线契约（C1–C6）**：
   - 显式分离四类队列语义：`followup`（下轮）/ `steer`（步边界转向）/ `inject`（静默上下文不唤醒）/ `preempt`（安全点停止保留前缀并插话）；
   - 常驻在线采用 **持久 Event Inbox（`sourceId` 去重 + 单活跃 Worker）+ Host 侧持久注意力台账（Attention Ledger）+ Outbox 幂等汇报**，严格区分 `ABORTED_BEFORE_DISPATCH` 与 `OUTCOME_UNKNOWN`。
3. **三层记忆真闭环（M1–M8：情节 → 语义 → 程序化）**：
   - 结构化 `project`/`spaceId` 过滤防串味；轮内按需召回（`<=600` 字符置动态段尾部保 KV Cache）；
   - **纯曝光 `hits` 不强化排序**，仅真实引用/锚点命中按 `compile_view.id` 去重记 `adopted`，纠正轮施加 `0.72^n` 衰减；睡眠整合仅晋升 `adopted >= 2 && neg === 0` 的 L2 事实；Skill 晋升必过真实历史用例 Baseline vs Candidate 无退步回测。
4. **动态 Profile 编排、棘轮门禁与编译型提示词**：
   - 通过 `.scale/workflow.profile.json` 按「项目画像 × 任务意图 × 风险面」动态合成 Skill、门禁与验证阶梯；门禁按 `experimental -> soak -> blocking` 晋升并以棘轮基线（`--tighten`）单调消债；
   - 提示词遵循 pstack 五原语（`align → reframe → sharpen → /bro → arena`）与正负触发评测反例驱动迭代。
5. **反 MAST 多智能体协作契约**：
   - **Lane 文件互斥表**阻断多写者覆盖冲突；**结构化 Handoff 契约**写明输入路径与验收命令；**读写分离 `@verifier` 独立签字**（四态诚实结论：已查无发现 / 已修复 / 未修复 / 未检查），禁止同上下文自审放行。

## 2. 按需加载参考文档

| 任务场景 | 加载文档 |
| :--- | :--- |
| **全双工六契约（C1–C6）、Host 注意力台账、Memloom M1–M8 闭环与棘轮动态编排** | `references/full-duplex-memory-and-ratchet.md` |
| SWE-agent ACI 分层检索、Agentless 定位修复与 CoALA/Voyager 三层记忆升降级 | `references/aci-search-and-memory.md` |
| DSPy/TextGrad 编译型提示词闭环、pstack 五原语与反 MAST 多 Agent 契约 | `references/prompt-and-swarm-governance.md` |

## 3. 随包零依赖工程治理契约审计脚本（7 项检查）

对任意仓库检查常驻规则预算、可执行门禁命令、安全红线、零断链、去 AI 腔规则卫生及 `.scale/workflow.profile.json` / 棘轮配置合法性（支持 `--json` 与 `--negative-test`）：

```bash
node scripts/workflow-contract-audit.mjs --root "<project-root>"
node scripts/workflow-contract-audit.mjs --root "<project-root>" --json
node scripts/workflow-contract-audit.mjs --negative-test
```
