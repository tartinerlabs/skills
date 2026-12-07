import type { Segment } from './commands'
import { valueOf } from './config-text'
import { ABOUT } from './ecosystems'

// Turning pnpm's strict release-age mode on for one run tightens the gate, so it is no weakening.
export const STRICT_FLAG = /^--config\.minimum-?release-?age-?strict=true$/i
export const STRICT_ENV = /^pnpm_config_minimum_release_age_strict=true$/i

// pnpm subcommands that resolve versions, so a too-new one can come in.
const RESOLVING = new Set(['add', 'install', 'i', 'update', 'up', 'upgrade', 'dlx'])

// pnpm options that take the next word as their value.
const VALUED = new Set(['--filter', '-F', '--dir', '-C', '--reporter', '--loglevel'])

/** Whether a pnpm command, by its words, resolves versions: installs, updates and one-off tools. */
export const resolvesVersions = (words: readonly string[]): boolean => {
  const [program, ...args] = words

  if (program === 'pnpx') return true
  if (program !== 'pnpm') return false

  const sub = args.find((arg, i) => !arg.startsWith('-') && !VALUED.has(args[i - 1] ?? ''))

  return sub === undefined ? !args.some(arg => ABOUT.has(arg)) : RESOLVING.has(sub)
}

/** Whether a command turns pnpm's strict release-age mode on for its own run. */
export const passesStrict = ({ assigns, words }: Segment): boolean => words.some(word => STRICT_FLAG.test(word)) || assigns.some(word => STRICT_ENV.test(word))

/**
 * Whether a `pnpm-workspace.yaml` makes the release-age gate strict: set
 * outright, or on by default because `minimumReleaseAge` is set explicitly.
 */
export const isStrictIn = (text: string): boolean => {
  const strict = valueOf(text, 'minimumReleaseAgeStrict')

  return strict === undefined ? valueOf(text, 'minimumReleaseAge') !== undefined : strict === 'true'
}

/** The reason a pnpm command is stopped until it runs in strict release-age mode, with the command to run. */
export const strictReason = (raw: readonly string[]): string =>
  `package-manager: pnpm isn't in strict release-age mode here, so a version younger than minimumReleaseAge would still install and pnpm would add it to minimumReleaseAgeExclude itself. ` +
  `Run \`${[raw[0], '--config.minimum-release-age-strict=true', ...raw.slice(1)].join(' ')}\` instead. ` +
  "If it fails because no version is old enough, pick the newest version past the gate or tell the user which package is held back and when it clears; never work around the gate. Making it strict for the whole project (minimumReleaseAgeStrict: true in pnpm-workspace.yaml) is the user's call."
