import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

type MovieRow = Database["public"]["Tables"]["movies"]["Row"];
export type PublicMovie = Omit<MovieRow, "video_url" | "tg_file_id"> & { has_video: boolean };

const LIST_TTL = 60_000;

let client: ReturnType<typeof createClient<Database>> | null = null;
function serverClient() {
  if (client) return client;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY!;
  client = createClient<Database>(process.env.SUPABASE_URL!, key, {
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
  return client;
}

async function useDemo() {
  const { hasSupabase } = await import("./config.server");
  return !hasSupabase();
}

function toPublic(m: MovieRow): PublicMovie {
  const { video_url, tg_file_id, ...rest } = m;
  return { ...rest, has_video: !!(video_url || tg_file_id || m.telegram_url) };
}

async function demoRows(): Promise<MovieRow[]> {
  const { DEMO_MOVIES } = await import("./demo-data.server");
  return DEMO_MOVIES.map((m) => ({
    ...m,
    is_published: true,
    tg_file_id: null,
    telegram_url: null,
    channel_message_id: null,
    channel_posted_at: null,
  }));
}

async function cachedQuery<T>(key: string, load: () => Promise<T>) {
  const { cached } = await import("./cache.server");
  return cached(key, LIST_TTL, load);
}

const MOVIE_COLUMNS =
  "id,code,title_uz,title_original,description,poster_url,banner_url,year,rating,duration,genre,category,quality,country,is_featured,is_published,views_count,created_at,telegram_url,channel_message_id,channel_posted_at,video_url,tg_file_id";

export const listBanners = createServerFn({ method: "GET" }).handler(async () => {
  if (await useDemo()) {
    const { DEMO_BANNERS } = await import("./demo-data.server");
    return DEMO_BANNERS.map(({ link_url: _l, ...b }) => ({ ...b, created_at: new Date().toISOString() }));
  }
  return cachedQuery("banners", async () => {
    const { data } = await serverClient().from("banners").select("*").order("sort_order");
    return data ?? [];
  });
});

export const listFeatured = createServerFn({ method: "GET" }).handler(async () => {
  if (await useDemo()) return (await demoRows()).filter((m) => m.is_featured).map(toPublic);
  return cachedQuery("featured", async () => {
    const { data } = await serverClient()
      .from("movies")
      .select(MOVIE_COLUMNS)
      .eq("is_featured", true)
      .order("created_at", { ascending: false })
      .limit(8);
    return ((data ?? []) as MovieRow[]).map(toPublic);
  });
});

export const listMovies = createServerFn({ method: "GET" }).handler(async () => {
  if (await useDemo()) return (await demoRows()).map(toPublic);
  return cachedQuery("movies", async () => {
    const { data } = await serverClient()
      .from("movies")
      .select(MOVIE_COLUMNS)
      .order("created_at", { ascending: false });
    return ((data ?? []) as MovieRow[]).map(toPublic);
  });
});

export const getMovie = createServerFn({ method: "GET" })
  .inputValidator((data: { id: string }) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ data }) => {
    if (await useDemo()) {
      const m = (await demoRows()).find((r) => r.id === data.id);
      return m ? toPublic(m) : null;
    }
    return cachedQuery(`movie:${data.id}`, async () => {
      const { data: movie } = await serverClient()
        .from("movies")
        .select(MOVIE_COLUMNS)
        .eq("id", data.id)
        .maybeSingle();
      return movie ? toPublic(movie as MovieRow) : null;
    });
  });

export const searchMovies = createServerFn({ method: "GET" })
  .inputValidator((data: { q: string }) => z.object({ q: z.string().max(200) }).parse(data))
  .handler(async ({ data }) => {
    const q = data.q.trim();
    if (!q) return [];
    if (await useDemo()) {
      const needle = q.toLowerCase();
      return (await demoRows())
        .filter(
          (m) =>
            m.title_uz.toLowerCase().includes(needle) ||
            (m.title_original ?? "").toLowerCase().includes(needle),
        )
        .map(toPublic);
    }
    const safe = q.replace(/[%_,()\\]/g, " ");
    const { data: results } = await serverClient()
      .from("movies")
      .select(MOVIE_COLUMNS)
      .or(`title_uz.ilike.%${safe}%,title_original.ilike.%${safe}%`)
      .limit(50);
    return ((results ?? []) as MovieRow[]).map(toPublic);
  });

export const listReels = createServerFn({ method: "GET" }).handler(async () => {
  if (await useDemo()) return [];
  return cachedQuery("reels", async () => {
    const { data } = await serverClient()
      .from("reels")
      .select("*")
      .order("created_at", { ascending: false });
    return data ?? [];
  });
});

/** Janr uchun admin panelidan qo'yilgan rasmlar: { slug: url } */
export const listGenreImages = createServerFn({ method: "GET" }).handler(async () => {
  if (await useDemo()) return {} as Record<string, string>;
  return cachedQuery("genreImages", async () => {
    const { data } = await (serverClient() as any).from("genre_images").select("slug, image_url");
    const out: Record<string, string> = {};
    for (const r of (data ?? []) as Array<{ slug: string; image_url: string }>) {
      if (r.image_url) out[r.slug] = r.image_url;
    }
    return out;
  });
});

export const trackClick = createServerFn({ method: "POST" })
  .inputValidator((data: { id: string }) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ data }) => {
    const { hasSupabaseAdmin } = await import("./config.server");
    if (!hasSupabaseAdmin()) return { ok: true as const };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [, { data: cur }] = await Promise.all([
      supabaseAdmin.from("click_stats").insert({ movie_id: data.id }),
      supabaseAdmin.from("movies").select("views_count").eq("id", data.id).maybeSingle(),
    ]);
    if (cur) {
      await supabaseAdmin
        .from("movies")
        .update({ views_count: (cur.views_count ?? 0) + 1 })
        .eq("id", data.id);
    }
    return { ok: true as const };
  });

export const getBotUsername = createServerFn({ method: "GET" }).handler(async () => {
  const { botUsername } = await import("./config.server");
  return { username: botUsername() };
});

export const getAppMode = createServerFn({ method: "GET" }).handler(async () => {
  const { isDemoMode, botUsername } = await import("./config.server");
  return { demo: isDemoMode(), botUsername: botUsername() };
});

export const listMovieParts = createServerFn({ method: "GET" })
  .inputValidator((data: { movieId: string }) =>
    z.object({ movieId: z.string().uuid() }).parse(data),
  )
  .handler(async ({ data }) => {
    if (await useDemo()) return [];
    return cachedQuery(`parts:${data.movieId}`, async () => {
      const { data: parts } = await serverClient()
        .from("movie_parts")
        .select("id, movie_id, part_number, title, created_at")
        .eq("movie_id", data.movieId)
        .order("part_number");
      return parts ?? [];
    });
  });

export const listAds = createServerFn({ method: "GET" }).handler(async () => {
  if (await useDemo()) return [];
  const rows = await cachedQuery("ads", async () => {
    const { data } = await serverClient()
      .from("ads")
      .select("*")
      .eq("is_active", true)
      .order("sort_order");
    return data ?? [];
  });
  const now = Date.now();
  return rows.filter((a: any) => {
    if (a.starts_at && new Date(a.starts_at).getTime() > now) return false;
    if (a.ends_at && new Date(a.ends_at).getTime() < now) return false;
    return true;
  });
});
