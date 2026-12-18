# ACI 代码检索定位与三层认知记忆演进

借鉴 **SWE-agent**（Agent-Computer Interface）、**Agentless**（Hierarchical Localization → Repair → Validation）、**MemGPT**、**HippoRAG**、**A-MEM** 与 **Voyager**。

## 1. ACI 四级漏斗检索协议（替代全文件盲读）

| 层级 | 动作 | 目标输出 | 禁止反模式 |
| :--- | :--- | :--- | :--- |
| **L1 广度收敛** | `files_with_matches` / `count` / CodeGraph blast radius | 命中文件清单与调用影响面 | 在 shell 中跑无过滤 `grep`/`rg` 把终端输出刷爆 |
| **L2 结构骨架** | `quick_outline` / AST 符号大纲 | 目标类、导出函数与精确行号区间 | 直接整本读超过 800 行的大文件 |
| **L3 精准切片** | 并行读取 `<= 200` 行上下文切片 | 完整理解目标函数前置条件与副作用 | 对同一行段反复重复读取 |
| **L4 原子批量写** | 合并同轮多文件/多 hunk 编辑 + 内联 `verify` | 一次调用落盘并触发 `tsc`/`node --check` | 逐 hunk 串行编辑导致多次往返与上下文漂移 |

## 2. CoALA 三层记忆升降级矩阵

| 记忆层级 | 学术原型 | 工程载体 | 晋升 / 淘汰规则 |
| :--- | :--- | :--- | :--- |
| **工作记忆（Working）** | MemGPT RAM | 当前会话上下文、`AGENTS.md`（`<= 1,500` tok） | 仅保留常驻红线与路由索引；超过 150k tok 及时 `/compact` 或委派子 Agent |
| **情节记忆（Episodic）** | OSWorld / Runtime Ledger | `.scale/events/`、门禁证据 JSON、会话 Handoff | 保留真实命令输出与报错堆栈；只记事实，不作永久规则 |
| **语义记忆（Semantic）** | HippoRAG / A-MEM | Memloom 带 `file#Symbol` 锚点的 L1/L2 图谱笔记 | 过时事实用 `supersede` 替代而非覆盖历史；代码变更触发 Anti-Rot 复核 |
| **程序化记忆（Procedural）** | Voyager Executable Skill Library | `skills/<id>/{SKILL.md, scripts/*.mjs, evals/}` | 当本能置信度 `>= 0.8` 且有 `>= 2` 次实证观测，执行 `scale cortex promote --to-skill` 固化并配负向门禁 |
