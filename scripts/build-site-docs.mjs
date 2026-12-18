#!/usr/bin/env node
/**
 * 将仓库核心 Markdown、LICENSE 与全部 10 个 SKILL.md 预渲染为官网静态 JS
 * （site/docs-manifest.js 与 site/pages/<slug>.js），供零构建官网在 https:// 与 file:// 下直接使用。
 *
 * 用法：
 *   node scripts/build-site-docs.mjs          # 生成或刷新 site/docs-manifest.js 与 site/pages/*.js
 *   node scripts/build-site-docs.mjs --check  # 仅校验产物与品牌图标是否最新（CI/发版门禁）
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { escapeHtml, renderMarkdown } from './render-markdown.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const REPO = 'hongmaple0820/skills';
const BRANCH = 'main';

const CATALOG_PATH = path.join(ROOT, 'packages', 'agent-skills', 'skills-catalog.json');
const SITE_DIR = path.join(ROOT, 'site');
const PAGES_DIR = path.join(SITE_DIR, 'pages');
const MANIFEST_PATH = path.join(SITE_DIR, 'docs-manifest.js');
const BRAND_SRC = path.join(ROOT, 'assets', 'brand', 'maple-skills-icon.svg');
const BRAND_DST = path.join(SITE_DIR, 'assets', 'maple-skills-icon.svg');

const STATIC_DOCS = [
  { slug: 'tutorials', group: 'guides', title: '实用教程（5 分钟上手与流水线）', titleEn: 'Tutorials & Quickstart', file: 'TUTORIALS.md' },
  { slug: 'faq', group: 'guides', title: '常见问题解答（FAQ）', titleEn: 'Frequently Asked Questions', file: 'FAQ.md' },
  { slug: 'skills-index', group: 'guides', title: '10 项核心技能总索引', titleEn: 'Skills Index (SSOT)', file: 'packages/agent-skills/SKILLS_INDEX.md' },
  { slug: 'pkg-readme-zh', group: 'guides', title: '插件包完整文档（中文）', titleEn: 'Package Docs (ZH)', file: 'packages/agent-skills/README.zh-CN.md' },
  { slug: 'pkg-readme-en', group: 'guides', title: '插件包完整文档（English）', titleEn: 'Package Docs (EN)', file: 'packages/agent-skills/README.md' },
  { slug: 'workflow-platform', group: 'guides', title: 'Python Workflow 平台说明', titleEn: 'Python Workflow Platform', file: 'apps/workflow-platform/README.md' },
  { slug: 'readme', group: 'guides', title: '仓库首页说明（中文）', titleEn: 'Repository README (ZH)', file: 'README.md' },
  { slug: 'readme-en', group: 'guides', title: '仓库首页说明（English）', titleEn: 'Repository README (EN)', file: '.github/README.md' },
  { slug: 'roadmap', group: 'guides', title: '演进路线图（ROADMAP）', titleEn: 'Roadmap', file: 'ROADMAP.md' },
  { slug: 'changelog', group: 'guides', title: '版本更新日志（CHANGELOG）', titleEn: 'Changelog', file: 'CHANGELOG.md' },
  { slug: 'license', group: 'guides', title: '双轨许可协议（Community License v2.0）', titleEn: 'Community License v2.0', file: 'LICENSE', plain: true },
];

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function sha1Hex(text) {
  return crypto.createHash('sha1').update(text).digest('hex').slice(0, 12);
}

function listDirFiles(dir, prefix) {
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) return [];
  return fs.readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isFile() && !/\.local\./i.test(e.name))
    .map((e) => `${prefix}/${e.name}`)
    .sort();
}

function buildCatalogEntries(catalog) {
  return (catalog.skills || []).map((skill) => {
    const skillDir = path.join(ROOT, 'packages', 'agent-skills', 'skills', skill.id);
    const refs = listDirFiles(path.join(skillDir, 'references'), 'references');
    const scripts = listDirFiles(path.join(skillDir, 'scripts'), 'scripts');
    const templates = listDirFiles(path.join(skillDir, 'templates'), 'templates');
    const primaryScript = scripts[0] || (fs.existsSync(path.join(skillDir, 'evals', 'triggers.json')) ? 'evals/triggers.json' : 'SKILL.md');
    const parts = String(skill.summary || '').split(/(?=适用于)/);
    const enDesc = parts[0].trim();
    const zhDesc = (parts.slice(1).join('') || skill.title || '').trim();
    return {
      id: skill.id,
      version: skill.version || '1.0.0',
      category: skill.category || 'engineering',
      title: skill.title,
      enTitle: skill.id.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      zhDesc,
      enDesc,
      tags: Array.isArray(skill.tags) ? skill.tags : [],
      refsCount: refs.length,
      scriptsCount: scripts.length,
      templatesCount: templates.length,
      auditScript: `skills/${skill.id}/${primaryScript}`,
      docSlug: `skill-${skill.id}`,
      file: `packages/agent-skills/skills/${skill.id}/SKILL.md`,
    };
  });
}

function renderDocPage(entry, rawSource, slugByPath) {
  if (entry.plain) {
    const html = `<pre class="doc-pre"><code>${escapeHtml(rawSource.replace(/\r\n?/g, '\n'))}</code></pre>`;
    return { title: entry.title, html };
  }
  const rendered = renderMarkdown(rawSource, { repo: REPO, branch: BRANCH, docPath: entry.file, slugByPath });
  return {
    title: entry.title || rendered.title,
    html: rendered.html,
  };
}

export function buildSiteDocs({ check = false } = {}) {
  const errors = [];
  if (!fs.existsSync(CATALOG_PATH)) {
    throw new Error(`缺少技能清单一源: ${CATALOG_PATH}`);
  }
  if (!fs.existsSync(BRAND_SRC)) {
    errors.push(`缺少官方品牌图标源文件: ${path.relative(ROOT, BRAND_SRC)}`);
  } else if (!fs.existsSync(BRAND_DST)) {
    if (check) {
      errors.push(`站点缺少品牌图标副本: ${path.relative(ROOT, BRAND_DST)}`);
    } else {
      fs.mkdirSync(path.dirname(BRAND_DST), { recursive: true });
      fs.copyFileSync(BRAND_SRC, BRAND_DST);
    }
  } else if (sha256(fs.readFileSync(BRAND_SRC)) !== sha256(fs.readFileSync(BRAND_DST))) {
    if (check) {
      errors.push(`品牌图标副本与源文件不一致: ${path.relative(ROOT, BRAND_DST)}`);
    } else {
      fs.copyFileSync(BRAND_SRC, BRAND_DST);
    }
  }

  const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));
  const catalogEntries = buildCatalogEntries(catalog);
  const skillDocs = catalogEntries.map((skill) => ({
    slug: skill.docSlug,
    group: 'skills',
    title: `${skill.id} · ${skill.title}`,
    titleEn: `${skill.id} (v${skill.version})`,
    file: skill.file,
  }));

  const allEntries = [...STATIC_DOCS, ...skillDocs];
  const slugByPath = new Map(allEntries.map((d) => [d.file.replace(/\\/g, '/'), d.slug]));

  const manifestDocs = [];
  const expectedFiles = new Map();

  for (const entry of allEntries) {
    const absPath = path.join(ROOT, entry.file);
    if (!fs.existsSync(absPath)) {
      errors.push(`文档源文件不存在: ${entry.file}`);
      continue;
    }
    const raw = fs.readFileSync(absPath, 'utf8');
    const rendered = renderDocPage(entry, raw, slugByPath);
    const payload = {
      slug: entry.slug,
      group: entry.group,
      title: entry.title,
      titleEn: entry.titleEn,
      heading: rendered.title,
      file: entry.file,
      html: rendered.html,
    };
    const jsText = `window.MAPLE_SKILLS_PAGES = window.MAPLE_SKILLS_PAGES || {};\nwindow.MAPLE_SKILLS_PAGES[${JSON.stringify(entry.slug)}] = ${JSON.stringify(payload)};\n`;
    const hash = sha1Hex(jsText);
    const pagePath = path.join(PAGES_DIR, `${entry.slug}.js`);
    expectedFiles.set(`${entry.slug}.js`, { pagePath, jsText });
    manifestDocs.push({
      slug: entry.slug,
      group: entry.group,
      title: entry.title,
      titleEn: entry.titleEn,
      file: entry.file,
      hash,
    });
  }

  const manifestObj = {
    repo: REPO,
    branch: BRANCH,
    docs: manifestDocs,
    catalog: catalogEntries,
  };
  const manifestText = `/* AUTO-GENERATED by scripts/build-site-docs.mjs from repo Markdown & skills-catalog.json */\nwindow.MAPLE_SKILLS_DOCS = ${JSON.stringify(manifestObj, null, 2)};\nwindow.MAPLE_SKILLS_CATALOG = window.MAPLE_SKILLS_DOCS.catalog;\n`;

  if (check) {
    if (!fs.existsSync(MANIFEST_PATH)) {
      errors.push(`缺少预渲染清单: ${path.relative(ROOT, MANIFEST_PATH)}`);
    } else if (fs.readFileSync(MANIFEST_PATH, 'utf8') !== manifestText) {
      errors.push(`${path.relative(ROOT, MANIFEST_PATH)} 已过期，请运行 node scripts/build-site-docs.mjs`);
    }
    if (!fs.existsSync(PAGES_DIR)) {
      errors.push(`缺少预渲染页面目录: ${path.relative(ROOT, PAGES_DIR)}`);
    } else {
      const existing = fs.readdirSync(PAGES_DIR).filter((f) => f.endsWith('.js'));
      for (const f of existing) {
        if (!expectedFiles.has(f)) errors.push(`存在过期页面脚本: site/pages/${f}`);
      }
      for (const [name, info] of expectedFiles.entries()) {
        if (!fs.existsSync(info.pagePath)) {
          errors.push(`缺少预渲染页面: site/pages/${name}`);
        } else if (fs.readFileSync(info.pagePath, 'utf8') !== info.jsText) {
          errors.push(`site/pages/${name} 与当前源文件不一致，请运行 node scripts/build-site-docs.mjs`);
        }
      }
    }
    return { ok: errors.length === 0, errors, docCount: manifestDocs.length, skillCount: catalogEntries.length };
  }

  fs.mkdirSync(PAGES_DIR, { recursive: true });
  for (const existing of fs.readdirSync(PAGES_DIR)) {
    if (existing.endsWith('.js') && !expectedFiles.has(existing)) {
      fs.unlinkSync(path.join(PAGES_DIR, existing));
    }
  }
  for (const { pagePath, jsText } of expectedFiles.values()) {
    fs.writeFileSync(pagePath, jsText, 'utf8');
  }
  fs.writeFileSync(MANIFEST_PATH, manifestText, 'utf8');
  return { ok: errors.length === 0, errors, docCount: manifestDocs.length, skillCount: catalogEntries.length };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const check = process.argv.includes('--check');
  const res = buildSiteDocs({ check });
  if (!res.ok) {
    console.error('[build-site-docs] FAIL:');
    for (const err of res.errors) console.error(`  - ${err}`);
    process.exit(1);
  }
  console.log(`[build-site-docs] ${check ? 'CHECK PASS' : 'GENERATED'} (${res.docCount} docs, ${res.skillCount} skills)`);
}
