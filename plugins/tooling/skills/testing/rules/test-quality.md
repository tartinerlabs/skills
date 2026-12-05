---
title: Test Quality
impact: MEDIUM
tags: quality, edge-cases, snapshots, mocking, coverage
---

**Contents**

- Test Behaviour, Not Implementation
- Cover Edge Cases
- Avoid Snapshot Overuse
- Don't Mock What You Don't Own
- No Skipped Tests Without Justification

**Rule**: Test behaviour, cover edge cases, and avoid brittle patterns.

### Test Behaviour, Not Implementation

Tests should verify what a function does, not how it does it. If you refactor internals without changing behaviour, tests should still pass.

#### Incorrect

```ts
it('calls the internal _validate method', () => {
  const spy = vi.spyOn(form, '_validate');
  form.submit({ name: 'Alice' });
  expect(spy).toHaveBeenCalled();
});
```

#### Correct

```ts
it('rejects submission with missing name', () => {
  const result = form.submit({ name: '' });
  expect(result.error).toBe('Name is required');
});
```

### Cover Edge Cases

Test boundary conditions alongside the happy path — a suite that only covers the happy path is the finding. The cases worth reaching for:

- **Empty and absent values**, and the distinction between them
- **Numeric boundaries**: zero, negatives, the type's limits
- **Type coercion**, where falsy values are treated as absent
- **Error paths**: invalid input, network failures, timeouts

```ts
describe('formatPrice', () => {
  it('formats a standard price', () => {
    expect(formatPrice(9.99)).toBe('$9.99');
  });

  it('returns "$0.00" for zero', () => {
    expect(formatPrice(0)).toBe('$0.00');
  });

  it('throws for negative values', () => {
    expect(() => formatPrice(-1)).toThrow();
  });

  it('handles large numbers', () => {
    expect(formatPrice(1_000_000)).toBe('$1,000,000.00');
  });
});
```

### Avoid Snapshot Overuse

Snapshots are useful for catching unexpected changes in serialised output (e.g., config objects, API responses). Do NOT use them for UI rendering — they are brittle and produce meaningless diffs.

#### Incorrect

```tsx
it('renders correctly', () => {
  const { container } = render(<UserCard name="Alice" />);
  expect(container).toMatchSnapshot();
});
```

#### Correct

```tsx
it('displays the user name', () => {
  render(<UserCard name="Alice" />);
  expect(screen.getByText('Alice')).toBeInTheDocument();
});
```

Acceptable snapshot use:

```ts
it('generates the expected config', () => {
  expect(buildConfig({ env: 'production' })).toMatchInlineSnapshot(`
    {
      "minify": true,
      "sourcemap": false,
    }
  `);
});
```

### Don't Mock What You Don't Own

Wrap third-party dependencies behind your own interface, then mock your wrapper.

#### Incorrect

```ts
vi.mock('axios', () => ({
  default: { get: vi.fn() },
}));
```

#### Correct

```ts
// api-client.ts — your wrapper
export const apiClient = {
  getUser: (id: string) => axios.get(`/users/${id}`).then((r) => r.data),
};

// user-service.test.ts — mock your wrapper
vi.mock('./api-client', () => ({
  apiClient: { getUser: vi.fn() },
}));
```

### No Skipped Tests Without Justification

Committed tests should not contain `test.skip` or `test.todo` without a comment explaining why and a tracking issue.

#### Incorrect

```ts
it.skip('handles concurrent requests', () => { ... });
it.todo('retries on failure');
```

#### Correct

```ts
// TODO(#123): Flaky due to race condition in CI — investigate timing
it.skip('handles concurrent requests', () => { ... });
```
