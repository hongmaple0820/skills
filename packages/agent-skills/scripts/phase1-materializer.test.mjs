import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  AGENT_MATRIX,
  detectInstalledAgents,
  getAgentSpec,
  inspectMaterializedSkill,
  listSupportedAgentIds,
  materializeHardlinkTree,
  projectSkillToHost,
  readSkillsLock,
  resolvePreferredStrategy,
  resolveTargetSpecs,
} from './lib/agent-matrix.mjs';
import { runInstallPlugin } from './install-plugin.mjs';
import { runRelink } from './relink-skills.mjs';
import { runUninstall } from './uninstall-plugin.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PKG_ROOT = path.resolve(__dirname, '..');
const BIN = path.join(PKG_ROOT, 'bin', 'maple-skills.mjs');
const catalog = JSON.parse(fs.readFileSync(path.join(PKG_ROOT, 'skills-catalog.json'), 'utf8'));
const activeIds = catalog.skills.filter((s) => s.status === 'active').map((s) => s.id);
const sampleSkillId = activeIds[0];

function makeTempHome(prefix = 'maple-skills-p1-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function cleanupDir(dir) {
  try {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 80 });
  } catch { /* best-effort */ }
}

test('AGENT_MATRIX covers 20+ agents with unique IDs, valid tiers, and alias resolution', () => {
  assert.ok(AGENT_MATRIX.length >= 20, `expected >= 20 agents, got ${AGENT_MATRIX.length}`);
  const ids = listSupportedAgentIds();
  assert.equal(new Set(ids).size, ids.length, 'agent IDs must be unique');

  for (const required of [
    'agents', 'codex', 'claude', 'antigravity', 'cursor', 'windsurf',
    'opencode', 'gemini', 'qwen', 'zcode', 'orca', 'workbuddy',
    'codebuddy', 'trae', 'cline', 'roo', 'kiro', 'copilot', 'amp', 'goose', 'zed',
  ]) {
    assert.ok(getAgentSpec(required), `missing required agent: ${required}`);
  }

  // Alias resolution
  assert.equal(getAgentSpec('agy')?.id, 'antigravity');
  assert.equal(getAgentSpec('claude-code')?.id, 'claude');
  assert.equal(getAgentSpec('openai-codex')?.id, 'codex');
  assert.equal(getAgentSpec('github-copilot')?.id, 'copilot');

  // Capability-aware strategy selection
  assert.equal(resolvePreferredStrategy(getAgentSpec('codex'), { mode: 'auto', platform: 'win32' }), 'native-canonical');
  assert.equal(resolvePreferredStrategy(getAgentSpec('opencode'), { mode: 'auto', platform: 'linux' }), 'native-canonical');
  assert.equal(resolvePreferredStrategy(getAgentSpec('claude'), { mode: 'auto', platform: 'win32' }), 'hardlink-tree');
  assert.equal(resolvePreferredStrategy(getAgentSpec('claude'), { mode: 'auto', platform: 'linux' }), 'link');
  assert.equal(resolvePreferredStrategy(getAgentSpec('cursor'), { mode: 'auto', platform: 'win32' }), 'link');
});

test('Tier 0 / Tier 1 / Tier 2 zero-copy install + lock ownership + safe uninstall preserving user skills', async () => {
  const fakeHome = makeTempHome('maple-skills-p1-e2e-');
  try {
    // Pre-create detected host directories
    fs.mkdirSync(path.join(fakeHome, '.codex'), { recursive: true });
    fs.mkdirSync(path.join(fakeHome, '.claude', 'skills', 'user-custom-skill'), { recursive: true });
    fs.writeFileSync(path.join(fakeHome, '.claude', 'skills', 'user-custom-skill', 'SKILL.md'), '# User Custom\n', 'utf8');
    fs.mkdirSync(path.join(fakeHome, '.agents', 'skills', 'user-canonical-custom'), { recursive: true });
    fs.writeFileSync(path.join(fakeHome, '.agents', 'skills', 'user-canonical-custom', 'SKILL.md'), '# Canonical Custom\n', 'utf8');
    fs.mkdirSync(path.join(fakeHome, '.cursor'), { recursive: true });
    fs.mkdirSync(path.join(fakeHome, '.gemini', 'config'), { recursive: true });

    const detected = detectInstalledAgents(fakeHome).map((s) => s.id);
    assert.ok(detected.includes('codex'));
    assert.ok(detected.includes('claude'));
    assert.ok(detected.includes('cursor'));
    assert.ok(detected.includes('antigravity'));

    // Run capability-aware install on detected hosts
    const res = runInstallPlugin(['--target', 'detected', '--json'], { homeDir: fakeHome, silent: true });
    assert.equal(res.ok, true);
    assert.equal(res.totalExtraBytes, 0, 'zero-copy materializer must add 0 extra physical bytes on same volume');

    const canonicalSkill = path.join(fakeHome, '.agents', 'skills', sampleSkillId);
    const canonicalMd = path.join(canonicalSkill, 'SKILL.md');
    assert.ok(fs.existsSync(canonicalMd), 'canonical store must contain SKILL.md');

    // Tier 0 (codex): zero links/copies under ~/.codex/skills
    assert.equal(fs.existsSync(path.join(fakeHome, '.codex', 'skills')), false, 'Tier 0 codex must not create redundant ~/.codex/skills');

    // Tier 1 (cursor): Junction (win32) or Symlink (POSIX) pointing to Canonical Store
    const cursorSkill = path.join(fakeHome, '.cursor', 'skills', sampleSkillId);
    const cursorStat = fs.lstatSync(cursorSkill);
    assert.equal(cursorStat.isSymbolicLink(), true, 'Tier 1 cursor must be a junction/symlink');
    assert.equal(inspectMaterializedSkill(canonicalSkill, cursorSkill, getAgentSpec('cursor')).healthy, true);

    // Tier 1 plugin-bundle (antigravity): metadata present + skills/<id> linked to Canonical Store
    const agySkill = path.join(fakeHome, '.gemini', 'config', 'plugins', 'maple-skills', 'skills', sampleSkillId);
    assert.ok(fs.existsSync(path.join(fakeHome, '.gemini', 'config', 'plugins', 'maple-skills', '.codex-plugin', 'plugin.json')));
    assert.equal(fs.lstatSync(agySkill).isSymbolicLink(), true);

    // Tier 2 (claude): on win32 -> real directory (isDirectory=true, !isSymbolicLink) with hardlinked inode (nlink >= 2)
    const claudeSkill = path.join(fakeHome, '.claude', 'skills', sampleSkillId);
    const claudeDirLstat = fs.lstatSync(claudeSkill);
    if (process.platform === 'win32') {
      assert.equal(claudeDirLstat.isDirectory(), true, 'Windows Claude must use real directory (avoids #68318)');
      assert.equal(claudeDirLstat.isSymbolicLink(), false, 'Windows Claude must not use symlink/junction');
      const srcMdStat = fs.statSync(canonicalMd);
      const dstMdStat = fs.statSync(path.join(claudeSkill, 'SKILL.md'));
      assert.equal(dstMdStat.ino, srcMdStat.ino, 'hardlink-tree must share exact inode');
      assert.ok(dstMdStat.nlink >= 2, `expected nlink >= 2, got ${dstMdStat.nlink}`);
    } else {
      assert.equal(claudeDirLstat.isSymbolicLink(), true);
    }

    // Lock file recorded
    const lock = readSkillsLock(path.join(fakeHome, '.agents', 'skills'));
    assert.ok(lock && lock.targets.cursor && lock.targets.claude && lock.targets.codex);

    // Uninstall cursor + claude only -> preserves canonical store + user custom skills!
    const uninst = await runUninstall(['--target', 'cursor,claude', '--yes', '--json'], { homeDir: fakeHome });
    assert.equal(uninst.ok, true);
    assert.equal(fs.existsSync(cursorSkill), false);
    assert.equal(fs.existsSync(claudeSkill), false);
    assert.equal(fs.existsSync(canonicalMd), true, 'unlinking host projections must never delete canonical store');
    assert.equal(fs.existsSync(path.join(fakeHome, '.claude', 'skills', 'user-custom-skill', 'SKILL.md')), true, 'user custom skill in claude must be preserved');
    assert.equal(fs.existsSync(path.join(fakeHome, '.agents', 'skills', 'user-canonical-custom', 'SKILL.md')), true, 'user custom skill in canonical must be preserved');
  } finally {
    cleanupDir(fakeHome);
  }
});

test('relink self-heals newly installed hosts and broken/drifted projections idempotently', () => {
  const fakeHome = makeTempHome('maple-skills-p1-relink-');
  try {
    fs.mkdirSync(path.join(fakeHome, '.cursor'), { recursive: true });
    runInstallPlugin(['--target', 'detected', '--json'], { homeDir: fakeHome, silent: true });

    // Simulate newly installed Windsurf + deleted Cursor link for one skill
    fs.mkdirSync(path.join(fakeHome, '.windsurf'), { recursive: true });
    const cursorOne = path.join(fakeHome, '.cursor', 'skills', sampleSkillId);
    try { fs.rmdirSync(cursorOne); } catch { fs.unlinkSync(cursorOne); }

    const firstRelink = runRelink(['--target', 'detected', '--json'], { homeDir: fakeHome, silent: true });
    assert.equal(firstRelink.ok, true);
    assert.ok(firstRelink.repairedCount >= activeIds.length + 1, `expected >= ${activeIds.length + 1} repaired, got ${firstRelink.repairedCount}`);
    assert.equal(fs.lstatSync(cursorOne).isSymbolicLink(), true);
    assert.equal(fs.lstatSync(path.join(fakeHome, '.codeium', 'windsurf', 'skills', sampleSkillId)).isSymbolicLink(), true);

    // Second relink must be strictly idempotent (0 repairs)
    const secondRelink = runRelink(['--target', 'detected', '--json'], { homeDir: fakeHome, silent: true });
    assert.equal(secondRelink.ok, true);
    assert.equal(secondRelink.repairedCount, 0);
  } finally {
    cleanupDir(fakeHome);
  }
});

test('hardlink-tree gracefully falls back to copy on cross-device EXDEV and reports fallbackReason', () => {
  const fakeHome = makeTempHome('maple-skills-p1-exdev-');
  try {
    const src = path.join(fakeHome, 'src-skill');
    const dst = path.join(fakeHome, 'dst-skill');
    fs.mkdirSync(src, { recursive: true });
    fs.writeFileSync(path.join(src, 'SKILL.md'), '# Demo\n', 'utf8');

    const exdevLink = () => {
      const err = new Error('EXDEV: cross-device link not permitted');
      err.code = 'EXDEV';
      throw err;
    };

    const hl = materializeHardlinkTree(src, dst, { linkImpl: exdevLink });
    assert.equal(hl.linkedFiles, 0);
    assert.equal(hl.copiedFiles, 1);
    assert.equal(hl.fallbackReason, 'hardlink-fallback:EXDEV');
    assert.equal(fs.readFileSync(path.join(dst, 'SKILL.md'), 'utf8'), '# Demo\n');

    const proj = projectSkillToHost(src, path.join(fakeHome, 'dst-skill-2'), getAgentSpec('claude'), {
      mode: 'hardlink',
      platform: 'win32',
      linkImpl: exdevLink,
    });
    assert.equal(proj.effectiveMode, 'copy-fallback');
    assert.equal(proj.fallbackReason, 'hardlink-fallback:EXDEV');
  } finally {
    cleanupDir(fakeHome);
  }
});

test('CLI relink --dry-run --json and doctor --json expose 20+ agent matrix cleanly', () => {
  const fakeHome = makeTempHome('maple-skills-p1-cli-');
  try {
    const relinkOut = JSON.parse(
      execFileSync(process.execPath, [BIN, 'relink', '--home', fakeHome, '--dry-run', '--json'], { encoding: 'utf8' }),
    );
    assert.equal(relinkOut.ok, true);
    assert.equal(relinkOut.dryRun, true);

    const docOut = JSON.parse(execFileSync(process.execPath, [BIN, 'doctor', '--json'], { encoding: 'utf8' }));
    assert.equal(docOut.ok, true);
    assert.ok(docOut.supportedAgentsCount >= 20);

    const resolvedAll = resolveTargetSpecs(['all'], fakeHome);
    assert.equal(resolvedAll.ok, true);
    assert.equal(resolvedAll.specs.length, AGENT_MATRIX.length);
  } finally {
    cleanupDir(fakeHome);
  }
});
