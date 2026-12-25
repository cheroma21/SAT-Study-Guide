// The student's saved work as one file, to keep a copy or move to another browser or device. API keys are never in it: they
// are kept apart from the work (localStorage, see backend.ts).
import { b64, unb64, type Files } from './storage'

const FORMAT = 'study-backup'
export const backupName = (app: string, day = new Date()): string => `${app}-backup-${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}.json`

export function writeBackup(edition: string, files: Files): Blob {
  const out = Object.fromEntries([...files].map(([path, data]) => [path, data && b64(data)]))
  return new Blob([JSON.stringify({ format: FORMAT, version: 1, edition, savedAt: new Date().toISOString(), files: out })], { type: 'application/json' })
}

const parse = (text: string): { format?: unknown; version?: unknown; edition?: unknown; files?: unknown } | null => { try { return JSON.parse(text) } catch { return null } }

/** Throws, with a text for the student, unless the whole file is a backup of this app. */
export function readBackup(edition: string, text: string): Files {
  const x = parse(text)
  if (x?.format !== FORMAT || !x.files || typeof x.files !== 'object') throw new Error('This file is not a backup.')
  if (x.version !== 1) throw new Error('This backup was made with a newer version. Reload the page and try again.')
  if (x.edition !== edition) throw new Error('This backup is from the other study app.')
  const files: Files = new Map()
  for (const [path, data] of Object.entries(x.files)) {
    if (!path.startsWith('/data/') || path.split('/').some((p) => p === '..' || p === '.') || (data !== null && typeof data !== 'string')) throw new Error('This backup is damaged.')
    try { files.set(path, data === null ? null : unb64(data)) } catch { throw new Error('This backup is damaged.') }
  }
  if (!files.size) throw new Error('This backup is empty.')
  return files
}
