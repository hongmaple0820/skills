/**
 * Maple Skills 统一 24 宿主声明式注册表与能力感知零拷贝物化器（零 npm 依赖 ESM，Node >= 18）
 *
 * 三层零拷贝投影策略（Capability-Aware Materializer）：
 *   - Tier 0 (native-canonical): 原生直读 ~/.agents/skills 的宿主（Codex / OpenCode / Amp / Goose / Zed）—— 0 链接、0 复制
 *   - Tier 1 (link):             正确跟随目录联接/符号链接的宿主（Antigravity / Cursor / Windsurf / Gemini / Qwen / ZCode / Orca / WorkBuddy 等）—— NTFS Junction / POSIX Symlink，额外物理占用 0 B
 *   - Tier 2 (hardlink-tree):    Windows 下存在目录联接枚举缺陷的宿主（如 Claude Code Desktop #68318）—— 真实目录壳 + 同卷 fs.linkSync 硬链接树（isDirectory() === true 且物理增量 0 B；跨盘 EXDEV 时安全降级为过滤复制）
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const CANONICAL_SKILLS_REL = '.agents/skills';
export const LOCK_FILENAME = '.maple-skills.lock.json';
export const VALID_MATERIALIZE_MODES = Object.freeze(['auto', 'link', 'hardlink', 'copy']);

export const AGENT_MATRIX = Object.freeze([
  // ── Tier 0: Canonical Store & native readers (0 links, 0 copies) ──
  {
    id: 'agents',
    aliases: ['canonical', 'shared'],
    displayName: 'Canonical Store (~/.agents/skills)',
    tier: 0,
    kind: 'canonical',
    detectDirs: ['.agents'],
    targetRelPath: '.agents/skills',
    windowsDirBug: false,
  },
  {
    id: 'codex',
    aliases: ['openai-codex'],
    displayName: 'OpenAI Codex',
    tier: 0,
    kind: 'skills-dir',
    detectDirs: ['.codex'],
    targetRelPath: '.agents/skills',
    windowsDirBug: false,
  },
  {
    id: 'opencode',
    aliases: [],
    displayName: 'OpenCode',
    tier: 0,
    kind: 'skills-dir',
    detectDirs: ['.config/opencode', '.opencode'],
    targetRelPath: '.agents/skills',
    windowsDirBug: false,
  },
  {
    id: 'amp',
    aliases: ['sourcegraph-amp'],
    displayName: 'Sourcegraph Amp',
    tier: 0,
    kind: 'skills-dir',
    detectDirs: ['.config/amp', '.amp'],
    targetRelPath: '.agents/skills',
    windowsDirBug: false,
  },
  {
    id: 'goose',
    aliases: ['block-goose'],
    displayName: 'Block Goose',
    tier: 0,
    kind: 'skills-dir',
    detectDirs: ['.config/goose', '.goose'],
    targetRelPath: '.agents/skills',
    windowsDirBug: false,
  },
  {
    id: 'zed',
    aliases: ['zed-editor'],
    displayName: 'Zed',
    tier: 0,
    kind: 'skills-dir',
    detectDirs: ['.config/zed', '.zed'],
    targetRelPath: '.agents/skills',
    windowsDirBug: false,
  },

  // ── Tier 2: Windows real-dir hardlink-tree (avoids Claude Desktop #68318 symlink slash-menu bug) ──
  {
    id: 'claude',
    aliases: ['claude-code'],
    displayName: 'Claude Code',
    tier: 2,
    kind: 'skills-dir',
    detectDirs: ['.claude'],
    targetRelPath: '.claude/skills',
    windowsDirBug: true,
  },

  // ── Tier 1: Directory Junction (Windows) / Symlink (POSIX) pointing to Canonical Store ──
  {
    id: 'antigravity',
    aliases: ['agy'],
    displayName: 'Google Antigravity',
    tier: 1,
    kind: 'plugin-bundle',
    detectDirs: ['.gemini/config', '.gemini/antigravity'],
    targetRelPath: '.gemini/config/plugins/maple-skills',
    skillsSubdir: 'skills',
    windowsDirBug: false,
  },
  {
    id: 'cursor',
    aliases: [],
    displayName: 'Cursor',
    tier: 1,
    kind: 'skills-dir',
    detectDirs: ['.cursor'],
    targetRelPath: '.cursor/skills',
    windowsDirBug: false,
  },
  {
    id: 'windsurf',
    aliases: ['codeium-windsurf'],
    displayName: 'Windsurf',
    tier: 1,
    kind: 'skills-dir',
    detectDirs: ['.codeium/windsurf', '.windsurf'],
    targetRelPath: '.codeium/windsurf/skills',
    windowsDirBug: false,
  },
  {
    id: 'gemini',
    aliases: ['gemini-cli'],
    displayName: 'Gemini CLI',
    tier: 1,
    kind: 'skills-dir',
    detectDirs: ['.gemini'],
    targetRelPath: '.gemini/skills',
    windowsDirBug: false,
  },
  {
    id: 'qwen',
    aliases: ['qwen-code'],
    displayName: 'Qwen Code',
    tier: 1,
    kind: 'skills-dir',
    detectDirs: ['.qwen'],
    targetRelPath: '.qwen/skills',
    windowsDirBug: false,
  },
  {
    id: 'zcode',
    aliases: [],
    displayName: 'ZCode',
    tier: 1,
    kind: 'skills-dir',
    detectDirs: ['.zcode'],
    targetRelPath: '.zcode/skills',
    windowsDirBug: false,
  },
  {
    id: 'orca',
    aliases: ['stably-orca'],
    displayName: 'Orca',
    tier: 1,
    kind: 'skills-dir',
    detectDirs: ['.orca', '.config/orca'],
    targetRelPath: '.orca/skills',
    windowsDirBug: false,
  },
  {
    id: 'workbuddy',
    aliases: [],
    displayName: 'WorkBuddy',
    tier: 1,
    kind: 'skills-dir',
    detectDirs: ['.workbuddy'],
    targetRelPath: '.workbuddy/skills',
    windowsDirBug: false,
  },
  {
    id: 'workbuddy-ai',
    aliases: [],
    displayName: 'WorkBuddy AI',
    tier: 1,
    kind: 'skills-dir',
    detectDirs: ['.workbuddy-ai'],
    targetRelPath: '.workbuddy-ai/skills',
    windowsDirBug: false,
  },
  {
    id: 'codebuddy',
    aliases: [],
    displayName: 'CodeBuddy',
    tier: 1,
    kind: 'skills-dir',
    detectDirs: ['.codebuddy'],
    targetRelPath: '.codebuddy/skills',
    windowsDirBug: false,
  },
  {
    id: 'trae',
    aliases: ['trae-cn'],
    displayName: 'Trae',
    tier: 1,
    kind: 'skills-dir',
    detectDirs: ['.trae', '.trae-cn'],
    targetRelPath: '.trae/skills',
    windowsDirBug: false,
  },
  {
    id: 'cline',
    aliases: [],
    displayName: 'Cline',
    tier: 1,
    kind: 'skills-dir',
    detectDirs: ['.cline'],
    targetRelPath: '.cline/skills',
    windowsDirBug: false,
  },
  {
    id: 'roo',
    aliases: ['roo-code'],
    displayName: 'Roo Code',
    tier: 1,
    kind: 'skills-dir',
    detectDirs: ['.roo'],
    targetRelPath: '.roo/skills',
    windowsDirBug: false,
  },
  {
    id: 'kiro',
    aliases: ['amazon-kiro'],
    displayName: 'Amazon Kiro',
    tier: 1,
    kind: 'skills-dir',
    detectDirs: ['.kiro'],
    targetRelPath: '.kiro/skills',
    windowsDirBug: false,
  },
  {
    id: 'copilot',
    aliases: ['github-copilot'],
    displayName: 'GitHub Copilot CLI',
    tier: 1,
    kind: 'skills-dir',
    detectDirs: ['.copilot', '.config/github-copilot'],
    targetRelPath: '.copilot/skills',
    windowsDirBug: false,
  },
  {
    id: 'kilo',
    aliases: ['kilo-code'],
    displayName: 'Kilo Code',
    tier: 1,
    kind: 'skills-dir',
    detectDirs: ['.kilocode'],
    targetRelPath: '.kilocode/skills',
    windowsDirBug: false,
  },
  {
    id: 'qoder',
    aliases: ['qoder-cn'],
    displayName: 'Qoder',
    tier: 1,
    kind: 'skills-dir',
    detectDirs: ['.qoder'],
    targetRelPath: '.qoder/skills',
    windowsDirBug: false,
  },
]);

const ALIAS_MAP = new Map();
for (const spec of AGENT_MATRIX) {
  ALIAS_MAP.set(spec.id, spec);
  for (const alias of spec.aliases) {
    ALIAS_MAP.set(alias, spec);
  }
}

export function listSupportedAgentIds() {
  return AGENT_MATRIX.map((s) => s.id);
}

export function getAgentSpec(rawId) {
  const key = String(rawId || '').trim().toLowerCase();
  return ALIAS_MAP.get(key) || null;
}

export function resolveCanonicalSkillsDir(homeDir = os.homedir(), customCanonicalDir = '') {
  const raw = String(customCanonicalDir || '').trim();
  if (!raw) return path.join(homeDir, ...CANONICAL_SKILLS_REL.split('/'));
  if (raw.startsWith('~/') || raw.startsWith('~\\')) {
    return path.join(homeDir, raw.slice(2));
  }
  return path.resolve(raw);
}

export function resolveTargetPath(spec, homeDir = os.homedir()) {
  return path.join(homeDir, ...spec.targetRelPath.split('/'));
}

export function resolveTargetSkillsRoot(spec, homeDir = os.homedir()) {
  const base = resolveTargetPath(spec, homeDir);
  return spec.skillsSubdir ? path.join(base, spec.skillsSubdir) : base;
}

export function isAgentDetected(spec, homeDir = os.homedir()) {
  return spec.detectDirs.some((rel) => fs.existsSync(path.join(homeDir, ...rel.split('/'))));
}

export function detectInstalledAgents(homeDir = os.homedir()) {
  return AGENT_MATRIX.filter((spec) => spec.id !== 'agents' && isAgentDetected(spec, homeDir));
}

/**
 * 解析 `--target` 列表：支持 `detected` / `all` / 逗号分隔 / 别名；
 * 未指定时默认自动探测本机已安装宿主（无探测命中时回退 antigravity + claude）。
 */
export function resolveTargetSpecs(rawTargets = [], homeDir = os.homedir()) {
  const tokens = [];
  for (const item of rawTargets) {
    for (const part of String(item || '').split(',')) {
      const clean = part.trim().toLowerCase();
      if (clean) tokens.push(clean);
    }
  }

  if (tokens.length === 0) {
    const detected = detectInstalledAgents(homeDir);
    if (detected.length > 0) {
      return { ok: true, specs: [getAgentSpec('agents'), ...detected], autoDetected: true, unknown: [] };
    }
    return {
      ok: true,
      specs: [getAgentSpec('agents'), getAgentSpec('antigravity'), getAgentSpec('claude')],
      autoDetected: true,
      unknown: [],
    };
  }

  const seen = new Set();
  const specs = [];
  const unknown = [];
  const add = (spec) => {
    if (!spec || seen.has(spec.id)) return;
    seen.add(spec.id);
    specs.push(spec);
  };

  for (const token of tokens) {
    if (token === 'all') {
      for (const spec of AGENT_MATRIX) add(spec);
      continue;
    }
    if (token === 'detected') {
      add(getAgentSpec('agents'));
      const detected = detectInstalledAgents(homeDir);
      if (detected.length > 0) {
        for (const spec of detected) add(spec);
      } else {
        add(getAgentSpec('antigravity'));
        add(getAgentSpec('claude'));
      }
      continue;
    }
    const spec = getAgentSpec(token);
    if (!spec) unknown.push(token);
    else add(spec);
  }

  return { ok: unknown.length === 0, specs, autoDetected: false, unknown };
}

export function normalizePathKey(p) {
  const resolved = path.resolve(p);
  return process.platform === 'win32' ? resolved.toLowerCase() : resolved;
}

export function safeRealpath(p) {
  try {
    return fs.realpathSync.native(p);
  } catch {
    try {
      return fs.realpathSync(p);
    } catch {
      return null;
    }
  }
}

export function removeEntrySafely(targetPath) {
  let st = null;
  try {
    st = fs.lstatSync(targetPath);
  } catch {
    return 'missing';
  }
  if (st.isSymbolicLink()) {
    // CRITICAL: never call rmSync({ recursive: true }) on a Junction or symlink.
    try {
      fs.rmdirSync(targetPath);
    } catch {
      fs.unlinkSync(targetPath);
    }
    return 'unlinked';
  }
  fs.rmSync(targetPath, { recursive: true, force: true });
  return 'removed';
}

export function shouldSkipSkillEntry(srcPath, entryName, excludeFixtures = true) {
  if (entryName === '.git' || entryName === '__pycache__' || entryName === 'node_modules') return true;
  if (/\.local\.[^./\\]+$/i.test(entryName)) return true;
  if (excludeFixtures && /\/evals\/fixtures(?:\/|$)/i.test(srcPath.replace(/\\/g, '/'))) return true;
  return false;
}

export function copyDirFiltered(srcDir, dstDir, { excludeFixtures = true } = {}) {
  let files = 0;
  let bytes = 0;
  fs.mkdirSync(dstDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, entry.name);
    if (shouldSkipSkillEntry(srcPath, entry.name, excludeFixtures)) continue;
    const dstPath = path.join(dstDir, entry.name);
    if (entry.isDirectory()) {
      const sub = copyDirFiltered(srcPath, dstPath, { excludeFixtures });
      files += sub.files;
      bytes += sub.bytes;
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, dstPath);
      files += 1;
      bytes += fs.statSync(srcPath).size;
    }
  }
  return { files, bytes };
}

export function computeDirDigest(dir, { excludeFixtures = true } = {}) {
  if (!fs.existsSync(dir)) return null;
  const hash = crypto.createHash('sha256');
  const entries = [];
  function walk(cur, relPrefix) {
    for (const entry of fs.readdirSync(cur, { withFileTypes: true })) {
      const full = path.join(cur, entry.name);
      if (shouldSkipSkillEntry(full, entry.name, excludeFixtures)) continue;
      const rel = relPrefix ? `${relPrefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) walk(full, rel);
      else if (entry.isFile()) entries.push({ rel, full });
    }
  }
  walk(dir, '');
  entries.sort((a, b) => a.rel.localeCompare(b.rel));
  for (const item of entries) {
    hash.update(item.rel);
    hash.update('\0');
    hash.update(fs.readFileSync(item.full));
    hash.update('\0');
  }
  return { sha256: hash.digest('hex'), fileCount: entries.length };
}

export function syncCanonicalSkill(srcSkillDir, canonicalSkillDir, { dryRun = false } = {}) {
  const srcDigest = computeDirDigest(srcSkillDir, { excludeFixtures: true });
  if (!srcDigest) {
    return { ok: false, status: 'missing-source', path: canonicalSkillDir, sha256: null, fileCount: 0 };
  }
  let existingStat = null;
  try {
    existingStat = fs.lstatSync(canonicalSkillDir);
  } catch { /* absent */ }

  if (existingStat && !existingStat.isSymbolicLink()) {
    const dstDigest = computeDirDigest(canonicalSkillDir, { excludeFixtures: false });
    if (dstDigest && dstDigest.sha256 === srcDigest.sha256) {
      return { ok: true, status: 'up-to-date', path: canonicalSkillDir, sha256: srcDigest.sha256, fileCount: srcDigest.fileCount };
    }
  }
  if (dryRun) {
    return {
      ok: true,
      status: existingStat ? 'would-update' : 'would-sync',
      path: canonicalSkillDir,
      sha256: srcDigest.sha256,
      fileCount: srcDigest.fileCount,
    };
  }
  removeEntrySafely(canonicalSkillDir);
  copyDirFiltered(srcSkillDir, canonicalSkillDir, { excludeFixtures: true });
  return {
    ok: true,
    status: existingStat ? 'updated' : 'synced',
    path: canonicalSkillDir,
    sha256: srcDigest.sha256,
    fileCount: srcDigest.fileCount,
  };
}

/**
 * Tier 2 物化：创建真实目录外壳，内部文件通过同卷 fs.linkSync 硬链接到 Canonical Store。
 * 保证宿主的 entry.isDirectory() === true（规避 Windows Claude Desktop #68318），同时物理增量 0 字节；
 * 跨盘符遇到 EXDEV/EPERM 时按文件优雅降级为复制，并诚实回报 fallbackReason。
 */
export function materializeHardlinkTree(srcDir, dstDir, { excludeFixtures = false, linkImpl = fs.linkSync } = {}) {
  let linkedFiles = 0;
  let copiedFiles = 0;
  let extraBytes = 0;
  let fallbackReason = null;

  function walk(curSrc, curDst) {
    fs.mkdirSync(curDst, { recursive: true });
    for (const entry of fs.readdirSync(curSrc, { withFileTypes: true })) {
      const s = path.join(curSrc, entry.name);
      if (shouldSkipSkillEntry(s, entry.name, excludeFixtures)) continue;
      const d = path.join(curDst, entry.name);
      if (entry.isDirectory()) {
        walk(s, d);
      } else if (entry.isFile()) {
        try {
          linkImpl(s, d);
          linkedFiles += 1;
        } catch (err) {
          const code = err?.code || '';
          if (code === 'EXDEV' || code === 'EPERM' || code === 'EACCES' || code === 'ENOSYS' || code === 'EMLINK') {
            fs.copyFileSync(s, d);
            copiedFiles += 1;
            extraBytes += fs.statSync(s).size;
            fallbackReason = fallbackReason || `hardlink-fallback:${code}`;
          } else {
            throw err;
          }
        }
      }
    }
  }

  walk(srcDir, dstDir);
  return { linkedFiles, copiedFiles, extraBytes, fallbackReason };
}

export function resolvePreferredStrategy(spec, { mode = 'auto', platform = process.platform } = {}) {
  if (mode === 'copy') return 'copy';
  if (mode === 'hardlink') return 'hardlink-tree';
  if (mode === 'link') return 'link';
  if (spec.tier === 0) return 'native-canonical';
  if (spec.tier === 2 && spec.windowsDirBug && platform === 'win32') return 'hardlink-tree';
  return 'link';
}

export function inspectMaterializedSkill(canonicalSkillDir, targetSkillDir, spec, { platform = process.platform } = {}) {
  if (spec.tier === 0) {
    const exists = fs.existsSync(path.join(canonicalSkillDir, 'SKILL.md'));
    return {
      exists,
      kind: 'native-canonical',
      healthy: exists,
      reason: exists ? 'canonical-present' : 'canonical-missing',
    };
  }
  let st = null;
  try {
    st = fs.lstatSync(targetSkillDir);
  } catch {
    return { exists: false, kind: 'absent', healthy: false, reason: 'missing' };
  }

  if (st.isSymbolicLink()) {
    const realDst = safeRealpath(targetSkillDir);
    const realSrc = safeRealpath(canonicalSkillDir);
    const pointsToCanonical = Boolean(realDst && realSrc && normalizePathKey(realDst) === normalizePathKey(realSrc));
    const kind = platform === 'win32' ? 'junction' : 'symlink';
    if (spec.windowsDirBug && platform === 'win32') {
      return {
        exists: true,
        kind,
        healthy: false,
        reason: 'windows-dir-bug-requires-hardlink-tree',
      };
    }
    return {
      exists: true,
      kind,
      healthy: pointsToCanonical,
      reason: pointsToCanonical ? 'linked-to-canonical' : 'dangling-or-foreign-link',
    };
  }

  if (st.isDirectory()) {
    const srcMd = path.join(canonicalSkillDir, 'SKILL.md');
    const dstMd = path.join(targetSkillDir, 'SKILL.md');
    if (!fs.existsSync(dstMd)) {
      return { exists: true, kind: 'dir', healthy: false, reason: 'missing-skill-md' };
    }
    try {
      const sStat = fs.statSync(srcMd);
      const dStat = fs.statSync(dstMd);
      const sameInode = sStat.ino && dStat.ino && sStat.ino === dStat.ino && sStat.dev === dStat.dev && dStat.nlink >= 2;
      if (sameInode) {
        return { exists: true, kind: 'hardlink-tree', healthy: true, reason: 'hardlinked-to-canonical' };
      }
    } catch { /* fall through to digest */ }
    const sDigest = computeDirDigest(canonicalSkillDir, { excludeFixtures: false });
    const dDigest = computeDirDigest(targetSkillDir, { excludeFixtures: false });
    const sameContent = Boolean(sDigest && dDigest && sDigest.sha256 === dDigest.sha256);
    return {
      exists: true,
      kind: 'copy',
      healthy: sameContent,
      reason: sameContent ? 'copied-in-sync' : 'stale-copy',
    };
  }

  return { exists: true, kind: 'other', healthy: false, reason: 'unexpected-file-type' };
}

/**
 * 能力感知零拷贝物化单个 Skill 到宿主目录。
 */
export function projectSkillToHost(
  canonicalSkillDir,
  targetSkillDir,
  spec,
  {
    mode = 'auto',
    platform = process.platform,
    dryRun = false,
    linkImpl = fs.linkSync,
    symlinkImpl = fs.symlinkSync,
  } = {},
) {
  const strategy = resolvePreferredStrategy(spec, { mode, platform });

  if (strategy === 'native-canonical') {
    return {
      ok: true,
      strategy,
      effectiveMode: 'native-canonical',
      tier: 0,
      status: dryRun ? 'would-use-canonical' : 'native-canonical',
      dst: canonicalSkillDir,
      extraBytes: 0,
    };
  }

  if (dryRun) {
    return {
      ok: true,
      strategy,
      effectiveMode: strategy,
      tier: spec.tier,
      status: `would-${strategy}`,
      dst: targetSkillDir,
      extraBytes: 0,
    };
  }

  fs.mkdirSync(path.dirname(targetSkillDir), { recursive: true });
  removeEntrySafely(targetSkillDir);

  if (strategy === 'link') {
    const linkType = platform === 'win32' ? 'junction' : 'dir';
    try {
      symlinkImpl(canonicalSkillDir, targetSkillDir, linkType);
      return {
        ok: true,
        strategy,
        effectiveMode: linkType === 'junction' ? 'junction' : 'symlink',
        tier: 1,
        status: 'linked',
        dst: targetSkillDir,
        target: canonicalSkillDir,
        extraBytes: 0,
      };
    } catch (err) {
      const code = err?.code || '';
      if (code !== 'EPERM' && code !== 'EACCES' && code !== 'ENOSYS') throw err;
      const hl = materializeHardlinkTree(canonicalSkillDir, targetSkillDir, { excludeFixtures: false, linkImpl });
      return {
        ok: true,
        strategy,
        effectiveMode: hl.copiedFiles > 0 && hl.linkedFiles === 0 ? 'copy-fallback' : 'hardlink-tree',
        tier: 2,
        status: 'materialized-fallback',
        dst: targetSkillDir,
        target: canonicalSkillDir,
        extraBytes: hl.extraBytes,
        fallbackReason: `symlink-fallback:${code}${hl.fallbackReason ? `;${hl.fallbackReason}` : ''}`,
      };
    }
  }

  if (strategy === 'hardlink-tree') {
    const hl = materializeHardlinkTree(canonicalSkillDir, targetSkillDir, { excludeFixtures: false, linkImpl });
    const pureCopy = hl.copiedFiles > 0 && hl.linkedFiles === 0;
    return {
      ok: true,
      strategy,
      effectiveMode: pureCopy ? 'copy-fallback' : 'hardlink-tree',
      tier: 2,
      status: pureCopy ? 'copied-fallback' : 'hardlinked',
      dst: targetSkillDir,
      target: canonicalSkillDir,
      linkedFiles: hl.linkedFiles,
      copiedFiles: hl.copiedFiles,
      extraBytes: hl.extraBytes,
      ...(hl.fallbackReason ? { fallbackReason: hl.fallbackReason } : {}),
    };
  }

  const copied = copyDirFiltered(canonicalSkillDir, targetSkillDir, { excludeFixtures: false });
  return {
    ok: true,
    strategy: 'copy',
    effectiveMode: 'copy',
    tier: spec.tier,
    status: 'copied',
    dst: targetSkillDir,
    target: canonicalSkillDir,
    copiedFiles: copied.files,
    extraBytes: copied.bytes,
  };
}

export function getSkillsLockPath(canonicalDir) {
  return path.join(canonicalDir, LOCK_FILENAME);
}

export function readSkillsLock(canonicalDir) {
  const lockPath = getSkillsLockPath(canonicalDir);
  if (!fs.existsSync(lockPath)) return null;
  try {
    const parsed = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
    if (parsed && typeof parsed === 'object') return parsed;
  } catch { /* ignore corrupt lock */ }
  return null;
}

export function writeSkillsLock(canonicalDir, payload) {
  const lockPath = getSkillsLockPath(canonicalDir);
  fs.mkdirSync(canonicalDir, { recursive: true });
  const next = {
    schemaVersion: 1,
    managedBy: '@hongmaple0820/maple-skills',
    canonicalDir,
    updatedAt: new Date().toISOString(),
    ...payload,
  };
  fs.writeFileSync(lockPath, `${JSON.stringify(next, null, 2)}\n`, 'utf8');
  return lockPath;
}
