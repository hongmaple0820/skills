# OSWorld 后置状态验证与 E2E 稳定性模式

借鉴 **OSWorld**（Execution-Based Evaluation）与 **Agent S**（Hierarchical Error Recovery）。

## 1. 执行后置状态验证矩阵（Post-State Verification）

| 操作类型 | 禁止的虚假验收 | 必须验证的真实后置状态 |
| :--- | :--- | :--- |
| **表单提交 / 保存** | 点击 Submit 无报错即算过 | 断言成功提示 DOM + 后端 `2xx` 响应 + 刷新页面后持久化数据仍存在 |
| **文件导出 / 下载** | 触发下载点击即结束 | 校验下载事件完成、目标文件字节数 `> 0` 且格式头/内容校验通过 |
| **状态筛选 / 路由跳转** | URL 变化或按钮加了高亮类 | 断言目标视图容器可见、条目计数与实际过滤结果一致、`aria-pressed` 同步 |
| **桌面/CLI 联调** | 进程启动返回 0 | 校验目标文件、配置键值或本地端口 `/healthz` 返回预期 JSON |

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

## 3. 四档视口与四组合视觉回归 + 分层恢复

- **四档视口与四组合**：官网与 Web 应用在 `1280` / `820` / `600` / `390px` 校验 `documentElement.scrollWidth <= window.innerWidth`，并覆盖 `light/dark × zh/en` 四组合。
- **Agent S 分层错误恢复**：局部定位失败允许同一层面内重试（≤ 2 次，如换语义定位器或滚动入视口）；连续 2 次失败立刻上报上层规划器重规划，不陷入死循环。
- **视觉缓存卫生**：主会话超出 150k tokens 或需核验 `>=3` 张截图时，委派独立子 Agent 跑截图与对比，仅回传结构化文本摘要。
