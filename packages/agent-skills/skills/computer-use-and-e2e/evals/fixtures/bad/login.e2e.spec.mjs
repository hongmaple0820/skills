export async function run(page) {
  await page.goto('https://example.invalid');
  await page.mouse.click(420, 310);
  await page.waitForTimeout(1500);
}
