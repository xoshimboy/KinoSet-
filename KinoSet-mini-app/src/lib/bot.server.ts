import { supabaseAdmin } from "@/integrations/supabase/client.server";

const API = () => `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}`;

export async function tg(method: string, body: Record<string, unknown>) {
  const res = await fetch(`${API()}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = (await res.json()) as { ok: boolean; result?: unknown; description?: string };
  if (!json.ok) console.error(`[tg] ${method} failed: ${json.description}`);
  return json;
}

export async function sendMessage(
  chat_id: number | string,
  text: string,
  keyboard?: Array<Array<{ text: string; url?: string; callback_data?: string }>>,
) {
  return tg("sendMessage", {
    chat_id,
    text,
    parse_mode: "HTML",
    disable_web_page_preview: true,
    ...(keyboard ? { reply_markup: { inline_keyboard: keyboard } } : {}),
  });
}

/* ------------------------- settings ------------------------- */

export type Settings = Record<string, string>;

export async function getSettings(): Promise<Settings> {
  const { data } = await supabaseAdmin.from("app_settings").select("key, value");
  const out: Settings = {};
  for (const r of data ?? []) out[r.key] = r.value ?? "";
  return out;
}

export function num(s: Settings, key: string, fallback: number) {
  const v = Number(s[key]);
  return Number.isFinite(v) && v > 0 ? v : fallback;
}

/* ------------------------- users ------------------------- */

export type BotUser = {
  telegram_id: number;
  username: string | null;
  first_name: string | null;
  watched_count: number;
  limit_count: number;
  xp: number;
  is_vip: boolean;
  vip_expires_at: string | null;
  vip_purchased_at: string | null;
  referred_by: number | null;
  joined_at: string;
  last_active_at: string;
  is_blocked: boolean;
  awaiting_receipt: boolean;
};

export async function getOrCreateUser(
  from: { id: number; username?: string; first_name?: string },
  settings: Settings,
): Promise<{ user: BotUser; created: boolean }> {
  const { data: existing } = await supabaseAdmin
    .from("bot_users")
    .select("*")
    .eq("telegram_id", from.id)
    .maybeSingle();

  if (existing) {
    await supabaseAdmin
      .from("bot_users")
      .update({
        last_active_at: new Date().toISOString(),
        is_blocked: false,
        username: from.username ?? existing.username,
        first_name: from.first_name ?? existing.first_name,
      })
      .eq("telegram_id", from.id);
    return { user: existing as BotUser, created: false };
  }

  const { data: created } = await supabaseAdmin
    .from("bot_users")
    .insert({
      telegram_id: from.id,
      username: from.username ?? null,
      first_name: from.first_name ?? null,
      limit_count: num(settings, "free_limit", 10),
    })
    .select("*")
    .single();

  return { user: created as BotUser, created: true };
}

export function displayName(u: { first_name?: string | null; username?: string | null; telegram_id?: number }) {
  return u.first_name || (u.username ? `@${u.username}` : `ID ${u.telegram_id ?? ""}`);
}

/* ------------------------- texts ------------------------- */

export const T = {
  welcome: (name: string, left: number) =>
    `🍿 <b>KinoSet</b> — kinoning eng zo'r manzili!\n\nSalom, <b>${name}</b>! 🎬\nBu yerda premyeralar, seriallar, multfilmlar va anime — hammasi bitta botda, HD sifatda va bepul boshlanadi.\n\n🎁 Barcha kinolar <b>bepul va cheksiz</b>\n⭐ Har kino uchun <b>+1 XP</b> va yangi daraja\n\n<i>Ekranni to'ldiring — kino boshlanadi 👇</i>`,
  limitOver: (watched: number, limit: number) =>
    `🚫 <b>Bepul limitingiz tugadi</b> (${watched}/${limit} kino ko'rdingiz).\n\nDavom etish uchun VIP oling — 3 oy davomida cheksiz kino 👇`,
  vipOffer: (priceLabel: string, months: number, card: string, owner: string) =>
    `💎 <b>VIP obuna — ${priceLabel}</b>\n\n✅ <b>${months} oy</b> davomida <b>cheksiz</b> kino\n✅ Yangi kinolarga birinchi bo'lib kirasiz\n✅ Reklama yo'q\n\n💳 Karta: <code>${card}</code>\n👤 Qabul qiluvchi: <b>${owner}</b>\n\nTo'lov qilgach, <b>chek rasmini</b> shu yerga yuboring. Admin tasdiqlagach VIP avtomatik faollashadi.`,
  receiptGot: "🧾 Chek qabul qilindi. Admin tekshirgach xabar beramiz (odatda 5–30 daqiqa).",
  vipApproved: (months: number, expires: string) =>
    `✅ <b>VIP faollashtirildi!</b>\n\n💎 ${months} oy davomida cheksiz kino\n📅 Amal qiladi: <b>${expires}</b>\n\nYoqimli tomosha! 🍿`,
  vipStatus: (expires: string) =>
    `💎 <b>VIP faol</b>\n📅 ${expires} gacha`,
  vipRejected:
    "❌ To'lov tasdiqlanmadi. Chek noaniq yoki noto'g'ri — admin bilan bog'laning.",
  noMovie: "😔 Bu kino topilmadi yoki hali yuklanmagan.",
};

export function mainKeyboard(siteUrl?: string) {
  const rows: Array<Array<{ text: string; url?: string; callback_data?: string }>> = [
    [{ text: "👤 Mening profilim", callback_data: "profile" }],
  ];
  if (siteUrl) rows.push([{ text: "🎬 Saytni ochish", web_app: { url: siteUrl } } as never]);
  return rows;
}

export function limitKeyboard() {
  return [
    [{ text: "💎 VIP olish", callback_data: "vip" }],
  ];
}

/* --------------- doimiy menyu (reply keyboard) --------------- */

export const MENU = {
  search: "🔎 QIDIRUV",
  top: "🏆 TOP KINOLAR",
  fresh: "🆕 YANGI KINOLAR",
  vip: "🆓 BEPUL",
  saved: "📁 SAQLANGANLAR",
  profile: "👤 PROFIL",
  random: "🎲 RANDOM KINO",
  request: "🎬 KINO SO'ROV",
  series: "📺 SERIALLAR",
  genres: "🎭 JANRLAR",
  promo: "🎟 PROMOKOD",
} as const;

export function menuKeyboard() {
  return {
    keyboard: [
      [{ text: MENU.search }, { text: MENU.top }],
      [{ text: MENU.fresh }, { text: MENU.series }],
      [{ text: MENU.saved }, { text: MENU.profile }],
      [{ text: MENU.random }, { text: MENU.request }],
      [{ text: MENU.genres }, { text: MENU.promo }],
    ],
    resize_keyboard: true,
    is_persistent: true,
    input_field_placeholder: "Kino nomini yoki kodini yozing… 🍿",
  };
}

export async function sendWithMenu(chat_id: number | string, text: string) {
  return tg("sendMessage", {
    chat_id,
    text,
    parse_mode: "HTML",
    disable_web_page_preview: true,
    reply_markup: menuKeyboard(),
  });
}

/* ------------------- kanal posti (chiroyli karta) ------------------- */

export type ChannelMovie = {
  id: string;
  code?: number | null;
  title_uz: string;
  title_original?: string | null;
  genre?: string[] | null;
  year?: number | null;
  country?: string | null;
  quality?: string | null;
  rating?: number | null;
  duration?: number | null;
  poster_url?: string | null;
  banner_url?: string | null;
};

function hashTags(genre?: string[] | null) {
  return (genre ?? [])
    .slice(0, 3)
    .map((g) => "#" + g.trim().replace(/[\s'`-]+/g, "_"))
    .join(" ");
}

/** Rasmdagidek ramkali karta ko'rinishidagi caption */
export function movieCardCaption(m: ChannelMovie, brand: string, botName: string) {
  const line = "━━━━━━━━━━━━━━";
  return [
    `╭────〔 🎬 <b>${brand}</b> 〕────╮`,
    "",
    `🎬 <b>Nomi:</b> ${m.title_uz}${m.title_original ? ` <i>(${m.title_original})</i>` : ""}`,
    hashTags(m.genre) ? `🎭 <b>Janr:</b> ${hashTags(m.genre)}` : null,
    m.year ? `📅 <b>Yili:</b> ${m.year}` : null,
    m.country ? `🌍 <b>Davlat:</b> ${m.country}` : null,
    `🗣 <b>Tili:</b> O'zbek`,
    m.quality ? `🎥 <b>Sifati:</b> ${m.quality}` : null,
    line,
    m.rating ? `⭐ <b>IMDb:</b> ${Number(m.rating).toFixed(1)}` : null,
    m.duration ? `🕐 <b>Davomiyligi:</b> ${m.duration} min` : null,
    line,
    m.code ? `🔑 <b>Kino kodi:</b> <code>${m.code}</code>` : null,
    "",
    `🍿 @${botName.replace("@", "")}`,
    `╰─────────────────╯`,
  ]
    .filter(Boolean)
    .join("\n");
}

export function channelLink(raw?: string) {
  const v = (raw ?? "").trim().replace(/^@/, "");
  if (!v) return null;
  if (v.startsWith("http")) return v;
  if (/^-?\d+$/.test(v)) {
    const id = v.replace(/^-/, "").replace(/^100/, "");
    return `https://t.me/c/${id}`;
  }
  return `https://t.me/${v}`;
}
