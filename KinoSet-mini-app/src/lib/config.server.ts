export const SUBSCRIPTION_PRICE_STARS = 10;
export const SUBSCRIPTION_PERIOD_SECONDS = 30 * 24 * 60 * 60;

export function hasSupabase() {
  return !!(process.env.SUPABASE_URL && process.env.SUPABASE_PUBLISHABLE_KEY);
}

export function hasSupabaseAdmin() {
  return !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function botToken() {
  return process.env.TELEGRAM_BOT_TOKEN || "";
}

export function botUsername() {
  return (process.env.TELEGRAM_BOT_USERNAME || "kinolandt_bot").replace("@", "");
}

/** Demo rejim: ma'lumotlar bazasi yoki bot tokeni hali kiritilmagan. */
export function isDemoMode() {
  return !hasSupabase() || !hasSupabaseAdmin() || !botToken();
}

export function missingServerVars() {
  const required = [
    "SUPABASE_URL",
    "SUPABASE_PUBLISHABLE_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
    "TELEGRAM_BOT_TOKEN",
    "ADMIN_PASSWORD",
    "SESSION_SECRET",
  ];
  return required.filter((k) => !process.env[k]);
}
