import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

async function requireAdmin() {
  const { getAdminSession } = await import("./session.server");
  const s = await getAdminSession();
  if (!s.data.isAdmin) throw new Error("Ruxsat yo'q");
}

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

/* ----------------------- users ----------------------- */

export const listBotUsers = createServerFn({ method: "GET" })
  .inputValidator((d: { q?: string } | undefined) =>
    z.object({ q: z.string().max(100).optional() }).parse(d ?? {}),
  )
  .handler(async ({ data }) => {
    await requireAdmin();
    const db = await admin();
    let query = db
      .from("bot_users")
      .select("*")
      .order("last_active_at", { ascending: false })
      .limit(300);
    if (data.q?.trim()) {
      const q = data.q.trim();
      const asId = Number(q);
      query = Number.isFinite(asId)
        ? query.eq("telegram_id", asId)
        : query.or(`username.ilike.%${q}%,first_name.ilike.%${q}%`);
    }
    const { data: users } = await query;
    return users ?? [];
  });

export const getBotUser = createServerFn({ method: "GET" })
  .inputValidator((d: { id: number }) => z.object({ id: z.number() }).parse(d))
  .handler(async ({ data }) => {
    await requireAdmin();
    const db = await admin();
    const [user, watched, pays] = await Promise.all([
      db.from("bot_users").select("*").eq("telegram_id", data.id).maybeSingle(),
      db
        .from("watch_log")
        .select("*")
        .eq("telegram_id", data.id)
        .order("watched_at", { ascending: false })
        .limit(100),
      db.from("payments").select("*").eq("telegram_id", data.id).order("created_at", { ascending: false }),
    ]);
    return {
      user: user.data,
      watched: watched.data ?? [],
      referrals: [] as never[],
      payments: pays.data ?? [],
    };
  });

export const updateBotUser = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z
      .object({
        id: z.number(),
        addXp: z.number().int().min(-100000).max(100000).optional(),
        addLimit: z.number().int().min(-100000).max(100000).optional(),
        is_vip: z.boolean().optional(),
        is_blocked: z.boolean().optional(),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    await requireAdmin();
    const db = await admin();
    const { data: u } = await db
      .from("bot_users")
      .select("xp, limit_count")
      .eq("telegram_id", data.id)
      .maybeSingle();
    if (!u) throw new Error("Foydalanuvchi topilmadi");
    const patch: {
      xp?: number;
      limit_count?: number;
      is_vip?: boolean;
      is_blocked?: boolean;
    } = {};
    if (data.addXp) patch.xp = Math.max(0, u.xp + data.addXp);
    if (data.addLimit) patch.limit_count = Math.max(0, u.limit_count + data.addLimit);
    if (data.is_vip !== undefined) patch.is_vip = data.is_vip;
    if (data.is_blocked !== undefined) patch.is_blocked = data.is_blocked;
    await db.from("bot_users").update(patch).eq("telegram_id", data.id);
    return { ok: true as const };
  });

export const messageUser = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.object({ id: z.number(), text: z.string().min(1).max(4000) }).parse(d),
  )
  .handler(async ({ data }) => {
    await requireAdmin();
    const { sendMessage } = await import("./bot.server");
    const r = await sendMessage(data.id, data.text);
    return { ok: r.ok };
  });

export const broadcast = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ text: z.string().min(1).max(4000) }).parse(d))
  .handler(async ({ data }) => {
    await requireAdmin();
    const db = await admin();
    const { sendMessage } = await import("./bot.server");
    const { data: users } = await db.from("bot_users").select("telegram_id").eq("is_blocked", false);
    let sent = 0;
    for (const u of users ?? []) {
      const r = await sendMessage(u.telegram_id, data.text);
      if (r.ok) sent++;
      else await db.from("bot_users").update({ is_blocked: true }).eq("telegram_id", u.telegram_id);
    }
    return { sent, total: users?.length ?? 0 };
  });

/* ----------------------- payments ----------------------- */

export const listPayments = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  const db = await admin();
  const { data: pays } = await db
    .from("payments")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);
  const ids = [...new Set((pays ?? []).map((p) => p.telegram_id))];
  const { data: users } = ids.length
    ? await db.from("bot_users").select("telegram_id, first_name, username").in("telegram_id", ids)
    : { data: [] as Array<{ telegram_id: number; first_name: string | null; username: string | null }> };
  const map = new Map((users ?? []).map((u) => [String(u.telegram_id), u]));
  const token = process.env.TELEGRAM_BOT_TOKEN;
  return (pays ?? []).map((p) => ({
    ...p,
    user: map.get(String(p.telegram_id)) ?? null,
    has_token: !!token,
  }));
});

export const paymentPhotoUrl = createServerFn({ method: "GET" })
  .inputValidator((d: { file_id: string }) => z.object({ file_id: z.string().min(1) }).parse(d))
  .handler(async ({ data }) => {
    await requireAdmin();
    const token = process.env.TELEGRAM_BOT_TOKEN;
    if (!token) return { url: null as string | null };
    const res = await fetch(`https://api.telegram.org/bot${token}/getFile`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ file_id: data.file_id }),
    });
    const json = (await res.json()) as { ok: boolean; result?: { file_path?: string; file_size?: number } };
    const path = json.result?.file_path;
    if (!json.ok || !path || !/^[a-zA-Z0-9_/-]+\.(jpg|jpeg|png|webp)$/i.test(path) || (json.result?.file_size ?? 0) > 8 * 1024 * 1024) return { url: null };
    const photo = await fetch(`https://api.telegram.org/file/bot${token}/${path}`);
    if (!photo.ok || Number(photo.headers.get("content-length") ?? 0) > 8 * 1024 * 1024) return { url: null };
    const bytes = Buffer.from(await photo.arrayBuffer());
    if (bytes.byteLength > 8 * 1024 * 1024) return { url: null };
    const extension = path.split(".").pop()?.toLowerCase();
    const mime = extension === "png" ? "image/png" : extension === "webp" ? "image/webp" : "image/jpeg";
    return { url: `data:${mime};base64,${bytes.toString("base64")}` };
  });

export const decidePayment = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.object({ id: z.string().uuid(), approve: z.boolean() }).parse(d),
  )
  .handler(async ({ data }) => {
    await requireAdmin();
    const { reviewPayment } = await import("./bot-handler.server");
    return reviewPayment(data.id, data.approve, "panel");
  });

/* ----------------------- settings ----------------------- */

export const getAppSettings = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  const { getSettings } = await import("./bot.server");
  return getSettings();
});

/* --------------------- janr rasmlari --------------------- */

export const saveGenreImage = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.object({ slug: z.string().min(1).max(60), image_url: z.string().max(2000) }).parse(d),
  )
  .handler(async ({ data }) => {
    await requireAdmin();
    const db = (await admin()) as any;
    if (!data.image_url) {
      await db.from("genre_images").delete().eq("slug", data.slug);
    } else {
      await db
        .from("genre_images")
        .upsert({ slug: data.slug, image_url: data.image_url, updated_at: new Date().toISOString() });
    }
    return { ok: true as const };
  });

export const saveAppSettings = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.record(z.string(), z.string().max(500)).parse(d))
  .handler(async ({ data }) => {
    await requireAdmin();
    const db = await admin();
    for (const [key, value] of Object.entries(data)) {
      await db.from("app_settings").upsert({ key, value });
    }
    return { ok: true as const };
  });

/* ----------------------- bot stats & webhook ----------------------- */

export const botStats = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  const db = await admin();
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();
  const dayStart = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const [users, vips, todayPays, monthPays, watched] = await Promise.all([
    db.from("bot_users").select("telegram_id", { count: "exact", head: true }),
    db.from("bot_users").select("telegram_id", { count: "exact", head: true }).eq("is_vip", true),
    db
      .from("payments")
      .select("amount")
      .eq("status", "approved")
      .gte("reviewed_at", dayStart),
    db.from("payments").select("amount").eq("status", "approved").gte("reviewed_at", monthStart),
    db.from("watch_log").select("id", { count: "exact", head: true }).gte("watched_at", dayStart),
  ]);
  const sum = (rows: Array<{ amount: number }> | null) =>
    (rows ?? []).reduce((a, b) => a + (b.amount ?? 0), 0);
  return {
    users: users.count ?? 0,
    vips: vips.count ?? 0,
    todayRevenue: sum(todayPays.data),
    monthRevenue: sum(monthPays.data),
    watchedToday: watched.count ?? 0,
  };
});

export const setupWebhook = createServerFn({ method: "POST" })
  .inputValidator((d: { url: string }) => z.object({ url: z.string().url() }).parse(d))
  .handler(async ({ data }) => {
    await requireAdmin();
    const token = process.env.TELEGRAM_BOT_TOKEN;
    if (!token) return { ok: false as const, error: "Bot tokeni sozlanmagan" };
    const { createHash } = await import("crypto");
    const secret = createHash("sha256").update(`telegram-webhook:${token}`).digest("base64url");
    const res = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url: data.url,
        secret_token: secret,
        allowed_updates: ["message", "my_chat_member", "pre_checkout_query"],
        drop_pending_updates: true,
      }),
    });
    const json = (await res.json()) as { ok: boolean; description?: string };
    return { ok: json.ok, error: json.description };
  });

/* ----------------------- image upload (galereya) ----------------------- */

export const uploadImage = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z
      .object({
        name: z.string().min(1).max(200),
        contentType: z.string().max(100),
        base64: z.string().min(10),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    await requireAdmin();
    const db = await admin();
    const bytes = Buffer.from(data.base64, "base64");
    if (bytes.byteLength > 8 * 1024 * 1024) throw new Error("Rasm 8MB dan katta");
    const ext = (data.name.split(".").pop() || "jpg").toLowerCase().slice(0, 5);
    const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await db.storage.from("media").upload(path, bytes, {
      contentType: data.contentType || "image/jpeg",
      upsert: false,
    });
    if (error) throw new Error(error.message);
    const { data: signed, error: sErr } = await db.storage
      .from("media")
      .createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
    if (sErr || !signed) throw new Error(sErr?.message ?? "URL olinmadi");
    return { url: signed.signedUrl };
  });

/* ----------------------- AI kino qo'shish ----------------------- */

export const aiAddMovieFn = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.object({ fileId: z.string().min(5).max(300), title: z.string().max(300).optional() }).parse(d),
  )
  .handler(async ({ data }) => {
    await requireAdmin();
    const { aiAddMovie } = await import("./ai-movie.server");
    try {
      return await aiAddMovie({ fileId: data.fileId, titleOverride: data.title || undefined });
    } catch {
      return { ok: false as const, needTitle: true as const, reason: "Kino ma'lumotlarini olib bo'lmadi. Keyinroq qayta urinib ko'ring." };
    }
  });
