import { tg } from "./telegram";

// Browser only. Inside Telegram this is the signed launch data; the development
// preview falls back to two test players (add ?player=2 for the second one).
export function duelAuth(): string | null {
  const init = tg()?.initData;
  if (init) return init;
  if (import.meta.env.DEV) {
    const p = new URLSearchParams(window.location.search).get("player");
    if (p === "1" || p === "2") sessionStorage.setItem("bc-dev-player", p);
    return `dev:${sessionStorage.getItem("bc-dev-player") === "2" ? 2 : 1}`;
  }
  return null;
}
