/**
 * TASVR ONLINE — Telegram bot (Cloudflare Workers)
 * ------------------------------------------------
 * Deploy: https://www.cloudflare.com/products/workers/
 *
 * Kerakli ENV (Workers → Settings → Variables):
 *   TELEGRAM_BOT_TOKEN        - @BotFather tokeni
 *   SUPABASE_URL              - https://xxxx.supabase.co
 *   SUPABASE_SERVICE_ROLE_KEY - service_role kaliti (maxfiy!)
 *   ADMIN_IDS                 - admin telegram id lar, vergul bilan: "12345,67890"
 *   WEBHOOK_SECRET            - ixtiyoriy, o'zingiz o'ylab topgan maxfiy so'z
 *   SITE_URL                  - https://tasvir-stream-hub.lovable.app
 *   BOT_USERNAME              - KinoSet_bot
 *
 * Webhook o'rnatish (bir marta, brauzerdan oching):
 *   https://<worker>.workers.dev/setup
 *
 * Kinolar FAQAT bot ichida ko'riladi (sendVideo / tg_file_id), kanal ishlatilmaydi.
 */

/* ============================ Sozlamalar ============================ */

const DEFAULTS = {
  free_limit: 10,
  vip_price: 8000,
  vip_movies: 100,
  referral_bonus: 2,
  card_number: "8600 0000 0000 0000",
  card_owner: "TASVR ONLINE",
};

/* ============================ Telegram API ============================ */

class Bot {
  constructor(token) {
    this.api = `https://api.telegram.org/bot${token}`;
  }
  async call(method, body) {
    const r = await fetch(`${this.api}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body ?? {}),
    });
    const j = await r.json();
    if (!j.ok) console.error(`[tg] ${method}: ${j.description}`);
    return j;
  }
  send(chat_id, text, keyboard) {
    return this.call("sendMessage", {
      chat_id,
      text,
      parse_mode: "HTML",
      disable_web_page_preview: true,
      ...(keyboard ? { reply_markup: { inline_keyboard: keyboard } } : {}),
    });
  }
  video(chat_id, video, caption, keyboard) {
    return this.call("sendVideo", {
      chat_id,
      video,
      caption,
      parse_mode: "HTML",
      supports_streaming: true,
      ...(keyboard ? { reply_markup: { inline_keyboard: keyboard } } : {}),
    });
  }
  photo(chat_id, photo, caption, keyboard) {
    return this.call("sendPhoto", {
      chat_id,
      photo,
      caption,
      parse_mode: "HTML",
      ...(keyboard ? { reply_markup: { inline_keyboard: keyboard } } : {}),
    });
  }
  answer(id, text) {
    return this.call("answerCallbackQuery", { callback_query_id: id, text, show_alert: false });
  }
  editText(chat_id, message_id, text, keyboard) {
    return this.call("editMessageText", {
      chat_id,
      message_id,
      text,
      parse_mode: "HTML",
      disable_web_page_preview: true,
      ...(keyboard ? { reply_markup: { inline_keyboard: keyboard } } : {}),
    });
  }
  clearKeyboard(chat_id, message_id) {
    return this.call("editMessageReplyMarkup", { chat_id, message_id, reply_markup: { inline_keyboard: [] } });
  }
}

/* ============================ Supabase REST ============================ */

class DB {
  constructor(url, key) {
    this.url = `${url.replace(/\/$/, "")}/rest/v1`;
    this.h = {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "content-type": "application/json",
    };
  }
  async req(path, init = {}) {
    const r = await fetch(`${this.url}${path}`, { ...init, headers: { ...this.h, ...(init.headers || {}) } });
    const txt = await r.text();
    if (!r.ok) {
      console.error(`[db] ${path} -> ${r.status} ${txt}`);
      return null;
    }
    try {
      return txt ? JSON.parse(txt) : null;
    } catch {
      return null;
    }
  }
  select(table, query = "") {
    return this.req(`/${table}?${query}`);
  }
  async one(table, query) {
    const rows = await this.select(table, `${query}&limit=1`);
    return rows && rows[0] ? rows[0] : null;
  }
  async insert(table, row, returning = true) {
    const rows = await this.req(`/${table}`, {
      method: "POST",
      headers: returning ? { Prefer: "return=representation" } : {},
      body: JSON.stringify(row),
    });
    return rows && rows[0] ? rows[0] : null;
  }
  update(table, query, patch) {
    return this.req(`/${table}?${query}`, { method: "PATCH", body: JSON.stringify(patch) });
  }
  del(table, query) {
    return this.req(`/${table}?${query}`, { method: "DELETE" });
  }
  async count(table, query = "") {
    const r = await fetch(`${this.url}/${table}?select=id&${query}`, {
      headers: { ...this.h, Prefer: "count=exact", Range: "0-0" },
    });
    const cr = r.headers.get("content-range") || "0/0";
    return Number(cr.split("/")[1]) || 0;
  }
}

/* ============================ Matnlar ============================ */

const T = {
  welcome: (name, left) =>
    `🎬 <b>TASVR ONLINE</b>ga xush kelibsiz, ${name}!\n\n` +
    `Kinolar to'g'ridan-to'g'ri shu <b>bot ichida</b> ko'riladi — hech qanday kanal kerak emas.\n\n` +
    `🎁 Bepul limit: <b>${left}</b> ta kino\n⭐ Har kino uchun <b>+1 XP</b>\n\nQuyidagidan tanlang 👇`,
  limitOver: (w, l) =>
    `🚫 <b>Bepul limit tugadi</b> (${w}/${l}).\n\nDavom etish uchun VIP oling yoki do'st taklif qiling 👇`,
  vip: (p, m, card, owner) =>
    `💳 <b>VIP: ${p.toLocaleString("ru-RU")} so'm — ${m} ta kino</b>\n\n` +
    `Karta: <code>${card}</code>\nQabul qiluvchi: <b>${owner}</b>\n\n` +
    `To'lovdan so'ng <b>chek rasmini</b> shu yerga yuboring. Admin tasdiqlagach limit avtomatik oshadi.`,
  ref: (link, bonus, total, ok) =>
    `👥 <b>Do'st taklif qiling!</b>\n\nHar bir do'st 10 kun faol bo'lsa — sizga <b>+${bonus} bepul kino</b>.\n\n` +
    `🔗 Havolangiz:\n${link}\n\n📊 Takliflar: <b>${total}</b> (tasdiqlangan: <b>${ok}</b>)`,
  noMovie: "😔 Bu kino topilmadi yoki hali yuklanmagan.",
  receipt: "🧾 Chek qabul qilindi. Admin tekshirgach xabar beramiz (5–30 daqiqa).",
};

const kbMain = (site) => [
  [{ text: "🎬 Kinolar", callback_data: "list_0" }, { text: "🔎 Qidirish", callback_data: "search" }],
  [{ text: "👤 Profil", callback_data: "profile" }, { text: "🏆 Reyting", callback_data: "top" }],
  [{ text: "💳 VIP olish", callback_data: "vip" }, { text: "👥 Do'st taklif", callback_data: "ref" }],
  ...(site ? [[{ text: "🌐 Saytga o'tish", url: site }]] : []),
];
const kbLimit = [
  [{ text: "💳 VIP olish", callback_data: "vip" }],
  [{ text: "👥 Do'st taklif qilish", callback_data: "ref" }],
];

/* ============================ Yordamchilar ============================ */

const name = (u) => u.first_name || (u.username ? "@" + u.username : "ID " + u.telegram_id);
const isAdmin = (env, id) =>
  String(env.ADMIN_IDS || "")
    .split(/[,\s]+/)
    .filter(Boolean)
    .map(Number)
    .includes(Number(id));

async function settings(db) {
  const rows = (await db.select("app_settings", "select=key,value")) || [];
  const s = { ...DEFAULTS };
  for (const r of rows) {
    const n = Number(r.value);
    s[r.key] = Number.isFinite(n) && r.value !== "" && !isNaN(n) ? n : r.value;
  }
  return s;
}

async function getUser(db, from, s) {
  const existing = await db.one("bot_users", `select=*&telegram_id=eq.${from.id}`);
  if (existing) {
    await db.update("bot_users", `telegram_id=eq.${from.id}`, {
      last_active_at: new Date().toISOString(),
      is_blocked: false,
      username: from.username ?? existing.username,
      first_name: from.first_name ?? existing.first_name,
    });
    return { user: existing, created: false };
  }
  const user = await db.insert("bot_users", {
    telegram_id: from.id,
    username: from.username ?? null,
    first_name: from.first_name ?? null,
    limit_count: Number(s.free_limit) || 10,
  });
  return { user, created: true };
}

/* ============================ Foydalanuvchi oqimi ============================ */

async function sendMovieList(ctx, chatId, page, messageId) {
  const { db } = ctx;
  const per = 8;
  const rows =
    (await db.select(
      "movies",
      `select=id,title_uz,year&order=created_at.desc&limit=${per}&offset=${page * per}`,
    )) || [];
  if (!rows.length) return ctx.bot.send(chatId, "Hozircha kino yo'q.");
  const total = await db.count("movies");
  const kb = rows.map((m) => [{ text: `🎬 ${m.title_uz}${m.year ? ` (${m.year})` : ""}`, callback_data: `m_${m.id}` }]);
  const nav = [];
  if (page > 0) nav.push({ text: "⬅️", callback_data: `list_${page - 1}` });
  if ((page + 1) * per < total) nav.push({ text: "➡️", callback_data: `list_${page + 1}` });
  if (nav.length) kb.push(nav);
  kb.push([{ text: "🏠 Bosh menyu", callback_data: "home" }]);
  const text = `🎬 <b>Kinolar</b> — ${total} ta\nSahifa ${page + 1}`;
  return messageId ? ctx.bot.editText(chatId, messageId, text, kb) : ctx.bot.send(chatId, text, kb);
}

async function deliverMovie(ctx, user, movieId) {
  const { db, bot, s } = ctx;
  const movie = await db.one("movies", `select=*&id=eq.${movieId}`);
  if (!movie) return bot.send(user.telegram_id, T.noMovie);

  const fresh = (await db.one("bot_users", `select=*&telegram_id=eq.${user.telegram_id}`)) || user;
  if (fresh.watched_count >= fresh.limit_count) {
    return bot.send(user.telegram_id, T.limitOver(fresh.watched_count, fresh.limit_count), kbLimit);
  }

  const left = Math.max(0, fresh.limit_count - fresh.watched_count - 1);
  const caption =
    `🎬 <b>${movie.title_uz}</b>${movie.year ? ` (${movie.year})` : ""}\n` +
    (movie.title_original ? `<i>${movie.title_original}</i>\n` : "") +
    (movie.description ? `\n${String(movie.description).slice(0, 500)}\n` : "") +
    `\n⭐ +1 XP • 🎁 Qolgan: ${left} ta kino`;

  let ok = false;
  if (movie.tg_file_id) {
    ok = (await bot.video(user.telegram_id, movie.tg_file_id, caption, [
      [{ text: "🎬 Boshqa kinolar", callback_data: "list_0" }],
    ])).ok;
  } else if (movie.video_url) {
    ok = (await bot.video(user.telegram_id, movie.video_url, caption)).ok;
    if (!ok) ok = (await bot.send(user.telegram_id, `${caption}\n\n▶️ ${movie.video_url}`)).ok;
  }
  if (!ok) return bot.send(user.telegram_id, T.noMovie);

  await db.update("bot_users", `telegram_id=eq.${user.telegram_id}`, {
    watched_count: fresh.watched_count + 1,
    xp: (fresh.xp || 0) + 1,
    last_active_at: new Date().toISOString(),
  });
  await db.insert("watch_log", { telegram_id: user.telegram_id, movie_id: movie.id, title: movie.title_uz }, false);
  await db.insert("click_stats", { movie_id: movie.id }, false);
}

async function profile(ctx, user) {
  const { db } = ctx;
  const refs = (await db.select("referrals", `select=status&referrer_id=eq.${user.telegram_id}`)) || [];
  const u = (await db.one("bot_users", `select=*&telegram_id=eq.${user.telegram_id}`)) || user;
  const level = Math.floor((u.xp || 0) / 10) + 1;
  return (
    `👤 <b>${name(u)}</b>\n\n` +
    `⭐ XP: <b>${u.xp || 0}</b> (daraja ${level})\n` +
    `🎬 Ko'rilgan: <b>${u.watched_count}</b> / ${u.limit_count}\n` +
    `🎁 Qolgan: <b>${Math.max(0, u.limit_count - u.watched_count)}</b>\n` +
    `${u.is_vip ? "💎 VIP: faol" : "🆓 Oddiy foydalanuvchi"}\n` +
    `👥 Takliflar: <b>${refs.length}</b> (tasdiqlangan: ${refs.filter((r) => r.status === "confirmed").length})`
  );
}

async function sendVip(ctx, chatId) {
  const { bot, db, s } = ctx;
  await bot.send(chatId, T.vip(Number(s.vip_price), Number(s.vip_movies), s.card_number, s.card_owner));
  await db.update("bot_users", `telegram_id=eq.${chatId}`, { awaiting_receipt: true });
}

async function sendRef(ctx, user) {
  const { bot, db, s, env } = ctx;
  const link = `https://t.me/${env.BOT_USERNAME || "KinoSet_bot"}?start=ref_${user.telegram_id}`;
  const refs = (await db.select("referrals", `select=status&referrer_id=eq.${user.telegram_id}`)) || [];
  await bot.send(
    user.telegram_id,
    T.ref(link, Number(s.referral_bonus), refs.length, refs.filter((r) => r.status === "confirmed").length),
    [[{ text: "📤 Ulashish", url: `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent("TASVR ONLINE — eng zo'r kinolar 🎬")}` }]],
  );
}

async function topUsers(ctx) {
  const rows = (await ctx.db.select("bot_users", "select=first_name,username,telegram_id,xp&order=xp.desc&limit=10")) || [];
  const medals = ["🥇", "🥈", "🥉"];
  return (
    "🏆 <b>Eng faol tomoshabinlar</b>\n\n" +
    rows.map((u, i) => `${medals[i] || i + 1 + "."} ${name(u)} — <b>${u.xp || 0}</b> XP`).join("\n")
  );
}

/* ============================ Admin oqimi ============================ */

const adminMenu = [
  [{ text: "➕ Kino qo'shish", callback_data: "a_add" }, { text: "🗑 Kino o'chirish", callback_data: "a_del" }],
  [{ text: "📊 Statistika", callback_data: "a_stats" }, { text: "💳 To'lovlar", callback_data: "a_pays" }],
  [{ text: "📢 Xabar yuborish", callback_data: "a_cast" }, { text: "⚙️ Sozlamalar", callback_data: "a_set" }],
];

// Admin qo'shish sessiyasi: bot_users.admin_state (jsonb yoki text) o'rniga xotira emas — DBda saqlaymiz
async function setState(db, id, state) {
  await db.update("bot_users", `telegram_id=eq.${id}`, { admin_state: state ? JSON.stringify(state) : null });
}
async function getState(db, id) {
  const u = await db.one("bot_users", `select=admin_state&telegram_id=eq.${id}`);
  if (!u || !u.admin_state) return null;
  try {
    return typeof u.admin_state === "string" ? JSON.parse(u.admin_state) : u.admin_state;
  } catch {
    return null;
  }
}

async function adminStats(ctx) {
  const { db } = ctx;
  const [users, vips, movies, watched, pending] = await Promise.all([
    db.count("bot_users"),
    db.count("bot_users", "is_vip=eq.true"),
    db.count("movies"),
    db.count("watch_log"),
    db.count("payments", "status=eq.pending"),
  ]);
  return (
    `📊 <b>Statistika</b>\n\n` +
    `👥 Foydalanuvchi: <b>${users}</b>\n💎 VIP: <b>${vips}</b>\n` +
    `🎬 Kinolar: <b>${movies}</b>\n▶️ Ko'rishlar: <b>${watched}</b>\n` +
    `🧾 Kutilayotgan to'lov: <b>${pending}</b>`
  );
}

async function reviewPayment(ctx, paymentId, approve, reviewer) {
  const { db, bot, s } = ctx;
  const p = await db.one("payments", `select=*&id=eq.${paymentId}`);
  if (!p || p.status !== "pending") return false;
  await db.update("payments", `id=eq.${paymentId}`, {
    status: approve ? "approved" : "rejected",
    reviewed_at: new Date().toISOString(),
    reviewed_by: String(reviewer),
  });
  if (approve) {
    const u = await db.one("bot_users", `select=limit_count&telegram_id=eq.${p.telegram_id}`);
    await db.update("bot_users", `telegram_id=eq.${p.telegram_id}`, {
      limit_count: (u?.limit_count ?? Number(s.free_limit)) + p.movies_granted,
      is_vip: true,
      vip_purchased_at: new Date().toISOString(),
    });
    await bot.send(p.telegram_id, `✅ <b>VIP faollashtirildi!</b> Yana ${p.movies_granted} ta kino. Yoqimli tomosha 🍿`);
  } else {
    await bot.send(p.telegram_id, "❌ To'lov tasdiqlanmadi. Chek noaniq — admin bilan bog'laning.");
  }
  return true;
}

async function broadcast(ctx, text) {
  const { db, bot } = ctx;
  const users = (await db.select("bot_users", "select=telegram_id&is_blocked=eq.false&limit=5000")) || [];
  let ok = 0;
  for (const u of users) {
    const r = await bot.send(u.telegram_id, text);
    if (r.ok) ok++;
    else await db.update("bot_users", `telegram_id=eq.${u.telegram_id}`, { is_blocked: true });
    await new Promise((res) => setTimeout(res, 35)); // ~30 msg/s limit
  }
  return { total: users.length, ok };
}

/* ---- Kino qo'shish sehrgari: video → nom → yil → tavsif ---- */
async function addMovieFlow(ctx, chatId, state, msg) {
  const { db, bot } = ctx;

  if (state.step === "video") {
    const v = msg.video || msg.document || (msg.animation ?? null);
    if (!v) return bot.send(chatId, "🎥 Iltimos, kino <b>videosini</b> yuboring (yoki /bekor).");
    state.tg_file_id = v.file_id;
    state.step = "title";
    await setState(db, chatId, state);
    return bot.send(chatId, "✅ Video qabul qilindi.\n\n📝 Endi kino <b>nomini</b> yuboring:");
  }
  if (state.step === "title") {
    state.title_uz = (msg.text || "").trim();
    if (!state.title_uz) return bot.send(chatId, "Nom bo'sh bo'lmasin.");
    state.step = "year";
    await setState(db, chatId, state);
    return bot.send(chatId, "📅 Yilni yuboring (masalan 2024) yoki <code>-</code>:");
  }
  if (state.step === "year") {
    const y = Number((msg.text || "").trim());
    state.year = Number.isFinite(y) && y > 1900 ? y : null;
    state.step = "desc";
    await setState(db, chatId, state);
    return bot.send(chatId, "🧾 Qisqacha tavsif yuboring yoki <code>-</code>:");
  }
  if (state.step === "desc") {
    const d = (msg.text || "").trim();
    const movie = await db.insert("movies", {
      title_uz: state.title_uz,
      year: state.year,
      description: d === "-" ? null : d,
      tg_file_id: state.tg_file_id,
      is_published: true,
    });
    await setState(db, chatId, null);
    if (!movie) return bot.send(chatId, "❌ Saqlashda xatolik. Qaytadan urinib ko'ring.");
    return bot.send(
      chatId,
      `✅ <b>${movie.title_uz}</b> qo'shildi!\n\nBot ichida ko'rish: /start movie_${movie.id}`,
      [[{ text: "➕ Yana qo'shish", callback_data: "a_add" }, { text: "🏠 Admin", callback_data: "a_home" }]],
    );
  }
}

/* ============================ Update handler ============================ */

async function handleUpdate(env, update) {
  const bot = new Bot(env.TELEGRAM_BOT_TOKEN);
  const db = new DB(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
  const s = await settings(db);
  const site = env.SITE_URL || "";
  const ctx = { bot, db, s, env, site };

  /* --- bloklanish --- */
  if (update.my_chat_member) {
    const st = update.my_chat_member.new_chat_member?.status;
    const id = update.my_chat_member.from?.id;
    if (id) await db.update("bot_users", `telegram_id=eq.${id}`, { is_blocked: st === "kicked" || st === "left" });
    return;
  }

  /* --- callback tugmalar --- */
  if (update.callback_query) {
    const cq = update.callback_query;
    const from = cq.from;
    const data = cq.data || "";
    const chatId = cq.message.chat.id;
    await bot.answer(cq.id);
    const { user } = await getUser(db, from, s);
    const admin = isAdmin(env, from.id);

    if (data.startsWith("pay_")) {
      if (!admin) return;
      const ok = data.startsWith("pay_ok_");
      await reviewPayment(ctx, data.slice(7), ok, from.id);
      await bot.clearKeyboard(chatId, cq.message.message_id);
      return bot.send(chatId, ok ? "✅ Tasdiqlandi." : "❌ Rad etildi.");
    }
    if (data.startsWith("list_")) return sendMovieList(ctx, chatId, Number(data.slice(5)) || 0, cq.message.message_id);
    if (data.startsWith("m_")) return deliverMovie(ctx, user, data.slice(2));
    if (data.startsWith("dm_")) {
      if (!admin) return;
      await db.del("movies", `id=eq.${data.slice(3)}`);
      return bot.send(chatId, "🗑 O'chirildi.", adminMenu);
    }
    if (data === "home") return bot.editText(chatId, cq.message.message_id, T.welcome(name(user), Math.max(0, user.limit_count - user.watched_count)), kbMain(site));
    if (data === "profile") return bot.send(chatId, await profile(ctx, user), kbMain(site));
    if (data === "top") return bot.send(chatId, await topUsers(ctx));
    if (data === "vip") return sendVip(ctx, chatId);
    if (data === "ref") return sendRef(ctx, user);
    if (data === "search") {
      await setState(db, chatId, { flow: "search" });
      return bot.send(chatId, "🔎 Kino nomini yozing:");
    }

    /* admin tugmalari */
    if (!admin) return;
    if (data === "a_home") return bot.send(chatId, "🛠 <b>Admin panel</b>", adminMenu);
    if (data === "a_add") {
      await setState(db, chatId, { flow: "add", step: "video" });
      return bot.send(chatId, "🎥 Kino <b>videosini</b> yuboring (bekor qilish: /bekor):");
    }
    if (data === "a_stats") return bot.send(chatId, await adminStats(ctx), adminMenu);
    if (data === "a_del") {
      const rows = (await db.select("movies", "select=id,title_uz&order=created_at.desc&limit=20")) || [];
      return bot.send(
        chatId,
        "🗑 O'chirish uchun tanlang:",
        rows.map((m) => [{ text: `🗑 ${m.title_uz}`, callback_data: `dm_${m.id}` }]),
      );
    }
    if (data === "a_pays") {
      const rows = (await db.select("payments", "select=*&status=eq.pending&order=created_at.desc&limit=10")) || [];
      if (!rows.length) return bot.send(chatId, "Kutilayotgan to'lov yo'q.", adminMenu);
      for (const p of rows) {
        await bot.photo(chatId, p.file_id, `🧾 ID: ${p.telegram_id}\n💰 ${p.amount} so'm`, [
          [
            { text: "✅ Tasdiqlash", callback_data: `pay_ok_${p.id}` },
            { text: "❌ Rad etish", callback_data: `pay_no_${p.id}` },
          ],
        ]);
      }
      return;
    }
    if (data === "a_cast") {
      await setState(db, chatId, { flow: "cast" });
      return bot.send(chatId, "📢 Yuboriladigan xabar matnini yozing:");
    }
    if (data === "a_set") {
      return bot.send(
        chatId,
        `⚙️ <b>Sozlamalar</b>\n\n` +
          Object.entries(s).map(([k, v]) => `<code>${k}</code> = <b>${v}</b>`).join("\n") +
          `\n\nO'zgartirish: <code>/set kalit qiymat</code>`,
        adminMenu,
      );
    }
    return;
  }

  /* --- oddiy xabarlar --- */
  const msg = update.message || update.edited_message;
  if (!msg?.from) return;
  const from = msg.from;
  const chatId = msg.chat.id;
  const { user, created } = await getUser(db, from, s);
  const text = (msg.text || "").trim();
  const admin = isAdmin(env, from.id);

  if (text === "/bekor") {
    await setState(db, chatId, null);
    return bot.send(chatId, "Bekor qilindi.", admin ? adminMenu : kbMain(site));
  }

  /* sessiyalar */
  const state = await getState(db, chatId);
  if (state?.flow === "add" && admin) return addMovieFlow(ctx, chatId, state, msg);
  if (state?.flow === "cast" && admin) {
    await setState(db, chatId, null);
    await bot.send(chatId, "📤 Yuborilmoqda...");
    const r = await broadcast(ctx, text);
    return bot.send(chatId, `✅ ${r.ok}/${r.total} ta foydalanuvchiga yetkazildi.`, adminMenu);
  }
  if (state?.flow === "search") {
    await setState(db, chatId, null);
    const q = encodeURIComponent(`%${text}%`);
    const rows = (await db.select("movies", `select=id,title_uz,year&title_uz=ilike.${q}&limit=10`)) || [];
    if (!rows.length) return bot.send(chatId, "😔 Topilmadi.", kbMain(site));
    return bot.send(
      chatId,
      `🔎 <b>${rows.length}</b> ta natija:`,
      rows.map((m) => [{ text: `🎬 ${m.title_uz}${m.year ? ` (${m.year})` : ""}`, callback_data: `m_${m.id}` }]),
    );
  }

  /* to'lov cheki */
  if (msg.photo || (msg.document && !admin)) {
    const fileId = msg.photo ? msg.photo[msg.photo.length - 1].file_id : msg.document.file_id;
    const payment = await db.insert("payments", {
      telegram_id: user.telegram_id,
      file_id: fileId,
      amount: Number(s.vip_price),
      movies_granted: Number(s.vip_movies),
    });
    await db.update("bot_users", `telegram_id=eq.${user.telegram_id}`, { awaiting_receipt: false });
    await bot.send(chatId, T.receipt);
    for (const a of String(env.ADMIN_IDS || "").split(/[,\s]+/).filter(Boolean)) {
      await bot.photo(a, fileId, `🧾 Yangi chek\n👤 ${name(user)} (ID: ${user.telegram_id})\n💰 ${s.vip_price} so'm`, [
        [
          { text: "✅ Tasdiqlash", callback_data: `pay_ok_${payment?.id}` },
          { text: "❌ Rad etish", callback_data: `pay_no_${payment?.id}` },
        ],
      ]);
    }
    return;
  }

  /* admin: videoni to'g'ridan-to'g'ri tashlasa — file_id beramiz */
  if (admin && (msg.video || msg.document)) {
    const f = msg.video || msg.document;
    await setState(db, chatId, { flow: "add", step: "title", tg_file_id: f.file_id });
    return bot.send(chatId, `🎥 Video olindi.\n<code>${f.file_id}</code>\n\n📝 Kino nomini yuboring:`);
  }

  /* komandalar */
  if (text.startsWith("/start")) {
    const payload = text.split(" ")[1] || "";
    if (payload.startsWith("ref_") && created) await registerRef(ctx, user, Number(payload.slice(4)));
    if (payload.startsWith("movie_")) return deliverMovie(ctx, user, payload.slice(6));
    return bot.send(chatId, T.welcome(name(user), Math.max(0, user.limit_count - user.watched_count)), kbMain(site));
  }
  if (text === "/kinolar") return sendMovieList(ctx, chatId, 0);
  if (text === "/profil" || text === "/me") return bot.send(chatId, await profile(ctx, user), kbMain(site));
  if (text === "/vip") return sendVip(ctx, chatId);
  if (text === "/taklif" || text === "/ref") return sendRef(ctx, user);
  if (text === "/top") return bot.send(chatId, await topUsers(ctx));
  if (text === "/id") return bot.send(chatId, `🆔 <code>${from.id}</code>`);

  if (admin) {
    if (text === "/admin") return bot.send(chatId, "🛠 <b>Admin panel</b>", adminMenu);
    if (text.startsWith("/set ")) {
      const [, key, ...rest] = text.split(" ");
      const value = rest.join(" ");
      const exists = await db.one("app_settings", `select=key&key=eq.${key}`);
      if (exists) await db.update("app_settings", `key=eq.${key}`, { value });
      else await db.insert("app_settings", { key, value }, false);
      return bot.send(chatId, `✅ <code>${key}</code> = <b>${value}</b>`, adminMenu);
    }
    if (text.startsWith("/xp ")) {
      const [, id, amount] = text.split(" ");
      const u = await db.one("bot_users", `select=xp&telegram_id=eq.${id}`);
      if (!u) return bot.send(chatId, "Foydalanuvchi topilmadi.");
      await db.update("bot_users", `telegram_id=eq.${id}`, { xp: (u.xp || 0) + Number(amount) });
      return bot.send(chatId, `✅ ${id} ga ${amount} XP qo'shildi.`);
    }
    if (text.startsWith("/limit ")) {
      const [, id, amount] = text.split(" ");
      const u = await db.one("bot_users", `select=limit_count&telegram_id=eq.${id}`);
      if (!u) return bot.send(chatId, "Foydalanuvchi topilmadi.");
      await db.update("bot_users", `telegram_id=eq.${id}`, { limit_count: (u.limit_count || 0) + Number(amount) });
      return bot.send(chatId, `✅ ${id} limiti +${amount}.`);
    }
    if (text.startsWith("/sms ")) {
      const parts = text.split(" ");
      const id = parts[1];
      await bot.send(id, parts.slice(2).join(" "));
      return bot.send(chatId, "✅ Yuborildi.");
    }
  }

  return bot.send(chatId, "Menyudan tanlang 👇", kbMain(site));
}

async function registerRef(ctx, newUser, referrerId) {
  const { db, bot, s } = ctx;
  if (!referrerId || referrerId === newUser.telegram_id || newUser.referred_by) return;
  const referrer = await db.one("bot_users", `select=telegram_id&telegram_id=eq.${referrerId}`);
  if (!referrer) return;
  await db.update("bot_users", `telegram_id=eq.${newUser.telegram_id}`, { referred_by: referrerId });
  await db.insert(
    "referrals",
    {
      referrer_id: referrerId,
      referred_id: newUser.telegram_id,
      day10_check_at: new Date(Date.now() + 10 * 864e5).toISOString(),
    },
    false,
  );
  await bot.send(referrerId, `🎉 <b>${name(newUser)}</b> havolangiz orqali qo'shildi! 10 kun faol bo'lsa +${s.referral_bonus} kino.`);
}

/* ============================ Cron: referral tekshiruvi ============================ */

async function referralCheck(env) {
  const bot = new Bot(env.TELEGRAM_BOT_TOKEN);
  const db = new DB(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
  const s = await settings(db);
  const bonus = Number(s.referral_bonus) || 2;
  const pending =
    (await db.select("referrals", `select=*&status=eq.pending&day10_check_at=lte.${new Date().toISOString()}`)) || [];
  let confirmed = 0;
  for (const r of pending) {
    const invited = await db.one("bot_users", `select=*&telegram_id=eq.${r.referred_id}`);
    const active = invited && !invited.is_blocked && new Date(invited.last_active_at) > new Date(r.created_at);
    if (active) {
      const ref = await db.one("bot_users", `select=limit_count&telegram_id=eq.${r.referrer_id}`);
      if (ref) {
        await db.update("bot_users", `telegram_id=eq.${r.referrer_id}`, { limit_count: ref.limit_count + bonus });
        await bot.send(r.referrer_id, `✅ <b>${name(invited)}</b> 10 kun faol bo'ldi — sizga +${bonus} bepul kino!`);
      }
      await db.update("referrals", `id=eq.${r.id}`, { status: "confirmed" });
      confirmed++;
    } else {
      await db.update("referrals", `id=eq.${r.id}`, { status: "failed" });
    }
  }
  return { checked: pending.length, confirmed };
}

/* ============================ Worker entry ============================ */

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname === "/setup") {
      const hook = `${url.origin}/webhook`;
      const r = await new Bot(env.TELEGRAM_BOT_TOKEN).call("setWebhook", {
        url: hook,
        secret_token: env.WEBHOOK_SECRET || undefined,
        allowed_updates: ["message", "edited_message", "callback_query", "my_chat_member"],
        drop_pending_updates: true,
      });
      return Response.json({ webhook: hook, telegram: r });
    }

    if (url.pathname === "/info") {
      return Response.json(await new Bot(env.TELEGRAM_BOT_TOKEN).call("getWebhookInfo"));
    }

    if (url.pathname === "/cron" && request.method === "POST") {
      if (env.WEBHOOK_SECRET && request.headers.get("x-secret") !== env.WEBHOOK_SECRET)
        return new Response("Unauthorized", { status: 401 });
      return Response.json(await referralCheck(env));
    }

    if (url.pathname === "/webhook" && request.method === "POST") {
      if (env.WEBHOOK_SECRET && request.headers.get("X-Telegram-Bot-Api-Secret-Token") !== env.WEBHOOK_SECRET)
        return new Response("Unauthorized", { status: 401 });
      const update = await request.json();
      ctx.waitUntil(
        handleUpdate(env, update).catch((e) => console.error("[handler]", e && e.stack ? e.stack : e)),
      );
      return Response.json({ ok: true });
    }

    return new Response("TASVR ONLINE bot is running 🎬", { headers: { "content-type": "text/plain" } });
  },

  async scheduled(event, env, ctx) {
    ctx.waitUntil(referralCheck(env));
  },
};
