import { test, expect } from '@playwright/test'
import { stackShoe, signIn, betAndDeal, movesReady, message, credit, yourCards } from './helpers'

test('after a hand, Rebet deals the next hand with the same bet in one click', async ({ page }) => {
    // Hand 1: you 10+6, surrender. Hand 2: burn, you 10+9, dealer 6.
    await stackShoe(page, ['2C', '0H', '0D', '6S', '2D', '0C', '6H', '9S'])
    await signIn(page)
    await betAndDeal(page, 30)
    await page.getByRole('button', { name: /Surrender/ }).click()
    await expect(credit(page)).toHaveText('$985')
    await expect(page.getByRole('button', { name: /Rebet \$30/ })).toBeVisible()
    await expect(page.getByRole('button', { name: /Rebet ×2 \$60/ })).toBeVisible()

    await page.getByRole('button', { name: /Rebet \$30/ }).click()
    await expect(credit(page)).toHaveText('$955')
    await expect(message(page)).toHaveText('Do your move!', { timeout: 10_000 })
    await movesReady(page)
    await expect(yourCards(page)).toHaveCount(2)
})

test('Rebet ×2 by key', async ({ page, isMobile }) => {
    test.skip(isMobile, 'keyboard shortcuts are for desktop')
    await stackShoe(page, ['2C', '0H', '0D', '6S', '2D', '0C', '6H', '9S'])
    await signIn(page)
    await betAndDeal(page, 20)
    await page.keyboard.press('r') // surrender: $990
    await expect(credit(page)).toHaveText('$990')
    await page.keyboard.press('x')
    await expect(credit(page)).toHaveText('$950')
    await expect(message(page)).toHaveText('Do your move!', { timeout: 10_000 })
})
