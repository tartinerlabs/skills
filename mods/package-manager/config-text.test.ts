import { describe, expect, test as it } from 'claude-code/testing'
import { entriesOf, jsonEntriesOf } from './hooks/config-text'

describe('entriesOf', () => {
  it('should read a YAML list, as pnpm writes it', () => {
    const yaml = 'catalog:\n  zod: 4.6.6\n\nminimumReleaseAgeExclude:\n  - "@heroui-pro/react@1.0.0 || 1.0.1"\n  - webpack\n\nsavePrefix: ""\n'

    expect(entriesOf(yaml, 'minimumReleaseAgeExclude')).toEqual(['@heroui-pro/react@1.0.0 || 1.0.1', 'webpack'])
  })

  it('should read a YAML map as name=value, its direct children only', () => {
    const yaml = 'allowBuilds:\n  "@heroui-pro/react": true\n  esbuild: false\n\noverrides:\n  foo:\n    bar: 1.0.0\n'

    expect(entriesOf(yaml, 'allowBuilds')).toEqual(['@heroui-pro/react=true', 'esbuild=false'])
    expect(entriesOf(yaml, 'overrides')).toEqual(['foo='])
  })

  it('should read TOML arrays, nested inline tables and full tables', () => {
    expect(entriesOf('[install]\nminimumReleaseAgeExcludes = [\n  "@types/bun",\n  "typescript@5.4.5",\n]\n', 'minimumReleaseAgeExcludes')).toEqual([
      '@types/bun',
      'typescript@5.4.5',
    ])
    expect(entriesOf('[tool.uv]\nexclude-newer-package = { httpx = false }\n', 'exclude-newer-package')).toEqual(['httpx=false'])
    expect(entriesOf('[tool.uv.exclude-newer-package]\nhttpx = false\nrich = "1 day"\n\n[project]\nname = "x"\n', 'exclude-newer-package')).toEqual([
      'httpx=false',
      'rich=1 day',
    ])
    expect(
      entriesOf('[tool.uv]\noverride-dependencies = [\n  "foo>1",\n  { package = { name = "bar" }, dependencies = ["foo>2"] },\n]\n', 'override-dependencies'),
    ).toEqual(['foo>1', '{ package={ name="bar" }, dependencies=["foo>2"] }'])
  })

  it('should read .npmrc lines', () => {
    expect(entriesOf('min-release-age=3\nmin-release-age-exclude[]=react\nmin-release-age-exclude[]=vue\n', 'min-release-age-exclude')).toEqual(['react', 'vue'])
  })
})

describe('jsonEntriesOf', () => {
  it('should read a manifest field as its leaves', () => {
    const manifest = JSON.stringify({ overrides: { lodash: '4.17.21', foo: { bar: '1.0.0' } }, trustedDependencies: ['esbuild'], pnpm: { overrides: { a: '1' } } })

    expect(jsonEntriesOf(manifest, 'overrides')).toEqual(['lodash=4.17.21', 'foo.bar=1.0.0'])
    expect(jsonEntriesOf(manifest, 'trustedDependencies')).toEqual(['esbuild'])
    expect(jsonEntriesOf(manifest, 'pnpm.overrides')).toEqual(['a=1'])
    expect(jsonEntriesOf('not json', 'overrides')).toEqual([])
  })
})
