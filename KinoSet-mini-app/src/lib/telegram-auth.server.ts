import { createHmac, timingSafeEqual } from "crypto";
import { botToken } from "./config.server";

const MAX_AGE_SECONDS = 24 * 60 * 60;

export type TelegramWebAppUser = { id: number; first_name?: string; username?: string };

/** Verifies Telegram WebApp initData per https://core.telegram.org/bots/webapps#validating-data */
export function verifyInitData(initData: string): TelegramWebAppUser | null {
  const token = botToken();
  if (!token || !initData) return null;

  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash) return null;
  params.delete("hash");

  const checkString = [...params.entries()]
    .map(([k, v]) => `${k}=${v}`)
    .sort()
    .join("\n");
  const secret = createHmac("sha256", "WebAppData").update(token).digest();
  const expected = createHmac("sha256", secret).update(checkString).digest();
  const given = Buffer.from(hash, "hex");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;

  const authDate = Number(params.get("auth_date"));
  if (!authDate || Date.now() / 1000 - authDate > MAX_AGE_SECONDS) return null;

  try {
    const user = JSON.parse(params.get("user") || "null") as TelegramWebAppUser | null;
    return user && Number.isInteger(user.id) ? user : null;
  } catch {
    return null;
  }
}

function streamSecret() {
  return createHmac("sha256", "kinoset-stream").update(botToken()).digest();
}

/** Short-lived signed token that lets the browser stream one video through our proxy. */
export function signStream(movieId: string, part: number, ttlSeconds = 6 * 60 * 60) {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const body = `${movieId}.${part}.${exp}`;
  const sig = createHmac("sha256", streamSecret()).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function verifyStream(token: string): { movieId: string; part: number } | null {
  const [movieId, partStr, expStr, sig] = token.split(".");
  if (!movieId || !partStr || !expStr || !sig) return null;
  const body = `${movieId}.${partStr}.${expStr}`;
  const expected = createHmac("sha256", streamSecret()).update(body).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  if (Number(expStr) < Date.now() / 1000) return null;
  return { movieId, part: Number(partStr) };
}
