// Browsers may clear a site's storage when the disk is nearly full. A site can ask to be left out of that.
export const isProtected = async (): Promise<boolean> => (await navigator.storage?.persisted?.().catch(() => false)) ?? false
let asked: Promise<boolean> | null = null
/** Asked once per visit, when there is work to lose. Some browsers decide by themselves and others ask the student. */
export async function protect(again = false): Promise<boolean> {
  if (await isProtected()) return true
  if (again) asked = null
  return (asked ??= navigator.storage?.persist?.().catch(() => false) ?? Promise.resolve(false))
}
