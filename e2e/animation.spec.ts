import { test, expect, Page } from '@playwright/test'
import { stackShoe, signIn, message } from './helpers'

/** Each card's position and whether it's face up (the inner card turns from 180° to 0°). */
const cards = (page: Page) => page.$$eval('.CardComponent', els => els.map(el => {
    const inner = getComputedStyle(el.querySelector('.CardComponent__inner')!).transform
    const cos = inner === 'none' ? 1 : new DOMMatrix(inner).m11
    return { top: Math.round(el.getBoundingClientRect().top), faceUp: cos > 0 }
}))
const scoreOpacity = (page: Page) => page.$$eval('.score', els => els.map(el => Number(getComputedStyle(el).opacity)))

test('cards are dealt face down from the top of the table, then turn over; scores and moves wait for them', async ({ page }) => {
    await stackShoe(page, ['2C', '0H', '6S', '9D'])
    await signIn(page)
    await page.getByRole('button', { name: /Start new hand/ }).click()
    await page.getByRole('button', { name: /\$20/ }).click()
    await expect(page.locator('.CardComponent')).toHaveCount(3, { timeout: 5_000 })

    // Just dealt: face down, scores hidden, moves waiting, message unchanged.
    const tableTop = await page.locator('.GameBoardComponent').evaluate(el => el.getBoundingClientRect().top)
    const early = await cards(page)
    expect(early.every(card => !card.faceUp)).toBe(true)
    expect(Math.min(...early.map(card => card.top))).toBeLessThan(tableTop + 60)
    expect(await scoreOpacity(page)).toEqual([0, 0])
    await expect(page.locator('.buttons--waiting')).toHaveCount(1)
    await expect(message(page)).toHaveText('You have posted $20.')

    // Then everything is face up, the scores show and the moves are offered.
    await expect.poll(async () => (await cards(page)).every(card => card.faceUp), { timeout: 3_000 }).toBe(true)
    await expect.poll(() => scoreOpacity(page), { timeout: 3_000 }).toEqual([1, 1])
    await expect(page.locator('.buttons--waiting')).toHaveCount(0)
    await expect(message(page)).toHaveText('Do your move!')
    await expect(page.locator('.score')).toHaveText(['6', '19'])
})

test.describe('with reduced motion', () => {
    test.use({ reducedMotion: 'reduce' })

    test('cards appear in place and the moves are offered at once', async ({ page }) => {
        await stackShoe(page, ['2C', '0H', '6S', '9D'])
        await signIn(page)
        await page.getByRole('button', { name: /Start new hand/ }).click()
        await page.getByRole('button', { name: /\$20/ }).click()
        await expect(page.locator('.CardComponent')).toHaveCount(3, { timeout: 5_000 })
        expect((await cards(page)).every(card => card.faceUp)).toBe(true)
        await expect(page.locator('.buttons--waiting')).toHaveCount(0)
        await expect(message(page)).toHaveText('Do your move!')
    })
})
