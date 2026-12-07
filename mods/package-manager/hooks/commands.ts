import { ABOUT, type Detected, ECOSYSTEMS, MODULE_RUNNER, PREFIXES, ecosystemOf } from './ecosystems'

const fill = (text: string) => '_'.repeat(text.length)

/**
 * The command with heredoc bodies and the insides of quotes masked, its length
 * unchanged, so their words are not read as commands and every position still
 * points at the same place in the command.
 */
export const mask = (command: string): string =>
  command
    .replace(/<<-?\s*(['"]?)(\w+)\1[^\n]*\n[\s\S]*?\n\s*\2\s*(?=\n|$)/g, heredoc => `<<${fill(heredoc.slice(2))}`)
    .replace(/'[^']*'/g, quoted => `'${fill(quoted.slice(2))}'`)
    .replace(/"(?:[^"\\]|\\.)*"/g, quoted => `"${fill(quoted.slice(2))}"`)

/** Whether a masked word is only a quoted string: `"___"`. */
export const isQuoted = (word: string): boolean => /^(['"])_*\1$/.test(word)

export type Segment = {
  /** The variables it sets, masked. */
  assigns: string[]
  /** Its words, masked, the program first and read by its name (`./gradlew` as `gradlew`). */
  words: string[]
  /** The same words as written, quotes and all, for a command to hand back. */
  raw: string[]
}

/** Each simple command in `command`. */
export const segments = (command: string): Segment[] => {
  const masked = mask(command)
  const found: Segment[] = []
  const separator = /&&|\|\||[;|&\n(`]|\$\(/g
  let from = 0

  for (const match of [...masked.matchAll(separator), { index: masked.length, 0: '' }]) {
    const to = match.index!
    const spans = [...masked.slice(from, to).matchAll(/\S+/g)].map(word => [from + word.index!, from + word.index! + word[0].length] as const)
    const words = spans.map(([start, end]) => masked.slice(start, end))
    const raw = spans.map(([start, end]) => command.slice(start, end))
    const start = words.findIndex(word => !/^\w+=/.test(word) && !PREFIXES.has(word))
    const assigns = words.slice(0, start === -1 ? words.length : start).filter(word => /^\w+=/.test(word))

    from = to + match[0].length

    if (start === -1) {
      if (assigns.length > 0) found.push({ assigns, words: [], raw: [] })
      continue
    }

    const at = MODULE_RUNNER.test(words[start]!) && words[start + 1] === '-m' ? start + 2 : start

    if (at >= words.length) continue

    found.push({
      assigns,
      words: [words[at]!.split('/').pop()!, ...words.slice(at + 1)],
      raw: [raw[at]!.split('/').pop()!, ...raw.slice(at + 1)],
    })
  }

  return found
}

/** Each simple command in `command` as its program's name and the word after it. */
export const commands = (command: string): Array<[string, string | undefined]> =>
  segments(command).flatMap(({ words }) => (words.length === 0 ? [] : [[words[0]!, words[1]] as [string, string | undefined]]))

/** Whether `word sub` runs a manager other than the project's `manager`. */
export const isOffending = (manager: string, word: string, sub: string | undefined): boolean => {
  const ecosystem = ECOSYSTEMS[ecosystemOf(word) ?? '']
  const owner = ecosystem?.words[word]

  if (ecosystem === undefined || owner === undefined || owner === manager) return false
  if (sub !== undefined && ABOUT.has(sub)) return false
  if (sub !== undefined && ecosystem.readOnly?.[word]?.includes(sub)) return false

  const managing = ecosystem.managing?.[word]

  return managing === undefined || (sub !== undefined && managing.includes(sub))
}

/** Whether `word sub` runs the global install of a manager whose project ships a wrapper. */
export const isBypassingWrapper = ({ ecosystem, manager, wrapper }: Detected, word: string, sub: string | undefined): boolean => {
  const file = ECOSYSTEMS[ecosystem]?.wrappers?.[manager]

  return (
    wrapper !== undefined &&
    file !== undefined &&
    ECOSYSTEMS[ecosystem]!.words[word] === manager &&
    !word.endsWith(file) &&
    !(sub !== undefined && ABOUT.has(sub))
  )
}

/** The reason a global install is stopped where the project ships a wrapper, with the command to run. */
export const wrapperReason = (raw: readonly string[], { manager, wrapper }: Detected): string =>
  `package-manager: this project ships the ${manager} wrapper (${wrapper}), which pins its ${manager} version. ` +
  `Run \`${[wrapper, ...raw.slice(1)].join(' ')}\` in place of ${raw[0]}.`
