import { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * TTACart cart page.
 *
 *   const cart = new CartPage(page);
 *   await cart.waitForPageLoaded();
 *   const names = await cart.getCartItemNames();
 *   await cart.checkout();
 */

export class CartPage extends BasePage {

    private readonly cartList: Locator;
    private readonly cartItems: Locator;
    private readonly checkoutButton: Locator;
    private readonly continueShoppingButton: Locator;
    private readonly cartTitle: Locator;

    constructor(page: Page) {
        super(page, 'CartPage');
        this.cartList = page.locator('[data-test="cart-list"]');
        this.cartItems = page.locator('[data-test="cart-list"] [data-test="inventory-item"]');
        this.checkoutButton = page.locator('[data-test="checkout"]');
        this.continueShoppingButton = page.locator('[data-test="continue-shopping"]');
        this.cartTitle = page.locator('[data-test="title"]');
    }

    /** Wait for the cart list to be visible. */
    async waitForPageLoaded(): Promise<void> {
        this.log.info('Waiting for cart page to load');
        await this.el.waitForVisible(this.cartList);
    }

    /** Return the names of all products currently in the cart. */
    async getCartItemNames(): Promise<string[]> {
        this.log.info('Getting cart item names');
        const nameLocators = this.cartItems.locator('[data-test="inventory-item-name"]');
        return nameLocators.allTextContents();
    }

    /** Return the count of items in the cart. */
    async getCartItemCount(): Promise<number> {
        this.log.info('Getting cart item count');
        return this.cartItems.count();
    }

    /** Click the Checkout button. */
    async checkout(): Promise<void> {
        this.log.info('Clicking checkout');
        await this.el.click(this.checkoutButton);
    }

    /** Click Continue Shopping to go back to the inventory. */
    async continueShopping(): Promise<void> {
        this.log.info('Clicking continue shopping');
        await this.el.click(this.continueShoppingButton);
    }

    /** Remove an item from the cart by its visible name. */
    async removeItem(productName: string): Promise<void> {
        this.log.info(`Removing item from cart: ${productName}`);
        const slug = productName.toLowerCase().replace(/\s+/g, '-');
        const removeButton = this.page.locator(`[data-test="remove-${slug}"]`);
        await this.el.click(removeButton);
    }
}
