/*
 * Maple Skills 官网版本、路线图与更新日志单一数据源（SSOT）
 * 与 plugin.json、ROADMAP.md、CHANGELOG.md 保持一致。
 */
window.MAPLE_SKILLS_RELEASES = {
  product: 'Maple Skills',
  current: '1.4.0',
  lastUpdated: '2026-12-31',
  roadmap: {
    now: [
      {
        id: 'bilingual-portal-ci-first',
        status: 'active',
        zh: {
          title: '全双语零构建官网与 CI-First 发版闭环',
          desc: '上线工程手册风官网（site/index.html），完成 packages/ 与 apps/ 物理隔离，并固化 GitHub Pages 与 Cloudflare 双托管自动部署校验。',
        },
        en: {
          title: 'Zero-Build Bilingual Portal & CI-First Release',
          desc: 'Launch the engineering-manual website (site/index.html), isolate packages/ & apps/ in a clean Monorepo, and standardize GitHub Pages + Cloudflare deploys.',
        },
      },
      {
        id: 'multi-root-skill-hygiene',
        status: 'active',
        zh: {
          title: '跨平台全局技能目录防反弹治理',
          desc: '完善 curate-global-skills.mjs --preset all 与客户端同步冲突隔离，守护宿主的上下文预算。',
        },
        en: {
          title: 'Idempotent Multi-Root Skill Hygiene',
          desc: 'Harden curate-global-skills.mjs --preset all and re-sync duplicate isolation to protect host context budgets.',
        },
      },
    ],
    next: [
      {
        id: 'semantic-skill-evals',
        status: 'planned',
        zh: {
          title: 'Skill 双层 Eval 语义评测增强',
          desc: '在零依赖词法基准外接入可选 CLI/API 语义评测变体（A/B 对比 overallScore 回归），联动 scale prompt eval。',
        },
        en: {
          title: 'Semantic Model-in-the-Loop Skill Evals',
          desc: 'Add optional CLI/API semantic eval variants alongside zero-dep lexical regression, integrated with scale prompt eval.',
        },
      },
      {
        id: 'promo-offline-meta-check',
        status: 'released',
        zh: {
          title: '2K 宣传片纯静态配置检查模式',
          desc: '为无 ffmpeg 环境补全配置文件/脚本静态断言样本，消除 promo-video-2k 跳过告警。',
        },
        en: {
          title: 'Offline Metadata Check for promo-video-2k',
          desc: 'Add static config and script assertion fixtures for environments without ffmpeg, eliminating skip warnings.',
        },
      },
    ],
    later: [
      {
        id: 'multi-host-lock-installer',
        status: 'planned',
        zh: {
          title: '多宿主一键在线安装器与遥测面板',
          desc: '结合 .scale/skills.lock.json 与 GitHub Releases 资产校验，提供跨端零配置拉取与版本锁定。',
        },
        en: {
          title: 'Multi-Host Installer & Skill Telemetry',
          desc: 'Pair .scale/skills.lock.json with GitHub Releases SHA-256 verification for deterministic cross-host installs.',
        },
      },
    ],
  },
  changelog: [
    {
      version: '1.4.0',
      date: '2026-12-31',
      zh: {
        tag: '当前版本',
        added: [
          '新增符合 openai/plugins 规范的 Codex 原生 Marketplace（.agents/plugins/marketplace.json）与 .codex-plugin/plugin.json，纳入 skills-health.mjs、release.mjs 与 codex-plugin.test.mjs 校验。',
          '新增 24 宿主声明式注册表与能力感知 Tier 0/1/2 零拷贝物化器（agent-matrix.mjs）：Codex/OpenCode/Amp/Goose/Zed 直读 Canonical Store，18 宿主走 Junction/Symlink，Windows Claude Code 走真实目录 + 同卷硬链接树（0 增量字节并规避 #68318）。',
          '新增 maple-skills relink 幂等自愈命令与 .maple-skills.lock.json 归属锁，卸载严格保留用户自定义技能（新增 phase1-materializer.test.mjs）。',
        ],
        changed: [
          '全链路 CLI 默认切换为 --target detected --mode auto，升级 doctor --json 输出 24 宿主矩阵并同步 CI / Release 打包流水线；@hongmaple0820/maple-skills 升至 1.4.0。',
        ],
      },
      en: {
        tag: 'Current',
        added: [
          'Added native openai/plugins Codex Marketplace (.agents/plugins/marketplace.json) and .codex-plugin/plugin.json with skills-health.mjs, release.mjs, and codex-plugin.test.mjs verification.',
          'Added 24-agent declarative registry and Tier 0/1/2 capability-aware zero-copy materializer (agent-matrix.mjs): Tier 0 native ~/.agents/skills readers, Tier 1 Junction/Symlink projections, and Tier 2 Windows real-dir + same-volume hardlink trees for Claude Code (0 extra bytes, avoiding #68318).',
          'Added maple-skills relink idempotent self-healing command and .maple-skills.lock.json ownership lock so uninstall preserves custom user skills (covered by phase1-materializer.test.mjs).',
        ],
        changed: [
          'Switched CLI defaults to --target detected --mode auto, exposed the 24-host matrix in doctor --json, updated CI/release workflows, and bumped @hongmaple0820/maple-skills to 1.4.0.',
        ],
      },
    },
    {
      version: '1.3.0',
      date: '2026-12-25',
      zh: {
        tag: '稳定版',
        added: [
          'fe-design-discipline 新增沉浸式 3D 单页体验规范（开机/骨架/首帧、DPR 与上下文丢失兜底、音乐入口去重与主题全可见、纯净模式自由视角、小游戏全屏、3D 旅游沙盘），审计脚本扩至 11 项并新增 immersive-3d-runtime-contract。',
          'promo-video-2k 新增无 GPU 的真实截图 + 确定性 HTML 时间轴竖横双版路线，QA 脚本新增 --timeline 离线静态检查并补齐行为 Eval，完成路线图离线检查项。',
          'ops-telemetry-and-hygiene 新增零后端单文件页 Abacus 真实计数规范与提示词模板，覆盖 PV/UV/今日/在线桶、环境隔离与诚实降级。',
        ],
        changed: [
          'fe-design-discipline 升至 v2.5.0、promo-video-2k 升至 v1.2.0、ops-telemetry-and-hygiene 升至 v1.3.0；@hongmaple0820/maple-skills 升至 1.3.0。',
        ],
      },
      en: {
        tag: 'Stable',
        added: [
          'fe-design-discipline adds immersive 3D single-page guidance (splash/skeleton/first-frame hand-off, DPR cap and context-loss recovery, single music entry with visible theme rail, pure-view free camera, fullscreen mini-games, 3D travel sandbox); the audit script grows to 11 checks with immersive-3d-runtime-contract.',
          'promo-video-2k adds a GPU-free route using real UI screenshots and a deterministic HTML timeline stage for vertical/landscape cuts; promo QA gains a --timeline offline static check and a real behavior eval, completing the roadmap offline-check item.',
          'ops-telemetry-and-hygiene adds zero-backend Abacus counters for single-file pages (PV/UV/today/30s online buckets, env isolation, honest degradation) plus a ready-to-send prompt template.',
        ],
        changed: [
          'Bumped fe-design-discipline to v2.5.0, promo-video-2k to v1.2.0 and ops-telemetry-and-hygiene to v1.3.0; @hongmaple0820/maple-skills to 1.3.0.',
        ],
      },
    },
    {
      version: '1.2.10',
      date: '2026-12-24',
      zh: {
        tag: '稳定版',
        changed: [
          '新增 R13 伙伴推荐轮播、公告条与作者官网首位规范：赞助推荐可进说明文档与公告轮播页并须显式披露；官网顶部层序互换——伙伴轮播置顶固定（sticky + top:var(--header-h) + 实色底），公告条不置顶随页面滚走；轮播第一帧固定作者官网（新窗口、sponsored:false、无联盟参数），赞助商按固定顺序排其后；锚点滚动改 stickyTopOffset() 动态避让；轮播节奏定稿 4.5 秒一帧（命名常量 RAIL_INTERVAL_MS，实测反馈 6.5 秒太慢），悬停 / 聚焦 / 切后台暂停；prefers-reduced-motion 下加 is-instant 只关过渡仍照常 4.5 秒切帧（不再整条停住）；资源带 ?v= 缓存戳（首选兜底）且 _headers 用「! Cache-Control」摘掉 Pages 默认 4 小时缓存后设 max-age=0 协商缓存；伙伴位合作须收费或利润分成、价格不公开不私自定价、只能联系作者本人（文案禁写不收排版费 / 不卖广告位）。',
          'release-surface-audit.mjs 新增 r13-partner-rail 条件检查（检出轮播时校验 sticky、实色底、公告条非 sticky、首帧作者官网、数据源作者条目），--negative-test 扩至 9 类脏样本；升级提示词模板升至 v2.15；open-source-release-surface 升至 v1.5.5。',
        ],
      },
      en: {
        tag: 'Current',
        changed: [
          'Added R13 partner rail, announcement bar and author-site-first rules: sponsor recommendations may appear in docs and announcement rails with explicit disclosure; the sticky layer order is swapped so the partner rail is fixed to the header while the notice bar scrolls away; the first rail slide is always the author site (new tab, sponsored:false, no affiliate params) followed by sponsors in fixed order; anchor scrolling uses dynamic stickyTopOffset(); rail rotation settles at 4.5s per frame (named constant RAIL_INTERVAL_MS) with hover/focus/tab-hidden pause; prefers-reduced-motion only disables transitions via is-instant while still advancing every 4.5s; assets carry ?v= cache stamps and _headers uses max-age=0 revalidation; partner placements are paid (fee or revenue share), pricing is not published and cannot be self-set — contact the author directly (free-placement wording is banned).',
          'release-surface-audit.mjs adds the conditional r13-partner-rail check (sticky rule, solid background, non-sticky notice bar, author-site first slide, author data entry) with negative self-test expanded to 9 dirty samples; upgrade prompt template advances to v2.15 and open-source-release-surface to v1.5.5.',
        ],
      },
    },
    {
      version: '1.2.9',
      date: '2026-12-24',
      zh: {
        tag: '稳定版',
        changed: [
          '官网概览区统计卡片调整：双源分项下移除「本页浏览」，Vercount 只展示「全站访问 / 独立访客」；「今日」访客与在线格采用独立匿名计数快照，并与 Vercount 各自独立降级。',
          'R10 统计契约与站点契约测试适配：本页浏览改为可选删减、Worker 今日格允许渲染；ops-telemetry-and-hygiene 升至 v1.2.2、open-source-release-surface 升至 v1.5.4（模板 v2.14）。',
        ],
      },
      en: {
        tag: 'Stable',
        changed: [
          'Overview telemetry card updated: per-page views are removed; Vercount now renders Site Visits / Visitors only, while Today visitors and Online presence use an independent anonymous live snapshot and degrade separately from Vercount.',
          'R10 telemetry contract and site contract test updated for optional per-page views and the Worker today cell; bumped ops-telemetry-and-hygiene to v1.2.2 and open-source-release-surface to v1.5.4 (prompt template v2.14).',
        ],
      },
    },
    {
      version: '1.2.8',
      date: '2026-12-24',
      zh: {
        tag: '稳定版',
        changed: [
          'ops-telemetry-and-hygiene 规范落参「双源分项」：已有 Vercount 的项目保留浏览指标，将在线格交由独立匿名在线计数服务承接；两套状态独立降级、分开置灰，互不混写读数。',
          'open-source-release-surface 升级提示词模板升至 v2.13（R10 增补双源分项混合形态与方案表），参考文档同步；adopt-stats-worker 提示词支持纯第一方 / 双源分项两种计数形态。',
          'ops-telemetry-and-hygiene 升至 v1.2.1、open-source-release-surface 升至 v1.5.3。',
        ],
      },
      en: {
        tag: 'Stable',
        changed: [
          'ops-telemetry-and-hygiene codifies the dual-source split: sites already on Vercount keep the view metrics and route only the online cell to an independent live presence service, with separate states, dimming, bilingual tooltips and zero cross-writing.',
          'open-source-release-surface upgrade prompt advances to v2.13 (R10 hybrid shape plus comparison table row) with matching reference docs; the adopt-stats-worker prompt now supports pure-first-party and dual-source modes.',
          'Bumped ops-telemetry-and-hygiene to v1.2.1 and open-source-release-surface to v1.5.3.',
        ],
      },
    },
    {
      version: '1.2.7',
      date: '2026-12-24',
      zh: {
        tag: '稳定版',
        changed: [
          '官网概览区统计卡片改为双源分项：浏览与访客继续由 Vercount 提供（自动降级），在线人数由独立匿名实时计数服务提供；两套来源状态独立，各自不可达时只置灰自己的读数并给出提示。',
          'release-surface-audit 的 R10 统计契约支持混合形态（Vercount 浏览 + Worker 在线），site-contract 断言两套来源同时存在且 Worker 只绘制在线格。',
          'open-source-release-surface 升至 v1.5.2。',
        ],
      },
      en: {
        tag: 'Stable',
        changed: [
          'Overview telemetry card now splits metrics by source: site visits and visitors stay on Vercount with automatic fallback, while Online presence comes from an independent anonymous live counter. Each source degrades independently, dimming and hinting only its own cells.',
          'release-surface-audit R10 telemetry contract supports the hybrid shape (Vercount views + Worker online); site-contract asserts both sources coexist and only the online cell is painted by the Worker.',
          'Bumped open-source-release-surface to v1.5.2.',
        ],
      },
    },
    {
      version: '1.2.6',
      date: '2026-12-23',
      zh: {
        tag: '稳定版',
        added: [
          '官网概览区接入匿名实时统计面板：四格读数 PV / UV / 在线 / 今日，在线灯为 0 时置灰停动画、封顶显示 1000+；内置会话去重、定时心跳保活、四道防污染闸与优雅降级（服务不可达四格保持中性占位 —）。',
          'release-surface-audit 的 R10 统计契约同时支持自建四格实时统计面板与传统 Vercount 两套实现，并在 skill 参考文档写明契约与门禁口径。',
        ],
        changed: [
          'open-source-release-surface 升至 v1.5.1（site-and-docs.md 同步自建实时计数与审计双契约）。',
        ],
      },
      en: {
        tag: 'Stable',
        added: [
          'Portal overview card now supports four live anonymous telemetry cells (PV / UV / Online / Today): the online dot stays gray without animation at 0 and capped counts render as 1000+, with session dedupe, presence heartbeat, four anti-pollution guardrails, and graceful degradation to — when unreachable.',
          'release-surface-audit R10 telemetry contract accepts both four-cell live telemetry and legacy Vercount, with the contract and gate scope documented in the skill reference.',
        ],
        changed: [
          'Bumped open-source-release-surface to v1.5.1 (site-and-docs.md synced with dual-contract telemetry audit).',
        ],
      },
    },
    {
      version: '1.2.5',
      date: '2026-12-23',
      zh: {
        tag: '稳定版',
        added: [
          'fe-design-discipline 新增「双语内容驱动折叠与 i18n 溢出防线（英文长文案）」：固定 px 断点反例、按内容实测折叠（nav.scrollWidth > nav.clientWidth，resize / fonts.ready / 语言切换后重测）、flex 收缩与断行防线、双语浏览器门禁矩阵（en/zh × 1440/1120/900/620/390 + 动态切换）。',
          '反模式清单新增 3 条（双语导航只靠固定 px 断点折叠 / i18n 子项无收缩断行路径 / 只测中文或只测桌面）与 Playwright 验收第 9 条「双语 i18n 布局实测」。',
          '随包审计脚本扩充至 10 项：新增 i18n-overflow-defense（多语言切换时校验 CSS 收缩/断行防线，折叠导航要求内容驱动实测），坏样本与 --negative-test 同步扩至 10/10，触发 Eval 补中英 i18n 溢出样本。',
        ],
        changed: [
          'fe-design-discipline 升至 v2.4.0（description / 铁律第 2 条 / 参考表 / 十项检查同步）。',
        ],
      },
      en: {
        tag: 'Stable',
        added: [
          'fe-design-discipline adds bilingual content-driven nav collapse and long-copy overflow defense: fixed-px breakpoint counterexample, content-measured collapse (nav.scrollWidth > nav.clientWidth, re-measured on resize / fonts.ready / language switch), flex shrink and wrapping defenses, and a bilingual browser gate matrix (en/zh x 1440/1120/900/620/390 plus dynamic switch).',
          'Anti-patterns adds 3 entries (fixed-px nav collapse only / no shrink-wrap path for i18n flex items / testing only zh or desktop) and Playwright QA step 9 for bilingual i18n layout.',
          'Bundled audit script grows to 10 checks: new i18n-overflow-defense (CSS shrink/wrap defense when language switching exists, content-driven nav measurement when a nav toggle exists); bad fixtures and --negative-test expand to 10/10, trigger evals add zh/en i18n overflow samples.',
        ],
        changed: [
          'Bumped fe-design-discipline to v2.4.0 (description, iron rule 2, reference table and 10-check section synced).',
        ],
      },
    },
    {
      version: '1.2.4',
      date: '2026-12-23',
      zh: {
        tag: '稳定版',
        added: [
          'ops-telemetry-and-hygiene 新增多站点匿名计数架构落地蓝图（references/self-hosted-stats-worker.md）：支持多项目隔离分账、读写分离、短 TTL 在线人数缓存、限流与匿名哈希、多站点 CORS、四格 HUD、验收清单与 12 条踩坑。',
          '新增 templates/adopt-stats-worker-prompt.md：可直接交给其他 Agent 的提示词模板（复用共享 Worker / 从零自建 / 只审计三种变体）。',
        ],
        changed: [
          'ops-telemetry-and-hygiene 升至 v1.2.0（description 补多站点实时计数与 PV/UV/在线触发词，铁律第 1 条与参考表同步，evals 补触发样本）。',
        ],
      },
      en: {
        tag: 'Stable',
        added: [
          'ops-telemetry-and-hygiene adds a multi-site anonymous telemetry architecture blueprint (references/self-hosted-stats-worker.md): isolated site ledgers, read/write split, cached short-TTL online presence, rate limiting, anonymous hashing, multi-site CORS, four-cell HUD, acceptance checklist and 12 pitfalls.',
          'Adds templates/adopt-stats-worker-prompt.md: copy-paste prompts for other agents (reuse a shared Worker / build from scratch / audit an existing setup).',
        ],
        changed: [
          'Bumped ops-telemetry-and-hygiene to v1.2.0 (description, iron rule 1, reference table and trigger evals updated).',
        ],
      },
    },
    {
      version: '1.2.3',
      date: '2026-12-23',
      zh: {
        tag: '稳定版',
        added: [
          'ops-telemetry-and-hygiene 新增「前台读数纪律（HUD / 概览区）」与「当前在线」选型：in-flow 仪表组、自愈状态机（不清零 / 迟到翻回 ok / 切语言重算脚注）、host-keyed 防串桶、第三方 presence 落地配方。',
          'fe-design-discipline 新增标准正例 C 两层披露导航、统计 / 在线面板四态实测与 --wait-for-timeout 假阳性排查；open-source-release-surface 同步部署期内容哈希戳记与统计四条纪律。',
        ],
        changed: [
          'fe-design-discipline 升至 v2.3.0，open-source-release-surface 升至 v1.5.0（upgrade-prompt.md 升 v2.12），ops-telemetry-and-hygiene 升至 v1.1.0。',
        ],
      },
      en: {
        tag: 'Stable',
        added: [
          'ops-telemetry-and-hygiene adds HUD reading discipline (in-flow meter group, self-healing state machine, host-keyed bucket guard) and the online-presence route comparison with a third-party presence recipe.',
          'fe-design-discipline adds two-layer disclosure navigation (standard case C), the four-state stats panel QA step, and --wait-for-timeout false-positive triage; open-source-release-surface syncs deploy-time content-hash stamping and four analytics rules.',
        ],
        changed: [
          'Bumped fe-design-discipline to v2.3.0, open-source-release-surface to v1.5.0 (upgrade prompt v2.12), and ops-telemetry-and-hygiene to v1.1.0.',
        ],
      },
    },
    {
      version: '1.2.2',
      date: '2026-12-22',
      zh: {
        tag: '稳定版',
        added: [
          'fe-design-discipline 新增启动态三段式（Splash → 骨架屏 → 真实内容）规范与第 9 项审计（boot-splash-contract）。',
          'open-source-release-surface 新增安装 / 更新 / 卸载与多平台发版参考文档。',
        ],
        changed: [
          'fe-design-discipline 升至 v2.2.0（审计脚本 8→9 项，触发 Eval 7/7）。',
        ],
      },
      en: {
        tag: 'Stable',
        added: [
          'fe-design-discipline adds the three-stage boot flow (splash -> skeleton -> content) plus a 9th audit rule (boot-splash-contract).',
          'open-source-release-surface adds the install / update / uninstall and multi-platform release reference.',
        ],
        changed: [
          'Bumped fe-design-discipline to v2.2.0 (audit rules 8 -> 9, trigger eval 7/7).',
        ],
      },
    },
    {
      version: '1.2.1',
      date: '2026-12-19',
      zh: {
        tag: '稳定版',
        added: [
          'CLI 升级为 R7 满血交互式全生命周期：无参数 TTY 进入品牌菜单，新增 update 与 uninstall 安全子命令（预览清单、默认保留自定义技能、--purge-data 无 --yes 阻断），补充 scripts/cli-ux.test.mjs 单测并接入 CI。',
          'release-surface-audit.mjs 新增 r11-subpackage-hygiene，扫描 packages/*/dist 拦截硬编码本机路径泄漏。',
        ],
        changed: [
          'maple-dev-playbook 升至 v2.3.0（沉淀 Windows git ETIMEDOUT 单次 spawn 规避模式与 SemVer Tag 不可变纪律）。',
          'open-source-release-surface 升至 v1.3.0（沉淀子包 portable 离线兜底、R7 CLI 全生命周期与 30 秒宿主速查表规范）。',
        ],
      },
      en: {
        tag: 'Stable',
        added: [
          'Upgraded @hongmaple0820/maple-skills CLI to full R7 interactive lifecycle: zero-arg TTY menu, new update and uninstall commands with dry-run previews and --purge-data safety guards, plus cli-ux.test.mjs wired into CI.',
          'Added r11-subpackage-hygiene check to release-surface-audit.mjs scanning packages/*/dist for leaked local machine paths.',
        ],
        changed: [
          'Bumped maple-dev-playbook to v2.3.0 (distilled Windows git ETIMEDOUT single-spawn fix and SemVer tag immutability rule).',
          'Bumped open-source-release-surface to v1.3.0 (distilled portable offline subpackage bundles, R7 CLI lifecycle, and 30s host selector table).',
        ],
      },
    },
    {
      version: '1.2.0',
      date: '2026-12-18',
      zh: {
        tag: '稳定版',
        added: [
          '采用 Monorepo 三区隔离（packages/agent-skills、apps/workflow-platform、site/），并新增零构建工程手册风双语官网，覆盖 10 个核心 Skill、安装部署、路线图筛选与 GitHub Milestones 只读镜像、FAQ、回顶及公众号二维码灯箱。',
          '新增 enterprise-backend-architect（Java/Go/Node/Py/Rust 接口、幂等、防 SQL 注入与 RBAC、分布式锁/事务、多数据源与 HMAC 开放接口 + 6 项静态审计）与 ops-telemetry-and-hygiene（全端统计埋点、TraceID 日志脱敏、生产大表/OSS/容器清理与备份恢复演练 + 5 项静态审计）。',
          '补齐三份开源 README（含 .github/README.md 与 README.zh-CN.md）、ROADMAP.md 与 CHANGELOG.md，严格分列作者官网与项目官网。',
          '打包 @hongmaple0820/maple-skills npm 包与品牌 CLI（bin/maple-skills.mjs），并升级 CI-First split 发版与双托管部署流水线（先本地 npm pack 预检 → 推 Tag 触发 CI → 核验 SHA256SUMS.txt → 最后 npm publish）。',
        ],
        changed: [
          'maple-dev-playbook 升级至 v2.2.0（新增 GitHub Pages + Cloudflare 双部署、setup-secrets + release-both 双端联动、CI-First + SHA256SUMS.txt 核验与绝对路径脚本交付规范）。',
          'fe-design-discipline 升级至 v2.0.0（补充多端适配、回顶/吸底、防连点锁、骨架屏与前端安全防爬，审计脚本扩充至 8 项检查）。',
          'open-source-release-surface 升级至 v1.2.0（模板 v2.4 新增 R12 Secrets 初始化与双端联动，审计脚本新增 plugin.json 三方版本一致性与 r12-release-guard 负向拦截）。',
        ],
      },
      en: {
        tag: 'Stable',
        added: [
          'Adopted a cleanly isolated Monorepo layout (packages/agent-skills, apps/workflow-platform, site/) and shipped the zero-build bilingual portal featuring all 10 core skills, roadmap filtering, GitHub Milestones mirror, FAQ, back-to-top, and QR lightbox.',
          'Added enterprise-backend-architect (multi-lang APIs, idempotency, SQLi/RBAC, distributed locks/transactions, multi-datasources, HMAC Open APIs + 6-rule audit) and ops-telemetry-and-hygiene (web/app analytics, JSON TraceID logs, retention cleanup & restore drills + 5-rule audit).',
          'Completed R2 three-README family (.github/README.md, .github/README.zh-CN.md), ROADMAP.md, and CHANGELOG.md with separated Author and Project Websites.',
          'Packaged @hongmaple0820/maple-skills for npm with branded CLI (bin/maple-skills.mjs) and CI-First split release pipeline (npm pack preflight -> tag CI -> SHA256SUMS.txt verify -> npm publish).',
        ],
        changed: [
          'Upgraded maple-dev-playbook to v2.2.0 with GitHub Pages / Cloudflare dual-host deploy, setup-secrets Actions onboarding, CI-first SHA256SUMS.txt verification, and absolute-path CLI delivery.',
          'Upgraded fe-design-discipline to v2.0.0 with multi-OS UX, back-to-top/scroll-to-bottom, double-submit locks, skeletons, and XSS/anti-scrape checks (8 static audit rules).',
          'Upgraded open-source-release-surface to v1.2.0 (R12 prompt template v2.4 + plugin.json 3-way version sync + r12-release-guard negative test).',
        ],
      },
    },
    {
      version: '1.1.0',
      date: '2026-12-18',
      zh: {
        tag: '稳定版',
        added: [
          '新增 computer-use-and-e2e 与 agentic-workflow-and-swarm，补齐 7 个 Skill 的触发与行为双层 Eval。',
          '完成 Antigravity / Claude Code 双端插件化打包（plugin.json、install-plugin.mjs、curate-global-skills.mjs）与 Maple Skills Community License v2.0。',
        ],
        changed: [],
      },
      en: {
        tag: 'Stable',
        added: [
          'Added computer-use-and-e2e and agentic-workflow-and-swarm plus two-layer trigger and behavior evals across all 7 skills.',
          'Packaged dual-host Antigravity / Claude Code plugin (plugin.json, install-plugin.mjs, curate-global-skills.mjs) under Maple Skills Community License v2.0.',
        ],
        changed: [],
      },
    },
  ],
};
