# 事实核查、双轨文案、TTS 选声与音频母带链

沉淀自 `<promo-project>/studio/01_narration_v2.py`、`03_soundtrack_v2.py`、`04_compose_and_qa_v2.py` 与 `EXPERIENCE.md` §2–§3。

## 1. 上线前事实与编码核查铁律

1. **实时 DOM / 源码直读，严禁顺口合并口径**：
   - 开写脚本前先用无头浏览器或脚本直接拉取线上实时指标并输出 UTF-8 JSON（例：`ai-game-vault` 实测 `476` 款收录 / `392` 款直玩 / `254` 款附源码 / `25` 分组 / `14` 模型来源 / `27` 开发资源——严禁把「476 款收录」说成「476 款全部开源」）。
2. **禁止目测 Windows GBK 控制台核对中文名**：
   - PowerShell 默认 GBK 编码常将非常用字打成乱码或错认（曾把《回声塔》错看成《回声谷》）。
   - 所有 Python 编排脚本统一以 `python -X utf8` + `PYTHONUTF8=1` + `PYTHONIOENCODING=utf-8` 运行，文案核对一律读写 UTF-8 JSON。
3. **避开不稳定或空状态页面**：
   - 依赖脆弱外部聚合 API 易出现空列表的页面不要强行出镜；优先展示永远有货、信息密度高且立刻有用的核心模块。

## 2. 字幕与口播「双轨分离」原则

每句解说词同时维护 `sub`（画面字幕）与 `tts`（配音喂词）两个字段：

| 轨道 | 书写规则 | 示例 |
| :--- | :--- | :--- |
| **`sub`（画面字幕）** | 紧凑短句、阿拉伯数字、规范型号与快捷键符号，一眼扫读 | `目前已经实打实收录了 476 款 AI 游戏，392 款点开浏览器就能直接玩。` / `GLM-5.4` / `⌘K` |
| **`tts`（口播喂词）** | 关键数字、小数版本号与符号转写自然中文读法，拆短句留气口，避免机械连读与吞字 | `打开网页，里面已经实打实收录了四百七十六款 AI 游戏，其中三百九十二款，点开浏览器就能直接玩。` / `GLM 五点四` |

- 场景节奏建议：`lead_pad`（开场 `~2.1s` 留给开屏动效，常规场景 `0.45s`）、句间停顿 `0.22s`、`tail_pad`（常规 `0.65–0.85s`，**片尾至少 `3.0s`** 留给无字幕网址与二维码）。

## 3. 声线选择与升级路径

- **避坑**：`zh-CN-YunyangNeural` 偏新闻播音腔，中英长串罗列机器味最重，不适合产品推广。
- **免费免 Key 首选（`edge-tts`）**：
  - **`zh-CN-XiaoxiaoNeural`**（`rate=+2%`, `pitch=+0Hz`）：温暖自然口语女声，亲和力强；
  - **`zh-CN-YunxiNeural`**（`rate=+3%`, `pitch=-1Hz`）：自然青年科技男声，节奏利落。
- **真人播客级进阶路线**：本机 RTX 4060（8GB VRAM）可部署 **CosyVoice 2 / IndexTTS 2 / GPT-SoVITS v5 Turbo**，或接入云端豆包语音 2.0 / MiniMax Speech-02 声音复刻。

## 4. 广播级人声母带链与 Sidechain 混音

1. **单句人声精修链（去除干涩电子感与齿音）**：
   - 女声暖调配方（`XiaoxiaoNeural`）：
     ```text
     silenceremove=start_periods=1:start_silence=0.05:start_threshold=-48dB,
     areverse,silenceremove=start_periods=1:start_silence=0.06:start_threshold=-48dB,areverse,
     highpass=f=95,
     equalizer=f=240:t=q:w=1.2:g=1.6,
     equalizer=f=3400:t=q:w=1.4:g=1.8,
     equalizer=f=6800:t=q:w=1.8:g=-2.2,
     acompressor=threshold=-19dB:ratio=2.4:attack=10:release=130:makeup=1.5,
     aresample=48000
     ```
   - 男声温暖配方（`YunxiNeural`）：`highpass=f=85`、`185Hz +2.4dB`、`3200Hz +2.0dB`、`7200Hz -1.8dB`、`ratio=2.6`。
2. **多场景转场对齐与 Sidechain 音乐闪避**：
   - 视频转场用 `xfade`（如 `0.35s`），各场景人声通过 `adelay` 按累计净时长精准对齐后 `amix(..., normalize=0, volume=1.18)`。
   - BGM 音量基线 `0.30`，用人声侧链实时压低背景音乐，最终统一标准化到 **`-14 LUFS / True Peak -1.5 dB`**（AAC `256k / 48kHz` + `-movflags +faststart`）：
     ```text
     [1:a]asplit=2[vo_main][vo_sc];
     [2:a]volume=0.30[bgm_lvl];
     [bgm_lvl][vo_sc]sidechaincompress=threshold=0.022:ratio=6.0:attack=22:release=300:makeup=1[bgm_duck];
     [vo_main][bgm_duck]amix=inputs=2:duration=first:normalize=0,
      loudnorm=I=-14:TP=-1.5:LRA=8[aout]
      ```

## 5. Windows Python 3.12 + Edge-TTS 生产环境避坑实录

在 Windows 11 + Python 3.12 环境中跑 `edge-tts`，实测踩过三处高隐蔽阻塞坑，务必按以下方式根治：

1. **禁止逐句反复 `uv run --with edge-tts`**：每句冷启动都会重新解析依赖环境，在 CPU 繁忙时单句即可超时（>45s）。应建立持久化独立虚拟环境（如 `<STUDIO_HUB_ROOT>/.venv_edge`），装齐 `edge-tts` 后直接调用 `.venv_edge/Scripts/edge-tts.exe`。
2. **`import aiohttp` 触发 `platform._syscmd_ver()` 挂起**：`aiohttp/helpers.py` 导入时调用 `platform.system()` → `platform._syscmd_ver()` 拉起 `cmd /c ver` 子进程，高负载下可能永久卡死。
3. **OpenSSL `load_verify_locations(cafile=...)` 挂起**：`edge_tts/network.py` 默认用 `ssl.create_default_context(cafile=certifi.where())`，在部分 Windows OpenSSL 发行版上会超时阻塞（>20s），改由 Python 内存读出 PEM 走 `load_verify_locations(cadata=...)` 实测仅需 **`0.018s`**。

**一劳永逸补丁**：在专属虚拟环境的 `Lib\site-packages\sitecustomize.py` 中注入短路补丁：

```python
import platform, ssl, sys

if sys.platform == "win32":
    platform._syscmd_ver = lambda system="", release="", version="", supported_platforms=("win32", "win16", "dos"): (system, release, version)

_orig_ctx = ssl.create_default_context
def _fast_ctx(purpose=ssl.Purpose.SERVER_AUTH, *, cafile=None, capath=None, cadata=None):
    if cafile is not None and cadata is None and capath is None:
        with open(cafile, "r", encoding="utf-8") as fh:
            cadata = fh.read()
        cafile = None
    return _orig_ctx(purpose, cafile=cafile, capath=capath, cadata=cadata)
ssl.create_default_context = _fast_ctx
```

