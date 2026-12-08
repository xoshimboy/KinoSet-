import { botUsername } from "./config.server";

const DEFAULT_SITE = "https://kinoset.vercel.app";

let settingsCache: { value: Record<string, string>; expires: number } | null = null;

async function cachedSettings() {
  if (settingsCache && settingsCache.expires > Date.now()) return settingsCache.value;
  const { getSettings } = await import("./bot.server");
  const value = await getSettings().catch(() => ({}) as Record<string, string>);
  settingsCache = { value, expires: Date.now() + 60_000 };
  return value;
}

function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function siteUrl(s: Record<string, string>) {
  return (s.site_url || process.env.SITE_URL || DEFAULT_SITE).replace(/\/+$/, "");
}

/**
 * Handles one Telegram update. Returns an optional Bot API method payload that
 * the webhook sends back in its HTTP response, saving a round trip.
 */
export async function handleUpdate(update: any): Promise<Record<string, unknown> | null> {
  if (update.pre_checkout_query) {
    const { handlePreCheckout } = await import("./payments.server");
    await handlePreCheckout(update.pre_checkout_query);
    return null;
  }

  const msg = update.message;
  if (msg?.successful_payment && msg.from) {
    const { handleSuccessfulPayment } = await import("./payments.server");
    await handleSuccessfulPayment(msg.from.id, msg.successful_payment);
    return null;
  }

  if (update.my_chat_member) {
    const status = update.my_chat_member.new_chat_member?.status;
    const id = update.my_chat_member.from?.id;
    if (id) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      await supabaseAdmin
        .from("bot_users")
        .update({ is_blocked: status === "kicked" || status === "left" })
        .eq("telegram_id", id);
    }
    return null;
  }

  if (!msg?.from || msg.chat?.type !== "private") return null;

  const s = await cachedSettings();
  const { getOrCreateUser } = await import("./bot.server");
  getOrCreateUser(msg.from, s).catch((e) => console.error("[bot] user upsert failed", e));

  const name = msg.from.first_name || msg.from.username || "do'st";
  return {
    method: "sendMessage",
    chat_id: msg.chat.id,
    parse_mode: "HTML",
    text:
      `<b>KinoSet</b> — salom, <b>${escapeHtml(name)}</b>!\n\n` +
      "Barcha kinolar, seriallar, multfilmlar va anime mini ilovada.\n" +
      "Obuna: oyiga atigi 10 Stars.\n\n" +
      `<i>Quyidagi tugmani bosing</i> — @${botUsername()}`,
    reply_markup: {
      inline_keyboard: [[{ text: "Ilovani ochish", web_app: { url: siteUrl(s) } }]],
    },
  };
}
