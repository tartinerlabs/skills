import type { SessionRateLimit } from 'claude-code'

/** When the last exhausted window resets, in ms since the epoch; null when none says. */
export function resetOf(limits: readonly SessionRateLimit[]) {
  const resets = limits
    .filter(limit => limit.percentUsed >= 100 && limit.resetsAt)
    .map(limit => Date.parse(limit.resetsAt!))
    .filter(ms => !Number.isNaN(ms))

  return resets.length ? Math.max(...resets) : null
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
// `You've hit your <any> limit · resets 4pm (Asia/Singapore)`, or `resets Nov 25 at 4:30pm (…)`.
const RESETS = /resets (?:([A-Z][a-z]{2}) (\d{1,2}) at )?(\d{1,2})(?::(\d{2}))?\s*(am|pm) \(([^)]+)\)/i

/**
 * When the limit in a rate-limit message resets, in ms since the epoch, read from its wall-clock time
 * in the named zone; null when the message names none. A time without a date is its next occurrence.
 */
export function resetFromMessage(message: string, now: number): number | null {
  const match = RESETS.exec(message)
  if (!match) return null
  const [, mon, day, hour, minute, half, zone] = match
  const month = mon === undefined ? -1 : MONTHS.findIndex(m => m.toLowerCase() === mon.toLowerCase())
  if (mon !== undefined && month < 0) return null
  const h = (Number(hour) % 12) + (half!.toLowerCase() === 'pm' ? 12 : 0)
  const m = Number(minute ?? 0)

  try {
    const today = wall(zone!, now)
    // The first instant still ahead, else the last: a time the clocks repeat has two.
    const pick = (year: number, month: number, day: number) => {
      const ats = fromWall(zone!, year, month, day, h, m)
      return ats.find(at => at > now) ?? ats.at(-1)!
    }
    if (mon === undefined) {
      const at = pick(today.year, today.month, today.day)
      return at > now ? at : pick(today.year, today.month, today.day + 1)
    }
    const at = pick(today.year, month, Number(day))
    // A date well behind now is next year's, as in a December message naming January.
    return at < now - 86_400_000 ? pick(today.year + 1, month, Number(day)) : at
  } catch {
    // An unknown time zone.
    return null
  }
}

/** The wall-clock date and time in `zone` at `ms`, month from 0. */
function wall(zone: string, ms: number) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: zone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  }).formatToParts(new Date(ms))
  const get = (type: string) => Number(parts.find(p => p.type === type)?.value)

  return { year: get('year'), month: get('month') - 1, day: get('day'), hour: get('hour'), minute: get('minute'), second: get('second') }
}

/**
 * The instants a wall-clock time in `zone` names, earliest first: two in the hour the clocks repeat,
 * and in the hour they skip, the time read with the offset before the change. Day and month may
 * overflow, as with `Date.UTC`.
 */
function fromWall(zone: string, year: number, month: number, day: number, hour: number, minute: number) {
  const guess = Date.UTC(year, month, day, hour, minute)
  const offset = (ms: number) => {
    const w = wall(zone, ms)
    return Date.UTC(w.year, w.month, w.day, w.hour, w.minute, w.second) - Math.floor(ms / 1000) * 1000
  }
  // A day either side lies beyond any clock change near the time.
  const before = guess - offset(guess - 86_400_000)
  const after = guess - offset(guess + 86_400_000)
  const names = (at: number) => {
    const w = wall(zone, at)
    return w.hour === hour && w.minute === minute
  }
  const ats = [...new Set([before, after])].filter(names).sort((a, b) => a - b)

  return ats.length ? ats : [before]
}
