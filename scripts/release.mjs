#!/usr/bin/env node
/**
 * Maple Skills CI-First 发布脚本（零 npm 依赖 ESM，Node >= 18）
 *
 * 默认顺序反转（防 404 时间窗口）：
 *   1. 本地先做健康检查/单测（除非 --skip-tests）并打轻量临时包校验白名单与体积（早失败）；
 *   2. 推送 main 与 v<ver> 标签触发 GitHub Actions 云端产包；
 *   3. github / split 模式默认开启 waitCi（缺失 gh CLI 直接拒绝继续，除非显式传 --no-wait-ci）；
 *   4. CI 绿灯后调用 verifyGithubReleaseAssets 拉取 SHA256SUMS.txt 核验全部必需资产（缺失或 HTTP 404 阻断，除非 --skip-release-verify）；
 *   5. 清理临时 dist/（finally 保证必清理）。
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DEFAULT_REPO = 'hongmaple0820/skills';
const MAX_BUNDLE_BYTES = 25 * 1024 * 1024;
const VALID_MODES = new Set(['split', 'github', 'npm-only', 'pack']);
const VALID_SCOPES = new Set(['all', 'agent-skills', 'workflow-platform']);
const AGENT_SKILLS_DIR = path.join(REPO_ROOT, 'packages', 'agent-skills');
const WORKFLOW_APP_DIR = path.join(REPO_ROOT, 'apps', 'workflow-platform');

export function REQUIRED_RELEASE_ASSETS_FOR(version) {
  return [`maple-skills-v${version}.zip`];
}

export function resolveDefaultWaitCi(mode) {
  return mode === 'split' || mode === 'github';
}

export function parseArgs(argv) {
  const opts = {
    mode: 'split',
    scope: 'all',
    otp: '',
    dryRun: false,
    skipTests: false,
    waitCi: null,
    skipReleaseVerify: false,
    json: false,
    help: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') opts.help = true;
    else if (a === '--dry-run') opts.dryRun = true;
    else if (a === '--skip-tests') opts.skipTests = true;
    else if (a === '--no-wait-ci') opts.waitCi = false;
    else if (a === '--wait-ci') opts.waitCi = true;
    else if (a === '--skip-release-verify') opts.skipReleaseVerify = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--mode' && argv[i + 1]) opts.mode = String(argv[++i]).trim().toLowerCase();
    else if (a.startsWith('--mode=')) opts.mode = a.slice('--mode='.length).trim().toLowerCase();
    else if (a === '--scope' && argv[i + 1]) opts.scope = String(argv[++i]).trim().toLowerCase();
    else if (a.startsWith('--scope=')) opts.scope = a.slice('--scope='.length).trim().toLowerCase();
    else if (a === '--otp' && argv[i + 1]) opts.otp = String(argv[++i]).trim();
    else if (a.startsWith('--otp=')) opts.otp = a.slice('--otp='.length).trim();
    else throw new Error(`未知参数: ${a}`);
  }
  if (!VALID_MODES.has(opts.mode)) {
    throw new Error(`无效 --mode "${opts.mode}"，允许值: split | github | npm-only | pack`);
  }
  if (!VALID_SCOPES.has(opts.scope)) {
    throw new Error(`无效 --scope "${opts.scope}"，允许值: all | agent-skills | workflow-platform`);
  }
  if (opts.waitCi === null) {
    opts.waitCi = resolveDefaultWaitCi(opts.mode);
  }
  return opts;
}

export function parseSha256Sums(text) {
  const map = new Map();
  for (const rawLine of String(text || '').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const m = /^([a-fA-F0-9]{64})\s+\*?(.+)$/.exec(line);
    if (m) map.set(m[2].trim(), m[1].toLowerCase());
  }
  return map;
}

export async function verifyGithubReleaseAssets({
  repo = DEFAULT_REPO,
  tag,
  requiredAssets,
  fetchImpl = globalThis.fetch,
}) {
  if (!tag) throw new Error('verifyGithubReleaseAssets requires tag');
  if (!Array.isArray(requiredAssets) || requiredAssets.length === 0) {
    throw new Error('verifyGithubReleaseAssets requires non-empty requiredAssets');
  }
  if (typeof fetchImpl !== 'function') {
    throw new Error('fetch implementation unavailable for SHA256SUMS.txt verification');
  }

  const url = `https://github.com/${repo}/releases/download/${tag}/SHA256SUMS.txt`;
  const res = await fetchImpl(url);
  if (!res.ok) {
    throw new Error(`拉取 ${url} 失败: HTTP ${res.status}`);
  }
  const text = await res.text();
  const entries = parseSha256Sums(text);
  const missing = requiredAssets.filter((name) => !entries.has(name));
  if (missing.length > 0) {
    throw new Error(`SHA256SUMS.txt 缺少必需发布资产 (${tag}): ${missing.join(', ')}`);
  }
  return { ok: true, url, count: entries.size, requiredVerified: requiredAssets.length };
}

function runCommand(cmd, args, cwd = REPO_ROOT) {
  execFileSync(cmd, args, { cwd, stdio: 'inherit', shell: false });
}

function runNpm(args, cwd = AGENT_SKILLS_DIR, { capture = false } = {}) {
  const execOpts = {
    cwd,
    encoding: 'utf8',
    stdio: capture ? ['ignore', 'pipe', 'pipe'] : 'inherit',
    shell: false,
  };
  if (process.platform === 'win32') {
    const npmCli = path.join(path.dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js');
    if (fs.existsSync(npmCli)) {
      return execFileSync(process.execPath, [npmCli, ...args], execOpts);
    }
    return execFileSync('cmd.exe', ['/d', '/s', '/c', 'npm', ...args], execOpts);
  }
  return execFileSync('npm', args, execOpts);
}

function sleepSync(ms) {
  const buf = new SharedArrayBuffer(4);
  const view = new Int32Array(buf);
  Atomics.wait(view, 0, 0, ms);
}

function hasGhCli() {
  try {
    execFileSync('gh', ['--version'], { stdio: 'ignore', shell: false });
    return true;
  } catch {
    return false;
  }
}

function stageLightweightPreflightPack(root, version) {
  const distDir = path.join(root, 'dist', 'release-preflight');
  const stageDir = path.join(distDir, `maple-skills-v${version}`);
  fs.rmSync(distDir, { recursive: true, force: true });
  fs.mkdirSync(stageDir, { recursive: true });

  const pkgEntries = ['package.json', 'bin', 'plugin.json', '.claude-plugin', '.codex-plugin', 'LICENSE', 'README.md', 'README.zh-CN.md', 'assets', 'SKILLS_INDEX.md', 'skills-catalog.json', 'skills'];
  const rootEntries = ['AGENTS.md', 'CHANGELOG.md', 'ROADMAP.md', 'TUTORIALS.md', 'FAQ.md'];
  let totalBytes = 0;
  let fileCount = 0;

  function copyClean(src, dst) {
    const base = path.basename(src);
    if (/\.local\.[^./\\]+$/i.test(base) || base === '__pycache__' || base.endsWith('.pyc')) return;
    const st = fs.lstatSync(src);
    if (st.isSymbolicLink()) return;
    if (st.isDirectory()) {
      fs.mkdirSync(dst, { recursive: true });
      for (const e of fs.readdirSync(src)) copyClean(path.join(src, e), path.join(dst, e));
    } else if (st.isFile()) {
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      fs.copyFileSync(src, dst);
      totalBytes += st.size;
      fileCount += 1;
    }
  }

  for (const rel of pkgEntries) {
    const src = path.join(AGENT_SKILLS_DIR, rel);
    if (!fs.existsSync(src)) throw new Error(`预检打包缺失白名单条目: packages/agent-skills/${rel}`);
    copyClean(src, path.join(stageDir, rel));
  }
  for (const rel of rootEntries) {
    const src = path.join(root, rel);
    if (!fs.existsSync(src)) throw new Error(`预检打包缺失根白名单条目: ${rel}`);
    copyClean(src, path.join(stageDir, rel));
  }
  if (totalBytes > MAX_BUNDLE_BYTES) {
    throw new Error(`轻量包体积超限: ${(totalBytes / (1024 * 1024)).toFixed(2)} MiB > 25 MiB`);
  }
  const sha = crypto.createHash('sha256').update(fs.readFileSync(path.join(stageDir, 'LICENSE'))).digest('hex');

  // Verify npm tarball whitelist & size if package.json exists in packages/agent-skills
  let npmFileCount = 0;
  let npmTarBytes = 0;
  if (fs.existsSync(path.join(AGENT_SKILLS_DIR, 'package.json'))) {
    const rawPack = runNpm(['pack', '--dry-run', '--json'], AGENT_SKILLS_DIR, { capture: true });
    const parsedPack = JSON.parse(String(rawPack || '[]'));
    const entry = Array.isArray(parsedPack) ? parsedPack[0] : parsedPack;
    const packedFiles = (entry?.files || []).map((f) => String(f.path || ''));
    npmFileCount = packedFiles.length;
    npmTarBytes = Number(entry?.size || 0);
    if (npmFileCount === 0) throw new Error('npm pack --dry-run 未包含任何文件');
    if (npmTarBytes > MAX_BUNDLE_BYTES) throw new Error(`npm tarball 超限: ${npmTarBytes} > ${MAX_BUNDLE_BYTES}`);
    const requiredTar = ['package.json', 'LICENSE', 'plugin.json', '.codex-plugin/plugin.json', 'bin/maple-skills.mjs', 'README.md', 'README.zh-CN.md', 'assets/preview-en.svg', 'assets/preview-zh.svg', 'assets/wechat-mp.png'];
    const missingTar = requiredTar.filter((p) => !packedFiles.includes(p));
    if (missingTar.length) throw new Error(`npm pack 缺少必需文件: ${missingTar.join(', ')}`);
    const leakedTar = packedFiles.filter((p) => /\.local\.|evals\/fixtures\//i.test(p));
    if (leakedTar.length) throw new Error(`npm pack 禁止包含私有或测试脏样本: ${leakedTar.join(', ')}`);
  }

  return { distDir, fileCount, totalBytes, licenseSha256: sha, npmFileCount, npmTarBytes };
}

export async function runRelease(argv = process.argv.slice(2)) {
  const opts = parseArgs(argv);
  if (opts.help) {
    console.log('用法: node scripts/release.mjs [--mode split|github|npm-only|pack] [--scope all|agent-skills|workflow-platform] [--otp <code>] [--dry-run] [--skip-tests] [--no-wait-ci] [--skip-release-verify] [--json]');
    return { ok: true, help: true };
  }

  const pluginJson = JSON.parse(fs.readFileSync(path.join(AGENT_SKILLS_DIR, 'plugin.json'), 'utf8'));
  const pkgJsonPath = path.join(AGENT_SKILLS_DIR, 'package.json');
  const pkgJson = fs.existsSync(pkgJsonPath) ? JSON.parse(fs.readFileSync(pkgJsonPath, 'utf8')) : null;
  const version = String(pkgJson?.version || pluginJson.version || '').trim();
  const tag = `v${version}`;
  const requiredAssets = REQUIRED_RELEASE_ASSETS_FOR(version);
  const logs = [];
  const log = (msg) => {
    logs.push(msg);
    if (!opts.json) console.log(`[release] ${msg}`);
  };

  const preflightRoot = path.join(REPO_ROOT, 'dist');
  const hadDistBefore = fs.existsSync(preflightRoot);

  try {
    log(`模式=${opts.mode} | 范围=${opts.scope} | 版本=${version} | 标签=${tag} | waitCi=${opts.waitCi} | dryRun=${opts.dryRun}`);

    // 1. Fail-fast local checks + lightweight whitelist/size & npm pack preflight
    if (!opts.skipTests) {
      log('Step 1a: 运行 Monorepo 本地健康检查、开源合规审计与发布单元测试...');
      if (opts.scope === 'all' || opts.scope === 'agent-skills') {
        runCommand(process.execPath, ['packages/agent-skills/scripts/skills-health.mjs']);
        runCommand(process.execPath, ['packages/agent-skills/scripts/skills-health.mjs', '--negative-test']);
        runCommand(process.execPath, ['packages/agent-skills/skills/open-source-release-surface/scripts/release-surface-audit.mjs', '--root', REPO_ROOT]);
        runCommand(process.execPath, ['packages/agent-skills/skills/fe-design-discipline/scripts/fe-design-audit.mjs', '--root', REPO_ROOT]);
      }
      if (opts.scope === 'all' || opts.scope === 'workflow-platform') {
        const pyExe = process.platform === 'win32' ? 'py' : 'python3';
        const pyArgs = process.platform === 'win32' ? ['-3.12', '-m', 'pytest', 'tests', '-q'] : ['-m', 'pytest', 'tests', '-q'];
        runCommand(pyExe, pyArgs, WORKFLOW_APP_DIR);
      }
      runCommand(process.execPath, ['--test', '--test-reporter=spec', 'scripts/release.test.mjs', 'scripts/setup-secrets.test.mjs']);
    } else {
      log('Step 1a: 按 --skip-tests 跳过前置测试');
    }

    log('Step 1b: 本地打轻量包 & npm pack 预检执行白名单与体积校验（早失败）...');
    const packInfo = stageLightweightPreflightPack(REPO_ROOT, version);
    log(`轻量预检包通过: ${packInfo.fileCount} 个文件, ${(packInfo.totalBytes / 1024).toFixed(1)} KB | npm tarball=${packInfo.npmFileCount} 文件 / ${(packInfo.npmTarBytes / 1024).toFixed(1)} KB | LICENSE=${packInfo.licenseSha256.slice(0, 12)}`);

    if (opts.mode === 'pack') {
      log('pack 模式完成本地校验（跳过远端推送与发布）。');
      if (opts.json) console.log(JSON.stringify({ ok: true, mode: opts.mode, version, tag, logs }, null, 2));
      return { ok: true, mode: opts.mode, version, tag, logs };
    }

    const doGithub = opts.mode === 'split' || opts.mode === 'github';
    const doNpm = opts.mode === 'split' || opts.mode === 'npm-only';

    if (doGithub) {
      // 2. Ensure gh CLI available when waitCi is true
      const ghPresent = hasGhCli();
      if (opts.waitCi && !ghPresent) {
        throw new Error('waitCi 默认开启，但未检测到 gh CLI；拒绝盲发。请安装并授权 gh，或显式传 --no-wait-ci。');
      }

      // 3. Push main + tag first to trigger GitHub Actions
      if (opts.dryRun) {
        log(`[dry-run] Step 2: git push origin main && git tag -a ${tag} && git push origin ${tag}（触发 GitHub Actions 编译打包）`);
        if (opts.waitCi) {
          log(`[dry-run] Step 3: gh run watch 等待 ${tag} 云端 Workflow 全部绿灯`);
        } else {
          log('[dry-run] Step 3: 已按 --no-wait-ci 跳过 CI 等待');
        }
        if (!opts.skipReleaseVerify) {
          log(`[dry-run] Step 4: verifyGithubReleaseAssets 核验 ${DEFAULT_REPO}@${tag} SHA256SUMS.txt 必需资产 (${requiredAssets.join(', ')})`);
        } else {
          log('[dry-run] Step 4: 已按 --skip-release-verify 跳过 Release SHA256SUMS.txt 校验');
        }
      } else {
        log(`Step 2: 推送 main 与标签 ${tag} 到 origin 触发云端构建...`);
        const dirty = execFileSync('git', ['status', '--porcelain'], { cwd: REPO_ROOT, encoding: 'utf8' }).trim();
        if (dirty) throw new Error('工作区存在未提交改动，拒绝打正式发布标签');
        const hasTag = execFileSync('git', ['tag', '-l', tag], { cwd: REPO_ROOT, encoding: 'utf8' }).trim();
        if (!hasTag) runCommand('git', ['tag', '-a', tag, '-m', `Release Maple Skills ${tag}`]);
        runCommand('git', ['push', 'origin', 'main']);
        runCommand('git', ['push', 'origin', tag]);

        if (opts.waitCi) {
          log(`Step 3: 等待 ${tag} GitHub Actions 完成...`);
          let runId = '';
          for (let attempt = 0; attempt < 10; attempt++) {
            runId = execFileSync(
              'gh',
              ['run', 'list', '--repo', DEFAULT_REPO, '--branch', tag, '--limit', '1', '--json', 'databaseId', '--jq', '.[0].databaseId // empty'],
              { cwd: REPO_ROOT, encoding: 'utf8' },
            ).trim();
            if (runId) break;
            sleepSync(3000);
          }
          if (!runId) throw new Error(`未查到标签 ${tag} 触发的 GitHub Actions 运行记录`);
          runCommand('gh', ['run', 'watch', runId, '--repo', DEFAULT_REPO, '--exit-status']);
        }

        if (!opts.skipReleaseVerify) {
          log(`Step 4: 核验 GitHub Release ${tag} SHA256SUMS.txt 必需资产...`);
          const verified = await verifyGithubReleaseAssets({ repo: DEFAULT_REPO, tag, requiredAssets });
          log(`Release 资产核验通过: ${verified.requiredVerified}/${requiredAssets.length} 项在列`);
        }
      }
    }

    if (doNpm) {
      const pubArgs = ['publish', '--access', 'public', '--registry=https://registry.npmjs.org/'];
      if (opts.otp) pubArgs.push('--otp', opts.otp);
      if (opts.dryRun) {
        log(`[dry-run] Step 5: npm ${pubArgs.join(' ')} (cwd=packages/agent-skills)`);
      } else {
        log(`Step 5: 发布 ${pkgJson?.name || '@hongmaple0820/maple-skills'}@${version} 至 npm...`);
        runNpm(pubArgs, AGENT_SKILLS_DIR);
      }
    }

    const result = { ok: true, mode: opts.mode, dryRun: opts.dryRun, version, tag, waitCi: opts.waitCi, logs };
    if (opts.json) console.log(JSON.stringify(result, null, 2));
    return result;
  } finally {
    // Always clean temporary dist/ created by lightweight preflight pack
    const preflightDir = path.join(REPO_ROOT, 'dist', 'release-preflight');
    if (fs.existsSync(preflightDir)) fs.rmSync(preflightDir, { recursive: true, force: true });
    if (!hadDistBefore && fs.existsSync(preflightRoot)) {
      const rest = fs.readdirSync(preflightRoot);
      if (rest.length === 0) fs.rmSync(preflightRoot, { recursive: true, force: true });
    }
    log('清理临时 dist/ 完成。');
  }
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  runRelease().catch((err) => {
    console.error(`[release] ERROR: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  });
}
