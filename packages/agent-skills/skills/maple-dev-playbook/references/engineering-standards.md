# 工程规范、多语言体系、多 Agent 协作与临时产物治理

采用 **「宪章总纲 + 跨语言通用层 + 技术栈按需加载层」**，兼顾严格门禁与常驻上下文瘦身（`<= 1,500 tokens`）。

## 1. 多编程语言与技术栈规范

| 层次 / 技术栈 | 核心硬约束 | 权威参考路径 |
| :--- | :--- | :--- |
| **宪章与跨语言通用层** | 编码风格、实证纪律、Git 提交规范、安全基线、测试规范；可机械阻断的规则通过 `scale rules audit --emit-shield` 下沉为门禁 | `<scale-engine>/standards/constitution.md`、`rules/common/`、`src/prompts/RulesAuditor.ts` |
| **Node.js / TypeScript / UTS** | 原生 ESM（推荐 Node >= 22）、零新增非必要依赖、`tsc --noEmit` → 平台 LSP（如 HBuilderX `cli lsp lint`）→ `node --check` 静态门禁优先；禁宽泛 `as TargetType` 绕过编译检查，字面量显式声明类型，模板传参严分数值绑定（`:block-size="16"` 非 `block-size="16"`），对空值/越界/NaN/异常显式防御；纯逻辑下沉 `lib/` | `<scale-engine>/rules/typescript/`、`<dsh-plugin-pack>/docs/SPEC.md` |
| **Rust 原生端 / Tauri v2** | Cargo workspace 分层（core 绝不依赖 GUI/Tauri）；发版跑 `cargo build --release` 与 `cargo test --release`；CI 启用 `swatinem/rust-cache@v2`；桌面与浏览器严格隔离原生能力（FS/系统设置/IPC/代理），无原生壳平滑回退；零 shell 注入 | `<project-root>/AGENTS.md`、`<project-root>/src-tauri/` |
| **Java / Vue 3 / uni-app x** | Spring Boot Controller 禁写 SQL；Vue 组件超 1 个接口编排抽 `composables/`；`uni-app x` 用 `uni.getWindowInfo()` 动态像素替代不一致的 `vh`/`%`，冷启动禁强弹授权框（用户主动点击按需申请最小权限）；WebGL2/3D/大 Canvas 与低频重页拆懒加载 chunk/独立分包并限制 DPR 上限与重绘节流；SQL 迁移幂等可重跑 | `<scale-engine>/standards/modules/stack-java-vue-uniapp.md` |
| **多 Agent 协作分工** | 通过 `AGENTS.md` 划分 Lane → 文件路径；关键改动由独立模型 `@verifier` 评审签字 `[approved]`；未获明确确认禁止 `git push`、打标签或发包 | `<magpie-plugin-pack>/AGENTS.md`、`.agents/rules/never.md` |
| **多后端与长任务规格** | 多端/多存储（KV / SQLite / 内存）行为一致并兼容旧数据；长任务用编号需求 `R1…Rn` + 可改/禁改清单 + 最多 3 次试错上限 | `<project-root>/docs/SPEC.md` |

## 2. 产品国际化（i18n）与文档同步规范

1. **界面与代码语言分工**：面向用户的界面文案、错误提示、注释（解释「为什么」）、测试断言统一用自然中文（不夹生半译）；代码标识符、命令与协议字段统一英文。
2. **双侧键树零差异硬门禁**：`locale/zh.json` 与 `locale/en.json`（或内联词典 `data/i18n.js` / `releases.js`）必须递归校验完整键树完全相等，`data-i18n` 引用的每个键两侧均存在，缺键或孤儿键直接阻断构建。
3. **三份 / 四份 README 同源同步**：按项目惯例采用根 `README.md` + `.github/README.md`（英文）+ `.github/README.zh-CN.md`（中文镜像）；若根 `README.md` 为英文主版，则额外维护 `README.zh-CN.md`。仅相对资源路径前缀不同，顶部语言切换与锚点按语言匹配（`#internationalization` / `#国际化`）。
4. **插件包自包含双语文档**：每个宿主插件包由单一生成器（如 `dsh-plugin-pack\packages\dsh-agent-pack\lib\plugin-docs.js`）生成 `README.md`、`README.zh-CN.md`、`assets/preview-en.svg`、`assets/preview-zh.svg`，无实拍图时须明示为示意图。

## 3. 临时脚本、缓存与产出物清理治理

核心铁律：**仓库零污染，目录即发布物**（临时文件落入发布目录既会暴露敏感信息，又易触发 413 体积超限）。

| 产物类型 | 隔离与清理规则 | 参考路径 |
| :--- | :--- | :--- |
| **一次性调试/探针脚本** | 严禁堆放仓库根；统一落 `.tmp/` 或系统临时目录，用完即删；发版前扫描 `_diag*.cjs`、`_probe*`、`_verify_*`、`_tmp_*` | `scale-engine/standards/modules/resource-governance.md`、`scripts/preflight.mjs` |
| **测试截图与构建时间戳** | 截图放 `.tmp-shots/` 用完即清；清理 `.vitest/`、`.data/replays/`、根目录 `vite*.timestamp-*.mjs`、`vitest*.timestamp-*.mjs`、`*.bak-*`、`*.tsbuildinfo` | `scale-engine/docs/RESOURCE_GOVERNANCE.md`、`docs/workflow/templates/resource-cleanup.md` |
| **超大原生构建缓存** | `src-tauri/target`、`android/app/build`、`android/.gradle` 在整目录平台上传前临时 `mv` 到项目外暂存区，验收后移回，防上传体积超限（413） | `<project-root>/docs/DEPLOY.md` |
| **旧构建残留与打包泄露** | `package.json#files` 白名单控制 tarball；构建自动清旧 SPA 与失效 `docs/pages/*.js`；`npm pack` 门禁禁止包含 `.env`、`daemon.lock`、`*.sqlite3` | `<scale-engine>/scripts/workflow/cleanup-dashboard-legacy.mjs`、`scripts/docs/build-pages.mjs` |
| **禁止误删红线** | 绝不清理平台绑定元数据、记忆目录、`LICENSE`、`THIRD-PARTY-NOTICES.md`、`docs/assets/` 品牌与二维码资产（本机保留清单见 `release-and-multiplatform.local.md`） | `skills/maple-dev-playbook/SKILL.md` |

## 4. 跨平台环境已知坑与规避模式

- **Windows Git Bash GNU tar 盘符误判**：解压离线包测试时若用 shell `tar` 会把 `C:` 识别为远端主机报错；跨平台脚本统一用 Node 编写，避免依赖 shell 路径拼接。
- **只读镜像源阻塞 npm publish**：本地 `.npmrc` 指向只读镜像时，发版脚本必须显式传入 `--registry=https://registry.npmjs.org/`；lockfile 里的 `resolved` 也应指回官方源（保留 integrity）。
- **Node 22 原生 `fetch` keep-alive `ECONNRESET`**：复用被服务端关闭的长连接时偶发重置，仅针对 `ECONNRESET` 做有限次重试，不修改业务逻辑。
- **Windows 并行测试/钩子中的 `git ETIMEDOUT`**：禁止在 Stop hook 或高频检查中先循环执行 `git --version` 探测再执行 `git status`（Windows 下并发启动慢会引发 `5s × N` 级联超时）；应跳过绝对路径不存在的候选，直接执行目标 git 命令且仅在 `ENOENT` 时回退下一候选（超时留足 15s）。
- **Windows NTFS 冒号 ADS 陷阱**：Next.js 16 默认 Turbopack 会生成带冒号的外部模块分片（如 `[externals]_node:child_process_*.js`），Windows NTFS 会把冒号后写入 Alternate Data Stream 导致主文件 0 字节、拷贝/NSIS 打包后丢失引发 `ChunkLoadError`；须切 `next build --webpack` 并在打包门禁拦截冒号文件名与 0 字节分片。
- **拒绝假阳性工具链探针与动态系统目录隔离**：找不到命令时严禁回退裸字符串（如 `"ffmpeg"`），须 `statSync` + 执行 `-version` 校验退出码；便携 `node.exe`/`ffmpeg.exe`/`libvips-*.dll` 内置到 `bundled-server/runtime`，桌面壳启动时注入 `FFMPEG_PATH` 并置顶子进程 `PATH`；读取 `%LOCALAPPDATA%` 等动态系统目录须做运行时隔离，防 webpack 构建期静态追踪触发 `EPERM`。
- **单卡 8GB VRAM 显存互斥与进程树回收**：本地 GPU 推理与混剪统一接入 `acquireGpuLock` 串行互斥防爆显存；Windows 下 Python 后台引擎含多层子进程（主服务 → resident_worker → worker/precompile），仅 `process.kill(pid)` 会留孤儿进程死占显存，必须用 `taskkill /F /T /PID` 清理整棵进程树。
- **跨机路径重映射、全状态对账与外部富文本全内联化**：SQLite 跨目录/跨 OS 迁移后绝对路径必然失效，统一用 `resolveAssetDiskPath` 按文件名重映射到当前 `ASSET_DIR`，`reconcileAssets` 覆盖 `ready` 与 `review` 全状态并在接口层过滤失效 `coverId`；微信等外部平台编辑器丢弃 `<style>` 和 `class`，输出层必须将表格、代码块、图注样式全内联化。
- **绝不只信 Dev Server 热更新与磁盘卫生纪律**：Vite/Next 开发态按需编译会掩盖未访问页的构建/类型错误，合入前必跑全部目标端（Web/微信/支付宝/桌面）全量生产构建并核对时间戳、体积与路由注册表；提交坚持 `git add -- <files>` 精准暂存；清理历史目录或大缓存前，先全局搜跨仓引用 → 迁移依赖并用 SHA-256 核对一致 → 补齐 `.gitignore`（如 `*.local.py`）再删原目录。
