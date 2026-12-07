import { describe, expect, test as it } from 'claude-code/testing'
import { globalInstalls, globalManagerReason, globalReason, parseGlobalManagers } from './hooks/globals'

describe('globalInstalls', () => {
  it('should find each global install, as written', () => {
    expect(globalInstalls('npm i -g typescript')).toEqual(['npm i -g typescript'])
    expect(globalInstalls('pnpm add --global tsx')).toEqual(['pnpm add --global tsx'])
    expect(globalInstalls('yarn global add serve')).toEqual(['yarn global add serve'])
    expect(globalInstalls('cd /tmp && uv tool install ruff')).toEqual(['uv tool install ruff'])
    expect(globalInstalls('pipx install black')).toEqual(['pipx install black'])
    expect(globalInstalls('pip install --user requests')).toEqual(['pip install --user requests'])
  })

  it('should let reads of the global store and one-off runs through', () => {
    expect(globalInstalls('npm ls -g')).toEqual([])
    expect(globalInstalls('pnpm list --global')).toEqual([])
    expect(globalInstalls('yarn global list')).toEqual([])
    expect(globalInstalls('uv tool run ruff check')).toEqual([])
    expect(globalInstalls('pnpm dlx tsx script.ts')).toEqual([])
  })

  it('should say what the install does in the prompt', () => {
    expect(globalReason(['npm i -g typescript'])).toBe(
      'package-manager: `npm i -g typescript` installs globally, changing this machine rather than the project. Allow it only if you want it installed for every project.',
    )
  })
})

describe('globalManagerReason', () => {
  it('should give the global install of the preferred manager in place of another', () => {
    expect(globalManagerReason(['npm', 'i', '-g', 'typescript'], 'pnpm')).toBe(
      'package-manager: global installs here use pnpm, not npm. Run `pnpm --config.minimum-release-age-strict=true add -g typescript` instead.',
    )
    expect(globalManagerReason(['yarn', 'global', 'add', 'serve'], 'bun')).toBe(
      'package-manager: global installs here use bun, not yarn. Run `bun add -g serve` instead.',
    )
    expect(globalManagerReason(['pipx', 'install', 'black'], 'uv')).toBe('package-manager: global installs here use uv, not pipx. Run `uv tool install black` instead.')
    expect(globalManagerReason(['uv', 'tool', 'install', 'ruff'], 'pip')).toBe('package-manager: global installs here use pipx, not uv. Run `pipx install ruff` instead.')
  })

  it('should name the manager alone where the command does not install, and pass the preferred one', () => {
    expect(globalManagerReason(['npm', 'update', '-g'], 'pnpm')).toBe('package-manager: global installs here use pnpm, not npm. Use pnpm for it instead.')
    expect(globalManagerReason(['pnpm', 'add', '-g', 'tsx'], 'pnpm')).toBeUndefined()
  })

  it('should read the setting per ecosystem, pipx as pip', () => {
    expect([...parseGlobalManagers('pnpm, pipx')]).toEqual([
      ['node', 'pnpm'],
      ['python', 'pip'],
    ])
  })
})
