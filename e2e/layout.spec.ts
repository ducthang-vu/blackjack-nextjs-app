import { test, expect } from '@playwright/test'
import { stackShoe, signIn, betAndDeal, message, cardPositions, yourCards, movesReady } from './helpers'

test('cards already on the table never move when another is dealt (hands of up to four cards)', async ({ page }) => {
    // You 2+3, hit 4 and 2 → 11; stand; dealer 6 draws 2, 3, 6 → 17. Four cards each: the room each hand keeps.
    await stackShoe(page, ['2C', '2H', '6S', '3D', '4C', '2S', '2D', '3H', '6D'])
    await signIn(page)
    await betAndDeal(page, 20)

    let before = await cardPositions(page)
    const unchanged = async () => {
        const after = await cardPositions(page)
        expect(after.you.slice(0, before.you.length)).toEqual(before.you)
        expect(after.dealer.slice(0, before.dealer.length)).toEqual(before.dealer)
        before = after
    }

    for (const count of [3, 4]) {
        await page.getByRole('button', { name: /Hit/ }).click()
        await expect(yourCards(page)).toHaveCount(count)
        await movesReady(page)
        await unchanged()
    }
    await expect(yourCards(page)).toHaveCount(4)
    await page.getByRole('button', { name: /Stand/ }).click()
    for (const count of [2, 3, 4]) {
        await expect(page.getByRole('list', { name: "Dealer's cards" }).locator('.CardComponent')).toHaveCount(count, { timeout: 5_000 })
        await page.waitForTimeout(900) // let the card land
        await unchanged()
    }
    await expect(message(page)).toHaveText('You lost, try again!', { timeout: 10_000 })
})

test('no horizontal scrolling, and the moves sit below the table', async ({ page }) => {
    await stackShoe(page, ['2C', '0H', '6S', '9D'])
    await signIn(page)
    await betAndDeal(page, 20)
    const layout = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth > window.innerWidth,
        tableBottom: document.querySelector('.GameBoardComponent')!.getBoundingClientRect().bottom,
        barTop: document.querySelector('.action-bar')!.getBoundingClientRect().top,
    }))
    expect(layout.overflow).toBe(false)
    expect(layout.barTop).toBeGreaterThanOrEqual(layout.tableBottom)
})

test('on a phone the game fits the screen; on a desktop the hands are stacked', async ({ page, isMobile }) => {
    await stackShoe(page, ['2C', '0H', '6S', '9D'])
    await signIn(page)
    await betAndDeal(page, 20)
    const fit = await page.evaluate(() => ({
        pageHeight: document.documentElement.scrollHeight,
        screen: window.innerHeight,
        dealer: document.querySelector(`[aria-label="Dealer's cards"]`)!.getBoundingClientRect(),
        you: document.querySelector('[aria-label="Your cards"]')!.getBoundingClientRect(),
    }))
    if (isMobile) {
        expect(fit.pageHeight).toBeLessThanOrEqual(fit.screen + 20)
        expect(fit.you.left).toBeGreaterThan(fit.dealer.right) // side by side
    } else {
        expect(fit.you.top).toBeGreaterThan(fit.dealer.bottom) // dealer above you
    }
})
