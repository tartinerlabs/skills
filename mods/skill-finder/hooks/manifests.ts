import { githubRepo, pypiName } from './names'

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
