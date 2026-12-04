import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type Lang = "uz" | "ru" | "en";

const DICT = {
  uz: {
    nav_home: "Bosh", nav_movies: "Kinolar", nav_genres: "Janrlar", nav_search: "Qidirish", nav_settings: "Sozlamalar",
    popular: "Mashhur", new_movies: "Yangi kinolar", series: "Seriallar", anime: "Anime", cartoons: "Multfilmlar",
    all: "Barchasi", settings: "Sozlamalar", settings_sub: "Til, XP va ko'rish tarixi",
    language: "Til", vip: "VIP obuna", vip_sub: "Bir marta to'lang — 3 oy cheksiz kino",
    vip_buy: "Telegram bot orqali sotib olish", history: "Kino tarixi", clear: "Tozalash",
    promo: "Promokod", ad_title: "Reklama ko'rib XP oling", watch_tg: "Telegram'da ko'rish",
  },
  ru: {
    nav_home: "Главная", nav_movies: "Кино", nav_genres: "Жанры", nav_search: "Поиск", nav_settings: "Настройки",
    popular: "Популярное", new_movies: "Новые фильмы", series: "Сериалы", anime: "Аниме", cartoons: "Мультфильмы",
    all: "Все", settings: "Настройки", settings_sub: "Язык, XP и история просмотров",
    language: "Язык", vip: "VIP подписка", vip_sub: "Оплатите один раз — 3 месяца без лимита",
    vip_buy: "Купить через Telegram бот", history: "История просмотров", clear: "Очистить",
    promo: "Промокод", ad_title: "Смотрите рекламу — получайте XP", watch_tg: "Смотреть в Telegram",
  },
  en: {
    nav_home: "Home", nav_movies: "Movies", nav_genres: "Genres", nav_search: "Search", nav_settings: "Settings",
    popular: "Popular", new_movies: "New movies", series: "Series", anime: "Anime", cartoons: "Cartoons",
    all: "See all", settings: "Settings", settings_sub: "Language, XP and watch history",
    language: "Language", vip: "VIP plan", vip_sub: "Pay once — 3 months unlimited",
    vip_buy: "Buy via Telegram bot", history: "Watch history", clear: "Clear",
    promo: "Promo code", ad_title: "Watch an ad, earn XP", watch_tg: "Watch on Telegram",
  },
} as const;

export type Key = keyof typeof DICT.uz;

const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void; t: (k: Key) => string }>({
  lang: "uz",
  setLang: () => {},
  t: (k) => DICT.uz[k],
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>("uz");

  useEffect(() => {
    const saved = window.localStorage.getItem("kinoset_lang") as Lang | null;
    if (saved && saved in DICT) setLang(saved);
  }, []);

  const value = useMemo(
    () => ({
      lang,
      setLang: (l: Lang) => {
        setLang(l);
        try { window.localStorage.setItem("kinoset_lang", l); } catch { /* ignore */ }
      },
      t: (k: Key) => DICT[lang][k] ?? DICT.uz[k],
    }),
    [lang],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useI18n = () => useContext(Ctx);
export const LANGS: Array<{ code: Lang; label: string; flag: string }> = [
  { code: "uz", label: "O'zbek", flag: "🇺🇿" },
  { code: "ru", label: "Русский", flag: "🇷🇺" },
  { code: "en", label: "English", flag: "🇬🇧" },
];
