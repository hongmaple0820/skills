# R7 / R9 / R11：交互式 CLI、文档准确性门禁、插件包文档与交付清单

沉淀自开源升级总模板（R7/R9/R11、第四步验收、第五步交付）与 `OPEN_SOURCE_GUIDELINES.md`（§10）。

## 1. R7 品牌化交互式 CLI（npx 与全局 CLI 同等对待）

- **品牌横幅与产品介绍卡片**：TTY 下进入无参数入口、`setup` / `install` / `update` / `uninstall` 或 shell 脚本（统一转发至同一零依赖 Node CLI）时，必须输出产品徽标 + 名称与版本、一句话价值、3 条核心能力要点、作者「鸿枫 / hongmaple」、作者官网、主站与镜像站双入口、协议及作用域说明。
- **全局优先安装与原生键盘 TUI**：`install` 默认执行用户级全局安装（项目级配置显式用 `--project` / `--dir` 或 `init`）；TTY 首选零依赖 Raw-Mode 键盘交互（`↑/↓` 移动、`Space` 多选、`a` 全选、`Enter` 确认、`Esc` 返回/取消、Spinner + 耗时），管道/`TERM=dumb` 自动降级编号输入。
- **安装 / 更新 / 卸载契约**：
  - **安装**：总步数编号（`[2/4]`）、默认项标记（`◉` / `[x]` / `(默认)`）、回车直接采纳、执行前给变更预览卡片、执行后给结果总结与下一步命令；
  - **更新**：TTY 先展示「当前 → 最新」、渠道与同步清单及回滚/数据保留策略再确认；`--check-only` / `--auto` 保持纯 JSON；
  - **卸载**：支持全局/项目双作用域，先列出移除项、体积与**保留的个人数据路径**；清除数据须二次确认（输入 `DELETE`，非 TTY 必须显式 `--purge-data --yes`，缺 `--yes` 不删数据或退出 1）；`--dry-run` 只预览不删除。
- **非交互与可访问性契约**：
  - 非 TTY 或传入 `--yes` / `--json` 时，**严禁输出横幅、动画或提问**，stdout 必须可直接 `JSON.parse`；提示走 stderr 或 TTY 分支；
  - 支持 `NO_COLOR` / `TERM=dumb`（纯文本符号 `[x]` / `✓` / `!` / `✗`）；`Ctrl+C` 输出明确取消提示并以退出码 `130` 干净退出、不挂起进程。
- **编译产物核验**：改完 `src/` 必须重新构建并在 `dist/` 中 `grep` 到品牌横幅与新入口，实跑无参数入口确认生效，杜绝「源码改了没编译、用户看到旧版」。

## 2. R9 文档准确性、`doctor` 诊断与负向门禁

- **命令与版本对齐源码**：`docs:health` 的 `cli-command-contract` 核验文档中所有命令均在 CLI 注册表真实存在，Node 要求与 `package.json#engines.node` 一致。
- **三方版本一致**：`package.json#version`、`docs/releases.js#current`（含日期）、`CHANGELOG.md` 最新版本段（格式 `## <version> - YYYY-MM-DD`）三方完全一致；先校验最新版本段再找当前版本段，防漏报漂移。
- **`doctor` 真实依赖诊断**：从 `package.json#engines.node` 读最低 Node 版本（禁写死）；捕获原生模块 `NODE_MODULE_VERSION <n>` 错误时与 `process.versions.modules` 比对，明确报告 ABI mismatch 并给 `npm rebuild <module>` 修复命令；配套低版本与 ABI 不匹配自动化测试。
- **负向自测铁律**：故意把官网版本改旧、删项目官网标签、把命令改为未注册名、破坏 i18n 键树或写入错拼作者名时，门禁必须报错退出。

## 3. R11 平台插件包自包含双语文档（SSOT）

- **单一生成器**：将插件 README 与预览图生成抽成独立库模块（如 `packages/<pkg>/lib/plugin-docs.js`，导出 `buildPluginDocFiles(bundle)`），由 `adapters.js` / `exportHostBundles` / `release.mjs` 统一调用，禁止内联硬编码模板。
- **目录源防覆盖**：存在 `catalog/source.json` 时，导出与发版必须用其覆盖旧模板输出，防止双语市场清单被冲回英文简版。
- **双语与 8 大必写章节**：每个插件包及宿主导出目录（Claude Code / Codex / Antigravity / ZCode 等）均自带 `README.md` + `README.zh-CN.md`（顶部互切 + 语言匹配锚点 + 自动注入版本号）及 `assets/preview-{en,zh}.svg`（无实拍图时须明示示意图）。固定 8 节：插件阐述 / 工具与界面 / 快速上手 / 多平台安装 / 配置与数据 / 自检排查 / 国际化 / 社区（含作者、双官网、协议与温和 Star 引导）。
- **元数据与打包契约**：各 `plugin.json` / `package.json` 含 `author` / `homepage` / `repository` / `license`；npm 子包 `files` 必含 `README.md`、`README.zh-CN.md`、`assets`；`prepublishOnly` 顺序为「先 build/sync，再 `docs:health`」；打包后用 `npm pack --dry-run` / `unzip -l` 验收文件入包与体积上限。
- **独立安装可用性与零本机路径泄漏**：宣称支持独立安装（或 `peerDependenciesMeta.optional: true`）的 npm 子包，**必须**采用 `portable` 模式将离线兜底运行时（如 `dist/bin/offline/*`、`scale-shield-core.mjs`）打进包内；生成的所有 `dist/` 插件产物必须机检零硬编码开发机路径（禁 `[A-Za-z]:[/\\](?:project|Users|Program Files)`）。
- **R7 全生命周期与 30 秒宿主速查**：CLI 须在无参数 TTY 菜单完整覆盖 `install` / `update` / `uninstall` / `doctor` / 退出；多宿主仓库根 README 首屏放置「30 秒按宿主选入口」表格，避免新手在概念墙中迷失。

### 3.5 R12 CI-First 发版防线、双托管与绝对路径脚本契约

- **发版顺序反转**：先本地轻量预检/白名单检查（早失败）→ 再推分支与 Tag 触发 GitHub Actions → `split`/`github` 模式默认 `waitCi = true`（缺 `gh` CLI 拒绝盲发 npm，仅 `--no-wait-ci` 可显式跳过）→ `verifyGithubReleaseAssets` 拉取 Release `SHA256SUMS.txt` 逐项核对 `REQUIRED_RELEASE_ASSETS`（缺失或 HTTP 404 立刻阻断，仅 `--skip-release-verify` 可应急放行）→ 全部绿灯后再 `npm publish` → `finally` 清理临时 `dist/`。
- **脚本三件套与单测**：标配 `scripts/release.mjs`、`release.ps1`（暴露 `-NoWaitCi`、`-SkipReleaseVerify`）与零依赖 `scripts/release.test.mjs`（`node --test --test-reporter=spec` 覆盖模式默认值、参数解析、全量通过/缺项拦截/HTTP 404 拦截）；演练必跑 `node scripts/release.mjs --dry-run --skip-tests` 验证新顺序输出与临时 `dist/` 清理。
- **Secrets 初始化与双端联动**：若启用 GitHub Actions 自动部署 Cloudflare Pages，需配 `<project-root>/scripts/setup-secrets.{mjs,cmd}`（GCM `repo admin` 校验 + 隐藏输入 CF Token + `/user/tokens/verify` 自动取 `Account ID` + Actions 公钥 PyNaCl `SealedBox` 加密写 `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` + 触发工作流 + `--dry-run`）及 `<project-root>/scripts/release-both.cmd`，并在启用后核验 Actions 运行记录真实执行而非跳过。Cloudflare Actions 缺 Secrets 必须失败退出，不得静默跳过。
- **双部署脚本契约**：`deploy-site.ps1` / `deploy-site.sh` / `scripts/deploy-site.mjs` 支持 `--target github-pages|cloudflare|both`、`--dry-run` 与部署后 HTTPS 200 验证；`--domain` 是 Cloudflare 主站域名，`--pages-domain` 才写 GitHub Pages 的 `CNAME`，避免双端同域名冲突；无 Wrangler 配置用 `cf` CLI，有配置才用 `wrangler`；CI 域名绑定通过仓库变量 `CLOUDFLARE_PAGES_DOMAIN` 完成。
- **双部署门禁**：`docs:health`（或等价门禁）须有 `dual-deploy` 检查与负向自测，覆盖部署脚本 / Secrets / Cloudflare 工作流 / `release.mjs` 的 `waitCi`+`verifyGithubReleaseAssets` / `release.ps1` 的 `-NoWaitCi`+`-SkipReleaseVerify` / `package.json` 的 `deploy:*`、`secrets:dry` 命令。
- **双站点入口门禁（`site-entries`）**：Cloudflare 主站与 GitHub Pages 镜像必须同时出现在官网页脚（独立区块、PRIMARY/MIRROR 标注、完整域名、双语 aria-label）与三份 README、FAQ、教程、路线图、更新日志、发版指南顶部；`docs/guides.js` 用 `sitePrimary` / `siteMirror` 作单一事实源；`docs:health` 的 `site-entries` 检查校验页脚双域名、i18n 双语键、核心文档双入口与数据一致性，并配删任一契约即失败的负向测试。
- **向用户交付绝对路径命令**：每次向用户输出一键发版、部署或巡检命令时，必须提供可直接粘贴运行的**真实脚本绝对路径**命令；仓库内可公开文本保留 `<project-root>` 占位符。

## 4. 交付前总验收与交付格式

1. **自动化门禁全绿**：`node --check`、i18n `zh == en`、`release-surface-audit.mjs` + `--negative-test`、项目 `docs:health` / `site-check` / `npm test`、主+子包 `LICENSE` SHA-256 一致、全库 `grep` 旧条款/旧命名（`Noncommercial` / `非商用免费` / `License & Support`）为 0。
2. **视觉四组合截图验收**：浅色×中 / 浅色×英 / 深色×中 / 深色×英，并在 `1280 / 820 / 600 / 390px` 确认导航可见、无横向溢出、二维码灯箱可清晰放大。
3. **交付输出四要素**：
   - 需求 `R1–R13` → 文件 → 行号 → 改动对照表；
   - 按 `feat(license)` / `docs(site)` / `docs` / `chore` 拆 3–5 个单行英文 subject 的 conventional commit；
   - 推送后 `curl` 站点 `HTTP 200` + grep 新版特征字符串 + CI/Pages 状态 `success`；
   - 若 Star 增长慢，从「发现路径 / 一句话价值 / 场景截图 / 分发渠道」四个维度给出可落地的诊断建议。
