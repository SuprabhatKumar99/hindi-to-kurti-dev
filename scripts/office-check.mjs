import { chromium, expect } from '@playwright/test';
const b = await chromium.launch({ executablePath: process.env.CHROME });
try {
  const p = await b.newPage();
  p.on('pageerror', (e) => console.log(e.message));
  p.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 120));
  });
  await p.goto(process.env.URL || 'http://localhost:4391/#/studio?panel=ocr');
  await p
    .getByRole('status')
    .filter({ hasText: 'Offline assets ready' })
    .first()
    .waitFor();
  await p.context().setOffline(true);
  const text = p.getByLabel('Recognized text');
  const upload = p.getByLabel('Image for OCR');
  await upload.setInputFiles(process.argv[2]);
  await p.getByText('Read PDF', { exact: true }).click();
  await expect(p.locator('.officeImport button').first()).toBeEnabled({
    timeout: 100000,
  });
  console.log(
    await p.locator('.officeImport [role=status]').innerText(),
    (await text.inputValue()).length,
  );
  await expect(text).toHaveValue(/[अ-ह]/);
  const scanDownload = p.waitForEvent('download', { timeout: 10000 });
  await p.getByText('Download Word', { exact: true }).click();
  const scanned = await scanDownload;
  expect(await scanned.failure()).toBeNull();
  console.log('Scanned Word export passed');
  await text.fill('भारत BR01 2026\nकार्यालय आदेश');
  const dl = p.waitForEvent('download');
  await p.getByText('Download Word', { exact: true }).click();
  const file = await dl;
  await upload.setInputFiles(
    await file.path().then(async (path) => ({
      name: 'test.docx',
      mimeType:
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      buffer: await (await import('node:fs/promises')).readFile(path),
    })),
  );
  await p.getByText('Read Word', { exact: true }).click();
  await expect(text).toHaveValue('भारत BR01 2026\nकार्यालय आदेश');
  console.log('Offline PDF, mixed Kruti Dev Word roundtrip passed');
} finally {
  await b.close();
}
