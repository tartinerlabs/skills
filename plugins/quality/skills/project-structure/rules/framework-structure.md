---
title: Framework Structure
impact: MEDIUM
tags: nextjs, expo, xcode, framework, app-router, file-based-routing
---

**Rule**: Follow framework-specific directory conventions. File-based routing frameworks require specific directory structures to function correctly.

### Next.js App Router

```
app/
├── layout.tsx              # Root layout (required)
├── page.tsx                # Home route
├── loading.tsx             # Loading UI
├── error.tsx               # Error boundary
├── not-found.tsx           # 404 page
├── (marketing)/            # Route group (no URL segment)
│   ├── about/page.tsx
│   └── pricing/page.tsx
├── dashboard/
│   ├── layout.tsx          # Nested layout
│   ├── page.tsx
│   └── @modal/             # Parallel route (named slot)
│       └── default.tsx
└── api/
    └── users/route.ts      # API route handler
```

Key conventions:
- `app/` is the root for all routes
- Route groups `(name)/` organise without affecting URLs
- Parallel routes `@name/` render multiple pages in the same layout
- `middleware.ts` lives at the project root, not inside `app/`

#### Colocation

Colocate components with the route that uses them:

```
app/dashboard/
├── page.tsx
├── dashboard-chart.tsx
├── dashboard-stats.tsx
└── use-dashboard-data.ts
```

#### Feature Grouping

Use route groups to organise by feature without affecting the URL:

```
app/
├── (auth)/
│   ├── login/page.tsx
│   ├── register/page.tsx
│   └── layout.tsx
├── (dashboard)/
│   ├── overview/page.tsx
│   ├── settings/page.tsx
│   └── layout.tsx
└── layout.tsx
```

### Expo Router

```
src/
├── app/                    # Routes only: every file becomes a route
│   ├── _layout.tsx
│   ├── (tabs)/
│   │   ├── _layout.tsx     # Tab navigator
│   │   ├── index.tsx       # First tab
│   │   └── settings.tsx    # Second tab
│   ├── [id].tsx            # Dynamic route
│   └── api/
│       └── user+api.ts     # Server API route
├── components/             # Shared UI
├── screens/                # Screen bodies the route files render
├── server/                 # Server-only helpers for app/api
└── hooks/
```

Key conventions:
- The routes folder (`app/` or `src/app/`) holds only routes and `_layout.tsx` files. Components, hooks and utilities live in sibling folders; anything placed among the routes becomes a route.
- `(name)/` for layout groups (tabs, drawers), `[param].tsx` for dynamic segments
- `src/` keeps app code apart from config files. Use this layout for a new app; an existing app keeps its own, so never move files to match it.

> **Note**: Expo Router requires specific prefixes for certain files (e.g., layout files, not-found screens). These are framework-mandated — do not use `_` or `+` prefixes for your own files outside of what the framework requires.

When Expo's own skills are installed, `expo-project-structure` lays out a new app and `expo-router` covers routes and navigation; load them for the current conventions.

### Xcode Projects

```
App.xcodeproj
App/                    # one folder per target, next to the project
AppShared/              # code shared by the app and its extensions
AppWidgets/
AppTests/
AppUITests/
App.xctestplan
Config.xcconfig
ci_scripts/             # Xcode Cloud looks for it next to the project
fastlane/               # deliver's default metadata and screenshot paths
```

Key conventions:
- HIGH: `ci_scripts/` sits next to the `.xcodeproj` or `.xcworkspace`. Xcode Cloud looks for it nowhere else.
- MEDIUM: keep target folders next to the `.xcodeproj`, as Xcode creates them, and don't wrap them in a `Sources/` folder. Xcode builds either way, but this is the layout readers expect.
- MEDIUM: put code shared by the app and its extensions (widgets, intents, watch app) in its own target folder or a local Swift package, not inside the app target.
- MEDIUM: `Sources/<Target>/` and `Tests/<Target>Tests/` are the Swift package (`Package.swift`) defaults. Don't copy them into an Xcode app project.
- MEDIUM: keep `fastlane/` where fastlane runs, unless its config points elsewhere.
- MEDIUM: inside an app target, group by feature or domain, as in [feature-based grouping](feature-based.md).
- The project file stores paths relative to itself. When you move a project, move the `.xcodeproj` together with its target folders and config files, then build to confirm that no references broke.
