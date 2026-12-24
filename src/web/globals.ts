// Globals the backend expects. Must be the first import of the page.
import { Buffer } from 'buffer'
const g = globalThis as Record<string, unknown>
g.Buffer = Buffer
g.global = globalThis
g.process = {
  platform: 'linux', arch: 'x64', pid: 1, env: { AULA_HOME: '/data', AULA_NO_UPDATES: '1' }, versions: { node: '22.0.0', electron: '0' }, version: 'v22.0.0', argv: [], execPath: '/app', resourcesPath: '/app/resources', type: 'renderer',
  cwd: () => '/', uptime: () => performance.now() / 1000, nextTick: (f: (...a: unknown[]) => void, ...a: unknown[]) => queueMicrotask(() => f(...a)), hrtime: Object.assign(() => [0, 0], { bigint: () => BigInt(Math.round(performance.now() * 1e6)) }),
  memoryUsage: () => ({ rss: 0, heapUsed: 0, heapTotal: 0, external: 0 }), on: () => undefined, once: () => undefined, off: () => undefined, removeListener: () => undefined, emitWarning: () => undefined, kill: () => { throw Object.assign(new Error('ESRCH'), { code: 'ESRCH' }) }, exit: () => undefined,
  stdout: { write: () => true }, stderr: { write: () => true }
}
// pages without cross-origin isolation do not have it, and a library checks for it when it loads
g.SharedArrayBuffer ??= class SharedArrayBuffer {}
g.setImmediate = (f: (...a: unknown[]) => void, ...a: unknown[]) => setTimeout(f, 0, ...a)
g.clearImmediate = (t: number) => clearTimeout(t)
// Node timers can be told not to keep the process alive
for (const n of ['ref', 'unref']) if (!(n in Number.prototype)) Object.defineProperty(Number.prototype, n, { value(this: number) { return this }, configurable: true })
