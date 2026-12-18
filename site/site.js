(function () {
  const SKILLS = [
    {
      id: 'maple-dev-playbook',
      category: 'engineering',
      script: 'scripts/workspace-audit.mjs',
      zh: { title: '跨项目全流程开发与发版指南', desc: '覆盖立项、方案权衡、多端打包、GitHub/CF 双托管部署、CI-First 发版防线与临时残留巡检。' },
      en: { title: 'End-to-End Dev & Release Playbook', desc: 'Covers scoping, multi-platform builds, GitHub/Cloudflare dual-host deploy, CI-first release guards, and workspace audits.' },
    },
    {
      id: 'computer-use-and-e2e',
      category: 'testing',
      script: 'scripts/e2e-aci-audit.mjs',
      zh: { title: '跨系统电脑控制与 E2E 验收', desc: 'L1 语义树 + L2 SoM + L3 DPI 锁定定位、OSWorld 后置状态断言与 Playwright 反模式审计。' },
      en: { title: 'Computer Use & Post-State E2E', desc: 'UIA/DOM + SoM grounding, DPI-locked actions, OSWorld post-state assertions, and static anti-pattern checks.' },
    },
    {
      id: 'agentic-workflow-and-swarm',
      category: 'workflow',
      script: 'scripts/workflow-contract-audit.mjs',
      zh: { title: '百倍效能智能体工作流与反 MAST', desc: 'SWE-agent ACI 分层检索、Memloom/Cortex 三层记忆、编译型提示词与读写分离 Swarm 审计。' },
      en: { title: 'Agentic Workflow & Anti-MAST Swarm', desc: 'ACI hierarchical search, Memloom/Cortex memory, compiled prompts, and read/write-separated swarm contracts.' },
    },
    {
      id: 'fe-design-discipline',
      category: 'design',
      script: 'scripts/fe-design-audit.mjs',
      zh: { title: '去 AI 模板味、多端交互与前端安全', desc: '工程手册/液态玻璃、多端安全区与返回键、回顶吸底与防重锁、骨架屏及 XSS/防爬静态审计。' },
      en: { title: 'Anti-Template UI, Multi-OS UX & Security', desc: 'Manual/glass UI, safe-area/back-key UX, scroll/double-submit locks, skeleton loaders, and XSS/anti-scrape audits.' },
    },
    {
      id: 'multi-provider-architect',
      category: 'architecture',
      script: 'scripts/provider-config-audit.mjs',
      zh: { title: '多供应商容错与能力分级', desc: 'L1/L2/L3 能力分级、降级链能力交集诚实原则、单源失败隔离与密钥零泄漏校验。' },
      en: { title: 'Multi-Provider Resilience Architect', desc: 'L1/L2/L3 capability tiering, honest fallback chain intersections, single-source isolation, and secret hygiene.' },
    },
    {
      id: 'enterprise-backend-architect',
      category: 'backend',
      script: 'scripts/backend-enterprise-audit.mjs',
      zh: { title: '企业级后端多语言架构、安全与分布式', desc: 'Java/Go/Node/Py/Rust 契约、幂等、防注入与 RBAC、分布式锁/事务、多数据源及开放接口审计。' },
      en: { title: 'Enterprise Backend, Security & Distributed', desc: 'Multi-lang APIs, idempotency, SQLi/RBAC defense, Redis locks, Outbox/Saga/TCC, and HMAC Open API audits.' },
    },
    {
      id: 'ops-telemetry-and-hygiene',
      category: 'operations',
      script: 'scripts/ops-telemetry-audit.mjs',
      zh: { title: '全端数据统计、可观测性与生产运维清理', desc: 'Web/App 埋点、TraceID JSON 日志脱敏、RED/USE 告警、冷热清理、容器限额与备份恢复演练。' },
      en: { title: 'Telemetry, Observability & Ops Hygiene', desc: 'Web/app analytics, JSON TraceID logs, RED/USE alerts, DB/OSS retention cleanup, and restore drills.' },
    },
    {
      id: 'open-source-release-surface',
      category: 'release',
      script: 'scripts/release-surface-audit.mjs',
      zh: { title: '开源发布面 R1–R12 升级审计', desc: '双轨 Community License v2.0、三份 README、零构建官网、版本三方一致与 CI-First 防线审计。' },
      en: { title: 'Open-Source Release Surface (R1–R12)', desc: 'Dual-track Community License v2.0, README family, zero-build docs site, 3-way version sync, and CI-first release audit.' },
    },
    {
      id: 'promo-video-2k',
      category: 'media',
      script: 'scripts/promo-qa-check.mjs',
      zh: { title: '2K 产品宣传片自动化工坊', desc: '2560x1440 CDP Q96 录屏、GPU NVENC 编码与双轨 TTS 响度质检闭环。' },
      en: { title: '2K Promo Video Studio & QA', desc: '2560x1440 CDP screencast, GPU NVENC encoding, and dual-track TTS loudness verification.' },
    },
    {
      id: 'code-motion-video',
      category: 'media',
      script: 'evals/triggers.json',
      zh: { title: '代码动效视频与矢量信息图', desc: '沙箱 SVG/Canvas 代码动效渲染、KPI 仪表盘、数据对比动画与高清中文信息图。' },
      en: { title: 'Code-Motion Graphics & Infographics', desc: 'Sandboxed SVG/Canvas motion graphics, KPI cards, kinetic typography, and high-DPI Chinese infographics.' },
    },
  ];

  const FAQS = [
    {
      zh: { q: '这个仓库与 scale-engine 是什么关系？', a: 'maple/skills 是鸿枫维护的个人零依赖 Agent Skills 插件库（7 个核心方法论 Skill + 静态门禁脚本），可作为 plugin 直接装进 Antigravity / Claude Code，也可与 scale-engine 的 Cortex 晋升与 skills.lock.json 联动。' },
      en: { q: 'How does Maple Skills relate to scale-engine?', a: 'Maple Skills is a standalone zero-dependency skill suite and dual-host plugin packaged for Antigravity and Claude Code, designed to pair cleanly with scale-engine governance and skills.lock.json.' },
    },
    {
      zh: { q: '为什么强调 CI-First 发版与 SHA256SUMS.txt 核验？', a: '先在本地做轻量打包预检，再推送 Tag 触发 GitHub Actions 云端产包，等 CI 绿灯且拉取 Release 的 SHA256SUMS.txt 逐项核对通过后才允许次级通道发布，避免用户拉取到未就绪资产报 404。' },
      en: { q: 'Why enforce CI-First release and SHA256SUMS.txt verification?', a: 'Lightweight local preflight catches issues early, CI builds release assets on tags, and verifyGithubReleaseAssets blocks downstream publishing on any missing entry or HTTP 404.' },
    },
    {
      zh: { q: '网站部署支持哪些托管方式？', a: '静态官网已独立隔离在 site/ 目录，同时支持 GitHub Pages 与 Cloudflare 直接部署 + 自定义域名（无 Wrangler 配置默认走 cf CLI，有 wrangler.toml/jsonc 时走 wrangler）。' },
      en: { q: 'Which hosting targets are supported for the docs site?', a: 'The public portal is isolated in site/ and supports both GitHub Pages and Cloudflare direct deploy with custom domains (cf CLI by default, or wrangler when a Wrangler config file exists).' },
    },
    {
      zh: { q: '个人或公司使用受什么协议约束？', a: '采用 Maple Skills Community License v2.0：直接安装使用发布的插件包与技能产物（含商业项目内部使用）全部免费；若对源码进行商业再分发或白标托管售卖，须取得书面授权。' },
      en: { q: 'What license applies to artifacts vs source code?', a: 'Under Maple Skills Community License v2.0, using published plugin packages and artifacts is free (including commercial internal use). Commercial redistribution or white-label hosting of source code requires written authorization.' },
    },
  ];

  const I18N = {
    zh: {
      'nav.catalog': '能力目录',
      'nav.install': '安装与部署',
      'nav.roadmap': '路线图',
      'nav.changelog': '更新日志',
      'nav.faq': 'FAQ',
      'nav.community': '社区',
      'ctrl.theme': '深浅主题',
      'hero.title': '§ 可执行工程技能库与双端治理插件',
      'hero.subtitle': '遵循 agentskills.io/v1 的零依赖工程技能包（maple-skills）：覆盖研发全流程、电脑控制与 E2E、多 Agent 反 MAST 编排、去 AI 味设计、开源发布面 R1–R12 及双托管部署流水线。',
      'hero.ctaInstall': '快速安装与部署',
      'hero.ctaRepo': 'GitHub 源码仓',
      'hero.ctaAuthor': '作者官网 · scale-os',
      'sec.catalog': '10 个核心工程技能与静态门禁',
      'sec.install': '安装插件、CI-First 发版与双托管部署',
      'sec.roadmap': '演进路线图与 GitHub Milestones 镜像',
      'sec.changelog': '版本更新日志',
      'sec.faq': '常见问题解答',
      'sec.community': '社区、作者与双轨许可',
      'install.pluginTitle': '双宿主插件安装与健康门禁',
      'install.releaseTitle': 'CI-First 发版与 GitHub / Cloudflare 部署',
      'roadmap.filterAll': '全部',
      'roadmap.filterActive': '进行中',
      'roadmap.filterReleased': '已发布',
      'roadmap.filterPlanned': '计划中',
      'milestone.title': 'GitHub Milestones 只读实时同步',
      'milestone.refresh': '刷新',
      'milestone.open': '前往 GitHub Milestones',
      'community.licenseTitle': 'Maple Skills Community License v2.0',
      'community.licenseDesc': '✅ 制品（插件包、Skill 产物、构建后文档站）个人与商业均免费使用；💼 源码再分发/白标托管商业使用需书面授权；📌 均须保留作者「鸿枫 / hongmaple」署名与上游链接。',
      'community.authorLabel': '作者：',
      'community.authorSiteLabel': '作者官网：',
      'community.projectSiteLabel': '项目官网：',
      'community.emailLabel': '商业授权邮箱：',
      'community.wechatTitle': '微信公众号「鸿枫技术栈」',
      'community.qrHint': '点击二维码可放大查看 · Copyright 2026 鸿枫 (hongmaple)',
    },
    en: {
      'nav.catalog': 'Catalog',
      'nav.install': 'Install & Deploy',
      'nav.roadmap': 'Roadmap',
      'nav.changelog': 'Changelog',
      'nav.faq': 'FAQ',
      'nav.community': 'Community',
      'ctrl.theme': 'Theme',
      'hero.title': '§ Executable Engineering Skills & Dual-Host Plugin',
      'hero.subtitle': 'Zero-dependency agentskills.io/v1 engineering suite (maple-skills): end-to-end delivery playbooks, computer-use & E2E gates, Anti-MAST swarms, anti-slop UI design, open-source R1–R12 release surface, and dual-host deploy scripts.',
      'hero.ctaInstall': 'Quick Install & Deploy',
      'hero.ctaRepo': 'GitHub Repository',
      'hero.ctaAuthor': 'Author Site · scale-os',
      'sec.catalog': '10 Core Engineering Skills & Static Audits',
      'sec.install': 'Plugin Install, CI-First Release & Dual Hosting',
      'sec.roadmap': 'Roadmap & GitHub Milestones Mirror',
      'sec.changelog': 'Changelog',
      'sec.faq': 'Frequently Asked Questions',
      'sec.community': 'Community, Author & Dual-Track License',
      'install.pluginTitle': 'Dual-Host Plugin Install & Health Gates',
      'install.releaseTitle': 'CI-First Release & GitHub / Cloudflare Deploy',
      'roadmap.filterAll': 'All',
      'roadmap.filterActive': 'In Progress',
      'roadmap.filterReleased': 'Shipped',
      'roadmap.filterPlanned': 'Planned',
      'milestone.title': 'GitHub Milestones Read-Only Mirror',
      'milestone.refresh': 'Refresh',
      'milestone.open': 'Open GitHub Milestones',
      'community.licenseTitle': 'Maple Skills Community License v2.0',
      'community.licenseDesc': '✅ Artifacts (plugin packages, skill bundles, docs portal) are free for personal & commercial use; 💼 commercial source redistribution or white-labeling requires written authorization; 📌 always keep credit to 鸿枫 / hongmaple.',
      'community.authorLabel': 'Author: ',
      'community.authorSiteLabel': 'Author Website: ',
      'community.projectSiteLabel': 'Project Website: ',
      'community.emailLabel': 'Commercial Email: ',
      'community.wechatTitle': 'WeChat Official: 鸿枫技术栈',
      'community.qrHint': 'Click QR to enlarge · Copyright 2026 鸿枫 (hongmaple)',
    },
  };

  let lang = localStorage.getItem('maple_skills_lang') === 'en' ? 'en' : 'zh';
  let theme = localStorage.getItem('maple_skills_theme') === 'dark' ? 'dark' : 'light';
  let roadmapFilter = 'all';

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', theme);
  }

  function statusTag(st) {
    if (st === 'released') return '[DONE]';
    if (st === 'active') return '[WIP]';
    return '[PLAN]';
  }

  function renderAll() {
    const dict = I18N[lang];
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (key && dict[key]) el.textContent = dict[key];
    });

    const rel = window.MAPLE_SKILLS_RELEASES || { current: '1.2.0', roadmap: {}, changelog: [] };
    document.querySelectorAll('[data-version]').forEach((el) => {
      el.textContent = el.classList.contains('ver-pill') ? `v${rel.current}` : rel.current;
    });

    const grid = document.getElementById('skillsGrid');
    if (grid) {
      grid.innerHTML = SKILLS.map((s) => {
        const copy = s[lang];
        return `<article class="spec-card"><span class="spec-tag">${s.category.toUpperCase()}</span><h3>${copy.title}</h3><p>${copy.desc}</p><p class="muted-note"><code>${s.id}</code> · <code>${s.script}</code></p></article>`;
      }).join('');
    }

    const allItems = [
      ...(rel.roadmap.now || []),
      ...(rel.roadmap.next || []),
      ...(rel.roadmap.later || []),
    ];
    const shown = roadmapFilter === 'all' ? allItems : allItems.filter((x) => x.status === roadmapFilter);
    const countEl = document.getElementById('roadmapCount');
    if (countEl) {
      countEl.textContent = lang === 'zh' ? `显示 ${shown.length} / ${allItems.length} 项` : `Showing ${shown.length} of ${allItems.length} items`;
    }
    const rmList = document.getElementById('roadmapList');
    if (rmList) {
      rmList.innerHTML = shown.length
        ? shown.map((item) => `<div class="roadmap-item"><span class="state-tag">${statusTag(item.status)}</span><strong>${item[lang].title}</strong><p class="muted-note">${item[lang].desc}</p></div>`).join('')
        : `<div class="roadmap-item">${lang === 'zh' ? '当前筛选状态下暂无路线图条目。' : 'No roadmap items match this filter.'}</div>`;
    }

    const clEl = document.getElementById('changelogList');
    if (clEl) {
      clEl.innerHTML = (rel.changelog || []).map((entry) => {
        const c = entry[lang];
        const added = (c.added || []).map((x) => `<li>${x}</li>`).join('');
        const changed = (c.changed || []).map((x) => `<li>${x}</li>`).join('');
        return `<article class="cl-entry"><span class="state-tag">v${entry.version}</span><strong>${entry.date}</strong> (${c.tag})${added ? `<ul>${added}</ul>` : ''}${changed ? `<ul>${changed}</ul>` : ''}</article>`;
      }).join('');
    }

    const faqEl = document.getElementById('faqList');
    if (faqEl) {
      faqEl.innerHTML = FAQS.map((f) => `<details class="faq-item"><summary>${f[lang].q}</summary><p class="muted-note">${f[lang].a}</p></details>`).join('');
    }
  }

  async function loadMilestones() {
    const statusEl = document.getElementById('milestoneStatus');
    const listEl = document.getElementById('milestoneList');
    if (!statusEl || !listEl) return;
    statusEl.textContent = lang === 'zh' ? '正在同步 GitHub Milestones...' : 'Syncing GitHub Milestones...';
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 8000);
      const res = await fetch('https://api.github.com/repos/hongmaple0820/skills/milestones?state=all&per_page=100&sort=due_on&direction=asc', { signal: ctrl.signal });
      clearTimeout(timer);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const rows = await res.json();
      if (!Array.isArray(rows) || rows.length === 0) {
        statusEl.textContent = lang === 'zh' ? '当前仓库尚无公开 GitHub Milestone，上方本地路线图照常展示。' : 'No public GitHub Milestones yet; local roadmap above stays authoritative.';
        listEl.innerHTML = '';
        return;
      }
      statusEl.textContent = lang === 'zh' ? `已只读同步 ${rows.length} 条里程碑` : `Synced ${rows.length} public milestones`;
      listEl.innerHTML = rows.map((m) => {
        const total = (m.open_issues || 0) + (m.closed_issues || 0);
        const pct = total > 0 ? Math.round(((m.closed_issues || 0) / total) * 100) : 0;
        const due = m.due_on ? String(m.due_on).slice(0, 10) : (lang === 'zh' ? '未设置' : 'Unset');
        const stateText = m.state === 'closed' ? '[CLOSED]' : '[OPEN]';
        return `<div class="roadmap-item"><span class="state-tag">${stateText}</span><a href="${m.html_url}" target="_blank" rel="noopener">${m.title}</a> · ${due} · <span role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">${m.closed_issues || 0}/${total} (${pct}%)</span></div>`;
      }).join('');
    } catch {
      statusEl.textContent = lang === 'zh' ? 'GitHub API 暂时不可达（离线或限流），请点击右侧前往 GitHub 查看。' : 'GitHub API unreachable (offline or rate-limited); use the link on the right.';
      listEl.innerHTML = '';
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    applyTheme();
    renderAll();
    void loadMilestones();

    document.getElementById('langToggle')?.addEventListener('click', () => {
      lang = lang === 'zh' ? 'en' : 'zh';
      localStorage.setItem('maple_skills_lang', lang);
      renderAll();
    });

    document.getElementById('themeToggle')?.addEventListener('click', () => {
      theme = theme === 'dark' ? 'light' : 'dark';
      localStorage.setItem('maple_skills_theme', theme);
      applyTheme();
    });

    document.querySelectorAll('.filter-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        roadmapFilter = btn.getAttribute('data-filter') || 'all';
        document.querySelectorAll('.filter-btn').forEach((b) => {
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
        });
        renderAll();
      });
    });

    document.getElementById('milestoneRefresh')?.addEventListener('click', () => void loadMilestones());

    const qrImg = document.getElementById('wechatQrImg');
    const lb = document.getElementById('qrLightbox');
    const lbImg = document.getElementById('qrLightboxImg');
    if (qrImg) {
      qrImg.addEventListener('error', () => {
        const fb = qrImg.getAttribute('data-fallback-src');
        if (fb && qrImg.getAttribute('src') !== fb) qrImg.setAttribute('src', fb);
      });
      qrImg.addEventListener('click', () => {
        if (lb && lbImg) {
          lbImg.setAttribute('src', qrImg.getAttribute('src') || '');
          lb.setAttribute('aria-hidden', 'false');
        }
      });
    }
    if (lb) {
      lb.addEventListener('click', () => lb.setAttribute('aria-hidden', 'true'));
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') lb.setAttribute('aria-hidden', 'true');
      });
    }

    const backToTopBtn = document.getElementById('backToTop');
    if (backToTopBtn) {
      let ticking = false;
      window.addEventListener('scroll', () => {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(() => {
          backToTopBtn.hidden = window.scrollY < 600;
          ticking = false;
        });
      }, { passive: true });
      backToTopBtn.addEventListener('click', () => {
        const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
      });
    }
  });
})();
