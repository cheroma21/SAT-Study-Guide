# Lodestar

A study app for the **digital SAT**. It runs in any browser, with no server and nothing to install, and keeps the work in a
private GitHub repository.

- Short lessons, then problems with new numbers every time and an answer checked on the spot
- Spaced review of what you miss, and flashcards
- Full timed modules, with a math module 2 that adapts to module 1
- A tutor chat, a calculator, a grapher, handwriting, a calendar and statistics

## Set it up (once)

**The site.** GitHub Pages serves the app for free.

1. In this repository: **Settings → Pages → Source: GitHub Actions**.
2. Merge to `main`. The `web` workflow tests, builds and publishes.
3. Open `https://<user>.github.io/<repository>/`.

**The notebook.** This is a second repository, a private one, for the work.

1. Create a [private repository](https://github.com/new?name=sat-study-notebook&visibility=private), for example
   `sat-study-notebook`. It can be empty.
2. Create a [fine-grained token](https://github.com/settings/personal-access-tokens/new): **Only select repositories** → that
   repository, and **Contents: Read and write**. Nothing else.
3. In the app: **Settings → Privacy and data → Save to GitHub**. Enter `<user>/sat-study-notebook` and the token.

In each new browser, only the last step is needed: the work appears.

The notebook is separate because this repository is public if Pages is used on a free plan, and because a token that could write
here could also change the app.

## What is in the notebook

| File | What |
| --- | --- |
| `missed-questions.md` | Each missed question, with your answer, the correct one, the solution and the next review |
| `schedule.md` | The calendar for the next 60 days, coming reviews, practice done and timed rounds |
| `data/` | The app's own files: progress, calendar, settings, chats. Change them in the app, not here |

The two notes are written again on every save, so edits made to them on GitHub are lost. Each save is a commit, about 20 seconds
after you stop working and at least every two minutes while you work. Earlier versions are in the history.

## Good to know

- The app also keeps the work in the browser, so it opens and saves without a connection and commits later.
- If two devices were used at the same time, both sets of answers are kept.
- The token and any AI key are kept unencrypted in that browser, and are never committed. Other pages of the same
  `<user>.github.io` address could read them. Do not enter them on a shared computer.
- A token expires on the date you chose. The app then says so; create a new one and connect again. Nothing is lost.
- The tutor chat needs an AI provider's API key, entered in Settings. Everything else works without one.
- Without GitHub connected, the work is only in that browser, which can clear it. **Save a backup** in Settings makes a file.

Any other static host works too: run `npm ci --ignore-scripts && npm run web` and upload `dist/sat/`.
Build, layout and license notes are in [EDITIONS.md](EDITIONS.md).

Based on [Aula](https://github.com/luumlabs/aula) 0.3.11 by Luum Labs (its original README: [docs/AULA_README.md](docs/AULA_README.md)).
Not made or endorsed by Luum Labs. SAT is a trademark of its owner, who is not involved in this project.
License: `AGPL-3.0-only`. Names and logos: [NOTICE.md](NOTICE.md).
