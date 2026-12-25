// One tab at a time. A second tab can take over: the first saves its work, stops and says so.
const TAKE = 'study-take-over'

export function cover(text: string, button: string): Promise<void> {
  document.getElementById('taken')?.remove()
  const e = document.createElement('div'), p = document.createElement('p'), b = document.createElement('button')
  e.id = 'taken'; e.setAttribute('role', 'alertdialog'); e.setAttribute('aria-label', text)
  p.textContent = text; b.textContent = button
  e.append(p, b); document.body.append(e); b.focus()
  return new Promise((ok) => { b.onclick = () => { e.remove(); ok() } })
}

/** `leave` saves and stops this page when another tab asks for the work; `lost` stops it when the tab was taken without asking. */
export async function claimTab(name: string, leave: () => Promise<void>, lost: () => void): Promise<void> {
  if (!navigator.locks || typeof BroadcastChannel === 'undefined') return
  const channel = new BroadcastChannel(name)
  let release: (() => void) | null = null, left = false
  const stopped = async (): Promise<void> => {
    left = true
    await cover('This is now open in another tab. Your work there is up to date.', 'Use it here')
    sessionStorage.setItem(TAKE, '1')
    location.reload()
  }
  /** True once this tab has the lock, which it keeps until it closes or hands it over. */
  const take = (o: LockOptions): Promise<boolean> => new Promise((ok) => {
    navigator.locks.request(name, o, () => new Promise<void>((done) => { release = done; ok(true) }))
      .catch(() => { if (release && !left) { lost(); void stopped() } else ok(false) })
  })
  const wait = (ms: number): Promise<boolean> => take({ signal: AbortSignal.timeout(ms) })
  const ask = async (): Promise<void> => {
    channel.postMessage('leave')
    // a tab that is stuck does not answer
    if (!await wait(6000)) await take({ steal: true })
  }
  channel.onmessage = async () => {
    if (!release || left) return
    left = true
    try { await leave() } finally { release(); void stopped() }
  }
  let now = false
  try { now = sessionStorage.getItem(TAKE) === '1'; sessionStorage.removeItem(TAKE) } catch { /* storage blocked */ }
  if (now) return ask()
  // a tab that is being reloaded lets go a moment later
  if (await wait(1200)) return
  await cover('This is already open in another tab.', 'Use it here')
  await ask()
}
