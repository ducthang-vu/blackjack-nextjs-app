import { test, expect } from '@playwright/test'
import { stackShoe, collectErrors, signIn, betAndDeal, movesReady, message, credit, yourCards, dealerCards } from './helpers'

test('a reload mid-hand keeps the player, credit and cards, and the hand plays on', async ({ page }) => {
    const errors = collectErrors(page)
    await stackShoe(page, ['2C', '0H', '6S', '9D', '0S', '2H']) // you 19 v 6; dealer draws 10, 2 → 18
    await signIn(page)
    await betAndDeal(page, 20)
    await expect(credit(page)).toHaveText('$980')

    await page.reload()
    await expect(message(page)).toHaveText('Do your move!')
    await expect(credit(page)).toHaveText('$980')
    await expect(yourCards(page)).toHaveCount(2)
    await expect(page.locator('.action-bar dd').first()).toHaveText('Thang')
    await movesReady(page)
    await page.getByRole('button', { name: /Stand/ }).click()
    await expect(message(page)).toHaveText('You have been awarded $40, congratulations!', { timeout: 10_000 })
    await expect(credit(page)).toHaveText('$1,020')
    expect(errors).toEqual([])
})

test('a reload during the dealer\'s turn carries on with the dealer, and the stats survive', async ({ page }) => {
    await stackShoe(page, ['2C', '0H', '6S', '9D', '0S', '2H'])
    await signIn(page)
    await betAndDeal(page, 20)
    await page.getByRole('button', { name: /Stand/ }).click()
    await expect(dealerCards(page)).toHaveCount(2, { timeout: 5_000 }) // the dealer has started drawing

    await page.reload()
    await expect(message(page)).toHaveText('You have been awarded $40, congratulations!', { timeout: 10_000 })
    await expect(dealerCards(page)).toHaveCount(3)
    await page.reload()
    await expect(credit(page)).toHaveText('$1,020')
    await page.locator('details.stats-panel summary').click()
    await expect(page.locator('details.stats-panel dt', { hasText: /^Wins$/ }).locator('+ dd')).toHaveText('1')
})

test('New game asks first, then starts over, also after a reload', async ({ page }) => {
    await stackShoe(page, ['2C', '0H', '6S', '9D'])
    await signIn(page)
    await betAndDeal(page, 20)
    await page.locator('details.stats-panel summary').click()

    page.once('dialog', dialog => dialog.dismiss())
    await page.getByRole('button', { name: 'New game' }).click()
    await expect(credit(page)).toHaveText('$980') // cancelled

    page.once('dialog', dialog => dialog.accept())
    await page.getByRole('button', { name: 'New game' }).click()
    await expect(page.getByLabel('Your name')).toBeVisible()
    await page.reload()
    await expect(page.getByLabel('Your name')).toBeVisible()
})

test('a broken save is ignored: the game starts fresh', async ({ page }) => {
    const errors = collectErrors(page)
    await page.addInitScript(() => {
        if (!sessionStorage.getItem('seeded')) {
            localStorage.setItem('blackjack-save', JSON.stringify({ version: 1, username: 'Thang', game: { credits: 1e9 } }))
            sessionStorage.setItem('seeded', '1')
        }
    })
    await page.goto('/')
    await expect(page.getByLabel('Your name')).toBeVisible()
    await signIn(page)
    await expect(credit(page)).toHaveText('$1,000')
    expect(errors).toEqual([])
})

test('with storage blocked the game still plays; it just isn\'t kept', async ({ page }) => {
    const errors = collectErrors(page)
    await page.addInitScript(() => {
        const blocked = () => { throw new DOMException('blocked', 'SecurityError') }
        Storage.prototype.getItem = blocked
        Storage.prototype.setItem = blocked
        Storage.prototype.removeItem = blocked
    })
    await stackShoe(page, ['2C', '0H', '6S', '9D'])
    await signIn(page)
    await betAndDeal(page, 20)
    await expect(credit(page)).toHaveText('$980')
    await page.reload()
    await expect(page.getByLabel('Your name')).toBeVisible()
    expect(errors).toEqual([])
})
