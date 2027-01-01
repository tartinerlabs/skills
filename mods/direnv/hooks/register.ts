import type { EngineInterface, Register } from 'claude-code'

/** What `direnv status` says of an .envrc: 0 is approved, 1 never approved, 2 denied with `direnv deny`. */
const APPROVED = 0
const NOT_APPROVED = 1

/** Where direnv stands on the .envrc of `folder` itself, or undefined when it has none of its own. */
async function standing($: EngineInterface, folder: string): Promise<number | undefined> {
  const { exitCode, stdout } = await $.process.run(['direnv', 'status', '--json'], { cwd: folder })
  if (exitCode !== 0) return undefined
  // direnv answers with the nearest .envrc above when the folder has none.
  const found = JSON.parse(stdout).state?.foundRC

  return found?.path === `${folder}/.envrc` ? found.allowed : undefined
}

/** Approves the session's worktree when its .envrc is a copy of one the user has approved in the main checkout. */
async function approve($: EngineInterface) {
  const copy = await $.vcs.detect({ path: await $.session.root() })
  if (!copy?.mainRoot || copy.mainRoot === copy.root) return
  const { root, mainRoot } = copy

  // A denied .envrc is the user's own no, so only one that was never approved goes on.
  if ((await standing($, root)) !== NOT_APPROVED) return
  if ((await standing($, mainRoot)) !== APPROVED) return
  const compared = await $.process.run(['cmp', '-s', `${mainRoot}/.envrc`, `${root}/.envrc`])
  if (compared.exitCode !== 0) return

  const allowed = await $.process.run(['direnv', 'allow', `${root}/.envrc`], { cwd: root })
  if (allowed.exitCode === 0) $.ui.toast("Approved this worktree's .envrc for direnv, it matches your main checkout")
}

export const register: Register = on => {
  // Awaited, so the .envrc is approved before the first command runs. Without direnv the run rejects.
  on('session.start', async ($, e, next) => {
    const result = await next(e)
    await approve($).catch(() => {})

    return result
  }).catch(($, e, next) => next(e))

  // Moves the session into a worktree after it has started.
  on('tool.call', { tool: 'EnterWorktree' }, async ($, e, next) => {
    const result = await next(e)
    await approve($).catch(() => {})

    return result
  }).catch(($, e, next) => next(e))
}
