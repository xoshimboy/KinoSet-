import { SUBSCRIPTION_PERIOD_SECONDS, SUBSCRIPTION_PRICE_STARS } from "./config.server";
import { tg } from "./bot.server";

type PreCheckout = {
  id: string;
  from: { id: number };
  currency: string;
  total_amount: number;
  invoice_payload: string;
};

type SuccessfulPayment = {
  currency: string;
  total_amount: number;
  invoice_payload: string;
  telegram_payment_charge_id: string;
};

function validPayload(payload: string, fromId: number, currency: string, amount: number) {
  return payload === `sub:${fromId}` && currency === "XTR" && amount === SUBSCRIPTION_PRICE_STARS;
}

export async function handlePreCheckout(q: PreCheckout) {
  const ok = validPayload(q.invoice_payload, q.from.id, q.currency, q.total_amount);
  await tg("answerPreCheckoutQuery", {
    pre_checkout_query_id: q.id,
    ok,
    ...(ok ? {} : { error_message: "To'lov ma'lumotlari noto'g'ri. Qaytadan urinib ko'ring." }),
  });
}

/** Extends the VIP period once per Telegram charge id. */
export async function handleSuccessfulPayment(fromId: number, p: SuccessfulPayment) {
  if (!validPayload(p.invoice_payload, fromId, p.currency, p.total_amount)) {
    console.error("[payments] rejected payment", fromId, p.telegram_payment_charge_id);
    return;
  }
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  const { error: dupError } = await (supabaseAdmin as any).from("star_payments").insert({
    charge_id: p.telegram_payment_charge_id,
    telegram_id: fromId,
    amount: p.total_amount,
  });
  if (dupError?.code === "23505") return;
  if (dupError) console.error("[payments] star_payments insert failed:", dupError.message);

  const { data: user } = await supabaseAdmin
    .from("bot_users")
    .select("vip_expires_at")
    .eq("telegram_id", fromId)
    .maybeSingle();

  const now = Date.now();
  const current = user?.vip_expires_at ? new Date(user.vip_expires_at).getTime() : 0;
  const base = Math.max(now, current);
  const expires = new Date(base + SUBSCRIPTION_PERIOD_SECONDS * 1000).toISOString();

  await supabaseAdmin.from("bot_users").upsert(
    {
      telegram_id: fromId,
      is_vip: true,
      vip_expires_at: expires,
      vip_purchased_at: new Date(now).toISOString(),
    },
    { onConflict: "telegram_id" },
  );

  await tg("sendMessage", {
    chat_id: fromId,
    text: `Obuna faollashtirildi. Muddati: ${expires.slice(0, 10)} gacha.`,
  });
}
