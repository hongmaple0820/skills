/**
 * @hongmaple0820/maple-skills 交互式 CLI 统一品牌与 UX 原语（零 npm 依赖 ESM，Node >= 18）
 * 遵循 R7 规范：品牌横幅、步骤编号、默认项标记、NO_COLOR/TERM=dumb 纯文本降级、Ctrl+C 退出码 130。
 */
import readline from 'node:readline';

export const MAPLE_BRAND = {
  name: 'Maple Skills',
  packageName: '@hongmaple0820/maple-skills',
  author: '鸿枫 / hongmaple',
  authorUrl: 'https://scale-os.hongmaple.top/',
  siteUrl: 'https://hongmaple0820.github.io/skills/',
  repoUrl: 'https://github.com/hongmaple0820/skills',
  license: 'Maple Skills Community License v2.0',
  email: '2496155694@qq.com',
  wechat: 'mapleCx330',
  qq: '2496155694',
  qqGroup: '628043364',
  wechatMp: '鸿枫技术栈',
};

export class CliCancelledError extends Error {
  constructor(message = 'cancelled by user') {
    super(message);
    this.name = 'CliCancelledError';
    this.exitCode = 130;
  }
}

export function isCliCancelledError(err) {
  return Boolean(err && err.name === 'CliCancelledError');
}

export function isInteractiveTty(input = process.stdin, output = process.stdout) {
  return Boolean(
    input && input.isTTY
    && output && output.isTTY
    && !process.env.CI
    && process.env.MAPLE_NON_INTERACTIVE !== '1',
  );
}

export function createStyler(output = process.stdout) {
  const noColor = Boolean(process.env.NO_COLOR || process.env.TERM === 'dumb');
  const enabled = Boolean(output && output.isTTY) && !noColor;
  const wrap = (code, reset = 39) => (text) => (enabled ? `\x1b[${code}m${text}\x1b[${reset}m` : String(text));
  return {
    enabled,
    bold: wrap(1, 22),
    dim: wrap(2, 22),
    cyan: wrap(36),
    green: wrap(32),
    yellow: wrap(33),
    red: wrap(31),
  };
}

export function renderBrandBanner(pkg, { subtitle = '', styler = createStyler() } = {}) {
  const ver = pkg?.version || '1.2.1';
  const homepage = pkg?.homepage || MAPLE_BRAND.siteUrl;
  const rule = styler.dim(`  ${'─'.repeat(62)}`);
  const tagline = subtitle || '10 项可执行工程技能库与双宿主插件';
  return [
    '',
    rule,
    `  ${styler.bold(styler.cyan(`${MAPLE_BRAND.name} v${ver}`))} (${MAPLE_BRAND.packageName}) · ${tagline}`,
    `  ${styler.dim('作者')}  ${MAPLE_BRAND.author} · ${MAPLE_BRAND.authorUrl}`,
    `  ${styler.dim('官网')}  ${homepage} · GitHub ${MAPLE_BRAND.repoUrl}`,
    `  ${styler.dim('协议')}  ${MAPLE_BRAND.license}`,
    rule,
    '',
  ].join('\n');
}

export function renderBrandFooter(pkg, { styler = createStyler() } = {}) {
  const homepage = pkg?.homepage || MAPLE_BRAND.siteUrl;
  const rule = styler.dim(`  ${'─'.repeat(62)}`);
  return [
    '',
    rule,
    `  ${styler.dim('作者')}  ${MAPLE_BRAND.author} · ${MAPLE_BRAND.authorUrl}`,
    `  ${styler.dim('官网')}  ${homepage} · 反馈 ${MAPLE_BRAND.repoUrl}/issues`,
    `  ${styler.dim('社群')}  微信 ${MAPLE_BRAND.wechat} · QQ群 ${MAPLE_BRAND.qqGroup} (仅限技术交流) · 公众号「${MAPLE_BRAND.wechatMp}」`,
    `  ${styler.dim('授权')}  商业授权邮箱 ${MAPLE_BRAND.email}`,
    rule,
    '',
  ].join('\n');
}

export function renderStepHeading(step, total, title, styler = createStyler()) {
  return `\n  ${styler.cyan(styler.bold(`[${step}/${total}]`))} ${styler.bold(title)}`;
}

export function cancellationMessage() {
  return '\n  已取消，未做任何改动（Ctrl+C / 输入流已关闭）。\n';
}

export function createPromptSession(input = process.stdin, output = process.stdout) {
  const rl = readline.createInterface({ input, output, terminal: Boolean(input.isTTY) });
  let closed = false;
  let cancelled = false;
  rl.on('SIGINT', () => {
    cancelled = true;
    rl.close();
  });
  rl.on('close', () => {
    closed = true;
  });

  function askLine(promptText) {
    if (cancelled || closed) {
      return Promise.reject(new CliCancelledError());
    }
    return new Promise((resolve, reject) => {
      const onClose = () => reject(new CliCancelledError());
      rl.once('close', onClose);
      rl.question(promptText, (answer) => {
        rl.removeListener('close', onClose);
        resolve(String(answer ?? ''));
      });
    });
  }

  return {
    rl,
    output,
    askLine,
    close: () => {
      try { rl.close(); } catch { /* ignore */ }
    },
  };
}

export async function askSelect(session, { title, choices, defaultValue }) {
  const write = (line = '') => session.output.write(`${line}\n`);
  write(`  ${title}`);
  const defaultIdx = Math.max(0, choices.findIndex((c) => c.value === defaultValue));
  choices.forEach((c, idx) => {
    const marker = idx === defaultIdx ? ' (默认)' : '';
    const hint = c.hint ? ` — ${c.hint}` : '';
    write(`    [${idx + 1}] ${c.label}${marker}${hint}`);
  });
  const answer = (await session.askLine(`  请输入编号 [1-${choices.length}]，回车采纳默认 [${defaultIdx + 1}]（Ctrl+C 取消）: `)).trim();
  if (!answer) return choices[defaultIdx].value;
  const num = Number(answer);
  if (Number.isInteger(num) && num >= 1 && num <= choices.length) {
    return choices[num - 1].value;
  }
  const byValue = choices.find((c) => c.value === answer);
  if (byValue) return byValue.value;
  write(`  ! 未识别输入 "${answer}"，已回退默认选项 [${defaultIdx + 1}]。`);
  return choices[defaultIdx].value;
}

export async function askConfirm(session, { title, defaultValue = false }) {
  const hint = defaultValue ? 'Y/n' : 'y/N';
  const answer = (await session.askLine(`  ${title} [${hint}]（Ctrl+C 取消）: `)).trim().toLowerCase();
  if (!answer) return defaultValue;
  if (answer === 'y' || answer === 'yes' || answer === '是') return true;
  if (answer === 'n' || answer === 'no' || answer === '否') return false;
  return defaultValue;
}
