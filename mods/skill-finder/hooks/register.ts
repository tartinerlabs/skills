import type { EngineInterface, Register } from 'claude-code'
import { INSTALL_REASON, installedPackages, isSkillInstall } from './commands'
import { type Ecosystem, type EcosystemId, ECOSYSTEMS, type JsManager, type Pkg } from './ecosystems'
import { cargoDependencies, goDependencies, npmDependencies, pythonDependencies, pythonProjectName, swiftDependencies, tomlWorkspace, workspacePatterns } from './manifests'
import { githubOwner, githubRepo } from './names'
import { type Finding, type Found, formatInstalls, formatNote, parseFind, skillsArgv } from './skills-cli'

/** What one package's lookup came to, kept across sessions so each package is looked up once. */
type Lookup = { owner: string; skills: Found[] } | null

// The most dependencies one scan looks up, so a first session in a large monorepo stays bounded.
const MAX_SCAN = 50

// crates.io refuses requests without a User-Agent; this one names the mod, never the user.
const CRATES_AGENT = 'skill-finder (https://github.com/tartinerlabs/skills)'

// ---- Ecosystems ----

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

const NOT_NOW = 'Not now'

/**
 * Asks the user which of one package's skills to install, and installs those they pick.
 * Their pick is the ask, so the install needs no second prompt; a dismissed dialog is a "not now".
 */
async function offer($: EngineInterface, manager: JsManager, finding: Finding) {
  const labels = new Map(finding.skills.map(s => [`${s.id.split('@').pop()} (${formatInstalls(s.installs)} installs)`, s.id]))
  const answer = await $.ui
    .ask(`Install ${finding.owner}'s official skills for ${finding.name}?`, { options: [...labels.keys(), NOT_NOW], header: 'Skills', multiSelect: true })
    .catch(() => NOT_NOW)
  const picked = answer.split(', ')
  if (picked.includes(NOT_NOW)) return
  for (const id of picked.flatMap(label => labels.get(label) ?? [])) {
    const { exitCode } = await $.process.run(skillsArgv(manager, ['add', id, '-a', 'claude-code', '-y']), { timeoutMs: 120_000 }).catch(() => ({ exitCode: -1 }))
    $.ui.toast(exitCode === 0 ? `Skill Finder: installed ${id}` : `Skill Finder: ${id} didn't install`)
  }
}

/**
 * Offers each skill not yet offered in this project, so a project hears of a skill once.
 * Where nobody can answer a dialog (a -p run), Claude gets a note instead, to raise with the user.
 */
async function tell($: EngineInterface, manager: JsManager, found: Finding[], isScan: boolean) {
  const key = `project:${await $.session.cwd()}`
  const told = new Set(((await $.store.get(key)) as string[] | undefined) ?? [])
  const fresh = found.map(f => ({ ...f, skills: f.skills.filter(s => !told.has(s.id)) })).filter(f => f.skills.length)
  if (!fresh.length) return
  await $.store.set(key, [...told, ...fresh.flatMap(f => f.skills.map(s => s.id))])

  const surfaces = await $.session.surfaces().catch(() => [])
  if (surfaces.length) {
    for (const finding of fresh) await offer($, manager, finding)
    return
  }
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
