import { describe, expect, mock, test as it } from 'claude-code/testing'

import { backoff, span, waiting } from './hooks/register'

const NOW = Date.parse('2026-10-07T10:00:00Z')
const RESET = '2026-10-07T12:00:00Z'
const TWO_HOURS = 2 * 60 * 60_000
// The countdown ticks once a simulated second, and thousands of ticks take a slow CI runner past
// the five-second test timeout, so tests that wait out a reset start two minutes before it.
const NEAR = Date.parse(RESET) - 2 * 60_000
const LEAD = 2 * 60_000
const EXHAUSTED = [
  { kind: 'five_hour', percentUsed: 100, resetsAt: RESET },
  { kind: 'seven_day', percentUsed: 40, resetsAt: '2026-10-10T00:00:00Z' },
]

describe('auto-resume', () => {
  it('should send continue a minute after the exhausted window resets', async ($, on) => {
    // Hooks registered here sit beneath the mod and stand in for Claude Code.
    const clock = mock.clock(on, { now: NEAR })
    const sent: string[] = []
    on('session.start', ($, e) => ({ cwd: e.cwd }))
    on('command.register', () => ({ value: undefined }))
    on('session.usage', () => ({ value: { startedAt: NOW, context: { window: 200_000 }, rateLimits: EXHAUSTED } }))
    on('classic.StopFailure', () => ({}))
    on('prompt.submit', ($, e) => (sent.push(e.text), e))
    const status: (string | undefined)[] = []
    on('ui.status', ($, e) => (status.push(e.text), { value: undefined }))

    await $.session.start({ surface: 'desktop', isInteractive: false, cwd: '/work' })
    await $.classic.StopFailure({ error: 'rate_limit' })
    expect((await $.command.run({ command: 'auto-resume' })).text).toBe('Resuming in 3m.')
    expect(status.at(-1)).toBe('Resuming in 3:00, usage limit reached')

    await clock.advance(1000)
    expect(status.at(-1)).toBe('Resuming in 2:59, usage limit reached')
    await clock.advance(LEAD - 1000)
    expect(status.at(-1)).toBe('Resuming in 1:00, usage limit reached')
    expect(sent).toEqual([])
    await clock.advance(60_000)
    expect(sent).toEqual(['continue'])
    expect(status.at(-1)).toBeUndefined()
    expect((await $.command.run({ command: 'auto-resume' })).text).toBe('No resume pending.')
  })

  it('should ignore other API errors', async ($, on) => {
    const clock = mock.clock(on, { now: NOW })
    const sent: string[] = []
    on('session.start', ($, e) => ({ cwd: e.cwd }))
    on('command.register', () => ({ value: undefined }))
    on('session.usage', () => ({ value: { startedAt: NOW, context: { window: 200_000 }, rateLimits: EXHAUSTED } }))
    on('classic.StopFailure', () => ({}))
    on('prompt.submit', ($, e) => (sent.push(e.text), e))

    await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
    await $.classic.StopFailure({ error: 'overloaded' })
    await clock.advance(TWO_HOURS * 10)
    expect(sent).toEqual([])
  })

  it('should retry after five minutes when no window says when it resets', async ($, on) => {
    const clock = mock.clock(on, { now: NOW })
    const sent: string[] = []
    on('session.start', ($, e) => ({ cwd: e.cwd }))
    on('command.register', () => ({ value: undefined }))
    on('session.usage', () => ({ value: { startedAt: NOW, context: { window: 200_000 }, rateLimits: [] } }))
    on('classic.StopFailure', () => ({}))
    on('prompt.submit', ($, e) => (sent.push(e.text), e))

    await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
    await $.classic.StopFailure({ error: 'rate_limit' })
    await clock.advance(5 * 60_000)
    expect(sent).toEqual(['continue'])
  })

  it('should stop a pending resume on /auto-resume cancel', async ($, on) => {
    const clock = mock.clock(on, { now: NOW })
    const sent: string[] = []
    on('session.start', ($, e) => ({ cwd: e.cwd }))
    on('command.register', () => ({ value: undefined }))
    on('session.usage', () => ({ value: { startedAt: NOW, context: { window: 200_000 }, rateLimits: EXHAUSTED } }))
    on('classic.StopFailure', () => ({}))
    on('prompt.submit', ($, e) => (sent.push(e.text), e))

    await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
    await $.classic.StopFailure({ error: 'rate_limit' })
    expect((await $.command.run({ command: 'auto-resume', args: 'cancel' })).text).toBe('Auto-resume cancelled.')
    await clock.advance(TWO_HOURS * 2)
    expect(sent).toEqual([])
  })

  it('should try again five minutes later when sending continue fails', async ($, on) => {
    const clock = mock.clock(on, { now: NOW })
    const sent: string[] = []
    on('session.start', ($, e) => ({ cwd: e.cwd }))
    on('command.register', () => ({ value: undefined }))
    on('session.usage', () => ({ value: { startedAt: NOW, context: { window: 200_000 }, rateLimits: [] } }))
    on('classic.StopFailure', () => ({}))
    on('prompt.submit', ($, e) => {
      sent.push(e.text)
      if (sent.length === 1) throw new Error('refused')

      return e
    })

    await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
    await $.classic.StopFailure({ error: 'rate_limit' })
    await clock.advance(5 * 60_000)
    expect(sent).toEqual(['continue'])
    expect((await $.command.run({ command: 'auto-resume' })).text).toBe('Resuming in 5m.')
    await clock.advance(5 * 60_000)
    expect(sent).toEqual(['continue', 'continue'])
  })

  it('should wait for a limit the windows do not report, read from its message', async ($, on) => {
    const clock = mock.clock(on, { now: NEAR })
    const sent: string[] = []
    // A model's own limit: the 5-hour and weekly windows are not used up.
    const windows = [{ kind: 'five_hour', percentUsed: 30, resetsAt: RESET }]
    on('session.start', ($, e) => ({ cwd: e.cwd }))
    on('command.register', () => ({ value: undefined }))
    on('session.usage', () => ({ value: { startedAt: NOW, context: { window: 200_000 }, rateLimits: windows } }))
    on('classic.StopFailure', () => ({}))
    on('prompt.submit', ($, e) => (sent.push(e.text), e))

    await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
    // 11:58 UTC is 19:58 in Singapore, so 8pm is two minutes away.
    await $.classic.StopFailure({ error: 'rate_limit', last_assistant_message: "You've hit your Opus limit · resets 8pm (Asia/Singapore). /model to switch models." })
    expect((await $.command.run({ command: 'auto-resume' })).text).toBe('Resuming in 3m.')
    await clock.advance(LEAD)
    expect(sent).toEqual([])
    await clock.advance(60_000)
    expect(sent).toEqual(['continue'])
  })

  it('should wait longer after each retry that still hits an unreadable limit', async ($, on) => {
    const clock = mock.clock(on, { now: NOW })
    const sent: string[] = []
    on('session.start', ($, e) => ({ cwd: e.cwd }))
    on('command.register', () => ({ value: undefined }))
    on('session.usage', () => ({ value: { startedAt: NOW, context: { window: 200_000 }, rateLimits: [] } }))
    on('classic.StopFailure', () => ({}))
    on('prompt.submit', ($, e) => (sent.push(e.text), e))

    await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
    await $.classic.StopFailure({ error: 'rate_limit', last_assistant_message: 'Limit reached.' })
    await clock.advance(5 * 60_000)
    expect(sent).toEqual(['continue'])

    // The continue hits the same limit.
    await $.classic.StopFailure({ error: 'rate_limit', last_assistant_message: 'Limit reached.' })
    expect((await $.command.run({ command: 'auto-resume' })).text).toBe('Resuming in 10m.')
    await clock.advance(5 * 60_000)
    expect(sent).toEqual(['continue'])
    await clock.advance(5 * 60_000)
    expect(sent).toEqual(['continue', 'continue'])
  })
})

describe('auto-resume beside the built-in auto-continue', () => {
  // A terminal session with a person at the prompt, stopped on a limit that resets in two minutes.
  async function limited($: Parameters<Parameters<typeof it>[1]>[0], on: Parameters<Parameters<typeof it>[1]>[1], setting?: boolean) {
    const clock = mock.clock(on, { now: NEAR })
    const sent: string[] = []
    const status: (string | undefined)[] = []
    on('session.start', ($, e) => ({ cwd: e.cwd }))
    on('command.register', () => ({ value: undefined }))
    on('session.usage', () => ({ value: { startedAt: NOW, context: { window: 200_000 }, rateLimits: EXHAUSTED } }))
    on('settings.read', () => ({ value: setting === undefined ? {} : { autoContinueAtUsageLimit: setting } }))
    on('classic.StopFailure', () => ({}))
    on('classic.Notification', () => ({}))
    on('prompt.submit', ($, e) => (sent.push(e.text), e))
    on('ui.status', ($, e) => (status.push(e.text), { value: undefined }))

    await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
    await $.classic.StopFailure({ error: 'rate_limit' })

    return { clock, sent, status }
  }

  it('should wait without a countdown and still resume when the built-in does not', async ($, on) => {
    const { clock, sent, status } = await limited($, on)
    await clock.advance(LEAD)
    expect(status.filter(Boolean)).toEqual([])
    expect(sent).toEqual([])
    await clock.advance(60_000)
    expect(sent).toEqual(['continue'])
  })

  it('should stand down once the built-in resumes', async ($, on) => {
    const { clock, sent } = await limited($, on)
    await clock.advance(LEAD)
    await $.classic.Notification({ message: 'Continuing', notification_type: 'quota_auto_resume_fired' })
    expect((await $.command.run({ command: 'auto-resume' })).text).toBe('No resume pending.')
    await clock.advance(TWO_HOURS)
    expect(sent).toEqual([])
  })

  for (const kind of ['auto-continuation', 'sdk']) {
    it(`should stand down on a prompt of the ${kind} kind`, async ($, on) => {
      const { clock, sent } = await limited($, on)
      await $.prompt.submit({ text: 'go on', origin: { kind } } as never)
      await clock.advance(TWO_HOURS * 2)
      expect(sent).toEqual(['go on'])
    })
  }

  it('should count down once the built-in gives up', async ($, on) => {
    const { clock, sent, status } = await limited($, on)
    await $.classic.Notification({ message: 'Not continuing', notification_type: 'quota_auto_resume_disabled' })
    await clock.advance(1000)
    expect(status.at(-1)).toBe('Resuming in 2:59, usage limit reached')
    await clock.advance(LEAD + 60_000)
    expect(sent).toEqual(['continue'])
  })

  it('should count down when the built-in is turned off', async ($, on) => {
    const { status } = await limited($, on, false)
    expect(status.at(-1)).toBe('Resuming in 3:00, usage limit reached')
  })
})

describe('auto-resume backoff', () => {
  it("should start a later limit at five minutes once the person's own prompt follows a resume", async ($, on) => {
    const clock = mock.clock(on, { now: NOW })
    const sent: string[] = []
    on('session.start', ($, e) => ({ cwd: e.cwd }))
    on('command.register', () => ({ value: undefined }))
    on('session.usage', () => ({ value: { startedAt: NOW, context: { window: 200_000 }, rateLimits: [] } }))
    on('classic.StopFailure', () => ({}))
    on('prompt.submit', ($, e) => (sent.push(e.text), e))

    await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
    await $.classic.StopFailure({ error: 'rate_limit', last_assistant_message: 'Limit reached.' })
    await clock.advance(5 * 60_000)
    expect(sent).toEqual(['continue'])

    // The resumed turn ran; later the person types, and another limit hits.
    await $.prompt.submit({ text: 'next task', origin: { kind: 'composer' } } as never)
    await $.classic.StopFailure({ error: 'rate_limit', last_assistant_message: 'Limit reached.' })
    expect((await $.command.run({ command: 'auto-resume' })).text).toBe('Resuming in 5m.')
  })
})

describe('backoff', () => {
  it('should double from five minutes up to an hour', () => {
    expect([0, 1, 2, 3, 4, 5].map(backoff)).toEqual([5, 10, 20, 40, 60, 60].map(m => m * 60_000))
  })
})

describe('waiting', () => {
  it('should count the seconds only in the last hour', () => {
    expect(waiting(60_000)).toBe('Resuming in 1:00, usage limit reached')
    expect(waiting(60 * 60_000 - 1000)).toBe('Resuming in 59:59, usage limit reached')
    expect(waiting(60 * 60_000)).toBe('Resuming in 1h 0m, usage limit reached')
    expect(waiting(TWO_HOURS + 59_000)).toBe('Resuming in 2h 1m, usage limit reached')
  })
})

describe('span', () => {
  it('should round up to minutes, with hours from an hour on and days from a day on', () => {
    expect(span(TWO_HOURS + 60_000)).toBe('2h 1m')
    expect(span(2 * 60_000 + 1000)).toBe('3m')
    expect(span(73 * 60 * 60_000 + 12 * 60_000)).toBe('3d 1h')
  })
})
