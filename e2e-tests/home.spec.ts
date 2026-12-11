import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Derive the expected asset count from the asset content collection so this
// assertion stays correct as assets are added or removed.
const assetsDir = fileURLToPath(new URL('../src/content/assets', import.meta.url));
const expectedAssetCount = readdirSync(assetsDir).filter((f) => f.endsWith('.md')).length;

test.describe('Monitored assets listing', () => {
    test('shows the assets grid with every monitored asset', async ({ page }) => {
        await page.goto('/');
        await expect(page.getByRole('heading', { name: 'Monitored assets' })).toBeVisible();

        const grid = page.getByTestId('assets-grid');
        await expect(grid).toBeVisible();
        await expect(page.getByTestId('asset-card')).toHaveCount(expectedAssetCount);
        await expect(page.getByTestId('asset-location')).toHaveCount(expectedAssetCount);
    });

    test('links through to an asset detail page', async ({ page }) => {
        await page.goto('/');
        const firstCard = page.getByTestId('asset-card').first();
        const name = await firstCard.getByTestId('asset-title').textContent();
        await firstCard.click();
        await expect(page.getByTestId('asset-detail-title')).toHaveText(name!.trim());
        await expect(page.getByTestId('fault-form')).toBeVisible();
    });

    test('sorts asset names in both directions', async ({ page }) => {
        await page.goto('/');
        const sort = page.getByTestId('asset-sort');
        const names = page.getByTestId('asset-title');
        const ascending = (await names.allTextContents())
            .map((name) => name.trim())
            .sort((a, b) => a.localeCompare(b, 'en'));

        await expect(sort).toHaveAccessibleName('Sort assets by');
        await expect(page.getByText('Sort assets by', { exact: true })).toBeVisible();
        await expect(sort).toBeEnabled();
        await sort.selectOption('name-desc');
        await expect(names).toHaveText([...ascending].reverse());
        await sort.selectOption('name-asc');
        await expect(names).toHaveText(ascending);
    });

    test('sorts inspection dates oldest first and restores the default newest order', async ({ page }) => {
        await page.goto('/');
        const sort = page.getByTestId('asset-sort');
        const cards = page.getByTestId('asset-card');
        const dates = (): Promise<string[]> => cards.evaluateAll((elements) =>
            elements.map((element) => element.getAttribute('data-last-inspection') ?? ''),
        );
        const newestFirst = (await dates()).sort().reverse();

        await expect(sort).toBeEnabled();
        await expect(sort).toHaveValue('inspection-newest');
        await expect.poll(dates).toEqual(newestFirst);
        await sort.selectOption('inspection-oldest');
        await expect.poll(dates).toEqual([...newestFirst].reverse());
        await sort.selectOption('inspection-newest');
        await expect.poll(dates).toEqual(newestFirst);
    });

    test('sorts availability from lowest to highest', async ({ page }) => {
        await page.goto('/');
        const sort = page.getByTestId('asset-sort');
        const cards = page.getByTestId('asset-card');
        const availability = (): Promise<number[]> => cards.evaluateAll((elements) =>
            elements.map((element) => Number(element.getAttribute('data-availability'))),
        );
        const lowestFirst = (await availability()).sort((a, b) => a - b);

        await expect(sort).toBeEnabled();
        await sort.selectOption('availability-lowest');
        await expect.poll(availability).toEqual(lowestFirst);
    });

    for (const { name, location } of [
        { name: 'Noordhaven Tunnel', location: 'Rotterdam, Zuid-Holland' },
        { name: 'Spoorhaven Lift Bridge', location: 'Leiden, Zuid-Holland' },
    ]) {
        test(`shows ${name} location on the card and detail page`, async ({ page }) => {
            await page.goto('/');
            const card = page.getByTestId('asset-card').filter({
                has: page.getByRole('heading', { name, exact: true }),
            });

            await expect(card).toBeVisible();
            await expect(card.getByTestId('asset-location')).toHaveText(`Location: ${location}`);
            await card.click();
            await expect(page.getByText(location, { exact: true })).toBeVisible();
        });
    }

    test('has no automatically detectable accessibility violations', async ({ page }) => {
        await page.goto('/');
        const results = await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa'])
            .analyze();
        expect(results.violations).toEqual([]);
    });
});
