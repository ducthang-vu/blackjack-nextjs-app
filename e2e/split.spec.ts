import { test, expect, Page } from '@playwright/test'
import { stackShoe, collectErrors, signIn, betAndDeal, movesReady, message, credit } from './helpers'

const handCards = (page: Page, n: number) => page.getByRole('list', { name: `Your hand ${n}` }).locator('.CardComponent')

/** The boxes of the dealer's cascade and the player's two cascades, as drawn (cards included). */
const cascades = (page: Page) => page.evaluate(() =>
    ["Dealer's cards", 'Your hand 1', 'Your hand 2'].map(name => {
        const cards = Array.from(document.querySelectorAll(`[aria-label="${name}"] .CardComponent`))
            .map(card => card.getBoundingClientRect())
        return {
            left: Math.min(...cards.map(r => r.left)), right: Math.max(...cards.map(r => r.right)),
            top: Math.min(...cards.map(r => r.top)), bottom: Math.max(...cards.map(r => r.bottom)),
        }
    }))

type Box = { left: number, right: number, top: number, bottom: number }
const overlap = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom

test('a pair is split and the two hands are played in turn, side by side', async ({ page }) => {
    const errors = collectErrors(page)
    // You 8+8, dealer 6. Hand 1 draws 10 → 18; hand 2 draws 3 → 11, doubles, draws 9 → 20; dealer 6+10+2 → 18.
    await stackShoe(page, ['2C', '8H', '6D', '8S', '0C', '3D', '9H', '0S', '2D'])
    await signIn(page)
    await betAndDeal(page, 20)
    await page.getByRole('button', { name: /Split/ }).click()

    await expect(message(page)).toHaveText('Hand 1 of 2: your score is 18. Make your move!', { timeout: 10_000 })
    await movesReady(page)
    await expect(credit(page)).toHaveText('$960')
    await expect(handCards(page, 1)).toHaveCount(2)
    await expect(handCards(page, 2)).toHaveCount(1)
    await expect(page.locator('.hand--active')).toContainText('Hand 1')
    await expect(page.getByRole('button', { name: /Surrender/ })).toHaveCount(0)

    await page.getByRole('button', { name: /Stand/ }).click()
    await expect(message(page)).toHaveText('Hand 2 of 2: your score is 11. Make your move!', { timeout: 10_000 })
    await movesReady(page)
    await expect(page.locator('.hand--active')).toContainText('Hand 2')

    await page.getByRole('button', { name: /Double Down/ }).click()
    await expect(handCards(page, 2)).toHaveCount(3)
    await expect(page.locator('.hand__note')).toHaveText(['Bet $20', 'Bet $40'])
    await expect(message(page)).toHaveText('Hand 1 pushes, hand 2 wins. $100 back to you.', { timeout: 15_000 })
    await expect(credit(page)).toHaveText('$1,040')
    await expect(page.locator('.hand__note')).toHaveText(['Push $20', 'Won $80'])

    // The three cascades fit on the table without covering each other, and the table fits the screen.
    const [dealer, first, second] = await cascades(page)
    expect(overlap(dealer, first)).toBe(false)
    expect(overlap(dealer, second)).toBe(false)
    expect(overlap(first, second)).toBe(false)
    const table = await page.evaluate(() => {
        const box = document.querySelector('.GameBoardComponent')!.getBoundingClientRect()
        // clientWidth is the layout width; a phone zooms out instead of scrolling when a page is wider.
        return { left: box.left, right: box.right, screen: document.documentElement.clientWidth }
    })
    for (const cascade of [dealer, first, second]) {
        expect(cascade.left).toBeGreaterThanOrEqual(table.left)
        expect(cascade.right).toBeLessThanOrEqual(table.right)
    }
    expect(table.right).toBeLessThanOrEqual(table.screen)
    expect(errors).toEqual([])
})

test('Split has a key: P', async ({ page }) => {
    await stackShoe(page, ['2C', 'KH', '6D', 'QS', '5C'])
    await signIn(page)
    await betAndDeal(page, 20)
    await page.keyboard.press('p')
    await expect(handCards(page, 1)).toHaveCount(2)
    await expect(handCards(page, 2)).toHaveCount(1)
})
