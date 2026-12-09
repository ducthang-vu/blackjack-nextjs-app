import { test, expect } from '@playwright/test'
import { stackShoe, signIn, betAndDeal, credit } from './helpers'

test('Hint suggests the basic-strategy move, and the stats count the hand', async ({ page }) => {
    // You 10+6 against the dealer's 9: basic strategy surrenders (early surrender).
    await stackShoe(page, ['2C', '0H', '9D', '6S'])
    await signIn(page)
    await betAndDeal(page, 20)
    await page.getByRole('button', { name: /Hint/ }).click()
    await expect(page.getByRole('status')).toHaveText('Basic strategy: Surrender')

    await page.getByRole('button', { name: /Surrender/ }).click()
    await expect(credit(page)).toHaveText('$990')
    await expect(page.getByRole('status')).toHaveCount(0)
    await expect(page.getByRole('button', { name: /Hint/ })).toHaveCount(0)

    const stats = page.locator('details.stats-panel')
    await stats.locator('summary').click()
    const stat = (label: string) => stats.locator('dt', { hasText: new RegExp(`^${label}$`) }).locator('+ dd')
    await expect(stat('Hands')).toHaveText('1')
    await expect(stat('Surrenders')).toHaveText('1')
    await expect(stat('Net')).toHaveText('−$10')

    await stats.getByRole('button', { name: 'Reset stats' }).click()
    await expect(stat('Hands')).toHaveText('0')
    await expect(stat('Net')).toHaveText('$0')
})

test('? shows the hint', async ({ page, isMobile }) => {
    test.skip(isMobile, 'keyboard shortcuts are for desktop')
    // You 7+4 = 11 against a 6: double.
    await stackShoe(page, ['2C', '7H', '6D', '4S'])
    await signIn(page)
    await betAndDeal(page, 20)
    await page.keyboard.press('?')
    await expect(page.getByRole('status')).toHaveText('Basic strategy: Double Down')
})
