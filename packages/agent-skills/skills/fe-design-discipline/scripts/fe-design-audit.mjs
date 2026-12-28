#!/usr/bin/env node
/**
 * fe-design-discipline 前端视觉与企业级交互静态审计脚本（零 npm 依赖 ESM，Node >= 18）
 *
 * 检查项（16 项静态门禁）：
 *   1. narrow-nav-visible：检测 @media (max-width: ...) 中将主导航（.nav/.nav-links/.site-nav/.top-nav/header nav）
 *      直接 display:none 且页面无移动端菜单开关/抽屉兜底的反模式
 *   2. no-ai-slop-gradient：在工程手册/文档站模式（manual）拦截典型 AI 紫蓝霓虹渐变与荧光阴影（支持 design-exception 豁免）
 *   3. theme-tokens-and-parity：校验 CSS 具备 :root 设计 Token、双主题支持（[data-theme=]/prefers-color-scheme/.dark）与 border-box
 *   4. html-a11y-and-qr：校验 <meta name="viewport">（禁 user-scalable=no / maximum-scale=1）、零重复 DOM id、favicon 声明与二维码禁用 loading="lazy"
 *   5. no-copy-tech-leak：拦截可见 HTML/UI 文案泄露库表/SQL、Lorem ipsum、内部 Worker/边缘计数/端点、数据源同步/回退或存储引擎黑话
 *   6. gpu-blur-discipline：拦截通配符 * 使用 backdrop-filter 或 blur(>=60px) 导致的 GPU 掉帧风险
 *   7. fe-security-hygiene：拦截 target="_blank" 缺 noopener、javascript: 伪协议、document.write/eval 及生产公开 sourceMappingURL
 *   8. ux-motion-discipline：当 CSS 使用 @keyframes 或 scroll-behavior: smooth 时要求同步声明 prefers-reduced-motion 降级
 *   9. boot-splash-contract：检出启动屏时校验跳过通道（按钮 + Esc）、MIN_VISIBLE_MS 下限常量、按时间强制交接与收尾移除逻辑
 *   10. i18n-overflow-defense：检出多语言切换时校验 flex 收缩/断行防线（min-width:0 + ellipsis/overflow-wrap）；
 *       存在折叠导航开关时还要求内容驱动折叠（scrollWidth > clientWidth 实测，不靠固定 px 断点）
 *   11. immersive-3d-runtime-contract：检出 WebGL / Three.js 时校验 prefers-reduced-motion 降级、
 *       Math.min(devicePixelRatio, <=2) 的 DPR 上限、visibilitychange/document.hidden 暂停与 webglcontextlost 恢复处理
 *   12. mobile-360-qr-and-carousel：绝对定位非激活轮播帧必含 visibility:hidden，拦截锁死正方形 width="N" height="N" 的二维码
 *   13. motion-physics-discipline：拦截 @keyframes 中的 scale(0) 入场与 opacity 过冲弹簧曲线（cubic-bezier y>1）
 *   14. ai-slop-copy-hygiene：拦截可见 HTML/UI 中的 AI 伪对比、空洞安抚词、显而易见 UI 旁白与中文单字按钮动词
 *   15. no-raw-monetization-copy：拦截可见 UI/文案中的直白返佣、推广披露、分成合作与维护赞助措辞，校验联盟外链含 rel="sponsored"
 *   16. no-duplicate-stats-panel：拦截同页重复渲染统计面板（site-pulse / vercount / hud-telemetry）及未剥离统计面板的 DOM innerHTML 克隆
 *
 * 用法：
 *   node scripts/fe-design-audit.mjs --root <项目根目录> [--mode auto|manual|glass] [--json]
 *   node scripts/fe-design-audit.mjs --roots <目录1,目录2,...> [--mode auto|manual|glass] [--json]
 *   node scripts/fe-design-audit.mjs --dir <前端或docs目录> [--mode auto|manual|glass] [--json]
 *   node scripts/fe-design-audit.mjs --negative-test [--json]
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const SKIP_DIRS = new Set([
  'node_modules', '.git', '.next', 'dist', 'build', 'target', '.vitest', '.tmp', '.tmp-shots',
  'vendor', 'pages', 'api', 'coverage', '__pycache__', 'tests', '__tests__', 'test', 'evals',
  'src-tauri', 'android', 'ios', 'mini-services', 'game-worker', 'stats-worker', 'prisma', 'db', 'server',
  'scripts', 'skills', 'browser-extension', 'native-bridge', 'agent-ctx', 'logs', 'content', 'download', 'examples'
]);
const SKIP_FILE_RE = /(?:\.(?:test|spec)\.[cm]?[jt]sx?$|\.min\.(?:js|css)$)/i;
const PRIMARY_NAV_TARGET_RE = /(?:^|[\s>+~])(?:\.nav-links|\.site-nav|\.top-nav|\.header-nav|\.primary-nav|\.main-nav|\.nav|header\s+nav)$/i;
const MOBILE_MENU_FALLBACK_RE = /(?:nav-toggle|menu-toggle|mobile-nav|mobile-menu|nav-drawer|nav-menu-btn|nav-sheet|mobile-dock|ctl-menu|hamburger|aria-controls=["'][^"']*nav|\.nav\.is-open)/i;
const NEON_PURPLE_RE = /(?:#(?:7c3aed|8b5cf6|a855f7|9333ea|c026d3|a21caf|764ba2|667eea|d946ef)\b|rgba?\(\s*(?:124,\s*58,\s*237|139,\s*92,\s*246|168,\s*85,\s*247|147,\s*51,\s*234|217,\s*70,\s*239))/i;
const NEON_BLUE_CYAN_RE = /(?:#(?:3b82f6|06b6d4|22d3ee|6366f1|4f46e5|2563eb|00f5ff)\b|rgba?\(\s*(?:59,\s*130,\s*246|6,\s*182,\s*212|99,\s*102,\s*241))/i;

const TECH_LEAK_PATTERNS = [
  { label: '库表/SQL/占位', re: /\btb_[a-z0-9_]+\.[a-z0-9_]+|\bSELECT\s+\*\s+FROM\b|\bLorem\s+ipsum\b/i },
  { label: '内部统计架构词', re: /第一方\s*(?:Cloudflare\s*|多站点计数\s*|统计\s*|共享\s*)?(?:Worker|边缘计数|共享边缘统计|边缘地理)|(?:First-Party|self-hosted)\s+(?:multi-site\s+counter\s+|stats\s+|counter\s+)?(?:Worker|Edge\b)/i },
  { label: '内部统计端点', re: /\b(?:GET|POST)\s+\/api\/(?:stats|hit|ping)\b|Worker\s*·\s*stats\.hongmaple\.top|stats\.hongmaple\.top\?site=/i },
  { label: '同步/回退机制暴露', re: /数据源(?:实时)?同步自主站|同步自主站\s*SCALE\s*OS|断网自动(?:本地)?回退|断网自动回退(?:本地)?/i },
  { label: '部署线路技术词', re: /官方主站[（(]CDN[）)]|备用线路[（(]Pages[）)]/i },
  { label: '存储引擎暴露', re: /IndexedDB\s*气象快照|本地数据存储引擎[（(]IndexedDB[）)]|轻量配置\s*[（(]localStorage[）)]/i }
];

const RAW_MONETIZATION_PATTERNS = [
  { label: '推广披露', re: /推广披露/ },
  { label: '返佣/佣金措辞', re: /(?:可能)?获得(?:返佣|佣金)|赚取佣金|返佣比例|含返佣|返利链接|\baffiliate\s+commission\b|\bearn\s+a\s+commission\b|\baffiliate\s+parameters\b/i },
  { label: '直白分成/赞助盈利', re: /付费或分成合作|分成合作|抽成合作|带来维护赞助|为[^，。,\n]{1,20}带来(?:返佣|佣金|赞助收益|分成)/ }
];

const SPLASH_MARKUP_RE = /<(?:div|section|main|aside|dialog)\b[^>]*(?:id|class)\s*=\s*["'][^"']*(?:boot|splash|launch-screen|app-loading|loading-screen|splash-screen|preloader)[^"']*["']/i;
const MIN_VISIBLE_RE = /(?:MIN_VISIBLE_MS|MIN_DISPLAY_MS|MIN_SPLASH_MS|MIN_SPLASH_DURATION|minVisibleMs|minDisplayMs|minSplashMs)\s*=\s*([0-9][0-9_]*)/;

function parseArgs(argv) {
  const opts = { root: '', roots: [], dir: '', mode: 'auto', json: false, negativeTest: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') opts.help = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--negative-test') opts.negativeTest = true;
    else if (a === '--root' && argv[i + 1]) opts.root = path.resolve(argv[++i]);
    else if (a.startsWith('--root=')) opts.root = path.resolve(a.slice('--root='.length));
    else if (a === '--roots' && argv[i + 1]) {
      opts.roots.push(...argv[++i].split(',').map(s => s.trim()).filter(Boolean).map(s => path.resolve(s)));
    } else if (a.startsWith('--roots=')) {
      opts.roots.push(...a.slice('--roots='.length).split(',').map(s => s.trim()).filter(Boolean).map(s => path.resolve(s)));
    } else if (a === '--dir' && argv[i + 1]) opts.dir = path.resolve(argv[++i]);
    else if (a.startsWith('--dir=')) opts.dir = path.resolve(a.slice('--dir='.length));
    else if (a === '--mode' && argv[i + 1]) opts.mode = argv[++i].toLowerCase();
    else if (a.startsWith('--mode=')) opts.mode = a.slice('--mode='.length).toLowerCase();
  }
  return opts;
}

function collectFiles(dir, exts, out = [], depth = 0) {
  if (depth > 5 || !fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) {
      if (SKIP_DIRS.has(e.name) || e.name.startsWith('.')) continue;
      collectFiles(path.join(dir, e.name), exts, out, depth + 1);
    } else if (e.isFile() && !SKIP_FILE_RE.test(e.name) && exts.has(path.extname(e.name).toLowerCase())) {
      out.push(path.join(dir, e.name));
    }
  }
  return out;
}

function stripCssCommentsPreserveExceptions(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, (m) => (/design-exception/i.test(m) ? m : ''));
}

function stripHtmlNonVisible(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, ''))
    .replace(/<script\b[\s\S]*?<\/script>/gi, (m) => m.replace(/[^\n]/g, ''))
    .replace(/<style\b[\s\S]*?<\/style>/gi, (m) => m.replace(/[^\n]/g, ''));
}

function isCommentOnlyCodeLine(line) {
  const t = line.trim();
  return !t || t.startsWith('//') || t.startsWith('/*') || t.startsWith('*');
}

function stripCodeBlockCommentsPreserveLines(code) {
  let out = '';
  let i = 0;
  let quote = '';
  while (i < code.length) {
    const ch = code[i];
    const next = code[i + 1];
    if (quote) {
      out += ch;
      if (ch === '\\' && i + 1 < code.length) {
        out += next;
        i += 2;
        continue;
      }
      if (ch === quote || (quote !== '`' && ch === '\n')) {
        quote = '';
      }
      i += 1;
      continue;
    }
    if (ch === '\'' || ch === '"' || ch === '`') {
      quote = ch;
      out += ch;
      i += 1;
      continue;
    }
    if (ch === '/' && next === '/') {
      const nl = code.indexOf('\n', i);
      const end = nl === -1 ? code.length : nl;
      out += code.slice(i, end);
      i = end;
      continue;
    }
    if (ch === '/' && next === '*') {
      const close = code.indexOf('*/', i + 2);
      const end = close === -1 ? code.length : close + 2;
      const chunk = code.slice(i, end);
      if (/audit-ignore|copy-leak-ignore|monetization-ignore|design-exception/i.test(chunk)) {
        out += chunk;
      } else {
        out += chunk.replace(/[^\n]/g, ' ');
      }
      i = end;
      continue;
    }
    out += ch;
    i += 1;
  }
  return out;
}

function extractHtmlInlineScripts(html) {
  const scripts = [];
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const attrs = m[1] || '';
    if (/type\s*=\s*["'](?:application\/(?:ld\+json|json)|importmap)["']/i.test(attrs)) continue;
    if (m[2] && m[2].trim()) scripts.push(m[2]);
  }
  return scripts;
}

function stripJsStringLiterals(code) {
  let out = '';
  let i = 0;
  while (i < code.length) {
    const ch = code[i];
    const next = code[i + 1];
    if (ch === '/' && next === '/') {
      const nl = code.indexOf('\n', i);
      const end = nl === -1 ? code.length : nl;
      out += code.slice(i, end);
      i = end;
      continue;
    }
    if (ch === '\'' || ch === '"') {
      const q = ch;
      out += q;
      i += 1;
      while (i < code.length && code[i] !== q && code[i] !== '\n') {
        if (code[i] === '\\' && i + 1 < code.length) i += 2;
        else i += 1;
      }
      if (i < code.length && code[i] === q) {
        out += q;
        i += 1;
      }
      continue;
    }
    if (ch === '`') {
      out += '`';
      i += 1;
      while (i < code.length && code[i] !== '`') {
        if (code[i] === '\\' && i + 1 < code.length) i += 2;
        else {
          if (code[i] === '\n') out += '\n';
          i += 1;
        }
      }
      if (i < code.length && code[i] === '`') {
        out += '`';
        i += 1;
      }
      continue;
    }
    out += ch;
    i += 1;
  }
  return out;
}

/** Extract top-level @media (...) { ... } blocks with balanced brace scanning */
function extractMediaBlocks(css) {
  const blocks = [];
  const re = /@media\s*([^{]+)\{/gi;
  let match;
  while ((match = re.exec(css)) !== null) {
    const condition = match[1].trim();
    const startIdx = re.lastIndex;
    let depth = 1;
    let i = startIdx;
    while (i < css.length && depth > 0) {
      if (css[i] === '{') depth += 1;
      else if (css[i] === '}') depth -= 1;
      i += 1;
    }
    if (depth === 0) {
      blocks.push({ condition, body: css.slice(startIdx, i - 1) });
      re.lastIndex = i;
    }
  }
  return blocks;
}

export function resolveTargetDirForRoot(base) {
  const siteIndex = path.join(base, 'site', 'index.html');
  if (fs.existsSync(siteIndex)) return path.join(base, 'site');
  const docsIndex = path.join(base, 'docs', 'index.html');
  if (fs.existsSync(docsIndex)) return path.join(base, 'docs');
  if (fs.existsSync(path.join(base, 'src', 'app'))) return path.join(base, 'src');
  const srcStyles = path.join(base, 'src', 'styles');
  if (fs.existsSync(srcStyles) && fs.existsSync(path.join(base, 'index.html'))) return base;
  return base;
}

function resolveTargetDir(opts) {
  if (opts.dir) return opts.dir;
  return resolveTargetDirForRoot(opts.root || process.cwd());
}

export function auditFrontendDesign(targetDir, requestedMode = 'auto') {
  const checks = [];
  const add = (id, name, ok, level, detail) => checks.push({ id, name, ok, level, detail });

  const htmlFiles = collectFiles(targetDir, new Set(['.html', '.htm']));
  const cssFiles = collectFiles(targetDir, new Set(['.css']));
  const codeFiles = collectFiles(targetDir, new Set(['.js', '.mjs', '.ts', '.jsx', '.tsx', '.vue']));
  const allHtml = htmlFiles.map(f => ({ file: path.relative(targetDir, f).replace(/\\/g, '/'), content: fs.readFileSync(f, 'utf8') }));
  const allCss = cssFiles.map(f => ({ file: path.relative(targetDir, f).replace(/\\/g, '/'), content: fs.readFileSync(f, 'utf8') }));
  const allCode = codeFiles.map(f => ({ file: path.relative(targetDir, f).replace(/\\/g, '/'), content: fs.readFileSync(f, 'utf8') }));

  if (allHtml.length === 0 && allCss.length === 0 && allCode.length === 0) {
    add('files-present', '前端 HTML / CSS / 代码资产发现', false, 'error', `未在 ${targetDir} 检出任何前端源码文件`);
    return { targetDir, mode: requestedMode, htmlCount: 0, cssCount: 0, codeCount: 0, ok: false, errors: 1, warnings: 0, checks };
  }

  const combinedCss = allCss.map(c => c.content).join('\n');
  const combinedHtml = allHtml.map(h => h.content).join('\n');

  let effectiveMode = requestedMode;
  if (effectiveMode === 'auto') {
    const looksGlass = /--lg-capsule|--lg-blur|--ds-surface-shell/i.test(combinedCss);
    effectiveMode = looksGlass ? 'glass' : 'manual';
  }

  // 1. Narrow viewport nav anti-hide check
  const combinedCode = allCode.map(c => c.content).join('\n');
  const hasMobileMenuFallback = MOBILE_MENU_FALLBACK_RE.test(`${combinedHtml}\n${combinedCode}`) && MOBILE_MENU_FALLBACK_RE.test(combinedCss);
  const navHideHits = [];
  for (const { file, content } of allCss) {
    const cleaned = stripCssCommentsPreserveExceptions(content);
    for (const mb of extractMediaBlocks(cleaned)) {
      if (/print|prefers-reduced-motion/i.test(mb.condition)) continue;
      if (!/max-width\s*:\s*\d+/i.test(mb.condition)) continue;
      const ruleRe = /([^{}]+)\{([^{}]+)\}/g;
      let rm;
      while ((rm = ruleRe.exec(mb.body)) !== null) {
        const rawSel = rm[1].trim();
        const decl = rm[2];
        if (!/display\s*:\s*none\b/i.test(decl)) continue;
        const matchedParts = rawSel
          .split(',')
          .map(s => s.trim())
          .filter(s => s && !s.includes('::') && PRIMARY_NAV_TARGET_RE.test(s));
        if (matchedParts.length > 0) {
          navHideHits.push(`${file} (@media ${mb.condition} -> ${matchedParts.join(', ')})`);
        }
      }
    }
  }
  const navOk = navHideHits.length === 0 || hasMobileMenuFallback;
  add(
    'narrow-nav-visible',
    '390px 窄屏导航防隐藏（禁裸 display:none）',
    navOk,
    'error',
    navHideHits.length === 0
      ? '所有窄屏媒体查询均未隐藏主导航'
      : (hasMobileMenuFallback
          ? `检测到窄屏折叠桌面导航并配有移动端菜单开关（${navHideHits[0]}）`
          : `窄屏直接隐藏主导航且无折叠菜单兜底：${navHideHits.join('；')}`)
  );

  // 2. AI-slop purple/blue neon gradient anti-pattern check
  const slopHits = [];
  if (effectiveMode === 'manual') {
    for (const { file, content } of allCss) {
      const lines = content.split(/\r?\n/);
      lines.forEach((line, idx) => {
        if (/design-exception/i.test(line)) return;
        if (/gradient\s*\(/i.test(line) && NEON_PURPLE_RE.test(line) && NEON_BLUE_CYAN_RE.test(line)) {
          slopHits.push(`${file}:${idx + 1} (紫蓝霓虹渐变)`);
        } else if (/box-shadow\s*:/i.test(line) && NEON_PURPLE_RE.test(line)) {
          slopHits.push(`${file}:${idx + 1} (紫色荧光阴影)`);
        }
      });
    }
  }
  add(
    'no-ai-slop-gradient',
    `反 AI 模板味视觉门禁（模式: ${effectiveMode}）`,
    slopHits.length === 0,
    'error',
    slopHits.length
      ? `检出 AI 模板味紫蓝霓虹样式：${slopHits.slice(0, 5).join('；')}`
      : (effectiveMode === 'glass' ? '液态玻璃模式：未检出禁用样式' : '0 处紫蓝霓虹渐变或紫色荧光阴影')
  );

  // 3. Design tokens, dual theme & border-box
  const hasRootTokens = /:root\s*\{[\s\S]*?--[a-z0-9_-]+\s*:/i.test(combinedCss);
  const hasThemeSwitch = /\[data-[a-z-]*theme\s*=|prefers-color-scheme\s*:|\.dark\b|body\.theme-/i.test(combinedCss);
  const hasBorderBox = /box-sizing\s*:\s*border-box/i.test(combinedCss);
  const tokenIssues = [];
  if (allCss.length > 0 && !hasRootTokens) tokenIssues.push('缺少 :root CSS 设计变量');
  if (allCss.length > 0 && !hasThemeSwitch) tokenIssues.push('缺少深浅/多主题样式定义');
  if (allCss.length > 0 && !hasBorderBox) tokenIssues.push('建议全局声明 box-sizing: border-box');
  add(
    'theme-tokens-and-parity',
    '设计 Token、多主题支持与盒模型基线',
    allCss.length === 0 || (hasRootTokens && hasThemeSwitch),
    'error',
    tokenIssues.length ? tokenIssues.join('；') : `已核验 ${allCss.length} 份 CSS：:root Token、多主题与 border-box 齐全`
  );

  // 4. HTML A11y, viewport, favicon & QR non-lazy
  const htmlIssues = [];
  for (const { file, content } of allHtml) {
    const isDocument = /<!doctype\b|<html\b/i.test(content);
    if (isDocument) {
      const vpMatch = /<meta\b[^>]*name=["']viewport["'][^>]*>/i.exec(content);
      if (!vpMatch) {
        htmlIssues.push(`${file}: 缺少 <meta name="viewport">`);
      } else if (/user-scalable\s*=\s*(?:no|0)|maximum-scale\s*=\s*1(?:\.0+)?\b/i.test(vpMatch[0])) {
        htmlIssues.push(`${file}: viewport 禁止了双指缩放`);
      }
    }
    const idCounts = new Map();
    for (const m of content.matchAll(/\bid="([^"]+)"/g)) {
      idCounts.set(m[1], (idCounts.get(m[1]) || 0) + 1);
    }
    const dups = [...idCounts.entries()].filter(([, n]) => n > 1).map(([id]) => id);
    if (dups.length) htmlIssues.push(`${file}: 重复 DOM id (${dups.slice(0, 5).join(', ')})`);

    if (/<img\b[^>]*?(?:wechat|qr|赞赏|公众号)[^>]*?loading=["']lazy["']|<img\b[^>]*?loading=["']lazy["'][^>]*?(?:wechat|qr|赞赏|公众号)/i.test(content)) {
      htmlIssues.push(`${file}: 二维码 <img> 禁止使用 loading="lazy"`);
    }
    if (isDocument && !/<link\b[^>]*rel=["'][^"']*icon[^"']*["']/i.test(content)) {
      htmlIssues.push(`${file}: 缺少 favicon <link rel="icon">`);
    }
  }
  add(
    'html-a11y-and-qr',
    'HTML 视口缩放、唯一 ID、Favicon 与二维码非懒加载',
    htmlIssues.length === 0,
    'error',
    htmlIssues.length ? htmlIssues.join('；') : `已核验 ${allHtml.length} 份 HTML：视口/唯一 ID/Favicon/二维码均合规`
  );

  // 5. No DB/SQL/placeholder/internal-tech copy leak in HTML & UI code
  const leakHits = [];
  for (const { file, content } of allHtml) {
    const visibleLines = stripHtmlNonVisible(content).split(/\r?\n/);
    visibleLines.forEach((ln, idx) => {
      if (/audit-ignore|copy-leak-ignore|design-exception/i.test(ln)) return;
      for (const pat of TECH_LEAK_PATTERNS) {
        const m = pat.re.exec(ln);
        if (m) {
          leakHits.push(`${file}:${idx + 1} (${pat.label}: ${m[0].slice(0, 32)})`);
          break;
        }
      }
    });
  }
  for (const { file, content } of allCode) {
    const lines = stripCodeBlockCommentsPreserveLines(content).split(/\r?\n/);
    lines.forEach((ln, idx) => {
      if (isCommentOnlyCodeLine(ln) || /audit-ignore|copy-leak-ignore|design-exception/i.test(ln)) return;
      if (/\b(?:console\.(?:log|warn|error)|throw\s+new\s+Error|assert\.)/.test(ln)) return;
      for (const pat of TECH_LEAK_PATTERNS) {
        const m = pat.re.exec(ln);
        if (m) {
          leakHits.push(`${file}:${idx + 1} (${pat.label}: ${m[0].slice(0, 32)})`);
          break;
        }
      }
    });
  }
  add(
    'no-copy-tech-leak',
    '页面与 UI 文案零内部技术黑话与占位符泄漏',
    leakHits.length === 0,
    'error',
    leakHits.length
      ? `检出 ${leakHits.length} 处内部技术/端点/占位文案泄漏：${leakHits.slice(0, 8).join('；')}`
      : '0 处数据库字段、内部 Worker/端点、同步回退或存储引擎文案泄漏'
  );

  // 6. GPU backdrop-filter discipline
  const blurHits = [];
  for (const { file, content } of allCss) {
    const cleaned = stripCssCommentsPreserveExceptions(content);
    if (/(?:^|\n)\s*\*\s*\{[^}]*backdrop-filter\s*:/i.test(cleaned)) {
      blurHits.push(`${file}: 禁止在通配符 * 中使用 backdrop-filter`);
    }
    for (const m of cleaned.matchAll(/backdrop-filter\s*:[^;]*blur\(\s*(\d+(?:\.\d+)?)px\s*\)/gi)) {
      if (Number(m[1]) >= 60) {
        blurHits.push(`${file}: backdrop-filter blur(${m[1]}px) 过大（建议 < 60px 保 60fps）`);
      }
    }
  }
  add(
    'gpu-blur-discipline',
    '60fps GPU 模糊渲染性能纪律',
    blurHits.length === 0,
    'error',
    blurHits.length ? blurHits.join('；') : '无通配符 backdrop-filter 或超大半径模糊风险'
  );

  // 7. Frontend security hygiene (HTML + JS/TS/Vue)
  const secHits = [];
  for (const { file, content } of allHtml) {
    const lines = content.split(/\r?\n/);
    lines.forEach((ln, idx) => {
      if (/audit-ignore|design-exception/i.test(ln)) return;
      if (/<a\b[^>]*target=["']_blank["'](?![^>]*rel=["'][^"']*noopener)/i.test(ln)) {
        secHits.push(`${file}:${idx + 1} (target="_blank" 缺少 rel="noopener noreferrer")`);
      }
      if (/href\s*=\s*["']\s*javascript:/i.test(ln)) {
        secHits.push(`${file}:${idx + 1} (禁止 href="javascript:")`);
      }
    });
  }
  for (const { file, content } of [...allHtml, ...allCode, ...allCss]) {
    const lines = content.split(/\r?\n/);
    lines.forEach((ln, idx) => {
      if (/audit-ignore|design-exception/i.test(ln)) return;
      if (/\bdocument\.write\s*\(|\beval\((?!\?)/.test(ln)) {
        secHits.push(`${file}:${idx + 1} (高危 DOM/动态执行 document.write 或 eval)`);
      }
      if (/sourceMappingURL\s*=/i.test(ln)) {
        secHits.push(`${file}:${idx + 1} (公开源码映射 sourceMappingURL=)`);
      }
    });
  }
  add(
    'fe-security-hygiene',
    '前端安全基线（Tabnabbing/Eval/SourceMap 零暴露）',
    secHits.length === 0,
    'error',
    secHits.length ? secHits.slice(0, 5).join('；') : `已核验 ${allHtml.length + allCode.length + allCss.length} 个前端文件，0 处高危外链/Eval/SourceMap 泄漏`
  );

  // 8. Motion & scroll reduced-motion discipline
  const usesMotion = /@keyframes\b|scroll-behavior\s*:\s*smooth/i.test(combinedCss);
  const hasReducedMotion = /@media\s*\([^)]*prefers-reduced-motion\s*:\s*reduce\b/i.test(combinedCss);
  const motionOk = !usesMotion || hasReducedMotion;
  add(
    'ux-motion-discipline',
    '动效与平滑滚动 prefers-reduced-motion 降级支持',
    motionOk,
    'error',
    motionOk
      ? (usesMotion ? '已配置 @media (prefers-reduced-motion: reduce) 降级规则' : '未使用自定义动画或平滑滚动（合规）')
      : '检测到 @keyframes 或 scroll-behavior: smooth 但缺少 @media (prefers-reduced-motion: reduce) 降级规则'
  );

  // 9. Boot splash contract (splash -> skeleton -> content)
  const splashFiles = allHtml.filter(h => SPLASH_MARKUP_RE.test(h.content)).map(h => h.file);
  const splashIssues = [];
  let splashMinLabel = '最短展示时长';
  if (splashFiles.length > 0) {
    const codeText = allCode.map(c => c.content).join('\n');
    const cssText = allCss.map(c => c.content).join('\n');
    const uiText = `${combinedHtml}\n${codeText}`;

    const hasSkipControl = /(?:id|class|data-[a-z-]+)\s*=\s*["'][^"']*skip|aria-label\s*=\s*["'][^"']*(?:skip|跳过)|>\s*跳过\s*</i.test(uiText);
    if (!hasSkipControl) splashIssues.push('启动屏缺少跳过入口（skip 按钮 / aria-label / 「跳过」文案）');

    const hasEscSkip = /["'](?:Escape|Esc)["']/.test(codeText);
    if (!hasEscSkip) splashIssues.push('启动屏未绑定 Esc 跳过');

    const minMatch = MIN_VISIBLE_RE.exec(codeText);
    const minValue = minMatch ? Number(minMatch[1].replace(/_/g, '')) : 0;
    if (!minMatch) {
      splashIssues.push('缺少 MIN_VISIBLE_MS 最短展示时长常量');
    } else if (!(minValue >= 1000)) {
      splashIssues.push(`最短展示时长过短（${minValue}ms < 1000ms）`);
    }

    const minName = minMatch ? minMatch[0].split('=')[0].trim() : 'MIN_VISIBLE_MS';
    if (minMatch) splashMinLabel = `${minName}=${minValue}ms`;
    const timeBasedHandoff = new RegExp(
      `(?:elapsed|performance\\.now\\(\\)[^\\n]*)\\s*>=\\s*${minName}|${minName}\\s*\\+\\s*\\d+`,
    ).test(codeText);
    if (!timeBasedHandoff) {
      splashIssues.push('未见按时间强制交接（elapsed >= MIN_VISIBLE_MS 或 MIN_VISIBLE_MS + 兜底定时器）');
    }

    const hasTeardown = /\.remove\(\)|is-leaving|is-hiding|aria-hidden["']?\s*,\s*["']true/.test(codeText) ||
      /\.(?:boot|splash|launch|preloader)[^{]*\{[^}]*(?:visibility\s*:\s*hidden|display\s*:\s*none)/i.test(cssText);
    if (!hasTeardown) splashIssues.push('启动屏缺少收尾移除逻辑（remove() / is-leaving / visibility:hidden）');
  }
  add(
    'boot-splash-contract',
    '启动态三段式契约（最短时长 + 可跳过 + 收尾交接）',
    splashIssues.length === 0,
    'error',
    splashFiles.length === 0
      ? '未检出启动屏（不适用，跳过）'
      : (splashIssues.length
          ? `启动屏 ${splashFiles.join(', ')} 违反：${splashIssues.join('；')}`
          : `启动屏 ${splashFiles.join(', ')} 已具备跳过通道、${splashMinLabel} 与收尾交接`)
  );

  // 10. Bilingual (i18n) overflow / content-driven nav collapse contract
  const i18nDetected = /data-i18n\b/i.test(combinedHtml) ||
    /(?:id|class)\s*=\s*["'][^"']*(?:lang|locale)[-_]?(?:toggle|switch|btn)|langBtn\b|switchLang\b|setLang\b/i.test(combinedHtml);
  const i18nIssues = [];
  if (i18nDetected) {
    const hasShrinkWrapDefense = /min-width\s*:\s*0\b/.test(combinedCss) &&
      /text-overflow\s*:\s*ellipsis|overflow-wrap\s*:\s*(?:anywhere|break-word)/i.test(combinedCss);
    if (!hasShrinkWrapDefense) {
      i18nIssues.push('检测到多语言切换但 CSS 缺少 flex 收缩/断行防线（min-width:0 + text-overflow:ellipsis 或 overflow-wrap:anywhere/break-word）');
    }
    const codeText = allCode.map(c => c.content).join('\n');
    const hasNavToggleCtl = /nav-toggle|navToggle|menu-toggle/i.test(`${combinedHtml}\n${codeText}`);
    if (hasNavToggleCtl && !/scrollWidth\s*>\s*[^;\n]*clientWidth/.test(codeText)) {
      i18nIssues.push('存在折叠导航开关但未见内容驱动折叠（临时移除折叠类后测 nav.scrollWidth > nav.clientWidth），英文长文案会溢出重叠');
    }
  }
  add(
    'i18n-overflow-defense',
    '双语长文案溢出/重叠防线与内容驱动折叠',
    i18nIssues.length === 0,
    'error',
    i18nDetected
      ? (i18nIssues.length
          ? i18nIssues.join('；')
          : '已检出多语言切换：flex 收缩/断行防线与折叠导航内容驱动实测均齐备')
      : '未检出多语言切换（不适用，跳过）'
  );

  // 11. Immersive 3D runtime contract (WebGL / Three.js)
  const runtimeScriptParts = [
    ...allCode.map(c => stripCodeBlockCommentsPreserveLines(c.content)),
    ...allHtml.flatMap(h => extractHtmlInlineScripts(h.content).map(s => stripCodeBlockCommentsPreserveLines(s)))
  ];
  const allRuntimeCode = runtimeScriptParts.join('\n');
  const runtimeCodeNoStrings = stripJsStringLiterals(allRuntimeCode);
  const webglDetected =
    /(?:^|[^A-Za-z0-9_$])THREE\.(?!JS\b)|\bWebGLRenderer\b/.test(runtimeCodeNoStrings) ||
    /\bgetContext\s*\(\s*['"](?:webgl2?|experimental-webgl)['"]/.test(allRuntimeCode);
  const immersiveIssues = [];
  if (webglDetected) {
    const motionText = `${allRuntimeCode}\n${combinedCss}`;
    if (!/prefers-reduced-motion\s*:\s*reduce/i.test(motionText)) {
      immersiveIssues.push('缺少 prefers-reduced-motion 降级（应关闭自动环绕或降低粒子/动画强度）');
    }
    const dprCaps = [...allRuntimeCode.matchAll(/Math\.min\s*\([^)\n]*devicePixelRatio[^)\n]*,\s*([^)\n]+?)\s*\)/gi)].map(m => m[1].trim());
    const hasDprCap = dprCaps.some(cap => {
      if (/^[A-Za-z_$][\w$]*$/.test(cap)) {
        const defRe = new RegExp(`(?:const|let|var)\\s+${cap.replace(/\$/g, '\\$')}\\s*=\\s*(\\d+(?:\\.\\d+)?)`);
        const def = defRe.exec(allRuntimeCode);
        return !def || Number(def[1]) <= 2;
      }
      const n = Number(cap);
      return Number.isFinite(n) && n > 0 && n <= 2;
    });
    if (!hasDprCap) {
      immersiveIssues.push('缺少 devicePixelRatio 上限（要求 Math.min(devicePixelRatio, <=2)，如 renderer.setPixelRatio）');
    }
    if (!/visibilitychange|document\.hidden|document\.visibilityState/.test(allRuntimeCode)) {
      immersiveIssues.push('缺少页面不可见时暂停渲染（visibilitychange / document.hidden）');
    }
    if (!/webglcontextlost/i.test(allRuntimeCode)) {
      immersiveIssues.push('缺少 webglcontextlost 恢复处理');
    }
  }
  add(
    'immersive-3d-runtime-contract',
    '3D 沉浸舞台运行时纪律（DPR 上限 / 可见性暂停 / 上下文丢失 / 减动效）',
    immersiveIssues.length === 0,
    'error',
    webglDetected
      ? (immersiveIssues.length ? immersiveIssues.join('；') : '已检出 WebGL/Three.js：减动效降级、DPR 上限、可见性暂停与 webglcontextlost 恢复均齐备')
      : '未检出 WebGL/Three.js 场景（不适用，跳过）'
  );

  // 12. 360px carousel slide isolation & QR aspect-ratio zero-distortion contract
  const carouselOrQrIssues = [];
  let check12Applicable = false;
  const slideRuleRe = /\.(?:pr-slide|car-slide)\s*\{([^}]*)\}/g;
  for (const m of combinedCss.matchAll(slideRuleRe)) {
    const body = m[1];
    if (/position\s*:\s*absolute/i.test(body) && /opacity\s*:\s*0(?:\b|\s*;)/i.test(body)) {
      check12Applicable = true;
      if (!/visibility\s*:\s*hidden/i.test(body)) {
        carouselOrQrIssues.push('绝对定位非激活轮播帧仅靠 opacity:0 隐藏（缺少 visibility:hidden，窄屏会发生多帧盒模型叠压与触摸穿透）');
      }
    }
  }
  for (const h of allHtml) {
    for (const imgMatch of h.content.matchAll(/<img\b[^>]*>/gi)) {
      const tag = imgMatch[0];
      if (!/(?:qr|wechat|wxPay|zfb|knowledge-planet|二维码)/i.test(tag)) continue;
      check12Applicable = true;
      const wMatch = /\bwidth\s*=\s*["'](\d+)["']/i.exec(tag);
      const hMatch = /\bheight\s*=\s*["'](\d+)["']/i.exec(tag);
      if (wMatch && hMatch && wMatch[1] === hMatch[1]) {
        carouselOrQrIssues.push(`${h.file} 二维码 <img> 锁死正方形属性 width="${wMatch[1]}" height="${hMatch[1]}"（会导致横版公众号/竖版海报畸变，应移除固定宽高并外包 .qr-frame）`);
      }
    }
  }
  add(
    'mobile-360-qr-and-carousel',
    '360px 非激活轮播防叠压与二维码真画幅零畸变',
    carouselOrQrIssues.length === 0,
    'error',
    check12Applicable
      ? (carouselOrQrIssues.length ? carouselOrQrIssues.join('；') : '非激活轮播帧可见性隔离与二维码真画幅渲染均合规')
      : '未检出绝对定位轮播或二维码图片（不适用，跳过）'
  );

  // 13. Motion physics discipline (no scale(0) entrance, no overshoot spring on opacity)
  const motionPhysicsHits = [];
  for (const { file, content } of allCss) {
    const cleaned = stripCssCommentsPreserveExceptions(content);
    const lines = cleaned.split(/\r?\n/);
    lines.forEach((ln, idx) => {
      if (/design-exception|audit-ignore/i.test(ln)) return;
      if (/\b(?:from|0%)\s*\{[^}]*transform\s*:[^;}]*scale(?:3d)?\(\s*0(?:\.0+)?\s*(?:,|\))/i.test(ln)) {
        motionPhysicsHits.push(`${file}:${idx + 1} (禁止 scale(0) 入场，缩放起点应 >= 0.90)`);
      }
      const opacitySpring = /transition\s*:[^;]*opacity[^;]*cubic-bezier\(\s*[^,]+,\s*([^,]+),\s*[^,]+,\s*([^)]+)\)/i.exec(ln);
      if (opacitySpring && (Number(opacitySpring[1]) > 1 || Number(opacitySpring[2]) > 1 || Number(opacitySpring[1]) < 0 || Number(opacitySpring[2]) < 0)) {
        motionPhysicsHits.push(`${file}:${idx + 1} (过冲弹簧严禁喂给 opacity)`);
      }
    });
  }
  add(
    'motion-physics-discipline',
    '动效物理红线（禁 scale(0) 入场、禁 opacity 过冲弹簧）',
    motionPhysicsHits.length === 0,
    'error',
    motionPhysicsHits.length ? motionPhysicsHits.slice(0, 5).join('；') : '未检出 scale(0) 入场或 opacity 过冲弹簧违规'
  );

  // 14. AI slop copy hygiene in visible HTML / UI labels
  const copySlopHits = [];
  const COPY_SLOP_PATTERNS = [
    { label: '伪对比', re: /并非[^，。,\n]{1,20}[，,]?\s*而是|\bnot\s+just\s+[^,.\n]{1,28},\s*but\b/i },
    { label: '空洞修饰', re: /请放心|优雅地|无缝地|丝滑地|\brest\s+assured\b|\bseamlessly\b/i },
    { label: 'UI旁白', re: /点击下方按钮即可|\bclick\s+the\s+button\s+below\s+to\b/i },
    { label: '中文单字动词按钮', re: /<(?:button|a)\b[^>]*>\s*(?:问|看|改|选|填|停|换)\s*<\/(?:button|a)>/ }
  ];
  for (const { file, content } of allHtml) {
    const visible = stripHtmlNonVisible(content);
    const lines = visible.split(/\r?\n/);
    lines.forEach((ln, idx) => {
      if (/copy-slop-ignore|audit-ignore/i.test(ln)) return;
      for (const pat of COPY_SLOP_PATTERNS) {
        const m = pat.re.exec(ln);
        if (m) {
          copySlopHits.push(`${file}:${idx + 1} (${pat.label}: ${m[0].slice(0, 24)})`);
          break;
        }
      }
    });
  }
  add(
    'ai-slop-copy-hygiene',
    '去 AI 腔文案自查（禁伪对比/空洞安抚/UI旁白/单字动词）',
    copySlopHits.length === 0,
    'error',
    copySlopHits.length ? copySlopHits.slice(0, 5).join('；') : '可见 HTML 文案零 AI 腔与单字按钮动词'
  );

  // 15. No raw monetization / affiliate commission wording & rel="sponsored" check
  const monetizationHits = [];
  for (const { file, content } of allHtml) {
    const visibleLines = stripHtmlNonVisible(content).split(/\r?\n/);
    visibleLines.forEach((ln, idx) => {
      if (/audit-ignore|monetization-ignore|design-exception/i.test(ln)) return;
      for (const pat of RAW_MONETIZATION_PATTERNS) {
        const m = pat.re.exec(ln);
        if (m) {
          monetizationHits.push(`${file}:${idx + 1} (${pat.label}: ${m[0].slice(0, 28)})`);
          break;
        }
      }
      if (/<a\b[^>]*href=["'][^"']*(?:utm_source=affiliate|utm_content=aff_)[^"']*["'][^>]*target=["']_blank["'](?![^>]*rel=["'][^"']*sponsored)/i.test(ln)) {
        monetizationHits.push(`${file}:${idx + 1} (联盟外链缺少 rel="sponsored")`);
      }
    });
  }
  for (const { file, content } of allCode) {
    const lines = stripCodeBlockCommentsPreserveLines(content).split(/\r?\n/);
    lines.forEach((ln, idx) => {
      if (isCommentOnlyCodeLine(ln) || /audit-ignore|monetization-ignore|design-exception/i.test(ln)) return;
      for (const pat of RAW_MONETIZATION_PATTERNS) {
        const m = pat.re.exec(ln);
        if (m) {
          monetizationHits.push(`${file}:${idx + 1} (${pat.label}: ${m[0].slice(0, 28)})`);
          break;
        }
      }
      if (/<a\b[^>]*href=["'][^"']*(?:utm_source=affiliate|utm_content=aff_)[^"']*["'][^>]*target=["']_blank["'](?![^>]*rel=["'][^"']*sponsored)/i.test(ln)) {
        monetizationHits.push(`${file}:${idx + 1} (联盟外链缺少 rel="sponsored")`);
      }
    });
  }
  add(
    'no-raw-monetization-copy',
    '商业合作文案克制与联盟外链 sponsored 规范',
    monetizationHits.length === 0,
    'error',
    monetizationHits.length
      ? `检出 ${monetizationHits.length} 处直白盈利/返佣文案或缺失 sponsored：${monetizationHits.slice(0, 8).join('；')}`
      : '0 处直白返佣/推广披露/分成文案，联盟外链均规范标注'
  );

  // 16. No duplicate statistics panels or unsafe innerHTML cloning of stats containers
  const dupStatsHits = [];
  for (const { file, content } of allHtml) {
    const visible = stripHtmlNonVisible(content);
    const pulseCount = (visible.match(/\bclass=["'](?:[^"']*\s)?site-pulse(?:\s[^"']*)?["']/gi) || []).length;
    if (pulseCount >= 2) {
      dupStatsHits.push(`${file}: 同页重复渲染 .site-pulse 统计卡片 (${pulseCount} 处)`);
    }
    for (const uniqueStatId of ['vercount_value_site_pv', 'vercount_value_site_uv', 'hud-telemetry-online', 'hud-telemetry-today']) {
      const cnt = (visible.match(new RegExp(`\\bid=["']${uniqueStatId}["']`, 'g')) || []).length;
      if (cnt >= 2) {
        dupStatsHits.push(`${file}: 同页重复声明统计节点 #${uniqueStatId} (${cnt} 处)`);
      }
    }
  }
  for (const { file, content } of allCode) {
    const lines = stripCodeBlockCommentsPreserveLines(content).split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const ln = lines[i];
      if (isCommentOnlyCodeLine(ln) || /audit-ignore/i.test(ln)) continue;
      if (/\.innerHTML\s*=\s*[A-Za-z0-9_$.]+\.innerHTML\b/.test(ln)) {
        const beforeCtx = lines.slice(Math.max(0, i - 8), i + 1).join('\n');
        if (/about|stats|card/i.test(beforeCtx)) {
          const afterCtx = lines.slice(i, Math.min(lines.length, i + 10)).join('\n');
          const stripsStats = /(?:ms-about-stats|data-site-stats-panel|site-pulse)[\s\S]*?\.remove\s*\(/.test(afterCtx);
          if (!stripsStats) {
            dupStatsHits.push(`${file}:${i + 1} (innerHTML 克隆关于/卡片时未剥离统计面板，易致同屏重复渲染)`);
          }
        }
      }
    }
  }
  add(
    'no-duplicate-stats-panel',
    '统计面板单实例防重复渲染（同页去重 + 克隆剥离）',
    dupStatsHits.length === 0,
    'error',
    dupStatsHits.length
      ? `检出 ${dupStatsHits.length} 处统计面板重复风险：${dupStatsHits.slice(0, 6).join('；')}`
      : '0 处同页重复统计面板或未剥离统计块的 DOM 克隆'
  );

  const errors = checks.filter(c => !c.ok && c.level === 'error').length;
  const warnings = checks.filter(c => !c.ok && c.level === 'warn').length;
  return {
    targetDir,
    mode: effectiveMode,
    htmlCount: allHtml.length,
    cssCount: allCss.length,
    codeCount: allCode.length,
    ok: errors === 0,
    errors,
    warnings,
    checks
  };
}

function runNegativeSelfTest() {
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), 'fe-design-neg-'));
  try {
    fs.writeFileSync(
      path.join(sandbox, 'index.html'),
      [
        '<!doctype html>',
        '<html><head>',
        '<meta name="viewport" content="width=device-width, initial-scale=1, user-scalable=no">',
        '</head><body>',
        '<header><nav class="nav-links"><a href="https://example.com" target="_blank">A</a></nav></header>',
        '<div id="app-splash" class="app-loading"><span class="logo">Loading</span></div>',
        '<div id="dup">Lorem ipsum dolor</div><div id="dup">tb_user_daily_score.emotion_score</div>',
        '<p>由第一方 Worker · stats.hongmaple.top 与 self-hosted Worker 驱动，数据源实时同步自主站 SCALE OS。</p>',
        '<p>推广披露：通过此链接访问可能获得返佣，带来维护赞助。</p>',
        '<a href="/go/partner?utm_source=affiliate&ref=1" target="_blank" rel="noopener noreferrer">Partner</a>',
        '<div class="site-pulse"><span id="vercount_value_site_pv">—</span></div>',
        '<div class="site-pulse"><span id="hud-telemetry-online">—</span></div>',
        '<p>这并非普通页面，而是无缝地为您服务，请放心点击下方按钮即可。</p><button>改</button>',
        '<img src="assets/wechat-mp.png" width="128" height="128" loading="lazy">',
        '<button id="navToggle" class="nav-toggle" data-i18n="nav.menu">Menu</button>',
        '</body></html>'
      ].join('\n'),
      'utf8'
    );
    fs.writeFileSync(
      path.join(sandbox, 'app.js'),
      [
        'eval("1+1");',
        'const MIN_VISIBLE_MS = 9000;',
        'const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById("scene") });',
        'renderer.setAnimationLoop(() => {});',
        'function syncAboutCard() { const dstCard = document.querySelector("#aboutModal .about-card"); const srcCard = document.querySelector("#aboutSection .about-card"); dstCard.innerHTML = srcCard.innerHTML; }',
        '//# sourceMappingURL=app.js.map'
      ].join('\n'),
      'utf8'
    );
    fs.writeFileSync(
      path.join(sandbox, 'site.css'),
      [
        '* { backdrop-filter: blur(80px); }',
        '.hero { background: linear-gradient(135deg, #7c3aed, #3b82f6); box-shadow: 0 0 24px #a855f7; }',
        '.pr-slide { position: absolute; inset: 0; opacity: 0; pointer-events: none; }',
        '.fade { transition: opacity 220ms cubic-bezier(0.34, 1.56, 0.64, 1); }',
        '@keyframes popIn { from { transform: scale(0); opacity: 0; } to { transform: scale(1); opacity: 1; } }',
        '@media (max-width: 900px) { .nav-links { display: none; } }'
      ].join('\n'),
      'utf8'
    );

    const rep = auditFrontendDesign(sandbox, 'manual');
    const mustFail = [
      'narrow-nav-visible',
      'no-ai-slop-gradient',
      'theme-tokens-and-parity',
      'html-a11y-and-qr',
      'no-copy-tech-leak',
      'gpu-blur-discipline',
      'fe-security-hygiene',
      'ux-motion-discipline',
      'boot-splash-contract',
      'i18n-overflow-defense',
      'immersive-3d-runtime-contract',
      'mobile-360-qr-and-carousel',
      'motion-physics-discipline',
      'ai-slop-copy-hygiene',
      'no-raw-monetization-copy',
      'no-duplicate-stats-panel'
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

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log('用法: node scripts/fe-design-audit.mjs [--root <项目目录> | --roots <目录1,目录2> | --dir <前端目录>] [--mode auto|manual|glass] [--negative-test] [--json]');
    return;
  }

  if (opts.negativeTest) {
    const neg = runNegativeSelfTest();
    if (opts.json) {
      console.log(JSON.stringify(neg, null, 2));
    } else {
      console.log('\n=== fe-design-audit 负向自测 ===');
      console.log(`预期拦截 (${neg.expectedFailures.length}): ${neg.expectedFailures.join(', ')}`);
      console.log(`实际拦截 (${neg.caughtFailures.length}): ${neg.caughtFailures.join(', ')}`);
      console.log(`结论: ${neg.ok ? `PASS（${neg.expectedFailures.length} 类前端反模式全部精准阻断）` : `FAIL（漏检: ${neg.missed.join(', ')}）`}\n`);
    }
    process.exit(neg.ok ? 0 : 1);
  }

  if (opts.roots.length > 0) {
    const reports = [];
    for (const r of opts.roots) {
      const name = path.basename(r);
      if (!fs.existsSync(r) || !fs.statSync(r).isDirectory()) {
        reports.push({ site: name, root: r, ok: false, errors: 1, error: `目录不存在: ${r}`, checks: [] });
        continue;
      }
      const td = resolveTargetDirForRoot(r);
      const rep = auditFrontendDesign(td, opts.mode);
      reports.push({ site: name, root: r, ...rep });
    }
    const allOk = reports.every(r => r.ok);
    if (opts.json) {
      console.log(JSON.stringify({ ok: allOk, totalSites: reports.length, passedSites: reports.filter(r => r.ok).length, reports }, null, 2));
    } else {
      console.log(`\n=== fe-design-discipline 跨站矩阵静态审计 (${reports.length} 站) ===\n`);
      for (const r of reports) {
        const failed = (r.checks || []).filter(c => !c.ok && c.level === 'error');
        console.log(`${r.ok ? '[PASS]' : '[FAIL]'} ${r.site} (${r.targetDir || r.root}) — 错误 ${r.errors}`);
        for (const f of failed) {
          console.log(`   - [${f.id}] ${f.detail}`);
        }
      }
      console.log(`\n汇总: ${reports.filter(r => r.ok).length}/${reports.length} 站 PASS\n`);
    }
    process.exit(allOk ? 0 : 1);
  }

  const targetDir = resolveTargetDir(opts);
  if (!fs.existsSync(targetDir) || !fs.statSync(targetDir).isDirectory()) {
    const msg = `目录不存在: ${targetDir}`;
    if (opts.json) console.log(JSON.stringify({ ok: false, error: msg }));
    else console.error(`[ERROR] ${msg}`);
    process.exit(1);
  }

  const report = auditFrontendDesign(targetDir, opts.mode);
  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`\n=== fe-design-discipline 前端视觉与窄屏静态审计 ===`);
    console.log(`目标目录: ${report.targetDir}（模式: ${report.mode} · HTML ${report.htmlCount} · CSS ${report.cssCount} · Code ${report.codeCount}）\n`);
    for (const c of report.checks) {
      const mark = c.ok ? '[OK]' : (c.level === 'error' ? '[FAIL]' : '[WARN]');
      console.log(`${mark} ${c.name}: ${c.detail}`);
    }
    console.log(`\n汇总: 错误 ${report.errors} · 告警 ${report.warnings} · 结论 ${report.ok ? 'PASS' : 'BLOCKED'}\n`);
  }
  process.exit(report.ok ? 0 : 1);
}

main();
