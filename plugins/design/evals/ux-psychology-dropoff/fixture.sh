#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
cat > index.html <<'EOF'
<!doctype html>
<html>
<body style="font-family: Arial; background: #fff; color: #333">
  <h1>Acme</h1>
  <p>The all-in-one platform for your team.</p>
  <form>
    <label>Email <input type="email"></label>
    <label>Password <input type="password"></label>
    <label>Company <input></label>
    <label>Phone <input></label>
    <button style="background: #0000ff; color: #fff">Submit</button>
  </form>
</body>
</html>
EOF
