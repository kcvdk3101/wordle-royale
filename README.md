# Wordle Royale

A zero-dependency Wordle web game wrapped in a sunlit, tactile tabletop betting experience.

**Play live:** https://kcvdk3101.github.io/wordle-royale/

## Screenshot

![Wordle Royale gameplay demo](assets/demo.gif)

## Features

- Classic 5-letter Wordle rules (accurate duplicate-letter evaluation & keyboard state priority)
- Built-in dictionary of **520** curated answer words and **8,528** valid 5-letter guesses
- Chip betting (`50`, `100`, `250`, `ALL IN`) that locks on your first valid guess
- Row payout multipliers: `10×` (Row 1), `5×`, `3×`, `2×`, `1.5×`, `1.2×` (Row 6)
- Free `Reload +500` buy-in when your bankroll hits `0`
- Local progress persistence (`localStorage`), synthesized Web Audio sound effects, responsive desktop & mobile layout
- Zero external dependencies — works directly on GitHub Pages, via `npm start`, or by opening `index.html`

## Local Development

```bash
npm start   # Serves the game at http://localhost:3000
npm test    # Runs unit & integration tests with node:test
```

## Deployment

Pushing to `main` runs the automated GitHub Actions workflow in `.github/workflows/deploy.yml`, which executes `npm test` and deploys the static site to GitHub Pages.
