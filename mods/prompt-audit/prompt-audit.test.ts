import { describe, expect, mock, test as it } from 'claude-code/testing'

const PROJECT = 'project:https://github.com/acme/app.git'
const AUDIT = '<command-message>doctor</command-message>\n<command-name>/doctor</command-name>\n<command-args>prompt-audit</command-args>'

type Records = Record<string, { status: string; at: number }>
type Env = {
  model?: string
  /** The project's record when the test starts. */
  records?: Records
  /** What the user picks in the dialog, or undefined to dismiss it. */
  answer?: string
  /** The surfaces the session draws on; none is a -p run. */
  surfaces?: string[]
  files?: string[]
  commands?: string[]
  /** Whether the engine refuses to start the command. */
  isRefused?: boolean
  /** What another session writes between this one's first read of the record and its write. */
  rival?: Records
}

/** Stands in for the session, the store, the file system, the dialog and the slash commands. */
function fake(on: Parameters<Parameters<typeof it>[1]>[1], env: Env = {}) {
  const session = { model: env.model ?? 'claude-opus-5-6', surfaces: env.surfaces ?? ['desktop'] }
  const store = new Map<string, unknown>(env.records ? [[PROJECT, env.records]] : [])
  const questions: string[] = []
  const ran: string[] = []
  const filled: string[] = []
  const reads: string[] = []
  const files = env.files ?? ['/work/app/AGENTS.md']

  on('session.start', () => ({ cwd: '/work/app' }))
  on('session.model', () => ({ value: session.model }))
  on('session.surfaces', () => ({ value: session.surfaces as never }))
  on('session.root', () => ({ value: '/work/app' }))
  on('session.repo', () => ({ value: { root: '/work/app', remote: 'https://github.com/acme/app.git', internal: false, name: null } }))
  let version = env.records ? 1 : 0
  let rival = env.rival
  on('store.get', ($, e) => {
    reads.push(e.key)
    const held = { value: store.get(e.key), version }
    if (rival) {
      store.set(e.key, rival)
      version++
      rival = undefined
    }
    return held
  })
  on('store.set', ($, e) => {
    if (e.ifVersion !== version) return { value: { isSet: false, version } }
    store.set(e.key, e.value)
    return { value: { isSet: true, version: ++version } }
  })
  on('fs.exists', ($, e) => ({ value: files.includes(e.path) }))
  on('command.list', () => ({ value: (env.commands ?? ['doctor']).map(name => ({ name, description: '', source: 'builtin' })) as never }))
  on('command.run', ($, e) => {
    if (env.isRefused) throw new Error('refused')
    ran.push(`/${e.command} ${e.args}`)
    return { text: '' }
  })
  on('prompt.fill', ($, e) => (filled.push(e.text), { isFilled: true }) as never)
  on('ui.toast', () => ({ value: undefined }))
  on('turn.start', ($, e) => ({ turnId: e.turnId }))
  on('turn.complete', () => ({ text: '' }))
  on('tool.call', { tool: 'AskUserQuestion' }, ($, e) => {
    const [q] = e.questions as { question: string }[]
    questions.push(q!.question)
    if (env.answer === undefined) return { deny: 'dismissed' }
    return { result: { questions: e.questions, answers: { [q!.question]: env.answer } }, text: env.answer } as never
  })

  return { session, questions, ran, filled, reads, records: () => store.get(PROJECT) as Records | undefined }
}

type Test$ = Parameters<Parameters<typeof it>[1]>[0]
const start = ($: Test$) => $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work/app' })
const turn = async ($: Test$, text = 'hello', reason: 'answer' | 'aborted' | 'error' = 'answer', agentId?: string) => {
  await $.turn.start({ text, turnId: 't1', agentId } as never)
  await $.turn.complete({ turnId: 't1', reason, answer: '', agentId } as never)
}
const DAY = 24 * 60 * 60 * 1000
const OLD: Records = { 'claude-opus-5-5': { status: 'baseline', at: 0 } }

describe('prompt-audit', () => {
  it('should only record the model of a project it sees for the first time', async ($, on) => {
    const clock = mock.clock(on, { now: 5000 })
    const { questions, records } = fake(on)
    await start($)
    await clock.settle()
    expect(questions).toEqual([])
    expect(records()).toEqual({ 'claude-opus-5-6': { status: 'baseline', at: 5000 } })
  })

  it('should ask on a new model and run the audit when picked', async ($, on) => {
    const clock = mock.clock(on, { now: 5000 })
    const { questions, ran, records } = fake(on, { records: OLD, answer: 'Run audit' })
    await start($)
    await clock.settle()
    expect(questions).toHaveLength(1)
    expect(ran).toEqual(['/doctor prompt-audit'])
    expect(records()!['claude-opus-5-6']!.status).toBe('later')
  })

  it('should put the command in the prompt box when it cannot be started', async ($, on) => {
    const clock = mock.clock(on, { now: 5000 })
    const { filled } = fake(on, { records: OLD, answer: 'Run audit', isRefused: true })
    await start($)
    await clock.settle()
    expect(filled).toEqual(['/doctor prompt-audit'])
  })

  it('should settle the model when skipped', async ($, on) => {
    const clock = mock.clock(on, { now: 5000 })
    const { ran, records } = fake(on, { records: OLD, answer: 'Skip for this model' })
    await start($)
    await clock.settle()
    expect(records()!['claude-opus-5-6']!.status).toBe('skipped')
    expect(ran).toEqual([])
  })

  it('should leave a dismissed dialog for later', async ($, on) => {
    const clock = mock.clock(on, { now: 5000 })
    const { questions, records } = fake(on, { records: OLD })
    await start($)
    await clock.settle()
    expect(records()!['claude-opus-5-6']).toEqual({ status: 'later', at: 5000 })
    await turn($)
    await clock.settle()
    expect(questions).toHaveLength(1)
  })

  it('should ask again in the same session once a day has passed', async ($, on) => {
    const clock = mock.clock(on, { now: 5000 })
    const { questions } = fake(on, { records: OLD, answer: 'Not now' })
    await start($)
    await clock.settle()
    await clock.advance(DAY - 1)
    await turn($)
    await clock.settle()
    expect(questions).toHaveLength(1)
    await clock.advance(1)
    await turn($)
    await clock.settle()
    expect(questions).toHaveLength(2)
  })

  it('should not ask when another session asks first', async ($, on) => {
    const clock = mock.clock(on, { now: 5000 })
    const rival: Records = { ...OLD, 'claude-opus-5-6': { status: 'later', at: 4999 } }
    const { questions, records } = fake(on, { records: OLD, rival })
    await start($)
    await clock.settle()
    expect(questions).toEqual([])
    expect(records()).toEqual(rival)
  })

  it('should keep what another session recorded for another model', async ($, on) => {
    const clock = mock.clock(on, { now: 5000 })
    const rival: Records = { ...OLD, 'claude-fable-5-2': { status: 'audited', at: 4999 } }
    const { records } = fake(on, { records: OLD, rival })
    await turn($, AUDIT)
    await clock.settle()
    expect(records()).toEqual({ ...rival, 'claude-opus-5-6': { status: 'audited', at: 5000 } })
  })

  it('should ask after the turn that follows a model switch, and read nothing on the turns between', async ($, on) => {
    const clock = mock.clock(on, { now: 5000 })
    const { session, questions, reads } = fake(on, { records: { 'claude-opus-5-6': { status: 'audited', at: 0 } } })
    await start($)
    await clock.settle()
    const before = reads.length
    await turn($)
    await clock.settle()
    expect(reads).toHaveLength(before)
    session.model = 'claude-fable-5-2'
    await turn($)
    await clock.settle()
    expect(questions).toEqual(["Now on Fable 5.2. Last audited on Opus 5.6, 1970-01-01. Audit this project's agent instructions for this model?"])
  })

  it('should record an audit that finishes, however it was started', async ($, on) => {
    const clock = mock.clock(on, { now: 5000 })
    const { questions, records } = fake(on, { records: OLD })
    await turn($, AUDIT)
    await clock.settle()
    expect(records()!['claude-opus-5-6']).toEqual({ status: 'audited', at: 5000 })
    expect(questions).toEqual([])
  })

  for (const reason of ['aborted', 'error'] as const) {
    it(`should not count an audit that ended as ${reason}`, async ($, on) => {
      const clock = mock.clock(on, { now: 5000 })
      const { records } = fake(on, { records: OLD })
      await turn($, AUDIT, reason)
      await clock.settle()
      expect(records()!['claude-opus-5-6']?.status).not.toBe('audited')
    })
  }

  it("should ignore a subagent's turn", async ($, on) => {
    const clock = mock.clock(on, { now: 5000 })
    const { questions, records } = fake(on, { records: OLD })
    await turn($, AUDIT, 'answer', 'agent-1')
    await clock.settle()
    expect(questions).toEqual([])
    expect(records()).toEqual(OLD)
  })

  it('should neither ask on nor record a lower model', async ($, on) => {
    const clock = mock.clock(on, { now: 5000 })
    const { session, questions, records } = fake(on, { model: 'claude-haiku-5-5' })
    await start($)
    await clock.settle()
    session.model = 'claude-sonnet-5-6'
    await turn($, AUDIT)
    await clock.settle()
    expect(questions).toEqual([])
    expect(records()).toBe(undefined)
  })

  it('should ask on a lower model the option lets in', { options: { lowestModel: 'sonnet' } }, async ($, on) => {
    const clock = mock.clock(on, { now: 5000 })
    const { session, questions } = fake(on, { model: 'claude-haiku-5-5', records: OLD })
    await start($)
    await clock.settle()
    expect(questions).toEqual([])
    session.model = 'claude-sonnet-5-6'
    await turn($)
    await clock.settle()
    expect(questions).toHaveLength(1)
  })

  it('should wait for a surface before asking', async ($, on) => {
    const clock = mock.clock(on, { now: 5000 })
    const { session, questions } = fake(on, { records: OLD, surfaces: [] })
    await start($)
    await clock.settle()
    expect(questions).toEqual([])
    session.surfaces = ['desktop']
    await turn($)
    await clock.settle()
    expect(questions).toHaveLength(1)
  })

  it('should stay quiet in a project with no agent instructions', async ($, on) => {
    const clock = mock.clock(on, { now: 5000 })
    const { questions, records } = fake(on, { files: [] })
    await start($)
    await clock.settle()
    expect(questions).toEqual([])
    expect(records()).toBe(undefined)
  })

  it('should stay quiet where /doctor is not available', async ($, on) => {
    const clock = mock.clock(on, { now: 5000 })
    const { questions } = fake(on, { records: OLD, commands: ['compact'] })
    await start($)
    await clock.settle()
    expect(questions).toEqual([])
  })
})
