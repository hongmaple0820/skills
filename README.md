# Maple Skills & Skills Platform

> **作者**：鸿枫 / [hongmaple](https://scale-os.hongmaple.top/) · **上游仓库**：[github.com/hongmaple0820/skills](https://github.com/hongmaple0820/skills)  
> **许可证**：[Maple Skills Community License v2.0](LICENSE)（制品免费含商用 · 源码商用需授权）  
> **作者官网**：https://scale-os.hongmaple.top/ · **项目官网**：https://hongmaple0820.github.io/skills/ · **商业授权**：`2496155694@qq.com`

本仓库包含两部分独立资产：
- **Part A · Agent Skills 与 `maple-skills` 跨宿主插件**（`skills/`、`plugin.json`、`.claude-plugin/plugin.json`、`scripts/*.mjs`）
- **Part B · Python Skills Platform v2.0**（`src/`、`templates/`、`data/`、`tests/`）

语言：[简体中文](README.md) · [English](.github/README.md) · [中文镜像](.github/README.zh-CN.md) | 官网：<https://hongmaple0820.github.io/skills/> | [更新日志](CHANGELOG.md) · [路线图](ROADMAP.md)

---

## Part A · Agent Skills & `maple-skills` 插件（7 个核心技能）

遵循 `agentskills.io/v1` 规范的零依赖工程技能库，打包为 `maple-skills` 插件（`v1.2.0`），支持 **Antigravity** 与 **Claude Code** 等宿主一键部署与可发现性校验。完整明细见 [SKILLS_INDEX.md](SKILLS_INDEX.md)。

| Skill ID | 分类 | 定位 | 配套可执行审计脚本 |
| :--- | :--- | :--- | :--- |
| [`maple-dev-playbook`](skills/maple-dev-playbook/SKILL.md) | `engineering` | 跨项目全流程开发、发版防线、双托管部署与合规指南 | `scripts/workspace-audit.mjs` |
| [`computer-use-and-e2e`](skills/computer-use-and-e2e/SKILL.md) | `testing` | 跨系统电脑控制（UIA/SoM）与 OSWorld 后置状态 E2E 规范 | `scripts/e2e-aci-audit.mjs` |
| [`agentic-workflow-and-swarm`](skills/agentic-workflow-and-swarm/SKILL.md) | `workflow` | SWE-agent ACI 检索、三层记忆、编译提示词与反 MAST 多 Agent 治理 | `scripts/workflow-contract-audit.mjs` |
| [`fe-design-discipline`](skills/fe-design-discipline/SKILL.md) | `design` | 去 AI 模板味视觉体系（工程手册风/液态玻璃）与 390px 窄屏验收 | `scripts/fe-design-audit.mjs` |
| [`multi-provider-architect`](skills/multi-provider-architect/SKILL.md) | `architecture` | L1/L2/L3 能力分级、降级链交集诚实原则与跨进程烟测 | `scripts/provider-config-audit.mjs` |
| [`open-source-release-surface`](skills/open-source-release-surface/SKILL.md) | `release` | 开源发布面 R1–R12 标准化升级、CI-First 发版防线与双部署规范 | `scripts/release-surface-audit.mjs` |
| [`promo-video-2k`](skills/promo-video-2k/SKILL.md) | `media` | 2K CDP Q96 录屏、GPU NVENC 编码与双轨 TTS 成片质检 | `scripts/promo-qa-check.mjs` |

### 安装、发布与双托管部署（Node >= 18，零 npm 依赖）

```bash
# 1. 打包并安装插件到 Antigravity 与 Claude Code
node scripts/install-plugin.mjs --target antigravity --target claude

# 2. 清理全局扁平目录防上下文过载（支持 agents / codex / migrated / all）
node scripts/curate-global-skills.mjs --apply --preset all

# 3. 校验跨宿主可发现性、发布面合规与全量健康门禁
node scripts/skills-discover.mjs --json
node skills/open-source-release-surface/scripts/release-surface-audit.mjs --root .
node scripts/skills-health.mjs
node scripts/skills-health.mjs --negative-test

# 4. CI-First 发版（先本地预检 → 推 Tag 触发 CI → 等待绿灯并校验 SHA256SUMS.txt）
node scripts/release.mjs --dry-run --skip-tests
node --test --test-reporter=spec scripts/release.test.mjs

# 5. 双托管站点部署（GitHub Pages 或 Cloudflare 直接部署 + 自定义域名）
node scripts/deploy-site.mjs --target github-pages --dry-run
node scripts/deploy-site.mjs --target cloudflare --project maple-skills --domain skills.hongmaple.top --dry-run
```

> Windows 一键包装入口：`release.ps1`（支持 `-DryRun` / `-SkipTests` / `-NoWaitCi` / `-SkipReleaseVerify`）与 `deploy-site.ps1`（支持 `-Target` / `-Project` / `-Domain` / `-DryRun`）。

### 公私分层与两层 Eval 说明

- **公私分层**：可公开方法论统一使用 `<project-root>` 占位符；本机项目台账、私有通道绑定与本机路径配置隔离在被 `.gitignore` 忽略的 `*.local.md` / `*.local.json` 中，公开文件零本机路径泄漏。
- **触发 Eval**：`scripts/lib/trigger-score.mjs` 基于英文词元 + 中文二元组做零依赖确定性词法近似回归（阈值 `0.35`，要求召回率 `>= 0.8` 且误触发为 `0`），用于回归守护 `description` 清晰度；它属于词法近似检查，而非宿主大模型的语义路由本身。
- **行为 Eval**：每个带静态审计脚本的 Skill 均在 `evals/fixtures/bad/` 配备脏样本与 `evals/expected.json`，验证脚本真能拦截对应规则 ID；`promo-video-2k` 依赖真实 MP4 与 `ffmpeg/ffprobe`，在健康门禁中显式输出 `WARN` 说明原因，绝不静默跳过。

---

## Part B · Python Skills Platform v2.0

个人技能管理与工作流系统。当前代码库已经从早期的日报记录工具，演进为一套以 `Pydantic` 模型、`StorageManager` 存储层和 YAML 工作流执行引擎为核心的本地工作流平台。

### 当前能力

- 技能管理：新增、查询、统计、删除技能
- 日报记录：手工录入、按日查看
- 工作流执行：加载 YAML、执行顺序/并行/条件节点
- 模型迁移：v1 legacy dataclass -> v2 Pydantic
- 日报渲染：输出海报、截图底板、交互组件、文章页
- 主题预览：一条命令批量预览全部日报主题

### 快速开始

```bash
pip install -r requirements.txt
python -m src.cli.main --help
python -m pytest tests -q
```

相关设计文档：[模型架构说明](docs/architecture/model-architecture.md) · [日报渲染指南](docs/daily-report-rendering.md) · [架构评估](docs/architecture_assessment_v2.md) · [实施计划](docs/implementation_plan_v2.md)

---

## 开源许可与双轨授权

- ✅ **免费——使用制品，无需任何授权**：直接安装/使用发布的插件包与技能产物（含企业内部与商业项目）。
- 💼 **付费——使用源码进行商业活动**：商业再分发、二次封装售卖或白标托管需获得书面商业授权。
- 📌 **两种情形都适用（署名义务）**：保留原作者「鸿枫 / hongmaple」署名与上游仓库链接。完整条款见 [LICENSE](LICENSE)。

---

## 社区 / Community

- **版权归属**：`Copyright 2026 鸿枫 (hongmaple)`
- **作者官网（更多产品）**：https://scale-os.hongmaple.top/
- **项目官网**：https://hongmaple0820.github.io/skills/（[能力目录](https://hongmaple0820.github.io/skills/#catalog) · [路线图](https://hongmaple0820.github.io/skills/#roadmap) · [更新日志](https://hongmaple0820.github.io/skills/#changelog) · [常见问题](https://hongmaple0820.github.io/skills/#faq)）
- **商业授权邮箱**：`2496155694@qq.com`
- **微信 / QQ**：`mapleCx330` / `2496155694`
- **QQ 技术交流群**：`628043364`（仅限技术交流，商业授权请走邮箱、官网或联系作者微信/QQ）
- **X (Twitter)**：https://x.com/hongmaple0820
- **B 站（Bilibili）**：https://space.bilibili.com/435181713
- **微信公众号**：「鸿枫技术栈」

<img src="docs/assets/wechat-mp.png" alt="微信公众号：鸿枫技术栈" width="180">

---

## ⭐ Star History

[![Star History Chart](https://api.star-history.com/svg?repos=hongmaple0820/skills&type=Date)](https://star-history.com/#hongmaple0820/skills&Date)
