<!-- AUTO-GENERATED from skills-catalog.json via scripts/skills-health.mjs --sync-index. Do NOT edit manually. -->

# 个人 Agent Skills 索引（SKILLS_INDEX）

- **维护者**：鸿枫 / hongmaple（GitHub: `hongmaple0820` · 官网: https://scale-os.hongmaple.top/）
- **单一事实来源**：`skills-catalog.json`（本文件由 `node scripts/skills-health.mjs --sync-index` 确定性生成，受门禁逐字节校验）
- **全局联接目录**：`~/.agents/skills`（通过 `node scripts/link-skills.mjs` 同步，供 Local MCP Hub、Claude Code、Codex、Antigravity 自动发现）

---

## 1. 已上线 Skills（5 个）

| Skill ID | 版本 | 分类 | 标题 | 参考文档 / 脚本 | 全局联接 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| [`maple-dev-playbook`](./skills/maple-dev-playbook/SKILL.md) | `v2.0.0` | `engineering` | 跨项目端到端工程开发与发版指南 | refs: 5 / scripts: 1 | ✓ 已启用 |
| [`promo-video-2k`](./skills/promo-video-2k/SKILL.md) | `v1.0.0` | `media` | 2K 产品宣传片自动化制作工坊 | refs: 3 / scripts: 1 | ✓ 已启用 |
| [`open-source-release-surface`](./skills/open-source-release-surface/SKILL.md) | `v1.0.0` | `release` | 开源发布面 R1–R11 升级与门禁审计 | refs: 3 / scripts: 1 | ✓ 已启用 |
| [`multi-provider-architect`](./skills/multi-provider-architect/SKILL.md) | `v1.0.0` | `architecture` | 多供应商容错与能力分级设计器 | refs: 3 / scripts: 1 | ✓ 已启用 |
| [`fe-design-discipline`](./skills/fe-design-discipline/SKILL.md) | `v1.0.0` | `design` | 去 AI 模板味前端设计与窄屏验收 | refs: 3 / scripts: 1 | ✓ 已启用 |

### 技能明细与文档清单

#### `maple-dev-playbook`（v2.0.0）
- **定位**：覆盖立项调研、素材许可分层、多供应商容错、产品与方案权衡、多语言规范、临时产物治理、多端构建、五通道发版、数据统计观测、开源/闭源合规与 2K 宣传片推广闭环。
- **标签**：`engineering` · `playbook` · `multi-platform` · `release` · `multi-provider` · `compliance` · `i18n` · `promo-video`
- **参考文档**：[`references/compliance-and-promotion.md`](./skills/maple-dev-playbook/references/compliance-and-promotion.md)、[`references/engineering-standards.md`](./skills/maple-dev-playbook/references/engineering-standards.md)、[`references/project-catalog.md`](./skills/maple-dev-playbook/references/project-catalog.md)、[`references/release-and-multiplatform.md`](./skills/maple-dev-playbook/references/release-and-multiplatform.md)、[`references/sourcing-and-architecture.md`](./skills/maple-dev-playbook/references/sourcing-and-architecture.md)
- **配套脚本**：[`scripts/workspace-audit.mjs`](./skills/maple-dev-playbook/scripts/workspace-audit.mjs)
- **上游权威源**：`E:\project\maple\DEV-PLAYBOOK.md`、`E:\project\maple\development-playbook.md`、`E:\project\maple\open-source-upgrade-prompt.md`、`E:\project\scale-engine\docs\guides\END_TO_END_PROJECT_PLAYBOOK.md`

#### `promo-video-2k`（v1.0.0）
- **定位**：Web 与跨端产品 2K QHD 高质感宣传片工业化制作指南：基于 Chrome CDP Page.startScreencast Q96 录屏、RTX h264_nvenc 高码率编码、字幕/TTS 双轨分离与人声母带链、同源色板 HUD 排版、以及 24 宫格与黑屏/白屏/响度自动质检门禁。当需要为网页、桌面或 WebGL 产品制作演示视频、发版宣传片、重录模糊录屏或优化配音与成片质检时使用。
- **标签**：`promo-video` · `2k-cdp` · `nvenc` · `tts` · `qa`
- **参考文档**：[`references/capture-and-encoding.md`](./skills/promo-video-2k/references/capture-and-encoding.md)、[`references/narration-and-audio.md`](./skills/promo-video-2k/references/narration-and-audio.md)、[`references/visuals-and-qa-gate.md`](./skills/promo-video-2k/references/visuals-and-qa-gate.md)
- **配套脚本**：[`scripts/promo-qa-check.mjs`](./skills/promo-video-2k/scripts/promo-qa-check.mjs)
- **上游权威源**：`E:\project\ai-game-vault-promo\EXPERIENCE.md`、`E:\project\ai-game-vault-promo\output\DELIVERY_REPORT_V2.md`、`E:\project\ai-game-vault-promo\studio\run_pipeline_v2.py`

#### `open-source-release-surface`（v1.0.0）
- **定位**：鸿枫开源项目发布面标准化升级与合规审计指南（R1–R11 与开源规范 12 项）：覆盖双轨 Community License v2.0、三份 README 双官网分列、工程手册风零构建官网、社区命名与作者常量、路线图/更新日志三方一致与 Milestones 同步、品牌化交互 CLI、双语教程与 FAQ、站内文档阅读器与双源留言板、统计三方案、平台插件包 SSOT 文档及负向自测门禁。当需要新建开源项目、升级项目 README/官网/LICENSE/CLI 发布面或执行开源发版前合规审计时使用。
- **标签**：`open-source` · `release-surface` · `license` · `readme` · `docs-site` · `cli` · `i18n` · `qa`
- **参考文档**：[`references/cli-plugins-and-gates.md`](./skills/open-source-release-surface/references/cli-plugins-and-gates.md)、[`references/license-and-readme.md`](./skills/open-source-release-surface/references/license-and-readme.md)、[`references/site-and-docs.md`](./skills/open-source-release-surface/references/site-and-docs.md)
- **配套脚本**：[`scripts/release-surface-audit.mjs`](./skills/open-source-release-surface/scripts/release-surface-audit.mjs)
- **上游权威源**：`E:\project\maple\open-source-upgrade-prompt.md`、`E:\project\maple\magpie-plugin-pack\docs\OPEN_SOURCE_GUIDELINES.md`

#### `multi-provider-architect`（v1.0.0）
- **定位**：多供应商统一抽象、Capability Tier L1/L2/L3 能力阶梯、虚拟降级链能力交集诚实原则、单源失败隔离与零静默降级、高成本媒体异步状态机以及 provider-rehearsal 跨进程烟测设计指南。当设计或改造大模型网关、记忆后端、气象/媒体多源聚合、高成本异步任务或供应商健康检查与容错路由时使用。
- **标签**：`multi-provider` · `capability-tier` · `fallback` · `resilience` · `rehearsal` · `arbitration`
- **参考文档**：[`references/capability-tiers-and-abstraction.md`](./skills/multi-provider-architect/references/capability-tiers-and-abstraction.md)、[`references/provider-rehearsal-and-gates.md`](./skills/multi-provider-architect/references/provider-rehearsal-and-gates.md)、[`references/resilience-media-and-secrets.md`](./skills/multi-provider-architect/references/resilience-media-and-secrets.md)
- **配套脚本**：[`scripts/provider-config-audit.mjs`](./skills/multi-provider-architect/scripts/provider-config-audit.mjs)
- **上游权威源**：`E:\project\scale-engine\src\memory\MemoryProviders.ts`、`E:\project\scale-engine\src\dashboard\CapabilityOverview.ts`、`E:\project\scale-engine\docs\MEMORY_FABRIC.md`、`E:\project\scale-engine\docs\guides\MEDIA_ACTIONS.md`、`E:\project\scale-engine\scripts\workflow\provider-rehearsal.mjs`

#### `fe-design-discipline`（v1.0.0）
- **定位**：去 AI 模板味前端视觉设计与窄屏/多主题验收指南：沉淀工程手册风（纸质细网格+单强调色）与 iOS 26 液态玻璃三层材质体系、390px/600px/820px/1280px 窄屏导航防隐藏与零溢出规范、浅深色×中英四组合视觉回归、反冗余文案与四态交互纪律及零依赖静态反模式审计脚本。当设计或评审官网、Web 应用、Dashboard、响应式布局、深浅主题对比度或窄屏移动端适配时使用。
- **标签**：`frontend` · `design-system` · `engineering-manual` · `liquid-glass` · `responsive` · `a11y` · `qa`
- **参考文档**：[`references/anti-patterns-and-qa.md`](./skills/fe-design-discipline/references/anti-patterns-and-qa.md)、[`references/design-systems.md`](./skills/fe-design-discipline/references/design-systems.md)、[`references/narrow-viewport-and-a11y.md`](./skills/fe-design-discipline/references/narrow-viewport-and-a11y.md)
- **配套脚本**：[`scripts/fe-design-audit.mjs`](./skills/fe-design-discipline/scripts/fe-design-audit.mjs)
- **上游权威源**：`E:\project\scale-engine\docs\site.css`、`E:\project\scale-engine\standards\modules\ui-ux-discipline.md`、`E:\project\scale-engine\assets\brand\BRAND_GUIDELINES.md`、`E:\project\maple\magpie-plugin-pack\docs\site.css`、`E:\project\maple\MapleSky\src\styles\ios-glass.css`

---

## 3. 维护与迭代常用命令

```powershell
# 1. 脚手架创建新 Skill（自动登记 skills-catalog.json 并同步本索引）
node scripts/new-skill.mjs <skill-name> --title "<中文标题>" --desc "<用途说明>" --category "<分类>" --link-global

# 2. 同步本索引文档（修改 skills-catalog.json 或增删 references/scripts 后运行）
node scripts/skills-health.mjs --sync-index

# 3. 运行全量健康门禁 + 负向自测
node scripts/skills-health.mjs
node scripts/skills-health.mjs --negative-test

# 4. 核查 / 同步 ~/.agents/skills 全局目录联接
node scripts/link-skills.mjs --check
node scripts/link-skills.mjs
```
