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
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## EGF source preservation
- Serve the original site through TanStack raw HTML server routes; keep original HTML in `source/egf` and CSS/JS/media at their original public paths to avoid changing the imported experience.
- Store growing news content in Lovable Cloud `news`; read published rows with a per-request publishable client, paginate in the database, and never expose infrastructure write credentials.
- Keep listing, home and detail metadata separate because the original source has intentional differences; preserve article shells and exact HTML interiors.
- Use `scripts/import-egf.py` to regenerate the idempotent `db/egf-news.sql` and CSV from the original source; never edit generated Drizzle history manually.
- Validate seed generation against owner-supplied JSON exports with `scripts/validate-egf.py`; retain exports under `db/original-exports` as offline source material, never runtime-bundled content.
- Keep a null exported article as an empty original document and empty content interior; this preserves the original zero-byte response without fabricating an article or changing the database representation.
- Generate pagination integration only in `egf.server.ts`, with a latest-request sequence and success-only commit of cards, active page and scroll; leave original source files untouched to preserve parity and retryability.
