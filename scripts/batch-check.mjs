import { chromium, expect } from '@playwright/test';
import { unzipSync } from 'fflate';
import { readFile } from 'node:fs/promises';
const b = await chromium.launch({ executablePath: process.env.CHROME });
try {
  const p = await b.newPage();
  p.on('pageerror', (e) => console.log(e.message));
  await p.goto('http://127.0.0.1:4401/#/studio?panel=ocr');
  await p
    .getByRole('status')
    .filter({ hasText: 'Offline assets ready' })
    .first()
    .waitFor();
  await p.context().setOffline(true);
  const arr = [];
  for (let i = 0; i < 2; i++) {
    const q = await b.newPage();
    await q.setContent(
      '<h1>Office report ' +
        i +
        '</h1><p>Report for the transport department. This is a sample document.</p>',
    );
    arr.push({
      name: 'sample' + i + '.pdf',
      mimeType: 'application/pdf',
      buffer: await q.pdf(),
    });
    await q.close();
  }
  await p.getByLabel('Image for OCR').setInputFiles(arr);
  const dl = p.waitForEvent('download', { timeout: 25000 });
  await p.getByText('Read PDFs and download ZIP').click();
  expect(
    Object.keys(unzipSync(await readFile(await (await dl).path()))),
  ).toHaveLength(2);
  console.log('Batch PDF ZIP passed');
  await p.getByLabel('Image for OCR').setInputFiles({
    name: 'scan.png',
    mimeType: 'image/png',
    buffer: Buffer.from(
      await p.evaluate(async () => {
        await document.fonts.load('70px Mukta');
        const c = document.createElement('canvas');
        c.width = 900;
        c.height = 180;
        const ctx = c.getContext('2d');
        ctx.fillStyle = 'white';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.fillStyle = 'black';
        ctx.font = '70px Mukta';
        ctx.fillText('मेरा भारत महान है', 60, 120);
        return c.toDataURL().split(',')[1];
      }),
      'base64',
    ),
  });
  await p.getByLabel(/Enhance scan/).check();
  await p.getByText('Read image', { exact: true }).click();
  await expect(p.getByLabel('Recognized text')).toHaveValue(/भारत/, {
    timeout: 45000,
  });
  await p.getByText('Compare scan and text').click();
  await expect(p.locator('.compareScan button[title]').first()).toBeVisible();
  console.log('Enhanced image OCR and confidence passed');
} finally {
  await b.close();
}
