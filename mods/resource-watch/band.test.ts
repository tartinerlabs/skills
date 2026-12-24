import { describe, expect, test as it } from 'claude-code/testing'
import { rows } from './hooks/band'

const PRO = { udid: 'BA196662-63D7-4B7C-B5FE-B0EC7A336C04', name: 'iPhone 18 Pro', runtime: 'iOS 27.2' }

describe('rows', () => {
  const me = { session: 'a', project: 'app', at: 0, items: { designs: { d1: { name: 'Onboarding', at: 0 } } } }

  it('should show free simulators in an Xcode project and this session’s designs', () => {
    expect(rows({ isXcode: true, booted: [PRO], others: [] }, me, 1000, 60_000)).toEqual([
      { id: PRO.udid, kind: 'simulators', name: 'iPhone 18 Pro', detail: '(iOS 27.2)', status: 'free', tone: 'inactive' },
      { id: 'd1', kind: 'designs', name: 'Onboarding', detail: 'design', status: 'in this session', tone: 'inactive' },
    ])
  })

  it('should name Xcode alone and warn when another session holds it too', () => {
    const held = { Xcode: { name: 'the Xcode app', at: 0 } }
    const other = { session: 'b', project: 'web', at: 0, items: { xcode: held } }
    expect(rows({ isXcode: false, booted: [], others: [other] }, { ...me, items: { xcode: held } }, 1000, 60_000)).toEqual([
      { id: 'Xcode', kind: 'xcode', name: 'Xcode', detail: '', status: 'also in the web session', tone: 'warning' },
    ])
  })

  it('should drop a claim from a session that stopped writing it', () => {
    const gone = { session: 'b', project: 'web', at: -10 * 60_000, items: { simulators: { [PRO.udid]: { name: PRO.name, at: 0 } } } }
    expect(rows({ isXcode: true, booted: [PRO], others: [gone] }, null, 1000, 60 * 60_000)[0]?.status).toBe('free')
  })
})
