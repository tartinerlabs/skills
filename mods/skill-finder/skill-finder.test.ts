import { describe, expect, mock, test as it } from 'claude-code/testing'

import {
  cargoDependencies,
  formatNote,
  githubOwner,
  githubRepo,
  goDependencies,
  installedPackages,
  isSkillInstall,
  npmDependencies,
  npmName,
  parseFind,
  pypiName,
  pythonDependencies,
  skillsArgv,
  swiftDependencies,
  workspacePatterns,
} from './hooks/register'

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
}

/** Stands in for Bash, the registries, the skills CLI, the file system, the store, toasts and the transcript. */
function fake(on: Parameters<Parameters<typeof it>[1]>[1], env: Env = {}) {
  const ran: string[] = []
  const fetched: string[] = []
  const agents: (string | undefined)[] = []
  const reads: string[] = []
  const toasts: string[] = []
  const notes: string[] = []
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
  on('session.append', ($, e, next) => {
    notes.push(e.message.content.map(b => (b.type === 'text' ? b.text : '')).join(''))
    return next(e)
  })

  /** Rewrites a file as a dependency change would. */
  const change = (path: string, text: string) => {
    files[path] = text
    mtimes[path] = (mtimes[path] ?? 1) + 1
  }

  return { ran, fetched, agents, reads, toasts, notes, change }
}

type Test$ = Parameters<Parameters<typeof it>[1]>[0]
const bash = ($: Test$, command: string) => $.tool.call({ tool: 'Bash', command, description: 'Install' })
const start = ($: Test$) => $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work/app' })

describe('skill-finder', () => {
  describe('install commands', () => {
    it('should read the packages a JavaScript install names', () => {
      expect(installedPackages('pnpm add hono @hono/zod-validator@^0.4 -D')).toEqual([{ ecosystem: 'npm', manager: 'pnpm', names: ['hono', '@hono/zod-validator'] }])
      expect(installedPackages('pnpm --config.minimum-release-age-strict=true --filter web add zod')).toEqual([{ ecosystem: 'npm', manager: 'pnpm', names: ['zod'] }])
      expect(installedPackages('cd apps/web && CI=1 npm i next react@19 --save-exact')).toEqual([{ ecosystem: 'npm', manager: 'npm', names: ['next', 'react'] }])
      expect(installedPackages('yarn add expo; bun add drizzle-orm')).toEqual([
        { ecosystem: 'npm', manager: 'yarn', names: ['expo'] },
        { ecosystem: 'npm', manager: 'bun', names: ['drizzle-orm'] },
      ])
    })

    it('should read the packages a Python install names, through every installer', () => {
      expect(installedPackages("uv add fastapi 'pydantic[email]>=2'")).toEqual([{ ecosystem: 'pypi', names: ['fastapi', 'pydantic'] }])
      expect(installedPackages('pip install -r requirements.txt Requests')).toEqual([{ ecosystem: 'pypi', names: ['requests'] }])
      expect(installedPackages('python3 -m pip install Django==5.1')).toEqual([{ ecosystem: 'pypi', names: ['django'] }])
      expect(installedPackages('uv pip install rich && poetry add httpx --group dev')).toEqual([
        { ecosystem: 'pypi', names: ['rich'] },
        { ecosystem: 'pypi', names: ['httpx'] },
      ])
    })

    it('should read Go, Rust and Swift installs', () => {
      expect(installedPackages('go get -u github.com/gofiber/fiber/v3@latest')).toEqual([{ ecosystem: 'go', names: ['github.com/gofiber/fiber/v3'] }])
      expect(installedPackages('cargo add serde@1 tokio -F full')).toEqual([{ ecosystem: 'crates', names: ['serde', 'tokio'] }])
      expect(installedPackages('swift package add-dependency https://github.com/apple/swift-argument-parser.git --from 1.5.0')).toEqual([
        { ecosystem: 'swift', names: ['github.com/apple/swift-argument-parser'] },
      ])
    })

    it('should skip installs that name no registry package', () => {
      expect(installedPackages('pnpm install')).toEqual([])
      expect(installedPackages('pnpm install --frozen-lockfile')).toEqual([])
      expect(installedPackages('npm i ./local-pkg github:owner/repo')).toEqual([])
      expect(installedPackages('pnpm run build && git push')).toEqual([])
      expect(installedPackages('npm -w apps/web run dev')).toEqual([])
      expect(installedPackages('pip install -e . && uv sync')).toEqual([])
      expect(installedPackages('cargo add mylib --path ../mylib')).toEqual([])
      expect(installedPackages('go install golang.org/x/tools/gopls@latest')).toEqual([])
    })
  })

  describe('names and owners', () => {
    it('should take the real npm package from an alias', () => {
      expect(npmName('lodash4@npm:lodash@4')).toBe('lodash')
      expect(npmName('pkg@workspace:*')).toBeUndefined()
      expect(npmName('@Scope/Name@latest')).toBe('@scope/name')
    })

    it('should normalise PyPI names and leave out paths and URLs', () => {
      expect(pypiName('Pydantic_Core[email]>=2 ; python_version > "3.9"')).toBe('pydantic-core')
      expect(pypiName('zope.interface~=6')).toBe('zope-interface')
      expect(pypiName('./local')).toBeUndefined()
      expect(pypiName('pkg @ https://example.com/pkg.zip')).toBeUndefined()
    })

    it('should read the GitHub owner from every repository form', () => {
      expect(githubOwner({ url: 'git+https://github.com/drizzle-team/drizzle-orm.git' })).toBe('drizzle-team')
      expect(githubOwner({ url: 'vercel/next.js' })).toBe('vercel')
      expect(githubOwner('github:honojs/hono')).toBe('honojs')
      expect(githubOwner('git@github.com:expo/expo.git')).toBe('expo')
      expect(githubOwner({ url: 'https://gitlab.com/acme/lib' })).toBeUndefined()
      expect(githubOwner(undefined)).toBeUndefined()
    })

    it('should not take a sponsors page or an organisation page for a repository', () => {
      expect(githubRepo('https://github.com/sponsors/samuelcolvin')).toBeUndefined()
      expect(githubRepo('https://github.com/pydantic')).toBeUndefined()
      expect(githubRepo('https://github.com/pydantic/pydantic/tree/main/pydantic-core')).toEqual({ owner: 'pydantic', repo: 'pydantic' })
    })
  })

  describe('manifests', () => {
    it('should read the registry dependencies of a package.json', () => {
      const manifest = JSON.stringify({
        dependencies: { hono: '^4', '@repo/catalog': 'workspace:*', local: 'file:../local', fork: 'github:me/fork' },
        devDependencies: { '@types/node': '^24', Vitest: '^5' },
      })
      expect(npmDependencies(manifest)).toEqual(['hono', 'vitest'])
    })

    it('should read workspace patterns from pnpm and from package.json', () => {
      const yaml = "packages:\n  - \"apps/*\"\n  - packages/catalog\n  # a comment\n  - '!**/test'\ncatalog:\n  zod: ^4\n"
      expect(workspacePatterns(yaml, '{}')).toEqual(['apps/*', 'packages/catalog', '!**/test'])
      expect(workspacePatterns(undefined, JSON.stringify({ workspaces: ['apps/*'] }))).toEqual(['apps/*'])
      expect(workspacePatterns(undefined, JSON.stringify({ workspaces: { packages: ['libs/*'] } }))).toEqual(['libs/*'])
      expect(workspacePatterns(undefined, '{}')).toEqual([])
    })

    it('should read Python dependencies from pyproject.toml and requirements.txt', () => {
      const pyproject = [
        '[project]',
        'name = "app"',
        'dependencies = [',
        '  "fastapi[standard]>=0.115",',
        '  "httpx",',
        ']',
        '',
        '[dependency-groups]',
        'dev = ["pytest>=8", "ruff"]',
        '',
        '[tool.poetry.dependencies]',
        'python = "^3.12"',
        'Django = "^5"',
        'mylib = { path = "../mylib" }',
      ].join('\n')
      const requirements = '# pinned\nrequests==2.32 # http\n-r base.txt\n\nrich\n'
      expect(pythonDependencies(pyproject, requirements)).toEqual(['fastapi', 'httpx', 'pytest', 'ruff', 'django', 'requests', 'rich'])
    })

    it('should read the direct requirements of a go.mod', () => {
      const gomod = [
        'module example.com/app',
        '',
        'go 1.24',
        '',
        'require github.com/gofiber/fiber/v3 v3.0.0',
        '',
        'require (',
        '\tgithub.com/spf13/cobra v1.9.1',
        '\tgolang.org/x/sync v0.10.0 // indirect',
        ')',
      ].join('\n')
      expect(goDependencies(gomod)).toEqual(['github.com/gofiber/fiber/v3', 'github.com/spf13/cobra'])
    })

    it('should read the crates.io dependencies of a Cargo.toml', () => {
      const cargo = [
        '[package]',
        'name = "app"',
        '',
        '[dependencies]',
        'serde = { version = "1", features = ["derive"] }',
        'tokio.workspace = true',
        'mylib = { path = "../mylib" }',
        '',
        '[dev-dependencies]',
        'insta = "1"',
        '',
        '[target.\'cfg(unix)\'.dependencies]',
        'nix = "0.29"',
        '',
        '[dependencies.axum]',
        'version = "0.8"',
      ].join('\n')
      expect(cargoDependencies(cargo)).toEqual(['serde', 'tokio', 'insta', 'nix', 'axum'])
    })

    it('should read the GitHub packages of a Package.swift', () => {
      const manifest = [
        'dependencies: [',
        '  .package(url: "https://github.com/apple/swift-argument-parser.git", from: "1.5.0"),',
        '  .package(name: "Vapor", url: "https://github.com/vapor/vapor", from: "4.0.0"),',
        '  .package(url: "https://gitlab.com/acme/kit.git", from: "1.0.0"),',
        '  .package(path: "../Local"),',
        ']',
      ].join('\n')
      expect(swiftDependencies(manifest)).toEqual(['github.com/apple/swift-argument-parser', 'github.com/vapor/vapor'])
    })
  })

  describe('the skills CLI', () => {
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
      expect(note).toContain('only on their yes, with `pnpm dlx skills add <owner/repo@skill>`')
    })
  })

  describe('asking before a skill install', () => {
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
