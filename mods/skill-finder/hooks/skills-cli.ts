import type { JsManager } from './ecosystems'

/** One skill on skills.sh, as `skills find` lists it. */
export type Found = { id: string; installs: number }

export type Finding = { name: string; owner: string; skills: Found[] }

// A skill with fewer installs is most often a maintainer's own repo chore (such as issue triage), not one for users.
const MIN_INSTALLS = 100
const MAX_SKILLS = 3

/** The `skills` CLI through a JavaScript manager; pnpm runs it in strict release-age mode. */
export function skillsArgv(manager: JsManager, args: string[]) {
  const runner: Record<JsManager, string[]> = {
    pnpm: ['pnpm', '--config.minimum-release-age-strict=true', 'dlx', 'skills'],
    npm: ['npx', '--yes', 'skills'],
    yarn: ['yarn', 'dlx', 'skills'],
    bun: ['bunx', 'skills'],
  }

  return [...runner[manager], ...args]
}

/** `5.6K` → 5600. */
const count = (n: string, unit?: string) => Math.round(Number(n) * (unit === 'M' ? 1e6 : unit === 'K' ? 1e3 : 1))

/** The skills `skills find --owner <owner>` printed, from that owner only, most installed first, without the little-used ones. */
export function parseFind(stdout: string, owner: string) {
  const skills: Found[] = []
  for (const line of stdout.replace(/\x1b\[[\d;]*m/g, '').split('\n')) {
    const match = /^\s*(([\w.-]+)\/[\w.-]+@[\w.:-]+)\s+([\d.]+)([KM])?\s+installs?/.exec(line)
    if (!match || match[2]!.toLowerCase() !== owner) continue
    const installs = count(match[3]!, match[4])
    if (installs >= MIN_INSTALLS && !skills.some(s => s.id === match[1])) skills.push({ id: match[1]!, installs })
  }

  return skills.sort((a, b) => b.installs - a.installs).slice(0, MAX_SKILLS)
}

export const formatInstalls = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}K` : String(n)).replace('.0', '')

/** The note Claude reads: each package's official skills and how to install one, on the user's yes. */
export function formatNote(manager: JsManager, found: Finding[], isScan = false) {
  const runner = { pnpm: 'pnpm dlx', npm: 'npx', yarn: 'yarn dlx', bun: 'bunx' }[manager]
  const lines = found.map(f => `- ${f.name} (by ${f.owner}): ${f.skills.map(s => `${s.id} (${formatInstalls(s.installs)} installs)`).join(', ')}`)

  return [
    `skill-finder: the maintainers of packages ${isScan ? 'this project depends on' : 'Claude just installed'} publish agent skills on skills.sh:`,
    ...lines,
    `At the end of your next reply, tell the user in one line which of these are available, leaving out any already among your skills, and ask whether to install one. Never install one without asking the user first; on their yes, run \`${runner} skills add <owner/repo@skill>\`.`,
  ].join('\n')
}
