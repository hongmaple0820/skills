# 第一方多站点计数 Worker（Cloudflare Worker + KV）落地蓝图

> 解决什么问题：纯静态站（Cloudflare Pages / GitHub Pages / 对象存储直传）要显示 **PV / UV / 今日 / 在线人数**，还要 **一套服务给多个项目共用**，且不引入第三方 `<script>`（CSP 友好、数字不被共享域串桶）。
> 参考实现：一个约 250 行的 Worker + 一个 KV 命名空间，路由 `stats.<your-domain>`，支持 `?site=<id>` 分账。下文所有命令用 `<project-root>` / `<stats-domain>` 占位。

## 1. 选型：什么时候走这条路

| 需求 | 路线 |
| :--- | :--- |
| 只要一个公有数字、零部署 | 公共计数接口（Vercount 一类，读数是 host-keyed，见 `analytics-web-and-app.md` §1.1） |
| 要「在线人数」但零部署 | 第三方公开 presence（PubNub demo keyset，见 §1.2） |
| **要稳定在线人数 + 多项目共用 + 完全可控 + 免费** | **本蓝图：第一方 Cloudflare Worker + KV** |

先纠正一个说法：这是**独立的计数 Worker**，不是「给静态站加了后端」——静态产物照旧纯静态直传，Worker 单独部署、单独回滚；Worker 挂了页面只把读数显示成 `—`，正文与交互不受影响。它只有 5 个路由（stats / hit / ping / health / OPTIONS）、没有登录/数据库表/模板渲染。

**为什么不用公共计数接口凑合**（实测）：

| 现象 | 根因 |
| :--- | :--- |
| 刷新一次 PV 自己 +1 | 它只有「写入」接口，拿它当读接口用必然虚高 |
| UV 恒为 0 | 跨域 fetch 不带访客标识，服务端算不出独立访客 |
| 多个域名各记一份账 | 按 url / host 分桶 |
| 压根没有在线人数字段 | 接口契约里就没有 |

## 2. 架构与端点契约

```
浏览器 ──POST /api/hit?site=<id>（每标签页会话一次）───┐
        ├─POST /api/ping?site=<id>（在线心跳，60s 一次）──┤
        └─GET  /api/stats?site=<id>（纯读，不计数）────────┤
                                                         ▼
                                    stats.<your-domain>（Cloudflare Worker，多站点共用）
                                                         ▼
                                        KV 命名空间（每个 site 一组 key，互不串账）
```

| 路由 | 方法 | 作用 | 返回 |
| :--- | :--- | :--- | :--- |
| `/api/stats?site=<id>` | GET | 纯读快照，**绝不计数** | `{ok,site,pv,uv,todayPv,todayUv,online,onlineCapped,heartbeat,day,ts}` |
| `/api/hit?site=<id>` | POST | 计一次访问并返回同一份快照 | 同上（带 `site`） |
| `/api/ping?site=<id>` | POST | **只续在线**（写 `on:<site>:<vid>`），不碰 PV/UV、不写限流键 | 同上（带 `site`） |
| `/api/health` | GET | 探活 + 回报白名单，部署后一眼核对 | `{ok:true,service,sites:["aigv",...]}` |
| `*` | OPTIONS | CORS 预检 | 204 + CORS 头 |
| 未知路径 | * | — | 404 `{ok:false,error:'not_found'}` |
| 未登记 site | GET/POST | 拦下，**不写任何 KV 键** | 400 `{ok:false,error:'unknown_site',known:[...]}` |

四条硬约束：

1. **读写分离**：`GET` 只读，只有 `POST /api/hit` 写 PV/UV；`POST /api/ping` 只续在线键，不算访问。页面刷新、多标签页复用都不会灌水。
2. **回包必带 `site`**：前端校验 `j.site === TELEMETRY_SITE`，白名单配错时宁可显示 `—` 也不把别人的数字画到自己页面上。
3. **省略 `?site=` 走默认站点**：改造上线期间老前端（不带参数）继续记到默认站，数字不断档；全部改造完再考虑是否要求显式带参。
4. **health 回报 `sites`**：`Object.keys(SITES)`，加完新项目部署后 `curl` 一眼确认白名单生效。

**新增字段必须向后兼容**：老版 Worker 不回 `heartbeat` / `onlineCapped`，新前端要按「字段缺失 = 关掉该项能力」处理（没有 `heartbeat` 就不发 ping，没有 `onlineCapped` 就当未截断）——这样先后部署顺序颠倒也不会报错或死循环。

## 3. KV 键布局（每个键都带 `<site>` 段）

| 键 | 含义 | TTL |
| :--- | :--- | :--- |
| `pv:total:<site>` | 累计浏览 | 永久 |
| `uv:total:<site>` | 累计访客 | 永久 |
| `pv:d:<site>:<YYYY-MM-DD>` | 当日浏览 | 永久（按天分键） |
| `uv:d:<site>:<YYYY-MM-DD>` | 当日访客 | 永久 |
| `seen:d:<site>:<date>:<vid>` | 当日去重 | 48h |
| `seen:all:<site>:<vid>` | 终身去重 | 365d |
| `on:<site>:<vid>` | 在线标记（近 5 分钟活跃） | 300s |
| `rl:<site>:<vid>:<10s 时间片>` | 同访客限流 | 60s |

- **所有键必须拼 `${site}`**：漏一段就是新项目覆盖老项目的账（门禁要卡 `pv:total:${site}`、`on:${site}:` 这类字面形态）。
- **site 白名单 + 格式正则双卡**：`SITES` 决定谁能用，`/^[a-z0-9][a-z0-9_-]{1,31}$/` 决定名字长什么样；`?site=` 大小写不敏感（统一 `toLowerCase()`）。放任任意 `?site=` 会在 KV 里长出无数野前缀，把账号级免费配额吃干净。
- **日期按 `Asia/Shanghai`（UTC+8）切**：`new Date(now + 8*3600*1000).toISOString().slice(0,10)`，和用户认知的「今日」一致。
- **加新项目只改 `SITES` 一处**（site id + 允许的 origins），重新部署 Worker 即生效，不用新建 Worker、不用新绑域名。

```js
export const SITES = {
  aigv: {
    label: 'AI Game Vault',
    origins: ['https://aigv.example.com', 'https://aigv.pages.dev'],
  },
  // 新项目：site id 小写字母/数字/连字符/下划线，2–32 位
  mygame: { label: 'My Game Site', origins: ['https://mygame.example.com'] },
};
const DEFAULT_SITE = 'aigv';            // 老前端不带 ?site= 的兼容兜底
const SITE_ID = /^[a-z0-9][a-z0-9_-]{1,31}$/;

function resolveSite(url) {
  const raw = String(url.searchParams.get('site') || DEFAULT_SITE).trim().toLowerCase();
  if (!SITE_ID.test(raw)) return '';
  return Object.prototype.hasOwnProperty.call(SITES, raw) ? raw : '';
}
```

## 4. 在线人数：短 TTL 键 + 按分钟缓存 `list` + 心跳 + 自己补 1（最容易埋雷的一步）

**原理**：`POST /api/hit` 与 `POST /api/ping` 时给访客写一个 `on:<site>:<vid>` 键，TTL 300 秒；「在线」= 数这个前缀下还有多少个键。这是唯一需要「数键个数」的地方。

**雷 1 · list 配额**：KV 的 `list` 有**独立的每日配额**（免费层 1000 次/天），而每一份 `GET /api/stats` 都会触发一次。页面一多，配额先被打爆，之后 `list` 开始抛错——表现是**在线人数永远是 0，且没有任何报错**，是线上最难查的一类静默降级。

**雷 2 · 列表最终一致**：`list` 是最终一致的，**刚 `put` 的 `on:` 键可能十几秒后才出现在列表里**。只靠 `list` 会让刚打开页面的访客看到「在线 0 人」，即便他自己就在线。

**雷 3 · 必须知道「是否封顶」**：`list` 单次上限 1000 个键，到顶就不可信了；如果缓存里只存一个数字，调用方既没法判断自己是否已在列表里，也没法告诉前端「1000+」。

**解法**：用 `caches.default` 按分钟缓存 *结构化结果* `{ keys, capped }`（不是纯数字），缓存 key 带 `site`；`snapshot(env, site, now, ownVid)` 在列表没列到调用方自己时补 1（封顶时不补）：

```js
const HEARTBEAT = 60;   // 秒；快照回报给前端的建议心跳间隔，必须明显小于 ONLINE_TTL

async function onlineCount(env, site, now) {
  const bucket = Math.floor(now / 60000);
  const cache = typeof caches !== 'undefined' ? caches.default : null;
  const cacheKey = new Request(`https://stats.internal/online/${site}/${bucket}`);
  let entry = null;
  if (cache) {
    const hit = await cache.match(cacheKey);
    if (hit) {
      try {
        const cached = await hit.json();
        if (cached && Array.isArray(cached.keys)) entry = { keys: cached.keys, capped: cached.capped === true };
      } catch (_) {}
    }
  }
  if (!entry) {
    let keys = [], capped = false;
    try {
      const list = await env.STATS_KV.list({ prefix: `on:${site}:`, limit: 1000 });
      keys = list.keys.map((k) => k.name);
      capped = Boolean(list.list_complete === false || list.cursor);   // 过千 → 前端显示 1000+
    } catch (_) { /* 配额打爆/抖动：如实 0，不编数字 */ }
    entry = { keys, capped };
    if (cache) {
      try { await cache.put(cacheKey, new Response(JSON.stringify(entry), { headers: { 'Cache-Control': 'max-age=120' } })); } catch (_) {}
    }
  }
  return entry;
}

// snapshot(env, site, now, ownVid) 内：
const capped = presence.capped === true;
const keys = presence.keys || [];
let online = keys.length;
if (ownVid && !capped && !keys.includes(`on:${site}:${ownVid}`)) online += 1;   // 刚 hit/ping 过的调用方自己一定在线
// 回包：{ ..., online, onlineCapped: capped, heartbeat: HEARTBEAT }
```

**心跳（`POST /api/ping?site=<id>`）**：在线窗口 5 分钟，只靠打开页面 hit 一次的话，停留超过 5 分钟就会掉线。前端在快照带回 `heartbeat`（秒）时每隔这么久发一次 `POST /api/ping`（body 同样 `{ vid }`），只写 `on:<site>:<vid>`，**不碰 PV/UV、不写限流键**；`visibilitychange` 切回前台补发一次。老 Worker 不回 `heartbeat` → 前端静默不发 ping（向后兼容）。

代价是在线数最多旧 60 秒（窗口本身 5 分钟，且 KV list 自带边缘缓存，这点延迟在误差内）；同分钟的 `list` 结果被缓存，期间新访客靠「自己补 1」保证本人可见在线 ≥1。**不要**为了让数字立刻变而裸调 `list`，也不要在前端做 `Math.max(n, 1)` 之外的花活（服务端已按「调用方自己算在线」补偿，前端只如实展示 + `onlineCapped` 显示 `1000+`）。

## 5. 限流、访客标识与隐私

- **同访客 10 秒只计一次**：`rl:<site>:<vid>:<Math.floor(now/1000/10)>`；读不到才继续计数，写完返回快照。前端还有一道 `sessionStorage` 每标签页会话只 hit 一次，服务端这道是脚本灌水的兜底。
- **TTL 下限是 60 秒**：KV `expirationTtl: 30` 会直接 400（`Invalid expiration_ttl`）→ Worker 1101；限流键写死 60。
- **访客标识**：前端 `localStorage` 随机 UUID（键名 `<site>:vid`），**入 KV 前一律哈希**（SHA-256 取前 16 hex）；拿不到 vid 时退化为 `IP + UA + 当日` 的哈希，仅用于去重，不落原始 IP、不落原始 UUID。
- **无 Cookie**：不写任何跟踪 Cookie，不采集表单内容，前端脚注写明「只采聚合访问计数」。
- **限流路径的计数**：`POST /api/hit` 命中限流时返回当前快照（200），不报错——前端拿到数字即可，不需要区分。

## 6. CORS 与多站点白名单

```js
const LOCAL_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;

function allowedOrigin(origin) {
  if (!origin) return '';
  if (LOCAL_ORIGIN.test(origin)) return origin;        // 本地预览任意端口永远放行
  for (const site of Object.values(SITES)) {
    if (site.origins.includes(origin)) return origin;  // 任一登记站点的来源
  }
  return '';
}
```

- **只在白名单命中时才下发 `Access-Control-Allow-Origin`**，其余来源拿不到 ACAO 头，浏览器直接拒绝这次跨域读（等于「不认识这个来源」）。
- 响应带 `Vary: Origin`；预检 `OPTIONS` 回 204 + `Access-Control-Allow-Methods: GET, POST, OPTIONS`、`Access-Control-Allow-Headers: Content-Type`、`Access-Control-Max-Age: 86400`。
- 新增项目**记得把它的线上域名（包括镜像域）写进对应站点的 `origins`**，否则前端永远显示 `—` 且控制台报 CORS——这是接入最常见的「看起来部署成功了但读不到数」。
- 本地调试 `http://localhost:8902` 这类地址不用登记，永远放行；页面在本地是只读不写（见 §7）。

## 7. 前端接入（读写时机、状态机与 HUD）

**时机表**（防污染四道闸，全部保留）：

| 场景 | 行为 |
| :--- | :--- |
| 本地预览（`localhost` / `127.0.0.1`） | 只读不写，页脚来源标「只读」 |
| 预渲染快照（`document.prerendering`） | 不计数 |
| 无头浏览器（`navigator.webdriver`） | 不计数——**自动化验收看不到 `POST /api/hit` / `POST /api/ping` 是正常的**，别误判成坏了；验证 `POST` 用 Worker 单元测试 |
| 同一标签页会话重复加载 | `sessionStorage` 放行一次 hit，其余走 60s 缓存；心跳在同标签页内持续续在线 |
| 在线心跳 | 快照带回 `heartbeat`（秒）才启用：定时 `POST /api/ping`（仅写 `on:` 键，不涨 PV/UV），`visibilitychange` 切回前台补发；字段缺失（老 Worker）静默跳过 |
| 接口不可达 / 超时（12s） | 只显示中性占位 `—`，**绝不编造数字**；`POST` 失败退化为一次纯 `GET`；进入 offline 后停心跳，恢复 ready 再重启 |

请求统一走一个函数，读写都带 `?site=`：

```js
const TELEMETRY_API = 'https://<stats-domain>';
const TELEMETRY_SITE = '<site-id>';        // 必须出现在 Worker 的 SITES 白名单里

async function fetchStats(hit) {
  const opts = hit
    ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ vid: visitorId() }) }
    : { method: 'GET' };
  const r = await fetchWithTimeout(
    TELEMETRY_API + (hit ? '/api/hit' : '/api/stats') + '?site=' + encodeURIComponent(TELEMETRY_SITE),
    opts, 12000
  );
  if (!r || !r.ok) return null;
  let j = null;
  try { j = await r.json(); } catch (_) { return null; }
  if (!j || j.ok !== true) return null;
  if (j.site && j.site !== TELEMETRY_SITE) return null;   // 防止白名单配错串账
  return j;
}
```

**HUD 四格**（用户裁决的形态）：第一行 `PV · UV · 在线`，第二行单独标「今日」（取 `todayUv`，人数维度，与 UV/在线同一条叙事线；页脚如果保留「今日浏览」是 PV 维度，两处标签不同就不打架）：

```html
<div class="hud-card hud-float three" id="hud-telemetry" data-state="loading">
  <span>站点访问统计</span>
  <b><i id="hud-telemetry-pv">—</i><em>PV</em>·
     <i id="hud-telemetry-uv">—</i><em>UV</em>·
     <i id="hud-telemetry-online">—</i><em>在线</em></b>
  <span class="hud-sub"><i id="hud-telemetry-today">—</i><em>今日</em></span>
</div>
```

- 状态机 `loading → ready | offline`；`offline` 与 `loading` 全部显示 `—` 且灯灭；`observeStats((snapshot, status) => …)` 把状态一并回调，`status === 'offline'` 时同时停掉心跳并置 `data-online="idle"`。
- **在线灯只在真有在线人数时亮**：`card.dataset.online = online > 0 ? 'live' : 'idle'`，CSS 里 `[data-online="idle"]` 把圆点置灰、停掉呼吸动画——0 人在线还闪绿灯，首屏立刻没人信。
- **封顶显示**：`snapshot.onlineCapped === true` 时在线一格显示 `1000+`，不要显示 `1000` 假装精确。
- 数字用 `font-variant-numeric: tabular-nums`，切换语言重算标签但不覆盖状态。
- 脚注写「自建聚合计数 · 无 Cookie · 不采集个人信息」（中英双语 i18n 键同步，测试卡两语键集合一致）。

### 7.1 双源分项形态：Vercount 管浏览 + 第一方 Worker 管在线 / 今日（已有 Vercount 的项目不要推倒重来）

站点已经接入 Vercount（或其他公共计数接口）展示浏览 / 访客，只缺在线人数时，**不要删掉 Vercount 换纯 Worker**，而是按「双源分项」各管一摊：

- **分工**：`全站访问`（`vercount_value_site_pv`）与 `独立访客`（`vercount_value_site_uv`）由 Vercount 负责；`本页浏览`（`vercount_value_page_pv`）按产品需要可选，**不展示就连 span、i18n 键、断言一起删掉**（skills 站即只保留全站访问 + 独立访客）。第一方 Worker 负责**在线人数**（`hud-telemetry-online`），需要「今日」时再取快照里的 `todayUv`（`hud-telemetry-today`）——Vercount 没有今日口径，今日只能由 Worker 提供；Worker 的 `pv / uv / todayPv` 不渲染到 HUD，避免同一页出现两套口径的浏览 / 访客数字。
- **两套来源各自独立降级**（关键，不能一损俱损）：容器上挂两个独立状态属性——`data-vercount="loading|ready|offline"`（Vercount）与 `data-state="loading|ready|offline"`（Worker），再配 `data-online="idle|live"`。CSS 分别置灰：`[data-vercount="offline|loading"] .pulse-vercount .pulse-value` 只影响 Vercount 负责的浏览 / 访客格；`[data-state="offline|loading"] #hud-telemetry-online, #hud-telemetry-today` 只影响在线与今日两格。任一方挂掉，另一方读数照常显示。
- **两套不可用提示**：Vercount 失败在 `.pulse-vercount` 上设 `data-i18n-title="pulseUnavailable"` + `title`，Worker 失败在 `.pulse-online` 与 `.pulse-today` 上设 `data-i18n-title="pulseOnlineUnavailable"` + `title`；切语言时用统一 `applyStaticI18n()` 重新翻译 `[data-i18n-title]`，不写死某一种语言。i18n 词典要成对提供两条键，别复用同一条文案。
- **Vercount 就绪判定**：注入主端点脚本（`events.vercount.one/js`）失败回退备用端点（`cn.vercount.one/js`）；用 `MutationObserver` 观察实际渲染的 `vercount_value_*` span 文本变化，任一项填入数字即 `data-vercount="ready"` 并清掉不可用 `title`；端点耗尽后约 9 秒仍全为占位 → `offline`，**不清空已落地的数字**。厂商脚本写 DOM 常迟到，别 2–3 秒就判死。
- **Worker 侧不变**：仍走 §7 的四道闸 + `hit`/`ping` + `heartbeat` 心跳 + `sessionStorage` 60s 快照缓存；`fetchTelemetry(mode)` 统一 `'/api/' + mode + '?site=' + encodeURIComponent(SITE)`，`paintTelemetry` 只写 `hud-telemetry-online` / `hud-telemetry-today`、`data-state`、`data-online` 与 `.pulse-online` / `.pulse-today` 的 `title`，不碰 Vercount 的 span。
- **脚注披露双源**：写明「浏览由 Vercount 提供 · 在线与今日由第一方 Worker 统计」（中英各一条；若无今日则去掉今日字样），别把两家来源混称「本站统计」。
- **门禁**：HTML 同时含 `vercount_value_site_pv`、`vercount_value_site_uv` 与 `hud-telemetry-online`（今日可选 `hud-telemetry-today`；`page_pv` 选了才要求），且**不含** `hud-telemetry-pv/uv`；`site.js` 同时含 Vercount 主备端点、实际渲染的 `vercount_value_*`、`stats.hongmaple.top`、`/api/hit`、`/api/ping`、`?site=`；CSS 独立置灰选择器都要在；任何一条缺一不可。Playwright 验收要分别模拟「Vercount 被阻断」与「Worker 被阻断」两个场景，确认只有对应读数变灰且另一方仍显示真数。

## 8. 部署、验收与解耦

**`wrangler.toml` 关键项**（`wrangler` 固定版本，与发版脚本一致，例如 `4.160.0`）：

```toml
name = "my-stats"
main = "src/index.js"
compatibility_date = "2026-12-01"
workers_dev = true

[[kv_namespaces]]
binding = "STATS_KV"
id = "<kv-namespace-id>"

[[routes]]
pattern = "stats.<your-domain>"
custom_domain = true
```

```bash
# 1) 先发 Worker（改了 stats-worker/ 才需要跑，不随静态站发版）
npx --yes wrangler@4.160.0 deploy -c "<project-root>/stats-worker/wrangler.toml"
# 2) 再发静态站（Worker 与主站互不依赖，顺序反了也只是读数短暂显示 —）
node "<project-root>/scripts/deploy-site.mjs" --target cloudflare
```

**部署前必须核实的两件事**：

- **Pages 的真实域名**不是想当然的 `<project>.pages.dev`：`wrangler pages deploy` 输出里的实际子域可能带随机后缀（实测 `model-atlas` 项目实际是 `model-atlas-deh.pages.dev`）。把它写进 `SITES.<id>.origins` 前先用部署输出/控制台确认，否则镜像域读不到数还报 CORS。
- **在含 `pages_build_output_dir` 的目录里跑 `wrangler delete` 会被误判成 Pages 项目**（报 "It looks like you've run a Workers-specific command in a Pages project"）：必须 `cd` 到 Worker 所在目录，或用 `-c "<worker>/wrangler.toml"` 指定配置。删除后 `curl` 旧域名应连接失败/无响应（不是 404 JSON），才算真删干净。

**验收清单**（全部用 `curl --compressed`，裸 `curl` 拿不到压缩正文）：

| 检查 | 期望 |
| :--- | :--- |
| `GET /api/health` | `sites` 含本站 id（共享 Worker 含全部站点） |
| `GET /api/stats?site=<id>` | 200，`site == <id>`，含 `pv/uv/todayPv/todayUv/online/onlineCapped/heartbeat` |
| `GET /api/stats`（无参） | 200，落到默认站点（老前端不断档） |
| `GET /api/stats?site=nope`、`?site=../etc` | 均 400 `unknown_site`，且 KV 里无该前缀键 |
| `POST /api/ping?site=<id>`（body `{vid}`） | 200，`online >= 1`，但 `pv`/`uv` **不变** |
| `curl -D - -H "Origin: https://<site-origin>"` | 回显 `Access-Control-Allow-Origin`（主域与镜像域各验一次） |
| `curl -D - -H "Origin: https://evil.example"` | **没有** ACAO 头 |
| `OPTIONS + Origin: http://localhost:8902` | 204 + 回显 ACAO |
| 浏览器打开线上页 | HUD `state=ready`、`data-online=live`（或 `idle` 当 online=0），四格有数字，无 JS 报错；只发出一次 `GET /api/stats?site=<id>`（无头下无 hit/ping 属预期） |
| 阻断统计域再打开 | HUD 降级 `state=offline`、四格全 `—`、无未捕获报错 |
| 线上资源哈希 | 部署后静态资源与本地 SHA-256 一致（防缓存旧版；改 JS/CSS 记得 bump `?v=`） |
| 改造连续性 | 改造前后 `pv`/`uv` 连续增长，不归零（迁移旧键见 §10） |

发布顺序安全：**先 Worker 后前端**。旧前端不带 `?site=` 走默认站点；新前端带 `?site=<id>` 命中白名单。新字段（`heartbeat`/`onlineCapped`）对老前端是多余字段无影响，老 Worker 对新前端是缺失字段被跳过，两边都能用，回滚互不影响。

## 9. 把契约钉进测试

**Worker 行为测试**（Node 直接 `import worker from '../stats-worker/src/index.js'`，自带内存 KV mock 实现 `get/put/list`，不用起服务）：

1. 不带 `site` 默认记到默认站点（老前端兼容）；
2. 未登记的 site 400，且 KV 是空的（不产生野前缀）；
3. 两个站点共用同一 Worker 但账目互不串（临时往 `SITES` 挂一个测试站点，`try/finally` 清掉）；
4. CORS：登记来源回显、未登记来源没有 ACAO、`http://localhost:PORT` 放行；
5. health 返回 `sites` 且含本项目的 id；
6. `?site=AIGV` 大小写不敏感；
7. `POST /api/ping` 只续在线不算访问：`pv/uv` 不变、`online >= 1`、快照带 `heartbeat`，且调用方刚 ping 过即使 list 还没列出也算在线（模拟 KV list 最终一致）；
8. 登记了新站后，它的**每条**线上来源（主域 + 镜像域）都能拿到 ACAO。

**静态契约门禁**（写进项目的 `docs:health`，配负向测试）：

- Worker：`SITES` 导出、`resolveSite`、`SITE_ID`、`unknown_site`、`health` 回报 `Object.keys(SITES)`、KV 键含 `pv:total:${site}` / `on:${site}:`；
- 前端：`TELEMETRY_SITE`、`'?site='`、`encodeURIComponent(TELEMETRY_SITE)`、回包 `j.site` 校验；HUD 节点 `hud-telemetry-online` / `hud-telemetry-today`；
- 反回归：`snapshot` 里不许出现裸 `AIGV_STATS.list(`（只允许 `onlineCount` 里带缓存地 list）；旧通道域名不许回到 CORS 白名单；
- Worker 不进静态产物白名单（它独立部署）。

**负向测试锚点要跟着签名改**：门禁用字符串替换注入脏样本，函数签名从 `onlineCount(env, now)` 改成 `onlineCount(env, site, now)` 后，旧测试替换不到目标串 → 变异没发生 → 断言必挂。改签名时同步改负向测试的替换锚点。

## 10. 踩坑速查

| 坑 | 现象 | 解法 |
| :--- | :--- | :--- |
| KV `list` 配额 | 上线几天后在线人数恒为 0，无报错 | `onlineCount` 里按分钟 `caches.default` 缓存，key 带 site |
| KV `list` 最终一致 | 刚 hit/ping 完自己刷页面，在线还是 0 | 缓存存 `{keys, capped}`；`snapshot(..., ownVid)` 列表没列到自己时补 1（capped 时不补），并写单测固定该行为 |
| 在线 5 分钟就掉线 | 用户停留超过窗口，人数不涨反跌 | 快照回报 `heartbeat` 秒数，前端定时 `POST /api/ping` 续在线键（不碰 PV/UV）；`visibilitychange` 切回前台补发 |
| 缓存只存数字 | 没法判断调用方是否已在列表里，也没法显示 `1000+` | 缓存 JSON `{keys, capped}`，`list_complete === false` / 有 `cursor` 即封顶 |
| KV `expirationTtl` 下限 | `Invalid expiration_ttl of 30`，Worker 1101 | TTL 最小 60 秒 |
| KV 读缓存约 60 秒 | 清账 / 改完键 / 批量迁移后 `/api/stats` 还是旧值 | 先用 `wrangler kv key get --remote` 确认键值已写入，再等约 60 秒复核，别急着以为没写进去 |
| 接驳历史基数（单站迁到共享 Worker 分账） | 沿用旧 Worker 的 PV/UV 要连续不归零 | `wrangler kv bulk get` 导出旧 KV 全部键 → 键名改写为 `<site>` 段（`pv:total:<site>` 等；`seen:*` 保留原 `expiration`）→ `wrangler kv bulk put --namespace-id=<id> --remote`；写入后读缓存 ~60s 才反映 |
| 共享 Worker 加新站读不到数 | Worker 已登记，页面仍 `—`、控制台 CORS | Pages 实际域名可能带后缀（如 `model-atlas-deh.pages.dev`），以部署输出为准补进 `origins`；主域 + 镜像域都要列 |
| `wrangler delete` 误判 Pages | 报 "run a Workers-specific command in a Pages project" | 目录里有 `pages_build_output_dir` 的 `wrangler.toml` 时，`cd` 到 Worker 目录或 `-c "<worker>/wrangler.toml"` 再 `wrangler delete <name> --force` |
| 老 Worker / 老 KV 残留 | 迁移完了旧域名还在回包、旧 KV 占配额 | 迁移验收通过后删旧 Worker（旧域名应无响应）与旧 KV（`kv namespace delete --namespace-id=<id> -y`，不可逆，确认已迁完再删） |
| `wrangler kv key delete` 只能一个个删 | 清账脚本里 `spawnSync npx ENOENT` | 用 `wrangler kv bulk delete` + JSON 文件一次删完 |
| 要接驳历史基数 | 换服务/清账后想保连续性 | `wrangler kv key put "pv:total:<site>" "<N>" --namespace-id=<id> --remote`，只写总量，其余从当天开始长 |
| Cloudflare 邮箱混淆 | 线上页面渲染正常但**所有交互失效**、`DOMContentLoaded` 不触发 | CF 会注入 `email-decode.min.js` 阻塞解析；页面里用 `<!--email_off-->` / `<!--/email_off-->` 关掉（判据：`__cf_email__` 计数为 0，`mailto:` 原样保留），并加门禁 |
| 静态站抓取不带压缩 | `curl` 拿不到正文、哈希对不上 | 加 `--compressed` |
| 无头验收看不到计数请求 | 只有 `GET` 没有 `POST` | `navigator.webdriver` 按设计不计数，`POST` 由单元测试覆盖 |
| 负向测试假通过 / 假失败 | 门禁注入后仍「不报错」或签名一改必红 | 注入锚点必须随函数签名同步 |
| 在线 0 人还闪绿灯 | 首屏「装热闹」，数字很快没人信 | `data-online="idle"` 置灰停动画 |
| 一个 key 的写入速率 | 高并发下 `pv:total` 这种单键 read-modify-write 可能丢增量 | KV 同一 key 写入约限 1 次/秒且非原子；日均几百 PV 的站点无感，流量上量后迁 Durable Objects（精确在线/原子计数）或 Workers Analytics Engine |
| 把新站点 origins 塞进老 site 条目 | 新站读数跟老站混成一份账 | 复用同一个 Worker + 域名时也要给新站**新增独立 `SITES` 条目与新 site-id**（独立 KV 前缀），不要把新域名加进老站点的 `origins` 里去共用账本 |
| `file://` 本地浏览器验收拿到 `—` | 本地双击 `index.html` 打开，HUD 恒 `offline`、控制台 CORS | `file://` 的 Origin 是 `null`，Worker 只放行登记域 + `http://localhost`，按设计拒绝；本地验收要起 `http://localhost:<port>` 静态服务再测，别误判成线上坏了 |
| 从第三方 Vercount 迁移后仍有旧读数 | 页面同时出现两套计数或门禁报残留 | 先定形态：① 走纯第一方 → 连 `<script>` 注入、`vercount_value_*` span、i18n 键、门禁断言一起删，并把「不得回流」写进门禁；② 走双源分项（§7.1）→ 旧 span 保留但只允许 Vercount 填，Worker 读数不得写进 HUD 的浏览/访客格，门禁禁止 `hud-telemetry-pv/uv/today` 回流 |
| 双源分项后「一边挂全灰」 | Vercount 被广告插件拦截或 Worker 不可达时，整个 HUD 一起变灰 / 清空 | 两套独立状态属性（`data-vercount` 与 `data-state`）+ 两条独立 CSS 置灰选择器 + 两条 i18n `title` 键；任一方失败只置灰自己负责的读数，绝不清空另一方已落地的数字 |
| Worker 快照带了 pv/uv/today 但 HUD 只显示在线 | 容易误把 Worker 的 pv/uv 也画到 Vercount 的格子里，造成两套口径打架 | 混合形态下 `paintTelemetry` 只写 `hud-telemetry-online` / `data-state` / `data-online`，不碰任何 `vercount_value_*` 节点；契约测试断言 HTML 无 `hud-telemetry-pv/uv/today` |
| `deploy-pages@v4` 报多份同名 artifact | GitHub Pages 镜像部署失败，即使 artifact 上传成功 | 对失败 run 用 `gh run rerun --failed` 会累积同名 `github-pages` artifact；改用 `gh workflow run <file>.yml` 触发全新 run，别反复 `--failed` |

## 11. 容量与升级路径

- **免费层额度**：KV 读 10 万次/天、写 1000 次/天、`list` 1000 次/天——**账号级共享**，多站点只是分键不分配额，站点越多越依赖 §4 的缓存。
- **写入量估算**：每访客每次会话约 1 次 `POST /api/hit`（写 5–7 个键 + 几个读），所以免费写额度约能撑每天几百到一千次「新会话」；在线短 TTL 键会周期性重写。
- **上量后的迁移顺序**：① 同 key 写入限速/丢更新 → Durable Objects（每站一个 DO 做原子计数 + 精确在线）；② 要行为明细漏斗 → Workers Analytics Engine / ClickHouse（见 `analytics-web-and-app.md` §3）。
- **多站点共享** = 一个 Worker 一个 KV；隔离靠键前缀 + 白名单，不靠多套部署。管理成本只有一处 `SITES`。

## 12. 给新项目接入的最短路径

1. 往 Worker 的 `SITES` 加一条（id + 线上 origin，含镜像域；**Pages 实际域名以 `wrangler pages deploy` 输出为准**，常带随机后缀）；2. 重新部署 Worker 并补/跑 Worker 行为测试（含 ping、新站来源 ACAO）；3. `curl --compressed https://<stats-domain>/api/health` 确认新 id 出现、`/api/stats?site=<id>` 返回该站；4. 前端抄 §7（纯第一方四格）或 §7.1（双源分项：已有 Vercount 就保留全站访问 / 独立访客，只把在线与今日接 Worker）的 `TELEMETRY_SITE`、`request('?site=')`、四道闸与心跳（`heartbeat` 字段有才发 ping）；5. 若从旧单站 Worker 迁移：先 bulk 迁键保住旧数字，验收 `pv/uv` 连续后再删旧 Worker 与旧 KV；6. 线上浏览器看一眼 HUD（`state=ready`、数字、`data-online`）、请求 URL 带 `?site=<id>`，再阻断统计域确认降级为全 `—`。可在 `templates/adopt-stats-worker-prompt.md` 找到可直接交给其他 Agent 的提示词。

## 13. 实战：复用已有共享 Worker 给第二个站点接入（不新建 Worker / 域名）

已有共享 Worker（如 `stats.hongmaple.top`，一个 Worker + 一个 KV 服务多个项目）时，给新站点接入只做「加 site-id + 改前端」，**不新建 Worker、不新建统计域名、不新建 KV**。关键核对点（以 scale-engine 接入为实测样本）：

1. **先探查是否已是多站点版**：确认 Worker 源码有 `SITES` 白名单、`resolveSite`、`?site=`、所有 KV 键带 `<site>` 段、`/api/health` 回报 `sites: Object.keys(SITES)`。若仍是单站版（键写死 `pv:total:aigv`、无 `?site=`），先升级成多站点版再接入。
2. **新站点 = `SITES` 新条目 + 新 site-id**：`DEFAULT_SITE` 保持老站点不变（老前端不带 `?site=` 不断档）；**不要把新站的域名加进老站点的 `origins`**，否则两站账本混在一起。独立 site-id 保证 KV 前缀隔离、数字不串账。
3. **origins 填裸 origin，不带路径**：GitHub Pages 镜像 `https://<user>.github.io/<repo>/` 的 origin 是 `https://<user>.github.io`（无路径），主域 `https://<site>.hongmaple.top` 也要列；`curl -D - -H "Origin: ..."` 逐一验证回显 ACAO、非法 Origin 无 ACAO、`OPTIONS + http://localhost` 回 204。
4. **同步修 Worker 测试里的硬编码**：旧测试常写死 `assert.deepEqual(j.known, ['aigv'])`，加站点后必挂；改成 `Object.keys(SITES)` 才不会每加一站就红。
5. **前端不要重复挂两套计数，但也不必推倒已用的 Vercount**：两选一，按产品裁决——
   - **纯第一方**：删掉旧 `<script>` 注入、`vercount_value_*` span、相关 i18n 键与门禁断言，换成第一方四格 HUD（`hud-telemetry-pv/uv/online/today`）；门禁改为校验第一方 marker 并**禁止第三方端点/span 回流**。
   - **双源分项（skills 站实测采用）**：保留 Vercount 负责全站访问 / 独立访客（本页浏览 `page_pv` 不展示），把**在线人数**与**今日访客**（快照 `todayUv`）接到第一方 Worker（`hud-telemetry-online` / `hud-telemetry-today`）；两套状态独立（`data-vercount` / `data-state` + `data-online`）、各自置灰与 `title`、脚注披露双源；门禁改为校验「`vercount_value_site_pv/site_uv` + `hud-telemetry-online`（`hud-telemetry-today` 可选、`page_pv` 选了才要求）」但**禁止** `hud-telemetry-pv/uv` 与 Worker 的 pv/uv 读数落进 HUD（详见 §7.1）。
6. **部署顺序与解耦**：先 `npx --yes wrangler@<pin> deploy -c "<共享Worker>/wrangler.toml"` 部署 Worker，再发静态站（两者互不依赖，Worker 不随静态站发版）。静态站若暂不发布，Worker 已就绪、线上旧前端也不受影响。
7. **验收两条线**：Worker 侧 `curl --compressed` 走 health / stats / unknown_site / CORS / POST 计数与连续性；前端侧用 `http://localhost` 起静态服务跑浏览器（**别用 `file://`**，Origin=null 会被拒），核对 live 读真实数、请求带 `?site=<id>`、阻断统计域降级全 `—`、窄屏无溢出、0 JS 报错。
