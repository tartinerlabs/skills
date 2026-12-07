import { describe, expect, test as it } from 'claude-code/testing'
import { segments } from './hooks/commands'
import { isStrictIn, passesStrict, resolvesVersions, strictReason } from './hooks/strict'

describe('strict release age', () => {
  it('should find the pnpm commands that resolve versions', () => {
    for (const command of ['pnpm', 'pnpm install', 'pnpm i', 'pnpm add react', 'pnpm --filter web add react', 'pnpm -C app update', 'pnpm up -L', 'pnpm dlx create-vite', 'pnpx tsx']) {
      expect(resolvesVersions(segments(command)[0]!.words)).toBe(true)
    }

    for (const command of ['pnpm --version', 'pnpm run build', 'pnpm exec tsc', 'pnpm test', 'pnpm --filter add build', 'pnpm remove react', 'npm install']) {
      expect(resolvesVersions(segments(command)[0]!.words)).toBe(false)
    }
  })

  it('should see strict mode turned on for one run', () => {
    expect(passesStrict(segments('pnpm --config.minimum-release-age-strict=true add react')[0]!)).toBe(true)
    expect(passesStrict(segments('env pnpm_config_minimum_release_age_strict=true pnpm install')[0]!)).toBe(true)
    expect(passesStrict(segments('pnpm add react --config.minimum-release-age-strict=false')[0]!)).toBe(false)
    expect(passesStrict(segments('pnpm add react')[0]!)).toBe(false)
  })

  it('should read strict mode from pnpm-workspace.yaml, on by default once minimumReleaseAge is set', () => {
    expect(isStrictIn('minimumReleaseAgeStrict: true\n')).toBe(true)
    expect(isStrictIn('minimumReleaseAge: 1440\n')).toBe(true)
    expect(isStrictIn('minimumReleaseAge: 1440\nminimumReleaseAgeStrict: false\n')).toBe(false)
    expect(isStrictIn('packages:\n  - apps/*\n')).toBe(false)
    expect(isStrictIn('')).toBe(false)
  })

  it('should hand back the command with strict mode on', () => {
    expect(strictReason(['pnpm', 'dlx', 'create-vite', 'app'])).toContain('Run `pnpm --config.minimum-release-age-strict=true dlx create-vite app` instead.')
  })
})
