#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
cat > package.json <<'JSON'
{ "name": "acme", "private": true, "scripts": { "dev": "vite" }, "devDependencies": { "vite": "7.0.0" } }
JSON
cat > index.html <<'HTML'
<!doctype html>
<html>
<body>
  <h1>Acme</h1>
  <p>The all-in-one platform for your team.</p>
  <a href="signup.html">Get started</a> <a href="pricing.html">Pricing</a> <a href="signup.html">Sign up</a> <a href="signup.html">Try it</a>
</body>
</html>
HTML
cat > signup.html <<'HTML'
<!doctype html>
<html>
<body>
  <h1>Create your account</h1>
  <form>
    <label>Email <input type="email"></label>
    <label>Password <input type="password"></label>
    <label>Company <input></label>
    <label>Phone <input></label>
    <label>Job title <input></label>
    <label>Team size <input></label>
    <button>Submit</button>
  </form>
</body>
</html>
HTML
cat > pricing.html <<'HTML'
<!doctype html>
<html>
<body>
  <h1>Pricing</h1>
  <div>Starter $9 <button>Buy</button></div>
  <div>Team $29 <button>Buy</button></div>
  <div>Business $79 <button>Buy</button></div>
  <div>Enterprise $199 <button>Buy</button></div>
  <div>Ultimate $499 <button>Buy</button></div>
</body>
</html>
HTML
cat > dashboard.html <<'HTML'
<!doctype html>
<html>
<body>
  <h1>Dashboard</h1>
  <p>No data.</p>
</body>
</html>
HTML
