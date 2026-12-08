import type { Claim, Item, Kind, View } from '../types'

// A session rewrites its claim every poll, so one older than this belongs to a session that has gone.
const STALE_MS = 2 * 60_000

const ICON: Record<Kind, string> = { simulators: '📱', designs: '🎨', xcode: '🛠' }

/** How an item reads in the band, a toast and a message. */
export const label = (kind: Kind, id: string, item?: Item) =>
  kind === 'designs' ? item?.name || `Claude Design project ${id.slice(0, 8)}` : (item?.name ?? id)

/** Whether the item was used within `holdMs`, by a session still writing its claim. */
export const isHeld = (claim: Claim, at: number | undefined, now: number, holdMs: number) =>
  at !== undefined && now - claim.at < STALE_MS && now - at < holdMs

/** How a session is named to others: `the <project> session`, or `another <project> session` beside one of the same project. */
export const who = (other: Claim, me: Claim | null) => (other.project === me?.project ? `another ${other.project} session` : `the ${other.project} session`)

/** Labels the sessions holding an item, this one first. */
export function holders(me: Claim | null, others: readonly Claim[], kind: Kind, id: string, now: number, holdMs: number) {
  const labels = me && isHeld({ ...me, at: now }, me.items[kind]?.[id]?.at, now, holdMs) ? ['this session'] : []
  for (const other of others) {
    if (isHeld(other, other.items[kind]?.[id]?.at, now, holdMs)) labels.push(who(other, me))
  }

  return labels
}

export type Row = { icon: string; label: string; status: string; color: string }

/** The band's rows: every booted simulator in an Xcode project or once this session used one, then the Claude Design projects and Xcode app this session holds. */
export function rows(v: View, me: Claim | null, now: number, holdMs: number): Row[] {
  const out: Row[] = []
  const held = (kind: Kind) => Object.entries(me?.items[kind] ?? {}).filter(([, item]) => now - item.at < holdMs)
  if (v.isXcode || held('simulators').length) {
    if (!v.booted.length) out.push({ icon: ICON.simulators, label: 'no simulator booted', status: '', color: 'gray' })
    for (const sim of v.booted) {
      out.push({ icon: ICON.simulators, label: `${sim.name} (${sim.runtime})`, ...status(holders(me, v.others, 'simulators', sim.udid, now, holdMs)) })
    }
  }
  for (const kind of ['designs', 'xcode'] as const) {
    for (const [id, item] of held(kind)) {
      out.push({ icon: ICON[kind], label: label(kind, id, item), ...status(holders(me, v.others, kind, id, now, holdMs)) })
    }
  }

  return out
}

function status(who: string[]) {
  if (!who.length) return { status: 'free', color: 'gray' }
  const isMine = who[0] === 'this session'
  if (isMine && who.length > 1) return { status: `⚠ also ${who.slice(1).join(', ')}`, color: 'yellow' }

  return { status: isMine ? 'this session' : who.join(', '), color: isMine ? 'green' : 'cyan' }
}
