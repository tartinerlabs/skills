import type { EngineInterface, Register } from 'claude-code'

/** A JavaScript package manager: the one the skills CLI runs through. */
export type JsManager = 'pnpm' | 'npm' | 'yarn' | 'bun'

/** A package registry the mod knows how to trace back to its maintainers on GitHub. */
export type EcosystemId = 'npm' | 'pypi' | 'go' | 'crates' | 'swift'

/** One package: its ecosystem and its name there (a module path for Go, `github.com/<owner>/<repo>` for Swift). */
export type Pkg = { ecosystem: EcosystemId; name: string }

/** One skill on skills.sh, as `skills find` lists it. */
export type Found = { id: string; installs: number }

/** What one package's lookup came to, kept across sessions so each package is looked up once. */
type Lookup = { owner: string; skills: Found[] } | null

type Finding = { name: string; owner: string; skills: Found[] }

// A skill with fewer installs is most often a maintainer's own repo chore (such as issue triage), not one for users.
const MIN_INSTALLS = 100
const MAX_SKILLS = 3
// The most dependencies one scan looks up, so a first session in a large monorepo stays bounded.
const MAX_SCAN = 50

const PREFIXES = new Set(['sudo', 'time', 'exec', 'command', 'nohup', 'env'])
const ASSIGN = /^[A-Za-z_][A-Za-z0-9_]*=/

// What runs a package's bin for one go, so `<runner> skills add` is caught however it is spelled.
const RUNNERS = new Set(['npx', 'pnpx', 'bunx', 'dlx', 'x'])
const SKILL_INSTALLS = new Set(['add', 'a', 'install', 'i'])

// crates.io refuses requests without a User-Agent; this one names the mod, never the user.
const CRATES_AGENT = 'skill-finder (https://github.com/tartinerlabs/skills)'

// GitHub paths that are not a repository's owner.
const NOT_OWNERS = new Set(['sponsors', 'orgs', 'apps', 'marketplace', 'features', 'topics'])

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

// ---- Skill installs ----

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

// ---- Package names ----

/** The registry name in an npm install spec (`@scope/name@^1` → `@scope/name`), or undefined for a path, URL, git or workspace spec. */
export function npmName(spec: string): string | undefined {
  if (/^[.~/]/.test(spec)) return undefined
  const match = /^(@[\w.-]+\/[\w.-]+|[\w.-]+)(?:@(.*))?$/.exec(spec)
  if (!match) return undefined
  // `alias@npm:real@1` installs `real`.
  if (match[2]?.startsWith('npm:')) return npmName(match[2].slice(4))
  if (match[2]?.includes(':')) return undefined

  return match[1]!.toLowerCase()
}

/** The normalised PyPI name in a requirement (`Pydantic_Core[email]>=2` → `pydantic-core`), or undefined for a path or URL. */
export function pypiName(spec: string) {
  if (/^[.~/]|:\/\/| @ /.test(spec)) return undefined
  const match = /^([A-Za-z0-9](?:[A-Za-z0-9._-]*[A-Za-z0-9])?)\s*(?:\[[^\]]*\])?\s*(?:[<>=!~;@]|$)/.exec(spec.trim())

  return match ? match[1]!.toLowerCase().replace(/[-_.]+/g, '-') : undefined
}

/** The GitHub owner and repository in a URL, or undefined when it is not a repository on GitHub. */
export function githubRepo(url: string) {
  const match = /github\.com[/:]([\w.-]+)\/([\w.-]+?)(?:\.git)?(?:[/#?]|$)/i.exec(url)
  if (!match || NOT_OWNERS.has(match[1]!.toLowerCase())) return undefined

  return { owner: match[1]!.toLowerCase(), repo: match[2]!.toLowerCase() }
}

/** The GitHub owner in a package.json `repository` field, in any of the forms npm accepts. */
export function githubOwner(repository: unknown) {
  const url = typeof repository === 'string' ? repository : (repository as { url?: unknown } | null)?.url
  if (typeof url !== 'string') return undefined
  const full = githubRepo(url)
  if (full) return full.owner
  const short = /^(?:github:)?([\w.-]+)\/[\w.-]+$/.exec(url)

  return short ? short[1]!.toLowerCase() : undefined
}

// ---- Install commands ----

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

// ---- Manifests ----

/** The registry packages a package.json depends on: no type stubs, workspace siblings, paths or git sources. */
export function npmDependencies(manifest: string) {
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

/** Each `[table]` of a TOML file with the lines under it, enough to read dependency tables without a TOML parser. */
function tomlTables(text: string) {
  const tables: { name: string; lines: string[] }[] = [{ name: '', lines: [] }]
  for (const line of text.split('\n')) {
    const header = /^\s*\[([^\]]+)\]\s*(?:#.*)?$/.exec(line)
    if (header) tables.push({ name: header[1]!.trim(), lines: [] })
    else tables.at(-1)!.lines.push(line)
  }

  return tables
}

/** The quoted strings of the TOML arrays under `table` (all of its arrays, or only `key`'s). */
function tomlArrayStrings(lines: string[], key?: string) {
  const text = lines.join('\n')
  // An array runs to its own closing bracket: brackets inside quoted strings (`"fastapi[standard]"`) are skipped.
  const body = `\\[((?:"[^"]*"|'[^']*'|[^\\]"'])*)\\]`
  const arrays = [...text.matchAll(new RegExp(`^\\s*${key ?? '[\\w-]+'}\\s*=\\s*${body}`, 'gm'))]

  return arrays.flatMap(a => [...a[1]!.matchAll(/["']([^"']+)["']/g)].map(m => m[1]!))
}

/** The PyPI packages a pyproject.toml (PEP 621, dependency groups, Poetry) and a requirements.txt depend on. */
export function pythonDependencies(pyproject: string | undefined, requirements: string | undefined) {
  const specs: string[] = []
  for (const { name, lines } of pyproject ? tomlTables(pyproject) : []) {
    if (name === 'project') specs.push(...tomlArrayStrings(lines, 'dependencies'))
    else if (name === 'project.optional-dependencies' || name === 'dependency-groups') specs.push(...tomlArrayStrings(lines))
    else if (/^tool\.poetry\.(group\.[\w-]+\.)?(dev-)?dependencies$/.test(name)) {
      for (const line of lines) {
        const key = /^\s*([A-Za-z0-9][\w.-]*)\s*=/.exec(line)?.[1]
        if (key && key !== 'python' && !/\b(path|git|url)\s*=/.test(line)) specs.push(key)
      }
    }
  }
  for (const line of requirements?.split('\n') ?? []) {
    const spec = line.replace(/\s#.*$/, '').trim()
    if (spec && !spec.startsWith('-') && !spec.startsWith('#')) specs.push(spec)
  }

  return specs.map(pypiName).filter(n => n !== undefined)
}

/** The modules a go.mod requires directly. */
export function goDependencies(gomod: string) {
  const modules: string[] = []
  let isBlock = false
  for (const raw of gomod.split('\n')) {
    const line = raw.trim()
    if (/^require\s*\($/.test(line)) isBlock = true
    else if (isBlock && line === ')') isBlock = false
    else {
      const match = (isBlock ? /^(\S+)\s+v\S+(.*)$/ : /^require\s+(\S+)\s+v\S+(.*)$/).exec(line)
      if (match && !/\/\/\s*indirect/.test(match[2]!)) modules.push(match[1]!.toLowerCase())
    }
  }

  return modules
}

/** The crates.io crates a Cargo.toml depends on, workspace and target tables included, path and git crates left out. */
export function cargoDependencies(cargo: string) {
  const crates: string[] = []
  for (const { name, lines } of tomlTables(cargo)) {
    const single = /^(?:workspace\.)?(?:target\..+\.)?(?:dev-|build-)?dependencies\.([\w-]+)$/.exec(name)
    if (single) {
      if (!lines.some(l => /^\s*(path|git)\s*=/.test(l))) crates.push(single[1]!)
      continue
    }
    if (!/^(?:workspace\.)?(?:target\..+\.)?(?:dev-|build-)?dependencies$/.test(name)) continue
    for (const line of lines) {
      const key = /^\s*([\w-]+)(?:\.workspace)?\s*=/.exec(line)?.[1]
      if (key && !/\b(path|git)\s*=/.test(line)) crates.push(key)
    }
  }

  return crates.map(c => c.toLowerCase())
}

/** The GitHub packages a Package.swift depends on, as `github.com/<owner>/<repo>`. */
export function swiftDependencies(manifest: string) {
  return [...manifest.matchAll(/\.package\s*\(\s*(?:name:\s*"[^"]*",\s*)?url:\s*"([^"]+)"/g)]
    .map(m => githubRepo(m[1]!))
    .filter(r => r !== undefined)
    .map(r => `github.com/${r.owner}/${r.repo}`)
}

/** The `members` and `exclude` patterns of a TOML workspace table: `[workspace]` in Cargo.toml, `[tool.uv.workspace]` in pyproject.toml. */
export function tomlWorkspace(text: string, table: 'workspace' | 'tool.uv.workspace') {
  const lines = tomlTables(text).find(t => t.name === table)?.lines ?? []

  return { members: tomlArrayStrings(lines, 'members'), exclude: tomlArrayStrings(lines, 'exclude') }
}

/** The normalised `[project] name` of a pyproject.toml, so a workspace's own packages are not looked up. */
export function pythonProjectName(pyproject: string) {
  const lines = tomlTables(pyproject).find(t => t.name === 'project')?.lines ?? []
  const name = lines.map(l => /^\s*name\s*=\s*["']([^"']+)["']/.exec(l)?.[1]).find(n => n !== undefined)

  return name === undefined ? undefined : pypiName(name)
}

// ---- Ecosystems ----

type Ecosystem = {
  /** The files whose change means the dependencies may have changed, lockfile first: every dependency change rewrites it. */
  stampFiles: string[]
  /** What to search skills.sh for: the package's name there. */
  query: (name: string) => string
}

export const ECOSYSTEMS: Record<EcosystemId, Ecosystem> = {
  npm: { stampFiles: ['pnpm-lock.yaml', 'package-lock.json', 'bun.lock', 'bun.lockb', 'yarn.lock', 'package.json'], query: name => name },
  pypi: { stampFiles: ['uv.lock', 'poetry.lock', 'pdm.lock', 'Pipfile.lock', 'requirements.txt', 'pyproject.toml'], query: name => name },
  go: { stampFiles: ['go.sum', 'go.mod'], query: name => githubRepo(`https://${name}`)?.repo ?? name.split('/').at(-1)! },
  crates: { stampFiles: ['Cargo.lock', 'Cargo.toml'], query: name => name },
  swift: { stampFiles: ['Package.resolved', 'Package.swift'], query: name => githubRepo(`https://${name}`)?.repo ?? name },
}

const readIf = ($: EngineInterface, path: string) => $.fs.read(path).catch(() => undefined)

/** A registry's answer as JSON; null for a package it does not have (a private one), throwing on any other failure. */
async function registryJson($: EngineInterface, url: string, headers?: Record<string, string>) {
  const response = await $.http.fetch(url, headers ? { headers } : undefined)
  if (response.status === 404) return null
  if (!response.ok) throw new Error(`${url} answered ${response.status}`)

  return JSON.parse(response.text) as Record<string, unknown>
}

/** The workspace folders a JavaScript project lists: plain folders and one-level `dir/*` globs. */
/**
 * The folders workspace patterns name: plain folders and one-level `dir/*` globs; deeper globs are left out.
 * A `!pattern` (pnpm, npm) or an `exclude` entry (Cargo, uv) drops the folders it names.
 */
async function expandWorkspaces($: EngineInterface, cwd: string, patterns: string[], exclude: string[] = []) {
  const expand = async (pattern: string) => {
    const clean = pattern.replace(/^\.\//, '').replace(/\/$/, '')
    if (clean.includes('**')) return []
    if (!clean.endsWith('/*')) return [clean]
    const parent = clean.slice(0, -2)
    const entries = await $.fs.list(`${cwd}/${parent}`).catch(() => [])
    return entries.filter(e => e.kind === 'dir').map(e => `${parent}/${e.name}`)
  }
  const dirs: string[] = []
  const dropped = new Set<string>()
  for (const pattern of patterns) {
    if (pattern.startsWith('!')) for (const dir of await expand(pattern.slice(1))) dropped.add(dir)
    else dirs.push(...(await expand(pattern)))
  }
  for (const pattern of exclude) for (const dir of await expand(pattern)) dropped.add(dir)

  return [...new Set(dirs)].filter(dir => !dropped.has(dir))
}

/** The project's direct dependencies in one ecosystem, or [] when it has none of that ecosystem's manifests. */
async function dependenciesOf($: EngineInterface, id: EcosystemId, cwd: string): Promise<string[]> {
  switch (id) {
    case 'npm': {
      const manifest = await readIf($, `${cwd}/package.json`)
      if (!manifest) return []
      const names = npmDependencies(manifest)
      const patterns = workspacePatterns(await readIf($, `${cwd}/pnpm-workspace.yaml`), manifest)
      for (const dir of await expandWorkspaces($, cwd, patterns)) {
        const text = await readIf($, `${cwd}/${dir}/package.json`)
        if (text) names.push(...npmDependencies(text))
      }
      return names
    }
    case 'pypi': {
      const pyproject = await readIf($, `${cwd}/pyproject.toml`)
      const names = pythonDependencies(pyproject, await readIf($, `${cwd}/requirements.txt`))
      if (!pyproject) return names
      // A uv workspace: each member's own dependencies, without the members themselves.
      const { members, exclude } = tomlWorkspace(pyproject, 'tool.uv.workspace')
      const own = new Set([pythonProjectName(pyproject)])
      for (const dir of await expandWorkspaces($, cwd, members, exclude)) {
        const text = await readIf($, `${cwd}/${dir}/pyproject.toml`)
        if (!text) continue
        own.add(pythonProjectName(text))
        names.push(...pythonDependencies(text, undefined))
      }
      return names.filter(n => !own.has(n))
    }
    case 'go': {
      const gomod = await readIf($, `${cwd}/go.mod`)
      return gomod ? goDependencies(gomod) : []
    }
    case 'crates': {
      const cargo = await readIf($, `${cwd}/Cargo.toml`)
      if (!cargo) return []
      // A Cargo workspace: each member crate's dependencies too; members depend on each other by path, which is left out.
      const names = cargoDependencies(cargo)
      const { members, exclude } = tomlWorkspace(cargo, 'workspace')
      for (const dir of await expandWorkspaces($, cwd, members, exclude)) {
        const text = await readIf($, `${cwd}/${dir}/Cargo.toml`)
        if (text) names.push(...cargoDependencies(text))
      }
      return names
    }
    case 'swift': {
      const manifest = await readIf($, `${cwd}/Package.swift`)
      return manifest ? swiftDependencies(manifest) : []
    }
  }
}

// The PyPI project links that point at the source, most telling first; Funding and Docs links are left out.
const PYPI_SOURCE_KEYS = /^(source|source code|repository|code|github|homepage|home)$/i

/** The package's GitHub owner; null when it has none (cached as such), throwing on a failure worth retrying. */
async function ownerOf($: EngineInterface, id: EcosystemId, name: string): Promise<string | null> {
  switch (id) {
    case 'npm': {
      const json = await registryJson($, `https://registry.npmjs.org/${name.replaceAll('/', '%2F')}/latest`)
      return (json && githubOwner(json.repository)) ?? null
    }
    case 'pypi': {
      const json = await registryJson($, `https://pypi.org/pypi/${encodeURIComponent(name)}/json`)
      const info = (json?.info ?? {}) as { project_urls?: Record<string, string> | null; home_page?: string | null }
      const links = Object.entries(info.project_urls ?? {})
      const urls = [...links.filter(([k]) => PYPI_SOURCE_KEYS.test(k)), ...links].map(([, url]) => url)
      if (info.home_page) urls.push(info.home_page)
      return urls.map(githubRepo).find(r => r !== undefined)?.owner ?? null
    }
    case 'go':
      // A module on GitHub names its owner in its path; a vanity path (golang.org/x/…) has none to read.
      return name.startsWith('github.com/') ? (githubRepo(`https://${name}`)?.owner ?? null) : null
    case 'crates': {
      const json = await registryJson($, `https://crates.io/api/v1/crates/${encodeURIComponent(name)}`, { 'User-Agent': CRATES_AGENT })
      const repository = (json?.crate as { repository?: unknown } | undefined)?.repository
      return (typeof repository === 'string' && githubRepo(repository)?.owner) || null
    }
    case 'swift':
      return githubRepo(`https://${name}`)?.owner ?? null
  }
}

// ---- The skills CLI ----

/** The `skills` CLI through a JavaScript manager; pnpm runs it in strict release-age mode. */
export function skillsArgv(manager: JsManager, args: string[]) {
  const runner: Record<JsManager, string[]> = {
    pnpm: ['pnpm', '--config.minimum-release-age-strict=true', 'dlx', 'skills'],
    npm: ['npx', '--yes', 'skills'],
    yarn: ['yarn', 'dlx', 'skills'],
    bun: ['bunx', 'skills'],
  }

  return [...runner[manager], ...args]
}

const JS_LOCKFILES: [string, JsManager][] = [
  ['pnpm-lock.yaml', 'pnpm'],
  ['package-lock.json', 'npm'],
  ['bun.lock', 'bun'],
  ['bun.lockb', 'bun'],
  ['yarn.lock', 'yarn'],
]

// The manager found on this machine, for projects that are not JavaScript; probed once per session.
let machineManager: Promise<JsManager | null> | undefined

/** The manager to run the skills CLI with: the project's own, else the first one installed, else null (no Node). */
async function managerFor($: EngineInterface, cwd: string) {
  for (const [file, manager] of JS_LOCKFILES) if (await $.fs.exists(`${cwd}/${file}`)) return manager
  machineManager ??= (async () => {
    for (const manager of ['pnpm', 'bun', 'npm'] as const) {
      const ok = await $.process
        .run([manager, '--version'])
        .then(r => r.exitCode === 0)
        .catch(() => false)
      if (ok) return manager
    }
    return null
  })()

  return machineManager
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

const formatInstalls = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}K` : String(n)).replace('.0', '')

/** The note Claude reads: each package's official skills and how to install one, on the user's yes. */
export function formatNote(manager: JsManager, found: Finding[], isScan = false) {
  const runner = { pnpm: 'pnpm dlx', npm: 'npx', yarn: 'yarn dlx', bun: 'bunx' }[manager]
  const lines = found.map(f => `- ${f.name} (by ${f.owner}): ${f.skills.map(s => `${s.id} (${formatInstalls(s.installs)} installs)`).join(', ')}`)

  return [
    `skill-finder: the maintainers of packages ${isScan ? 'this project depends on' : 'Claude just installed'} publish agent skills on skills.sh:`,
    ...lines,
    `If one fits this work and is not already among your skills, mention it to the user in a line. Install one only on their yes, with \`${runner} skills add <owner/repo@skill>\`.`,
  ].join('\n')
}

// ---- Lookups ----

async function lookup($: EngineInterface, manager: JsManager, pkg: Pkg): Promise<Lookup> {
  const key = `package:${pkg.ecosystem}:${pkg.name}`
  const cached = (await $.store.get(key)) as Lookup | undefined
  if (cached !== undefined) return cached

  const owner = await ownerOf($, pkg.ecosystem, pkg.name)
  let result: Lookup = null
  if (owner) {
    const { exitCode, stdout } = await $.process.run(skillsArgv(manager, ['find', '--owner', owner, ECOSYSTEMS[pkg.ecosystem].query(pkg.name)]), { timeoutMs: 120_000 })
    if (exitCode !== 0) throw new Error(`skills find exited ${exitCode}`)
    const skills = parseFind(stdout, owner)
    if (skills.length) result = { owner, skills }
  }
  await $.store.set(key, result)

  return result
}

/** Looks the packages up, tells Claude of what is new to this project, and says whether every lookup finished. */
async function find($: EngineInterface, manager: JsManager, packages: Pkg[], isScan = false) {
  const found: Finding[] = []
  let isComplete = true
  // One at a time: a monorepo can name many packages, and each lookup starts the skills CLI.
  for (const pkg of packages) {
    const result = await lookup($, manager, pkg).catch(() => {
      isComplete = false
      return null
    })
    if (result) found.push({ name: pkg.name, ...result })
  }
  await tell($, manager, found, isScan)

  return isComplete
}

/** Tells Claude of each skill not yet told for this project, so a project hears of a skill once. */
async function tell($: EngineInterface, manager: JsManager, found: Finding[], isScan: boolean) {
  const key = `project:${await $.session.cwd()}`
  const told = new Set(((await $.store.get(key)) as string[] | undefined) ?? [])
  const fresh = found.map(f => ({ ...f, skills: f.skills.filter(s => !told.has(s.id)) })).filter(f => f.skills.length)
  if (!fresh.length) return
  await $.store.set(key, [...told, ...fresh.flatMap(f => f.skills.map(s => s.id))])

  $.ui.toast(`Skill Finder: official skills for ${fresh.map(f => f.name).join(', ')}`)
  await $.session.append({ message: { type: 'user', content: [{ type: 'text', text: formatNote(manager, fresh, isScan) }] } })
}

// ---- The session scan ----

/** What the last full scan saw of one ecosystem's stamp file. */
type Stamp = { file: string; mtimeMs: number; size: number }

const statOf = ($: EngineInterface, path: string) => $.fs.stat(path).catch(() => undefined)
const isSame = (stat: { mtimeMs: number; size: number } | undefined, stamp: Stamp) => stat !== undefined && stat.mtimeMs === stamp.mtimeMs && stat.size === stamp.size

/**
 * Looks up the dependencies the project already has, in every ecosystem it uses, once a session starts.
 * While each ecosystem's lockfile is unchanged since the last full scan, a session start costs one stat per ecosystem.
 */
async function scan($: EngineInterface) {
  // Paths are joined to the session's folder: a relative one is the engine's own working directory.
  const cwd = await $.session.cwd()
  const at = (path: string) => `${cwd}/${path}`
  const key = `scan:${cwd}`
  const last = (await $.store.get(key)) as Stamp[] | undefined
  if (last?.length) {
    const stats = await Promise.all(last.map(s => statOf($, at(s.file))))
    if (last.every((s, i) => isSame(stats[i], s))) return
  }

  const stamps: Stamp[] = []
  const packages: Pkg[] = []
  for (const [id, ecosystem] of Object.entries(ECOSYSTEMS) as [EcosystemId, Ecosystem][]) {
    let stamp: Stamp | undefined
    for (const file of ecosystem.stampFiles) {
      const stat = await statOf($, at(file))
      if (stat?.kind === 'file') {
        stamp = { file, mtimeMs: stat.mtimeMs, size: stat.size }
        break
      }
    }
    if (!stamp) continue
    stamps.push(stamp)
    const names = await dependenciesOf($, id, cwd).catch(() => [])
    for (const name of new Set(names)) packages.push({ ecosystem: id, name })
  }
  if (!stamps.length) return

  const manager = await managerFor($, cwd)
  if (!manager) return
  // A scan with a failed lookup is not stamped, so the next session tries again.
  if (await find($, manager, packages.slice(0, MAX_SCAN), true)) await $.store.set(key, stamps)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const result = await next(e)
    // Not awaited: the session starts while the scan runs.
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

    const installs = installedPackages(e.command)
    if (installs.length) {
      // Not awaited: Claude's turn goes on while the lookups run.
      void (async () => {
        const cwd = await $.session.cwd()
        for (const install of installs) {
          const manager = install.manager ?? (await managerFor($, cwd))
          if (manager) await find($, manager, install.names.map(name => ({ ecosystem: install.ecosystem, name })))
        }
      })().catch(() => {})
    }

    return result
  }).catch(($, e, next) => next(e))
}
