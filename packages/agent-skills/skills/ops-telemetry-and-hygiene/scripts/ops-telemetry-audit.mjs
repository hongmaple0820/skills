#!/usr/bin/env node
/**
 * ops-telemetry-and-hygiene 全端遥测隐私、防造假与生产运维清理静态审计脚本（零 npm 依赖 ESM，Node >= 18）
 *
 * 检查项（5 项静态门禁）：
 *   1. no-pii-in-telemetry：拦截埋点函数（track / logEvent / capture）传入明文手机号/身份证/银行卡/密码/Token
 *   2. no-fake-telemetry-counter：拦截使用 localStorage 自增伪造 PV/UV/visit 统计指标
 *   3. no-unbounded-bulk-delete：拦截清理 SQL 中无 LIMIT 且非 PARTITION 的全表 DELETE FROM
 *   4. docker-log-rotation：当存在 docker-compose 配置时，要求配置 logging 与 max-size 防容器日志打满磁盘
 *   5. redis-ttl-discipline：拦截 redis.set / redisClient.set 未传 EX/PX/ttl 过期参数的永久游离键
 *
 * 用法：
 *   node scripts/ops-telemetry-audit.mjs --root <项目根目录> [--json]
 *   node scripts/ops-telemetry-audit.mjs --dir <源码或运维目录> [--json]
 *   node scripts/ops-telemetry-audit.mjs --negative-test [--json]
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  'build',
  'target',
  '.vitest',
  '.tmp',
  'vendor',
  'coverage',
  '__pycache__',
]);
const SCAN_EXTS = new Set(['.js', '.mjs', '.cjs', '.ts', '.mts', '.jsx', '.tsx', '.vue', '.py', '.go', '.java', '.sql', '.yml', '.yaml']);

function parseArgs(argv) {
  const opts = { root: '', dir: '', json: false, negativeTest: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') opts.help = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--negative-test') opts.negativeTest = true;
    else if (a === '--root' && argv[i + 1]) opts.root = path.resolve(argv[++i]);
    else if (a.startsWith('--root=')) opts.root = path.resolve(a.slice('--root='.length));
    else if (a === '--dir' && argv[i + 1]) opts.dir = path.resolve(argv[++i]);
    else if (a.startsWith('--dir=')) opts.dir = path.resolve(a.slice('--dir='.length));
  }
  return opts;
}

function collectFiles(dir, out = [], depth = 0) {
  if (depth > 5 || !fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) {
      if (SKIP_DIRS.has(e.name) || e.name.startsWith('.')) continue;
      collectFiles(path.join(dir, e.name), out, depth + 1);
    } else if (e.isFile() && SCAN_EXTS.has(path.extname(e.name).toLowerCase())) {
      out.push(path.join(dir, e.name));
    }
  }
  return out;
}

export function auditOpsTelemetry(targetDir) {
  const checks = [];
  const add = (id, name, ok, level, detail) => checks.push({ id, name, ok, level, detail });

  const files = collectFiles(targetDir);
  if (files.length === 0) {
    add('ops-files-present', '运维与遥测文件发现', false, 'error', `未在 ${targetDir} 检出待检查文件`);
    return { targetDir, fileCount: 0, ok: false, errors: 1, warnings: 0, checks };
  }

  const piiHits = [];
  const fakeCounterHits = [];
  const bulkDeleteHits = [];
  const composeNoRotation = [];
  const redisNoTtlHits = [];
  let composeCount = 0;

  for (const full of files) {
    const rel = path.relative(targetDir, full);
    const base = path.basename(full).toLowerCase();
    const ext = path.extname(full).toLowerCase();
    const content = fs.readFileSync(full, 'utf8');
    const lines = content.split(/\r?\n/);

    if (/^(?:docker-)?compose.*\.ya?ml$/.test(base)) {
      composeCount += 1;
      if (!/logging\s*:/i.test(content) || !/max-size\s*:/i.test(content)) {
        composeNoRotation.push(rel);
      }
      continue;
    }

    for (let i = 0; i < lines.length; i++) {
      const ln = lines[i];
      if (/audit-ignore/i.test(ln)) continue;
      const loc = `${rel}:${i + 1}`;

      // 1. Raw PII in analytics/telemetry calls
      if (/\b(?:track|logEvent|analytics\.track|captureEvent)\s*\(/.test(ln)) {
        const win = lines.slice(i, Math.min(lines.length, i + 4)).join(' ');
        if (/\b(?:password|passwd|idCard|bankCard|creditCard|phone|mobile|accessToken)\b/i.test(win)) {
          piiHits.push(loc);
        }
      }

      // 2. Fake PV/UV counters via localStorage
      if (/localStorage\.setItem\s*\(\s*['"][^'"]*(?:pv|uv|visit|page_views|site_views)[^'"]*['"]/i.test(ln)) {
        fakeCounterHits.push(loc);
      }

      // 3. Unbounded DELETE FROM without LIMIT or PARTITION
      if (/\bDELETE\s+FROM\s+[a-zA-Z0-9_."`]+\s+WHERE\b/i.test(ln) && (ext === '.sql' || /cleanup|purge|archive|retention|cron/i.test(rel))) {
        const win = lines.slice(i, Math.min(lines.length, i + 4)).join(' ');
        if (!/\b(?:LIMIT|PARTITION)\b/i.test(win)) {
          bulkDeleteHits.push(loc);
        }
      }

      // 5. Redis set without TTL
      if (/\b(?:redis|redisClient|cacheRedis)\.set\s*\(/.test(ln)) {
        const win = lines.slice(i, Math.min(lines.length, i + 3)).join(' ');
        if (!/\b(?:EX|PX|EXAT|PXAT|ex|px|ttl)\b/.test(win)) {
          redisNoTtlHits.push(loc);
        }
      }
    }
  }

  add('no-pii-in-telemetry', '埋点零明文 PII（手机号/身份证/密码/Token）', piiHits.length === 0, 'error', piiHits.length ? `埋点疑似包含明文 PII: ${piiHits.slice(0, 5).join(', ')}` : `已核验 ${files.length} 个文件，0 处埋点传入明文 PII`);
  add('no-fake-telemetry-counter', '统计指标禁止 localStorage 伪造或写死计数', fakeCounterHits.length === 0, 'error', fakeCounterHits.length ? `疑似本地伪造访问计数: ${fakeCounterHits.slice(0, 5).join(', ')}` : '0 处 localStorage 伪造统计指标');
  add('no-unbounded-bulk-delete', '生产清理 SQL 禁止无 LIMIT/PARTITION 全表删库', bulkDeleteHits.length === 0, 'error', bulkDeleteHits.length ? `缺少 LIMIT 或 PARTITION 的清理 DELETE: ${bulkDeleteHits.slice(0, 5).join(', ')}` : '0 处无上限批量 DELETE 锁表风险');
  add(
    'docker-log-rotation',
    '容器 Compose 日志轮转 max-size 防爆盘约束',
    composeNoRotation.length === 0,
    composeCount === 0 ? 'info' : 'error',
    composeCount === 0
      ? '未检出 docker-compose 配置（跳过容器日志轮转核验）'
      : (composeNoRotation.length ? `缺少 logging/max-size 轮转限制: ${composeNoRotation.join(', ')}` : `已核验 ${composeCount} 份 Compose 配置均含日志大小限制`),
  );
  add('redis-ttl-discipline', 'Redis 缓存 set 必须显式设置 TTL 过期时间', redisNoTtlHits.length === 0, 'error', redisNoTtlHits.length ? `缺少 EX/PX/ttl 的 redis.set: ${redisNoTtlHits.slice(0, 5).join(', ')}` : '所有 redis.set 均已显式设置 TTL');

  const errors = checks.filter((c) => !c.ok && c.level === 'error').length;
  const warnings = checks.filter((c) => !c.ok && c.level === 'warn').length;
  return { targetDir, fileCount: files.length, ok: errors === 0, errors, warnings, checks };
}

function runNegativeSelfTest() {
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), 'ops-telemetry-neg-'));
  try {
    fs.writeFileSync(
      path.join(sandbox, 'telemetry.js'),
      [
        'analytics.track("user_signup", { phone: user.phone, password: user.password });',
        'localStorage.setItem("site_views_pv", String(Number(localStorage.getItem("site_views_pv") || 0) + 1));',
        'await redis.set("session:user:1", JSON.stringify(payload));',
      ].join('\n'),
      'utf8',
    );
    fs.writeFileSync(
      path.join(sandbox, 'cleanup.sql'),
      'DELETE FROM audit_logs WHERE created_at < "2025-01-01";\n',
      'utf8',
    );
    fs.writeFileSync(
      path.join(sandbox, 'docker-compose.yml'),
      'services:\n  api:\n    image: node:22-alpine\n',
      'utf8',
    );

    const rep = auditOpsTelemetry(sandbox);
    const mustFail = [
      'no-pii-in-telemetry',
      'no-fake-telemetry-counter',
      'no-unbounded-bulk-delete',
      'docker-log-rotation',
      'redis-ttl-discipline',
    ];
    const missed = mustFail.filter((id) => {
      const item = rep.checks.find((c) => c.id === id);
      return !item || item.ok !== false;
    });
    return {
      ok: !rep.ok && missed.length === 0,
      expectedFailures: mustFail,
      caughtFailures: rep.checks.filter((c) => !c.ok).map((c) => c.id),
      missed,
    };
  } finally {
    fs.rmSync(sandbox, { recursive: true, force: true });
  }
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log('用法: node scripts/ops-telemetry-audit.mjs [--root <项目目录> | --dir <运维目录>] [--negative-test] [--json]');
    return;
  }
  if (opts.negativeTest) {
    const neg = runNegativeSelfTest();
    if (opts.json) {
      console.log(JSON.stringify(neg, null, 2));
    } else {
      console.log('\n=== ops-telemetry-audit 负向自测 ===');
      console.log(`预期拦截 (${neg.expectedFailures.length}): ${neg.expectedFailures.join(', ')}`);
      console.log(`实际拦截 (${neg.caughtFailures.length}): ${neg.caughtFailures.join(', ')}`);
      console.log(`结论: ${neg.ok ? 'PASS（5 类遥测与运维违规全部精准阻断）' : `FAIL（漏检: ${neg.missed.join(', ')}）`}\n`);
    }
    process.exit(neg.ok ? 0 : 1);
  }

  const targetDir = opts.dir || opts.root || process.cwd();
  if (!fs.existsSync(targetDir) || !fs.statSync(targetDir).isDirectory()) {
    const msg = `目录不存在: ${targetDir}`;
    if (opts.json) console.log(JSON.stringify({ ok: false, error: msg }));
    else console.error(`[ERROR] ${msg}`);
    process.exit(1);
  }

  const report = auditOpsTelemetry(targetDir);
  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log('\n=== ops-telemetry-and-hygiene 遥测合规与运维清理审计 ===');
    console.log(`目标目录: ${report.targetDir}（扫描 ${report.fileCount} 个文件）\n`);
    for (const c of report.checks) {
      const mark = c.ok ? '[OK]' : c.level === 'error' ? '[FAIL]' : '[WARN]';
      console.log(`${mark} ${c.name}: ${c.detail}`);
    }
    console.log(`\n汇总: 错误 ${report.errors} · 告警 ${report.warnings} · 结论 ${report.ok ? 'PASS' : 'BLOCKED'}\n`);
  }
  process.exit(report.ok ? 0 : 1);
}

main();
