import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { decodePack, decodeProgress, decodeSkill } from '@shared/schema'
import { ExamBuilder } from '@engine/study/exam'

describe.each(['mathcounts/mathcounts', 'sat/sat'])('%s rounds', (dir) => {
  const root = `resources/editions/${dir}`
  const pack = decodePack(JSON.parse(readFileSync(`${root}/pack.json`, 'utf8')))
  const skills = Object.fromEntries(readdirSync(`${root}/skills`).map((f) => { const s = decodeSkill(JSON.parse(readFileSync(`${root}/skills/${f}`, 'utf8'))); return [s.id, s] }))
  it.each(pack.blueprint!.rounds!.map((r) => [r.id, r] as const))('%s: full length, and no type repeats while others are free', (id, round) => {
    const want = round.segments.reduce((a, g) => a + [...g.sections, ...(g.harder ?? [])].reduce((b, s) => b + s.count, 0), 0)
    for (let seed = 1; seed <= 25; seed++) {
      const { run } = ExamBuilder.build(pack, skills, decodeProgress({}), { roundId: id, seed: BigInt(seed) })!
      expect(run.items.length).toBe(want)
      const uses = new Map<string, number>()
      for (const x of run.items) uses.set(x.templateID ?? x.exerciseID, (uses.get(x.templateID ?? x.exerciseID) ?? 0) + 1)
      expect(Math.max(...uses.values())).toBeLessThanOrEqual(want <= 30 ? 1 : 2)
    }
  })
})
