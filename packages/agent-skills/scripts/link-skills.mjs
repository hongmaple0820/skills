#!/usr/bin/env node
/**
 * 将 skills-catalog.json 中启用 linkGlobal 的 Skill 同步至 Canonical Store (~/.agents/skills/<name>)，
 * 并可选通过 --target / --relink 投影到 24 个 AI Agent 宿主（默认零拷贝能力感知策略）。
 *
 * 用法：
 *   node scripts/link-skills.mjs                         # 同步 Canonical Store (~/.agents/skills)
 *   node scripts/link-skills.mjs --link                  # 以 Junction/Symlink 联接仓库源码到 ~/.agents/skills
 *   node scripts/link-skills.mjs --target detected       # 同步 Canonical Store 并零拷贝投影到全部已探测宿主
 *   node scripts/link-skills.mjs --unlink                # 安全卸载 ~/.agents/skills 中本仓创建的联接/副本
 *   node scripts/link-skills.mjs --check --json          # 只读核查状态
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  normalizePathKey,
  removeEntrySafely,
  resolveCanonicalSkillsDir,
  safeRealpath,
  syncCanonicalSkill,
} from './lib/agent-matrix.mjs';
import { runRelink } from './relink-skills.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function parseArgs(argv) {
  const opts = {
    check: false,
    dryRun: false,
    json: false,
    link: false,
    unlink: false,
    relink: false,
    targets: [],
    mode: 'auto',
    homeDir: '',
    help: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') opts.help = true;
    else if (a === '--check') opts.check = true;
    else if (a === '--dry-run') opts.dryRun = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--link') opts.link = true;
    else if (a === '--unlink') opts.unlink = true;
    else if (a === '--relink') opts.relink = true;
    else if (a === '--mode' && argv[i + 1]) opts.mode = String(argv[++i]).trim().toLowerCase();
    else if (a.startsWith('--mode=')) opts.mode = a.slice('--mode='.length).trim().toLowerCase();
    else if (a === '--home' && argv[i + 1]) opts.homeDir = path.resolve(argv[++i]);
    else if (a.startsWith('--home=')) opts.homeDir = path.resolve(a.slice('--home='.length));
    else if (a === '--target' && argv[i + 1]) opts.targets.push(argv[++i]);
    else if (a.startsWith('--target=')) opts.targets.push(a.slice('--target='.length));
  }
  return opts;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log('用法: node scripts/link-skills.mjs [--link] [--unlink] [--relink] [--target detected|all|<agent>] [--mode auto|link|hardlink|copy] [--check] [--dry-run] [--json]');
    return;
  }

  // 若指定 --relink 或 --target，委托给统一的能力感知零拷贝物化器
  if ((opts.relink || opts.targets.length > 0) && !opts.unlink) {
    const relinkArgv = [];
    for (const t of opts.targets) relinkArgv.push('--target', t);
    if (opts.mode) relinkArgv.push('--mode', opts.mode);
    if (opts.homeDir) relinkArgv.push('--home', opts.homeDir);
    if (opts.check || opts.dryRun) relinkArgv.push('--dry-run');
    if (opts.json) relinkArgv.push('--json');
    const res = runRelink(relinkArgv);
    process.exit(res.ok ? 0 : 1);
  }

  const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'skills-catalog.json'), 'utf8'));
  const homeDir = opts.homeDir || os.homedir();
  const globalDir = resolveCanonicalSkillsDir(homeDir, catalog.globalLinkTargetDir);
  const targets = (catalog.skills || []).filter((s) => s.status === 'active' && (opts.unlink || s.linkGlobal));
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
        if (dstReal && srcReal && normalizePathKey(dstReal) === normalizePathKey(srcReal)) {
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

    // Canonical Store sync (single authoritative copy in ~/.agents/skills)
    const syncRes = syncCanonicalSkill(src, dst, { dryRun: opts.check || opts.dryRun });
    if (opts.check && syncRes.status !== 'up-to-date') {
      hasError = true;
      results.push({ id: s.id, status: lstat ? 'stale' : 'missing', dst, target: src });
      continue;
    }
    results.push({ id: s.id, status: syncRes.status, dst, target: src });
  }

  const payload = { ok: !hasError, mode: opts.link ? 'link' : 'canonical', globalDir, count: results.length, results };
  if (opts.json) {
    console.log(JSON.stringify(payload, null, 2));
  } else {
    console.log(`\n=== 个人 Skills Canonical Store 同步 (${payload.mode}) ===\n全局目录: ${globalDir}\n`);
    for (const r of results) {
      console.log(`  [${r.status.toUpperCase()}] ${r.id} -> ${r.target || r.detail}`);
    }
    console.log('');
  }
  process.exit(hasError ? 1 : 0);
}

main();
