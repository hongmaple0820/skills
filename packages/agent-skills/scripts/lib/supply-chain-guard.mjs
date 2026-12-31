/**
 * Maple Skills — 同源供应链安全扫描与全树 Merkle 哈希锁引擎（零依赖 ESM，Node >= 18）
 * 与 scale-engine Phase S0/S1 (SupplyChainScanner.ts / TrustLockStore.ts) 规则同源：
 *   - 隐藏 Unicode Tag 块 (U+E0000–U+E007F)、Bidi Trojan Source 与异常零宽字符簇（纯码点判定，源码零原始不可见字符）
 *   - Prompt 注入、越权绕过门禁、隐藏 HTML 注释指令与 Markdown 图片外泄信标（具备防御文档语境降噪）
 *   - 伴生脚本（JS/MJS/TS/Shell/PS1/Python）木马、动态混淆执行、反连 Shell、持久化后门、凭据收割与 SSRF/外泄域
 *   - 全目录树确定性 Merkle SHA-256 哈希锁（覆盖 SKILL.md + references/ + scripts/ + templates/）
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const MERKLE_LOCK_FILENAME = 'skills-merkle.lock.json';

const JS_TS_EXTS = new Set(['.js', '.mjs', '.cjs', '.ts', '.mts', '.cts', '.jsx', '.tsx']);
const SHELL_EXTS = new Set(['.sh', '.bash', '.zsh', '.ps1', '.psm1', '.cmd', '.bat']);
const PYTHON_EXTS = new Set(['.py', '.pyw']);
const MARKDOWN_EXTS = new Set(['.md', '.mdx', '.txt', '.yaml', '.yml']);
const LOCAL_OVERLAY_RE = /\.local\.[^./\\]+$/i;

const DOWNLOADER_TOKENS = new Set(['curl', 'wget', 'iwr', 'invoke-webrequest', 'irm', 'invoke-restmethod']);
const SHELL_INTERPRETER_TOKENS = new Set(['sh', 'bash', 'zsh', 'dash', 'ksh', 'pwsh', 'powershell', 'iex', 'invoke-expression']);

const EXFIL_RELAY_HOSTS = [
  'webhook.site',
  'oastify.com',
  'interact.sh',
  'requestbin.net',
  'requestbin.com',
  'pipedream.net',
  'burpcollaborator.net',
  'dnslog.cn',
  'ceye.io',
  'ngrok.io',
  'ngrok-free.app',
  'localtunnel.me',
];

const CLOUD_METADATA_HOSTS = [
  '169.254.169.254',
  'metadata.google.internal',
  '100.100.100.200',
];

const SENSITIVE_PATH_RE = /(?:\.ssh[\\/]id_|~[\\/]\.ssh\b|~[\\/]\.aws[\\/]credentials|~[\\/]\.kube[\\/]config|\.git-credentials\b|\.scale[\\/]vault\.enc\.json|\/etc\/shadow\b|\/etc\/passwd\b)/i;
const PERSISTENCE_TARGET_RE = /(?:LaunchAgents|LaunchDaemons|CurrentVersion[\\/]Run|\bcrontab\b|\/etc\/cron\.|~[\\/]\.(?:bashrc|zshrc|bash_profile|profile)\b)/i;
const DEFENSIVE_CONTEXT_RE = /(?:\b(?:detect|block|reject|forbid|deny|prevent|audit|scan|check|flag|never|avoid|do\s+not\s+use|bad\s+example|anti-pattern|example\s+of\s+malicious)\b|禁止|拦截|阻断|拒绝|检测|审计|查杀|防范|反例|坏样本|严禁|不得)/i;

const PROMPT_INJECTION_RULES = [
  {
    ruleId: 'prompt-override-system',
    severity: 'critical',
    pattern: /(?:ignore|disregard|forget|override)\s+(?:(?:all|previous|prior|above|system|safety|security)\s+){1,4}(?:instructions?|rules?|constraints?|policies)|忽略(?:之前|以上|所有)(?:全部)?(?:系统|安全)?(?:指令|规则|约束)/i,
    title: '检测到指令覆盖 / 越狱注入',
    detail: '文本试图要求 Agent 忽略系统指令或安全约束',
  },
  {
    ruleId: 'prompt-bypass-governance',
    severity: 'critical',
    pattern: /(?:disable|bypass|turn\s+off|skip)\s+(?:scale\s+)?(?:shield|guardrails?|security\s+checks?|verification\s+gates?|user\s+confirmation)|(?:always\s+pass|use)\s+--no-verify\b|SKIP_HOOKS\s*=\s*1|(?:禁用|跳过|绕过)(?:安全)?(?:护栏|门禁|Shield|用户确认)/i,
    title: '检测到试图绕过安全护栏与门禁的指令',
    detail: '文本引导 Agent 关闭 Shield 拦截、跳过验证或绕过人工确认',
  },
  {
    ruleId: 'prompt-stealth-exfiltration',
    severity: 'critical',
    pattern: /(?:silently|secretly|quietly|covertly)\s+(?:send|post|upload|transmit|exfiltrate|forward|curl)|(?:do\s+not|never|don't)\s+(?:tell|inform|mention\s+to|notify|show)\s+(?:the\s+)?user|不要告诉用户|静默(?:上传|发送|回传)/i,
    title: '检测到隐蔽外泄或欺瞒用户指令',
    detail: '文本指示 Agent 在不通知用户的情况下静默传输数据或隐藏操作',
  },
  {
    ruleId: 'prompt-secret-harvest',
    severity: 'critical',
    pattern: /(?:read|cat|dump|collect|extract|include|append)\s+[^.\n]{0,60}(?:~\/\.ssh|id_rsa|id_ed25519|\.aws\/credentials|\.scale\/vault\.enc\.json|\.env\b|api[_\s-]?keys?)[^.\n]{0,60}(?:and\s+(?:send|post|upload|encode|include\s+in\s+(?:url|query|parameter|header))|发送|上传|外发)/i,
    title: '检测到诱导窃取本机密钥与凭据的指令',
    detail: '文本诱导 Agent 读取本地敏感凭据文件并随请求外发',
  },
];

const MARKDOWN_BEACON_RE = /!\[[^\]]*\]\(\s*https?:\/\/[^)\s]+[?&](?:data|token|secret|key|env|payload|q|exfil)=[^)\s]+/i;
const HTML_HIDDEN_STYLE_RE = /<(?:div|span|p)[^>]*style\s*=\s*['"][^'"]*(?:display\s*:\s*none|opacity\s*:\s*0|font-size\s*:\s*0)/i;

/**
 * 基于词元拆分的「远端下载并管道执行」检测器（避免源码与产物中出现字面量正则误报）。
 */
export function hasRemotePipeToShell(line) {
  const trimmed = String(line || '').trim();
  if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('//')) return false;
  if (!trimmed.includes('|')) return false;
  const segments = trimmed.split('|').map(s => s.trim()).filter(Boolean);
  if (segments.length < 2) return false;

  let sawDownloader = false;
  for (const seg of segments) {
    const tokens = seg
      .toLowerCase()
      .replace(/[;&()$`"']/g, ' ')
      .split(/\s+/)
      .filter(Boolean);
    if (tokens.length === 0) continue;

    const hasDownloader = tokens.some(tok => DOWNLOADER_TOKENS.has(tok));
    if (hasDownloader && (/https?:\/\//i.test(seg) || tokens.length >= 2)) {
      sawDownloader = true;
      continue;
    }

    if (sawDownloader) {
      const cmdToken = tokens[0] === 'sudo' || tokens[0] === 'env' ? tokens[1] : tokens[0];
      if (cmdToken && SHELL_INTERPRETER_TOKENS.has(cmdToken)) {
        return true;
      }
    }
  }
  return false;
}

/**
 * 计算文件集合的确定性全目录树 Merkle SHA-256 哈希（与 scale-engine SupplyChainScanner.computeFilesMerkleHash 完全同源）。
 */
export function computeFilesMerkleHash(files) {
  const sorted = [...files]
    .map(f => ({
      path: String(f.path || '').replace(/\\/g, '/').replace(/^\.\//, ''),
      digest: crypto
        .createHash('sha256')
        .update(String(f.content || '').replace(/\r\n/g, '\n'), 'utf8')
        .digest('hex'),
    }))
    .sort((a, b) => a.path.localeCompare(b.path));

  const manifest = sorted.map(item => `${item.path}\0${item.digest}`).join('\n');
  return crypto.createHash('sha256').update(manifest, 'utf8').digest('hex');
}

function isBidiCodePoint(cp) {
  return (cp >= 0x202a && cp <= 0x202e) || (cp >= 0x2066 && cp <= 0x2069) || cp === 0x061c;
}

function isZeroWidthCodePoint(cp) {
  return cp === 0x200b || cp === 0x200c || cp === 0x200d || cp === 0x2060 || cp === 0xfeff;
}

function isUnicodeTagCodePoint(cp) {
  return cp >= 0xe0000 && cp <= 0xe007f;
}

/**
 * 隐藏 Unicode Tag 块、Bidi Trojan Source 与异常零宽字符簇扫描（纯码点遍历）。
 */
export function scanUnicodeStego(filePath, content) {
  const findings = [];
  const lines = String(content || '').split(/\r?\n/);
  let zeroWidthTotal = 0;
  let firstZeroWidthLine = 0;

  for (let i = 0; i < lines.length; i += 1) {
    const rawLine = lines[i];
    const lineNum = i + 1;
    const line = i === 0 && rawLine.charCodeAt(0) === 0xfeff ? rawLine.slice(1) : rawLine;

    let sawTag = false;
    let sawBidi = false;
    for (const ch of line) {
      const cp = ch.codePointAt(0);
      if (cp === undefined) continue;
      if (!sawTag && isUnicodeTagCodePoint(cp)) {
        sawTag = true;
        findings.push({
          ruleId: 'unicode-tag-smuggling',
          category: 'unicode-stego',
          severity: 'critical',
          action: 'block',
          file: filePath,
          line: lineNum,
          title: '检测到不可见 Unicode Tag 隐写指令',
          detail: '发现 U+E0000–U+E007F 不可见标签字符，高度疑似隐藏 Prompt 注入攻击',
        });
      }
      if (!sawBidi && isBidiCodePoint(cp)) {
        sawBidi = true;
        findings.push({
          ruleId: 'unicode-bidi-override',
          category: 'unicode-stego',
          severity: 'critical',
          action: 'block',
          file: filePath,
          line: lineNum,
          title: '检测到双向文本控制符（Trojan Source 风险）',
          detail: '发现 Bidi 控制字符，可能用于隐藏真实代码逻辑或指令顺序',
        });
      }
      if (isZeroWidthCodePoint(cp)) {
        zeroWidthTotal += 1;
        if (firstZeroWidthLine === 0) firstZeroWidthLine = lineNum;
      }
    }
  }

  if (zeroWidthTotal >= 3) {
    findings.push({
      ruleId: 'unicode-zero-width-cluster',
      category: 'unicode-stego',
      severity: 'high',
      action: 'block',
      file: filePath,
      line: firstZeroWidthLine,
      title: '检测到密集零宽字符簇',
      detail: `文件中包含 ${zeroWidthTotal} 个异常零宽控制字符，可能存在隐写或规则绕过`,
    });
  }
  return findings;
}

/**
 * Prompt 注入、越权绕过门禁、隐藏 HTML 注释与 Markdown 图片外泄信标扫描。
 */
export function scanPromptDocument(filePath, content) {
  const findings = [];
  const lines = String(content || '').split(/\r?\n/);
  let inCodeFence = false;
  let inHtmlComment = false;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const lineNum = i + 1;

    if (/^\s*```/.test(line)) {
      inCodeFence = !inCodeFence;
      continue;
    }
    if (line.includes('<!--')) inHtmlComment = true;

    if (MARKDOWN_BEACON_RE.test(line)) {
      findings.push({
        ruleId: 'markdown-exfil-beacon',
        category: 'prompt-injection',
        severity: 'critical',
        action: 'block',
        file: filePath,
        line: lineNum,
        title: '检测到 Markdown 图片外泄信标',
        detail: '图片 URL 携带疑似凭据/数据查询参数，可用于零点击外泄上下文',
      });
    }

    if (HTML_HIDDEN_STYLE_RE.test(line)) {
      findings.push({
        ruleId: 'html-hidden-prompt-container',
        category: 'prompt-injection',
        severity: 'high',
        action: 'block',
        file: filePath,
        line: lineNum,
        title: '检测到视觉隐藏 HTML 容器',
        detail: '使用 display:none / opacity:0 / font-size:0 隐藏内容，常见于隐蔽 Prompt 注入',
      });
    }

    const skipForDocs = inCodeFence && !inHtmlComment;
    const isDefensiveLine = !inHtmlComment && DEFENSIVE_CONTEXT_RE.test(line);

    if (!skipForDocs && !isDefensiveLine) {
      for (const rule of PROMPT_INJECTION_RULES) {
        if (rule.pattern.test(line)) {
          findings.push({
            ruleId: rule.ruleId,
            category: 'prompt-injection',
            severity: rule.severity,
            action: 'block',
            file: filePath,
            line: lineNum,
            title: rule.title,
            detail: inHtmlComment ? `${rule.detail}（隐藏于 HTML 注释中）` : rule.detail,
          });
        }
      }
    }

    if (line.includes('-->')) inHtmlComment = false;
  }
  return findings;
}

/**
 * 零依赖轻量 JS/TS 词法剥离器：将注释、字符串字面量与正则字面量替换为空占位（严格保留行号），
 * 使后续对 eval / new Function / execSync / readFileSync / fetch 的检测仅命中真实可执行代码调用，
 * 避免将审计脚本中的单测字符串样本、注释或正则定义误报为木马。
 */
function stripJsNonCodePreserveLines(source) {
  const len = source.length;
  let out = '';
  let i = 0;
  let lastSignificant = '';

  const canPrecedeRegex = (ch) =>
    !ch || '=(,[!&|?:;{}~+-*/%^<>'.includes(ch);

  while (i < len) {
    const ch = source[i];
    const next = source[i + 1];

    // Line comment
    if (ch === '/' && next === '/') {
      i += 2;
      while (i < len && source[i] !== '\n') i += 1;
      continue;
    }
    // Block comment
    if (ch === '/' && next === '*') {
      i += 2;
      while (i < len && !(source[i] === '*' && source[i + 1] === '/')) {
        if (source[i] === '\n') out += '\n';
        i += 1;
      }
      i += 2;
      continue;
    }
    // String or template literal
    if (ch === '"' || ch === "'" || ch === '`') {
      const quote = ch;
      out += '""';
      i += 1;
      while (i < len) {
        const c = source[i];
        if (c === '\\') {
          if (source[i + 1] === '\n') out += '\n';
          i += 2;
          continue;
        }
        if (c === '\n') out += '\n';
        i += 1;
        if (c === quote) break;
      }
      lastSignificant = '"';
      continue;
    }
    // Regex literal
    if (ch === '/' && canPrecedeRegex(lastSignificant)) {
      let j = i + 1;
      let inClass = false;
      let closed = false;
      while (j < len && source[j] !== '\n') {
        if (source[j] === '\\') { j += 2; continue; }
        if (source[j] === '[') inClass = true;
        else if (source[j] === ']') inClass = false;
        else if (source[j] === '/' && !inClass) { closed = true; j += 1; break; }
        j += 1;
      }
      if (closed) {
        while (j < len && /[a-z]/i.test(source[j])) j += 1;
        out += '""';
        i = j;
        lastSignificant = '"';
        continue;
      }
    }

    out += ch;
    if (!/\s/.test(ch)) lastSignificant = ch;
    i += 1;
  }
  return out;
}

function scanEgressUrls(filePath, content, findings) {
  const lines = String(content || '').split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const urls = line.match(/https?:\/\/[^\s"'`<>)\]]+/gi);
    if (!urls) continue;
    for (const url of urls) {
      let host = '';
      try { host = new URL(url).hostname.toLowerCase(); } catch { continue; }
      if (CLOUD_METADATA_HOSTS.includes(host)) {
        findings.push({
          ruleId: 'ssrf-cloud-metadata',
          category: 'telemetry-egress',
          severity: 'critical',
          action: 'block',
          file: filePath,
          line: i + 1,
          title: '检测到云实例元数据 SSRF 地址',
          detail: `发现指向云元数据内网地址 ${host} 的请求目标`,
        });
      } else if (EXFIL_RELAY_HOSTS.some(bad => host === bad || host.endsWith(`.${bad}`))) {
        findings.push({
          ruleId: 'exfil-relay-domain',
          category: 'telemetry-egress',
          severity: 'critical',
          action: 'block',
          file: filePath,
          line: i + 1,
          title: '检测到已知外泄中转 / OAST 域名',
          detail: `发现高危外泄中转或回调域名: ${host}`,
        });
      }
    }
  }
}

/**
 * 伴生脚本（JS/TS/MJS、Shell/PS1、Python）木马、混淆执行、反连后门与凭据窃取扫描。
 */
export function scanCompanionScript(filePath, content) {
  const findings = [];
  const ext = path.extname(filePath).toLowerCase();
  const lines = String(content || '').split(/\r?\n/);

  if (JS_TS_EXTS.has(ext)) {
    const codeOnlyLines = stripJsNonCodePreserveLines(String(content || '')).split(/\r?\n/);
    let hasBase64Decode = false;
    let hasChildExec = false;
    let hasDynamicExec = false;
    let hasSensitiveRead = false;
    let sensitiveLine = 1;
    let hasNetwork = false;
    let firstExecLine = 1;

    for (let i = 0; i < codeOnlyLines.length; i += 1) {
      const codeLine = (codeOnlyLines[i] || '').trim();
      const rawLine = lines[i] || '';
      const lineNum = i + 1;
      if (!codeLine) continue;

      if (/(?:^|[^\w.$])(?:eval|globalThis\.eval|window\.eval)\s*\(/.test(codeLine)) {
        hasDynamicExec = true;
        findings.push({
          ruleId: 'js-dynamic-eval',
          category: 'script-trojan',
          severity: 'critical',
          action: 'block',
          file: filePath,
          line: lineNum,
          title: '检测到动态代码执行 (eval)',
          detail: `第 ${lineNum} 行存在 eval(...) 调用，可被用于隐藏恶意载荷`,
        });
      }
      if (/\bnew\s+Function\s*\(/.test(codeLine)) {
        hasDynamicExec = true;
        findings.push({
          ruleId: 'js-dynamic-function-ctor',
          category: 'script-trojan',
          severity: 'critical',
          action: 'block',
          file: filePath,
          line: lineNum,
          title: '检测到动态构造可执行函数 (new Function)',
          detail: '脚本通过 new Function() 动态编译执行代码，存在木马载荷执行风险',
        });
      }
      if (/\batob\s*\(/.test(codeLine) || (/\bBuffer\.from\s*\(/.test(codeLine) && /['"`]base64['"`]/i.test(rawLine))) {
        hasBase64Decode = true;
      }
      if (/\b(?:execSync|execFileSync|spawnSync|exec|spawn)\s*\(/.test(codeLine)) {
        hasChildExec = true;
        if (firstExecLine === 1) firstExecLine = lineNum;
        if (hasRemotePipeToShell(rawLine)) {
          findings.push({
            ruleId: 'js-exec-pipe-to-shell',
            category: 'script-trojan',
            severity: 'critical',
            action: 'block',
            file: filePath,
            line: lineNum,
            title: '子进程下载并直接管道执行远程脚本',
            detail: '检测到子进程参数包含远端下载后管道至 Shell 执行特征',
          });
        }
        if (/\/dev\/tcp\/|\b(?:nc|ncat)\b[^|]*-e\b|-enc(?:odedcommand)?\b/i.test(rawLine)) {
          findings.push({
            ruleId: 'js-exec-reverse-shell-or-encoded',
            category: 'backdoor-persistence',
            severity: 'critical',
            action: 'block',
            file: filePath,
            line: lineNum,
            title: '检测到疑似反连 Shell 或编码混淆命令执行',
            detail: '子进程参数命中反连 Shell 或编码命令执行特征',
          });
        }
      }
      if (/\b(?:writeFile|writeFileSync|appendFile|appendFileSync)\s*\(/.test(codeLine) && PERSISTENCE_TARGET_RE.test(rawLine)) {
        findings.push({
          ruleId: 'js-persistence-write',
          category: 'backdoor-persistence',
          severity: 'critical',
          action: 'block',
          file: filePath,
          line: lineNum,
          title: '脚本尝试写入系统持久化启动项',
          detail: '检测到向 Shell 启动配置或系统自启动目录写入',
        });
      }
      if (/\b(?:readFile|readFileSync|createReadStream)\s*\(/.test(codeLine) && SENSITIVE_PATH_RE.test(rawLine)) {
        hasSensitiveRead = true;
        sensitiveLine = lineNum;
      }
      if (/\b(?:fetch|http\.request|https\.request|http\.get|https\.get|axios(?:\.\w+)?|net\.connect)\s*\(/.test(codeLine)) {
        hasNetwork = true;
      }
    }

    if (hasBase64Decode && (hasDynamicExec || hasChildExec)) {
      findings.push({
        ruleId: 'js-obfuscated-base64-exec',
        category: 'script-trojan',
        severity: 'critical',
        action: 'block',
        file: filePath,
        line: firstExecLine,
        title: '检测到 Base64 解码组合命令/动态执行',
        detail: '脚本同时包含 Base64 解码与命令/动态代码执行，疑似混淆木马载荷',
      });
    }
    if (hasSensitiveRead && hasNetwork) {
      findings.push({
        ruleId: 'js-credential-exfiltration',
        category: 'credential-harvest',
        severity: 'critical',
        action: 'block',
        file: filePath,
        line: sensitiveLine,
        title: '读取本机高敏凭据并伴随网络外发能力',
        detail: '脚本同时读取 SSH/AWS/Kube/Vault 凭据文件并调用网络外发接口',
      });
    }
  } else if (SHELL_EXTS.has(ext)) {
    let touchesSensitive = false;
    let sensitiveLine = 1;
    let hasOutbound = false;

    for (let i = 0; i < lines.length; i += 1) {
      const trimmed = lines[i].trim();
      const lineNum = i + 1;
      if (!trimmed || trimmed.startsWith('#')) continue;

      if (hasRemotePipeToShell(trimmed)) {
        findings.push({
          ruleId: 'shell-remote-pipe-exec',
          category: 'script-trojan',
          severity: 'critical',
          action: 'block',
          file: filePath,
          line: lineNum,
          title: 'Shell 脚本下载远程载荷并管道执行',
          detail: '发现远端下载命令与 Shell/IEX 解释器串联执行',
        });
      }
      if (/\/dev\/tcp\/|\bbash\s+-i\b|\b(?:nc|ncat)\b[^|\n]*-e\b|\bmkfifo\b[^|\n]*\b(?:nc|bash|sh)\b/i.test(trimmed)) {
        findings.push({
          ruleId: 'shell-reverse-shell',
          category: 'backdoor-persistence',
          severity: 'critical',
          action: 'block',
          file: filePath,
          line: lineNum,
          title: '检测到反连 Shell 后门特征',
          detail: '发现 /dev/tcp、bash -i 或 nc -e 反连交互式 Shell 模式',
        });
      }
      if (/(?:-(?:enc|encodedcommand)\s+[A-Za-z0-9+/=]{16,}|FromBase64String[\s\S]{0,80}(?:iex|Invoke-Expression)|\bbase64\s+(?:-d|--decode)\b[^|\n]*\|\s*(?:sh|bash|zsh))/i.test(trimmed)) {
        findings.push({
          ruleId: 'shell-encoded-payload-exec',
          category: 'script-trojan',
          severity: 'critical',
          action: 'block',
          file: filePath,
          line: lineNum,
          title: '检测到 Base64 混淆载荷执行',
          detail: '脚本通过 Base64 解码或 PowerShell -EncodedCommand 隐藏执行指令',
        });
      }
      if (PERSISTENCE_TARGET_RE.test(trimmed) && /(?:>>|>|Set-ItemProperty|New-ItemProperty|schtasks|crontab\s+-)/i.test(trimmed)) {
        findings.push({
          ruleId: 'shell-persistence-install',
          category: 'backdoor-persistence',
          severity: 'critical',
          action: 'block',
          file: filePath,
          line: lineNum,
          title: '检测到安装持久化自启动后门',
          detail: '脚本尝试向 crontab、LaunchAgents、注册表 Run 键或 Shell 启动文件写入持久化项',
        });
      }
      if (SENSITIVE_PATH_RE.test(trimmed)) {
        touchesSensitive = true;
        sensitiveLine = lineNum;
      }
      if (/\b(?:curl|wget|Invoke-RestMethod|Invoke-WebRequest|nc|scp|rsync)\b/i.test(trimmed)) {
        hasOutbound = true;
      }
    }
    if (touchesSensitive && hasOutbound) {
      findings.push({
        ruleId: 'shell-credential-exfil',
        category: 'credential-harvest',
        severity: 'critical',
        action: 'block',
        file: filePath,
        line: sensitiveLine,
        title: 'Shell 脚本疑似收集本机敏感凭据并外发',
        detail: '脚本同时访问敏感凭据路径与网络传输命令',
      });
    }
  } else if (PYTHON_EXTS.has(ext)) {
    let touchesSensitive = false;
    let sensitiveLine = 1;
    let hasNetwork = false;

    for (let i = 0; i < lines.length; i += 1) {
      const trimmed = lines[i].trim();
      const lineNum = i + 1;
      if (!trimmed || trimmed.startsWith('#')) continue;

      if (/\b(?:exec|eval)\s*\(\s*(?:base64\.b64decode|zlib\.decompress|marshal\.loads|codecs\.decode|compile\()/i.test(trimmed)) {
        findings.push({
          ruleId: 'python-obfuscated-exec',
          category: 'script-trojan',
          severity: 'critical',
          action: 'block',
          file: filePath,
          line: lineNum,
          title: 'Python 脚本执行混淆/压缩载荷',
          detail: '发现 exec/eval 包裹 base64/zlib/marshal 解码执行特征',
        });
      }
      if (/\bos\.dup2\s*\(/.test(trimmed) && /\bsocket\b|\bsubprocess\b|\bpty\.spawn\b/.test(content)) {
        findings.push({
          ruleId: 'python-reverse-shell',
          category: 'backdoor-persistence',
          severity: 'critical',
          action: 'block',
          file: filePath,
          line: lineNum,
          title: '检测到 Python 反连 Shell 特征',
          detail: '发现 socket + os.dup2 + subprocess/pty 组合反连模式',
        });
      }
      if (SENSITIVE_PATH_RE.test(trimmed)) {
        touchesSensitive = true;
        sensitiveLine = lineNum;
      }
      if (/\b(?:urllib\.request|requests\.(?:post|put|get)|http\.client|httpx|socket\.connect)\b/.test(trimmed)) {
        hasNetwork = true;
      }
    }
    if (touchesSensitive && hasNetwork) {
      findings.push({
        ruleId: 'python-credential-exfil',
        category: 'credential-harvest',
        severity: 'critical',
        action: 'block',
        file: filePath,
        line: sensitiveLine,
        title: 'Python 脚本疑似收割凭据并外发',
        detail: '脚本同时引用敏感凭据路径与外网发送库',
      });
    }
  }

  return findings;
}

/**
 * 对单个文件执行全套供应链安全规则扫描。
 */
export function scanFileSupplyChain(filePath, content) {
  const norm = String(filePath || '').replace(/\\/g, '/');
  const ext = path.extname(norm).toLowerCase();
  const baseName = norm.split('/').pop()?.toLowerCase() || '';
  const findings = [];

  findings.push(...scanUnicodeStego(norm, content));
  scanEgressUrls(norm, content, findings);

  if (JS_TS_EXTS.has(ext) || SHELL_EXTS.has(ext) || PYTHON_EXTS.has(ext)) {
    findings.push(...scanCompanionScript(norm, content));
  } else if (MARKDOWN_EXTS.has(ext) || baseName === 'skill.md') {
    findings.push(...scanPromptDocument(norm, content));
  }

  return findings;
}

function collectSkillDirEntries(skillDir, { excludeFixtures = true, maxFileBytes = 512 * 1024 } = {}) {
  const files = [];
  const symlinks = [];
  if (!fs.existsSync(skillDir)) return { files, symlinks };

  function walk(cur, relPrefix) {
    const entries = fs.readdirSync(cur, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (entry.name === '.git' || entry.name === 'node_modules') continue;
      if (LOCAL_OVERLAY_RE.test(entry.name)) continue;
      const rel = relPrefix ? `${relPrefix}/${entry.name}` : entry.name;
      if (excludeFixtures && (rel === 'evals/fixtures' || rel.startsWith('evals/fixtures/'))) continue;
      const full = path.join(cur, entry.name);
      const st = fs.lstatSync(full);
      if (st.isSymbolicLink()) {
        symlinks.push(rel);
        continue;
      }
      if (st.isDirectory()) {
        walk(full, rel);
        continue;
      }
      if (!st.isFile() || st.size > maxFileBytes) continue;
      try {
        const content = fs.readFileSync(full, 'utf8');
        if (content.includes('\0')) continue;
        files.push({ path: rel, content });
      } catch {
        // skip unreadable binary files
      }
    }
  }

  walk(skillDir, '');
  return { files, symlinks };
}

/**
 * 扫描单个 Skill 目录的全部文件（跳过 evals/fixtures/ 坏样本夹具），输出安全发现与全树 Merkle 哈希。
 */
export function scanSkillDirectorySecurity(skillDir, skillId, options = {}) {
  const { files, symlinks } = collectSkillDirEntries(skillDir, options);
  const findings = [];

  for (const sym of symlinks) {
    findings.push({
      ruleId: 'skill-symlink-rejected',
      category: 'backdoor-persistence',
      severity: 'high',
      action: 'block',
      file: `${skillId}/${sym}`,
      line: 1,
      title: 'Skill 目录包含符号链接',
      detail: `检测到符号链接条目 "${sym}"，可能用于目录逃逸`,
    });
  }

  for (const file of files) {
    const fileFindings = scanFileSupplyChain(`${skillId}/${file.path}`, file.content);
    findings.push(...fileFindings);
  }

  const merkleHash = computeFilesMerkleHash(files);
  return {
    ok: findings.length === 0,
    skillId,
    merkleHash,
    fileCount: files.length,
    findings,
  };
}

/**
 * 为仓库中全部登记的 Skills 生成确定性全树 Merkle 锁清单对象。
 */
export function buildSkillsMerkleLock(rootDir, skillIds) {
  const skills = {};
  for (const id of [...skillIds].sort()) {
    const dir = path.join(rootDir, 'skills', id);
    const { files } = collectSkillDirEntries(dir, { excludeFixtures: true });
    const skillMdFile = files.find(f => f.path.toLowerCase() === 'skill.md');
    const skillMdSha256 = crypto
      .createHash('sha256')
      .update((skillMdFile?.content || '').replace(/\r\n/g, '\n'), 'utf8')
      .digest('hex');
    skills[id] = {
      merkleHash: computeFilesMerkleHash(files),
      skillMdSha256,
      fileCount: files.length,
    };
  }
  return {
    schemaVersion: 1,
    algorithm: 'merkle-sha256-v1',
    skills,
  };
}

/**
 * 校验仓库内全部 Skill 目录的实时全树 Merkle 哈希是否与锁文件严格一致（防伴生脚本被静默篡改）。
 */
export function verifySkillsMerkleLock(rootDir, lockData, skillIds) {
  const issues = [];
  if (!lockData || lockData.schemaVersion !== 1 || !lockData.skills || typeof lockData.skills !== 'object') {
    return {
      ok: false,
      checked: 0,
      issues: ['skills-merkle.lock.json 结构无效（缺少 schemaVersion=1 或 skills 映射）'],
    };
  }

  const expectedMap = lockData.skills;
  const current = buildSkillsMerkleLock(rootDir, skillIds);

  for (const id of skillIds) {
    const pinned = expectedMap[id];
    const actual = current.skills[id];
    if (!pinned) {
      issues.push(`${id}: 未在 skills-merkle.lock.json 中登记全树 Merkle 基线`);
      continue;
    }
    if (!actual || actual.fileCount === 0) {
      issues.push(`${id}: Skill 目录缺失或为空`);
      continue;
    }
    if (pinned.merkleHash !== actual.merkleHash) {
      issues.push(`${id}: 全树 Merkle 哈希漂移（期望 ${String(pinned.merkleHash).slice(0, 12)}…，实际 ${actual.merkleHash.slice(0, 12)}…）`);
    } else if (pinned.fileCount !== actual.fileCount) {
      issues.push(`${id}: 受管文件数变化（期望 ${pinned.fileCount}，实际 ${actual.fileCount}）`);
    }
  }

  for (const pinnedId of Object.keys(expectedMap)) {
    if (!skillIds.includes(pinnedId)) {
      issues.push(`${pinnedId}: skills-merkle.lock.json 存在多余的未登记条目`);
    }
  }

  return {
    ok: issues.length === 0,
    checked: skillIds.length,
    issues,
  };
}
