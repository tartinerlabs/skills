#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
git config user.name eval
git config user.email eval@example.invalid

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
cat > src/utils/legacyDiscount.ts <<'TS'
export function applyLegacyDiscount(total: number): number {
  return total * 0.85;
}
TS
cat > src/index.ts <<'TS'
import { formatPrice } from "./utils/FormatPrice";

console.log(formatPrice({ items: [{ price: 9.5, qty: 2 }] }));
TS
git add . && git commit -qm "Add price formatting"
