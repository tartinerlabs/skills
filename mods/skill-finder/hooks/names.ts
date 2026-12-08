// GitHub paths that are not a repository's owner.
const NOT_OWNERS = new Set(['sponsors', 'orgs', 'apps', 'marketplace', 'features', 'topics'])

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
