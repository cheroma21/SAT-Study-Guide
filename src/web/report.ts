// The notes that go to GitHub next to the app's own files, for reading there: missed questions and the schedule.
import { correctAnswerMarkdown } from '@engine/grading'
import { mistakesNotebook } from '@engine/study'
import type { CalendarEventView } from '@shared/calendar'
import { decodePack, decodeProgress, decodeSkill, type Block, type Exercise, type Pack, type Skill, type StudyProgress } from '@shared/schema'

export interface Course { pack: Pack; skills: Skill[]; progress: StudyProgress }
/** Reads a course from its folder. `files` are all the paths there are. */
export function courseFromFiles(dir: string, files: string[], read: (path: string) => unknown): Course {
  return {
    pack: decodePack(read(`${dir}/pack.json`)), skills: files.filter((f) => f.startsWith(`${dir}/skills/`) && f.endsWith('.json')).map((f) => decodeSkill(read(f))),
    progress: decodeProgress(files.includes(`${dir}/progress.json`) ? read(`${dir}/progress.json`) : {})
  }
}
const day = (d: Date): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const dayOf = (iso: string): string => { const d = new Date(iso); return isNaN(+d) ? '' : day(d) }
const text = (blocks: Block[]): string => blocks.map((b) => (b.type === 'text' ? b.md : '')).filter(Boolean).join('\n\n')
const cell = (s: string): string => s.replace(/\s*\n\s*/g, ' ').replace(/\|/g, '\\|')
const quote = (s: string): string => s.split('\n').map((l) => `> ${l}`.trimEnd()).join('\n')

function question(e: Exercise): string {
  const a = e.answer
  return text(e.prompt) + (a.kind === 'choice' ? '\n\n' + a.options.map((o) => `- ${o.md}`).join('\n') : '')
}

export function missedQuestions(courses: Course[], now = new Date()): string {
  const out = ['# Missed questions', '']
  for (const { pack, skills, progress } of courses) {
    const title = new Map(pack.skills.map((s) => [s.id, s.title])), all = progress.mistakes
    if (!all.length) continue
    // the notebook leaves out the learned ones, so they are asked for as if they were not
    const seen = new Map(mistakesNotebook({ ...progress, mistakes: all.map((m) => ({ ...m, resolved: false })) }, skills, now).map((v) => [v.entry.id, v.exercise]))
    const open = all.filter((m) => !m.resolved).sort((a, b) => (a.lastSeen < b.lastSeen ? 1 : -1)), learned = all.filter((m) => m.resolved)
    out.push(`## ${pack.title}`, '', `${open.length} to learn, ${learned.length} learned.`, '')
    if (open.length) {
      const by = new Map<string, number>()
      for (const m of open) by.set(m.skill, (by.get(m.skill) ?? 0) + 1)
      out.push('| Skill | To learn |', '| --- | --- |', ...[...by].sort((a, b) => b[1] - a[1]).map(([s, n]) => `| ${cell(title.get(s) ?? s)} | ${n} |`), '')
    }
    for (const m of open) {
      const e = seen.get(m.id)
      out.push(`### ${title.get(m.skill) ?? m.skill}, ${dayOf(m.lastSeen)}`, '', `Missed ${m.count === 1 ? 'once' : `${m.count} times`}. Next review: ${dayOf(m.due)}.`, '')
      if (e) out.push(quote(question(e)), '')
      if (m.lastInput) out.push(`**Your answer:** ${m.lastInput}`, '')
      if (e) out.push(`**Correct answer:** ${correctAnswerMarkdown(e, 'en')}`, '')
      if (m.why) out.push(`**Why:** ${m.why}`, '')
      const steps = e ? text(e.solution) : ''
      if (steps) out.push('**Solution:**', '', steps, '')
    }
    if (learned.length) out.push('### Learned', '', ...learned.map((m) => `- ${title.get(m.skill) ?? m.skill}: missed ${m.count === 1 ? 'once' : `${m.count} times`}, last on ${dayOf(m.lastSeen)}`), '')
  }
  if (out.length === 2) out.push('None yet.', '')
  return out.join('\n')
}

export function schedule(courses: Course[], events: CalendarEventView[], now = new Date()): string {
  const today = day(now), out = ['# Schedule', '', '## Coming up', '']
  const list = events.filter((e) => dayOf(e.start) >= today).sort((a, b) => (a.start < b.start ? -1 : 1))
  if (list.length) out.push('| Day | Time | What | Notes |', '| --- | --- | --- | --- |', ...list.map((e) => `| ${dayOf(e.start)} | ${e.allDay ? '' : new Date(e.start).toTimeString().slice(0, 5)} | ${e.task?.done ? '✓ ' : ''}${cell(e.title)} | ${cell(e.notes ?? '')} |`), '')
  else out.push('Nothing in the calendar for the next 60 days.', '')
  for (const { pack, progress } of courses) {
    const due = new Map<string, { cards: number; missed: number }>()
    const add = (iso: string, k: 'cards' | 'missed'): void => { const d = dayOf(iso) < today ? today : dayOf(iso), x = due.get(d) ?? { cards: 0, missed: 0 }; x[k]++; due.set(d, x) }
    for (const c of Object.values(progress.cards)) if (c.phase !== 'new') add(c.due, 'cards')
    for (const m of progress.mistakes) if (!m.resolved) add(m.due, 'missed')
    out.push(`## ${pack.title}`, '', `Daily goal: ${progress.settings.dailyMinutes} minutes.`, '')
    if (due.size) out.push('### Reviews', '', '| Day | Flashcards | Missed questions |', '| --- | --- | --- |', ...[...due].sort((a, b) => (a[0] < b[0] ? -1 : 1)).slice(0, 30).map(([d, x]) => `| ${d} | ${x.cards} | ${x.missed} |`), '')
    const done = progress.days.filter((d) => d.minutes >= 1 || d.attempts).sort((a, b) => (a.day < b.day ? 1 : -1)).slice(0, 60)
    if (done.length) out.push('### Practice done', '', '| Day | Minutes | Questions | Correct |', '| --- | --- | --- | --- |', ...done.map((d) => `| ${d.day} | ${Math.round(d.minutes)} | ${d.attempts} | ${Math.round(d.correct)} |`), '')
    if (progress.exams.length) out.push('### Timed rounds', '', '| Day | Round | Score |', '| --- | --- | --- |', ...[...progress.exams].reverse().map((e) => `| ${dayOf(e.date)} | ${cell(e.round ?? e.kind)} | ${e.scorePoints} / ${e.totalPoints} |`), '')
  }
  return out.join('\n')
}
