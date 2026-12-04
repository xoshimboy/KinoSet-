/** Janrlar — sayt va bot uchun umumiy ro'yxat (brauzerda ham ishlaydi) */
export type GenreDef = {
  slug: string;
  label: string;
  emoji: string;
  from: string;
  to: string;
};

export const GENRES: GenreDef[] = [
  { slug: "jangari", label: "Jangari", emoji: "⚔️", from: "#b3261e", to: "#ff7a45" },
  { slug: "drama", label: "Drama", emoji: "🎭", from: "#7b2ff7", to: "#a855f7" },
  { slug: "komediya", label: "Komediya", emoji: "😄", from: "#b45309", to: "#f59e0b" },
  { slug: "romantik", label: "Romantik", emoji: "❤️", from: "#9d174d", to: "#f43f5e" },
  { slug: "triller", label: "Triller", emoji: "🔪", from: "#0f172a", to: "#334155" },
  { slug: "detektiv", label: "Detektiv", emoji: "🔎", from: "#0c4a6e", to: "#0ea5e9" },
  { slug: "kriminal", label: "Kriminal", emoji: "🚨", from: "#1f1f1f", to: "#4b5563" },
  { slug: "qorqinchli", label: "Qo'rqinchli", emoji: "👻", from: "#111827", to: "#6d28d9" },
  { slug: "fantastika", label: "Fantastika", emoji: "🚀", from: "#312e81", to: "#4f46e5" },
  { slug: "sarguzasht", label: "Sarguzasht", emoji: "🧭", from: "#065f46", to: "#10b981" },
  { slug: "urush", label: "Urush", emoji: "🪖", from: "#3f2d0f", to: "#a16207" },
  { slug: "tarixiy", label: "Tarixiy", emoji: "🏛", from: "#44403c", to: "#a8a29e" },
  { slug: "biografiya", label: "Biografiya", emoji: "📖", from: "#155e75", to: "#22d3ee" },
  { slug: "musiqiy", label: "Musiqiy", emoji: "🎵", from: "#701a75", to: "#e879f9" },
  { slug: "sport", label: "Sport", emoji: "🏆", from: "#166534", to: "#84cc16" },
  { slug: "multfilm", label: "Multfilm", emoji: "🧸", from: "#c2410c", to: "#fbbf24" },
  { slug: "anime", label: "Anime", emoji: "🌸", from: "#9f1239", to: "#fb7185" },
  { slug: "oilaviy", label: "Oilaviy", emoji: "👨‍👩‍👧", from: "#0369a1", to: "#38bdf8" },
  { slug: "jumboq", label: "Jumboq", emoji: "🧩", from: "#4c1d95", to: "#8b5cf6" },
  { slug: "ujis", label: "Ujis", emoji: "🕸", from: "#1c1917", to: "#78716c" },
];

export function genreBySlug(slug: string) {
  return GENRES.find((g) => g.slug === slug);
}

/** «Jangari» / «jangari» / «#Jangari» → slug */
export function normalizeGenre(raw: string) {
  const v = raw
    .toLowerCase()
    .replace(/[#\s]/g, "")
    .replace(/[''`]/g, "");
  return GENRES.find((g) => g.slug === v || g.label.toLowerCase().replace(/[''`\s]/g, "") === v)?.slug;
}