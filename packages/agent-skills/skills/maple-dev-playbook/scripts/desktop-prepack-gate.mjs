#!/usr/bin/env node
/**
 * maple-dev-playbook 桌面端打包前四道硬门禁检查脚本模板 v1.0（零 npm 依赖 ESM，Node >= 18）
 *
 * 适用于 Tauri v2 / Electron / NSIS / MSI 打包前的 `prepare-desktop-bundle` 阻塞校验：
 *   1. seed-db-hygiene      — 种子库清洗校验（SQLite 魔数头、零 -wal/-shm/-journal 残留、禁开发机脏库名、可选表行数断言）
 *   2. symlink-zero-residue — 符号链接零残留校验（lstatSync 递归扫描，防 NSIS/Tauri 跳过 symlink 丢原生依赖）
 *   3. bundled-runtime-smoke— 内置便携运行时真烟测（statSync + PE MZ 头 + 实际执行 -v/-version + sharp 缩放真烟测，拒绝裸命令假阳性）
 *   4. ntfs-colon-and-bloat — NTFS 冒号/0 字节 JS 分片扫描 + 敏感/冗余黑名单（.git/.env/local-settings.json/docs/tests）+ 可选体积上限
 *
 * 用法：
 *   node scripts/desktop-prepack-gate.mjs --bundle <bundled-server目录> [选项]
 *   node scripts/desktop-prepack-gate.mjs --negative-test [--json]
 *
 * 常用选项：
 *   --bundle <dir>          待打包的桌面服务端/资源根目录（必填，除非 --negative-test）
 *   --seed-db <path>        显式指定种子库路径（相对 --bundle 或绝对路径；可重复传参）
 *   --require-seed-db       强制要求至少检出一个合法 SQLite 种子库
 *   --node-bin <path>       内置便携 node 路径（默认自动探测 runtime/node.exe 或 runtime/node）
 *   --ffmpeg-bin <path>     内置便携 ffmpeg 路径（默认自动探测 runtime/ffmpeg.exe 或 runtime/ffmpeg）
 *   --require-node          强制要求内置 node 存在并通过 -v 烟测
 *   --require-ffmpeg        强制要求内置 ffmpeg 存在并通过 -version 烟测
 *   --require-sharp         强制要求内置 node_modules/sharp 通过 1x1 PNG 真实缩放烟测
 *   --max-bundle-mib <num>  可选打包目录最大总体积上限（MiB）
 *   --json                  以纯 JSON 输出审计结果
 *   --negative-test         运行正/负向双轨自测（验证 4 类坏样本全拦 + 干净样本零误报）
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const SQLITE_MAGIC = Buffer.from('SQLite format 3\0', 'ascii');
const DEV_DIRTY_DB_NAMES = new Set(['custom.db', 'dev.db', 'local.db', 'debug.db']);
const TURBOPACK_COLON_CHUNK_RE = /\[externals\]_node:[a-z0-9_/-]+/i;
const SEED_DB_EXT_RE = /\.(?:db|sqlite|sqlite3)$/i;
const BLACKLIST_DIR_NAMES = new Set(['.git', 'docs', 'tests', '__tests__', '.vitest', 'coverage', '.tmp', '.tmp-shots']);
const BLACKLIST_FILE_RES = [
  /^\.env(?:\.(?!example$|sample$|template$).+)?$/i,
  /^local-settings\.json$/i,
  /^daemon\.lock$/i,
  /^_tmp_/i,
  /^_verify_/i,
  /^_probe_/i,
  /^_diag/i,
  /\.bak-/i
];

export function parseArgs(argv) {
  const opts = {
    bundle: '',
    seedDbs: [],
    requireSeedDb: false,
    nodeBin: '',
    ffmpegBin: '',
    requireNode: false,
    requireFfmpeg: false,
    requireSharp: false,
    maxBundleMib: 0,
    json: false,
    negativeTest: false,
    help: false
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') opts.help = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--negative-test') opts.negativeTest = true;
    else if (a === '--require-seed-db') opts.requireSeedDb = true;
    else if (a === '--require-node') opts.requireNode = true;
    else if (a === '--require-ffmpeg') opts.requireFfmpeg = true;
    else if (a === '--require-sharp') opts.requireSharp = true;
    else if (a === '--bundle' && argv[i + 1]) opts.bundle = path.resolve(argv[++i]);
    else if (a.startsWith('--bundle=')) opts.bundle = path.resolve(a.slice('--bundle='.length));
    else if (a === '--seed-db' && argv[i + 1]) opts.seedDbs.push(argv[++i]);
    else if (a.startsWith('--seed-db=')) opts.seedDbs.push(a.slice('--seed-db='.length));
    else if (a === '--node-bin' && argv[i + 1]) opts.nodeBin = argv[++i];
    else if (a.startsWith('--node-bin=')) opts.nodeBin = a.slice('--node-bin='.length);
    else if (a === '--ffmpeg-bin' && argv[i + 1]) opts.ffmpegBin = argv[++i];
    else if (a.startsWith('--ffmpeg-bin=')) opts.ffmpegBin = a.slice('--ffmpeg-bin='.length);
    else if (a === '--max-bundle-mib' && argv[i + 1]) opts.maxBundleMib = Number(argv[++i]) || 0;
    else if (a.startsWith('--max-bundle-mib=')) opts.maxBundleMib = Number(a.slice('--max-bundle-mib='.length)) || 0;
  }
  return opts;
}

function readHeaderBytes(filePath, length) {
  let fd = -1;
  try {
    fd = fs.openSync(filePath, 'r');
    const buf = Buffer.alloc(length);
    const bytesRead = fs.readSync(fd, buf, 0, length, 0);
    return buf.subarray(0, bytesRead);
  } catch {
    return Buffer.alloc(0);
  } finally {
    if (fd >= 0) {
      try { fs.closeSync(fd); } catch {}
    }
  }
}

function resolveInsideOrAbs(bundleDir, maybeRel) {
  if (!maybeRel) return '';
  return path.isAbsolute(maybeRel) ? maybeRel : path.resolve(bundleDir, maybeRel);
}

function walkBundleTree(bundleDir) {
  const files = [];
  const symlinks = [];
  const blacklisted = [];
  const seedDbCandidates = [];
  let totalBytes = 0;

  const walk = (dir, relPrefix, depth) => {
    if (depth > 12) return;
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      const rel = relPrefix ? `${relPrefix}/${entry.name}` : entry.name;
      let st;
      try {
        st = fs.lstatSync(full);
      } catch {
        continue;
      }

      if (st.isSymbolicLink()) {
        symlinks.push(rel);
        continue;
      }

      if (st.isDirectory()) {
        if (BLACKLIST_DIR_NAMES.has(entry.name) && !relPrefix.includes('node_modules')) {
          blacklisted.push(`${rel}/ (blacklisted-dir)`);
        }
        walk(full, rel, depth + 1);
        continue;
      }

      if (st.isFile()) {
        totalBytes += st.size;
        files.push({ rel, full, name: entry.name, size: st.size });
        if (!relPrefix.includes('node_modules') && BLACKLIST_FILE_RES.some(re => re.test(entry.name))) {
          blacklisted.push(`${rel} (blacklisted-file)`);
        }
        if (!relPrefix.includes('node_modules') && SEED_DB_EXT_RE.test(entry.name)) {
          seedDbCandidates.push({ rel, full, name: entry.name, size: st.size });
        }
      }
    }
  };

  walk(bundleDir, '', 0);
  return { files, symlinks, blacklisted, seedDbCandidates, totalBytes };
}

function checkSeedDbHygiene(bundleDir, tree, opts) {
  const explicit = (opts.seedDbs || []).map(p => {
    const full = resolveInsideOrAbs(bundleDir, p);
    return {
      rel: path.relative(bundleDir, full).replace(/\\/g, '/'),
      full,
      name: path.basename(full)
    };
  });
  const targets = explicit.length > 0 ? explicit : tree.seedDbCandidates;

  if (targets.length === 0) {
    if (opts.requireSeedDb) {
      return {
        id: 'seed-db-hygiene',
        name: '门禁 1：种子库清洗与零 WAL 残留校验',
        ok: false,
        level: 'error',
        detail: '已开启 --require-seed-db，但打包目录内未找到任何 SQLite 种子库'
      };
    }
    return {
      id: 'seed-db-hygiene',
      name: '门禁 1：种子库清洗与零 WAL 残留校验',
      ok: true,
      level: 'info',
      detail: '未检出内置 SQLite 种子库（跳过；如需强校验请传 --require-seed-db）'
    };
  }

  const issues = [];
  for (const item of targets) {
    if (!fs.existsSync(item.full) || !fs.statSync(item.full).isFile()) {
      issues.push(`${item.rel}: 文件不存在`);
      continue;
    }
    const sz = fs.statSync(item.full).size;
    if (sz < 100) {
      issues.push(`${item.rel}: 文件体积异常 (${sz} bytes)`);
    } else {
      const hdr = readHeaderBytes(item.full, 16);
      if (!hdr.equals(SQLITE_MAGIC)) {
        issues.push(`${item.rel}: 非合法 SQLite 3 文件头`);
      }
    }
    if (DEV_DIRTY_DB_NAMES.has(item.name.toLowerCase())) {
      issues.push(`${item.rel}: 疑似开发机脏库文件名（应使用清洗后的独立种子库）`);
    }
    for (const suffix of ['-wal', '-shm', '-journal']) {
      if (fs.existsSync(`${item.full}${suffix}`)) {
        issues.push(`${item.rel}${suffix}: 发现未 checkpoint 伴生日志（打包前须执行 PRAGMA wal_checkpoint(TRUNCATE) + VACUUM）`);
      }
    }
  }

  return {
    id: 'seed-db-hygiene',
    name: '门禁 1：种子库清洗与零 WAL 残留校验',
    ok: issues.length === 0,
    level: 'error',
    detail: issues.length
      ? issues.slice(0, 6).join('；')
      : `已校验 ${targets.length} 个种子库（SQLite 头合法、零 WAL/SHM 残留、无开发脏库名）`
  };
}

function checkSymlinkZeroResidue(tree) {
  return {
    id: 'symlink-zero-residue',
    name: '门禁 2：符号链接解引用与零残留校验',
    ok: tree.symlinks.length === 0,
    level: 'error',
    detail: tree.symlinks.length
      ? `发现 ${tree.symlinks.length} 处未解引用符号链接：${tree.symlinks.slice(0, 6).join(', ')}`
      : `已遍历 ${tree.files.length} 个文件，0 处符号链接残留`
  };
}

function probeBinaryStrict(binPath, args, expectedRe, label) {
  if (!fs.existsSync(binPath)) {
    return { ok: false, reason: `${label} 缺失 (${binPath})` };
  }
  let st;
  try {
    st = fs.statSync(binPath);
  } catch {
    return { ok: false, reason: `${label} stat 失败 (${binPath})` };
  }
  if (!st.isFile() || st.size === 0) {
    return { ok: false, reason: `${label} 非有效文件或 0 字节` };
  }
  if (/\.exe$/i.test(binPath)) {
    const mz = readHeaderBytes(binPath, 2);
    if (mz.length < 2 || mz[0] !== 0x4d || mz[1] !== 0x5a) {
      return { ok: false, reason: `${label} 缺少合法 Windows PE MZ 头` };
    }
  }
  try {
    const out = execFileSync(binPath, args, {
      encoding: 'utf8',
      timeout: 10000,
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true
    }).trim();
    if (expectedRe && !expectedRe.test(out)) {
      return { ok: false, reason: `${label} 输出不符合预期 (${out.slice(0, 60)})` };
    }
    return { ok: true, output: out.split(/\r?\n/)[0] };
  } catch (err) {
    const msg = (err?.stderr?.toString?.() || err?.message || String(err)).trim().split(/\r?\n/)[0];
    return { ok: false, reason: `${label} 执行失败：${msg.slice(0, 100)}` };
  }
}

function probeBundledSharp(bundleDir, nodeRunner) {
  const sharpDir = path.join(bundleDir, 'node_modules', 'sharp');
  if (!fs.existsSync(sharpDir)) {
    return { present: false, ok: false, reason: '未检出 node_modules/sharp' };
  }
  const probeCode = [
    'import { createRequire } from "node:module";',
    'const req = createRequire(process.argv[1]);',
    'const sharp = req("./node_modules/sharp");',
    'const buf = await sharp({ create: { width: 2, height: 2, channels: 4, background: { r: 16, g: 32, b: 64, alpha: 1 } } }).png().resize(1, 1).toBuffer();',
    'if (!buf || buf.length < 10) process.exit(2);',
    'console.log("SHARP_SMOKE_OK:1");'
  ].join(' ');
  try {
    const anchor = path.join(bundleDir, 'package.json');
    const out = execFileSync(nodeRunner, ['--input-type=module', '-e', probeCode, anchor], {
      cwd: bundleDir,
      encoding: 'utf8',
      timeout: 15000,
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true
    }).trim();
    const ok = out.includes('SHARP_SMOKE_OK:1');
    return { present: true, ok, reason: ok ? 'SHARP_SMOKE_OK:1' : `sharp 烟测未输出成功标记 (${out.slice(0, 80)})` };
  } catch (err) {
    const msg = (err?.stderr?.toString?.() || err?.message || String(err)).trim().split(/\r?\n/)[0];
    return { present: true, ok: false, reason: `sharp 原生缩放烟测失败：${msg.slice(0, 100)}` };
  }
}

function findFirstExisting(bundleDir, relCandidates) {
  for (const rel of relCandidates) {
    const full = path.join(bundleDir, rel);
    if (fs.existsSync(full)) return full;
  }
  return '';
}

function checkBundledRuntimeSmoke(bundleDir, opts) {
  const nodePath = opts.nodeBin
    ? resolveInsideOrAbs(bundleDir, opts.nodeBin)
    : findFirstExisting(bundleDir, ['runtime/node.exe', 'runtime/node', 'bin/node.exe', 'bin/node']);
  const ffmpegPath = opts.ffmpegBin
    ? resolveInsideOrAbs(bundleDir, opts.ffmpegBin)
    : findFirstExisting(bundleDir, ['runtime/ffmpeg.exe', 'runtime/ffmpeg', 'bin/ffmpeg.exe', 'bin/ffmpeg']);
  const hasSharpDir = fs.existsSync(path.join(bundleDir, 'node_modules', 'sharp'));

  const failures = [];
  const passed = [];
  let nodeRunner = process.execPath;

  if (nodePath || opts.requireNode) {
    const res = probeBinaryStrict(nodePath || path.join(bundleDir, 'runtime', 'node.exe'), ['-v'], /^v\d+\.\d+\.\d+/, '内置 node');
    if (res.ok) {
      passed.push(`node=${res.output}`);
      nodeRunner = nodePath;
    } else {
      failures.push(res.reason);
    }
  }

  if (ffmpegPath || opts.requireFfmpeg) {
    const res = probeBinaryStrict(ffmpegPath || path.join(bundleDir, 'runtime', 'ffmpeg.exe'), ['-version'], /ffmpeg version/i, '内置 ffmpeg');
    if (res.ok) passed.push(`ffmpeg=OK`);
    else failures.push(res.reason);
  }

  if (hasSharpDir || opts.requireSharp) {
    const res = probeBundledSharp(bundleDir, nodeRunner);
    if (res.ok) passed.push('sharp=SHARP_SMOKE_OK:1');
    else failures.push(res.reason);
  }

  if (passed.length === 0 && failures.length === 0) {
    return {
      id: 'bundled-runtime-smoke',
      name: '门禁 3：内置便携运行时真烟测（node / ffmpeg / sharp）',
      ok: true,
      level: 'info',
      detail: '未检出内置 runtime/node、ffmpeg 或 sharp（跳过；如需强校验请传 --require-node / --require-ffmpeg / --require-sharp）'
    };
  }

  return {
    id: 'bundled-runtime-smoke',
    name: '门禁 3：内置便携运行时真烟测（node / ffmpeg / sharp）',
    ok: failures.length === 0,
    level: 'error',
    detail: failures.length
      ? failures.join('；')
      : `真实执行烟测通过：${passed.join(' · ')}`
  };
}

function checkNtfsColonAndBloat(tree, opts) {
  const issues = [...tree.blacklisted];
  for (const f of tree.files) {
    if (f.name.includes(':')) {
      issues.push(`${f.rel} (ntfs-colon-filename)`);
      continue;
    }
    if (/\.(?:m?js|cjs)$/i.test(f.name) && !f.rel.includes('node_modules/')) {
      if (f.size === 0) {
        issues.push(`${f.rel} (0-byte-js-chunk)`);
      } else if (f.size <= 512 * 1024 && /(?:chunks|server|runtime)/i.test(f.rel)) {
        try {
          const txt = fs.readFileSync(f.full, 'utf8');
          if (TURBOPACK_COLON_CHUNK_RE.test(txt)) {
            issues.push(`${f.rel} (turbopack-node-colon-ref)`);
          }
        } catch {}
      }
    }
  }

  const totalMib = tree.totalBytes / (1024 * 1024);
  if (opts.maxBundleMib > 0 && totalMib > opts.maxBundleMib) {
    issues.push(`打包目录总体积 ${totalMib.toFixed(1)} MiB 超出上限 ${opts.maxBundleMib} MiB`);
  }

  return {
    id: 'ntfs-colon-and-bloat',
    name: '门禁 4：NTFS 冒号/0 字节分片与黑名单防泄漏扫描',
    ok: issues.length === 0,
    level: 'error',
    detail: issues.length
      ? `拦截 ${issues.length} 项高危问题：${issues.slice(0, 6).join(', ')}`
      : `已扫描 ${tree.files.length} 个文件（${totalMib.toFixed(2)} MiB），0 处冒号/0 字节分片、0 处敏感黑名单残留`
  };
}

export function runDesktopPrepackGate(bundleDir, opts = {}) {
  const tree = walkBundleTree(bundleDir);
  const checks = [
    checkSeedDbHygiene(bundleDir, tree, opts),
    checkSymlinkZeroResidue(tree),
    checkBundledRuntimeSmoke(bundleDir, opts),
    checkNtfsColonAndBloat(tree, opts)
  ];
  const errors = checks.filter(c => !c.ok && c.level === 'error').length;
  const warnings = checks.filter(c => !c.ok && c.level === 'warn').length;
  return {
    bundleDir,
    fileCount: tree.files.length,
    totalMiB: Number((tree.totalBytes / (1024 * 1024)).toFixed(2)),
    ok: errors === 0,
    errors,
    warnings,
    checks
  };
}

function buildMinimalValidSqliteHeaderBuffer() {
  const buf = Buffer.alloc(100, 0);
  SQLITE_MAGIC.copy(buf, 0);
  return buf;
}

export function runNegativeAndPositiveSelfTest() {
  const badBox = fs.mkdtempSync(path.join(os.tmpdir(), 'desktop-prepack-bad-'));
  const goodBox = fs.mkdtempSync(path.join(os.tmpdir(), 'desktop-prepack-good-'));
  try {
    // 1. Bad sandbox: inject all 4 failure classes
    const badSeedDir = path.join(badBox, 'seed');
    fs.mkdirSync(badSeedDir, { recursive: true });
    fs.writeFileSync(path.join(badSeedDir, 'custom.db'), buildMinimalValidSqliteHeaderBuffer());
    fs.writeFileSync(path.join(badSeedDir, 'custom.db-wal'), 'dirty-wal', 'utf8');

    const realTarget = path.join(badBox, '_target_dir');
    fs.mkdirSync(realTarget, { recursive: true });
    const badNm = path.join(badBox, 'node_modules');
    fs.mkdirSync(badNm, { recursive: true });
    fs.symlinkSync(realTarget, path.join(badNm, 'sharp-link'), process.platform === 'win32' ? 'junction' : 'dir');

    const badRuntime = path.join(badBox, 'runtime');
    fs.mkdirSync(badRuntime, { recursive: true });
    fs.writeFileSync(path.join(badRuntime, 'node.exe'), 'NOT_A_REAL_PE_BINARY', 'utf8');
    fs.mkdirSync(path.join(badNm, 'sharp'), { recursive: true });
    fs.writeFileSync(path.join(badNm, 'sharp', 'index.js'), 'throw new Error("missing libvips-42.dll");\n', 'utf8');

    const badChunks = path.join(badBox, '.next', 'server', 'chunks');
    fs.mkdirSync(badChunks, { recursive: true });
    fs.writeFileSync(path.join(badChunks, 'zero-byte.js'), '', 'utf8');
    fs.writeFileSync(path.join(badChunks, 'webpack-runtime.js'), 'require("./[externals]_node:child_process_99.js");\n', 'utf8');
    fs.writeFileSync(path.join(badBox, '.env'), 'API_KEY=demo\n', 'utf8');
    fs.writeFileSync(path.join(badBox, 'local-settings.json'), '{}\n', 'utf8');

    const badReport = runDesktopPrepackGate(badBox, { requireSeedDb: true, requireNode: true, requireSharp: true });
    const mustFail = ['seed-db-hygiene', 'symlink-zero-residue', 'bundled-runtime-smoke', 'ntfs-colon-and-bloat'];
    const missed = mustFail.filter(id => {
      const c = badReport.checks.find(x => x.id === id);
      return !c || c.ok !== false;
    });

    // 2. Good sandbox: verify zero false positives
    const goodSeedDir = path.join(goodBox, 'seed');
    fs.mkdirSync(goodSeedDir, { recursive: true });
    fs.writeFileSync(path.join(goodSeedDir, 'studio-seed.db'), buildMinimalValidSqliteHeaderBuffer());
    const goodChunks = path.join(goodBox, '.next', 'server', 'chunks');
    fs.mkdirSync(goodChunks, { recursive: true });
    fs.writeFileSync(path.join(goodChunks, 'app-route.js'), 'export const ok = true;\n', 'utf8');
    fs.writeFileSync(path.join(goodBox, '.env.example'), 'PORT=3000\n', 'utf8');
    const goodReport = runDesktopPrepackGate(goodBox, {
      requireSeedDb: true,
      nodeBin: process.execPath,
      requireNode: true
    });

    return {
      ok: !badReport.ok && missed.length === 0 && goodReport.ok,
      expectedFailures: mustFail,
      caughtFailures: badReport.checks.filter(c => !c.ok).map(c => c.id),
      missed,
      positivePassed: goodReport.ok,
      positiveErrors: goodReport.checks.filter(c => !c.ok).map(c => `${c.id}: ${c.detail}`)
    };
  } finally {
    fs.rmSync(badBox, { recursive: true, force: true });
    fs.rmSync(goodBox, { recursive: true, force: true });
  }
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log([
      '用法:',
      '  node scripts/desktop-prepack-gate.mjs --bundle <bundled-server目录> [--require-seed-db] [--require-node] [--require-ffmpeg] [--require-sharp] [--max-bundle-mib 320] [--json]',
      '  node scripts/desktop-prepack-gate.mjs --negative-test [--json]'
    ].join('\n'));
    return;
  }

  if (opts.negativeTest) {
    const res = runNegativeAndPositiveSelfTest();
    if (opts.json) {
      console.log(JSON.stringify(res, null, 2));
    } else {
      console.log('\n=== desktop-prepack-gate 正/负向双轨自测 ===');
      console.log(`预期拦截 (${res.expectedFailures.length}): ${res.expectedFailures.join(', ')}`);
      console.log(`实际拦截 (${res.caughtFailures.length}): ${res.caughtFailures.join(', ')}`);
      console.log(`干净样本零误报: ${res.positivePassed ? 'PASS' : `FAIL (${res.positiveErrors.join('；')})`}`);
      console.log(`结论: ${res.ok ? 'PASS（4 道打包前硬门禁精准阻断且零误报）' : `FAIL（漏检: ${res.missed.join(', ')}）`}\n`);
    }
    process.exit(res.ok ? 0 : 1);
  }

  if (!opts.bundle || !fs.existsSync(opts.bundle) || !fs.statSync(opts.bundle).isDirectory()) {
    const msg = opts.bundle ? `打包目录不存在: ${opts.bundle}` : '请通过 --bundle <目录> 指定桌面打包目录，或使用 --negative-test 运行自测';
    if (opts.json) console.log(JSON.stringify({ ok: false, error: msg }));
    else console.error(`[ERROR] ${msg}`);
    process.exit(1);
  }

  const report = runDesktopPrepackGate(opts.bundle, opts);
  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`\n=== 桌面端打包前四道硬门禁检查 v1.0 ===\n目标目录: ${report.bundleDir}（${report.fileCount} 文件 · ${report.totalMiB} MiB）\n`);
    for (const c of report.checks) {
      const mark = c.ok ? '[OK]' : (c.level === 'error' ? '[FAIL]' : '[WARN]');
      console.log(`${mark} ${c.name}: ${c.detail}`);
    }
    console.log(`\n汇总: 错误 ${report.errors} · 告警 ${report.warnings} · 结论 ${report.ok ? 'PASS' : 'BLOCKED'}\n`);
  }
  process.exit(report.ok ? 0 : 1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main();
}
