#!/usr/bin/env node
/**
 * 将 skills-catalog.json 中启用 linkGlobal 的 Skill 统一联接到 ~/.agents/skills/<name>
 * 保持单一事实来源（Windows 使用 NTFS Junction，POSIX 使用 SymbolicLink）。
 *
 * 用法：
 *   node scripts/link-skills.mjs            # 创建/校验全部全局目录联接
 *   node scripts/link-skills.mjs --check    # 只读核查联接状态，不写盘
 *   node scripts/link-skills.mjs --dry-run  # 仅预览变更计划
 *   node scripts/link-skills.mjs --json     # 输出纯 JSON
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function parseArgs(argv) {
  const opts = { check: false, dryRun: false, json: false, help: false };
  for (const a of argv) {
    if (a === '-h' || a === '--help') opts.help = true;
    else if (a === '--check') opts.check = true;
    else if (a === '--dry-run') opts.dryRun = true;
    else if (a === '--json') opts.json = true;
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

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log('用法: node scripts/link-skills.mjs [--check] [--dry-run] [--json]');
    return;
  }

  const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'skills-catalog.json'), 'utf8'));
  const globalDir = resolveTargetDir(catalog.globalLinkTargetDir);
  const targets = (catalog.skills || []).filter(s => s.status === 'active' && s.linkGlobal);
  const results = [];
  let hasError = false;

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

    if (lstat) {
      const dstReal = safeRealpath(dst);
      const srcReal = safeRealpath(src);
      if (dstReal && srcReal && normPath(dstReal) === normPath(srcReal)) {
        results.push({ id: s.id, status: 'linked', dst, target: src });
      } else {
        hasError = true;
        results.push({
          id: s.id,
          status: 'conflict',
          dst,
          detail: `目标路径已存在但指向不同位置 (${dstReal || 'unknown'} != ${srcReal || src})`
        });
      }
      continue;
    }

    if (opts.check) {
      hasError = true;
      results.push({ id: s.id, status: 'missing', dst, target: src });
      continue;
    }

    if (opts.dryRun) {
      results.push({ id: s.id, status: 'would-link', dst, target: src });
      continue;
    }

    const linkType = process.platform === 'win32' ? 'junction' : 'dir';
    fs.symlinkSync(src, dst, linkType);
    results.push({ id: s.id, status: 'created', dst, target: src, linkType });
  }

  const payload = { ok: !hasError, globalDir, count: results.length, results };
  if (opts.json) {
    console.log(JSON.stringify(payload, null, 2));
  } else {
    console.log(`\n=== 个人 Skills 全局目录联接 ===\n全局目录: ${globalDir}\n`);
    for (const r of results) {
      console.log(`  [${r.status.toUpperCase()}] ${r.id} -> ${r.target || r.detail}`);
    }
    console.log('');
  }
  process.exit(hasError ? 1 : 0);
}

main();
