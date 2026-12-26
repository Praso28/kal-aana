import { z } from 'zod'
import { redact } from '../redact'
import { VisitNote } from '../visit-note'
import { AiUnavailable, failed, post } from './client'
import { addsRuleOrNumber } from './invented'

/** Longer than a match, because the typed form is already on screen while this runs. */
const TIMEOUT_MS = 12_000

const INSTRUCTIONS =
  'A bank customer in India describes a branch visit in an Indian language or English. ' +
  'Fill in the fields using only what the customer says, in the customer\'s own language and script. ' +
  'whatWasSaid: what the bank staff said or did, in one or two short sentences. ' +
  'papersOffered: papers the customer handed over or offered. ' +
  'staffRole: who they spoke to, such as clerk or manager, or null if not said. ' +
  'Never add a rule, law, paragraph number, date or name that the customer did not say.'

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['whatWasSaid', 'papersOffered', 'staffRole'],
  properties: {
    whatWasSaid: { type: 'string' },
    papersOffered: { type: 'array', items: { type: 'string' } },
    staffRole: { type: ['string', 'null'] },
  },
}

const Reply = z.object({
  choices: z.array(z.object({ message: z.object({ content: z.string() }) })).min(1),
})

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

/** Turns the user's account of a visit into fields they can correct. Null means "show the empty form". */
export async function extractVisit(text: string): Promise<VisitNote | null> {
  const original = redact(text)
  try {
    const reply = Reply.safeParse(await post('/v1/chat/completions', {
      model: 'sarvam-105b',
      reasoning_effort: null,
      max_tokens: 800,
      messages: [
        { role: 'system', content: INSTRUCTIONS },
        { role: 'user', content: original },
      ],
      response_format: { type: 'json_schema', json_schema: { name: 'visit_note', strict: true, schema: SCHEMA } },
    }, TIMEOUT_MS))
    if (!reply.success) throw failed('/v1/chat/completions', 'unexpected answer')
    const note = VisitNote.safeParse(parseJson(reply.data.choices[0].message.content)).data
    if (!note) throw failed('/v1/chat/completions', 'unreadable note')
    const written = [note.whatWasSaid, ...note.papersOffered, note.staffRole ?? ''].join('\n')
    return addsRuleOrNumber(written, original) ? null : note
  } catch (error) {
    if (error instanceof AiUnavailable) return null
    throw error
  }
}
