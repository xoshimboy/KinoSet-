import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

function serverClient() {
  const key = process.env.SUPABASE_PUBLISHABLE_KEY!;
  return createClient<Database>(process.env.SUPABASE_URL!, key, {
    auth: { persistSession: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) {
          h.delete("Authorization");
        }
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

export const listBanners = createServerFn({ method: "GET" }).handler(async () => {
  const s = serverClient();
  const { data } = await s.from("banners").select("*").order("sort_order");
  return data ?? [];
});

export const listFeatured = createServerFn({ method: "GET" }).handler(async () => {
  const s = serverClient();
  const { data } = await s
    .from("movies")
    .select("*")
    .eq("is_featured", true)
    .order("created_at", { ascending: false })
    .limit(8);
  return data ?? [];
});

export const listMovies = createServerFn({ method: "GET" }).handler(async () => {
  const s = serverClient();
  const { data } = await s.from("movies").select("*").order("created_at", { ascending: false });
  return data ?? [];
});

export const getMovie = createServerFn({ method: "GET" })
  .inputValidator((data: { id: string }) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ data }) => {
    const s = serverClient();
    const { data: movie } = await s.from("movies").select("*").eq("id", data.id).maybeSingle();
    return movie;
  });

export const searchMovies = createServerFn({ method: "GET" })
  .inputValidator((data: { q: string }) => z.object({ q: z.string().max(200) }).parse(data))
  .handler(async ({ data }) => {
    if (!data.q.trim()) return [];
    const s = serverClient();
    const { data: results } = await s
      .from("movies")
      .select("*")
      .or(`title_uz.ilike.%${data.q}%,title_original.ilike.%${data.q}%`)
      .limit(50);
    return results ?? [];
  });

export const listReels = createServerFn({ method: "GET" }).handler(async () => {
  const s = serverClient();
  const { data } = await s.from("reels").select("*").order("created_at", { ascending: false });
  return data ?? [];
});

/** Janr uchun admin panelidan qo'yilgan rasmlar: { slug: url } */
export const listGenreImages = createServerFn({ method: "GET" }).handler(async () => {
  const s = serverClient();
  const { data } = await (s as any).from("genre_images").select("slug, image_url");
  const out: Record<string, string> = {};
  for (const r of (data ?? []) as Array<{ slug: string; image_url: string }>) {
    if (r.image_url) out[r.slug] = r.image_url;
  }
  return out;
});

export const trackClick = createServerFn({ method: "POST" })
  .inputValidator((data: { id: string }) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("click_stats").insert({ movie_id: data.id });
    const { data: cur } = await supabaseAdmin
      .from("movies")
      .select("views_count")
      .eq("id", data.id)
      .maybeSingle();
    if (cur) {
      await supabaseAdmin
        .from("movies")
        .update({ views_count: (cur.views_count ?? 0) + 1 })
        .eq("id", data.id);
    }
    return { ok: true as const };
  });

export const getBotUsername = createServerFn({ method: "GET" }).handler(async () => {
  return { username: process.env.TELEGRAM_BOT_USERNAME ?? "KinoSet_bot" };
});

export const listMovieParts = createServerFn({ method: "GET" })
  .inputValidator((data: { movieId: string }) =>
    z.object({ movieId: z.string().uuid() }).parse(data),
  )
  .handler(async ({ data }) => {
    const s = serverClient();
    const { data: parts } = await s
      .from("movie_parts")
      .select("*")
      .eq("movie_id", data.movieId)
      .order("part_number");
    return parts ?? [];
  });

export const listAds = createServerFn({ method: "GET" }).handler(async () => {
  const s = serverClient();
  const { data } = await s
    .from("ads")
    .select("*")
    .eq("is_active", true)
    .order("sort_order");
  const now = Date.now();
  return (data ?? []).filter((a: any) => {
    if (a.starts_at && new Date(a.starts_at).getTime() > now) return false;
    if (a.ends_at && new Date(a.ends_at).getTime() < now) return false;
    return true;
  });
});
