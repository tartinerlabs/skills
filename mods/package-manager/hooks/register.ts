import type { EngineInterface, Register } from 'claude-code'
import { isBypassingWrapper, isOffending, segments, wrapperReason } from './commands'
import { unquote } from './config-text'
import { type Detected, ECOSYSTEMS, MAYBE, ecosystemOf, fromMarkers, parseFallbacks } from './ecosystems'
import { equivalent, nodeAction, reason } from './equivalents'
import { gatesOf } from './gates'
import { globalInstalls, globalManagerReason, globalReason, globalSegments, parseGlobalManagers } from './globals'
import { lockfileOf, lockfileReason } from './lockfiles'
import { isStrictIn, passesStrict, resolvesVersions, strictReason } from './strict'
import { type Weakening, commandWeakenings, guardReason, weakenings } from './weakenings'

/** The text an Edit leaves in a file. */
export const applyEdit = (text: string, { old_string, new_string, replace_all }: { old_string: string; new_string: string; replace_all?: boolean }): string =>
  replace_all === true ? text.split(old_string).join(new_string) : text.replace(old_string, () => new_string)

export type Commit = { all: boolean; cwd?: string }

const within = (dir: string | undefined, path: string) => (dir === undefined || path.startsWith('/') ? path : `${dir}/${path}`)

/**
 * Each commit in `command`: whether it takes every tracked change (`-a`), and
 * the directory it runs in, following `cd` and `git -C`, relative to the
 * session's unless absolute; absent, the session's own.
 */
export const commitsOf = (command: string): Commit[] => {
  const found: Commit[] = []
  let dir: string | undefined

  for (const { words, raw } of segments(command)) {
    if (words[0] === 'cd' && raw[1] !== undefined && unquote(raw[1]) !== '') dir = within(dir, unquote(raw[1]))
    if (words[0] !== 'git' || !words.includes('commit')) continue

    const at = words.indexOf('-C')
    const cwd = at === -1 ? dir : within(dir, words[at + 1] ?? '.')

    found.push({ all: words.some(word => word === '--all' || /^-[A-Za-z]*a[A-Za-z]*$/.test(word)), ...(cwd === undefined ? {} : { cwd }) })
  }

  return found
}

/** How the changes a commit would take weaken a guard, read from git where the commit runs. */
const committedWeakenings = async ($: EngineInterface, { all, cwd }: Commit): Promise<Weakening[]> => {
  const git = (args: string[]) =>
    $.process.run(['git', ...args], cwd === undefined ? undefined : { cwd }).then(
      ({ exitCode, stdout }) => (exitCode === 0 ? stdout : undefined),
      () => undefined,
    )
  const root = (await git(['rev-parse', '--show-toplevel']))?.trim()
  const names = (await git(all ? ['diff', 'HEAD', '--name-only'] : ['diff', '--cached', '--name-only'])) ?? ''

  if (root === undefined) return []

  const found: Weakening[] = []

  for (const name of names.split('\n').filter(Boolean)) {
    if (gatesOf(name).length === 0) continue

    const before = (await git(['show', `HEAD:${name}`])) ?? ''
    const after = all ? await readText($, `${root}/${name}`) : ((await git(['show', `:${name}`])) ?? '')

    found.push(...weakenings(name, before, after).map(({ topic, change }) => ({ topic, change: `${name} ${change}` })))
  }

  return found
}

const parent = (dir: string): string | undefined => {
  const cut = Math.max(dir.lastIndexOf('/'), dir.lastIndexOf('\\'))
  const up = cut <= 0 ? dir.slice(0, cut + 1) : dir.slice(0, cut)

  return up === '' || up === dir ? undefined : up
}

const readText = ($: EngineInterface, path: string): Promise<string> =>
  $.fs.read(path).then(text => (typeof text === 'string' ? text : ''), () => '')

/** The nearest `file` from `from` (the session's directory unless given) up to the repository root, by its absolute path. */
const findUp = async ($: EngineInterface, file: string, from?: string): Promise<string | undefined> => {
  for (let dir: string | undefined = from ?? (await $.session.cwd()); dir !== undefined; dir = parent(dir)) {
    const names = (await $.fs.list(dir).catch(() => [])).map(entry => entry.name)

    if (names.includes(file)) return `${dir}/${file}`
    if (names.includes('.git')) return undefined
  }

  return undefined
}

/** The manager `ecosystem` uses and any wrapper the project ships for it. */
const detectWithWrapper = async ($: EngineInterface, ecosystem: string, from: string): Promise<Detected | undefined> => {
  const detected = await detect($, ecosystem, from)
  const file = detected === undefined ? undefined : ECOSYSTEMS[ecosystem]!.wrappers?.[detected.manager]
  const wrapper = file === undefined ? undefined : await findUp($, file, from)

  return detected === undefined || wrapper === undefined ? detected : { ...detected, wrapper }
}

/** The manager `ecosystem` uses, the nearest directory from `from` deciding, up to the repository root. */
const detect = async ($: EngineInterface, ecosystem: string, from: string): Promise<Detected | undefined> => {
  const { fields = [] } = ECOSYSTEMS[ecosystem]!

  for (let dir: string | undefined = from; dir !== undefined; dir = parent(dir)) {
    const names = (await $.fs.list(dir).catch(() => [])).map(entry => entry.name)

    for (const { file, pattern } of fields) {
      if (!names.includes(file)) continue

      const manager = (await readText($, `${dir}/${file}`)).match(pattern)?.[1]

      if (manager !== undefined) return { ecosystem, manager, source: file }
    }

    const marked = fromMarkers(ecosystem, names)

    if (marked !== undefined) return marked
    if (names.includes('.git')) return undefined
  }

  return undefined
}

/** Whether the project has `tool` installed: a `node_modules/.bin` entry from `from` up to the repository root. */
const hasLocalBin = async ($: EngineInterface, tool: string, from: string): Promise<boolean> => {
  if (!/^[\w.-]+$/.test(tool)) return false

  for (let dir: string | undefined = from; dir !== undefined; dir = parent(dir)) {
    if (await $.fs.exists(`${dir}/node_modules/.bin/${tool}`).catch(() => false)) return true
    if (await $.fs.exists(`${dir}/.git`).catch(() => false)) return false
  }

  return false
}

/** The reason a change to a file is stopped, or undefined when it may go on. */
const fileGuard = async ($: EngineInterface, verb: string, path: string, after: (before: string) => string): Promise<string | undefined> => {
  const lockfile = lockfileOf(path)

  if (lockfile !== undefined) return lockfileReason(path, lockfile)
  if (gatesOf(path).length === 0) return undefined

  const before = await readText($, path)
  const found = weakenings(path, before, after(before))

  return found.length === 0 ? undefined : guardReason(verb, found)
}

export const register: Register = (on, options) => {
  const fallbacks = parseFallbacks(options.fallback)
  const globalManagers = parseGlobalManagers(options.globalManager)

  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    const weakened = commandWeakenings(e.command)

    if (weakened.length > 0) return { deny: guardReason('command', weakened) }

    for (const commit of commitsOf(e.command)) {
      const found = await committedWeakenings($, commit)

      if (found.length > 0) return { deny: guardReason('commit', found) }
    }

    for (const raw of globalSegments(e.command)) {
      const preferred = globalManagers.get(ecosystemOf(raw[0] ?? '') ?? '')
      const deny = preferred === undefined ? undefined : globalManagerReason(raw, preferred)

      if (deny !== undefined) return { deny }
    }

    if (!MAYBE.test(e.command)) return next(e)

    const known = new Map<string, Detected | undefined>()
    let dir = await $.session.cwd()

    for (const segment of segments(e.command)) {
      const { words, raw } = segment
      const [word, sub] = words

      if (word === 'cd' && raw[1] !== undefined && unquote(raw[1]) !== '') dir = within(dir, unquote(raw[1]))
      if (word === undefined) continue

      const ecosystem = ecosystemOf(word)

      if (ecosystem === undefined) continue

      const isGlobal = globalInstalls(raw.join(' ')).length > 0
      const key = `${ecosystem} ${dir}`

      if (!(isGlobal && globalManagers.has(ecosystem))) {
        if (!known.has(key)) {
          const fallback = fallbacks.get(ecosystem)
          const detected = await detectWithWrapper($, ecosystem, dir)

          known.set(key, detected ?? (fallback === undefined ? undefined : { ecosystem, manager: fallback, source: 'your fallback setting' }))
        }

        const detected = known.get(key)

        if (detected !== undefined && isOffending(detected.manager, word, sub)) {
          const tool = ecosystem === 'node' && nodeAction(raw)?.kind === 'tool' ? nodeAction(raw)!.args.find(arg => !arg.startsWith('-')) : undefined
          const isLocal = tool !== undefined && (await hasLocalBin($, tool, dir))

          return { deny: reason(word, detected, equivalent(ecosystem, detected.manager, raw, () => isLocal)) }
        }

        if (detected !== undefined && isBypassingWrapper(detected, word, sub)) return { deny: wrapperReason(raw, detected) }
      }

      // A global install reads no workspace config, so only the flag makes it strict.
      if (resolvesVersions(words) && !passesStrict(segment)) {
        const workspace = isGlobal ? undefined : await findUp($, 'pnpm-workspace.yaml', dir)
        const strict = workspace !== undefined && isStrictIn(await readText($, workspace))

        if (!strict) return { deny: strictReason(raw) }
      }
    }

    return next(e)
  }).catch(($, e, next) => next(e))

  // A global install isn't refused: it goes to the user, even where a rule would allow it.
  on('tool.check', { tool: 'Bash' }, async ($, e, next) => {
    const command = (e.input as { command?: unknown } | undefined)?.command
    const installs = typeof command === 'string' ? globalInstalls(command) : []

    if (installs.length === 0) return next(e)

    const below = await next(e)

    return below.decision === 'deny' ? below : { decision: 'ask', reason: globalReason(installs) }
  }).catch(($, e, next) => next(e))

  // In auto mode the classifier decides instead of the dialog: a global install goes to the user there too.
  on('tool.judge', { tool: 'Bash' }, ($, e, next) => {
    const command = (e.input as { command?: unknown } | undefined)?.command
    const installs = typeof command === 'string' ? globalInstalls(command) : []

    return installs.length === 0 ? next(e) : { decision: 'ask', reason: globalReason(installs) }
  }).catch(($, e, next) => next(e))

  on('tool.call', { tool: 'Edit' }, async ($, e, next) => {
    const deny = await fileGuard($, 'edit', e.file_path, before => applyEdit(before, e))

    return deny === undefined ? next(e) : { deny }
  }).catch(($, e, next) => next(e))

  on('tool.call', { tool: 'Write' }, async ($, e, next) => {
    const deny = await fileGuard($, 'write', e.file_path, () => e.content)

    return deny === undefined ? next(e) : { deny }
  }).catch(($, e, next) => next(e))
}
