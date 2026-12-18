# 多端自适应、企业级长列表交互、防重锁与骨架屏加载标准

沉淀自多端 Web / Tauri / Capacitor / UniApp 实战经验与企业级交互门禁标准。

## 1. 多平台与多系统原生体验自适应

| 平台 / 系统 | 关键适配约束与工程落地 |
| :--- | :--- |
| **iOS / 移动端 Safari & WKWebView** | 启用 `viewport-fit=cover`；底部吸底栏与悬浮按钮强制叠加 `padding-bottom: max(12px, env(safe-area-inset-bottom))`；全屏容器使用 `100dvh` 替代易被地址栏撑偏的 `100vh`；监听 `window.visualViewport` resize 调整软键盘弹出后的输入框与底栏位置；所有交互热区 `>= 44×44px` |
| **Android（全面屏/折叠屏/物理返回键）** | 路由/弹窗栈与 Android 硬件返回键 / 返回手势统一绑定（弹窗开启时按返回优先关弹窗而非退出 App）；针对折叠屏展开态设置 `min-width: 600px` 双栏布局；禁止关闭用户系统字体缩放并基于 `rem` 弹性布局 |
| **Windows / macOS 桌面端（Tauri / WebView2 / Electron）** | 使用 `scrollbar-gutter: stable` 防止列表出现滚动条时页面水平抖动；快捷键提示区分 `Ctrl`（Win/Linux）与 `⌘`（macOS）；高 DPI 缩放（125%/150%/200%）下禁止写死像素截断多行文本 |
| **微信小程序 / UniApp 跨端** | 顶栏自定义导航避让右上角胶囊坐标（`uni.getMenuButtonBoundingClientRect()`）；平台差异逻辑统一封装到 `platform/` 适配器与条件编译块，主包体积严控并按分包懒加载 |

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
