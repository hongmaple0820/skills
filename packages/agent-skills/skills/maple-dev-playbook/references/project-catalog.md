# 项目台账、权威文档路径索引与作者常量

> 冲突裁决原则：全局总手册只沉淀跨项目通用规则；当与单仓内 `AGENTS.md` / `DEPLOY.md` / `RELEASE.md` / `LICENSE` 冲突时，以项目内文档为准，并同步回写总手册。
> 若同目录存在 `project-catalog.local.md`（本机私有台账，已加入 `.gitignore`），执行本地跨项目或闭源项目任务时请一并加载。

## 1. 跨项目总纲与公开参考源

| 文档 / 仓库 | 公开位置 | 核心定位 |
| :--- | :--- | :--- |
| 个人 Skills 仓库总索引 | `SKILLS_INDEX.md`（`https://github.com/hongmaple0820/skills`） | 全部可复用 Agent Skills 清单与维护入口 |
| 跨项目全流程主技能 | `skills/maple-dev-playbook/SKILL.md` | 跨项目主干 SOP、双通道发版与速查表 |
| 开源发布面升级规范（R1–R11） | `skills/open-source-release-surface/SKILL.md` | 双轨协议、三份 README、官网、CLI 与门禁 |
| 端到端研发与运营标准手册 | `<scale-engine>/docs/guides/END_TO_END_PROJECT_PLAYBOOK.md` | 纠错倒金字塔、调研台账、多供应商、Spike/Arena/ADR、多端与可观测性 |

## 2. 公开开源项目目录与权威文档台账

| 维度 / 项目 | 仓库占位 / 公开地址 | 核心权威文档（相对项目根） |
| :--- | :--- | :--- |
| **工程治理 OS (`scale-engine`)** | `<project-root>/scale-engine`（`https://github.com/hongmaple0820/scale-engine`） | `docs/guides/END_TO_END_PROJECT_PLAYBOOK.md`、`standards/constitution.md`、`docs/EXTERNAL_REFERENCES.md`、`docs/06-DECISIONS.md`、`SCALE_POLICY.md`、`docs/CONTEXT_BUDGET.md`、`docs/SCENARIO_MATRIX.md` |
| **双插件 + 原生 HUD (`magpie-plugin-pack`)** | `<project-root>/magpie-plugin-pack`（`https://github.com/hongmaple0820/magpie-plugin-pack`） | `docs/OPEN_SOURCE_GUIDELINES.md`（开源 12 项 v2.5）、`docs/RELEASE.md`、`docs/magpie-hud-v9-reference-benchmark.md`、`docs/magpie-hud-v9-master-plan.md`、`AGENTS.md`、`.agents/rules/never.md` |
| **跨宿主插件套件 (`dsh-plugin-pack`)** | `<project-root>/dsh-plugin-pack`（`https://github.com/hongmaple0820/dsh-plugin-pack`） | `docs/RELEASE.md`、`docs/SPEC.md`、`docs/TUTORIALS.md`、`docs/FAQ.md`、`catalog/source.json` |
| **记忆插件 / 9 端离线包 (`memloom`)** | `<project-root>/memloom`（`https://github.com/hongmaple0820/memloom`） | `docs/RELEASE.md`、`docs/site.js`、`GEMINI.md`、`release.ps1` |
| **个人技能与工作流仓 (`skills`)** | `<project-root>/skills`（`https://github.com/hongmaple0820/skills`） | `AGENTS.md`、`skills-catalog.json`、`SKILLS_INDEX.md`、`README.md`、`docs/media-workflow-guide.md` |

## 3. 作者与社区唯一常量（全项目照抄，严禁漂移）

| 字段 | 唯一标准值 |
| :--- | :--- |
| 作者署名 | `鸿枫 / hongmaple`（版权行 `Copyright 2026 鸿枫 (hongmaple)`，**严禁**误写为 `黄枫` / `huangmaple`） |
| 作者官网 | `https://scale-os.hongmaple.top/`（与单个项目官网严格拆分，禁止混用） |
| 项目官网 | 各项目独立地址，如 `https://hongmaple0820.github.io/<repo>/` 或自有域名 |
| 商业授权邮箱 | `2496155694@qq.com` |
| 微信 / QQ | `mapleCx330` / `2496155694` |
| QQ 技术交流群 | `628043364`（须注明「仅限技术交流，商业授权走邮箱/官网/微信/QQ」） |
| 微信公众号 | 「鸿枫技术栈」（复制源二维码至当前项目 `docs/assets/wechat-mp.png`，禁用 `loading="lazy"`） |
| X / B 站 | `https://x.com/hongmaple0820` / `https://space.bilibili.com/435181713` |
| 知识星球 / 赞赏边界 | 须明示「付费学习社群 / 赞赏均不替代商业授权」 |
| 社区区块命名 | 统一命名 **社区 / Community**（英文首字母大写） |
