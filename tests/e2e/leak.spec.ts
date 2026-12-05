import { expect, test } from '@playwright/test';

test.describe('User data isolation (A then B)', () => {
  test('User B must not see any of User A’s shop, customers, invoices, or expenses', async ({
    page,
  }) => {
    await page.goto('/');

    // 1. User A logs in (or signs up)
    const demoBtn = page.getByRole('button', {
      name: /Try Demo Clothes Shop/i,
    });
    if (await demoBtn.isVisible().catch(() => false)) {
      await demoBtn.click();
    } else {
      await page.getByRole('tab', { name: /Sign up/i }).click();
      await page.getByLabel(/Your name/i).fill('User Alpha');
      const emailInput = page.getByLabel(/Email/i);
      if (await emailInput.isVisible().catch(() => false)) {
        await emailInput.fill(`alpha_${Date.now()}@shop.in`);
      } else {
        await page.getByLabel(/Mobile number/i).fill('9876500001');
      }
      await page.getByRole('textbox', { name: /Password/i }).fill('secret123');
      await page.getByRole('button', { name: /Create account/i }).click();

      await page.getByLabel(/Shop name/i).fill('Alpha Textiles');
      await page.getByLabel(/Opening cash balance/i).fill('100000');
      await page.getByRole('button', { name: /Start using Cash Runway/i }).click();
    }

    await expect(page.getByText(/Your cash lasts/i)).toBeVisible();

    // Add a customer for User A
    await page.getByRole('link', { name: /Customers/i }).first().click();
    await page.getByRole('button', { name: /Add/i }).first().click();
    await page.getByLabel(/Customer name/i).fill('Alpha Exclusive Buyer');
    await page
      .getByRole('textbox', { name: /Mobile number|WhatsApp/i })
      .fill('9876543211');
    await page.getByRole('button', { name: /Save customer/i }).click();
    await expect(page.getByText('Alpha Exclusive Buyer')).toBeVisible();

    // Add an expense for User A
    await page.getByRole('link', { name: /Expenses/i }).first().click();
    await page.getByLabel(/What was it for/i).fill('Alpha Secret Expense');
    await page.getByLabel(/Amount/i).fill('5000');
    await page.getByRole('button', { name: /Add expense/i }).click();
    await expect(page.getByText('Alpha Secret Expense')).toBeVisible();

    // 2. Log out User A
    await page.getByRole('link', { name: /Settings/i }).first().click();
    await page.getByRole('button', { name: /Log out/i }).click();

    // 3. Sign up as User B
    await page.getByRole('tab', { name: /Sign up/i }).click();
    await page.getByLabel(/Your name/i).fill('User Beta');
    const emailFieldB = page.getByLabel(/Email/i);
    if (await emailFieldB.isVisible().catch(() => false)) {
      await emailFieldB.fill(`beta_${Date.now()}@shop.in`);
    } else {
      await page.getByLabel(/Mobile number/i).fill('9876500002');
    }
    await page.getByRole('textbox', { name: /Password/i }).fill('secret123');
    await page.getByRole('button', { name: /Create account/i }).click();

    // User B must see onboarding prompt (not User A's shop)
    await expect(page.getByLabel(/Shop name/i)).toBeVisible();
    await page.getByLabel(/Shop name/i).fill('Beta Kirana Store');
    await page.getByLabel(/Opening cash balance/i).fill('50000');
    await page.getByRole('button', { name: /Start using Cash Runway/i }).click();

    // 4. Verify User B sees empty states and NONE of User A's data
    await page.getByRole('link', { name: /Dashboard|Home/i }).first().click();
    await expect(page.getByText(/Your cash lasts/i)).toBeVisible();
    await expect(page.getByText('Lakshmi Vastra Kendra')).toHaveCount(0);
    await expect(page.getByText('Ananya Deshmukh')).toHaveCount(0);

    await page.getByRole('link', { name: /Customers/i }).first().click();
    await expect(page.getByText('Alpha Exclusive Buyer')).toHaveCount(0);
    await expect(page.getByText('Rajesh Sharma')).toHaveCount(0);
    await expect(page.getByText(/No customers found/i)).toBeVisible();

    await page.getByRole('link', { name: /Expenses/i }).first().click();
    await expect(page.getByText('Alpha Secret Expense')).toHaveCount(0);
    await expect(page.getByText(/No expenses recorded/i)).toBeVisible();
  });
});
