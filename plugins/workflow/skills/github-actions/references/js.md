# JS/TS CI Workflow

CI template for Node-based JS/TS projects. Detected by `package.json`. Pin every action to a full commit SHA per `rules/action-pinning.md`, and keep the `permissions` and `concurrency` blocks from the shared rules.

Detect the package manager first, per `rules/package-manager.md`. The template writes `<pm>` for the detected manager and shows the install step in its pnpm/bun form — substitute the install step for the detected manager, and for pnpm use the `pnpm/setup` replacement, both from that rule.

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

permissions:
  contents: read

concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true

jobs:
  ci:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@<full-SHA>  # <latest release>
      - uses: actions/setup-node@<full-SHA>  # <latest release>
        with:
          node-version: 'lts/*'
          cache: '<pm>'
      - run: <pm> install --frozen-lockfile
      - run: <pm> run check
      - run: <pm> run test
      - run: <pm> run build
```

Keep only the script steps whose script exists in `package.json`.
