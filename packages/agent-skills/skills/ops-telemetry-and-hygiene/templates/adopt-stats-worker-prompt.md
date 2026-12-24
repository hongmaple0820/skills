# 提示词模板：给站点接入第一方多站点计数 Worker（PV / UV / 今日 / 在线）

> 用法：复制下方代码块，把 `<...>` 占位符替换成你的真实值，整段交给执行任务的 Agent。
> 配套细节（KV 键布局、在线人数缓存、CORS、验收清单）在 `references/self-hosted-stats-worker.md`；若宿主已安装 `ops-telemetry-and-hygiene` 技能，让它先读这份参考文档再动手。
> 两种场景选一个：**A 复用已有共享 Worker（新项目最快）** / **B 从零自建一套（新账号或新域名）**；另有变体 C 只审计。
> 目标项目**已经有 Vercount 等第三方浏览计数**、只缺在线人数时，走变体 A 的「双源分项」模式（保留 Vercount 的全站访问 / 独立访客，只把在线与今日格接到 Worker），不要删掉重来；细节见 `references/self-hosted-stats-worker.md` §7.1。

---

## 变体 A · 复用已有的共享计数 Worker

```text
给项目 <PROJECT_NAME>（根目录 <PROJECT_ROOT>）接入访问统计：PV / UV / 今日 / 在线人数。
我们有一套自建的多站点共享计数 Worker：<STATS_ORIGIN>（例如 https://stats.hongmaple.top），
一个 Worker + 一个 KV 给多个项目分账，不要另建 Worker，也不要重复挂第二套第一方计数。

【站点 id】<SITE_ID>（小写字母/数字/连字符/下划线，2–32 位）
【允许来源】<SITE_ORIGINS>（例如 https://example.hongmaple.top, https://example.pages.dev）
【页面形态】<HUD / 概览区仪表组 / 页脚>（默认：首屏 HUD 四格：PV · UV · 在线 + 第二行「今日」）
【计数形态】<纯第一方（删掉旧第三方计数） / 双源分项（已有 Vercount 就保留它的全站访问 / 独立访客，只把在线与今日格接到 Worker）>
  —— 项目已接 Vercount 且产品要求保留时选「双源分项」，见下方第 3) 条；没有旧统计或产品同意迁移才选「纯第一方」。

第一步 · 探查（先看清楚再改）
- 找到共享 Worker 的源码与部署配置（通常是 <STATS_REPO>/stats-worker/src/index.js 与 wrangler.toml），
  确认它是多站点版（有 SITES 白名单、resolveSite、?site= 解析、KV 键带 <site> 段）；若是旧单站版，先把它升级成多站点版。
- 检查 <SITE_ID> 是否已在 SITES 白名单里，以及 <SITE_ORIGINS> 是否都在对应 origins 里；缺了就补上。
  注意：Cloudflare Pages 的实际域名可能是 <project>-<后缀>.pages.dev（以 wrangler pages deploy 输出为准），别照抄 <project>.pages.dev。
- 检查目标项目是否已有统计代码（搜 stats.、TELEMETRY、vercount 等）；有则改造，不要重复挂第二套。
- 若项目原先自带一套旧单站 Worker/KV：先确认旧数据可迁移（wrangler kv bulk get → 改 <site> 键段 → bulk put --remote，seen:* 保留 expiration），验收数字连续后再删除旧 Worker 与旧 KV。

第二步 · 实现
1) Worker（仅在需要时）：往 SITES 加站点；确保未知 site 返回 400 unknown_site 且不写任何 KV 键；
   CORS 只在白名单来源命中（或 http://localhost / 127.0.0.1 任意端口）时回显 Access-Control-Allow-Origin；/api/health 返回 sites 列表。
   在线能力：POST /api/ping?site=<SITE_ID>（body { vid }）只续 on:<site>:<vid> 不碰 PV/UV；
   快照回报 onlineCapped（list 到 1000 封顶）与 heartbeat（建议心跳秒数，如 60，必须远小于在线 TTL 300s）；
   onlineCount 按分钟 caches.default 缓存 { keys, capped }（不是纯数字）；snapshot 带 ownVid 时若列表未列到自己则 +1（capped 时不补，因 KV list 最终一致）。
   新增字段保持向后兼容：老 Worker 不回 heartbeat/onlineCapped 时，新前端按缺失跳过，不报错。
2) 前端：声明
   const TELEMETRY_API = '<STATS_ORIGIN>';
   const TELEMETRY_SITE = '<SITE_ID>';
   读写分离：GET /api/stats?site=<SITE_ID> 纯读；POST /api/hit?site=<SITE_ID> 才计数，body 为 { vid }。
   请求必须带 ?site= 并对回包校验 j.site === TELEMETRY_SITE，不符按失败处理（显示 —）；超时 12s、credentials omit、no-store。
   防污染四道闸：本地预览（localhost/127.0.0.1）只读不写；document.prerendering 不计数；
   navigator.webdriver 不计数；同一标签页会话用 sessionStorage 只放行一次 hit，其余走 60s 缓存。
   在线心跳：仅当快照带回 heartbeat 才定时 POST /api/ping（不涨 PV/UV），visibilitychange 回前台补发，offline 时停心跳。
   POST 失败或超时（12s）退化为一次纯 GET；两条都失败显示中性占位 — 并进入 offline，停心跳，绝不编造数字。
3) 展示：
   - 纯第一方：HUD/仪表组四格（PV / UV / 在线 + 「今日」取回包的 todayUv），数字用 font-variant-numeric: tabular-nums；
     状态机 loading → ready | offline，offline 时全为 — 且在线灯灭；在线为 0 时指示灯置灰停掉呼吸动画
     （data-online="idle"），不要 0 人还闪绿灯；onlineCapped 为 true 时在线显示 1000+。
   - 双源分项（已有 Vercount 时）：`vercount_value_site_pv` / `vercount_value_site_uv` 保留由 Vercount 主备端点
     （events.vercount.one/js → cn.vercount.one/js）填；本页浏览 `vercount_value_page_pv` 按产品可选，不需要就不渲染
     并连 span/i18n 键/断言一并删。第一方 Worker 写在线格 `hud-telemetry-online`，需要「今日」时再取快照 `todayUv`
     写 `hud-telemetry-today`（Vercount 无今日口径）；快照里的 pv / uv / todayPv 不渲染到 HUD，也不要出现
     hud-telemetry-pv / uv 节点。
     两套来源各自独立降级：容器分别挂 data-vercount 与 data-state（+ data-online），CSS 分开置灰，
     Vercount 失败只给 .pulse-vercount 加 data-i18n-title 指向「Vercount 不可用」文案，Worker 失败只给 .pulse-online
     与 .pulse-today 指向「在线/今日不可用」文案；任一方挂掉另一方读数照常显示，绝不清空已落地数字。脚注披露「浏览由 Vercount 提供 ·
     在线与今日由第一方 Worker 统计」（中英双语）。
4) 文案：脚注写明「本站自建聚合计数 · 无 Cookie · 不采集个人信息」（中英双语键集合同步）。

第三步 · 部署（绝对路径命令，先 Worker 后前端，两个互不依赖）
- 只有改了 Worker 才部署：npx --yes wrangler@4.160.0 deploy -c "<PROJECT_ROOT>/stats-worker/wrangler.toml"
- 发静态站：<该项目的发版命令>（不要因为加统计而改动它与 Worker 的部署解耦关系）
- 删旧 Worker 若报 "run a Workers-specific command in a Pages project"：到 Worker 目录执行，或加 -c "<worker>/wrangler.toml"。

第四步 · 验收（逐条给出真实输出）
- curl --compressed <STATS_ORIGIN>/api/health      → sites 数组含 <SITE_ID>
- curl --compressed <STATS_ORIGIN>/api/stats?site=<SITE_ID> → 200 且 site 字段等于 <SITE_ID>，含 onlineCapped/heartbeat
- curl --compressed <STATS_ORIGIN>/api/stats?site=nope     → 400 unknown_site
- POST /api/ping?site=<SITE_ID>（{vid}）→ 200，online>=1 且 pv/uv 不变
- curl -D - -H "Origin: <主域名>" <STATS_ORIGIN>/api/stats?site=<SITE_ID> → 回显 ACAO；镜像域同样验一次
- curl -D - -H "Origin: https://evil.example" 同上 → 没有 ACAO
- OPTIONS + Origin: http://localhost:8902 → 204 + 回显 ACAO
- 浏览器打开线上页：HUD 显示真实数字、无 JS 报错、请求 URL 带 ?site=<SITE_ID>；阻断统计域后降级为全 — 无未捕获报错
- 确认改造前后数字连续（没有归零）；部署后静态资源与本地哈希一致；旧 Worker 域名已不可访问

【铁律】
- 不写死数字，不用 localStorage 自增伪造 PV/UV。纯第一方形态下不接第三方计数脚本（Vercount/busuanzi/GA 等）；
  双源分项形态下允许保留已接入的 Vercount 负责全站访问 / 独立访客，但必须与 Worker 只负责在线（及可选的今日 todayUv）严格分账，不得让两套口径混写同一格。
- 所有计数 KV 键必须带 <site> 段；不同项目的账不能互相覆盖。
- 在线人数只能通过短 TTL 的 on:<site>:<vid> 键 + 按分钟缓存 { keys, capped } 来算，绝不每次请求裸 list（KV list 有独立日配额，爆了会静默归零）；
  列表没列到自己时的 +1 只允许放在服务端 snapshot 的 ownVid 补偿里（capped 时跳过），不要改成前端 Math.max 造假。
- 汇报里不要说「给静态站加了后端」：静态站仍是纯静态，计数 Worker 是独立部署的小服务。
- 不要执行任何 git push / 打标签，除非我明确要求。

【交付物】改动文件清单（含每个文件改了什么）、部署与验收的真实命令输出、仍未确定的事项（如有）。
```

---

## 变体 B · 从零自建一套（Cloudflare Worker + KV）

```text
给站点 <PROJECT_NAME>（根目录 <PROJECT_ROOT>，线上域名 <SITE_ORIGIN>）从零自建访问统计：
PV / UV / 今日 / 在线人数。用 Cloudflare Worker + KV 做一套「多站点共用」的第一方计数服务，
部署在 <STATS_DOMAIN>（如 stats.<your-domain>），以后其他项目也能直接接入。

【站点 id】<SITE_ID> 【允许来源】<SITE_ORIGINS>
【KV 命名空间】新建一个 KV（或复用已有的 <KV_NAMESPACE_ID>），binding 名 STATS_KV

第一步 · 写 Worker（<PROJECT_ROOT>/stats-worker/src/index.js，约 250 行，零依赖）
- 端点：GET /api/stats?site=<id> 纯读；POST /api/hit?site=<id> 计数并返回同一份快照；
  POST /api/ping?site=<id> 只续在线（不碰 PV/UV、不写限流键）；快照回报 onlineCapped 与 heartbeat（建议秒数，明显小于在线 TTL）；
  GET /api/health 返回 { ok, sites: Object.keys(SITES) }；OPTIONS 返回 204 + CORS 头。
- 多站点：export const SITES = { <SITE_ID>: { label, origins: [...] } }；
  resolveSite(url) 读 ?site=（省略落默认站点，兼容旧前端），SITE_ID 正则 /^[a-z0-9][a-z0-9_-]{1,31}$/；
  不在白名单返回 400 { ok:false, error:'unknown_site', known:[...] } 且不写任何 KV 键。
- KV 键全部带 <site> 段：pv:total:<site> / uv:total:<site> / pv:d:<site>:<YYYY-MM-DD> /
  uv:d:<site>:<date> / seen:d:<site>:<date>:<vid> / seen:all:<site>:<vid> /
  on:<site>:<vid>（TTL 300s）/ rl:<site>:<vid>:<10s 时间片>（TTL 60s，KV TTL 下限就是 60）。
- 日期按 Asia/Shanghai（UTC+8）切；访客标识用前端 localStorage 随机 UUID，入 KV 前 SHA-256 取前 16 hex；
  拿不到时用 IP+UA+当日哈希兜底；不落原始 IP、不写 Cookie。
- 在线人数 = 数 on:<site>: 前缀的短 TTL 键；必须包在 onlineCount(env, site, now) 里，
  用 caches.default 按分钟缓存 { keys, capped }（缓存 key 带 site）；snapshot 里禁止出现裸 KV list；
  KV list 最终一致：snapshot(env, site, now, ownVid) 在自己 hit/ping 后若列表未列到自己则 +1（capped 时不补）。
- 同访客 10 秒限流：命中时直接返回当前快照（不报错、不 +1）。
- CORS：只在来源属于任一 SITES 站点的 origins，或是 http://localhost|127.0.0.1|\[::1\] 任意端口时，
  回显 Access-Control-Allow-Origin；其余不下发该头；响应带 Vary: Origin。

第二步 · 配置（<PROJECT_ROOT>/stats-worker/wrangler.toml）
- name、main = "src/index.js"、compatibility_date、workers_dev = true；
- [[kv_namespaces]] binding = "STATS_KV" id = "<KV_ID>"；
- [[routes]] pattern = "<STATS_DOMAIN>" custom_domain = true。
- 把 stats-worker/ 排除在静态产物白名单之外（它独立部署，不随站点发版）。

第三步 · 前端
- const TELEMETRY_API = 'https://<STATS_DOMAIN>'; const TELEMETRY_SITE = '<SITE_ID>';
- GET /api/stats?site=<SITE_ID> 纯读；POST /api/hit?site=<SITE_ID> 计数（body: { vid }）；
  统一 fetchStats(hit)，超时 12s；校验 r.ok、j.ok === true、j.site === TELEMETRY_SITE。
- 防污染：本地预览只读不写；document.prerendering 不计数；navigator.webdriver 不计数；
  同标签页会话 sessionStorage 只 hit 一次，其余走 60s 缓存；失败显示 —，绝不编造数字。
- 在线心跳：快照带 heartbeat 才定时 POST /api/ping（不涨 PV/UV），visibilitychange 回前台补发，offline 停心跳。
- 展示四格：PV · UV · 在线 + 第二行「今日」（todayUv）；状态机 loading → ready | offline；
  在线 0 人时指示灯置灰停动画（data-online="idle"）；onlineCapped 显示 1000+；数字 tabular-nums；脚注披露「自建聚合计数 · 无 Cookie」。

第四步 · 测试与门禁
- 写 Worker 行为测试（Node 直接 import worker + 内存 KV mock 实现 get/put/list）至少 8 条：
  默认站点兼容 / 未知 site 400 且 KV 为空 / 两站账目不串 / CORS 三道 / health 含 sites / site 大小写不敏感 /
  ping 只续在线不算访问且调用方立即算在线 / 新站每条线上来源都拿得到 ACAO。
- 在项目 docs:health 加静态契约：SITES、resolveSite、SITE_ID、unknown_site、health 回报 sites、
  KV 键含 pv:total:${site} 与 on:${site}:；前端含 TELEMETRY_SITE、'?site='、回包 site 校验、HUD 四格节点；
  snapshot 里禁止裸 list；配对应负向测试（注入脏样本必须失败）。
- 保留一个「无头浏览器不计数」的事实：自动化验收只看到 GET 属正常，POST 由单元测试覆盖。

第五步 · 部署与验收（真实绝对路径命令）
- npx --yes wrangler@4.160.0 deploy -c "<PROJECT_ROOT>/stats-worker/wrangler.toml"
- 再发静态站；然后用 curl --compressed 逐条验：/api/health、/api/stats?site=<SITE_ID>、
  /api/stats（无参）、/api/stats?site=nope（400）、带合法 Origin 回显 ACAO、带非法 Origin 无 ACAO、
  OPTIONS+localhost 204；最后浏览器看线上 HUD 显示真实数字、无 JS 报错。
- 把「怎么给新项目接入」（往 SITES 加一条 + 重新部署 + health 核对）写进项目 DEPLOY 文档。

【铁律】
- 不写死数字、不用 localStorage 自增伪造 PV/UV、不接第三方计数脚本当第一方读数。
- 所有 KV 键带 <site> 段；白名单 + 正则双卡，未知 site 不写任何键。
- 在线人数只能短 TTL 键 + 按分钟缓存 list；KV TTL 下限 60s；同一 key 写入约 1 次/秒（上量后迁 Durable Objects）。
- 汇报里不要说「给静态站加了后端」：静态站仍是纯静态，计数 Worker 是独立部署的小服务。
- 不要执行任何 git push / 打标签，除非我明确要求。

【交付物】新增/改动文件清单、部署输出、验收逐条结果、给新项目的接入说明。
```

---

## 变体 C · 只检查现有实现是否合规（审计模式）

```text
检查 <PROJECT_NAME>（<PROJECT_ROOT>）的访问统计是否合规，逐条给证据（文件:行 + 命令输出），不要改代码：
1) 是否多站点共用（SITES 白名单 + ?site= + KV 键带 <site> 段 + 未知 site 400 且不写键 + health 回报 sites）；
2) 是否读写分离（GET 纯读、只有 POST /api/hit 计数），前端是否校验回包 site；
3) 在线人数是否走短 TTL 键 + 按分钟缓存 list（缓存是否含 {keys,capped}、有无 ownVid 补 1 兜底最终一致、有无 heartbeat 心跳、有没有裸 list / 会不会打爆 KV list 日配额）；
4) CORS 是否只回显白名单来源（含镜像域），异地来源是否拿不到 ACAO；本地 localhost 是否放行；
5) 前端防污染四道闸（本地只读 / prerender / webdriver / sessionStorage 只 hit 一次）与失败降级（显示 —，不编数字）；
6) HUD/仪表组是否四格齐全（或按双源分项：Vercount 全站访问/独立访客 + Worker 在线/今日格，且无 hud-telemetry-pv/uv 混写）、在线 0 人是否置灰不闪、是否 tabular-nums、是否披露无 Cookie 与来源；
7) 有没有契约测试与负向测试，snapshot 裸 list 是否被门禁挡住。
最后按「通过 / 不通过 / 建议」三栏汇总，任何「我认为没问题」都必须附证据。
```
