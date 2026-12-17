# 两套实战设计体系：工程手册风 & iOS 26 液态玻璃

沉淀自 `E:\project\maple\magpie-plugin-pack\docs\site.css`、`E:\project\scale-engine\docs\site.css`、`E:\project\scale-engine\assets\brand\BRAND_GUIDELINES.md` 与 `E:\project\maple\MapleSky\src\styles\ios-glass.css`。

## 1. 体系 A：工程手册 / 规格书风（开源官网、CLI 工具、技术文档站首选）

核心气质：**精密、克制、可读、零构建、可打印**。

### Token 与排版骨架
- **纸与墨底色**：
  - 浅色（默认）：纸底 `--paper: #f4f0e5`（或 `#f6f8f5`）、层次纸 `--paper-2` / `--paper-3`、墨色 `--ink: #1b1a15` / `--ink-2` / `--ink-3`、细线 `--rule` / `--rule-2`；
  - 深色（`[data-theme='dark']`）：深炭底 `--paper: #14140f`、浅羊皮纸墨色 `--ink: #ece5d2`、调亮强调色保证 WCAG AA 对比度。
- **方格纸细网格**：24px 细网格 + `background-attachment: fixed` 防滚动抖动，极低透明度（`0.045–0.055`）不抢正文阅读。
- **配色克制铁律**：
  - 全站只选 **1 个品牌强调色**（如 `magpie` 的墨青 `#0e4f57`、`scale-engine` 的森林绿 `#1F4D36` + 叶绿 `#56B36B`）；
  - 需要区分「付费授权 / 警示」时最多使用 **1 个暖色**（如赭褐 `#9a4a12`），且仅限该用途。
- **工程辨识元素**：
  - 顶部 `28px` mono 元信息条（`RUNTIME / DEPS / I18N / LICENSE`）；
  - 衬线大标题配 `§` 标记 + 文档印章（`<项目> · FIELD MANUAL · REV. 01 · 2026`）；
  - 深底终端代码块带 `VERIFIED` 标签 + 一键复制；
  - 连续章节编号（`01 / CATALOG` … `06 / COMMUNITY`）+ `@media print` 友好打印样式。

## 2. 体系 B：iOS 26 烟熏液态玻璃（沉浸式实景 / 3D / 天气 / 媒体应用首选）

沉淀自 `MapleSky\src\styles\ios-glass.css` 与 `design-system.css`：

- **三层材质阶梯（Single Source of Truth）**：
  1. **Tier 1 · HUD 胶囊（`--lg-capsule`）**：烟熏深蓝半透（`rgba(16, 26, 48, 0.72→0.80)`）+ `--lg-blur-md`（`blur(22px) saturate(185%)`）+ 顶部高光折射边 `--lg-specular`，保证在晴空/明亮实景上文字依然 100% 锐利可读；
  2. **Tier 2 · 悬浮面板（`--lg-elevated`）**：更高不透明度（`0.82→0.90`）用于弹窗、工具箱、设置卡片，统一 `border-radius: 24px` + 苹果弹簧缓动 `cubic-bezier(0.32, 0.72, 0, 1)`；
  3. **Tier 3 · 磨砂抽屉（`--lg-sheet`）**：移动端采用 3 档可拖拽底部抽屉（`peek / half / full`）+ `env(safe-area-inset-*)` 安全区留白，顶部精简为 5 图标顶栏。
- **60fps GPU 性能硬红线**：
  - 仅在最外层容器施加**单层 `backdrop-filter`**，内部子卡片用纯半透明渐变（`--lg-card`），**严禁嵌套多层 `backdrop-filter`** 或在 `*` 通配符使用 `blur()`；
  - 所有实时温度、计时、指标与计数统一开启 `font-variant-numeric: tabular-nums` 防止数字跳动。
- **多主题对比度校验**：覆盖全部主题（如 MapleSky 6 套大气主题含浅色云海/晴昼），严禁在浅色背景残留白字低对比度胶囊。

## 3. 品牌矢量资产与尺寸规范

遵循 `E:\project\scale-engine\assets\brand\BRAND_GUIDELINES.md`：
- 矢量源统一存放 `assets/brand/`（完整字标 `*-logo.svg`、紧凑图标 `*-icon.svg`、单色版 `*-monochrome.svg`）；
- **96px 以下仅使用图标不含字标**；禁止拉伸、自行改色或用占位横线替代；
- 静态站发布目录 `docs/assets/` 保留同步副本，并纳入门禁做逐字节 SHA-256 校验，同时声明 `<link rel="icon" ...>` 确保标签栏可见品牌 Logo。
