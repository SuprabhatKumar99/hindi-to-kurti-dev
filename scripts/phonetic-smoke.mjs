import { chromium, expect } from '@playwright/test';
const b = await chromium.launch({ executablePath: process.env.CHROME });
try {
  const p = await b.newPage();
  p.on('pageerror', (e) => console.log('Error', e.message));
  p.setDefaultTimeout(4500);
  await p.goto('http://127.0.0.1:4382/#/studio');
  const ed = p.getByLabel('Hindi document');
  await ed.click();
  await p.keyboard.type('hum hai kon');
  await expect(p.locator('.writerHints button').first()).toHaveText('कौन');
  await p.keyboard.press('Space');
  console.log(await ed.innerText());
  await expect(ed).toHaveText('हम हैं कौन');
  await p.keyboard.type('namaste ');
  await expect(ed).toContainText('नमस्ते');
  await p.locator('.languageMode').getByText('English').click();
  await p.keyboard.type('Hello team ');
  await expect(ed).toContainText('Hello team');
  await p.locator('.languageMode').getByText('Hindi').click();
  await p.keyboard.type('bharat ');
  await expect(ed).toContainText('भारत');
  await ed.press('Control+a');
  await p.keyboard.type('hum hai kon?');
  await expect(ed).toHaveText('हम हैं कौन?');
  await ed.press('Control+a');
  await ed.evaluate((el) => {
    const d = new DataTransfer();
    d.setData('text/plain', 'hum hai kon? [[Hello team]]');
    el.dispatchEvent(
      new ClipboardEvent('paste', {
        clipboardData: d,
        bubbles: true,
        cancelable: true,
      }),
    );
  });
  await expect(ed).toHaveText('हम हैं कौन? Hello team');
  console.log('Phonetic paste passed');
  for (const width of [1440, 1150, 1024, 768, 390, 320]) {
    await p.setViewportSize({ width, height: 840 });
    await p.reload();
    await ed.waitFor();
    const total = await p.evaluate(() => document.documentElement.scrollWidth);
    console.log('Viewport', width, 'scroll width', total);
    if (process.env.SHOTS)
      await p.screenshot({ path: '/tmp/shot' + width + '.png' });
    expect(total).toBeLessThanOrEqual(width);
    if (width < 701) {
      await p.getByRole('button', { name: 'Format', exact: true }).click();
      await p.getByRole('button', { name: 'Tools', exact: true }).click();
      expect(
        await p.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }
  }
} finally {
  await b.close();
}
