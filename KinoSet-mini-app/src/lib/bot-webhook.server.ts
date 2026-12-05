import { displayName, getOrCreateUser, getSettings, tg, type Settings } from "./bot.server";

const DEFAULT_SITE = "https://kinoset.lovable.app";

function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function siteUrl(s: Settings) {
  return (s.site_url || process.env.SITE_URL || DEFAULT_SITE).replace(/\/+$/, "");
}

function welcomeText(name: string) {
  return (
    "🍿 <b>KinoSet</b> — kinoning eng zo'r manzili!\n\n" +
    `Salom, <b>${escapeHtml(name)}</b>! 🎬\n` +
    "Premyeralar, seriallar, multfilmlar va anime — hammasi ilovada, bepul va cheksiz.\n\n" +
    "<i>Quyidagi tugmani bosib ilovani oching 👇</i>"
  );
}

export async function handleUpdate(update: any) {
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
    return;
  }

  const msg = update.message;
  if (!msg?.from) return;

  const s = await getSettings();
  const { user } = await getOrCreateUser(msg.from, s);

  await tg("sendMessage", {
    chat_id: user.telegram_id,
    text: welcomeText(displayName(user)),
    parse_mode: "HTML",
    reply_markup: {
      inline_keyboard: [[{ text: "🎬 Ilovani ochish", web_app: { url: siteUrl(s) } }]],
    },
  });
}
