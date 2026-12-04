import { Page } from '@playwright/test';
import { ElementActions } from '@utils/ElementActions';
import { createLogger, Logger } from '@utils/logger';

export abstract class BasePage {
    protected readonly page: Page;
    protected readonly el: ElementActions;
    protected readonly log: Logger;

    protected constructor(page: Page, scope: string) {
        this.page = page;
        this.el = new ElementActions(page, scope);
        this.log = createLogger(scope);
    }

    protected async goto(path: string): Promise<void> {
        this.log.info(`goto ${path}`);
        await this.page.goto(path);
    }
}
