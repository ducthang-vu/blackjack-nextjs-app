import React, { useEffect, useState } from 'react'
import { isSoundOn, setSoundOn, onSoundChange } from '../utils/sound'

/** Header button that turns the game sounds on or off (off by default, remembered). */
const SoundToggle = (): React.JSX.Element => {
    // Off on the server and the first client render; read the saved choice after mount.
    const [on, setOn] = useState(false)
    useEffect(() => {
        setOn(isSoundOn())
        return onSoundChange(setOn)
    }, [])

    return (
        <button
            type="button"
            className="sound"
            aria-pressed={on}
            aria-label={on ? 'Sound on' : 'Sound off'}
            title={on ? 'Sound on' : 'Sound off'}
            onClick={() => setSoundOn(!on)}
        >
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
                {on
                    ? <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                    : <path d="M16 9l5 6M21 9l-5 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />}
            </svg>
            <style jsx>{`
                .sound {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    flex: none;
                    width: 32px;
                    height: 32px;
                    margin-left: var(--space-1);
                    border-radius: var(--radius-small);
                    border: 1px solid var(--border);
                    background: var(--surface);
                    color: var(--text-muted);
                    cursor: pointer;
                }

                .sound:hover {
                    color: var(--text);
                }

                .sound[aria-pressed='true'] {
                    color: var(--accent);
                }
            `}</style>
        </button>
    )
}

export default SoundToggle
