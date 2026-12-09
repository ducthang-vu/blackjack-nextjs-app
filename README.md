# blackjack-next-app
This is a Next.js and Redux application which implementes the most famous game of Blackjack.

## Use
Try the application [here](https://blackjack-nextjs-app.vercel.app/).


Alternatively you can download the repository, then run the development server (requires Node.js 20.9 or later):

```bash
npm install

npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Tests
Every pull request runs the checks in `.github/workflows/ci.yml`. To run them locally:

```bash
npm run typecheck
```

```bash
npm run test:coverage
```

```bash
npm run build && npm run e2e
```

- **Unit and component tests** (Jest and React Testing Library, in `tests/`) must keep 100% coverage of lines, branches, statements and functions; the run fails otherwise.
- **End-to-end tests** (Playwright, in `e2e/`) play real hands in Chromium at desktop and phone sizes. They stack the shoe by controlling the random numbers the shuffle uses, so every hand is known in advance. The first time, install the browser with `npx playwright install chromium`.
