import { expect, Locator, Page } from '@playwright/test';
import { createLogger, Logger } from './logger';

export const DEFAULT_ACTION_TIMEOUT_MS = 10_000;
export type Flex = string | Locator;

/**
 * Thin action wrapper that keeps every interaction logged and consistently
 * timed. Page objects call this instead of raw locator methods.
 */
export class ElementActions {
    private readonly log: Logger;

    constructor(private readonly page: Page, scope: string) {
        this.log = createLogger(scope);
    }

    private toLocator(target: Flex): Locator {
        return typeof target === 'string' ? this.page.locator(target) : target;
    }

    private describe(target: Flex): string {
        return typeof target === 'string' ? target : target.toString();
    }

    async click(target: Flex, timeout = DEFAULT_ACTION_TIMEOUT_MS): Promise<void> {
        this.log.debug(`click ${this.describe(target)}`);
        await this.toLocator(target).click({ timeout });
    }

    async fill(target: Flex, value: string, timeout = DEFAULT_ACTION_TIMEOUT_MS): Promise<void> {
        this.log.debug(`fill ${this.describe(target)}`);
        await this.toLocator(target).fill(value, { timeout });
    }

    async text(target: Flex): Promise<string> {
        const value = await this.toLocator(target).textContent();
        return (value ?? '').trim();
    }

    async allTexts(target: Flex): Promise<string[]> {
        const values = await this.toLocator(target).allTextContents();
        return values.map((value) => value.trim());
    }

    async count(target: Flex): Promise<number> {
        return this.toLocator(target).count();
    }

    async isVisible(target: Flex): Promise<boolean> {
        return this.toLocator(target).isVisible();
    }

    async waitForVisible(target: Flex, timeout = DEFAULT_ACTION_TIMEOUT_MS): Promise<void> {
        await expect(this.toLocator(target)).toBeVisible({ timeout });
    }

    async selectByLabel(target: Flex, label: string): Promise<void> {
        await this.toLocator(target).selectOption({ label });
    }
}
