# 2K QHD CDP 录屏、零白屏预热与 NVENC 编码规范

沉淀自 `E:\project\ai-game-vault-promo\studio\02_record_scenes_v2.py` 与 `EXPERIENCE.md` §1。

## 1. 为什么必须弃用 Playwright `record_video`

| 维度 | Playwright `record_video`（踩坑反例） | CDP `Page.startScreencast` + NVENC（标准方案） |
| :--- | :--- | :--- |
| 底层采集 | 强制低码率 VP8 WebM（暗色 UI 实测 0.6–1.4 Mbps） | Chromium GPU 合成器逐帧 JPEG `Q=96` 直采（单帧 ~335 KB） |
| 分辨率 | `1920×1080 @ DPR 1.0` | `viewport 1920×1080 @ device_scale_factor = 4/3` → 原生 **2560×1440 (2K QHD)** |
| 字体与 3D 细节 | 小字发虚、暗场色带明显，后期提码率无法修复 | 字体边缘与 WebGL 纹理刀锋锐利，实测采集 45–52 FPS |
| 编码速度与质量 | CPU `libx264` 二次转码耗时久 | RTX 4060 `h264_nvenc`（`p6 / CQ 15 / 16–24 Mbps`），提速近 10 倍 |

## 2. 浏览器与 CDP 采集核心参数

1. **Chromium 启动参数**（保障 WebGL 硬件加速与字体清晰）：
   - `--use-gl=angle`、`--enable-webgl`、`--ignore-gpu-blocklist`
   - `--autoplay-policy=no-user-gesture-required`、`--disable-blink-features=AutomationControlled`、`--font-render-hinting=none`
2. **HiDPI 2K 上下文**：
   ```python
   ctx = browser.new_context(
       viewport={"width": 1920, "height": 1080},
       device_scale_factor=2560 / 1920,  # 精确 4/3 -> 原生 2560x1440
       locale="zh-CN",
   )
   ```
3. **防丢第 0 帧保护**：`Page.startScreencast` 仅在画面重绘时出帧，静态开场容易丢失起手帧。在调用 `Page.startScreencast` 之前，务必先抓取 1 张 `Page.captureScreenshot(format="jpeg", quality=96)` 存为 `f_00000.jpg` 并记录 `time.perf_counter()` 时间戳。
4. **Screencast 启动参数**：`format="jpeg"`、`quality=96`、`maxWidth=2560`、`maxHeight=1440`、`everyNthFrame=1`；收到帧立即 `Page.screencastFrameAck`。

## 3. 零白屏铁律与真实交互编排

- **开场预热**：先执行 `page.goto(url, wait_until="networkidle")` 预热资源与缓存，等待渲染稳定后，通过页面自带开屏重播入口（如 `#boot-replay`）在 `rec.start()` 瞬间同步触发开场动效，确保第 `0.0s` 即有画面。
- **可视光标与点击波纹**：向页面注入高对比度自定义 SVG 光标与点击扩散波纹（`pointer-events: none; z-index: 2147483647`），移动采用分步 `mouse.move(x, y, steps=16..20)` 与缓动平滑滚动（ease-in-out），避免机械瞬移。
- **真实可感知交互**：演示 3D/解谜/交互产品时不要只停留静态页，需编排可肉眼感知反馈的操作（如点击后按键漫游、鼠标按住拖拽旋转机关、真实输入关键词触发搜索与分享卡弹窗）。
- **场景时长严对齐**：所有录制函数以 `narration_manifest.json` 对应场景的 `duration` 为目标（多留 ~0.45s 余量防截断），不足时由 FFmpeg `tpad=stop_mode=clone` 温和补齐尾部。

## 4. 精确音画同步与硬件编码管线

1. **墙钟 `concat` 帧时长**：按相邻两帧 `perf_counter()` 差值（下限 `0.016s`）生成 `frames.txt`，末帧按 FFmpeg concat 规范重复一行，保证变速采集下的绝对音画同步。
2. **NVENC 优先 + libx264 兜底**：
   ```bash
   # 主路线：NVIDIA RTX 硬件编码（2K 锐利高码率）
   ffmpeg -y -f concat -safe 0 -i frames.txt -t <dur> \
     -vf "scale=2560:1440:flags=lanczos,fps=30" \
     -c:v h264_nvenc -preset p6 -rc vbr -cq 15 -b:v 16M -maxrate 24M \
     -pix_fmt yuv420p -an out.mp4

   # 兜底路线：无 NVIDIA GPU 时回退 CPU x264
   ffmpeg -y -f concat -safe 0 -i frames.txt -t <dur> \
     -vf "scale=2560:1440:flags=lanczos,fps=30" \
     -c:v libx264 -preset medium -crf 14 -pix_fmt yuv420p -an out.mp4
   ```
3. **磁盘清理**：每个场景编码完成后立即删除临时 `_frames_<scene_id>` 帧目录，防止上千张 2K JPEG 占满硬盘。
