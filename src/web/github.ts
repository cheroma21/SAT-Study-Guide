// The few GitHub calls that sync.ts needs. GitHub answers pages from any address, so there is no server in between.
import { b64, unb64 } from './storage'

export interface Target { repo: string; token: string; branch: string }
/** A commit as this app sees it: every file with the id that git gives to its content. */
export interface Snapshot { head: string; tree: string; files: Record<string, string> }
export type Send = (url: string, init: RequestInit) => Promise<Response>

export class GitHubError extends Error {
  constructor(readonly status: number, message: string) { super(message); this.name = 'GitHubError' }
  /** Trying again later does not help: the student has to change something. */
  get needsStudent(): boolean { return [401, 403, 404].includes(this.status) }
}
const say = (status: number, left: string | null): string => {
  if (status === 0) return 'GitHub could not be reached.'
  if (status === 401) return 'GitHub did not accept the token. It may have expired.'
  if (status === 429 || (status === 403 && left === '0')) return 'GitHub asked to wait before saving again.'
  if (status === 403) return 'The token may not write to this repository. It needs “Contents: Read and write”.'
  if (status === 404) return 'GitHub did not find the repository, or the token has no access to it.'
  return `GitHub answered with an error (${status}).`
}

/** The id git gives to a file with this content. */
export async function blobId(data: Uint8Array): Promise<string> {
  const head = new TextEncoder().encode(`blob ${data.length}\0`), all = new Uint8Array(head.length + data.length)
  all.set(head); all.set(data, head.length)
  return [...new Uint8Array(await crypto.subtle.digest('SHA-1', all))].map((x) => x.toString(16).padStart(2, '0')).join('')
}
const asText = (data: Uint8Array): string | null => { try { return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(data) } catch { return null } }

export class GitHub {
  constructor(readonly target: Target, private send: Send = (u, i) => fetch(u, i), private signal?: AbortSignal) {}
  with(signal: AbortSignal): GitHub { return new GitHub(this.target, this.send, signal) }

  private async call<T>(method: string, path: string, body?: object): Promise<T> {
    let r: Response
    try {
      // GitHub lets browsers reuse an answer for a minute, which would hide the work of another device
      r = await this.send(`https://api.github.com/repos/${this.target.repo}${path}`, { method, cache: 'no-store', signal: this.signal, headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${this.target.token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body && JSON.stringify(body) })
    } catch { throw new GitHubError(0, say(0, null)) }
    if (!r.ok) {
      const left = r.headers.get('x-ratelimit-remaining'), wait = r.status === 403 && (left === '0' || !!r.headers.get('retry-after'))
      throw new GitHubError(wait ? 429 : r.status, say(wait ? 429 : r.status, left))
    }
    return await r.json() as T
  }

  about(): Promise<{ private: boolean; default_branch: string; full_name: string; permissions?: { push?: boolean } }> { return this.call('GET', '') }

  /** The latest commit. `known` saves reading it again when nothing has changed. */
  async snapshot(known: Snapshot | null): Promise<Snapshot> {
    const head = await this.head()
    if (known?.head === head) return known
    const { tree } = await this.call<{ tree: { sha: string } }>('GET', `/git/commits/${head}`)
    const list = await this.call<{ truncated: boolean; tree: { path: string; type: string; sha: string }[] }>('GET', `/git/trees/${tree.sha}?recursive=1`)
    if (list.truncated) throw new GitHubError(500, 'The repository has too many files for this app.')
    return { head, tree: tree.sha, files: Object.fromEntries(list.tree.filter((x) => x.type === 'blob').map((x) => [x.path, x.sha])) }
  }
  private async head(): Promise<string> {
    const ref = (): Promise<string> => this.call<{ object: { sha: string } }>('GET', `/git/ref/heads/${this.target.branch}`).then((x) => x.object.sha)
    try { return await ref() } catch (e) {
      // a new repository has no commits yet, and the first one has to be made this way
      if (!(e instanceof GitHubError) || e.status !== 409) throw e
      await this.call('PUT', '/contents/README.md', { message: 'Start the study notebook', content: b64(new TextEncoder().encode(README)), branch: this.target.branch })
      return ref()
    }
  }

  async read(id: string): Promise<Uint8Array> { return unb64((await this.call<{ content: string }>('GET', `/git/blobs/${id}`)).content.replace(/\s/g, '')) }

  /** One commit with all the changes (null deletes). Fails with 409 or 422 if someone else committed after `from`. */
  async commit(from: Snapshot, changes: Map<string, Uint8Array | null>, message: string): Promise<Snapshot> {
    const files = { ...from.files }, tree: object[] = []
    for (const [path, data] of changes) {
      const entry = { path, mode: '100644', type: 'blob' }
      if (!data) { delete files[path]; tree.push({ ...entry, sha: null }); continue }
      files[path] = await blobId(data)
      const content = asText(data)
      tree.push(content === null ? { ...entry, sha: (await this.call<{ sha: string }>('POST', '/git/blobs', { content: b64(data), encoding: 'base64' })).sha } : { ...entry, content })
    }
    const made = await this.call<{ sha: string }>('POST', '/git/trees', { base_tree: from.tree, tree })
    const commit = await this.call<{ sha: string }>('POST', '/git/commits', { message, tree: made.sha, parents: [from.head] })
    await this.call('PATCH', `/git/refs/heads/${this.target.branch}`, { sha: commit.sha, force: false })
    return { head: commit.sha, tree: made.sha, files }
  }
}

const README = `# SAT study notebook

Written by the study app. Every save is a commit, so earlier versions are in the history.

- [missed-questions.md](missed-questions.md): the questions to learn from, with your answer and the solution
- [schedule.md](schedule.md): what is coming up, and what you have done
- \`data/\`: the app's own files. Change them in the app, not here.
`
