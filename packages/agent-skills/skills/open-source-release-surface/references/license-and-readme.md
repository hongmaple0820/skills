# R1 / R2 / R4 / R5：双轨协议、三份 README、社区命名与作者常量

沉淀自开源升级总模板（R1/R2/R4/R5）与 `<magpie-plugin-pack>/docs/OPEN_SOURCE_GUIDELINES.md`（§1–§8）。

## 1. R1 双轨许可协议（`<项目名> Community License v2.0`）

- **骨架与语言**：基于 PolyForm Perimeter License 1.0.1 + Additional Terms，中英双语且**英文为准**；开头提供「一段话版本」让人 10 秒看懂，并注明「旧版本副本仍按取得时旧条款执行」。
- **两类标的必须列出真实路径**：
  - **Artifact（制品）**：npm 包清单、Release 整包、`dist/`、文档站点 → 任何用途（含企业内部与商业项目）**免费、免申请**。
  - **Source Code（源码）**：`packages/`、`plugins/`、`src/`、`scripts/`、`test/`、`docs/` 等源码与清单文件 → fork、二开、再分发、白标托管等商业用途须**付费书面授权**。
- **必含章节顺序**：定义 → Artifact 免费授予 → Source 商业授权 → 强制署名（含可直接粘贴署名块）→ 禁止用途 → 竞品限制 → 免责 → 第三方组件 → 商标 → 终止 → 杂项。
- **子包与字段一致性**：
  - 根 `LICENSE` 与所有子包 `packages/<pkg>/LICENSE` / `plugins/<pkg>/LICENSE` 必须逐字节一致（发版前 `sha256sum` 校验）；
  - 主包与全部子包 `package.json#license` 统一为 `SEE LICENSE IN LICENSE`；
  - 复用兄弟项目模板生成后，全局 `grep -niE '<模板项目名>|<模板专属组件>|Noncommercial|非商用免费'` 必须为 **0 命中**。

## 2. R2 三份 README 同步与双官网分离

- **三份文件**：根 `README.md`（中文主或按仓惯例）+ `.github/README.md`（英文）+ `.github/README.zh-CN.md`（中文镜像），内容完全一致，仅相对资源路径前缀不同（`docs/assets/` vs `../docs/assets/`）。
- **顶部三行信息块样板**（以 `magpie-plugin-pack/README.md` 为准）：
  1. **第一行**：作者 `鸿枫 / [hongmaple](https://scale-os.hongmaple.top/)` + 上游仓库 `github.com/hongmaple0820/<repo>`；
  2. **第二行**：许可证（徽章必须写 **「制品免费」**，禁写「非商用免费」）；
  3. **第三行**：**作者官网**（`https://scale-os.hongmaple.top/`）+ **项目官网**（`https://hongmaple0820.github.io/<repo>/`）+ 商业授权邮箱（`2496155694@qq.com`）。英文版对应 `Author Website` / `Project Website` / `Commercial Licensing`。
- **协议小节三行结构**：`✅ 免费——使用制品，无需任何授权` / `💼 付费——使用源码进行商业活动` / `📌 两种情形都适用（署名义务）`。
- **必备引流区块**：`📚 知识库（公开）`、`🧩 更多产品`、文末 `CHANGELOG.md` / `ROADMAP.md` / 教程 / FAQ 入口，以及指向**本项目自身**的 `## ⭐ Star History` 图表（严禁照抄兄弟仓 repo 名）。
- **多位开发者贡献者列表（Contributors）**：当项目存在多位开发者 / 贡献者（Git 历史 ≥ 2 位非 Bot 贡献者、`package.json#contributors` 多人或已合入社区 PR）时，三份 README 均须包含 `贡献者 / Contributors` 区块，逐人展示 **头像（Avatar）**、**名称 / 账号名**与**作者个人仓库 / GitHub 主页地址**（`https://github.com/<login>`）。推荐 HTML 头像网格：
  ```html
  <a href="https://github.com/<login>"><img src="https://github.com/<login>.png?size=96" width="64" height="64" alt="<name>" /><br /><sub><b><name></b></sub></a>
  ```
- **硬门禁**：`site-release-sync` 校验两份 README 顶部 30 行同时包含作者官网与项目官网标签及正确 URL，且无错拼作者名（附负向测试）；`release-surface-audit.mjs` 的 `r5-contributors` 检查多开发者项目的贡献者区块、头像与主页链接。

## 3. R4 统一命名：社区 / Community

- 「协议 + 作者 + 知识库 + 更多产品 + 赞赏 + 社群」一整块跨项目统一命名为 **社区 / Community**（英文首字母大写）；协议条款正文仍放「开源协议 / License」小节。
- **全面废弃旧命名**：`许可与支持` / `License & Support`、`作者与打赏支持` / `Author & Sponsorship`；锚点（如 `#sponsorship` → `#community`）与 i18n 键一并更名，旧键清零。

## 4. R5 作者与社区唯一常量（严禁改写）

| 项目 | 唯一标准值与边界说明 |
| :--- | :--- |
| 作者与版权行 | `鸿枫 / hongmaple` · `Copyright 2026 鸿枫 (hongmaple)`（**严禁**误写为 `黄枫` / `huangmaple`） |
| 作者官网 | `https://scale-os.hongmaple.top/`（不得与单个项目官网混用） |
| 公开知识库 | `https://my.feishu.cn/wiki/CtlXw9ZXQiDWf6kg8oVcBocfnWb` |
| 商业授权邮箱 | `2496155694@qq.com`（必须付费书面授权，赞赏/加群/知识星球均不可替代） |
| 微信 / QQ / QQ 群 | `mapleCx330` / `2496155694` / `628043364`（须注明「仅限技术交流」） |
| X / B 站 | `https://x.com/hongmaple0820` / `https://space.bilibili.com/435181713` |
| 微信公众号 | **鸿枫技术栈**；二维码源 `magpie-plugin-pack/docs/assets/wechat-mp.png` 或 `memloom/docs/assets/wechat-public.jpg`，复制到各仓 `docs/assets/` |
| 二维码展示规范 | **禁用 `loading="lazy"`**；加点击放大灯箱（click / Enter 开，Esc / 遮罩关，`aria-modal`）与 `data-fallback-src` / `onerror` 指向 `raw.githubusercontent.com` 原图 |
| 知识星球边界 | 若展示（枫琳agent社群），须显式写明「付费学习社群，**不是**商业授权通道」 |
| 多开发者贡献者展示 | 当项目存在 ≥ 2 位开发者/贡献者时，README 家族与官网「社区 / Community」区须展示贡献者列表（头像 + 名称 + 作者个人仓库/主页地址）；单人维护项目仅展示主作者 |
