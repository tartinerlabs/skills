import type { EngineInterface, Register } from 'claude-code'
import { isDue, isFullAudit, modelKey, question, type Records, type Status } from './records'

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

/** The model last checked, so a turn on the same one stops at a comparison. */
let checked: string | undefined
/** The audit turn under way. */
let audit: { turnId: string; key: string } | undefined

/** The project's key in the store: its remote, which its worktrees and clones share, or else its folder. */
async function projectKey($: EngineInterface) {
  const repo = await $.session.repo()

  return `project:${repo?.remote ?? repo?.root ?? (await $.session.root())}`
}

const load = async ($: EngineInterface, project: string) => ((await $.store.get(project)) as Records | undefined) ?? {}

async function record($: EngineInterface, key: string, status: Status) {
  const project = await projectKey($)
  await $.store.set(project, { ...(await load($, project)), [key]: { status, at: await $.clock.now() } })
}

async function hasInstructions($: EngineInterface) {
  const root = (await $.session.repo())?.root ?? (await $.session.root())
  const found = await Promise.all(INSTRUCTIONS.map(path => $.fs.exists(`${root}/${path}`).catch(() => false)))

  return found.includes(true)
}

/** Asks about the session's model when the project's instructions are due an audit on it. */
async function check($: EngineInterface) {
  const key = modelKey(await $.session.model())
  if (key === checked) return
  // Nobody to ask yet, or at all: a client may still attach, so the next turn looks again.
  if (!(await $.session.surfaces()).length) return
  checked = key

  if (!(await hasInstructions($))) return
  const project = await projectKey($)
  const records = await load($, project)
  if (!Object.keys(records).length) return record($, key, 'baseline')
  if (!isDue(records, key, await $.clock.now())) return
  // `/doctor` can be missing where bundled skills are turned off.
  if (!(await $.command.list()).some(command => command.name === 'doctor')) return

  // Written before the dialog opens, so a dismissal counts as "Not now" and a second session does not ask too.
  await record($, key, 'later')
  const answer = await $.ui.ask(question(records, key), { options: [RUN, NOT_NOW, SKIP], header: 'Prompt audit' }).catch(() => NOT_NOW)
  if (answer === SKIP) return record($, key, 'skipped')
  if (answer !== RUN) return

  await $.command.run({ command: 'doctor', args: 'prompt-audit' }).catch(async () => {
    await $.prompt.fill({ text: '/doctor prompt-audit', mode: 'append' })
    $.ui.toast('Press Enter to run the audit')
  })
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const result = await next(e)
    // Not awaited: the session starts while the check runs.
    void check($).catch(() => {})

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
      // An interrupted or failed audit does not count.
      if (e.reason === 'answer') await record($, key, 'audited')
    }
    // Not awaited: the turn ends while a dialog may be open.
    void check($).catch(() => {})

    return result
  }).catch(($, e, next) => next(e))
}
