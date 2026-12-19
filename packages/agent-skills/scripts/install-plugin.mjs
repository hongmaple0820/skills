#!/usr/bin/env node
/**
 * 打包并安装 maple-skills 插件到指定宿主目录（零依赖 ESM，Node >= 18）
 *
 * 用法：
 *   node scripts/install-plugin.mjs --target antigravity --target claude
 *   node scripts/install-plugin.mjs --target antigravity --link
 *   node scripts/install-plugin.mjs --check --json
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createStyler, renderBrandFooter, renderStepHeading } from './lib/cli-ux.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function parseArgs(argv) {
  const opts = { targets: [], link: false, check: false, json: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') opts.help = true;
    else if (a === '--link') opts.link = true;
    else if (a === '--check') opts.check = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--target' && argv[i + 1]) opts.targets.push(argv[++i].toLowerCase());
    else if (a.startsWith('--target=')) opts.targets.push(a.slice('--target='.length).toLowerCase());
  }
  if (opts.targets.length === 0) opts.targets = ['antigravity', 'claude'];
  return opts;
}

function removeTargetSafely(targetPath) {
  let lstat = null;
  try { lstat = fs.lstatSync(targetPath); } catch { return; }
  if (lstat.isSymbolicLink()) {
    // Only remove the link/junction entry itself, never recurse into target
    try { fs.rmdirSync(targetPath); } catch { fs.unlinkSync(targetPath); }
    return;
  }
  fs.rmSync(targetPath, { recursive: true, force: true });
}

function copyFilteredDir(srcDir, dstDir, excludeFixtureDir = true) {
  fs.mkdirSync(dstDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    if (entry.name === '.git' || entry.name === '__pycache__' || entry.name === 'node_modules') continue;
    const srcPath = path.join(srcDir, entry.name);
    const dstPath = path.join(dstDir, entry.name);
    const norm = srcPath.replace(/\\/g, '/');
    if (excludeFixtureDir && /\/evals\/fixtures(?:\/|$)/i.test(norm)) continue;
    if (entry.isDirectory()) {
      copyFilteredDir(srcPath, dstPath, excludeFixtureDir);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, dstPath);
    }
  }
}

function buildPluginDist(catalog, dryCheck) {
  const distDir = path.join(ROOT, 'dist', 'maple-skills');
  const skills = (catalog.skills || []).filter(s => s.status === 'active');
  if (!dryCheck) {
    removeTargetSafely(distDir);
    fs.mkdirSync(path.join(distDir, '.claude-plugin'), { recursive: true });
    fs.mkdirSync(path.join(distDir, 'skills'), { recursive: true });
    fs.copyFileSync(path.join(ROOT, 'plugin.json'), path.join(distDir, 'plugin.json'));
    fs.copyFileSync(path.join(ROOT, '.claude-plugin', 'plugin.json'), path.join(distDir, '.claude-plugin', 'plugin.json'));
    if (fs.existsSync(path.join(ROOT, 'LICENSE'))) {
      fs.copyFileSync(path.join(ROOT, 'LICENSE'), path.join(distDir, 'LICENSE'));
    }
    for (const docFile of ['README.md', 'README.zh-CN.md', 'SKILLS_INDEX.md']) {
      if (fs.existsSync(path.join(ROOT, docFile))) {
        fs.copyFileSync(path.join(ROOT, docFile), path.join(distDir, docFile));
      }
    }
    if (fs.existsSync(path.join(ROOT, 'assets'))) {
      copyFilteredDir(path.join(ROOT, 'assets'), path.join(distDir, 'assets'), false);
    }
    for (const s of skills) {
      const srcSkill = path.join(ROOT, 'skills', s.id);
      if (!fs.existsSync(srcSkill)) continue;
      copyFilteredDir(srcSkill, path.join(distDir, 'skills', s.id), true);
    }
  }
  return { distDir, skillIds: skills.map(s => s.id) };
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log('用法: node scripts/install-plugin.mjs [--target antigravity|claude|agents] [--link] [--check] [--json]');
    return;
  }

  const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'skills-catalog.json'), 'utf8'));
  const home = os.homedir();
  const buildInfo = buildPluginDist(catalog, opts.check);
  const actions = [];

  for (const target of opts.targets) {
    if (target === 'antigravity') {
      const dst = path.join(home, '.gemini', 'config', 'plugins', 'maple-skills');
      if (!opts.check) {
        fs.mkdirSync(path.dirname(dst), { recursive: true });
        removeTargetSafely(dst);
        if (opts.link) {
          fs.symlinkSync(buildInfo.distDir, dst, process.platform === 'win32' ? 'junction' : 'dir');
        } else {
          copyFilteredDir(buildInfo.distDir, dst, false);
        }
      }
      actions.push({ target, mode: opts.link ? 'link' : 'copy', status: opts.check ? 'would-install' : 'installed', dst, count: buildInfo.skillIds.length });
    } else if (target === 'claude' || target === 'agents') {
      const baseDir = target === 'claude' ? path.join(home, '.claude', 'skills') : path.join(home, '.agents', 'skills');
      if (!opts.check) fs.mkdirSync(baseDir, { recursive: true });
      for (const id of buildInfo.skillIds) {
        const src = path.join(buildInfo.distDir, 'skills', id);
        const rawSrc = path.join(ROOT, 'skills', id);
        const dst = path.join(baseDir, id);
        if (!opts.check) {
          removeTargetSafely(dst);
          if (opts.link) {
            fs.symlinkSync(rawSrc, dst, process.platform === 'win32' ? 'junction' : 'dir');
          } else {
            copyFilteredDir(src, dst, false);
          }
        }
        actions.push({ target, id, mode: opts.link ? 'link' : 'copy', status: opts.check ? 'would-install' : 'installed', dst });
      }
    } else {
      const msg = `未知目标宿主: ${target}（支持 antigravity / claude / agents）`;
      if (opts.json) console.log(JSON.stringify({ ok: false, error: msg }));
      else console.error(`[ERROR] ${msg}`);
      process.exit(1);
    }
  }

  const out = {
    ok: true,
    checkOnly: opts.check,
    distDir: buildInfo.distDir,
    skills: buildInfo.skillIds,
    actions
  };
  if (opts.json) {
    console.log(JSON.stringify(out, null, 2));
  } else {
    const styler = createStyler();
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    console.log(renderStepHeading(1, 3, '打包 maple-skills 插件与双语文档', styler));
    console.log(`  构建目录: ${buildInfo.distDir} (${buildInfo.skillIds.length} skills)`);
    console.log(renderStepHeading(2, 3, opts.check ? '预演目标宿主目录（未写盘）' : '同步插件到目标宿主目录', styler));
    for (const a of actions) {
      console.log(`  [${a.status.toUpperCase()}] ${a.target}${a.id ? `/${a.id}` : ''} (${a.mode}) -> ${a.dst}`);
    }
    console.log(renderStepHeading(3, 3, '完成与下一步建议', styler));
    console.log('  下一步: npx @hongmaple0820/maple-skills discover --json && npx @hongmaple0820/maple-skills doctor --json');
    process.stdout.write(renderBrandFooter(pkg, { styler }));
  }
}

main();
