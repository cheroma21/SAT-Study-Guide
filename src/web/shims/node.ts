// Small stand-ins for the other Node modules the backend imports. Anything that needs a real computer says so when called.
import { Buffer } from 'buffer'
import { hmac } from '@noble/hashes/hmac'
import { md5, sha1 } from '@noble/hashes/legacy'
import { sha256, sha512 } from '@noble/hashes/sha2'
import { deflateSync as deflateBare, gunzipSync as gunzipRaw, gzipSync as gzipRaw, inflateSync as inflateBare, unzlibSync, zlibSync } from 'fflate'
export { EventEmitter, EventEmitter as default } from 'events/events.js'

const no = (what: string) => (): never => { throw Object.assign(new Error(`${what} is not available in the web version.`), { code: 'ENOSYS' }) }
// os
export const homedir = (): string => '/home', tmpdir = (): string => '/tmp', arch = (): string => 'web', release = (): string => '0', hostname = (): string => 'web', platform = (): string => 'linux', type = (): string => 'Web', totalmem = (): number => 4e9, freemem = (): number => 2e9, cpus = (): object[] => [{}, {}], networkInterfaces = (): object => ({}), userInfo = (): object => ({ username: 'student' }), EOL = '\n'
export const constants = { signals: {} }
// crypto
const HASH = { sha256, sha512, sha1, md5 }
class Digest {
  constructor(private h: { update(d: Uint8Array): unknown; digest(): Uint8Array }) {}
  update(d: string | Uint8Array, enc?: BufferEncoding): this { this.h.update(typeof d === 'string' ? Buffer.from(d, enc) : new Uint8Array(d)); return this }
  digest(enc?: BufferEncoding): Buffer | string { const b = Buffer.from(this.h.digest()); return enc ? b.toString(enc) : b }
}
export const createHash = (n: string): Digest => new Digest(HASH[n.toLowerCase().replace('-', '') as keyof typeof HASH].create())
export const createHmac = (n: string, key: string | Uint8Array): Digest => new Digest(hmac.create(HASH[n as 'sha256'], typeof key === 'string' ? Buffer.from(key) : key))
export const randomBytes = (n: number): Buffer => { const b = Buffer.alloc(n); for (let i = 0; i < n; i += 65536) crypto.getRandomValues(b.subarray(i, Math.min(n, i + 65536))); return b }
export const randomUUID = (): string => (crypto.randomUUID ? crypto.randomUUID() : randomBytes(16).toString('hex').replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5'))
export const randomInt = (a: number, b?: number): number => { const [lo, hi] = b === undefined ? [0, a] : [a, b]; return lo + (randomBytes(6).readUIntBE(0, 6) % (hi - lo)) }
export const timingSafeEqual = (a: Uint8Array, b: Uint8Array): boolean => a.length === b.length && a.every((x, i) => x === b[i])
export const createPublicKey = no('Key verification'), verify = no('Key verification'), createSign = no('Signing')
// zlib
const out = (b: Uint8Array): Buffer => Buffer.from(b)
export const gzipSync = (b: Uint8Array | string): Buffer => out(gzipRaw(Buffer.from(b as string))), gunzipSync = (b: Uint8Array): Buffer => out(gunzipRaw(b)), deflateSync = (b: Uint8Array): Buffer => out(zlibSync(b)), inflateSync = (b: Uint8Array): Buffer => out(unzlibSync(b))
export const deflateRawSync = (b: Uint8Array): Buffer => out(deflateBare(b)), inflateRawSync = (b: Uint8Array): Buffer => out(inflateBare(b))
const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 })
export const crc32 = (b: Uint8Array | string, start = 0): number => { let c = ~start >>> 0; for (const x of typeof b === 'string' ? Buffer.from(b) : b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0 }
export const gunzip = (b: Uint8Array, o: unknown, cb?: (e: Error | null, r?: Buffer) => void): void => { const f = (typeof o === 'function' ? o : cb) as (e: Error | null, r?: Buffer) => void; try { f(null, gunzipSync(b)) } catch (e) { f(e as Error) } }
export const createInflate = no('Streaming decompression'), createGunzip = no('Streaming decompression'), createBrotliDecompress = no('Streaming decompression'), brotliDecompressSync = no('Brotli'), createInflateRaw = no('Streaming decompression')
// util
export const promisify = (f: (...a: unknown[]) => void) => (...a: unknown[]): Promise<unknown> => new Promise((ok, bad) => f(...a, (e: unknown, r: unknown) => (e ? bad(e) : ok(r))))
export const inspect = (x: unknown): string => { try { return JSON.stringify(x) } catch { return String(x) } }
export const types = {}, TextDecoder = globalThis.TextDecoder, TextEncoder = globalThis.TextEncoder
// async_hooks: the browser has one student and mostly one task at a time, so the scope is the innermost one still running
export class AsyncLocalStorage<T> {
  private stack: T[] = []
  getStore(): T | undefined { return this.stack[this.stack.length - 1] }
  run<R>(store: T, fn: (...a: unknown[]) => R, ...a: unknown[]): R {
    this.stack.push(store)
    const pop = (): void => { const i = this.stack.lastIndexOf(store); if (i >= 0) this.stack.splice(i, 1) }
    try { const r = fn(...a); if (r instanceof Promise) return r.finally(pop) as R; pop(); return r } catch (e) { pop(); throw e }
  }
  exit<R>(fn: () => R): R { const s = this.stack; this.stack = []; try { return fn() } finally { this.stack = s } }
  enterWith(store: T): void { this.stack = [store] }
  disable(): void { this.stack = [] }
}
export class AsyncResource {}
// timers, url, module, streams, network, processes
export const setTimeout = (ms: number, v?: unknown): Promise<unknown> => new Promise((r) => globalThis.setTimeout(() => r(v), ms))
export const setImmediate = (v?: unknown): Promise<unknown> => new Promise((r) => globalThis.setTimeout(() => r(v), 0))
export const fileURLToPath = (u: string | URL): string => new globalThis.URL(u).pathname, pathToFileURL = (p: string): URL => new globalThis.URL('file://' + p), URL = globalThis.URL
export const createRequire = () => no('require')
export class Readable { static from = no('Streams'); static fromWeb = no('Streams') } export class Writable {} export class Transform {} export class PassThrough {} export class Duplex {}
export const pipeline = no('Streams'), finished = no('Streams')
export const request = no('Direct network access'), get = no('Direct network access'), createServer = no('A server'), connect = no('A socket'), createConnection = no('A socket'), lookup = no('DNS'), resolve4 = no('DNS'), isIP = (s: string): number => (/^\d+\.\d+\.\d+\.\d+$/.test(s) ? 4 : s.includes(':') ? 6 : 0), isIPv4 = (s: string): boolean => isIP(s) === 4, isIPv6 = (s: string): boolean => isIP(s) === 6
export class Agent {} export class Socket {} export class Server {} export class BlockList { addSubnet(): void {} addAddress(): void {} addRange(): void {} check(): boolean { return false } }
export const spawn = no('Running programs'), exec = no('Running programs'), execFile = (...a: unknown[]): void => { const cb = a[a.length - 1]; if (typeof cb === 'function') queueMicrotask(() => (cb as (e: Error) => void)(new Error('Running programs is not available in the web version.'))) }, execFileSync = no('Running programs'), spawnSync = no('Running programs'), fork = no('Running programs')
export class Worker { constructor() { no('Worker threads')() } } export const parentPort = null, isMainThread = true, workerData = null
