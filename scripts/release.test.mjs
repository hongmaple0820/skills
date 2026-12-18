import assert from 'node:assert/strict';
import test from 'node:test';
import {
  REQUIRED_RELEASE_ASSETS_FOR,
  parseArgs,
  resolveDefaultWaitCi,
  verifyGithubReleaseAssets,
} from './release.mjs';

test('waitCi defaults are enabled for github and split modes and disabled for npm-only and pack', () => {
  assert.equal(resolveDefaultWaitCi('github'), true);
  assert.equal(resolveDefaultWaitCi('split'), true);
  assert.equal(resolveDefaultWaitCi('npm-only'), false);
  assert.equal(resolveDefaultWaitCi('pack'), false);
  assert.equal(parseArgs([]).mode, 'split');
  assert.equal(parseArgs(['--mode', 'github']).waitCi, true);
  assert.equal(parseArgs(['--mode', 'split']).waitCi, true);
  assert.equal(parseArgs(['--mode', 'npm-only']).waitCi, false);
  assert.equal(parseArgs(['--mode', 'pack']).waitCi, false);
});

test('parses --no-wait-ci, --skip-release-verify, --otp, and --scope overrides cleanly', () => {
  assert.equal(parseArgs([]).scope, 'all');
  const opts = parseArgs(['--mode', 'split', '--scope', 'agent-skills', '--otp', '123456', '--no-wait-ci', '--skip-release-verify', '--dry-run']);
  assert.equal(opts.mode, 'split');
  assert.equal(opts.scope, 'agent-skills');
  assert.equal(opts.otp, '123456');
  assert.equal(opts.waitCi, false);
  assert.equal(opts.skipReleaseVerify, true);
  assert.equal(opts.dryRun, true);
  assert.throws(() => parseArgs(['--scope', 'unknown']), /无效 --scope/);
});

test('verifyGithubReleaseAssets passes when SHA256SUMS.txt contains all required assets', async () => {
  const required = REQUIRED_RELEASE_ASSETS_FOR('1.2.0');
  const mockFetch = async () => ({
    ok: true,
    status: 200,
    text: async () => `aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa  ${required[0]}\n`,
  });
  const res = await verifyGithubReleaseAssets({
    repo: 'hongmaple0820/skills',
    tag: 'v1.2.0',
    requiredAssets: required,
    fetchImpl: mockFetch,
  });
  assert.equal(res.ok, true);
  assert.equal(res.requiredVerified, 1);
});

test('verifyGithubReleaseAssets blocks when any required asset is missing in SHA256SUMS.txt', async () => {
  const required = REQUIRED_RELEASE_ASSETS_FOR('1.2.0');
  const mockFetch = async () => ({
    ok: true,
    status: 200,
    text: async () => 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb  unrelated.zip\n',
  });
  await assert.rejects(
    () => verifyGithubReleaseAssets({
      repo: 'hongmaple0820/skills',
      tag: 'v1.2.0',
      requiredAssets: required,
      fetchImpl: mockFetch,
    }),
    /缺少必需发布资产.*maple-skills-v1\.2\.0\.zip/,
  );
});

test('verifyGithubReleaseAssets rejects HTTP 404 when SHA256SUMS.txt is absent', async () => {
  const required = REQUIRED_RELEASE_ASSETS_FOR('1.2.0');
  const mockFetch = async () => ({
    ok: false,
    status: 404,
    text: async () => 'Not Found',
  });
  await assert.rejects(
    () => verifyGithubReleaseAssets({
      repo: 'hongmaple0820/skills',
      tag: 'v1.2.0',
      requiredAssets: required,
      fetchImpl: mockFetch,
    }),
    /HTTP 404/,
  );
});
