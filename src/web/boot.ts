import './globals'
import courseFiles from 'virtual:edition-courses'
import { EDITION } from '@shared/edition'
import type { Sample } from './claudeModel'
import { invoke, on } from './rpc'
import { disk } from './shims/fs'
import { claude, openStore, saveFile, within, type Store } from './storage'

const say = (t: string): void => { const e = document.getElementById('boot'); if (e) e.textContent = t }
const SKIP = /-lock\/|\/(Cache|Logs|Browser Data|Models)\/|\.lock(\/|$)|\.tmp|\.bak$|~$|\/\.[^/]*$/
/** Course content comes with the app; only what the student changes is stored. */
const WRITE_LIMIT = 8_000_000

function keepSaved(store: Store): void {
  const dirty = new Set<string>()
  let busy = false, timer = 0, failed = false
  const flush = async (): Promise<void> => {
    if (busy) return
    busy = true; clearTimeout(timer); timer = 0
    while (dirty.size) {
      const path = dirty.values().next().value as string
      dirty.delete(path)
      const data = disk.read(path)
      if (data && data.length > WRITE_LIMIT) { notice('That file is too large to save. You can use it until you close this page.'); setTimeout(() => notice(''), 9000); continue }
      try { await store.put(path, data); if (failed) { failed = false; notice('') } } catch (e) {
        console.error('[save]', path, e)
        dirty.add(path); failed = true
        notice('Your last changes are not saved yet. Trying again.')
        break
      }
    }
    busy = false
    if (dirty.size) timer = window.setTimeout(() => void flush(), failed ? 15_000 : 300)
  }
  disk.onChange((path) => { if (!path.startsWith('/data/') || SKIP.test(path)) return; dirty.add(path); if (!timer && !busy) timer = window.setTimeout(() => void flush(), 900) })
  addEventListener('visibilitychange', () => { if (document.hidden) void flush() })
  addEventListener('pagehide', () => void flush())
}
function notice(text: string): void {
  let e = document.getElementById('save-note')
  if (!text) return void e?.remove()
  if (!e) { e = document.createElement('div'); e.id = 'save-note'; e.setAttribute('role', 'status'); document.body.append(e) }
  e.textContent = text
}

async function boot(): Promise<void> {
  say('Opening your notebook…')
  for (const [path, text] of Object.entries(courseFiles)) disk.load(`/data/Packs/${path}`, text)
  const store = await openStore(EDITION.id)
  // an unread notebook must never be overwritten by an empty one
  const files = await within(store.all(), 30_000)
  if (!files) { say('Your saved work could not be opened. Check your connection and reload the page.'); return }
  for (const [path, data] of files) { if (data) disk.load(path, data); else disk.drop(path) }
  if (!files.has('/data/settings.json')) disk.load('/data/settings.json', JSON.stringify({ version: 2, general: { language: 'en' }, data: { webSearch: false } }))
  keepSaved(store)
  const wide = matchMedia('(min-width: 700px)').matches, android = /Android/i.test(navigator.userAgent)
  const { startBackend, connectClaude, receive, asset } = await import('./backend')
  Object.assign(window, { aula: { platform: android ? 'android' : wide ? 'ipados' : 'ios', remote: true, owner: true, manageAI: true, server: true, host: 'server', appStore: false, web: store.kind, invoke, on, pathForFile: receive, asset, saveSource: () => saveFile('source.tar.gz', `${EDITION.name}-source.tar.gz`) } })
  startBackend()
  await import('@renderer/main')
  document.getElementById('boot')?.remove()
  const sample = await claude()?.use('sample').catch(() => null) as Sample | null | undefined
  if (sample) await connectClaude(sample)
}
boot().catch((e) => { console.error(e); say('Something went wrong while opening the app. Reload the page to try again.') })
