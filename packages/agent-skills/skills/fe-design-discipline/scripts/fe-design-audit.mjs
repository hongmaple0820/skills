#!/usr/bin/env node
/**
 * fe-design-discipline 前端视觉与企业级交互静态审计脚本（零 npm 依赖 ESM，Node >= 18）
 *
 * 检查项（14 项静态门禁）：
 *   1. narrow-nav-visible：检测 @media (max-width: ...) 中将主导航（.nav/.nav-links/.site-nav/.top-nav/header nav）
 *      直接 display:none 且页面无移动端菜单开关/抽屉兜底的反模式
 *   2. no-ai-slop-gradient：在工程手册/文档站模式（manual）拦截典型 AI 紫蓝霓虹渐变与荧光阴影（支持 design-exception 豁免）
 *   3. theme-tokens-and-parity：校验 CSS 具备 :root 设计 Token、双主题支持（[data-theme=]/prefers-color-scheme/.dark）与 border-box
 *   4. html-a11y-and-qr：校验 <meta name="viewport">（禁 user-scalable=no / maximum-scale=1）、零重复 DOM id、favicon 声明与二维码禁用 loading="lazy"
 *   5. no-copy-tech-leak：拦截 HTML 正文泄露数据库表/SQL（tb_user_ / SELECT * FROM）或 Lorem ipsum 占位文案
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
 *
 * 用法：
 *   node scripts/fe-design-audit.mjs --root <项目根目录> [--mode auto|manual|glass] [--json]
 *   node scripts/fe-design-audit.mjs --dir <前端或docs目录> [--mode auto|manual|glass] [--json]
 *   node scripts/fe-design-audit.mjs --negative-test [--json]
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build', 'target', '.vitest', '.tmp', '.tmp-shots', 'vendor', 'pages', 'api']);
const PRIMARY_NAV_TARGET_RE = /(?:^|[\s>+~])(?:\.nav-links|\.site-nav|\.top-nav|\.header-nav|\.primary-nav|\.main-nav|\.nav|header\s+nav)$/i;
const MOBILE_MENU_FALLBACK_RE = /(?:nav-toggle|menu-toggle|mobile-nav|mobile-menu|nav-drawer|hamburger|aria-controls=["'][^"']*nav)/i;
const NEON_PURPLE_RE = /(?:#(?:7c3aed|8b5cf6|a855f7|9333ea|c026d3|a21caf|764ba2|667eea|d946ef)\b|rgba?\(\s*(?:124,\s*58,\s*237|139,\s*92,\s*246|168,\s*85,\s*247|147,\s*51,\s*234|217,\s*70,\s*239))/i;
const NEON_BLUE_CYAN_RE = /(?:#(?:3b82f6|06b6d4|22d3ee|6366f1|4f46e5|2563eb|00f5ff)\b|rgba?\(\s*(?:59,\s*130,\s*246|6,\s*182,\s*212|99,\s*102,\s*241))/i;
const TECH_LEAK_RE = /\btb_[a-z0-9_]+\.[a-z0-9_]+|\bSELECT\s+\*\s+FROM\b|\bLorem\s+ipsum\b/i;
const SPLASH_MARKUP_RE = /<(?:div|section|main|aside|dialog)\b[^>]*(?:id|class)\s*=\s*["'][^"']*(?:boot|splash|launch-screen|app-loading|loading-screen|splash-screen|preloader)[^"']*["']/i;
const MIN_VISIBLE_RE = /(?:MIN_VISIBLE_MS|MIN_DISPLAY_MS|MIN_SPLASH_MS|MIN_SPLASH_DURATION|minVisibleMs|minDisplayMs|minSplashMs)\s*=\s*([0-9][0-9_]*)/;

function parseArgs(argv) {
  const opts = { root: '', dir: '', mode: 'auto', json: false, negativeTest: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') opts.help = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--negative-test') opts.negativeTest = true;
    else if (a === '--root' && argv[i + 1]) opts.root = path.resolve(argv[++i]);
    else if (a.startsWith('--root=')) opts.root = path.resolve(a.slice('--root='.length));
    else if (a === '--dir' && argv[i + 1]) opts.dir = path.resolve(argv[++i]);
    else if (a.startsWith('--dir=')) opts.dir = path.resolve(a.slice('--dir='.length));
    else if (a === '--mode' && argv[i + 1]) opts.mode = argv[++i].toLowerCase();
    else if (a.startsWith('--mode=')) opts.mode = a.slice('--mode='.length).toLowerCase();
  }
  return opts;
}

function collectFiles(dir, exts, out = [], depth = 0) {
  if (depth > 3 || !fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) {
      if (SKIP_DIRS.has(e.name) || e.name.startsWith('.')) continue;
      collectFiles(path.join(dir, e.name), exts, out, depth + 1);
    } else if (e.isFile() && exts.has(path.extname(e.name).toLowerCase())) {
      out.push(path.join(dir, e.name));
    }
  }
  return out;
}

function stripCssCommentsPreserveExceptions(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, (m) => (/design-exception/i.test(m) ? m : ''));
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

function resolveTargetDir(opts) {
  if (opts.dir) return opts.dir;
  const base = opts.root || process.cwd();
  const siteIndex = path.join(base, 'site', 'index.html');
  if (fs.existsSync(siteIndex)) return path.join(base, 'site');
  const docsIndex = path.join(base, 'docs', 'index.html');
  if (fs.existsSync(docsIndex)) return path.join(base, 'docs');
  const srcStyles = path.join(base, 'src', 'styles');
  if (fs.existsSync(srcStyles) && fs.existsSync(path.join(base, 'index.html'))) return base;
  return base;
}

export function auditFrontendDesign(targetDir, requestedMode = 'auto') {
  const checks = [];
  const add = (id, name, ok, level, detail) => checks.push({ id, name, ok, level, detail });

  const htmlFiles = collectFiles(targetDir, new Set(['.html', '.htm']));
  const cssFiles = collectFiles(targetDir, new Set(['.css']));
  const allHtml = htmlFiles.map(f => ({ file: path.relative(targetDir, f), content: fs.readFileSync(f, 'utf8') }));
  const allCss = cssFiles.map(f => ({ file: path.relative(targetDir, f), content: fs.readFileSync(f, 'utf8') }));

  if (allHtml.length === 0 && allCss.length === 0) {
    add('files-present', '前端 HTML / CSS 资产发现', false, 'error', `未在 ${targetDir} 检出任何 .html 或 .css 文件`);
    return { targetDir, mode: requestedMode, ok: false, errors: 1, warnings: 0, checks };
  }

  const combinedCss = allCss.map(c => c.content).join('\n');
  const combinedHtml = allHtml.map(h => h.content).join('\n');

  let effectiveMode = requestedMode;
  if (effectiveMode === 'auto') {
    const looksGlass = /--lg-capsule|--lg-blur|--ds-surface-shell/i.test(combinedCss);
    effectiveMode = looksGlass ? 'glass' : 'manual';
  }

  // 1. Narrow viewport nav anti-hide check
  const hasMobileMenuFallback = MOBILE_MENU_FALLBACK_RE.test(combinedHtml) && MOBILE_MENU_FALLBACK_RE.test(combinedCss);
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
    hasRootTokens && hasThemeSwitch,
    'error',
    tokenIssues.length ? tokenIssues.join('；') : `已核验 ${allCss.length} 份 CSS：:root Token、多主题与 border-box 齐全`
  );

  // 4. HTML A11y, viewport, favicon & QR non-lazy
  const htmlIssues = [];
  for (const { file, content } of allHtml) {
    // Fragments (splash snippets, partials injected at build time) have no <head>,
    // so viewport / favicon requirements only apply to real documents.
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

  // 5. No DB/SQL/placeholder copy leak in HTML
  const leakHits = [];
  for (const { file, content } of allHtml) {
    const visibleText = content
      .replace(/<script\b[\s\S]*?<\/script>/gi, '')
      .replace(/<style\b[\s\S]*?<\/style>/gi, '');
    const m = TECH_LEAK_RE.exec(visibleText);
    if (m) leakHits.push(`${file} (${m[0]})`);
  }
  add(
    'no-copy-tech-leak',
    '页面文案零技术黑话与占位符泄漏',
    leakHits.length === 0,
    'error',
    leakHits.length ? `检出疑似数据库字段/占位文案泄漏：${leakHits.join('；')}` : '0 处数据库字段或 Lorem ipsum 占位泄漏'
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
  const codeFiles = collectFiles(targetDir, new Set(['.js', '.ts', '.jsx', '.tsx', '.vue']));
  const allCode = codeFiles.map(f => ({ file: path.relative(targetDir, f), content: fs.readFileSync(f, 'utf8') }));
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
      if (/\bdocument\.write\s*\(|\beval\(/.test(ln)) {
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
  const allRuntimeCode = [...allCode, ...allHtml].map(c => c.content).join('\n');
  // 仅在真实 WebGL 代码上触发（大小写敏感的 `THREE.` 命名空间 / WebGLRenderer / getContext('webgl')），
  // 避免命中普通文案（如 "Three.js r160 · …" 介绍字符串）造成误报。
  const webglDetected = /(?:^|[^A-Za-z0-9_$])THREE\.|\bWebGLRenderer\b|getContext\s*\(\s*['"](?:webgl2?|experimental-webgl)['"]/.test(allRuntimeCode);
  const immersiveIssues = [];
  if (webglDetected) {
    const motionText = `${allRuntimeCode}\n${combinedCss}`;
    if (!/prefers-reduced-motion\s*:\s*reduce/i.test(motionText)) {
      immersiveIssues.push('缺少 prefers-reduced-motion 降级（应关闭自动环绕或降低粒子/动画强度）');
    }
    // DPR 上限：接受 Math.min(devicePixelRatio, <=2 的数字字面量) 或任意常量标识符
    // （如 DPR_CAP / MAX_PIXEL_RATIO / qualityCap；若同文件能解析到其数值定义则要求 <= 2）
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
        carouselOrQrIssues.push(`${h.rel} 二维码 <img> 锁死正方形属性 width="${wMatch[1]}" height="${hMatch[1]}"（会导致横版公众号/竖版海报畸变，应移除固定宽高并外包 .qr-frame）`);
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
    const visible = content
      .replace(/<script\b[\s\S]*?<\/script>/gi, '')
      .replace(/<style\b[\s\S]*?<\/style>/gi, '');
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

  const errors = checks.filter(c => !c.ok && c.level === 'error').length;
  const warnings = checks.filter(c => !c.ok && c.level === 'warn').length;
  return { targetDir, mode: effectiveMode, htmlCount: allHtml.length, cssCount: allCss.length, ok: errors === 0, errors, warnings, checks };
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
        '<p>这并非普通页面，而是无缝地为您服务，请放心点击下方按钮即可。</p><button>改</button>',
        '<img src="assets/wechat-mp.png" width="128" height="128" loading="lazy">',
        '<button id="navToggle" class="nav-toggle" data-i18n="nav.menu">Menu</button>',
        '</body></html>'
      ].join('\n'),
      'utf8'
    );
    fs.writeFileSync(
      path.join(sandbox, 'app.js'),
      'eval("1+1");\nconst MIN_VISIBLE_MS = 9000;\nconst renderer = new THREE.WebGLRenderer({ canvas: document.getElementById("scene") });\nrenderer.setAnimationLoop(() => {});\n// no skip button, no Escape handler, no teardown, no DPR cap, no visibility pause, no contextlost\n//# sourceMappingURL=app.js.map\n',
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
      'ai-slop-copy-hygiene'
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
    console.log('用法: node scripts/fe-design-audit.mjs [--root <项目目录> | --dir <前端目录>] [--mode auto|manual|glass] [--negative-test] [--json]');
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
    console.log(`目标目录: ${report.targetDir}（模式: ${report.mode} · HTML ${report.htmlCount} · CSS ${report.cssCount}）\n`);
    for (const c of report.checks) {
      const mark = c.ok ? '[OK]' : (c.level === 'error' ? '[FAIL]' : '[WARN]');
      console.log(`${mark} ${c.name}: ${c.detail}`);
    }
    console.log(`\n汇总: 错误 ${report.errors} · 告警 ${report.warnings} · 结论 ${report.ok ? 'PASS' : 'BLOCKED'}\n`);
  }
  process.exit(report.ok ? 0 : 1);
}

main();
