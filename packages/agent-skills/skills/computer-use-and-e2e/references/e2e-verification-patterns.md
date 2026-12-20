# OSWorld 后置状态验证与 E2E 稳定性模式

借鉴 **OSWorld**（Execution-Based Evaluation）与 **Agent S**（Hierarchical Error Recovery）。

## 1. 执行后置状态验证矩阵（Post-State Verification）

| 操作类型 | 禁止的虚假验收 | 必须验证的真实后置状态 |
| :--- | :--- | :--- |
| **表单提交 / 保存** | 点击 Submit 无报错即算过 | 断言成功提示 DOM + 后端 `2xx` 响应 + 刷新页面后持久化数据仍存在 |
| **文件导出 / 媒体产物** | 触发下载点击或 HTTP 200 即结束 | 校验字节数 `> 0`、二进制魔数头（PNG/JPG/WebP、MP4 `ftyp`）、FFmpeg 封面/真实时长，并扫 `server.log` 零 `ENOENT` / `ERR_DLOPEN_FAILED` / `ChunkLoadError` |
| **状态筛选 / 路由跳转** | URL 变化或按钮加了高亮类 | 断言目标视图容器可见、条目计数与实际过滤结果一致、`aria-pressed` 同步 |
| **桌面/CLI 联调与退出** | 开发态热更新或进程启动返回 0 | 在**干净孤立真实运行态**（关开发端口 → 剥离 `.env` → 极简系统 `PATH` → 临时 `LOCALAPPDATA` → 从 Release 目录启动真实 `.exe`）回归；调用关闭 3s 后校验主进程与子 `node.exe` 残留为 `0`，停止本地引擎后 `python.exe` 残留为 `0` |
| **富文本/外部草稿发布** | 接口返回成功即放行 | 发布前在真实渲染页做「所见即所得」HTML 审计，拦截原始 `|---|` 表格符、泄露的元数据行（如 `> digest:`）与乱码 |

## 2. 零硬等待与异常捕获模板

```ts
// ✗ 禁止：硬编码死等 + 无断言 + 未监听报错
await page.click('#save');
await page.waitForTimeout(2000);

// ✓ 标准：异常捕获 + Web-First 自动等待 + 后置状态断言
const errors: string[] = [];
page.on('pageerror', (err) => errors.push(err.message));
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(msg.text());
});

await page.getByRole('button', { name: '保存' }).click();
await expect(page.getByRole('status')).toContainText('已保存');
expect(errors).toEqual([]);
```

## 3. 全路由 5 指标、Mock/真机双轨与部署后边界验收

- **Playwright 全路由 5 项硬指标**：对全站核心路由巡检并同时断言 ① `HTTP 4xx/5xx === 0`、② `console/pageerror === 0`、③ `brokenImgs (naturalWidth === 0) === 0`、④ `documentElement.scrollWidth <= window.innerWidth`（覆盖 `1280` / `820` / `600` / `390px` 与 `light/dark × zh/en` 四组合）、⑤ 关键业务文案在场。
- **Mock 提速 + 真机压测双轨**：日常回归用本地可控 Mock（支持文件上传校验与 FFmpeg 实时生成真实 MP4）秒级跑通全链路；协议定型后必须用真机 GPU 跑真实推理暴露冷启动等待窗与显存回收问题。
- **线上部署后边界并发验收（不只看首页 200）**：并发覆盖 `OPTIONS` 预检与 CORS 头、缺失参数时的 `400` 容错、实时数据接口有效帧数与字段、SEO/PWA 元数据文件，以及二进制安装包直链的 `HEAD` 可达性与 `Content-Type`。
- **Agent S 分层错误恢复**：局部定位失败允许同一层面内重试（≤ 2 次，如换语义定位器或滚动入视口）；连续 2 次失败立刻上报上层规划器重规划，不陷入死循环。
- **视觉缓存卫生**：主会话超出 150k tokens 或需核验 `>=3` 张截图时，委派独立子 Agent 跑截图与对比，仅回传结构化文本摘要。
