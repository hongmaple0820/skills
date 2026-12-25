# 开源/闭源合规规范与产品推广增长闭环

## 1. 开源项目规范（双轨授权 + R1–R11 发布面）

权威路径：`skills/open-source-release-surface/SKILL.md`、`<magpie-plugin-pack>/docs/OPEN_SOURCE_GUIDELINES.md`（v2.5）。

1. **双轨许可模型（`<项目名> Community License v2.0`）**：
   - 骨架：PolyForm Perimeter License 1.0.1 + Additional Terms，中英双语英文为准，开头附 10 秒读懂版。
   - **Artifact（制品）**：npm 包、Release 整包、`dist/`、文档站 → 任何用途（含商业）免费、免申请。
   - **Source Code（源码目录与清单）**：fork、改造、再分发、白标托管等商业用途 → 须付费书面授权。
   - **强制署名与校验**：保留 LICENSE、`Copyright 2026 鸿枫 (hongmaple)` 与上游链接；主包与全部子包 `packages/*/LICENSE` 逐字节 SHA-256 一致，`package.json#license` 填 `SEE LICENSE IN LICENSE`。
2. **发布面 R1–R11 硬要求**：三份 README（顶部三行拆分作者官网与项目官网）、工程手册风官网、统一「社区 / Community」命名、路线图+日志（三态文本标记 + 状态筛选 + GitHub Milestones 只读同步）、品牌化交互 CLI（TTY 横幅 + 非 TTY 纯 JSON）、双语教程与 FAQ、站内文档阅读器 `#doc/<slug>`、GitHub+Gitee 真实留言板 `#guestbook`、插件包双语 README 与门禁。

## 2. 非开源 / 闭源项目与安全供应链规范

权威路径：`<project-root>/docs/CLOSED-SOURCE-RELEASE.md`、`<scale-engine>/docs/DEPENDENCY_AUDIT.md`、`docs/SANDBOX_AUDIT.md`、`docs/guides/DASHBOARD_NETWORK_SECURITY.md`。

1. **源码隐藏与分发解耦**：
   - 源码 100% 私有（私有主仓 + Private CI 仓），清除公开网页与 README 中指向私有仓的 404 链接及 Star History 图。
   - **方案 A（推荐）**：私有源码仓 + 安装包落 `.gitignore` 忽略的 `public/downloads/` 走边缘静态托管直链（单文件 `< 25 MiB`，超限平滑切 R2 对象存储，10 GB 免费存储 + 免费出口）。
   - **方案 B（商业标准）**：私有源码仓 + 零源码的 Public 纯产物仓（Fine-grained Token 跨仓发 Release，适合需公开 Release 页或超大安装包）。
   - **方案 C（零 GitHub 残留）**：产物迁至静态托管后删除云端源码仓，失去免费云端 macOS 编译额度，适合自备全套构建机团队。
   - **私有仓 macOS / iOS 额度耗尽处置**：详见 `references/release-and-multiplatform.md` §2.7（临时切 Public 构建窗口后强制回切 Private、共享构建中枢仓、Codemagic 500 分钟免费 M2、CircleCI 或 GitHub 小额 Spending Limit）。
   - **转私有后必查**：可见性确认为 Private、`public/downloads/` 已忽略且无 HTML 错误页伪装下载（`curl -I` 核对 200 与非 `text/html`）、README/前端无私有仓 404 外链与 Star 图表、未公证 macOS 安装包保留放行指引。
2. **安全与供应链门禁**：
   - 本地管理后台与 Dashboard 默认仅监听 `127.0.0.1`，开启远程监听必须显式声明并加鉴权；
   - 发版前跑 `npm audit --omit=dev --audit-level=high` 与许可证审计，阻断高危漏洞、未审 Copyleft 传染及本机路径/凭据泄漏；高危命令与凭据字面量走 Shield 预拦截与审计日志。

## 3. 产品推广宣传与增长闭环

把推广当作随版本自动构建、同源校验的工程资产：

1. **零跳出官网转化阵地**：
   - 首屏 1 句话价值 + 8–12 张核心能力卡 + 3 步可复制快速上手 + 6–10 条 `<details>` 双语 FAQ + 站内文档阅读器 `#doc/<slug>` + 真实双源留言板 `#guestbook`。
   - 公众号二维码禁用 `loading="lazy"`，配点击灯箱放大与 `raw.githubusercontent.com` 原图 fallback。
2. **市场清单与温和 Star 引导**：`catalog/source.json` 自动同步多宿主市场元数据与双语展示页（`catalog/LISTING.md` / `LISTING.en.md`）；开源仓文末附本项目真实 Star History，引导语克制有理；无真实截图时生成的双语 SVG 示意图（`assets/preview-{en,zh}.svg`）必须明示为示意图，不得冒充实拍。
3. **2K 高质感产品宣传片 SOP（详见 `skills/promo-video-2k/SKILL.md`）**：
   - 禁 Playwright 低码率 `record_video`，改用 CDP `Page.startScreencast`（JPEG Q96）+ HiDPI 2K（`1920×1080 @ 4/3 → 2560×1440`）+ GPU `h264_nvenc`（CQ 15 / 16–24 Mbps）；
   - 先 `networkidle` 预热缓存并抓首帧基准，杜绝第 0 秒白屏；
   - 字幕与 TTS 双轨分离（字幕阿拉伯数字，TTS 自然中文读法），所有产品数据从 UTF-8 源码/实时 DOM 核实，绝不凭 GBK 终端猜字；
   - 避开新闻腔 `YunyangNeural`，选 `XiaoxiaoNeural` / `YunxiNeural` + EQ/压缩母带 + BGM Sidechain 闪避（`-14 LUFS`），复用产品原色板 HUD、片尾 3 秒无字幕大号网址与二维码，过 24 宫格与黑帧/音量质检门禁。
4. **图文案例、自媒体联动与发后核验**：长文与实证案例随仓沉淀（如 `<scale-engine>/docs/promote-article-v3.md`、`docs/case-studies/`），联动排版与发布工作流同步公众号「鸿枫技术栈」、B 站与 X；推送后执行 `curl` 200 + 新版特征串 grep、确认 0 处私有仓 404 链接、二维码可扫且统计降级正常。
