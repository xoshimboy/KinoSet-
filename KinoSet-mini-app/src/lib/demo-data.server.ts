const BBB =
  "https://upload.wikimedia.org/wikipedia/commons/transcoded/c/c0/Big_Buck_Bunny_4K.webm/Big_Buck_Bunny_4K.webm.480p.vp9.webm";
const SINTEL =
  "https://upload.wikimedia.org/wikipedia/commons/transcoded/f/f1/Sintel_movie_4K.webm/Sintel_movie_4K.webm.480p.vp9.webm";
const FLOWER = "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4";

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const created = (daysAgo: number) => new Date(Date.now() - daysAgo * 86_400_000).toISOString();

type DemoMovie = {
  id: string;
  code: number;
  title_uz: string;
  title_original: string;
  description: string;
  poster_url: string;
  banner_url: string | null;
  year: number;
  rating: number;
  duration: number;
  genre: string[];
  category: string;
  quality: string;
  language: string;
  country: string;
  is_featured: boolean;
  views_count: number;
  created_at: string;
  video_url: string;
};

export const DEMO_MOVIES: DemoMovie[] = [
  {
    id: id(1), code: 101, title_uz: "Tungi shahar", title_original: "Night City",
    description: "Yomg'irli tunda yo'qolgan guvohni izlayotgan detektiv shahar ustidan hukmronlik qilayotgan maxfiy tashkilot izidan tushadi.",
    poster_url: "/demo/poster-1.webp", banner_url: "/demo/banner-1.webp", year: 2026, rating: 8.4, duration: 118,
    genre: ["Triller", "Jangari"], category: "kino", quality: "1080p", language: "O'zbek tilida", country: "AQSh",
    is_featured: true, views_count: 15420, created_at: created(1), video_url: SINTEL,
  },
  {
    id: id(2), code: 102, title_uz: "Cho'l afsonasi", title_original: "Legend of the Dunes",
    description: "Ipak yo'lidagi qadimiy shahar xarobalarida yashiringan xazinani izlab karvon bilan safarga chiqqan yosh sayyoh hikoyasi.",
    poster_url: "/demo/poster-2.webp", banner_url: "/demo/banner-2.webp", year: 2025, rating: 7.9, duration: 132,
    genre: ["Sarguzasht", "Tarixiy"], category: "kino", quality: "1080p", language: "O'zbek tilida", country: "O'zbekiston",
    is_featured: true, views_count: 9830, created_at: created(2), video_url: BBB,
  },
  {
    id: id(3), code: 103, title_uz: "Oxirgi signal", title_original: "The Last Signal",
    description: "Muzlagan sayyorada noma'lum signalni qabul qilgan kosmonavt insoniyat taqdirini hal qiluvchi tanlov oldida qoladi.",
    poster_url: "/demo/poster-3.webp", banner_url: "/demo/banner-3.webp", year: 2026, rating: 8.7, duration: 141,
    genre: ["Fantastika", "Drama"], category: "kino", quality: "4K", language: "O'zbek tilida", country: "Buyuk Britaniya",
    is_featured: true, views_count: 21050, created_at: created(0), video_url: SINTEL,
  },
  {
    id: id(4), code: 104, title_uz: "Samarqand sirlari", title_original: "Secrets of Samarkand",
    description: "Registon atrofida sodir bo'lgan sirli voqealarni tergov qilayotgan tajribali izquvar haqidagi serial.",
    poster_url: "/demo/poster-4.webp", banner_url: null, year: 2025, rating: 8.1, duration: 52,
    genre: ["Detektiv", "Tarixiy"], category: "serial", quality: "1080p", language: "O'zbek tilida", country: "O'zbekiston",
    is_featured: false, views_count: 7310, created_at: created(3), video_url: FLOWER,
  },
  {
    id: id(5), code: 105, title_uz: "Yulduzlar yo'li", title_original: "Path of Stars",
    description: "Kichkina qizcha va sehrli tulki osmondagi yulduzlar yo'li bo'ylab uyga qaytish yo'lini izlaydi.",
    poster_url: "/demo/poster-5.webp", banner_url: null, year: 2026, rating: 8.9, duration: 94,
    genre: ["Oilaviy", "Sarguzasht"], category: "multfilm", quality: "1080p", language: "O'zbek tilida", country: "Fransiya",
    is_featured: false, views_count: 12880, created_at: created(4), video_url: BBB,
  },
  {
    id: id(6), code: 106, title_uz: "Sakura qilichi", title_original: "Sakura Blade",
    description: "Ustozining qasosini olish uchun yo'lga chiqqan yosh samuray qiz haqida jangari anime.",
    poster_url: "/demo/poster-6.webp", banner_url: null, year: 2025, rating: 8.6, duration: 24,
    genre: ["Anime", "Jangari"], category: "anime", quality: "1080p", language: "O'zbek tilida", country: "Yaponiya",
    is_featured: false, views_count: 18400, created_at: created(5), video_url: FLOWER,
  },
  {
    id: id(7), code: 107, title_uz: "Muz qal'asi", title_original: "The Ice Castle",
    description: "Bo'ronli qishda tog'dagi muz qal'asiga qamalib qolgan ayol o'z o'tmishi bilan yuzma-yuz keladi.",
    poster_url: "/demo/poster-7.webp", banner_url: null, year: 2024, rating: 7.6, duration: 109,
    genre: ["Drama", "Melodrama"], category: "kino", quality: "720p", language: "O'zbek tilida", country: "Norvegiya",
    is_featured: false, views_count: 5120, created_at: created(6), video_url: SINTEL,
  },
  {
    id: id(8), code: 108, title_uz: "Tog' bo'ronlari", title_original: "Mountain Storms",
    description: "Tog'lar orasida yashovchi ikki urug' o'rtasidagi qadimiy adovat va sevgi haqidagi epik serial.",
    poster_url: "/demo/poster-8.webp", banner_url: null, year: 2026, rating: 8.2, duration: 48,
    genre: ["Drama", "Tarixiy"], category: "serial", quality: "1080p", language: "O'zbek tilida", country: "Qozog'iston",
    is_featured: false, views_count: 8940, created_at: created(7), video_url: BBB,
  },
];

export const DEMO_BANNERS = DEMO_MOVIES.filter((m) => m.banner_url).map((m, i) => ({
  id: id(900 + i),
  title: m.title_uz,
  subtitle: m.description,
  image_url: m.banner_url as string,
  movie_id: m.id,
  link_url: null as string | null,
  sort_order: i,
}));
