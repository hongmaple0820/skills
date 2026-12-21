# 全平台安装、更新、卸载与部署发版工程规范（CLI / PC / 移动端 / Web / i18n）

适用于所有开源与商业化交付项目，补充 R7 / R11 / R12 的跨平台生命周期标准。

## 1. CLI 与包管理器（npm / PyPI / Homebrew / Winget / Cargo / Go）

- **纯全局默认**：`install` 默认完成用户级全局安装（CLI/全局规范/Hooks/MCP/已探测宿主插件），单项目初始化显式使用 `--project` / `--dir <path>` 或独立 `init` 命令，避免在用户主目录误创建项目配置。
- **品牌与产品介绍首屏卡片**：无参数入口、`install`、`update`、`uninstall` 在 TTY 下均渲染产品徽标、名称 + 版本、一句话价值、3 条核心能力要点、作者「鸿枫 / hongmaple」、作者官网、主站 + 镜像站、仓库、协议与本次作用域说明。
- **原生键盘 TUI**：首选零依赖 Raw-Mode TUI（`↑/↓` 或 `j/k` 移动、`Space` 多选、`a` 全选、`1-9` 直达、`Enter` 确认、`Esc` 返回/取消、`Ctrl+C` 以 `130` 退出并恢复终端光标），异步步骤用 Braille Spinner + 耗时；管道输入 / `TERM=dumb` 自动降级编号输入；支持 `NO_COLOR` 纯文本符号。
- **非交互与自动化**：非 TTY、`--yes`、`--json` 严禁输出横幅/动画/提问，stdout 必须可直接 `JSON.parse`。
- **安全更新与双作用域卸载**：更新先预览 `vCurrent -> vLatest`、渠道与同步清单（保护本地 dev link）；卸载支持全局/项目双作用域、体积预览、默认保留或归档个人数据，清除数据须二次确认（输入 `DELETE`，非 TTY 需 `--purge-data --yes`）。

## 2. PC 桌面安装包（Windows / macOS / Linux）

- **Windows**：NSIS / MSI / MSIX，Authenticode 签名 + RFC 3161 时间戳，默认 Per-User 免提权安装（数据存 `%APPDATA%`）。
- **macOS**：Universal2 `.dmg` / `.pkg`，Developer ID 签名 + `notarytool` 公证 + `stapler` 装订，数据存 `~/Library/Application Support`。
- **Linux**：AppImage / `.deb` / `.rpm` / Flatpak，GPG 签名 + `SHA256SUMS.txt`，数据存 XDG 目录（`~/.config`）。
- **更新与卸载**：支持 `stable/beta/canary` 渠道、签名核验、差分下载、原子替换与启动失败自动回滚；卸载先停守护进程并清理自启/快捷方式，默认保留用户数据目录并提供显式勾选清除。

## 3. 移动端安装包与小程序（Android / iOS / HarmonyOS / Mini-App）

- **打包与密钥**：Android 优先 AAB 分包、iOS 走 TestFlight/App Store、HarmonyOS `.hap`/`.app`；签名密钥与 API Key 严格托管于 KMS / Vault / CI Secrets，严禁入仓。
- **灰度升级与迁移**：远程策略区分弱更（可跳过）/ 强更（最低兼容版本）/ 灰度比例；本地 DB 迁移须向前兼容并保护用户数据；支持云端/E2EE 配置恢复与卸载清理 Keychain/Keystore 令牌。

## 4. Web 双托管与容器服务（Cloudflare / GitHub Pages / Docker / K8s）

- **CI-First 倒序发版**：本地轻量预检 → 推分支与 Tag → 等 CI 全绿 → 核验 `SHA256SUMS.txt` 资产 → 发布 Registry → 实装回测与双站 HTTP 200 校验（瞬时 1014 自动重试）。
- **多架构容器与溯源**：Docker/OCI 输出 `linux/amd64,arm64`、SBOM 与 Cosign 签名；构建期写入绑定 40 位 Git SHA 的 `release-manifest.json`。

## 5. 跨系统、多语言与发版容错

- **跨 OS**：兼容 Windows PowerShell 5.1 / cmd / WSL / macOS / Linux，UTF-8 无 BOM，路径归一化防穿越。
- **i18n**：自动探测系统 locale，交互支持切换 `zh-CN` / `en-US`，CI 递归校验中英键树完全相等，禁暴露内部字段或未翻译状态码。
- **发布容错**：显式指定 `--registry=https://registry.npmjs.org` 隔离读取镜像，自动继承系统代理，支持 `--otp` 绕开浏览器 Web 2FA 轮询超时，失败保留 npm debug 日志目录并给出排障提示。

## 6. 门禁与负向自测

- 三方版本一致（`package.json` / 官网清单 / `CHANGELOG.md`）；CI 中调用的 `npm run <script>` 必在 `package.json#scripts` 存在；公开产物零本机路径/凭据泄漏。
- 每条门禁配套负向自测；向用户输出一键命令时必须展开真实绝对路径，公开仓库文本保留 `<project-root>` 占位符。
