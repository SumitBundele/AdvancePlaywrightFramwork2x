import { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * TTACart inventory (product listing) page.
 *
 *   const inventory = new InventoryPage(page);
 *   await inventory.addProductToCart('Sauce Labs Backpack');
 *   await inventory.goToCart();
 */

export class InventoryPage extends BasePage {

    private readonly inventoryList: Locator;
    private readonly inventoryItems: Locator;
    private readonly shoppingCartLink: Locator;
    private readonly shoppingCartBadge: Locator;

    constructor(page: Page) {
        super(page, 'InventoryPage');
        this.inventoryList = page.locator('[data-test="inventory-list"]');
        this.inventoryItems = page.locator('[data-test="inventory-item"]');
        this.shoppingCartLink = page.locator('[data-test="shopping-cart-link"]');
        this.shoppingCartBadge = page.locator('[data-test="shopping-cart-badge"]');
    }

    /** Wait for the inventory grid to be visible. */
    async waitForPageLoaded(): Promise<void> {
        this.log.info('Waiting for inventory page to load');
        await this.el.waitForVisible(this.inventoryList);
    }

    /** Get all product names currently displayed. */
    async getAllProductNames(): Promise<string[]> {
        this.log.info('Getting all product names');
        return this.inventoryItems.locator('[data-test="inventory-item-name"]').allTextContents();
    }

    /**
     * Add a product to the cart by its visible name.
     * Converts the name to a slug matching the data-test attribute.
     */
    async addProductToCart(productName: string): Promise<void> {
        this.log.info(`Adding product to cart: ${productName}`);
        const slug = productName.toLowerCase().replace(/\s+/g, '-');
        const addButton = this.page.locator(`[data-test="add-to-cart-${slug}"]`);
        await this.el.click(addButton);
    }

    /**
     * Add a product to the cart by its zero-based index in the grid.
     */
    async addProductByIndex(index: number): Promise<void> {
        this.log.info(`Adding product at index ${index} to cart`);
        const addButton = this.inventoryItems.nth(index).locator('button').filter({ hasText: /Add to cart/i });
        await this.el.click(addButton);
    }

    /** Click the cart icon to navigate to the cart page. */
    async goToCart(): Promise<void> {
        this.log.info('Navigating to cart');
        await this.el.click(this.shoppingCartLink);
    }

    /** Return the badge number text (e.g. "1"), or null if hidden. */
    async getCartBadgeCount(): Promise<string | null> {
        this.log.info('Reading cart badge count');
        if (await this.shoppingCartBadge.isVisible()) {
            return this.el.getText(this.shoppingCartBadge);
        }
        return null;
    }
}
