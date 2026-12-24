// Builds the bundled courses in Aula's on-disk format: resources/editions/<edition>/<course>/{pack.json, skills/*.json}.
//   npx esbuild … && node (see scripts/courses/build.sh)
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { GENERATORS, problemJSON } from '@engine/contest'
import { decodePack, decodeSkill, encodePack, encodeSkill, skillCounts, type Skill } from '@shared/schema'
import { course as mathcounts } from './mathcounts.mjs'
import { course as sat } from './sat.mjs'
import { RW } from './readingWriting.mjs'

/* eslint-disable @typescript-eslint/no-explicit-any */
// blocks without an id get a random one: seeded here, so that building twice gives the same files
let seed = 20261224
Object.defineProperty(globalThis.crypto, 'getRandomValues', { value: <T extends ArrayLike<number>>(a: T): T => { for (let i = 0; i < a.length; i++) { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; (a as unknown as number[])[i] = seed >>> 8 } return a } })
const CREATED = '2026-12-24T12:00:00.000Z'
const paras = (s: string): string => s.replace(/\\\$|\$/g, (m) => (m === '\\$' ? m : m)).replace(/\n/g, '\n\n')
/** Passages are plain text: a dollar sign there is money. */
const passage = (s: string): string => paras(s.replace(/\$/g, '\\$').replace(/__([^_].*?)__(?!_)/g, '**$1**').replace(/_{6}/g, '\\_\\_\\_\\_\\_\\_').replace(/^• /gm, '- ')).replace(/\n\n- /g, '\n- ')

const question = (id: string, skill: string, row: any[]): any => {
  const [, level, p, q, c, sol, hint] = row
  return {
    id, skill, level, prompt: [{ id: 'p', type: 'text', md: passage(p) }, { id: 'q', type: 'text', md: `**${q.replace('underlined', 'bold')}**` }],
    answer: { kind: 'choice', shuffle: true, options: c.map((md: string, i: number) => ({ id: 'abcd'[i], md: passage(md), correct: i === 0 })) },
    hints: [hint], solution: [{ id: 's', type: 'text', md: passage(sol) }], wrongs: [], points: 1, tags: [id], estimatedSeconds: 70
  }
}

function build(edition: string, c: any): void {
  const root = join('resources/editions', edition, c.id)
  rmSync(root, { recursive: true, force: true })
  mkdirSync(join(root, 'skills'), { recursive: true })
  const skills: Skill[] = c.skills.map((k: any) => {
    const p = k.id
    const exercises: any[] = [], templates: any[] = []
    if (k.gens) {
      // a few fixed problems for the lesson, and one endless template per generator
      const order = [...k.gens].sort((a: string, b: string) => GENERATORS[a].level - GENERATORS[b].level)
      for (let i = 0; exercises.length < 8; i++) {
        const g = order[i % order.length], made = problemJSON(g, BigInt(7001 + i * 97))!
        if (exercises.some((e) => e.prompt[0].md === (made.prompt as any)[0].md)) continue
        exercises.push({ ...made, id: `${p}-e${exercises.length + 1}`, skill: p })
      }
      for (const g of k.gens) templates.push({ id: `${p}-${g.replace(/_/g, '-')}`, skill: p, level: GENERATORS[g].level, generator: g, vars: [], prompt: [{ id: 'q', type: 'text', md: 'New numbers every time.' }], answer: { kind: 'numeric', value: '0' }, tags: [g] })
    } else RW.filter((r: any[]) => r[0] === k.rw).forEach((r: any[], i: number) => exercises.push(question(`${p}-e${i + 1}`, p, r)))
    const easy = exercises.slice().sort((a, b) => a.level - b.level).slice(0, 4).map((e) => e.id)
    const lesson: any[] = [
      { type: 'text', md: `# ${k.title}\n\n${k.hook}` },
      { type: 'text', md: k.idea },
      { type: 'callout', kind: k.key[0], title: k.key[1], md: k.key[2] },
      ...(k.figure ? [k.figure] : []), ...(k.chart ? [k.chart] : []),
      ...(k.table ? [{ type: 'table', headers: k.table[0], rows: Array.isArray(k.table[1][0]) ? k.table[1] : k.table.slice(1) }] : []),
      ...k.ex.map(([problem, steps, answer]: any, i: number) => ({ type: 'example', title: i ? 'One step harder' : 'Worked example', problem, steps: steps.map((md: string) => ({ md })), answer })),
      ...(k.plot ? [k.plot] : []),
      ...(k.compare ? [{ type: 'compare', title: k.compare[0], leftTitle: k.compare[1], rightTitle: k.compare[2], rows: k.compare[3].map(([label, left, right]: string[]) => ({ label, left, right })) }] : []),
      { type: 'predict', question: k.predict[0], options: k.predict[1].map(([md, ok, why]: any) => ({ md, correct: !!ok, why })), explanation: k.predict[1].find((o: any) => o[1])[2] },
      { type: 'callout', kind: 'mistake', md: k.mistake },
      { type: 'spot', intro: k.spot[0], lines: k.spot[1], wrongIndex: k.spot[2], explanation: k.spot[3] },
      { type: 'tryit', title: 'Try it', exerciseIDs: easy },
      { type: 'callout', kind: 'examTip', md: k.tip },
      { type: 'recap', points: k.recap }
    ].map((b, i) => ({ id: `${p}-b${String(i + 1).padStart(2, '0')}`, ...b }))
    return decodeSkill({
      id: p, title: k.title, summary: k.sum, objectives: k.obj, prerequisites: [], lesson, exercises, templates,
      cards: k.cards.map(([front, back]: string[], i: number) => ({ id: `${p}-c${i + 1}`, skill: p, kind: 'basic', front, back, tags: [] })),
      decks: [], mistakes: [{ title: 'Watch out', wrong: k.spot[1][k.spot[2]], right: k.spot[3], why: k.mistake }], sources: [], status: 'ready', issues: [], revision: 1, updated: CREATED
    })
  })
  const ids = c.skills.map((k: any) => k.id)
  const rounds = c.rounds(ids)
  const pack = decodePack({
    schema: 1, id: c.id, title: c.title, subject: c.subject, language: 'en', icon: c.icon, hue: c.hue, created: CREATED, updated: CREATED, exam: c.exam, guidance: c.guidance, goalKind: 'entranceExam',
    units: c.units.map(([id, title, summary]: string[]) => ({ id, title, summary, skillIDs: c.skills.filter((k: any) => k.unit === id).map((k: any) => k.id) })),
    skills: c.skills.map((k: any, i: number) => ({ id: k.id, unit: k.unit, title: k.title, summary: k.sum, objectives: k.obj, prerequisites: [], weight: k.w, minutes: 25, order: i, status: 'ready', counts: skillCounts(skills[i]) })),
    blueprint: { durationMinutes: c.exam.durationMinutes, totalPoints: c.exam.totalPoints, sections: c.units.map(([id, title]: string[]) => ({ title, skillIDs: c.skills.filter((k: any) => k.unit === id).map((k: any) => k.id), count: 4, minLevel: 1, maxLevel: 3, pointsEach: 1 })), rounds },
    glossary: [], formulaSheet: c.formulas.map(([title, items]: any) => ({ title, items: items.map(([name, tex]: string[]) => ({ name, tex })) })), sources: [], generation: []
  })
  writeFileSync(join(root, 'pack.json'), JSON.stringify(encodePack(pack), null, 1))
  for (const s of skills) writeFileSync(join(root, 'skills', `${s.id}.json`), JSON.stringify(encodeSkill(s), null, 1))
  console.log(edition, skills.length, 'lessons,', skills.reduce((a, s) => a + s.exercises.length, 0), 'fixed problems,', skills.reduce((a, s) => a + s.templates.length, 0), 'endless problem types,', skills.reduce((a, s) => a + s.cards.length, 0), 'cards')
}
build('mathcounts', mathcounts)
build('sat', sat)
