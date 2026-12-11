import React from 'react'

/** Each chip value's colour, as on a casino table. */
const CHIP_COLOURS: Record<number, string> = {
    10: '#2563eb', // blue
    50: '#dc2626', // red
    100: '#1f2937', // black
    500: '#7c3aed', // purple
}

/** One chip: a coloured disc with white edge marks and its value in the middle. Purely visual. */
const Chip = ({ value }: { value: number }): React.JSX.Element => (
    <span className="chip" style={{ '--chip-colour': CHIP_COLOURS[value] } as React.CSSProperties} aria-hidden="true">
        <span className="chip__value">{value}</span>
        <style jsx>{`
            .chip {
                position: relative;
                display: grid;
                place-items: center;
                width: var(--chip-size, 44px);
                height: var(--chip-size, 44px);
                border-radius: 50%;
                /* Six white edge marks around the rim, as on real chips. */
                background:
                    radial-gradient(circle, var(--chip-colour) 0 52%, transparent 53%),
                    repeating-conic-gradient(var(--chip-colour) 0 30deg, #fff 30deg 45deg, var(--chip-colour) 45deg 60deg);
                box-shadow: 0 1px 0 rgba(0, 0, 0, 0.35), 0 2px 4px rgba(0, 0, 0, 0.25);
            }

            .chip__value {
                display: grid;
                place-items: center;
                width: 64%;
                height: 64%;
                border-radius: 50%;
                border: 1.5px dashed rgba(255, 255, 255, 0.7);
                color: #fff;
                font-size: calc(var(--chip-size, 44px) * 0.3);
                font-weight: 700;
                line-height: 1;
                font-variant-numeric: tabular-nums;
            }
        `}</style>
    </span>
)

export default Chip
export { CHIP_COLOURS }
