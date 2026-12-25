# R3 / R6 / R8 / R10 / R13：工程手册官网、路线图、教程 FAQ、站内阅读器、统计与伙伴轮播

沉淀自开源升级总模板（R3/R6/R8/R10/R13）与 `OPEN_SOURCE_GUIDELINES.md`（§9/§11/§12）。

## 1. R3 零构建工程手册风官网

- **视觉语言**：推荐「工程手册 / 规格书」风——纸质底色 + 细网格、衬线大标题带 `§` 标记、文档印章（`<项目> · FIELD MANUAL · REV. 01 · 2026`）、mono 元信息条、带 `VERIFIED` 标签的终端块、连续章节编号（`01 / CATALOG` … `06 / COMMUNITY`）；全站仅用 **1 个强调色**（警示/付费区可额外用 1 个暖色）。
- **明确反模式**：禁止紫蓝渐变霓虹、发光玻璃卡片、无意义 emoji 堆砌、只放 3 张引擎卡敷衍了事；核心能力卡应逼近 README 主干（通常 **8–12 张**，每张一句价值 + 真实命令/能力点，双语）。
- **窄屏防断导航铁律**：严禁无替代入口的裸隐藏；`1280 / 820 / 600 / 390px` 任一宽度导航必须可达且零横向溢出。可选三种形态：横向滚动第二行（`overflow-x: auto; white-space: nowrap`）、折叠抽屉（`aria-expanded` + `aria-controls`）、或**两层披露**——顶栏 6–7 个高频锚点 + `More` 按钮展开全量目录（≥13 个并列入口时首选）。门禁校验「意图」：主栏锚点白名单 + 面板必须覆盖全部锚点；像素用浏览器验。
- **缓存戳记在部署期做**：部署工作流在 checkout 后先跑内容哈希脚本，把 `href="./x.css"` / `src="./y.js"` 改写为 `?v=<sha256[:8]>`（幂等、支持 `--dry-run`）；不要手工改 `?v=`——`_headers` 在自定义域名上可能被 zone 级 Browser Cache TTL 覆盖，GitHub Pages 也无从控制，只有 URL 戳记两端都可靠。发版后用 `?cb=` 请求核对线上 HTML 的 `?v=` 与当前文件哈希一致。
- **零构建与全站检索**：仅改 HTML/CSS/JS，零新增依赖；可配纯前端站内检索（索引来自站内 JS 数据，`/` 或 `Ctrl/⌘+K` 聚焦、方向键选择、`Esc` 关闭）；互动演示（如 3D 小票）须通过同步脚本逐字复用主项目模块，禁止另写近似版。

## 2. R6 路线图、更新日志与 GitHub Milestones 只读同步

- **仓库根双文件**：
  - `CHANGELOG.md`：遵循 Keep a Changelog，按版本倒序，中英双语，标题格式固定 `## <version> - YYYY-MM-DD`（方便发版脚本提取 notes）；
  - `ROADMAP.md`：按 `Now / Next / Later` 分阶段，已完成项一律回写 `CHANGELOG.md`。
- **数据单一来源与三方一致性**：版本列表与路线图集中在 `docs/releases.js`（或 `releases.json`），HTML 禁手写版本号（用 `[data-version]` 绑定）；`package.json#version === docs/releases.js#current === CHANGELOG.md 最新段及日期` 纳入硬门禁。
- **路线图状态筛选与双语键树校验**：
  - 三态文本标记不依赖颜色（`[DONE]` / `[WIP]` / `[PLAN]`），工具栏支持 `all / active / released / planned` 筛选（`role="group"` + `aria-pressed` + `aria-live="polite"` 计数 + 可读空态 + 切语保留筛选 + 390px 无溢出）；
  - 每条路线图 `zh` / `en` **递归比较完整键树**、`id` 唯一、`title`/`desc` 非空且同步出现在 `ROADMAP.md`。
- **GitHub Milestones 只读镜像（`#milestoneSync`）**：仅 GET 公开 REST API（`/repos/<owner>/<repo>/milestones?state=all&per_page=100&sort=due_on&direction=asc`，无 token、不写回、不伪造）；加载 / 空 / 失败三态齐全且失败不拖垮本地路线图。

## 3. R8 双语教程与常见问题（FAQ）

- **仓库载体**：中英双语 `TUTORIALS.md` / `FAQ.md`（或 `docs/start/*` + `docs/guides/*`）。教程每节具备「前置条件 + 可复制命令 + 预期结果 + 注意事项/回滚」，至少覆盖：5 分钟上手、核心批量操作、更新/卸载生命周期、体检与排障。
- **官网载体**：`#learn`（或 `#tutorials`，二选一不并存）提供 3 步快速上手 + 4–6 张真实文档入口卡；`#faq` 用原生 `<details>/<summary>`（展开符号 `+` / `−` 不依赖颜色）覆盖 6–10 个高频真实问答，数据集中于 `docs/guides.js`（两侧键树与条目数严格相等）。

## 4. R10 站内文档阅读器、双源留言板、品牌资产与统计三方案

1. **站内 Markdown 阅读器（不把用户甩去 GitHub）**：
   - 教程、README、ROADMAP、CHANGELOG、LICENSE 及各插件 README 均在站内全屏阅读器打开（支持 `#doc/<slug>` 深链、侧栏目录、代码复制、`Esc` 关闭、图片点击放大；GitHub 原文仅作次级链接，按钮不带 `↗` 外链暗示）；
   - 零依赖渲染器必须先做白名单清洗（剥离 `on*` 与 `javascript:`，先转义再拼 HTML）；文档预渲染成静态 JS（`docs/docs-manifest.js` + `docs/pages/<slug>.js`）并挂入 `build` 与 `site-release-sync` 门禁。
2. **多仓库聚合真实留言板（`#guestbook`）**：
   - 禁止 `localStorage` 伪装已发布或内置假种子；同时聚合 **GitHub + Gitee** 公开 Issues（标题前缀 `[Guestbook]`、排除 PR），按时间倒序并标出来源徽标；
   - **单源失败隔离**：单源失败仅顶部提示，另一源照常显示；GitHub 列表接口 403 限流时自动回退独立配额的 Search API；
   - **发布表单**：提供 GitHub / Gitee 目标切换器（`name="gbTarget"`）；GitHub 打开预填 new-issue 页；Gitee 如实说明需登录并先复制正文到剪贴板再打开新建页。
3. **品牌资产哈希一致**：官网 logo / `favicon.svg` 须源自 `assets/brand/` 并在 `docs/assets/` 保留副本，由门禁逐字节比对哈希一致，禁止占位横线或变形。
4. **多开发者贡献者展示（`#community`）**：当项目有 ≥ 2 位开发者 / 贡献者时，官网「社区 / Community」区须展示贡献者列表（头像 + 名称 + 作者个人仓库/主页地址 `https://github.com/<login>`）。若动态拉取 GitHub 公开 API（`GET /repos/<owner>/<repo>/contributors?per_page=100`），须**无 Token 只读**并配本地静态兜底列表（如 `docs/contributors.js`），头像固定宽高并带 `onerror` 首字母占位兜底，离线/限流时降级为静态兜底列表，**严禁伪造贡献者或报错留白**。
5. **浏览量 / 访问统计三方案选型**（文档必须写明采集与展示分别用哪套，避免混称或双套打架）：
   - **① 专业统计服务（如 51.la）**：只采集看后台报；官方域名引入 + `try/catch` + SDK 存在性校验 + 拦截静默降级；
   - **② 公共计数接口（如 Vercount）**：无后端静态站前台展示首选；主备端点（`events.vercount.one` → `cn.vercount.one`）降级 + `sessionStorage` 短缓存，双端失败留中性占位 `—`，无 Loading 残留；
   - **③ 同源第一方接口 / 共享第一方计数 Worker（推荐，见 `ops-telemetry-and-hygiene/references/self-hosted-stats-worker.md`）**：页面零第三方 `<script>`，`stats.hongmaple.top` + `?site=<id>` 独立账本（`GET /api/stats` 纯读、`POST /api/hit` 新会话计数、`POST /api/ping` 只续在线心跳），`localStorage` 随机 UUID 无 Cookie，四道防污染闸（本地只读 / prerendering / webdriver / 会话去重）+ 60 秒缓存 + 失败降级全 `—` 不编数字；四格 HUD 为 `PV` / `UV` / `在线` / `今日`（`todayUv`），在线为 0 时圆点置灰停动画、`onlineCapped` 显示 `1000+`。CF Pages Functions + D1 同源方案则页面零第三方 `<script>`、匿名加盐哈希按日去重不写 Cookie、历史基数一次性种子且与增量分离；客户端/离线/失败时**静默隐藏整个统计组件**不露「统计不可用」文案；`functions/` 须进发布白名单。
   - **②+③ 双源分项（已有 Vercount 又想要在线时首选）**：不拆旧 Vercount——`全站访问 / 独立访客`（`vercount_value_site_pv/site_uv`；本页浏览 `page_pv` 按产品可选，不展示就连 span/i18n 键/断言一并删）仍由 Vercount 主备端点填，第一方共享计数 Worker 只写在线一格 `hud-telemetry-online`（可选再取 `todayUv` 写 `hud-telemetry-today` 今日），其 pv/uv/todayPv 不进 HUD；两套状态（`data-vercount` / `data-state` + `data-online`）独立降级、独立置灰、独立中英 `title`，任一方失败不清空另一方已落地数字；脚注披露双源（见 `self-hosted-stats-worker.md` §7.1）。
   - **审计契约**：`release-surface-audit.mjs` 的 `r3-r10-docs-site` 接受三种统计形态——① 纯第一方 Worker HUD（`site.js` 含 `stats.hongmaple.top` + `/api/hit` + `/api/ping` + `?site=`，HTML 含 `hud-telemetry-pv/uv/online`）；② 纯 Vercount 主备双端点（`events.vercount.one/js` + `cn.vercount.one/js` 与 `vercount_value_site_pv/site_uv` span，`page_pv` 可选）；③ 混合（Vercount 走 `vercount_value_site_pv/site_uv`（`page_pv` 可选），在线走第一方 Worker——HTML 同时含 `vercount_value_*` 与 `hud-telemetry-online`（今日可选 `hud-telemetry-today`），`site.js` 只把在线/今日格接到 Worker，禁止 `hud-telemetry-pv/uv`）。三种都不满足即判失败。混合形态下两套来源各自独立降级，只置灰各自负责的读数并在对应项上给 `title` 提示。
   - **HUD 读数纪律**：统计放首屏规格面板 / 概览区内的 in-flow 仪表组（小标题 + `<dl>` + 脚注），不在页脚重复、不做悬浮浮层；数字 `tabular-nums` + `min-width` 防跳动，窄屏保持「标签 | 数字」单行；脚注写明来源并声明仅聚合计数、不采表单内容。
   - **host-keyed 防串桶**：Vercount 按 host 聚合，`*.github.io` / `*.pages.dev` 等共享域是全平台共用一个桶（用裸 host 根路径调接口，返回同值即证实）。只信自有域信任名单；共享域不注入厂商脚本，读数显示 `—` 并用独立状态（如 `data-count-state="mirror"`）把脚注改为「计数只在主域统计」，切语后仍成立。
   - **自愈状态机**：主备端点耗尽后继续按秒轮询约 30 次再判不可用；**绝不清空已落地的数字**；迟到立刻翻回 `ok`；每行独立状态；`applyLang()` 末尾重算脚注；门禁锁状态推导 / 轮询 / 重算 / 信任名单并配负向断言；删读数要连 span id、词典键、断言一并删并改成「不得回流」。
   - **在线人数与数据诚实**：静态站没有跨访客共享状态就算不出并发在线（本地 Tab 数 / `localStorage` 自增是假的）；要展示就走自建 serverless + KV/DO，或第三方 presence（channel occupancy、localStorage 稳定 uuid、心跳 120s / 读 60s、`pagehide` 发 `leave`、bfcache 补心跳、`Math.max(n,1)`、先验 CORS、失败仅本行 `—`），并在文档写明来源、限流与降级路径。不可信域名上宁可显示 `—`，也不摆一串别人的数字。

### 4.5 R12 双托管部署、Secrets 一键初始化与自定义域名验收

- **GitHub Pages 托管**：通过 `.github/workflows/pages.yml` 部署零构建 `docs/` 目录；自定义域名时在发布根目录写入单行 `CNAME` 并开启 Enforce HTTPS；
- **Cloudflare 直接部署 + 自定义域名**：项目无 `wrangler.toml`/`wrangler.jsonc` 时默认使用 **`cf` CLI**，存在 Wrangler 配置时用 `wrangler`；直接推送静态/构建产物后绑定自定义域名与代理 DNS CNAME（SSL `Full (strict)`），并验证自定义域名 HTTPS 200 与线上 Hash 一致；
- **双端自动联动（`push main` + `<project-root>/scripts/release-both.cmd`）**：主站走 `.github/workflows/deploy-cloudflare-pages.yml`（自定义域名），镜像走 `.github/workflows/pages.yml`；配备 `deploy-site.ps1` + `scripts/deploy-site.mjs`（支持 `--target github-pages|cloudflare|both`）并在交付用户命令时展开真实绝对路径；
- **Actions Secrets 一键初始化（`<project-root>/scripts/setup-secrets.mjs` + `<project-root>/scripts/setup-secrets.cmd`）**：仅需用户按最小权限（`Account: Cloudflare Pages Edit` + `Account Settings Read`，可选 `Zone: DNS Edit` + `Zone Read`）创建 Cloudflare Custom API Token 并粘贴一次（隐藏输入），脚本自动用本机 Git Credential Manager 验证仓库 `admin` 权限、校验 Token 并提取 `Account ID`、以 GitHub Actions 公钥 + PyNaCl SealedBox 加密写入 `CLOUDFLARE_API_TOKEN` 与 `CLOUDFLARE_ACCOUNT_ID` 并触发 `Deploy to Cloudflare Pages`；本地必测 `--dry-run`，初始化后在 GitHub Actions 核验真实运行而非「跳过部署」。

### 4.6 R13 伙伴推荐轮播、公告条与作者官网首位

- **准入**：赞助商 / 伙伴推荐**允许进入**官网页顶伙伴轮播 `#partner-rail`、开源项目说明文档（README 伙伴区、文档站说明区）与公告轮播条 / 公告页；推广须可辨识（`sponsored: true` 或文案明示），不伪装成功能或公告事实，不占核心能力卡 / 教程 / FAQ 正文与首屏主 CTA，不写死价格数字与倒计时，且**合作要收费或利润分成**（不免费、不做免费友情链接），价格不公开、不能私自定价，只能联系作者本人；`sponsor.desc` / `sponsor.applyDesc` 中英须写明收费或利润分成并指向作者本人，禁止「不卖广告位 / 不收排版费」免费口径。
- **顶部层序**：页头 sticky（`z-index:80`）→ **伙伴轮播置顶固定**（`position:sticky; top:var(--header-h); z-index:70`，**实色 `background-color:var(--bg)`**，高 `--rail-h`）→ **公告条不置顶**（`position:relative; z-index:45`，随页面滚走，禁止写回 sticky）→ 正文。
- **作者官网固定第一位**：轮播首帧永远是作者官网 `https://scale-os.hongmaple.top/`（`target="_blank" rel="noopener noreferrer"`、`data-rail-author`、`sponsored:false`、无 `ref`/`utm`、`slot:0`）；赞助商按固定顺序排其后，不按出价排序，末尾留「伙伴位开放中」招募帧；单一事实源 `data/sponsors.js` 与 HTML 首帧双向一致。
- **交互与披露**：≥2 帧才轮播（4.5s 间隔，命名常量 `RAIL_INTERVAL_MS = 4500`，不调回 6.5s）、悬停 / 切后台 / 聚焦暂停、`prefers-reduced-motion` 走 `is-instant` 只关过渡仍按时轮播（不得整条停住）、可关闭、进赞助页自动隐藏；窄屏 ≤680px 单行省略无溢出；i18n 中英成对；联盟链接显式披露返佣；锚点滚动用 `stickyTopOffset()` 动态避让（禁止写死 `-70/-80`）。
- **门禁**：`release-surface-audit.mjs` 的 `r13-partner-rail` 为条件检查（检出轮播才启用），校验 sticky + 实色底 + 首帧作者官网 + 公告条非 sticky + 数据源作者条目 `sponsored:false`；`--negative-test` 含脏样本。完整规范与实现样板见 `references/partner-rail-and-notice.md`。
