import type { Claim, Item, Kind, View } from '../types'

// A session rewrites its claim every poll, so one older than this belongs to a session that has gone.
const STALE_MS = 2 * 60_000

/** How an item reads in a toast and a message, and a design in the band. */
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

/** One entry of the band: a name, its detail, and who holds it, in `warning` on a clash. */
export type Row = { id: string; kind: Kind; name: string; detail: string; status: string; tone: 'warning' | 'inactive' }

/** The band's entries: every booted simulator in an Xcode project or once this session used one, then the Claude Design projects and Xcode app this session holds. */
export function rows(v: View, me: Claim | null, now: number, holdMs: number): Row[] {
  const out: Row[] = []
  const held = (kind: Kind) => Object.entries(me?.items[kind] ?? {}).filter(([, item]) => now - item.at < holdMs)
  if (v.isXcode || held('simulators').length) {
    if (!v.booted.length) out.push({ id: 'none', kind: 'simulators', name: '', detail: '', status: 'no simulator booted', tone: 'inactive' })
    for (const sim of v.booted) {
      out.push({ id: sim.udid, kind: 'simulators', name: sim.name, detail: `(${sim.runtime})`, ...status(holders(me, v.others, 'simulators', sim.udid, now, holdMs)) })
    }
  }
  for (const [id, item] of held('designs')) {
    out.push({ id, kind: 'designs', name: label('designs', id, item), detail: item.name && 'design', ...status(holders(me, v.others, 'designs', id, now, holdMs)) })
  }
  for (const [id] of held('xcode')) {
    out.push({ id, kind: 'xcode', name: 'Xcode', detail: '', ...status(holders(me, v.others, 'xcode', id, now, holdMs)) })
  }

  return out
}

function status(who: string[]): Pick<Row, 'status' | 'tone'> {
  if (!who.length) return { status: 'free', tone: 'inactive' }
  if (who[0] === 'this session' && who.length > 1) return { status: `also in ${who.slice(1).join(', ')}`, tone: 'warning' }

  return { status: `in ${who.join(', ')}`, tone: 'inactive' }
}
