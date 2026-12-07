import { describe, expect, test as it } from 'claude-code/testing'
import { gatesOf } from './hooks/gates'
import { lockfileOf } from './hooks/lockfiles'
import { commitsOf } from './hooks/register'

describe('gatesOf, lockfileOf and commitsOf', () => {
  it('should know the guarded files by name', () => {
    expect(gatesOf('/repo/pnpm-workspace.yaml').length).toBeGreaterThan(0)
    expect(gatesOf('/Users/me/.config/pnpm/config.yaml').length).toBeGreaterThan(0)
    expect(gatesOf('/repo/config.yaml')).toEqual([])
    expect(gatesOf('apps/api/pyproject.toml').length).toBeGreaterThan(0)
    expect(gatesOf('apps/web/package.json').length).toBeGreaterThan(0)
    expect(lockfileOf('/repo/pnpm-lock.yaml')).toBe('pnpm')
    expect(lockfileOf('/repo/uv.lock')).toBe('uv')
    expect(lockfileOf('/repo/Pipfile')).toBeUndefined()
  })

  it('should read each commit, whether it takes every tracked change and where it runs', () => {
    expect(commitsOf('git commit -m "x"')).toEqual([{ all: false }])
    expect(commitsOf('git commit -am "x"')).toEqual([{ all: true }])
    expect(commitsOf('git commit --amend')).toEqual([{ all: false }])
    expect(commitsOf('git push')).toEqual([])
    expect(commitsOf('cd /tmp/repo && git add . && git commit -m "x"')).toEqual([{ all: false, cwd: '/tmp/repo' }])
    expect(commitsOf('cd apps && cd web && git commit -m "x"')).toEqual([{ all: false, cwd: 'apps/web' }])
    expect(commitsOf('git -C /tmp/repo commit -m "x"')).toEqual([{ all: false, cwd: '/tmp/repo' }])
  })
})

describe('the hooks', () => {
  const workspace = 'catalog:\n  zod: 4.6.6\n\nsavePrefix: ""\n'

  it('should stop an Edit that adds an exclude', async ($, on) => {
    on('fs.read', () => ({ value: workspace }))
    on('tool.call', () => ({ result: {} }))

    const ran = await $.tool.call({
      tool: 'Edit',
      file_path: '/repo/pnpm-workspace.yaml',
      old_string: 'savePrefix: ""',
      new_string: 'minimumReleaseAgeExclude:\n  - react@19.1.0\n\nsavePrefix: ""',
    })

    expect(ran.deny).toContain('adds react@19.1.0 to minimumReleaseAgeExclude')
  })

  it('should let an Edit that tightens the gate through', async ($, on) => {
    on('fs.read', () => ({ value: workspace }))
    on('tool.call', () => ({ result: {} }))

    const ran = await $.tool.call({
      tool: 'Edit',
      file_path: '/repo/pnpm-workspace.yaml',
      old_string: 'savePrefix: ""',
      new_string: 'minimumReleaseAgeStrict: true\n\nsavePrefix: ""',
    })

    expect(ran.deny).toBeUndefined()
  })

  it('should stop a hand edit to a lockfile', async ($, on) => {
    on('tool.call', () => ({ result: {} }))

    const ran = await $.tool.call({ tool: 'Write', file_path: '/repo/pnpm-lock.yaml', content: 'lockfileVersion: 9.0\n' })

    expect(ran.deny).toBe("package-manager: pnpm-lock.yaml is pnpm's lockfile. Change the manifest and run pnpm to rewrite it, rather than editing it by hand.")
  })

  it('should stop a commit that carries an override, wherever it runs', async ($, on) => {
    const before = JSON.stringify({ name: 'web' })
    const git: Record<string, string> = {
      'rev-parse --show-toplevel': '/repo\n',
      'diff --cached --name-only': 'apps/web/package.json\n',
      'show HEAD:apps/web/package.json': before,
      'show :apps/web/package.json': JSON.stringify({ name: 'web', overrides: { lodash: '4.17.21' } }),
    }

    on('process.run', (_, e) => ({
      value: { exitCode: 0, stdout: e.init?.cwd === '/repo' ? (git[e.argv.slice(1).join(' ')] ?? '') : '', stderr: '' },
    }))
    on('tool.call', () => ({ result: {} }))

    const ran = await $.tool.call({ tool: 'Bash', command: 'cd /repo && git add -A && git commit -m "chore: pin lodash"' })

    expect(ran.deny).toContain('apps/web/package.json adds lodash=4.17.21 to overrides')
  })

  it('should hand back the command the project manager runs, exec for an installed tool', async ($, on) => {
    on('session.cwd', () => ({ value: '/repo/apps/web' }))
    on('fs.list', (_, e) => ({ value: e.path === '/repo' ? [{ name: 'pnpm-lock.yaml' }, { name: '.git' }] : [] }))
    on('fs.exists', (_, e) => ({ value: e.path === '/repo/node_modules/.bin/tsc' || e.path === '/repo/.git' }))
    on('fs.read', () => ({ value: '' }))
    on('tool.call', () => ({ result: {} }))

    expect((await $.tool.call({ tool: 'Bash', command: 'npx tsc --noEmit -p "tsconfig app.json"' })).deny).toBe(
      'package-manager: this project uses pnpm (pnpm-lock.yaml), not npx. Run `pnpm exec tsc --noEmit -p "tsconfig app.json"` instead.',
    )
    expect((await $.tool.call({ tool: 'Bash', command: 'npx create-vite app' })).deny).toBe(
      'package-manager: this project uses pnpm (pnpm-lock.yaml), not npx. Run `pnpm dlx create-vite app` instead.',
    )
  })

  it('should read the project from the directory a command moves to', async ($, on) => {
    on('session.cwd', () => ({ value: '/home' }))
    on('fs.list', (_, e) => ({ value: e.path === '/work/app' ? [{ name: 'pnpm-lock.yaml' }, { name: '.git' }] : [] }))
    on('fs.exists', (_, e) => ({ value: e.path === '/work/app/node_modules/.bin/tsc' || e.path === '/work/app/.git' }))
    on('fs.read', () => ({ value: '' }))
    on('tool.call', () => ({ result: {} }))

    expect((await $.tool.call({ tool: 'Bash', command: 'npx tsc' })).deny).toBeUndefined()
    expect((await $.tool.call({ tool: 'Bash', command: 'cd /work/app && npx tsc' })).deny).toBe(
      'package-manager: this project uses pnpm (pnpm-lock.yaml), not npx. Run `pnpm exec tsc` instead.',
    )
  })


  it('should stop pnpm installs until the release-age gate is strict', async ($, on) => {
    const files: Record<string, string> = { '/plain/pnpm-workspace.yaml': 'packages:\n  - apps/*\n', '/gated/pnpm-workspace.yaml': 'minimumReleaseAge: 4320\n' }

    on('session.cwd', () => ({ value: '/plain/apps/web' }))
    on('fs.list', (_, e) => ({
      value: ['/plain', '/gated'].includes(e.path) ? [{ name: 'pnpm-lock.yaml' }, { name: 'pnpm-workspace.yaml' }, { name: '.git' }] : [],
    }))
    on('fs.read', (_, e) => ({ value: files[e.path] ?? '' }))
    on('tool.call', () => ({ result: {} }))

    expect((await $.tool.call({ tool: 'Bash', command: 'pnpm add react' })).deny).toContain(
      'Run `pnpm --config.minimum-release-age-strict=true add react` instead.',
    )
    expect((await $.tool.call({ tool: 'Bash', command: 'pnpm --config.minimum-release-age-strict=true add react' })).deny).toBeUndefined()
    expect((await $.tool.call({ tool: 'Bash', command: 'pnpm run build' })).deny).toBeUndefined()
    expect((await $.tool.call({ tool: 'Bash', command: 'cd /gated && pnpm update' })).deny).toBeUndefined()
    expect((await $.tool.call({ tool: 'Bash', command: 'cd /gated && pnpm add -g tsx' })).deny).toContain('strict release-age mode')
  })

  it('should ask the user before a global install, even where a rule allows it', async ($, on) => {
    on('tool.check', () => ({ decision: 'allow' }))

    const asked = await $.tool.check({ tool: 'Bash', input: { command: 'npm i -g typescript' } })

    expect(asked.decision).toBe('ask')
    expect(asked.reason).toContain('`npm i -g typescript` installs globally')
  })

  it('should keep a deny beneath and leave other commands to the rules', async ($, on) => {
    on('tool.check', (_, e) => ({ decision: (e.input as { command: string }).command.includes('-g') ? 'deny' : 'allow' }))

    expect((await $.tool.check({ tool: 'Bash', input: { command: 'npm i -g typescript' } })).decision).toBe('deny')
    expect((await $.tool.check({ tool: 'Bash', input: { command: 'pnpm install' } })).decision).toBe('allow')
  })

  it('should stop a global install with another manager than the preferred one, in any project', { options: { globalManager: 'pnpm' } }, async ($, on) => {
    on('session.cwd', () => ({ value: '/work/app' }))
    on('fs.list', (_, e) => ({ value: e.path === '/work/app' ? [{ name: 'package-lock.json' }, { name: '.git' }] : [] }))
    on('fs.read', () => ({ value: '' }))
    on('tool.call', () => ({ result: {} }))

    expect((await $.tool.call({ tool: 'Bash', command: 'npm i -g typescript' })).deny).toBe(
      'package-manager: global installs here use pnpm, not npm. Run `pnpm --config.minimum-release-age-strict=true add -g typescript` instead.',
    )
    expect((await $.tool.call({ tool: 'Bash', command: 'pnpm --config.minimum-release-age-strict=true add -g typescript' })).deny).toBeUndefined()
  })

  it('should put a global install to the user rather than the auto-mode classifier', async ($, on) => {
    on('tool.judge', () => ({ decision: 'allow' }))

    const judged = await $.tool.judge({ tool: 'Bash', input: { command: 'npm i -g typescript' }, tool_use_id: 'call-1' })

    expect(judged.decision).toBe('ask')
    expect(judged.reason).toContain('`npm i -g typescript` installs globally')
    expect((await $.tool.judge({ tool: 'Bash', input: { command: 'pnpm install' }, tool_use_id: 'call-2' })).decision).toBe('allow')
  })
})
