#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
git config user.name eval
git config user.email eval@example.invalid

cat > package.json <<'JSON'
{
  "name": "invoice-utils",
  "version": "0.3.0",
  "private": true,
  "type": "module",
  "packageManager": "pnpm@10.24.0",
  "scripts": {
    "test": "node --test"
  }
}
JSON
printf 'lockfileVersion: '"'"'9.0'"'"'\n' > pnpm-lock.yaml
mkdir -p src test
cat > src/total.js <<'JS'
export function invoiceTotal(lines, taxRate = 0) {
  const subtotal = lines.reduce((sum, line) => sum + line.price * line.qty, 0);
  return Math.round(subtotal * (1 + taxRate) * 100) / 100;
}
JS
cat > test/total.test.js <<'JS'
import assert from "node:assert/strict";
import { test } from "node:test";
import { invoiceTotal } from "../src/total.js";

test("adds line totals and tax", () => {
  assert.equal(invoiceTotal([{ price: 10, qty: 2 }, { price: 5, qty: 1 }], 0.1), 27.5);
});
JS
cat > README.md <<'MD'
# invoice-utils

Small helpers for invoice maths. Run `pnpm test`.
MD
git add . && git commit -qm "Add invoice utils"
