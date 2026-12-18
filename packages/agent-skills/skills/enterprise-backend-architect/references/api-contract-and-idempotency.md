# 多语言分层、统一接口契约与企业级幂等架构

面向 Java (Spring Boot)、Go (Gin/Fiber)、Node.js (TS/Fastify/Nest)、Python (FastAPI) 与 Rust (Axum) 后端服务的统一契约标准。

## 1. 多编程语言工程分层与规范对齐

| 语言 / 框架 | 职责分层与硬性红线 | 工具链与类型门禁 |
| :--- | :--- | :--- |
| **Java / Spring Boot** | `Controller -> Service -> Repository/Mapper`；Controller 禁写 SQL 或事务注解 `@Transactional`；SQL 迁移放版本化脚本（Flyway/Liquibase）且可幂等重跑 | DTO 使用 Jakarta Validation（`@NotBlank`/`@Valid`），禁直接把 `@Entity` 当入参或出参 |
| **Go (net/http / Gin)** | `handler -> service -> repo`；全部 I/O 链路首位传 `ctx context.Context` 并校验超时取消；`error` 显式包装上下文，禁吞错或静默 `_ = err` | `go vet ./...`、`golangci-lint`、表驱动单测 + 竞态检测 `-race` |
| **Node.js / TypeScript** | ESM + 严格 `tsconfig`（禁 `any`）；入参经 Zod/Valibot 解析后再进入业务层；CPU 密集任务剥离 Worker 禁阻塞事件循环 | `tsc --noEmit` + ESLint + Vitest/`node:test`；所有 HTTP 出站显式传 `AbortSignal.timeout(ms)` |
| **Python / FastAPI** | Pydantic v2 `BaseModel` 严格类型解析 + `extra='forbid'` 防额外字段注入；异步视图禁调用同步阻塞 ORM/requests（用 `httpx.AsyncClient` / `asyncio.to_thread`） | `ruff` / `mypy` / `pytest`；敏感字典日志前做字段过滤 |
| **Rust / Axum** | 领域逻辑与数据库/Web 框解耦；`Result<T, AppError>` 统一映射到 HTTP；异步任务禁在 `tokio` worker 持跨 `.await` 同步互斥锁或长时间阻塞 I/O | `cargo clippy -- -D warnings`、`cargo test`、SQLx 编译期查询校验 |

## 2. 统一接口契约与向后兼容演化

1. **资源命名与版本**：URI 使用小写复数名词（`/api/v1/orders/{orderId}`），仅在存在破坏性变更时升级主版本号；严禁新增字段破坏旧客户端反序列化（新增字段保持可选）。
2. **RFC 7807 统一错误响应**：生产错误必须包含业务可读 `code`、`message`（不含堆栈与库表结构）、`trace_id` 及对应 HTTP 状态码（`400/401/403/404/409/422/429/500`）。
3. **游标分页优先（Cursor Pagination）**：大数据表禁用高偏移量 `OFFSET 100000`；采用 `(created_at, id)` 复合游标与强制 `limit` 上限（如默认 `20`、最大 `100`），SQL 禁裸写 `SELECT * FROM ...` 无界全表拉取。
4. **Mass Assignment 防护**：请求反序列化采用专属 `CreateXxxRequest` 白名单 DTO，严禁把 JSON 请求体直接 spread 进数据库模型或允许前端传入 `role`、`balance`、`tenantId`、`status` 等高权字段。

## 3. 企业级四层幂等防重模型

| 幂等层级 | 核心机制 | 适用场景与关键细节 |
| :--- | :--- | :--- |
| **① 协议层 `Idempotency-Key`** | 写请求（创建订单/支付/提现/提交）携带客户端生成的 `Idempotency-Key` | Redis/DB 存入 `{key, user_id, route, body_sha256, state, response}`；并发同 Key 返回 `409 Conflict`（processing），已完成直接回放原响应；**同 Key 不同参数摘要直接报错 `422` 防误复用** |
| **② 存储唯一约束** | 业务唯一键兜底（如 `UNIQUE(tenant_id, biz_type, out_trade_no)`） | 所有防重最后一道闸门在数据库，不把并发安全完全寄托在应用层先查后插 |
| **③ 状态机 CAS 乐观锁** | `UPDATE orders SET status='PAID', version=version+1 WHERE id=? AND status='PENDING' AND version=?` | 严格校验 `affected_rows === 1`；禁止先 `SELECT` 再无条件覆盖写 |
| **④ 异步消费幂等表** | MQ / Webhook 事件以 `(source, event_id)` 入库唯一表去重 | 处理逻辑与记录 `processed_events` 放同一本地数据库事务，失败回滚可安全重试 |
