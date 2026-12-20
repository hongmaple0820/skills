# 零静默降级、高成本异步状态机与凭据安全隔离

沉淀自 `<scale-engine>/src/setup/SetupVerification.ts`、`docs/guides/MEDIA_ACTIONS.md`、`docs/TOOL_ORCHESTRATION.md` 与 `docs/MEMORY_FABRIC.md`。

## 1. 拒绝静默降级（Zero Silent Degradation）

1. **CLI 存在 ≠ 供应商可用**：
   - 仅检查二进制在 `PATH` 中存在是不够的；状态探针必须验证真实连接与 schema 就绪（如 `gbrain list -n 1`），未初始化时明确保持 `available: false` 并指引本地初始化，不得静默切走掩盖失败。
2. **分层健康态**：区分 `available`（完全健康）、`degraded`（非关键警告，不阻断只读召回）、`blocked`（依赖或配置未就绪）、`failed`（硬失败）。
3. **可执行的 `autoFixCommands`**：
   - 参照 `SetupVerification.ts`，凡可自修复的依赖或原生模块 ABI 失配（如 `NODE_MODULE_VERSION`），将问题显式汇总到 `autoFixCommands: string[]`（例如 `npm rebuild <pkg>`、`gbrain init --pglite --no-embedding`），禁止表面打印 `ok: true` 掩盖缺省能力。
4. **未就绪数据源如实标注原因**：每个数据源自带 `ready: boolean` 与 `reason`（如「尚未运行对应工作流步骤」），避免用户面对空图表猜测是否系统故障。
5. **拒绝假阳性工具链探针**：找不到二进制时严禁回退裸命令名（如 `"ffmpeg"`），必须 `statSync` + 执行 `-version` 校验退出码；桌面端便携运行时内置到 `bundled-server/runtime` 并由外壳置顶注入 `PATH` 与专用环境变量（如 `FFMPEG_PATH`）。
6. **本地引擎集成：读源码胜过猜文档 + 双协议自动识别**：接入本地推理/生成引擎前直读引擎路由与 schema 源码，探测到原生新版协议优先走原生协议与本地 Bearer Token，探测不到再无缝回退标准兼容协议（如 ComfyUI）。
7. **单卡显存互斥、进程树回收与边缘聚合兜底**：消费级单卡（8GB VRAM）推理与混剪接入统一 `acquireGpuLock` 串行互斥防 OOM；Windows 停用多层 Python 后台服务用 `taskkill /F /T /PID` 清理整棵进程树；边缘聚合接口统一配超时控制、容错缓存与降级数据，让上游抖动只表现为数据降级而非页面崩溃。

## 2. 高成本外部动作异步治理（`create → run → wait`）

针对生图、生视频、长时语音合成、大仓库图谱重建等高成本 / 长耗时外部供应商调用，严禁塞进单次同步 RPC：

```text
1. create_task  → 做参数校验、成本估算、审批求值与预算预留；返回 created / awaiting_approval + taskId
2. run_task     → 运行锁内复核状态（仅允许 created），立即返回 202 / started；避免跨进程并发变成隐式重试
3. wait_task    → 只观察、不触发执行；有界轮询（如默认 25s / 上限 50s），超时返回 done=false 供继续轮询
```

### 防重复计费与资金安全五道闸门
1. **先持久化远端 Handle 再轮询**：向供应商提交任务拿到 `providerJobId` 后，**立刻落盘持久化**再进入退避轮询；进程崩溃重启后由 `recoverJobs` 按 handle 续轮询，绝不二次提交重复扣费。
2. **Fail-Closed 审批阈值**：未知单价或估算成本 `>= 阈值`（如 `MEDIA_APPROVAL_THRESHOLD_CNY=5`）强制进入 `awaiting_approval`；审批记录 append-only + 跨进程文件锁 + 惰性 TTL 过期自动转 `cancelled`。
3. **幂等预算账本（`reserve → execute → settle`）**：提交前按 `taskId` 幂等预留，超日预算直接返回 `402 BUDGET_EXCEEDED` 不发外网请求；崩溃遗留预留按 TTL 惰性回收；实耗记入统一成本账本（不另建第二套账本）。
4. **运行时特性开关（Feature Flag）**：默认 `off` → `mock`（确定性单测）→ `live`（真金白银外网），每次读取动态求值，非法值一律按 `off` 处理。
5. **出站下载与路径隔离**：远端返回的 ID 绝不拼入本地文件名；下载 URL 仅放行公网 `https://`，fetch 前拦截内网/回环/HTTP 防 SSRF；校验 `Content-Type` 与字节双上限；相对路径统一用 `path.relative` 包含性检查防兄弟目录前缀穿越。

## 3. 凭据与隐私隔离红线

- 密钥仅从环境变量（`apiKeyEnv`）或本机加密 Vault 读取，严禁写入 `.json` 配置文件、状态快照、evidence、stdout/stderr 日志或前端响应。
- 涉及登录态网页与桌面自动化时，遵循 `TOOL_ORCHESTRATION.md`：新建独立 tab、默认只读或测试账号、真实支付/发消息/删数据必须人工确认，并在缺失工具时显式记录 `skipped/fallback`。
