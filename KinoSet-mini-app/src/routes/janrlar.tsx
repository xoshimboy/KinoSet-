import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { GENRES } from "@/lib/genres";
import { listGenreImages } from "@/lib/movies.functions";

const imagesQ = queryOptions({ queryKey: ["genreImages"], queryFn: () => listGenreImages() });

export const Route = createFileRoute("/janrlar")({
  head: () => ({
    meta: [
      { title: "Janrlar — KinoSet" },
      { name: "description", content: "Jangari, drama, komediya, anime va boshqa janrlar bo'yicha kinolar." },
      { property: "og:title", content: "Janrlar — KinoSet" },
      { property: "og:description", content: "Janr tanlab kino tomosha qiling." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(imagesQ),
  component: JanrlarPage,
});

function JanrlarPage() {
  const { data: images } = useSuspenseQuery(imagesQ);
  return (
    <div className="mx-auto max-w-6xl px-4 py-5 pb-28">
      <h1 className="font-display text-3xl tracking-wide text-foreground">Janrlar</h1>
      <p className="mt-1 text-sm text-muted-foreground">Kayfiyatingizga mos janrni tanlang</p>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {GENRES.map((g) => {
          const img = images[g.slug];
          return (
          <Link
            key={g.slug}
            to="/qidirish"
            search={{ janr: g.label }}
            className="group relative flex h-28 flex-col justify-between overflow-hidden rounded-2xl p-3 transition-transform active:scale-[0.97]"
            style={{ background: `linear-gradient(135deg, ${g.from}, ${g.to})` }}
          >
            {img && (
              <>
                <img
                  src={img}
                  alt={g.label}
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
              </>
            )}
            <span className="relative text-2xl drop-shadow">{g.emoji}</span>
            <span className="relative text-sm font-black uppercase tracking-wide text-white drop-shadow">
              {g.label}
            </span>
            <span
              className="pointer-events-none absolute -right-6 -top-8 h-20 w-20 rounded-full bg-white/25 blur-2xl"
              aria-hidden
            />
          </Link>
          );
        })}
      </div>
    </div>
  );
}