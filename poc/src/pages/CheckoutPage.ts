import { expect, Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export interface CheckoutCustomer {
    firstName: string;
    lastName: string;
    postalCode: string;
}

export class CheckoutPage extends BasePage {
    readonly heading: Locator;
    readonly firstNameInput: Locator;
    readonly lastNameInput: Locator;
    readonly postalCodeInput: Locator;
    readonly placeOrderButton: Locator;
    readonly errorAlert: Locator;
    readonly confirmation: Locator;
    readonly orderIdText: Locator;
    readonly orderTotalText: Locator;

    constructor(page: Page) {
        super(page, 'CheckoutPage');
        this.heading = page.getByRole('heading', { name: 'Checkout', exact: true });
        this.firstNameInput = page.getByLabel('First name', { exact: true });
        this.lastNameInput = page.getByLabel('Last name', { exact: true });
        this.postalCodeInput = page.getByLabel('Postal code', { exact: true });
        this.placeOrderButton = page.getByRole('button', { name: 'Place order', exact: true });
        this.errorAlert = page.getByRole('alert');
        this.confirmation = page.getByTestId('order-confirmation');
        this.orderIdText = page.getByTestId('order-id');
        this.orderTotalText = page.getByTestId('order-total');
    }

    async waitForLoaded(): Promise<void> {
        await expect(this.heading).toBeVisible();
    }

    async fillCustomer(customer: CheckoutCustomer): Promise<void> {
        await this.el.fill(this.firstNameInput, customer.firstName);
        await this.el.fill(this.lastNameInput, customer.lastName);
        await this.el.fill(this.postalCodeInput, customer.postalCode);
    }

    async placeOrder(): Promise<void> {
        await this.el.click(this.placeOrderButton);
    }

    async waitForConfirmation(): Promise<void> {
        await expect(this.confirmation).toBeVisible();
        await expect(this.page).toHaveURL(/\/order\//);
    }

    async getOrderId(): Promise<string> {
        return this.el.text(this.orderIdText);
    }

    async getOrderTotal(): Promise<string> {
        return this.el.text(this.orderTotalText);
    }

    async getErrorText(): Promise<string> {
        return this.el.text(this.errorAlert);
    }
}
