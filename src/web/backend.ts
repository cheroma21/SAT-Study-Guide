// Starts the app's own backend inside the page. The parts that need a computer (other programs, a hidden browser for school
// platforms, updates, linked devices) answer with an honest empty state.
import { register as achievements } from '@main/electron/handlers/achievements'
import { register as ai } from '@main/electron/handlers/ai'
import { register as app } from '@main/electron/handlers/app'
import { register as assistant } from '@main/electron/handlers/assistant'
import { register as automations } from '@main/electron/handlers/automations'
import { register as calendar } from '@main/electron/handlers/calendar'
import { register as courses } from '@main/electron/handlers/courses'
import { register as documents } from '@main/electron/handlers/documents'
import { register as generation } from '@main/electron/handlers/generation'
import { register as search } from '@main/electron/handlers/search'
import { register as settings } from '@main/electron/handlers/settings'
import { register as study } from '@main/electron/handlers/study'
import { setModelOverride } from '@main/services/ai'
import { setDataRoot } from '@main/services/paths'
import { setSecretStore } from '@main/services/secrets'
import { loadSettings, updateSettings } from '@main/services/settings'
import { installUILanguage } from '@main/services/settings/uiLanguage'
import { createClaudeModel, type Sample } from './claudeModel'
import { assetMimeFor, resolveAssetUrl } from '@main/electron/protocol'
import { userFiles } from '@main/services/userFiles'
import { answer, emit, reading, setAssetURL } from './rpc'
import { disk } from './shims/fs'
import { saveFile } from './storage'

const KEY = 'study-secrets'
const saved = (): Record<string, string> => { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, string> } catch { return {} } }
const keep = (x: Record<string, string>): void => { try { localStorage.setItem(KEY, JSON.stringify(x)) } catch { /* storage blocked: the key lasts for this visit */ } }

export function startBackend(): void {
  setDataRoot('/data')
  let mem = saved()
  setSecretStore({ get: (k) => mem[k] ?? null, set: (k, v) => { mem = { ...mem, [k]: v }; keep(mem) }, delete: (k) => { const { [k]: _gone, ...rest } = mem; mem = rest; keep(mem) }, keys: () => Object.keys(mem) })
  setAssetURL(asset)
  loadSettings()
  installUILanguage(() => navigator.language)
  for (const [name, register] of Object.entries({ app, settings, courses, study, calendar, ai, assistant, achievements, search, documents, automations, generation })) {
    try { register() } catch (e) { console.error(`[backend] ${name}`, e) }
  }
  answer('app.powerState', () => ({ onBattery: false, idle: false, hidden: false, focused: true, locked: false }))
  answer('app.openLicenses', () => saveFile('licenses.txt', 'licenses.txt'))
  answer('app.notify', () => undefined)
  answer('updates.state', () => ({ status: 'unsupported', blocked: 'dev' }))
  answer('secrets.status', () => ({ locked: false, protection: 'basic' }))
  answer('remote.status', () => ({ enabled: false, server: true, tailnet: { state: 'off' }, devices: [] }))
  answer('live.state', () => null); answer('live.list', () => [])
  answer('platforms.list', () => []); answer('platforms.approvals', () => [])
  answer('agents.detect', () => ({ clis: [], servers: [], installedApps: [], codexManagedLoggedIn: false })); answer('local.catalog', () => ({ entries: [], recommended: [] }))
  answer('ai.consent', () => ({ needed: false, recipients: [] })); answer('ai.acceptConsent', () => ({ needed: false, recipients: [] }))
}

/** Claude answers from the page. Called when the host offers it, which can be some seconds after the app is on screen. */
export async function connectClaude(sample: Sample): Promise<void> {
  const limits = await sample.limits().catch(() => null)
  const model = createClaudeModel(sample, limits?.tools?.maxCount ?? 0)
  setModelOverride(() => model)
  emit('ai.changed', { reason: 'configure' } as never)
}
const opened = new Map<string, string>()
/** The address of a course picture or a document's original, read from the in-memory disk. */
export function asset(url: string): string {
  const path = resolveAssetUrl(url), data = path ? disk.read(path) : null
  if (!path || !data) return 'data:,'
  const key = `${path}:${data.length}`
  let u = opened.get(key)
  if (!u) opened.set(key, (u = URL.createObjectURL(new Blob([data as BlobPart], { type: assetMimeFor(path).type }))))
  return u
}
/** A file the student chose or dropped goes to the in-memory disk, and only then may the backend open it. */
export function receive(f: File): string {
  const path = `/tmp/uploads/${crypto.randomUUID().slice(0, 8)}/${f.name.replace(/[/\\]/g, '_')}`
  disk.load(path, new Uint8Array())
  userFiles.grant(path)
  const done = f.arrayBuffer().then((b) => disk.load(path, new Uint8Array(b))).catch((e: unknown) => console.error('[file]', e)).finally(() => reading.delete(done))
  reading.add(done)
  return path
}
export { updateSettings }
