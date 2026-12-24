// Loads every generator and exposes the entry point used by the template engine.
import './mathcounts'
import './satMath'

export { GENERATORS, problemJSON, toMarkdown, type Generator, type RawProblem } from './core'
