# 多端应用构建、五通道发版上线与数据可观测性

## 1. 多端应用构建矩阵（Shared Kernel + Thin Adapters）

所有端共享同一份版本号（根 `package.json`）、状态机、门禁与文档源：

| 多端形态 | 技术与构建方式 | 关键约束与安全校验 | 参考路径 |
| :--- | :--- | :--- | :--- |
| **跨宿主 Agent 插件** | 单一 `SharedKernel` + `exportHostBundles` 一键导出 10 宿主离线包与市场清单 | 元数据齐全（author/homepage/repository/license）；原生模块校核 `NODE_MODULE_VERSION` ABI | `scale-engine\scripts\release\build-platform-plugins.mjs`、`dsh-plugin-pack\packages\dsh-agent-pack\lib\adapters.js` |
| **Web / MCP App 统一面板** | Vite 6 分包或单文件零外链 HTML（同时供浏览器 HTTP 与 SEP-1865 MCP App 内嵌） | 无外部 CDN 断链风险；390px 窄屏无横向溢出且顶部导航不可 `display:none`；SW 采用用户确认 `SKIP_WAITING` 激活 | `scale-engine\scripts\release\build-mcp-app.mjs`、`MapleSky\public\sw.js`、`src\modules\app-updater.js` |
| **Windows / macOS 桌面端** | Rust + WebView2 原生轻壳（`magpie-hud`）或 Tauri 2（`MapleSky`、`maple-os`） | 透明窗用 `MouseLease` 穿透租约防卡鼠标；私有仓 `macos-latest` + `rust-cache@v2` 产出双架构 `.dmg` + `SHA256SUMS-macos.txt` | `magpie-plugin-pack\plugins\magpie-hud\desktop-rust`、`MapleSky\src-tauri`、`.github\workflows\release-desktop.yml` |
| **Android / iOS 移动端** | Capacitor 7（`build-android.mjs` 自动寻 JDK 21/17 + 阿里云镜像 + 直接起 `java.exe` 防 `cmd.exe` 截断 `=`）或 Flutter/Kotlin | 闭源 iOS 走私有仓 Actions + Base64 Secrets 签发推 TestFlight，源码零暴露 | `MapleSky\scripts\build-android.mjs`、`scripts\sync-native-version.mjs` |
| **9 平台离线整包** | Node 跨平台打包产出 ZIP + 确定性 `manifest.json` + `SHA256SUMS.txt` / `BUNDLE-SHA256SUMS.txt` + `install.ps1`/`install.sh` | 安装器转发统一 Node CLI（TTY 品牌横幅、`--yes`/`--json` 纯机器输出）；按 `BUNDLE-SHA256SUMS.txt` / `manifest.json` 逐文件核对大小与 SHA-256，支持 Ed25519 验签与原子回滚 | `magpie-plugin-pack/scripts/pack-offline.mjs`、`memloom/docs/RELEASE.md` |

## 2. 发版三条铁律与五种通道对照

> 若同目录存在 `release-and-multiplatform.local.md`（本机私有扩展，已 `.gitignore`），执行本地通道发布与绑定核查时请一并加载。

### 三条铁律
1. **链接与身份不变**：平台只认既有绑定元数据与固定托管项目名；换机只改本地目录映射，绝不动绑定标识或新建项目名绕错。
2. **门禁前置、先预演后实发**：必过「语法/类型/全量测试 → `docs:health` + 负向自测 → 版本三方一致（`package.json == docs/releases.js#current == CHANGELOG.md` 最新段与日期） → `npm audit --omit=dev --audit-level=high` → `npm pack` 泄露检查 → `--dry-run`」。
3. **双通道顺序与回滚预案**：先通道 A（托管预览，发后核对分享链接并确认 `index.html` 无平台注入属性 `data-page-node-id`，有则 `git checkout -- index.html`），再通道 B（Cloudflare Pages）；故障时 A 通道按稳定提交覆盖原绑定，B 通道用 `wrangler pages deployment rollback`。

### 五种发版通道

| 通道形态 | 适用类型 | 核心入口与自动化特性 |
| :--- | :--- | :--- |
| **A. npm + GitHub/Gitee + Pages** | 开源 CLI / SDK / 插件包 | `release.cmd/ps1/sh` / `local-release.ps1`；显式 `--registry=https://registry.npmjs.org/`；自动同步 Gitee Release + `post-publish-smoke.mjs` |
| **B. 双通道静态 / 边缘托管** | 静态站 / SPA 前端 | `npm run build && npm run preflight` → 通道 A（`serve-dist.mjs` 监听 `$PORT` 强制重建 `dist/`）→ `deploy-cf-pages.mjs`（自动继承系统代理 + `NODE_USE_ENV_PROXY=1` 复用连接池 + `HEAD /robots.txt` 预热 + 并发 8 验收） |
| **C. 闭源云端编译 + 站内直链** | 跨端闭源桌面/移动应用 | 本地编 Win/Android → 推私有仓 Tag 编 macOS `.dmg` → `gh release download` 校验 SHA-256 → 落 `public/downloads/`（单文件 `< 25 MiB`，超限切 R2）→ `deploy:cf` |
| **D. 自建服务器部署** | 独立 Node/Python 服务 | 遵循项目 `DEPLOY.md` + `verify.mjs` |
| **E. 本地测试 / 生产隔离灰度** | 推理 / 语音控制台等本地服务 | 独立测试端口部署验证，生产端口默认不动 |

### 线上验收与故障止损速查
- **线上验收标准**：全端点 `200` 且 `Content-Type` 正确；`index.html` 与本地 SHA-256 逐字一致；首屏计数等于本地数据总数；带鉴权的站点未传凭据返回 `403` 属正常。
- **常见故障止损**：

| 故障现象 | 标准处置 |
| :--- | :--- |
| 返回新链接 / 新鉴权码 | 立即停止分发 → 下架误建应用 → 恢复绑定元数据 → 从项目根重发并核对链接 |
| `SITES_START_FAILED` / 端口未监听 | 保持 `start` 入口监听 `$PORT` + `0.0.0.0`（如 `serve-dist.mjs`），不切回 dev server |
| `SITES_INSTALL_FAILED` / `EALLOWREMOTE` | 将 lockfile 的 `resolved` 换回 `registry.npmjs.org`（保持 integrity 不变） |
| 发布成功但线上仍是旧内容 | 沙箱复用旧产物；强制重建 `dist/` + 在线 Hash 比对 |
| 上传体积 413 / CF 代理 `ECONNRESET` | 原生大缓存临时 `mv` 出项目根再移回；代理环境保留 `HTTPS_PROXY` 并走 3 次重试 |

## 3. 数据统计三方案与运行时可观测性

所有统计遵循「**实测驱动、严禁写死或本地自增伪造、离线/拦截静默降级、不残留 Loading**」：

| 方案 | 代表技术 | 分工 | 关键约束 |
| :--- | :--- | :--- | :--- |
| **① 专业统计服务** | 51.la 等正规厂商 | 只采集，后台看报 | 官方域名 + `try/catch` + SDK 校验，拦截静默降级 |
| **② 公共计数接口** | Vercount（兼容不蒜子 id） | 只展示（前端查 PV/UV） | 主备端点降级（`events.vercount.one` → `cn.vercount.one`），双失败显示 `—`；与 ① 数字不互通，文档禁止混称 |
| **③ 同源第一方接口（推荐）** | CF Pages Functions + D1（`MapleSky/functions/api/stats.js` + `migrations/0001_site_stats.sql`） | 采集 + 展示一体 | 零第三方 `<script>`、匿名加盐 SHA-256 按日去重不写 Cookie、支持历史基数种子；未绑 D1 降级内存计数，离线/桌面端静默隐藏整个组件 |

- **研发与运行时可观测性**：性能基线（`scale-engine\performance-trend.csv`、`docs\PERFORMANCE_BASELINE.md`、`scripts\performance\wave3-benchmark.mjs`）、提示词遥测（`src\prompts\PromptTelemetryStore.ts`）、运行时证据与评估（`docs\RUNTIME_EVIDENCE.md`、`docs\WORKFLOW_EVAL.md`）、官网路线图 `#milestoneSync`（公开 GitHub REST API 只读镜像，无 token、不伪造）。
