# Lodestar

A study app for the digital SAT, based on [Aula](https://github.com/luumlabs/aula) 0.3.11 by Luum Labs.
It runs in a browser with nothing to install.

```
npm ci --ignore-scripts        # no Electron download needed
npm run web                    # builds dist/sat
npm run web:preview            # serves it on http://localhost:4173/
npx vitest run src/engine/contest src/web   # re-solves every problem type, plays every round, checks backups and sync
npm run typecheck
```

## What is ours

| Part | Where |
| --- | --- |
| Problem generators (33 for SAT math) | `src/engine/contest/` |
| Course content, written as scripts | `scripts/courses/` → `resources/editions/` (generated: do not edit by hand) |
| Timed rounds, locked parts, adaptive second module | `blueprint.rounds` in `src/shared/schema/pack.ts`, `src/engine/study/exam.ts`, `src/renderer/src/screens/study/exam/` |
| Names, marks, tutor instructions | `src/shared/edition.ts`, `scripts/build/edition.ts`, `editions/`, `src/main/services/assistant/prompts.ts` |
| Web version | `src/web/`, `vite.web.config.ts`, `scripts/web.sh` |

`AULA_EDITION=sat` sets the edition at build time. The build replaces the word "Aula" in the source with the app's
name, so write "Aula" in shared texts; use `BASED_ON` for the credit.

## How the web version works

Aula's own backend (`src/main/services`, `src/main/electron/handlers`) runs inside the page. `vite.web.config.ts` swaps Node
and Electron for the small stand-ins in `src/web/shims/`. Files live in memory; `src/web/boot.ts` loads the course that comes
with the app, puts the student's saved files over it, and saves each change.

- On claude.ai (as an artifact): work is saved in the artifact's database, private to each person, and the tutor uses the
  person's own Claude account.
- Anywhere else: work is saved in that browser (IndexedDB) and, if connected, in a private GitHub repository, and the tutor needs an API key entered in Settings.

On a website, these also apply:

- `tab.ts`: one tab at a time. Each page holds its own copy of the files, so two would overwrite each other. A second tab offers to
  take over, and the first saves and stops.
- `backup.ts`, `protect.ts`: a backup file (never with API keys), and asking the browser not to clear the storage.
- `offline.ts`, `scripts/build/offline.mjs`: a service worker keeps one whole version of the app on the device. A new version
  downloads in the background and starts the next time the app is opened.
- `sync.ts`: keeps the work in the student's GitHub repository. The browser's copy stays the working one.
  - `github.ts` makes the API calls, straight from the page. `merge.ts` joins the work of two devices. `report.ts` writes the
    notes for reading. `fakeGitHub.ts` is the GitHub used by the tests.
  - The browser remembers the last commit that both sides matched. What differs from it here goes out, what differs there comes
    in, and what differs in both is merged. A commit never replaces one that this browser has not seen.
  - The open app holds its files in memory, so work that arrives while it is open needs a reload.
  - A new kind of list or total in the student's files may need a rule in `merge.ts`.

For a claude.ai artifact, build with `STABLE_NAMES=1 npm run web`, so that the file names stay the same between builds. Do not
use that for a website: browsers could mix cached files of two versions.

`api.web` in the interface is `'account'`, `'browser'` or `null` (desktop). Use it to hide what a page cannot do. Hidden now:
linked devices, school platforms, automations and reminders, web search, adding a web link, local models, updates.

## Adding problems

1. A generator goes in `satMath.ts`; an independent solver for it goes in `contest.test.ts`.
2. A lesson, fixed problem or flashcard goes in `scripts/courses/*.mjs`. Then run `sh scripts/courses/build.sh`.
3. Write original problems. Do not copy College Board questions, and do not predict a scaled SAT score.

## License

GNU AGPL v3, like the original. Keep `LICENSE.md` and `NOTICE.md`. A modified version may not be called Aula or use its logo,
and must offer its source to anyone who uses it: each build carries `source.tar.gz`, linked in Settings → About.
The upstream desktop packaging is still in the tree but unused. Its workflows and Dependabot settings are in `.github/upstream-workflows/`.
