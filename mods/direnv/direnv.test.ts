import { describe, expect, test as it } from 'claude-code/testing'

const MAIN = '/work/app'
const TREE = '/work/app/.claude/worktrees/try-1'

type Env = {
  /** The folder the session runs in. */
  root?: string
  /** What direnv says of each folder's own .envrc: 0 approved, 1 not approved, 2 denied. */
  main?: number
  tree?: number
  isDifferent?: boolean
  hasDirenv?: boolean
  isGit?: boolean
}

/** Stands in for Git, direnv, cmp and the toasts. */
function fake(on: Parameters<Parameters<typeof it>[1]>[1], env: Env = {}) {
  const session = { root: env.root ?? TREE }
  const standing: Record<string, number | undefined> = { [MAIN]: 'main' in env ? env.main : 0, [TREE]: 'tree' in env ? env.tree : 1 }
  const allowed: string[] = []
  const toasts: string[] = []

  on('session.start', () => ({ cwd: session.root }))
  on('session.root', () => ({ value: session.root }))
  on('vcs.detect', () =>
    env.isGit === false
      ? null
      : { vcs: 'git', root: session.root, mainRoot: MAIN, revision: null, branch: null, defaultBranch: null, remote: null })
  on('process.run', ($, e) => {
    const done = (exitCode: number, stdout = '') => ({ value: { exitCode, stdout, stderr: '', isStdoutTruncated: false, isStderrTruncated: false } })
    const [command, verb] = e.argv
    if (command === 'cmp') return done(env.isDifferent ? 1 : 0)
    if (env.hasDirenv === false) throw new Error('ENOENT')
    if (verb === 'allow') {
      allowed.push(e.argv[2]!)
      return done(0)
    }
    const own = standing[e.init?.cwd ?? '']
    // With no .envrc of its own, a folder gets the approved one above it.
    const foundRC = own === undefined ? { allowed: 0, path: '/work/.envrc' } : { allowed: own, path: `${e.init?.cwd}/.envrc` }
    return done(0, JSON.stringify({ state: { foundRC } }))
  })
  on('ui.toast', ($, e) => (toasts.push(e.text), { value: undefined }))
  on('tool.call', { tool: 'EnterWorktree' }, () => {
    session.root = TREE
    return { result: { worktreePath: TREE, message: '' }, text: '' } as never
  })

  return { allowed, toasts }
}

type Test$ = Parameters<Parameters<typeof it>[1]>[0]
const start = ($: Test$) => $.session.start({ surface: 'desktop', isInteractive: true, cwd: TREE })

describe('direnv', () => {
  it('should approve a worktree .envrc that matches the approved main one', async ($, on) => {
    const { allowed, toasts } = fake(on)
    await start($)
    expect(allowed).toEqual([`${TREE}/.envrc`])
    expect(toasts.length).toBe(1)
  })

  it('should approve after the session moves into a worktree', async ($, on) => {
    const { allowed } = fake(on, { root: MAIN })
    await start($)
    expect(allowed).toEqual([])
    await $.tool.call({ tool: 'EnterWorktree', name: 'try-1' } as never)
    expect(allowed).toEqual([`${TREE}/.envrc`])
  })

  const quiet: [string, Env][] = [
    ['the .envrc differs from the main one', { isDifferent: true }],
    ['the main .envrc is not approved', { main: 1 }],
    ['the main .envrc is denied', { main: 2 }],
    ['the main checkout has no .envrc of its own', { main: undefined }],
    ['the worktree has no .envrc of its own', { tree: undefined }],
    ['the worktree .envrc is denied', { tree: 2 }],
    ['the worktree .envrc is already approved', { tree: 0 }],
    ['the session is in the main checkout', { root: MAIN, main: 1 }],
    ['the folder is not in a repository', { isGit: false }],
    ['direnv is not installed', { hasDirenv: false }],
  ]
  for (const [when, env] of quiet) {
    it(`should approve nothing when ${when}`, async ($, on) => {
      const { allowed, toasts } = fake(on, env)
      await start($)
      expect(allowed).toEqual([])
      expect(toasts).toEqual([])
    })
  }
})
