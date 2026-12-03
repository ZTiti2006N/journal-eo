import { expect, test } from '@playwright/test';

test('visits the login page from the app root', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Se connecter' })).toBeVisible();
  await expect(page.getByRole('textbox').first()).toBeVisible();
});
