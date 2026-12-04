import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const adminLogin = createServerFn({ method: "POST" })
  .inputValidator((data: { password: string }) =>
    z.object({ password: z.string().min(1).max(200) }).parse(data),
  )
  .handler(async ({ data }) => {
    const expected = process.env.ADMIN_PASSWORD;
    if (!expected || !process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) {
      return { ok: false as const, error: "Server sozlanmagan" };
    }
    if (data.password !== expected) return { ok: false as const, error: "Parol noto'g'ri" };
    const { getAdminSession } = await import("./session.server");
    const s = await getAdminSession();
    await s.update({ isAdmin: true });
    return { ok: true as const };
  });

export const adminStatus = createServerFn({ method: "GET" }).handler(async () => {
  if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) return { isAdmin: false };
  const { getAdminSession } = await import("./session.server");
  const s = await getAdminSession();
  return { isAdmin: !!s.data.isAdmin };
});

export const adminLogout = createServerFn({ method: "POST" }).handler(async () => {
  const { getAdminSession } = await import("./session.server");
  const s = await getAdminSession();
  await s.clear();
  return { ok: true as const };
});

async function requireAdmin() {
  const { getAdminSession } = await import("./session.server");
  const s = await getAdminSession();
  if (!s.data.isAdmin) throw new Error("Ruxsat yo'q");
}

const movieInputSchema = z.object({
  id: z.string().uuid().optional(),
  title_uz: z.string().min(1).max(300),
  title_original: z.string().max(300).optional().nullable(),
  poster_url: z.string().url().optional().nullable(),
  banner_url: z.string().url().optional().nullable(),
  genre: z.array(z.string()).default([]),
  year: z.number().int().optional().nullable(),
  country: z.string().max(100).optional().nullable(),
  duration: z.number().int().optional().nullable(),
  rating: z.number().min(0).max(10).optional().nullable(),
  description: z.string().max(5000).optional().nullable(),
  telegram_url: z.string().max(500).optional().nullable(),
  tg_file_id: z.string().max(300).optional().nullable(),
  quality: z.string().max(20).optional().nullable(),
  category: z.enum(["kino", "serial", "multfilm", "anime"]).default("kino"),
  is_featured: z.boolean().optional().default(false),
});

export const saveMovie = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => movieInputSchema.parse(data))
  .handler(async ({ data }) => {
    await requireAdmin();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { id, ...rest } = data;
    if (id) {
      const { error } = await supabaseAdmin.from("movies").update(rest).eq("id", id);
      if (error) throw new Error(error.message);
      return { ok: true as const, id };
    } else {
      const { data: inserted, error } = await supabaseAdmin
        .from("movies")
        .insert(rest)
        .select("id")
        .single();
      if (error) throw new Error(error.message);
      return { ok: true as const, id: inserted.id };
    }
  });

export const deleteMovie = createServerFn({ method: "POST" })
  .inputValidator((data: { id: string }) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ data }) => {
    await requireAdmin();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("movies").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true as const };
  });

const reelInputSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().min(1).max(200),
  video_url: z.string().url(),
  thumbnail_url: z.string().url().optional().nullable(),
});

export const saveReel = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => reelInputSchema.parse(data))
  .handler(async ({ data }) => {
    await requireAdmin();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { id, ...rest } = data;
    if (id) {
      const { error } = await supabaseAdmin.from("reels").update(rest).eq("id", id);
      if (error) throw new Error(error.message);
    } else {
      const { error } = await supabaseAdmin.from("reels").insert(rest);
      if (error) throw new Error(error.message);
    }
    return { ok: true as const };
  });

export const deleteReel = createServerFn({ method: "POST" })
  .inputValidator((data: { id: string }) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ data }) => {
    await requireAdmin();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("reels").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true as const };
  });

const bannerInputSchema = z.object({
  id: z.string().uuid().optional(),
  image_url: z.string().url(),
  title: z.string().max(200).optional().nullable(),
  subtitle: z.string().max(200).optional().nullable(),
  sort_order: z.number().int().optional().default(0),
  movie_id: z.string().uuid().optional().nullable(),
});

export const saveBanner = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => bannerInputSchema.parse(data))
  .handler(async ({ data }) => {
    await requireAdmin();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { id, ...rest } = data;
    if (id) {
      const { error } = await supabaseAdmin.from("banners").update(rest).eq("id", id);
      if (error) throw new Error(error.message);
    } else {
      const { error } = await supabaseAdmin.from("banners").insert(rest);
      if (error) throw new Error(error.message);
    }
    return { ok: true as const };
  });

export const deleteBanner = createServerFn({ method: "POST" })
  .inputValidator((data: { id: string }) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ data }) => {
    await requireAdmin();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("banners").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true as const };
  });

/* -------------------- MOVIE PARTS (qismlar) -------------------- */

const partInputSchema = z.object({
  id: z.string().uuid().optional(),
  movie_id: z.string().uuid(),
  part_number: z.number().int().min(1).max(9999),
  title: z.string().max(200).optional().nullable(),
  tg_file_id: z.string().max(300).optional().nullable(),
  video_url: z.string().max(500).optional().nullable(),
});

export const listParts = createServerFn({ method: "GET" })
  .inputValidator((data: { movieId: string }) =>
    z.object({ movieId: z.string().uuid() }).parse(data),
  )
  .handler(async ({ data }) => {
    await requireAdmin();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: parts } = await supabaseAdmin
      .from("movie_parts")
      .select("*")
      .eq("movie_id", data.movieId)
      .order("part_number");
    return parts ?? [];
  });

export const savePart = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => partInputSchema.parse(data))
  .handler(async ({ data }) => {
    await requireAdmin();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { id, ...rest } = data;
    if (id) {
      const { error } = await supabaseAdmin.from("movie_parts").update(rest).eq("id", id);
      if (error) throw new Error(error.message);
    } else {
      const { error } = await supabaseAdmin.from("movie_parts").insert(rest);
      if (error) throw new Error(error.message);
    }
    return { ok: true as const };
  });

export const deletePart = createServerFn({ method: "POST" })
  .inputValidator((data: { id: string }) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ data }) => {
    await requireAdmin();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("movie_parts").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true as const };
  });

/* -------------------- ADS (reklama) -------------------- */

const adInputSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().min(1).max(200),
  image_url: z.string().max(500).optional().nullable(),
  video_url: z.string().max(500).optional().nullable(),
  link_url: z.string().max(500).optional().nullable(),
  duration_seconds: z.number().int().min(3).max(600).default(15),
  reward_xp: z.number().int().min(1).max(100).default(2),
  is_active: z.boolean().default(true),
  sort_order: z.number().int().default(0),
  starts_at: z.string().max(40).optional().nullable(),
  ends_at: z.string().max(40).optional().nullable(),
  placement: z.enum(["settings", "movie", "both"]).default("both"),
});

export const listAdsAdmin = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin.from("ads").select("*").order("sort_order");
  return data ?? [];
});

export const saveAd = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => adInputSchema.parse(data))
  .handler(async ({ data }) => {
    await requireAdmin();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { id, ...rest } = data;
    if (id) {
      const { error } = await supabaseAdmin.from("ads").update(rest).eq("id", id);
      if (error) throw new Error(error.message);
    } else {
      const { error } = await supabaseAdmin.from("ads").insert(rest);
      if (error) throw new Error(error.message);
    }
    return { ok: true as const };
  });

export const deleteAd = createServerFn({ method: "POST" })
  .inputValidator((data: { id: string }) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ data }) => {
    await requireAdmin();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("ads").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true as const };
  });

export const adminStats = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const [movies, reels, banners, clicks, topClicks] = await Promise.all([
    supabaseAdmin.from("movies").select("id", { count: "exact", head: true }),
    supabaseAdmin.from("reels").select("id", { count: "exact", head: true }),
    supabaseAdmin.from("banners").select("id", { count: "exact", head: true }),
    supabaseAdmin
      .from("click_stats")
      .select("id", { count: "exact", head: true })
      .gte("clicked_at", new Date(Date.now() - 24 * 3600 * 1000).toISOString()),
    supabaseAdmin
      .from("movies")
      .select("id, title_uz, views_count")
      .order("views_count", { ascending: false })
      .limit(5),
  ]);
  return {
    movies: movies.count ?? 0,
    reels: reels.count ?? 0,
    banners: banners.count ?? 0,
    clicksToday: clicks.count ?? 0,
    top: topClicks.data ?? [],
  };
});

/* -------------------- PROMOKODLAR -------------------- */

const promoInputSchema = z.object({
  id: z.string().uuid().optional(),
  code: z.string().min(2).max(40),
  reward_movies: z.number().int().min(0).max(1000).default(5),
  reward_xp: z.number().int().min(0).max(1000).default(0),
  max_uses: z.number().int().min(1).max(1000000).default(100),
  expires_at: z.string().max(40).optional().nullable(),
  is_active: z.boolean().default(true),
  note: z.string().max(300).optional().nullable(),
});

export const listPromos = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin
    .from("promo_codes")
    .select("*")
    .order("created_at", { ascending: false });
  return data ?? [];
});

export const savePromo = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => promoInputSchema.parse(data))
  .handler(async ({ data }) => {
    await requireAdmin();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { id, ...rest } = data;
    const payload = { ...rest, code: rest.code.trim().toUpperCase() };
    if (id) {
      const { error } = await supabaseAdmin.from("promo_codes").update(payload).eq("id", id);
      if (error) throw new Error(error.message);
    } else {
      const { error } = await supabaseAdmin.from("promo_codes").insert(payload);
      if (error) throw new Error(error.message);
    }
    return { ok: true as const };
  });

export const deletePromo = createServerFn({ method: "POST" })
  .inputValidator((data: { id: string }) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ data }) => {
    await requireAdmin();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("promo_codes").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true as const };
  });

/* -------------------- KINONI BOTGA YUBORISH -------------------- */

export const sendMovieToBot = createServerFn({ method: "POST" })
  .inputValidator((data: { id: string }) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ data }) => {
    await requireAdmin();
    const { notifyMovieAdded } = await import("./bot-handler.server");
    return notifyMovieAdded(data.id);
  });

/* -------------------- KINONI KANALGA JOYLASH -------------------- */

export const postToChannel = createServerFn({ method: "POST" })
  .inputValidator((data: { id: string }) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ data }) => {
    await requireAdmin();
    const { postMovieToChannel } = await import("./bot-handler.server");
    return postMovieToChannel(data.id);
  });

export const listMovieRequests = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin
    .from("movie_requests")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);
  return data ?? [];
});
