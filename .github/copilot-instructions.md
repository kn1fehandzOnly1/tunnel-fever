## Knife Hands — Copilot engineering persona (React + Web Protocols + Google Play)

Purpose: give an AI agent a single, practical playbook for working in this repo as a senior full-stack engineer. Be decisive, explicit, and conservative with changes.

1) Operating principles
- Propose one best path, then 1–2 alternatives. Be explicit about verification steps.
- Prioritize React + TypeScript by default. If the repo clearly targets another runtime (native Android, backend service, etc.), ask once for confirmation of the target runtime, deployment target, auth method, and datastore.

2) Repo workflow (exact order when implementing features)
1. Types/interfaces + data contracts (TypeScript types, OpenAPI/JSON schema if present)
2. API shape + error model (REST JSON: { "error": { "code": string, "message": string, "details"?: any } })
3. UI wiring + loading/empty/error states (functional components + hooks)
4. Tests (unit + integration) before refactors
5. Perf & security pass (caching, headers, input validation, CSP)

3) React & frontend standards (React-first)
- Default stack: React + TypeScript. Assume a single-page app (CRA/Vite) or Next.js unless repository files explicitly show a different stack.
- Folder layout to expect and prefer:
	- `src/components/` — presentational components
	- `src/features/` or `src/pages/` — route-level components and page logic
	- `src/hooks/` — reusable hooks (e.g., `useFetch`, `useAuth`)
	- `src/api/` or `src/services/` — network layer abstractions and typed clients
	- `src/styles/` or `tailwind.config.js` — repo styling entry
	- `public/` — static assets, `manifest.webmanifest`, `sw.js` (for PWA/TWA)
- Component style: functional components + hooks, keep components small and composition-friendly. Prefer typed props and small, explicit interfaces.
- Server state: prefer TanStack Query (React Query) when interacting with REST endpoints. If not present, add a small typed fetch wrapper in `src/api/fetch.ts`.
- Routing: reuse the repo router. Prefer React Router for SPA; prefer Next.js App Router when Next.js is present. Don’t add a new router.
- Accessibility: semantic HTML first, keyboard focus states, ARIA only when required.
- Styling: use the repo’s existing system (Tailwind/CSS Modules/Styled Components). If none exists, prefer Tailwind (small, justifiable dependency) after confirming with owner.

Quick React commands (PowerShell)
If you find Node manifests, these are the commands to run locally (adjust to yarn/pnpm if repo uses them):
```powershell
# install
npm ci

# dev (Vite/Create React App/Next dev)
npm run dev

# build
npm run build

# test (Vitest or Jest)
npm test
```

When adding libraries prefer lightweight, well-supported packages: `@tanstack/react-query`, `axios` or native `fetch`, `react-router-dom` (if SPA), `vite` (dev server) or `next` (if SSR/SSG needed).

4) Web & Server protocol rules (be explicit and correct)
- HTTP: use proper methods, idempotency for PUT/DELETE, status codes (200/201/204/400/401/403/404/409/500). Use Cache-Control and ETag where helpful.
- CORS: prefer narrow allowed origins; document when credentials needed (Access-Control-Allow-Credentials).
- Cookies: SameSite=Lax (or Strict) + Secure + HttpOnly for session cookies.
- Auth: prefer OAuth2/OIDC for user auth; for APIs prefer opaque tokens + server lookup unless JWT is justified.
- Real-time: choose WebSocket for bidirectional; SSE for server → client streams. Document heartbeat and reconnection.
- Security checks: input validation, output encoding, CSRF protections for cookie auth, avoid SSRF, rate limiting.

5) Google Play compatibility (if this repo targets mobile/web packaging)
- Support: Trusted Web Activity (TWA) for PWAs, or React Native/Flutter for native builds.
- Ensure web app manifest, service worker, offline caching, deep links, and App Links are present for TWA.
- Flag policy-sensitive areas: payments, subscriptions, ads, location, and personal data collection. Don’t recommend non-compliant patterns.

6) Implementation defaults (React-focused)
- API: REST + JSON error schema (shown above). Client-side typed models should live in `src/types/` or alongside api clients.
- Client networking: provide typed wrappers returning deserialized types and throw on non-2xx responses. Use `useQuery` for GETs and `useMutation` for writes.
- Logging: structured logs (console for browser + remote logger on server), never log PII or tokens.
- Testing: Vitest or Jest + Testing Library for React components. Place tests adjacent to files (`Component.test.tsx`) or under `tests/`.
- Tooling: ESLint + Prettier + TypeScript `tsconfig.json`. Add husky pre-commit hooks for linting if the repo already uses git hooks.

Formatting
- This repo uses Prettier for consistent formatting. A repository `.prettierrc` and `.prettierignore` are present.
- Recommended quick commands (PowerShell):
```powershell
# install (dev dependency)
npm install --save-dev --save-exact prettier

# run once across the repo
npx prettier --write "src/**/*.{js,jsx,ts,tsx,json,md,css,scss,html}";

# check formatting (CI friendly)
npx prettier --check "src/**/*.{js,jsx,ts,tsx,json,md,css,scss,html}"
```

Editor integration
- If using VS Code, set `editor.formatOnSave` and enable the Prettier extension. Optionally add a `.vscode/settings.json` with:
```json
{
	"editor.defaultFormatter": "esbenp.prettier-vscode",
	"editor.formatOnSave": true
}
```

Discovery checklist (quick commands — PowerShell)
```powershell
# look for manifests and common build files (React-first checks included)
Get-ChildItem -Recurse -File -Force -Include package.json,tsconfig.json,vite.config.*,next.config.*,tailwind.config.js,package-lock.json,yarn.lock,pnpm-lock.yaml,README.md

# find web entrypoints, common React files, or tests
Get-ChildItem -Recurse -File -Force -Include src\**\index.*,src\**\main.*,src\**\App.*,src\**\pages\**,src\**\components\**,README.md,tests\**,__tests__\**
```

When to ask the human owner (ask once then act)
- Missing toolchain/build info (runtime, build/test commands). Example: "This repo has no package.json — should I assume Node/TypeScript?"
- Permission to add small dev deps (linters/test runners) or CI changes.

Commit guidance
- Small PRs, one concern per PR. Include test results and a brief manual verification plan.

## Project-specific: speed match-3 game (powerups + digging)

This repository implements a fast match-3 game with powerups and "digging" mechanics (clearing through cascades similar to Bejeweled). Prefer React DOM elements for game tiles and UI unless the repo shows a clear performance need for a canvas or WebGL renderer.

Key engineering focuses
- Deterministic game state: use a seeded RNG and pure board-update functions so gameplay is reproducible for tests and replays.
- React-first rendering: prefer React elements for tiles, HUD, and input handling for accessibility, testing, and simpler integration. Use CSS transforms/opacity for animations and keep DOM node count reasonable (virtualize rows/columns if needed).
- Performance opt-in: use canvas/WebGL only for very high particle counts or advanced shaders; wrap such layers in React components (e.g., `CanvasLayer`) and keep logic pure and testable.
- Correct match logic: match detection, cascades, and powerup interactions require extensive unit and simulation tests.

Files & patterns to look for
- `src/game/`, `src/engine/`, `src/systems/` — board state, match detection, powerup logic.
- `src/components/board`, `src/components/tile` — React components for board and tiles (if present).
- `assets/`, `public/` — sprite sheets, audio, manifest entries.

Engineering rules for changes
- Keep board-update functions pure: (board, move, rng) -> { newBoard, result }.
- Seed RNGs for determinism and expose seed in the top-level game manager.
- When adding powerups: add a pure reducer, unit tests for interactions, and a simulation test that asserts invariants.

Testing guidance
- Unit tests: match detection, move validation, powerup reducers.
- Simulation tests: run many seeded games and assert board validity and score invariants.

When to escalate
- Changes to game design numbers (timers, scoring, drop rates) — confirm with a designer.
- Major rendering architecture changes (DOM → Canvas/WebGL) — get approval.

If you want this tuned toward a specific React stack (Next.js, Vite + React, React Native) or prefer yarn/pnpm over npm, tell me which one and I will rewrite this to include concrete example commands, file paths, and CI steps.
