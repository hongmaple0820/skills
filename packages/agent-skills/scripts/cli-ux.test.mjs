import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  createStyler,
  MAPLE_BRAND,
  renderBrandBanner,
  renderBrandFooter,
  renderStepHeading,
} from './lib/cli-ux.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PKG_ROOT = path.resolve(__dirname, '..');
const BIN = path.join(PKG_ROOT, 'bin', 'maple-skills.mjs');
const pkg = JSON.parse(fs.readFileSync(path.join(PKG_ROOT, 'package.json'), 'utf8'));
const catalog = JSON.parse(fs.readFileSync(path.join(PKG_ROOT, 'skills-catalog.json'), 'utf8'));
const expectedSkillsCount = catalog.skills.length;

test('brand banner and footer expose author, websites, license, and respect NO_COLOR', () => {
  const prev = process.env.NO_COLOR;
  process.env.NO_COLOR = '1';
  try {
    const styler = createStyler({ isTTY: true });
    assert.equal(styler.enabled, false);
    const banner = renderBrandBanner(pkg, { styler });
    assert.ok(banner.includes(MAPLE_BRAND.author));
    assert.ok(banner.includes(MAPLE_BRAND.authorUrl));
    assert.ok(banner.includes(MAPLE_BRAND.siteUrl));
    assert.ok(banner.includes(pkg.version));
    assert.ok(banner.includes('Community License v2.0'));
    assert.equal(banner.includes('\x1b['), false);

    const footer = renderBrandFooter(pkg, { styler });
    assert.ok(footer.includes(MAPLE_BRAND.email));
    assert.ok(footer.includes(MAPLE_BRAND.qqGroup));
    assert.ok(renderStepHeading(2, 3, '同步', styler).includes('[2/3]'));
  } finally {
    if (prev === undefined) delete process.env.NO_COLOR;
    else process.env.NO_COLOR = prev;
  }
});

test('CLI --version, list --json, doctor --json, and unknown command behave cleanly', () => {
  const ver = execFileSync(process.execPath, [BIN, '--version'], { encoding: 'utf8' }).trim();
  assert.equal(ver, pkg.version);

  const listJson = JSON.parse(execFileSync(process.execPath, [BIN, 'list', '--json'], { encoding: 'utf8' }));
  assert.equal(listJson.ok, true);
  assert.equal(listJson.count, expectedSkillsCount);

  const docJson = JSON.parse(execFileSync(process.execPath, [BIN, 'doctor', '--json'], { encoding: 'utf8' }));
  assert.equal(docJson.ok, true);
  assert.equal(docJson.skillsCount, expectedSkillsCount);

  const unknown = spawnSync(process.execPath, [BIN, 'no-such-cmd', '--json'], { encoding: 'utf8' });
  assert.equal(unknown.status, 1);
  assert.equal(JSON.parse(unknown.stdout).ok, false);
});

test('install --check, update --check-only, and uninstall --dry-run emit pure JSON without touching files', () => {
  const inst = JSON.parse(execFileSync(process.execPath, [BIN, 'install', '--check', '--json'], { encoding: 'utf8' }));
  assert.equal(inst.ok, true);
  assert.equal(inst.checkOnly, true);

  const upd = JSON.parse(execFileSync(process.execPath, [BIN, 'update', '--check-only', '--json'], { encoding: 'utf8' }));
  assert.equal(upd.ok, true);
  assert.equal(upd.packageVersion, pkg.version);

  const uninst = JSON.parse(execFileSync(process.execPath, [BIN, 'uninstall', '--dry-run', '--json'], { encoding: 'utf8' }));
  assert.equal(uninst.ok, true);
  assert.equal(uninst.dryRun, true);
  assert.equal(uninst.executed, false);
});

test('uninstall --purge-data without --yes in non-TTY exits 1', () => {
  const res = spawnSync(process.execPath, [BIN, 'uninstall', '--purge-data', '--json'], { encoding: 'utf8' });
  assert.equal(res.status, 1);
  assert.equal(JSON.parse(res.stdout).ok, false);
});
