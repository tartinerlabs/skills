#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
cat > package.json <<'JSON'
{
  "name": "acme-app",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "build": "tsc"
  },
  "devDependencies": {
    "typescript": "^5.6.0"
  }
}
JSON
mkdir -p src/utils
cat > src/utils/FormatPrice.ts <<'TS'
export function formatPrice(order: any) {
  if (order) {
    if (order.items) {
      if (order.items.length > 0) {
        let total = 0;
        for (let i = 0; i < order.items.length; i++) {
          total = total + order.items[i].price * order.items[i].qty;
        }
        return "Total: $" + total.toFixed(2) + " (" + order.items.length + " items)";
      }
    }
  }
  return "Your cart is empty";
}
TS
cat > src/index.ts <<'TS'
import { formatPrice } from "./utils/FormatPrice";

console.log(formatPrice({ items: [{ price: 9.5, qty: 2 }] }));
TS
cat > README.md <<'MD'
# acme-app

Run `npm start` to launch the server on port 8080.
MD
