# Numera and Lodestar

Study apps for **MathCounts** (Numera) and the **digital SAT** (Lodestar). They run in a browser, with nothing to install.

- Short lessons, then problems with new numbers every time and an answer checked on the spot
- Spaced review of what you miss, and flashcards
- Timed rounds: Sprint, Target, Team and Countdown; or full SAT modules, with a math module 2 that adapts to module 1
- A tutor chat, a calculator, a grapher, handwriting, a calendar and statistics

## Put it online (no server)

The apps are static files: the whole program runs in the visitor's browser. GitHub Pages serves them for free.

1. In the repository: **Settings → Pages → Source: GitHub Actions** (once).
2. Merge to `main`. The `web` workflow tests, builds and publishes.
3. Open `https://<user>.github.io/<repository>/`, and use the browser's **Install app** or **Add to Home Screen**.

Any other static host works too: run `npm ci --ignore-scripts && npm run web` and upload `dist/`.

## Where the work is kept

In the browser, on that device. It survives closing the tab, restarting and new versions of the site, and the apps open without a connection.

- **It does not sync.** To move to another device or browser: Settings → Privacy and data → **Save a backup**, then **Restore a backup** there.
- **Browsers can clear it**, when space is low or when the site data is cleared. Safari also clears it after about 7 days of browsing without visiting the site, unless the app is on the Home Screen. Install the app and save a backup now and then.
- On an iPhone or iPad, add it to the Home Screen **before** starting: the installed app does not see the work done in Safari.
- Two students on one computer need two browser profiles.
- The tutor chat needs an AI provider's API key, entered in Settings. It is kept unencrypted in that browser, where other pages of the same `<user>.github.io` address could read it. Everything else works without a key.

Build, layout and license notes are in [EDITIONS.md](EDITIONS.md).

Based on [Aula](https://github.com/luumlabs/aula) 0.3.11 by Luum Labs (its original README: [docs/AULA_README.md](docs/AULA_README.md)).
Not made or endorsed by Luum Labs. MathCounts and SAT are trademarks of their owners, who are not involved in this project.
License: `AGPL-3.0-only`. Names and logos: [NOTICE.md](NOTICE.md).
