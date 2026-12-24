// i18n de la interfaz: es (base), en y zh-CN. Cada pantalla tiene su espacio de nombres en locales/<idioma>/<espacio>.json.
// Variantes por dispositivo: en un teléfono o una tableta, una clave `<clave>_device` sustituye a `<clave>` (lo que
// depende de la ventana del equipo) y, si se maneja con el dedo, `<clave>_touch` también (sin «haz clic», «pasa el ratón»,
// teclas ni rueda). Es el mismo sufijo que el «contexto» de i18next: `t(clave, { context: 'touch' })` también vale.
// Solo los 5 espacios base van en el paquete inicial; los demás (14) se cargan bajo demanda junto con su pantalla.
import { pickLanguage, type UILang } from '@shared/settings/interfaceLanguage'
import { EDITION, isEdition } from '@shared/edition'
import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { isTouchOnly } from '@renderer/design/input'

const coreFiles = import.meta.glob('./locales/*/{common,home,updates,security,palette}.json', { eager: true }) as Record<
  string,
  { default: Record<string, unknown> }
>
const lazyFiles = import.meta.glob('./locales/*/*.json') as Record<string, () => Promise<{ default: Record<string, unknown> }>>

/** Cambia en el árbol de textos cada `<clave>` que tenga variante `<clave><sufijo>` por esa variante. */
export function applyVariants(node: Record<string, unknown>, suffix: string): void {
  for (const [k, v] of Object.entries(node)) {
    if (v && typeof v === 'object' && !Array.isArray(v)) applyVariants(v as Record<string, unknown>, suffix)
    else if (typeof v === 'string' && k.endsWith(suffix) && k.length > suffix.length) node[k.slice(0, -suffix.length)] = v
  }
}

const device = typeof window !== 'undefined' && (window.aula as { remote?: boolean } | undefined)?.remote === true
const touch = isTouchOnly()

/** The welcome of an edition: its course is already there, so the first step is to open it. */
const EDITION_WELCOME = {
  hello: `Get ready for ${EDITION.test}.`,
  helloBody: `I’m ${EDITION.name}. Your course is ready: short lessons, problems with new numbers every time, flashcards and full timed ${EDITION.id === 'sat' ? 'modules' : 'rounds'}. What you miss comes back until you have it.`,
  aiTitle: 'Connect an AI (optional)',
  aiBody: 'Lessons, practice and timed tests work without one. An AI adds the tutor chat and lets me build new courses from your own materials.',
  platformBody: 'Canvas, Moodle, Classroom, Blackboard… Sign in once to bring in your school dates and materials. Optional.',
  doneBody: 'Open the course and start with the first lesson, or go straight to a timed one.',
  create: 'Build another course',
  explore: 'Open my course'
}

const EDITION_COURSE = { notes: 'How the test works' }
/** Both tests give a score, not a grade. */
const scores = (x: Record<string, unknown>): Record<string, unknown> => JSON.parse(JSON.stringify(x).replace(/([Ee])stimated grade/g, '$1stimated score').replace(/your grade most/g, 'your score most')) as Record<string, unknown>

/** Aplica variantes `_device`/`_touch` solo al espacio que se carga (sin clonar el idioma inactivo). */
export function prepareBundle(source: Record<string, unknown>, lang?: string, ns?: string): Record<string, unknown> {
  const raw = isEdition && lang === 'en' ? scores({ ...source, ...(ns === 'onboarding' ? EDITION_WELCOME : ns === 'course' ? EDITION_COURSE : {}) }) : source
  if (!device && !touch) return raw
  const copy = structuredClone(raw)
  if (device) applyVariants(copy, '_device')
  if (touch) applyVariants(copy, '_touch')
  return copy
}

export { pickLanguage, UI_LANGUAGES as SUPPORTED, type UILang } from '@shared/settings/interfaceLanguage'

const initialLng = pickLanguage(undefined, typeof navigator !== 'undefined' ? navigator.language : 'en')

const resources: Record<string, Record<string, Record<string, unknown>>> = {}
for (const [path, mod] of Object.entries(coreFiles)) {
  const m = /\.\/locales\/([\w-]+)\/([\w-]+)\.json$/.exec(path)
  if (!m) continue
  const [, lang, ns] = m
  ;(resources[lang] ??= {})[ns] = lang === initialLng ? prepareBundle(mod.default) : mod.default
}

const preparedCoreLangs = new Set<string>([initialLng])

function ensureCoreVariants(lang: string): void {
  if ((!device && !touch) || preparedCoreLangs.has(lang)) return
  preparedCoreLangs.add(lang)
  const bucket = resources[lang]
  if (!bucket) return
  for (const [ns, data] of Object.entries(bucket)) {
    const next = prepareBundle(data)
    bucket[ns] = next
    i18n.addResourceBundle(lang, ns, next, true, true)
  }
}

const lazyBackend = {
  type: 'backend' as const,
  init(): void {
    /* sin configuración */
  },
  read(language: string, namespace: string, callback: (err: unknown, data?: Record<string, unknown>) => void): void {
    const load = lazyFiles[`./locales/${language}/${namespace}.json`]
    if (!load) {
      callback(null, {})
      return
    }
    load().then(
      (m) => callback(null, prepareBundle(m.default, language, namespace)),
      (err) => callback(err)
    )
  }
}

void i18n
  .use(lazyBackend)
  .use(initReactI18next)
  .init({
    resources,
    partialBundledLanguages: true,
    load: 'currentOnly',
    lng: initialLng,
    fallbackLng: 'en',
    defaultNS: 'common',
    ns: ['common', 'home', 'updates', 'security', 'palette'],
    interpolation: { escapeValue: false },
    returnNull: false,
    react: { useSuspense: false }
  })

const requestedNamespaces = new Set<string>(['common', 'home', 'updates', 'security', 'palette'])

/** Carga bajo demanda espacios de nombres adicionales y los recuerda para futuros cambios de idioma. */
export function loadNamespaces(namespaces: readonly string[]): Promise<void> {
  const missing: string[] = []
  for (const ns of namespaces) {
    requestedNamespaces.add(ns)
    if (!i18n.hasLoadedNamespace(ns)) missing.push(ns)
  }
  return missing.length ? i18n.loadNamespaces(missing) : Promise.resolve()
}

export function setLanguage(lang: UILang): void {
  ensureCoreVariants(lang)
  if (i18n.language !== lang) {
    void i18n.changeLanguage(lang).then(() => {
      const missing = [...requestedNamespaces].filter((ns) => !i18n.hasLoadedNamespace(ns))
      if (missing.length) return i18n.loadNamespaces(missing)
      return undefined
    })
  }
  if (typeof document !== 'undefined') document.documentElement.lang = lang
}

export default i18n
