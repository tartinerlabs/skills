import { describe, expect, test as it } from 'claude-code/testing'
import { formatNote, parseFind, skillsArgv } from './hooks/skills-cli'

const FIND = `
\x1b[2mInstall with npx skills add <owner/repo@skill>\x1b[0m

honojs/skills@hono 5.3K installs
└ https://skills.sh/honojs/skills/hono

honojs/skills@hono-jsx 1.1K installs
└ https://skills.sh/honojs/skills/hono-jsx

honojs/skills@hono-triage 8 installs
└ https://skills.sh/honojs/skills/hono-triage

someone/else@hono 9K installs
└ https://skills.sh/someone/else/hono
`

describe('skills-cli', () => {
  it("should keep only the owner's used skills, most installed first", () => {
    expect(parseFind(FIND, 'honojs')).toEqual([
      { id: 'honojs/skills@hono', installs: 5300 },
      { id: 'honojs/skills@hono-jsx', installs: 1100 },
    ])
  })

  it('should run the skills CLI through a JavaScript manager', () => {
    expect(skillsArgv('pnpm', ['find'])).toEqual(['pnpm', '--config.minimum-release-age-strict=true', 'dlx', 'skills', 'find'])
    expect(skillsArgv('npm', ['find'])).toEqual(['npx', '--yes', 'skills', 'find'])
    expect(skillsArgv('bun', ['find'])).toEqual(['bunx', 'skills', 'find'])
  })

  it('should tell Claude to ask before installing', () => {
    const note = formatNote('pnpm', [{ name: 'hono', owner: 'honojs', skills: [{ id: 'honojs/skills@hono', installs: 5300 }] }])
    expect(note).toContain('- hono (by honojs): honojs/skills@hono (5.3K installs)')
    expect(note).toContain('Never install one without asking the user first; on their yes, run `pnpm dlx skills add <owner/repo@skill>`')
  })
})
