import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PKG_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(PKG_ROOT, '..', '..');

test('repo root .agents/plugins/marketplace.json conforms to openai/plugins schema and resolves package', () => {
  const mpPath = path.join(REPO_ROOT, '.agents', 'plugins', 'marketplace.json');
  assert.ok(fs.existsSync(mpPath), 'missing .agents/plugins/marketplace.json');
  const mp = JSON.parse(fs.readFileSync(mpPath, 'utf8'));

  assert.equal(mp.name, 'maple-skills');
  assert.equal(mp.interface?.displayName, 'Maple Skills');
  assert.ok(Array.isArray(mp.plugins) && mp.plugins.length === 1);

  const entry = mp.plugins[0];
  assert.equal(entry.name, 'maple-skills');
  assert.equal(entry.source?.source, 'local');
  assert.equal(entry.source?.path, './packages/agent-skills');
  assert.equal(entry.policy?.installation, 'AVAILABLE');
  assert.equal(entry.policy?.authentication, 'ON_INSTALL');
  assert.equal(entry.category, 'Developer Tools');

  const resolvedPluginJson = path.resolve(REPO_ROOT, entry.source.path, '.codex-plugin', 'plugin.json');
  assert.ok(fs.existsSync(resolvedPluginJson), 'marketplace source.path must contain .codex-plugin/plugin.json');
});

test('packages/agent-skills/.codex-plugin/plugin.json matches package.json version and Codex constraints', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(PKG_ROOT, 'package.json'), 'utf8'));
  const codexPath = path.join(PKG_ROOT, '.codex-plugin', 'plugin.json');
  const raw = fs.readFileSync(codexPath);

  // Zero UTF-8 BOM
  assert.notDeepEqual([...raw.subarray(0, 3)], [0xef, 0xbb, 0xbf]);

  const manifest = JSON.parse(raw.toString('utf8'));
  assert.equal(manifest.name, 'maple-skills');
  assert.equal(manifest.version, pkg.version);
  assert.equal(manifest.license, 'SEE LICENSE IN LICENSE');
  assert.equal(manifest.skills, './skills/');
  assert.ok(fs.existsSync(path.resolve(PKG_ROOT, manifest.skills)), 'skills directory must exist');

  assert.equal(manifest.interface?.displayName, 'Maple Skills');
  assert.ok(typeof manifest.interface?.shortDescription === 'string' && manifest.interface.shortDescription.length > 0);
  assert.ok(
    manifest.interface.shortDescription.length <= 30,
    `shortDescription exceeds 30 chars: ${manifest.interface.shortDescription.length}`
  );
  assert.ok(Array.isArray(manifest.interface?.capabilities) && manifest.interface.capabilities.length > 0);
  assert.ok(Array.isArray(manifest.interface?.defaultPrompt) && manifest.interface.defaultPrompt.length > 0);

  // package.json files whitelist ships .codex-plugin/
  assert.ok(Array.isArray(pkg.files) && pkg.files.includes('.codex-plugin/'), 'package.json files must include .codex-plugin/');
});

test('install-plugin.mjs --check --json succeeds with Codex plugin manifest present', () => {
  const out = execFileSync(
    process.execPath,
    [path.join(PKG_ROOT, 'scripts', 'install-plugin.mjs'), '--check', '--json'],
    { cwd: PKG_ROOT, encoding: 'utf8' }
  );
  const parsed = JSON.parse(out);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.checkOnly, true);
  assert.ok(Array.isArray(parsed.skills) && parsed.skills.length >= 11);
});
