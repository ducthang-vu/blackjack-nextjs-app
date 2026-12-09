import React, { useEffect, useState } from 'react'
import { THEMES, Theme, readStoredTheme, applyTheme } from '../utils/theme'

const labels: Record<Theme, string> = {
    system: 'System',
    light: 'Light',
    dark: 'Dark',
}

/** The theme after `theme`: System → Light → Dark → System. */
const nextTheme = (theme: Theme): Theme => THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length]

const icons: Record<Theme, React.JSX.Element> = {
    // Half light, half dark: follow the system setting.
    system: <>
        <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" />
    </>,
    light: <>
        <circle cx="12" cy="12" r="4" fill="currentColor" />
        <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"
            fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </>,
    dark: <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" fill="currentColor" />,
}

/** Header button that cycles the colour theme (System, Light, Dark); the choice is remembered. */
const ThemeToggle = (): React.JSX.Element => {
    // Start with 'system' so server and first client render match; sync from storage after mount.
    const [theme, setTheme] = useState<Theme>('system')

    useEffect(() => {
        setTheme(readStoredTheme())
    }, [])

    const onClick = (): void => {
        const next = nextTheme(theme)
        setTheme(next)
        applyTheme(next)
    }

    const label = `Theme: ${labels[theme]}`
    return (
        <button
            type="button"
            className="theme"
            aria-label={label}
            title={`${label} (switch to ${labels[nextTheme(theme)]})`}
            onClick={onClick}
        >
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">{icons[theme]}</svg>
            <style jsx>{`
                .theme {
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

                .theme:hover {
                    color: var(--text);
                }
            `}</style>
        </button>
    )
}

export default ThemeToggle
export { nextTheme }
