---
name: agentic-workflow-and-swarm
description: High-velocity agentic engineering workflow integrating ACI hierarchical code search, 3-tier cognitive-procedural memory, compiled prompt primitives, and MAST-proof multi-agent swarm governance. Use when orchestrating multi-agent swarms, optimizing prompts or context budgets, designing memory pipelines, or auditing repo AGENTS.md rules. 适用于多智能体协作编排、ACI 代码检索定位、三层记忆演进、提示词工程优化与仓库工程治理审计。
license: SEE LICENSE IN LICENSE
compatibility: Node.js 18+（审计脚本零 npm 依赖，支持任意 agentskills.io 兼容宿主与 SCALE Engine）
metadata:
  author: hongmaple0820
  version: "1.0.0"
  homepage: https://scale-os.hongmaple.top/
  standard: agentskills.io/v1
---

# agentic-workflow-and-swarm

融合 **SWE-agent ACI**、**Agentless**（分层定位→批量修复→复现验证）、**Voyager / MemGPT / HippoRAG / A-MEM**（三层记忆演进）、**DSPy MIPROv2 / TextGrad**（编译型提示词优化）与 **MAST**（多智能体失效预防）的高效能工程工作流指南。

## 1. 四大核心支柱

1. **ACI 分层检索与批量编辑（轮次从 15+ 降至 2–3）**：
   - 先做范围收敛（`files_with_matches` / CodeGraph 爆炸半径）→ 再读符号骨架（`quick_outline`）→ 并行读取 `<=200` 行精准切片 → 合并成单次批量编辑并紧跟内联语法/单测校验；
   - 严格保护常驻规则上下文预算（`AGENTS.md` / `GEMINI.md` `<= 1,500` tokens），长篇手册按需拆入 `references/` 或 `docs/`。
2. **编译型提示词工程（从手写字符串到评测驱动优化）**：
   - 需求与协作采用 pstack 五原语闭环：`align`（3 句对齐目标/矛盾/非目标）→ `reframe`（工程术语收敛）→ `sharpen`（根因纵深打磨）→ `/bro`（30 秒同步拍板）→ `arena`（同基线量化对比）；
   - 技能描述与系统提示词通过「触发集 + 负向边界」评测反例驱动修订（TextGrad / MIPROv2 思路），禁止凭直觉堆砌关键词。
3. **情节 → 语义 → 程序化三层记忆闭环**：
   - **情节记忆（Episodic）**：会话实证、门禁报错与运行轨迹；
   - **语义记忆（Semantic）**：Memloom / A-MEM 带文件#符号锚点的反腐烂图谱笔记；
   - **程序化记忆（Procedural）**：高频已验证本能通过 `scale cortex promote --to-skill` 晋升为可执行 Skill + 校验脚本。
4. **反 MAST 多智能体协作契约**：
   - 按 MAST 失效分类学提前阻断三类崩溃：① **Lane 文件互斥表**防止多写者覆盖冲突；② **结构化 Handoff 契约**明确输入路径、边界与验收命令；③ **读写分离 `@verifier` 签字**，禁止写作者在同一上下文自审放行。

## 2. 按需加载参考文档

| 任务场景 | 加载文档 |
| :--- | :--- |
| SWE-agent ACI 分层检索、Agentless 定位修复与 CoALA/Voyager 三层记忆升降级 | `references/aci-search-and-memory.md` |
| DSPy/TextGrad 编译型提示词闭环、pstack 五原语与反 MAST 多 Agent 契约 | `references/prompt-and-swarm-governance.md` |

## 3. 随包零依赖工程治理契约审计脚本

对任意仓库检查常驻规则预算、可执行门禁命令、安全红线与文档断链（支持 `--json` 与 `--negative-test`）：

```bash
node scripts/workflow-contract-audit.mjs --root "<project-root>"
node scripts/workflow-contract-audit.mjs --root "<project-root>" --json
node scripts/workflow-contract-audit.mjs --negative-test
```
