#!/usr/bin/env node
/**
 * multi-provider-architect 配置审计与降级链能力交集校验脚本（零依赖 ESM，Node >= 18）
 *
 * 检查项（5 项核心架构门禁）：
 *   1. provider-registry：providers 列表非空、ID 唯一、routing.defaultOrder 全部指向已声明供应商
 *   2. capability-tiers：至少存在 1 个已启用的 Level 1（本地零外部依赖）兜底供应商，确保外源挂掉时核心闭环不断
 *   3. external-write-guard：当 routing.allowExternalWrite === false（默认）时，外部供应商 writeMode 必须为 disabled
 *   4. secret-isolation：严禁在配置中内联明文 apiKey / token / secret（必须改用 apiKeyEnv 引用环境变量）
 *   5. capability-intersection：计算每条 fallbackChains（或默认路由链）的真实能力交集（数值取 min，能力集取交集）；
 *      若声明了 declaredCapabilities / declaredContextWindow / declaredMaxOutputTokens 超出交集，直接阻断失败
 *
 * 用法：
 *   node scripts/provider-config-audit.mjs --root <项目根目录> [--json]
 *   node scripts/provider-config-audit.mjs --config <providers.json> [--json]
 *   node scripts/provider-config-audit.mjs --negative-test [--json]
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const LOCAL_KINDS = new Set(['hrain', 'scale-brain', 'local', 'sqlite', 'memory', 'memloom', 'builtin']);
const INLINE_SECRET_KEYS = new Set(['apikey', 'api_key', 'token', 'secret', 'password', 'accesstoken', 'access_token', 'privatekey', 'private_key']);
const SECRET_VALUE_RE = /\b(?:sk-[A-Za-z0-9_-]{12,}|lmh_ak_[A-Za-z0-9_-]{8,}|ghp_[A-Za-z0-9_-]{16,}|Bearer\s+\S{12,})\b/;

function parseArgs(argv) {
  const opts = { root: '', config: '', json: false, negativeTest: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') opts.help = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--negative-test') opts.negativeTest = true;
    else if (a === '--root' && argv[i + 1]) opts.root = path.resolve(argv[++i]);
    else if (a.startsWith('--root=')) opts.root = path.resolve(a.slice('--root='.length));
    else if (a === '--config' && argv[i + 1]) opts.config = path.resolve(argv[++i]);
    else if (a.startsWith('--config=')) opts.config = path.resolve(a.slice('--config='.length));
  }
  return opts;
}

function isLocalProvider(p) {
  if (p.tier === 'L1' || p.tier === 1 || p.local === true) return true;
  if (p.tier === 'L3' || p.tier === 3 || p.local === false) return false;
  const kind = String(p.kind || '').toLowerCase();
  if (LOCAL_KINDS.has(kind)) return true;
  if (p.endpoint && /^https?:\/\//i.test(String(p.endpoint)) && !/^https?:\/\/(?:127\.0\.0\.1|localhost)(?::|\/|$)/i.test(String(p.endpoint))) {
    return false;
  }
  return false;
}

function normalizeCapabilities(raw) {
  if (Array.isArray(raw)) {
    return new Set(raw.map(x => String(x).trim()).filter(Boolean));
  }
  if (raw && typeof raw === 'object') {
    const out = new Set();
    for (const [k, v] of Object.entries(raw)) {
      if (v === true) out.add(k);
    }
    return out;
  }
  return new Set();
}

export function computeChainIntersection(members) {
  if (!members.length) {
    return { capabilities: [], contextWindow: null, maxOutputTokens: null };
  }
  let capSet = normalizeCapabilities(members[0].capabilities);
  for (let i = 1; i < members.length; i++) {
    const next = normalizeCapabilities(members[i].capabilities);
    capSet = new Set([...capSet].filter(c => next.has(c)));
  }

  const ctxVals = members.map(m => m.contextWindow).filter(v => typeof v === 'number' && Number.isFinite(v) && v > 0);
  const outVals = members.map(m => m.maxOutputTokens).filter(v => typeof v === 'number' && Number.isFinite(v) && v > 0);

  return {
    capabilities: [...capSet].sort(),
    contextWindow: ctxVals.length === members.length ? Math.min(...ctxVals) : null,
    maxOutputTokens: outVals.length === members.length ? Math.min(...outVals) : null
  };
}

function scanInlineSecrets(obj, trail = '', hits = []) {
  if (!obj || typeof obj !== 'object') return hits;
  if (Array.isArray(obj)) {
    obj.forEach((v, i) => scanInlineSecrets(v, `${trail}[${i}]`, hits));
    return hits;
  }
  for (const [k, v] of Object.entries(obj)) {
    const keyPath = trail ? `${trail}.${k}` : k;
    const low = k.toLowerCase();
    if (INLINE_SECRET_KEYS.has(low) && typeof v === 'string' && v.trim().length > 0) {
      hits.push(`${keyPath} (请改用 apiKeyEnv 引用环境变量)`);
    } else if (typeof v === 'string' && SECRET_VALUE_RE.test(v)) {
      hits.push(`${keyPath} (检测到疑似明文密钥模式)`);
    } else if (v && typeof v === 'object') {
      scanInlineSecrets(v, keyPath, hits);
    }
  }
  return hits;
}

export function auditProviderConfig(config, sourcePath = '') {
  const checks = [];
  const add = (id, name, ok, level, detail) => checks.push({ id, name, ok, level, detail });

  const providers = Array.isArray(config?.providers) ? config.providers : [];
  const routing = config?.routing && typeof config.routing === 'object' ? config.routing : {};

  // 1. Registry & routing integrity
  const byId = new Map();
  const dupIds = [];
  for (const p of providers) {
    if (!p || !p.id) continue;
    if (byId.has(p.id)) dupIds.push(p.id);
    byId.set(p.id, p);
  }
  const order = Array.isArray(routing.defaultOrder) ? routing.defaultOrder : [];
  const unknownOrderIds = order.filter(id => !byId.has(id));
  const regIssues = [];
  if (providers.length === 0) regIssues.push('providers 数组为空');
  if (dupIds.length) regIssues.push(`重复 provider id: ${dupIds.join(', ')}`);
  if (unknownOrderIds.length) regIssues.push(`routing.defaultOrder 引用了未声明供应商: ${unknownOrderIds.join(', ')}`);
  add(
    'provider-registry',
    '供应商注册表与路由引用完整性',
    regIssues.length === 0,
    'error',
    regIssues.length ? regIssues.join('；') : `已注册 ${providers.length} 个供应商，路由顺序 引用全部有效`
  );

  // 2. Capability Tier L1 local fallback check
  const enabledProviders = providers.filter(p => p && p.enabled !== false);
  const localEnabled = enabledProviders.filter(isLocalProvider);
  add(
    'capability-tiers',
    'Capability Tier L1 本地独立闭环兜底',
    localEnabled.length > 0,
    'error',
    localEnabled.length > 0
      ? `已具备 ${localEnabled.length} 个 L1 本地兜底供应商：${localEnabled.map(p => p.id).join(', ')}`
      : '缺少已启用的 L1 本地零外源依赖兜底供应商（外源不可用时核心链路将中断）'
  );

  // 3. External write safety guard
  const allowExtWrite = routing.allowExternalWrite === true;
  const unsafeWriters = [];
  if (!allowExtWrite) {
    for (const p of enabledProviders) {
      if (!isLocalProvider(p) && p.writeMode && p.writeMode !== 'disabled') {
        unsafeWriters.push(`${p.id}(writeMode=${p.writeMode})`);
      }
    }
  }
  add(
    'external-write-guard',
    '外部供应商默认只读写保护',
    unsafeWriters.length === 0,
    'error',
    unsafeWriters.length
      ? `allowExternalWrite=false 但以下外源开启了写入：${unsafeWriters.join(', ')}`
      : (allowExtWrite ? '已显式启用 allowExternalWrite=true' : '全部外部供应商均保持 writeMode=disabled')
  );

  // 4. Secret isolation (no plaintext inline secrets)
  const secretHits = scanInlineSecrets(config);
  add(
    'secret-isolation',
    '凭据隔离（禁止明文内联密钥）',
    secretHits.length === 0,
    'error',
    secretHits.length ? `发现明文凭据风险：${secretHits.join('；')}` : '0 处内联明文凭据（全部走环境变量或免 Key）'
  );

  // 5. Fallback chain capability intersection honesty
  const chains = [];
  if (Array.isArray(config?.fallbackChains) && config.fallbackChains.length > 0) {
    for (const ch of config.fallbackChains) chains.push(ch);
  } else if (order.length > 0) {
    chains.push({ id: 'default-routing', members: order });
  } else if (enabledProviders.length > 0) {
    chains.push({ id: 'enabled-providers', members: enabledProviders.map(p => p.id) });
  }

  const chainReports = [];
  const overclaims = [];
  for (const ch of chains) {
    const memberIds = Array.isArray(ch.members) ? ch.members : [];
    const missingMembers = memberIds.filter(id => !byId.has(id));
    if (missingMembers.length) {
      overclaims.push(`链 ${ch.id || 'unnamed'} 包含未知成员: ${missingMembers.join(', ')}`);
      continue;
    }
    const memberObjs = memberIds.map(id => byId.get(id)).filter(Boolean);
    const honest = computeChainIntersection(memberObjs);
    const honestSet = new Set(honest.capabilities);

    if (ch.declaredCapabilities) {
      const declared = [...normalizeCapabilities(ch.declaredCapabilities)];
      const inflated = declared.filter(c => !honestSet.has(c));
      if (inflated.length) {
        overclaims.push(`链 ${ch.id} 夸大能力 [${inflated.join(', ')}]（真实交集仅 [${honest.capabilities.join(', ')}]）`);
      }
    }
    if (typeof ch.declaredContextWindow === 'number' && honest.contextWindow !== null && ch.declaredContextWindow > honest.contextWindow) {
      overclaims.push(`链 ${ch.id} 夸大 contextWindow=${ch.declaredContextWindow}（成员最小值为 ${honest.contextWindow}）`);
    }
    if (typeof ch.declaredMaxOutputTokens === 'number' && honest.maxOutputTokens !== null && ch.declaredMaxOutputTokens > honest.maxOutputTokens) {
      overclaims.push(`链 ${ch.id} 夸大 maxOutputTokens=${ch.declaredMaxOutputTokens}（成员最小值为 ${honest.maxOutputTokens}）`);
    }

    chainReports.push({
      id: ch.id || 'unnamed',
      members: memberIds,
      honestIntersection: honest
    });
  }

  add(
    'capability-intersection',
    '降级链能力交集诚实性校验',
    overclaims.length === 0,
    'error',
    overclaims.length
      ? overclaims.join('；')
      : `已计算 ${chainReports.length} 条链真实交集（例：${chainReports[0]?.id || '-'} -> [${(chainReports[0]?.honestIntersection?.capabilities || []).join(', ')}]）`
  );

  const errors = checks.filter(c => !c.ok && c.level === 'error').length;
  const warnings = checks.filter(c => !c.ok && c.level === 'warn').length;
  return { sourcePath, ok: errors === 0, errors, warnings, chains: chainReports, checks };
}

function runNegativeSelfTest() {
  const fakeSecret = 'sk-' + 'livefixture0123456789abcdef';
  const badConfig = {
    version: '1.0',
    routing: {
      mode: 'external-first',
      defaultOrder: ['primary-llm', 'ghost-provider'],
      allowExternalWrite: false
    },
    providers: [
      {
        id: 'primary-llm',
        kind: 'custom-http',
        tier: 'L3',
        enabled: true,
        priority: 100,
        endpoint: 'https://api.example.com/v1',
        apiKey: fakeSecret,
        writeMode: 'enabled',
        contextWindow: 200000,
        maxOutputTokens: 16384,
        capabilities: ['chat', 'vision', 'tools']
      },
      {
        id: 'primary-llm',
        kind: 'custom-http',
        tier: 'L3',
        enabled: true,
        priority: 80,
        endpoint: 'https://backup.example.com/v1',
        writeMode: 'disabled',
        contextWindow: 32000,
        maxOutputTokens: 4096,
        capabilities: ['chat']
      },
      {
        id: 'backup-llm',
        kind: 'custom-http',
        tier: 'L3',
        enabled: true,
        priority: 50,
        endpoint: 'https://backup2.example.com/v1',
        writeMode: 'disabled',
        contextWindow: 32000,
        maxOutputTokens: 4096,
        capabilities: ['chat']
      }
    ],
    fallbackChains: [
      {
        id: 'main-chat',
        members: ['primary-llm', 'backup-llm'],
        declaredCapabilities: ['chat', 'vision'],
        declaredContextWindow: 200000,
        declaredMaxOutputTokens: 16384
      }
    ]
  };

  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), 'mpa-neg-'));
  try {
    const cfgPath = path.join(sandbox, 'bad-providers.json');
    fs.writeFileSync(cfgPath, JSON.stringify(badConfig, null, 2), 'utf8');
    const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    const rep = auditProviderConfig(parsed, cfgPath);
    const mustFail = [
      'provider-registry',
      'capability-tiers',
      'external-write-guard',
      'secret-isolation',
      'capability-intersection'
    ];
    const missed = mustFail.filter(id => {
      const c = rep.checks.find(x => x.id === id);
      return !c || c.ok !== false;
    });
    return {
      ok: !rep.ok && missed.length === 0,
      expectedFailures: mustFail,
      caughtFailures: rep.checks.filter(c => !c.ok).map(c => c.id),
      missed
    };
  } finally {
    fs.rmSync(sandbox, { recursive: true, force: true });
  }
}

function resolveConfigFile(opts) {
  if (opts.config) return opts.config;
  const base = opts.root || process.cwd();
  const candidates = [
    path.join(base, '.scale', 'memory-providers.json'),
    path.join(base, 'memory-providers.json'),
    path.join(base, 'providers.json')
  ];
  return candidates.find(p => fs.existsSync(p)) || '';
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log('用法: node scripts/provider-config-audit.mjs [--root <项目目录>] [--config <providers.json>] [--negative-test] [--json]');
    return;
  }

  if (opts.negativeTest) {
    const neg = runNegativeSelfTest();
    if (opts.json) {
      console.log(JSON.stringify(neg, null, 2));
    } else {
      console.log('\n=== provider-config-audit 负向自测 ===');
      console.log(`预期拦截 (${neg.expectedFailures.length}): ${neg.expectedFailures.join(', ')}`);
      console.log(`实际拦截 (${neg.caughtFailures.length}): ${neg.caughtFailures.join(', ')}`);
      console.log(`结论: ${neg.ok ? 'PASS（5 类架构违规配置全部精准阻断）' : `FAIL（漏检: ${neg.missed.join(', ')}）`}\n`);
    }
    process.exit(neg.ok ? 0 : 1);
  }

  const cfgPath = resolveConfigFile(opts);
  if (!cfgPath || !fs.existsSync(cfgPath)) {
    const msg = `未找到多供应商配置文件（可用 --config 指定路径）`;
    if (opts.json) console.log(JSON.stringify({ ok: false, error: msg }));
    else console.error(`[ERROR] ${msg}`);
    process.exit(1);
  }

  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  } catch (err) {
    const msg = `JSON 解析失败 (${cfgPath}): ${err.message}`;
    if (opts.json) console.log(JSON.stringify({ ok: false, error: msg }));
    else console.error(`[ERROR] ${msg}`);
    process.exit(1);
  }

  const report = auditProviderConfig(parsed, cfgPath);
  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`\n=== multi-provider-architect 配置与能力交集审计 ===\n配置文件: ${report.sourcePath}\n`);
    for (const c of report.checks) {
      const mark = c.ok ? '[OK]' : (c.level === 'error' ? '[FAIL]' : '[WARN]');
      console.log(`${mark} ${c.name}: ${c.detail}`);
    }
    if (report.chains.length) {
      console.log('\n降级链真实能力交集:');
      for (const ch of report.chains) {
        const hi = ch.honestIntersection;
        console.log(`  - ${ch.id} (${ch.members.join(' -> ')}): capabilities=[${hi.capabilities.join(', ')}]${hi.contextWindow ? `, ctx=${hi.contextWindow}` : ''}${hi.maxOutputTokens ? `, maxOut=${hi.maxOutputTokens}` : ''}`);
      }
    }
    console.log(`\n汇总: 错误 ${report.errors} · 告警 ${report.warnings} · 结论 ${report.ok ? 'PASS' : 'BLOCKED'}\n`);
  }
  process.exit(report.ok ? 0 : 1);
}

main();
