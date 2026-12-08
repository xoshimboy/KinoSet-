import { createFileRoute } from "@tanstack/react-router";
import { createHash, timingSafeEqual } from "crypto";

function deriveSecret(token: string) {
  return createHash("sha256").update(`telegram-webhook:${token}`).digest("base64url");
}

function safeEqual(a: string, b: string) {
  const l = Buffer.from(a);
  const r = Buffer.from(b);
  return l.length === r.length && timingSafeEqual(l, r);
}

export const Route = createFileRoute("/api/public/telegram/webhook")({
  server: {
    handlers: {
      GET: async () => {
        const configured = !!process.env.TELEGRAM_BOT_TOKEN;
        return Response.json({ ok: true, configured });
      },
      POST: async ({ request }) => {
        const token = process.env.TELEGRAM_BOT_TOKEN;
        if (!token) return new Response("Bot not configured", { status: 503 });

        const got = request.headers.get("X-Telegram-Bot-Api-Secret-Token") ?? "";
        if (!safeEqual(got, deriveSecret(token))) return new Response("Unauthorized", { status: 401 });

        try {
          const update = await request.json();
          const { handleUpdate } = await import("@/lib/bot-webhook.server");
          const reply = await handleUpdate(update);
          if (reply) return Response.json(reply);
        } catch (e) {
          console.error("[telegram] handler error", e);
        }
        return Response.json({ ok: true });
      },
    },
  },
});
