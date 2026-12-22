import { describe, expect, test as it } from 'claude-code/testing'
import { isDue, isLower, isFullAudit, modelKey, modelName, question, SNOOZE_MS } from './hooks/records'

const command = (name: string, args: string) => `<command-message>${name}</command-message>\n<command-name>/${name}</command-name>\n<command-args>${args}</command-args>`

describe('records', () => {
  it('should treat a context size and a release date as the same model', () => {
    expect(modelKey('claude-opus-5-6[1m]')).toBe('claude-opus-5-6')
    expect(modelKey('claude-haiku-4-5-20251001')).toBe('claude-haiku-4-5')
  })

  it('should name a Claude model in plain words and leave any other as it is', () => {
    expect(modelName('claude-opus-5-6')).toBe('Opus 5.6')
    expect(modelName('claude-fable-5')).toBe('Fable 5')
    expect(modelName('my-gateway/model')).toBe('my-gateway/model')
  })

  it('should be due on a new model, but not in a project seen for the first time', () => {
    expect(isDue({}, 'b', 0)).toBe(false)
    expect(isDue({ a: { status: 'baseline', at: 0 } }, 'b', 0)).toBe(true)
    for (const status of ['baseline', 'audited', 'skipped'] as const) expect(isDue({ b: { status, at: 0 } }, 'b', SNOOZE_MS * 9)).toBe(false)
  })

  it('should leave out the families below the lowest one, Opus unless set', () => {
    const lower = (lowest?: string) => ['claude-haiku-5-5', 'claude-sonnet-5-6', 'claude-opus-5-6', 'claude-fable-5-2'].filter(model => isLower(model, lowest))
    expect(lower()).toEqual(['claude-haiku-5-5', 'claude-sonnet-5-6'])
    expect(lower('haiku')).toEqual([])
    expect(lower('sonnet')).toEqual(['claude-haiku-5-5'])
    expect(lower('fable')).toEqual(['claude-haiku-5-5', 'claude-sonnet-5-6', 'claude-opus-5-6'])
    expect(isLower('us.anthropic.claude-haiku-4-5-v1:0', 'opus')).toBe(true)
    expect(isLower('my-gateway/model', 'fable')).toBe(false)
  })

  it('should never be due on an older version', () => {
    const seen = { 'claude-opus-5-6': { status: 'baseline' as const, at: 0 } }
    for (const key of ['claude-opus-5-5', 'claude-opus-5', 'claude-opus-4-8']) expect(isDue(seen, key, 0)).toBe(false)
    for (const key of ['claude-opus-5-7', 'claude-opus-5-10', 'claude-opus-6', 'claude-fable-5-2']) expect(isDue(seen, key, 0)).toBe(true)
  })

  it('should be due again a day after "Not now"', () => {
    const records = { b: { status: 'later' as const, at: 1000 } }
    expect(isDue(records, 'b', 1000 + SNOOZE_MS - 1)).toBe(false)
    expect(isDue(records, 'b', 1000 + SNOOZE_MS)).toBe(true)
  })

  it('should name the latest audit in the question', () => {
    const at = Date.UTC(2026, 11, 1)
    expect(question({ 'claude-opus-5': { status: 'audited', at: 0 }, 'claude-opus-5-5': { status: 'audited', at } }, 'claude-opus-5-6')).toBe(
      "Now on Opus 5.6. Last audited on Opus 5.5, 2026-12-01. Audit this project's agent instructions for this model?",
    )
    expect(question({ a: { status: 'skipped', at } }, 'claude-opus-5-6')).toBe("Now on Opus 5.6. Audit this project's agent instructions for this model?")
  })

  it('should count only a full audit', () => {
    expect(isFullAudit(command('doctor', 'prompt-audit'))).toBe(true)
    expect(isFullAudit(command('doctor', 'prompt-audit AGENTS.md'))).toBe(false)
    expect(isFullAudit(command('doctor', ''))).toBe(false)
    expect(isFullAudit('run /doctor prompt-audit for me')).toBe(false)
  })
})
