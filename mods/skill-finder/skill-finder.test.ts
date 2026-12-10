import { describe, expect, mock, test as it } from 'claude-code/testing'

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

type Env = {
  /** The repository URL every registry answers with. */
  repository?: string
  /** The skills.sh listing `skills find` prints, for every owner. */
  find?: string
  /** The status every registry answers with. */
  status?: number
  isFailed?: boolean
  files?: Record<string, string>
  dirs?: Record<string, string[]>
  /** The surfaces the session draws on; none (the default) is a -p run. */
  surfaces?: string[]
  /** What the user picks in the dialog, or undefined to dismiss it. */
  answer?: string
}

/** Stands in for Bash, the registries, the skills CLI, the file system, the store, toasts and the transcript. */
function fake(on: Parameters<Parameters<typeof it>[1]>[1], env: Env = {}) {
  const ran: string[] = []
  const fetched: string[] = []
  const agents: (string | undefined)[] = []
  const reads: string[] = []
  const toasts: string[] = []
  const notes: string[] = []
  const questions: { question: string; options: string[] }[] = []
  const files = env.files ?? {}
  const mtimes: Record<string, number> = {}
  const repository = env.repository ?? 'git+https://github.com/honojs/hono.git'

  on('tool.call', { tool: 'Bash' }, () =>
    env.isFailed
      ? { result: { stdout: '', stderr: 'ERR_PNPM_FETCH_404', interrupted: false }, text: 'ERR_PNPM_FETCH_404', isError: true }
      : { result: { stdout: '', stderr: '', interrupted: false }, text: '' },
  )
  on('http.fetch', ($, e) => {
    fetched.push(e.url)
    agents.push(e.init?.headers?.['User-Agent'])
    const body = e.url.startsWith('https://pypi.org/')
      ? { info: { project_urls: { Funding: 'https://github.com/sponsors/someone', Source: repository } } }
      : e.url.startsWith('https://crates.io/')
        ? { crate: { repository } }
        : { repository: { type: 'git', url: repository } }
    const status = env.status ?? 200
    return { value: { status, ok: status === 200, headers: {}, text: JSON.stringify(body) } }
  })
  on('process.run', ($, e) => {
    if (e.argv[1] !== '--version') ran.push(e.argv.join(' '))
    return ok(env.find ?? FIND)
  })
  const store = new Map<string, unknown>()
  on('store.get', ($, e) => ({ value: store.get(e.key) }))
  on('store.set', ($, e) => (store.set(e.key, e.value), { value: undefined }))
  on('session.start', () => ({ cwd: '/work/app' }))
  on('session.cwd', () => ({ value: '/work/app' }))
  on('fs.exists', ($, e) => ({ value: e.path in files }))
  on('fs.stat', ($, e) =>
    e.path in files ? { value: { kind: 'file', size: files[e.path]!.length, mtimeMs: mtimes[e.path] ?? 1, isLink: false } } : { deny: 'ENOENT' },
  )
  on('fs.read', ($, e) => (reads.push(e.path), e.path in files ? { value: files[e.path]! } : { deny: 'ENOENT' }))
  on('fs.list', ($, e) => ({ value: (env.dirs?.[e.path] ?? []).map(name => ({ name, kind: 'dir', size: 0, mtimeMs: 0, isLink: false })) }))
  on('ui.toast', ($, e) => (toasts.push(e.text), { value: undefined }))
  if (env.surfaces) on('session.surfaces', () => ({ value: env.surfaces as never }))
  on('tool.call', { tool: 'AskUserQuestion' }, ($, e) => {
    const [q] = e.questions as { question: string; header: string; options: { label: string }[]; multiSelect: boolean }[]
    questions.push({ question: q!.question, options: q!.options.map(o => o.label) })
    if (env.answer === undefined) return { deny: 'dismissed' }
    return { result: { questions: e.questions, answers: { [q!.question]: env.answer } }, text: env.answer } as never
  })
  on('session.append', ($, e, next) => {
    notes.push(e.message.content.map(b => (b.type === 'text' ? b.text : '')).join(''))
    return next(e)
  })

  /** Rewrites a file as a dependency change would. */
  const change = (path: string, text: string) => {
    files[path] = text
    mtimes[path] = (mtimes[path] ?? 1) + 1
  }

  return { ran, fetched, agents, reads, toasts, notes, questions, change }
}

type Test$ = Parameters<Parameters<typeof it>[1]>[0]
const bash = ($: Test$, command: string) => $.tool.call({ tool: 'Bash', command, description: 'Install' })
const start = ($: Test$) => $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work/app' })

describe('skill-finder', () => {
  describe('asking before a skill install', () => {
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
  })

  describe('asking in the dialog', () => {
    it('should ask which skills to install and install the ones picked', async ($, on) => {
      const clock = mock.clock(on, { now: 0 })
      const env = fake(on, { surfaces: ['desktop'], answer: 'hono (5.3K installs)' })

      await bash($, 'pnpm add hono')
      await clock.advance(1)

      expect(env.questions).toEqual([
        { question: "Install honojs's official skills for hono?", options: ['hono (5.3K installs)', 'hono-jsx (1.1K installs)', 'Not now'] },
      ])
      expect(env.ran).toContain('pnpm --config.minimum-release-age-strict=true dlx skills add honojs/skills@hono -a claude-code -y')
      expect(env.ran.some(r => r.includes('hono-jsx') && r.includes(' add '))).toBe(false)
      expect(env.toasts).toEqual(['Skill Finder: installed honojs/skills@hono'])
      expect(env.notes).toEqual([])
    })

    it('should install nothing on "Not now" or a dismissed dialog, and not ask again', async ($, on) => {
      const clock = mock.clock(on, { now: 0 })
      const env = fake(on, { surfaces: ['terminal'] })

      await bash($, 'pnpm add hono')
      await clock.advance(1)
      await bash($, 'pnpm add hono')
      await clock.advance(1)

      expect(env.questions).toHaveLength(1)
      expect(env.ran.some(r => r.includes(' add '))).toBe(false)
      expect(env.toasts).toEqual([])
      expect(env.notes).toEqual([])
    })
  })

  describe('after an install', () => {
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

    it('should trace a Python package through PyPI, past its funding link', async ($, on) => {
      const clock = mock.clock(on, { now: 0 })
      const env = fake(on, { repository: 'https://github.com/fastapi/fastapi', find: FIND.replaceAll('honojs', 'fastapi') })

      await bash($, 'uv add fastapi')
      await clock.advance(1)

      expect(env.fetched).toEqual(['https://pypi.org/pypi/fastapi/json'])
      expect(env.ran).toEqual(['pnpm --config.minimum-release-age-strict=true dlx skills find --owner fastapi fastapi'])
      expect(env.notes[0]).toContain('- fastapi (by fastapi)')
    })

    it('should read a Go module owner from its path, with no registry', async ($, on) => {
      const clock = mock.clock(on, { now: 0 })
      const env = fake(on, { find: '' })

      await bash($, 'go get github.com/gofiber/fiber/v3')
      await clock.advance(1)

      expect(env.fetched).toEqual([])
      expect(env.ran).toEqual(['pnpm --config.minimum-release-age-strict=true dlx skills find --owner gofiber fiber'])
    })

    it('should ask crates.io with a User-Agent that names the mod', async ($, on) => {
      const clock = mock.clock(on, { now: 0 })
      const env = fake(on, { repository: 'https://github.com/serde-rs/serde', find: '' })

      await bash($, 'cargo add serde')
      await clock.advance(1)

      expect(env.fetched).toEqual(['https://crates.io/api/v1/crates/serde'])
      expect(env.agents[0]).toContain('skill-finder')
      expect(env.ran).toEqual(['pnpm --config.minimum-release-age-strict=true dlx skills find --owner serde-rs serde'])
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
      const env = fake(on, { repository: 'https://gitlab.com/acme/lib' })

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

  describe('when a session starts', () => {
    const JS_PROJECT = {
      '/work/app/package.json': JSON.stringify({ devDependencies: { hono: '^4' } }),
      '/work/app/pnpm-lock.yaml': 'lockfileVersion: 9',
      '/work/app/pnpm-workspace.yaml': 'packages:\n  - apps/*\n',
      '/work/app/apps/web/package.json': JSON.stringify({ dependencies: { hono: '^4', expo: '^55' } }),
    }

    it("should look up the project's existing dependencies, workspaces included", async ($, on) => {
      const clock = mock.clock(on, { now: 0 })
      const env = fake(on, { files: { ...JS_PROJECT }, dirs: { '/work/app/apps': ['web'] } })

      await start($)
      await clock.advance(1)

      expect(env.fetched).toEqual(['https://registry.npmjs.org/hono/latest', 'https://registry.npmjs.org/expo/latest'])
      expect(env.notes).toHaveLength(1)
      expect(env.notes[0]).toContain('packages this project depends on')
    })

    it('should only check the lockfile while it is unchanged', async ($, on) => {
      const clock = mock.clock(on, { now: 0 })
      const env = fake(on, { files: { ...JS_PROJECT }, dirs: { '/work/app/apps': ['web'] } })

      await start($)
      await clock.advance(1)
      const reads = env.reads.length
      await start($)
      await clock.advance(1)

      expect(env.reads).toHaveLength(reads)
      expect(env.fetched).toHaveLength(2)
      expect(env.notes).toHaveLength(1)
    })

    it('should scan again once the lockfile changes, looking up only the new packages', async ($, on) => {
      const clock = mock.clock(on, { now: 0 })
      const env = fake(on, { files: { ...JS_PROJECT }, dirs: { '/work/app/apps': ['web'] } })

      await start($)
      await clock.advance(1)
      env.change('/work/app/package.json', JSON.stringify({ devDependencies: { hono: '^4', zod: '^4' } }))
      env.change('/work/app/pnpm-lock.yaml', 'lockfileVersion: 9 # zod')
      await start($)
      await clock.advance(1)

      expect(env.fetched).toEqual(['https://registry.npmjs.org/hono/latest', 'https://registry.npmjs.org/expo/latest', 'https://registry.npmjs.org/zod/latest'])
    })

    it('should scan every ecosystem a project uses', async ($, on) => {
      const clock = mock.clock(on, { now: 0 })
      const env = fake(on, {
        find: '',
        files: {
          '/work/app/pyproject.toml': '[project]\ndependencies = ["fastapi"]\n',
          '/work/app/uv.lock': 'version = 1',
          '/work/app/go.mod': 'module example.com/app\n\nrequire github.com/spf13/cobra v1.9.1\n',
        },
      })

      await start($)
      await clock.advance(1)

      expect(env.fetched).toEqual(['https://pypi.org/pypi/fastapi/json'])
      expect(env.ran).toEqual([
        'pnpm --config.minimum-release-age-strict=true dlx skills find --owner honojs fastapi',
        'pnpm --config.minimum-release-age-strict=true dlx skills find --owner spf13 cobra',
      ])
    })

    it('should try again next session when a lookup failed', async ($, on) => {
      const clock = mock.clock(on, { now: 0 })
      const env = fake(on, { status: 503, files: { ...JS_PROJECT }, dirs: { '/work/app/apps': ['web'] } })

      await start($)
      await clock.advance(1)
      await start($)
      await clock.advance(1)

      expect(env.fetched).toHaveLength(4)
    })

    it('should read the members of a Cargo workspace, without the crates they share by path', async ($, on) => {
      const clock = mock.clock(on, { now: 0 })
      const env = fake(on, {
        find: '',
        repository: 'https://github.com/serde-rs/serde',
        files: {
          '/work/app/Cargo.toml': '[workspace]\nmembers = ["crates/*", "./tools/cli"]\nexclude = ["crates/legacy"]\n\n[workspace.dependencies]\nserde = "1"\n',
          '/work/app/Cargo.lock': 'version = 4',
          '/work/app/crates/core/Cargo.toml': '[dependencies]\nserde.workspace = true\nthiserror = "2"\n',
          '/work/app/crates/legacy/Cargo.toml': '[dependencies]\nold-crate = "0.1"\n',
          '/work/app/tools/cli/Cargo.toml': '[dependencies]\nclap = "4"\ncore = { path = "../../crates/core" }\n',
        },
        dirs: { '/work/app/crates': ['core', 'legacy'] },
      })

      await start($)
      await clock.advance(1)

      expect(env.fetched).toEqual([
        'https://crates.io/api/v1/crates/serde',
        'https://crates.io/api/v1/crates/thiserror',
        'https://crates.io/api/v1/crates/clap',
      ])
    })

    it('should read the members of a uv workspace, without the members themselves', async ($, on) => {
      const clock = mock.clock(on, { now: 0 })
      const env = fake(on, {
        find: '',
        files: {
          '/work/app/pyproject.toml':
            '[project]\nname = "app"\ndependencies = ["app-core", "fastapi"]\n\n[tool.uv.workspace]\nmembers = ["packages/*"]\n\n[tool.uv.sources]\napp-core = { workspace = true }\n',
          '/work/app/uv.lock': 'version = 1',
          '/work/app/packages/core/pyproject.toml': '[project]\nname = "App_Core"\ndependencies = ["pydantic>=2"]\n',
        },
        dirs: { '/work/app/packages': ['core'] },
      })

      await start($)
      await clock.advance(1)

      expect(env.fetched).toEqual(['https://pypi.org/pypi/fastapi/json', 'https://pypi.org/pypi/pydantic/json'])
    })

    it('should not scan a folder with no manifest it knows', async ($, on) => {
      const clock = mock.clock(on, { now: 0 })
      const env = fake(on)

      await start($)
      await clock.advance(1)

      expect(env.fetched).toEqual([])
      expect(env.ran).toEqual([])
    })
  })
})
