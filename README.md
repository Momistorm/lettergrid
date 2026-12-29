# Lettergrid

A word riddle for an escape room, built with Angular. The player guesses several
words one after another and gets a password at the end. After six misses, the same
word starts over. Progress stays in the browser.

To change the words or the password, edit `src/app/riddle.ts`.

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

- `src/app/riddle.ts`: words and password
- `src/app/game/logic.ts`: marking of guesses
- `src/app/game/game-store.ts`: game state and storage
- `src/app/app.*`: user interface
