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
 * 用法：
 *   node scripts/promo-qa-check.mjs --video <path.mp4> [--min-duration 60] [--min-bitrate 5] [--width 2560] [--height 1440] [--json]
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

function findBinary(explicit, name, fallbacks) {
  if (explicit && fs.existsSync(explicit)) return explicit;
  const probe = spawnSync(name, ['-version'], { stdio: 'ignore' });
  if (probe.status === 0) return name;
  for (const cand of fallbacks) {
    if (cand && fs.existsSync(cand)) return cand;
  }
  return '';
}

function fail(msg, asJson) {
  if (asJson) console.log(JSON.stringify({ ok: false, error: msg }));
  else console.error(`[ERROR] ${msg}`);
  process.exit(1);
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help || !opts.video) {
    const usage = '用法: node scripts/promo-qa-check.mjs --video <成片.mp4> [--min-duration 60] [--min-bitrate 5] [--width 2560] [--height 1440] [--json]';
    if (opts.json && !opts.help) fail(usage, true);
    console.log(usage);
    process.exit(opts.help ? 0 : 1);
  }
  if (!fs.existsSync(opts.video) || !fs.statSync(opts.video).isFile()) {
    fail(`视频文件不存在: ${opts.video}`, opts.json);
  }

  const home = process.env.USERPROFILE || process.env.HOME || '';
  const fallbacks = loadLocalFallbacks(opts.localConfig, home);
  const ffmpeg = findBinary(opts.ffmpeg, 'ffmpeg', fallbacks.ffmpegFallbacks);
  const ffprobe = findBinary(opts.ffprobe, 'ffprobe', fallbacks.ffprobeFallbacks);
  if (!ffmpeg || !ffprobe) {
    fail(`未找到 ffmpeg/ffprobe（ffmpeg=${ffmpeg || '缺失'}, ffprobe=${ffprobe || '缺失'}），可通过 --ffmpeg / --ffprobe 或环境变量指定`, opts.json);
  }

  const rawInfo = execFileSync(
    ffprobe,
    ['-v', 'error', '-show_format', '-show_streams', '-of', 'json', opts.video],
    { encoding: 'utf8' }
  );
  const info = JSON.parse(rawInfo);
  const dur = Number(info?.format?.duration || 0);
  const sizeBytes = fs.statSync(opts.video).size;
  const sizeMb = Number((sizeBytes / (1024 * 1024)).toFixed(2));
  const vstream = (info.streams || []).find(s => s.codec_type === 'video') || {};
  const astream = (info.streams || []).find(s => s.codec_type === 'audio') || null;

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
