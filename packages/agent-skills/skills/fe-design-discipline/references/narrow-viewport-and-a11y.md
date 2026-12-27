# 390px 窄屏导航防隐藏、四组合验收与反冗余文案纪律

沉淀自 `<scale-engine>/docs/site.css`、开源发布面规范（§R3/§R5/§R6/§R8）与 `<scale-engine>/standards/modules/ui-ux-discipline.md`。

## 1. 窄屏 390px 导航防隐藏标准模式

**反例（硬失败）**：
```css
/* ✗ 禁止：手机或 IDE 窄预览窗直接丢失全部导航入口 */
@media (max-width: 900px) {
  .nav-links { display: none; }
}
```

**标准正例 A（横向滚动第二行，零 JS 首选，源自 `scale-engine/docs/site.css`）**：
```css
@media (max-width: 900px) {
  .header-inner { flex-wrap: wrap; row-gap: 0; }
  .nav-links {
    order: 4;
    display: flex;
    width: 100%;
    margin-left: 0;
    gap: 18px;
    overflow-x: auto;
    padding: 2px 0 8px;
    scrollbar-width: none;
  }
  .nav-links::-webkit-scrollbar { display: none; }
  .nav-links a { white-space: nowrap; flex: 0 0 auto; }
}
```

**标准正例 B（折叠菜单抽屉）**：若桌面导航栏确实需在窄屏折叠，HTML 必须同步提供语义化 `<button class="nav-toggle" aria-expanded="false" aria-controls="...">` 与窄屏可见的抽屉菜单，不可「只藏不补」。

**标准正例 C（两层披露：高频锚点 + More 全量目录，适合 13+ 个并列锚点的长导航）**：
- 顶栏只留 6–7 个最高频锚点 + 一个 `More / Menu` 按钮（`aria-expanded="false"` + `aria-controls="navMenu"`，面板默认 `hidden`）；
- 面板是**全量目录**：剩余锚点按类目分组、桌面两栏、窄屏单栏——**完整性是契约**，任何链接都必须同时出现在「顶栏或面板」之一，否则就是不可达；
- 单一断点一个语义：`≤1000px` 顶栏锚点整体隐藏、只留按钮（文案切「Menu」）；`≤640px` 按钮独占一行（`order:4; width:100%`）并显示三横线图标，品牌与右侧控件永不被挤出屏幕；
- 键盘：`ArrowDown` 展开并聚焦首个链接、上下键游走、`Esc` 关闭并在焦点位于面板内时回焦；外点、`hashchange`、跨断点（`matchMedia`）都收起；
- 门禁只查「意图」不查像素：主栏锚点白名单（低频入口回流即失败，防再挤爆）+ 面板必须覆盖全部已知锚点 + `aria-*` 接线 + `hidden` 默认 + 打印隐藏；真实可见性仍用浏览器量。

> 边界：所谓「严禁裸隐藏」禁的是**无替代入口**的隐藏。像正例 C 这样隐藏主栏锚点、同时用面板兜住全部入口，是允许的；门禁若写成「任何 `@media` 里出现 `display:none` 即失败」会逼出假实现，应改为校验替代入口的完整性。

## 2. 四档视口 × 四组合视觉回归矩阵

交付前在 Playwright 或真实浏览器逐档核验：

| 视口宽度 | 核心验收点 |
| :--- | :--- |
| **1280px（标准桌面）** | 顶栏单行不折行、能力卡栅格均衡、代码终端块不撑出主容器 |
| **820px（平板 / 窄分屏）** | 双栏切单栏过渡自然、导航切横向滚动或抽屉、无元素重叠 |
| **600px（大屏手机）** | 指标条/教程步/路线图卡片自适应、弹窗全屏化无裁切 |
| **390px（标准移动端）** | `document.documentElement.scrollWidth <= window.innerWidth`（**零横向溢出**）、顶部导航 `display !== 'none'` 且锚点可点、筛选工具栏与按钮无截断、规格/统计读数行仍是「标签 \| 数字」单行（不拆成两行） |

同时核查 **浅色×中文 / 浅色×英文 / 深色×中文 / 深色×英文** 四组合：
- 重点排查英文长标题/长按钮换行溢出、中文字重清晰度、深浅切换后链接与次级文字对比度。
- 双语站再加一档「动态语言切换」：在一个只有一种语言放得下的宽度（如 1320px）切到英文，断言长文案自动折叠/不重叠，再切回中文恢复原布局。

## 5. 双语内容驱动折叠与 i18n 溢出防线（英文长文案）

英文文案通常比中文长 1.5–2 倍；同一个固定 `@media (max-width: Xpx)` 断点在中文下够用，在英文下往往不够：

- **反例（固定 px 断点只适配中文）**：10 项平级导航中文自然宽约 460px、英文约 670px；在 1440px 视口下英文导航项被 flex 压缩，`white-space:nowrap` 的文字**盖到右侧 Search / 语言 / GitHub 按钮上**。这种溢出仍在 header 容器宽度内，`header.scrollWidth` 不变——别拿它当判据，真正信号是 `nav.scrollWidth > nav.clientWidth`（flex 子项被压缩了）。
- **内容驱动折叠（推荐正例）**：临时移除折叠类回到 inline 态，测 `nav.scrollWidth > nav.clientWidth + 1`，再切换 `.header-inner.nav-compact`；在初始化、`resize`、`document.fonts.ready` 与**每次语言切换后**重测。CSS 折叠类用 `:where(.header-inner.nav-compact) .nav-links { … }` 把特异性压到与 `@media (max-width:1120px)` 相同，避免覆盖 `@media (max-width:620px)` 的两列展开网格；媒体查询块保留作无 JS 兜底，折叠仍禁用 `display:none`。

```js
function inlineOverflows() {
  const was = header.classList.contains('nav-compact')
  header.classList.remove('nav-compact')        // 临时回到 inline 态测量
  const overflow = nav.scrollWidth > nav.clientWidth + 1
  if (was) header.classList.add('nav-compact')
  return overflow
}
function syncNavMode() {
  const compact = window.innerWidth <= 1120 || inlineOverflows()
  header.classList.toggle('nav-compact', compact)
  if (!compact && nav.classList.contains('is-open')) setNavOpen(false)
}
```

- **i18n 暴露的 flex 子项收缩/断行防线**：容器与候选子项补 `min-width: 0`（flex item 默认 `min-width:auto` 拒绝收缩）；次要文案 `overflow: hidden; text-overflow: ellipsis; white-space: nowrap`；品牌/赞助商名保持 `flex: 0 0 auto` 完整显示、只省略 pitch；自由文本与可能含长路径/URL/反引号 token 的列表项补 `overflow-wrap: anywhere`；避免给会变长的标签列写死 `flex: 0 0 <px>` / `min-width: <px>`；英文冗余标签本身偷宽度时精简文案（如 `[ SPONSORED · SPONSOR ]` → `[ SPONSORED ]`）。
- **门禁**：只测中文或只测桌面会漏掉英文重叠。用真实浏览器跑 en/zh × 多宽度 + 动态语言切换（切英文自动折叠、切回中文恢复 inline），断言无横向滚动、无非滚动区溢出、无越界、无 header 组重叠、无 JS 报错。

## 3. 无障碍（A11y）、二维码与动效降级

- **不依赖颜色单独表达状态**：路线图/筛选/FAQ/状态标签统一使用文本标记（`[DONE]`/`[WIP]`/`[PLAN]`、`+`/`−`）+ `aria-pressed` / `aria-live="polite"` / `role="progressbar"`。
- **不封禁缩放**：`<meta name="viewport" content="width=device-width, initial-scale=1">` 严禁写 `user-scalable=no` 或 `maximum-scale=1`。
- **二维码清晰可扫**：官网公众号/赞赏二维码**禁用 `loading="lazy"`**，配点击/Enter 放大灯箱（`aria-modal="true"`，Esc/点遮罩关闭）与 `data-fallback-src` / `onerror` 回退原图。
- **减弱动效尊重**：提供 `@media (prefers-reduced-motion: reduce)` 关闭非必要过渡与平滑滚动。
- **弹窗互斥与返回闭环**：多弹窗应用通过统一 overlay 管理器互斥打开，移动端支持返回键/遮罩关闭并恢复滚动与原 hash。

## 4. 文案与交互纪律（`ui-ux-discipline`）

1. **原型没有的文字一律不加**：禁止在输入框、Tab、表格下方堆砌大段灰色说明（`form-hint` / `tips`），规则说明收敛进问号 Tooltip。
2. **禁止泄露技术实现给终端用户**：严禁出现 `tb_user_daily_score.emotion_score` 等表名字段名或 SQL 口径，用业务人话表达（如「月榜（现金）」「标记已发放」）。
3. **术语全页一致**：按钮、弹窗标题、导出文件名与接口提示使用完全一致的对象名称。
4. **合理默认态与四态齐全**：统计/列表页默认落到最近一期有数据期次；不可逆或资金变更操作强制二次确认；加载中禁用连点、空态说明原因、成功给具体数量、错误给下一步可执行动作。


## 6. 360px 极端窄屏硬防线（Grid 防撑宽、二维码零畸变、非激活轮播与浮窗竖轨）

360×800（常见安卓窄屏与折叠屏外屏）会暴露 390px 忽略的最后一公里溢出与叠压，以下五条已沉淀为跨站硬规范：

1. **CSS Grid 防撑宽与 `overflow-x: clip` 替代 `hidden`**：
   - CSS Grid 默认 `min-width: auto`，当子项含 `<pre>` 代码块、长命令行或输入框时，会把 360px 布局视口静默撑宽到 `500px+`（浏览器缩小整页字号）。必须显式写 `grid-template-columns: minmax(0, 1fr)` 并为所有网格直接子项补 `min-width: 0`；`<pre>` 配 `max-width: 100%; overflow-x: auto;`；长命令 `<code>` 加 `break-all`。
   - 页面根壳（`html, body` 与独立页外层容器）优先使用 **`overflow-x: clip`** 而非 `overflow-x: hidden`——`hidden` 会创建滚动容器并破坏内部 `position: sticky`（页头/置顶轮播失效），而 `clip` 同样截断横向装饰光晕且完整保留 `sticky`；背景光晕写 `w-[min(600px,100%)]`，严禁写死超视口宽度。
2. **二维码外框分离与真画幅零畸变（`distort = 0`）**：
   - 微信公众号横版名片（如 `1710×624`）、微信群/赞赏竖版图（`1222×1768`）、知识星球海报（`750×1311`）画幅差异极大；若强行给 `<img>` 写死正方形 `width="128" height="128"` 或把白底 `padding` + `border` 直接挂在 `<img>` 自身上，会产生 `0.10–0.64` 畸变/留白损耗，大幅缩减有效扫码面积。
   - **标准正例**：外层包裹 `.qr-frame` 承接白底、内边距与圆角边框，`<img>` 自身移除固定宽高属性并设为 `box-sizing: content-box; width: auto; height: auto; max-width: min(220px, 100%); max-height: 176px; padding: 0; border: 0; object-fit: contain; display: block;`；弹窗灯箱配 `max-w-[min(280px,76vw)] max-h-[62dvh]`，全程禁用 `loading="lazy"`。
3. **顶部置顶轮播 360px 零裁剪与非激活帧完全隔离**：
   - 窄屏下 `badge` + `name` + `cta` 若全部写死 `shrink-0`，会在 360px 把 CTA 裁出 3–6px；须将 `name` 改为 `min-w-0 flex: 0 1 auto; overflow: hidden; text-overflow: ellipsis;`、`<400px` 隐藏徽章内次级装饰图标并收紧间距。
   - 绝对定位叠放的轮播帧（`.pr-slide` / `.car-slide`）**严禁仅靠 `opacity: 0` 隐藏非激活项**——必须同步设置 **`visibility: hidden; pointer-events: none;`** 与 DOM 属性 **`aria-hidden="true" tabindex="-1"`**，彻底消除移动端触摸穿透、键盘焦点误落与 DOM 盒模型多帧重叠。
4. **右下角多浮窗统一安全区竖轨（零重叠）**：
   - 当页面同时存在「回顶/回底钮」与「社交/客服浮窗」时，严禁各自拍脑袋写 `bottom-6 right-6` / `bottom-12 right-2`（360px 必撞车）。必须对齐同一右边界（如 `right-3.5 sm:right-5`），用 `env(safe-area-inset-bottom, 0px)` 纵向分层并留出 **≥16px 垂直间距**（底轨 `bottom: calc(1rem + env(safe-area-inset-bottom))`，上轨 `bottom: calc(4.75rem + env(safe-area-inset-bottom))`）；按钮触控热区 ≥44×44px，脉冲提示点收敛在按钮边界内，展开菜单支持点空白/`Esc` 收起且移动抽屉容器使用 `100dvh`。
5. **窄屏数据表与多档栅格防孤项**：
   - 权益/参数对比表外层必须 `overflow-x: auto`（禁止只写 `overflow-hidden` 裁字）；2 列生态伙伴卡片在 360px 切单列（`grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`）；5 档打赏按钮在 2 列窄屏为末项加 `col-span-2 sm:col-span-1` 消除视觉孤洞。
