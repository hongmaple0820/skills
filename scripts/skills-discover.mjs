#!/usr/bin/env node
/**
 * 个人 Skills 跨宿主可发现性与版本一致性自检脚本（零依赖 ESM，Node >= 18）
 *
 * 用法：
 *   node scripts/skills-discover.mjs
 *   node scripts/skills-discover.mjs --json
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const NAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const CONTEXT_OVERLOAD_THRESHOLD = 150;

function parseArgs(argv) {
  const opts = { json: false, help: false };
  for (const a of argv) {
    if (a === '-h' || a === '--help') opts.help = true;
    else if (a === '--json') opts.json = true;
  }
  return opts;
}

function sha256Text(filePath) {
  try {
    const text = fs.readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n');
    return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
  } catch {
    return null;
  }
}

function parseFrontmatterName(filePath) {
  try {
    const raw = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '');
    const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (!m) return { valid: false, name: '' };
    const nameMatch = m[1].match(/^name:\s*(.+?)\s*$/m);
    const descMatch = m[1].match(/^description:\s*(.+?)\s*$/m);
    const name = nameMatch ? nameMatch[1].replace(/^["']|["']$/g, '').trim() : '';
    const desc = descMatch ? descMatch[1].replace(/^["']|["']$/g, '').trim() : '';
    return { valid: Boolean(name && desc && NAME_RE.test(name)), name };
  } catch {
    return { valid: false, name: '' };
  }
}

function inspectTargetRoot(skills, targetName, targetRoot) {
  const items = [];
  let present = 0;
  let stale = 0;
  let absent = 0;
  let invalid = 0;

  for (const s of skills) {
    const repoMd = path.join(ROOT, 'skills', s.id, 'SKILL.md');
    const dstMd = path.join(targetRoot, s.id, 'SKILL.md');
    const repoHash = sha256Text(repoMd);
    const dstHash = sha256Text(dstMd);

    if (!dstHash) {
      absent += 1;
      items.push({ id: s.id, status: 'absent', frontmatterOk: false, nameMatchesDir: false, path: dstMd });
      continue;
    }

    const fm = parseFrontmatterName(dstMd);
    const nameMatchesDir = fm.name === s.id;
    const isFresh = repoHash === dstHash;
    if (!fm.valid || !nameMatchesDir) invalid += 1;
    if (isFresh) present += 1;
    else stale += 1;

    items.push({
      id: s.id,
      status: isFresh ? 'present' : 'stale',
      frontmatterOk: fm.valid,
      nameMatchesDir,
      path: dstMd
    });
  }

  return {
    target: targetName,
    root: targetRoot,
    total: skills.length,
    present,
    stale,
    absent,
    invalid,
    ok: absent === 0 && stale === 0 && invalid === 0,
    skills: items
  };
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log('用法: node scripts/skills-discover.mjs [--json]');
    return;
  }

  const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'skills-catalog.json'), 'utf8'));
  const skills = (catalog.skills || []).filter(s => s.status === 'active');
  const home = os.homedir();

  const targets = [
    inspectTargetRoot(skills, 'antigravity', path.join(home, '.gemini', 'config', 'plugins', 'maple-skills', 'skills')),
    inspectTargetRoot(skills, 'claude', path.join(home, '.claude', 'skills'))
  ];

  const agentsDir = path.join(home, '.agents', 'skills');
  let flatAgentsCount = 0;
  if (fs.existsSync(agentsDir)) {
    flatAgentsCount = fs.readdirSync(agentsDir, { withFileTypes: true }).filter(e => e.isDirectory() || e.isSymbolicLink()).length;
  }
  const contextBudgetWarning = flatAgentsCount > CONTEXT_OVERLOAD_THRESHOLD
    ? `${agentsDir} 存在 ${flatAgentsCount} 个扁平技能（>${CONTEXT_OVERLOAD_THRESHOLD}），超出宿主上下文预算易触发截断，建议仅保留插件化精选集`
    : null;

  const ok = targets.every(t => t.ok);
  const report = {
    ok,
    targets,
    flatAgentsDir: agentsDir,
    flatAgentsCount,
    contextBudgetWarning
  };

  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log('\n=== maple-skills 跨宿主可发现性自检 ===');
    for (const t of targets) {
      console.log(`\n[${t.ok ? 'OK' : 'FAIL'}] ${t.target} (${t.root}): present=${t.present}/${t.total}, stale=${t.stale}, absent=${t.absent}, invalid=${t.invalid}`);
      for (const s of t.skills) {
        console.log(`  - ${s.id}: ${s.status} (frontmatter=${s.frontmatterOk ? 'ok' : 'bad'}, nameMatch=${s.nameMatchesDir})`);
      }
    }
    if (contextBudgetWarning) {
      console.log(`\n[WARN] ${contextBudgetWarning}`);
    }
    console.log('');
  }
  process.exit(ok ? 0 : 1);
}

main();
