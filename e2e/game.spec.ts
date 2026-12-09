import { test, expect } from '@playwright/test'
import { stackShoe, blockOutsideRequests, collectErrors, signIn, betAndDeal, message, credit, yourCards, dealerCards } from './helpers'

// Shoes are written as: deal burn, your card, dealer's card, your card, then the next cards.

test.describe('playing hands', () => {
    test('a win pays even money', async ({ page }) => {
        const errors = collectErrors(page)
        const outside = await blockOutsideRequests(page)
        await stackShoe(page, ['2C', '0H', '6S', '9D', '0S', '2H']) // you 19, dealer 6 → 16 → 18
        await signIn(page)
        await expect(credit(page)).toHaveText('$1,000')
        await betAndDeal(page, 20)
        await expect(credit(page)).toHaveText('$980')
        await expect(message(page)).toHaveText('Do your move!')
        await page.getByRole('button', { name: /Stand/ }).click()
        await expect(message(page)).toHaveText('You have been awarded $40, congratulations!', { timeout: 10_000 })
        await expect(credit(page)).toHaveText('$1,020')
        await expect(dealerCards(page)).toHaveCount(3)
        expect(outside).toEqual([])
        expect(errors).toEqual([])
    })

    test('a Hit that busts loses at once', async ({ page }) => {
        await stackShoe(page, ['2C', 'KH', '9D', '6S', '9C']) // you 16, hit 9 → 25
        await signIn(page)
        await betAndDeal(page, 30)
        await page.getByRole('button', { name: /Hit/ }).click()
        await expect(message(page)).toHaveText('You lost, try again!')
        await expect(page.locator('.score').nth(1)).toHaveText('Bust')
        await expect(credit(page)).toHaveText('$970')
        await expect(dealerCards(page)).toHaveCount(1) // the dealer doesn't play
    })

    test('a blackjack pays 3 to 2', async ({ page }) => {
        await stackShoe(page, ['2C', 'AH', '7D', 'KS']) // you A+K, dealer 7
        await signIn(page)
        await page.getByRole('button', { name: /Start new hand/ }).click()
        await page.getByRole('button', { name: /\$20/ }).click()
        await expect(message(page)).toHaveText('You have been awarded $50, congratulations!', { timeout: 10_000 })
        await expect(page.locator('.score').nth(1)).toHaveText('Blackjack')
        await expect(credit(page)).toHaveText('$1,030')
    })

    test('Double Down on 11 doubles the bet and draws one card', async ({ page }) => {
        await stackShoe(page, ['2C', '5H', '6D', '6S', '0C', '0D', '2S']) // you 11 → 21, dealer 6 → 16 → 18
        await signIn(page)
        await betAndDeal(page, 20)
        await page.getByRole('button', { name: /Double Down/ }).click()
        await expect(yourCards(page)).toHaveCount(3)
        await expect(message(page)).toHaveText('You have been awarded $80, congratulations!', { timeout: 10_000 })
        await expect(credit(page)).toHaveText('$1,040')
    })

    test('after a Double Down, a dealer blackjack only takes the original bet', async ({ page }) => {
        await stackShoe(page, ['2C', '5H', '0D', '6S', '0C', 'AD']) // you 11 → 21, dealer 10 → ace: blackjack
        await signIn(page)
        await betAndDeal(page, 20)
        await page.getByRole('button', { name: /Double Down/ }).click()
        await expect(credit(page)).toHaveText('$960')
        await expect(message(page)).toHaveText('Banker has blackjack. Your double ($20) is back to you.', { timeout: 10_000 })
        await expect(credit(page)).toHaveText('$980')
    })

    test('Surrender returns half the bet', async ({ page }) => {
        await stackShoe(page, ['2C', '0H', '0D', '6S'])
        await signIn(page)
        await betAndDeal(page, 20)
        await page.getByRole('button', { name: /Surrender/ }).click()
        await expect(message(page)).toHaveText('You have surrendered! Half pot ($10) is back to you. You can start a new hand!')
        await expect(credit(page)).toHaveText('$990')
    })

    test.describe('running out of credit', () => {
        test.use({ reducedMotion: 'reduce' }) // 20 hands: skip the animation's waiting
        test.skip(({ isMobile }) => isMobile, 'same on every screen size; one run is enough')

        test('losing everything offers a fresh start', async ({ page }) => {
            test.setTimeout(120_000)
            // 20 hands of: burn 4, you ten-value + 6 = 16, dealer 5, you hit 9 → bust.
            const shoe = Array.from({ length: 20 }, (_, k) => {
                const suit = 'SHDC'[k % 4]
                const ten = ['K', 'Q', 'J', '0'][k % 4] + 'SHDC'[Math.floor(k / 4) % 4]
                return ['4' + suit, ten, '5' + suit, '6' + suit, '9' + suit]
            }).flat()
            await stackShoe(page, shoe)
            await signIn(page)
            for (let hand = 0; hand < 20; hand++) {
                await betAndDeal(page, 50)
                await page.getByRole('button', { name: /Hit/ }).click()
                await expect(message(page)).toHaveText('You lost, try again!')
            }
            await expect(credit(page)).toHaveText('$0')
            await page.getByRole('button', { name: /Start new hand/ }).click()
            await expect(message(page)).toHaveText("You don't have enough credit for the minimum bet of $10.")
            await page.getByRole('button', { name: /Start over with \$1000/ }).click()
            await expect(credit(page)).toHaveText('$1,000')
        })
    })
})
