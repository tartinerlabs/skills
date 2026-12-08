import { describe, expect, test as it } from 'claude-code/testing'
import { githubOwner, githubRepo, npmName, pypiName } from './hooks/names'

describe('names', () => {
  it('should take the real npm package from an alias', () => {
    expect(npmName('lodash4@npm:lodash@4')).toBe('lodash')
    expect(npmName('pkg@workspace:*')).toBeUndefined()
    expect(npmName('@Scope/Name@latest')).toBe('@scope/name')
  })

  it('should normalise PyPI names and leave out paths and URLs', () => {
    expect(pypiName('Pydantic_Core[email]>=2 ; python_version > "3.9"')).toBe('pydantic-core')
    expect(pypiName('zope.interface~=6')).toBe('zope-interface')
    expect(pypiName('./local')).toBeUndefined()
    expect(pypiName('pkg @ https://example.com/pkg.zip')).toBeUndefined()
  })

  it('should read the GitHub owner from every repository form', () => {
    expect(githubOwner({ url: 'git+https://github.com/drizzle-team/drizzle-orm.git' })).toBe('drizzle-team')
    expect(githubOwner({ url: 'vercel/next.js' })).toBe('vercel')
    expect(githubOwner('github:honojs/hono')).toBe('honojs')
    expect(githubOwner('git@github.com:expo/expo.git')).toBe('expo')
    expect(githubOwner({ url: 'https://gitlab.com/acme/lib' })).toBeUndefined()
    expect(githubOwner(undefined)).toBeUndefined()
  })

  it('should not take a sponsors page or an organisation page for a repository', () => {
    expect(githubRepo('https://github.com/sponsors/samuelcolvin')).toBeUndefined()
    expect(githubRepo('https://github.com/pydantic')).toBeUndefined()
    expect(githubRepo('https://github.com/pydantic/pydantic/tree/main/pydantic-core')).toEqual({ owner: 'pydantic', repo: 'pydantic' })
  })
})
