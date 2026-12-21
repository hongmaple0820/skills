# 多端自适应、企业级长列表交互、防重锁、启动态与骨架屏加载标准

沉淀自多端 Web / Tauri / Capacitor / UniApp 与多宿主面板（单文件 bundle / 拆分页 / 侧边栏 panel）实战经验与企业级交互门禁标准。

## 1. 多平台与多系统原生体验自适应

| 平台 / 系统 | 关键适配约束与工程落地 |
| :--- | :--- |
| **iOS / 移动端 Safari & WKWebView** | 启用 `viewport-fit=cover`；底部吸底栏与悬浮按钮强制叠加 `padding-bottom: max(12px, env(safe-area-inset-bottom))`；全屏容器使用 `100dvh` 替代易被地址栏撑偏的 `100vh`；监听 `window.visualViewport` resize 调整软键盘弹出后的输入框与底栏位置；所有交互热区 `>= 44×44px` |
| **Android（全面屏/折叠屏/物理返回键）** | 路由/弹窗栈与 Android 硬件返回键 / 返回手势统一绑定（弹窗开启时按返回优先关弹窗而非退出 App）；针对折叠屏展开态设置 `min-width: 600px` 双栏布局；禁止关闭用户系统字体缩放并基于 `rem` 弹性布局 |
| **Windows / macOS 桌面端（Tauri / WebView2 / Electron）** | 使用 `scrollbar-gutter: stable` 防止列表出现滚动条时页面水平抖动；快捷键提示区分 `Ctrl`（Win/Linux）与 `⌘`（macOS）；高 DPI 缩放（125%/150%/200%）下禁止写死像素截断多行文本；Windows 优先适配系统 UI 字体（`Microsoft YaHei UI`）；桌面与 Web 严格隔离原生能力并支持无原生壳平滑回退 |
| **微信小程序 / uni-app x 跨端** | 顶栏自定义导航避让右上角胶囊坐标（`uni.getMenuButtonBoundingClientRect()`）并兼顾单手可达区与原生转发/扫码回流；`uni-app x` 用 `uni.getWindowInfo()` 动态计算像素替代支持度不一致的 `vh`/`%`；模板传参严分数值绑定（`:block-size="16"` 非 `block-size="16"`）；冷启动严禁强弹授权框（用户主动点击按需申请模糊定位等最小权限）；重渲染/低频页拆独立分包与懒加载 chunk，高频绘制限 DPR 上限与节流 |

## 1.5 产品心智边界、去开发化收口与功能闭环

- **去开发化收口**：正式产品主界面严禁裸露开发者视角信息（如 IPC 连通自检、`fatal: not a git repository`、缺源码目录假告警、旧项目名残留）；诊断探针统一收纳进设置页折叠区，并按数据目录环境变量区分桌面运行态与开发仓库态。
- **零密钥即用 vs 云端增强**：工具型桌面/Web 应用首开严禁直接撞上空白 API Key 表单；在设置页顶部拆出「零密钥离线开箱即用」与「填 Key 解锁云端增强」双卡总览，建立清晰心理预期。
- **URL 协议串联闭环，消灭功能孤岛**：通过轻量 URL 参数协议（如 `?open=`、`?addAsset=`、`?fromAsset=`）把工作区、素材库、创作台、画布、稿件台打通，让每件产物在当前页都有明确「下一步」。
- **异常态与复杂工作流空态一等公民**：断网、弱网、限流、拒绝定位、窄视口均属常态——冷启动优先本地缓存或默认数据秒开并给手动切换/重试入口；画布/DAG 空态直接提供 3–4 套零密钥预置模板一键载入，节点创建升级为分类直建菜单并按画布最大 `y` 动态网格排布防重叠。
- **内容生产硬红线 + 人工把关**：写作质检拆硬红线（字节上限、封面、禁词、AI 触发词）与软黄牌（长句、段落节奏），未过闸门禁转 `ready`；外部推送只落草稿箱并做回读防乱码断言，绝不静默群发。

## 2. 一键回顶、智能吸底与长列表位置恢复

- **一键上到顶（Back-to-Top）**：
  - 仅在滚动超过 `>= 600px` 时通过 `requestAnimationFrame` / 节流监听显露（初始隐藏不遮挡内容）；
  - 尊重 `@media (prefers-reduced-motion: reduce)`（开启减弱动效时使用 `behavior: 'auto'` 瞬时回顶，否则 `behavior: 'smooth'`）；
  - 必须为真实 `<button type="button" aria-label="返回顶部">`（键盘 Tab 可达 + Enter 可触发）。
- **一键下到底与聊天/日志流智能吸底（Scroll-to-Bottom）**：
  - 流式消息/日志容器距底部 `<= 48px` 时视为「贴底跟随」，自动随新内容下滚；
  - 一旦用户主动上滑浏览历史，**立刻暂停自动滚底**（严禁强行抢夺滚动条）；
  - 暂停期间浮现「↓ 回到底部（N 条新消息）」悬浮胶囊按钮，点击后滚动至底并清零未读计数。
- **超长列表与返回定位**：
  - 超过 `500` 条同构记录强制启用虚拟滚动或游标分页；
  - 列表页进入详情页后返回，保留筛选状态与 `scrollTop` 位置，或采用状态持久化避免回到顶部重写查询。

## 3. 防重复点击、提交锁与请求竞态治理

```text
用户点击提交 -> UI 锁 (inFlight=true, disabled + aria-busy="true" + loading 文案)
             -> 携带单次表单周期 UUID Idempotency-Key 发起写请求
             -> 仅当请求成功结算或用户显式发起新一轮重试时才释放/重置 Key
```

1. **按钮提交互斥锁（Anti-Double-Submit）**：表单提交、支付、删除、导出等有副作用操作必须加 `inFlight` 互斥锁，请求未返回前按钮不可二次点击，禁用期间展示明确状态文案。
2. **指令/Hook 级防抖节流**：搜索输入框使用 `250–350ms` 防抖，且**必须配合 `compositionstart` / `compositionend` 监听**，防止中文输入法拼写尚未上屏时提前发请求；滚动/缩放回调使用 `requestAnimationFrame` 或 `100–200ms` 节流。
3. **只读请求防竞态（Anti-Race）**：切换 Tab、筛选条件或快速搜索时，上一次未完成请求必须通过 `AbortController.abort()` 取消，或通过递增 `requestSeq` 在回调里丢弃过期响应，杜绝「慢请求后返回覆盖快请求结果」。

## 4. 骨架屏与 Loading 动画规范

- **防闪烁延迟门限（200ms 规则）**：`< 200ms` 返回的接口不闪现骨架屏或全屏转圈，延迟 `200ms` 后仍未响应再显示占位加载，避免视觉高频闪烁。
- **尺寸对齐与零布局抖动（CLS < 0.1）**：骨架屏容器的宽高、圆角与栅格列数与真实卡片保持一致，图片容器显式声明 `aspect-ratio`，保证切换真实数据时页面不上下跳动。
- **分级反馈与超时兜底**：页面路由切换配顶部细进度条；局部刷新仅锁局部容器不锁整页；加载超过 `10s` 给出「仍在处理 / 取消或重试」提示；接口失败时**立即撤除骨架屏**展示可读错误态与重试按钮，严禁残留 Loading 僵尸态。
- **GPU 动画纪律**：骨架扫光与 Loading 动效仅允许使用 `transform` 与 `opacity` 复合层属性，严禁对 `width`/`height`/`top`/`left` 做帧动画；必须配 `@media (prefers-reduced-motion: reduce)` 降级为静态块，禁用 shimmer 与平滑滚动动画。

## 5. 启动态三段式：Splash → 骨架屏 → 真实内容

适用于单文件 App、桌面壳、浏览器扩展/插件的页面与侧边栏面板等「有品牌舍入感、又不能让用户干等」的入口。三段式顺序固定：**开机动画（Splash）→ 骨架屏（Skeleton）→ 真实内容**，任何一段都不得省略或越级。

### 5.1 单源注入，禁止逐模板复制

- **一份片段**：`ui/boot-splash.html` 保存唯一 splash 结构；模板只留占位符（如 `<!--__BOOT__-->`），由构建脚本注入。**严禁**把同一段 HTML 复制进多个宿主模板——三份副本必然漂移。
- **注入方式**：`template.replace("<!--__BOOT__-->", () => frag)` 用**函数式替换**，否则片段里的 `$&` / `$'` / `$1` 会被 `String.replace` 当成捕获组展开。
- **多产物一致**：单文件 bundle、拆分页（`page/index.html` + 外部 `style.css` / `app.js`）、侧边栏面板（`panel/index.html`）以及各平台包内嵌的 `ui/*.html` 必须由同一函数产出；构建脚本里凡是 `copyFileSync(模板)` 一律改成注入式写入。
- **拆分宿主注意**：外链资源的面板不能用「单文件 CSP 自包含」断言，但依旧要保证 splash 在 `#app-root` 之前、CSS 变量在首屏可用（避免闪白）。

### 5.2 最短展示时长与可跳过

```text
MIN_VISIBLE_MS = 5000              // 品牌首屏 3000–5000ms，需求要求"不少于 5 秒"取 5000
STATUS_INTERVAL_MS = 1150          // 阶段文案轮播
LEAVE_MS = 620                     // 淡出过渡，随后移除节点
```

- **常量集中**：三档时长写成具名常量，禁止散落 magic number；契约测试直接断言 `MIN_VISIBLE_MS = 5000`。
- **三种跳过通道**（缺一不可）：真实 `<button type="button">` 跳过按钮（`hover` / `:focus-visible` 有可见反馈 + `aria-label`）、点击卡片外区域、`Esc` 键。
- **满时长无条件交接**：`if (elapsed >= MIN_VISIBLE_MS) finish("ready")`。**禁止**把首个接口就绪当作退出条件——数据慢时应该交给骨架屏承接，而不是让 splash 挂到 10–20s。
- **rAF 兜底**：后台标签页会节流 `requestAnimationFrame`，另挂 `setTimeout(finish, MIN_VISIBLE_MS + 80)` 保证到点收尾。
- **无障碍**：容器 `role="status"` + `aria-live="polite"` + `aria-busy="true"`（收尾置 `false` 并加 `aria-hidden="true"`）；进度条用 `role="progressbar"` 且同步 `aria-valuenow`。

### 5.3 进度与阶段文案

- 进度用缓动逼近 `92%`，收尾才 `100%`，避免开局满格后长时间不动（`92 * (1 - Math.pow(1 - ratio, 2.2))`）。
- 文案按 `1.1–1.2s` 轮播且必须是**真实阶段**（初始化引擎 → 加载分层数据 → 挂载空间与档案 → 校准与快照），不要写「请稍候」「正在加载」这类零信息文案。
- **双语跟随应用语言**：优先读已缓存 settings 的 `locale`，回退 `<html lang>`，再回退 `navigator.language`；不要另开一套独立语言开关。

### 5.4 交接（Hand-off）与视觉连续

- 交接用 class 过渡：`is-leaving` 让 `opacity: 0; visibility: hidden; pointer-events: none`（`550–650ms`），再 `setTimeout(remove, LEAVE_MS + 80)` 从 DOM 移除；同时清掉 `<html data-booting>` 这类全局锁定标记。
- `prefers-reduced-motion: reduce` 下**直接移除、不做过渡**，动画全部 `animation: none !important`。
- **splash 自带骨架预览**：卡片里嵌一条 rail + 若干 card 占位，与后继骨架屏同构，交接瞬间不产生布局跳变（`CLS < 0.1`）。
- 骨架屏容器宽高、圆角、栅格列数与真实卡片对齐；失败时立即撤骨架给可读错误 + 重试。

### 5.5 层级与布局坑位

- `.splash { position: fixed; inset: 0; z-index: 200 }` 必须高于应用内所有层（先记录现有最高层再定值），并纳入项目 z-index 分层表。
- 居中用 **flex**（`align-items` + `justify-content: center`）配卡片 `width: 100%; max-width: 560px`；比 `display: grid; place-items: center` + `width: min(560px, 100%)` 在窄屏更可控（后者在容器尺寸不定时容易溢出被裁）。
- 窄屏（`<=520px`）收紧内边距、隐藏长提示、骨架列数降为 1，卡片宽度必须满足 `rect.right <= innerWidth` 且 `documentElement.scrollWidth <= innerWidth`。
- 旧缓存 HTML 里没有 splash 标记时，控制器用最小 fallback 结构补建（向后兼容），不要让老页面裸奔闪白。

### 5.6 必须进 CI 的契约测试

1. splash 片段存在且 `id` / `role="status"` / `aria-busy` / 进度 / 状态 / 跳过钩子齐全；
2. 每个面板模板**恰好一个**占位符，且位置在 `#app-root` 之前；
3. 构建脚本确实读取该片段（不是拷贝模板）；
4. 控制器含 `MIN_VISIBLE_MS = 5000`、三种跳过、`prefers-reduced-motion` 降级、交接后清除全局标记；
5. 骨架屏组件被首个快照就绪逻辑接管（`if (data) markAppReady()`）；
6. 各宿主产物都含 splash 且**零残留占位符**，单文件产物零外部 `<script src=`；
7. 抓 `2s`（splash 可见 + 有跳过）与 `6.5s`（splash 已移出 DOM + 骨架或真实内容已挂载）两帧截图存档。

