# 结构化日志契约、全链路追踪与黄金告警规范

## 1. 结构化 JSON 日志统一契约

生产日志严禁输出多行自由拼接文本，一律输出单行 JSON 至 `stdout`（由采集 Agent 收集），最低包含以下标准键：

```json
{
  "ts": "2026-12-18T10:15:30.123Z",
  "level": "INFO",
  "service": "order-api",
  "env": "prod",
  "trace_id": "4bf92f3577b34da6a3ce929d0e0e4736",
  "span_id": "00f067aa0ba902b7",
  "request_id": "req_9f2a1c",
  "tenant_id": "t_102",
  "route": "/api/v1/orders",
  "status": 200,
  "duration_ms": 42,
  "error_code": "",
  "msg": "order created"
}
```

## 2. 全链路 TraceID 透传与自动脱敏

- **全链路串联**：入口网关注入/验证 `X-Request-Id` 与 W3C `traceparent`；向下游 HTTP/gRPC、RabbitMQ/Kafka 消息头及后台异步 Job 自动透传，确保一条用户投诉可 10 秒内串联前后端与数据库慢日志。
- **中心化强制脱敏**：在日志框架 Formatter/Serializer 层集中注册敏态字段屏蔽列表：
  - `password` / `passwd` / `secret` / `token` / `authorization` / `cookie` / `apiKey` → 一律输出 `[REDACTED]`；
  - 手机号（保留前 3 后 4）、身份证（保留前 3 后 4）、邮箱仅按掩码输出；
  - 普通 `INFO` 日志禁止记录大体积请求/响应 JSON 原文（仅在采样或诊断开关下记录截断摘要）。

## 3. 黄金监控指标与分级告警原则

| 观测维度 | 必采指标 | 告警触发条件（带持续窗口防抖） |
| :--- | :--- | :--- |
| **服务 RED 指标** | 请求速率 **R**ate、错误率 **E**rrors（5xx）、分位时延 **D**uration（P50/P95/P99） | 5 分钟窗口内 5xx > 1% 或 P99 > SLA 阈值 2 倍 |
| **资源 USE 指标** | CPU/内存/连接池/队列 **U**tilization、**S**aturation（排队/连接等待）、**E**rrors（OOM/磁盘写失败） | 磁盘使用率 `>= 80%`、DB 连接池持续满载 > 3 分钟 |
| **业务关键链路** | 登录成功率、发码到达率、订单支付回调延迟、对账差异笔数 | 核心转化率同比/环比断崖跌破 50% 或出现对账差异 |

- **告警反疲劳铁律**：
  1. 区分 **P0 紧急（电话/即时强通知，直接影响交易/可用性）**、**P1 重要（群消息，需当班处理）**、**P2 工单（日汇总修复）**；
  2. 每条告警规则必须附带 **直接可执行的 Runbook 链接与常见止损步骤**，连续 30 天「触发但无人操作」的告警必须调优阈值或下线。
