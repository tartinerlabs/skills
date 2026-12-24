import type { Tree } from '../types'

/** Reads `git status --porcelain=v2 --branch`. */
export function parse(status: string): Omit<Tree, 'stash' | 'operation'> {
  const tree = { branch: '', ahead: 0, behind: 0, staged: 0, modified: 0, untracked: 0, conflicts: 0 }
  let oid = ''
  for (const line of status.split('\n')) {
    if (line.startsWith('# branch.oid ')) oid = line.slice(13)
    else if (line.startsWith('# branch.head ')) tree.branch = line.slice(14)
    else if (line.startsWith('# branch.ab ')) {
      const [ahead, behind] = line.slice(12).split(' ')
      tree.ahead = Number(ahead) || 0
      tree.behind = Math.abs(Number(behind) || 0)
    } else if (line.startsWith('1 ') || line.startsWith('2 ')) {
      if (line[2] !== '.') tree.staged++
      if (line[3] !== '.') tree.modified++
    } else if (line.startsWith('u ')) tree.conflicts++
    else if (line.startsWith('? ')) tree.untracked++
  }
  // A detached HEAD reads as its short commit.
  if (tree.branch === '(detached)') tree.branch = oid === '(initial)' ? oid : oid.slice(0, 7)

  return tree
}

/** How a part reads, as the theme key it is drawn in: `error` failed or stopped, `warning` needs a look, `inactive` neither. */
export type Tone = 'error' | 'warning' | 'inactive'
export type Part = [text: string, tone: Tone]

/** The worst tone among the parts, which marks their row. */
export const worst = (parts: Part[]): Tone => (['error', 'warning'] as const).find(tone => parts.some(part => part[1] === tone)) ?? 'inactive'

/**
 * The band's tree as groups of parts, a comma between the parts of one and what needs a look first:
 * `rebasing, 2 conflicts`, `1 ahead, 8 behind`, `1 staged, 1 changed, 2 new`, `2 stashed`; or `clean`.
 */
export function treeGroups(tree: Tree): Part[][] {
  // One stopped phrase keeps one tone.
  const stopped = tree.conflicts ? 'error' : 'warning'
  const groups = [
    [tree.operation && [tree.operation, stopped], tree.conflicts && [plural(tree.conflicts, 'conflict'), stopped]],
    [tree.ahead && [`${tree.ahead} ahead`, 'inactive'], tree.behind && [`${tree.behind} behind`, 'warning']],
    [tree.staged && [`${tree.staged} staged`, 'inactive'], tree.modified && [`${tree.modified} changed`, 'inactive'], tree.untracked && [`${tree.untracked} new`, 'inactive']],
    [tree.stash && [`${tree.stash} stashed`, 'inactive']],
  ].map(group => group.filter((part): part is Part => Array.isArray(part)))

  const shown = groups.filter(group => group.length)

  return shown.length ? shown : [[['clean', 'inactive']]]
}

export function plural(n: number, word: string) {
  return `${n} ${word}${n === 1 ? '' : 's'}`
}
