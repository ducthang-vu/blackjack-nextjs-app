import React from 'react'

const GITHUB_URL = 'https://github.com/ducthang-vu'
const LINKEDIN_URL = 'https://www.linkedin.com/in/ducthangvu/'

/** The GitHub mark (Octicons "mark-github", MIT licence), drawn in the text colour. */
const GitHubMark = (): React.JSX.Element => (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
        <path
            fill="currentColor"
            d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"
        />
    </svg>
)

/** The LinkedIn logo (Simple Icons, CC0), drawn in the text colour. */
const LinkedInMark = (): React.JSX.Element => (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false">
        <path
            fill="currentColor"
            d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"
        />
    </svg>
)

const MainFooter = (): React.JSX.Element => (
    <footer className="footer">
        <span>Made by Thang, 09/2020</span>
        <span className="separator" aria-hidden="true">·</span>
        <a className="social" href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
            <GitHubMark />
            <span>GitHub</span>
        </a>
        <span className="separator" aria-hidden="true">·</span>
        <a className="social" href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer">
            <LinkedInMark />
            <span>LinkedIn</span>
        </a>
        <style jsx>{`
            .footer {
                padding: var(--space-4);
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                justify-content: center;
                gap: var(--space-2);
                font-size: 13px;
                color: var(--text-muted);
            }

            .social {
                display: inline-flex;
                align-items: center;
                gap: 5px;
                color: inherit;
                text-decoration: none;
            }

            .social:hover {
                color: var(--text);
                text-decoration: underline;
            }
        `}</style>
    </footer>
)

export default MainFooter
