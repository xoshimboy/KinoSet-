import { supabaseAdmin } from "@/integrations/supabase/client.server";

const GW = "https://connector-gateway.lovable.dev";
const MAX_DOWNLOAD = 20 * 1024 * 1024; // Telegram bot getFile limit

const TMDB_GENRES: Record<number, string> = {
  28: "Jangari", 10759: "Jangari", 12: "Sarguzasht", 16: "Multfilm", 35: "Komediya",
  80: "Kriminal", 99: "Biografiya", 18: "Drama", 10751: "Oilaviy", 14: "Fantastika",
  36: "Tarixiy", 27: "Qo'rqinchli", 10402: "Musiqiy", 9648: "Detektiv", 10749: "Romantik",
  878: "Fantastika", 10765: "Fantastika", 53: "Triller", 10752: "Urush", 10768: "Urush", 37: "Sarguzasht",
};

function keys() {
  const lovable = process.env.LOVABLE_API_KEY;
  const gemini = process.env.UDC_GEMINI_DEVELOPER_API_API_KEY;
  const tmdb = process.env.UDC_TMDB_API_KEY;
  if (!lovable || !gemini || !tmdb) throw new Error("AI yoki TMDB ulanmagan");
  return { lovable, gemini, tmdb };
}

type Guess = { title: string | null; original_title: string | null; year: number | null; is_series: boolean; confidence: number };

async function geminiGuess(hint: string, video?: { mime: string; b64: string }): Promise<Guess> {
  const k = keys();
  const parts: unknown[] = [];
  if (video) parts.push({ inline_data: { mime_type: video.mime, data: video.b64 } });
  parts.push({
    text:
      "Identify the film, series, cartoon or anime in this upload. Use the video frames, on-screen text, audio and these hints: " +
      JSON.stringify(hint || "(none)") +
      ". Return only JSON: {\"title\": Uzbek or common title, \"original_title\": English/original title, \"year\": number|null, \"is_series\": boolean, \"confidence\": 0..1}. Use null title if you cannot identify it.",
  });
  const res = await fetch(`${GW}/udc_gemini_developer_api/v1beta/models/gemini-3.5-flash-lite:generateContent`, {
    method: "POST",
    headers: { Authorization: `Bearer ${k.lovable}`, "X-Connection-Api-Key": k.gemini, "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{ parts }], generationConfig: { responseMimeType: "application/json" } }),
  });
  if (!res.ok) throw new Error(`Gemini xatosi [${res.status}]: ${(await res.text()).slice(0, 300)}`);
  const j = (await res.json()) as any;
  const txt = j?.candidates?.[0]?.content?.parts?.map((p: any) => p.text ?? "").join("") ?? "{}";
  try {
    const g = JSON.parse(txt.replace(/^```json|```$/g, "").trim());
    return { title: g.title ?? null, original_title: g.original_title ?? null, year: Number(g.year) || null, is_series: !!g.is_series, confidence: Number(g.confidence) || 0 };
  } catch {
    return { title: null, original_title: null, year: null, is_series: false, confidence: 0 };
  }
}

async function tmdb(path: string, params: Record<string, string>) {
  const k = keys();
  const qs = new URLSearchParams(params).toString();
  const res = await fetch(`${GW}/udc_tmdb/3${path}?${qs}`, {
    headers: { Authorization: `Bearer ${k.lovable}`, "X-Connection-Api-Key": k.tmdb },
  });
  if (!res.ok) throw new Error(`TMDB xatosi [${res.status}]: ${(await res.text()).slice(0, 300)}`);
  return (await res.json()) as any;
}

async function tmdbFind(g: Guess) {
  const query = g.original_title || g.title;
  if (!query) return null;
  const r = await tmdb("/search/multi", { query, include_adult: "false", language: "ru-RU" });
  const items = ((r.results ?? []) as any[]).filter((x) => x.media_type === "movie" || x.media_type === "tv");
  if (!items.length) return null;
  const year = (x: any) => Number((x.release_date || x.first_air_date || "").slice(0, 4)) || null;
  return items.find((x) => g.year && year(x) === g.year) ?? items[0];
}

async function downloadVideo(fileId: string, fileSize?: number) {
  if (fileSize && fileSize > MAX_DOWNLOAD) return null;
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return null;
  const f = (await (await fetch(`https://api.telegram.org/bot${token}/getFile`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ file_id: fileId }),
  })).json()) as any;
  if (!f.ok || !f.result?.file_path) return null;
  const bin = await fetch(`https://api.telegram.org/file/bot${token}/${f.result.file_path}`);
  if (!bin.ok) return null;
  const buf = Buffer.from(await bin.arrayBuffer());
  return buf.byteLength > MAX_DOWNLOAD ? null : buf.toString("base64");
}

export type AiAddInput = { fileId: string; hint?: string; mime?: string; fileSize?: number; titleOverride?: string };
export type AiAddResult =
  | { ok: true; id: string; code: number | null; title: string; hasPoster: boolean }
  | { ok: false; needTitle: true; reason: string };

/** Videoni AI bilan taniydi, TMDBdan ma'lumot/poster oladi va bazaga qo'shadi. */
export async function aiAddMovie(input: AiAddInput): Promise<AiAddResult> {
  let guess: Guess;
  if (input.titleOverride?.trim()) {
    guess = await geminiGuess(`Administrator says the title is: ${input.titleOverride.trim()}`);
    if (!guess.title) guess = { title: input.titleOverride.trim(), original_title: input.titleOverride.trim(), year: null, is_series: false, confidence: 1 };
  } else {
    const b64 = await downloadVideo(input.fileId, input.fileSize);
    guess = await geminiGuess(input.hint ?? "", b64 ? { mime: input.mime || "video/mp4", b64 } : undefined);
    if (!guess.title || guess.confidence < 0.45) {
      return { ok: false, needTitle: true, reason: b64 ? "AI kinoni aniq taniy olmadi" : "Video 20 MB dan katta, AI uni ko'ra olmaydi" };
    }
  }

  const hit = await tmdbFind(guess).catch(() => null);
  const isTv = hit?.media_type === "tv" || guess.is_series;
  const genreIds: number[] = hit?.genre_ids ?? [];
  const genres = [...new Set(genreIds.map((id) => TMDB_GENRES[id]).filter(Boolean))];
  const animated = genreIds.includes(16);
  const japanese = (hit?.origin_country ?? []).includes("JP") || hit?.original_language === "ja";
  const category = animated && japanese ? "anime" : animated ? "multfilm" : isTv ? "serial" : "kino";
  if (category === "anime" && !genres.includes("Anime")) genres.push("Anime");
  const yearStr = hit?.release_date || hit?.first_air_date || "";

  const row = {
    title_uz: guess.title || hit?.title || hit?.name || input.titleOverride || "Nomsiz kino",
    title_original: hit?.original_title || hit?.original_name || guess.original_title,
    year: Number(yearStr.slice(0, 4)) || guess.year,
    description: hit?.overview || null,
    rating: hit?.vote_average ? Math.round(hit.vote_average * 10) / 10 : null,
    poster_url: hit?.poster_path ? `https://image.tmdb.org/t/p/w500${hit.poster_path}` : null,
    banner_url: hit?.backdrop_path ? `https://image.tmdb.org/t/p/w1280${hit.backdrop_path}` : null,
    genre: genres,
    category,
    quality: "HD",
    tg_file_id: input.fileId,
  };
  const { data, error } = await supabaseAdmin.from("movies").insert(row).select("id, code").single();
  if (error) throw new Error(error.message);
  return { ok: true, id: data.id, code: (data as any).code ?? null, title: row.title_uz, hasPoster: !!row.poster_url };
}
