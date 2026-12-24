// Seeded problem generators for contest and test prep. A template with a `generator` field is not filled in by the
// {{…}} substitution: its seed goes to one of these functions, which draws the numbers and computes the answer.
import type { JSONObject } from '@engine/base/json'

export type Track = 'mc' | 'sat'
export type Topic = 'nt' | 'ct' | 'pr' | 'al' | 'ge' | 'sq' | 'rt' | 'sa' | 'sb' | 'sc' | 'sd'

export interface Rng { f(): number; i(lo: number, hi: number): number; p<T>(a: readonly T[]): T; sh<T>(a: readonly T[]): T[] }

/** Text uses ~x^2~ for math. `ch[0]` is the right choice. `a` is calculator syntax, `t` the same answer in TeX. */
export interface RawProblem {
  v: Record<string, unknown>
  q: string
  a?: string
  t?: string
  ch?: string[]
  unit?: string
  hint: string
  sol: string
  fig?: Record<string, unknown>
}
export interface Generator { id: string; track: Track; topic: Topic; level: 1 | 2 | 3; fn: (r: Rng) => RawProblem }

export const GENERATORS: Record<string, Generator> = {}
export function gen(id: string, track: Track, topic: Topic, level: 1 | 2 | 3, fn: (r: Rng) => RawProblem): void { GENERATORS[id] = { id, track, topic, level, fn } }

export const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a))
export const lcm = (a: number, b: number): number => (a / gcd(a, b)) * b
export const fact = (n: number): number => (n < 2 ? 1 : n * fact(n - 1))
export const C = (n: number, k: number): number => { if (k < 0 || k > n) return 0; let x = 1; for (let i = 1; i <= k; i++) x = (x * (n - k + i)) / i; return Math.round(x) }

export function rng(seed: number): Rng {
  let a = seed >>> 0
  const f = (): number => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  f()
  return {
    f,
    i: (lo, hi) => lo + Math.floor(f() * (hi - lo + 1)),
    p: (x) => x[Math.floor(f() * x.length)],
    sh: (x) => { const o = x.slice(); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [o[i], o[j]] = [o[j], o[i]] } return o }
  }
}

export interface Typed { a: string; t: string }
/** Fraction in lowest terms. */
export function fr(n: number, d: number): Typed {
  if (d < 0) { n = -n; d = -d }
  const g = gcd(n, d) || 1; n /= g; d /= g
  return d === 1 ? { a: `${n}`, t: `${n}` } : { a: `${n}/${d}`, t: `${n < 0 ? '-' : ''}\\frac{${Math.abs(n)}}{${d}}` }
}
/** k√n in simplest radical form. */
export function rt(n: number, k = 1): Typed {
  let o = k, m = n
  for (let i = Math.floor(Math.sqrt(m)); i > 1; i--) if (m % (i * i) === 0) { o *= i; m /= i * i; break }
  if (m === 1) return { a: `${o}`, t: `${o}` }
  return { a: `${o === 1 ? '' : `${o}*`}sqrt(${m})`, t: `${o === 1 ? '' : o}\\sqrt{${m}}` }
}
export const sg = (n: number): string => (n < 0 ? `- ${-n}` : `+ ${n}`)
export const co = (n: number, x: string): string => (n === 1 ? x : n === -1 ? `-${x}` : `${n}${x}`)
export const sco = (n: number, x: string): string => (n < 0 ? `- ${co(-n, x)}` : `+ ${co(n, x)}`)

/** ~x~ becomes $x$, and a plain dollar sign is escaped. */
export const toMarkdown = (s: string): string => s.split('~').map((p, i) => (i % 2 ? `$${p}$` : p.replace(/\$/g, '\\$').replace(/\n/g, '\n\n'))).join('')

/** Decimal answers the SAT accepts: rounded or cut off, filling the five-character box. */
function satDecimals(a: string): string[] {
  const m = /^(-?)(\d+)\/(\d+)$/.exec(a)
  if (!m) return []
  const v = Number(m[2]) / Number(m[3])
  if (Number.isInteger(v * 1e4)) return []
  const out = new Set<string>()
  for (const p of v < 1 ? [3, 4] : v < 10 ? [3] : [2]) for (const x of [Math.round(v * 10 ** p), Math.trunc(v * 10 ** p)]) out.add(m[1] + (x / 10 ** p).toFixed(p))
  return [...out]
}

/** The problem as the JSON of a course exercise (decoded by the caller with the usual tolerant decoder). */
export function problemJSON(id: string, seed: bigint): JSONObject | undefined {
  const g = GENERATORS[id]
  if (!g) return undefined
  const p = g.fn(rng(Number(BigInt.asUintN(32, seed ^ (seed >> 32n)))))
  const prompt: unknown[] = [{ id: 'q', type: 'text', md: toMarkdown(p.q) }]
  if (p.fig) prompt.push({ id: 'f', ...p.fig })
  const a = p.a ?? ''
  const answer = p.ch
    ? { kind: 'choice', shuffle: true, options: p.ch.map((c, i) => ({ id: 'abcd'[i], md: toMarkdown(c), correct: i === 0 })) }
    : { kind: 'numeric', value: a, form: g.track === 'mc' && /^-?\d+\/\d+$/.test(a) ? 'reducedFraction' : 'any', alternatives: g.track === 'sat' ? satDecimals(a) : [], ...(p.unit ? { suffix: p.unit } : {}) }
  return { level: g.level, prompt, answer, hints: [toMarkdown(p.hint)], solution: [{ id: 's', type: 'text', md: toMarkdown(p.sol) }], wrongs: [], points: 1, tags: [id] } as unknown as JSONObject
}
