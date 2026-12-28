# 全双工 Agent 契约、记忆真实闭环与棘轮动态编排

> 源自 `deepseek-harness`、`dsh-mnemon`、`orca`、`magnitude` 与 `Memloom` / `SCALE Engine` 实战沉淀。

---

## 1. 全双工 Agent 六条可验收契约（C1–C6）

全双工不是“再来一个流式输出”，而是同时覆盖**「边做边听（打断/转向）」**与**「常驻在线（事件驱动唤醒）」**的能力契约：

| 契约 | 核心定义 | 可验收指标 |
| :--- | :--- | :--- |
| **C1 · 并发输入不丢** | 生成或执行工具期间输入通道始终可写；事件持久化、按 `sourceId` 去重 | 输入丢失数 = `0`；输入→安全点延迟可观测 |
| **C2 · 可打断（Barge-in）** | 可抢占当前活动；取消生成并等待在途工具停稳，不呈现未消费输出 | 抢占停机延迟可控；取消后残余输出率 = `0` |
| **C3 · 可转向且保留进度** | 打断后保留已提交前缀（标记 `interrupted: true`）与已完成步骤，把新指令并入后续步骤而非重跑 | `steer` 后任务完成率；零无谓全量重跑 |
| **C4 · 显式队列语义** | 严禁一个 `send` 混杂全部意图，必须显式区分四类输入语义 | 静默丢弃数 = `0`；队列消费率可追踪 |
| **C5 · 幂等恢复与可审计** | 事件日志为唯一真源（**Model-visible ⟺ logged**）；严格区分 `ABORTED_BEFORE_DISPATCH` 与 `OUTCOME_UNKNOWN`，结果不明严禁静默重放副作用 | 重复副作用率 = `0`；重启恢复成功率 = `100%` |
| **C6 · 记忆并发一致性** | 旧记忆事实绝不可覆盖用户最新指令；用户纠错立即抑制旧条目 | 陈旧事实率下降；纠正后同错再犯率收敛 |

### 四类输入语义与常驻在线五原语
- **`followup(msg)`**：进入 `next-turn` 队列并唤醒，作为独立下一轮执行。
- **`steer(msg)`**：进入 `next-step` 队列并唤醒，在最近步骤边界被领取。
- **`inject(msg)`**：仅注入模型可见上下文，**不唤醒**空闲 Agent。
- **`preempt(msg)`**：先协作取消当前活动（`keepInbox: true` 保留已完成前缀），再将新消息作为 `steer`/`followup` 立即消费。
- **常驻在线五原语**：持久 **Event Inbox**（`sourceId` 去重 + 单活跃 Worker/会话）+ **Timers**（带唤醒预算防自激循环）+ **Memory** + **Permissions**（闭集失败关闭）+ **Outbox**（至少一次 + 幂等通知汇报）。
- **Host 侧持久注意力台账（Attention Ledger）**：待审批、待回答与失败事件由 Host 持久化派生并支持 `ack` 与重放，彻底消除渲染进程刷新/崩溃导致待办静默丢失的问题；快速审批/回答复用同一答案对象与锁。

---

## 2. 记忆“真闭环”八项核心纪律（M1–M8）

底层存储与算法再强，如果“不在正确时机召回、没有在线采纳反馈、只扫会话末尾几行”，Agent 依然会“记不住”：

1. **M1 · 结构化归属过滤**：项目过滤只看 `project` / `spaceId` 结构化字段（放行 `personal` 空间且为 `spaceId`-owned 条目赋予对称加权），严禁用标题/正文是否字面包含项目名来判断归属。
2. **M2/M3 · 轮内动态召回（不破坏 KV Cache）**：除 `SessionStart` 外，在 `agent/pre-step` 或话题切换/用户纠错时按需召回 Top 1–3 条精简记忆（`<= 600` 字符），追加到**动态段尾部**，绝不污染静态系统前缀。
3. **M4/M8 · 正向采纳与负反馈闭环**：
   - **曝光 `hits` 绝不自我强化排序**，消除“被注入一次就越排越前”的富者愈富效应；
   - 仅当助手输出真正引用内容（词项重叠 / 文档标题 / 代码 `file#Symbol` 锚点）且本轮非用户纠错时，才按 `compile_view.id` 去重记录一次 `adopted`；
   - 用户纠错立即对命中的记忆施加 `0.72^n` 衰减，重复纠错自动生成修订计划；
   - 睡眠整合（`SleepConsolidator`）仅晋升 `adopted >= 2 && negativeFeedback === 0` 的 L2 事实到 L1 热层，淘汰时优先降级含负反馈条目。
4. **M5/M6/M7 · 分段写入 + 真实语义 + 大规模回测**：长会话按段摘要防早期决策被尾部截断挤掉；优先探测本地/兼容 Dense Embedding 通道；维护 `>= 200` 条评测集（覆盖 LongMemEval 五能力：抽取 / 跨会话 / 时间推理 / 知识更新 / 弃答），Skill 晋升必须过历史用例 **Baseline vs Candidate 无退步回测**。

---

## 3. 棘轮基线（Ratchet）与动态编排（`workflow.profile.json`）

- **声明式动态编排（Profile + Intent Overlay + Risk Escalation + Patches）**：
  - 仓库通过 `.scale/workflow.profile.json` 声明 `projectProfile`（`web-app` / `desktop-native` / `agent-runtime` / `backend-service` / `static-site` / `monorepo`）与 `executionMode`（`interactive` / `background-unattended` / `always-on`）；
  - 按 `intent`（`feature` / `bugfix` / `refactor` / `perf` / `release` / `audit`）与 `blastRadius`（`local` / `cross-module` / `public-contract` / `persistence-or-security`）自动合成 Skill 列表、门禁清单、验证阶梯与协作编制（单 Agent / Orchestrator / Lane 隔离 Swarm）。
- **棘轮阻断 + 三态门禁成熟度**：
  - 新规则走 `experimental`（`info`）→ `soak`（`warn`，积累零抖动浸泡）→ `blocking`（`fail`）；
  - 存量技术债锁定在 `.scale/engineering-standards-baseline.json` 并按文件计数封顶（`maxCount`），允许逐步清零并经 `--tighten` 单调收紧，**任何新增违规立即阻断且绝不被 `--tighten` 收录**。
