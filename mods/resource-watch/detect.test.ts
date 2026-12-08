import { describe, expect, test as it } from 'claude-code/testing'
import { DETECTORS, parseBooted, simulatorsIn } from './hooks/detect'

const PRO = { udid: 'BA196662-63D7-4B7C-B5FE-B0EC7A336C04', name: 'iPhone 18 Pro', runtime: 'iOS 27.2' }
const MAX = { udid: 'C0FFEE00-0000-4000-8000-000000000001', name: 'iPhone 18 Pro Max', runtime: 'iOS 27.2' }

const SIMCTL = JSON.stringify({
  devices: {
    'com.apple.CoreSimulator.SimRuntime.iOS-27-2': [{ udid: PRO.udid, name: PRO.name, state: 'Booted' }],
    'com.apple.CoreSimulator.SimRuntime.watchOS-12-0': [{ udid: 'W', name: 'Watch', state: 'Shutdown' }],
  },
})

const detect = (kind: string, tool: string, input: Record<string, unknown>) =>
  DETECTORS.find(d => d.kind === kind)!.detect({ tool, input, booted: [PRO] })

describe('parseBooted', () => {
  it('should keep booted devices and read the runtime key', () => {
    expect(parseBooted(JSON.parse(SIMCTL))).toEqual([PRO])
  })
})

describe('simulatorsIn', () => {
  it('should match a simulator by UDID or by its longest name', () => {
    expect(simulatorsIn('Bash', { command: `xcrun simctl install ${PRO.udid} App.app` }, [PRO, MAX])).toEqual([PRO])
    expect(simulatorsIn('Bash', { command: "xcodebuild -destination 'name=iPhone 18 Pro Max' test" }, [PRO, MAX])).toEqual([MAX])
  })

  it('should take the only booted simulator for booted and for Xcode runs', () => {
    expect(simulatorsIn('Bash', { command: 'xcrun simctl openurl booted myapp://x' }, [PRO])).toEqual([PRO])
    expect(simulatorsIn('mcp__xcode__RunProject', {}, [PRO])).toEqual([PRO])
    expect(simulatorsIn('mcp__xcode__RunProject', {}, [PRO, MAX])).toEqual([])
  })

  it('should leave a simulator alone for commands that only look', () => {
    expect(simulatorsIn('Bash', { command: 'xcrun simctl list devices booted' }, [PRO])).toEqual([])
    expect(simulatorsIn('Bash', { command: 'xcodebuild -showdestinations -scheme App' }, [PRO])).toEqual([])
    expect(simulatorsIn('Bash', { command: 'xcrun simctl io booted screenshot shot.png' }, [PRO])).toEqual([PRO])
    expect(simulatorsIn('Bash', { command: `xcodebuild -scheme App -destination 'id=${PRO.udid}' test` }, [PRO])).toEqual([PRO])
  })

  it('should ignore commands that do not touch a simulator', () => {
    expect(simulatorsIn('Bash', { command: `echo ${PRO.name}` }, [PRO])).toEqual([])
  })
})

describe('detectors', () => {
  it('should take the Xcode app on calls that change its state and leave reads alone', () => {
    expect(detect('xcode', 'mcp__xcode__XcodeSwitchScheme', { scheme: 'App' })).toEqual([{ id: 'Xcode', name: 'the Xcode app' }])
    expect(detect('xcode', 'mcp__xcode__BuildProject', {})).toHaveLength(1)
    expect(detect('xcode', 'mcp__xcode__XcodeRead', { path: 'a.swift' })).toEqual([])
  })

  it('should take a Claude Design project by its id', () => {
    expect(detect('designs', 'mcp__claude-design__render_preview', { project_id: 'p1', path: 'a.html' })).toEqual([{ id: 'p1', name: '' }])
  })
})
