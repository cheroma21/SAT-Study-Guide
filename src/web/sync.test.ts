import { readdirSync, readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { FakeGitHub } from './fakeGitHub'
import { blobId } from './github'
import { mergeFile, mergeJSON } from './merge'
import { courseFromFiles, missedQuestions, schedule } from './report'
import type { Files } from './storage'
import { Sync } from './sync'

const enc = (s: string): Uint8Array => new TextEncoder().encode(s), dec = (d?: Uint8Array | null): string | null => (d ? new TextDecoder().decode(d) : null)
const P = '/data/Packs/sat/progress.json'

/** One browser: what it has saved, and whether its open app was told to reload. */
class Device {
  files: Files = new Map(); base: string | null = null; config: string | null = null; frozen = false; renewed = 0
  sync: Sync
  constructor(readonly gh: FakeGitHub) { this.sync = this.make() }
  make(): Sync {
    const keep = (k: 'base' | 'config'): { get(): string | null; set(v: string | null): void } => ({ get: () => this[k], set: (v) => { this[k] = v } })
    return new Sync({
      store: { kind: 'browser', all: async () => new Map(this.files), save: async (c) => { for (const [p, d] of c) this.files.set(p, d) } },
      bundled: (p) => p === '/data/Packs/sat/pack.json', config: keep('config'), base: keep('base'), flush: async () => undefined,
      freeze: () => { this.frozen = true }, thaw: () => { this.frozen = false }, notes: async () => new Map([['schedule.md', '# Schedule']]), renew: () => { this.renewed++ }, send: this.gh.send
    })
  }
  put(path: string, x: unknown): void { this.files.set(path, enc(typeof x === 'string' ? x : JSON.stringify(x))) }
  get(path: string): any { const t = dec(this.files.get(path)); return t && JSON.parse(t) }
  connect(): Promise<void> { return this.sync.connect('https://github.com/me/notes.git', ' good ') }
  /** Closes the page and opens it again. */
  async reopen(): Promise<void> { this.sync.end(); this.sync = this.make(); this.frozen = false; await this.sync.open(AbortSignal.timeout(5000)) }
}
const pair = async (): Promise<[FakeGitHub, Device, Device]> => {
  const gh = new FakeGitHub(), a = new Device(gh), b = new Device(gh)
  a.put(P, { xp: 10, attempts: [{ id: 'one', date: '2026-12-01T10:00:00Z' }] })
  await a.connect(); await b.connect(); await b.reopen()
  return [gh, a, b]
}
const made: Device[] = []
afterEach(() => { for (const d of made) d.sync.end(); vi.restoreAllMocks() })
vi.spyOn(console, 'warn').mockImplementation(() => undefined)

describe('sync', () => {
  it('gives files the ids that git does', async () => { expect(await blobId(enc('hello\n'))).toBe('ce013625030ba8dba906f756967f9e9ca394464a') })
  it('starts an empty repository, and a second browser gets the work', async () => {
    const [gh, a, b] = await pair()
    expect(Object.keys(gh.files()).sort()).toEqual(['README.md', 'data/Packs/sat/progress.json', 'schedule.md'])
    expect(b.get(P)).toEqual(a.get(P))
    expect([a.renewed, b.renewed]).toEqual([0, 1])
  })
  it('makes no commit when nothing changed', async () => {
    const [gh, a] = await pair(), n = gh.commits.size
    await a.sync.run()
    expect(gh.commits.size).toBe(n)
  })
  it('keeps the answers of both devices when each worked without the other', async () => {
    const [gh, a, b] = await pair()
    a.put(P, { xp: 15, attempts: [{ id: 'one', date: '2026-12-01T10:00:00Z' }, { id: 'a', date: '2026-12-03T10:00:00Z' }] })
    b.put(P, { xp: 30, attempts: [{ id: 'one', date: '2026-12-01T10:00:00Z' }, { id: 'b', date: '2026-12-02T10:00:00Z' }] })
    await a.sync.run(); await b.sync.run()
    const both = JSON.parse(gh.text('data/Packs/sat/progress.json'))
    expect(both.xp).toBe(35)
    expect(both.attempts.map((x: { id: string }) => x.id)).toEqual(['one', 'b', 'a'])
    expect(b.get(P)).toEqual(both)
    expect(b.frozen && b.renewed === 2).toBe(true)
    await a.reopen(); await a.sync.run()
    expect(a.get(P)).toEqual(both)
    expect(JSON.parse(gh.text('data/Packs/sat/progress.json'))).toEqual(both)
  })
  it('counts nothing twice when another device commits at the same moment', async () => {
    const [gh, a, b] = await pair()
    a.put(P, { xp: 15, attempts: [] }); b.put(P, { xp: 12, attempts: [] })
    gh.before = () => a.sync.run()
    await b.sync.run()
    expect(JSON.parse(gh.text('data/Packs/sat/progress.json')).xp).toBe(17)
  })
  it('passes on deleted files, also one that comes with the app', async () => {
    const [gh, a, b] = await pair()
    a.put('/data/Packs/mine/pack.json', {}); a.put('/data/Packs/sat/pack.json', { own: 1 })
    await a.sync.run(); await b.reopen()
    expect(b.get('/data/Packs/mine/pack.json')).toEqual({})
    a.files.set('/data/Packs/mine/pack.json', null); a.files.set('/data/Packs/sat/pack.json', null)
    await a.sync.run(); await b.reopen()
    expect(b.files.get('/data/Packs/mine/pack.json')).toBeNull()
    expect(b.files.get('/data/Packs/sat/pack.json')).toBeNull()
    expect(Object.keys(gh.files())).toContain('data/Packs/sat/pack.json.deleted')
  })
  it('does not take a cleared browser for a student who deleted everything', async () => {
    const [gh, a] = await pair()
    a.files.clear(); gh.offline = true
    await a.reopen()
    a.put('/data/settings.json', {}); gh.offline = false
    await a.sync.run()
    expect(a.get(P).xp).toBe(10)
    expect(Object.keys(gh.files())).toContain('data/Packs/sat/progress.json')
  })
  it('works on without a connection and commits later', async () => {
    const [gh, a] = await pair()
    gh.offline = true; a.put(P, { xp: 99, attempts: [] })
    await expect(a.sync.run()).rejects.toThrow('could not be reached')
    expect(a.sync.status.state).toBe('waiting'); expect(a.sync.pending).toBe(true); expect(a.frozen).toBe(false)
    gh.offline = false
    await a.sync.run()
    expect(JSON.parse(gh.text('data/Packs/sat/progress.json')).xp).toBe(99)
  })
  it('stops when the token no longer works', async () => {
    const [gh, a] = await pair()
    gh.token = 'new'
    await a.reopen()
    expect(a.sync.status.state).toBe('stopped'); expect(a.sync.status.message).toContain('expired')
  })
  it('refuses a public repository, a wrong token and one that cannot write, and stays disconnected', async () => {
    const gh = new FakeGitHub(), a = new Device(gh)
    a.put(P, { xp: 1 })
    await expect(a.sync.connect('nonsense', 'good')).rejects.toThrow('owner/name')
    await expect(a.sync.connect('me/notes', 'bad')).rejects.toThrow('did not accept')
    gh.isPrivate = false
    await expect(a.connect()).rejects.toThrow('public')
    gh.isPrivate = true; gh.canWrite = false
    await expect(a.connect()).rejects.toThrow('Read and write')
    expect(a.config).toBeNull(); expect(a.sync.status.state).toBe('off')
  })
  it('keeps files that are not text, and leaves out what belongs to one browser', async () => {
    const [gh, a, b] = await pair(), png = Uint8Array.from([137, 80, 78, 71, 0, 255, 254])
    a.files.set('/data/Packs/x/assets/i.png', png); a.put('/data/History/book.jsonl', 'x'); a.put('/data/Packs/x/runs/r.json', {})
    await a.sync.run(); await b.reopen()
    expect(b.files.get('/data/Packs/x/assets/i.png')).toEqual(png)
    expect(Object.keys(gh.files()).filter((p) => /History|runs/.test(p))).toEqual([])
  })
})

describe('merge', () => {
  it('takes a flashcard or a missed question from where it was last used', () => {
    const c = (lastReview: string, reps: number) => ({ cards: { x: { lastReview, reps, stability: reps * 2 } } })
    expect(mergeJSON(c('2026-01-01T00:00:00Z', 1), c('2026-01-03T00:00:00Z', 2), c('2026-01-02T00:00:00Z', 5))).toEqual(c('2026-01-03T00:00:00Z', 2))
  })
  it('keeps a change when the other device deleted it, and a deletion of what nobody changed', () => {
    const base = { l: [{ id: 'a', v: 1 }, { id: 'b', v: 1 }] }
    expect(mergeJSON(base, { l: [{ id: 'b', v: 1 }] }, { l: [{ id: 'a', v: 1 }, { id: 'b', v: 2 }] })).toEqual({ l: [{ id: 'b', v: 2 }] })
    expect(mergeJSON(base, { l: [] }, { l: [{ id: 'a', v: 9 }, { id: 'b', v: 1 }] })).toEqual({ l: [{ id: 'a', v: 9 }] })
  })
  it('lets a browser that has just joined take the saved settings', () => {
    expect(dec(mergeFile('data/settings.json', null, enc('{"theme":"light","own":1}'), enc('{"theme":"dark"}')))).toBe('{\n  "theme": "dark",\n  "own": 1\n}')
  })
  it('never fails on a damaged file', () => { expect(dec(mergeFile('data/x.json', enc('{}'), enc('{oops'), enc('{"a":1}')))).toBe('{oops') })
})

describe('notes', () => {
  const root = 'resources/editions/sat/sat', files = ['pack.json', 'progress.json', ...readdirSync(`${root}/skills`).map((f) => `skills/${f}`)].map((f) => `${root}/${f}`)
  const at = '2026-12-20T18:00:00.000Z', entry = { firstSeen: at, lastSeen: at, due: '2026-12-26T18:00:00.000Z', stage: 0 }
  const course = courseFromFiles(root, files, (p) => (p.endsWith('progress.json') ? {
    mistakes: [
      { ...entry, id: 'wi-inference-e1', exerciseID: 'wi-inference-e1', skill: 'wi-inference', count: 2, lastInput: 'the weather', why: 'Weather was the same.' },
      { ...entry, id: 'sa-linear-s-lin#7', exerciseID: 'sa-linear-s-lin#7', templateID: 'sa-linear-s-lin', seed: '7', skill: 'sa-linear', count: 1 },
      { ...entry, id: 'old', exerciseID: 'old', skill: 'sa-linear', count: 1, resolved: true }
    ],
    days: [{ day: '2026-12-20', minutes: 31.6, attempts: 12, correct: 9 }]
  } : JSON.parse(readFileSync(p, 'utf8'))))
  const now = new Date('2026-12-25T12:00:00Z')
  it('writes each missed question with its answer and solution', () => {
    const t = missedQuestions([course], now)
    expect(t).toContain('2 to learn, 1 learned')
    expect(t).toContain('streetlights'); expect(t).toContain('**Your answer:** the weather'); expect(t).toContain('Missed 2 times')
    expect(t.match(/\*\*Correct answer:\*\* \S/g)).toHaveLength(2)
    expect(t.match(/\*\*Solution:\*\*/g)).toHaveLength(2)
    expect(t).not.toMatch(/undefined|NaN|\[object/)
  })
  it('writes what is coming up and what was done', () => {
    const t = schedule([course], [{ id: 'own:1', title: 'SAT | test day', kind: 'exam', start: '2027-01-10T15:00:00.000Z', end: null, allDay: true, origin: 'own', reminders: [], isTask: false, editable: true }], now)
    expect(t).toContain('| 2027-01-10 |  | SAT \\| test day |')
    expect(t).toContain('| 2026-12-26 | 0 | 2 |')
    expect(t).toContain('| 2026-12-20 | 32 | 12 | 9 |')
  })
  it('says so when there is nothing', () => { expect(missedQuestions([], now)).toContain('None yet') })
})
