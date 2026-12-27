# 360px 移动端精修、二维码零畸变与无头浏览器回归 · 通用提示词模板（v1.0）

> 用法：将 `<尖括号>` 替换为目标项目路径、页面路由与构建命令，整段交给 Agent 执行。可单独用于站点移动端体检与精修，也可与 `open-source-release-surface` 的 R13 升级模板串联。

---

## 目标

对 `<项目名>`（仓库：`<项目路径>`，核心页面路由：`<如 /、/sponsors、/friends、/works>`）进行一次 **360×800 极端移动端自适应、防重叠、二维码真画幅零畸变与 UI 交互精修**，最终用真实 Headless Chrome CDP 跑出全部指标严格归零的实证。

## 第一步：基线体检（先量再改，禁止盲改）

1. 先读目标页面的页头、置顶轮播/公告条、主容器外壳、卡片网格、表格、浮窗组件与全部二维码渲染代码。
2. 用 Headless Chrome CDP（`Emulation.setDeviceMetricsOverride({ width: 360, height: 800, deviceScaleFactor: 2, mobile: true })`，监听 `Runtime.exceptionThrown`）采集基线数据，逐项记录：
   - `window.innerWidth` 是否仍为 `360`（若大于 `360` 说明被超宽元素撑爆视口）；
   - `documentElement.scrollWidth - innerWidth` 与内部非滚动元素的 `scrollWidth - clientWidth`；
   - 顶部轮播切换全部帧时是否有 CTA/文案裁剪，非激活帧是否残留重叠盒模型；
   - 底部 `position: fixed` 浮窗（回顶按钮、社交/客服浮窗等）是否存在矩形相交；
   - 全部二维码图片的 `complete && naturalWidth > 0`、`loading` 属性、自然尺寸 vs 渲染尺寸畸变率（`|natRatio - renRatio| / natRatio`）。

## 第二步：按 6 条硬规范逐项根治

1. **顶部双轮播 360px 零裁剪 + 非激活帧彻底隔离**：
   - 允许主标题/名称在 360px 收缩省略（`min-w-0 flex: 0 1 auto; overflow: hidden; text-overflow: ellipsis`），`<400px` 隐藏徽章内次级装饰图标，保证 CTA 胶囊与左右箭头零裁剪；
   - 非激活绝对定位帧**禁止只写 `opacity: 0`**，必须同时设置 `visibility: hidden; pointer-events: none;` 与 `aria-hidden="true" tabindex="-1"`，防止触摸穿透与焦点误落；
   - 若集合遍历调用 `.forEach`，严禁误用单元素 `$()`，统一改为 `$$()` / `querySelectorAll()`。
2. **右下角浮窗统一安全区竖轨（零重叠）**：
   - 同右边界对齐（`right-3.5 sm:right-5`），用 `env(safe-area-inset-bottom, 0px)` 垂直分层并保留 ≥16px 间距；
   - 触控热区 ≥44×44px，脉冲圆点收敛在按钮边界内，展开菜单支持点空白与 `Esc` 收起，移动端抽屉容器改用 `100dvh`。
3. **Grid 防撑宽与 `overflow-x: clip`**：
   - 所有可能包含 `<pre>`、长代码或宽输入框的 CSS Grid 显式设 `grid-template-columns: minmax(0, 1fr)` 并给子项加 `min-width: 0`；
   - 页面外壳与主区块使用 `overflow-x: clip`（**禁止用 `overflow-x: hidden`** 以免破坏 `position: sticky`），装饰光晕上限设为 `min(600px, 100%)`。
4. **二维码外框分离与真画幅零畸变（`distort = 0`）**：
   - 所有主站/社群二维码统一收敛至单一数据源常量（如 `/api/assets/*`），服务端响应头带 `Access-Control-Allow-Origin: *`、`ETag` 与边缘 SWR 缓存（`public, max-age=300, s-maxage=3600, stale-while-revalidate=86400`）；
   - 全面禁用 `loading="lazy"`；
   - 将白底、内边距与边框移到外层包裹元素（`.qr-frame`），`<img>` 移除固定正方形 `width/height` 属性并设 `box-sizing: content-box; width: auto; height: auto; padding: 0; border: 0; object-fit: contain; display: block;`，确保横版公众号名片与竖版海报均达到 `distort === 0`。
5. **窄屏卡片、表格与多档按钮打磨**：
   - 数据对比表外层必包 `overflow-x: auto`；`<pre>` 补 `break-all sm:break-words`；
   - 360px 下的紧凑双列卡片易挤爆时切回单列（`grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`）；奇数档位按钮在 2 列窄屏对末项加 `col-span-2 sm:col-span-1` 消除空洞。
6. **门禁固化**：
   - 将上述布局、浮窗、二维码与缓存契约写入项目自动化单测（及 `fe-design-audit.mjs`），防止后续改动回退。

## 第三步：真实复验与交付标准（缺一不可）

1. 依次跑通 `<类型检查 / Lint / 单元测试 / 生产构建>`，全部退出码为 `0`；
2. 本地启动生产产物（或静态服务），用 `360×800` Headless Chrome CDP 逐页复验并贴出前后对照数值表，全部满足：
   - `vw === 360`、`docOv === 0`、`clippedCount === 0`；
   - 轮播 `overlaps = []`、`clipped = []`、`inactiveHiddenAll = true`；
   - 浮窗 `fixedOverlaps = []`、`gapY >= 16`；
   - 二维码 `qrBroken === 0`、`qrMaxDistort === 0`、`lazy === 'none'`；
   - `runtimeErrors = []`。
3. 清理临时测试进程与临时目录，汇报改动文件清单与真实命令输出；未获明确指令不擅自 `git push`。
