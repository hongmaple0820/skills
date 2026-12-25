#!/usr/bin/env node
/**
 * promo-video-2k 成片自动质检门禁脚本（零 npm 依赖 ESM，Node >= 18）
 * 校验项：
 *   1. 原生 2K 分辨率（默认 2560x1440，可配置）
 *   2. 时长下限（默认 >= 60s，可配置）
 *   3. 视频高码率（默认 >= 5.0 Mbps）
 *   4. 音轨存在性与编码信息
 *   5. 中段零黑屏（ffmpeg blackdetect=d=0.4:pix_th=0.06）
 *   6. 响度健康区间（volumedetect mean_volume ∈ [-25, -10] dB）
 *   7. 片头 t=0.25s 零全白帧检测（ffmpeg signalstats YAVG/YDIF 或像素统计）
 *
 * 离线时间轴静态模式（无需 ffmpeg / 成片，用于无 GPU 确定性 HTML 舞台流水线）：
 *   node scripts/promo-qa-check.mjs --timeline <timeline.json> --json
 *   校验项：timeline-scene-continuity / timeline-dual-track-copy / timeline-vo-bounds / timeline-encoding-params
 *
 * 用法：
 *   node scripts/promo-qa-check.mjs --video <path.mp4> [--min-duration 60] [--min-bitrate 5] [--width 2560] [--height 1440] [--json]
 *   node scripts/promo-qa-check.mjs --timeline <timeline.json> [--json]
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function parseArgs(argv) {
  const opts = {
    video: '',
    timeline: '',
    minDuration: 60,
    minBitrate: 5.0,
    width: 2560,
    height: 1440,
    ffmpeg: process.env.FFMPEG_BIN || '',
    ffprobe: process.env.FFPROBE_BIN || '',
    localConfig: '',
    json: false,
    help: false
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') opts.help = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--video' && argv[i + 1]) opts.video = path.resolve(argv[++i]);
    else if (a.startsWith('--video=')) opts.video = path.resolve(a.slice('--video='.length));
    else if (a === '--timeline' && argv[i + 1]) opts.timeline = path.resolve(argv[++i]);
    else if (a.startsWith('--timeline=')) opts.timeline = path.resolve(a.slice('--timeline='.length));
    else if (a === '--min-duration' && argv[i + 1]) opts.minDuration = Number(argv[++i]);
    else if (a === '--min-bitrate' && argv[i + 1]) opts.minBitrate = Number(argv[++i]);
    else if (a === '--width' && argv[i + 1]) opts.width = Number(argv[++i]);
    else if (a === '--height' && argv[i + 1]) opts.height = Number(argv[++i]);
    else if (a === '--ffmpeg' && argv[i + 1]) opts.ffmpeg = argv[++i];
    else if (a === '--ffprobe' && argv[i + 1]) opts.ffprobe = argv[++i];
    else if (a === '--local-config' && argv[i + 1]) opts.localConfig = path.resolve(argv[++i]);
    else if (a.startsWith('--local-config=')) opts.localConfig = path.resolve(a.slice('--local-config='.length));
  }
  return opts;
}

function loadLocalFallbacks(localConfigPath, home) {
  const defaultLocal = path.join(__dirname, 'promo-qa-check.local.json');
  const cfgPath = localConfigPath || (fs.existsSync(defaultLocal) ? defaultLocal : '');
  if (!cfgPath || !fs.existsSync(cfgPath)) return { ffmpegFallbacks: [], ffprobeFallbacks: [] };
  try {
    const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    const resolveList = (arr) => (Array.isArray(arr) ? arr : [])
      .map(p => String(p || '').trim())
      .filter(Boolean)
      .map(p => (path.isAbsolute(p) ? p : (home ? path.join(home, p) : path.resolve(p))));
    return {
      ffmpegFallbacks: resolveList(parsed.ffmpegFallbacks),
      ffprobeFallbacks: resolveList(parsed.ffprobeFallbacks)
    };
  } catch {
    return { ffmpegFallbacks: [], ffprobeFallbacks: [] };
  }
}

function loadStudioHubFallbacks() {
  const roots = [process.env.STUDIO_HUB_ROOT].filter(Boolean);
  for (const root of roots) {
    const regPath = path.join(root, 'registry.json');
    if (!fs.existsSync(regPath)) continue;
    try {
      const reg = JSON.parse(fs.readFileSync(regPath, 'utf8'));
      const tc = reg.toolchains || {};
      return {
        ffmpegFallbacks: [tc.ffmpeg, tc.ffmpeg_fallback].filter(Boolean),
        ffprobeFallbacks: [tc.ffprobe].filter(Boolean),
      };
    } catch {
      // ignore
    }
  }
  return { ffmpegFallbacks: [], ffprobeFallbacks: [] };
}

function findBinary(explicit, name, fallbacks) {
  if (explicit && fs.existsSync(explicit)) return explicit;
  const probe = spawnSync(name, ['-version'], { stdio: 'ignore', timeout: 2500 });
  if (probe.status === 0) return name;
  for (const cand of fallbacks) {
    if (cand && fs.existsSync(cand)) return cand;
  }
  return '';
}

/** 无 ffprobe 时的零依赖兜底探测：直接解析 ffmpeg -i 标准错误流 */
function probeViaFfmpeg(ffmpeg, videoPath, sizeBytes) {
  const r = spawnSync(ffmpeg, ['-hide_banner', '-i', videoPath], { encoding: 'utf8', timeout: 20000 });
  const text = r.stderr || '';
  let dur = 0;
  const dm = /Duration:\s*(\d{2}):(\d{2}):(\d{2}(?:\.\d+)?)/.exec(text);
  if (dm) dur = Number(dm[1]) * 3600 + Number(dm[2]) * 60 + Number(dm[3]);

  const vLine = text.split(/\r?\n/).find((l) => l.includes('Video:')) || '';
  const rm = /,\s*(\d{2,5})x(\d{2,5})(?:[\s,\[]|$)/.exec(vLine);
  const fpsm = /([0-9.]+)\s*fps/.exec(vLine);
  const vcm = /Video:\s*([a-zA-Z0-9_]+)/.exec(vLine);

  const aLine = text.split(/\r?\n/).find((l) => l.includes('Audio:')) || '';
  const acm = /Audio:\s*([a-zA-Z0-9_]+)/.exec(aLine);

  return {
    dur,
    vstream: {
      width: rm ? Number(rm[1]) : 0,
      height: rm ? Number(rm[2]) : 0,
      r_frame_rate: fpsm ? `${fpsm[1]}/1` : 'unknown',
      codec_name: vcm ? vcm[1] : 'unknown',
      bit_rate: dur > 0 ? Math.round((sizeBytes * 8) / dur) : 0,
    },
    astream: aLine ? { codec_name: acm ? acm[1] : 'audio' } : null,
  };
}

/** 离线时间轴静态校验：不依赖 ffmpeg / 成片，任意机器可跑 */
function auditTimeline(timelinePath) {
  const checks = [];
  const add = (id, name, ok, detail) => checks.push({ id, name, ok, level: 'error', detail });
  let data = null;
  let parseError = '';
  try {
    data = JSON.parse(fs.readFileSync(timelinePath, 'utf8'));
  } catch (err) {
    parseError = err.message;
  }
  if (!data || typeof data !== 'object') {
    add('timeline-scene-continuity', '时间轴场景连续性（覆盖 0 到总时长、无重叠/空洞）', false, `无法解析时间轴 JSON：${parseError || '根节点不是对象'}`);
    add('timeline-dual-track-copy', '双轨文案完整性（sub 画面字幕 / tts 口播文本）', false, '时间轴不可用，无法校验双轨文案');
    add('timeline-vo-bounds', '配音区间位于场景边界内', false, '时间轴不可用，无法校验配音区间');
    add('timeline-encoding-params', '帧率与总时长编码参数合法', false, '时间轴不可用，无法校验编码参数');
    return { ok: false, mode: 'timeline-static', timeline: timelinePath, durationSec: 0, fps: 0, sceneCount: 0, checks };
  }

  const fps = Number(data.fps);
  const total = Number(data.total);
  const scenes = Array.isArray(data.scenes) ? data.scenes : [];
  const fpsOk = Number.isFinite(fps) && fps >= 24 && fps <= 60 && Number.isInteger(Math.round(fps * 1000) / 1000);
  const totalOk = Number.isFinite(total) && total > 0 && Math.round(total * fps) > 0;
  const totalFrames = totalOk && fpsOk ? Math.round(total * fps) : 0;
  add(
    'timeline-encoding-params',
    '帧率与总时长编码参数合法',
    fpsOk && totalOk,
    fpsOk && totalOk
      ? `fps=${fps} · total=${total}s · 总帧数=${totalFrames}`
      : `帧率需在 24–60 且 total 为正数：fps=${data.fps} total=${data.total}`
  );

  const continuityIssues = [];
  const copyIssues = [];
  const voIssues = [];
  if (scenes.length === 0) {
    continuityIssues.push('scenes 为空');
  } else {
    const seen = new Set();
    let prevEnd = null;
    let prevId = '';
    scenes.forEach((sc, i) => {
      const id = String(sc?.id || '').trim();
      const label = id || `#${i}`;
      if (!id) continuityIssues.push(`第 ${i + 1} 场缺少 id`);
      else if (seen.has(id)) continuityIssues.push(`场景 id 重复：${id}`);
      if (id) seen.add(id);
      const start = Number(sc?.start);
      const end = Number(sc?.end);
      if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
        continuityIssues.push(`${label} 起止时间非法（start=${sc?.start} end=${sc?.end}）`);
      } else if (i === 0 && start > 0.05) {
        continuityIssues.push(`首场 ${label} 未从 0 开始（start=${start}）`);
      } else if (prevEnd !== null) {
        if (start < prevEnd - 0.02) continuityIssues.push(`${label} 与上一场 ${prevId} 重叠（${start} < ${prevEnd}）`);
        else if (start > prevEnd + 0.05) continuityIssues.push(`${label} 与上一场 ${prevId} 之间有空档（${prevEnd} → ${start}）`);
      }
      if (Number.isFinite(end)) prevEnd = end;
      prevId = label;
    });
    const last = scenes[scenes.length - 1];
    const lastEnd = Number(last?.end);
    if (Number.isFinite(lastEnd) && Number.isFinite(total) && Math.abs(lastEnd - total) > 0.05) {
      continuityIssues.push(`末场 ${last?.id || '#' + scenes.length} 结束于 ${lastEnd}s，与 total=${total}s 不一致`);
    }
  }
  add(
    'timeline-scene-continuity',
    '时间轴场景连续性（覆盖 0 到总时长、无重叠/空洞）',
    continuityIssues.length === 0,
    continuityIssues.length ? continuityIssues.slice(0, 5).join('；') : `已校验 ${scenes.length} 场：从 0 连续覆盖到 ${total}s，无重叠/空洞`
  );

  scenes.forEach((sc, i) => {
    const label = String(sc?.id || `#${i + 1}`);
    if (!String(sc?.sub || '').trim()) copyIssues.push(`${label} 缺少画面字幕 sub`);
    if (!String(sc?.tts || '').trim()) copyIssues.push(`${label} 缺少口播文本 tts`);
  });
  add(
    'timeline-dual-track-copy',
    '双轨文案完整性（sub 画面字幕 / tts 口播文本）',
    copyIssues.length === 0,
    copyIssues.length ? copyIssues.slice(0, 5).join('；') : `已校验 ${scenes.length} 场：sub 与 tts 双轨文案均非空`
  );

  scenes.forEach((sc, i) => {
    const label = String(sc?.id || `#${i + 1}`);
    const start = Number(sc?.start);
    const end = Number(sc?.end);
    const hasVoStart = sc?.voStart !== undefined && sc?.voStart !== null;
    const hasVoEnd = sc?.voEnd !== undefined && sc?.voEnd !== null;
    if (!hasVoStart && !hasVoEnd) return;
    const voStart = Number(sc?.voStart);
    const voEnd = Number(sc?.voEnd);
    if (!hasVoStart || !hasVoEnd || !Number.isFinite(voStart) || !Number.isFinite(voEnd) || voEnd <= voStart) {
      voIssues.push(`${label} 配音区间非法（voStart=${sc?.voStart} voEnd=${sc?.voEnd}）`);
      return;
    }
    if (Number.isFinite(start) && Number.isFinite(end) && (voStart < start - 0.02 || voEnd > end + 0.02)) {
      voIssues.push(`${label} 配音区间 [${voStart}, ${voEnd}] 超出场景 [${start}, ${end}]`);
    }
  });
  add(
    'timeline-vo-bounds',
    '配音区间位于场景边界内',
    voIssues.length === 0,
    voIssues.length ? voIssues.slice(0, 5).join('；') : '所有已声明配音区间均合法且位于对应场景边界内'
  );

  const ok = checks.every(c => c.ok);
  return {
    ok,
    mode: 'timeline-static',
    timeline: timelinePath,
    durationSec: Number.isFinite(total) ? Number(total.toFixed(3)) : 0,
    fps: Number.isFinite(fps) ? fps : 0,
    sceneCount: scenes.length,
    checks,
  };
}

function fail(msg, asJson) {
  if (asJson) console.log(JSON.stringify({ ok: false, error: msg }));
  else console.error(`[ERROR] ${msg}`);
  process.exit(1);
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help || (!opts.video && !opts.timeline)) {
    const usage = '用法: node scripts/promo-qa-check.mjs --video <成片.mp4> [--min-duration 60] [--min-bitrate 5] [--width 2560] [--height 1440] [--json] | --timeline <timeline.json> [--json]';
    if (opts.json && !opts.help) fail(usage, true);
    console.log(usage);
    process.exit(opts.help ? 0 : 1);
  }

  // 离线时间轴静态模式：不依赖 ffmpeg 与成片，先于二进制探测返回
  if (opts.timeline && !opts.video) {
    const timelineFile = fs.existsSync(opts.timeline) && fs.statSync(opts.timeline).isDirectory()
      ? path.join(opts.timeline, 'timeline.json')
      : opts.timeline;
    if (!fs.existsSync(timelineFile) || !fs.statSync(timelineFile).isFile()) {
      fail(`时间轴文件不存在: ${timelineFile}`, opts.json);
    }
    const report = auditTimeline(timelineFile);
    if (opts.json) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      console.log(`\n=== promo-video-2k 时间轴静态门禁 ===`);
      console.log(`时间轴: ${report.timeline}`);
      console.log(`规格: ${report.sceneCount} 场 · ${report.fps} fps · ${report.durationSec}s`);
      for (const c of report.checks) {
        console.log(`  [${c.ok ? 'OK' : 'FAIL'}] ${c.name}: ${c.detail}`);
      }
      console.log(`\n结论: ${report.ok ? 'ALL PASSED' : 'FAILED'}\n`);
    }
    process.exit(report.ok ? 0 : 1);
  }

  if (!fs.existsSync(opts.video) || !fs.statSync(opts.video).isFile()) {
    fail(`视频文件不存在: ${opts.video}`, opts.json);
  }

  const home = process.env.USERPROFILE || process.env.HOME || '';
  const localFb = loadLocalFallbacks(opts.localConfig, home);
  const hubFb = loadStudioHubFallbacks();
  const ffmpeg = findBinary(opts.ffmpeg, 'ffmpeg', [...localFb.ffmpegFallbacks, ...hubFb.ffmpegFallbacks]);
  const ffprobe = findBinary(opts.ffprobe, 'ffprobe', [...localFb.ffprobeFallbacks, ...hubFb.ffprobeFallbacks]);
  if (!ffmpeg) {
    fail('未找到 ffmpeg，可通过 --ffmpeg、FFMPEG_BIN 或 STUDIO_HUB_ROOT/registry.json 指定', opts.json);
  }

  const sizeBytes = fs.statSync(opts.video).size;
  const sizeMb = Number((sizeBytes / (1024 * 1024)).toFixed(2));
  let dur = 0;
  let vstream = {};
  let astream = null;

  if (ffprobe) {
    try {
      const rawInfo = execFileSync(
        ffprobe,
        ['-v', 'error', '-show_format', '-show_streams', '-of', 'json', opts.video],
        { encoding: 'utf8' }
      );
      const info = JSON.parse(rawInfo);
      dur = Number(info?.format?.duration || 0);
      vstream = (info.streams || []).find(s => s.codec_type === 'video') || {};
      astream = (info.streams || []).find(s => s.codec_type === 'audio') || null;
    } catch {
      const fb = probeViaFfmpeg(ffmpeg, opts.video, sizeBytes);
      dur = fb.dur;
      vstream = fb.vstream;
      astream = fb.astream;
    }
  } else {
    const fb = probeViaFfmpeg(ffmpeg, opts.video, sizeBytes);
    dur = fb.dur;
    vstream = fb.vstream;
    astream = fb.astream;
  }

  const rawBitrate = Number(vstream.bit_rate || 0) || (dur > 0 ? Math.round((sizeBytes * 8) / dur) : 0);
  const bitrateMbps = Number((rawBitrate / 1_000_000).toFixed(2));

  // Black frame detection
  const bd = spawnSync(
    ffmpeg,
    ['-i', opts.video, '-vf', 'blackdetect=d=0.4:pix_th=0.06', '-an', '-f', 'null', '-'],
    { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }
  );
  const blackSegments = [];
  for (const m of (bd.stderr || '').matchAll(/black_start:([0-9.]+)\s+black_end:([0-9.]+)\s+black_duration:([0-9.]+)/g)) {
    blackSegments.push({ start: Number(m[1]), end: Number(m[2]), duration: Number(m[3]) });
  }
  const midBlackouts = blackSegments.filter(b => b.start > 1.0 && b.end < Math.max(1.0, dur - 1.0));

  // Loudness / volume detection
  const vd = spawnSync(
    ffmpeg,
    ['-i', opts.video, '-af', 'volumedetect', '-vn', '-f', 'null', '-'],
    { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }
  );
  const meanMatch = /mean_volume:\s*([-\d.]+)\s*dB/.exec(vd.stderr || '');
  const maxMatch = /max_volume:\s*([-\d.]+)\s*dB/.exec(vd.stderr || '');
  const meanVolDb = meanMatch ? Number(meanMatch[1]) : null;
  const maxVolDb = maxMatch ? Number(maxMatch[1]) : null;

  // Frame-0 (t=0.25s) white screen detection via raw grayscale byte buffer
  const introProbe = spawnSync(
    ffmpeg,
    ['-ss', '0.25', '-i', opts.video, '-frames:v', '1', '-vf', 'scale=160:90,format=gray', '-f', 'rawvideo', '-'],
    { encoding: null, maxBuffer: 2 * 1024 * 1024 }
  );
  let introMean = null;
  let introStd = null;
  let whiteIntro = false;
  if (introProbe.status === 0 && introProbe.stdout && introProbe.stdout.length > 0) {
    const buf = introProbe.stdout;
    let sum = 0;
    for (let i = 0; i < buf.length; i++) sum += buf[i];
    const mean = sum / buf.length;
    let sq = 0;
    for (let i = 0; i < buf.length; i++) sq += (buf[i] - mean) ** 2;
    const std = Math.sqrt(sq / buf.length);
    introMean = Number(mean.toFixed(1));
    introStd = Number(std.toFixed(1));
    whiteIntro = mean > 235 && std < 15;
  }

  const checks = {
    durationOk: dur >= opts.minDuration,
    resolutionOk: vstream.width === opts.width && vstream.height === opts.height,
    bitrateOk: bitrateMbps >= opts.minBitrate,
    noWhiteIntro: !whiteIntro,
    noMidBlackout: midBlackouts.length === 0,
    hasAudio: Boolean(astream),
    audioHealthy: meanVolDb !== null && meanVolDb >= -25.0 && meanVolDb <= -10.0
  };
  const allPassed = Object.values(checks).every(Boolean);

  const report = {
    ok: allPassed,
    video: opts.video,
    durationSec: Number(dur.toFixed(2)),
    sizeMb,
    resolution: `${vstream.width || 0}x${vstream.height || 0}`,
    fps: vstream.r_frame_rate || 'unknown',
    videoCodec: vstream.codec_name || 'unknown',
    videoBitrateMbps: bitrateMbps,
    audioCodec: astream?.codec_name || null,
    meanVolumeDb: meanVolDb,
    maxVolumeDb: maxVolDb,
    introLumaMean: introMean,
    introLumaStd: introStd,
    whiteIntro,
    blackSegments,
    checks
  };

  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`\n=== promo-video-2k 自动质检门禁 ===`);
    console.log(`文件: ${report.video}`);
    console.log(`规格: ${report.resolution} @ ${report.fps} fps · ${report.videoCodec} · ${report.videoBitrateMbps} Mbps · ${report.durationSec}s · ${report.sizeMb} MB`);
    console.log(`音频: ${report.audioCodec || '无'} · 平均 ${report.meanVolumeDb ?? '--'} dB · 峰值 ${report.maxVolumeDb ?? '--'} dB`);
    console.log(`片头: luma mean=${report.introLumaMean ?? '--'}, std=${report.introLumaStd ?? '--'} | 中段黑屏=${midBlackouts.length} 处`);
    for (const [k, v] of Object.entries(checks)) {
      console.log(`  [${v ? 'OK' : 'FAIL'}] ${k}`);
    }
    console.log(`\n结论: ${allPassed ? 'ALL PASSED' : 'FAILED'}\n`);
  }
  process.exit(allPassed ? 0 : 1);
}

main();
