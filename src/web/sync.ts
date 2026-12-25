// Keeps the student's work in a GitHub repository of their own, so that any browser can continue it. This browser's storage
// stays the working copy: the app opens and saves without a connection, and the changes are committed when there is one.
import { blobId, GitHub, GitHubError, type Snapshot, type Target } from './github'
import { mergeFile } from './merge'
import type { Files, Store } from './storage'

/** Undo history, costs and half-made course content belong to one browser. */
export const LOCAL_ONLY = /^\/data\/(History|Costs)\/|\/runs\//
const GONE = '.deleted'
type Repo = Map<string, Uint8Array>

/** A deleted file is simply missing, except for one that comes with the app: that needs a mark. */
export function toRepo(files: Files, bundled: (path: string) => boolean): Repo {
  const out: Repo = new Map()
  for (const [path, data] of files) {
    if (LOCAL_ONLY.test(path)) continue
    if (data) out.set(path.slice(1), data)
    else if (bundled(path)) out.set(path.slice(1) + GONE, new Uint8Array())
  }
  return out
}
function fromRepo(changes: Map<string, Uint8Array | null>): Files {
  const out: Files = new Map()
  for (const [path, data] of changes) if (path.endsWith(GONE)) { if (data) out.set('/' + path.slice(0, -GONE.length), null) }
  for (const [path, data] of changes) if (!path.endsWith(GONE) && (data || !out.has('/' + path))) out.set('/' + path, data)
  return out
}

/** What has to change here to have everything that is on GitHub. */
export async function incoming(gh: GitHub, base: Snapshot | null, now: Snapshot, local: Repo): Promise<Map<string, Uint8Array | null>> {
  const out = new Map<string, Uint8Array | null>(), mine = new Map<string, string>()
  await Promise.all([...local].map(async ([p, d]) => { mine.set(p, await blobId(d)) }))
  const paths = new Set([...mine.keys(), ...Object.keys(now.files), ...Object.keys(base?.files ?? {})].filter((p) => p.startsWith('data/')))
  await Promise.all([...paths].map(async (p) => {
    const l = mine.get(p), r = now.files[p], b = base?.files[p]
    if (l === r || r === b) return
    const theirs = r ? await gh.read(r) : null
    if (l === b) { out.set(p, theirs); return }
    const old = b ? await gh.read(b).catch((e: unknown) => { if (e instanceof GitHubError && e.status === 404) return null; throw e }) : null
    const both = mergeFile(p, old, local.get(p) ?? null, theirs)
    if ((both && await blobId(both)) !== (l ?? null)) out.set(p, both)
  }))
  return out
}

async function outgoing(now: Snapshot, local: Repo, notes: Map<string, string>): Promise<Map<string, Uint8Array | null>> {
  const out = new Map<string, Uint8Array | null>()
  for (const [p, d] of local) if (await blobId(d) !== now.files[p]) out.set(p, d)
  for (const p of Object.keys(now.files)) if (p.startsWith('data/') && !local.has(p)) out.set(p, null)
  for (const [p, text] of notes) { const d = new TextEncoder().encode(text); if (await blobId(d) !== now.files[p]) out.set(p, d) }
  return out
}

export interface Keep { get(): string | null; set(v: string | null): void }
export interface SyncStatus { state: 'off' | 'ok' | 'busy' | 'waiting' | 'stopped'; repo?: string; at?: number; message?: string }
export interface SyncParts {
  store: Store
  bundled(path: string): boolean
  /** Remembered in this browser: the repository with its token, and the last commit that both sides matched. */
  config: Keep
  base: Keep
  /** Saves what the open app still holds. */
  flush(): Promise<unknown>
  /** Stops and resumes the open app's saving, while its files are replaced. */
  freeze(): void
  thaw(): void
  notes(): Promise<Map<string, string>>
  /** The open app has old files now and must be reloaded. `asked`: the student is waiting for this. */
  renew(asked: boolean): void
  send?: (url: string, init: RequestInit) => Promise<Response>
}

export class Sync {
  private running: Promise<void> | null = null
  private timer: ReturnType<typeof setTimeout> | undefined
  private since = 0
  private fails = 0
  private ended = false
  private listeners = new Set<(s: SyncStatus) => void>()
  status: SyncStatus
  constructor(private p: SyncParts) { const t = this.target; this.status = t ? { state: 'waiting', repo: t.repo } : { state: 'off' } }

  private read<T>(k: Keep): T | null { try { return JSON.parse(k.get() ?? 'null') as T | null } catch { return null } }
  private get target(): Target | null { return this.read<Target>(this.p.config) }
  get on(): boolean { return !!this.target }
  listen(fn: (s: SyncStatus) => void): () => void { this.listeners.add(fn); fn(this.status); return () => { this.listeners.delete(fn) } }
  private tell(s: Partial<SyncStatus>): void { this.status = { ...this.status, message: undefined, ...s }; for (const fn of this.listeners) fn(this.status) }
  private repo(files: Files): Repo { return toRepo(files, this.p.bundled) }

  /** Before the app opens: brings the latest work. Only reads from GitHub, and gives up when `signal` says so. */
  async open(signal: AbortSignal): Promise<void> {
    const t = this.target
    if (!t) return
    try {
      const gh = new GitHub(t, this.p.send, signal), local = await this.p.store.all()
      // nothing here: the browser cleared its storage, which must not look like the student deleting everything
      if (!local.size) this.p.base.set(null)
      const base = this.read<Snapshot>(this.p.base)
      const now = await gh.snapshot(base), changes = await incoming(gh, base, now, this.repo(local))
      if (signal.aborted) return
      if (changes.size) await this.p.store.save(fromRepo(changes))
      this.p.base.set(JSON.stringify(now))
      this.tell({ state: 'ok', at: Date.now() })
    } catch (e) { this.failed(e) }
  }

  /** Commits soon: a moment after the student stops, and at least every two minutes while they work. */
  soon(): void {
    if (!this.target || this.ended || this.status.state === 'stopped') return
    this.since ||= Date.now()
    this.later(Math.max(0, Math.min(20_000, this.since + 120_000 - Date.now())))
  }
  private later(ms: number): void { clearTimeout(this.timer); this.timer = setTimeout(() => { void this.run().catch(() => undefined) }, ms) }
  /** Is there work that is not on GitHub yet? */
  get pending(): boolean { return this.since > 0 }
  /** Another tab, or a restored backup, takes over. */
  end(): void { this.ended = true; clearTimeout(this.timer) }

  run(asked = false): Promise<void> {
    if (!this.target || this.ended) return Promise.resolve()
    return (this.running ??= this.exchange(asked).finally(() => { this.running = null }))
  }

  private async exchange(asked: boolean): Promise<void> {
    clearTimeout(this.timer)
    const { store } = this.p, gh = new GitHub(this.target!, this.p.send)
    let frozen = false, replaced = false
    this.since = 0
    this.tell({ state: 'busy' })
    try {
      for (let turn = 0; ; turn++) {
        if (!frozen) await this.p.flush()
        const base = this.read<Snapshot>(this.p.base), now = await gh.snapshot(base)
        const changes = await incoming(gh, base, now, this.repo(await store.all()))
        if (this.ended) return
        if (changes.size && !frozen) {
          // the open app may not write over the files that are about to arrive: stop it, and look again at what it saved last
          await this.p.flush(); this.p.freeze(); frozen = true
          continue
        }
        if (changes.size) { await store.save(fromRepo(changes)); replaced = true }
        this.p.base.set(JSON.stringify(now))
        const out = await outgoing(now, this.repo(await store.all()), replaced ? new Map() : await this.p.notes())
        if (!out.size) break
        try { this.p.base.set(JSON.stringify(await gh.commit(now, out, 'Study progress'))); break } catch (e) {
          // another device committed in between: take its work and try again
          if (!(e instanceof GitHubError) || ![409, 422].includes(e.status) || turn > 5) throw e
        }
      }
      this.fails = 0
      this.tell({ state: 'ok', at: Date.now() })
    } catch (e) { this.since ||= Date.now(); this.failed(e); throw e } finally {
      if (replaced) { this.end(); this.p.renew(asked) } else if (frozen) this.p.thaw()
    }
  }
  private failed(e: unknown): void {
    const stop = e instanceof GitHubError && e.needsStudent
    console.warn('[sync]', e)
    this.tell({ state: stop ? 'stopped' : 'waiting', message: e instanceof GitHubError ? e.message : 'Your work could not be saved to GitHub.' })
    if (!stop && !this.ended) this.later(Math.min(300_000, 30_000 * 2 ** this.fails++))
  }

  async connect(repo: string, token: string): Promise<void> {
    const name = repo.trim().replace(/^https:\/\/github\.com\//, '').replace(/(\.git)?\/*$/, '')
    if (!/^[\w.-]+\/[\w.-]+$/.test(name)) throw new Error('Write the repository as owner/name.')
    if (!token.trim()) throw new Error('Paste the token.')
    const t: Target = { repo: name, token: token.trim(), branch: 'main' }, info = await new GitHub(t, this.p.send).about()
    if (!info.private) throw new Error('That repository is public, so anyone could read your study notes. Use a private one.')
    clearTimeout(this.timer)
    await this.running?.catch(() => undefined)
    const was = [this.p.config.get(), this.p.base.get()] as const
    this.p.config.set(JSON.stringify({ ...t, repo: info.full_name, branch: info.default_branch }))
    this.p.base.set(null)
    this.tell({ state: 'busy', repo: info.full_name })
    try { await this.run(true) } catch (e) {
      clearTimeout(this.timer)
      this.p.config.set(was[0]); this.p.base.set(was[1])
      this.tell(this.target ? { state: 'waiting', repo: this.target.repo } : { state: 'off', repo: undefined })
      throw e
    }
  }
  /** Forgets the token. The work stays here and on GitHub. */
  disconnect(): void { clearTimeout(this.timer); this.since = 0; this.p.config.set(null); this.p.base.set(null); this.tell({ state: 'off', repo: undefined, at: undefined }) }
}
