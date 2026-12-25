# 零后端静态页计数：Abacus 公开计数与诚实降级规范

单文件 HTML、纯静态活动页、无 Worker/无数据库的小工具页也需要「浏览数 / 独立访客 / 今日访问 / 在线人数」。当项目**没有第一方 Worker + KV** 时，可用零 API Key 的公开计数服务 **Abacus**（`https://abacus.jasoncameron.dev`）作为真实外部计数源。原则只有一句：**有真实来源就显示，来源失败就显示 `—` 并说明，绝不写死、绝不本地随机补数**。

## 1. 何时选 Abacus，何时不要选

| 方案 | 适用 | 能力与限制 |
| :--- | :--- | :--- |
| 第一方 Cloudflare Worker + KV（`references/self-hosted-stats-worker.md`） | 官网、多项目、需要长期稳定与防污染 | 最可控；需要部署 Worker、配置 KV 与域名 |
| Vercount 脚本 | 展示型官网 | 只需 PV/UV；依赖第三方脚本与本页浏览口径 |
| **Abacus 公开计数（本文）** | 单文件 HTML、无后端静态页、活动页 | 零密钥、CORS 可浏览器直连；只有键值计数，需自行组合 PV/UV/今日/在线 |
| CounterAPI / Busuanzi | 不推荐作为浏览器直连主方案 | 实测 CounterAPI 可能 503/超时；Busuanzi 无 CORS，无法在页面脚本中读取数值 |

> 若已有第一方 Worker 或 Vercount 体系，不要为了「多一个来源」再叠加 Abacus；单一事实来源比多套计数互相矛盾更好。

## 2. 指标口径与键设计

统一使用 `/hit/<namespace>/<key>` 自增并返回 `{ "value": N }`，`/get/<namespace>/<key>` 只读查询。命名空间按环境拆分，键按指标拆分：

| 指标 | 键 | 计数时机 | 说明 |
| :--- | :--- | :--- | :--- |
| 累计浏览 `views` | `views` | 页面首次加载 `hit` 一次；之后定时用 `get` 刷新 | 每次打开页面都计入 |
| 独立访客 `visitors` | `visitors` | 仅当 `sessionStorage` 无本站标记时 `hit` 一次并写标记 | 同一会话内刷新不重复计；不采集设备指纹 |
| 今日浏览 `today` | `day-YYYYMMDD` | 首次加载 `hit` 一次 | 按用户本地日期切换键；跨天自动新键 |
| 在线人数 `online` | `p-<floor(now/30000)>` | 每 12 秒向当前 30 秒时间桶 `hit` 一次；`document.hidden` 时跳过 | 当前桶与上一桶的 `get` 求和近似在线人数；桶未创建返回 404 视为 0 |
| 行为事件（可选） | `evt-<action>` | 仅在真实用户动作完成时 `hit`/`bump` | 例如生成卡片、打开关于页；禁止页面加载即计数或用假数填充 |

- **命名空间**：线上固定为 `<product>-prod`（例如 `my-tool-prod`）；本地开发/测试必须用 `<product>-dev` 或直接不启用，防止本地刷新污染线上数据。
- **404 处理**：`/get` 查询不存在的键返回 404，按 0 显示，**不要为了初始化而额外调用 `hit`**（会把只读查询变成虚假流量）。
- **初始化顺序**：首载只对 `views`、`today`、`visitors`（首会话）调用 `hit`；其余刷新一律 `get`，避免每 12 秒刷新把 PV 顶高。
- **在线桶边界**：`floor(now / 30000)` 在 30 秒边界切换时允许短暂抖动；把桶号拼进 URL 时用安全字符（`p-<number>`），不要带空格或斜杠。

## 3. 诚实 UI 状态机

| 状态 | 显示 | 行为 |
| :--- | :--- | :--- |
| 初始加载中 | `…` | 中性占位，不显示 0（0 是真实值，不是加载态） |
| 成功 | 真实数值 | 正常显示，可标注「数据来源：第三方公开计数，略有延迟」 |
| 部分失败 | 成功项显示数值，失败项显示 `—` | 全局状态条显示「部分数据暂不可用，点此重试」，重试只重拉失败项 |
| 全部失败 | 全部 `—` | 状态条显示「统计服务暂不可用，点此重试」，保留手动重试，不清空已有成功值 |
| 本地预览 | 全部 `—` 或隐藏 | 提示「本地预览不参与线上计数」，禁止请求线上 namespace |

- **没有真实来源的指标直接隐藏**：例如「已生成卡片数」如果没有后端记录，就不要放上 HUD，也不要用随机数或 `localStorage` 计数假装真实。
- **离线缓存只做陈旧展示**：可在 `sessionStorage` 缓存上次成功值与时间戳，失败时显示「上次更新于 HH:mm」并保留 `—` 的重试入口；缓存值不得冒充当前值。
- **不自动兜底随机数**：禁止 `Math.random()`、`Date.now() % N`、本地自增等任何「看起来像数据」的假值。

## 4. 轮询、性能与多端布局

- 在线人数每 12–15 秒轮询一次即可；`document.hidden === true` 时跳过请求与刷新；`visibilitychange` 回到前台立即补一次并重置定时器；`pagehide` 时清理 `setInterval`。
- 请求失败采用指数退避（如 15s → 30s → 60s，上限 2 分钟），重试成功恢复常规频率。
- 所有请求加超时（`AbortController` 8–10 秒）与 `cache: 'no-store'`；错误只影响统计模块，`try/catch` 隔离，绝不能阻塞主页面渲染或弹错误框。
- **布局**：统计条属于 in-flow 内容，不做固定浮层；移动端若浮层 HUD 会遮挡正文或按钮，把统计条移入页脚 in-flow 区域，紧凑四格（浏览 / 访客 / 今日 / 在线），窄屏允许两行两列；来源与更新时间用小字放在统计条下方。数字变化时不要频繁触发 `aria-live` 播报，避免干扰读屏。

## 5. 最小实现骨架（浏览器端，零依赖）

```js
const BASE = 'https://abacus.jasoncameron.dev';
const NS = location.hostname === 'localhost' || location.protocol === 'file:'
  ? '' // 本地预览：不请求线上计数
  : '<product>-prod';
const pad = (n) => String(n).padStart(2, '0');
const TODAY_KEY = () => {
  const d = new Date();
  return `day-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
};

async function readCounter(key) {
  const res = await fetch(`${BASE}/get/${NS}/${key}`, { cache: 'no-store' });
  if (res.status === 404) return 0; // 未创建的键就是 0，不要用 hit 初始化
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  return Number(data.value);
}

async function hitCounter(key) {
  const res = await fetch(`${BASE}/hit/${NS}/${key}`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  return Number(data.value);
}

async function readOnline() {
  const bucket = Math.floor(Date.now() / 30000);
  const [cur, prev] = await Promise.all([
    readCounter(`p-${bucket}`),
    readCounter(`p-${bucket - 1}`), // 404 已折为 0
  ]);
  return cur + prev;
}
```

首载：先 `hit('views')`、`hit(TODAY_KEY())`，若 `sessionStorage` 无标记再 `hit('visitors')` 并写标记；随后统一用 `get` 刷新。所有调用由 `Promise.allSettled` 汇总，按项更新 UI 状态，不要一个请求失败让整个 HUD 空白。

## 6. 验证与验收清单

- [ ] 线上 namespace 与本地/测试 namespace 分离；在 `localhost` 下打开页面不产生线上计数
- [ ] 连续刷新 3 次：`views` 增长 3、`visitors` 仅增长 1、`today` 增长 3
- [ ] 断网/拦截请求后：失败项显示 `—`，状态条可点重试，恢复网络后数值回来
- [ ] 切到后台标签页 60 秒：无在线轮询请求；切回前台立即刷新
- [ ] `/get` 返回 404 时显示 0 而非报错；不存在用 `hit` 伪造初始流量
- [ ] 没有真实来源的指标已隐藏；代码中无随机数、无 `localStorage` 自增 PV/UV
- [ ] 移动端 390px 宽度下统计条不遮挡任何按钮与正文（在页脚或内容流内）
- [ ] 页面标注数据来源与「第三方计数可能延迟」说明；如替换来源，同步更新说明
