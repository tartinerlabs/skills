export type Detected = { ecosystem: string; manager: string; source: string; wrapper?: string }

/**
 * One ecosystem whose managers compete. Everything below is data; the walker
 * and matcher know no language.
 */
export type Ecosystem = {
  /** Lockfiles and build files that name the manager. Several disagreeing in one directory decide nothing. */
  markers: Record<string, string>
  /** Fields in a manifest that name the manager, the first capture group being its name; read before markers. */
  fields?: Array<{ file: string; pattern: RegExp }>
  /** The manager each command word belongs to. */
  words: Record<string, string>
  /** Subcommands of a word that never change the project, so any manager may run them. */
  readOnly?: Record<string, readonly string[]>
  /** For a word that is also a runtime: the only subcommands that manage packages. */
  managing?: Record<string, readonly string[]>
  /** How each manager runs a one-off tool, where the ecosystem has them. */
  exec?: Record<string, string>
  /** The wrapper script a project may ship for a manager, to run in place of the global install. */
  wrappers?: Record<string, string>
}

export const ECOSYSTEMS: Record<string, Ecosystem> = {
  node: {
    markers: {
      'pnpm-lock.yaml': 'pnpm',
      'package-lock.json': 'npm',
      'npm-shrinkwrap.json': 'npm',
      'yarn.lock': 'yarn',
      'bun.lock': 'bun',
      'bun.lockb': 'bun',
    },
    fields: [{ file: 'package.json', pattern: /"packageManager"\s*:\s*"(npm|pnpm|yarn|bun)@/ }],
    words: { npm: 'npm', npx: 'npm', pnpm: 'pnpm', pnpx: 'pnpm', yarn: 'yarn', bun: 'bun', bunx: 'bun' },
    readOnly: { npm: ['view', 'info', 'show', 'v', 'whoami', 'search', 'ping', 'docs', 'home', 'repo'] },
    managing: {
      bun: ['install', 'i', 'add', 'a', 'remove', 'rm', 'update', 'upgrade', 'x', 'pm', 'link', 'unlink', 'ci', 'outdated', 'patch', 'publish'],
    },
    exec: { npm: 'npx', pnpm: 'pnpm dlx', yarn: 'yarn dlx', bun: 'bunx' },
  },
  python: {
    markers: { 'uv.lock': 'uv', 'poetry.lock': 'poetry', 'pdm.lock': 'pdm', 'Pipfile.lock': 'pipenv', Pipfile: 'pipenv' },
    fields: [{ file: 'pyproject.toml', pattern: /^\[tool\.(poetry|pdm|uv)\]/m }],
    words: { pip: 'pip', pip3: 'pip', pipx: 'pip', uv: 'uv', uvx: 'uv', poetry: 'poetry', pdm: 'pdm', pipenv: 'pipenv' },
    readOnly: { pip: ['list', 'show', 'freeze', 'check', 'debug', 'config'], pip3: ['list', 'show', 'freeze', 'check', 'debug', 'config'] },
    exec: { pip: 'pipx run', uv: 'uvx', poetry: 'poetry run', pdm: 'pdm run', pipenv: 'pipenv run' },
  },
  jvm: {
    markers: {
      'pom.xml': 'maven',
      'build.gradle': 'gradle',
      'build.gradle.kts': 'gradle',
      'settings.gradle': 'gradle',
      'settings.gradle.kts': 'gradle',
    },
    words: { mvn: 'maven', mvnw: 'maven', gradle: 'gradle', gradlew: 'gradle' },
    wrappers: { maven: 'mvnw', gradle: 'gradlew' },
  },
}

// Flags and subcommands that only report on the tool itself.
export const ABOUT = new Set(['--version', '-v', '-V', 'version', '--help', '-h', 'help'])

// Words that run the next word as the command.
export const PREFIXES = new Set(['sudo', 'time', 'exec', 'command', 'nohup', 'env'])

// Interpreters that run a module as a command: `python -m pip` is `pip`.
export const MODULE_RUNNER = /^python[\d.]*$/

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')

const WORDS = Object.values(ECOSYSTEMS).flatMap(ecosystem => Object.keys(ecosystem.words))

export const MAYBE = new RegExp(`(^|[^\\w.-])(${WORDS.map(escape).join('|')})(?![\\w.-])`)

/** The ecosystem a command word belongs to. */
export const ecosystemOf = (word: string): string | undefined =>
  Object.keys(ECOSYSTEMS).find(name => Object.hasOwn(ECOSYSTEMS[name]!.words, word))

/** The ecosystem a manager's name belongs to, for the fallback setting. */
export const ecosystemOfManager = (manager: string): string | undefined =>
  Object.keys(ECOSYSTEMS).find(name => Object.values(ECOSYSTEMS[name]!.words).includes(manager))

/** The managers named in the fallback setting, by ecosystem: `pnpm, uv`. */
export const parseFallbacks = (setting: unknown): Map<string, string> =>
  new Map(
    String(setting ?? '')
      .split(/[\s,]+/)
      .filter(Boolean)
      .flatMap(manager => {
        const ecosystem = ecosystemOfManager(manager)

        return ecosystem === undefined ? [] : [[ecosystem, manager] as [string, string]]
      }),
  )

/** The marker in `names` and its manager, or undefined when there is none or they disagree. */
export const fromMarkers = (ecosystem: string, names: readonly string[]): Detected | undefined => {
  const { markers } = ECOSYSTEMS[ecosystem]!
  const found = names.filter(name => Object.hasOwn(markers, name))
  const managers = new Set(found.map(name => markers[name]))

  return managers.size === 1 ? { ecosystem, manager: markers[found[0]!]!, source: found[0]! } : undefined
}
