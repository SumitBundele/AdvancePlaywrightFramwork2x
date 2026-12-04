import { expect, Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class InventoryPage extends BasePage {
    readonly heading: Locator;
    readonly inventoryList: Locator;
    readonly items: Locator;
    readonly cartLink: Locator;
    readonly cartBadge: Locator;
    readonly errorAlert: Locator;
    readonly notice: Locator;

    constructor(page: Page) {
        super(page, 'InventoryPage');
        this.heading = page.getByRole('heading', { name: 'Products', exact: true });
        this.inventoryList = page.getByTestId('inventory-list');
        this.items = page.getByTestId('inventory-item');
        this.cartLink = page.getByRole('link', { name: /^Cart\b/ });
        this.cartBadge = page.getByTestId('shopping-cart-badge');
        this.errorAlert = page.getByRole('alert');
        this.notice = page.getByRole('status');
    }

    async waitForLoaded(): Promise<void> {
        await expect(this.heading).toBeVisible();
        await expect(this.inventoryList).toBeVisible();
    }

    productCard(productName: string): Locator {
        return this.items.filter({ hasText: productName });
    }

    async addProductToCart(productName: string): Promise<void> {
        const card = this.productCard(productName);
        await expect(card).toBeVisible();
        await card.getByRole('button', { name: 'Add to cart', exact: true }).click();
        await this.waitForLoaded();
    }

    async goToCart(): Promise<void> {
        await this.el.click(this.cartLink);
        await expect(this.page).toHaveURL(/\/cart$/);
    }

    async getBadgeCount(): Promise<string | null> {
        if (!(await this.cartBadge.isVisible())) return null;
        return this.el.text(this.cartBadge);
    }

    async getProductNames(): Promise<string[]> {
        return this.el.allTexts(this.page.getByTestId('inventory-item-name'));
    }

    async getProductPrices(): Promise<string[]> {
        return this.el.allTexts(this.page.getByTestId('inventory-item-price'));
    }

    async isOutOfStock(productName: string): Promise<boolean> {
        const card = this.productCard(productName);
        return card.getByRole('button', { name: 'Out of stock', exact: true }).isVisible();
    }

    async getErrorText(): Promise<string> {
        return this.el.text(this.errorAlert);
    }
}
