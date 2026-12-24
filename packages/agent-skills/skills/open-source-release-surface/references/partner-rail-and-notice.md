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
  - 不写死价格、不承诺折扣、不做倒计时等诱导；文案克制（「只在真的合用的时候才放」），不搞成硬广。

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

- **轮播节奏**：≥ 2 帧才自动轮播（单帧静止）；间隔约 `6500ms`；鼠标悬停 / 键盘聚焦 / 页面不可见（`visibilitychange`）暂停；`prefers-reduced-motion: reduce` 下不自动轮播，只显示首帧（保留手动切换更好）。
- **可关闭**：`×` 按钮带双语 `aria-label`，点击后写 `dataset.dismissed`（或 `sessionStorage`）并设 `hidden=true`（`display:none`），本页不再出现；刷新/新会话可按产品决定是否恢复（`sessionStorage` 会话内记住即可）。
- **进赞助页自动隐藏**：路由切到赞助页（如 `#/sponsors`）时 `rail.hidden = true`，避免「在广告页里放广告」；离开后恢复。
- **锚点滚动避让**：`stickyTopOffset()` = 页头实测高度 + 轮播可见时实测高度 + 12；`setRoute` 与 `[data-scroll]` 点击统一减去它（轮播被关闭 / 隐藏时自动回落），并设 `html { scroll-padding-top: calc(var(--header-h) + var(--rail-h) + 20px) }`。**禁止写死 `-70` / `-80` 之类魔法数字**。
- **窄屏（≤680px）**：轮播高度 50px，`pr-body` 纵向排布、文案单行 `text-overflow: ellipsis`（容器与子项 `min-width: 0`），标记缩小，整条无横向溢出；切语言后重测（英文长文案）。
- **i18n**：新增键中英成对（`sponsor.railTag`、`sponsor.railAuthorTitle`、`sponsor.railAuthorLine`、`sponsor.railAuthorGo` 等），`data-i18n` 引用的每个键两侧都存在。
- **披露纪律**：联盟链接在赞助页 / 文档伙伴区明示「含返佣链接、通过链接购买作者可能获得佣金」；赞助商条目 `sponsored: true` 并在列表里可标注；不把赞助写成背书，不伪造合作伙伴。

## 5. 门禁与负向测试（`docs:health` / `release-surface-audit.mjs`）

`release-surface-audit.mjs` 新增 `r13-partner-rail` 检查：仅当官网检出伙伴轮播（HTML 含 `id="partner-rail"` 或样式含 `.partner-rail`）时启用，否则记 `info` 跳过。启用时逐项校验：

1. 轮播样式规则（`.partner-rail{...}`）含 `position: sticky` + `top: var(--header-h)` + 非透明的 `background-color`（`var(--bg)` / hex / rgb 均可，`transparent` 或 `rgba(...,0)` 判失败）；
2. 公告条（`.notice-bar{...}`，若存在）**不得**含 `position: sticky`，且含 `position: relative`；
3. `#partner-rail` 内第一个轮播帧（`<a ... class="...pr-slide...">`）的 `href` 必须是作者官网 `https://scale-os.hongmaple.top/` 且带 `target="_blank"`；
4. 数据源文件（`data/sponsors.js` / `docs/sponsors.js` / `site/sponsors.js` 任一存在）必须含作者官网条目：作者官网 URL + `sponsored: false`，且作者条目不得带 `ref=` / `utm_` 联盟参数；
5. 锚点避让：若站点脚本定义了路由/锚点滚动（存在 `scrollTo`），不得出现写死的页头偏移魔法数字（如 `- 70` / `- 80`），应有动态量（`stickyTopOffset` / `offsetHeight`）。

- `docs:health`（或项目等价门禁）同步上述契约并为每一项配**负向测试**（字符串替换注入脏样本：首帧被换成赞助商 / 删作者官网条目 / 轮播不 sticky / 公告条又变 sticky / 缺实色底），锚点必须与源码逐字一致。
- 浏览器实测（Playwright / headless）必须验：桌面 1440 与 390 窄屏下轮播 `position: sticky` 且滚动 900px 后 `top` 仍等于页头高度、公告条 `top` 为负（已滚走）、`documentElement.scrollWidth <= innerWidth`、无 `pageerror`；截图确认实色底不透字。
