#!/usr/bin/env node
/**
 * 个人 Agent Skill 脚手架生成器（零依赖 ESM，Node >= 18）
 * 按本仓库规范一键创建新 Skill 目录、登记 skills-catalog.json、同步 SKILLS_INDEX.md，
 * 并可选建立 ~/.agents/skills/<name> 全局目录联接。
 *
 * 用法：
 *   node scripts/new-skill.mjs <skill-name> --title "<中文标题>" --desc "<用途说明>" [--category engineering] [--tags a,b] [--link-global] [--dry-run] [--json]
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { renderSkillsIndex } from './skills-health.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const NAME_RE = /^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$/;

function parseArgs(argv) {
  const opts = {
    name: '',
    title: '',
    desc: '',
    category: 'general',
    tags: [],
    linkGlobal: false,
    dryRun: false,
    json: false,
    help: false
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') opts.help = true;
    else if (a === '--link-global') opts.linkGlobal = true;
    else if (a === '--dry-run') opts.dryRun = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--title' && argv[i + 1]) opts.title = argv[++i];
    else if (a === '--desc' && argv[i + 1]) opts.desc = argv[++i];
    else if (a === '--category' && argv[i + 1]) opts.category = argv[++i];
    else if (a === '--tags' && argv[i + 1]) opts.tags = argv[++i].split(',').map(s => s.trim()).filter(Boolean);
    else if (!a.startsWith('-') && !opts.name) opts.name = a.trim();
  }
  return opts;
}

function fail(msg, asJson) {
  if (asJson) console.log(JSON.stringify({ ok: false, error: msg }));
  else console.error(`[ERROR] ${msg}`);
  process.exit(1);
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help || !opts.name) {
    const usage = '用法: node scripts/new-skill.mjs <kebab-case-name> --title "<标题>" --desc "<用途说明>" [--category engineering] [--tags a,b] [--link-global] [--dry-run] [--json]';
    if (opts.json && !opts.help) fail(usage, true);
    console.log(usage);
    process.exit(opts.help ? 0 : 1);
  }

  if (!NAME_RE.test(opts.name)) {
    fail(`非法 Skill 名称 "${opts.name}"，请使用 3-50 字符小写 kebab-case（如 promo-video-2k）`, opts.json);
  }

  const title = opts.title.trim() || opts.name;
  const desc = opts.desc.trim() || `${title} 标准化实践与可执行检查指南。`;
  const skillDir = path.join(ROOT, 'skills', opts.name);
  const catalogPath = path.join(ROOT, 'skills-catalog.json');
  const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));

  if (fs.existsSync(skillDir)) {
    fail(`目标目录已存在: ${skillDir}`, opts.json);
  }
  if ((catalog.skills || []).some(s => s.id === opts.name)) {
    fail(`skills-catalog.json 中已存在同名 Skill: ${opts.name}`, opts.json);
  }

  const plannedFiles = [
    path.join(skillDir, 'SKILL.md'),
    path.join(skillDir, 'references', 'overview.md'),
    catalogPath,
    path.join(ROOT, 'SKILLS_INDEX.md')
  ];

  if (opts.dryRun) {
    const preview = { ok: true, dryRun: true, name: opts.name, title, category: opts.category, linkGlobal: opts.linkGlobal, plannedFiles };
    console.log(opts.json ? JSON.stringify(preview, null, 2) : `[dry-run] 计划创建 Skill "${opts.name}"：\n${plannedFiles.map(f => `  - ${f}`).join('\n')}`);
    return;
  }

  fs.mkdirSync(path.join(skillDir, 'references'), { recursive: true });
  fs.mkdirSync(path.join(skillDir, 'scripts'), { recursive: true });

  const skillMd = [
    '---',
    `name: ${opts.name}`,
    `description: ${desc}`,
    'license: MapleSky-Community-1.0',
    'compatibility: Node.js 18+（零 npm 依赖，支持任意 agentskills.io 兼容宿主与 Local MCP Hub）',
    'metadata:',
    `  author: ${catalog.maintainer?.github || 'hongmaple0820'}`,
    '  version: "1.0.0"',
    `  homepage: ${catalog.maintainer?.website || 'https://scale-os.hongmaple.top/'}`,
    '  standard: agentskills.io/v1',
    '---',
    '',
    `# ${opts.name}`,
    '',
    `${title}。`,
    '',
    '## 1. 适用场景与触发边界',
    '',
    `- ${desc}`,
    '',
    '## 2. 按需加载参考文档',
    '',
    '- 核心细则与路径索引：`references/overview.md`',
    '',
    '## 3. 执行检查清单',
    '',
    '1. 先读目标项目既有文档与真实源码，禁止臆造路径或接口。',
    '2. 改动后执行语法检查、自动化测试与负向验证。',
    '3. 清理临时脚本与中间产物，确认工作区干净。',
    ''
  ].join('\n');

  const overviewMd = [
    `# ${title} — 细则与参考路径`,
    '',
    '## 1. 核心原则与决策表',
    '',
    '- 待补充：列出具体规则、方案权衡矩阵与对应权威项目路径。',
    '',
    '## 2. 权威参考路径',
    '',
    '- `E:\\project\\maple\\DEV-PLAYBOOK.md`',
    ''
  ].join('\n');

  fs.writeFileSync(path.join(skillDir, 'SKILL.md'), skillMd, 'utf8');
  fs.writeFileSync(path.join(skillDir, 'references', 'overview.md'), overviewMd, 'utf8');

  catalog.skills.push({
    id: opts.name,
    version: '1.0.0',
    status: 'active',
    category: opts.category,
    title,
    summary: desc,
    tags: opts.tags.length ? opts.tags : [opts.category],
    linkGlobal: opts.linkGlobal,
    sources: []
  });
  if (Array.isArray(catalog.plannedSkills)) {
    catalog.plannedSkills = catalog.plannedSkills.filter(p => p.id !== opts.name);
  }
  fs.writeFileSync(catalogPath, JSON.stringify(catalog, null, 2) + '\n', 'utf8');
  fs.writeFileSync(path.join(ROOT, 'SKILLS_INDEX.md'), renderSkillsIndex(ROOT, catalog), 'utf8');

  if (opts.linkGlobal) {
    execFileSync(process.execPath, [path.join(__dirname, 'link-skills.mjs')], { cwd: ROOT, stdio: opts.json ? 'ignore' : 'inherit' });
  }

  const out = { ok: true, name: opts.name, dir: skillDir, linkedGlobal: opts.linkGlobal };
  if (opts.json) {
    console.log(JSON.stringify(out, null, 2));
  } else {
    console.log(`✓ 已创建 Skill "${opts.name}" -> ${skillDir}`);
    console.log('下一步：补充 references/overview.md，并运行 node scripts/skills-health.mjs 验证。');
  }
}

main();
