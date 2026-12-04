import { expect, Locator, Page } from '@playwright/test';
import { ROUTES } from '@config/demo';
import { BasePage } from './BasePage';

/**
 * Login page object.
 *
 * Locators intentionally use accessible labels and roles. They keep working
 * when data-test attributes are renamed in the mock app's v2 variant.
 */
export class LoginPage extends BasePage {
    readonly heading: Locator;
    readonly usernameInput: Locator;
    readonly passwordInput: Locator;
    readonly submitButton: Locator;
    readonly errorAlert: Locator;

    constructor(page: Page) {
        super(page, 'LoginPage');
        this.heading = page.getByRole('heading', { name: 'QA Shop Login' });
        this.usernameInput = page.getByLabel('Username', { exact: true });
        this.passwordInput = page.getByLabel('Password', { exact: true });
        this.submitButton = page.getByRole('button', { name: 'Sign in', exact: true });
        this.errorAlert = page.getByRole('alert');
    }

    async open(): Promise<void> {
        await this.goto(ROUTES.login);
        await expect(this.heading).toBeVisible();
    }

    async waitForLoaded(): Promise<void> {
        await expect(this.heading).toBeVisible();
    }

    async fillCredentials(username: string, password: string): Promise<void> {
        await this.el.fill(this.usernameInput, username);
        await this.el.fill(this.passwordInput, password);
    }

    async submit(): Promise<void> {
        await this.el.click(this.submitButton);
    }

    async loginAs(username: string, password: string): Promise<void> {
        await this.fillCredentials(username, password);
        await this.submit();
        await expect(this.page).toHaveURL(/\/inventory$/);
    }

    async loginExpectingError(username: string, password: string): Promise<string> {
        await this.fillCredentials(username, password);
        await this.submit();
        await expect(this.errorAlert).toBeVisible();
        return this.el.text(this.errorAlert);
    }

    async getErrorText(): Promise<string> {
        return this.el.text(this.errorAlert);
    }
}
