const { test, expect } = require('@playwright/test');
const path = require('path');


//login test
test('Login works', async ({ page }) => {

  await page.goto('http://localhost:4200/#/auth/signin');

  await page.fill('input[type="email"]', 'office@icgroupcorp.com');
  await page.fill('input[type="password"]', 'ICGroup!1');
  await page.click('button:has-text("Sign In")');
  await expect(page).toHaveURL('http://localhost:4200/#/ic-group/clients/list', { timeout: 30000 });

  await page.getByText('Stacey Newton',{exact:true}).hover();
  await page.waitForTimeout(5000);

  await page.getByText('Sign Out',{exact:true}).click();
  await expect(page).toHaveURL('http://localhost:4200/#/auth/signin', { timeout: 30000 });
});
