// The web version keeps the student's work in this browser: a copy to keep or move, and whether the browser may clear it.
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, ConfirmDialog, Icon, toast } from '@renderer/design'
import { GitHubSync, type GitHubBridge } from './GitHubSync'

interface BrowserStorageBridge {
  github: GitHubBridge | null
  backup(): Promise<void>
  restore(file: File): Promise<void>
  isProtected(): Promise<boolean>
  protect(again?: boolean): Promise<boolean>
}

export function BrowserStorage() {
  const { t } = useTranslation(['settings', 'common'])
  const storage = (window.aula as { storage?: BrowserStorageBridge } | undefined)?.storage
  const picker = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [kept, setKept] = useState<boolean | null>(null)
  useEffect(() => { void storage?.isProtected().then(setKept) }, [storage])
  if (!storage) return null
  const failed = (e: unknown): void => { toast.error((e as Error).message) }
  const protect = async (): Promise<void> => {
    const ok = await storage.protect(true)
    setKept(ok)
    if (!ok) toast.error(t('web.protectNo'))
  }
  return (
    <div className="mt-3 flex flex-col gap-3" data-testid="browser-storage">
      {storage.github && <GitHubSync github={storage.github} />}
      <div className="flex flex-wrap gap-2">
        <Button size="md" icon={<Icon name="archive" size={15} />} onClick={() => void storage.backup().then(() => toast.success(t('web.backupDone')), failed)}>{t('web.backup')}</Button>
        <Button size="md" variant="ghost" onClick={() => picker.current?.click()}>{t('web.restore')}</Button>
        {kept === false && <Button size="md" variant="ghost" onClick={() => void protect()}>{t('web.protect')}</Button>}
      </div>
      <p className="t-footnote text-text3">{t('web.backupHint')} {kept !== null && t(kept ? 'web.protected' : 'web.unprotected')}</p>
      <input ref={picker} type="file" accept=".json,application/json" hidden onChange={(e) => { setFile(e.target.files?.[0] ?? null); e.target.value = '' }} />
      <ConfirmDialog
        open={!!file}
        onClose={() => setFile(null)}
        onConfirm={() => { if (file) void storage.restore(file).catch(failed) }}
        title={t('web.restoreConfirm')}
        description={t('web.restoreBody', { file: file?.name ?? '' })}
        confirmLabel={t('web.restoreAction')}
        cancelLabel={t('common:actions.cancel')}
        danger
      />
    </div>
  )
}
