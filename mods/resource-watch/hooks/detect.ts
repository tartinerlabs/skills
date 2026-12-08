import type { Kind, Sim } from '../types'

// Xcode MCP tools that run on the scheme's run destination without naming it.
const XCODE_RUN = /^mcp__xcode__(RunProject|RunAllTests|RunSomeTests|DeviceInteraction\w+)$/
// Xcode MCP tools that drive the one Xcode app every session shares: its scheme, destination, workspace, builds and runs.
const XCODE_STATE = /^mcp__xcode__(XcodeSwitch\w+|XcodeOpenWorkspace|XcodeCloseWorkspace|BuildProject|RunProject|StopProject|RunAllTests|RunSomeTests)$/
const DESIGN = /^mcp__claude-design__/
export const SIM_COMMAND = /\b(simctl|xcodebuild|Simulator)\b/
// simctl subcommands and xcodebuild flags that only look: listing devices, SDKs or destinations, help and versions.
const SIMCTL_READ = /^(list|help|getenv|-h|--help|--version)$/
const XCODEBUILD_READ = /^-(list|showsdks|showdestinations|showBuildSettings|version|help)$/

/** Drops control characters, so a device or project name cannot carry terminal escapes. */
export const clean = (text: string) => text.replace(/[\u0000-\u001f\u007f-\u009f]/g, '')

type SimctlDevice = { udid: string; name: string; state: string }

/** Whether every simctl and xcodebuild call in a command only looks, as `simctl list` does, so it takes no simulator. */
export function isReadOnly(command: string) {
  const simctl = [...command.matchAll(/\bsimctl\s+(\S+)/g)].map(m => m[1]!)
  const xcodebuild = [...command.matchAll(/\bxcodebuild\b([^|;&\n]*)/g)].map(m => m[1]!.trim().split(/\s+/))
  // `open -a Simulator` and the like.
  if (!simctl.length && !xcodebuild.length) return false

  return simctl.every(s => SIMCTL_READ.test(s)) && xcodebuild.every(args => args.some(a => XCODEBUILD_READ.test(a)))
}

/** The booted devices in `xcrun simctl list devices booted -j`, with each runtime key read as `iOS 27.2`. */
export function parseBooted(json: { devices?: Record<string, SimctlDevice[]> }): Sim[] {
  return Object.entries(json.devices ?? {}).flatMap(([key, devices]) => {
    const runtime = (key.split('.').pop() ?? key).replace(/-(\d+)-(\d+)$/, ' $1.$2').replace(/-(\d+)$/, ' $1')

    return devices.filter(d => d.state === 'Booted').map(d => ({ udid: d.udid, name: clean(d.name), runtime }))
  })
}

/**
 * The booted simulators a tool call works on: those it names by UDID or by name (the longest name
 * wins, so `iPhone 18 Pro Max` is not also `iPhone 18 Pro`), else the only booted one when the call
 * says `booted` or is an Xcode run that uses the scheme's destination.
 */
export function simulatorsIn(tool: string, input: Record<string, unknown>, booted: readonly Sim[]): Sim[] {
  const text = tool === 'Bash' ? String(input.command ?? '') : tool.startsWith('mcp__xcode__') ? JSON.stringify(input) : ''
  if (!text || (tool === 'Bash' && (!SIM_COMMAND.test(text) || isReadOnly(text)))) return []

  const byUdid = booted.filter(s => text.includes(s.udid))
  if (byUdid.length) return byUdid
  const byName = booted.filter(s => text.includes(s.name))
  const named = byName.filter(s => !byName.some(o => o.name !== s.name && o.name.includes(s.name) && text.includes(o.name)))
  if (named.length) return named

  return booted.length === 1 && (/\bbooted\b/.test(text) || XCODE_RUN.test(tool)) ? [...booted] : []
}

export type Found = { id: string; name: string }
type Context = { tool: string; input: Record<string, unknown>; booted: readonly Sim[] }

/** What each kind of shared thing a tool call uses. Simulators and Claude Design projects are the baseline. */
export const DETECTORS: { kind: Kind; detect: (c: Context) => Found[] }[] = [
  { kind: 'simulators', detect: c => simulatorsIn(c.tool, c.input, c.booted).map(s => ({ id: s.udid, name: s.name })) },
  { kind: 'designs', detect: c => (DESIGN.test(c.tool) && typeof c.input.project_id === 'string' ? [{ id: c.input.project_id, name: '' }] : []) },
  { kind: 'xcode', detect: c => (XCODE_STATE.test(c.tool) ? [{ id: 'Xcode', name: 'the Xcode app' }] : []) },
]
