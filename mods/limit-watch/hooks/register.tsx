import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, SessionRateLimit } from 'claude-code'

import type { Limit, Warned } from '../types'

const LEVELS = [95, 80]
const LABELS: Record<string, string> = { five_hour: '5h', seven_day: '7d', spend_limit: 'spend' }

// Held by the host, so a hot reload keeps the band and does not toast the same threshold twice.
const limits = atom({ plugin: 'limit-watch', key: 'limits' } as const, [] as Limit[])
const warned = atom({ plugin: 'limit-watch', key: 'warned' } as const, {} as Warned)

async function refresh($: EngineInterface, latest: readonly SessionRateLimit[]) {
  await update($, limits, () => [...latest])

  // The desktop app's usage card covers the limits; a terminal attached too still wants the toasts.
  const surfaces = await $.session.surfaces().catch(() => [])
  if (surfaces.length > 0 && !surfaces.some(s => s === 'terminal')) return

  const now = await $.clock.now()
  const seen = await read($, warned)
  for (const limit of latest) {
    const level = LEVELS.find(l => limit.percentUsed >= l)
    const resetsAt = limit.resetsAt ?? ''
    const last = seen[limit.kind]
    if (level === undefined || (last?.resetsAt === resetsAt && last.level >= level)) continue

    const reset = limit.resetsAt ? `, resets in ${span(Date.parse(limit.resetsAt) - now)}` : ''
    $.ui.toast(`${label(limit.kind)} limit at ${limit.percentUsed}%${reset}`, { timeoutMs: 8000 })
    await update($, warned, w => ({ ...w, [limit.kind]: { resetsAt, level } }))
  }
}

export const register: Register = (on) => {
  on('session.start', async ($, e, next) => {
    const result = await next(e)
    const usage = await $.session.usage()
    await refresh($, usage.rateLimits)
    // Redraw each minute so the countdowns tick between measurements.
    $.clock.every(60_000, () => $.ui.invalidate('ui.render'))

    return result
  })

  on('session.measure', async ($, e, next) => {
    if (e.changed.includes('rateLimits')) await refresh($, e.rateLimits)

    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    // The desktop app's usage card already shows the limits, so the band is terminal-only.
    const latest = e.surface === 'terminal' ? await read($, limits) : []

    if (e.props.hasSurvey || latest.length === 0) {
      return next(e)
    }

    const { Box, Text } = $.ui.resolve(e)
    const now = await $.clock.now()
    // Stack above whatever the plugins beneath draw, so other bands stay.
    const below = await next(e)

    return (
      <Box flexDirection="column">
        <Box flexDirection="row" alignItems="flex-start" paddingX={1}>
          <Box width={3} height={1} flexShrink={0}><Text color="warning">{latest.some(isHigh) ? '⚠' : ''}</Text></Box>
          <Box width={9} flexShrink={0}><Text color="inactive">Limits</Text></Box>
          <Box flexWrap="wrap" minWidth={0} columnGap="md">
            {latest.map(limit => (
              <Text key={limit.kind} color="inactive">
                {label(limit.kind)} <Text color={isHigh(limit) ? 'warning' : 'text'} weight="semibold">{limit.percentUsed}%</Text> {usage(limit, now)}
              </Text>
            ))}
          </Box>
        </Box>
        {below}
      </Box>
    )
  })
}

/** Whether a limit is past the level its first toast marks. */
export function isHigh(limit: SessionRateLimit) {
  return limit.percentUsed >= Math.min(...LEVELS)
}

/** What follows the percentage: `used, resets in 3h45m`, or `used` when the limit names no reset. */
export function usage(limit: SessionRateLimit, now: number) {
  return limit.resetsAt ? `used, resets in ${span(Date.parse(limit.resetsAt) - now)}` : 'used'
}

function label(kind: string) {
  return LABELS[kind] ?? kind.replaceAll('_', ' ')
}

export function span(ms: number) {
  const m = Math.max(0, Math.ceil(ms / 60_000))
  const d = Math.floor(m / 1440)
  const h = Math.floor((m % 1440) / 60)
  if (d > 0) return `${d}d${h}h`
  if (h > 0) return `${h}h${m % 60}m`

  return `${m}m`
}
