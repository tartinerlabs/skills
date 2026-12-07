import { describe, expect, test as it } from 'claude-code/testing'
import { equivalent, reason } from './hooks/equivalents'

describe('reason', () => {
  it('should name the manager, where it came from and how it runs one-off tools', () => {
    expect(reason('npx', { ecosystem: 'node', manager: 'pnpm', source: 'pnpm-lock.yaml' })).toBe(
      'package-manager: this project uses pnpm (pnpm-lock.yaml), not npx. Run the pnpm equivalent instead, with `pnpm dlx` for one-off tools.',
    )
    expect(reason('mvn', { ecosystem: 'jvm', manager: 'gradle', source: 'build.gradle' })).toBe(
      'package-manager: this project uses gradle (build.gradle), not mvn. Run the gradle equivalent instead.',
    )
  })
})

describe('equivalent', () => {
  const pnpm = (command: string, isLocal = false) => equivalent('node', 'pnpm', command.split(' '), () => isLocal)

  it('should translate installs, adds, removes and updates', () => {
    expect(pnpm('npm install')).toBe('pnpm install')
    expect(pnpm('npm ci')).toBe('pnpm install --frozen-lockfile')
    expect(pnpm('npm i zod --save-dev')).toBe('pnpm add zod -D')
    expect(pnpm('npm install react@19 -E')).toBe('pnpm add react@19 -E')
    expect(pnpm('yarn')).toBe('pnpm install')
    expect(pnpm('bun add -d vitest')).toBe('pnpm add -D vitest')
    expect(pnpm('npm uninstall lodash')).toBe('pnpm remove lodash')
    expect(pnpm('yarn up react')).toBe('pnpm update react')
    expect(equivalent('node', 'yarn', ['npm', 'ci'])).toBe('yarn install --immutable')
    expect(equivalent('node', 'bun', ['npm', 'i', '-D', 'vitest'])).toBe('bun add -d vitest')
  })

  it('should translate scripts, dropping the -- npm needs', () => {
    expect(pnpm('npm run build')).toBe('pnpm run build')
    expect(pnpm('npm run test -- --watch')).toBe('pnpm run test --watch')
    expect(pnpm('npm test')).toBe('pnpm run test')
    expect(equivalent('node', 'bun', ['npm', 'test'])).toBe('bun run test')
  })

  it('should run an installed tool with exec and any other with dlx', () => {
    expect(pnpm('npx tsc --noEmit', true)).toBe('pnpm exec tsc --noEmit')
    expect(pnpm('npx -y create-vite my-app')).toBe('pnpm dlx create-vite my-app')
    expect(pnpm('bunx prettier --check .', true)).toBe('pnpm exec prettier --check .')
    expect(equivalent('node', 'yarn', ['npx', 'tsc'], () => true)).toBe('yarn exec tsc')
    expect(equivalent('node', 'bun', ['npx', 'cowsay', 'hi'])).toBe('bunx cowsay hi')
  })

  it('should translate Python commands', () => {
    expect(equivalent('python', 'uv', ['pip', 'install', 'requests'])).toBe('uv add requests')
    expect(equivalent('python', 'uv', ['pip', 'install', '-r', 'requirements.txt'])).toBe('uv pip install -r requirements.txt')
    expect(equivalent('python', 'uv', ['pip', 'uninstall', '-y', 'requests'])).toBe('uv remove requests')
    expect(equivalent('python', 'uv', ['pipx', 'run', 'ruff', 'check'])).toBe('uvx ruff check')
    expect(equivalent('python', 'poetry', ['uv', 'add', 'httpx'])).toBe('poetry add httpx')
    expect(equivalent('python', 'poetry', ['uv', 'sync'])).toBe('poetry install')
    expect(equivalent('python', 'pdm', ['uv', 'run', 'pytest'])).toBe('pdm run pytest')
  })

  it('should give nothing where there is no sure translation', () => {
    expect(pnpm('npm publish')).toBeUndefined()
    expect(pnpm('npx -p typescript tsc')).toBeUndefined()
    expect(equivalent('python', 'poetry', ['pip', 'install', '-r', 'requirements.txt'])).toBeUndefined()
    expect(equivalent('jvm', 'gradle', ['mvn', 'test'])).toBeUndefined()
  })

  it('should name the command in the reason', () => {
    expect(reason('npx', { ecosystem: 'node', manager: 'pnpm', source: 'pnpm-lock.yaml' }, 'pnpm exec tsc')).toBe(
      'package-manager: this project uses pnpm (pnpm-lock.yaml), not npx. Run `pnpm exec tsc` instead.',
    )
  })
})
