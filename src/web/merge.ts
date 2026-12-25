// Puts together the work of two devices that both changed the same file since they last matched (`base`).
type J = null | boolean | number | string | J[] | { [k: string]: J }
type O = { [k: string]: J }
const isObj = (x: unknown): x is O => !!x && typeof x === 'object' && !Array.isArray(x)
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b)
/** Totals: what each device added counts. */
const TOTAL = new Set(['xp', 'minutes', 'attempts', 'correct', 'alpha', 'beta'])
/** How far the student got: the furthest counts. */
const FURTHEST = new Set(['lessonStep', 'streak'])
/** Pieces that make sense only whole. */
const WHOLE = new Set(['examRun', 'activeExercise', 'lastExercise', 'activeInput', 'remediation'])
/** Records with a date of last use are taken whole from the device that used them last. */
const USED = ['lastReview', 'lastSeen']
const DATE = /^\d{4}-\d\d-\d\dT/

const keyOf = (x: J): string | null => { const k = isObj(x) ? x.id ?? x.day : x; return typeof k === 'string' || typeof k === 'number' ? String(k) : null }

function mergeList(b: J | undefined, l: J[], r: J[]): J[] {
  if ([...l, ...r].some((x) => keyOf(x) === null)) return Array.isArray(b) && !same(b, l) ? l : r
  const by = (xs: J[]): Map<string, J> => new Map(xs.map((x) => [keyOf(x)!, x]))
  const B = by(Array.isArray(b) && b.every((x) => keyOf(x) !== null) ? b : []), L = by(l), R = by(r), out: J[] = []
  for (const k of new Set([...R.keys(), ...L.keys()])) {
    const x = pick(k, B.get(k), L.get(k), R.get(k))
    if (x !== undefined) out.push(x)
  }
  const when = (x: J): string | null => (isObj(x) ? (typeof x.date === 'string' ? x.date : typeof x.day === 'string' ? x.day : null) : null)
  return out.every((x) => when(x) !== null) ? out.sort((x, y) => (when(x)! < when(y)! ? -1 : when(x)! > when(y)! ? 1 : 0)) : out
}

/** `undefined` means that the value is not there. */
function pick(key: string, b: J | undefined, l: J | undefined, r: J | undefined): J | undefined {
  if (same(l, r) || same(r, b)) return l
  if (same(l, b)) return r
  // deleted on one device and changed on the other: the change stays
  if (l === undefined || r === undefined) return l ?? r
  // a device that has just joined takes what is already saved
  const other = b === undefined ? r : l
  if (WHOLE.has(key)) return other
  if (Array.isArray(l) && Array.isArray(r)) return mergeList(b, l, r)
  if (isObj(l) && isObj(r)) {
    for (const u of USED) if (typeof l[u] === 'string' && typeof r[u] === 'string') return l[u] >= r[u] ? l : r
    const B = isObj(b) ? b : {}, out: O = {}
    for (const k of new Set([...Object.keys(r), ...Object.keys(l)])) {
      const x = pick(k, Object.hasOwn(B, k) ? B[k] : undefined, Object.hasOwn(l, k) ? l[k] : undefined, Object.hasOwn(r, k) ? r[k] : undefined)
      if (x !== undefined) Object.defineProperty(out, k, { value: x, enumerable: true, writable: true, configurable: true })
    }
    return out
  }
  if (typeof l === 'number' && typeof r === 'number') {
    if (TOTAL.has(key)) return typeof b === 'number' ? Math.max(l, r, l + r - b) : Math.max(l, r)
    if (FURTHEST.has(key)) return Math.max(l, r)
  }
  if (typeof l === 'string' && typeof r === 'string' && DATE.test(l) && DATE.test(r)) return l > r ? l : r
  if (key === 'lessonDone' || key === 'diagnosticDone') return l === true || r === true
  return other
}

export const mergeJSON = (base: unknown, local: unknown, remote: unknown): unknown => pick('', base as J | undefined, local as J, remote as J)

/** `null` means deleted; `base` is null when these devices never matched. */
export function mergeFile(path: string, base: Uint8Array | null, local: Uint8Array | null, remote: Uint8Array | null): Uint8Array | null {
  if (!local || !remote) return local ?? remote
  const text = (x: Uint8Array): string => new TextDecoder().decode(x), bytes = (s: string): Uint8Array => new TextEncoder().encode(s)
  if (path.endsWith('.jsonl')) return bytes([...new Set((text(remote) + '\n' + text(local)).split('\n').filter(Boolean))].join('\n') + '\n')
  // course content is written as a whole
  if (path.endsWith('.json') && !/\/skills\/|\/pack\.json$/.test(path)) {
    try { return bytes(JSON.stringify(mergeJSON(base ? JSON.parse(text(base)) : undefined, JSON.parse(text(local)), JSON.parse(text(remote))), null, 2)) } catch { /* not readable: kept whole below */ }
  }
  return base ? local : remote
}
