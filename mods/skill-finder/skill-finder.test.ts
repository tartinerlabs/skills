import { describe, expect, mock, test as it } from 'claude-code/testing'

import { dependencyNames, formatNote, githubOwner, installedPackages, isSkillInstall, packageName, parseFind, skillsArgv, workspacePatterns } from './hooks/register'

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

const ok = (stdout = '', exitCode = 0) => ({ value: { exitCode, stdout, stderr: '', isStdoutTruncated: false, isStderrTruncated: false } })

type Env = { repository?: unknown; find?: string; isFailed?: boolean; files?: Record<string, string>; dirs?: Record<string, string[]> }

/** Stands in for Bash, the npm registry, the skills CLI, toasts and the transcript. */
function fake(on: Parameters<Parameters<typeof it>[1]>[1], env: Env = {}) {
  const ran: string[] = []
  const fetched: string[] = []
  const toasts: string[] = []
  const notes: string[] = []
  on('tool.call', { tool: 'Bash' }, () =>
    env.isFailed
      ? { result: { stdout: '', stderr: 'ERR_PNPM_FETCH_404', interrupted: false }, text: 'ERR_PNPM_FETCH_404', isError: true }
      : { result: { stdout: '', stderr: '', interrupted: false }, text: '' },
  )
  on('http.fetch', ($, e) => {
    fetched.push(e.url)
    const body = JSON.stringify({ name: 'hono', repository: env.repository ?? { type: 'git', url: 'git+https://github.com/honojs/hono.git' } })
    return { value: { status: 200, ok: true, headers: {}, text: body } }
  })
  on('process.run', ($, e) => {
    ran.push(e.argv.join(' '))
    return ok(env.find ?? FIND)
  })
  const store = new Map<string, unknown>()
  const files = env.files ?? {}
  on('session.cwd', () => ({ value: '/work/app' }))
  on('fs.exists', ($, e) => ({ value: e.path in files }))
  on('fs.read', ($, e) => (e.path in files ? { value: files[e.path]! } : { deny: 'ENOENT' }))
  on('fs.list', ($, e) => ({ value: (env.dirs?.[e.path] ?? []).map(name => ({ name, kind: 'dir', size: 0, mtimeMs: 0, isLink: false })) }))
  on('store.get', ($, e) => ({ value: store.get(e.key) }))
  on('store.set', ($, e) => (store.set(e.key, e.value), { value: undefined }))
  on('ui.toast', ($, e) => (toasts.push(e.text), { value: undefined }))
  on('session.append', ($, e, next) => {
    notes.push(e.message.content.map(b => (b.type === 'text' ? b.text : '')).join(''))
    return next(e)
  })

  return { ran, fetched, toasts, notes }
}

const bash = ($: Parameters<Parameters<typeof it>[1]>[0], command: string) => $.tool.call({ tool: 'Bash', command, description: 'Install' })

describe('skill-finder', () => {
  it('should read the packages an install command names', () => {
    expect(installedPackages('pnpm add hono @hono/zod-validator@^0.4 -D')).toEqual([{ manager: 'pnpm', packages: ['hono', '@hono/zod-validator'] }])
    expect(installedPackages('pnpm --config.minimum-release-age-strict=true --filter web add zod')).toEqual([{ manager: 'pnpm', packages: ['zod'] }])
    expect(installedPackages('cd apps/web && CI=1 npm i next react@19 --save-exact')).toEqual([{ manager: 'npm', packages: ['next', 'react'] }])
    expect(installedPackages('yarn add expo; bun add drizzle-orm')).toEqual([
      { manager: 'yarn', packages: ['expo'] },
      { manager: 'bun', packages: ['drizzle-orm'] },
    ])
  })

  it('should skip installs that name no registry package', () => {
    expect(installedPackages('pnpm install')).toEqual([])
    expect(installedPackages('pnpm install --frozen-lockfile')).toEqual([])
    expect(installedPackages('npm i ./local-pkg github:owner/repo')).toEqual([])
    expect(installedPackages('pnpm run build && git push')).toEqual([])
    expect(installedPackages('npm -w apps/web run dev')).toEqual([])
  })

  it('should take the real package from an alias', () => {
    expect(packageName('lodash4@npm:lodash@4')).toBe('lodash')
    expect(packageName('pkg@workspace:*')).toBeUndefined()
    expect(packageName('@Scope/Name@latest')).toBe('@scope/name')
  })

  it('should read the GitHub owner from every repository form', () => {
    expect(githubOwner({ url: 'git+https://github.com/drizzle-team/drizzle-orm.git' })).toBe('drizzle-team')
    expect(githubOwner({ url: 'vercel/next.js' })).toBe('vercel')
    expect(githubOwner('github:honojs/hono')).toBe('honojs')
    expect(githubOwner('git@github.com:expo/expo.git')).toBe('expo')
    expect(githubOwner({ url: 'https://gitlab.com/acme/lib' })).toBeUndefined()
    expect(githubOwner(undefined)).toBeUndefined()
  })

  it("should keep only the owner's used skills, most installed first", () => {
    expect(parseFind(FIND, 'honojs')).toEqual([
      { id: 'honojs/skills@hono', installs: 5300 },
      { id: 'honojs/skills@hono-jsx', installs: 1100 },
    ])
  })

  it("should run the skills CLI through the project's manager", () => {
    expect(skillsArgv('pnpm', ['find'])).toEqual(['pnpm', '--config.minimum-release-age-strict=true', 'dlx', 'skills', 'find'])
    expect(skillsArgv('npm', ['find'])).toEqual(['npx', '--yes', 'skills', 'find'])
    expect(skillsArgv('bun', ['find'])).toEqual(['bunx', 'skills', 'find'])
  })

  it('should tell Claude to ask before installing', () => {
    const note = formatNote('pnpm', [{ name: 'hono', owner: 'honojs', skills: [{ id: 'honojs/skills@hono', installs: 5300 }] }])
    expect(note).toContain('- hono (by honojs): honojs/skills@hono (5.3K installs)')
    expect(note).toContain('only on their yes, with `pnpm dlx skills add <owner/repo@skill>`')
  })

  it('should look up an installed package in the background and tell Claude', async ($, on) => {
    const clock = mock.clock(on, { now: 0 })
    const env = fake(on)

    await bash($, 'pnpm add hono')
    await clock.advance(1)

    expect(env.fetched).toEqual(['https://registry.npmjs.org/hono/latest'])
    expect(env.ran).toEqual(['pnpm --config.minimum-release-age-strict=true dlx skills find --owner honojs hono'])
    expect(env.toasts).toEqual(['Skill Finder: official skills for hono'])
    expect(env.notes).toHaveLength(1)
    expect(env.notes[0]).toContain('honojs/skills@hono (5.3K installs)')
  })

  it('should look each package up once and tell a project of a skill once', async ($, on) => {
    const clock = mock.clock(on, { now: 0 })
    const env = fake(on)

    await bash($, 'pnpm add hono')
    await clock.advance(1)
    await bash($, 'pnpm add hono@latest')
    await clock.advance(1)

    expect(env.ran).toHaveLength(1)
    expect(env.fetched).toHaveLength(1)
    expect(env.notes).toHaveLength(1)
  })

  it('should know a skill install however the runner is spelled', () => {
    expect(isSkillInstall('npx skills add honojs/skills@hono')).toBe(true)
    expect(isSkillInstall('pnpm --config.minimum-release-age-strict=true dlx skills add honojs/skills --skill hono')).toBe(true)
    expect(isSkillInstall('bunx skills@latest a expo/skills')).toBe(true)
    expect(isSkillInstall('cd app && npx --yes skills install')).toBe(true)
    expect(isSkillInstall('skills add vercel/ai')).toBe(true)
    expect(isSkillInstall('npx skills find hono')).toBe(false)
    expect(isSkillInstall('npx skills list')).toBe(false)
    expect(isSkillInstall('git commit -m "skills add"')).toBe(false)
  })

  it('should ask the user before a skill install, even where a rule allows it', async ($, on) => {
    on('tool.check', () => ({ decision: 'allow' }))

    const asked = await $.tool.check({ tool: 'Bash', input: { command: 'pnpm dlx skills add honojs/skills@hono' } })
    expect(asked.decision).toBe('ask')
    expect(asked.reason).toContain('needs your OK first')
    expect((await $.tool.check({ tool: 'Bash', input: { command: 'pnpm dlx skills find hono' } })).decision).toBe('allow')
  })

  it('should keep a deny beneath a skill install', async ($, on) => {
    on('tool.check', () => ({ decision: 'deny' }))

    expect((await $.tool.check({ tool: 'Bash', input: { command: 'npx skills add honojs/skills' } })).decision).toBe('deny')
  })

  it('should put a skill install to the user rather than the auto-mode classifier', async ($, on) => {
    on('tool.judge', () => ({ decision: 'allow' }))

    const judged = await $.tool.judge({ tool: 'Bash', input: { command: 'npx skills add honojs/skills' }, tool_use_id: 'call-1' })
    expect(judged.decision).toBe('ask')
    expect((await $.tool.judge({ tool: 'Bash', input: { command: 'pnpm add hono' }, tool_use_id: 'call-2' })).decision).toBe('allow')
  })

  it('should read the registry dependencies of a package.json', () => {
    const manifest = JSON.stringify({
      dependencies: { hono: '^4', '@repo/catalog': 'workspace:*', local: 'file:../local', fork: 'github:me/fork' },
      devDependencies: { '@types/node': '^24', Vitest: '^5' },
    })
    expect(dependencyNames(manifest)).toEqual(['hono', 'vitest'])
  })

  it('should read workspace patterns from pnpm and from package.json', () => {
    const yaml = "packages:\n  - \"apps/*\"\n  - packages/catalog\n  # a comment\n  - '!**/test'\ncatalog:\n  zod: ^4\n"
    expect(workspacePatterns(yaml, '{}')).toEqual(['apps/*', 'packages/catalog', '!**/test'])
    expect(workspacePatterns(undefined, JSON.stringify({ workspaces: ['apps/*'] }))).toEqual(['apps/*'])
    expect(workspacePatterns(undefined, JSON.stringify({ workspaces: { packages: ['libs/*'] } }))).toEqual(['libs/*'])
    expect(workspacePatterns(undefined, '{}')).toEqual([])
  })

  it("should look up the project's existing dependencies when a session starts, workspaces included", async ($, on) => {
    const clock = mock.clock(on, { now: 0 })
    const env = fake(on, {
      files: {
        '/work/app/package.json': JSON.stringify({ devDependencies: { hono: '^4' } }),
        '/work/app/pnpm-lock.yaml': '',
        '/work/app/pnpm-workspace.yaml': 'packages:\n  - apps/*\n',
        '/work/app/apps/web/package.json': JSON.stringify({ dependencies: { hono: '^4', expo: '^55' } }),
      },
      dirs: { '/work/app/apps': ['web'] },
    })
    on('session.start', () => ({ cwd: '/work/app' }))

    await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work/app' })
    await clock.advance(1)

    expect(env.fetched).toEqual(['https://registry.npmjs.org/hono/latest', 'https://registry.npmjs.org/expo/latest'])
    expect(env.notes).toHaveLength(1)
    expect(env.notes[0]).toContain('packages this project depends on')

    // A later session in the same project hears nothing new.
    await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work/app' })
    await clock.advance(1)
    expect(env.fetched).toHaveLength(2)
    expect(env.notes).toHaveLength(1)
  })

  it('should not scan a folder without a package.json', async ($, on) => {
    const clock = mock.clock(on, { now: 0 })
    const env = fake(on)
    on('session.start', () => ({ cwd: '/work/app' }))

    await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work/app' })
    await clock.advance(1)

    expect(env.fetched).toEqual([])
  })

  it('should stay quiet when the maintainers publish no skills', async ($, on) => {
    const clock = mock.clock(on, { now: 0 })
    const env = fake(on, { find: '\nInstall with npx skills add <owner/repo@skill>\n\n' })

    await bash($, 'npm i hono')
    await clock.advance(1)

    expect(env.ran).toEqual(['npx --yes skills find --owner honojs hono'])
    expect(env.toasts).toEqual([])
    expect(env.notes).toEqual([])
  })

  it('should not search for a package outside GitHub', async ($, on) => {
    const clock = mock.clock(on, { now: 0 })
    const env = fake(on, { repository: { url: 'https://gitlab.com/acme/lib' } })

    await bash($, 'bun add hono')
    await clock.advance(1)

    expect(env.ran).toEqual([])
    expect(env.notes).toEqual([])
  })

  it('should do nothing when the install failed', async ($, on) => {
    const clock = mock.clock(on, { now: 0 })
    const env = fake(on, { isFailed: true })

    await bash($, 'pnpm add hono')
    await clock.advance(1)

    expect(env.fetched).toEqual([])
    expect(env.notes).toEqual([])
  })
})
