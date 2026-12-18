/**
 * 零依赖词法触发评分器（用于 Skill description 触发回归评测，非宿主语义路由替代品）。
 *
 * 分词规则：
 *   - 英文单词：长度 >= 2 的小写字母/数字词，过滤常见英文停用词
 *   - 中文词元：连续汉字滑窗提取字符二元组（bigrams）
 *
 * 评分公式：
 *   score = |promptTokens ∩ targetTokens| / sqrt(|promptTokens|)
 */

const EN_STOPWORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'for', 'to', 'of', 'in', 'on', 'at', 'by',
  'with', 'from', 'as', 'is', 'are', 'be', 'this', 'that', 'it', 'do', 'does',
  'how', 'what', 'when', 'where', 'why', 'which', 'can', 'could', 'should',
  'would', 'will', 'my', 'our', 'your', 'me', 'we', 'you', 'use', 'using',
  'help', 'need', 'want', 'please', 'make', 'check', 'run', 'create', 'new',
  'project', 'projects', 'file', 'files', 'code', 'app', 'work', 'way'
]);

export function tokenize(text) {
  const tokens = new Set();
  const s = String(text || '').toLowerCase();

  // English / alphanumeric words (>= 2 chars, excluding stopwords)
  for (const m of s.matchAll(/[a-z0-9]{2,}/g)) {
    const w = m[0];
    if (!EN_STOPWORDS.has(w)) tokens.add(w);
  }

  // Chinese character bigrams over contiguous CJK runs
  for (const m of s.matchAll(/[\u4e00-\u9fff]{2,}/g)) {
    const run = m[0];
    for (let i = 0; i < run.length - 1; i++) {
      tokens.add(run.slice(i, i + 2));
    }
  }

  return tokens;
}

export function scorePromptAgainstSkill(prompt, skill) {
  const promptTokens = tokenize(prompt);
  if (promptTokens.size === 0) return 0;

  const targetText = `${skill.id || ''} ${skill.name || ''} ${skill.description || ''}`;
  const targetTokens = tokenize(targetText);
  let overlap = 0;
  for (const tok of promptTokens) {
    if (targetTokens.has(tok)) overlap += 1;
  }
  return overlap / Math.sqrt(promptTokens.size);
}

export function evaluateTriggerSuite(skills, suiteById, threshold = 0.35, minRecall = 0.8) {
  const perSkill = [];
  let totalErrors = 0;

  for (const skill of skills) {
    const suite = suiteById[skill.id];
    if (!suite) {
      totalErrors += 1;
      perSkill.push({
        id: skill.id,
        ok: false,
        recall: 0,
        falsePositives: 0,
        error: '缺少 evals/triggers.json'
      });
      continue;
    }

    const shouldTrigger = Array.isArray(suite.should_trigger) ? suite.should_trigger : [];
    const shouldNotTrigger = Array.isArray(suite.should_not_trigger) ? suite.should_not_trigger : [];

    let tp = 0;
    const missedPrompts = [];
    for (const prompt of shouldTrigger) {
      const ranked = skills
        .map(s => ({ id: s.id, score: scorePromptAgainstSkill(prompt, s) }))
        .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
      const top = ranked[0];
      const hit = Boolean(top && top.id === skill.id && top.score >= threshold);
      if (hit) {
        tp += 1;
      } else {
        missedPrompts.push({
          prompt,
          topId: top?.id || null,
          topScore: Number((top?.score || 0).toFixed(3)),
          selfScore: Number(scorePromptAgainstSkill(prompt, skill).toFixed(3))
        });
      }
    }

    let fp = 0;
    const fpPrompts = [];
    for (const prompt of shouldNotTrigger) {
      const ranked = skills
        .map(s => ({ id: s.id, score: scorePromptAgainstSkill(prompt, s) }))
        .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
      const top = ranked[0];
      if (top && top.id === skill.id && top.score >= threshold) {
        fp += 1;
        fpPrompts.push({ prompt, score: Number(top.score.toFixed(3)) });
      }
    }

    const recall = shouldTrigger.length > 0 ? Number((tp / shouldTrigger.length).toFixed(3)) : 0;
    const sizeOk = shouldTrigger.length >= 5 && shouldNotTrigger.length >= 3;
    const ok = sizeOk && recall >= minRecall && fp === 0;
    if (!ok) totalErrors += 1;

    perSkill.push({
      id: skill.id,
      ok,
      shouldCount: shouldTrigger.length,
      shouldNotCount: shouldNotTrigger.length,
      matched: tp,
      recall,
      falsePositives: fp,
      missedPrompts,
      fpPrompts
    });
  }

  return {
    ok: totalErrors === 0,
    threshold,
    minRecall,
    perSkill
  };
}
