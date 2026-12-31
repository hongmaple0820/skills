# 去 AI 模板味反模式清单与 Playwright 视觉验收门禁

沉淀自开源发布面规范（§R3 / 第四步验收）与多端实战踩坑（`<scale-engine>` 等项目）。

## 1. 高频 AI 模板味与前端反模式对照表

| 反模式 | 典型症状 | 正确替代方案 |
| :--- | :--- | :--- |
| **紫蓝霓虹渐变风** | 白色或深黑底上滥用 `#7c3aed → #3b82f6` / `#667eea → #764ba2` 炫光渐变与紫色发光 `box-shadow` | 工程手册风单强调色（墨青/森林绿）或液态玻璃烟熏深底高对比度 |
| **敷衍三栏特性卡** | 官网只放 3 张笼统口号卡，正文空洞、无真实命令与截图 | 能力区按主题覆盖 README 核心能力（8–12 张），每张含一句价值 + 真实命令/能力点 |
| **窄屏一刀切隐藏导航** | `@media (max-width: 900px) { .nav-links { display: none } }` 且无替代菜单 | 窄屏换行到第二行 `overflow-x: auto` 横向滚动，或配完整语义化折叠抽屉 |
| **双语导航用固定 px 断点折叠** | 中文够用（导航 ~460px），英文长文案（~670px）在 1440px 下被 flex 压缩并盖住右侧按钮；溢出仍在 header 宽度内，`header.scrollWidth` 抓不到 | 改为内容驱动：临时移除折叠类测 `nav.scrollWidth > nav.clientWidth`，init/resize/`fonts.ready`/语言切换后重测；CSS 用 `:where()` 控特异性 |
| **i18n 子项无收缩/断行路径** | 英文长词/路径/URL 撑破 flex（默认 `min-width:auto`），或固定 `flex:0 0 <px>` 标签列把品牌名/按钮挤掉裁切 | 容器 `min-width:0`；次要文案 `text-overflow:ellipsis`；自由文本与列表项 `overflow-wrap:anywhere`；主名 `flex:0 0 auto` |
| **只测中文或只测桌面** | 英文长文案溢出/重叠上线才发现 | 双语言 × 多宽度 + 动态语言切换（仅一种语言放得下的宽度）浏览器门禁 |
| **多层嵌套模糊卡顿** | 外层 modal + 内层 card + badge 同时挂 `backdrop-filter: blur(30px)` 或 `* { backdrop-filter }` | 仅外层壳使用单层 `backdrop-filter`，内层用纯半透明渐变模拟玻璃层次 |
| **二维码缩略图 + 懒加载** | 120px 缩略图 + `loading="lazy"` 导致灯箱或离线预览出现白框、手机扫不出 | 禁用 `loading="lazy"` + 点击放大灯箱原尺寸 + `raw.githubusercontent.com` 兜底 |
| **纯颜色区分状态** | 仅靠红/绿圆点区分筛选选中或任务状态 | 文本符号 `[DONE]`/`[WIP]`/`[PLAN]` + `aria-pressed` + 可见边框/底色 |
| **冗余说明与技术黑话** | 表单下铺满灰色 `form-hint` 或直接写库表字段 `tb_xxx.col` | 原型无字不加，规则入 Tooltip，文案统一业务人话 |
| **伪造数据与残留 Loading** | 统计数字写死、localStorage 自增、或接口失败卡死骨架屏 | 实测真实数据、失败优雅降级为中性 `—` 或静默隐藏组件 |
| **共享域计数当自家数** | 镜像页把 host-keyed 计数（`*.github.io` 是全平台共用桶）当本站 PV/UV，数字比主站大一个量级 | 自有域信任名单：共享域不注入厂商脚本，显示 `—` + 「计数在主域」说明；在线等 channel 级读数不受影响 |
| **统计先判死刑再抹零** | 厂商脚本 `onload` 后 1–2s 没数就写「统计不可用」并把读数清成 `—`，数字迟到也不回正 | 自愈状态机：轮询约 30s 再判不可用；绝不清空已落地数字；迟到立刻翻回 `ok` |
| **切语言冲掉状态文案** | 词典循环无条件重写脚注，`unavailable` / `mirror` 的状态文案被覆盖回静态默认 | 脚注由状态纯函数推导，`applyLang()` 末尾重算并进门禁 |
| **无共享状态却显示在线** | 用本地 Tab 数或 `localStorage` 自增冒充「在线 N 人」 | 在线必须来自跨访客共享源（自建 KV/DO 或第三方 presence），否则不做 |
| **统计回到页脚或浮层** | 页脚重复一份计数，或做悬浮统计卡，与回顶/回底抢位置 | 首屏规格面板 / 概览区内的 in-flow 仪表组（小标题 + `<dl>` + 脚注） |
| **厂商契约靠猜** | 以为计数接口自带「在线人数」、把异步写 DOM 当同步可用 | 先读线上脚本、`curl` 接口、验 CORS，再动前端
| **无限启动屏干等 logo** | 开机动画只放一个转圈或 logo，转 10s+、无进度、无阶段文案、不能跳过 | `MIN_VISIBLE_MS` 3–5s 定长 + 进度缓动 + 真实阶段文案 + 三通道跳过（按钮 / 卡片外 / `Esc`） |
| **以「接口就绪」为退出条件** | splash 一直挂到首个请求返回，弱网下停 20s 以上 | 满最短时长**无条件**交接骨架屏，数据慢由骨架承接（另挂 `MIN_VISIBLE_MS + 80` 定时器兜底 rAF 节流） |
| **splash 与骨架不同构** | 启动屏是居中 logo 小卡，交接后突然变成满屏空框或错位卡片 | splash 内嵌 rail + card 骨架预览，尺寸/圆角/栅格与真实布局对齐（`CLS < 0.1`），交接用 `is-leaving` 淡出 |
| **多入口各写一套启动屏** | 单文件 App 一个样、页面与侧边栏面板各复制一份 HTML，改一处漏两处 | 单源片段 + 构建期占位符注入（函数式 replace 防 `$&` 展开），三宿主共用同一控制器 |
| **标签 `nowrap` 撑爆卡片与破图** | 卡片内 `.chip-*` / 徽章加 `white-space: nowrap` 导致窄屏横向溢出；迁移路径失效产生 `naturalWidth === 0` 破图 | 标签栏允许 `flex-wrap: wrap` + `min-width: 0`；Playwright 必查 `brokenImgs === 0` 与 `scrollWidth <= innerWidth` |
| **下拉/浮层菜单不滚且越出视口** | `position:absolute; min-width:260px` 无 `max-height`，长菜单撑出屏幕却完全不能滚动；靠左侧定位的浮层在 390px 下 `rect.right` 超出视口（实测 381 vs 390 宽内 164 宽菜单越界 74px） | 菜单 `max-height:min(72vh,600px); overflow-y:auto; overscroll-behavior:contain;`（窄屏 `min(64vh,480px)`）+ 细滚动条；`rect.left < 4 || rect.right > innerWidth - 4` 时改 `position:fixed; left/right:8px; width:auto; min-width:0; transform:none;`，`resize` 清内联样式后重算 |
| **跨站注入被宿主 i18n 或 SPA 重绘吞掉** | 站点 `applyI18n()` 用 `el.textContent = dict[k]` 覆盖带小字描述的锚点；框架重渲染后注入节点被移除且不再补回（一次 1 万+ mutation） | 锚点带 `data-i18n` 时先把原标题搬进 `<span class="title" data-i18n="<key>">` 并移除锚点自身 `data-i18n`，再追加描述；幂等判据查直属子节点（`:scope > .desc`）而非标记类；`MutationObserver` + 500ms 去抖 + `try/catch` 自愈；监听 `html[lang]` 变化重建 |
| **把浮层/按钮注入到不可见容器** | 回退按钮被塞进 `position:absolute; left:-9999px` 的移动端 header，线上完全看不见；注入命中页脚/弹窗后同一批链接变成 100+ 个 | 注入前用 `getBoundingClientRect()` 判可见宿主（宽 ≥24、高 ≥12、未移出视口、非 `display:none`/`visibility:hidden`/`opacity<0.05`），找不到可见 `nav` 宁可不注入；祖先黑名单排除页脚、弹窗、提示条与自建浮层 |
| **只量隐藏菜单的高度** | 菜单 `display:none` 时 `h=0`，据此判定「菜单很短不用滚」；把 `hover` 即展开、点击不反向关闭的桌面菜单误判为「点两次没关」 | 先点击触发器展开或临时强制显示，再断言 `rect/height/scrollHeight/overflow-y` 与 `scrollTop` 可滚；按站点设计的 hover/click 通道语义解读关闭行为 |

## 1.1 弹层（下拉 / 抽屉 / 弹窗）可用性必检

- 视口内：`rect.left >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight`（390×844 与 1440×900 各一次）；
- 可滚动：`max-height <= 72vh`，内容超高时 `overflow-y === 'auto'` 且 `scrollTop = 9999` 后实际下移；
- 可关闭：`Esc`、点击外部、再次点击触发器、Tab 移出分组；
- 关闭后宿主按钮 `aria-expanded` 归位为 `false`，且 `document.documentElement.scrollWidth - innerWidth === 0`；
- 桌面 hover 展开 + 触屏点击展开双通道：`:hover` 样式包进 `@media (hover: hover)`，触屏走真正的点击切换。

## 2. Playwright 四档视口自动化验收要点

在静态门禁（`scripts/fe-design-audit.mjs`）之外，发版前跑一次无头浏览器冒烟，至少断言以下 10 条：

1. **零控制台报错、零 4xx/5xx 与零破图**：监听 `pageerror`、`console.error`、`response.status() >= 400`，并断言页面全部可见图片 `complete && naturalWidth > 0`（`brokenImgs === 0`）。
2. **四档宽度零横向溢出**：在 `1280`、`820`、`600`、`390` px 下逐一校验 `document.documentElement.scrollWidth <= window.innerWidth`。
3. **390px 顶部导航可见可达**：断言导航容器 `getComputedStyle(nav).display !== 'none'` 且至少一个主锚点在视口内可点击（或移动端菜单按钮可见且点击后展开导航）。
4. **四组合视觉快照**：切换 `light/dark` × `zh/en`，保存截图到仓库外临时目录（如 `.tmp-shots/`，验收完删除，**严禁留在 `docs/`**）抽查长标题换行、卡片对齐与对比度。
5. **二维码与灯箱实测**：确认二维码 `complete && naturalWidth > 0`，点击可打开灯箱且 `Esc` 正常关闭。
6. **深浅/窄屏弹窗交互**：打开阅读器、搜索框或设置面板，验证 `Esc` / 遮罩关闭与滚动恢复正常。
7. **启动态三段式实测**：在 `2s` 处断言 splash 可见且跳过按钮存在；在 `6.5s` 处断言 splash 已从 DOM 移除（`document.querySelector('#app-splash') === null`）、骨架屏或真实内容已挂载、`<html data-booting>` 等全局锁定标记已清除；再点一次跳过按钮验证 `Esc` / 卡片外点击同样能立即收尾。
8. **统计 / 在线面板四态实测**：主域有数且脚注为来源披露；共享域（镜像）显示 `—` 且脚注是「计数在主域」；厂商被拦或超时时该行 `—`、其余行不受影响；切一次语言脚注不回退成静态默认；390px 三行仍是「标签 | 数字」单行、无横向溢出。
9. **双语 i18n 布局实测**：`en`/`zh` 两种语言 × 多宽度（含 1440、1120、900、620、390px）逐档断言：`body.scrollWidth <= innerWidth`、无非滚动区溢出（`scrollWidth > clientWidth` 且 `overflow-x` 非 auto/scroll/hidden）、无越界盒、header 各组（brand / nav / actions）无相交重叠、0 JS 报错；再加一个「仅一种语言放得下」宽度的动态切换，切英文导航自动折叠、切中文恢复 inline。只测中文或只测桌面会漏掉英文重叠。
10. **菜单/弹层可用性实测**：1440×900 与 390×844 下逐个打开下拉菜单与抽屉，断言 `rect` 四边均在视口内、`maxHeight <= 72vh`、超高菜单 `overflow-y === 'auto'` 且 `scrollTop` 真实可滚、`Esc` 与点击外部可关闭、按钮 `aria-expanded` 归位、`documentElement.scrollWidth <= innerWidth`；隐藏态菜单必须先展开再量高度。跨站脚本注入的菜单另测：中英切换后描述仍在、站点重绘后自动补回、页脚/弹窗内零重复注入。

## 3. 无头浏览器截图的两类假阳性（先排除再改代码）

1. **视口宽度被静默改写**：`--headless=new --window-size=420,780` 在某些 Chrome/Edge 版本上会被最小窗口宽度覆盖（实测 `window.innerWidth` 仍是 `492`），截图按 `420` 裁切后右侧内容被切掉，看起来像「窄屏横向溢出」。**正确做法**：用 CDP `Emulation.setDeviceMetricsOverride` 设视口，或外层套一个固定宽度的 iframe，并直接断言数值——`document.documentElement.scrollWidth <= window.innerWidth`、`card.getBoundingClientRect().right <= window.innerWidth`，不要只靠肉眼读图。
2. **动画中途截图**：splash / shimmer / 淡出过渡期间截图会把「过渡帧」误判为布局错位或对比度不足。抓关键时间点（`2s` 与 `6.5s`）并配合 `--virtual-time-budget` 推进虚拟时钟，同时用 `document.querySelector` 断言节点存续状态，而不是只对比像素。
3. **`--wait-for-timeout` 挂死与慢源站**：`npx playwright screenshot --channel=msedge --wait-for-timeout=9000 <url>` 偶发无输出直接 exit 1 / SIGTERM，同一 URL 去掉该参数却能正常出图 → 问题在等待或导航，不在代码。先 `curl -s -o /dev/null -w "%{time_total}"` 量 TTFB（源站 7s + 9s 等待足以超过工具超时）；主站慢时可先用镜像验证，但主站仍需单独确认后再收工。读具体面板数字时用定向提问（「列出每一行的标签、数值和脚注原文」），不要问「哪里不对」。


## 4. 360px 移动端精修反模式补充与 CDP 硬断言

| 反模式 | 典型症状（真实线上复现） | 正确替代方案 |
| :--- | :--- | :--- |
| **Grid 默认 `min-width: auto` 被代码块撑爆** | 360px 设备模拟下 `<pre>` 把整页布局视口拉宽到 `vw = 518`，字体整体缩小 | `grid-template-columns: minmax(0, 1fr)` + 子项 `min-width: 0` + `<pre>` `max-width: 100%; overflow-x: auto;` |
| **外层壳写 `overflow-x: hidden`** | 虽截断溢出却导致页头/置顶轮播 `position: sticky` 失效，且光晕写死 `w-[600px]` 令内部 section 溢出 `+120px` | 全线改用 `overflow-x: clip`，光晕宽度限制为 `w-[min(600px,100%)]` |
| **二维码锁死正方形或自身带 `padding/border`** | 横版公众号名片（`1710×624`）塞进 `128×128` 畸变率高达 `0.64`，有效扫码区缩水一半 | 白底与边框移至外层 `.qr-frame`，`<img>` 去掉固定宽高属性并设 `box-sizing: content-box; width: auto; height: auto; padding: 0; border: 0; object-fit: contain`（实测 `distort = 0`） |
| **轮播非激活帧仅靠 `opacity: 0` 隐藏** | 4 帧 `<a>` 盒模型全部重叠在同一矩形上，辅助技术、键盘 Tab 与移动端触摸均会命中被遮挡的赞助/社区项 | 非激活帧必配 `visibility: hidden; pointer-events: none;` + `aria-hidden="true" tabindex="-1"` |
| **双浮窗各自硬编码定位** | `BackToTop`（`bottom-6 right-6`）与 `SocialFloatWidget`（`bottom-12 right-2`）在 360px 直接重叠 `24×28px` | 统一右侧安全区竖轨，同 `right` 对齐、垂直间隔 ≥16px、脉冲点不越界、展开点空白/`Esc` 收起 |
| **DOM 集合误用单元素 `$()` 调 `.forEach`** | `$('[data-pr-dot]').forEach(...)` 静默或直接抛 `TypeError`，导致圆点点击与二维码热更新全部失效 | 凡调用 `.forEach` / `.map` 一律使用集合选择器 `$$()` / `querySelectorAll()`，且 CDP 必监听 `Runtime.exceptionThrown` 断言 `runtimeErrors.length === 0` |

**Headless Chrome CDP `360×800`（DPR 2, mobile）验收硬指标**：
- `window.innerWidth === 360`（不被隐式缩放拉宽）且 `document.documentElement.scrollWidth - window.innerWidth === 0`；
- 顶部置顶轮播所有帧切换后 `link.scrollWidth <= link.clientWidth`（0 裁剪），可见 `<a>` 恒为 1 个，非激活帧 100% 满足 `(display === 'none' || visibility === 'hidden') && aria-hidden === 'true' && tabIndex === -1`；
- 右下角全部 `position: fixed` 浮窗两两相交面积为 0（垂直间距 ≥16px），展开菜单后依然 `docOverflowX === 0`；
- 全部可见二维码 `complete && naturalWidth > 0`、`loading !== 'lazy'`、渲染宽高比与自然宽高比偏差 **`distort === 0`**；
- `Runtime.exceptionThrown` 捕获数严格等于 `0`。
