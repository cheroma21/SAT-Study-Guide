// Which app this build is. The original is 'aula'. 'sat' is the modified version, with its own name, icon and
// course (see EDITIONS.md). AULA_EDITION picks one at build time and scripts/build/edition.ts applies its name and mark.
declare const __AULA_EDITION__: string
export type EditionId = 'aula' | 'sat'
export interface Edition { id: EditionId; name: string; test: string; tutor: string }

const EDITIONS: Record<EditionId, Edition> = {
  aula: { id: 'aula', name: '', test: '', tutor: '' },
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
