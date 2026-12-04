import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/hooks/vip-expiry")({
  server: {
    handlers: {
      POST: async () => {
        const { runVipExpiryCheck } = await import("@/lib/bot-handler.server");
        const result = await runVipExpiryCheck();
        return Response.json({ ok: true, ...result });
      },
    },
  },
});
