type TelegramWebApp = {
  initData: string;
  openInvoice?: (url: string, cb: (status: "paid" | "cancelled" | "failed" | "pending") => void) => void;
  ready?: () => void;
  expand?: () => void;
};

export function getTelegram(): TelegramWebApp | null {
  if (typeof window === "undefined") return null;
  return ((window as any).Telegram?.WebApp as TelegramWebApp | undefined) ?? null;
}

export function getInitData() {
  return getTelegram()?.initData ?? "";
}

const DEMO_KEY = "kinoset-demo-sub";

export function demoUnlocked() {
  if (typeof window === "undefined") return false;
  return Number(sessionStorage.getItem(DEMO_KEY) || 0) > Date.now();
}

export function unlockDemo() {
  sessionStorage.setItem(DEMO_KEY, String(Date.now() + 30 * 86_400_000));
}
