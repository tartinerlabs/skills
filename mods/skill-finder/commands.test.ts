import { describe, expect, test as it } from 'claude-code/testing'
import { installedPackages, isSkillInstall } from './hooks/commands'

describe('commands', () => {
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
})
