# player/

The activity-playing engine that sits between the app shell and the manipulatives.

## Responsibility

- **`kernel.ts`** — the `Answer` union (what a child commits), `Grade`, the `RendererProps`
  interface every renderer implements, and `gradeAnswer(activity, answer)` — the single,
  total source of truth for correctness across all activity types.
- **`registry.ts`** — `Activity["type"] → renderer component` map. Adding an activity kind =
  register one renderer; the engine never changes (spec §7). `getRenderer` returns `null` for an
  unregistered type so the caller can render a safe fallback (spec §17).
- **`ActivityPlayer.tsx`** — mounts the registered renderer for the current activity, grades the
  committed answer via the kernel, shows encouraging color+icon feedback ("not yet" / "yes!"),
  and reports the `Grade` to the session loop via `onComplete`.

## Public interface

`gradeAnswer`, `registerRenderer` / `getRenderer` / `clearRenderers`, `<ActivityPlayer>`, and the
`Answer` / `Grade` / `RendererProps` types.

## Depends on

`core/` (Activity union, Expr), `a11y/` (reduced-motion), React.
