# Numera and Lodestar

Two study apps from one codebase, based on [Aula](https://github.com/luumlabs/aula) 0.3.11 by Luum Labs.
**Numera** is for MathCounts, **Lodestar** is for the digital SAT. Both run in a browser with nothing to install.

```
npm ci --ignore-scripts        # no Electron download needed
npm run web                    # builds dist/mathcounts and dist/sat
npm run web -- sat             # builds one
npm run web:preview            # serves dist/ on http://localhost:4173/sat/ and /mathcounts/
npx vitest run src/engine/contest   # re-solves every problem type and plays every round
npm run typecheck
```

## What is ours

| Part | Where |
| --- | --- |
| Problem generators (52 MathCounts, 33 SAT math) | `src/engine/contest/` |
| Course content, written as scripts | `scripts/courses/` → `resources/editions/` (generated: do not edit by hand) |
| Timed rounds, locked parts, adaptive second module | `blueprint.rounds` in `src/shared/schema/pack.ts`, `src/engine/study/exam.ts`, `src/renderer/src/screens/study/exam/` |
| Names, marks, tutor instructions | `src/shared/edition.ts`, `scripts/build/edition.ts`, `editions/`, `src/main/services/assistant/prompts.ts` |
| Web version | `src/web/`, `vite.web.config.ts`, `scripts/web.sh` |

`AULA_EDITION=mathcounts|sat` picks the app at build time. The build replaces the word "Aula" in the source with the app's
name, so write "Aula" in shared texts; use `BASED_ON` for the credit.

## How the web version works

Aula's own backend (`src/main/services`, `src/main/electron/handlers`) runs inside the page. `vite.web.config.ts` swaps Node
and Electron for the small stand-ins in `src/web/shims/`. Files live in memory; `src/web/boot.ts` loads the course that comes
with the app, puts the student's saved files over it, and saves each change.

- On claude.ai (as an artifact): work is saved in the artifact's database, private to each person, and the tutor uses the
  person's own Claude account.
- Anywhere else: work is saved in that browser (IndexedDB), and the tutor needs an API key entered in Settings.

`api.web` in the interface is `'account'`, `'browser'` or `null` (desktop). Use it to hide what a page cannot do. Hidden now:
linked devices, school platforms, automations and reminders, web search, adding a web link, local models, updates.

## Adding problems

1. A generator goes in `mathcounts.ts` or `satMath.ts`; an independent solver for it goes in `contest.test.ts`.
2. A lesson, fixed problem or flashcard goes in `scripts/courses/*.mjs`. Then run `sh scripts/courses/build.sh`.
3. Write original problems. Do not copy past competition or College Board questions, and do not predict a scaled SAT score.

## License

GNU AGPL v3, like the original. Keep `LICENSE.md` and `NOTICE.md`. A modified version may not be called Aula or use its logo,
and must offer its source to anyone who uses it: each build carries `source.tar.gz`, linked in Settings → About.
The upstream desktop packaging is still in the tree but unused. Its workflows are in `.github/upstream-workflows/`.
