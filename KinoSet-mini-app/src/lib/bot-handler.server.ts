import { supabaseAdmin } from "@/integrations/supabase/client.server";
import {
  T,
  channelLink,
  displayName,
  getOrCreateUser,
  getSettings,
  mainKeyboard,
  MENU,
  menuKeyboard,
  movieCardCaption,
  num,
  sendMessage,
  tg,
  type BotUser,
  type Settings,
} from "./bot.server";
import { GENRES } from "./genres";

type TgUser = { id: number; username?: string; first_name?: string };

const DEFAULT_SITE = "https://kinoset.lovable.app";

function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function siteUrl(s: Settings) {
  return (s.site_url || process.env.SITE_URL || DEFAULT_SITE).replace(/\/+$/, "");
}

function adminIds(s: Settings): number[] {
  const fromEnv = process.env.ADMIN_TELEGRAM_ID ?? "";
  return `${s.admin_telegram_id ?? ""},${fromEnv}`
    .split(/[,\s]+/)
    .map((v) => Number(v))
    .filter((v) => Number.isFinite(v) && v > 0);
}

/* ---------------- majburiy obuna ---------------- */

function requiredChannels(s: Settings): string[] {
  if (s.force_sub_enabled !== "1") return [];
  return (s.required_channels ?? "")
    .split(/[,\s]+/)
    .map((c) => c.trim())
    .filter(Boolean)
    .map((c) => (c.startsWith("@") || c.startsWith("-") ? c : `@${c}`));
}

/** true = hammasiga obuna. Aks holda tugmalar bilan xabar yuboriladi. */
async function ensureSubscribed(chatId: number, s: Settings): Promise<boolean> {
  const channels = requiredChannels(s);
  if (channels.length === 0) return true;
  // Barcha kanallarni parallel tekshiramiz — /start sekinlashmasligi uchun.
  const results = await Promise.all(
    channels.map(async (ch) => {
      const r = (await tg("getChatMember", { chat_id: ch, user_id: chatId })) as {
        ok: boolean;
        result?: { status?: string };
      };
      if (!r.ok) return null; // bot kanalda admin bo'lmasa — o'tkazib yuboramiz
      const st = r.result?.status ?? "left";
      return st === "left" || st === "kicked" ? ch : null;
    }),
  );
  const missing = results.filter((c): c is string => c !== null);
  if (missing.length === 0) return true;
  await tg("sendMessage", {
    chat_id: chatId,
    text:
      "📢 <b>Bir daqiqa!</b>\n\n" +
      "Bu bizning <b>kichik taximiz</b> 🤍 — loyihani tekin ushlab turish uchun " +
      "quyidagi kanal(lar)ga obuna bo'lishingizni so'raymiz.\n\n" +
      "Obuna — bu bizga qo'ygan qo'llovingiz. Rahmat! 🙏\n\n" +
      "Obuna bo'lgach «✅ Tekshirdim» tugmasini bosing va kinoni oling 🍿",
    parse_mode: "HTML",
    reply_markup: {
      inline_keyboard: [
        ...missing.map((c) => [
          { text: `➕ ${c}`, url: `https://t.me/${c.replace("@", "")}` },
        ]),
        [{ text: "✅ Tekshirdim", callback_data: "checksub" }],
      ],
    },
  });
  return false;
}

export function isVipActive(u: BotUser): boolean {
  if (!u.is_vip) return false;
  if (!u.vip_expires_at) return true;
  return new Date(u.vip_expires_at).getTime() > Date.now();
}

function brandName(s: Settings) {
  return s.brand_name || "KINOSET";
}

function botUsername(s: Settings) {
  return (s.bot_username || process.env.TELEGRAM_BOT_USERNAME || "KinoSet_bot").replace("@", "");
}

function protectContent(s: Settings) {
  return s.protect_content === "1";
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("uz-UZ", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

async function profileText(u: BotUser): Promise<string> {
  const vipLine = `🍿 Barcha kinolar: <b>bepul va cheksiz</b>`;
  return (
    `👤 <b>${displayName(u)}</b>\n\n` +
    `⭐ XP: <b>${u.xp}</b>\n` +
    `🎬 Ko'rilgan: <b>${u.watched_count}</b>\n` +
    vipLine
  );
}

async function sendVip(chatId: number, _s: Settings) {
  await sendMessage(chatId, "🎉 <b>KinoSet'da barcha kinolar bepul va cheksiz!</b>\n\nKino nomini yoki kodini yozing 🍿");
}

export async function _oldSendVip(chatId: number, s: Settings) {
  const label = s.vip_price_label || `${num(s, "vip_price", 49900).toLocaleString("ru-RU")} so'm`;
  const months = num(s, "vip_months", 3);
  await sendMessage(
    chatId,
    T.vipOffer(label, months, s.card_number || "—", s.card_owner || "KinoSet"),
  );
  await supabaseAdmin.from("bot_users").update({ awaiting_receipt: true }).eq("telegram_id", chatId);
}

async function deliverMovie(u: BotUser, movieId: string, partNumber?: number, forceFull = false) {
  const { data: movie } = await supabaseAdmin
    .from("movies")
    .select("id, title_uz, title_original, year, description, poster_url, tg_file_id, telegram_url")
    .eq("id", movieId)
    .maybeSingle();

  if (!movie) {
    await sendMessage(u.telegram_id, T.noMovie);
    return;
  }

  const { data: parts } = await supabaseAdmin
    .from("movie_parts")
    .select("id, part_number, title, tg_file_id, video_url")
    .eq("movie_id", movie.id)
    .order("part_number");

  // Ko'p qismli kino: qism tanlanmagan bo'lsa — qismlar ro'yxatini yuboramiz
  if (!forceFull && (parts?.length ?? 0) === 1 && !partNumber && !movie.tg_file_id) {
    return void (await deliverMovie(u, movie.id, parts![0].part_number));
  }
  if (!forceFull && (parts?.length ?? 0) > 1 && !partNumber) {
    const rows: Array<Array<{ text: string; callback_data: string }>> = [];
    for (let i = 0; i < parts!.length; i += 3) {
      rows.push(
        parts!.slice(i, i + 3).map((p) => ({
          text: p.title || `${p.part_number}-qism`,
          callback_data: `p_${movie.id}_${p.part_number}`,
        })),
      );
    }
    if (movie.tg_file_id) {
      rows.push([{ text: "🎬 To'liq kino", callback_data: `full_${movie.id}` }]);
    }
    await tg("sendMessage", {
      chat_id: u.telegram_id,
      text: `🎬 <b>${movie.title_uz}</b>\n\n📺 Jami <b>${parts!.length}</b> qism. Qaysi qismni ko'rasiz?`,
      parse_mode: "HTML",
      reply_markup: { inline_keyboard: rows },
    });
    return;
  }


  const part = partNumber ? parts?.find((p) => p.part_number === partNumber) : undefined;
  if (partNumber && !part) {
    await sendMessage(u.telegram_id, T.noMovie);
    return;
  }

  const caption =
    `🎬 <b>${movie.title_uz}</b>${movie.year ? ` (${movie.year})` : ""}\n` +
    (part ? `📺 <b>${part.title || `${part.part_number}-qism`}</b>\n` : "") +
    (movie.title_original ? `<i>${movie.title_original}</i>\n` : "") +
    `\n⭐ +1 XP · 🍿 Barcha kinolar bepul`;

  const fileId = part ? part.tg_file_id : movie.tg_file_id;
  const url = part ? part.video_url : movie.telegram_url;

  let delivered = false;
  if (fileId) {
    const r = await tg("sendVideo", {
      chat_id: u.telegram_id,
      video: fileId,
      caption,
      parse_mode: "HTML",
      protect_content: protectContent(await getSettings()),
      reply_markup: {
        inline_keyboard: [
          [
            { text: "💾 Saqlash", callback_data: `sv_${movie.id}` },
            { text: "🔗 Ulashish", switch_inline_query: movie.title_uz },
          ],
        ],
      },
    });
    delivered = r.ok;
  } else if (url && !url.includes("?start=")) {
    const r = await sendMessage(u.telegram_id, `${caption}\n\n▶️ ${url}`);
    delivered = r.ok;
  }

  if (!delivered) {
    await sendMessage(u.telegram_id, T.noMovie);
    return;
  }

  // Keyingi qism tugmasi
  if (part && parts) {
    const next = parts.find((p) => p.part_number === part.part_number + 1);
    if (next) {
      await tg("sendMessage", {
        chat_id: u.telegram_id,
        text: `▶️ Keyingi: <b>${next.title || `${next.part_number}-qism`}</b>`,
        parse_mode: "HTML",
        reply_markup: {
          inline_keyboard: [
            [
              {
                text: `${next.part_number}-qismni ko'rish`,
                callback_data: `p_${movie.id}_${next.part_number}`,
              },
            ],
          ],
        },
      });
    }
  }

  await supabaseAdmin
    .from("bot_users")
    .update({
      watched_count: u.watched_count + 1,
      xp: u.xp + 1,
      last_active_at: new Date().toISOString(),
    })
    .eq("telegram_id", u.telegram_id);
  await supabaseAdmin
    .from("watch_log")
    .insert({
      telegram_id: u.telegram_id,
      movie_id: movie.id,
      title: part ? `${movie.title_uz} — ${part.title || `${part.part_number}-qism`}` : movie.title_uz,
    });
  await supabaseAdmin.from("click_stats").insert({ movie_id: movie.id });
}

/* ---------------- kino ro'yxatlari (menyu) ---------------- */

type MovieRow = { id: string; title_uz: string; year: number | null; category?: string | null };

function movieListKeyboard(movies: MovieRow[]) {
  return movies.map((m) => [
    {
      text: `🎬 ${m.title_uz.trim()}${m.year ? ` (${m.year})` : ""}`,
      callback_data: `m_${m.id}`,
    },
  ]);
}

async function sendMovieList(chatId: number, title: string, movies: MovieRow[]) {
  if (movies.length === 0) {
    await sendMessage(chatId, "😔 Hozircha bu bo'limda kino yo'q. Tez orada qo'shiladi!");
    return;
  }
  await tg("sendMessage", {
    chat_id: chatId,
    text: title,
    parse_mode: "HTML",
    reply_markup: { inline_keyboard: movieListKeyboard(movies) },
  });
}

const MOVIE_COLS = "id, title_uz, year, category";

async function topMovies() {
  const { data } = await supabaseAdmin
    .from("movies")
    .select(MOVIE_COLS)
    .order("views_count", { ascending: false })
    .limit(10);
  return (data ?? []) as MovieRow[];
}

async function freshMovies() {
  const { data } = await supabaseAdmin
    .from("movies")
    .select(MOVIE_COLS)
    .order("created_at", { ascending: false })
    .limit(10);
  return (data ?? []) as MovieRow[];
}

async function seriesMovies() {
  const { data } = await supabaseAdmin
    .from("movies")
    .select(MOVIE_COLS)
    .in("category", ["serial", "anime"])
    .order("created_at", { ascending: false })
    .limit(10);
  return (data ?? []) as MovieRow[];
}

async function randomMovie(): Promise<MovieRow | null> {
  const { count } = await supabaseAdmin
    .from("movies")
    .select("id", { count: "exact", head: true });
  const total = count ?? 0;
  if (total === 0) return null;
  const offset = Math.floor(Math.random() * total);
  const { data } = await supabaseAdmin.from("movies").select(MOVIE_COLS).range(offset, offset);
  return ((data ?? [])[0] as MovieRow) ?? null;
}

async function searchMovies(q: string) {
  const { data } = await supabaseAdmin
    .from("movies")
    .select(MOVIE_COLS)
    .or(`title_uz.ilike.%${q}%,title_original.ilike.%${q}%`)
    .limit(10);
  return (data ?? []) as MovieRow[];
}

async function movieByCode(code: number) {
  const { data } = await supabaseAdmin
    .from("movies")
    .select(MOVIE_COLS)
    .eq("code", code)
    .maybeSingle();
  return (data as MovieRow | null) ?? null;
}

async function genreMovies(label: string) {
  const { data } = await supabaseAdmin
    .from("movies")
    .select(MOVIE_COLS)
    .contains("genre", [label])
    .order("views_count", { ascending: false })
    .limit(12);
  return (data ?? []) as MovieRow[];
}

function genresKeyboard() {
  const rows: Array<Array<{ text: string; callback_data: string }>> = [];
  for (let i = 0; i < GENRES.length; i += 2) {
    rows.push(
      GENRES.slice(i, i + 2).map((g) => ({
        text: `${g.emoji} ${g.label}`,
        callback_data: `g_${g.slug}`,
      })),
    );
  }
  return rows;
}

async function savedMovies(telegramId: number) {
  const { data } = await supabaseAdmin
    .from("bot_saved")
    .select("movie_id, movies(id, title_uz, year, category)")
    .eq("telegram_id", telegramId)
    .order("created_at", { ascending: false })
    .limit(20);
  return ((data ?? []).map((r: any) => r.movies).filter(Boolean)) as MovieRow[];
}

export async function handleUpdate(update: any) {
  const s = await getSettings();

  if (update.my_chat_member) {
    const status = update.my_chat_member.new_chat_member?.status;
    const id = update.my_chat_member.from?.id;
    if (id) {
      await supabaseAdmin
        .from("bot_users")
        .update({ is_blocked: status === "kicked" || status === "left" })
        .eq("telegram_id", id);
    }
    return;
  }

  if (update.callback_query) {
    const cq = update.callback_query;
    const from: TgUser = cq.from;
    const data: string = cq.data ?? "";
    await tg("answerCallbackQuery", { callback_query_id: cq.id });

    if (data.startsWith("pay_ok_") || data.startsWith("pay_no_")) {
      const admins = adminIds(s);
      if (!admins.includes(from.id)) return;
      const paymentId = data.slice(7);
      await reviewPayment(paymentId, data.startsWith("pay_ok_"), `tg:${from.id}`, s);
      await tg("editMessageReplyMarkup", {
        chat_id: cq.message.chat.id,
        message_id: cq.message.message_id,
        reply_markup: { inline_keyboard: [] },
      });
      await sendMessage(
        from.id,
        data.startsWith("pay_ok_") ? "✅ To'lov tasdiqlandi." : "❌ To'lov rad etildi.",
      );
      return;
    }

    const { user } = await getOrCreateUser(from, s);
    if (data === "vip") return void (await sendVip(user.telegram_id, s));
    if (data === "checksub") {
      const ok = await ensureSubscribed(user.telegram_id, s);
      if (ok)
        await sendMessage(
          user.telegram_id,
          "✅ Rahmat! Endi kinolarni bemalol ko'rishingiz mumkin.",
          mainKeyboard(siteUrl(s)),
        );
      return;
    }
    if (data.startsWith("p_")) {
      const rest = data.slice(2);
      const i = rest.lastIndexOf("_");
      const movieId = rest.slice(0, i);
      const n = Number(rest.slice(i + 1));
      if (!(await ensureSubscribed(user.telegram_id, s))) return;
      if (movieId && Number.isFinite(n)) await deliverMovie(user, movieId, n);
      return;
    }
    if (data === "profile")
      return void (await sendMessage(user.telegram_id, await profileText(user), mainKeyboard(siteUrl(s))));
    if (data.startsWith("sv_")) {
      const movieId = data.slice(3);
      const { data: exists } = await supabaseAdmin
        .from("bot_saved")
        .select("id")
        .eq("telegram_id", user.telegram_id)
        .eq("movie_id", movieId)
        .maybeSingle();
      if (exists) {
        await supabaseAdmin.from("bot_saved").delete().eq("id", exists.id);
        await sendMessage(user.telegram_id, "🗑 Saqlanganlardan olib tashlandi.");
      } else {
        await supabaseAdmin.from("bot_saved").insert({ telegram_id: user.telegram_id, movie_id: movieId });
        await sendMessage(user.telegram_id, "💾 Saqlandi! «📁 SAQLANGANLAR» bo'limida turadi.");
      }
      return;
    }
    if (data.startsWith("g_")) {
      const g = GENRES.find((x) => x.slug === data.slice(2));
      if (!g) return;
      await sendMovieList(
        user.telegram_id,
        `${g.emoji} <b>${g.label}</b> janridagi kinolar:`,
        await genreMovies(g.label),
      );
      return;
    }
    if (data.startsWith("full_")) {
      if (!(await ensureSubscribed(user.telegram_id, s))) return;
      await deliverMovie(user, data.slice(5), undefined, true);
      return;
    }
    if (data.startsWith("m_")) {
      if (!(await ensureSubscribed(user.telegram_id, s))) return;
      await deliverMovie(user, data.slice(2));
      return;
    }
    return;
  }

  const msg = update.message ?? update.edited_message;
  if (!msg?.from) return;
  const from: TgUser = msg.from;
  const { user } = await getOrCreateUser(from, s);
  const text: string = msg.text ?? "";

  const isAdmin = adminIds(s).includes(user.telegram_id);

  // Admin: video yuborsa — AI avtomatik taniydi va bazaga qo'shadi
  if (isAdmin && (msg.video || msg.animation || msg.video_note || (msg.document && /video/.test(msg.document.mime_type ?? "")))) {
    const f = msg.video ?? msg.animation ?? msg.video_note ?? msg.document;
    if (s.ai_auto_add === "0") {
      await sendMessage(user.telegram_id, `🎞 <b>file_id</b>\n\n<code>${f.file_id}</code>`);
      return;
    }
    const pendingKey = `ai_pending_${user.telegram_id}`;
    const { error: pendingError } = await supabaseAdmin.from("app_settings").upsert({ key: pendingKey, value: f.file_id });
    if (pendingError) {
      await sendMessage(user.telegram_id, "❌ Kino ma'lumotini saqlab bo'lmadi. Iltimos, videoni qayta yuboring.");
      return;
    }
    await sendMessage(user.telegram_id, "🤖 <b>AI kinoni tanimoqda…</b>\nBir necha soniya kuting ⏳");
    const hint = [msg.caption, f.file_name].filter(Boolean).join(" | ");
    try {
      const { aiAddMovie } = await import("./ai-movie.server");
      const r = await aiAddMovie({ fileId: f.file_id, hint, mime: f.mime_type, fileSize: f.file_size });
      if (r.ok) {
        await supabaseAdmin.from("app_settings").delete().eq("key", pendingKey).eq("value", f.file_id);
        await sendMessage(
          user.telegram_id,
          `✅ <b>Kino qo'shildi!</b>\n\n🎬 ${escapeHtml(r.title)}${r.code ? `\n🔑 Kod: <code>${r.code}</code>` : ""}\n${r.hasPoster ? "🖼 Poster topildi" : "🖼 Poster topilmadi — admin paneldan qo'ying"}`,
          [[{ text: "🛠 Admin panelda tahrirlash", url: `${siteUrl(s)}/admin` }]],
        );
      } else {
        await sendMessage(user.telegram_id, `🤔 <b>${escapeHtml(r.reason)}.</b>\n\nKino nomini yozib yuboring.`);
      }
    } catch {
      await sendMessage(user.telegram_id, "❌ Kinoni aniqlab bo'lmadi. Kino nomini yozib qayta urinib ko'ring.");
    }
    return;
  }

  // Admin AI so'ragan nomni yozdi
  if (isAdmin && text && !text.startsWith("/") && s[`ai_pending_${user.telegram_id}`]) {
    const pendingKey = `ai_pending_${user.telegram_id}`;
    const fileId = s[pendingKey];
    await sendMessage(user.telegram_id, "🤖 Ma'lumotlar qidirilmoqda…");
    try {
      const { aiAddMovie } = await import("./ai-movie.server");
      const r = await aiAddMovie({ fileId, titleOverride: text });
      if (r.ok) {
        await supabaseAdmin.from("app_settings").delete().eq("key", pendingKey).eq("value", fileId);
        await sendMessage(user.telegram_id, `✅ <b>Kino qo'shildi!</b>\n\n🎬 ${escapeHtml(r.title)}${r.code ? `\n🔑 Kod: <code>${r.code}</code>` : ""}\n${r.hasPoster ? "🖼 Poster topildi" : "🖼 Poster topilmadi — admin paneldan qo'ying"}`);
      } else {
        await sendMessage(user.telegram_id, `🤔 ${escapeHtml(r.reason)}. Kino nomini boshqacha yozib ko'ring.`);
      }
    } catch {
      await sendMessage(user.telegram_id, "❌ Ma'lumotlarni olib bo'lmadi. Kino nomini qayta yuborib urinib ko'ring.");
    }
    return;
  }

  // Payment receipt (photo or document)
  if (msg.photo || msg.document) {
    if (isAdmin && msg.document) {
      await sendMessage(
        user.telegram_id,
        `🎞 <b>file_id</b>\n\n<code>${msg.document.file_id}</code>`,
      );
      return;
    }
    if (!isAdmin) return; // VIP to'lovlari o'chirilgan
    const fileId = msg.photo ? msg.photo[msg.photo.length - 1].file_id : msg.document.file_id;
    const { data: payment } = await supabaseAdmin
      .from("payments")
      .insert({
        telegram_id: user.telegram_id,
        file_id: fileId,
        amount: num(s, "vip_price", 49900),
        months_granted: num(s, "vip_months", 3),
      })
      .select("id")
      .single();
    await supabaseAdmin
      .from("bot_users")
      .update({ awaiting_receipt: false })
      .eq("telegram_id", user.telegram_id);
    await sendMessage(user.telegram_id, T.receiptGot);

    const label = s.vip_price_label || `${num(s, "vip_price", 49900).toLocaleString("ru-RU")} so'm`;
    for (const admin of adminIds(s)) {
      await tg("sendPhoto", {
        chat_id: admin,
        photo: fileId,
        caption: `🧾 Yangi VIP to'lov cheki\n👤 ${displayName(user)} (ID: ${user.telegram_id})\n💰 ${label}`,
        reply_markup: {
          inline_keyboard: [
            [
              { text: "✅ Tasdiqlash", callback_data: `pay_ok_${payment?.id}` },
              { text: "❌ Rad etish", callback_data: `pay_no_${payment?.id}` },
            ],
          ],
        },
      });
    }
    return;
  }

  if (text.startsWith("/start")) {
    const payload = text.split(" ")[1] ?? "";
    if (payload === "vip") {
      await sendVip(user.telegram_id, s);
      return;
    }
    if (payload.startsWith("movie_")) {
      if (!(await ensureSubscribed(user.telegram_id, s))) return;
      const raw = payload.slice(6);
      const mp = raw.match(/^(.+)_p(\d+)$/);
      if (mp) await deliverMovie(user, mp[1], Number(mp[2]));
      else await deliverMovie(user, raw);
      return;
    }
    // Majburiy obuna — eng birinchi. Obuna bo'lmagan foydalanuvchiga boshqa hech narsa yuborilmaydi.
    if (!(await ensureSubscribed(user.telegram_id, s))) return;

    // Bitta xabar + doimiy menyu: tez va ortiqcha xabarlarsiz.
    await tg("sendMessage", {
      chat_id: user.telegram_id,
      text:
        T.welcome(displayName(user), 0) +
        "\n\n👇 Pastdagi menyudan tanlang yoki kino nomini/kodini yozing.",
      parse_mode: "HTML",
      disable_web_page_preview: true,
      reply_markup: menuKeyboard(),
    });
    await sendMessage(
      user.telegram_id,
      "🎬 <b>Bugun nima ko'ramiz?</b>",
      mainKeyboard(siteUrl(s)),
    );
    return;
  }

  if (text === "/profil" || text === "/profile" || text === "/me") {
    await sendMessage(user.telegram_id, await profileText(user), mainKeyboard(siteUrl(s)));
    return;
  }
  if (text === "/vip") return void (await sendVip(user.telegram_id, s));

  /* ---------- doimiy menyu tugmalari ---------- */
  if (text === MENU.profile || text === "/menu") {
    if (text === MENU.profile) {
      await sendMessage(user.telegram_id, await profileText(user), mainKeyboard(siteUrl(s)));
    } else {
      await tg("sendMessage", {
        chat_id: user.telegram_id,
        text: "👇 <b>Menyu</b>",
        parse_mode: "HTML",
        reply_markup: menuKeyboard(),
      });
    }
    return;
  }
  if (text === MENU.vip) return void (await sendVip(user.telegram_id, s));
  if (text === MENU.top) {
    await sendMovieList(user.telegram_id, "🏆 <b>TOP kinolar</b> — eng ko'p ko'rilganlar:", await topMovies());
    return;
  }
  if (text === MENU.fresh) {
    await sendMovieList(user.telegram_id, "🆕 <b>Yangi kinolar</b>:", await freshMovies());
    return;
  }
  if (text === MENU.series) {
    await sendMovieList(
      user.telegram_id,
      "📺 <b>Seriallar va anime</b> — qismlari bilan:",
      await seriesMovies(),
    );
    return;
  }
  if (text === MENU.random) {
    const r = await randomMovie();
    if (!r) return void (await sendMessage(user.telegram_id, T.noMovie));
    await sendMovieList(user.telegram_id, "🎲 <b>Tasodifiy tanlov:</b>", [r]);
    return;
  }
  if (text === MENU.saved) {
    await sendMovieList(
      user.telegram_id,
      "📁 <b>Saqlangan kinolaringiz</b>:",
      await savedMovies(user.telegram_id),
    );
    return;
  }
  if (text === MENU.genres) {
    await tg("sendMessage", {
      chat_id: user.telegram_id,
      text: "🎭 <b>Janrlar</b>\n\nJanrni tanlang — eng zo'r kinolar chiqadi 👇",
      parse_mode: "HTML",
      reply_markup: { inline_keyboard: genresKeyboard() },
    });
    return;
  }
  if (text === MENU.request) {
    await sendMessage(
      user.telegram_id,
      "🎬 <b>Kino so'rov</b>\n\nQaysi kinoni xohlaysiz? Shu ko'rinishda yozing:\n<code>/sorov Yura davri dunyosi 4</code>\n\nAdmin ko'rib, botga qo'shadi ✅",
    );
    return;
  }
  if (text === MENU.search) {
    await sendMessage(
      user.telegram_id,
      "🔎 <b>Qidiruv</b>\n\nKino <b>nomini</b> yoki <b>kodini</b> yozib yuboring — masalan <code>Turbo</code> yoki <code>830</code>",
    );
    return;
  }

  /* ---------- kino so'rovi ---------- */
  const reqMatch = text.match(/^\/sorov\s+(.{2,200})$/i);
  if (reqMatch) {
    await supabaseAdmin
      .from("movie_requests")
      .insert({ telegram_id: user.telegram_id, text: reqMatch[1].trim() });
    await sendMessage(
      user.telegram_id,
      "✅ <b>So'rovingiz qabul qilindi!</b>\n\nAdmin ko'rib chiqadi va kino qo'shilgach xabar beramiz 🍿",
    );
    for (const a of adminIds(s)) {
      await sendMessage(
        a,
        `🎬 <b>Yangi kino so'rovi</b>\n👤 ${displayName(user)} (ID: ${user.telegram_id})\n📝 ${reqMatch[1].trim()}`,
      );
    }
    return;
  }

  /* ---------- kino kodi orqali qidirish ---------- */
  if (/^\d{2,7}$/.test(text.trim())) {
    const m = await movieByCode(Number(text.trim()));
    if (!m) {
      await sendMessage(
        user.telegram_id,
        `❌ <b>${text.trim()}</b> kodli kino topilmadi.\n\nKodni kanaldagi post ostidan oling yoki nomini yozib qidiring.`,
      );
      return;
    }
    if (!(await ensureSubscribed(user.telegram_id, s))) return;
    await deliverMovie(user, m.id);
    return;
  }
  if (text === MENU.promo) {
    await sendMessage(
      user.telegram_id,
      "🎟 <b>Promokod</b>\n\nKodni shu yerga yozib yuboring — bepul kinolar qo'shiladi.",
    );
    return;
  }

  /* ---------- admin buyruqlari ---------- */
  if (text === "/panel" || text === "/admin") {
    if (!isAdmin) return; // boshqalarga hech nima chiqmaydi
    await tg("sendMessage", {
      chat_id: user.telegram_id,
      text:
        "🛠 <b>Admin panel</b>\n\nMobil brauzerda ochish uchun tugmani bosing va parolingizni kiriting.",
      parse_mode: "HTML",
      reply_markup: {
        inline_keyboard: [
          [{ text: "🛠 Panelni ochish", url: `${siteUrl(s)}/admin` }],
          [{ text: "📊 Statistika", callback_data: "noop" }],
        ],
      },
    });
    return;
  }

  if (text === "/stats" || text === "/statistika") {
    if (!isAdmin) return;
    await sendMessage(user.telegram_id, await statsText());
    return;
  }

  /* ---------- promokod ---------- */
  const promoMatch = text.match(/^\/promo(?:kod)?\s+(\S+)$/i);
  const bareCode = /^[A-Za-z0-9_-]{3,20}$/.test(text) && !text.startsWith("/") ? text : null;
  const code = promoMatch?.[1] ?? bareCode;
  if (code) {
    const { redeemPromoCode } = await import("./promo.server");
    const r = await redeemPromoCode(supabaseAdmin, code, { telegramId: user.telegram_id });
    if (r.ok) {
      await supabaseAdmin
        .from("bot_users")
        .update({
          limit_count: user.limit_count + r.movies,
          xp: user.xp + r.xp,
        })
        .eq("telegram_id", user.telegram_id);
      await sendMessage(
        user.telegram_id,
        `🎁 <b>Promokod qabul qilindi!</b>\n\n🎬 +${r.movies} ta bepul kino${r.xp ? `\n⭐ +${r.xp} XP` : ""}\n\nYoqimli tomosha!`,
        mainKeyboard(siteUrl(s)),
      );
    } else if (promoMatch) {
      await sendMessage(user.telegram_id, `❌ ${r.error}`);
    } else {
      await sendMovieList(
        user.telegram_id,
        `🔎 <b>«${code}»</b> bo'yicha natijalar:`,
        await searchMovies(code),
      );
    }
    return;
  }

  if (text.trim().length >= 2 && !text.startsWith("/")) {
    await sendMovieList(
      user.telegram_id,
      `🔎 <b>«${text.trim()}»</b> bo'yicha natijalar:`,
      await searchMovies(text.trim()),
    );
    return;
  }

  await tg("sendMessage", {
    chat_id: user.telegram_id,
    text: "Menyudan tanlang 👇",
    parse_mode: "HTML",
    reply_markup: menuKeyboard(),
  });
}

/* ---------------- admin statistikasi ---------------- */

async function statsText(): Promise<string> {
  const dayStart = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const [users, vips, movies, watchedToday, newToday, pending] = await Promise.all([
    supabaseAdmin.from("bot_users").select("telegram_id", { count: "exact", head: true }),
    supabaseAdmin
      .from("bot_users")
      .select("telegram_id", { count: "exact", head: true })
      .eq("is_vip", true),
    supabaseAdmin.from("movies").select("id", { count: "exact", head: true }),
    supabaseAdmin.from("watch_log").select("id", { count: "exact", head: true }).gte("watched_at", dayStart),
    supabaseAdmin
      .from("bot_users")
      .select("telegram_id", { count: "exact", head: true })
      .gte("joined_at", dayStart),
    supabaseAdmin
      .from("payments")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
  ]);
  return (
    `📊 <b>Statistika</b>\n\n` +
    `👥 Foydalanuvchilar: <b>${users.count ?? 0}</b>\n` +
    `🆕 Bugun qo'shilgan: <b>${newToday.count ?? 0}</b>\n` +
    `💎 VIP: <b>${vips.count ?? 0}</b>\n` +
    `🎬 Kinolar: <b>${movies.count ?? 0}</b>\n` +
    `👁 Bugun ko'rilgan: <b>${watchedToday.count ?? 0}</b>\n` +
    `🧾 Kutayotgan to'lovlar: <b>${pending.count ?? 0}</b>`
  );
}

/* ---------------- adminni yangi kino haqida ogohlantirish ---------------- */

export async function notifyMovieAdded(movieId: string) {
  const s = await getSettings();
  const { data: movie } = await supabaseAdmin
    .from("movies")
    .select("id, title_uz, year, poster_url, tg_file_id, category")
    .eq("id", movieId)
    .maybeSingle();
  if (!movie) return { ok: false as const, error: "Kino topilmadi" };

  const admins = adminIds(s);
  if (admins.length === 0) return { ok: false as const, error: "Admin Telegram ID sozlanmagan" };

  const botName = s.bot_username || process.env.TELEGRAM_BOT_USERNAME || "KinoSet_bot";
  const caption =
    `✅ <b>Kino qo'shildi</b>\n\n` +
    `🎬 <b>${movie.title_uz}</b>${movie.year ? ` (${movie.year})` : ""}\n` +
    `🗂 Turkum: ${movie.category ?? "kino"}\n` +
    (movie.tg_file_id ? `🎞 Video biriktirilgan` : `⚠️ Video hali yo'q — videoni shu yerga forward qiling, bot file_id beradi`) +
    `\n\n🔗 https://t.me/${botName.replace("@", "")}?start=movie_${movie.id}`;

  let sent = 0;
  for (const a of admins) {
    const r = movie.poster_url
      ? await tg("sendPhoto", { chat_id: a, photo: movie.poster_url, caption, parse_mode: "HTML" })
      : await sendMessage(a, caption);
    if (r.ok) sent++;
  }

  // kanalga avtomatik post (agar yoqilgan bo'lsa)
  if (s.channel_autopost === "1") await postMovieToChannel(movieId).catch(() => null);

  return { ok: sent > 0, sent };
}

/* ---------------- kanalga chiroyli post ---------------- */

export async function postMovieToChannel(movieId: string) {
  const s = await getSettings();
  const target = (s.channel_id || s.post_channel || "").trim();
  if (!target) return { ok: false as const, error: "Kanal sozlanmagan (Sozlamalar → Kanal)" };

  const { data: movie } = await supabaseAdmin
    .from("movies")
    .select(
      "id, code, title_uz, title_original, genre, year, country, quality, rating, duration, poster_url, banner_url",
    )
    .eq("id", movieId)
    .maybeSingle();
  if (!movie) return { ok: false as const, error: "Kino topilmadi" };

  const bot = botUsername(s);
  const caption = movieCardCaption(movie as never, brandName(s), bot);
  const link = channelLink(target);
  const keyboard = [
    [{ text: "KINO KO'RISH 👁", url: `https://t.me/${bot}?start=movie_${movie.id}` }],
    ...(link ? [[{ text: "BIZNING KANAL 📡", url: link }]] : []),
  ];

  const chat_id = /^-?\d+$/.test(target) ? Number(target) : target.startsWith("@") ? target : `@${target}`;
  const photo = movie.banner_url || movie.poster_url;
  const r = photo
    ? await tg("sendPhoto", {
        chat_id,
        photo,
        caption,
        parse_mode: "HTML",
        reply_markup: { inline_keyboard: keyboard },
      })
    : await tg("sendMessage", {
        chat_id,
        text: caption,
        parse_mode: "HTML",
        disable_web_page_preview: true,
        reply_markup: { inline_keyboard: keyboard },
      });

  if (!r.ok) return { ok: false as const, error: r.description ?? "Telegram xatosi" };

  const messageId = (r.result as { message_id?: number } | undefined)?.message_id ?? null;
  await supabaseAdmin
    .from("movies")
    .update({ channel_message_id: messageId, channel_posted_at: new Date().toISOString() })
    .eq("id", movie.id);
  return { ok: true as const, message_id: messageId };
}

export async function reviewPayment(
  paymentId: string,
  approve: boolean,
  reviewer: string,
  s?: Settings,
) {
  const settings = s ?? (await getSettings());
  const { data: payment } = await supabaseAdmin
    .from("payments")
    .select("*")
    .eq("id", paymentId)
    .maybeSingle();
  if (!payment || payment.status !== "pending") return { ok: false as const };

  await supabaseAdmin
    .from("payments")
    .update({
      status: approve ? "approved" : "rejected",
      reviewed_at: new Date().toISOString(),
      reviewed_by: reviewer,
    })
    .eq("id", paymentId);

  if (approve) {
    const months = payment.months_granted ?? num(settings, "vip_months", 3);
    const now = new Date();
    const expires = new Date(now);
    expires.setMonth(expires.getMonth() + months);
    const expiresIso = expires.toISOString();

    await supabaseAdmin
      .from("bot_users")
      .update({
        is_vip: true,
        vip_purchased_at: now.toISOString(),
        vip_expires_at: expiresIso,
      })
      .eq("telegram_id", payment.telegram_id);
    await sendMessage(payment.telegram_id, T.vipApproved(months, formatDate(expiresIso)));
  } else {
    await sendMessage(payment.telegram_id, T.vipRejected);
  }
  return { ok: true as const };
}

/** Daily job: expire lapsed VIPs */
export async function runVipExpiryCheck() {
  const nowIso = new Date().toISOString();
  const { data: expired } = await supabaseAdmin
    .from("bot_users")
    .select("telegram_id")
    .eq("is_vip", true)
    .lt("vip_expires_at", nowIso);
  for (const u of expired ?? []) {
    await supabaseAdmin.from("bot_users").update({ is_vip: false }).eq("telegram_id", u.telegram_id);
  }
  return { expired: expired?.length ?? 0 };
}
