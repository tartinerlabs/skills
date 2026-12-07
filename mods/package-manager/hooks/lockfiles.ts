/** The manager each lockfile belongs to: Claude changes one through the manager, never by hand. */
export const LOCKFILES: Record<string, string> = {
  'pnpm-lock.yaml': 'pnpm',
  'package-lock.json': 'npm',
  'npm-shrinkwrap.json': 'npm',
  'yarn.lock': 'yarn',
  'bun.lock': 'bun',
  'bun.lockb': 'bun',
  'uv.lock': 'uv',
  'poetry.lock': 'poetry',
  'pdm.lock': 'pdm',
  'Pipfile.lock': 'pipenv',
}

/** The manager whose lockfile `path` is, or undefined when it is none. */
export const lockfileOf = (path: string): string | undefined => {
  const name = path.split(/[\\/]/).pop()!

  return Object.hasOwn(LOCKFILES, name) ? LOCKFILES[name] : undefined
}

/** The reason a hand edit to a lockfile is stopped. */
export const lockfileReason = (path: string, manager: string): string =>
  `package-manager: ${path.split(/[\\/]/).pop()} is ${manager}'s lockfile. Change the manifest and run ${manager} to rewrite it, rather than editing it by hand.`
