(function () {
  var RELEASES = window.MAPLE_SKILLS_RELEASES || { current: '1.2.0', roadmap: {}, changelog: [] };
  var DOCS_MANIFEST = window.MAPLE_SKILLS_DOCS || { repo: 'hongmaple0820/skills', branch: 'main', docs: [], catalog: [] };
  var SKILLS = Array.isArray(window.MAPLE_SKILLS_CATALOG) && window.MAPLE_SKILLS_CATALOG.length
    ? window.MAPLE_SKILLS_CATALOG
    : [
      { id: 'maple-dev-playbook', version: '2.2.0', category: 'engineering', title: '跨项目端到端工程开发与发版指南', enTitle: 'Maple Dev Playbook', zhDesc: '跨项目研发全流程、发版防线与双托管部署。', enDesc: 'End-to-end delivery playbook, CI-first release guards & dual-host deploy.', refsCount: 3, scriptsCount: 1, auditScript: 'skills/maple-dev-playbook/scripts/workspace-audit.mjs', docSlug: 'skill-maple-dev-playbook', file: 'packages/agent-skills/skills/maple-dev-playbook/SKILL.md' },
      { id: 'computer-use-and-e2e', version: '1.0.0', category: 'testing', title: '跨系统电脑控制与端到端自动化验收', enTitle: 'Computer Use & E2E', zhDesc: '跨系统电脑控制 UIA/SoM 与 OSWorld 后置状态 E2E。', enDesc: 'Cross-OS UIA/SoM grounding and OSWorld post-state E2E assertions.', refsCount: 1, scriptsCount: 1, auditScript: 'skills/computer-use-and-e2e/scripts/e2e-aci-audit.mjs', docSlug: 'skill-computer-use-and-e2e', file: 'packages/agent-skills/skills/computer-use-and-e2e/SKILL.md' },
      { id: 'agentic-workflow-and-swarm', version: '1.0.0', category: 'workflow', title: '百倍效能智能体工作流与多 Agent 治理', enTitle: 'Agentic Workflow & Swarm', zhDesc: 'ACI 分层检索、三层记忆、编译提示词与反 MAST Swarm。', enDesc: 'ACI hierarchical search, 3-tier memory, compiled prompts & Anti-MAST swarms.', refsCount: 1, scriptsCount: 1, auditScript: 'skills/agentic-workflow-and-swarm/scripts/workflow-contract-audit.mjs', docSlug: 'skill-agentic-workflow-and-swarm', file: 'packages/agent-skills/skills/agentic-workflow-and-swarm/SKILL.md' },
      { id: 'fe-design-discipline', version: '2.0.0', category: 'design', title: '去 AI 模板味、多端交互与前端安全规范', enTitle: 'FE Design Discipline', zhDesc: '工程手册/液态玻璃、多端自适应、回顶吸底、防连点锁与前端安全。', enDesc: 'Anti-template UI, multi-OS UX, double-submit/scroll locks & security checks.', refsCount: 1, scriptsCount: 1, auditScript: 'skills/fe-design-discipline/scripts/fe-design-audit.mjs', docSlug: 'skill-fe-design-discipline', file: 'packages/agent-skills/skills/fe-design-discipline/SKILL.md' },
      { id: 'multi-provider-architect', version: '1.0.0', category: 'architecture', title: '多供应商容错与能力分级设计器', enTitle: 'Multi Provider Architect', zhDesc: 'L1/L2/L3 能力分级、降级链交集校验与跨进程烟测。', enDesc: 'L1/L2/L3 capability tiering, honest fallback intersections & cross-process smoke.', refsCount: 1, scriptsCount: 1, auditScript: 'skills/multi-provider-architect/scripts/provider-config-audit.mjs', docSlug: 'skill-multi-provider-architect', file: 'packages/agent-skills/skills/multi-provider-architect/SKILL.md' },
      { id: 'enterprise-backend-architect', version: '1.0.0', category: 'backend', title: '企业级后端多语言架构、安全与分布式规范', enTitle: 'Enterprise Backend Architect', zhDesc: 'Java/Go/Node/Py/Rust 接口、幂等、防注入、RBAC、分布式锁/事务与 HMAC 开放接口。', enDesc: 'Multi-lang APIs, idempotency, SQLi/RBAC defense, Redis locks, Outbox/Saga & Open API HMAC.', refsCount: 4, scriptsCount: 1, auditScript: 'skills/enterprise-backend-architect/scripts/backend-enterprise-audit.mjs', docSlug: 'skill-enterprise-backend-architect', file: 'packages/agent-skills/skills/enterprise-backend-architect/SKILL.md' },
      { id: 'ops-telemetry-and-hygiene', version: '1.0.0', category: 'operations', title: '全端数据统计、可观测性与生产运维清理', enTitle: 'Ops Telemetry & Hygiene', zhDesc: 'Web/App 全端统计、TraceID 日志脱敏、RED/USE 告警与生产清理/备份演练。', enDesc: 'Web/app analytics, TraceID JSON logs, RED/USE alerts & retention restore drills.', refsCount: 3, scriptsCount: 1, auditScript: 'skills/ops-telemetry-and-hygiene/scripts/ops-telemetry-audit.mjs', docSlug: 'skill-ops-telemetry-and-hygiene', file: 'packages/agent-skills/skills/ops-telemetry-and-hygiene/SKILL.md' },
      { id: 'open-source-release-surface', version: '1.2.0', category: 'release', title: '开源发布面 R1–R13 升级与门禁审计', enTitle: 'Open Source Release Surface', zhDesc: '双轨许可、三份 README、零构建官网、统计与双部署审计。', enDesc: 'Dual-track license, README family, zero-build docs portal, telemetry & R12 release guards.', refsCount: 1, scriptsCount: 1, auditScript: 'skills/open-source-release-surface/scripts/release-surface-audit.mjs', docSlug: 'skill-open-source-release-surface', file: 'packages/agent-skills/skills/open-source-release-surface/SKILL.md' },
      { id: 'promo-video-2k', version: '1.1.0', category: 'media', title: '2K 产品宣传片自动化制作工坊', enTitle: 'Promo Video 2K', zhDesc: '2K QHD CDP 录屏、GPU NVENC 与双轨 TTS 成片质检。', enDesc: '2K QHD CDP screencast, GPU NVENC encoding & dual-track TTS QA.', refsCount: 2, scriptsCount: 1, auditScript: 'skills/promo-video-2k/scripts/promo-qa-check.mjs', docSlug: 'skill-promo-video-2k', file: 'packages/agent-skills/skills/promo-video-2k/SKILL.md' },
      { id: 'code-motion-video', version: '1.0.0', category: 'media', title: '代码动效视频与高清中文矢量信息图规范', enTitle: 'Code Motion Video', zhDesc: '沙箱 SVG/Canvas 动效视频与高清中文矢量信息图。', enDesc: 'Sandboxed SVG/Canvas motion graphics & high-DPI Chinese infographics.', refsCount: 4, scriptsCount: 0, auditScript: 'skills/code-motion-video/evals/triggers.json', docSlug: 'skill-code-motion-video', file: 'packages/agent-skills/skills/code-motion-video/SKILL.md' }
    ];

  var INSTALL_SNIPPETS = {
    npx: 'npx @hongmaple0820/maple-skills install --target antigravity --target claude\nnpx @hongmaple0820/maple-skills discover --json\nnpx @hongmaple0820/maple-skills doctor --json',
    global: 'npm install -g @hongmaple0820/maple-skills\nmaple-skills install --target antigravity --target claude\nmaple-skills health',
    source: 'git clone https://github.com/hongmaple0820/skills.git\nnode packages/agent-skills/scripts/skills-health.mjs\nnode scripts/setup-secrets.mjs --dry-run\nnode scripts/deploy-site.mjs --target both --project maple-skills --dry-run'
  };

  var FAQS = [
    {
      zh: { q: 'Maple Skills 一共包含几个 Skill？它们之间是什么关系？', a: '共包含 11 个零依赖工程技能：maple-dev-playbook（研发与发版防线）、computer-use-and-e2e、agentic-workflow-and-swarm、fe-design-discipline、multi-provider-architect、enterprise-backend-architect、ops-telemetry-and-hygiene、open-source-release-surface、enterprise-charter-bootstrap、promo-video-2k 与 code-motion-video。每个 Skill 都自带 references 参考手册与可执行静态检查脚本，既可单独调用，也可由插件整体导入。' },
      en: { q: 'How many skills are in Maple Skills and how are they organized?', a: 'Maple Skills includes 11 standalone, zero-dependency engineering skills covering end-to-end delivery, computer-use E2E, full-duplex & Anti-MAST swarm workflows, frontend UX/motion/copy & security, multi-provider resilience, enterprise backend architecture, full-stack telemetry/ops hygiene, open-source R1-R13 release surfaces, enterprise charter bootstrapping, 2K promo videos, and code-motion graphics.' }
    },
    {
      zh: { q: '这个仓库与 scale-engine 是什么关系？', a: 'maple/skills 是独立的零依赖 Skill 套件与双宿主插件（@hongmaple0820/maple-skills）加 Python Skills Workflow 平台；scale-engine 是可执行 TypeScript 工程治理引擎（GateCatalog / Shield / Orchestrator / Cortex）。两者均遵循 R1–R13 开源发布标准并共享同一套 Cloudflare + GitHub 双托管流水线。' },
      en: { q: 'How does Maple Skills relate to scale-engine?', a: 'Maple Skills is a standalone zero-dependency skill suite and dual-host plugin (@hongmaple0820/maple-skills) paired with the Python workflow platform, whereas scale-engine is the executable TypeScript governance engine. Both share R1-R13 open-source standards and dual-host deployment pipelines.' }
    },
    {
      zh: { q: '运行时需要联网或大模型 API Key 吗？', a: '不需要。安装插件、discover/doctor 诊断以及所有 11 项技能静态门禁均在本地 Node.js >= 18 下 100% 离线执行，不读取业务密钥也不会外传源码。' },
      en: { q: 'Does running the skills or audits require internet access or API keys?', a: 'No. Plugin installation, doctor/discover diagnostics, and all static audit scripts execute 100% offline under Node.js >= 18 with zero npm dependencies and zero API keys.' }
    },
    {
      zh: { q: '为什么强调 CI-First 发版与 SHA256SUMS.txt 核验？', a: '先本地跑轻量预检与 npm pack 校验，再推 main 与 Tag 触发 GitHub Actions 云端构建资产；waitCi 默认开启，等 CI 绿灯且拉取 Release SHA256SUMS.txt 逐项核对通过后才允许执行 npm publish，杜绝用户拉取 404 的时间窗口。' },
      en: { q: 'Why enforce CI-First releases and SHA256SUMS.txt checks?', a: 'Running lightweight local preflight checks first, pushing tags to trigger GitHub Actions builds, waiting for green CI, and verifying every required entry in SHA256SUMS.txt before npm publish eliminates broken 404 release windows.' }
    },
    {
      zh: { q: '官网怎样同步部署到 GitHub Pages 与 Cloudflare Pages？', a: '静态官网物理隔离在 site/，支持双通道同步部署：GitHub Pages 走 pages.yml；Cloudflare Pages 自动工作流经由 setup-secrets.cmd 初始化 CLOUDFLARE_API_TOKEN / CLOUDFLARE_ACCOUNT_ID 后自动运行，本地脚本 deploy-site.mjs 在无 Wrangler 配置时默认调用 cf CLI。' },
      en: { q: 'How does dual-host deployment to GitHub Pages and Cloudflare Pages work?', a: 'The isolated site/ directory deploys via pages.yml to GitHub Pages and deploy-cloudflare-pages.yml to Cloudflare Pages (bootstrapped via setup-secrets.cmd). Locally, deploy-site.mjs uses cf CLI by default unless a Wrangler config exists.' }
    },
    {
      zh: { q: '网站访问统计如何保证真实且不阻塞页面？', a: '概览区访问统计采用异步无阻塞加载，实时展示全站访问、独立访客、当前在线与今日访客数。服务不可达时保持中性占位 —，绝不伪造数字；仅做匿名汇总去重，无 Cookie、不采集个人信息。' },
      en: { q: 'How are site visit numbers measured without blocking or faking?', a: 'Overview visit metrics load asynchronously without blocking rendering, displaying total views, unique visitors, live online presence, and today visitors. Unavailable items show a neutral "—" placeholder rather than fake numbers, with anonymous aggregate counting, no cookies, and no personal data collected.' }
    },
    {
      zh: { q: '概览区的 GitHub Star 数是真实的吗？', a: '是。它主读 shields.io 服务端缓存的公开计数（不占用访客 IP 的 GitHub 匿名配额），失败回落 GitHub 公开 API 的 stargazers_count，并用 sessionStorage 做 30 分钟短缓存；两端都不可达时保留中性占位 —，不会写死数字或本地自增。如果项目帮你省了时间，点个 Star 能让更多人看到。' },
      en: { q: 'Is the GitHub Star count in the Overview real?', a: 'Yes. It primarily reads shields.io server-cached public count (which does not consume the visitor IP\'s GitHub anonymous quota), falling back to stargazers_count from the public GitHub API with a 30-minute sessionStorage cache; when both are unreachable it keeps a neutral "—" instead of a fake number. If the project saved you time, a Star helps others find it.' }
    },
    {
      zh: { q: '个人或企业在项目中使用的授权边界是什么？', a: '采用 Maple Skills Community License v2.0：直接使用已发布 npm 包、双宿主插件包、技能产物与构建后站点（含商业公司内部研发）完全免费；若对源码进行商业再分发、白标打包或 SaaS 托管售卖须书面授权。' },
      en: { q: 'What are the licensing terms for artifacts vs source code?', a: 'Under Maple Skills Community License v2.0, published npm packages, plugin bundles, and artifacts are free for personal and commercial internal use. Commercial source redistribution or white-label hosting requires written authorization.' }
    },
    {
      zh: { q: '如何升级、清理重复技能目录或排查故障？', a: '运行 npx @hongmaple0820/maple-skills doctor --json 查看 Node 版本/ABI/宿主目录，运行 curate-global-skills.mjs --apply --preset all 幂等整理重复跨宿主目录，并随时查看站内 TUTORIALS.md 文档。' },
      en: { q: 'How do I upgrade, deduplicate host directories, or troubleshoot?', a: 'Run npx @hongmaple0820/maple-skills doctor --json to inspect Node/ABI/host paths, run curate-global-skills.mjs --apply --preset all to clean duplicate copies, and browse TUTORIALS.md inside the in-site doc viewer.' }
    },
    {
      zh: { q: '开源版与闭源商业版 Maple Skills Pro 有什么区别？', a: '开源版保持完整免费（11 项工程技能 + 零依赖静态审计），不阉割核心功能；Maple Skills Pro v2.0 为独立闭源商业版（18 项技能 + 15 套审计引擎 + 24 宿主矩阵 + Markdown 交付报告导出 + Ed25519 离线授权），补充九阶段闭环、功能歧义、小程序/游戏多平台、前端去 AI 味与去技术泄露、品牌架构 ADR、部署与内网穿透安全、零 Cookie 统计/Hub、反脆 E2E 门禁、法律声明矩阵及 OPC/FDE 经营体系。Pro 版不会内置或自动引入开源工作流，咨询：scale-os.hongmaple.top / 2496155694@qq.com / 微信 mapleCx330。' },
      en: { q: 'How does open-source Maple Skills differ from closed-source Maple Skills Pro?', a: 'Open-source Maple Skills remains complete and free (11 skills). Maple Skills Pro v2.0 is a separate closed-source commercial suite (18 skills, 15 audit engines, 24-host matrix, Markdown audit reports, offline Ed25519 licensing) adding 9-stage gates, ambiguity audits, mini-program/game parity, anti-slop FE craft, brand/stack ADRs, deploy & tunnel security, real analytics/Hub fallbacks, anti-flake E2E gates, legal compliance, and OPC/FDE contracts. It is never auto-imported into open-source workflows. Inquiries: scale-os.hongmaple.top / 2496155694@qq.com.' }
    }
  ];

  var I18N = {
    zh: {
      skip: '跳到主要内容',
      navOverview: '概览',
      navInstall: '安装',
      navCatalog: '11 项技能',
      navLearn: '教程',
      navRoadmap: '路线图',
      navChangelog: '更新日志',
      navFaq: 'FAQ',
      navGuestbook: '留言板',
      navCommunity: '社区',
      navSponsors: '赞助商',
      navFriends: '友链',
      navMasterGroup: '主站',
      navMasterAiNews: 'AI 资讯 ↗',
      navMasterBlog: '博客 ↗',
      navMasterSoftware: '软件推荐 ↗',
      themeToggle: '深色',
      themeToggleLight: '浅色',
      heroTitleMain: '§ 11 项可执行工程技能，',
      heroTitleSub: '双宿主即装即验。',
      heroLead: '零 npm 依赖的 agentskills.io/v1 工程技能库（@hongmaple0820/maple-skills）：内置全流程研发指南、跨系统电脑控制与 E2E、反 MAST Swarm、去 AI 味前端、企业级后端、全端运维统计、开源发布面 R1–R13 与双托管 CI-First 部署防线。',
      ctaInstall: '安装插件',
      ctaCatalog: '浏览全部 11 个 Skill',
      ctaGuide: '站内阅读教程 →',
      m1: '核心工程技能',
      m2: '可执行静态门禁',
      m3: '原生 AI 宿主',
      m4: 'npm 运行时依赖',
      installTitle: '安装插件、运行门禁与双托管部署',
      installDesc: '支持 npx 零配置安装、全局 CLI、本地 Monorepo 打包，以及 GitHub Pages + Cloudflare Pages 双端自动同步。',
      tabNpx: 'npx（推荐）',
      tabGlobal: '全局 CLI',
      tabSource: '源码仓与双托管',
      copyBtn: '复制命令',
      copiedBtn: '已复制',
      afterTitle: '三步验证工作流',
      after1: '执行 install 将全部 11 个核心技能与包文档同步到 Antigravity 与 Claude Code；',
      after2: '执行 discover --json / doctor --json 检查 Node 版本（>=18）、宿主发现数与离线健康状态；',
      after3: '进入任意业务仓库按需调用 R1–R13 发布面审计、前端反模板审计、后端架构与运维埋点审计，或运行 setup-secrets + deploy-site 完成 Cloudflare / GitHub 双托管部署。',
      installTip: '提示：非交互脚本请附加 --json 或 --check，CI-First 发版防线默认等待云端工作流绿灯并逐字节核验 SHA256SUMS.txt。',
      catalogTitle: '11 个核心技能与站内 SKILL.md 阅读',
      catalogDesc: 'Maple Skills 不止一个 Skill —— 以下 11 个独立可执行技能覆盖研发规范、前端、后端、运维、E2E、多 Agent、发版与视频工坊，点击任意卡片即可在站内直接阅读完整 SKILL.md。',
      catalogIndexBtn: '站内阅读 SKILLS_INDEX',
      catalogSearchPlaceholder: '筛选 Skill ID、标签或审计脚本...',
      catalogSearchAria: '搜索 11 个核心技能',
      catalogAll: '全部 (11)',
      catalogReadSkill: '阅读 SKILL.md →',
      catalogEmpty: '当前筛选关键词未匹配到技能，请清空搜索词。',
      learnTitle: '5 分钟上手与仓库文档中心',
      learnDesc: '所有核心文档（实用教程、FAQ、11 项 Skill 原文、Workflow 平台说明、Roadmap、Changelog 与 License）均可直接在站内完整阅读，无需跳出到 GitHub。',
      step1Title: '双端安装与诊断',
      step1Desc: '安装插件并验证 Antigravity / Claude Code 均识别全部 11 个核心技能。',
      step2Title: '执行静态门禁与负向自测',
      step2Desc: '先确认健康检查全绿，再用 --negative-test 证明脏样本会被精准拦截。',
      step3Title: 'CI-First 发版与双托管同步',
      step3Desc: '初始化 Cloudflare Secrets，演练 CI-First 发版并双端同步静态官网。',
      docCard1Title: '完整实用教程（TUTORIALS）',
      docCard1Desc: '安装、静态审计、CI-First 发版与全局目录清理四合一',
      docCard2Title: '常见问题与解答（FAQ）',
      docCard2Desc: '11 个 Skill 定位、与 scale-engine 关系及商业授权边界',
      docCard3Title: '11 项核心技能总索引',
      docCard3Desc: '每个 Skill 的参考文献、脚本与上游权威源',
      docCard4Title: '@hongmaple0820/maple-skills 包文档',
      docCard4Desc: 'npm / 插件市场完整 R11 文档（配置、排查与国际化）',
      docCard5Title: 'Python Workflow Platform v2.0',
      docCard5Desc: 'Pydantic 模型、YAML 工作流引擎与多主题日报渲染',
      docCard6Title: '仓库根目录说明（README）',
      docCard6Desc: 'Monorepo 三区隔离结构、命令速查与双端流水线',
      docCardAllTitle: '打开站内文档中心（含全部 11 个 SKILL.md 与核心手册）→',
      roadmapTitle: '演进路线图与 GitHub Milestones 镜像',
      roadmapDesc: '展示当前进行中与计划中特性，数据与仓库 ROADMAP.md / releases.js 同步；已上线版本归档至更新日志。',
      roadmapOpenDoc: '站内阅读 ROADMAP.md',
      rmFilterAll: '全部',
      rmFilterActive: '进行中',
      rmFilterReleased: '已发布',
      rmFilterPlanned: '计划中',
      rmEmpty: '当前筛选状态下暂无路线图条目。',
      roadmapNote: '说明：路线图仅反映规划方向而非硬性排期；已完成项统一回写 CHANGELOG.md。',
      milestoneTitle: 'GitHub Milestones 实时只读镜像',
      milestoneDesc: '只读 GET 公开仓库 Milestones REST API（无 Token 写入、不伪造数据），独立隔离故障。',
      milestoneRefresh: '刷新同步',
      milestoneOpen: '前往 GitHub Milestones ↗',
      milestoneFootnote: 'Source: https://api.github.com/repos/hongmaple0820/skills/milestones',
      changelogTitle: '版本更新日志',
      changelogDesc: '每个版本标题与站点 releases.js、package.json、CHANGELOG.md 保持三方一致。',
      changelogOpenDoc: '站内阅读 CHANGELOG.md',
      faqTitle: '常见问题解答',
      faqDesc: '覆盖多 Skill 组成、与 scale-engine 分工、离线可用性、双托管部署及双轨商业授权边界。',
      faqOpenDoc: '站内阅读 FAQ.md',
      faqNote: '若以上未覆盖你的场景，可在下方留言板提交真实 Issue 或联系作者微信/邮箱。',
      guestbookTitle: '公开留言板（GitHub + Gitee 实时聚合）',
      guestbookDesc: '纯静态站不伪造本地假数据：同时读取 GitHub（hongmaple0820/skills）与 Gitee（hongmaple/skills）带 [Guestbook] 前缀的真实公开 Issues，单源故障隔离并支持 403 自动回退 Search API。',
      gbRefresh: '刷新留言',
      gbBoardHead: 'REAL PUBLIC ISSUES · [Guestbook]',
      gbFormTitle: '发表公开留言',
      gbTargetLegend: '发布通道',
      gbNameLabel: '称呼（可选，留空匿名）',
      gbNamePlaceholder: '例如：路过的架构师',
      gbMessageLabel: '留言内容（必填）',
      gbMessagePlaceholder: '想对 Maple Skills、某个 Skill 或工具链说的建议...',
      gbSubmitGithub: '在 GitHub 提交 Issue',
      gbSubmitGitee: '复制正文并前往 Gitee 新建 Issue',
      gbPrivacyWarn: '提交后会跳转对应代码托管平台公开新建 Issue；Gitee 需登录后粘贴由本页自动复制的正文提交，不在此处收集任何 Token。',
      gbLoading: '正在同步 GitHub 与 Gitee 公开留言...',
      gbEmpty: '当前仓库尚无已公开的 [Guestbook] 留言，欢迎写下第一条！',
      gbError: 'GitHub 与 Gitee API 均暂时不可达，请稍后刷新或直接在 GitHub/Gitee 提交 Issue。',
      gbWarnGithub: '⚠ GitHub 通道暂时限流/不可达，下方仍正常展示 Gitee 留言。',
      gbWarnGitee: '⚠ Gitee 通道暂时不可达，下方仍正常展示 GitHub 留言。',
      gbCountLabel: '条公开留言',
      gbViewIssue: '查看原 Issue ↗',
      gbRequired: '请先输入留言内容。',
      gbFormNote: '将打开 GitHub 新建 Issue 页面并预填 [Guestbook] 标题与正文，提交后点「刷新留言」可见。',
      gbGiteeFormNote: 'Gitee 需先登录：提交时本页会自动复制留言正文到剪贴板并跳转新建页面，直接粘贴提交即可。',
      gbOpened: '已在新标签页打开 GitHub Issue 提交页，提交后请回到本页点击刷新。',
      gbGiteeOpened: '已复制正文并打开 Gitee 新建页面，请在登录后粘贴提交。',
      gbCopyFailed: '剪贴板自动复制受限，已打开 Gitee 新建页面，请手动复制输入正文后提交。',
      communityTitle: '社区、双轨许可与作者联系',
      communityDesc: '协议条文、作者联系方式、公开知识库、生态产品矩阵及自愿赞赏入口统一归档于此。',
      licTitle: 'Maple Skills Community License v2.0',
      licFreeTag: 'FREE · ARTIFACTS',
      licFreeDesc: '✅ 直接使用已发布 npm 包、双宿主插件产物、Skill 包与生成站点（含商业公司内部使用）完全免费。',
      licPaidTag: 'COMMERCIAL · SOURCE',
      licPaidDesc: '💼 对仓库源码进行二次开发再分发、白标打包或商业 SaaS 托管售卖须联系作者取得书面授权。',
      licAttrNote: '📌 两种情形均须保留「鸿枫 (hongmaple)」署名、LICENSE 文件与上游仓库链接。',
      licOpenBtn: '站内阅读完整 LICENSE 条款',
      authorTitle: '作者与官方联系渠道',
      lblAuthor: '作者',
      lblAuthorSite: '作者官网',
      lblProjectSite: '项目官网',
      lblEmail: '商业授权邮箱',
      lblWechat: '微信号 / QQ',
      lblQqGroup: 'QQ 技术交流群',
      valQqGroup: '628043364（仅限技术交流，商业授权请走邮箱/官网/个人微信或 QQ）',
      valBili: 'B 站主页',
      kbTitle: '公开知识库与生态产品',
      kbDesc: '完整 AI Agent 工程化实践、研发规范与多产物协同手册全部归档在作者官网，欢迎查阅更多开源与生产力作品：',
      kbBtn: '访问作者官网 · 公开知识库 ↗',
      proCardTitle: 'Maple Skills Pro（闭源商业高阶版）',
      proCardDesc: '开源版保持完整免费且不阉割核心能力；如需面向商业交付与一人公司的全生命周期闭环套件（18 项技能 · 15 套审计引擎 · 24 宿主 · Markdown 报告导出 · Ed25519 离线授权），可了解闭源版 Pro（不内置于开源工作流）：',
      proCardItem1: '九阶段闭环、功能歧义与多形态/小程序/游戏能力矩阵',
      proCardItem2: '前端去 AI 味、独立滚动/分页、去低配/技术细节泄露',
      proCardItem3: '部署与内网穿透安全、零 Cookie 统计/Hub、反脆 E2E 门禁与 OPC/FDE',
      proCardBtn: '前往作者官网了解 ↗',
      proCardMail: '商务咨询邮箱',
      qrCardTitle: '自愿赞助与公众号「鸿枫技术栈」',
      qrCardDesc: '所有核心能力与开源制品均免费开放；如帮你省下大量工程治理与排查时间，欢迎自愿支持维护或关注公众号获取更新（点击任意二维码可放大）：',
      qrWxAria: '放大查看微信赞赏二维码',
      qrZfbAria: '放大查看支付宝赞赏二维码',
      qrMpAria: '放大查看微信公众号二维码',
      qrWxCap: '微信赞赏',
      qrZfbCap: '支付宝赞赏',
      qrMpCap: '公众号 · 鸿枫技术栈',
      pulseAria: '站点访问统计',
      pulseTag: '站点动态',
      pulseSitePv: '全站访问',
      pulseSiteUv: '独立访客',
      pulseOnline: '在线',
      pulseToday: '今日',
      pulseSource: '匿名实时访问统计 · 不采集个人信息',
      pulseUnavailable: '累计访问计数暂时不可用，当前保持占位 —',
      pulseOnlineUnavailable: '实时在线与今日统计暂时不可用，当前保持占位 —',
      starAria: '在 GitHub 上为项目点亮 Star',
      starTag: '[ 社区 · GITHUB ]',
      starLabel: 'GitHub Star 数',
      starCta: '用过就点个 Star，让更多人看到 ↗',
      starUnavailable: 'Star 数暂不可用。',
      footerAuthorSite: '作者官网',
      docSideTitle: '站内文档与技能阅读',
      docGroupGuides: '核心手册与规范',
      docGroupSkills: '11 项核心 Skill 原文',
      docOpenGithub: 'GitHub 原文 ↗',
      docClose: '关闭 (Esc)',
      docLoading: '正在加载预渲染文档...',
      docMissing: '未找到对应预渲染文档，可点击右上角查看 GitHub 原文。',
      docCopy: '复制',
      docCopied: '已复制',
      jumpTop: '顶部',
      jumpBottom: '底部',
      jumpTopAria: '回到顶部',
      jumpBottomAria: '直达底部'
    },
    en: {
      skip: 'Skip to main content',
      navOverview: 'Overview',
      navInstall: 'Install',
      navCatalog: '11 Skills',
      navLearn: 'Tutorials',
      navRoadmap: 'Roadmap',
      navChangelog: 'Changelog',
      navFaq: 'FAQ',
      navGuestbook: 'Guestbook',
      navCommunity: 'Community',
      navSponsors: 'Sponsors',
      navFriends: 'Friends',
      navMasterGroup: 'Master',
      navMasterAiNews: 'AI News ↗',
      navMasterBlog: 'Blog ↗',
      navMasterSoftware: 'Software ↗',
      themeToggle: 'Dark',
      themeToggleLight: 'Light',
      heroTitleMain: '§ 11 Executable Engineering Skills,',
      heroTitleSub: 'Ready Across Agent Hosts.',
      heroLead: 'Zero-dependency agentskills.io/v1 engineering suite (@hongmaple0820/maple-skills): end-to-end delivery playbooks, computer-use E2E gates, Anti-MAST swarms, anti-slop frontend UX, enterprise backends, telemetry & ops hygiene, open-source R1-R13 audits, and CI-first dual-host deploy.',
      ctaInstall: 'Install Plugin',
      ctaCatalog: 'Explore All 11 Skills',
      ctaGuide: 'Read Tutorials In-Site →',
      m1: 'Core Skills',
      m2: 'Static Audits',
      m3: 'Agent Hosts',
      m4: 'npm Deps',
      installTitle: 'Install Plugin, Run Audits & Dual-Host Deploy',
      installDesc: 'Install seamlessly via npx, global CLI, or Monorepo source, and ship docs to both GitHub Pages and Cloudflare Pages.',
      tabNpx: 'npx (Recommended)',
      tabGlobal: 'Global CLI',
      tabSource: 'Monorepo & Dual Deploy',
      copyBtn: 'Copy Command',
      copiedBtn: 'Copied',
      afterTitle: '3-Step Verification Flow',
      after1: 'Run install to sync all 11 curated skills, docs, and schematic assets into Antigravity & Claude Code;',
      after2: 'Run discover --json and doctor --json to verify Node >= 18, host discovery, and offline health;',
      after3: 'Run R1-R13 release surface, frontend, backend, or ops audits in any repo, or bootstrap Cloudflare Secrets with setup-secrets + deploy-site.',
      installTip: 'Tip: pass --json or --check for non-interactive CI pipelines; CI-first release waits for green Actions and checks SHA256SUMS.txt.',
      catalogTitle: '11 Core Skills & In-Site SKILL.md Reader',
      catalogDesc: 'Maple Skills ships 11 distinct skills rather than a single prompt. Filter by domain or click any card below to inspect its full SKILL.md directly inside the portal.',
      catalogIndexBtn: 'Open SKILLS_INDEX In-Site',
      catalogSearchPlaceholder: 'Filter by skill ID, tag, or script...',
      catalogSearchAria: 'Search all 11 skills',
      catalogAll: 'All (11)',
      catalogReadSkill: 'Read SKILL.md →',
      catalogEmpty: 'No skills match your current filter.',
      learnTitle: '5-Minute Quickstart & In-Site Docs Center',
      learnDesc: 'Read tutorials, FAQ, all 11 SKILL.md specifications, Python workflow docs, Roadmap, Changelog, and License right inside this portal.',
      step1Title: 'Dual-Host Install & Doctor',
      step1Desc: 'Install the bundle and verify both Antigravity and Claude Code discover all 11 skills.',
      step2Title: 'Static Audits & Negative Tests',
      step2Desc: 'Confirm clean gates and prove dirty fixtures fail reliably via --negative-test.',
      step3Title: 'CI-First Release & Dual Hosting',
      step3Desc: 'Dry-run Cloudflare Secrets initialization, CI-first pack checks, and dual-host deploy.',
      docCard1Title: 'Complete Tutorials (TUTORIALS)',
      docCard1Desc: '4 real scenarios covering install, audits, CI-first release, and global curation',
      docCard2Title: 'FAQ Reference (FAQ.md)',
      docCard2Desc: 'Skill lineup, scale-engine relationship, and dual-track license boundaries',
      docCard3Title: '11 Skills Master Index',
      docCard3Desc: 'Reference docs, audit scripts, and upstream links per skill',
      docCard4Title: '@hongmaple0820/maple-skills Package Docs',
      docCard4Desc: 'Full R11 npm/marketplace README with config, diagnostics, and i18n',
      docCard5Title: 'Python Workflow Platform v2.0',
      docCard5Desc: 'Pydantic models, YAML workflow engine, and multi-theme daily renderers',
      docCard6Title: 'Repository Root README',
      docCard6Desc: 'Monorepo 3-zone isolation architecture and verification commands',
      docCardAllTitle: 'Open In-Site Docs Reader (All 11 SKILL.md & Core Guides) →',
      roadmapTitle: 'Roadmap & GitHub Milestones Mirror',
      roadmapDesc: 'Tracks active and planned priorities synchronized with ROADMAP.md and releases.js; shipped items move to CHANGELOG.',
      roadmapOpenDoc: 'Read ROADMAP.md In-Site',
      rmFilterAll: 'All',
      rmFilterActive: 'Active',
      rmFilterReleased: 'Released',
      rmFilterPlanned: 'Planned',
      rmEmpty: 'No roadmap items match this filter.',
      roadmapNote: 'Note: Roadmap reflects direction rather than binding dates; completed releases move to CHANGELOG.md.',
      milestoneTitle: 'GitHub Milestones Read-Only Mirror',
      milestoneDesc: 'Read-only GET request to public GitHub Milestones API (no tokens, no writes, isolated fallback).',
      milestoneRefresh: 'Refresh Sync',
      milestoneOpen: 'Open GitHub Milestones ↗',
      milestoneFootnote: 'Source: https://api.github.com/repos/hongmaple0820/skills/milestones',
      changelogTitle: 'Release Changelog',
      changelogDesc: 'Version headings stay 3-way synced across package.json, CHANGELOG.md, and site/releases.js.',
      changelogOpenDoc: 'Read CHANGELOG.md In-Site',
      faqTitle: 'Frequently Asked Questions',
      faqDesc: 'Answers on all 11 skills, scale-engine division, offline guarantees, dual hosting, and Community License v2.0.',
      faqOpenDoc: 'Read FAQ.md In-Site',
      faqNote: 'Have a question not listed here? Leave a public Issue in Guestbook below or email the author.',
      guestbookTitle: 'Public Guestbook (GitHub + Gitee Live Feed)',
      guestbookDesc: 'No fake localStorage seeds: aggregates real [Guestbook] issues from GitHub (hongmaple0820/skills) and Gitee (hongmaple/skills) with single-source failure isolation and Search API fallback.',
      gbRefresh: 'Refresh Feed',
      gbBoardHead: 'REAL PUBLIC ISSUES · [Guestbook]',
      gbFormTitle: 'Post a Public Message',
      gbTargetLegend: 'Target Platform',
      gbNameLabel: 'Display Name (optional)',
      gbNamePlaceholder: 'e.g. Staff Engineer',
      gbMessageLabel: 'Message (required)',
      gbMessagePlaceholder: 'Feedback on Maple Skills, audits, or workflow tooling...',
      gbSubmitGithub: 'Submit Issue on GitHub',
      gbSubmitGitee: 'Copy & Open Gitee New Issue',
      gbPrivacyWarn: 'Opens the selected platform to create a public issue. Gitee requires login and pasting the copied text; no tokens are ever collected here.',
      gbLoading: 'Fetching public GitHub & Gitee messages...',
      gbEmpty: 'No public [Guestbook] issues yet. Be the first to post!',
      gbError: 'Both GitHub and Gitee APIs are currently unreachable. Refresh later or open an Issue directly.',
      gbWarnGithub: '⚠ GitHub feed temporarily unreachable; Gitee messages remain visible below.',
      gbWarnGitee: '⚠ Gitee feed temporarily unreachable; GitHub messages remain visible below.',
      gbCountLabel: 'public messages',
      gbViewIssue: 'View Issue ↗',
      gbRequired: 'Please enter a message before submitting.',
      gbFormNote: 'Opens a prefilled GitHub new-issue form with [Guestbook] prefix. Click Refresh after posting.',
      gbGiteeFormNote: 'Gitee requires login: submits copy your message to clipboard first and open Gitee new-issue for pasting.',
      gbOpened: 'Opened GitHub new-issue tab. Refresh this board after submitting.',
      gbGiteeOpened: 'Message copied to clipboard and Gitee tab opened. Paste after login.',
      gbCopyFailed: 'Clipboard copy was blocked; Gitee tab opened—please paste manually after login.',
      communityTitle: 'Community, Dual-Track License & Author',
      communityDesc: 'License terms, author channels, public knowledge base, ecosystem products, and voluntary sponsorship.',
      licTitle: 'Maple Skills Community License v2.0',
      licFreeTag: 'FREE · ARTIFACTS',
      licFreeDesc: '✅ Published npm packages, dual-host plugin bundles, skills, and generated docs portals are free for personal and commercial internal use.',
      licPaidTag: 'COMMERCIAL · SOURCE',
      licPaidDesc: '💼 Commercial source redistribution, white-label rebranding, or paid SaaS hosting requires written authorization.',
      licAttrNote: '📌 Keep author attribution (鸿枫 / hongmaple), LICENSE, and upstream repository links in both cases.',
      licOpenBtn: 'Read Full LICENSE In-Site',
      authorTitle: 'Author & Official Channels',
      lblAuthor: 'Author',
      lblAuthorSite: 'Author Website',
      lblProjectSite: 'Project Website',
      lblEmail: 'Commercial Email',
      lblWechat: 'WeChat / QQ',
      lblQqGroup: 'QQ Group',
      valQqGroup: '628043364 (Technical discussion only; commercial licensing via email, website, WeChat, or QQ)',
      valBili: 'Bilibili Profile',
      kbTitle: 'Public Knowledge Base & More Products',
      kbDesc: 'Full AI engineering playbooks, multi-agent governance notes, and companion tools are maintained at the author website:',
      kbBtn: 'Visit Author Site & Knowledge Base ↗',
      proCardTitle: 'Maple Skills Pro (Closed-Source Commercial)',
      proCardDesc: 'The open-source pack stays complete and free. For solo founders, OPCs, and FDE teams needing a full commercial lifecycle suite (18 skills · 15 audit engines · 24 hosts · Markdown reports · offline Ed25519 licensing), Pro is available separately and never bundled into open-source workflows:',
      proCardItem1: '9-stage delivery gates, ambiguity audits & Web/App/mini-program/game parity',
      proCardItem2: 'Anti-slop FE craft, isolated scroll/pagination & zero tech-jargon leaks',
      proCardItem3: 'Deploy & secure tunneling, real analytics/Hub, anti-flake E2E gates & OPC/FDE',
      proCardBtn: 'Explore on Author Site ↗',
      proCardMail: 'Commercial Email',
      qrCardTitle: 'Voluntary Support & WeChat Official Account',
      qrCardDesc: 'Everything shipped here is free to use; if Maple Skills saves your team hours, voluntary sponsorship or following 鸿枫技术栈 is warmly appreciated (click any QR to zoom):',
      qrWxAria: 'Zoom WeChat Pay QR',
      qrZfbAria: 'Zoom Alipay QR',
      qrMpAria: 'Zoom WeChat Official Account QR',
      qrWxCap: 'WeChat Pay',
      qrZfbCap: 'Alipay',
      qrMpCap: 'WeChat · 鸿枫技术栈',
      pulseAria: 'Site telemetry',
      pulseTag: 'SITE PULSE',
      pulseSitePv: 'Site Visits',
      pulseSiteUv: 'Visitors',
      pulseOnline: 'Online',
      pulseToday: 'Today',
      pulseSource: 'Anonymous live visit stats · No personal data collected',
      pulseUnavailable: 'Cumulative view counters temporarily unavailable; showing placeholder —',
      pulseOnlineUnavailable: 'Live online & today stats temporarily unavailable; showing placeholder —',
      starAria: 'Star this project on GitHub',
      starTag: '[ COMMUNITY · GITHUB ]',
      starLabel: 'GitHub stars',
      starCta: 'Used it? Star on GitHub to help others find it ↗',
      starUnavailable: 'Star count unavailable right now.',
      footerAuthorSite: 'Author Site',
      docSideTitle: 'In-Site Docs & 11 Skills',
      docGroupGuides: 'Core Guides & Manuals',
      docGroupSkills: 'All 11 SKILL.md Specs',
      docOpenGithub: 'View on GitHub ↗',
      docClose: 'Close (Esc)',
      docLoading: 'Loading pre-rendered document...',
      docMissing: 'Pre-rendered document missing; open GitHub link above.',
      docCopy: 'Copy',
      docCopied: 'Copied',
      jumpTop: 'Top',
      jumpBottom: 'Bottom',
      jumpTopAria: 'Jump to top',
      jumpBottomAria: 'Jump to bottom'
    }
  };

  var lang = localStorage.getItem('maple_skills_lang') === 'en' ? 'en' : 'zh';
  var theme = localStorage.getItem('maple_skills_theme') === 'dark' ? 'dark' : 'light';
  var activeInstallTab = 'npx';
  var skillCategory = 'all';
  var skillQuery = '';
  var roadmapFilter = 'all';
  var openDocSlug = '';
  var lastNonDocHash = '#learn';
  var lastFocused = null;
  var guestbookState = { loading: false, items: null, failures: [] };

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function dict() {
    return I18N[lang] || I18N.zh;
  }

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', theme);
    var tBtn = document.getElementById('themeToggle');
    if (tBtn) tBtn.textContent = theme === 'dark' ? dict().themeToggleLight : dict().themeToggle;
  }

  function applyStaticI18n() {
    var t = dict();
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var k = el.getAttribute('data-i18n');
      if (k && t[k]) el.textContent = t[k];
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) {
      var k = el.getAttribute('data-i18n-placeholder');
      if (k && t[k]) el.setAttribute('placeholder', t[k]);
    });
    document.querySelectorAll('[data-i18n-aria]').forEach(function (el) {
      var k = el.getAttribute('data-i18n-aria');
      if (k && t[k]) el.setAttribute('aria-label', t[k]);
    });
    document.querySelectorAll('[data-i18n-title]').forEach(function (el) {
      var k = el.getAttribute('data-i18n-title');
      if (k && t[k]) el.setAttribute('title', t[k]);
    });
    var lBtn = document.getElementById('langToggle');
    if (lBtn) lBtn.textContent = lang === 'zh' ? 'EN' : '中文';
    document.querySelectorAll('[data-version]').forEach(function (el) {
      el.textContent = el.classList.contains('version-pill') ? 'v' + RELEASES.current : 'v' + RELEASES.current;
    });
    applyTheme();
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }

  function legacyCopy(text) {
    try {
      var area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      var ok = typeof document.execCommand === 'function' && document.execCommand('copy');
      area.remove();
      return Boolean(ok);
    } catch {
      return false;
    }
  }

  function renderInstall() {
    var code = document.getElementById('installCode');
    if (code) code.textContent = INSTALL_SNIPPETS[activeInstallTab] || INSTALL_SNIPPETS.npx;
    document.querySelectorAll('.install-tabs .tab-btn').forEach(function (btn) {
      var match = btn.getAttribute('data-tab') === activeInstallTab;
      btn.classList.toggle('is-active', match);
      btn.setAttribute('aria-selected', match ? 'true' : 'false');
    });
  }

  function renderCatalog() {
    var filtersEl = document.getElementById('catalogFilters');
    var gridEl = document.getElementById('skillsGrid');
    var countEl = document.getElementById('skillCount');
    var t = dict();
    var cats = ['all'];
    SKILLS.forEach(function (s) {
      if (cats.indexOf(s.category) === -1) cats.push(s.category);
    });
    if (filtersEl) {
      filtersEl.innerHTML = cats.map(function (cat) {
        var active = cat === skillCategory;
        var label = cat === 'all' ? t.catalogAll : cat.toUpperCase();
        return '<button class="rm-filter' + (active ? ' is-active' : '') + '" type="button" data-cat-filter="' + esc(cat) + '" aria-pressed="' + (active ? 'true' : 'false') + '">' + esc(label) + '</button>';
      }).join('');
    }
    var q = skillQuery.trim().toLowerCase();
    var filtered = SKILLS.filter(function (s) {
      if (skillCategory !== 'all' && s.category !== skillCategory) return false;
      if (!q) return true;
      var hay = [s.id, s.category, s.title, s.enTitle, s.zhDesc, s.enDesc, s.auditScript].concat(s.tags || []).join(' ').toLowerCase();
      return hay.indexOf(q) !== -1;
    });
    if (countEl) {
      countEl.textContent = lang === 'zh' ? ('显示 ' + filtered.length + ' / ' + SKILLS.length + ' 项技能') : ('Showing ' + filtered.length + ' of ' + SKILLS.length + ' skills');
    }
    if (!gridEl) return;
    if (!filtered.length) {
      gridEl.innerHTML = '<p class="release-empty">' + esc(t.catalogEmpty) + '</p>';
      return;
    }
    gridEl.innerHTML = filtered.map(function (s) {
      var title = lang === 'zh' ? s.title : (s.enTitle || s.title);
      var desc = lang === 'zh' ? s.zhDesc : s.enDesc;
      return '<article class="skill-card">'
        + '<div class="skill-card-top">'
        + '<span class="skill-cat mono">' + esc(s.category.toUpperCase()) + '</span>'
        + '<span class="skill-ver mono">v' + esc(s.version) + ' · refs:' + esc(s.refsCount) + ' / scripts:' + esc(s.scriptsCount) + '</span>'
        + '</div>'
        + '<h3>' + esc(title) + '</h3>'
        + '<div class="skill-id-line mono">' + esc(s.id) + '</div>'
        + '<p class="skill-desc">' + esc(desc) + '</p>'
        + '<div class="skill-meta mono">Audit: ' + esc(s.auditScript) + '</div>'
        + '<div class="skill-actions">'
        + '<a class="btn btn-sm btn-secondary" href="#doc/' + esc(s.docSlug) + '" data-open-doc="' + esc(s.docSlug) + '">' + esc(t.catalogReadSkill) + '</a>'
        + '<span class="skill-ver mono">SKILL.md</span>'
        + '</div>'
        + '</article>';
    }).join('');
  }

  function statusTag(st) {
    if (st === 'released') return '[DONE]';
    if (st === 'active') return '[WIP]';
    return '[PLAN]';
  }

  function renderRoadmap() {
    var listEl = document.getElementById('roadmapList');
    var countEl = document.getElementById('roadmapCount');
    var t = dict();
    var phases = [
      { key: 'now', zh: 'NOW · 进行中', en: 'NOW · In Progress' },
      { key: 'next', zh: 'NEXT · 近期规划', en: 'NEXT · Upcoming' },
      { key: 'later', zh: 'LATER · 远期演进', en: 'LATER · Exploratory' }
    ];
    var total = 0;
    var shown = 0;
    var html = '';
    phases.forEach(function (ph) {
      var rows = (RELEASES.roadmap && RELEASES.roadmap[ph.key]) || [];
      total += rows.length;
      var vis = roadmapFilter === 'all' ? rows : rows.filter(function (x) { return x.status === roadmapFilter; });
      if (!vis.length) return;
      shown += vis.length;
      html += '<section><h3 class="rm-phase-title">' + esc(lang === 'zh' ? ph.zh : ph.en) + '</h3><div class="rm-phase-grid">'
        + vis.map(function (item) {
          var copy = item[lang] || item.zh;
          return '<article class="rm-card"><div class="rm-card-top"><span class="rm-status mono">' + esc(statusTag(item.status)) + '</span><span class="rm-id mono">' + esc(item.id) + '</span></div><h4>' + esc(copy.title) + '</h4><p>' + esc(copy.desc) + '</p></article>';
        }).join('')
        + '</div></section>';
    });
    if (countEl) {
      countEl.textContent = lang === 'zh' ? ('显示 ' + shown + ' / ' + total + ' 项') : ('Showing ' + shown + ' of ' + total + ' items');
    }
    if (listEl) {
      listEl.innerHTML = html || '<p class="release-empty">' + esc(t.rmEmpty) + '</p>';
    }
  }

  function renderChangelog() {
    var el = document.getElementById('changelogList');
    if (!el) return;
    el.innerHTML = (RELEASES.changelog || []).map(function (entry) {
      var c = entry[lang] || entry.zh;
      var added = (c.added || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
      var changed = (c.changed || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
      return '<article class="cl-entry">'
        + '<div class="cl-head"><span class="cl-version mono">v' + esc(entry.version) + '</span><span class="cl-date mono">' + esc(entry.date) + '</span><span class="cl-tag mono">' + esc(c.tag) + '</span></div>'
        + (added ? '<div class="cl-section"><h5>' + (lang === 'zh' ? '新增 / Added' : 'Added') + '</h5><ul>' + added + '</ul></div>' : '')
        + (changed ? '<div class="cl-section"><h5>' + (lang === 'zh' ? '变更 / Changed' : 'Changed') + '</h5><ul>' + changed + '</ul></div>' : '')
        + '</article>';
    }).join('');
  }

  function renderFaq() {
    var el = document.getElementById('faqList');
    if (!el) return;
    el.innerHTML = FAQS.map(function (f) {
      var copy = f[lang] || f.zh;
      return '<details><summary>' + esc(copy.q) + '</summary><p>' + esc(copy.a) + '</p></details>';
    }).join('');
  }

  /* ===================== GitHub Milestones 只读同步 ===================== */
  function loadMilestones() {
    var statusEl = document.getElementById('milestoneStatus');
    var listEl = document.getElementById('milestoneList');
    if (!statusEl || !listEl) return;
    statusEl.textContent = lang === 'zh' ? '正在同步 GitHub Milestones...' : 'Syncing GitHub Milestones...';
    fetchJson('https://api.github.com/repos/hongmaple0820/skills/milestones?state=all&per_page=100&sort=due_on&direction=asc', { Accept: 'application/vnd.github+json' })
      .then(function (rows) {
        if (!Array.isArray(rows) || !rows.length) {
          statusEl.textContent = lang === 'zh' ? '当前仓库尚无公开 GitHub Milestone，上方本地路线图照常展示。' : 'No public GitHub Milestones yet; local roadmap above stays authoritative.';
          listEl.innerHTML = '';
          return;
        }
        statusEl.textContent = lang === 'zh' ? ('已只读同步 ' + rows.length + ' 条里程碑') : ('Synced ' + rows.length + ' public milestones');
        listEl.innerHTML = rows.map(function (m) {
          var total = (m.open_issues || 0) + (m.closed_issues || 0);
          var pct = total > 0 ? Math.round(((m.closed_issues || 0) / total) * 100) : 0;
          var due = m.due_on ? String(m.due_on).slice(0, 10) : (lang === 'zh' ? '未设置' : 'Unset');
          var st = m.state === 'closed' ? '[CLOSED]' : '[OPEN]';
          return '<article class="ms-card" data-ms-state="' + esc(m.state) + '">'
            + '<div class="ms-card-top"><span class="ms-state mono">' + esc(st) + '</span><span class="ms-number mono">#' + esc(m.number) + '</span></div>'
            + '<h4><a href="' + esc(m.html_url) + '" target="_blank" rel="noopener">' + esc(m.title) + '</a></h4>'
            + (m.description ? '<p class="ms-desc">' + esc(m.description) + '</p>' : '')
            + '<div class="ms-meta mono"><span>' + esc(due) + '</span><span>' + esc(m.closed_issues || 0) + '/' + esc(total) + ' (' + pct + '%)</span></div>'
            + '<div class="ms-bar" role="progressbar" aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100"><span style="width:' + pct + '%"></span></div>'
            + '</article>';
        }).join('');
      })
      .catch(function () {
        statusEl.textContent = lang === 'zh' ? 'GitHub API 暂时不可达（离线或限流），请点击右侧按钮直达查看。' : 'GitHub API unreachable (offline or rate-limited); use the link on the right.';
        listEl.innerHTML = '';
      });
  }

  /* ===================== 在线留言板（GitHub + Gitee + Search Fallback） ===================== */
  var GB_PREFIX = '[Guestbook]';
  var GB_GITHUB_API = 'https://api.github.com/repos/hongmaple0820/skills/issues?state=all&per_page=100&sort=created&direction=desc';
  var GB_GITHUB_SEARCH_API = 'https://api.github.com/search/issues?q=repo%3Ahongmaple0820%2Fskills+is%3Aissue+in%3Atitle+%22%5BGuestbook%5D%22&per_page=100&sort=created&order=desc';
  var GB_GITEE_API = 'https://gitee.com/api/v5/repos/hongmaple/skills/issues?state=all&per_page=100&sort=created&direction=desc';
  var GB_GITHUB_NEW = 'https://github.com/hongmaple0820/skills/issues/new';
  var GB_GITEE_NEW = 'https://gitee.com/hongmaple/skills/issues/new';

  function fetchJson(url, headers) {
    return new Promise(function (resolve, reject) {
      if (typeof fetch !== 'function') { reject(new Error('fetch unavailable')); return; }
      var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var timer = controller ? setTimeout(function () { controller.abort(); }, 7000) : null;
      fetch(url, { headers: headers || {}, signal: controller ? controller.signal : undefined })
        .then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        })
        .then(function (data) { if (timer) clearTimeout(timer); resolve(data); })
        .catch(function (err) { if (timer) clearTimeout(timer); reject(err); });
    });
  }

  function wrapGithub(issue) {
    if (!issue || typeof issue !== 'object') return null;
    return { title: issue.title, body: issue.body, created_at: issue.created_at, html_url: issue.html_url, user: issue.user, pull_request: issue.pull_request, source: 'github', label: 'GitHub', repo: 'hongmaple0820/skills' };
  }

  function loadGithubMessages() {
    return fetchJson(GB_GITHUB_API, { Accept: 'application/vnd.github+json' })
      .then(function (data) { return (Array.isArray(data) ? data : []).map(wrapGithub).filter(Boolean); })
      .catch(function (err) {
        return fetchJson(GB_GITHUB_SEARCH_API, { Accept: 'application/vnd.github+json' })
          .then(function (data) { return (data && Array.isArray(data.items) ? data.items : []).map(wrapGithub).filter(Boolean); })
          .catch(function () { throw err; });
      });
  }

  function loadGiteeMessages() {
    return fetchJson(GB_GITEE_API, { Accept: 'application/json' })
      .then(function (data) {
        return (Array.isArray(data) ? data : []).map(function (issue) {
          if (!issue || typeof issue !== 'object') return null;
          return {
            title: issue.title,
            body: issue.body,
            created_at: issue.created_at,
            html_url: issue.html_url || (issue.number ? 'https://gitee.com/hongmaple/skills/issues/' + issue.number : ''),
            user: { login: (issue.user && (issue.user.login || issue.user.name)) || '' },
            source: 'gitee',
            label: 'Gitee',
            repo: 'hongmaple/skills'
          };
        }).filter(Boolean);
      });
  }

  function renderGuestbook() {
    var list = document.getElementById('guestbookList');
    var count = document.getElementById('guestbookCount');
    var t = dict();
    if (!list) return;
    if (guestbookState.loading) {
      if (count) count.textContent = '';
      list.innerHTML = '<p class="gb-state mono">' + esc(t.gbLoading) + '</p>';
      return;
    }
    var failures = guestbookState.failures || [];
    if (!Array.isArray(guestbookState.items) || failures.length >= 2) {
      if (count) count.textContent = '';
      list.innerHTML = '<p class="gb-state mono">' + esc(t.gbError) + '</p>';
      return;
    }
    var entries = guestbookState.items.map(function (issue) {
      var raw = String(issue.body || '').replace(/<!--[\s\S]*?-->/g, '').trim();
      var lines = raw ? raw.split(/\r?\n/) : [];
      var author = '';
      while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
      if (lines.length && /^—\s+/.test(lines[lines.length - 1].trim())) author = lines.pop().trim().replace(/^—\s+/, '');
      var text = lines.join('\n').trim() || String(issue.title || '').slice(GB_PREFIX.length).trim();
      var login = (issue.user && issue.user.login) || 'guest';
      return { text: text, author: author || ('@' + login), date: issue.created_at || '', url: issue.html_url || '', source: issue.source, label: issue.label, repo: issue.repo };
    });
    if (count) count.textContent = entries.length + ' ' + t.gbCountLabel;
    var html = '';
    failures.forEach(function (id) {
      html += '<p class="gb-warn mono">' + esc(id === 'github' ? t.gbWarnGithub : t.gbWarnGitee) + '</p>';
    });
    if (!entries.length) html += '<p class="gb-state mono">' + esc(t.gbEmpty) + '</p>';
    html += entries.map(function (entry) {
      var date = '';
      try {
        var d = new Date(entry.date);
        if (!isNaN(d.getTime())) date = d.toLocaleDateString(lang === 'zh' ? 'zh-CN' : 'en-US', { year: 'numeric', month: 'short', day: 'numeric' });
      } catch { date = entry.date; }
      return '<article class="gb-item"><p class="gb-item-msg">' + esc(entry.text) + '</p>'
        + '<div class="gb-item-meta mono">'
        + '<span class="gb-source gb-source-' + esc(entry.source) + '" title="' + esc(entry.repo) + '">' + esc(entry.label) + '</span>'
        + '<span>' + esc(entry.author) + '</span>'
        + (date ? '<span>' + esc(date) + '</span>' : '')
        + (entry.url ? '<a href="' + esc(entry.url) + '" target="_blank" rel="noopener">' + esc(t.gbViewIssue) + '</a>' : '')
        + '</div></article>';
    }).join('');
    list.innerHTML = html;
  }

  function loadGuestbook() {
    if (guestbookState.loading) return;
    guestbookState.loading = true;
    renderGuestbook();
    Promise.all([
      loadGithubMessages().then(function (items) { return { id: 'github', ok: true, items: items }; }, function () { return { id: 'github', ok: false, items: [] }; }),
      loadGiteeMessages().then(function (items) { return { id: 'gitee', ok: true, items: items }; }, function () { return { id: 'gitee', ok: false, items: [] }; })
    ]).then(function (results) {
      var merged = [];
      var failures = [];
      results.forEach(function (res) {
        if (!res.ok) { failures.push(res.id); return; }
        res.items.forEach(function (issue) {
          if (issue && !issue.pull_request && typeof issue.title === 'string' && issue.title.trim().indexOf(GB_PREFIX) === 0) merged.push(issue);
        });
      });
      merged.sort(function (a, b) { return String(b.created_at || '').localeCompare(String(a.created_at || '')); });
      guestbookState.items = merged;
      guestbookState.failures = failures;
      guestbookState.loading = false;
      renderGuestbook();
    });
  }

  function syncGuestbookTarget(updateHint) {
    var form = document.getElementById('guestbookForm');
    if (!form) return;
    var pick = form.querySelector('input[name="gbTarget"]:checked');
    var target = pick && pick.value === 'gitee' ? 'gitee' : 'github';
    var t = dict();
    form.querySelectorAll('.gb-target-opt').forEach(function (lbl) {
      var inp = lbl.querySelector('input[name="gbTarget"]');
      lbl.classList.toggle('is-active', Boolean(inp && inp.checked));
    });
    var submit = document.getElementById('guestbookSubmit');
    if (submit) submit.textContent = target === 'gitee' ? t.gbSubmitGitee : t.gbSubmitGithub;
    if (updateHint) {
      var hint = document.getElementById('guestbookHint');
      if (hint) { hint.classList.remove('is-error'); hint.textContent = target === 'gitee' ? t.gbGiteeFormNote : t.gbFormNote; }
    }
  }

  /* ===================== 站内文档阅读器（#doc/<slug>） ===================== */
  function loadScriptOnce(url, checkReady) {
    return new Promise(function (resolve, reject) {
      if (checkReady()) { resolve(); return; }
      var s = document.createElement('script');
      s.src = url;
      s.async = true;
      s.onload = function () { if (checkReady()) resolve(); else reject(new Error('load failed')); };
      s.onerror = function () { s.remove(); reject(new Error('script error')); };
      document.head.appendChild(s);
    });
  }

  function renderDocNav(activeSlug) {
    var nav = document.getElementById('docNav');
    var t = dict();
    if (!nav) return;
    var groups = [
      { key: 'guides', label: t.docGroupGuides },
      { key: 'skills', label: t.docGroupSkills }
    ];
    var docs = (DOCS_MANIFEST && Array.isArray(DOCS_MANIFEST.docs)) ? DOCS_MANIFEST.docs : [];
    nav.innerHTML = groups.map(function (g) {
      var items = docs.filter(function (d) { return d.group === g.key; });
      if (!items.length) return '';
      return '<div class="doc-nav-group"><span class="doc-nav-label mono">' + esc(g.label) + '</span>'
        + items.map(function (d) {
          var active = d.slug === activeSlug;
          var label = lang === 'zh' ? d.title : (d.titleEn || d.title);
          return '<a class="doc-nav-link' + (active ? ' is-active' : '') + '" href="#doc/' + esc(d.slug) + '" data-open-doc="' + esc(d.slug) + '"' + (active ? ' aria-current="page"' : '') + '>' + esc(label) + '</a>';
        }).join('') + '</div>';
    }).join('');
  }

  function enhanceDocBody(body) {
    var t = dict();
    body.querySelectorAll('pre.doc-pre').forEach(function (pre) {
      if (pre.querySelector('.doc-copy')) return;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'doc-copy mono';
      btn.textContent = t.docCopy;
      btn.addEventListener('click', function () {
        var code = pre.querySelector('code');
        copyText(code ? code.textContent : pre.textContent).then(function (ok) {
          if (!ok) return;
          btn.textContent = t.docCopied;
          setTimeout(function () { btn.textContent = t.docCopy; }, 1400);
        });
      });
      pre.appendChild(btn);
    });
    body.querySelectorAll('img').forEach(function (img) {
      img.classList.add('doc-zoomable');
      img.addEventListener('click', function () { openLightbox(img, img.alt || ''); });
    });
  }

  function openDocBySlug(slug) {
    var viewer = document.getElementById('docViewer');
    var titleEl = document.getElementById('docTitle');
    var fileEl = document.getElementById('docFile');
    var body = document.getElementById('docBody');
    var source = document.getElementById('docSource');
    var t = dict();
    if (!viewer || !titleEl || !fileEl || !body) return;
    if (!openDocSlug) lastFocused = document.activeElement;
    openDocSlug = slug;
    viewer.classList.add('is-open');
    viewer.setAttribute('aria-hidden', 'false');
    document.body.classList.add('doc-open');
    titleEl.textContent = t.docLoading;
    fileEl.textContent = '';
    body.innerHTML = '<p class="doc-state mono">' + esc(t.docLoading) + '</p>';
    renderDocNav(slug);
    var closeBtn = document.getElementById('docViewerClose');
    if (closeBtn) closeBtn.focus({ preventScroll: true });

    loadScriptOnce('./pages/' + slug + '.js?v=' + encodeURIComponent(RELEASES.current || '1'), function () {
      return Boolean(window.MAPLE_SKILLS_PAGES && window.MAPLE_SKILLS_PAGES[slug]);
    }).then(function () {
      if (openDocSlug !== slug) return;
      var doc = window.MAPLE_SKILLS_PAGES[slug];
      titleEl.textContent = (lang === 'zh' ? doc.title : (doc.titleEn || doc.title)) || slug;
      fileEl.textContent = doc.file || '';
      if (source) source.href = 'https://github.com/hongmaple0820/skills/blob/main/' + (doc.file || '');
      body.innerHTML = doc.html || '';
      enhanceDocBody(body);
      body.scrollTop = 0;
    }).catch(function () {
      if (openDocSlug !== slug) return;
      titleEl.textContent = slug;
      body.innerHTML = '<p class="doc-state mono">' + esc(t.docMissing) + '</p>';
    });
  }

  function closeDocViewer() {
    if (!openDocSlug) return;
    var viewer = document.getElementById('docViewer');
    if (viewer) {
      viewer.classList.remove('is-open');
      viewer.setAttribute('aria-hidden', 'true');
    }
    document.body.classList.remove('doc-open');
    openDocSlug = '';
    if (/^#doc\//.test(location.hash || '')) {
      try { history.replaceState(null, '', location.pathname + location.search + (lastNonDocHash || '#learn')); }
      catch { location.hash = lastNonDocHash || '#learn'; }
    }
    if (lastFocused && typeof lastFocused.focus === 'function') {
      try { lastFocused.focus({ preventScroll: true }); } catch { /* ignore */ }
    }
  }

  /* ===================== QR 灯箱 & 第一方统计 / GitHub Star ===================== */
  function openLightbox(imgEl, captionText) {
    var lb = document.getElementById('qrLightbox');
    var lbImg = document.getElementById('qrLightboxImg');
    var lbCap = document.getElementById('qrLightboxCaption');
    if (!lb || !lbImg || !imgEl) return;
    lbImg.setAttribute('src', imgEl.getAttribute('src') || '');
    lbImg.setAttribute('alt', imgEl.getAttribute('alt') || '');
    if (lbCap) lbCap.textContent = captionText || imgEl.getAttribute('alt') || '';
    lb.classList.add('is-open');
    lb.setAttribute('aria-hidden', 'false');
  }

  function closeLightbox() {
    var lb = document.getElementById('qrLightbox');
    if (!lb) return;
    lb.classList.remove('is-open');
    lb.setAttribute('aria-hidden', 'true');
  }

  /* 双源分项：Vercount 负责浏览类读数（全站访问 / 独立访客），
     第一方 Worker 负责「在线人数 + 今日访客」（stats.hongmaple.top，site=skills 独立账本）。 */
  var VERC_PRIMARY = 'https://events.vercount.one/js';
  var VERC_FALLBACK = 'https://cn.vercount.one/js';
  function bindVercountStats() {
    var pulse = document.getElementById('sitePulse');
    if (!pulse) return;
    var counters = [
      document.getElementById('vercount_value_site_pv'),
      document.getElementById('vercount_value_site_uv')
    ];
    var loaded = false;
    var timer = null;
    function markLoaded() {
      if (loaded) return;
      loaded = true;
      if (timer) { clearTimeout(timer); timer = null; }
      pulse.setAttribute('data-vercount', 'ready');
      pulse.querySelectorAll('.pulse-vercount').forEach(function (el) {
        el.removeAttribute('data-i18n-title');
        el.removeAttribute('title');
      });
    }
    function markFailed() {
      if (loaded) return;
      pulse.setAttribute('data-vercount', 'offline');
      pulse.querySelectorAll('.pulse-vercount').forEach(function (el) {
        el.setAttribute('data-i18n-title', 'pulseUnavailable');
        el.setAttribute('title', dict().pulseUnavailable);
      });
    }
    pulse.setAttribute('data-vercount', 'loading');
    if (typeof MutationObserver !== 'undefined') {
      var obs = new MutationObserver(function () {
        for (var i = 0; i < counters.length; i += 1) {
          if (counters[i] && counters[i].textContent && counters[i].textContent !== '—') {
            markLoaded();
            obs.disconnect();
            break;
          }
        }
      });
      counters.forEach(function (n) { if (n) obs.observe(n, { childList: true, characterData: true, subtree: true }); });
    }
    function inject(src, next) {
      var s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onerror = function () { s.remove(); next(); };
      document.head.appendChild(s);
    }
    timer = setTimeout(function () { if (!loaded) markFailed(); }, 9000);
    inject(VERC_PRIMARY, function () {
      inject(VERC_FALLBACK, function () {
        if (timer) { clearTimeout(timer); timer = null; }
        markFailed();
      });
    });
  }

  /* 第一方多站点计数 Worker（stats.hongmaple.top，site=skills 独立账本）——本站取在线人数与今日访客。
     GET /api/stats 纯读不计数，POST /api/hit 登记在线并计数，POST /api/ping 只续在线（心跳）。
     四项防污染闸（本地只读 / prerendering / webdriver / 会话只 hit 一次）+ 60s 缓存；
     hit 失败退化纯 GET；都失败在线与今日显示「—」，绝不编数字。 */
  var TELEMETRY_API = 'https://stats.hongmaple.top';
  var TELEMETRY_SITE = 'skills';
  var TELEMETRY_CACHE_KEY = 'maple.skills.telemetry:v1';
  var TELEMETRY_HIT_KEY = 'maple.skills.telemetry:hit';
  var TELEMETRY_VID_KEY = 'maple.skills.vid';
  var TELEMETRY_CACHE_TTL = 60 * 1000;
  var telemetryPingTimer = null;
  function telemetryVisitorId() {
    try {
      var vid = localStorage.getItem(TELEMETRY_VID_KEY);
      if (!vid || !/^[A-Za-z0-9-]{8,64}$/.test(vid)) {
        vid = (typeof crypto !== 'undefined' && crypto.randomUUID)
          ? crypto.randomUUID()
          : 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
        localStorage.setItem(TELEMETRY_VID_KEY, vid);
      }
      return vid;
    } catch (e) { return ''; }
  }
  function telemetryLocalPreview() {
    if (!/^https?:$/.test(location.protocol)) return true;
    return /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])$/i.test(location.hostname);
  }
  function telemetryCanHit() {
    if (telemetryLocalPreview()) return false;
    if (document.prerendering) return false;
    if (navigator.webdriver) return false;
    return true;
  }
  function fetchTelemetry(mode) {
    var base = TELEMETRY_API + '/api/' + mode + '?site=' + encodeURIComponent(TELEMETRY_SITE);
    var opts = mode === 'stats'
      ? { method: 'GET' }
      : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ vid: telemetryVisitorId() }) };
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 12000) : 0;
    return fetch(base, Object.assign({}, opts, ctrl ? { signal: ctrl.signal } : {})).then(function (r) {
      if (timer) { clearTimeout(timer); timer = 0; }
      if (!r || !r.ok) return null;
      return r.json();
    }, function (e) {
      if (timer) { clearTimeout(timer); timer = 0; }
      throw e;
    }).then(function (j) {
      if (!j || j.ok !== true) return null;
      if (j.site !== TELEMETRY_SITE) return null;
      return j;
    }).catch(function () { return null; });
  }
  function paintTelemetry(v) {
    var pulse = document.getElementById('sitePulse');
    var el = document.getElementById('hud-telemetry-online');
    if (el) el.textContent = v.online;
    var todayEl = document.getElementById('hud-telemetry-today');
    if (todayEl) todayEl.textContent = v.today;
    if (!pulse) return;
    pulse.setAttribute('data-state', v.state);
    pulse.setAttribute('data-online', v.live ? 'live' : 'idle');
    pulse.querySelectorAll('.pulse-online, .pulse-today').forEach(function (stat) {
      if (v.state === 'offline') {
        stat.setAttribute('data-i18n-title', 'pulseOnlineUnavailable');
        stat.setAttribute('title', dict().pulseOnlineUnavailable);
      } else {
        stat.removeAttribute('data-i18n-title');
        stat.removeAttribute('title');
      }
    });
  }
  function scheduleTelemetryPing(j) {
    if (telemetryPingTimer) { clearInterval(telemetryPingTimer); telemetryPingTimer = null; }
    // 老版 Worker 不回 heartbeat 字段：字段缺失 = 静默不启用心跳（向后兼容）
    var hb = j && typeof j.heartbeat === 'number' && isFinite(j.heartbeat) ? j.heartbeat : 0;
    if (hb < 15) return;
    telemetryPingTimer = setInterval(function () {
      if (document.visibilityState === 'hidden') return;
      if (!telemetryCanHit()) return;
      fetchTelemetry('ping');
    }, Math.max(15, hb) * 1000);
  }
  function bindSitePulse() {
    var pulse = document.getElementById('sitePulse');
    if (!pulse) return;
    var num = function (n) { return typeof n === 'number' && isFinite(n) && n >= 0 ? String(n) : '—'; };
    function paintStats(j, state) {
      var online = j && typeof j.online === 'number' && isFinite(j.online) && j.online >= 0 ? j.online : null;
      var today = j && typeof j.todayUv === 'number' && isFinite(j.todayUv) && j.todayUv >= 0 ? j.todayUv : null;
      paintTelemetry({
        online: online == null ? '—' : (j && j.onlineCapped === true ? '1000+' : String(online)),
        today: today == null || state !== 'ready' ? '—' : num(today),
        live: online != null && online > 0,
        state: state
      });
    }
    paintStats(null, 'loading');
    try {
      var cached = JSON.parse(sessionStorage.getItem(TELEMETRY_CACHE_KEY) || 'null');
      if (cached && Date.now() - cached.at < TELEMETRY_CACHE_TTL && cached.data) {
        paintStats(cached.data, 'ready');
        scheduleTelemetryPing(cached.data);
        return;
      }
    } catch (e) { /* sessionStorage 不可用时忽略 */ }
    var hit = telemetryCanHit();
    if (hit) {
      try { if (sessionStorage.getItem(TELEMETRY_HIT_KEY)) hit = false; } catch (e) { /* ignore */ }
    }
    fetchTelemetry(hit ? 'hit' : 'stats').then(function (j) {
      if (hit && j) { try { sessionStorage.setItem(TELEMETRY_HIT_KEY, '1'); } catch (e) { /* ignore */ } }
      if (!j && hit) return fetchTelemetry('stats');
      return j;
    }).then(function (j) {
      if (!j) { paintStats(null, 'offline'); return; }
      paintStats(j, 'ready');
      scheduleTelemetryPing(j);
      try { sessionStorage.setItem(TELEMETRY_CACHE_KEY, JSON.stringify({ at: Date.now(), data: j })); } catch (e) { /* ignore */ }
    });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState !== 'visible' || !telemetryPingTimer) return;
      if (!telemetryCanHit()) return;
      fetchTelemetry('ping');
    });
  }

  /* GitHub Star：主用 shields.io 服务端缓存 JSON（不占访客 IP 的 GitHub 匿名配额），失败回落公开 API，两端都不可达保留中性占位。 */
  var STAR_REPO = 'hongmaple0820/skills';
  var STAR_CACHE_KEY = 'maple_skills_github_stars';
  function parseStarCount(raw) {
    if (typeof raw === 'number') return isFinite(raw) && raw >= 0 ? raw : null;
    if (typeof raw !== 'string') return null;
    var s = raw.trim().replace(/,/g, '');
    if (/^\d+$/.test(s)) return Number(s);
    var k = /^(\d+(?:\.\d+)?)\s*k$/i.exec(s);
    if (k) return Math.round(Number(k[1]) * 1000);
    return null;
  }
  function bindStarCount() {
    var card = document.getElementById('starPulse');
    var el = document.getElementById('ghStars');
    if (!card || !el) return;
    function setValue(value, ok) {
      el.textContent = typeof value === 'number' && isFinite(value) && value >= 0 ? String(value) : '—';
      card.classList.toggle('is-unavailable', !ok);
      if (ok) {
        card.removeAttribute('title');
      } else {
        card.setAttribute('title', dict().starUnavailable);
      }
    }
    try {
      var cached = JSON.parse(sessionStorage.getItem(STAR_CACHE_KEY) || 'null');
      if (cached && typeof cached.value === 'number' && Date.now() - cached.at < 30 * 60 * 1000) {
        setValue(cached.value, true);
        return;
      }
    } catch (e) { /* file:// 或隐私模式下忽略 */ }
    if (typeof fetch !== 'function') { setValue(null, false); return; }
    var sources = [
      {
        url: 'https://img.shields.io/github/stars/' + STAR_REPO + '.json',
        pick: function (data) { return parseStarCount(data && (data.value != null ? data.value : data.message)); }
      },
      {
        url: 'https://api.github.com/repos/' + STAR_REPO,
        headers: { 'Accept': 'application/vnd.github+json' },
        pick: function (data) { return parseStarCount(data && data.stargazers_count); }
      }
    ];
    function trySource(i) {
      if (i >= sources.length) { setValue(null, false); return; }
      var src = sources[i];
      fetch(src.url, { headers: src.headers, cache: 'no-store' }).then(function (response) {
        if (!response.ok) throw new Error('HTTP ' + response.status);
        return response.json();
      }).then(function (data) {
        var value = src.pick(data);
        if (value == null) throw new Error('invalid star count');
        setValue(value, true);
        try { sessionStorage.setItem(STAR_CACHE_KEY, JSON.stringify({ value: value, at: Date.now() })); } catch (e) { /* ignore */ }
      }).catch(function () { trySource(i + 1); });
    }
    trySource(0);
  }

  function renderAll() {
    applyStaticI18n();
    renderInstall();
    renderCatalog();
    renderRoadmap();
    renderChangelog();
    renderFaq();
    syncGuestbookTarget(true);
    renderGuestbook();
    if (openDocSlug) renderDocNav(openDocSlug);
  }

  document.addEventListener('DOMContentLoaded', function () {
    renderAll();
    loadMilestones();
    loadGuestbook();
    bindVercountStats();
    bindSitePulse();
    bindStarCount();

    var slugInit = /^#doc\/([a-z0-9-]+)$/i.exec(location.hash || '');
    if (slugInit) openDocBySlug(slugInit[1].toLowerCase());

    document.getElementById('langToggle')?.addEventListener('click', function () {
      lang = lang === 'zh' ? 'en' : 'zh';
      localStorage.setItem('maple_skills_lang', lang);
      renderAll();
      loadMilestones();
    });

    document.getElementById('themeToggle')?.addEventListener('click', function () {
      theme = theme === 'dark' ? 'light' : 'dark';
      localStorage.setItem('maple_skills_theme', theme);
      applyTheme();
    });

    document.querySelectorAll('.install-tabs .tab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeInstallTab = btn.getAttribute('data-tab') || 'npx';
        renderInstall();
      });
    });

    var copyBtn = document.getElementById('copyInstall');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        copyText(INSTALL_SNIPPETS[activeInstallTab] || INSTALL_SNIPPETS.npx).then(function (ok) {
          if (!ok) return;
          copyBtn.textContent = dict().copiedBtn;
          setTimeout(function () { copyBtn.textContent = dict().copyBtn; }, 1400);
        });
      });
    }

    document.getElementById('catalogFilters')?.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-cat-filter]');
      if (!btn) return;
      skillCategory = btn.getAttribute('data-cat-filter') || 'all';
      renderCatalog();
    });

    document.getElementById('skillSearch')?.addEventListener('input', function (e) {
      skillQuery = e.target.value || '';
      renderCatalog();
    });

    document.querySelectorAll('[data-rm-filter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        roadmapFilter = btn.getAttribute('data-rm-filter') || 'all';
        document.querySelectorAll('[data-rm-filter]').forEach(function (b) {
          var on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        renderRoadmap();
      });
    });

    document.getElementById('milestoneRefresh')?.addEventListener('click', loadMilestones);
    document.getElementById('guestbookRefresh')?.addEventListener('click', loadGuestbook);

    var gbForm = document.getElementById('guestbookForm');
    if (gbForm) {
      gbForm.querySelectorAll('input[name="gbTarget"]').forEach(function (r) {
        r.addEventListener('change', function () { syncGuestbookTarget(true); });
      });
      gbForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var t = dict();
        var nameEl = document.getElementById('gbName');
        var msgEl = document.getElementById('gbMessage');
        var hint = document.getElementById('guestbookHint');
        var message = String((msgEl && msgEl.value) || '').trim();
        var name = String((nameEl && nameEl.value) || '').trim();
        if (!message) {
          if (hint) { hint.textContent = t.gbRequired; hint.classList.add('is-error'); }
          if (msgEl) { msgEl.setAttribute('aria-invalid', 'true'); msgEl.focus(); }
          return;
        }
        if (msgEl) msgEl.removeAttribute('aria-invalid');
        if (hint) hint.classList.remove('is-error');
        var pick = gbForm.querySelector('input[name="gbTarget"]:checked');
        var target = pick && pick.value === 'gitee' ? 'gitee' : 'github';
        var author = name || (lang === 'zh' ? '匿名访客' : 'Anonymous');
        var title = GB_PREFIX + ' ' + message.replace(/\s+/g, ' ').slice(0, 60);
        var body = message + '\n\n— ' + author + '\n\n<!-- maple-skills-guestbook -->';
        var url = (target === 'gitee' ? GB_GITEE_NEW : GB_GITHUB_NEW) + '?title=' + encodeURIComponent(title) + '&body=' + encodeURIComponent(body);
        if (target === 'gitee') {
          var copying = copyText(message + '\n\n— ' + author);
          window.open(url, '_blank', 'noopener');
          copying.then(function (ok) {
            if (hint) { hint.textContent = ok ? t.gbGiteeOpened : t.gbCopyFailed; hint.classList.remove('is-error'); }
          });
          return;
        }
        window.open(url, '_blank', 'noopener');
        if (hint) { hint.textContent = t.gbOpened; hint.classList.remove('is-error'); }
      });
    }

    document.addEventListener('click', function (e) {
      var trigger = e.target.closest('[data-open-doc]');
      if (!trigger) return;
      var slug = trigger.getAttribute('data-open-doc');
      if (!slug) return;
      e.preventDefault();
      if (!/^#doc\//.test(location.hash || '')) lastNonDocHash = location.hash || '#learn';
      try { history.pushState(null, '', '#doc/' + slug); } catch { location.hash = '#doc/' + slug; }
      openDocBySlug(slug);
    });

    window.addEventListener('hashchange', function () {
      var m = /^#doc\/([a-z0-9-]+)$/i.exec(location.hash || '');
      if (m) openDocBySlug(m[1].toLowerCase());
      else {
        if (location.hash) lastNonDocHash = location.hash;
        if (openDocSlug) closeDocViewer();
      }
    });

    document.getElementById('docViewerClose')?.addEventListener('click', closeDocViewer);
    document.getElementById('docViewer')?.addEventListener('click', function (e) {
      if (e.target === e.currentTarget) closeDocViewer();
    });

    document.querySelectorAll('.qr-box').forEach(function (box) {
      var img = box.querySelector('img');
      if (img) {
        img.addEventListener('error', function () {
          var fb = img.getAttribute('data-fallback-src');
          if (fb && img.getAttribute('src') !== fb) img.setAttribute('src', fb);
        });
      }
      box.addEventListener('click', function () { openLightbox(img, box.getAttribute('data-qr-label') || ''); });
      box.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openLightbox(img, box.getAttribute('data-qr-label') || '');
        }
      });
    });

    document.getElementById('qrLightboxClose')?.addEventListener('click', closeLightbox);
    document.getElementById('qrLightbox')?.addEventListener('click', function (e) {
      if (e.target === e.currentTarget) closeLightbox();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      var lb = document.getElementById('qrLightbox');
      if (lb && lb.classList.contains('is-open')) { closeLightbox(); return; }
      closeDocViewer();
    });

    var topBtn = document.getElementById('jumpTop');
    var botBtn = document.getElementById('jumpBottom');
    function scrollTarget(y) {
      var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });
    }
    if (topBtn && botBtn) {
      var raf = false;
      function syncEdges() {
        var docH = document.documentElement.scrollHeight - window.innerHeight;
        topBtn.classList.toggle('is-at-edge', window.scrollY < 40);
        botBtn.classList.toggle('is-at-edge', docH > 0 && window.scrollY >= docH - 40);
      }
      syncEdges();
      window.addEventListener('scroll', function () {
        if (raf) return;
        raf = true;
        window.requestAnimationFrame(function () { syncEdges(); raf = false; });
      }, { passive: true });
      topBtn.addEventListener('click', function () { scrollTarget(0); });
      botBtn.addEventListener('click', function () { scrollTarget(document.documentElement.scrollHeight); });
    }
  });
})();
