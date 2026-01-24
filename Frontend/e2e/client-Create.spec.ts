import { test, expect } from '@playwright/test';


//create client and upload contract test
test('create client And Upload Contract', async ({ page }) => {

    await page.goto('http://localhost:4200/#/auth/signin');
    await page.fill('input[type="email"]', 'office@icgroupcorp.com');
    await page.fill('input[type="password"]', 'ICGroup!1');
    await page.click('button:has-text("Sign In")');
    await expect(page).toHaveURL('http://localhost:4200/#/ic-group/clients/list', { timeout: 30000 });

    await page.getByText('Add a New Client',{exact:true}).click();

    await expect(page).toHaveURL('http://localhost:4200/#/ic-group/clients/add', { timeout: 30000 });

    await page.fill('input[placeholder="Enter legal entity name"]', 'Suriya Test Client');
    
    await page.fill('input[name="address-line1"]', '123 Main St');
    await page.fill('input[name="city"]', 'Anytown');
    
    await page.click('nz-select[formcontrolname="state"]');
    await page.getByText('CA', {exact: true}).click();

    await page.fill('input[name="postal-code"]', '12345');

    
    await page.click('button:has-text("Add Billing Contact")');
    
    await page.waitForSelector('input[placeholder="Name"]', { timeout: 5000 });
    
    await page.locator('nz-select').filter({ hasText: 'Select User' }).click();
    await page.getByText('Add New', { exact: true }).click();
    
    await page.fill('input[placeholder="Name"]', 'Suriya Test_client');
    await page.fill('input[placeholder="Title"]', 'Billing Contact Manager');
    await page.fill('input[placeholder="Email"]', 'suriya123.billing@test.com');
    await page.fill('input[placeholder="Password"]', 'Password@123');
    await page.fill('input[placeholder="Confirm Password"]', 'Password@123');
    
    await page.locator('button[nztype="primary"]:has(i[nztype="plus"])').first().click();

    const contractPdfPath = '/mnt/d/__ BillDesk Payment Gateway __.pdf';
    await page
     .locator('nz-upload', { hasText: 'Upload PDF' })
     .locator('input[type="file"]')
     .setInputFiles(contractPdfPath);
    await page.waitForTimeout(5000);
    
    await page.waitForSelector('text=__ BillDesk Payment Gateway __.pdf', { timeout: 5000 });
    console.log('Contract PDF uploaded successfully');    

    await page.click('button:has-text("Save")');

    await expect(page).toHaveURL('http://localhost:4200/#/ic-group/clients/list', { timeout: 30000 });
});


