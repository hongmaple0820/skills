#!/usr/bin/env node
/**
 * 将 skills-catalog.json 中启用 linkGlobal 的 Skill 同步到 ~/.agents/skills/<name>
 * 默认采用隔离复制模式（排除 evals/fixtures），可选 --link 使用 Junction/Symlink，或 --unlink 安全清理旧联接。
 *
 * 用法：
 *   node scripts/link-skills.mjs            # 复制同步到 ~/.agents/skills/<name>
 *   node scripts/link-skills.mjs --link     # 可选：创建 Junction / Symlink 联接
 *   node scripts/link-skills.mjs --unlink   # 安全卸载 ~/.agents/skills 中本仓创建的联接/副本（绝不递归删源文件）
 *   node scripts/link-skills.mjs --check    # 只读核查状态，不写盘
 *   node scripts/link-skills.mjs --dry-run  # 仅预览变更计划
 *   node scripts/link-skills.mjs --json     # 输出纯 JSON
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function parseArgs(argv) {
  const opts = { check: false, dryRun: false, json: false, link: false, unlink: false, help: false };
  for (const a of argv) {
    if (a === '-h' || a === '--help') opts.help = true;
    else if (a === '--check') opts.check = true;
    else if (a === '--dry-run') opts.dryRun = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--link') opts.link = true;
    else if (a === '--unlink') opts.unlink = true;
  }
  return opts;
}

function resolveTargetDir(raw) {
  const s = String(raw || '~/.agents/skills').trim();
  if (s.startsWith('~/') || s.startsWith('~\\')) {
    return path.join(os.homedir(), s.slice(2));
  }
  return path.resolve(s);
}

function normPath(p) {
  const resolved = path.resolve(p);
  return process.platform === 'win32' ? resolved.toLowerCase() : resolved;
}

function safeRealpath(p) {
  try { return fs.realpathSync.native(p); } catch {
    try { return fs.realpathSync(p); } catch { return null; }
  }
}

function sha256Text(filePath) {
  try {
    return crypto.createHash('sha256').update(fs.readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n'), 'utf8').digest('hex');
  } catch {
    return null;
  }
}

function removeEntrySafely(targetPath) {
  let lstat = null;
  try { lstat = fs.lstatSync(targetPath); } catch { return 'missing'; }
  if (lstat.isSymbolicLink()) {
    // CRITICAL: never call rmSync({ recursive: true }) on a Junction/symlink
    try { fs.rmdirSync(targetPath); } catch { fs.unlinkSync(targetPath); }
    return 'unlinked';
  }
  fs.rmSync(targetPath, { recursive: true, force: true });
  return 'removed-copy';
}

function copySkillFiltered(srcDir, dstDir) {
  fs.mkdirSync(dstDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    if (entry.name === '.git' || entry.name === '__pycache__' || entry.name === 'node_modules') continue;
    const srcPath = path.join(srcDir, entry.name);
    const dstPath = path.join(dstDir, entry.name);
    if (/\/evals\/fixtures(?:\/|$)/i.test(srcPath.replace(/\\/g, '/'))) continue;
    if (entry.isDirectory()) copySkillFiltered(srcPath, dstPath);
    else if (entry.isFile()) fs.copyFileSync(srcPath, dstPath);
  }
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log('用法: node scripts/link-skills.mjs [--link] [--unlink] [--check] [--dry-run] [--json]');
    return;
  }

  const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'skills-catalog.json'), 'utf8'));
  const globalDir = resolveTargetDir(catalog.globalLinkTargetDir);
  const targets = (catalog.skills || []).filter(s => s.status === 'active' && (opts.unlink || s.linkGlobal));
  const results = [];
  let hasError = false;

  if (opts.unlink) {
    for (const s of targets) {
      const srcMd = path.join(ROOT, 'skills', s.id, 'SKILL.md');
      const dst = path.join(globalDir, s.id);
      if (opts.dryRun || opts.check) {
        let lstat = null;
        try { lstat = fs.lstatSync(dst); } catch {}
        results.push({ id: s.id, status: lstat ? (lstat.isSymbolicLink() ? 'would-unlink' : 'would-remove') : 'absent', dst });
        continue;
      }
      const action = removeEntrySafely(dst);
      if (!fs.existsSync(srcMd)) {
        hasError = true;
        results.push({ id: s.id, status: 'error', detail: `源文件异常丢失: ${srcMd}` });
      } else {
        results.push({ id: s.id, status: action, dst, sourceIntact: true });
      }
    }
    const payload = { ok: !hasError, mode: 'unlink', globalDir, count: results.length, results };
    if (opts.json) console.log(JSON.stringify(payload, null, 2));
    else {
      console.log(`\n=== 个人 Skills 全局目录清理 (--unlink) ===\n全局目录: ${globalDir}\n`);
      for (const r of results) console.log(`  [${r.status.toUpperCase()}] ${r.id} -> ${r.dst}`);
      console.log('');
    }
    process.exit(hasError ? 1 : 0);
  }

  if (!opts.check && !opts.dryRun && !fs.existsSync(globalDir)) {
    fs.mkdirSync(globalDir, { recursive: true });
  }

  for (const s of targets) {
    const src = path.join(ROOT, 'skills', s.id);
    const dst = path.join(globalDir, s.id);
    if (!fs.existsSync(src)) {
      hasError = true;
      results.push({ id: s.id, status: 'error', detail: `源目录不存在: ${src}` });
      continue;
    }

    let lstat = null;
    try { lstat = fs.lstatSync(dst); } catch {}

    if (opts.link) {
      if (lstat) {
        const dstReal = safeRealpath(dst);
        const srcReal = safeRealpath(src);
        if (dstReal && srcReal && normPath(dstReal) === normPath(srcReal)) {
          results.push({ id: s.id, status: 'linked', dst, target: src });
        } else {
          hasError = true;
          results.push({ id: s.id, status: 'conflict', dst, detail: `目标指向冲突 (${dstReal || 'broken'} != ${srcReal || src})` });
        }
        continue;
      }
      if (opts.check) { hasError = true; results.push({ id: s.id, status: 'missing', dst, target: src }); continue; }
      if (opts.dryRun) { results.push({ id: s.id, status: 'would-link', dst, target: src }); continue; }
      const linkType = process.platform === 'win32' ? 'junction' : 'dir';
      fs.symlinkSync(src, dst, linkType);
      results.push({ id: s.id, status: 'created-link', dst, target: src, linkType });
      continue;
    }

    // Default copy mode
    const repoHash = sha256Text(path.join(src, 'SKILL.md'));
    const dstHash = sha256Text(path.join(dst, 'SKILL.md'));
    if (lstat && !lstat.isSymbolicLink() && repoHash && repoHash === dstHash) {
      results.push({ id: s.id, status: 'copied', dst, target: src });
      continue;
    }
    if (opts.check) {
      hasError = true;
      results.push({ id: s.id, status: lstat ? 'stale' : 'missing', dst, target: src });
      continue;
    }
    if (opts.dryRun) {
      results.push({ id: s.id, status: 'would-copy', dst, target: src });
      continue;
    }
    removeEntrySafely(dst);
    copySkillFiltered(src, dst);
    results.push({ id: s.id, status: 'copied', dst, target: src });
  }

  const payload = { ok: !hasError, mode: opts.link ? 'link' : 'copy', globalDir, count: results.length, results };
  if (opts.json) {
    console.log(JSON.stringify(payload, null, 2));
  } else {
    console.log(`\n=== 个人 Skills 全局目录同步 (${payload.mode}) ===\n全局目录: ${globalDir}\n`);
    for (const r of results) {
      console.log(`  [${r.status.toUpperCase()}] ${r.id} -> ${r.target || r.detail}`);
    }
    console.log('');
  }
  process.exit(hasError ? 1 : 0);
}

main();
