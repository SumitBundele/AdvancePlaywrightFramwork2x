import { expect, Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class CartPage extends BasePage {
    readonly heading: Locator;
    readonly cartList: Locator;
    readonly rows: Locator;
    readonly subtotal: Locator;
    readonly total: Locator;
    readonly checkoutLink: Locator;
    readonly continueShoppingLink: Locator;
    readonly emptyMessage: Locator;
    readonly errorAlert: Locator;
    readonly notice: Locator;

    constructor(page: Page) {
        super(page, 'CartPage');
        this.heading = page.getByRole('heading', { name: 'Your Cart', exact: true });
        this.cartList = page.getByTestId('cart-list');
        this.rows = this.cartList.getByTestId('cart-item');
        this.subtotal = page.getByTestId('cart-subtotal');
        this.total = page.getByTestId('cart-total');
        this.checkoutLink = page.getByRole('link', { name: 'Checkout', exact: true });
        this.continueShoppingLink = page.getByRole('link', { name: 'Continue shopping', exact: true });
        this.emptyMessage = page.getByTestId('empty-cart');
        this.errorAlert = page.getByRole('alert');
        this.notice = page.getByRole('status');
    }

    async waitForLoaded(): Promise<void> {
        await expect(this.heading).toBeVisible();
        await expect(this.cartList).toBeVisible();
    }

    itemRow(productName: string): Locator {
        return this.rows.filter({ hasText: productName });
    }

    async getItemNames(): Promise<string[]> {
        return this.el.allTexts(this.cartList.getByTestId('inventory-item-name'));
    }

    async getItemCount(): Promise<number> {
        return this.rows.count();
    }

    async removeItem(productName: string): Promise<void> {
        const row = this.itemRow(productName);
        await expect(row).toBeVisible();
        await row.getByRole('button', { name: 'Remove', exact: true }).click();
    }

    async updateQuantity(productName: string, quantity: number): Promise<void> {
        const row = this.itemRow(productName);
        await expect(row).toBeVisible();
        await row.getByLabel(`Quantity for ${productName}`, { exact: true }).fill(String(quantity));
        await row.getByRole('button', { name: 'Update', exact: true }).click();
    }

    async goToCheckout(): Promise<void> {
        await this.el.click(this.checkoutLink);
        await expect(this.page).toHaveURL(/\/checkout$/);
    }

    async getSubtotalText(): Promise<string> {
        return this.el.text(this.subtotal);
    }

    async getTotalText(): Promise<string> {
        return this.el.text(this.total);
    }

    async isEmpty(): Promise<boolean> {
        return this.emptyMessage.isVisible();
    }

    async getErrorText(): Promise<string> {
        return this.el.text(this.errorAlert);
    }
}
