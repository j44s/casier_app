<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Monorepo

npm workspaces, tasks run by Vite+ (`vp run`); see the "Organisation (monorepo)" section of README.md. Vite+ also
handles lint and formatting (`npm run lint`, `npm run fmt`). Next.js stays the app server and bundler.

- `app`: the Next.js app (its own `AGENTS.md` is maintained by `next dev`). Only routing (thin `page.tsx` / `route.ts` files that delegate to feature packages), the layout shell and providers live here.
- `features/<screen>` (`@casier/<screen>`): one package per screen, in clean architecture (docs/adr/0001): `src/domain` (pure types and rules), `src/infrastructure` (stores, API client, demo data), `src/application` (hooks), `src/ui` (components), `src/server` (server-only), `src/page.tsx`. Each has a README.md and a CLAUDE.md; see the root CLAUDE.md.
- `packages/ui` (shadcn, `cn`, Tailwind theme, generic blocks), `packages/account` (signed-in account/profile store), `packages/core` (framework-free shared logic: no React, Next or Node imports).
- Dependencies flow core/ui → account → features → app; never introduce cycles. Move code shared by several screens down to `ui` or `core`.
- Run commands from the root: `npm run dev`, `npm run build`, `npm run typecheck`.
- Format touched files with `npm run fmt -- <paths>`; check formatting with `npm run fmt:check`.
