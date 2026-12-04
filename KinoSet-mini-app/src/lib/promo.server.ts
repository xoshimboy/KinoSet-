type Target = { deviceId?: string; telegramId?: number };

export type PromoResult =
  | { ok: true; movies: number; xp: number; code: string }
  | { ok: false; error: string };

/** Promokodni tekshiradi va bir marta ishlatadi. */
export async function redeemPromoCode(
  db: any,
  rawCode: string,
  target: Target,
): Promise<PromoResult> {
  const code = rawCode.trim().toUpperCase();
  if (!code) return { ok: false, error: "Promokod bo'sh" };

  const { data: promo } = await db
    .from("promo_codes")
    .select("*")
    .eq("code", code)
    .maybeSingle();

  if (!promo) return { ok: false, error: "Bunday promokod topilmadi" };
  if (!promo.is_active) return { ok: false, error: "Bu promokod o'chirilgan" };
  if (promo.expires_at && new Date(promo.expires_at).getTime() < Date.now())
    return { ok: false, error: "Promokod muddati tugagan" };
  if (promo.used_count >= promo.max_uses)
    return { ok: false, error: "Promokod limiti tugagan" };

  const insert: Record<string, unknown> = { promo_id: promo.id };
  if (target.telegramId) insert.telegram_id = target.telegramId;
  if (target.deviceId) insert.device_id = target.deviceId;

  const { error } = await db.from("promo_redemptions").insert(insert);
  if (error) {
    if (String(error.code) === "23505")
      return { ok: false, error: "Siz bu promokodni allaqachon ishlatgansiz" };
    return { ok: false, error: "Xatolik yuz berdi, keyinroq urinib ko'ring" };
  }

  await db
    .from("promo_codes")
    .update({ used_count: promo.used_count + 1 })
    .eq("id", promo.id);

  return {
    ok: true,
    code,
    movies: promo.reward_movies ?? 0,
    xp: promo.reward_xp ?? 0,
  };
}
