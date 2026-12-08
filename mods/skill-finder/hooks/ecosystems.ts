import { githubRepo } from './names'

/** A JavaScript package manager: the one the skills CLI runs through. */
export type JsManager = 'pnpm' | 'npm' | 'yarn' | 'bun'

/** A package registry the mod knows how to trace back to its maintainers on GitHub. */
export type EcosystemId = 'npm' | 'pypi' | 'go' | 'crates' | 'swift'

/** One package: its ecosystem and its name there (a module path for Go, `github.com/<owner>/<repo>` for Swift). */
export type Pkg = { ecosystem: EcosystemId; name: string }

export type Ecosystem = {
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
