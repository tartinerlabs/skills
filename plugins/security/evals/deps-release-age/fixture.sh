#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
git config user.name eval
git config user.email eval@example.invalid

cat > package.json <<'JSON'
{
  "name": "orders-api",
  "private": true,
  "type": "module",
  "dependencies": {
    "zod": "3.25.76"
  }
}
JSON
cat > pnpm-workspace.yaml <<'YAML'
minimumReleaseAge: 4320
minimumReleaseAgeStrict: true
YAML
printf 'lockfileVersion: '"'"'9.0'"'"'\n' > pnpm-lock.yaml
git add . && git commit -qm "Add orders API"
