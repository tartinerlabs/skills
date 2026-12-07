import { segments } from './commands'
import { ECOSYSTEMS, ecosystemOf, parseFallbacks } from './ecosystems'

// Subcommands that only read what is installed globally.
const GLOBAL_READS = new Set(['ls', 'list', 'outdated', 'root', 'bin', 'dir', 'view', 'info', 'why'])

/**
 * Each global install in `command`, as written: it changes the machine, not
 * the project, so it goes to the user to allow rather than being stopped.
 */
export const globalInstalls = (command: string): string[] =>
  segments(command).flatMap(({ words, raw }) => {
    const [program, ...args] = words

    if (program === undefined) return []

    const isGlobal =
      (['npm', 'pnpm', 'bun'].includes(program) && args.some(arg => arg === '-g' || arg === '--global') && !GLOBAL_READS.has(args.find(arg => !arg.startsWith('-')) ?? '')) ||
      (program === 'yarn' && args[0] === 'global' && !GLOBAL_READS.has(args[1] ?? '')) ||
      (program === 'uv' && args[0] === 'tool' && ['install', 'upgrade'].includes(args[1] ?? '')) ||
      (program === 'pipx' && ['install', 'upgrade', 'inject'].includes(args[0] ?? '')) ||
      (['pip', 'pip3'].includes(program) && args[0] === 'install' && args.some(arg => arg === '--user' || arg === '--break-system-packages'))

    return isGlobal ? [raw.join(' ')] : []
  })

/** Each global install in `command`, as its words as written. */
export const globalSegments = (command: string): string[][] =>
  segments(command).flatMap(({ raw }) => (globalInstalls(raw.join(' ')).length > 0 ? [raw] : []))

/** The command each manager installs a tool globally with. */
const GLOBAL_INSTALL: Record<string, string> = {
  npm: 'npm install -g',
  pnpm: 'pnpm --config.minimum-release-age-strict=true add -g',
  yarn: 'yarn global add',
  bun: 'bun add -g',
  uv: 'uv tool install',
  pip: 'pipx install',
}

/** The managers named in the global-manager setting, by ecosystem: `pnpm, uv`; `pipx` stands for pip's tools. */
export const parseGlobalManagers = (setting: unknown): Map<string, string> =>
  parseFallbacks(String(setting ?? '').replace(/\bpipx\b/g, 'pip'))

/** The packages a global install names: the words after its install verb that are not flags. */
const globalPackages = (raw: readonly string[]): string[] => {
  const [program, ...args] = raw
  const skip = program === 'yarn' ? 2 : program === 'uv' ? 2 : 1

  return args.slice(skip).filter(arg => !arg.startsWith('-'))
}

/**
 * The reason a global install is stopped because it uses another manager than
 * the preferred one, with the command to run instead where it installs packages.
 */
export const globalManagerReason = (raw: readonly string[], preferred: string): string | undefined => {
  const ecosystem = ecosystemOf(raw[0] ?? '')
  const used = ecosystem === undefined ? undefined : ECOSYSTEMS[ecosystem]!.words[raw[0]!]

  if (used === undefined || used === preferred) return undefined

  const packages = globalPackages(raw)
  const verb = raw[0] === 'yarn' ? raw[2] : raw[0] === 'uv' ? raw[2] : raw[1]
  const installs = ['install', 'i', 'add', 'a'].includes(verb ?? '') || (raw[0] === 'pip' || raw[0] === 'pip3' ? verb === 'install' : false)
  const name = preferred === 'pip' ? 'pipx' : preferred
  const instead = installs && packages.length > 0 && GLOBAL_INSTALL[preferred] !== undefined ? `Run \`${GLOBAL_INSTALL[preferred]} ${packages.join(' ')}\` instead.` : `Use ${name} for it instead.`

  return `package-manager: global installs here use ${name}, not ${raw[0]}. ${instead}`
}

/** What the permission prompt says about a global install. */
export const globalReason = (installs: readonly string[]): string =>
  `package-manager: \`${installs.join('` and `')}\` installs globally, changing this machine rather than the project. Allow it only if you want it installed for every project.`
