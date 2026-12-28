export async function clickOnly(page) {
  await page.goto('https://example.invalid');
  await page.click('#submit');
}
