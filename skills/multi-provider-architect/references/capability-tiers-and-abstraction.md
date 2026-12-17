# 统一抽象、Capability Tier L1/L2/L3、能力交集诚实原则与多源仲裁

沉淀自 `E:\project\scale-engine\src\memory\MemoryProviders.ts`、`src\dashboard\CapabilityOverview.ts`、`docs\MEMORY_FABRIC.md` 与 `E:\project\maple\magpie-plugin-pack\plugins\magpie-hud\lib\usage\arbitrate.mjs`。

## 1. 统一 Provider 抽象与安全路由模型

将所有同类后端收敛到统一的声明式配置（例：`.scale/memory-providers.json`），核心字段包括：

- **身份与路由**：`id`、`kind`、`enabled`、`priority`（高优先先试）、`routing.mode`（`local-only` | `auto` | `external-first`）、`routing.defaultOrder`、`routing.maxResultsPerProvider`。
- **安全与写保护**：`safetyLevel`（`review-required` | `blocked`）、`writeMode`（`disabled` | `candidate-only` | `enabled`）、`routing.allowExternalWrite`（默认 `false`）。外部供应商默认只读，禁止未经显式策略授权自动向外写数据。
- **凭据与隔离**：只声明环境变量名（如 `apiKeyEnv: "GBRAIN_API_KEY"`），绝不写明文密钥；项目级局部状态目录（如 `homeDir: ".scale/memory/gbrain-home"`）隔离全局坏库。
- **来源溯源**：每个供应商记录 `attribution: { license, sourceUrl, notice }`，并明确标注召回结果仅为证据而非最终真值。

## 2. Capability Tier 三档能力阶梯（L1 / L2 / L3）

借鉴 `scale-engine\src\dashboard\CapabilityOverview.ts`（`resolveCapabilityTier`），所有平台化产品必须按外部依赖强度划分为三档，并在安装结束与首页明确回报「当前档位 + 就绪比例 + 升级命令」：

| 档位 | 定位 | 依赖条件 | 故障降级语义 |
| :--- | :--- | :--- | :--- |
| **Level 1 · `core`** | 核心工作流完整闭环 | **零第三方服务 / 零 API Key**（仅靠本机内置能力） | 任何外源挂掉时，L1 门禁、证据、本地记忆与主链路必须 100% 可用 |
| **Level 2 · `full`** | 本地增强能力 | 本机可一键安装的本地记忆（如 `hrain`）或代码图谱（如 `codegraph`） | 不可用时显式降回 L1 并附 `upgradeCommand` / `autoFixCommands` |
| **Level 3 · `extreme`** | 外部重引擎满配 | 外部 CLI/服务（如 `rtk`、`gbrain`、`graphify`、商业模型/媒体网关） | 探针失败仅隔离该引擎，绝不阻断 L1/L2 核心交付 |

## 3. 虚拟降级链「能力交集诚实原则」

当多个模型或供应商组成一条对外统一的虚拟降级链（Fallback Chain：`[primary, backup1, backup2]`）时，对外宣称的能力上限必须取**全体启用成员的交集**，严禁取并集：

1. **数值上限取最小值（`min`）**：
   - `effectiveContextWindow = min(m.contextWindow for m in chain)`
   - `effectiveMaxOutputTokens = min(m.maxOutputTokens for m in chain)`
   - 反例危害：主模型 200K、备模型 32K，若链对外宣称 200K，主模型限流切备时立刻触发 `context_length_exceeded` 崩溃。
2. **能力集合 / 布尔特性取交集（`intersection`）**：
   - `effectiveCapabilities = ∩ (m.capabilities for m in chain)`（如 `vision`、`tool-calling`、`json-schema`、`streaming`、`graph-recall`）。
   - 若调用方明确要求某项高级能力（如 `vision`），路由层应在**调度前**过滤掉不支持该能力的备选成员，或显式拒绝降级，而非静默丢图。
3. **显式记录回退轨迹**：每次调用返回 `providerOrder`、`selectedProviders`、`fallbackUsed` 与 `warnings`，让调用方与审计日志一眼看出实际命中的供应商。

## 4. 多源聚合仲裁与失败隔离

参考 `magpie-hud\lib\usage\arbitrate.mjs`、`MapleSky\scripts\live-feeds-handler.mjs` 与官网双源留言板：

- **按实体键分簇取最新**：同一实体多源上报（如 `magpie | statusline | cli | logs`）按 `observedAt` 取最新，同秒本地直连优先，冲突源记入 `cross` 留痕。
- **结构漂移只降级单源**：某一上游返回字段缺失或 JSON 畸形时，仅标记该源 `degraded`，继续渲染其余健康源。
- **空数组与未知值诚实语义**：
  - 绝不用失败源的空数组 `[]` 覆盖其他健康源数据；
  - 缺失指标返回 `unknown` + `value: null`，**禁止回退为 `0`**（避免把「未采集」误判为「配额剩余 0%」）；
  - 限流回退独立配额端点（如 GitHub Issues 列表 403 → 自动切 Search API；Vercount 主节点 → `cn.vercount.one`）。
