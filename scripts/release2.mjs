import { chromium, expect } from '@playwright/test';
import { unzipSync, strFromU8 } from 'fflate';
import { readFile } from 'node:fs/promises';
const b = await chromium.launch({ executablePath: process.env.CHROME });
try {
  const p = await b.newPage();
  p.setDefaultTimeout(10000);
  p.on('pageerror', (e) => console.log(e.message));
  await p.goto('http://127.0.0.1:4399/#/studio');
  await p
    .getByRole('status')
    .filter({ hasText: 'Offline assets ready' })
    .first()
    .waitFor();
  await p.context().setOffline(true);
  const button = (name) => p.getByRole('button', { name, exact: true });
  const ed = p.getByLabel('Hindi document');
  await ed.click();
  await p.keyboard.type('kala kendra ');
  await expect(ed).toContainText('कला केंद्र');
  await p.locator('.writer .coach > summary').click();
  await p
    .locator('.writer')
    .getByLabel('Writing category')
    .selectOption('Transport');
  await ed.press('Control+a');
  await p.keyboard.type('jila ');
  await expect(p.locator('.writerHints')).toContainText('परिवहन');
  console.log('Context and transport passed');
  await p.locator('.languageMode').getByText('English').click();
  await ed.fill('Dear {{name}}');
  await p.locator('.officeSuite summary').click();
  await p.getByLabel('Page header').fill('Local office');
  await p.getByLabel('Page numbers').check();
  await p.getByLabel('Comment', { exact: true }).fill('Verify recipient');
  await button('Add comment').click();
  await expect(p.locator('.officeSuite')).toContainText('Verify recipient');
  await button('Track from here').click();
  await ed.fill('Hello {{name}}');
  await expect(p.locator('.compareDoc ins').first()).toBeVisible();
  await p
    .getByLabel('Recipient spreadsheet')
    .setInputFiles({
      name: 'contacts.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from('name\nMira\nAmal'),
    });
  const download = p.waitForEvent('download');
  await button('Download merged Word files').click();
  const files = unzipSync(await readFile(await (await download).path()));
  expect(Object.keys(files)).toHaveLength(2);
  const doc = unzipSync(files['letter-1.docx']);
  expect(strFromU8(doc['word/document.xml'])).toContain('Hello Mira');
  expect(strFromU8(doc['word/header1.xml'])).toContain('Local office');
  console.log('Comments, track changes, mail merge and Word header passed');
  await ed.fill('भारत कार्यालय '.repeat(360));
  await button('A4 preview').click();
  await expect(p.locator('.proofPage').nth(1)).toBeVisible();
  console.log('Sheets', await p.locator('.proofPage').count());
  await p.pdf({ path: '/tmp/proof2.pdf', preferCSSPageSize: true });
  await button('Back to editing').click();
  await button('Focus').click();
  await p.keyboard.press('Escape');
  await expect(button('Focus')).toBeVisible();
  console.log('PASS');
} finally {
  await b.close();
}
