// Build step for the editions: gives the app its own name and mark, as the license of Aula asks of modified versions.
import type { Plugin } from 'vite'
export const editionId = process.env.AULA_EDITION ?? 'aula'
const NAMES: Record<string, string> = { mathcounts: 'Numera', sat: 'Lodestar' }
export const editionName = NAMES[editionId]
export const editionDefine = { __AULA_EDITION__: JSON.stringify(editionId) }

export function editionPlugin(): Plugin {
  return {
    name: 'edition', enforce: 'pre',
    transform(code, id) {
      if (!editionName) return null
      const file = id.split('?')[0].replace(/\\/g, '/')
      if (/\/node_modules\//.test(file)) return null
      if (file.endsWith('/design/aulaMark.css')) return { code: code.replace(/\.\/paint\/arch(-small)?-(light|dark)\.webp/g, (_m, s: string | undefined, t: string) => `../../../../editions/${editionId}/mark${s ?? ''}-${t}.webp`), map: null }
      if (!/\/src\/.*\.(?:tsx?|json)$/.test(file) || !/\bAula\b/.test(code)) return null
      return { code: code.replace(/\bAula\b/g, editionName), map: null }
    },
    transformIndexHtml: (html) => (editionName ? html.replace(/\bAula\b/g, editionName) : html)
  }
}
