import './globals'
import courseFiles from 'virtual:edition-courses'
import { EDITION } from '@shared/edition'
import { backupName, readBackup, writeBackup } from './backup'
import type { Sample } from './claudeModel'
import { keepOffline, useNewVersion } from './offline'
import { invoke, on } from './rpc'
import { disk } from './shims/fs'
import { claude, openStore, saveData, saveFile, within, type Files, type Store } from './storage'
import { isProtected, protect } from './protect'
import { claimTab } from './tab'

const say = (t: string): void => { const e = document.getElementById('boot'); if (e) e.textContent = t }
const SKIP = /-lock\/|\/(Cache|Logs|Browser Data|Models)\/|\.lock(\/|$)|\.tmp|\.bak$|~$|\/\.[^/]*$/
/** Course content comes with the app; only what the student changes is stored. */
const WRITE_LIMIT = 8_000_000

/** `flush` saves what is pending. After `freeze` this page saves nothing more: another tab, or a restored backup, has taken over. */
interface Saver { flush(): Promise<boolean>; freeze(): void; thaw(): void }

function keepSaved(store: Store): Saver {
  const dirty = new Set<string>()
  let running: Promise<void> | null = null, timer = 0, failed = false, frozen = false
  const write = async (): Promise<void> => {
    clearTimeout(timer); timer = 0
    while (dirty.size && !frozen) {
      const batch: Files = new Map()
      let big = false
      for (const path of dirty) { const data = disk.read(path); if (data && data.length > WRITE_LIMIT) big = true; else batch.set(path, data) }
      dirty.clear()
      if (big) { notice('That file is too large to save. You can use it until you close this page.'); setTimeout(() => notice(''), 9000) }
      if (!batch.size) break
      try { await store.save(batch); if (failed) { failed = false; notice('') } } catch (e) {
        console.error('[save]', [...batch.keys()], e)
        for (const path of batch.keys()) dirty.add(path)
        failed = true
        notice('Your last changes are not saved yet. Trying again.')
        break
      }
      if (store.kind === 'browser' && [...batch.keys()].some((p) => p.startsWith('/data/Packs/'))) void protect()
    }
    if (dirty.size && !frozen) timer = window.setTimeout(() => void flush(), failed ? 15_000 : 300)
  }
  const flush = async (): Promise<boolean> => { await (running ??= write().finally(() => { running = null; if (dirty.size && !timer && !frozen) timer = window.setTimeout(() => void flush(), 300) })); return !dirty.size }
  disk.onChange((path) => { if (!path.startsWith('/data/') || SKIP.test(path)) return; dirty.add(path); if (!timer && !running && !frozen) timer = window.setTimeout(() => void flush(), 900) })
  addEventListener('visibilitychange', () => { if (document.hidden) void flush() })
  addEventListener('pagehide', () => void flush())
  return { flush, freeze: () => { frozen = true; clearTimeout(timer); timer = 0 }, thaw: () => { frozen = false; if (dirty.size) void flush() } }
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
  let saver: Saver | null = null
  // each page works on its own copy of the files, so two open tabs would overwrite each other's work
  if (store.kind === 'browser') await claimTab(`study-${EDITION.id}`, async () => { await saver?.flush(); saver?.freeze() }, () => saver?.freeze())
  if (!claude()) await useNewVersion()
  // an unread notebook must never be overwritten by an empty one
  const files = await within(store.all(), 30_000)
  if (!files) { say('Your saved work could not be opened. Check your connection and reload the page.'); return }
  for (const [path, data] of files) { if (data) disk.load(path, data); else disk.drop(path) }
  if (!files.has('/data/settings.json')) disk.load('/data/settings.json', JSON.stringify({ version: 2, general: { language: 'en' }, data: { webSearch: false } }))
  const keeper = saver = keepSaved(store)
  const backup = async (): Promise<void> => {
    if (!await keeper.flush()) throw new Error('Your last changes could not be saved, so the backup would be incomplete. Try again.')
    await saveData(writeBackup(EDITION.id, await store.all()), backupName(EDITION.name))
  }
  const restore = async (f: File): Promise<void> => {
    const saved = readBackup(EDITION.id, await f.text())
    keeper.freeze()
    try { await store.replace!(saved) } catch (e) { keeper.thaw(); throw e }
    location.reload()
  }
  const wide = matchMedia('(min-width: 700px)').matches, android = /Android/i.test(navigator.userAgent)
  const { startBackend, connectClaude, receive, asset } = await import('./backend')
  Object.assign(window, { aula: { platform: android ? 'android' : wide ? 'ipados' : 'ios', remote: true, owner: true, manageAI: true, server: true, host: 'server', appStore: false, web: store.kind, invoke, on, pathForFile: receive, asset, saveSource: () => saveFile('source.tar.gz', `${EDITION.name}-source.tar.gz`), ...(store.kind === 'browser' ? { storage: { backup, restore, isProtected, protect } } : {}) } })
  startBackend()
  await import('@renderer/main')
  document.getElementById('boot')?.remove()
  if (!claude()) keepOffline()
  const sample = await claude()?.use('sample').catch(() => null) as Sample | null | undefined
  if (sample) await connectClaude(sample)
}
boot().catch((e) => { console.error(e); say('Something went wrong while opening the app. Reload the page to try again.') })
