# 网站与 App / 桌面端数据统计分析、埋点 Schema 与数仓选型

## 1. Web 站点统计三方案选型（实测驱动、禁造假）

1. **① 专业统计服务（如 51.la / Plausible）**：只采集并在后台看漏斗报表；从官方可信域名加载 + `try/catch` + 拦截静默降级，不拖垮首屏。
2. **② 公共计数接口（如 Vercount）**：适合纯静态站概览区静态卡展示 PV/UV；必配主备端点降级与 `sessionStorage` 短缓存，双端失败留 `—`，严禁写死数字或用 `localStorage` 自增伪造访问量。site_pv/site_uv 按 hostname 计数，GitHub Pages 同账号镜像会共享站点级数值。
3. **③ 同源第一方接口（CF Pages Functions + D1 / 自建 Edge）**：Page 零第三方 `<script>` 兼容严格 CSP；服务端以「日盐值 + Hash(UA/IP)」匿名去重统计 UV，不写跟踪 Cookie；历史基数一次性入库且与增量严格区分。

## 2. App（iOS/Android/小程序）与桌面端统一事件埋点契约

- **事件命名**：固定小写蛇形三段式 `<domain>_<object>_<action>`（如 `checkout_order_submitted`、`editor_export_failed`），严禁随口起临时英文或拼音简称。
- **公共上下文信封（必填）**：

| 字段 | 说明与规范 |
| :--- | :--- |
| `event_id` | 客户端生成的 UUID v4（服务端按 `event_id` 幂等去重，容忍弱网重传） |
| `event_name` | 登记在仓库统一埋点字典（Schema Registry）中的标准事件名 |
| `occurred_at_ms` | 事件真实发生毫秒时间戳（与服务收到时间分离，离线补报不失真） |
| `session_id` / `anon_id` | 会话 ID + 随机生成、可重置的匿名安装 ID |
| `user_id_hash` | 登录后由业务 UID 单向加盐哈希映射（严禁直接上报手机号/身份证/真实姓名） |
| `platform` / `app_version` / `os_version` | 端标识（`web`/`ios`/`android`/`windows`/`macos`/`miniprogram`）与版本号 |
| `props` | 经服务端/客户端白名单过滤的业务属性，单事件大小 `<= 8 KB` |

- **离线批量与低功耗上报**：
  - 移动端/桌面端写本地 SQLite/IndexedDB 缓冲队列，满足「攒够 `20` 条 或 间隔 `15s` 或 切后台」时 gzip 压缩批量 POST；单批失败指数退避重传、最多保留 7 天防止撑爆本地磁盘；
  - Web 页面关闭前兜底用 `navigator.sendBeacon()` 发送最后批次（或 `fetch(..., { keepalive: true })`）。

## 3. 隐私合规门禁与分析存储选型

- **隐私弹窗门禁**：用户完成同意前仅允许必要崩溃统计或零采集匿名计数；绝对禁止在 `track()` / `logEvent()` / `capture()` 传入 `password`、`idCard`、`bankCard`、`phone`、`creditCard` 等明文 PII 字段。
- **Crash / ANR 与性能 RUM 联动**：Web 采 `CLS < 0.1`、`INP < 200ms`、`LCP < 2.5s` 与 JS `window.onerror`；移动端采 Native Crash + 卡顿堆栈 + 版本号回归对比。
- **统计分析存储演进路线**：
  1. **日活 `< 10 万` 事件**：PostgreSQL 按月声明式时间分区表 + 定时刷新物化视图（`REFRESH MATERIALIZED VIEW CONCURRENTLY`），零额外运维成本；
  2. **日增 `10 万 – 亿级` 行为明细**：引入 **ClickHouse**（ReplacingMergeTree 按 `event_id` 去重 + TTL 自动冷删）或 **Cloudflare Analytics Engine**，与 OLTP 主库物理隔离，严禁数据分析大聚合跑在在线交易主库上。
