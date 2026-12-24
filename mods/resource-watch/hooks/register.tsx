import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Claim, Kind, Sim, View } from '../types'
import { DETECTORS, type Found, SIM_COMMAND, clean, parseBooted, simulatorsIn } from './detect'
import { isHeld, label, rows, who } from './band'
import { ICON } from './icons'
import { askNote, doneNote, holderNote, selfNote, waitNote } from './notes'

const POLL_MS = 30_000
// Xcode MCP tools after which this session is done with the simulators it ran on.
const XCODE_DONE = /^mcp__xcode__(StopProject|DeviceInteractionEndSession)$/
// How long a refused session counts as waiting for a simulator, so a holder that is done much later still tells it.
const WAIT_MS = 60 * 60_000

const view = atom({ plugin: 'resource-watch', key: 'view' } as const, null as View | null)
const mine = atom({ plugin: 'resource-watch', key: 'mine' } as const, null as Claim | null)

// The folder every session's claim sits in, and how long a claim holds, set when the session starts.
let dir = ''
let holdMs = 10 * 60_000
// Clashes already told, `<kind>:<item>:<session>`, so each is told once.
const told = new Set<string>()
// Simulator clashes already asked about, `<udid>:<session>`: the next call goes through, as the holder has had its say.
const asked = new Set<string>()
// The simulators this session held at the last poll, so one whose hold ran out is noticed.
let heldSims = new Set<string>()

async function bootedSims($: EngineInterface) {
  const ran = await $.process.run(['xcrun', 'simctl', 'list', 'devices', 'booted', '-j'], { timeoutMs: 15_000 }).catch(() => null)
  if (!ran || ran.exitCode !== 0) return []
  try {
    return parseBooted(JSON.parse(ran.stdout))
  } catch {
    return []
  }
}

async function others($: EngineInterface, session: string) {
  const entries = await $.fs.list(dir).catch(() => [])
  const claims: Claim[] = []
  for (const entry of entries) {
    if (entry.kind !== 'file' || !entry.name.endsWith('.json') || entry.name === `${session}.json`) continue
    try {
      const claim = JSON.parse(await $.fs.read(`${dir}/${entry.name}`)) as Claim
      claims.push({ ...claim, project: clean(claim.project), items: claim.items ?? {} })
    } catch {
      // A claim mid-write or malformed is read on the next poll.
    }
  }

  return claims
}

async function save($: EngineInterface, claim: Claim) {
  await $.fs.write(`${dir}/${claim.session}.json`, JSON.stringify(claim)).catch(() => undefined)
}

/** Records this session's use of the items. */
async function record($: EngineInterface, kind: Kind, found: Found[]) {
  const me = await read($, mine)
  if (!me) return null
  const now = await $.clock.now()
  const kept = { ...me.items[kind] }
  for (const { id, name } of found) kept[id] = { name: name || (me.items[kind]?.[id]?.name ?? ''), at: now }
  // A simulator this session now uses is no longer one it waits for.
  const waiting = kind === 'simulators' ? Object.fromEntries(Object.entries(me.waiting ?? {}).filter(([id]) => !found.some(f => f.id === id))) : me.waiting
  const next: Claim = { ...me, at: now, items: { ...me.items, [kind]: kept }, waiting }
  await update($, mine, () => next)
  await save($, next)

  return next
}

/**
 * Refuses a call on simulators another live session holds, once per pair, after asking that session
 * and noting that this one waits; undefined lets the call run.
 */
async function gate($: EngineInterface, sims: Sim[]) {
  const me = await read($, mine)
  if (!me || !sims.length) return undefined
  const now = await $.clock.now()
  const claims = await others($, me.session)
  const waiting = { ...me.waiting }
  const refusals: string[] = []
  for (const sim of sims) {
    const holding = claims.filter(c => isHeld(c, c.items.simulators?.[sim.udid]?.at, now, holdMs) && !asked.has(`${sim.udid}:${c.session}`))
    if (!holding.length) continue
    for (const other of holding) {
      asked.add(`${sim.udid}:${other.session}`)
      $.ui.toast(`${sim.name} is in use by ${who(other, me)}. Asked it and waiting.`, { timeoutMs: 8000 })
      await $.session.send({ to: { sessionId: other.session }, text: askNote(me, sim.name) }).catch(() => undefined)
    }
    waiting[sim.udid] = now
    refusals.push(waitNote(sim.name, holding.map(c => who(c, me))))
  }
  if (!refusals.length) return undefined
  const next: Claim = { ...me, at: now, waiting }
  await update($, mine, () => next)
  await save($, next)

  return refusals.join('\n')
}

/** Tells every live session waiting for one of these simulators that this session is done with it. */
async function tellWaiters($: EngineInterface, me: Claim, ids: string[]) {
  if (!ids.length) return
  const now = await $.clock.now()
  for (const other of await others($, me.session)) {
    const names = ids.filter(id => isHeld(other, other.waiting?.[id], now, WAIT_MS)).map(id => me.items.simulators?.[id]?.name ?? id)
    if (names.length) await $.session.send({ to: { sessionId: other.session }, text: doneNote(me, names) }).catch(() => undefined)
  }
}

/** Lets go of this session's simulators, as after `StopProject`, and tells the sessions waiting for them. */
async function done($: EngineInterface) {
  const me = await read($, mine)
  const ids = Object.keys(me?.items.simulators ?? {})
  if (!me || !ids.length) return
  const next: Claim = { ...me, at: await $.clock.now(), items: { ...me.items, simulators: {} } }
  await update($, mine, () => next)
  await save($, next)
  heldSims = new Set()
  await tellWaiters($, me, ids)
}

/**
 * For each Claude Design project or Xcode app another live session also holds, once per pair: toasts,
 * messages that session, and tells this session's model who holds it.
 */
async function warn($: EngineInterface, kind: Kind, found: Found[]) {
  const me = await read($, mine)
  if (!me || !found.length) return
  const now = await $.clock.now()
  const claims = await others($, me.session)
  const v = await read($, view)
  await update($, view, () => ({ isXcode: v?.isXcode ?? false, booted: v?.booted ?? [], others: claims }))

  for (const { id } of found) {
    const name = label(kind, id, me.items[kind]?.[id])
    const fresh = claims.filter(c => isHeld(c, c.items[kind]?.[id]?.at, now, holdMs) && !told.has(`${kind}:${id}:${c.session}`))
    if (!fresh.length) continue
    for (const other of fresh) {
      told.add(`${kind}:${id}:${other.session}`)
      $.ui.toast(`${name} is also in use by ${who(other, me)}`, { timeoutMs: 8000 })
      await $.session.send({ to: { sessionId: other.session }, text: holderNote(me, kind, name) }).catch(() => undefined)
    }
    const text = selfNote(name, fresh.map(c => who(c, me)))
    await $.session.append({ message: { type: 'user', content: [{ type: 'text', text }] } }).catch(() => undefined)
  }
}

async function refresh($: EngineInterface) {
  const me = await read($, mine)
  if (!me || !dir) return
  const now = await $.clock.now()
  await update($, mine, () => ({ ...me, at: now }))
  await save($, { ...me, at: now })
  const was = await read($, view)
  const isXcode = was?.isXcode ?? false
  const hasSims = Object.values(me.items.simulators ?? {}).some(s => now - s.at < holdMs)
  const [sims, claims] = await Promise.all([isXcode || hasSims ? bootedSims($) : Promise.resolve([]), others($, me.session)])
  await update($, view, () => ({ isXcode, booted: sims, others: claims }))

  // A hold that ran out since the last poll is this session being done with that simulator.
  const held = new Set(Object.entries(me.items.simulators ?? {}).filter(([, s]) => now - s.at < holdMs).map(([id]) => id))
  const lapsed = [...heldSims].filter(id => !held.has(id))
  heldSims = held
  await tellWaiters($, me, lapsed)
  // Once a holder lets a simulator go, a later clash with it is asked about again.
  for (const key of asked) {
    const [udid, session] = key.split(':') as [string, string]
    if (!claims.some(c => c.session === session && isHeld(c, c.items.simulators?.[udid]?.at, now, holdMs))) asked.delete(key)
  }
}

/** Tells the sessions waiting for this one's simulators, and every live session sharing its other items, that it has let them go. */
async function release($: EngineInterface, me: Claim) {
  const now = await $.clock.now()
  await tellWaiters($, me, Object.entries(me.items.simulators ?? {}).filter(([, s]) => now - s.at < holdMs).map(([id]) => id))
  for (const other of await others($, me.session)) {
    const shared = Object.entries(me.items).filter(([kind]) => kind !== 'simulators').flatMap(([kind, items]) =>
      Object.entries(items ?? {})
        .filter(([id, item]) => now - item.at < holdMs && isHeld(other, other.items[kind as Kind]?.[id]?.at, now, holdMs))
        .map(([id, item]) => label(kind as Kind, id, item)),
    )
    if (!shared.length) continue
    const text = `resource-watch: the ${me.project} session (${me.session}) has ended and is no longer using ${shared.join(', ')}.`
    await $.session.send({ to: { sessionId: other.session }, text }).catch(() => undefined)
  }
}

export const register: Register = (on, options) => {
  holdMs = (typeof options.hold === 'number' && options.hold > 0 ? options.hold : 10) * 60_000

  on('session.start', async ($, e, next) => {
    const result = await next(e)
    const home = await $.process.run(['printenv', 'HOME']).catch(() => null)
    if (!home?.stdout.trim()) return result
    dir = `${home.stdout.trim()}/.claude/resource-watch`
    const root = await $.session.root()
    const session = (await $.session.id()).replace(/[^\w-]/g, '')
    const kept = await read($, mine)
    if (kept?.session !== session) {
      await update($, mine, () => ({ session, project: root.split('/').pop() || root, at: 0, items: {} }))
    }

    const tracked = await $.process.run(['git', '-C', root, 'ls-files', '*.xcodeproj/project.pbxproj', '*.xcworkspace/contents.xcworkspacedata'], { timeoutMs: 15_000 }).catch(() => null)
    const listed = tracked?.exitCode === 0 ? [] : await $.fs.list(root).catch(() => [])
    const isXcode = !!tracked?.stdout.trim() || listed.some(f => /\.(xcodeproj|xcworkspace)$/.test(f.name))
    await update($, view, () => ({ isXcode, booted: [], others: [] }))
    await refresh($)
    $.clock.every(POLL_MS, () => void refresh($))

    return result
  })

  on('session.end', async ($, e, next) => {
    const me = await read($, mine)
    if (me && dir) {
      await release($, me)
      await save($, { ...me, at: 0, items: {} })
    }

    return next(e)
  })

  on('tool.call', async ($, e, next) => {
    const input = e as unknown as Record<string, unknown>
    const command = e.tool === 'Bash' ? String(input.command ?? '') : ''
    const touchesSims = SIM_COMMAND.test(command) || e.tool.startsWith('mcp__xcode__')

    // Before the call, so a simulator another session holds waits for that session's answer.
    const refusal = touchesSims ? await gate($, simulatorsIn(e.tool, input, await bootedSims($))) : undefined
    if (refusal) return { deny: refusal }

    const result = await next(e)
    if (result.deny !== undefined) return result

    // After the call, so a simulator it just booted is in the list.
    const booted = touchesSims ? await bootedSims($) : []
    for (const { kind, detect } of DETECTORS) {
      const found = detect({ tool: e.tool, input, booted })
      if (found.length && (await record($, kind, found)) && kind !== 'simulators') await warn($, kind, found)
    }
    if (XCODE_DONE.test(e.tool) && !result.isError) await done($)
    if (e.tool === 'mcp__claude-design__create_project' && typeof input.name === 'string') {
      const id = /"(?:project_)?id"\s*:\s*"([^"]+)"/.exec(JSON.stringify(result.result ?? ''))?.[1]
      if (id) await record($, 'designs', [{ id, name: clean(input.name) }])
    }

    return result
  }).catch(($, e, next) => next(e))

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const v = await read($, view)
    const me = await read($, mine)
    const list = v && !e.props.hasSurvey ? rows(v, me, await $.clock.now(), holdMs) : []

    if (!list.length) {
      return next(e)
    }

    const { Box, Text } = $.ui.resolve(e)
    const Svg = e.surface === 'desktop' ? $.ui.resolve(e).Svg : null
    const isClash = list.some(row => row.tone === 'warning')
    // Stack above whatever the plugins beneath draw, so other bands stay.
    const below = await next(e)

    return (
      <Box flexDirection="column">
        <Box flexDirection="row" alignItems="flex-start" paddingX={1}>
          <Box width={3} height={1} flexShrink={0} alignItems="center">
            {Svg ? <Svg source={ICON[isClash ? 'warning' : list[0]!.kind]} alt="" width={15} height={15} /> : <Text color="warning">{isClash ? '⚠' : ''}</Text>}
          </Box>
          <Box width={9} flexShrink={0}><Text color="inactive">Shared</Text></Box>
          <Box flexWrap="wrap" minWidth={0} columnGap="md">
            {list.map(row => (
              <Text key={row.id} color="inactive">
                {row.name && <Text color="text" weight="semibold">{row.name}</Text>}
                {row.name && ' '}
                {row.detail && `${row.detail} `}
                <Text color={row.tone}>{row.status}</Text>
              </Text>
            ))}
          </Box>
        </Box>
        {below}
      </Box>
    )
  })
}
