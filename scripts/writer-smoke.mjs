import { chromium, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
const browser = await chromium.launch({ executablePath: process.env.CHROME });
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 840 } });
  p.setDefaultTimeout(6000);
  p.on('pageerror', (e) => console.log('Error', e.message));
  p.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 200));
  });
  p.on('dialog', (d) => d.accept());
  await p.goto('http://127.0.0.1:4382/#/');
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await p.reload();
  await p.context().setOffline(true);
  const input = p.getByLabel('Source text');
  for (const [mode, s] of [
    ['English to Hindi', 'आप कैसे '],
    ['Unicode Hindi', 'रिजवाना '],
    ['Kruti Dev 010', 'Hkkjr '],
  ]) {
    await p.getByRole('button', { name: mode, exact: true }).click();
    await input.fill(s);
    await expect(p.getByRole('listbox')).toContainText('अगला शब्द');
    await p.waitForTimeout(600);
    await expect(
      p.getByRole('listbox').getByRole('option').first(),
    ).toBeVisible();
    console.log(
      mode,
      await p.getByRole('listbox').getByRole('option').allTextContents(),
    );
  }
  await p.getByRole('button', { name: 'Unicode Hindi', exact: true }).click();
  await input.fill('विश्वविद्या');
  await p.getByRole('listbox').getByRole('option').first().click();
  await expect(p.getByRole('listbox')).toContainText('अगला शब्द');
  const accepted = await input.inputValue();
  await input.press('Tab');
  expect((await input.inputValue()).startsWith(accepted + ' ')).toBe(true);
  console.log(
    'Next word directly after choosing an autocomplete suggestion passed',
  );
  await p.goto('http://127.0.0.1:4382/#/studio');
  await p.reload();
  const ed = p.getByLabel('Hindi document');
  await ed.click();
  await p.keyboard.insertText('आप कैसे ');
  await expect(p.locator('.writer .choices button').first()).toHaveText('हैं');
  await p.keyboard.press('Tab');
  await expect(ed).toContainText('आप कैसे हैं');
  await p.getByLabel('Auto-correct on Space').check();
  await p.keyboard.insertText('परिक्षा');
  await p.keyboard.press('Space');
  await expect(ed).toContainText('परीक्षा');
  await p.keyboard.type('/sv');
  await p.keyboard.press('Space');
  await expect(ed).toContainText('सविनय निवेदन');
  console.log('Writer prediction, Tab, matra and expansion passed');
  await p.getByLabel('Office template').selectOption('अवकाश आवेदन');
  await expect(ed).toContainText('अवकाश');
  await ed.press('Control+a');
  await p.getByRole('button', { name: 'Bold', exact: true }).click();
  await expect(ed.locator('strong').first()).toBeVisible();
  await p.getByText('Save copy', { exact: true }).click();
  await p.locator('.saveStatus').filter({hasText:'Copy saved in My Documents'}).waitFor();
  await p.getByText('New page', { exact: true }).click();
  await p
    .getByLabel('Open saved document')
    .selectOption({ label: 'अवकाश आवेदन' });
  await expect(ed.locator('strong').first()).toBeVisible();
  const [d] = await Promise.all([
    p.waitForEvent('download'),
    p.getByRole('button', { name: 'Word', exact: true }).click(),
  ]);
  expect((await readFile(await d.path())).toString('ascii', 0, 2)).toBe('PK');
  await p.reload();
  await expect(ed.locator('strong').first()).toBeVisible();
  const pdf = await p.pdf({ preferCSSPageSize: true });
  expect(pdf.length).toBeGreaterThan(4000);
  console.log(
    'Template, rich formatting, save, reopen, DOCX, print PDF passed',
    pdf.length,
  );
  await p.getByText('Image to Hindi · OCR').click();
  const data = await p.evaluate(async () => {
    await document.fonts.load('72px Mukta');
    const c = document.createElement('canvas');
    c.width = 1050;
    c.height = 190;
    const x = c.getContext('2d');
    x.fillStyle = 'white';
    x.fillRect(0, 0, 1050, 190);
    x.font = '72px Mukta';
    x.fillStyle = 'black';
    x.fillText('मेरा भारत महान है', 60, 120);
    return c.toDataURL().split(',')[1];
  });
  await p
    .getByLabel('Image for OCR')
    .setInputFiles({
      name: 'printed.png',
      mimeType: 'image/png',
      buffer: Buffer.from(data, 'base64'),
    });
  await p.getByText('Read image', { exact: true }).click();
  await expect(p.getByLabel('Recognized text')).toHaveValue(/भारत/, {
    timeout: 20000,
  });
  console.log(
    'Offline OCR',
    await p.getByLabel('Recognized text').inputValue(),
  );
  await p.getByText('Insert recognized text').click();
  await expect(ed).toContainText('भारत');
  await p.setViewportSize({ width: 390, height: 844 });
  console.log(
    'Mobile width',
    await p.evaluate(() => document.documentElement.scrollWidth),
  );
} finally {
  await browser.close();
}
