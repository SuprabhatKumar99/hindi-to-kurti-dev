import { chromium, expect } from '@playwright/test';
import { unzipSync, strFromU8 } from 'fflate';
import { readFile } from 'node:fs/promises';
const b = await chromium.launch({ executablePath: process.env.CHROME });
try {
  const p = await b.newPage();
  p.setDefaultTimeout(9000);
  const url = 'http://127.0.0.1:4382/#/';
  await p.goto(url);
  const input = p.getByLabel('Source text');
  await input.fill('');
  await p.keyboard.type('bhagalpur sewa ');
  console.log(await input.inputValue());
  await expect(p.getByLabel('Unicode output')).toHaveValue(/भागलपुर सेवा/);
  await p.goto(url + 'studio');
  await p
    .getByLabel('Page font', { exact: true })
    .selectOption('Kruti Dev 010');
  const editor = p.getByLabel('Hindi document');
  await editor.click();
  await p.keyboard.type('bhagalpur sewa ');
  await expect(editor).toContainText('भागलपुर सेवा');
  await p.keyboard.press('Control+/');
  await p.keyboard.type('Office 123');
  const wait = p.waitForEvent('download');
  await p.getByRole('button', { name: 'Word', exact: true }).click();
  const data = unzipSync(await readFile(await (await wait).path()));
  const xml = strFromU8(data['word/document.xml']);
  for (const term of [
    'Kruti Dev 010',
    'Hkkxyiqj',
    'lsok',
    'Arial',
    'Office 123',
  ])
    expect(xml).toContain(term);
  console.log(
    'PASS Writer and workspace spellings, Kruti Dev and English Word runs',
  );
} finally {
  await b.close();
}
