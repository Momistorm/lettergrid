# Lettergrid

A daily five-letter word game built with Angular. One self-contained app: no
backend, no accounts. Progress and statistics stay in the browser.

## Development

```sh
npm ci
npm start                    # http://localhost:4200
npm test -- --watch=false
npm run build:pages          # Output in dist/lettergrid/browser
```

## Deployment

Every push to `main` runs the tests and the build, then deploys to GitHub Pages
(`.github/workflows/ci-cd.yml`). Pull requests are tested but not deployed.
The repository needs **Settings > Pages > Source: GitHub Actions**.

## Structure

- `src/app/game/logic.ts`: rules and choice of the daily word
- `src/app/game/game-store.ts`: game state, storage and statistics
- `src/app/app.*`: user interface
- `src/app/game/words.ts`: word lists, see `THIRD_PARTY_NOTICES.md`

Because there is no backend, the solutions are part of the downloaded code.
