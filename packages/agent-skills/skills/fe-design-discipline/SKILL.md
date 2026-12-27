---
name: fe-design-discipline
description: Anti-template frontend design system, 360px/390px responsive UX, and HTML/CSS security discipline: engineering-manual and liquid-glass aesthetics, safe-area/back-key adaptation, Grid minmax overflow defense, overflow-x:clip, floating-rail anti-overlap, QR outer-frame zero-distortion, inactive carousel visibility isolation, bilingual content-driven nav collapse, skippable boot splash with skeleton hand-off, back-to-top/streaming UX, double-submit locks, XSS/CSP/target_blank/reduced-motion/anti-scraping, and immersive 3D theme stages with pure-view free camera, fullscreen mini-games, DPR cap, visibility pause, and context-loss recovery. Use when designing or auditing websites, mobile layouts, QR cards, carousels, bilingual sites, 3D pages, or frontend security. 适用于前端去AI模板味、360px/390px防溢出重叠、二维码零畸变、非激活轮播隔离、中英文折叠、开机骨架屏、3D纯净模式与全屏小游戏、回顶吸底防连点及前端安全防爬验收。
license: SEE LICENSE IN LICENSE
compatibility: Node.js 18+（零 npm 依赖，支持任意 agentskills.io 兼容宿主与 Local MCP Hub）
metadata:
  author: hongmaple0820
  version: "2.6.0"
  homepage: https://scale-os.hongmaple.top/
  standard: agentskills.io/v1
---

# fe-design-discipline

拒绝通用 AI 模板味（蓝紫霓虹渐变、无意义发光玻璃卡片、三栏凑数特性网格），提供企业级「视觉设计体系 + 360px/390px 多端自适应 + 启动态与交互纪律 + 前端安全防爬 + 静态/浏览器验收闭环」。

## 1. 九条企业级前端设计与交互铁律

1. **选定设计语言并贯彻到底**：技术官网用「工程手册风」（纸质底 + 24px 网格、单强调色），沉浸应用用「iOS 26 液态玻璃」（仅外层单层 `backdrop-filter`，60fps GPU 安全）。
2. **360px / 390px 窄屏与多端防溢出重叠**：禁止无替代入口的导航隐藏；双语导航按内容实测折叠（`nav.scrollWidth > nav.clientWidth`）并配 `min-width:0` / `overflow-wrap:anywhere`；CSS Grid 显式 `minmax(0,1fr)` 防代码块撑宽视口；页面外壳用 `overflow-x:clip` 替代 `hidden`（保 `sticky`），装饰光晕限 `min(600px,100%)`；绝对定位非激活轮播帧必配 `visibility:hidden; pointer-events:none; aria-hidden="true" tabindex="-1"`；多浮窗对齐统一右侧安全区竖轨（`env(safe-area-inset-bottom)` + 间距 `>=16px`）；抽屉用 `100dvh`，对比表配 `overflow-x:auto`。
3. **滚动、防连点与请求竞态**：超长页配回顶钮（`>=600px` 显露 + 减动效）；流式消息 `<=48px` 智能吸底；写操作加 `inFlight` 锁 + `Idempotency-Key`；搜索 `250–350ms` 防抖 + IME 锁，筛选用 `AbortController` 取消旧请求。
4. **启动态三段式（Splash → 骨架屏 → 内容）**：开机动画设 `MIN_VISIBLE_MS`（3–5s）且必可跳过（跳过钮 / 卡片外 / `Esc`），**满时长无条件交接同构骨架**（`CLS < 0.1`），禁以接口就绪为退出条件；多入口单源注入，仅用 `transform`/`opacity` + 减动效降级。
5. **前端安全与分层防爬**：禁 `eval`/`document.write`/未清洗 `innerHTML`，外链 `target="_blank"` 配 `rel="noopener noreferrer"`，生产禁公开 `.map`；Refresh Token 放 `HttpOnly` Cookie，配 CSP、WAF/Turnstile 与游标分页。
6. **品牌资产与二维码零畸变**：logo/`favicon.svg` 源自 `assets/brand/` 且哈希一致；二维码禁 `loading="lazy"` 并配灯箱放大，白底边框外移 `.qr-frame`，`<img>` 去固定正方形宽高并设 `box-sizing:content-box; width:auto; height:auto; padding:0; border:0; object-fit:contain`（`distort = 0`）。
7. **文案反冗余与心智边界**：不加原型外灰色说明小字，严禁暴露库表字段或技术告警（诊断收进设置折叠区）；明示「零密钥离线 vs 云端增强」边界，空态与异常态给可执行重试。
8. **合规前置与体积克制**：小程序/商店端冷启动禁强弹授权；WebGL/3D/重页拆懒加载 chunk 限 DPR；静态官网零构建，业务后台复用既有组件库。
9. **沉浸式 3D 舞台与全屏小游戏**：开机 logo 单源复用并预热 3D；音乐入口去重（顶栏开关 + 下拉面板），主题胶囊横向可滚；纯净模式全屏自由视角可进可退（Esc/回焦），小游戏全屏可恢复；WebGL 必配 DPR≤2、`visibilitychange` 暂停、减动效降级与 `webglcontextlost` 恢复。

## 2. 按需加载参考文档与模板

| 当前设计 / 验收任务 | 加载文档 |
| :--- | :--- |
| 工程手册风与 iOS 26 液态玻璃材质 Token、多主题与品牌 SVG | `references/design-systems.md` |
| 360px/390px 窄屏防溢出、二维码零畸变、浮窗竖轨、双语内容折叠与无障碍 | `references/narrow-viewport-and-a11y.md` |
| 多端适配、启动态三段式、回顶/智能吸底、防连点锁与请求竞态 | `references/enterprise-ux-and-multiplatform.md` |
| 前端 XSS/CSRF/CSP/SourceMap 安全基线与 WAF/Turnstile 分层防爬 | `references/frontend-security-and-antiscrape.md` |
| AI 模板味与 360px 反模式清单、60fps 模糊红线与 Chrome CDP 验收门禁 | `references/anti-patterns-and-qa.md` |
| 沉浸式 3D 主题舞台、纯净模式自由视角、全屏小游戏与 3D 旅游沙盘 | `references/immersive-3d-experience.md` |
| **360px 移动端精修与二维码零畸变通用提示词模板（v1.0）** | `templates/mobile-360-audit-prompt.md` |

## 3. 随包零依赖前端反模式与安全审计脚本（12 项检查）

```bash
node scripts/fe-design-audit.mjs --root "<项目根目录>"
node scripts/fe-design-audit.mjs --dir "<docs或前端目录>" --mode manual --json
node scripts/fe-design-audit.mjs --negative-test
```

条件检查（检出对应特性时生效）：#9 `boot-splash-contract`（跳过/时长/交接）；#10 `i18n-overflow-defense`（收缩断行/内容驱动折叠）；#11 `immersive-3d-runtime-contract`（DPR≤2/可见性暂停/减动效/`webglcontextlost`）；#12 `mobile-360-qr-and-carousel`（非激活 `.pr-slide`/`.car-slide` 必含 `visibility:hidden`，拦截锁死正方形 `width="N" height="N"` 的二维码）。

## 4. 上游权威参考路径

- 工程手册风标杆：`<scale-engine>/docs/site.css`、`<magpie-plugin-pack>/docs/site.css`
- 液态玻璃与交互纪律：`src/styles/ios-glass.css`、`<scale-engine>/standards/modules/ui-ux-discipline.md`
