import { test as base, expect, type BrowserContext } from '@playwright/test';
import { en } from '../../web/i18n/en';
import { zhCN } from '../../web/i18n/zh-CN';

export * from '@playwright/test';

/**
 * Every test fails on an uncaught error in its pages (including contexts it
 * opens itself) and when a page ends on the error page (app/error.tsx).
 */
export const test = base.extend<{ pageErrors: void }>({
  pageErrors: [
    async ({ context, browser }, use) => {
      const errors: string[] = [];
      const watch = (opened: BrowserContext) =>
        opened.on('weberror', (error) =>
          errors.push(`${error.page()?.url()}: ${error.error().message}`),
        );
      watch(context);
      browser.on('context', watch);
      await use();
      browser.off('context', watch);
      expect(errors).toEqual([]);
      for (const page of context.pages())
        for (const title of [zhCN['error.title'], en['error.title']])
          await expect(
            page.getByRole('heading', { name: title, exact: true }),
          ).toHaveCount(0);
    },
    { auto: true },
  ],
});
