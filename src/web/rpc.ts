// The same calls the desktop interface makes, answered inside the page (replaces src/main/electron/rpc.ts).
import type { RpcArgs, RpcEnvelope, RpcEvent, RpcMethod, RpcPayload, RpcResult } from '@shared/ipc'
import { AulaError, toErrorInfo } from '@main/services/errors'
import { log } from '@main/services/log'

export interface RpcContext { sender: never; remote?: { deviceId: string } }
type Handler<M extends RpcMethod> = (args: RpcArgs<M>, ctx: RpcContext) => Promise<RpcResult<M>> | RpcResult<M>
const handlers = new Map<string, (args: unknown, ctx: RpcContext) => unknown>()
const listeners = new Map<string, Set<(p: unknown) => void>>()
const taps = new Set<(event: string, payload: unknown) => void>()

export function handle<M extends RpcMethod>(method: M, fn: Handler<M>): void { handlers.set(method, fn as never) }
export function answer(method: string, fn: (args: unknown) => unknown): void { handlers.set(method, fn) }
const copy = <T>(x: T): T => { try { return x === undefined ? x : structuredClone(x) } catch { return JSON.parse(JSON.stringify(x)) as T } }
export function emit<E extends RpcEvent>(event: E, payload: RpcPayload<E>): void {
  // like a message between processes: later, and never the same object
  const p = copy(payload)
  queueMicrotask(() => { for (const fn of [...(listeners.get(event) ?? [])]) { try { fn(p) } catch (e) { console.error(event, e) } } })
  for (const t of taps) t(event, p)
}
export function onEmit(tap: (event: string, payload: unknown) => void): () => void { taps.add(tap); return () => { taps.delete(tap) } }
export function on(event: string, fn: (p: unknown) => void): () => void { const s = listeners.get(event) ?? new Set(); listeners.set(event, s); s.add(fn); return () => { s.delete(fn) } }
/** Chosen files that are still being read. Calls wait for them, because the interface already has their paths. */
export const reading = new Set<Promise<void>>()
/** File addresses in an answer become addresses this page can open. */
let assetURL: (url: string) => string = (u) => u
export const setAssetURL = (fn: typeof assetURL): void => { assetURL = fn }
const WITH_FILES = /^(documents|assistant|courses)\./
function open<T>(x: T): T {
  if (typeof x === 'string') return (x.startsWith('aula-asset://') ? assetURL(x) : x) as T
  if (!x || typeof x !== 'object' || ArrayBuffer.isView(x) || x instanceof ArrayBuffer) return x
  for (const k of Object.keys(x)) { const v = (x as Record<string, unknown>)[k]; if (v && (typeof v === 'object' || typeof v === 'string')) (x as Record<string, unknown>)[k] = open(v) }
  return x
}
export async function invoke(method: string, args: unknown): Promise<RpcEnvelope<unknown>> {
  const fn = handlers.get(method)
  if (!fn) return { ok: false, error: { message: 'This part of the app is not available in the web version.', code: 'unavailable' } }
  if (reading.size) await Promise.all(reading)
  try { const value = copy(await fn(copy(args), { sender: undefined as never, remote: undefined })); return { ok: true, value: WITH_FILES.test(method) ? open(value) : value } } catch (err) {
    const info = toErrorInfo(err)
    if (!(err instanceof AulaError)) log.error(method, err)
    return { ok: false, error: info }
  }
}
export const trustWebContents = (): void => undefined, setTrustedPage = (): void => undefined, installRpc = (): void => undefined
export const dispatchRemote = (method: string, args: unknown): Promise<RpcEnvelope<unknown>> => invoke(method, args)
