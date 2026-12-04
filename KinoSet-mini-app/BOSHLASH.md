# KinoSet — mini appning to‘liq manba kodi

## ZIP ichida
- Sayt va Telegram mini app sahifalari, admin panel, dizayn va rasmlar.
- Amaldagi Telegram bot ishlovchisi va webhook: `src/lib/bot-handler.server.ts` va `src/routes/api/public/telegram/webhook.ts`.
- Gemini/TMDB orqali AI kino qo‘shish: `src/lib/ai-movie.server.ts`.
- Paketlar ro‘yxati, aniq versiyalarni saqlovchi `bun.lock`, sozlamalar va mavjud baza migratsiyalari.
- `.env.example`: qiymatlari bo‘sh sozlama namunasi.

Maxfiy kalitlar, haqiqiy `.env`, Git tarixi, ichki Lovable fayllari, o‘rnatilgan paketlar va yig‘ilgan fayllar kiritilmagan. Avtomatik yaratiladigan `src/routeTree.gen.ts` Vite ishga tushganda qayta yaratiladi.

## Muhim: bu tayyor mustaqil server nusxasi emas
Bu ZIP hozirgi manba kodining nusxasi. Jonli baza yozuvlari, foydalanuvchilar, yuklangan kinolar va saqlash xizmatidagi fayllar ZIP ichida emas. Ular alohida ko‘chiriladi. Mavjud migratsiyalar tarixiy fayllar: ularda eski VIP/reklama sozlamalari ham bor; ular jonli bazaning to‘liq, joriy nusxasi ekanligi tekshirilmagan. Ularni jonli bazaga qayta qo‘llamang.

Lovable Cloud maxfiy server kaliti va baza parolini yuklab olish imkonini bermaydi. Mustaqil serverga ko‘chirishda o‘zingiz boshqaradigan baza va uning server kalitlarini sozlash kerak. Hech qanday haqiqiy maxfiy kalit bu arxivda berilmagan.

AI oddiy Gemini/TMDB kalitlari bilan bevosita ishlamaydi: hozirgi kod Lovable orqali ulangan xizmatlarga murojaat qiladi. Boshqa serverda ham ushbu ulanishlar va ularga ruxsat kerak; aks holda AI qismini alohida moslashtirish talab qilinadi. ZIP tayyorlash doirasida AI usuli o‘zgartirilmadi.

## Mahalliy ishga tushirish
1. Bun va Node.js 22 yoki yangiroq versiyasini o‘rnating.
2. Arxivni oching va `KinoSet-mini-app` papkasiga kiring.
3. `.env.example` nusxasini `.env` deb saqlang; kerakli ochiq va maxfiy qiymatlarni kiriting. `.env`ni hech kimga yubormang.
4. Paketlarni o‘rnating:

```sh
bun install --frozen-lockfile
bun run dev
```

Vite terminalda ko‘rsatgan manzilni oching. Saytning ishlashi uchun baza ulanishi kerak. Admin panel: `/admin`.

Paketlardan biri tashqi muhitda topilmasa yoki unga kirish rad etilsa, ayniqsa `@lovable.dev/vite-tanstack-config`, uni o‘zboshimchalik bilan olib tashlamang: loyiha yig‘ish sozlamalarini moslashtirish kerak bo‘ladi. Toza tashqi kompyuterda paket o‘rnatish ushbu eksportda sinovdan o‘tkazilmagan.

## Internetga joylash
Bu React/TanStack Start to‘liq serverli ilova, faqat statik HTML hosting yetarli emas. Mavjud sozlamalar Cloudflare turidagi server muhitiga yo‘naltirilgan; Node moslik rejimi va barcha paketlarning yig‘ilishi kerak.

```sh
bun run build
```

Natijani hosting talabiga mos joylashtiring. Serverga maxfiy sozlamalarni alohida kiriting; brauzer sozlamalari yig‘ish vaqtida beriladi. Hostingga joylash va yangi serverda ishga tushirish ushbu ZIP tayyorlashda sinovdan o‘tkazilmagan.

## Telegram mini app va bot
- BotFather’da menu/mini app manzilini yangi HTTPS sayt manziliga sozlang.
- `SITE_URL` va admin paneldagi sayt manzilini bir xil qiling.
- Telegram webhook manzili: `https://SIZNING-DOMENINGIZ/api/public/telegram/webhook`.
- Webhook `secret_token` qiymati oddiy bot tokeni emas: kod `telegram-webhook:` + bot tokenining SHA-256 xeshini base64url ko‘rinishida tekshiradi. Webhookni yangi serverda admin paneldagi bot sozlamalari orqali ulang; qo‘lda ulaganda ham shu hosila qiymatni ishlating. Tokenni faqat xavfsiz server vositasida ishlating, brauzer havolasiga joylamang.
- Bitta botda faqat bitta faol webhook bo‘ladi; yangisini ulash eski sayt botini almashtiradi.
- `ADMIN_TELEGRAM_ID` sizning Telegram ID’ingiz, `ADMIN_PASSWORD` admin paroli, `SESSION_SECRET` uzun tasodifiy maxfiy qiymat bo‘lishi kerak.
- Telegram orqali video yuklab olishning 20 MB cheklovi saqlanadi; katta kino uchun nomni yozish talab qilinishi mumkin.

## Eski fayllar haqida
`worker.js`, `wrangler.toml` va `BOT-DEPLOY.md` eski alohida botga tegishli. To‘liq manba nusxasi bo‘lishi uchun saqlangan, lekin amaldagi mini appni ulashda ularni ishlatmang: eski VIP/referral mantiqi hozirgi bepul-cheksiz tizimga mos emas. `wrangler.toml` ichidagi eski baza manzili bo‘shatildi va sayt manzili yangilandi. Boshlashda ushbu `BOSHLASH.md`ga amal qiling.

## Tekshiruv
Arxiv fayllari ro‘yxati, ZIP yaxlitligi, manba fayllari qamrovi va maxfiy fayllar chiqarib tashlangani tekshiriladi. ZIP alohida serverda xatosiz ishlaydi degan kafolat emas: baza, xizmatlar va hosting sozlamalari zarur.
