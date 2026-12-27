# 开源项目发布面升级 · 通用提示词模板（v2.16）

> 用法：把 `<尖括号>` 里的内容替换成目标项目信息，整段丢给 Agent。方括号 `[]` 是可裁剪的可选项。
> v2.16（2026-12-27）：R13 与 R12 升级 **纯数据联邦 v2.2.0 + 360px 零重叠/零畸变标准**——（1）主站只通过 CORS JSON（`/api/sponsors?surface=subsite`、`/api/works`、`/api/friends`）与 `/api/assets/{wechat-group-qr,knowledge-planet-qr,wechat-public-qr}`（含 ETag + `s-maxage=3600, stale-while-revalidate=86400` 边缘 SWR）供数，**绝不向子站注入 UI/CSS，公告严格子站自治**；（2）子站通过 `scripts/sync-master-bundle.mjs` 发版前非阻塞单副本自同步，并使用 `MapleDataClient v2.2.0` `bindResilientImg` 实现 **0ms 本地备份首帧秒显 + 后台离屏 `new Image()` 主站热替换**（彻底消灭 6 秒边缘冷启动白框）；（3）顶部轮播统一 `<=5` 滑动圆点窗口（`computePaginationWindow`）、左右箭头与居中排版，绝对定位非激活 `.pr-slide`/`.car-slide` **禁止仅靠 `opacity:0` 隐藏，必须配 `visibility:hidden; pointer-events:none; aria-hidden="true" tabindex="-1"`**，且二维码白底边框外移 `.qr-frame` 保持真实画幅 `distort = 0`；（4）子站 `wrangler pages deploy` 统一附 `--commit-dirty=true`，自定义域名绑定 REST API 将 `8000018` 视为幂等成功；`release-surface-audit.mjs` 同步检查非激活 `.pr-slide` 可见性隔离。
> v2.15（2026-12-24）：新增 **R13 伙伴推荐轮播、公告条与作者官网首位**——（1）赞助商 / 伙伴推荐**允许进入开源项目说明文档**（README 伙伴区、文档站说明区）与**公告轮播条 / 公告页**，不再一刀切禁止，但推广须显式披露（`sponsored` / 文案明示）、不伪装成功能或公告事实、不占正文与核心能力卡；（2）官网顶部层序**互换**：伙伴轮播 `#partner-rail` **置顶固定**（`position:sticky; top:var(--header-h); z-index:70`，**必须有实色 `background-color:var(--bg)`**，否则正文透出），公告条 `#notice-bar` **不置顶**（`position:relative`，随页面滚走），禁止两条同时 sticky；（3）**轮播第一帧固定是作者官网** `https://scale-os.hongmaple.top/`（`target="_blank"`、`sponsored:false`、无联盟参数、`slot:0`），赞助商排其后按固定顺序展示、不按出价排序，末尾留「伙伴位开放中」招募帧；数据源 `data/sponsors.js` 单一事实源并与 HTML 首帧双向校验；（4）锚点滚动避让改动态量 `stickyTopOffset()`（页头 + 轮播实测高 + 12），禁止写死 `-70/-80`；（5）`release-surface-audit.mjs` 新增 `r13-partner-rail` 条件校验（检出轮播时校验 sticky + 实色底 + 首帧作者官网 + 公告条非 sticky + 数据源作者条目 `sponsored:false` 无联盟参数）并配负向样本。
> v2.14（2026-12-24）：R10 双源分项口径收紧——Vercount 默认只渲染 `vercount_value_site_pv`（全站访问）与 `vercount_value_site_uv`（独立访客），本页浏览 `page_pv` 按产品可选（不展示就删 span/i18n/断言）；第一方共享计数 Worker 负责在线人数 `hud-telemetry-online`，需要「今日」时取快照 `todayUv` 写 `hud-telemetry-today`（Vercount 没有今日口径），其 pv/uv/todayPv 不渲染到 HUD；审计脚本同时接受纯 Worker / 纯 Vercount / 混合三形态（混合下 `vercount_value_site_pv/site_uv` + `hud-telemetry-online` 必有，`page_pv` / `hud-telemetry-today` 可选，禁止 `hud-telemetry-pv/uv`）。
> v2.13（2026-12-24）：R10 统计规范新增**双源分项（混合形态）**——项目已接入 Vercount 等公共浏览计数、又需要在线人数时，不要推倒重来：浏览读数继续由 Vercount 主备端点负责，第一方共享计数 Worker（`stats.hongmaple.top` + `?site=<id>`）负责在线格并可按需带今日读数，其 pv/uv 不渲染到 HUD。两套来源各自独立状态（`data-vercount` / `data-state` + `data-online`）、独立置灰选择器、独立中英 `title` 提示，任一方失败不清空另一方已落地数字，脚注披露双源；契约门禁与审计脚本须同时接受纯 Worker / 纯 Vercount / 混合三形态（禁止 `hud-telemetry-pv/uv` 回流）。
> v2.12（2026-12-23）：R10 统计规范按实测收紧——读数放首屏规格面板 / `#overview` 的 in-flow 仪表组（不放页脚、不做浮层），本页浏览改为可选且删项要连 span id / 词典键 / 门禁断言一起删并禁止回流；厂商脚本异步迟到 → 状态机自愈（轮询约 30s 再判不可用、绝不清空已落地数字、迟到翻回 `ok`、`applyLang` 末尾重算脚注）；**host-keyed 防串桶**——`*.github.io` / `*.pages.dev` 共享域只信自有域信任名单，共享域不注入脚本并显示 `—` + 「计数只在主域统计」；新增可选的「在线人数」路线（自建共享存储或第三方 presence，禁止本地伪造）。R3 增补部署期内容哈希戳记替代手工 `?v=`（`_headers` 在自定义域名可被 zone 级 Browser Cache TTL 覆盖），以及两层披露导航（顶栏高频锚点 + More 全量目录）。
> v2.11（2026-12-21）：R12 新增**非开源项目通道裁剪与双入口统一**分支——项目明确不开源时，**不得做 GitHub Pages 通道**（删 `.github/workflows/pages.yml`、`deploy:github`、`--pages-domain`、`GITHUB_PAGES_DOMAIN` 等），只保留实际的两条通道（如 WorkBuddy 分享版 + Cloudflare 直连版）；入口统一到单一事实源数据文件（如 `data/channels.js`），官网底部用**静态 HTML 写死**两个入口（JS 失效也能找到，避免失联）+ i18n 双语文案，`llms.txt` / 发版手册同步展示，`docs:health` 强制三者一致并禁止 GitHub Pages 残留（负向测试守护）。另：本地一键脚本的自定义域名绑定也必须幂等——重复执行时先 `cf pages projects domains list` 判断，已绑定则跳过，避免重复添加报 APIError 8000018（与 CI 的幂等 API 一致）。
> v2.10（2026-12-21）：R12 增补**双托管站点入口统一展示（避免失联）**——Cloudflare 主站自定义域名与 GitHub Pages 镜像必须同时出现在官网页脚、三份 README、FAQ、教程、路线图与更新日志中，明确标注 PRIMARY / MIRROR 与各自域名，并说明内容同步、任一不可达切换另一处；`docs/guides.js`（或等价数据文件）提供 `sitePrimary` / `siteMirror` 单一事实源；`docs:health` 增加 `site-entries` 门禁，校验页脚双域名、双语 i18n 键、核心文档双入口与数据文件一致性，并配负向测试。
> v2.9（2026-12-21）：R12 修正 Cloudflare Actions 域名绑定——**`wrangler pages domain add` 是不存在的子命令**（CI 预装 wrangler 3.90.0 / pin 4.160.0 均报 `Unknown arguments`），CI 里必须改用幂等 REST API `GET/POST https://api.cloudflare.com/client/v4/accounts/{account_id}/pages/projects/{project}/domains`（已绑定则跳过；Token 缺 Pages Read 时降级 warning，由后续 HTTPS 200 兜底，不得因此 fail）；域名首次绑定仍走 `cf pages projects domains create`。`docs:health` 的 dual-deploy 契约同步从 `pages domain add` 改为幂等 API 标记并配负向测试。
> v2.8（2026-12-21）：R12 的 `setup-secrets` 补充「Token 环境变量优先」契约——用户已在当前终端 `export CLOUDFLARE_API_TOKEN` 时脚本必须直接读取（零交互、不回显、不进命令行参数），Account ID 亦可读 `CLOUDFLARE_ACCOUNT_ID` 否则自动获取；未设置时才走隐藏输入，并提供 `--prompt` 强制隐藏输入以覆盖环境变量。解决工具进程与用户终端会话隔离时取不到 Token 的实际问题。同时明确：交付 `.cmd` 包装脚本命令不得用 `powershell -File`（只接受 `.ps1`），应直接给 `node "<绝对路径>/scripts/xxx.mjs"` 或 PowerShell `&` / `cmd /c` 形式。
> v2.7（2026-12-19）：R2 / R5 增补「多位开发者贡献者展示（Contributors）」——当项目存在 ≥ 2 位开发者/贡献者时，三份 README 与官网「社区 / Community」区均须展示贡献者列表（头像 + 名称 + 作者仓库/主页地址），官网只读拉取 GitHub API 须配本地静态兜底与头像降级，严禁伪造。
> v2.6（2026-12-18）：R12 按 ai-game-box 落地回写四条实战约束——① 零构建静态站的 GitHub Pages 由工作流产物发布时，站点首次必须先 `POST /repos/<owner>/<repo>/pages`（`build_type=workflow`）创建，PUT 会 404；② 直传脚本必须 pin wrangler 版本（`4.176.0` + `cloudflare@5.2.0` 在部分 npm 镜像下会 `cloudflare/shims/web.js MODULE_NOT_FOUND`，`4.160.0` 稳定）；③ CDN 边缘秒级传播会让「首页 SHA-256 逐字一致」刚发完就误报，须重试后再判失败；④ 本机代理 fake-IP DNS 会让 Node `fetch` 抓不到刚绑定的自定义域名，核验需 DoH（Cloudflare DNS JSON）取公网 A + `curl --resolve` SNI 兜底。复用已验证的直传脚本时，双部署脚本只负责参数/域名冲突校验、绑定与 HTTPS 200，不要重复实现上传。
> v2.5（2026-12-18）：R12 按 memloom 落地回写——双部署脚本必须同时提供 `--domain`（Cloudflare 主站自定义域名）与 `--pages-domain`（GitHub Pages 镜像 CNAME）避免两端域名冲突；Cloudflare Actions 缺 Secrets 必须直接失败而非「静默跳过」，并通过仓库变量 `CLOUDFLARE_PAGES_DOMAIN` 绑定域名；`docs:health` 增加 `dual-deploy` 门禁与负向自测，校验部署脚本 / Secrets / 工作流 / CI-First 发版开关 / npm scripts 契约；向用户交付的一切脚本命令继续保持真实完整绝对路径。
> v2.4（2026-12-18）：在 **R12** 中补齐 GitHub Actions Cloudflare Secrets 一键初始化（`scripts/setup-secrets.mjs` + `scripts/setup-secrets.cmd`：本机 GCM `repo admin` 授权 + 隐藏输入 CF Custom API Token + 自动获取 Account ID + Actions 公钥 PyNaCl 加密写 `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` + 自动触发 `Deploy to Cloudflare Pages` + `--dry-run` 实测）与 `push main` / `scripts/release-both.cmd` 双端自动联动及 Actions 非跳过核验。
> v2.3（2026-12-18）：新增 **R12 CI-First 发版防线与双托管部署（GitHub Pages + Cloudflare 直接部署/自定义域名）**——固定先本地轻量预检 → 推分支与 Tag 触发 CI → `waitCi` 默认开启（缺 `gh` CLI 拒发 npm）→ `verifyGithubReleaseAssets` 核验 Release `SHA256SUMS.txt` 全量 `REQUIRED_RELEASE_ASSETS`（缺失/404 阻断发 npm）→ 最后 `npm publish` 并清理临时 `dist/`；同步 `release.ps1`、零依赖 `node --test` 单测 `release.test.mjs`、双部署脚本 `deploy-site.ps1`/`deploy-site.mjs` 及向用户交付真实绝对路径命令规范。
> v2.2（2026-12-17）：R11 按 dsh-plugin-pack 落地回写——给出单一来源库模块（`lib/plugin-docs.js`）与产物路径（`README.md` / `README.zh-CN.md` / `assets/preview-{en,zh}.svg`）；无真实截图时明示「自包含 SVG 示意图」并保留二维码图；补全必写章节（插件阐述 / 工具与界面 / 快速上手 / 多平台安装 / 配置与数据 / 自检排查 / 国际化 / 社区 + Star 引导）；补充市场清单单一源防覆盖（`catalog/source.json` 导出不得被旧模板冲回）、宿主导出目录同样带文档、`docs:health` 逐字节 + 负向自测门禁。v2.1（2026-12-17）：R10 统计规范重写为**三种方案完整对照**——① 专业统计服务采集（51.la 等正规厂商，服务本身可信）；② 公共计数接口展示（Vercount，无后端静态站友好）；③ 同源第一方接口（Cloudflare Pages Functions + D1，anti-hijack 最优）。修正 v2.0 措辞：风险来自「不可信来源的脚本注入」，不是「用了第三方统计」本身。补充采集 / 展示两套后台互不打通的识别与历史基数接驳要求。v2.0（2026-12-17）：R10 新增站点访问统计防劫持规范。v1.9（2026-12-17）：R2 强化 README 顶部信息块——**作者官网与项目官网必须分别标注、不得混用**，上游仓库单独列出；以 `magpie-plugin-pack` 顶部三行样板为准，并由 `site-release-sync` 硬门禁与负向测试守护。v1.8（2026-12-16）：新增 **R11 平台插件包说明文档**——每个宿主 / 插件市场的包内 README 必须由单一事实来源生成，双语（`README.md` + `README.zh-CN.md`）、含截图与作者 / Star 引导、清单元数据齐全，随构建与发版自动同步并进 `docs:health` 门禁（负向测试 + 打包契约）。v1.7（2026-12-16）：R6 新增「GitHub Milestones 只读同步」——官网路线图区以 GET 公开 REST API 只读镜像仓库里程碑（无 token、不写回、不伪造），三态（加载 / 空 / 失败）齐全且失败隔离本地路线图，端点 / DOM / i18n / 加载函数进 `site-release-sync` 门禁。v1.6（2026-12-16）：R6 新增路线图状态筛选（文本/ARIA 状态、计数、空结果提示、双语键树递归校验、ID 唯一与 `ROADMAP.md` 标题同步）；R9 新增版本三方一致性硬门禁（`package.json` / 官网数据 `current`+日期 / `CHANGELOG.md` 最新版本段）与 `doctor` 环境诊断（从 `engines.node` 读最低版本、解析 `NODE_MODULE_VERSION` 与当前 ABI 比对并给出 rebuild 修复建议）。v1.5（2026-12-15）：R10 新增「品牌资产必须与仓库一致」——官网 logo / favicon 必须用 `assets/brand/` 官方品牌图标，`docs/assets/` 同步副本由门禁比对字节一致，禁止占位符号。v1.4（2026-12-15）：R10 强化在线留言——GitHub + Gitee 多仓库聚合、单源失败隔离、GitHub 列表限流自动回退 Search API、Gitee 需登录提交的如实说明与复制兜底。v1.3 新增 R10（站内文档中心、在线留言与浏览量统计：零依赖渲染 + 预渲染清单随发版校验 + 真实可读可写的留言板与三态降级 + Vercount 真实计数与失败降级）。v1.2 新增 R8（教程文档与常见问题 FAQ：仓库双语文档 + 官网真实渲染章节 + 单一数据源 + 三份 README 入口）。v1.1 强化 R6 / R7 的验收细则。

---

## 背景

我要对开源项目 `<项目名>` 做一次「发布面」升级，目标是：**协议说清楚（制品免费、源码商用付费）、README 与官网把价值与出口讲明白、对外命名统一、可直接发布**。仓库：`<项目路径>`（远端 `<owner>/<repo>`，官网 `<站点地址>`，文档站是否为 GitHub Pages：`<是/否>`，是否零构建静态站：`<是/否>`，i18n 方式：`<内联词典 / locale json>`）。

## 第一步 先读后写（禁止臆造）

1. 读 `<项目路径>/LICENSE`、根 `README.md`、`.github/README.md`、`.github/README.zh-CN.md`、官网入口文件（如 `docs/index.html` 与 `site.js` / `site.css`）。
2. 确认这四件事再动笔：① 官网是否零构建；② i18n 是内联词典还是外部 `locale/*.json`；③ 主题/语言的 localStorage key 与默认值；④ 哪些 DOM id 与函数被 JS 依赖（`grep -o 'id="[^"]*"'` + JS 里的 `getElementById`）。
3. 用 `git log --oneline -10` 记录既有提交风格（type 前缀、单行/带正文、中英文），后续提交必须沿用。

## 第二步 编号需求

**R1 协议换成双轨模型（Artifact 免费含商用 / Source Code 商用付费）**

- 以 PolyForm Perimeter 1.0.1 + Additional Terms 为骨架，标题 `<项目名> Community License v2.0`，版本 2.0，写明生效日期与"旧版本副本仍按旧条款执行"。
- 必须定义两类标的并逐一列出真实路径：
  - **Artifact**：npm 包名清单、Release 整包、`dist/`、文档站点 → 任何用途（含企业内部与商业项目）免费，无需申请、无需付费。
  - **Source Code**：源码目录（`packages/` `plugins/` `src/` `scripts/` `test/` `docs/` 等）+ 清单文件 → 商业用途（fork/改造/再分发/白标托管）须付费书面授权。
- 章节：定义 → Artifact 免费授予 → Source 商业授权（付费档）→ 强制署名（给出可直接粘贴的署名文本块）→ 禁止用途 → 竞品限制 → 免责 → 第三方组件 → 商标 → 终止 → 杂项。
- 中英双语，**英文为准**；开头加"一段话版本"，让人 10 秒看懂。
- 若有子包 `LICENSE`（`packages/*/LICENSE`），全部覆盖为同一份（没有的子包补一份），改完用 `sha256sum` 验证**主 + 全部子包**哈希一致。
- 用兄弟项目协议当模板生成时，必须逐段清理模板专属信息：Artifact / Source Code 定义的真实路径清单、竞品描述、第三方组件清单、署名文本块、商标名、日期与「取代版本」。生成后 `grep -niE '<模板项目名>|<模板专属组件>'` 必须为 0（真实的子包名除外）。
- 主包与所有子包的 `package.json` 里 `license` 字段同步为 `SEE LICENSE IN LICENSE`，不留旧值（如 `MIT`）。
- 发版文档里对 LICENSE 的校验描述同步改为新版本号，并写明「旧版本副本仍按旧条款执行」。

**R2 三份 README 同步（根中文主 / `.github/README.md` 英文 / `.github/README.zh-CN.md` 中文镜像）**

- 头部信息块按**三行**写（样板：`magpie-plugin-pack` README 顶部）：第一行「作者 / 上游仓库」，第二行「许可证」，第三行「作者官网 / 项目官网 / 商业授权」。作者写「鸿枫 / [hongmaple](https://scale-os.hongmaple.top/)」（名字链到作者官网）；**作者官网 `https://scale-os.hongmaple.top/` 与项目官网 `https://hongmaple0820.github.io/<repo>/` 必须分别标注，不能只写一个、不能把作者官网当项目官网**；上游仓库写 `github.com/hongmaple0820/<repo>` 的链接；邮箱用商业授权措辞；协议徽章必须写"制品免费"，不能写"非商用免费"。英文版对应 `Author` / `Upstream` / `License` / `Author Website` / `Project Website` / `Commercial Licensing`。<repo> 换成目标仓库名（如 `scale-engine`、`magpie-plugin-pack`）。
- **硬门禁**：`site-release-sync` 必须校验两份 README 顶部 30 行同时含各自语言的作者官网 / 项目官网标签与统一 URL、上游仓库标签，且不得出现错误作者名（如 `huangmaple`）；删掉项目官网标签或写错作者官网 URL 时门禁必须失败，并有对应负向测试。
- 协议小节改成三行结构：**✅ 免费——使用制品，无需任何授权** / **💼 付费——使用源码进行商业活动** / **📌 两种情形都适用（署名义务）**。
- 新增「📚 知识库（公开）」与「🧩 更多产品」两节，出口指向作者官网与其它产品。
- 联系表补「作者官网（更多产品）」「项目官网」「公开知识库」三行；项目官网与作者官网必须是两条独立记录。
- 文末新增 `## ⭐ Star History`，**仓库地址必须替换成本项目**，不要照抄别的项目：
  `[![Star History Chart](https://api.star-history.com/svg?repos=<owner>/<repo>&type=Date)](https://star-history.com/#<owner>/<repo>&Date)`
- 若项目存在多位开发者/贡献者（Git 历史 ≥ 2 位非 Bot 贡献者、`package.json#contributors` 多人或已合入社区 PR），同步新增 `## 👥 贡献者 / Contributors` 区块，逐人展示头像、名称与作者个人仓库/主页地址（`https://github.com/<login>`）。
- 三份内容保持一致，只有相对路径前缀（`docs/assets/` vs `../docs/assets/`）不同。

**R3 官网重设计（要有自己的设计语言，不能是通用 AI 风）**

- 明确选定一个方向并贯彻到底。推荐"工程手册 / 规格书"风格：纸质底色 + 方格纸细网格、衬线大标题带 `§` 标记、文档印章（`<项目> · FIELD MANUAL · REV. 01 · <年份>`）、mono 元信息条（RUNTIME / DEPS / I18N / LICENSE）、终端块带 `VERIFIED` 标签、章节编号 `01 / CATALOG` … `06 / COMMUNITY`。
- 配色只用**一个**强调色；需要区分"付费/警示"时用第二个暖色，且仅用于那一处。
- 禁止：紫蓝渐变霓虹、发光玻璃卡片、无意义 emoji 堆砌、三栏特性网格这种模板化排版。
- 零构建约束：只改 HTML/CSS/JS 三个文件，不引入框架、不引入依赖、不加构建步骤。
- 必须保留所有 JS 依赖的 id 与 `data-i18n` 契约，改完逐条核对。
- **窄屏不得丢失顶部导航**：禁止用 `@media (max-width: …) { .nav { display: none } }` 把导航整块抹掉（预览面板 / 手机宽度会变成「顶部没有导航栏」）。窄屏只允许三种形态：① 换行到第二行横向滚动（`overflow-x: auto` + `white-space: nowrap`）；② 单断点折叠为按钮 + 面板，**首选「两层披露」**——顶栏保留 6–7 个高频锚点 + `More` / Menu 按钮展开全量目录面板（面板默认 `hidden`、`aria-expanded` / `aria-controls` 齐全、桌面两栏窄屏单栏、面板必须覆盖站点全部锚点，完整性是契约）；③ 普通折叠菜单。**禁的是「无替代入口」的隐藏，不是 `display:none` 本身**；门禁只校验意图（主栏锚点白名单 + 面板覆盖全部锚点 + aria / hidden 契约 + 打印隐藏），写成「任何 `@media` 出现 `display:none` 即失败」只会逼出假实现。用 Playwright 在 1280 / 820 / 600 / 390px 逐档验证：每个锚点要么顶栏直接可见、要么能在菜单面板内点到，且无横向溢出。
- **核心能力不能只放三四个**：能力区块必须覆盖 README「核心能力」表里的真实能力，按主题分组（如交付工作流 / 门禁验证 / 各引擎 / 记忆上下文 / 多 Agent / 平台 Studio）。官网能力卡数量应逼近 README 能力项数量级（通常 8–12 张），不能只挑三张引擎草草了事；每张卡一句价值 + 具体命令或能力点，中英双语。
- **必须有教程 / 上手区块（`#learn`）**：给出 3 步左右的快速上手（安装 → 打开工作台 / 主入口 → 跑通闭环 / 验证），每步配可直接复制的命令；再列 4–6 个文档入口卡片，链接到仓库里真实存在的 `docs/start/*` 与 `docs/guides/*`（不要造不存在的链接）。
- **必须有常见问题区块（`#faq`）**：用 `<details>` 折叠 + `data-i18n` 双语（question + answer 都双份）；覆盖 6–10 个安装前真实高频问题，至少包含：项目是什么 / 是否要密钥或联网 / 支持哪些宿主 / 会不会改我的文件 / 公司能否用与协议边界 / 如何更新卸载 / 离线内网 / 从哪学起。FAQ 与教程都要进顶部导航，章节编号按插入位置顺延。

**R4 命名统一：这一整块叫「社区 / Community」**

- 开源项目里「协议 + 作者 + 知识库 + 更多产品 + 赞赏 + 社群」合起来称 **社区 / Community**。
- 官网导航、章节标题（`06 / COMMUNITY`）、README 章节名、对外沟通统一用该名称；废弃「许可与支持 / License & Support」「作者与打赏支持 / Author & Sponsorship」。
- 协议条款本身仍放「开源协议 / License」小节，「社区」只作这一块的名字。
- 锚点同步改名（如 `#sponsorship` → `#community`），i18n key 一并改名，旧键不得残留。

**R5 作者与联系信息（统一常量，逐项目照抄）**

- 作者署名一律「鸿枫 / hongmaple」（版权行 `鸿枫 (hongmaple)`，禁写黄枫/huangmaple）；作者官网 `https://scale-os.hongmaple.top/`；商业授权邮箱 `2496155694@qq.com`；微信 `mapleCx330`；QQ `2496155694`；QQ 群 `628043364`（注明仅限技术交流）；X `https://x.com/<handle>`；B站 `https://space.bilibili.com/435181713`；微信公众号「鸿枫技术栈」二维码放 `docs/assets/`（官网禁用 `loading="lazy"`）。
- 知识星球若展示，必须写清边界：付费学习社群，**不是**商业授权通道。
- **多位开发者贡献者展示**：当项目有 ≥ 2 位开发者/贡献者时，官网「社区 / Community」区同样须展示贡献者列表（头像 + 名称 + 作者个人仓库/主页地址），动态拉取 GitHub 公开 API 须无 Token 只读并配本地静态兜底列表与头像 `onerror` 占位兜底，严禁伪造。
- 官网二维码 / 赞赏图不要只放 120px 缩略图（扫不出来）：加点击放大灯箱（click / Enter 打开、Esc / 点背景关闭、`aria-modal`），并给 `<img>` 加 `data-fallback-src` 指向 raw.githubusercontent 原图，本地 / Pages 路径加载失败时自动回退；仍然**禁用** `loading="lazy"`。图片"加载成功"不等于"用户能看清"，要实测点击放大到原尺寸。

**R6 路线图与更新日志（官网 + 仓库双同步，缺一不可；"仓库有文件但官网不展示"等于没做）**

- 仓库根必须存在 `ROADMAP.md` 与 `CHANGELOG.md`：
  - `CHANGELOG.md` 遵循 Keep a Changelog，按版本倒序（含 `Unreleased`），每条版本写清日期与「新增 / 修复 / 变更」，中英双语；版本号与 `package.json` 对齐（`Unreleased` 允许写计划日期，但必须标注进行中）。
  - `ROADMAP.md` 按 `Now / Next / Later` 分阶段，写清当前版本与最后更新日期；路线图是方向不是承诺，已完成项一律回写 `CHANGELOG.md`，不在路线图里长期挂「已完成」。
- 静态官网必须有 `#roadmap` 与 `#changelog` 两个**真实渲染**的章节，并进入顶部导航；章节编号按现有序列顺延（插在哪就顺延后面的编号），锚点稳定可分享。验收时逐个打开锚点确认页面有内容，不能只检查文件里有没有字符串。
- 数据单一来源：版本列表、路线图条目与日志条目集中在独立数据文件（如 `docs/releases.js` 或 `releases.json`），不要在 `index.html` 里手写版本号；当前版本用 `[data-version]` 占位符绑定，避免与 `package.json` 漂移。数据文件里每条路线图 / 更新日志条目必须同时带 `zh` 与 `en` 文案。
- 路线图状态统一为「已发布 / 进行中 / 计划中」三态，且必须有**不依赖颜色**的文本标记（如 `[DONE]` / `[WIP]` / `[PLAN]`）；i18n 键集合两侧完全相等，`data-i18n` 引用的每个 key 在 `zh` / `en` 两侧都存在。
- **路线图状态筛选**：官网必须提供按状态筛选的工具栏（全部 / 进行中 / 已发布 / 计划中，对应 `all / active / released / planned`），筛选结果由 `docs/releases.js` 的 `status` 字段驱动，不得在 HTML/JS 里另写一份状态表；选中态用文本/ARIA 表达（`role="group"` + 每个按钮 `aria-pressed="true|false"`，并保留可见 active 样式），不能只靠颜色区分；工具栏旁给出 `aria-live="polite"` 的结果计数（如 `Showing X of Y roadmap items`，中英双语），筛到空时必须显示可读空态文案而非整块空白；切换语言后筛选按钮标签与计数随之切换且当前筛选保留；整个工具栏在 390px 窄屏不得横向溢出。筛选控件 id、全部筛选值、i18n 键与 `site-release-sync` 门禁挂钩，删除任一控件或筛选值门禁必须失败。
- **路线图双语一致性**：每条路线图的 `zh` / `en` 必须递归比较完整键树（不能只比顶层键或键数量）；`title` / `desc` 两侧非空；`id` 非空且全表唯一；`status` 只能取三态枚举；双语 `title` 必须同步出现在仓库根 `ROADMAP.md` 中；上述任一项在 `site-release-sync` 里转成硬失败，并配负向测试（改坏键树 / 删除标题 / 写错状态 / 删筛选控件）。
- **GitHub Milestones 只读同步**：路线图托管在 GitHub 时，官网 `#roadmap` 区必须提供只读镜像（如 `#milestoneSync`）：页面加载时只 GET 仓库公开 REST API（`/repos/<owner>/<repo>/milestones?state=all&per_page=100&sort=due_on&direction=asc`），**不携带 token、不写回仓库、不伪造或缓存假数据**；每条展示不依赖颜色的文本状态标记（如 `[OPEN]` / `[CLOSED]`）、截止日期（缺失显示「未设置」）、issue 关闭进度（文本 + `role="progressbar"`）与 GitHub 直达链接。加载 / 空（仓库尚无公开 Milestone）/ 失败（离线、限流或被拦截）三态齐全，状态区 `aria-live="polite"`；失败或为空时不得影响上方本地路线图渲染，并提供 GitHub 里程碑页直达入口；提供刷新按钮重新 GET。端点、容器 / 状态 / 列表 / 刷新 / 直达链接 DOM id、加载与渲染函数、`milestone*` 双语 i18n 键全部进 `site-release-sync` 门禁，配缺失区块 / 端点被删 / 状态区无 `aria-live` / i18n 键单侧缺失的负向测试，并用 Playwright 路由拦截实测成功 / 空 / 失败三态与窄屏无溢出；同步上线后从 `ROADMAP.md` 与官网数据移除对应 Later 条目并回写 `CHANGELOG.md`。
- 官网顶部导航、章节标题、页脚链接、仓库 README（三份）都必须能到达这两个锚点；README 文末「更新日志 / 路线图」入口不可省略。README 同时链接仓库内 `CHANGELOG.md` / `ROADMAP.md`。
- 校验命令：改完跑脚本比对官网数据文件的 `zh` / `en` 键集合与条目数量，并用 DOM 校验确认 `#roadmap` / `#changelog` 存在且导航有对应 `<a href>`；在浅色 / 深色 × 中 / 英四种组合截图检查长标题换行与溢出。

**R7 交互式安装 / 更新 / 卸载体验（npx 与全局 CLI 同等对待）**

调研共识（create-vite / @clack/prompts / npm uninstall 等）：CLI 用 `intro/outro` 式的品牌包围感；选择项给出默认值与 `(默认)` 标记，直接回车即可采纳；每个提示都要给出「输入编号 / 回车确认 / Ctrl+C 取消」的退出路径；撤销类操作（npm uninstall 默认保留用户配置）必须把"保留什么"说清楚；长耗时任务给进度提示而非静默；`--yes` / 非 TTY 时彻底切到机器可读模式。

- **品牌横幅**：首次进入任何交互式流程（无参数入口、setup 向导、install 脚本）必须显示：产品名 + 当前版本、一句话价值、作者「鸿枫 / hongmaple」、作者官网、项目官网、开源协议。禁止出现「草台班子」式无署名输出。无参数入口在 TTY 下应给出带品牌横幅的菜单（启动 / 接入 / 体检 / 更新 / 卸载 / 退出），非 TTY 保持原有默认行为。
- **帮助与版本**：`--help` / `-h` 输出带作者与协议信息的用法；`--version` 只输出版本号；未知命令列出全部可用命令。
- **安装（install / setup）**：步骤编号且显示总步数（如 `[2/4]`）；每步都有默认值且默认项有标记（`[x]` / `(默认)`）；支持编号切换（含多选逗号分隔、`a` 全选）与直接回车确认；执行前给出计划摘要（已选宿主、存储作用域、插件包、工具配置、Hooks / Studio 是否打开）；执行后输出结果总结（成功项、跳过项、警告、下一步命令，并附作者链接）。
- **更新（update）**：TTY 下先显示「当前版本 → 最新版本」清单并说明将同步的内容（含失败回滚与数据保留策略），再询问确认；确认后执行并总结成功 / 失败 / 回滚；`--check-only` / `--auto` / 非 TTY / `--json` / `--yes` 保持纯 JSON。平台 / 宿主文件同步命令（`update-platforms`）同样走「先摘要→确认→总结」。
- **卸载（uninstall / uninstall-all）**：先展示将要移除的清单与将被保留的个人记忆数据路径；默认保留用户数据；清除记忆数据必须二次确认（非 TTY 必须显式 `--purge-data --yes`，缺 `--yes` 直接拒绝并退出 1）；`--dry-run` 只预览不删除。交互失败要给可读错误，不向终端用户打印堆栈。
- **脚本（install.ps1 / install.sh）**：交互菜单带品牌横幅与作者信息；静默模式（`-Yes` / `--yes`）不提问；总结块包含下一步命令与作者链接。
- **非交互契约**：stdin/stdout 非 TTY、或传入 `--yes` / `--json` 时不得输出横幅、进度动画或提问，stdout 必须是可直接 `JSON.parse` 的纯 JSON；交互提示与进度只能走 stderr 或 TTY 分支。`--dry-run` 默认输出 JSON 预览（便于脚本消费）。
- **可访问性与降级**：`NO_COLOR` 与 `TERM=dumb` 生效；无颜色时用 `[x]` / `[ ]` / `>` / `✓` / `!` / `✗` 等文本符号表达状态；Ctrl+C 取消时输出明确提示并以退出码 130 结束，不得留下挂起进程；readline 关闭后不能占用 stdin 导致进程不退出。
- **编译产物必须重建（否则用户看到旧版）**：改完 `src/` 下的交互代码，必须重新编译（`tsc` / `npm run build`）并在**产物目录**（如 `dist/`）里 grep 品牌横幅与新增入口确实存在——例如 `grep -rl 'renderBrandBanner' dist/` 有命中、新增的 `dist/cli/interactiveHub.js` 存在。`dist` 常被 `.gitignore` 忽略，源码改了没编译 → 用户跑 `npx` / 全局 CLI 仍然是旧的「草台班子」输出。交付前用真实命令跑一遍无参数入口确认横幅出现；发版前确认发布流程会重新构建产物。
- **交互体验必须补自动化测试**：品牌横幅内容（作者 / 官网 / 协议 / 版本）、步骤编号、无颜色符号、非 TTY 纯 JSON、`Ctrl+C` 可取消、官网 `releases.js` 与 `package.json` 版本一致，都要有可执行测试守护；不能只靠肉眼点一遍。

**R8 教程文档与常见问题 FAQ（仓库 + 官网双同步，缺一不可）**

- 仓库必须存在 **中英双语** 的教程与 FAQ 载体（`TUTORIALS.md` / `FAQ.md`，或按项目惯例分散在 `docs/start/*` 与 `docs/guides/*`）：
  - 教程按**真实场景**分节，每节含前置条件、可复制命令、预期结果与注意事项；至少覆盖「5 分钟上手 / 核心批量操作 / 生命周期管理（更新与卸载）/ 体检与离线或故障排查」四类。禁止只写功能列表而不给命令。
  - FAQ 至少覆盖：协议与商用边界、环境版本要求、无参数入口行为、协议通道为何不能有横幅、核心批量操作、模式/参数差异、更新检查、卸载数据保留与清除条件、失败恢复、离线可用、路线图/更新日志/教程入口、反馈与商业授权渠道。每条问答必须中英各一版，且指向真实文件路径或锚点。
- 静态官网必须有 `#learn`（若项目已用 `#tutorials` 则沿用，二者不要并存）与 `#faq` 两个**真实渲染**章节并进入顶部导航与页脚；章节编号按现有序列顺延。教程卡片显示编号、场景摘要、操作步骤与可复制命令；FAQ 用 `<details>/<summary>` 折叠，展开/收起标记使用文本符号（如 `+` / `−`），不得依赖颜色。
- 内容单一来源：教程与 FAQ 条目集中在独立数据文件（如 `docs/guides.js`、`guides.json`，或 `site.js` 中的 `LEARN_DOCS` 数组），不要在 `index.html` 里手写问答正文；数据的 `zh` / `en` 条目数量与键集合必须完全相等。
- 三份 README 必须链接到仓库内真实教程 / FAQ 文件与官网 `#learn` / `#faq` 锚点；头部导航与文末入口都要有。官网章节要能反向跳到仓库 Markdown 全文。
- 校验：数据文件中英键集合与条目数相等；DOM 无重复 id、`data-i18n` 无缺键；四组主题×语言截图检查教程代码块与 FAQ 长答案无溢出；点击 FAQ 可展开/收起。

**R9 文档准确性与发版同步（写清楚 ≠ 写对；发版必须带上官网）**

- **命令与版本对齐源码**：文档里出现的 `scale <command>` 顶层命令必须在 CLI 注册表中真实存在；参数名按当前源码抄（如 `cortex evolve --dir .`，不能凭记忆写 `--project`）；Node / 运行时版本必须与 `package.json` 的 `engines` 一致。这类契约必须固化为可执行的 docs-health 校验，不能只靠人工 review。
- **教程四要素**：每节都要有前置条件、可直接复制的命令、预期结果、注意事项 / 回滚方式；中文界面文案、中文注释、中文测试断言；先给一句话价值再给步骤，长命令拆行并解释关键参数，失败场景给出下一条可执行修复命令。禁止用占位命令或「按提示操作」充数。
- **图示视情况补充**：流程 / 架构类优先用随源码走的 SVG 或 ASCII 图（不会被版本迭代打脸），而不是终端截图；图示里的命令要与当前 CLI 一致。二维码 / 赞赏图仍按 R5 走灯箱与 fallback，且禁用 `loading="lazy"`。
- **官网随发版同步必须是硬门禁**：官网数据文件的 `current` 必须等于 `package.json` 版本，changelog 必须有当前版本条目；`[data-version]`、导航锚点、JS 依赖的 DOM id、i18n 键集合缺一不可。校验要同时挂在发版前门禁（如 `release:check` → `docs:health`）和构建期清单生成上，只在本地测试里写一条断言不算。
- **CHANGELOG 标题格式**：发版脚本按 `## <version> - YYYY-MM-DD` 提取 release notes；写成 `## [<version>] - ...` 会让提取结果为空或发版失败。版本升级时必须同时更新 `CHANGELOG.md`、`ROADMAP.md`、官网数据文件与两份 README，只改 `package.json` 视为未完成。
- **版本三方一致性硬门禁**：`package.json.version`、官网数据文件 `current` 与 `CHANGELOG.md` 最新版本段 `## <version> - YYYY-MM-DD` 三者必须完全一致，且官网数据记录当前版本的日期必须与 `CHANGELOG.md` 最新版本段日期一致；版本漂移、版本段缺失、日期不一致都要让 `site-release-sync` 失败（不是只在发版脚本里检查）。校验顺序先比最新版本段再找当前版本段，避免「当前版本段缺失」时漏报最新版本漂移。
- **`doctor` / 环境诊断必须落到真实依赖**：Node 最低版本从 `package.json` 的 `engines.node` 读取并与其比较（不得写死版本字符串），低于要求时返回失败并给出升级目标版本与重跑命令；原生模块（如 `better-sqlite3`）加载失败时解析错误里的 `NODE_MODULE_VERSION <n>` 与当前 `process.versions.modules` ABI 比对，明确报告 ABI mismatch（含编译 ABI 与当前 ABI）并提示 `npm rebuild <module>` 或重装匹配的预编译二进制；诊断输出包含 Node 版本、ABI、平台/架构。检查实现要可注入，补低版本失败与 ABI 不匹配的负向测试。
- **负向验证**：故意把官网版本改成旧值、把命令改成未注册名，门禁必须失败；否则说明校验只是摆设。

**R10 站内文档中心、在线留言与访问统计（像静态文档站 / 博客一样读、互动与计数，不伪装后端）**

- **站内预览，不把文档甩给 GitHub**：
  - 仓库真实 Markdown / LICENSE（教程、指南、README、ROADMAP、CHANGELOG、LICENSE）必须能在官网**站内**打开阅读；教程卡片、协议按钮、路线图 / 更新日志按钮都进站内阅读器（全屏 dialog 或独立页面），带侧栏文档目录、标题与源文件路径、GitHub 原文链接、关闭按钮，**不能只剩「↗ 跳到 GitHub」**。
  - 渲染器优先零新增依赖（不引 marked / markdown-it 也行，但必须有白名单清洗：去掉 `on*` 事件属性与 `javascript:`，只保留安全标签，标题 / 正文 / 留言一律先转义再拼 HTML）。站内相对链接改写为 `#doc/<slug>` 或 GitHub 原文，相对图片按发布目录改写（`docs/assets` 相对路径或 `raw.githubusercontent` 兜底）。
  - **数据必须与仓库同源且随发版校验**：GitHub Pages 通常只发布 `docs/` 且 `file://` 预览有 CORS，文档数据要预渲染成静态 JS（如 `docs/docs-manifest.js` + `docs/pages/<slug>.js`，带内容哈希），由 `npm run docs:pages` 生成并接入 `build` 链；`docs:health` 的 `site-release-sync` 必须比对清单与页面内容是否与当前仓库 md 一致，**改了文档没重新生成即失败**，过期页面残留也失败。
  - 深链与可用性：支持 `#doc/<slug>` 直达（刷新 / 分享可直接打开对应文档）；Esc 与点击遮罩关闭并恢复原 hash / 滚动；正文图片可点击放大（复用灯箱）；代码块有复制按钮（失败静默）；阅读器 DOM id、`#doc/<slug>` 与 `data-open-doc` 的 slug、`LEARN_DOCS` 的 slug 都要在清单中并能被门禁校验。
- **在线留言必须真实可读可写，不造假，且多仓库聚合**：
  - 无后端静态站的留言要落到真实公开渠道：例如 GitHub Issues —— 读取走公开 REST API，发布走预填内容的 new-issue 链接，由用户在 GitHub 自己的登录会话里提交。**禁止用 localStorage 伪装「已发布」、禁止内置假种子留言冒充真实留言**，也不要要求用户在页面里粘贴 token 或调用未授权写接口。
  - **不能只读单一仓库**：至少同时聚合 GitHub 与 Gitee 两个仓库的 Issues（Gitee 走公开 `/api/v5/repos/<owner>/<repo>/issues`，字段 `number` / `html_url` / `user.login` / `created_at`），合并后按时间倒序；每条留言标注来源仓库（GitHub / Gitee）并保留查看原 issue 链接，计数为合并后的总数。
  - **单源失败隔离，不能一损俱损**：任一仓库失败（离线、限流、跨域、被拦截）时，另一仓库的留言仍必须正常展示，并在列表上方单独提示哪个来源失败；只有**所有**来源都失败才整体进入失败态，且仍给出 GitHub / Gitee 留言板直达入口。不得用失败源的「空数组」覆盖其他源，也不得让一个 403 拖垮整个留言板。
  - **GitHub 限流回退**：GitHub Issues 列表 REST API 匿名限额低（常见 403 rate limit exceeded），列表请求失败时必须自动回退到独立配额的 GitHub Search API（`/search/issues?q=repo:<owner>/<repo>+is:issue+in:title+"[Guestbook]"`，取 `items`），仍失败才标记该源失败；请求要有超时保护。
  - 数据筛选规则写清楚（标题前缀 `[Guestbook]`、排除 Pull Request）；有数据时展示留言正文、作者昵称 / 登录名、日期与查看 issue 链接；**加载中 / 空 / 失败（离线、限流、被拦截）/ 部分来源失败** 都要有可读文案与直达入口，不得白屏或卡在 Loading。
  - 表单必须提供**发布仓库选择器**（GitHub / Gitee，默认 GitHub）并随选择切换按钮文案与说明：GitHub 打开预填标题 / 正文的 new-issue 页面；**Gitee 新建 issue 需登录且未登录访问 `/issues/new` 会被拦截，预填参数也未公开保证**，必须如实说明「需要登录」，提交时先把留言正文（含署名）复制到剪贴板再打开 Gitee 新建页，由用户登录后粘贴提交，复制失败要有可读提示——不得假装已发布、不得自动调用需 token 的写接口。
  - 表单校验：空内容给出可读错误并聚焦输入框；提交后明确告知下一步（在目标仓库提交后才公开，回来点刷新可见）；昵称可空并回退为匿名；用户输入只做文本转义，禁止当 HTML 注入；留言区进顶部导航与页脚。
  - 契约进校验：`#guestbook` 章节必须进导航与正文，留言板 / 表单 / 阅读器所需 DOM id、i18n 键、placeholder 与 aria-label 必须齐全且无缺键；门禁必须校验 GitHub 列表 / GitHub Search 回退 / Gitee API / Gitee 新建页端点都出现在脚本中，HTML 含仓库选择器（如 `name="gbTarget"`），负向删改时门禁必须失败。
- **品牌资产必须与仓库一致**：官网顶部 logo 与 favicon 必须使用仓库 `assets/brand/` 的官方品牌图标（如 `scale-engine-icon.svg`，盾牌 + S 执行路径 + 轨道验证点），**不得用占位横线、手绘近似符号或自行改色 / 拉伸**；标准尺寸按品牌规范：96px 以下只用图标，完整字标用于 README / 文档封面。静态站只发布 `docs/`，因此官方图标必须在 `docs/assets/` 保留同步副本，并由门禁比对副本与 `assets/brand/` 源文件字节一致（缺失、过时或 HTML 未引用官方图标即失败）；细节写进 `docs/guides/GETTING_STARTED.md`。
- **浏览量 / 访问统计必须真实，且不阻塞不造假**：
  - 静态博客常见做法是接第三方计数服务（如 Vercount，兼容不蒜子 `vercount_value_*` / `busuanzi_value_*` span id）。官网必须用真实第三方计数展示需要的读数（全站访问、访客数；本页浏览可选——产品展示几项就渲染几项，每个 `vercount_value_*` span 与门禁断言一一对应，删一项要连 span id / 词典键 / 断言一并删并把门禁改成「不得回流」），**禁止写死数字或用 localStorage 自增伪造**。
  - 计数展示位置统一为**首屏规格面板或 `#overview` 内的 in-flow「仪表组」**（小标题 + `<dl>` 读数行 + 一行脚注），不放页脚、不做悬浮浮层：悬浮卡遮挡正文并与回顶 / 回底控件竞争，窄屏尤其明显。脚本异步注入，不能阻塞首屏或滚动；主端点失败回退备用端点（如 `events.vercount.one/js` → `cn.vercount.one/js`）。**不得残留 Loading**、不得抛 JS 错误；成功或失败都不能让页面空白、布局跳动或横向溢出；数字用 `font-variant-numeric: tabular-nums` + `min-width` 保持宽度稳定，窄屏保持「标签 | 数字」单行。
  - **读数状态机必须自愈**：厂商脚本常在 `onload` 之后 1–3 秒才写 DOM，别在 2–3 秒内就写「统计不可用」并把读数清成 `—`——端点耗尽后继续按秒轮询约 30 次，仍未填上才 `unavailable`；**绝不清空已经落地的数字**；数字迟到立刻翻回 `ok`；脚注文案由状态纯函数推导并在 `applyLang()` 末尾重算（否则切语言会把状态文案覆盖回静态默认）；每行读数独立状态（在线人数失败不拖累访问量 / 访客数）。两端确实不可达时保留中性占位 `—` 并双语标注不可用。
  - **host-keyed 防串桶**：Vercount 的 `site_pv` / `site_uv` 按 host 计数，`*.github.io` 是所有仓库共用的一个桶（`*.pages.dev` 同理）——镜像页读到的不是本站数字（用裸 host 根路径调接口，返回同值即证实）。只信自有域信任名单（域名及子域）：共享域上不注入厂商脚本，读数显示 `—` 并用独立状态（如 `data-count-state="mirror"`）把脚注改成「计数只在主域统计」；在线人数这类 channel 级读数不受影响、照常显示。
  - 契约进校验：`sitePulse` 容器与所渲染的每个计数 span id 缺一不可；门禁校验 `#sitePulse` 在首屏规格面板或 `#overview` 内、不在 `<footer>` 内；状态推导 / 轮询 / `applyLang` 重算 / 信任名单函数与主备端点都要成针脚并配负向断言；HTML 中所有 `data-i18n*` 引用键必须在 i18n 字典两侧存在（含 aria-label / 失败提示）；在页面注明统计来源并说明第三方统计只展示聚合访问计数、不采集留言表单内容。
  - **GitHub Star 引导**：概览区建议并列一张静态 Star 卡，**主端点用 `https://img.shields.io/github/stars/<owner>/<repo>.json`**（服务端缓存 30 分钟、CORS `*`、返回真实 `value`，不占用访客 IP 的 GitHub 匿名配额 60 次/小时；解析需兼容纯数字与 `1.2k` 简写），**失败回落公开 `https://api.github.com/repos/<owner>/<repo>` 的 `stargazers_count`**，`sessionStorage` 短缓存（约 30 分钟）；两端都限流/离线/字段异常时保留 `—` 和直达 GitHub 的 Star CTA，**禁止写死数字或 localStorage 自增**。切忌只依赖 GitHub 匿名 API——国内共享出口 IP 极易 403 限流导致 Star 数恒为 `—`。文案用「如果它帮你省了时间，点个 Star 让更多人看到」这类真实场景表达，不做叫卖式硬广；门禁校验主备端点字符串与 `#starPulse` / `#ghStars` 节点存在。
  - **统计方案三选一，按部署能力排序，项目须在文档里写明自己用哪一套**（详见下表；② + ③ 可组合为「双源分项」混合形态）：
    | 方案 | 代表 | 采集 / 展示 | 适用 | 风险与注意 |
    | --- | --- | --- | --- | --- |
    | ① 专业统计服务 | 51.la 等正规厂商 | 只负责采集上报，后台看报表 | 任何站点，在意后台分析报表 | 服务本身合规可信；风险仅来自脚本来源被投毒 / 域名被劫持，需官方域名 + 存在性校验 |
    | ② 公共计数接口 | Vercount（兼容不蒜子 span id） | 只负责展示（前端主动查 PV/UV） | 纯静态站、无后端、要在首屏 / 概览区的 in-flow 仪表组显示数字 | 依赖外部接口可用性；必须主备端点降级，禁止写死或本地自增伪造；host-keyed 共享域要域名守卫 |
    | ③ 同源第一方接口 | Cloudflare Pages Functions + D1 / 共享计数 Worker | 采集 + 展示一体 | 有边缘函数 / 后端能力，最重视自主与 anti-hijack | 需后台建库并绑定（`STATS_DB`）或独立部署 Worker；前端零第三方 `<script>`，天然兼容严格 CSP |
    | ②+③ 混合（双源分项） | Vercount 浏览 + 共享计数 Worker 在线 | 浏览由 ② 展示，在线由 ③ 采集展示 | 已有 Vercount、只想补在线人数 | 两套来源独立状态 / 降级 / 提示，Worker 读数不得混写进浏览格；见上条 |
  - **① 专业统计服务（如 51.la）算正规方案，不要一刀切当成风险**：这类服务本身合规，采集能力强、后台报表完整。规范只约束「脚本来源可信」：从官方域名引入、加 `try/catch`、校验 `window.<SDK>` 存在再初始化（`LA.init` 带站点 id / ck、`autoTrack`、`hashMode` 适配 hash 路由）；被广告插件拦截时静默降级、不影响首屏。不要在规范或沟通里把正规厂商与恶意注入混为一谈。
  - **② 公共计数接口（如 Vercount）是无后端静态站的展示首选**：前端主动查 `site_pv` / `site_uv` 显示在首屏仪表组或概览区，零配置、带 CORS。必须主备端点（如 `events.vercount.one` → `cn.vercount.one`）降级，两端都不可达留中性占位 `—`。**关键识别点：采集（①）与展示（②）是两家不同服务、两套独立后台，数字互不打通**——前台显示的是 Vercount 的数，不是 51.la 后台的累计数；不要假设两者相等，也不要在文档里混称「访问量」。用 `sessionStorage` 短时缓存（如 3 分钟）避免每次刷新打接口。
  - **在线人数（可选，别硬造）**：静态站没有跨访客共享状态就算不出并发在线，不得用本地 Tab 数或 `localStorage` 伪造。要展示只有两条路：自建同源接口 + 共享存储（KV / Durable Object），或第三方公开 presence（如 PubNub 公开 demo keyset 的 channel occupancy：每浏览器 `localStorage` 稳定 uuid、心跳 120s、读 occupancy 60s、`pagehide` 发 `leave`、bfcache 补心跳、`Math.max(n, 1)`、先 `curl -H "Origin: ..."` 验 CORS、失败只让本行显示 `—`）。文档写明来源、共享 key 限流与降级 / 升级路径。
  - **③ 同源第一方接口（anti-hijack 最优，优先采用）**：站点部署在支持边缘函数的平台（如 Cloudflare Pages）时，自建同源 JSON 接口提供 PV / UV / 今日访问（例：`functions/api/stats.js` + 免费 D1，`STATS_DB` 绑定；免费额度约 500 万次读 / 10 万次写每天，足够中小站）。要点：① 同源第一方接口，页面不引入任何第三方统计 `<script>`，严格 CSP 下零违规；② UV 用匿名哈希 + 服务端按天去重，不写 Cookie、不采集个人信息；③ 需要接历史累计值（如旧统计服务的数）时，用一次性初始基数种子值落库，**历史基数与真实增量明确区分、不混算、不伪造逐日明细**；④ 桌面端 / Android 客户端 / 离线或接口失败时**静默隐藏整个统计组件**——「统计不可用」这类文案等于暴露统计模块存在，反而给拦截 / 劫持提供目标；⑤ 新增 `functions/` 目录时同步加进发布脚本白名单（如 `PUBLISH_DIRS`），否则线上接口 404。
  - **改造前先读现有代码，避免双套计数打架**：读页面头部的统计 `<script>` 与前端统计初始化函数（如 `initTelemetry()`），确认实际在用的服务与降级链路；已有可用方案且无问题时不要重复新增接口。若采集（①）与展示（②）分属不同服务，在文档里写明这套组合关系，让接手的人一眼看清数据来源。
  - **双源分项（混合形态，已有 Vercount 又需要在线时首选）**：不要为了加在线人数就拆掉正在用的 Vercount——**全站访问 / 独立访客继续由 Vercount 主备端点（`events.vercount.one/js` → `cn.vercount.one/js`）填 `vercount_value_site_pv / vercount_value_site_uv`**，本页浏览 `vercount_value_page_pv` 按产品可选（不展示就连 span、i18n 键、断言一并删，不要让门禁仍要求它）；第一方共享计数 Worker（`stats.hongmaple.top` + `?site=<id>`，`GET /api/stats` 纯读、`POST /api/hit` 计数、`POST /api/ping` 续在线心跳）负责**在线人数 `hud-telemetry-online`**，需要「今日」时取快照 `todayUv` 渲染 `hud-telemetry-today`（Vercount 没有今日口径），快照里的 pv/uv/todayPv 不渲染到 HUD，页面不得出现 `hud-telemetry-pv` / `hud-telemetry-uv`。两套来源各自独立状态与降级：容器挂 `data-vercount="loading|ready|offline"`（Vercount）与 `data-state="loading|ready|offline"` + `data-online="idle|live"`（Worker），CSS 分开置灰（Vercount 挂只影响 `.pulse-vercount`、Worker 挂只影响 `#hud-telemetry-online` 与 `#hud-telemetry-today`），各给一条中英成对的不可用 `title`（`data-i18n-title` + 统一 `applyStaticI18n` 重译），任一方失败**绝不清空另一方已落地的数字**；脚注披露双源（如「浏览由 Vercount 提供 · 在线与今日由第一方 Worker 统计」）并声明不采表单内容。契约测试与审计脚本须同时接受三种形态：纯第一方 Worker HUD / 纯 Vercount / 混合（`vercount_value_site_pv/site_uv` + `hud-telemetry-online` 必有，`page_pv` 与 `hud-telemetry-today` 可选，两套端点都在 `site.js`，且无 `hud-telemetry-pv/uv`），负向测试删任一必需节点或回流 `hud-telemetry-pv/uv` 即失败；细节见 `ops-telemetry-and-hygiene/references/self-hosted-stats-worker.md` §7.1。

**R11 平台插件包说明文档（各 Agent 宿主 / 插件市场的包内 README，不能只把文档留在仓库与官网）**

- 适用范围：仓库打出的**每一个**平台插件包 / 子包（如 `dist/<platform>-plugin`、`plugins/<name>/` 跨宿主目录、npm 子包、离线 ZIP、宿主插件市场包）都必须自带说明文档，而不是只给少数几个包写、剩下几个空着，也不能只有一两句占位（「Self-contained bundle.」这类）。仓库根 README 与官网文档不能替代包内 README——用户在宿主插件市场 / npm 页面看到的只有包内那一份。
- **单一事实来源生成器**：把文档与预览图的生成逻辑抽成独立库模块（如 `packages/<pkg>/lib/plugin-docs.js`，导出 `buildPluginDocFiles(bundle)`），由导出 / 同步 / 发版链路（如 `adapters.js` 的 `buildUniversalPluginFiles`、`exportRepoMarketplace`、`exportHostBundles`、`scripts/release.mjs`）统一调用；**禁止把长 README 硬编码在构建脚本或适配器的内联模板字符串里**（改一处忘一处必漂移）。若仓库另有 `catalog/source.json` 市场清单元数据单一源，导出器在存在该文件时必须用目录源产物覆盖旧模板输出，防止 `sync-marketplace` / release 把已增强的双语清单冲回英文简版，并让 `marketplace:check` 保持通过。
- **双语**：每个包必须有 `README.md`（英文，默认）与 `README.zh-CN.md`（简体中文），顶部互相切换链接（`**[English](README.md) · [简体中文](README.zh-CN.md)**`）；版本号从 `package.json` 自动注入，不得手写；语言相关的章节锚点（如英文 `#internationalization` / 中文 `#国际化`、`#tools--ui` / `#工具与界面`）必须与各自标题一致，不能混用英文锚点指向中文标题。
- **内容要素（缺一不可）**：
  - 一句话定位与价值、界面预览图（详见下条）、作者 / 协议 / 官网摘要块；
  - 核心亮点与环境要求（Node.js 版本与 `engines` 一致）；
  - **必写章节（结构固定）**：① 插件阐述（定位 + 亮点列表）；② 工具与界面（默认 `core` / 进阶 `full` 工具表、面板标签页、路由数、MCP Apps `ui://` 说明）；③ 快速上手（编号步骤 + 可复制 bash / yaml 命令 + 自然语言提问示例）；④ 安装方式（Claude Code / Codex / Antigravity / ZCode / 多宿主 `connect` / 独立 CLI 分别给出真实命令）；⑤ 配置与数据（配置表 + YAML / 数据目录 / localStorage key）；⑥ 自检与排查（只允许出现 CLI 真实注册的命令，如 `status` / `doctor` / `open`，附真实故障条目）；⑦ 国际化（`<html lang>` 跟随、手动切换键、顶栏 `EN / 中文`）；⑧ 社区（作者、协议、官网 / 知识库、反馈、赞赏、更多产品、社群、Star 引导 + 公众号二维码）；
  - 包内文件清单、数据与配置位置（含环境变量）、更新与卸载、FAQ（离线、数据位置、协议边界、常见故障）；
  - **图片规则**：有真实截图用真实截图；无真实截图时生成自包含双语 SVG 界面示意图（`assets/preview-en.svg` / `assets/preview-zh.svg`），并在图注明示「示意图 —— 实际面板跟随宿主主题与语言自适应」，**不得把示意图冒充实拍截图**；每语言至少 1 张预览图随包分发在 `assets/`，README 用相对路径引用（`![...](assets/preview-en.svg)`），建议每个插件另附仓库 / 公众号二维码图（可用 raw 地址或包内资源）。条件允许可多放至 3–5 张，但不得缺图。
- **宿主导出目录一致**：不仅仓库 `plugins/<name>/`，`exportHostBundles` 导出的每个宿主单插件目录（Antigravity / Claude Code / Codex / ZCode）也必须写入同一套 `README.md`、`README.zh-CN.md` 与 `assets/preview-*.svg`，避免「仓库有文档、导出包没有」。
- **作者信息与 Star 引导**：按 R5 常量逐项给出（作者「鸿枫 / hongmaple」及作者官网、商业授权邮箱 `2496155694@qq.com`、微信、QQ、QQ 群、X、B 站、公众号「鸿枫技术栈」及二维码），**作者官网 `https://scale-os.hongmaple.top/` 与项目官网分别标注不混用**；并给**轻量** Star 引导（一句话 + 仓库链接，不刷屏，用「如果它帮你省了时间，欢迎去仓库点一个 Star」这类温和措辞）；协议与文档链接齐全，链接指向包内真实存在的文件（`THIRD-PARTY-NOTICES.md` 等随包同步，不能指向不存在的路径）。
- **清单元数据**：每个平台 `plugin.json` / `package.json` 必须有 `author`（鸿枫 / hongmaple + 作者官网）、`homepage`（项目官网）、`repository`、`license`（与根一致，如 `SEE LICENSE IN LICENSE`）；npm 子包 `files` 必须包含 `README.md`、`README.zh-CN.md` 与 `assets`（否则发到 npm 后图片全裂、中文文档丢失）。
- **防过期硬门禁**：`docs:health` 新增分组（如 `plugin-docs` / `plugin-readmes`）：
  - 所有平台双语文件与 `assets/preview-{en,zh}.svg` 存在；生成结果与生成器逐字节一致（手改包内 README、改了模板或文案没重新生成即失败）；
  - 版本号与 `package.json` 一致；README 引用的预览图存在且 SVG 标签完整（`<svg ` 开头、`</svg>` 结尾）；有真实截图时引用的资源文件必须存在；
  - 作者署名（含 `鸿枫 / [hongmaple](https://scale-os.hongmaple.top/)`）、协议名（如 `DSH Plugin Pack Community License v2.0`）、邮箱、Star 引导、双语互链齐全；清单 `author` / `homepage` / `repository` / `license` 缺失即失败；
  - 负向验证：`docs:health` 自测或单测必须证明——把某插件 README 改成旧内容 / 删掉图片引用 / 藏图时门禁报错（如 `PLUGIN_DOC_STALE` / `PLUGIN_DOC_IMAGE`），且空文件、手工覆盖、缺中英文任一文件均会失败。
- **发版同步**：发版脚本在版本号同步**之后**、跑 `docs:health` **之前**自动重写插件 README 与（若存在）`catalog/source.json` 驱动的市场清单（否则新版本号 / 新文案进不去，或发版把双语清单冲回简版）；npm tarball 契约（`files` / `REQUIRED_TARBALL_ENTRIES`）必须列出 `README.md`、`README.zh-CN.md`、`assets`；`prepublishOnly` 顺序为「先 build/sync 再 docs:health」（先检查后 build 会校验旧产物）。
- **离线 ZIP 与 npm 包都要验收**：重新打包后用 `unzip -l` / `npm pack --dry-run` 确认双语文档与 `assets/` 在包内；根 npm 包体积仍在体积上限内（新增图片可能撑爆上限，必要时压缩或只放子包）。
- 交付前打开生成的 `README.md` / `README.zh-CN.md` 各看一遍：安装命令与平台真实入口一致、图片在包内可解析、章节锚点与语言匹配、没有残留占位符（`<platform>` / `{version}` / 模板变量未替换）。

**R12 CI-First 发版防线与双托管部署（GitHub Pages + Cloudflare 直接部署 + 自定义域名）**

- **CI-First 发版顺序反转与 `SHA256SUMS.txt` 强制核验**：
  - `scripts/release.mjs` 先在本地打包轻量包做体积与白名单预检（早失败）→ 推分支与 Tag 触发 GitHub Actions 云端编译/校验 → 默认开启 `waitCi`（`split` / `github` 模式缺 `gh` CLI 直接拒绝盲发 npm，仅 `--no-wait-ci` 可跳过）→ 云端绿灯后 `verifyGithubReleaseAssets` 自动拉取 Release 的 `SHA256SUMS.txt`，逐项确认 `REQUIRED_RELEASE_ASSETS` 全部在列且可下载，缺项或 HTTP 404 立刻阻断 `npm publish`（仅 `--skip-release-verify` 作为应急开关）→ 全部通过后再发布 npm，并在结束时清理临时 `dist/`；
  - `release.ps1` 同步支持 `-NoWaitCi` 与 `-SkipReleaseVerify` 并写明默认行为；`scripts/release.test.mjs`（`node --test --test-reporter=spec`）覆盖模式 `waitCi` 默认值、参数解析与 `verifyGithubReleaseAssets` 全量通过 / 缺项拦截 / HTTP 404 拦截。
- **双部署方式与自动联动支持**：提供 `deploy-site.ps1` + `deploy-site.sh` + `scripts/deploy-site.mjs`（支持 `--target github-pages|cloudflare|both`）与 `<project-root>/scripts/release-both.cmd` 同时更新 **Cloudflare Pages 自定义域名主站**（无 Wrangler 配置用 `cf` CLI，有 `wrangler.toml`/`wrangler.jsonc` 用 `wrangler`）与 **GitHub Pages 镜像**（`.github/workflows/pages.yml` + `CNAME`），并验证 HTTPS 200。`--domain` 专指 Cloudflare 主站域名，GitHub Pages 镜像单独用 `--pages-domain` 写 CNAME，双端部署时不要把同一个域名同时绑到两端；GitHub Actions 中通过仓库变量 `CLOUDFLARE_PAGES_DOMAIN` 以幂等 REST API（`accounts/{account_id}/pages/projects/{project}/domains`）绑定域名，**禁止用不存在的 `wrangler pages domain add`**，DNS 要求 CNAME + Proxy On + SSL `Full (strict)`。
- **Cloudflare Actions 非跳过铁律**：`.github/workflows/deploy-cloudflare-pages.yml` 缺少 `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` 必须 `::error::` + `exit 1`，不得输出「跳过部署」后让 CI 显示成功；部署后必须 `curl` 主站 URL 并确认 HTTP 200。
- **Cloudflare Pages CI Secrets 一键初始化（`setup-secrets`）**：针对 `wrangler` OAuth 授权缺少「Create API Token」权限的限制，提供 `<project-root>/scripts/setup-secrets.mjs` + `<project-root>/scripts/setup-secrets.cmd` + `<project-root>/scripts/setup-secrets.test.mjs`：① 引导用户按最小权限创建一次 Custom API Token（必需 `Account → Cloudflare Pages → Edit`、`Account → Account Settings → Read`；可选 `Zone → DNS → Edit`、`Zone → Zone → Read`）；② 读取本机 Git Credential Manager（`git credential fill`）校验仓库 `admin` 权限；③ Token 优先读当前终端环境变量 `CLOUDFLARE_API_TOKEN`（零交互、不回显、不进命令行参数），未设置时才隐藏输入粘贴，另提供 `--prompt` 强制隐藏输入覆盖环境变量；Account ID 优先读 `CLOUDFLARE_ACCOUNT_ID`，否则自动校验并获取；④ 用仓库 GitHub Actions 公钥 + PyNaCl 加密写入 `CLOUDFLARE_API_TOKEN` 与 `CLOUDFLARE_ACCOUNT_ID`；⑤ 自动触发 `Deploy to Cloudflare Pages` 工作流；⑥ 强制支持并实测 `--dry-run`（GitHub API 可达、公钥获取与双项加密成功且零上传），初始化后确认 Actions 真实执行而非「跳过部署」。
- **发布面双部署门禁**：`docs:health`（或项目等价门禁）必须含 `dual-deploy` 检查：部署脚本含三通道 / `--dry-run` / `--domain` / `--pages-domain` / `CNAME` / `cf`+`wrangler` / HTTPS 200 验证；Secrets 脚本含 `--dry-run` 与两项 Secret 名；Cloudflare 工作流含 `wrangler-action`、Secrets、域名绑定与缺 Secrets 失败；`release.mjs` 含 `waitCi` / `verifyGithubReleaseAssets` / `SHA256SUMS.txt` / `--no-wait-ci` / `--skip-release-verify`；`release.ps1` 暴露 `-NoWaitCi` / `-SkipReleaseVerify`；`package.json` 含 `deploy:github` / `deploy:cloudflare` / `deploy:both` / `deploy:dry` / `secrets:dry`。配套负向测试在删任一契约时必须失败。
- **双托管站点入口统一展示（避免失联）**：Cloudflare 自定义域名主站与 GitHub Pages 镜像两个入口**必须同时可见**——① 官网页脚提供独立区块，逐条标注 `PRIMARY` / `MIRROR`、角色名与完整域名（可点开），并带双语 `aria-label`；② 三份 README、FAQ、教程、路线图、更新日志与发版指南顶部均给出两个域名，说明内容同步、任一不可达切换另一处，站内锚点链接优先指向主站、同时保留镜像链接；③ `docs/guides.js`（或等价数据文件）用 `sitePrimary` / `siteMirror` 作为单一事实源；④ 不要把两个域名混用为同一站点的别名，也不要只保留其中一个导致单点失联。
- **交付用户命令契约**：汇报里给出的一切一键发版、部署、Secrets 初始化与巡检脚本执行命令，**必须提供脚本真实完整绝对路径**，且解释器与扩展名必须匹配——`powershell -File` 只接受 `.ps1`，`.cmd` 必须用 PowerShell `& "<绝对路径>\x.cmd"` 或 `cmd /c "<绝对路径>\x.cmd"` 调用，最稳妥是直接给 `node "<绝对路径>\scripts\x.mjs"`；仓库源码与文档本身继续保持 `<project-root>` 占位符。

**R13 伙伴推荐轮播、公告条与作者官网首位（赞助披露 · 顶部层序 · 动态锚点避让）**

- **准入范围**：赞助商 / 伙伴推荐**允许进入**① 官网页顶伙伴轮播 `#partner-rail`、② 开源项目说明文档（README 的「伙伴 / 赞助 / Sponsors」区块、文档站说明区）、③ 公告轮播条 / 公告页（`#notice-bar` 或站内公告区）。三处可同时使用也可只选其一；但推广内容必须可辨识（`sponsored: true` 或文案明示「赞助 / 合作伙伴」），不得伪装成功能说明、路线图条目或公告事实；不占用核心能力卡、教程 / FAQ 正文与首屏主 CTA；文档正文不放联盟追踪链接（放到站内赞助页或伙伴清单）；不写死价格、不做倒计时诱导、文案克制（不搞成硬广）；**伙伴位要收费或利润分成**（不免费上车、不做免费友情链接），价格不公开、不能私自定价，只能联系作者本人一对一谈——`sponsor.desc` / `sponsor.applyDesc` 中英都要写明收费或利润分成并指向作者本人，禁止「不卖广告位 / 不收排版费」这类免费口径。
- **顶部层序（硬规则，两条不能颠倒）**：
  - 页头 `.site-header` 保持 `position:sticky; top:0; z-index:80`，高度用 `--header-h`（桌面 66px / 窄屏 60px）；
  - **伙伴轮播 `.partner-rail` 置顶固定**：`position:sticky; top:var(--header-h); z-index:70; height:var(--rail-h)`（桌面 52px / 窄屏 50px），**必须有实色 `background-color:var(--bg)`**（半透明或纯渐变会让滚动正文透出），叠加 `border-bottom` 与轻投影分层；
  - **公告条 `.notice-bar` 不置顶**：改为 `position:relative; z-index:45`，紧随轮播下方、随页面滚走；**禁止再写 `position:sticky`**（两条同时常驻会吃掉首屏并互相遮挡，置顶位只属于伙伴轮播）；
  - 轮播被关闭（`hidden`）或切到赞助页隐藏时，占位高度自然归零，不留空洞。
- **轮播第一帧固定作者官网**：`#partner-rail` 内第一个轮播帧的 `href` 必须是作者官网 `https://scale-os.hongmaple.top/`，`target="_blank" rel="noopener noreferrer"`，带 `data-rail-author` 标记；文案「鸿枫 · 作者官网」+ 一句作品说明；**`sponsored:false`、`kind:'author'`、`slot:0`、不带任何 `ref`/`utm` 联盟参数**，不受赞助金额与竞价影响。赞助商排在作者官网之后按数组 / `slot` 固定顺序展示（禁止按出价动态排序、禁止插到首位），末尾保留「伙伴位开放中」招募帧（链到站内赞助页如 `#/sponsors`）。
- **数据单一事实源**：伙伴数据放 `data/sponsors.js`（或 `docs/sponsors.js`），字段 `id / kind / status / slot / name / mark / url / display / sponsored / since / tagline{zh,en} / desc{zh,en} / cta{zh,en}`；联盟 `ref` / `utm` 只出现在赞助商条目的 `url`。HTML 第一帧可静态写死作者官网（保 SEO 与无 JS 可见），但必须与数据源一致。
- **交互、无障碍与披露**：≥2 帧才轮播（单帧静止）、间隔 **`4500ms`（4.5 秒一帧，2026-12-24 用户定稿，不要调回 6.5 秒；用命名常量 `RAIL_INTERVAL_MS = 4500` 承载）**；悬停 / 聚焦 / 页面不可见（`visibilitychange`）暂停；`prefers-reduced-motion: reduce` 下**不得停住轮播**——加 `is-instant` 关过渡（`.partner-rail.is-instant .pr-slide{transition:none;transform:none}`）照常 4.5 秒切帧，监听 `matchMedia` 的 `change`（兼容 `addListener`），禁止 `if (reduce) { … return; }`；可关闭（`×` 按钮双语 `aria-label`，点击写 `dataset.dismissed` / `sessionStorage` 并 `hidden=true`）；路由进入赞助页（如 `#/sponsors`）自动隐藏轮播；窄屏 ≤680px `pr-body` 纵向排布、文案单行 `text-overflow:ellipsis`（容器与子项 `min-width:0`）、无横向溢出；i18n 新增键中英成对（`sponsor.railTag` / `sponsor.railAuthorTitle` / `sponsor.railAuthorLine` / `sponsor.railAuthorGo` 等）；联盟链接在赞助页 / 文档伙伴区明示「含返佣链接」。
- **锚点滚动避让**：新增 `stickyTopOffset()` = 页头实测高 + 轮播可见时实测高 + 12，`setRoute` 与 `[data-scroll]` 点击统一 `- stickyTopOffset()`（轮播关闭 / 隐藏自动回落）；CSS 设 `html{scroll-padding-top:calc(var(--header-h) + var(--rail-h) + 20px)}`；**禁止写死 `- 70` / `- 80` 等魔法数字**。
- **门禁与负向测试**：`release-surface-audit.mjs` 新增 `r13-partner-rail`（仅在 HTML 检出 `id="partner-rail"` 或样式含 `.partner-rail` 时启用，否则 `info` 跳过）：① `.partner-rail` 规则含 `position:sticky` + `top:var(--header-h)` + 非透明 `background-color`；② `.notice-bar` 规则不得含 `position:sticky` 且含 `position:relative`；③ `#partner-rail` 内第一个轮播帧 href 为作者官网且带 `target="_blank"`；④ 数据源（若存在）含作者官网条目且 `sponsored:false`、无 `ref=`/`utm_` 联盟参数；⑤ 站点脚本若存在 `scrollTo`，不得写死页头偏移魔法数字；⑥ 轮播节奏常量为 4.5 秒（`RAIL_INTERVAL_MS = 4500`，`setInterval` 必须使用该常量），悬停 / 切后台暂停规则仍在、`prefers-reduced-motion` 走 `is-instant` 不得整条停轮播；⑦ `index.html` 引用的 CSS / `data/*.js` / `js/*.js` 均带 `?v=` 缓存戳记（发版换序号），`_headers` 对 `/css/*` `/js/*` `/data/*` 写 `! Cache-Control` + `Cache-Control: public, max-age=0, must-revalidate`（zone 默认 Browser Cache TTL 4 小时会盖过，真正兜底是 `?v=`）；⑧ 收费口径：`sponsor.desc` / `sponsor.applyDesc` 中英成对写明「收费或利润分成 + 联系作者本人」，禁止「不卖广告位 / 不收排版费」免费口径回流，且不得写死价格数字（`docs:health` 同步钉住并配负向测试）。`--negative-test` 必含「首帧被换成赞助商」脏样本并在修复后正向通过；`docs:health` 同步上述契约并为每一项配负向测试（首帧被换 / 删作者条目 / 轮播不 sticky / 公告条又 sticky / 缺实色底，锚点与源码逐字一致）；浏览器实测 1440 与 390 下滚动 900px 后轮播仍吸附、公告条已滚走、无横向溢出、无 `pageerror`。
- **交付前对照**：第四步验收清单新增 R13 项；详细规范与实测数值见 `references/partner-rail-and-notice.md`。

## 第三步 硬边界（违反任何一条即算失败）

1. 只改明确列出的文件；未提及的源码、测试、构建配置、`package.json` 一律不动。
2. 零新增依赖、零新增构建步骤；ESM 项目保持 ESM。
3. i18n 必须两侧键集合完全相等，不允许出现单侧键；`data-i18n` 引用的每个 key 在两侧都存在。
4. 临时文件绝不落在发布目录（尤其 `docs/`）：预览种子、截图、调试页用完即删，并在 `git status` 里确认无残留。
5. 不改动版本号与包清单，除非需求明确要求。
6. 不 force push、不改写历史；提交信息沿用仓库既有风格。

## 第四步 验收清单（逐条跑，贴结果）

- [ ] `node --check`（或等价语法检查）全部通过。
- [ ] i18n 校验脚本输出：`zh 键数 == en 键数`、`missing: []`、`onlyZh/onlyEn: []`。
- [ ] DOM id：无重复；JS 依赖的 id 全部存在。
- [ ] 主 LICENSE + 全部子包 LICENSE 哈希一致；各 `package.json` 的 `license` 字段均为 `SEE LICENSE IN LICENSE`。
- [ ] 截图校验四个组合：浅色×英文、浅色×中文、深色×英文、深色×中文；重点看长标题换行、表格/卡片溢出、中文字重与对比度。
- [ ] `git status --short` 只剩预期改动文件，无 `??` 杂散产物。
- [ ] 全库 grep 旧叫法/旧条款关键词（如 `Noncommercial`、`非商用免费`、`License & Support`）为 0 命中。
- [ ] README 顶部信息块按三行区分作者 / 上游仓库 / 许可证 / 作者官网 / 项目官网 / 商业授权；作者官网与项目官网分别标注且 URL 正确（作者官网 `https://scale-os.hongmaple.top/`，项目官网按实际情况为 Cloudflare 自定义域名主站或 `https://hongmaple0820.github.io/<repo>/` 镜像），联系表也有独立的项目官网行；英文版用 `Author Website` / `Project Website`；`site-release-sync` 在缺项目官网标签、作者官网写错或出现错误作者名时阻断。
- [ ] 双托管站点入口：官网页脚同时列出 Cloudflare 主站与 GitHub Pages 镜像（标注 PRIMARY / MIRROR + 完整域名 + 双语 aria-label），三份 README 与 FAQ / 教程 / 路线图 / 更新日志 / 发版指南顶部同时给出两个域名并说明内容同步、任一不可达切换另一处；`docs/guides.js` 的 `sitePrimary` / `siteMirror` 与实际入口一致；`site-entries` 门禁及负向测试通过。
- [ ] `ROADMAP.md` 与 `CHANGELOG.md` 存在，`CHANGELOG.md` 最新版本号与 `package.json` 一致；官网 `#roadmap` / `#changelog` 锚点可访问且已进导航，中英两套文案齐全；README 三份均有文末入口。
- [ ] 官网渲染校验：路线图三态文本标记（如 `[DONE]` / `[WIP]` / `[PLAN]`）、更新日志版本号来自数据文件而非 HTML 硬编码；`[data-version]` 取值等于 `package.json`；浅色/深色、中/英四种组合无溢出。
- [ ] 官网内容完整度：能力卡数量覆盖 README「核心能力」主干（通常 8–12 张，不是 3 张）；`#learn` 有 3 步快速上手 + 4–6 个指向真实 `docs/` 文件的入口卡；`#faq` 有 6–10 个 `<details>` 双语问答；两者都进导航、章节编号连续；四组合截图确认能力/教程/FAQ 区无溢出。
- [ ] 交互式 CLI 校验：TTY 下无参数菜单与 setup / install / update / uninstall 均有品牌横幅（含作者与官网）、步骤编号、默认项标记、计划摘要与结果总结；非 TTY / `--yes` / `--json` / `--check-only` / `--auto` 下 stdout 可 `JSON.parse` 且无横幅；卸载默认保留数据，清除数据需二次确认；`--dry-run` 不写盘；`NO_COLOR` 无 ANSI；Ctrl+C 输出取消提示且退出码 130、进程不挂起。
- [ ] 教程与 FAQ 的中英双语载体存在（按项目惯例可为 `docs/start/*` + `docs/guides/*`，或 `TUTORIALS.md` / `FAQ.md`）；官网 `#learn`（或沿用的 `#tutorials`）/ `#faq` 锚点可访问并已进导航与页脚；教程 / FAQ 数据来自独立文件而非 HTML 硬编码；三份 README 头部与文末均有入口；FAQ 展开/收起标记不依赖颜色。
- [ ] **编译产物校验**：重新编译后在 `dist/`（或等价产物目录）grep 到品牌横幅与新入口文件；真实运行无参数入口确认横幅出现（排除「源码改了没编译、用户看到旧版」）。
- [ ] 交互与官网契约有自动化测试覆盖并全绿（横幅内容 / 步骤编号 / 非 TTY 纯 JSON / 取消 / `releases.js` 与 `package.json` 版本一致）。
- [ ] 文档准确性门禁：`docs:health` 的 `cli-command-contract` 输出 0 个未注册命令、0 处 Node 版本漂移；教程每节都有前置条件 / 可复制命令 / 预期结果 / 注意事项；图示中的命令与当前 CLI 一致。
- [ ] 发版同步门禁：`docs:health` 的 `site-release-sync` 与构建期清单校验均通过；`package.json.version` / 官网数据 `current`+日期 / `CHANGELOG.md` 最新版本段三方一致（版本漂移、缺段、日期不一致均失败）；`CHANGELOG.md` 版本标题为 `## <version> - <date>` 且 release notes 提取非空；负向验证（改坏官网版本或命令名）时门禁必须失败。
- [ ] 路线图筛选与双语一致性：筛选工具栏四态可点、`aria-pressed` 与计数同步更新、空结果有提示、切换语言保留筛选并更新标签；`releases.js` 每条路线图 zh/en 递归键树一致、`title` / `desc` 非空、`id` 唯一、`status` 仅三态、双语标题同步在 `ROADMAP.md`；删控件 / 改坏键树 / 改错状态 / 删标题时 `site-release-sync` 必须失败（有负向测试）。
- [ ] GitHub Milestones 只读同步：页面加载只 GET 公开 REST API（无 Authorization / 无写入），文本状态标记 + 截止日期 + issue 进度条 + GitHub 直达链接；加载 / 空 / 失败三态可读且状态区 `aria-live="polite"`；失败时本地路线图与筛选照常工作并有 GitHub 直达入口；刷新按钮可重新拉取；端点 / DOM / i18n 键 / 加载函数缺失时 `site-release-sync` 失败（有负向测试），浏览器实测三态与 390px 无溢出；已上线条目已回写 `CHANGELOG.md` 并从 `ROADMAP.md` 移除。
- [ ] `doctor` 诊断：Node 版本要求来自 `engines.node`（低于最低版本报失败并给升级命令）；原生模块加载报 `NODE_MODULE_VERSION` 时按当前 ABI 判定 mismatch 并给 `npm rebuild` 修复建议；输出 Node 版本 / ABI / 平台架构；有低版本与 ABI 不匹配的自动化测试。
- [ ] 站内文档中心：教程 / 指南 / README / ROADMAP / CHANGELOG / LICENSE 均能在站内阅读（`#doc/<slug>` 可直达、侧栏目录有全部文档、有 GitHub 原文链接与代码复制、Esc 可关）；协议 / 路线图 / 更新日志按钮不再跳 GitHub 展示；渲染器白名单清洗、零新增 Markdown 依赖；`docs/docs-manifest.js` 与 `docs/pages/*.js` 在文档改动未重新生成时门禁必须失败；浏览器实测阅读器在窄屏无横向溢出。
- [ ] 在线留言：同时聚合 GitHub 与 Gitee 两个仓库的真实 `[Guestbook]` Issues（非本地假数据），合并倒序且每条带来源徽标与查看 issue 链接；GitHub 列表 403 限流时自动回退 Search API 并正常显示；单源失败时另一源留言仍显示并单独提示失败来源，双源都失败才显示整体失败态且不白屏；加载 / 空 / 失败三态齐全；空留言有错误提示；仓库选择器可切换 GitHub / Gitee，GitHub 打开预填 new-issue 链接，Gitee 如实说明需登录并先复制正文再打开新建页，复制失败有提示；输入已转义；导航与页脚有入口；`site-release-sync` 在任一留言端点或仓库选择器缺失时失败。
- [ ] 品牌一致性：官网 logo 与 favicon 使用 `assets/brand/` 官方品牌图标（无占位横线 / 改色 / 变形），`docs/assets/` 副本与源文件哈希一致，HTML 确实引用；`site-release-sync` 在图标缺失、副本过时或未引用时失败；浅色 / 深色 / 窄屏下均清晰可辨。
- [ ] 浏览量：在首屏规格面板或 `#overview` 内的 in-flow 仪表组展示需要保留的读数（全站访问 / 访客数；本页浏览可选），计数来自真实 Vercount（主备端点与所用 span id 齐全，禁止写死或本地自增）；不得放页脚或做悬浮浮层；脚本异步不阻塞，主端点失败自动回退国内端点；状态机自愈（轮询约 30s 才判不可用、不清空已落地数字、迟到翻回 `ok`、切语言后脚注不回退），两端确实不可达保留 `—` 并标注不可用，无 Loading 残留与 JS 报错；共享域（`*.github.io` / `*.pages.dev`）不注入脚本、显示 `—` + 「计数在主域」脚注；`site-release-sync` 对计数节点不在仪表组/概览区、主备端点缺失、出现浮动浮层样式、或删掉的 span id 回流均失败；中英 / 深浅 / 窄屏无溢出。
- [ ] GitHub Star 引导：概览区并列静态 Star 卡，主读 shields.io 服务端缓存 JSON（`img.shields.io/github/stars/<owner>/<repo>.json`，兼容 `k` 简写）、失败回落公开 `stargazers_count`（`sessionStorage` 短缓存、两端都失败保留 `—` 与直达 CTA），文案基于使用场景温和引导而非硬广；门禁校验 `#starPulse` / `#ghStars` 与主备端点字符串存在，禁止写死数字或本地自增。
- [ ] 统计三方案落地（按项目实际选用对照勾选）：① 专业统计服务（如 51.la）：官方域名引入、站点 id/ck 正确、`hashMode` 适配路由、`try/catch` + SDK 存在性校验、拦截时静默降级，文档未将其误称为风险；② 公共计数接口（如 Vercount）：数字显示在首屏规格面板或 `#overview` 内的 in-flow 仪表组（不进页脚、不做浮层），读数来自真实接口（禁止写死 / 本地自增；厂商脚本迟到时用自愈状态机等待、绝不清零已落地数字；共享域 `*.github.io` / `*.pages.dev` 不注入脚本、显示 `—` + 「计数只在主域统计」），主备端点齐全并验证降级，中性占位 `—` 无 Loading 残留，已注明来源且说明只采聚合计数；③ 同源第一方接口（边缘函数 + 免费数据库）：页面零第三方统计 `<script>`、严格 CSP 无违规，UV 匿名去重不写 Cookie，历史基数一次性种子且与真实增量区分，桌面端 / Android / 离线或失败时统计组件静默隐藏（不出现「统计不可用」报错），`functions/` 已进发布白名单且线上接口 200。
- [ ] 统计来源辨析：文档写明本项目采集与展示分别用哪套服务；若两者是不同厂商（如 51.la 采集 + Vercount 展示），已明确标注「数字互不打通、不可混称」，改造前核对过现有统计脚本与初始化函数，未重复叠加双套计数。
- [ ] 平台插件包文档：全部平台包均有 `README.md` + `README.zh-CN.md`，由单一生成器（库模块）产出并与生成器逐字节一致；版本号自动注入、每语言至少 1 张预览图随包分发（`assets/preview-*.svg`，有截图可用真实截图并明示示意图/截图）、作者 / 协议 / 邮箱 / 温和 Star 引导 / 双语互链 / 语言锚点齐全；各平台安装命令与其真实入口一致且无占位符残留；配置与数据、自检排查、国际化、社区必写章节齐全；`exportHostBundles` 等宿主导出目录同样带文档；若有 `catalog/source.json` 则导出不覆盖双语市场清单且 `marketplace:check` 通过；平台清单含 `author` / `homepage` / `repository` / `license`，npm 子包 `files` 含 `README.zh-CN.md` 与 `assets`；`docs:health` 的插件文档分组通过且负向测试（改旧内容 / 删图 / 改作者 / 删中英任一文件）会失败；发版脚本在版本同步后重写 README 与市场清单；离线 ZIP 与 `npm pack --dry-run` 确认文档与资源入包、根包体积未超上限。
- [ ] 伙伴推荐与公告层序（R13，启用轮播 / 公告时逐项勾选）：赞助推荐按需出现在伙伴轮播、README / 文档站伙伴区与公告轮播条 / 公告页，推广可辨识（`sponsored` / 文案明示）且不占正文与核心能力卡；顶部层序为页头（sticky 0）→ 伙伴轮播（sticky `top:var(--header-h)` + 实色 `background-color:var(--bg)`）→ 公告条（`position:relative`，不 sticky）→ 正文；轮播第一帧固定作者官网（`https://scale-os.hongmaple.top/`、`target="_blank"`、`sponsored:false`、无 `ref`/`utm`、`slot:0`），赞助商按固定顺序排其后、末尾留招募帧；数据源单一事实源且与 HTML 首帧一致；≥2 帧才轮播 4.5s 间隔、悬停 / 切后台暂停、`prefers-reduced-motion` 下 `is-instant` 瞬时切换但仍按时轮播（不得整条停住）、资源带 `?v=` 缓存戳且 `_headers` 协商缓存、赞助页中英写明收费或利润分成且只能联系作者本人（无「不收排版费」免费口径、不写死价）、可关闭且关闭后 `display:none`、进赞助页自动隐藏；锚点滚动用 `stickyTopOffset()` 动态避让（无写死偏移）；390px 无横向溢出；`r13-partner-rail` 与负向测试通过；浏览器实测滚动 900px 后轮播仍吸附、公告条已滚走、无 JS 报错。
- [ ] 推送后线上核验：`curl` 站点 200，且页面里能 grep 到新版特征字符串；CI/Pages 运行状态为 success。
- [ ] R12 发版防线与双部署校验：`node --test --test-reporter=spec scripts/release.test.mjs`（及若存在 `scripts/setup-secrets.test.mjs`）全绿（0 失败/0 跳过）、`node scripts/release.mjs --dry-run --skip-tests` 按 CI-First 顺序演练通过并清理临时 `dist/`、`deploy-site.mjs --dry-run` 覆盖 GitHub Pages / Cloudflare（无 Wrangler 用 `cf`）/ `both` 路径；若启用 Cloudflare Pages CI 自动部署，已实测 `setup-secrets.mjs --dry-run`（GCM + 公钥 + 加密通过且未上传）并确认 GitHub Actions `Deploy to Cloudflare Pages` 真实运行而非跳过；`docs:health` 的 `dual-deploy` 门禁与负向自测全绿；向用户汇报的脚本执行命令全部为真实绝对路径。

## 第五步 交付格式

1. **编号对照表**：需求 R1–R13 → 落到哪个文件、哪一行、改了什么。
2. **提交分组**：按 `feat(license)` / `docs(site)` / `docs` / `chore` 拆 3–5 个 conventional commit，单行英文 subject，不写正文。
3. **推送**：若环境代理不通（`CONNECT tunnel failed, response 502`），改用 Windows 系统代理：
   `env -u http_proxy -u https_proxy -u HTTP_PROXY -u HTTPS_PROXY git -c http.proxy=http://127.0.0.1:<proxy-port> push origin <branch>`
4. **一段诊断**：如果这个仓库 star 增长慢，从"发现路径 / 一句话价值 / 场景截图 / 分发渠道"四个角度给判断和改进建议，不要只说"多宣传"。

## 附加要求

- 中文界面文案、中文注释、中文测试断言；代码标识符英文；注释解释"为什么"而非"做了什么"。
- 交付前必须实际跑一遍验收清单，不要把"应该没问题"当结论。
