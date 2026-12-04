import { Link } from "@tanstack/react-router";
import { Star, Film } from "lucide-react";

type Movie = {
  id: string;
  title_uz: string;
  poster_url: string | null;
  rating: number | null;
  year?: number | null;
  category?: string | null;
  quality?: string | null;
  code?: number | null;
  genre?: string[] | null;
};

// Neutral (oq-qora) gradients — hech qanday qizil/sariq yonish yo'q,
// sekin internetda ham poster o'rni sokin kulrang bo'lib turadi.
const PALETTES = [
  ["#e6e6e6", "#8f8f8f"],
  ["#d9d9d9", "#767676"],
  ["#f2f2f2", "#a3a3a3"],
  ["#cfcfcf", "#6b6b6b"],
];

function paletteFor(id: string): [string, string] {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return PALETTES[h % PALETTES.length] as [string, string];
}

// Random stock photos (picsum) look nothing like a poster — render our own
// designed poster art instead of a meaningless photo.
function isRealPoster(url: string | null): url is string {
  return !!url && !url.includes("picsum.photos") && !url.includes("placehold");
}

export function MovieCard({ movie }: { movie: Movie }) {
  const [a, b] = paletteFor(movie.id);
  const poster = isRealPoster(movie.poster_url) ? movie.poster_url : null;
  return (
    <Link to="/kino/$id" params={{ id: movie.id }} className="group block">
      <div
        className="relative aspect-[2/3] overflow-hidden rounded-xl p-[2px] transition-all duration-300 group-hover:-translate-y-0.5"
        style={{
          background: `linear-gradient(135deg, ${a}, ${b})`,
          boxShadow: `0 12px 34px -14px ${a}`,
        }}
      >
        <div
          className="relative h-full w-full overflow-hidden rounded-[10px]"
          style={{ background: `linear-gradient(135deg, ${a}, ${b})` }}
        >
        {poster ? (
          <img
            src={poster}
            alt={movie.title_uz}
            loading="lazy"
            className="poster-still h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.05]"
          />
        ) : (
          <div className="relative flex h-full flex-col justify-between overflow-hidden p-3 text-left">
            {/* light sweep + soft blobs so each generated poster feels crafted */}
            <div
              className="pointer-events-none absolute -left-6 -top-10 h-24 w-24 rounded-full opacity-60 blur-2xl"
              style={{ background: b }}
            />
            <div
              className="pointer-events-none absolute -bottom-8 -right-6 h-28 w-28 rounded-full opacity-50 blur-2xl"
              style={{ background: a }}
            />
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.18]"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(115deg, rgba(0,0,0,.55) 0 2px, transparent 2px 14px)",
              }}
            />
            <div className="relative flex items-center gap-1.5">
              <Film className="h-3.5 w-3.5 text-black/70" />
              <span className="text-[9px] font-black uppercase tracking-[0.22em] text-black/70">
                {movie.category || "kino"}
              </span>
            </div>
            <div className="relative">
              <h4 className="font-display text-[19px] leading-[0.95] text-black/85 line-clamp-4 drop-shadow-sm">
                {movie.title_uz}
              </h4>
              <div className="mt-1.5 flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-black/60">
                {movie.year ? <span>{movie.year}</span> : null}
                {movie.quality ? <span>{movie.quality}</span> : null}
              </div>
            </div>
          </div>
        )}

        {movie.rating != null && Number(movie.rating) > 0 && (
          <div className="absolute left-1.5 top-1.5 flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[11px] backdrop-blur">
            <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
            <span className="font-semibold tabular-nums text-white">
              {Number(movie.rating).toFixed(1)}
            </span>
          </div>
        )}

        {movie.code != null && (
          <div className="absolute right-1.5 top-1.5 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-bold tabular-nums text-white backdrop-blur">
            #{movie.code}
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/70 to-transparent" />
        </div>
      </div>
      <h3 className="mt-1.5 line-clamp-1 text-[13px] font-semibold text-foreground transition-colors group-hover:text-gold">
        {movie.title_uz}
      </h3>
      <p className="line-clamp-1 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
        {[movie.year, ...(movie.genre ?? []).slice(0, 2)].filter(Boolean).join(" • ")}
      </p>
    </Link>
  );
}
