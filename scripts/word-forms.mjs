import { chromium, expect } from '@playwright/test';
const browser = await chromium.launch({ executablePath: process.env.CHROME });
try {
  const p = await browser.newPage();
  const url = 'http://127.0.0.1:4382/#/';
  await p.goto(url);
  await p
    .getByRole('status')
    .filter({ hasText: 'Offline assets ready' })
    .first()
    .waitFor();
  await p.context().setOffline(true);
  for (const studio of [false, true]) {
    if (studio) await p.goto(url + 'studio');
    const ed = p.getByLabel(studio ? 'Hindi document' : 'Source text');
    if (!studio) await ed.fill('');
    else await ed.click();
    const row = p.locator(
      studio ? '.writerHints' : '[aria-label="Hindi candidates"]',
    );
    await p.keyboard.type('sewa me shriman parwal wala kala');
    await expect(row.locator('button').first()).toHaveText('काला');
    await expect(row).toContainText('कला');
    await p.keyboard.type(' kaalaa kal lalit kala ');
    const expected = 'सेवा में श्रीमान परवल वाला काला काला कल ललित कला';
    if (studio) await expect(ed).toHaveText(expected);
    else await expect(ed).toHaveValue(expected + ' ');
    console.log(studio ? 'Writer' : 'Workspace', expected);
  }
} finally {
  await browser.close();
}
