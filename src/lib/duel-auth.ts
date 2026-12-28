import { tg } from "./telegram";
import { testPlayer, testPlayerFromSearch } from "./test-players";

// Browser only. Inside Telegram this is the signed launch data; the development
// preview falls back to fictional test players, selected with ?player=1…4.
export function duelAuth(): string | null {
  const init = tg()?.initData;
  if (init) return init;
  if (import.meta.env.DEV) {
    const p = new URLSearchParams(window.location.search).get("player");
    const selected = testPlayerFromSearch(p);
    if (selected) sessionStorage.setItem("bc-dev-player", selected.id);
    return `dev:${testPlayer(sessionStorage.getItem("bc-dev-player"))?.id ?? "1"}`;
  }
  return null;
}
