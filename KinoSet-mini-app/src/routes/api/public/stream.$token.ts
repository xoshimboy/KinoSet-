import { createFileRoute } from "@tanstack/react-router";

const filePathCache = new Map<string, { path: string; expires: number }>();

async function telegramFilePath(token: string, fileId: string) {
  const hit = filePathCache.get(fileId);
  if (hit && hit.expires > Date.now()) return hit.path;
  const res = await fetch(`https://api.telegram.org/bot${token}/getFile`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ file_id: fileId }),
  });
  const json = (await res.json()) as { ok: boolean; result?: { file_path?: string } };
  const path = json.ok ? json.result?.file_path : undefined;
  if (path) filePathCache.set(fileId, { path, expires: Date.now() + 50 * 60 * 1000 });
  return path ?? null;
}

export const Route = createFileRoute("/api/public/stream/$token")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const botToken = process.env.TELEGRAM_BOT_TOKEN;
        if (!botToken) return new Response("Not configured", { status: 503 });

        const { verifyStream } = await import("@/lib/telegram-auth.server");
        const claim = verifyStream(params.token);
        if (!claim) return new Response("Forbidden", { status: 403 });

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const row =
          claim.part > 0
            ? (
                await supabaseAdmin
                  .from("movie_parts")
                  .select("tg_file_id")
                  .eq("movie_id", claim.movieId)
                  .eq("part_number", claim.part)
                  .maybeSingle()
              ).data
            : (
                await supabaseAdmin
                  .from("movies")
                  .select("tg_file_id")
                  .eq("id", claim.movieId)
                  .maybeSingle()
              ).data;
        if (!row?.tg_file_id) return new Response("Not found", { status: 404 });

        const path = await telegramFilePath(botToken, row.tg_file_id);
        if (!path) return new Response("Video too large for Telegram Bot API", { status: 502 });

        const range = request.headers.get("Range");
        const upstream = await fetch(`https://api.telegram.org/file/bot${botToken}/${path}`, {
          headers: range ? { Range: range } : {},
        });

        const headers = new Headers();
        for (const h of ["Content-Type", "Content-Length", "Content-Range", "Accept-Ranges"]) {
          const v = upstream.headers.get(h);
          if (v) headers.set(h, v);
        }
        if (!headers.has("Accept-Ranges")) headers.set("Accept-Ranges", "bytes");
        headers.set("Cache-Control", "private, max-age=3600");
        return new Response(upstream.body, { status: upstream.status, headers });
      },
    },
  },
});
