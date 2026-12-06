# HHA Midterm Prep

A static React + TypeScript + Vite study app for Chapters 1–7. [Open the study app](https://jfebz.github.io/hha-midterm-prep/).

## Features

- 136 original practice questions, exactly 35 Rapid Review questions, seven chapter sessions.
- Balanced 25/50/100-question mock midterms, mistake review and resumable full practice.
- Stable answer IDs with shuffled questions/options; immediate learning feedback or deferred exam feedback.
- Versioned local progress, two-presentation mastery, session history and confirmed reset.
- Native English read-aloud with speed controls, dark mode, larger text, reduced-motion support, keyboard focus and responsive layouts.
- No login, backend, analytics, paid API, external fonts or remote image requests.

## Run locally

Requires Node.js 22+.

```sh
npm ci
npm run dev
```

## Verify

```sh
npm run validate
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:browser
```

The committed JSON is an exact copy of the supplied question bank. No source PDF or workbook photos are published. The PDF was used locally as a reference; all 136 question texts matched it after whitespace normalization.

## Deployment

The `main` branch runs all checks, builds with `/hha-midterm-prep/` as the Vite base, and deploys via GitHub Actions to GitHub Pages. Hash navigation allows refresh and direct links without server rewrites.

## Practical limits

Progress stays in this browser on this device. Clearing site data removes it. Only one unfinished session is retained; choosing a new study session replaces it. Elapsed time includes pauses. Speech support and installed English voices depend on the browser; speech is hidden when unavailable. This is independent practice, not an official answer key or a guarantee of an exam result. Supplied clinical content is preserved rather than independently medically reviewed.
