<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Auto-Hire

Car-rental marketplace. `app/(marketing)/` holds the public site: the landing page, `/vehicles`, `/vehicles/[id]`, the `/how-it-works` and `/for-owners` placeholders, plus `/sign-in` and `/sign-up`. `app/(dashboard)/` is the signed-in customer/owner dashboard and `app/(admin)/` the admin area; both are guarded server-side. All app code lives at the repo root: `app/`, `components/`, `hooks/`, `lib/` — there is no `src/`.

## Next.js 16 specifics

- Docs ship with the installed package: read `node_modules/next/dist/docs/01-app/...` before using a Next API; do not trust pre-16 memory (e.g. `middleware.ts` is deprecated and renamed to `proxy.ts`; caching/`cacheComponents` semantics differ).

## Commands

```bash
npm run dev        # next dev (Turbopack)
npm run build
npm run lint       # eslint flat config, no args
npm run typecheck  # tsc --noEmit
npm run format     # prettier --write on **/*.{ts,tsx}

npm run db:backfill-roles                      # set role="customer" on users without one
npm run db:set-role -- --email a@b.c --role admin   # bootstrap/recover a single role
npm run db:link-owner -- --email a@b.c         # link demo vehicles to an owner (fill-only)
```

- There is no test runner, no CI, and no codegen/migrations. Don't invent `npm test`; verify with `npm run typecheck`, `npm run lint`, and manual dev-server checks.
- Prettier enforces: no semicolons, double quotes, LF, width 80, Tailwind class sorting (`cn`, `cva`). Run `npm run format` after editing `.ts`/`.tsx`.
- Formatting in the existing files is not yet Prettier-normalized (some files have semicolons); config wins over local style.

## Conventions

- `@/*` maps to the repo root (`./*`), per `tsconfig.json` paths.
- `cn` is re-exported from the `cn` npm package in `lib/utils.ts`. Import it from `@/lib/utils`; do not add `clsx`/`tailwind-merge`.
- Tailwind v4: no `tailwind.config.*`; design tokens are CSS variables (`:root` / `.dark`, oklch) in `app/globals.css`, which also imports `shadcn/tailwind.css`. Edit tokens there.
- UI components: shadcn `base-nova` style built on **Base UI (`@base-ui/react`)**, not Radix. Add new ones with `npx shadcn@latest add <name>`; copy-pasted Radix-based shadcn snippets will not compile.
- Navigation CTAs use `components/shared/button-link.tsx` (Next `Link` + `buttonVariants`). Do not use `<Button render={<Link />} />`: Base UI renders an `<a role="button">` and logs a dev warning.
- Dark mode is class-based via `next-themes` in `components/theme-provider.tsx`; pressing `d` outside inputs toggles it.
- Marketing routes live in `app/(marketing)/` with a shared header/footer layout. Landing anchors are `/#how-it-works`, `/#why-auto-hire`, `/#contact`; every target needs `scroll-mt-24`, and `<html data-scroll-behavior="smooth">` must stay or Next 16 warns about smooth scrolling.
- Entrance animations use the client `Reveal` wrapper in `components/motion/reveal.tsx` (Framer Motion). Wrap individual blocks (headings, cards, images) and keep sections as Server Components; it switches animations off under `prefers-reduced-motion`.

## Auth & database

- Server config: `lib/auth.ts` (better-auth: email+password, MongoDB adapter, `admin` + `jwt` plugins; the Google provider block is commented out until OAuth keys exist). Client: `lib/auth-client.ts`. Handler: `app/api/auth/[...all]/route.ts` serves `/api/auth/*`.
- MongoDB comes from `BETTER_AUTH_DB_URI` in `.env` (currently an Atlas connection string), database `Auto-Hire`. The client is created at module load, so a missing or unreachable URI breaks any route importing `auth`; session checks fail closed with a sign-in error state.
- `.env` is gitignored. Required keys: `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `BETTER_AUTH_DB_URI`. Optional: `JWT_ISSUER` / `JWT_AUDIENCE` (default `auto-hire-web` / `auto-hire-api`). `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` are only needed once the commented-out Google provider is re-enabled; until then the Google button reports that the provider is unavailable.
- `lib/auth-client.ts` exports `authClient`, `signIn`, `signUp`, and `useSession` from a single configured `createAuthClient()` call, so the configured `baseURL` applies everywhere. Do not add a second client instance.
- `/vehicles` is public; `/vehicles/[id]` is protected by `proxy.ts` (cookie presence only) plus `requireSession()` in the page (`lib/auth/session.ts`), which distinguishes "no session" from "auth service unavailable". `next` redirects go through `safeNextPath()` in `lib/safe-redirect.ts`.

### Roles & dashboards

- Three roles: `customer` (default), `owner`, `admin`. Capabilities are declared once in `lib/auth/access.ts` using Better Auth's `createAccessControl`; the role values, labels, `parseRole()` and `can` helpers live in `lib/auth/roles.ts` (imported by both server and client code).
- The `admin` plugin owns `user.role`: `defaultRole: "customer"` is applied on signup, and the field is `input: false`, so no signup payload or client call can set it. Only `authClient.admin.setRole()` (or `npm run db:set-role`) changes a role, and `set-role` rejects any value missing from the `roles` map.
- Guards live in `lib/auth/session.ts`: `requireSession(returnTo)` for any signed-in page, `requireRole([...roles], returnTo)` for role-restricted pages. A signed-in user without the role is redirected to `/forbidden`; never hide a route in the UI only.
- `proxy.ts` checks cookie presence for `/vehicles/*`, `/dashboard/*` and `/admin/*`; the layouts (`app/(dashboard)/layout.tsx`, `app/(admin)/layout.tsx`) are the authoritative checks. `/admin` requires `admin`, owner sections require `owner`.
- Sessions are read from MongoDB on every request (no cookie cache), so a role change applies on the next request without signing out.
- JWT: the `jwt` plugin issues 10-minute EdDSA tokens via `auth.api.getToken({ headers })` and publishes keys at `/api/auth/jwks`. The Express backend (next milestone) verifies signature, expiry, issuer, audience and role from MongoDB; it never becomes a second source of roles.
- Users created before the plugin have no `role` field. Run `npm run db:backfill-roles` once after pulling these changes.

## Meta

- `CLAUDE.md` only contains `@AGENTS.md`; keep instructions here.
- Leave the `nextjs-agent-rules` block above untouched; `next dev` rewrites it.
