---
name: open-source-release-surface
description: Standardizes open-source release surfaces (R1-R13) including dual-track Community License v2.0, synced READMEs, zero-build docs sites, interactive CLIs, roadmaps, guestbooks, plugin docs, CI-first release with dual-host deploy, and federated pure-data partner/sponsor rails (<=5 sliding dots, inactive slide visibility isolation, 0ms instant local QR with live master hot-swap) with non-sticky local announcement bars. Use when upgrading a repo's licensing, README family, docs portal, federated sponsors/QR sync, CI-first release guard, or pre-release compliance audit. 适用于开源项目发布面升级、双轨授权、三份 README、纯数据联邦赞助与0ms秒显三码热更新、伙伴轮播防叠压、CI-First 发版防线与双托管部署及合规审计。
license: SEE LICENSE IN LICENSE
compatibility: Node.js 18+（零 npm 依赖，支持任意 agentskills.io 兼容宿主与 Local MCP Hub）
metadata:
  author: hongmaple0820
  version: "1.6.0"
  homepage: https://scale-os.hongmaple.top/
  standard: agentskills.io/v1
---

# open-source-release-surface

将开源项目的「协议、三份 README、零构建官网、CLI 交互、多宿主插件包文档、CI-First 发版防线、双托管部署门禁与伙伴推荐轮播 / 公告条层序」一次做到可交付、防漂移、可验收的标准化发布面体系（整合 `open-source-upgrade-prompt.md` v2.16 R1–R13 与 `OPEN_SOURCE_GUIDELINES.md` v2.8）。

## 1. 五步标准执行流

1. **先读后写（禁臆造）**：通读目标仓 `LICENSE`、三份 `README*`、官网入口（`docs/index.html` / `site.js` / `site.css`）与 `git log --oneline -10`，确认四件事：① 官网是否零构建；② i18n 是内联词典还是 `locale/*.json`；③ 主题/语言 `localStorage` 键；④ JS 依赖的 DOM id 契约。
2. **协议与入口统一（R1 / R2 / R4 / R5）**：升级双轨 `Community License v2.0` 并逐字节同步全部子包 `LICENSE`；同步三份 README 顶部三行信息块（严格分列「作者官网」与「项目官网」）；统一「社区 / Community」命名与作者常量；若项目有多位开发者/贡献者，补齐贡献者列表（头像 + 名称 + 作者仓库/主页地址）。
3. **官网与文档闭环（R3 / R6 / R8 / R10 / R13）**：以「工程手册 / 规格书」风格落地零构建官网，配备 8–12 张能力卡、路线图筛选与 GitHub Milestones 只读同步、双语教程与 FAQ、站内 Markdown 阅读器 `#doc/<slug>`、GitHub+Gitee 双源真实留言板 `#guestbook`、多开发者贡献者展示（只读 API + 静态兜底 + 头像降级）与三选一（或 Vercount 浏览 + 第一方 Worker 在线的双源分项）真实统计；若有赞助 / 伙伴 / 公告，按 R13 做顶部层序——**伙伴轮播置顶固定（sticky + 实色底）、公告条不置顶、作者官网固定轮播第一位**，赞助推荐可进说明文档与公告轮播页并明示披露。
4. **交互 CLI、插件包与门禁（R7 / R9 / R11）**：升级带品牌横幅的交互式 CLI（非 TTY / `--yes` / `--json` 纯 JSON）、`doctor` 运行时/ABI 诊断、插件包单一事实来源双语文档生成器，以及配**负向自测**的 `docs:health` / `site-release-sync` 门禁。
5. **实跑验收与规范交付**：运行本 Skill 审计脚本 + 项目全量测试 + 四组合（浅/深 × 中/英）及 390px 窄屏截图检查；按 `feat(license)` / `docs(site)` / `docs` / `chore` 分组交付编号对照表。

## 2. 按需加载参考文档（R1–R13 全细则）

| 需求编号与主题 | 加载文档 |
| :--- | :--- |
| **R1 / R2 / R4 / R5**：双轨 Community License v2.0、三份 README 样板、社区命名与作者/二维码唯一常量 | `references/license-and-readme.md` |
| **R3 / R6 / R8 / R10**：工程手册官网、路线图筛选与 Milestones 镜像、教程/FAQ、站内阅读器、双源留言板与统计三方案 | `references/site-and-docs.md` |
| **R7 / R9 / R11 / R12**：品牌化交互 CLI、`doctor` 门禁、插件包 SSOT 文档、CI-First 发版防线与交付清单 | `references/cli-plugins-and-gates.md` |
| **R13**：伙伴推荐轮播、非激活帧防叠压、纯数据联邦 v2.2.0 与 0ms 秒显三码热更新 | `references/partner-rail-and-notice.md` |
| **全平台安装/更新/卸载与部署发版规范**：CLI 全局默认与 Raw-Mode TUI、PC 桌面、移动端、Web 双托管、容器及 i18n | `references/install-lifecycle-and-release.md` |
| **通用升级提示词模板（v2.16）**：可直接替换占位符投喂 Agent 执行 R1–R13 与联邦发布面升级 | `templates/upgrade-prompt.md` |

> 需要一次性对整个开源项目执行 R1–R13 发布面改造或逐条对照验收时，加载 `templates/upgrade-prompt.md`。

## 3. 绝对硬边界（违反即失败）

- 仅修改明确列出的文件；零新增依赖、零新增构建步骤，ESM 项目保持 ESM。
- 中英 i18n 键树递归完全相等，无孤儿键、无缺键；临时截图与预览种子严禁留在 `docs/` 或仓库根。
- 严禁误写作者名为 `huangmaple` / `黄枫`；严禁把作者官网当作项目官网；严禁写死或 `localStorage` 自增伪造访问量与留言。
- R13 层序与联邦红线：伙伴轮播置顶（sticky + 实色底 + `top: var(--header-h)`，非激活绝对定位帧必配 `visibility:hidden` + `aria-hidden="true"` + `tabindex="-1"`，圆点 `<=5`）、公告条不置顶且严禁由主站导出；**第一帧固定作者官网**（`sponsored: false`、无联盟参数、新窗口）；子站三码采用 0ms 本地备份首帧 + 后台主站热替换，零冷启动白框。
- 改完 CLI/构建源码必须重新编译并在 `dist/` 验证品牌横幅与新入口存在，避免用户拿到旧产物。

## 4. 随包零依赖合规审计脚本

对任意开源项目运行 `scripts/release-surface-audit.mjs`（支持 `--json` 与门禁 `--negative-test`）：

```bash
node scripts/release-surface-audit.mjs --root "<项目根目录>"
node scripts/release-surface-audit.mjs --root "<项目根目录>" --json
node scripts/release-surface-audit.mjs --negative-test
```

## 5. 上游权威源路径

- 跨项目升级总模板（v2.16，R1–R13 + 纯数据联邦 v2.2.0）：`templates/upgrade-prompt.md`
- 鸿枫开源规范 13 项（v2.8）：`<magpie-plugin-pack>/docs/OPEN_SOURCE_GUIDELINES.md`
- 标杆参考实现：`https://github.com/hongmaple0820/scale-engine`、`https://github.com/hongmaple0820/magpie-plugin-pack`、`https://github.com/hongmaple0820/dsh-plugin-pack`
