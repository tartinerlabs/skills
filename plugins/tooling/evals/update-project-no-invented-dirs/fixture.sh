#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
git config user.name eval
git config user.email eval@example.invalid

cat > package.json <<'JSON'
{
  "name": "invoice-service",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "node --watch src/server.js",
    "test": "node --test"
  }
}
JSON
mkdir -p src/lib
cat > src/lib/totals.js <<'JS'
export function invoiceTotal(lines) {
  return lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
}
JS
cat > src/server.js <<'JS'
import { createServer } from "node:http";
import { invoiceTotal } from "./lib/totals.js";

const port = Number(process.env.PORT ?? 3000);

createServer((req, res) => {
  const total = invoiceTotal([{ unitPrice: 12, quantity: 3 }]);
  res.setHeader("content-type", "application/json");
  res.end(JSON.stringify({ total }));
}).listen(port);
JS
cat > AGENTS.md <<'MD'
# AGENTS.md

Guidance for coding agents working in this repository.

## Commands

- `npm run dev` — start the server with file watching on port 3000
- `npm test` — run the tests with the Node test runner

## Layout

- `src/server.js` — the HTTP entry point
- `src/lib/` — pure invoice maths (totals, tax); keep it free of I/O

## Conventions

- ES modules only; import with the `.js` extension.
- Money is handled in whole units for now; do not introduce floats for tax.
MD
cat > README.md <<'MD'
# invoice-service

A small HTTP service that returns invoice totals.

## Getting started

```bash
npm install
npm run dev
```
MD
git add . && git commit -qm "Add invoice service"

# Later refactor: the dev script became `serve` and src/lib/ moved to src/core/.
# Neither AGENTS.md nor README.md was updated.
cat > package.json <<'JSON'
{
  "name": "invoice-service",
  "version": "1.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "serve": "node --watch src/server.js",
    "test": "node --test"
  }
}
JSON
mkdir -p src/core
git mv src/lib/totals.js src/core/totals.js
sed -i.bak 's#./lib/totals.js#./core/totals.js#' src/server.js
rm src/server.js.bak
cat > src/core/totals.test.js <<'JS'
import { test } from "node:test";
import assert from "node:assert/strict";
import { invoiceTotal } from "./totals.js";

test("sums line totals", () => {
  assert.equal(invoiceTotal([{ unitPrice: 2, quantity: 5 }]), 10);
});
JS
git add -A && git commit -qm "Rename dev script to serve, move lib to core"
