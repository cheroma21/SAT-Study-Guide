// Turns this checkout into one edition, ready to build and package: node scripts/edition.mjs mathcounts|sat
import { cpSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
const id = process.argv[2], E = { mathcounts: ['Numera', 'Study app for MathCounts, based on Aula'], sat: ['Lodestar', 'Study app for the digital SAT, based on Aula'] }[id]
if (!E) throw new Error('usage: node scripts/edition.mjs mathcounts|sat')
const [name, description] = E, low = name.toLowerCase(), d = `editions/${id}`
cpSync(`${d}/icon.png`, 'build/icon.png'); cpSync(`${d}/icon.png`, 'resources/icon.png'); cpSync(`${d}/icon.ico`, 'build/icon.ico'); cpSync(`${d}/icons`, 'build/icons', { recursive: true })
for (const f of ['tray.png', 'trayTemplate.png']) { cpSync(`${d}/tray.png`, `resources/tray/${f}`); cpSync(`${d}/tray@2x.png`, `resources/tray/${f.replace('.png', '@2x.png')}`) }
for (const f of ['build/icon.icns', 'build/Assets.car', 'build/icon.icon', 'resources/demo-course', 'resources/updates']) rmSync(f, { recursive: true, force: true })
for (const x of readdirSync('resources/editions')) if (x !== id) rmSync(`resources/editions/${x}`, { recursive: true })
const p = JSON.parse(readFileSync('package.json', 'utf8'))
Object.assign(p, { name: low, productName: name, version: '1.0.0', description }); delete p.repository; delete p.homepage; delete p.bugs
writeFileSync('package.json', JSON.stringify(p, null, 2) + '\n')
let y = readFileSync('electron-builder.yml', 'utf8')
y = y.replace(/^appId:.*/m, `appId: local.${low}`).replace(/^productName:.*/m, `productName: ${name}`).replace(/Aula-/g, `${name}-`).replace(/^publish:[\s\S]*?(?=^\S|(?![\s\S]))/m, 'publish: null\n').replace(/^releaseInfo:[\s\S]*?(?=^\S|(?![\s\S]))/m, '')
writeFileSync('electron-builder.yml', y)
console.log(`${name} is ready: AULA_EDITION=${id} npm run build`)
