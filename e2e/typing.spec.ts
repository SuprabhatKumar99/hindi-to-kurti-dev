import { test, expect } from '@playwright/test';
test('worker, ghost, phrases and legacy acceptance', async ({ page }) => {
  await page.goto('/#/');
  const input = page.getByLabel('Source text');
  await page
    .getByRole('button', { name: 'Unicode Hindi', exact: true })
    .click();
  await input.fill('विश्वविद्या');
  await expect(page.locator('[data-ghost]')).toBeVisible();
  await expect(input).toHaveValue('विश्वविद्या');
  await input.press('Tab');
  await expect(input).toHaveValue(/^विश्वविद्या.+/);
  await page.getByText('Intelligent typing settings').click();
  await page.getByLabel('Hindi phrase').fill('सादर धन्यवाद मित्र');
  await page.getByRole('button', { name: 'Add phrase' }).click();
  await input.fill('सादर ');
  await page
    .getByRole('option', { name: 'धन्यवाद मित्र', exact: true })
    .click();
  await expect(input).toHaveValue('सादर धन्यवाद मित्र ');
  await page
    .getByRole('button', { name: 'Kruti Dev 010', exact: true })
    .click();
  await input.fill('Hkkj');
  await page.getByRole('option', { name: 'भारत', exact: true }).click();
  await expect(input).toHaveValue('Hkkjr');
});
