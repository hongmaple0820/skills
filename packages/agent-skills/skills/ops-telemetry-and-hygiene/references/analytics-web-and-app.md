# 网站与 App / 桌面端数据统计分析、埋点 Schema 与数仓选型

## 1. Web 站点统计三方案选型（实测驱动、禁造假）

1. **① 专业统计服务（如 51.la / Plausible）**：只采集并在后台看漏斗报表；从官方可信域名加载 + `try/catch` + 拦截静默降级，不拖垮首屏。
2. **② 公共计数接口（如 Vercount）**：纯静态站前台展示首选；主备端点（`events.vercount.one` → `cn.vercount.one`）降级，两端都不可达留中性占位 `—`，严禁写死数字或用 `localStorage` 自增伪造访问量。读数是 host-keyed 的（见 1.1）。
3. **③ 同源第一方接口（CF Pages Functions + D1 / 自建 Edge）**：Page 零第三方 `<script>` 兼容严格 CSP；服务端以「日盐值 + Hash(UA/IP)」匿名去重统计 UV，不写跟踪 Cookie；历史基数一次性入库且与增量严格区分。

### 1.1 前台读数纪律（HUD / 概览区）

- **放置**：首屏规格面板或概览区内的 in-flow「仪表组」——小标题 + `<dl>` 读数行 + 一行脚注；**不进页脚、不做悬浮浮层**（浮层遮挡正文、和回顶/回底抢位置）。数字用等宽 / `font-variant-numeric: tabular-nums` + `min-width` 防填充时跳动；窄屏保持「固定标签列 | 数字」单行，不要标签一行数字一行。
- **先探厂商契约再设计**：读它的线上脚本、`curl` 它的接口。Vercount 只返回 `site_pv` / `page_pv` / `site_uv`，**没有在线人数字段**；`vercount_value_*` 的 span 由厂商脚本自己填，但写入常在 `onload` 之后 1–3 秒。展示哪些读数由产品定（本页浏览可选，删掉就一并删 span id / 词典键 / 门禁断言，并把门禁改成「不得回流」）。
- **host-keyed 聚合陷阱**：按 host 计数的服务会把共享域放进同一个桶——`*.github.io` 是所有仓库共用一个桶，`*.pages.dev` 同理。确认方法：拿裸 host 根路径调同一接口，返回的总数和本站子路径一样就说明共享。处理：维护自有域信任名单（`example.com` 及子域），**共享域上不注入厂商脚本**，读数显示 `—`，并用独立状态（如 `data-count-state="mirror"`）把脚注改成「计数只在主域统计」；切语言后仍成立。
- **自愈状态机**（厂商脚本异步、会迟到，面板不能撒谎也不能抖）：
  - 状态 `pending → ok | unavailable`（可加 `mirror`），脚注文案是状态的纯函数；
  - 别在 2–3 秒内定论：主备端点耗尽后继续按秒轮询约 30 次，仍未填上才 `unavailable`；
  - **绝不清空已经落地的数字**（`—` 只是初始态，不是惩罚）；数字迟到立刻翻回 `ok`；
  - 每行独立状态：在线人数失败不得拖累访问量 / 访客数两行；
  - `applyLang()` 末尾重算脚注，否则切换语言会把状态文案覆盖回静态默认；
  - 门禁：状态推导函数、轮询函数、`applyLang` 重算调用、信任名单函数都写成针脚并配负向断言。
- **脚注披露来源**（如「Vercount 计数 · PubNub 在线」）+ 声明只采聚合计数、不采表单内容。
- **四格 HUD 与「今日」口径**：第一行 `PV · UV · 在线`，第二行单独标「今日」（取今日访客 `todayUv`，人数维度，与 UV/在线同一条叙事线）；页脚若保留「今日浏览」是 PV 维度，两处标签不同就不打架，别都叫「今日」。
- **双源分项（已有 Vercount 又想要在线，别推倒重来）**：Vercount 负责 `全站访问 / 独立访客`（`vercount_value_site_pv/site_uv`；`本页浏览 page_pv` 按产品可选，不展示就连 span/i18n 键/断言一并删），第一方统计 Worker 负责**在线人数**（`hud-telemetry-online`），需要时再取快照的 `todayUv` 渲染「今日」（`hud-telemetry-today`，Vercount 没有今日口径）；Worker 的 `pv/uv/todayPv` 不渲染到 HUD。两套来源各自独立状态与降级：容器挂 `data-vercount`（Vercount）与 `data-state`（Worker）两组属性 + `data-online="idle|live"`，CSS 分开置灰（Vercount 挂只灰浏览/访客格、Worker 挂只灰在线与今日格），各自一条不可用 `title` 文案（中英成对），任一方失败绝不清空另一方已落地的数字；脚注披露双源（「浏览由 Vercount 提供 · 在线与今日由第一方 Worker 统计」）。门禁同时断言两套端点/节点都在，并禁止 Worker 的 `hud-telemetry-pv/uv` 回流。
- **在线为 0 的视觉纪律**：不要 0 人还亮呼吸绿灯——用独立状态（如 `data-online="idle"`）把圆点置灰并停掉动画；首屏「装热闹」会让人对后面所有数字失效。真实体量下在线长期是 0–1 人，如实显示，别用 `Math.max(n, 1)` 以外的花活。

### 1.2 「当前在线」：静态站没有后端怎么选

并发在线需要**跨访客共享状态**，纯客户端算不出来（本地 Tab 数、`localStorage` 自增都是假的），先明确取舍：

| 路线 | 准确度 | 成本 |
| :--- | :--- | :--- |
| 自建 serverless + KV / Durable Object（**推荐，已落地蓝图见 `self-hosted-stats-worker.md`**） | 高，自己可控，多项目可共用一套 | 多一个独立部署的 Worker + 部署凭据 + 跨域白名单 |
| **双源分项**：Vercount 展示全站访问 / 独立访客 + 第一方 Worker 算在线（可带今日 `todayUv`）（**已有 Vercount 的项目首选，见 `self-hosted-stats-worker.md` §7.1**） | 在线高、浏览沿用既有 Vercount 不迁移 | 同上，但不必拆旧计数，两套独立降级 |
| 第三方公开 presence（如 PubNub 公开 demo keyset 的 channel occupancy） | 中，受共享 key 限流 | 零部署零注册 |
| 不做 | — | 只展示累计读数 |

**自建路线要点**（完整实现、KV 键布局、在线人数缓存、CORS、验收与踩坑见 `self-hosted-stats-worker.md`）：一个 Cloudflare Worker + 一个 KV 给所有项目分账（`?site=<id>` + `SITES` 白名单），读写分离（`GET /api/stats` 纯读、`POST /api/hit` 计数），在线 = 近 5 分钟 `on:<site>:<vid>` 短 TTL 键计数且 `list` 必须按分钟缓存；前端四道闸防污染（本地只读 / prerender / webdriver / sessionStorage 只 hit 一次），失败显示 `—` 不编数字；在线 0 人时指示灯置灰不闪。只有这一个方案能同时给出「在线 + 累计 + 多项目共用」且不依赖第三方。

第三方落地要点（PubNub demo keyset 实测可用，端点 `ps.pndsn.com/v2/presence/sub-key/demo/channel/<ch>`）：
- **channel 独占命名**（如 `<project>-site-online`）；occupancy 语义 = 最近 5 分钟发过心跳的会话数；
- 每浏览器一个稳定 uuid 存 `localStorage`（`ml-` + 16 hex），刷新与多标签页算一人；隐私模式退回按次生成；
- 心跳每 120s，读 occupancy 每 60s；`pagehide` 时 `leave`，`pageshow` 且 `event.persisted` 时补心跳；
- occupancy 可能比本页心跳慢一拍 → 页面开着至少算自己：`Math.max(n, 1)`；
- 先验 CORS：`curl -D - -H "Origin: https://<站点>" <端点>` 必须回 `Access-Control-Allow-Origin`，没验证不要接；
- 失败只让这一行显示 `—`（独立 `data-online-state`），不影响其他读数；共享 demo key 有速率限制、随时可能被限流，文档写明降级行为与升级路径（自己的 keyset 或自建）；
- presence 是 channel 级、与域名无关，镜像站同样显示；uuid 随机匿名，不采集个人信息。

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
