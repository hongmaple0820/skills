# 跨系统电脑控制感知级联与定位规范

借鉴 **OmniParser**（Pure-Vision GUI Grounding）、**Agent S**（Agent-Computer Interface）与 Playwright Web-First Locators。

## 1. Windows / macOS / Web 三端感知决策表

| 平台 | L1 首选（语义树 / 结构句柄） | L2 次选（SoM 视觉编号） | L3 兜底（锁定上下文坐标） |
| :--- | :--- | :--- | :--- |
| **Web / Electron** | `getByRole` / `getByLabel` / `getByTestId` / ARIA Snapshot | 截图叠加编号框 `bbox`，按元素 ID 映射中心点 | `setViewportSize` + `deviceScaleFactor` 锁定后点击 |
| **Windows 桌面** | UI Automation 树（`win_native_ui_elements` 按 AutomationId/Name 操作） | 窗口局部截图 + OCR/控件框编号 | 绑定具体 `hwnd`/窗口矩形相对偏移点击，禁全屏绝对坐标 |
| **macOS 桌面** | AXUIElement 无障碍树（AXRole/AXTitle） | 视觉检测框编号（TuriX / OmniParser 模式） | 归一化逻辑像素（Points）相对目标窗口点击 |

## 2. 为什么拒绝脆弱选择器与裸坐标

1. **禁 `:nth-child()` 多级长链**：DOM 微调即雪崩；改用稳定语义属性（`role`、`name`、`data-testid`）。
2. **禁跨窗口全屏绝对像素**：多显示器、DPI 缩放（125%/150%/200%）或窗口偏移会直接点偏，必须先锁定窗口句柄/视口尺寸。
3. **动作前可交互性校验**：操作前确认元素可见（`visible`）、启用（`enabled`）且未被遮罩拦截。

## 3. 安全与控制红线

- 遇到 CAPTCHA、Turnstile、滑块人机校验或支付/二次认证页面时，立即停止自动操作并交由人工完成；
- 后台桌面控制优先使用作用域限定的窗口句柄，避免干扰用户当前前台焦点；
- 仅在受控测试沙箱中模拟文件上传与凭据输入，严禁将明文密码或 Cookie 写入脚本或日志。
