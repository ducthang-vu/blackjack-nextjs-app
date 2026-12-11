import { test, expect } from '@playwright/test'
import { stackShoe, signIn, chip, message, credit, yourCards, movesReady } from './helpers'

test('a whole hand can be played with the keyboard', async ({ page }) => {
    await stackShoe(page, ['2C', '2H', '6S', '3D', '4C', '0S', '0D']) // you 5, hit 4 → 9; dealer 6 → 16 → 26 bust
    await signIn(page)
    await page.keyboard.press('Enter') // no chips down: nothing to deal
    await page.keyboard.press('Control+1') // with a modifier: ignored
    await expect(message(page)).toHaveText('Welcome Thang. Click your chips to place a bet.')
    await page.keyboard.press('1') // a $10 chip
    await page.keyboard.press('1')
    await expect(message(page)).toHaveText('Your bet: $20. Add chips, or deal.')
    await expect(credit(page)).toHaveText('$980')
    await page.keyboard.press('Enter') // deal
    await expect(message(page)).toHaveText('Do your move!', { timeout: 10_000 })
    await movesReady(page)

    await page.keyboard.press('h')
    await expect(yourCards(page)).toHaveCount(3)
    await expect(message(page)).toHaveText('Your score is 9. Make your move: hit or stand?', { timeout: 10_000 })
    await movesReady(page)
    await page.keyboard.press('s')
    await expect(message(page)).toHaveText('You have been awarded $40, congratulations!', { timeout: 10_000 })
})

test('a double press of a key during a deal counts once', async ({ page }) => {
    await stackShoe(page, ['2C', '2H', '6S', '3D', '4C', '5C'])
    await signIn(page)
    await page.keyboard.press('1')
    await page.keyboard.press('1')
    await page.keyboard.press('Enter')
    await expect(message(page)).toHaveText('Do your move!', { timeout: 10_000 })
    await movesReady(page)
    await page.keyboard.press('h')
    await page.keyboard.press('h') // the first card is still being dealt
    await page.waitForTimeout(1_200)
    await expect(yourCards(page)).toHaveCount(3)
})

test('typing a name never triggers a game key', async ({ page }) => {
    await page.goto('/')
    await page.getByLabel('Your name').fill('hs')
    await page.getByLabel('Your name').press('Enter') // submits the form only
    await expect(message(page)).toHaveText('Welcome hs. Click your chips to place a bet.')
})

test('chips and buttons show their keys only where there is a keyboard and mouse', async ({ page, isMobile }) => {
    await signIn(page)
    const hint = chip(page, 10).locator('kbd')
    await expect(hint).toHaveText('1')
    if (isMobile) await expect(hint).toBeHidden()
    else await expect(hint).toBeVisible()
})
