import type { EcosystemId, JsManager } from './ecosystems'
import { githubRepo, npmName, pypiName } from './names'

const PREFIXES = new Set(['sudo', 'time', 'exec', 'command', 'nohup', 'env'])
const ASSIGN = /^[A-Za-z_][A-Za-z0-9_]*=/

// What runs a package's bin for one go, so `<runner> skills add` is caught however it is spelled.
const RUNNERS = new Set(['npx', 'pnpx', 'bunx', 'dlx', 'x'])
const SKILL_INSTALLS = new Set(['add', 'a', 'install', 'i'])

/** Each simple command in `command` as its words, without leading variable assignments and prefixes such as `sudo`. */
function segments(command: string) {
  return command.split(/&&|\|\||[;|\n]/).map(segment => {
    const words = segment
      .trim()
      .split(/\s+/)
      .map(w => w.replace(/^['"]|['"]$/g, ''))
      .filter(Boolean)
    while (words.length && (ASSIGN.test(words[0]!) || PREFIXES.has(words[0]!))) words.shift()

    return words
  })
}

/** The words that are not options, nor the values of options that take one. */
const positionals = (args: string[], valued: Set<string>) => args.filter((arg, i) => !arg.startsWith('-') && !valued.has(args[i - 1] ?? ''))

/** Whether `command` installs an agent skill with the skills CLI (`npx skills add …`, `pnpm dlx skills install`, …). */
export function isSkillInstall(command: string) {
  return segments(command).some(words => {
    const at = words.findIndex(w => /^skills(@\S+)?$/.test(w))
    if (at < 0 || (at > 0 && !words.slice(0, at).some(w => RUNNERS.has(w)))) return false
    const sub = words.slice(at + 1).find(w => !w.startsWith('-'))

    return sub !== undefined && SKILL_INSTALLS.has(sub)
  })
}

/** Why a skill install goes to the user. */
export const INSTALL_REASON =
  'skill-finder: installing an agent skill adds instructions Claude will follow, so it needs your OK first, whatever the permission mode.'

const JS_ADDS: Record<JsManager, Set<string>> = {
  pnpm: new Set(['add', 'install', 'i']),
  npm: new Set(['install', 'i', 'add', 'in']),
  yarn: new Set(['add']),
  bun: new Set(['add', 'install', 'i', 'a']),
}
const JS_VALUED: Record<JsManager, Set<string>> = {
  pnpm: new Set(['--filter', '-F', '--dir', '-C', '--reporter', '--loglevel']),
  npm: new Set(['--workspace', '-w', '--prefix', '--registry', '--loglevel', '--tag']),
  yarn: new Set(['--cwd']),
  bun: new Set(['--cwd', '--registry']),
}
const PY_VALUED = new Set(['-r', '--requirement', '-c', '--constraint', '-e', '--editable', '-i', '--index-url', '--extra-index-url', '--group', '-G', '--optional', '--extra', '--source', '-t', '--target'])
const CARGO_VALUED = new Set(['-F', '--features', '-p', '--package', '--rename', '--registry', '--branch', '--tag', '--rev', '--target'])

const isJsManager = (word: string): word is JsManager => word in JS_ADDS

/** What one install command added: the packages, and the JavaScript manager that ran it when it was one. */
export type Install = { ecosystem: EcosystemId; names: string[]; manager?: JsManager }

/** The packages one command's words add, in whichever ecosystem runs them. */
function installOf(words: string[]): Install | undefined {
  const [program, ...args] = words
  if (!program) return undefined

  if (isJsManager(program)) {
    const [sub, ...specs] = positionals(args, JS_VALUED[program])
    if (!sub || !JS_ADDS[program].has(sub)) return undefined
    return { ecosystem: 'npm', manager: program, names: specs.map(npmName).filter(n => n !== undefined) }
  }

  // pip, pip3, `python -m pip`, uv, uv pip, poetry, pdm and pipenv.
  const py = /^python[\d.]*$/.test(program) && args[0] === '-m' ? args.slice(1) : words
  const [tool, ...rest] = py
  if (tool && /^(pip3?|uv|poetry|pdm|pipenv)$/.test(tool)) {
    const [sub, ...more] = positionals(rest, PY_VALUED)
    const specs =
      (/^pip3?$/.test(tool) && sub === 'install') || (tool === 'pipenv' && sub === 'install')
        ? more
        : tool === 'uv' && sub === 'pip' && more[0] === 'install'
          ? more.slice(1)
          : /^(uv|poetry|pdm)$/.test(tool) && sub === 'add'
            ? more
            : undefined
    return specs && { ecosystem: 'pypi', names: specs.map(pypiName).filter(n => n !== undefined) }
  }

  if (program === 'go' && args[0] === 'get') {
    const names = positionals(args.slice(1), new Set()).map(s => s.split('@')[0]!.toLowerCase())
    return { ecosystem: 'go', names: names.filter(n => n.includes('/')) }
  }

  if (program === 'cargo' && args[0] === 'add') {
    // A crate from a path or a git repository is no crates.io package.
    if (args.some(a => /^--(path|git)(=|$)/.test(a))) return undefined
    return { ecosystem: 'crates', names: positionals(args.slice(1), CARGO_VALUED).map(s => s.split('@')[0]!.toLowerCase()) }
  }

  if (program === 'swift' && args[0] === 'package' && args[1] === 'add-dependency') {
    const repo = args[2] ? githubRepo(args[2]) : undefined
    return repo && { ecosystem: 'swift', names: [`github.com/${repo.owner}/${repo.repo}`] }
  }

  return undefined
}

/** The packages each install command in `command` adds. */
export function installedPackages(command: string) {
  return segments(command)
    .map(installOf)
    .filter((i): i is Install => i !== undefined && i.names.length > 0)
}
