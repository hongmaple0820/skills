# 给单文件静态页接入真实第三方计数（可直接发给 Agent）

> 适用：单个 HTML 文件 / 纯静态页，没有后端和 Cloudflare Worker，需要在页脚显示「浏览 / 访客 / 今日 / 在线」真实统计，并遵守诚实降级规范。
> 使用方式：复制下面整段，把 `<...>` 占位符替换为项目事实后交给 Agent。

```text
请为 <项目名>（入口文件：<index.html 路径>）接入真实第三方访问统计。要求如下：

1. 数据源：使用 Abacus 公开计数（零 API Key，浏览器可直连）：
   - 自增并读取：https://abacus.jasoncameron.dev/hit/<namespace>/<key> → { "value": N }
   - 只读查询：https://abacus.jasoncameron.dev/get/<namespace>/<key>
   - 线上 namespace 用 `<product>-prod`；localhost / 127.0.0.1 / file:// 一律不请求线上计数（显示 — 或提示本地预览不计数）。
2. 指标口径：
   - 累计浏览 views：首载 hit 一次，后续 get；
   - 独立访客 visitors：sessionStorage 无标记时 hit 一次并写标记；
   - 今日浏览 today：键 day-YYYYMMDD（本地日期），首载 hit 一次；
   - 在线人数 online：用 30 秒时间桶键 p-<floor(now/30000)>，每 12–15 秒对当前桶 hit 一次，读取当前桶与上一桶求和；document.hidden 时跳过，visibilitychange 回前台补一次。
   - 任何其他指标（如“已生成卡片数”）如果没有真实后端记录，直接隐藏，不要显示假数。
3. 诚实 UI 状态：
   - 初始占位 `…`；失败项显示 `—`，成功项保留真实数值；出现「部分数据暂不可用，点此重试」状态条，点击只重试失败项；
   - 禁止 Math.random、本地自增、localStorage 伪造 PV/UV，禁止为了初始化对 /get 404 的键调用 hit；
   - 统计条放在页脚或内容流内，不做固定浮层；移动端 390px 宽度下两行两列、不遮挡正文与按钮；小字注明数据来源为第三方公开计数、可能有延迟。
4. 工程约束：
   - 统计模块独立 try/catch 与 AbortController 超时（8–10 秒），失败不影响页面主功能；
   - 缓存用 sessionStorage，带时间戳，只用于显示“上次更新时间”，不得冒充当前值；
   - 保持单文件、零外部依赖（除该公开接口请求）。
5. 验收：
   - 本地打开不请求线上 namespace；
   - 连续刷新 3 次：views +3、visitors +1、today +3；
   - 拦截统计请求时显示 — 与重试按钮，恢复后可重试成功；
   - 切后台 60 秒无在线轮询；切回前台立即刷新；
   - 附上改动说明与已知限制（第三方可用性、延迟、无法防刷）。
```
