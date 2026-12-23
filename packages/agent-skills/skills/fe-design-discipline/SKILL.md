---
name: fe-design-discipline
description: Anti-template frontend design system, multi-platform responsive UX, and HTML/CSS security discipline covering engineering-manual and liquid-glass aesthetics, 390px navigation, safe-area/back-key adaptation, bilingual (i18n) content-driven nav collapse with long-copy overflow/overlap defense, skippable boot splash with skeleton hand-off, back-to-top and scroll-to-bottom streaming UX, double-submit/race locks, XSS/CSRF/CSP and reduced-motion discipline, target_blank noopener hygiene, and layered anti-scraping checks. Use when designing or auditing websites, multi-OS apps, dashboards, bilingual layouts, startup/loading animations, scroll interactions, or frontend security gates. 适用于前端去 AI 模板味、多端多系统自适应、中英文长文案溢出/重叠治理与内容驱动导航折叠、开机加载动画与骨架屏交接、回顶吸底与防重点击、前端安全防爬与 390px 验收。
license: SEE LICENSE IN LICENSE
compatibility: Node.js 18+（零 npm 依赖，支持任意 agentskills.io 兼容宿主与 Local MCP Hub）
metadata:
  author: hongmaple0820
  version: "2.4.0"
  homepage: https://scale-os.hongmaple.top/
  standard: agentskills.io/v1
---

# fe-design-discipline

拒绝通用 AI 模板味（蓝紫霓虹渐变、无意义发光玻璃卡片、三栏凑数特性网格），面向网站与多系统应用提供企业级「视觉设计体系 + 启动态与多端交互规范（开机动画/骨架屏/回顶吸底/防连点）+ 前端安全与分层防爬 + 静态/浏览器验收闭环」。

## 1. 八条企业级前端设计与交互铁律

1. **选定设计语言并贯彻到底**：技术官网用「工程手册风」（纸质底 + 24px 细网格、单强调色），沉浸式应用用「iOS 26 液态玻璃」（仅外层壳单层 `backdrop-filter`，60fps GPU 安全）。
2. **窄屏 390px 与多端原生适配**：禁止「无替代入口」的导航隐藏（首选两层披露：顶栏高频锚点 + Menu 全量目录面板，或第二行横向滚动 / 语义抽屉；门禁查意图而非禁用 `display:none`）；**双语站导航不得只靠固定 px 断点折叠**——英文文案约 1.5–2x 长，须按内容真实宽度测量（临时移除折叠类测 `nav.scrollWidth > nav.clientWidth`）并在 `resize` / `document.fonts.ready` / 语言切换后重测；i18n 暴露的 flex 子项必配收缩/断行路径（`min-width:0`、次要文案 ellipsis、自由文本 `overflow-wrap:anywhere`）；iOS 必适配 `env(safe-area-inset-*)` 与 `100dvh` / `visualViewport`；Android 绑定返回手势栈；桌面端用 `scrollbar-gutter: stable` 与平台快捷键区分；四组合（浅/深 × 中/英）全检。
3. **企业级滚动、防重点击与请求竞态治理**：超长页配可访问回顶按钮（`>=600px` 显露 + 尊重 `prefers-reduced-motion`）；聊天/日志流采用 `<=48px` 智能吸底（用户上滑立即暂停并显示新消息胶囊）；写操作加 `inFlight` 互斥锁 + 单周期 `Idempotency-Key`；搜索用 `250–350ms` 防抖 + IME `composition` 锁，切页/筛选用 `AbortController` 取消旧请求。
4. **启动态三段式与加载纪律（Splash → 骨架屏 → 真实内容）**：开机动画最短展示 `MIN_VISIBLE_MS`（品牌首屏 3–5s，需求明确「不少于 5 秒」取 `5000`）且**必须可跳过**（跳过按钮 / 点击卡片外 / `Esc` 三通道）；**满时长无条件交接骨架屏**，严禁把「接口就绪」当退出条件（弱网下 splash 只会在骨架屏前多站几秒）；骨架与真实布局同构保证 `CLS < 0.1`，`<200ms` 接口不闪骨架，失败立刻撤骨架给重试；多入口项目 splash 与控制器必须**单源注入**（构建期占位符，禁逐模板复制）；仅用 `transform`/`opacity` 动画且必配 `prefers-reduced-motion: reduce` 降级，严禁 Loading 僵尸态。
5. **前端安全与分层防爬**：禁用 `eval`/`document.write`/未清洗 `innerHTML`，外链 `target="_blank"` 必配 `rel="noopener noreferrer"`，生产禁用公开 `.map` SourceMap；Refresh Token 放 `HttpOnly` Cookie，配合 CSP、Edge WAF/Turnstile 挑战、游标分页禁深页码爬库与 Honeypot 蜜罐。
6. **品牌资产与二维码零敷衍**：logo / `favicon.svg` 源自 `assets/brand/` 且哈希一致；二维码禁用 `loading="lazy"` 并配灯箱放大。
7. **文案反冗余、去开发化与心智边界**：原型没有的灰色说明小字不加，严禁暴露库表字段（如 `tb_user_*.col`）、技术诊断告警或旧项目名到主界面（诊断工具收纳进设置折叠区）；工具型应用顶部明示「零密钥离线即用 vs 填 Key 云端增强」边界；异常态与空态作为一等公民（缓存秒开 + 明确重试，画布空态提供零密钥预置模板）；用轻量 URL 参数协议串联功能闭环，消灭功能孤岛。
8. **合规前置与性能体积克制**：小程序与商店端冷启动严禁强弹授权框（用户主动点击按需申最小权限）；重渲染（WebGL2/3D/大 Canvas）与低频重页拆懒加载 chunk 或独立分包并限制 DPR 上限与重绘节流；静态官网严守零构建，业务后台复用既有组件库。

## 2. 按需加载参考文档

| 当前设计 / 验收任务 | 加载文档 |
| :--- | :--- |
| 工程手册风与 iOS 26 液态玻璃三层材质 Token、深浅多主题与品牌 SVG 规范 | `references/design-systems.md` |
| 390px 窄屏导航防隐藏、双语内容驱动折叠与 i18n 溢出防线、四组合视觉回归、无障碍与反冗余文案纪律 | `references/narrow-viewport-and-a11y.md` |
| 多端多系统适配、启动态三段式（splash→骨架→内容）与骨架交接、回顶/智能吸底、防重复点击锁、请求竞态标准 | `references/enterprise-ux-and-multiplatform.md` |
| 前端 XSS/CSRF/CSP/SourceMap 安全基线与 WAF/Turnstile/游标分页分层防爬 | `references/frontend-security-and-antiscrape.md` |
| 常见 AI 模板味反模式清单、启动屏反模式、60fps 模糊性能红线与 Playwright/无头截图视觉验收门禁 | `references/anti-patterns-and-qa.md` |

## 3. 随包零依赖前端反模式与安全审计脚本（10 项检查）

```bash
node scripts/fe-design-audit.mjs --root "<项目根目录>"
node scripts/fe-design-audit.mjs --dir "<docs或前端目录>" --mode manual --json
node scripts/fe-design-audit.mjs --negative-test
```

第 9 项 `boot-splash-contract` 仅在检出启动屏时生效：校验跳过通道、`MIN_VISIBLE_MS` 下限常量与收尾清理；无启动屏的项目视为不适用（PASS）。
第 10 项 `i18n-overflow-defense` 仅在检出多语言切换时生效：校验 CSS flex 收缩/断行防线（`min-width:0` + `ellipsis` 或 `overflow-wrap`），存在折叠导航开关时还要求内容驱动折叠（`scrollWidth > clientWidth` 实测）。

## 4. 上游权威参考路径

- 工程手册风官网标杆：`<scale-engine>/docs/site.css`、`<magpie-plugin-pack>/docs/site.css`
- 液态玻璃三层材质与移动端抽屉：`<project-root>/src/styles/ios-glass.css`、`src/styles/design-system.css`
- 文案与交互纪律：`<scale-engine>/standards/modules/ui-ux-discipline.md`、`assets/brand/BRAND_GUIDELINES.md`
