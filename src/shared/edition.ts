// Which app this build is. The original is 'aula'. The other two are modified versions with their own name, icon and
// course (see EDITIONS.md). AULA_EDITION picks one at build time and scripts/build/edition.ts applies its name and mark.
declare const __AULA_EDITION__: string
export type EditionId = 'aula' | 'mathcounts' | 'sat'
export interface Edition { id: EditionId; name: string; test: string; tutor: string }

const EDITIONS: Record<EditionId, Edition> = {
  aula: { id: 'aula', name: '', test: '', tutor: '' },
  mathcounts: {
    id: 'mathcounts', name: 'Numera', test: 'MathCounts',
    tutor: 'This app is dedicated to MathCounts, the middle school math competition. The student is usually 11 to 14, so keep explanations short and concrete. Rounds: Sprint (30 problems, 40 minutes, no calculator), Target (4 pairs, 6 minutes a pair, calculator), Team (10 problems, 20 minutes, calculator) and Countdown (up to 45 seconds a problem, no calculator). Answers must be exact and in simplest form. After a correct answer, show a faster method if there is one. Write original problems, and never present one as a past competition problem.'
  },
  sat: {
    id: 'sat', name: 'Lodestar', test: 'the SAT',
    tutor: 'This app is dedicated to the digital SAT. Reading and Writing: two 32-minute modules of 27 questions, one short passage each. Math: two 35-minute modules of 22 questions with a calculator allowed throughout. For a multiple-choice question, explain why each wrong choice is tempting and wrong. Point out timing when it matters. Write original questions, and never present one as an official College Board question. Do not predict a scaled score: these questions are not calibrated.'
  }
}
const id = typeof __AULA_EDITION__ !== 'undefined' ? __AULA_EDITION__ : 'aula'
export const EDITION: Edition = EDITIONS[(id in EDITIONS ? id : 'aula') as EditionId]
export const isEdition = EDITION.id !== 'aula'
/** The original's name, written so that the build does not rename it. */
export const ORIGINAL = 'Au' + 'la'
export const BASED_ON = `Based on ${ORIGINAL} 0.3.11 by Luum Labs, modified in December 2026. Not made or endorsed by Luum Labs.`
