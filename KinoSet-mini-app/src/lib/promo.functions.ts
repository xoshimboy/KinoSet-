import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const redeemPromo = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z
      .object({
        code: z.string().min(2).max(40),
        deviceId: z.string().min(4).max(64),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { redeemPromoCode } = await import("./promo.server");
    return redeemPromoCode(supabaseAdmin, data.code, { deviceId: data.deviceId });
  });
