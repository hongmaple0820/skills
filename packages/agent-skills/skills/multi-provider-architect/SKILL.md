---
name: multi-provider-architect
description: Designs resilient multi-provider architectures with L1/L2/L3 capability tiers, honest fallback chain intersections, single-source failure isolation, async media state machines, and cross-process rehearsals. Use when building LLM gateways, memory backends, weather/media aggregators, or auditing provider fallback configs. 适用于多供应商路由容错、能力分级、降级链交集校验、凭据隔离与跨进程烟测。
license: SEE LICENSE IN LICENSE
compatibility: Node.js 18+（零 npm 依赖，支持任意 agentskills.io 兼容宿主与 Local MCP Hub）
metadata:
  author: hongmaple0820
  version: "1.1.0"
  homepage: https://scale-os.hongmaple.top/
  standard: agentskills.io/v1
---

# multi-provider-architect

面向大模型网关、记忆后端、代码图谱、气象/媒体数据流与高成本外部服务的**多供应商架构与容错治理指南**，沉淀自 `<scale-engine>`、多端实时数据应用与 `<magpie-plugin-pack>`。

## 1. 六条多供应商架构铁律

1. **统一抽象与本地优先（Local-First）**：所有同类供应商收敛到单一抽象与路由表（`local-only` / `auto` / `external-first`）；首次开箱零 API Key 可跑通核心链路，外部供应商默认**只读（`writeMode: disabled`）**，写入须显式策略授权。
2. **Capability Tier 三档能力阶梯**：清晰划分 `Level 1 core`（零外部依赖可闭环）→ `Level 2 full`（本地记忆/图谱增强）→ `Level 3 extreme`（外部重引擎满配）；安装与首页状态明确回报「当前在哪一档 + 下一步升级命令」，外源故障绝不连带拖垮 L1 主链。
3. **能力交集诚实原则**：虚拟降级链对外声明的上下文窗口、输出上限、视觉/工具/JSON 模式等能力，**必须取链内全部成员的交集（数值取 `min`、布尔/能力集取交集）而非并集**，杜绝切备后触发运行时截断或不支持报错。
4. **单源失败隔离与多源仲裁**：单源超时、403 限流或结构漂移时仅降级该源并标注原因，**绝不用失败源的空数组覆盖其他健康源**；缺失数据标 `unknown` / `null`，绝不伪装成 `0`。
5. **零静默降级、真实探针与凭据隔离**：CLI 存在 ≠ 已配置可用；工具链探针必须 `statSync` + 实际执行 `-version` 校验退出码（禁回退裸命令字符串）；接入第三方本地引擎先读真实源码再做双协议自动识别（原生新协议优先、无缝回退兼容协议）；探针失败返回真实阻塞原因与 `autoFixCommands`；密钥仅走环境变量或本机 Vault。
6. **单卡显存互斥与跨进程烟测（`provider-rehearsal`）**：消费级单卡（8GB VRAM）本地 GPU 推理与混剪统一接入 `acquireGpuLock` 串行互斥，Windows 停用多层 Python 引擎须 `taskkill /F /T /PID` 清整棵进程树；边缘聚合接口统一配超时控制、容错兜底与缓存；高可靠外源必过跨进程读写清理烟测，未配置明确报 `blocked`。

## 2. 按场景按需加载参考文档

| 当前设计任务 | 加载文档 |
| :--- | :--- |
| 统一 Provider 抽象、Capability Tier L1/L2/L3、能力交集诚实计算与多源仲裁 | `references/capability-tiers-and-abstraction.md` |
| 零静默降级（`autoFixCommands`）、高成本媒体异步状态机（`create → run → wait`）、预算审批与密钥/SSRF 隔离 | `references/resilience-media-and-secrets.md` |
| `provider-rehearsal` 跨进程烟测模板、验收标准与架构审计清单 | `references/provider-rehearsal-and-gates.md` |

## 3. 随包零依赖校验与能力交集计算脚本

对多供应商配置文件或项目目录运行 `scripts/provider-config-audit.mjs`（支持 `--json` 与 `--negative-test`）：

```bash
node scripts/provider-config-audit.mjs --root "<项目根目录>"
node scripts/provider-config-audit.mjs --config "<providers.json>" --json
node scripts/provider-config-audit.mjs --negative-test
```

## 4. 上游权威参考路径

- 记忆路由与多源抽象：`<scale-engine>/src/memory/MemoryProviders.ts`、`docs/MEMORY_FABRIC.md`
- 能力阶梯与自检修复：`<scale-engine>/src/dashboard/CapabilityOverview.ts`、`src/setup/SetupVerification.ts`
- 高成本媒体异步治理：`<scale-engine>/docs/guides/MEDIA_ACTIONS.md`、`docs/TOOL_ORCHESTRATION.md`
- 跨进程真实烟测：`<scale-engine>/scripts/workflow/provider-rehearsal.mjs`
- 多源仲裁与同源代理：`<magpie-plugin-pack>/plugins/magpie-hud/lib/usage/arbitrate.mjs`、`<project-root>/scripts/live-feeds-handler.mjs`
