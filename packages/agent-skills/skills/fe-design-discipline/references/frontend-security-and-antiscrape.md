# 前端安全基线与分层防爬反滥用规范

覆盖前端运行时安全加固（XSS / CSRF / 凭据 / CSP / SourceMap）与生产级反爬虫、防刷防枚举策略。

## 1. 前端安全硬边界

| 风险面 | 强制防线 | 禁止反例 |
| :--- | :--- | :--- |
| **XSS / DOM 注入** | 富文本与 Markdown 先做白名单标签/属性清洗（剥离 `<script>`、`on*` 事件与 `javascript:` 伪协议）；常规文本一律用 `textContent` / 框架安全插值 | 直接拼接未清洗字符串进 `innerHTML`、`v-html`、`dangerouslySetInnerHTML`、`eval()`、`new Function()` 或 `document.write()` |
| **外链隔离（Tabnabbing）** | 所有新窗口链接 `<a target="_blank">` 必须带 `rel="noopener noreferrer"` | 裸写 `target="_blank"` 允许新开页通过 `window.opener` 篡改原页 |
| **认证凭据与 CSRF** | Refresh Token 仅存 `HttpOnly; Secure; SameSite=Lax/Strict` Cookie；Access Token 放内存不长期落 `localStorage`；写接口验证 `Origin` / `Referer` + CSRF Token | 把长效高权 Token 明文存 `localStorage` 且在控制台或 URL 参数中透传 |
| **CSP 与点击劫持防御** | 配置 `Content-Security-Policy`（禁用 `unsafe-eval`，限制 `script-src` 与 `connect-src`）与 `frame-ancestors 'none'` / `X-Frame-Options: DENY` | 完全不设 CSP 或在生产长期使用 `*` 通配放行第三方未审脚本 |
| **源码与敏态暴露** | 生产构建不向外网公开 `.js.map` / `.css.map`（或仅上传内部符号平台后删产物 `.map`）；手机号、身份证、邮箱等由服务端脱敏后下发，前端仅按掩码展示 | 在线上 JS 文件尾保留公开 `//# sourceMappingURL=app.js.map` 或由前端自行截断全量明文隐私 |

## 2. 分层防爬、防刷与反枚举体系

坚持**「合法 SEO / 真实残障辅助工具零误伤 + 机器批量采集高成本阻断」**原则：

1. **边缘 WAF 与行为校验（L1 拦截层）**：
   - 登录、注册、发短信/邮件、留言、导出、高算力检索等高价值接口接入边缘 Bot 管理或交互验证（如 Cloudflare Turnstile / 滑动行为验证），服务端必须完成一次性的 `siteverify` 验签，不可信前端标志位；
   - 按「IP + 设备指纹 + 账号」多维分级限流，超限返回 `429 Too Many Requests` + `Retry-After`。
2. **接口契约级防爬（L2 业务层）**：
   - **禁止深页码全库遍历**：列表采用不透明游标（Cursor Pagination）或匿名用户最大可翻页上限（如匿名最多浏览前 5 页），拦截 `page=9999` 自动拖拽；
   - **防账号与业务 ID 枚举**：登录、找回密码与注册校验返回模糊一致提示，业务主键采用非自增 ID（Snowflake / UUID / 签名混淆 ID）并加对象级鉴权（IDOR）；
   - **轻量诱捕与签名防重放**：表单内可放视觉隐藏且 `aria-hidden="true" tabindex="-1"` 的 Honeypot 蜜罐字段（屏幕阅读器与键盘跳过，自动填表脚本命中即静默拒收）；开放或高频数据接口叠加时间戳 + 短期动态请求签名校验防直接抓包脚本化。
3. **可观测与可降级（L3 运维层）**：
   - 放行声明规范的公开搜索引擎爬虫（Googlebot / Bingbot）仅限公开索引页；
   - 为每条风控/挑战规则保留配置开关与 `429` / 挑战触发率监控，防止误杀正常弱网或无障碍用户。
