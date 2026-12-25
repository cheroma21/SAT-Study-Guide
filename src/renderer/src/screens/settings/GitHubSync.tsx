// The web version can keep the student's work in a private GitHub repository, so that any browser continues it.
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, TextField, toast } from '@renderer/design'

interface Status { state: 'off' | 'ok' | 'busy' | 'waiting' | 'stopped'; repo?: string; at?: number; message?: string }
export interface GitHubBridge {
  listen(fn: (s: Status) => void): () => void
  connect(repo: string, token: string): Promise<void>
  disconnect(): void
  save(): Promise<void>
}
const NEW_REPO = 'https://github.com/new?name=sat-study-notebook&visibility=private'
const NEW_TOKEN = 'https://github.com/settings/personal-access-tokens/new?name=SAT+study+notebook&expires_in=365&contents=write'

export function GitHubSync({ github }: { github: GitHubBridge }) {
  const { t, i18n } = useTranslation('settings')
  const [status, setStatus] = useState<Status>({ state: 'off' })
  const [repo, setRepo] = useState('')
  const [token, setToken] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => github.listen(setStatus), [github])
  const run = async (what: () => Promise<void>): Promise<void> => {
    setBusy(true)
    try { await what() } catch (e) { toast.error((e as Error).message) } finally { setBusy(false) }
  }
  const connected = !!status.repo && !(busy && token)
  const line = status.state === 'ok' ? t('web.ghOk', { time: new Date(status.at ?? 0).toLocaleTimeString(i18n.language, { hour: 'numeric', minute: '2-digit' }) })
    : status.state === 'busy' ? t('web.ghBusy') : t(status.state === 'stopped' ? 'web.ghStopped' : 'web.ghWaiting')
  const link = (url: string, text: string) => <a className="text-accent-text underline" href={url} target="_blank" rel="noopener noreferrer">{text}</a>
  return (
    <div className="flex flex-col gap-2 pb-3" data-testid="github-sync">
      <h3 className="t-callout font-semibold">{t('web.ghTitle')}</h3>
      <p className="t-footnote text-text3">{t('web.ghHint')}</p>
      {connected && (
        <>
          <p className="t-callout" role="status">{link(`https://github.com/${status.repo}`, status.repo ?? '')} · {line}</p>
          {status.message && <p className="t-footnote text-warning">{status.message}</p>}
          <div className="flex flex-wrap gap-2">
            <Button size="md" loading={busy || status.state === 'busy'} onClick={() => void run(() => github.save())}>{t('web.ghSave')}</Button>
            <Button size="md" variant="ghost" onClick={() => { setRepo(status.repo ?? ''); github.disconnect(); toast.success(t('web.ghDisconnected')) }}>{t('web.ghDisconnect')}</Button>
          </div>
        </>
      )}
      {(!connected || status.state === 'stopped') && (
        <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); void run(async () => { await github.connect(repo || status.repo || '', token); setToken('') }) }}>
          <ol className="t-callout list-decimal pl-5">
            <li>{link(NEW_REPO, t('web.ghStep1'))}</li>
            <li>{link(NEW_TOKEN, t('web.ghStep2'))}. <span className="text-text2">{t('web.ghStep2Hint')}</span></li>
          </ol>
          <TextField value={repo} onChange={(e) => setRepo(e.target.value)} placeholder={t('web.ghRepo')} aria-label={t('web.ghRepo')} autoCapitalize="off" autoCorrect="off" spellCheck={false} />
          <TextField type="password" value={token} onChange={(e) => setToken(e.target.value)} placeholder={t('web.ghToken')} aria-label={t('web.ghToken')} autoComplete="off" />
          <p className="t-footnote text-text3">{t('web.ghKeyNote')}</p>
          <div><Button size="md" type="submit" loading={busy}>{t('web.ghConnect')}</Button></div>
        </form>
      )}
    </div>
  )
}
