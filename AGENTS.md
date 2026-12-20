<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Offline-first, no database or accounts: all user data lives in localStorage via `src/hooks/use-planner.ts`. Why: the app must work with no internet and no accounts.
- The only server feature is the AI study plan (`src/lib/ai-plan.functions.ts` → `ai-plan.server.ts`, Lovable AI Gateway SDK). Nothing else may depend on it, and its last result is saved in planner state. Why: the user asked for an AI plan; everything else must keep working offline.
- Scheduling logic is pure and lives in `src/lib/planner.ts`, covered by `src/test/planner.test.ts`. Why: the distribution rule is the product; keep it testable apart from UI.
- The service worker comes from `vite-plugin-pwa` and is registered only by `src/lib/register-sw.ts`, which refuses dev, iframes and Lovable previews. Why: a worker in preview serves stale pages.
- Fonts are self-hosted through `@fontsource/*` imports in `src/styles.css`, never remote links. Why: remote fonts fail offline.
