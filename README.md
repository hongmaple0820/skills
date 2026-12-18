# Maple Skills & Skills Platform

> **作者**：鸿枫 / [hongmaple](https://scale-os.hongmaple.top/) · **仓库**：https://github.com/hongmaple0820/skills  
> **许可证**：[Maple Skills Community License v2.0](LICENSE)（制品免费含商用 · 源码商用需授权）  
> **作者官网**：https://scale-os.hongmaple.top/ · **项目主页**：https://github.com/hongmaple0820/skills · **商业授权**：`2496155694@qq.com`

本仓库包含两部分独立资产：
- **Part A · Agent Skills 与 `maple-skills` 跨宿主插件**（`skills/`、`plugin.json`、`.claude-plugin/plugin.json`、`scripts/*.mjs`）
- **Part B · Python Skills Platform v2.0**（`src/`、`templates/`、`data/`、`tests/`）

---

## Part A · Agent Skills & `maple-skills` 插件（7 个核心技能）

遵循 `agentskills.io/v1` 规范的零依赖工程技能库，打包为 `maple-skills` 插件，支持 **Antigravity** 与 **Claude Code** 等宿主一键部署与可发现性校验。完整明细见 [SKILLS_INDEX.md](SKILLS_INDEX.md)。

| Skill ID | 分类 | 定位 | 配套可执行审计脚本 |
| :--- | :--- | :--- | :--- |
| [`maple-dev-playbook`](skills/maple-dev-playbook/SKILL.md) | `engineering` | 跨项目全流程开发、发版、清理与合规指南 | `scripts/workspace-audit.mjs` |
| [`computer-use-and-e2e`](skills/computer-use-and-e2e/SKILL.md) | `testing` | 跨系统电脑控制（UIA/SoM）与 OSWorld 后置状态 E2E 规范 | `scripts/e2e-aci-audit.mjs` |
| [`agentic-workflow-and-swarm`](skills/agentic-workflow-and-swarm/SKILL.md) | `workflow` | SWE-agent ACI 检索、三层记忆、编译提示词与反 MAST 多 Agent 治理 | `scripts/workflow-contract-audit.mjs` |
| [`fe-design-discipline`](skills/fe-design-discipline/SKILL.md) | `design` | 去 AI 模板味视觉体系（工程手册风/液态玻璃）与 390px 窄屏验收 | `scripts/fe-design-audit.mjs` |
| [`multi-provider-architect`](skills/multi-provider-architect/SKILL.md) | `architecture` | L1/L2/L3 能力分级、降级链交集诚实原则与跨进程烟测 | `scripts/provider-config-audit.mjs` |
| [`open-source-release-surface`](skills/open-source-release-surface/SKILL.md) | `release` | 开源发布面 R1–R11 标准化升级、双轨授权与升级提示词模板 | `scripts/release-surface-audit.mjs` |
| [`promo-video-2k`](skills/promo-video-2k/SKILL.md) | `media` | 2K CDP Q96 录屏、GPU NVENC 编码与双轨 TTS 成片质检 | `scripts/promo-qa-check.mjs` |

### 安装、可发现性与健康门禁（Node >= 18，零 npm 依赖）

```bash
# 1. 打包并安装插件到 Antigravity 与 Claude Code
node scripts/install-plugin.mjs --target antigravity --target claude

# 2. 清理 ~/.agents/skills 中的旧版联接（防上下文过载）
node scripts/link-skills.mjs --unlink

# 3. 校验跨宿主可发现性与哈希一致性
node scripts/skills-discover.mjs --json

# 4. 运行全量健康门禁（含本机路径零泄漏、两层 Eval）与负向自测
node scripts/skills-health.mjs
node scripts/skills-health.mjs --negative-test
```

### 公私分层与两层 Eval 说明

- **公私分层**：可公开方法论统一使用 `<project-root>` 占位符；本机项目台账、私有通道绑定与本机路径配置隔离在被 `.gitignore` 忽略的 `*.local.md` / `*.local.json` 中，公开文件零本机路径泄漏。
- **触发 Eval**：`scripts/lib/trigger-score.mjs` 基于英文词元 + 中文二元组做零依赖确定性词法近似回归（阈值 `0.35`，要求召回率 `>= 0.8` 且误触发为 `0`），用于回归守护 `description` 清晰度；它属于词法近似检查，而非宿主大模型的语义路由本身。
- **行为 Eval**：每个带静态审计脚本的 Skill 均在 `evals/fixtures/bad/` 配备脏样本与 `evals/expected.json`，验证脚本真能拦截对应规则 ID；`promo-video-2k` 依赖真实 MP4 与 `ffmpeg/ffprobe`，在健康门禁中显式输出 `WARN` 说明原因，绝不静默跳过。

---

## Part B · Python Skills Platform v2.0

个人技能管理与工作流系统。当前代码库已经从早期的日报记录工具，演进为一套以 `Pydantic` 模型、`StorageManager` 存储层和 YAML 工作流执行引擎为核心的本地工作流平台。

## 当前能力

- 技能管理：新增、查询、统计、删除技能
- 日报记录：手工录入、按日查看
- 工作流执行：加载 YAML、执行顺序/并行/条件节点
- 模型迁移：v1 legacy dataclass -> v2 Pydantic
- 日报渲染：输出海报、截图底板、交互组件、文章页
- 主题预览：一条命令批量预览全部日报主题

## 目录结构

```text
skills/
├── src/
│   ├── cli/               # CLI 入口
│   ├── core/              # v2 核心模型与业务层
│   ├── reports/           # 日报渲染与主题系统
│   ├── storage/           # JSON / SQLite 存储
│   ├── workflows/         # 工作流解析与执行引擎
│   └── nodes/             # 内置工作流节点
├── scripts/               # 迁移与校验脚本
├── docs/                  # 架构与使用文档
├── data/                  # 本地数据与渲染输出
└── tests/                 # 单元测试
```

## 安装

```bash
pip install -r requirements.txt
```

## 快速开始

初始化或查看 CLI：

```bash
python -m src.cli.main --help
python src\cli.py --help
```

运行测试：

```bash
python -m pytest tests -q
```

## 常用命令

技能管理：

```bash
python -m src.cli.main skill add -n "Python" -l 3 -c technical -t backend
python -m src.cli.main skill list
python -m src.cli.main skill stats
```

工作流：

```bash
python -m src.cli.main workflow load data/workflows/daily-review.yaml
python -m src.cli.main workflow list
python -m src.cli.main workflow run <workflow-id> -v key=value
```

日报：

```bash
python -m src.cli.main daily add ^
  --skill "LLM Workflow" ^
  --content "优化日报工作流渲染器" ^
  --duration 90 ^
  --insight "统一渲染模型和主题体系" ^
  --problem "公众号正文无法直接执行自定义脚本" ^
  --plan "补长图模板" ^
  --mood 4

python -m src.cli.main daily today
```

## 日报渲染

生成单主题日报：

```bash
python -m src.cli.main daily render ^
  --date 2026-05-13 ^
  --theme maple-ai ^
  --title "AI 科技日报" ^
  --description "聚焦 AI 技术推进、工作流执行与次日动作的高密度日报卡片。" ^
  --author "Codex" ^
  --source-name "Skills Platform" ^
  --source-statement "数据来自 Skills Platform 当日工作流与日报记录，仅用于复盘与发布。" ^
  --user-note "枫叶红 / 秋金黄 / 自然绿品牌体系"
```

当前会输出：

- `poster.png`：适合公众号正文直接发图
- `poster.svg`：高清海报源文件
- `poster.html`：截图底板
- `widget.html`：交互版组件
- `article.html`：文章嵌入页

批量预览全部主题：

```bash
python -m src.cli.main daily theme list --date 2026-05-13
```

该命令会：

- 在终端列出主题 `key / 名称 / 说明 / 品牌色`
- 自动生成主题预览页 `data/reports/daily-<date>-theme-gallery.html`

## 主题体系

当前内置主题：

- `maple-ai`：AI 科技，强调信号密度、工作流推进和复盘节奏
- `maple-editorial`：品牌专栏，强调更接近内容成稿的出版感

品牌色体系：

- 枫叶红 `#B63A2B`
- 秋金黄 `#D89B1D`
- 自然绿 `#557C3E`

## 模型与迁移

项目目前同时保留两套模型：

- `src/models/`：v1 legacy dataclass，仅用于旧数据来源
- `src/core/models.py`：v2 当前标准模型，所有新代码应统一使用

迁移与校验脚本：

```bash
python scripts/migrate_v1_to_v2.py --dry
python scripts/verify_models.py
```

详细说明见：

- [模型架构说明](docs/architecture/model-architecture.md)
- [日报渲染指南](docs/daily-report-rendering.md)

## 当前约束

- 公众号正文不适合直接承载自定义前端脚本
- 交互版日报更适合 H5、知识库、官网文章页或原文跳转页
- `data/reports/` 下的渲染产物是生成物，不建议作为源码提交

## 开发说明

- 代码编辑优先使用 `src/core/models.py` 里的 v2 模型
- `src/core`、`src/workflows`、`src/nodes` 不应直接依赖 legacy v1 模型
- 测试覆盖重点在模型迁移、工作流执行语义、日报渲染输出

## 相关文档

- [架构评估](docs/architecture_assessment_v2.md)
- [实施计划](docs/implementation_plan_v2.md)
- [模型架构](docs/architecture/model-architecture.md)
- [日报渲染指南](docs/daily-report-rendering.md)

---

## 社区 / Community

- **版权归属**：`Copyright 2026 鸿枫 (hongmaple)`
- **作者官网**：https://scale-os.hongmaple.top/
- **商业授权邮箱**：`2496155694@qq.com`
- **微信 / QQ**：`mapleCx330` / `2496155694`
- **QQ 技术交流群**：`628043364`（仅限技术交流，商业授权请走邮箱、官网或联系作者微信/QQ）
- **X (Twitter)**：https://x.com/hongmaple0820
- **B 站（Bilibili）**：https://space.bilibili.com/435181713
- **微信公众号**：「鸿枫技术栈」

<img src="docs/assets/wechat-mp.png" alt="微信公众号：鸿枫技术栈" width="180">
