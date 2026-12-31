# 跨站联邦数据 SSOT 与子站展示缺陷治理

适用场景：主站（SSOT）向 10+ 独立子站分发作品矩阵 / 友链 / 赞助位数据，子站靠运行期脚本（`portal-federation.js` 渲染器 + `maple-portal-fallback.js` 离线快照 + `maple-ecosystem-layer.js` 注入层）展示联邦卡片与导航菜单。以下规则来自一次「多站作品矩阵、友链显示异常」的截图排查、根因修复与全量回归，直接可抄。

## 1. 先判「数据源」还是「渲染层」

排查顺序固定为四步，禁止凭截图直接改渲染器：

1. **文案指纹定位渲染器**：截图先 OCR（如 RapidOCR，按 y/x 边界框排序输出），拿文案反查来源文件。
2. **读子站本地快照**：`assets/maple-portal-fallback.js`、`docs/maple-portal-fallback.js` 或 `public/maple-portal-fallback.js` 里 `window.__MAPLE_PORTAL_FALLBACK__ = {...}` 的真实字段。
3. **读渲染器**：确认卡片取哪个字段（`siteUrl`/`url`/`displayUrl`/`mono`/`githubStars`/`screenshotUrl`）。
4. **回到主站 SSOT**：能改主站就不改生成物与子站副本；改完统一重新分发。

**卡片渲染文案指纹表**（用于截图反查出处）：

| 指纹文案 / 行为 | 出处 |
| :--- | :--- |
| `访问官网 ↗`、`查看全部作品`、`#worksMatrix` 网格 | `portal-federation.js` 的 `createWorksRenderer` |
| `精选同系作品与开源生态伙伴站点。`、`申请友链 / 主站 ↗`、`直达站点 ↗`、`#friends` | `portal-federation.js` 的 `createFriendsRenderer` |
| 卡片封面 `img onerror="this.parentElement.style.display='none'"` 隐藏 `.fed-card-shot` | **截图加载失败时静默隐藏属有意设计**，别误判为「卡片缺图」缺陷；要查就查 `screenshotUrl` 可达性 |
| 当前站卡片自动高亮 / 置顶 | `mdc.isCurrentWork(w, workId)` 与 `mdc.filterFriendsForSubsite(payload, workId)` |
| 子站之间互相拉取的离线数据 | `maple-data-client.js` 的 `MASTER_NAV_LINKS` 与主机名别名表 |

> 隐藏模态里的节点（如 `msPortalWorksModal` / `msPortalFriendsModal` 内的网格）`getBoundingClientRect()` 宽高为 0 是**正常隐藏**，不是布局缺陷；判定前先查计算样式与祖先 `display/visibility`。

## 2. 主站 SSOT 的三类真实缺陷（改一处不算修完）

### 2.1 失效域名 / 退役主机名

- 真实案例：某作品与对应友链的地址被写成 `https://pinjia.scale-os.hongmaple.top/`（DNS NXDOMAIN），真实站点是 `https://pinjia.hongmaple.top/`；截图表现为卡片能显示但点击打不开。
- 同一条记录往往同时存在**两处 SSOT**：作品矩阵（如 `src/lib/works-data.ts` 的 `ALL_WORKS`）与友链（如 `src/lib/friends-data.ts` 的 `FRIEND_SITES`），必须一起改；同时改掉 `mono`（`host · 特性...`）、`displayUrl`、`siteLabel` 里的展示串。
- 修改后由分发脚本（`sync-federation-kit.mjs` 一类）重建 `maple-portal-fallback.js` 并同步到所有子站的 `assets/`、`docs/`、`public/`，**禁止手改生成物**。
- **退役主机名哨兵**：改完在所有生成物与子站本地快照中 grep 旧主机名，必须 0 命中（`pinjia.scale-os.<domain>` 这种「子站前缀 + 主站域名」的拼法是高发错误）。

### 2.2 指标键与作品 id 不一致（星标数取不到）

- 真实案例：指标同步脚本按仓库短名 `skills` 写入 `works-metrics.json`，作品 id 是 `maple-skills`，`getWorkGithubStars('maple-skills')` 取到 `null`，子站卡片星标位空白。
- 修复模式：读取侧做别名映射并保留历史键，不动指标文件本身；回归断言 `typeof githubStars === 'number' && githubStars > 0`。
- 通用规则：**凡 `githubUrl` 指向 `github.com` 的作品，快照里必须带正数 `githubStars`**；`null` / 非数值就是指标键漏配或同步脚本未跑。非 GitHub 仓库（自建站、gitee）允许为 `null`。

### 2.3 主机名别名表与展示字段分离

- `maple-data-client.js` 里的别名数组（如 `['holiday-engine', 'pinjia', '<旧主机名>', '<新主机名>']`）只服务 `isCurrentWork` / `filterFriendsForSubsite` 的匹配，防止旧快照与旧链接失配；**不得**把旧主机名再写进任何展示字段。
- 展示字段（`siteUrl` / `url` / `mono` / `displayUrl` / `screenshotUrl`）与匹配别名分开维护，审计脚本分别校验。

## 3. 子站注入层菜单显示缺陷与修复（`maple-ecosystem-layer.js`）

以下 4 类均来自实战回归，改完必须推进 `ECO_LAYER_VER` 并重跑分发：

1. **重复分组标题**：宿主自带「主站精选 / Master Picks」标题（`p.nav-more-label`、`.nav-more-head` 等）与注入的分组头叠加。修复：`ensureGroupHeader` 先查已有 `.nav-more-head, .nav-more-group, .nav-more-label, .mpe-menu-group`，或纯文本匹配 `^(主站精选|Master\s*Picks)$/i` 的直接子元素，命中即整块跳过。
2. **回退按钮错位 / 浮层通栏**：找不到可见 `<nav>` 时把回退菜单直接挂进 `<header>`，而 header 多为 `display:block`，导致按钮跑到左上角、菜单拉通栏。修复：已有 `.mpe-mm` 时若发现更合适的 `<nav>` 宿主则迁移并移除 `mpe-mm-header`；只能挂 header 时加 `mpe-mm-header` 类，样式 `display:flex; justify-content:flex-end; width:100%; box-sizing:border-box; padding:6px 16px 8px`。
3. **隐藏态被站点样式覆盖**：显式 `.mpe-mm-menu[hidden]{display:none!important}`，防止宿主 `display:grid/flex` 把 `hidden` 顶掉。
4. **长菜单垂直溢出**：`clampMenusToViewport` 除水平贴边外，`rect.bottom > vh - 8` 时设 `max-height: max(180, vh - 8 - max(8, rect.top))` + `overflow-y:auto!important` 并打 `mpe-menu-vfix` 类；`resize` 时连同 `max-height`/`overflow-y` 内联值一起清掉再重算，别只清水平样式。

## 4. 跨站巡检方法论（OCR 定位 → DOM 实证 → 网络核验）

- **OCR 只做指纹，不当下结论**：用边界框按 y 再按 x 排序，便于还原卡片/菜单版式；命中哪个站、哪段文案后再用 Playwright 打开该站实测。
- **Playwright 逐站审计**：`chromium.launch({ channel: 'msedge', headless: true })`，固定 viewport（如 1514×758）；每站输出一行摘要：脚本版本、回退按钮 `rect`、菜单 `rect/width/maxHeight/overflow-y/scrollHeight`、分组标题计数、`documentElement.scrollWidth - innerWidth`。
- **遮挡与隐藏分开判断**：同时记录 `getComputedStyle`（`display/visibility/opacity`）与 `elementFromPoint` 命中结果；`elementFromPoint` 命中正文说明被别的层压住，不一定是菜单自身 `display:none`。
- **跨站版本一致性**：同一份注入脚本在各站体积/版本可能不同（历史遗留），用脚本特征串或大小汇总一眼看出哪些站未同步。
- **全量 URL 巡检**：Node `fetch` 批量校验状态码，对失败项用 `tls.connect` 读证书 `valid_to` / `issuer` 区分「对方站点故障」与「我方链接写错」；DNS 用 DoH（`https://cloudflare-dns.com/dns-query?name=<host>&type=A`，`Accept: application/dns-json`）复核 NXDOMAIN。
- **证书过期不要改成 http**：对方站点证书 `CERT_HAS_EXPIRED` 时保持 `https://`，只记录并通知对方续期。主站外链守卫（`link-safety.ts`）会把 `http:` 判为 `http-insecure` 警告，导致该友链点击被升级成 `suspicious` 风险弹窗，等于把「对方证书问题」变成「我方体验缺陷」。

## 5. 改动验收清单

1. **主站 SSOT**：`tsc --noEmit` 0 错 + `eslint` 改动文件干净；两处数据源（作品 / 友链）都已改。
2. **联邦层**：推进 `ECO_LAYER_VER` 一个版本 → 重跑分发脚本 → 确认输出 `works=... friends=...` 且 13+ 子站全部同步成功。
3. **生成物自检**：`new Function(fs.readFileSync(file,'utf8'))` 校验生态层与快照脚本语法可解析。
4. **退役主机名零残留**：在主站 `scripts/federation/` 与各子站 `assets/`、`docs/`、`public/` 快照中 grep 旧主机名，0 命中；目标主机名出现在 `siteUrl`/`mono`/`url`/`displayUrl`。
5. **回归测试**：在联邦测试文件加一条断言——退役主机名不在快照中、作品 `siteUrl` 与友链 `url`/`displayUrl` 指向新主机、`maple-skills` 这类别名作品的 `githubStars` 为 `>0` 的数字。
6. **静态门禁**：`node scripts/workspace-audit.mjs --root <project-root>` 的两项联邦检查（`federation-link-hygiene` / `federation-metric-values`）通过；`--negative-test` 通过。
7. **交付口径**：主站需服务端重建/部署、各子站需逐站 `node scripts/deploy-site.mjs --target cloudflare` 一类命令；没有执行就明确写「线上未部署」，并列出待部署站点让用户排优先级。回写工作日志（日期 + 根因 + 改动文件 + 测试命令与结果 + 未部署项）。
