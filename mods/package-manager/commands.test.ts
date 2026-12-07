import { describe, expect, test as it } from 'claude-code/testing'
import { commands, isBypassingWrapper, isOffending, segments, wrapperReason } from './hooks/commands'

describe('commands', () => {
  it('should read each command in a chain, past env assignments and prefixes', () => {
    expect(commands('cd app && CI=1 sudo npx tsc; pnpm test | tee out')).toEqual([
      ['cd', 'app'],
      ['npx', 'tsc'],
      ['pnpm', 'test'],
      ['tee', 'out'],
    ])
  })

  it('should read a program by its name, wherever it is run from', () => {
    expect(commands('../gradlew build && /usr/local/bin/npm ci')).toEqual([
      ['gradlew', 'build'],
      ['npm', 'ci'],
    ])
  })

  it('should read python -m pip as pip', () => {
    expect(commands('python3 -m pip install requests')).toEqual([['pip', 'install']])
  })

  it('should ignore words inside quotes and heredocs', () => {
    expect(commands('git commit -m "fix; npm install"')).toEqual([['git', 'commit']])
    expect(commands("cat <<'EOF' > notes.md\nnpm install\nEOF\necho done").map(([program]) => program)).toEqual(['cat', 'echo'])
  })

  it('should keep each word as written beside its masked form', () => {
    expect(segments('cd "my app" && npx tsc --project "tsconfig app.json"')).toEqual([
      { assigns: [], words: ['cd', '"______"'], raw: ['cd', '"my app"'] },
      { assigns: [], words: ['npx', 'tsc', '--project', '"_________________"'], raw: ['npx', 'tsc', '--project', '"tsconfig app.json"'] },
    ])
  })
})

describe('isOffending', () => {
  it('should stop another manager of the same ecosystem', () => {
    expect(isOffending('pnpm', 'npx', 'tsc')).toBe(true)
    expect(isOffending('pnpm', 'npm', 'install')).toBe(true)
    expect(isOffending('uv', 'pip', 'install')).toBe(true)
    expect(isOffending('gradle', 'mvn', 'test')).toBe(true)
  })

  it('should let the project manager through', () => {
    expect(isOffending('pnpm', 'pnpm', 'install')).toBe(false)
    expect(isOffending('uv', 'uvx', 'ruff')).toBe(false)
    expect(isOffending('gradle', 'gradlew', 'build')).toBe(false)
  })

  it('should let version checks and read-only queries through', () => {
    expect(isOffending('pnpm', 'npm', '--version')).toBe(false)
    expect(isOffending('pnpm', 'npm', 'view')).toBe(false)
    expect(isOffending('uv', 'pip', 'freeze')).toBe(false)
  })

  it('should stop bun only where it manages packages, not where it runs code', () => {
    expect(isOffending('pnpm', 'bun', 'add')).toBe(true)
    expect(isOffending('pnpm', 'bun', 'run')).toBe(false)
    expect(isOffending('pnpm', 'bun', 'script.ts')).toBe(false)
  })
})

describe('isBypassingWrapper', () => {
  const gradle = { ecosystem: 'jvm', manager: 'gradle', source: 'settings.gradle.kts', wrapper: '/repo/gradlew' }

  it('should stop the global install where the project ships a wrapper', () => {
    expect(isBypassingWrapper(gradle, 'gradle', 'build')).toBe(true)
    expect(wrapperReason(['gradle', 'build', '--info'], gradle)).toBe(
      'package-manager: this project ships the gradle wrapper (/repo/gradlew), which pins its gradle version. Run `/repo/gradlew build --info` in place of gradle.',
    )
  })

  it('should let the wrapper, version checks and wrapperless projects through', () => {
    expect(isBypassingWrapper(gradle, 'gradlew', 'build')).toBe(false)
    expect(isBypassingWrapper(gradle, 'gradle', '--version')).toBe(false)
    expect(isBypassingWrapper({ ...gradle, wrapper: undefined }, 'gradle', 'build')).toBe(false)
  })
})
