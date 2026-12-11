import Layout from '../layout/Layout'

export default function Rules() {
    return (
        <Layout>
            <article className="panel prose">
                <h1>Rules</h1>
                <p>
                    The game follows the{' '}
                    <a href="https://en.wikipedia.org/wiki/Blackjack">usual rules of blackjack</a>,
                    with these house rules:
                </p>
                <ul>
                    <li>You bet with chips of $10, $50, $100 and $500: click your chips to put them on the circle, then deal. The minimum bet is $10.</li>
                    <li>Blackjack pays 3 to 2.</li>
                    <li>The dealer is dealt a single card at first, and draws the rest after you have played.</li>
                    <li>You can double down on a first-two-card total of 10 or 11.</li>
                    <li>You can split two cards of the same value (any two 10-value cards too) once, staking your bet again. Each hand is played in turn.</li>
                    <li>After a split you can double down, but not split again or surrender. Split aces get one card each, and a 21 after a split counts as 21, not blackjack.</li>
                    <li>If the dealer then gets blackjack, you only lose your original bet: doubles and split bets are returned.</li>
                    <li>If you surrender your hand, half of your bet is returned.</li>
                    <li>The dealer stands on all 17s, including a soft 17.</li>
                    <li>Insurance isn&apos;t available.</li>
                </ul>

                <h2>Keyboard</h2>
                <ul>
                    <li><kbd>H</kbd> Hit, <kbd>S</kbd> Stand, <kbd>D</kbd> Double Down, <kbd>P</kbd> Split, <kbd>R</kbd> Surrender</li>
                    <li><kbd>1</kbd>–<kbd>4</kbd> put a $10, $50, $100 or $500 chip on the circle, <kbd>Backspace</kbd> take your chips back</li>
                    <li><kbd>Enter</kbd> deal (or start over)</li>
                    <li><kbd>B</kbd> Rebet, <kbd>X</kbd> Rebet ×2: start the next hand with the same bet, or twice it</li>
                    <li><kbd>?</kbd> Hint</li>
                </ul>

                <h2>Hints and stats</h2>
                <p>
                    On your turn, <strong>Hint</strong> shows the basic-strategy move: the one that loses least
                    in the long run for your cards against the dealer&apos;s card, worked out for these house rules.
                    It only suggests; you still choose. Because you can surrender before the dealer draws, it
                    suggests surrendering more often than the usual charts, for example a hard 16 against a 9.
                </p>
                <p>
                    The <strong>Session</strong> panel, under the table, counts every hand you play (each split
                    hand on its own) until you reset the stats. Your game is saved in this browser, so a reload
                    carries on where you were; <strong>New game</strong> in the same panel starts over.
                </p>
            </article>
        </Layout>
    )
}
