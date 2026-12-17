# 调研方法、素材检索、多供应商策略与产品方案权衡

## 1. 外部项目、论文与文章「三层吸收法」

1. **标杆开源项目对标（萃算法与契约，不盲目搬仓）**：
   - 建立横向能力对标矩阵，记录目标仓精确文件与行号，并**显式列出「明确不借鉴清单」**（排除违背诚实原则的逆向接口、无关重框架；对 AGPL-3.0 仓库执行洁净室隔离）。
   - 参考克隆仓放隔离目录（如 `E:\project\maple\tmp\`）；实例：`magpie-hud v9` 对标 7 仓（`dsh-mnemon`、`dsh-our-free-model`、`orca`、`freefall`、`Coopanion`、`agent-hud-open`、`dsh-pet`），`scale-engine` 对标 LangGraph/AutoGen/CrewAI、gstack/superpowers/ECC、`cursor/plugins/pstack`、CodeGraph/Graphify/GitNexus。
2. **学术论文工程化转化**：从论文提取真实工程缺口并落地为确定性校验器（例：结合 CMU/Google SDD 研究落地 `scale-engine\src\spec\AcceptanceCompiler.ts` 与 `SpecDriftDetector.ts`）。
3. **社区文章实测校验**：先对标自身瓶颈（Token 体积、冷启动、构建体积、P99 延迟），只保留经实测有净收益的做法。
4. **外部引用强制入账门禁**：凡引入外部 GitHub 仓、技能或文章参考，必须登记到台账（上游 URL、角色、使用状态、License 审查状态，未审标 `review-required`），并由单测自动扫描防漏登（见 `scale-engine\docs\EXTERNAL_REFERENCES.md`、`tests\docs\externalReferences.test.ts`）。

## 2. 素材与免费公共资源检索（许可优先于“免费”）

铁律：**免费 ≠ 可商用**。完整 27 站素材索引与许可分层见 `E:\project\maple\ai-game-box\data\assets.js`。

| 资源类型 | 优先白名单来源 | 许可与合规避坑要点 |
| :--- | :--- | :--- |
| **品牌主视觉** | `assets/brand/` 矢量 SVG 源文件 | 官网副本放 `docs/assets/` 并做字节哈希校验，禁止占位横线或手绘近似符号（见 `scale-engine\assets\brand\BRAND_GUIDELINES.md`） |
| **3D 模型与动画** | Poly Haven、Quaternius、3DAssets.dev（支持 MCP）、KayKit、Kenney、Fab / Megascans、Mixamo | 优先 `CC0`；ABO / Sketchfab / Poly Pizza 含 CC BY 或混合许可，逐件核对品牌权与署名 |
| **PBR 贴图 / HDRI** | Poly Haven（8K CC0）、ambientCG、ShareTextures、CGBookcase | 优先带法线/粗糙度/置换完整通道的 CC0 整包 |
| **2D / UI / 图标** | Kenney、Lucide、OpenGameArt、itch.io | 警惕 `CC BY-NC` 与 `GPL` 传染性条款；CraftPix 免费包逐包核验商用范围 |
| **音效与音乐** | Sonniss GDC Game Audio（200GB+ 声明可商用）、Pixabay Audio、Freesound | Freesound 混排 CC0 与 NC，下载前强制过滤 `CC0` |
| **开放气象与地理源** | Open-Meteo、ECMWF × GFS、Wikimedia FP、NASA EPIC/Media、Internet Archive PD、USGS、OpenFreeMap、Mapterhorn DEM、Panoramax | 禁止未授权商业瓦片直连、硬编码 Unsplash 直链与虚构署名（`MapleSky\scripts\preflight.mjs` 自动拦截）；主视觉配真实摄影署名角标与 72 小时争议下架机制 |
| **UI 设计体系** | 「工程手册/规格书」纸质细网格风格、统一毛玻璃设计变量、`frontend-design` / `ui-ux-pro-max` | 配合反模式门禁，杜绝套娃式蓝紫渐变 AI 模板风 |

## 3. 多供应商（Multi-Provider）策略与容错治理

统一采用 **「统一抽象 + 能力分级 + 优先级路由 + 失败隔离 + 零静默降级」**：

1. **分级能力阶梯（Capability Tier）**：划分 `Level 1 core`（零外部依赖可独立闭环）→ `Level 2 full` → `Level 3 extreme`，外部供应商宕机不拖垮核心主链。
2. **优先级编排与单源失败隔离**：
   - 如 `scale-engine\src\memory\MemoryProviders.ts` 编排 Memloom / MemoryBrain / gbrain / MemOS / Custom HTTP；`MapleSky` 采用零 Key 主链 + 可选本地 Key 增强 + 同源边缘代理缓存（`functions/api/feeds/*.js`、`scripts/live-feeds-handler.mjs`）；官网留言板聚合 GitHub + Gitee Issues。
   - 任一源超时、403 限流或跨域失败时，仅降级该源并提示来源，绝不用失败源空数组覆盖健康源；GitHub 限流自动回退独立配额的 Search API。
3. **能力交集诚实原则**：降级链对外宣称上下文窗口、视觉或多模态能力时，**取链内全部成员的交集而非并集**，避免运行时截断。
4. **拒绝静默降级与凭据隔离**：探针失败显式上报阻塞原因与可执行修复命令（`autoFixCommands`），禁止伪造 `ok`；密钥仅走环境变量或本机加密 Vault；高成本生图/生视频采用 `create → run → wait` 异步状态机 + 预算熔断。
5. **真实演练烟测**：使用专用探测脚本（如 `scale-engine\scripts\workflow\provider-rehearsal.mjs`）定期对真实供应商验证超时、重试与回退路径。

## 4. 产品设计四步收敛与方案权衡五件套

### 产品设计四步收敛
1. **动工前四步核对**：拆解显性需求 → 明确「本次不动」的端/表/接口边界 → 立刻暴露口径冲突供拍板 → 3–5 句复述确认再开工（配合 `scale-engine\.scale\skills\DEFINE\` 歧义打分与访谈）。
2. **原型忠实、拒绝加戏**：不擅自添加多余说明小字或过度动态表单；以配置/后端为单一数据源。
3. **场景 × 规范矩阵查缺**：对照 `scale-engine\docs\SCENARIO_MATRIX.md` 审计 `covered / partial / gap`，先补核心 `gap` 再扩张新特性。
4. **可验收规格（EARS+）与全链路勾选**：区分机器可编译断言与需人工确认项（`needsHuman`）；交付前按「数据库/迁移 → 服务端校验与日志 → 运营后台 → 用户端 → 注释与文档」逐项核销。

### 方案设计与最优解权衡五件套

| 手段 | 适用时机 | 核心动作 | 参考路径 |
| :--- | :--- | :--- | :--- |
| **影响面定级** | 立项定档 | 按 `S / M / L / CRITICAL` 匹配规格模板与验收门槛 | `E:\project\scale-engine\docs\workflow\TEMPLATE_GUIDE.md` |
| **轻量 Spike 实测** | 并发/媒体/跨端高不确定性 | 写最小实验脚本获取真实耗时、内存与画质数据，拒绝纸上谈兵 | `scale-engine\docs\plans\2026-10-25-scale-concurrency-spike.md`、`scripts\media-spike\REPORT.md` |
| **Arena 量化对照** | 多条可行技术路径难取舍 | 同基线并排对比正确性、性能/体积、复杂度、维护成本打分选优 | `E:\project\scale-engine\src\prompts\ArenaWorkflow.ts` |
| **实用设计模式** | 多活动/多宿主/多导出扩展 | 优先策略+注册表、模板方法、适配器、显式状态机；单实现禁造 `AbstractBaseXxxFactory` | `E:\project\scale-engine\standards\modules\architecture-patterns.md` |
| **ADR 决策留痕** | 关键架构选型拍板后 | 记录最终选择、放弃方案理由及未来触发重评的阈值条件 | `E:\project\scale-engine\docs\06-DECISIONS.md`、`docs\plans\` |
