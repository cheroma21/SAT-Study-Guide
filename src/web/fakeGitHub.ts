// A small GitHub for tests: one repository with real git ids, the error of an empty repository and the fast-forward check.
import { blobId } from './github'
import { b64, unb64 } from './storage'

interface Commit { tree: string; parents: string[]; message: string }
export class FakeGitHub {
  isPrivate = true
  token = 'good'
  offline = false
  canWrite = true
  head: string | null = null
  log: string[] = []
  private blobs = new Map<string, Uint8Array>()
  private trees = new Map<string, Record<string, string>>()
  commits = new Map<string, Commit>()
  private n = 0
  /** Runs once, right before the next commit is put in place: another device that gets there first. */
  before: (() => Promise<void>) | null = null

  files(): Record<string, string> { return this.head ? this.trees.get(this.commits.get(this.head)!.tree)! : {} }
  text(path: string): string { return new TextDecoder().decode(this.blobs.get(this.files()[path])) }
  private async blob(d: Uint8Array): Promise<string> { const id = await blobId(d); this.blobs.set(id, d); return id }
  private put(tree: Record<string, string>, parents: string[], message: string): string {
    const t = `t${++this.n}`, c = `c${++this.n}`
    this.trees.set(t, tree); this.commits.set(c, { tree: t, parents, message })
    return c
  }

  async handle(method: string, url: string, token: string | null, body: string | null): Promise<{ status: number; json: unknown }> {
    const path = new URL(url).pathname.replace(/^\/repos\/[^/]+\/[^/]+/, ''), x = body ? JSON.parse(body) : {}
    this.log.push(`${method} ${path}`)
    const no = (status: number): { status: number; json: unknown } => ({ status, json: { message: 'no' } }), ok = (json: unknown): { status: number; json: unknown } => ({ status: 200, json })
    if (token !== `Bearer ${this.token}`) return no(401)
    if (method !== 'GET' && !this.canWrite) return no(403)
    if (path === '') return ok({ private: this.isPrivate, default_branch: 'main', full_name: 'me/notes' })
    if (path === '/contents/README.md') { this.head = this.put({ 'README.md': await this.blob(unb64(x.content)) }, [], x.message); return ok({}) }
    if (!this.head) return no(409)
    const [, , kind, id] = path.split('/')
    if (path === '/git/ref/heads/main') return ok({ object: { sha: this.head } })
    if (method === 'GET' && kind === 'commits') return ok({ tree: { sha: this.commits.get(id)!.tree } })
    if (method === 'GET' && kind === 'trees') return ok({ truncated: false, tree: Object.entries(this.trees.get(id)!).map(([p, sha]) => ({ path: p, type: 'blob', sha })) })
    if (method === 'GET' && kind === 'blobs') return this.blobs.has(id) ? ok({ content: b64(this.blobs.get(id)!).replace(/.{60}/g, '$&\n') }) : no(404)
    if (kind === 'blobs') return ok({ sha: await this.blob(unb64(x.content)) })
    if (kind === 'trees') {
      const files = { ...this.trees.get(x.base_tree)! }
      for (const e of x.tree) { if (e.sha === null) { if (!files[e.path]) return no(422); delete files[e.path] } else files[e.path] = e.sha ?? await this.blob(new TextEncoder().encode(e.content)) }
      const t = `t${++this.n}`
      this.trees.set(t, files)
      return ok({ sha: t })
    }
    if (kind === 'commits') { const c = `c${++this.n}`; this.commits.set(c, { tree: x.tree, parents: x.parents, message: x.message }); return ok({ sha: c }) }
    if (method === 'PATCH') {
      const first = this.before
      this.before = null
      await first?.()
      if (!this.commits.get(x.sha)!.parents.includes(this.head)) return no(422)
      this.head = x.sha
      return ok({})
    }
    return no(404)
  }
  send = async (url: string, init: RequestInit): Promise<Response> => {
    if (this.offline) throw new TypeError('Failed to fetch')
    const r = await this.handle(init.method ?? 'GET', url, new Headers(init.headers).get('authorization'), (init.body as string | undefined) ?? null)
    return new Response(JSON.stringify(r.json), { status: r.status })
  }
}
