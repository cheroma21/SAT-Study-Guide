import { describe, expect, it } from 'vitest'
import { backupName, readBackup, writeBackup } from './backup'
import type { Files } from './storage'

const files: Files = new Map<string, Uint8Array | null>([['/data/settings.json', new TextEncoder().encode('{"a":"ñ"}')], ['/data/Packs/x/assets/i.png', Uint8Array.from({ length: 20_000 }, (_, i) => i % 256)], ['/data/Packs/old.json', null]])
const edit = async (change: (x: { files: Record<string, unknown> } & Record<string, unknown>) => void): Promise<string> => { const x = JSON.parse(await writeBackup('sat', files).text()); change(x); return JSON.stringify(x) }

describe('backup', () => {
  it('gives back the same files, deleted ones included', async () => {
    expect(readBackup('sat', await writeBackup('sat', files).text())).toEqual(files)
  })
  it('refuses what is not a whole backup of this app', async () => {
    expect(() => readBackup('sat', 'hello')).toThrow('not a backup')
    expect(() => readBackup('sat', 'null')).toThrow('not a backup')
    expect(() => readBackup('sat', '{"files":{}}')).toThrow('not a backup')
    const good = await writeBackup('sat', files).text()
    expect(() => readBackup('mathcounts', good)).toThrow('other study app')
    const newer = await edit((x) => { x.version = 2 }), empty = await edit((x) => { x.files = {} })
    expect(() => readBackup('sat', newer)).toThrow('newer version')
    expect(() => readBackup('sat', empty)).toThrow('empty')
    for (const [path, data] of [['/etc/x', ''], ['/data/../x', ''], ['/data/x', 5], ['/data/x', '%%%']] as const) {
      const bad = await edit((x) => { x.files[path] = data })
      expect(() => readBackup('sat', bad)).toThrow('damaged')
    }
  })
  it('names the file with the local day', () => { expect(backupName('Lodestar', new Date(2027, 0, 5))).toBe('Lodestar-backup-2027-01-05.json') })
})
