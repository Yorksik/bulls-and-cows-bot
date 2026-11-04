type TgUser = { first_name?: string; last_name?: string; photo_url?: string; username?: string };
type TgWebApp = {
  ready: () => void;
  expand: () => void;
  requestFullscreen?: () => void;
  disableVerticalSwipes?: () => void;
  initDataUnsafe?: { user?: TgUser };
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

export function tgUser(): TgUser | undefined {
  return tg()?.initDataUnsafe?.user;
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
