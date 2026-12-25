// Where the student's files are kept. On claude.ai: the artifact's database, in the part only that person can read, so the
// work follows them to any device. Anywhere else: IndexedDB in this browser.
export type Files = Map<string, Uint8Array | null>
export interface Store {
  kind: 'account' | 'browser'
  all(): Promise<Files>
  /** Saves a group of changes (null marks a deleted file). */
  save(changes: Files): Promise<void>
  /** Puts these files in place of everything saved, all or nothing. */
  replace?(files: Files): Promise<void>
}
interface Doc { get(): Promise<{ exists: boolean; data(): Record<string, unknown> | undefined }>; set(d: object): Promise<void>; delete(): Promise<void> }
interface DB { doc(p: string): Doc; collection(p: string): { orderBy?: unknown; get(): Promise<{ docs: { id: string; data(): Record<string, unknown> }[] }> } }
interface Claude { use(name: string): Promise<unknown> }
export const claude = (): Claude | undefined => (window as { claude?: Claude }).claude
export const within = <T>(p: Promise<T>, ms: number): Promise<T | null> => Promise.race([p.catch(() => null), new Promise<null>((r) => setTimeout(() => r(null), ms))])

const PART = 150_000
export const b64 = (b: Uint8Array): string => { let s = ''; for (let i = 0; i < b.length; i += 8190) s += btoa(String.fromCharCode(...b.subarray(i, i + 8190))); return s }
export const unb64 = (s: string): Uint8Array => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
/** Paths become ids of at most 180 characters that use only what the database allows. */
async function idOf(path: string): Promise<string> {
  const clean = path.replace(/^\/data\//, '').replace(/[^A-Za-z0-9._-]/g, '~')
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(path)))
  return `${clean.slice(-90).replace(/^[.~]+/, '')}@${[...h.slice(0, 9)].map((x) => x.toString(16).padStart(2, '0')).join('')}`
}

function accountStore(db: DB, uid: string): Store {
  const base = `data/users/${uid}`, parts = new Map<string, number>()
  const put = async (path: string, data: Uint8Array | null): Promise<void> => {
    const id = await idOf(path), was = parts.get(path) ?? 0
    const text = data ? b64(data) : '', n = Math.max(1, Math.ceil(text.length / PART))
    for (let i = 1; i < n; i++) await db.doc(`${base}/${id}+${i}`).set({ c: text.slice(i * PART, (i + 1) * PART) })
    await db.doc(`${base}/${id}`).set(data ? { p: path, n, c: text.slice(0, PART) } : { p: path, n: 1, gone: true })
    for (let i = n; i < was; i++) await db.doc(`${base}/${id}+${i}`).delete()
    parts.set(path, n)
  }
  return {
    kind: 'account',
    async all() {
      const { docs } = await db.collection(base).get(), out = new Map<string, Uint8Array | null>(), rest = new Map<string, string>()
      for (const d of docs) rest.set(d.id, String(d.data().c ?? ''))
      for (const d of docs) {
        const x = d.data()
        if (typeof x.p !== 'string') continue
        const n = Number(x.n ?? 1)
        parts.set(x.p, n)
        if (x.gone) { out.set(x.p, null); continue }
        const list = Array.from({ length: n }, (_, i) => (i ? rest.get(`${d.id}+${i}`) : String(x.c ?? '')))
        // a file whose last save was cut short keeps its bundled version
        if (list.every((t) => t !== undefined)) out.set(x.p, unb64(list.join('')))
      }
      return out
    },
    async save(changes) { for (const [path, data] of changes) await put(path, data) }
  }
}

function browserStore(name: string): Store {
  const open = new Promise<IDBDatabase | null>((ok) => {
    try { const r = indexedDB.open(name, 1); r.onupgradeneeded = () => r.result.createObjectStore('files'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null) } catch { ok(null) }
  })
  const done = <T>(r: IDBRequest<T>): Promise<T> => new Promise((ok, bad) => { r.onsuccess = () => ok(r.result); r.onerror = () => bad(r.error) })
  // one transaction for the whole group: it is saved completely or not at all, and it is under way before a closing page is gone
  const write = async (files: Files, clear: boolean): Promise<void> => {
    const db = await open
    if (!db) throw new Error('Storage is blocked in this browser')
    const tx = db.transaction('files', 'readwrite'), s = tx.objectStore('files')
    const end = new Promise<void>((ok, bad) => { tx.oncomplete = () => ok(); tx.onabort = tx.onerror = () => bad(tx.error ?? new Error('The browser did not save the data')) })
    if (clear) s.clear()
    for (const [path, data] of files) s.put(data, path)
    await end
  }
  return {
    kind: 'browser',
    async all() {
      const db = await open
      if (!db) return new Map()
      const s = db.transaction('files').objectStore('files'), [k, v] = await Promise.all([done(s.getAllKeys()), done(s.getAll())])
      return new Map(k.map((x, i) => [String(x), v[i] as Uint8Array | null]))
    },
    save: (changes) => write(changes, false),
    replace: (files) => write(files, true)
  }
}

export async function openStore(edition: string): Promise<Store> {
  const c = claude()
  if (c) {
    const [db, user] = await Promise.all([within(c.use('db'), 12_000), within(c.use('user'), 12_000)]) as [DB | null, { id(): Promise<string | null> } | null]
    const uid = user ? await within(user.id(), 8000) : null
    if (db && uid) return accountStore(db, uid)
  }
  return browserStore(`study-${edition}`)
}

/** Offers a file that comes with the app. Inside claude.ai the page has to ask the host; elsewhere a plain link does it. */
export async function saveFile(file: string, name: string): Promise<void> {
  const r = await fetch(file)
  if (!r.ok) throw new Error('The file could not be opened. Try again.')
  await saveData(await r.blob(), name)
}
export async function saveData(data: Blob, name: string): Promise<void> {
  const d = await claude()?.use('downloads').catch(() => null) as { save(f: { filename: string; data: Blob }): Promise<unknown> } | null | undefined
  if (d) { await d.save({ filename: name, data }).catch((e: { code?: string }) => { if (!/cancel|declin|denied/i.test(e.code ?? '')) throw e }); return }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(data); a.download = name; a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000)
}
