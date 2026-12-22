import type { EngineInterface, Register } from 'claude-code'
import { isDue, isFullAudit, isLower, modelKey, question, recheckAt, type Records, type Status } from './records'

/** Where a project keeps instructions for agents, from its root. */
const INSTRUCTIONS = [
  'AGENTS.md',
  'CLAUDE.md',
  'CLAUDE.local.md',
  '.claude/CLAUDE.md',
  '.claude/rules',
  '.claude/skills',
  '.claude/agents',
  '.claude/commands',
  '.claude/output-styles',
]

const RUN = 'Run audit'
const NOT_NOW = 'Not now'
const SKIP = 'Skip for this model'

/** Writes tried before giving up on a record that other sessions keep changing. */
const MAX_TRIES = 5

/** The model last checked and when to check it again, so a turn on the same one stops at a comparison. */
let checked: { key: string; until: number } | undefined
/** The audit turn under way. */
let audit: { turnId: string; key: string } | undefined

/** The project's key in the store: its remote, which its worktrees and clones share, or else its folder. */
async function projectKey($: EngineInterface) {
  const repo = await $.session.repo()

  return `project:${repo?.remote ?? repo?.root ?? (await $.session.root())}`
}

/**
 * Changes this project's record and returns it as it then stands. `change` answers undefined to leave it alone.
 * Sessions share the record, so a write lands only on the version it read, and is worked out again on a newer one.
 */
async function update($: EngineInterface, change: (records: Records) => Records | undefined) {
  const project = await projectKey($)
  for (let tries = 0; tries < MAX_TRIES; tries++) {
    const held = await $.store.get(project, { isVersioned: true })
    const records = (held.value as Records | undefined) ?? {}
    const next = change(records)
    if (!next) return records
    if ((await $.store.set(project, next, { ifVersion: held.version })).isSet) return next
  }
  throw new Error(`the record of ${project} kept changing`)
}

async function record($: EngineInterface, key: string, status: Status) {
  const at = await $.clock.now()
  await update($, records => ({ ...records, [key]: { status, at } }))
}

async function hasInstructions($: EngineInterface) {
  const root = (await $.session.repo())?.root ?? (await $.session.root())
  const found = await Promise.all(INSTRUCTIONS.map(path => $.fs.exists(`${root}/${path}`).catch(() => false)))

  return found.includes(true)
}

/** Asks about the session's model when the project's instructions are due an audit on it. */
async function check($: EngineInterface, lowest: unknown) {
  const key = modelKey(await $.session.model())
  const now = await $.clock.now()
  if (checked?.key === key && now < checked.until) return
  // Nobody to ask yet, or at all: a client may still attach, so the next turn looks again.
  if (!(await $.session.surfaces()).length) return
  checked = { key, until: Infinity }
  if (isLower(key, lowest)) return

  if (!(await hasInstructions($))) return
  // `/doctor` can be missing where bundled skills are turned off.
  const canAudit = (await $.command.list()).some(command => command.name === 'doctor')

  // `later` is written before the dialog opens, so a dismissal counts as "Not now". Only the session whose write lands asks.
  let isAsking = false
  const records = await update($, held => {
    isAsking = false
    if (!Object.keys(held).length) return { [key]: { status: 'baseline', at: now } }
    if (!canAudit || !isDue(held, key, now)) return undefined
    isAsking = true

    return { ...held, [key]: { status: 'later', at: now } }
  })
  checked = { key, until: recheckAt(records[key]) }
  if (!isAsking) return

  const answer = await $.ui.ask(question(records, key), { options: [RUN, NOT_NOW, SKIP], header: 'Prompt audit' }).catch(() => NOT_NOW)
  if (answer === SKIP) return record($, key, 'skipped')
  if (answer !== RUN) return

  await $.command.run({ command: 'doctor', args: 'prompt-audit' }).catch(async () => {
    await $.prompt.fill({ text: '/doctor prompt-audit', mode: 'append' })
    $.ui.toast('Press Enter to run the audit')
  })
}

export const register: Register = (on, options) => {
  const lowest = options.lowestModel

  on('session.start', async ($, e, next) => {
    const result = await next(e)
    // Not awaited: the session starts while the check runs.
    void check($, lowest).catch(() => {})

    return result
  }).catch(($, e, next) => next(e))

  // The audit is a turn of its own, however it was started: typed, or picked in the dialog.
  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined && isFullAudit(e.text)) audit = { turnId: e.turnId, key: modelKey(await $.session.model()) }

    return next(e)
  }).catch(($, e, next) => next(e))

  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    if (e.agentId !== undefined) return result

    if (audit?.turnId === e.turnId) {
      const { key } = audit
      audit = undefined
      // An interrupted or failed audit does not count, nor does one by a lower model.
      if (e.reason === 'answer' && !isLower(key, lowest)) await record($, key, 'audited')
    }
    // Not awaited: the turn ends while a dialog may be open.
    void check($, lowest).catch(() => {})

    return result
  }).catch(($, e, next) => next(e))
}
