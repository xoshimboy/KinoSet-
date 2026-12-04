# TASVR ONLINE — Telegram bot (Cloudflare Workers)

Fayl: `worker.js` (bitta fayl, hech qanday paket kerak emas).

## 1. Cloudflare'ga joylash

1. https://dash.cloudflare.com → **Workers & Pages** → **Create Worker**
2. Nom: `tasvr-bot` → **Deploy** → **Edit code**
3. `worker.js` ichidagi hamma kodni nusxalab qo'ying → **Deploy**

Yoki terminaldan:

```bash
npx wrangler deploy
```

## 2. O'zgaruvchilar (Settings → Variables)

| Nomi | Turi | Qiymat |
|---|---|---|
| `TELEGRAM_BOT_TOKEN` | Secret | @BotFather tokeni |
| `SUPABASE_URL` | Text | `https://xxcscurqcbnxnxrhdeki.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | Secret | service_role kaliti |
| `ADMIN_IDS` | Text | Sizning Telegram ID, vergul bilan: `12345,67890` |
| `WEBHOOK_SECRET` | Secret | O'zingiz o'ylab topgan maxfiy so'z |
| `SITE_URL` | Text | `https://tasvir-stream-hub.lovable.app` |
| `BOT_USERNAME` | Text | `KinoSet_bot` |

> Telegram ID ni bilish uchun botga `/id` yozing.

## 3. Webhook ulash

Brauzerda bir marta oching:

```
https://tasvr-bot.<accountingiz>.workers.dev/setup
```

Tekshirish: `/info`

## 4. Kino qo'shish (bot ichida)

1. Botga `/admin` yozing
2. **➕ Kino qo'shish** → kino **videosini** yuboring
3. Nom → yil → tavsif

Yoki tezroq: shunchaki **videoni botga tashlang**, keyin nomni yozing.

Kinolar `tg_file_id` orqali saqlanadi va **bot ichida** `sendVideo` bilan ko'rsatiladi — kanal umuman kerak emas.

## Admin komandalari

| Komanda | Vazifa |
|---|---|
| `/admin` | Admin panel tugmalari |
| `/set kalit qiymat` | Sozlama (`vip_price`, `free_limit`, `vip_movies`, `referral_bonus`, `card_number`, `card_owner`) |
| `/xp ID miqdor` | XP qo'shish |
| `/limit ID miqdor` | Kino limitini oshirish |
| `/sms ID matn` | Bitta odamga xabar |
| Panel → 📢 | Hammaga xabar (broadcast) |
| Panel → 💳 | To'lov cheklarini tasdiqlash/rad etish |

## Foydalanuvchi komandalari

`/start` · `/kinolar` · `/profil` · `/vip` · `/taklif` · `/top` · `/id`

## Ishlash mantig'i

- Yangi foydalanuvchi — **10 ta bepul kino**
- Har kino — **+1 XP**, har 10 XP = 1 daraja
- **VIP:** 8 000 so'm = 100 ta kino (chek → admin tasdiqlaydi → limit avtomatik oshadi)
- **Referral:** do'st 10 kun faol bo'lsa +2 kino (kunlik cron avtomatik tekshiradi)
