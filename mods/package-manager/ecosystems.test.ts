import { describe, expect, test as it } from 'claude-code/testing'
import { ECOSYSTEMS, fromMarkers, parseFallbacks } from './hooks/ecosystems'

describe('fromMarkers', () => {
  it('should name the manager from its lockfile', () => {
    expect(fromMarkers('node', ['src', 'pnpm-lock.yaml'])).toEqual({ ecosystem: 'node', manager: 'pnpm', source: 'pnpm-lock.yaml' })
    expect(fromMarkers('python', ['uv.lock', 'pyproject.toml'])).toMatchObject({ manager: 'uv' })
    expect(fromMarkers('jvm', ['build.gradle.kts', 'settings.gradle.kts'])).toMatchObject({ manager: 'gradle' })
  })

  it('should decide nothing when lockfiles disagree', () => {
    expect(fromMarkers('node', ['yarn.lock', 'package-lock.json'])).toBeUndefined()
  })
})

describe('the manifest fields', () => {
  it('should read packageManager from package.json and the tool table from pyproject.toml', () => {
    expect('{ "packageManager": "pnpm@9.12.0" }'.match(ECOSYSTEMS.node!.fields![0]!.pattern)?.[1]).toBe('pnpm')
    expect('[project]\nname = "x"\n\n[tool.poetry]\n'.match(ECOSYSTEMS.python!.fields![0]!.pattern)?.[1]).toBe('poetry')
  })
})

describe('parseFallbacks', () => {
  it('should file each manager under its ecosystem and drop unknown names', () => {
    expect([...parseFallbacks('pnpm, uv nope')]).toEqual([
      ['node', 'pnpm'],
      ['python', 'uv'],
    ])
  })
})
