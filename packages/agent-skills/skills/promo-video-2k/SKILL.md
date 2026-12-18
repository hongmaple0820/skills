---
name: promo-video-2k
description: 2K QHD product promo video production workflow using Chrome CDP screencast, GPU NVENC encoding, dual-track narration/TTS audio mastering, HUD overlays, and automated QA gates. Use when recording high-resolution product demos, fixing blurry screen captures, tuning voiceover loudness, or running promo video quality checks. 适用于制作 2K 产品宣传片、高码率录屏、配音与字幕双轨合成及成片画质与响度质检。
license: SEE LICENSE IN LICENSE
compatibility: Node.js 18+（QA 脚本零 npm 依赖）与 Python 3.12 + Playwright + Pillow + FFmpeg（录制与合成流水线）
metadata:
  author: hongmaple0820
  version: "1.1.0"
  homepage: https://scale-os.hongmaple.top/
  standard: agentskills.io/v1
---

# promo-video-2k

Web / WebGL / 跨端产品 **2K QHD（2560×1440）宣传片与演示视频** 工业化制作规范，沉淀自实战 2K 宣传片流水线（v1 踩坑 → v2 2K 精修）。

## 1. 四阶段工业化制作流

1. **事实核查与双轨配音（`01_narration`）**：先从线上实时 UTF-8 DOM / 源码抽取真实数据，按「画面字幕 `sub` vs 口播文本 `tts`」双轨生成时间轴与广播级人声母带，输出 `narration_manifest.json` 驱动后续全链路时长对齐。
2. **原生 2K CDP 实机录制（`02_record_scenes`）**：严禁 Playwright `record_video`；用 `1920×1080 @ device_scale_factor=4/3` + CDP `Page.startScreencast(JPEG Q=96)` 直采 2560×1440 帧流，按墙钟时长写入 FFmpeg `concat` 并经 GPU `h264_nvenc`（CQ 15 / 16–24 Mbps）编码。
3. **自适应配乐与音效（`03_soundtrack`）**：按 `narration_manifest.json` 的场景切换点与转场时长（如 `xfade=0.35s`）合成 BGM 与转场 SFX，情绪随「开场 → 导览 → 实机高能 → 片尾收束」起伏。
4. **2K 合成、混音与自动质检（`04_compose_and_qa`）**：叠加同源色板 2K HUD、底部柔和电影渐变字幕与片尾二维码卡，执行 BGM Sidechain 闪避 + `-14 LUFS` 响度标准化，最后经 24 宫格图与自动门禁验收放行。

## 2. 六条不可妥协的质量底线

- **禁低码率 WebM**：禁止 Playwright `record_video`（静态暗场仅 0.6–1.4 Mbps，文字边缘发虚不可挽救）。
- **零白屏开场**：开录前先 `networkidle` 预热缓存，抓 `Page.captureScreenshot` 作为 `f_00000.jpg` 基准帧，再触发开屏动画或重载。
- **事实 100% 实测**：所有数字与名称从 UTF-8 文件 / DOM 核实，绝不凭 Windows GBK 控制台回显猜字，绝不顺口合并口径（如收录数 ≠ 开源数），绝不强录易超时的空数据页。
- **字幕与口播双轨分离**：画面字幕用紧凑阿拉伯数字与缩写（`476 款`、`GLM-5.4`），TTS 文本转写自然中文读法（`四百七十六款`、`GLM 五点四`）。
- **去播音腔 + 母带链**：避开新闻腔 `YunyangNeural`，优先 `zh-CN-XiaoxiaoNeural` / `zh-CN-YunxiNeural` 并叠加高通 + EQ + 去齿音 + 轻压缩 + Sidechain 闪避（`-14 LUFS`）。
- **先过门禁再交付**：成片必须通过分辨率、码率、片头零白屏、中段零黑屏、响度健康与 24 宫格目检。

## 3. 按阶段按需加载参考文档

| 制作阶段 / 需求 | 加载文档 |
| :--- | :--- |
| 2K CDP 抓帧、防丢第 0 帧、零白屏预热、真实交互编排与 NVENC / x264 编码参数 | `references/capture-and-encoding.md` |
| DOM 事实核查、双轨文案写法、选声对比、FFmpeg 人声母带链与 Sidechain 混音参数 | `references/narration-and-audio.md` |
| 同源色板 HUD、电影级渐变字幕、片尾 3 秒呼吸区、2K 封面与 24 宫格自动 QA 门禁 | `references/visuals-and-qa-gate.md` |

## 4. 交付前自动质检脚本

对任意导出成片运行随包零依赖质检脚本 `scripts/promo-qa-check.mjs`（支持 `--json`）：

```bash
node scripts/promo-qa-check.mjs --video "<成片.mp4>"
node scripts/promo-qa-check.mjs --video "<成片.mp4>" --min-duration 60 --min-bitrate 5 --json
```

## 5. 一键通用底座执行器与上游参考路径

新项目制作 2K 产品宣传片时，**无需重写整套录屏与合成脚本**——直接调用共享底座通用流水线（仅需做完 DOM 事实核查并填写 `promo-plan.json`）：

```bash
# 1. 生成标准 2K 宣传片计划模板
python -X utf8 <STUDIO_HUB_ROOT>/adapters/web_promo_pipeline.py --init-sample promo-plan.json
# 2. 校验计划结构（场景、双轨文案、品牌配色）
python -X utf8 <STUDIO_HUB_ROOT>/adapters/web_promo_pipeline.py --plan promo-plan.json --validate
# 3. 一键执行：双轨配音 -> 原生 2K CDP 录制 -> HUD/字幕/片尾合成 -> -14 LUFS 母带 -> 自动 QA
python -X utf8 <STUDIO_HUB_ROOT>/adapters/web_promo_pipeline.py --plan promo-plan.json
```

- 完整复盘手册：`<promo-project>/EXPERIENCE.md`
- v2 交付报告：`<promo-project>/output/DELIVERY_REPORT_V2.md`
- 端到端实战参考：`<promo-project>/studio/run_pipeline_v2.py`（`01_narration_v2.py` → `04_compose_and_qa_v2.py`）
