// The web version: the interface and its backend in one static folder, with nothing to install.
//   AULA_EDITION=mathcounts|sat npx vite build -c vite.web.config.ts   → dist/<edition>
import { copyFileSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { editionDefine, editionId, editionName, editionPlugin } from './scripts/build/edition'

if (!editionName) throw new Error('Set AULA_EDITION to mathcounts or sat')
const at = (p: string): string => resolve(__dirname, p)
const FILES = at(`resources/editions/${editionId}`)
const SEARCH: Record<string, string> = {
  mathcounts: 'Numera is a study app for the MathCounts middle school math competition. It has short lessons, problems with new numbers every time, spaced review of mistakes, flashcards, and timed Sprint, Target, Team and Countdown rounds. A Claude tutor gives hints. Watercolor and paper look. Also: math contest trainer, competition math practice, AMC 8 style prep.',
  sat: 'Lodestar is a study app for the digital SAT. It has short lessons, math problems with new numbers every time, a reading and writing question bank, spaced review of mistakes, flashcards, and full-length timed modules with an adaptive second math module. A Claude tutor gives hints. Watercolor and paper look. Also: SAT prep, test practice, college entrance exam trainer.'
}
const NODE = ['os', 'crypto', 'zlib', 'util', 'events', 'async_hooks', 'timers/promises', 'url', 'module', 'stream', 'stream/promises', 'stream/web', 'http', 'https', 'net', 'dns', 'dns/promises', 'tls', 'child_process', 'worker_threads', 'perf_hooks', 'readline', 'http2']

function web(): Plugin {
  return {
    name: 'web-edition', enforce: 'pre',
    async resolveId(id, from) {
      if (id === 'virtual:edition-courses') return '\0courses'
      const f = (from ?? '').replace(/\\/g, '/')
      if (/\/src\/main\/electron\/.*$/.test(f) && /(^|\/)rpc$/.test(id)) return at('src/web/rpc.ts')
      if (/\/src\/main\/electron\/handlers\//.test(f) && (/^\.\.\/(window|context-menu|secrets|power|browser|remote|print|shutdown|rasterizer)$/.test(id) || /^\.\/(live|rentalSession)$/.test(id))) return at('src/web/shims/desktop.ts')
      if (id === 'pdfjs-dist/legacy/build/pdf.mjs') return at('src/web/shims/pdfjs.ts')
      if (id === '@main/services/agents/provider') return at('src/web/shims/agents.ts')
      const n = id.replace(/^node:/, '')
      if (n === 'electron') return at('src/web/shims/electron.ts')
      if (n === 'fs' || n === 'fs/promises') return at('src/web/shims/fs.ts')
      if (n === 'path' || n === 'path/posix') return at('src/web/shims/path.ts')
      if (id.startsWith('node:') || (NODE.includes(id) && !f.includes('/node_modules/'))) return NODE.includes(n) ? at('src/web/shims/node.ts') : null
      return null
    },
    load(id) {
      if (id !== '\0courses') return null
      const out: Record<string, string> = {}
      const walk = (d: string, rel: string): void => { for (const x of readdirSync(d, { withFileTypes: true })) x.isDirectory() ? walk(join(d, x.name), `${rel}${x.name}/`) : (out[rel + x.name] = JSON.stringify(JSON.parse(readFileSync(join(d, x.name), 'utf8')))) }
      walk(FILES, '')
      return `export default ${JSON.stringify(out)}`
    },
    transformIndexHtml: (html) => html.replace('%TITLE%', editionId === 'sat' ? 'Lodestar SAT prep' : 'Numera MathCounts prep').replace('%SEARCH%', SEARCH[editionId]),
    writeBundle(o) {
      copyFileSync(at(`editions/${editionId}/icons/256x256.png`), join(o.dir!, 'icon.png'))
      const parts = ['NOTICE.md', 'LICENSE.md', 'out/THIRD_PARTY_LICENSES.txt'].filter((f) => existsSync(at(f))).map((f) => readFileSync(at(f), 'utf8'))
      writeFileSync(join(o.dir!, 'licenses.txt'), parts.join('\n\n' + '='.repeat(80) + '\n\n'))
    }
  }
}

/** Every browser that can run this reads .woff2, so the older KaTeX font files stay out. */
const woff2Only = (): Plugin => ({
  name: 'woff2-only', enforce: 'pre',
  transform: (code, id) => (/\.css(?:\?|$)/.test(id) && code.includes('KaTeX_') ? { code: code.replace(/,\s*url\([^)]*KaTeX_[^)]+\.(?:woff|ttf)\)\s*format\(["'](?:woff|truetype)["']\)/g, ''), map: null } : null)
})

const SHORT = { entryFileNames: 'a/[hash:8].js', chunkFileNames: 'a/[hash:8].js', assetFileNames: 'a/[hash:8][extname]' }
export default defineConfig({
  root: at('src/web'), base: './', publicDir: false,
  define: { ...editionDefine, __AULA_MAC_STORE__: 'false', __dirname: JSON.stringify('/app/out/main'), __filename: JSON.stringify('/app/out/main/index.js') },
  resolve: { alias: { '@shared': at('src/shared'), '@engine': at('src/engine'), '@main': at('src/main'), '@renderer': at('src/renderer/src') } },
  plugins: [web(), editionPlugin(), woff2Only(), react(), tailwindcss()],
  worker: { rollupOptions: { output: SHORT } },
  build: {
    minify: process.env.DEBUG_WEB ? false : 'esbuild',
    outDir: at(`dist/${editionId}`), emptyOutDir: true, target: 'es2022', chunkSizeWarningLimit: 9000, assetsInlineLimit: 0,
    rollupOptions: { output: { ...SHORT, manualChunks: (id) => (/highlight\.js/.test(id) ? 'highlight' : /\/node_modules\/(react|react-dom|scheduler|use-sync-external-store)\//.test(id) ? 'react' : /\/lucide-react\//.test(id) ? 'icons' : /\/locales\/(es|zh-CN)\//.test(id) ? 'languages' : /\/locales\/en\//.test(id) ? 'english' : undefined), experimentalMinChunkSize: 400_000 } }
  }
})
