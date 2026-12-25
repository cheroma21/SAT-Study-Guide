// Renames a web build's files to a/1.js, a/2.js… so the list of files stays the same from one build to the next.
//   node scripts/build/shortNames.mjs dist/sat
import { readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
const dir = process.argv[2], at = join(dir, 'a')
const names = readdirSync(at).sort((a, b) => a.split('.').pop().localeCompare(b.split('.').pop()) || (a < b ? -1 : 1))
const to = new Map(names.map((n, i) => [n, `${i + 1}.${n.split('.').pop()}`]))
const any = new RegExp([...names].sort((a, b) => b.length - a.length).map((n) => n.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&')).join('|'), 'g')
for (const f of [join(dir, 'index.html'), ...names.filter((n) => /\.(m?js|css)$/.test(n)).map((n) => join(at, n))]) {
  const text = readFileSync(f, 'utf8').replace(any, (n) => to.get(n))
  // raw control characters inside strings make some hosts take the file for a binary one
  writeFileSync(f, /js$/.test(f) ? text.replace(/[\0-\x08\x0b\x0c\x0e-\x1f\x7f]/g, (c) => `\\x${c.charCodeAt(0).toString(16).padStart(2, '0')}`) : text)
}
for (const [a, b] of to) renameSync(join(at, a), join(at, b))
