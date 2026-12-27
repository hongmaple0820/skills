# 多站联邦自同步、移动端 360px 验收与双托管发版 · 通用提示词模板（v1.0）

> 用法：将 `<尖括号>` 替换为你的主站域名、子站仓库清单与 Cloudflare/GitHub 目标，直接交给 Agent 执行跨仓联邦升级、移动端精修与安全发版。

---

## 背景与目标

我们需要对主站 `<主站名，如 scale-os>`（`<主站路径>`，线上 `<https://主站域名>`）及以下子站矩阵：
`<子站清单，如 beacon-of-ash / skills / ai-game-box / model-atlas / MapleSky ...>`
完成 **统一联邦数据接入（纯数据层 v2.2.0）+ 360px 移动端零溢出/零畸变精修 + 各自项目发版自同步 + Cloudflare Pages / GitHub Pages 双托管发布与线上 200 核验**。

## 约束红线

1. **主站只提供纯数据与二维码 SSOT，绝不向子站注入统一 UI/CSS**；各子站保持自身主题风格并完全独立维护本站公告。
2. **零新增依赖**：联邦同步器、门禁脚本与构建辅助脚本全部使用原生 Node.js ESM（兼容 Windows / macOS / Linux，禁用 `cp -r` / `rm -rf` 等 POSIX 命令，用 `fs.cpSync` / `fs.rmSync` 替代）。
3. **非阻塞自同步**：子站发版前同步主站数据与 3 张社群二维码（群码 / 知识星球 / 公众号）时，原地单副本覆盖；主站异常或断网时自动保留本仓本地兜底继续发布，绝不阻断发版。
4. **0ms 秒显三码 + 热替换**：子站图片绑定使用 `MapleDataClient v2.2.0` 的 `bindResilientImg`（0ms 渲染本地同步备份，后台离屏 `new Image()` 探测主站 `/api/assets/*` 解码后热替换，零冷启动白框）。
5. **精准暂存与工作区清洁**：未获用户确认不擅自 `git push` 或打 Tag；不把一次性调试/探测脚本或纯 `generatedAt` 时间戳变更混入提交。

## 执行清单

### 1. 主站 SSOT 与边缘性能
- 核对 `/api/sponsors?surface=subsite`（`slot: 0` 固定主站官网、`sponsored: false`）、`/api/works`、`/api/friends` 与 `/api/assets/[key]` 均开启 `Access-Control-Allow-Origin: *`、`ETag` 与边缘 SWR 缓存（`public, max-age=300, s-maxage=3600, stale-while-revalidate=86400`）。
- 核对主站全站二维码统一收敛至 `/api/assets/*` 常量文件，彻底清除写死的旧图片路径与 `loading="lazy"`。

### 2. 子站联邦与移动端 360px 精修
- 分发最新 `maple-data-client.js`（v2.2.0）、`maple-portal-fallback.js`、`scripts/sync-master-bundle.mjs` 与 3 张二维码至目标子站。
- 为所有子站逐项落实：
  - 顶部置顶轮播（`<=5` 滑动圆点、左右箭头、居中排版、4500ms 节奏、`prefers-reduced-motion` 走 `is-instant` 不停轮播），非激活绝对定位帧必配 `visibility: hidden; pointer-events: none; aria-hidden="true" tabindex="-1"`；
  - CSS Grid 显式 `minmax(0, 1fr)` + 子项 `min-width: 0`，页面外壳用 `overflow-x: clip`（非 `hidden`）；
  - 二维码白底/边框移至外层 `.qr-frame`，`<img>` 去掉固定正方形属性并设 `box-sizing: content-box; width: auto; height: auto; padding: 0; border: 0; object-fit: contain`（严格 `distort === 0`）；
  - 推进静态站 `index.html` 的 `?v=YYYYMMDDx` 缓存戳。

### 3. 本地门禁与 360×800 Headless Chrome 实测
- 跑通各仓 `typecheck` / `lint` / `docs:check` / `docs:health` / `site-contract` 与单元测试（全部退出码 `0`）。
- 本地起服并用 Headless Chrome CDP（`360×800, DPR 2, mobile`）逐站核验：`vw === 360`、`docOv === 0`、`overlaps === []`、`inactiveHiddenAll === true`、`qrBroken === 0`、`qrMaxDistort === 0`、`runtimeErrors === []`。

### 4. 发版部署与线上边界验收
- 各子站 `scripts/deploy-site.mjs` 串起「非阻塞 `sync-master-bundle.mjs` → 强门禁校验 → `wrangler@4.160.0 pages deploy <dir> --project-name <name> --branch <branch> --commit-dirty=true` → 线上 HTTPS 200 核验」。
- 自定义域名绑定走幂等 Cloudflare REST API（将 `8000018` 视为已绑定成功），GitHub Actions 工作流缺 Secrets 时明确失败退出而非静默跳过。
- 发布后并发核验首页、关键 CSS/JS、兜底快照、全部二维码与核心 API 返回 HTTP `200` + 正确 `Content-Type`，产出前后对比汇总表交付。
