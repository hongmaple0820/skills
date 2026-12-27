# R13：伙伴推荐轮播、公告条与作者官网首位

沉淀自 `ai-game-box` v11.16.0 的顶部层序改造与开源发布面升级模板 R13。适用于官网需要展示赞助商 / 伙伴 / 公告的零构建静态站。

## 1. 准入范围：赞助推荐允许进文档与公告

- **允许进入的三处载体**（可同时使用，也可只选其一）：
  1. 官网页顶的**伙伴轮播**（`#partner-rail`，置顶固定，最显眼但不遮挡主 CTA）；
  2. **开源项目说明文档**：README 的「伙伴 / 赞助 / Sponsors」区块、文档站说明区（`docs/` 或 `site/` 的说明页）中的伙伴清单；
  3. **公告轮播条 / 公告页**（`#notice-bar` 或站内公告区）：公告与伙伴推荐可共用，但公告与推广在视觉与文案上必须可区分。
- **底线**：
  - 推广必须可辨识（`sponsored: true` 或文案明示「赞助 / 合作伙伴」），不得伪装成产品功能、路线图条目或公告事实；
  - 不占用核心能力卡、教程 / FAQ / 算法正文与首屏主 CTA；文档正文里不放联盟追踪链接（放站内赞助页或伙伴清单里）；
  - 不写死价格、不承诺折扣、不做倒计时等诱导；文案克制（「只在真的合用的时候才放」），不搞成硬广；
  - **合作是要收费的（2026-12-24 作者明确）**：伙伴位必须收费或利润分成，**不免费上车、不做免费友情链接**；**价格不在站内公开、不设自助定价 / 私自改价，只能由作者本人一对一确认**。文案不得写成「不卖广告位 / 不收排版费 / 免费」这类免费口径（与作者收费安排冲突），`applyDesc` 必须写明「收费或利润分成 + 联系作者本人」，CTA 也指向联系作者本人；对外披露推广的同时不把报价写死。

## 2. 顶部层序（硬规则，两条不能颠倒）

| 层 | 元素 | 定位 | 关键样式 |
| :--- | :--- | :--- | :--- |
| 1 | 页头 `.site-header` | `position: sticky; top: 0; z-index: 80` | 高度用 `--header-h`（桌面 66px / 窄屏 60px） |
| 2 | **伙伴轮播 `.partner-rail`** | **`position: sticky; top: var(--header-h); z-index: 70`** | **必须有实色 `background-color: var(--bg)`** + `border-bottom` + 轻投影；高度 `--rail-h`（桌面 52 / 窄屏 50） |
| 3 | **公告条 `.notice-bar`** | **`position: relative; z-index: 45`（不置顶，随页面滚走）** | 紧跟轮播下方，禁止再写 `position: sticky` |
| 4 | 正文 / back-to-top | 常规文档流 | 不压住置顶条 |

- **实色底是硬要求**：只写半透明背景或纯 `linear-gradient(...)` 会让滚动正文从轮播下方透出来（iframe / 图片 / 亮色卡片尤其明显）；渐变只能叠在实色底之上。
- 两条同时常驻底部会吃掉首屏高度并互相遮挡——置顶位只属于伙伴轮播（v11.16 用户裁决），公告条不再置顶。
- 轮播关闭（`hidden`）或被路由隐藏时，占位高度应自然归零（`height: var(--rail-h)` 在 `[hidden]` 下由 UA 的 `display:none` 归零），页头和正文不应留下空洞。

## 3. 轮播第一位固定是作者官网

- **第一帧永远是作者官网** `https://scale-os.hongmaple.top/`，`target="_blank" rel="noopener noreferrer"`，带 `data-rail-author` 标记，文案含「作者官网 / Author Site」+ 一句作品说明（如「SCALE OS 与 Memloom 作者 · 更多作品与工程方法论」）。
- 作者官网**不是赞助位**：`sponsored: false`、`kind: 'author'`、**不带任何联盟参数 / `ref` / `utm`**，不受赞助金额与竞价影响，**永远 `slot: 0`**。
- 赞助商排在作者官网之后，按固定顺序（数据数组顺序 / `slot`）展示，**禁止按出价动态排序、禁止把赞助商插到首位**；末尾保留「伙伴位开放中」招募帧（链接到站内赞助页，如 `#/sponsors`）。
- **单一事实源**：`data/sponsors.js`（或 `docs/sponsors.js`），条目字段建议：
  `id / kind('author'|'partner') / status / slot / name / mark / url / display / sponsored / since / tagline{zh,en} / desc{zh,en} / cta{zh,en}`；联盟链接只出现在赞助商条目的 `url`（带 `ref` / `utm` 并在披露文案里说明返佣）。
- HTML 第一帧可静态写死作者官网（保 SEO / 无 JS 可见），但必须与数据源一致：门禁同时校验「`#partner-rail` 内第一个轮播帧的 `href` 是作者官网且带 `target="_blank"`」与「数据源含作者官网条目且 `sponsored: false`」。

## 4. 交互、无障碍与披露

- **轮播节奏**：≥ 2 帧才自动轮播（单帧静止）；间隔 **`4500ms`（4.5 秒一帧，3 帧一轮约 13.5 秒）**——2026-12-24 用户实测反馈 6.5 秒太慢后定稿，不要再调回 6.5 秒；用命名常量（如 `RAIL_INTERVAL_MS = 4500`）承载，不要写散落的数字字面量；鼠标悬停 / 键盘聚焦 / 页面不可见（`visibilitychange`）暂停。
- **`prefers-reduced-motion: reduce` 不能停住轮播**（2026-12-24 v11.16.2 纠错）：Windows 关「动画效果」/ 远程桌面很常见地命中 reduce，早先写成 `if (reduce) { 画首帧; return; }` 会让整条轮播静止，用户只会报「赞助商没轮播」。正确做法是**照常 4.5 秒切内容、只关掉过渡动画**：监听 `matchMedia('(prefers-reduced-motion: reduce)')`（含 `change`，兼容旧 `addListener`），命中时给 `#partner-rail` 加 `is-instant`，CSS 写 `.partner-rail.is-instant .pr-slide{transition:none;transform:none}` 与 `.partner-rail.is-instant .pr-go{transition:none}`。禁止 `if (reduce) { … return; }` 这种整条停轮播的写法。
- 悬停 / 聚焦 / 切后台三条暂停规则是刻意的交互约定，不能为了「让它一直在动」删掉——用户若问「为什么没轮播」，先查是否命中这三条（尤其鼠标停在条上），再查是否命中 reduce 停轮播，最后查是否被旧缓存脚本命中。
- **可关闭**：`×` 按钮带双语 `aria-label`，点击后写 `dataset.dismissed`（或 `sessionStorage`）并设 `hidden=true`（`display:none`），本页不再出现；刷新/新会话可按产品决定是否恢复（`sessionStorage` 会话内记住即可）。
- **进赞助页自动隐藏**：路由切到赞助页（如 `#/sponsors`）时 `rail.hidden = true`，避免「在广告页里放广告」；离开后恢复。
- **锚点滚动避让**：`stickyTopOffset()` = 页头实测高度 + 轮播可见时实测高度 + 12；`setRoute` 与 `[data-scroll]` 点击统一减去它（轮播被关闭 / 隐藏时自动回落），并设 `html { scroll-padding-top: calc(var(--header-h) + var(--rail-h) + 20px) }`。**禁止写死 `-70` / `-80` 之类魔法数字**。
- **窄屏（≤680px）**：轮播高度 50px，`pr-body` 纵向排布、文案单行 `text-overflow: ellipsis`（容器与子项 `min-width: 0`），标记缩小，整条无横向溢出；切语言后重测（英文长文案）。
- **i18n**：新增键中英成对（`sponsor.railTag`、`sponsor.railAuthorTitle`、`sponsor.railAuthorLine`、`sponsor.railAuthorGo` 等），`data-i18n` 引用的每个键两侧都存在。
- **披露纪律**：联盟链接在赞助页 / 文档伙伴区明示「含返佣链接、通过链接购买作者可能获得佣金」；赞助商条目 `sponsored: true` 并在列表里可标注；不把赞助写成背书，不伪造合作伙伴。
- **收费与议价纪律**：合作方式只能是**收费**或**利润分成**；禁止在站内、README 或模板里写死价格 / 折扣 / 免费承诺；也不接受合作方「私自订价格」，统一口径为「价格不公开，联系作者本人（鸿枫）一对一谈」。门禁需校验中英 `sponsor.desc` / `sponsor.applyDesc` 都含「收费或利润分成」且指向作者本人，并禁止「不卖广告位 / 不收排版费」等免费口径回流。

## 5. 门禁与负向测试（`docs:health` / `release-surface-audit.mjs`）

`release-surface-audit.mjs` 新增 `r13-partner-rail` 检查：仅当官网检出伙伴轮播（HTML 含 `id="partner-rail"` 或样式含 `.partner-rail`）时启用，否则记 `info` 跳过。启用时逐项校验：

1. 轮播样式规则（`.partner-rail{...}`）含 `position: sticky` + `top: var(--header-h)` + 非透明的 `background-color`（`var(--bg)` / hex / rgb 均可，`transparent` 或 `rgba(...,0)` 判失败）；
2. 公告条（`.notice-bar{...}`，若存在）**不得**含 `position: sticky`，且含 `position: relative`；
3. `#partner-rail` 内第一个轮播帧（`<a ... class="...pr-slide...">`）的 `href` 必须是作者官网 `https://scale-os.hongmaple.top/` 且带 `target="_blank"`；
4. 数据源文件（`data/sponsors.js` / `docs/sponsors.js` / `site/sponsors.js` 任一存在）必须含作者官网条目：作者官网 URL + `sponsored: false`，且作者条目不得带 `ref=` / `utm_` 联盟参数；
5. 锚点避让：若站点脚本定义了路由/锚点滚动（存在 `scrollTo`），不得出现写死的页头偏移魔法数字（如 `- 70` / `- 80`），应有动态量（`stickyTopOffset` / `offsetHeight`）；
6. 轮播节奏与暂停规则：脚本含 `RAIL_INTERVAL_MS = 4500` 且 `setInterval` 使用该常量（不得写死或回退 6500）；`pointerenter` 暂停、`visibilitychange` 暂停两条规则不得删；`prefers-reduced-motion: reduce` 须走 `is-instant`（CSS 含 `.partner-rail.is-instant .pr-slide{…transition:none}`），**不得出现 `if (reduce) { … return; }` 把整条轮播停住**。

7. 收费口径：数据源 / i18n 的 `sponsor.desc` 与 `sponsor.applyDesc`（中英两侧）必须写明**收费或利润分成**并指向**联系作者本人**，不得出现「不卖广告位 / 不收排版费 / 免费上车」等免费口径；价格不得写死数字。

- `docs:health`（或项目等价门禁）同步上述契约并为每一项配**负向测试**（字符串替换注入脏样本：首帧被换成赞助商 / 删作者官网条目 / 轮播不 sticky / 公告条又变 sticky / 缺实色底 / 间隔改回 6500 / 删悬停暂停 / `if (reduce) … return` 停轮播 / 缺 `is-instant` / `js/app.js` 缺 `?v=` 戳记 / 赞助文案改回「不收排版费」免费口径 / 漏写收费或利润分成），锚点必须与源码逐字一致。
- 浏览器实测（Playwright / headless）必须验：桌面 1440 与 390 窄屏下轮播 `position: sticky` 且滚动 900px 后 `top` 仍等于页头高度、公告条 `top` 为负（已滚走）、`documentElement.scrollWidth <= innerWidth`、无 `pageerror`；截图确认实色底不透字。
- **两种媒体上下文都要测**：`reducedMotion: 'no-preference'` 与 `'reduce'` 各开一次，4.5 秒后都应换到第 2 帧（`'reduce'` 下 rail 带 `is-instant`）；并在悬停、`visibilitychange` 隐藏时确认暂停。

## 6. 静态资源缓存戳与「明明发了却没生效」

- **根因（2026-12-24 v11.16.2）**：Cloudflare Pages 对 `/js/*` 默认给 `Cache-Control: public, max-age=14400, must-revalidate`（4 小时），而 `index.html` 是 `max-age=0`；若 HTML 里写的是裸 `js/app.js`（无 `?v=`），浏览器继续命中旧脚本，用户就会觉得「改了没反应 / 赞助商不轮播」。
- **两条一起做**：
  1. `index.html` 引用的 CSS / `data/*.js` / `js/*.js` 全部带 `?v=<发布日期+序号>` 戳记（如 `?v=20261224a`），发版改到 `b`；
  2. `_headers` 给 `/css/*`、`/js/*`、`/data/*` 写 `! Cache-Control` **再**写 `Cache-Control: public, max-age=0, must-revalidate`（`deploy-cf-pages.mjs` 与 `publish-manifest.mjs` 两个生成器都要一致；`!` 摘除仍建议保留，免得与其它规则同名拼接）。**注意实测坑（2026-12-24）**：自定义域名所在 Cloudflare zone 的默认 Browser Cache TTL 是 4 小时，会盖过 `_headers` 写的 Cache-Control——`curl -sSI /js/app.js?v=…` 仍返回 `public, max-age=14400, must-revalidate`。要真的降到 0，得在 zone 的 Caching → Configuration 把 Browser Cache TTL 设为 **Respect Existing Headers**（或配 Cache Rules）；但**最可靠的保证是 `?v=` 戳记**：新 URL 必是新请求，不依赖 zone 设置。所以两条都要做，别只靠 `_headers`。
- 门禁校验：`index.html` 必须含 `js/app.js?v=` 与 `css/style.css?v=`；负向测试去掉戳记要失败。
- 线上排查顺序：① `curl -sSI https://<域名>/js/app.js?v=<戳记>` 看是否 200 且内容哈希等于本地（`Cache-Control` 若仍是 `max-age=14400`，是 zone 默认 Browser Cache TTL 所致，优先核对 HTML 的 `?v=` 是否已更新）；② 比对线上与本地文件 SHA-256；③ headless 分别用 `reducedMotion: 'reduce' | 'no-preference'` 观测首帧与 5 秒后的 `is-active` 索引（`reduce` 下 rail 应带 `is-instant` 且照样换帧）。


## 7. 主站纯数据联邦（`MapleDataClient v2.2.0`）、0ms 秒显三码热更新与非激活帧防叠压

当作者生态存在「1 个主站（SSOT）+ N 个独立风格子站」矩阵时，子站严禁从主站拉取统一 UI/CSS 破坏自身品牌感，而应采用 **纯数据联邦 + 单副本自同步 + 本地 0ms 秒显热更新**：

1. **职责边界（纯数据层，零 UI 注入）**：
   - **主站（SSOT）**：公开提供只读 CORS JSON/二进制接口——`/api/sponsors?surface=subsite`（`slot: 0` 永驻主站官网、`sponsored: false`）、`/api/works`（作品矩阵）、`/api/friends`（友链）、`/api/assets/{wechat-group-qr,knowledge-planet-qr,wechat-public-qr,wechat-id-qr}`（全站二维码单一源，响应头带 `Access-Control-Allow-Origin: *`、`ETag` 与边缘 SWR 缓存 `public, max-age=300, s-maxage=3600, stale-while-revalidate=86400`）。
   - **子站**：各自用原生视觉体系渲染赞助商、作品矩阵与友链，并**完全独立维护本站公告**（主站永不导出公告）。
   - **统一 `<=5` 滑动圆点窗口**：通过 `MapleDataClient.computePaginationWindow(activeIndex, total, 5)` 将长公告/多轮播圆点硬封顶在 5 个以内，边缘点缩小提示可滑动。
2. **0ms 本地秒显 + 后台主站热替换（彻底消灭 6 秒边缘冷启动白框）**：
   - **反模式**：直接把远程主站 `/api/assets/*` URL 赋给 `<img>` 初始 `src`——若主站边缘函数冷启动耗时 5–6 秒，子站首屏二维码会长时间显示空白或裂图。
   - **标准正例（`MapleDataClient v2.2.0` `bindResilientImg` / `bindInstantQrImg`）**：
     - 发版前各子站通过 `scripts/sync-master-bundle.mjs` 非阻塞拉取主站最新 JSON 快照与 3 张二维码，单副本原地覆盖至本仓静态目录；
     - 浏览器渲染时，若回退链含本地备份路径，**0ms 直接渲染随包同步的本地二维码**（标记 `data-mpk-qr-source="local-instant"` 并同步 `data-zoom-src` / `[data-zoom]`）；
     - 后台通过离屏 `new Image()` 静默探测主站 `/api/assets/*`（12s 超时 + 令牌防并发竞态），仅在成功解码且 `naturalWidth > 0` 后无缝热替换 `img.src` 与灯箱大图地址（标记 `master-live`）；
     - 本地备份自身损坏时自动回退远程链，纯远程链保持顺序回退。
3. **非激活轮播帧彻底隔离（杜绝盒模型重叠与触摸穿透）**：
   - 绝对定位叠放的 `.pr-slide` / `.car-slide` 除 `opacity: 0; pointer-events: none;` 外，**必须补充 `visibility: hidden;`**，且在渲染与切换时同步写入 **`aria-hidden="true" tabindex="-1"`**（仅激活帧 `aria-hidden="false" tabIndex = 0`）。
   - 严禁在遍历 DOM 集合时把 `$$()` 误写成单元素 `$()`，避免 `$(...).forEach is not a function` 阻断圆点切换与二维码热替换。
4. **独立子站各自发版自同步流水线**：
   - 每个子站在 `package.json` 的 `prebuild` 与 `scripts/deploy-site.mjs` / CI 工作流中接入 `sync-master-bundle.mjs`（主站异常或断网时告警并保留本地兜底，绝不阻断发版）；
   - `wrangler pages deploy` 传 `--commit-dirty=true` 消除前置同步刷新时间戳引发的无害脏树告警，并锁定稳定 Wrangler 版本（如 `wrangler@4.160.0`）。
