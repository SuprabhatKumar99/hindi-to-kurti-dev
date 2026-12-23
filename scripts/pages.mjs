import { chromium, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname } from 'node:path';
import { once } from 'node:events';
const server = createServer(async (req, res) => {
  const file = req.url.split('?')[0];
  if (!file.startsWith('/HindiType/') || file.includes('..'))
    return res.writeHead(404).end();
  const path = 'dist/' + (file.slice(11) || 'index.html');
  try {
    const data = await readFile(path);
    res
      .writeHead(200, {
        'Content-Type':
          {
            '.js': 'application/javascript',
            '.mjs': 'application/javascript',
            '.html': 'text/html',
            '.css': 'text/css',
            '.webmanifest': 'application/manifest+json',
            '.png': 'image/png',
            '.json': 'application/json',
            '.ttf': 'font/ttf',
          }[extname(path)] ?? 'application/octet-stream',
      })
      .end(data);
  } catch {
    res.writeHead(404).end();
  }
});
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const url = 'http://127.0.0.1:' + server.address().port + '/HindiType/';
let b;
try {
  b = await chromium.launch({ executablePath: process.env.CHROME });
  const p = await b.newPage({ viewport: { width: 1366, height: 840 } });
  p.setDefaultTimeout(10000);
  const errors = [];
  p.on('requestfailed', (r) => console.log('FAILED', r.url().slice(0, 140)));
  p.on('pageerror', (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  p.on('dialog', (d) => d.accept());
  p.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 150));
  });
  const button = (name) => p.getByRole('button', { name, exact: true });
  await p.goto(url);
  await p
    .getByRole('status')
    .filter({ hasText: /Offline assets ready/ })
    .waitFor({ timeout: 25000 });
  await p.context().setOffline(true);
  await p.reload();
  await expect(p.getByRole('heading', { level: 1 })).toContainText(
    'Write in Hindi',
  );
  await p.locator('#demo').fill('namaste');
  await expect(p.locator('output')).toHaveText('नमस्ते');
  await p.locator('.lpLang').click();
  await expect(p.locator('h1')).toContainText('हिंदी');
  await p.locator('.lpLang').click();
  for (const width of [320, 390, 768, 1366]) {
    await p.setViewportSize({ width, height: 840 });
    expect(
      await p.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
  await p.getByRole('link', { name: 'Quick typing', exact: true }).click();
  console.log('Offline landing, demo, language and responsive checks passed');

  const input = p.getByLabel('Source text');
  await input.fill('अधूरा पत्र');
  await p.getByLabel('Document title').fill('Office');
  await p.reload();
  await expect(input).toHaveValue('अधूरा पत्र');
  await expect(p.getByLabel('Document title')).toHaveValue('Office');
  await button('Save as document').click();
  await p
    .getByText('Saved in My Documents', { exact: false })
    .first()
    .waitFor();
  console.log(
    'Subpath /HindiType/, offline reload, workspace recovery and save passed',
  );
  await p.goto(url + '#/studio');
  const ed = p.getByLabel('Hindi document');
  await p.getByLabel('Writer title').fill('Letter');
  await ed.click();
  await p.keyboard.type('mera bharat');
  await p.keyboard.press('Home');
  await button('Save').click();
  await expect(ed).toHaveText('मेरा भारत');
  await p.locator('.saveStatus').filter({ hasText: 'Revision 1' }).waitFor();
  await ed.press('End');
  await p.keyboard.type(' mahan hai');
  await ed.press('Control+s');
  await p.locator('.saveStatus').filter({ hasText: 'Revision 2' }).waitFor();
  await expect(ed).toContainText('महान है');
  console.log('Final word, save and Ctrl+S update passed');
  await p.locator('summary').filter({ hasText: 'Page layout' }).click();
  await button('Insert table').click();
  await expect(ed.locator('table')).toBeVisible();
  await p
    .locator('.layoutMenu input[type=file]')
    .setInputFiles('public/icon-192.png');
  await expect(ed.locator('img')).toBeVisible();
  for (const name of ['Word', 'PDF']) {
    const [dl] = await Promise.all([
      p.waitForEvent('download', { timeout: 15000 }),
      button(name).click(),
    ]);
    const bytes = await readFile(await dl.path());
    expect(bytes.toString('ascii', 0, 2)).toBe(name === 'Word' ? 'PK' : '%P');
    console.log(name, bytes.length);
    if (process.env.PDFCHECK && name === 'PDF')
      await dl.saveAs('/tmp/check.pdf');
  }
  await button('Save').click();
  await p.locator('.saveStatus').filter({ hasText: 'Revision 3' }).waitFor();
  await p.goto(url + '#/documents');
  await button('Letter').click();
  await expect(p.getByLabel('Canonical document text')).toHaveAttribute(
    'readonly',
    '',
  );
  const [dl] = await Promise.all([
    p.waitForEvent('download'),
    button('Backup all saved documents').click(),
  ]);
  const buffer = await readFile(await dl.path());
  const data = JSON.parse(buffer);
  expect(data.documents).toHaveLength(2);
  expect(
    data.drafts.filter((d) => d.title.startsWith('Workspace')),
  ).toHaveLength(1);
  expect(data.documents.some((d) => d.title === 'Office')).toBeTruthy();
  expect(data.drafts.some((d) => d.rich)).toBeTruthy();
  expect(data.versions[0].items.length).toBe(2);
  await p.getByLabel('Import file').setInputFiles({
    name: 'backup.json',
    mimeType: 'application/json',
    buffer,
  });
  await p.getByText('Imported as copies').waitFor();
  console.log('Rich document safety, versions and backup roundtrip passed');
  await p.goto(url + '#/home');
  await p.getByLabel('Search all documents').fill('महान');
  await p.locator('.homePanel a').filter({ hasText: 'Letter' }).first().click();
  await expect(ed.locator('table')).toBeVisible();
  await expect(ed.locator('img')).toBeVisible();
  for (const width of [320, 390, 768, 1280]) {
    await p.setViewportSize({ width, height: 840 });
    await p.reload();
    await ed.waitFor();
    const total = await p.evaluate(() => document.documentElement.scrollWidth);
    console.log('Viewport', width, total);
    expect(total).toBeLessThanOrEqual(width);
  }
  expect(errors).toEqual([]);
  console.log('PASS');
} finally {
  await b?.close();
  server.close();
}
