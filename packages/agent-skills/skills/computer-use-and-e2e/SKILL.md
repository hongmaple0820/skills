---
name: computer-use-and-e2e
description: Cross-OS computer-use and end-to-end browser/desktop testing discipline using accessibility/DOM trees, Set-of-Mark ID grounding, execution-based post-state verification, Windows native CUA hardening (CUIAutomation8 SetAutoSetFocus, 3-state physical input attribution, HOOK_LOST fail-safe, WM_NULL background chords, Calm 300ms guard, ValueFingerprint readback), and high-signal anti-flake test gates. Use when automating Windows/macOS/Web GUIs, hardening native desktop CUA sidecars, writing Playwright E2E suites, debugging flaky UI tests, or auditing visual scripts. 适用于跨系统电脑控制、Windows 原生 UIA 与安全钩子加固、浏览器与桌面端到端自动化测试、UI 视觉定位、离线视觉回归与稳定性门禁审计。
license: SEE LICENSE IN LICENSE
compatibility: Node.js 18+（审计脚本零 npm 依赖）与 Playwright / Windows UIA / macOS Accessibility 宿主
metadata:
  author: hongmaple0820
  version: "1.2.0"
  homepage: https://scale-os.hongmaple.top/
  standard: agentskills.io/v1
---

# computer-use-and-e2e

融合 **OSWorld**（执行后状态断言）、**OmniParser**（可交互区域 Set-of-Mark ID Grounding）、**Agent S**（经验增强分层恢复）与 **DeskDive / freefall / StarDive** Windows 原生桌控工程经验的跨系统电脑控制与端到端自动化测试规范。

## 1. 五条核心铁律

1. **三层感知级联（语义树优先于盲点坐标）**：
   - **L1 语义结构树（首选）**：Web 优先 Playwright DOM Snapshot / `getByRole` / `getByTestId`；Windows 优先 UIA（`win_native_ui_elements`）；macOS 优先 Accessibility Tree。
   - **L2 SoM 视觉编号定位（次选）**：自绘 Canvas/WebGL 或无障碍缺失界面，用 Set-of-Mark 检测框 + 语义编号（`click(id=...)`）替代直接猜测像素坐标。
   - **L3 DPI 锁定坐标兜底**：仅在锁定视口与缩放（`setViewportSize` + `deviceScaleFactor` 或线程级 `PER_MONITOR_AWARE_V2`）后允许坐标交互，严禁无视口约束的裸 `mouse.click(x, y)`。
2. **OSWorld 式执行后置状态断言（Post-State Verification）**：
   - 任何导航、点击、提交或后台写值后，必须区分**「已派发」与「已生效」**并断言真实目标状态（DOM/HTTP/文件/DB 或零明文 `ValueFingerprint` 回读核验），**严禁把“点击成功”或“首页 200”当成“业务完成”**；桌面端须在干净孤立运行态验真，并验证**退出进程树零残留**。
3. **零硬编码死等、反测试作弊与运行时异常捕获**：
   - 严禁 `waitForTimeout(ms)` / `sleep(ms)`；严禁提交无条件 `it.skip`/`.only` 与普通单测内的墙钟耗时断言（性能契约独立归入 `*.performance.test.*`）；
   - 测试夹具必须挂载 `pageerror` 与 `console.error` 监听器，零未捕获异常才算通过。
4. **Windows 原生桌控与人机共驾安全基线**：
   - 后台 UIA 必须用 **`CUIAutomation8` + `SetAutoSetFocus(false)`** 防偷焦点，COM 快查补齐密码祖先链隔离；
   - LL 钩子必须落实**三态溯源（`Physical`/`Synthetic`/`ExternalInjected`）+ 双钩强一致 + `HOOK_LOST` 熔断 + 单调时钟**，配合 **Calm 300ms 预点击护栏**、`Esc×2` 急停与逐字打字间隙熔断；
   - 后台组合键经 **`WM_NULL` 200ms 探活 + `AttachThreadInput` + RAII 256B `SetKeyboardState` 恢复**执行，绝不静默回退前台抢焦点。
5. **`>150k` 上下文视觉缓存卫生与离线视觉回归**：
   - 单主会话仅在 `<150k` tokens 内直读 1–2 张核验图，批量截图委派子 Agent 回传纯文本；离线视觉回归输出含 `failure_stage` 与 `rerun` 命令的 `report.json`，诚实区分“离线通过”与“真机验收”；绝不绕过 CAPTCHA 或人工安全确认。

## 2. 按需加载参考文档

| 任务场景 | 加载文档 |
| :--- | :--- |
| Windows / macOS / Web 三端定位级联、SoM 标注与权限安全边界 | `references/perception-and-grounding.md` |
| **Windows 原生 CUA 7 大底层避坑清单与离线视觉回归规范** | `references/windows-native-cua-and-visual-regression.md` |
| OSWorld 后置状态验证矩阵、桌面孤立验收、全路由 5 指标与 Agent S 恢复 | `references/e2e-verification-patterns.md` |

## 3. 随包零依赖 E2E 与桌控反模式审计脚本（7 项检查）

对任意仓库的 E2E 测试或桌控源码目录运行 `scripts/e2e-aci-audit.mjs`（支持 `--json` 与 `--negative-test`）：

```bash
node scripts/e2e-aci-audit.mjs --root "<project-root>"
node scripts/e2e-aci-audit.mjs --root "<project-root>" --json
node scripts/e2e-aci-audit.mjs --negative-test
```

新增检查：#6 `no-test-cheat-or-wallclock`（拦截提交的 `.skip`/`.only` 与普通单测墙钟耗时断言）；#7 `windows-native-cua-safety`（检出 Windows Win32/UIA 源码时校验 `CUIAutomation8`/`SetAutoSetFocus`、`WM_NULL` 探活与 `LLMHF_INJECTED`/`HOOK_LOST` 安全钩子）。
