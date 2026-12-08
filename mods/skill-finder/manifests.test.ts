import { describe, expect, test as it } from 'claude-code/testing'
import { cargoDependencies, goDependencies, npmDependencies, pythonDependencies, swiftDependencies, workspacePatterns } from './hooks/manifests'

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
