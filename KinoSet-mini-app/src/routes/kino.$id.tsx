import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { queryOptions, useSuspenseQuery, useQuery } from "@tanstack/react-query";
import { ArrowLeft, Send, Star, PlayCircle, Check, Film } from "lucide-react";
import { getMovie, trackClick, listMovieParts, getBotUsername } from "@/lib/movies.functions";
import { pushHistory } from "@/hooks/use-history";
import { AdReward } from "@/components/AdReward";
import { useXp } from "@/hooks/use-xp";
import { OrbLoader, GlitchLoader } from "@/components/Loaders";

const movieQ = (id: string) =>
  queryOptions({ queryKey: ["movie", id], queryFn: () => getMovie({ data: { id } }) });

export const Route = createFileRoute("/kino/$id")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(movieQ(params.id)),
  head: ({ loaderData }) => {
    const title = loaderData?.title_uz ?? "Kino";
    return {
      meta: [
        { title: `${title} — KinoSet` },
        {
          name: "description",
          content: (loaderData?.description ?? title).slice(0, 160),
        },
        { property: "og:title", content: `${title} — KinoSet` },
        { property: "og:description", content: (loaderData?.description ?? title).slice(0, 160) },
        ...(loaderData?.poster_url
          ? ([
              { property: "og:image", content: loaderData.poster_url },
              { name: "twitter:image", content: loaderData.poster_url },
            ] as const)
          : []),
      ],
    };
  },
  component: KinoDetail,
  notFoundComponent: () => (
    <p className="py-20 text-center text-muted-foreground">Kino topilmadi</p>
  ),
  pendingComponent: () => (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-8">
      <OrbLoader />
      <GlitchLoader text="KinoSet" />
    </div>
  ),
});

function KinoDetail() {
  const { id } = Route.useParams();
  const router = useRouter();
  const { data: m } = useSuspenseQuery(movieQ(id));
  const { data: parts } = useQuery({
    queryKey: ["movieParts", id],
    queryFn: () => listMovieParts({ data: { movieId: id } }),
  });
  const { data: bot } = useQuery({ queryKey: ["botUsername"], queryFn: () => getBotUsername() });
  const botName = bot?.username ?? "KinoSet_bot";
  const { awardAd } = useXp();
  const [sending, setSending] = useState<"loading" | "done" | null>(null);

  useEffect(() => {
    if (sending !== "loading") return;
    const t1 = setTimeout(() => setSending("done"), 1800);
    return () => clearTimeout(t1);
  }, [sending]);
  useEffect(() => {
    if (sending !== "done") return;
    const t2 = setTimeout(() => setSending(null), 2600);
    return () => clearTimeout(t2);
  }, [sending]);

  if (!m) {
    return <p className="py-20 text-center text-muted-foreground">Kino topilmadi</p>;
  }

  function onTelegramClick() {
    trackClick({ data: { id } }).catch(() => {});
    pushHistory({ id: m!.id, title: m!.title_uz, poster: m!.poster_url ?? null });
    setSending("loading");
  }

  return (
    <article className="mx-auto max-w-4xl px-4 py-4">
      {sending && (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-7 bg-background/85 px-6 backdrop-blur-xl">
          {sending === "loading" ? (
            <>
              <OrbLoader />
              <GlitchLoader text="Yuborilmoqda" />
              <p className="text-center text-sm text-muted-foreground">
                Kino Telegram botga yuborilmoqda…
              </p>
            </>
          ) : (
            <div className="animate-rise-in flex flex-col items-center gap-4 text-center">
              <div className="animate-glow-pulse flex h-20 w-20 items-center justify-center rounded-full bg-telegram">
                <Check className="h-10 w-10 text-telegram-foreground" />
              </div>
              <h2 className="font-display text-3xl text-foreground">Telegram botga o'tdingiz!</h2>
              <p className="max-w-xs text-sm text-muted-foreground">
                Kino botga yuborildi 🎬 Telegram'ni ochib tomosha qilishni boshlang.
              </p>
            </div>
          )}
        </div>
      )}

      <button
        onClick={() => router.history.back()}
        className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Orqaga
      </button>

      <div className="grid grid-cols-[110px_1fr] gap-4 sm:grid-cols-[200px_1fr]">
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          {m.poster_url && !m.poster_url.includes("picsum.photos") ? (
            <img src={m.poster_url} alt={m.title_uz} className="h-full w-full object-cover" />
          ) : (
            <div className="bg-brand-gradient flex aspect-[2/3] flex-col justify-between p-3">
              <Film className="h-4 w-4 text-black/70" />
              <span className="font-display text-xl leading-none text-black/85 line-clamp-4">
                {m.title_uz}
              </span>
            </div>
          )}
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap gap-1.5">
            {(m.genre ?? []).slice(0, 2).map((g) => (
              <span
                key={g}
                className="rounded-sm border border-gold/30 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-gold"
              >
                {g}
              </span>
            ))}
            {m.quality && (
              <span className="rounded-sm bg-muted px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                {m.quality}
              </span>
            )}
          </div>
          <h1 className="font-display mt-2 text-3xl leading-tight text-foreground sm:text-5xl">
            {m.title_uz}
          </h1>
          {m.title_original && (
            <p className="mt-0.5 text-sm text-muted-foreground">{m.title_original}</p>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            {m.rating != null && Number(m.rating) > 0 && (
              <span className="inline-flex items-center gap-1">
                <Star className="h-3.5 w-3.5 fill-gold text-gold" />
                <span className="font-semibold text-foreground">{Number(m.rating).toFixed(1)}</span>
              </span>
            )}
            {m.year && <span>{m.year}</span>}
            {m.country && <span>{m.country}</span>}
            {m.duration && <span>{m.duration} daq.</span>}
          </div>
        </div>
      </div>

      {m.description && (
        <p className="mt-6 whitespace-pre-line text-sm leading-relaxed text-foreground/90">
          {m.description}
        </p>
      )}

      {(parts?.length ?? 0) > 0 && (
        <section className="mt-6">
          <h2 className="mb-2 text-sm font-bold uppercase tracking-widest text-muted-foreground">
            Qismlar ({parts!.length})
          </h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {parts!.map((p) => (
              <a
                key={p.id}
                href={`https://t.me/${botName}?start=movie_${m.id}_p${p.part_number}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={onTelegramClick}
                className="ios-card flex items-center gap-2 p-3 text-sm font-semibold transition-transform active:scale-[0.98]"
              >
                <PlayCircle className="h-4 w-4 shrink-0 text-brand-blue" />
                <span className="truncate">{p.title || `${p.part_number}-qism`}</span>
              </a>
            ))}
          </div>
        </section>
      )}

      <div className="mt-6">
        {m.tg_file_id || m.telegram_url ? (
          <a
            href={
              m.tg_file_id
                ? `https://t.me/${botName}?start=movie_${m.id}`
                : (m.telegram_url as string)
            }
            target="_blank"
            rel="noopener noreferrer"
            onClick={onTelegramClick}
            className="animate-glow-pulse flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-telegram text-base font-bold text-telegram-foreground shadow-lg shadow-black/40 transition-transform active:scale-[0.98]"
          >
            <Send className="h-5 w-5" />
            Telegram'da ko'rish
          </a>
        ) : (
          <p className="text-sm text-muted-foreground">Video hali qo'shilmagan</p>
        )}
      </div>

      <section className="ios-card mt-6 p-4">
        <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
          Reklama · bepul kino
        </p>
        <p className="mt-1 text-sm text-foreground/80">
          Reklamani oxirigacha ko'rsangiz — bepul kino ko'rish imkoniga XP olasiz.
        </p>
        <AdReward placement="movie" onReward={(xp) => awardAd(xp)} />
      </section>

      <div className="mt-6">
        <Link to="/kinolar" className="text-sm text-gold">
          ← Boshqa kinolar
        </Link>
      </div>
    </article>
  );
}
