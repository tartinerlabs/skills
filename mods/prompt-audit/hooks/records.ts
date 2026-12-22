/**
 * What a project's record says of one model.
 * `baseline`: the model in use when the mod first saw the project, never asked about.
 * `later`: the dialog was shown and not settled, so it stays away until SNOOZE_MS has passed.
 */
export type Status = 'baseline' | 'audited' | 'skipped' | 'later'
export type Entry = { status: Status; at: number }
/** One project's entries, by model. */
export type Records = Record<string, Entry>

export const SNOOZE_MS = 24 * 60 * 60 * 1000

/** The model without what does not change how it reads instructions: a context-size suffix and a release date. */
export const modelKey = (model: string) => model.replace(/\[[^\]]*\]$/, '').replace(/-\d{8}$/, '')

/** The model families from the smallest up, as the `lowestModel` option lists them. */
const FAMILIES = ['haiku', 'sonnet', 'opus', 'fable']

/**
 * Whether the model's family is below `lowest`, so it is neither asked about nor recorded.
 * A name with no family it knows is not lower; an unknown `lowest` counts as opus.
 */
export function isLower(model: string, lowest: unknown) {
  const family = FAMILIES.findIndex(name => model.toLowerCase().includes(name))
  const floor = FAMILIES.indexOf(String(lowest))

  return family !== -1 && family < (floor === -1 ? FAMILIES.indexOf('opus') : floor)
}

/** Whether `key` is an older version of `other`, in the same family. */
function isOlder(key: string, other: string) {
  const parse = (model: string) => /^claude-([a-z]+)-(\d+)(?:-(\d+))?$/.exec(model)
  const [a, b] = [parse(key), parse(other)]
  if (!a || !b || a[1] !== b[1]) return false

  return Number(a[2]) - Number(b[2]) < 0 || (a[2] === b[2] && Number(a[3] ?? 0) < Number(b[3] ?? 0))
}

/** `claude-opus-5-6` as `Opus 5.6`; a name of any other shape stays as it is. */
export function modelName(key: string) {
  const match = /^claude-([a-z]+)-(\d+)(?:-(\d+))?$/.exec(key)
  if (!match) return key
  const [, family, major, minor] = match

  return `${family![0]!.toUpperCase()}${family!.slice(1)} ${minor === undefined ? major : `${major}.${minor}`}`
}

/** Whether to ask about this model now: never on one older than the project has seen, or on a project's first. */
export function isDue(records: Records, key: string, now: number) {
  const seen = Object.keys(records)
  if (!seen.length || seen.some(other => isOlder(key, other))) return false
  const entry = records[key]

  return entry === undefined || (entry.status === 'later' && now - entry.at >= SNOOZE_MS)
}

/** When this model needs checking again: a day after "Not now", else never. */
export const recheckAt = (entry: Entry | undefined) => (entry?.status === 'later' ? entry.at + SNOOZE_MS : Infinity)

/** The dialog's question, with the last audit when there was one. */
export function question(records: Records, key: string) {
  const last = Object.entries(records)
    .filter(([, entry]) => entry.status === 'audited')
    .sort(([, a], [, b]) => b.at - a.at)[0]
  const before = last ? ` Last audited on ${modelName(last[0])}, ${new Date(last[1].at).toISOString().slice(0, 10)}.` : ''

  return `Now on ${modelName(key)}.${before} Audit this project's agent instructions for this model?`
}

/** Whether a turn's text is a full `/doctor prompt-audit`; one narrowed to a path covers only part of the instructions. */
export function isFullAudit(text: string) {
  const name = /<command-name>\/?([^<]*)<\/command-name>/.exec(text)?.[1]
  const args = /<command-args>([^<]*)<\/command-args>/.exec(text)?.[1]

  return name?.trim() === 'doctor' && args?.trim() === 'prompt-audit'
}
