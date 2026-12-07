import { type Detected, ECOSYSTEMS } from './ecosystems'

/** What each Node manager runs for each kind of command. */
const NODE: Record<string, Record<'install' | 'frozen' | 'add' | 'remove' | 'update' | 'run' | 'exec' | 'dlx' | 'dev' | 'exact', string>> = {
  npm: { install: 'npm install', frozen: 'npm ci', add: 'npm install', remove: 'npm uninstall', update: 'npm update', run: 'npm run', exec: 'npx', dlx: 'npx', dev: '-D', exact: '-E' },
  pnpm: {
    install: 'pnpm install',
    frozen: 'pnpm install --frozen-lockfile',
    add: 'pnpm add',
    remove: 'pnpm remove',
    update: 'pnpm update',
    run: 'pnpm run',
    exec: 'pnpm exec',
    dlx: 'pnpm dlx',
    dev: '-D',
    exact: '-E',
  },
  yarn: {
    install: 'yarn install',
    frozen: 'yarn install --immutable',
    add: 'yarn add',
    remove: 'yarn remove',
    update: 'yarn up',
    run: 'yarn run',
    exec: 'yarn exec',
    dlx: 'yarn dlx',
    dev: '-D',
    exact: '-E',
  },
  bun: {
    install: 'bun install',
    frozen: 'bun install --frozen-lockfile',
    add: 'bun add',
    remove: 'bun remove',
    update: 'bun update',
    run: 'bun run',
    exec: 'bunx',
    dlx: 'bunx',
    dev: '-d',
    exact: '--exact',
  },
}

/** What each Python manager runs for each kind of command; `pip` stands for `uv pip`'s pip-style installs. */
const PYTHON: Record<string, Record<'add' | 'remove' | 'install' | 'run' | 'tool', string> & { pip?: string }> = {
  uv: { add: 'uv add', remove: 'uv remove', install: 'uv sync', run: 'uv run', tool: 'uvx', pip: 'uv pip install' },
  poetry: { add: 'poetry add', remove: 'poetry remove', install: 'poetry install', run: 'poetry run', tool: 'pipx run' },
  pdm: { add: 'pdm add', remove: 'pdm remove', install: 'pdm install', run: 'pdm run', tool: 'pipx run' },
  pipenv: { add: 'pipenv install', remove: 'pipenv uninstall', install: 'pipenv install', run: 'pipenv run', tool: 'pipx run' },
}

/** One kind of package command, the words after it, and for a tool, its name. */
export type Action = { kind: 'install' | 'frozen' | 'add' | 'remove' | 'update' | 'run' | 'tool' | 'pip'; args: string[] }

const isFlag = (word: string) => word.startsWith('-')

/** What a Node package command does, read from its words as written; undefined when it can't be told. */
export const nodeAction = (raw: readonly string[]): Action | undefined => {
  const [program, sub, ...rest] = raw

  if (program === 'npx' || program === 'pnpx' || program === 'bunx') return { kind: 'tool', args: raw.slice(1) }
  if ((program === 'pnpm' || program === 'yarn') && sub === 'dlx') return { kind: 'tool', args: rest }
  if (program === 'npm' && (sub === 'exec' || sub === 'x')) return { kind: 'tool', args: rest[0] === '--' ? rest.slice(1) : rest }
  if (program === 'bun' && sub === 'x') return { kind: 'tool', args: rest }
  if (program === 'yarn' && (sub === undefined || isFlag(sub))) return { kind: 'install', args: raw.slice(1) }
  if (sub === undefined) return undefined
  if (['install', 'i', 'add', 'a'].includes(sub)) return { kind: rest.some(word => !isFlag(word)) ? 'add' : 'install', args: rest }
  if (sub === 'ci') return { kind: 'frozen', args: rest }
  if (['uninstall', 'un', 'remove', 'rm', 'r'].includes(sub)) return { kind: 'remove', args: rest }
  if (['update', 'upgrade', 'up'].includes(sub)) return { kind: 'update', args: rest }
  if (sub === 'run' || sub === 'run-script') return { kind: 'run', args: rest[0] !== undefined && rest[1] === '--' ? [rest[0], ...rest.slice(2)] : rest }
  if (['test', 't', 'start', 'stop', 'restart'].includes(sub)) return { kind: 'run', args: [sub === 't' ? 'test' : sub, ...(rest[0] === '--' ? rest.slice(1) : rest)] }

  return undefined
}

/** What a Python package command does, read from its words as written; undefined when it can't be told. */
export const pythonAction = (raw: readonly string[]): Action | undefined => {
  const [program, sub, ...rest] = raw

  if (program === 'uvx') return { kind: 'tool', args: raw.slice(1) }
  if (program === 'pipx' && sub === 'run') return { kind: 'tool', args: rest }
  if (program === 'pip' || program === 'pip3') {
    if (sub === 'install') return rest.some(word => /^(-r|-e|--requirement|--editable)$/.test(word)) ? { kind: 'pip', args: rest } : { kind: 'add', args: rest }
    if (sub === 'uninstall') return { kind: 'remove', args: rest.filter(word => word !== '-y' && word !== '--yes') }

    return undefined
  }

  if (program === 'pipenv' && sub === 'install') return { kind: rest.some(word => !isFlag(word)) ? 'add' : 'install', args: rest }
  if (sub === 'add') return { kind: 'add', args: rest }
  if (sub === 'remove' || sub === 'uninstall') return { kind: 'remove', args: rest }
  if (sub === 'sync' || sub === 'install') return { kind: 'install', args: rest }
  if (sub === 'run') return { kind: 'run', args: rest }

  return undefined
}

// Flags each Node manager spells its own way.
const DEV_FLAGS = new Set(['-D', '-d', '--dev', '--save-dev'])
const EXACT_FLAGS = new Set(['-E', '--exact', '--save-exact'])
const DROPPED_FLAGS = new Set(['-S', '--save', '--save-prod', '-P', '-y', '--yes'])

/**
 * The command `manager` runs for `raw`, as the user would type it; undefined
 * when there is no sure translation. A tool the project has installed runs
 * with the manager's exec, any other with its dlx, which fetches it.
 */
export const equivalent = (ecosystem: string, manager: string, raw: readonly string[], isLocal: (tool: string) => boolean = () => false): string | undefined => {
  if (ecosystem === 'node') {
    const verbs = NODE[manager]
    const action = nodeAction(raw)

    if (verbs === undefined || action === undefined) return undefined

    if (action.kind === 'tool') {
      const at = action.args.findIndex(word => !isFlag(word))
      const own = action.args.slice(0, at === -1 ? action.args.length : at)
      const tool = action.args[at]

      if (tool === undefined || own.some(word => !DROPPED_FLAGS.has(word))) return undefined

      return [isLocal(tool) ? verbs.exec : verbs.dlx, ...action.args.slice(at)].join(' ')
    }

    const args = action.args.flatMap(word => (DEV_FLAGS.has(word) ? [verbs.dev] : EXACT_FLAGS.has(word) ? [verbs.exact] : DROPPED_FLAGS.has(word) ? [] : [word]))

    return [verbs[action.kind as keyof typeof verbs], ...args].join(' ')
  }

  if (ecosystem === 'python') {
    const verbs = PYTHON[manager]
    const action = pythonAction(raw)

    if (verbs === undefined || action === undefined) return undefined
    if (action.kind === 'pip') return verbs.pip === undefined ? undefined : [verbs.pip, ...action.args].join(' ')

    return [verbs[action.kind as 'add' | 'remove' | 'install' | 'run' | 'tool'], ...action.args].join(' ')
  }

  return undefined
}

/** The reason a command is stopped, naming the command to run instead when there is a sure one. */
export const reason = (word: string, { ecosystem, manager, source }: Detected, instead?: string): string => {
  const exec = ECOSYSTEMS[ecosystem]?.exec?.[manager]
  const head = `package-manager: this project uses ${manager} (${source}), not ${word}.`

  if (instead !== undefined) return `${head} Run \`${instead}\` instead.`

  return `${head} Run the ${manager} equivalent instead` + (exec === undefined ? '.' : `, with \`${exec}\` for one-off tools.`)
}

