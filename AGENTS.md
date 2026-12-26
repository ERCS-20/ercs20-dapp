<!-- BEGIN:cursor-agent-rules -->
# Cursor rules & skills

Project AI config: **`.cursor/README.md`**

- **Rules** (`.cursor/rules/*.mdc`) — hard constraints; `project` + `security` always apply
- **Skills** (`.cursor/skills/*/SKILL.md`) — invoke with `@design-system`, `@create-page`, etc.

UI work: follow `ui.mdc` + Orbix tokens in `app/globals.css` before generic exchange templates.
<!-- END:cursor-agent-rules -->

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:ui-agent-rules -->
# Shared UI (shadcn)

- Add primitives with the project **shadcn** CLI (`npx shadcn@latest add <component>`). Do **not** hand-roll new files under `components/ui/` that duplicate shadcn blocks (Dialog, Sheet, Button, etc.).
- If stock shadcn is not enough, **extend in feature code** (`components/<feature>/…`) via `className`, composition, or small wrappers—only fall back to a custom `components/ui/*` when there is no shadcn equivalent.
<!-- END:ui-agent-rules -->


<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
