import { describe, expect, test as it } from 'claude-code/testing'
import { selfNote, waitNote } from './hooks/notes'

describe('notes', () => {
  it('should never point a waiting session at another simulator', () => {
    expect(waitNote('iPhone 18 Pro', ['the web session'])).toMatch(/Do not switch to another simulator or create one; ask your user if you cannot wait\.$/)
    expect(selfNote('Onboarding', ['another app session'])).toBe('resource-watch: Onboarding is also in use by another app session, which has been told you are using it. If a reply asks you to wait, wait for its next message.')
  })
})
