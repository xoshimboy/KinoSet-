import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";
import { listBanners, listFeatured, listMovies } from "@/lib/movies.functions";
import { MovieCard } from "@/components/MovieCard";
import { GENRES } from "@/lib/genres";
import { AdBanner } from "@/components/AdBanner";
import { useI18n } from "@/lib/i18n";

const bannersQ = queryOptions({ queryKey: ["banners"], queryFn: () => listBanners() });
const featuredQ = queryOptions({ queryKey: ["featured"], queryFn: () => listFeatured() });
const moviesQ = queryOptions({ queryKey: ["movies", "home"], queryFn: () => listMovies() });

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "KinoSet — Bosh sahifa" },
      { name: "description", content: "Eng so'nggi va mashhur kinolar bir joyda. KinoSet'da o'zbek tilida tomosha qiling." },
      { property: "og:title", content: "KinoSet — Bosh sahifa" },
      { property: "og:description", content: "Eng so'nggi va mashhur kinolar bir joyda. KinoSet'da o'zbek tilida tomosha qiling." },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(bannersQ),
      context.queryClient.ensureQueryData(featuredQ),
      context.queryClient.ensureQueryData(moviesQ),
    ]),
  component: HomePage,
});

function HomePage() {
  const { data: banners } = useSuspenseQuery(bannersQ);
  const { data: featured } = useSuspenseQuery(featuredQ);
  const { data: movies } = useSuspenseQuery(moviesQ);
  const { t } = useI18n();

  const byCat = (c: string) => (movies as any[]).filter((m) => (m.category ?? "kino") === c);

  return (
    <div className="mx-auto max-w-6xl pb-28">
      <BannerSlider banners={banners} />

      <div className="-mx-0 mt-5 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {GENRES.slice(0, 12).map((g) => (
          <Link
            key={g.slug}
            to="/qidirish"
            search={{ janr: g.label }}
            className="shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold text-white shadow-lg transition-transform active:scale-95"
            style={{ background: `linear-gradient(135deg, ${g.from}, ${g.to})` }}
          >
            {g.emoji} {g.label}
          </Link>
        ))}
      </div>

      {featured.length > 0 && (
        <Section title={t("popular")}>
          <Rail items={featured} />
        </Section>
      )}

      <AdBanner placement="home" />

      <Section
        title={t("new_movies")}
        right={
          <Link
            to="/kinolar"
            className="flex items-center gap-1 text-sm text-gold transition-colors hover:text-foreground"
          >
            {t("all")} <ArrowRight className="h-4 w-4" />
          </Link>
        }
      >
        <Rail items={byCat("kino").slice(0, 24)} />
      </Section>

      {byCat("serial").length > 0 && (
        <Section title={t("series")}>
          <Rail items={byCat("serial").slice(0, 24)} />
        </Section>
      )}

      {byCat("anime").length > 0 && (
        <Section title={t("anime")}>
          <Rail items={byCat("anime").slice(0, 24)} />
        </Section>
      )}

      {byCat("multfilm").length > 0 && (
        <Section title={t("cartoons")}>
          <Rail items={byCat("multfilm").slice(0, 24)} />
        </Section>
      )}
    </div>
  );
}

/** Yonga siljiydigan (horizontal) kinolar qatori */
function Rail({ items }: { items: any[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const scroll = (dir: 1 | -1) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: dir * Math.max(240, el.clientWidth * 0.8), behavior: "smooth" });
  };
  if (items.length === 0) return null;
  return (
    <div className="group/rail relative">
      <div
        ref={ref}
        className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {items.map((m) => (
          <div key={m.id} className="w-[112px] shrink-0 snap-start sm:w-[136px] md:w-[150px]">
            <MovieCard movie={m} />
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => scroll(-1)}
        aria-label="Chapga"
        className="absolute left-1 top-[38%] hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white backdrop-blur transition-opacity md:flex md:opacity-0 md:group-hover/rail:opacity-100"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>
      <button
        type="button"
        onClick={() => scroll(1)}
        aria-label="O'ngga"
        className="absolute right-1 top-[38%] hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white backdrop-blur transition-opacity md:flex md:opacity-0 md:group-hover/rail:opacity-100"
      >
        <ChevronRight className="h-5 w-5" />
      </button>
    </div>
  );
}

function Section({
  title,
  right,
  children,
}: {
  title: string;
  right?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-8">
      <div className="flex items-end justify-between px-4 pb-3">
        <h2 className="text-brand-gradient font-display text-2xl tracking-wide">{title}</h2>
        {right}
      </div>
      <div className="mx-4 mb-4 rule-brand" />
      {children}
    </section>
  );
}

function BannerSlider({
  banners,
}: {
  banners: Array<{
    id: string;
    image_url: string;
    title: string | null;
    subtitle: string | null;
    movie_id: string | null;
  }>;
}) {
  const [i, setI] = useState(0);
  const n = banners.length;

  useEffect(() => {
    if (n <= 1) return;
    const t = setInterval(() => setI((v) => (v + 1) % n), 5000);
    return () => clearInterval(t);
  }, [n]);

  if (n === 0) {
    return (
      <div className="mx-4 mt-4 flex aspect-[16/9] items-center justify-center rounded-lg border border-border bg-card text-sm text-muted-foreground sm:aspect-[21/9]">
        Banner yo'q
      </div>
    );
  }

  const b = banners[i];
  const inner = (
    <div className="relative aspect-[16/9] w-full overflow-hidden sm:aspect-[21/9]">
      <img
        src={b.image_url}
        alt={b.title ?? ""}
        fetchPriority="high"
        decoding="async"
        className="poster-still h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-background via-background/20 to-transparent" />
      <div className="absolute bottom-5 left-5 right-5">
        {b.subtitle && (
          <div className="mb-2 flex items-center gap-2">
            <span className="h-px w-6 bg-gold" />
            <span className="text-xs font-bold uppercase tracking-[0.25em] text-gold">
              {b.subtitle}
            </span>
          </div>
        )}
        {b.title && (
          <h1 className="font-display text-3xl leading-none tracking-wide text-foreground drop-shadow-lg sm:text-5xl">
            {b.title}
          </h1>
        )}
      </div>
    </div>
  );

  return (
    <div className="film-grain relative mx-4 mt-4 overflow-hidden rounded-lg border border-border">
      {b.movie_id ? (
        <Link to="/kino/$id" params={{ id: b.movie_id }}>
          {inner}
        </Link>
      ) : (
        inner
      )}
      {n > 1 && (
        <>
          <button
            onClick={() => setI((v) => (v - 1 + n) % n)}
            className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full border border-white/20 bg-black/50 p-1.5 text-white backdrop-blur transition-colors hover:bg-black/80"
            aria-label="Oldingi"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            onClick={() => setI((v) => (v + 1) % n)}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full border border-white/20 bg-black/50 p-1.5 text-white backdrop-blur transition-colors hover:bg-black/80"
            aria-label="Keyingi"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
          <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1">
            {banners.map((_, idx) => (
              <span
                key={idx}
                className={`h-1.5 rounded-full transition-all ${
                  idx === i ? "w-6 bg-foreground" : "w-1.5 bg-white/40"
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

