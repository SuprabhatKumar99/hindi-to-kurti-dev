import { chromium, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
const browser = await chromium.launch({ executablePath: process.env.CHROME });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(6500);
  page.on('pageerror', (e) => console.log(e.message));
  await page.goto('http://127.0.0.1:4382/#/');
  const input = page.getByLabel('Source text');
  await input.fill('namaste');
  await input.press('Space');
  await expect(input).toHaveValue('नमस्ते ');
  console.log('Phonetic passed');
  await page
    .getByRole('button', { name: 'Unicode Hindi', exact: true })
    .click();
  await input.fill('विश्वविद्या');
  await expect(page.locator('[data-ghost]')).toBeVisible();
  await expect(input).toHaveValue('विश्वविद्या');
  await input.press('Tab');
  await expect(input).toHaveValue(/^विश्वविद्या.+/);
  console.log('Worker, ghost and Tab passed');
  await page.getByText('Intelligent typing settings').click();
  await page.getByLabel('Hindi phrase').fill('सादर धन्यवाद मित्र');
  await page.getByRole('button', { name: 'Add phrase' }).click();
  await input.fill('सादर ');
  await page
    .getByRole('option', { name: 'धन्यवाद मित्र', exact: true })
    .click();
  await expect(input).toHaveValue('सादर धन्यवाद मित्र ');
  console.log('Phrase passed');
  const [prefs] = await Promise.all([
    page.waitForEvent('download'),
    page.getByText('Export preferences').click(),
  ]);
  const saved = await readFile(await prefs.path());
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await page
    .getByLabel('Import and replace preferences')
    .setInputFiles({
      name: 'profile.json',
      mimeType: 'application/json',
      buffer: saved,
    });
  await page.getByText('Preferences restored').waitFor();
  console.log('Preference roundtrip passed');
  await page
    .getByRole('button', { name: 'Kruti Dev 010', exact: true })
    .click();
  await input.fill('Hkkj');
  await page.getByRole('option', { name: 'भारत', exact: true }).click();
  await expect(input).toHaveValue('Hkkjr');
  console.log('Kruti passed');
  await page.goto('http://127.0.0.1:4382/#/documents');
  await page
    .getByText('Ready', { exact: true })
    .first()
    .waitFor({ timeout: 1500 })
    .catch(() => {});
  const [dl] = await Promise.all([
    page.waitForEvent('download'),
    page.getByText('Backup all saved documents').click(),
  ]);
  const buffer = await readFile(await dl.path());
  expect(JSON.parse(buffer).typing.custom).toContain('सादर धन्यवाद मित्र');
  await page.evaluate(() => localStorage.removeItem('ht-phrases'));
  await page
    .getByLabel('Import file')
    .setInputFiles({
      name: 'backup.json',
      mimeType: 'application/json',
      buffer,
    });
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('ht-phrases')))
    .toContain('सादर धन्यवाद मित्र');
  console.log('Backup roundtrip passed');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.reload();
  await page.context().setOffline(true);
  await page.goto('http://127.0.0.1:4382/#/');
  await page.reload();
  await page
    .getByRole('button', { name: 'Unicode Hindi', exact: true })
    .click();
  await input.fill('विश्वविद्या');
  await expect(page.locator('[data-ghost]')).toBeVisible();
  console.log('Offline completion passed');
} finally {
  await browser.close();
}
