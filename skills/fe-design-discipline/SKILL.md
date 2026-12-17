---
name: fe-design-discipline
description: Anti-template frontend design system and responsive audit covering engineering-manual and liquid-glass aesthetics, 390px narrow-viewport navigation, light/dark bilingual parity, and GPU blur limits. Use when designing or reviewing landing pages, dashboards, CSS tokens, mobile navigation, or running UI anti-pattern checks. 适用于前端视觉去 AI 模板味、窄屏 390px 导航适配、双主题对比度与响应式界面验收。
license: MapleSky-Community-1.0
compatibility: Node.js 18+（零 npm 依赖，支持任意 agentskills.io 兼容宿主与 Local MCP Hub）
metadata:
  author: hongmaple0820
  version: "1.0.0"
  homepage: https://scale-os.hongmaple.top/
  standard: agentskills.io/v1
---

# fe-design-discipline

拒绝通用 AI 模板味（蓝紫霓虹渐变、无意义发光玻璃卡片、三栏凑数特性网格），面向工程官网、开发者工具台与沉浸式 Web/多端应用沉淀两套经实战验证的设计体系与可机检的视觉/窄屏验收标准。

## 1. 六条前端视觉与交互铁律

1. **选定一种设计语言并贯彻到底**：
   - **开源/工具官网与技术文档站** → 采用「工程手册 / 规格书」风（纸质底 + 24px 细网格、衬线 `§` 标题、单强调色 + 最多 1 个警示暖色、`VERIFIED` 深底终端块、连续章节编号）。
   - **视觉展示/沉浸式应用（如 MapleSky）** → 采用「iOS 26 烟熏液态玻璃」三层材质（胶囊 / 悬浮面板 / 磨砂抽屉），仅在最外层壳施加单层 `backdrop-filter`（60fps GPU 安全），配合 6 主题高对比度适配与 `tabular-nums` 等宽数字。
2. **窄屏 390px 严禁直接隐藏顶部导航**：禁止 `@media (max-width: ...) { .nav-links { display: none } }` 一刀切；窄屏改为第二行横向滚动（`overflow-x: auto; white-space: nowrap`）或真实可用的折叠抽屉，确保 `1280 / 820 / 600 / 390px` 四档均导航可达且零横向溢出。
3. **四组合视觉回归必测**：任何涉及布局、字体或主题的改动，必须核查「浅色×中文、浅色×英文、深色×中文、深色×英文」四组渲染，防止英文长词撑破卡片或浅色主题对比度不足。
4. **品牌资产与二维码零敷衍**：logo / `favicon.svg` 源自仓库 `assets/brand/` 矢量源文件并校验副本哈希一致；官网二维码禁用 `loading="lazy"`，必配点击放大灯箱与原图 fallback。
5. **文案反冗余、反黑话、反泄密**：原型没有的灰色说明小字一律不加；严禁向业务用户暴露表名/字段名（如 `tb_user_daily_score.emotion_score`）；全页术语统一，四态（加载/空/成功/错误）反馈齐全，不依赖颜色单独表达状态。
6. **零新增依赖与组件克制**：静态官网严守零构建、纯 HTML/CSS/JS；业务后台复用既有组件库，不另起炉灶造重复弹窗。

## 2. 按需加载参考文档

| 当前设计 / 验收任务 | 加载文档 |
| :--- | :--- |
| 工程手册风与 iOS 26 液态玻璃三层材质 Token、深浅多主题与品牌 SVG 规范 | `references/design-systems.md` |
| 390px 窄屏导航防隐藏模式、四组合视觉回归、无障碍键盘/动效降级与反冗余文案纪律 | `references/narrow-viewport-and-a11y.md` |
| 常见 AI 模板味反模式清单、60fps 模糊性能红线与 Playwright 视觉验收门禁 | `references/anti-patterns-and-qa.md` |

## 3. 随包零依赖前端反模式静态审计脚本

对任意官网目录（如 `docs/`）或前端项目运行 `scripts/fe-design-audit.mjs`（支持 `--mode auto|manual|glass`、`--json` 与 `--negative-test`）：

```bash
node scripts/fe-design-audit.mjs --root "<项目根目录>"
node scripts/fe-design-audit.mjs --dir "<docs或前端目录>" --mode manual --json
node scripts/fe-design-audit.mjs --negative-test
```

## 4. 上游权威参考路径

- 工程手册风官网标杆：`<scale-engine>/docs/site.css`、`<magpie-plugin-pack>/docs/site.css`（规范详见 `open-source-release-surface` Skill）
- 液态玻璃三层材质与移动端抽屉：`<project-root>/src/styles/ios-glass.css`、`src/styles/design-system.css`
- 文案与交互纪律：`<scale-engine>/standards/modules/ui-ux-discipline.md`
- 品牌矢量资产规范：`<scale-engine>/assets/brand/BRAND_GUIDELINES.md`
