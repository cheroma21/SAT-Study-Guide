// The AI on claude.ai: the page asks Claude with the account of whoever is using it, so there is no key to enter.
import type { AgentEvent, AgentResult, ChatEvent, ChatMessage, ChatRequest, ChatResponse } from '@shared/ai/types'
import { emptyUsage, messageText } from '@shared/ai/types'
import type { AgentTaskSpec, ChatModel, CompleteOptions } from '@main/services/ai/model'
import { responseFromEvents } from '@main/services/ai/core/toolCalls'
import { AIError, cancelledError } from '@main/services/ai/errors'

interface Tool { name: string; description: string; inputSchema: unknown; execute(input: Record<string, unknown>, c: { signal: AbortSignal }): unknown }
interface Options { onText?: (u: { text: string; delta: string }) => void; signal?: AbortSignal; tools?: Tool[]; modelTier?: string; cache?: false }
export interface Sample { (input: { role: 'user' | 'assistant'; content: string }[], o?: Options): Promise<{ text: string; truncated: boolean }>; limits(): Promise<{ tools?: { maxCount: number } }> }

const MAX = 200_000
/** Standing instructions go in a leading user turn. The oldest turns are dropped first if the conversation is too long. */
function turns(system: string, messages: ChatMessage[], extra = ''): { role: 'user' | 'assistant'; content: string }[] {
  const list = messages.filter((m) => m.role !== 'system').map((m) => ({ role: m.role === 'assistant' ? 'assistant' as const : 'user' as const, content: m.role === 'tool' ? `[Result of ${m.name ?? 'tool'}]\n${messageText(m)}` : messageText(m) })).filter((m) => m.content.trim())
  const rules = [system, ...messages.filter((m) => m.role === 'system').map(messageText), extra].filter(Boolean).join('\n\n').slice(0, 120_000)
  let room = MAX - rules.length
  const kept: typeof list = []
  for (const m of [...list].reverse()) { room -= m.content.length; if (room < 0 && kept.length) break; kept.unshift(m) }
  if (!kept.length || kept[kept.length - 1].role !== 'user') kept.push({ role: 'user', content: 'Continue.' })
  return [{ role: 'user', content: rules || 'You are a study assistant.' }, ...kept]
}
function failure(e: unknown): Error {
  const code = (e as { code?: string } | null)?.code
  if (code === 'cancelled') return cancelledError()
  const text: Record<string, string> = {
    not_granted: 'This page was not allowed to use Claude. Reload it and choose Allow to turn on the tutor.', sampling_disabled: 'Claude is not available to pages on this account.',
    rate_limited: 'Claude is at its limit for now. Try again in a few minutes.', session_expired: 'Sign in to Claude again to use the tutor.', refused: 'Claude could not answer that one. Try asking it another way.'
  }
  return new AIError('other', text[code ?? ''] ?? 'Claude did not answer. Try again.')
}
const usage = (a: number, b: number) => ({ ...emptyUsage(), promptTokens: Math.round(a / 4), completionTokens: Math.round(b / 4) })
const wants = (text: string): string | undefined => (/\bcomplex\b/.test(text) ? 'complex' : undefined)

export function createClaudeModel(sample: Sample, toolLimit: number): ChatModel {
  return {
    providerId: 'claude-page', providerName: 'Claude', kind: 'openai-compatible', model: '',
    capabilities: { tools: toolLimit > 0, vision: false, streaming: true, jsonMode: true, contextWindow: 60_000, reasoning: null },
    async complete(request: ChatRequest, o: CompleteOptions = {}): Promise<ChatResponse> {
      if (o.signal?.aborted) throw cancelledError()
      const input = turns('', request.messages, request.jsonMode ? 'Reply with only the JSON value asked for, with no other text.' : '')
      try {
        const r = await sample(input, { cache: false, signal: o.signal, onText: ({ delta }) => o.onDelta?.({ type: 'text', text: delta }) })
        const tail: ChatEvent[] = [{ type: 'usage', usage: usage(input.reduce((a, m) => a + m.content.length, 0), r.text.length) }, { type: 'finished', finish: r.truncated ? 'length' : 'stop' }]
        for (const e of tail) o.onDelta?.(e)
        return responseFromEvents([{ type: 'text', text: r.text }, ...tail])
      } catch (e) { throw failure(e) }
    },
    async runAgent(task: AgentTaskSpec, o: { signal?: AbortSignal; onEvent?: (e: AgentEvent) => void }): Promise<AgentResult> {
      const say = (e: AgentEvent): void => o.onEvent?.(e)
      let steps = 0
      const tools: Tool[] = task.tools.slice(0, toolLimit).map((t) => ({
        name: t.name.replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 128), description: t.description.slice(0, 1000),
        inputSchema: JSON.stringify(t.inputSchema).length < 4000 ? t.inputSchema : { type: 'object', properties: Object.fromEntries(Object.entries((t.inputSchema.properties ?? {}) as Record<string, { type?: unknown; description?: string }>).map(([k, v]) => [k, { ...(v.type ? { type: v.type } : {}), ...(v.description ? { description: v.description.slice(0, 90) } : {}) }])) },
        async execute(input, c) {
          const id = `t${++steps}`
          say({ type: 'toolStarted', id, name: t.name, summary: '' })
          try {
            const r = await t.run(input as never, { signal: c.signal, callId: id, supportsVision: false }), out = typeof r === 'string' ? { text: r, isError: false } : r
            say({ type: 'toolFinished', id, name: t.name, ok: !out.isError, summary: out.text.slice(0, 200) })
            return out.text.slice(0, 30_000)
          } catch (e) { say({ type: 'toolFinished', id, name: t.name, ok: false, summary: String((e as Error).message) }); throw e }
        }
      }))
      say({ type: 'started', provider: 'Claude', model: '' })
      const system = task.sharedContext ? `${task.system}\n\n${task.sharedContext}` : task.system
      const messages = task.messages.length ? task.messages : [{ role: 'user' as const, content: [{ type: 'text' as const, text: task.prompt }] }]
      const input = turns(system, messages)
      try {
        const r = await sample(input, { cache: false, signal: o.signal, ...(tools.length ? { tools } : {}), modelTier: wants(task.reasoningEffort ?? ''), onText: ({ delta }) => say({ type: 'text', text: delta }) })
        const result: AgentResult = { text: r.text, steps: steps + 1, usage: usage(input.reduce((a, m) => a + m.content.length, 0), r.text.length), stopReason: r.truncated ? 'length' : 'stop' }
        say({ type: 'usage', usage: result.usage }); say({ type: 'finished', result })
        return result
      } catch (e) { throw failure(e) }
    }
  }
}
