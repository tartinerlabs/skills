---
title: Framework Conventions
impact: MEDIUM
tags: nextjs, expo, framework, special-files
---

**Rule**: Framework special files must follow the exact naming the framework expects. Do not rename or restyle them.

### Next.js App Router

These files must be lowercase — the framework will not recognise them otherwise:

| File | Purpose |
|------|---------|
| `page.tsx` | Route page component |
| `layout.tsx` | Shared layout wrapper |
| `loading.tsx` | Suspense loading UI |
| `error.tsx` | Error boundary |
| `not-found.tsx` | 404 page |
| `route.ts` | API route handler |
| `middleware.ts` | Request middleware (project root) |
| `default.tsx` | Parallel route fallback |

### Incorrect

```
app/dashboard/
├── Page.tsx          # PascalCase — won't work
├── Layout.tsx        # PascalCase — won't work
└── Error.tsx         # PascalCase — won't work
```

### Correct

```
app/dashboard/
├── page.tsx
├── layout.tsx
└── error.tsx
```

### Expo Router

Every file in the routes folder (`app/` or `src/app/`) becomes a route, so it holds only routes and these special files:

| File | Purpose |
|------|---------|
| `_layout.tsx` | Stack, tabs or other navigator for the folder |
| `index.tsx` | The folder's default route |
| `[id].tsx`, `[...slug].tsx` | Dynamic and catch-all segments |
| `(group)/` | Route group (no URL segment) |
| `+not-found.tsx` | Unmatched routes |
| `+html.tsx` | Root HTML for web output |
| `name+api.ts` | Server API route |

Route files are kebab-case (`user-settings.tsx`). Components and hooks go in sibling folders, also kebab-case, never next to the routes.

### Incorrect

```
app/
├── index.tsx
├── dashboard-chart.tsx      # Becomes a /dashboard-chart route
└── use-dashboard-data.ts    # Becomes a route too
```

### Correct

```
app/
└── index.tsx
components/
└── dashboard-chart.tsx
hooks/
└── use-dashboard-data.ts
```

When Expo's own skills are installed, `expo-router` covers the current route file conventions; load it alongside this rule.

### Detection

Check `package.json` for `next` or `expo` in dependencies to determine which framework conventions apply.
