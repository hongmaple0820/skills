# 项目台账、权威文档路径索引与作者常量

> 冲突裁决原则：全局总手册只沉淀跨项目通用规则；当与单仓内 `AGENTS.md` / `DEPLOY.md` / `RELEASE.md` / `LICENSE` 冲突时，以项目内文档为准，并同步回写总手册。

## 1. 跨项目总纲与母规范路径

| 文档 | 绝对路径 | 核心定位 |
| :--- | :--- | :--- |
| 跨项目开发全流程手册（精简总纲） | `E:\project\maple\DEV-PLAYBOOK.md` | 跨项目主干 SOP、双通道发版与速查表 |
| 跨项目开发全流程手册（扩展版） | `E:\project\maple\development-playbook.md` | 插件生态、门禁细则与待清理体检 |
| 开源发布面升级总规范（v2.2，R1–R11） | `E:\project\maple\open-source-upgrade-prompt.md` | 双轨协议、三份 README、官网、CLI 与门禁 |
| 端到端研发与运营标准手册 | `E:\project\scale-engine\docs\guides\END_TO_END_PROJECT_PLAYBOOK.md` | 纠错倒金字塔、调研台账、多供应商、Spike/Arena/ADR、多端与可观测性 |
| 个人 Skills 仓库总索引 | `E:\project\maple\skills\SKILLS_INDEX.md` | 本仓库全部可复用 Agent Skills 清单与维护入口 |

## 2. 项目目录与权威文档台账

| 维度 / 项目 | 项目根目录 | 核心权威文档（相对项目根） |
| :--- | :--- | :--- |
| **工程治理 OS (`scale-engine`)** | `E:\project\scale-engine` | `docs/guides/END_TO_END_PROJECT_PLAYBOOK.md`、`standards/constitution.md`、`docs/EXTERNAL_REFERENCES.md`、`docs/06-DECISIONS.md`、`SCALE_POLICY.md`、`docs/CONTEXT_BUDGET.md`、`docs/SCENARIO_MATRIX.md` |
| **双插件 + 原生 HUD (`magpie-plugin-pack`)** | `E:\project\maple\magpie-plugin-pack` | `docs/OPEN_SOURCE_GUIDELINES.md`（开源 12 项 v2.5）、`docs/RELEASE.md`、`docs/magpie-hud-v9-reference-benchmark.md`、`docs/magpie-hud-v9-master-plan.md`、`AGENTS.md`、`.agents/rules/never.md` |
| **跨宿主插件套件 (`dsh-plugin-pack`)** | `E:\project\maple\dsh-plugin-pack` | `docs/RELEASE.md`、`docs/SPEC.md`、`docs/TUTORIALS.md`、`docs/FAQ.md`、`catalog/source.json` |
| **多端闭源应用 (`MapleSky`)** | `E:\project\maple\MapleSky` | `docs/DEPLOY.md`、`docs/CLOSED-SOURCE-RELEASE.md`、`migrations/0001_site_stats.sql`、`scripts/preflight.mjs`、`CHANGELOG.md`、`ROADMAP.md`、`public/skills/maplesky-weather/SKILL.md` |
| **静态站 / AI 游戏库 (`ai-game-box`)** | `E:\project\maple\ai-game-box` | `DEPLOY.md`、`llms.txt`、`data/assets.js`、`data/i18n.js`、`tools/sync.mjs`、`tools/deploy-cf-pages.mjs` |
| **多端微内核 OS (`maple-os`)** | `E:\project\maple\maple-os` | `AGENTS.md`、`CONTRIBUTING.md`、`docs/PLUGIN-SDK.md`、`docs/architecture` |
| **记忆插件 / 9 端离线包 (`memloom`)** | `E:\project\maple\memloom` | `docs/RELEASE.md`、`docs/site.js`、`GEMINI.md`、`release.ps1` |
| **Node 单端口服务 (`maple-strike`)** | `E:\project\maple\maple-strike` | `DEPLOY.md`、`verify.mjs`、`THIRD-PARTY-NOTICES.md` |
| **自媒体内容流水线 (`ai-social-media`)** | `E:\project\maple\ai-social-media` | `README.md`、`auto-publish-方案.md`、`wewrite-workflow-guide.md`、`self-media-workbench-map.md`、`docs/RESEARCH-direct-publish.md` |
| **2K 宣传片制作复盘 (`ai-game-vault-promo`)** | `E:\project\ai-game-vault-promo` | `EXPERIENCE.md`、`output/DELIVERY_REPORT_V2.md`、`studio/run_pipeline_v2.py` |
| **本地 MCP Hub (`local-mcp-hub`)** | `E:\project\maple\local-mcp-hub` | `AGENTS.md`、`GEMINI.md`、`docs/stability-and-network.md`、`docs/service.md`、`docs/api-keys.md`、`skills/local-mcp-hub/SKILL.md` |
| **个人技能与工作流仓 (`skills`)** | `E:\project\maple\skills` | `AGENTS.md`、`skills-catalog.json`、`SKILLS_INDEX.md`、`README.md`、`docs/media-workflow-guide.md` |

## 3. 作者与社区唯一常量（全项目照抄，严禁漂移）

| 字段 | 唯一标准值 |
| :--- | :--- |
| 作者署名 | `鸿枫 / hongmaple`（版权行 `Copyright 2026 鸿枫 (hongmaple)`，**严禁**误写为 `黄枫` / `huangmaple`） |
| 作者官网 | `https://scale-os.hongmaple.top/`（与单个项目官网严格拆分，禁止混用） |
| 项目官网 | 各项目独立地址，如 `https://hongmaple0820.github.io/<repo>/` 或自有域名 |
| 商业授权邮箱 | `2496155694@qq.com` |
| 微信 / QQ | `mapleCx330` / `2496155694` |
| QQ 技术交流群 | `628043364`（须注明「仅限技术交流，商业授权走邮箱/官网/微信/QQ」） |
| 微信公众号 | 「鸿枫技术栈」（二维码源：`E:\project\maple\magpie-plugin-pack\docs\assets\wechat-mp.png` 或 `E:\project\maple\memloom\docs\assets\wechat-public.jpg`） |
| X / B 站 | `https://x.com/hongmaple0820` / `https://space.bilibili.com/435181713` |
| 知识星球 / 赞赏边界 | 须明示「付费学习社群 / 赞赏均不替代商业授权」 |
| 社区区块命名 | 统一命名 **社区 / Community**（英文首字母大写） |
