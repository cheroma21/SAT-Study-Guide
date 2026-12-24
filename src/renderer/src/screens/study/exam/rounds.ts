// Which round (Sprint, Target, a full test…) the student picked, and the text that describes it.
import { create } from 'zustand'
import type { ExamRound, ExamRun, Exercise } from '@shared/schema'
import { snapshotInput, type AnswerInput } from '@renderer/exercises'

interface RoundChoice { picked: Record<string, string>; pick: (packId: string, roundId: string) => void }
export const useRoundChoice = create<RoundChoice>((set) => ({ picked: {}, pick: (packId, roundId) => set((s) => ({ picked: { ...s.picked, [packId]: roundId } })) }))

export const roundQuestions = (r: ExamRound): number => r.segments.reduce((a, g) => a + g.sections.reduce((b, s) => b + s.count, 0), 0)
export const roundPoints = (r: ExamRound): number => r.segments.reduce((a, g) => a + g.sections.reduce((b, s) => b + s.count * s.pointsEach, 0), 0)
export const roundMinutes = (r: ExamRound): number => Math.round((r.segments.reduce((a, g) => a + g.seconds, 0) / 60) * 10) / 10

/** What was answered in each question, as grading input. */
export function inputsOf(r: ExamRun, exercises: Record<string, Exercise>): Record<string, AnswerInput> {
  const inputs: Record<string, AnswerInput> = {}
  for (const it of r.items) {
    const ex = exercises[it.exerciseID]
    if (ex && it.answer !== undefined && it.answer !== null) inputs[it.exerciseID] = snapshotInput(ex, it.answer)
  }
  return inputs
}

/** An undecided adaptive part carries both versions; the student will only see one of them. */
export const questionsIn = (r: ExamRun): ExamRun['items'] => r.items.filter((x) => x.variant !== 'harder' || !r.items.some((y) => y.variant === 'base' && y.segment === x.segment))
