# 多端应用构建、五通道发版上线与数据可观测性

## 1. 多端应用构建矩阵（Shared Kernel + Thin Adapters）

所有端共享同一份版本号（根 `package.json`）、状态机、门禁与文档源：

| 多端形态 | 技术与构建方式 | 关键约束与安全校验 | 参考路径 |
| :--- | :--- | :--- | :--- |
| **跨宿主 Agent 插件** | 单一 `SharedKernel` + `exportHostBundles` 一键导出 10 宿主离线包与市场清单 | 元数据齐全（author/homepage/repository/license）；原生模块校核 `NODE_MODULE_VERSION` ABI | `scale-engine\scripts\release\build-platform-plugins.mjs`、`dsh-plugin-pack\packages\dsh-agent-pack\lib\adapters.js` |
| **Web / MCP App 统一面板** | Vite 6 分包或单文件零外链 HTML（同时供浏览器 HTTP 与 SEP-1865 MCP App 内嵌） | 无外部 CDN 断链风险；390px 窄屏无横向溢出且顶部导航不可 `display:none`；SW 采用用户确认 `SKIP_WAITING` 激活 | `scale-engine\scripts\release\build-mcp-app.mjs`、`MapleSky\public\sw.js`、`src\modules\app-updater.js` |
| **Windows / macOS 桌面端** | Rust + WebView2 原生轻壳（`magpie-hud`）或 Tauri 2（`MapleSky`、`maple-os`） | 透明窗用 `MouseLease` 穿透租约防卡鼠标；Windows NSIS 显式配置中文字体（`Microsoft YaHei UI 9pt`）与高 DPI 感知；私有仓 `macos-latest` + `rust-cache@v2` 产出双架构 `.dmg` + `SHA256SUMS-macos.txt`；归档核验 PE 头 `MZ`、字节数与 `SHA256SUMS.txt` | `magpie-plugin-pack\plugins\magpie-hud\desktop-rust`、`MapleSky\src-tauri`、`.github\workflows\release-desktop.yml` |
| **桌面打包前四道硬门禁** | `prepare-desktop-bundle.mjs` + 通用门禁模板 `scripts/desktop-prepack-gate.mjs`（在 `makensis` / Tauri 打包前阻断） | ① **种子库清洗**：保留系统预置，清空开发机草稿/失效资产/旧任务并执行 `PRAGMA wal_checkpoint(TRUNCATE)` + `VACUUM`（零 `-wal`/`-shm` 残留、合法 SQLite 3 头、禁 `custom.db`）；② **符号链接解引用 + 零残留断言**（防 NSIS 跳过 symlink 丢 `sharp`）；③ **打包内真烟测**：内置 `node.exe`（PE `MZ` 头 + `-v`）、`ffmpeg.exe -version` 与 `sharp` 1×1 PNG 真实缩放（`SHARP_SMOKE_OK:1`）；④ **瘦身黑名单**（排 `.git`/`.env`/`local-settings.json`/`docs`/`tests`）+ **NTFS 冒号/0 字节分片扫描** + 可选 `--max-bundle-mib` 上限 | `scripts/desktop-prepack-gate.mjs`、`<project-root>/scripts/prepare-desktop-bundle.mjs` |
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

### 四阶段工程交付硬卡点矩阵

| 阶段 | 核心门禁 | 通过标准 |
| :--- | :--- | :--- |
| **开发提交前** | 类型检查（`tsc --noEmit`）+ 平台 LSP 静态扫描 + `node --check` + 关键路径回归 | 0 Type/LSP 错误、核心链路与控制台零异常 |
| **多端构建期** | 全目标端生产打包 + 平台红线（CF 单文件 `<25 MiB` / 小程序主包 / 桌面四门禁） | 全部目标端退出码 0、产物齐全且不超限、零冒号分片/零 symlink 残留 |
| **部署发布期** | 鉴权与配置校验 + Preview 并发边界验收（CORS/400/实时帧/SEO/直链） | 验收项 100% 通过、无 5xx 或 CORS 缺失 |
| **发版收尾** | 全端版本号对齐 + Changelog + 附注 Git Tag（`ls-remote` 复核）+ `SHA256SUMS.txt` | 线上 `version.json`、安装包与仓库 Tag 一致且可精确回滚 |

### 线上验收与故障止损速查
- **线上边界验收标准（不只看首页 200）**：并发覆盖 `OPTIONS` 预检与 CORS 头、缺参时 `400` 容错、实时数据接口有效帧数与字段、SEO/PWA 元数据文件、二进制安装包直链 `HEAD` 可达性与 `Content-Type`；`index.html` 与本地 SHA-256 逐字一致；带鉴权站点未传凭据返回 `403` 属正常。
- **可回滚发版节奏**：代码验真 → 同步版本元数据与 Changelog → 打附注 Release Tag → 部署 Preview 地址全项自动验收 → 确认正式域名生效。
- **常见故障止损**：

| 故障现象 | 标准处置 |
| :--- | :--- |
| 返回新链接 / 新鉴权码 | 立即停止分发 → 下架误建应用 → 恢复绑定元数据 → 从项目根重发并核对链接 |
| `SITES_START_FAILED` / 端口未监听 | 保持 `start` 入口监听 `$PORT` + `0.0.0.0`（如 `serve-dist.mjs`），不切回 dev server |
| `SITES_INSTALL_FAILED` / `EALLOWREMOTE` | 将 lockfile 的 `resolved` 换回 `registry.npmjs.org`（保持 integrity 不变） |
| 发布成功但线上仍是旧内容 | 沙箱复用旧产物；强制重建 `dist/` + 在线 Hash 比对 |
| 上传体积 413 / CF 代理 `ECONNRESET` | 原生大缓存临时 `mv` 出项目根再移回；代理环境保留 `HTTPS_PROXY` 并走 3 次重试 |

### 2.3 双部署方式规范（GitHub 托管 vs Cloudflare 直接部署 + 自定义域名）

所有静态官网 / 文档站 / SPA 均须通过统一部署脚本（如 `deploy-site.ps1` + `scripts/deploy-site.mjs`）支持两种托管通道与双端联动模式（`--target github-pages|cloudflare|both`），并支持 `--dry-run` 预演与部署后 HTTPS 200 验证：

| 部署方式 | 适用场景 | 标准化执行流与自定义域名契约 |
| :--- | :--- | :--- |
| **GitHub Pages 托管** | 零构建 `docs/` 静态官网、开源项目默认主站 | 通过 `.github/workflows/pages.yml`（`actions/upload-pages-artifact` + `actions/deploy-pages@v4`）发布 `docs/`；若绑定自定义域名，在发布目录放置单行 `CNAME` 并启用 Enforce HTTPS；推送后校验目标 URL HTTP 200 + 新版特征串 |
| **Cloudflare 直接部署 + 自定义域名** | 全球边缘加速、独立自定义域名（如 `<sub.domain.tld>`）、带 Functions 边缘统计 | **工具选择红线**：项目根**无** `wrangler.toml`/`wrangler.jsonc` 时默认使用 **`cf` CLI**，仅当项目已存在 Wrangler 配置文件时才用 `wrangler`；直接上传构建/静态目录 → 绑定自定义域名与 DNS CNAME（Proxy On，SSL `Full (strict)`）→ 发布后 `curl`/GET 自定义域名核验 HTTPS 200、资源 `Content-Type` 与页面 Hash 一致，异常用版本回滚命令即时回退 |

**双端自动联动（`push main` + `<project-root>/scripts/release-both.cmd` / `deploy-site.ps1 -Target both`）**：推送 `main` 分支（触发 `.github/workflows/deploy-cloudflare-pages.yml` 与 `.github/workflows/pages.yml`）或执行 `<project-root>/scripts/release-both.cmd` 时，同时更新 **Cloudflare Pages 自定义域名主站** 与 **GitHub Pages 镜像**；Secrets 初始化后必须在 GitHub Actions 中核验 `Deploy to Cloudflare Pages` 真实执行并成功，而不是输出「跳过部署」提示。

### 2.4 双通道 / 分拆发版防线（CI-First + `SHA256SUMS.txt` 资产核验 + 自动化单测）

凡是存在原生/多平台云端构建资产、插件包或 GitHub Release + npm 联动发布的项目，发版脚本（`scripts/release.mjs` + `release.ps1` + `scripts/release.test.mjs`）**必须固化以下防线**，彻底消灭「npm 已发、GitHub Release 还没生成导致用户 404」的时间窗口：

1. **顺序反转（早失败 + CI-First）**：
   - 先在本地运行健康检查/单测（除非显式 `--skip-tests`），并打包轻量本地产物做体积上限与白名单预检；
   - 再推分支（`main`/`master`）与版本标签（`<prefix>v<ver>` 或 `v<ver>`）触发 GitHub Actions 云端多平台构建与 Release 发布；
   - **默认等待 CI（`waitCi`）**：`split` 与 `github` 模式默认 `waitCi = true`（仅 `pack` 本地模式默认为 `false`）；若未安装/未授权 `gh` CLI，直接**拒绝盲发 npm** 并输出排查指引（仅当应急明确传入 `--no-wait-ci` / `-NoWaitCi` 时允许跳过）。
2. **发布前强制核验 `SHA256SUMS.txt`（`verifyGithubReleaseAssets`）**：
   - CI 绿灯后自动拉取目标 GitHub Release 的 `SHA256SUMS.txt`；
   - 逐项核对 `REQUIRED_RELEASE_ASSETS` 全部必需产物存在且摘要格式合法，**缺失任一项或 HTTP 404 立刻阻断发 npm**（仅当显式传入 `--skip-release-verify` / `-SkipReleaseVerify` 作为应急开关时才可绕过）；
   - 全部资产核验通过后，再执行 `npm publish`（或次级通道发布），并在 `finally` 中清理临时 `dist/` 目录。
   - **SemVer Tag 不可变纪律**：`vX.Y.Z` 标签一旦推送远端或已关联 GitHub Release，新提交落地后**严禁覆盖/移动旧标签**，必须递增补丁版本 `vX.Y.Z+1` 并同步刷新文档/清单/伴生包后走全新原子发布。
3. **PowerShell 入口与自动化单测契约**：
   - 根 `release.ps1` 同步暴露 `-Mode`、`-DryRun`、`-SkipTests`、`-NoWaitCi`、`-SkipReleaseVerify`（并在脚本头部注释明确默认等待 CI 与释放核验行为）；
   - `scripts/release.test.mjs` 使用零依赖 `node --test` 覆盖：`github`/`split`/`pack` 的 `waitCi` 默认值、`--no-wait-ci` / `--skip-release-verify` 解析，以及 `verifyGithubReleaseAssets` 的全量通过、缺项拦截与 HTTP 404 拦截。

### 2.5 一键脚本绝对路径交付规范

- 面向用户汇报或交付「一键发版 / 一键部署 / 一键体检」命令时，**必须展开真实完整的脚本绝对路径**（如 `powershell -NoProfile -ExecutionPolicy Bypass -File "<project-root-expanded>\release.ps1"` 或 `node "<project-root-expanded>\scripts\release.mjs"`），让用户在任意工作目录可直接复制执行，避免「找不到脚本」；
- 仓库内可公开提交的 Markdown、代码与配置依然严格使用 `<project-root>` 等逻辑占位符，确保零本机路径泄漏门禁通过。

### 2.6 GitHub Actions Cloudflare Secrets 一键初始化（`setup-secrets` 规范）

当项目需要通过 GitHub Actions 在 `push main` 或手动工作流时自动部署 Cloudflare Pages，仓库需配备 `<project-root>/scripts/setup-secrets.mjs` + `<project-root>/scripts/setup-secrets.cmd` + `<project-root>/scripts/setup-secrets.test.mjs`，把繁琐的配置压缩为用户「点一次创建 Token + 粘贴一次」：

- **为何保留这 1 步手工创建 Token**：`wrangler` OAuth 登录授权不包含「Create API Token」权限，脚本无法代用户生成 Cloudflare API Token；用户只需在 Cloudflare 控制台创建并粘贴一次，其余步骤全自动完成。
- **Cloudflare Custom API Token 最小权限清单**（Cloudflare 控制台 → My Profile → API Tokens → Create Token → Create Custom Token）：
  - **必需权限**：`Account → Cloudflare Pages → Edit`、`Account → Account Settings → Read`，`Account resources` 选择目标账号；
  - **可选权限**（需要脚本自动管理子域名 DNS / 自定义域名绑定时勾选）：`Zone → DNS → Edit`、`Zone → Zone → Read`，`Zone resources` 选择目标根域名（如 `<domain.tld>`）。
- **标准化自动化流程（`<project-root>/scripts/setup-secrets.mjs` + `<project-root>/scripts/setup-secrets.cmd`）**：
  1. **读取并核验本机 GitHub 凭据**：通过本机 Git Credential Manager（`git credential fill` 匹配 `https://github.com`，回退 `gh auth token`）获取授权，向 GitHub API 核验当前账号具备目标仓库 `admin` 权限；
  2. **隐藏输入 Cloudflare API Token**：终端隐藏/掩码输入（无回显），严禁通过 `argv` 传参或明文写盘；
  3. **校验 Token 并自动获取 Account ID**：调用 Cloudflare `/user/tokens/verify` 与 `/accounts` 校验 Token 有效性并自动提取 `Account ID`（多账号时支持 `--account-id` 精确指定）；
  4. **PyNaCl 公钥加密写入仓库 Secrets**：拉取仓库 GitHub Actions 公钥，通过探针依次定位带 `nacl.public` 的 Python 解释器（如 `py -3.12` / `py -3` / `python3` / `python`），经 **`stdin` JSON** 传入明文并用 `SealedBox` 加密后，写入仓库 Secrets `CLOUDFLARE_API_TOKEN` 与 `CLOUDFLARE_ACCOUNT_ID`；
  5. **自动触发部署工作流**：立即触发 `Deploy to Cloudflare Pages` 工作流（`workflow_dispatch`）并打印状态确认；
  6. **强制 `--dry-run` 预演**：本地必测 `setup-secrets --dry-run`，确认 GitHub API 可达、仓库 admin 权限与 Actions 公钥获取成功、两项 Secret 加密成功且**未向远端上传任何内容**。
- **初始化后验收**：前往 GitHub 仓库 Actions 页面，确认 `Deploy to Cloudflare Pages` 真实运行记录成功（而不是之前的「跳过部署」提示），且 Cloudflare Pages 自定义域名主站与 GitHub Pages 镜像双端均返回 HTTP 200。

### 2.7 私有仓 macOS / iOS 云端编译额度耗尽与多渠道替代方案

GitHub Free 私有仓每月仅含 `2,000` 标准分钟，而 `macos-latest` 按 **10 倍计费**（折合每月约 `200` 分钟真实 macOS 构建时长）。高频发版触发 `recent account payments have failed or your spending limit needs to be increased` 时，按以下 5 套方案分级处置：

| 方案 | 私有仓 macOS 额度 / 成本 | 改造量 | 适用场景与关键约束 |
| :--- | :--- | :--- | :--- |
| **1. 临时切 Public 构建窗口（应急最快）** | **无限免费**（Public 仓 Actions 免费） | **零代码改动** | **仅限已通过零密钥自检的仓库**；切换 → `gh run rerun` → 产物归档后**第一时间切回 Private** 并复核可见性；若因账号全局账单风控仍被拒，10 秒内立即切回 Private |
| **2. 共享构建中枢私有仓（Shared Build Hub）** | 独立账号约 **200 分钟/月** | 低（写 `workflow_dispatch`） | 中枢仓仅存构建流水线，通过目标仓只读 Fine-Grained PAT（`Contents: Read`）临时拉码编译并回传 Release；遵守平台条款，仅限独立协作/组织账号 |
| **3. Codemagic（第三方免费首选）** | **500 分钟/月**（Apple Silicon M2，不乘 10x） | 中（新增 `codemagic.yaml`） | 免费额度为 GitHub 私有仓的 **2.5 倍**；直连私有 GitHub 仓，支持 Tauri Rust + Capacitor iOS 与自动回传 GitHub Release |
| **4. CircleCI（第三方备选）** | 30,000 Credits/月（约 **400–600 分钟**） | 中（新增 `.circleci/config.yml`） | 私有仓友好、Rust 缓存较快，适合作为 Codemagic 备份通道 |
| **5. GitHub 小额 Spending Limit / Mac Self-Hosted Runner** | 官方按量约 `$0.06–$0.08/分钟`（设 `$5/月` 上限）；自建 Mac 无限免费 | 零改动 / 挂 Runner | 单次双架构 macOS + iOS 约 12–18 分钟（成本 `< $1.5`）；手头有闲置 Mac 时挂 Self-Hosted Runner 1–2 分钟即可出包 |

**临时切 Public 打包标准安全操作（严格 4 步，严禁漏回切）**：
1. **切前安全门禁**：先跑 `npm run preflight`（明文密钥 0 命中）并核对 `git ls-files` 无 `.env`、证书、Cookie 或未脱敏凭据；确认 `gh secret list` 无未保护泄漏面（GitHub Secrets 本身对公网不可见）。
2. **切公网并重跑**：`gh repo edit <owner>/<repo> --visibility public --accept-visibility-change-consequences`，随即 `gh run rerun <run_id>` 并静待 10–15 秒核对状态已进入 `queued`/`in_progress`。
3. **追踪并拉取产物**：轮询 `gh run list` 至全部 `completed/success`，核验 Release 资产与 `SHA256SUMS` 齐全。
4. **强制回切 Private 并验真**：无论构建成功或失败，必须立即执行 `gh repo edit <owner>/<repo> --visibility private --accept-visibility-change-consequences`，并用 `gh repo view <owner>/<repo> --json visibility,isPrivate` 确认返回 `PRIVATE / true` 后才算收尾。

## 3. 数据统计三方案与运行时可观测性

所有统计遵循「**实测驱动、严禁写死或本地自增伪造、离线/拦截静默降级、不残留 Loading**」：

| 方案 | 代表技术 | 分工 | 关键约束 |
| :--- | :--- | :--- | :--- |
| **① 专业统计服务** | 51.la 等正规厂商 | 只采集，后台看报 | 官方域名 + `try/catch` + SDK 校验，拦截静默降级 |
| **② 公共计数接口** | Vercount（兼容不蒜子 id） | 只展示（前端查 PV/UV） | 主备端点降级（`events.vercount.one` → `cn.vercount.one`），双失败显示 `—`；与 ① 数字不互通，文档禁止混称 |
| **③ 同源第一方接口（推荐）** | CF Pages Functions + D1（`MapleSky/functions/api/stats.js` + `migrations/0001_site_stats.sql`） | 采集 + 展示一体 | 零第三方 `<script>`、匿名加盐 SHA-256 按日去重不写 Cookie、支持历史基数种子；未绑 D1 降级内存计数，离线/桌面端静默隐藏整个组件 |

- **研发与运行时可观测性**：性能基线（`scale-engine\performance-trend.csv`、`docs\PERFORMANCE_BASELINE.md`、`scripts\performance\wave3-benchmark.mjs`）、提示词遥测（`src\prompts\PromptTelemetryStore.ts`）、运行时证据与评估（`docs\RUNTIME_EVIDENCE.md`、`docs\WORKFLOW_EVAL.md`）、官网路线图 `#milestoneSync`（公开 GitHub REST API 只读镜像，无 token、不伪造）。


### 2.8 多站联邦单副本自同步与 Cloudflare Pages 实战防坑

当生态包含主站 + 多个独立子站（Next.js / Vite / 零构建静态站混合）时，遵循以下 6 条实战沉淀可避免 90% 的跨仓发版与线上回归事故：

1. **各自项目单副本自同步（无中心阻塞）**：
   - 每个子站自带便携零依赖脚本 `scripts/sync-master-bundle.mjs`，在 `prebuild`、本地 `deploy-site.mjs` 与 GitHub Actions 构建前运行：从主站拉取最新赞助商/作品/友链快照与 3 张二维码，**原地覆盖唯一副本**（不堆积带时间戳历史备份）；主站宕机或断网时只打印告警并沿用本仓既有兜底快照，**绝不阻断子站独立发版**。
2. **Wrangler `--commit-dirty=true` 与锁版本纪律**：
   - 发版前置同步若刷新了 `generatedAt` 时间戳，直接运行 `wrangler pages deploy` 会输出脏树告警；统一传入 `--commit-dirty=true` 消除噪音，且提交代码前对「仅变更时间戳、业务内容零差异」的兜底文件执行 `git checkout --` 避免污染提交历史。
   - CI 与本地发布脚本锁定经过验证的 Wrangler 版本（如 `wrangler@4.160.0`），避免最新小版本偶发依赖漂移（如 `cloudflare/shims/web.js` 缺失）。
3. **Cloudflare 自定义域名绑定幂等（`8000018` 安全放行）**：
   - 严禁调用不存在的 `wrangler pages domain add`；通过 Cloudflare REST API `GET/POST /accounts/{account_id}/pages/projects/{project}/domains` 绑定自定义域名，并将返回码 **`8000018`（域名已绑定）** 明确识别为幂等成功（不令 CI 变红）。
4. **Windows 跨平台构建替代 POSIX `cp -r`**：
   - `package.json` 的 `build` 脚本（如 Next.js `standalone` 复制 `.next/static` 与 `public`）严禁写 `cp -r` / `rm -rf` 等 POSIX Shell 命令（Windows PowerShell / cmd 直接失败）；统一改用零依赖 Node 脚本（`fs.cpSync(src, dst, { recursive: true, force: true })`）。
5. **动态二进制接口的边缘 SWR 缓存 + 静态资源 `?v=` 双保险**：
   - 主站动态供给的二维码/配置接口（如 `/api/assets/[key]`）除 `CORS: *` 与 `ETag` 外，必须下发 `Cache-Control: public, max-age=300, s-maxage=3600, stale-while-revalidate=86400`，大幅降低子站与访客命中冷启动延迟；
   - 静态站每次改完 CSS/JS 同步推进 `index.html` 的 `?v=YYYYMMDDx` 缓存戳，避免被 Cloudflare Zone 默认 4 小时 Browser Cache TTL 拦截导致「发了没生效」。
6. **上线前 360×800 Headless Chrome 验收 + 线上全资源 200 核验**：
   - 涉及顶部轮播、导航、浮窗或二维码的改动，发版前必跑 `360×800`（DPR 2, mobile）CDP 实测（`vw === 360`、`docOv === 0`、零浮窗重叠、零轮播裁剪与隐藏帧叠压、二维码 `distort === 0`、`runtimeErrors === []`）；
   - 发版后并发探测首页、关键 CSS/JS、兜底快照与全部图片资源 HTTP `200` + `Content-Type` + 特征串，全部绿灯才算交付完成。
