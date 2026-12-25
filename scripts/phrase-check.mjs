import { chromium, expect } from '@playwright/test';
const browser = await chromium.launch({ executablePath: process.env.CHROME });
try {
  for (const studio of [false, true]) {
    const p = await browser.newPage({ viewport: { width: 390, height: 840 } });
    p.on('pageerror', (e) => console.log(e.message));
    await p.goto('http://127.0.0.1:4382/#/' + (studio ? 'studio' : ''));
    await p
      .getByRole('status')
      .filter({ hasText: 'Offline assets ready' })
      .first()
      .waitFor();
    await p.context().setOffline(true);
    const ed = p.getByLabel(studio ? 'Hindi document' : 'Source text');
    const read = async () => (studio ? ed.innerText() : ed.inputValue());
    if (!studio) await ed.fill('');
    await ed.click();
    const example = 'upyukt bisay me kahana hai';
    const label = 'उपयुक्त विषय के संबंध में कहना है कि';
    const button = p.getByRole('button', { name: label, exact: true });
    await p.keyboard.type(example);
    console.log(studio ? 'Writer' : 'Workspace', await read());
    await expect(button).toBeVisible();
    await button.click();
    await expect.poll(async () => (await read()).trim()).toBe(label);
    console.log('PASS before Space');
    await ed.click();
    await p.keyboard.press('Control+a');
    await p.keyboard.press('Backspace');
    await ed.evaluate((el, text) => {
      const data = new DataTransfer();
      data.setData('text/plain', text);
      el.dispatchEvent(
        new ClipboardEvent('paste', {
          bubbles: true,
          cancelable: true,
          clipboardData: data,
        }),
      );
    }, example);
    console.log('Paste', await read());
    await expect(button).toBeVisible();
    await p
      .getByRole('button', {
        name: 'उपर्युक्त विषय के संबंध में कहना है कि',
        exact: true,
      })
      .click();
    await expect
      .poll(async () => (await read()).trim())
      .toBe('उपर्युक्त विषय के संबंध में कहना है कि');
    console.log('PASS alternate on paste');
    await ed.click();
    await p.keyboard.press('Control+a');
    await p.keyboard.press('Backspace');
    await p.keyboard.type('uparyukt bishay mein kehna hai ');
    await p.getByRole('button', { name: 'Dismiss office phrase' }).click();
    await expect
      .poll(async () => (await read()).trim())
      .toBe('उपर्युक्त विषय में कहना है');
    console.log('PASS dismiss after Space');
    await p.close();
  }
} finally {
  await browser.close();
}
