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
import { unzipSync, strFromU8 } from 'fflate';
const browser = await chromium.launch({ executablePath: process.env.CHROME });
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 860 } });
  p.on('pageerror', (e) => console.log(e.message));
  await p.goto(url + '#/');
  await p
    .getByRole('status')
    .filter({ hasText: 'Offline assets ready' })
    .first()
    .waitFor();
  await p.context().setOffline(true);
  await p.reload();
  const select = p.getByRole('combobox', { name: 'Preview font' });
  await expect(select).toHaveValue('Kruti Dev 010');
  for (const name of ['Kruti Dev 010', 'Kruti Dev 011']) {
    await select.selectOption(name);
    await expect(p.locator('.preview span').first()).toHaveCSS(
      'font-family',
      JSON.stringify(name),
    );
    expect(
      await p.evaluate(
        async (name) =>
          (await document.fonts.load('24px "' + name + '"')).map(
            (f) => f.status,
          ),
        name,
      ),
    ).toEqual(['loaded']);
    console.log('PASS offline font', name);
  }
  await p.goto(url + '#/keyboard');
  await select.selectOption('Kruti Dev 011');
  await p.locator('.krutiImport input:visible').setInputFiles({
    name: 'KRDEV012.ttf',
    mimeType: 'font/ttf',
    buffer: await readFile('public/fonts/krdev010.ttf'),
  });
  await expect(select).toHaveValue('Kruti Dev 012');
  console.log('PASS custom import control with renamed test font');
  await p.goto(url + '#/studio');
  const pagefont = p.getByLabel('Page font', { exact: true });
  if (!(await pagefont.isVisible()))
    await p.getByRole('button', { name: 'Format', exact: true }).click();
  await pagefont.selectOption('Kruti Dev 011');
  const ed = p.getByLabel('Hindi document');
  await ed.click();
  await p.keyboard.type('bhagalpur sewa ');
  await p.keyboard.press('Control+/');
  await p.keyboard.type('Office 123');
  for (const name of ['Kruti Dev 011', 'Kruti Dev 010', 'Kruti Dev 012']) {
    await pagefont.selectOption(name);
    const span = p.getByLabel('Kruti Dev preview').locator('span').first();
    await expect(span).toHaveCSS('font-family', '"' + name + '"');
    const wait = p.waitForEvent('download');
    await p.getByRole('button', { name: 'Word', exact: true }).click();
    const xml = strFromU8(
      unzipSync(await readFile(await (await wait).path()))['word/document.xml'],
    );
    for (const term of [name, 'Hkkxyiqj', 'lsok', 'Arial', 'Office 123'])
      expect(xml).toContain(term);
    console.log('PASS preview + mixed DOCX', name);
  }
} finally {
  await browser.close();
  server.close();
}
