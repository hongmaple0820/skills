---
name: fe-design-discipline
description: Anti-template frontend design system, 360px/390px responsive UX, motion physics, copy hygiene, and HTML/CSS security discipline: engineering-manual and liquid-glass aesthetics, safe-area adaptation, Grid minmax overflow defense, overflow-x:clip, floating-rail anti-overlap, QR outer-frame zero-distortion, inactive carousel visibility isolation, bilingual content-driven nav collapse, skippable boot splash with skeleton hand-off, data-motion tiers and perceived-latency feedback, AI slop copy checklist, SecuritySurface isolation, XSS/CSP/reduced-motion/anti-scraping, scrollable dropdown/popover max-height with viewport clamp, and 3D theme stages with DPR cap and context-loss recovery. Use when designing or auditing websites, mobile layouts, motion physics, copy hygiene, QR cards, carousels, bilingual sites, 3D pages, or frontend security. 适用于前端去AI模板味、360px/390px防溢出重叠、三档动效物理红线与感知时长反馈、去AI腔文案自查、安全信任面隔离、二维码零畸变、非激活轮播隔离、下拉浮层可滚动与视口钳制、中英文折叠、开机骨架屏、全屏小游戏、3D 场景暂停与上下文丢失恢复、3D纯净模式与前端安全验收。
license: SEE LICENSE IN LICENSE
compatibility: Node.js 18+（零 npm 依赖，支持任意 agentskills.io 兼容宿主与 Local MCP Hub）
metadata:
  author: hongmaple0820
  version: "2.8.0"
  homepage: https://scale-os.hongmaple.top/
  standard: agentskills.io/v1
---

# fe-design-discipline

拒绝通用 AI 模板味（蓝紫霓虹渐变、无意义发光玻璃卡片、三栏凑数特性网格），提供企业级「视觉设计体系 + 360px/390px 多端自适应 + 动效物理与感知时长 + 去 AI 腔文案与安全信任面 + 静态/浏览器验收闭环」。

## 1. 十条企业级前端设计与交互铁律

1. **选定设计语言并贯彻到底**：技术官网用「工程手册风」（纸质底 + 24px 网格、单强调色），沉浸应用用「iOS 26 液态玻璃」（仅外层单层 `backdrop-filter`，60fps GPU 安全）；全站最多三层海拔，禁裸色值。
2. **360px / 390px 窄屏与多端防溢出重叠**：禁止无替代入口的导航隐藏；双语导航按内容实测折叠（`nav.scrollWidth > nav.clientWidth`）并配 `min-width:0` / `overflow-wrap:anywhere`；Grid 显式 `minmax(0,1fr)`；外壳用 `overflow-x:clip`；非激活轮播帧必配 `visibility:hidden; pointer-events:none; aria-hidden="true" tabindex="-1"`；下拉/浮层菜单必配 `max-height:min(72vh,600px)` + `overflow-y:auto` 与视口 clamp（越界改 `position:fixed; left/right:8px`），跨站注入的菜单小字须兼容宿主 i18n 且重绘后自愈；多浮窗对齐统一右侧安全区竖轨。
3. **三档动效物理红线（`data-motion="high|medium|low"`）**：高频操作（100+/天）0ms 零动画，常规 `90–160ms`，展开 `200–280ms`，转场封顶 `360ms`，退场快于进场；严禁 `scale(0)` 入场（起点 `>=0.90`）、严禁进场用 `ease-in`、过冲弹簧禁用于 `opacity`；静止态停止 `rAF`/`Timer`；`:hover` 包在 `@media (hover: hover)` 内防触屏粘连。
4. **感知时长反馈、防连点与安静退路**：`0–100ms` 零闪屏，`100ms–1s` 立即禁用防连点，`1–3s` 延迟 `~200ms` 再显加载态并锁宽防抖动，`3s+` 显阶段进度；Cancel/Dismiss/Close 用无色 Ghost 样式不抢主操作；流式消息 `<=48px` 智能吸底，写操作加 `inFlight` 锁 + `Idempotency-Key`。
5. **启动态三段式（Splash → 骨架屏 → 内容）**：开机动画设 `MIN_VISIBLE_MS`（3–5s）且必可跳过（跳过钮 / 卡片外 / `Esc`），**满时长无条件交接同构骨架**（`CLS < 0.1`），禁以接口就绪为退出条件；仅用 `transform`/`opacity` + 减动效降级。
6. **去 AI 腔文案（AI Slop Checklist）与诚实交互**：剔除伪对比（“并非 A 而是 B”）、空洞安抚（“请放心/优雅地/无缝地”）与 UI 旁白（“点击下方按钮即可”）；中文操作钮统一双字动词（询问/查看/修改/选择/填写/停止/更换）；严禁暴露库表字段，区分“已派发”与“已生效”，未拿到真实结果不超前宣称。
7. **前端安全、信任面隔离与分层防爬**：禁 `eval`/`document.write`/未清洗 `innerHTML`，外链 `target="_blank"` 配 `rel="noopener noreferrer"`，生产禁公开 `.map`；授权/删除/执行类确认弹窗用独立受保护样式层（`SecuritySurface`）免疫自定义主题覆盖；配 CSP、WAF/Turnstile 与游标分页。
8. **品牌资产与二维码零畸变**：logo/`favicon.svg` 源自 `assets/brand/` 且哈希一致；二维码禁 `loading="lazy"` 并配灯箱放大，白底边框外移 `.qr-frame`，`<img>` 去固定正方形宽高并设 `box-sizing:content-box; width:auto; height:auto; padding:0; border:0; object-fit:contain`（`distort = 0`）。
9. **整页关系评审与合规体积克制**：评审以整页/整弹窗构图关系为准（不认“token 合法即合格”）；小程序/商店端冷启动禁强弹授权；WebGL/3D 拆懒加载 chunk 限 DPR；静态官网零构建。
10. **沉浸式 3D 舞台与全屏小游戏**：开机 logo 单源复用并预热 3D；音乐入口去重，主题胶囊横向可滚；纯净模式自由视角与全屏小游戏可进可退（Esc/回焦）；WebGL 必配 DPR≤2、`visibilitychange` 暂停、减动效降级与 `webglcontextlost` 恢复。

## 2. 按需加载参考文档与模板

| 当前设计 / 验收任务 | 加载文档 |
| :--- | :--- |
| 工程手册风与 iOS 26 液态玻璃材质 Token、多主题与品牌 SVG | `references/design-systems.md` |
| **三档动效物理红线、感知时长反馈、去 AI 腔文案与安全信任面隔离** | `references/motion-copy-and-trust-surfaces.md` |
| 360px/390px 窄屏防溢出、二维码零畸变、浮窗竖轨、双语内容折叠与无障碍 | `references/narrow-viewport-and-a11y.md` |
| 多端适配、启动态三段式、回顶/智能吸底、防连点锁与请求竞态 | `references/enterprise-ux-and-multiplatform.md` |
| 前端 XSS/CSRF/CSP/SourceMap 安全基线与 WAF/Turnstile 分层防爬 | `references/frontend-security-and-antiscrape.md` |
| AI 模板味与 360px 反模式清单、弹层滚动/视口 clamp、60fps 模糊红线与 Chrome CDP 验收门禁 | `references/anti-patterns-and-qa.md` |
| 沉浸式 3D 主题舞台、纯净模式自由视角、全屏小游戏与 3D 旅游沙盘 | `references/immersive-3d-experience.md` |
| **360px 移动端精修与二维码零畸变通用提示词模板（v1.0）** | `templates/mobile-360-audit-prompt.md` |

## 3. 随包零依赖前端反模式与安全审计脚本（16 项检查）

```bash
node scripts/fe-design-audit.mjs --root "<项目根目录>"
node scripts/fe-design-audit.mjs --roots "<站点1>,<站点2>" --json
node scripts/fe-design-audit.mjs --dir "<docs或前端目录>" --mode manual --json
node scripts/fe-design-audit.mjs --negative-test
```

重点门禁：#5 `no-copy-tech-leak`（拦截库表/内部 Worker/端点/同步回退/存储引擎文案泄露）；#13 `motion-physics-discipline`；#14 `ai-slop-copy-hygiene`；#15 `no-raw-monetization-copy`（拦截返佣/推广披露/分成/维护赞助措辞并校验联盟外链 `rel="sponsored"`）；#16 `no-duplicate-stats-panel`（拦截重复统计面板及未剥离统计块的 `innerHTML` 克隆）。

## 4. 上游权威参考路径

- 工程手册风与动效规范：`<scale-engine>/docs/site.css`、`<magpie-plugin-pack>/docs/site.css`
- 液态玻璃与交互纪律：`src/styles/ios-glass.css`、`<scale-engine>/standards/modules/ui-ux-discipline.md`
