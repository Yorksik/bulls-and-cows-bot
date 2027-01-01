<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Project rules
- Keep Telegram color and inset synchronization in the shared shell; use paper tokens and native inset events so all screens avoid Telegram chrome without changing game logic.
- Hand-drawn look comes from `src/components/sketch/*` (seeded wobbly SVG frames, hatching utilities); never use plain CSS borders for UI chrome — keeps the pen style consistent.
- Pure game rules live in `src/lib/game.ts` with tests; UI/state never re-implements scoring — so server migration can reuse it.
- Client state (settings, current game, history) is a localStorage external store in `src/lib/store.ts` until the backend exists — will be replaced by server data.
- Keep code portable for self-hosting in Docker (no Lovable-only runtime features) — owner will host app, bot and DB on own server.
- Telegram bot traffic enters a signature-checked public server route, with server-only transport and private delivery receipts; isolate the current connector adapter so Docker hosting can replace transport without changing commands.
- Anchor the opponent sheet inside the game move area and reserve space for its collapsed width; this keeps results and submit controls accessible and confines expanded sheets to the game area.
- Keep opponent-sheet gesture settling in a tested browser-safe helper; directional swipes and slow width snapping must behave consistently without changing game rules.

- Keep opponent reveal geometry continuous with measured sheet width and lock pointer direction before handling horizontal pulls or vertical scrolling; this avoids browser gesture cancellation and threshold content jumps.
- Duel tables have no client policies; every duel server function verifies Telegram launch data (bot token hash when self-hosted, Telegram's public signature otherwise) and screens poll for updates — keeps the opponent's number on the server and the backend portable to Docker.
- The playing field is `src/components/game/GameBoard.tsx`, shared by the solo and duel screens, which only supply state and actions; duel win rules live in `src/lib/duel.ts` with tests — one board and one rule set for both modes.
- Duel chat follows the duel pattern: `chat_messages` has no client policies, `src/lib/chat.server.ts` verifies Telegram launch data and resolves the thread from the player's latest duel, screens poll one shared query (`src/hooks/use-chat.ts`), and message rules live in `src/lib/chat.ts` with tests — keeps chat portable to Docker and private to the two players.
- Fictional player identities are defined in `src/lib/test-players.ts` and accepted only behind `import.meta.env.DEV`; never enable test identities for production or let them impersonate positive Telegram IDs.
- Friend statistics share the solo chart/cards; aggregate all completed pair games in a service-only, security-invoker SQL function after Telegram identity and friendship checks, without returning secrets — keeps totals complete and private without loading game history into server memory.
- Two server modes: only `src/lib/app-mode.server.ts` reads `APP_MODE`; `selfhosted` uses PostgreSQL through `src/lib/pg-client.server.ts` and calls Telegram directly, anything else keeps Lovable Cloud and the connector gateway — the preview must never change when the server kit does.
- The server schema lives in `db/migrations/` and changes only by adding numbered files; `drizzle/` is frozen for Lovable Cloud, and `node scripts/check-schema-sync.mjs` must pass — applied files are checksummed on the server.

- Tutorial runs on an isolated practice GameBoard with transitions in src/lib/tutorial.ts; keep the real board mounted but hidden so training cannot alter the saved game or its unfinished move.
