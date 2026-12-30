#!/usr/bin/env node
/**
 * 个人 Skills 跨宿主可发现性、投影形态与版本一致性自检脚本（覆盖 24 宿主，零 npm 依赖 ESM）
 *
 * 用法：
 *   node scripts/skills-discover.mjs [--target detected|all|<agent,...>] [--json]
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  AGENT_MATRIX,
  detectInstalledAgents,
  inspectMaterializedSkill,
  resolveCanonicalSkillsDir,
  resolveTargetSkillsRoot,
  resolveTargetSpecs,
} from './lib/agent-matrix.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const NAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const CONTEXT_OVERLOAD_THRESHOLD = 150;

function parseArgs(argv) {
  const opts = { targets: [], homeDir: '', json: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') opts.help = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--home' && argv[i + 1]) opts.homeDir = path.resolve(argv[++i]);
    else if (a.startsWith('--home=')) opts.homeDir = path.resolve(a.slice('--home='.length));
    else if (a === '--target' && argv[i + 1]) opts.targets.push(argv[++i]);
    else if (a.startsWith('--target=')) opts.targets.push(a.slice('--target='.length));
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

function inspectTargetRoot(skills, spec, homeDir, canonicalDir) {
  const targetRoot = spec.tier === 0 ? canonicalDir : resolveTargetSkillsRoot(spec, homeDir);
  const items = [];
  let present = 0;
  let stale = 0;
  let absent = 0;
  let invalid = 0;

  for (const s of skills) {
    const repoMd = path.join(ROOT, 'skills', s.id, 'SKILL.md');
    const canonicalSkillDir = path.join(canonicalDir, s.id);
    const targetSkillDir = path.join(targetRoot, s.id);
    const dstMd = path.join(targetSkillDir, 'SKILL.md');
    const repoHash = sha256Text(repoMd);
    const dstHash = sha256Text(dstMd);
    const mat = inspectMaterializedSkill(canonicalSkillDir, targetSkillDir, spec);

    if (!dstHash) {
      absent += 1;
      items.push({ id: s.id, status: 'absent', projection: mat.kind, frontmatterOk: false, nameMatchesDir: false, path: dstMd });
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
      projection: mat.kind,
      healthyProjection: mat.healthy,
      frontmatterOk: fm.valid,
      nameMatchesDir,
      path: dstMd,
    });
  }

  return {
    target: spec.id,
    displayName: spec.displayName,
    tier: spec.tier,
    root: targetRoot,
    total: skills.length,
    present,
    stale,
    absent,
    invalid,
    ok: absent === 0 && stale === 0 && invalid === 0,
    skills: items,
  };
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log('用法: node scripts/skills-discover.mjs [--target detected|all|<agent,...>] [--json]');
    return;
  }

  const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'skills-catalog.json'), 'utf8'));
  const skills = (catalog.skills || []).filter((s) => s.status === 'active');
  const home = opts.homeDir || os.homedir();
  const canonicalDir = resolveCanonicalSkillsDir(home, catalog.globalLinkTargetDir);

  const resolved = resolveTargetSpecs(opts.targets.length > 0 ? opts.targets : ['detected'], home);
  if (!resolved.ok) {
    const err = `未知目标宿主: ${resolved.unknown.join(', ')}`;
    if (opts.json) console.log(JSON.stringify({ ok: false, error: err }));
    else console.error(`[ERROR] ${err}`);
    process.exit(1);
  }

  const targets = resolved.specs.map((spec) => inspectTargetRoot(skills, spec, home, canonicalDir));
  const detectedAgents = detectInstalledAgents(home).map((s) => s.id);

  let flatAgentsCount = 0;
  if (fs.existsSync(canonicalDir)) {
    flatAgentsCount = fs.readdirSync(canonicalDir, { withFileTypes: true }).filter((e) => e.isDirectory() || e.isSymbolicLink()).length;
  }
  const contextBudgetWarning = flatAgentsCount > CONTEXT_OVERLOAD_THRESHOLD
    ? `${canonicalDir} 存在 ${flatAgentsCount} 个扁平技能（>${CONTEXT_OVERLOAD_THRESHOLD}），超出宿主上下文预算易触发截断，建议运行 maple-skills curate 瘦身`
    : null;

  const ok = targets.every((t) => t.ok);
  const report = {
    ok,
    supportedAgentsCount: AGENT_MATRIX.length,
    detectedAgents,
    targets,
    flatAgentsDir: canonicalDir,
    flatAgentsCount,
    contextBudgetWarning,
  };

  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`\n=== maple-skills 跨宿主可发现性自检（支持 ${AGENT_MATRIX.length} 宿主 · 已探测 ${detectedAgents.length}）===`);
    for (const t of targets) {
      console.log(`\n[${t.ok ? 'OK' : 'FAIL'}] ${t.target} (Tier ${t.tier} · ${t.root}): present=${t.present}/${t.total}, stale=${t.stale}, absent=${t.absent}, invalid=${t.invalid}`);
      for (const s of t.skills) {
        console.log(`  - ${s.id}: ${s.status} [${s.projection}] (frontmatter=${s.frontmatterOk ? 'ok' : 'bad'}, nameMatch=${s.nameMatchesDir})`);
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
