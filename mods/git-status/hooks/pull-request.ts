import type { Checks, Pr, Stack } from '../types'
import type { Part } from './tree'

const FAILED = ['FAILURE', 'ERROR', 'TIMED_OUT', 'CANCELLED', 'ACTION_REQUIRED', 'STARTUP_FAILURE']

/** Drops control characters, so a check name or gh output cannot carry terminal escapes. */
export const clean = (text: string) => text.replace(/[\u0000-\u001f\u007f-\u009f]/g, '')

type Rollup = { __typename?: string; name?: string; context?: string; status?: string; conclusion?: string; state?: string; workflowName?: string; detailsUrl?: string }

const RUN_ID = /\/actions\/runs\/(\d+)\//

/** Drops check runs from a workflow's older runs, such as one cancelled when a push started a newer run. */
export function latestRuns(rollup: readonly Rollup[]): Rollup[] {
  const runOf = (check: Rollup) => Number(RUN_ID.exec(check.detailsUrl ?? '')?.[1] ?? 0)
  const newest = new Map<string, number>()
  for (const check of rollup) {
    if (check.workflowName) newest.set(check.workflowName, Math.max(newest.get(check.workflowName) ?? 0, runOf(check)))
  }

  return rollup.filter(check => !check.workflowName || runOf(check) === newest.get(check.workflowName))
}

/** Tallies `statusCheckRollup`, which mixes check runs (`status`, `conclusion`) and commit statuses (`state`). */
export function tally(all: readonly Rollup[]): Checks {
  const rollup = latestRuns(all)
  const checks: Checks = { total: rollup.length, passed: 0, pending: 0, failed: [] }
  for (const check of rollup) {
    const result = check.__typename === 'StatusContext' ? check.state : check.status === 'COMPLETED' ? check.conclusion : 'PENDING'
    if (FAILED.includes(result ?? '')) checks.failed.push(clean(check.name ?? check.context ?? '?'))
    else if (result === 'PENDING' || result === 'EXPECTED' || !result) checks.pending += 1
    else checks.passed += 1
  }

  return checks
}

/** True once the pull request can merge as is: open, checks green, nothing blocking it. */
export function isReady(pr: Pr) {
  return !pr.isDraft && pr.mergeable === 'MERGEABLE' && pr.checks.failed.length === 0 && pr.checks.pending === 0 && ['CLEAN', 'HAS_HOOKS'].includes(pr.mergeStateStatus)
}

/** The band's checks entry and its tone. */
export function checksEntry({ total, passed, pending, failed }: Checks): Part {
  if (total === 0) return ['no checks', 'inactive']
  if (failed.length) return [`${failed.length} failing: ${failed.join(', ')}`, 'error']

  return [`${passed}/${total} checks passed${pending ? `, ${pending} pending` : ''}`, 'inactive']
}

/** The band's merge entry and its tone. */
export function mergeEntry(pr: Pr): Part {
  if (pr.isDraft) return ['draft', 'inactive']
  if (pr.mergeable === 'CONFLICTING') return ['conflicts with base', 'error']
  if (pr.mergeStateStatus === 'BEHIND') return ['behind base', 'warning']
  // Often only a review still outstanding, so not a warning.
  if (pr.mergeStateStatus === 'BLOCKED') return ['blocked', 'inactive']
  if (isReady(pr)) return ['ready to /merge', 'inactive']

  return ['waiting', 'inactive']
}

type StackView = { trunk: string; currentBranch: string; branches: { name: string; isMerged: boolean; pr?: { number: number } }[] }

/** The current branch's place among the unmerged layers of `gh stack view --json`, or null when it is not one. */
export function parseStack(view: StackView): Stack | null {
  const layers = view.branches.filter(b => !b.isMerged).map(b => ({ branch: b.name, pr: b.pr?.number }))
  const index = layers.findIndex(l => l.branch === view.currentBranch)

  return index < 0 ? null : { position: index + 1, total: layers.length, trunk: view.trunk, layers }
}
