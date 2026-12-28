# Windows 原生桌控（CUA）底层避坑清单与离线视觉回归规范

> 源自 `DeskDive`、`freefall`、`StarDive` 与 `Kestrel win-native-mcp` 的 Windows 原生源码级实盘经验沉淀。

---

## 1. Windows 原生桌控 7 大底层避坑清单

1. **后台 UIA 严禁偷焦点（`CUIAutomation8`）**
   - `CUIAutomation` 执行 `InvokePattern` / `ValuePattern.SetValue` 默认会把系统焦点切给目标控件，破坏“无扰后台操控”契约。
   - 后台模式必须实例化 **`CUIAutomation8`**，转型 `IUIAutomation2` 并调用 **`SetAutoSetFocus(false)`**，随后回读 `AutoSetFocus()` 二次确认。
   - COM 快查（`FindAllBuildCache`）返回的扁平结果会丢失父链上下文：读取 `CurrentValue` 或执行写操作前，必须用 `RawViewWalker` 向上追溯祖先校验 `IsPassword`，防止密码框子控件漏判泄密。

2. **物理接管钩子：三态溯源 + 双钩强一致 + 丢钩 Fail-Safe + 单调时钟**
   - 不可仅凭 `dwExtraInfo != OUR_TAG` 区分真假人工输入；必须叠加 `LLMHF_INJECTED | LLMHF_LOWER_IL_INJECTED`（鼠标）与 `LLKHF_INJECTED | LLKHF_LOWER_IL_INJECTED`（键盘）实现 **`Physical` / `Synthetic` / `ExternalInjected`** 三态溯源。
   - 鼠标钩子与键盘钩子必须**强一致**（任一安装失败即回滚清理并报错），否则键盘钩子失败会导致 `Esc×2` 急停悄悄失效。
   - 消息泵异常退出必须置 `HOOK_LOST = true`（Fail-Safe 拒绝后续一切动作）并显式 `UnhookWindowsHookEx`；计时一律用单调时钟（`Instant`），禁止 `SystemTime::now()` 受 NTP 校时影响。
   - 长文本打字与多步批处理循环的字符/步骤间隙必须轮询 `agent_may_act`，确保用户按键或移动指针可在 `<= 10 ms` 级熔断。

3. **后台组合键不切前台（`post_background_chord`）**
   - 对后台窗口发送 `ctrl+a` / `ctrl+c` / `ctrl+v` 严禁偷偷回退到前台 `SendInput`。
   - 标准安全链路：`SendMessageTimeoutW(hwnd, WM_NULL, 0, 0, SMTO_ABORTIFHUNG, 200)` 探活（防挂死窗锁死 sidecar）→ `AttachThreadInput` → 备份并修改 256 字节 `GetKeyboardState`/`SetKeyboardState` → 投递修饰键与主键消息 → 等待 `25 ms` 出队 → **RAII Guard 无条件恢复原键表并 Detach**。

4. **前景输入可靠性、Calm 护栏与 Win11 适配**
   - **Calm `300 ms` 预点击护栏**：点击前观察 300ms，指针漂移 `>= 3 px` 立即安全取消，杜绝人机抢鼠标。
   - **Win11 记事本打字与多击退化**：`KEYEVENTF_UNICODE` 逐字留 `15 ms` 间隔；合成双击/三击显式递增 `MOUSEINPUT.time`（如 `60ms` 步进 / `10ms` 抬起）；UTF-16 批量发送若部分失败（`sent % 2 == 1`）自动补发抬键防卡键。
   - 遵循 `GetSystemMetrics(SM_SWAPBUTTON)` 适配左手鼠标；扫描码通过前景线程 `GetKeyboardLayout` + `MapVirtualKeyExW` 锁定按下/抬起一致；`SetForegroundWindow` 后做 `150 ms`（10ms 步进）前景落定轮询。

5. **区分“已派发”与“已生效”：零明文 `ValueFingerprint` 回读核验**
   - `set_value` 完成后通过正逆双哈希 `ValueFingerprint` 回读比对并输出 `verified: true/false`，全程不打印/滞留明文内容。
   - 单应用私密共享绑定 **`PID + 进程启动时间`**（防 PID 复用）且 Fail-Closed，失败绝不静默回退全屏。

6. **防线程池 DPI 污染 & Win11 WGC 双保险**
   - 多线程/库嵌入场景下，用线程级 RAII `PhysicalPixels`（`SetThreadDpiAwarenessContext(PER_MONITOR_AWARE_V2)`）包裹坐标/抓屏/钩子操作，退出自动还原。
   - 使用 WinRT WGC（`Windows.Graphics.Capture`）在 MTA 下抓窗时，须绕过 `windows-rs` 静态 `FactoryCache`（改用 `windows::core::factory` + raw vtable）并用 `LoadLibraryExW(..., LOAD_LIBRARY_SEARCH_SYSTEM32)` 永久钉住 `GraphicsCapture.dll` 防卸载崩溃。

7. **悬浮 HUD 防自拍与防跨进程伪造 Confirm**
   - 启动期绘制 3 像素反色校准图实抓自检 `WDA_EXCLUDEFROMCAPTURE`，驱动失效时自动回退“抓前隐藏 HUD”。
   - 本地 Confirm 卡片必须用 LL 钩子捕获的 `Physical` 点击与 `WM_LBUTTONDOWN`（`InSendMessageEx == ISMEX_NOSEND`）做时间戳 + 坐标一次性核销，免疫外部 MCP 或合成点击绕过。

---

## 2. 高信噪比测试与离线视觉回归规范

- **反测试作弊与反墙钟脆性**：
  - 严禁提交无条件 `it.skip` / `test.skip` / `.only`；
  - 严禁在普通单测中断言墙钟耗时（`expect(elapsedMs).toBeLessThan(...)`），性能契约独立放入 `*.performance.test.*` 使用操作计数或同机热控交替 A/B 基准；
  - 严禁把静态 DOM/类名断言冒充为视觉与布局验收。
- **可交接的离线视觉回归套件**：
  - 使用脱敏模拟数据离线渲染浅/深多主题浮窗或页面，产出含 `failure_stage` 与精确 `rerun` 命令的 `report.json`；
  - 验收报告严格区分**「离线夹具通过」**与**「真机/实窗验收通过」**，缺实机环境时诚实标注未覆盖矩阵，绝不混为一谈。
