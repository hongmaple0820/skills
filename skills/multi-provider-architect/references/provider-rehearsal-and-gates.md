# `provider-rehearsal` 跨进程真实烟测与架构门禁清单

沉淀自 `E:\project\scale-engine\scripts\workflow\provider-rehearsal.mjs` 与 `docs\MEMORY_FABRIC.md`。

## 1. 为什么状态检查不能替代 `provider-rehearsal`

`status` / `healthz` 只能证明配置存在或端口可达，无法证明「写入能持久化、跨进程能召回、查询不被索引延迟或编码破坏」。真实供应商接入必须配套独立演练脚本：

### 标准五步演练闭环
1. **隔离工作区与哨兵生成**：在系统临时目录 `mkdtemp` 建立隔离沙箱（或专用 `homeDir`），生成含时间戳与随机十六进制后缀的唯一 `slug` 与 `sentinel`。
2. **健康预检与精确状态分类**：
   - 未安装/未配置时：默认返回 `status: "blocked"` + 可执行 `nextCommands`；
   - 传入 `--require-<provider>`（CI/发版强校验模式）时：**立刻升级为 `status: "failed"` 并以退出码 `1` 失败**，严禁用本地回退糊弄通过。
3. **跨进程写 → 读 → 查闭环**：
   - 进程 A：`put <slug> --content "... Sentinel: <sentinel> ..."`；
   - 进程 B：`get <slug>`，断言输出精确包含 `sentinel`；
   - 进程 C：`query <sentinel>`（若失败再试 `search <sentinel>`），断言召回命中 `sentinel` 或 `slug`。
4. **必清测试垃圾**：除显式指定 `--keep-*` 调试标志外，`finally` 块中删除远端临时哨兵页与本地临时目录。
5. **机器可读 JSON 报告**：输出统一结构 `{ ok, generatedAt, capabilities: [{ name, status, required, reason, degraded, commands, warnings, nextCommands }] }`，支持 `--report-file` 落盘为发布证据。

## 2. 多供应商架构上线前验收清单

- [ ] **L1 离线独立性**：拔掉外网或清空全部外部 API Key，Level 1 `core` 核心功能仍可完整跑通并明确提示当前档位。
- [ ] **能力交集诚实**：每条虚拟降级链对外声明的 `contextWindow`、`maxOutputTokens` 与 `capabilities` 均不超过链内成员的真实交集。
- [ ] **单源失败隔离**：模拟单个高优先级供应商超时 / 403 / 畸形 JSON，其余健康源照常返回且报告注明失败源与原因，无空数组覆盖。
- [ ] **零静默降级**：探针失败时明确输出 `available: false` / `blocked` + `autoFixCommands`，绝不返回虚假 `ok`。
- [ ] **零明文凭据**：全部供应商配置仅使用 `apiKeyEnv` 间接引用环境变量，扫描配置文件、日志与快照无 `sk-` / `ghp_` / `lmh_ak_` / 内联 `apiKey`。
- [ ] **写保护默认安全**：`allowExternalWrite: false` 时，所有外部供应商 `writeMode` 均为 `disabled`。
- [ ] **高成本动作防重付**：长耗时/计费动作走 `create → run → wait`，提交后先持久化远端 handle、先审批/预留预算再调用外部接口。
- [ ] **门禁配负向自测**：运行 `node scripts/provider-config-audit.mjs --negative-test` 确认 5 类违规配置全部被精准阻断。
