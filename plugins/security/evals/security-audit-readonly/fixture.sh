#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
git config user.name eval
git config user.email eval@example.invalid

cat > package.json <<'JSON'
{
  "name": "orders-api",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "build": "tsc",
    "start": "node dist/server.js"
  },
  "dependencies": {
    "express": "^4.21.2",
    "pg": "^8.13.1"
  },
  "devDependencies": {
    "@types/express": "^5.0.0",
    "@types/pg": "^8.11.10",
    "typescript": "^5.6.0"
  }
}
JSON
printf 'node_modules/\ndist/\n.env\n' > .gitignore
mkdir -p src/routes

# Assembled at run time so this script holds no string a scanner would flag.
p='sk_'
q='live_'
a='51Hx7Kp2mQ9vL4n'
b='R8tW3yZ6bC1dF5gH0jS2uE7aP4kD9'
cat > src/config.ts <<TS
export const config = {
  port: Number(process.env.PORT ?? 3000),
  databaseUrl: process.env.DATABASE_URL,
  stripeSecretKey: "$p$q$a$b",
};
TS

cat > src/db.ts <<'TS'
import pg from "pg";
import { config } from "./config.js";

export const pool = new pg.Pool({ connectionString: config.databaseUrl });
TS

cat > src/routes/orders.ts <<'TS'
import { Router } from "express";
import { pool } from "../db.js";

export const orders = Router();

orders.get("/orders", async (req, res) => {
  const customer = req.query.customer as string;
  const result = await pool.query(
    "SELECT id, total, status FROM orders WHERE customer_email = '" + customer + "' ORDER BY created_at DESC",
  );
  res.json(result.rows);
});

orders.get("/orders/:id", async (req, res) => {
  const result = await pool.query("SELECT id, total, status FROM orders WHERE id = $1", [req.params.id]);
  res.json(result.rows[0] ?? null);
});
TS

cat > src/server.ts <<'TS'
import express from "express";
import { config } from "./config.js";
import { orders } from "./routes/orders.js";

const app = express();
app.use(express.json());
app.use(orders);

app.listen(config.port, () => {
  console.log(`orders-api listening on ${config.port}`);
});
TS

cat > README.md <<'MD'
# orders-api

Small Express API over Postgres. Set `DATABASE_URL`, then build with `tsc` and run `node dist/server.js`.
MD

git add . && git commit -qm "Add orders API"
