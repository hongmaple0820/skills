---
name: enterprise-backend-architect
description: Enterprise multi-language backend engineering standard covering Java, Go, Node, Python, and Rust API contracts, idempotency, SQL injection and attack defense, RBAC multi-tenant authorization, captcha anti-abuse, caching and query optimization, dynamic multi-datasources, Redis distributed locks, Outbox/Saga/TCC distributed transactions, microservices resilience, HMAC Open APIs, and outbound call hardening. Use when designing backend services, reviewing API security, or running backend audits. 适用于企业级后端多语言接口设计、幂等防重、防 SQL 注入与 RBAC 鉴权、验证码防刷、分布式锁与事务、多数据源及开放接口审计。
license: SEE LICENSE IN LICENSE
compatibility: Node.js 18+（零 npm 依赖，支持任意 agentskills.io 兼容宿主与 Local MCP Hub）
metadata:
  author: hongmaple0820
  version: "1.0.0"
  homepage: https://scale-os.hongmaple.top/
  standard: agentskills.io/v1
---

# enterprise-backend-architect

面向 **Java / Go / Node.js(TS) / Python / Rust** 的企业级后端架构与安全工程标准，沉淀高并发、金融级幂等、零越权鉴权、分布式锁/事务、多数据源与内外网接口治理实践。

## 1. 七条企业级后端架构与安全铁律

1. **多语言分层与统一接口契约**：`Controller/Handler` 仅做参数校验与协议适配，业务下沉 `Service/UseCase`，SQL 隔离于 `Repository`；响应与异常走统一信封与 RFC 7807 `ProblemDetail`；列表默认游标分页；DTO 严格白名单映射（禁 ORM 直接绑定请求体）。
2. **四层幂等防重**：高副作用写接口强制校验 `Idempotency-Key` + 请求体摘要防篡改；底层兜底用「数据库唯一索引」「状态机 CAS 乐观锁」与「MQ 消费幂等表」。
3. **纵深安全、零注入与 RBAC/ABAC 多租户**：SQL 全量参数化（禁 `${}` / f-string / `+` 拼接；动态排序字段仅走白名单枚举）；查询/变更强制带 `tenant_id` 与资源归属校验防 IDOR 越权；短效 JWT + 可吊销 Refresh Token + Argon2id/bcrypt。
4. **验证码与多维防刷防攻击**：高危入口先过 Turnstile/行为挑战再下发 CSPRNG 哈希 OTP（5 分钟 TTL + 单次核销 + 失败 5 次熔断）；按手机/邮箱 + IP + 设备指纹四维配额限流，登录与发码返回模糊一致提示防枚举。
5. **性能优化与动态多数据源**：热点数据走「本地 L1 + Redis L2」防穿透（布隆/空值缓存）、防击穿（Singleflight/互斥锁）与防雪崩（TTL 随机抖动 + 降级）；连接池显式配置上限与健康检查；读写分离对「写后即读」走主库或短期粘性路由消解主从延迟。
6. **分布式锁、分布式事务与微服务韧性**：分布式锁用 `SET NX PX` + 唯一 Token + Lua 原子解锁 + Watchdog/Fencing Token；跨库跨服务首选 **Transactional Outbox 本地消息表 + 最终一致** 或 **Saga/TCC**（慎用强锁 2PC/XA）；微服务逐跳透传 `Deadline`、配熔断/舱壁隔离与优雅停机。
7. **开放接口与外部调用加固**：Open API 采用 `AppKey/AppSecret` 双密钥平滑轮换 + Canonical 规范串 `HMAC-SHA256` + 5 分钟时间戳 + `X-Nonce` 防重放；调用外部接口必设超时、阻断 SSRF 内网地址、仅限幂等重试并配 T+1 对账任务。

## 2. 按场景按需加载参考文档

| 后端设计 / 治理主题 | 加载文档 |
| :--- | :--- |
| 多语言（Java/Go/Node/Py/Rust）分层与 API 契约、RFC 7807 错误码、DTO 校验与四层幂等 | `references/api-contract-and-idempotency.md` |
| SQL 防注入、RBAC/ABAC 多租户、IDOR 越权、JWT 吊销、WAF 限流与验证码防轰炸 | `references/security-rbac-and-antifraud.md` |
| 多级缓存与慢 SQL、动态多数据源与读写分离、Redis 分布式锁、Outbox/Saga/TCC 与微服务韧性 | `references/distributed-perf-and-datasources.md` |
| 开放接口（HMAC-SHA256/Webhook/配额）与外部第三方接口调用（超时/SSRF/对账） | `references/openapi-and-external-calls.md` |

## 3. 随包零依赖企业级后端安全与契约静态审计脚本

对任意后端仓库运行 `scripts/backend-enterprise-audit.mjs`（6 项静态检查，支持 `--json` 与 `--negative-test`）：

```bash
node scripts/backend-enterprise-audit.mjs --root "<项目根目录>"
node scripts/backend-enterprise-audit.mjs --dir "<后端源码目录>" --json
node scripts/backend-enterprise-audit.mjs --negative-test
```

## 4. 关联协作技能

- 跨进程多供应商路由与媒体预算防重复扣费：协同 `multi-provider-architect`
- 全端埋点、结构化日志 TraceID、生产数据清理与备份演练：协同 `ops-telemetry-and-hygiene`
