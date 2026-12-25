// The part of node:fs the backend uses, over an in-memory disk. Changes are reported to `onChange` so they can be saved.
import { Buffer } from 'buffer'
import { dirname, normalize, resolve } from 'path-browserify'

interface Node { dir: boolean; data: Uint8Array; mtimeMs: number; ino: number; mode: number }
type Enc = string | { encoding?: string | null; flag?: string; mode?: number } | null | undefined
const nodes = new Map<string, Node>()
let inode = 1
let listener: ((path: string) => void) | null = null
const EMPTY = new Uint8Array(0)
const abs = (p: unknown): string => { const s = resolve('/', normalize(String(p instanceof URL ? p.pathname : p))); return s.length > 1 ? s.replace(/\/+$/, '') : s }
const make = (dir: boolean, data: Uint8Array = EMPTY): Node => ({ dir, data, mtimeMs: Date.now(), ino: inode++, mode: dir ? 0o40700 : 0o100600 })
nodes.set('/', make(true))
const fail = (code: string, op: string, p: string): never => { throw Object.assign(new Error(`${code}: ${op} '${p}'`), { code, syscall: op, path: p }) }
const changed = (p: string): void => listener?.(p)
const need = (p: string, op: string): Node => nodes.get(p) ?? fail('ENOENT', op, p)
const parent = (p: string, op: string): void => { const d = nodes.get(dirname(p)); if (!d) fail('ENOENT', op, p); else if (!d.dir) fail('ENOTDIR', op, p) }
const children = (p: string): string[] => { const pre = p === '/' ? '/' : p + '/', out: string[] = []; for (const k of nodes.keys()) if (k !== '/' && k.startsWith(pre) && !k.slice(pre.length).includes('/')) out.push(k.slice(pre.length)); return out.sort() }
const bytes = (d: unknown, enc?: Enc): Uint8Array => (typeof d === 'string' ? Buffer.from(d, (typeof enc === 'string' ? enc : enc?.encoding ?? 'utf8') as BufferEncoding) : ArrayBuffer.isView(d) ? new Uint8Array(d.buffer, d.byteOffset, d.byteLength).slice() : new Uint8Array(d as ArrayBuffer))
const encOf = (e: Enc): string | null => (typeof e === 'string' ? e : e?.encoding ?? null)
const put = (p: string, data: Uint8Array): void => { const n = nodes.get(p); if (n) { n.data = data; n.mtimeMs = Date.now() } else nodes.set(p, make(false, data)); changed(p) }

// ---- the saving side ----
export const disk = {
  onChange(fn: (path: string) => void): void { listener = fn },
  /** Puts a stored file in place without reporting it as a change. */
  load(path: string, data: Uint8Array | string): void {
    const p = abs(path), was = listener
    listener = null
    mkdirSync(dirname(p), { recursive: true }); put(p, bytes(data)); listener = was
  },
  drop(path: string): void { const was = listener; listener = null; rmSync(path, { recursive: true, force: true }); listener = was },
  /** Every file under a folder. */
  under(path: string): string[] { const pre = abs(path) + '/'; return [...nodes].filter(([k, n]) => !n.dir && k.startsWith(pre)).map(([k]) => k) },
  read(path: string): Uint8Array | null { const n = nodes.get(abs(path)); return n && !n.dir ? n.data : null }
}

export const constants = { F_OK: 0, R_OK: 4, W_OK: 2, X_OK: 1, O_RDONLY: 0, O_WRONLY: 1, O_RDWR: 2, O_CREAT: 64, O_EXCL: 128, O_TRUNC: 512, O_APPEND: 1024, O_NOFOLLOW: 131072, O_NONBLOCK: 2048, COPYFILE_EXCL: 1 }
export class Stats {
  size: number; mtimeMs: number; ctimeMs: number; atimeMs: number; birthtimeMs: number; ino: number; mode: number; dev = 1; nlink = 1; uid = 0; gid = 0
  constructor(private n: Node) { this.size = n.data.length; this.mtimeMs = this.ctimeMs = this.atimeMs = this.birthtimeMs = n.mtimeMs; this.ino = n.ino; this.mode = n.mode }
  get mtime(): Date { return new Date(this.mtimeMs) } get ctime(): Date { return new Date(this.mtimeMs) } get birthtime(): Date { return new Date(this.mtimeMs) } get atime(): Date { return new Date(this.mtimeMs) }
  isDirectory(): boolean { return this.n.dir } isFile(): boolean { return !this.n.dir } isSymbolicLink(): boolean { return false } isSocket(): boolean { return false } isFIFO(): boolean { return false } isBlockDevice(): boolean { return false } isCharacterDevice(): boolean { return false }
}
export const existsSync = (p: unknown): boolean => nodes.has(abs(p))
export const statSync = (p: unknown, o?: { throwIfNoEntry?: boolean }): Stats | undefined => { const n = nodes.get(abs(p)); return n ? new Stats(n) : o?.throwIfNoEntry === false ? undefined : fail('ENOENT', 'stat', abs(p)) }
export const lstatSync = statSync
export const accessSync = (p: unknown): void => { need(abs(p), 'access') }
export const realpathSync = Object.assign((p: unknown): string => { need(abs(p), 'realpath'); return abs(p) }, { native: (p: unknown): string => { need(abs(p), 'realpath'); return abs(p) } })
export function readFileSync(p: unknown, enc?: Enc): Buffer | string {
  const n = typeof p === 'number' ? nodes.get(fds.get(p)?.path ?? '') ?? fail('EBADF', 'read', String(p)) : need(abs(p), 'open')
  if (n.dir) fail('EISDIR', 'read', String(p))
  const b = Buffer.from(n.data), e = encOf(enc)
  return e ? b.toString(e as BufferEncoding) : b
}
export function writeFileSync(p: unknown, data: unknown, enc?: Enc): void {
  if (typeof p === 'number') return void writeSync(p, data as string)
  const f = abs(p), flag = typeof enc === 'object' ? enc?.flag : undefined
  parent(f, 'open')
  if (nodes.get(f)?.dir) fail('EISDIR', 'open', f)
  if (flag?.includes('x') && nodes.has(f)) fail('EEXIST', 'open', f)
  if (flag?.startsWith('a')) return appendFileSync(p, data, enc)
  put(f, bytes(data, enc))
}
export function appendFileSync(p: unknown, data: unknown, enc?: Enc): void { const f = abs(p); parent(f, 'open'); const a = nodes.get(f)?.data ?? EMPTY, b = bytes(data, enc), o = new Uint8Array(a.length + b.length); o.set(a); o.set(b, a.length); put(f, o) }
export function mkdirSync(p: unknown, o?: number | { recursive?: boolean }): string | undefined {
  const f = abs(p), rec = typeof o === 'object' && o?.recursive
  const n = nodes.get(f)
  if (n) { if (rec && n.dir) return undefined; fail('EEXIST', 'mkdir', f) }
  if (rec) { if (!nodes.has(dirname(f))) mkdirSync(dirname(f), { recursive: true }) } else parent(f, 'mkdir')
  nodes.set(f, make(true)); return f
}
let tmp = 0
export const mkdtempSync = (prefix: string): string => { const p = `${abs(prefix)}${Date.now().toString(36)}${tmp++}`; mkdirSync(p, { recursive: true }); return p }
class Dirent { constructor(public name: string, public parentPath: string, private n: Node) {} get path(): string { return this.parentPath } isDirectory(): boolean { return this.n.dir } isFile(): boolean { return !this.n.dir } isSymbolicLink(): boolean { return false } }
export function readdirSync(p: unknown, o?: { withFileTypes?: boolean; recursive?: boolean } | string): unknown[] {
  const f = abs(p); if (!need(f, 'scandir').dir) fail('ENOTDIR', 'scandir', f)
  const names = children(f)
  return typeof o === 'object' && o?.withFileTypes ? names.map((x) => new Dirent(x, f, nodes.get(f === '/' ? '/' + x : `${f}/${x}`)!)) : names
}
export function rmSync(p: unknown, o?: { recursive?: boolean; force?: boolean }): void {
  const f = abs(p), n = nodes.get(f)
  if (!n) { if (o?.force) return; fail('ENOENT', 'rm', f) }
  if (n!.dir && !o?.recursive) fail('ERR_FS_EISDIR', 'rm', f)
  for (const k of [...nodes.keys()]) if (k === f || k.startsWith(f + '/')) { const was = nodes.get(k)!; nodes.delete(k); if (!was.dir) changed(k) }
}
export const unlinkSync = (p: unknown): void => { need(abs(p), 'unlink'); rmSync(p) }
export const rmdirSync = (p: unknown, o?: { recursive?: boolean }): void => { const f = abs(p); need(f, 'rmdir'); if (!o?.recursive && children(f).length) fail('ENOTEMPTY', 'rmdir', f); rmSync(f, { recursive: true }) }
export function renameSync(a: unknown, b: unknown): void {
  const x = abs(a), y = abs(b), n = need(x, 'rename'); parent(y, 'rename')
  if (x === y) return
  const at = nodes.get(y)
  if (at?.dir && children(y).length) fail('ENOTEMPTY', 'rename', y)
  if (!n.dir) { nodes.delete(x); nodes.set(y, n); changed(x); changed(y); return }
  for (const k of [...nodes.keys()]) if (k === x || k.startsWith(x + '/')) { const m = nodes.get(k)!; nodes.delete(k); nodes.set(y + k.slice(x.length), m); if (!m.dir) { changed(k); changed(y + k.slice(x.length)) } }
}
export function copyFileSync(a: unknown, b: unknown, mode = 0): void { const n = need(abs(a), 'copyfile'), y = abs(b); parent(y, 'copyfile'); if (mode & 1 && nodes.has(y)) fail('EEXIST', 'copyfile', y); put(y, n.data.slice()) }
export const linkSync = (a: unknown, b: unknown): void => { if (nodes.has(abs(b))) fail('EEXIST', 'link', abs(b)); copyFileSync(a, b) }
export const symlinkSync = linkSync
export const readlinkSync = (p: unknown): string => fail('EINVAL', 'readlink', abs(p))
export function cpSync(a: unknown, b: unknown, o?: { recursive?: boolean; filter?: (s: string, d: string) => boolean }): void {
  const x = abs(a), y = abs(b), n = need(x, 'cp')
  if (o?.filter && !o.filter(x, y)) return
  if (!n.dir) { mkdirSync(dirname(y), { recursive: true }); return copyFileSync(x, y) }
  mkdirSync(y, { recursive: true }); for (const c of children(x)) cpSync(`${x}/${c}`, `${y}/${c}`, o)
}
export const chmodSync = (): void => undefined
export const utimesSync = (p: unknown, _a: unknown, m: number | Date): void => { need(abs(p), 'utime').mtimeMs = m instanceof Date ? m.getTime() : Number(m) * 1000 }
export const statfsSync = (): { bavail: number; bsize: number; blocks: number; bfree: number } => ({ bavail: 1e6, bfree: 1e6, blocks: 2e6, bsize: 4096 })
export const watch = (): { close(): void; on(): unknown; unref(): void } => { const w = { close: () => undefined, on: () => w, unref: () => undefined }; return w }

// ---- file descriptors ----
interface FD { path: string; pos: number; append: boolean }
const fds = new Map<number, FD>()
let nextFd = 10
export function openSync(p: unknown, flags: string | number = 'r'): number {
  const f = abs(p), s = typeof flags === 'number' ? (flags & 128 ? 'wx' : flags & 1024 ? 'a' : flags & 512 ? 'w' : flags & 64 ? 'a+' : 'r') : flags
  if (s.includes('x') && nodes.has(f)) fail('EEXIST', 'open', f)
  if (s.startsWith('r')) need(f, 'open'); else { parent(f, 'open'); if (s.startsWith('w') || !nodes.has(f)) put(f, EMPTY) }
  fds.set(nextFd, { path: f, pos: 0, append: s.startsWith('a') }); return nextFd++
}
export const closeSync = (fd: number): void => { fds.delete(fd) }
export const fsyncSync = (): void => undefined
export const fstatSync = (fd: number): Stats => new Stats(nodes.get(fds.get(fd)?.path ?? '') ?? fail('EBADF', 'fstat', String(fd)))
export const ftruncateSync = (fd: number, n = 0): void => { const d = fds.get(fd)!; put(d.path, need(d.path, 'ftruncate').data.slice(0, n)) }
export function readSync(fd: number, buf: Uint8Array, off: number | { offset?: number; length?: number; position?: number | null } = 0, len?: number, pos?: number | null): number {
  const d = fds.get(fd) ?? fail('EBADF', 'read', String(fd)) as never as FD, o = typeof off === 'object' ? off : { offset: off, length: len, position: pos }
  const at = o.position ?? d.pos, part = need(d.path, 'read').data.subarray(at, at + (o.length ?? buf.length - (o.offset ?? 0)))
  buf.set(part, o.offset ?? 0); if (o.position === null || o.position === undefined) d.pos += part.length
  return part.length
}
export function writeSync(fd: number, data: string | Uint8Array, off?: number, len?: number, pos?: number | null): number {
  const d = fds.get(fd) ?? fail('EBADF', 'write', String(fd)) as never as FD, b = typeof data === 'string' ? bytes(data) : bytes(data.subarray(off ?? 0, len === undefined ? undefined : (off ?? 0) + len))
  const old = need(d.path, 'write').data, at = d.append ? old.length : typeof data === 'string' ? d.pos : pos ?? d.pos, o = new Uint8Array(Math.max(old.length, at + b.length))
  o.set(old); o.set(b, at); put(d.path, o); d.pos = at + b.length
  return b.length
}
const noStream = (): never => { throw new Error('Streams are not available in the browser') }
export const createReadStream = noStream
export const createWriteStream = noStream
const later = <A extends unknown[], R>(f: (...a: A) => R) => async (...a: A): Promise<R> => f(...a)
export const promises = {
  readFile: later(readFileSync), writeFile: later(writeFileSync), stat: later(statSync), lstat: later(statSync), readdir: later(readdirSync), rm: later(rmSync), mkdir: later(mkdirSync), rename: later(renameSync), unlink: later(unlinkSync), utimes: later(utimesSync), access: later(accessSync), copyFile: later(copyFileSync), realpath: later((p: unknown) => realpathSync(p)), appendFile: later(appendFileSync), chmod: later(chmodSync), mkdtemp: later(mkdtempSync), cp: later(cpSync),
  open: async (p: unknown, flags?: string) => { const fd = openSync(p, flags); return { fd, read: async (b: Uint8Array, o = 0, l = b.length, pos: number | null = null) => ({ bytesRead: readSync(fd, b, o, l, pos), buffer: b }), stat: async () => fstatSync(fd), readFile: async (e?: Enc) => readFileSync(fd, e), write: async (d: string | Uint8Array) => ({ bytesWritten: writeSync(fd, d) }), sync: async () => undefined, close: async () => closeSync(fd) } }
}
export const { readFile, writeFile, stat, lstat, readdir, rm, mkdir, rename, unlink, utimes, access, copyFile, open, appendFile, chmod, mkdtemp, cp, realpath } = promises
export default { constants, existsSync, statSync, lstatSync, accessSync, realpathSync, readFileSync, writeFileSync, appendFileSync, mkdirSync, mkdtempSync, readdirSync, rmSync, unlinkSync, rmdirSync, renameSync, copyFileSync, cpSync, chmodSync, openSync, closeSync, readSync, writeSync, promises }
