import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { listMovies } from "@/lib/movies.functions";
import { MovieCard } from "@/components/MovieCard";
import { GENRES } from "@/lib/genres";

const allMovies = queryOptions({ queryKey: ["movies", "all"], queryFn: () => listMovies() });

export const Route = createFileRoute("/qidirish")({
  validateSearch: (s: Record<string, unknown>) => ({ janr: typeof s.janr === "string" ? s.janr : "" }),
  head: () => ({
    meta: [
      { title: "Qidirish — KinoSet" },
      { name: "description", content: "KinoSet'dagi kinolarni qidiring." },
      { property: "og:title", content: "Qidirish — KinoSet" },
      { property: "og:description", content: "Kinolarni tez toping." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(allMovies),
  component: QidirishPage,
});

function QidirishPage() {
  const { janr } = Route.useSearch();
  const navigate = useNavigate({ from: "/qidirish" });
  const { data: movies } = useSuspenseQuery(allMovies);
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");

  const results = useMemo(() => {
    const t = term.trim().toLowerCase();
    return (movies as any[]).filter((mv) => {
      const byGenre = !janr || (mv.genre ?? []).some((g: string) => g.toLowerCase() === janr.toLowerCase());
      if (!byGenre) return false;
      if (!t) return true;
      if (String(mv.code ?? "") === t) return true;
      return (
        mv.title_uz?.toLowerCase().includes(t) ||
        mv.title_original?.toLowerCase().includes(t)
      );
    });
  }, [movies, term, janr]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setTerm(q);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-5 pb-28">
      <h1 className="font-display text-3xl tracking-wide text-foreground">Qidirish</h1>
      <p className="mt-1 text-sm text-muted-foreground">Nom yoki kino kodi bo'yicha toping</p>
      <form onSubmit={submit} className="mt-4 flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setTerm(e.target.value);
            }}
            placeholder="Kino nomi yoki kodi (masalan 830)..."
            className="h-11 w-full rounded-lg border border-border bg-card pl-9 pr-3 text-sm outline-none placeholder:text-muted-foreground focus:border-foreground/50"
          />
        </div>
        <button
          type="submit"
          className="h-11 rounded-lg bg-telegram px-5 text-sm font-bold text-telegram-foreground transition-opacity hover:opacity-90"
        >
          Qidirish
        </button>
      </form>

      <div className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <button
          onClick={() => navigate({ search: { janr: "" } })}
          className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
            janr ? "bg-white/10 text-white/70" : "bg-white/90 text-black"
          }`}
        >
          Hammasi
        </button>
        {GENRES.map((g) => {
          const active = janr.toLowerCase() === g.label.toLowerCase();
          return (
            <button
              key={g.slug}
              onClick={() => navigate({ search: { janr: active ? "" : g.label } })}
              className="shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold text-white transition-all"
              style={{
                background: active
                  ? `linear-gradient(135deg, ${g.from}, ${g.to})`
                  : "rgba(255,255,255,0.10)",
              }}
            >
              {g.emoji} {g.label}
            </button>
          );
        })}
      </div>

      <div className="mt-5">
        {results.length === 0 ? (
          <p className="py-16 text-center text-muted-foreground">Natija topilmadi</p>
        ) : (
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
            {results.map((mv: any) => (
              <MovieCard key={mv.id} movie={mv} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
