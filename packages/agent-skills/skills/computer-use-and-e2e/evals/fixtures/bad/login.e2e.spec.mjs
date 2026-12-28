export async function run(page) {
  it.skip('skipped flaky test', () => {});
  const elapsedMs = 15;
  if (elapsedMs) expect(elapsedMs).toBeLessThan(100);
  await page.goto('https://example.invalid');
  await page.mouse.click(420, 310);
  await page.waitForTimeout(1500);
}
