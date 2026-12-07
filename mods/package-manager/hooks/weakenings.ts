import { segments } from './commands'
import { entriesOf, jsonEntriesOf, valueOf } from './config-text'
import { DAY, GATES, type Topic, gatesOf } from './gates'
import { STRICT_ENV, STRICT_FLAG } from './strict'

// Words whose flags can move a gate.
const GATED_WORDS = new Set(['npm', 'npx', 'pnpm', 'pnpx', 'yarn', 'bun', 'bunx', 'uv', 'uvx', 'pip', 'pip3', 'pipx'])

// Flags that weaken a gate for one run, by what they weaken.
const GATE_FLAGS: Record<string, Topic> = {
  '--minimum-release-age': 'release-age',
  '--minimum-release-age-exclude': 'release-age',
  '--minimum-release-age-excludes': 'release-age',
  '--no-minimum-release-age-strict': 'release-age',
  '--min-release-age': 'release-age',
  '--min-release-age-exclude': 'release-age',
  '--before': 'release-age',
  '--no-time-gate': 'release-age',
  '--exclude-newer': 'release-age',
  '--exclude-newer-package': 'release-age',
  '--dangerously-allow-all-builds': 'scripts',
  '--allow-build': 'scripts',
  '--dangerously-allow-all-scripts': 'scripts',
  '--allow-scripts': 'scripts',
  '--no-ignore-scripts': 'scripts',
  '--override': 'overrides',
}

// Environment variables that set a gate, by what they weaken.
const GATE_ENV: Array<[RegExp, Topic]> = [
  [/^(npm|pnpm)_config_(min(imum)?_release_age\w*|before)$/i, 'release-age'],
  [/^YARN_NPM_(MINIMAL_AGE_GATE|PREAPPROVED_PACKAGES)$/, 'release-age'],
  [/^UV_EXCLUDE_NEWER(_PACKAGE)?$/, 'release-age'],
  [/^(npm|pnpm)_config_(ignore_scripts|allow_scripts|dangerously_allow_all_\w+)$/i, 'scripts'],
  [/^(YARN_ENABLE_SCRIPTS|UV_NO_BUILD)$/, 'scripts'],
]

const squash = (name: string) => name.toLowerCase().replace(/[-_.]/g, '')

/** The topic of a setting name, in any spelling (`minimum-release-age`, `minimumReleaseAge`), or undefined when it is not guarded. */
export const topicOfKey = (name: string): Topic | undefined =>
  GATES.find(gate => !gate.files.includes('package.json') && squash(gate.key) === squash(name))?.topic

/** One way a command or change weakens a guard. */
export type Weakening = { topic: Topic; change: string }

/** What in `command` weakens a guard: a flag, a variable, or a config or `pkg set` command. */
export const commandWeakenings = (command: string): Weakening[] => {
  const found: Weakening[] = []

  for (const { assigns, words } of segments(command)) {
    for (const word of [...assigns, ...words]) {
      const name = STRICT_ENV.test(word) ? undefined : word.match(/^(\w+)=/)?.[1]
      const topic = name === undefined ? undefined : GATE_ENV.find(([pattern]) => pattern.test(name))?.[1]

      if (topic !== undefined) found.push({ topic, change: `sets ${name}` })
    }

    const [program, ...args] = words

    if (program === undefined || !GATED_WORDS.has(program)) continue

    for (const arg of args) {
      const flag = arg.split('=')[0]!

      if (STRICT_FLAG.test(arg)) continue
      const topic = Object.hasOwn(GATE_FLAGS, flag) ? GATE_FLAGS[flag] : flag.startsWith('--config.') ? topicOfKey(flag.slice(9)) : undefined

      if (topic !== undefined) found.push({ topic, change: `passes ${flag}` })
      if (flag === '--minimum-release-age-strict' && /=false$/.test(arg)) found.push({ topic: 'release-age', change: `passes ${arg}` })
      if ((flag === '--ignore-scripts' || flag === '--ignoreScripts') && /=false$/.test(arg)) found.push({ topic: 'scripts', change: `passes ${arg}` })
    }

    const config = args.indexOf('config')
    const key = args[config + 2]?.split('=')[0]
    const keyTopic = key === undefined ? undefined : topicOfKey(key)

    if (config !== -1 && ['set', 'delete', 'rm', 'unset'].includes(args[config + 1] ?? '') && keyTopic !== undefined) {
      found.push({ topic: keyTopic, change: `runs ${program} config ${args[config + 1]} ${key}` })
    }

    if (args[0] === 'pkg' && args[1] === 'set') {
      for (const path of args.slice(2).map(arg => arg.split('=')[0]!)) {
        const gate = GATES.find(gate => gate.files.includes('package.json') && (path === gate.key || path.startsWith(`${gate.key}.`) || path.startsWith(`${gate.key}[`)))

        if (gate !== undefined) found.push({ topic: gate.topic, change: `runs ${program} pkg set ${path}` })
      }
    }

    if (program === 'pnpm' && args[0] === 'approve-builds') found.push({ topic: 'scripts', change: 'runs pnpm approve-builds' })

    // `pnpm audit --fix` writes overrides, and every form of it writes minimumReleaseAgeExclude entries.
    const fix = args[0] === 'audit' ? args.findIndex(arg => arg === '--fix' || arg.startsWith('--fix=')) : -1

    if (program === 'pnpm' && fix !== -1) {
      const mode = args[fix]!.split('=')[1] ?? args[fix + 1]

      if (mode !== 'update') found.push({ topic: 'overrides', change: 'runs pnpm audit --fix, which writes overrides' })
      found.push({ topic: 'release-age', change: 'runs pnpm audit --fix, which adds too-new patches to minimumReleaseAgeExclude' })
    }
    if (program === 'bun' && args[0] === 'pm' && args[1] === 'trust') found.push({ topic: 'scripts', change: 'runs bun pm trust' })
  }

  return found
}

/** A wait in seconds: a bare number in `unit`s, `3d`, `12 hours`, `P7D`; `false` is none; NaN when it is not a wait, like a date. */
export const secondsOf = (value: string, unit: number): number => {
  if (value === 'false') return 0
  if (/^\d+(\.\d+)?$/.test(value)) return Number(value) * unit

  const friendly = value.match(/^(\d+(?:\.\d+)?)\s*(s|secs?|seconds?|m|mins?|minutes?|h|hrs?|hours?|d|days?|w|weeks?)$/i)
  const units: Record<string, number> = { s: 1, m: 60, h: 3_600, d: DAY, w: 7 * DAY }

  if (friendly !== null) return Number(friendly[1]) * units[friendly[2]![0]!.toLowerCase()]!

  const iso = value.match(/^P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/i)

  if (iso !== null && value.length > 1) {
    const [, w = 0, d = 0, h = 0, m = 0, s = 0] = iso

    return Number(w) * 7 * DAY + Number(d) * DAY + Number(h) * 3_600 + Number(m) * 60 + Number(s)
  }

  return Number.NaN
}

/** How going from `before` to `after` weakens the guarded settings in the file at `path`; empty when it does not. */
export const weakenings = (path: string, before: string, after: string): Weakening[] =>
  gatesOf(path).flatMap(({ topic, key, kind, unit = 1, fallback, weakens }): Weakening[] => {
    const isJson = path.endsWith('.json')

    if (kind === 'list') {
      const read = (text: string) => (isJson ? jsonEntriesOf(text, key) : entriesOf(text, key))
      const had = new Set(read(before))

      return read(after)
        .filter(entry => !had.has(entry) && (weakens === undefined || weakens.test(entry)))
        .map(entry => ({ topic, change: `adds ${entry} to ${key}` }))
    }

    const was = isJson ? jsonEntriesOf(before, key)[0]?.replace(/^=/, '') : valueOf(before, key)
    const is = isJson ? jsonEntriesOf(after, key)[0]?.replace(/^=/, '') : valueOf(after, key)

    if (was === is) return []
    if (kind === 'safe-true') return is === 'false' ? [{ topic, change: `sets ${key} to false` }] : []
    if (kind === 'safe-false') return is === 'true' ? [{ topic, change: `sets ${key} to true` }] : []
    if (kind === 'value') return is === undefined ? [] : [{ topic, change: `sets ${key} to ${is}` }]

    const from = was === undefined ? (fallback ?? 0) : secondsOf(was, unit)
    const to = is === undefined ? (fallback ?? 0) : secondsOf(is, unit)

    if (Number.isNaN(from) || Number.isNaN(to)) return [{ topic, change: `changes ${key} to ${is ?? 'nothing'}` }]
    if (to >= from) return []

    return [{ topic, change: is === undefined ? `removes ${key}` : `lowers ${key} to ${is}` }]
  })

/** What each guard protects, and what Claude does instead of weakening it. */
const WHY: Record<Topic, string> = {
  'release-age':
    'The release-age gate holds new versions back until a bad release can be caught. Tell the user which package needs a newer version and offer to pin the newest version old enough, or to wait.',
  scripts:
    "Install scripts are how a malicious package runs code on install, so they run only for packages the user approved. Tell the user which package wants its build script run and let them approve it.",
  overrides:
    'An override forces a version on every package that depends on it. Bump the direct dependency instead, or leave a transitive one until its parent updates, and tell the user.',
}

/** The reason a change is stopped: what it does, why each guard matters, and that the change is the user's to make. */
export const guardReason = (what: string, found: readonly Weakening[]): string =>
  `package-manager: this ${what} ${found.map(({ change }) => change).join('; ')}. ` +
  [...new Set(found.map(({ topic }) => topic))].map(topic => WHY[topic]).join(' ') +
  " Don't work around it: making this change is the user's call."

