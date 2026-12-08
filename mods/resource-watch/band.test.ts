import { describe, expect, test as it } from 'claude-code/testing'
import { rows } from './hooks/band'

const PRO = { udid: 'BA196662-63D7-4B7C-B5FE-B0EC7A336C04', name: 'iPhone 18 Pro', runtime: 'iOS 27.2' }

describe('rows', () => {
  const me = { session: 'a', project: 'app', at: 0, items: { designs: { d1: { name: 'Onboarding', at: 0 } } } }

  it('should show free simulators in an Xcode project and this session’s designs', () => {
    expect(rows({ isXcode: true, booted: [PRO], others: [] }, me, 1000, 60_000)).toEqual([
      { icon: '📱', label: 'iPhone 18 Pro (iOS 27.2)', status: 'free', color: 'gray' },
      { icon: '🎨', label: 'Onboarding', status: 'this session', color: 'green' },
    ])
  })

  it('should drop a claim from a session that stopped writing it', () => {
    const gone = { session: 'b', project: 'web', at: -10 * 60_000, items: { simulators: { [PRO.udid]: { name: PRO.name, at: 0 } } } }
    expect(rows({ isXcode: true, booted: [PRO], others: [gone] }, null, 1000, 60 * 60_000)[0]?.status).toBe('free')
  })
})
