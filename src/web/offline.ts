// Registers the service worker that scripts/build/offline.mjs writes. It keeps the whole app on the device, so it opens
// without a connection. A new version is downloaded in the background and used the next time the page is opened.
const within = <T>(p: Promise<T>, ms: number): Promise<T | undefined> => Promise.race([p, new Promise<undefined>((r) => setTimeout(r, ms))])

/** Call before the app opens. Reloads the page if a newer version is ready. */
export async function useNewVersion(): Promise<void> {
  if (!('serviceWorker' in navigator)) return
  try {
    const now = await navigator.serviceWorker.getRegistration('./')
    // only this tab has the app open, so a version that is waiting can start now
    if (now?.waiting && navigator.serviceWorker.controller) {
      const changed = new Promise<true>((ok) => navigator.serviceWorker.addEventListener('controllerchange', () => ok(true), { once: true }))
      now.waiting.postMessage('start')
      if (await within(changed, 4000)) { location.reload(); await new Promise(() => undefined) }
    }
  } catch (e) { console.warn('[offline]', e) }
}
/** Call once the app is on screen, so that the download does not slow down the first visit. */
export function keepOffline(): void {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch((e: unknown) => console.warn('[offline]', e))
}
