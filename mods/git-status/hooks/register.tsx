import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, Timer } from 'claude-code'

import type { Pr, Stack, Tree } from '../types'
import { ICON } from './icons'
import { checksEntry, clean, isReady, mergeEntry, parseStack, tally } from './pull-request'
import { parse, plural, treeGroups, worst } from './tree'

// What marks a row where no icon draws.
const MARK = { error: '✕', warning: '⚠', inactive: '' } as const
// Catches edits made outside Claude Code, between tool calls.
const POLL_MS = 15_000
// --no-optional-locks keeps the poll from taking index.lock while the person runs git themselves.
const GIT = ['git', '--no-optional-locks']
// Marker files git leaves in its directory while an operation is stopped, first match wins.
const OPERATIONS = [
  ['rebase-merge', 'rebasing'],
  ['rebase-apply', 'rebasing'],
  ['MERGE_HEAD', 'merging'],
  ['CHERRY_PICK_HEAD', 'cherry-picking'],
  ['REVERT_HEAD', 'reverting'],
  ['BISECT_LOG', 'bisecting'],
] as const

// The module's own state: a reload drops it, and session.start starts it again.
let timer: Timer | undefined
let running: Promise<void> | undefined
let isQueued = false
let lastConflicts = 0

// Held by the host, so a hot reload keeps the band drawn.
const tree = atom({ plugin: 'git-status', key: 'tree' } as const, null as Tree | null)

// The desktop app tracks the branch's pull request and merges it itself; a terminal attached too still wants it.
async function inApp($: EngineInterface) {
  const surfaces = await $.session.surfaces().catch(() => [])

  return surfaces.length > 0 && !surfaces.some(s => s === 'terminal')
}

async function git($: EngineInterface, args: string[]) {
  const ran = await $.process.run([...GIT, ...args]).catch(() => null)

  return ran?.exitCode === 0 ? ran.stdout : null
}

async function operation($: EngineInterface) {
  const paths = await git($, ['rev-parse', '--path-format=absolute', ...OPERATIONS.flatMap(([marker]) => ['--git-path', marker])])
  if (paths === null) return undefined
  const lines = paths.trim().split('\n')
  for (const [i, [, label]] of OPERATIONS.entries()) {
    if (await $.fs.exists(lines[i]!).catch(() => false)) return label
  }

  return undefined
}

async function stashes($: EngineInterface) {
  // Fails when there is no stash at all.
  const count = await git($, ['rev-list', '--walk-reflogs', '--count', 'refs/stash'])

  return count === null ? 0 : Number(count.trim()) || 0
}

async function show($: EngineInterface) {
  const status = await git($, ['status', '--porcelain=v2', '--branch'])
  if (status === null) {
    await update($, tree, () => null)
    return
  }
  const [stash, op] = await Promise.all([stashes($), operation($)])
  const now: Tree = { ...parse(status), stash, operation: op }
  await update($, tree, () => now)

  if (now.conflicts > 0 && lastConflicts === 0) {
    const found = plural(now.conflicts, 'conflict')
    $.ui.toast(op ? `${op[0]!.toUpperCase()}${op.slice(1)} stopped on ${found}` : `${found} in the working tree`, { timeoutMs: 8000 })
  }
  lastConflicts = now.conflicts
}

/** Runs one refresh at a time, and one more after it when asked meanwhile. */
function refreshTree($: EngineInterface) {
  if (running) {
    isQueued = true
    return running
  }
  running = show($)
    .catch(async () => {
      await update($, tree, () => null)
    })
    .finally(() => {
      running = undefined
      if (isQueued) {
        isQueued = false
        void refreshTree($)
      }
    })

  return running
}

const FIELDS = 'number,url,headRefOid,state,isDraft,mergeable,mergeStateStatus,statusCheckRollup'

// Held by the host, so a hot reload keeps the band and does not toast the same result twice.
const current = atom({ plugin: 'git-status', key: 'pr' } as const, null as Pr | null)

async function fetchStack($: EngineInterface): Promise<Stack | null> {
  // Exits non-zero off a stack, and where the gh-stack extension is not installed.
  const ran = await $.process.run(['gh', 'stack', 'view', '--json'], { timeoutMs: 15_000 }).catch(() => null)
  if (!ran || ran.exitCode !== 0) return null

  try {
    return parseStack(JSON.parse(ran.stdout))
  } catch {
    return null
  }
}

async function fetchPr($: EngineInterface, number?: number): Promise<Pr | null> {
  const argv = ['gh', 'pr', 'view', ...(number ? [String(number)] : []), '--json', FIELDS]
  const ran = await $.process.run(argv, { timeoutMs: 15_000 }).catch(() => null)
  if (!ran || ran.exitCode !== 0) return null
  const view = JSON.parse(ran.stdout)
  if (view.state !== 'OPEN') return null

  return {
    number: view.number,
    url: view.url,
    head: view.headRefOid,
    isDraft: view.isDraft,
    mergeable: view.mergeable,
    mergeStateStatus: view.mergeStateStatus,
    checks: tally(view.statusCheckRollup ?? []),
  }
}

// Bumped by every refresh and by a merge, so a slower, older refresh cannot overwrite a newer result.
let latest = 0

async function refreshPr($: EngineInterface) {
  const id = ++latest
  if (await inApp($)) {
    await update($, current, () => null)
    return
  }
  const pr = await fetchPr($)
  const stack = pr && (await fetchStack($))
  if (id !== latest) return
  if (pr && stack) pr.stack = stack
  const was = await read($, current)
  await update($, current, () => pr)

  // Toast when the same pull request's checks finish, not on first sight.
  if (!pr || was?.number !== pr.number || !was.checks.pending || pr.checks.pending) return
  $.ui.toast(
    pr.checks.failed.length
      ? `PR #${pr.number} checks failed: ${pr.checks.failed.join(', ')}`
      : `PR #${pr.number} checks passed${isReady(pr) ? ', ready to /merge' : ''}`,
    { timeoutMs: 8000 },
  )
}

/** True when `branch` is at `head` locally, so merging and deleting it loses no unpushed commits. */
async function isPushed($: EngineInterface, branch: string, head: string) {
  const local = await $.process.run(['git', 'rev-parse', '--verify', `refs/heads/${branch}^{commit}`]).catch(() => null)

  return local?.exitCode === 0 && local.stdout.trim() === head
}

/**
 * Merges the whole stack with `gh stack merge`, after checking every unmerged layer, since it is all
 * or nothing and has no head pin. It runs without an argument, as a number would be read as a stack
 * number before a pull request number.
 */
async function mergeStack($: EngineInterface, pr: Pr, stack: Stack, method: string) {
  const numbers: number[] = []
  for (const layer of stack.layers) {
    if (!layer.pr) return `${layer.branch} has no pull request yet: run gh stack submit first.`
    const one = layer.pr === pr.number ? pr : await fetchPr($, layer.pr)
    if (!one) return `PR #${layer.pr} (${layer.branch}) is not open.`
    if (!isReady(one)) return `PR #${one.number} (${layer.branch}) is not ready to merge: ${checksEntry(one.checks)[0]}, ${mergeEntry(one)[0]}.`
    if (!(await isPushed($, layer.branch, one.head))) return `${layer.branch} is not at PR #${one.number}'s head: push or pull first.`
    numbers.push(one.number)
  }

  const ran = await $.process.run(['gh', 'stack', 'merge', '--yes', `--${method}`], { timeoutMs: 300_000 })
  if (ran.exitCode !== 0) return `gh stack merge failed: ${clean((ran.stderr || ran.stdout).trim())}`

  return `Merged stack: PR #${numbers.join(', #')}.${await deleteLayers($, stack)}`
}

/**
 * Deletes every layer's branch, local and remote, and switches to the trunk, as `gh pr merge -d` does
 * for one pull request, which `gh stack merge` has no flag for. It waits until every pull request has
 * merged, since deleting a head branch while the stack sits in a merge queue would close it.
 */
async function deleteLayers($: EngineInterface, stack: Stack) {
  for (const layer of stack.layers) {
    const state = await $.process.run(['gh', 'pr', 'view', String(layer.pr), '--json', 'state', '--jq', '.state'], { timeoutMs: 15_000 }).catch(() => null)
    if (state?.stdout.trim() !== 'MERGED') return ' Branches kept until every pull request has merged.'
  }
  const checkout = await $.process.run(['git', 'checkout', stack.trunk]).catch(() => null)
  if (checkout?.exitCode !== 0) return ` Could not switch to ${stack.trunk}, so the branches were kept.`
  await $.process.run(['git', 'pull', '--ff-only'], { timeoutMs: 60_000 }).catch(() => null)

  const kept: string[] = []
  for (const { branch } of stack.layers) {
    // Fails harmlessly when the repository already deleted the head branch on merge.
    await $.process.run(['gh', 'api', '-X', 'DELETE', `repos/{owner}/{repo}/git/refs/heads/${branch}`], { timeoutMs: 15_000 }).catch(() => null)
    const deleted = await $.process.run(['git', 'branch', '-D', branch]).catch(() => null)
    if (deleted?.exitCode !== 0) kept.push(branch)
  }

  return kept.length ? ` Switched to ${stack.trunk}, but could not delete ${kept.join(', ')} locally.` : ` Deleted ${stack.layers.map(l => l.branch).join(', ')} and switched to ${stack.trunk}.`
}

export const register: Register = (on, options) => {
  const method = typeof options.method === 'string' ? options.method : 'merge'

  on('session.start', async ($, e, next) => {
    const result = await next(e)
    timer?.cancel()
    timer = $.clock.every(POLL_MS, () => void refreshTree($))
    await refreshTree($)
    if (!(await inApp($))) await $.command.register({ name: 'merge', description: "Merge this branch's pull request, or its whole stack, once checks pass" })
    await refreshPr($)
    $.clock.every(60_000, () => refreshPr($))

    return result
  })

  // Any tool may have changed the tree: Bash, Edit, Write, or an MCP tool.
  on('tool.call', async ($, e, next) => {
    const result = await next(e)
    await refreshTree($)

    return result
  }).catch(($, e, next) => next(e))

  // A turn may have pushed or opened a pull request.
  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    if (e.agentId === undefined) void refreshPr($)

    return result
  })

  on('command.run', { command: 'merge' }, async $ => {
    if (await inApp($)) return { text: "Merge from the app's pull request controls." }
    await refreshPr($)
    const pr = await read($, current)
    if (!pr) return { text: 'No open pull request for this branch.' }
    if (pr.stack) {
      const text = await mergeStack($, pr, pr.stack, method)
      await refreshPr($)

      return { text }
    }
    if (!isReady(pr)) return { text: `PR #${pr.number} is not ready to merge: ${checksEntry(pr.checks)[0]}, ${mergeEntry(pr)[0]}.` }

    // --delete-branch drops the local branch, so refuse while it holds commits the PR does not.
    const local = await $.process.run(['git', 'rev-parse', 'HEAD']).catch(() => null)
    if (local?.stdout.trim() !== pr.head) return { text: `This branch is not at PR #${pr.number}'s head: push or pull first.` }

    // Pinned to the head that was checked, so a push since then is not merged unchecked.
    const ran = await $.process.run(['gh', 'pr', 'merge', String(pr.number), `--${method}`, '--delete-branch', '--match-head-commit', pr.head], { timeoutMs: 120_000 })
    if (ran.exitCode === 0) {
      // GitHub may still report the pull request as open right after the merge, so clear the band instead of asking.
      latest += 1
      await update($, current, () => null)
    } else {
      await refreshPr($)
    }

    return { text: ran.exitCode === 0 ? `Merged PR #${pr.number}.` : `gh pr merge failed: ${clean((ran.stderr || ran.stdout).trim())}` }
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const git = await read($, tree)
    // The desktop app already tracks the branch's pull request, so it draws the working tree alone.
    const pr = e.surface === 'terminal' ? await read($, current) : null

    if (e.props.hasSurvey || (!git && !pr)) {
      return next(e)
    }

    const { Box, Text } = $.ui.resolve(e)
    const Svg = e.surface === 'desktop' ? $.ui.resolve(e).Svg : null
    const groups = git ? treeGroups(git) : []
    const treeTone = worst(groups.flat())
    const prParts = pr ? [checksEntry(pr.checks), mergeEntry(pr)] : []
    const prTone = worst(prParts)
    // Stack above whatever the plugins beneath draw, so other bands stay.
    const below = await next(e)

    return (
      <Box flexDirection="column">
        {git && (
          <Box flexDirection="row" alignItems="flex-start" paddingX={1}>
            <Box width={3} height={1} flexShrink={0} alignItems="center">
              {Svg ? <Svg source={ICON[treeTone]} alt="" width={15} height={15} /> : <Text color={treeTone}>{MARK[treeTone]}</Text>}
            </Box>
            <Box width={9} flexShrink={0}><Text color="inactive">Branch</Text></Box>
            <Box flexWrap="wrap" minWidth={0} columnGap="md">
              <Text weight="semibold">{git.branch}</Text>
              {groups.map(group => (
                <Text key={group[0]![0]} color="inactive">
                  {group.flatMap(([text, tone], i) => [i > 0 && ', ', <Text color={tone}>{text}</Text>])}
                </Text>
              ))}
            </Box>
          </Box>
        )}
        {pr && (
          <Box flexDirection="row" alignItems="flex-start" paddingX={1}>
            <Box width={3} height={1} flexShrink={0}><Text color={prTone}>{MARK[prTone]}</Text></Box>
            <Box width={9} flexShrink={0}><Text color="inactive">PR</Text></Box>
            <Box flexWrap="wrap" minWidth={0} columnGap="md">
              <Text weight="semibold">#{pr.number}</Text>
              {pr.stack && <Text color="inactive">stack {pr.stack.position}/{pr.stack.total}</Text>}
              {prParts.map(([text, tone]) => <Text key={text} color={tone} wrap="truncate-end">{text}</Text>)}
            </Box>
          </Box>
        )}
        {below}
      </Box>
    )
  })
}
