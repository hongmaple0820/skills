# 共享联邦层（跨站 UI 注入）与全站外链安全守卫工程沉淀

适用场景：主站 + 多个独立技术栈子站（Next.js / Vite / 零构建静态页 / Tauri 面板混合）共享同一份运行期增强脚本（菜单补齐与描述、外链安全检测、生态互流、轻提示），由单一源文件分发到 13+ 站点。以下 5 组规则来自一次全站菜单翻车与全量回归，直接可抄。

## 1. 单副本分发与版本戳

- **单一源文件**放在主站仓库（`<project-root>/scripts/federation/<layer>.js`），由分发脚本（`sync-federation-kit.mjs` 一类）写入每个子站的 `assets/`、`docs/`、`public/` 对应位置，并同步改写各站 HTML / 构建模板里的 `<script src="...?v=<VER>">`。
- **版本戳只认一个常量**（`ECO_LAYER_VER = 'YYYYMMDDx'`），改脚本必须同步推进；分发脚本要处理「已注入页面缓存戳过期」的分支（旧 `?v=` 原地替换），否则老访客永远拿旧脚本。
- 浏览器缓存很凶：Cloudflare Zone 默认 Browser Cache TTL 4h 会盖过 `_headers` 的 `Cache-Control`，**只能靠 `?v=` 兜底**。
- 共享层必须**零依赖、IIFE、防重复 boot**：`if (window.__MAPLE_ECO_LAYER__) return;`，所有全局副作用挂在单一命名空间（如 `window.MapleEcosystemLayer`）下并暴露测试探针（`linkGuard.check`）。
- **并发工作区纪律**：多会话同时改同一仓库时，只 `git add -- <自己改的文件>`；版本常量被他人推进时以工作副本为准再同步，禁止用旧副本反向覆盖。

## 2. 跨站注入的 7 条纪律（菜单类增强最容易翻车的点）

1. **白名单选择器 + 祖先黑名单**：注入目标用显式列表（`.nav-more-menu, #navDrawerList, #msMasterNavMenu, [class*="megamenu"]`），同时用 `MENU_EXCLUDE_ANCESTOR` 排除页脚、弹窗、提示条、自建浮层（`.ms-fed-foot, .mpe-cross, .mpe-modal, .mpe-mm`）；否则主站链接会被塞进页脚与弹窗，「每站 3 个链接」膨胀成 100+。
2. **幂等判据要可自愈**：判断「是否已注入」必须查直属子节点（`:scope > .xyz-desc`），而不是查挂载标记类或 `a.textContent.includes(...)`。站点重绘、innerHTML 重写后，下一轮 `enhance` 要能自动补回。
3. **兼容宿主 i18n**：站点普遍用 `data-i18n` + `el.textContent = dict[k]` 重写锚点文本，会把注入的小字整段吞掉。正确做法：发现锚点带 `data-i18n` 时，先把原标题文本搬进 `<span class="xxx-nav-title" data-i18n="<key>">`，**移除锚点自身的 `data-i18n`**，再追加描述 span；并监听 `html[lang]` 变化时整树重建标题与描述。
4. **SPA 自愈节流**：`MutationObserver` 监听 `document.body`（`childList + subtree`），回调必须 500ms 去抖 + `try/catch`，否则站点每帧重绘会把脚本拖死（曾出现一轮 1 万+ mutation 与 Playwright `element detached` 超时）。
5. **描述映射要数据驱动**：href 精确表 + 前缀/包含规则 + hash 路由表（`#/library`、`#/models`）+ 自定义属性表（`data-jump="works|friends"`）四层回退；多语言站点描述文案取 `document.documentElement.lang` 前缀。
6. **只注入可见宿主**：`getBoundingClientRect()` 宽高 < 24×12、完全在视口外、`display:none` / `visibility:hidden` / `opacity<0.05` 的容器一律跳过（曾在把按钮注入到 `position:absolute; left:-9999px` 的移动端 header，线上完全不可见）。找不到可见 `nav` 时宁可不注入，不要退而求其次。
7. **宿主自带就别抢**：注入前用「路径键」比对已存在链接（同时归一化裸域与 `www`/子域别名，忽略自己浮层内的链接），已存在则整块移除早先注入的回退菜单，让站点原生菜单生效。
8. **回退菜单的宿主与对齐**：优先迁到真正的可见 `<nav>`（已有 `.mpe-mm` 时发现更好的 `<nav>` 宿主就 `appendChild` 迁移并移除 header 专用类）；只能挂 `<header>` 时加 `mpe-mm-header` 类，用 `display:flex; justify-content:flex-end; width:100%; box-sizing:border-box; padding:6px 16px 8px` 右对齐并限制宽度，避免按钮跑到左上角、浮层拉通栏。
9. **隐藏态强制**：显式 `.mpe-mm-menu[hidden]{display:none!important}`，防止宿主 `display:grid/flex` 覆盖 `hidden` 让菜单常驻展开。
10. **分组头别叠两层**：`ensureGroupHeader` 注入前检查已有 `.nav-more-head, .nav-more-group, .nav-more-label, .mpe-menu-group`，或纯文本匹配 `^(主站精选|Master\s*Picks)$/i` 的直接子元素，命中即整块跳过（多站实测：宿主自带标题与注入标题会并排出现两次）。

## 3. 弹层可用性红线（下拉 / 抽屉 / 弹窗统一）

- **长菜单必须内部滚动**：`max-height: min(72vh, 600px); overflow-y: auto; overscroll-behavior: contain;`，移动端收紧到 `min(64vh, 480px)`，并给 `scrollbar-width: thin`。
- **越出视口的弹层强制贴边**：`rect.left < 4 || rect.right > innerWidth - 4` 时改 `position: fixed!important; left/right: 8px; width: auto; min-width: 0; max-width: none; transform: none;`，并追加类名便于在 resize 时清除内联样式后重算；测量时机放在捕获阶段 `click`/`keydown` 后 ~90ms（等宿主展开动画）。
- **垂直溢出也要 clamp**：`rect.bottom > vh - 8` 时按可用高度设 `max-height: Math.max(180, vh - 8 - Math.max(8, rect.top))` 与 `overflow-y: auto!important`，并打上 `mpe-menu-vfix` 类；`resize` 时同时清掉该类的 `max-height` / `overflow-y` 内联值再重算，不能只处理水平贴边（长菜单在 758px 高视口下曾压住正文与友链卡片）。
- **验证要量在展开态**：`display:none` 下高度为 0，必须展开后量 `rect.bottom <= innerHeight`、`rect.width <= Math.min(420, innerWidth - 16)`、`getComputedStyle(menu).overflowY === 'auto'` 且 `scrollHeight > clientHeight` 时 `scrollTop` 可滚动；同时断言同语义分组标题出现次数 `<= 1`。
- **关闭通道齐全**：`Esc`、点击外部、再次点击触发器、Tab 移出分组。
- **样式统一**：菜单项统一「标题 + 一行小字描述」两行 flex 列；跨站注入的分组加分组头（`主站精选 / Master Picks`），并跳过站点已有的同语义分组头避免重复。

## 4. 全站外链安全守卫（双层：主站组件 + 联邦脚本）

- **拦截点**：`document` 捕获阶段 `click`（`a[href]`）+ 包装 `window.open`，覆盖既有全部脚本外链调用点而无需逐处改调用；同源与自有域名（`*.hongmaple.top`）直接放行；`data-link-guard="skip"`、`download`、`#` 锚点跳过。
- **校验顺序**：协议白名单（仅 http/https，拦 `javascript:`/`data:`/`vbscript:`/`file:`）→ 私有/保留地址段（IPv4/IPv6、`localhost`、`.local`、`169.254.169.254`）→ 启发式（userinfo、IP 直连、Punycode、短链、高风险 TLD、非标端口、超长 URL）→ 服务端 DNS 解析防 SSRF + 最多 3 跳逐跳校验的重定向跟随 + 6s 超时 → 风险等级 `safe | suspicious | dangerous | unreachable`。
- **异步检测不能丢点击**：`window.open` 必须**同步先开占位页**（`about:blank`），检测通过后改 `location.href`，否则浏览器弹窗拦截会让「安全链接点了没反应」。
- **服务不可用要降级不误杀**：API 超时/断网时退回本地启发式，风险链接仍弹窗、普通外链放行。
- **风险弹窗**：列原因（中英双语），按钮「取消 / 我已知晓风险，仍然打开」，移动端 390 宽实测弹框宽 ≤ `innerWidth - 24` 且按钮不换行溢出；多语言站点按 `html[lang]` 切文案。
- 服务端接口配套：单 IP 限流 + 内存缓存 10min + 开放 CORS（子站跨域调用），`runtime = 'nodejs'`。

## 5. 验收与部署（Playwright + 多云通道）

**Playwright 审计（本地先起 `node:http` 静态服务指向各站构建目录）**

- 执行前清环境变量：`NODE_OPTIONS= node audit.mjs`，否则沙箱注入的 `NODE_OPTIONS` 会让脚本起不来；浏览器用 `chromium.launch({ channel: 'msedge', headless: true })`。
- 断言指标：`layer=true`（脚本加载）、`guard=true`（守卫已装）、每菜单 `masterLinks`（期望 3，站点自带完整导航则为 0）、`descCount ≈ linkCount`、`maxHeight`、`overflow-y:auto`、`scrollHeight > clientHeight` 时 `scroll===true`、`rect` 是否在视口内（`inX/inY`）、`documentElement.scrollWidth - innerWidth`。
- **隐藏菜单不要直接量**：`display:none` 时 `h=0`，必须临时强制显示（或先点击触发器展开）再量真实高度；同一次鼠标点击要留意站点自身的「hover 即展开、点击不反向关闭」设计，别把有意的 hover 行为误判为 bug。
- 主站/首页常见坑：首屏 3s 后有公告/推荐弹窗（`div.fixed.inset-0`）遮挡导航，脚本要先点关闭再测；主站导航根节点是 `<nav>` 而非 `<header>`；滚动容器常常是内层 `overflow-y:auto` 子元素而不是外壳。
- 线上终检脚本按站打印一行摘要（`layer / guard / master / descs / overX` + 每个菜单的 `id/links/inj/desc/h/oy/maxH/scroll/cls`），一眼能看出哪站回归。

**部署通道选择（同一生态多套时先认清入口）**

| 站点形态 | 发布通道 |
| :--- | :--- |
| 静态站带 `deploy:cloudflare` | `npm run deploy:cloudflare` |
| 只有 `deploy-site.mjs` | `node scripts/deploy-site.mjs --target cloudflare` |
| 无 `deploy:cloudflare` 的旧站 | `npm run deploy:site` |
| `deploy:cf` 用 `/user/tokens/verify` 校验而本机只有 `wrangler` OAuth token（报 `1000: Invalid API Token`） | 直接用 `npx --no-install wrangler pages deploy <dir> --project-name <name> --branch master --commit-dirty=true` |
| Workers Static Assets | `wrangler deploy --config .wrangler.assets.toml` |
| GitHub Pages（或插件只能推 main 触发 Pages） | 提交并推 `main`，等 Pages 构建；若只有 main 分支可部署，把联邦资产单独移植成一次 main 提交 |
| Cloudflare 直传 | 从 `wrangler` OAuth 配置读 `oauth_token` 注入 `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID`，并清空 `NODE_OPTIONS` |

- 部署日志出现 `DNS CNAME 自动写入跳过（Authentication error）` 通常是 token 缺 `dns:edit`；域名早已绑定则不影响，用 HTTPS 200 复核即可。
- 无 CLI 发布通道的平台（如托管在第三方建站平台的游戏站）只能推送代码并在交付里明确写「线上未部署」。

**发版后回归顺序**：线上脚本特征串 grep（新函数名必须每站出现）→ 线上页面级审计（菜单 / 守卫 / 互流）→ 主站功能回归（赞助商分级、提示词库条数与筛选、资讯小字、后台登录闸门、`/api/link-safety` 三用例、外链守卫危险弹窗桌面与移动各一次）→ 更新工作日志。
