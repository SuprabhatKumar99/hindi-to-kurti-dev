import { chromium, expect } from '@playwright/test';
const b = await chromium.launch({ executablePath: process.env.CHROME });
try {
  const p = await b.newPage();
  const url = 'http://127.0.0.1:4382/#/';
  await p.goto(url);
  await p
    .getByRole('status')
    .filter({ hasText: 'Offline assets ready' })
    .first()
    .waitFor();
  await p.context().setOffline(true);
  const input = p.getByLabel('Source text');
  await input.fill('');
  await p.keyboard.type('pustakal');
  await expect(
    p.getByRole('option', { name: 'पुस्तकालय', exact: true }),
  ).toBeVisible();
  await p.getByRole('button', { name: /Hindi phonetic.*toggle/ }).click();
  await input.fill('Appli');
  await expect(
    p.getByRole('option', { name: 'Application', exact: true }),
  ).toBeVisible();
  await input.press('Tab');
  await expect(input).toHaveValue('Application');
  await input.fill('Thank ');
  await expect(
    p.getByRole('option', { name: 'you', exact: true }),
  ).toBeVisible();
  await p.goto(url + 'studio');
  await p.locator('.languageMode').getByText('English').click();
  const ed = p.getByLabel('Hindi document');
  await ed.click();
  await p.keyboard.type('appli');
  await expect(p.locator('.writerHints')).toContainText('application');
  await ed.press('Tab');
  await expect(ed).toContainText('application');
  await expect(p.locator('.writerHints')).toContainText('for');
  console.log('PASS offline Hindi, English, Tab and next-word suggestions');
} finally {
  await b.close();
}
