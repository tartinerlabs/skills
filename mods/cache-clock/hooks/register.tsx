import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { CacheClockReading } from '../types'
import { ICON } from './icons'

const TTL_MS = { '5m': 5 * 60_000, '1h': 60 * 60_000 } as const

// Held by the host, so the countdown survives a hot reload of this file.
const last = atom({ plugin: 'cache-clock', key: 'last' } as const, null)

export const register: Register = (on, options) => {
  const ttlMs = options.ttl === '1h' ? TTL_MS['1h'] : TTL_MS['5m']

  on('session.start', async ($, e, next) => {
    const result = await next(e)
    // Redraw the band each second so the countdown ticks.
    $.clock.every(1000, () => $.ui.invalidate('ui.render'))

    return result
  })

  on('turn.step', async function* ($, e, next) {
    const result = yield* next(e)

    // Main-loop requests only: a subagent's cache is its own.
    if (!e.agentId && result.usage) {
      const { cache_read_input_tokens, cache_creation_input_tokens, input_tokens, output_tokens } = result.usage
      const reading: CacheClockReading = {
        at: await $.clock.now(),
        read: cache_read_input_tokens,
        write: cache_creation_input_tokens,
        input: input_tokens,
        output: output_tokens,
      }
      await update($, last, () => reading)
    }

    return result
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const reading = await read($, last)

    if (e.props.hasSurvey || reading === null) {
      return next(e)
    }

    const { Box, Text } = $.ui.resolve(e)
    const Svg = e.surface === 'desktop' ? $.ui.resolve(e).Svg : null
    const left = reading.at + ttlMs - (await $.clock.now())
    const [value, detail] = describe(reading, left)
    // A cold cache is only a pause, so nothing marks it.
    const tone = left > 0 && left < 60_000 ? 'warning' : 'inactive'
    // Stack above whatever the plugins beneath draw, so other bands stay.
    const below = await next(e)

    return (
      <Box flexDirection="column">
        <Box flexDirection="row" alignItems="flex-start" paddingX={1}>
          <Box width={3} height={1} flexShrink={0} alignItems="center">
            {Svg ? <Svg source={ICON[tone]} alt="" width={15} height={15} /> : <Text color={tone}>{tone === 'warning' ? '⚠' : ''}</Text>}
          </Box>
          <Box width={9} flexShrink={0}><Text color="inactive">Cache</Text></Box>
          <Box flexWrap="wrap" minWidth={0} columnGap="md">
            <Text color={tone}>
              <Text color={tone === 'warning' ? tone : 'text'} weight="semibold" tabular>{value}</Text>{left > 0 ? ' left' : ''}
            </Text>
            <Text color="inactive">{detail}</Text>
          </Box>
        </Box>
        {below}
      </Box>
    )
  })
}

/** The row's time left, or `cold`, and the detail after it. */
export function describe(reading: CacheClockReading, left: number): [string, string] {
  if (left <= 0) {
    // The next request writes the whole prefix again.
    const prefix = reading.read + reading.write + reading.input + reading.output

    return ['cold', `next turn re-writes ${short(prefix)} tokens`]
  }

  const prompt = reading.read + reading.write + reading.input
  const hit = prompt === 0 ? 0 : Math.round((reading.read / prompt) * 100)

  return [clock(left), `${hit}% hit`]
}

function clock(ms: number) {
  const s = Math.ceil(ms / 1000)
  const m = Math.floor(s / 60)

  return `${m}:${String(s % 60).padStart(2, '0')}`
}

function short(n: number) {
  if (n >= 1_000_000) {
    return `${+(n / 1_000_000).toFixed(1)}M`
  }

  if (n >= 1_000) {
    return `${+(n / 1_000).toFixed(1)}k`
  }

  return String(n)
}
