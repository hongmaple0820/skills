fn unsafe_win_cua() {
  let _ = CoCreateInstance(&CUIAutomation, None, CLSCTX_INPROC_SERVER);
  let _ = AttachThreadInput(cur, target, true);
  let _ = SetWindowsHookExW(WH_KEYBOARD_LL, Some(proc), None, 0);
}
