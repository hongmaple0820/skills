# 安全纵深、防 SQL 注入、RBAC/ABAC 鉴权与验证码防刷

## 1. 防 SQL 注入与数据访问红线

- **100% 参数化绑定**：所有 SQL 必须走 PreparedStatement / 参数化占位符（`$1`/`?`/`#{param}`）；**严禁**任何字符串拼接（JS 模板字符串 `` `SELECT ... ${id}` ``、Python `f"SELECT ... {id}"`、`+ req.query.x`、MyBatis `${param}`）。
- **动态排序与列名唯一白名单**：无法使用参数绑定的表名/排序字段（`sortBy` / `order`），必须先经过 `ALLOWED_SORT_COLUMNS` Map 精确映射（`'createdAt' -> 'created_at'`）并校验 `ASC`/`DESC` 枚举；未命中直接拒绝或回退默认排序。
- **最小权限账号与隔离**：应用连接数据库使用只具备业务库 CRUD 权限的账号，严禁生产应用直连 `root` / `postgres` 超级管理员或执行多语句批处理（禁开 `allowMultiQueries=true`）。

## 2. RBAC/ABAC 权限模型、多租户与防越权

```text
请求到达 -> 认证拦截器验签 JWT (验证 iss/aud/exp + 黑名单版本号)
         -> 解析 (userId, tenantId, roleKeys, scopes)
         -> 路由级 RBAC 注解/中间件核验功能权限 (perm:order:write)
         -> Service 层校验对象级归属 (resource.tenant_id == ctx.tenantId && resource.owner_id == ctx.userId)
```

1. **终结 IDOR（水平/垂直越权）**：单凭角色拥有 `order:read` 不足以读取任意订单；所有按 ID 查询、修改、删除、下载导出接口，SQL/Service 层必须叠加 `WHERE id = ? AND tenant_id = ?`（非管理员叠加 `AND owner_id = ?`）。
2. **多租户隔离（Row-Level / Context Injection）**：从已验签 JWT 上下文提取 `tenant_id`，**绝对禁止相信前端传参里的 `tenantId`**。
3. **身份认证与密码学规范**：
   - 密码存储仅允许 **Argon2id** 或 **bcrypt**（带每用户独立随机盐）；**严禁**使用 `MD5`、`SHA-1` 或无盐 `SHA-256` 存密码；
   - JWT 密钥从环境变量/KMS 注入并支持 `kid` 平滑轮换（严禁代码硬编码）；Access Token 短周期（`10–15 分钟`），Refresh Token 单次旋转并可经 Redis 版本号立即吊销。

## 3. 防攻击与网关限流基线

- **四层防护**：WAF 拦截扫描器与恶意载荷 → 网关限制 `Content-Length`（普通 JSON `<= 1MB`）与连接超时 → Token Bucket / Redis Lua 滑动窗口限流（按 IP / User / Route 分桶）→ 核心写接口熔断隔离。
- **SSR/文件上传防线**：禁止直接拼接用户路径读取本地文件（统一 `path.resolve` + 根目录前缀强校验）；上传按 Magic Bytes 校验真实文件头、重命名随机 UUID 存储对象存储并剥离执行权限。

## 4. 验证码体系与防短信/邮件轰炸规范

| 防护环节 | 企业级标准落地 |
| :--- | :--- |
| **前置人机校验** | 发送短信/邮件 OTP 前必须先验证一次性人机挑战（Cloudflare Turnstile / 服务端轨迹滑动验证码），验证消费即作废 |
| **四维频率与日配额** | ① 同手机号/邮箱冷却 `60s` + 单日上限 `<= 10` 条；② 同 IP 分钟/小时限流；③ 同设备指纹限流；④ 全局异常发送突增熔断告警 |
| **生成、存储与核销** | 使用 `crypto.randomInt` CSPRNG 生成；服务端只存 `HMAC/SHA256(code + salt)` 与 `ttl <= 5min`；**严禁在任何正常响应体或日志里回传明文 `captchaCode` / `smsCode`**；连续失败 `>= 5` 次立即作废旧码防撞库 |
| **防账号枚举** | 「发送验证码 / 登录 / 找回密码」统一返回模糊一致响应与相近耗时，不向未认证方暴露账号是否已注册 |
