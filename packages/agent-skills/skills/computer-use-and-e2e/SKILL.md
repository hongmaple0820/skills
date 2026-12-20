---
name: computer-use-and-e2e
description: Cross-OS computer-use and end-to-end browser/desktop testing discipline using accessibility/DOM trees, Set-of-Mark ID grounding, and execution-based post-state verification. Use when automating Windows/macOS/Web GUIs, writing Playwright E2E suites, debugging flaky UI tests, or auditing visual scripts. 适用于跨系统电脑控制、浏览器与桌面端到端自动化测试、UI 视觉定位与稳定性门禁审计。
license: SEE LICENSE IN LICENSE
compatibility: Node.js 18+（审计脚本零 npm 依赖）与 Playwright / Windows UIA / macOS Accessibility 宿主
metadata:
  author: hongmaple0820
  version: "1.1.0"
  homepage: https://scale-os.hongmaple.top/
  standard: agentskills.io/v1
---

# computer-use-and-e2e

融合 **OSWorld**（执行后状态断言）、**OmniParser**（可交互区域 Set-of-Mark ID Grounding）与 **Agent S**（经验增强分层恢复）的跨系统电脑控制与端到端自动化测试规范。

## 1. 四条核心铁律

1. **三层感知级联（语义树优先于盲点坐标）**：
   - **L1 语义结构树（首选）**：Web 优先 Playwright DOM Snapshot / `getByRole` / `getByTestId`；Windows 优先 UIA（`win_native_ui_elements`）；macOS 优先 Accessibility Tree。
   - **L2 SoM 视觉编号定位（次选）**：自绘 Canvas/WebGL 或无障碍缺失界面，用 Set-of-Mark 检测框 + 语义编号（`click(id=...)`）替代直接猜测像素坐标。
   - **L3 DPI 锁定坐标兜底**：仅在锁定视口与缩放（`setViewportSize` + `deviceScaleFactor`）后允许坐标交互，严禁无视口约束的裸 `mouse.click(x, y)`。
2. **OSWorld 式执行后置状态断言（Post-State Verification）**：
   - 任何导航、点击、提交操作后，必须断言真实目标状态（DOM 变更、HTTP 状态、文件落盘、二进制魔数头或数据库记录），**严禁把“点击成功”或“首页 200”当成“业务完成”**；桌面端必须在**干净孤立的真实运行态**（剥离 `.env`、极简系统 `PATH`、临时 `LOCALAPPDATA`、从 Release 目录起真实可执行文件）验真，并把**退出进程树零残留**纳入必测项。
3. **零硬编码死等与全量运行时异常捕获**：
   - 严禁 `waitForTimeout(ms)` / `sleep(ms)`；改用 Web-First 自动重试断言或条件事件等待；
   - 测试夹具必须挂载 `pageerror` 与 `console.error` 监听器，零未捕获异常才算通过。
4. **`>150k` 上下文视觉缓存卫生与合规红线**：
   - 单主会话仅在 `<150k` tokens 内直读 1–2 张像素级核验图；批量截图/OCR 验收委派子 Agent 返回**纯文本**结构化结论，避免主会话 3–7× TTFT 缓存雪崩；
   - 绝不绕过 CAPTCHA、人机验证或未授权鉴权门禁，遇到阻断立即停机回报。

## 2. 按需加载参考文档

| 任务场景 | 加载文档 |
| :--- | :--- |
| Windows / macOS / Web 三端定位级联、SoM 标注与权限安全边界 | `references/perception-and-grounding.md` |
| OSWorld 后置状态验证矩阵、桌面孤立验收、全路由 5 指标、部署边界并发验收与 Agent S 恢复 | `references/e2e-verification-patterns.md` |

## 3. 随包零依赖 E2E 与电脑控制反模式审计脚本

对任意仓库的 E2E 测试或自动化脚本目录运行 `scripts/e2e-aci-audit.mjs`（支持 `--json` 与 `--negative-test`）：

```bash
node scripts/e2e-aci-audit.mjs --root "<project-root>"
node scripts/e2e-aci-audit.mjs --root "<project-root>" --json
node scripts/e2e-aci-audit.mjs --negative-test
```
