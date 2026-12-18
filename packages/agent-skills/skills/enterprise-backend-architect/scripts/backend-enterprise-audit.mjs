#!/usr/bin/env node
/**
 * enterprise-backend-architect 企业级后端安全、契约与容错静态审计脚本（零 npm 依赖 ESM，Node >= 18）
 *
 * 检查项（6 项静态门禁）：
 *   1. no-sql-injection：拦截 SQL 字符串插值/拼接与 MyBatis ${...} 注入风险
 *   2. no-weak-crypto-and-hardcoded-auth：拦截密码上下文使用 MD5/SHA1 或代码中硬编码 JWT 签名密钥
 *   3. no-outbound-without-timeout：拦截无显式超时的 fetch / axios / requests / http.Get 出站调用
 *   4. no-unbounded-select-star：拦截无 LIMIT 上限的全字段 SELECT * FROM 查询
 *   5. no-secret-in-logs：拦截日志语句直接打印 password / secret / authorization / apiKey / refreshToken
 *   6. no-plaintext-captcha-or-eval：拦截响应直接回传明文验证码或后端使用 eval / new Function
 *
 * 用法：
 *   node scripts/backend-enterprise-audit.mjs --root <项目根目录> [--json]
 *   node scripts/backend-enterprise-audit.mjs --dir <后端源码目录> [--json]
 *   node scripts/backend-enterprise-audit.mjs --negative-test [--json]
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
const SOURCE_EXTS = new Set(['.js', '.mjs', '.cjs', '.ts', '.mts', '.py', '.go', '.java', '.rs', '.xml', '.sql']);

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

function collectSourceFiles(dir, out = [], depth = 0) {
  if (depth > 5 || !fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) {
      if (SKIP_DIRS.has(e.name) || e.name.startsWith('.')) continue;
      collectSourceFiles(path.join(dir, e.name), out, depth + 1);
    } else if (e.isFile() && SOURCE_EXTS.has(path.extname(e.name).toLowerCase())) {
      out.push(path.join(dir, e.name));
    }
  }
  return out;
}

function resolveTargetDir(opts) {
  if (opts.dir) return opts.dir;
  const base = opts.root || process.cwd();
  for (const sub of ['src', 'server', 'backend', 'app', 'internal']) {
    const candidate = path.join(base, sub);
    if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
      return candidate;
    }
  }
  return base;
}

export function auditBackendEnterprise(targetDir) {
  const checks = [];
  const add = (id, name, ok, level, detail) => checks.push({ id, name, ok, level, detail });

  const files = collectSourceFiles(targetDir);
  if (files.length === 0) {
    add('backend-files-present', '后端源码发现', false, 'error', `未在 ${targetDir} 检出支持的后端源码文件`);
    return { targetDir, fileCount: 0, ok: false, errors: 1, warnings: 0, checks };
  }

  const loaded = files.map((f) => ({
    file: path.relative(targetDir, f),
    ext: path.extname(f).toLowerCase(),
    content: fs.readFileSync(f, 'utf8'),
  }));

  const sqlHits = [];
  const cryptoAuthHits = [];
  const timeoutHits = [];
  const selectStarHits = [];
  const logSecretHits = [];
  const captchaEvalHits = [];

  for (const { file, ext, content } of loaded) {
    const lines = content.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const ln = lines[i];
      if (/audit-ignore/i.test(ln)) continue;
      const loc = `${file}:${i + 1}`;

      // 1. SQL injection via template/concat/f-string or MyBatis ${}
      if (/\b(?:SELECT|INSERT\s+INTO|UPDATE|DELETE\s+FROM)\b[^;]*(?:\$\{[^}]+\}|\+\s*(?:req\.|ctx\.|params\.|user|id\b))/i.test(ln)) {
        sqlHits.push(loc);
      } else if (/f["'][^"']*\b(?:SELECT|INSERT|UPDATE|DELETE)\b[^"']*\{[^}]+\}/i.test(ln)) {
        sqlHits.push(loc);
      } else if (ext === '.xml' && /\$\{[^}]+\}/.test(ln) && !/audit-ignore/i.test(ln)) {
        sqlHits.push(`${loc} (MyBatis \${})`);
      }

      // 2. Weak password hash or hardcoded JWT signing secret
      if (/(?:createHash\s*\(\s*['"](?:md5|sha1)['"]\)|hashlib\.(?:md5|sha1)\s*\()/i.test(ln) && /pass|pwd|password/i.test(lines.slice(Math.max(0, i - 1), i + 2).join(' '))) {
        cryptoAuthHits.push(`${loc} (弱密码哈希 MD5/SHA1)`);
      }
      if (/jwt\.sign\s*\([^)]*,\s*['"][^'"]{4,}['"]/.test(ln) || /\bJWT_SECRET\s*[:=]\s*['"][^'"]{4,}['"]/.test(ln)) {
        cryptoAuthHits.push(`${loc} (硬编码 JWT 签名密钥)`);
      }

      // 3. Outbound HTTP call missing timeout / signal
      if (/\b(?:fetch|axios\.(?:get|post|put|delete|request)|requests\.(?:get|post|put|delete)|http\.Get)\s*\(/.test(ln)) {
        const win = lines.slice(i, Math.min(lines.length, i + 4)).join(' ');
        if (!/\b(?:timeout|signal|AbortSignal|AbortController|WithTimeout|Timeout)\b/i.test(win)) {
          timeoutHits.push(loc);
        }
      }

      // 4. Unbounded SELECT * without LIMIT
      if (/\bSELECT\s+\*\s+FROM\b/i.test(ln)) {
        const win = lines.slice(i, Math.min(lines.length, i + 3)).join(' ');
        if (!/\bLIMIT\b/i.test(win)) {
          selectStarHits.push(loc);
        }
      }

      // 5. Logging sensitive fields directly
      if (/(?:console\.(?:log|info|warn|error)|logger\.(?:info|debug|warn|error)|logging\.(?:info|debug|warning|error)|log\.Print(?:f|ln)?)\s*\([^)]*\b(?:password|passwd|appSecret|jwtSecret|refreshToken|authorization|apiKey)\b/i.test(ln)) {
        logSecretHits.push(loc);
      }

      // 6. Plaintext captcha returned in API payload or dynamic eval/Function
      if (/(?:res\.json|return\s+\{)[^;\n]*\b(?:captchaCode|smsCode|verifyCode)\b/i.test(ln) && !/masked|redacted|false|null/i.test(ln)) {
        captchaEvalHits.push(`${loc} (响应疑似明文返回验证码)`);
      }
      if (/\b(?:eval|new\s+Function)\s*\(/.test(ln)) {
        captchaEvalHits.push(`${loc} (高危动态执行 eval/Function)`);
      }
    }
  }

  add('no-sql-injection', 'SQL 100% 参数化与零拼接注入门禁', sqlHits.length === 0, 'error', sqlHits.length ? `检出 SQL 拼接/插值风险: ${sqlHits.slice(0, 5).join(', ')}` : `已扫描 ${loaded.length} 个源码文件，0 处 SQL 拼接风险`);
  add('no-weak-crypto-and-hardcoded-auth', '强密码哈希与 JWT 密钥环境变量隔离', cryptoAuthHits.length === 0, 'error', cryptoAuthHits.length ? cryptoAuthHits.slice(0, 5).join('；') : '0 处弱哈希密码或硬编码 JWT 密钥');
  add('no-outbound-without-timeout', '外部 HTTP 出站调用强制超时约束', timeoutHits.length === 0, 'error', timeoutHits.length ? `缺少显式 timeout/signal 的出站调用: ${timeoutHits.slice(0, 5).join(', ')}` : '所有外部 HTTP 出站调用均具备显式超时控制');
  add('no-unbounded-select-star', '列表查询禁止无 LIMIT 的 SELECT * 全表拉取', selectStarHits.length === 0, 'error', selectStarHits.length ? `无边界 SELECT * 查询: ${selectStarHits.slice(0, 5).join(', ')}` : '0 处无 LIMIT 的 SELECT * 全表扫描');
  add('no-secret-in-logs', '结构化日志敏感字段零明文输出', logSecretHits.length === 0, 'error', logSecretHits.length ? `日志直接输出敏态变量: ${logSecretHits.slice(0, 5).join(', ')}` : '0 处日志输出明文密码/密钥/Token');
  add('no-plaintext-captcha-or-eval', '验证码零明文回传与禁用 eval/Function', captchaEvalHits.length === 0, 'error', captchaEvalHits.length ? captchaEvalHits.slice(0, 5).join('；') : '0 处验证码明文回传或动态 eval 调用');

  const errors = checks.filter((c) => !c.ok && c.level === 'error').length;
  const warnings = checks.filter((c) => !c.ok && c.level === 'warn').length;
  return { targetDir, fileCount: loaded.length, ok: errors === 0, errors, warnings, checks };
}

function runNegativeSelfTest() {
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), 'backend-ent-neg-'));
  try {
    fs.writeFileSync(
      path.join(sandbox, 'server.js'),
      [
        'import crypto from "node:crypto";',
        'const JWT_SECRET = "hardcoded-dev-secret-123";',
        'export async function badHandler(req, res, db) {',
        '  const pwdHash = crypto.createHash("md5").update(req.body.password).digest("hex");',
        '  const rows = await db.query(`SELECT * FROM orders WHERE user_id = ${req.params.id}`);',
        '  const upstream = await fetch("https://partner.example.com/pay");',
        '  console.log("login", req.body.password, pwdHash, upstream.status, JWT_SECRET);',
        '  eval(req.body.expr);',
        '  return res.json({ ok: true, smsCode: "839201", rows });',
        '}',
      ].join('\n'),
      'utf8',
    );
    const rep = auditBackendEnterprise(sandbox);
    const mustFail = [
      'no-sql-injection',
      'no-weak-crypto-and-hardcoded-auth',
      'no-outbound-without-timeout',
      'no-unbounded-select-star',
      'no-secret-in-logs',
      'no-plaintext-captcha-or-eval',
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
    console.log('用法: node scripts/backend-enterprise-audit.mjs [--root <项目目录> | --dir <后端源码目录>] [--negative-test] [--json]');
    return;
  }
  if (opts.negativeTest) {
    const neg = runNegativeSelfTest();
    if (opts.json) {
      console.log(JSON.stringify(neg, null, 2));
    } else {
      console.log('\n=== backend-enterprise-audit 负向自测 ===');
      console.log(`预期拦截 (${neg.expectedFailures.length}): ${neg.expectedFailures.join(', ')}`);
      console.log(`实际拦截 (${neg.caughtFailures.length}): ${neg.caughtFailures.join(', ')}`);
      console.log(`结论: ${neg.ok ? 'PASS（6 类后端安全/契约违规全部精准阻断）' : `FAIL（漏检: ${neg.missed.join(', ')}）`}\n`);
    }
    process.exit(neg.ok ? 0 : 1);
  }

  const targetDir = resolveTargetDir(opts);
  if (!fs.existsSync(targetDir) || !fs.statSync(targetDir).isDirectory()) {
    const msg = `目录不存在: ${targetDir}`;
    if (opts.json) console.log(JSON.stringify({ ok: false, error: msg }));
    else console.error(`[ERROR] ${msg}`);
    process.exit(1);
  }

  const report = auditBackendEnterprise(targetDir);
  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log('\n=== enterprise-backend-architect 后端安全与契约静态审计 ===');
    console.log(`目标目录: ${report.targetDir}（扫描 ${report.fileCount} 个源码文件）\n`);
    for (const c of report.checks) {
      const mark = c.ok ? '[OK]' : c.level === 'error' ? '[FAIL]' : '[WARN]';
      console.log(`${mark} ${c.name}: ${c.detail}`);
    }
    console.log(`\n汇总: 错误 ${report.errors} · 告警 ${report.warnings} · 结论 ${report.ok ? 'PASS' : 'BLOCKED'}\n`);
  }
  process.exit(report.ok ? 0 : 1);
}

main();
