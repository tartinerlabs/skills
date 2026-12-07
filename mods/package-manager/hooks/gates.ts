/**
 * What a guarded setting protects: how long new versions wait, which packages
 * may run install scripts, and whether a dependency's version may be forced.
 */
export type Topic = 'release-age' | 'scripts' | 'overrides'

/** One guarded setting in a package manager's config files. */
export type Gate = {
  topic: Topic
  /** The files that hold it, by name; `pnpm/config.yaml` is pnpm's global config. */
  files: readonly string[]
  /** The setting as written; a dotted path in `package.json`. */
  key: string
  /**
   * `age` a wait, weakened when shorter; `list` entries, weakened when one is
   * added; `safe-true` weakened when set false; `safe-false` weakened when set
   * true; `value` weakened when set to anything new.
   */
  kind: 'age' | 'list' | 'safe-true' | 'safe-false' | 'value'
  /** For `age`: seconds in one unit of a bare number. */
  unit?: number
  /** For `age`: the wait in seconds when the key is absent, for managers that gate by default. */
  fallback?: number
  /** For `list`: only added entries matching this weaken (an allow-list's `name=true`, not its `name=false`). */
  weakens?: RegExp
}

export const DAY = 86_400

const PNPM = ['pnpm-workspace.yaml', 'pnpm/config.yaml']
const NPMRC = ['.npmrc']
const YARNRC = ['.yarnrc.yml']
const BUNFIG = ['bunfig.toml']
const UV = ['pyproject.toml', 'uv.toml']
const MANIFEST = ['package.json']

/** Every guarded setting, from each manager's documentation. */
export const GATES: readonly Gate[] = [
  // pnpm
  { topic: 'release-age', files: PNPM, key: 'minimumReleaseAge', kind: 'age', unit: 60, fallback: DAY },
  { topic: 'release-age', files: PNPM, key: 'minimumReleaseAgeExclude', kind: 'list' },
  { topic: 'release-age', files: PNPM, key: 'minimumReleaseAgeStrict', kind: 'safe-true' },
  { topic: 'scripts', files: PNPM, key: 'allowBuilds', kind: 'list', weakens: /=true$/ },
  { topic: 'scripts', files: PNPM, key: 'onlyBuiltDependencies', kind: 'list' },
  { topic: 'scripts', files: PNPM, key: 'dangerouslyAllowAllBuilds', kind: 'safe-false' },
  { topic: 'overrides', files: PNPM, key: 'overrides', kind: 'list' },
  // npm
  { topic: 'release-age', files: NPMRC, key: 'min-release-age', kind: 'age', unit: DAY },
  { topic: 'release-age', files: NPMRC, key: 'min-release-age-exclude', kind: 'list' },
  { topic: 'release-age', files: NPMRC, key: 'before', kind: 'value' },
  { topic: 'scripts', files: NPMRC, key: 'ignore-scripts', kind: 'safe-true' },
  { topic: 'scripts', files: NPMRC, key: 'allow-scripts', kind: 'list' },
  { topic: 'scripts', files: NPMRC, key: 'dangerously-allow-all-scripts', kind: 'safe-false' },
  // yarn
  { topic: 'release-age', files: YARNRC, key: 'npmMinimalAgeGate', kind: 'age', unit: 60, fallback: DAY },
  { topic: 'release-age', files: YARNRC, key: 'npmPreapprovedPackages', kind: 'list' },
  { topic: 'scripts', files: YARNRC, key: 'enableScripts', kind: 'safe-false' },
  // bun
  { topic: 'release-age', files: BUNFIG, key: 'minimumReleaseAge', kind: 'age', unit: 1 },
  { topic: 'release-age', files: BUNFIG, key: 'minimumReleaseAgeExcludes', kind: 'list' },
  { topic: 'scripts', files: BUNFIG, key: 'ignoreScripts', kind: 'safe-true' },
  // uv
  { topic: 'release-age', files: UV, key: 'exclude-newer', kind: 'age', unit: 1 },
  { topic: 'release-age', files: UV, key: 'exclude-newer-package', kind: 'list' },
  { topic: 'scripts', files: UV, key: 'no-build', kind: 'safe-true' },
  { topic: 'overrides', files: UV, key: 'override-dependencies', kind: 'list' },
  // package.json
  { topic: 'scripts', files: MANIFEST, key: 'trustedDependencies', kind: 'list' },
  { topic: 'scripts', files: MANIFEST, key: 'allowScripts', kind: 'list', weakens: /^(?!!)(?!.*=false$)/ },
  { topic: 'scripts', files: MANIFEST, key: 'dependenciesMeta', kind: 'list', weakens: /\.built=true$/ },
  { topic: 'scripts', files: MANIFEST, key: 'pnpm.onlyBuiltDependencies', kind: 'list' },
  { topic: 'overrides', files: MANIFEST, key: 'overrides', kind: 'list' },
  { topic: 'overrides', files: MANIFEST, key: 'resolutions', kind: 'list' },
  { topic: 'overrides', files: MANIFEST, key: 'pnpm.overrides', kind: 'list' },
]

/** The gates a file holds, by its path. */
export const gatesOf = (path: string): Gate[] => {
  const parts = path.split(/[\\/]/)
  const name = parts.at(-1)!
  const named = name === 'config.yaml' && parts.at(-2) === 'pnpm' ? 'pnpm/config.yaml' : name

  return GATES.filter(gate => gate.files.includes(named))
}

