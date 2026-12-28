type TgUser = { first_name?: string; last_name?: string; photo_url?: string; username?: string };
type TgWebApp = {
  ready: () => void;
  expand: () => void;
  requestFullscreen?: () => void;
  disableVerticalSwipes?: () => void;
  isFullscreen?: boolean;
  safeAreaInset?: { top: number; bottom: number; left: number; right: number };
  contentSafeAreaInset?: { top: number; bottom: number; left: number; right: number };
  onEvent?: (event: string, callback: () => void) => void;
  offEvent?: (event: string, callback: () => void) => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  initData?: string;
  initDataUnsafe?: { user?: TgUser; start_param?: string };
  openTelegramLink?: (url: string) => void;
  HapticFeedback?: {
    impactOccurred: (s: "light" | "medium" | "heavy" | "rigid" | "soft") => void;
    selectionChanged: () => void;
    notificationOccurred: (t: "success" | "warning" | "error") => void;
  };
  isVersionAtLeast?: (v: string) => boolean;
};

export function tg(): TgWebApp | undefined {
  if (typeof window === "undefined") return undefined;
  return (window as unknown as { Telegram?: { WebApp?: TgWebApp } }).Telegram?.WebApp;
}

export function initTelegram() {
  const w = tg();
  if (!w) return;
  try {
    w.ready();
    w.expand();
    w.disableVerticalSwipes?.();
    if (w.requestFullscreen && w.isVersionAtLeast?.("8.0")) w.requestFullscreen();
  } catch {
    /* not inside Telegram */
  }
}

// Native Telegram colors require hex, while the notebook uses CSS color tokens.
export function syncTelegramTheme() {
  const w = tg();
  if (!w) return;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--paper").trim();
  ctx.fillRect(0, 0, 1, 1);
  const rgb = ctx.getImageData(0, 0, 1, 1).data;
  const color = "#" + Array.from(rgb).slice(0, 3).map((n) => n.toString(16).padStart(2, "0")).join("");
  for (const update of [w.setHeaderColor, w.setBackgroundColor]) {
    try { update?.call(w, color); } catch { /* Older Telegram clients may reject custom colors. */ }
  }
}

export function watchTelegramInsets() {
  const w = tg();
  if (!w) return;
  const root = document.documentElement;
  const update = () => {
    root.dataset["telegramFullscreen"] = String(w.isFullscreen === true);
    for (const side of ["top", "bottom", "left", "right"] as const) {
      root.style.setProperty(`--app-device-${side}`, `${w.safeAreaInset?.[side] ?? 0}px`);
      root.style.setProperty(`--app-content-${side}`, `${w.contentSafeAreaInset?.[side] ?? 0}px`);
    }
  };
  const events = ["safeAreaChanged", "contentSafeAreaChanged", "fullscreenChanged"];
  update();
  for (const event of events) w.onEvent?.(event, update);
  return () => { for (const event of events) w.offEvent?.(event, update); };
}

export function tgUser(): TgUser | undefined {
  return tg()?.initDataUnsafe?.user;
}

// Sends a link through Telegram's own share window, or the device's, or copies it.
export async function shareLink(url: string, text: string): Promise<"shared" | "copied"> {
  const w = tg();
  if (w?.initData && w.openTelegramLink) {
    w.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`);
    return "shared";
  }
  try {
    if (navigator.share) await navigator.share({ url, text });
    else {
      await navigator.clipboard.writeText(url);
      return "copied";
    }
  } catch {
    /* sharing was dismissed */
  }
  return "shared";
}

export const haptic = {
  tick() {
    const h = tg()?.HapticFeedback;
    if (h) h.selectionChanged();
    else navigator.vibrate?.(8);
  },
  tap() {
    const h = tg()?.HapticFeedback;
    if (h) h.impactOccurred("light");
    else navigator.vibrate?.(15);
  },
  strong() {
    const h = tg()?.HapticFeedback;
    if (h) h.impactOccurred("medium");
    else navigator.vibrate?.(30);
  },
  success() {
    const h = tg()?.HapticFeedback;
    if (h) h.notificationOccurred("success");
    else navigator.vibrate?.([20, 40, 20]);
  },
};
