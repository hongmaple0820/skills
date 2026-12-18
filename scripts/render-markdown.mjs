/**
 * 零依赖 Markdown → HTML 渲染器（只服务 Maple Skills 站内文档中心）。
 * 不引入 marked / markdown-it，白名单 HTML 清洗去掉 on* 与 javascript:，
 * 自动剥离 SKILL.md YAML frontmatter 并在正文顶部渲染为精简元数据条，
 * 同时保证所有二维码图片永不加 loading="lazy"。
 */
import { posix } from 'node:path';

const ALLOWED_TAGS = new Set([
  'a', 'img', 'br', 'p', 'div', 'span', 'strong', 'em', 'b', 'i',
  'code', 'sub', 'sup', 'details', 'summary', 'picture', 'source',
  'kbd', 'hr', 'small', 'center',
]);

const HTML_BLOCK_START = /^\s*<(p|div|details|table|figure|section|center)\b/i;
const HTML_BLOCK_END = {
  p: /<\/p>/i,
  div: /<\/div>/i,
  details: /<\/details>/i,
  table: /<\/table>/i,
  figure: /<\/figure>/i,
  section: /<\/section>/i,
  center: /<\/center>/i,
};
const QR_IMG_RE = /wechat|wxPay|zfb|qr|赞赏|公众号/i;

export function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeAttr(value) {
  return escapeHtml(value).replace(/'/g, '&#39;');
}

function toPosix(p) {
  return String(p).replace(/\\/g, '/');
}

function repoPathFor(docPath, rawUrl) {
  const clean = rawUrl.split('#')[0].split('?')[0];
  if (!clean || clean.startsWith('/')) return null;
  const resolved = posix.normalize(posix.join(posix.dirname(toPosix(docPath)), clean));
  if (resolved.startsWith('..')) return null;
  return resolved;
}

function rewriteUrl(rawUrl, ctx, kind) {
  const url = String(rawUrl).trim();
  if (!url || url.startsWith('#') || /^(https?:|mailto:|tel:|data:|\/\/|\/)/i.test(url)) return url;
  const repoPath = repoPathFor(ctx.docPath, url);
  if (!repoPath) return url;
  const hashIndex = url.indexOf('#');
  const fragment = hashIndex >= 0 ? url.slice(hashIndex) : '';
  if (kind === 'image') {
    if (repoPath.startsWith('site/')) return `./${repoPath.slice('site/'.length)}${fragment}`;
    if (repoPath.startsWith('packages/agent-skills/assets/')) {
      return `./assets/${posix.basename(repoPath)}${fragment}`;
    }
    return `https://raw.githubusercontent.com/${ctx.repo}/${ctx.branch}/${repoPath}`;
  }
  const slug = ctx.slugByPath.get(repoPath);
  if (slug && !fragment) return `#doc/${slug}`;
  if (!posix.extname(repoPath)) return `https://github.com/${ctx.repo}/tree/${ctx.branch}/${repoPath}${fragment}`;
  return `https://github.com/${ctx.repo}/blob/${ctx.branch}/${repoPath}${fragment}`;
}

function isExternal(url) {
  return /^(https?:)?\/\//i.test(url) || /^mailto:/i.test(url);
}

function linkTag(url, innerHtml, ctx, title = '') {
  const href = rewriteUrl(url, ctx, 'link');
  const attrs = [
    `href="${escapeAttr(href)}"`,
    title ? `title="${escapeAttr(title)}"` : '',
    isExternal(href) ? 'target="_blank" rel="noopener"' : '',
  ].filter(Boolean).join(' ');
  return `<a ${attrs}>${innerHtml}</a>`;
}

function imageTag(src, alt, ctx, title = '') {
  const finalSrc = rewriteUrl(src, ctx, 'image');
  const isQr = QR_IMG_RE.test(finalSrc) || QR_IMG_RE.test(alt);
  const attrs = [
    `src="${escapeAttr(finalSrc)}"`,
    `alt="${escapeAttr(alt)}"`,
    title ? `title="${escapeAttr(title)}"` : '',
    isQr ? '' : 'loading="lazy"',
  ].filter(Boolean).join(' ');
  return `<img ${attrs} />`;
}

function sanitizeTag(tag, ctx) {
  const name = /^<\/?\s*([a-zA-Z][a-zA-Z0-9-]*)/.exec(tag)?.[1]?.toLowerCase();
  if (!name || !ALLOWED_TAGS.has(name)) return null;
  if (/^<\//.test(tag)) return `</${name}>`;
  if (name === 'br' || name === 'hr') return `<${name} />`;
  let clean = tag.replace(/\s+on[a-zA-Z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/g, '');
  clean = clean.replace(/javascript:/gi, '');
  const href = /\shref\s*=\s*"([^"]*)"/i.exec(clean) || /\shref\s*=\s*'([^']*)'/i.exec(clean);
  const src = /\ssrc\s*=\s*"([^"]*)"/i.exec(clean) || /\ssrc\s*=\s*'([^']*)'/i.exec(clean);
  if (name === 'img' && src) {
    const finalSrc = rewriteUrl(src[1].replace(/&amp;/g, '&'), ctx, 'image');
    clean = clean.replace(/\ssrc\s*=\s*("[^"]*"|'[^']*')/i, ` src="${escapeAttr(finalSrc)}"`);
    if (QR_IMG_RE.test(finalSrc)) {
      clean = clean.replace(/\s+loading\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
    }
    if (!/\salt\s*=/i.test(clean)) clean = clean.replace(/\s*\/?>$/, ' alt="" />');
  }
  if (name === 'a' && href) {
    const finalHref = rewriteUrl(href[1].replace(/&amp;/g, '&'), ctx, 'link');
    clean = clean.replace(/\shref\s*=\s*("[^"]*"|'[^']*')/i, ` href="${escapeAttr(finalHref)}"`);
    if (isExternal(finalHref) && !/\starget\s*=/i.test(clean)) {
      clean = clean.replace(/\s*>\s*$/, ' target="_blank" rel="noopener">');
    }
  }
  return clean;
}

function sanitizeHtmlBlock(html, ctx) {
  return html.replace(/<\/?[a-zA-Z][^>]*>/g, (tag) => sanitizeTag(tag, ctx) ?? escapeHtml(tag));
}

function formatEmphasis(text) {
  return text
    .replace(/\*\*\*([^*]+)\*\*\*/g, '<strong><em>$1</em></strong>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/__([^_]+)__/g, '<strong>$1</strong>')
    .replace(/~~([^~]+)~~/g, '<del>$1</del>')
    .replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>');
}

export function renderInline(text, ctx) {
  const stash = [];
  const hold = (html) => {
    stash.push(html);
    return `\u0000${stash.length - 1}\u0000`;
  };

  let value = String(text);
  value = value.replace(/(`+)([^`]|[^`][\s\S]*?[^`])\1(?!`)/g, (_, _ticks, code) =>
    hold(`<code>${escapeHtml(code.trim())}</code>`),
  );
  value = value.replace(/<\/?[a-zA-Z][^>]*>/g, (tag) => {
    const sanitized = sanitizeTag(tag, ctx);
    return sanitized ? hold(sanitized) : tag;
  });
  value = value.replace(/<((?:https?:\/\/|mailto:)[^>\s]+)>/g, (_, url) =>
    hold(linkTag(url, escapeHtml(url), ctx)),
  );
  value = value.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+["']([^"']*)["'])?\)/g, (_, alt, url, title) =>
    hold(imageTag(url, alt, ctx, title ?? '')),
  );
  value = value.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+["']([^"']*)["'])?\)/g, (_, inner, url, title) =>
    hold(linkTag(url, formatEmphasis(escapeHtml(inner)), ctx, title ?? '')),
  );
  value = escapeHtml(value);
  value = formatEmphasis(value);
  for (let guard = 0; guard < 8 && value.includes('\u0000'); guard += 1) {
    value = value.replace(/\u0000(\d+)\u0000/g, (_, index) => stash[Number(index)] ?? '');
  }
  return value;
}

function splitTableRow(line) {
  let row = line.trim();
  if (row.startsWith('|')) row = row.slice(1);
  if (row.endsWith('|')) row = row.slice(0, -1);
  return row.split('|').map((cell) => cell.trim());
}

function parseTableAlign(separatorLine) {
  return splitTableRow(separatorLine).map((cell) => {
    const left = cell.startsWith(':');
    const right = cell.endsWith(':');
    if (left && right) return 'center';
    if (right) return 'right';
    if (left) return 'left';
    return '';
  });
}

function isHr(line) {
  return /^\s*((\*|-|_)\s*){3,}$/.test(line);
}

function isListItem(line) {
  return /^\s*([-*+]|\d+[.)])\s+/.test(line);
}

function isTableStart(lines, index) {
  const line = lines[index] ?? '';
  const next = lines[index + 1] ?? '';
  return line.includes('|') && /^\s*\|?\s*:?-{2,}/.test(next);
}

function isBlockStart(lines, index) {
  const line = lines[index] ?? '';
  return (
    /^\s*$/.test(line)
    || /^\s*(```|~~~)/.test(line)
    || /^#{1,6}\s+/.test(line)
    || /^\s*>/.test(line)
    || isHr(line)
    || isListItem(line)
    || HTML_BLOCK_START.test(line)
    || /^\s*<!--/.test(line)
    || isTableStart(lines, index)
  );
}

function smartJoin(lines) {
  let output = '';
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (!output) {
      output = line;
      continue;
    }
    const last = output[output.length - 1];
    const first = line[0];
    const cjkBoundary = /[\u2e80-\u9fff\uff00-\uffef]/.test(last) || /[\u2e80-\u9fff\uff00-\uffef]/.test(first);
    output += cjkBoundary ? line : ` ${line}`;
  }
  return output;
}

function renderBlocks(lines, ctx) {
  let html = '';
  let i = 0;
  const n = lines.length;

  while (i < n) {
    const line = lines[i];

    if (/^\s*$/.test(line)) {
      i += 1;
      continue;
    }

    const fence = /^\s*(```+|~~~+)(.*)$/.exec(line);
    if (fence) {
      const marker = fence[1][0];
      const fenceLength = fence[1].length;
      const lang = fence[2].trim().split(/\s+/)[0] ?? '';
      const codeLines = [];
      i += 1;
      while (i < n) {
        const closing = new RegExp(`^\\s*${marker}{${fenceLength},}\\s*$`);
        if (closing.test(lines[i])) {
          i += 1;
          break;
        }
        codeLines.push(lines[i]);
        i += 1;
      }
      html += `<pre class="doc-pre"><code${lang ? ` class="language-${escapeAttr(lang)}"` : ''}>${escapeHtml(codeLines.join('\n'))}</code></pre>`;
      continue;
    }

    const htmlStart = HTML_BLOCK_START.exec(line);
    if (htmlStart) {
      const tag = htmlStart[1].toLowerCase();
      const endPattern = HTML_BLOCK_END[tag] ?? new RegExp(`</${tag}>`, 'i');
      const block = [];
      while (i < n) {
        block.push(lines[i]);
        if (endPattern.test(lines[i])) {
          i += 1;
          break;
        }
        i += 1;
      }
      html += sanitizeHtmlBlock(block.join('\n'), ctx);
      continue;
    }

    if (/^\s*<!--/.test(line)) {
      while (i < n && !/-->/.test(lines[i])) i += 1;
      i += 1;
      continue;
    }

    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      const level = heading[1].length;
      html += `<h${level}>${renderInline(heading[2].trim(), ctx)}</h${level}>`;
      i += 1;
      continue;
    }

    if (isHr(line)) {
      html += '<hr />';
      i += 1;
      continue;
    }

    if (/^\s*>/.test(line)) {
      const quoteLines = [];
      while (i < n && /^\s*>/.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^\s*>\s?/, ''));
        i += 1;
      }
      html += `<blockquote>${renderBlocks(quoteLines, ctx)}</blockquote>`;
      continue;
    }

    if (isTableStart(lines, i)) {
      const header = splitTableRow(lines[i]);
      const align = parseTableAlign(lines[i + 1]);
      i += 2;
      const rows = [];
      while (i < n && lines[i].includes('|') && !/^\s*$/.test(lines[i])) {
        rows.push(splitTableRow(lines[i]));
        i += 1;
      }
      const cell = (text, index, tag) => {
        const style = align[index] ? ` style="text-align:${align[index]}"` : '';
        return `<${tag}${style}>${renderInline(text, ctx)}</${tag}>`;
      };
      html += '<div class="doc-table-wrap"><table class="doc-table"><thead><tr>'
        + header.map((text, index) => cell(text, index, 'th')).join('')
        + '</tr></thead><tbody>'
        + rows.map((row) => `<tr>${header.map((_, index) => cell(row[index] ?? '', index, 'td')).join('')}</tr>`).join('')
        + '</tbody></table></div>';
      continue;
    }

    if (isListItem(line)) {
      const ordered = /^\s*\d+[.)]\s+/.test(line);
      const items = [];
      while (i < n) {
        const current = lines[i];
        const match = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/.exec(current);
        if (!match) {
          if (items.length && /^\s{2,}\S/.test(current)) {
            items[items.length - 1] += ` ${current.trim()}`;
            i += 1;
            continue;
          }
          break;
        }
        let text = match[3];
        const checkbox = /^\[([ xX])\]\s+(.*)$/.exec(text);
        if (checkbox) text = `${checkbox[1].toLowerCase() === 'x' ? '☑' : '☐'} ${checkbox[2]}`;
        items.push(text);
        i += 1;
        while (i < n && /^\s{2,}\S/.test(lines[i]) && !isListItem(lines[i])) {
          items[items.length - 1] += ` ${lines[i].trim()}`;
          i += 1;
        }
      }
      const tag = ordered ? 'ol' : 'ul';
      html += `<${tag} class="doc-list">${items.map((item) => `<li>${renderInline(item, ctx)}</li>`).join('')}</${tag}>`;
      continue;
    }

    const paragraph = [];
    while (i < n && !isBlockStart(lines, i)) {
      paragraph.push(lines[i]);
      i += 1;
    }
    if (paragraph.length) {
      const labelLines = paragraph.length > 1 && paragraph.every((item) => /^\s*\*\*[^*]+\*\*/.test(item));
      const body = labelLines
        ? paragraph.map((item) => renderInline(item.trim(), ctx)).join('<br />')
        : renderInline(smartJoin(paragraph), ctx);
      html += `<p>${body}</p>`;
    } else {
      html += `<p>${renderInline(line.trim(), ctx)}</p>`;
      i += 1;
    }
  }

  return html;
}

function extractFrontmatter(source) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(source);
  if (!m) return { meta: null, body: source };
  const meta = {};
  let section = '';
  for (const line of m[1].split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const nested = /^\s{2,}([a-zA-Z0-9_-]+):\s*(.*)$/.exec(line);
    if (nested && section) {
      meta[`${section}.${nested[1]}`] = nested[2].trim().replace(/^["']|["']$/g, '');
      continue;
    }
    const top = /^([a-zA-Z0-9_-]+):\s*(.*)$/.exec(line);
    if (top) {
      const val = top[2].trim();
      if (!val) section = top[1];
      else {
        section = '';
        meta[top[1]] = val.replace(/^["']|["']$/g, '');
      }
    }
  }
  return { meta, body: source.slice(m[0].length) };
}

function extractTitle(source) {
  for (const line of source.split(/\r?\n/)) {
    const match = /^#\s+(.+?)\s*$/.exec(line);
    if (match) {
      return match[1]
        .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
        .replace(/[`*_~]/g, '')
        .trim();
    }
  }
  return '';
}

export function renderMarkdown(source, ctx) {
  const normalized = String(source).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const { meta, body } = extractFrontmatter(normalized);
  let headerHtml = '';
  if (meta) {
    const chips = [
      meta.name ? `<span><b>SKILL</b> ${escapeHtml(meta.name)}</span>` : '',
      meta['metadata.version'] ? `<span><b>VER</b> ${escapeHtml(meta['metadata.version'])}</span>` : '',
      meta['metadata.category'] ? `<span><b>CAT</b> ${escapeHtml(meta['metadata.category'])}</span>` : '',
      meta.license ? `<span><b>LICENSE</b> ${escapeHtml(meta.license)}</span>` : '',
    ].filter(Boolean);
    if (chips.length) {
      headerHtml = `<div class="doc-frontmatter mono">${chips.join('')}</div>`;
    }
  }
  return {
    title: extractTitle(body) || (meta && meta.name) || '',
    html: headerHtml + renderBlocks(body.split('\n'), ctx),
  };
}
