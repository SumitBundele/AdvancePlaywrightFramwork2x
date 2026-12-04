/**
 * BEFORE / INTENTIONALLY BRITTLE SAMPLE.
 *
 * This file is not executed by the PoC test config. It exists so the AI code
 * review and refactoring demonstration has a realistic "before" state.
 */
import { test, expect } from '@playwright/test';

test('checkout works', async ({ page }) => {
    console.log('starting checkout test');

    await page.goto('https://app.thetestingacademy.com/playwright/ttacart/index.html');
    await page.locator('[data-test="username"]').fill('test_user');
    await page.locator('[data-test="password"]').fill('TestPass1!');
    await page.locator('[data-test="login-button"]').click({ force: true });

    await page.waitForTimeout(5000);

    await page.locator('xpath=//div[@class="inventory_list"]/div[1]//button').click();
    await page.locator('[data-test="shopping-cart-link"]').click();
    await page.waitForTimeout(3000);

    await page.locator('button').nth(2).click();
    await page.locator('[data-test="firstName"]').fill('Avery');
    await page.locator('[data-test="lastName"]').fill('Stone');
    await page.locator('[data-test="postalCode"]').fill('AB12');
    await page.locator('[data-test="continue"]').click();

    expect(await page.title()).toBeTruthy();
    expect(true).toBe(true);
});
