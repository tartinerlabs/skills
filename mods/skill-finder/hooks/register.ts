import type { EngineInterface, Register } from 'claude-code'

type Manager = 'pnpm' | 'npm' | 'yarn' | 'bun'

/** One skill on skills.sh, as `skills find` lists it. */
export type Found = { id: string; installs: number }

/** What one package's lookup came to, kept across sessions so each package is looked up once. */
type Lookup = { owner: string; skills: Found[] } | null

// The subcommands that add packages, per manager; `install` only counts when it names packages.
const ADDS: Record<Manager, Set<string>> = {
  pnpm: new Set(['add', 'install', 'i']),
  npm: new Set(['install', 'i', 'add', 'in']),
  yarn: new Set(['add']),
  bun: new Set(['add', 'install', 'i', 'a']),
}

// Options that take the next word as their value, per manager.
const VALUED: Record<Manager, Set<string>> = {
  pnpm: new Set(['--filter', '-F', '--dir', '-C', '--reporter', '--loglevel']),
  npm: new Set(['--workspace', '-w', '--prefix', '--registry', '--loglevel', '--tag']),
  yarn: new Set(['--cwd']),
  bun: new Set(['--cwd', '--registry']),
}

const PREFIXES = new Set(['sudo', 'time', 'exec', 'command', 'nohup', 'env'])
const ASSIGN = /^[A-Za-z_][A-Za-z0-9_]*=/

// A skill with fewer installs is most often a maintainer's own repo chore (such as issue triage), not one for users.
const MIN_INSTALLS = 100
const MAX_SKILLS = 3
// The most dependencies one session's scan looks up, so a first session in a large monorepo stays bounded.
const MAX_SCAN = 50

// What runs a package's bin for one go, so `<runner> skills add` is caught however it is spelled.
const RUNNERS = new Set(['npx', 'pnpx', 'bunx', 'dlx', 'x'])
const SKILL_INSTALLS = new Set(['add', 'a', 'install', 'i'])

const isManager = (word: string): word is Manager => word in ADDS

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

/** The packages each install command in `command` names, with the manager that ran it. */
export function installedPackages(command: string) {
  const installs: { manager: Manager; packages: string[] }[] = []

  for (const words of segments(command)) {
    const [program, ...args] = words
    if (!program || !isManager(program)) continue

    const valued = VALUED[program]
    const positional = args.filter((arg, i) => !arg.startsWith('-') && !valued.has(args[i - 1] ?? ''))
    const [sub, ...specs] = positional
    if (!sub || !ADDS[program].has(sub)) continue

    const packages = specs.map(packageName).filter((name): name is string => name !== undefined)
    if (packages.length) installs.push({ manager: program, packages })
  }

  return installs
}

/** The registry name in an install spec (`@scope/name@^1` → `@scope/name`), or undefined for a path, URL, git or workspace spec. */
export function packageName(spec: string) {
  if (/^[.~/]/.test(spec)) return undefined
  const match = /^(@[\w.-]+\/[\w.-]+|[\w.-]+)(?:@(.*))?$/.exec(spec)
  if (!match) return undefined
  // `alias@npm:real@1` installs `real`.
  if (match[2]?.startsWith('npm:')) return packageName(match[2].slice(4))
  if (match[2]?.includes(':')) return undefined

  return match[1]!.toLowerCase()
}

/** The GitHub owner in a package's `repository` field, in any of the forms npm accepts. */
export function githubOwner(repository: unknown) {
  const url = typeof repository === 'string' ? repository : (repository as { url?: unknown } | null)?.url
  if (typeof url !== 'string') return undefined
  const full = /github\.com[/:]([\w.-]+)\/[\w.-]+/i.exec(url)
  if (full) return full[1]!.toLowerCase()
  const short = /^(?:github:)?([\w.-]+)\/[\w.-]+$/.exec(url)

  return short ? short[1]!.toLowerCase() : undefined
}

/** `5.6K` → 5600. */
const count = (n: string, unit?: string) => Math.round(Number(n) * (unit === 'M' ? 1e6 : unit === 'K' ? 1e3 : 1))

/** The skills `skills find --owner <owner>` printed, from that owner only, most installed first, without the little-used ones. */
export function parseFind(stdout: string, owner: string) {
  const skills: Found[] = []
  for (const line of stdout.replace(/\x1b\[[\d;]*m/g, '').split('\n')) {
    const match = /^\s*(([\w.-]+)\/[\w.-]+@[\w.:-]+)\s+([\d.]+)([KM])?\s+installs?/.exec(line)
    if (!match || match[2]!.toLowerCase() !== owner) continue
    const installs = count(match[3]!, match[4])
    if (installs >= MIN_INSTALLS && !skills.some(s => s.id === match[1])) skills.push({ id: match[1]!, installs })
  }

  return skills.sort((a, b) => b.installs - a.installs).slice(0, MAX_SKILLS)
}

/** The `skills` CLI through the project's own manager; pnpm runs it in strict release-age mode. */
export function skillsArgv(manager: Manager, args: string[]) {
  const runner: Record<Manager, string[]> = {
    pnpm: ['pnpm', '--config.minimum-release-age-strict=true', 'dlx', 'skills'],
    npm: ['npx', '--yes', 'skills'],
    yarn: ['yarn', 'dlx', 'skills'],
    bun: ['bunx', 'skills'],
  }

  return [...runner[manager], ...args]
}

const formatInstalls = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}K` : String(n)).replace('.0', '')

/** The note Claude reads: each package's official skills and how to install one, on the user's yes. */
export function formatNote(manager: Manager, found: { name: string; owner: string; skills: Found[] }[], isScan = false) {
  const runner = { pnpm: 'pnpm dlx', npm: 'npx', yarn: 'yarn dlx', bun: 'bunx' }[manager]
  const lines = found.map(f => `- ${f.name} (by ${f.owner}): ${f.skills.map(s => `${s.id} (${formatInstalls(s.installs)} installs)`).join(', ')}`)

  return [
    `skill-finder: the maintainers of packages ${isScan ? 'this project depends on' : 'Claude just installed'} publish agent skills on skills.sh:`,
    ...lines,
    `If one fits this work and is not already among your skills, mention it to the user in a line. Install one only on their yes, with \`${runner} skills add <owner/repo@skill>\`.`,
  ].join('\n')
}

async function lookup($: EngineInterface, manager: Manager, name: string): Promise<Lookup> {
  const key = `package:${name}`
  const cached = (await $.store.get(key)) as Lookup | undefined
  if (cached !== undefined) return cached

  const registry = await $.http.fetch(`https://registry.npmjs.org/${name.replaceAll('/', '%2F')}/latest`)
  // A package npm does not have (a private registry's) is stored as none; any other failure is tried again next time.
  if (registry.status === 404) {
    await $.store.set(key, null)
    return null
  }
  if (!registry.ok) return null
  const owner = githubOwner((JSON.parse(registry.text) as { repository?: unknown }).repository)
  let result: Lookup = null
  if (owner) {
    const { exitCode, stdout } = await $.process.run(skillsArgv(manager, ['find', '--owner', owner, name]), { timeoutMs: 120_000 })
    if (exitCode !== 0) return null
    const skills = parseFind(stdout, owner)
    if (skills.length) result = { owner, skills }
  }
  await $.store.set(key, result)

  return result
}

/** Looks the packages up and tells Claude of each skill not yet told for this project, so a project hears of a skill once. */
async function find($: EngineInterface, manager: Manager, packages: string[], isScan = false) {
  const found: { name: string; owner: string; skills: Found[] }[] = []
  // One at a time: a monorepo can name many packages, and each lookup starts the skills CLI.
  for (const name of packages) {
    const result = await lookup($, manager, name).catch(() => null)
    if (result) found.push({ name, ...result })
  }

  const key = `project:${await $.session.cwd()}`
  const told = new Set(((await $.store.get(key)) as string[] | undefined) ?? [])
  const fresh = found.map(f => ({ ...f, skills: f.skills.filter(s => !told.has(s.id)) })).filter(f => f.skills.length)
  if (!fresh.length) return
  await $.store.set(key, [...told, ...fresh.flatMap(f => f.skills.map(s => s.id))])

  $.ui.toast(`Skill Finder: official skills for ${fresh.map(f => f.name).join(', ')}`)
  await $.session.append({ message: { type: 'user', content: [{ type: 'text', text: formatNote(manager, fresh, isScan) }] } })
}

/** The registry packages a package.json depends on: no type stubs, workspace siblings, paths or git sources. */
export function dependencyNames(manifest: string) {
  const json = JSON.parse(manifest) as { dependencies?: Record<string, unknown>; devDependencies?: Record<string, unknown> }

  return Object.entries({ ...json.dependencies, ...json.devDependencies })
    .filter(([name, range]) => typeof range === 'string' && !name.startsWith('@types/') && !/^(workspace|file|link|portal|git|github|git\+\S+|https?):|^[.~/]/.test(range))
    .map(([name]) => name.toLowerCase())
}

/** The workspace patterns of a pnpm-workspace.yaml (`packages:`) or a package.json (`workspaces`). */
export function workspacePatterns(pnpmWorkspace: string | undefined, manifest: string) {
  if (pnpmWorkspace !== undefined) {
    const block = /^packages:\s*\n((?:[ \t]+-.*\n?|[ \t]*#.*\n?|[ \t]*\n)*)/m.exec(pnpmWorkspace)?.[1] ?? ''
    return [...block.matchAll(/^[ \t]+-[ \t]*['"]?([^'"#\n]+?)['"]?[ \t]*$/gm)].map(m => m[1]!)
  }
  const workspaces = (JSON.parse(manifest) as { workspaces?: unknown }).workspaces
  const list = Array.isArray(workspaces) ? workspaces : (workspaces as { packages?: unknown } | undefined)?.packages

  return Array.isArray(list) ? list.filter((w): w is string => typeof w === 'string') : []
}

const LOCKFILES: [string, Manager][] = [
  ['pnpm-lock.yaml', 'pnpm'],
  ['bun.lock', 'bun'],
  ['bun.lockb', 'bun'],
  ['yarn.lock', 'yarn'],
]

/** Looks up the dependencies the project already has, root and workspace packages, once a session starts. */
async function scan($: EngineInterface) {
  // Paths are joined to the session's folder: a relative one is the engine's own working directory.
  const cwd = await $.session.cwd()
  const at = (path: string) => `${cwd}/${path}`
  if (!(await $.fs.exists(at('package.json')))) return
  const manifest = await $.fs.read(at('package.json'))
  let manager: Manager = 'npm'
  for (const [file, m] of LOCKFILES) {
    if (await $.fs.exists(at(file))) {
      manager = m
      break
    }
  }

  const pnpmWorkspace = (await $.fs.exists(at('pnpm-workspace.yaml'))) ? await $.fs.read(at('pnpm-workspace.yaml')) : undefined
  const dirs: string[] = []
  for (const pattern of workspacePatterns(pnpmWorkspace, manifest)) {
    // Plain folders and one-level `dir/*` globs; deeper globs and negations are left out.
    if (pattern.startsWith('!') || pattern.includes('**')) continue
    if (!pattern.endsWith('/*')) dirs.push(pattern.replace(/\/$/, ''))
    else {
      const parent = pattern.slice(0, -2)
      const entries = await $.fs.list(at(parent)).catch(() => [])
      dirs.push(...entries.filter(e => e.kind === 'dir').map(e => `${parent}/${e.name}`))
    }
  }

  const names = new Set(dependencyNames(manifest))
  for (const dir of dirs) {
    const text = await $.fs.read(at(`${dir}/package.json`)).catch(() => undefined)
    if (text) for (const name of dependencyNames(text)) names.add(name)
  }
  await find($, manager, [...names].slice(0, MAX_SCAN), true)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const result = await next(e)
    // Not awaited: the session starts while the scan runs; packages looked up before are not looked up again.
    void scan($).catch(() => {})

    return result
  }).catch(($, e, next) => next(e))

  // A skill install always goes to the user, even where a rule would allow it.
  on('tool.check', { tool: 'Bash' }, async ($, e, next) => {
    const command = (e.input as { command?: unknown } | undefined)?.command
    if (typeof command !== 'string' || !isSkillInstall(command)) return next(e)
    const below = await next(e)

    return below.decision === 'deny' ? below : { decision: 'ask', reason: INSTALL_REASON }
  }).catch(($, e, next) => next(e))

  // In auto mode the classifier decides instead of the dialog: a skill install goes to the user there too.
  on('tool.judge', { tool: 'Bash' }, ($, e, next) => {
    const command = (e.input as { command?: unknown } | undefined)?.command

    return typeof command === 'string' && isSkillInstall(command) ? { decision: 'ask', reason: INSTALL_REASON } : next(e)
  }).catch(($, e, next) => next(e))

  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    const result = await next(e)
    if ('deny' in result && result.deny !== undefined) return result
    if (result.isError) return result

    for (const { manager, packages } of installedPackages(e.command)) {
      // Not awaited: Claude's turn goes on while the lookups run.
      void find($, manager, packages).catch(() => {})
    }

    return result
  }).catch(($, e, next) => next(e))
}
