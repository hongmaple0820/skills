---
name: code-motion-video
description: Sandboxed SVG/Canvas code-rendered motion graphics and high-DPI Chinese infographic workflow using node:vm, sharp vector rasterization, and RTX 4060 NVENC encoding. Use when choosing between code-rendered animation vs generative video models, designing kinetic typography, animated data charts, KPI cards, or workflow diagrams. 适用于代码制作动效视频、数据对比动画、KPI 仪表盘、动能大字片头及矢量信息图设计。
license: SEE LICENSE IN LICENSE
compatibility: Node.js 18+ / Bun + sharp + FFmpeg（优先 h264_nvenc）
metadata:
  author: hongmaple0820
  version: "1.0.0"
  homepage: https://scale-os.hongmaple.top/
  standard: agentskills.io/v1
---

# code-motion-video

为自媒体与产品宣传提供**确定性、零文字畸变、秒级渲染**的代码动效（Motion Graphics）与高清中文矢量信息图规范，与 AI 视频模型、2K CDP 实机录屏形成三线互补。

## 1. 三线选型准则（绝不拿错锤子）

| 内容类型 | 推荐路线 | 原因 |
| :--- | :--- | :--- |
| 数据柱状图、KPI 仪表盘、动能大字片头、流程架构图 | **代码动效（`code-render`）** | 像素级精确排版、高清抗锯齿中文、秒级复跑、零模型额度 |
| 真实网页/WebGL 产品操作演示 | **2K CDP 实机录屏（`promo-video-2k`）** | 原生 2560×1440 锐利细节与真实交互反馈 |
| 写实人物表演、自然景物光影、创意镜头 | **AI 视频模型 + 导演拆镜（`video-director`）** | 自然物理运动与影视镜头质感，可经画布尾帧续拍串联 |

## 2. `render(ctx)` 沙箱编码纪律

1. **严格纯函数与可复现**：所有位移、透明度、数值跳动一律由归一化进度 `ctx.t`（`0..1`）或 `ctx.frame` 驱动，禁止 `Math.random()`、`Date.now()`、`process`、`fs` 或网络请求。
2. **全比例响应式布局**：坐标、字号、边距一律从 `ctx.width` 与 `ctx.height` 推导；竖屏（9:16）顶部/底部留出 ≥10% 安全区避开抖音 UI。
3. **三段式节奏**：`0~0.25` 错峰弹入（`ctx.easeOut` / `ctx.spring`）→ `0.25~0.85` 数据与柱条展开 → `0.85~1.0` 稳态停留供观众阅读。
4. **克制色板**：默认优先暖白纸面（`#faf8f3` + 深墨 `#1d1b18` + 枫红 `#c83e2b`）或深暗战术底（`#0c0e0b` + 信号红/翠绿/琥珀），禁止廉价高饱和蓝紫渐变。
5. **原生中文矢量**：底层经 SVG + `sharp` 光栅化（`Microsoft YaHei / PingFang SC / Noto Sans SC`），直接书写中文标题与数据标签，无需回避中文。

## 3. 工作台与 MCP 调用入口

- Web 生成台：`/studio?kind=code`（支持 4 套内置预设与源码微调秒渲）
- 无限画布：新建 `GenNode` 切至「代码动画」，出片后可按住 Shift 与口播/AI 视频多选送入 FFmpeg 时间线混剪
- MCP 工具：`hf_code_render`、`hf_video_director`、`hf_clip_compose`
