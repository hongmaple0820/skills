# 多端应用构建、五通道发版上线与数据可观测性

## 1. 多端应用构建矩阵（Shared Kernel + Thin Adapters）

所有端共享同一份版本号（根 `package.json`）、状态机、门禁与文档源：

| 多端形态 | 技术与构建方式 | 关键约束与安全校验 | 参考路径 |
| :--- | :--- | :--- | :--- |
| **跨宿主 Agent 插件** | 单一 `SharedKernel` + `exportHostBundles` 一键导出 10 宿主离线包与市场清单 | 元数据齐全（author/homepage/repository/license）；原生模块校核 `NODE_MODULE_VERSION` ABI | `scale-engine\scripts\release\build-platform-plugins.mjs`、`dsh-plugin-pack\packages\dsh-agent-pack\lib\adapters.js` |
| **Web / MCP App 统一面板** | Vite 6 分包或单文件零外链 HTML（同时供浏览器 HTTP 与 SEP-1865 MCP App 内嵌） | 无外部 CDN 断链风险；390px 窄屏无横向溢出且顶部导航不可 `display:none`；SW 采用用户确认 `SKIP_WAITING` 激活 | `scale-engine\scripts\release\build-mcp-app.mjs`、`MapleSky\public\sw.js`、`src\modules\app-updater.js` |
| **Windows / macOS 桌面端** | Rust + WebView2 原生轻壳（`magpie-hud`）或 Tauri 2（`MapleSky`、`maple-os`） | 透明窗用 `MouseLease` 穿透租约防卡鼠标；私有仓 `macos-latest` + `rust-cache@v2` 产出双架构 `.dmg` + `SHA256SUMS-macos.txt` | `magpie-plugin-pack\plugins\magpie-hud\desktop-rust`、`MapleSky\src-tauri`、`.github\workflows\release-desktop.yml` |
| **Android / iOS 移动端** | Capacitor 7（`build-android.mjs` 自动寻 JDK 21/17 + 阿里云镜像 + 直接起 `java.exe` 防 `cmd.exe` 截断 `=`）或 Flutter/Kotlin | 闭源 iOS 走私有仓 Actions + Base64 Secrets 签发推 TestFlight，源码零暴露 | `MapleSky\scripts\build-android.mjs`、`scripts\sync-native-version.mjs` |
| **9 平台离线整包** | Node 跨平台打包产出 ZIP + 确定性 `manifest.json` + `SHA256SUMS.txt` + `install.ps1`/`install.sh` | 安装器转发统一 Node CLI（TTY 品牌横幅、`--yes`/`--json` 纯机器输出）；升级支持 Ed25519 验签与原子回滚 | `magpie-plugin-pack\scripts\pack-offline.mjs`、`memloom\docs\RELEASE.md` |

## 2. 发版三条铁律与五种通道对照

### 三条铁律
1. **链接与身份不变**：平台只认 `.wbapp_<appId>.genie` + `.workbuddy/applications.yaml` 的 `appId` 或固定 Cloudflare Pages 项目名；换机只改 `localDir`，绝不动 `appId` 或新建项目名绕错。
2. **门禁前置、先预演后实发**：必过「语法/类型/全量测试 → `docs:health` + 负向自测 → 版本三方一致（`package.json == docs/releases.js#current == CHANGELOG.md` 最新段与日期） → `npm audit --omit=dev --audit-level=high` → `npm pack` 泄露检查 → `--dry-run`」。
3. **双通道顺序与回滚预案**：先通道 A（WorkBuddy，发后核对 `shareLink` 且确认 `index.html` 无 `data-page-node-id` 注入，有则 `git checkout -- index.html`），再通道 B（Cloudflare Pages）；故障时 A 通道按稳定提交覆盖原 `appId`，B 通道用 `wrangler pages deployment rollback`。

### 五种发版通道

| 通道形态 | 适用项目 | 核心入口与自动化特性 |
| :--- | :--- | :--- |
| **A. npm + GitHub/Gitee + Pages** | `scale-engine`、`magpie-plugin-pack`、`dsh-plugin-pack`、`memloom` | `release.cmd/ps1/sh` / `local-release.ps1`；显式 `--registry=https://registry.npmjs.org/`；自动同步 Gitee Release + `post-publish-smoke.mjs` |
| **B. 双通道静态 / 边缘托管** | `MapleSky`、`ai-game-box` | `npm run build && npm run preflight` → 通道 A（`serve-dist.mjs` 监听 `$PORT` 强制重建 `dist/`）→ `deploy-cf-pages.mjs`（自动继承 Windows 系统代理 + `NODE_USE_ENV_PROXY=1` 复用连接池 + `HEAD /robots.txt` 预热 + 并发 8，26 项约 1.7s 验收） |
| **C. 闭源云端编译 + 站内直链** | `MapleSky`（方案 A） | 本地编 Win/Android → 推私有仓 Tag 编 macOS `.dmg` → `gh release download` 校验 SHA-256 → 落 `public/downloads/`（单文件 `< 25 MiB`，超限切 R2）→ `deploy:cf` |
| **D. 自建服务器部署** | `maple-strike`、`ai-social-media` | 遵循项目 `DEPLOY.md` + `verify.mjs` |
| **E. 本地测试 / 生产隔离灰度** | 推理 / 语音控制台等本地服务 | 独立测试端口部署验证，生产端口默认不动 |

## 3. 数据统计三方案与运行时可观测性

所有统计遵循「**实测驱动、严禁写死或本地自增伪造、离线/拦截静默降级、不残留 Loading**」：

| 方案 | 代表技术 | 分工 | 关键约束 |
| :--- | :--- | :--- | :--- |
| **① 专业统计服务** | 51.la 等正规厂商 | 只采集，后台看报 | 官方域名 + `try/catch` + SDK 校验，拦截静默降级 |
| **② 公共计数接口** | Vercount（兼容不蒜子 id） | 只展示（前端查 PV/UV） | 主备端点降级（`events.vercount.one` → `cn.vercount.one`），双失败显示 `—`；与 ① 数字不互通，文档禁止混称 |
| **③ 同源第一方接口（推荐）** | CF Pages Functions + D1（`MapleSky/functions/api/stats.js` + `migrations/0001_site_stats.sql`） | 采集 + 展示一体 | 零第三方 `<script>`、匿名加盐 SHA-256 按日去重不写 Cookie、支持历史基数种子；未绑 D1 降级内存计数，离线/桌面端静默隐藏整个组件 |

- **研发与运行时可观测性**：性能基线（`scale-engine\performance-trend.csv`、`docs\PERFORMANCE_BASELINE.md`、`scripts\performance\wave3-benchmark.mjs`）、提示词遥测（`src\prompts\PromptTelemetryStore.ts`）、运行时证据与评估（`docs\RUNTIME_EVIDENCE.md`、`docs\WORKFLOW_EVAL.md`）、官网路线图 `#milestoneSync`（公开 GitHub REST API 只读镜像，无 token、不伪造）。
