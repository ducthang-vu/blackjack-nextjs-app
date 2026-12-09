import {card as cardInterface} from './interfaces'

/* GAME FUNCTIONS */
function getBasicValue(faceValue:string):number {
    const valueToNumber = Number(faceValue) 
    const isNotNumber:boolean = isNaN(valueToNumber)
    const courtValues:string[] = ['KING', 'QUEEN', 'JACK']
    if (isNotNumber && faceValue.toString().toLowerCase() === 'ace') {
        return 11
    } else if (courtValues.concat(courtValues.map(value => value.toLocaleLowerCase())).includes(faceValue)) {
        return 10
    } else if (!isNotNumber) {
        if (valueToNumber < 2 || valueToNumber > 10) throw 'Card face value is not valid: it must be: 2 < value < 10.'
        return valueToNumber
    } else throw 'Card face value is not valid.'
}

function cardsSum(cards:cardInterface[]):number {
    if (!cards.length) return 0
    let values:number[] = cards.map(card => getBasicValue(card.value))
    let result:number = values.reduce((x, y) => x + y)
    while (result > 21 && values.some(value => value == 11)) {
        values.splice(values.findIndex(value => value == 11), 1, 1)
        result = values.reduce((x, y) => x + y)
    }
    return result
}

function getScore(cards:cardInterface[]) {
    const value = cardsSum(cards)
    if (value === 21 && cards.length === 2) return 'blackjack'
    if (value > 21) return 'busted'
    else return value
}

/** A soft hand counts an ace as 11 and could still count it as 1 without busting. */
function isSoft(cards:cardInterface[]):boolean {
    const hard = cards.reduce((sum, card) => sum + (getBasicValue(card.value) === 11 ? 1 : getBasicValue(card.value)), 0)
    return cards.some(card => getBasicValue(card.value) === 11) && hard + 10 <= 21
}

/**
 * A score as shown to the player: both totals for a soft hand below 21
 * (e.g. "7 / 17" for an ace and a 6), otherwise the score itself.
 */
function scoreLabel(cards:cardInterface[], score:string|number|null):string|number|null {
    if (typeof score === 'number' && score < 21 && isSoft(cards)) return `${score - 10} / ${score}`
    return score
}

function evaluateResult(playerScore:string|number|null, bankerScore:string|number|null) {
    // A busted hand loses, even if the dealer busts too.
    if (playerScore === 'busted') return 'banker'
    if (playerScore === bankerScore) {
        return 'tie'
    }
    if (playerScore === 'blackjack' || 
        playerScore > bankerScore || 
        (playerScore !== 'busted' && bankerScore === 'busted')) {
        return 'player'
    } else {
        return 'banker'
    }
}

/** Cards factories */
const makeCard = (value:string):cardInterface => ({
    "image": "fake",
    "value": value,
    "suit": 'fake',
    "code": 'fake'
})

const makeCards = (...args:string[]) => {
    let result:cardInterface[] = []
    args.forEach(value => result.push(makeCard(value)))
    return result
}


export { getBasicValue, cardsSum, getScore, isSoft, scoreLabel, evaluateResult, makeCard, makeCards }