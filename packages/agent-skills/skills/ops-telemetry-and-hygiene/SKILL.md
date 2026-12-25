---
name: ops-telemetry-and-hygiene
description: Full-stack analytics telemetry, observability, and production maintenance standard covering first-party multi-site Cloudflare Worker + KV visit counters (PV/UV/today/online presence, ?site= whitelist, read/write split), zero-backend static-page counters via Abacus public API with honest degradation, web/app event tracking schemas, privacy consent gates, RED/USE golden metrics, structured JSON logging with TraceID and PII masking, log rotation, batched DB partition sweeps, OSS orphan file cleanup, Redis TTL hygiene, and backup restore drills. Use when designing app/web analytics, self-hosted or serverless online/PV/UV counting, logging/alerting pipelines, or auditing production retention and cleanup scripts. 适用于网站与 App 全端事件埋点统计、自建多站点或零后端单文件页访问计数（PV/UV/今日/在线人数）、隐私合规、结构化日志 TraceID 与脱敏、运维告警、冷热归档、大表与孤儿文件清理及备份恢复演练。
license: SEE LICENSE IN LICENSE
compatibility: Node.js 18+（零 npm 依赖，支持任意 agentskills.io 兼容宿主与 Local MCP Hub）
metadata:
  author: hongmaple0820
  version: "1.3.0"
  homepage: https://scale-os.hongmaple.top/
  standard: agentskills.io/v1
---

# ops-telemetry-and-hygiene

面向 **Web 官网、移动端 App、桌面端与后端集群** 的全栈数据统计分析、可观测性（日志/链路/告警）与生产环境自动化清理维护规范。

## 1. 六条可观测性与生产运维铁律

1. **Web / App 统计真实驱动与隐私合规**：静态站遵循多方案（51.la 专业采集 / Vercount 主备展示 / 第一方 Cloudflare Worker + KV，**需要「在线人数」或给多个项目共用时优先自建多站点计数 Worker**）；已有 Vercount 的项目可走**双源分项**（Vercount 管全站访问 / 独立访客，本页浏览按产品可选；Worker 管在线人数与「今日」访客 `todayUv`；两套状态独立降级、只置灰各自读数），不要推倒重来；**无后端/无 Worker 的单文件静态页**可用零密钥 Abacus 公开计数组合 PV/UV/今日/在线（环境命名空间隔离、失败显示 `—` 并可重试，见 `references/static-page-third-party-counters.md`）。读数放首屏或概览区的 in-flow 仪表组（不放页脚、不做浮层；**仅当统计浮层遮挡正文或移动端按钮时，降级为页脚 in-flow 统计条，不做固定浮层**），共享域（`*.github.io` / `*.pages.dev`）不注入计数脚本，脚本迟到时状态机自愈不清零；App 与富前端采用 `<domain>_<object>_<action>` 规范埋点 + 离线批量 gzip 上报；**禁止用 `localStorage` 自增或随机数伪造 PV/UV**；没有真实来源的指标直接隐藏，未经隐私授权不采设备高危指纹，埋点禁传明文手机号/身份证/密码。
2. **指标单一口径（Metric SSOT）**：全公司对 DAU/MAU、留存率、转化漏斗、Crash-Free Sessions 与冷热数据采集口径使用同一事实文档，不把第三方展示计数与专业报表后台数字混称相等。
3. **结构化 JSON 日志 + 全链路 TraceID**：生产统一输出单行 JSON，透传 `X-Request-Id` / W3C `traceparent`；统一由序列化中间件对 `password`、`Authorization`、Cookie、手机号、身份证做掩码脱敏。
4. **面向行动的 RED / USE 告警**：所有对外服务监控速率、错误率与 P95/P99 时延（RED），基础设施监控使用率、饱和度与磁盘水位（USE）；严禁无 Runbook、无持续时间窗口的噪音告警。
5. **生产安全清理（禁锁表 / 禁孤儿爆炸）**：生产删历史日志/流水严禁不带条件全表 `DELETE FROM`；优先时间分区 `DROP PARTITION`，其次低峰期小批量 `LIMIT 1000` + `sleep` 渐进删除；OSS/R2 上传走「`pending` → 业务确认 `active`」两段式绑定并定时扫除 24h 未认领孤儿文件；Redis key 必配 TTL 并定时扫描 BigKey；容器强制 `max-size` / `max-file` 日志轮转。
6. **3-2-1 备份与自动恢复演练**：核心库实施每日全量 + PITR 连续日志归档（跨区异地副本）；**未经沙箱恢复演练验证的备份视同不存在**，每月自动演练校验恢复耗时（RTO）与完整性。

## 2. 按场景按需加载参考文档

| 运维与统计主题 | 加载文档 |
| :--- | :--- |
| Web 三方案与 App/桌面事件埋点 Schema、离线队列、隐私门禁、指标 SSOT 与数仓分层选型 | `references/analytics-web-and-app.md` |
| 自建第一方多站点计数 Worker（Cloudflare Worker + KV）：PV/UV/今日/在线人数、`?site=` 白名单分账、在线心跳 `ping` 与按分钟缓存 `list`、CORS、双源分项混合形态（Vercount 浏览 + Worker 在线）、验收与踩坑 | `references/self-hosted-stats-worker.md` |
| 零后端单文件静态页用 Abacus 公开计数：键设计（views/visitors/day-YYYYMMDD/30 秒在线桶）、环境命名空间隔离、404 视为 0、诚实降级状态机、移动端页脚统计条与验收清单 | `references/static-page-third-party-counters.md` |
| 结构化 JSON 日志契约、W3C TraceID 透传、PII 脱敏、RED/USE 黄金指标与分级告警 | `references/logging-tracing-and-alerting.md` |
| 日志冷热归档、大表分区与限批清理、OSS 孤儿清扫、Redis TTL/容器防爆盘与 3-2-1 备份恢复演练 | `references/production-cleanup-and-maintenance.md` |

> 要把计数方案交给其他 Agent 落地或审计，直接发对应提示词并替换占位符即可：
> - 第一方 Worker / 双源分项：`templates/adopt-stats-worker-prompt.md`（变体 A 复用共享 Worker 含混合模式 / B 从零自建 / C 只审计）
> - 零后端单文件 HTML 接第三方真实计数：`templates/adopt-singlefile-stats-prompt.md`

## 3. 随包零依赖遥测合规与运维清理审计脚本

对项目代码、SQL 与容器配置运行 `scripts/ops-telemetry-audit.mjs`（5 项静态检查，支持 `--json` 与 `--negative-test`）：

```bash
node scripts/ops-telemetry-audit.mjs --root "<项目根目录>"
node scripts/ops-telemetry-audit.mjs --dir "<源码或运维目录>" --json
node scripts/ops-telemetry-audit.mjs --negative-test
```

## 4. 关联协作技能

- 企业级后端接口、幂等、多数据源与分布式韧性：协同 `enterprise-backend-architect`
- 发版前后临时产物与仓库工作区清理治理：协同 `maple-dev-playbook`
