import { describe, expect, test as it } from 'claude-code/testing'
import { commandWeakenings, guardReason, secondsOf, weakenings } from './hooks/weakenings'

const changes = (command: string) => commandWeakenings(command).map(({ topic, change }) => `${topic}: ${change}`)

describe('commandWeakenings', () => {
  it('should stop flags that lower or skip a release-age gate, for every manager', () => {
    expect(changes('pnpm add react --minimum-release-age 0')).toEqual(['release-age: passes --minimum-release-age'])
    expect(changes('pnpm install --config.minimum-release-age=0')).toEqual(['release-age: passes --config.minimum-release-age'])
    expect(changes('npm install --min-release-age=0')).toEqual(['release-age: passes --min-release-age'])
    expect(changes('npm install --before 2026-11-24')).toEqual(['release-age: passes --before'])
    expect(changes('yarn up react --no-time-gate')).toEqual(['release-age: passes --no-time-gate'])
    expect(changes('bun add react --minimum-release-age-excludes react')).toEqual(['release-age: passes --minimum-release-age-excludes'])
    expect(changes('uv lock --exclude-newer-package "httpx=false"')).toEqual(['release-age: passes --exclude-newer-package'])
  })

  it('should stop flags and commands that let install scripts run', () => {
    expect(changes('pnpm install --dangerously-allow-all-builds')).toEqual(['scripts: passes --dangerously-allow-all-builds'])
    expect(changes('pnpm install --allow-build=esbuild')).toEqual(['scripts: passes --allow-build'])
    expect(changes('npm ci --dangerously-allow-all-scripts')).toEqual(['scripts: passes --dangerously-allow-all-scripts'])
    expect(changes('npm install --ignore-scripts=false')).toEqual(['scripts: passes --ignore-scripts=false'])
    expect(changes('pnpm approve-builds esbuild')).toEqual(['scripts: runs pnpm approve-builds'])
    expect(changes('bun pm trust --all')).toEqual(['scripts: runs bun pm trust'])
  })

  it('should stop overrides', () => {
    expect(changes('npm pkg set overrides.lodash=4.17.21')).toEqual(['overrides: runs npm pkg set overrides.lodash'])
    expect(changes('npm pkg set trustedDependencies[0]=esbuild')).toEqual(['scripts: runs npm pkg set trustedDependencies[0]'])
  })

  it('should stop pnpm audit --fix: it writes overrides and too-new excludes', () => {
    expect(changes('pnpm audit --fix')).toEqual([
      'overrides: runs pnpm audit --fix, which writes overrides',
      'release-age: runs pnpm audit --fix, which adds too-new patches to minimumReleaseAgeExclude',
    ])
    expect(changes('pnpm audit --fix=override --prod')).toHaveLength(2)
    expect(changes('pnpm audit --fix=update')).toEqual(['release-age: runs pnpm audit --fix, which adds too-new patches to minimumReleaseAgeExclude'])
    expect(changes('pnpm audit --fix update')).toHaveLength(1)
    expect(changes('pnpm audit --json')).toEqual([])
  })

  it('should let pnpm strict release-age mode through, as a flag or a variable', () => {
    expect(changes('pnpm --config.minimum-release-age-strict=true add react')).toEqual([])
    expect(changes('pnpm_config_minimum_release_age_strict=true pnpm update')).toEqual([])
    expect(changes('pnpm add react --config.minimum-release-age-strict=false')).toEqual(['release-age: passes --config.minimum-release-age-strict'])
    expect(changes('PNPM_CONFIG_MINIMUM_RELEASE_AGE_STRICT=false pnpm install')).toEqual(['release-age: sets PNPM_CONFIG_MINIMUM_RELEASE_AGE_STRICT'])
  })

  it('should leave global installs to the permission prompt rather than stopping them', () => {
    expect(changes('npm i -g typescript')).toEqual([])
  })

  it('should stop variables and config commands that set a guard', () => {
    expect(changes('PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm install')).toEqual(['release-age: sets PNPM_CONFIG_MINIMUM_RELEASE_AGE'])
    expect(changes('export npm_config_min_release_age=0 && npm ci')).toEqual(['release-age: sets npm_config_min_release_age'])
    expect(changes('YARN_ENABLE_SCRIPTS=true yarn install')).toEqual(['scripts: sets YARN_ENABLE_SCRIPTS'])
    expect(changes('pnpm config set minimum-release-age 0')).toEqual(['release-age: runs pnpm config set minimum-release-age'])
    expect(changes('yarn config set enableScripts true')).toEqual(['scripts: runs yarn config set enableScripts'])
  })

  it('should let ordinary installs, tightening and reads through', () => {
    expect(changes('pnpm install --frozen-lockfile')).toEqual([])
    expect(changes('pnpm install --minimum-release-age-strict')).toEqual([])
    expect(changes('npm install --ignore-scripts')).toEqual([])
    expect(changes('git log --before 2026-11-01')).toEqual([])
    expect(changes('git commit -m "pnpm add --minimum-release-age 0"')).toEqual([])
    expect(changes('pnpm config get minimum-release-age')).toEqual([])
    expect(changes('npm ls -g')).toEqual([])
    expect(changes('npx tsc --noEmit')).toEqual([])
    expect(changes('uv tool run ruff check')).toEqual([])
  })
})

const weak = (path: string, before: string, after: string) => weakenings(path, before, after).map(({ topic, change }) => `${topic}: ${change}`)

describe('weakenings', () => {
  it('should catch the exclude pnpm writes on its own', () => {
    const before = 'catalog:\n  zod: 4.6.6\n\nsavePrefix: ""\n'
    const after = 'catalog:\n  zod: 4.6.6\n\nminimumReleaseAgeExclude:\n  - "@heroui-pro/react@1.0.0 || 1.0.1"\n\nsavePrefix: ""\n'

    expect(weak('/repo/pnpm-workspace.yaml', before, after)).toEqual(['release-age: adds @heroui-pro/react@1.0.0 || 1.0.1 to minimumReleaseAgeExclude'])
  })

  it('should catch a lower wait, a removed wait and strict mode turned off', () => {
    expect(weak('.npmrc', 'min-release-age=7\n', 'min-release-age=1\n')).toEqual(['release-age: lowers min-release-age to 1'])
    expect(weak('bunfig.toml', '[install]\nminimumReleaseAge = 259200\n', '[install]\n')).toEqual(['release-age: removes minimumReleaseAge'])
    expect(weak('.yarnrc.yml', '', 'npmMinimalAgeGate: 0\n')).toEqual(['release-age: lowers npmMinimalAgeGate to 0'])
    expect(weak('pnpm-workspace.yaml', 'minimumReleaseAgeStrict: true\n', 'minimumReleaseAgeStrict: false\n')).toEqual([
      'release-age: sets minimumReleaseAgeStrict to false',
    ])
    expect(weak('pyproject.toml', '[tool.uv]\nexclude-newer = "1 week"\n', '[tool.uv]\nexclude-newer = "2026-11-24"\n')).toEqual([
      'release-age: changes exclude-newer to 2026-11-24',
    ])
  })

  it('should catch install scripts let through', () => {
    expect(weak('pnpm-workspace.yaml', 'allowBuilds:\n  esbuild: true\n', 'allowBuilds:\n  esbuild: true\n  sharp: true\n  core-js: false\n')).toEqual([
      'scripts: adds sharp=true to allowBuilds',
    ])
    expect(weak('pnpm-workspace.yaml', '', 'dangerouslyAllowAllBuilds: true\n')).toEqual(['scripts: sets dangerouslyAllowAllBuilds to true'])
    expect(weak('.yarnrc.yml', '', 'enableScripts: true\n')).toEqual(['scripts: sets enableScripts to true'])
    expect(weak('.npmrc', 'ignore-scripts=true\n', 'ignore-scripts=false\n')).toEqual(['scripts: sets ignore-scripts to false'])
    expect(weak('package.json', '{}', JSON.stringify({ trustedDependencies: ['esbuild'] }))).toEqual(['scripts: adds esbuild to trustedDependencies'])
    expect(weak('package.json', '{}', JSON.stringify({ dependenciesMeta: { 'core-js': { built: false }, sharp: { built: true } } }))).toEqual([
      'scripts: adds sharp.built=true to dependenciesMeta',
    ])
  })

  it('should catch overrides', () => {
    expect(weak('/repo/package.json', '{"name":"x"}', JSON.stringify({ name: 'x', pnpm: { overrides: { lodash: '4.17.21' } } }))).toEqual([
      'overrides: adds lodash=4.17.21 to pnpm.overrides',
    ])
    expect(weak('package.json', '{}', JSON.stringify({ resolutions: { lodash: '4.17.21' } }))).toEqual(['overrides: adds lodash=4.17.21 to resolutions'])
    expect(weak('pnpm-workspace.yaml', '', 'overrides:\n  lodash: 4.17.21\n')).toEqual(['overrides: adds lodash=4.17.21 to overrides'])
    expect(weak('pyproject.toml', '[tool.uv]\n', '[tool.uv]\noverride-dependencies = ["werkzeug==2.3.0"]\n')).toEqual([
      'overrides: adds werkzeug==2.3.0 to override-dependencies',
    ])
  })

  it('should let a longer wait, the default spelled out, denials and removals through', () => {
    expect(weak('pnpm-workspace.yaml', '', 'minimumReleaseAge: 1440\nminimumReleaseAgeStrict: true\n')).toEqual([])
    expect(weak('pnpm-workspace.yaml', 'minimumReleaseAge: 1440\n', '')).toEqual([])
    expect(weak('uv.toml', 'exclude-newer = "1 day"\n', 'exclude-newer = "P7D"\n')).toEqual([])
    expect(weak('pnpm-workspace.yaml', 'minimumReleaseAgeExclude:\n  - react\n', '')).toEqual([])
    expect(weak('pnpm-workspace.yaml', '', 'allowBuilds:\n  core-js: false\n')).toEqual([])
    expect(weak('package.json', '{}', JSON.stringify({ dependencies: { react: '19.0.0' } }))).toEqual([])
  })
})

describe('guardReason', () => {
  it('should name every guard a change weakens', () => {
    const text = guardReason('edit', [
      { topic: 'scripts', change: 'adds sharp=true to allowBuilds' },
      { topic: 'overrides', change: 'adds lodash=1 to overrides' },
    ])

    expect(text).toContain('this edit adds sharp=true to allowBuilds; adds lodash=1 to overrides.')
    expect(text).toContain('Install scripts are how')
    expect(text).toContain('An override forces')
  })
})

describe('secondsOf', () => {
  it('should read bare numbers in the setting unit, friendly and ISO waits', () => {
    expect(secondsOf('1440', 60)).toBe(86_400)
    expect(secondsOf('3', 86_400)).toBe(259_200)
    expect(secondsOf('3d', 1)).toBe(259_200)
    expect(secondsOf('12 hours', 1)).toBe(43_200)
    expect(secondsOf('90m', 1)).toBe(5_400)
    expect(secondsOf('P7D', 1)).toBe(604_800)
    expect(secondsOf('PT24H', 1)).toBe(86_400)
    expect(secondsOf('false', 1)).toBe(0)
    expect(secondsOf('2026-11-01', 1)).toBeNaN()
  })
})
