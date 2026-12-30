import { flushSync } from "react-dom";

/**
 * Runs a theme change so the old sheet fades out over the new one (see `theme-fade-out` in styles.css).
 * Older webviews without view transitions, and people who prefer reduced motion, get the new theme at once.
 */
export function fadeTheme(change: () => void) {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (still || typeof document.startViewTransition !== "function") {
    change();
    return;
  }
  const root = document.documentElement;
  root.dataset["themeFade"] = "";
  const fade = document.startViewTransition(() => flushSync(change));
  latest = fade;
  // a second press cuts the first fade short, which rejects `ready`: that is expected
  fade.ready.catch(() => undefined);
  void fade.finished.catch(() => undefined).then(() => {
    if (latest === fade) delete root.dataset["themeFade"];
  });
}

let latest: ViewTransition | null = null;
