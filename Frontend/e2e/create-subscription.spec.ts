import { test, expect } from '@playwright/test';


test('create subscription', async ({ page }) => {
    await page.goto('http://localhost:4200/#/auth/signin');
    await page.fill('input[type="email"]', 'office@icgroupcorp.com');
    await page.fill('input[type="password"]', 'ICGroup!1');
    await page.click('button:has-text("Sign In")');
    await expect(page).toHaveURL('http://localhost:4200/#/ic-group/clients/list', { timeout: 30000 });
    
    await page.goto('http://localhost:4200/#/ic-group/subscriptions/list');
    
    await page.waitForLoadState('networkidle');
    
    await page.getByText('Add Subscription', { exact: true }).click();
    
    await expect(page).toHaveURL(/.*\/subscriptions\/add/, { timeout: 10000 });

    await page.waitForSelector('nz-select[formcontrolname="accountId"]', { timeout: 10000 });
    const accountSelect = page.locator('nz-select[formcontrolname="accountId"]');
    await accountSelect.click();
    await page.waitForTimeout(1000);
  
    try {
        await page.waitForSelector('.ant-select-dropdown:not([hidden]), .cdk-overlay-pane .ant-select-dropdown', { timeout: 5000 });
        const lastAccountOption = page.locator('.ant-select-item-option, nz-option').last();
        await lastAccountOption.waitFor({ state: 'visible', timeout: 3000 });
        await lastAccountOption.click();
    } catch (e) {
        const options = page.locator('nz-option, .ant-select-item-option');
        const count = await options.count();
        if (count > 0) {
            await options.last().click();
        } else {
            throw new Error('No account options found');
        }
    }
    
    await page.waitForTimeout(1500);
    
    const planSelect = page.locator('nz-select[formcontrolname="planId"]');
    await planSelect.click();
    await page.waitForTimeout(1000);
    try {
        await page.waitForSelector('.ant-select-dropdown:not([hidden]), .cdk-overlay-pane .ant-select-dropdown', { timeout: 5000 });
        const firstPlanOption = page.locator('.ant-select-item-option, nz-option').first();
        await firstPlanOption.waitFor({ state: 'visible', timeout: 3000 });
        await firstPlanOption.click();
    } catch (e) {
        const options = page.locator('nz-option, .ant-select-item-option');
        const count = await options.count();
        if (count > 0) {
            await options.last().click();
        } else {
            throw new Error('No plan options found');
        }
    }
    await page.fill('input[formcontrolname="noOfSchool"]', '0');
    
    await page.fill('input[formcontrolname="amountPaid"]', '1000');
    
    const paymentMethodSelect = page.locator('nz-select[formcontrolname="paymentMethodId"]');
    await paymentMethodSelect.click();
    await page.waitForTimeout(1000);
    
    try {
        await page.waitForSelector('.ant-select-dropdown:not([hidden]), .cdk-overlay-pane .ant-select-dropdown', { timeout: 5000 });
        const firstPaymentOption = page.locator('.ant-select-item-option, nz-option').first();
        await firstPaymentOption.waitFor({ state: 'visible', timeout: 3000 });
        await firstPaymentOption.click();
    } catch (e) {
        const options = page.locator('nz-option, .ant-select-item-option, [role="option"]');
        const count = await options.count();
        if (count > 0) {
            await options.first().click();
        } else {
            await page.waitForTimeout(1000);
            const retryOptions = page.locator('nz-option, .ant-select-item-option');
            const retryCount = await retryOptions.count();
            if (retryCount > 0) {
                await retryOptions.first().click();
            } else {
                throw new Error('No payment method options found');
            }
        }
    }
    
    const submitButton = page.getByRole('button', { name: 'Create Subscription' });
    await expect(submitButton).toBeVisible();
    
    await page.waitForTimeout(1000);
    
    const isDisabled = await submitButton.isDisabled();
    if (isDisabled) {
        await page.waitForTimeout(2000);
    }
    
    await submitButton.click();
    
    await expect(page).toHaveURL(/.*\/subscriptions\/list$/, { timeout: 30000 });
});

//invoice creation test

test('create invoice', async ({ page }) => {
    await page.goto('http://localhost:4200/#/auth/signin');
    await page.fill('input[type="email"]', 'office@icgroupcorp.com');
    await page.fill('input[type="password"]', 'ICGroup!1');
    await page.click('button:has-text("Sign In")');
    await expect(page).toHaveURL('http://localhost:4200/#/ic-group/clients/list', { timeout: 30000 });
    
    await page.goto('http://localhost:4200/#/ic-group/subscriptions/invoice/list');
    await page.waitForLoadState('networkidle');
    
    await page.getByText('Add Invoice', { exact: true }).click();
    await expect(page).toHaveURL(/.*\/invoice\/add/, { timeout: 10000 });
    
    await page.waitForSelector('nz-select[formcontrolname="accountId"]', { timeout: 10000 });
    
    const accountSelect = page.locator('nz-select[formcontrolname="accountId"]');
    await accountSelect.click();
    await page.waitForTimeout(1000);
    
    try {
        await page.waitForSelector('.ant-select-dropdown:not([hidden]), .cdk-overlay-pane .ant-select-dropdown', { timeout: 5000 });
        const lastAccountOption = page.locator('.ant-select-item-option, nz-option').last();
        await lastAccountOption.waitFor({ state: 'visible', timeout: 3000 });
        await lastAccountOption.click();
    } catch (e) {
        const options = page.locator('nz-option, .ant-select-item-option');
        const count = await options.count();
        if (count > 0) {
            await options.last().click();
        } else {
            throw new Error('No account options found');
        }
    }
    
    await page.waitForTimeout(1000);
    
    await page.fill('input[formcontrolname="amount"]', '1000');
    
    const submitButton = page.getByRole('button', { name: 'Create Invoice' });
    await expect(submitButton).toBeVisible();
    
    await page.waitForTimeout(1000);
    
    const isDisabled = await submitButton.isDisabled();
    if (isDisabled) {
        await page.waitForTimeout(2000);
    }
    
    await submitButton.click();
    
    await expect(page).toHaveURL(/.*\/subscriptions\/invoice\/list$/, { timeout: 30000 });
});

//payment creation test

test('create payment', async ({ page }) => {    
    await page.goto('http://localhost:4200/#/auth/signin');
    await page.fill('input[type="email"]', 'office@icgroupcorp.com');
    await page.fill('input[type="password"]', 'ICGroup!1');
    await page.click('button:has-text("Sign In")');
    await expect(page).toHaveURL('http://localhost:4200/#/ic-group/clients/list', { timeout: 30000 });
    
    await page.goto('http://localhost:4200/#/ic-group/subscriptions/list?tab=payment');
    await page.waitForLoadState('networkidle');
    
    await page.getByText('Create Payment', { exact: true }).click();
    await expect(page).toHaveURL(/.*\/payment\/add/, { timeout: 10000 });
    
    await page.waitForSelector('nz-select[formcontrolname="accountId"]', { timeout: 10000 });
    
    const accountSelect = page.locator('nz-select[formcontrolname="accountId"]');
    await accountSelect.click();
    await page.waitForTimeout(1000);
    
    try {
        await page.waitForSelector('.ant-select-dropdown:not([hidden]), .cdk-overlay-pane .ant-select-dropdown', { timeout: 5000 });
        const lastAccountOption = page.locator('.ant-select-item-option, nz-option').last();
        await lastAccountOption.waitFor({ state: 'visible', timeout: 3000 });
        await lastAccountOption.click();
    } catch (e) {
        const options = page.locator('nz-option, .ant-select-item-option');
        const count = await options.count();
        if (count > 0) {
            await options.last().click();
        } else {
            throw new Error('No account options found');
        }
    }
    
    await page.waitForTimeout(2000);
    
    const invoiceSelect = page.locator('nz-select[formcontrolname="invoiceId"]');
    const isInvoiceDisabled = await invoiceSelect.getAttribute('ng-reflect-disabled');
    
    if (isInvoiceDisabled !== 'true') {
        await invoiceSelect.click();
        await page.waitForTimeout(1000);
        
        try {
            await page.waitForSelector('.ant-select-dropdown:not([hidden]), .cdk-overlay-pane .ant-select-dropdown', { timeout: 5000 });
            const lastInvoiceOption = page.locator('.ant-select-item-option, nz-option').last();
            await lastInvoiceOption.waitFor({ state: 'visible', timeout: 3000 });
            await lastInvoiceOption.click();
        } catch (e) {
            const options = page.locator('nz-option, .ant-select-item-option');
            const count = await options.count();
            if (count > 0) {
                await options.last().click();
            } else {
                throw new Error('No invoice options found');
            }
        }
        
        await page.waitForTimeout(1500);
    }
    
    
    
    const submitButton = page.getByRole('button', { name: 'Create Payment' });
    await expect(submitButton).toBeVisible();
    
    const isDisabled = await submitButton.isDisabled();
    if (isDisabled) {
        await page.waitForTimeout(2000);
    }
    
    await submitButton.click();
    
    await expect(page).toHaveURL(/.*\/subscriptions\/payment\/list$/, { timeout: 30000 });
});