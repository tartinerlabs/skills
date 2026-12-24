import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, Timer } from 'claude-code'

import type { ResumeAt } from '../types'
import { resetFromMessage, resetOf } from './resets'

const PROMPT = 'continue'
// Give the limit a moment past its reset before trying again.
const BUFFER_MS = 60_000
// When nothing says when the limit resets, try again after this long, doubling on each miss up to the cap.
const FALLBACK_MS = 5 * 60_000
const FALLBACK_CAP_MS = 60 * 60_000
// Claude Code's own auto-continue only waits for a reset this near.
const BUILT_IN_REACH_MS = 24 * 60 * 60_000
// A prompt of one of these kinds means the session is moving again: the person's own, from the
// terminal, Remote Control or the app, or Claude Code's own auto-continue.
const PICKED_UP = ['composer', 'bridge', 'sdk', 'auto-continuation']

// Held by the host, so a pending resume survives a hot reload of this file.
const resumeAt = atom({ plugin: 'auto-resume', key: 'resumeAt' } as const, null as ResumeAt)

// The module's own ticker: a reload drops it, and session.start arms it again.
let ticker: Timer | undefined
// Fallback retries in a row that still hit the limit; a known reset or the person's own prompt clears it.
let misses = 0
// Whether a person is at a terminal prompt, where Claude Code's own auto-continue runs.
let interactive = false
// Claude Code's own auto-continue is expected to resume, so the wait draws nothing and only backs it up.
let quiet = false

// Each step goes to the debug log, so a resume that never came can be traced.
function note($: EngineInterface, text: string) {
  $.ui.log(`auto-resume: ${text}`, { to: 'debug' })
}

async function cancel($: EngineInterface) {
  ticker?.cancel()
  ticker = undefined
  quiet = false
  $.ui.status(undefined)
  await update($, resumeAt, () => null)
}

async function arm($: EngineInterface, at: number) {
  ticker?.cancel()
  await update($, resumeAt, () => at)
  const now = await $.clock.now()
  note($, `armed for ${new Date(at).toISOString()}${quiet ? ', behind the built-in auto-continue' : ''}`)
  if (!quiet) $.ui.status(waiting(at - now))
  // Each tick reads the time, so a wait the machine slept through still ends on waking.
  ticker = $.clock.every(1000, async () => {
    // A tick landing after a cancel must neither redraw the line nor resume.
    if ((await read($, resumeAt)) !== at) return
    const left = at - (await $.clock.now())
    if (left > 0) return quiet ? undefined : $.ui.status(waiting(left))
    await resume($)
  })
}

async function resume($: EngineInterface) {
  await cancel($)
  try {
    note($, 'sending continue')
    $.ui.toast('Usage limit reset, resuming')
    await $.prompt.submit({ text: PROMPT })
  } catch (error) {
    note($, `send failed, trying again: ${error}`)
    await arm($, (await $.clock.now()) + FALLBACK_MS)
  }
}

export const register: Register = (on) => {
  on('session.start', async ($, e, next) => {
    const result = await next(e)
    await $.command.register({
      name: 'auto-resume',
      description: 'Show when the session resumes after a usage limit; "cancel" to stop it',
      argumentHint: '[cancel]',
    })
    misses = 0
    interactive = e.isInteractive
    // Re-arm a resume planned before a reload.
    const at = await read($, resumeAt)
    if (at !== null) await arm($, at)

    return result
  })

  on('classic.StopFailure', async ($, e, next) => {
    const result = await next(e)
    if (e.error !== 'rate_limit') return result

    const { rateLimits } = await $.session.usage()
    const now = await $.clock.now()
    // A limit the windows don't report, such as one model's own, still names its reset in the message.
    const message = e.error_details ?? e.last_assistant_message ?? ''
    const resets = [resetOf(rateLimits), resetFromMessage(message, now)].filter((ms): ms is number => ms !== null)
    note($, `rate limited, windows ${JSON.stringify(rateLimits)}, message ${JSON.stringify(message)}`)
    if (resets.length) {
      misses = 0
      const at = Math.max(...resets, now)
      // Claude Code continues a terminal session itself at a reset within a day, unless turned off.
      const builtIn = interactive && at - now <= BUILT_IN_REACH_MS
      // A read that fails counts as the default, on: a quiet wait still resumes.
      quiet = builtIn && (await $.settings.read({ key: 'autoContinueAtUsageLimit' }).catch(() => undefined)) !== false
      await arm($, at + BUFFER_MS)
    } else {
      await arm($, now + backoff(misses++))
    }

    return result
  }).catch(($, e, next) => next(e))

  // Claude Code's own auto-continue reports how its wait ended.
  on('classic.Notification', async ($, e, next) => {
    if ((await read($, resumeAt)) !== null) {
      if (e.notification_type === 'quota_auto_resume_fired') {
        note($, 'cancelled, the built-in auto-continue resumed')
        await cancel($)
      } else if (e.notification_type === 'quota_auto_resume_disabled' || e.notification_type === 'quota_auto_resume_stale') {
        // It gave up, so this wait is the one that resumes.
        note($, `the built-in auto-continue gave up: ${e.notification_type}`)
        quiet = false
      }
    }

    return next(e)
  }).catch(($, e, next) => next(e))

  // The person picked the session back up themselves, or Claude Code's own auto-continue did.
  on('prompt.submit', async ($, e, next) => {
    if (PICKED_UP.includes(e.origin.kind)) {
      // Their own prompt starts any later limit over at the shortest wait.
      misses = 0
      if ((await read($, resumeAt)) !== null) {
        note($, `cancelled by a ${e.origin.kind} prompt`)
        await cancel($)
      }
    }

    return next(e)
  }).catch(($, e, next) => next(e))

  on('command.run', { command: 'auto-resume' }, async ($, e) => {
    const at = await read($, resumeAt)
    if (e.args?.trim() === 'cancel') {
      if (at === null) return { text: 'No resume pending.' }
      note($, 'cancelled by /auto-resume cancel')
      misses = 0
      await cancel($)

      return { text: 'Auto-resume cancelled.' }
    }
    if (at === null) return { text: 'No resume pending.' }

    return { text: `Resuming in ${span(at - (await $.clock.now()))}.` }
  })
}

/** How long to wait after `misses` fallback retries in a row: 5m, 10m, 20m, 40m, then an hour each. */
export function backoff(misses: number) {
  return Math.min(FALLBACK_MS * 2 ** misses, FALLBACK_CAP_MS)
}

export function span(ms: number) {
  const m = Math.max(0, Math.ceil(ms / 60_000))
  if (m < 60) return `${m}m`
  if (m < 1440) return `${Math.floor(m / 60)}h ${m % 60}m`

  return `${Math.floor(m / 1440)}d ${Math.floor((m % 1440) / 60)}h`
}

/** The status line, the time first as the app cuts a long line at its end. It counts the seconds only in the last hour, so a long wait holds still. */
export function waiting(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000))

  return `Resuming in ${s < 3600 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : span(ms)}, usage limit reached`
}
