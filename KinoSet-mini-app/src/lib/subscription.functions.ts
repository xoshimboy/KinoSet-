import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const initDataSchema = z.string().max(4096);

export type Playback =
  | { status: "ok"; url: string; demo: boolean; expiresAt: string | null }
  | { status: "locked"; price: number; demo: boolean }
  | { status: "no-telegram"; price: number }
  | { status: "no-video" };

async function vipUntil(telegramId: number): Promise<Date | null> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin
    .from("bot_users")
    .select("is_vip, vip_expires_at")
    .eq("telegram_id", telegramId)
    .maybeSingle();
  if (!data?.is_vip || !data.vip_expires_at) return null;
  const until = new Date(data.vip_expires_at);
  return until.getTime() > Date.now() ? until : null;
}

export const getSubscription = createServerFn({ method: "POST" })
  .inputValidator((d: { initData: string }) => z.object({ initData: initDataSchema }).parse(d))
  .handler(async ({ data }) => {
    const { isDemoMode, SUBSCRIPTION_PRICE_STARS } = await import("./config.server");
    if (isDemoMode()) return { active: false, demo: true, expiresAt: null, price: SUBSCRIPTION_PRICE_STARS };
    const { verifyInitData } = await import("./telegram-auth.server");
    const user = verifyInitData(data.initData);
    if (!user) return { active: false, demo: false, expiresAt: null, price: SUBSCRIPTION_PRICE_STARS };
    const until = await vipUntil(user.id);
    return {
      active: !!until,
      demo: false,
      expiresAt: until?.toISOString() ?? null,
      price: SUBSCRIPTION_PRICE_STARS,
    };
  });

export const getPlayback = createServerFn({ method: "POST" })
  .inputValidator((d: { movieId: string; part?: number; initData: string; demoUnlocked?: boolean }) =>
    z
      .object({
        movieId: z.string().uuid(),
        part: z.number().int().min(0).max(1000).optional(),
        initData: initDataSchema,
        demoUnlocked: z.boolean().optional(),
      })
      .parse(d),
  )
  .handler(async ({ data }): Promise<Playback> => {
    const { isDemoMode, SUBSCRIPTION_PRICE_STARS } = await import("./config.server");
    const part = data.part ?? 0;

    if (isDemoMode()) {
      const { DEMO_MOVIES } = await import("./demo-data.server");
      const m = DEMO_MOVIES.find((x) => x.id === data.movieId);
      if (!m) return { status: "no-video" };
      if (!data.demoUnlocked) return { status: "locked", price: SUBSCRIPTION_PRICE_STARS, demo: true };
      return { status: "ok", url: m.video_url, demo: true, expiresAt: null };
    }

    const { verifyInitData, signStream } = await import("./telegram-auth.server");
    const user = verifyInitData(data.initData);
    if (!user) return { status: "no-telegram", price: SUBSCRIPTION_PRICE_STARS };

    const until = await vipUntil(user.id);
    if (!until) return { status: "locked", price: SUBSCRIPTION_PRICE_STARS, demo: false };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const source =
      part > 0
        ? (
            await supabaseAdmin
              .from("movie_parts")
              .select("video_url, tg_file_id")
              .eq("movie_id", data.movieId)
              .eq("part_number", part)
              .maybeSingle()
          ).data
        : (
            await supabaseAdmin
              .from("movies")
              .select("video_url, tg_file_id")
              .eq("id", data.movieId)
              .maybeSingle()
          ).data;

    if (!source || (!source.video_url && !source.tg_file_id)) return { status: "no-video" };
    const url = source.video_url || `/api/public/stream/${signStream(data.movieId, part)}`;
    return { status: "ok", url, demo: false, expiresAt: until.toISOString() };
  });

export const createSubscriptionInvoice = createServerFn({ method: "POST" })
  .inputValidator((d: { initData: string }) => z.object({ initData: initDataSchema }).parse(d))
  .handler(async ({ data }) => {
    const { isDemoMode, SUBSCRIPTION_PRICE_STARS } = await import("./config.server");
    if (isDemoMode()) return { ok: true as const, demo: true as const, link: null };

    const { verifyInitData } = await import("./telegram-auth.server");
    const user = verifyInitData(data.initData);
    if (!user) return { ok: false as const, error: "Ilovani Telegram ichida oching" };

    const { tg } = await import("./bot.server");
    const res = (await tg("createInvoiceLink", {
      title: "KinoSet obuna — 1 oy",
      description: "30 kun davomida barcha kinolarni mini ilovada cheksiz tomosha qiling.",
      payload: `sub:${user.id}`,
      currency: "XTR",
      prices: [{ label: "1 oylik obuna", amount: SUBSCRIPTION_PRICE_STARS }],
    })) as { ok: boolean; result?: string; description?: string };

    if (!res.ok || !res.result) return { ok: false as const, error: res.description ?? "To'lov yaratilmadi" };
    return { ok: true as const, demo: false as const, link: res.result };
  });
