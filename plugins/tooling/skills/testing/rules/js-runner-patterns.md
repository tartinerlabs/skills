---
title: JS/TS Runner Patterns
impact: HIGH
tags: vitest, jest, node-test, mocking, fake-timers, setup, teardown, globals, affected-tests
---

**Contents**

- Runner Cheat-Sheet
- Globals Mode
- Mocking with `vi`
- Setup and Teardown
- Assertions
- Async Testing
- Running Affected Tests
- Config Detection

**Rule**: Use the detected JS/TS runner's idioms correctly — globals/imports, mock utilities, and proper setup/teardown. The examples below use Vitest; the equivalents for **Jest** and **node:test** are noted inline.

### Runner Cheat-Sheet

| Concept | Vitest | Jest | node:test |
|---|---|---|---|
| Mock namespace | `vi` | `jest` | `mock` (from `node:test`) |
| Standalone mock | `vi.fn()` | `jest.fn()` | `mock.fn()` |
| Module mock | `vi.mock()` | `jest.mock()` | `mock.module()` † |
| Assertions | `expect` (built-in) | `expect` (built-in) | `node:assert` |
| Globals without import | `globals: true` | on by default | never — import from `node:test` |

Match whichever runner the project already uses (see Config Detection below). Do not introduce a second runner.

† **node:test module mocking is experimental.** `mock.module()` only works when Node is started with `--experimental-test-module-mocks` (e.g. `node --test --experimental-test-module-mocks`). Add that flag to the project's `test` script in `package.json` and run it through the package manager (e.g. `pnpm test`) when generating module mocks, or avoid module-level mocks (prefer dependency injection or `mock.fn()`) so a plain `node --test` script doesn't fail.

### Globals Mode

Vitest provides `describe`, `it`, `expect`, `beforeEach`, and `afterEach` globally when `globals: true` is set in config; Jest exposes them globally by default. **node:test** never does — always import `test`/`describe` from `node:test` and assertions from `node:assert`. Within a project, follow its existing convention rather than mixing styles. For Vitest, do NOT import them from `vitest` when globals mode is on.

#### Incorrect

```ts
import { describe, it, expect } from 'vitest';

describe('add', () => {
  it('sums two numbers', () => {
    expect(add(1, 2)).toBe(3);
  });
});
```

#### Correct

```ts
// No imports needed for describe, it, expect
describe('add', () => {
  it('sums two numbers', () => {
    expect(add(1, 2)).toBe(3);
  });
});
```

Only import `vi` when using mock utilities:

```ts
import { vi } from 'vitest';
```

### Mocking with `vi`

Use `vi.fn()` for standalone mocks, `vi.spyOn()` to wrap existing methods, and `vi.mock()` for module-level mocking.

```ts
import { vi } from 'vitest';

// Standalone mock
const onClick = vi.fn();

// Spy on an existing method
vi.spyOn(console, 'error').mockImplementation(() => {});

// Module mock
vi.mock('./api', () => ({
  fetchUser: vi.fn().mockResolvedValue({ id: '1', name: 'Alice' }),
}));
```

#### Fake Timers and `node:timers`

`vi.useFakeTimers()` replaces the global `setTimeout` and its relatives, but code that imports them from `node:timers` or `node:timers/promises` keeps the real ones, so the test waits out real delays or fails intermittently. On Vitest 5.1 or later, `fakeNodeBuiltins` fakes those modules too. It is off by default and Vitest plans to turn it on in the next major version, so Vitest recommends enabling it in the config now:

```ts
// vitest.config.ts
export default defineConfig({
  test: { fakeTimers: { fakeNodeBuiltins: true } },
});
```

`vi.useFakeTimers({ fakeNodeBuiltins: true })` enables it for a single test. On an older Vitest, upgrade, or inject the timer function so the test can pass a fake one.

### Setup and Teardown

Use `beforeEach` / `afterEach` to reset shared state. Prefer `beforeEach` over `beforeAll` to isolate tests.

```ts
import { vi } from 'vitest';

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.restoreAllMocks();
});
```

### Assertions

Use specific matchers over generic ones:

| Instead of | Use |
|---|---|
| `toBe(true)` | `toBeTruthy()` or specific condition |
| `toBe(undefined)` | `toBeUndefined()` |
| `toBe(null)` | `toBeNull()` |
| `expect(arr.length).toBe(3)` | `toHaveLength(3)` |
| `expect(obj.key).toBeDefined()` | `toHaveProperty('key')` |

### Async Testing

Use `async/await` directly — Vitest handles promises natively:

```ts
it('fetches user data', async () => {
  const user = await fetchUser('1');
  expect(user.name).toBe('Alice');
});
```

For rejected promises:

```ts
it('throws for missing user', async () => {
  await expect(fetchUser('unknown')).rejects.toThrow('Not found');
});
```

### Running Affected Tests

While iterating on a change, run the tests it affects rather than the whole suite, then run the full suite once before reporting. Check the installed version first: the Vitest flags marked 5.1 do not exist in earlier releases.

| Goal | Vitest | Jest |
|---|---|---|
| Tests affected by edits since the last run, committed or not | `vitest run --since-last-run` (5.1+, experimental) | — |
| Tests affected by uncommitted changes | `vitest run --changed` | `jest --onlyChanged` |
| Tests affected by everything on the branch | `vitest run --changed origin/main` | `jest --changedSince=origin/main` |
| Only the tests that failed last run | `vitest run --last-failed` (5.1+) | `jest --onlyFailures` |

Pass the flags through the project's test script (for example `pnpm test --changed`, or `npm test -- --changed`).

- **`--since-last-run`** suits agents. It compares file modification times with the last run rather than asking Git, so it still works right after a commit (when `--changed` finds nothing), in a temporary worktree, in a container, or outside a repository. Its first run runs everything to record what each test loads, and a test file that failed keeps running until it passes.
- **`--changed <ref>`** suits a baseline shared with people and CI, such as the branch against `origin/main` before opening a pull request.
- **`--last-failed`** reruns failed tests by name while fixing them, and combines with `-t` to narrow further.

None of these replaces the final full run. `--since-last-run` cannot see a file that no test loaded last time, such as a new `.env` or `__mocks__` file, or a file whose modification time a checkout set in the past, and `--changed` sees only what differs from its Git reference. `node:test` has no equivalent; pass it the test files you want to run.

### Config Detection

Identify which runner the project uses, in this order:

1. **Vitest** — `vitest.config.*`, a `test` block in `vite.config.*`, `vitest.workspace.ts`, or `vitest` in `package.json` devDependencies
2. **Jest** — `jest.config.*`, a `jest` key in `package.json`, or `jest` in devDependencies
3. **node:test** — a `--test` flag in the `test` script, or test files importing from `node:test` with no other runner present
4. **No runner configured** — default to Vitest for new setups (fastest, ESM-native), unless the project's stack points to Jest

Use the detected runner's idioms throughout (see the cheat-sheet above).
