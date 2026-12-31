# Changelog / 更新日志

> 本项目遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/) 与语义化版本，标题格式固定为 `## <version> - YYYY-MM-DD`。  
> 官网更新日志视图：<https://hongmaple0820.github.io/skills/#changelog> · 未来规划见 [ROADMAP.md](ROADMAP.md)。

## 1.4.0 - 2026-12-31

### Added / 新增

- **Codex 原生 Marketplace 与 `.codex-plugin` 插件清单**（`7edaf39`）：新增仓库根 `.agents/plugins/marketplace.json` 与 `packages/agent-skills/.codex-plugin/plugin.json`（严格符合 `openai/plugins` 规范，`shortDescription` ≤ 30 字符、`skills: "./skills/"`），同步纳入 `package.json` 发布白名单、`scripts/release.mjs` 与 `skills-health.mjs` 清单及零泄漏校验，配套 `packages/agent-skills/scripts/codex-plugin.test.mjs`。
- **24 宿主声明式注册表与能力感知零拷贝物化器（Tier 0/1/2）**（`07e8596`）：新增 `packages/agent-skills/scripts/lib/agent-matrix.mjs` 统一覆盖 24 个 AI 宿主（支持别名与 `detected` / `all`）——Tier 0 原生直读 `~/.agents/skills`（0 链接 / 0 字节增量）；Tier 1 使用 NTFS Junction / POSIX Symlink；Tier 2 为 Windows Claude Code 创建真实目录 + 同卷硬链接树（0 字节增量且规避 Claude Desktop `#68318` 软链斜杠菜单缺陷，跨盘 `EXDEV` 自动降级复制并回报 `fallbackReason`）。
- **新增 `maple-skills relink` 幂等自愈命令与 `.maple-skills.lock.json` 归属锁**（`07e8596`）：新增 `scripts/relink-skills.mjs` 从 Canonical Store 原地修复新增宿主或漂移链接，通过锁文件追踪受管 Skill SHA-256 与投影目标，卸载时严格保留用户自定义技能（新增 `phase1-materializer.test.mjs`）。

### Changed / 变更

- **全链路 CLI 升级至 24 宿主零拷贝默认策略**（`07e8596`）：`install-plugin.mjs` 默认改用 `--target detected` 与 `--mode auto`（支持 `auto|link|hardlink|copy`）；同步升级 `bin/maple-skills.mjs`（`doctor --json` 暴露 Canonical Store 与 24 宿主矩阵）、`link-skills.mjs`、`update-plugin.mjs`、`uninstall-plugin.mjs`、`skills-discover.mjs` 以及 `.github/workflows/ci.yml` / `release.yml`，`@hongmaple0820/maple-skills` 升至 `1.4.0`。

### English Summary

- **Added**: Native Codex `openai/plugins` marketplace & `.codex-plugin/plugin.json` with health/release gates and `codex-plugin.test.mjs` (`7edaf39`); 24-agent declarative registry & capability-aware Tier 0/1/2 zero-copy materializer (`agent-matrix.mjs`, including Windows hardlink trees for Claude Code to avoid `#68318` with graceful `EXDEV` fallback); `maple-skills relink` self-healing command and `.maple-skills.lock.json` ownership lock (`07e8596`).
- **Changed**: Switched `install-plugin.mjs` defaults to `--target detected --mode auto`, updated `bin/maple-skills.mjs` (`doctor --json` 24-host matrix), `link-skills.mjs`, `update-plugin.mjs`, `uninstall-plugin.mjs`, `skills-discover.mjs`, and CI/release workflows; bumped `@hongmaple0820/maple-skills` to `1.4.0`.

## 1.3.0 - 2026-12-25

### Added / 新增

- **沉浸式 3D 单页体验规范**：`fe-design-discipline` 新增 `references/immersive-3d-experience.md`，沉淀 3D 节日主题舞台的开机动画 → 同构骨架 → 首帧交接、splash 期间并行预热、主题切换复用 renderer 与资源 `dispose()`、DPR 上限、`document.hidden` 暂停、`webglcontextlost` 恢复与无 WebGL 静态兜底；控制入口去重（顶部音乐总开关 + 下拉面板管理多曲目，禁止底部重复音乐芯片挤占主题切换）、主题胶囊全可见横向滚动、独立「纯净模式」全屏自由视角（环绕/缩放/平移/复位/切主题/Esc 退出/焦点归还）、小游戏全屏与退出恢复、3D 旅游沙盘（按地理分区、环绕/步行/自驾、天气渲染可选）及验收清单。
- **第 11 项前端静态门禁 `immersive-3d-runtime-contract`**：`fe-design-audit.mjs` 在检出 WebGL / Three.js 时校验 `prefers-reduced-motion` 降级、`Math.min(devicePixelRatio, ≤2)` 上限、可见性暂停与 `webglcontextlost` 处理；坏样本、`evals/expected.json` 与 `--negative-test` 同步扩至 11/11。
- **无 GPU 的真实截图 + 确定性 HTML 时间轴宣传片路线**：`promo-video-2k` 新增 `references/deterministic-html-stage.md`，覆盖 9 场单文件 `promo.html` + `renderAt(t)` 纯函数驱动、竖版 1080×1920 / 横版 1920×1080 双版本、真实 UI 截图与像素实测高亮、场景硬切消除空白帧、CDP 逐帧 JPEG + 两遍 ABR 编码、分句 TTS 与生成式配乐被拦截时的 numpy 原创合成兜底、片尾二维码 OpenCV 实解码与五平台发布文案。
- **宣传片离线时间轴静态检查**：`promo-qa-check.mjs` 新增 `--timeline <timeline.json | 目录>` 模式（无需 ffmpeg / 成片），校验场景连续性、双轨 `sub/tts` 文案、配音区间与帧率时长；`promo-video-2k` 补齐 `evals/fixtures/bad` 与 `expected.json` 行为 Eval，消除该 Skill 的跳过告警，完成 ROADMAP「2K 宣传片纯静态配置检查模式」。
- **零后端单文件静态页真实计数**：`ops-telemetry-and-hygiene` 新增 `references/static-page-third-party-counters.md` 与 `templates/adopt-singlefile-stats-prompt.md`，沉淀 Abacus 公开计数（`/hit` 与只读 `/get`）的 views / visitors / today / 30 秒在线桶键设计、dev/prod 命名空间隔离、404 视为 0、首载只 hit 一次、失败显示 `—` 并可重试、统计浮层遮挡时降级为页脚 in-flow 统计条、无真实来源指标直接隐藏及验收清单。

### Changed / 变更

- `fe-design-discipline` 升至 `v2.5.0`、`promo-video-2k` 升至 `v1.2.0`、`ops-telemetry-and-hygiene` 升至 `v1.3.0`；三者触发 Eval 与目录摘要同步，`@hongmaple0820/maple-skills` 升至 `1.3.0`。

## 1.2.10 - 2026-12-24

### Added / 新增

- **R13 伙伴推荐轮播、公告条与作者官网首位规范**：`open-source-release-surface` 新增 `references/partner-rail-and-notice.md` 与 `templates/upgrade-prompt.md` v2.15 R13 专节——① 赞助商 / 伙伴推荐**允许进入**开源项目说明文档（README 伙伴区、文档站说明区）与**公告轮播条 / 公告页**，但推广须显式披露（`sponsored` / 文案明示）、不伪装成功能或公告事实、不占核心能力卡与正文；② 官网顶部层序**互换**：伙伴轮播 `#partner-rail` **置顶固定**（`position:sticky; top:var(--header-h); z-index:70`，必须有实色 `background-color:var(--bg)`），公告条 `#notice-bar` **不置顶**（`position:relative`，随页面滚走），禁止两条同时 sticky；③ **轮播第一帧固定是作者官网** `https://scale-os.hongmaple.top/`（`target="_blank"`、`sponsored:false`、无 `ref`/`utm`、`slot:0`），赞助商按固定顺序排其后、不按出价排序，末尾留「伙伴位开放中」招募帧；数据源 `data/sponsors.js` 与 HTML 首帧双向一致；④ 锚点滚动避让改为动态量 `stickyTopOffset()`（页头 + 轮播实测高 + 12），禁止写死 `-70/-80`；⑤ 交互细则：≥2 帧才轮播（**4.5 秒一帧**，用户 2026-12-24 反馈 6.5 秒太慢后定稿，用命名常量 `RAIL_INTERVAL_MS = 4500` 承载）、悬停 / 聚焦 / 切后台暂停、`prefers-reduced-motion: reduce` 走 `is-instant` 只关过渡仍照常 4.5 秒切帧（不得 `if (reduce) … return` 整条停住，用户实测报「没轮播」的根因之一）、可关闭、进赞助页自动隐藏、390px 无横向溢出、i18n 中英成对；⑥ 静态资源缓存戳：`index.html` 的 CSS / `data/*.js` / `js/*.js` 带 `?v=` 戳记、`_headers` 对 `/css/*` `/js/*` `/data/*` 先 `! Cache-Control` 摘除后设 `public, max-age=0, must-revalidate`（实测 zone 默认 Browser Cache TTL 4 小时仍会盖过 `_headers`，`curl` 仍返 14400，需 zone 设 Respect Existing Headers；真正兜底的是 `?v=` 戳记）；⑦ 收费口径：伙伴位合作**必须收费或利润分成**（不免费上车、不做免费友情链接），价格不公开、不能私自定价，只能联系作者本人一对一谈——`sponsor.desc` / `sponsor.applyDesc` 中英必须写明收费或利润分成并指向作者本人，禁止「不卖广告位 / 不收排版费」免费口径回流。
- **审计脚本新增 `r13-partner-rail` 条件检查**：`release-surface-audit.mjs` 在检出 `#partner-rail` 或 `.partner-rail` 时校验 sticky + `top:var(--header-h)` + 非透明实色底、公告条非 sticky 且 `relative`、首帧作者官网外链、数据源作者条目 `sponsored:false` 且无联盟参数、脚本无写死页头偏移；`--negative-test` 扩至 **9 类**脏样本（新增轮播脏样本，并含修复后正向通过校验）；`evals/triggers.json` 补 2 条中英触发样本；规范同步钉住 4.5 秒节奏常量、悬停 / 切后台暂停规则、`is-instant` 降级与 `?v=` 缓存戳纪律（用户实测反馈 6.5 秒太慢、随后报「没轮播」定位到 reduce 停轮播 + 旧脚本缓存）。
- `references/site-and-docs.md` 新增 §4.6（R13 摘要与门禁指引）；`SKILL.md` description / 五步执行流 / 参考表 / 硬边界同步 R13。
- **插件包 README 求 Star 引导模块**：`packages/agent-skills/README.md` 与 `README.zh-CN.md` 由 `scripts/build-package-docs.mjs` 生成，顶部新增真实 Star 徽章（`img.shields.io/github/stars/hongmaple0820/skills` + 直达 `/stargazers`）与加粗号召，`## 社区` 前新增独立 `## ⭐ Star` 小节——加粗 CTA、三条值得 Star 的理由、「Star 后顺手三件事」（筛选 `good first issue` / 新开 Issue、Watch → Custom → Releases only 或 CHANGELOG、转发在线文档并查看 `#community` 自愿赞助），并明确「Star 免费，且不解锁任何功能」。`scripts/skills-health.mjs` 新增 `plugin-readme-star` 硬门禁并纳入 `--negative-test`（防止退化成文末弱引导）。

### Changed / 变更

- **技能升级**：`open-source-release-surface` 升至 `v1.5.5`（`templates/upgrade-prompt.md` 升至 **v2.15**）；`@hongmaple0820/maple-skills` 升至 `1.2.10`；官网技能目录、README / FAQ 与站点文案（`R1–R12` → `R1–R13`）同步。

## 1.2.9 - 2026-12-24

### Changed / 变更

- **官网概览区 HUD 调整**：双源分项下移除「本页浏览」（`vercount_value_page_pv`）一格，只保留 Vercount 的「全站访问 / 独立访客」；恢复「今日」访客一格，取自第一方统计 Worker 快照的 `todayUv`（`hud-telemetry-today`，`data-state` 离线时与在线格一同置灰并带随语言切换的 `title`）；两行两列布局（全站访问 / 独立访客、在线 / 今日），脚注改为「浏览由 Vercount 提供 · 在线与今日由第一方 Worker 统计」，`?v=` 升至 `20261224a`；FAQ 与 README / `.github/README.md` 同步新口径。
- **R10 统计契约适配可选本页浏览与 Worker 今日**：`release-surface-audit.mjs` 的 `r3-r10-docs-site` 改为 Vercount 形态必含 `vercount_value_site_pv/site_uv`（`page_pv` 可选、出现即校验），混合形态允许 `hud-telemetry-today` 且禁止 `hud-telemetry-pv/uv`；`site-contract.test.mjs` 断言不再要求 `page_pv`、要求 `hud-telemetry-today` 与两条独立置灰选择器。
- **技能升级**：`ops-telemetry-and-hygiene` 升至 `v1.2.2`（§7.1/§12/§13 与 analytics、adopt 提示词同步可选 page_pv 与 Worker 今日口径）、`open-source-release-surface` 升至 `v1.5.4`（`templates/upgrade-prompt.md` 升至 **v2.14**，`references/site-and-docs.md` 同步审计三形态）；`@hongmaple0820/maple-skills` 升至 `1.2.9`。

## 1.2.8 - 2026-12-24

### Changed / 变更

- **技能规范落参双源分项（Vercount 浏览 + 第一方 Worker 在线）**：`ops-telemetry-and-hygiene` 的 `references/self-hosted-stats-worker.md` 新增 §7.1——规定 `data-vercount` / `data-state` 双状态 + `data-online="idle|live"`、CSS 分开置灰、两条中英成对不可用 `title`、Worker 只写 `hud-telemetry-online` 且禁止 `hud-telemetry-pv/uv/today` 回流、`paintTelemetry` 不得混写 Vercount 格、脚注双源披露；§10 踩坑表新增混合形态相关 3 条，§12/§13 改为「纯第一方 / 双源分项」二选一而非一律删 Vercount。`references/analytics-web-and-app.md` §1.1/§1.2 同步双源分项路线；`templates/adopt-stats-worker-prompt.md` 变体 A 新增「混合模式」与「计数形态」参数并修正四格 / 铁律口径（纯第一方才禁第三方脚本）；`SKILL.md` 铁律第 1 条形与参考表同步。
- **R10 模板与参考文档同步**：`open-source-release-surface` 的 `templates/upgrade-prompt.md` 升至 **v2.13**（R10 新增双源分项混合形态说明、四方案表补「②+③ 混合（双源分项）」行）；`references/site-and-docs.md` 方案列表补 ②+③ 双源分项；`SKILL.md` 引用同步 v2.13。
- **技能升级**：`ops-telemetry-and-hygiene` 升至 `v1.2.1`、`open-source-release-surface` 升至 `v1.5.3`；`@hongmaple0820/maple-skills` 升至 `1.2.8`。

## 1.2.7 - 2026-12-24

### Changed / 变更

- **官网 HUD 改回双源分项（Vercount + 第一方 Worker 都保留）**：`site/` 概览区统计卡恢复 Vercount 三项浏览读数（本页浏览 `vercount_value_page_pv` / 全站访问 `vercount_value_site_pv` / 独立访客 `vercount_value_site_uv`，主备端点 `events.vercount.one/js` → `cn.vercount.one/js` + MutationObserver 判定就绪），只把「在线」一格交给第一方计数 Worker（`stats.hongmaple.top?site=skills`：`POST /api/hit` 登记在线、`heartbeat` 驱动 `POST /api/ping` 续在线、在线 0 置灰停呼吸、封顶 `1000+`、四道防污染闸 + 60s 缓存）；两套来源状态独立（`data-vercount` 管 Vercount 三项、`data-state`/`data-online` 管在线），任一来源不可达只置灰并提示自己负责的读数，互不抹零；页脚来源文案与 FAQ 同步说明「浏览由 Vercount 提供 · 在线由第一方 Worker 统计」。
- **R10 统计审计契约支持混合形态**：`release-surface-audit.mjs` 的 `r3-r10-docs-site` 识别三种形态——纯第一方 HUD / 纯 Vercount / 混合（Vercount 浏览 + `hud-telemetry-online` 在线）；`site-contract.test.mjs` 断言两套来源同时存在且 Worker 只绘制在线格；`references/site-and-docs.md` 同步混合契约说明。
- **技能升级**：`open-source-release-surface` 升至 `v1.5.2`；`@hongmaple0820/maple-skills` 升至 `1.2.7`。

## 1.2.6 - 2026-12-23

### Added / 新增

- **官网 HUD 接入第一方统计 Worker 在线人数**：`site/` 概览区统计卡由 Vercount 三格（本页浏览 / 全站访问 / 独立访客）改造为第一方四格 HUD（`PV` / `UV` / `在线` / `今日`，`online-dot` 在线灯）；接入共享 Worker `stats.hongmaple.top` 的 `skills` 站点账本（`?site=skills`，已加入 Worker `SITES` 白名单与主站/GitHub Pages 镜像 CORS origin）。前端 `GET /api/stats` 纯读、新会话 `POST /api/hit`（`localStorage` 随机 UUID，无 Cookie）、按快照 `heartbeat` 秒数定时 `POST /api/ping` 并在 `visibilitychange` 回前台补发（老 Worker 无 `heartbeat` 字段时静默跳过）；四项防污染闸（本地只读 / prerendering / webdriver / 会话只去重一次）+ 60 秒 `sessionStorage` 缓存；在线为 0 时 `data-online="idle"` 圆点置灰停呼吸动画，`onlineCapped` 封顶显示 `1000+`，统计域不可达四格保留中性占位 `—` 并带可随语言切换的 `title` 提示，绝不写死或自增。彻底移除 Vercount 脚本注入与 MutationObserver。
- **R10 统计契约门禁升级**：`open-source-release-surface` 的 `release-surface-audit.mjs` `r3-r10-docs-site` 同时支持第一方 Worker 契约（`stats.hongmaple.top` + `/api/hit` + `/api/ping` + `?site=`，四格 HUD id）与传统 Vercount 契约（主备双端点 + `vercount_value_*`）；`scripts/site-contract.test.mjs` 收紧为该站必须第一方（断言四格 id、`TELEMETRY_SITE='skills'`、hit/ping、`onlineCapped`、`data-online`/`data-state`、无 Vercount 残留）；README / `.github/README.md` / FAQ 与站内预渲染文档同步。

### Changed / 变更

- **技能升级**：`open-source-release-surface` 升至 `v1.5.1`（`references/site-and-docs.md` 同步第一方计数 Worker 与审计两套契约说明）；`@hongmaple0820/maple-skills` 升至 `1.2.6`。

## 1.2.5 - 2026-12-23

### Added / 新增

- **双语（i18n）长文案溢出 / 重叠 / 遮蔽治理**：`fe-design-discipline` 的 `references/narrow-viewport-and-a11y.md` 新增「双语内容驱动折叠与 i18n 溢出防线（英文长文案）」——固定 px 断点反例（10 项导航中文 ~460px vs 英文 ~670px，`header.scrollWidth` 抓不到被 flex 压缩的溢出）、按内容实测折叠（临时移除折叠类测 `nav.scrollWidth > nav.clientWidth`，`resize` / `document.fonts.ready` / 语言切换后重测，`:where()` 压低特异性不覆盖窄屏网格）、flex 收缩/断行防线（容器与子项 `min-width:0`、次要文案 `text-overflow: ellipsis`、自由文本与长路径 `overflow-wrap:anywhere`、主名 `flex:0 0 auto` 不省略、精简冗余标签）与双语浏览器门禁场景矩阵（en/zh × 1440/1120/900/620/390 + 动态切换）。
- **反模式与验收清单**：`references/anti-patterns-and-qa.md` 新增 3 条反模式（双语导航只靠固定 px 断点折叠、i18n 子项无收缩/断行路径、只测中文或只测桌面）与 Playwright 验收第 9 条「双语 i18n 布局实测」。
- **第 10 项静态门禁 `i18n-overflow-defense`**：`scripts/fe-design-audit.mjs` 在检出多语言切换时校验 CSS 收缩/断行防线，存在折叠导航开关时要求内容驱动折叠实测（`scrollWidth > clientWidth`）；坏样本、`evals/expected.json`、`--negative-test` 同步扩至 10/10；`evals/triggers.json` 补 2 条中英 i18n 溢出触发样本（9/9 召回、零误报）；`fe-security-hygiene` 的 `eval` 检测收紧为无空格调用 `eval(`，避免正文「prompt eval (bilingual …)」误报。

### Changed / 变更

- **技能升级**：`fe-design-discipline` 升至 `v2.4.0`（description / 铁律第 2 条补双语内容驱动折叠与 i18n 溢出防线，参考表与 §3 十项检查同步）；`@hongmaple0820/maple-skills` 升至 `1.2.5`。

## 1.2.4 - 2026-12-23

### Added / 新增

- **第一方多站点计数 Worker 落地蓝图**：`ops-telemetry-and-hygiene` 新增 `references/self-hosted-stats-worker.md`——用一个 Cloudflare Worker + 一个 KV 给多个项目分账（`?site=<id>` + `SITES` 白名单、KV 键全部带 `<site>` 段、未知 site 400 且不写键），读写分离（`GET /api/stats` 纯读、`POST /api/hit` 计数、`POST /api/ping` 只续在线），**在线人数** = `on:<site>:<vid>` 短 TTL 键计数且 `list` 必须按分钟 `caches.default` 缓存结构化 `{keys, capped}`（KV list 独立日配额打爆后在线数会静默归零），KV list 最终一致由 `snapshot(..., ownVid)` 给调用方补 1、`heartbeat` 驱动前端心跳、`onlineCapped` 显示 `1000+`（新字段对老前端/新前端对老 Worker 均向后兼容），以及 10 秒同访客限流、SHA-256 前 16 hex 哈希访客标识、多站点 CORS、前端四道防污染闸、四格 HUD 与 0 人在线置灰、部署与验收清单（含 Pages 实际域名核实、旧 Worker 删除误判、分账键 bulk 迁移与下线旧 Worker/KV）、踩坑速查、容量与 Durable Objects 升级路径。
- **可直接发给其他 Agent 的提示词模板**：`templates/adopt-stats-worker-prompt.md`——三个变体：A 复用已有共享 Worker（新项目最快）、B 从零自建（Worker + wrangler + 前端 + 测试 + 部署验收）、C 只审计现有实现是否合规；替换占位符即可粘贴执行。
- `analytics-web-and-app.md` §1.1 补「四格 HUD 与今日口径（todayUv vs 今日浏览 PV 不混叫）」「在线为 0 的视觉纪律（`data-online="idle"` 置灰停动画）」；§1.2 自建路线改指 `self-hosted-stats-worker.md`。

### Changed / 变更

- **技能升级**：`ops-telemetry-and-hygiene` 升至 `v1.2.0`（description 补 first-party multi-site Cloudflare Worker + KV counters / PV·UV·online presence / `?site=` whitelist 触发词；铁律第 1 条补自建多站点计数 Worker 优先；参考文档表新增一行；`evals/triggers.json` 补一条自建在线计数触发样本）；`@hongmaple0820/maple-skills` 升至 `1.2.4`。

## 1.2.3 - 2026-12-23

### Added / 新增

- **HUD 读数纪律与「当前在线」路线**：`ops-telemetry-and-hygiene` 的 `references/analytics-web-and-app.md` 新增 §1.1「前台读数纪律（HUD / 概览区）」（读数放首屏规格面板或 `#overview` 内的 in-flow 仪表组，不进页脚 / 不做浮层；`tabular-nums` + 窄屏单行；先探厂商契约再删读数，连 span id / 词典键 / 门禁断言一起删并改「不得回流」；**host-keyed 防串桶**——`*.github.io` / `*.pages.dev` 共享域只信自有域信任名单，镜像显示 `—` + 「计数只在主域统计」；**自愈状态机**——轮询约 30s 才判不可用、绝不清零已落地数字、迟到翻回 `ok`、每行独立状态、`applyLang` 末尾重算脚注）与 §1.2「当前在线：静态站没有后端怎么选」（自建 serverless+KV/DO / 第三方公开 presence / 不做三路线对照，及 channel 命名、稳定 uuid、心跳 120s / 读 60s、`pagehide` leave、bfcache 补心跳、`Math.max(n,1)`、先验 CORS、独立 `data-online-state`、匿名不采集等落地要点）。
- **两层披露导航与验证假阳性**：`fe-design-discipline` 的 `references/narrow-viewport-and-a11y.md` 新增「标准正例 C：两层披露（顶栏 6–7 个高频锚点 + More 全量目录面板，单一断点 `≤1000px` 折叠、`≤640px` 按钮独占一行、键盘 / 外点 / `hashchange` 关闭，门禁只校验意图）」；`references/anti-patterns-and-qa.md` 新增 6 条反模式（共享域计数当自家数、先判死刑再抹零、切语言冲掉状态文案、无共享状态却显示在线、统计回到页脚 / 浮层、厂商契约靠猜）、Playwright 验收第 8 条「统计 / 在线面板四态实测」与第 3 类假阳性（`--wait-for-timeout` 偶发挂死 / SIGTERM → 先 `curl -w "%{time_total}"` 量 TTFB，再定向提问截图读数）。

### Changed / 变更

- **技能升级**：`fe-design-discipline` 升至 `v2.3.0`（铁律第 2 条改为「禁止无替代入口的导航隐藏，首选两层披露，门禁查意图」，验收清单补统计面板四态与 390px 单行读数）、`open-source-release-surface` 升至 `v1.5.0`（`templates/upgrade-prompt.md` 升至 **v2.12**：R10 统计规范收紧——in-flow 仪表组、可删可选读数与禁回流、自愈状态机、host-keyed 防串桶、可选在线人数路线；R3 补部署期内容哈希戳记与两层披露导航，`references/site-and-docs.md` 同步三种允许形态、部署期戳记与统计四条纪律）、`ops-telemetry-and-hygiene` 升至 `v1.1.0`（铁律第 1 条补 in-flow 仪表组、共享域不注入与自愈不清零）。

## 1.2.2 - 2026-12-22

### Added / 新增

- **前端启动态（开机加载动画）规范与第 9 项审计**：`fe-design-discipline` 参考文档新增「启动态三段式：Splash → 骨架屏 → 真实内容」章节（单源片段 + 构建期占位符注入、`MIN_VISIBLE_MS` 最短展示、三通道跳过、满时长无条件交接、rAF 节流兜底定时器、双语阶段文案、`is-leaving` 交接与 `data-booting` 清理、z-index 分层与 flex 居中坑位、7 条 CI 契约清单），反模式清单补充 4 类启动屏反模式（无限干等 logo、以接口就绪为退出条件、splash 与骨架不同构、多入口各写一套）与「无头截图假阳性」两节（`--window-size` 被最小宽度覆盖导致误判横向溢出、动画中途截图误判错位）。随包审计脚本扩充至 **9 项检查**，新增 `boot-splash-contract`（检出启动屏时校验跳过通道、`MIN_VISIBLE_MS >= 1000`、按时间强制交接与收尾移除），坏样本与 `--negative-test` 同步扩至 9/9。
- **全平台安装/更新/卸载与部署发版规范**：`open-source-release-surface` 新增 `references/install-lifecycle-and-release.md`，覆盖 CLI 全局默认与 Raw-Mode TUI、Windows/macOS/Linux 桌面安装包签名与公证、Android/iOS/HarmonyOS 与小程序上架、Web 双托管与容器部署、i18n 与归档留存。

### Changed / 变更

- **技能升级**：`fe-design-discipline` 升至 `v2.2.0`（八条铁律第 4 条重写为「启动态三段式与加载纪律」，审计脚本 8→9 项，触发 Eval 补充开机动画场景并保持 7/7 召回、零误报）；`open-source-release-surface` 参考文档表补充安装生命周期入口。

## 1.2.1 - 2026-12-19

### Added / 新增

- **R7 满血交互式 CLI 全生命周期**：新增 `scripts/lib/cli-ux.mjs`、`scripts/update-plugin.mjs` 与 `scripts/uninstall-plugin.mjs`；无参数 `npx @hongmaple0820/maple-skills` 在 TTY 自动进入带品牌横幅的交互菜单（安装 / 更新 / 诊断发现 / 整理去重 / 安全卸载 / 退出），`install` 补充 `[1/3]`–`[3/3]` 步骤与社群页脚，非 TTY 与 `--json` 保持纯净机器输出，配套 `scripts/cli-ux.test.mjs` 单测并接入 CI。
- **R11 子包产物路径零泄漏审计**：`release-surface-audit.mjs` 新增 `r11-subpackage-hygiene` 核查，扫描 `packages/*/dist` 确保无硬编码本机开发路径。

### Changed / 变更

- **实战经验沉淀**：`maple-dev-playbook` 升至 `v2.3.0`（补充 Windows 并行测试/钩子 `git ETIMEDOUT` 单次 spawn 规避模式与 SemVer Tag 不可变纪律）；`open-source-release-surface` 升至 `v1.3.0`（补充独立子包 `portable` 离线运行时兜底、R7 CLI 全生命周期与首屏 30 秒宿主速查表规范）。

## 1.2.0 - 2026-12-18

### Added / 新增

- **Monorepo 分层与零构建工程手册风双语官网（`packages/` + `apps/` + `site/`）**：采用 Monorepo 三区隔离结构（`packages/agent-skills/`、`apps/workflow-platform/`、`site/`），并将公网静态官网（`site/index.html`、`site/site.css`、`site/site.js`、`site/releases.js`）与平台内部文档物理隔离，支持中英双语切换、浅/深双主题、10 个核心 Skill 目录、Antigravity / Claude Code 与双托管部署指南、`#roadmap` 状态筛选与 GitHub Milestones 只读同步、`<details>` FAQ、`390px` 窄屏兼容、回到顶部与公众号二维码灯箱。
- **企业级后端与全栈运维两大新 Skill**：新增 `enterprise-backend-architect`（多语言分层、四层幂等、防 SQL 注入与 RBAC/多租户、验证码防轰炸、缓存/多数据源、Redis 分布式锁、Outbox/Saga/TCC、微服务韧性、HMAC 开放接口与外部调用加固，配 6 项静态审计与负向自测）与 `ops-telemetry-and-hygiene`（网站/App 全端统计埋点、结构化日志 TraceID 脱敏、RED/USE 告警、生产大表/OSS/Redis/容器清理与 3-2-1 备份恢复演练，配 5 项静态审计与负向自测）。
- **三份开源 README 与路线图/日志**：补齐 `.github/README.md`、`.github/README.zh-CN.md`、`ROADMAP.md` 与 `CHANGELOG.md`，严格分列作者官网与项目官网。
- **npm CLI 分发（`@hongmaple0820/maple-skills`）与 Monorepo CI-First 发版防线（R12）**：在 `packages/agent-skills/` 新增 `package.json`、`bin/maple-skills.mjs`（支持 `install` / `discover` / `health` / `curate` / `list` / `doctor`、`--json`、`--version`、`NO_COLOR`）与双语包文档；`scripts/release.mjs` 与 `release.ps1` 支持 `--mode split|github|npm-only|pack` 与 `--scope`，固化「本地 `npm pack` 预检 → 推 `main` 与 `v<ver>` Tag 触发 CI → `waitCi` 等绿灯 → `verifyGithubReleaseAssets` 核验 `SHA256SUMS.txt` → 执行 `npm publish --access public` → 清理临时 `dist/`」；双托管站点部署（`site/`）支持 GitHub Pages 与 Cloudflare Pages + `setup-secrets` 一键写入。

### Changed / 变更

- **技能升级**：`maple-dev-playbook` 升至 `v2.2.0`（补充 GitHub Pages + Cloudflare 双部署、`setup-secrets` + `release-both` 双端自动联动、CI-First + `SHA256SUMS.txt` 防线与绝对路径脚本交付并去重）；`fe-design-discipline` 升至 `v2.0.0`（补充多端适配、回顶/吸底、防连点锁、骨架屏与前端安全防爬，审计脚本扩充至 8 项检查）；`open-source-release-surface` 升至 `v1.2.0`（模板升级 v2.4 扩充 R12 Secrets 初始化与双端联动，审计脚本新增 `plugin.json` 三方版本校验与 `r12-release-guard` 负向拦截）。

## 1.1.0 - 2026-12-18

### Added / 新增

- 新增 `computer-use-and-e2e` 与 `agentic-workflow-and-swarm` 两项核心 Skill 及各自静态审计脚本，补齐 7 个 Skill 的触发 + 行为双层 Eval。
- 新增 `plugin.json`、`.claude-plugin/plugin.json`、`scripts/install-plugin.mjs`、`scripts/skills-discover.mjs`、`scripts/curate-global-skills.mjs`（支持 `--preset agents|codex|migrated|all`）与 `.github/workflows/ci.yml`。
- 采用双轨 **Maple Skills Community License v2.0**，完成公私分层（`*.local.*` gitignored）与零本机路径泄漏门禁，发布首个 GitHub Release `v1.1.0`。
